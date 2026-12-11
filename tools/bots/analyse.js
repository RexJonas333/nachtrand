// Testnetz: Analyse im Browser. Wird von den Python-Bots per import() geladen.
// Nutzt dieselbe Physik wie das Spiel, rendert nichts.
import { Player, movePlayer } from '/src/core/physics.js';
import { Geo } from '/src/core/geometry.js';
import { PLAYER } from '/src/config.js';
import { Scene } from '/src/world/scene.js';

// ---------- Geometrie mitschreiben (für den Kollisions-Test) ----------
let geoLog = null;
const origAdd = Geo.prototype.add;
Geo.prototype.add = function (prim, m, color, emi = 0, opts = {}) {
  if (geoLog) {
    if (!this.__log) { this.__log = []; }
    const v = prim.v;
    const mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < v.length; i += 3) {
      let x = v[i], y = v[i + 1], z = v[i + 2];
      if (m) {
        const X = m[0] * x + m[4] * y + m[8] * z + m[12];
        const Y = m[1] * x + m[5] * y + m[9] * z + m[13];
        const Z = m[2] * x + m[6] * y + m[10] * z + m[14];
        x = X; y = Y; z = Z;
      }
      if (x < mn[0]) mn[0] = x; if (y < mn[1]) mn[1] = y; if (z < mn[2]) mn[2] = z;
      if (x > mx[0]) mx[0] = x; if (y > mx[1]) mx[1] = y; if (z > mx[2]) mx[2] = z;
    }
    this.__log.push({ min: mn, max: mx, tris: v.length / 9, emi: typeof emi === 'number' ? emi : 1 });
    geoLog.push(1);
  }
  return origAdd.call(this, prim, m, color, emi, opts);
};
// Mesh -> Geo merken, damit die Teile mit der Lage des Drawables in die Welt gerechnet werden
const origMesh = Scene.prototype.mesh;
Scene.prototype.mesh = function (geo) { const m = origMesh.call(this, geo); if (geo && geo.__log) m.__log = geo.__log; return m; };
export function startGeoLog() { geoLog = []; }
export function stopGeoLog() { geoLog = null; }
// Weltlage aller sichtbaren Teile aus den Drawables der Szene
export function worldParts(scene) {
  const out = [];
  for (const d of scene.drawables) {
    const log = d.mesh && d.mesh.__log; if (!log || d.visible === false) continue;
    const M = d.model;
    for (const e of log) {
      const mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
      for (let k = 0; k < 8; k++) {
        const x = k & 1 ? e.max[0] : e.min[0], y = k & 2 ? e.max[1] : e.min[1], z = k & 4 ? e.max[2] : e.min[2];
        const p = [M[0] * x + M[4] * y + M[8] * z + M[12], M[1] * x + M[5] * y + M[9] * z + M[13], M[2] * x + M[6] * y + M[10] * z + M[14]];
        for (let i = 0; i < 3; i++) { if (p[i] < mn[i]) mn[i] = p[i]; if (p[i] > mx[i]) mx[i] = p[i]; }
      }
      out.push({ min: mn, max: mx, tris: e.tris, emi: e.emi });
    }
  }
  return out;
}

// ---------- Hilfen ----------
const lbl = (it) => { try { return typeof it.label === 'function' ? it.label() : it.label; } catch (e) { return '?'; } };
function colAabb(c) {
  if (c.type === 'box') return { min: c.min, max: c.max };
  return { min: [c.x - c.r, c.y0, c.z - c.r], max: [c.x + c.r, c.y1, c.z + c.r] };
}
function near(cols, x, z, rad) {
  const out = cols.filter((c) => {
    const a = colAabb(c);
    return x > a.min[0] - rad && x < a.max[0] + rad && z > a.min[2] - rad && z < a.max[2] + rad;
  });
  if (cols.terrain) out.terrain = cols.terrain;
  return out;
}
export function wakeTargets(scene) {
  return scene.interactables.filter((it) => /aufwachen/i.test(lbl(it) || ''));
}
export function listInteract(scene) {
  return scene.interactables.map((it) => ({ label: lbl(it), pos: it.pos, range: it.range, enabled: (() => { try { return it.enabled(); } catch (e) { return null; } })() }));
}

