// Debug-Menü (F9). Nur aktiv, wenn DEBUG in config.js true ist.
export class DebugPanel {
  constructor(game) {
    this.game = game;
    this.el = document.getElementById('debug');
    this.open = false;
    this.el.addEventListener('mousedown', (e) => e.stopPropagation());
  }
  toggle() {
    this.open = !this.open;
    if (!this.open) { this.el.classList.add('hidden'); return; }
    const g = this.game;
    const actions = [
      ['Lobby', () => g.debugGoto('lobby')],
      ['Zimmer 1', () => g.debugGoto('room1')],
      ['Zimmer 1: Unterseite', () => g.debugGoto('room1', 'under')],
      ['Zimmer 1: Turmspitze', () => g.debugGoto('room1', 'gallery')],
      ['Zimmer 2', () => g.debugGoto('room2')],
      ['Zimmer 3', () => g.debugGoto('room3')],
      ['Zimmer 4', () => g.debugGoto('room4')],
      ['Zimmer 5', () => g.debugGoto('room5')],
      ['Zimmer 6', () => g.debugGoto('room6')],
      ['Zimmer 7', () => g.debugGoto('room7')],
      ['Zimmer 8', () => g.debugGoto('room8')],
      ['Zimmer 9', () => g.debugGoto('room9')],
      ['Zimmer 10', () => g.debugGoto('room10')],
      ['Zimmer 11', () => g.debugGoto('room11')],
      ['Zimmer 12', () => g.debugGoto('room12')],
      ['Akt III vorbereiten (11 Ziffern + 12 in der Hand)', () => g.debugAct3()],
      ['Zimmer 13', () => { g.save.flags.act3 = true; g.save.flags.door13 = true; g.enterRoom13(); }],
      ['Auschecken: 8 Stunden simulieren (lädt neu)', () => g.debugCheckout()],
      ['Ende A (Noch eine Nacht)', () => g.endingA()],
      ['Neues Spiel+ starten', () => g.newGamePlus()],
      ['Nach oben fallen freischalten', () => { g.save.abilities.fallUp = Date.now(); g.persist(); }],
      ['03:33-Ereignis an/aus', () => { g.save.debug0333 = !g.save.debug0333; g.persist(); if (g.sceneName === 'lobby') g.loadScene('lobby'); g.hud.toast('03:33: ' + (g.save.debug0333 ? 'an' : 'aus')); }],
      ['Traumwetter wechseln', () => { const w = [null, 'pianoRain', 'snowUp', 'lanterns']; g.save.debugWeather = w[(w.indexOf(g.save.debugWeather || null) + 1) % 4]; g.refreshNight(); g.persist(); g.hud.toast('Wetter: ' + (g.save.debugWeather || 'keins')); }],
      ['Händler erzwingen', () => { g.save.debugMerchant = !g.save.debugMerchant; g.refreshNight(); g.persist(); if (g.sceneName === 'lobby') g.loadScene('lobby'); g.hud.toast('Händler: ' + (g.save.debugMerchant ? 'an' : 'aus')); }],
      ['Akt II aktivieren', () => g.debugAct2()],
      ['Blinzeln freischalten', () => { g.save.abilities.blink = Date.now(); g.persist(); }],
      ['Ziffer 1 geben', () => { g.save.carrying = 1; g.hud.setCarry(1); g.persist(); }],
      ['Ziffern 1–11 einsetzen', () => { g.save.clockDigits = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]; g.save.carrying = null; g.hud.setCarry(null); g.refreshNight(); g.persist(); if (g.sceneName === 'lobby') g.loadScene('lobby'); }],
      ['Schweben freischalten', () => { g.save.abilities.float = Date.now(); g.persist(); }],
      ['Nächste Nacht', () => g.debugNextNight()],
      ['+50 Schlafsand', () => { g.save.sand += 50; g.hud.setSand(g.save.sand, true); g.persist(); }],
      ['Klarheit auf 10', () => { g.clarity.value = 10; }],
      ['Alle Fundstücke', () => { for (const it of g.items.list) g.items.collect(g.save, it.id); g.persist(); }],
      ['Spielstand löschen', () => g.debugReset()],
    ];
    this.el.innerHTML = '<h4>Debug (F9)</h4>';
    for (const [label, fn] of actions) {
      const b = document.createElement('button');
      b.textContent = label;
      b.addEventListener('click', () => { fn(); });
      this.el.appendChild(b);
    }
    this.el.classList.remove('hidden');
  }
}
