// Zimmer 8 – Möbius-Autobahn (Erinnerung: Gewohnheit, Sog).
// Eine nächtliche Autobahn im All. Leere Autos mit laufendem Motor. Schilder: „Ausfahrt: gleich“.
// Regel: Das Zimmer ist eine Schleife. Ausfahren kann nur, wer in einer Runde etwas tut,
// das er in der vorigen nicht getan hat. Dahinter liegt die Ziffer 8. Danach: Mit Dingen reden.
import { Geo, BOX, cyl, sphere, QUAD } from '../../core/geometry.js';
import { T, compose } from '../../core/math.js';
import { mulberry32 } from '../../core/rng.js';
import { drawSign } from '../../core/textures.js';
import { Scene } from '../scene.js';
import { kitTextures, addItems, addSand, addDigit, exitDoorGeo, exitDoor, faceBillboards, addReturnSpot, addThing, addFallSpot, digitText } from '../roomKit.js';

const LEN = 200, W = 8, TUNNEL = 12;
const ASPHALT = [0.16, 0.16, 0.19];
// Besondere Taten (Laufen, Rennen und Springen zählen nicht – das tut jeder)
const SPECIAL = ['hupen', 'schild', 'dach', 'falsch', 'stehen', 'blinzeln', 'schweben', 'spulen'];

function carGeo(col) {
  const g = new Geo();
  g.add(BOX, T(0, 0.55, 0, 0, 0, 0, 1.9, 0.7, 4.2), col, 0, { jitter: 0.04 });
  g.add(BOX, T(0, 1.15, 0.2, 0, 0, 0, 1.7, 0.55, 2.2), col.map((v) => v * 0.85));
  g.add(BOX, T(0, 1.15, 0.2, 0, 0, 0, 1.72, 0.4, 2.0), [0.2, 0.3, 0.4], 0.15);
  for (const sx of [-0.65, 0.65]) {
    g.add(BOX, T(sx, 0.6, -2.11, 0, 0, 0, 0.4, 0.18, 0.04), [1, 0.95, 0.8], 3);
    g.add(BOX, T(sx, 0.65, 2.11, 0, 0, 0, 0.4, 0.15, 0.04), [1, 0.15, 0.1], 2);
    for (const sz of [-1.3, 1.3]) g.add(cyl(10, 0.33, 0.33, 0.25), T(sx * 1.45, 0.33, sz, 0, 0, Math.PI / 2), [0.06, 0.06, 0.07]);
  }
  return g;
}

function mobiusGeo(R = 40, w = 6, seg = 90) {
  const g = new Geo();
  const P = (u, v) => {
    const c = Math.cos(u), s = Math.sin(u), h = u / 2;
    return [(R + v * Math.cos(h)) * c, v * Math.sin(h), (R + v * Math.cos(h)) * s];
  };
  for (let i = 0; i < seg; i++) {
    const u0 = (i / seg) * Math.PI * 2, u1 = ((i + 1) / seg) * Math.PI * 2;
    const a = P(u0, -w), b = P(u1, -w), c = P(u1, w), d = P(u0, w);
    g.add({ v: [...a, ...b, ...c, ...a, ...c, ...d] }, null, i % 6 < 3 ? [0.75, 0.7, 0.95] : [0.95, 0.85, 0.6], 0.5);
  }
  return g;
}

