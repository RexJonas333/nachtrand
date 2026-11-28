// Spielerbewegung mit einfacher Kollision gegen Quader und Zylinder.
// Die Physik rechnet im "Schwerkraft-Raum": Ist die Schwerkraft gekippt, gilt
// Welt = (-x, -y, z). So bleibt die Steuerung immer gleich, egal wo oben ist.
import { PLAYER } from '../config.js';
import { clamp } from './math.js';

// Collider: { type:'box', min:[x,y,z], max:[x,y,z] } oder { type:'cyl', x, z, r, y0, y1 }
export function flipColliders(cols) {
  return cols.map((c) => {
    if (c.type === 'box') {
      return { ...c, src: c, min: [-c.max[0], -c.max[1], c.min[2]], max: [-c.min[0], -c.min[1], c.max[2]] };
    }
    return { ...c, src: c, x: -c.x, y0: -c.y1, y1: -c.y0 };
  });
}

const off = (c) => (c.src || c).disabled;
const top = (c) => (c.type === 'box' ? c.max[1] : c.y1);
const bottom = (c) => (c.type === 'box' ? c.min[1] : c.y0);

function push(c, x, z, r) {
  if (c.type === 'box') {
    const cx = clamp(x, c.min[0], c.max[0]), cz = clamp(z, c.min[2], c.max[2]);
    const dx = x - cx, dz = z - cz;
    const d2 = dx * dx + dz * dz;
    if (d2 >= r * r) return null;
    if (d2 > 1e-8) {
      const d = Math.sqrt(d2);
      return [(dx / d) * (r - d), (dz / d) * (r - d)];
    }
    const pl = x - c.min[0], pr = c.max[0] - x, pb = z - c.min[2], pf = c.max[2] - z;
    const m = Math.min(pl, pr, pb, pf);
    if (m === pl) return [-(pl + r), 0];
    if (m === pr) return [pr + r, 0];
    if (m === pb) return [0, -(pb + r)];
    return [0, pf + r];
  }
  const dx = x - c.x, dz = z - c.z;
  const d = Math.hypot(dx, dz), R = c.r + r;
  if (d >= R) return null;
  if (d < 1e-6) return [R, 0];
  return [(dx / d) * (R - d), (dz / d) * (R - d)];
}

function standsOn(c, x, z, r) {
  if (c.type === 'box') {
    const e = r * 0.6;
    return x > c.min[0] - e && x < c.max[0] + e && z > c.min[2] - e && z < c.max[2] + e;
  }
  return Math.hypot(x - c.x, z - c.z) < c.r + r * 0.6;
}

export class Player {
  constructor() {
    this.pos = [0, 0, 0];
    this.vel = [0, 0, 0];
    this.yaw = 0;
    this.pitch = 0;
    this.flipped = false;
    this.onGround = false;
    this.gravityScale = 1;
    this.terminal = PLAYER.terminal;
    this.frozen = false;
    this.lawGravity = 1;   // Traumgesetz „Die Schwerkraft macht Pause“
    this.floatUp = 0;      // Traumgesetz „Heute fällt man nach oben“
    this.canFloat = false; // Fähigkeit Schweben
    this.floatLeft = 3;
    this.floating = false;
  }
  toWorld(p) { return this.flipped ? [-p[0], -p[1], p[2]] : [p[0], p[1], p[2]]; }
  feetWorld() { return this.toWorld(this.pos); }
  eyeWorld(bob = 0) { return this.toWorld([this.pos[0], this.pos[1] + PLAYER.eye + bob, this.pos[2]]); }
  forwardG() {
    const cp = Math.cos(this.pitch);
    return [Math.sin(this.yaw) * cp, Math.sin(this.pitch), -Math.cos(this.yaw) * cp];
  }
  forwardWorld() { return this.toWorld(this.forwardG()); }
  upWorld() {
    const f = this.forwardG();
    const r = [Math.cos(this.yaw), 0, Math.sin(this.yaw)];
    const u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
    return this.toWorld(u);
  }
  // Setzt Position in Weltkoordinaten
  place(worldPos, yaw = 0, flipped = false) {
    this.flipped = flipped;
    this.pos = this.toWorld(worldPos);
    this.vel = [0, 0, 0];
    this.yaw = flipped ? -yaw : yaw;
    this.pitch = 0;
    this.onGround = false;
  }
  // Schwerkraft kippen. Augenposition und Blickrichtung in der Welt bleiben gleich,
  // die Füße landen dort, wo vorher der Kopf war.
  flip() {
    this.flipped = !this.flipped;
    this.pos = [-this.pos[0], -this.pos[1] - 2 * PLAYER.eye, this.pos[2]];
    this.vel = [-this.vel[0], -this.vel[1], this.vel[2]];
    this.yaw = -this.yaw;
    this.pitch = -this.pitch;
    this.onGround = false;
  }
}

