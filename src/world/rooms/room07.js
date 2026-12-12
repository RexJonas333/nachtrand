// Zimmer 7 – Wal über dem Weizen (Erinnerung: Abschied).
// Ein goldenes Weizenfeld bei tiefer Sonne, darüber ein singender Wal. In seinem Bauch: ein alter Bahnhof.
// Gleis 1 fährt eine Rundfahrt durch Erinnerungen an andere Zimmer; aus dem Fenster kann man Dinge greifen.
// Gleis 2 fährt nur in eine Richtung. Am Ende der Strecke liegt die Ziffer 7.
import { Geo, BOX, cyl, cone, sphere, grid, disc, QUAD } from '../../core/geometry.js';
import { T, compose } from '../../core/math.js';
import { mulberry32 } from '../../core/rng.js';
import { drawSign, drawClock } from '../../core/textures.js';
import { Scene } from '../scene.js';
import { kitTextures, addItems, addSand, addDigit, exitDoorGeo, faceBillboards, wrapPlayer, addReturnSpot, addThing, addFallSpot, digitText } from '../roomKit.js';

const WRAP = 150;
const WHALE = [0, 26, -32], BEAM_R = 2.4;
const SY = 500, FLOOR = SY + 0.6;   // Bahnhof hoch über dem Feld, im Bauch des Wals
const TRACK_A = 3.2, TRACK_B = -3.2, WL = 5, WW = 1.4;
const END_X = -200;
const WHEAT = [0.86, 0.68, 0.3];

function wagonGeo(color, doorSide) {
  const g = new Geo();
  g.add(BOX, T(0, -0.15, 0, 0, 0, 0, WL * 2, 0.3, WW * 2), [0.3, 0.2, 0.14]);
  g.add(BOX, T(0, 2.5, 0, 0, 0, 0, WL * 2 + 0.2, 0.2, WW * 2 + 0.2), color.map((v) => v * 0.7));
  for (const side of [-1, 1]) {
    const z = side * WW;
    const near = side === doorSide;
    if (near) {
      for (const sx of [-1, 1]) g.add(BOX, T(sx * (WL + 1.2) / 2, 0.5, z, 0, 0, 0, WL - 1.2, 1.0, 0.1), color);
    } else g.add(BOX, T(0, 0.5, z, 0, 0, 0, WL * 2, 1.0, 0.1), color);
    g.add(BOX, T(0, 2.2, z, 0, 0, 0, WL * 2, 0.4, 0.1), color);
    for (let x = -WL + 1; x < WL; x += 2) if (!(near && Math.abs(x) < 1.3)) g.add(BOX, T(x, 1.5, z, 0, 0, 0, 0.12, 1.0, 0.1), color.map((v) => v * 0.8));
  }
  for (const sx of [-1, 1]) g.add(BOX, T(sx * WL, 1.2, 0, 0, 0, 0, 0.1, 2.4, WW * 2), color);
  for (let x = -3; x <= 3; x += 3) g.add(sphere(5, 3), T(x, 2.3, 0, 0, 0, 0, 0.12), [1, 0.85, 0.55], 3);
  for (let x = -3.5; x <= 3.5; x += 2.3) g.add(BOX, T(x, 0.3, -doorSide * 0.9, 0, 0, 0, 1.0, 0.45, 0.5), [0.5, 0.15, 0.2]);
  return g;
}

// Kollisionsteile eines Wagens relativ zur Wagenmitte (Boden-Oberkante = 0)
function wagonParts(doorSide) {
  const P = [];
  const box = (x0, y0, z0, x1, y1, z1, door = false) => P.push({ rel: [x0, y0, z0, x1, y1, z1], door });
  box(-WL, -0.3, -WW, WL, 0, WW);
  box(-WL, 2.4, -WW, WL, 2.6, WW);
  for (const side of [-1, 1]) {
    const z0 = side * WW - 0.05, z1 = side * WW + 0.05;
    if (side === doorSide) {
      box(-WL, 0, z0, -1.2, 1.0, z1);
      box(1.2, 0, z0, WL, 1.0, z1);
      box(-1.2, 0, z0, 1.2, 2.0, z1, true);
    } else box(-WL, 0, z0, WL, 1.0, z1);
    box(-WL, 2.0, z0, WL, 2.4, z1);
  }
  box(-WL - 0.05, 0, -WW, -WL + 0.05, 2.4, WW);
  box(WL - 0.05, 0, -WW, WL + 0.05, 2.4, WW);
  return P;
}

