// Arayüze yalnızca gerekli, güvenli API'leri açar.
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('devre', {
  saveCircuit: (json) => ipcRenderer.invoke('circuit:save', json),
  openCircuit: () => ipcRenderer.invoke('circuit:open'),
  onMenu: (cb) => ipcRenderer.on('menu', (_e, action) => cb(action)),
});
