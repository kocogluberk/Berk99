// Electron ana süreci: Arcyra masaüstü penceresi, menü ve dosya kaydet/aç.
const { app, BrowserWindow, Menu, dialog, ipcMain, shell, protocol, net } = require('electron');
const { pathToFileURL } = require('node:url');
const fs = require('node:fs/promises');
const path = require('node:path');

const DEV_URL = process.env.VITE_DEV_SERVER_URL;
const isDev = !!DEV_URL;
const FILE_FILTERS = [
  { name: 'Devre dosyası', extensions: ['devre'] },
  { name: 'JSON', extensions: ['json'] },
];

let win = null;

// Ekran kartı sürücüsü engelli/eski bilgisayarlarda ve sanal makinelerde 3B sahne (WebGL) yazılımsal
// çiziciye (SwiftShader) düşebilsin. Yeni Chromium sürümleri bu geri düşüşü kendiliğinden yapmıyor.
app.commandLine.appendSwitch('enable-unsafe-swiftshader');

// İçerik paketi (videolar, PDF'ler, dokular): resources/content altında; arayüz arcyra-content://pack/… ile okur.
const CONTENT_DIR = app.isPackaged ? path.join(process.resourcesPath, 'content') : path.join(__dirname, '..', 'content');
protocol.registerSchemesAsPrivileged([
  { scheme: 'arcyra-content', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true, corsEnabled: true } },
]);

/** İçerik paketindeki göreli yolu güvenle mutlak yola çevirir (klasör dışına çıkılamaz). */
function contentPath(rel) {
  const p = path.resolve(CONTENT_DIR, decodeURIComponent(String(rel || '')).replace(/^[/\\]+/, ''));
  return p === CONTENT_DIR || p.startsWith(CONTENT_DIR + path.sep) ? p : null;
}

function registerContent() {
  protocol.handle('arcyra-content', async (req) => {
    const u = new URL(req.url);
    const p = contentPath(u.pathname);
    if (!p) return new Response('yasak', { status: 403 });
    // Range istekleri (video ileri sarma) net.fetch ile file:// üzerinden desteklenir
    const res = await net.fetch(pathToFileURL(p).toString(), { headers: req.headers });
    // WebGL dokuları crossOrigin=anonymous ile istenir: izin başlığı olmazsa resim tuvale işlenemez
    const h = new Headers(res.headers);
    h.set('Access-Control-Allow-Origin', '*');
    return new Response(res.body, { status: res.status, statusText: res.statusText, headers: h });
  });
  ipcMain.handle('content:openFile', async (_e, rel) => {
    const p = contentPath(rel);
    if (!p) return false;
    try {
      await fs.access(p);
    } catch {
      return false;
    }
    return (await shell.openPath(p)) === '';
  });
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (win) {
      if (win.isMinimized()) win.restore();
      win.focus();
    }
  });
  app.whenReady().then(() => {
    registerContent();
    registerIpc();
    createWindow();
  });
  app.on('window-all-closed', () => app.quit());
}

function createWindow() {
  win = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1000,
    minHeight: 650,
    title: 'Arcyra',
    backgroundColor: '#10122a',
    show: false,
    icon: path.join(__dirname, '..', 'build', 'icon.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      // simge durumundayken/gizliyken zamanlayıcılar ve çizim döngüsü yavaşlasın (pil); sahne ayrıca kendi döngüsünü durdurur
      backgroundThrottling: true,
    },
  });

  win.once('ready-to-show', () => win.show());
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:/.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (e, url) => {
    if (url !== win.webContents.getURL()) e.preventDefault();
  });

  if (isDev) win.loadURL(DEV_URL);
  else win.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));

  Menu.setApplicationMenu(buildMenu());
}

function send(channel) {
  win?.webContents.send('menu', channel);
}

function buildMenu() {
  const viewItems = [
    { label: 'Görünümü sığdır', accelerator: 'F', registerAccelerator: false, click: () => send('fit') },
    { type: 'separator' },
    { label: 'Yakınlaştır', role: 'zoomIn' },
    { label: 'Uzaklaştır', role: 'zoomOut' },
    { label: 'Gerçek boyut', role: 'resetZoom' },
    { type: 'separator' },
    { label: 'Tam ekran', role: 'togglefullscreen', accelerator: 'F11' },
  ];
  if (isDev) viewItems.push({ type: 'separator' }, { label: 'Geliştirici araçları', role: 'toggleDevTools' }, { label: 'Yeniden yükle', role: 'reload' });

  return Menu.buildFromTemplate([
    {
      label: 'Dosya',
      submenu: [
        { label: 'Devre aç…', accelerator: 'CmdOrCtrl+O', click: () => send('open') },
        { label: 'Devreyi kaydet…', accelerator: 'CmdOrCtrl+S', click: () => send('save') },
        { type: 'separator' },
        { label: 'Şemayı SVG olarak dışa aktar…', click: () => send('export-svg') },
        { label: 'Şemayı PDF olarak dışa aktar…', click: () => send('export-pdf') },
        { label: 'SPICE netlist (.cir) dışa aktar…', click: () => send('export-spice') },
        { label: 'PCB tasarla (Gerber)…', click: () => send('export-pcb') },
        { type: 'separator' },
        { label: 'Çıkış', role: 'quit', accelerator: 'Alt+F4' },
      ],
    },
    { label: 'Görünüm', submenu: viewItems },
    {
      label: 'Yardım',
      submenu: [
        {
          label: 'Güncellemeleri denetle',
          click: () => {
            send('check-update');
            require('./updater.cjs').check();
          },
        },
        { type: 'separator' },
        {
          label: 'Hakkında',
          click: () =>
            dialog.showMessageBox(win, {
              type: 'info',
              title: 'Arcyra hakkında',
              message: `Arcyra ${app.getVersion()} — 3B devre atölyesi`,
              detail:
                'Girilen bilgilere göre elektrik devresi oluşturan ve 3B olarak etkileşime izin veren program.\n\nHesaplamalar düğüm gerilimi yöntemiyle (Ohm ve Kirchhoff yasaları) yapılır.',
            }),
        },
      ],
    },
  ]);
}

