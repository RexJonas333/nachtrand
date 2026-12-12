// Regie: Stimmung je Ort (Farbe, Ton, Spannung), Werkzeuge für Grusel, Staunen und Rausch.
// Siehe Masterplan 2.0, Abschnitte „Regiebuch“ und „Gefühlskarte“.
import { midi } from '../audio/engine.js';

// tint/sat/contrast: Farbstimmung. drone: Grusel-Brummen (0..1). shimmer: Rausch-Klangflächen (0..1).
// dream: Grundglühen. vig/grain: Zuschlag auf Vignette und Korn. horror: zählt für den Grusel-Regler.
const MOODS = {
  title: { tint: [1, 1, 1], sat: 1, contrast: 1 },
  lobby: { tint: [1.05, 1.0, 0.92], sat: 1.06, contrast: 1.03 },
  corridor: { tint: [1.0, 0.99, 0.97], sat: 1.0, contrast: 1.03, drone: 0.06, horror: true },
  room1: { tint: [0.98, 0.98, 1.05], sat: 1.06, contrast: 1.05, shimmer: 0.12 },
  room2: { tint: [0.99, 1.02, 1.04], sat: 1.08, contrast: 1.0, drone: 0.1, horror: true },
  room3: { tint: [1.05, 1.02, 0.92], sat: 1.12, contrast: 1.02, linger: true },
  room4: { tint: [1.07, 0.99, 0.9], sat: 1.08, contrast: 1.0, linger: true },
  room5: { tint: [0.9, 0.95, 1.07], sat: 0.8, contrast: 1.09, drone: 0.45, vig: 0.15, grain: 0.015, horror: true },
  room6: { tint: [1.05, 0.98, 0.88], sat: 0.94, contrast: 1.1, drone: 0.3, horror: true },
  room7: { tint: [1.08, 1.02, 0.9], sat: 1.16, contrast: 1.02, shimmer: 0.35, dream: 0.08, linger: true },
  room8: { tint: [0.9, 0.95, 1.05], sat: 0.8, contrast: 1.12, drone: 0.6, vig: 0.2, grain: 0.015, horror: true },
  room9: { tint: [0.96, 0.96, 1.0], sat: 0.7, contrast: 1.04, drone: 0.3, vig: 0.1, horror: true },
  room10: { tint: [1.0, 0.96, 1.08], sat: 1.2, contrast: 1.02, shimmer: 0.4, dream: 0.1 },
  room11: { tint: [0.88, 0.98, 1.02], sat: 0.72, contrast: 1.15, drone: 0.8, vig: 0.25, grain: 0.03, horror: true },
  room12: { tint: [1.02, 1.0, 1.05], sat: 1.1, contrast: 1.06, shimmer: 0.3, dream: 0.05 },
  room13: { tint: [1, 1, 1], sat: 1, contrast: 1, silent: true },
  room0: { tint: [1.04, 1.0, 1.06], sat: 1.05, contrast: 1.0, shimmer: 0.25, linger: true },
  garden: { tint: [1.0, 1.04, 1.02], sat: 1.12, contrast: 1.02, shimmer: 0.2, linger: true },
  room14: { tint: [0.97, 0.98, 1.03], sat: 0.6, contrast: 1.06, drone: 0.25, shimmer: 0.15, horror: true },
  room15: { tint: [1.06, 0.98, 0.94], sat: 1.1, contrast: 1.02, shimmer: 0.3, dream: 0.06, linger: true },
  deep: { tint: [0.98, 0.96, 1.05], sat: 1.05, contrast: 1.08, drone: 0.2, shimmer: 0.25, dream: 0.05 },
  sunrise: { tint: [1.08, 1.0, 0.9], sat: 1.18, contrast: 1.08, shimmer: 0.2 },
};
const NEUTRAL = { tint: [1, 1, 1], sat: 1, contrast: 1 };
const GRUSEL = { sanft: 0.45, normal: 1, voll: 1.4 };
const lerp = (a, b, k) => a + (b - a) * k;

export class Director {
  constructor(game) {
    this.g = game;
    this.mood = NEUTRAL;
    this.cur = { tint: [1, 1, 1], sat: 1, contrast: 1, drone: 0, shimmer: 0, dream: 0, vig: 0, grain: 0 };
    this.tension = 0; this.tensionT = 0;       // zusätzliche Spannung durch Ereignisse
    this.rauschBoost = 0; this.rauschT = 0;    // zusätzlicher Rausch durch Ereignisse
    this.fov = 0; this.fovTarget = 0; this.fovRate = 1;
    this.tilt = 0; this.tiltTarget = 0; this.tiltRate = 1;
    this.duck = 1; this.duckTarget = 1; this.duckHold = 0; this.duckThen = null;
    this.base = null;
    this.nodes = null;
  }

