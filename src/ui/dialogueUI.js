// Dialogfenster mit Schreibmaschinen-Effekt. E, Leertaste oder Klick: weiter.
export class DialogueUI {
  constructor(onType) {
    this.el = document.getElementById('dialogue');
    this.speaker = this.el.querySelector('.speaker');
    this.text = this.el.querySelector('.text');
    this.active = false;
    this.lines = [];
    this.i = 0;
    this.shown = 0;
    this.onDone = null;
    this.onType = onType;
    this.el.addEventListener('mousedown', (e) => { e.stopPropagation(); this.advance(); });
  }
  open(lines, speaker = '', onDone = null) {
    if (!lines || !lines.length) { if (onDone) onDone(); return; }
    this.lines = lines;
    this.i = 0;
    this.shown = 0;
    this.onDone = onDone;
    this.active = true;
    this.speaker.textContent = speaker || '';
    this.speaker.classList.toggle('hidden', !speaker);
    this.el.classList.remove('hidden');
    this.render();
  }
  get current() { return this.lines[this.i] || ''; }
  advance() {
    if (!this.active) return;
    if (this.shown < this.current.length) { this.shown = this.current.length; this.render(); return; }
    this.i++;
    this.shown = 0;
    if (this.i >= this.lines.length) { this.close(); return; }
    this.render();
  }
  close() {
    this.active = false;
    this.el.classList.add('hidden');
    const cb = this.onDone;
    this.onDone = null;
    if (cb) cb();
  }
  update(dt) {
    if (!this.active) return;
    const len = this.current.length;
    if (this.shown < len) {
      const before = Math.floor(this.shown);
      this.shown = Math.min(len, this.shown + dt * 42);
      if (Math.floor(this.shown) !== before && this.onType && Math.floor(this.shown) % 3 === 0) this.onType();
      this.render();
    }
  }
  render() {
    const full = this.current;
    const n = Math.floor(this.shown);
    this.text.innerHTML = '';
    const a = document.createElement('span');
    a.textContent = full.slice(0, n);
    const b = document.createElement('span');
    b.className = 'ghost';
    b.textContent = full.slice(n);
    this.text.append(a, b);
    this.el.classList.toggle('done', n >= full.length);
  }
}
