// Bausteine, die mehrere Zimmer teilen: Fundstücke, Schlafsand, Ziffer, Ausgangstür, Weltrand.
import { Geo, BOX, OCTA, QUAD } from '../core/geometry.js';
import { T, compose } from '../core/math.js';
import { drawGlyph, drawHalo } from '../core/textures.js';
import { buildFindGeo } from './findModels.js';
import { billboard } from './scene.js';

export function kitTextures(scene) {
  return {
    warm: scene.tex(drawHalo(128, 'rgba(255,215,150,1)')),
    cool: scene.tex(drawHalo(128, 'rgba(170,205,255,1)')),
    rose: scene.tex(drawHalo(128, 'rgba(255,170,210,1)')),
    gold: scene.tex(drawHalo(128, 'rgba(255,235,170,1)')),
    quad: scene.mesh(new Geo().add(QUAD, null, [1, 1, 1])),
  };
}

// Fundstücke eines Zimmers. reachable(pos, it) entscheidet, ob es gerade erreichbar ist;
// hidden[id]() kann ein Fundstück ganz verbergen (z. B. bis ein Ding gesprochen hat).
// Fundstücke (39, drei pro Zimmer): echte Modelle an den Stellen der alten Fundorte (positions[slot]).
// reachable(pos, {id: slot}) und hidden[slot]() gelten wie bisher.
export function addItems(scene, game, room, positions, kit, rand, reachable = () => true, hidden = {}) {
  const list = [];
  for (const it of game.items.byRoom(room)) {
    const pos = it.slot && positions[it.slot];
    if (!pos) continue;
    if (it.depth && (game.save.depth || 0) < it.depth) continue;   // Tiefen-Stücke erst ab ihrer Traumtiefe
    const slot = { id: it.slot };
    const isHidden = () => !!(hidden[it.slot] && hidden[it.slot]()) && !game.findEffect('reveal');
    const core = scene.add(buildFindGeo(it.model, it.tint), {});
    if (it.kind === 'depth') core.emiBoost = 1.4;
    const halo = scene.add(kit.quad, { tex: it.kind === 'memory' || it.kind === 'depth' ? kit.rose : it.kind === 'gift' ? kit.warm : kit.cool, additive: true, unlit: true, alpha: 0.3, sortBias: 0.5, bb: { pos, s: 0.8 } });
    list.push({ it, pos, core, halo, phase: rand() * 6, isHidden });
    scene.interact({
      pos, r: 0.45, range: 2.7, label: 'E – aufheben',
      enabled: () => !game.save.items[it.id] && reachable(pos, slot) && !isHidden(),
      use: () => game.collectItem(it.id),
    });
  }
  scene.whisperTargets = () => list.filter((e) => !game.save.items[e.it.id] && !e.isHidden()).map((e) => e.pos);
  scene.findTargets = () => list.filter((e) => !game.save.items[e.it.id]).map((e) => e.pos);
  return {
    list,
    update(t) {
      const reveal = game.findEffect('reveal');
      for (const e of list) {
        const got = !!game.save.items[e.it.id] || e.isHidden();
        e.core.visible = e.halo.visible = !got;
        if (got) continue;
        const by = Math.sin(t * 1.4 + e.phase) * 0.05;
        compose(e.core.model, e.pos[0], e.pos[1] + by, e.pos[2], Math.sin(t * 0.7 + e.phase) * 0.25, t * 0.5 + e.phase, 0, 1.25);
        e.halo.bb.pos = [e.pos[0], e.pos[1] + by, e.pos[2]];
        e.halo.alpha = (reveal ? 0.7 : 0.22) + Math.sin(t * 2 + e.phase) * 0.06;
        e.halo.bb.s = reveal ? 1.6 : 0.8;
      }
    },
  };
}

// Schlafsand-Häufchen
export function addSand(scene, game, spots, rand) {
  const g = new Geo(rand);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    g.add(OCTA, T(Math.cos(a) * 0.22, Math.sin(i * 1.7) * 0.12, Math.sin(a) * 0.22, rand(), rand(), 0, 0.045), [1, 0.86, 0.5], 2.6);
  }
  const mesh = scene.mesh(g);
  const sand = spots.map((p, i) => ({ pos: p, d: scene.add(mesh, {}), taken: false, phase: i * 0.7 }));
  return {
    update(t, bodyWorld) {
      for (const s of sand) {
        if (s.taken) continue;
        const by = Math.sin(t * 1.6 + s.phase) * 0.1;
        compose(s.d.model, s.pos[0], s.pos[1] + by, s.pos[2], 0, t * 0.7 + s.phase, 0);
        if (Math.hypot(bodyWorld[0] - s.pos[0], bodyWorld[1] - s.pos[1], bodyWorld[2] - s.pos[2]) < 1.3) {
          s.taken = true;
          s.d.visible = false;
          game.collectSand(1);
        }
      }
    },
  };
}

