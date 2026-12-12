// Zimmer 9 – Archiv der vergessenen Namen (Erinnerung: Zugehörigkeit).
// Endlose Regale, Bücher fliegen wie Vögel. Drei Bewohner ohne Namen, grau.
// Regel: Goldene Namensbücher fangen und dem Richtigen zurückgeben (Hinweise im Raum).
// Jeder Name kostet zwölf Minuten Uhrzeit – die Uhr geht zurück. Der Archivar gibt die Ziffer 9
// erst, wenn man mindestens einen Namen zurückgegeben hat.
import { Geo, BOX, cyl, sphere, QUAD } from '../../core/geometry.js';
import { T, compose } from '../../core/math.js';
import { mulberry32 } from '../../core/rng.js';
import { drawSign } from '../../core/textures.js';
import { Scene } from '../scene.js';
import { Resident } from '../../npc/residents.js';
import { kitTextures, addItems, addSand, addDigit, exitDoorGeo, faceBillboards, addReturnSpot, addThing, digitText } from '../roomKit.js';

const X0 = -32, X1 = 32, Z0 = 12, Z1 = -52;
const WOOD = [0.32, 0.2, 0.12], WOOD_D = [0.22, 0.13, 0.08];
const BOOKS = [[0.45, 0.16, 0.12], [0.2, 0.28, 0.2], [0.42, 0.32, 0.18], [0.18, 0.2, 0.32], [0.5, 0.42, 0.3], [0.3, 0.12, 0.16]];

// Regal entlang einer Achse. axis 'z': steht bei x=c, läuft von a0 bis a1 in z.
function shelf(g, rand, axis, c, a0, a1, h, levels, colorAt, depth = 0.8, bookLevels = levels) {
  const lo = Math.min(a0, a1), hi = Math.max(a0, a1), len = hi - lo, mid = (lo + hi) / 2;
  const M = (u, y, v, sx, sy, sv) => axis === 'z' ? T(c + v, y, u, 0, 0, 0, sv, sy, sx) : T(u, y, c + v, 0, 0, 0, sx, sy, sv);
  g.add(BOX, M(mid, h / 2, 0, len, h, 0.08), WOOD_D);
  for (const u of [lo, hi]) g.add(BOX, M(u, h / 2, 0, 0.12, h, depth), WOOD);
  const step = h / levels;
  for (let l = 0; l <= levels; l++) g.add(BOX, M(mid, l * step, 0, len, 0.06, depth), WOOD);
  for (let l = 0; l < bookLevels; l++) {
    let u = lo + 0.1;
    while (u < hi - 0.3) {
      const w = 0.1 + rand() * 0.18, bh = step * (0.55 + rand() * 0.35);
      if (rand() > 0.06) g.add(BOX, M(u + w / 2, l * step + 0.03 + bh / 2, 0, w * 0.92, bh, depth - 0.1), colorAt(u, l), 0, { jitter: 0.12 });
      u += w;
    }
  }
}

function hsl(h, s, l) {
  const f = (n) => { const k = (n + h * 12) % 12; return l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)); };
  return [f(0), f(8), f(4)];
}

function namelessGeo(variant) {
  const g = new Geo();
  const coat = [[0.5, 0.35, 0.4], [0.3, 0.38, 0.5], [0.55, 0.45, 0.25]][variant];
  g.add(BOX, T(0, 0.25, 0.15, 0, 0, 0, 0.42, 0.12, 0.45), coat.map((v) => v * 0.7));
  g.add(BOX, T(0, 0.75, -0.05, 0, 0, 0, 0.44, 0.7, 0.26), coat);
  for (const s of [-1, 1]) g.add(BOX, T(s * 0.12, 0.2, 0.36, 0, 0, 0, 0.13, 0.4, 0.13), coat.map((v) => v * 0.6));
  g.add(sphere(9, 6), T(0, 1.28, -0.02, 0, 0, 0, 0.15, 0.18, 0.15), [0.85, 0.78, 0.7]);
  if (variant === 0) g.add(sphere(8, 5), T(0, 1.38, -0.08, 0, 0, 0, 0.17, 0.12, 0.17), [0.4, 0.22, 0.12]);
  if (variant === 1) g.add(BOX, T(0, 1.31, 0.13, 0, 0, 0, 0.2, 0.05, 0.02), [0.1, 0.1, 0.1]);
  if (variant === 2) g.add(cyl(8, 0.12, 0.15, 0.1), T(0, 1.45, 0), [0.7, 0.2, 0.2]);
  // Stuhl
  g.add(BOX, T(0, 0.2, 0.05, 0, 0, 0, 0.5, 0.06, 0.5), WOOD);
  g.add(BOX, T(0, 0.55, -0.22, 0, 0, 0, 0.5, 0.7, 0.05), WOOD);
  return g;
}

