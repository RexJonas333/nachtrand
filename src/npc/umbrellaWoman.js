// Die Regenschirmfrau – in Akt I nur eine Andeutung. Unter ihrem Schirm regnet es, sonst nirgends.
// Sie verschwindet, wenn man ihr zu nahe kommt, sie zu lange ansieht oder blinzelt.
import { Geo, BOX, cyl, cone, sphere } from '../core/geometry.js';
import { T, compose } from '../core/math.js';

export function buildUmbrellaWomanGeo() {
  const g = new Geo();
  const coat = [0.14, 0.2, 0.3];
  g.add(cyl(10, 0.16, 0.36, 1.25), T(0, 0, 0), coat);
  g.add(cyl(8, 0.17, 0.2, 0.4), T(0, 1.25, 0), coat);
  g.add(sphere(8, 6), T(0, 1.8, 0, 0, 0, 0, 0.15, 0.18, 0.15), [0.84, 0.76, 0.7]);
  g.add(sphere(8, 5), T(0, 1.86, -0.04, 0, 0, 0, 0.17, 0.16, 0.17), [0.25, 0.14, 0.1]);
  g.add(BOX, T(0.2, 1.45, 0.08, 0.2, 0, -0.5, 0.08, 0.45, 0.09), coat);
  // Schirm
  g.add(cyl(5, 0.012, 0.012, 1.35), T(0.32, 1.25, 0.12), [0.2, 0.2, 0.2]);
  g.add(cone(12, 0.95, 0.4), T(0.32, 2.5, 0.12), [0.62, 0.12, 0.16]);
  // Regen nur unter dem Schirm
  for (let i = 0; i < 26; i++) {
    const a = i * 2.4, d = 0.15 + ((i * 37) % 70) / 100;
    g.add(BOX, T(0.32 + Math.cos(a) * d, 0.6 + ((i * 53) % 170) / 100, 0.12 + Math.sin(a) * d, 0, 0, 0, 0.012, 0.22, 0.012), [0.7, 0.82, 1], 1.4);
  }
  return g;
}

export class UmbrellaWoman {
  constructor(scene, game, pos, opts = {}) {
    this.game = game;
    this.pos = pos;
    this.d = scene.add(buildUmbrellaWomanGeo(), { wobble: 0 });
    this.gone = false;
    this.seen = 0;
    this.near = opts.near || 9;
    this.key = opts.key || 'umbrella';
    this.yaw = opts.yaw || 0;
    this.goneLine = opts.goneLine || 'umbrella.gone';
  }
  vanish() {
    if (this.gone) return;
    this.gone = true;
    this.d.visible = false;
    const g = this.game;
    if (g.giveGift('umbrella')) return;
    g.sfx.chime();
    g.toastOnce(this.key + 'Gone', g.dialogue.get(this.goneLine));
    g.save.flags.umbrellaSightings = (g.save.flags.umbrellaSightings || 0) + 1;
    g.persist();
  }
  update(dt, t, cam) {
    if (this.gone) return;
    compose(this.d.model, this.pos[0], this.pos[1], this.pos[2], 0, this.yaw + Math.sin(t * 0.3) * 0.2, 0);
    const dx = this.pos[0] - cam.pos[0], dy = this.pos[1] + 1.2 - cam.pos[1], dz = this.pos[2] - cam.pos[2];
    const dist = Math.hypot(dx, dy, dz);
    const f = this.game.player.forwardWorld();
    const looking = (dx * f[0] + dy * f[1] + dz * f[2]) / dist > 0.97;
    if (looking && dist < 60) {
      this.seen += dt;
      this.game.toastOnce(this.key + 'Seen', this.game.dialogue.get('umbrella.seen'));
    }
    if (dist < this.near || this.seen > 4.5) this.vanish();
  }
}
