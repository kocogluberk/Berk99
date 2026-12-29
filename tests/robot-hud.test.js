// Robot penceresinin üst satırı: dar ekran önceliği ve İngilizcesi (Türkçe harf kalmamalı).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
globalThis.localStorage ??= { getItem() {}, setItem() {} };
globalThis.document ??= { documentElement: {}, body: { childNodes: [], nodeType: 1, tagName: 'BODY', closest: () => null, hasAttribute: () => false } };
globalThis.MutationObserver ??= class { observe() {} disconnect() {} };
const i18n = await import('../src/i18n.js');
const { HUD_KEYS, hudKey, hudValue } = await import('../src/ui/robot-hud.js');
const src = readFileSync(new URL('../src/ui/robot-world.js', import.meta.url), 'utf8');
const keys = [...new Set([...src.matchAll(/rows\.push\(\['([^']+)'/g), ...src.matchAll(/^\s+\['([^']+)', (?:fmtT|`|String|ARM|this)/gm)].map((m) => m[1]))];

test('Türkçede metin değişmez', () => {
  assert.equal(hudKey('Süre'), 'Süre');
  assert.equal(hudValue('raunt 2/3 · 1–0'), 'raunt 2/3 · 1–0');
});

test('İngilizcede her başlık ve değer çevrilir', async () => {
  i18n.setLang('en');
  await i18n.ready();
  assert.ok(keys.length > 30, `${keys.length} başlık`);
  const same = new Set(['Sumo', 'Sonar', 'IR']);
  assert.deepEqual(keys.filter((k) => !same.has(k) && hudKey(k) === k), []);
  assert.deepEqual(HUD_KEYS.filter((k) => !keys.includes(k)), [], 'öncelik listesindeki her başlık satırda var');
  const vals = ['raunt 2/3 · 1–0 · KAZANDIN', 'rakip arıyor', 'ayakta 3,2 s', '2 · en iyi 15,1 s', 'hedef 30 cm/s · sapma 2,1 cm/s', '%12,3 süpürüldü', 'keşif %40 · engel 12 hücre · isabet %90', 'park yerinde · açı 3°', 'başlangıca 3,1 cm', 'lider 20 cm/s · aralık 20 cm (hedef 20) · hata 2,1 cm · en yakın 12 cm', 'ortadan sapma 2,1 cm · en çok 5 cm', '1. tur 3,2 s · 2. tur sürüyor', 'ön 51 cm', 'sağ 41 cm', 'tutuyor: k1', 'çene 3,1 cm', '3 / 5 yerinde · 1 yanlış kutuda'];
  for (const v of vals) {
    const e = hudValue(v);
    assert.notEqual(e, v);
    assert.doesNotMatch(e, /[çğıöşüÇĞİÖŞÜ]|hedef|tur\b|raunt/, `${v} → ${e}`);
  }
});