// Anzeige-Ziffer eines Zimmers (in Neuem Spiel+ gemischt); setzt das Spiel beim Start
let digitLabel = (n) => n;
export function setDigitLabel(fn) { digitLabel = fn; }
export const digitText = (n) => String(digitLabel(n));

// Leuchtende Ziffer als Billboard mit Halo
export function addDigit(scene, kit, n, pos, colors = ['#28346f', '#ffffff'], halo = 'cool', haloAlpha = 0.2) {
  const tex = scene.tex(drawGlyph(digitText(n), colors[0], colors[1]));
  const h = scene.add(kit.quad, { tex: kit[halo], additive: true, unlit: true, alpha: haloAlpha, sortBias: 1, bb: { pos, s: 3.2 } });
  const d = scene.add(kit.quad, { tex, transparent: true, unlit: true, bb: { pos, s: 1.25 } });
  return {
    set visible(v) { d.visible = h.visible = v; },
    update(t) {
      h.alpha = haloAlpha * (0.8 + Math.sin(t * 1.7) * 0.3);
      d.bb.pos = [pos[0], pos[1] + Math.sin(t * 1.2) * 0.08, pos[2]];
    },
  };
}

// Leuchtende Tür mitten in der Landschaft. M(...) liefert die Matrix (oben oder gespiegelt).
export function exitDoorGeo(g, M, frame = [0.3, 0.18, 0.12], light = [1, 0.82, 0.62]) {
  for (const sx of [-0.7, 0.7]) g.add(BOX, M(sx, 1.25, 0, 0, 0, 0, 0.16, 2.5, 0.2), frame);
  g.add(BOX, M(0, 2.55, 0, 0, 0, 0, 1.6, 0.18, 0.22), frame);
  g.add(BOX, M(0, 1.2, 0, 0, 0, 0, 1.24, 2.38, 0.04), light, 1.3);
  g.add(BOX, M(0, 0.02, 0, 0, 0, 0, 1.6, 0.04, 0.6), [0.42, 0.08, 0.12]);
}

// Aufwachen-Tür als ein Bauteil: Grafik, Kollision der Pfosten und Aktion zusammen.
// M ist dieselbe Transform-Funktion wie bei exitDoorGeo.
export function exitDoor(scene, g, game, M, opts = {}) {
  exitDoorGeo(g, M, opts.frame, opts.light);
  const at = (x, y, z) => { const m = M(x, y, z, 0, 0, 0, 1, 1, 1); return [m[12], m[13], m[14]]; };
  for (const sx of [-0.7, 0.7]) {
    const a = at(sx, 0, 0), b = at(sx, 2.5, 0);
    scene.cyl(a[0], a[2], 0.12, Math.min(a[1], b[1]), Math.max(a[1], b[1]));
  }
  const pos = at(0, 1.3, 0);
  return scene.interact({ pos, r: 0.8, range: 2.6, label: 'E – aufwachen', use: () => game.wake('door'), ...(opts.interact || {}) });
}

// Billboards zur Kamera drehen
export function faceBillboards(scene, cam) {
  for (const d of scene.drawables) if (d.bb && d.visible) billboard(d.model, d.bb.pos, cam.pos, cam.up, d.bb.s);
}

// Weltrand: bei ±R in x und z herumklappen
export function wrapPlayer(pl, R) {
  const fw = pl.feetWorld();
  if (Math.abs(fw[0]) <= R && Math.abs(fw[2]) <= R) return;
  const nx = Math.abs(fw[0]) > R ? fw[0] - Math.sign(fw[0]) * 2 * R : fw[0];
  const nz = Math.abs(fw[2]) > R ? fw[2] - Math.sign(fw[2]) * 2 * R : fw[2];
  pl.pos[0] = pl.flipped ? -nx : nx;
  pl.pos[2] = nz;
}

