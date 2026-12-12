// Die anderen Träumenden: Figur mit ihrem Gegenstand, weich nachgeführt, Name über dem Kopf.
import { buildDreamerGeo } from '../world/dreamer.js';
import { Geo, sphere } from '../core/geometry.js';
import { compose, T, multiply, m4 } from '../core/math.js';

const DELAY = 110;   // ms: so weit hinter der Wirklichkeit, dass immer zwei Punkte zum Mischen da sind
const COLORS = [[1, 0.75, 0.45], [0.55, 0.8, 1], [0.75, 1, 0.6], [1, 0.6, 0.85]];

export class Avatars {
  constructor(game) {
    this.game = game;
    this.list = new Map();   // id -> { mesh, draw, light, held, tag }
    this.tags = null;
    this.vp = m4();
  }

  colorOf(id) { let h = 0; for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0; return COLORS[h % COLORS.length]; }

  ensure(p) {
    const r = this.game.renderer;
    let a = this.list.get(p.id);
    if (!a) {
      const col = this.colorOf(p.id);
      const glow = r.mesh(new Geo().add(sphere(8, 6), T(0, 0, 0, 0, 0, 0, 0.07), col, 2.4));
      a = { mesh: null, draw: { mesh: null, model: m4(), visible: true }, light: { mesh: glow, model: m4(), visible: true, unlit: true }, held: undefined, col, tag: null, wx: null };
      this.list.set(p.id, a);
    }
    if (p.heldChanged || a.held !== p.held) {
      if (a.mesh) r.disposeMesh(a.mesh);
      a.mesh = r.mesh(buildDreamerGeo(p.held));
      a.draw.mesh = a.mesh;
      a.held = p.held;
      p.heldChanged = false;
    }
    return a;
  }

  // Position zur Zeit „jetzt minus Verzögerung“ aus dem Puffer mischen
  sample(p) {
    const b = p.buf;
    if (!b.length) return null;
    const t = performance.now() - DELAY;
    if (b.length === 1 || t <= b[0].at) return b[0];
    for (let i = b.length - 1; i > 0; i--) {
      const A = b[i - 1], B = b[i];
      if (t >= A.at) {
        if (t >= B.at) return B;
        const k = (t - A.at) / Math.max(1, B.at - A.at);
        if (A.flipped !== B.flipped) return k < 0.5 ? A : B;
        const L = (x, y) => x + (y - x) * k;
        return { pos: [L(A.pos[0], B.pos[0]), L(A.pos[1], B.pos[1]), L(A.pos[2], B.pos[2])], fwd: [L(A.fwd[0], B.fwd[0]), L(A.fwd[1], B.fwd[1]), L(A.fwd[2] || 0, B.fwd[2] || 0)], flipped: B.flipped };
      }
    }
    return b[b.length - 1];
  }

  // Grusel zu zweit: In Grusel-Zimmern verliert man sich zeitweise. Man hört die anderen noch,
  // sieht sie aber nicht. Das Wiederfinden ist die Erlösung.
  separation(dt, anyHere) {
    const g = this.game, d = g.director;
    const horror = !!(d && d.mood && d.mood.horror) && g.save.settings.grusel !== 'sanft' && g.mode === 'play' && !g.filmMode;
    const S = this.sep || (this.sep = { on: false, t: 25 + Math.random() * 20, scene: null, stepT: 0, lost: false });
    if (S.scene !== g.sceneName) { S.scene = g.sceneName; S.on = false; S.t = 20 + Math.random() * 25; }
    if (!horror || !anyHere) { S.on = false; return; }
    S.t -= dt;
    if (S.t <= 0) {
      S.on = !S.on;
      S.t = S.on ? 14 + Math.random() * 12 : 40 + Math.random() * 30;
      if (S.on) { S.lost = true; d.stinger('dread'); g.hud.toast(g.dialogue.get('net.separated'), 3.5); }
    }
    if (S.on) {
      // Schritte der anderen aus wechselnden Richtungen
      S.stepT -= dt;
      if (S.stepT <= 0) {
        S.stepT = 0.5 + Math.random() * 0.4;
        const c = g.cam.pos, a = Math.random() * Math.PI * 2;
        d.step([c[0] + Math.cos(a) * 6, c[1], c[2] + Math.sin(a) * 6], 0.5);
      }
    }
  }

