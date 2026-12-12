// Kern-Schicht ohne Browser prüfen: Weltzustand, Unterschiede, Netzcode mit drei Spielern.
// Aufruf: node tools/tests/kern_test.mjs
import { worldSnapshot, diff, applyPatch, filterGuestPatch, mergeProgress } from '../../src/core/world.js';
import { Events } from '../../src/core/events.js';
import { defaultSave } from '../../src/core/save.js';

let fails = 0;
const ok = (c, msg) => { console.log((c ? 'ok   ' : 'FEHL ') + msg); if (!c) fails++; };

// Weltzustand
const a = defaultSave(); a.items = { m1: 1 }; a.flags = { x: true }; a.clockDigits = [1, 3];
const b = JSON.parse(JSON.stringify(a)); b.items.m2 = 2; delete b.flags.x; b.flags.y = 5; b.clockDigits = [1, 3, 4]; b.sand = 99;
const p = diff(worldSnapshot(a), worldSnapshot(b));
ok(p.length === 4, `Unterschied hat 4 Einträge (${p.length})`);
ok(!p.some(([path]) => path[0] === 'sand'), 'Schlafsand ist persönlich und nicht im Unterschied');
const c = applyPatch(JSON.parse(JSON.stringify(a)), p);
ok(JSON.stringify(worldSnapshot(c)) === JSON.stringify(worldSnapshot(b)), 'Einspielen ergibt denselben Zustand');
const f = filterGuestPatch(a, [[['seed'], 5], [['items', 'm1'], undefined], [['clockDigits'], [7]], [['flags', 'z'], 1]]);
ok(!f.some(([q]) => q[0] === 'seed'), 'Gast darf die Nacht nicht ändern');
ok(!f.some(([q, v]) => q[0] === 'items' && v === undefined), 'Gast kann Fundstücke nicht wegnehmen');
ok(JSON.stringify(f.find(([q]) => q[0] === 'clockDigits')[1]) === '[1,3,7]', 'Ziffern werden vereinigt');
const own = mergeProgress({ items: { m9: 1 } }, { items: { m1: 2 }, lore: { l: true } });
ok(own.items.m9 && own.items.m1 && own.lore.l, 'Fortschritt geht in den eigenen Spielstand');

// Netzcode mit drei Spielern über einen gemeinsamen Kanal (wie BroadcastChannel)
globalThis.performance = globalThis.performance || { now: () => Date.now() };
let clock = 0; performance.now = () => clock;
const { NetSession } = await import('../../src/net/session.js');
const hub = new Set();
const mkTr = () => { const t = { onMessage: null, send(m) { const cp = JSON.stringify(m); for (const o of hub) if (o !== t) queueMicrotask(() => o.onMessage && o.onMessage(JSON.parse(cp))); }, close() { hub.delete(t); } }; hub.add(t); return t; };
const mkGame = (name) => {
  const save = defaultSave(); save.settings.name = name; save.heldItem = 'laterne';
  const g = {
    save, events: new Events(), mode: 'play', sceneName: 'lobby', scene: {}, refreshed: 0,
    player: { feetWorld: () => [1, 0, 2], forwardWorld: () => [0, 0, -1], flipped: false },
    refreshNight() { this.refreshed++; this.night = { laws: [] }; }, laws: { set() {} }, persist() {}, backToHotel() {},
    renderer: { mesh: () => ({}), disposeMesh() {} }, log: [],
  };
  g.events.on('net', (d) => g.log.push(d.kind));
  g.events.on('netEvent', (d) => g.log.push('ev:' + d.kind + ':' + d.name));
  g.net = new NetSession(g, () => mkTr());
  return g;
};
const tick = async (games, sec) => { for (let i = 0; i < sec * 20; i++) { clock += 50; for (const g of games) g.net.update(0.05); await new Promise((r) => setTimeout(r, 0)); } };
const H = mkGame('Jonas'), G1 = mkGame('Lena'), G2 = mkGame('Tim');
H.save.items = { m1: 1 }; H.save.seed = 4242; H.save.nights = 7;
G1.save.items = { m5: 1 }; G1.save.sand = 33;
const code = H.net.host('TEST');
G1.net.join(code); G2.net.join(code);
await tick([H, G1, G2], 3);
ok(G1.net.joined && G2.net.joined, 'Beide Gäste sind beigetreten');
ok(G1.save.seed === 4242 && G1.save.nights === 7, 'Gast übernimmt die Nacht des Gastgebers');
ok(G1.save.sand === 33, 'Gast behält seinen Schlafsand');
ok(H.net.peers.size === 2 && G1.net.peers.size === 2, `Jeder kennt zwei andere (${H.net.peers.size}, ${G1.net.peers.size})`);
ok([...G2.net.peers.values()].every((p) => p.buf.length > 0), 'Gast sieht Bewegung beider anderen');
// Gast findet etwas
G1.save.items.m7 = 123; G1.events.emit('find', { id: 'm7' });
await tick([H, G1, G2], 1);
ok(H.save.items.m7 && G2.save.items.m7, 'Fund eines Gastes kommt bei allen an');
ok(H.log.includes('ev:find:Lena') && G2.log.includes('ev:find:Lena'), 'Meldung über den Fund bei allen');
// Gast versucht, die Nacht zu ändern
G1.save.nights = 99;
await tick([H, G1, G2], 6);
ok(H.save.nights === 7 && G1.save.nights === 7, 'Gast kann die Nacht nicht verstellen (zurückgesetzt)');
// Gastgeber wacht auf: neue Nacht für alle
const before = G2.refreshed; H.save.nights = 8;
await tick([H, G1, G2], 1);
ok(G2.save.nights === 8 && G2.refreshed > before, 'Neue Nacht des Gastgebers gilt für alle');
// Gast geht
G2.net.leave();
await tick([H, G1], 1);
ok(H.net.peers.size === 1 && G1.net.peers.size === 1, 'Nach dem Gehen kennt jeder nur noch einen');
// Gastgeber verschwindet ohne Abschied
for (const t of [...hub]) if (t === H.net.tr) hub.delete(t);
H.net.tr.send = () => {};
await tick([G1], 8);
ok(!G1.net.active && G1.log.includes('hostLeft'), 'Gast merkt, dass der Gastgeber weg ist');
ok(G1.save.items.m5 && G1.save.items.m7 && G1.save.items.m1, 'Gast behält eigenen und geteilten Fortschritt');
// Code falsch
const G3 = mkGame('X'); G3.net.join('ZZZZ');
await tick([G3], 10);
ok(G3.log.includes('failed'), 'Falscher Code wird gemeldet');
console.log(fails ? `${fails} Fehler` : 'Alles grün');
process.exit(fails ? 1 : 0);
