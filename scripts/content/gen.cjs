// İçerik paketi üreticisi (Electron ana süreci olarak çalışır):
//   npx vite build && npx electron scripts/content/gen.cjs [--only video|pdf] [--limit N] [--match metin] [--out content]
// Linux'ta ekran yoksa: xvfb-run -a npx electron scripts/content/gen.cjs
// Çıktı: content/video/projects/*.mp4 (+ .jpg kapak), content/pdf/<tür>/*.pdf, content/manifest.json
// Artımlı: her öğenin girdisinin özeti (hash) index dosyasında tutulur; değişmeyen ve dosyası duran öğe atlanır.
const { app, BrowserWindow } = require('electron');
const fs = require('node:fs');
const fsp = require('node:fs/promises');
const path = require('node:path');
const { spawn } = require('node:child_process');

const ROOT = path.join(__dirname, '..', '..');
const args = process.argv.slice(2);
const opt = (k, d) => {
  const i = args.indexOf(`--${k}`);
  return i >= 0 ? args[i + 1] : d;
};
const OUT = path.resolve(ROOT, opt('out', 'content'));
const ONLY = opt('only', '');
const LIMIT = Number(opt('limit', '0')) || Infinity;
const MATCH = opt('match', '');
const MATCH_RE = MATCH ? new RegExp(MATCH, 'i') : null;
const W = Number(opt('w', '960'));
const H = Number(opt('h', '540'));
const FPS = Number(opt('fps', '24'));
const SECONDS = Number(opt('seconds', '8'));
// paralel çalıştırma: --shard 0/3 → işlerin her 3'ünden 0. sıradaki (her parça kendi index dosyasını yazar)
const [SH_K, SH_N] = (opt('shard', '0/1') || '0/1').split('/').map(Number);
const SFX = SH_N > 1 ? `-${SH_K}` : '';
const mine = (i) => i % SH_N === SH_K;
const CRF = opt('crf', '22');
const QUALITY = opt('quality', 'balanced');
const FFMPEG = process.env.FFMPEG || 'ffmpeg';
const URL_ = process.env.CONTENT_URL || null; // ör. http://localhost:5199/ (geliştirme sunucusu)
// süre sınırı (dakika): CI işi zaman aşımına uğramadan biter, yarım kalan öğeler bir sonraki çalıştırmada üretilir
const BUDGET_MS = Number(opt('budget', '0')) * 60000 || Infinity;
const T0 = Date.now();
const overBudget = () => Date.now() - T0 > BUDGET_MS;

app.commandLine.appendSwitch('force-device-scale-factor', '1');
app.commandLine.appendSwitch('enable-unsafe-swiftshader');
app.commandLine.appendSwitch('disable-renderer-backgrounding');
app.commandLine.appendSwitch('disable-background-timer-throttling');

const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);

function readJSON(p, d) {
  try {
    return JSON.parse(fs.readFileSync(p, 'utf8'));
  } catch {
    return d;
  }
}

async function writeJSON(p, v) {
  await fsp.mkdir(path.dirname(p), { recursive: true });
  await fsp.writeFile(p, JSON.stringify(v, null, 1));
}

function dirSize(dir) {
  let n = 0;
  if (!fs.existsSync(dir)) return 0;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    n += e.isDirectory() ? dirSize(p) : fs.statSync(p).size;
  }
  return n;
}

/** Bir klasördeki bütün index dosyaları (index.json, index-0.json, …) */
const all = (dir) => (fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => /^index(-\d+)?\.json$/.test(f)).map((f) => readJSON(path.join(dir, f), {})) : []);

