// Der Flur hinter der Lobby: zehn Türen, Messingschilder, ein Läufer, ein Fenster am Ende.
import { Geo, BOX, sphere, QUAD } from '../core/geometry.js';
import { T } from '../core/math.js';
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
  const win = scene.tex(drawNightWindow(256, 512, 7));
  const wg = new Geo().add(QUAD, T(x1 - 0.02, 1.75, 0, 0, -Math.PI / 2, 0, 1.0, 2.0, 1), [1, 1, 1]);
  scene.add(wg, { tex: win, unlit: true });
  g.add(BOX, T(x1 - 0.05, 1.75, 0, 0, 0, 0, 0.08, 2.15, 0.1), [0.18, 0.1, 0.07]);
  g.add(BOX, T(x1 - 0.05, 1.75, 0, 0, 0, 0, 0.08, 0.1, 1.15), [0.18, 0.1, 0.07]);

  // Türen
  const halo = scene.tex(drawHalo(128, 'rgba(210,180,255,1)'));
  const doors = [];
  const night = game.night;
  for (let i = 1; i <= 10; i++) {
    const { x, z, face } = doorPosition(i);
    const zi = z + face * 0.06;
    const room = night.doors[i] || null;
    const awake = !!room;
    g.add(BOX, T(x, 1.15, zi, 0, 0, 0, 1.3, 2.4, 0.1), [0.25, 0.14, 0.09]);
    g.add(BOX, T(x, 1.1, zi + face * 0.05, 0, 0, 0, 1.0, 2.15, 0.06), awake ? [0.55, 0.18, 0.22] : [0.4, 0.12, 0.15], awake ? 0.18 : 0);
    for (const y of [0.55, 1.65]) g.add(BOX, T(x, y, zi + face * 0.085, 0, 0, 0, 0.75, 0.75, 0.02), awake ? [0.5, 0.15, 0.2] : [0.36, 0.1, 0.13], awake ? 0.12 : 0);
    g.add(sphere(6, 4), T(x + 0.36, 1.05, zi + face * 0.12, 0, 0, 0, 0.045), [0.85, 0.65, 0.3], 0.3);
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
  // Messingschild mit dem Traumgesetz der Nacht
  if (night.law) {
    const lawTex = scene.tex(drawSign([game.dialogue.get('law.plaque'), night.law.text], { w: 512, h: 200, bg: '#3a2812', border: '#d8b56c', sizes: [26, 34], color: '#f2d79c', glow: '#ffcf7a' }));
    scene.add(new Geo().add(QUAD, T(9.4, 1.75, -W + 0.06, 0, 0, 0, 1.5, 0.6, 1), [1, 1, 1]), { tex: lawTex, unlit: true });
    g.add(BOX, T(9.4, 1.75, -W + 0.03, 0, 0, 0, 1.6, 0.68, 0.04), [0.55, 0.4, 0.18], 0.1);
  }
  // Schild am Eingang
  const sign = scene.tex(drawSign(['ZIMMER', '1 – 13 · bitte nicht träumen'], { w: 512, h: 160, color: '#e3c07a', sizes: [64, 22] }));
  const sg = new Geo().add(QUAD, T(x0 - 0.02, 3.65, 0, 0, -Math.PI / 2, 0, 2.2, 0.7, 1), [1, 1, 1]);
  scene.add(sg, { tex: sign, unlit: true });
  return doors;
}
