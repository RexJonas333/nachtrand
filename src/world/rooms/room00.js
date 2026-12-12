// Zimmer 0 – hinter dem Schlüsselbrett. Das Kinderzimmer der Person aus Zimmer 13, Jahre früher.
// Kein Wort erklärt etwas. Im Regal stehen die 13 Erinnerungsstücke als das, was sie wirklich waren.
import { Geo, BOX, cyl, cone, sphere, torus, QUAD } from '../../core/geometry.js';
import { T, compose } from '../../core/math.js';
import { mulberry32 } from '../../core/rng.js';
import { Scene } from '../scene.js';
import { exitDoorGeo } from '../roomKit.js';
import { room0Detail } from '../detail.js';

const W = 2.3, D = 2.3, H = 2.5;

// Die echten Dinge (klein, kindlich, abgenutzt)
export function buildRealGeo(id) {
  const g = new Geo();
  const add = (...a) => g.add(...a);
  switch (id) {
    case 'm1': add(cyl(10, 0.06, 0.08, 0.04), T(0, -0.1, 0), [0.9, 0.85, 0.75]); add(cyl(6, 0.01, 0.01, 0.16), T(0, -0.06, 0), [0.7, 0.7, 0.7]); add(cone(10, 0.09, 0.08), T(0, 0.06, 0, Math.PI, 0, 0), [0.95, 0.8, 0.5], 1.6); break;
    case 'm2': add(cyl(14, 0.08, 0.08, 0.015), T(0, 0.03, 0, Math.PI / 2, 0, 0), [0.85, 0.5, 0.6]); add(cyl(14, 0.068, 0.068, 0.017), T(0, 0.03, 0.001, Math.PI / 2, 0, 0), [0.8, 0.9, 1], 0.5); add(BOX, T(0, -0.1, 0, 0, 0, 0, 0.025, 0.12, 0.015), [0.85, 0.5, 0.6]); break;
    case 'm3': add(BOX, T(0, 0, 0, 0, 0, 0, 0.05, 0.4, 0.04), [0.95, 0.95, 0.92]); for (let i = 0; i < 6; i++) add(BOX, T(0.02, -0.15 + i * 0.05, 0.021, 0, 0, 0, 0.04, 0.004, 0.003), [0.3, 0.3, 0.6]); break;
    case 'm4': add(BOX, T(0, -0.04, 0, 0, 0, 0, 0.16, 0.08, 0.12), [0.6, 0.35, 0.25]); add(BOX, T(0, 0.01, 0, 0, 0, 0, 0.15, 0.01, 0.11), [0.85, 0.7, 0.4]); add(cyl(8, 0.015, 0.015, 0.08), T(0, 0.01, 0), [0.95, 0.9, 0.95]); add(sphere(6, 4), T(0, 0.1, 0, 0, 0, 0, 0.025), [1, 0.75, 0.85]); break;
    case 'm5': for (const [x, y, c] of [[-0.05, -0.06, [0.85, 0.25, 0.2]], [0.05, -0.06, [0.2, 0.45, 0.85]], [0, 0.0, [0.95, 0.8, 0.2]]]) add(BOX, T(x, y, 0, 0, 0, 0, 0.09, 0.06, 0.09), c); add(cone(4, 0.07, 0.06), T(0, 0.03, 0, 0, Math.PI / 4, 0), [0.3, 0.7, 0.35]); break;
    case 'm6': add(cyl(14, 0.07, 0.07, 0.05), T(0, 0, 0, Math.PI / 2, 0, 0), [0.75, 0.2, 0.2]); add(cyl(14, 0.06, 0.06, 0.052), T(0, 0, 0, Math.PI / 2, 0, 0), [0.97, 0.95, 0.9]); for (const s of [-1, 1]) add(sphere(8, 5), T(s * 0.05, 0.07, 0, 0, 0, 0, 0.03, 0.02, 0.03), [0.85, 0.75, 0.4]); add(BOX, T(0, 0.01, 0.027, 0, 0, 0.6, 0.004, 0.04, 0.002), [0.1, 0.1, 0.1]); break;
    case 'm7': add(sphere(12, 8), T(0, 0, 0, 0, 0, 0, 0.14, 0.08, 0.09), [0.35, 0.5, 0.75]); add(sphere(10, 6), T(0, -0.03, 0, 0, 0, 0, 0.11, 0.05, 0.075), [0.85, 0.9, 0.95]); add(cone(6, 0.05, 0.08), T(-0.16, 0, 0, 0, 0, Math.PI / 2), [0.35, 0.5, 0.75]); for (const s of [-1, 1]) add(sphere(6, 4), T(0.09, 0.02, s * 0.06, 0, 0, 0, 0.012), [0.05, 0.05, 0.05]); break;
    case 'm8': add(BOX, T(0, -0.02, 0, 0, 0, 0, 0.3, 0.012, 0.09), [0.25, 0.25, 0.28]); for (let i = 0; i < 4; i++) add(BOX, T(-0.11 + i * 0.075, -0.012, 0, 0, 0, 0, 0.04, 0.003, 0.006), [0.95, 0.95, 0.9]); add(BOX, T(0.04, 0.01, 0.02, 0, 0, 0, 0.06, 0.03, 0.035), [0.85, 0.2, 0.2]); break;
    case 'm9': add(BOX, T(0, 0, 0, 0, 0, 0, 0.14, 0.035, 0.19), [0.8, 0.45, 0.65]); add(BOX, T(0.004, 0, 0, 0, 0, 0, 0.13, 0.027, 0.18), [0.96, 0.95, 0.9]); add(BOX, T(0.075, 0, 0, 0, 0, 0, 0.015, 0.03, 0.03), [0.85, 0.75, 0.3]); add(sphere(6, 4), T(0, 0.02, 0.03, 0, 0, 0, 0.02, 0.003, 0.02), [1, 0.85, 0.2]); break;
    case 'm10': for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; add(cone(3, 0.025, 0.06), T(Math.cos(a) * 0.03, Math.sin(a) * 0.03, 0, 0, 0, a - Math.PI / 2), [0.75, 1, 0.75], 1.8); } break;
    case 'm11': add(BOX, T(0, 0, 0, 0, 0, 0, 0.17, 0.012, 0.24), [0.85, 0.3, 0.3]); add(BOX, T(0.003, 0.007, 0, 0, 0, 0, 0.16, 0.006, 0.23), [0.96, 0.95, 0.92]); add(BOX, T(0, 0.012, -0.06, 0, 0, 0, 0.1, 0.002, 0.02), [0.2, 0.2, 0.2]); break;
    case 'm12': add(cyl(12, 0.035, 0.035, 0.03), T(0, 0, 0), [0.8, 0.82, 0.85]); add(sphere(10, 6), T(0, 0.03, 0, 0, 0, 0, 0.04, 0.02, 0.04), [0.85, 0.87, 0.9]); add(BOX, T(-0.05, 0.0, 0, 0, 0, 0, 0.05, 0.01, 0.015), [0.3, 0.3, 0.32]); break;
    default: add(cyl(10, 0.05, 0.04, 0.08), T(0, -0.06, 0), [0.7, 0.42, 0.3]); for (let i = 0; i < 6; i++) { const a = i; add(sphere(6, 4), T(Math.cos(a) * 0.03, 0.04 + (i % 3) * 0.02, Math.sin(a) * 0.03, a, a, 0.4, 0.05, 0.012, 0.03), [0.3, 0.6, 0.3]); }
  }
  return g;
}

