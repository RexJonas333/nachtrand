// Traumtiefe: Jeder Durchgang („Weiterträumen“) senkt die Tiefe um eine Stufe.
// 0 erster Durchgang · 1 Ziffern neu verteilt, zwei Gesetze · 2 Zimmer mutieren, Wintergarten, neue Gesetze
// 3 Die Oberfläche lügt, Zimmer 14, etwas folgt dir in die Lobby.
import { Geo, BOX, cyl, sphere, torus } from '../core/geometry.js';
import { T, compose } from '../core/math.js';
import { mulberry32 } from '../core/rng.js';

export const MAX_DEPTH_NOW = 3;
export const DEPTH_COLORS = [[1, 0.85, 0.6], [0.75, 0.8, 1], [0.85, 0.6, 1], [0.6, 1, 0.85]];

export function depthOf(save) {
  if (save.depth === undefined) save.depth = Math.max(0, Math.min(MAX_DEPTH_NOW, (save.run || 1) - 1));
  if (save.maxDepth === undefined || save.maxDepth < save.depth) save.maxDepth = save.depth;
  return save.depth;
}

// ---------- Tiefe 2: Mutationen ----------
// Dinge am falschen Ort (Möbel aus der Lobby) und Schwerkraft-Inseln. Platz: neben den Fundorten,
// die erreichbar sind. Alles hilft oder stört nur leicht, nichts blockiert einen Weg.
function sofaGeo() {
  const g = new Geo();
  g.add(BOX, T(0, 0.25, 0, 0, 0, 0, 1.6, 0.4, 0.8), [0.5, 0.12, 0.16]);
  g.add(BOX, T(0, 0.7, -0.33, 0, 0, 0, 1.6, 0.6, 0.18), [0.5, 0.12, 0.16]);
  for (const s of [-1, 1]) g.add(BOX, T(s * 0.75, 0.5, 0, 0, 0, 0, 0.16, 0.45, 0.8), [0.45, 0.1, 0.14]);
  return g;
}
function lampGeo() {
  const g = new Geo();
  g.add(cyl(8, 0.15, 0.18, 0.04), T(0, 0, 0), [0.75, 0.6, 0.3]);
  g.add(cyl(6, 0.02, 0.02, 1.6), T(0, 0, 0), [0.75, 0.6, 0.3]);
  g.add(cyl(10, 0.14, 0.26, 0.3), T(0, 1.55, 0), [0.95, 0.85, 0.65], 1.6);
  return g;
}
function clockGeo() {
  const g = new Geo();
  g.add(BOX, T(0, 1.0, 0, 0, 0, 0, 0.55, 2.0, 0.35), [0.32, 0.18, 0.1]);
  g.add(cyl(16, 0.22, 0.22, 0.03), T(0, 1.65, 0.18, Math.PI / 2, 0, 0), [0.95, 0.92, 0.82], 0.4);
  g.add(BOX, T(0, 0.9, 0.18, 0, 0, 0, 0.08, 0.5, 0.02), [0.8, 0.6, 0.3], 0.6);
  return g;
}
function doorFrameGeo() {
  const g = new Geo();
  for (const s of [-1, 1]) g.add(BOX, T(s * 0.55, 1.1, 0, 0, 0, 0, 0.12, 2.2, 0.12), [0.45, 0.28, 0.18]);
  g.add(BOX, T(0, 2.25, 0, 0, 0, 0, 1.25, 0.14, 0.14), [0.45, 0.28, 0.18]);
  g.add(BOX, T(0, 1.1, 0, 0, 0, 0, 0.98, 2.1, 0.02), [0.6, 0.65, 1.0], 1.2);
  return g;
}
const PROPS = [sofaGeo, lampGeo, clockGeo, doorFrameGeo];

