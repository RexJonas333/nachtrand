// Bewohner der Zimmer. Phase 1: der Mann ohne Schatten (Zimmer 1).
import { Geo, BOX, cyl, sphere } from '../core/geometry.js';
import { T, compose } from '../core/math.js';

export function buildSchattenmannGeo() {
  const g = new Geo();
  const suit = [0.42, 0.4, 0.44], skin = [0.86, 0.8, 0.74];
  g.add(BOX, T(-0.1, 0.45, 0, 0, 0, 0, 0.14, 0.9, 0.16), [0.3, 0.28, 0.32]);
  g.add(BOX, T(0.1, 0.45, 0, 0, 0, 0, 0.14, 0.9, 0.16), [0.3, 0.28, 0.32]);
  g.add(BOX, T(0, 1.2, 0, 0, 0, 0, 0.44, 0.65, 0.26), suit);
  for (const s of [-1, 1]) g.add(BOX, T(s * 0.27, 1.16, 0.02, 0, 0, s * 0.08, 0.1, 0.62, 0.12), suit);
  g.add(BOX, T(0, 1.46, 0.135, 0, 0, 0, 0.06, 0.16, 0.01), [0.55, 0.12, 0.15]);
  g.add(sphere(9, 6), T(0, 1.7, 0, 0, 0, 0, 0.16, 0.19, 0.16), skin);
  // Melone
  g.add(cyl(10, 0.15, 0.16, 0.14), T(0, 1.82, 0), [0.1, 0.09, 0.1]);
  g.add(cyl(12, 0.25, 0.25, 0.02), T(0, 1.82, 0), [0.1, 0.09, 0.1]);
  // Augen: zwei kleine Punkte, leicht erstaunt
  for (const s of [-1, 1]) g.add(sphere(4, 3), T(s * 0.055, 1.73, 0.15, 0, 0, 0, 0.018), [0.05, 0.05, 0.06]);
  return g;
}

export class Resident {
  constructor(scene, geo, pos, faceYaw = 0) {
    this.pos = pos;
    this.yaw = faceYaw;
    this.d = scene.add(geo, {});
  }
  update(t, playerWorld, reduceMotion, turn = true, flee = false) {
    if (!this.home) this.home = this.pos.slice();
    const dx0 = this.pos[0] - playerWorld[0], dz0 = this.pos[2] - playerWorld[2];
    const d0 = Math.hypot(dx0, dz0);
    if (flee && d0 < 5 && d0 > 0.01) {
      // weicht vor dem Spieler zurück, solange er eine Ziffer trägt
      this.pos[0] += (dx0 / d0) * 0.03;
      this.pos[2] += (dz0 / d0) * 0.03;
      const hx = this.pos[0] - this.home[0], hz = this.pos[2] - this.home[2], hd = Math.hypot(hx, hz);
      if (hd > 7) { this.pos[0] = this.home[0] + hx / hd * 7; this.pos[2] = this.home[2] + hz / hd * 7; }
    } else if (!flee && this.home) {
      this.pos[0] += (this.home[0] - this.pos[0]) * 0.01;
      this.pos[2] += (this.home[2] - this.pos[2]) * 0.01;
    }
    if (turn) {
      const target = Math.atan2(playerWorld[0] - this.pos[0], playerWorld[2] - this.pos[2]);
      let diff = target - this.yaw;
      diff = Math.atan2(Math.sin(diff), Math.cos(diff));
      this.yaw += diff * 0.03;
    }
    const bob = reduceMotion ? 0 : Math.sin(t * 1.1) * 0.015;
    compose(this.d.model, this.pos[0], this.pos[1] + bob, this.pos[2], 0, this.yaw, 0);
  }
}

export function schattenmannLines(game) {
  const s = game.save, book = game.dialogue;
  if (game.isFaded(1)) return [book.get('faded.schattenmann')];
  const q = s.quests.schatten || 0;
  if (q === 0) {
    s.quests.schatten = 1;
    return book.get('schattenmann.first');
  }
  if (q === 1 && (s.carrying === 1 || s.clockDigits.includes(1))) {
    s.quests.schatten = 2;
    return book.get('schattenmann.afterDigit');
  }
  if (q === 3) {
    // Nachricht vom Laternenanzünder überbracht: Nebenaufgabe abgeschlossen
    s.quests.schatten = 4;
    setTimeout(() => game.collectItem('r1_hut'), 400);
    return book.get('schattenmann.final');
  }
  if (q >= 4) return book.pickVariant('schattenmann.done');
  return book.pickVariant('schattenmann.repeat');
}