export function buildRoom08(game) {
  const r = game.renderer;
  const scene = new Scene(r, 'room8');
  scene.music = 'room8';
  scene.drainsClarity = true;
  const rand = mulberry32(808);
  const g = new Geo(rand);
  const kit = kitTextures(scene);

  // Fahrbahn mit Tunneln an beiden Enden
  g.add(BOX, T(0, -0.25, -LEN / 2 + 5, 0, 0, 0, W * 2, 0.5, LEN + TUNNEL * 2 + 10), ASPHALT);
  scene.box(-W, -1, -LEN - TUNNEL, W, 0, TUNNEL + 10);
  for (let z = 8; z > -LEN - TUNNEL; z -= 6) for (const x of [-2.7, 2.7]) g.add(BOX, T(x, 0.01, z, 0, 0, 0, 0.15, 0.02, 3), [0.9, 0.9, 0.85], 0.4);
  for (const s of [-1, 1]) {
    g.add(BOX, T(s * (W - 0.1), 0.01, -LEN / 2, 0, 0, 0, 0.15, 0.02, LEN + TUNNEL * 2), [0.95, 0.85, 0.3], 0.4);
    g.add(BOX, T(s * W, 0.5, -LEN / 2, 0, 0, 0, 0.2, 0.3, LEN + TUNNEL * 2 + 10), [0.6, 0.62, 0.66], 0.1);
    scene.box(s * W - 0.2, 0, -LEN - TUNNEL - 10, s * W + 0.2, 1.0, TUNNEL + 10);
    for (let z = 0; z > -LEN; z -= 20) {
      g.add(cyl(6, 0.08, 0.1, 6), T(s * (W + 0.3), 0, z), [0.4, 0.42, 0.45]);
      g.add(BOX, T(s * (W - 0.6), 6, z, 0, 0, 0, 1.6, 0.15, 0.4), [0.4, 0.42, 0.45]);
      g.add(BOX, T(s * (W - 1.3), 5.88, z, 0, 0, 0, 0.6, 0.06, 0.3), [1, 0.85, 0.6], 3);
    }
  }
  // Tunnel am Anfang und Ende (hier wird unbemerkt umgesetzt)
  for (const zc of [TUNNEL / 2 + 1, -LEN - TUNNEL / 2]) {
    g.add(BOX, T(0, 3.6, zc, 0, 0, 0, W * 2 + 0.8, 0.4, TUNNEL), [0.22, 0.22, 0.26]);
    for (const s of [-1, 1]) g.add(BOX, T(s * (W + 0.2), 1.8, zc, 0, 0, 0, 0.4, 3.6, TUNNEL), [0.26, 0.26, 0.3]);
    for (let k = -2; k <= 2; k++) g.add(BOX, T(0, 3.35, zc + k * 2.4, 0, 0, 0, 1.2, 0.08, 0.3), [1, 0.7, 0.35], 2);
  }
  g.add(BOX, T(0, 1.8, TUNNEL + 1.2, 0, 0, 0, W * 2, 3.6, 0.3), [0.18, 0.18, 0.22]);
  scene.box(-W, 0, TUNNEL + 1, W, 4, TUNNEL + 1.4);
  // Eingangstür am Anfang des Tunnels: Aufwachen geht immer, auch mitten in der Schleife.
  exitDoor(scene, g, game, (x, y, z, rx, ry, rz, sx, sy, sz) => T(x, y, TUNNEL + 0.75 + z, rx, ry, rz, sx, sy, sz));
  // Ende der Schleife: Wand, die bei offener Ausfahrt verschwindet
  const endWall = scene.add(new Geo().add(BOX, T(0, 1.8, -LEN - TUNNEL - 0.2, 0, 0, 0, W * 2, 3.6, 0.3), [0.18, 0.18, 0.22]), {});
  scene.box(-W, 0, -LEN - TUNNEL - 0.4, W, 4, -LEN - TUNNEL);
  const endWallCol = scene.colliders[scene.colliders.length - 1];

  // Ausfahrt und Plattform (erst sichtbar, wenn sie offen ist)
  const ex = new Geo(rand);
  const EZ = -LEN - TUNNEL;
  for (let k = 0; k < 10; k++) {
    const z = EZ - 2 - k * 3, x = k * k * 0.18;
    ex.add(BOX, T(x, -0.25, z, 0, k * 0.04, 0, 8, 0.5, 3.2), ASPHALT);
    scene.box(x - 4, -1, z - 1.6, x + 4, 0, z + 1.6);
    ex.add(BOX, T(x - 4, 0.5, z, 0, k * 0.04, 0, 0.2, 0.3, 3.2), [0.6, 0.62, 0.66]);
  }
  const PX = 18, PZ = EZ - 36;
  ex.add(cyl(24, 7, 7, 0.5), T(PX, -0.5, PZ), [0.3, 0.3, 0.36]);
  scene.cyl(PX, PZ, 7, -1, 0);
  const exitSign = scene.tex(drawSign(['AUSFAHRT', 'jetzt'], { w: 512, h: 200, bg: '#0f5b2e', border: '#ffffff', sizes: [80, 36], color: '#ffffff' }));
  const exitSignD = scene.add(new Geo().add(QUAD, T(PX, 4.5, PZ + 6, 0, 0, 0, 3.4, 1.3, 1), [1, 1, 1]), { tex: exitSign, unlit: true });
  exitDoorGeo(ex, (x, y, z, rx, ry, rz, sx, sy, sz) => T(PX + 4 + x, y, PZ + z, rx, ry, rz, sx, sy, sz));
  const exitArea = scene.add(ex, {});
  for (const sx of [-0.7, 0.7]) scene.cyl(PX + 4 + sx, PZ, 0.14, 0, 2.6);

  // Schilder „Ausfahrt: gleich“
  const signTex = scene.tex(drawSign(['Ausfahrt', 'gleich'], { w: 512, h: 200, bg: '#0f5b2e', border: '#ffffff', sizes: [76, 50], color: '#ffffff' }));
  for (const z of [-30, -90, -150]) {
    scene.add(new Geo().add(QUAD, T(3, 5.2, z, 0, 0, 0, 4, 1.6, 1), [1, 1, 1]).add(QUAD, T(3, 5.2, z - 0.02, 0, Math.PI, 0, 4, 1.6, 1), [1, 1, 1]), { tex: signTex, unlit: true });
    g.add(BOX, T(0, 6.1, z, 0, 0, 0, W * 2, 0.25, 0.25), [0.4, 0.42, 0.45]);
  }
  // Lesbares Schild am Rand
  const readTex = scene.tex(drawSign(['Hinweis', 'Ausfahrt nur für Gäste,', 'die heute etwas Neues tun.'], { w: 512, h: 256, bg: '#1b2333', border: '#d8dde6', sizes: [44, 30], color: '#eef2f8' }));
  scene.add(new Geo().add(QUAD, T(W - 1.2, 1.9, -62, 0, -Math.PI / 2, 0, 2, 1, 1), [1, 1, 1]), { tex: readTex, unlit: true });
  g.add(cyl(5, 0.05, 0.05, 1.4), T(W - 1.2, 0, -62), [0.5, 0.5, 0.55]);
  // Möbiusband am Himmel
  const band = scene.add(mobiusGeo(), { model: T(0, 40, -100) });

  // Autos
  const carCols = [[0.62, 0.15, 0.15], [0.15, 0.3, 0.55], [0.85, 0.75, 0.3], [0.25, 0.45, 0.32], [0.7, 0.7, 0.75], [0.4, 0.2, 0.45]];
  const cars = [[-5.4, -20], [0, -46], [5.4, -70], [-5.4, -104], [0, -128], [5.4, -170]].map(([x, z], i) => {
    const d = scene.add(carGeo(carCols[i]), { model: T(x, 0, z) });
    scene.box(x - 0.95, 0, z - 2.1, x + 0.95, 0.9, z + 2.1);
    const roof = { type: 'box', min: [x - 0.85, 0.9, z - 0.9], max: [x + 0.85, 1.42, z + 1.3] };
    scene.colliders.push(roof);
    return { x, z, d, roof };
  });
  // Rastplatz im All, kopfüber über der Fahrbahn (Nach oben fallen)
  const REST = [0, 9, -118];
  g.add(BOX, T(REST[0], REST[1] + 0.2, REST[2], 0, 0, 0, 10, 0.4, 7), [0.3, 0.3, 0.34]);
  g.add(BOX, T(REST[0] - 3, REST[1] - 0.6, REST[2] + 1.5, 0, 0, 0, 1.6, 1.2, 0.8), [0.85, 0.2, 0.2], 0.2);
  g.add(BOX, T(REST[0] + 2.5, REST[1] - 0.4, REST[2] - 1.2, 0, 0, 0, 2.2, 0.08, 0.9), [0.5, 0.35, 0.2]);
  for (const x of [-3.5, 3.5]) g.add(BOX, T(REST[0] + x, REST[1] - 1.4, REST[2], 0, 0, 0, 0.12, 2.8, 0.12), [0.5, 0.5, 0.55]);
  g.add(BOX, T(REST[0], REST[1] - 2.8, REST[2], 0, 0, 0, 7.4, 0.3, 0.3), [0.6, 0.5, 0.15], 0.6);
  scene.box(REST[0] - 5, REST[1], REST[2] - 3.5, REST[0] + 5, REST[1] + 0.4, REST[2] + 3.5);
  const fallSpot = addFallSpot(scene, game, g, [REST[0] + 2, 0, REST[2] + 2]);
  scene.add(g, {});

  // ---------- Runden-Gedächtnis ----------
  let round = 1, exitOpen = false;
  let prev = new Set(), cur = new Set();
  let still = 0, wrong = 0;
  const act = (a) => { if (!cur.has(a)) cur.add(a); };
  cars.forEach((c, i) => scene.interact({
    pos: [c.x, 1.0, c.z], r: 1.3, range: 3.4, label: 'E – hupen',
    use: () => { game.sfx.honk(); setTimeout(() => game.sfx.honk(), 450); act('hupen'); game.toastOnce('r8honk', game.dialogue.get('room8.honk')); },
  }));
  scene.interact({ pos: [W - 1.2, 1.9, -62], r: 0.9, range: 3, label: 'E – lesen', use: () => { act('schild'); game.hud.toast(game.dialogue.get('room8.sign'), 4.5); } });
  addThing(scene, game, [cars[2].x, 0.8, cars[2].z], 'auto');

  // Ziffer 8 und Fundstücke
  const digitPos = [PX, 1.4, PZ];
  const digit = addDigit(scene, kit, 8, digitPos, ['#173a2a', '#ffffff'], 'cool', 0.3);
  const digitAvailable = () => !game.save.carrying && !game.save.clockDigits.includes(8);
  scene.interact({ pos: digitPos, r: 0.6, range: 2.8, label: `E – Ziffer ${digitText(8)} nehmen`, enabled: () => digitAvailable() && exitOpen, use: () => game.takeDigit(8, game.dialogue.get('room8.digitTake'), 'talk') });
  addReturnSpot(scene, game, 8, digitPos, () => exitOpen);
  scene.interact({ pos: [PX + 4, 1.3, PZ], r: 0.8, range: 2.6, label: 'E – aufwachen', use: () => game.wake('door') });
  const items = addItems(scene, game, 8, {
    r8_schluessel: [1.5, 0.5, 2],
    r8_kassette: [cars[1].x, 1.9, cars[1].z],
    r8_pylon: [-W + 1, 0.5, -100],
    r8_strafzettel: [W - 1.2, 0.8, -60.5],
    r8_scheinwerfer: [cars[4].x, 0.9, cars[4].z - 3],
    r8_postkarte: [-3, 0.9, -LEN - 4],
    r8_tacho: [cars[3].x, 1.9, cars[3].z],
    r8_fernlicht: [3, 0.9, -190],
    r8_ausfahrt: [6, 0.8, EZ - 20],
    r8_wiederholung: [PX - 1.5, 0.9, PZ + 1],
    r8_rastplatz: [REST[0] - 2.5, REST[1] - 0.8, REST[2] - 1],
  }, kit, rand, (pos, it) => (it.id === 'r8_rastplatz' ? game.player.flipped : it.id === 'r8_strafzettel' || it.id === 'r8_fernlicht' ? round >= 2 : pos[2] > EZ || exitOpen),
  { r8_strafzettel: () => round < 2, r8_fernlicht: () => round < 2, r8_ausfahrt: () => !exitOpen, r8_wiederholung: () => !exitOpen });

  const nightRand = game.nightRand();
  const spots = [];
  for (let i = 0; i < 26; i++) spots.push([(nightRand() - 0.5) * 12, 0.9, -nightRand() * LEN]);
  const sand = addSand(scene, game, spots, rand);

  scene.env = () => ({
    fog: { color: [0.05, 0.04, 0.1], near: 25, far: 110 },
    light: { dir: [0.2, -0.9, 0.3], color: [0.35, 0.36, 0.5], skyAmb: [0.22, 0.2, 0.3], groundAmb: [0.12, 0.1, 0.16] },
    sky: { zenith: [0.01, 0.01, 0.04], horizon: [0.12, 0.08, 0.22], nadir: [0.02, 0.01, 0.05], sunDir: [0.5, 0.2, -0.84], sunCol: [0.9, 0.8, 1.0], stars: 1.3 },
    points: [{ pos: [0, 5, game.cam.pos[2] - 8], color: [0.9, 0.7, 0.5], range: 22 }],
  });

  scene.onEnter = () => { game.toastOnce('r8enter', game.dialogue.get('room8.enter')); };
  scene.onBlink = () => act('blinzeln');
  scene.onRewind = () => act('spulen');

  // Regie: Hinter dir ein Scheinwerferpaar. Jede Runde ist es etwas näher. Es fährt nie.
  const lightsGeo = new Geo();
  for (const sx of [-0.7, 0.7]) lightsGeo.add(sphere(8, 5), T(sx, 0.7, 0, 0, 0, 0, 0.16, 0.12, 0.06), [1, 0.95, 0.8], 5);
  lightsGeo.add(BOX, T(0, 0.75, 0.6, 0, 0, 0, 1.9, 0.9, 1.2), [0.03, 0.03, 0.04]);
  const lights = scene.add(lightsGeo, {});
  lights.visible = false;
  const LIGHT_MIN = { sanft: 45, normal: 22, voll: 12 };
  scene.update = (dt, t, cam) => {
    const pl = game.player;
    const f = pl.feetWorld();
    compose(band.model, 0, 42, -100, 0.2, t * 0.03, 0.15);
    exitArea.visible = exitOpen;
    exitSignD.visible = exitOpen;
    endWall.visible = !exitOpen;
    endWallCol.disabled = exitOpen;

    // Taten dieser Runde
    const sp = Math.hypot(pl.vel[0], pl.vel[2]);
    if (pl.onGround && sp < 0.2 && !game.uiBlocking()) { still += dt; if (still > 5) act('stehen'); } else still = 0;
    if (pl.vel[2] > 2.5) { wrong += dt; if (wrong > 3) act('falsch'); } else wrong = 0;
    if (cars.some((c) => pl.groundCol === c.roof)) act('dach');
    if (pl.floating) act('schweben');

    // Rundenende im Tunnel
    if (f[2] < -LEN - TUNNEL / 2 && !exitOpen) {
      round++;
      const fresh = [...cur].filter((a) => SPECIAL.includes(a) && !prev.has(a));
      if (round > 2 && fresh.length) {
        exitOpen = true;
        game.sfx.gate();
        game.hud.toast(game.dialogue.get('room8.exit'), 4);
      } else {
        pl.pos[2] += LEN + TUNNEL + 1;   // Mitte Endtunnel → Mitte Starttunnel
        game.eyeSmooth = null;
        game.post.params.flash = 0.25;
        game.hud.toast(game.dialogue.get(round === 2 ? 'room8.round2' : 'room8.round3'), 3.5);
        if (round === 2) game.director.stinger('dread');
        if (round >= 3) game.toastOnce('r8hint', game.dialogue.get('room8.hint'));
        prev = cur;
        cur = new Set();
      }
    }
    // Scheinwerfer hinter dir, ab der zweiten Runde
    lights.visible = round >= 2 && !exitOpen;
    if (lights.visible) {
      const back = Math.max(LIGHT_MIN[game.save.settings.grusel] ?? 22, 90 - (round - 1) * 18);
      const lz = Math.min(f[2] + back, TUNNEL - 0.5);
      compose(lights.model, 2, 0, lz);
      lights.emiBoost = 0.85 + Math.sin(t * 1.7) * 0.15;
      game.director.pushTension(Math.min(0.6, 12 / back), 0.5);
    }
    // Ins All gefallen: zurück an den Anfang
    if (f[1] < -30) { pl.place([0, 0, 4], 0); game.post.params.flash = 0.5; }

    digit.visible = digitAvailable() && exitOpen;
    digit.update(t);
    fallSpot.update(t);
    items.update(t);
    sand.update(t, pl.toWorld([pl.pos[0], pl.pos[1] + 0.9, pl.pos[2]]));
    faceBillboards(scene, cam);
  };

  scene.spawn = { pos: [0, 0, 6], yaw: 0 };
  return scene;
}
