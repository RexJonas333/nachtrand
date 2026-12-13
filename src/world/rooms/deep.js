// Tiefschlaf (ab Traumtiefe 6): endlos neu zusammengesetzte Zimmer.
// Jede Ebene mischt einen Boden, eine Stimmung aus einem besuchten Zimmer, Bausteine aller Zimmer und zwei Traumgesetze.
// Irgendwo steht eine leuchtende Tür nach unten. Die tiefste erreichte Ebene ist die Bestenliste.
import { Geo, BOX, cyl, cone, sphere, torus } from '../../core/geometry.js';
import { T, compose } from '../../core/math.js';
import { mulberry32 } from '../../core/rng.js';
import { Scene } from '../scene.js';
import { exitDoor, exitDoorGeo, addItems, kitTextures, faceBillboards } from '../roomKit.js';
import { buildFindGeo } from '../findModels.js';

const STYLES = [
  { name: 'Salz', ground: [0.9, 0.88, 0.95], prop: [0.6, 0.45, 0.8] },
  { name: 'Weizen', ground: [0.85, 0.68, 0.3], prop: [0.5, 0.35, 0.2] },
  { name: 'Wasser', ground: [0.2, 0.35, 0.45], prop: [0.85, 0.85, 0.9] },
  { name: 'Stadt', ground: [0.3, 0.3, 0.34], prop: [0.6, 0.5, 0.45] },
  { name: 'Teppich', ground: [0.55, 0.12, 0.15], prop: [0.85, 0.7, 0.4] },
  { name: 'Kreide', ground: [0.15, 0.2, 0.18], prop: [0.92, 0.92, 0.9] },
];
const FIND_MODELS = ['saltTower', 'glassLily', 'lighthouseGlass', 'tinyHouse', 'gearHeart', 'wheatWhale', 'roadLoop', 'lockBook', 'moonShard', 'cloudBell', 'umbrella', 'hourglass'];

