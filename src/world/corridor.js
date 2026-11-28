// Der Flur hinter der Lobby: zehn Türen, Messingschilder, ein Läufer, ein Fenster am Ende.
import { Geo, BOX, sphere, cone, QUAD } from '../core/geometry.js';
import { T, compose } from '../core/math.js';
import { drawSign, drawHalo, drawNightWindow } from '../core/textures.js';

export const CORRIDOR = { x0: 8, x1: 40, z: 1.6, h: 3.2 };

export function doorPosition(i) {
  const x = 12 + Math.floor((i - 1) / 2) * 6;
  const left = i % 2 === 1;
  return { x, z: left ? -CORRIDOR.z : CORRIDOR.z, face: left ? 1 : -1 };
}

export function buildCorridor(scene, g, game) {
  const { x0, x1, z: W, h } = CORRIDOR;
  const len = x1 - x0, cx = (x0 + x1) / 2;
  // Boden und Läufer
  g.add(BOX, T(cx, -0.05, 0, 0, 0, 0, len, 0.1, W * 2), [0.22, 0.13, 0.09]);
  g.add(BOX, T(cx, 0.01, 0, 0, 0, 0, len - 0.4, 0.02, 1.5), [0.45, 0.08, 0.11]);
  g.add(BOX, T(cx, 0.015, 0.72, 0, 0, 0, len - 0.4, 0.02, 0.06), [0.75, 0.55, 0.25], 0.15);
  g.add(BOX, T(cx, 0.015, -0.72, 0, 0, 0, len - 0.4, 0.02, 0.06), [0.75, 0.55, 0.25], 0.15);
  // Wände mit Streifentapete
  for (const s of [-1, 1]) {
    const z = s * W;
    for (let x = x0; x < x1; x += 0.5) {
      const c = Math.floor((x - x0) / 0.5) % 2 ? [0.32, 0.17, 0.22] : [0.36, 0.2, 0.25];
      g.add(BOX, T(x + 0.25, 1.0 + (h - 1.0) / 2, z + s * 0.03, 0, 0, 0, 0.5, h - 1.0, 0.05), c);
    }
    g.add(BOX, T(cx, 0.5, z + s * 0.01, 0, 0, 0, len, 1.0, 0.08), [0.2, 0.11, 0.08]);
    g.add(BOX, T(cx, 1.02, z - s * 0.02, 0, 0, 0, len, 0.06, 0.1), [0.3, 0.18, 0.11]);
    scene.box(x0, 0, z, x1, h, z + s * 0.3);
  }
  // Decke mit Leuchten
  g.add(BOX, T(cx, h + 0.05, 0, 0, 0, 0, len, 0.1, W * 2), [0.14, 0.1, 0.12]);
  for (let x = 14; x < x1; x += 8) {
    g.add(sphere(8, 5), T(x, h - 0.2, 0, 0, 0, 0, 0.16), [1, 0.85, 0.6], 2.5);
    g.add(BOX, T(x, h - 0.05, 0, 0, 0, 0, 0.3, 0.06, 0.3), [0.7, 0.52, 0.25]);
  }
  scene.box(x0, h, -W, x1, h + 0.4, W);
  // Ende des Flurs: Wand mit Fenster
  g.add(BOX, T(x1 + 0.05, h / 2, 0, 0, 0, 0, 0.1, h, W * 2), [0.3, 0.16, 0.2]);
  scene.box(x1, 0, -W, x1 + 0.4, h, W);
  const door13 = !!game.save.flags.door13;
  if (!door13) {
    const win = scene.tex(drawNightWindow(256, 512, 7));
    const wg = new Geo().add(QUAD, T(x1 - 0.02, 1.75, 0, 0, -Math.PI / 2, 0, 1.0, 2.0, 1), [1, 1, 1]);
    scene.add(wg, { tex: win, unlit: true });
    g.add(BOX, T(x1 - 0.05, 1.75, 0, 0, 0, 0, 0.08, 2.15, 0.1), [0.18, 0.1, 0.07]);
    g.add(BOX, T(x1 - 0.05, 1.75, 0, 0, 0, 0, 0.08, 0.1, 1.15), [0.18, 0.1, 0.07]);
  } else {
    // Akt III: Am Ende des Flurs steht Tür 13. Schlicht, aus hellem Holz, mit Licht darunter.
    g.add(BOX, T(x1 - 0.06, 1.15, 0, 0, 0, 0, 0.1, 2.4, 1.3), [0.45, 0.36, 0.28]);
    g.add(BOX, T(x1 - 0.1, 1.1, 0, 0, 0, 0, 0.06, 2.15, 1.0), [0.72, 0.62, 0.5]);
    g.add(sphere(6, 4), T(x1 - 0.16, 1.05, -0.36, 0, 0, 0, 0.045), [0.75, 0.75, 0.78], 0.3);
    g.add(BOX, T(x1 - 0.14, 0.02, 0, 0, 0, 0, 0.04, 0.03, 0.9), [0.75, 0.85, 1.0], 3);
    const p13 = scene.tex(drawSign(['13'], { w: 128, h: 128, bg: '#e8e4dc', border: '#9a9a9a', sizes: [72], color: '#2a2a2a' }));
    scene.add(new Geo().add(QUAD, T(x1 - 0.14, 2.0, 0, 0, -Math.PI / 2, 0, 0.26, 0.26, 1), [1, 1, 1]), { tex: p13, unlit: true });
    scene.interact({ pos: [x1 - 0.3, 1.25, 0], r: 0.8, range: 2.6, label: 'E – Zimmer 13', use: () => game.enterRoom13 ? game.enterRoom13() : game.hud.toast(game.dialogue.get('act3.door13Locked'), 4) });
  }

  // Türen
  const halo = scene.tex(drawHalo(128, 'rgba(210,180,255,1)'));
  const doors = [];
  const night = game.night;
  const fishLaw = game.laws.is('doorsFish');
  const fishes = [];
  for (let i = 1; i <= 10; i++) {
    const { x, z, face } = doorPosition(i);
    const zi = z + face * 0.06;
    const room = night.doors[i] || null;
    const awake = !!room;
    if (fishLaw && awake) {
      // Alle Türen sind Fische: an ihrer Stelle nur Tapete, davor schwimmt ein roter Fisch
      g.add(BOX, T(x, 1.15, zi, 0, 0, 0, 1.3, 2.4, 0.04), [0.3, 0.16, 0.2]);
      const fg = new Geo();
      fg.add(sphere(10, 6), T(0, 0, 0, 0, 0, 0, 0.5, 0.42, 0.16), [0.62, 0.18, 0.2], 0.25);
      fg.add(cone(6, 0.32, 0.4), T(-0.62, 0, 0, 0, 0, Math.PI / 2, 1, 1, 0.4), [0.55, 0.16, 0.18], 0.2);
      fg.add(sphere(5, 3), T(0.34, 0.1, 0.14, 0, 0, 0, 0.05), [0.95, 0.85, 0.3], 1.5);
      fg.add(sphere(5, 3), T(0.34, 0.1, -0.14, 0, 0, 0, 0.05), [0.95, 0.85, 0.3], 1.5);
      fishes.push({ i, x, z: z + face * 0.55, d: scene.add(fg, {}), ph: i * 1.7, pos: [x, 1.2, z + face * 0.55] });
    } else {
      g.add(BOX, T(x, 1.15, zi, 0, 0, 0, 1.3, 2.4, 0.1), [0.25, 0.14, 0.09]);
      g.add(BOX, T(x, 1.1, zi + face * 0.05, 0, 0, 0, 1.0, 2.15, 0.06), awake ? [0.55, 0.18, 0.22] : [0.4, 0.12, 0.15], awake ? 0.18 : 0);
      for (const y of [0.55, 1.65]) g.add(BOX, T(x, y, zi + face * 0.085, 0, 0, 0, 0.75, 0.75, 0.02), awake ? [0.5, 0.15, 0.2] : [0.36, 0.1, 0.13], awake ? 0.12 : 0);
      g.add(sphere(6, 4), T(x + 0.36, 1.05, zi + face * 0.12, 0, 0, 0, 0.045), [0.85, 0.65, 0.3], 0.3);
    }
    // Nachtlicht (Ausbau): ein Punkt unter dem Schild, wenn im Zimmer noch etwas liegt
    if (awake && game.upgrades.has(game.save, 'nachtlicht') && game.items.byRoom(room).some((it) => !game.save.items[it.id])) {
      g.add(sphere(5, 3), T(x, 1.78, zi + face * 0.1, 0, 0, 0, 0.035), [1, 0.8, 0.45], 4);
    }
    // Nummernschild: wache Türen zeigen ihr Zimmer, die anderen Unsinn
    const label = night.plates[i];
    const plate = scene.tex(drawSign([label], { w: 128, h: 128, bg: '#2a1a0f', border: awake ? '#f0d08a' : '#7a6440', sizes: [label.length > 3 ? 34 : label.length > 2 ? 50 : 80], color: awake ? '#ffe2a2' : '#a8916a', glow: awake ? '#ffcf7a' : null }));
    const pg = new Geo().add(QUAD, T(x, 2.0, zi + face * 0.09, 0, face > 0 ? 0 : Math.PI, 0, 0.26, 0.26, 1), [1, 1, 1]);
    scene.add(pg, { tex: plate, unlit: true, emiBoost: 1 });
    let glow = null;
    const golden = night.golden === i;
    if (awake) {
      // Licht unter der Tür und weicher Schein
      g.add(BOX, T(x, 0.02, zi + face * 0.12, 0, 0, 0, 0.9, 0.03, 0.04), [0.85, 0.75, 1], 3);
      const hg = new Geo().add(QUAD, T(x, 1.2, z + face * 0.035, 0, face > 0 ? 0 : Math.PI, 0, golden ? 2.8 : 2.2, golden ? 3.6 : 3.1, 1), golden ? [1.4, 1.0, 0.35] : [0.85, 0.75, 1]);
      glow = scene.add(hg, { tex: halo, additive: true, unlit: true, alpha: golden ? 0.9 : 0.5 });
    }
    doors.push({ i, x, z, face, glow, room });
    const rd = room ? game.roomsData.rooms[String(room)] : null;
    scene.interact({
      pos: [x, 1.25, z + face * 0.3], r: 0.75, range: 2.6,
      label: () => (!room ? 'E – klopfen' : night.golden === i ? game.dialogue.fill(game.dialogue.get('act2.goldenDoor'), { room }) : game.dialogue.fill(game.dialogue.get('law.doorRoom'), { room, name: rd.name })),
      use: () => game.tryDoor(i),
    });
  }
  // Messingschild mit dem Traumgesetz der Nacht (ab Neuem Spiel+ zwei)
  if (night.law) {
    const laws = night.laws || [night.law];
    const lawTex = scene.tex(drawSign([game.dialogue.get(laws.length > 1 ? 'law.plaque2' : 'law.plaque'), ...laws.map((l) => l.text)], { w: 512, h: 200 + (laws.length - 1) * 60, bg: '#3a2812', border: '#d8b56c', sizes: laws.length > 1 ? [24, 28] : [26, 34], color: '#f2d79c', glow: '#ffcf7a' }));
    scene.add(new Geo().add(QUAD, T(9.4, 1.75, -W + 0.06, 0, 0, 0, 1.5, 0.6, 1), [1, 1, 1]), { tex: lawTex, unlit: true });
    g.add(BOX, T(9.4, 1.75, -W + 0.03, 0, 0, 0, 1.6, 0.68, 0.04), [0.55, 0.4, 0.18], 0.1);
  }
  // Schild am Eingang
  const sign = scene.tex(drawSign(['ZIMMER', '1 – 13 · bitte nicht träumen'], { w: 512, h: 160, color: '#e3c07a', sizes: [64, 22] }));
  const sg = new Geo().add(QUAD, T(x0 - 0.02, 3.65, 0, 0, -Math.PI / 2, 0, 2.2, 0.7, 1), [1, 1, 1]);
  scene.add(sg, { tex: sign, unlit: true });
  // 03:33: eine flackernde Tür ohne Nummer
  let flicker = null;
  if (game.is0333() && !game.save.items.ev_0333) {
    const fx = 9.9, fz = CORRIDOR.z;
    g.add(BOX, T(fx, 1.15, fz - 0.06, 0, 0, 0, 1.2, 2.4, 0.1), [0.12, 0.12, 0.16]);
    const fg = new Geo().add(QUAD, T(fx, 1.15, fz - 0.13, 0, Math.PI, 0, 1.0, 2.2, 1), [0.75, 0.8, 1]);
    flicker = scene.add(fg, { tex: halo, additive: true, unlit: true, alpha: 0.6 });
    scene.interact({
      pos: [fx, 1.25, fz - 0.4], r: 0.75, range: 2.6, label: 'E – die Tür ohne Nummer',
      enabled: () => !game.save.items.ev_0333,
      use: () => {
        game.collectItem('ev_0333');
        game.post.params.flash = 0.8;
        flicker.visible = false;
        setTimeout(() => game.hud.toast(game.dialogue.get('event.sleep'), 4.5), 1200);
      },
    });
  }
  scene.corridorUpdate = (t) => {
    if (flicker && !game.save.items.ev_0333) flicker.alpha = Math.random() < 0.15 ? 0.05 : 0.45 + Math.random() * 0.3;
    if (!fishes.length) return;
    const f = game.player.feetWorld();
    for (const fi of fishes) {
      const dx = Math.sin(t * 0.35 + fi.ph) * 1.3;
      fi.pos[0] = fi.x + dx; fi.pos[1] = 1.2 + Math.sin(t * 0.8 + fi.ph) * 0.15;
      const dir = Math.cos(t * 0.35 + fi.ph) >= 0 ? 0 : Math.PI;
      compose(fi.d.model, fi.pos[0], fi.pos[1], fi.pos[2], 0, dir, Math.sin(t * 3 + fi.ph) * 0.08);
      if (!game.transition.busy && Math.hypot(f[0] - fi.pos[0], f[2] - fi.pos[2]) < 0.75) game.tryDoor(fi.i);
    }
  };
  return doors;
}
