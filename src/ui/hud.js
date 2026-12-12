// Anzeige im Spiel: Fadenkreuz, Interaktions-Hinweis, Meldungen, getragene Ziffer, Schlafsand.
export class Hud {
  constructor() {
    this.root = document.getElementById('hud');
    this.prompt = document.getElementById('prompt');
    this.cross = document.getElementById('crosshair');
    this.toastEl = document.getElementById('toast');
    this.carry = document.getElementById('carry');
    this.sand = document.getElementById('sand');
    this.fps = document.getElementById('fps');
    this.compass = document.getElementById('compass');
    this.needle = this.compass ? this.compass.querySelector('i') : null;
    this.queue = [];
    this.toastTimer = 0;
    this._prompt = null;
    this._sand = -1;
  }
  show(v) { this.root.classList.toggle('hidden', !v); }
  setPrompt(text) {
    if (text === this._prompt) return;
    this._prompt = text;
    this.prompt.textContent = text || '';
    this.prompt.classList.toggle('on', !!text);
    this.cross.classList.toggle('active', !!text);
  }
  // Untertitel für Geräusche (unten links)
  caption(text, dur = 2.8) {
    if (!this.cap) { this.cap = document.createElement('div'); this.cap.id = 'captions'; document.body.appendChild(this.cap); this.caps = []; }
    const now = performance.now();
    this.caps = this.caps.filter((c) => c.until > now && c.text !== text);
    this.caps.push({ text, until: now + dur * 1000 });
    if (this.caps.length > 3) this.caps.shift();
    this.drawCaptions();
    clearTimeout(this.capT);
    this.capT = setTimeout(() => { this.caps = this.caps.filter((c) => c.until > performance.now()); this.drawCaptions(); }, dur * 1000 + 50);
  }
  drawCaptions() {
    const esc = (t) => t.replace(/[&<>]/g, (x) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[x]));
    this.cap.innerHTML = this.caps.map((c) => `<p>${esc(c.text)}</p>`).join('');
  }
  toast(text, dur = 3.6) {
    if (!text) return;
    if (this.queue.some((q) => q.text === text)) return;
    this.queue.push({ text, dur, at: performance.now() });
    if (this.queue.length > 3) this.queue.shift();
  }
  setCarry(d) {
    this.carry.textContent = d ? String(d) : '';
    this.carry.classList.toggle('on', !!d);
  }
  setSand(n, pulse = false) {
    if (n !== this._sand) {
      this._sand = n;
      this.sand.innerHTML = n > 0 ? `<span class="dot"></span>${n}` : '';
    }
    if (pulse) {
      this.sand.classList.remove('pulse');
      void this.sand.offsetWidth;
      this.sand.classList.add('pulse');
    }
  }
  // Winkel in Bogenmaß relativ zur Blickrichtung, oder null zum Ausblenden
  setCompass(a) {
    if (!this.compass) return;
    this.compass.classList.toggle('on', a !== null);
    if (a !== null) this.needle.style.transform = `rotate(${a}rad)`;
  }
  setFps(text) {
    this.fps.classList.toggle('hidden', !text);
    if (text) this.fps.textContent = text;
  }
  update(dt) {
    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0.6) this.toastEl.classList.remove('on');
      if (this.toastTimer <= 0) this.toastTimer = 0;
      return;
    }
    let next = this.queue.shift();
    // Veraltete Meldungen verwerfen, damit nichts zur falschen Zeit erscheint
    while (next && performance.now() - next.at > 7000 && this.queue.length) next = this.queue.shift();
    if (next) {
      this.toastEl.textContent = next.text;
      this.toastEl.classList.add('on');
      this.toastTimer = next.dur + 0.6;
    }
  }
}
