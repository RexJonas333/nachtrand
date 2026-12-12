// Weg 2: Direkte Verbindung zwischen Browsern (WebRTC).
// Für den Verbindungsaufbau braucht es einen Vermittler (Signalisierung). Danach laufen die Spieldaten direkt.
//   LocalSignaler:  BroadcastChannel, für Tests auf einem PC
//   PeerJSSignaler: öffentlicher PeerJS-Vermittler (0.peerjs.com), für das Internet
// Sternform: Der Gastgeber hat eine Verbindung pro Gast, ein Gast nur eine zum Gastgeber.

const ICE = [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun1.l.google.com:19302' }];
const GATHER_MAX = 3500;

// ---------- Vermittler ----------
export class LocalSignaler {
  constructor() { this.onSignal = null; this.onError = null; this.onReady = null; }
  start(myId) {
    this.id = myId;
    this.ch = new BroadcastChannel('nachtrand-signal');
    this.ch.onmessage = (e) => { const m = e.data; if (m.dst === this.id && this.onSignal) this.onSignal(m.src, m.type, m.payload); };
    setTimeout(() => this.onReady && this.onReady(), 0);
  }
  send(dst, type, payload) { this.ch.postMessage({ src: this.id, dst, type, payload }); }
  close() { if (this.ch) this.ch.close(); }
}

export class PeerJSSignaler {
  constructor(host = '0.peerjs.com') { this.host = host; this.onSignal = null; this.onError = null; this.onReady = null; }
  start(myId) {
    this.id = myId;
    const token = Math.random().toString(36).slice(2);
    this.ws = new WebSocket(`wss://${this.host}/peerjs?key=peerjs&id=${encodeURIComponent(myId)}&token=${token}&version=1.5.4`);
    this.ws.onmessage = (e) => {
      let m; try { m = JSON.parse(e.data); } catch (_) { return; }
      if (m.type === 'OPEN') { if (this.onReady) this.onReady(); return; }
      if (m.type === 'ID-TAKEN') { if (this.onError) this.onError('taken'); return; }
      if (m.type === 'ERROR') { if (this.onError) this.onError('server'); return; }
      if (m.type === 'EXPIRE') { if (this.onError) this.onError('notFound'); return; }
      if ((m.type === 'OFFER' || m.type === 'ANSWER') && this.onSignal) this.onSignal(m.src, m.type, m.payload);
    };
    this.ws.onerror = () => { if (this.onError) this.onError('offline'); };
    this.hb = setInterval(() => { if (this.ws.readyState === 1) this.ws.send(JSON.stringify({ type: 'HEARTBEAT' })); }, 5000);
  }
  send(dst, type, payload) { if (this.ws && this.ws.readyState === 1) this.ws.send(JSON.stringify({ type, dst, payload })); }
  close() { clearInterval(this.hb); try { this.ws.close(); } catch (_) { /* egal */ } }
}

// Warten, bis alle Verbindungswege gesammelt sind (kein Nachreichen nötig, ein Angebot reicht)
function gathered(pc) {
  return new Promise((res) => {
    if (pc.iceGatheringState === 'complete') { res(); return; }
    const t = setTimeout(res, GATHER_MAX);
    pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState === 'complete') { clearTimeout(t); res(); } });
  });
}

// ---------- Übertragungsweg ----------
// role 'host' | 'guest'. Kennung des Gastgebers beim Vermittler: nachtrand-<CODE>
export class WebRTCTransport {
  constructor(code, role, signaler) {
    this.kind = 'webrtc';
    this.code = code.toUpperCase();
    this.role = role;
    this.sig = signaler;
    this.onMessage = null;
    this.onError = null;
    this.helloLimit = 25;        // Aufbau dauert länger als im lokalen Kanal
    this.conns = new Map();      // Vermittler-Kennung -> { pc, rel, fast, peerId }
    this.queue = [];
    this.sent = 0;
    const hostSig = 'nachtrand-' + this.code;
    this.sig.onSignal = (src, type, payload) => this.signal(src, type, payload);
    this.sig.onError = (why) => { if (this.onError) this.onError(why); };
    if (role === 'host') {
      this.sig.start(hostSig);
    } else {
      this.sig.onReady = () => this.connect(hostSig);
      this.sig.start(hostSig + '-' + Math.random().toString(36).slice(2, 8));
    }
  }

  newConn(sigId) {
    const pc = new RTCPeerConnection({ iceServers: ICE });
    const c = { pc, rel: null, fast: null, peerId: null, sigId };
    pc.onconnectionstatechange = () => { if (pc.connectionState === 'failed' || pc.connectionState === 'closed') this.drop(sigId); };
    this.conns.set(sigId, c);
    return c;
  }
  wire(c, ch) {
    ch.onmessage = (e) => {
      let m; try { m = JSON.parse(e.data); } catch (_) { return; }
      if (!c.peerId && m.from) c.peerId = m.from;
      if (this.onMessage) this.onMessage(m);
    };
    ch.onopen = () => { if (this.role === 'guest') this.flush(); };
    if (ch.label === 'rel') c.rel = ch; else c.fast = ch;
  }

  async connect(hostSig) {
    const c = this.newConn(hostSig);
    this.wire(c, c.pc.createDataChannel('rel', { ordered: true }));
    this.wire(c, c.pc.createDataChannel('fast', { ordered: false, maxRetransmits: 0 }));
    await c.pc.setLocalDescription(await c.pc.createOffer());
    await gathered(c.pc);
    this.sig.send(hostSig, 'OFFER', { sdp: c.pc.localDescription.sdp, type: 'offer' });
  }

  async signal(src, type, payload) {
    if (type === 'OFFER' && this.role === 'host') {
      const c = this.newConn(src);
      c.pc.ondatachannel = (e) => this.wire(c, e.channel);
      await c.pc.setRemoteDescription(payload);
      await c.pc.setLocalDescription(await c.pc.createAnswer());
      await gathered(c.pc);
      this.sig.send(src, 'ANSWER', { sdp: c.pc.localDescription.sdp, type: 'answer' });
    }
    if (type === 'ANSWER' && this.role === 'guest') {
      const c = this.conns.get(src);
      if (c) await c.pc.setRemoteDescription(payload);
    }
  }

  // Bewegung darf verloren gehen (schnell, ungeordnet), alles andere kommt sicher an
  pick(c, msg) { const ch = msg.t === 'pose' && c.fast && c.fast.readyState === 'open' ? c.fast : c.rel; return ch && ch.readyState === 'open' ? ch : null; }
  send(msg) {
    this.sent++;
    const data = JSON.stringify(msg);
    if (this.role === 'guest') {
      const c = [...this.conns.values()][0];
      const ch = c && this.pick(c, msg);
      if (ch) ch.send(data);
      else if (msg.t !== 'pose') { this.queue.push(msg); if (this.queue.length > 20) this.queue.shift(); }
      return;
    }
    for (const c of this.conns.values()) {
      if (msg.to !== '*' && msg.to !== c.peerId) continue;
      const ch = this.pick(c, msg);
      if (ch) ch.send(data);
    }
  }
  flush() { const q = this.queue; this.queue = []; for (const m of q) this.send(m); }
  drop(sigId) { const c = this.conns.get(sigId); if (!c) return; try { c.pc.close(); } catch (_) { /* egal */ } this.conns.delete(sigId); }
  close() { for (const id of [...this.conns.keys()]) this.drop(id); this.sig.close(); }
  static available() { return typeof RTCPeerConnection !== 'undefined'; }
}
