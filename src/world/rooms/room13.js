// Zimmer 13 – ein ganz normales Jugendzimmer bei Nacht.
// Kein Nebel, keine Nachbearbeitung, keine Musik. Nur Raumton und ein Lüfter.
// Am Schreibtisch schläft jemand, den Kopf auf der Tastatur. Auf dem Bildschirm: die Lobby, live.
// Man kann nichts aufheben. Man kann sich umsehen und den Bildschirm berühren.
import { Geo, BOX, cyl, sphere, torus, QUAD, OCTA } from '../../core/geometry.js';
import { T, compose, m4, perspective, lookAt, invert } from '../../core/math.js';
import { mulberry32 } from '../../core/rng.js';
import { drawSign, drawNightWindow } from '../../core/textures.js';
import { Scene } from '../scene.js';
import { buildHeldGeo } from '../heldItem.js';
import { buildFindGeo } from '../findModels.js';
import { buildRealGeo } from './room00.js';
import { buildDreamerGeo } from '../dreamer.js';
import { buildLobby } from '../lobby.js';

const WALL = [0.74, 0.72, 0.68], LAM = [0.55, 0.43, 0.32], DESK = [0.86, 0.85, 0.82];
const W = 1.9, D = 1.9, H = 2.55;   // halbe Breite, halbe Tiefe, Höhe

function sleeperGeo() {
  const g = new Geo();
  const hoodie = [0.36, 0.38, 0.42], jeans = [0.2, 0.24, 0.34], skin = [0.86, 0.72, 0.62], hair = [0.16, 0.11, 0.08];
  // Stuhl (Bürostuhl)
  g.add(cyl(16, 0.04, 0.04, 0.42), T(0, 0.08, 0), [0.15, 0.15, 0.16]);
  for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; g.add(BOX, T(Math.cos(a) * 0.2, 0.06, Math.sin(a) * 0.2, 0, -a, 0, 0.4, 0.04, 0.05), [0.12, 0.12, 0.13]); g.add(sphere(8, 5), T(Math.cos(a) * 0.38, 0.03, Math.sin(a) * 0.38, 0, 0, 0, 0.03), [0.1, 0.1, 0.1]); }
  g.add(BOX, T(0, 0.5, 0, 0, 0, 0, 0.5, 0.08, 0.48), [0.18, 0.18, 0.2]);
  g.add(BOX, T(0, 0.9, 0.27, -0.12, 0, 0, 0.46, 0.7, 0.06), [0.18, 0.18, 0.2]);
  // Körper, vornübergebeugt auf den Schreibtisch
  g.add(BOX, T(-0.1, 0.6, -0.12, 0, 0, 0, 0.15, 0.15, 0.48), jeans);
  g.add(BOX, T(0.1, 0.6, -0.12, 0, 0, 0, 0.15, 0.15, 0.48), jeans);
  g.add(BOX, T(-0.1, 0.33, -0.36, 0, 0, 0, 0.13, 0.5, 0.13), jeans);
  g.add(BOX, T(0.1, 0.33, -0.36, 0, 0, 0, 0.13, 0.5, 0.13), jeans);
  g.add(sphere(14, 10), T(0, 0.92, -0.08, -0.85, 0, 0, 0.24, 0.36, 0.17), hoodie);
  g.add(sphere(12, 8), T(0, 1.13, -0.34, -0.5, 0, 0, 0.22, 0.12, 0.2), hoodie);
  // Arme verschränkt auf dem Tisch, Kopf darauf
  for (const s of [-1, 1]) {
    g.add(sphere(10, 6), T(s * 0.25, 1.05, -0.4, -1.0, s * 0.3, 0, 0.07, 0.22, 0.07), hoodie);
    g.add(sphere(10, 6), T(s * 0.12, 0.97, -0.66, 0, s * 1.2, Math.PI / 2, 0.06, 0.2, 0.06), hoodie);
    g.add(sphere(8, 6), T(-s * 0.08, 0.97, -0.68, 0, 0, 0, 0.05), skin);
  }
  g.add(sphere(16, 12), T(0, 1.1, -0.6, 0, 0, 0, 0.12, 0.11, 0.13), skin);
  g.add(sphere(16, 12), T(0, 1.15, -0.57, 0, 0, 0, 0.13, 0.11, 0.13), hair);
  g.add(sphere(10, 6), T(0.04, 1.18, -0.48, 0.4, 0, 0.3, 0.1, 0.06, 0.08), hair);
  // Kapuze
  g.add(sphere(12, 8), T(0, 1.13, -0.42, -0.6, 0, 0, 0.17, 0.09, 0.12), hoodie.map((v) => v * 0.9));
  return g;
}

