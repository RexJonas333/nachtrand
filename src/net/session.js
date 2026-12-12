// Geteilte Nacht: Netzcode für 2 bis 4 Spieler.
// Der Gastgeber führt das Spiel. Gäste schicken Bewegung und Änderungen, der Gastgeber
// verteilt Zustand und Bewegung an alle. Gesendet wird sternförmig (Gast → Gastgeber → alle),
// auch wenn der Übertragungsweg technisch an alle schickt. So bleibt der Code für WebRTC und Steam gleich.
import { worldSnapshot, diff, applyPatch, filterGuestPatch, mergeProgress, WORLD_KEYS } from '../core/world.js';
import { LocalTransport } from './transport.js';
import { WebRTCTransport, LocalSignaler, PeerJSSignaler } from './webrtc.js';
import { SteamTransport } from './steamTransport.js';
import { native } from '../platform/native.js';
import { loadSave, writeSave } from '../core/save.js';
import { Avatars } from './avatars.js';

const POSE_HZ = 20;
const WORLD_HZ = 4;
const FULL_EVERY = 5;       // Sekunden: kompletter Weltzustand zur Sicherheit
const TIMEOUT = 6;          // Sekunden ohne Nachricht: Spieler gilt als gegangen
const MAX_PLAYERS = 4;
const NIGHT_KEYS = ['seed', 'nights', 'curLaw', 'depth', 'digitMap', 'run'];

const rid = () => Math.random().toString(36).slice(2, 10);
// 4 Buchstaben: auf diesem PC. 6 Buchstaben: übers Internet.
export const makeCode = (len = 4) => Array.from({ length: len }, () => 'ACEFHKLMNPRTWXY'[Math.floor(Math.random() * 15)]).join('');
export const isOnlineCode = (code) => code.length === 6;

// Standard: Code-Länge entscheidet den Weg. signal 'local' testet WebRTC auf einem PC.
function defaultTransport(code, role, opts = {}) {
  if (!isOnlineCode(code)) return new LocalTransport(code);
  const sig = opts.signal === 'local' ? new LocalSignaler() : new PeerJSSignaler();
  return new WebRTCTransport(code, role, sig);
}

export class NetSession {
  constructor(game, makeTransport = null) {
    this.game = game;
    this.makeTransport = makeTransport || ((code, role) => defaultTransport(code, role, { signal: this.signal }));
    this.signal = null;
    this.role = null;           // 'host' | 'guest' | null
    this.id = rid();
    this.peers = new Map();     // id -> Spieler
    this.avatars = new Avatars(game);
    this.stats = { in: 0, out: 0 };
    this.unsub = [];
    // Fenster im Hintergrund bekommen kaum Frames. Der Netzcode läuft dann über einen Zeitgeber weiter,
    // damit die anderen nicht glauben, man sei gegangen.
    this.lastTick = performance.now();
    if (typeof setInterval !== 'undefined' && typeof window !== 'undefined') {
      setInterval(() => {
        const now = performance.now();
        if (this.active && now - this.lastTick > 300) this.update(Math.min(1, (now - this.lastTick) / 1000));
      }, 250);
    }
  }
  get active() { return !!this.role; }
  get online() { return !!this.code && isOnlineCode(this.code); }
  get isHost() { return this.role === 'host'; }
  get isGuest() { return this.role === 'guest'; }
  myName() { return this.nameOverride || this.game.save.settings.name || (this.isHost ? 'Gastgeber' : 'Gast'); }
  playerCount() { return this.peers.size + (this.active ? 1 : 0); }

  // ---------- Starten und Beenden ----------
  host(code = makeCode(), online = false, factory = null) {
    if (online && !isOnlineCode(code)) code = makeCode(6);
    if (this.active) this.leave(true);
    this.factory = factory;
    this.code = code.toUpperCase();
    this.role = 'host';
    this.hostId = this.id;
    this.open();
    this.sentWorld = worldSnapshot(this.game.save);
    this.worldT = 0; this.fullT = 0;
    this.game.events.emit('net', { kind: 'hosting', code: this.code });
    return this.code;
  }

