// Brücke zwischen Spiel (Browser-Teil) und Desktop (Electron/Steam). Das Spiel sieht nur window.nachtrandNative.
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('nachtrandNative', {
  info: () => ipcRenderer.sendSync('app:info'),
  readSave: () => ipcRenderer.sendSync('save:read'),
  writeSave: (json) => ipcRenderer.send('save:write', json),
  quit: () => ipcRenderer.send('app:quit'),
  setFullscreen: (on) => ipcRenderer.send('app:fullscreen', on),
  achievement: (id) => ipcRenderer.send('steam:achievement', id),
  presence: (key, value) => ipcRenderer.send('steam:presence', key, value),
  steam: {
    createLobby: () => ipcRenderer.invoke('steam:createLobby'),
    joinLobby: (id) => ipcRenderer.invoke('steam:joinLobby', id),
    leaveLobby: () => ipcRenderer.send('steam:leaveLobby'),
    invite: () => ipcRenderer.send('steam:invite'),
    send: (to, data, reliable) => ipcRenderer.send('steam:send', to, data, reliable),
    broadcast: (data, reliable) => ipcRenderer.send('steam:broadcast', data, reliable),
    onPacket: (fn) => ipcRenderer.on('steam:packet', (e, p) => fn(p.from, p.data)),
    onJoinLobby: (fn) => ipcRenderer.on('steam:joinLobby', (e, id) => fn(id)),
  },
});
