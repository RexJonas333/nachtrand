// Prozedurale Texturen aus Canvas: Uhr, Ziffern, Schilder.
import { CLOCK_START_MIN } from '../config.js';

const SERIF = '"Palatino Linotype", "Book Antiqua", Palatino, Georgia, "Times New Roman", serif';
export { SERIF };

function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}

// Zifferblatt: nur eingesetzte Ziffern sind sichtbar, die übrigen sind leere Stellen.
export function drawClock(digits, minutes, c = null, extra13 = 0) {
  c = c || canvas(512, 512);
  const g = c.getContext('2d');
  const S = 512, R = 240;
  g.clearRect(0, 0, S, S);
  g.save();
  g.translate(S / 2, S / 2);
  // Zifferblatt
  const face = g.createRadialGradient(0, -40, 20, 0, 0, R);
  face.addColorStop(0, '#f6efdc');
  face.addColorStop(0.8, '#e6d9bb');
  face.addColorStop(1, '#c9b48a');
  g.fillStyle = face;
  g.beginPath(); g.arc(0, 0, R, 0, Math.PI * 2); g.fill();
  // Flecken
  g.globalAlpha = 0.07;
  for (let i = 0; i < 18; i++) {
    g.fillStyle = '#6b4f2a';
    const a = i * 2.39, d = 40 + ((i * 53) % 170);
    g.beginPath(); g.arc(Math.cos(a) * d, Math.sin(a) * d, 6 + (i % 5) * 5, 0, Math.PI * 2); g.fill();
  }
  g.globalAlpha = 1;
  g.strokeStyle = '#7a5a2c'; g.lineWidth = 6;
  g.beginPath(); g.arc(0, 0, R - 8, 0, Math.PI * 2); g.stroke();
  g.lineWidth = 2;
  g.beginPath(); g.arc(0, 0, R - 70, 0, Math.PI * 2); g.stroke();
  // Minutenstriche
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2;
    const l = i % 5 === 0 ? 16 : 7;
    g.lineWidth = i % 5 === 0 ? 3 : 1.5;
    g.beginPath();
    g.moveTo(Math.sin(a) * (R - 22), -Math.cos(a) * (R - 22));
    g.lineTo(Math.sin(a) * (R - 22 - l), -Math.cos(a) * (R - 22 - l));
    g.stroke();
  }
  // Ziffern
  g.textAlign = 'center'; g.textBaseline = 'middle';
  for (let n = 1; n <= 12; n++) {
    const a = (n / 12) * Math.PI * 2;
    const x = Math.sin(a) * (R - 58), y = -Math.cos(a) * (R - 58);
    if (digits.includes(n)) {
      g.fillStyle = '#2e1f12';
      g.font = `bold 52px ${SERIF}`;
      g.fillText(String(n), x, y + 3);
    } else {
      g.fillStyle = 'rgba(70,50,30,0.18)';
      g.beginPath(); g.arc(x, y, 5, 0, Math.PI * 2); g.fill();
    }
  }
  if (extra13 > 0) {
    // eingebrannt: dunkelrot mit glühendem Rand
    g.globalAlpha = extra13;
    g.shadowColor = '#ff6a2a'; g.shadowBlur = 22 * extra13;
    g.fillStyle = '#5a0f14';
    g.font = `bold 58px ${SERIF}`;
    g.fillText('13', 0, R * 0.36);
    g.shadowBlur = 0;
    g.globalAlpha = 1;
  }
  // Zeiger
  const m = minutes % 60, h = (minutes / 60) % 12;
  const hand = (ang, len, w, col) => {
    g.save(); g.rotate(ang);
    g.fillStyle = col;
    g.beginPath();
    g.moveTo(-w, 18); g.lineTo(0, -len); g.lineTo(w, 18); g.closePath();
    g.fill();
    g.restore();
  };
  hand((h / 12) * Math.PI * 2, R * 0.48, 9, '#24170c');
  hand((m / 60) * Math.PI * 2, R * 0.74, 6, '#24170c');
  g.fillStyle = '#b08a3e';
  g.beginPath(); g.arc(0, 0, 13, 0, Math.PI * 2); g.fill();
  g.restore();
  return c;
}

