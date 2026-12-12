// Filmende „Auschecken“ (Masterplan 2.0, Drehbuch).
// 1 Die Rechnung · 2 Die Uhr · 3 Das Hotel räumt ab (spielbar) · 4 Die Drehtür · 5 Morgen in Zimmer 13 (spielbar) · 6 Nach dem Abspann
import { midi } from '../audio/engine.js';

// Farben der Zimmer für die Montage an der Uhr
const ROOM_COLS = [
  [0.75, 0.6, 1.0], [0.6, 0.85, 1.0], [0.55, 0.9, 0.5], [1.0, 0.7, 0.45], [0.45, 0.55, 1.0], [1.0, 0.6, 0.3],
  [1.0, 0.85, 0.4], [0.5, 0.5, 0.9], [0.75, 0.75, 0.7], [0.7, 0.85, 1.0], [0.6, 0.95, 0.8], [1.0, 0.95, 1.0],
];
const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26];
const esc = (t) => String(t).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));

export class CheckoutFilm {
  constructor(game) {
    this.g = game;
    this.step = null;
    this.t = 0;
  }
  get active() { return !!this.step; }

  start() {
    const g = this.g;
    if (g.transition.busy) return;
    g.transition.run(() => {
      g.filmMode = 'checkout';
      g.laws.set(null);
      g.weather.set(null);
      g.music.stop();
      g.loadScene('lobby');
      g.placeAt({ pos: [0, 0, -4.2], yaw: 0 });
      g.player.pitch = 0.05;
      g.player.frozen = true;
      this.go('bill');
    }, 3.0);
  }

  go(step) {
    this.step = step; this.t = 0; this.k = 0;
    const g = this.g, d = g.director;
    if (g.dlg.active) g.dlg.close();
    if (step === 'bill') this.showBill();
    if (step === 'clock') { this.lookFrom = [g.player.yaw, g.player.pitch]; this.k = 0; }
    if (step === 'leave') {
      g.player.frozen = false;
      g.hud.toast(g.dialogue.get('film.leave'), 5);
      d.rausch(0.15, 120);
      this.lightsOff = 0;
    }
    if (step === 'door') {
      g.player.frozen = true;
      d.rausch(1, 12);
      d.fovKick(32, 0.5);
      d.silence(3.5);
      for (let i = 0; i < 5; i++) setTimeout(() => g.sfx.tone(midi(72 + SCALE[i * 2]), 2.5, 0.05, 'sine', 0.6), i * 380);
    }
    if (step === 'morning') {
      g.transition.run(() => {
        g.filmMode = 'morning';
        g.post.params.flash = 0;
        d.rausch(0, 0); d.rauschBoost = 0; d.fovKick(0, 5); d.fov = 0;
        g.loadScene('room13');
        g.placeAt({ pos: [0, -0.42, -0.86], yaw: 0 });
        g.player.pitch = -1.05;
        g.player.frozen = true;
        this.t = 0;
      }, 2.4);
    }
  }

