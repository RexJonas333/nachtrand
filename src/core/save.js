// Spielstand in localStorage, mit Versionsnummer und Migration.
// Wenn localStorage nicht verfügbar ist, läuft das Spiel mit einem Spielstand im Speicher weiter.
import { SAVE_KEY, SAVE_VERSION } from '../config.js';

let memoryFallback = null;

export function defaultSave() {
  return {
    version: SAVE_VERSION,
    created: Date.now(),
    seed: Math.floor(Math.random() * 1e9),
    heldItem: null,
    clockDigits: [],       // eingesetzte Ziffern
    carrying: null,        // Ziffer, die gerade getragen wird
    items: {},             // id -> Zeitpunkt des Fundes
    lore: {},              // id -> true
    sand: 0,
    quests: {},
    flags: {},
    nights: 0,
    playTime: 0,
    returns: 0,
    room13SeenAt: null,
    lastSeen: Date.now(),
    checkoutUnlocked: false,
    upgrades: {},
    abilities: {},
    stats: { sandTotal: 0, visits: {} },
    lastLaw: null,
    clockOffset: 0,
    returnDigit: null,
    returned: {},
    settings: { sens: 1, fov: 80, music: 0.7, sfx: 0.8, reduceMotion: false, quality: 'mittel', grusel: 'normal', flashProtect: false, keys: {}, padSens: 1, invertY: false, toggleRun: false, captions: false, uiScale: 1, contrast: false },
  };
}

export function migrate(s) {
  const d = defaultSave();
  if (!s || typeof s !== 'object') return d;
  // Version 0 → 1: nichts zu tun außer fehlende Felder ergänzen
  const out = { ...d, ...s };
  out.settings = { ...d.settings, ...(s.settings || {}) };
  out.stats = { ...d.stats, ...(s.stats || {}) };
  out.version = SAVE_VERSION;
  return out;
}

export function loadSave() {
  // Desktop: Datei im Benutzerordner (und Steam Cloud). Fällt auf den Browser-Speicher zurück.
  try {
    const n = typeof window !== 'undefined' && window.nachtrandNative;
    if (n) { const raw = n.readSave(); if (raw) return migrate(JSON.parse(raw)); }
  } catch (e) { /* weiter mit dem Browser-Speicher */ }
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return memoryFallback ? migrate(memoryFallback) : null;
    return migrate(JSON.parse(raw));
  } catch (e) {
    return memoryFallback ? migrate(memoryFallback) : null;
  }
}

export function writeSave(s) {
  memoryFallback = s;
  s.savedAt = Date.now();
  try {
    const n = typeof window !== 'undefined' && window.nachtrandNative;
    if (n) n.writeSave(JSON.stringify(s));
  } catch (e) { /* weiter */ }
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(s));
    return true;
  } catch (e) {
    return false;
  }
}

export function clearSave() {
  memoryFallback = null;
  try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* egal */ }
}
