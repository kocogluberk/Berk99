// Arayüze yalnızca gerekli, güvenli API'leri açar.
const { contextBridge, ipcRenderer } = require('electron');

let chatId = null; // süren asistan isteği (iptal için)

contextBridge.exposeInMainWorld('devre', {
  saveCircuit: (json) => ipcRenderer.invoke('circuit:save', json),
  openCircuit: () => ipcRenderer.invoke('circuit:open'),
  saveFile: (opts) => ipcRenderer.invoke('file:save', opts),
  htmlToPdf: (html, opts) => ipcRenderer.invoke('pdf:fromHTML', html, opts),
  printHtml: (html, opts) => ipcRenderer.invoke('print:fromHTML', html, opts),
  // içerik paketi (videolar, PDF'ler, dokular)
  content: {
    base: 'arcyra-content://pack/',
    openFile: (rel) => ipcRenderer.invoke('content:openFile', rel),
  },
  onMenu: (cb) => ipcRenderer.on('menu', (_e, action) => cb(action)),
  // fotoğraftan devre tanıma (kullanıcının kendi Anthropic API anahtarıyla)
  vision: {
    hasKey: () => ipcRenderer.invoke('vision:hasKey'),
    setKey: (key) => ipcRenderer.invoke('vision:setKey', key),
    clearKey: () => ipcRenderer.invoke('vision:clearKey'),
    recognize: (req) => ipcRenderer.invoke('vision:recognize', req),
  },
  // yapay zekâ asistanı (aynı anahtar; yanıt metni parça parça gelir)
  assistant: {
    hasKey: () => ipcRenderer.invoke('assistant:hasKey'),
    chat: async (body, onDelta) => {
      const id = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
      const h = (_e, d) => {
        if (d?.id === id) onDelta?.(d.text);
      };
      ipcRenderer.on('assistant:delta', h);
      chatId = id;
      try {
        return await ipcRenderer.invoke('assistant:chat', { id, body });
      } finally {
        ipcRenderer.removeListener('assistant:delta', h);
        if (chatId === id) chatId = null;
      }
    },
    cancel: () => (chatId ? ipcRenderer.invoke('assistant:cancel', chatId) : Promise.resolve(false)),
  },
  // Google hesabı ve Drive (yetki anahtarı ana süreçte kalır)
  google: {
    configure: (cfg) => ipcRenderer.invoke('google:configure', cfg),
    saveClient: (c) => ipcRenderer.invoke('google:saveClient', c),
    forgetClient: () => ipcRenderer.invoke('google:forgetClient'),
    status: () => ipcRenderer.invoke('google:status'),
    signIn: () => ipcRenderer.invoke('google:signIn'),
    cancel: () => ipcRenderer.invoke('google:cancel'),
    signOut: () => ipcRenderer.invoke('google:signOut'),
    request: (req) => ipcRenderer.invoke('google:request', req),
  },
  // kurulu ngspice ile sonuç doğrulama
  ngspice: {
    find: () => ipcRenderer.invoke('ngspice:find'),
    run: (req) => ipcRenderer.invoke('ngspice:run', req),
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
