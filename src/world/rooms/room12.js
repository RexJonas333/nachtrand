// Zimmer 12 – Lobby-Himmel (Erinnerung: alles zusammen).
// Das ganze Hotel hängt kopfüber über einem Wolkenmeer. Die Kronleuchter wachsen nach oben,
// der Tresen liegt in der Ferne. Regel: Die Regeln der anderen Zimmer kehren abschnittsweise wieder.
// A Ebbe (Zimmer 4) · B Blinzeln (Zimmer 5) · C Spiegel/oben (Zimmer 2) · D Nicht rennen (Zimmer 11) · E Schleife (Zimmer 8)
// Am Ende: der umgedrehte Tresen. Wer nach oben fällt, steht davor wie in der Lobby. Darin: die Ziffer 12.
import { Geo, BOX, cyl, cone, sphere, torus, QUAD } from '../../core/geometry.js';
import { T, compose } from '../../core/math.js';
import { mulberry32 } from '../../core/rng.js';
import { drawSign, drawNightWindow } from '../../core/textures.js';
import { Scene } from '../scene.js';
import { kitTextures, addItems, addSand, addDigit, exitDoorGeo, faceBillboards, addReturnSpot, addThing, addFallSpot, digitText } from '../roomKit.js';

const CARPET = [0.42, 0.08, 0.12], GOLD = [0.8, 0.6, 0.28], WOOD = [0.27, 0.15, 0.09], PLUM = [0.12, 0.08, 0.14];
const CEIL = 7;   // Höhe des umgedrehten Lobbybodens über dem Weg
// Abschnitte (Start-z, Ende-z) und Rücksetzpunkte
const SEC = { A: [-10, -32], B: [-40, -62], C: [-70, -96], D: [-104, -126], E: [-132, -148], F: [-152, -190] };
const CHECK = [[0, 2], [-36, -36], [-66, -66], [-100, -100], [-129, -129], [-150, -150]];

