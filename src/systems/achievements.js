// Erfolge. Gleiche Kennungen wie später in Steamworks (Großbuchstaben).
// Geprüft wird am Spielstand (alle 2 Sekunden) und an Ereignissen. Auf Steam zeigt Steam die Meldung,
// sonst erscheint eine kleine Einblendung im Spiel. Freigeschaltet bleibt freigeschaltet (save.achievements).
import { native, hasSteam } from '../platform/native.js';

const count = (o) => Object.keys(o || {}).length;
const allOf = (g, kind) => { const l = g.items.ofKind(kind); return l.length > 0 && l.every((i) => g.save.items[i.id]); };

export const ACHIEVEMENTS = [
  { id: 'ERSTE_NACHT', name: 'Die erste Nacht', desc: 'Wache zum ersten Mal auf.', test: (g) => (g.save.stats.wakes || 0) >= 1 },
  { id: 'ERSTE_ZIFFER', name: 'Zwölf fehlen', desc: 'Bring die erste Ziffer zurück an die Uhr.', test: (g) => (g.save.clockDigits || []).length >= 1 },
  { id: 'ALLE_ZIFFERN', name: 'Die Uhr ist vollständig', desc: 'Bring alle zwölf Ziffern zurück.', test: (g) => (g.save.clockDigits || []).length >= 12 },
  { id: 'ENDE_ERWACHEN', name: 'Wieder da', desc: 'Erlebe das erste Ende.', event: (k, d) => k === 'ending' && d.kind === 'A' },
  { id: 'AUSGECHECKT', name: 'Ausgecheckt', desc: 'Unterschreib die Rechnung und geh hinaus in den Morgen.', test: (g) => !!g.save.flags.checkedOut },
  { id: 'ACHT_STUNDEN', name: 'Acht Stunden', desc: 'Lass los, bevor du gehst.', test: (g) => !!g.save.flags.sleptSecret },
  { id: 'KINDERZIMMER', name: 'Hinter dem Schlüsselbrett', desc: 'Finde das Zimmer, das es nie gab.', test: (g) => !!g.save.flags.room0 },
  { id: 'TIEFE_3', name: 'Tiefer', desc: 'Erreiche Traumtiefe 3.', test: (g) => (g.save.maxDepth || 0) >= 3 },
  { id: 'TIEFE_7', name: 'Ganz unten', desc: 'Erreiche Traumtiefe 7.', test: (g) => (g.save.maxDepth || 0) >= 7 },
  { id: 'TIEFSCHLAF_10', name: 'Zehn Etagen unter dem Schlaf', desc: 'Erreiche Ebene 10 im Tiefschlaf.', test: (g) => (g.save.deepBest || 0) >= 10 },
  { id: 'WACH', name: 'Wach', desc: 'Erlebe das dritte Ende.', test: (g) => !!g.save.flags.awake },
  { id: 'RUECKWAERTS', name: 'Rückwärts', desc: 'Betritt Zimmer 15.', event: (k, d) => k === 'scene' && d.name === 'room15' },
  { id: 'ERINNERUNGEN', name: 'Was es wirklich war', desc: 'Finde alle Erinnerungen.', test: (g) => allOf(g, 'memory') },
  { id: 'KURIOSITAETEN', name: 'Sammler', desc: 'Finde alle Kuriositäten.', test: (g) => allOf(g, 'curio') },
  { id: 'GESCHENKE', name: 'Für jeden etwas', desc: 'Verschenke alle Geschenke.', test: (g) => { const l = g.items.ofKind('gift'); return l.length > 0 && l.every((i) => g.save.gifts && g.save.gifts[i.id]); } },
  { id: 'TIEFENSTUECKE', name: 'Bodensatz', desc: 'Finde alle Tiefen-Stücke.', test: (g) => allOf(g, 'depth') },
  { id: 'GETEILTE_NACHT', name: 'Nicht allein', desc: 'Träume eine Nacht zusammen mit jemandem.', event: (k, d) => k === 'net' && (d.kind === 'joined' || d.kind === 'peerJoined') },
  { id: 'ZU_ZWEIT', name: 'Zu zweit', desc: 'Löse eine Zwillingsstelle.', test: (g) => Object.keys(g.save.flags).some((f) => /^coop\d+$/.test(f)) },
  { id: 'ZWILLINGE', name: 'Das Zelt aus Decken', desc: 'Löse alle zwölf Zwillingsstellen.', test: (g) => Object.keys(g.save.flags).filter((f) => /^coop\d+$/.test(f)).length >= 12 },
  { id: 'WIEDERGEFUNDEN', name: 'Da bist du ja', desc: 'Finde jemanden wieder, den du im Dunkeln verloren hast.', event: (k) => k === 'reunited' },
  { id: 'FUNDBUERO', name: 'Fundbüro', desc: 'Hebe insgesamt 60 Fundstücke auf.', test: (g) => count(g.save.items) >= 60 },
];

export class Achievements {
  constructor(game) {
    this.game = game;
    this.t = 0;
    const ev = game.events;
    for (const kind of ['ending', 'scene', 'net', 'reunited']) ev.on(kind, (d) => this.onEvent(kind, d || {}));
  }
  get done() { const S = this.game.save; if (!S.achievements) S.achievements = {}; return S.achievements; }
  unlock(a) {
    if (this.done[a.id]) return;
    this.done[a.id] = Date.now();
    this.game.persist();
    if (native) native.achievement(a.id);
    // Ohne Steam-Meldung: eigene, leise Einblendung
    if (!hasSteam()) this.game.hud.toast(`Erfolg: ${a.name}`, 3.5);
  }
  onEvent(kind, d) {
    if (!this.game.save) return;
    for (const a of ACHIEVEMENTS) if (a.event && !this.done[a.id] && a.event(kind, d)) this.unlock(a);
  }
  // Steam nachträglich alles melden, was schon im Spielstand freigeschaltet ist (z. B. nach Umstieg vom Browser)
  sync() { if (native) for (const id of Object.keys(this.done)) native.achievement(id); }
  update(dt) {
    this.t -= dt;
    if (this.t > 0 || !this.game.save || this.game.mode !== 'play') return;
    this.t = 2;
    for (const a of ACHIEVEMENTS) if (a.test && !this.done[a.id]) { try { if (a.test(this.game)) this.unlock(a); } catch (_) { /* nächstes Mal */ } }
  }
}