export function defaultClockMinutes(count) { return CLOCK_START_MIN + count * 12; }

// Leuchtende Ziffer als Billboard
export function drawGlyph(text, color = '#fff4d8', glow = '#ffcf8a', size = 256) {
  const c = canvas(size, size);
  const g = c.getContext('2d');
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `bold ${Math.floor(size * 0.62)}px ${SERIF}`;
  g.shadowColor = glow; g.shadowBlur = size * 0.12;
  g.fillStyle = color;
  g.fillText(text, size / 2, size / 2 + size * 0.04);
  g.shadowBlur = size * 0.04;
  g.fillText(text, size / 2, size / 2 + size * 0.04);
  return c;
}

// Weicher runder Lichtfleck (Halo)
export function drawHalo(size = 128, inner = 'rgba(255,240,210,1)') {
  const c = canvas(size, size);
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gr.addColorStop(0, inner);
  gr.addColorStop(0.35, inner.replace(/[\d.]+\)$/, '0.35)'));
  gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, size, size);
  return c;
}

// Schild mit Text (Messing auf dunkel oder frei)
export function drawSign(lines, opts = {}) {
  const w = opts.w || 512, h = opts.h || 128;
  const c = canvas(w, h);
  const g = c.getContext('2d');
  if (opts.bg) {
    g.fillStyle = opts.bg;
    g.fillRect(0, 0, w, h);
    if (opts.border) {
      g.strokeStyle = opts.border; g.lineWidth = 6;
      g.strokeRect(8, 8, w - 16, h - 16);
    }
  }
  g.textAlign = 'center'; g.textBaseline = 'middle';
  const sizes = opts.sizes || [Math.floor(h * 0.42), Math.floor(h * 0.18)];
  const total = lines.reduce((s, _, i) => s + sizes[Math.min(i, sizes.length - 1)] * 1.25, 0);
  let y = h / 2 - total / 2;
  lines.forEach((t, i) => {
    const sz = sizes[Math.min(i, sizes.length - 1)];
    g.font = `${i === 0 ? 'bold ' : ''}${sz}px ${SERIF}`;
    const maxW = w - 36;
    const tw = g.measureText(t).width;
    if (tw > maxW) g.font = `${i === 0 ? 'bold ' : ''}${Math.floor(sz * maxW / tw)}px ${SERIF}`;
    g.fillStyle = opts.color || '#e9c98a';
    if (opts.glow) { g.shadowColor = opts.glow; g.shadowBlur = 14; }
    if (opts.spacing) g.letterSpacing = opts.spacing;
    y += sz * 1.25 / 2;
    g.fillText(t, w / 2, y);
    y += sz * 1.25 / 2;
  });
  return c;
}

// Fenster in die Nacht
export function drawNightWindow(w = 256, h = 512, seed = 1) {
  const c = canvas(w, h);
  const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, h);
  gr.addColorStop(0, '#120a2a');
  gr.addColorStop(0.6, '#3b2459');
  gr.addColorStop(1, '#a35d7c');
  g.fillStyle = gr;
  g.fillRect(0, 0, w, h);
  let s = seed;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 90; i++) {
    g.fillStyle = `rgba(255,245,230,${0.3 + rnd() * 0.7})`;
    g.fillRect(rnd() * w, rnd() * h * 0.65, 1.5, 1.5);
  }
  // Mond mit Loch
  g.fillStyle = '#f3e7cf';
  g.beginPath(); g.arc(w * 0.66, h * 0.22, w * 0.13, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#1b1035';
  g.beginPath(); g.arc(w * 0.68, h * 0.22, w * 0.05, 0, Math.PI * 2); g.fill();
  // Sprossen
  g.fillStyle = '#2a1a12';
  g.fillRect(w / 2 - 5, 0, 10, h);
  g.fillRect(0, h * 0.5 - 5, w, 10);
  return c;
}