  get depth() { return this.g.save.depth || 0; }
  get intensity() { return (GRUSEL[this.g.save.settings.grusel] ?? 1) * (1 + 0.15 * this.depth); }
  get flashProtect() { return !!this.g.save.settings.flashProtect; }

  setRoom(name) {
    // Ab Tiefe 2: Manche Zimmer haben vertauschte Farben
    let h = 0; for (const ch of name + (this.g.save.seed || 0)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    this.hueShift = this.depth >= 2 && /^room([1-9]|1[0-2])$/.test(name) && h % 2 ? ((h % 7) - 3) * 0.45 : 0;
    // Zurück in der Lobby nach einem Grusel-Zimmer: ein warmer Akkord, Geborgenheit
    this.lastHorror = !!(this.mood.horror && this.mood !== MOODS.corridor);
    if (name === 'lobby' && this.lastHorror) setTimeout(() => this.stinger('release'), 1600);
    this.mood = MOODS[name] || NEUTRAL;
    this.stillT = 0; this.lingerDone = false;
    this.tension = 0; this.rauschBoost = 0; this.fovTarget = 0; this.tiltTarget = 0;
  }

  // ---------- Werkzeuge ----------
  // Spannung für eine Weile anheben (0..1)
  pushTension(v, sec = 4) { this.tension = Math.max(this.tension, v); this.tensionT = Math.max(this.tensionT, sec); }
  // Rausch für eine Weile anheben (0..1), mit Aufbau
  rausch(v, sec = 20) { this.rauschTarget = Math.max(this.rauschTarget || 0, v); this.rauschT = Math.max(this.rauschT, sec); }
  // Vertigo-Zoom: Sichtfeld weiten (Grad), dann zurück
  fovKick(deg, rate = 1.2) { this.fovTarget = deg; this.fovRate = rate; }
  // Kamera kippen (Bogenmaß)
  tiltTo(rad, rate = 0.8) { this.tiltTarget = rad; this.tiltRate = rate; }
  // Stille vor dem Moment: alles leiser, nach `sec` wieder da, dann `then()`
  silence(sec = 1.5, then = null) { this.duckTarget = 0.08; this.duckHold = sec; this.duckThen = then; }

  // ---------- Klang ----------
  ensureAudio() {
    const A = this.g.audio;
    if (this.nodes || !A.ready) return !!this.nodes;
    const ctx = A.ctx;
    // Brummen: zwei tiefe, leicht verstimmte Sinustöne und dunkles Rauschen
    const droneGain = ctx.createGain(); droneGain.gain.value = 0;
    for (const f of [41.2, 41.9, 61.7]) {
      const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f;
      const g = ctx.createGain(); g.gain.value = f > 50 ? 0.25 : 0.5;
      o.connect(g).connect(droneGain); o.start();
    }
    const n = ctx.createBufferSource(); n.buffer = A.noiseBuffer(4); n.loop = true;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 180; lp.Q.value = 0.7;
    const ng = ctx.createGain(); ng.gain.value = 0.35;
    n.connect(lp).connect(ng).connect(droneGain); n.start();
    // Pulsieren des Brummens
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.13;
    const lfoG = ctx.createGain(); lfoG.gain.value = 0.25;
    const pulse = ctx.createGain(); pulse.gain.value = 1;
    lfo.connect(lfoG).connect(pulse.gain); lfo.start();
    droneGain.connect(pulse).connect(A.out(A.sfx, 0.35));
    // Rausch-Fläche: hohe, schwebende Töne mit langsamem Schweben
    const shimmerGain = ctx.createGain(); shimmerGain.gain.value = 0;
    shimmerGain.connect(A.out(A.music, 0.8));
    [81, 88, 95, 102, 76].forEach((m, i) => {
      const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = midi(m);
      const g = ctx.createGain(); g.gain.value = 0.18;
      const l = ctx.createOscillator(); l.frequency.value = 0.07 + i * 0.031;
      const lg = ctx.createGain(); lg.gain.value = 0.16;
      l.connect(lg).connect(g.gain); l.start();
      o.connect(g).connect(shimmerGain); o.start();
    });
    this.nodes = { droneGain, shimmerGain, lp };
    return true;
  }

  // Kurze Akzente
  stinger(kind) {
    this.caption('st_' + kind, { dread: '[ein tiefes Dröhnen]', awe: '[ein heller Akkord]', release: '[ein warmer Klang]' }[kind] || '[ein Klang]');
    const A = this.g.audio; if (!A.ready) return;
    const ctx = A.ctx, t = ctx.currentTime;
    const out = A.out(A.sfx, kind === 'awe' ? 0.9 : 0.6);
    if (kind === 'dread') {
      const o = ctx.createOscillator(); o.type = 'sine';
      o.frequency.setValueAtTime(70, t); o.frequency.exponentialRampToValueAtTime(28, t + 2.4);
      const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.5 * Math.min(1.2, this.intensity), t + 0.05); g.gain.exponentialRampToValueAtTime(0.0001, t + 2.6);
      o.connect(g).connect(out); o.start(t); o.stop(t + 2.7);
    } else {
      const notes = kind === 'awe' ? [69, 76, 81, 88, 93] : [60, 64, 67, 72, 76];
      notes.forEach((m, i) => {
        const o = ctx.createOscillator(); o.type = kind === 'awe' ? 'sine' : 'triangle';
        o.frequency.value = midi(m);
        const g = ctx.createGain(); const st = t + i * (kind === 'awe' ? 0.09 : 0.14);
        g.gain.setValueAtTime(0.0001, st); g.gain.exponentialRampToValueAtTime(0.05, st + 0.03);
        g.gain.exponentialRampToValueAtTime(0.0001, st + (kind === 'awe' ? 5 : 3.5));
        o.connect(g).connect(out); o.start(st); o.stop(st + 5.2);
      });
    }
  }

