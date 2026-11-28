// Echte Zeit: Heartbeat für die Auschecken-Regel (8 Stunden Pause) und Ortszeit.
export const CHECKOUT_PAUSE_MS = 8 * 60 * 60 * 1000;

// Muss beim Laden VOR dem ersten Heartbeat laufen.
export function checkCheckout(save, now = Date.now()) {
  if (save.room13SeenAt && !save.checkoutUnlocked && now - save.lastSeen >= CHECKOUT_PAUSE_MS) {
    save.checkoutUnlocked = true;
  }
  return save.checkoutUnlocked;
}

export function startHeartbeat(getSave, write) {
  const beat = () => {
    const s = getSave();
    if (!s) return;
    s.lastSeen = Date.now();
    write(s);
  };
  const id = setInterval(beat, 30000);
  document.addEventListener('visibilitychange', beat);
  window.addEventListener('beforeunload', beat);
  return () => clearInterval(id);
}

export function localHHMM(d = new Date()) {
  return d.getHours() * 60 + d.getMinutes();
}

export function formatClock(min) {
  const h = Math.floor(min / 60) % 24, m = min % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}
