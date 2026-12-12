// Zentrale Einstellungen
export const VERSION = '1.12.0';
// Debug-Menü (F9) nur mit ?debug in der Adresse, z. B. http://localhost:8000/?debug
export const DEBUG = typeof location !== 'undefined' && new URLSearchParams(location.search).has('debug');
export const SAVE_KEY = 'nachtrand.save';
export const SAVE_VERSION = 1;

export const PLAYER = {
  radius: 0.35,
  height: 1.75,
  eye: 1.62,
  walk: 4.2,
  run: 6.6,
  jump: 5.2,
  gravity: 14,
  terminal: 22,
  stepHeight: 0.52,
};

export const CLOCK_START_MIN = 3 * 60 + 33; // 03:33
export const CLOCK_STEP_MIN = 12;
export const CLARITY = { max: 100, drain: 0.2, sandGain: 5 };
export const QUALITY = {
  niedrig: { scale: 0.6, bloom: false, edgeBlur: 0, shadow: 0, ao: 0, wideBloom: false },
  mittel: { scale: 0.85, bloom: true, edgeBlur: 0.5, shadow: 1024, shadowTaps: 8, ao: 0.6, wideBloom: true, fxaa: true },
  hoch: { scale: 1.0, bloom: true, edgeBlur: 0.7, shadow: 2048, shadowTaps: 16, ao: 0.8, wideBloom: true, fxaa: true },
};
