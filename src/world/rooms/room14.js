// Zimmer 14 – Das Zimmer, das dich träumt (ab Traumtiefe 3).
// Eine weiße Ebene im Nebel. Dinge wachsen, wo du hinsiehst, und versinken, wo du nicht hinsiehst.
// Hinter dir geht jemand: du selbst, zwölf Sekunden früher. Weit hinten steht ein Bett.
import { Geo, BOX, cyl, sphere } from '../../core/geometry.js';
import { T, compose } from '../../core/math.js';
import { mulberry32 } from '../../core/rng.js';
import { Scene } from '../scene.js';
import { exitDoor, addItems, kitTextures, faceBillboards } from '../roomKit.js';
import { buildDreamerGeo } from '../dreamer.js';

const PALE = [0.86, 0.86, 0.9];

function propGeo(kind, rand) {
  const g = new Geo();
  if (kind === 0) { g.add(cyl(10, 0.35, 0.4, 4), null, PALE); g.add(BOX, T(0, 4, 0, 0, 0, 0, 1, 0.2, 1), PALE); }
  else if (kind === 1) { for (const s of [-1, 1]) g.add(BOX, T(s * 0.55, 1.1, 0, 0, 0, 0, 0.1, 2.2, 0.1), [0.5, 0.48, 0.5]); g.add(BOX, T(0, 2.22, 0, 0, 0, 0, 1.2, 0.1, 0.1), [0.5, 0.48, 0.5]); g.add(BOX, T(0, 1.1, 0, 0, 0, 0, 0.98, 2.1, 0.02), [0.95, 0.95, 1], 0.4); }
  else if (kind === 2) { g.add(cyl(6, 0.02, 0.02, 1.7), null, [0.4, 0.4, 0.42]); g.add(cyl(10, 0.12, 0.25, 0.3), T(0, 1.65, 0), [1, 0.92, 0.75], 1.4); }
  else if (kind === 3) { for (let i = 0; i < 5; i++) g.add(BOX, T(0, 0.2 + i * 0.4, -i * 0.4, 0, 0, 0, 1.2, 0.4, 0.4), PALE); }
  else if (kind === 4) { g.add(BOX, T(0, 1, 0, 0, 0, 0, 1.4, 2, 0.4), [0.6, 0.55, 0.55]); for (let i = 0; i < 4; i++) g.add(BOX, T(0, 0.3 + i * 0.5, 0.21, 0, 0, 0, 1.2, 0.04, 0.02), [0.35, 0.3, 0.3]); }
  else { g.add(BOX, T(0, 0.45, 0, 0, 0, 0, 0.5, 0.06, 0.5), [0.55, 0.4, 0.3]); g.add(BOX, T(0, 0.8, -0.22, 0, 0, 0, 0.5, 0.7, 0.06), [0.55, 0.4, 0.3]); for (const [x, z] of [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]]) g.add(BOX, T(x, 0.22, z, 0, 0, 0, 0.05, 0.45, 0.05), [0.45, 0.3, 0.2]); }
  void rand;
  return g;
}
const HALF = [[0.45, 4.2, 0.45], [0.65, 2.3, 0.1], [0.25, 1.9, 0.25], [0.6, 2.0, 1.0], [0.7, 2.0, 0.2], [0.3, 1.0, 0.3]];

