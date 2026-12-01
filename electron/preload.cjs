// Arayüze yalnızca gerekli, güvenli API'leri açar.
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('devre', {
  saveCircuit: (json) => ipcRenderer.invoke('circuit:save', json),
  openCircuit: () => ipcRenderer.invoke('circuit:open'),
  saveFile: (opts) => ipcRenderer.invoke('file:save', opts),
  htmlToPdf: (html) => ipcRenderer.invoke('pdf:fromHTML', html),
  onMenu: (cb) => ipcRenderer.on('menu', (_e, action) => cb(action)),
  // fotoğraftan devre tanıma (kullanıcının kendi Anthropic API anahtarıyla)
  vision: {
    hasKey: () => ipcRenderer.invoke('vision:hasKey'),
    setKey: (key) => ipcRenderer.invoke('vision:setKey', key),
    clearKey: () => ipcRenderer.invoke('vision:clearKey'),
    recognize: (req) => ipcRenderer.invoke('vision:recognize', req),
  },
  // otomatik güncelleme
  update: {
    status: () => ipcRenderer.invoke('update:status'),
    check: () => ipcRenderer.invoke('update:check'),
    install: () => ipcRenderer.invoke('update:install'),
    onStatus: (cb) => {
      const h = (_e, s) => cb(s);
      ipcRenderer.on('update:status', h);
      return () => ipcRenderer.removeListener('update:status', h);
    },
  },
  // gerçek Arduino'ya yükleme (arduino-cli)
  arduino: {
    status: () => ipcRenderer.invoke('arduino:status'),
    setup: () => ipcRenderer.invoke('arduino:setup'),
    ports: () => ipcRenderer.invoke('arduino:ports'),
    upload: (opts) => ipcRenderer.invoke('arduino:upload', opts),
    monitorStart: (opts) => ipcRenderer.invoke('arduino:monitor-start', opts),
    monitorSend: (text) => ipcRenderer.invoke('arduino:monitor-send', text),
    monitorStop: () => ipcRenderer.invoke('arduino:monitor-stop'),
    onLog: (cb) => {
      const h = (_e, l) => cb(l);
      ipcRenderer.on('arduino:log', h);
      return () => ipcRenderer.removeListener('arduino:log', h);
    },
    onSerial: (cb) => {
      const h = (_e, l) => cb(l);
      const end = () => cb(null);
      ipcRenderer.on('arduino:serial', h);
      ipcRenderer.on('arduino:serial-end', end);
      return () => {
        ipcRenderer.removeListener('arduino:serial', h);
        ipcRenderer.removeListener('arduino:serial-end', end);
      };
    },
  },
});
