// Gerçek Arduino'ya yükleme: arduino-cli'yi bulur (ya da ilk kullanımda indirir), AVR çekirdeğini ve
// gereken kütüphaneleri kurar, çizimi derleyip seçilen porta yükler, kartın seri çıkışını okur.
// Her şey uygulamanın kendi veri klasöründe tutulur; sistemdeki Arduino kurulumuna dokunulmaz.
const { app, ipcMain, net } = require('electron');
const { spawn } = require('node:child_process');
const fs = require('node:fs/promises');
const fss = require('node:fs');
const path = require('node:path');
const os = require('node:os');

const IS_WIN = process.platform === 'win32';
const EXE = IS_WIN ? 'arduino-cli.exe' : 'arduino-cli';

function dirs() {
  const base = path.join(app.getPath('userData'), 'arduino');
  return { base, bin: path.join(base, 'bin'), data: path.join(base, 'data'), downloads: path.join(base, 'staging'), user: path.join(base, 'user'), sketches: path.join(base, 'sketches') };
}

function downloadUrl() {
  const p = process.platform;
  const arm = process.arch === 'arm64';
  if (p === 'win32') return 'https://downloads.arduino.cc/arduino-cli/arduino-cli_latest_Windows_64bit.zip';
  if (p === 'darwin') return `https://downloads.arduino.cc/arduino-cli/arduino-cli_latest_macOS_${arm ? 'ARM64' : '64bit'}.tar.gz`;
  return `https://downloads.arduino.cc/arduino-cli/arduino-cli_latest_Linux_${arm ? 'ARM64' : '64bit'}.tar.gz`;
}

const exists = (p) => {
  try {
    return !!p && fss.statSync(p).isFile();
  } catch {
    return false;
  }
};

/** Kullanılacak arduino-cli: önce uygulamanın kendi kopyası, sonra Arduino IDE 2'nin içindeki, sonra PATH */
function findCli() {
  const own = path.join(dirs().bin, EXE);
  if (exists(own)) return { path: own, source: 'own' };
  const cands = [];
  if (IS_WIN) {
    const la = process.env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local');
    cands.push(path.join(la, 'Programs', 'Arduino IDE', 'resources', 'app', 'lib', 'backend', 'resources', EXE));
    cands.push(path.join(process.env.ProgramFiles || 'C:\\Program Files', 'Arduino IDE', 'resources', 'app', 'lib', 'backend', 'resources', EXE));
  } else if (process.platform === 'darwin') {
    cands.push('/Applications/Arduino IDE.app/Contents/Resources/app/lib/backend/resources/arduino-cli');
  }
  for (const d of (process.env.PATH || '').split(path.delimiter)) if (d) cands.push(path.join(d, EXE));
  for (const c of cands) if (exists(c)) return { path: c, source: 'system' };
  return null;
}

let win = null;
const log = (line) => win?.webContents.send('arduino:log', String(line));

/** arduino-cli çalıştır; satırları arayüze aktar */
function run(args, { quiet = false, input } = {}) {
  const cli = findCli();
  if (!cli) return Promise.reject(new Error('arduino-cli bulunamadı'));
  const d = dirs();
  const env = { ...process.env, ARDUINO_DIRECTORIES_DATA: d.data, ARDUINO_DIRECTORIES_DOWNLOADS: d.downloads, ARDUINO_DIRECTORIES_USER: d.user, ARDUINO_UPDATER_ENABLE_NOTIFICATION: 'false' };
  return new Promise((resolve, reject) => {
    const p = spawn(cli.path, args, { env, windowsHide: true });
    let out = '';
    let err = '';
    const feed = (chunk, isErr) => {
      const s = chunk.toString();
      if (isErr) err += s;
      else out += s;
      if (!quiet) for (const l of s.split(/\r?\n/)) if (l.trim()) log(l);
    };
    p.stdout.on('data', (c) => feed(c, false));
    p.stderr.on('data', (c) => feed(c, true));
    p.on('error', reject);
    p.on('close', (code) => resolve({ code, out, err }));
    if (input != null) p.stdin.end(input);
  });
}

async function download(url, file) {
  log(`İndiriliyor: ${url}`);
  const res = await net.fetch(url);
  if (!res.ok) throw new Error(`İndirme başarısız (HTTP ${res.status})`);
  const total = Number(res.headers.get('content-length')) || 0;
  const reader = res.body.getReader();
  const chunks = [];
  let got = 0;
  let lastPct = -10;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(Buffer.from(value));
    got += value.length;
    const pct = total ? Math.floor((got / total) * 100) : 0;
    if (total && pct >= lastPct + 10) {
      lastPct = pct;
      log(`  %${pct} (${(got / 1e6).toFixed(1)} MB)`);
    }
  }
  await fs.writeFile(file, Buffer.concat(chunks));
}

