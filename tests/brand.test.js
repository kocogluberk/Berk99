import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BRAND, logoMark, appIcon, iconForeground, iconBackground, splash } from '../src/brand/logo.js';

test('marka: isim ve SVG kaynakları', () => {
  assert.equal(BRAND.name, 'Arcyra');
  for (const svg of [logoMark(), appIcon(), appIcon({ round: true }), iconForeground(), iconBackground(), splash()]) {
    assert.match(svg, /^<svg [^>]*xmlns="http:\/\/www.w3.org\/2000\/svg"/);
    assert.ok(svg.endsWith('</svg>'));
  }
  // farklı kimlik önekleri gradyan çakışmasını önler
  assert.ok(logoMark({ id: 'a' }).includes('url(#a-arcA)'));
  assert.ok(!logoMark({ id: 'a' }).includes('url(#pn-'));
});

test('marka: uygulama adı her yerde Arcyra, kimlik değişmedi', () => {
  const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
  assert.equal(pkg.build.productName, 'Arcyra');
  assert.equal(pkg.build.appId, 'com.devre3b.app');
  const cap = JSON.parse(readFileSync('capacitor.config.json', 'utf8'));
  assert.equal(cap.appName, 'Arcyra');
  assert.equal(cap.appId, 'com.devre3b.app');
  assert.match(readFileSync('android/app/src/main/res/values/strings.xml', 'utf8'), /<string name="app_name">Arcyra<\/string>/);
  assert.match(readFileSync('index.html', 'utf8'), /<title>Arcyra/);
});

test('marka: kaynakta eski ad (Pinova) kalmadı', async () => {
  const { readdirSync, statSync, existsSync } = await import('node:fs');
  const { join } = await import('node:path');
  const files = [];
  const walk = (d) => {
    for (const f of readdirSync(d)) {
      const p = join(d, f);
      if (statSync(p).isDirectory()) walk(p);
      else if (/\.(js|cjs|mjs|css|json|xml|yml|html)$/.test(f)) files.push(p);
    }
  };
  for (const d of ['src', 'electron', 'scripts', '.github']) walk(d);
  files.push('index.html', 'package.json', 'capacitor.config.json', 'android/app/src/main/res/values/strings.xml', 'android/app/src/main/assets/capacitor.config.json');
  // Üretilen (git'te olmayan) dosyalar CI'da bulunmayabilir: yalnız var olanlar okunur
  const left = files.filter((f) => existsSync(f) && /pinova/i.test(readFileSync(f, 'utf8')));
  assert.deepEqual(left, []);
});