// inp: { fx, fz (Eingabe -1..1), run, jump, float, speedMul }
export function movePlayer(pl, inp, dt, cols) {
  const r = PLAYER.radius, H = PLAYER.height, step = PLAYER.stepHeight;
  const info = { landed: false, landSpeed: 0, moved: 0 };
  if (pl.frozen) return info;

  const sy = Math.sin(pl.yaw), cy = Math.cos(pl.yaw);
  let ix = inp.fx, iz = inp.fz;
  const il = Math.hypot(ix, iz);
  if (il > 1) { ix /= il; iz /= il; }
  const speed = (inp.run ? PLAYER.run : PLAYER.walk) * (inp.speedMul || 1);
  const tx = (sy * iz + cy * ix) * speed;
  const tz = (-cy * iz + sy * ix) * speed;
  const accel = pl.onGround ? 12 : 3.5;
  const k = Math.min(1, accel * dt);
  pl.vel[0] += (tx - pl.vel[0]) * k;
  pl.vel[2] += (tz - pl.vel[2]) * k;

  if (inp.jump && pl.onGround) {
    pl.vel[1] = PLAYER.jump;
    pl.onGround = false;
  }
  let g = PLAYER.gravity * pl.gravityScale * pl.lawGravity;
  let term = pl.terminal;
  if (pl.floatUp > 0) {
    pl.floatUp -= dt;
    g = -PLAYER.gravity * 0.22;
  }
  pl.floating = false;
  if (inp.float && pl.canFloat && !pl.onGround && pl.vel[1] < 0 && pl.floatLeft > 0) {
    g *= 0.12;
    term = 1.6;
    pl.floatLeft -= dt;
    pl.floating = true;
  }
  pl.vel[1] -= g * dt;
  if (pl.vel[1] < -term) pl.vel[1] += (-term - pl.vel[1]) * Math.min(1, dt * 7);

  const feet = pl.pos[1];
  const ox = pl.pos[0], oz = pl.pos[2];
  let x = ox + pl.vel[0] * dt;
  let z = oz + pl.vel[2] * dt;

  // waagerecht
  for (let pass = 0; pass < 2; pass++) {
    for (const c of cols) {
      if (off(c)) continue;
      if (!(top(c) > feet + step && bottom(c) < feet + H)) continue;
      const p = push(c, x, z, r);
      if (p) { x += p[0]; z += p[1]; }
    }
  }
  info.moved = Math.hypot(x - ox, z - oz);

  // senkrecht
  let ground = -Infinity, groundC = null;
  for (const c of cols) {
    if (off(c)) continue;
    const t = top(c);
    if (t <= feet + step + 0.001 && standsOn(c, x, z, r) && t > ground) { ground = t; groundC = c.src || c; }
  }
  if (cols.terrain) {
    const th = cols.terrain(x, z);
    if (th > ground && th <= feet + 1.2) { ground = th; groundC = null; }
  }
  let ny = feet + pl.vel[1] * dt;
  if (pl.vel[1] > 0) {
    for (const c of cols) {
      if (off(c)) continue;
      const b = bottom(c);
      if (b >= feet + H - 0.05 && ny + H > b && standsOn(c, x, z, r * 0.5)) {
        ny = b - H;
        pl.vel[1] = 0;
      }
    }
  }
  if (ny <= ground) {
    if (!pl.onGround) { info.landed = true; info.landSpeed = -pl.vel[1]; }
    pl.floatLeft = pl.floatMax || 3;
    pl.floatUp = 0;
    ny = ground;
    pl.vel[1] = 0;
    pl.onGround = true;
    pl.groundCol = groundC;
  } else if (pl.onGround && pl.vel[1] <= 0 && ground > -Infinity && feet - ground < 0.56) {
    ny = ground;
    pl.vel[1] = 0;
    pl.groundCol = groundC;
  } else {
    pl.onGround = false;
    pl.groundCol = null;
  }
  pl.pos[0] = x;
  pl.pos[1] = ny;
  pl.pos[2] = z;
  return info;
}

// Blinzeln: bis zu dist Meter nach vorn springen, ohne in einer Wand zu landen.
export function blinkPlayer(pl, cols, dist = 8) {
  const r = PLAYER.radius, H = PLAYER.height, step = PLAYER.stepHeight;
  const fx = Math.sin(pl.yaw), fz = -Math.cos(pl.yaw);
  const feet = pl.pos[1];
  for (let d = dist; d >= 1; d -= 0.5) {
    const x = pl.pos[0] + fx * d, z = pl.pos[2] + fz * d;
    let blocked = false;
    for (const c of cols) {
      if (off(c)) continue;
      if (!(top(c) > feet + step && bottom(c) < feet + H)) continue;
      if (push(c, x, z, r)) { blocked = true; break; }
    }
    if (!blocked) {
      pl.pos[0] = x;
      pl.pos[2] = z;
      pl.vel[0] = 0;
      pl.vel[2] = 0;
      return d;
    }
  }
  return 0;
}
