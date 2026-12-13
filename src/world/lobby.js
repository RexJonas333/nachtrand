// Die Lobby des Hotels Nachtrand: Tresen, Portier, die Uhr ohne Ziffern, Fundbüro, Flur.
import { Geo, BOX, cyl, sphere, torus, cone, disc, QUAD } from '../core/geometry.js';
import { T, compose, m4 } from '../core/math.js';
import { mulberry32 } from '../core/rng.js';
import { drawClock, drawSign, drawNightWindow, drawHalo } from '../core/textures.js';
import { Scene } from './scene.js';
import { Portier, portierLines } from '../npc/portier.js';
import { buildCorridor } from './corridor.js';
import { formatClock } from '../core/time.js';
import { addItems, addFallSpot, kitTextures, faceBillboards } from './roomKit.js';
import { UmbrellaWoman, buildUmbrellaWomanGeo } from '../npc/umbrellaWoman.js';
import { buildFindGeo } from './findModels.js';
import { buildSchattenmannGeo } from '../npc/residents.js';
import { lobbyDetail } from './detail.js';

const WOOD = [0.27, 0.15, 0.09];
const WOOD_D = [0.17, 0.09, 0.06];
const BRASS = [0.8, 0.6, 0.28];
const VELVET = [0.34, 0.09, 0.24];

export const LOBBY_SPAWN = { pos: [0, 0, 4.6], yaw: 0 };
export const LOBBY_WAKE = { pos: [0, 0, 5.2], yaw: 0 };