  // ---------- 1: Die Rechnung ----------
  showBill() {
    const g = this.g, S = g.save;
    const hours = Math.floor(S.playTime / 3600), mins = Math.floor((S.playTime % 3600) / 60);
    const st = S.stats || {};
    const lines = [
      ['Hotel Nachtrand', 'head'],
      ['Rechnung für einen Gast', 'sub'],
      ['', ''],
      [`Nächte im Haus`, S.nights || 1],
      [`Zeit im Hotel`, `${hours} h ${mins} min`],
      [`Zimmer betreten`, Object.values(st.visits || {}).reduce((a, b) => a + b, 0)],
      [`Geblinzelt`, st.blinks || 0],
      [`Aufgewacht`, st.wakes || 0],
      [`Fundstücke`, Object.keys(S.items || {}).length],
      [`Schlafsand`, st.sandTotal || 0],
      [`Zurückgebrachtes`, S.returns || 0],
      ['', ''],
      ['Offen', 'eine Nacht Schlaf'],
    ];
    const el = document.createElement('div');
    el.id = 'bill';
    el.innerHTML = '<div class="paper"></div><div class="sign hidden"><span></span><i></i></div>';
    document.body.appendChild(el);
    this.bill = { el, paper: el.querySelector('.paper'), lines, i: 0, next: 1.2, hold: 0, signed: false };
    g.director.silence(0.6);
  }
  updateBill(dt) {
    const g = this.g, b = this.bill;
    b.next -= dt;
    if (b.i < b.lines.length && b.next <= 0) {
      const [k, v] = b.lines[b.i++];
      const row = document.createElement('p');
      if (v === 'head' || v === 'sub') { row.className = v; row.textContent = k; }
      else if (k === 'Offen') { row.className = 'total'; row.innerHTML = `<span>${esc(k)}</span><b>${esc(v)}</b>`; }
      else row.innerHTML = k ? `<span>${esc(k)}</span><b>${esc(v)}</b>` : '&nbsp;';
      b.paper.appendChild(row);
      b.next = k === 'Offen' ? 1.6 : 0.55;
      for (let c = 0; c < (k.length ? 4 : 0); c++) g.sfx.tone(1700 + Math.random() * 500, 0.025, 0.012, 'square', 0.15, c * 0.06);
      if (k === 'Offen') g.sfx.tone(midi(64), 1.2, 0.03, 'triangle', 0.4, 0.4);
    }
    if (b.i >= b.lines.length && b.next <= 0 && !b.signed) {
      const sign = b.el.querySelector('.sign');
      sign.classList.remove('hidden');
      sign.querySelector('span').textContent = g.dialogue.get('film.sign');
      const held = g.input.down('KeyE') || (g.input.gamepadDown && g.input.gamepadDown('use'));
      b.hold = held ? b.hold + dt : Math.max(0, b.hold - dt * 2);
      sign.querySelector('i').style.width = `${Math.min(100, (b.hold / 1.4) * 100)}%`;
      if (b.hold >= 1.4) {
        b.signed = true;
        sign.classList.add('hidden');
        const sig = document.createElement('p');
        sig.className = 'signature';
        sig.innerHTML = '<svg viewBox="0 0 220 50"><path d="M8 34 C 30 4, 40 50, 58 26 S 84 12, 92 30 S 120 44, 132 20 S 160 8, 170 32 L 212 28" /></svg>';
        b.paper.appendChild(sig);
        g.sfx.tone(midi(67), 0.8, 0.03, 'sine', 0.4);
        setTimeout(() => { b.el.classList.add('away'); }, 1600);
        setTimeout(() => { b.el.remove(); this.bill = null; this.go('clock'); }, 2600);
      }
    }
  }

  // ---------- 2: Die Uhr ----------
  updateClock(dt) {
    const g = this.g, pl = g.player;
    // Blick langsam hinauf zur Uhr
    const k = Math.min(1, this.t / 2.5), e = k * k * (3 - 2 * k);
    pl.yaw = this.lookFrom[0] * (1 - e);
    pl.pitch = this.lookFrom[1] * (1 - e) + 0.48 * e;
    const n = Math.floor((this.t - 2.8) / 0.62);
    if (n >= 0 && n < 12 && n >= this.k) {
      this.k = n + 1;
      const fp = g.save.settings.flashProtect;
      g.post.params.flashColor = ROOM_COLS[n];
      g.post.params.flash = fp ? 0.12 : 0.42;
      g.sfx.tone(midi(60 + SCALE[n]), 1.6, 0.05, 'sine', 0.6);
      g.sfx.tone(midi(48 + SCALE[n % 5]), 1.2, 0.03, 'triangle', 0.4);
      if (g.scene.clock) g.scene.clock.pulse = 1;
    }
    if (this.t > 2.8 + 12 * 0.62 + 2.2) { g.post.params.flashColor = [1, 0.97, 0.94]; this.go('leave'); }
  }