// Fenster am Morgen: Himmel, Sonne, Dächer. Offen: heller, ohne Scheibe.
function drawMorningWindow(open) {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const x = c.getContext('2d');
  const gr = x.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, open ? '#8fc3f2' : '#7fb0dc'); gr.addColorStop(0.7, '#f3d9b8'); gr.addColorStop(1, '#f7c99a');
  x.fillStyle = gr; x.fillRect(0, 0, 256, 256);
  x.fillStyle = 'rgba(255,245,220,0.95)'; x.beginPath(); x.arc(70, 170, 26, 0, Math.PI * 2); x.fill();
  x.fillStyle = 'rgba(255,255,255,0.55)';
  for (const [cx, cy, r] of [[170, 60, 22], [192, 64, 16], [150, 66, 14], [60, 90, 12], [78, 92, 10]]) { x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); x.fill(); }
  x.fillStyle = '#6d5a55';
  for (let i = 0; i < 8; i++) { const w = 26 + (i * 37) % 22, h = 20 + (i * 53) % 34; x.fillRect(i * 34 - 6, 256 - h, w, h); x.beginPath(); x.moveTo(i * 34 - 8, 256 - h); x.lineTo(i * 34 - 6 + w / 2, 240 - h); x.lineTo(i * 34 - 4 + w, 256 - h); x.fill(); }
  if (!open) { x.fillStyle = 'rgba(255,255,255,0.08)'; x.fillRect(0, 0, 256, 256); }
  return c;
}