function registerIpc() {
  require('./arduino.cjs').register(() => win);
  require('./vision.cjs').register();
  require('./assistant.cjs').register();
  require('./updater.cjs').register(() => win);
  require('./google.cjs').register();
  require('./ngspice.cjs').register();
  ipcMain.handle('circuit:save', async (_e, json) => {
    if (typeof json !== 'string') throw new Error('Geçersiz veri');
    const { canceled, filePath } = await dialog.showSaveDialog(win, {
      title: 'Devreyi kaydet',
      defaultPath: 'devre.devre',
      filters: FILE_FILTERS,
    });
    if (canceled || !filePath) return { canceled: true };
    await fs.writeFile(filePath, json, 'utf8');
    return { canceled: false, filePath };
  });

  ipcMain.handle('file:save', async (_e, opts) => {
    if (!opts || typeof opts.data !== 'string' || typeof opts.defaultPath !== 'string') throw new Error('Geçersiz veri');
    const filters = Array.isArray(opts.filters) ? opts.filters : [];
    const { canceled, filePath } = await dialog.showSaveDialog(win, { title: opts.title || 'Kaydet', defaultPath: opts.defaultPath, filters });
    if (canceled || !filePath) return { canceled: true };
    const buf = opts.encoding === 'base64' ? Buffer.from(opts.data, 'base64') : Buffer.from(opts.data, 'utf8');
    await fs.writeFile(filePath, buf);
    return { canceled: false, filePath };
  });

  // Şema PDF'i: gizli pencerede HTML'i yükleyip yazdır
  ipcMain.handle('pdf:fromHTML', async (_e, html, opts) => {
    if (typeof html !== 'string' || html.length > 20 * 1024 * 1024) throw new Error('Geçersiz veri');
    const pw = new BrowserWindow({ show: false, webPreferences: { javascript: false, sandbox: true } });
    try {
      await pw.loadURL(`data:text/html;charset=utf-8;base64,${Buffer.from(html, 'utf8').toString('base64')}`);
      const pdf = await pw.webContents.printToPDF(
        opts?.css // sayfa ölçüsü ve kenar boşluğu belgenin @page kuralından
          ? { printBackground: true, preferCSSPageSize: true, margins: { marginType: 'none' } }
          : { landscape: true, printBackground: true, pageSize: 'A4', margins: { marginType: 'default' } },
      );
      return pdf.toString('base64');
    } finally {
      pw.destroy();
    }
  });

  // Grafik yazdırma: sistemin yazıcı penceresi
  ipcMain.handle('print:fromHTML', async (_e, html, opts) => {
    if (typeof html !== 'string' || html.length > 20 * 1024 * 1024) throw new Error('Geçersiz veri');
    const pageSize = ['A4', 'A3', 'Letter'].includes(opts?.paper) ? opts.paper : 'A4';
    const pw = new BrowserWindow({ show: false, webPreferences: { javascript: false, sandbox: true } });
    try {
      await pw.loadURL(`data:text/html;charset=utf-8;base64,${Buffer.from(html, 'utf8').toString('base64')}`);
      return await new Promise((resolve) => {
        pw.webContents.print({ silent: false, printBackground: true, landscape: !!opts?.landscape, pageSize, margins: { marginType: 'none' } }, (ok, reason) => {
          // yazıcı penceresini kapatmak hata değildir
          resolve(ok || /cancel/i.test(reason || '') ? {} : { error: reason || 'print' });
        });
      });
    } finally {
      pw.destroy();
    }
  });

  ipcMain.handle('circuit:open', async () => {
    const { canceled, filePaths } = await dialog.showOpenDialog(win, {
      title: 'Devre aç',
      properties: ['openFile'],
      filters: FILE_FILTERS,
    });
    if (canceled || !filePaths?.length) return { canceled: true };
    const stat = await fs.stat(filePaths[0]);
    if (stat.size > 5 * 1024 * 1024) throw new Error('Dosya çok büyük');
    const content = await fs.readFile(filePaths[0], 'utf8');
    return { canceled: false, filePath: filePaths[0], content };
  });
}
