// Zimmer 5 – Die atmende Stadt.
// Eine Altstadt bei Nacht. Die Häuser heben und senken sich wie beim Atmen.
// Regel: Q = blinzeln. Bei jedem Blinzeln ziehen die Straßen um (vier feste Pläne).
// Ziffer 5 liegt im Umzugskarton auf dem Dach des einzigen Hauses, das nicht atmet.
// Nur in einem der Pläne lehnt ein Treppenhaus daran. Der Laternenanzünder ist der Schatten aus Zimmer 1.
import { Geo, BOX, cyl, cone, sphere, grid, QUAD } from '../../core/geometry.js';
import { T, compose } from '../../core/math.js';
import { mulberry32 } from '../../core/rng.js';
import { drawSign } from '../../core/textures.js';
import { Scene } from '../scene.js';
import { kitTextures, addItems, addSand, addDigit, exitDoorGeo, exitDoor, faceBillboards, wrapPlayer, addReturnSpot, addThing, digitText } from '../roomKit.js';
import { buildSchattenmannGeo } from '../../npc/residents.js';
import { UmbrellaWoman } from '../../npc/umbrellaWoman.js';

const WRAP = 150, CELL = 7, CZ = -24, FOOT = 6.4;
const cellPos = (i, j) => [(i - 3) * CELL, CZ + (j - 3) * CELL];
// Vier Pläne (Zeile j=0 ist Norden). # Haus, . Straße, S Haus, das nicht atmet, T Treppenhaus
const PLANS = [
  ['##.S.##', '.#...#.', '..#.#..', '#..#..#', '.#...#.', '#.#.#.#', '.......'],
  ['#..S..#', '##.#.##', '...#...', '.#...#.', '...#...', '.##.##.', '.......'],
  ['.#.S#.#', '#..T..#', '.#...#.', '..#.#..', '#.....#', '.#.#.#.', '.......'],
  ['#.#S#.#', '.#.#.#.', '#.....#', '..#.#..', '#.#.#.#', '...#...', '.......'],
];
const SPECIAL_H = 7.0;
const T_STEP = 0.45, T_DEPTH = 0.5, T_N = 14, T_Z0 = -34.5;
const PALETTE = [[0.86, 0.78, 0.62], [0.78, 0.6, 0.38], [0.6, 0.68, 0.78], [0.82, 0.62, 0.6], [0.7, 0.72, 0.6]];
const ROOF = [[0.45, 0.18, 0.15], [0.3, 0.3, 0.36], [0.4, 0.26, 0.2]];

// Haus mit Fenstern; Ursprung in der Mitte der Grundfläche
function houseGeo(g, x, z, w, h, col, roof, rand, flat = false) {
  g.add(BOX, T(x, h / 2, z, 0, 0, 0, w, h, w), col, 0, { jitter: 0.04 });
  const floors = Math.floor((h - 1) / 2.2);
  for (let f = 0; f < floors; f++) {
    const y = 1.6 + f * 2.2;
    for (const side of [0, 1, 2, 3]) {
      for (const k of [-1, 1]) {
        if (f === 0 && side === 0 && k === 1) continue;
        const lit = rand() < 0.6;
        const off = k * w * 0.22;
        const m = side === 0 ? T(x + off, y, z + w / 2 + 0.02, 0, 0, 0, 0.7, 1.0, 0.05)
          : side === 1 ? T(x + off, y, z - w / 2 - 0.02, 0, 0, 0, 0.7, 1.0, 0.05)
            : side === 2 ? T(x + w / 2 + 0.02, y, z + off, 0, 0, 0, 0.05, 1.0, 0.7)
              : T(x - w / 2 - 0.02, y, z + off, 0, 0, 0, 0.05, 1.0, 0.7);
        g.add(BOX, m, lit ? [1, 0.78, 0.45] : [0.12, 0.12, 0.18], lit ? 1.5 : 0);
      }
    }
  }
  g.add(BOX, T(x + w * 0.22, 1.0, z + w / 2 + 0.03, 0, 0, 0, 0.9, 2.0, 0.06), [0.3, 0.18, 0.12]);
  if (flat) g.add(BOX, T(x, h + 0.08, z, 0, 0, 0, w + 0.2, 0.16, w + 0.2), [0.35, 0.32, 0.3]);
  else g.add(cone(4, w * 0.74, 2.4), T(x, h, z, 0, Math.PI / 4, 0), roof, 0, { jitter: 0.05 });
}

