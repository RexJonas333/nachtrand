// Nacht-Ablauf: Lobby → Flur → Zimmer → Aufwachen → neue Nacht.
// Jede Nacht hat einen Seed aus echtem Datum, Spielstand-Seed und Nacht-Nummer.
// Daraus folgen: welche Flur-Türen wach sind, wohin sie führen, und das Traumgesetz.
import { mulberry32, nightSeed } from '../core/rng.js';

export function roomAvailable(save, roomsData, i, buildable = null) {
  const room = roomsData.rooms[String(i)];
  if (!room || !room.available) return false;
  if (buildable && !buildable.has(i)) return false;
  // Ein Zimmer bleibt offen, sobald es einmal freigeschaltet war (wichtig nach Rückgaben)
  if (save.unlocked && save.unlocked[i]) return true;
  const ok = i === 1 || save.clockDigits.includes(i - 1);
  if (ok) { save.unlocked = save.unlocked || {}; save.unlocked[i] = true; }
  return ok;
}

export function nightRandom(save) {
  return mulberry32(nightSeed(save.seed, save.nights));
}

export function lockedDoorLine(roomsData, i) {
  const lines = roomsData.lockedDoorLines;
  return lines[(i * 7) % lines.length];
}

function shuffle(arr, rand) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Ergebnis: { law, doors: {slot: room}, plates: {slot: text} }
export function computeNight(save, roomsData, lawsData, buildable, doorSlots = 3, extras = {}) {
  const rand = mulberry32(nightSeed(save.seed, save.nights) ^ 0x5bd1e995);
  const unlocked = Object.keys(roomsData.rooms).map(Number).filter((i) => roomAvailable(save, roomsData, i, buildable));
  const missing = unlocked.filter((i) => !save.clockDigits.includes(i) && save.carrying !== i);
  const rest = shuffle(unlocked.filter((i) => !missing.includes(i)), rand);
  const chosen = [...shuffle(missing, rand), ...rest].slice(0, Math.min(doorSlots, unlocked.length));
  const slots = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], rand);
  const doors = {};
  chosen.forEach((room, k) => { doors[slots[k]] = room; });
  // Rückgabe: das Zimmer der getragenen Ziffer bekommt immer eine goldene Tür
  let golden = null;
  if (save.returnDigit) {
    const existing = Object.keys(doors).find((s) => doors[s] === save.returnDigit);
    golden = existing ? Number(existing) : slots.find((s) => !doors[s]);
    doors[golden] = save.returnDigit;
  }
  const absurd = shuffle(roomsData.absurdPlates || ['?'], rand);
  const plates = {};
  for (let s = 1, a = 0; s <= 10; s++) plates[s] = doors[s] ? String(doors[s]) : absurd[a++ % absurd.length];
  // Traumgesetz: nicht zweimal hintereinander, „nichts seltsam“ erst ab der vierten Nacht
  const depth = save.depth || 0;
  const pool = lawsData.laws.filter((l) => l.id !== save.lastLaw && (save.nights >= 3 || l.id !== 'nothingStrange') && (l.minDepth || 0) <= depth);
  const law = pool[Math.floor(rand() * pool.length)];
  // Ab Neuem Spiel+: zwei Gesetze pro Nacht („nichts seltsam“ verträgt keine Gesellschaft)
  let law2 = null;
  if ((save.run || 1) >= 2 && law.id !== 'nothingStrange') {
    const p2 = pool.filter((l) => l.id !== law.id && l.id !== 'nothingStrange');
    law2 = p2[Math.floor(rand() * p2.length)];
  }
  let law3 = null;
  if (law2 && depth >= 4) {
    const p3 = pool.filter((l) => l.id !== law.id && l.id !== law2.id && l.id !== 'nothingStrange');
    law3 = p3[Math.floor(rand() * p3.length)];
  }
  const laws = [law, law2, law3].filter(Boolean);
  // Traumwetter und der wandernde Händler
  const weatherChance = extras.weatherChance ?? 0.15;
  const wr = rand(), wt = rand();
  const weather = wr < weatherChance ? ['pianoRain', 'snowUp', 'lanterns'][Math.floor(wt * 3)] : null;
  const merchant = rand() < 0.1;
  return { law, laws, doors, plates, golden, weather, merchant };
}
