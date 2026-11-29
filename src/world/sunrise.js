// Hinter der Holztür: ein Feld bei Sonnenaufgang. Danach der Abspann.
import { Geo, BOX, cyl, cone, sphere } from '../core/geometry.js';
import { T, compose } from '../core/math.js';
import { mulberry32 } from '../core/rng.js';
import { Scene } from './scene.js';
import { exitDoorGeo } from './roomKit.js';

export function buildSunrise(game) {
  const r = game.renderer;
  const scene = new Scene(r, 'sunrise');
  scene.music = 'sunrise';
  scene.drainsClarity = false;
  scene.noLaws = true;
  scene.noWeather = true;
  scene.noFade = true;
  const rand = mulberry32(606);
  const g = new Geo(rand);

  // Sanfte Wiese mit Hügeln
  g.add(BOX, T(0, -0.25, -60, 0, 0, 0, 400, 0.5, 400), [0.36, 0.48, 0.26]);
  scene.box(-200, -1, -260, 200, 0, 140);
  for (let i = 0; i < 18; i++) {
    const x = (rand() - 0.5) * 300, z = -60 - rand() * 160, s = 20 + rand() * 40;
    g.add(sphere(14, 6), T(x, -s * 0.7, z, 0, 0, 0, s * 1.6, s, s), [0.34 + rand() * 0.06, 0.46, 0.25], 0, { jitter: 0.05 });
  }
  // Gras und Blumen
  const grass = new Geo(rand);
  for (let i = 0; i < 1400; i++) {
    const x = (rand() - 0.5) * 70, z = 10 - rand() * 70;
    grass.add(cone(3, 0.03, 0.35 + rand() * 0.4), T(x, 0, z, (rand() - 0.5) * 0.3, rand() * 3, (rand() - 0.5) * 0.3), [0.4, 0.55 + rand() * 0.1, 0.28]);
    if (i % 9 === 0) grass.add(sphere(4, 3), T(x + 0.1, 0.45, z, 0, 0, 0, 0.05), [1, 0.9, 0.6], 0.5);
  }
  scene.add(grass, { wobble: 0.05 });
  // Ein paar Bäume, ein Weg, ein Zaun
  for (let i = 0; i < 14; i++) {
    const x = (rand() - 0.5) * 120, z = -10 - rand() * 90;
    if (Math.abs(x) < 6) continue;
    g.add(cyl(7, 0.18, 0.28, 2.6), T(x, 0, z), [0.32, 0.24, 0.18]);
    g.add(sphere(10, 7), T(x, 3.3, z, 0, 0, 0, 1.6 + rand(), 1.3 + rand() * 0.5, 1.6 + rand()), [0.3, 0.44, 0.24], 0, { jitter: 0.1 });
  }
  for (let z = 4; z > -60; z -= 0.9) g.add(BOX, T(Math.sin(z * 0.08) * 1.5, 0.01, z, 0, Math.sin(z * 0.08) * 0.1, 0, 1.4, 0.02, 0.85), [0.62, 0.55, 0.42], 0, { jitter: 0.06 });
  for (let x = -20; x <= 20; x += 2.5) { if (Math.abs(x) < 2) continue; g.add(BOX, T(x, 0.5, -14, 0, 0, 0, 0.08, 1, 0.08), [0.5, 0.4, 0.3]); g.add(BOX, T(x + 1.25, 0.75, -14, 0, 0, 0, 2.5, 0.06, 0.05), [0.5, 0.4, 0.3]); }
  // Die Holztür steht hinter dir auf der Wiese
  exitDoorGeo(g, (x, y, z, rx, ry, rz, sx, sy, sz) => T(x, y, 6 + z, rx, ry, rz, sx, sy, sz), [0.62, 0.46, 0.3], [1, 0.9, 0.75]);
  scene.interact({ pos: [0, 1.3, 6], r: 0.8, range: 2.6, label: () => game.dialogue.get('checkout.back'), use: () => game.backToHotel() });
  for (const sx of [-0.7, 0.7]) scene.cyl(sx, 6, 0.14, 0, 2.6);
  scene.add(g, {});

  // Vögel
  const birdGeo = new Geo().add(BOX, T(-0.18, 0, 0, 0, 0, 0.35, 0.36, 0.02, 0.08), [0.15, 0.13, 0.12]).add(BOX, T(0.18, 0, 0, 0, 0, -0.35, 0.36, 0.02, 0.08), [0.15, 0.13, 0.12]);
  const birdMesh = scene.mesh(birdGeo);
  const birds = [];
  for (let i = 0; i < 9; i++) birds.push({ d: scene.add(birdMesh, {}), ph: i * 0.7, r: 20 + i * 3, h: 14 + (i % 3) * 3 });

  scene.env = () => ({
    fog: { color: [0.98, 0.82, 0.66], near: 30, far: 220 },
    light: { dir: [-0.15, -0.35, 0.92], color: [1.25, 0.95, 0.7], skyAmb: [0.6, 0.58, 0.62], groundAmb: [0.38, 0.34, 0.26] },
    sky: { zenith: [0.36, 0.52, 0.82], horizon: [1.0, 0.78, 0.55], nadir: [0.7, 0.6, 0.45], sunDir: [0.15, 0.08, -0.98], sunCol: [1.4, 1.05, 0.7], stars: 0 },
    points: [],
  });

  let chirp = 3;
  scene.update = (dt, t) => {
    for (const b of birds) {
      const a = t * 0.12 + b.ph;
      compose(b.d.model, Math.cos(a) * b.r, b.h + Math.sin(t * 0.5 + b.ph) * 1.5, -60 + Math.sin(a) * b.r * 0.5, 0, -a, Math.sin(t * 6 + b.ph) * 0.4);
    }
    chirp -= dt;
    if (chirp <= 0) {
      chirp = 2 + Math.random() * 4;
      const f = 2400 + Math.random() * 1200;
      game.sfx.tone(f, 0.12, 0.012, 'sine', 0.5);
      game.sfx.tone(f * 1.25, 0.1, 0.01, 'sine', 0.5, 0.13);
    }
  };
  scene.spawn = { pos: [0, 0, 3.5], yaw: 0 };
  return scene;
}