export function buildRoom14(game) {
  const r = game.renderer;
  const scene = new Scene(r, 'room14');
  scene.roomNo = 14;
  scene.music = 'room13';
  scene.clarityScale = 0.5;
  scene.noWeather = true;
  const rand = mulberry32(1414);
  const g = new Geo(rand);
  const kit = kitTextures(scene);

  // Weiße Ebene
  g.add(BOX, T(0, -0.1, -20, 0, 0, 0, 160, 0.2, 160), [0.82, 0.82, 0.86]);
  scene.box(-80, -1, -100, 80, 0, 60);

  // Dinge, die nur da sind, wo du hinsiehst
  const meshes = [0, 1, 2, 3, 4, 5].map((k) => scene.mesh(propGeo(k, rand)));
  const props = [];
  for (let i = 0; i < 80; i++) {
    const a = rand() * Math.PI * 2, d = 6 + rand() * 42;
    const x = Math.cos(a) * d, z = -20 + Math.sin(a) * d;
    if (Math.hypot(x, z - 2) < 5 || Math.hypot(x, z + 40) < 5) continue;
    const kind = Math.floor(rand() * 6), yaw = rand() * 6;
    const h = HALF[kind];
    const col = scene.box(x - h[0], 0, z - h[2], x + h[0], h[1], z + h[2]);
    col.disabled = true;
    props.push({ x, z, yaw, kind, s: 0, d: scene.add(meshes[kind], {}), col });
  }

  // Weit hinten: ein Bett, und darin du
  const bed = new Geo();
  bed.add(BOX, T(0, 0.3, 0, 0, 0, 0, 2.0, 0.4, 2.8), [0.55, 0.42, 0.32]);
  bed.add(BOX, T(0, 0.55, 0, 0, 0, 0, 1.9, 0.15, 2.7), [0.97, 0.97, 0.99]);
  bed.add(BOX, T(0, 0.68, 0.35, 0, 0, 0, 1.95, 0.12, 1.9), [0.45, 0.55, 0.8]);
  bed.add(sphere(10, 8), T(0, 0.72, -1.0, 0, 0, 0, 0.35, 0.12, 0.25), [0.98, 0.98, 1]);
  bed.add(sphere(10, 8), T(0, 0.82, 0.2, 0, 0, 0, 0.35, 0.18, 0.8), [0.45, 0.55, 0.8]);
  bed.add(sphere(10, 8), T(0, 0.86, -0.85, 0, 0, 0, 0.16, 0.14, 0.17), [0.86, 0.72, 0.62]);
  scene.add(bed, { model: T(0, 0, -40) });
  scene.box(-1, 0, -41.4, 1, 0.8, -38.6);

  // Aufwachen: die Tür hinter dem Start
  exitDoor(scene, g, game, (x, y, z, rx, ry, rz, sx, sy, sz) => T(x, y, 4 + z, rx, ry, rz, sx, sy, sz));
  scene.add(g, {});

  // Tiefen-Stück: auf dem Kopfkissen
  const items = addItems(scene, game, 14, { r14_bett: [0.6, 1.25, -41] }, kit, rand);

  // Du selbst, zwölf Sekunden früher
  const ghost = scene.add(buildDreamerGeo(game.save.heldItem), { transparent: true, alpha: 0.32 });
  ghost.visible = false;
  const trail = [];
  let trailT = 0, metGhost = false;

  scene.env = () => ({
    fog: { color: [0.86, 0.86, 0.9], near: 6, far: 48 },
    light: { dir: [0.35, -0.85, 0.25], color: [0.7, 0.7, 0.76], skyAmb: [0.63, 0.63, 0.68], groundAmb: [0.55, 0.55, 0.57] },
    sky: { zenith: [0.9, 0.9, 0.94], horizon: [0.86, 0.86, 0.9], nadir: [0.8, 0.8, 0.84], sunDir: [0, 1, 0], sunCol: [0, 0, 0], stars: 0 },
    points: [{ pos: [0, 2.5, -40], color: [1.2, 1.05, 0.85], range: 9 }],
  });

  scene.onEnter = () => { game.toastOnce('r14enter', game.dialogue.get('room14.enter')); game.director.silence(1.4, () => game.director.stinger('awe')); };
  scene.update = (dt, t, cam) => {
    const pl = game.player, f = pl.feetWorld(), fw = pl.forwardWorld();
    const fl = Math.hypot(fw[0], fw[2]) || 1;
    for (const p of props) {
      const dx = p.x - f[0], dz = p.z - f[2], d = Math.hypot(dx, dz);
      const look = (dx * fw[0] + dz * fw[2]) / (d * fl);
      const want = look > 0.55 && d < 34 ? 1 : 0;
      p.s += (want - p.s) * Math.min(1, dt * (want ? 1.6 : 0.5));
      p.d.visible = p.s > 0.02;
      if (p.d.visible) compose(p.d.model, p.x, 0, p.z, 0, p.yaw, 0, 1, Math.max(0.001, p.s), 1);
      p.col.disabled = p.s < 0.75;
    }
    // Spur aufzeichnen, Geist zeigen
    trailT += dt;
    if (trailT > 0.1) { trailT = 0; trail.push([f[0], f[1], f[2], pl.yaw]); if (trail.length > 400) trail.shift(); }
    const g0 = trail.length > 120 ? trail[trail.length - 120] : null;
    ghost.visible = !!g0;
    if (g0) {
      compose(ghost.model, g0[0], g0[1], g0[2], 0, Math.PI - g0[3], 0);
      const gd = Math.hypot(g0[0] - f[0], g0[2] - f[2]);
      if (gd < 1.2 && !metGhost && Math.hypot(pl.vel[0], pl.vel[2]) < 0.3) { metGhost = true; game.director.stinger('dread'); game.hud.toast(game.dialogue.get('room14.ghost'), 4); }
    }
    if (Math.hypot(f[0], f[2] + 40) < 4) game.director.rausch(0.25, 4);
    items.update(t);
    faceBillboards(scene, cam);
  };
  scene.spawn = { pos: [0, 0, 2], yaw: 0 };
  return scene;
}