  join(code, onFail = null, factory = null) {
    if (this.active) this.leave(true);
    this.factory = factory;
    this.code = code.toUpperCase();
    this.role = 'guest';
    this.hostId = null;
    this.joined = false;
    this.open();
    this.helloT = 0; this.helloTries = 0; this.onFail = onFail;
    this.game.events.emit('net', { kind: 'joining', code: this.code });
  }

  open() {
    this.tr = this.factory ? this.factory() : this.makeTransport(this.code, this.role);
    this.tr.onMessage = (m) => this.receive(m);
    this.tr.onError = (why) => {
      if (this.isGuest && !this.joined) this.fail(why === 'notFound' ? 'notFound' : why);
      else if (this.isHost) { this.game.events.emit('net', { kind: 'failed', why }); this.leave(true); }
    };
    this.poseT = 0;
    const ev = this.game.events;
    this.unsub = [
      ev.on('find', (d) => this.event('find', { id: d.id })),
      ev.on('scene', (d) => this.event('scene', { name: d.name })),
      ev.on('ability', (d) => this.event('ability', d)),
      ev.on('ending', (d) => this.event('ending', d)),
      ev.on('use', (d) => this.event('use', d)),
      ev.on('coop', (d) => this.event('coop', d)),
    ];
  }

  // ---------- Steam: Freunde einladen statt Code ----------
  get steam() { return this.code === 'STEAM'; }
  async hostSteam() {
    if (!native) return;
    const L = await native.steam.createLobby();
    if (!L) { this.game.events.emit('net', { kind: 'failed', why: 'steam' }); return; }
    this.host('STEAM', false, () => new SteamTransport('host', native, L));
    native.steam.invite();
  }
  async joinSteam(lobbyId) {
    if (!native) return;
    let L = null;
    try { L = await native.steam.joinLobby(lobbyId); } catch (_) { L = null; }
    if (!L) { this.game.events.emit('net', { kind: 'failed', why: 'notFound' }); return; }
    this.join('STEAM', null, () => new SteamTransport('guest', native, L));
  }

  leave(silent = false) {
    if (!this.role) return;
    if (this.steam && native) native.steam.leaveLobby();
    this.send({ t: 'bye', to: '*' });
    const wasGuest = this.isGuest && this.joined;
    for (const u of this.unsub) u();
    this.unsub = [];
    this.tr.close();
    this.tr = null;
    this.peers.clear();
    this.avatars.clear();
    this.role = null;
    this.nameOverride = null;
    this.game.noHeartbeat = false;
    if (wasGuest) this.restoreOwnSave();
    if (!silent) this.game.events.emit('net', { kind: 'left' });
  }

  // Gast: eigenen Spielstand zurückholen, Fortschritt aus der geteilten Nacht übernehmen
  restoreOwnSave() {
    const g = this.game;
    const own = loadSave() || this.ownSave;
    if (this.ownSave) mergeProgress(own, this.ownSave);
    mergeProgress(own, g.save);
    for (const k of ['heldItem', 'sand', 'stats', 'playTime', 'settings']) own[k] = g.save[k];
    own.carrying = null;
    g.save = own;
    writeSave(own);
    g.refreshNight();
    if (g.mode === 'play') { g.laws.set(g.night.laws); g.backToHotel(); }
  }

  // ---------- Senden ----------
  send(msg) {
    if (!this.tr) return;
    msg.v = 1; msg.from = this.id;
    this.stats.out++;
    this.tr.send(msg);
  }
  event(kind, data) {
    if (!this.active) return;
    this.send({ t: 'event', to: this.isHost ? '*' : 'host', id: this.id, kind, data });
  }

  // ---------- Empfangen ----------
  receive(m) {
    if (!m || m.v !== 1 || m.from === this.id) return;
    if (m.to !== '*' && m.to !== this.id && !(m.to === 'host' && this.isHost)) return;
    // Gäste hören nur auf den Gastgeber
    if (this.isGuest && this.hostId && m.from !== this.hostId) return;
    this.stats.in++;
    const h = this['on_' + m.t];
    if (h) h.call(this, m);
  }

