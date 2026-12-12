import { VERSION } from '../config.js';
// Titelbildschirm, Figurenwahl, Intro und Pausenmenü.
import { buildSettings } from './settings.js';
import { HELD_ITEMS } from '../world/heldItem.js';

const $ = (id) => document.getElementById(id);

export class Menus {
  constructor(game) {
    this.game = game;
    this.title = $('title');
    this.select = $('select');
    this.intro = $('intro');
    this.pause = $('menu');
    this.pauseOpen = false;
    for (const el of [this.title, this.select, this.intro, this.pause]) {
      el.addEventListener('mousedown', (e) => e.stopPropagation());
    }
  }

  showTitle(hasSave, onContinue, onNew) {
    this.title.innerHTML = `
      <div class="title-inner">
        <h1>NACHTRAND</h1>
        <p class="tag">${this.game.save && this.game.save.flags && this.game.save.flags.awake ? 'Ein Hotel am Rand des Morgens' : 'Ein Hotel am Rand der Nacht'}</p>
        <div class="buttons">
          ${hasSave ? `<button data-a="continue" class="primary">${this.game.save && this.game.save.flags && this.game.save.flags.awake ? 'Noch einmal einschlafen' : 'Weiter träumen'}</button>` : ''}
          <button data-a="new" class="${hasSave ? '' : 'primary'}">${hasSave ? 'Neu einchecken' : 'Einchecken'}</button>
          ${window.nachtrandNative ? '<button data-a="quit">Beenden</button>' : ''}
        </div>
        <p class="confirm hidden">Der alte Traum wird vergessen. Sicher?
          <button data-a="yes">Ja, neu</button><button data-a="no">Nein</button></p>
        <p class="keys">WASD laufen · Maus umsehen · Leertaste springen · Umschalt rennen<br>E benutzen · Tab Notizbuch · Esc Menü</p>
        <p class="keys">Enthält Grusel-Momente und Lichteffekte. Beides lässt sich in den Einstellungen abschwächen.</p>
        <p class="ver">Version ${VERSION}</p>
      </div>`;
    this.title.classList.remove('hidden');
    // Einer geteilten Nacht beitreten
    const keysP = this.title.querySelector('.keys');
    const holder = document.createElement('div');
    keysP.parentNode.insertBefore(holder, keysP);
    this.game.netUI.titleJoin(holder, (code) => { this.game.audio.init(); this.game.applySettings(); this.game.net.join(code); });
    const confirm = this.title.querySelector('.confirm');
    this.title.querySelectorAll('button[data-a]').forEach((b) => b.addEventListener('click', () => {
      this.game.sfx.ui();
      const a = b.dataset.a;
      if (a === 'continue') { this.hideTitle(); onContinue(); }
      if (a === 'quit') { window.nachtrandNative.quit(); return; }
      if (a === 'new') { if (hasSave) confirm.classList.remove('hidden'); else { this.hideTitle(); onNew(); } }
      if (a === 'yes') { this.hideTitle(); onNew(); }
      if (a === 'no') confirm.classList.add('hidden');
    }));
  }
  hideTitle() { this.title.classList.add('hidden'); }

  showSelect(onPick) {
    this.select.innerHTML = `
      <div class="select-inner">
        <h2>Was hältst du in der Hand?</h2>
        <p class="sub">Du wirst es behalten. Es wird sich an dich erinnern.</p>
        <div class="cards">
          ${HELD_ITEMS.map((it) => `<button class="pick" data-id="${it.id}"><span class="n">${it.name}</span><span class="l">${it.line}</span></button>`).join('')}
        </div>
      </div>`;
    this.select.classList.remove('hidden');
    this.select.querySelectorAll('.pick').forEach((b) => b.addEventListener('click', () => {
      this.game.sfx.ui();
      this.select.classList.add('hidden');
      onPick(b.dataset.id);
    }));
  }

  showIntro(lines, onDone) {
    this.intro.innerHTML = `<div class="intro-inner">${lines.map((l, i) => `<p style="animation-delay:${0.6 + i * 2.4}s">${l}</p>`).join('')}<span class="skip">Klicken zum Überspringen</span></div>`;
    this.intro.classList.remove('hidden');
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      this.intro.classList.add('fade');
      setTimeout(() => { this.intro.classList.add('hidden'); this.intro.classList.remove('fade'); }, 1200);
      onDone();
    };
    const timer = setTimeout(finish, 1200 + lines.length * 2400 + 1200);
    this.intro.addEventListener('click', () => { clearTimeout(timer); finish(); }, { once: true });
  }

  openPause() {
    const g = this.game;
    this.pause.innerHTML = `
      <div class="pause-inner">
        <h2>${(g.save.depth || 0) >= 5 ? ['Pause', 'Pause?', 'Wach?', 'Bleib', 'Nicht jetzt'][Math.floor(Math.random() * 5)] : 'Pause'}</h2>
        <p class="sub">${(g.save.depth || 0) >= 5 ? `Bei dir ist es ${new Date().getHours()}:${String(new Date().getMinutes()).padStart(2, '0')}. Hier steht die Uhr auf ${g.clockText()}.` : `Die Uhr steht auf ${g.clockText()}. Sie stand schon vorher.`}</p>
        <div class="settings"></div>
        <div class="buttons">
          <button data-a="resume" class="primary">Weiter</button>
          <button data-a="notebook">Notizbuch</button>
          <button data-a="title">Zum Titel</button>
        </div>
      </div>`;
    buildSettings(this.pause.querySelector('.settings'), g.save.settings, () => g.applySettings(true), g.input);
    // Tiefe 5+: Das Menü verrutscht
    const inner = this.pause.querySelector('.pause-inner');
    if (inner) inner.style.transform = (g.save.depth || 0) >= 5 ? `rotate(${(Math.random() - 0.5) * 3}deg) translate(${(Math.random() - 0.5) * 30}px, ${(Math.random() - 0.5) * 20}px)` : '';
    // Traumtiefe wählen (nur erreichte Stufen), gilt ab der nächsten Nacht
    if ((g.save.maxDepth || 0) >= 1 && !g.net.isGuest) {
      const lab = document.createElement('label');
      lab.innerHTML = `Traumtiefe <select>${Array.from({ length: (g.save.maxDepth || 0) + 1 }, (_, i) => `<option value="${i}">${i}</option>`).join('')}</select>`;
      const sel = lab.querySelector('select');
      sel.value = String(g.save.depth || 0);
      sel.addEventListener('mousedown', (e) => e.stopPropagation());
      sel.addEventListener('change', () => { g.save.depth = Number(sel.value); g.persist(); g.hud.toast(g.dialogue.get('depth.chosen'), 4); });
      this.pause.querySelector('.settings').appendChild(lab);
    }
    // Geteilte Nacht
    g.netUI.pausePanel(this.pause.querySelector('.pause-inner'), () => { this.closePause(); g.input.requestLock(); });
    this.pause.classList.remove('hidden');
    this.pauseOpen = true;
    this.pause.querySelectorAll('button[data-a]').forEach((b) => b.addEventListener('click', () => {
      g.sfx.ui();
      const a = b.dataset.a;
      if (a === 'resume') { this.closePause(); g.input.requestLock(); }
      if (a === 'notebook') { this.closePause(); g.openNotebook(false); }
      if (a === 'title') { this.closePause(); g.toTitle(); }
    }));
  }
  closePause() {
    this.pause.classList.add('hidden');
    this.pauseOpen = false;
  }
}
