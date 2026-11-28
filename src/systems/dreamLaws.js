// Traumgesetze: pro Nacht eines. Jedes verändert sichtbar oder hörbar die Welt.
import { Geo, BOX } from '../core/geometry.js';
import { T } from '../core/math.js';
import { mulberry32 } from '../core/rng.js';

const PAUSE_CYCLE = 30, PAUSE_LEN = 3;

export class DreamLaws {
  constructor(game) {
    this.game = game;
    this.active = null;
    this.t = 0;
    this.whisperT = 0;
    this.warned = false;
    this.rainDraw = null;
    this.stepIdx = 0;
  }

  set(law) {
    this.active = law || null;
    this.t = 0;
    this.warned = false;
    const rain = this.is('sideRain');
    this.game.sfx.rain(rain);
    if (rain && !this.rainDraw) this.rainDraw = this.buildRain();
  }

  get id() { return this.active ? this.active.id : null; }
  is(id) { return !!this.active && this.active.id === id; }

  buildRain() {
    const rand = mulberry32(77);
    const g = new Geo(rand);
    for (let i = 0; i < 650; i++) {
      const c = [(rand() - 0.5) * 44, (rand() - 0.5) * 18, (rand() - 0.5) * 44];
      const len = 0.5 + rand() * 0.6;
      const start = g.p.length;
      g.add(BOX, T(0, 0, 0, 0, 0, 0.12, len, 0.012, 0.012), [0.75, 0.85, 1.0], 1.2);
      // Mittelpunkt im Normalen-Kanal ablegen (siehe Regen-Modus im Shader)
      for (let k = start; k < g.n.length; k += 3) { g.n[k] = c[0]; g.n[k + 1] = c[1]; g.n[k + 2] = c[2]; }
    }
    const mesh = this.game.renderer.mesh(g);
    return { mesh, model: T(), visible: true, rain: 7.5, additive: true, unlit: true, alpha: 0.32 };
  }

  extraDrawables() {
    return this.is('sideRain') && this.rainDraw ? [this.rainDraw] : [];
  }

  // Bewegung
  speedMul(fz) {
    if (!this.is('backwards')) return 1;
    return fz < 0 ? 1.9 : fz > 0 ? 0.72 : 1;
  }

  onJump(pl) {
    if (this.is('fallUp')) pl.floatUp = 1.0;
  }

  gravityMul() {
    if (!this.is('gravityPause')) return 1;
    const c = this.t % PAUSE_CYCLE;
    return c >= PAUSE_CYCLE - PAUSE_LEN ? 0.0 : 1;
  }

  // true, wenn der Schritt-Klang ersetzt wurde
  onStep() {
    if (!this.is('pianoSteps')) return false;
    this.game.sfx.pianoStep(this.stepIdx++);
    return true;
  }

  modifyEnv(env, player) {
    if (!this.active) return env;
    if (this.is('warmFog')) {
      const c = env.fog.color;
      env.fog.color = [c[0] * 0.4 + 0.62, c[1] * 0.4 + 0.3, c[2] * 0.4 + 0.18];
      env.fog.near *= 0.8;
    }
    if (this.is('nearHorizon')) {
      env.fog.near *= 0.3;
      env.fog.far *= 0.42;
    }
    if (this.is('sunFollows') && env.sky) {
      const f = player.forwardWorld();
      const l = Math.hypot(f[0], f[2]) || 1;
      const d = [f[0] / l * 0.95, 0.22, f[2] / l * 0.95];
      env.sky.sunDir = d;
      env.sky.sunDir2 = [d[0], -0.22, d[2]];
      env.sky.sunCol = [1.2, 0.9, 0.7];
      env.sky.sunCol2 = [1.2, 0.9, 0.7];
    }
    if (this.is('nothingStrange')) env.wobbleScale = 0;
    return env;
  }

  modifyPost(P) {
    if (!this.is('nothingStrange')) return;
    P.aberration = 0;
    P.edgeBlur = 0;
    P.grain = 0.008;
    P.vignette = 0.2;
  }

  update(dt) {
    if (!this.active) return;
    const g = this.game;
    this.t += dt;
    if (this.is('gravityPause')) {
      const c = this.t % PAUSE_CYCLE;
      if (c > PAUSE_CYCLE - PAUSE_LEN - 1.2 && c < PAUSE_CYCLE - PAUSE_LEN && !this.warned) {
        this.warned = true;
        g.sfx.chime();
        g.toastOnce('pauseWarn', g.dialogue.get('law.pauseWarn'));
      }
      if (c < 1) this.warned = false;
    }
    if (this.is('whisperItems') && g.mode === 'play' && g.scene.whisperTargets) {
      this.whisperT -= dt;
      if (this.whisperT <= 0) {
        this.whisperT = 2.4;
        const eye = g.cam.pos;
        let best = Infinity;
        for (const p of g.scene.whisperTargets()) {
          const d = Math.hypot(p[0] - eye[0], p[1] - eye[1], p[2] - eye[2]);
          if (d < best) best = d;
        }
        if (best < 16) g.sfx.whisper(1 - best / 16);
      }
    }
  }
}