  on_hello(m) {
    if (!this.isHost) return;
    if (!this.peers.has(m.from) && this.playerCount() >= MAX_PLAYERS) { this.send({ t: 'full', to: m.from }); return; }
    const isNew = !this.peers.has(m.from);
    if (isNew) {
      // Gleicher Name (zwei Fenster auf einem PC teilen sich den Spielstand): durchnummerieren
      const taken = new Set([this.myName(), ...[...this.peers.values()].map((p) => p.name)]);
      let name = m.name || 'Gast', k = 2;
      while (taken.has(name)) name = `${m.name || 'Gast'} ${k++}`;
      m.name = name;
    }
    this.peers.set(m.from, this.peers.get(m.from) || this.newPeer(m.from, m.name, m.held));
    this.send({
      t: 'welcome', to: m.from, world: worldSnapshot(this.game.save), hostName: this.myName(), yourName: this.peers.get(m.from).name,
      players: [...this.peers.values()].filter((p) => p.id !== m.from).map((p) => ({ id: p.id, name: p.name, held: p.held })),
    });
    if (isNew) {
      this.send({ t: 'join', to: '*', id: m.from, name: m.name, held: m.held });
      this.game.events.emit('net', { kind: 'peerJoined', name: m.name });
    }
  }

  on_welcome(m) {
    if (!this.isGuest || this.joined) return;
    const g = this.game;
    this.hostId = m.from;
    this.joined = true;
    this.nameOverride = m.yourName || null;
    this.ownSave = JSON.parse(JSON.stringify(g.save));
    // Weltteil vom Gastgeber übernehmen, persönlichen Teil behalten
    for (const k of WORLD_KEYS) delete g.save[k];
    Object.assign(g.save, JSON.parse(JSON.stringify(m.world)));
    g.save.carrying = null;
    g.noHeartbeat = true;
    this.base = worldSnapshot(g.save);
    this.worldT = 0;
    this.peers.set(m.from, this.newPeer(m.from, m.hostName, null));
    for (const p of m.players || []) this.peers.set(p.id, this.newPeer(p.id, p.name, p.held));
    g.events.emit('net', { kind: 'joined', host: m.hostName, code: this.code });
  }

  on_full() { if (this.isGuest && !this.joined) { this.fail('full'); } }

  on_join(m) {
    if (m.id === this.id || this.peers.has(m.id)) return;
    this.peers.set(m.id, this.newPeer(m.id, m.name, m.held));
    this.game.events.emit('net', { kind: 'peerJoined', name: m.name });
  }

  on_bye(m) {
    const id = m.id || m.from;
    if (this.isGuest && id === this.hostId) { this.game.events.emit('net', { kind: 'hostLeft' }); this.leave(true); return; }
    this.dropPeer(id);
    if (this.isHost) this.send({ t: 'bye', to: '*', id });
  }

  on_pose(m) {
    const id = m.id || m.from;
    if (id === this.id) return;
    let p = this.peers.get(id);
    if (!p) { if (this.isHost) return; p = this.newPeer(id, m.name || 'Gast', m.held); this.peers.set(id, p); }
    p.last = performance.now();
    p.scene = m.scene;
    if (m.held !== p.held) { p.held = m.held; p.heldChanged = true; }
    p.buf.push({ at: performance.now(), pos: m.pos, fwd: m.fwd, flipped: m.flipped });
    if (p.buf.length > 12) p.buf.shift();
    if (this.isHost) this.send({ t: 'pose', to: '*', id, name: p.name, scene: m.scene, pos: m.pos, fwd: m.fwd, flipped: m.flipped, held: m.held });
  }

  on_world(m) {
    if (!this.isGuest || !this.joined) return;
    const g = this.game;
    const before = NIGHT_KEYS.map((k) => JSON.stringify(g.save[k])).join('|');
    if (m.full) {
      for (const k of WORLD_KEYS) delete g.save[k];
      Object.assign(g.save, JSON.parse(JSON.stringify(m.world)));
      this.base = worldSnapshot(g.save);
    } else {
      applyPatch(g.save, m.patch);
      applyPatch(this.base, m.patch);
    }
    const after = NIGHT_KEYS.map((k) => JSON.stringify(g.save[k])).join('|');
    if (before !== after) {
      g.refreshNight();
      if (g.mode === 'play') { g.laws.set(g.night.laws); g.events.emit('net', { kind: 'newNight' }); }
    }
  }

