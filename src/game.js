// Spiel-Steuerung: Zustände, Szenenwechsel, Interaktion, Game-Loop.
import { DEBUG, QUALITY, PLAYER, CLARITY } from './config.js';
import { Renderer } from './core/renderer.js';
import { PostFX } from './render/postfx.js';
import { Input, keyName, PAD_LABELS } from './core/input.js';
import { PadNav } from './ui/padNav.js';
import { Player, movePlayer } from './core/physics.js';
import { m4, perspective, lookAt, invert, multiply, T, compose } from './core/math.js';
import { loadSave, writeSave, defaultSave, clearSave } from './core/save.js';
import { startHeartbeat, checkCheckout, formatClock } from './core/time.js';
import { AudioEngine } from './audio/engine.js';
import { MusicDirector } from './audio/roomMusic.js';
import { Sfx } from './audio/sfx.js';
import { Hud } from './ui/hud.js';
import { DialogueUI } from './ui/dialogueUI.js';
import { Notebook } from './ui/lostAndFoundUI.js';
import { Menus } from './ui/menu.js';
import { Transition } from './ui/transitions.js';
import { DebugPanel } from './ui/debug.js';
import { DialogueBook } from './npc/dialogue.js';
import { ItemDB } from './systems/lostAndFound.js';
import { Clarity } from './systems/clarity.js';
import { clockMinutes, insertDigit } from './systems/clock.js';
import { roomAvailable, nightRandom, lockedDoorLine, computeNight } from './systems/night.js';
import { DreamLaws } from './systems/dreamLaws.js';
import { HotelUpgrades } from './systems/hotelUpgrades.js';
import { hasAbility, unlockAbility, ABILITIES } from './systems/abilities.js';
import { HotelUI } from './ui/hotelUI.js';
import { buildLobby, LOBBY_SPAWN, LOBBY_WAKE } from './world/lobby.js';
import { buildRoom01 } from './world/rooms/room01.js';
import { buildRoom02 } from './world/rooms/room02.js';
import { buildRoom03 } from './world/rooms/room03.js';
import { buildRoom04 } from './world/rooms/room04.js';
import { buildRoom05 } from './world/rooms/room05.js';
import { blinkPlayer } from './core/physics.js';
import { buildRoom06 } from './world/rooms/room06.js';
import { buildRoom07 } from './world/rooms/room07.js';
import { buildRoom08 } from './world/rooms/room08.js';
import { buildRoom09 } from './world/rooms/room09.js';
import { buildRoom10 } from './world/rooms/room10.js';
import { buildRoom11 } from './world/rooms/room11.js';
import { buildRoom12 } from './world/rooms/room12.js';
import { buildRoom13 } from './world/rooms/room13.js';
import { buildRoom00 } from './world/rooms/room00.js';
import { buildRoom14 } from './world/rooms/room14.js';
import { buildGarden } from './world/rooms/garden.js';
import { buildRoom15 } from './world/rooms/room15.js';
import { buildDeep } from './world/rooms/deep.js';
import { buildStudio } from './world/studio.js';
import { buildSunrise } from './world/sunrise.js';
import { Weather } from './systems/weather.js';
import { setDigitLabel } from './world/roomKit.js';
import { mulberry32 } from './core/rng.js';
import { takeFromClock } from './systems/clock.js';
import { Director } from './systems/director.js';
import { depthOf, applyMutations, lieLabel, lieLine, MAX_DEPTH_NOW, rememberEnv, mergePartner, mergeEnv, realTimeText } from './systems/depth.js';
import { CheckoutFilm } from './systems/checkoutFilm.js';
import { buildFindGeo } from './world/findModels.js';
import { buildHeldGeo, buildHandGeo, HELD_ITEMS } from './world/heldItem.js';

import { Events } from './core/events.js';
import { NetSession } from './net/session.js';
import { NetUI } from './ui/netUI.js';
import { addCoop } from './systems/coop.js';
import { scatterDetail } from './world/detail.js';
import { Achievements } from './systems/achievements.js';
import { native, nativeInfo } from './platform/native.js';

