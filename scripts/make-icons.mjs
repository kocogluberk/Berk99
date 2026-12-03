// Arcyra ikonlarını ve açılış ekranlarını src/brand/logo.js'teki SVG'lerden üretir (Playwright Chromium ile).
// Kullanım: npm run icons   |   önizleme kolajı: node scripts/make-icons.mjs --preview cikti.png
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { appIcon, iconForeground, iconBackground, splash, logoMark } from '../src/brand/logo.js';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const RES = join(ROOT, 'android/app/src/main/res');

const pngSize = (file) => {
  const b = readFileSync(file);
  return [b.readUInt32BE(16), b.readUInt32BE(20)];
};

const browser = await chromium.launch();
const page = await browser.newPage();
async function render(svg, w, h, out) {
  await page.setViewportSize({ width: w, height: h });
  await page.setContent(`<!doctype html><html><body style="margin:0;background:transparent">${svg.replace('<svg ', `<svg style="display:block;width:${w}px;height:${h}px" `)}</body></html>`);
  const buf = await page.screenshot({ omitBackground: true, clip: { x: 0, y: 0, width: w, height: h } });
  if (out) writeFileSync(out, buf);
  return buf;
}

const preview = process.argv.indexOf('--preview');
if (preview > 0) {
  // önizleme kolajı: boyutlar, Android maskeleri, açılış ekranı, üst çubuk
  const html = `<!doctype html><html><body style="margin:0;background:#e9eaf5;font:14px system-ui;padding:24px;width:1500px">
  <div style="display:flex;gap:28px;align-items:end">
    ${[512, 192, 96, 48, 24, 16].map((s) => `<div style="text-align:center">${appIcon({ id: 'p' + s, size: s })}<div>${s}px</div></div>`).join('')}
  </div>
  <div style="display:flex;gap:28px;align-items:center;margin-top:24px">
    <div style="width:192px;height:192px;border-radius:50%;overflow:hidden;position:relative">${iconBackground({ id: 'b1', size: 192 }).replace('<svg ', '<svg style="position:absolute;inset:0" ')}${iconForeground({ id: 'f1', size: 192 }).replace('<svg ', '<svg style="position:absolute;inset:0" ')}</div>
    <div style="width:192px;height:192px;border-radius:38%;overflow:hidden;position:relative">${iconBackground({ id: 'b2', size: 192 }).replace('<svg ', '<svg style="position:absolute;inset:0" ')}${iconForeground({ id: 'f2', size: 192 }).replace('<svg ', '<svg style="position:absolute;inset:0" ')}</div>
    <div style="width:192px;height:192px;border-radius:14px;overflow:hidden;position:relative">${iconBackground({ id: 'b3', size: 192 }).replace('<svg ', '<svg style="position:absolute;inset:0" ')}${iconForeground({ id: 'f3', size: 192 }).replace('<svg ', '<svg style="position:absolute;inset:0" ')}</div>
    ${appIcon({ id: 'r1', round: true, size: 192 })}
    <div style="width:420px;height:236px;overflow:hidden;border-radius:12px">${splash({ w: 1600, h: 900, id: 's1' }).replace('<svg ', '<svg style="width:420px;height:236px" ')}</div>
  </div>
  <div style="display:flex;gap:16px;align-items:center;margin-top:24px;background:#10122a;color:#eef0ff;padding:14px 18px;border-radius:12px;width:fit-content;font:600 22px system-ui">
    ${logoMark({ id: 'm1', size: 30 })}<span>Arcyra</span><span style="width:30px"></span>${logoMark({ id: 'm2', size: 16, small: true })}<span style="font-size:13px">favicon 16</span>
  </div></body></html>`;
  await page.setViewportSize({ width: 1550, height: 800 });
  await page.setContent(html);
  await page.screenshot({ path: process.argv[preview + 1], fullPage: true });
  await browser.close();
  process.exit(0);
}

// masaüstü (Electron / Windows exe) ve Capacitor kaynakları
await render(appIcon({ size: 1024 }), 1024, 1024, join(ROOT, 'build/icon.png'));
await render(appIcon({ size: 1024 }), 1024, 1024, join(ROOT, 'assets/icon-only.png'));
await render(iconForeground({ size: 1024 }), 1024, 1024, join(ROOT, 'assets/icon-foreground.png'));
await render(iconBackground({ size: 1024 }), 1024, 1024, join(ROOT, 'assets/icon-background.png'));
for (const f of ['splash.png', 'splash-dark.png']) await render(splash({ w: 2732, h: 2732 }), 2732, 2732, join(ROOT, 'assets', f));

// Android başlatıcı ikonları
const DENS = { ldpi: 0.75, mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };
for (const [d, k] of Object.entries(DENS)) {
  const dir = join(RES, `mipmap-${d}`);
  if (!existsSync(dir)) continue;
  const s = Math.round(48 * k);
  const a = Math.round(108 * k);
  await render(appIcon({ size: s }), s, s, join(dir, 'ic_launcher.png'));
  await render(appIcon({ size: s, round: true }), s, s, join(dir, 'ic_launcher_round.png'));
  await render(iconForeground({ size: a }), a, a, join(dir, 'ic_launcher_foreground.png'));
  await render(iconBackground({ size: a }), a, a, join(dir, 'ic_launcher_background.png'));
}
// Android açılış ekranları: her klasör kendi ölçüsünde
for (const d of readdirSync(RES).filter((n) => n.startsWith('drawable'))) {
  const f = join(RES, d, 'splash.png');
  if (!existsSync(f)) continue;
  const [w, h] = pngSize(f);
  await render(splash({ w, h }), w, h, f);
}
await browser.close();
console.log('Arcyra ikonları üretildi.');
