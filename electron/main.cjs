// Nachtrand als Desktop-Programm (Electron). Startet das Spiel in einem eigenen Fenster,
// bindet Steam an (wenn Steam läuft) und speichert den Spielstand als Datei und in der Steam Cloud.
const { app, BrowserWindow, protocol, net, ipcMain, Menu, screen } = require('electron');
const path = require('path');
const fs = require('fs');
const url = require('url');
const steam = require('./steam.cjs');

const ROOT = path.join(__dirname, '..');
const SAVE_DIR = () => path.join(app.getPath('userData'), 'spielstand');
const SAVE_FILE = () => path.join(SAVE_DIR(), 'nachtrand.json');
const CLOUD_NAME = 'nachtrand.json';

// Eigenes Schema statt file://: ES-Module, Speicher und WebGL verhalten sich wie im Browser
protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } }]);

// Nur eine Instanz. Ein zweiter Start (z. B. „Spiel beitreten“ aus Steam) gibt seine Argumente weiter.
if (!app.requestSingleInstanceLock()) { app.quit(); process.exit(0); }

let win = null;
let pendingLobby = lobbyFromArgs(process.argv);

function lobbyFromArgs(argv) {
  const i = argv.indexOf('+connect_lobby');
  return i >= 0 && argv[i + 1] ? argv[i + 1] : null;
}

// ---------- Spielstand: Datei plus Steam Cloud, der neuere gewinnt ----------
function readSave() {
  let local = null, cloud = null;
  try { local = fs.readFileSync(SAVE_FILE(), 'utf8'); } catch (_) { /* noch keiner */ }
  cloud = steam.cloudRead(CLOUD_NAME);
  const t = (s) => { try { return JSON.parse(s).savedAt || 0; } catch (_) { return -1; } };
  if (local && cloud) return t(cloud) > t(local) ? cloud : local;
  return local || cloud || null;
}
function writeSave(json) {
  try {
    fs.mkdirSync(SAVE_DIR(), { recursive: true });
    const tmp = SAVE_FILE() + '.tmp';
    fs.writeFileSync(tmp, json);
    fs.renameSync(tmp, SAVE_FILE());       // nie halb geschrieben
  } catch (e) { console.error('Speichern fehlgeschlagen', e); }
  steam.cloudWrite(CLOUD_NAME, json);
}

function createWindow() {
  const { width, height } = screen.getPrimaryDisplay().workAreaSize;
  win = new BrowserWindow({
    width: Math.min(1600, width), height: Math.min(900, height), minWidth: 960, minHeight: 540,
    backgroundColor: '#07050a', title: 'Nachtrand', show: false,
    icon: path.join(ROOT, 'assets', 'icon.png'),
    webPreferences: { preload: path.join(__dirname, 'preload.cjs'), contextIsolation: true, nodeIntegration: false, backgroundThrottling: false },
  });
  Menu.setApplicationMenu(null);
  win.once('ready-to-show', () => win.show());
  win.loadURL('app://nachtrand/index.html');
  win.on('closed', () => { win = null; });
  steam.onPacket((from, data) => { if (win) win.webContents.send('steam:packet', { from, data }); });
  steam.onLobbyJoinRequest((lobby) => { if (win) win.webContents.send('steam:joinLobby', lobby); });
}

app.whenReady().then(() => {
  // Dateien des Spiels über app://nachtrand/… ausliefern (nur aus dem Spielordner)
  protocol.handle('app', (req) => {
    const p = decodeURIComponent(new URL(req.url).pathname);
    const file = path.normalize(path.join(ROOT, p));
    if (!file.startsWith(ROOT)) return new Response('Verboten', { status: 403 });
    return net.fetch(url.pathToFileURL(file).toString());
  });

  ipcMain.on('save:read', (e) => { e.returnValue = readSave(); });
  ipcMain.on('save:write', (e, json) => writeSave(json));
  ipcMain.on('app:quit', () => app.quit());
  ipcMain.on('app:fullscreen', (e, on) => { if (win) win.setFullScreen(!!on); });
  ipcMain.on('app:info', (e) => { e.returnValue = { version: app.getVersion(), steam: steam.info(), pendingLobby }; pendingLobby = null; });
  ipcMain.on('steam:achievement', (e, id) => steam.achievement(id));
  ipcMain.on('steam:presence', (e, key, value) => steam.presence(key, value));
  ipcMain.handle('steam:createLobby', () => steam.createLobby());
  ipcMain.handle('steam:joinLobby', (e, id) => steam.joinLobby(id));
  ipcMain.on('steam:leaveLobby', () => steam.leaveLobby());
  ipcMain.on('steam:invite', () => steam.invite());
  ipcMain.on('steam:send', (e, to, data, reliable) => steam.send(to, data, reliable));
  ipcMain.on('steam:broadcast', (e, data, reliable) => steam.broadcast(data, reliable));

  createWindow();
});

app.on('second-instance', (e, argv) => {
  const lobby = lobbyFromArgs(argv);
  if (win) { if (win.isMinimized()) win.restore(); win.focus(); if (lobby) win.webContents.send('steam:joinLobby', lobby); }
});
app.on('window-all-closed', () => { steam.shutdown(); app.quit(); });

steam.init();
// Steam-Overlay (Umschalt+Tab) im Electron-Fenster
steam.enableOverlay();