export function buildRoom13(game) {
  const r = game.renderer;
  const scene = new Scene(r, 'room13');
  scene.music = 'room13';
  scene.drainsClarity = false;
  scene.noPost = true;
  scene.noLaws = true;
  scene.noWeather = true;
  scene.noFade = true;
  scene.frozen = true;
  scene.hideHeld = true;
  const rand = mulberry32(1313);
  const g = new Geo(rand);
  const S = game.save;
  // Filmende: Morgen. Du bist jetzt die Person am Schreibtisch.
  const morning = game.filmMode === 'morning';

  // Boden: Laminat
  for (let z = -D; z < D; z += 0.2) {
    let x = -W;
    while (x < W) { const l = Math.min(W - x, 0.8 + rand() * 0.6); g.add(BOX, T(x + l / 2, -0.01, z + 0.1, 0, 0, 0, l - 0.005, 0.02, 0.195), LAM, 0, { jitter: 0.05 }); x += l; }
  }
  scene.box(-W, -1, -D, W, 0, D);
  // Wände, Decke, Sockelleisten
  g.add(BOX, T(0, H / 2, -D, 0, 0, 0, W * 2, H, 0.05), WALL);
  g.add(BOX, T(0, H / 2, D, 0, 0, 0, W * 2, H, 0.05), WALL);
  g.add(BOX, T(W, H / 2, 0, 0, 0, 0, 0.05, H, D * 2), WALL);
  // linke Wand mit Fensteröffnung
  g.add(BOX, T(-W, 0.5, 0, 0, 0, 0, 0.05, 1.0, D * 2), WALL);
  g.add(BOX, T(-W, 2.3, 0, 0, 0, 0, 0.05, 0.5, D * 2), WALL);
  g.add(BOX, T(-W, 1.55, -1.25, 0, 0, 0, 0.05, 1.1, 1.3), WALL);
  g.add(BOX, T(-W, 1.55, 1.15, 0, 0, 0, 0.05, 1.1, 1.5), WALL);
  g.add(BOX, T(0, H, 0, 0, 0, 0, W * 2, 0.05, D * 2), [0.85, 0.84, 0.82]);
  for (const [x, z, sx, sz] of [[0, -D + 0.02, W * 2, 0.02], [0, D - 0.02, W * 2, 0.02], [W - 0.02, 0, 0.02, D * 2], [-W + 0.02, 0, 0.02, D * 2]]) g.add(BOX, T(x, 0.04, z, 0, 0, 0, sx, 0.08, sz), [0.9, 0.9, 0.88]);
  // Tür hinter dir (geschlossen)
  g.add(BOX, T(0.9, 1.0, D - 0.04, 0, 0, 0, 0.86, 2.0, 0.04), [0.92, 0.91, 0.88]);
  g.add(BOX, T(0.58, 1.0, D - 0.08, 0, 0, 0, 0.12, 0.02, 0.04), [0.7, 0.7, 0.72]);
  // Fenster mit Nacht, Rahmen, Fensterbrett, Vorhänge
  const nightTex = scene.tex(morning ? drawMorningWindow(false) : drawNightWindow(256, 256, 31));
  const windowD = scene.add(new Geo().add(QUAD, T(-W - 0.03, 1.55, -0.05, 0, Math.PI / 2, 0, 1.1, 1.1, 1), [1, 1, 1]), { tex: nightTex, unlit: true, emiBoost: morning ? 1 : 0.6 });
  for (const z of [-0.6, 0.5]) g.add(BOX, T(-W + 0.02, 1.55, z, 0, 0, 0, 0.06, 1.12, 0.05), [0.95, 0.95, 0.94]);
  for (const y of [1.0, 2.1]) g.add(BOX, T(-W + 0.02, y, -0.05, 0, 0, 0, 0.06, 0.05, 1.12), [0.95, 0.95, 0.94]);
  g.add(BOX, T(-W + 0.02, 1.55, -0.05, 0, 0, 0, 0.04, 0.03, 1.1), [0.95, 0.95, 0.94]);
  g.add(BOX, T(-W + 0.12, 0.98, -0.05, 0, 0, 0, 0.26, 0.04, 1.3), [0.93, 0.93, 0.91]);
  for (const [z, w] of [[-0.85, 0.5], [0.85, 0.42]]) for (let k = 0; k < 6; k++) g.add(BOX, T(-W + 0.12 + (k % 2) * 0.03, 1.6, z - w / 2 + k * w / 5, 0, 0, 0, 0.03, 2.0, w / 5.5), [0.3, 0.36, 0.48]);
  // Schreibtisch an der Wand vor dir
  g.add(BOX, T(0, 0.74, -D + 0.38, 0, 0, 0, 1.5, 0.035, 0.7), DESK);
  for (const x of [-0.7, 0.7]) for (const z of [-D + 0.08, -D + 0.68]) g.add(BOX, T(x, 0.37, z, 0, 0, 0, 0.04, 0.74, 0.04), [0.3, 0.3, 0.32]);
  scene.box(-0.75, 0, -D, 0.75, 0.76, -D + 0.73);
  // Bildschirm
  g.add(BOX, T(0, 0.76, -D + 0.2, 0, 0, 0, 0.22, 0.012, 0.16), [0.1, 0.1, 0.11]);
  g.add(BOX, T(0, 0.9, -D + 0.15, 0, 0, 0, 0.04, 0.28, 0.03), [0.1, 0.1, 0.11]);
  g.add(BOX, T(0, 1.12, -D + 0.18, 0, 0, 0, 0.66, 0.4, 0.03), [0.06, 0.06, 0.07]);
  const screenD = scene.add(new Geo().add(QUAD, T(0, 1.12, -D + 0.197, 0, 0, 0, 0.62, 0.36, 1), [1, 1, 1]), { unlit: true });
  // Tastatur, Maus, Becher, Telefon, Papiere, Lampe (aus), Kabel
  g.add(BOX, T(0, 0.765, -D + 0.5, 0, 0, 0, 0.44, 0.02, 0.14), [0.15, 0.15, 0.16]);
  for (let i = 0; i < 4; i++) for (let k = 0; k < 13; k++) g.add(BOX, T(-0.2 + k * 0.033, 0.778, -D + 0.45 + i * 0.03, 0, 0, 0, 0.026, 0.008, 0.024), [0.22, 0.22, 0.24]);
  g.add(sphere(10, 6), T(0.36, 0.77, -D + 0.52, 0, 0.2, 0, 0.03, 0.018, 0.05), [0.18, 0.18, 0.2]);
  g.add(cyl(16, 0.04, 0.035, 0.1), T(-0.5, 0.757, -D + 0.35), [0.75, 0.3, 0.25]);
  g.add(torus(0.03, 0.008, 10, 5, Math.PI), T(-0.545, 0.81, -D + 0.35, Math.PI / 2, 0, Math.PI / 2), [0.75, 0.3, 0.25]);
  g.add(BOX, T(0.55, 0.758, -D + 0.3, 0, 0.3, 0, 0.07, 0.008, 0.14), [0.08, 0.08, 0.09]);
  const phone = scene.add(new Geo().add(BOX, T(0.55, 0.763, -D + 0.3, 0, 0.3, 0, 0.06, 0.002, 0.125), [0.6, 0.75, 1.0], 2), { visible: false });
  for (let i = 0; i < 5; i++) g.add(BOX, T(-0.35 + i * 0.01, 0.759 + i * 0.002, -D + 0.18, 0, 0.1 * i - 0.2, 0, 0.21, 0.002, 0.29), [0.96, 0.96, 0.94]);
  g.add(cyl(12, 0.07, 0.08, 0.02), T(0.6, 0.757, -D + 0.12), [0.2, 0.2, 0.22]);
  g.add(cyl(6, 0.008, 0.008, 0.35), T(0.6, 0.77, -D + 0.12, 0.2, 0, 0), [0.2, 0.2, 0.22]);
  g.add(cyl(12, 0.05, 0.1, 0.12), T(0.6, 1.08, -D + 0.18, -0.4, 0, 0), [0.2, 0.2, 0.22]);
  // Der Gegenstand aus der Figurenwahl liegt neben ihm
  const held = buildHeldGeo(S.heldItem || 'laterne');
  scene.add(held, { model: T(-0.42, 0.85, -D + 0.55, 0, 0.6, 0.0, 1.0) });
  // Der Schlafende
  if (!morning) {
    scene.add(sleeperGeo(), { model: T(0, 0, -D + 0.98) });
    scene.cyl(0, -D + 0.98, 0.35, 0, 1.3);
  }
  // Bett rechts, ungemacht
  g.add(BOX, T(W - 0.5, 0.2, 0.4, 0, 0, 0, 0.95, 0.3, 2.0), [0.4, 0.3, 0.22]);
  g.add(BOX, T(W - 0.5, 0.42, 0.4, 0, 0, 0, 0.9, 0.16, 1.95), [0.9, 0.9, 0.92]);
  g.add(sphere(12, 6), T(W - 0.55, 0.52, 0.55, 0.1, 0.2, 0, 0.45, 0.1, 0.75), [0.36, 0.42, 0.52]);
  g.add(sphere(12, 6), T(W - 0.5, 0.56, -0.38, 0, 0, 0, 0.32, 0.08, 0.18), [0.95, 0.95, 0.95]);
  scene.box(W - 1, 0, -0.6, W, 0.6, 1.4);
  // Regal mit Büchern, Poster
  g.add(BOX, T(W - 0.12, 1.6, -1.2, 0, 0, 0, 0.24, 0.02, 0.9), DESK);
  for (let i = 0; i < 14; i++) g.add(BOX, T(W - 0.14, 1.72, -1.6 + i * 0.05, 0, 0, (rand() - 0.5) * 0.1, 0.18, 0.2 + rand() * 0.06, 0.04), [0.3 + rand() * 0.5, 0.25 + rand() * 0.4, 0.3 + rand() * 0.4]);
  const poster = document.createElement('canvas'); poster.width = 256; poster.height = 360;
  { const c = poster.getContext('2d'); c.fillStyle = '#1b2440'; c.fillRect(0, 0, 256, 360); c.fillStyle = '#e9c46a'; c.beginPath(); c.arc(128, 150, 70, 0, Math.PI * 2); c.fill(); c.fillStyle = '#e76f51'; c.fillRect(30, 250, 196, 8); c.fillStyle = '#f4f1de'; c.font = 'bold 28px sans-serif'; c.textAlign = 'center'; c.fillText('SOMMER AM SEE', 128, 310); }
  scene.add(new Geo().add(QUAD, T(W - 0.03, 1.55, 0.9, 0, -Math.PI / 2, 0, 0.5, 0.7, 1), [1, 1, 1]), { tex: scene.tex(poster), emiBoost: 0 });
  // Kleidung auf dem Boden
  g.add(sphere(10, 5), T(-0.8, 0.05, 1.0, 0, 0.5, 0, 0.3, 0.05, 0.2), [0.2, 0.3, 0.25]);
  // Pflanze auf dem Fensterbrett (nur wer oft genug zurückgegeben hat)
  const plant = (S.returns || 0) >= 3;
  if (plant) {
    g.add(cyl(12, 0.07, 0.055, 0.12), T(-W + 0.14, 1.0, 0.25), [0.7, 0.42, 0.3]);
    for (let i = 0; i < 7; i++) { const a = i * 0.9; g.add(sphere(8, 5), T(-W + 0.14 + Math.cos(a) * 0.05, 1.2 + (i % 3) * 0.04, 0.25 + Math.sin(a) * 0.05, a, a, 0.4, 0.06, 0.015, 0.035), [0.25, 0.55, 0.3]); }
  }
  if ((S.depth || 0) >= 5 && !morning) {
    const v = ((S.stats.visits && S.stats.visits[13]) || S.nights || 0) % 4;
    if (v === 0) { g.add(BOX, T(-0.9, 0.04, 0.6, 0, 0.4, 0, 0.42, 0.06, 0.42), [0.85, 0.75, 0.55]); g.add(BOX, T(-0.9, 0.08, 0.6, 0, 0.4, 0, 0.36, 0.01, 0.36), [0.75, 0.25, 0.2]); }
    if (v === 1) for (let i = 0; i < 5; i++) g.add(BOX, T(W - 0.5, 0.62 + i * 0.05, 0.9, 0, i * 0.3, 0, 0.22, 0.045, 0.3), [0.3 + i * 0.1, 0.3, 0.5 - i * 0.05]);
    if (v === 2) g.add(BOX, T(-W + 0.1, 1.55, -0.05, 0, 0, 0, 0.05, 1.15, 1.2), [0.3, 0.36, 0.48]);
    if (v === 3) { g.add(BOX, T(0.9, 0.45, 0.9, 0, Math.PI * 0.8, 0, 0.45, 0.05, 0.45), [0.2, 0.2, 0.22]); g.add(BOX, T(0.95, 0.8, 1.1, 0, Math.PI * 0.8, 0, 0.45, 0.6, 0.05), [0.2, 0.2, 0.22]); }
  }
  scene.add(g, {});

  // ---------- Bildschirm: die Lobby, live ----------
  const lobby = buildLobby(game, { monitor: true });
  const dreamer = lobby.add(buildDreamerGeo(S.heldItem), { model: T(0.4, 0, 1.4, 0, Math.PI, 0) });
  dreamer.visible = !morning;
  let screenOff = false;
  scene.filmScreenOn = () => { screenOff = false; screenD.visible = true; };
  const target = game.post.offscreen(512, 300);
  screenD.tex = target.tex;
  const mcam = { view: m4(), proj: m4(), pos: [0, 0, 0], up: [0, 1, 0], invView: m4() };
  perspective(mcam.proj, 1.1, 512 / 300, 0.05, 200);
  scene.renderMonitor = (t) => {
    const a = Math.sin(t * 0.05) * 0.25;
    mcam.pos = [Math.sin(a) * 6.5, 5.6, 6.6];
    lookAt(mcam.view, mcam.pos, [0, 2.4, -3.5], [0, 1, 0]);
    invert(mcam.invView, mcam.view);
    if (screenOff) return;
    compose(dreamer.model, 0.4, 0, 1.4, 0, Math.PI + Math.sin(t * 0.4) * 0.05, 0);
    const env = lobby.env();
    env.time = t;
    env.wobbleScale = 0;
    env.points = env.points.map((p) => ({ ...p, color: p.color.map((v) => v * 1.5) }));
    const gl = r.gl;
    gl.bindFramebuffer(gl.FRAMEBUFFER, target.fb);
    gl.viewport(0, 0, target.w, target.h);
    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    r.drawScene(lobby.drawables, mcam, env);
  };
  scene.onDispose = () => { lobby.dispose(); game.post.freeOffscreen(target); };

  // ---------- Berühren und die zwei Lichtpunkte ----------
  let touched = false, shatter = null, reform = 0;
  const A = [-0.75, 1.45, -0.55], B = [0.8, 1.45, -0.55];
  const orb = (col) => {
    const og = new Geo();
    og.add(sphere(14, 10), T(0, 0, 0, 0, 0, 0, 0.07), col, 4);
    return scene.add(og, { visible: false });
  };
  const orbA = orb([1, 0.8, 0.45]), orbB = orb([0.85, 0.92, 1]);
  const haloTex = scene.tex((() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); const gr = x.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,0.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 128, 128); return c; })());
  const quad = scene.mesh(new Geo().add(QUAD, null, [1, 1, 1]));
  const haloA = scene.add(quad, { tex: haloTex, additive: true, unlit: true, alpha: 0.5, visible: false, bb: { pos: A, s: 0.6 }, tint: [1, 0.8, 0.5] });
  const haloB = scene.add(quad, { tex: haloTex, additive: true, unlit: true, alpha: 0.5, visible: false, bb: { pos: B, s: 0.6 }, tint: [0.8, 0.9, 1] });
  const shards = [];
  for (let i = 0; i < 24; i++) shards.push({ d: scene.add(new Geo().add(OCTA, null, [0.9, 0.95, 1], 3), { visible: false }), v: [0, 0, 0], p: [0, 0, 0] });

  scene.interact({
    pos: [0, 1.12, -D + 0.2], r: 0.4, range: 3.4, label: () => game.dialogue.get('room13.touch'),
    enabled: () => !touched && !morning,
    use: () => {
      touched = true;
      game.sfx.chime();
      game.hud.toast(game.dialogue.get('room13.touched'), 5);
    },
  });
  scene.interact({ pos: A, r: 0.3, range: 3.4, label: () => game.dialogue.get('room13.endA'), enabled: () => touched, use: () => game.endingA() });
  // Tiefe 7: ein dritter Lichtpunkt, weiß, über den beiden. Er öffnet sich nur mit allen Tiefen-Stücken.
  const C = [0.02, 1.9, -0.75];
  const deep7 = (S.depth || 0) >= 7 && !morning;
  const orbC = orb([1, 1, 1]);
  scene.interact({
    pos: C, r: 0.3, range: 3.6, enabled: () => touched && deep7,
    label: () => game.depthPiecesFound() >= game.depthPiecesTotal() ? game.dialogue.get('awake.orb') : game.dialogue.get('awake.notYet'),
    use: () => {
      if (game.depthPiecesFound() >= game.depthPiecesTotal()) game.endingAwake();
      else game.hud.toast(game.dialogue.fill(game.dialogue.get('awake.missing'), { n: game.depthPiecesFound(), total: game.depthPiecesTotal() }), 5);
    },
  });
  scene.interact({
    pos: B, r: 0.3, range: 3.4, label: () => game.dialogue.get('room13.endB'),
    enabled: () => touched && !shatter && reform <= 0,
    use: () => {
      // Der Lichtpunkt zerfällt. Diese Tür öffnet sich nicht, solange jemand hinsieht.
      shatter = { t: 0 };
      game.sfx.tone(1400, 1.8, 0.04, 'sine', 0.9);
      game.sfx.tone(2100, 1.2, 0.02, 'sine', 0.9, 0.1);
      shards.forEach((s, i) => {
        const a = (i / shards.length) * Math.PI * 2, e = (i % 5) / 5 - 0.4;
        s.p = B.slice(); s.v = [Math.cos(a) * 0.8, e * 1.2 + 0.3, Math.sin(a) * 0.8];
        s.d.visible = true;
      });
    },
  });

  // ---------- Fundstücke in Zimmer 13: das Handy und die Kopfhörer ----------
  if (!morning) {
    scene.interact({ pos: [0.55, 0.8, -D + 0.3], r: 0.25, range: 2.6, label: 'E – Handy nehmen', enabled: () => phone.visible && !S.items.g13, use: () => game.collectItem('g13') });
    const hp = scene.add(buildFindGeo('headphones'), { model: T(W - 0.55, 0.62, 1.05, 0.2, 0.6, 0, 1.3) });
    hp.visible = !S.items.c13;
    scene.interact({ pos: [W - 0.55, 0.65, 1.05], r: 0.3, range: 2.6, label: 'E – Kopfhörer nehmen', enabled: () => !S.items.c13, use: () => { game.collectItem('c13'); hp.visible = false; } });
  }

  // ---------- Morgen: Fenster öffnen oder Laptop zuklappen ----------
  if (morning) {
    let open = false;
    scene.interact({ pos: [-W + 0.1, 1.5, -0.05], r: 0.6, range: 3.2, label: () => game.dialogue.get('film.window'), enabled: () => !game.film.ending, use: () => {
      open = true;
      windowD.tex = scene.tex(drawMorningWindow(true));
      game.sfx.tone(240, 0.3, 0.04, 'triangle', 0.3);
      scene.birds = true;
      game.film.finish('window');
    } });
    scene.interact({ pos: [0, 1.12, -D + 0.2], r: 0.4, range: 3.0, label: () => game.dialogue.get('film.laptop'), enabled: () => !game.film.ending, use: () => {
      screenOff = true; screenD.visible = false;
      game.sfx.tone(120, 0.12, 0.08, 'square', 0.2);
      game.film.finish('laptop');
    } });
    if (S.flags.sleptSecret) {
      scene.add(new Geo().add(BOX, T(0.28, 0.758, -D + 0.6, 0, -0.3, 0, 0.1, 0.002, 0.075), [1, 0.95, 0.6]), {});
      scene.interact({ pos: [0.28, 0.8, -D + 0.6], r: 0.25, range: 2.4, label: () => game.dialogue.get('film.note'), use: () => game.hud.toast(game.dialogue.get('film.noteText'), 6) });
    }
    void open;
    // Wer Zimmer 0 gesehen hat: Auf dem Fensterbrett stehen die dreizehn echten Dinge
    if (S.flags.room0) game.items.ofKind('memory').forEach((it, i) => scene.add(buildRealGeo(it.id), { model: T(-W + 0.14, 1.06, -0.66 + i * 0.105, 0, Math.PI / 2 + (i % 3 - 1) * 0.3, 0, 0.55) }));
  }

  const nightEnv = () => ({
    fog: { color: [0, 0, 0], near: 500, far: 1000 },
    light: { dir: [0.6, -0.5, 0.2], color: [0.14, 0.16, 0.24], skyAmb: [0.05, 0.055, 0.08], groundAmb: [0.03, 0.03, 0.04] },
    sky: { zenith: [0, 0, 0], horizon: [0, 0, 0], nadir: [0, 0, 0], sunDir: [0, 1, 0], sunCol: [0, 0, 0], stars: 0 },
    points: [
      { pos: [0, 1.15, -D + 0.45], color: [0.55, 0.62, 0.8], range: 3.2 },
      { pos: [-W - 0.6, 2.2, -0.05], color: [1.1, 0.62, 0.3], range: 4.2 },
      { pos: [0.55, 0.85, -D + 0.3], color: phone.visible ? [0.35, 0.45, 0.7] : [0, 0, 0], range: 1.2 },
      { pos: [0, 2.3, 0.6], color: [0.06, 0.06, 0.09], range: 6 },
    ],
  });

  scene.env = morning ? () => ({
    fog: { color: [0.9, 0.85, 0.8], near: 500, far: 1000 },
    light: { dir: [0.75, -0.45, 0.1], color: [1.25, 1.05, 0.82], skyAmb: [0.55, 0.56, 0.62], groundAmb: [0.32, 0.28, 0.24] },
    sky: { zenith: [0.4, 0.6, 0.9], horizon: [1, 0.85, 0.7], nadir: [0.5, 0.45, 0.4], sunDir: [-0.7, 0.3, 0], sunCol: [1.3, 1.1, 0.8], stars: 0 },
    points: [
      { pos: [-W - 0.4, 1.7, -0.05], color: [2.2, 1.8, 1.25], range: 5.5 },
      { pos: [0, 2.3, 0.6], color: [0.35, 0.33, 0.3], range: 6 },
    ],
  }) : nightEnv;

  scene.onEnter = () => {
    if (morning) return;
    if (!S.room13SeenAt) S.room13SeenAt = Date.now();
    S.flags.room13 = true;
    if (plant && !S.items.m13) setTimeout(() => { game.collectItem('m13'); }, 6000);
    game.persist();
  };

  let phoneT = 12, chirp = 2;
  scene.update = (dt, t, cam) => {
    if (scene.birds) {
      chirp -= dt;
      if (chirp <= 0) { chirp = 1.2 + Math.random() * 3; const f = 2400 + Math.random() * 1200; game.sfx.tone(f, 0.12, 0.012, 'sine', 0.5); game.sfx.tone(f * 1.25, 0.1, 0.01, 'sine', 0.5, 0.13); }
    }
    // Telefon: ab und zu eine Nachricht. Niemand liest sie.
    phoneT -= dt;
    if (phoneT <= 0) {
      phone.visible = !phone.visible;
      phoneT = phone.visible ? 4 : 30 + Math.random() * 20;
      if (phone.visible) { game.sfx.tone(880, 0.25, 0.015, 'sine', 0.2); game.toastOnce('r13phone', game.dialogue.get('room13.phone')); }
    }
    orbC.visible = touched && deep7;
    if (orbC.visible) compose(orbC.model, C[0], C[1] + Math.sin(t * 0.9) * 0.04, C[2], 0, 0, 0, game.depthPiecesFound() >= game.depthPiecesTotal() ? 1.3 : 0.6);
    for (const [o, h, p] of [[orbA, haloA, A], [orbB, haloB, B]]) {
      const show = touched && !(o === orbB && (shatter || reform > 0));
      o.visible = h.visible = show;
      if (show) {
        const by = Math.sin(t * 1.3 + p[0]) * 0.03;
        compose(o.model, p[0], p[1] + by, p[2]);
        h.bb.pos = [p[0], p[1] + by, p[2]];
        h.alpha = 0.4 + Math.sin(t * 2 + p[0]) * 0.1;
      }
    }
    if (shatter) {
      shatter.t += dt;
      for (const s of shards) {
        s.v[1] -= dt * 0.6;
        s.p = s.p.map((v, i) => v + s.v[i] * dt);
        compose(s.d.model, s.p[0], s.p[1], s.p[2], t * 3, t * 2, 0, Math.max(0.001, 0.025 * (1 - shatter.t / 1.6)));
      }
      if (shatter.t > 1.6) {
        shards.forEach((s) => { s.d.visible = false; }); shatter = null; reform = 7;
        // Auschecken ist sofort möglich. Die 8 Stunden Pause bleiben ein Geheimnis.
        game.save.flags.sleptSecret = !!game.save.checkoutUnlocked;
        game.save.checkoutUnlocked = true;
        game.persist();
        game.hud.toast(game.dialogue.get('room13.letGo'), 4);
        setTimeout(() => { if (game.sceneName === 'room13') game.startCheckout(); }, 1800);
      }
    }
    if (reform > 0) reform -= dt;
    for (const d of scene.drawables) if (d.bb && d.visible) {
      // Billboards zur Kamera
      const p = d.bb.pos;
      compose(d.model, p[0], p[1], p[2], 0, Math.atan2(cam.pos[0] - p[0], cam.pos[2] - p[2]), 0, d.bb.s);
    }
  };

  scene.spawn = { pos: [0.55, 0, 0.35], yaw: -0.18 };
  return scene;
}
