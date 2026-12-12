// Zimmer 4 – Wohnzimmermeer.
// Ein Ozean aus wogenden Teppichen. Sofas, Sessel und Kommoden treiben darauf, Stehlampen sind Leuchttürme.
// Regel: Man surft auf Sesseln von Insel zu Insel. Wer ins Teppichmeer fällt, landet weich wieder an Land.
// Jede volle Minute ist Ebbe: Der Teppich zieht sich zurück, der Parkettgrund wird begehbar.
// Ziffer 4 liegt in der Schublade einer treibenden Kommode, die sich nur trocken öffnen lässt.
import { Geo, BOX, cyl, cone, sphere, grid, disc, QUAD } from '../../core/geometry.js';
import { T, compose } from '../../core/math.js';
import { mulberry32 } from '../../core/rng.js';
import { drawSign } from '../../core/textures.js';
import { Scene } from '../scene.js';
import { kitTextures, addItems, addSand, addDigit, exitDoorGeo, exitDoor, faceBillboards, wrapPlayer, addReturnSpot, addThing, digitText } from '../roomKit.js';
import { UmbrellaWoman } from '../../npc/umbrellaWoman.js';

const WRAP = 150;
const FLOOR_Y = -2.0, EBB_Y = -2.3;
const CYCLE = 60, EBB_START = 47, EBB_IN = 2, EBB_HOLD = 9, EBB_OUT = 2;
const WAVE = 0.45;
const ISLANDS = {
  S: { c: [0, 6], r: 5 },
  A: { c: [-8, -14], r: 3 },
  B: { c: [10, -28], r: 3 },
  W: { c: [-20, -30], r: 3 },
};
const ROUTES = [
  { a: [-2.2, 0.4], b: [-6.5, -10.3] },
  { a: [-4.9, -16.4], b: [6.9, -25.6] },
  { a: [-10.4, -17.2], b: [-17.6, -26.8] },
];
const COMMODE = [14.5, -32.5];
const VELVET = [[0.5, 0.12, 0.28], [0.2, 0.34, 0.42], [0.62, 0.42, 0.14]];
const WOOD = [0.4, 0.25, 0.14], WOOD_D = [0.25, 0.15, 0.09];

const waveAt = (x, z, t, amp) => Math.sin(t * 0.7 + x * 0.35 + z * 0.21) * amp;

function armchairGeo(col) {
  const g = new Geo();
  g.add(BOX, T(0, 0.22, 0, 0, 0, 0, 1.1, 0.44, 1.05), col, 0, { jitter: 0.05 });
  g.add(BOX, T(0, 0.75, -0.45, 0, 0, 0, 1.1, 0.7, 0.2), col, 0, { jitter: 0.05 });
  g.add(BOX, T(-0.52, 0.55, 0, 0, 0, 0, 0.16, 0.35, 1.0), col.map((v) => v * 0.8));
  g.add(BOX, T(0.52, 0.55, 0, 0, 0, 0, 0.16, 0.35, 1.0), col.map((v) => v * 0.8));
  return g;
}

