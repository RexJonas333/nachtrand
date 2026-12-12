// Kern-Schicht: der gemeinsame Weltzustand.
// Der Spielstand hat zwei Teile. Der Weltteil gilt für alle Spieler einer geteilten Nacht
// (Nacht, Tiefe, Ziffern, Fundstücke, Schalter). Der persönliche Teil gehört jedem selbst
// (Gegenstand in der Hand, getragene Ziffer, Schlafsand, Einstellungen, Statistik).
// Diese Datei kennt keine Darstellung. Sie wird von Netzcode, Tests und Spielstand benutzt.

export const WORLD_KEYS = [
  'seed', 'nights', 'run', 'depth', 'maxDepth', 'digitMap', 'curLaw', 'lastLaw',
  'clockDigits', 'items', 'lore', 'quests', 'flags', 'upgrades', 'abilities',
  'returned', 'returnDigit', 'checkoutUnlocked', 'clockOffset', 'deepBest',
];

// Werte, die nur der Gastgeber setzt. Ein Gast kann sie nicht ändern.
const HOST_ONLY = new Set(['seed', 'nights', 'run', 'depth', 'maxDepth', 'digitMap', 'curLaw', 'lastLaw', 'clockOffset']);

const clone = (v) => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));
const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);

// Kopie des Weltteils
export function worldSnapshot(save) {
  const w = {};
  for (const k of WORLD_KEYS) if (save[k] !== undefined) w[k] = clone(save[k]);
  return w;
}

// Unterschied zweier Zustände als Liste von [Pfad, Wert]. Wert undefined heißt: entfernen.
// Listen gelten als ein Wert.
export function diff(a, b, path = [], out = []) {
  if (isObj(a) && isObj(b)) {
    for (const k of Object.keys(b)) diff(a[k], b[k], path.concat(k), out);
    for (const k of Object.keys(a)) if (!(k in b)) out.push([path.concat(k), undefined]);
    return out;
  }
  if (JSON.stringify(a) !== JSON.stringify(b)) out.push([path, clone(b)]);
  return out;
}

// Änderungen einspielen
export function applyPatch(target, patch) {
  for (const [path, value] of patch) {
    if (!path.length) continue;
    let o = target;
    for (let i = 0; i < path.length - 1; i++) {
      if (!isObj(o[path[i]])) o[path[i]] = {};
      o = o[path[i]];
    }
    const last = path[path.length - 1];
    if (value === undefined) delete o[last];
    else o[last] = clone(value);
  }
  return target;
}

// Gast schickt Änderungen. Der Gastgeber nimmt nur an, was ein Gast ändern darf,
// und gibt Fortschritt nie zurück (gefunden bleibt gefunden, eingesetzt bleibt eingesetzt).
export function filterGuestPatch(hostSave, patch) {
  const ok = [];
  for (const [path, value] of patch) {
    const top = path[0];
    if (!WORLD_KEYS.includes(top) || HOST_ONLY.has(top)) continue;
    if (value === undefined && (top === 'items' || top === 'lore' || top === 'abilities' || top === 'upgrades')) continue;
    if (top === 'clockDigits') {
      // Ziffern: Vereinigung, damit niemand eine Ziffer des anderen herausnimmt
      const merged = [...new Set([...(hostSave.clockDigits || []), ...(value || [])])].sort((x, y) => x - y);
      ok.push([['clockDigits'], merged]);
      continue;
    }
    ok.push([path, value]);
  }
  return ok;
}

// Fortschritt eines Gastes in seinen eigenen Spielstand übernehmen (Fundstücke, Lore, Fähigkeiten)
export function mergeProgress(own, world) {
  for (const k of ['items', 'lore', 'abilities']) {
    own[k] = own[k] || {};
    for (const [id, v] of Object.entries(world[k] || {})) if (!own[k][id]) own[k][id] = v;
  }
  return own;
}
