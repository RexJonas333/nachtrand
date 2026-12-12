// Grafik I: mehr Einzelheiten, ohne den Stil zu ändern.
// - Lobby: Stuckleiste, Sockelleiste, Wandleuchten mit echtem Licht, Palmen
// - Zimmer 0: Fenster mit Mondlicht, Bauklötze, Teddy, Kissen, kleiner Tisch
// - Zimmer 1 bis 6: Kleinkram am Boden (zusammengefasst in einer Geometrie, ohne Kollision)
import { Geo, BOX, cyl, cone, sphere, torus } from '../core/geometry.js';
import { T } from '../core/math.js';
import { mulberry32 } from '../core/rng.js';

const BRASS = [0.8, 0.6, 0.28];

// ---------- Lobby ----------
export function lobbyDetail(scene, g, S = 8, H = 7) {
  const MOLD = [0.42, 0.28, 0.16], BASE = [0.16, 0.09, 0.06];
  // Stuckleiste unter der Decke (zweistufig, mit Messingkante)
  for (const [x, z, sx, sz] of [[0, -S + 0.1, S * 2, 0.2], [0, S - 0.1, S * 2, 0.2], [-S + 0.1, 0, 0.2, S * 2], [S - 0.1, 0, 0.2, S * 2]]) {
    g.add(BOX, T(x, H - 0.14, z, 0, 0, 0, sx, 0.22, sz), MOLD);
    g.add(BOX, T(x * 0.985, H - 0.3, z * 0.985, 0, 0, 0, sx === 0.2 ? 0.12 : sx, 0.06, sz === 0.2 ? 0.12 : sz), BRASS, 0.15);
  }
  // Sockelleiste mit Lücken für Türen und Durchgänge
  const base = (axis, fixed, from, to, skips) => {
    let a = from;
    for (const [s0, s1] of [...skips, [to, to]]) {
      if (s0 > a + 0.05) {
        const len = s0 - a, mid = (a + s0) / 2;
        if (axis === 'x') g.add(BOX, T(fixed, 0.09, mid, 0, 0, 0, 0.06, 0.18, len), BASE);
        else g.add(BOX, T(mid, 0.09, fixed, 0, 0, 0, len, 0.18, 0.06), BASE);
      }
      a = s1;
    }
  };
  base('x', -S + 0.04, -S, S, [[-6.9, -5.3]]);           // Glastür zum Wintergarten
  base('x', S - 0.04, -S, S, [[-1.7, 1.7]]);             // Flur
  base('z', -S + 0.04, -S, S, [[-5.6, -1.4]]);           // Schlüsselbrett, spätere Tür zu Zimmer 0
  base('z', S - 0.04, -S, S, [[-1.7, 1.7]]);             // Eingang
  // Wandleuchten: Messingarm, Schirm, warmes Licht
  const sconces = [[-S + 0.06, 2.6, -3.2, 1], [-S + 0.06, 2.6, 5.0, 1], [-4, 2.6, S - 0.06, 2], [4, 2.6, S - 0.06, 2]];
  const lights = [];
  for (const [x, y, z, w] of sconces) {
    const nx = w === 1 ? 1 : 0, nz = w === 2 ? -1 : 0;
    g.add(BOX, T(x, y, z, 0, 0, 0, w === 1 ? 0.04 : 0.18, 0.3, w === 1 ? 0.18 : 0.04), BRASS, 0.2);
    g.add(BOX, T(x + nx * 0.14, y, z + nz * 0.14, 0, 0, 0, w === 1 ? 0.28 : 0.03, 0.03, w === 1 ? 0.03 : 0.28), BRASS);
    g.add(cone(10, 0.13, 0.18), T(x + nx * 0.28, y + 0.02, z + nz * 0.28), [0.95, 0.78, 0.55], 0.9);
    g.add(sphere(6, 4), T(x + nx * 0.28, y + 0.06, z + nz * 0.28, 0, 0, 0, 0.05), [1, 0.86, 0.6], 3);
    lights.push({ pos: [x + nx * 0.4, y + 0.05, z + nz * 0.4], color: [0.95, 0.68, 0.4], range: 4.6 });
  }
  // Palmen in Kübeln
  const palm = (x, z, rot) => {
    g.add(cyl(10, 0.32, 0.25, 0.6), T(x, 0, z), [0.52, 0.27, 0.2]);
    g.add(torus(0.31, 0.03, 12, 4), T(x, 0.6, z, Math.PI / 2, 0, 0), BRASS, 0.1);
    g.add(cyl(6, 0.05, 0.07, 1.5), T(x, 0.55, z, 0.06, 0, 0.04), [0.4, 0.3, 0.18]);
    for (let i = 0; i < 9; i++) {
      const a = rot + (i / 9) * Math.PI * 2, tilt = 0.9 + (i % 3) * 0.25;
      g.add(BOX, T(x + Math.cos(a) * 0.35, 2.0 - (i % 3) * 0.08, z + Math.sin(a) * 0.35, 0, -a, -tilt + Math.PI / 2, 0.9, 0.03, 0.2), [0.2 + (i % 2) * 0.05, 0.42, 0.22]);
    }
    scene.cyl(x, z, 0.35, 0, 0.6);
  };
  palm(-7.2, -7.25, 0.3);
  palm(6.6, 7.3, 1.1);
  return lights;
}

