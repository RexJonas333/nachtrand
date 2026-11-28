// Nacht-Ablauf: Lobby → Flur → Zimmer → Aufwachen → Lobby.
// Phase 1: nur Zimmer 1 ist freigeschaltet. Das Türen-Ziehen per Seed folgt in Phase 2.
import { mulberry32, nightSeed } from '../core/rng.js';

export function roomAvailable(save, roomsData, i) {
  const room = roomsData.rooms[String(i)];
  if (!room || !room.available) return false;
  return i === 1 || save.clockDigits.includes(i - 1);
}

export function nightRandom(save) {
  return mulberry32(nightSeed(save.seed, save.nights));
}

export function lockedDoorLine(roomsData, i) {
  const lines = roomsData.lockedDoorLines;
  return lines[(i * 7) % lines.length];
}