export function buildRoom12(game) {
  const r = game.renderer;
  const scene = new Scene(r, 'room12');
  scene.music = 'room12';
  scene.drainsClarity = true;
  const rand = mulberry32(1212);
  const g = new Geo(rand);
  const kit = kitTextures(scene);
  const S = game.save;

  // Läufer als Wege (nur dort, wo festes Land ist)
  const walk = (z0, z1, w = 6) => {
    const zc = (z0 + z1) / 2, len = Math.abs(z1 - z0);
    g.add(BOX, T(0, -0.3, zc, 0, 0, 0, w, 0.6, len), WOOD);
    g.add(BOX, T(0, 0.01, zc, 0, 0, 0, w - 0.6, 0.02, len), CARPET);
    for (const s of [-1, 1]) g.add(BOX, T(s * (w / 2 - 0.45), 0.02, zc, 0, 0, 0, 0.08, 0.02, len), GOLD, 0.2);
    scene.box(-w / 2, -0.6, Math.min(z0, z1), w / 2, 0, Math.max(z0, z1));
  };
  walk(6, SEC.A[0]);
  walk(-20, -22.5, 5);             // Insel mitten in der Ebbe
  walk(SEC.A[1], SEC.B[0]);
  walk(-50, -52, 5);               // Insel mitten im Blinzeln
  walk(SEC.B[1], SEC.D[1]);        // Spiegelwand und Nicht-rennen-Brücke liegen auf festem Weg
  walk(SEC.D[1], SEC.F[1], 8);

  // Ein umgedrehter Kronleuchter wächst nach oben (Deko)
  const chandelier = (x, y, z, s) => {
    g.add(cyl(5, 0.03 * s, 0.03 * s, 1.2 * s), T(x, y, z), GOLD);
    g.add(torus(0.9 * s, 0.05 * s, 18, 5), T(x, y + 1.2 * s, z), GOLD, 0.3);
    g.add(torus(0.5 * s, 0.04 * s, 14, 5), T(x, y + 1.6 * s, z), GOLD, 0.3);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      g.add(sphere(5, 4), T(x + Math.cos(a) * 0.9 * s, y + 1.05 * s, z + Math.sin(a) * 0.9 * s, 0, 0, 0, 0.05 * s, 0.08 * s, 0.05 * s), [1, 0.8, 0.5], 3.5);
    }
  };
  chandelier(-2.4, 0, 3, 1.2);
  chandelier(2.6, 0, -36, 1.4);
  chandelier(-2.6, 0, -66, 1.4);
  chandelier(0, 0, -168, 3.2);

  // Das Hotel über dir, kopfüber: Fassaden mit Fenstern, die nach unten zeigen
  const winTex = scene.tex(drawNightWindow(256, 512, 12));
  const hg = new Geo(rand);
  for (let i = 0; i < 14; i++) {
    const x = (rand() - 0.5) * 120, z = -20 - rand() * 200, w = 10 + rand() * 18, h = 14 + rand() * 30;
    if (Math.abs(x) < 14) continue;
    const y = 45 + rand() * 30;
    hg.add(BOX, T(x, y - h / 2, z, 0, rand(), 0, w, h, w * 0.7), [0.3, 0.16, 0.2], 0, { jitter: 0.05 });
    hg.add(cone(4, w * 0.75, 7), T(x, y - h, z, Math.PI, Math.PI / 4, 0), [0.18, 0.1, 0.12]);
    for (let k = 0; k < 6; k++) hg.add(BOX, T(x + (rand() - 0.5) * w * 0.8, y - 3 - rand() * (h - 6), z + w * 0.35 + 0.05, 0, 0, 0, 1, 1.6, 0.05), [1, 0.82, 0.5], 1.8);
  }
  scene.add(hg, {});
  void winTex;

  // Wolkenmeer
  const cg = new Geo(rand);
  for (let i = 0; i < 90; i++) {
    const x = (rand() - 0.5) * 220, z = 40 - rand() * 280, s = 5 + rand() * 10;
    cg.add(sphere(9, 5), T(x, -9 - rand() * 4, z, 0, 0, 0, s * 1.6, s * 0.45, s), [0.92, 0.9, 0.98], 0.25, { jitter: 0.06 });
  }
  const clouds = scene.add(cg, { wobble: 0.4 });

  // ---------- Abschnitt A: Ebbe (Zimmer 4) ----------
  const tideG = new Geo(rand);
  const tideCols = [];
  const cushion = (z) => {
    tideG.add(BOX, T(0, -0.25, z, 0, 0.05 * (rand() - 0.5), 0, 3.2, 0.5, 3.2), [0.5, 0.15, 0.3], 0.1, { jitter: 0.08 });
    tideG.add(sphere(6, 3), T(0, 0.05, z, 0, 0, 0, 1.2, 0.1, 1.2), [0.6, 0.2, 0.38]);
    const c = { type: 'box', min: [-1.6, -0.5, z - 1.6], max: [1.6, 0, z + 1.6] };
    scene.colliders.push(c); tideCols.push(c);
  };
  for (const z of [-12.5, -16, -26, -29.5]) cushion(z);
  const tideD = scene.add(tideG, { transparent: true, alpha: 1 });

  // ---------- Abschnitt B: Blinzeln (Zimmer 5) ----------
  const blinkSets = [0, 1].map((set) => {
    const bg = new Geo(rand);
    const cols = [];
    const zs = set === 0 ? [-42.5, -46, -49] : [-53.5, -57, -60];
    for (const z of zs) {
      bg.add(BOX, T(0, -0.15, z, 0, 0, 0, 2.6, 0.3, 3), set === 0 ? [0.35, 0.55, 0.85] : [0.85, 0.55, 0.35], 0.3);
      const c = { type: 'box', min: [-1.3, -0.3, z - 1.5], max: [1.3, 0, z + 1.5] };
      scene.colliders.push(c); cols.push(c);
    }
    return { d: scene.add(bg, { transparent: true, alpha: 1 }), cols };
  });
  let blinkState = 0;
  scene.onBlink = () => {
    blinkState = 1 - blinkState;
    game.blinkFx();
    game.sfx.blink();
    game.toastOnce('r12blink', game.dialogue.get('room12.blink'));
  };

  // ---------- Abschnitt C: oben weiter (Zimmer 2) ----------
  g.add(BOX, T(0, CEIL + 0.2, -83, 0, 0, 0, 6, 0.4, 24), WOOD);
  for (let z = -95; z < -71; z += 0.4) g.add(BOX, T(0, CEIL - 0.01, z, 0, 0, 0, 6, 0.02, 0.36), [0.32, 0.18, 0.11], 0, { jitter: 0.1 });
  scene.box(-3, CEIL, -95, 3, CEIL + 0.4, -71);
  g.add(BOX, T(0, 2.5, -83, 0, 0, 0, 7, 5.0, 0.4), [0.09, 0.2, 0.16]);
  scene.box(-3.5, 0, -83.2, 3.5, 5.0, -82.8);
  // ein umgedrehtes Sofa an der Decke
  g.add(BOX, T(0, CEIL - 0.25, -90, 0, 0, 0, 3.2, 0.32, 0.9), [0.34, 0.09, 0.24]);
  const fallC = addFallSpot(scene, game, g, [0, 0, -77]);

  // ---------- Abschnitt D: Nicht rennen (Zimmer 11) ----------
  const stretch = [];
  for (let k = 0; k < 11; k++) stretch.push(scene.add(new Geo().add(BOX, T(0, 0.025, 0, 0, 0, 0, 5.2, 0.02, 0.18), [0.9, 0.92, 0.95], 1.2), {}));

  // ---------- Abschnitt E: Schleife (Zimmer 8) ----------
  g.add(torus(3.6, 0.25, 24, 6, Math.PI), T(0, 0, -139, Math.PI / 2, 0, 0), GOLD, 0.6);

  // ---------- Abschnitt F: der umgedrehte Tresen ----------
  g.add(BOX, T(0, CEIL + 0.25, -170, 0, 0, 0, 16, 0.5, 32), WOOD);
  for (let z = -185; z < -155; z += 0.4) g.add(BOX, T(0, CEIL - 0.01, z, 0, 0, 0, 16, 0.02, 0.36), [0.3, 0.17, 0.1], 0, { jitter: 0.1 });
  scene.box(-8, CEIL, -186, 8, CEIL + 0.5, -154);
  // Der Tresen hängt von oben herab (aus Sicht der Decke steht er ganz normal)
  g.add(BOX, T(0, CEIL - 0.55, -180, 0, 0, 0, 6, 1.1, 0.8), WOOD);
  g.add(BOX, T(0, CEIL - 1.14, -180, 0, 0, 0, 6.2, 0.08, 0.95), [0.82, 0.79, 0.74]);
  for (let x = -2.5; x <= 2.5; x += 1.0) g.add(BOX, T(x, CEIL - 0.55, -179.59, 0, 0, 0, 0.6, 0.8, 0.02), [0.24, 0.13, 0.08]);
  scene.box(-3.1, CEIL - 1.18, -180.5, 3.1, CEIL, -179.5);
  g.add(BOX, T(0, CEIL - 4.7, -184.9, 0, 0, 0, 3, 3, 0.1), [0.15, 0.09, 0.06]);
  g.add(torus(1.45, 0.08, 32, 6), T(0, CEIL - 4.7, -184.8, Math.PI / 2, 0, 0), GOLD, 0.2);
  g.add(BOX, T(0, CEIL - 3.5, -185.6, 0, 0, 0, 16, 7, 0.4), [0.09, 0.2, 0.16]);
  scene.box(-8, 0, -186, 8, CEIL, -185.4);
  const fallF = addFallSpot(scene, game, g, [-4, 0, -174]);
  // Hinweisschilder
  const signs = [['Zimmer 4', 'Ebbe', SEC.A[0] + 2], ['Zimmer 5', 'Blinzeln', SEC.B[0] + 2], ['Zimmer 2', 'oben weiter', SEC.C[0] + 2], ['Zimmer 11', 'Bitte nicht rennen', SEC.D[0] + 2], ['Zimmer 8', 'Zurückschauen', SEC.E[0] + 4]];
  for (const [a, b, z] of signs) {
    const tx = scene.tex(drawSign([a, b], { w: 256, h: 160, bg: '#2a1a0f', border: '#d8b56c', sizes: [52, 32], color: '#f2d79c', glow: '#ffcf7a' }));
    scene.add(new Geo().add(QUAD, T(-2.6, 1.9, z, 0, 0.4, 0, 1.0, 0.62, 1), [1, 1, 1]), { tex: tx, unlit: true });
    g.add(cyl(5, 0.04, 0.04, 1.6), T(-2.6, 0, z - 0.05), GOLD);
  }
  // Ausgangstür am Anfang
  exitDoorGeo(g, (x, y, z, rx, ry, rz, sx, sy, sz) => T(x, y, 5.5 + z, rx, ry, rz, sx, sy, sz));
  scene.interact({ pos: [0, 1.3, 5.5], r: 0.8, range: 2.6, label: 'E – aufwachen', use: () => game.wake('door') });
  for (const sx of [-0.7, 0.7]) scene.cyl(sx, 5.5, 0.14, 0, 2.6);
  addThing(scene, game, [2.6, 1.6, -36], 'kronleuchter');
  scene.add(g, {});

  // Ziffer 12 hinter dem umgedrehten Tresen (nur von oben zu erreichen)
  const digitPos = [0, CEIL - 1.5, -182];
  const digit = addDigit(scene, kit, 12, digitPos, ['#4a1a10', '#ffe0a0'], 'warm', 0.35);
  const digitAvailable = () => !S.carrying && !S.clockDigits.includes(12);
  scene.interact({ pos: digitPos, r: 0.7, range: 2.8, label: `E – Ziffer ${digitText(12)} nehmen`, enabled: () => digitAvailable() && game.player.flipped, use: () => game.takeDigit(12, game.dialogue.get('room12.digitTake')) });
  addReturnSpot(scene, game, 12, digitPos, () => game.player.flipped);

  const items = addItems(scene, game, 12, {
    r12_knopf: [1.8, 0.6, 2],
    r12_kissen: [0, 0.7, -21],
    r12_glühbirne: [0, 0.7, -51],
    r12_sofafeder: [0, CEIL - 0.9, -90.5],
    r12_schild: [-2.2, 0.6, -110],
    r12_schleife: [2, 0.6, -145],
    r12_wolke: [3.5, 0.7, -160],
    r12_glocke: [2.6, CEIL - 1.4, -181],
    r12_schlüssel: [-2.6, CEIL - 0.9, -176],
    r12_alles: [0, 6.5, -168],
  }, kit, rand, (pos, it) => (pos[1] > 4 && it.id !== 'r12_alles' ? game.player.flipped : true));

  const nightRand = game.nightRand();
  const spots = [];
  for (let i = 0; i < 22; i++) {
    const z = -nightRand() * 185;
    if ((z < SEC.A[0] && z > SEC.A[1]) || (z < SEC.B[0] && z > SEC.B[1])) continue;
    spots.push([(nightRand() - 0.5) * 4, 0.8, z]);
  }
  const sand = addSand(scene, game, spots, rand);

  scene.env = () => ({
    fog: { color: [0.78, 0.74, 0.86], near: 30, far: 140 },
    light: { dir: [0.3, -0.8, -0.4], color: [0.9, 0.82, 0.78], skyAmb: [0.55, 0.52, 0.62], groundAmb: [0.5, 0.48, 0.55] },
    sky: { zenith: [0.32, 0.36, 0.6], horizon: [0.95, 0.8, 0.78], nadir: [0.92, 0.88, 0.96], sunDir: [0.1, -0.3, -0.95], sunCol: [1.0, 0.85, 0.7], stars: 0.3 },
    points: [
      { pos: [0, 3, game.cam.pos[2] - 6], color: [1.0, 0.8, 0.55], range: 14 },
      { pos: [0, 5, -170], color: [1.2, 0.85, 0.5], range: 20 },
    ],
  });

  scene.onEnter = () => game.toastOnce('r12enter', game.dialogue.get('room12.enter'));
  scene.spawn = { pos: [0, 0, 3], yaw: 0 };

  const respawn = (f) => {
    let cp = CHECK[0];
    for (const c of CHECK) if (f[2] <= c[0] + 1) cp = c;
    if (game.fallUpActive) game.fallUpActive = false;
    game.placeAt({ pos: [0, 0, cp[1]], yaw: 0 });
    game.post.params.flash = 0.6;
    game.hud.toast(game.dialogue.get('room12.fell'), 2.5);
  };

  let loopPrev = null;
  scene.update = (dt, t, cam) => {
    const pl = game.player;
    const f = pl.feetWorld();
    const rm = S.settings.reduceMotion;
    compose(clouds.model, Math.sin(t * 0.02) * 6, rm ? 0 : Math.sin(t * 0.3) * 0.4, 0);

    // A: Ebbe alle 9 Sekunden (6 s Weg, 3 s Wolken)
    const ph = t % 9;
    const dry = ph < 6;
    for (const c of tideCols) c.disabled = !dry;
    tideD.alpha = dry ? (ph > 5 ? 1 - (ph - 5) * 0.7 : 1) : 0.08;
    if (f[2] < SEC.A[0] && f[2] > SEC.A[1]) game.toastOnce('r12tide', game.dialogue.get('room12.tide'));

    // B: zwei Plankenreihen, Q wechselt
    blinkSets.forEach((bs, k) => {
      const on = blinkState === k;
      for (const c of bs.cols) c.disabled = !on;
      bs.d.alpha += ((on ? 1 : 0.1) - bs.d.alpha) * Math.min(1, dt * 6);
    });

    // D: Wer rennt, wird zurückgeschoben (die Brücke dehnt sich)
    const inD = f[2] < SEC.D[0] && f[2] > SEC.D[1] && pl.onGround;
    const sp = Math.hypot(pl.vel[0], pl.vel[2]);
    let stretchK = 1;
    if (inD && sp > 5.4) {
      pl.pos[2] += 6.0 * dt;
      stretchK = 1.8;
      game.toastOnce('r12run', game.dialogue.get('room12.run'));
    }
    stretch.forEach((d, k) => compose(d.model, 0, 0, SEC.D[0] - 1 - k * 2 * stretchK, 0, 0, 0, 1, 1, stretchK));

    // E: Bogen. Wer vorwärts schaut, beginnt von vorn.
    const loopZ = -139;
    if (loopPrev !== null && loopPrev >= loopZ && f[2] < loopZ && !pl.flipped) {
      const fw = pl.forwardWorld();
      if (fw[2] < 0) {
        pl.pos[2] += 11;
        game.eyeSmooth = null;
        game.post.params.flash = 0.3;
        game.hud.toast(game.dialogue.get('room12.loop'), 3);
      } else game.toastOnce('r12loopOk', game.dialogue.get('room12.loopOk'));
    }
    loopPrev = pl.feetWorld()[2];

    // Ins Wolkenmeer gefallen: zurück zum Anfang des Abschnitts
    if (f[1] < -12 || f[1] > 40) respawn(f);

    digit.visible = digitAvailable() || (S.returnDigit === 12 && S.carrying === 12);
    digit.update(t);
    fallC.update(t);
    fallF.update(t);
    items.update(t);
    sand.update(t, pl.toWorld([pl.pos[0], pl.pos[1] + 0.9, pl.pos[2]]));
    faceBillboards(scene, cam);
  };
  return scene;
}