function archivistGeo() {
  const g = new Geo();
  const coat = [0.18, 0.2, 0.26];
  g.add(cyl(10, 0.24, 0.34, 1.2), T(0, 0, 0), coat);
  g.add(BOX, T(0, 1.4, 0, 0, 0, 0, 0.46, 0.5, 0.28), coat);
  for (const s of [-1, 1]) g.add(BOX, T(s * 0.28, 1.32, 0.05, 0.3, 0, s * 0.1, 0.1, 0.55, 0.12), coat);
  g.add(sphere(9, 6), T(0, 1.86, 0, 0, 0, 0, 0.16, 0.2, 0.16), [0.88, 0.8, 0.72]);
  g.add(sphere(8, 5), T(0, 1.98, -0.03, 0, 0, 0, 0.17, 0.1, 0.17), [0.85, 0.85, 0.88]);
  for (const s of [-1, 1]) g.add(cyl(10, 0.05, 0.05, 0.015), T(s * 0.065, 1.89, 0.16, Math.PI / 2, 0, 0), [0.9, 0.8, 0.4], 0.6);
  return g;
}

// Buchdeckel mit dem Rücken bei x=0, Fläche in +x
function coverGeo(col, emi = 0) {
  return new Geo().add(BOX, T(0.17, 0, 0, 0, 0, 0, 0.34, 0.025, 0.48), col, emi).add(BOX, T(0.17, 0.015, 0, 0, 0, 0, 0.3, 0.02, 0.44), [0.92, 0.88, 0.78]);
}

