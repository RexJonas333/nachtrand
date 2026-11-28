// Die Spielfigur von außen gesehen: Mantel, kein Gesicht, an seiner Stelle eine kleine Tür.
// Wird gebraucht, wenn man den eigenen Körper von außen sieht (Spiegelsee, später Zimmer 13).
import { Geo, BOX, cyl, sphere } from '../core/geometry.js';
import { T, multiply } from '../core/math.js';
import { buildHeldGeo } from './heldItem.js';

export function buildDreamerGeo(heldId) {
  const g = new Geo();
  const coat = [0.2, 0.14, 0.26], skin = [0.82, 0.76, 0.72];
  g.add(BOX, T(-0.1, 0.42, 0, 0, 0, 0, 0.13, 0.84, 0.15), [0.12, 0.1, 0.14]);
  g.add(BOX, T(0.1, 0.42, 0, 0, 0, 0, 0.13, 0.84, 0.15), [0.12, 0.1, 0.14]);
  g.add(cyl(8, 0.22, 0.28, 0.75), T(0, 0.75, 0), coat);
  g.add(BOX, T(0, 1.32, 0, 0, 0, 0, 0.42, 0.42, 0.24), coat);
  for (const s of [-1, 1]) g.add(BOX, T(s * 0.26, 1.15, 0.03, 0, 0, s * 0.06, 0.09, 0.6, 0.1), coat);
  g.add(sphere(9, 6), T(0, 1.68, 0, 0, 0, 0, 0.16, 0.19, 0.16), skin);
  // Tür statt Gesicht
  g.add(BOX, T(0, 1.67, 0.15, 0, 0, 0, 0.1, 0.17, 0.03), [0.45, 0.14, 0.18]);
  g.add(sphere(4, 3), T(0.03, 1.66, 0.17, 0, 0, 0, 0.01), [0.9, 0.7, 0.3], 0.5);
  // Gegenstand in der rechten Hand
  const held = buildHeldGeo(heldId || 'laterne');
  const m = T(0.27, 0.82, 0.12, 0, 0, 0, 1.4);
  for (let i = 0; i < held.p.length; i += 3) {
    const x = held.p[i], y = held.p[i + 1], z = held.p[i + 2];
    held.p[i] = m[0] * x + m[4] * y + m[8] * z + m[12];
    held.p[i + 1] = m[1] * x + m[5] * y + m[9] * z + m[13];
    held.p[i + 2] = m[2] * x + m[6] * y + m[10] * z + m[14];
  }
  g.p.push(...held.p); g.n.push(...held.n); g.c.push(...held.c); g.u.push(...held.u);
  return g;
}

// Modellmatrix für einen Körper (aufrecht oder kopfüber unter dem Wasser)
export function bodyModel(out, player) {
  const f = player.feetWorld();
  const yaw = player.flipped ? -player.yaw : player.yaw;
  // Die Figur blickt in +z; Spieler-Gierwinkel 0 blickt in -z
  const base = T(f[0], f[1], f[2], 0, Math.PI - yaw, 0);
  if (!player.flipped) { out.set(base); return out; }
  return multiply(out, base, T(0, 0, 0, 0, 0, Math.PI));
}