function extract(archive, dest) {
  // Windows 10+ ile gelen tar.exe zip'i de açar; olmazsa PowerShell
  return new Promise((resolve, reject) => {
    const p = spawn('tar', ['-xf', archive, '-C', dest], { windowsHide: true });
    p.on('error', () => (IS_WIN ? ps() : reject(new Error('tar bulunamadı'))));
    p.on('close', (code) => (code === 0 ? resolve() : IS_WIN ? ps() : reject(new Error(`Arşiv açılamadı (tar ${code})`))));
    function ps() {
      const q = spawn('powershell', ['-NoProfile', '-NonInteractive', '-Command', `Expand-Archive -LiteralPath '${archive.replace(/'/g, "''")}' -DestinationPath '${dest.replace(/'/g, "''")}' -Force`], { windowsHide: true });
      q.on('error', reject);
      q.on('close', (c) => (c === 0 ? resolve() : reject(new Error(`Arşiv açılamadı (PowerShell ${c})`))));
    }
  });
}

async function coreInstalled(core = 'arduino:avr') {
  if (!findCli()) return false;
  const r = await run(['core', 'list', '--format', 'json'], { quiet: true });
  try {
    const j = JSON.parse(r.out || '{}');
    const list = Array.isArray(j) ? j : j.platforms || [];
    return list.some((p) => (p.id || p.ID) === core);
  } catch {
    return r.out.includes(core);
  }
}

async function ensureSetup(core = 'arduino:avr') {
  const d = dirs();
  for (const k of ['bin', 'data', 'downloads', 'user', 'sketches']) await fs.mkdir(d[k], { recursive: true });
  if (!findCli()) {
    const url = downloadUrl();
    const archive = path.join(d.base, IS_WIN ? 'arduino-cli.zip' : 'arduino-cli.tar.gz');
    await download(url, archive);
    log('Arşiv açılıyor…');
    await extract(archive, d.bin);
    await fs.rm(archive, { force: true });
    if (!IS_WIN) await fs.chmod(path.join(d.bin, EXE), 0o755).catch(() => {});
    if (!findCli()) throw new Error('arduino-cli indirildi ama bulunamadı.');
    log('✓ arduino-cli hazır.');
  }
  if (!(await coreInstalled(core))) {
    log('Kart listesi güncelleniyor…');
    let r = await run(['core', 'update-index']);
    if (r.code !== 0) throw new Error('Kart listesi indirilemedi (internet bağlantını kontrol et).');
    log(`${core} çekirdeği kuruluyor (~60 MB, yalnızca ilk sefer)…`);
    r = await run(['core', 'install', core]);
    if (r.code !== 0) throw new Error(`${core} kurulamadı.`);
    log(`✓ ${core} kuruldu.`);
  }
}

// ---------------------------------------------------------------- doğrulama

const RE = {
  port: /^[\w./:\\-]{1,120}$/,
  fqbn: /^[A-Za-z0-9_-]+:[A-Za-z0-9_-]+:[A-Za-z0-9_-]+(:[A-Za-z0-9_=,-]+)?$/,
  core: /^[A-Za-z0-9_-]+:[A-Za-z0-9_-]+$/,
  lib: /^[A-Za-z0-9 _.-]{1,60}$/,
  name: /^[A-Za-z][A-Za-z0-9_]{0,39}$/,
};
function check(v, re, what) {
  if (typeof v !== 'string' || !re.test(v)) throw new Error(`Geçersiz ${what}`);
  return v;
}

// ---------------------------------------------------------------- seri monitör (gerçek kart)

let monitor = null;
function stopMonitor() {
  if (monitor) {
    try {
      monitor.kill();
    } catch {
      /* zaten kapandı */
    }
    monitor = null;
  }
}

