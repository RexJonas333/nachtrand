// Desktop-Fassung (Electron) oder Browser? Im Desktop-Programm stellt preload.cjs window.nachtrandNative bereit.
export const native = typeof window !== 'undefined' && window.nachtrandNative ? window.nachtrandNative : null;
let info = null;
// Einmal beim Start: Version, Steam-Nutzer, und ob Steam uns mit einer Einladung gestartet hat
export function nativeInfo() {
  if (!native) return null;
  if (!info) { try { info = native.info(); } catch (_) { info = {}; } }
  return info;
}
export const hasSteam = () => !!(nativeInfo() && nativeInfo().steam);