  update(peers, sceneName, cam) {
    const out = [];
    const t = performance.now() / 1000;
    const dt = Math.min(0.1, t - (this.lastT || t)); this.lastT = t;
    this.separation(dt, [...peers.values()].some((p) => p.scene === sceneName));
    const sepOn = !!(this.sep && this.sep.on);
    for (const p of peers.values()) {
      const a = this.ensure(p);
      const s = p.scene === sceneName ? this.sample(p) : null;
      a.here = !!s;
      a.hidden = sepOn;
      if (!s) continue;
      a.look = s.fwd;
      // Nach der Trennung: wer sich wiederfindet, bekommt die Erlösung
      if (!sepOn && this.sep && this.sep.lost && cam && Math.hypot(s.pos[0] - cam.pos[0], s.pos[2] - cam.pos[2]) < 4) {
        this.sep.lost = false;
        this.game.director.stinger('release');
        this.game.events.emit('reunited', {});
        this.game.hud.toast(this.game.dialogue.fill(this.game.dialogue.get('net.found'), { name: p.name }), 3.5);
      }
      if (sepOn) { a.wx = s.pos; continue; }
      const ry = Math.atan2(s.fwd[0], s.fwd[1]);
      // Gehen: leichtes Wiegen, abhängig vom Tempo
      if (a.wx) { const d = Math.hypot(s.pos[0] - a.wx[0], s.pos[2] - a.wx[2]); a.phase = (a.phase || 0) + d * 3.2; }
      a.wx = s.pos;
      const sway = Math.sin(a.phase || 0) * 0.04;
      compose(a.draw.model, s.pos[0], s.pos[1], s.pos[2], 0, ry, (s.flipped ? Math.PI : 0) + sway, 1);
      const up = s.flipped ? -1 : 1;
      compose(a.light.model, s.pos[0], s.pos[1] + up * (2.05 + Math.sin(t * 2 + ry) * 0.05), s.pos[2], 0, 0, 0, 1);
      a.headPos = [s.pos[0], s.pos[1] + up * 2.25, s.pos[2]];
      out.push(a.draw, a.light);
    }
    this.drawTags(peers, cam);
    return out.concat(this.echoDrawables(dt));
  }

  // Namen als Schrift über den Köpfen (HTML über der Leinwand)
  drawTags(peers, cam) {
    if (!this.tags) {
      this.tags = document.getElementById('netTags') || Object.assign(document.createElement('div'), { id: 'netTags' });
      document.body.appendChild(this.tags);
    }
    if (!cam) return;
    multiply(this.vp, cam.proj, cam.view);
    const m = this.vp, W = window.innerWidth, H = window.innerHeight;
    for (const p of peers.values()) {
      const a = this.list.get(p.id);
      if (!a) continue;
      if (!a.tag) { a.tag = document.createElement('div'); a.tag.className = 'tag'; this.tags.appendChild(a.tag); }
      if (a.tag.textContent !== p.name) a.tag.textContent = p.name;
      let show = a.here && !a.hidden && a.headPos && this.game.mode === 'play';
      if (show) {
        const [x, y, z] = a.headPos;
        const cx = m[0] * x + m[4] * y + m[8] * z + m[12], cy = m[1] * x + m[5] * y + m[9] * z + m[13], cw = m[3] * x + m[7] * y + m[11] * z + m[15];
        if (cw < 0.1) show = false;
        else {
          const dist = Math.hypot(x - cam.pos[0], y - cam.pos[1], z - cam.pos[2]);
          a.tag.style.left = `${((cx / cw) * 0.5 + 0.5) * W}px`;
          a.tag.style.top = `${(1 - ((cy / cw) * 0.5 + 0.5)) * H}px`;
          a.tag.style.opacity = String(Math.max(0, Math.min(1, 1.4 - dist / 25)));
          a.tag.style.color = `rgb(${a.col.map((c) => Math.round(Math.min(1, c) * 255)).join(',')})`;
        }
      }
      a.tag.style.display = show ? 'block' : 'none';
    }
  }

  // Fähigkeiten der anderen: ein verblassendes Nachbild am alten Ort
  echo(id, data) {
    const a = this.list.get(id);
    if (!a || !a.here || !a.mesh) return;
    this.echoes = this.echoes || [];
    const n = data && data.kind === 'rewind' ? 4 : 1;
    for (let i = 0; i < n; i++) {
      const m = new Float32Array(a.draw.model);
      if (i) { m[12] += (Math.random() - 0.5) * 0.8 * i; m[14] += (Math.random() - 0.5) * 0.8 * i; }
      this.echoes.push({ d: { mesh: a.mesh, model: m, visible: true, additive: true, unlit: true, alpha: 0.5 }, t: 0, life: 1.4 + i * 0.3 });
    }
  }
  echoDrawables(dt) {
    if (!this.echoes || !this.echoes.length) return [];
    for (const e of this.echoes) { e.t += dt; e.d.alpha = 0.5 * Math.max(0, 1 - e.t / e.life); e.d.model[13] += dt * 0.25; }
    this.echoes = this.echoes.filter((e) => e.t < e.life);
    return this.echoes.map((e) => e.d);
  }

  remove(id) {
    const a = this.list.get(id);
    if (!a) return;
    const r = this.game.renderer;
    if (a.mesh) r.disposeMesh(a.mesh);
    r.disposeMesh(a.light.mesh);
    if (a.tag) a.tag.remove();
    this.list.delete(id);
  }
  clear() { for (const id of [...this.list.keys()]) this.remove(id); }
  count() { return [...this.list.values()].filter((a) => a.here).length; }
}