  on_intent(m) {
    if (!this.isHost) return;
    const ok = filterGuestPatch(this.game.save, m.patch || []);
    if (ok.length) { applyPatch(this.game.save, ok); this.game.persist(); }
  }

  on_event(m) {
    const id = m.id || m.from;
    if (id === this.id) return;
    const p = this.peers.get(id);
    this.game.events.emit('netEvent', { name: p ? p.name : 'Jemand', kind: m.kind, data: m.data, id });
    if (this.isHost) this.send({ t: 'event', to: '*', id, kind: m.kind, data: m.data });
  }

  newPeer(id, name, held) { return { id, name: name || 'Gast', held: held || null, scene: null, buf: [], last: performance.now(), heldChanged: true }; }
  dropPeer(id) {
    const p = this.peers.get(id);
    if (!p) return;
    this.peers.delete(id);
    this.avatars.remove(id);
    this.game.events.emit('net', { kind: 'peerLeft', name: p.name });
  }
  fail(why) {
    const cb = this.onFail;
    this.leave(true);
    this.game.events.emit('net', { kind: 'failed', why });
    if (cb) cb(why);
  }

  // ---------- Jeder Frame ----------
  update(dt) {
    const now = performance.now();
    this.lastTick = now;
    if (!this.active) return;
    const g = this.game;
    // Gast: so lange klopfen, bis der Gastgeber antwortet
    if (this.isGuest && !this.joined) {
      this.helloT -= dt;
      if (this.helloT <= 0) {
        this.helloT = 1; this.helloTries++;
        if (this.helloTries > (this.tr.helloLimit || 8)) { this.fail('notFound'); return; }
        this.send({ t: 'hello', to: 'host', name: this.myName(), held: g.save.heldItem });
      }
      return;
    }
    // Eigene Bewegung
    this.poseT -= dt;
    if (this.poseT <= 0 && g.mode === 'play' && g.scene) {
      this.poseT = 1 / POSE_HZ;
      const pl = g.player, f = pl.forwardWorld();
      const pos = pl.feetWorld().map((v) => Math.round(v * 1000) / 1000);
      this.send({ t: 'pose', to: this.isHost ? '*' : 'host', id: this.id, name: this.myName(), scene: g.sceneName, pos, fwd: [f[0], f[2], f[1]], flipped: !!pl.flipped, held: g.save.heldItem });
    }
    // Weltzustand
    this.worldT -= dt;
    if (this.worldT <= 0) {
      this.worldT = 1 / WORLD_HZ;
      const cur = worldSnapshot(g.save);
      if (this.isHost) {
        this.fullT -= 1 / WORLD_HZ;
        if (this.fullT <= 0) { this.fullT = FULL_EVERY; this.send({ t: 'world', to: '*', full: true, world: cur }); }
        else {
          const patch = diff(this.sentWorld, cur);
          if (patch.length) this.send({ t: 'world', to: '*', patch });
        }
        this.sentWorld = cur;
      } else {
        const patch = diff(this.base, cur);
        if (patch.length) { this.send({ t: 'intent', to: 'host', patch }); this.base = cur; }
      }
    }
    // Wer lange nichts sagt, ist gegangen
    for (const p of [...this.peers.values()]) {
      if ((now - p.last) / 1000 > TIMEOUT) {
        if (this.isGuest && p.id === this.hostId) { g.events.emit('net', { kind: 'hostLeft' }); this.leave(true); return; }
        this.dropPeer(p.id);
      }
    }
  }

  // Andere Träumende in diesem Zimmer
  drawables(cam) {
    if (!this.active) return [];
    return this.avatars.update(this.peers, this.game.sceneName, cam);
  }

  // Die anderen als Hindernis (nur im selben Zimmer, nicht kopfüber)
  colliders() {
    if (!this.active) return null;
    const out = [];
    for (const p of this.peers.values()) {
      const a = this.avatars.list.get(p.id);
      if (!a || !a.here || !a.wx || a.hidden) continue;
      out.push({ type: 'cyl', x: a.wx[0], z: a.wx[2], r: 0.3, y0: a.wx[1], y1: a.wx[1] + 1.75 });
    }
    return out.length ? out : null;
  }
}