export function buildLobby(game, opts = {}) {
  // Auschecken: Nach 8 Stunden Pause ist der Portier fort, und in der Wand ist eine Holztür.
  const film = game.filmMode;   // 'checkout' (Filmende in der Lobby) oder 'morning' (Lobby auf dem Bildschirm, geschlossen)
  const pending = !opts.monitor && !film && game.save.checkoutUnlocked && !game.save.flags.checkedOut;
  const checkedOut = !!game.save.flags.checkedOut;
  const r = game.renderer;
  const scene = new Scene(r, 'lobby');
  scene.music = pending ? 'hush' : game.upgrades.has(game.save, 'klavier') ? 'lobbyRich' : 'lobby';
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
  if (pending) {
    // Die Glocke liegt auf der Seite
    g.add(sphere(10, 6), T(1.85, 1.27, -5.7, 0, 0.4, Math.PI / 2, 0.1, 0.09, 0.1), BRASS, 0.15);
    g.add(sphere(5, 3), T(1.95, 1.27, -5.7, 0, 0, 0, 0.018), BRASS);
  } else {
    g.add(sphere(10, 6), T(1.6, 1.2, -5.75, 0, 0, 0, 0.1, 0.09, 0.1), BRASS, 0.15);
    g.add(sphere(5, 3), T(1.6, 1.3, -5.75, 0, 0, 0, 0.018), BRASS);
  }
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
  const faceDigits = () => game.save.clockDigits.map((d) => game.digitOf(d));
  const burn = { v: game.save.flags.act3 ? 1 : 0 };
  const clockCanvas = drawClock(faceDigits(), game.clockMinutes(), null, burn.v);
  const clockTex = scene.tex(clockCanvas);
  scene.add(new Geo().add(QUAD, T(0, 4.7, -7.84, 0, 0, 0, 2.8, 2.8, 1), [1, 1, 1]), { tex: clockTex, transparent: true, emiBoost: 0 });
  g.add(torus(1.42, 0.08, 32, 6), T(0, 4.7, -7.84, Math.PI / 2, 0, 0), BRASS, 0.2);
  g.add(cyl(24, 1.5, 1.5, 0.06), T(0, 4.7, -7.95, Math.PI / 2, 0, 0), [0.15, 0.09, 0.06]);
  const clockHalo = scene.add(new Geo().add(QUAD, T(0, 4.7, -7.8, 0, 0, 0, 4.6, 4.6, 1), [1, 0.85, 0.6]),
    { tex: scene.tex(drawHalo(128, 'rgba(255,220,160,1)')), additive: true, unlit: true, alpha: 0.12 });
  scene.clock = { canvas: clockCanvas, tex: clockTex, halo: clockHalo, pulse: 0 };
  scene.updateClock = () => {
    drawClock(faceDigits(), game.clockMinutes(), clockCanvas, burn.v);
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

  // Pult für den Hotel-Ausbau
  g.add(BOX, T(-6.3, 0.5, 6.2, 0, 0.6, 0, 0.5, 1.0, 0.5), WOOD_D);
  g.add(BOX, T(-6.3, 1.08, 6.2, -0.35, 0.6, 0, 0.75, 0.05, 0.6), WOOD);
  g.add(BOX, T(-6.3, 1.13, 6.2, -0.35, 0.6, 0, 0.6, 0.03, 0.45), [0.9, 0.86, 0.74]);
  g.add(BOX, T(-6.3, 1.15, 6.2, -0.35, 0.6, 0, 0.02, 0.035, 0.45), [0.5, 0.15, 0.15]);
  scene.box(-6.65, 0, 5.85, -5.95, 1.15, 6.55);
  const planSign = scene.tex(drawSign(['Hotel-Ausbau', 'Schlafsand gegen Wunder'], { w: 512, h: 150, color: '#e6c483', sizes: [52, 22] }));
  scene.add(new Geo().add(QUAD, T(-6.9, 2.2, 6.9, 0, 0.6 + Math.PI, 0, 1.4, 0.42, 1), [1, 1, 1]), { tex: planSign, unlit: true });

  // Ausbauten, die schon gekauft wurden
  const up = (id) => game.upgrades.has(game.save, id);
  const dyn = {};
  if (up('klavier')) {
    const px = 4.6, pz = 5.0, pr = -0.5;
    const pm = (dx, dy, dz, sx, sy, sz, rx = 0) => T(px + Math.cos(pr) * dx + Math.sin(pr) * dz, dy, pz - Math.sin(pr) * dx + Math.cos(pr) * dz, rx, pr, 0, sx, sy, sz);
    g.add(BOX, pm(0, 0.85, 0, 1.5, 0.35, 1.9), [0.04, 0.035, 0.05]);
    g.add(BOX, pm(0, 1.35, -0.25, 1.45, 0.03, 1.6, -0.6), [0.05, 0.04, 0.06]);
    g.add(BOX, pm(0, 0.95, 1.0, 1.4, 0.05, 0.2), [0.94, 0.92, 0.86]);
    for (let i = 0; i < 9; i++) g.add(BOX, pm(-0.6 + i * 0.15, 0.99, 0.96, 0.05, 0.03, 0.12), [0.03, 0.03, 0.03]);
    for (const [lx, lz] of [[-0.6, 0.7], [0.6, 0.7], [0, -0.8]]) g.add(cyl(6, 0.06, 0.05, 0.68), pm(lx, 0, lz, 1, 1, 1), [0.04, 0.035, 0.05]);
    g.add(BOX, pm(0, 1.15, 0.95, 0.5, 0.3, 0.02, -0.25), [0.96, 0.94, 0.88], 0.5);
    scene.box(px - 1.1, 0, pz - 1.1, px + 1.1, 1.1, pz + 1.1);
  }
  if (up('kissen')) {
    g.add(sphere(10, 6), T(0, 0.62, 6.55, 0, 0, 0, 0.55, 0.16, 0.38), [1, 0.92, 0.7], 0.8);
    g.add(sphere(6, 4), T(0, 0.75, 6.55, 0, 0, 0, 0.05), [1, 0.95, 0.8], 2);
  }
  if (up('aquarium')) {
    g.add(BOX, T(-6.9, 0.45, -6.6, 0, 0, 0, 1.6, 0.9, 0.9), WOOD_D);
    scene.box(-7.75, 0, -7.1, -6.05, 2.1, -6.1);
    const tank = scene.add(new Geo().add(BOX, T(-6.9, 1.5, -6.6, 0, 0, 0, 1.5, 1.2, 0.8), [0.6, 0.78, 0.95], 0.2), { transparent: true, alpha: 0.22 });
    void tank;
    const cg = new Geo(rand);
    for (let i = 0; i < 5; i++) {
      const cx = (rand() - 0.5) * 1.0, cy = (rand() - 0.5) * 0.6, cz = (rand() - 0.5) * 0.4;
      for (let k = 0; k < 4; k++) cg.add(sphere(7, 5), T(cx + (rand() - 0.5) * 0.2, cy + (rand() - 0.5) * 0.08, cz + (rand() - 0.5) * 0.12, 0, 0, 0, 0.08 + rand() * 0.06), [1, 1, 1], 0.4);
    }
    dyn.clouds = scene.add(cg, {});
  }
  if (up('gluehwuermchen')) {
    const fg = new Geo(rand);
    for (let i = 0; i < 60; i++) {
      const a = rand() * Math.PI * 2, rr = 1.0 + rand() * 1.5, y = (rand() - 0.5) * 1.6;
      fg.add(sphere(4, 3), T(Math.cos(a) * rr, y, Math.sin(a) * rr, 0, 0, 0, 0.025 + rand() * 0.02), [0.85, 1, 0.45], 5);
    }
    dyn.flies = scene.add(fg, { wobble: 0.25 });
  }
  if (up('sanduhr')) {
    g.add(cyl(10, 0.16, 0.16, 0.04), T(2.5, 1.18, -5.85), [0.6, 0.42, 0.22]);
    g.add(cyl(10, 0.16, 0.16, 0.04), T(2.5, 1.86, -5.85), [0.6, 0.42, 0.22]);
    g.add(cone(10, 0.14, 0.31), T(2.5, 1.52, -5.85, Math.PI, 0, 0), [0.85, 0.9, 1], 0.1);
    g.add(cone(10, 0.14, 0.31), T(2.5, 1.53, -5.85), [0.85, 0.9, 1], 0.1);
    g.add(cone(10, 0.1, 0.12), T(2.5, 1.22, -5.85), [1, 0.82, 0.45], 1.2);
    for (const a of [0.5, 2.6, 4.7]) g.add(cyl(4, 0.012, 0.012, 0.66), T(2.5 + Math.cos(a) * 0.15, 1.2, -5.85 + Math.sin(a) * 0.15), [0.6, 0.42, 0.22]);
  }

  if (up('fluegel')) {
    const t = scene.tex(drawSign(['NEUER FLÜGEL', 'vier Türen pro Nacht'], { w: 512, h: 150, bg: '#2a1a0f', border: '#d8b56c', color: '#f2d79c', sizes: [56, 26] }));
    scene.add(new Geo().add(QUAD, T(7.92, 3.7, 2.4, 0, -Math.PI / 2, 0, 1.3, 0.38, 1), [1, 1, 1]), { tex: t, unlit: true });
  }
  if (up('kompass')) {
    g.add(cyl(14, 0.16, 0.17, 0.04), T(-1.5, 1.18, -5.7), BRASS, 0.2);
    g.add(cyl(14, 0.14, 0.14, 0.01), T(-1.5, 1.215, -5.7), [0.95, 0.92, 0.84]);
    dyn.needle = scene.add(new Geo().add(BOX, T(0, 0, 0.05, 0, 0, 0, 0.02, 0.01, 0.2), [0.7, 0.1, 0.1], 0.6).add(BOX, T(0, 0, -0.05, 0, 0, 0, 0.02, 0.01, 0.1), [0.2, 0.2, 0.25]), {});
  }
  if (up('teppich')) {
    const laws = (game.night.laws || [game.night.law]).filter(Boolean);
    const t = scene.tex(drawSign(laws.map((l) => l.text), { w: 1024, h: 512, bg: '#4a0b14', border: '#c99a45', sizes: [54, 54], color: '#e8b766', spacing: '2px' }));
    scene.add(new Geo().add(QUAD, T(0, 0.03, 1.5, -Math.PI / 2, 0, 0, 5.6, 2.8, 1), [1, 1, 1]), { tex: t, unlit: true, alpha: 0.85, transparent: true });
  }
  if (up('sandsieb')) {
    g.add(torus(0.32, 0.03, 18, 5), T(-7.9, 1.95, -0.6, 0, 0, Math.PI / 2), [0.6, 0.45, 0.25]);
    g.add(cyl(18, 0.31, 0.31, 0.01), T(-7.9, 1.95, -0.6, 0, 0, Math.PI / 2), [0.75, 0.68, 0.5], 0.3);
  }
  if (up('nachtlicht')) {
    g.add(BOX, T(7.93, 0.35, -2.2, 0, 0, 0, 0.04, 0.16, 0.11), [0.9, 0.9, 0.86]);
    g.add(sphere(8, 6), T(7.86, 0.35, -2.2, 0, 0, 0, 0.07), [1, 0.8, 0.45], 4);
  }
  if (up('spieluhr')) {
    g.add(BOX, T(-0.35, 0.47, 2.6, 0, 0.3, 0, 0.3, 0.12, 0.22), [0.45, 0.2, 0.1]);
    g.add(BOX, T(-0.35, 0.535, 2.6, 0, 0.3, 0, 0.32, 0.01, 0.24), BRASS, 0.3);
    dyn.dancer = scene.add(new Geo().add(cyl(6, 0.002, 0.03, 0.08), T(0, 0, 0), [0.95, 0.85, 0.9], 0.4).add(sphere(5, 3), T(0, 0.1, 0, 0, 0, 0, 0.02), [0.95, 0.85, 0.75]), {});
  }
  if (up('haengematte')) {
    g.add(sphere(10, 8), T(4.6, 5.3, 7.3, 0, 0, 0, 0.32), [0.95, 0.93, 0.8], 2.2);
    g.add(sphere(10, 8), T(7.3, 5.3, 4.6, 0, 0, 0, 0.32), [0.9, 0.9, 1.0], 2.2);
    for (let k = 0; k <= 10; k++) {
      const u = k / 10, x = 4.6 + (7.3 - 4.6) * u, z = 7.3 + (4.6 - 7.3) * u, y = 5.0 - Math.sin(u * Math.PI) * 0.8;
      g.add(BOX, T(x, y, z, 0, Math.PI / 4, 0, 0.3, 0.03, 0.8), [0.85, 0.75, 0.55]);
    }
  }
  if (up('briefkasten')) {
    g.add(BOX, T(-3.6, 1.4, 7.86, 0, 0, 0, 0.5, 0.6, 0.18), [0.6, 0.12, 0.1]);
    g.add(BOX, T(-3.6, 1.55, 7.76, 0, 0, 0, 0.36, 0.04, 0.02), [0.1, 0.05, 0.04]);
    scene.interact({ pos: [-3.6, 1.4, 7.7], r: 0.4, range: 2.4, label: 'E – Briefkasten öffnen', use: () => game.openLetter() });
  }
  if (up('barometer')) {
    g.add(cyl(16, 0.3, 0.3, 0.06), T(3.6, 2.6, 7.9, Math.PI / 2, 0, 0), BRASS, 0.2);
    g.add(cyl(16, 0.26, 0.26, 0.02), T(3.6, 2.6, 7.86, Math.PI / 2, 0, 0), [0.93, 0.9, 0.8]);
    const w = game.night.weather;
    const ang = w ? [-0.9, 0.0, 0.9][['pianoRain', 'snowUp', 'lanterns'].indexOf(w)] : 2.4;
    g.add(BOX, T(3.6, 2.6, 7.84, 0, 0, ang, 0.02, 0.36, 0.01), [0.15, 0.1, 0.1]);
    scene.interact({ pos: [3.6, 2.6, 7.8], r: 0.4, range: 3.2, label: 'E – Barometer ablesen', use: () => game.hud.toast(game.dialogue.get(w ? `weather.forecast.${w}` : 'weather.forecast.none'), 4) });
  }
  if (up('sessel')) {
    const m = (tx, ty, tz, sx, sy, sz) => T(-6.9 + tz, ty, -3.2 - tx, 0, -Math.PI / 2, 0, sx, sy, sz);
    g.add(BOX, m(0, 0.25, 0, 0.9, 0.3, 0.85), [0.2, 0.3, 0.45]);
    g.add(BOX, m(0, 0.75, 0.38, 0.9, 0.8, 0.18), [0.2, 0.3, 0.45]);
    scene.box(-7.4, 0, -3.7, -6.4, 0.9, -2.7);
  }

  // Fenster in die Nacht (mit dem Sessel: ein Himmel, der den Fortschritt zeigt)
  const win = scene.tex(up('sessel') ? drawProgressWindow(game.save) : drawNightWindow(256, 512, 3));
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

  // ---------- Traumtiefe in der Lobby ----------
  const depth = game.save.depth || 0;
  if (!opts.monitor && depth >= 1) {
    // Messingschild unter der Uhr: die Tiefe
    const plate = scene.tex(drawSign([`TIEFE ${depth}`], { w: 256, h: 64, bg: '#2a1a10', border: '#c9a25a', sizes: [36], color: '#e9c46a' }));
    scene.add(new Geo().add(QUAD, T(0, 3.05, -7.84, 0, 0, 0, 0.9, 0.22, 1), [1, 1, 1]), { tex: plate, unlit: true });
  }
  if (!opts.monitor && depth >= 2) {
    // Die Lobby ist gewachsen: eine Glastür in der linken Wand, dahinter grünes Licht
    g.add(BOX, T(-7.93, 1.2, -6.1, 0, 0, 0, 0.12, 2.5, 1.4), [0.3, 0.2, 0.12]);
    g.add(BOX, T(-7.88, 1.15, -6.1, 0, 0, 0, 0.04, 2.2, 1.12), [0.45, 0.75, 0.55], 1.1);
    for (const y of [0.6, 1.2, 1.8]) g.add(BOX, T(-7.86, y, -6.1, 0, 0, 0, 0.03, 0.04, 1.12), [0.3, 0.2, 0.12]);
    scene.interact({ pos: [-7.6, 1.2, -6.1], r: 0.8, range: 2.6, label: () => game.dialogue.get('garden.door'), use: () => game.enterPlace('garden') });
  }
  if (!opts.monitor && !game.filmMode && depth >= 6) {
    // Eine Luke im Boden. Darunter: Tiefschlaf
    g.add(BOX, T(2.4, 0.01, 2.6, 0, 0, 0, 1.4, 0.02, 1.4), [0.12, 0.08, 0.06]);
    g.add(BOX, T(2.4, 0.02, 2.6, 0, 0, 0, 1.2, 0.02, 1.2), [0.55, 0.45, 1.0], 1.6);
    scene.interact({ pos: [2.4, 0.4, 2.6], r: 0.9, range: 2.6, label: () => game.dialogue.fill(game.dialogue.get('deep.hatch'), { best: game.save.deepBest || 0 }), use: () => game.enterDeep() });
  }
  // Tiefe 3: Etwas ist dir in die Lobby gefolgt. Es steht nur da, wo du nicht hinsiehst.
  let follower = null;
  if (!opts.monitor && !game.filmMode && depth >= 3 && game.save.settings.grusel !== 'sanft' && game.director.mood && game.director.mood.horror) {
    const fg = buildSchattenmannGeo();
    for (let i = 0; i < fg.c.length; i += 4) { fg.c[i] = 0.015; fg.c[i + 1] = 0.015; fg.c[i + 2] = 0.02; fg.c[i + 3] = 0; }
    const spots = [[-7, 0, 7], [6.8, 0, -1.6], [-7.2, 0, -7], [5.5, 0, 7.2]];
    follower = { d: scene.add(fg, { unlit: true }), p: spots[Math.floor(Math.random() * spots.length)], gone: false, seenT: 0 };
  }

  // ---------- Fundstücke sichtbar in der Lobby ----------
  if (!opts.monitor) {
    const S = game.save;
    // Schlüsselbrett hinter dem Tresen: 13 Haken für die Erinnerungsstücke
    g.add(BOX, T(-3.3, 2.3, -7.86, 0, 0, 0, 3.0, 1.1, 0.06), [0.32, 0.2, 0.12]);
    g.add(BOX, T(-3.3, 2.3, -7.82, 0, 0, 0, 2.86, 0.96, 0.02), [0.45, 0.3, 0.18]);
    // Bilderleuchte über dem Brett
    g.add(BOX, T(-3.3, 2.98, -7.76, 0, 0, 0, 1.6, 0.05, 0.1), BRASS, 0.3);
    g.add(BOX, T(-3.3, 2.95, -7.72, 0, 0, 0, 1.5, 0.015, 0.05), [1, 0.88, 0.62], 2.6);
    const memories = game.items.ofKind('memory');
    memories.forEach((it, i) => {
      const x = -4.6 + (i % 7) * 0.43 + (i >= 7 ? 0.21 : 0), y = i < 7 ? 2.62 : 2.08;
      g.add(cyl(6, 0.012, 0.012, 0.08), T(x, y, -7.79, Math.PI / 2, 0, 0), BRASS);
      // Feinschliff: Stücke größer, damit man sie vom Tresen aus erkennt
      if (S.items[it.id]) scene.add(buildFindGeo(it.model), { model: T(x, y - 0.21, -7.68, 0, 0.3, 0, 1.35), emiBoost: 1.3 });
      else g.add(BOX, T(x, y - 0.13, -7.8, 0, 0, 0, 0.08, 0.12, 0.006), [0.85, 0.8, 0.65]);
    });
    const nMem = memories.filter((it) => S.items[it.id]).length;
    const open0 = nMem >= 13;
    if (open0) {
      // Alle Haken voll: Das Brett ist eine Tür. Dahinter Licht.
      for (const [dx, dy, sx, sy] of [[0, 0.55, 2.9, 0.03], [0, -0.55, 2.9, 0.03], [-1.45, 0, 0.03, 1.1], [1.45, 0, 0.03, 1.1]]) g.add(BOX, T(-3.3 + dx, 2.3 + dy, -7.8, 0, 0, 0, sx, sy, 0.02), [1, 0.9, 0.7], 3);
    }
    scene.interact({ pos: [-3.3, 2.0, -7.6], r: 1.2, range: 3.6, label: () => open0 ? game.dialogue.get('room0.enter') : 'E – Schlüsselbrett ansehen',
      use: () => open0 ? game.enterRoom0() : game.hud.toast(game.dialogue.fill(game.dialogue.get('finds.board'), { n: nMem }), 4.5) });

    // Vitrine an der rechten Wand: oben Geschenke, unten Kuriositäten
    const VX = 7.62, Z0 = 2.9, Z1 = 7.5;
    g.add(BOX, T(VX, 0.45, (Z0 + Z1) / 2, 0, 0, 0, 0.6, 0.9, Z1 - Z0), [0.3, 0.19, 0.11]);
    for (const y of [1.25, 1.8]) g.add(BOX, T(VX, y, (Z0 + Z1) / 2, 0, 0, 0, 0.56, 0.03, Z1 - Z0 - 0.1), [0.75, 0.85, 0.9], 0.15);
    g.add(BOX, T(VX, 2.4, (Z0 + Z1) / 2, 0, 0, 0, 0.62, 0.06, Z1 - Z0), [0.3, 0.19, 0.11]);
    for (const z of [Z0, Z1]) g.add(BOX, T(VX, 1.4, z, 0, 0, 0, 0.62, 2.0, 0.06), [0.3, 0.19, 0.11]);
    scene.box(VX - 0.32, 0, Z0, 8, 2.45, Z1);
    const shelf = (list, y) => list.forEach((it, i) => {
      const z = Z0 + 0.25 + i * ((Z1 - Z0 - 0.5) / 12);
      if (S.items[it.id]) scene.add(buildFindGeo(it.model), { model: T(VX - 0.05, y + 0.14, z, 0, -Math.PI / 2 + 0.4, 0, 0.8) });
      else g.add(BOX, T(VX - 0.05, y + 0.03, z, 0, 0, 0, 0.08, 0.02, 0.08), [0.2, 0.2, 0.22]);
    });
    shelf(game.items.ofKind('gift'), 1.8);
    shelf(game.items.ofKind('curio'), 1.25);
    scene.add(new Geo().add(BOX, T(VX - 0.3, 1.5, (Z0 + Z1) / 2, 0, 0, 0, 0.01, 1.7, Z1 - Z0 - 0.08), [0.75, 0.88, 1.0], 0.2), { transparent: true, alpha: 0.12 });
    // Kuriosität in die Hand nehmen: jedes Drücken nimmt das nächste Stück
    const handOptions = () => [S.startItem || S.heldItem].concat(game.items.ofKind('curio').filter((c) => S.items[c.id]).map((c) => c.id)).filter((v, i, a) => v && a.indexOf(v) === i);
    scene.interact({
      pos: [VX - 0.4, 1.4, (Z0 + Z1) / 2], r: 1.4, range: 2.8,
      label: () => handOptions().length > 1 ? 'E – anderen Gegenstand in die Hand nehmen' : 'E – Vitrine ansehen',
      use: () => {
        const o = handOptions();
        if (o.length < 2) { game.hud.toast(game.dialogue.get('finds.vitrineEmpty'), 4); return; }
        if (!S.startItem) S.startItem = S.heldItem;
        const next = o[(o.indexOf(S.heldItem) + 1) % o.length];
        game.setHeldItem(next);
      },
    });
  }

  // Statische Geometrie hochladen
  // Grafik I: Leisten, Wandleuchten, Palmen
  const detailLights = lobbyDetail(scene, g, S, H);
  scene.add(g, {});


  // Flur
  const corridorGeo = new Geo(rand);
  scene.doors = buildCorridor(scene, corridorGeo, game);
  scene.add(corridorGeo, {});

  // Portier
  const closed = opts.monitor && film === 'morning';
  if (film && !opts.monitor) { scene.noLaws = true; scene.noWeather = true; }
  const portier = pending || closed ? null : new Portier(scene, [0, 0, -7.0]);
  if (closed) {
    // Am Morgen: Rezeption geschlossen
    const sign = scene.tex(drawSign(['GESCHLOSSEN'], { w: 512, h: 128, bg: '#f2ead8', border: '#6b4a2a', sizes: [60], color: '#3a2412' }));
    scene.add(new Geo().add(QUAD, T(0, 1.55, -5.55, 0, 0, 0, 1.2, 0.3, 1), [1, 1, 1]), { tex: sign });
  }
  // Filmende: Die Regenschirmfrau hält die Drehtür auf, im Gegenlicht
  if (film === 'checkout' && !opts.monitor) {
    scene.add(buildUmbrellaWomanGeo(), { model: T(1.5, 0, 6.3, 0, Math.PI, 0) });
    scene.interact({ pos: [0, 1.5, 6.4], r: 1.2, range: 3.2, label: () => game.dialogue.get('film.door'), enabled: () => game.film.step === 'leave', use: () => game.film.leave() });
  }
  if (portier) scene.box(-0.4, 0, -7.4, 0.4, 2.6, -6.6);

  // Die Holztür (nach dem Auschecken bleibt sie) und das Sonnen-Symbol
  if (pending || checkedOut) {
    const dx = -5.6, dz = 7.95;
    g.add(BOX, T(dx, 1.1, dz - 0.04, 0, 0, 0, 1.1, 2.2, 0.08), [0.62, 0.46, 0.3], 0, { jitter: 0.04 });
    g.add(BOX, T(dx, 1.1, dz - 0.09, 0, 0, 0, 0.96, 2.06, 0.03), [0.7, 0.53, 0.35]);
    g.add(sphere(6, 4), T(dx + 0.36, 1.05, dz - 0.13, 0, 0, 0, 0.045), [0.75, 0.75, 0.75], 0.3);
    g.add(BOX, T(dx, 0.02, dz - 0.14, 0, 0, 0, 0.9, 0.03, 0.04), [1, 0.85, 0.6], 3.5);
    // Licht dringt an den Rändern herein: draußen ist es hell
    for (const sx of [-0.5, 0.5]) g.add(BOX, T(dx + sx, 1.1, dz - 0.1, 0, 0, 0, 0.02, 2.05, 0.02), [1, 0.88, 0.65], pending ? 3 : 1.5);
    g.add(BOX, T(dx, 2.14, dz - 0.1, 0, 0, 0, 1.0, 0.02, 0.02), [1, 0.88, 0.65], pending ? 3 : 1.5);
    scene.interact({ pos: [dx, 1.2, dz - 0.4], r: 0.7, range: 2.6, label: () => game.dialogue.get(pending ? 'checkout.door' : 'checkout.doorAgain'), use: () => game.startCheckout(!pending) });
  }
  if (checkedOut) {
    g.add(cyl(20, 0.22, 0.22, 0.03), T(0, 3.85, 7.86, Math.PI / 2, 0, 0), [1, 0.82, 0.4], 2.2);
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; g.add(BOX, T(Math.cos(a) * 0.36, 3.85 + Math.sin(a) * 0.36, 7.85, 0, 0, a, 0.14, 0.025, 0.02), [1, 0.8, 0.4], 1.8); }
  }
  // Sein Lächeln (nur in Akt III, nur der Mund im Licht)
  const smileGeo = new Geo();
  for (let k = -4; k <= 4; k++) smileGeo.add(BOX, T(k * 0.022, 2.32 + (k * k) * 0.0022, 0.185 - Math.abs(k) * 0.006, 0, k * 0.12, 0, 0.024, 0.012, 0.01), [1, 0.92, 0.85], 2.5);
  const smile = scene.add(smileGeo, { visible: false });

  // Fallstelle unter der Decke (Fähigkeit „Nach oben fallen“) und das Geheimnis an der Decke
  const fx = new Geo();
  const fallSpot = addFallSpot(scene, game, fx, [-4.6, 0, -1.0]);
  scene.add(fx, {});
  scene.box(S, 3.2, -1.6, S + 0.3, H + 0.5, 1.6);
  const kit = kitTextures(scene);
  const items = addItems(scene, game, 0, { h_decke: [-4.6, 6.1, -3.9], z_acht: [38.7, 0.12, 0.7] }, kit, rand,
    (pos, it) => (it.id === 'h_decke' ? game.player.flipped : true), { z_acht: () => !game.save.flags.door13 });
  // Die Regenschirmfrau steht im Flur, sobald es Tür 13 gibt
  const umbrella = !opts.monitor && game.save.flags.door13 && !game.save.flags.t_umbrella13Gone
    ? new UmbrellaWoman(scene, game, [31, 0, 0], { near: 6, key: 'umbrella13', yaw: -Math.PI / 2, goneLine: 'umbrella.door13' }) : null;

  // Der wandernde Händler: eine Schnecke mit einem Hotel als Haus
  let snail = null;
  if (game.night.merchant) {
    const sg = new Geo(rand);
    sg.add(sphere(10, 6), T(0, 0.12, 0.25, 0, 0, 0, 0.16, 0.12, 0.45), [0.62, 0.6, 0.45]);
    sg.add(sphere(8, 5), T(0, 0.26, 0.62, 0, 0, 0, 0.1), [0.62, 0.6, 0.45]);
    for (const sx of [-0.05, 0.05]) { sg.add(cyl(4, 0.008, 0.01, 0.18), T(sx, 0.3, 0.66, -0.4, 0, sx * 4), [0.5, 0.48, 0.36]); sg.add(sphere(4, 3), T(sx * 1.6, 0.47, 0.73, 0, 0, 0, 0.022), [0.1, 0.1, 0.1]); }
    sg.add(BOX, T(0, 0.42, 0, 0, 0, 0, 0.42, 0.46, 0.42), [0.35, 0.2, 0.25]);
    sg.add(BOX, T(0, 0.7, 0, 0, Math.PI / 4, 0, 0.36, 0.12, 0.36), [0.2, 0.1, 0.12]);
    for (const y of [0.32, 0.5]) for (const x of [-0.12, 0, 0.12]) sg.add(BOX, T(x, y, 0.212, 0, 0, 0, 0.05, 0.07, 0.01), [1, 0.82, 0.5], 2.2);
    sg.add(BOX, T(0, 0.24, 0.215, 0, 0, 0, 0.08, 0.13, 0.01), [0.25, 0.12, 0.08]);
    sg.add(cyl(5, 0.012, 0.014, 0.07), T(0.07, 0.2, 0.24), [0.07, 0.08, 0.17]);
    sg.add(sphere(4, 3), T(0.07, 0.29, 0.24, 0, 0, 0, 0.014), [0.01, 0.01, 0.01]);
    snail = { d: scene.add(sg, {}), pos: [2.4, 0, 5.0] };
    scene.interact({ pos: snail.pos, r: 0.7, range: 2.6, label: 'E – mit der Schnecke handeln', use: () => { if (game.giveGift('schnecke')) return; game.sfx.tinyBell(); game.openHotel('merchant'); } });
  }

  // Interaktionen
  if (portier) {
    scene.interact({ pos: [0, 2.2, -7.0], r: 0.9, range: 3.8, label: 'E – mit dem Portier sprechen', use: () => { if (!game.giveGift('portier')) game.talk(portierLines(game), game.dialogue.get('portier.name')); } });
    scene.interact({ pos: [1.6, 1.25, -5.75], r: 0.3, range: 2.4, label: 'E – Glocke läuten', use: () => { game.sfx.bell(); game.talk(game.dialogue.get('portier.bell'), game.dialogue.get('portier.name')); } });
  }
  if (pending) scene.onShow = () => game.toastOnce('checkoutEmpty', game.dialogue.get('checkout.empty'));
  scene.interact({
    pos: [0, 4.7, -7.9], r: 1.4, range: 9,
    label: () => (game.save.carrying ? `E – Ziffer ${game.save.carrying} einsetzen`
      : game.save.flags.act2 && game.save.clockDigits.length ? game.dialogue.get('act2.clockTake') : 'E – die Uhr ansehen'),
    use: () => (!game.save.carrying && game.save.flags.act2 && game.save.clockDigits.length ? game.openHotel('clock') : game.useClock()),
  });
  scene.interact({ pos: [-7.3, 1.3, 2.2], r: 1.1, range: 2.6, label: 'E – Fundbüro öffnen', use: () => game.openNotebook(true) });
  scene.interact({ pos: [-6.3, 1.15, 6.2], r: 0.6, range: 2.6, label: 'E – Hotel ausbauen', use: () => game.openHotel('upgrades') });
  scene.interact({ pos: [-0.6, 1.25, -5.7], r: 0.32, range: 2.6, label: 'E – Gästebuch lesen', use: () => game.openHotel('guestbook') });

  // Licht und Atmosphäre
  const baseEnv = () => ({
    fog: { color: [0.05, 0.035, 0.06], near: 12, far: 44 },
    // Der Kronleuchter ist die Hauptlichtquelle: warm, von oben, mit weichen Schatten unter den Möbeln
    light: { dir: [0.12, -0.98, 0.1], color: [0.46, 0.34, 0.24], skyAmb: [0.19, 0.16, 0.22], groundAmb: [0.11, 0.08, 0.08] },
    sky: { zenith: [0.03, 0.02, 0.05], horizon: [0.06, 0.04, 0.08], nadir: [0.02, 0.02, 0.03], sunDir: [0, 1, 0], sunCol: [0, 0, 0], stars: 0 },
    points: [
      game.upgrades.has(game.save, 'gluehwuermchen') ? { pos: [0, 5.4, 0], color: [1.6, 1.4, 0.7], range: 17 } : { pos: [0, 5.4, 0], color: [1.6, 1.12, 0.66], range: 15 },
      { pos: [-2.2, 1.65, -5.6], color: [1.1, 0.75, 0.42], range: 5.5 },
      pending ? { pos: [-5.6, 1.4, 7.0], color: [1.3, 1.0, 0.7], range: 6 } : { pos: [14, 2.9, 0], color: [1.15, 0.85, 0.62], range: 13 },
      { pos: [30, 2.9, 0], color: [1.05, 0.78, 0.66], range: 15 },
      { pos: [22, 2.9, 0], color: [1.0, 0.74, 0.55], range: 9 },
      { pos: [38, 2.9, 0], color: [1.0, 0.74, 0.55], range: 9 },
      ...detailLights,
    ],
  });
  // Filmende: Die Lichter gehen aus, nur das Licht hinter der Drehtür bleibt
  scene.shadow = { range: 18 };
  scene.env = () => {
    const e = baseEnv();
    if (film !== 'checkout' || opts.monitor) return e;
    const k = game.filmDark || 0;
    e.points = e.points.map((p, i) => ({ ...p, color: p.color.map((v) => v * Math.max(0, 1 - k * (1.6 - i * 0.15))) }));
    e.points.push({ pos: [0, 2.2, 8.6], color: [1.6 + k, 1.25 + k * 0.6, 0.85], range: 7 + k * 6 });
    e.light = { ...e.light, color: e.light.color.map((v) => v * (1 - k)), skyAmb: e.light.skyAmb.map((v) => v * (1 - k * 0.85)), groundAmb: e.light.groundAmb.map((v) => v * (1 - k * 0.85)) };
    e.fog = { color: e.fog.color.map((v) => v * (1 - k)), near: 12 - k * 8, far: 44 - k * 30 };
    e.sky = { ...e.sky, stars: k };
    return e;
  };

  // ---------- Akt III: Die Uhr schlägt zwölf ----------
  let act3 = null;
  scene.playAct3 = () => {
    act3 = { t: 0, strikes: 0, talked: false };
    game.cutscene = true;
    game.music.stop();
    game.sfx.strike(12, 0.85);
  };
  const lookAt = (p, k) => {
    const pl = game.player, e = game.cam.pos;
    const dx = p[0] - e[0], dy = p[1] - e[1], dz = p[2] - e[2];
    const yaw = Math.atan2(dx, -dz), pitch = Math.atan2(dy, Math.hypot(dx, dz));
    let dyaw = Math.atan2(Math.sin(yaw - pl.yaw), Math.cos(yaw - pl.yaw));
    pl.yaw += dyaw * k; pl.pitch += (pitch - pl.pitch) * k;
  };
  const runAct3 = (dt) => {
    const a = act3;
    a.t += dt;
    const P = game.post.params;
    if (a.t < 10.5) {
      lookAt([0, 4.7, -7.8], 0.04);
      const n = Math.floor(a.t / 0.85) + 1;
      if (n > a.strikes && n <= 12) { a.strikes = n; scene.clock.pulse = 1; P.flash = Math.max(P.flash, 0.12); }
    } else if (a.t < 11) {
      P.flash = 1.2;
    } else if (a.t < 14) {
      // Dann passiert nichts.
    } else if (a.t < 19) {
      const v = Math.min(1, (a.t - 14) / 4.5);
      if (Math.abs(v - burn.v) > 0.04) { burn.v = v; scene.updateClock(); scene.clock.pulse = 0.4; }
      if (!a.hum) { a.hum = true; game.sfx.tone(55, 6, 0.08, 'sine', 0.9, 0, 1.5); }
    } else if (a.t < 21.5) {
      burn.v = 1;
      smile.visible = true;
      lookAt([0, 2.35, -6.8], 0.05);
    } else if (!a.talked) {
      a.talked = true;
      game.talk(game.dialogue.get('act3.portier'), game.dialogue.get('portier.name'), () => {
        const sv = game.save;
        sv.flags.act3 = true;
        sv.flags.door13 = true;
        game.persist();
        game.cutscene = false;
        act3 = null;
        game.music.play(scene.music);
        game.hud.toast(game.dialogue.get('act3.title'), 5);
        setTimeout(() => game.hud.toast(game.dialogue.get('act3.door'), 5), 5500);
        setTimeout(() => { if (game.sceneName === 'lobby' && !game.uiBlocking()) game.loadScene('lobby'); }, 4000);
      });
    }
  };

  const tmp = m4();
  let revA = 0;
  scene.update = (dt, t) => {
    if (follower && !follower.gone) {
      const cam = game.cam, f = game.player.forwardWorld();
      const dx = follower.p[0] - cam.pos[0], dz = follower.p[2] - cam.pos[2], d = Math.hypot(dx, dz) || 1;
      const look = (dx * f[0] + dz * f[2]) / (d * (Math.hypot(f[0], f[2]) || 1));
      compose(follower.d.model, follower.p[0], 0, follower.p[2], 0, Math.atan2(-dx, -dz), 0);
      // Schaut man hin, ist es fort
      if (look > 0.82 || d < 3) { follower.gone = true; follower.d.visible = false; game.sfx.breath(); game.director.pushTension(0.5, 3); }
    }
    const rm = game.save.settings.reduceMotion;
    if (portier) portier.update(t, game.player.feetWorld(), rm);
    if (umbrella) umbrella.update(dt, t, game.cam);
    if (act3) runAct3(dt);
    if (scene.corridorUpdate) scene.corridorUpdate(t);
    if (smile.visible && portier) smile.model.set(portier.d.model);
    fallSpot.update(t);
    items.update(t);
    faceBillboards(scene, game.cam);
    if (snail) {
      const x = 2.4 + Math.sin(t * 0.05) * 1.2;
      snail.pos[0] = x;
      compose(snail.d.model, x, 0, 5.0, 0, Math.PI / 2 * Math.sign(Math.cos(t * 0.05)) , 0);
    }
    if (dyn.needle) compose(dyn.needle.model, -1.5, 1.225, -5.7, 0, t * 0.3 + Math.sin(t * 9) * 0.15, 0);
    if (dyn.dancer) compose(dyn.dancer.model, -0.35, 0.55, 2.6, 0, t * 2, 0);
    const calm = game.laws.is('nothingStrange');
    revA += dt * (calm ? 0 : 0.25) * (game.filmSpin || 1);
    compose(revolving.model, 0, 0, 7.2, 0, revA, 0);
    if (dyn.clouds) compose(dyn.clouds.model, -6.9, 1.5 + Math.sin(t * 0.5) * 0.05, -6.6, 0, t * 0.15, 0);
    if (dyn.flies) compose(dyn.flies.model, 0, 5.6, 0, 0, t * 0.2, 0);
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
  scene.noWeather = true;
  scene.formatClock = () => formatClock(game.clockMinutes());
  void tmp;
  return scene;
}

// Fensterhimmel für den Sessel am Fenster: zeigt, wie weit die Nacht ist
function drawProgressWindow(save) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 512;
  const g = c.getContext('2d');
  const n = save.clockDigits.length;
  const act3 = !!save.flags.act3, act2 = !!save.flags.act2;
  const top = act3 ? '#05030a' : act2 ? '#2a2f3e' : '#0b1030';
  const bot = act3 ? '#3a0c14' : act2 ? '#7d7a86' : '#2a2148';
  const gr = g.createLinearGradient(0, 0, 0, 512);
  gr.addColorStop(0, top); gr.addColorStop(1, bot);
  g.fillStyle = gr; g.fillRect(0, 0, 256, 512);
  // Sterne: einer pro Ziffer, die in der Uhr steckt
  for (let i = 0; i < 12; i++) {
    const on = i < n;
    g.fillStyle = on ? (act3 ? '#ff9a6a' : '#fff4d0') : 'rgba(255,255,255,0.12)';
    const a = (i / 12) * Math.PI * 2;
    g.beginPath(); g.arc(128 + Math.cos(a) * 70, 200 + Math.sin(a) * 70, on ? 5 : 2, 0, Math.PI * 2); g.fill();
  }
  if (act3) { g.fillStyle = '#ff6a3a'; g.beginPath(); g.arc(128, 200, 9, 0, Math.PI * 2); g.fill(); }
  g.fillStyle = '#05050a'; g.fillRect(0, 430, 256, 82);
  return c;
}