// ---------- Erreichbarkeit (Sackgassen-Test) ----------
// Breitensuche über Landepunkte. Von jedem Punkt aus: 8 Richtungen, gehen, springen, Anlauf-Sprung.
export function reach(scene, opts = {}) {
  const cols = scene.getColliders(false);
  const maxNodes = opts.maxNodes || 5000, bound = opts.bound || 220, floorY = opts.floorY ?? -60;
  const dt = 1 / 60;
  const key = (p) => `${Math.round(p[0] / 0.6)},${Math.round(p[1] / 0.3)},${Math.round(p[2] / 0.6)}`;
  const nodes = new Map(), edges = new Map();
  const pl = new Player();
  const settle = (p0) => {
    pl.pos = [...p0]; pl.vel = [0, 0, 0]; pl.flipped = false; pl.onGround = false;
    const c = near(cols, p0[0], p0[2], 3);
    for (let i = 0; i < 180 && !pl.onGround; i++) movePlayer(pl, { fx: 0, fz: 0 }, dt, c);
    return pl.onGround ? [...pl.pos] : null;
  };
  const start = settle(scene.spawn.pos);
  if (!start) return { error: 'Startpunkt ohne Boden' };
  const variants = [
    { t: 0.28, run: false, jump: false },
    { t: 0.55, run: false, jump: true },
    { t: 0.62, run: true, jump: true },
  ];
  const q = [start]; nodes.set(key(start), start); edges.set(key(start), new Set());
  let voidEdges = 0;
  const expanded = new Set();
  while (q.length && expanded.size < maxNodes) {
    const p = q.shift(), kp = key(p);
    expanded.add(kp);
    const c = near(cols, p[0], p[2], 7);
    for (let d = 0; d < 8; d++) {
      const yaw = d * Math.PI / 4;
      for (const v of variants) {
        pl.pos = [...p]; pl.vel = [0, 0, 0]; pl.onGround = true; pl.yaw = yaw; pl.flipped = false;
        let i = 0, landed = false;
        const nIn = Math.round(v.t / dt);
        for (; i < 240; i++) {
          const inp = i < nIn ? { fx: 0, fz: 1, run: v.run, jump: v.jump && i === 0 } : { fx: 0, fz: 0 };
          movePlayer(pl, inp, dt, c);
          if (i >= nIn && pl.onGround && Math.hypot(pl.vel[0], pl.vel[2]) < 0.4) { landed = true; break; }
          if (pl.pos[1] < floorY) break;
        }
        if (!landed) { if (pl.pos[1] < floorY || i >= 240) voidEdges++; continue; }
        const np = [...pl.pos];
        if (Math.abs(np[0]) > bound || Math.abs(np[2]) > bound) continue;
        const kn = key(np);
        if (kn === kp) continue;
        edges.get(kp).add(kn);
        if (!nodes.has(kn)) { nodes.set(kn, np); edges.set(kn, new Set()); q.push(np); }
      }
    }
  }
  // Ziel: Aufwachen-Aktion in Reichweite
  const goals = wakeTargets(scene);
  const inGoal = (p) => goals.some((g) => {
    const e = [p[0], p[1] + PLAYER.eye, p[2]];
    return Math.hypot(e[0] - g.pos[0], e[1] - g.pos[1], e[2] - g.pos[2]) <= (g.range || 2.6) + 0.2;
  });
  const rev = new Map();
  for (const [a, s] of edges) for (const b of s) { if (!rev.has(b)) rev.set(b, []); rev.get(b).push(a); }
  const ok = new Set(), q2 = [];
  for (const [k, p] of nodes) if (inGoal(p)) { ok.add(k); q2.push(k); }
  while (q2.length) { const k = q2.shift(); for (const a of rev.get(k) || []) if (!ok.has(a)) { ok.add(a); q2.push(a); } }
  const traps = [...nodes.keys()].filter((k) => !ok.has(k) && expanded.has(k));
  return {
    start, nodes: expanded.size, capped: q.length > 0, voidEdges,
    goals: goals.map((g) => g.pos), goalNodes: [...nodes].filter(([, p]) => inGoal(p)).length,
    spawnCanReachGoal: ok.has(key(start)),
    traps: traps.length,
    pts: [...nodes].map(([k, p]) => [p[0], p[1], p[2], ok.has(k) ? 1 : expanded.has(k) ? 0 : 2]),
  };
}