// ---------- Zimmer 0 ----------
export function room0Detail(scene, g, W = 2.3, D = 2.3) {
  // Fenster über dem Bett, kühles Mondlicht
  g.add(BOX, T(-W + 0.04, 1.55, -0.8, 0, 0, 0, 0.05, 0.9, 0.8), [0.95, 0.93, 0.88]);
  g.add(BOX, T(-W + 0.06, 1.55, -0.8, 0, 0, 0, 0.03, 0.8, 0.7), [0.45, 0.55, 0.95], 1.6);
  g.add(BOX, T(-W + 0.08, 1.55, -0.8, 0, 0, 0, 0.03, 0.8, 0.04), [0.95, 0.93, 0.88]);
  g.add(BOX, T(-W + 0.08, 1.55, -0.8, 0, 0, 0, 0.03, 0.04, 0.7), [0.95, 0.93, 0.88]);
  g.add(sphere(10, 8), T(-W + 0.07, 1.75, -0.95, 0, 0, 0, 0.012, 0.09, 0.09), [1, 0.98, 0.85], 3);
  // Vorhang
  for (let i = 0; i < 5; i++) g.add(BOX, T(-W + 0.12, 1.5, -0.32 + i * 0.05, 0, 0, Math.sin(i) * 0.04, 0.03, 1.2, 0.06), [0.85, 0.55, 0.6]);
  // Kissen und Teddy auf dem Bett
  g.add(BOX, T(-W + 0.55, 0.53, 0.25, 0.1, 0, 0, 0.6, 0.12, 0.35), [0.98, 0.97, 0.95]);
  const bear = [-W + 0.35, 0.6, 0.55];
  g.add(sphere(10, 8), T(bear[0], bear[1], bear[2], 0, 0, 0, 0.11, 0.13, 0.1), [0.62, 0.42, 0.26]);
  g.add(sphere(10, 8), T(bear[0], bear[1] + 0.17, bear[2], 0, 0, 0, 0.085), [0.62, 0.42, 0.26]);
  for (const s of [-1, 1]) {
    g.add(sphere(6, 4), T(bear[0] + s * 0.07, bear[1] + 0.25, bear[2], 0, 0, 0, 0.035), [0.55, 0.36, 0.22]);
    g.add(sphere(6, 4), T(bear[0] + s * 0.11, bear[1] - 0.02, bear[2] + 0.04, 0, 0, 0, 0.045), [0.6, 0.4, 0.25]);
  }
  g.add(sphere(6, 4), T(bear[0], bear[1] + 0.15, bear[2] + 0.08, 0, 0, 0, 0.03, 0.025, 0.02), [0.85, 0.72, 0.58]);
  // Bauklötze auf dem Teppich
  const cols = [[0.9, 0.3, 0.25], [0.25, 0.5, 0.9], [0.95, 0.8, 0.25], [0.3, 0.75, 0.4]];
  [[0.6, 0.06, 0.2, 0.2], [0.72, 0.06, 0.32, 0.9], [0.66, 0.18, 0.26, 0.4], [-0.2, 0.06, 0.75, 1.3], [0.05, 0.06, 0.95, 0.1]].forEach(([x, y, z, r], i) => {
    g.add(BOX, T(x, y, z, 0, r, 0, 0.12, 0.12, 0.12), cols[i % 4]);
  });
  scene.box(0.5, 0, 0.1, 0.85, 0.25, 0.45);
  // Kleiner Tisch mit Stiften und Lampe an der rechten Wand
  g.add(BOX, T(W - 0.32, 0.52, 1.0, 0, 0, 0, 0.55, 0.04, 0.7), [0.95, 0.92, 0.85]);
  for (const [dx, dz] of [[-0.22, -0.3], [0.22, -0.3], [-0.22, 0.3], [0.22, 0.3]]) g.add(BOX, T(W - 0.32 + dx, 0.25, 1.0 + dz, 0, 0, 0, 0.04, 0.5, 0.04), [0.85, 0.8, 0.72]);
  for (let i = 0; i < 5; i++) g.add(cyl(5, 0.008, 0.008, 0.14), T(W - 0.35 + i * 0.02, 0.55, 0.8, Math.PI / 2, 0.3 * i, 0), cols[i % 4]);
  g.add(BOX, T(W - 0.3, 0.55, 1.15, 0, 0.2, 0, 0.21, 0.01, 0.29), [0.98, 0.98, 0.96]);
  scene.box(W - 0.62, 0, 0.62, W, 0.56, 1.38);
  return [
    { pos: [-W + 0.5, 1.6, -0.8], color: [0.35, 0.42, 0.85], range: 3.2 },
    { pos: [0.9, 0.25, 1.6], color: [1.0, 0.78, 0.42], range: 2.6 },
  ];
}