function register(getWin) {
  ipcMain.handle('arduino:status', async () => {
    win = getWin();
    const cli = findCli();
    return { cli: cli?.source || null, core: cli ? await coreInstalled() : false, platform: process.platform };
  });

  ipcMain.handle('arduino:setup', async () => {
    win = getWin();
    try {
      await ensureSetup();
      return { ok: true };
    } catch (e) {
      log(`✗ ${e.message}`);
      return { ok: false, message: e.message };
    }
  });

  ipcMain.handle('arduino:ports', async () => {
    win = getWin();
    if (!findCli()) return [];
    const r = await run(['board', 'list', '--format', 'json'], { quiet: true });
    let j;
    try {
      j = JSON.parse(r.out || '[]');
    } catch {
      return [];
    }
    const list = Array.isArray(j) ? j : j.detected_ports || [];
    return list
      .map((e) => {
        const port = e.port || e;
        const boards = e.matching_boards || e.boards || [];
        return { address: port.address, label: port.label || port.address, protocol: port.protocol || '', board: boards[0]?.name || '', fqbn: boards[0]?.fqbn || '' };
      })
      .filter((p) => p.address && p.protocol !== 'network');
  });

  ipcMain.handle('arduino:upload', async (_e, opts) => {
    win = getWin();
    try {
      const fqbn = check(opts?.fqbn, RE.fqbn, 'kart');
      const core = check(opts?.core || 'arduino:avr', RE.core, 'çekirdek');
      const name = check(opts?.name || 'devre3b', RE.name, 'çizim adı');
      const libs = (opts?.libs || []).map((l) => check(l, RE.lib, 'kütüphane'));
      if (typeof opts?.ino !== 'string' || opts.ino.length > 500000) throw new Error('Geçersiz kod');
      const port = opts.compileOnly ? null : check(opts?.port, RE.port, 'port');
      stopMonitor();
      await ensureSetup(core);
      for (const l of libs) {
        log(`Kütüphane: ${l}`);
        const r = await run(['lib', 'install', l]);
        if (r.code !== 0) throw new Error(`“${l}” kütüphanesi kurulamadı.`);
      }
      const dir = path.join(dirs().sketches, name);
      await fs.mkdir(dir, { recursive: true });
      await fs.writeFile(path.join(dir, `${name}.ino`), opts.ino, 'utf8');
      log('Derleniyor…');
      const c = await run(['compile', '--fqbn', fqbn, dir]);
      if (c.code !== 0) {
        const errors = [...`${c.err}\n${c.out}`.matchAll(new RegExp(`${name}\\.ino:(\\d+):(?:\\d+:)?\\s*(?:fatal )?error:\\s*(.+)`, 'g'))].map((m) => ({ line: Number(m[1]), message: m[2].trim() }));
        return { ok: false, stage: 'compile', message: 'Derleme hatası', errors };
      }
      const size = /Sketch uses (\d+) bytes \((\d+)%\)/.exec(c.out);
      if (opts.compileOnly) return { ok: true, stage: 'compile', size: size ? { bytes: +size[1], pct: +size[2] } : null };
      log(`Yükleniyor: ${port}…`);
      const u = await run(['upload', '-p', port, '--fqbn', fqbn, dir]);
      if (u.code !== 0) return { ok: false, stage: 'upload', message: 'Yükleme başarısız: kart bağlı mı, doğru port ve kart (Nano için bootloader) seçili mi?' };
      log('✓ Yükleme tamamlandı.');
      return { ok: true, stage: 'upload', size: size ? { bytes: +size[1], pct: +size[2] } : null };
    } catch (e) {
      log(`✗ ${e.message}`);
      return { ok: false, stage: 'setup', message: e.message };
    }
  });

  ipcMain.handle('arduino:monitor-start', async (_e, opts) => {
    win = getWin();
    stopMonitor();
    const port = check(opts?.port, RE.port, 'port');
    const baud = Number(opts?.baud) || 9600;
    if (![300, 1200, 2400, 4800, 9600, 19200, 38400, 57600, 115200].includes(baud)) throw new Error('Geçersiz baud');
    const cli = findCli();
    if (!cli) throw new Error('arduino-cli bulunamadı');
    const d = dirs();
    monitor = spawn(cli.path, ['monitor', '-p', port, '--config', `baudrate=${baud}`, '--quiet'], {
      env: { ...process.env, ARDUINO_DIRECTORIES_DATA: d.data, ARDUINO_DIRECTORIES_DOWNLOADS: d.downloads, ARDUINO_DIRECTORIES_USER: d.user },
      windowsHide: true,
    });
    let buf = '';
    const onData = (c) => {
      buf += c.toString();
      const parts = buf.split(/\r?\n/);
      buf = parts.pop();
      for (const l of parts) win?.webContents.send('arduino:serial', l);
    };
    monitor.stdout.on('data', onData);
    monitor.stderr.on('data', (c) => log(c.toString().trim()));
    monitor.on('close', () => {
      win?.webContents.send('arduino:serial-end');
      monitor = null;
    });
    return true;
  });

  ipcMain.handle('arduino:monitor-send', async (_e, text) => {
    if (!monitor || typeof text !== 'string' || text.length > 1000) return false;
    monitor.stdin.write(text);
    return true;
  });

  ipcMain.handle('arduino:monitor-stop', async () => {
    stopMonitor();
    return true;
  });

  app.on('before-quit', stopMonitor);
}

module.exports = { register };