export function buildRoom07(game) {
  const r = game.renderer;
  const scene = new Scene(r, 'room7');
  scene.music = 'room7';
  scene.drainsClarity = true;
  const rand = mulberry32(707);
  const g = new Geo(rand);
  const kit = kitTextures(scene);

  // ---------- Das Feld ----------
  const field = scene.add(new Geo().add(grid(340, 340, 4, 4), null, [0.7, 0.55, 0.26]), { pattern: 2 });
  scene.box(-1e4, -1, -1e4, 1e4, 0, 1e4);
  const wheat = new Geo(rand);
  for (let i = 0; i < 2600; i++) {
    const a = rand() * Math.PI * 2, d = 3 + Math.sqrt(rand()) * 50;
    const x = Math.cos(a) * d, z = -14 + Math.sin(a) * d;
    if (Math.hypot(x, z - 10) < 3 || Math.hypot(x - WHALE[0], z - WHALE[2]) < BEAM_R + 0.6) continue;
    const h = 0.8 + rand() * 0.5;
    wheat.add(cone(3, 0.03, h), T(x, 0, z, (rand() - 0.5) * 0.2, rand() * 3, (rand() - 0.5) * 0.2), WHEAT, 0.05, { jitter: 0.15 });
    wheat.add(cone(3, 0.05, 0.18), T(x, h - 0.05, z), [0.95, 0.78, 0.38], 0.15);
  }
  const wheatD = scene.add(wheat, { wobble: 0.12 });
  // Der Wal
  const whaleGeo = new Geo(rand);
  whaleGeo.add(sphere(16, 10), T(0, 0, 0, 0, 0, 0, 12, 4.5, 5.5), [0.3, 0.36, 0.5], 0, { jitter: 0.04 });
  whaleGeo.add(sphere(12, 8), T(0.5, -1.2, 0, 0, 0, 0, 10, 3.2, 4.6), [0.78, 0.76, 0.72]);
  whaleGeo.add(cone(10, 2.2, 6), T(-13, 0.3, 0, 0, 0, Math.PI / 2), [0.3, 0.36, 0.5]);
  whaleGeo.add(BOX, T(-18.5, 0.5, 0, 0, 0, 0.2, 2.2, 0.4, 7), [0.28, 0.34, 0.48]);
  for (const s of [-1, 1]) {
    whaleGeo.add(BOX, T(3, -2.2, s * 5, 0.4 * s, 0, -0.3, 4, 0.3, 1.6), [0.28, 0.34, 0.48]);
    whaleGeo.add(sphere(6, 4), T(8.5, 0.4, s * 4.4, 0, 0, 0, 0.35), [0.05, 0.05, 0.08]);
  }
  const whale = scene.add(whaleGeo, {});
  const beam = scene.add(new Geo().add(cyl(16, BEAM_R, BEAM_R * 0.8, WHALE[1] - 3, false), null, [1, 0.9, 0.65]), { model: T(WHALE[0], 0, WHALE[2]), additive: true, unlit: true, alpha: 0.12 });
  exitDoorGeo(g, (x, y, z, rx, ry, rz, sx, sy, sz) => T(x, y, 11 + z, rx, ry, rz, sx, sy, sz));
  for (const sx of [-0.7, 0.7]) scene.cyl(sx, 11, 0.14, 0, 2.6);

  // ---------- Der Bahnhof im Bauch des Wals ----------
  g.add(BOX, T(0, SY + 0.3, 0, 0, 0, 0, 36, 0.6, 3.2), [0.62, 0.55, 0.48]);
  g.add(BOX, T(0, FLOOR + 0.01, 1.5, 0, 0, 0, 36, 0.02, 0.12), [0.95, 0.8, 0.2], 0.4);
  g.add(BOX, T(0, FLOOR + 0.01, -1.5, 0, 0, 0, 36, 0.02, 0.12), [0.95, 0.8, 0.2], 0.4);
  scene.box(-18, SY, -1.6, 18, FLOOR, 1.6);
  g.add(BOX, T(0, SY - 0.1, 0, 0, 0, 0, 42, 0.2, 16), [0.3, 0.22, 0.18]);
  scene.box(-21, SY - 1, -8, 21, SY - 0.2 + 0.2, 8);
  for (const tz of [TRACK_A, TRACK_B]) {
    for (const dz of [-0.7, 0.7]) g.add(BOX, T(0, SY, tz + dz, 0, 0, 0, 420, 0.1, 0.08), [0.45, 0.4, 0.38], 0.05);
  }
  // Rippen des Wals als Hallendach, Wände mit warmen Fenstern
  for (let x = -18; x <= 18; x += 4) g.add(cyl(24, 9, 9, 0.5, false), T(x, SY + 1, 0, 0, 0, Math.PI / 2, 1, 1, 0.75), [0.8, 0.76, 0.7]);
  for (const s of [-1, 1]) {
    g.add(BOX, T(0, SY + 3, s * 8, 0, 0, 0, 40, 6, 0.3), [0.42, 0.3, 0.26]);
    for (let x = -16; x <= 16; x += 4) g.add(BOX, T(x, SY + 3.4, s * 7.82, 0, 0, 0, 1.6, 2.2, 0.05), [1, 0.78, 0.5], 1.2);
    scene.box(-20, SY, s * 8 - 0.2, 20, SY + 6, s * 8 + 0.2);
  }
  for (const x of [-10, 10]) { g.add(cyl(8, 0.25, 0.3, 4.4), T(x, FLOOR, 0), [0.35, 0.28, 0.25]); scene.cyl(x, 0, 0.3, FLOOR, FLOOR + 4.4); }
  for (const x of [-6, 6]) { g.add(BOX, T(x, FLOOR + 0.45, -0.8, 0, 0, 0, 1.8, 0.1, 0.5), [0.45, 0.3, 0.2]); g.add(BOX, T(x, FLOOR + 0.75, -1.05, 0, 0, 0, 1.8, 0.5, 0.08), [0.45, 0.3, 0.2]); scene.box(x - 0.9, FLOOR, -1.1, x + 0.9, FLOOR + 0.5, -0.55); }
  const clockTex = scene.tex(drawClock([], 213));
  scene.add(new Geo().add(QUAD, T(0, FLOOR + 3.4, 0, 0, 0, 0, 1.2, 1.2, 1), [1, 1, 1]).add(QUAD, T(0, FLOOR + 3.4, -0.01, 0, Math.PI, 0, 1.2, 1.2, 1), [1, 1, 1]), { tex: clockTex, transparent: true });
  g.add(cyl(4, 0.02, 0.02, 1.2), T(0, FLOOR + 4.0, 0), [0.3, 0.3, 0.3]);
  for (const [tz, text, rz] of [[1.55, 'Gleis 1 · Rundfahrt', 0], [-1.55, 'Gleis 2 · Abschied', Math.PI]]) {
    const tex = scene.tex(drawSign([text], { w: 512, h: 96, bg: '#1d2a3a', border: '#c9d6e6', sizes: [44], color: '#f2f5fa' }));
    scene.add(new Geo().add(QUAD, T(-3, FLOOR + 2.6, tz, 0, rz, 0, 2.6, 0.5, 1), [1, 1, 1]), { tex, unlit: true });
  }
  exitDoorGeo(g, (x, y, z, rx, ry, rz, sx, sy, sz) => T(14 + x, FLOOR + y, z, rx, ry + Math.PI / 2, rz, sx, sy, sz));
  // Endbahnhof
  g.add(BOX, T(END_X, SY + 0.3, 0, 0, 0, 0, 14, 0.6, 3.2), [0.6, 0.55, 0.5]);
  scene.box(END_X - 7, SY, -1.6, END_X + 7, FLOOR, 1.6);
  g.add(BOX, T(END_X - 7.5, SY + 1, TRACK_B, 0, 0, 0, 0.6, 2, 2.4), [0.6, 0.2, 0.15]);
  g.add(cyl(6, 0.06, 0.08, 3), T(END_X + 2, FLOOR, 1.0), [0.2, 0.2, 0.22]);
  g.add(BOX, T(END_X + 2, FLOOR + 3.1, 1.0, 0, 0, 0, 0.3, 0.4, 0.3), [1, 0.82, 0.5], 2);
  exitDoorGeo(g, (x, y, z, rx, ry, rz, sx, sy, sz) => T(END_X + 5 + x, FLOOR + y, z, rx, ry + Math.PI / 2, rz, sx, sy, sz));
  // Erinnerungen entlang Gleis 1 (kleine Modelle früherer Zimmer)
  const mem = (x) => [x, SY - 1, TRACK_A + 10];
  { const [x, y, z] = mem(40); g.add(cyl(20, 5, 5, 0.2), T(x, y, z), [0.9, 0.88, 0.94]); for (let k = 0; k < 4; k++) g.add(cyl(10, 0.6 - k * 0.05, 0.62 - k * 0.05, 1), T(x, y + 0.2 + k, z), k % 2 ? [0.86, 0.43, 0.42] : [0.95, 0.94, 0.93]); }
  { const [x, y, z] = mem(80); g.add(cyl(20, 5, 5, 0.1), T(x, y, z), [0.5, 0.6, 0.85], 0.2); for (let k = 0; k < 6; k++) g.add(cyl(5, 0.06, 0.06, 2.5), T(x - 3 + k * 1.2, y + 2, z + (k % 2) - 0.5), [0.95, 0.93, 0.9]); }
  { const [x, y, z] = mem(120); g.add(cyl(20, 5, 5, 0.2), T(x, y, z), [0.6, 0.5, 0.25]); for (let k = 0; k < 20; k++) { const a = k * 0.5; g.add(BOX, T(x + Math.cos(a) * 0.5, y + 0.2 + k * 0.25, z + Math.sin(a) * 0.5, 0, -a, 0, 0.8, 0.08, 0.3), [0.62, 0.42, 0.24]); } }
  // Laternen entlang der Abschiedsstrecke
  for (let x = -20; x > END_X; x -= 14) g.add(BOX, T(x, SY + 3.5, TRACK_B - 4, 0, x, 0, 0.3, 0.45, 0.3), [1, 0.8, 0.5], 2.2);
  // Schwebende Heuinsel: an ihrer Unterseite liegt etwas (Nach oben fallen)
  const HAY = [34, 9, 14];
  g.add(cyl(14, 4, 3.6, 0.8), T(HAY[0], HAY[1] - 0.8, HAY[2]), [0.8, 0.62, 0.3], 0, { jitter: 0.1 });
  for (let i = 0; i < 10; i++) { const a = i * 0.63; g.add(cone(5, 0.8, 1.4), T(HAY[0] + Math.cos(a) * 2.4, HAY[1], HAY[2] + Math.sin(a) * 2.4), WHEAT, 0, { jitter: 0.1 }); }
  scene.cyl(HAY[0], HAY[2], 4, HAY[1] - 0.8, HAY[1]);
  const fallSpot = addFallSpot(scene, game, g, [HAY[0], 0, HAY[2]]);
  scene.add(g, {});

  // ---------- Züge ----------
  const makeWagon = (tz, doorSide, color, route) => {
    const parts = wagonParts(doorSide).map((p) => { const c = { type: 'box', min: [0, 0, 0], max: [0, 0, 0] }; scene.colliders.push(c); return { ...p, c }; });
    const w = { tz, d: scene.add(wagonGeo(color, doorSide), {}), parts, x: 0, route, leg: 0, state: 'wait', timer: 0, board: 0 };
    w.floor = parts[0].c;
    return w;
  };
  const wagonA = makeWagon(TRACK_A, -1, [0.42, 0.18, 0.2], [{ x: 40, stop: 4 }, { x: 80, stop: 4 }, { x: 120, stop: 4 }, { x: 150, stop: 3 }, { x: 0, end: true }]);
  const wagonB = makeWagon(TRACK_B, 1, [0.18, 0.26, 0.4], [{ x: -100, stop: 4 }, { x: END_X, end: true, oneWay: true }]);
  const wagons = [wagonA, wagonB];
  const placeWagon = (w, carry) => {
    const pl = game.player;
    const prevX = w.prevX ?? w.x;
    for (const p of w.parts) {
      const [x0, y0, z0, x1, y1, z1] = p.rel;
      p.c.min = [w.x + x0, FLOOR + y0, w.tz + z0];
      p.c.max = [w.x + x1, FLOOR + y1, w.tz + z1];
      if (p.door) p.c.disabled = !(w.state === 'ride' || w.state === 'stop');
    }
    compose(w.d.model, w.x, FLOOR, w.tz);
    if (carry && pl.groundCol === w.floor && pl.onGround) pl.pos[0] += w.x - prevX;
    w.prevX = w.x;
  };
  wagons.forEach((w) => placeWagon(w, false));
  const inside = (w) => {
    const f = game.player.feetWorld();
    return Math.abs(f[0] - w.x) < WL - 0.4 && Math.abs(f[2] - w.tz) < WW - 0.2 && f[1] > FLOOR - 0.2 && f[1] < FLOOR + 1;
  };

  // ---------- Ziffer, Fundstücke, Dinge ----------
  const digitPos = [END_X, FLOOR + 1.3, 0];
  const digit = addDigit(scene, kit, 7, digitPos, ['#243a6a', '#ffffff'], 'cool', 0.3);
  const digitAvailable = () => !game.save.carrying && !game.save.clockDigits.includes(7);
  scene.interact({ pos: digitPos, r: 0.6, range: 2.8, label: `E – Ziffer ${digitText(7)} nehmen`, enabled: digitAvailable, use: () => game.takeDigit(7, game.dialogue.get('room7.digitTake')) });
  addReturnSpot(scene, game, 7, digitPos);
  addThing(scene, game, [0, FLOOR + 3.4, 0], 'bahnhofsuhr');
  const win = (x) => [x, FLOOR + 1.5, TRACK_A + WW + 0.45];
  const items = addItems(scene, game, 7, {
    'r7_ähre': [1.5, 0.7, 6],
    r7_walschuppe: [WHALE[0] + 3.2, 0.6, WHALE[2]],
    r7_fahrplan: [10, FLOOR + 1.4, 0.5],
    r7_koffer: [-6, FLOOR + 0.9, -0.8],
    r7_salzkorn: win(40),
    r7_birkenblatt: win(80),
    r7_stufe: win(120),
    r7_winken: [-100, FLOOR + 1.5, TRACK_B - WW - 0.45],
    r7_lampe: [END_X + 2, FLOOR + 0.8, 0.4],
    r7_brief: [END_X - 1.5, FLOOR + 0.8, 0.6],
    r7_heuboden: [HAY[0] + 1, HAY[1] - 1.7, HAY[2]],
  }, kit, rand, (pos, it) => it.id !== 'r7_heuboden' || game.player.flipped);
  scene.interact({ pos: [-14, FLOOR + 1, 0], r: 1, range: 3, label: () => game.dialogue.get('room7.down'), use: () => toField() });
  scene.interact({ pos: [14, FLOOR + 1.3, 0], r: 0.8, range: 2.6, label: 'E – aufwachen', use: () => game.wake('door') });
  scene.interact({ pos: [END_X + 5, FLOOR + 1.3, 0], r: 0.8, range: 2.6, label: 'E – aufwachen', use: () => game.wake('door') });
  scene.interact({ pos: [0, 1.3, 11], r: 0.8, range: 2.6, label: 'E – aufwachen', use: () => game.wake('door') });

  // Schlafsand
  const nightRand = game.nightRand();
  const spots = [];
  for (let i = 0; i < 24; i++) { const a = nightRand() * 6.28, d = 4 + nightRand() * 40; spots.push([Math.cos(a) * d, 0.9, -14 + Math.sin(a) * d]); }
  for (let x = -14; x <= 14; x += 7) spots.push([x, FLOOR + 0.9, 0]);
  const sand = addSand(scene, game, spots, rand);

  scene.env = () => ({
    fog: { color: [0.92, 0.74, 0.48], near: 22, far: 95 },
    light: { dir: [0.7, -0.35, -0.6], color: [0.95, 0.7, 0.45], skyAmb: [0.5, 0.42, 0.36], groundAmb: [0.48, 0.36, 0.22] },
    sky: { zenith: [0.45, 0.48, 0.62], horizon: [1.0, 0.75, 0.45], nadir: [0.6, 0.45, 0.25], sunDir: [-0.7, 0.12, 0.7], sunCol: [1.0, 0.78, 0.5], stars: 0.1 },
    points: game.player.feetWorld()[1] > 400 ? [{ pos: [0, FLOOR + 3, 0], color: [1.1, 0.8, 0.5], range: 16 }, { pos: [END_X, FLOOR + 3, 0], color: [1.1, 0.8, 0.5], range: 12 }] : [],
  });

  const toStation = () => game.transition.run(() => { game.placeAt({ pos: [-8, FLOOR, 0], yaw: Math.PI / 2 }); game.toastOnce('r7station', game.dialogue.get('room7.station')); }, 1.4);
  const toField = () => game.transition.run(() => game.placeAt({ pos: [WHALE[0], 0, WHALE[2] + 5], yaw: Math.PI }), 1.4);
  scene.onEnter = () => game.toastOnce('r7enter', game.dialogue.get('room7.enter'));

  let beamT = 0, songT = 4;
  scene.update = (dt, t, cam) => {
    const rm = game.save.settings.reduceMotion;
    const pl = game.player;
    compose(field.model, cam.pos[0], 0, cam.pos[2]);
    wheatD.wobble = rm ? 0 : 0.12;
    compose(whale.model, WHALE[0] + Math.sin(t * 0.05) * 2, WHALE[1] + (rm ? 0 : Math.sin(t * 0.4) * 0.6), WHALE[2], 0, 0.3 + Math.sin(t * 0.03) * 0.1, rm ? 0 : Math.sin(t * 0.3) * 0.04);
    beam.alpha = 0.1 + Math.sin(t * 1.5) * 0.03;
    songT -= dt;
    if (songT <= 0 && pl.feetWorld()[1] < 100) { songT = 12 + Math.random() * 8; game.sfx.whale(); game.director.rausch(0.3, 16); }

    // Licht unter dem Wal hebt dich an
    const f = pl.feetWorld();
    if (f[1] < 50 && Math.hypot(f[0] - WHALE[0], f[2] - WHALE[2]) < BEAM_R && !game.transition.busy) {
      beamT += dt;
      pl.floatUp = 0.2;
      if (beamT > 0.1) game.toastOnce('r7beam', game.dialogue.get('room7.beam'));
      if (beamT > 1.6) { beamT = 0; toStation(); }
    } else beamT = 0;

    // Züge
    for (const w of wagons) {
      if (w.state === 'wait') {
        if (inside(w) && pl.onGround) {
          w.board += dt;
          game.toastOnce('r7board', game.dialogue.get('room7.board'));
          if (w.board > 1.5) { w.state = 'ride'; w.board = 0; game.sfx.whistle(); game.hud.toast(game.dialogue.get('room7.depart'), 2); }
        } else w.board = 0;
      } else if (w.state === 'ride') {
        const tgt = w.route[w.leg];
        const dir = Math.sign(tgt.x - w.x);
        const dist = Math.abs(tgt.x - w.x);
        const v = Math.min(6, 1 + dist * 0.6);
        w.x += dir * Math.min(dist, v * dt);
        if (Math.abs(tgt.x - w.x) < 0.01) {
          w.x = tgt.x;
          if (tgt.end) {
            w.state = tgt.oneWay ? 'done' : 'wait';
            w.leg = 0;
            if (tgt.oneWay) { game.sfx.chime(); game.hud.toast(game.dialogue.get('room7.arrive'), 3); }
          } else { w.state = 'stop'; w.timer = tgt.stop; }
        }
      } else if (w.state === 'stop') {
        w.timer -= dt;
        if (w.timer <= 0) { w.leg++; w.state = 'ride'; }
      }
      placeWagon(w, true);
    }

    // Wer ins Leere fällt, landet wieder am Bahnsteig
    if (f[1] > 100 && f[1] < SY - 25) { game.placeAt({ pos: [-8, FLOOR, 0], yaw: Math.PI / 2 }); game.post.params.flash = 0.5; }

    digit.visible = digitAvailable();
    digit.update(t);
    fallSpot.update(t);
    items.update(t);
    sand.update(t, pl.toWorld([pl.pos[0], pl.pos[1] + 0.9, pl.pos[2]]));
    faceBillboards(scene, cam);
    if (f[1] < 100) wrapPlayer(pl, WRAP);
  };

  scene.spawn = { pos: [0, 0, 8], yaw: 0 };
  return scene;
}