export function buildDeep(game) {
  const r = game.renderer;
  const S = game.save;
  const level = S.deepLevel || 1;
  const scene = new Scene(r, 'deep');
  scene.roomNo = 16;
  scene.music = ['room1', 'room3', 'room7', 'room10', 'room12'][level % 5];
  scene.clarityScale = 1 + Math.min(1.5, level * 0.05);   // tiefer heißt: weniger Zeit
  const rand = mulberry32((S.seed ^ (level * 2654435761)) >>> 0);
  const g = new Geo(rand);
  const kit = kitTextures(scene);
  const st = STYLES[Math.floor(rand() * STYLES.length)];
  const R = 34 + Math.min(30, level * 1.5);

  // Boden mit sanften Wellen (als Kacheln), Rand ins Nichts
  g.add(cyl(32, R, R, 0.4), T(0, -0.4, 0), st.ground, 0, { jitter: 0.06 });
  scene.cyl(0, 0, R, -2, 0);
  // Bausteine: Säulen, Treppen, Bögen, riesige Fundstücke
  const blocks = [];
  const n = 18 + Math.min(30, level * 2);
  for (let i = 0; i < n; i++) {
    const a = rand() * Math.PI * 2, d = 5 + rand() * (R - 8);
    const x = Math.cos(a) * d, z = Math.sin(a) * d;
    const k = Math.floor(rand() * 5);
    const h = 1.5 + rand() * 6;
    if (k === 0) { g.add(cyl(8, 0.5, 0.6, h), T(x, 0, z), st.prop); scene.cyl(x, z, 0.6, 0, h); }
    else if (k === 1) { for (let s = 0; s < 6; s++) { g.add(BOX, T(x, 0.25 + s * 0.5, z - s * 0.6, 0, a, 0, 1.4, 0.5, 0.6), st.prop); scene.box(x - 0.7, 0, z - s * 0.6 - 0.3, x + 0.7, 0.5 + s * 0.5, z - s * 0.6 + 0.3); } }
    else if (k === 2) { g.add(torus(2, 0.25, 16, 5, Math.PI), T(x, 0, z, -Math.PI / 2, a, 0), st.prop, 0.3); for (const s of [1, -1]) scene.cyl(x + s * 2 * Math.cos(a), z - s * 2 * Math.sin(a), 0.32, 0, 1.4); }
    else if (k === 3) { const fm = FIND_MODELS[Math.floor(rand() * FIND_MODELS.length)]; const s = 6 + rand() * 6; blocks.push({ x, z, s, m: scene.add(buildFindGeo(fm), {}), ph: rand() * 6 }); scene.cyl(x, z, 0.13 * s, 0, 2 + 0.25 * s); }
    else { g.add(BOX, T(x, h / 4, z, 0, a, 0, 2 + rand() * 3, h / 2, 2 + rand() * 3), st.prop); scene.box(x - 1, 0, z - 1, x + 1, h / 2, z + 1); }
  }
  // Die Tür nach unten: weit weg vom Start, mit Lichtsäule
  const da = rand() * Math.PI * 2, dd = R - 6;
  const door = [Math.cos(da) * dd, 0, Math.sin(da) * dd];
  exitDoorGeo(g, (x, y, z, rx, ry, rz, sx, sy, sz) => T(door[0] + x, y, door[2] + z, rx, ry, rz, sx, sy, sz), [0.15, 0.1, 0.25], [0.7, 0.6, 1]);
  scene.interact({ pos: [door[0], 1.3, door[2]], r: 0.9, range: 2.8, label: () => game.dialogue.fill(game.dialogue.get('deep.down'), { n: level + 1 }), use: () => game.deeper() });
  const beam = scene.add(new Geo().add(cyl(10, 0.6, 0.6, 60), null, [0.6, 0.5, 1], 2), { model: T(door[0], 0, door[2]), additive: true, unlit: true, alpha: 0.25 });
  void beam;
  // Aufwachen: hinter dem Start
  exitDoor(scene, g, game, (x, y, z, rx, ry, rz, sx, sy, sz) => T(x, y, 4 + z, rx, ry, rz, sx, sy, sz));
  scene.add(g, {});

  // Tiefen-Stücke der Tiefe 6 auf den Ebenen 5, 10 und 15
  const slots = {};
  if (level === 5) slots.deep5 = [door[0] * 0.5, 1.2, door[2] * 0.5];
  if (level === 10) slots.deep10 = [door[0] * 0.5, 1.2, door[2] * 0.5];
  if (level === 15) slots.deep15 = [door[0] * 0.5, 1.2, door[2] * 0.5];
  const items = addItems(scene, game, 16, slots, kit, rand);

  // Stimmung: aus einem besuchten Zimmer geliehen, dunkler mit der Tiefe
  const cache = S.envCache || {};
  const keys = Object.keys(cache);
  const borrowed = keys.length ? cache[keys[Math.floor(rand() * keys.length)]] : null;
  const dark = Math.max(0.35, 1 - level * 0.03);
  scene.env = () => {
    const b = borrowed || { fog: { color: [0.2, 0.2, 0.3], near: 15, far: 70 }, light: { dir: [0.3, -0.8, 0.2], color: [0.8, 0.8, 0.9], skyAmb: [0.4, 0.4, 0.5], groundAmb: [0.2, 0.2, 0.2] }, sky: { zenith: [0.1, 0.1, 0.2], horizon: [0.3, 0.3, 0.4], nadir: [0.05, 0.05, 0.1], sunDir: [0, 1, 0], sunCol: [0, 0, 0], stars: 0.5 } };
    const sc = (c) => c.map((v) => v * dark);
    return {
      fog: { ...b.fog, color: sc(b.fog.color), near: Math.min(b.fog.near, 25), far: Math.min(b.fog.far, 90) },
      light: { ...b.light, color: sc(b.light.color) },
      sky: { ...b.sky, zenith: sc(b.sky.zenith), horizon: sc(b.sky.horizon) },
      points: [{ pos: [door[0], 2, door[2]], color: [1.2, 1, 1.8], range: 10 }],
    };
  };
  scene.lawCount = 2;
  scene.onEnter = () => { game.hud.toast(game.dialogue.fill(game.dialogue.get('deep.enter'), { n: level, best: S.deepBest || level, style: st.name }), 4.5); };
  scene.update = (dt, t, cam) => {
    for (const b of blocks) compose(b.m.model, b.x, 2 + Math.sin(t * 0.4 + b.ph) * 0.4, b.z, 0, t * 0.1 + b.ph, 0, b.s);
    items.update(t);
    faceBillboards(scene, cam);
  };
  scene.spawn = { pos: [0, 0, 2], yaw: Math.atan2(door[0], -(door[2] - 2)) };
  return scene;
}
