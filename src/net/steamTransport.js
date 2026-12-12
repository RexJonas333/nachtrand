// Weg 3: Steam (Freunde einladen, ohne Code). Pakete laufen über Steam Networking, das
// ohne offene Ports und ohne Vermittler funktioniert. Gleiche Schnittstelle wie die anderen Wege.
// Pro Brücke (window.nachtrandNative) genau ein Empfänger, der an den aktuellen Übertragungsweg weitergibt
const current = new WeakMap();
const wired = new WeakSet();

export class SteamTransport {
  constructor(role, native, lobby) {
    this.kind = 'steam';
    this.role = role;
    this.n = native;
    this.lobby = lobby;           // { id, owner }
    this.onMessage = null;
    this.onError = null;
    this.helloLimit = 20;
    this.map = {};                // Sitzungs-ID -> Steam-ID
    this.sent = 0;
    current.set(native, this);
    if (!wired.has(native)) {
      wired.add(native);
      native.steam.onPacket((from, data) => {
        const t = current.get(native);
        if (!t || !t.onMessage) return;
        let m; try { m = JSON.parse(data); } catch (_) { return; }
        if (m.from && !t.map[m.from]) t.map[m.from] = from;
        t.onMessage(m);
      });
    }
  }
  send(msg) {
    this.sent++;
    const data = JSON.stringify(msg), rel = msg.t !== 'pose';
    if (this.role === 'guest') { this.n.steam.send(this.lobby.owner, data, rel); return; }
    if (msg.to === '*') this.n.steam.broadcast(data, rel);
    else if (this.map[msg.to]) this.n.steam.send(this.map[msg.to], data, rel);
  }
  close() { if (current.get(this.n) === this) current.delete(this.n); }
}
