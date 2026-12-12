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
        if (it.depth && (save.maxDepth || 0) < it.depth) continue;
        const got = !!save.items[it.id];
        const kind = KINDS[it.kind] || '';
        if (got) {
          const lore = it.loreId && save.lore[it.loreId] ? items.lore.get(it.loreId) : null;
          const given = it.kind === 'gift' && save.gifts && save.gifts[it.id];
          html += `<div class="card ${KCLASS[it.kind] || 'common'}">
            <div class="rar">${kind}${given ? ' · verschenkt' : ''}</div>
            <div class="name">${esc(it.name)}</div>
            <div class="desc">${esc(it.line)}</div>
            ${lore ? `<div class="lore">${esc(lore.text)}</div>` : ''}
          </div>`;
        } else {
          html += `<div class="card missing"><div class="rar">${kind}</div><div class="name">· · ·</div><div class="desc"></div></div>`;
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

const KINDS = { memory: 'Erinnerung', gift: 'Geschenk', curio: 'Kuriosität', depth: 'Tiefe', pair: 'Zu zweit' };
const KCLASS = { memory: 'dream', gift: 'common', curio: 'rare', depth: 'dream', pair: 'rare' };
const rarityClass = (r) => ({ 'gewöhnlich': 'common', 'selten': 'rare', 'traumhaft': 'dream' }[r] || 'common');
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