export function applyMutations(game, scene) {
  const S = game.save;
  if (depthOf(S) < 2 || !scene.roomNo || scene.roomNo > 12) return null;
  const rand = mulberry32((S.seed ^ (scene.roomNo * 131) ^ (S.nights * 977)) >>> 0);
  const spots = (scene.findTargets ? scene.findTargets() : []).slice();
  if (scene.spawn) spots.push(scene.spawn.pos);
  const props = [];
  const cols = scene.getColliders(false);
  const free = (x, z) => !cols.some((c) => c.type === 'box' ? x > c.min[0] - 0.9 && x < c.max[0] + 0.9 && z > c.min[2] - 0.9 && z < c.max[2] + 0.9 && c.max[1] > 0.3 && c.max[1] - c.min[1] < 30
    : Math.hypot(x - c.x, z - c.z) < c.r + 0.9);
  // Boden unter einer Stelle: Gelände oder oberste Box unterhalb der Fundhöhe
  const groundAt = (x, z, ymax) => {
    let best = cols.terrain ? cols.terrain(x, z) : null;
    for (const c of cols) {
      if (c.type !== 'box' || c.disabled) continue;
      if (x > c.min[0] && x < c.max[0] && z > c.min[2] && z < c.max[2] && c.max[1] <= ymax + 0.3 && (best === null || c.max[1] > best)) best = c.max[1];
    }
    return best !== null && ymax - best < 4 ? best : null;
  };
  // Dinge am falschen Ort: 3 Lobby-Möbel, je 3 bis 6 m neben einem Fundort
  for (let i = 0; i < 6 && props.length < 3; i++) {
    const s = spots[Math.floor(rand() * spots.length)];
    if (!s) break;
    const a = rand() * Math.PI * 2, d = 3 + rand() * 3;
    const x = s[0] + Math.cos(a) * d, z = s[2] + Math.sin(a) * d;
    if (!free(x, z)) continue;
    const y = groundAt(x, z, s[1]);
    if (y === null) continue;
    const k = Math.floor(rand() * PROPS.length);
    scene.add(PROPS[k](), { model: T(x, y, z, 0, rand() * 6, (rand() - 0.5) * 0.25) });
    const rad = [0.8, 0.2, 0.35, 0][k];
    if (rad) scene.cyl(x, z, rad, y, y + [1.0, 1.8, 2.0, 0][k]);
    props.push([x, y, z]);
  }
  // Schwerkraft-Inseln: Leuchtringe am Boden. Wer darin steht, wiegt fast nichts.
  const islands = [];
  const ringGeo = new Geo().add(torus(1.6, 0.05, 28, 4), T(0, 0.05, 0, Math.PI / 2, 0, 0), [0.75, 0.6, 1], 2.5);
  for (let i = 0; i < 8 && spots.length && islands.length < 2; i++) {
    const s = spots[(i * 3 + 1) % spots.length];
    const a = rand() * Math.PI * 2, d = 2 + rand() * 2;
    const p = [s[0] + Math.cos(a) * d, 0, s[2] + Math.sin(a) * d];
    const gy = groundAt(p[0], p[2], s[1]);
    if (gy === null) continue;
    p[1] = gy;
    islands.push({ p, d: scene.add(ringGeo, { model: T(p[0], p[1], p[2]), additive: true, unlit: true, alpha: 0.6 }) });
  }
  return {
    props, islands,
    gravity(feet) { return islands.some((i) => Math.hypot(feet[0] - i.p[0], feet[2] - i.p[2]) < 1.6 && Math.abs(feet[1] - i.p[1]) < 6) ? 0.18 : 1; },
    update(t) { for (const i of islands) { compose(i.d.model, i.p[0], i.p[1] + Math.sin(t * 1.3) * 0.08, i.p[2], 0, t * 0.4, 0); i.d.alpha = 0.45 + Math.sin(t * 2) * 0.15; } },
  };
}

// ---------- Tiefe 3: Die Oberfläche lügt ----------
// Nur Beschriftung und Text lügen. Was eine Aktion tut, bleibt gleich. Alles bleibt lösbar.
const LIES = ['E – nicht anfassen', 'E – geh weiter', 'E – das warst du', 'E – zu spät', 'E – aufwachen?', 'E – noch einmal'];
export function lieLabel(game, label, key) {
  if (depthOf(game.save) < 3 || typeof label !== 'string' || game.save.settings.grusel === 'sanft') return label;
  // Etwa jede zehnte Beschriftung lügt, aber nur für ein paar Sekunden
  const slot = Math.floor(performance.now() / 4000);
  let h = 0; for (const c of key + slot) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h % 10 === 0 ? LIES[h % LIES.length] : label;
}
export function lieLine(game, line) {
  if (depthOf(game.save) < 3 || game.save.settings.grusel === 'sanft') return line;
  return Math.random() < 0.12 ? game.dialogue.pickVariant('depth.lies') : line;
}