/** Bütün index dosyalarını tek manifest'te birleştir (dokular ayrı üreticiden gelir). */
async function writeManifest() {
  const vidx = Object.assign({}, ...all(path.join(OUT, 'video')));
  const pidx = {};
  for (const part of all(path.join(OUT, 'pdf'))) for (const [k, v] of Object.entries(part)) Object.assign((pidx[k] ??= {}), v);
  const tidx = readJSON(path.join(OUT, 'textures', 'index.json'), {});
  const video = { projects: {} };
  for (const [k, v] of Object.entries(vidx)) if (fs.existsSync(path.join(OUT, v.file))) video.projects[k] = { file: v.file, poster: v.poster, name: v.name, seconds: v.seconds };
  const pdf = {};
  for (const [kind, items] of Object.entries(pidx)) {
    pdf[kind] = {};
    for (const [k, v] of Object.entries(items)) if (fs.existsSync(path.join(OUT, v.file))) pdf[kind][k] = { file: v.file, title: v.title, pages: v.pages, bytes: v.bytes };
  }
  const texture = {};
  for (const [g, items] of Object.entries(tidx)) {
    if (g === 'ver' || typeof items !== 'object') continue;
    texture[g] = items;
  }
  const m = { format: 1, generated: new Date().toISOString(), bytes: 0, video, pdf, texture };
  m.bytes = dirSize(OUT);
  await writeJSON(path.join(OUT, 'manifest.json'), m);
  return m;
}

const pageCount = (buf) => (buf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) || []).length;

