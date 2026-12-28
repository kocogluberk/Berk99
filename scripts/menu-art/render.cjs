// Menü görsellerini üretir: uygulamanın 3B modellerinden src/assets/menu/*.webp
// (dev: cihazlar, lvl: ders/soru seviyeleri, hb: El Kitabı, rp: tamir, tool: araçlar, part: parça listesi).
// Kullanım: npm run menu-art            → hepsi
//           npm run menu-art -- dev-ups → yalnız adı bununla başlayanlar
// Vite'ı kendisi açar; Playwright (Chromium) gerekir. Modeller değişince yeniden çalıştırılır.
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '../..');
const OUT = path.join(ROOT, 'src/assets/menu');
const PORT = 5188;

(async () => {
  const only = process.argv.slice(2);
  const vite = spawn(process.execPath, [path.join(ROOT, 'node_modules/vite/bin/vite.js'), '--port', String(PORT), '--strictPort'], { cwd: ROOT, stdio: 'ignore' });
  const br = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  let bad = 0;
  try {
    const pg = await br.newPage({ viewport: { width: 1120, height: 700 } });
    pg.on('pageerror', (e) => console.error('SAYFA HATASI', e.message));
    for (let i = 0; ; i++) {
      try {
        await pg.goto(`http://localhost:${PORT}/scripts/menu-art/index.html`);
        break;
      } catch (e) {
        if (i > 40) throw e;
        await new Promise((r) => setTimeout(r, 250));
      }
    }
    await pg.waitForFunction(() => window.menuArt, null, { timeout: 60000 });
    fs.mkdirSync(OUT, { recursive: true });
    const names = (await pg.evaluate(() => window.menuArt.list())).filter((n) => !only.length || only.some((o) => n.startsWith(o)));
    for (const n of names) {
      try {
        const url = await pg.evaluate((x) => window.menuArt.make(x), n);
        const buf = Buffer.from(url.split(',')[1], 'base64');
        fs.writeFileSync(path.join(OUT, `${n}.webp`), buf);
        console.log(n, `${(buf.length / 1024).toFixed(1)} KB`);
      } catch (e) {
        bad++;
        console.error('ÜRETİLEMEDİ', n, e.message.split('\n')[0]);
      }
    }
  } finally {
    await br.close();
    vite.kill();
  }
  process.exit(bad ? 1 : 0);
})();
