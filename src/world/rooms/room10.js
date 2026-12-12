// Zimmer 10 – Mondgarten (Erinnerung: Sehnsucht).
// Ein nächtlicher Garten mit summenden Blumen. Der Mond ist ein Loch im Himmel, in das man fallen kann.
// Regel: Die Blumen spielen Töne. Wer die Tonfolge des Summsteins nachsummt, öffnet den Weg nach oben.
// Drei Terrassen, drei Melodien. Über der letzten hebt das Mondlicht dich in den Mond: dort liegt die Ziffer 10.
// Danach: Nach oben fallen (F an Fallstellen).
import { Geo, BOX, cyl, cone, sphere, torus, disc } from '../../core/geometry.js';
import { T, compose } from '../../core/math.js';
import { mulberry32 } from '../../core/rng.js';
import { Scene } from '../scene.js';
import { Resident } from '../../npc/residents.js';
import { kitTextures, addItems, addSand, addDigit, exitDoorGeo, faceBillboards, wrapPlayer, addReturnSpot, addThing, addFallSpot, digitText } from '../roomKit.js';

const WRAP = 70;
const MOON_Y = 300;   // Das Innere des Mondes, hoch über dem Garten
const TERR = [
  { c: [0, 0, -6], y: 0, melody: [0, 2, 4] },
  { c: [0, 9, -34], y: 9, melody: [1, 3, 2, 5] },
  { c: [0, 18, -60], y: 18, melody: [4, 2, 0, 3, 5] },
];
const FLOWER_COLS = [[0.95, 0.4, 0.5], [1.0, 0.7, 0.3], [0.95, 0.95, 0.5], [0.45, 0.9, 0.6], [0.45, 0.65, 1.0], [0.75, 0.5, 1.0]];
const GRASS = [0.1, 0.2, 0.2];

function flowerGeo(col) {
  const g = new Geo();
  g.add(cyl(5, 0.03, 0.04, 0.9), T(0, 0, 0), [0.15, 0.35, 0.22]);
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2;
    g.add(sphere(5, 3), T(Math.cos(a) * 0.16, 0.95, Math.sin(a) * 0.16, 0, -a, 0.5, 0.14, 0.035, 0.08), col, 0.9);
  }
  g.add(sphere(6, 4), T(0, 0.96, 0, 0, 0, 0, 0.07), [1, 0.95, 0.7], 2.5);
  return g;
}

function fishGuestGeo() {
  const g = new Geo();
  g.add(sphere(10, 7), T(0, 0.85, 0, 0, 0, 0, 0.32, 0.6, 0.2), [0.45, 0.55, 0.62]);
  g.add(cone(6, 0.25, 0.35), T(0, 0.15, 0, Math.PI, 0, 0, 1, 1, 0.4), [0.4, 0.5, 0.58]);
  for (const s of [-1, 1]) g.add(sphere(6, 4), T(s * 0.13, 1.18, 0.15, 0, 0, 0, 0.06), [0.95, 0.95, 0.9], 0.4);
  for (const s of [-1, 1]) g.add(sphere(4, 3), T(s * 0.13, 1.18, 0.2, 0, 0, 0, 0.025), [0.05, 0.05, 0.05]);
  g.add(BOX, T(0, 0.88, 0.19, 0, 0, 0.78, 0.08, 0.08, 0.02), [0.7, 0.1, 0.15]);
  g.add(BOX, T(0, 0.7, 0.2, 0, 0, 0, 0.07, 0.28, 0.02), [0.7, 0.1, 0.15]);
  g.add(BOX, T(0, 0.96, 0.17, 0, 0, 0, 0.3, 0.05, 0.03), [0.95, 0.95, 0.95]);
  for (const s of [-1, 1]) g.add(sphere(5, 3), T(s * 0.3, 0.8, 0, 0, 0, s * 0.6, 0.18, 0.06, 0.04), [0.4, 0.5, 0.58]);
  return g;
}

