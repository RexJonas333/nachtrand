// Die Lobby des Hotels Nachtrand: Tresen, Portier, die Uhr ohne Ziffern, Fundbüro, Flur.
import { Geo, BOX, cyl, sphere, torus, cone, disc, QUAD } from '../core/geometry.js';
import { T, compose, m4 } from '../core/math.js';
import { mulberry32 } from '../core/rng.js';
import { drawClock, drawSign, drawNightWindow, drawHalo } from '../core/textures.js';
import { Scene } from './scene.js';
import { Portier, portierLines } from '../npc/portier.js';
import { buildCorridor } from './corridor.js';
import { formatClock } from '../core/time.js';

const WOOD = [0.27, 0.15, 0.09];
const WOOD_D = [0.17, 0.09, 0.06];
const BRASS = [0.8, 0.6, 0.28];
const VELVET = [0.34, 0.09, 0.24];

export const LOBBY_SPAWN = { pos: [0, 0, 4.6], yaw: 0 };
export const LOBBY_WAKE = { pos: [0, 0, 5.2], yaw: 0 };

export function buildLobby(game) {
  const r = game.renderer;
  const scene = new Scene(r, 'lobby');
  scene.music = 'lobby';
  const rand = mulberry32(1234);
  const g = new Geo(rand);
  const S = 8, H = 7;

  // Boden: Dielen
  for (let z = -S; z < S; z += 0.4) {
    let x = -S;
    while (x < S) {
      const l = Math.min(S - x, 1.2 + rand() * 1.6);
      g.add(BOX, T(x + l / 2, -0.03, z + 0.2, 0, 0, 0, l - 0.02, 0.06, 0.38), WOOD, 0, { jitter: 0.12 });
      x += l;
    }
  }
  scene.box(-S, -1, -S, 40, 0, S);
  // Teppich
  g.add(BOX, T(0, 0.012, 1.5, 0, 0, 0, 7, 0.02, 5), [0.4, 0.07, 0.11]);
  g.add(BOX, T(0, 0.016, 1.5, 0, 0, 0, 6.4, 0.02, 4.4), [0.33, 0.05, 0.09]);
  for (const z of [-0.9, 3.9]) g.add(BOX, T(0, 0.02, z, 0, 0, 0, 6.6, 0.02, 0.08), [0.78, 0.58, 0.26], 0.1);

  // Wände
  const wallStrips = (axis, fixed, from, to, normal, skip) => {
    for (let t = from; t < to - 0.01; t += 0.5) {
      const c = Math.floor((t - from) / 0.5) % 2 ? [0.09, 0.2, 0.16] : [0.11, 0.24, 0.19];
      const mid = t + 0.25;
      const inGap = skip && mid > skip[0] && mid < skip[1];
      const y0 = inGap ? skip[2] : 1.1;
      const hh = H - y0;
      if (axis === 'x') g.add(BOX, T(mid, y0 + hh / 2, fixed + normal * 0.025, 0, 0, 0, 0.5, hh, 0.05), c);
      else g.add(BOX, T(fixed + normal * 0.025, y0 + hh / 2, mid, 0, 0, 0, 0.05, hh, 0.5), c);
      if (!inGap) {
        if (axis === 'x') g.add(BOX, T(mid, 0.55, fixed + normal * 0.04, 0, 0, 0, 0.5, 1.1, 0.08), WOOD_D, 0, { jitter: 0.06 });
        else g.add(BOX, T(fixed + normal * 0.04, 0.55, mid, 0, 0, 0, 0.08, 1.1, 0.5), WOOD_D, 0, { jitter: 0.06 });
      }
    }
  };
  wallStrips('x', -S, -S, S, 1);
  wallStrips('x', S, -S, S, -1);
  wallStrips('z', -S, -S, S, 1);
  wallStrips('z', S, -S, S, -1, [-1.6, 1.6, 3.2]);
  // Leisten
  for (const [x, z, w, d] of [[0, -S + 0.06, 2 * S, 0.1], [0, S - 0.06, 2 * S, 0.1], [-S + 0.06, 0, 0.1, 2 * S]]) {
    g.add(BOX, T(x, 1.12, z, 0, 0, 0, w, 0.06, d), [0.35, 0.22, 0.12]);
    g.add(BOX, T(x, H - 0.15, z, 0, 0, 0, w, 0.2, d * 1.6), [0.3, 0.2, 0.12]);
  }
  // Wand-Collider
  scene.box(-S, 0, -S - 0.3, S, H, -S);
  scene.box(-S, 0, S, S, H, S + 0.3);
  scene.box(-S - 0.3, 0, -S, -S, H, S);
  scene.box(S, 0, -S, S + 0.3, H, -1.6);
  scene.box(S, 0, 1.6, S + 0.3, H, S);
  // Decke
  g.add(BOX, T(0, H + 0.05, 0, 0, 0, 0, 2 * S, 0.1, 2 * S), [0.11, 0.08, 0.12]);
  for (let x = -6; x <= 6; x += 4) g.add(BOX, T(x, H - 0.12, 0, 0, 0, 0, 0.25, 0.25, 2 * S), [0.2, 0.13, 0.1]);
  scene.box(-S, H, -S, S, H + 0.5, S);

  // Tresen
  g.add(BOX, T(0, 0.55, -5.8, 0, 0, 0, 6, 1.1, 0.8), WOOD_D);
  g.add(BOX, T(0, 1.14, -5.8, 0, 0, 0, 6.2, 0.08, 0.95), [0.82, 0.79, 0.74]);
  for (let x = -2.5; x <= 2.5; x += 1.0) g.add(BOX, T(x, 0.55, -5.39, 0, 0, 0, 0.6, 0.8, 0.02), [0.24, 0.13, 0.08]);
  g.add(BOX, T(0, 0.98, -5.38, 0, 0, 0, 6, 0.04, 0.02), BRASS, 0.2);
  scene.box(-3.1, 0, -6.3, 3.1, 1.18, -5.3);
  scene.box(-3.1, 0, -8, -2.9, 1.18, -6.2);
  scene.box(2.9, 0, -8, 3.1, 1.18, -6.2);
  // Glocke ohne Klöppel
  g.add(cyl(12, 0.12, 0.12, 0.02), T(1.6, 1.18, -5.75), [0.25, 0.15, 0.1]);
  g.add(sphere(10, 6), T(1.6, 1.2, -5.75, 0, 0, 0, 0.1, 0.09, 0.1), BRASS, 0.15);
  g.add(sphere(5, 3), T(1.6, 1.3, -5.75, 0, 0, 0, 0.018), BRASS);
  // Tischlampe
  g.add(cyl(8, 0.1, 0.12, 0.03), T(-2.2, 1.18, -5.85), BRASS);
  g.add(cyl(6, 0.015, 0.015, 0.35), T(-2.2, 1.2, -5.85), BRASS);
  g.add(cyl(10, 0.09, 0.2, 0.2), T(-2.2, 1.5, -5.85), [0.35, 0.6, 0.35], 0.8);
  g.add(sphere(6, 4), T(-2.2, 1.55, -5.85, 0, 0, 0, 0.05), [1, 0.85, 0.6], 3);
  // Gästebuch (noch leer)
  g.add(BOX, T(-0.6, 1.2, -5.7, 0, 0.2, 0, 0.5, 0.04, 0.36), [0.4, 0.1, 0.1]);
  g.add(BOX, T(-0.6, 1.225, -5.7, 0, 0.2, 0, 0.46, 0.01, 0.33), [0.92, 0.88, 0.78]);
  // Schlüsselbrett: zwölf leere Haken
  g.add(BOX, T(0, 2.4, -7.94, 0, 0, 0, 3.4, 0.9, 0.06), [0.2, 0.11, 0.07]);
  for (let i = 0; i < 12; i++) {
    const x = -1.5 + (i % 6) * 0.6, y = 2.6 - Math.floor(i / 6) * 0.4;
    g.add(cyl(5, 0.02, 0.02, 0.1), T(x, y, -7.9, Math.PI / 2, 0, 0), BRASS, 0.2);
  }

  // Die Uhr
  const clockCanvas = drawClock(game.save.clockDigits, game.clockMinutes());
  const clockTex = scene.tex(clockCanvas);
  scene.add(new Geo().add(QUAD, T(0, 4.7, -7.84, 0, 0, 0, 2.8, 2.8, 1), [1, 1, 1]), { tex: clockTex, transparent: true, emiBoost: 0 });
  g.add(torus(1.42, 0.08, 32, 6), T(0, 4.7, -7.84, Math.PI / 2, 0, 0), BRASS, 0.2);
  g.add(cyl(24, 1.5, 1.5, 0.06), T(0, 4.7, -7.95, Math.PI / 2, 0, 0), [0.15, 0.09, 0.06]);
  const clockHalo = scene.add(new Geo().add(QUAD, T(0, 4.7, -7.8, 0, 0, 0, 4.6, 4.6, 1), [1, 0.85, 0.6]),
    { tex: scene.tex(drawHalo(128, 'rgba(255,220,160,1)')), additive: true, unlit: true, alpha: 0.12 });
  scene.clock = { canvas: clockCanvas, tex: clockTex, halo: clockHalo, pulse: 0 };
  scene.updateClock = () => {
    drawClock(game.save.clockDigits, game.clockMinutes(), clockCanvas);
    r.texFromCanvas(clockCanvas, clockTex);
    scene.clock.pulse = 1;
  };

  // Kronleuchter
  g.add(cyl(5, 0.02, 0.02, 1.0), T(0, 6.05, 0), BRASS);
  g.add(torus(0.9, 0.04, 20, 5), T(0, 6.0, 0), BRASS, 0.3);
  g.add(torus(0.5, 0.03, 16, 5), T(0, 5.7, 0), BRASS, 0.3);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    g.add(cyl(5, 0.025, 0.025, 0.14), T(Math.cos(a) * 0.9, 6.03, Math.sin(a) * 0.9), [0.95, 0.92, 0.85]);
    g.add(sphere(5, 4), T(Math.cos(a) * 0.9, 6.24, Math.sin(a) * 0.9, 0, 0, 0, 0.045, 0.07, 0.045), [1, 0.8, 0.5], 3.5);
  }
  g.add(sphere(8, 6), T(0, 5.55, 0, 0, 0, 0, 0.14), [1, 0.85, 0.6], 2);

  // Sessel und Sofa
  const chair = (x, z, ry) => {
    const m = (tx, ty, tz, sx, sy, sz) => T(x + Math.cos(ry) * tx + Math.sin(ry) * tz, ty, z - Math.sin(ry) * tx + Math.cos(ry) * tz, 0, ry, 0, sx, sy, sz);
    g.add(BOX, m(0, 0.25, 0, 0.9, 0.3, 0.85), VELVET, 0, { jitter: 0.05 });
    g.add(BOX, m(0, 0.75, -0.38, 0.9, 0.8, 0.18), VELVET, 0, { jitter: 0.05 });
    g.add(BOX, m(-0.42, 0.5, 0, 0.14, 0.4, 0.85), [0.3, 0.07, 0.2]);
    g.add(BOX, m(0.42, 0.5, 0, 0.14, 0.4, 0.85), [0.3, 0.07, 0.2]);
    scene.box(x - 0.5, 0, z - 0.5, x + 0.5, 0.9, z + 0.5);
  };
  chair(-4.3, 2.0, Math.PI / 2 - 0.3);
  chair(4.3, 2.0, -Math.PI / 2 + 0.3);
  g.add(BOX, T(0, 0.25, 6.6, 0, 0, 0, 3.2, 0.32, 0.9), VELVET);
  g.add(BOX, T(0, 0.8, 7.05, 0, 0, 0, 3.2, 0.9, 0.2), VELVET);
  g.add(BOX, T(-1.6, 0.5, 6.6, 0, 0, 0, 0.18, 0.45, 0.9), [0.3, 0.07, 0.2]);
  g.add(BOX, T(1.6, 0.5, 6.6, 0, 0, 0, 0.18, 0.45, 0.9), [0.3, 0.07, 0.2]);
  scene.box(-1.75, 0, 6.1, 1.75, 0.9, 7.3);
  // Niedriger Tisch mit einer Tasse, die nie kalt wird
  g.add(BOX, T(0, 0.38, 2.6, 0, 0, 0, 1.4, 0.06, 0.7), WOOD);
  for (const [x, z] of [[-0.6, 2.35], [0.6, 2.35], [-0.6, 2.85], [0.6, 2.85]]) g.add(BOX, T(x, 0.18, z, 0, 0, 0, 0.06, 0.36, 0.06), WOOD_D);
  g.add(cyl(8, 0.05, 0.04, 0.09), T(0.3, 0.41, 2.6), [0.92, 0.9, 0.86]);
  g.add(disc(8), T(0.3, 0.49, 2.6, 0, 0, 0, 0.045), [0.35, 0.2, 0.1], 0.6);
  scene.box(-0.72, 0, 2.22, 0.72, 0.42, 2.98);

  // Umgedrehte Topfpflanze an der Decke
  g.add(cyl(8, 0.35, 0.25, 0.5), T(-4.6, H - 0.55, -3, Math.PI, 0, 0), [0.62, 0.32, 0.22]);
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    g.add(cone(5, 0.12, 0.9 + rand() * 0.6), T(-4.6 + Math.cos(a) * 0.18, H - 1.0, -3 + Math.sin(a) * 0.18, Math.PI + Math.cos(a) * 0.35, 0, Math.sin(a) * 0.35), [0.18, 0.42, 0.25], 0, { jitter: 0.15 });
  }
  g.add(cyl(4, 0.01, 0.01, 0.5), T(-4.6, H - 0.5, -3), [0.3, 0.3, 0.3]);

  // Treppe, die in die Wand führt
  for (let i = 0; i < 8; i++) {
    const top = 0.4 * (i + 1), z = -2.3 - i * 0.7;
    g.add(BOX, T(6.4, top / 2, z, 0, 0, 0, 2.4, top, 0.7), [0.3, 0.17, 0.1], 0, { jitter: 0.05 });
    g.add(BOX, T(6.4, top + 0.01, z, 0, 0, 0, 2.3, 0.02, 0.66), [0.42, 0.08, 0.12]);
    scene.box(5.2, 0, z - 0.35, 7.6, top, z + 0.35);
  }
  for (let i = 0; i < 8; i++) g.add(cyl(5, 0.03, 0.03, 0.9), T(5.25, 0.4 * (i + 1), -2.3 - i * 0.7), BRASS);

  // Fundbüro an der linken Wand
  g.add(BOX, T(-7.45, 0.52, 2.2, 0, 0, 0, 0.9, 1.04, 2.8), WOOD_D);
  g.add(BOX, T(-7.4, 1.07, 2.2, 0, 0, 0, 1.0, 0.06, 2.9), [0.8, 0.76, 0.7]);
  scene.box(-8, 0, 0.75, -6.95, 1.1, 3.65);
  for (let y = 1.6; y <= 2.9; y += 0.65) {
    g.add(BOX, T(-7.8, y, 2.2, 0, 0, 0, 0.35, 0.04, 2.8), WOOD);
    for (let k = 0; k < 6; k++) {
      if (rand() < 0.45) continue;
      const z = 1.0 + k * 0.45;
      g.add(BOX, T(-7.8, y + 0.1, z, 0, rand(), 0, 0.15 + rand() * 0.1, 0.16 + rand() * 0.1, 0.15), [0.4 + rand() * 0.5, 0.3 + rand() * 0.4, 0.3 + rand() * 0.5]);
    }
  }
  const fSign = scene.tex(drawSign(['FUNDBÜRO', 'Verlorenes · Gefundenes · Geträumtes'], { w: 512, h: 160, color: '#e6c483', sizes: [62, 22] }));
  scene.add(new Geo().add(QUAD, T(-7.93, 3.75, 2.2, 0, Math.PI / 2, 0, 2.4, 0.75, 1), [1, 1, 1]), { tex: fSign, unlit: true });

  // Fenster in die Nacht
  const win = scene.tex(drawNightWindow(256, 512, 3));
  scene.add(new Geo().add(QUAD, T(-7.94, 3.6, -3.2, 0, Math.PI / 2, 0, 1.7, 3.4, 1), [1, 1, 1]), { tex: win, unlit: true });
  g.add(BOX, T(-7.9, 3.6, -3.2, 0, 0, 0, 0.1, 3.6, 0.12), [0.15, 0.08, 0.05]);
  for (const z of [-4.1, -2.3]) g.add(BOX, T(-7.9, 3.6, z, 0, 0, 0, 0.12, 3.6, 0.12), [0.15, 0.08, 0.05]);
  for (const y of [1.85, 5.35]) g.add(BOX, T(-7.9, y, -3.2, 0, 0, 0, 0.14, 0.12, 1.95), [0.15, 0.08, 0.05]);

  // Drehtür in der Vorderwand, die sich ohne Grund dreht
  g.add(BOX, T(0, 1.6, 7.9, 0, 0, 0, 2.8, 3.2, 0.15), [0.05, 0.04, 0.07]);
  g.add(BOX, T(0, 3.25, 7.75, 0, 0, 0, 3.0, 0.12, 0.5), BRASS, 0.2);
  const revGeo = new Geo();
  for (let k = 0; k < 4; k++) {
    revGeo.add(BOX, T(Math.cos(k * Math.PI / 2) * 0.6, 1.5, Math.sin(k * Math.PI / 2) * 0.6, 0, -k * Math.PI / 2, 0, 1.2, 2.9, 0.03), [0.6, 0.7, 0.85], 0.15);
  }
  revGeo.add(cyl(6, 0.05, 0.05, 3), null, BRASS);
  const revolving = scene.add(revGeo, { transparent: true, alpha: 0.35 });
  scene.cyl(0, 7.2, 1.25, 0, 3);

  // Statische Geometrie hochladen
  scene.add(g, {});

  // Flur
  const corridorGeo = new Geo(rand);
  scene.doors = buildCorridor(scene, corridorGeo, game);
  scene.add(corridorGeo, {});

  // Portier
  const portier = new Portier(scene, [0, 0, -7.0]);
  scene.box(-0.4, 0, -7.4, 0.4, 2.6, -6.6);

  // Interaktionen
  scene.interact({ pos: [0, 2.2, -7.0], r: 0.9, range: 3.8, label: 'E – mit dem Portier sprechen', use: () => game.talk(portierLines(game), game.dialogue.get('portier.name')) });
  scene.interact({ pos: [1.6, 1.25, -5.75], r: 0.3, range: 2.4, label: 'E – Glocke läuten', use: () => { game.sfx.bell(); game.talk(game.dialogue.get('portier.bell'), game.dialogue.get('portier.name')); } });
  scene.interact({ pos: [0, 4.7, -7.9], r: 1.4, range: 9, label: () => (game.save.carrying ? `E – Ziffer ${game.save.carrying} einsetzen` : 'E – die Uhr ansehen'), use: () => game.useClock() });
  scene.interact({ pos: [-7.3, 1.3, 2.2], r: 1.1, range: 2.6, label: 'E – Fundbüro öffnen', use: () => game.openNotebook(true) });

  // Licht und Atmosphäre
  scene.env = () => ({
    fog: { color: [0.05, 0.035, 0.06], near: 12, far: 44 },
    light: { dir: [0.18, -0.97, 0.12], color: [0.2, 0.16, 0.2], skyAmb: [0.24, 0.2, 0.27], groundAmb: [0.14, 0.1, 0.1] },
    sky: { zenith: [0.03, 0.02, 0.05], horizon: [0.06, 0.04, 0.08], nadir: [0.02, 0.02, 0.03], sunDir: [0, 1, 0], sunCol: [0, 0, 0], stars: 0 },
    points: [
      { pos: [0, 5.4, 0], color: [1.6, 1.12, 0.66], range: 15 },
      { pos: [-2.2, 1.65, -5.6], color: [1.1, 0.75, 0.42], range: 5.5 },
      { pos: [14, 2.9, 0], color: [1.15, 0.85, 0.62], range: 13 },
      { pos: [30, 2.9, 0], color: [1.05, 0.78, 0.66], range: 15 },
    ],
  });

  const tmp = m4();
  scene.update = (dt, t) => {
    const rm = game.save.settings.reduceMotion;
    portier.update(t, game.player.feetWorld(), rm);
    compose(revolving.model, 0, 0, 7.2, 0, t * 0.25, 0);
    scene.clock.pulse = Math.max(0, scene.clock.pulse - dt * 0.4);
    clockHalo.alpha = 0.1 + scene.clock.pulse * 0.5 + (game.save.carrying ? 0.12 + Math.sin(t * 2) * 0.05 : 0);
    for (const d of scene.doors) {
      if (d.glow) d.glow.alpha = 0.35 + Math.sin(t * 1.3) * 0.12;
    }
  };
  scene.titleCamera = (t) => {
    const a = t * 0.05 + 0.4;
    return { pos: [Math.sin(a) * 3.2, 2.3, 1.5 + Math.cos(a) * 2.4], target: [0, 3.2, -6] };
  };
  scene.spawn = LOBBY_SPAWN;
  scene.formatClock = () => formatClock(game.clockMinutes());
  void tmp;
  return scene;
}
