// Einstieg: Daten laden, Spiel starten, Fehler verständlich anzeigen.
import { Game } from './game.js';

async function loadJSON(path) {
  const r = await fetch(path);
  if (!r.ok) throw new Error(`${path} konnte nicht geladen werden (${r.status})`);
  return r.json();
}

function showError(err) {
  const el = document.getElementById('error');
  el.classList.remove('hidden');
  const file = location.protocol === 'file:';
  el.innerHTML = `<div><h2>Der Traum konnte nicht beginnen.</h2>
    <p>${String(err && err.message ? err.message : err)}</p>
    ${file ? '<p>Das Spiel muss über einen lokalen Server laufen (siehe README), nicht per Doppelklick auf die Datei.</p>' : ''}
    <p class="small">Nachtrand braucht WebGL 2 (aktueller Chrome, Edge oder Firefox).</p></div>`;
  console.error(err);
}

(async () => {
  try {
    const base = new URL('./data/', import.meta.url);
    const [items, lore, rooms, dialogues, dreamLaws, upgrades] = await Promise.all([
      loadJSON(new URL('items.json', base)),
      loadJSON(new URL('lore.json', base)),
      loadJSON(new URL('rooms.json', base)),
      loadJSON(new URL('dialogues.json', base)),
      loadJSON(new URL('dreamLaws.json', base)),
      loadJSON(new URL('upgrades.json', base)),
    ]);
    const game = new Game({ items, lore, rooms, dialogues, dreamLaws, upgrades });
    game.start();
  } catch (e) {
    showError(e);
  }
})();
