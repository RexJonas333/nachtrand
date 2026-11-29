// Hotel-Ausbau (Pult) und Gästebuch (Tresen).
import { formatClock } from '../core/time.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export class HotelUI {
  constructor(onClose) {
    this.el = document.getElementById('hotel');
    this.active = false;
    this.onClose = onClose;
    this.game = null;
    this.el.addEventListener('mousedown', (e) => {
      e.stopPropagation();
      if (e.target.closest('.close')) { this.close(); return; }
      const b = e.target.closest('button[data-buy]');
      if (b && this.game) this.game.buyUpgrade(b.dataset.buy);
      const mb = e.target.closest('button[data-merchant]');
      if (mb && this.game) this.game.buyFromMerchant(mb.dataset.merchant);
      const tk = e.target.closest('button[data-take]');
      if (tk && this.game) this.game.takeFromClock(Number(tk.dataset.take));
    });
  }

  open(game, mode) {
    this.game = game;
    this.mode = mode;
    this.render();
    this.el.classList.remove('hidden');
    this.active = true;
  }

  render() {
    const g = this.game;
    this.el.innerHTML = this.mode === 'guestbook' ? this.guestbook(g) : this.mode === 'clock' ? this.clock(g) : this.mode === 'merchant' ? this.merchant(g) : this.upgrades(g);
  }

  upgrades(g) {
    const s = g.save;
    const cards = g.upgrades.list.map((u) => {
      const own = g.upgrades.has(s, u.id);
      const can = g.upgrades.canBuy(s, u.id);
      return `<div class="card up ${own ? 'own' : ''}">
        <div class="rar">${own ? 'gebaut' : `${u.cost} Schlafsand`}</div>
        <div class="name">${esc(u.name)}</div>
        <div class="desc">${esc(u.effect)}</div>
        <div class="lore">${esc(u.line)}</div>
        ${own ? '' : `<button data-buy="${u.id}" ${can ? '' : 'disabled'}>${can ? 'Bauen' : 'Zu wenig Schlafsand'}</button>`}
      </div>`;
    }).join('');
    return `<div class="book">
      <div class="head"><div><h2>Hotel-Ausbau</h2><p class="sub">Schlafsand gegen Wunder</p></div>
        <div class="stats"><span>Schlafsand <b>${s.sand}</b></span><button class="close" title="Schließen">×</button></div></div>
      <div class="grid">${cards}</div>
      <p class="foot">Gebautes steht sofort in der Lobby. E oder Esc zum Schließen</p></div>`;
  }

  clock(g) {
    const s = g.save, d = g.dialogue;
    const cards = s.clockDigits.map((n) => {
      const room = g.roomsData.rooms[String(n)];
      return `<div class="card up"><div class="rar">Zimmer ${n}</div><div class="name">${esc(room ? room.name : '')}</div>
        <div class="desc">${g.isFaded(n) ? 'verblasst' : 'still'}</div><button data-take="${n}">Ziffer ${g.digitOf(n)} herausnehmen</button></div>`;
    }).join('');
    return `<div class="book">
      <div class="head"><div><h2>${esc(d.get('act2.clockTitle'))}</h2><p class="sub">${esc(d.get('act2.clockSub'))}</p></div>
        <div class="stats"><span>Uhr <b>${g.clockText()}</b></span><button class="close" title="Schließen">×</button></div></div>
      <div class="grid">${cards}</div><p class="foot">E oder Esc zum Schließen</p></div>`;
  }

  merchant(g) {
    const s = g.save, d = g.dialogue;
    const offers = (g.data.items.merchant || []).map((m) => {
      const it = g.items.get(m.id);
      if (!it) return '';
      const own = !!s.items[m.id];
      const can = !own && s.sand >= m.price;
      return `<div class="card up ${own ? 'own' : ''}"><div class="rar">${own ? 'gekauft' : `${m.price} Schlafsand`} · ${esc(it.rarity)}</div>
        <div class="name">${esc(it.name)}</div><div class="desc">${esc(own ? it.description : it.hint || '')}</div>
        ${own ? '' : `<button data-merchant="${m.id}" ${can ? '' : 'disabled'}>${can ? 'Tauschen' : 'Zu wenig Schlafsand'}</button>`}</div>`;
    }).join('');
    return `<div class="book">
      <div class="head"><div><h2>${esc(d.get('merchant.title'))}</h2><p class="sub">${esc(d.get('merchant.sub'))}</p></div>
        <div class="stats"><span>Schlafsand <b>${s.sand}</b></span><button class="close" title="Schließen">×</button></div></div>
      <div class="grid">${offers}</div><p class="foot">${esc(d.get('merchant.foot'))} · E oder Esc zum Schließen</p></div>`;
  }

  guestbook(g) {
    const s = g.save;
    const hours = Math.floor(s.playTime / 3600), mins = Math.floor((s.playTime % 3600) / 60);
    const rows = [
      ['Nächte', s.nights],
      ...((s.run || 1) > 1 ? [['Durchgang', s.run]] : []),
      ['Uhrzeit in der Lobby', formatClock(g.clockMinutes())],
      ['Ziffern an der Uhr', `${s.clockDigits.length} von 12`],
      ['Fundstücke', `${g.items.count(s)} von ${g.items.total()}`],
      ['Lore-Fragmente', `${Object.keys(s.lore).length}`],
      ['Schlafsand gesammelt', s.stats.sandTotal],
      ['Ausbauten', `${Object.keys(s.upgrades).length} von ${g.upgrades.list.length}`],
      ['Fähigkeiten', [s.abilities.float && 'Schweben', s.abilities.blink && 'Blinzeln', s.abilities.rewind && 'Zurückspulen', s.abilities.talk && 'Mit Dingen reden', s.abilities.fallUp && 'Nach oben fallen'].filter(Boolean).join(', ') || '–'],
      ['Zurückgegeben', s.returns || 0],
      ['Zeit im Hotel', hours ? `${hours} h ${mins} min` : `${mins} min`],
      ...(s.flags.room13 ? [[g.dialogue.get('guestbook.departed'), s.flags.checkedOut ? new Date(s.flags.checkedOut).toLocaleDateString('de-DE') : '']] : []),
    ];
    const visits = Object.entries(s.stats.visits || {}).sort((a, b) => a[0] - b[0])
      .map(([room, n]) => `<li>Zimmer ${room} · ${esc(g.roomsData.rooms[room]?.name || '')}: ${n}× geträumt</li>`).join('');
    const d = g.dialogue;
    return `<div class="book guest">
      <div class="head"><div><h2>${esc(d.get('guestbook.title'))}</h2><p class="sub">${esc(d.get('guestbook.sub'))}</p></div>
        <div class="stats"><button class="close" title="Schließen">×</button></div></div>
      <table>${rows.map(([k, v]) => `<tr><td>${k}</td><td>${esc(v)}</td></tr>`).join('')}</table>
      ${visits ? `<h3>Besuchte Zimmer</h3><ul>${visits}</ul>` : ''}
      <p class="sig">Unterschrift: <span>— eine kleine Tür —</span></p>
      <p class="foot">E oder Esc zum Schließen</p></div>`;
  }

  close() {
    if (!this.active) return;
    this.active = false;
    this.el.classList.add('hidden');
    if (this.onClose) this.onClose();
  }
}
