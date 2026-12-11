// Zimmer 3 – Treppenwald.
// Ein Wald, dessen Bäume Wendeltreppen ohne Ende sind. Vögel aus Zeitungspapier lesen Schlagzeilen vor,
// die zugleich Hinweise sind. Nur eine Treppe hat ein Ende: Nummer Vier. Dort oben liegt die Ziffer 3.
import { Geo, BOX, cyl, cone, sphere, grid, QUAD } from '../../core/geometry.js';
import { T, compose } from '../../core/math.js';
import { mulberry32 } from '../../core/rng.js';
import { drawSign } from '../../core/textures.js';
import { Scene } from '../scene.js';
import { kitTextures, addItems, addSand, addDigit, exitDoorGeo, exitDoor, faceBillboards, wrapPlayer, addReturnSpot, addCapsule, digitText } from '../roomKit.js';

const WRAP = 150;
const RISE = 0.38, DA = 0.5, STEP_R = 1.25, ENDLESS_H = 44, LOOP_AT = 36;
const SPECIAL = [22, -34], SPECIAL_TOP = 18.2;
const BARK = [0.3, 0.2, 0.13], STEP = [0.62, 0.42, 0.24];
const MOSS = [0.55, 0.46, 0.22];

export function buildRoom03(game) {
  const r = game.renderer;
  const scene = new Scene(r, 'room3');
  scene.music = 'room3';
  scene.drainsClarity = true;
  const rand = mulberry32(303);
  const g = new Geo(rand);
  const kit = kitTextures(scene);

  const floor = scene.add(new Geo().add(grid(340, 340, 4, 4), null, MOSS), { pattern: 2 });
  scene.box(-1e4, -1, -1e4, 1e4, 0, 1e4);

  // Baumstandorte
  const trees = [];
  const near = (x, z, d) => trees.some((t) => Math.hypot(t.x - x, t.z - z) < d);
  trees.push({ x: SPECIAL[0], z: SPECIAL[1], special: true });
  let guard = 0;
  while (trees.length < 24 && guard++ < 2000) {
    const a = rand() * Math.PI * 2, d = 6 + rand() * 50;
    const x = Math.cos(a) * d, z = -10 + Math.sin(a) * d;
    if (Math.hypot(x, z - 9) < 6 || Math.hypot(x + 16, z + 22) < 6.5 || near(x, z, 6.5)) continue;
    trees.push({ x, z, special: false });
  }
  // Nummern: Nummer Vier ist die besondere Treppe
  const nums = [];
  for (let i = 1; i <= 24; i++) if (i !== 4) nums.push(i);
  for (let i = nums.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [nums[i], nums[j]] = [nums[j], nums[i]]; }
  trees.forEach((t, i) => { t.num = t.special ? 4 : nums[i - 1]; t.a0 = rand() * Math.PI * 2; });

  const stepPos = (t, k) => {
    const a = t.a0 + k * DA;
    return [t.x + Math.cos(a) * STEP_R, k * RISE, t.z + Math.sin(a) * STEP_R, a];
  };

  for (const t of trees) {
    const H = t.special ? SPECIAL_TOP : ENDLESS_H;
    g.add(cyl(8, 0.3, 0.38, H), T(t.x, 0, t.z), BARK, 0, { jitter: 0.08 });
    // Wurzeln
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + rand();
      g.add(BOX, T(t.x + Math.cos(a) * 0.5, 0.08, t.z + Math.sin(a) * 0.5, 0, -a, 0.15, 0.9, 0.16, 0.18), BARK);
    }
    scene.cyl(t.x, t.z, 0.36, 0, H);
    const n = Math.round((t.special ? SPECIAL_TOP : ENDLESS_H) / RISE);
    for (let k = 1; k <= n; k++) {
      const [x, y, z, a] = stepPos(t, k);
      const cx = t.x + Math.cos(a) * 1.1, cz = t.z + Math.sin(a) * 1.1;
      g.add(BOX, T(cx, y - 0.07, cz, 0, -a, 0, 1.6, 0.14, 0.72), STEP, 0, { jitter: 0.1 });
      scene.cyl(x, z, 0.5, y - 0.14, y);
    }
    // Messingschild mit Nummer
    const toSpawn = Math.atan2(8 - t.z, 0 - t.x);
    const plate = scene.tex(drawSign([String(t.num)], { w: 128, h: 128, bg: '#2a1a0f', border: '#c9a25a', sizes: [76], color: '#ecc985' }));
    const px = t.x + Math.cos(toSpawn) * 0.4, pz = t.z + Math.sin(toSpawn) * 0.4;
    scene.add(new Geo().add(QUAD, T(px, 1.5, pz, 0, Math.PI / 2 - toSpawn, 0, 0.32, 0.32, 1), [1, 1, 1]), { tex: plate, unlit: true });
  }

  // Die eine Treppe mit Ende: Plattform mit Sessel, Lampe und Buch
  const sp = trees[0];
  const last = Math.round(SPECIAL_TOP / RISE);
  const pa = sp.a0 + (last + 1) * DA;
  const plat = [sp.x + Math.cos(pa) * 2.6, SPECIAL_TOP + 0.2, sp.z + Math.sin(pa) * 2.6];
  g.add(cyl(18, 1.5, 1.4, 0.22), T(plat[0], SPECIAL_TOP - 0.02, plat[2]), [0.5, 0.34, 0.2]);
  scene.cyl(plat[0], plat[2], 1.5, SPECIAL_TOP - 0.02, plat[1]);
  const pm = (dx, dy, dz, sx, sy, sz, ry = 0) => T(plat[0] + dx, plat[1] + dy, plat[2] + dz, 0, ry, 0, sx, sy, sz);
  g.add(BOX, pm(-0.5, 0.25, 0.3, 0.8, 0.4, 0.75), [0.5, 0.16, 0.2]);
  g.add(BOX, pm(-0.5, 0.65, 0.62, 0.8, 0.6, 0.15), [0.5, 0.16, 0.2]);
  g.add(BOX, pm(0.55, 0.38, -0.2, 0.6, 0.06, 0.6), [0.36, 0.24, 0.14]);
  g.add(BOX, pm(0.55, 0.18, -0.2, 0.08, 0.36, 0.08), [0.36, 0.24, 0.14]);
  g.add(BOX, pm(0.55, 0.44, -0.2, 0.42, 0.04, 0.3, 0.2), [0.95, 0.92, 0.84]);
  g.add(cyl(6, 0.02, 0.02, 1.4), T(plat[0] + 0.95, plat[1], plat[2] - 0.55), [0.75, 0.6, 0.3]);
  g.add(cone(10, 0.25, 0.25), T(plat[0] + 0.95, plat[1] + 1.35, plat[2] - 0.55), [0.85, 0.3, 0.25], 0.6);
  g.add(sphere(6, 4), T(plat[0] + 0.95, plat[1] + 1.3, plat[2] - 0.55, 0, 0, 0, 0.08), [1, 0.85, 0.5], 4);

  // Großer moosiger Stein
  // Großer moosiger Stein – innen hohl (Geheimnis für Blinzler)
  g.add(sphere(12, 8), T(-16, 0.4, -22, 0, 0.4, 0, 3.4, 2.6, 3.2), [0.32, 0.4, 0.2], 0, { jitter: 0.12 });
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    scene.cyl(-16 + Math.cos(a) * 3.0, -22 + Math.sin(a) * 2.9, 0.75, 0, 3.0);
  }
  scene.cyl(-16, -22, 3.2, 2.7, 3.0);
  g.add(cone(6, 0.15, 0.6), T(-16.4, 0, -21.6), [0.6, 0.95, 0.9], 2);
  g.add(cone(6, 0.12, 0.45), T(-15.7, 0, -22.3, 0.3, 0, 0.2), [0.6, 0.95, 0.9], 2);
  // Leuchtpilze, Farne, verlorene Zeitungen
  const pilzSpots = [[-9, -4], [-5, -15], [14, -12], [-24, -6], [6, -26]];
  for (const [px, pz] of pilzSpots) {
    for (let i = 0; i < 6; i++) {
      const x = px + (rand() - 0.5) * 2, z = pz + (rand() - 0.5) * 2, h = 0.12 + rand() * 0.25;
      g.add(cyl(5, 0.03, 0.04, h), T(x, 0, z), [0.9, 0.86, 0.75]);
      g.add(sphere(6, 3), T(x, h, z, 0, 0, 0, 0.1 + rand() * 0.08, 0.06, 0.1 + rand() * 0.08), [0.55, 0.9, 0.85], 1.6);
    }
  }
  for (let i = 0; i < 60; i++) {
    const a = rand() * Math.PI * 2, d = 3 + rand() * 55;
    const x = Math.cos(a) * d, z = -10 + Math.sin(a) * d;
    if (near(x, z, 1.5)) continue;
    for (let k = 0; k < 4; k++) g.add(cone(4, 0.12, 0.5 + rand() * 0.5), T(x, 0, z, 0.6, (k / 4) * Math.PI * 2 + rand(), 0), [0.42, 0.5, 0.18], 0, { jitter: 0.15 });
  }
  for (let i = 0; i < 16; i++) {
    const x = 8 + (rand() - 0.5) * 6, z = -6 + (rand() - 0.5) * 6;
    g.add(BOX, T(x, 0.01, z, 0, rand() * 3, 0, 0.45, 0.01, 0.32), [0.85, 0.83, 0.76]);
  }
  exitDoor(scene, g, game, (x, y, z, rx, ry, rz, sx, sy, sz) => T(x, y, 11 + z, rx, ry, rz, sx, sy, sz));
  for (const sx of [-0.7, 0.7]) scene.cyl(sx, 11, 0.14, 0, 2.6);
  const capsule = addCapsule(scene, game, g, [6, 0, -2], 'capsule_r3');
  scene.add(g, {});

  // Lichtstrahlen aus dem Blätterdach
  const shafts = [];
  const shaftMesh = scene.mesh(new Geo().add(cyl(10, 2.2, 1.2, 46, false), null, [1, 0.86, 0.55]));
  for (let i = 0; i < 7; i++) {
    const a = rand() * Math.PI * 2, d = 4 + rand() * 30;
    const x = Math.cos(a) * d, z = -10 + Math.sin(a) * d;
    shafts.push([x, z]);
    scene.add(shaftMesh, { model: T(x, 0, z, 0.25, rand() * 6, 0), additive: true, unlit: true, alpha: 0.05 });
  }

  // Zeitungsvögel
  const birdGeo = new Geo();
  const paper = [0.88, 0.86, 0.8], print = [0.55, 0.54, 0.52];
  birdGeo.add({ v: [0, 0, -0.35, 0, 0.06, 0.25, 0.06, 0, 0.25] }, null, paper);
  birdGeo.add({ v: [0, 0, -0.35, 0, 0.06, 0.25, -0.06, 0, 0.25] }, null, print);
  birdGeo.add({ v: [0, 0.03, -0.1, 0.55, 0.12, 0.1, 0, 0.03, 0.15] }, null, paper);
  birdGeo.add({ v: [0, 0.03, -0.1, -0.55, 0.12, 0.1, 0, 0.03, 0.15] }, null, print);
  birdGeo.add({ v: [0, 0.04, -0.33, 0, 0.16, -0.45, 0, 0.03, -0.25] }, null, paper);
  const birdMesh = scene.mesh(birdGeo);
  const birdTrees = trees.filter((t) => !t.special && Math.hypot(t.x - SPECIAL[0], t.z - SPECIAL[1]) > 16)
    .sort((a, b) => Math.hypot(a.x, a.z - 8) - Math.hypot(b.x, b.z - 8)).slice(0, 9);
  let headlineIdx = 0;
  const birds = birdTrees.map((t, i) => {
    const b = { t, rad: 2.6 + rand() * 1.4, h: 2.2 + rand() * 4, sp: (0.25 + rand() * 0.2) * (rand() < 0.5 ? -1 : 1), ph: rand() * 6, pos: [0, 0, 0] };
    b.d = scene.add(birdMesh, { model: T(), emiBoost: 1 });
    scene.interact({
      pos: b.pos, r: 0.8, range: 4.2, label: 'E – zuhören',
      use: () => {
        const list = game.dialogue.get('birds.headlines');
        const line = game.isFaded(3) ? game.dialogue.get('faded.birds') : list[headlineIdx++ % list.length];
        game.talk([line], game.dialogue.get('birds.name'));
      },
    });
    void i;
    return b;
  });

  // Ziffer 3 über dem Buch
  const digitPos = [plat[0] + 0.55, plat[1] + 1.05, plat[2] - 0.2];
  const digit = addDigit(scene, kit, 3, digitPos, ['#5a2a0c', '#fff3c8'], 'warm', 0.3);
  const digitAvailable = () => !game.save.carrying && !game.save.clockDigits.includes(3);
  scene.interact({
    pos: digitPos, r: 0.6, range: 2.8, label: `E – Ziffer ${digitText(3)} nehmen`, enabled: digitAvailable,
    use: () => game.takeDigit(3, game.dialogue.get('room3.digitTake')),
  });

  // Fundstücke
  const nonSpecial = trees.filter((t) => !t.special);
  const byNum = trees.slice().sort((a, b) => b.num - a.num);
  const s24 = stepPos(nonSpecial[0], 24), s90 = stepPos(nonSpecial[1], 90);
  const hi = byNum[0];
  const items = addItems(scene, game, 3, {
    r3_eichel: [0.8, 0.5, 5.5],
    r3_zeitung: [8, 0.45, -6],
    r3_murmel: [-9, 0.5, -4],
    r3_kreide: [s24[0], s24[1] + 0.8, s24[2]],
    r3_feder: [shafts[0][0], 0.6, shafts[0][1]],
    r3_stufe: [s90[0], s90[1] + 0.8, s90[2]],
    r3_pilz: [hi.x + 2.3, 0.5, hi.z],
    r3_heft: [-12.0, 0.6, -19.4],
    r3_innen: [-15.6, 0.9, -21.6],
    r3_lesezeichen: [plat[0] - 0.6, plat[1] + 0.9, plat[2] - 0.5],
    r3_schluessel: [SPECIAL[0] - 2.6, 0.6, SPECIAL[1] + 0.8],
    r3_kapsel: [6, 0.95, -2],
  }, kit, rand, () => true, { r3_kapsel: () => !game.save.flags.capsule_r3 });
  addReturnSpot(scene, game, 3, digitPos);

  // Schlafsand am Boden und auf den Treppen
  const nightRand = game.nightRand();
  const spots = [];
  for (let i = 0; i < 26; i++) {
    const a = nightRand() * Math.PI * 2, d = 4 + nightRand() * 40;
    const x = Math.cos(a) * d, z = -8 + Math.sin(a) * d;
    if (near(x, z, 1.6)) continue;
    spots.push([x, 0.9, z]);
  }
  for (let i = 0; i < 6; i++) {
    const t = nonSpecial[Math.floor(nightRand() * nonSpecial.length)];
    const p = stepPos(t, 8 + Math.floor(nightRand() * 60));
    spots.push([p[0], p[1] + 0.8, p[2]]);
  }
  for (let k = 10; k < last; k += 12) { const p = stepPos(sp, k); spots.push([p[0], p[1] + 0.8, p[2]]); }
  const sand = addSand(scene, game, spots, rand);

  scene.env = () => ({
    fog: { color: [0.86, 0.68, 0.42], near: 14, far: 68 },
    light: { dir: [-0.3, -0.85, -0.4], color: [0.78, 0.62, 0.42], skyAmb: [0.52, 0.42, 0.3], groundAmb: [0.36, 0.28, 0.18] },
    sky: {
      zenith: [0.94, 0.78, 0.5], horizon: [0.98, 0.84, 0.6], nadir: [0.5, 0.38, 0.22],
      sunDir: [0.2, 0.8, -0.56], sunCol: [1.0, 0.9, 0.6], stars: 0,
    },
    points: [{ pos: [plat[0] + 0.95, plat[1] + 1.3, plat[2] - 0.55], color: [1.2, 0.85, 0.5], range: 6 }],
  });

  scene.onEnter = () => game.toastOnce('r3enter', game.dialogue.get('room3.enter'));

  scene.update = (dt, t, cam) => {
    const rm = game.save.settings.reduceMotion;
    compose(floor.model, cam.pos[0], 0, cam.pos[2]);
    for (const b of birds) {
      const a = b.ph + t * b.sp;
      b.pos[0] = b.t.x + Math.cos(a) * b.rad;
      b.pos[1] = b.h + Math.sin(t * 0.8 + b.ph) * 0.4;
      b.pos[2] = b.t.z + Math.sin(a) * b.rad;
      const heading = b.sp > 0 ? Math.PI - a : -a;
      compose(b.d.model, b.pos[0], b.pos[1], b.pos[2], 0, heading, rm ? 0 : Math.sin(t * 9 + b.ph) * 0.35, 1.2);
    }
    digit.visible = digitAvailable();
    digit.update(t);
    capsule.update();
    items.update(t);
    const p = game.player;
    sand.update(t, p.toWorld([p.pos[0], p.pos[1] + 0.9, p.pos[2]]));
    faceBillboards(scene, cam);

    // Endlose Treppen: wer zu weit oben ist, steht wieder unten
    const f = p.feetWorld();
    if (f[1] > LOOP_AT && !game.uiBlocking()) {
      let best = null, bd = 3;
      for (const tr of trees) {
        if (tr.special) continue;
        const d = Math.hypot(f[0] - tr.x, f[2] - tr.z);
        if (d < bd) { bd = d; best = tr; }
      }
      if (best) {
        const a = Math.atan2(f[2] - best.z, f[0] - best.x);
        p.place([best.x + Math.cos(a) * 2.8, 0, best.z + Math.sin(a) * 2.8], p.yaw);
        game.eyeSmooth = null;
        game.post.params.flash = 0.6;
        game.sfx.chime();
        game.toastOnce('r3loop', game.dialogue.get('room3.endless'));
      }
    }
    wrapPlayer(p, WRAP);
  };

  scene.spawn = { pos: [0, 0, 8], yaw: 0 };
  return scene;
}
