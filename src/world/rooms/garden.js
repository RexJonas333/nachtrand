// Der Wintergarten: Ab Traumtiefe 2 wächst die Lobby um einen Raum.
// Glashaus bei Nacht, Regen auf dem Glas, ein Teich, eine Bank. Nichts drängt.
// Ab Tiefe 3 steht hinten eine Tür mit der Nummer 14.
import { Geo, BOX, cyl, cone, sphere, disc, QUAD } from '../../core/geometry.js';
import { T, compose } from '../../core/math.js';
import { mulberry32 } from '../../core/rng.js';
import { drawSign } from '../../core/textures.js';
import { Scene } from '../scene.js';
import { exitDoor, exitDoorGeo, addItems, kitTextures, faceBillboards } from '../roomKit.js';

const W = 4.5, D = 6, H = 4.2;

export function buildGarden(game) {
  const r = game.renderer;
  const scene = new Scene(r, 'garden');
  scene.music = 'room4';
  scene.drainsClarity = false;
  scene.noLaws = true;
  scene.noWeather = true;
  const rand = mulberry32(2222);
  const g = new Geo(rand);
  const S = game.save;
  const kit = kitTextures(scene);
  const STEEL = [0.22, 0.26, 0.25];

  // Boden aus Fliesen
  for (let x = -W; x < W; x += 0.6) for (let z = -D; z < D; z += 0.6) g.add(BOX, T(x + 0.3, -0.02, z + 0.3, 0, 0, 0, 0.58, 0.04, 0.58), (Math.floor(x / 0.6) + Math.floor(z / 0.6)) % 2 ? [0.62, 0.58, 0.5] : [0.52, 0.5, 0.45], 0, { jitter: 0.04 });
  scene.box(-W, -1, -D, W, 0, D);
  // Glaswände mit Stahlrahmen, Satteldach
  const glass = new Geo();
  for (const [x, z, sx, sz] of [[0, -D, W * 2, 0.04], [-W, 0, 0.04, D * 2], [W, 0, 0.04, D * 2]]) {
    glass.add(BOX, T(x, H / 2, z, 0, 0, 0, sx, H, sz), [0.55, 0.7, 0.8], 0.1);
    scene.box(x - sx / 2 - 0.1, 0, z - sz / 2 - 0.1, x + sx / 2 + 0.1, H, z + sz / 2 + 0.1);
  }
  scene.box(-W, 0, D - 0.1, W, H, D + 0.1);
  g.add(BOX, T(0, H / 2, D, 0, 0, 0, W * 2, H, 0.08), [0.3, 0.17, 0.12]);
  for (let x = -W; x <= W; x += 1.5) { g.add(BOX, T(x, H / 2, -D, 0, 0, 0, 0.07, H, 0.07), STEEL); }
  for (let z = -D; z <= D; z += 1.5) for (const s of [-1, 1]) g.add(BOX, T(s * W, H / 2, z, 0, 0, 0, 0.07, H, 0.07), STEEL);
  for (const s of [-1, 1]) {
    glass.add(BOX, T(s * W / 2, H + 0.9, 0, 0, 0, s * -0.38, W * 1.08, 0.04, D * 2), [0.55, 0.7, 0.8], 0.1);
    for (let z = -D; z <= D; z += 1.5) g.add(BOX, T(s * W / 2, H + 0.9, z, 0, 0, s * -0.38, W * 1.08, 0.06, 0.06), STEEL);
  }
  scene.add(glass, { transparent: true, alpha: 0.18 });
  // Regen draußen: Streifen hinter dem Glas
  const rain = new Geo(rand);
  for (let i = 0; i < 260; i++) {
    const side = Math.floor(rand() * 3), u = (rand() - 0.5) * 2;
    const p = side === 0 ? [u * W, rand() * H, -D - 0.4 - rand()] : [(side === 1 ? -1 : 1) * (W + 0.4 + rand()), rand() * H, u * D];
    rain.add(BOX, T(p[0], p[1], p[2], 0, 0, 0, 0.01, 0.4, 0.01), [0.7, 0.8, 1], 1.4);
  }
  const rainD = scene.add(rain, { additive: true, unlit: true, alpha: 0.35 });
  // Teich mit Seerosen
  g.add(cyl(20, 1.6, 1.7, 0.25), T(-1.6, 0, -2.6), [0.4, 0.38, 0.35]);
  g.add(disc(24), T(-1.6, 0.22, -2.6, 0, 0, 0, 1.45, 1, 1.45), [0.12, 0.25, 0.3], 0.4);
  scene.cyl(-1.6, -2.6, 1.7, 0, 0.3);
  for (let i = 0; i < 6; i++) { const a = rand() * 6, d = rand() * 1.1; g.add(disc(10), T(-1.6 + Math.cos(a) * d, 0.24, -2.6 + Math.sin(a) * d, 0, 0, 0, 0.22, 1, 0.22), [0.25, 0.55, 0.3]); if (i % 2) g.add(sphere(6, 4), T(-1.6 + Math.cos(a) * d, 0.29, -2.6 + Math.sin(a) * d, 0, 0, 0, 0.06), [1, 0.8, 0.9], 0.8); }
  // Pflanzen: große Blätter in Kübeln
  for (const [x, z] of [[3.6, -5], [3.6, -1.5], [3.6, 2.5], [-3.6, 1.5], [-3.6, 4.5], [1.2, -5.2], [-3.6, -5.2]]) {
    g.add(cyl(10, 0.35, 0.28, 0.55), T(x, 0, z), [0.55, 0.32, 0.22]);
    scene.cyl(x, z, 0.38, 0, 0.6);
    for (let k = 0; k < 9; k++) { const a = (k / 9) * Math.PI * 2 + rand(); g.add(sphere(8, 5), T(x + Math.cos(a) * 0.45, 0.9 + rand() * 0.8, z + Math.sin(a) * 0.45, rand() - 0.5, -a, 0.6 + rand() * 0.5, 0.55, 0.03, 0.22), [0.2 + rand() * 0.1, 0.5 + rand() * 0.15, 0.25]); }
  }
  // Hängende Lichterkette
  const lightsG = new Geo();
  for (let i = 0; i < 24; i++) { const t = i / 23; lightsG.add(sphere(6, 4), T(-W + 0.3 + t * (W * 2 - 0.6), H - 0.3 - Math.sin(t * Math.PI) * 0.6, -1 + Math.sin(t * 9) * 0.4, 0, 0, 0, 0.05), [1, 0.85, 0.55], 2.2); }
  scene.add(lightsG, {});
  // Bank mit Blick auf den Teich
  g.add(BOX, T(1.4, 0.45, -1.2, 0, 0.5, 0, 1.6, 0.06, 0.45), [0.5, 0.35, 0.22]);
  g.add(BOX, T(1.52, 0.75, -0.98, 0.2, 0.5, 0, 1.6, 0.4, 0.05), [0.5, 0.35, 0.22]);
  for (const s of [-1, 1]) g.add(BOX, T(1.4 + Math.cos(0.5) * s * 0.7, 0.22, -1.2 - Math.sin(0.5) * s * 0.7, 0, 0.5, 0, 0.06, 0.45, 0.4), STEEL);
  scene.box(0.6, 0, -1.6, 2.2, 0.5, -0.8);

  // Tür zurück in die Lobby
  exitDoorGeo(g, (x, y, z, rx, ry, rz, sx, sy, sz) => T(x, y, D - 0.06 + z, rx, ry, rz, sx, sy, sz), [0.45, 0.3, 0.2], [1, 0.85, 0.6]);
  scene.interact({ pos: [0, 1.3, D - 0.4], r: 0.8, range: 2.6, label: () => game.dialogue.get('garden.back'), use: () => game.backToHotel() });
  // Ab Tiefe 3: Tür 14, hinten im Glas
  if ((S.depth || 0) >= 3) {
    g.add(BOX, T(0, 1.15, -D + 0.08, 0, 0, 0, 1.3, 2.4, 0.1), [0.9, 0.9, 0.92]);
    g.add(BOX, T(0, 1.1, -D + 0.14, 0, 0, 0, 1.0, 2.15, 0.04), [0.97, 0.97, 0.98], 0.3);
    const p14 = scene.tex(drawSign(['14'], { w: 128, h: 128, bg: '#f4f4f4', border: '#bbbbbb', sizes: [72], color: '#202020' }));
    scene.add(new Geo().add(QUAD, T(0, 2.0, -D + 0.17, 0, 0, 0, 0.26, 0.26, 1), [1, 1, 1]), { tex: p14, unlit: true });
    scene.interact({ pos: [0, 1.25, -D + 0.4], r: 0.8, range: 2.6, label: 'E – Zimmer 14', use: () => game.enterRoom(14) });
  }
  // Ab Tiefe 4: Tür 15 in der linken Glaswand
  if ((S.depth || 0) >= 4) {
    g.add(BOX, T(-W + 0.08, 1.15, -3.5, 0, 0, 0, 0.1, 2.4, 1.3), [0.75, 0.6, 0.45]);
    g.add(BOX, T(-W + 0.14, 1.1, -3.5, 0, 0, 0, 0.04, 2.15, 1.0), [0.95, 0.75, 0.55], 0.4);
    const p15 = scene.tex(drawSign(['51'], { w: 128, h: 128, bg: '#f4ead8', border: '#b08a5a', sizes: [72], color: '#3a2412' }));
    scene.add(new Geo().add(QUAD, T(-W + 0.17, 2.0, -3.5, 0, Math.PI / 2, 0, 0.26, 0.26, 1), [1, 1, 1]), { tex: p15, unlit: true });
    scene.interact({ pos: [-W + 0.4, 1.25, -3.5], r: 0.8, range: 2.6, label: 'E – Zimmer 15', use: () => game.enterRoom(15) });
  }
  scene.add(g, {});

  // Tiefen-Stück: auf der Bank
  const items = addItems(scene, game, 0, { garden_t2c: [1.4, 0.75, -1.2] }, kit, rand);

  scene.env = () => ({
    fog: { color: [0.06, 0.09, 0.12], near: 14, far: 40 },
    light: { dir: [0.2, -0.9, 0.3], color: [0.25, 0.3, 0.35], skyAmb: [0.28, 0.34, 0.38], groundAmb: [0.16, 0.16, 0.14] },
    sky: { zenith: [0.02, 0.04, 0.07], horizon: [0.06, 0.09, 0.12], nadir: [0.02, 0.03, 0.04], sunDir: [0, 1, 0], sunCol: [0, 0, 0], stars: 0.4 },
    points: [
      { pos: [0, H - 0.8, -1], color: [1.5, 1.15, 0.7], range: 9 },
      { pos: [-1.6, 0.6, -2.6], color: [0.3, 0.6, 0.7], range: 3.5 },
    ],
  });
  scene.onEnter = () => { game.sfx.rain(true); game.toastOnce('gardenEnter', game.dialogue.get('garden.enter')); };
  scene.onDispose = () => { game.sfx.rain(false); };
  scene.update = (dt, t, cam) => {
    compose(rainD.model, 0, -((t * 6) % 1.2), 0);
    items.update(t);
    faceBillboards(scene, cam);
  };
  scene.spawn = { pos: [0, 0, D - 1.4], yaw: 0 };
  return scene;
}
