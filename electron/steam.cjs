// Steam-Anbindung über steamworks.js. Alles ist optional: Ohne Steam (oder ohne Bibliothek) läuft das Spiel normal.
// Entwicklung: App-ID aus steam_appid.txt (480 = Steams Testspiel „Spacewar“). Für die Veröffentlichung die eigene App-ID eintragen.
const fs = require('fs');
const path = require('path');

let sw = null, client = null, lobby = null, timer = null;
const packetHandlers = [], joinHandlers = [];

function appId() {
  for (const p of [path.join(process.cwd(), 'steam_appid.txt'), path.join(path.dirname(process.execPath), 'steam_appid.txt'), path.join(__dirname, '..', 'steam_appid.txt')]) {
    try { const n = parseInt(fs.readFileSync(p, 'utf8').trim(), 10); if (n) return n; } catch (_) { /* weiter */ }
  }
  return undefined;
}

function init() {
  try {
    sw = require('steamworks.js');
    client = sw.init(appId());
  } catch (e) {
    console.log('Steam nicht verfügbar:', e.message);
    client = null;
    return false;
  }
  // Pakete abholen, Sitzungen annehmen, Einladungen weiterreichen
  try {
    client.callback.register(sw.SteamCallback.P2PSessionRequest, (v) => {
      // Nur Mitglieder der eigenen Lobby annehmen
      if (lobby && lobby.getMembers().some((m) => m.steamId64 === v.remote)) client.networking.acceptP2PSession(v.remote);
    });
    client.callback.register(sw.SteamCallback.GameLobbyJoinRequested, (v) => { for (const h of joinHandlers) h(String(v.lobby_steam_id)); });
  } catch (e) { console.log('Steam-Rückrufe:', e.message); }
  timer = setInterval(poll, 8);
  return true;
}

function poll() {
  if (!client) return;
  try {
    let size;
    let guard = 0;
    while ((size = client.networking.isP2PPacketAvailable()) > 0 && guard++ < 200) {
      const p = client.networking.readP2PPacket(size);
      const from = String(p.steamId.steamId64);
      const data = p.data.toString('utf8');
      for (const h of packetHandlers) h(from, data);
    }
  } catch (e) { /* nächste Runde */ }
}

const ok = () => !!client;
module.exports = {
  init,
  enableOverlay() { try { if (sw) sw.electronEnableSteamOverlay(); } catch (_) { /* egal */ } },
  info() {
    if (!client) return null;
    try { return { name: client.localplayer.getName(), id: String(client.localplayer.getSteamId().steamId64), appId: client.utils.getAppId(), cloud: client.cloud.isEnabledForApp() }; } catch (_) { return null; }
  },
  achievement(id) { if (ok()) try { client.achievement.activate(id); } catch (_) { /* egal */ } },
  presence(key, value) { if (ok()) try { client.localplayer.setRichPresence(key, value || null); } catch (_) { /* egal */ } },
  cloudRead(name) {
    if (!ok()) return null;
    try { return client.cloud.isEnabledForApp() && client.cloud.fileExists(name) ? client.cloud.readFile(name) : null; } catch (_) { return null; }
  },
  cloudWrite(name, content) { if (ok()) try { if (client.cloud.isEnabledForApp()) client.cloud.writeFile(name, content); } catch (_) { /* egal */ } },

  // ---------- Mehrspieler über Steam ----------
  async createLobby() {
    if (!ok()) return null;
    lobby = await client.matchmaking.createLobby(1 /* nur Freunde */, 4);
    lobby.setData('spiel', 'nachtrand');
    client.localplayer.setRichPresence('connect', '+connect_lobby ' + String(lobby.id));
    return { id: String(lobby.id), owner: String(lobby.getOwner().steamId64) };
  },
  async joinLobby(id) {
    if (!ok()) return null;
    lobby = await client.matchmaking.joinLobby(BigInt(id));
    return { id: String(lobby.id), owner: String(lobby.getOwner().steamId64) };
  },
  leaveLobby() { if (lobby) try { lobby.leave(); } catch (_) { /* egal */ } lobby = null; if (ok()) client.localplayer.setRichPresence('connect', null); },
  invite() { if (lobby) try { lobby.openInviteDialog(); } catch (_) { /* egal */ } },
  send(to, data, reliable) {
    if (!ok()) return;
    try { client.networking.sendP2PPacket(BigInt(to), reliable ? 2 : 1, Buffer.from(data, 'utf8')); } catch (_) { /* egal */ }
  },
  broadcast(data, reliable) {
    if (!ok() || !lobby) return;
    const me = client.localplayer.getSteamId().steamId64;
    for (const m of lobby.getMembers()) if (m.steamId64 !== me) module.exports.send(String(m.steamId64), data, reliable);
  },
  onPacket(h) { packetHandlers.push(h); },
  onLobbyJoinRequest(h) { joinHandlers.push(h); },
  shutdown() { clearInterval(timer); module.exports.leaveLobby(); },
};
