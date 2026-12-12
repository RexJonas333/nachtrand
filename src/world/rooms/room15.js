// Zimmer 15 – Rückwärts (ab Traumtiefe 4).
// Eine Straße im Abendlicht, das zum Morgen zurückläuft. Regen steigt auf. Scherben setzen sich zur Vase zusammen.
// Eine Frau geht rückwärts die Straße entlang. Leuchtende Fußspuren erscheinen, bevor jemand hineintritt:
// Sie zeigen, wohin du gleich gehen wirst. Am Ende der Spuren: das Tiefen-Stück.
import { Geo, BOX, cyl, cone, sphere, QUAD } from '../../core/geometry.js';
import { T, compose } from '../../core/math.js';
import { mulberry32 } from '../../core/rng.js';
import { Scene } from '../scene.js';
import { exitDoor, addItems, kitTextures, faceBillboards } from '../roomKit.js';
import { buildUmbrellaWomanGeo } from '../../npc/umbrellaWoman.js';

const LEN = 60;

export function buildRoom15(game) {
  const r = game.renderer;
  const scene = new Scene(r, 'room15');
  scene.roomNo = 15;
  scene.music = 'room4';
  scene.clarityScale = 0.6;
  const rand = mulberry32(1515);
  const g = new Geo(rand);
  const kit = kitTextures(scene);

  // Straße, Gehwege, Häuserreihen
  g.add(BOX, T(0, -0.1, -LEN / 2, 0, 0, 0, 8, 0.2, LEN + 10), [0.22, 0.22, 0.25]);
  for (const s of [-1, 1]) g.add(BOX, T(s * 5, 0.05, -LEN / 2, 0, 0, 0, 2, 0.2, LEN + 10), [0.5, 0.48, 0.45]);
  scene.box(-6, -1, -LEN - 5, 6, 0, 6);
  for (let z = 2; z > -LEN; z -= 1.6) g.add(BOX, T(0, 0.005, z, 0, 0, 0, 0.12, 0.01, 0.8), [0.9, 0.85, 0.5]);
  for (const s of [-1, 1]) {
    for (let z = 4; z > -LEN - 4; z -= 5 + rand() * 2) {
      const h = 6 + rand() * 7, w = 4 + rand();
      const col = [0.55 + rand() * 0.2, 0.45 + rand() * 0.15, 0.4 + rand() * 0.1];
      g.add(BOX, T(s * 8.5, h / 2, z, 0, 0, 0, 5, h, w), col);
      for (let y = 1.5; y < h - 1; y += 2.2) for (const dz of [-1, 1]) g.add(BOX, T(s * 5.98, y, z + dz * w * 0.25, 0, 0, 0, 0.04, 1.0, 0.7), [1, 0.85, 0.55], rand() < 0.4 ? 1.4 : 0.1);
    }
    scene.box(s * 6, 0, -LEN - 6, s * 11, 14, 6);
  }
  // Laternen
  for (let z = 0; z > -LEN; z -= 10) for (const s of [-1, 1]) { g.add(cyl(6, 0.06, 0.08, 3.4), T(s * 4.4, 0, z), [0.15, 0.15, 0.17]); g.add(sphere(8, 5), T(s * 4.4, 3.5, z, 0, 0, 0, 0.2), [1, 0.85, 0.55], 2); scene.cyl(s * 4.4, z, 0.12, 0, 3.6); }
  // Ende der Straße: ein Uhrturm, dessen Zeiger rückwärts laufen
  g.add(BOX, T(0, 6, -LEN - 3, 0, 0, 0, 4, 12, 4), [0.6, 0.5, 0.45]);
  g.add(cyl(24, 1.3, 1.3, 0.1), T(0, 9, -LEN - 0.95, Math.PI / 2, 0, 0), [0.95, 0.92, 0.82], 0.6);
  scene.box(-2, 0, -LEN - 5, 2, 12, -LEN - 1);
  const hands = scene.add(new Geo().add(BOX, T(0, 0.45, 0, 0, 0, 0, 0.08, 0.9, 0.03), [0.1, 0.1, 0.1]).add(BOX, T(0, 0.3, 0.02, 0, 0, 0, 0.1, 0.6, 0.03), [0.1, 0.1, 0.1]), {});
  // Bank am Ende der Spuren
  g.add(BOX, T(-3.6, 0.45, -38, 0, Math.PI / 2, 0, 1.6, 0.06, 0.45), [0.45, 0.32, 0.2]);
  g.add(BOX, T(-3.85, 0.75, -38, 0.2, Math.PI / 2, 0, 1.6, 0.4, 0.05), [0.45, 0.32, 0.2]);
  scene.box(-4.1, 0, -38.8, -3.4, 0.5, -37.2);

  // Sockel der Vase
  g.add(cyl(8, 0.25, 0.25, 0.9), T(3.6, 0, -14), [0.8, 0.78, 0.72]);
  scene.cyl(3.6, -14, 0.3, 0, 0.9);
  // Aufwachen am Anfang
  exitDoor(scene, g, game, (x, y, z, rx, ry, rz, sx, sy, sz) => T(x, y, 5 + z, rx, ry, rz, sx, sy, sz));
  scene.add(g, {});

  // Vase, die sich aus Scherben zusammensetzt (Schleife von 14 Sekunden, rückwärts)
  const vaseGeo = new Geo().add(cyl(10, 0.12, 0.2, 0.5), null, [0.3, 0.45, 0.7], 0.3);
  const shards = [];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    shards.push({ d: scene.add(new Geo().add(BOX, null, [0.3, 0.45, 0.7], 0.3), {}), a, r: 0.6 + rand() * 0.9, h: 0.25 + rand() * 0.25 });
  }
  const vase = scene.add(vaseGeo, {});

  // Regen, der aufsteigt
  const rain = new Geo(rand);
  for (let i = 0; i < 400; i++) rain.add(BOX, T((rand() - 0.5) * 12, rand() * 14, -rand() * LEN, 0, 0, 0, 0.012, 0.35, 0.012), [0.75, 0.85, 1], 1.2);
  const rainD = scene.add(rain, { additive: true, unlit: true, alpha: 0.3 });

  // Die Frau, die rückwärts geht
  const walker = scene.add(buildUmbrellaWomanGeo(), {});

  // Fußspuren, die vor dir erscheinen: Weg vom Start zur Bank
  const path = [];
  for (let k = 0; k < 40; k++) { const t = k / 39; path.push([Math.sin(t * 5) * 2.2 - t * 1.2, -2 - t * 35.5]); }
  const stepGeo = new Geo().add(BOX, T(0, 0.02, 0, 0, 0, 0, 0.12, 0.01, 0.26), [0.8, 0.9, 1], 2.2);
  const stepMesh = scene.mesh(stepGeo);
  const steps = path.map((p, k) => ({ p, d: scene.add(stepMesh, { additive: true, unlit: true, alpha: 0 }), side: k % 2 ? 1 : -1 }));

  const items = addItems(scene, game, 15, { r15_bank: [-3.6, 0.85, -38] }, kit, rand);

  scene.env = () => {
    // Der Abend läuft zum Morgen zurück: 90 Sekunden von Sonnenuntergang zu Tag
    const k = Math.min(1, (game.sceneTime % 180) / 90);
    const mixc = (a, b) => a.map((v, i) => v + (b[i] - v) * k);
    return {
      fog: { color: mixc([0.85, 0.5, 0.4], [0.75, 0.82, 0.92]), near: 18, far: 80 },
      light: { dir: [0.4, -0.5 - k * 0.4, -0.6], color: mixc([1.1, 0.6, 0.4], [1.1, 1.05, 0.95]), skyAmb: mixc([0.45, 0.3, 0.35], [0.55, 0.6, 0.7]), groundAmb: [0.25, 0.22, 0.2] },
      sky: { zenith: mixc([0.25, 0.2, 0.4], [0.35, 0.55, 0.85]), horizon: mixc([1, 0.55, 0.35], [0.85, 0.88, 0.95]), nadir: [0.3, 0.25, 0.25], sunDir: [-0.2, 0.05 + k * 0.5, -0.95], sunCol: [1.4, 0.9, 0.6], stars: 0 },
      points: [],
    };
  };
  scene.onEnter = () => { game.toastOnce('r15enter', game.dialogue.get('room15.enter')); };
  scene.update = (dt, t, cam) => {
    const pl = game.player, f = pl.feetWorld();
    compose(hands.model, 0, 9, -LEN - 0.85, 0, 0, -t * 0.6);
    compose(rainD.model, 0, ((t * 5) % 14) - 7, 0);
    // Vase: erst Scherben am Boden, dann fliegen sie zusammen, dann steht sie, dann von vorn
    const c = (t % 14) / 14;
    const k = c < 0.4 ? 0 : c < 0.7 ? (c - 0.4) / 0.3 : 1;
    const e = k * k * (3 - 2 * k);
    vase.visible = k >= 1;
    compose(vase.model, 3.6, 0.9, -14);
    for (const s of shards) {
      s.d.visible = k < 1;
      const x = 3.6 + Math.cos(s.a) * s.r * (1 - e) + Math.cos(s.a) * 0.15 * e;
      const z = -14 + Math.sin(s.a) * s.r * (1 - e) + Math.sin(s.a) * 0.15 * e;
      const y = 0.05 + (0.9 + s.h - 0.05) * e + Math.sin(e * Math.PI) * 0.5;
      compose(s.d.model, x, y, z, s.a * (1 - e), s.a, 0, 0.12, 0.18, 0.03);
    }
    // Frau geht rückwärts (Blick nach vorn, Bewegung nach hinten)
    const wz = -LEN + ((t * 1.1) % (LEN + 4));
    compose(walker.model, 2.4, 0, wz, 0, 0, 0);
    // Fußspuren: leuchten ein paar Schritte vor dir auf und verblassen, wenn du dort bist
    let near = 0, nd = 1e9;
    steps.forEach((s, i) => { const d = Math.hypot(s.p[0] - f[0], s.p[1] - f[2]); if (d < nd) { nd = d; near = i; } });
    steps.forEach((s, i) => {
      const ahead = i - near;
      s.d.alpha = ahead >= 0 && ahead < 6 ? 0.8 - ahead * 0.12 : ahead < 0 && ahead > -3 ? 0.15 : 0;
      s.d.visible = s.d.alpha > 0.01;
      if (s.d.visible) compose(s.d.model, s.p[0] + s.side * 0.15, 0, s.p[1], 0, 0, 0);
    });
    items.update(t);
    faceBillboards(scene, cam);
  };
  scene.spawn = { pos: [0, 0, 2], yaw: 0 };
  return scene;
}
