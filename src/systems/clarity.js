// Klarheit: sinkt im Traum langsam. Bei 0 wacht man in der Lobby auf. Kein Scheitern.
import { CLARITY } from '../config.js';

export class Clarity {
  constructor() {
    this.max = CLARITY.max;
    this.value = this.max;
    this.drain = CLARITY.drain;
  }
  reset() { this.value = this.max; }
  add(v) { this.value = Math.min(this.max, this.value + v); }
  spend(v) {
    if (this.value < v) return false;
    this.value -= v;
    return true;
  }
  // Gibt true zurück, wenn die Klarheit gerade aufgebraucht wurde
  update(dt) {
    if (this.value <= 0) return false;
    this.value = Math.max(0, this.value - this.drain * dt);
    return this.value <= 0;
  }
  get ratio() { return this.value / this.max; }
}