// ---------- Kleinkram am Boden ----------
const KINDS = {
  // Zimmer 1, Salzebene: Kristallgruppen und feine Salzkrusten
  salt: (g, x, y, z, r) => {
    const n = 2 + Math.floor(r() * 4);
    for (let i = 0; i < n; i++) g.add(cone(4, 0.03 + r() * 0.05, 0.1 + r() * 0.25), T(x + (r() - 0.5) * 0.3, y, z + (r() - 0.5) * 0.3, (r() - 0.5) * 0.5, r() * 6, (r() - 0.5) * 0.5), [0.96, 0.95, 1], 0.12);
    if (r() < 0.4) g.add(cyl(6, 0.25 + r() * 0.3, 0.3 + r() * 0.3, 0.02), T(x, y, z, 0, r(), 0), [0.9, 0.88, 0.92]);
  },
  // Zimmer 3, Wald: Grasbüschel, Laub, kleine Pilze, Steine
  forest: (g, x, y, z, r) => {
    const k = r();
    if (k < 0.45) for (let i = 0; i < 5; i++) g.add(cone(3, 0.02, 0.2 + r() * 0.25), T(x + (r() - 0.5) * 0.25, y, z + (r() - 0.5) * 0.25, (r() - 0.5) * 0.6, 0, (r() - 0.5) * 0.6), [0.42 + r() * 0.1, 0.48 + r() * 0.12, 0.18]);
    else if (k < 0.75) for (let i = 0; i < 4; i++) g.add(BOX, T(x + (r() - 0.5) * 0.6, y + 0.01, z + (r() - 0.5) * 0.6, 0, r() * 6, 0, 0.1, 0.008, 0.06), [0.7 + r() * 0.2, 0.42 + r() * 0.2, 0.15]);
    else if (k < 0.9) { g.add(cyl(5, 0.015, 0.02, 0.08), T(x, y, z), [0.92, 0.88, 0.8]); g.add(sphere(6, 4), T(x, y + 0.08, z, 0, 0, 0, 0.05, 0.025, 0.05), [0.8, 0.3, 0.22]); }
    else g.add(sphere(5, 4), T(x, y, z, 0, r(), 0, 0.12 + r() * 0.1, 0.06, 0.1), [0.48, 0.46, 0.4], 0, { jitter: 0.02 });
  },
  // Zimmer 4, Teppichmeer: lose Seiten, Knöpfe, Fransen
  carpet: (g, x, y, z, r) => {
    const k = r();
    if (k < 0.5) g.add(BOX, T(x, y + 0.01, z, 0, r() * 6, 0, 0.16, 0.004, 0.22), [0.95, 0.93, 0.85]);
    else if (k < 0.8) g.add(cyl(8, 0.03, 0.03, 0.012), T(x, y, z), [0.8, 0.6, 0.25], 0.2);
    else for (let i = 0; i < 6; i++) g.add(BOX, T(x + i * 0.04, y + 0.005, z, 0, 0, 0, 0.012, 0.01, 0.14), [0.92, 0.85, 0.7]);
  },
  // Zimmer 5, Stadt: Pfützen, Zeitungsfetzen, Pflastersteine, Laub
  city: (g, x, y, z, r) => {
    const k = r();
    if (k < 0.3) g.add(cyl(10, 0.3 + r() * 0.5, 0.3 + r() * 0.5, 0.01), T(x, y + 0.006, z, 0, r(), 0, 1, 1, 0.6 + r() * 0.4), [0.26, 0.3, 0.42], 0.1);
    else if (k < 0.6) g.add(BOX, T(x, y + 0.01, z, 0, r() * 6, (r() - 0.5) * 0.2, 0.3, 0.004, 0.22), [0.75, 0.73, 0.68]);
    else if (k < 0.85) for (let i = 0; i < 3; i++) g.add(BOX, T(x + (r() - 0.5) * 0.4, y + 0.02, z + (r() - 0.5) * 0.4, 0, r(), 0, 0.2, 0.04, 0.14), [0.3, 0.3, 0.36]);
    else g.add(BOX, T(x, y + 0.005, z, 0, r() * 6, 0, 0.08, 0.005, 0.05), [0.5, 0.35, 0.2]);
  },
  // Zimmer 6, Wüste: Kiesel, trockenes Gras, kleine Zahnräder im Sand
  desert: (g, x, y, z, r) => {
    const k = r();
    if (k < 0.4) for (let i = 0; i < 3; i++) g.add(sphere(5, 4), T(x + (r() - 0.5) * 0.4, y, z + (r() - 0.5) * 0.4, 0, r(), 0, 0.05 + r() * 0.06, 0.03, 0.05), [0.58, 0.46, 0.34]);
    else if (k < 0.75) for (let i = 0; i < 6; i++) g.add(cone(3, 0.012, 0.18 + r() * 0.2), T(x, y, z, (r() - 0.5) * 1.0, r() * 6, (r() - 0.5) * 1.0), [0.72, 0.6, 0.35]);
    else { g.add(torus(0.08 + r() * 0.06, 0.02, 10, 4), T(x, y + 0.02, z, Math.PI / 2 + 0.3, 0, r()), [0.55, 0.38, 0.22], 0.05); }
  },
  // Zimmer 7, Weizenmeer: Mohn, Kornblumen, abgeknickte Ähren
  wheat: (g, x, y, z, r) => {
    const k = r();
    if (k < 0.45) { g.add(cyl(4, 0.006, 0.008, 0.55), T(x, y, z, (r() - 0.5) * 0.3, 0, (r() - 0.5) * 0.3), [0.4, 0.55, 0.25]); g.add(sphere(6, 4), T(x, y + 0.56, z, 0, 0, 0, 0.06, 0.03, 0.06), [0.92, 0.18, 0.12], 0.2); }
    else if (k < 0.75) { g.add(cyl(4, 0.006, 0.008, 0.45), T(x, y, z), [0.4, 0.55, 0.25]); g.add(sphere(6, 4), T(x, y + 0.46, z, 0, 0, 0, 0.045), [0.35, 0.45, 0.95], 0.2); }
    else for (let i = 0; i < 3; i++) g.add(cone(4, 0.025, 0.22), T(x + (r() - 0.5) * 0.3, y + 0.03, z + (r() - 0.5) * 0.3, Math.PI / 2 - 0.2, r() * 6, 0), [0.9, 0.72, 0.35]);
  },
  // Zimmer 8, Nachtstraße: Katzenaugen, Laub, ein verlorener Handschuh
  road: (g, x, y, z, r) => {
    const k = r();
    if (k < 0.5) g.add(BOX, T(Math.round(x / 3.5) * 3.5, y + 0.02, z, 0, 0, 0, 0.1, 0.04, 0.16), [1, 0.82, 0.4], 1.4);
    else if (k < 0.9) for (let i = 0; i < 3; i++) g.add(BOX, T(x + (r() - 0.5) * 0.6, y + 0.006, z + (r() - 0.5) * 0.6, 0, r() * 6, 0, 0.09, 0.006, 0.06), [0.45, 0.32, 0.2]);
    else g.add(BOX, T(x, y + 0.02, z, 0, r() * 6, 0, 0.12, 0.04, 0.2), [0.6, 0.2, 0.2]);
  },
  // Zimmer 9, Archiv: Karteikarten, Bücherstapel, Siegel
  archive: (g, x, y, z, r) => {
    const k = r();
    if (k < 0.55) for (let i = 0; i < 2 + Math.floor(r() * 3); i++) g.add(BOX, T(x + (r() - 0.5) * 0.4, y + 0.004 + i * 0.002, z + (r() - 0.5) * 0.4, 0, r() * 6, 0, 0.15, 0.003, 0.1), [0.92, 0.88, 0.76]);
    else if (k < 0.9) { const n = 2 + Math.floor(r() * 4); for (let i = 0; i < n; i++) g.add(BOX, T(x, y + 0.035 + i * 0.07, z, 0, (r() - 0.5) * 0.5, 0, 0.3, 0.065, 0.22), [0.3 + r() * 0.4, 0.15 + r() * 0.2, 0.12 + r() * 0.2]); }
    else g.add(cyl(10, 0.04, 0.04, 0.012), T(x, y, z), [0.7, 0.12, 0.12], 0.1);
  },
  // Zimmer 10, Mondgarten: leuchtende Kiesel und kleine Mondblumen auf den Trittsteinen
  moon: (g, x, y, z, r) => {
    if (r() < 0.6) g.add(sphere(5, 4), T(x, y + 0.02, z, 0, 0, 0, 0.04 + r() * 0.04, 0.025, 0.04), [0.75, 0.85, 1], 1.0);
    else { g.add(cyl(4, 0.006, 0.008, 0.18), T(x, y, z), [0.4, 0.55, 0.6]); for (let i = 0; i < 5; i++) { const a = i * 1.256; g.add(BOX, T(x + Math.cos(a) * 0.03, y + 0.19, z + Math.sin(a) * 0.03, 0, -a, 0.5, 0.05, 0.006, 0.025), [0.85, 0.92, 1], 1.4); } }
  },
  // Zimmer 11, Schulflur: Papierkugeln, Kreidestücke, ein Radiergummi
  school: (g, x, y, z, r) => {
    const k = r();
    if (k < 0.5) g.add(sphere(5, 4), T(x, y + 0.04, z, r(), r(), r(), 0.045), [0.95, 0.95, 0.92], 0, { jitter: 0.012 });
    else if (k < 0.85) g.add(cyl(5, 0.008, 0.008, 0.06), T(x, y + 0.008, z, Math.PI / 2, r() * 6, 0), [0.98, 0.98, 0.95]);
    else g.add(BOX, T(x, y + 0.01, z, 0, r() * 6, 0, 0.05, 0.02, 0.025), [0.9, 0.4, 0.5]);
  },
  // Zimmer 12, Wolken: Rosenblätter auf dem Teppich, kleine Wolkenbäusche
  cloud: (g, x, y, z, r) => {
    for (let i = 0; i < 3; i++) g.add(BOX, T(x + (r() - 0.5) * 0.3, y + 0.004, z + (r() - 0.5) * 0.3, 0, r() * 6, 0, 0.05, 0.003, 0.035), [0.85, 0.15, 0.25], 0.1);
  },
  // Wintergarten: Laub, Blütenblätter, Pfützen auf den Fliesen
  garden: (g, x, y, z, r) => {
    const k = r();
    if (k < 0.45) for (let i = 0; i < 3; i++) g.add(BOX, T(x + (r() - 0.5) * 0.4, y + 0.006, z + (r() - 0.5) * 0.4, 0, r() * 6, 0, 0.08, 0.005, 0.05), [0.35, 0.55, 0.3]);
    else if (k < 0.75) for (let i = 0; i < 4; i++) g.add(BOX, T(x + (r() - 0.5) * 0.3, y + 0.005, z + (r() - 0.5) * 0.3, 0, r() * 6, 0, 0.03, 0.003, 0.025), [0.95, 0.75, 0.8], 0.1);
    else g.add(cyl(12, 0.18 + r() * 0.15, 0.18 + r() * 0.15, 0.006), T(x, y + 0.004, z, 0, r(), 0, 1, 1, 0.7), [0.32, 0.4, 0.48], 0.12);
  },
};

