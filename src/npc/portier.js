// Der Portier: groß, dünn, das Gesicht immer im Schatten. Spricht in verdrehten Sprichwörtern.
import { Geo, BOX, cyl, sphere } from '../core/geometry.js';
import { T, compose } from '../core/math.js';

const NAVY = [0.07, 0.08, 0.17];
const GOLD = [0.86, 0.66, 0.3];

export function buildPortierGeo() {
  const g = new Geo();
  // Beine
  g.add(BOX, T(-0.11, 0.6, 0, 0, 0, 0, 0.13, 1.2, 0.16), [0.05, 0.05, 0.08]);
  g.add(BOX, T(0.11, 0.6, 0, 0, 0, 0, 0.13, 1.2, 0.16), [0.05, 0.05, 0.08]);
  // Rumpf (Frack)
  g.add(cyl(8, 0.24, 0.2, 0.95), T(0, 1.15, 0), NAVY);
  g.add(BOX, T(0, 1.0, 0.12, 0.15, 0, 0, 0.36, 0.5, 0.05), NAVY);
  // Knöpfe
  for (let i = 0; i < 4; i++) g.add(sphere(5, 3), T(0.0, 1.32 + i * 0.16, 0.235, 0, 0, 0, 0.022), GOLD, 1.4);
  // Kragen
  g.add(cyl(8, 0.1, 0.17, 0.09), T(0, 2.08, 0), [0.85, 0.83, 0.8]);
  // Lange Arme
  for (const s of [-1, 1]) {
    g.add(BOX, T(s * 0.29, 1.55, 0.02, 0, 0, s * 0.05, 0.09, 0.95, 0.1), NAVY);
    g.add(BOX, T(s * 0.32, 0.98, 0.07, -0.25, 0, s * 0.05, 0.075, 0.55, 0.085), NAVY);
    g.add(sphere(5, 3), T(s * 0.33, 0.68, 0.13, 0, 0, 0, 0.055), [0.82, 0.8, 0.78]);
  }
  // Hals und Kopf (immer im Schatten)
  g.add(cyl(6, 0.06, 0.06, 0.12), T(0, 2.14, 0), [0.02, 0.02, 0.03]);
  g.add(sphere(9, 6), T(0, 2.4, 0, 0, 0, 0, 0.2, 0.24, 0.2), [0.008, 0.007, 0.012]);
  // Mütze
  g.add(cyl(10, 0.2, 0.21, 0.16), T(0, 2.55, 0), NAVY);
  g.add(cyl(10, 0.215, 0.215, 0.035), T(0, 2.56, 0), GOLD, 0.4);
  g.add(BOX, T(0, 2.56, 0.17, 0.3, 0, 0, 0.28, 0.025, 0.14), [0.03, 0.03, 0.05]);
  return g;
}

export class Portier {
  constructor(scene, pos) {
    this.pos = pos;
    this.d = scene.add(buildPortierGeo(), {});
    this.yaw = 0;
  }
  update(t, playerWorld, reduceMotion) {
    const target = Math.atan2(playerWorld[0] - this.pos[0], playerWorld[2] - this.pos[2]);
    const clamped = Math.max(-0.7, Math.min(0.7, target));
    this.yaw += (clamped - this.yaw) * 0.04;
    const sway = reduceMotion ? 0 : Math.sin(t * 0.6) * 0.025;
    compose(this.d.model, this.pos[0], this.pos[1], this.pos[2], 0, this.yaw, sway);
  }
}

// Wählt, was der Portier gerade sagt
export function portierLines(game) {
  const s = game.save, book = game.dialogue;
  if (!s.flags.metPortier) {
    s.flags.metPortier = true;
    return book.get('portier.first');
  }
  if ((s.depth || 0) >= 1 && !s.flags.ngGreet) {
    s.flags.ngGreet = true;
    const key = `depth.portier${Math.min(7, s.depth)}`;
    if (book.get(key)) return book.get(key);
    return book.get('portier.ngGreet').map((l) => book.fill(l, { run: s.run }));
  }
  // Tiefe 5+: Er kennt deine echte Uhrzeit
  if ((s.depth || 0) >= 5 && Math.random() < 0.5) {
    const h = Math.floor(s.playTime / 3600), m = Math.floor((s.playTime % 3600) / 60);
    const d = new Date();
    return [book.fill(book.pickVariant('depth.fourthWall')[0], { time: `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`, play: h ? `${h} Stunden und ${m} Minuten` : `${m} Minuten` })];
  }
  if (s.carrying) return book.get('portier.carrying');
  if (game.laws.is('nothingStrange')) return book.pickVariant('portier.nervous');
  if (s.flags.checkedOut) return book.pickVariant('checkout.portierAfter');
  if (s.flags.act3) return book.pickVariant('portier.proverbs3');
  if (s.flags.act2) return book.pickVariant('portier.proverbs2');
  return book.pickVariant('portier.proverbs');
}