// Zufallsorte in einem Ring, mit Sperrzonen
export function scatter(rand, n, cx, cz, rMin, rMax, avoid, mapY) {
  const out = [];
  let guard = 0;
  while (out.length < n && guard++ < n * 50) {
    const a = rand() * Math.PI * 2, d = rMin + rand() * (rMax - rMin);
    const x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d;
    if (avoid(x, z)) continue;
    out.push(mapY ? mapY(x, z) : [x, 0, z]);
  }
  return out;
}

// Rückgabe-Stelle: Wer die Ziffer n aus der Uhr genommen hat, legt sie hier zurück.
export function addReturnSpot(scene, game, n, pos, extraEnabled = () => true) {
  scene.interact({
    pos, r: 0.7, range: 3.0,
    label: () => game.dialogue.fill(game.dialogue.get('act2.returnLabel'), { digit: digitText(n) }),
    enabled: () => game.save.returnDigit === n && game.save.carrying === n && extraEnabled(),
    use: () => game.returnDigit(n),
  });
}

// Sprechende Dinge (Fähigkeit „Mit Dingen reden“)
export function addThing(scene, game, pos, key, onDone = null, r = 0.8) {
  scene.interact({
    pos, r, range: 3.2,
    label: () => game.dialogue.get('talk.label'),
    enabled: () => !!(game.save.abilities && game.save.abilities.talk),
    use: () => game.talk(game.dialogue.get(`things.${key}`), game.dialogue.get('talk.name'), () => {
      game.save.flags['talk_' + key] = true;
      game.persist();
      if (onDone) onDone();
    }),
  });
}

// Zeitkapsel (Fähigkeit „Zurückspulen“): öffnet sich, wenn man in der Nähe zurückspult.
export function addCapsule(scene, game, g, pos, flag) {
  g.add(BOX, T(pos[0], 0.3, pos[2], 0, 0.4, 0, 0.7, 0.6, 0.5), [0.55, 0.42, 0.22]);
  g.add(BOX, T(pos[0], 0.62, pos[2], 0, 0.4, 0, 0.74, 0.04, 0.54), [0.78, 0.6, 0.28], 0.3);
  const lid = scene.add(new Geo().add(BOX, T(0, 0.04, -0.27, 0, 0, 0, 0.74, 0.08, 0.54), [0.7, 0.52, 0.25], 0.2), {});
  scene.cyl(pos[0], pos[2], 0.45, 0, 0.64);
  scene.interact({
    pos: [pos[0], 0.7, pos[2]], r: 0.6, range: 2.6, label: 'E – Kapsel ansehen',
    enabled: () => !game.save.flags[flag],
    use: () => game.hud.toast(game.dialogue.get('rewind.capsule')),
  });
  const prev = scene.onRewind;
  scene.onRewind = () => {
    if (prev) prev();
    const f = game.player.feetWorld();
    if (!game.save.flags[flag] && Math.hypot(f[0] - pos[0], f[2] - pos[2]) < 7) {
      game.save.flags[flag] = true;
      game.persist();
      game.sfx.chime();
      game.hud.toast(game.dialogue.get('rewind.capsuleOpen'), 4);
    }
  };
  return {
    update() {
      const open = !!game.save.flags[flag];
      compose(lid.model, pos[0], 0.64, pos[2] + 0.27, open ? -1.6 : 0, 0.4, 0);
    },
  };
}

// Fallstelle (Fähigkeit „Nach oben fallen“, Taste F): ein Ring aus aufsteigenden Lichtern
export function addFallSpot(scene, game, g, pos) {
  (scene.fallSpots = scene.fallSpots || []).push(pos);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    g.add(BOX, T(pos[0] + Math.cos(a) * 1.1, pos[1] + 0.03, pos[2] + Math.sin(a) * 1.1, 0, -a, 0, 0.08, 0.04, 0.32), [0.7, 0.8, 1], 1.6);
  }
  const pg = new Geo();
  for (let i = 0; i < 14; i++) {
    const a = i * 2.4, rr = 0.3 + (i % 4) * 0.22;
    pg.add(OCTA, T(Math.cos(a) * rr, (i * 0.37) % 3, Math.sin(a) * rr, 0, 0, 0, 0.05), [0.75, 0.85, 1], 2.5);
  }
  const d = scene.add(pg, { additive: true, unlit: true, alpha: 0.7 });
  return {
    update(t) {
      const on = !!(game.save.abilities && game.save.abilities.fallUp);
      d.visible = on;
      compose(d.model, pos[0], pos[1] + (t * 0.8) % 1.2, pos[2], 0, t * 0.5, 0);
    },
  };
}
