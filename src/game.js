// Spiel-Steuerung: Zustände, Szenenwechsel, Interaktion, Game-Loop.
import { DEBUG, QUALITY, PLAYER, CLARITY } from './config.js';
import { Renderer } from './core/renderer.js';
import { PostFX } from './render/postfx.js';
import { Input } from './core/input.js';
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
import { roomAvailable, nightRandom, lockedDoorLine } from './systems/night.js';
import { buildLobby, LOBBY_SPAWN, LOBBY_WAKE } from './world/lobby.js';
import { buildRoom01 } from './world/rooms/room01.js';
import { buildHeldGeo } from './world/heldItem.js';

const SCENES = { lobby: buildLobby, room1: buildRoom01 };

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
    this.hud = new Hud();
    this.dialogue = new DialogueBook(data.dialogues);
    this.items = new ItemDB(data.items, data.lore);
    this.roomsData = data.rooms;
    this.dlg = new DialogueUI(() => { if (this.sfx.ok && Math.random() < 0.5) this.sfx.tone(900 + Math.random() * 200, 0.04, 0.008, 'sine', 0.1); });
    this.notebook = new Notebook(() => this.afterUi());
    this.menus = new Menus(this);
    this.transition = new Transition(this.post, this.sfx);
    this.debug = new DebugPanel(this);
    this.clarity = new Clarity();
    this.player = new Player();

    this.save = loadSave();
    this.hadSave = !!this.save;
    if (!this.save) this.save = defaultSave();
    checkCheckout(this.save);
    startHeartbeat(() => (this.mode === 'play' || this.hadSave ? this.save : null), (s) => writeSave(s));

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
    this.menus.showSelect((id) => {
      this.save.heldItem = id;
      this.persist();
      this.buildHeld();
      this.mode = 'intro';
      this.menus.showIntro(this.dialogue.get('intro'), () => {
        this.loadScene('lobby');
        this.placeAt(LOBBY_SPAWN);
        this.enterPlay();
        this.sfx.bell();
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
  }

  enterPlay() {
    this.mode = 'play';
    this.hud.show(true);
    this.hud.setCarry(this.save.carrying);
    this.hud.setSand(this.save.sand);
    this.clarity.reset();
    this.music.play(this.scene.music);
    this.input.requestLock();
  }

  toTitle() {
    this.persist();
    this.mode = 'title';
    this.hud.show(false);
    this.input.exitLock();
    this.loadScene('lobby');
    this.music.play('hush');
    this.menus.showTitle(true, () => this.continueGame(), () => this.newGame());
  }

  buildHeld() {
    if (this.heldMesh) this.renderer.disposeMesh(this.heldMesh);
    this.heldMesh = this.renderer.mesh(buildHeldGeo(this.save.heldItem || 'laterne'));
    this.heldDraw = { mesh: this.heldMesh, model: m4(), visible: true };
  }

  loadScene(name) {
    if (this.scene) this.scene.dispose();
    this.scene = SCENES[name](this);
    this.sceneName = name;
    if (this.mode === 'play') this.music.play(this.scene.music);
  }

  placeAt(spawn, flipped = false) {
    this.player.place(spawn.pos, spawn.yaw, flipped);
    this.player.gravityScale = 1;
    this.player.terminal = PLAYER.terminal;
    this.eyeSmooth = null;
    this.roll = 0;
  }

  // ---------- Spiel-Aktionen ----------
  persist() { writeSave(this.save); }
  clockMinutes() { return clockMinutes(this.save); }
  clockText() { return formatClock(this.clockMinutes()); }
  nightRand() { return nightRandom(this.save); }
  roomAvailable(i) { return roomAvailable(this.save, this.roomsData, i); }
  uiBlocking() { return this.mode !== 'play' || this.dlg.active || this.notebook.active || this.menus.pauseOpen || this.transition.busy; }
  afterUi() { if (this.mode === 'play') this.input.requestLock(); }

  toast(text) { this.hud.toast(text); }
  toastOnce(key, text) {
    if (this.save.flags['t_' + key]) return;
    this.save.flags['t_' + key] = true;
    this.persist();
    this.hud.toast(text, 4.5);
  }

  talk(lines, speaker) {
    if (!lines || !lines.length) return;
    this.persist();
    this.dlg.open(lines, speaker);
  }

  tryDoor(i) {
    if (!this.roomAvailable(i)) {
      this.sfx.deny();
      const room = this.roomsData.rooms[String(i)];
      const pending = room && !room.available && i === 2 && this.save.clockDigits.includes(1);
      this.hud.toast(pending ? 'Zimmer 2 wird noch geträumt. Bald.' : lockedDoorLine(this.roomsData, i));
      return;
    }
    this.enterRoom(i);
  }

  enterRoom(i) {
    const name = 'room' + i;
    if (!SCENES[name]) return;
    this.transition.run(() => {
      this.save.nights++;
      this.persist();
      this.loadScene(name);
      this.placeAt(this.scene.spawn);
      this.clarity.reset();
      if (this.scene.onEnter) this.scene.onEnter();
    });
  }

  wake(reason) {
    if (this.transition.busy) return;
    this.sfx.chargeStop();
    this.transition.run(() => {
      this.loadScene('lobby');
      this.placeAt(LOBBY_WAKE);
      this.clarity.reset();
      this.post.params.flash = 0;
      this.persist();
      const line = reason === 'clarity' ? 'Die Klarheit ist verbraucht. Du wachst auf. Alles, was du gefunden hast, ist noch da.' : this.dialogue.pickVariant('wake')[0];
      this.hud.toast(line, 4.5);
    }, 2.0);
  }

  takeDigit(n) {
    if (this.save.carrying) return;
    this.save.carrying = n;
    this.persist();
    this.sfx.digit();
    this.hud.setCarry(n);
    this.post.params.flash = 0.35;
    this.hud.toast(this.dialogue.get('room1.digitTake'), 4);
    this.toastOnce('carryHint', 'Bring die Ziffer zur Uhr in der Lobby. Die Tür im Salz führt zurück.');
  }

  useClock() {
    const book = this.dialogue;
    if (this.save.carrying) {
      const d = insertDigit(this.save);
      if (!d) return;
      this.persist();
      this.hud.setCarry(null);
      this.scene.updateClock && this.scene.updateClock();
      this.sfx.digit();
      setTimeout(() => this.sfx.clockTick(), 600);
      this.post.params.flash = 0.25;
      this.hud.toast(book.fill(book.get('clock.insert'), { digit: d, time: this.clockText() }), 4.5);
      setTimeout(() => {
        if (this.mode === 'play' && this.sceneName === 'lobby' && !this.dlg.active) {
          this.talk(book.get('portier.afterDigit1'), book.get('portier.name'));
          this.save.flags.portierAfterDigit1 = true;
          this.persist();
        }
      }, 2600);
      return;
    }
    const n = this.save.clockDigits.length;
    const text = n ? book.fill(book.get('clock.lookSome'), { time: this.clockText(), count: n }) : book.fill(book.get('clock.look'), { time: this.clockText() });
    this.hud.toast(text, 4.5);
  }

  collectItem(id) {
    const it = this.items.collect(this.save, id);
    if (!it) return;
    this.persist();
    this.sfx.pickup();
    this.hud.toast(`Gefunden: ${it.name}`, 3.2);
    this.toastOnce('notebookHint', 'Tab öffnet das Notizbuch.');
  }

  collectSand(n) {
    this.save.sand += n;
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

  startRollTween() {
    this.roll = this.save.settings.reduceMotion ? 0 : Math.PI;
  }

  applySettings(fromMenu = false) {
    const s = this.save.settings;
    const q = QUALITY[s.quality] || QUALITY.mittel;
    const P = this.post.params;
    P.bloom = q.bloom;
    P.edgeBlur = s.reduceMotion ? 0 : q.edgeBlur;
    P.aberration = s.reduceMotion ? 0 : 0.006;
    this.renderScale = q.scale;
    this.audio.setVolumes(s.music * 0.8, s.sfx);
    this.resize();
    if (fromMenu) this.persist();
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const w = Math.floor(this.canvas.clientWidth * dpr), h = Math.floor(this.canvas.clientHeight * dpr);
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
    }
    this.post.resize(w, h, this.renderScale || 0.85);
  }

  // ---------- Debug ----------
  debugGoto(name, where) {
    if (this.mode !== 'play') return;
    this.loadScene(name);
    if (name === 'lobby') this.placeAt(LOBBY_SPAWN);
    else if (where === 'under') this.placeAt({ pos: [0, -0.6, 6], yaw: Math.PI }, true);
    else if (where === 'gallery') this.placeAt({ pos: [0, 16.3, -23.2], yaw: 0 });
    else this.placeAt(this.scene.spawn);
    this.clarity.reset();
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
    if (inp.hit('F3')) this.showFps = !this.showFps;
    if (inp.hit('F9') && DEBUG) this.debug.toggle();
    if (this.mode === 'play') this.handleKeys();

    // Blick
    const pl = this.player;
    if (this.mode === 'play' && !this.uiBlocking()) {
      const sens = 0.0022 * this.save.settings.sens;
      pl.yaw += inp.mdx * sens;
      pl.pitch -= inp.mdy * sens;
      pl.pitch = Math.max(-1.52, Math.min(1.52, pl.pitch));
    }

    // Bewegung
    if (this.mode === 'play') {
      const blocked = this.uiBlocking();
      const k = (c) => (!blocked && inp.down(c) ? 1 : 0);
      const move = {
        fx: k('KeyD') - k('KeyA') + k('ArrowRight') - k('ArrowLeft'),
        fz: k('KeyW') - k('KeyS') + k('ArrowUp') - k('ArrowDown'),
        run: !!k('ShiftLeft') || !!k('ShiftRight'),
        jump: !blocked && inp.hit('Space'),
      };
      const info = movePlayer(pl, move, dt, this.scene.getColliders(pl.flipped));
      if (pl.onGround && info.moved > 0) {
        this.stepAcc += info.moved;
        this.bobPhase += info.moved * 3.2;
        if (this.stepAcc > (move.run ? 2.3 : 1.8)) { this.stepAcc = 0; this.sfx.step(); }
      }
      if (info.landed && info.landSpeed > 4) this.sfx.land();
      this.save.playTime += dt;
    }

    // Kamera
    this.updateCamera(dt, t);

    // Szene
    this.scene.update(dt, t, this.cam);

    // Interaktion
    this.target = null;
    if (this.mode === 'play' && !this.uiBlocking()) this.target = this.findTarget();
    const lbl = this.target ? (typeof this.target.label === 'function' ? this.target.label() : this.target.label) : null;
    this.hud.setPrompt(lbl);

    // Klarheit
    if (this.mode === 'play' && this.scene.drainsClarity && !this.uiBlocking()) {
      if (this.clarity.update(dt)) this.wake('clarity');
    }
    const P = this.post.params;
    const c = this.scene.drainsClarity ? this.clarity.ratio : 1;
    P.clarity = c;
    P.ringStrength = this.scene.drainsClarity && this.mode === 'play' ? 1 : 0;
    P.desat = c < 0.35 ? (0.35 - c) * 1.4 : 0;
    P.clarityPulse = c < 0.25 ? 0.4 * (0.5 + 0.5 * Math.sin(t * 2.2)) : 0;
    P.flash = Math.max(0, P.flash - dt * 1.1);
    P.grain = 0.035;
    P.vignette = this.mode === 'title' ? 0.75 : 0.55;

    this.transition.update(dt);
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
      else { inp.exitLock(); this.menus.openPause(); }
      return;
    }
    if (this.menus.pauseOpen) return;
    if (inp.hit('Tab')) {
      if (this.notebook.active) this.notebook.close();
      else if (!this.dlg.active) this.openNotebook(false);
      return;
    }
    if (inp.hit('KeyE') || (this.dlg.active && (inp.hit('Space') || inp.hit('Enter')))) {
      if (this.dlg.active) { this.dlg.advance(); return; }
      if (this.notebook.active) { this.notebook.close(); return; }
      const tg = this.findTarget();
      if (tg) tg.use();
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
    perspective(cam.proj, (this.save.settings.fov * Math.PI) / 180, aspect, 0.05, 600);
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
    const eyeG = pl.pos[1] + PLAYER.eye;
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
    cam.pos = eye;
    cam.up = up;
    lookAt(cam.view, eye, [eye[0] + f[0], eye[1] + f[1], eye[2] + f[2]], up);
    invert(cam.invView, cam.view);
  }

  render(t) {
    const env = this.scene.env();
    env.time = t;
    env.wobbleScale = this.save.settings.reduceMotion ? 0 : 1;
    let held = null;
    if (this.mode === 'play' && this.heldDraw && !this.notebook.active) {
      const rm = this.save.settings.reduceMotion;
      const sway = rm ? 0 : Math.sin(this.bobPhase * 0.5) * 0.012;
      const local = T(0.3 + sway, -0.27 + Math.abs(sway) * 0.6, -0.62, 0.15, -0.5 + Math.sin(t * 0.7) * (rm ? 0 : 0.04), 0.08, 0.72);
      multiply(this.heldDraw.model, this.cam.invView, local);
      held = [this.heldDraw];
    }
    this.post.begin();
    this.renderer.drawScene(this.scene.drawables, this.cam, env, held);
    this.post.end(t, this.canvas.width, this.canvas.height);
  }
}

void compose;
