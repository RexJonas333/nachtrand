// Klangeffekte, alle synthetisch und weich.
import { midi } from './engine.js';

export class Sfx {
  constructor(audio) { this.A = audio; this._charge = null; }
  get ok() { return this.A.ready; }

  tone(freq, dur, vol, type = 'sine', wet = 0.4, when = 0, attack = 0.01) {
    if (!this.A.ready || !this.A.ctx) return null;
    const ctx = this.A.ctx, t = ctx.currentTime + when;
    const o = ctx.createOscillator(); o.type = type; o.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.A.out(this.A.sfx, wet));
    o.start(t); o.stop(t + dur + 0.05);
    return o;
  }

  // Glocke ohne Klöppel: tief, gedämpft, hallt zu lange nach
  bell() {
    if (!this.ok) return;
    [[1, 0.22], [2.76, 0.07], [5.4, 0.03], [0.5, 0.1]].forEach(([m, v]) => this.tone(98 * m, 7.5, v, 'sine', 0.9, 0, 0.04));
  }
  pickup() {
    if (!this.ok) return;
    this.tone(midi(84), 1.2, 0.08, 'sine', 0.6);
    this.tone(midi(91), 1.6, 0.06, 'sine', 0.6, 0.09);
  }
  sand() {
    if (!this.ok) return;
    this.tone(midi(96 + Math.floor(Math.random() * 5)), 0.5, 0.03, 'sine', 0.5);
  }
  digit() {
    if (!this.ok) return;
    [64, 71, 76, 80, 83].forEach((n, i) => this.tone(midi(n), 4, 0.06, 'triangle', 0.8, i * 0.12, 0.05));
  }
  clockTick() {
    if (!this.ok) return;
    this.tone(1800, 0.06, 0.05, 'square', 0.3);
    this.tone(1200, 0.08, 0.04, 'square', 0.3, 0.35);
  }
  ui() {
    if (!this.ok) return;
    this.tone(midi(79), 0.25, 0.03, 'sine', 0.3);
  }
  deny() {
    if (!this.ok) return;
    this.tone(midi(55), 0.5, 0.05, 'triangle', 0.4);
    this.tone(midi(54), 0.6, 0.04, 'triangle', 0.4, 0.12);
  }
  step(soft = 1) {
    if (!this.ok) return;
    const ctx = this.A.ctx, t = ctx.currentTime;
    const n = ctx.createBufferSource(); n.buffer = this.A.noiseBuffer(2);
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 380 + Math.random() * 160;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.06 * soft, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
    n.connect(lp).connect(g).connect(this.A.out(this.A.sfx, 0.15));
    n.start(t, Math.random()); n.stop(t + 0.2);
  }
  land() {
    if (!this.ok) return;
    this.step(2);
    this.tone(70, 0.4, 0.06, 'sine', 0.3);
  }
  // Tinten-Übergang
  ink() {
    if (!this.ok) return;
    const ctx = this.A.ctx, t = ctx.currentTime;
    const o = ctx.createOscillator(); o.type = 'sine';
    o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(55, t + 1.6);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.12, t + 0.6);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 2.2);
    o.connect(g).connect(this.A.out(this.A.sfx, 0.9));
    o.start(t); o.stop(t + 2.3);
  }
  // Ansteigender Ton, während man nach oben schaut
  chargeStart() {
    if (!this.ok || this._charge) return;
    const ctx = this.A.ctx, t = ctx.currentTime;
    const o = ctx.createOscillator(); o.type = 'sine';
    o.frequency.setValueAtTime(220, t); o.frequency.linearRampToValueAtTime(660, t + 2);
    const o2 = ctx.createOscillator(); o2.type = 'sine';
    o2.frequency.setValueAtTime(331, t); o2.frequency.linearRampToValueAtTime(990, t + 2);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.05, t + 1.8);
    const out = this.A.out(this.A.sfx, 0.7);
    o.connect(g); o2.connect(g); g.connect(out);
    o.start(t); o2.start(t);
    this._charge = { o, o2, g };
  }
  chargeStop() {
    if (!this._charge) return;
    const { o, o2, g } = this._charge;
    const t = this.A.ctx.currentTime;
    g.gain.cancelScheduledValues(t);
    g.gain.setValueAtTime(g.gain.value, t);
    g.gain.linearRampToValueAtTime(0, t + 0.3);
    o.stop(t + 0.35); o2.stop(t + 0.35);
    this._charge = null;
  }
  chime() {
    if (!this.ok) return;
    [72, 79, 84].forEach((n, i) => this.tone(midi(n), 2.5, 0.04, 'sine', 0.8, i * 0.18));
  }
  whisper(v) {
    if (!this.ok) return;
    const ctx = this.A.ctx, t = ctx.currentTime;
    const n = ctx.createBufferSource(); n.buffer = this.A.noiseBuffer(2);
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2400 + Math.random() * 1500; bp.Q.value = 3;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.05 * v, t + 0.25);
    g.gain.linearRampToValueAtTime(0.0, t + 0.9);
    n.connect(bp).connect(g).connect(this.A.out(this.A.sfx, 0.7));
    n.start(t, Math.random()); n.stop(t + 1);
    this.tone(midi(88 + Math.floor(Math.random() * 4)), 1.2, 0.012 * v, 'sine', 0.9, 0.15);
  }
  pianoStep(i) {
    if (!this.ok) return;
    const scale = [60, 62, 64, 67, 69, 72, 74, 76, 79, 81, 79, 76, 74, 72, 69, 67, 64, 62];
    const f = midi(scale[i % scale.length]);
    this.tone(f, 1.6, 0.05, 'triangle', 0.6);
    this.tone(f * 2, 1.0, 0.015, 'sine', 0.6);
  }
  rain(on) {
    if (!this.ok) return;
    const ctx = this.A.ctx;
    if (on && !this._rain) {
      const n = ctx.createBufferSource(); n.buffer = this.A.noiseBuffer(4); n.loop = true;
      const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 900;
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 5200;
      const g = ctx.createGain(); g.gain.value = 0;
      g.gain.linearRampToValueAtTime(0.035, ctx.currentTime + 2);
      n.connect(hp).connect(lp).connect(g).connect(this.A.out(this.A.sfx, 0.3));
      n.start();
      this._rain = { n, g };
    } else if (!on && this._rain) {
      const { n, g } = this._rain;
      g.gain.setTargetAtTime(0, ctx.currentTime, 0.4);
      setTimeout(() => n.stop(), 1800);
      this._rain = null;
    }
  }
  swap() {
    if (!this.ok) return;
    const ctx = this.A.ctx, t = ctx.currentTime;
    const o = ctx.createOscillator(); o.type = 'sine';
    o.frequency.setValueAtTime(330, t); o.frequency.exponentialRampToValueAtTime(660, t + 0.5);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.06, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.2);
    o.connect(g).connect(this.A.out(this.A.sfx, 0.9)); o.start(t); o.stop(t + 1.3);
    this.tone(midi(83), 1.8, 0.03, 'sine', 0.9, 0.2);
  }
  gate() {
    if (!this.ok) return;
    [52, 59, 64, 68, 71, 76].forEach((n, i) => this.tone(midi(n), 5, 0.05, 'triangle', 0.9, i * 0.22, 0.08));
  }
  build() {
    if (!this.ok) return;
    [60, 64, 67, 72].forEach((n, i) => this.tone(midi(n), 2.5, 0.05, 'triangle', 0.7, i * 0.1));
  }
  breath() {
    if (!this.ok) return;
    const ctx = this.A.ctx, t = ctx.currentTime;
    const n = ctx.createBufferSource(); n.buffer = this.A.noiseBuffer(2);
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(300, t); lp.frequency.linearRampToValueAtTime(900, t + 0.5); lp.frequency.linearRampToValueAtTime(250, t + 1.4);
    const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.12, t + 0.5); g.gain.linearRampToValueAtTime(0, t + 1.5);
    n.connect(lp).connect(g).connect(this.A.out(this.A.sfx, 0.6)); n.start(t); n.stop(t + 1.6);
    this.tone(midi(44), 1.8, 0.05, 'sine', 0.7);
  }
  blink() {
    if (!this.ok) return;
    const ctx = this.A.ctx, t = ctx.currentTime;
    const o = ctx.createOscillator(); o.type = 'sine';
    o.frequency.setValueAtTime(1200, t); o.frequency.exponentialRampToValueAtTime(300, t + 0.25);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.06, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.4);
    o.connect(g).connect(this.A.out(this.A.sfx, 0.7)); o.start(t); o.stop(t + 0.45);
  }
  rewind() {
    if (!this.ok) return;
    const ctx = this.A.ctx, t = ctx.currentTime;
    const o = ctx.createOscillator(); o.type = 'sawtooth';
    o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(900, t + 0.6);
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1500;
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.06, t + 0.5); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.75);
    o.connect(lp).connect(g).connect(this.A.out(this.A.sfx, 0.7)); o.start(t); o.stop(t + 0.8);
  }
  whale() {
    if (!this.ok) return;
    const ctx = this.A.ctx, t = ctx.currentTime;
    [1, 1.5, 2.01].forEach((m, i) => {
      const o = ctx.createOscillator(); o.type = 'sine';
      o.frequency.setValueAtTime(70 * m, t); o.frequency.linearRampToValueAtTime(110 * m, t + 2.2); o.frequency.linearRampToValueAtTime(85 * m, t + 4.5);
      const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.06 / (i + 1), t + 1); g.gain.linearRampToValueAtTime(0, t + 4.8);
      o.connect(g).connect(this.A.out(this.A.sfx, 0.95)); o.start(t); o.stop(t + 5);
    });
  }
  honk() {
    if (!this.ok) return;
    this.tone(330, 0.5, 0.06, 'square', 0.4);
    this.tone(415, 0.5, 0.05, 'square', 0.4);
  }
  whistle() {
    if (!this.ok) return;
    this.tone(1250, 1.2, 0.04, 'sine', 0.6);
    this.tone(1560, 1.2, 0.03, 'sine', 0.6);
  }
  flip() {
    if (!this.ok) return;
    this.chargeStop();
    const ctx = this.A.ctx, t = ctx.currentTime;
    const o = ctx.createOscillator(); o.type = 'sine';
    o.frequency.setValueAtTime(880, t); o.frequency.exponentialRampToValueAtTime(110, t + 2.5);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.08, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 3);
    o.connect(g).connect(this.A.out(this.A.sfx, 0.9));
    o.start(t); o.stop(t + 3.1);
    [76, 83, 88].forEach((n, i) => this.tone(midi(n), 3, 0.04, 'sine', 0.9, i * 0.15));
  }
  // Zimmer 10: Blumen summen einen Ton (Tonart Es-Dur pentatonisch)
  flower(i, soft = 1) {
    if (!this.ok) return;
    const scale = [63, 65, 67, 70, 72, 75];
    const f = midi(scale[i % scale.length]);
    this.tone(f, 1.8, 0.07 * soft, 'sine', 0.7, 0, 0.06);
    this.tone(f * 2, 1.2, 0.02 * soft, 'triangle', 0.7, 0.02, 0.08);
  }
  // Zimmer 11: Schulgong, Kreide
  schoolBell() {
    if (!this.ok) return;
    [[76, 0], [72, 0.5], [74, 1.0], [67, 1.5]].forEach(([n, w]) => this.tone(midi(n), 1.6, 0.06, 'sine', 0.7, w));
  }
  chalk() {
    if (!this.ok) return;
    const ctx = this.A.ctx, t = ctx.currentTime;
    const n = ctx.createBufferSource(); n.buffer = this.A.noiseBuffer(1);
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 3800; bp.Q.value = 2;
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0, t); g.gain.linearRampToValueAtTime(0.05, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.25);
    n.connect(bp).connect(g).connect(this.A.out(this.A.sfx, 0.2));
    n.start(t, Math.random() * 0.5); n.stop(t + 0.3);
  }
  // Uhr schlägt (Akt III): n Schläge
  strike(n = 12, gap = 0.9) {
    if (!this.ok) return;
    for (let i = 0; i < n; i++) [[1, 0.16], [2.4, 0.05], [0.5, 0.08]].forEach(([m, v]) => this.tone(147 * m, 3.5, v, 'sine', 0.9, i * gap, 0.01));
  }
  // Traumwetter: Klavierakkord aus dem Regen
  pianoChord() {
    if (!this.ok) return;
    const chords = [[60, 64, 67, 71], [57, 60, 64, 69], [53, 57, 60, 64], [55, 59, 62, 67]];
    const ch = chords[Math.floor(Math.random() * chords.length)];
    ch.forEach((n, i) => { this.tone(midi(n), 2.6, 0.03, 'triangle', 0.8, i * 0.05); this.tone(midi(n) * 2, 1.4, 0.01, 'sine', 0.8, i * 0.05); });
  }
  // Händler-Schnecke: winzige Glocke
  tinyBell() {
    if (!this.ok) return;
    this.tone(midi(96), 1.4, 0.04, 'sine', 0.8);
    this.tone(midi(103), 1.0, 0.02, 'sine', 0.8, 0.05);
  }
  // Nach oben fallen
  fallUp() {
    if (!this.ok) return;
    const ctx = this.A.ctx, t = ctx.currentTime;
    const o = ctx.createOscillator(); o.type = 'sine';
    o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(700, t + 1.4);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.07, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.6);
    o.connect(g).connect(this.A.out(this.A.sfx, 0.8)); o.start(t); o.stop(t + 1.7);
  }
}
