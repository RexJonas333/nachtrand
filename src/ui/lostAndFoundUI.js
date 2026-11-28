// Notizbuch (Tab) bzw. Fundbüro: gefundene Stücke mit Text, fehlende als Umriss mit Hinweis.
export class Notebook {
  constructor(onClose) {
    this.el = document.getElementById('notebook');
    this.active = false;
    this.onClose = onClose;
    this.el.addEventListener('mousedown', (e) => {
      e.stopPropagation();
      if (e.target.closest('.close')) this.close();
    });
  }
  open(game, fundbuero = false) {
    const { items, save, roomsData } = game;
    const found = items.count(save), total = items.total();
    let html = `<div class="book">
      <div class="head">
        <div>
          <h2>${fundbuero ? 'Fundbüro' : 'Notizbuch'}</h2>
          <p class="sub">${fundbuero ? 'Verlorenes · Gefundenes · Geträumtes' : 'Was du im Traum gefunden hast'}</p>
        </div>
        <div class="stats">
          <span>Fundstücke <b>${found}</b> / ${total}</span>
          <span>Schlafsand <b>${save.sand}</b></span>
          <span>Ziffern <b>${save.clockDigits.length}</b> / 12</span>
          <button class="close" title="Schließen (Tab)">×</button>
        </div>
      </div>`;
    for (const room of items.rooms()) {
      const rd = roomsData.rooms[String(room)];
      html += `<h3>${room === 0 ? 'Hotel und Unterwegs' : `Zimmer ${room}${rd ? ' – ' + rd.name : ''}`}</h3><div class="grid">`;
      for (const it of items.byRoom(room)) {
        const got = !!save.items[it.id];
        if (got && game.isFaded(room)) {
          const washed = it.description.split(' ').map((w, k) => (k % 3 === 1 ? '…' : w)).join(' ');
          html += `<div class="card faded ${rarityClass(it.rarity)}"><div class="rar">verwaschen</div><div class="name">${esc(it.name)}</div><div class="desc">${esc(washed)}</div></div>`;
          continue;
        }
        if (got) {
          const lore = it.loreId && save.lore[it.loreId] ? items.lore.get(it.loreId) : null;
          html += `<div class="card ${rarityClass(it.rarity)}">
            <div class="rar">${it.rarity}</div>
            <div class="name">${esc(it.name)}</div>
            <div class="desc">${esc(it.description)}</div>
            ${lore ? `<div class="lore">${esc(lore.text)}</div>` : ''}
          </div>`;
        } else {
          html += `<div class="card missing">
            <div class="rar">?</div>
            <div class="name">· · ·</div>
            <div class="desc">${esc(it.hint || '')}</div>
          </div>`;
        }
      }
      html += '</div>';
    }
    html += `<p class="foot">Tab, E oder Esc zum Schließen</p></div>`;
    this.el.innerHTML = html;
    this.el.classList.remove('hidden');
    this.active = true;
  }
  close() {
    if (!this.active) return;
    this.active = false;
    this.el.classList.add('hidden');
    if (this.onClose) this.onClose();
  }
}

const rarityClass = (r) => ({ 'gewöhnlich': 'common', 'selten': 'rare', 'traumhaft': 'dream' }[r] || 'common');
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
