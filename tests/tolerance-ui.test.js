// Parça toleransı anahtarı: Ayarlar → Simülasyon bölümünde, devreyle kaydedilen circuit.settings.tolerances'ı açar/kapar.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

globalThis.localStorage ??= { getItem() {}, setItem() {} };
globalThis.document ??= { documentElement: {}, body: { childNodes: [], nodeType: 1, tagName: 'BODY', closest: () => null, hasAttribute: () => false } };
globalThis.MutationObserver ??= class { observe() {} disconnect() {} };

const { Circuit } = await import('../src/circuit.js');
const { Simulation } = await import('../src/sim/simulation.js');
const i18n = await import('../src/i18n.js');

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');

const LABEL = 'Parça toleransları (gerçekçi sapma)';
const HINT = 'Açıkken direnç ve kondansatörler tolerans aralığında (her parçaya sabit) sapar; kapalıyken ideal değerler kullanılır. Ayar devreyle birlikte kaydedilir.';

test('Ayarlar → Simülasyon: parça toleransı anahtarı var', () => {
  const sec = html.match(/<details class="set-sec" data-sec="sim">([\s\S]*?)<\/details>/);
  assert.ok(sec, 'simülasyon ayar bölümü');
  assert.match(sec[1], /<input type="checkbox" id="t-tol" \/><span>Parça toleransları \(gerçekçi sapma\)<\/span>/);
  assert.ok(sec[1].includes(HINT), 'açıklama');
});

test('main.js: anahtar circuit.settings.tolerances’ı değiştirir, devre yüklenince anahtar devreye uyar', () => {
  assert.match(main, /\$\('#t-tol'\)\.addEventListener\('change'[\s\S]{0,200}circuit\.settings\.tolerances = e\.target\.checked/);
  const load = main.match(/function loadCircuit\([\s\S]*?\n}\r?\n/)[0];
  assert.match(load, /\$\('#t-tol'\)\.checked = !!c\.settings\?\.tolerances/);
});

test('İngilizce karşılıklar', async () => {
  i18n.setLang('en');
  await i18n.ready();
  for (const s of [LABEL, HINT, 'Parça toleransları açık: direnç ve kondansatörler tolerans içinde sapıyor.', 'Parça toleransları kapalı: ideal değerler.', 'USB kablosu', '🔌 USB kablosunu çıkar', '🔌 USB kablosunu tak']) assert.notEqual(i18n.t(s), s, s);
  i18n.setLang('tr');
});

test('tolerans ayarı devreyle kaydedilir ve simülasyonu değiştirir', () => {
  const build = (on) => {
    const c = new Circuit();
    const b = c.addComponent('dcsupply', { voltage: 10 }, { x: -6, z: 0 });
    const r1 = c.addComponent('resistor', { resistance: 10000, tolerance: 5 }, { x: 0, z: -4 });
    const r2 = c.addComponent('resistor', { resistance: 10000, tolerance: 5 }, { x: 0, z: 4 });
    c.addWire({ id: b.id, t: 0 }, { id: r1.id, t: 0 });
    c.addWire({ id: r1.id, t: 1 }, { id: r2.id, t: 0 });
    c.addWire({ id: r2.id, t: 1 }, { id: b.id, t: 1 });
    c.settings.tolerances = on;
    const c2 = Circuit.fromJSON(JSON.parse(JSON.stringify(c.toJSON())));
    assert.equal(c2.settings.tolerances, on, 'kayıt/yükleme');
    const s = new Simulation(c2);
    return s.refresh().comp.get(r2.id).V;
  };
  assert.ok(Math.abs(build(false) - 5) < 1e-4, 'kapalı: ideal 5 V');
  const v = build(true);
  assert.ok(Math.abs(v - 5) > 1e-3 && Math.abs(v - 5) < 0.26, `açık: sapma ${v}`);
});
