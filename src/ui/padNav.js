// Menüs mit dem Gamepad (oder den Pfeiltasten) bedienen:
// Steuerkreuz hoch/runter wählt, links/rechts verstellt Regler und Auswahlfelder, A (oder E) bestätigt.
const ROOTS = ['#menu', '#select', '#title', '#notebook', '#hotel'];

export class PadNav {
  constructor(game) { this.game = game; this.idx = 0; this.root = null; }

  visibleRoot() {
    for (const sel of ROOTS) {
      const el = document.querySelector(sel);
      if (el && !el.classList.contains('hidden') && el.getClientRects().length && el.querySelector('button, input, select, summary')) return el;
    }
    return null;
  }

  update() {
    const inp = this.game.input;
    const root = this.visibleRoot();
    if (root !== this.root) { this.root = root; this.idx = 0; this.mark(null); }
    if (!root || inp.lastDevice !== 'pad') { if (!root) this.mark(null); return; }
    const items = [...root.querySelectorAll('button, input, select, summary')].filter((e) => e.getClientRects().length && !e.disabled);
    if (!items.length) return;
    // Erste Auswahl: der Hauptknopf
    if (!this.cur || !items.includes(this.cur)) this.idx = Math.max(0, items.findIndex((e) => e.classList.contains('primary')));
    if (inp.hit('ArrowDown')) this.idx = (this.idx + 1) % items.length;
    if (inp.hit('ArrowUp')) this.idx = (this.idx - 1 + items.length) % items.length;
    const el = items[this.idx];
    this.mark(el);
    const dir = (inp.hit('ArrowRight') ? 1 : 0) - (inp.hit('ArrowLeft') ? 1 : 0);
    if (dir && el.tagName === 'INPUT' && el.type === 'range') {
      const step = Number(el.step) || 0.05;
      el.value = String(Math.min(Number(el.max), Math.max(Number(el.min), Number(el.value) + dir * step * 2)));
      el.dispatchEvent(new Event('input'));
    }
    if (dir && el.tagName === 'SELECT') {
      el.selectedIndex = Math.min(el.options.length - 1, Math.max(0, el.selectedIndex + dir));
      el.dispatchEvent(new Event('change'));
    }
    if (inp.hit('Space') || inp.hit('KeyE')) {
      if (el.tagName === 'INPUT' && el.type === 'checkbox') { el.checked = !el.checked; el.dispatchEvent(new Event('change')); }
      else if (el.tagName === 'BUTTON' || el.tagName === 'SUMMARY') el.click();
      inp.pressed.delete('Space'); inp.pressed.delete('KeyE');
    }
  }

  mark(el) {
    if (this.cur && this.cur !== el) this.cur.classList.remove('padfocus');
    this.cur = el;
    if (el) { el.classList.add('padfocus'); el.scrollIntoView({ block: 'nearest' }); }
  }
}
