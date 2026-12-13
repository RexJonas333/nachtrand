// Zwillingsstellen: In jedem Zimmer 1 bis 12 eine Stelle, die nur zu zweit geht.
//   Platten:  Zwei Lichtplatten. Auf beiden muss gleichzeitig jemand stehen.
//   Blick:    Ein Lichtkern über dem Boden. Zwei schauen ihn gleichzeitig an.
//   Glocken:  Zwei Glocken. Sie müssen kurz nacheinander von zwei verschiedenen geläutet werden.
// Gelöst wird über einen Schalter im Weltzustand (flags.coop<n>). Er gilt für alle.
// Belohnung: ein Zwillingsstück (Fundstück der Art „pair“) und ein gemeinsamer Moment.
import { Geo, BOX, cyl, sphere, torus, cone } from '../core/geometry.js';
import { T, compose } from '../core/math.js';
import { mulberry32 } from '../core/rng.js';
import { buildFindGeo } from '../world/findModels.js';

const KIND = { 1: 'plates', 2: 'gaze', 3: 'bells', 4: 'gaze', 5: 'plates', 6: 'bells', 7: 'plates', 8: 'gaze', 9: 'bells', 10: 'plates', 11: 'gaze', 12: 'bells' };
// Zimmer 4 steht im Meer: Der Lichtkern schwebt über dem Wasser
const FLOAT = { 4: true };
const HOLD = { plates: 1.2, gaze: 1.5 };
const BELL_WINDOW = 2.5;

// Zwei freie Stellen auf Bodenhöhe des Startpunkts suchen
function findSpots(scene, rand, float = false) {
  const sp = scene.spawn;
  if (!sp) return null;
  if (float) {
    const a = sp.yaw || 0, c = [sp.pos[0] + Math.sin(a) * 7, sp.pos[1], sp.pos[2] - Math.cos(a) * 7];
    return { c, a: c, b: c, yaw: a, float: true };
  }
  const cols = scene.getColliders(false);
  const free = (x, z, y) => !cols.some((c) => !c.disabled && (c.type === 'box'
    ? x > c.min[0] - 0.7 && x < c.max[0] + 0.7 && z > c.min[2] - 0.7 && z < c.max[2] + 0.7 && c.max[1] > y + 0.15 && c.min[1] < y + 2
    : Math.hypot(x - c.x, z - c.z) < c.r + 0.7 && c.y1 > y + 0.15 && c.y0 < y + 2));
  const groundAt = (x, z, ymax) => {
    let best = cols.terrain ? cols.terrain(x, z) : null;
    for (const c of cols) {
      if (c.type !== 'box' || c.disabled) continue;
      if (x > c.min[0] && x < c.max[0] && z > c.min[2] && z < c.max[2] && c.max[1] <= ymax + 0.3 && (best === null || c.max[1] > best)) best = c.max[1];
    }
    return best;
  };
  const y0 = groundAt(sp.pos[0], sp.pos[2], sp.pos[1] + 0.5) ?? sp.pos[1];
  const yaw = sp.yaw || 0;
  const ok = (x, z) => { const y = groundAt(x, z, y0 + 0.5); return y !== null && Math.abs(y - y0) < 0.5 && free(x, z, y) ? y : null; };
  for (const R of [4.5, 6, 3.5, 8]) {
    // Lieber seitlich als direkt vor dem Startblick, damit der erste Eindruck des Zimmers frei bleibt
    for (const da of [1.4, -1.4, 1.9, -1.9, 1, -1, 2.5, -2.5, 0.5, -0.5, 0]) {
      const a = yaw + da + (rand() - 0.5) * 0.1;
      const cx = sp.pos[0] + Math.sin(a) * R, cz = sp.pos[2] - Math.cos(a) * R;
      const sx = Math.cos(a) * 1.9, sz = Math.sin(a) * 1.9;
      const ya = ok(cx - sx, cz - sz), yb = ok(cx + sx, cz + sz), yc = ok(cx, cz);
      if (ya !== null && yb !== null && yc !== null) return { c: [cx, yc, cz], a: [cx - sx, ya, cz - sz], b: [cx + sx, yb, cz + sz], yaw: a };
    }
  }
  // Enge Zimmer (Flur): beide Stellen hintereinander statt nebeneinander
  for (const R of [5, 7, 9, 4]) {
    const a = yaw, cx = sp.pos[0] + Math.sin(a) * R, cz = sp.pos[2] - Math.cos(a) * R;
    const fx = Math.sin(a) * 1.9, fz = -Math.cos(a) * 1.9;
    const ya = ok(cx - fx, cz - fz), yb = ok(cx + fx, cz + fz), yc = ok(cx, cz);
    if (ya !== null && yb !== null && yc !== null) return { c: [cx, yc, cz], a: [cx - fx, ya, cz - fz], b: [cx + fx, yb, cz + fz], yaw: a + Math.PI / 2 };
  }
  return null;
}