const SCENES = {
  lobby: buildLobby, room1: buildRoom01, room2: buildRoom02, room3: buildRoom03, room4: buildRoom04, room5: buildRoom05,
  room6: buildRoom06, room7: buildRoom07, room8: buildRoom08, room9: buildRoom09,
  room10: buildRoom10, room11: buildRoom11, room12: buildRoom12, room13: buildRoom13, room0: buildRoom00, room14: buildRoom14, room15: buildRoom15, deep: buildDeep, studio: buildStudio, garden: buildGarden, sunrise: buildSunrise,
};
const BUILDABLE = new Set([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
const FALLUP = { maxAir: 7 };
const REWIND = { seconds: 5, hz: 20, cooldown: 20, cost: 8, playback: 0.6 };
const BLINK = { dist: 8, cooldown: 5, cost: 4 };

export class Game {
  constructor(data) {
    this.data = data;
    this.canvas = document.getElementById('c');
    this.renderer = new Renderer(this.canvas);
    this.post = new PostFX(this.renderer);
    this.input = new Input(this.canvas);
    this.audio = new AudioEngine();
    this.music = new MusicDirector(this.audio);
    this.sfx = new Sfx(this.audio);
    this.director = new Director(this);
    this.film = new CheckoutFilm(this);
    this.filmMode = null; this.filmDark = 0; this.filmSpin = 1;
    this.hud = new Hud();
    this.dialogue = new DialogueBook(data.dialogues);
    this.items = new ItemDB(data.items, data.lore);
    this.roomsData = data.rooms;
    this.dlg = new DialogueUI(() => { if (this.sfx.ok && Math.random() < 0.5) this.sfx.tone(900 + Math.random() * 200, 0.04, 0.008, 'sine', 0.1); });
    this.notebook = new Notebook(() => this.afterUi());
    this.hotel = new HotelUI(() => this.afterUi());
    this.laws = new DreamLaws(this);
    this.weather = new Weather(this);
    this.sceneTime = 0;
    this.lastSaid = null;
    this.upgrades = new HotelUpgrades(data.upgrades);
    this.menus = new Menus(this);
    this.transition = new Transition(this.post, this.sfx);
    this.debug = new DebugPanel(this);
    this.clarity = new Clarity();
    this.player = new Player();
    this.events = new Events();
    this.net = new NetSession(this);

    this.save = loadSave();
    this.hadSave = !!this.save;
    if (!this.save) this.save = defaultSave();
    checkCheckout(this.save);
    this.migrateFinds();
    depthOf(this.save);
    this.refreshNight();
    startHeartbeat(() => (!this.noHeartbeat && (this.mode === 'play' || this.hadSave) ? this.save : null), (s) => writeSave(s));

    this.mode = 'title';
    this.scene = null;
    this.sceneName = null;
    this.time = 0;
    this.last = performance.now();
    this.cam = { view: m4(), proj: m4(), pos: [0, 0, 0], up: [0, 1, 0], invView: m4() };
    this.roll = 0;
    this.stepAcc = 0;
    this.bobPhase = 0;
    this.eyeSmooth = null;
    this.target = null;
    this.showFps = false;
    this.fpsAcc = { t: 0, n: 0, fps: 0 };
    this.sandSaveTimer = 0;
    this.heldMesh = null;
    this.heldDraw = null;

    this.lastUnlock = 0;
    this.input.onUnlock = () => {
      this.lastUnlock = performance.now();
      if (this.mode === 'play' && !this.uiBlocking() && !this.menus.pauseOpen) this.menus.openPause();
    };
    this.input.onCanvasClick = () => {
      this.audio.init();
      this.applySettings();
      if (this.dlg.active) this.dlg.advance();
    };
    window.addEventListener('resize', () => this.resize());
    this.resize();
    this.applySettings();
    setDigitLabel((n) => this.digitOf(n));
    this.netUI = new NetUI(this);
    this.padNav = new PadNav(this);
    this.achievements = new Achievements(this);
    // Desktop/Steam: Einladung eines Freundes annehmen (auch wenn Steam das Spiel damit gestartet hat)
    if (native) {
      native.steam.onJoinLobby((id) => this.net.joinSteam(id));
      const pending = (nativeInfo() || {}).pendingLobby;
      if (pending) setTimeout(() => this.net.joinSteam(pending), 1500);
    }
    this.events.on('netEvent', (d) => {
      if (d.kind !== 'use' || !d.data || d.data.scene !== this.sceneName || this.mode !== 'play') return;
      const it = this.scene.interactables.find((i) => i.shared && i.key === d.data.key);
      if (it) { this.remoteUse = true; try { it.use(); } finally { this.remoteUse = false; } }
    });
    window.__nr = this;
  }

  // ---------- Start und Zustände ----------
  start() {
    this.loadScene('lobby');
    this.hud.show(false);
    this.menus.showTitle(this.hadSave, () => this.continueGame(), () => this.newGame());
    document.addEventListener('mousedown', () => { this.audio.init(); this.applySettings(); this.music.play(this.mode === 'title' ? 'hush' : this.scene?.music); }, { once: true });
    requestAnimationFrame((t) => this.frame(t));
  }

  newGame() {
    this.audio.init();
    this.applySettings();
    clearSave();
    const keep = this.save.settings;
    this.save = defaultSave();
    this.save.settings = keep;
    this.hadSave = true;
    this.refreshNight();
    this.menus.showSelect((id) => {
      this.save.heldItem = id;
      this.persist();
      this.buildHeld();
      this.mode = 'intro';
      this.menus.showIntro(this.dialogue.get('intro'), () => {
        this.refreshNight();
        this.loadScene('lobby');
        this.placeAt(LOBBY_SPAWN);
        this.enterPlay();
        this.sfx.bell();
        setTimeout(() => this.announceLaw(), 2500);
      });
    });
  }

  continueGame() {
    this.audio.init();
    this.applySettings();
    if (!this.save.heldItem) { this.newGame(); return; }
    this.buildHeld();
    this.loadScene('lobby');
    this.placeAt(LOBBY_WAKE);
    this.enterPlay();
    this.hud.toast(this.dialogue.pickVariant('wake')[0]);
    this.announceLaw();
  }

  // Nacht bestimmen: Türen, Schilder, Traumgesetz (pro Nacht fest, auch nach Neuladen)
  refreshNight() {
    const s = this.save;
    const slots = this.upgrades.has(s, 'fluegel') ? 4 : 3;
    const extras = { weatherChance: this.upgrades.has(s, 'barometer') ? 0.3 : 0.15 };
    const find = (id) => this.data.dreamLaws.laws.find((l) => l.id === id);
    if (!s.curLaw || s.curLaw.night !== s.nights) {
      s.lastLaw = s.curLaw ? s.curLaw.id : null;
      this.night = computeNight(s, this.roomsData, this.data.dreamLaws, BUILDABLE, slots, extras);
      s.curLaw = { night: s.nights, id: this.night.law.id, id2: this.night.laws[1] ? this.night.laws[1].id : null };
    } else {
      this.night = computeNight(s, this.roomsData, this.data.dreamLaws, BUILDABLE, slots, extras);
      this.night.law = find(s.curLaw.id) || this.night.law;
      this.night.laws = [this.night.law, s.curLaw.id2 ? find(s.curLaw.id2) : null].filter(Boolean);
    }
    if (s.debugWeather) this.night.weather = s.debugWeather;
    if (s.debugMerchant) this.night.merchant = true;
    this.weather.set(this.night.weather);
  }

  // Ziffer eines Zimmers (in Neuem Spiel+ gemischt). Intern zählt immer die Zimmernummer.
  digitOf(room) {
    const m = this.save.digitMap;
    return m && m[room] ? m[room] : room;
  }
  showCarry() { this.hud.setCarry(this.save.carrying ? this.digitOf(this.save.carrying) : null); }

  announceLaw() {
    if (!this.night || !this.night.law) return;
    const laws = this.night.laws || [this.night.law];
    const text = laws.map((l) => l.text).join(' Und: ');
    this.hud.toast(this.dialogue.fill(this.dialogue.get(laws.length > 1 ? 'law.announce2' : 'law.announce'), { text }), 4.5);
  }

  enterPlay() {
    this.mode = 'play';
    this.laws.set(this.night.laws);
    this.hud.show(true);
    this.showCarry();
    this.hud.setSand(this.save.sand);
    this.resetClarity();
    this.music.play(this.scene.music);
    this.input.requestLock();
    if (this.scene.onShow) setTimeout(() => this.scene.onShow && this.scene.onShow(), 1500);
  }

  toTitle() {
    this.net.leave(true);
    this.persist();
    this.mode = 'title';
    this.laws.set(null);
    this.hud.show(false);
    this.input.exitLock();
    this.loadScene('lobby');
    this.music.play('hush');
    this.menus.showTitle(true, () => this.continueGame(), () => this.newGame());
  }

  setHeldItem(id) {
    this.save.heldItem = id;
    this.buildHeld();
    this.persist();
    this.sfx.pickup();
    const it = this.items.get(id);
    const name = it ? it.name : (HELD_ITEMS.find((h) => h.id === id) || {}).name;
    this.hud.toast(this.dialogue.fill(this.dialogue.get('finds.inHand'), { name: name || id }), 3.5);
    if (this.findEffect('radio') && this.sceneName === 'lobby') this.music.play('sunrise');
  }

  buildHeld() {
    if (this.heldMesh) this.renderer.disposeMesh(this.heldMesh);
    this.heldMesh = this.renderer.mesh(buildHeldGeo(this.save.heldItem || 'laterne'));
    this.heldDraw = { mesh: this.heldMesh, model: m4(), visible: true };
    if (!this.handMesh) this.handMesh = this.renderer.mesh(buildHandGeo());
    this.handDraw = { mesh: this.handMesh, model: m4(), visible: true };
  }

  loadScene(name) {
    if (this.inspect) this.closeInspect();
    if (this.scene) this.scene.dispose();
    this.scene = SCENES[name](this);
    this.scene.roomNo = name.startsWith('room') ? Number(name.slice(4)) : (this.scene.roomNo || null);
    this.sceneName = name;
    this.events.emit('scene', { name });
    this.director.setRoom(name);
    this.mutations = applyMutations(this, this.scene);
    this.coop = addCoop(this, this.scene);
    // Grafik I: Kleinkram am Boden
    const DETAIL = { room1: ['salt', { count: 170, radius: 26, seed: 11 }], room3: ['forest', { count: 220, radius: 24, seed: 13 }], room4: ['carpet', { count: 90, radius: 14, seed: 17, step: 1.2 }], room5: ['city', { count: 160, radius: 20, seed: 19 }], room6: ['desert', { count: 200, radius: 30, seed: 23 }],
      room7: ['wheat', { count: 220, radius: 26, seed: 29 }], room8: ['road', { count: 140, radius: 30, seed: 31 }], room9: ['archive', { count: 150, radius: 22, seed: 37 }],
      room10: ['moon', { count: 120, radius: 22, seed: 41 }], room11: ['school', { count: 90, radius: 20, seed: 43 }], room12: ['cloud', { count: 120, radius: 20, seed: 47 }],
      room15: ['city', { count: 120, radius: 24, seed: 53 }], garden: ['garden', { count: 70, radius: 7, seed: 59, step: 0.6 }] };
    if (DETAIL[name]) scatterDetail(this.scene, DETAIL[name][0], DETAIL[name][1]);
    // Grafik II: Lichtstrahlen je Ort (Szene kann selbst setzen)
    const SHAFTS = { room1: 0.3, room2: 0.25, room3: 0.55, room5: 0.3, room6: 0.35, room7: 0.5, room10: 0.4, room12: 0.3, room15: 0.55 };
    if (this.scene.shafts === undefined) this.scene.shafts = SHAFTS[name] || 0;
    // Tiefe 4: Dieses Zimmer verschmilzt vielleicht mit einem anderen
    this.mergeWith = mergePartner(this, name);
    if (this.mergeWith && this.save.envCache) { this.mergeEnv = this.save.envCache[this.mergeWith]; const a = name.replace('room', ''), b = this.mergeWith.replace('room', ''); setTimeout(() => { if (this.sceneName === name) this.hud.toast(this.dialogue.fill(this.dialogue.get('depth.merged'), { a, b }), 4.5); }, 2500); }
    else this.mergeEnv = null;
    this.rewindBuf = [];
    this.fallUpActive = false;
    this.player.frozen = !!this.scene.frozen || (this.film && this.film.active && this.film.step !== 'leave');
    this.laws.onScene(this.scene);
    if (this.mode === 'play' && this.scene.onShow) setTimeout(() => this.scene.onShow && this.scene.onShow(), 1500);
    if (this.mode === 'play') this.music.play(name === 'lobby' && this.findEffect('radio') ? 'sunrise' : this.scene.music);
  }

  // ---------- Akt II: Verblassen, Rückgabe, Fliehen ----------
  isFaded(room) { return !!this.save.flags.act2 && this.save.clockDigits.includes(room); }
  fleeing() { return !!this.save.flags.act2 && !!this.save.carrying; }

  fadeEnv(env) {
    const grey = (c, k) => { const l = c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11; return [c[0] + (l - c[0]) * k, c[1] + (l - c[1]) * k, c[2] + (l - c[2]) * k]; };
    env.sat = 0.3;
    env.fog.color = grey(env.fog.color, 0.75);
    const s = env.sky;
    if (s) for (const k of ['zenith', 'horizon', 'nadir', 'zenith2', 'horizon2', 'nadir2', 'sunCol', 'sunCol2']) if (s[k]) s[k] = grey(s[k], 0.75);
    return env;
  }

  takeFromClock(d) {
    if (!takeFromClock(this.save, d)) { this.sfx.deny(); return; }
    this.refreshNight();
    this.persist();
    this.hotel.close();
    this.showCarry();
    this.sfx.clockTick();
    this.sfx.digit();
    this.post.params.flash = 0.3;
    this.loadScene('lobby');
    this.hud.toast(this.dialogue.fill(this.dialogue.get('act2.taken'), { digit: this.digitOf(d), time: this.clockText() }), 5);
  }

  returnDigit(n) {
    const s = this.save;
    if (s.carrying !== n || s.returnDigit !== n) return;
    s.carrying = null;
    s.returnDigit = null;
    s.returns = (s.returns || 0) + 1;
    s.returned[n] = (s.returned[n] || 0) + 1;
    const thanks = this.items.collect(s, `r${n}_dank`);
    this.persist();
    this.showCarry();
    this.sfx.gate();
    this.post.params.flash = 0.5;
    this.hud.toast(this.dialogue.fill(this.dialogue.get('act2.returned'), { digit: this.digitOf(n) }), 5);
    if (thanks) setTimeout(() => this.hud.toast(`Gefunden: ${thanks.name}`, 3.5), 5200);
  }

  placeAt(spawn, flipped = false) {
    this.player.place(spawn.pos, spawn.yaw, flipped);
    this.fallUpActive = false;
    this.player.gravityScale = 1;
    this.player.terminal = PLAYER.terminal;
    this.eyeSmooth = null;
    this.roll = 0;
  }

  // ---------- Spiel-Aktionen ----------
  // Als Gast wird der eigene Spielstand erst beim Verlassen der geteilten Nacht geschrieben
  persist() { if (this.net && this.net.isGuest && this.net.joined) return; writeSave(this.save); }

  // Gast ist angekommen: in die Lobby der geteilten Nacht
  joinedSharedNight() {
    if (!this.save.heldItem) this.save.heldItem = 'laterne';
    this.refreshNight();
    const go = () => {
      this.loadScene('lobby');
      this.placeAt(LOBBY_SPAWN);
      this.resetClarity();
    };
    if (this.mode === 'play') { this.laws.set(this.night.laws); this.transition.run(go, 1.6); return; }
    this.menus.hideTitle();
    this.buildHeld();
    go();
    this.enterPlay();
  }
  hostOnly() {
    if (!this.net.isGuest) return false;
    this.hud.toast(this.dialogue.get('net.hostOnly'), 4);
    this.sfx.deny();
    return true;
  }
  clockMinutes() { return clockMinutes(this.save); }
  clockText() { return formatClock(this.clockMinutes()); }
  nightRand() { return nightRandom(this.save); }
  roomAvailable(i) { return roomAvailable(this.save, this.roomsData, i); }
  uiBlocking() { return this.mode !== 'play' || !!this.inspect || this.dlg.active || this.notebook.active || this.hotel.active || this.menus.pauseOpen || this.transition.busy || !!this.rewinding || !!this.cutscene; }

  // ---------- Zurückspulen ----------
  recordRewind(dt) {
    this.rewindT = (this.rewindT || 0) + dt;
    if (this.rewindT < 1 / REWIND.hz) return;
    this.rewindT = 0;
    const p = this.player;
    this.rewindBuf.push({ pos: p.pos.slice(), yaw: p.yaw, pitch: p.pitch, flipped: p.flipped, obj: p });
    if (this.rewindBuf.length > REWIND.seconds * REWIND.hz) this.rewindBuf.shift();
  }
  startRewind() {
    if ((this.rewindCd || 0) > 0 || this.rewindBuf.length < 10) { this.sfx.deny(); return; }
    const drains = this.scene.drainsClarity;
    if (drains && this.clarity.value < REWIND.cost) { this.sfx.deny(); return; }
    if (drains) this.clarity.value -= REWIND.cost;
    this.rewinding = { i: this.rewindBuf.length - 1, step: this.rewindBuf.length / (REWIND.playback * 60) };
    this.sfx.rewind();
    this.events.emit('ability', { kind: 'rewind' });
  }
  updateRewind() {
    const r = this.rewinding;
    if (!r) return;
    const e = this.rewindBuf[Math.max(0, Math.floor(r.i))];
    const p = this.player;
    if (e && e.obj === p) {
      if (p.flipped !== e.flipped) p.flipped = e.flipped;
      p.pos = e.pos.slice(); p.yaw = e.yaw; p.pitch = e.pitch; p.vel = [0, 0, 0];
    }
    this.post.params.desat = Math.max(this.post.params.desat, 0.65);
    this.post.params.aberration = 0.02;
    r.i -= r.step;
    if (r.i <= 0) {
      this.rewinding = null;
      this.rewindBuf = [];
      this.rewindCd = this.upgrades.has(this.save, 'spieluhr') ? 12 : REWIND.cooldown;
      this.eyeSmooth = null;
      if (this.scene.onRewind) this.scene.onRewind();
    }
  }
  afterUi() { if (this.mode === 'play') this.input.requestLock(); }

  toast(text) { this.hud.toast(text); }
  toastOnce(key, text) {
    if (this.save.flags['t_' + key]) return;
    this.save.flags['t_' + key] = true;
    this.persist();
    this.hud.toast(text, 4.5);
  }

  talk(lines, speaker, onDone = null) {
    if (!lines || !lines.length) return;
    if (this.film && this.film.active) return;   // Im Filmende spricht niemand
    this.persist();
    const resident = !this.cutscene && speaker !== this.dialogue.get('portier.name');
    let shown = (resident ? this.laws.transformLines(lines, speaker) : lines).map((l) => (this.cutscene ? l : lieLine(this, l)));
    if (resident && (this.save.depth || 0) >= 4 && !this.cutscene) shown = [this.dialogue.fill(this.dialogue.pickVariant('depth.remember')[0], { n: this.save.depth })].concat(shown);
    this.dlg.open(shown, speaker, () => {
      if (resident) this.lastSaid = lines[lines.length - 1];
      if (onDone) onDone();
    });
  }

  // slot = Tür im Flur (1–10); wohin sie führt, bestimmt die Nacht
  tryDoor(slot) {
    const room = this.night.doors[slot];
    if (!room) {
      this.sfx.deny();
      this.hud.toast(lockedDoorLine(this.roomsData, slot));
      return;
    }
    const s = this.save;
    s.doorCount = (s.doorCount || 0) + 1;
    if (this.laws.is('tenthDoor')) {
      if (s.doorCount % 10 === 0) {
        this.persist();
        this.transition.run(() => {
          this.loadScene('lobby');
          this.placeAt(LOBBY_SPAWN);
          this.hud.toast(this.dialogue.get('law.tenthDoor'), 4.5);
        });
        return;
      }
      setTimeout(() => this.hud.toast(this.dialogue.fill(this.dialogue.get('law.doorCount'), { n: s.doorCount }), 3), 1500);
    }
    this.enterRoom(room);
  }

  enterRoom(i) {
    const name = 'room' + i;
    if (!SCENES[name]) return;
    this.transition.run(() => {
      const v = this.save.stats.visits;
      v[i] = (v[i] || 0) + 1;
      this.persist();
      this.loadScene(name);
      this.placeAt(this.scene.spawn);
      this.resetClarity();
      if (this.scene.onEnter) this.scene.onEnter();
      if (this.isFaded(i)) this.hud.toast(this.dialogue.get('act2.fadedToast'), 4.5);
      if (this.night.weather && !this.scene.noWeather) setTimeout(() => this.hud.toast(this.dialogue.get(`weather.${this.night.weather}`), 4), 1800);
    });
  }

  wake(reason) {
    if (this.transition.busy) return;
    this.save.stats.wakes = (this.save.stats.wakes || 0) + 1;
    this.sfx.chargeStop();
    this.transition.run(() => {
      // Aufwachen beendet die Nacht: neue Türen, neues Traumgesetz. In der geteilten Nacht bestimmt das der Gastgeber.
      if (!this.net.isGuest) this.save.nights++;
      this.refreshNight();
      this.laws.set(this.night.laws);
      this.loadScene('lobby');
      this.placeAt(LOBBY_WAKE);
      this.resetClarity();
      this.post.params.flash = 0;
      this.persist();
      const line = reason === 'clarity' ? 'Die Klarheit ist verbraucht. Du wachst auf. Alles, was du gefunden hast, ist noch da.' : this.dialogue.pickVariant('wake')[0];
      this.hud.toast(line, 4.5);
      this.announceLaw();
    }, 2.0);
  }

  resetClarity() {
    this.clarity.max = this.upgrades.clarityMax(this.save);
    this.clarity.drain = CLARITY.drain * this.upgrades.clarityDrainMul(this.save);
    this.clarity.reset();
  }

  blinkFx() {
    this.post.params.blink = 1;
  }

  // Fähigkeit Blinzeln (Q): kurzer Sprung nach vorn
  doBlink() {
    if (this.blinkCd > 0) { this.sfx.deny(); return; }
    const drains = this.scene.drainsClarity;
    if (drains && this.clarity.value < BLINK.cost) { this.sfx.deny(); return; }
    const moved = blinkPlayer(this.player, this.scene.getColliders(this.player.flipped), BLINK.dist);
    if (!moved) { this.sfx.deny(); return; }
    if (drains) this.clarity.value -= BLINK.cost;
    this.blinkCd = BLINK.cooldown;
    this.eyeSmooth = null;
    this.blinkFx();
    this.sfx.blink();
    this.events.emit('ability', { kind: 'blink' });
  }

  takeDigit(n, text = null, ability = null) {
    if (this.save.carrying) return;
    if (ability && unlockAbility(this.save, ability)) {
      const key = ability === 'rewind' ? 'rewind.unlock' : ability === 'talk' ? 'talk.unlock' : ability === 'fallUp' ? 'fallUp.unlock' : `ability.${ability}`;
      setTimeout(() => this.hud.toast(this.dialogue.get(key), 5), 4200);
    }
    this.save.carrying = n;
    this.persist();
    this.sfx.digit();
    this.showCarry();
    this.post.params.flash = 0.35;
    // In Neuem Spiel+ gehört eine andere Ziffer zum Zimmer: dann ein neutraler Satz
    if (this.digitOf(n) !== n) text = this.dialogue.fill(this.dialogue.get('ng.digitTake'), { digit: this.digitOf(n) });
    this.hud.toast(text || this.dialogue.get('room1.digitTake'), 4.5);
    this.toastOnce('carryHint', 'Bring die Ziffer zur Uhr in der Lobby. Die leuchtende Tür im Zimmer führt zurück.');
  }

  useClock() {
    const book = this.dialogue;
    if (this.save.carrying) {
      const d = insertDigit(this.save);
      if (!d) return;
      this.persist();
      this.showCarry();
      this.scene.updateClock && this.scene.updateClock();
      this.sfx.digit();
      // Die zwölfte Ziffer: Akt III
      if (this.save.clockDigits.length >= 12 && !this.save.flags.act3) { this.startAct3(); return; }
      // Das nächste Zimmer wird sofort wach: Türen im Flur neu verteilen (Traumgesetz bleibt)
      this.refreshNight();
      if (this.sceneName === 'lobby') { this.loadScene('lobby'); this.scene.clock.pulse = 1; }
      setTimeout(() => this.sfx.clockTick(), 600);
      this.post.params.flash = 0.25;
      this.hud.toast(book.fill(book.get('clock.insert'), { digit: this.digitOf(d), time: this.clockText() }), 4.5);
      setTimeout(() => {
        const lines = book.get(`portier.afterDigit.${d}`);
        if (lines && this.mode === 'play' && this.sceneName === 'lobby' && !this.dlg.active) {
          this.talk(lines, book.get('portier.name'));
        }
      }, 2600);
      return;
    }
    const n = this.save.clockDigits.length;
    const text = n ? book.fill(book.get('clock.lookSome'), { time: this.clockText(), count: n }) : book.fill(book.get('clock.look'), { time: this.clockText() });
    this.hud.toast(text, 4.5);
  }

  collectItem(id) {
    if (!this.items.get(id)) {
      // Alte Belohnungen (vor den neuen Fundstücken) werden zu Schlafsand
      if (this.save.items[id]) return;
      this.save.items[id] = Date.now();
      this.collectSand(10);
      this.hud.toast(this.dialogue.get('finds.reward'), 3.2);
      this.persist();
      return;
    }
    const it = this.items.collect(this.save, id);
    if (!it) return;
    this.events.emit('find', { id });
    this.persist();
    this.sfx.pickup();
    this.openInspect(it, true);
  }

  // Alte Spielstände: Die 150 alten Fundstücke werden zu Schlafsand (3 pro Stück)
  migrateFinds() {
    const S = this.save;
    if (S.findsVersion === 2) return;
    const old = Object.keys(S.items || {}).filter((id) => !this.items.get(id));
    if (old.length) { S.sand += old.length * 3; S.migratedFinds = old.length; }
    if (S.items.r13_pflanze) S.items.m13 = S.items.r13_pflanze;
    S.findsVersion = 2;
  }

  // ---------- Fundstück betrachten ----------
  openInspect(it, fresh = false) {
    if (this.inspect) this.closeInspect();
    this.findMeshes = this.findMeshes || {};
    const mesh = this.findMeshes[it.id] || (this.findMeshes[it.id] = this.renderer.mesh(buildFindGeo(it.model, it.tint)));
    this.inspect = { it, mesh, draw: { mesh, model: m4(), visible: true }, yaw: 0.6, pitch: 0.35, t: 0 };
    const kinds = { memory: 'Erinnerungsstück', gift: 'Geschenk', curio: 'Kuriosität', depth: `Tiefen-Stück · Tiefe ${it.depth}` };
    const el = document.getElementById('inspect') || Object.assign(document.createElement('div'), { id: 'inspect' });
    document.body.appendChild(el);
    const extra = it.kind === 'depth' ? this.dialogue.fill(this.dialogue.get('finds.depthHint'), { n: this.depthPiecesFound(), total: this.depthPiecesTotal() })
      : it.kind === 'gift' ? this.dialogue.get('finds.giftHint')
      : it.kind === 'curio' ? this.dialogue.get('finds.curioHint')
      : this.dialogue.fill(this.dialogue.get('finds.memoryHint'), { n: this.items.ofKind('memory').filter((m) => this.save.items[m.id]).length });
    const esc = (t) => String(t).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
    el.innerHTML = `<div class="card"><p class="kind ${it.kind}">${fresh ? 'Gefunden · ' : ''}${kinds[it.kind]}</p><h2>${esc(it.name)}</h2><p class="line">${esc(it.line)}</p><p class="extra">${esc(extra)}</p><p class="keys">Maus bewegen: drehen · E oder Esc: weglegen</p></div>`;
    el.classList.remove('hidden');
    if (it.loreId) this.save.lore[it.loreId] = true;
  }
  closeInspect() {
    if (!this.inspect) return;
    this.inspect = null;
    const el = document.getElementById('inspect');
    if (el) el.classList.add('hidden');
    if (!this.save.flags.findsHint) { this.save.flags.findsHint = true; this.hud.toast(this.dialogue.get('finds.firstHint'), 6); }
  }
  // Ist gerade eine Kuriosität mit dieser Wirkung in der Hand?
  findEffect(effect) {
    const it = this.items.get(this.save.heldItem);
    return !!(it && it.kind === 'curio' && it.effect === effect);
  }
  // Geschenk an eine Figur. Liefert true, wenn ein Geschenk übergeben wurde.
  giveGift(npc) {
    const S = this.save;
    S.gifts = S.gifts || {};
    const g = this.items.ofKind('gift').find((x) => x.npc === npc && S.items[x.id] && !S.gifts[x.id]);
    if (!g) return false;
    S.gifts[g.id] = Date.now();
    const level = this.items.ofKind('gift').filter((x) => x.npc === npc && S.gifts[x.id]).length;
    this.persist();
    this.sfx.chime();
    const lines = this.dialogue.get(`gifts.${npc}`) || {};
    const say = (lines[g.id] || []).concat(lines[`level${level}`] || []);
    const names = { portier: this.dialogue.get('portier.name'), angler: 'Der Angler', archivar: 'Der Archivar', umbrella: 'Die Regenschirmfrau', laterne: 'Der Laternenanzünder', schnecke: 'Die Schnecke', fisch: 'Der Fischgast', lehrer: 'Der Kreidelehrer' };
    this.talk(say.length ? say : [this.dialogue.get('gifts.default')], names[npc] || '');
    if (npc === 'angler' || npc === 'fisch' || npc === 'schnecke') this.collectSand(15);
    return true;
  }
  // ---------- Tiefschlaf (Tiefe 6+) ----------
  enterDeep() {
    this.save.deepLevel = 1;
    this.startDeepLevel();
  }
  deeper() {
    this.save.deepLevel = (this.save.deepLevel || 1) + 1;
    this.startDeepLevel();
  }
  startDeepLevel() {
    if (this.transition.busy) return;
    const S = this.save;
    S.deepBest = Math.max(S.deepBest || 0, S.deepLevel);
    this.transition.run(() => {
      // Zwei zufällige Gesetze pro Ebene
      const rand = mulberry32((S.seed ^ (S.deepLevel * 7907)) >>> 0);
      const pool = this.data.dreamLaws.laws.filter((l) => l.id !== 'nothingStrange' && (l.minDepth || 0) <= (S.depth || 0));
      const a = pool[Math.floor(rand() * pool.length)], rest = pool.filter((l) => l !== a), b = rest[Math.floor(rand() * rest.length)];
      this.laws.set([a, b]);
      this.loadScene('deep');
      this.placeAt(this.scene.spawn);
      this.resetClarity();
      this.persist();
      if (this.scene.onEnter) this.scene.onEnter();
    }, 2.0);
  }

  // ---------- Ende „Wach“ (Tiefe 7) ----------
  depthPiecesFound() { return this.items.ofKind('depth').filter((i) => this.save.items[i.id]).length; }
  depthPiecesTotal() { return this.items.ofKind('depth').length; }
  endingAwake() {
    if (this.transition.busy) return;
    this.events.emit('ending', { kind: 'awake' });
    const S = this.save;
    this.director.silence(3);
    this.transition.run(() => {
      this.laws.set(null);
      this.music.stop();
      this.loadScene('room0');
      this.placeAt(this.scene.spawn);
      this.player.frozen = true;
      S.flags.awake = Date.now();
      this.persist();
      const lines = this.dialogue.get('awake.credits');
      const el = document.getElementById('credits');
      const esc = (t) => String(t).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
      el.innerHTML = '<div class="roll">' + lines.map(([t, c]) => `<p class="${c}">${esc(t) || '&nbsp;'}</p>`).join('') + '</div>';
      el.classList.remove('hidden');
      el.querySelector('.roll').addEventListener('animationend', () => {
        el.classList.add('hidden'); el.innerHTML = '';
        // Ganz am Ende: die echte Uhrzeit
        const w = document.createElement('div'); w.id = 'awake';
        w.innerHTML = `<p class="t">${esc(this.dialogue.fill(this.dialogue.get('awake.now'), { time: realTimeText() }))}</p><p class="s">${esc(this.dialogue.get('awake.last'))}</p>`;
        document.body.appendChild(w);
        setTimeout(() => { w.classList.add('away'); setTimeout(() => { w.remove(); this.player.frozen = false; this.backToHotel(); }, 2500); }, 9000);
      }, { once: true });
    }, 5.0);
  }

  upsideDown() { return (this.save.depth || 0) >= 4 && this.sceneName === 'lobby' && !this.filmMode && this.mode === 'play'; }
  // Kompass-Kuriosität: Pfeil zum nächsten noch nicht gefundenen Stück
  updateFinder() {
    let el = this.finderEl;
    const on = this.mode === 'play' && this.findEffect('finder') && this.scene.findTargets && !this.uiBlocking();
    const targets = on ? this.scene.findTargets() : [];
    if (!targets.length) { if (el) el.style.display = 'none'; return; }
    if (!el) { el = this.finderEl = document.createElement('div'); el.id = 'finder'; el.innerHTML = '<b>➤</b><span></span>'; document.body.appendChild(el); }
    const f = this.player.feetWorld(), fw = this.player.forwardWorld();
    let best = null, bd = 1e9;
    for (const p of targets) { const d = Math.hypot(p[0] - f[0], p[2] - f[2]); if (d < bd) { bd = d; best = p; } }
    const a = Math.atan2(best[0] - f[0], best[2] - f[2]) - Math.atan2(fw[0], fw[2]);
    el.style.display = 'flex';
    el.querySelector('b').style.transform = `rotate(${(-a * 180) / Math.PI - 90}deg)`;
    el.querySelector('span').textContent = `${Math.round(bd)} m`;
  }
  giftLevel(npc) {
    const S = this.save; if (!S.gifts) return 0;
    return this.items.ofKind('gift').filter((x) => x.npc === npc && S.gifts[x.id]).length;
  }

  collectSand(n) {
    if (this.upgrades.has(this.save, 'sandsieb')) n += 1;
    this.save.sand += n;
    this.save.stats.sandTotal += n;
    this.clarity.add(CLARITY.sandGain);
    this.sfx.sand();
    this.hud.setSand(this.save.sand, true);
    this.sandSaveTimer = 2;
  }

  openNotebook(fundbuero = false) {
    this.input.exitLock();
    this.notebook.open(this, fundbuero);
    this.sfx.ui();
  }

  openHotel(mode) {
    this.input.exitLock();
    this.hotel.open(this, mode);
    this.sfx.ui();
  }

  buyUpgrade(id) {
    const u = this.upgrades.buy(this.save, id);
    if (!u) { this.sfx.deny(); return; }
    this.persist();
    this.sfx.build();
    this.hud.setSand(this.save.sand, true);
    // Lobby neu aufbauen, Spieler bleibt stehen
    this.loadScene('lobby');
    this.hotel.render();
    this.hud.toast(`${u.name}: gebaut.`, 3.5);
    setTimeout(() => this.hud.toast(this.dialogue.get('portier.upgrade')[0], 4), 600);
  }

  startRollTween() {
    this.roll = this.save.settings.reduceMotion ? 0 : Math.PI;
  }

  toggleFullscreen(on) {
    const s = this.save.settings;
    s.fullscreen = on === undefined ? !s.fullscreen : !!on;
    this.applyFullscreen();
    this.persist();
  }
  applyFullscreen() {
    const on = !!this.save.settings.fullscreen;
    if (native) native.setFullscreen(on);
    else {
      try {
        if (on && !document.fullscreenElement) document.documentElement.requestFullscreen().catch(() => {});
        if (!on && document.fullscreenElement) document.exitFullscreen().catch(() => {});
      } catch (_) { /* Browser lässt es nicht zu */ }
    }
  }

  // Aufforderungen zeigen die echte Taste (neu belegt oder Gamepad-Knopf)
  keyLabel(lbl) {
    if (!lbl || typeof lbl !== 'string') return lbl;
    const m = /^([EF]) – /.exec(lbl);
    if (!m) return lbl;
    const def = m[1] === 'E' ? 'KeyE' : 'KeyF';
    const inp = this.input;
    const name = inp.lastDevice === 'pad' ? PAD_LABELS[def] : keyName(inp.bind[def] || def);
    return name + lbl.slice(1);
  }

  applySettings(fromMenu = false) {
    const s = this.save.settings;
    this.input.setBindings(s.keys || {});
    this.input.padSens = s.padSens ?? 1;
    this.input.invertY = !!s.invertY;
    this.input.toggleRun = !!s.toggleRun;
    document.documentElement.style.setProperty('--ui', String(s.uiScale || 1));
    document.body.classList.toggle('contrast', !!s.contrast);
    if (this._fsApplied !== !!s.fullscreen) { this._fsApplied = !!s.fullscreen; if (native || fromMenu) this.applyFullscreen(); }
    const q = QUALITY[s.quality] || QUALITY.mittel;
    const P = this.post.params;
    P.bloom = q.bloom;
    // Grafik I: Schatten, Umgebungsverdeckung, weites Leuchten je nach Qualität
    this.renderer.setShadowQuality(q.shadow || 0, q.shadowTaps || 8);
    this.post.ao = q.ao || 0;
    this.post.wideBloom = !!q.wideBloom;
    this.post.fxaa = !!q.fxaa;
    this.qualityBloom = q.bloom;
    this.baseEdgeBlur = s.reduceMotion ? 0 : q.edgeBlur;
    this.baseAberration = s.reduceMotion ? 0 : 0.006;
    P.edgeBlur = this.baseEdgeBlur;
    P.aberration = this.baseAberration;
    this.renderScale = q.scale;
    this.audio.setVolumes(s.music * 0.8, s.sfx);
    this.resize();
    if (fromMenu) this.persist();
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const w = Math.floor(this.canvas.clientWidth * dpr), h = Math.floor(this.canvas.clientHeight * dpr);
    if (this.canvas.width !== w || this.canvas.height !== h) {
      // Three.js führt die Größe selbst (ohne CSS zu ändern)
      this.renderer.three.setPixelRatio(1);
      this.renderer.three.setSize(w, h, false);
    }
    this.post.resize(w, h, this.renderScale || 0.85);
  }

  // ---------- Akt III: die zwölfte Ziffer ----------
  startAct3() {
    if (this.scene.playAct3) this.scene.playAct3();
    else { this.save.flags.act3 = true; this.save.flags.door13 = true; this.persist(); }
  }

  // ---------- Fähigkeit: Nach oben fallen (F) ----------
  nearFallSpot() {
    const spots = this.scene.fallSpots || [];
    const f = this.player.feetWorld();
    return spots.find((p) => Math.hypot(f[0] - p[0], f[2] - p[2]) < 1.6 && Math.abs(f[1] - p[1]) < 1.4);
  }
  fallUp() {
    const pl = this.player;
    if (!hasAbility(this.save, 'fallUp') || this.uiBlocking()) return;
    if (this.fallUpActive && !pl.flipped) this.fallUpActive = false;
    if (this.fallUpActive) {
      // zurückfallen: geht überall
      pl.flip();
      this.fallUpActive = false;
    } else {
      if (pl.flipped || !this.nearFallSpot()) { this.sfx.deny(); this.toastOnce('fallUpHint', this.dialogue.get('fallUp.hint')); return; }
      pl.flip();
      this.fallUpActive = true;
      this.fallUpAir = 0;
      if (this.scene.onFallUp) this.scene.onFallUp();
    }
    pl.vel[1] = Math.min(pl.vel[1], 0);
    this.eyeSmooth = null;
    this.sfx.fallUp();
    this.post.params.flash = 0.35;
    this.startRollTween();
  }
  updateFallUp(dt) {
    if (!this.fallUpActive) return;
    const pl = this.player;
    if (!pl.flipped) { this.fallUpActive = false; return; }
    this.fallUpAir = pl.onGround ? 0 : this.fallUpAir + dt;
    // Wer zu lange nach oben fällt, ohne irgendwo anzukommen, fällt sanft zurück
    if (this.fallUpAir > FALLUP.maxAir) {
      pl.flip();
      this.fallUpActive = false;
      this.eyeSmooth = null;
      this.startRollTween();
      this.hud.toast(this.dialogue.get('fallUp.tooFar'), 3.5);
    }
  }

  // ---------- Finale: Zimmer 13, Ende A, Auschecken ----------
  enterRoom13() {
    if (this.transition.busy) return;
    this.transition.run(() => {
      this.laws.set(null);
      this.weather.set(null);
      this.loadScene('room13');
      this.placeAt(this.scene.spawn);
      this.showCarry();
      if (this.scene.onEnter) this.scene.onEnter();
    }, 2.2);
  }
  endingA() {
    if (this.transition.busy || this.hostOnly()) return;
    this.events.emit('ending', { kind: 'A' });
    this.transition.run(() => {
      this.newGamePlus();
      this.hud.toast(this.dialogue.get('endA.toast'), 4);
      setTimeout(() => { if (this.sceneName === 'lobby' && !this.dlg.active) this.talk(this.dialogue.get('endA.portier'), this.dialogue.get('portier.name')); }, 2500);
    }, 2.4);
  }
  startCheckout(again = false) {
    if (this.transition.busy) return;
    this.events.emit('ending', { kind: 'checkout' });
    if (!again) { this.film.start(); return; }
    this.transition.run(() => {
      this.laws.set(null);
      this.weather.set(null);
      this.loadScene('sunrise');
      this.placeAt(this.scene.spawn);
      if (!again) setTimeout(() => this.showCredits(() => {
        this.save.flags.checkedOut = Date.now();
        this.persist();
        this.hud.toast(this.dialogue.get('checkout.done'), 6);
      }), 4000);
    }, 3.0);
  }
  enterRoom0() { this.enterPlace('room0'); }
  // Orte ohne Ziffer (Zimmer 0, Wintergarten)
  enterPlace(name) {
    if (this.transition.busy) return;
    this.transition.run(() => { this.loadScene(name); this.placeAt(this.scene.spawn); if (this.scene.onEnter) this.scene.onEnter(); }, 2.4);
  }
  backToHotel() {
    if (this.transition.busy) return;
    this.transition.run(() => {
      this.refreshNight();
      this.laws.set(this.night.laws);
      this.loadScene('lobby');
      this.placeAt({ pos: [-5.6, 0, 6.6], yaw: Math.PI });
    }, 2.0);
  }
  showCredits(onDone) {
    const el = document.getElementById('credits');
    if (!el) { onDone(); return; }
    const esc = (t) => String(t).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
    el.innerHTML = '<div class="roll">' + this.dialogue.get('credits').map(([t, c]) => `<p class="${c}">${esc(t) || '&nbsp;'}</p>`).join('') + '</div>';
    el.classList.remove('hidden');
    const roll = el.querySelector('.roll');
    roll.addEventListener('animationend', () => { el.classList.add('hidden'); el.innerHTML = ''; onDone(); }, { once: true });
  }

  // ---------- Neues Spiel+ („Noch eine Nacht“) ----------
  newGamePlus() {
    const s = this.save;
    s.run = (s.run || 1) + 1;
    s.depth = Math.min(MAX_DEPTH_NOW, depthOf(s) + 1);
    s.maxDepth = Math.max(s.maxDepth || 0, s.depth);
    s.clockDigits = [];
    s.clockOffset = 0;
    s.carrying = null;
    s.returnDigit = null;
    s.flags.act3 = false;
    s.flags.door13 = false;
    s.flags.r9_archiv = false;
    // Die Ziffern fliehen erneut, in andere Zimmer
    const rand = mulberry32((s.seed ^ (s.run * 7919)) >>> 0);
    const digits = Array.from({ length: 12 }, (_, i) => i + 1);
    for (let i = digits.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [digits[i], digits[j]] = [digits[j], digits[i]]; }
    s.digitMap = {};
    digits.forEach((d, i) => { s.digitMap[i + 1] = d; });
    s.nights++;
    s.flags.ngGreet = false;
    this.refreshNight();
    this.laws.set(this.night.laws);
    this.persist();
    this.loadScene('lobby');
    this.placeAt(LOBBY_WAKE);
    this.showCarry();
    this.hud.toast(this.dialogue.get(`depth.start${s.depth}`) || this.dialogue.fill(this.dialogue.get('ng.start'), { run: s.run }), 6);
    setTimeout(() => this.announceLaw(), 2200);
  }

  // Kompass (Ausbau): zeigt zitternd zum nächsten fehlenden Fundstück im Zimmer
  updateCompass(t) {
    const on = this.mode === 'play' && this.scene.roomNo && this.upgrades.has(this.save, 'kompass') && this.scene.whisperTargets && !this.uiBlocking();
    if (!on) { this.hud.setCompass(null); return; }
    const e = this.cam.pos;
    let best = null, bd = Infinity;
    for (const p of this.scene.whisperTargets()) {
      const d = Math.hypot(p[0] - e[0], p[2] - e[2]);
      if (d < bd) { bd = d; best = p; }
    }
    if (!best) { this.hud.setCompass(null); return; }
    const f = this.player.forwardWorld();
    const a = Math.atan2(best[0] - e[0], -(best[2] - e[2])) - Math.atan2(f[0], -f[2]);
    this.hud.setCompass(a + Math.sin(t * 23) * 0.12 + Math.sin(t * 7.1) * 0.08);
  }

  // Briefkasten (Ausbau): einmal pro Nacht ein Brief von dir an dich
  openLetter() {
    const s = this.save;
    if (s.letterNight === s.nights) { this.hud.toast(this.dialogue.get('letter.empty'), 3); return; }
    s.letterNight = s.nights;
    s.sand += 3;
    this.hud.setSand(s.sand, true);
    this.persist();
    this.sfx.pickup();
    const lines = this.dialogue.get('letter.lines');
    this.hud.toast(lines[s.nights % lines.length], 5.5);
  }

  // ---------- Händler und 03:33 ----------
  buyFromMerchant(id) {
    const offer = (this.data.items.merchant || []).find((m) => m.id === id);
    if (!offer || this.save.items[id] || this.save.sand < offer.price) { this.sfx.deny(); return; }
    this.save.sand -= offer.price;
    this.hud.setSand(this.save.sand, true);
    this.collectItem(id);
    this.sfx.tinyBell();
    this.hotel.render();
  }
  is0333() {
    if (this.save.debug0333) return true;
    const d = new Date();
    return d.getHours() === 3 && d.getMinutes() === 33;
  }

  // ---------- Debug ----------
  debugGoto(name, where) {
    if (this.mode !== 'play') return;
    this.loadScene(name);
    if (name === 'lobby') this.placeAt(LOBBY_SPAWN);
    else if (where === 'under') this.placeAt({ pos: [0, -0.6, 6], yaw: Math.PI }, true);
    else if (where === 'gallery') this.placeAt({ pos: [0, 16.3, -23.2], yaw: 0 });
    else this.placeAt(this.scene.spawn);
    this.resetClarity();
  }
  debugAct2() {
    this.save.flags.act2 = true;
    this.save.abilities.rewind = Date.now();
    this.save.abilities.talk = Date.now();
    this.persist();
    this.hud.toast('Akt II aktiv, Zurückspulen und Mit Dingen reden freigeschaltet.');
  }
  debugNextNight() {
    this.save.nights++;
    this.refreshNight();
    this.laws.set(this.night.laws);
    if (this.sceneName === 'lobby') this.loadScene('lobby');
    this.persist();
    this.announceLaw();
  }
  debugAct3() {
    this.save.clockDigits = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
    this.save.carrying = 12;
    this.save.flags.act2 = true;
    this.showCarry();
    this.refreshNight();
    this.persist();
    if (this.sceneName !== 'lobby') this.debugGoto('lobby');
    this.hud.toast('Elf Ziffern eingesetzt, die zwölfte in der Hand. An die Uhr damit.');
  }
  debugCheckout() {
    if (!this.save.room13SeenAt) this.save.room13SeenAt = Date.now() - 1000;
    this.save.lastSeen = Date.now() - 8 * 3600 * 1000 - 1000;
    writeSave(this.save);
    this.noHeartbeat = true;
    this.mode = 'reload';
    location.reload();
  }
  debugReset() {
    clearSave();
    location.reload();
  }

  // ---------- Game-Loop ----------
  frame(now) {
    requestAnimationFrame((t) => this.frame(t));
    let dt = (now - this.last) / 1000;
    this.last = now;
    if (dt > 0.1) dt = 0.1;
    if (dt <= 0) dt = 0.001;
    this.time += dt;
    const t = this.time;
    const inp = this.input;

    // Tasten
    inp.poll(dt);
    this.padNav.update();
    if (this.achievements) this.achievements.update(dt);
    if (inp.hit('F11')) this.toggleFullscreen();
    // Fotomodus: alle Anzeigen und die Hand ausblenden
    if (inp.hit('F10') && this.mode === 'play') {
      this.photoMode = !this.photoMode;
      document.body.classList.toggle('photo', this.photoMode);
    }
    if (inp.hit('F3')) this.showFps = !this.showFps;
    if (inp.hit('F9') && DEBUG) this.debug.toggle();
    if (this.mode === 'play') this.handleKeys();

    // Blick
    const pl = this.player;
    if (this.mode === 'play' && !this.uiBlocking()) {
      const sens = 0.0022 * this.save.settings.sens;
      const mir = this.laws.is('mirrorWorld') !== this.upsideDown() ? -1 : 1;
      pl.yaw += inp.mdx * sens * mir;
      pl.pitch -= inp.mdy * sens;
      pl.pitch = Math.max(-1.52, Math.min(1.52, pl.pitch));
    }
    if (this.inspect) {
      this.inspect.yaw += inp.mdx * 0.008; this.inspect.pitch += inp.mdy * 0.008; this.inspect.t += dt;
      if ((inp.hit('KeyE') || inp.hit('Escape')) && this.inspect.t > 0.4) this.closeInspect();
    }
    this.updateFinder();
    this.laws.noteLook(inp.mdx, inp.mdy, dt);
    const ts = this.mode === 'play' && this.scene.roomNo ? this.laws.timeScale() : 1;
    this.sceneTime += dt * ts;

    // Bewegung
    if (this.mode === 'play') {
      const blocked = this.uiBlocking();
      const k = (c) => (!blocked && inp.down(c) ? 1 : 0);
      const ax = blocked ? { x: 0, z: 0 } : inp.axis();
      const clamp1 = (v) => Math.max(-1, Math.min(1, v));
      const move = {
        fx: clamp1(k('KeyD') - k('KeyA') + k('ArrowRight') - k('ArrowLeft') + ax.x) * (this.laws.is('mirrorWorld') !== this.upsideDown() ? -1 : 1),
        fz: clamp1(k('KeyW') - k('KeyS') + k('ArrowUp') - k('ArrowDown') + ax.z),
        run: !!k('ShiftLeft') || !!k('ShiftRight'),
        jump: !blocked && inp.hit('Space'),
        float: !!k('Space'),
      };
      move.speedMul = this.laws.speedMul(move.fz);
      // Kuriositäten in der Hand
      if (this.findEffect('speed') && this.sceneName !== 'room11') move.speedMul *= 1.35;
      const moon = this.findEffect('moonjump');      pl.canFloat = hasAbility(this.save, 'float');
      pl.floatMax = this.upgrades.has(this.save, 'haengematte') ? 4.5 : 3;
      pl.lawGravity = this.laws.gravityMul() * (moon ? 0.55 : 1) * (this.mutations ? this.mutations.gravity(pl.feetWorld()) : 1);
      const wasGround = pl.onGround;
      let cols = this.scene.getColliders(pl.flipped);
      const others = !pl.flipped && this.net.colliders();
      if (others) { const base = cols; cols = base.concat(others); cols.terrain = base.terrain; }
      const info = movePlayer(pl, move, dt, cols);
      if (this.findEffect('glide') && !pl.onGround && !pl.flipped && pl.vel[1] < -2.4) pl.vel[1] = -2.4;      if (move.jump && wasGround && !pl.onGround) this.laws.onJump(pl);
      if (pl.floating && this.scene.drainsClarity) this.clarity.value = Math.max(0, this.clarity.value - ABILITIES.float.cost * dt);
      if (pl.onGround && info.moved > 0) {
        this.stepAcc += info.moved;
        this.bobPhase += info.moved * 3.2;
        if (this.stepAcc > (move.run ? 2.3 : 1.8)) {
          this.stepAcc = 0; if (!this.laws.onStep()) this.sfx.step();
          if (this.findEffect('steps')) { const P5 = [0, 2, 4, 7, 9, 12, 14]; this.stepNote = ((this.stepNote || 0) + 1 + Math.floor(Math.random() * 2)) % P5.length; this.sfx.tone(440 * Math.pow(2, (P5[this.stepNote] - 9) / 12), 0.9, 0.035, 'sine', 0.7); }
        }
      }
      if (info.landed && info.landSpeed > 4) this.sfx.land();
      this.save.playTime += dt;
      this.updateFallUp(dt);
    }

    // Geteilte Nacht
    this.net.update(dt);

    // Kamera
    this.updateCamera(dt, t);

    // Szene
    this.scene.update(dt * ts, this.sceneTime, this.cam);

    // Interaktion
    this.target = null;
    if (this.mode === 'play' && !this.uiBlocking()) this.target = this.findTarget();
    let lbl = this.target ? (typeof this.target.label === 'function' ? this.target.label() : this.target.label) : null;
    if (lbl && this.target) lbl = lieLabel(this, lbl, String(this.target.pos));
    if (!lbl && this.mode === 'play' && !this.uiBlocking() && this.scene.idlePrompt) lbl = this.scene.idlePrompt();
    if (!lbl && this.mode === 'play' && !this.uiBlocking() && hasAbility(this.save, 'fallUp')) {
      if (this.fallUpActive) lbl = this.dialogue.get('fallUp.back');
      else if (!this.player.flipped && this.nearFallSpot()) lbl = this.dialogue.get('fallUp.label');
    }
    this.hud.setPrompt(this.keyLabel(lbl));

    // Klarheit
    if (this.mode === 'play' && this.scene.drainsClarity && !this.uiBlocking()) {
      if (this.clarity.update(dt * ts * (this.scene.clarityScale ?? 1) * (this.findEffect('clarity') ? 0.6 : 1))) this.wake('clarity');
    }
    const P = this.post.params;
    const c = this.scene.drainsClarity ? this.clarity.ratio : 1;
    P.clarity = c;
    P.ringStrength = this.scene.drainsClarity && this.mode === 'play' ? 1 : 0;
    P.desat = c < 0.35 ? (0.35 - c) * 1.4 : 0;
    P.clarityPulse = c < 0.25 ? 0.4 * (0.5 + 0.5 * Math.sin(t * 2.2)) : 0;
    P.flash = Math.max(0, P.flash - dt * 1.1);
    P.blink = Math.max(0, P.blink - dt * 3.2);
    this.rewindCd = Math.max(0, (this.rewindCd || 0) - dt);
    if (this.mode === 'play' && !this.uiBlocking()) this.recordRewind(dt);
    this.updateRewind();
    this.blinkCd = Math.max(0, (this.blinkCd || 0) - dt);
    P.grain = 0.035;
    P.vignette = this.mode === 'title' ? 0.75 : 0.55;
    P.aberration = this.baseAberration;
    P.edgeBlur = this.baseEdgeBlur;
    this.laws.modifyPost(P);
    P.bloom = this.scene.noPost ? false : this.qualityBloom;
    if (this.scene.noPost) {
      // Zimmer 13: keine Nachbearbeitung
      P.grain = 0; P.vignette = 0; P.aberration = 0; P.edgeBlur = 0; P.ringStrength = 0; P.desat = 0; P.clarityPulse = 0; P.exposure = 1.0;
    } else P.exposure = 0.95;
    this.laws.update(dt);
    this.weather.update(dt);
    this.updateCompass(t);

    this.transition.update(dt);
    this.director.update(dt);
    if (this.mutations) this.mutations.update(this.sceneTime || 0);
    if (this.coop && this.mode === 'play') this.coop.update(dt, this.sceneTime || 0);
    this.film.update(dt);
    this.dlg.update(dt);
    this.hud.update(dt);
    if (this.sandSaveTimer > 0) { this.sandSaveTimer -= dt; if (this.sandSaveTimer <= 0) this.persist(); }

    // Zeichnen
    this.render(t);

    // FPS-Anzeige
    const f = this.fpsAcc;
    f.t += dt; f.n++;
    if (f.t >= 0.5) { f.fps = Math.round(f.n / f.t); f.t = 0; f.n = 0; }
    this.hud.setFps(this.showFps ? `${f.fps} FPS · ${this.renderer.stats.draws} Draw Calls · ${(this.renderer.stats.tris / 1000).toFixed(1)}k Dreiecke` : null);

    inp.endFrame();
  }

  handleKeys() {
    const inp = this.input;
    if (this.transition.busy) return;
    if (inp.hit('Escape')) {
      // Esc beendet im Browser zuerst den Pointer Lock; das öffnet bereits das Menü
      if (performance.now() - this.lastUnlock < 400) return;
      if (this.menus.pauseOpen) { this.menus.closePause(); inp.requestLock(); }
      else if (this.dlg.active) this.dlg.close();
      else if (this.notebook.active) this.notebook.close();
      else if (this.hotel.active) this.hotel.close();
      else { inp.exitLock(); this.menus.openPause(); }
      return;
    }
    if (this.menus.pauseOpen) return;
    if (inp.hit('KeyR') && !this.uiBlocking() && hasAbility(this.save, 'rewind')) this.startRewind();
    if (inp.hit('KeyF') && !this.uiBlocking()) this.fallUp();
    if (inp.hit('KeyQ') && !this.uiBlocking()) {
      this.save.stats.blinks = (this.save.stats.blinks || 0) + 1;
      if (this.scene.onBlink) this.scene.onBlink();
      else if (hasAbility(this.save, 'blink')) this.doBlink();
    }
    if (inp.hit('Tab')) {
      if (this.notebook.active) this.notebook.close();
      else if (this.hotel.active) this.hotel.close();
      else if (!this.dlg.active) this.openNotebook(false);
      return;
    }
    if (inp.hit('KeyE') || (this.dlg.active && (inp.hit('Space') || inp.hit('Enter')))) {
      if (this.dlg.active) { this.dlg.advance(); return; }
      if (this.notebook.active) { this.notebook.close(); return; }
      if (this.hotel.active) { this.hotel.close(); return; }
      const tg = this.findTarget();
      if (tg) {
        tg.use();
        // Geteiltes Rätsel: die anderen im selben Zimmer erleben dieselbe Aktion
        if (tg.shared && this.net.active && tg.key) this.events.emit('use', { scene: this.sceneName, key: tg.key });
      }
      else if (this.scene.onEmptyUse) this.scene.onEmptyUse();
    }
  }

  findTarget() {
    const eye = this.cam.pos;
    const f = this.player.forwardWorld();
    let best = null, bestD = Infinity;
    for (const it of this.scene.interactables) {
      if (!it.enabled()) continue;
      const vx = it.pos[0] - eye[0], vy = it.pos[1] - eye[1], vz = it.pos[2] - eye[2];
      const along = vx * f[0] + vy * f[1] + vz * f[2];
      if (along <= 0 || along > it.range) continue;
      const px = vx - f[0] * along, py = vy - f[1] * along, pz = vz - f[2] * along;
      const perp = Math.hypot(px, py, pz);
      if (perp > it.r) continue;
      if (along < bestD) { bestD = along; best = it; }
    }
    return best;
  }

  updateCamera(dt, t) {
    const cam = this.cam, pl = this.player;
    const aspect = this.canvas.width / Math.max(1, this.canvas.height);
    perspective(cam.proj, ((this.save.settings.fov + this.director.fov) * Math.PI) / 180, aspect, 0.05, 600);
    if (this.mode !== 'play' || !this.scene) {
      const tc = this.scene.titleCamera ? this.scene.titleCamera(t) : { pos: [0, 2, 5], target: [0, 2, 0] };
      cam.pos = tc.pos;
      cam.up = [0, 1, 0];
      lookAt(cam.view, tc.pos, tc.target, cam.up);
      invert(cam.invView, cam.view);
      return;
    }
    const rm = this.save.settings.reduceMotion;
    const bob = rm || !pl.onGround ? 0 : Math.sin(this.bobPhase) * 0.035;
    // weiches Treppensteigen
    const eyeG = pl.pos[1] + PLAYER.eye * this.laws.eyeScale();
    if (this.eyeSmooth === null || Math.abs(this.eyeSmooth - eyeG) > 1.2) this.eyeSmooth = eyeG;
    this.eyeSmooth += (eyeG - this.eyeSmooth) * Math.min(1, dt * 14);
    const eye = pl.toWorld([pl.pos[0], this.eyeSmooth + bob, pl.pos[2]]);
    const f = pl.forwardWorld();
    let up = pl.upWorld();
    if (this.roll > 0.0001) {
      // Kamera dreht sich nach dem Kippen weich in die neue Lage
      const a = this.roll;
      const c = Math.cos(a), s = Math.sin(a);
      const cr = [f[1] * up[2] - f[2] * up[1], f[2] * up[0] - f[0] * up[2], f[0] * up[1] - f[1] * up[0]];
      up = [up[0] * c + cr[0] * s, up[1] * c + cr[1] * s, up[2] * c + cr[2] * s];
      this.roll = Math.max(0, this.roll - dt * 3.4 * (0.35 + this.roll / Math.PI));
    }
    const tiltA = this.director.tilt + (this.upsideDown() ? Math.PI : 0);
    if (Math.abs(tiltA) > 1e-4) {
      // Regie: Kamera um die Blickachse kippen
      const a = tiltA, c2 = Math.cos(a), s2 = Math.sin(a);
      const cr = [f[1] * up[2] - f[2] * up[1], f[2] * up[0] - f[0] * up[2], f[0] * up[1] - f[1] * up[0]];
      up = [up[0] * c2 + cr[0] * s2, up[1] * c2 + cr[1] * s2, up[2] * c2 + cr[2] * s2];
    }
    cam.pos = eye;
    cam.up = up;
    lookAt(cam.view, eye, [eye[0] + f[0], eye[1] + f[1], eye[2] + f[2]], up);
    invert(cam.invView, cam.view);
  }

  render(t) {
    let env = this.scene.env();
    if (this.mode === 'play') {
      rememberEnv(this, this.sceneName, env);
      // Verschmolzen: auf der einen Seite (x > 0) gilt die Stimmung des anderen Zimmers
      if (this.mergeEnv) { const x = this.player.feetWorld()[0]; env = mergeEnv(env, this.mergeEnv, Math.max(0, Math.min(1, 0.5 + x / 16))); }
    }
    if (this.mode === 'play' && this.findEffect('light')) env.points = env.points.concat([{ pos: [this.cam.pos[0], this.cam.pos[1] - 0.3, this.cam.pos[2]], color: [0.7, 0.85, 1.25], range: 7 }]);
    env.time = t;
    env.wobbleScale = this.save.settings.reduceMotion ? 0 : 1;
    // Schatten und Randlicht je Ort (Szene kann eigene Werte setzen)
    if (env.shadow === undefined) env.shadow = this.scene.shadow ?? { range: 26 };
    if (env.rim === undefined) env.rim = this.scene.rim ?? 0.35;
    this.post.params.aoMul = this.scene.ao ?? 1;
    // Lichtstrahlen: Wo steht die Sonne auf dem Bild?
    this.post.shafts = (this.scene.shafts || 0) * (this.save.settings.flashProtect ? 0.6 : 1);
    this.post.sunUv = null;
    if (this.post.shafts > 0 && env.sky && env.sky.sunDir) {
      const s = env.sky.sunDir, c = this.cam.pos, vp = multiply(this._sunVP || (this._sunVP = m4()), this.cam.proj, this.cam.view);
      const p = [c[0] + s[0] * 500, c[1] + s[1] * 500, c[2] + s[2] * 500];
      const cw = vp[3] * p[0] + vp[7] * p[1] + vp[11] * p[2] + vp[15];
      if (cw > 0) {
        const u = ((vp[0] * p[0] + vp[4] * p[1] + vp[8] * p[2] + vp[12]) / cw) * 0.5 + 0.5;
        const v = ((vp[1] * p[0] + vp[5] * p[1] + vp[9] * p[2] + vp[13]) / cw) * 0.5 + 0.5;
        const off = Math.max(Math.abs(u - 0.5), Math.abs(v - 0.5));
        const fade = Math.max(0, Math.min(1, (1.1 - off) / 0.5));
        if (fade > 0) this.post.sunUv = [u, v, fade];
      }
    }
    if (this.mode === 'play' && !this.scene.noLaws) { this.laws.modifyEnv(env, this.player); this.weather.modifyEnv(env); }
    if (this.scene.roomNo && this.isFaded(this.scene.roomNo) && !this.scene.noFade) this.fadeEnv(env);
    if (this.scene.envOverride) this.scene.envOverride(env);
    let held = null;
    if (this.mode === 'play' && this.heldDraw && !this.notebook.active && !this.hotel.active && !this.scene.hideHeld && !this.photoMode) {
      const rm = this.save.settings.reduceMotion;
      const sway = rm ? 0 : Math.sin(this.bobPhase * 0.5) * 0.012;
      const hx = 0.3 + sway, hy = -0.27 + Math.abs(sway) * 0.6, hz = -0.62;
      const local = T(hx, hy, hz, 0.15, -0.5 + Math.sin(t * 0.7) * (rm ? 0 : 0.04), 0.08, 0.72);
      multiply(this.heldDraw.model, this.cam.invView, local);
      held = [this.heldDraw];
      if (this.handDraw) {
        multiply(this.handDraw.model, this.cam.invView, T(hx, hy, hz, 0, 0, 0, 1));
        held.push(this.handDraw);
      }
    }
    if (this.inspect) {
      // Fundstück groß vor der Kamera, mit der Maus drehbar
      const I = this.inspect, k = Math.min(1, I.t * 3), e = k * k * (3 - 2 * k);
      multiply(I.draw.model, this.cam.invView, multiply(m4(), T(0.08 * (1 - e), 0.02 - 0.07 * (1 - e), -0.75, 0, 0, 0, 0.5 + e * 0.55), T(0, 0, 0, I.pitch, I.yaw, 0)));
      held = (held || []).filter((d) => d !== this.heldDraw && d !== this.handDraw).concat([I.draw]);
    }
    if (this.scene.renderMonitor && this.mode === 'play') this.scene.renderMonitor(t);
    this.post.setCamera(this.cam.proj);
    this.post.begin();
    let extra = this.mode === 'play' && !this.scene.noLaws ? this.laws.extraDrawables().concat(this.weather.drawables()) : [];
    if (this.net.active) extra = extra.concat(this.net.drawables(this.cam));
    this.renderer.drawScene(extra.length ? this.scene.drawables.concat(extra) : this.scene.drawables, this.cam, env, held);
    this.director.applyPost(this.post.params, t);
    this.post.end(t, this.canvas.width, this.canvas.height);
  }
}

void compose;
