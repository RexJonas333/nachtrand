// Zimmer 1 – Der einzelne Turm.
// Salzwüste unter violettem Abendhimmel. Ein Leuchtturm, dessen Treppe nach unten in den Himmel führt.
// Regel: Wer länger als 2 Sekunden steil nach oben schaut, dessen Schwerkraft kippt.
// Unter der Welt ist Morgen. Dort hängt der Turm verkehrt herum, und an seiner Spitze wartet die Ziffer 1.
import { Geo, BOX, cyl, cone, sphere, torus, grid, disc, OCTA, QUAD } from '../../core/geometry.js';
import { T, compose, multiply, m4, mix3, smoothstep } from '../../core/math.js';
import { mulberry32 } from '../../core/rng.js';
import { drawGlyph, drawHalo } from '../../core/textures.js';
import { Scene, billboard } from '../scene.js';
import { Resident, buildSchattenmannGeo, schattenmannLines } from '../../npc/residents.js';
import { PLAYER } from '../../config.js';
import { addReturnSpot, addThing, addCapsule, digitText } from '../roomKit.js';

const TX = 0, TZ = -26;             // Turm
const RISE = 0.465, STEPS = 35, STEP_R = 4.3, STEP_DA = 0.33, STEP_A0 = Math.PI / 2;
const SLAB = 0.6;                   // Dicke der Welt
const WRAP_XZ = 150, WRAP_Y = 32;
const FLIPM = T(0, -SLAB, 0, 0, 0, Math.PI); // lokales "Unten-aufrecht" → Welt

// Unterseite: lokale aufrechte Koordinaten → Welt (x gespiegelt, y nach unten)
const U = (x, y, z) => [-x, -SLAB - y, z];
const uT = (...a) => multiply(new Float32Array(16), FLIPM, T(...a));

const SALT = [0.86, 0.84, 0.9];
const CORAL = [0.86, 0.43, 0.42];
const PALE_A = [0.84, 0.82, 0.96];
const PALE_B = [0.62, 0.57, 0.82];

const towerR = (y) => 3.0 - 0.05 * y;
const stepPos = (k) => {
  const a = STEP_A0 + (k - 1) * STEP_DA;
  return [TX + Math.cos(a) * STEP_R, k * RISE, TZ + Math.sin(a) * STEP_R];
};