export function addCoop(game, scene) {
  const n = scene.roomNo;
  if (!n || n > 12 || !KIND[n] || game.filmMode) return null;
  const S = game.save, kind = KIND[n], flag = 'coop' + n;
  const rand = mulberry32(n * 7919 + 13);
  const spots = findSpots(scene, rand, !!FLOAT[n]);
  if (!spots) return null;
  const col = [[1, 0.78, 0.5], [0.6, 0.85, 1]];
  const g = new Geo();
  const marks = [];
  if (kind === 'plates') {
    for (const [i, p] of [spots.a, spots.b].entries()) {
      g.add(cyl(24, 0.75, 0.8, 0.06), T(p[0], p[1], p[2]), [0.25, 0.22, 0.3]);
      marks.push({ p, d: scene.add(new Geo().add(torus(0.62, 0.04, 28, 4), T(0, 0.08, 0), col[i], 2.4), { model: T(p[0], p[1], p[2]), additive: true, unlit: true, alpha: 0.5 }) });
    }
  } else if (kind === 'gaze') {
    const c = spots.c;
    if (!spots.float) {
      g.add(cyl(10, 0.18, 0.28, 0.9), T(c[0], c[1], c[2]), [0.3, 0.28, 0.36]);
      scene.cyl(c[0], c[2], 0.3, c[1], c[1] + 0.9);
    }
    marks.push({ p: [c[0], c[1] + 2.6, c[2]], d: scene.add(new Geo().add(sphere(14, 10), T(0, 0, 0, 0, 0, 0, 0.32), [1, 0.95, 0.85], 2.5), { model: T(c[0], c[1] + 2.6, c[2]), unlit: true }) });
  } else {
    for (const [i, p] of [spots.a, spots.b].entries()) {
      g.add(cyl(8, 0.05, 0.06, 1.9), T(p[0], p[1], p[2]), [0.35, 0.3, 0.26]);
      g.add(BOX, T(p[0], p[1] + 1.92, p[2], 0, spots.yaw, 0, 0.5, 0.06, 0.06), [0.35, 0.3, 0.26]);
      scene.cyl(p[0], p[2], 0.12, p[1], p[1] + 1.9);
      const bell = new Geo().add(cone(14, 0.2, 0.3), T(0, -0.3, 0), col[i], 0.6).add(sphere(6, 4), T(0, -0.33, 0, 0, 0, 0, 0.05), [0.3, 0.25, 0.2]);
      marks.push({ p, i, d: scene.add(bell, { model: T(p[0], p[1] + 1.88, p[2]) }), swing: 0, rung: -99, by: null });
    }
  }
  scene.add(g, {});

  // Zwillingsstück: erscheint über der Stelle, sobald gelöst
  const pairId = 'p' + n;
  const it = game.items.get(pairId);
  const prize = it ? scene.add(buildFindGeo(it.model, it.tint), { emiBoost: 1.5 }) : null;
  const prizePos = spots.float ? [scene.spawn.pos[0] + Math.sin(spots.yaw) * 1.6, spots.c[1] + 1.2, scene.spawn.pos[2] - Math.cos(spots.yaw) * 1.6] : [spots.c[0], spots.c[1] + 1.3, spots.c[2]];
  if (it) scene.interact({ pos: prizePos, r: 0.45, range: 2.8, label: 'E – aufheben', enabled: () => !!S.flags[flag] && !S.items[pairId], use: () => game.collectItem(pairId) });

  // Glocken läuten (eigene und fremde)
  const myId = () => game.net.id;
  const ring = (i, by) => {
    const m = marks[i];
    m.swing = 1; m.rung = game.sceneTime; m.by = by;
    game.sfx.tone(i ? 660 : 495, 1.6, 0.06, 'sine', 0.9);
    const o = marks[1 - i];
    if (!S.flags[flag] && o.by && o.by !== by && game.sceneTime - o.rung < BELL_WINDOW) solve();
  };
  if (kind === 'bells') {
    marks.forEach((m, i) => scene.interact({
      pos: [m.p[0], m.p[1] + 1.5, m.p[2]], r: 0.5, range: 2.6,
      label: () => (game.net.active ? game.dialogue.get('coop.bell') : game.dialogue.get('coop.bellAlone')),
      use: () => { ring(i, myId()); game.events.emit('coop', { scene: game.sceneName, bell: i }); },
    }));
  }
  const offNet = game.events.on('netEvent', (d) => {
    if (d.kind === 'coop' && d.data && d.data.scene === game.sceneName && kind === 'bells') ring(d.data.bell, d.id);
  });
  const prevDispose = scene.onDispose;
  scene.onDispose = () => { offNet(); if (prevDispose) prevDispose(); };

  let hold = 0, celebrated = !!S.flags[flag], hinted = false;
  function solve() {
    if (S.flags[flag]) return;
    S.flags[flag] = Date.now();
    game.persist();
  }
  function celebrate() {
    celebrated = true;
    const D = game.director;
    D.stinger('awe');
    D.rausch(0.8, 14);
    game.sfx.chime();
    game.hud.toast(game.dialogue.get('coop.solved'), 5);
  }

  // Wer steht wo, wer schaut wohin: ich und die anderen im selben Zimmer
  const people = () => {
    const pl = game.player, f = pl.forwardWorld(), feet = pl.feetWorld();
    const list = [{ id: myId(), feet, eye: [feet[0], feet[1] + 1.6, feet[2]], fwd: f }];
    for (const [id, a] of game.net.avatars.list) {
      if (!a.here || !a.wx || !a.look) continue;
      const L = a.look, len = Math.hypot(L[0], L[1], L[2] || 0) || 1;
      list.push({ id, feet: a.wx, eye: [a.wx[0], a.wx[1] + 1.6, a.wx[2]], fwd: [L[0] / len, (L[2] || 0) / len, L[1] / len] });
    }
    return list;
  };

  return {
    spots, kind,
    update(dt, t) {
      const solved = !!S.flags[flag];
      if (solved && !celebrated) celebrate();
      // Allein: einmal erklären
      if (!hinted && !game.net.active) {
        const f = game.player.feetWorld();
        if (Math.hypot(f[0] - spots.c[0], f[2] - spots.c[2]) < 3.2) { hinted = true; game.toastOnce('coopAlone', game.dialogue.get('coop.alone')); }
      }
      if (prize) {
        prize.visible = solved && !S.items[pairId];
        compose(prize.model, prizePos[0], prizePos[1] + Math.sin(t * 1.4) * 0.06, prizePos[2], 0, t * 0.6, 0, 1.6);
      }
      if (kind === 'plates') {
        const P = people();
        const on = marks.map((m) => P.filter((p) => Math.hypot(p.feet[0] - m.p[0], p.feet[2] - m.p[2]) < 0.75 && Math.abs(p.feet[1] - m.p[1]) < 0.7).map((p) => p.id));
        marks.forEach((m, i) => { m.d.alpha = solved ? 0.9 : on[i].length ? 0.95 : 0.35 + Math.sin(t * 2 + i) * 0.1; });
        const both = on[0].length && on[1].length && on[0].concat(on[1]).length >= 2 && new Set(on[0].concat(on[1])).size >= 2;
        hold = both && !solved ? hold + dt : 0;
        if (hold > HOLD.plates) solve();
      } else if (kind === 'gaze') {
        const m = marks[0];
        const lookers = people().filter((p) => {
          const d = [m.p[0] - p.eye[0], m.p[1] - p.eye[1], m.p[2] - p.eye[2]], L = Math.hypot(d[0], d[1], d[2]);
          return L < 16 && (d[0] * p.fwd[0] + d[1] * p.fwd[1] + d[2] * p.fwd[2]) / L > 0.985;
        }).length;
        const s = solved ? 1.25 : 0.8 + lookers * 0.25 + Math.sin(t * 3) * 0.04;
        compose(m.d.model, m.p[0], m.p[1] + Math.sin(t) * 0.1, m.p[2], 0, 0, 0, s);
        hold = lookers >= 2 && !solved ? hold + dt : 0;
        if (hold > HOLD.gaze) solve();
      } else {
        for (const m of marks) {
          m.swing *= Math.exp(-dt * 1.8);
          compose(m.d.model, m.p[0], m.p[1] + 1.88, m.p[2], Math.sin(t * 9) * 0.35 * m.swing, spots.yaw, 0);
        }
      }
    },
  };
}
