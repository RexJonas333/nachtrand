// Traumgesetze: pro Nacht eines (ab Neuem Spiel+ zwei). Jedes verändert sichtbar oder hörbar die Welt.
import { Geo, BOX, sphere, disc, cone } from '../core/geometry.js';
import { T, compose } from '../core/math.js';
import { mulberry32 } from '../core/rng.js';

const PAUSE_CYCLE = 30, PAUSE_LEN = 3;

export class DreamLaws {
  constructor(game) {
    this.game = game;
    this.actives = [];
    this.t = 0;
    this.whisperT = 0;
    this.warned = false;
    this.rainDraw = null;
    this.stepIdx = 0;
    this.sceneExtras = [];
    this.sceneMeshes = [];
    this.duck = 1;
    this.lookT = 0;
  }

  // law: ein Gesetz, eine Liste von Gesetzen oder null
  set(law) {
    this.actives = (Array.isArray(law) ? law : law ? [law] : []).filter(Boolean);
    this.t = 0;
    this.warned = false;
    const rain = this.is('sideRain');
    this.game.sfx.rain(rain);
    if (rain && !this.rainDraw) this.rainDraw = this.buildRain();
  }

  get active() { return this.actives[0] || null; }
  get id() { return this.active ? this.active.id : null; }
  is(id) { return this.actives.some((l) => l.id === id); }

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
    return { mesh, model: T(), visible: true, rain: 7.5, rainVel: [7.5, -1.2, 0], additive: true, unlit: true, alpha: 0.32 };
  }

  // Pro Zimmer: blaue Laternen und Tag-Pfützen rund um den Startpunkt
  onScene(scene) {
    const r = this.game.renderer;
    for (const m of this.sceneMeshes) r.disposeMesh(m);
    this.sceneMeshes = [];
    this.sceneExtras = [];
    this.blueSpots = [];
    if (!scene.roomNo || !scene.spawn) return;
    const sp = scene.spawn.pos;
    const rand = mulberry32(scene.roomNo * 131 + 7);
    if (this.is('blueQuiet')) {
      const g = new Geo(rand);
      for (let i = 0; i < 7; i++) {
        const a = rand() * Math.PI * 2, d = 4 + rand() * 12;
        const p = [sp[0] + Math.cos(a) * d, sp[1] + 1.3 + rand() * 1.2, sp[2] - Math.abs(Math.sin(a)) * d];
        this.blueSpots.push(p);
        g.add(sphere(8, 6), T(p[0], p[1], p[2], 0, 0, 0, 0.32), [0.2, 0.45, 1.0], 2.2);
        g.add(cone(6, 0.2, 0.25), T(p[0], p[1] + 0.3, p[2]), [0.12, 0.2, 0.5]);
      }
      const mesh = r.mesh(g);
      this.sceneMeshes.push(mesh);
      this.sceneExtras.push({ mesh, model: T(), visible: true, wobble: 0.15 });
    }
    if (this.is('puddlesDay')) {
      const g = new Geo(rand);
      for (let i = 0; i < 6; i++) {
        const a = rand() * Math.PI * 2, d = 2 + rand() * 7;
        const x = sp[0] + Math.cos(a) * d, z = sp[2] - Math.abs(Math.sin(a)) * d - 1;
        const s = 0.6 + rand() * 0.7;
        g.add(disc(18), T(x, sp[1] + 0.03, z, 0, 0, 0, s, 1, s * 0.7), [0.45, 0.72, 1.0], 1.6);
        g.add(disc(10), T(x + s * 0.3, sp[1] + 0.035, z - s * 0.15, 0, 0, 0, s * 0.16, 1, s * 0.16), [1, 0.95, 0.7], 4);
        g.add(sphere(5, 3), T(x - s * 0.2, sp[1] + 0.036, z + s * 0.1, 0, 0, 0, s * 0.22, 0.005, s * 0.1), [1, 1, 1], 1.8);
      }
      const mesh = r.mesh(g);
      this.sceneMeshes.push(mesh);
      this.sceneExtras.push({ mesh, model: T(), visible: true, unlit: true });
    }
  }

  extraDrawables() {
    const out = this.is('sideRain') && this.rainDraw ? [this.rainDraw] : [];
    return this.sceneExtras.length ? out.concat(this.sceneExtras) : out;
  }

  // Bewegung
  speedMul(fz) {
    let m = 1;
    if (this.is('backwards')) m *= fz < 0 ? 1.9 : fz > 0 ? 0.72 : 1;
    if (this.is('everythingDouble')) m *= 0.7;
    return m;
  }
  eyeScale() { return this.is('everythingDouble') ? 0.5 : 1; }

  onJump(pl) {
    if (this.is('fallUp')) pl.floatUp = 1.0;
  }

  gravityMul() {
    if (!this.is('gravityPause')) return 1;
    const c = this.t % PAUSE_CYCLE;
    return c >= PAUSE_CYCLE - PAUSE_LEN ? 0.0 : 1;
  }

  // Zeit vergeht nur, wenn du hinsiehst: Faktor für Szenenzeit und Klarheit
  timeScale() {
    if (!this.is('timeWhenLooking')) return 1;
    return this.lookT > 0 ? 1 : 0.04;
  }
  noteLook(mdx, mdy, dt) {
    if (Math.abs(mdx) + Math.abs(mdy) > 0.5) this.lookT = 0.35;
    else this.lookT = Math.max(0, this.lookT - dt);
  }

  // true, wenn der Schritt-Klang ersetzt wurde
  onStep() {
    if (this.is('echoSteps') && this.game.scene && this.game.scene.roomNo) {
      // Jemand geht deine Schritte nach, zwei Sekunden später, an deiner alten Stelle
      const at = this.game.player.feetWorld();
      setTimeout(() => this.game.director.step(at, 0.9), 2000);
    }
    if (!this.is('pianoSteps')) return false;
    this.game.sfx.pianoStep(this.stepIdx++);
    return true;
  }

  // Bewohner-Texte
  transformLines(lines, speaker) {
    const g = this.game;
    let out = lines;
    if (this.is('residentsRepeat') && g.lastSaid) out = [g.dialogue.fill(g.dialogue.get('law.repeat'), { line: g.lastSaid }), ...out];
    if (this.is('residentsBackwards') && !(g.save.abilities && g.save.abilities.talk)) out = out.map((l) => [...l].reverse().join(''));
    return out;
  }

  modifyEnv(env, player) {
    if (!this.actives.length) return env;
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
    if (this.is('shadowsToYou') && env.light) {
      // Das Licht kommt von dort, wohin du schaust: Alles zeigt dir seine Schattenseite.
      const f = player.forwardWorld();
      const l = Math.hypot(f[0], f[2]) || 1;
      env.light.dir = [-f[0] / l * 0.85, -0.35, -f[2] / l * 0.85];
      env.light.color = env.light.color.map((v) => v * 1.6 + 0.15);
      env.light.skyAmb = env.light.skyAmb.map((v) => v * 0.6);
      env.light.groundAmb = env.light.groundAmb.map((v) => v * 0.6);
    }
    if (this.is('moonNoon') && env.sky && this.game.scene && this.game.scene.roomNo) {
      const s = env.sky;
      s.zenith = [0.28, 0.5, 0.86]; s.horizon = [0.72, 0.84, 0.95]; s.nadir = [0.5, 0.6, 0.7];
      s.zenith2 = s.zenith; s.horizon2 = s.horizon; s.nadir2 = s.nadir;
      s.sunDir = [0.25, 0.9, -0.36]; s.sunCol = [1.0, 0.97, 0.92];
      s.sunDir2 = [-0.4, 0.55, -0.73]; s.sunCol2 = [0.9, 0.92, 1.0];
      s.stars = 0;
      env.fog.color = [0.66, 0.78, 0.9];
      if (env.light) { env.light.color = env.light.color.map((v) => v * 1.4 + 0.2); env.light.skyAmb = [0.55, 0.62, 0.72]; }
    }
    if (this.is('skyBelow') && env.sky) {
      // Der Himmel liegt unten: Oben wird Boden-Farbe, unten Himmel, der Nebel nimmt die Himmelsfarbe
      const sk = env.sky;
      env.sky = { ...sk, zenith: sk.nadir, nadir: sk.zenith };
      if (env.fog) env.fog = { ...env.fog, color: sk.zenith.map((v, i) => v * 0.6 + env.fog.color[i] * 0.4) };
    }
    if (this.is('nothingStrange')) env.wobbleScale = 0;
    return env;
  }

  modifyPost(P) {
    P.mirror = this.is('mirrorWorld') ? 1 : 0;
    if (!this.is('nothingStrange')) return;
    P.aberration = 0;
    P.edgeBlur = 0;
    P.grain = 0.008;
    P.vignette = 0.2;
  }

  update(dt) {
    if (!this.actives.length) { this.applyDuck(1); return; }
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
    // Blau ist heute leise: In der Nähe blauer Dinge wird die Musik gedämpft
    let duck = 1;
    if (this.is('blueQuiet') && this.blueSpots && this.blueSpots.length && g.mode === 'play') {
      const e = g.cam.pos;
      let best = Infinity;
      for (const p of this.blueSpots) best = Math.min(best, Math.hypot(p[0] - e[0], p[1] - e[1], p[2] - e[2]));
      duck = Math.min(1, Math.max(0.05, (best - 1.5) / 7));
    }
    this.applyDuck(duck);
  }

  applyDuck(v) {
    if (Math.abs(v - this.duck) < 0.03) return;
    this.duck = v;
    const s = this.game.save.settings;
    this.game.audio.setVolumes(s.music * 0.8 * v, s.sfx);
  }
}

void compose;
