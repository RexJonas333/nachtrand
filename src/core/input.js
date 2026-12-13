// Eingabe: Tastatur, Maus und Gamepad. Tasten frei belegbar.
// Das Spiel fragt weiter nach den Standardtasten (KeyE, Space …). Diese Schicht übersetzt:
// belegte Taste → Standardtaste, Gamepad-Knopf → Standardtaste, rechter Stick → Mausbewegung.
const PREVENT = new Set(['Tab', 'Space', 'F3', 'F9', 'F10', 'F11', 'ArrowUp', 'ArrowDown']);

// Belegbare Aktionen und ihre Standardtaste
export const ACTIONS = [
  { id: 'forward', label: 'Vorwärts', def: 'KeyW' },
  { id: 'back', label: 'Rückwärts', def: 'KeyS' },
  { id: 'left', label: 'Links', def: 'KeyA' },
  { id: 'right', label: 'Rechts', def: 'KeyD' },
  { id: 'jump', label: 'Springen / Schweben', def: 'Space' },
  { id: 'run', label: 'Rennen', def: 'ShiftLeft' },
  { id: 'use', label: 'Benutzen', def: 'KeyE' },
  { id: 'rewind', label: 'Zurückspulen', def: 'KeyR' },
  { id: 'blink', label: 'Blinzeln', def: 'KeyQ' },
  { id: 'fallUp', label: 'Nach oben fallen', def: 'KeyF' },
  { id: 'notebook', label: 'Notizbuch', def: 'Tab' },
];
const DEF_OF = Object.fromEntries(ACTIONS.map((a) => [a.id, a.def]));

// Gamepad (Standard-Belegung, Xbox-Namen)
const PAD_BUTTONS = {
  0: 'Space',      // A: springen
  1: 'KeyQ',       // B: blinzeln
  2: 'KeyE',       // X: benutzen
  3: 'KeyR',       // Y: zurückspulen
  4: 'KeyF',       // LB: nach oben fallen
  5: 'Tab',        // RB: Notizbuch
  6: 'ShiftLeft',  // LT: rennen
  7: 'ShiftLeft',  // RT: rennen
  8: 'Tab',        // Select: Notizbuch
  9: 'Escape',     // Start: Menü
  10: 'ShiftLeft', // linker Stick drücken: rennen
};
export const PAD_LABELS = { Space: 'A', KeyQ: 'B', KeyE: 'X', KeyR: 'Y', KeyF: 'LB', Tab: 'RB', ShiftLeft: 'LT', Escape: 'Start' };
const DEAD = 0.18;

export function keyName(code) {
  if (!code) return '–';
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Digit')) return code.slice(5);
  return ({ Space: 'Leertaste', ShiftLeft: 'Umschalt', ShiftRight: 'Umschalt rechts', ControlLeft: 'Strg', AltLeft: 'Alt', Tab: 'Tab', CapsLock: 'Feststell', Enter: 'Eingabe', Backquote: '^' })[code] || code;
}

