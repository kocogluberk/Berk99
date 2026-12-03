import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BRAND, logoMark, appIcon, iconForeground, iconBackground, splash } from '../src/brand/logo.js';

test('marka: isim ve SVG kaynakları', () => {
  assert.equal(BRAND.name, 'Pinova');
  for (const svg of [logoMark(), appIcon(), appIcon({ round: true }), iconForeground(), iconBackground(), splash()]) {
    assert.match(svg, /^<svg [^>]*xmlns="http:\/\/www.w3.org\/2000\/svg"/);
    assert.ok(svg.endsWith('</svg>'));
  }
  // farklı kimlik önekleri gradyan çakışmasını önler
  assert.ok(logoMark({ id: 'a' }).includes('url(#a-cu)'));
  assert.ok(!logoMark({ id: 'a' }).includes('url(#pn-'));
});

test('marka: uygulama adı her yerde Pinova, kimlik değişmedi', () => {
  const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
  assert.equal(pkg.build.productName, 'Pinova');
  assert.equal(pkg.build.appId, 'com.devre3b.app');
  const cap = JSON.parse(readFileSync('capacitor.config.json', 'utf8'));
  assert.equal(cap.appName, 'Pinova');
  assert.equal(cap.appId, 'com.devre3b.app');
  assert.match(readFileSync('android/app/src/main/res/values/strings.xml', 'utf8'), /<string name="app_name">Pinova<\/string>/);
  assert.match(readFileSync('index.html', 'utf8'), /<title>Pinova/);
});
