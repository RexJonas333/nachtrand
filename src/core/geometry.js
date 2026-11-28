// Geometrie-Baukasten: Primitive in lokalen Koordinaten, die mit Matrizen
// in einen gemeinsamen Puffer gemischt werden (wenige Draw Calls).
import { transformPoint } from './math.js';

const TAU = Math.PI * 2;

export class Geo {
  constructor(rand = Math.random) {
    this.p = []; this.n = []; this.c = []; this.u = [];
    this.rand = rand;
  }
  get triCount() { return this.p.length / 9; }

  // verts: flache Liste xyz (Vielfaches von 9). color: [r,g,b] oder fn(a,b,c,i)
  add(prim, m, color, emi = 0, opts = {}) {
    const verts = prim.v, uvs = prim.uv;
    const jitter = opts.jitter || 0;
    for (let i = 0, t = 0; i < verts.length; i += 9, t++) {
      const a = m ? transformPoint(m, verts[i], verts[i + 1], verts[i + 2]) : [verts[i], verts[i + 1], verts[i + 2]];
      const b = m ? transformPoint(m, verts[i + 3], verts[i + 4], verts[i + 5]) : [verts[i + 3], verts[i + 4], verts[i + 5]];
      const c = m ? transformPoint(m, verts[i + 6], verts[i + 7], verts[i + 8]) : [verts[i + 6], verts[i + 7], verts[i + 8]];
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
      const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      const l = Math.hypot(nx, ny, nz) || 1;
      nx /= l; ny /= l; nz /= l;
      let col = typeof color === 'function' ? color(a, b, c, t) : color;
      const j = jitter ? 1 + (this.rand() * 2 - 1) * jitter : 1;
      const e = typeof emi === 'function' ? emi(a, b, c, t) : emi;
      for (let k = 0; k < 3; k++) {
        const P = k === 0 ? a : k === 1 ? b : c;
        this.p.push(P[0], P[1], P[2]);
        this.n.push(nx, ny, nz);
        this.c.push(col[0] * j, col[1] * j, col[2] * j, e);
        if (uvs) this.u.push(uvs[(t * 3 + k) * 2], uvs[(t * 3 + k) * 2 + 1]);
        else this.u.push(0, 0);
      }
    }
    return this;
  }
}

function quadTris(out, a, b, c, d) {
  out.push(...a, ...b, ...c, ...a, ...c, ...d);
}

// Einheitswürfel, zentriert
export const BOX = (() => {
  const P = [[-.5, -.5, -.5], [.5, -.5, -.5], [.5, .5, -.5], [-.5, .5, -.5], [-.5, -.5, .5], [.5, -.5, .5], [.5, .5, .5], [-.5, .5, .5]];
  const F = [[4, 5, 6, 7], [1, 0, 3, 2], [0, 4, 7, 3], [5, 1, 2, 6], [3, 7, 6, 2], [0, 1, 5, 4]];
  const v = [];
  for (const f of F) quadTris(v, P[f[0]], P[f[1]], P[f[2]], P[f[3]]);
  return { v };
})();

// Zylinder/Kegel von y=0 bis y=h
const cylCache = new Map();
export function cyl(seg = 8, rTop = 1, rBot = 1, h = 1, caps = true) {
  const key = [seg, rTop, rBot, h, caps].join(',');
  if (cylCache.has(key)) return cylCache.get(key);
  const v = [];
  for (let i = 0; i < seg; i++) {
    const a0 = (i / seg) * TAU, a1 = ((i + 1) / seg) * TAU;
    const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
    const b0 = [c0 * rBot, 0, s0 * rBot], b1 = [c1 * rBot, 0, s1 * rBot];
    const t0 = [c0 * rTop, h, s0 * rTop], t1 = [c1 * rTop, h, s1 * rTop];
    if (rTop > 0 && rBot > 0) quadTris(v, b0, b1, t1, t0);
    else if (rTop === 0) v.push(...b0, ...b1, 0, h, 0);
    else v.push(0, 0, 0, ...t1, ...t0);
    if (caps) {
      if (rBot > 0) v.push(0, 0, 0, ...b1, ...b0);
      if (rTop > 0) v.push(0, h, 0, ...t0, ...t1);
    }
  }
  const r = { v };
  cylCache.set(key, r);
  return r;
}

export function cone(seg = 8, r = 1, h = 1) { return cyl(seg, 0, r, h, true); }

export function sphere(seg = 10, rings = 6) {
  const v = [];
  for (let j = 0; j < rings; j++) {
    const p0 = (j / rings) * Math.PI, p1 = ((j + 1) / rings) * Math.PI;
    for (let i = 0; i < seg; i++) {
      const a0 = (i / seg) * TAU, a1 = ((i + 1) / seg) * TAU;
      const P = (p, a) => [Math.sin(p) * Math.cos(a), Math.cos(p), Math.sin(p) * Math.sin(a)];
      quadTris(v, P(p0, a0), P(p0, a1), P(p1, a1), P(p1, a0));
    }
  }
  return { v };
}

export function torus(R = 1, r = 0.2, seg = 16, tube = 6, arc = TAU) {
  const v = [];
  for (let i = 0; i < seg; i++) {
    const a0 = (i / seg) * arc, a1 = ((i + 1) / seg) * arc;
    for (let j = 0; j < tube; j++) {
      const b0 = (j / tube) * TAU, b1 = ((j + 1) / tube) * TAU;
      const P = (a, b) => [(R + r * Math.cos(b)) * Math.cos(a), r * Math.sin(b), (R + r * Math.cos(b)) * Math.sin(a)];
      quadTris(v, P(a0, b0), P(a1, b0), P(a1, b1), P(a0, b1));
    }
  }
  return { v };
}

export function disc(seg = 16) {
  const v = [];
  for (let i = 0; i < seg; i++) {
    const a0 = (i / seg) * TAU, a1 = ((i + 1) / seg) * TAU;
    v.push(0, 0, 0, Math.cos(a1), 0, Math.sin(a1), Math.cos(a0), 0, Math.sin(a0));
  }
  return { v };
}

// Rechteck in XY, Blickrichtung +Z, mit UV
export const QUAD = {
  v: [-.5, -.5, 0, .5, -.5, 0, .5, .5, 0, -.5, -.5, 0, .5, .5, 0, -.5, .5, 0],
  uv: [0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1],
};

// Gitter in XZ, zentriert, y = h(x,z)
export function grid(w, d, nx, nz, h = null) {
  const v = [];
  const H = h || (() => 0);
  for (let i = 0; i < nx; i++) {
    for (let j = 0; j < nz; j++) {
      const x0 = -w / 2 + (i / nx) * w, x1 = -w / 2 + ((i + 1) / nx) * w;
      const z0 = -d / 2 + (j / nz) * d, z1 = -d / 2 + ((j + 1) / nz) * d;
      quadTris(v, [x0, H(x0, z0), z0], [x0, H(x0, z1), z1], [x1, H(x1, z1), z1], [x1, H(x1, z0), z0]);
    }
  }
  return { v };
}

// Oktaeder (für Fundstücke)
export const OCTA = (() => {
  const P = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
  const F = [[2, 4, 0], [2, 0, 5], [2, 5, 1], [2, 1, 4], [3, 0, 4], [3, 5, 0], [3, 1, 5], [3, 4, 1]];
  const v = [];
  for (const f of F) v.push(...P[f[0]], ...P[f[1]], ...P[f[2]]);
  return { v };
})();
