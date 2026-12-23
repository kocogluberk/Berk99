// Kullanıcının bilgisayarında kurulu ngspice ile karşılaştırma. Program uygulamayla birlikte gelmez; yalnız bulunursa
// çalıştırılır. Arayüzden gelen netlist güvenilmez sayılır: denetim komutları (shell, include …) reddedilir, analiz
// komutlarını ana süreç kendisi yazar.
const { ipcMain } = require('electron');
const { execFile } = require('node:child_process');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');

const WIN = process.platform === 'win32';
const NAMES = WIN ? ['ngspice_con.exe', 'ngspice.exe'] : ['ngspice'];
const DIRS = WIN
  ? ['C:\\Spice64\\bin', 'C:\\Program Files\\Spice64\\bin', 'C:\\Program Files\\ngspice\\bin', 'C:\\msys64\\mingw64\\bin']
  : ['/usr/bin', '/usr/local/bin', '/opt/homebrew/bin'];

async function find() {
  const dirs = [...(process.env.PATH || '').split(path.delimiter).filter((d) => path.isAbsolute(d)), ...DIRS];
  for (const n of NAMES)
    for (const d of dirs) {
      const f = path.join(d, n);
      try {
        await fs.access(f);
        return f;
      } catch {
        /* burada yok */
      }
    }
  return null;
}

const pos = (v, max = 1e12) => typeof v === 'number' && Number.isFinite(v) && v > 0 && v <= max;

/** İstek → ngspice dosyası (hatalıysa fırlatır) */
function deck(req, div = 10) {
  const { text, nodes, mode } = req || {};
  if (typeof text !== 'string' || text.length > 2e6) throw new Error('Geçersiz netlist');
  if (/^[ \t+]*\.(control|endc|inc|include|lib|csparam|exec)\b/im.test(text) || /\b(shell|system)\b/i.test(text.replace(/^\*.*$/gm, ''))) throw new Error('Netlist izin verilmeyen komut içeriyor');
  if (!Array.isArray(nodes) || !nodes.length || nodes.length > 200 || nodes.some((n) => !/^[A-Za-z0-9_]{1,64}$/.test(n))) throw new Error('Geçersiz düğüm listesi');
  let cmd;
  if (mode === 'op') cmd = `op\n${nodes.map((n) => `print v(${n})`).join('\n')}`;
  else {
    if (mode === 'ac') {
      if (!pos(req.f1) || !pos(req.f2) || req.f2 <= req.f1) throw new Error('Geçersiz frekans');
      cmd = `ac dec 20 ${req.f1} ${req.f2}`;
    } else if (mode === 'tran') {
      if (!pos(req.step) || !pos(req.stop) || req.stop / req.step > 2e5) throw new Error('Geçersiz süre');
      cmd = `tran ${req.step} ${req.stop} 0 ${req.step / div} uic`;
    } else throw new Error('Geçersiz analiz');
    cmd += `\nset wr_singlescale\nwrdata out.txt ${nodes.map((n) => `v(${n})`).join(' ')}`;
  }
  return `${text.replace(/^\.(op|tran|ac)\b.*$/gim, '').replace(/^\.end\s*$/im, '')}\n${mode === 'tran' ? '* yamuk kurali ani gecislerde salinir; gear kullanilir\n.options method=gear\n' : ''}.control\n${cmd}\nquit\n.endc\n.end\n`;
}

async function runSpice(req) {
  const exe = await find();
  if (!exe) return { found: false };
  const r = await runDeck(exe, req, deck(req));
  // ince adımda yakınsamayan geçici hal bir kez kaba adımla denenir
  return req.mode === 'tran' && !r.data ? runDeck(exe, req, deck(req, 1)) : r;
}

async function runDeck(exe, req, src) {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'arcyra-spice-'));
  try {
    await fs.writeFile(path.join(dir, 'devre.cir'), src, 'utf8');
    const log = await new Promise((res) => {
      execFile(exe, ['-b', 'devre.cir'], { cwd: dir, timeout: 60000, maxBuffer: 16 * 1024 * 1024, windowsHide: true }, (err, so, se) => res(`${so || ''}\n${se || ''}${err?.killed ? '\nzaman aşımı' : ''}`));
    });
    const data = req.mode === 'op' ? null : await fs.readFile(path.join(dir, 'out.txt'), 'utf8').catch(() => null);
    return { found: true, log: log.slice(0, 200000), data };
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
}

function register() {
  ipcMain.handle('ngspice:find', async () => !!(await find()));
  ipcMain.handle('ngspice:run', (_e, req) => runSpice(req));
}

module.exports = { register, deck, runSpice };
