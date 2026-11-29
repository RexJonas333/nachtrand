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
function lobbyPiano(A, dest, rich = false) {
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
    if (rich) {
      // Ausbau „Klavier“: Bass, Gegenstimme, gelegentliche Läufe
      if (idx % 3 === 0) pianoNote(A, dest, 38 + [0, -3, -7, -5][(idx / 6) % 4 | 0], t, 0.4, 5);
      if (Math.random() < 0.45) pianoNote(A, dest, scale[Math.floor(Math.random() * 4)] + 12, t + 1.05, 0.16, 3.5);
      if (Math.random() < 0.12) [0, 2, 4, 5, 7].forEach((k, j) => pianoNote(A, dest, scale[k] + 12, t + 1.4 + j * 0.11, 0.14, 2.5));
    }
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

// Gemeinsamer Flächenklang für Außenzimmer
function padTrack(A, dest, cfg) {
  const ctx = A.ctx;
  const bus = ctx.createGain();
  bus.gain.value = 0;
  bus.gain.linearRampToValueAtTime(1, ctx.currentTime + 4);
  bus.connect(dest);
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass'; lp.frequency.value = cfg.cutoff; lp.Q.value = 0.6;
  lp.connect(bus);
  const voices = [];
  for (let i = 0; i < cfg.chords[0].length; i++) {
    const g = ctx.createGain(); g.gain.value = cfg.voiceGain;
    g.connect(lp);
    voices.push([-6, 6].map((dt) => {
      const o = ctx.createOscillator();
      o.type = cfg.wave; o.detune.value = dt;
      o.connect(g); o.start();
      return o;
    }));
  }
  let ci = 0;
  const setChord = () => {
    const ch = cfg.chords[ci++ % cfg.chords.length];
    voices.forEach((oscs, i) => oscs.forEach((o) => o.frequency.setTargetAtTime(midi(ch[i]), ctx.currentTime, 2.2)));
  };
  setChord();
  const chordTimer = setInterval(setChord, cfg.chordMs);
  let alive = true, pt = null;
  const pluck = () => {
    if (!alive) return;
    const n = cfg.notes[Math.floor(Math.random() * cfg.notes.length)];
    const t = ctx.currentTime + 0.05;
    const o = ctx.createOscillator(); o.type = cfg.pluckWave; o.frequency.value = midi(n);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(cfg.pluckGain, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + cfg.pluckDecay);
    o.connect(g).connect(dest);
    o.start(t); o.stop(t + cfg.pluckDecay + 0.1);
    if (cfg.pluckEcho && Math.random() < 0.5) {
      const o2 = ctx.createOscillator(); o2.type = 'sine'; o2.frequency.value = midi(n + 12);
      const g2 = ctx.createGain();
      g2.gain.setValueAtTime(0, t + 0.18); g2.gain.linearRampToValueAtTime(cfg.pluckGain * 0.4, t + 0.19);
      g2.gain.exponentialRampToValueAtTime(0.0001, t + 1.2);
      o2.connect(g2).connect(dest); o2.start(t + 0.18); o2.stop(t + 1.3);
    }
    pt = setTimeout(pluck, cfg.pluckMin + Math.random() * cfg.pluckRange);
  };
  pt = setTimeout(pluck, 1500);
  return {
    stop() {
      alive = false; clearTimeout(pt); clearInterval(chordTimer);
      const t = ctx.currentTime;
      bus.gain.cancelScheduledValues(t);
      bus.gain.setValueAtTime(bus.gain.value, t);
      bus.gain.linearRampToValueAtTime(0, t + 2);
      setTimeout(() => { voices.flat().forEach((o) => o.stop()); bus.disconnect(); }, 2300);
    },
  };
}

// Zimmer 2: gläsern, still, H-Lydisch, Tropfen
const room2 = (A, dest) => padTrack(A, dest, {
  chords: [[47, 54, 61, 65, 70], [45, 52, 61, 64, 71], [49, 56, 63, 68, 73], [44, 51, 59, 63, 70]],
  wave: 'triangle', voiceGain: 0.04, cutoff: 1100, chordMs: 16000,
  notes: [83, 85, 87, 89, 90, 94, 95], pluckWave: 'sine', pluckGain: 0.045, pluckDecay: 2.8, pluckEcho: true,
  pluckMin: 1800, pluckRange: 4200,
});
// Zimmer 3: warm, golden, F-Dur, gezupfte Arpeggien
const room3 = (A, dest) => padTrack(A, dest, {
  chords: [[41, 53, 57, 60, 64], [38, 50, 57, 62, 65], [46, 53, 58, 62, 69], [36, 48, 55, 60, 64]],
  wave: 'sawtooth', voiceGain: 0.022, cutoff: 750, chordMs: 12000,
  notes: [65, 67, 69, 72, 74, 77, 79, 81], pluckWave: 'triangle', pluckGain: 0.05, pluckDecay: 1.4, pluckEcho: false,
  pluckMin: 380, pluckRange: 900,
});

// Zimmer 4: Spieldosen-Walzer in Es, gedämpftes Meeresrauschen
function room4(A, dest) {
  const ctx = A.ctx;
  const notes = [[75, 79, 82], [74, 77, 82], [72, 75, 79], [70, 74, 77], [72, 75, 80], [70, 74, 79], [75, 79, 82, 87], [70, 77, 82]];
  const bass = [51, 46, 48, 43, 44, 46, 51, 46];
  let alive = true, bar = 0, timer = null;
  const beat = 0.52;
  const box = (n, when, v) => {
    const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = midi(n);
    const o2 = ctx.createOscillator(); o2.type = 'sine'; o2.frequency.value = midi(n) * 4.02;
    const g = ctx.createGain(); g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(v, when + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, when + 1.6);
    const g2 = ctx.createGain(); g2.gain.value = 0.15;
    o.connect(g); o2.connect(g2).connect(g); g.connect(dest);
    o.start(when); o2.start(when); o.stop(when + 1.7); o2.stop(when + 1.7);
  };
  const loop = () => {
    if (!alive) return;
    const t = ctx.currentTime + 0.05;
    const ch = notes[bar % notes.length];
    box(bass[bar % bass.length], t, 0.05);
    box(ch[0], t + beat, 0.035); box(ch[1], t + beat, 0.03);
    box(ch[1], t + beat * 2, 0.035); box(ch[2], t + beat * 2, 0.03);
    if (Math.random() < 0.5) box(ch[ch.length - 1] + 12, t + beat * 2.5, 0.02);
    bar++;
    // die Spieluhr verliert manchmal den Faden
    timer = setTimeout(loop, beat * 3000 + (Math.random() < 0.15 ? 1500 : 0));
  };
  loop();
  const n = ctx.createBufferSource(); n.buffer = A.noiseBuffer(4); n.loop = true;
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 400;
  const ng = ctx.createGain(); ng.gain.value = 0.03;
  const lfo = ctx.createOscillator(); lfo.frequency.value = 0.11;
  const lg = ctx.createGain(); lg.gain.value = 0.025;
  lfo.connect(lg).connect(ng.gain); lfo.start();
  n.connect(lp).connect(ng).connect(dest); n.start();
  return { stop() { alive = false; clearTimeout(timer); ng.gain.setTargetAtTime(0, ctx.currentTime, 0.5); setTimeout(() => { n.stop(); lfo.stop(); }, 2000); } };
}

// Zimmer 5: Fläche, die atmet (as-Moll), Celesta-Tupfer
const room5 = (A, dest) => {
  const tr = padTrack(A, dest, {
    chords: [[44, 51, 56, 59, 63], [40, 47, 56, 59, 64], [42, 49, 54, 58, 61], [39, 46, 51, 58, 63]],
    wave: 'triangle', voiceGain: 0.035, cutoff: 900, chordMs: 15000,
    notes: [80, 83, 85, 87, 90, 92], pluckWave: 'sine', pluckGain: 0.04, pluckDecay: 2.2, pluckEcho: true,
    pluckMin: 1400, pluckRange: 3000,
  });
  return tr;
};

// Zimmer 6: Uhrwerk. Ticken und Fläche laufen nur, wenn die Zeit läuft (setFlow).
function room6(A, dest) {
  const ctx = A.ctx;
  const bus = ctx.createGain(); bus.gain.value = 1; bus.connect(dest);
  const pad = padTrack(A, bus, {
    chords: [[38, 45, 50, 53, 57], [36, 43, 50, 55, 58], [41, 48, 53, 57, 60], [43, 50, 55, 58, 62]],
    wave: 'triangle', voiceGain: 0.03, cutoff: 800, chordMs: 13000,
    notes: [74, 77, 81, 84], pluckWave: 'sine', pluckGain: 0.025, pluckDecay: 1.6, pluckEcho: false, pluckMin: 2500, pluckRange: 3000,
  });
  let flow = 1, alive = true, timer = null, k = 0;
  const tick = () => {
    if (!alive) return;
    if (flow > 0.3) {
      const t = ctx.currentTime + 0.02;
      const o = ctx.createOscillator(); o.type = 'square'; o.frequency.value = k++ % 2 ? 1900 : 1400;
      const g = ctx.createGain(); g.gain.setValueAtTime(0.02 * flow, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
      o.connect(g).connect(bus); o.start(t); o.stop(t + 0.06);
    }
    timer = setTimeout(tick, 500);
  };
  tick();
  return {
    setFlow(f) { flow = f; bus.gain.setTargetAtTime(0.15 + 0.85 * f, ctx.currentTime, 0.2); },
    stop() { alive = false; clearTimeout(timer); pad.stop(); setTimeout(() => bus.disconnect(), 2500); },
  };
}

// Zimmer 7: weite Quinten, warm; der Wal singt dazwischen
const room7 = (A, dest) => padTrack(A, dest, {
  chords: [[45, 52, 57, 64, 69], [43, 50, 55, 62, 67], [41, 48, 53, 60, 65], [40, 47, 52, 59, 64]],
  wave: 'sawtooth', voiceGain: 0.02, cutoff: 650, chordMs: 15000,
  notes: [69, 72, 74, 76, 79], pluckWave: 'triangle', pluckGain: 0.035, pluckDecay: 2.5, pluckEcho: true, pluckMin: 2000, pluckRange: 3500,
});

// Zimmer 8: dieselbe Figur, immer wieder (Gewohnheit), dazu Motorbrummen
function room8(A, dest) {
  const ctx = A.ctx;
  const seq = [57, 60, 64, 67, 64, 60, 57, 55];
  let alive = true, i = 0, timer = null;
  const step = () => {
    if (!alive) return;
    const t = ctx.currentTime + 0.02;
    const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = midi(seq[i++ % seq.length]);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.04, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
    o.connect(g).connect(dest); o.start(t); o.stop(t + 0.55);
    timer = setTimeout(step, 330);
  };
  step();
  const hum = ctx.createOscillator(); hum.type = 'sawtooth'; hum.frequency.value = 46;
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 160;
  const hg = ctx.createGain(); hg.gain.value = 0.05;
  hum.connect(lp).connect(hg).connect(dest); hum.start();
  return { stop() { alive = false; clearTimeout(timer); hg.gain.setTargetAtTime(0, ctx.currentTime, 0.4); setTimeout(() => hum.stop(), 1500); } };
}

// Zimmer 9: leiser Chor, Seitenrascheln
const room9 = (A, dest) => padTrack(A, dest, {
  chords: [[50, 57, 62, 65, 69], [48, 55, 60, 64, 67], [46, 53, 58, 62, 65], [45, 52, 57, 61, 64]],
  wave: 'sine', voiceGain: 0.05, cutoff: 1400, chordMs: 17000,
  notes: [86, 89, 91, 93], pluckWave: 'sine', pluckGain: 0.02, pluckDecay: 3, pluckEcho: true, pluckMin: 3000, pluckRange: 5000,
});

// Zimmer 10: Es-Dur, schwebend, Blumen summen mit
const room10 = (A, dest) => padTrack(A, dest, {
  chords: [[51, 58, 63, 67, 70], [48, 55, 60, 63, 67], [44, 51, 56, 60, 63], [46, 53, 58, 62, 65]],
  wave: 'sine', voiceGain: 0.05, cutoff: 1200, chordMs: 14000,
  notes: [75, 77, 79, 82, 84], pluckWave: 'sine', pluckGain: 0.025, pluckDecay: 2.6, pluckEcho: true, pluckMin: 2500, pluckRange: 4000,
});

// Zimmer 11: Neonsummen, eine Uhr tickt zu schnell
function room11(A, dest) {
  const ctx = A.ctx;
  const hum = ctx.createOscillator(); hum.type = 'sawtooth'; hum.frequency.value = 100;
  const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 400; bp.Q.value = 6;
  const hg = ctx.createGain(); hg.gain.value = 0.018;
  hum.connect(bp).connect(hg).connect(dest); hum.start();
  const pad = padTrack(A, dest, {
    chords: [[45, 52, 55, 60], [44, 51, 55, 59], [43, 50, 53, 58], [44, 51, 55, 59]],
    wave: 'triangle', voiceGain: 0.025, cutoff: 700, chordMs: 9000,
    notes: [81], pluckWave: 'square', pluckGain: 0.006, pluckDecay: 0.05, pluckEcho: false, pluckMin: 430, pluckRange: 0,
  });
  return { stop() { pad.stop(); hg.gain.setTargetAtTime(0, ctx.currentTime, 0.4); setTimeout(() => hum.stop(), 1500); } };
}

// Zimmer 12: alle Tonarten nacheinander, weit und hell
const room12 = (A, dest) => padTrack(A, dest, {
  chords: [[50, 57, 62, 66, 69], [51, 58, 63, 67, 70], [47, 54, 59, 63, 66], [45, 52, 57, 61, 64], [43, 50, 55, 59, 62]],
  wave: 'triangle', voiceGain: 0.035, cutoff: 1500, chordMs: 11000,
  notes: [74, 78, 81, 83, 86], pluckWave: 'sine', pluckGain: 0.03, pluckDecay: 2.2, pluckEcho: true, pluckMin: 1800, pluckRange: 3000,
});

// Zimmer 13: keine Musik. Nur Raumton und ein Lüfter.
function room13(A, dest) {
  const ctx = A.ctx;
  const n = ctx.createBufferSource(); n.buffer = A.noiseBuffer(4); n.loop = true;
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 300;
  const g = ctx.createGain(); g.gain.value = 0.035;
  n.connect(lp).connect(g).connect(dest); n.start();
  const n2 = ctx.createBufferSource(); n2.buffer = A.noiseBuffer(4); n2.loop = true;
  const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 900; bp.Q.value = 1.2;
  const g2 = ctx.createGain(); g2.gain.value = 0.012;
  n2.connect(bp).connect(g2).connect(dest); n2.start();
  const fan = ctx.createOscillator(); fan.type = 'sine'; fan.frequency.value = 118;
  const fg = ctx.createGain(); fg.gain.value = 0.008;
  fan.connect(fg).connect(dest); fan.start();
  return { stop() { const t = ctx.currentTime; [g, g2, fg].forEach((x) => x.gain.setTargetAtTime(0, t, 0.3)); setTimeout(() => { n.stop(); n2.stop(); fan.stop(); }, 1500); } };
}

// Sonnenaufgang: D-Dur, weit, langsam
const sunrise = (A, dest) => padTrack(A, dest, {
  chords: [[50, 57, 62, 66, 69], [47, 54, 59, 62, 66], [43, 50, 55, 59, 62], [45, 52, 57, 61, 64]],
  wave: 'triangle', voiceGain: 0.035, cutoff: 1600, chordMs: 12000,
  notes: [74, 76, 78, 81, 83, 86], pluckWave: 'sine', pluckGain: 0.035, pluckDecay: 3, pluckEcho: true, pluckMin: 1500, pluckRange: 2500,
});

const TRACKS = { room13, sunrise, room10, room11, room12, room6, room7, room8, room9, room4, room5, lobby: lobbyPiano, lobbyRich: (A, d) => lobbyPiano(A, d, true), room1: room1Pad, room2, room3, hush };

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