  // Schritt an einer Stelle der Welt, links/rechts nach Blickrichtung, leiser mit Abstand
  // Untertitel, gedrosselt, damit es nicht flackert
  caption(key, text) {
    const g = this.g;
    if (!g.save.settings.captions || g.mode !== 'play') return;
    const now = performance.now();
    this.capAt = this.capAt || {};
    if (now - (this.capAt[key] || 0) < 2500) return;
    this.capAt[key] = now;
    g.hud.caption(text);
  }
  step(pos, vol = 1) {
    {
      const cam = this.g.cam, f = this.g.player.forwardWorld();
      const dx = pos[0] - cam.pos[0], dz = pos[2] - cam.pos[2], d = Math.hypot(dx, dz) || 1;
      const side = (dx * -f[2] + dz * f[0]) / d, front = (dx * f[0] + dz * f[2]) / d;
      const dir = front < -0.5 ? 'hinter dir' : side > 0.4 ? 'rechts' : side < -0.4 ? 'links' : 'vor dir';
      this.caption('step', `[Schritte, ${dir}]`);
    }
    const A = this.g.audio; if (!A.ready) return;
    const ctx = A.ctx, t = ctx.currentTime;
    const cam = this.g.cam, f = this.g.player.forwardWorld();
    const dx = pos[0] - cam.pos[0], dz = pos[2] - cam.pos[2];
    const d = Math.hypot(dx, dz) || 1;
    const right = [-f[2], f[0]];
    const pan = Math.max(-1, Math.min(1, (dx * right[0] + dz * right[1]) / d));
    const n = ctx.createBufferSource(); n.buffer = A.noiseBuffer(1);
    const bp = ctx.createBiquadFilter(); bp.type = 'lowpass'; bp.frequency.value = 420;
    const g = ctx.createGain();
    const v = Math.min(1, 6 / d) * 0.6 * vol;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, v), t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
    const p = ctx.createStereoPanner(); p.pan.value = pan;
    n.connect(bp).connect(g).connect(p).connect(A.out(A.sfx, 0.5));
    n.start(t, Math.random() * 0.5, 0.2);
  }

  // ---------- Ablauf ----------
  update(dt) {
    const m = this.mood, k = Math.min(1, dt * 0.8), c = this.cur;
    const I = this.intensity, hor = m.horror ? I : 1;
    for (let i = 0; i < 3; i++) c.tint[i] = lerp(c.tint[i], m.tint[i], k);
    // Grusel-Regler: sanft nimmt Entsättigung und Härte zurück
    const sat = m.horror ? lerp(1, m.sat, Math.min(1.3, hor)) : m.sat;
    const con = m.horror ? lerp(1, m.contrast, Math.min(1.3, hor)) : m.contrast;
    c.sat = lerp(c.sat, sat, k); c.contrast = lerp(c.contrast, con, k);
    c.vig = lerp(c.vig, (m.vig || 0) * hor, k); c.grain = lerp(c.grain, (m.grain || 0) * hor, k);
    // Ereignis-Spannung klingt ab
    if (this.tensionT > 0) this.tensionT -= dt; else this.tension = Math.max(0, this.tension - dt * 0.15);
    const drone = m.silent ? 0 : Math.min(1, ((m.drone || 0) + this.tension) * I) * (this.g.findEffect('calm') ? 0.3 : 1);
    c.drone = lerp(c.drone, drone, Math.min(1, dt * 0.6));
    // Rausch: langsamer Aufbau (etwa 20 s), langsames Ausklingen
    if (this.rauschT > 0) this.rauschT -= dt; else this.rauschTarget = 0;
    const rTarget = (this.rauschTarget || 0);
    this.rauschBoost = lerp(this.rauschBoost, rTarget, Math.min(1, dt * (rTarget > this.rauschBoost ? 0.12 : 0.25)));
    c.dream = lerp(c.dream, (m.dream || 0) + this.rauschBoost + (this.g.findEffect('sparkle') ? 0.12 : 0), Math.min(1, dt * 0.5));
    c.shimmer = lerp(c.shimmer, m.silent ? 0 : Math.min(1, (m.shimmer || 0) * (m.horror ? 1 : 1 + 0.3 * this.depth) + this.rauschBoost * 0.8), Math.min(1, dt * 0.5));
    // Verweilen in der Idylle: Wer still steht und schaut, wird belohnt
    if (m.linger && !this.lingerDone) {
      const pl = this.g.player, sp = Math.hypot(pl.vel[0], pl.vel[2]);
      this.stillT = pl.onGround && sp < 0.2 && !this.g.uiBlocking() ? this.stillT + dt : 0;
      if (this.stillT > 8) { this.lingerDone = true; this.rausch(0.22, 16); this.stinger('awe'); }
    }
    // Kamera
    const rm = this.g.save.settings.reduceMotion;
    this.fov = lerp(this.fov, rm ? 0 : this.fovTarget, Math.min(1, dt * this.fovRate));
    this.tilt = lerp(this.tilt, rm ? 0 : this.tiltTarget, Math.min(1, dt * this.tiltRate));
    // Stille
    if (this.duckHold > 0) { this.duckHold -= dt; if (this.duckHold <= 0) { this.duckTarget = 1; const f = this.duckThen; this.duckThen = null; if (f) f(); } }
    this.duck = lerp(this.duck, this.duckTarget, Math.min(1, dt * (this.duckTarget < this.duck ? 3 : 0.9)));
    // Klang anwenden
    if (this.ensureAudio()) {
      const A = this.g.audio, t = A.ctx.currentTime;
      this.nodes.droneGain.gain.setTargetAtTime(c.drone * 0.22 * this.duck, t, 0.3);
      this.nodes.lp.frequency.setTargetAtTime(140 + c.drone * 260, t, 0.5);
      this.nodes.shimmerGain.gain.setTargetAtTime(c.shimmer * 0.06 * this.duck, t, 0.5);
      A.master.gain.setTargetAtTime(0.9 * this.duck, t, 0.15);
      const quiet = this.g.findEffect('quiet');
      if (A.music && A.musicLevel !== undefined && quiet !== this.wasQuiet) { this.wasQuiet = quiet; A.music.gain.setTargetAtTime(quiet ? 0 : A.musicLevel, t, 0.4); }
    }
  }

  // Wird kurz vor der Nachbearbeitung aufgerufen
  applyPost(P, t) {
    const c = this.cur;
    if (!this.base) this.base = { vignette: P.vignette, grain: P.grain, bloomStrength: P.bloomStrength };
    P.tint = c.tint; P.sat = c.sat * (1 + c.dream * 0.35); P.contrast = c.contrast;
    P.vignette = this.base.vignette + c.vig; P.grain = this.base.grain + c.grain;
    P.bloomStrength = this.base.bloomStrength * (1 + c.dream * 1.6);
    const fp = this.flashProtect, rm = this.g.save.settings.reduceMotion;
    P.dream = c.dream;
    P.hue = (fp ? 0 : Math.sin(t * 0.11) * c.dream * 0.9) + (this.hueShift || 0);
    P.warp = rm ? 0 : c.dream * (fp ? 0.004 : 0.012);
    if (fp) P.flash = Math.min(P.flash, 0.25);
  }
}