// Streut Kleinkram um den Startpunkt auf freien Boden (gleiche Höhe ± stepUp), deterministisch je Zimmer.
export function scatterDetail(scene, kind, opts = {}) {
  const fn = KINDS[kind];
  const sp = scene.spawn;
  if (!fn || !sp) return null;
  const rand = mulberry32(opts.seed || 4711);
  const cols = scene.getColliders(false);
  const groundAt = (x, z, ymax) => {
    let best = cols.terrain ? cols.terrain(x, z) : null;
    for (const c of cols) {
      if (c.type !== 'box' || c.disabled) continue;
      if (x > c.min[0] && x < c.max[0] && z > c.min[2] && z < c.max[2] && c.max[1] <= ymax + 0.3 && (best === null || c.max[1] > best)) best = c.max[1];
    }
    return best;
  };
  const blocked = (x, z, y) => cols.some((c) => !c.disabled && (c.type === 'box'
    ? x > c.min[0] - 0.15 && x < c.max[0] + 0.15 && z > c.min[2] - 0.15 && z < c.max[2] + 0.15 && c.max[1] > y + 0.05 && c.min[1] < y + 1
    : Math.hypot(x - c.x, z - c.z) < c.r + 0.15 && c.y1 > y + 0.05 && c.y0 < y + 1));
  const g = new Geo(rand);
  const R = opts.radius || 22, n = opts.count || 160, y0 = sp.pos[1], step = opts.step ?? 2;
  let placed = 0;
  for (let i = 0; i < n * 3 && placed < n; i++) {
    const a = rand() * Math.PI * 2, d = 1.2 + Math.sqrt(rand()) * R;
    const x = sp.pos[0] + Math.cos(a) * d, z = sp.pos[2] + Math.sin(a) * d;
    const y = groundAt(x, z, y0 + step);
    if (y === null || Math.abs(y - y0) > step || blocked(x, z, y)) continue;
    fn(g, x, y, z, rand);
    placed++;
  }
  if (placed) scene.add(g, { pattern: opts.pattern || 0 });
  return placed;
}
