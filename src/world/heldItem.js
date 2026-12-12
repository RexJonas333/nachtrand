// Die sechs Gegenstände der Figurenwahl. Werden in der Hand gezeigt
// und tauchen später in Zimmer 13 wieder auf.
import { Geo, BOX, cyl, sphere, torus, disc } from '../core/geometry.js';
import { T } from '../core/math.js';
import { buildFindGeo, CURIO_MODELS } from './findModels.js';

export const HELD_ITEMS = [
  { id: 'laterne', name: 'Laterne', line: 'Leuchtet nur, wenn niemand hinsieht.' },
  { id: 'schal', name: 'Roter Schal', line: 'Wärmt jemanden, der nicht da ist.' },
  { id: 'kranich', name: 'Papierkranich', line: 'Der tausendste. Die anderen 999 sind unterwegs.' },
  { id: 'taschenuhr', name: 'Taschenuhr ohne Zeiger', line: 'Geht genau.' },
  { id: 'kopfhoerer', name: 'Kopfhörer', line: 'Spielen ein Lied, das du fast kennst.' },
  { id: 'schluessel', name: 'Schlüsselbund ohne Schloss', line: 'Passt überall ein bisschen.' },
];

const BRASS = [0.78, 0.58, 0.28];
const DARK = [0.12, 0.1, 0.11];

// Größe etwa 0,2 m, Ursprung in der Mitte
export function buildHeldGeo(id) {
  if (CURIO_MODELS[id]) return buildFindGeo(CURIO_MODELS[id]);
  const g = new Geo();
  switch (id) {
    case 'laterne':
      g.add(cyl(6, 0.06, 0.06, 0.12), T(0, -0.08, 0), [1, 0.82, 0.5], 0.9);
      g.add(cyl(6, 0.075, 0.075, 0.02), T(0, -0.1, 0), BRASS);
      g.add(cyl(6, 0.02, 0.075, 0.05), T(0, 0.04, 0), BRASS);
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + 0.4;
        g.add(BOX, T(Math.cos(a) * 0.07, -0.02, Math.sin(a) * 0.07, 0, 0, 0, 0.012, 0.14, 0.012), BRASS);
      }
      g.add(torus(0.05, 0.007, 10, 4, Math.PI), T(0, 0.09, 0, Math.PI / 2, 0, 0), BRASS);
      break;
    case 'schal': {
      // Zusammengelegter Schal: Schlaufe und zwei hängende Enden mit Fransen
      const red = [0.7, 0.1, 0.13], red2 = [0.58, 0.07, 0.1];
      g.add(torus(0.065, 0.024, 16, 6), T(0, 0.07, 0, 1.25, 0, 0.15, 1, 1, 0.7), red, 0, { jitter: 0.05 });
      for (const [sx, col] of [[-0.03, red], [0.035, red2]]) {
        for (let i = 0; i < 4; i++) {
          g.add(BOX, T(sx + Math.sin(i * 0.9) * 0.008, 0.02 - i * 0.042, 0.01 + i * 0.004, 0.08, 0, sx * 2, 0.05, 0.046, 0.016), col, 0, { jitter: 0.04 });
        }
        for (let k = 0; k < 4; k++) g.add(BOX, T(sx - 0.018 + k * 0.012, -0.16, 0.024, 0, 0, 0, 0.004, 0.03, 0.004), [0.85, 0.75, 0.55]);
      }
      break;
    }
    case 'kranich': {
      const p = [0.93, 0.91, 0.86];
      g.add({ v: [0, 0, -0.1, 0.13, 0.02, 0.02, 0, 0.04, 0.03] }, null, p);
      g.add({ v: [0, 0, -0.1, -0.13, 0.02, 0.02, 0, 0.04, 0.03] }, null, [0.88, 0.86, 0.8]);
      g.add({ v: [0, 0.04, 0.03, 0, 0.13, 0.1, 0, -0.01, 0.05] }, null, p);
      g.add({ v: [0, 0, -0.1, 0, 0.1, -0.15, 0, 0.03, -0.04] }, null, [0.9, 0.88, 0.82]);
      g.add({ v: [0, -0.03, 0.0, 0.03, 0.04, 0.0, -0.03, 0.04, 0.0] }, null, [0.84, 0.82, 0.76]);
      break;
    }
    case 'taschenuhr':
      g.add(cyl(14, 0.08, 0.08, 0.022), T(0, 0, 0, Math.PI / 2, 0, 0), BRASS);
      g.add(disc(14), T(0, 0, 0.024, Math.PI / 2, 0, 0, 0.068), [0.95, 0.92, 0.84]);
      g.add(cyl(6, 0.012, 0.012, 0.025), T(0, 0.08, 0), BRASS);
      g.add(torus(0.018, 0.005, 10, 4), T(0, 0.115, 0, Math.PI / 2, 0, 0), BRASS);
      for (let i = 0; i < 6; i++) g.add(sphere(4, 3), T(0.02 * i, 0.13 + Math.sin(i) * 0.02, -0.02 * i, 0, 0, 0, 0.008), BRASS);
      break;
    case 'kopfhoerer':
      g.add(torus(0.1, 0.012, 14, 5, Math.PI), T(0, 0, 0, Math.PI / 2, 0, 0), DARK);
      g.add(cyl(10, 0.045, 0.045, 0.035), T(-0.1, -0.01, 0, 0, 0, Math.PI / 2), [0.2, 0.18, 0.22]);
      g.add(cyl(10, 0.045, 0.045, 0.035), T(0.135, -0.01, 0, 0, 0, Math.PI / 2), [0.2, 0.18, 0.22]);
      g.add(disc(10), T(0.1, -0.01, 0, 0, 0, Math.PI / 2, 0.03), [0.9, 0.5, 0.75], 1.2);
      break;
    case 'schluessel':
    default:
      g.add(torus(0.045, 0.006, 14, 4), T(0, 0.06, 0, Math.PI / 2, 0, 0), BRASS);
      for (let i = 0; i < 3; i++) {
        const a = -0.5 + i * 0.5;
        const m = (x, y, z, sx, sy, sz) => T(Math.sin(a) * 0.05 + x, y, z, 0, 0, a, sx, sy, sz);
        g.add(BOX, m(0, -0.02, 0, 0.012, 0.11, 0.006), i === 1 ? [0.75, 0.75, 0.78] : BRASS);
        g.add(BOX, m(0.012, -0.06, 0, 0.018, 0.012, 0.006), BRASS);
        g.add(torus(0.016, 0.005, 8, 3), T(Math.sin(a) * 0.05, 0.035, 0, Math.PI / 2, 0, 0), BRASS);
      }
  }
  return g;
}

