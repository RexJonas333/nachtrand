// Fotostudio: leerer Raum mit weichem Licht für Bilder einzelner Fundstücke (Erfolgs-Symbole, Shop-Bilder).
// Nicht im Spiel erreichbar. Benutzt von tools/bots/shop.py.
import { Scene } from './scene.js';
import { buildFindGeo } from './findModels.js';
import { compose } from '../core/math.js';

export function buildStudio(game) {
  const scene = new Scene(game.renderer, 'studio');
  scene.noLaws = true;
  scene.hideHeld = true;
  scene.shadow = false;
  scene.shafts = 0;
  scene.rim = 0.9;
  scene.music = null;
  scene.box(-6, -1, -6, 6, 0, 6);   // unsichtbarer Boden
  let shown = null, spin = 0;
  scene.mood = 'violett';
  const MOODS = {
    violett: { zenith: [0.06, 0.04, 0.12], horizon: [0.32, 0.2, 0.36], nadir: [0.04, 0.03, 0.07], key: [1.1, 0.95, 0.8], amb: [0.32, 0.28, 0.42] },
    gold: { zenith: [0.1, 0.06, 0.08], horizon: [0.55, 0.34, 0.2], nadir: [0.06, 0.04, 0.04], key: [1.2, 1.0, 0.75], amb: [0.36, 0.3, 0.3] },
    blau: { zenith: [0.02, 0.04, 0.1], horizon: [0.12, 0.24, 0.42], nadir: [0.02, 0.03, 0.06], key: [0.9, 0.95, 1.15], amb: [0.26, 0.3, 0.42] },
  };
  scene.env = () => {
    const m = MOODS[scene.mood] || MOODS.violett;
    return {
      fog: { color: m.horizon, near: 50, far: 200 },
      light: { dir: [0.45, -0.6, -0.55], color: m.key, skyAmb: m.amb, groundAmb: m.amb.map((v) => v * 0.5) },
      sky: { zenith: m.zenith, horizon: m.horizon, nadir: m.nadir, sunDir: [0, 1, 0], sunCol: [0, 0, 0], stars: 0.35 },
      points: [{ pos: [-1.2, 0.8, 0.4], color: [0.6, 0.5, 0.9], range: 4 }],
    };
  };
  // Ein Modell zeigen: mittig vor der Kamera, leicht gedreht
  scene.showModel = (key, tint, opts = {}) => {
    if (shown) shown.visible = false;
    const geo = buildFindGeo(key, tint);
    // Größe angleichen: jedes Modell füllt etwa gleich viel vom Bild
    const P = geo.p; let mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
    for (let i = 0; i < P.length; i += 3) for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], P[i + k]); mx[k] = Math.max(mx[k], P[i + k]); }
    const ext = Math.max(mx[0] - mn[0], mx[1] - mn[1], mx[2] - mn[2]) || 1;
    scene.showCenter = [(mn[0] + mx[0]) / 2, (mn[1] + mx[1]) / 2, (mn[2] + mx[2]) / 2];
    shown = scene.add(geo, {});
    spin = opts.yaw ?? 0.6;
    scene.showScale = (opts.scale ?? 1) * 0.62 / ext / 2.2;
    scene.showPitch = opts.pitch ?? 0.35;
    return shown;
  };
  scene.update = () => {
    if (shown) {
      const s = 2.2 * scene.showScale, c = scene.showCenter || [0, 0, 0];
      compose(shown.model, 0, 1.6, -1.15, scene.showPitch, spin, 0, s);
      // Mitte des Modells in die Bildmitte schieben
      const m = shown.model;
      m[12] -= m[0] * c[0] + m[4] * c[1] + m[8] * c[2];
      m[13] -= m[1] * c[0] + m[5] * c[1] + m[9] * c[2];
      m[14] -= m[2] * c[0] + m[6] * c[1] + m[10] * c[2];
    }
  };
  scene.spawn = { pos: [0, 0, 0], yaw: 0 };
  return scene;
}
