// Traumwetter: selten (15 % pro Nacht, mit Barometer 30 %). Nur in den Zimmern.
// Regen aus Klavierakkorden, Schneefall nach oben, Laternenschwärme.
import { Geo, BOX, sphere, cyl } from '../core/geometry.js';
import { T } from '../core/math.js';
import { mulberry32 } from '../core/rng.js';

export const WEATHER_TYPES = ['pianoRain', 'snowUp', 'lanterns'];

export class Weather {
  constructor(game) {
    this.game = game;
    this.type = null;
    this.draws = {};
    this.chordT = 2;
  }

  set(type) { this.type = type || null; }

  build(type) {
    const rand = mulberry32(type.length * 977);
    const g = new Geo(rand);
    const put = (fn) => {
      const start = g.p.length;
      const c = [(rand() - 0.5) * 44, (rand() - 0.5) * 18, (rand() - 0.5) * 44];
      fn();
      for (let k = start; k < g.n.length; k += 3) { g.n[k] = c[0]; g.n[k + 1] = c[1]; g.n[k + 2] = c[2]; }
    };
    let opts;
    if (type === 'pianoRain') {
      // Tropfen als schmale Tasten, schwarz und weiß
      for (let i = 0; i < 520; i++) put(() => g.add(BOX, T(0, 0, 0, 0, 0, 0, 0.03, 0.42, 0.012), i % 5 === 0 ? [0.1, 0.1, 0.12] : [0.95, 0.94, 0.9], i % 5 === 0 ? 0.2 : 1.1));
      opts = { rainVel: [0.3, -6.5, 0], alpha: 0.55 };
    } else if (type === 'snowUp') {
      for (let i = 0; i < 600; i++) put(() => g.add(sphere(4, 2), T(0, 0, 0, 0, 0, 0, 0.035 + rand() * 0.03), [1, 1, 1], 1.4));
      opts = { rainVel: [0.25, 0.9, 0.12], alpha: 0.7 };
    } else {
      for (let i = 0; i < 70; i++) put(() => {
        g.add(cyl(6, 0.11, 0.13, 0.26), T(0, 0, 0), [1, 0.62, 0.3], 3.2);
        g.add(cyl(6, 0.02, 0.06, 0.05), T(0, 0.26, 0), [0.3, 0.15, 0.08]);
      });
      opts = { rainVel: [0.35, 0.22, -0.18], alpha: 0.9 };
    }
    const mesh = this.game.renderer.mesh(g);
    return { mesh, model: T(), visible: true, rain: 1, additive: type !== 'lanterns', unlit: true, ...opts };
  }

  drawables() {
    const g = this.game;
    if (!this.type || !g.scene || !g.scene.roomNo || g.scene.noWeather) return [];
    if (!this.draws[this.type]) this.draws[this.type] = this.build(this.type);
    return [this.draws[this.type]];
  }

  update(dt) {
    const g = this.game;
    if (this.type !== 'pianoRain' || !g.scene || !g.scene.roomNo || g.mode !== 'play') return;
    this.chordT -= dt;
    if (this.chordT <= 0) { this.chordT = 2.5 + Math.random() * 3; g.sfx.pianoChord(); }
  }

  // Lichtpunkte der Laternen färben die Szene leicht
  modifyEnv(env) {
    const g = this.game;
    if (!this.type || !g.scene || !g.scene.roomNo || g.scene.noWeather) return;
    if (this.type === 'lanterns') env.fog.color = env.fog.color.map((v, i) => v * 0.8 + [0.18, 0.09, 0.03][i]);
    if (this.type === 'snowUp') env.fog.color = env.fog.color.map((v) => v * 0.8 + 0.12);
  }
}
