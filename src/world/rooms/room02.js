// Zimmer 2 – Spiegelsee.
// Ein endloser, spiegelglatter See. Birken wachsen verkehrt herum aus dem Himmel.
// Regel: Dein Spiegelbild geht eigene Wege. Mit E tauschst du (Blick aufs Wasser).
// Zwei Druckplatten – eine oben, eine unten – müssen gleichzeitig besetzt sein. Dann öffnet sich
// unter dem Wasser ein Tor zum Garten, in dem die Ziffer 2 liegt. Danach: Schweben.
import { Geo, BOX, cyl, cone, sphere, torus, grid, disc } from '../../core/geometry.js';
import { T, compose, multiply, m4 } from '../../core/math.js';
import { mulberry32 } from '../../core/rng.js';
import { Player, movePlayer } from '../../core/physics.js';
import { Scene } from '../scene.js';
import { Resident } from '../../npc/residents.js';
import { buildDreamerGeo, bodyModel } from '../dreamer.js';
import { kitTextures, addItems, addSand, addDigit, exitDoorGeo, exitDoor, faceBillboards, wrapPlayer, scatter, addReturnSpot, digitText } from '../roomKit.js';
import { unlockAbility } from '../../systems/abilities.js';

const WRAP = 150;
const PLATE_A = [-7, -14], PLATE_B = [8, -12], PLATE_R = 1.1;
const GARDEN = [0, -30], GARDEN_R = 6;
const JETTY_X = -14;
const PAD_C = [-14, -11.5], PAD_R = 2.4, PAD_RISE = 0.48, PADS = 12;
const BOAT = [-26, 3.0, -16];
const ROT = T(0, 0, 0, 0, 0, Math.PI);
// Spiegelwelt: Weltkoordinate x, Höhe h unter dem Wasser, z
const mT = (x, h, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => multiply(new Float32Array(16), ROT, T(-x, h, z, rx, ry, rz, sx, sy, sz));
const M = (x, h, z) => [x, -h, z];

const BIRCH = [0.92, 0.9, 0.86], BARK = [0.16, 0.14, 0.14], LEAF = [0.78, 0.82, 0.42];
const SILVER = [0.72, 0.74, 0.86];

function buildAngler() {
  const g = new Geo();
  const coat = [0.28, 0.36, 0.3];
  g.add(BOX, T(-0.1, 0.4, 0, 0, 0, 0, 0.14, 0.8, 0.16), [0.2, 0.18, 0.16]);
  g.add(BOX, T(0.1, 0.4, 0, 0, 0, 0, 0.14, 0.8, 0.16), [0.2, 0.18, 0.16]);
  g.add(BOX, T(0, 1.1, 0, 0, 0, 0, 0.46, 0.62, 0.3), coat);
  g.add(sphere(8, 6), T(0, 1.6, 0, 0, 0, 0, 0.16, 0.18, 0.16), [0.84, 0.74, 0.66]);
  g.add(cyl(10, 0.3, 0.3, 0.03), T(0, 1.74, 0), [0.75, 0.65, 0.3]);
  g.add(cone(10, 0.14, 0.22), T(0, 1.76, 0), [0.75, 0.65, 0.3]);
  // Angel, die nach oben zeigt, die Schnur verschwindet im Himmel
  g.add(cyl(5, 0.012, 0.02, 3.2), T(0.25, 1.0, 0.15, -0.25, 0, -0.1), [0.35, 0.25, 0.15]);
  g.add(cyl(3, 0.003, 0.003, 30), T(0.55, 4.05, -0.6, 0, 0, 0), [0.9, 0.9, 0.95], 0.6);
  return g;
}

export function buildRoom02(game) {
  const r = game.renderer;
  const scene = new Scene(r, 'room2');
  scene.music = 'room2';
  scene.drainsClarity = true;
  const rand = mulberry32(202);
  const top = new Geo(rand);   // oben (wird gespiegelt mitgezeichnet)
  const und = new Geo(rand);   // nur in der Spiegelwelt
  const kit = kitTextures(scene);

  // Wasser
  const water = scene.add(new Geo().add(grid(340, 340, 4, 4), null, [0.55, 0.62, 0.86], 0.12), { transparent: true, alpha: 0.42 });
  scene.box(-1e4, -0.02, -1e4, 1e4, 0, 1e4);

  // ---------- Oben ----------
  const avoidTop = (x, z) => Math.hypot(x, z - 8) < 5 || Math.hypot(x - 18, z - 6) < 5 || Math.abs(x - JETTY_X) < 4 && z > -20 && z < 5 || Math.hypot(x - PLATE_A[0], z - PLATE_A[1]) < 3 || Math.hypot(x - BOAT[0], z - BOAT[2]) < 5;
  const birches = scatter(rand, 26, 0, -10, 6, 62, avoidTop);
  birches.push([12, 0, -20]);
  for (const [x, , z] of birches) {
    const bottom = x === 12 && z === -20 ? 3.4 : 3.8 + rand() * 3;
    const segs = 9;
    const h = (18 - bottom) / segs;
    for (let k = 0; k < segs; k++) {
      top.add(cyl(7, 0.16, 0.18, h * 0.92), T(x, bottom + k * h, z), BIRCH, 0, { jitter: 0.03 });
      top.add(cyl(7, 0.182, 0.182, h * 0.08), T(x, bottom + k * h + h * 0.92, z), BARK);
    }
    // Krone zeigt nach unten
    for (let i = 0; i < 6; i++) {
      const a = rand() * Math.PI * 2, d = 0.3 + rand() * 0.9;
      top.add(sphere(6, 4), T(x + Math.cos(a) * d, bottom + 0.3 + rand() * 1.4, z + Math.sin(a) * d, 0, 0, 0, 0.6 + rand() * 0.5), LEAF, 0.15, { jitter: 0.12 });
    }
  }
  // Steg, der nirgendwo hinführt
  for (let z = 3; z > -8; z -= 0.42) top.add(BOX, T(JETTY_X, 0.25, z, 0, 0, 0, 1.6, 0.06, 0.38), [0.42, 0.3, 0.2], 0, { jitter: 0.1 });
  for (let z = 2.5; z > -8; z -= 2.4) for (const s of [-0.7, 0.7]) top.add(cyl(6, 0.08, 0.08, 0.6), T(JETTY_X + s, -0.3, z), [0.3, 0.22, 0.15]);
  scene.box(JETTY_X - 0.8, 0, -8.1, JETTY_X + 0.8, 0.28, 3.2);
  // Seerosen-Wendel (Geheimweg)
  const pads = [];
  for (let k = 1; k <= PADS; k++) {
    const a = Math.PI / 2 + (k - 1) * 0.55;
    const x = PAD_C[0] + Math.cos(a) * PAD_R, z = PAD_C[1] + Math.sin(a) * PAD_R, y = 0.28 + k * PAD_RISE;
    top.add(cyl(10, 0.68, 0.62, 0.12), T(x, y - 0.12, z), [0.36, 0.6, 0.38], 0.08, { jitter: 0.06 });
    top.add(sphere(5, 3), T(x + 0.3, y + 0.05, z, 0, 0, 0, 0.12), [1, 0.75, 0.85], 0.8);
    scene.cyl(x, z, 0.68, y - 0.12, y);
    pads.push([x, y, z]);
  }
  // Ruderboot, kopfüber in der Luft
  {
    const [bx, by, bz] = BOAT;
    top.add(BOX, T(bx, by - 0.35, bz, 0, 0, 0, 4.0, 0.7, 1.5), [0.55, 0.28, 0.22]);
    top.add(BOX, T(bx, by - 0.02, bz, 0, 0, 0, 3.6, 0.04, 0.24), [0.3, 0.16, 0.12]);
    top.add(cone(8, 0.75, 1.0), T(bx + 2.3, by - 0.35, bz, 0, 0, -Math.PI / 2, 1, 1, 1), [0.55, 0.28, 0.22]);
    top.add(BOX, T(bx - 0.6, by - 0.9, bz + 0.6, 0.3, 0, 0, 0.08, 0.08, 1.8), [0.45, 0.32, 0.2]);
    scene.box(bx - 2.0, by - 0.7, bz - 0.75, bx + 2.0, by, bz + 0.75);
  }
  // Platte oben
  const plateGeo = new Geo().add(cyl(20, PLATE_R, PLATE_R, 0.06), null, [0.62, 0.64, 0.72]).add(torus(PLATE_R * 0.75, 0.03, 24, 4), T(0, 0.065, 0), [0.8, 0.85, 1], 1);
  const plateA = scene.add(plateGeo, { model: T(PLATE_A[0], 0, PLATE_A[1]), emiBoost: 0.3 });
  // Schwebende Spiegelsplitter
  const shards = [];
  for (let i = 0; i < 9; i++) {
    const a = rand() * Math.PI * 2, d = 4 + rand() * 9;
    shards.push({ x: 6 + Math.cos(a) * d * 0.5, y: 1.3 + rand() * 2.2, z: -4 + Math.sin(a) * d * 0.5, s: 0.3 + rand() * 0.5, p: rand() * 6 });
  }
  const shardMesh = scene.mesh(new Geo().add(BOX, T(0, 0, 0, 0, 0, 0, 1, 1.4, 0.02), SILVER, 0.5));
  const shardDraws = shards.map(() => scene.add(shardMesh, {}));
  exitDoor(scene, top, game, (x, y, z, rx, ry, rz, sx, sy, sz) => T(x, y, 11 + z, rx, ry, rz, sx, sy, sz));
  for (const sx of [-0.7, 0.7]) scene.cyl(sx, 11, 0.14, 0, 2.6);
  // Versiegeltes Glashaus (Geheimnis für Blinzler)
  const GH = [18, 6], GW = 5, GHT = 2.8;
  const glass = new Geo();
  for (const [dx, dz, sx2, sz2] of [[0, -GW / 2, GW, 0.08], [0, GW / 2, GW, 0.08], [-GW / 2, 0, 0.08, GW], [GW / 2, 0, 0.08, GW]]) {
    glass.add(BOX, T(GH[0] + dx, GHT / 2, GH[1] + dz, 0, 0, 0, sx2, GHT, sz2), [0.75, 0.88, 1], 0.15);
    scene.box(GH[0] + dx - sx2 / 2, 0, GH[1] + dz - sz2 / 2, GH[0] + dx + sx2 / 2, GHT, GH[1] + dz + sz2 / 2);
  }
  glass.add(BOX, T(GH[0], GHT + 0.04, GH[1], 0, 0, 0, GW, 0.08, GW), [0.75, 0.88, 1], 0.15);
  scene.box(GH[0] - GW / 2, GHT, GH[1] - GW / 2, GH[0] + GW / 2, GHT + 0.1, GH[1] + GW / 2);
  scene.add(glass, { transparent: true, alpha: 0.28 });
  for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) top.add(cyl(4, 0.05, 0.05, GHT + 0.1), T(GH[0] + dx * GW / 2, 0, GH[1] + dz * GW / 2), [0.85, 0.75, 0.45], 0.3);
  top.add(cyl(10, 0.35, 0.45, 0.8), T(GH[0], 0, GH[1]), [0.85, 0.86, 0.95]);

  // ---------- Spiegelwelt ----------
  // Platte unten
  const plateB = scene.add(plateGeo, { model: mT(PLATE_B[0], 0, PLATE_B[1]), emiBoost: 0.3 });
  // Garten mit Mauer und Tor
  const gateBars = [];
  const segs = 30;
  for (let i = 0; i < segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    const x = GARDEN[0] + Math.cos(a) * GARDEN_R, z = GARDEN[1] + Math.sin(a) * GARDEN_R;
    const gap = Math.abs(Math.atan2(Math.sin(a - Math.PI / 2), Math.cos(a - Math.PI / 2))) < 0.32;
    if (gap) continue;
    und.add(BOX, mT(x, 1.2, z, 0, a, 0, 0.5, 2.4, 1.35), SILVER, 0.08, { jitter: 0.05 });
    und.add(sphere(6, 4), mT(x, 2.5, z, 0, 0, 0, 0.18), [0.9, 0.92, 1], 1.2);
    const c = M(x, 0, z);
    scene.cyl(c[0], c[2], 0.75, -2.4, 0);
  }
  const barGeo = new Geo().add(cyl(6, 0.06, 0.06, 2.3), null, [0.85, 0.75, 0.45], 0.3);
  const barMesh = scene.mesh(barGeo);
  for (const off of [-2.0, -1.2, -0.4, 0.4, 1.2, 2.0]) {
    const x = GARDEN[0] + off, z = GARDEN[1] + GARDEN_R;
    const d = scene.add(barMesh, { model: mT(x, 0, z) });
    gateBars.push({ d, x, z });
  }
  const gateCols = [];
  for (const off of [-1.6, -0.55, 0.55, 1.6]) {
    scene.cyl(GARDEN[0] + off, GARDEN[1] + GARDEN_R, 0.62, -2.4, 0);
    gateCols.push(scene.colliders[scene.colliders.length - 1]);
  }
  // Sockel mit Ziffer
  und.add(cyl(10, 0.4, 0.5, 1.0), mT(GARDEN[0], 0, GARDEN[1]), [0.85, 0.86, 0.95], 0.1);
  { const c = M(GARDEN[0], 0, GARDEN[1]); scene.cyl(c[0], c[2], 0.5, -1.0, 0); }
  // Birken, die unten richtig herum wachsen
  const avoidUnd = (x, z) => Math.hypot(x - GARDEN[0], z - GARDEN[1]) < 9 || Math.hypot(x - PLATE_B[0], z - PLATE_B[1]) < 3 || Math.hypot(x, z - 9) < 4;
  const mBirches = scatter(rand, 12, 0, -10, 6, 40, avoidUnd);
  mBirches.push([14, 0, -9.5]);
  for (const [x, , z] of mBirches) {
    const h = 7 + rand() * 4;
    und.add(cyl(7, 0.15, 0.2, h), mT(x, 0, z), BIRCH, 0, { jitter: 0.03 });
    for (let k = 1; k < 6; k++) und.add(cyl(7, 0.19, 0.19, 0.12), mT(x, k * h / 6, z), BARK);
    for (let i = 0; i < 6; i++) {
      const a = rand() * Math.PI * 2, d = 0.4 + rand() * 0.9;
      und.add(sphere(6, 4), mT(x + Math.cos(a) * d, h - 1.2 + rand() * 1.6, z + Math.sin(a) * d, 0, 0, 0, 0.7 + rand() * 0.5), [0.95, 0.72, 0.5], 0.15, { jitter: 0.12 });
    }
    const c = M(x, 0, z);
    scene.cyl(c[0], c[2], 0.25, -h, 0);
  }
  exitDoorGeo(und, (x, y, z, rx, ry, rz, sx, sy, sz) => mT(x, y, 11 + z, rx, ry, rz, sx, sy, sz));
  for (const sx of [-0.7, 0.7]) { const c = M(sx, 0, 11); scene.cyl(c[0], c[2], 0.14, -2.6, 0); }

  // Hochladen; oben wird zusätzlich als Spiegelung gezeichnet
  const topMesh = scene.mesh(top);
  scene.add(topMesh, {});
  scene.add(topMesh, { model: T(0, 0, 0, 0, 0, 0, 1, -1, 1), mirror: true, sat: 0.8 });
  scene.add(und, {});

  // ---------- Körper ----------
  const mainPlayer = game.player;
  const real = mainPlayer;
  const mirror = new Player();
  mirror.place([0, 0, 8], 0, true);
  const bodyMesh = scene.mesh(buildDreamerGeo(game.save.heldItem));
  const realDraw = scene.add(bodyMesh, {});
  const mirrorDraw = scene.add(bodyMesh, {});
  scene.onDispose = () => { game.player = mainPlayer; };
  const wander = { target: null, t: 2 };
  let stare = 0, stareClock = 0, awayT = 0;
  const onPlate = (p, plate, flipped) => {
    if (p.flipped !== flipped) return false;
    const f = p.feetWorld();
    return Math.hypot(f[0] - plate[0], f[2] - plate[1]) < PLATE_R && Math.abs(f[1]) < 0.4;
  };

  // Angler
  const angler = new Resident(scene, buildAngler(), [JETTY_X, 0.28, -7.3], Math.PI);
  scene.cyl(JETTY_X, -7.3, 0.35, 0.28, 2.1);
  scene.interact({
    pos: [JETTY_X, 1.6, -7.3], r: 0.6, range: 2.8, label: 'E – ansprechen',
    enabled: () => !game.player.flipped,
    use: () => {
      if (game.giveGift('angler')) return;
      if (game.isFaded(2)) { game.talk([game.dialogue.get('faded.angler')], game.dialogue.get('angler.name')); return; }
      const q = game.save.quests.angler || 0;
      game.save.quests.angler = 1;
      game.talk(q ? game.dialogue.pickVariant('angler.repeat') : game.dialogue.get('angler.first'), game.dialogue.get('angler.name'));
    },
  });

  // Ziffer 2
  const digitPos = M(GARDEN[0], 1.65, GARDEN[1]);
  const digit = addDigit(scene, kit, 2, digitPos, ['#2d2a6e', '#ffffff'], 'cool', 0.25);
  const digitAvailable = () => !game.save.carrying && !game.save.clockDigits.includes(2);
  scene.interact({
    pos: digitPos, r: 0.6, range: 2.8, label: `E – Ziffer ${digitText(2)} nehmen`,
    enabled: () => digitAvailable() && game.player.flipped,
    use: () => {
      game.takeDigit(2, game.dialogue.get('room2.digitTake'));
      if (unlockAbility(game.save, 'float')) {
        game.persist();
        setTimeout(() => game.hud.toast(game.dialogue.get('ability.float'), 5), 4200);
      }
    },
  });

  addReturnSpot(scene, game, 2, digitPos, () => game.player.flipped);

  // Fundstücke
  const sideOk = (pos) => (pos[1] < -0.05) === game.player.flipped;
  const items = addItems(scene, game, 2, {
    r2_kiesel: [1.2, 0.5, 5],
    r2_scherbe: [6.5, 1.5, -4.5],
    r2_haken: [JETTY_X + 0.8, 0.9, -7.0],
    r2_flasche: [JETTY_X - 0.5, 0.7, -7.9],
    r2_rinde: [12, 0.7, -20],
    r2_seerose: [PLATE_A[0], 0.55, PLATE_A[1]],
    r2_handschuh: M(-4, 0.6, 2),
    r2_ruder: M(14.8, 0.6, -9),
    r2_foto: M(PLATE_B[0] + 1.6, 0.6, PLATE_B[1]),
    r2_stimmgabel: M(GARDEN[0] + 2.2, 0.8, GARDEN[1] - 1.5),
    r2_logbuch: [BOAT[0], BOAT[1] + 0.6, BOAT[2]],
    r2_glas: [18, 1.3, 6],
  }, kit, rand, sideOk);

  // Schlafsand
  const nightRand = game.nightRand();
  const spots = [
    ...scatter(nightRand, 18, 0, -8, 4, 40, avoidTop, (x, z) => [x, 0.9, z]),
    ...scatter(nightRand, 14, 0, -8, 4, 36, avoidUnd, (x, z) => M(x, 0.9, z)),
    ...pads.filter((_, i) => i % 3 === 2).map((p) => [p[0], p[1] + 0.8, p[2]]),
    [BOAT[0] - 1.2, BOAT[1] + 0.8, BOAT[2]],
  ];
  const sand = addSand(scene, game, spots, rand);

  // ---------- Licht ----------
  scene.env = () => ({
    fog: { color: [0.72, 0.7, 0.86], near: 18, far: 85 },
    light: { dir: [0.45, -0.55, 0.7], color: [0.58, 0.52, 0.6], skyAmb: [0.44, 0.44, 0.56], groundAmb: [0.44, 0.44, 0.56] },
    sky: {
      zenith: [0.34, 0.38, 0.64], horizon: [0.86, 0.76, 0.85], nadir: [0.34, 0.38, 0.64],
      sunDir: [0.6, 0.06, -0.8], sunCol: [1.0, 0.72, 0.74], stars: 0.55,
    },
    points: [],
  });

  // ---------- Tauschen ----------
  scene.idlePrompt = () => {
    const p = game.player;
    if (!p.onGround || p.pitch > -0.75) return null;
    return game.dialogue.get(p.flipped ? 'room2.swapHintMirror' : 'room2.swapHintReal');
  };
  scene.onEmptyUse = () => {
    if (!scene.idlePrompt()) return false;
    game.player = game.player === real ? mirror : real;
    game.eyeSmooth = null;
    game.sfx.swap();
    game.post.params.flash = 0.55;
    if (game.player === mirror) game.toastOnce('r2swap', game.dialogue.get('room2.swapToMirror'));
    return true;
  };

  scene.onEnter = () => game.toastOnce('r2enter', game.dialogue.get('room2.enter'));

  let gateOpen = false, gateAnim = 0, pressedA = false, pressedB = false;
  const tmp = m4();
  scene.update = (dt, t, cam) => {
    const rm = game.save.settings.reduceMotion;
    compose(water.model, cam.pos[0], 0, cam.pos[2]);

    // Körper zeichnen: der gesteuerte ist unsichtbar
    realDraw.visible = game.player !== real;
    mirrorDraw.visible = game.player !== mirror;
    // Regie: Einmal pro Besuch bleibt das Spiegelbild stehen und sieht zu dir hoch.
    // Schaust du weg, steht es danach direkt unter dir.
    if (game.player === real && !game.uiBlocking()) {
      stareClock += dt;
      const looking = real.pitch < -0.45;
      if (stare === 0 && stareClock > 25 && looking) { stare = 1; game.director.pushTension(0.3, 3); }
      if (stare === 1) {
        wander.t = 5; wander.target = null;
        const f = real.feetWorld(), m = mirror.feetWorld();
        mirror.yaw = Math.atan2(-(f[0] - m[0]), -(f[2] - m[2]));
        awayT = looking ? 0 : awayT + dt;
        if (awayT > 1.5) {
          stare = 2;
          if (game.save.settings.grusel !== 'sanft') mirror.place([f[0], 0, f[2]], -real.yaw, true);
        }
      } else if (stare === 2 && !looking) { wander.t = 5; } else if (stare === 2 && looking) {
        stare = 3;
        game.director.silence(0.8, () => game.director.stinger(game.save.settings.grusel === 'sanft' ? 'awe' : 'dread'));
        game.director.pushTension(0.5, 4);
        setTimeout(() => { wander.t = 0; }, 4000);
      }
    }
    bodyModel(realDraw.model, real);
    bodyModel(mirrorDraw.model, mirror);

    // Spiegelbild geht eigene Wege, außer es steht auf seiner Platte
    if (game.player !== mirror && !game.uiBlocking()) {
      const stay = onPlate(mirror, PLATE_B, true);
      let fx = 0, fz = 0;
      if (!stay) {
        wander.t -= dt;
        const f = mirror.feetWorld();
        if (!wander.target || wander.t <= 0) {
          const a = Math.random() * Math.PI * 2;
          wander.target = [f[0] + Math.cos(a) * 3, f[2] + Math.sin(a) * 3];
          wander.t = 4 + Math.random() * 4;
        }
        const dx = wander.target[0] - f[0], dz = wander.target[1] - f[2];
        if (Math.hypot(dx, dz) > 0.4 && wander.t < 3.2) {
          // gewünschte Blickrichtung in Welt → Gierwinkel im Schwerkraft-Raum (x gespiegelt)
          let dy = Math.atan2(-dx, -dz) - mirror.yaw;
          dy = Math.atan2(Math.sin(dy), Math.cos(dy));
          mirror.yaw += dy * Math.min(1, dt * 2);
          fz = 1;
        }
      } else if (!scene._stayToast) {
        scene._stayToast = true;
        game.toast(game.dialogue.get('room2.mirrorStays'));
      }
      movePlayer(mirror, { fx, fz, run: false, jump: false, speedMul: 0.3 }, dt, scene.getColliders(true));
    }
    if (game.player !== real) movePlayer(real, { fx: 0, fz: 0, run: false, jump: false }, dt, scene.getColliders(false));

    // Platten
    const a = onPlate(real, PLATE_A, false), b = onPlate(mirror, PLATE_B, true);
    if (a && !pressedA) { game.sfx.chime(); }
    if (b && !pressedB) { game.sfx.chime(); }
    pressedA = a; pressedB = b;
    plateA.emiBoost = a ? 2.5 : 0.3 + Math.sin(t * 2) * 0.15;
    plateB.emiBoost = b ? 2.5 : 0.3 + Math.sin(t * 2 + 1) * 0.15;
    if (a && b && !gateOpen) {
      gateOpen = true;
      for (const c of gateCols) c.disabled = true;
      game.sfx.gate();
      game.post.params.flash = 0.4;
      game.hud.toast(game.dialogue.get('room2.gate'), 4.5);
    }
    if (gateOpen) gateAnim = Math.min(1, gateAnim + dt * 0.6);
    for (const g2 of gateBars) {
      const s = Math.max(0.001, 1 - gateAnim);
      compose(g2.d.model, g2.x, 0, g2.z, 0, 0, Math.PI, 1, s, 1);
      g2.d.visible = s > 0.01;
    }

    // Splitter, Ziffer, Fundstücke, Sand
    shards.forEach((s, i) => compose(shardDraws[i].model, s.x, s.y + (rm ? 0 : Math.sin(t * 0.7 + s.p) * 0.15), s.z, 0, t * 0.3 + s.p, 0, s.s));
    angler.update(t, game.player.feetWorld(), rm, false);
    digit.visible = digitAvailable();
    digit.update(t);
    items.update(t);
    const p = game.player;
    sand.update(t, p.toWorld([p.pos[0], p.pos[1] + 0.9, p.pos[2]]));
    faceBillboards(scene, cam);
    wrapPlayer(p, WRAP);
    void tmp;
  };

  scene.spawn = { pos: [0, 0, 8], yaw: 0 };
  return scene;
}