export function buildRoom05(game) {
  const r = game.renderer;
  const scene = new Scene(r, 'room5');
  scene.music = 'room5';
  scene.drainsClarity = true;
  const rand = mulberry32(505);
  const g = new Geo(rand);
  const kit = kitTextures(scene);

  const ground = scene.add(new Geo().add(grid(340, 340, 4, 4), null, [0.36, 0.34, 0.38]), { pattern: 1 });
  scene.box(-1e4, -1, -1e4, 1e4, 0, 1e4);

  // Stadtmauer aus hohen Häusern, Tor im Süden
  const wallCells = [];
  for (let i = -1; i <= 7; i++) wallCells.push([i, -1]);
  for (let j = 0; j <= 7; j++) { wallCells.push([-1, j]); wallCells.push([7, j]); }
  for (let i = 0; i <= 6; i++) if (i !== 3) wallCells.push([i, 7]);
  const wallH = new Map();
  for (const [i, j] of wallCells) {
    const [x, z] = cellPos(i, j);
    const h = 9 + rand() * 3;
    wallH.set(`${i},${j}`, h);
    houseGeo(g, x, z, FOOT + 0.5, h, PALETTE[Math.floor(rand() * PALETTE.length)], ROOF[Math.floor(rand() * 3)], rand);
    scene.box(x - 3.45, 0, z - 3.45, x + 3.45, h, z + 3.45);
  }
  // Torbogen
  { const [x, z] = cellPos(3, 7); g.add(BOX, T(x, 5.2, z, 0, 0, 0, 7, 1.2, 1.2), [0.55, 0.5, 0.45]); }
  exitDoor(scene, g, game, (x, y, z, rx, ry, rz, sx, sy, sz) => T(x, y, 12 + z, rx, ry, rz, sx, sy, sz));
  for (const sx of [-0.7, 0.7]) scene.cyl(sx, 12, 0.14, 0, 2.6);
  const sign = scene.tex(drawSign([game.dialogue.get('room5.sign')], { w: 512, h: 110, bg: '#1d1a2a', border: '#b8a070', sizes: [34], color: '#ecd9a6' }));
  scene.add(new Geo().add(QUAD, T(2.6, 2.4, 7.5, 0, 0, 0, 1.8, 0.39, 1), [1, 1, 1]), { tex: sign, unlit: true });
  g.add(BOX, T(2.6, 1.1, 7.45, 0, 0, 0, 0.08, 2.2, 0.08), [0.2, 0.18, 0.2]);

  // Das Haus, das nicht atmet
  const [sxp, szp] = cellPos(3, 0);
  houseGeo(g, sxp, szp, FOOT, SPECIAL_H, [0.74, 0.74, 0.76], ROOF[1], rand, true);
  scene.box(sxp - FOOT / 2, 0, szp - FOOT / 2, sxp + FOOT / 2, SPECIAL_H, szp + FOOT / 2);
  // Umzugskarton auf dem Dach
  g.add(BOX, T(sxp, SPECIAL_H + 0.4, szp - 0.6, 0, 0.3, 0, 0.9, 0.8, 0.7), [0.72, 0.56, 0.36]);
  g.add(BOX, T(sxp, SPECIAL_H + 0.81, szp - 0.6, 0, 0.3, 0, 0.92, 0.02, 0.12), [0.85, 0.8, 0.65]);
  scene.box(sxp - 0.55, SPECIAL_H, szp - 1.05, sxp + 0.55, SPECIAL_H + 0.8, szp - 0.15);

  // Trockener Brunnen und Laternen
  { const [x, z] = cellPos(0, 6); g.add(cyl(14, 1.4, 1.5, 0.7), T(x, 0, z), [0.55, 0.52, 0.5]); g.add(cyl(8, 0.2, 0.25, 1.6), T(x, 0, z), [0.55, 0.52, 0.5]); scene.cyl(x, z, 1.5, 0, 0.7); }
  const lamps = [];
  const headMesh = scene.mesh(new Geo().add(BOX, T(0, 0, 0, 0, Math.PI / 4, 0, 0.35, 0.45, 0.35), [1, 0.8, 0.45], 1));
  for (let k = 0; k < 7; k++) {
    const x = -21 + k * 7, z = 0.0;
    g.add(cyl(6, 0.06, 0.08, 3.1), T(x, 0, z), [0.15, 0.14, 0.17]);
    scene.cyl(x, z, 0.12, 0, 3.2);
    lamps.push({ x, z, lit: k === 0, d: scene.add(headMesh, { model: T(x, 3.3, z), emiBoost: 0 }) });
  }

  // Treppenhaus (nur in Plan 3)
  const tGeo = new Geo(rand);
  const tCols = [];
  for (let k = 1; k <= T_N; k++) {
    const top = k * T_STEP, z0 = T_Z0 - k * T_DEPTH, z1 = T_Z0 - (k - 1) * T_DEPTH;
    tGeo.add(BOX, T(0, top / 2, (z0 + z1) / 2, 0, 0, 0, FOOT, top, T_DEPTH), [0.72, 0.6, 0.5], 0, { jitter: 0.05 });
    tGeo.add(BOX, T(0, top + 0.02, (z0 + z1) / 2, 0, 0, 0, FOOT * 0.6, 0.04, T_DEPTH * 0.9), [0.5, 0.15, 0.18]);
    scene.box(-FOOT / 2, 0, z0, FOOT / 2, top, z1);
    tCols.push(scene.colliders[scene.colliders.length - 1]);
  }
  for (let k = 2; k <= T_N; k += 4) tGeo.add(BOX, T(-FOOT / 2 - 0.02, k * T_STEP - 0.4, T_Z0 - k * T_DEPTH + 0.25, 0, 0, 0, 0.05, 0.6, 0.5), [1, 0.78, 0.45], 1.5);
  const stairs = scene.add(tGeo, {});

  // Atmende Häuser: ein Pool, der bei jedem Blinzeln neu verteilt wird
  const variants = [5.2, 6.8, 8.6].map((h) => {
    const vg = new Geo(rand);
    houseGeo(vg, 0, 0, FOOT, h, [1, 1, 1], ROOF[Math.floor(rand() * 3)], rand);
    return { h, mesh: scene.mesh(vg) };
  });
  const maxHouses = Math.max(...PLANS.map((p) => p.join('').split('#').length - 1));
  const pool = [];
  for (let k = 0; k < maxHouses; k++) {
    const v = variants[k % 3];
    const col = { type: 'box', min: [0, 0, 0], max: [0, 0, 0], disabled: true };
    scene.colliders.push(col);
    pool.push({ v, d: scene.add(v.mesh, { visible: false }), col, ph: rand() * 6, x: 0, z: 0 });
  }
  scene.add(g, {});

  let plan = 0;
  const overlaps = (x, z, half) => {
    const f = game.player.feetWorld();
    const m = half + 0.4;
    return f[0] > x - m && f[0] < x + m && f[2] > z - m && f[2] < z + m;
  };
  const arrange = (pi) => {
    plan = pi;
    const rows = PLANS[pi];
    const cells = [];
    for (let j = 0; j < 7; j++) for (let i = 0; i < 7; i++) if (rows[j][i] === '#') cells.push(cellPos(i, j));
    const prand = mulberry32(900 + pi);
    let k = 0;
    for (const [x, z] of cells) {
      if (overlaps(x, z, FOOT / 2)) continue; // die Stadt weicht dir aus
      const p = pool[k++];
      p.x = x; p.z = z;
      p.d.visible = true;
      p.d.tint = PALETTE[Math.floor(prand() * PALETTE.length)];
      p.col.disabled = false;
      p.col.min = [x - FOOT / 2, 0, z - FOOT / 2];
      p.col.max = [x + FOOT / 2, p.v.h, z + FOOT / 2];
    }
    for (; k < pool.length; k++) { pool[k].d.visible = false; pool[k].col.disabled = true; }
    const hasT = rows[1][3] === 'T' && !overlaps(0, T_Z0 - 3.5, 3.5);
    stairs.visible = hasT;
    for (const c of tCols) c.disabled = !hasT;
  };
  arrange(0);

  // Laternenanzünder: der Schatten des Mannes aus Zimmer 1
  const shadowGeo = buildSchattenmannGeo();
  for (let i = 0; i < shadowGeo.c.length; i += 4) { shadowGeo.c[i] = 0.02; shadowGeo.c[i + 1] = 0.02; shadowGeo.c[i + 2] = 0.03; shadowGeo.c[i + 3] = 0; }
  shadowGeo.add(cyl(4, 0.012, 0.012, 1.6), T(0.3, 0.5, 0.05, 0, 0, 0.12), [0.02, 0.02, 0.03]);
  shadowGeo.add(sphere(5, 3), T(0.5, 2.1, 0.05, 0, 0, 0, 0.05), [1, 0.7, 0.35], 4);
  const shadow = { d: scene.add(shadowGeo, { unlit: true }), x: -21, dir: 1, pause: 0, pos: [-21, 1.4, -1.3] };
  scene.interact({
    pos: shadow.pos, r: 0.9, range: 3.2, label: 'E – ansprechen',
    use: () => {
      const s = game.save, book = game.dialogue;
      const q = s.quests.schatten || 0;
      if (game.giveGift('laterne')) return;
      if (game.isFaded(5)) { game.talk([book.get('faded.schatten')], book.get('schatten.name')); return; }
      if (q >= 1 && q < 3) {
        s.quests.schatten = 3;
        game.talk(book.get('schatten.met'), book.get('schatten.name'));
        setTimeout(() => game.collectItem('r5_streichholz'), 400);
      } else if (q === 0) game.talk(book.get('schatten.stranger'), book.get('schatten.name'));
      else game.talk(book.pickVariant('schatten.repeat'), book.get('schatten.name'));
    },
  });

  // Regie: Der Wartende. Nach jedem Blinzeln steht er etwas näher. Er tut nie etwas.
  const watcherGeo = buildSchattenmannGeo();
  for (let i = 0; i < watcherGeo.c.length; i += 4) { watcherGeo.c[i] = 0.015; watcherGeo.c[i + 1] = 0.015; watcherGeo.c[i + 2] = 0.02; watcherGeo.c[i + 3] = 0; }
  const watcher = { d: scene.add(watcherGeo, { unlit: true }), step: 0, blinks: 0, rest: 0, pos: [0, 0, 0], yaw: 0 };
  watcher.d.visible = false;
  const WATCH_MIN = { sanft: 14, normal: 6, voll: 3.5 };
  function placeWatcher() {
    const pl = game.player, f = pl.feetWorld(), fw = pl.forwardWorld();
    const base = Math.atan2(fw[0], fw[2]);
    const minD = WATCH_MIN[game.save.settings.grusel] ?? 6;
    const d = Math.max(minD, 30 - watcher.step * 6);
    const cols = scene.getColliders(false);
    for (const off of [0.35, -0.35, 0.6, -0.6, 0.15, -0.15]) {
      const a = base + off, x = f[0] + Math.sin(a) * d, z = f[2] + Math.cos(a) * d;
      const blocked = cols.some((c) => c.type === 'box' ? x > c.min[0] - 0.4 && x < c.max[0] + 0.4 && z > c.min[2] - 0.4 && z < c.max[2] + 0.4 && c.max[1] > 0.3 && c.min[1] < 2
        : Math.hypot(x - c.x, z - c.z) < c.r + 0.4 && c.y1 > 0.3);
      if (blocked) continue;
      watcher.pos = [x, 0, z];
      watcher.yaw = Math.atan2(f[0] - x, f[2] - z);
      return true;
    }
    return false;
  }
  function watcherBlink() {
    watcher.blinks++;
    if (watcher.rest > 0) { watcher.rest--; watcher.d.visible = false; return; }
    if (watcher.blinks < 3 || (game.save.gifts && game.save.gifts.g5)) return;                      // erst die Regel lernen lassen
    const minD = WATCH_MIN[game.save.settings.grusel] ?? 6;
    if (watcher.d.visible && Math.max(minD, 30 - watcher.step * 6) <= minD) {
      // Er war ganz nah. Jetzt ist er fort, und die Laterne neben dir geht aus.
      watcher.d.visible = false; watcher.step = 0; watcher.rest = 4;
      const c = game.cam.pos;
      let near = null, nd = 1e9;
      for (const l of lamps) { const dd = Math.hypot(l.x - c[0], l.z - c[2]); if (l.lit && dd < nd) { nd = dd; near = l; } }
      if (near && nd < 25) near.lit = false;
      game.sfx.breath();
      game.director.pushTension(0.7, 4);
      return;
    }
    if (placeWatcher()) {
      watcher.d.visible = true;
      watcher.step++;
      game.director.pushTension(0.25 + watcher.step * 0.1, 3);
      if (watcher.step === 1) game.director.stinger('dread');
    }
  }

  // Ziffer 5
  const digitPos = [sxp, SPECIAL_H + 1.6, szp - 0.6];
  const digit = addDigit(scene, kit, 5, digitPos, ['#4a3a10', '#fff2c0'], 'warm', 0.3);
  const digitAvailable = () => !game.save.carrying && !game.save.clockDigits.includes(5);
  scene.interact({
    pos: digitPos, r: 0.6, range: 2.8, label: `E – Ziffer ${digitText(5)} nehmen`, enabled: digitAvailable,
    use: () => game.takeDigit(5, game.dialogue.get('room5.digitTake'), 'blink'),
  });

  addReturnSpot(scene, game, 5, digitPos);
  addThing(scene, game, [lamps[3].x, 3.3, lamps[3].z], 'laterne5');

  // Fundstücke
  const items = addItems(scene, game, 5, {
    r5_pfeil: [0.8, 0.5, 2.5],
    r5_liste: [...(() => { const [x, z] = cellPos(1, 0); return [x, 0.6, z]; })()],
    r5_klingel: [-19.4, 0.8, -2.0],
    r5_funke: [21, 0.5, -0.9],
    r5_postkarte: [0, 0.5, -17],
    r5_muetze: [1.5, 0.5, -33.2],
    r5_fenster: [-1.5, 4.3, -38],
    r5_stadtplan: [0, 0.6, -24],
    r5_karton: [sxp - 1.6, SPECIAL_H + 0.6, szp + 0.5],
  }, kit, rand);

  // Schlafsand in den Straßen (manche stecken in Häusern, je nach Plan)
  const nightRand = game.nightRand();
  const spots = [];
  for (let k = 0; k < 30; k++) {
    const i = Math.floor(nightRand() * 7), j = Math.floor(nightRand() * 7);
    const [x, z] = cellPos(i, j);
    spots.push([x + (nightRand() - 0.5) * 4, 0.9, z + (nightRand() - 0.5) * 4]);
  }
  for (let k = 3; k <= T_N; k += 5) spots.push([1.5, k * T_STEP + 0.8, T_Z0 - k * T_DEPTH + 0.25]);
  const sand = addSand(scene, game, spots, rand);

  // Regenschirmfrau auf einem Dach der Stadtmauer
  const [ux, uz] = cellPos(6, -1);
  const umbrella = new UmbrellaWoman(scene, game, [ux, wallH.get('6,-1') + 2.4, uz], { key: 'umb5', near: 6, yaw: 0.3 });

  scene.shadow = { range: 24 };
  scene.env = () => {
    const cam = game.cam.pos;
    const pts = lamps.filter((l) => l.lit)
      .sort((a, b) => Math.hypot(a.x - cam[0], a.z - cam[2]) - Math.hypot(b.x - cam[0], b.z - cam[2]))
      .slice(0, 3).map((l) => ({ pos: [l.x, 3.2, l.z], color: [1.2, 0.85, 0.5], range: 12 }));
    pts.push({ pos: [sxp, SPECIAL_H + 1.4, szp], color: [1.0, 0.8, 0.5], range: 7 });
    return {
      fog: { color: [0.11, 0.12, 0.22], near: 18, far: 72 },
      light: { dir: [-0.35, -0.5, 0.79], color: [0.36, 0.4, 0.58], skyAmb: [0.2, 0.2, 0.32], groundAmb: [0.1, 0.1, 0.14] },
      sky: {
        zenith: [0.03, 0.04, 0.13], horizon: [0.2, 0.2, 0.38], nadir: [0.03, 0.03, 0.06],
        sunDir: [0.3, 0.42, -0.86], sunCol: [1.0, 0.95, 0.8], stars: 1.0,
      },
      points: pts,
    };
  };

  scene.onEnter = () => game.toastOnce('r5enter', game.dialogue.get('room5.enter'));

  // Blinzeln ist hier die Regel des Zimmers
  let cooldown = 0;
  scene.onBlink = () => {
    if (cooldown > 0) return true;
    cooldown = 0.9;
    game.blinkFx();
    game.sfx.breath();
    arrange((plan + 1) % PLANS.length);
    umbrella.vanish();
    if (!game.isFaded(5)) watcherBlink();
    game.toastOnce('r5blink', game.dialogue.get('room5.blink'));
    return true;
  };

  scene.update = (dt, t, cam) => {
    const rm = game.save.settings.reduceMotion;
    cooldown = Math.max(0, cooldown - dt);
    compose(ground.model, cam.pos[0], 0, cam.pos[2]);
    for (const p of pool) {
      if (!p.d.visible) continue;
      const b = rm ? 0 : Math.sin(t * 0.8 + p.ph);
      compose(p.d.model, p.x, 0, p.z, 0, 0, 0, 1, 1 + 0.035 * b, 1);
      p.d.emiBoost = 0.75 + 0.35 * b;
    }
    // Laternenanzünder
    if (shadow.pause > 0) shadow.pause -= dt;
    else {
      shadow.x += shadow.dir * dt * 1.1;
      if (shadow.x > 21) { shadow.x = 21; shadow.dir = -1; shadow.pause = 3; }
      if (shadow.x < -21) { shadow.x = -21; shadow.dir = 1; shadow.pause = 3; }
    }
    shadow.pos[0] = shadow.x;
    if (watcher.d.visible) compose(watcher.d.model, watcher.pos[0], 0, watcher.pos[2], 0, watcher.yaw, 0);
    compose(shadow.d.model, shadow.x, 0, -1.3, 0, shadow.dir > 0 ? Math.PI / 2 : -Math.PI / 2, 0, 0.06, 1, 1);
    for (const l of lamps) {
      if (!l.lit && !game.isFaded(5) && Math.abs(l.x - shadow.x) < 0.8) { l.lit = true; if (Math.hypot(l.x - cam.pos[0], l.z - cam.pos[2]) < 20) game.sfx.tone(880, 0.6, 0.02, 'sine', 0.6); }
      l.d.emiBoost = l.lit ? 2.4 + (rm ? 0 : Math.sin(t * 7 + l.x) * 0.15) : 0;
    }
    digit.visible = digitAvailable();
    digit.update(t);
    items.update(t);
    const pl = game.player;
    sand.update(t, pl.toWorld([pl.pos[0], pl.pos[1] + 0.9, pl.pos[2]]));
    umbrella.update(dt, t, cam);
    faceBillboards(scene, cam);
    wrapPlayer(pl, WRAP);
  };

  scene.spawn = { pos: [0, 0, 9], yaw: 0 };
  return scene;
}
