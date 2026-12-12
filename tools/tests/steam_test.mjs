// Steam-Mehrspieler ohne Steam prüfen: zwei nachgebildete Steam-Brücken, echte Sitzungen und SteamTransport.
// Aufruf: node tools/tests/steam_test.mjs
import { Events } from '../../src/core/events.js';
import { defaultSave } from '../../src/core/save.js';
import { SteamTransport } from '../../src/net/steamTransport.js';
import { NetSession } from '../../src/net/session.js';

let fails = 0;
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FEHL ') + m); if (!c) fails++; };
let clock = 0; performance.now = () => clock;

// Nachgebildetes Steam: Lobby mit Mitgliedern, Pakete per Steam-ID
const net = new Map();          // steamId -> Brücke
const lobby = { id: '109775241', owner: '7656001', members: [] };
const mkNative = (sid) => {
  const handlers = [];
  const n = { sid, steam: {
    onPacket: (fn) => handlers.push(fn),
    send: (to, data) => { const o = net.get(to); if (o) queueMicrotask(() => o.recv(sid, data)); },
    broadcast: (data) => { for (const m of lobby.members) if (m !== sid) n.steam.send(m, data); },
  }, recv: (from, data) => handlers.forEach((h) => h(from, data)) };
  net.set(sid, n); lobby.members.push(sid);
  return n;
};
const mkGame = (name) => {
  const save = defaultSave(); save.settings.name = name;
  const g = { save, events: new Events(), mode: 'play', sceneName: 'lobby', scene: {}, refreshNight() { this.night = { laws: [] }; }, laws: { set() {} }, persist() {}, backToHotel() {},
    player: { feetWorld: () => [0, 0, 0], forwardWorld: () => [0, 0, -1], flipped: false }, renderer: { mesh: () => ({}), disposeMesh() {} }, log: [] };
  g.events.on('net', (d) => g.log.push(d.kind));
  g.net = new NetSession(g);
  return g;
};
const tick = async (gs, s) => { for (let i = 0; i < s * 20; i++) { clock += 50; gs.forEach((g) => g.net.update(0.05)); await new Promise((r) => setTimeout(r, 0)); } };

const nH = mkNative('7656001'), nG = mkNative('7656002');
const H = mkGame('Jonas'), G = mkGame('Lena');
H.save.seed = 99; H.save.items = { m1: 1 };
H.net.host('STEAM', false, () => new SteamTransport('host', nH, lobby));
G.net.join('STEAM', null, () => new SteamTransport('guest', nG, lobby));
await tick([H, G], 3);
ok(G.net.joined, 'Gast über Steam beigetreten');
ok(G.save.seed === 99, 'Gast hat die Nacht des Gastgebers');
ok(H.net.steam && G.net.steam, 'Beide wissen, dass es Steam ist');
ok([...H.net.peers.values()][0]?.name === 'Lena', 'Gastgeber kennt den Gast mit Namen');
G.save.items.m9 = 5;
await tick([H, G], 1);
ok(!!H.save.items.m9, 'Fund des Gastes kommt beim Gastgeber an');
ok(H.net.tr.map[G.net.id] === '7656002', 'Sitzungs-ID wird der Steam-ID zugeordnet');
console.log(fails ? `${fails} Fehler` : 'Alles grün');
process.exit(fails ? 1 : 0);
