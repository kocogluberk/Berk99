// Otomatik güncelleme: sürüm karşılaştırma ve taşınabilir sürüm bilgisi
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';

const require = createRequire(import.meta.url);
const { isNewer, parseVersion, portableInfo } = require('../electron/update-core.cjs');

test('sürüm karşılaştırma', () => {
  assert.ok(isNewer('1.2.0', '1.1.0'));
  assert.ok(isNewer('v1.10.0', '1.9.9'));
  assert.ok(isNewer('2.0.0', '1.99.99'));
  assert.ok(!isNewer('1.2.0', '1.2.0'));
  assert.ok(!isNewer('1.1.9', '1.2.0'));
  assert.ok(!isNewer('1.3.0-beta.1', '1.3.0'));
  assert.ok(isNewer('1.3.0', '1.3.0-beta.1'));
  assert.ok(!isNewer('saçma', '1.0.0'));
  assert.deepEqual(parseVersion('v3.4.5').nums, [3, 4, 5]);
});

test('taşınabilir sürüm: en son yayından indirme bağlantısı', () => {
  const rel = {
    tag_name: 'v1.3.0',
    html_url: 'https://github.com/kocogluberk/Berk99/releases/tag/v1.3.0',
    body: 'Yenilikler',
    assets: [
      { name: 'Devre3B-1.3.0-kurulum.exe', browser_download_url: 'https://github.com/kocogluberk/Berk99/releases/download/v1.3.0/Devre3B-1.3.0-kurulum.exe', size: 90 },
      { name: 'Devre3B-1.3.0-portable.exe', browser_download_url: 'https://github.com/kocogluberk/Berk99/releases/download/v1.3.0/Devre3B-1.3.0-portable.exe', size: 80 },
      { name: 'latest.yml', browser_download_url: 'https://github.com/x/latest.yml' },
    ],
  };
  const i = portableInfo(rel, '1.2.0');
  assert.equal(i.version, '1.3.0');
  assert.match(i.download, /portable\.exe$/);
  assert.equal(portableInfo(rel, '1.3.0'), null);
  assert.equal(portableInfo({ ...rel, prerelease: true }, '1.0.0'), null);
  // github.com dışı bağlantılar kabul edilmez
  const bad = portableInfo({ ...rel, html_url: 'https://evil.example/x', assets: [{ name: 'a-portable.exe', browser_download_url: 'http://evil.example/a.exe' }] }, '1.0.0');
  assert.equal(bad.download, null);
  assert.equal(bad.page, null);
});

test('yayın yapılandırması: GitHub Releases ve CI güncelleme dosyalarını yükler', () => {
  const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url)));
  const pub = pkg.build.publish[0];
  assert.equal(pub.provider, 'github');
  assert.equal(`${pub.owner}/${pub.repo}`, 'kocogluberk/Berk99');
  assert.ok(pkg.dependencies['electron-updater'], 'electron-updater çalışma zamanı bağımlılığı olmalı');
  assert.ok(pkg.build.files.includes('electron/**'));
  const ci = readFileSync(new URL('../.github/workflows/build-exe.yml', import.meta.url), 'utf8');
  assert.match(ci, /release\/latest\.yml/);
  assert.match(ci, /release\/\*\.blockmap/);
});