  // ---------- 3: Das Hotel räumt ab ----------
  updateLeave(dt) {
    const g = this.g;
    // Alle 2,6 s geht ein Licht aus, von hinten nach vorn
    const off = Math.floor(this.t / 2.6);
    if (off > this.lightsOff) { this.lightsOff = off; g.sfx.tone(90, 0.18, 0.06, 'square', 0.25); }
    g.filmDark = Math.min(1, this.t / 30);
    const f = g.player.feetWorld();
    if (!this.metWoman && Math.hypot(f[0] - 1.6, f[2] - 6.2) < 4.5) { this.metWoman = true; g.director.stinger('release'); }
  }
  // Wird von der Drehtür aufgerufen
  leave() { if (this.step === 'leave') this.go('door'); }

  // ---------- 4: Die Drehtür ----------
  updateDoor(dt) {
    const g = this.g, pl = g.player;
    pl.yaw += (Math.PI - pl.yaw) * Math.min(1, dt * 2);
    pl.pitch += (0.05 - pl.pitch) * Math.min(1, dt * 2);
    g.filmSpin = 1 + this.t * this.t * 1.6;
    const fp = g.save.settings.flashProtect;
    g.post.params.flashColor = [1, 0.98, 0.95];
    g.post.params.flash = Math.min(fp ? 0.6 : 1, Math.max(0, (this.t - 1.5) / 3));
    if (this.t > 5 && !this.leaving) { this.leaving = true; this.go('morning'); }
  }

  // ---------- 5 und 6: Morgen ----------
  updateMorning(dt) {
    const g = this.g, pl = g.player;
    if (g.sceneName !== 'room13') return;
    // Kopf von der Tastatur heben
    if (this.t > 1.2 && this.t < 6) { const k = Math.min(1, (this.t - 1.2) / 4.2); pl.pitch = -1.05 + (k * k * (3 - 2 * k)) * 0.95; }
  }
  // Fenster geöffnet oder Laptop zugeklappt
  finish(kind) {
    const g = this.g;
    if (this.ending) return;
    this.ending = kind;
    if (kind === 'laptop') { g.sfx.breath(); }
    setTimeout(() => g.showCredits(() => this.after()), kind === 'laptop' ? 3500 : 1500);
  }
  after() {
    const g = this.g;
    // Zusätzliche letzte Szene, wenn Zimmer 0 gesehen wurde: Blick zum Fensterbrett
    if (g.save.flags.room0 && !this.sillDone) {
      this.sillDone = true;
      this.step = 'sill'; this.t = 0;
      g.director.stinger('awe');
      setTimeout(() => g.hud.toast(g.dialogue.get('room0.allThings'), 5), 2600);
      setTimeout(() => this.after(), 7500);
      return;
    }
    if (g.scene.filmScreenOn) g.scene.filmScreenOn();
    g.sfx.bell();
    g.hud.toast(g.dialogue.get('film.bell'), 5);
    setTimeout(() => {
      g.save.flags.checkedOut = Date.now();
      g.persist();
      this.step = null;
      g.filmMode = null; g.filmDark = 0; g.filmSpin = 1;
      g.backToHotel();
      setTimeout(() => g.hud.toast(g.dialogue.get('checkout.done'), 6), 2600);
    }, 4500);
  }

  update(dt) {
    if (!this.step) return;
    this.t += dt;
    if (this.step === 'bill' && this.bill) this.updateBill(dt);
    else if (this.step === 'clock') this.updateClock(dt);
    else if (this.step === 'leave') this.updateLeave(dt);
    else if (this.step === 'door') this.updateDoor(dt);
    else if (this.step === 'morning') this.updateMorning(dt);
    else if (this.step === 'sill') {
      const pl = this.g.player, k = Math.min(1, this.t / 3), e = k * k * (3 - 2 * k);
      if (this.sillFrom === undefined) this.sillFrom = [pl.yaw, pl.pitch];
      pl.yaw = this.sillFrom[0] + (-1.35 - this.sillFrom[0]) * e; pl.pitch = this.sillFrom[1] + (-0.12 - this.sillFrom[1]) * e;
    }
  }
}
