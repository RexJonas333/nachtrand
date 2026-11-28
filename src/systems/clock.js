// Die Lobby-Uhr: startet bei 03:33, jede Ziffer stellt sie 12 Minuten vor.
import { CLOCK_START_MIN, CLOCK_STEP_MIN } from '../config.js';

export function clockMinutes(save) {
  return CLOCK_START_MIN + save.clockDigits.length * CLOCK_STEP_MIN + (save.clockOffset || 0);
}

export function insertDigit(save) {
  const d = save.carrying;
  if (!d || save.clockDigits.includes(d)) return null;
  save.clockDigits.push(d);
  save.clockDigits.sort((a, b) => a - b);
  save.carrying = null;
  if (save.returnDigit === d) save.returnDigit = null;
  return d;
}

// Rückgabe: Ziffer aus der Uhr lösen; sie wird getragen, bis sie im Zimmer zurückliegt
export function takeFromClock(save, d) {
  if (save.carrying || !save.clockDigits.includes(d)) return false;
  save.clockDigits = save.clockDigits.filter((x) => x !== d);
  save.carrying = d;
  save.returnDigit = d;
  return true;
}