// Hand und Unterarm, die den Gegenstand halten. Ursprung = Mitte des Gegenstands (in Kameranähe, ungedreht).
// Die Hand hält den Gegenstand von unten, der Arm läuft nach rechts unten aus dem Bild.
const SKIN = [0.84, 0.64, 0.53], SKIN_D = [0.74, 0.54, 0.45], SLEEVE = [0.16, 0.18, 0.3], CUFF = [0.22, 0.25, 0.4];
function along(a, b, w0, w1) {
  // Matrix, die den Einheitszylinder (Achse +y, Höhe 1) von a nach b legt
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const L = Math.hypot(...d); const y = d.map((v) => v / L);
  const ref = Math.abs(y[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
  let x = [ref[1] * y[2] - ref[2] * y[1], ref[2] * y[0] - ref[0] * y[2], ref[0] * y[1] - ref[1] * y[0]];
  const lx = Math.hypot(...x); x = x.map((v) => v / lx);
  const z = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]];
  return new Float32Array([x[0] * w0, x[1] * w0, x[2] * w0, 0, y[0] * L, y[1] * L, y[2] * L, 0, z[0] * w1, z[1] * w1, z[2] * w1, 0, a[0], a[1], a[2], 1]);
}
export function buildHandGeo() {
  const g = new Geo();
  const C = cyl(8, 1, 1, 1);
  const seg = (a, b, r, col, rb = r) => g.add(cyl(8, r, rb, 1), along(a, b, 1, 1), col);
  // Handfläche unter dem Gegenstand, leicht schräg
  g.add(BOX, T(0.012, -0.088, 0.008, 0.12, 0.25, -0.18, 0.095, 0.028, 0.105), SKIN);
  // Vier Finger: von der Handfläche nach vorn und um den Gegenstand nach oben gekrümmt
  for (let i = 0; i < 4; i++) {
    const x = -0.03 + i * 0.022, len = i === 1 || i === 2 ? 1 : 0.88;
    const p0 = [x, -0.085, -0.035], p1 = [x - 0.004, -0.07, -0.072 * len], p2 = [x - 0.008, -0.035, -0.085 * len];
    seg(p0, p1, 0.0105, SKIN);
    seg(p1, p2, 0.0095, SKIN_D, 0.0105);
  }
  // Daumen links, legt sich seitlich an
  seg([-0.042, -0.085, 0.03], [-0.07, -0.06, 0.0], 0.012, SKIN);
  seg([-0.07, -0.06, 0.0], [-0.072, -0.03, -0.02], 0.0105, SKIN_D, 0.012);
  // Handgelenk und Unterarm nach rechts unten, zum Betrachter hin
  const wrist = [0.045, -0.1, 0.05];
  const elbow = [0.24, -0.5, 0.46];
  seg(wrist, [0.075, -0.13, 0.085], 0.03, SKIN, 0.033);
  seg([0.07, -0.124, 0.079], elbow, 0.06, SLEEVE, 0.046);
  seg([0.066, -0.12, 0.074], [0.084, -0.142, 0.098], 0.05, CUFF, 0.05);
  void C;
  return g;
}