export function buildRoom09(game) {
  const r = game.renderer;
  const scene = new Scene(r, 'room9');
  scene.music = 'room9';
  scene.drainsClarity = true;
  const rand = mulberry32(909);
  const g = new Geo(rand);
  const kit = kitTextures(scene);
  const S = game.save;

  // Boden, Wände, Teppichläufer
  g.add(BOX, T(0, -0.25, (Z0 + Z1) / 2, 0, 0, 0, X1 - X0, 0.5, Z0 - Z1), [0.3, 0.2, 0.13]);
  scene.box(X0, -1, Z1, X1, 0, Z0);
  scene.add(new Geo().add(BOX, T(0, 0.01, -18, 0, 0, 0, 5, 0.02, 56), [0.3, 0.09, 0.1]), { pattern: 3 });
  scene.box(X0 - 1, 0, Z1, X0, 20, Z0); scene.box(X1, 0, Z1, X1 + 1, 20, Z0);
  scene.box(X0, 0, Z1 - 1, X1, 20, Z1); scene.box(X0, 0, Z0, X1, 20, Z0 + 1);
  g.add(BOX, T(0, 7, Z0 + 0.2, 0, 0, 0, X1 - X0, 14, 0.4), WOOD_D);
  const dull = (u, l) => BOOKS[Math.floor(rand() * BOOKS.length)];
  shelf(g, rand, 'z', X0 + 0.5, Z0, Z1, 10, 7, dull, 0.8, 4);
  shelf(g, rand, 'z', X1 - 0.5, Z0, Z1, 10, 7, dull, 0.8, 4);
  shelf(g, rand, 'x', Z1 + 0.5, X0, X1, 10, 7, dull, 0.8, 4);

  // Regalreihen mit Quergang bei z −18…−26
  for (const x of [-28, -22, -16, -10, 10, 16, 22, 28]) {
    for (const [za, zb] of [[2, -18], [-26, -46]]) {
      const marta = x === -10 && za === 2;
      const col = marta ? (u) => hsl(((u - zb) / (za - zb)) * 0.85, 0.65, 0.45) : dull;
      shelf(g, rand, 'z', x, za, zb, 7.2, 6, col);
      scene.box(x - 0.45, 0, zb, x + 0.45, 7.2, za);
    }
  }
  // Schilder an den Hinweis-Regalen
  const signOpts = { w: 512, h: 160, bg: '#2a1a10', border: '#b8935a', sizes: [64], color: '#f0d9a8' };
  const signs = [
    [['FARBEN'], [-9.5, 3.2, -8], Math.PI / 2],
    [['ENDEN'], [9.5, 3.2, -36], -Math.PI / 2],
    [['BILDER'], [22, 2.4, 10.8], Math.PI],
  ];
  for (const [txt, p, ry] of signs) scene.add(new Geo().add(QUAD, T(p[0], p[1], p[2], 0, ry, 0, 2.2, 0.7, 1), [1, 1, 1]), { tex: scene.tex(drawSign(txt, signOpts)), unlit: true });

  // Bilderbuch-Ecke (Lio): niedrige Regale, große bunte Bücher, runder Teppich
  for (const [x, z] of [[16, 10.4], [22, 10.4], [28, 10.4]]) {
    shelf(g, rand, 'x', z, x - 2.6, x + 2.6, 1.4, 2, () => hsl(rand(), 0.8, 0.55), 0.6);
    scene.box(x - 2.6, 0, z - 0.3, x + 2.6, 1.4, z + 0.3);
  }
  scene.add(new Geo().add(cyl(24, 3.4, 3.4, 0.03), T(23, 0, 6), [0.55, 0.36, 0.14]), { pattern: 3 });
  for (let i = 0; i < 7; i++) {
    const a = i * 0.9, x = 23 + Math.cos(a) * 2.2, z = 6 + Math.sin(a) * 2.2;
    g.add(BOX, T(x, 0.05 + i * 0.002, z, 0, a, 0, 0.7, 0.05, 0.5), hsl(i / 7, 0.8, 0.55));
  }

  // Pult des Archivars, Lesetische, Rückgabe-Wagen
  g.add(BOX, T(0, 0.55, -22, 0, 0, 0, 5, 1.1, 1.2), WOOD);
  g.add(BOX, T(0, 1.12, -22, 0, 0, 0, 5.2, 0.05, 1.35), [0.42, 0.26, 0.15]);
  scene.box(-2.6, 0, -22.7, 2.6, 1.15, -21.3);
  g.add(cyl(8, 0.08, 0.12, 0.5), T(-1.8, 1.15, -22.3), [0.6, 0.5, 0.2]);
  g.add(sphere(8, 5), T(-1.8, 1.7, -22.2, 0, 0, 0, 0.2, 0.12, 0.2), [1, 0.85, 0.5], 3);
  for (let i = 0; i < 6; i++) g.add(BOX, T(1.4 + (i % 3) * 0.08, 1.2 + Math.floor(i / 3) * 0.1, -22.1, 0, 0.1 * i, 0, 0.5, 0.09, 0.36), BOOKS[i]);
  for (const x of [-4, 4]) {
    g.add(BOX, T(x, 0.78, 4, 0, 0, 0, 2.2, 0.06, 1.2), WOOD);
    for (const sx of [-0.95, 0.95]) for (const sz of [-0.5, 0.5]) g.add(BOX, T(x + sx, 0.38, 4 + sz, 0, 0, 0, 0.07, 0.76, 0.07), WOOD_D);
    scene.box(x - 1.1, 0, 3.4, x + 1.1, 0.8, 4.6);
    g.add(cyl(8, 0.05, 0.1, 0.45), T(x + 0.6, 0.8, 4), [0.6, 0.5, 0.2]);
    g.add(sphere(6, 4), T(x + 0.6, 1.3, 4, 0, 0, 0, 0.15, 0.1, 0.15), [1, 0.85, 0.55], 2.5);
  }
  g.add(BOX, T(5, 0.75, -12, 0, 0.2, 0, 1.4, 0.06, 0.7), [0.5, 0.45, 0.4]);
  g.add(BOX, T(5, 0.35, -12, 0, 0.2, 0, 1.4, 0.06, 0.7), [0.5, 0.45, 0.4]);
  for (let i = 0; i < 8; i++) g.add(BOX, T(4.5 + i * 0.13, 0.95, -12 + (i - 4) * 0.026, 0, 0.2, 0, 0.1, 0.36, 0.5), BOOKS[i % 6]);
  for (const sx of [-0.6, 0.6]) for (const sz of [-0.3, 0.3]) g.add(cyl(6, 0.06, 0.06, 0.06), T(5 + sx, 0.06, -12 + sz, 0, 0, Math.PI / 2), [0.1, 0.1, 0.1]);
  scene.box(4.2, 0, -12.5, 5.8, 1.1, -11.5);

  // Bücherstapel-Treppe zum höchsten Regal
  const STEPS = 28, RISE = 0.45, RUN = 0.6;
  for (let k = 0; k < STEPS; k++) {
    const x = -20 + k * RUN + RUN / 2, top = (k + 1) * RISE;
    g.add(BOX, T(x, top / 2, -49.8, 0, (rand() - 0.5) * 0.08, 0, RUN * 0.98, top, 2.2), BOOKS[k % 6].map((v) => v * 1.1), 0, { jitter: 0.08 });
    scene.box(x - RUN / 2, 0, -50.9, x + RUN / 2, top, -48.7);
  }
  const TOP = STEPS * RISE;
  g.add(BOX, T(0, TOP / 2, -50.2, 0, 0, 0, 6, TOP, 3), WOOD_D);
  scene.box(-3.2, 0, -51.7, 3, TOP, -48.7);
  shelf(g, rand, 'x', -48.5, -3, 3, TOP, 9, dull, 0.4, 9);

  // Hängelampen
  for (const z of [6, -8, -22, -36]) for (const x of [-13, 0, 13]) {
    g.add(cyl(4, 0.01, 0.01, 4), T(x, 6, z), [0.1, 0.08, 0.06]);
    g.add(cyl(10, 0.15, 0.45, 0.3), T(x, 5.8, z), [0.35, 0.3, 0.2]);
    g.add(sphere(6, 4), T(x, 5.8, z, 0, 0, 0, 0.16), [1, 0.85, 0.55], 4);
  }

  // Ausgangstür am Eingang
  exitDoorGeo(g, (x, y, z, rx, ry, rz, sx, sy, sz) => T(x, y, Z0 - 0.2 + z, rx, ry, rz, sx, sy, sz));
  scene.interact({ pos: [0, 1.3, Z0 - 0.4], r: 0.8, range: 2.6, label: 'E – aufwachen', use: () => game.wake('door') });
  addThing(scene, game, [-9.5, 1.6, -12], 'regal');
  scene.add(g, {});

  // ---------- Bewohner ohne Namen ----------
  const NAMES = game.dialogue.get('names');
  const homes = [[-8.6, 0, -8, Math.PI / 2], [8.6, 0, -36, -Math.PI / 2], [23, 0, 6, Math.PI]];
  const flag = (id) => 'name_' + id;
  const residents = NAMES.map((n, i) => {
    const res = new Resident(scene, namelessGeo(i), [homes[i][0], homes[i][1], homes[i][2]], homes[i][3]);
    res.d.sat = S.flags[flag(n.id)] ? 1 : 0;
    return res;
  });
  const faded = () => game.isFaded(9);
  residents.forEach((res, i) => {
    const n = NAMES[i];
    res.ipos = [res.pos[0], 1.0, res.pos[2]];
    scene.interact({
      pos: res.ipos, r: 0.7, range: 2.8,
      label: () => S.flags[flag(n.id)] ? `E – mit ${n.name} reden` : S.flags.heldName ? 'E – Namen geben' : 'E – ansprechen',
      use: () => {
        if (S.flags[flag(n.id)]) return game.talk([faded() ? game.dialogue.get('faded.generic') : game.dialogue.get('room9.thanks')], n.name);
        const held = S.flags.heldName;
        if (!held) return game.talk(game.dialogue.get('room9.nameless')[i], 'Ohne Namen');
        if (held !== n.id) return game.hud.toast(game.dialogue.get('room9.wrong'), 3.5);
        S.flags[flag(n.id)] = true;
        S.flags.heldName = null;
        S.clockOffset = (S.clockOffset || 0) - 12;
        game.persist();
        game.sfx.chime();
        setTimeout(() => game.sfx.clockTick(), 700);
        game.hud.toast(game.dialogue.fill(game.dialogue.get('room9.given'), { name: n.name }), 5);
        res.colorIn = 0.001;
      },
    });
  });

  // Archivar
  const arch = new Resident(scene, archivistGeo(), [0, 0, -23.6], 0);
  scene.cyl(0, -23.6, 0.4, 0, 1.8);
  const anyName = () => NAMES.some((n) => S.flags[flag(n.id)]);
  scene.interact({
    pos: [0, 1.6, -23.6], r: 0.7, range: 3.4, label: 'E – mit dem Archivar reden',
    use: () => {
      const book = game.dialogue;
      if (game.giveGift('archivar')) return;
      if (!anyName()) return game.talk(book.get('room9.archivistBefore'), book.get('room9.archivist'));
      game.talk(book.get('room9.archivistAfter'), book.get('room9.archivist'), () => { S.flags.r9_archiv = true; game.persist(); game.sfx.chime(); });
    },
  });

  // Ziffer 9
  const digitPos = [1.6, 1.75, -22];
  const digit = addDigit(scene, kit, 9, digitPos, ['#3a2410', '#ffe9b8'], 'warm', 0.25);
  const digitAvailable = () => !S.carrying && !S.clockDigits.includes(9) && !!S.flags.r9_archiv;
  scene.interact({ pos: digitPos, r: 0.6, range: 2.8, label: `E – Ziffer ${digitText(9)} nehmen`, enabled: digitAvailable, use: () => game.takeDigit(9, game.dialogue.get('room9.digitTake')) });
  addReturnSpot(scene, game, 9, digitPos);

  // ---------- Fliegende Bücher ----------
  const flock = [];
  const mkBook = (col, path, gold) => {
    const L = scene.add(coverGeo(col, gold ? 0.8 : 0), {});
    const R = scene.add(coverGeo(col, gold ? 0.8 : 0), { mirror: true });
    const b = { L, R, path, gold, pos: [0, 0, 0], ph: rand() * 6.28 };
    flock.push(b);
    return b;
  };
  // Schwarm im westlichen Quergang: hier fliegen sie am tiefsten
  for (let i = 0; i < 14; i++) {
    const col = BOOKS[i % 6];
    const k = i / 14;
    mkBook(col, { cx: -19, cz: -22, rx: 8, rz: 1.6, w: 0.35 + k * 0.2, y0: 3.6 + k * 2, ya: 1.8, wy: 0.5 + k * 0.3 }, false);
  }
  const GOLD = [1, 0.78, 0.25];
  const goldPaths = {
    marta: { cx: -13, cz: -36, rx: 1.4, rz: 8, w: 0.32, y0: 4.6, ya: 3.2, wy: 0.31 },
    josef: { cx: 21, cz: -22, rx: 8, rz: 1.4, w: 0.27, y0: 4.6, ya: 3.2, wy: 0.27 },
    lio: { cx: 0, cz: -6, rx: 4.5, rz: 5, w: 0.22, y0: 5.0, ya: 3.4, wy: 0.23 },
  };
  const goldBooks = NAMES.map((n) => {
    const b = mkBook(GOLD, goldPaths[n.id], true);
    b.id = n.id;
    scene.interact({
      pos: b.pos, r: 0.7, range: 2.9, label: 'E – Namen fangen',
      enabled: () => !S.flags[flag(n.id)] && S.flags.heldName !== n.id && b.pos[1] < 3.3,
      use: () => {
        S.flags.heldName = n.id;
        game.persist();
        game.sfx.pickup();
        game.hud.toast(game.dialogue.fill(game.dialogue.get('room9.caught'), { name: n.name, clue: n.clue }), 6);
      },
    });
    return b;
  });

  // Fundstücke
  const items = addItems(scene, game, 9, {
    r9_lesezeichen: [0.8, 0.9, 8.5],
    r9_tinte: [-0.8, 1.35, -22],
    r9_karteikarte: [19.5, 0.8, 4],
    r9_brille: [-9.4, 2.15, -3],
    r9_seite: [12.5, 0.9, -42],
    r9_stempel: [5, 1.35, -12],
    r9_flügel: [-24, 0.7, -22],
    r9_mahnung: [0.9, 0.7, -25.2],
    r9_namensschild: [4, 1.05, 4],
    r9_verzeihung: [0, TOP + 0.9, -50],
  }, kit, rand);

  const nightRand = game.nightRand();
  const spots = [];
  for (let i = 0; i < 24; i++) {
    const zs = [6, -22, -10, -36];
    const z = zs[i % 4] + (nightRand() - 0.5) * 6;
    spots.push([i % 2 ? (nightRand() - 0.5) * 12 : -30 + nightRand() * 60, 0.6, Math.max(Z1 + 2, Math.min(Z0 - 2, z))]);
  }
  const sand = addSand(scene, game, spots.filter((p) => !(Math.abs(p[2] + 22) > 4 && [-28, -22, -16, -10, 10, 16, 22, 28].some((x) => Math.abs(p[0] - x) < 0.8))), rand);

  scene.env = () => ({
    fog: { color: [0.12, 0.08, 0.05], near: 14, far: 58 },
    light: { dir: [0.3, -0.9, 0.2], color: [0.5, 0.4, 0.28], skyAmb: [0.36, 0.28, 0.2], groundAmb: [0.18, 0.12, 0.08] },
    sky: { zenith: [0.04, 0.025, 0.015], horizon: [0.14, 0.09, 0.05], nadir: [0.05, 0.03, 0.02], sunDir: [0, 1, 0], sunCol: [0.4, 0.3, 0.2], stars: 0 },
    points: [
      { pos: [-1.8, 1.9, -22], color: [1.2, 0.85, 0.5], range: 9 },
      { pos: [0, 2.5, 4], color: [0.9, 0.7, 0.45], range: 10 },
      { pos: [23, 3, 6], color: [1.0, 0.75, 0.45], range: 10 },
      { pos: [game.cam.pos[0], 4, game.cam.pos[2]], color: [0.5, 0.38, 0.25], range: 12 },
    ],
  });

  scene.onEnter = () => { game.toastOnce('r9enter', game.dialogue.get('room9.enter')); };

  let wasGround = true, fallV = 0, noiseCd = 6, stareT = 0;
  scene.update = (dt, t, cam) => {
    const pl = game.player;
    const pw = pl.feetWorld();
    const rm = S.settings.reduceMotion;
    const flee = game.fleeing();
    // Regie: Lärm (Landung nach einem Sprung, Rennen) – alle Grauen drehen sich im selben Moment zu dir
    const spd = Math.hypot(pl.vel[0], pl.vel[2]);
    const landed = pl.onGround && !wasGround && fallV < -2.8;
    wasGround = pl.onGround; fallV = pl.onGround ? 0 : Math.min(fallV, pl.vel[1]);
    noiseCd -= dt; stareT -= dt;
    if ((landed || spd > 5.6) && noiseCd <= 0 && !(S.gifts && S.gifts.g9)) {
      noiseCd = 14; stareT = 4.5;
      game.director.silence(1.4);
      game.director.pushTension(0.55, 4);
      residents.forEach((res) => { res.baseYaw ??= res.yaw; res.yaw = Math.atan2(pw[0] - res.pos[0], pw[2] - res.pos[2]); });
    }
    residents.forEach((res, i) => {
      res.baseYaw ??= res.yaw;
      const close = Math.hypot(res.pos[0] - pw[0], res.pos[2] - pw[2]) < 3.5;
      if (stareT > 0) res.yaw = Math.atan2(pw[0] - res.pos[0], pw[2] - res.pos[2]);
      else if (!close) { let d = res.baseYaw - res.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); res.yaw += d * Math.min(1, dt * 0.6); }
      res.update(t, pw, rm, close, flee);
      res.ipos[0] = res.pos[0]; res.ipos[2] = res.pos[2];
      if (res.colorIn) { res.colorIn = Math.min(1, res.colorIn + dt * 0.5); res.d.sat = res.colorIn; }
      if (faded()) res.d.sat = Math.min(res.d.sat, 0.3);
    });
    arch.update(t, pw, rm, true, false);
    for (const b of flock) {
      const p = b.path, a = t * p.w + b.ph;
      b.pos[0] = p.cx + Math.cos(a) * p.rx;
      b.pos[2] = p.cz + Math.sin(a) * p.rz;
      b.pos[1] = p.y0 + Math.sin(t * p.wy + b.ph * 1.3) * p.ya;
      const vx = -Math.sin(a) * p.rx, vz = Math.cos(a) * p.rz;
      const yaw = Math.atan2(vx, vz);
      const flap = (rm ? 0.5 : 0.35 + Math.sin(t * (b.gold ? 7 : 9) + b.ph) * 0.55);
      const show = !b.gold || (!S.flags[flag(b.id)] && S.flags.heldName !== b.id);
      b.L.visible = b.R.visible = show;
      compose(b.L.model, b.pos[0], b.pos[1], b.pos[2], 0, yaw, flap);
      compose(b.R.model, b.pos[0], b.pos[1], b.pos[2], 0, yaw, -flap, -1, 1, 1);
      if (b.gold) b.L.emiBoost = b.R.emiBoost = 1.5 + Math.sin(t * 3) * 0.5;
    }
    digit.visible = digitAvailable() || (S.returnDigit === 9 && S.carrying === 9);
    digit.update(t);
    items.update(t);
    sand.update(t, pl.toWorld([pl.pos[0], pl.pos[1] + 0.9, pl.pos[2]]));
    faceBillboards(scene, cam);
  };

  scene.spawn = { pos: [0, 0, 8], yaw: 0 };
  return scene;
}