export function buildRoom10(game) {
  const r = game.renderer;
  const scene = new Scene(r, 'room10');
  scene.music = 'room10';
  scene.drainsClarity = true;
  const rand = mulberry32(1010);
  const g = new Geo(rand);
  const kit = kitTextures(scene);
  const S = game.save;

  // Boden: dunkler Rasen, helle Steinpfade
  g.add(BOX, T(0, -0.25, -20, 0, 0, 0, 160, 0.5, 160), GRASS);
  scene.box(-80, -1, -100, 80, 0, 60);
  for (let i = 0; i < 40; i++) g.add(disc(8), T((rand() - 0.5) * 1.2, 0.01, 8 - i * 0.55, 0, rand(), 0, 0.35, 1, 0.25), [0.6, 0.62, 0.7], 0.15);
  // Hecken, Bäume, leuchtende Pilze, wilde Blumen
  for (let i = 0; i < 26; i++) {
    const a = rand() * Math.PI * 2, d = 14 + rand() * 50;
    const x = Math.cos(a) * d, z = -20 + Math.sin(a) * d;
    if (Math.abs(x) < 8 && z < 0 && z > -75) continue;
    if (rand() < 0.5) {
      const ry = rand() * 3, len = 4 + rand() * 4;
      g.add(BOX, T(x, 0.8, z, 0, ry, 0, len, 1.6, 1.2), [0.08, 0.22, 0.16], 0, { jitter: 0.1 });
      // Kollision: Säulen entlang der Hecke
      const n = Math.ceil(len / 0.9);
      for (let k = 0; k <= n; k++) { const t = (k / n - 0.5) * (len - 0.8); scene.cyl(x + Math.cos(ry) * t, z - Math.sin(ry) * t, 0.62, 0, 1.6); }
    } else {
      g.add(cyl(6, 0.2, 0.3, 3), T(x, 0, z), [0.2, 0.15, 0.12]);
      scene.cyl(x, z, 0.3, 0, 3);
      g.add(sphere(9, 6), T(x, 3.6, z, 0, 0, 0, 1.6 + rand(), 1.4, 1.6 + rand()), [0.1, 0.24, 0.22], 0, { jitter: 0.1 });
      scene.cyl(x, z, 0.35, 0, 3);
    }
  }
  for (let i = 0; i < 140; i++) {
    const x = (rand() - 0.5) * 120, z = -20 + (rand() - 0.5) * 120;
    if (Math.abs(x) < 3 && z < 10 && z > -70) continue;
    const col = FLOWER_COLS[Math.floor(rand() * 6)];
    g.add(cyl(4, 0.015, 0.02, 0.4), T(x, 0, z), [0.15, 0.32, 0.2]);
    g.add(sphere(4, 3), T(x, 0.43, z, 0, 0, 0, 0.07), col, 1.2);
  }
  for (let i = 0; i < 30; i++) {
    const x = (rand() - 0.5) * 90, z = -20 + (rand() - 0.5) * 90;
    g.add(cyl(5, 0.03, 0.04, 0.2), T(x, 0, z), [0.8, 0.8, 0.75]);
    g.add(sphere(6, 3), T(x, 0.22, z, 0, 0, 0, 0.12, 0.06, 0.12), [0.4, 0.9, 1], 2);
  }

  // Teich mit einem Gast
  g.add(cyl(24, 5, 5, 0.04), T(16, 0, 4), [0.12, 0.2, 0.35], 0.4);
  for (let k = 0; k < 18; k++) { const a = (k / 18) * Math.PI * 2; g.add(sphere(5, 3), T(16 + Math.cos(a) * 5.2, 0.1, 4 + Math.sin(a) * 5.2, 0, 0, 0, 0.4, 0.2, 0.3), [0.45, 0.47, 0.52]); }
  const fish = new Resident(scene, fishGuestGeo(), [16, 0, 4], -1.2);
  scene.cyl(16, 4, 0.4, 0, 1.8);
  scene.interact({
    pos: [16, 1.0, 4], r: 0.7, range: 3.2, label: 'E – ansprechen',
    use: () => {
      const book = game.dialogue;
      if (game.giveGift('fisch')) return;
      if (game.isFaded(10)) return game.talk([book.get('faded.fisch')], book.get('room10.fishName'));
      const n = (S.quests.fisch || 0);
      S.quests.fisch = n + 1;
      game.talk(n === 0 ? book.get('room10.fishFirst') : book.pickVariant('room10.fish'), book.get('room10.fishName'));
    },
  });

  // Terrassen: Inseln aus Rasen und Stein, verbunden durch Treppen aus Mondlicht
  for (let k = 1; k < 3; k++) {
    const tr = TERR[k];
    g.add(cyl(20, 7, 7, 0.6), T(tr.c[0], tr.y - 0.6, tr.c[2]), GRASS);
    // Die zweite Terrasse hat eine flache Unterseite: Dort kann man später stehen.
    const under = k === 1 ? 1.2 : 5;
    g.add(cone(14, 6.8, under), T(tr.c[0], tr.y - 0.6, tr.c[2], Math.PI, 0, 0), [0.26, 0.24, 0.3], 0, { jitter: 0.1 });
    scene.cyl(tr.c[0], tr.c[2], k === 1 ? 6.6 : 7, k === 1 ? tr.y - 1.8 : tr.y - 1.6, tr.y);
    for (let i = 0; i < 14; i++) {
      const a = rand() * 6.28, d = 2 + rand() * 4.5;
      g.add(sphere(4, 3), T(tr.c[0] + Math.cos(a) * d, tr.y + 0.4, tr.c[2] + Math.sin(a) * d, 0, 0, 0, 0.07), FLOWER_COLS[i % 6], 1.2);
      g.add(cyl(4, 0.015, 0.02, 0.4), T(tr.c[0] + Math.cos(a) * d, tr.y, tr.c[2] + Math.sin(a) * d), [0.15, 0.32, 0.2]);
    }
  }
  // Treppen (unsichtbar, bis die Melodie stimmt)
  const STEP = 0.45, RUN = 0.7;
  const stairs = [];
  for (let k = 0; k < 2; k++) {
    const a = TERR[k], b = TERR[k + 1];
    const n = Math.round((b.y - a.y) / STEP);
    const sg = new Geo();
    const cols = [];
    const z0 = a.c[2] - (k === 0 ? 7 : 6);
    for (let i = 0; i < n; i++) {
      const top = a.y + (i + 1) * STEP, z = z0 - i * RUN, x = Math.sin(i * 0.25) * 1.2;
      sg.add(BOX, T(x, top - 0.08, z, 0, 0, 0, 2.2, 0.16, RUN * 0.96), [0.75, 0.85, 1], 1.5);
      const c = { type: 'box', min: [x - 1.1, top - 0.5, z - RUN / 2], max: [x + 1.1, top, z + RUN / 2], disabled: true };
      scene.colliders.push(c);
      cols.push(c);
    }
    stairs.push({ d: scene.add(sg, { additive: true, unlit: true, alpha: 0 }), cols, open: false, a: 0 });
  }

  // Summende Blumen und Summsteine
  const flowers = [];
  const beds = TERR.map((tr, k) => {
    const set = [];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.3;
      const pos = [tr.c[0] + Math.cos(a) * 3, tr.y, tr.c[2] + Math.sin(a) * 3];
      const d = scene.add(flowerGeo(FLOWER_COLS[i]), { emiBoost: 1 });
      const f = { i, pos, d, glow: 0, bed: k };
      set.push(f);
      flowers.push(f);
      scene.interact({ pos: [pos[0], tr.y + 1.0, pos[2]], r: 0.5, range: 2.6, label: 'E – summen lassen', shared: true, use: () => press(k, i) });
    }
    // Summstein: spielt die Melodie vor
    g.add(cyl(7, 0.45, 0.6, 1.0), T(tr.c[0], tr.y, tr.c[2]), [0.42, 0.44, 0.5], 0, { jitter: 0.08 });
    g.add(sphere(6, 4), T(tr.c[0], tr.y + 1.05, tr.c[2], 0, 0, 0, 0.42, 0.2, 0.42), [0.5, 0.52, 0.58]);
    scene.cyl(tr.c[0], tr.c[2], 0.55, tr.y, tr.y + 1.1);
    scene.interact({ pos: [tr.c[0], tr.y + 1.1, tr.c[2]], r: 0.6, range: 2.8, label: 'E – dem Stein zuhören', shared: true, use: () => playMelody(k) });
    return { set, input: [], solved: k < 2 ? !!S.flags['r10_gate' + k] : !!S.flags.r10_gate2, play: null };
  });
  addThing(scene, game, [TERR[0].c[0], 1.1, TERR[0].c[2]], 'summstein');

  function playMelody(k) {
    const m = TERR[k].melody;
    beds[k].input = [];
    beds[k].play = { i: 0, t: 0.2 };
    game.toastOnce('r10stone', game.dialogue.get('room10.stone'));
    void m;
  }
  function press(k, i) {
    const bed = beds[k];
    const f = bed.set[i];
    f.glow = 1;
    game.sfx.flower(i);
    if (bed.solved) return;
    const m = TERR[k].melody;
    bed.input.push(i);
    const n = bed.input.length;
    if (bed.input[n - 1] !== m[n - 1]) {
      bed.input = [];
      setTimeout(() => game.sfx.tone(180, 0.6, 0.05, 'triangle', 0.5), 250);
      game.hud.toast(game.dialogue.get('room10.wrong'), 2.5);
      return;
    }
    if (n === m.length) {
      bed.solved = true;
      S.flags['r10_gate' + k] = true;
      game.persist();
      setTimeout(() => { game.sfx.chime(); game.hud.toast(game.dialogue.get(k < 2 ? 'room10.open' : 'room10.moonOpen'), 4); }, 500);
      // Regie: Der Garten blüht in Licht und Klang auf
      game.director.rausch(0.35 + k * 0.2, 25 + k * 10);
      game.director.stinger('awe');
    }
  }

  // Der Mond: ein Loch im Himmel
  const MOON = [0, 70, -60];
  const moon = new Geo();
  moon.add(disc(40), T(0, 0, 0, 0, 0, 0, 9, 1, 9), [0.02, 0.02, 0.05]);
  moon.add(torus(9, 0.7, 40, 6), T(0, 0, 0), [1, 0.97, 0.85], 3);
  for (let i = 0; i < 30; i++) { const a = rand() * 6.28, d = rand() * 7.5; moon.add(sphere(4, 2), T(Math.cos(a) * d, 0.3, Math.sin(a) * d, 0, 0, 0, 0.12), [0.9, 0.9, 1], 3); }
  scene.add(moon, { model: T(MOON[0], MOON[1], MOON[2], 0.12, 0, 0), unlit: true });
  const beamD = scene.add(new Geo().add(cyl(18, 2.2, 3.2, MOON[1] - TERR[2].y, false), null, [0.95, 0.95, 1]), { model: T(TERR[2].c[0], TERR[2].y, TERR[2].c[2]), additive: true, unlit: true, alpha: 0 });

  // Das Innere des Mondes
  const inner = new Geo(rand);
  inner.add(cyl(32, 9, 9, 0.4), T(0, MOON_Y - 0.4, 0), [0.85, 0.85, 0.9], 0.5);
  scene.cyl(0, 0, 9, MOON_Y - 1, MOON_Y);
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    inner.add(BOX, T(Math.cos(a) * 9.2, MOON_Y + 3, Math.sin(a) * 9.2, 0, -a, 0, 0.4, 6, 2.6), [0.8, 0.82, 0.9], 0.6, { jitter: 0.08 });
  }
  for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; scene.cyl(Math.cos(a) * 9.4, Math.sin(a) * 9.4, 1.4, MOON_Y, MOON_Y + 6); }
  for (let i = 0; i < 40; i++) inner.add(sphere(4, 3), T((rand() - 0.5) * 14, MOON_Y + 0.05, (rand() - 0.5) * 14, 0, 0, 0, 0.3 + rand() * 0.6, 0.04, 0.3 + rand() * 0.6), [0.6, 0.62, 0.7]);
  inner.add(disc(18), T(0, MOON_Y + 0.02, 3, 0, 0, 0, 2.6, 1, 2.6), [0.95, 0.98, 1], 2);
  scene.add(inner, {});

  // Ziffer 10 im Mond
  const digitPos = [0, MOON_Y + 1.5, -3];
  const digit = addDigit(scene, kit, 10, digitPos, ['#2a2a50', '#ffffff'], 'cool', 0.35);
  const digitAvailable = () => !S.carrying && !S.clockDigits.includes(10);
  scene.interact({ pos: digitPos, r: 0.7, range: 2.8, label: `E – Ziffer ${digitText(10)} nehmen`, enabled: digitAvailable, use: () => game.takeDigit(10, game.dialogue.get('room10.digitTake'), 'fallUp') });
  addReturnSpot(scene, game, 10, digitPos);
  const toGarden = () => game.transition.run(() => game.placeAt({ pos: [0, 0, 6], yaw: 0 }), 1.4);
  scene.interact({ pos: [0, MOON_Y + 0.6, 3], r: 1.2, range: 3, label: () => game.dialogue.get('room10.fallBack'), use: toGarden });

  // Ausgangstür
  exitDoorGeo(g, (x, y, z, rx, ry, rz, sx, sy, sz) => T(-4 + x, y, 9 + z, rx, ry, rz, sx, sy, sz));
  scene.interact({ pos: [-4, 1.3, 9], r: 0.8, range: 2.6, label: 'E – aufwachen', use: () => game.wake('door') });
  for (const sx of [-0.7, 0.7]) scene.cyl(-4 + sx, 9, 0.14, 0, 2.6);

  // Fallstelle unter der zweiten Terrasse (nach der Ziffer: an ihrer Unterseite liegt etwas)
  const fall = addFallSpot(scene, game, g, [3.5, 0, -35]);
  scene.add(g, {});

  // Fundstücke
  const items = addItems(scene, game, 10, {
    r10_tau: [-1.5, 0.6, 3],
    r10_gießkanne: [12, 0.5, -2],
    r10_krawatte: [19.5, 0.4, 7.5],
    r10_notenblatt: [TERR[0].c[0] + 1.2, 1.3, TERR[0].c[2] + 0.4],
    r10_schaukel: [-20, 1.0, -30],
    r10_blüte: [2.5, 9.7, -36],
    r10_summen: [-2.2, 18.7, -60],
    r10_mondsplitter: [4, MOON_Y + 0.6, -2],
    r10_sehnsucht: [-5, MOON_Y + 0.8, 1],
    r10_unterseite: [3.5, 6.4, -35],
  }, kit, rand, (pos, it) => it.id !== 'r10_unterseite' || game.player.flipped);

  const nightRand = game.nightRand();
  const spots = [];
  for (let i = 0; i < 24; i++) { const a = nightRand() * 6.28, d = 3 + nightRand() * 30; spots.push([Math.cos(a) * d, 0.8, -10 + Math.sin(a) * d]); }
  spots.push([0, 9.8, -30], [0, 18.8, -56], [3, MOON_Y + 0.8, 4]);
  const sand = addSand(scene, game, spots, rand);

  const inMoon = () => game.player.feetWorld()[1] > MOON_Y - 50;
  scene.env = () => inMoon() ? {
    fog: { color: [0.75, 0.78, 0.9], near: 12, far: 40 },
    light: { dir: [0.1, -1, 0.1], color: [0.6, 0.62, 0.75], skyAmb: [0.7, 0.72, 0.85], groundAmb: [0.5, 0.5, 0.6] },
    sky: { zenith: [0.9, 0.92, 1], horizon: [0.8, 0.82, 0.92], nadir: [0.7, 0.72, 0.8], sunDir: [0, 1, 0], sunCol: [1, 1, 1], stars: 0 },
    points: [{ pos: [0, MOON_Y + 2.5, -3], color: [0.8, 0.85, 1.1], range: 10 }],
  } : {
    fog: { color: [0.05, 0.08, 0.16], near: 18, far: 85 },
    light: { dir: [0.0, -0.75, 0.66], color: [0.45, 0.5, 0.75], skyAmb: [0.22, 0.26, 0.4], groundAmb: [0.08, 0.12, 0.12] },
    sky: { zenith: [0.02, 0.03, 0.09], horizon: [0.08, 0.12, 0.25], nadir: [0.02, 0.04, 0.06], sunDir: [0, 0.74, -0.67], sunCol: [0, 0, 0], stars: 1.2 },
    points: [
      { pos: [TERR[0].c[0], 2.2, TERR[0].c[2]], color: [0.6, 0.6, 1.0], range: 9 },
      { pos: [TERR[1].c[0], TERR[1].y + 2, TERR[1].c[2]], color: [0.6, 0.6, 1.0], range: 10 },
      { pos: [TERR[2].c[0], TERR[2].y + 2, TERR[2].c[2]], color: [0.8, 0.8, 1.1], range: 12 },
      { pos: [16, 1.5, 4], color: [0.3, 0.5, 0.9], range: 8 },
    ],
  };

  scene.onEnter = () => game.toastOnce('r10enter', game.dialogue.get('room10.enter'));
  scene.spawn = { pos: [0, 0, 6], yaw: 0 };

  let beamT = 0;
  scene.update = (dt, t, cam) => {
    const pl = game.player;
    const f = pl.feetWorld();
    const rm = S.settings.reduceMotion;
    fish.update(t, f, rm, true, game.fleeing());

    // Melodie vorspielen
    for (let k = 0; k < 3; k++) {
      const bed = beds[k];
      if (bed.play) {
        bed.play.t -= dt;
        if (bed.play.t <= 0) {
          const m = TERR[k].melody;
          const i = m[bed.play.i];
          bed.set[i].glow = 1;
          game.sfx.flower(i, 0.8);
          bed.play.i++;
          bed.play.t = 0.75;
          if (bed.play.i >= m.length) bed.play = null;
        }
      }
      for (const fl of bed.set) {
        fl.glow = Math.max(0, fl.glow - dt * 1.4);
        const s = 1 + fl.glow * 0.35;
        compose(fl.d.model, fl.pos[0], fl.pos[1], fl.pos[2], rm ? 0 : Math.sin(t * 0.9 + fl.i) * 0.05, t * 0.2 + fl.i, 0, s);
        fl.d.emiBoost = 1 + fl.glow * 3 + (bed.solved ? 0.4 : 0);
      }
    }
    // Treppen erscheinen
    for (let k = 0; k < 2; k++) {
      const st = stairs[k];
      const open = beds[k].solved;
      st.a += ((open ? 0.55 : 0) - st.a) * Math.min(1, dt * 1.5);
      st.d.alpha = st.a + (open ? Math.sin(t * 2) * 0.05 : 0);
      st.d.visible = st.a > 0.01;
      if (open !== st.open) { st.open = open; for (const c of st.cols) c.disabled = !open; }
    }
    // Mondlicht über der dritten Terrasse
    const moonOpen = beds[2].solved;
    beamD.alpha = moonOpen ? 0.14 + Math.sin(t * 1.3) * 0.04 : 0;
    beamD.visible = moonOpen;
    if (moonOpen && f[1] < MOON_Y - 50 && Math.hypot(f[0] - TERR[2].c[0], f[2] - TERR[2].c[2]) < 2.2 && f[1] > TERR[2].y - 0.5 && !game.transition.busy) {
      beamT += dt;
      pl.floatUp = 0.25;
      game.toastOnce('r10beam', game.dialogue.get('room10.beam'));
      if (beamT > 1.8) {
        beamT = 0;
        game.transition.run(() => { game.placeAt({ pos: [0, MOON_Y, 6], yaw: 0 }); game.toastOnce('r10moon', game.dialogue.get('room10.inMoon')); }, 1.6);
      }
    } else beamT = 0;
    // Aus dem Mond gefallen: zurück in den Garten
    if (f[1] > MOON_Y - 50 && f[1] < MOON_Y - 20) game.placeAt({ pos: [0, 0, 6], yaw: 0 });

    digit.visible = digitAvailable() || (S.returnDigit === 10 && S.carrying === 10);
    digit.update(t);
    fall.update(t);
    items.update(t);
    sand.update(t, pl.toWorld([pl.pos[0], pl.pos[1] + 0.9, pl.pos[2]]));
    faceBillboards(scene, cam);
    if (f[1] < 100) wrapPlayer(pl, WRAP);
  };
  return scene;
}