async function main() {
  await fsp.mkdir(OUT, { recursive: true });
  if (args.includes('--manifest-only')) {
    const m = await writeManifest();
    log('manifest yazıldı', (m.bytes / 1e6).toFixed(1), 'MB');
    return;
  }
  const win = new BrowserWindow({
    width: W,
    height: H,
    useContentSize: true,
    show: false,
    paintWhenInitiallyHidden: true,
    webPreferences: { preload: path.join(ROOT, 'electron', 'preload.cjs'), contextIsolation: true, sandbox: true, backgroundThrottling: false, offscreen: false },
  });
  win.webContents.on('console-message', (_e, level, msg) => {
    if (level >= 3) log('[sayfa]', msg.slice(0, 300));
  });
  if (URL_) await win.loadURL(URL_);
  else await win.loadFile(path.join(ROOT, 'dist', 'index.html'));
  const js = (code) => win.webContents.executeJavaScript(code, true);
  for (let i = 0; i < 300; i++) {
    if (await js('!!window.__app')) break;
    await new Promise((r) => setTimeout(r, 200));
  }
  await js('window.__app.contentGen().then((m) => { window.__cg = m; return true; })');
  log('iş listesi hazırlanıyor…');
  const jobs = await js('window.__cg.listJobs()');
  log(`${jobs.videos.length} video, ${jobs.pdfs.length} PDF`);

  // ------------------------------------------------------------------ PDF
  if (ONLY !== 'video') {
    const idxPath = path.join(OUT, 'pdf', `index${SFX}.json`);
    const idx = readJSON(idxPath, {});
    const pAll = {};
    for (const part of all(path.join(OUT, 'pdf'))) for (const [k, v] of Object.entries(part)) Object.assign((pAll[k] ??= {}), v);
    let done = 0;
    let made = 0;
    for (const [ji, j] of jobs.pdfs.entries()) {
      if (!mine(ji)) continue;
      if (MATCH_RE && !MATCH_RE.test(`${j.kind}/${j.key}/${j.title}`)) continue;
      if (made >= LIMIT || overBudget()) break;
      const file = `pdf/${j.kind}/${j.key}.pdf`;
      const abs = path.join(OUT, file);
      const prev = idx[j.kind]?.[j.key] ?? pAll[j.kind]?.[j.key];
      if (prev && prev.hash === j.hash && fs.existsSync(abs)) {
        (idx[j.kind] ??= {})[j.key] = prev;
        done++;
        continue;
      }
      try {
        const { title } = await js(`window.__cg.printPrepare(${JSON.stringify(j.kind)}, ${JSON.stringify(j.key)})`);
        const footer = `<div style="font:8px Inter,system-ui,sans-serif;color:#777;width:100%;padding:0 14mm;display:flex;justify-content:space-between"><span>Arcyra · ${title.replace(/[<&]/g, '')}</span><span><span class="pageNumber"></span> / <span class="totalPages"></span></span></div>`;
        const buf = await win.webContents.printToPDF({ pageSize: 'A4', printBackground: true, preferCSSPageSize: true, displayHeaderFooter: true, headerTemplate: '<span></span>', footerTemplate: footer, generateDocumentOutline: true });
        await fsp.mkdir(path.dirname(abs), { recursive: true });
        await fsp.writeFile(abs, buf);
        (idx[j.kind] ??= {})[j.key] = { file, title: j.title, hash: j.hash, pages: pageCount(buf), bytes: buf.length };
        made++;
        if (made % 20 === 0) {
          await writeJSON(idxPath, idx);
          log(`PDF ${made} yeni (${j.kind}/${j.key})`);
        }
      } catch (e) {
        log('PDF HATA', j.kind, j.key, String(e?.message || e).slice(0, 200));
      }
    }
    await js('window.__cg.printEnd()');
    await writeJSON(idxPath, idx);
    log(`PDF bitti: ${made} yeni, ${done} değişmemiş`);
  }

  // ------------------------------------------------------------------ video
  if (ONLY !== 'pdf') {
    const idxPath = path.join(OUT, 'video', `index${SFX}.json`);
    const idx = readJSON(idxPath, {});
    const vAll = Object.assign({}, ...all(path.join(OUT, 'video')));
    let made = 0;
    let skipped = 0;
    for (const [ji, j] of jobs.videos.entries()) {
      if (!mine(ji)) continue;
      if (MATCH_RE && !MATCH_RE.test(j.name)) continue;
      if (made >= LIMIT || overBudget()) {
        log('süre sınırı/limit: kalan videolar sonraki çalıştırmaya');
        break;
      }
      const file = `video/projects/${j.key}.mp4`;
      const poster = `video/projects/${j.key}.jpg`;
      const abs = path.join(OUT, file);
      const prev = idx[j.key] ?? vAll[j.key];
      if (prev && prev.hash === j.hash && fs.existsSync(abs)) {
        idx[j.key] = prev;
        skipped++;
        continue;
      }
      const t0 = Date.now();
      try {
        const { frames } = await js(`window.__cg.videoStart(${JSON.stringify(j.name)}, { w: ${W}, h: ${H}, fps: ${FPS}, seconds: ${SECONDS}, quality: ${JSON.stringify(QUALITY)} })`);
        await fsp.mkdir(path.dirname(abs), { recursive: true });
        const tmp = abs + '.part.mp4';
        const ff = spawn(FFMPEG, ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'slow', '-crf', CRF, '-pix_fmt', 'yuv420p', '-movflags', '+faststart', tmp], { stdio: ['pipe', 'inherit', 'inherit'] });
        const closed = new Promise((res, rej) => {
          ff.on('error', rej);
          ff.on('close', (code) => (code === 0 ? res() : rej(new Error(`ffmpeg çıkış kodu ${code}`))));
        });
        for (let i = 0; i < frames; i++) {
          const b64 = await js(`window.__cg.videoFrame(${i})`);
          const buf = Buffer.from(b64, 'base64');
          if (i === 0) await fsp.writeFile(path.join(OUT, poster), buf);
          if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
        }
        ff.stdin.end();
        await closed;
        await fsp.rename(tmp, abs);
        const st = await js('window.__cg.videoStats()');
        await js('window.__cg.videoEnd()');
        idx[j.key] = { file, poster, name: j.name, group: j.group, hash: j.hash, seconds: SECONDS, bytes: fs.statSync(abs).size };
        made++;
        log(`video ${made}: ${j.name} (${((Date.now() - t0) / 1000).toFixed(0)} s, ${(idx[j.key].bytes / 1e6).toFixed(2)} MB, çizim ${(st.render / 1000).toFixed(0)} s, kodlama ${(st.enc / 1000).toFixed(0)} s)`);
        if (made % 5 === 0) await writeJSON(idxPath, idx);
      } catch (e) {
        log('VİDEO HATA', j.name, String(e?.message || e).slice(0, 200));
      }
    }
    await writeJSON(idxPath, idx);
    log(`video bitti: ${made} yeni, ${skipped} değişmemiş`);
  }
  if (SH_K !== 0) return;
  const m = await writeManifest();
  log('manifest:', (m.bytes / 1e6).toFixed(1), 'MB');
}

app.whenReady().then(async () => {
  let code = 0;
  try {
    await main();
  } catch (e) {
    console.error(e);
    code = 1;
  }
  app.exit(code);
});
