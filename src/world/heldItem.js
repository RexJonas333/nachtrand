// Die sechs Gegenstände der Figurenwahl. Werden in der Hand gezeigt
// und tauchen später in Zimmer 13 wieder auf.
import { Geo, BOX, cyl, sphere, torus, disc } from '../core/geometry.js';
import { T } from '../core/math.js';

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
      const red = [0.72, 0.1, 0.12];
      for (let i = 0; i < 7; i++) {
        g.add(BOX, T(Math.sin(i * 0.7) * 0.03, 0.12 - i * 0.04, Math.cos(i * 0.5) * 0.02, 0.2 * Math.sin(i), 0, 0.1 * i, 0.09, 0.045, 0.025), red, 0, { jitter: 0.08 });
      }
      for (let i = 0; i < 5; i++) g.add(BOX, T(-0.035 + i * 0.018, -0.17, 0, 0, 0, 0, 0.006, 0.04, 0.006), [0.8, 0.2, 0.2]);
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