// ---------- Kollisions-Test ----------
// Sucht Grafik-Teile in Körperhöhe, die fest wirken, aber keinen Collider haben.
export function ghostObjects(scene, log, reachPts) {
  const cols = scene.getColliders(false);
  const terrain = cols.terrain;
  const out = [];
  for (const g of log) {
    const w = g.max[0] - g.min[0], h = g.max[1] - g.min[1], d = g.max[2] - g.min[2];
    if (w < 0.5 || d < 0.5 || h < 0.7) continue;            // dünn, flach oder klein (Gras, Blumen)
    if (g.tris <= 2) continue;
    if (h > 20 && g.tris <= 24) continue;                    // Lichtsäulen                                // Bildtafeln und Glitzer (Fundstücke)
    const big = w > 5 || d > 5;
    if (w > 40 || d > 40) continue;                           // Boden, Himmel, Kulisse
    if (g.emi >= 1.5) continue;                               // Leuchtendes (Licht, Glühen)
    const cx = (g.min[0] + g.max[0]) / 2, cz = (g.min[2] + g.max[2]) / 2;
    const ground = terrain ? terrain(cx, cz) : 0;
    // Steht im Weg? Unterkante unter Kopfhöhe, Oberkante über Schritthöhe, relativ zu begehbarem Boden in der Nähe
    let floorNear = null;
    for (const p of reachPts || []) {
      if (p[0] > g.min[0] - 1 && p[0] < g.max[0] + 1 && p[2] > g.min[2] - 1 && p[2] < g.max[2] + 1) {
        if (floorNear === null || Math.abs(p[1] - g.min[1]) < Math.abs(floorNear - g.min[1])) floorNear = p[1];
      }
    }
    if (floorNear === null) continue;                         // nirgends begehbar in der Nähe
    if (g.min[1] > floorNear + 1.6 || g.max[1] < floorNear + 0.55) continue;
    // Kern des Objekts (innere 50 %) gegen Collider prüfen
    const kx0 = cx - w * 0.25, kx1 = cx + w * 0.25, kz0 = cz - d * 0.25, kz1 = cz + d * 0.25;
    const y0 = Math.max(g.min[1], floorNear + 0.55), y1 = Math.min(g.max[1], floorNear + 1.6);
    const hit = cols.some((c) => {
      const a = colAabb(c);
      return a.max[0] > kx0 && a.min[0] < kx1 && a.max[2] > kz0 && a.min[2] < kz1 && a.max[1] > y0 && a.min[1] < y1;
    }) || (terrain && terrain(cx, cz) > y0);
    if (!hit) out.push({ big, min: g.min.map((v) => +v.toFixed(2)), max: g.max.map((v) => +v.toFixed(2)), tris: g.tris, floor: +floorNear.toFixed(2), ground: +ground.toFixed(2) });
  }
  // Doppelte (gleiche Box) zusammenfassen
  const seen = new Set();
  return out.filter((o) => { const k = o.min.join() + o.max.join(); if (seen.has(k)) return false; seen.add(k); return true; });
}

// ---------- Karte von oben ----------
export function drawMap(scene, r, ghosts, size = 900) {
  const pts = r.pts || [];
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (const p of pts) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[2]); z1 = Math.max(z1, p[2]); }
  for (const g of r.goals || []) { x0 = Math.min(x0, g[0]); x1 = Math.max(x1, g[0]); z0 = Math.min(z0, g[2]); z1 = Math.max(z1, g[2]); }
  x0 -= 6; x1 += 6; z0 -= 6; z1 += 6;
  const s = size / Math.max(x1 - x0, z1 - z0);
  const cv = document.createElement('canvas'); cv.width = cv.height = size;
  const c = cv.getContext('2d');
  c.fillStyle = '#111'; c.fillRect(0, 0, size, size);
  const X = (x) => (x - x0) * s, Z = (z) => (z - z0) * s;
  c.fillStyle = 'rgba(150,150,170,0.35)';
  for (const col of scene.getColliders(false)) {
    const a = colAabb(col);
    if (a.max[0] - a.min[0] > 300) continue;
    c.fillRect(X(a.min[0]), Z(a.min[2]), Math.max(1, (a.max[0] - a.min[0]) * s), Math.max(1, (a.max[2] - a.min[2]) * s));
  }
  for (const p of pts) { c.fillStyle = p[3] === 1 ? '#3c6' : p[3] === 2 ? '#665' : '#e33'; c.fillRect(X(p[0]) - 2, Z(p[2]) - 2, 4, 4); }
  c.strokeStyle = '#f0f'; c.lineWidth = 2;
  for (const g of ghosts || []) c.strokeRect(X(g.min[0]), Z(g.min[2]), (g.max[0] - g.min[0]) * s, (g.max[2] - g.min[2]) * s);
  c.fillStyle = '#39f'; for (const g of r.goals || []) { c.beginPath(); c.arc(X(g[0]), Z(g[2]), 7, 0, 7); c.fill(); }
  if (r.start) { c.fillStyle = '#fd3'; c.beginPath(); c.arc(X(r.start[0]), Z(r.start[2]), 7, 0, 7); c.fill(); }
  c.fillStyle = '#ddd'; c.font = '14px sans-serif';
  c.fillText(`${scene.name}  grün: Weg zur Tür  rot: Sackgasse  grau: nicht untersucht  blau: Aufwachen  gelb: Start  violett: ohne Kollision`, 8, 18);
  return cv.toDataURL('image/png');
}
