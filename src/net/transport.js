// Übertragungswege. Der Netzcode (session.js) kennt nur diese Schnittstelle:
//   send(msg)            an alle anderen
//   onMessage = fn(msg)  eingehende Nachrichten
//   close()
// Weg 1: LocalTransport, zwei Fenster auf demselben PC (BroadcastChannel, ohne Server).
// Weg 2: WebRTC (Phase 7), Weg 3: Steam Networking (Phase 11). Gleiche Schnittstelle.

export class LocalTransport {
  constructor(code) {
    this.kind = 'local';
    this.onMessage = null;
    this.ch = new BroadcastChannel('nachtrand-netz-' + code.toUpperCase());
    this.ch.onmessage = (e) => { if (this.onMessage) this.onMessage(e.data); };
    this.sent = 0; this.bytes = 0;
  }
  send(msg) {
    this.sent++;
    this.ch.postMessage(msg);
  }
  close() { this.ch.close(); }
  static available() { return typeof BroadcastChannel !== 'undefined'; }
}

// Für Tests ohne Browser: zwei Enden, die sich direkt beliefern
export function loopbackPair() {
  const mk = () => ({ kind: 'loop', onMessage: null, other: null, send(m) { const o = this.other; const c = JSON.parse(JSON.stringify(m)); queueMicrotask(() => o.onMessage && o.onMessage(c)); }, close() {} });
  const a = mk(), b = mk();
  a.other = b; b.other = a;
  return [a, b];
}
