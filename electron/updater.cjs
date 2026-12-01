// Otomatik güncelleme.
// - Kurulum (NSIS) sürümü: electron-updater ile GitHub Releases'tan yeni sürümü arka planda indirir;
//   hazır olunca arayüzde "Yeniden başlat ve güncelle" görünür (kapatırken de kurulur).
// - Taşınabilir (portable) sürüm kendini değiştiremez: en son sürümü denetler, varsa indirme bağlantısı gösterir.
const { app, ipcMain, net, shell } = require('electron');
const { portableInfo } = require('./update-core.cjs');

const OWNER = 'kocogluberk';
const REPO = 'Berk99';
const CHECK_EVERY = 6 * 60 * 60 * 1000;

let getWin = () => null;
let status = { state: 'idle' };
let updater = null;
let portableLink = null;

const isPortable = () => !!process.env.PORTABLE_EXECUTABLE_DIR;

function emit(s) {
  status = { ...s, current: app.getVersion(), portable: isPortable() };
  getWin()?.webContents.send('update:status', status);
}

async function checkPortable() {
  emit({ state: 'checking' });
  try {
    const res = await net.fetch(`https://api.github.com/repos/${OWNER}/${REPO}/releases/latest`, {
      headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'Devre3B-updater' },
    });
    if (res.status === 404) return emit({ state: 'none' });
    if (!res.ok) throw new Error(`GitHub yanıtı ${res.status}`);
    const info = portableInfo(await res.json(), app.getVersion());
    if (!info) return emit({ state: 'none' });
    portableLink = info.download || info.page;
    emit({ state: 'available-portable', version: info.version, notes: info.notes, size: info.size });
  } catch (e) {
    emit({ state: 'error', message: `Güncelleme denetlenemedi: ${e.message}` });
  }
}

function setupInstaller() {
  const { autoUpdater } = require('electron-updater');
  updater = autoUpdater;
  autoUpdater.autoDownload = true;
  autoUpdater.autoInstallOnAppQuit = true;
  autoUpdater.allowPrerelease = false;
  autoUpdater.logger = null;
  autoUpdater.on('checking-for-update', () => emit({ state: 'checking' }));
  autoUpdater.on('update-not-available', () => emit({ state: 'none' }));
  autoUpdater.on('update-available', (i) => emit({ state: 'downloading', version: i.version, percent: 0 }));
  autoUpdater.on('download-progress', (p) => emit({ state: 'downloading', version: status.version, percent: Math.round(p.percent || 0) }));
  autoUpdater.on('update-downloaded', (i) => emit({ state: 'ready', version: i.version, notes: typeof i.releaseNotes === 'string' ? i.releaseNotes.slice(0, 2000) : '' }));
  autoUpdater.on('error', (e) => emit({ state: 'error', message: `Güncelleme hatası: ${String(e?.message || e).split('\n')[0]}` }));
}

async function check() {
  if (!app.isPackaged) return emit({ state: 'disabled', message: 'Geliştirme sürümünde güncelleme denetlenmez.' });
  if (isPortable()) return checkPortable();
  try {
    await updater.checkForUpdates();
  } catch (e) {
    emit({ state: 'error', message: `Güncelleme denetlenemedi: ${String(e?.message || e).split('\n')[0]}` });
  }
}

function register(winGetter) {
  getWin = winGetter;
  if (app.isPackaged && !isPortable()) setupInstaller();
  ipcMain.handle('update:status', () => ({ ...status, current: app.getVersion(), portable: isPortable() }));
  ipcMain.handle('update:check', () => check().then(() => status));
  ipcMain.handle('update:install', () => {
    if (status.state === 'ready' && updater) {
      // pencereler kapanırken yükleyici sessizce çalışır ve uygulama yeniden açılır
      setImmediate(() => updater.quitAndInstall(true, true));
      return true;
    }
    if (status.state === 'available-portable' && portableLink) {
      shell.openExternal(portableLink);
      return true;
    }
    return false;
  });
  if (app.isPackaged) {
    setTimeout(check, 8000);
    setInterval(check, CHECK_EVERY).unref?.();
  }
}

module.exports = { register, check };
