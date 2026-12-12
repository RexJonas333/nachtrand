// Einstellungen in drei Bereichen: Bild und Ton, Steuerung, Barrierefreiheit.
import { ACTIONS, keyName, PAD_LABELS } from '../core/input.js';

export const SETTING_DEFAULTS = {
  sens: 1, fov: 80, music: 0.7, sfx: 0.8, reduceMotion: false, quality: 'mittel', grusel: 'normal', flashProtect: false,
  keys: {}, padSens: 1, invertY: false, toggleRun: false, captions: false, uiScale: 1, contrast: false, fullscreen: false,
};

export function buildSettings(container, settings, onChange, input = null) {
  for (const [k, v] of Object.entries(SETTING_DEFAULTS)) if (settings[k] === undefined) settings[k] = typeof v === 'object' ? { ...v } : v;
  container.innerHTML = `
    <details open><summary>Bild und Ton</summary>
    <label>Sichtfeld <input type="range" data-k="fov" min="70" max="100" step="1"><output></output></label>
    <label>Musik <input type="range" data-k="music" min="0" max="1" step="0.05"><output></output></label>
    <label>Effekte <input type="range" data-k="sfx" min="0" max="1" step="0.05"><output></output></label>
    <label>Grafikqualität
      <select data-k="quality">
        <option value="niedrig">niedrig</option>
        <option value="mittel">mittel</option>
        <option value="hoch">hoch</option>
      </select>
    </label>
    <label class="row">Vollbild (F11) <input type="checkbox" data-k="fullscreen"></label>
    </details>
    <details><summary>Steuerung</summary>
    <label>Mausempfindlichkeit <input type="range" data-k="sens" min="0.2" max="2.5" step="0.05"><output></output></label>
    <label>Gamepad-Empfindlichkeit <input type="range" data-k="padSens" min="0.3" max="2.5" step="0.05"><output></output></label>
    <label class="row">Blick hoch/runter umkehren <input type="checkbox" data-k="invertY"></label>
    <label class="row">Rennen umschalten statt halten <input type="checkbox" data-k="toggleRun"></label>
    <div class="keys"></div>
    <p class="padhint">Gamepad: linker Stick gehen, rechter Stick umsehen, A springen, X benutzen, B blinzeln, Y zurückspulen, LB nach oben fallen, RB Notizbuch, Trigger rennen, Start Menü.</p>
    </details>
    <details><summary>Barrierefreiheit</summary>
    <label class="row">Weniger Bewegung <input type="checkbox" data-k="reduceMotion"></label>
    <label class="row">Schutz vor Lichtblitzen <input type="checkbox" data-k="flashProtect"></label>
    <label>Grusel
      <select data-k="grusel">
        <option value="sanft">sanft</option>
        <option value="normal">normal</option>
        <option value="voll">volle Nacht</option>
      </select>
    </label>
    <label class="row">Untertitel für Geräusche <input type="checkbox" data-k="captions"></label>
    <label>Textgröße
      <select data-k="uiScale">
        <option value="1">normal</option>
        <option value="1.25">groß</option>
        <option value="1.5">sehr groß</option>
      </select>
    </label>
    <label class="row">Texte mit dunklem Hintergrund <input type="checkbox" data-k="contrast"></label>
    </details>`;
  const fmt = (k, v) => (k === 'fov' ? `${v}°` : k === 'sens' || k === 'padSens' ? Number(v).toFixed(2) : `${Math.round(v * 100)} %`);
  container.querySelectorAll('[data-k]').forEach((el) => {
    const k = el.dataset.k;
    if (el.type === 'checkbox') el.checked = !!settings[k];
    else el.value = String(settings[k]);
    const out = el.parentElement.querySelector('output');
    if (out) out.textContent = fmt(k, settings[k]);
    const handler = () => {
      let v = el.type === 'checkbox' ? el.checked : el.tagName === 'SELECT' ? el.value : Number(el.value);
      if (k === 'uiScale') v = Number(v);
      settings[k] = v;
      if (out) out.textContent = fmt(k, v);
      onChange(settings);
    };
    el.addEventListener('input', handler);
    el.addEventListener('change', handler);
    el.addEventListener('mousedown', (e) => e.stopPropagation());
    el.addEventListener('keydown', (e) => e.stopPropagation());
  });
  container.querySelectorAll('details').forEach((d) => d.addEventListener('mousedown', (e) => e.stopPropagation()));
  buildKeys(container.querySelector('.keys'), settings, onChange, input);
}

// Tastenbelegung: Knopf drücken, dann die neue Taste. Esc bricht ab. Belegte Tasten werden getauscht.
function buildKeys(box, settings, onChange, input) {
  const draw = () => {
    box.innerHTML = ACTIONS.map((a) => {
      const code = settings.keys[a.id] || a.def;
      return `<div class="krow"><span>${a.label}</span><button data-act="${a.id}">${keyName(code)}</button><small>${PAD_LABELS[a.def] || ''}</small></div>`;
    }).join('') + '<div class="krow"><span></span><button data-reset="1">Standard</button></div>';
    box.querySelectorAll('button[data-act]').forEach((b) => b.addEventListener('click', (e) => {
      e.stopPropagation();
      if (!input) return;
      const id = b.dataset.act;
      b.textContent = 'Taste drücken …';
      input.onAnyKey = (code) => {
        if (code !== 'Escape') {
          const cur = (x) => settings.keys[x.id] || x.def;
          const old = cur(ACTIONS.find((x) => x.id === id));
          const other = ACTIONS.find((x) => x.id !== id && cur(x) === code);
          if (other) settings.keys[other.id] = old;
          settings.keys[id] = code;
          onChange(settings);
        }
        draw();
      };
    }));
    box.querySelector('button[data-reset]').addEventListener('click', (e) => { e.stopPropagation(); settings.keys = {}; onChange(settings); draw(); });
    box.querySelectorAll('button').forEach((b) => b.addEventListener('mousedown', (e) => e.stopPropagation()));
  };
  draw();
}
