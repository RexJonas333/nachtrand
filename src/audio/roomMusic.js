// Generative Musik je Ort. Jeder Ort hat eigene Tonart und Klangfarbe.
import { midi } from './engine.js';

// Klavierton aus mehreren Teiltönen
function pianoNote(A, dest, note, when, vel = 0.5, dur = 3.5) {
  const ctx = A.ctx, f = midi(note);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, when);
  g.gain.linearRampToValueAtTime(vel * 0.22, when + 0.008);
  g.gain.exponentialRampToValueAtTime(vel * 0.07, when + 0.6);
  g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 1800 + vel * 1400;
  g.connect(lp).connect(dest);
  [[1, 1], [2, 0.35], [3, 0.12], [4.01, 0.05]].forEach(([m, a]) => {
    const o = ctx.createOscillator();
    o.type = m === 1 ? 'triangle' : 'sine';
    o.frequency.value = f * m;
    o.detune.value = (Math.random() - 0.5) * 6;
    const og = ctx.createGain();
    og.gain.value = a;
    o.connect(og).connect(g);
    o.start(when);
    o.stop(when + dur + 0.1);
  });
}

// Lobby: ein Klavier, das sich selbst spielt (D-Dur pentatonisch, verträumt)
function lobbyPiano(A, dest) {
  const scale = [62, 64, 66, 69, 71, 74, 76, 78, 81];
  const chords = [[50, 57, 62, 66], [47, 54, 59, 62], [43, 50, 55, 59], [45, 52, 57, 61]];
  let alive = true, idx = 0, timer = null;
  const loop = () => {
    if (!alive) return;
    const t = A.ctx.currentTime + 0.05;
    if (idx % 6 === 0) {
      const ch = chords[(idx / 6) % chords.length | 0];
      ch.forEach((n, i) => pianoNote(A, dest, n, t + i * 0.09, 0.35, 6));
    }
    const n = scale[Math.floor(Math.random() * scale.length)];
    pianoNote(A, dest, n, t + 0.3, 0.25 + Math.random() * 0.3, 4.5);
    if (Math.random() < 0.3) pianoNote(A, dest, n + (Math.random() < 0.5 ? 5 : 7), t + 0.75, 0.2, 4);
    idx++;
    timer = setTimeout(loop, 1300 + Math.random() * 2200);
  };
  loop();
  return { stop() { alive = false; clearTimeout(timer); } };
}

// Zimmer 1: weite Fläche in E-Lydisch, Wind und gläserne Glocken
function room1Pad(A, dest) {
  const ctx = A.ctx;
  const chords = [[40, 47, 56, 63, 70], [42, 49, 58, 66, 70], [37, 44, 52, 61, 68], [40, 46, 52, 59, 63]];
  const bus = ctx.createGain();
  bus.gain.value = 0;
  bus.gain.linearRampToValueAtTime(1, ctx.currentTime + 4);
  bus.connect(dest);
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass'; lp.frequency.value = 700; lp.Q.value = 0.7;
  lp.connect(bus);
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.05;
  const lfoG = ctx.createGain(); lfoG.gain.value = 260;
  lfo.connect(lfoG).connect(lp.frequency);
  lfo.start();
  const voices = [];
  for (let i = 0; i < 5; i++) {
    const g = ctx.createGain(); g.gain.value = 0.035;
    g.connect(lp);
    const oscs = [-7, 7].map((dt) => {
      const o = ctx.createOscillator();
      o.type = 'sawtooth'; o.detune.value = dt;
      o.connect(g); o.start();
      return o;
    });
    voices.push(oscs);
  }
  let ci = 0;
  const setChord = () => {
    const ch = chords[ci++ % chords.length];
    const t = ctx.currentTime;
    voices.forEach((oscs, i) => oscs.forEach((o) => o.frequency.setTargetAtTime(midi(ch[i]), t, 2.5)));
  };
  setChord();
  const chordTimer = setInterval(setChord, 14000);
  // Wind
  const noise = ctx.createBufferSource();
  noise.buffer = A.noiseBuffer(4); noise.loop = true;
  const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 500; bp.Q.value = 0.8;
  const ng = ctx.createGain(); ng.gain.value = 0.05;
  const wl = ctx.createOscillator(); wl.frequency.value = 0.07;
  const wlg = ctx.createGain(); wlg.gain.value = 300;
  wl.connect(wlg).connect(bp.frequency); wl.start();
  noise.connect(bp).connect(ng).connect(bus);
  noise.start();
  // Glocken
  let alive = true, bt = null;
  const bell = () => {
    if (!alive) return;
    const notes = [76, 80, 83, 87, 88, 92];
    const n = notes[Math.floor(Math.random() * notes.length)];
    const t = ctx.currentTime + 0.05;
    const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = midi(n);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.05, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 5);
    o.connect(g).connect(dest);
    o.start(t); o.stop(t + 5.2);
    bt = setTimeout(bell, 3500 + Math.random() * 7000);
  };
  bt = setTimeout(bell, 2500);
  return {
    stop() {
      alive = false; clearTimeout(bt); clearInterval(chordTimer);
      const t = ctx.currentTime;
      bus.gain.cancelScheduledValues(t);
      bus.gain.setValueAtTime(bus.gain.value, t);
      bus.gain.linearRampToValueAtTime(0, t + 2);
      setTimeout(() => {
        voices.flat().forEach((o) => o.stop());
        noise.stop(); lfo.stop(); wl.stop();
        bus.disconnect();
      }, 2300);
    },
  };
}

// Stille mit leisem Raumton (Titelbildschirm)
function hush(A, dest) {
  const ctx = A.ctx;
  const n = ctx.createBufferSource();
  n.buffer = A.noiseBuffer(4); n.loop = true;
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 220;
  const g = ctx.createGain(); g.gain.value = 0.02;
  n.connect(lp).connect(g).connect(dest); n.start();
  return { stop() { g.gain.setTargetAtTime(0, ctx.currentTime, 0.5); setTimeout(() => n.stop(), 2000); } };
}

const TRACKS = { lobby: lobbyPiano, room1: room1Pad, hush };

export class MusicDirector {
  constructor(audio) {
    this.A = audio;
    this.current = null;
    this.name = null;
  }
  play(name) {
    if (!this.A.ready || name === this.name) return;
    if (this.current) this.current.stop();
    this.name = name;
    const make = TRACKS[name];
    this.current = make ? make(this.A, this.A.out(this.A.music, 0.5)) : null;
  }
  stop() {
    if (this.current) this.current.stop();
    this.current = null; this.name = null;
  }
}