export function buildRoom01(game) {
  const r = game.renderer;
  const scene = new Scene(r, 'room1');
  scene.music = 'room1';
  scene.drainsClarity = true;
  const rand = mulberry32(101);
  const top = new Geo(rand);
  const und = new Geo(rand);
  const blobs = new Geo(rand);

  // Unendliche Ebene (folgt dem Spieler, Muster ist an der Welt verankert)
  const planeTop = scene.add(new Geo().add(grid(340, 340, 4, 4), null, SALT), { pattern: 1 });
  const planeUnder = scene.add(new Geo().add(grid(340, 340, 4, 4), null, [0.74, 0.66, 0.82]), { pattern: 1 });
  scene.box(-1e4, -SLAB, -1e4, 1e4, 0, 1e4);

  // Kollisions-Helfer für die Unterseite (lokal aufrecht)
  const ubox = (x0, y0, z0, x1, y1, z1) => scene.box(-x1, -SLAB - y1, z0, -x0, -SLAB - y0, z1);
  const ucyl = (x, z, rr, y0, y1) => scene.cyl(-x, z, rr, -SLAB - y1, -SLAB - y0);

  // ---------- Der Turm (oben) ----------
  const buildTower = (g, colA, colB, isUnder) => {
    const M = (...a) => (isUnder ? uT(...a) : T(...a));
    for (let k = 0; k < 8; k++) {
      const y0 = k * 2;
      g.add(cyl(18, towerR(y0 + 2), towerR(y0), 2, false), M(TX, y0, TZ), k % 2 ? colB : colA, 0, { jitter: 0.02 });
      if (isUnder) ucyl(TX, TZ, towerR(y0), y0, y0 + 2);
      else scene.cyl(TX, TZ, towerR(y0), y0, y0 + 2);
    }
    // Tür am Fuß
    g.add(BOX, M(TX, 1.1, TZ + 2.95, 0, 0, 0, 1.0, 2.2, 0.12), [0.22, 0.13, 0.2]);
    // Galerie
    g.add(cyl(24, 3.5, 3.5, 0.3), M(TX, 16, TZ), isUnder ? [0.7, 0.66, 0.85] : [0.36, 0.3, 0.42]);
    if (isUnder) ucyl(TX, TZ, 3.5, 16, 16.3); else scene.cyl(TX, TZ, 3.5, 16, 16.3);
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * Math.PI * 2;
      g.add(cyl(4, 0.03, 0.03, 0.75), M(TX + Math.cos(a) * 3.4, 16.3, TZ + Math.sin(a) * 3.4), [0.3, 0.25, 0.35]);
    }
    g.add(torus(3.4, 0.035, 40, 4), M(TX, 17.05, TZ), [0.3, 0.25, 0.35]);
    // Stufen als schwebende Scheiben
    for (let k = 1; k <= STEPS; k++) {
      const [x, y, z] = stepPos(k);
      g.add(cyl(10, 0.65, 0.6, 0.22), M(x, y - 0.22, z), isUnder ? [0.8, 0.75, 0.92] : [0.88, 0.84, 0.9], 0.04, { jitter: 0.04 });
      if (isUnder) ucyl(x, z, 0.65, y - 0.22, y); else scene.cyl(x, z, 0.65, y - 0.22, y);
    }
  };
  buildTower(top, SALT, CORAL, false);
  // Laternenraum oben
  top.add(cyl(14, 1.6, 1.6, 2.0, false), T(TX, 16.3, TZ), [1, 0.86, 0.6], 0.75);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    top.add(BOX, T(TX + Math.cos(a) * 1.62, 17.3, TZ + Math.sin(a) * 1.62, 0, -a, 0, 0.06, 2.0, 0.12), [0.2, 0.16, 0.22]);
  }
  top.add(cone(14, 2.0, 1.4), T(TX, 18.3, TZ), [0.26, 0.2, 0.3]);
  top.add(cyl(6, 0.03, 0.05, 1.2), T(TX, 19.6, TZ), [0.26, 0.2, 0.3]);
  scene.cyl(TX, TZ, 1.6, 16.3, 18.3);

  // Lichtkegel des Leuchtturms
  const beamGeo = new Geo().add(cyl(14, 4.5, 0.35, 46, false), T(0, 0, 0, 0, 0, -Math.PI / 2), [1, 0.85, 0.6]);
  const beamMesh = scene.mesh(beamGeo);
  const beams = [0, Math.PI].map(() => scene.add(beamMesh, { additive: true, unlit: true, alpha: 0.07 }));
  const haloWarm = scene.tex(drawHalo(128, 'rgba(255,215,150,1)'));
  const haloCool = scene.tex(drawHalo(128, 'rgba(170,205,255,1)'));
  const haloRose = scene.tex(drawHalo(128, 'rgba(255,170,210,1)'));
  const haloGold = scene.tex(drawHalo(128, 'rgba(255,235,170,1)'));
  const quadMesh = scene.mesh(new Geo().add(QUAD, null, [1, 1, 1]));
  const lampHalo = scene.add(quadMesh, { tex: haloWarm, additive: true, unlit: true, alpha: 0.35, bb: { pos: [TX, 17.3, TZ], s: 9 } });

  // ---------- Der Turm (unten, verkehrt herum) ----------
  buildTower(und, PALE_A, PALE_B, true);
  // Laterne mit der Ziffer
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    und.add(cyl(5, 0.06, 0.06, 2.1), uT(TX + Math.cos(a) * 1.3, 16.3, TZ + Math.sin(a) * 1.3), [0.35, 0.3, 0.45]);
    ucyl(TX + Math.cos(a) * 1.3, TZ + Math.sin(a) * 1.3, 0.08, 16.3, 18.4);
  }
  und.add(cyl(16, 1.6, 1.6, 0.15), uT(TX, 18.4, TZ), [0.42, 0.38, 0.56]);
  und.add(cone(16, 1.9, 1.3), uT(TX, 18.55, TZ), [0.5, 0.45, 0.66]);
  und.add(sphere(8, 5), uT(TX, 19.95, TZ, 0, 0, 0, 0.12), [0.75, 0.85, 1], 2);

  // ---------- Requisiten oben ----------
  // Ausgangstür mitten im Salz
  const exitDoor = (g, isUnder) => {
    const M = (...a) => (isUnder ? uT(...a) : T(...a));
    for (const sx of [-0.7, 0.7]) g.add(BOX, M(sx, 1.25, 9, 0, 0, 0, 0.16, 2.5, 0.2), [0.3, 0.18, 0.12]);
    g.add(BOX, M(0, 2.55, 9, 0, 0, 0, 1.6, 0.18, 0.22), [0.3, 0.18, 0.12]);
    g.add(BOX, M(0, 1.2, 9, 0, 0, 0, 1.24, 2.38, 0.04), [1, 0.82, 0.62], 1.3);
    g.add(BOX, M(0, 0.02, 9, 0, 0, 0, 1.6, 0.04, 0.6), [0.42, 0.08, 0.12]);
    for (const sx of [-0.7, 0.7]) {
      if (isUnder) ucyl(sx, 9, 0.14, 0, 2.6); else scene.cyl(sx, 9, 0.14, 0, 2.6);
    }
    if (isUnder) ubox(-0.62, 0, 8.97, 0.62, 2.4, 9.03); else scene.box(-0.62, 0, 8.97, 0.62, 2.4, 9.03);
  };
  exitDoor(top, false);
  exitDoor(und, true);

  // Stuhl, der den Turm anstarrt
  {
    const cx = 7, cz = -10, ry = Math.atan2(TX - cx, TZ - cz);
    const W = [0.45, 0.28, 0.18];
    const m = (tx, ty, tz, sx, sy, sz) => T(cx + Math.cos(ry) * tx + Math.sin(ry) * tz, ty, cz - Math.sin(ry) * tx + Math.cos(ry) * tz, 0, ry, 0, sx, sy, sz);
    top.add(BOX, m(0, 0.46, 0, 0.48, 0.05, 0.46), W);
    for (const [lx, lz] of [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]]) top.add(BOX, m(lx, 0.22, lz, 0.04, 0.46, 0.04), W);
    top.add(BOX, m(0, 0.85, -0.21, 0.46, 0.7, 0.04), W);
    scene.box(cx - 0.32, 0, cz - 0.32, cx + 0.32, 0.5, cz + 0.32);
    blobs.add(disc(14), T(cx, 0.012, cz, 0, 0, 0, 0.45), [0, 0, 0]);
  }
  // Laterne, die niemandem leuchtet
  top.add(cyl(6, 0.06, 0.08, 3.2), T(-6, 0, 3), [0.12, 0.1, 0.14]);
  top.add(BOX, T(-6, 3.35, 3, 0, 0.6, 0, 0.32, 0.42, 0.32), [1, 0.82, 0.5], 2.4);
  top.add(cone(8, 0.3, 0.25), T(-6, 3.56, 3), [0.12, 0.1, 0.14]);
  scene.cyl(-6, 3, 0.12, 0, 3.4);
  blobs.add(disc(14), T(-6, 0.012, 3, 0, 0, 0, 0.6), [0, 0, 0]);
  // Flügel, halb im Salz versunken
  {
    const pm = (tx, ty, tz, sx, sy, sz, rx = 0, rz = 0) => multiply(new Float32Array(16), T(15, -0.35, -20, 0.12, 0.5, -0.18), T(tx, ty, tz, rx, 0, rz, sx, sy, sz));
    top.add(BOX, pm(0, 0.55, 0, 1.6, 0.38, 1.7), [0.06, 0.05, 0.07]);
    top.add(BOX, pm(0, 0.95, -0.2, 1.55, 0.04, 1.5, -0.55), [0.08, 0.06, 0.09]);
    top.add(BOX, pm(0, 0.72, 0.9, 1.5, 0.06, 0.22), [0.92, 0.9, 0.86]);
    for (let i = 0; i < 10; i++) top.add(BOX, pm(-0.65 + i * 0.145, 0.77, 0.86, 0.06, 0.04, 0.12), [0.05, 0.05, 0.06]);
    scene.box(14.0, 0, -21, 16.0, 0.9, -19);
    blobs.add(disc(16), T(15, 0.012, -20, 0, 0, 0, 1.4, 1, 1.2), [0, 0, 0]);
  }
  // Koffertreppe zur schwebenden Badewanne
  const suitcaseCols = [[0.45, 0.26, 0.16], [0.25, 0.3, 0.38], [0.5, 0.18, 0.2], [0.32, 0.36, 0.22], [0.55, 0.42, 0.28]];
  for (let i = 0; i < 5; i++) {
    const x = -7.5 - i * 1.0, z = -9 - i * 0.5, t = 0.5 * (i + 1);
    top.add(BOX, T(x, t - 0.13, z, 0, 0, 0, 0.82, 0.26, 0.56), suitcaseCols[i], 0, { jitter: 0.04 });
    top.add(BOX, T(x, t + 0.02, z, 0, 0, 0, 0.18, 0.05, 0.05), [0.8, 0.62, 0.3]);
    scene.box(x - 0.41, t - 0.26, z - 0.28, x + 0.41, t, z + 0.28);
    blobs.add(disc(10), T(x, 0.012, z, 0, 0, 0, 0.5, 1, 0.35), [0, 0, 0]);
  }
  const tubGeo = new Geo();
  tubGeo.add(cyl(18, 1, 0.88, 1), T(0, 0, 0, 0, 0, 0, 0.95, 0.62, 0.48), [0.96, 0.94, 0.92]);
  tubGeo.add(disc(18), T(0, 0.5, 0, 0, 0, 0, 0.86, 1, 0.42), [0.5, 0.7, 0.95], 0.9);
  for (const [fx, fz] of [[-0.7, -0.3], [0.7, -0.3], [-0.7, 0.3], [0.7, 0.3]]) tubGeo.add(sphere(5, 3), T(fx, -0.05, fz, 0, 0, 0, 0.09), [0.8, 0.62, 0.3]);
  const tub = scene.add(tubGeo, {});
  scene.box(-13.95, 2.2, -12.48, -12.05, 2.82, -11.52);
  blobs.add(disc(16), T(-13, 0.012, -12, 0, 0, 0, 1.0, 1, 0.55), [0, 0, 0]);

  // Salzkristalle oben
  const avoid = (x, z) => Math.hypot(x - TX, z - TZ) < 7 || Math.hypot(x + 9, z + 4) < 2.5 || Math.hypot(x, z - 9) < 3 || Math.hypot(x - 15, z + 20) < 3 || Math.hypot(x + 10, z + 10.5) < 4.5 || Math.hypot(x - 7, z + 10) < 2 || Math.hypot(x + 6, z - 3) < 2 || Math.hypot(x - 4.5, z + 15) < 2;
  for (let i = 0; i < 26; i++) {
    let x, z;
    do { const a = rand() * Math.PI * 2, d = 10 + rand() * 50; x = Math.cos(a) * d; z = -10 + Math.sin(a) * d; } while (avoid(x, z));
    let hmax = 0;
    for (let k = 0; k < 3 + Math.floor(rand() * 3); k++) {
      const h = 0.3 + rand() * 1.3;
      hmax = Math.max(hmax, h);
      top.add(cone(5, 0.12 + rand() * 0.12, h), T(x + (rand() - 0.5) * 0.7, 0, z + (rand() - 0.5) * 0.7, (rand() - 0.5) * 0.4, rand() * 3, (rand() - 0.5) * 0.4), [0.84, 0.88, 0.98], 0.1, { jitter: 0.06 });
    }
    if (hmax > 0.5) scene.cyl(x, z, 0.45, 0, hmax);
  }

  // Schwebende Insel – nur im Gleitflug von der Galerie erreichbar
  {
    const ix = TX, iz = TZ - 17, it = 13;
    top.add(cone(12, 2.6, 4.5), T(ix, it - 0.1, iz, Math.PI, 0, 0), [0.62, 0.55, 0.68], 0, { jitter: 0.08 });
    top.add(cyl(14, 2.7, 2.6, 0.12), T(ix, it - 0.12, iz), [0.45, 0.62, 0.42], 0, { jitter: 0.08 });
    top.add(cyl(6, 0.07, 0.1, 1.6), T(ix + 0.8, it, iz - 0.6), [0.32, 0.22, 0.2]);
    top.add(sphere(8, 6), T(ix + 0.8, it + 1.9, iz - 0.6, 0, 0, 0, 0.8), [0.95, 0.66, 0.78], 0.25);
    scene.cyl(ix, iz, 2.6, it - 0.6, it);
    blobs.add(disc(16), T(ix, 0.012, iz, 0, 0, 0, 2.4), [0, 0, 0]);
  }

  // ---------- Requisiten unten (lokal aufrecht) ----------
  // Tisch für zwei
  {
    const W = [0.4, 0.26, 0.17];
    und.add(BOX, uT(6, 0.73, -12, 0, 0, 0, 1.3, 0.05, 0.9), W);
    und.add(BOX, uT(6, 0.765, -12, 0, 0, 0, 1.4, 0.02, 1.0), [0.95, 0.94, 0.92]);
    for (const [lx, lz] of [[-0.55, -0.35], [0.55, -0.35], [-0.55, 0.35], [0.55, 0.35]]) und.add(BOX, uT(6 + lx, 0.36, -12 + lz, 0, 0, 0, 0.06, 0.72, 0.06), W);
    for (const [cx, full] of [[-0.35, true], [0.35, false]]) {
      und.add(cyl(8, 0.05, 0.04, 0.09), uT(6 + cx, 0.78, -12), [0.93, 0.9, 0.86]);
      if (full) und.add(disc(8), uT(6 + cx, 0.86, -12, 0, 0, 0, 0.045), [0.45, 0.25, 0.12], 0.5);
    }
    und.add(sphere(8, 5), uT(6, 0.86, -11.8, 0, 0, 0, 0.11, 0.09, 0.11), [0.9, 0.88, 0.95]);
    und.add(cyl(6, 0.018, 0.018, 0.16), uT(5.8, 0.78, -12.25), [0.95, 0.93, 0.85]);
    und.add(sphere(5, 4), uT(5.8, 0.98, -12.25, 0, 0, 0, 0.025, 0.04, 0.025), [1, 0.8, 0.45], 4);
    // Stuhl, ordentlich
    und.add(BOX, uT(6, 0.45, -12.75, 0, 0, 0, 0.45, 0.05, 0.45), W);
    und.add(BOX, uT(6, 0.85, -12.97, 0, 0, 0, 0.45, 0.7, 0.04), W);
    for (const [lx, lz] of [[-0.19, -0.19], [0.19, -0.19], [-0.19, 0.19], [0.19, 0.19]]) und.add(BOX, uT(6 + lx, 0.22, -12.75 + lz, 0, 0, 0, 0.04, 0.45, 0.04), W);
    // Stuhl, umgekippt
    und.add(BOX, uT(6.2, 0.24, -10.9, 1.3, 0.4, 0, 0.45, 0.05, 0.45), W);
    und.add(BOX, uT(6.2, 0.1, -10.5, 0, 0.4, 0, 0.45, 0.04, 0.7), W);
    und.add(BOX, uT(6, 0.01, -12, 0, 0, 0, 3.2, 0.02, 2.6), [0.55, 0.32, 0.4]);
    ubox(5.35, 0, -12.45, 6.65, 0.78, -11.55);
    ubox(5.75, 0, -13.0, 6.25, 0.5, -12.5);
  }
  // Stalagmiten (in der Welt hängen sie nach unten)
  const avoidU = (x, z) => Math.hypot(x - TX, z - TZ) < 7 || Math.hypot(x, z - 9) < 3 || Math.hypot(x - 6, z + 12) < 3.2;
  for (let i = 0; i < 80; i++) {
    let x, z;
    do { const a = rand() * Math.PI * 2, d = 7 + rand() * 55; x = Math.cos(a) * d; z = -10 + Math.sin(a) * d; } while (avoidU(x, z));
    const h = 0.3 + rand() * rand() * 3.2, rr = 0.12 + h * 0.08;
    und.add(cone(6, rr, h), uT(x, 0, z, (rand() - 0.5) * 0.2, rand() * 3, (rand() - 0.5) * 0.2), [0.86, 0.8, 0.94], 0.12, { jitter: 0.07 });
    if (h > 0.6) ucyl(x, z, rr * 0.8, 0, h * 0.8);
  }
  // Schwebende Papierlaternen (driften Richtung Himmel)
  const lanternGeo = new Geo(rand);
  for (let i = 0; i < 14; i++) {
    const a = rand() * Math.PI * 2, d = 6 + rand() * 40;
    const x = Math.cos(a) * d, z = -10 + Math.sin(a) * d, y = 3 + rand() * 12;
    lanternGeo.add(cyl(8, 0.22, 0.26, 0.5), uT(x, y, z), [1, 0.75, 0.55], 1.6);
  }
  const lanterns = scene.add(lanternGeo, { wobble: 0.35 });

  // Hochladen
  scene.add(top, {});
  scene.add(und, {});
  scene.add(blobs, { transparent: true, alpha: 0.13, unlit: true });

  // Schatten-Mann (er wirft keinen Schatten)
  const shadowMan = new Resident(scene, buildSchattenmannGeo(), [4.5, 0, -15], -2.6);
  scene.cyl(4.5, -15, 0.35, 0, 1.9);
  scene.interact({
    pos: [4.5, 1.5, -15], r: 0.6, range: 2.8, label: 'E – ansprechen',
    use: () => game.talk(schattenmannLines(game), game.dialogue.get('schattenmann.name')),
  });

  // Ausgänge
  scene.interact({ pos: [0, 1.3, 9], r: 0.8, range: 2.6, label: 'E – aufwachen', use: () => game.wake('door') });
  scene.interact({ pos: U(0, 1.3, 9), r: 0.8, range: 2.6, label: 'E – aufwachen', use: () => game.wake('door') });

  // ---------- Ziffer 1 ----------
  const digitTex = scene.tex(drawGlyph(digitText(1), '#28346f', '#ffffff'));
  const digitPos = U(TX, 17.45, TZ);
  const digitHalo = scene.add(quadMesh, { tex: haloCool, additive: true, unlit: true, alpha: 0.2, sortBias: 1, bb: { pos: digitPos, s: 3.2 } });
  const digit = scene.add(quadMesh, { tex: digitTex, transparent: true, unlit: true, emiBoost: 1, tint: [1, 1, 1], bb: { pos: digitPos, s: 1.25 } });
  const digitAvailable = () => !game.save.carrying && !game.save.clockDigits.includes(1);
  scene.interact({
    pos: digitPos, r: 0.6, range: 2.8, label: `E – Ziffer ${digitText(1)} nehmen`,
    enabled: digitAvailable,
    use: () => game.takeDigit(1),
  });

  // ---------- Fundstücke ----------
  const itemPos = {
    r1_zettel: [0.4, 0.85, 11.2],
    r1_salzstreuer: [-6.7, 0.55, 2.3],
    r1_stuhlbein: [7.9, 0.35, -9.3],
    r1_brief: [-13, 3.35, -12],
    r1_wolke: [TX, 17.15, TZ + 2.7],
    r1_gluehbirne: [13.4, 0.6, -18.2],
    r1_stein: U(8, 0.9, -6),
    r1_hausschuh: U(6, 0.3, -12),
    r1_kompass: (() => { const p = stepPos(17); return U(p[0], p[1] + 0.85, p[2]); })(),
    r1_bildschirm: U(TX + 0.9, 17.2, TZ + 0.6),
    r1_insel: [TX, 13.65, TZ - 17],
    r1_kapsel: [-9, 0.9, -4],
    r1_stuhlgeheimnis: [7, 0.25, -10],
  };
  const hiddenUntil = {
    r1_kapsel: () => !game.save.flags.capsule_r1,
    r1_stuhlgeheimnis: () => !game.save.flags.talk_stuhl,
  };
  const coreMeshes = {
    'gewöhnlich': scene.mesh(new Geo().add(OCTA, null, [1, 0.88, 0.6], 1.4)),
    'selten': scene.mesh(new Geo().add(OCTA, null, [0.55, 0.95, 0.9], 1.6)),
    'traumhaft': scene.mesh(new Geo().add(OCTA, null, [1, 0.6, 0.85], 2.0)),
  };
  const haloFor = { 'gewöhnlich': haloGold, 'selten': haloCool, 'traumhaft': haloRose };
  const items = [];
  for (const it of game.items.byRoom(1)) {
    const pos = itemPos[it.id];
    if (!pos) continue;
    const core = scene.add(coreMeshes[it.rarity], {});
    const halo = scene.add(quadMesh, { tex: haloFor[it.rarity], additive: true, unlit: true, alpha: 0.4, sortBias: 0.5, bb: { pos, s: 1.1 } });
    const entry = { it, pos, core, halo, phase: rand() * 6 };
    items.push(entry);
    scene.interact({
      pos, r: 0.45, range: 2.7, label: 'E – aufheben',
      enabled: () => !game.save.items[it.id] && !(hiddenUntil[it.id] && hiddenUntil[it.id]()),
      use: () => game.collectItem(it.id),
    });
  }
  // Akt II: Rückgabe, sprechende Dinge, Zeitkapsel
  addReturnSpot(scene, game, 1, digitPos, () => game.player.flipped);
  addThing(scene, game, [7, 0.7, -10], 'stuhl');
  addThing(scene, game, [TX, 1.2, TZ + 3.0], 'turmtuer');
  const capGeo = new Geo(rand);
  const capsule = addCapsule(scene, game, capGeo, [-9, 0, -4], 'capsule_r1');
  scene.add(capGeo, {});

  scene.whisperTargets = () => items.filter((e) => !game.save.items[e.it.id] && !(hiddenUntil[e.it.id] && hiddenUntil[e.it.id]())).map((e) => e.pos);

  // ---------- Schlafsand ----------
  const sandGeo = new Geo(rand);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    sandGeo.add(OCTA, T(Math.cos(a) * 0.22, Math.sin(i * 1.7) * 0.12, Math.sin(a) * 0.22, rand(), rand(), 0, 0.045), [1, 0.86, 0.5], 2.6);
  }
  const sandMesh = scene.mesh(sandGeo);
  const nightRand = game.nightRand();
  const sandSpots = [];
  const spot = (p) => sandSpots.push(p);
  for (let i = 0; i < 22; i++) {
    let x, z;
    do { const a = nightRand() * Math.PI * 2, d = 5 + nightRand() * 42; x = Math.cos(a) * d; z = -8 + Math.sin(a) * d; } while (avoid(x, z));
    spot([x, 0.9, z]);
  }
  for (let i = 0; i < 18; i++) {
    let x, z;
    do { const a = nightRand() * Math.PI * 2, d = 5 + nightRand() * 42; x = Math.cos(a) * d; z = -8 + Math.sin(a) * d; } while (avoidU(x, z));
    spot(U(x, 0.9, z));
  }
  for (let k = 4; k <= STEPS; k += 6) {
    const p = stepPos(k);
    spot([p[0], p[1] + 0.8, p[2]]);
    spot(U(p[0], p[1] + 0.8, p[2]));
  }
  for (let i = 1; i < 5; i += 2) spot([-7.5 - i * 1.0, 0.5 * (i + 1) + 0.8, -9 - i * 0.5]);
  spot([TX - 1.2, 13.9, TZ - 17.8]);
  const sand = sandSpots.map((p, i) => ({ pos: p, d: scene.add(sandMesh, {}), taken: false, phase: i * 0.7 }));

  // ---------- Atmosphäre ----------
  const TOP = {
    fog: [0.58, 0.42, 0.63], light: [0.62, 0.5, 0.58], ldir: [-0.35, -0.88, 0.32],
    sky: [0.4, 0.33, 0.5], ground: [0.42, 0.38, 0.48],
  };
  const UND = {
    fog: [0.84, 0.72, 0.76], light: [0.62, 0.52, 0.46], ldir: [0.3, 0.9, 0.3],
    sky: [0.34, 0.31, 0.4], ground: [0.46, 0.48, 0.6],
  };
  let side = 0;
  scene.env = () => ({
    fog: { color: mix3(TOP.fog, UND.fog, side), near: 22, far: 88 },
    light: {
      dir: mix3(TOP.ldir, UND.ldir, side), color: mix3(TOP.light, UND.light, side),
      skyAmb: mix3(TOP.sky, UND.sky, side), groundAmb: mix3(TOP.ground, UND.ground, side),
    },
    sky: {
      zenith: [0.16, 0.1, 0.33], horizon: [0.8, 0.53, 0.74], nadir: [0.42, 0.3, 0.52],
      sunDir: [0.48, 0.07, -0.87], sunCol: [1.0, 0.72, 0.62], stars: 0.85,
      zenith2: [0.9, 0.8, 0.84], horizon2: [0.95, 0.74, 0.68], nadir2: [0.42, 0.62, 0.9],
      sunDir2: [-0.4, -0.22, -0.89], sunCol2: [1.0, 0.86, 0.6], stars2: 0.05,
      mix: side,
    },
    points: side < 0.5
      ? [{ pos: [-6, 3.3, 3], color: [1.2, 0.8, 0.45], range: 9 }, { pos: [TX, 17.3, TZ], color: [0.8, 0.62, 0.4], range: 24 }]
      : [{ pos: U(TX, 17.45, TZ), color: [0.4, 0.5, 0.75], range: 12 }, { pos: U(5.8, 1.0, -12.25), color: [1.2, 0.8, 0.45], range: 5 }],
  });

  // ---------- Schwerkraft-Regel ----------
  let lookTimer = 0, charging = false, falling = false, firstUnder = !game.save.flags.r1Under;
  const pl = game.player;
  void pl;

  scene.onEnter = () => {
    game.toastOnce('r1enter', game.dialogue.get('room1.enter'));
  };

  const tmpM = m4();
  scene.update = (dt, t, cam) => {
    const rm = game.save.settings.reduceMotion;
    const eye = cam.pos;
    side = smoothstep(0.5, -1.5, eye[1]);

    // Ebenen folgen dem Spieler
    compose(planeTop.model, eye[0], 0, eye[2]);
    compose(planeUnder.model, eye[0], -SLAB, eye[2]);

    // Lichtkegel drehen sich
    beams.forEach((b, i) => compose(b.model, TX, 17.3, TZ, 0, t * 0.45 + i * Math.PI, 0));
    lampHalo.alpha = 0.3 + Math.sin(t * 0.9) * 0.06;

    // Badewanne schwebt
    const bob = rm ? 0 : Math.sin(t * 0.8) * 0.12;
    compose(tub.model, -13, 2.2 + bob, -12, rm ? 0 : Math.sin(t * 0.5) * 0.03, 0.3, rm ? 0 : Math.cos(t * 0.6) * 0.03);
    lanterns.wobble = rm ? 0 : 0.35;

    shadowMan.update(t, pl.feetWorld(), rm, true, game.fleeing());

    // Ziffer
    const showDigit = digitAvailable();
    digit.visible = digitHalo.visible = showDigit;
    if (showDigit) {
      digitHalo.alpha = 0.16 + Math.sin(t * 1.7) * 0.06;
      digit.bb.pos = [digitPos[0], digitPos[1] + Math.sin(t * 1.2) * 0.08, digitPos[2]];
    }

    // Fundstücke
    capsule.update();
    for (const e of items) {
      const got = !!game.save.items[e.it.id] || !!(hiddenUntil[e.it.id] && hiddenUntil[e.it.id]());
      e.core.visible = e.halo.visible = !got;
      if (got) continue;
      const by = Math.sin(t * 1.4 + e.phase) * 0.07;
      compose(e.core.model, e.pos[0], e.pos[1] + by, e.pos[2], t * 0.6, t * 0.9 + e.phase, 0, 0.13);
      e.halo.bb.pos = [e.pos[0], e.pos[1] + by, e.pos[2]];
      e.halo.alpha = 0.32 + Math.sin(t * 2 + e.phase) * 0.08;
    }

    // Schlafsand
    const body = pl.toWorld([pl.pos[0], pl.pos[1] + 0.9, pl.pos[2]]);
    for (const s of sand) {
      if (s.taken) continue;
      const by = Math.sin(t * 1.6 + s.phase) * 0.1;
      compose(s.d.model, s.pos[0], s.pos[1] + by, s.pos[2], 0, t * 0.7 + s.phase, 0);
      if (Math.hypot(body[0] - s.pos[0], body[1] - s.pos[1], body[2] - s.pos[2]) < 1.3) {
        s.taken = true;
        s.d.visible = false;
        game.collectSand(1);
      }
    }

    // Billboards ausrichten
    for (const d of scene.drawables) if (d.bb && d.visible) billboard(d.model, d.bb.pos, eye, cam.up, d.bb.s);

    if (game.uiBlocking()) { stopCharge(); return; }

    // Nach oben schauen → Schwerkraft kippt
    if (pl.onGround && pl.pitch > 1.0) {
      lookTimer += dt;
      if (!charging) { charging = true; game.sfx.chargeStart(); }
      game.post.params.flash = Math.max(game.post.params.flash, (lookTimer / 2) * 0.2);
      game.post.params.exposure = 0.95 + (lookTimer / 2) * 0.25;
      game.director.fovKick((lookTimer / 2) * 14, 2.5);   // Regie: der Himmel zieht dich hinauf
      if (lookTimer >= 2) {
        stopCharge();
        lookTimer = 0;
        doFlip();
      }
    } else {
      lookTimer = Math.max(0, lookTimer - dt * 2);
      if (charging) stopCharge();
    }

    // Freier Fall: Welt ist oben und unten verbunden
    if (pl.pos[1] < -WRAP_Y) {
      pl.pos[1] += 2 * WRAP_Y;
      game.post.params.flash = Math.max(game.post.params.flash, 0.7);
    }
    if (falling && pl.onGround) {
      falling = false;
      pl.gravityScale = 1;
      pl.terminal = PLAYER.terminal;
      if (pl.flipped && firstUnder) {
        firstUnder = false;
        game.save.flags.r1Under = true;
        game.persist();
        game.toast(game.dialogue.get('room1.underside'));
      }
    }
    // Rand der Welt: weich herumklappen
    const fw = pl.feetWorld();
    if (Math.abs(fw[0]) > WRAP_XZ || Math.abs(fw[2]) > WRAP_XZ) {
      const nx = Math.abs(fw[0]) > WRAP_XZ ? fw[0] - Math.sign(fw[0]) * 2 * WRAP_XZ : fw[0];
      const nz = Math.abs(fw[2]) > WRAP_XZ ? fw[2] - Math.sign(fw[2]) * 2 * WRAP_XZ : fw[2];
      const g2 = pl.flipped ? [-nx, pl.pos[1], nz] : [nx, pl.pos[1], nz];
      pl.pos[0] = g2[0]; pl.pos[2] = g2[2];
    }
    void tmpM;
  };

  function stopCharge() {
    if (charging) { charging = false; game.sfx.chargeStop(); }
    game.post.params.exposure = 0.95;
    game.director.fovKick(0, 1.2);
  }

  function doFlip() {
    // Regie: Ton reißt ab, dann Staunen
    game.director.silence(0.9, () => game.director.stinger('awe'));
    pl.flip();
    pl.gravityScale = 0.55;
    pl.terminal = 12;
    falling = true;
    game.sfx.flip();
    game.post.params.flash = 0.85;
    game.startRollTween();
    if (!game.save.flags.r1Flipped) {
      game.save.flags.r1Flipped = true;
      game.persist();
    }
  }

  scene.spawn = { pos: [0, 0, 7.2], yaw: 0 };
  scene.exitSpawn = null;
  return scene;
}
