// Die Lobby-Uhr: startet bei 03:33, jede Ziffer stellt sie 12 Minuten vor.
import { CLOCK_START_MIN, CLOCK_STEP_MIN } from '../config.js';

export function clockMinutes(save) {
  return CLOCK_START_MIN + save.clockDigits.length * CLOCK_STEP_MIN;
}

export function insertDigit(save) {
  const d = save.carrying;
  if (!d || save.clockDigits.includes(d)) return null;
  save.clockDigits.push(d);
  save.clockDigits.sort((a, b) => a - b);
  save.carrying = null;
  return d;
}
