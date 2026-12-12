// Gemeinsame Szenen-Hilfen: Drawables, Collider, Interaktionen, Aufräumen.
import { m4 } from '../core/math.js';
import { flipColliders } from '../core/physics.js';

export class Scene {
  constructor(renderer, name) {
    this.r = renderer;
    this.name = name;
    this.drawables = [];
    this.colliders = [];
    this.interactables = [];
    this.meshes = [];
    this.textures = [];
    this.music = null;
    this.drainsClarity = false;
    this._flipped = null;
  }
  mesh(geo) {
    const m = this.r.mesh(geo);
    this.meshes.push(m);
    return m;
  }
  add(meshOrGeo, opts = {}) {
    const mesh = meshOrGeo.vao ? meshOrGeo : this.mesh(meshOrGeo);
    const d = { mesh, model: opts.model || m4(), visible: true, ...opts };
    this.drawables.push(d);
    return d;
  }
  tex(canvas) {
    const t = this.r.texFromCanvas(canvas);
    this.textures.push(t);
    return t;
  }
  box(x0, y0, z0, x1, y1, z1) {
    const c = { type: 'box', min: [Math.min(x0, x1), Math.min(y0, y1), Math.min(z0, z1)], max: [Math.max(x0, x1), Math.max(y0, y1), Math.max(z0, z1)] };
    this.colliders.push(c);
    return c;
  }
  cyl(x, z, r, y0, y1) {
    const c = { type: 'cyl', x, z, r, y0: Math.min(y0, y1), y1: Math.max(y0, y1) };
    this.colliders.push(c);
    return c;
  }
  getColliders(flipped) {
    if (!flipped) return this.colliders;
    if (!this._flipped) this._flipped = flipColliders(this.colliders);
    return this._flipped;
  }
  interact(o) {
    const it = { range: 2.6, r: 0.6, enabled: () => true, ...o };
    // Fester Schlüssel, damit andere Spieler dieselbe Aktion im selben Zimmer finden (geteilte Rätsel)
    it.key = o.key || (Array.isArray(o.pos) ? o.pos.map((v) => Math.round(v * 10) / 10).join(',') : null);
    this.interactables.push(it);
    return it;
  }
  dispose() {
    if (this.onDispose) this.onDispose();
    for (const m of this.meshes) this.r.disposeMesh(m);
    for (const t of this.textures) this.r.disposeTex(t);
    this.meshes = []; this.textures = []; this.drawables = [];
  }
  // Wird pro Bild aufgerufen (überschreibbar)
  update() {}
  env() { return null; }
}

// Billboard-Matrix: Fläche zeigt zur Kamera
export function billboard(o, pos, camPos, camUp, sx, sy = sx) {
  let zx = camPos[0] - pos[0], zy = camPos[1] - pos[1], zz = camPos[2] - pos[2];
  let l = Math.hypot(zx, zy, zz) || 1;
  zx /= l; zy /= l; zz /= l;
  let xx = camUp[1] * zz - camUp[2] * zy, xy = camUp[2] * zx - camUp[0] * zz, xz = camUp[0] * zy - camUp[1] * zx;
  l = Math.hypot(xx, xy, xz) || 1;
  xx /= l; xy /= l; xz /= l;
  const yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;
  o[0] = xx * sx; o[1] = xy * sx; o[2] = xz * sx; o[3] = 0;
  o[4] = yx * sy; o[5] = yy * sy; o[6] = yz * sy; o[7] = 0;
  o[8] = zx; o[9] = zy; o[10] = zz; o[11] = 0;
  o[12] = pos[0]; o[13] = pos[1]; o[14] = pos[2]; o[15] = 1;
  return o;
}

// Kleine Farb-Helfer
export const rgb = (hex) => {
  const n = parseInt(hex.replace('#', ''), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};
export const shade = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