export function buildRoom04(game) {
  const r = game.renderer;
  const scene = new Scene(r, 'room4');
  scene.music = 'room4';
  scene.drainsClarity = true;
  const rand = mulberry32(404);
  const g = new Geo(rand);
  const kit = kitTextures(scene);

  // Teppichmeer (folgt dem Spieler in 2-m-Schritten, Wellen im Shader) und Parkettgrund
  const sea = scene.add(new Geo().add(grid(200, 200, 100, 100), null, [1, 1, 1]), { pattern: 3, wobble: WAVE });
  const floor = scene.add(new Geo().add(grid(340, 340, 4, 4), null, [0.5, 0.32, 0.18]), { pattern: 1 });
  scene.box(-1e4, FLOOR_Y - 1, -1e4, 1e4, FLOOR_Y, 1e4);

  // Inseln auf Stelzen
  const islandCols = [];
  const island = (key, color) => {
    const { c, r: R } = ISLANDS[key];
    g.add(cyl(24, R, R, 0.3), T(c[0], 0.3, c[1]), color, 0, { jitter: 0.03 });
    g.add(cyl(24, R * 0.92, R * 0.92, 0.02), T(c[0], 0.6, c[1]), [0.55, 0.15, 0.18]);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      g.add(cyl(6, 0.12, 0.12, 2.4), T(c[0] + Math.cos(a) * R * 0.7, FLOOR_Y, c[1] + Math.sin(a) * R * 0.7), WOOD_D);
    }
    scene.cyl(c[0], c[1], R, 0.3, 0.6);
    islandCols.push(scene.colliders[scene.colliders.length - 1]);
  };
  island('S', [0.55, 0.36, 0.2]);
  island('A', [0.5, 0.33, 0.2]);
  island('B', [0.52, 0.35, 0.21]);
  island('W', [0.48, 0.3, 0.18]);

  // Start-Insel: Couchtisch, Sessel, Wand ohne Wohnung, Gezeitentafel, Ausgang
  g.add(BOX, T(1.5, 0.82, 5, 0, 0, 0, 1.2, 0.06, 0.7), WOOD);
  for (const [dx, dz] of [[-0.5, -0.28], [0.5, -0.28], [-0.5, 0.28], [0.5, 0.28]]) g.add(BOX, T(1.5 + dx, 0.71, 5 + dz, 0, 0, 0, 0.06, 0.22, 0.06), WOOD_D);
  scene.box(0.9, 0.6, 4.65, 2.1, 0.85, 5.35);
  {
    const ac = armchairGeo(VELVET[0]);
    for (let i = 0; i < ac.p.length; i += 3) { const x = ac.p[i], z = ac.p[i + 2]; ac.p[i] = x * Math.cos(-0.6) + z * Math.sin(-0.6) - 2.4; ac.p[i + 1] += 0.6; ac.p[i + 2] = -x * Math.sin(-0.6) + z * Math.cos(-0.6) + 4.2; }
    g.p.push(...ac.p); g.n.push(...ac.n); g.c.push(...ac.c); g.u.push(...ac.u);
    scene.box(-3.0, 0.6, 3.6, -1.8, 1.05, 4.8);
  }
  // Wandstück mit Fenster und Kalender
  g.add(BOX, T(-3.6, 2.0, 7.5, 0, 0.5, 0, 3.2, 2.8, 0.18), [0.78, 0.7, 0.55]);
  g.add(BOX, T(-3.48, 2.3, 7.29, 0, 0.5, 0, 1.0, 1.0, 0.04), [0.4, 0.55, 0.85], 0.8);
  g.add(BOX, T(-2.85, 1.7, 6.9, 0, 0.5, 0, 0.35, 0.45, 0.03), [0.95, 0.93, 0.88]);
  scene.box(-5.0, 0.6, 6.9, -2.2, 3.4, 8.1);
  // Gezeitentafel
  const tide = scene.tex(drawSign(game.dialogue.get('room4.sign').split(' · '), { w: 512, h: 256, bg: '#2a2016', border: '#c9a25a', sizes: [34, 26], color: '#efd59a' }));
  g.add(BOX, T(3.2, 1.2, 8.2, 0, -0.5, 0, 0.08, 1.2, 0.08), WOOD_D);
  scene.add(new Geo().add(QUAD, T(3.2, 2.1, 8.15, 0, -0.5 + Math.PI, 0, 1.5, 0.75, 1), [1, 1, 1]), { tex: tide, unlit: true });
  exitDoor(scene, g, game, (x, y, z, rx, ry, rz, sx, sy, sz) => T(x, 0.6 + y, 10 + z, rx, ry, rz, sx, sy, sz));
  for (const sx of [-0.7, 0.7]) scene.cyl(sx, 10, 0.14, 0.6, 3.2);

  // Insel A: großes Sofa
  {
    const [cx, cz] = ISLANDS.A.c;
    g.add(BOX, T(cx, 0.85, cz - 0.6, 0, 0, 0, 3.0, 0.5, 1.1), VELVET[1], 0, { jitter: 0.04 });
    g.add(BOX, T(cx, 1.35, cz - 1.1, 0, 0, 0, 3.0, 0.9, 0.25), VELVET[1]);
    for (const s of [-1, 1]) g.add(BOX, T(cx + s * 1.5, 1.1, cz - 0.6, 0, 0, 0, 0.25, 0.55, 1.1), VELVET[1].map((v) => v * 0.8));
    scene.box(cx - 1.65, 0.6, cz - 1.25, cx + 1.65, 1.1, cz);
  }
  // Insel B: Esstisch mit Standuhr
  {
    const [cx, cz] = ISLANDS.B.c;
    g.add(BOX, T(cx, 1.35, cz, 0, 0.3, 0, 1.6, 0.06, 0.9), WOOD);
    for (const [dx, dz] of [[-0.7, -0.35], [0.7, -0.35], [-0.7, 0.35], [0.7, 0.35]]) g.add(BOX, T(cx + dx, 0.98, cz + dz, 0, 0.3, 0, 0.07, 0.72, 0.07), WOOD_D);
    scene.box(cx - 0.9, 0.6, cz - 0.6, cx + 0.9, 1.38, cz + 0.6);
    g.add(BOX, T(cx - 1.6, 1.7, cz - 1.6, 0, 0.6, 0, 0.55, 2.2, 0.4), [0.3, 0.17, 0.1]);
    g.add(cyl(14, 0.2, 0.2, 0.03), T(cx - 1.47, 2.4, cz - 1.38, Math.PI / 2, 0.6, 0), [0.95, 0.9, 0.75], 0.4);
    scene.box(cx - 1.95, 0.6, cz - 1.95, cx - 1.25, 2.8, cz - 1.25);
  }
  // Insel W: Kleiderschrank mit Spiegel
  {
    const [cx, cz] = ISLANDS.W.c;
    g.add(BOX, T(cx - 0.6, 1.65, cz - 1.0, 0, 0.4, 0, 1.6, 2.1, 0.6), [0.35, 0.2, 0.12]);
    g.add(BOX, T(cx - 0.47, 1.6, cz - 0.7, 0, 0.4, 0, 0.6, 1.4, 0.02), [0.75, 0.8, 0.9], 0.3);
    scene.box(cx - 1.5, 0.6, cz - 1.6, cx + 0.3, 2.7, cz - 0.4);
    // Kletterhilfe aus Koffern auf den Schrank
    for (let i = 0; i < 4; i++) {
      const y = 0.6 + 0.5 * (i + 1);
      g.add(BOX, T(cx + 0.8 - i * 0.05, y - 0.13, cz - 0.4 - i * 0.35, 0, 0.4, 0, 0.7, 0.26, 0.5), [[0.45, 0.26, 0.16], [0.25, 0.3, 0.38], [0.5, 0.18, 0.2], [0.32, 0.36, 0.22]][i]);
      scene.box(cx + 0.45 - i * 0.05, 0.6, cz - 0.65 - i * 0.35, cx + 1.15 - i * 0.05, y, cz - 0.15 - i * 0.35);
    }
  }
  // Stehlampen als Leuchttürme
  const lamps = [[5, -8], [-14, -4], [18, -18], [-2, -30], [24, -38], [-26, -18]];
  for (const [x, z] of lamps) {
    g.add(cyl(8, 0.5, 0.6, 2.6), T(x, FLOOR_Y, z), WOOD_D);
    g.add(cyl(6, 0.05, 0.05, 4.2), T(x, 0.6, z), [0.7, 0.55, 0.3]);
    g.add(cyl(12, 0.45, 0.8, 0.8), T(x, 4.6, z), [1, 0.78, 0.5], 1.8);
    scene.cyl(x, z, 0.6, FLOOR_Y, 0.6);
  }
  // Sockel für die Frau mit dem Schirm
  g.add(cyl(8, 1.1, 1.1, 0.2), T(25.4, 0.4, -38), WOOD_D);
  scene.add(g, {});

  // Treibende Sessel (Surfbretter)
  const chairMeshes = VELVET.map((c) => scene.mesh(armchairGeo(c)));
  const chairs = ROUTES.map((rt, i) => {
    const col = { type: 'box', min: [0, 0, 0], max: [0, 0, 0] };
    scene.colliders.push(col);
    return { rt, d: scene.add(chairMeshes[i % 3], {}), col, s: (i * 0.37) % 1, dir: 1, wait: 0, pos: [rt.a[0], 0, rt.a[1]] };
  });

  // Kommode mit Ziffer
  const commodeGeo = new Geo();
  commodeGeo.add(BOX, T(0, 0.55, 0, 0, 0, 0, 1.2, 1.1, 0.6), [0.45, 0.28, 0.16]);
  for (const y of [0.3, 0.62, 0.92]) {
    commodeGeo.add(BOX, T(0, y, 0.31, 0, 0, 0, 1.05, 0.26, 0.02), [0.5, 0.32, 0.18]);
    commodeGeo.add(sphere(5, 3), T(0, y, 0.34, 0, 0, 0, 0.035), [0.85, 0.65, 0.3], 0.4);
  }
  commodeGeo.add(cyl(10, 0.12, 0.16, 0.25), T(0.3, 1.1, 0), [0.8, 0.85, 0.95], 0.3);
  const commode = scene.add(commodeGeo, {});
  const commodeCol = { type: 'box', min: [0, 0, 0], max: [0, 0, 0] };
  scene.colliders.push(commodeCol);
  const drawerPos = [COMMODE[0], 0, COMMODE[1] + 0.35];
  const digitTarget = { pos: [COMMODE[0], 0, COMMODE[1] + 0.1] };
  const digit = addDigit(scene, kit, 4, digitTarget.pos, ['#3a1c4f', '#ffffff'], 'gold', 0.25);
  let digitShown = false;
  const digitAvailable = () => !game.save.carrying && !game.save.clockDigits.includes(4);
  scene.interact({
    pos: drawerPos, r: 0.6, range: 2.6, shared: true,
    label: () => (ebb > 0.95 ? 'E – Schublade öffnen' : 'E – an der Schublade ziehen'),
    enabled: () => digitAvailable() && !digitShown,
    use: () => {
      if (ebb < 0.95) { game.sfx.deny(); game.hud.toast(game.dialogue.get('room4.drawerWet')); return; }
      digitShown = true;
      game.sfx.chime();
    },
  });
  scene.interact({
    pos: digitTarget.pos, r: 0.6, range: 2.8, label: `E – Ziffer ${digitText(4)} nehmen`,
    enabled: () => digitShown && digitAvailable(),
    use: () => game.takeDigit(4, game.dialogue.get('room4.digitTake')),
  });

  // Fundstücke
  const [ax, az] = ISLANDS.A.c, [bx, bz] = ISLANDS.B.c, [wx, wz] = ISLANDS.W.c;
  const itemPos = {
    r4_fernbedienung: [1.5, 1.25, 5],
    r4_tasse: [ax - 1.5, 1.7, az - 0.6],
    r4_bierdeckel: [wx + 1.0, 1.2, wz + 1.0],
    r4_fotoalbum: [wx - 0.6, 3.15, wz - 1.0],
    r4_muschel: [bx + 0.3, 1.8, bz],
    r4_schluessel: [bx - 0.9, 1.1, bz - 0.9],
    r4_hausschuh: [3, FLOOR_Y + 0.4, -20],
    r4_murmel: [-12, FLOOR_Y + 0.4, -24],
    r4_spieluhr: [COMMODE[0] + 1.3, FLOOR_Y + 0.4, COMMODE[1] + 0.6],
    r4_kalender: [-2.85, 1.7, 6.75],
    r4_uhrgeheimnis: [bx - 1.6, 1.3, bz - 1.0],
  };
  const items = addItems(scene, game, 4, itemPos, kit, rand, (pos) => pos[1] > -1 || ebb > 0.9, { r4_uhrgeheimnis: () => !game.save.flags.talk_standuhr });
  addReturnSpot(scene, game, 4, digitTarget.pos, () => ebb > 0.9);
  addThing(scene, game, [bx - 1.6, 1.9, bz - 1.6], 'standuhr');
  addThing(scene, game, [COMMODE[0], 0.4, COMMODE[1]], 'kommode');
  addThing(scene, game, [wx - 0.47, 1.6, wz - 0.7], 'spiegel');

  // Schlafsand: auf Inseln, auf Sesseln, auf dem Grund
  const nightRand = game.nightRand();
  const spots = [];
  for (const k of Object.keys(ISLANDS)) {
    const { c, r: R } = ISLANDS[k];
    for (let i = 0; i < 4; i++) { const a = nightRand() * 6.28, d = nightRand() * (R - 0.8); spots.push([c[0] + Math.cos(a) * d, 1.5, c[1] + Math.sin(a) * d]); }
  }
  for (let i = 0; i < 12; i++) spots.push([(nightRand() - 0.5) * 50, FLOOR_Y + 0.9, -15 + (nightRand() - 0.5) * 40]);
  const sand = addSand(scene, game, spots, rand);

  // Regenschirmfrau auf einem fernen Lampensockel
  const umbrella = new UmbrellaWoman(scene, game, [25.6, 0.6, -38], { key: 'umb4', yaw: -2.4 });

  // Atmosphäre
  scene.env = () => ({
    fog: { color: [0.55, 0.38, 0.42], near: 25, far: 95 },
    light: { dir: [0.5, -0.6, 0.6], color: [0.86, 0.64, 0.5], skyAmb: [0.36, 0.27, 0.34], groundAmb: [0.3, 0.21, 0.21] },
    sky: {
      zenith: [0.22, 0.16, 0.36], horizon: [0.95, 0.58, 0.44], nadir: [0.4, 0.22, 0.26],
      sunDir: [-0.6, 0.08, -0.79], sunCol: [1.0, 0.62, 0.4], stars: 0.6,
    },
    points: [
      { pos: [1.5, 2.5, 5], color: [1.1, 0.75, 0.45], range: 9 },
      { pos: [COMMODE[0], 1.5, COMMODE[1]], color: [0.9, 0.6, 0.4], range: 8 },
    ],
  });

  // Gezeiten
  let tt = 0, ebb = 0, seaY = 0, lastEbbState = false;
  let lastSafe = [0, 0.6, 7.5];
  scene.whisperTargets = scene.whisperTargets || (() => []);
  scene.onEnter = () => game.toastOnce('r4enter', game.dialogue.get('room4.enter'));

  scene.update = (dt, t, cam) => {
    const rm = game.save.settings.reduceMotion;
    tt += dt;
    const c = tt % CYCLE;
    if (c < EBB_START) ebb = 0;
    else if (c < EBB_START + EBB_IN) ebb = (c - EBB_START) / EBB_IN;
    else if (c < EBB_START + EBB_IN + EBB_HOLD) ebb = 1;
    else if (c < EBB_START + EBB_IN + EBB_HOLD + EBB_OUT) ebb = 1 - (c - EBB_START - EBB_IN - EBB_HOLD) / EBB_OUT;
    else ebb = 0;
    seaY = ebb * EBB_Y;
    const amp = WAVE * (1 - ebb) * (rm ? 0.3 : 1);
    const ebbNow = ebb > 0.95;
    if (ebbNow !== lastEbbState) {
      lastEbbState = ebbNow;
      if (ebbNow) { game.sfx.chime(); game.toastOnce('r4ebb', game.dialogue.get('room4.ebbe')); }
    }
    // Teppich in 2-m-Schritten mitführen, damit die Wellen an der Welt haften
    const sx = Math.round(cam.pos[0] / 2) * 2, sz = Math.round(cam.pos[2] / 2) * 2;
    compose(sea.model, sx, seaY, sz);
    sea.wobble = amp;
    sea.visible = ebb < 0.999;
    compose(floor.model, cam.pos[0], FLOOR_Y, cam.pos[2]);

    const pl = game.player;
    // Sessel
    for (const ch of chairs) {
      const { a, b } = ch.rt;
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (ch.wait > 0) ch.wait -= dt;
      else {
        ch.s += (dt * 2.0 / len) * ch.dir;
        if (ch.s >= 1) { ch.s = 1; ch.dir = -1; ch.wait = 3; }
        if (ch.s <= 0) { ch.s = 0; ch.dir = 1; ch.wait = 3; }
      }
      const x = a[0] + (b[0] - a[0]) * ch.s, z = a[1] + (b[1] - a[1]) * ch.s;
      const y = Math.max(FLOOR_Y, seaY + waveAt(x, z, t, amp) - 0.1);
      const dx = x - ch.pos[0], dy = y - ch.pos[1], dz = z - ch.pos[2];
      ch.pos = [x, y, z];
      const heading = Math.atan2(b[0] - a[0], b[1] - a[1]) + (ch.dir < 0 ? Math.PI : 0);
      compose(ch.d.model, x, y, z, 0, heading, rm ? 0 : Math.sin(t * 1.3 + ch.s * 5) * 0.06);
      ch.col.min = [x - 0.55, y, z - 0.55];
      ch.col.max = [x + 0.55, y + 0.45, z + 0.55];
      if (pl.groundCol === ch.col && pl.onGround) { pl.pos[0] += dx; pl.pos[1] += dy; pl.pos[2] += dz; }
    }
    // Kommode
    const cy = Math.max(FLOOR_Y, seaY - 0.6 + waveAt(COMMODE[0], COMMODE[1], t, amp));
    compose(commode.model, COMMODE[0], cy, COMMODE[1], 0, 0.4, rm ? 0 : Math.sin(t * 0.9) * 0.05 * (1 - ebb));
    commodeCol.min = [COMMODE[0] - 0.65, cy, COMMODE[1] - 0.5];
    commodeCol.max = [COMMODE[0] + 0.65, cy + 1.1, COMMODE[1] + 0.5];
    drawerPos[1] = cy + 0.62;
    digitTarget.pos[1] = cy + 1.75;
    digit.visible = digitShown && digitAvailable();
    digit.update(t);

    items.update(t);
    sand.update(t, pl.toWorld([pl.pos[0], pl.pos[1] + 0.9, pl.pos[2]]));
    umbrella.update(dt, t, cam);
    faceBillboards(scene, cam);

    // Sicherer Ort und weiches Zurücksetzen aus dem Teppich
    if (pl.onGround && islandCols.includes(pl.groundCol)) lastSafe = pl.feetWorld();
    const f = pl.feetWorld();
    if (!game.uiBlocking() && f[1] < seaY - 0.25 && ebb < 0.9) {
      pl.place(lastSafe, pl.yaw);
      game.eyeSmooth = null;
      game.post.params.flash = 0.5;
      game.sfx.land();
      game.toastOnce('r4sink', game.dialogue.get('room4.sink'));
    }
    wrapPlayer(pl, WRAP);
  };

  scene.spawn = { pos: [0, 0.6, 7.5], yaw: 0 };
  return scene;
}
