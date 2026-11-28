// Bausteine, die mehrere Zimmer teilen: Fundstücke, Schlafsand, Ziffer, Ausgangstür, Weltrand.
import { Geo, BOX, OCTA, QUAD } from '../core/geometry.js';
import { T, compose } from '../core/math.js';
import { drawGlyph, drawHalo } from '../core/textures.js';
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

// Fundstücke eines Zimmers. side(pos) entscheidet optional, ob es gerade erreichbar ist.
export function addItems(scene, game, room, positions, kit, rand, reachable = () => true) {
  const cores = {
    'gewöhnlich': scene.mesh(new Geo().add(OCTA, null, [1, 0.88, 0.6], 1.4)),
    'selten': scene.mesh(new Geo().add(OCTA, null, [0.55, 0.95, 0.9], 1.6)),
    'traumhaft': scene.mesh(new Geo().add(OCTA, null, [1, 0.6, 0.85], 2.0)),
  };
  const halos = { 'gewöhnlich': kit.gold, 'selten': kit.cool, 'traumhaft': kit.rose };
  const list = [];
  for (const it of game.items.byRoom(room)) {
    const pos = positions[it.id];
    if (!pos) continue;
    const core = scene.add(cores[it.rarity], {});
    const halo = scene.add(kit.quad, { tex: halos[it.rarity], additive: true, unlit: true, alpha: 0.4, sortBias: 0.5, bb: { pos, s: 1.1 } });
    list.push({ it, pos, core, halo, phase: rand() * 6 });
    scene.interact({
      pos, r: 0.45, range: 2.7, label: 'E – aufheben',
      enabled: () => !game.save.items[it.id] && reachable(pos),
      use: () => game.collectItem(it.id),
    });
  }
  scene.whisperTargets = () => list.filter((e) => !game.save.items[e.it.id]).map((e) => e.pos);
  return {
    list,
    update(t) {
      for (const e of list) {
        const got = !!game.save.items[e.it.id];
        e.core.visible = e.halo.visible = !got;
        if (got) continue;
        const by = Math.sin(t * 1.4 + e.phase) * 0.07;
        compose(e.core.model, e.pos[0], e.pos[1] + by, e.pos[2], t * 0.6, t * 0.9 + e.phase, 0, 0.13);
        e.halo.bb.pos = [e.pos[0], e.pos[1] + by, e.pos[2]];
        e.halo.alpha = 0.32 + Math.sin(t * 2 + e.phase) * 0.08;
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

// Leuchtende Ziffer als Billboard mit Halo
export function addDigit(scene, kit, n, pos, colors = ['#28346f', '#ffffff'], halo = 'cool', haloAlpha = 0.2) {
  const tex = scene.tex(drawGlyph(String(n), colors[0], colors[1]));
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