export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    this.pressed = new Set();
    this.mdx = 0; this.mdy = 0;
    this.locked = false;
    this.dragging = false;
    this.enabled = true;
    this.lockFailed = false;
    this.onUnlock = null;
    this.onCanvasClick = null;
    this.onAnyKey = null;           // zum Belegen im Menü
    this.bind = {};                 // Standardtaste -> belegte Taste
    this.rev = {};                  // belegte Taste -> Standardtaste
    this.pad = { active: false, down: new Set(), prev: new Set(), mx: 0, mz: 0, lx: 0, ly: 0 };
    this.padSens = 1; this.invertY = false; this.toggleRun = false; this.runLatched = false;
    this.lastDevice = 'keyboard';

    window.addEventListener('keydown', (e) => {
      if (this.onAnyKey) { e.preventDefault(); const f = this.onAnyKey; this.onAnyKey = null; f(e.code); return; }
      if (PREVENT.has(e.code)) e.preventDefault();
      const code = this.rev[e.code] || e.code;
      if (!e.repeat) {
        this.pressed.add(code);
        if (this.toggleRun && code === 'ShiftLeft') this.runLatched = !this.runLatched;
      }
      this.keys.add(code);
      this.lastDevice = 'keyboard';
    });
    window.addEventListener('keyup', (e) => this.keys.delete(this.rev[e.code] || e.code));
    window.addEventListener('blur', () => this.keys.clear());
    window.addEventListener('mousemove', (e) => {
      if (!this.enabled) return;
      if (this.locked || this.dragging) {
        this.mdx += e.movementX || 0;
        this.mdy += e.movementY || 0;
      }
    });
    canvas.addEventListener('mousedown', (e) => {
      if (!this.enabled) return;
      if (this.onCanvasClick) this.onCanvasClick(e);
      if (!this.locked) {
        this.requestLock();
        this.dragging = true;
      }
    });
    window.addEventListener('mouseup', () => { this.dragging = false; });
    document.addEventListener('pointerlockchange', () => {
      const was = this.locked;
      this.locked = document.pointerLockElement === canvas;
      if (was && !this.locked && this.onUnlock) this.onUnlock();
    });
    document.addEventListener('pointerlockerror', () => { this.lockFailed = true; });
  }

  // Belegung aus den Einstellungen übernehmen: { use: 'KeyF', … }
  setBindings(map = {}) {
    this.bind = {}; this.rev = {};
    for (const a of ACTIONS) {
      const code = map[a.id] || a.def;
      if (code !== a.def) { this.bind[a.def] = code; this.rev[code] = a.def; }
    }
    // Eine weggelegte Standardtaste wirkt nicht mehr (außer sie gehört jetzt einer anderen Aktion)
    for (const a of ACTIONS) if (this.bind[a.def] && this.rev[a.def] === undefined) this.rev[a.def] = '__frei';
    this.keys.clear();
  }
  static defaultOf(id) { return DEF_OF[id]; }

  requestLock() {
    if (this.lockFailed || this.locked) return;
    try {
      const r = this.canvas.requestPointerLock();
      if (r && r.catch) r.catch(() => { this.lockFailed = true; });
    } catch (e) {
      this.lockFailed = true;
    }
  }

  exitLock() {
    if (document.pointerLockElement) document.exitPointerLock();
  }

  // ---------- Gamepad ----------
  poll(dt) {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    const gp = [...pads].find((p) => p && p.connected);
    const P = this.pad;
    P.prev = P.down; P.down = new Set();
    P.mx = 0; P.mz = 0;
    if (!gp) { P.active = false; return; }
    P.active = true;
    gp.buttons.forEach((b, i) => { if ((b.pressed || b.value > 0.5) && PAD_BUTTONS[i]) P.down.add(i); });
    for (const i of P.down) {
      if (!P.prev.has(i)) {
        const code = PAD_BUTTONS[i];
        this.pressed.add(code);
        this.lastDevice = 'pad';
        if (this.toggleRun && code === 'ShiftLeft') this.runLatched = !this.runLatched;
      }
    }
    // Steuerkreuz als Pfeiltasten (Menüs, Gehen)
    const dpad = { 12: 'ArrowUp', 13: 'ArrowDown', 14: 'ArrowLeft', 15: 'ArrowRight' };
    P.dpad = new Set();
    for (const [i, code] of Object.entries(dpad)) if (gp.buttons[i] && gp.buttons[i].pressed) { P.dpad.add(code); if (!(P.prevDpad || new Set()).has(code)) { this.pressed.add(code); this.lastDevice = 'pad'; } }
    P.prevDpad = P.dpad;
    const ax = (v) => (Math.abs(v) < DEAD ? 0 : (v - Math.sign(v) * DEAD) / (1 - DEAD));
    P.mx = ax(gp.axes[0] || 0);
    P.mz = -ax(gp.axes[1] || 0);
    const rx = ax(gp.axes[2] || 0), ry = ax(gp.axes[3] || 0);
    if (P.mx || P.mz || rx || ry) this.lastDevice = 'pad';
    // Rechter Stick wie die Maus: kurvig, damit feines Zielen geht
    const curve = (v) => Math.sign(v) * v * v;
    this.mdx += curve(rx) * 900 * this.padSens * dt;
    this.mdy += curve(ry) * 650 * this.padSens * dt * (this.invertY ? -1 : 1);
  }
  gamepadDown(what) {
    const code = what === 'use' ? 'KeyE' : what;
    for (const i of this.pad.down) if (PAD_BUTTONS[i] === code) return true;
    return false;
  }

  down(code) {
    if (!this.enabled) return false;
    if (this.toggleRun && code === 'ShiftLeft') return this.runLatched;
    if (this.keys.has(code)) return true;
    if (this.pad.dpad && this.pad.dpad.has(code)) return true;
    for (const i of this.pad.down) if (PAD_BUTTONS[i] === code) return true;
    return false;
  }
  hit(code) { return this.pressed.has(code); }
  // Analoge Bewegung vom linken Stick (zusätzlich zu den Tasten)
  axis() { return { x: this.pad.mx, z: this.pad.mz }; }
  endFrame() { this.pressed.clear(); this.mdx = 0; this.mdy = 0; }
}
