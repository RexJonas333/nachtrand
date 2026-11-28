// Fähigkeiten. Phase 2: Schweben (nach Zimmer 2).
export const ABILITIES = {
  float: { name: 'Schweben', cost: 1 }, // Klarheit pro Sekunde
  blink: { name: 'Blinzeln', cost: 4 },  // Klarheit pro Sprung
  rewind: { name: 'Zurückspulen', cost: 8 },
  talk: { name: 'Mit Dingen reden', cost: 0 },
};

export function hasAbility(save, id) {
  return !!(save.abilities && save.abilities[id]);
}

export function unlockAbility(save, id) {
  if (hasAbility(save, id)) return false;
  save.abilities[id] = Date.now();
  return true;
}