export function buildRoom00(game) {
  const r = game.renderer;
  const scene = new Scene(r, 'room0');
  scene.music = 'room13';
  scene.drainsClarity = false;
  scene.noLaws = true;
  scene.noWeather = true;
  scene.noFade = true;
  const rand = mulberry32(1000);
  const g = new Geo(rand);
  const WALL = [0.86, 0.84, 0.95];

  // Boden mit Teppich, Wände mit Sternentapete, Decke
  g.add(BOX, T(0, -0.05, 0, 0, 0, 0, W * 2, 0.1, D * 2), [0.6, 0.45, 0.32]);
  g.add(BOX, T(0.2, 0.005, 0.3, 0, 0, 0, 2.0, 0.01, 1.4), [0.45, 0.65, 0.8]);
  scene.box(-W, -1, -D, W, 0, D);
  for (const [x, z, sx, sz] of [[0, -D, W * 2, 0.06], [0, D, W * 2, 0.06], [-W, 0, 0.06, D * 2], [W, 0, 0.06, D * 2]]) {
    g.add(BOX, T(x, H / 2, z, 0, 0, 0, sx, H, sz), WALL);
    scene.box(x - sx / 2 - 0.05, 0, z - sz / 2 - 0.05, x + sx / 2 + 0.05, H, z + sz / 2 + 0.05);
  }
  g.add(BOX, T(0, H, 0, 0, 0, 0, W * 2, 0.05, D * 2), [0.25, 0.27, 0.45]);
  for (let i = 0; i < 40; i++) g.add(sphere(4, 3), T((rand() - 0.5) * W * 1.9, H - 0.03, (rand() - 0.5) * D * 1.9, 0, 0, 0, 0.02 + rand() * 0.02), [0.8, 1, 0.8], 1.5);
  for (let i = 0; i < 50; i++) {
    const wall = Math.floor(rand() * 3), u = (rand() - 0.5) * 4.2, y = 0.4 + rand() * 1.9;
    const p = wall === 0 ? [u, y, -D + 0.035] : wall === 1 ? [-W + 0.035, y, u] : [W - 0.035, y, u];
    g.add(BOX, T(p[0], p[1], p[2], 0, wall === 0 ? 0 : Math.PI / 2, rand(), 0.05, 0.05, 0.005), [1, 0.92, 0.6]);
  }
  // Kinderbett, Decke mit Walen
  g.add(BOX, T(-W + 0.55, 0.22, 0.9, 0, 0, 0, 0.95, 0.3, 1.8), [0.75, 0.55, 0.35]);
  g.add(BOX, T(-W + 0.55, 0.42, 0.9, 0, 0, 0, 0.9, 0.12, 1.75), [0.95, 0.95, 0.98]);
  g.add(BOX, T(-W + 0.55, 0.5, 1.15, 0, 0, 0, 0.92, 0.06, 1.2), [0.45, 0.6, 0.85]);
  scene.box(-W, 0, 0, -W + 1.05, 0.6, 1.8);
  // Regal an der Rückwand: drei Bretter, darauf die 13 echten Dinge
  const S = game.save;
  for (const y of [0.6, 1.1, 1.6]) g.add(BOX, T(0.4, y, -D + 0.2, 0, 0, 0, 2.6, 0.04, 0.34), [0.95, 0.92, 0.85]);
  for (const x of [-0.9, 1.7]) g.add(BOX, T(x, 0.9, -D + 0.2, 0, 0, 0, 0.04, 1.8, 0.34), [0.95, 0.92, 0.85]);
  scene.box(-0.95, 0, -D, 1.75, 1.8, -D + 0.38);
  const memories = game.items.ofKind('memory');
  memories.forEach((it, i) => {
    const row = Math.floor(i / 5), col = i % 5;
    const x = -0.6 + col * 0.52 + (row === 2 ? 0.26 : 0), y = [1.6, 1.1, 0.6][row] + 0.12;
    scene.add(buildRealGeo(it.id), { model: T(x, y, -D + 0.2, 0, (rand() - 0.5) * 0.6, 0, 1.15) });
    scene.interact({ pos: [x, y, -D + 0.25], r: 0.2, range: 2.2, label: () => `E – ${it.real}`, use: () => game.hud.toast(game.dialogue.fill(game.dialogue.get('room0.real'), { dream: it.name, real: it.real }), 4) });
  });
  // Kinderzeichnung vom Hotel an der Wand
  const drawing = document.createElement('canvas'); drawing.width = 256; drawing.height = 192;
  { const c = drawing.getContext('2d'); c.fillStyle = '#fbf8ef'; c.fillRect(0, 0, 256, 192); c.lineWidth = 4; c.strokeStyle = '#2b3a8a'; c.strokeRect(70, 50, 116, 110); c.beginPath(); c.moveTo(60, 52); c.lineTo(128, 12); c.lineTo(196, 52); c.stroke();
    c.fillStyle = '#e9c46a'; for (let i = 0; i < 6; i++) c.fillRect(84 + (i % 3) * 34, 66 + Math.floor(i / 3) * 34, 18, 18);
    c.strokeStyle = '#a23'; c.strokeRect(116, 124, 24, 36); c.fillStyle = '#2b3a8a'; c.font = 'bold 20px Comic Sans MS, sans-serif'; c.fillText('HOTEL', 96, 186);
    c.fillStyle = '#e9c46a'; c.beginPath(); c.arc(220, 30, 16, 0, 7); c.fill(); }
  scene.add(new Geo().add(QUAD, T(W - 0.04, 1.5, -0.6, 0, -Math.PI / 2, 0, 0.8, 0.6, 1), [1, 1, 1]), { tex: scene.tex(drawing) });
  // Nachtlicht, das die Decke mit Sternen füllt
  g.add(cyl(10, 0.08, 0.1, 0.05), T(0.9, 0, 1.6), [0.9, 0.85, 0.75]);
  g.add(sphere(10, 6), T(0.9, 0.12, 1.6, 0, 0, 0, 0.09), [0.95, 0.85, 0.6], 1.8);
  // Zurück: die kleine Tür
  exitDoorGeo(g, (x, y, z, rx, ry, rz, sx, sy, sz) => T(x * 0.8, y * 0.85, D - 0.05 + z, rx, ry, rz, sx * 0.8, sy * 0.85, sz), [0.7, 0.55, 0.4], [1, 0.9, 0.75]);
  scene.interact({ pos: [0, 1.1, D - 0.3], r: 0.6, range: 2.4, label: () => game.dialogue.get('room0.back'), use: () => game.backToHotel() });
  const detailLights = room0Detail(scene, g, W, D);
  scene.add(g, {});

  scene.shadow = { range: 5 };
  scene.env = () => ({
    fog: { color: [0.05, 0.05, 0.1], near: 40, far: 80 },
    // Mondlicht fällt durch das Fenster über dem Bett
    light: { dir: [0.62, -0.72, 0.3], color: [0.3, 0.34, 0.58], skyAmb: [0.17, 0.17, 0.28], groundAmb: [0.1, 0.08, 0.1] },
    sky: { zenith: [0, 0, 0], horizon: [0, 0, 0], nadir: [0, 0, 0], sunDir: [0, 1, 0], sunCol: [0, 0, 0], stars: 0 },
    points: [
      { pos: [0.9, 0.4, 1.6], color: [1.4, 1.1, 0.7], range: 5.5 },
      { pos: [0.4, 2.0, -D + 0.8], color: [0.6, 0.6, 0.9], range: 4 },
      ...detailLights,
    ],
  });
  scene.onEnter = () => {
    if (!S.flags.room0) { S.flags.room0 = Date.now(); game.persist(); }
    game.director.silence(1.2, () => game.director.stinger('release'));
  };
  scene.spawn = { pos: [0, 0, D - 0.9], yaw: 0 };
  return scene;
}
