import { hasSteam } from '../platform/native.js';
// Geteilte Nacht: Bedienteil im Pausenmenü und auf dem Titelbild, Anzeige oben rechts, Meldungen.
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export class NetUI {
  constructor(game) {
    this.game = game;
    this.badge = document.getElementById('netBadge') || Object.assign(document.createElement('div'), { id: 'netBadge', className: 'hidden' });
    document.body.appendChild(this.badge);
    const ev = game.events;
    ev.on('net', (d) => this.onNet(d));
    ev.on('netEvent', (d) => this.onPeerEvent(d));
  }

  text(key, vars) { const g = this.game; return g.dialogue.fill(g.dialogue.get('net.' + key), vars || {}); }

  onNet(d) {
    const g = this.game, n = g.net;
    const T = (k, v, s = 4) => g.hud.toast(this.text(k, v), s);
    if (d.kind === 'hosting') T('hosting', { code: d.code }, 7);
    if (d.kind === 'joining') T('joining', { code: d.code }, 3);
    if (d.kind === 'joined') { T('joined', { host: d.host }, 5); g.joinedSharedNight(); }
    if (d.kind === 'peerJoined') { T('peerJoined', { name: d.name }); g.sfx.bell(); }
    if (d.kind === 'peerLeft') T('peerLeft', { name: d.name });
    if (d.kind === 'hostLeft') T('hostLeft', {}, 6);
    if (d.kind === 'left') T('left');
    const failKey = (w) => ({ full: 'full', taken: 'taken', offline: 'offline', server: 'offline', steam: 'steam' }[w] || 'notFound');
    if (d.kind === 'failed') T(failKey(d.why), { code: n.code || '' }, 6);
    if (d.kind === 'newNight') T('newNight', {}, 5);
    // Auf dem Titelbild gibt es keine Einblendungen: Meldung direkt unter das Eingabefeld
    const msg = document.querySelector('.netpanel.title .msg');
    if (msg && g.mode === 'title') {
      if (d.kind === 'joining') msg.textContent = this.text('joining', { code: d.code });
      if (d.kind === 'failed') msg.textContent = this.text(failKey(d.why), { code: n.code || '' });
    }
    this.refresh();
  }

  onPeerEvent(d) {
    const g = this.game;
    if (d.kind === 'find') {
      const it = g.items.get(d.data.id);
      if (it) g.hud.toast(this.text('peerFound', { name: d.name, item: it.name }), 4);
    }
    if (d.kind === 'ending') g.hud.toast(this.text('peerEnding', { name: d.name }), 5);
    if (d.kind === 'ability') g.net.avatars.echo && g.net.avatars.echo(d.id, d.data);
  }

  refresh() {
    const n = this.game.net;
    if (!n.active || (n.isGuest && !n.joined)) { this.badge.classList.add('hidden'); return; }
    this.badge.classList.remove('hidden');
    this.badge.textContent = n.steam ? this.text('badgeSteam', { n: n.playerCount() }) : this.text('badge', { code: n.code, n: n.playerCount() }) + (n.online ? ' · ' + this.text('online') : '');
  }

  // Bereich im Pausenmenü
  pausePanel(root, onClose) {
    const g = this.game, n = g.net;
    const box = document.createElement('div');
    box.className = 'netpanel';
    const name = esc(g.save.settings.name || '');
    if (!n.active) {
      box.innerHTML = `<h3>${this.text('title')}</h3>
        <label>${this.text('nameLabel')} <input class="nm" maxlength="16" value="${name}" placeholder="${this.text('namePh')}"></label>
        ${hasSteam() ? `<div class="row"><button data-n="hostSteam">${this.text('hostSteamBtn')}</button></div>` : ''}
        <div class="row"><button data-n="host">${this.text('hostBtn')}</button><button data-n="hostOnline">${this.text('hostOnlineBtn')}</button></div>
        <div class="row"><input class="code" maxlength="6" placeholder="CODE"><button data-n="join">${this.text('joinBtn')}</button></div>
        <p class="hint">${this.text('hint')}</p>`;
    } else if (n.isHost) {
      const names = [...n.peers.values()].map((p) => esc(p.name)).join(', ') || this.text('nobody');
      box.innerHTML = `<h3>${this.text('title')}</h3><p class="big">${this.text('yourCode')} <b>${esc(n.code)}</b></p>
        <p class="hint">${this.text('with', { names })}</p><p class="hint">${this.text(n.steam ? 'steamHint' : n.online ? 'onlineHint' : 'localHint')}</p><div class="row">${n.steam ? `<button data-n="invite">${this.text('inviteBtn')}</button>` : ''}<button data-n="leave">${this.text('stopBtn')}</button></div>`;
    } else {
      box.innerHTML = `<h3>${this.text('title')}</h3><p class="big">${this.text('guestOf', { code: esc(n.code) })}</p>
        <div class="row"><button data-n="leave">${this.text('leaveBtn')}</button></div>`;
    }
    for (const el of box.querySelectorAll('input')) { el.addEventListener('mousedown', (e) => e.stopPropagation()); el.addEventListener('keydown', (e) => e.stopPropagation()); }
    const nm = box.querySelector('.nm');
    if (nm) nm.addEventListener('change', () => { g.save.settings.name = nm.value.trim().slice(0, 16); g.persist(); });
    box.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => {
      g.sfx.ui();
      const a = b.dataset.n;
      if (nm) g.save.settings.name = nm.value.trim().slice(0, 16);
      if (a === 'host') n.host();
      if (a === 'hostOnline') n.host(undefined, true);
      if (a === 'hostSteam') n.hostSteam();
      if (a === 'invite') { if (window.nachtrandNative) window.nachtrandNative.steam.invite(); return; }
      if (a === 'join') { const c = box.querySelector('.code').value.trim(); if (c.length === 4 || c.length === 6) n.join(c); else return; }
      if (a === 'leave') n.leave();
      onClose();
    }));
    root.appendChild(box);
  }

  // Beitreten vom Titelbild aus
  titleJoin(root, onJoin) {
    const box = document.createElement('div');
    box.className = 'netpanel title';
    box.innerHTML = `<div class="row"><input class="code" maxlength="6" placeholder="CODE"><button data-n="join">${this.text('joinTitleBtn')}</button></div><p class="msg"></p>`;
    const inp = box.querySelector('input');
    inp.addEventListener('keydown', (e) => e.stopPropagation());
    box.querySelector('button').addEventListener('click', () => {
      const c = inp.value.trim();
      if (c.length !== 4 && c.length !== 6) return;
      this.game.sfx.ui();
      onJoin(c);
    });
    root.appendChild(box);
  }
}
