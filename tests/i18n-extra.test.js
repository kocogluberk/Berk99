import { test } from 'node:test';
import assert from 'node:assert/strict';

globalThis.localStorage ??= { getItem() {}, setItem() {} };
globalThis.document ??= { documentElement: {}, body: { childNodes: [], nodeType: 1, tagName: 'BODY', closest: () => null, hasAttribute: () => false } };
globalThis.MutationObserver ??= class { observe() {} disconnect() {} };

const i18n = await import('../src/i18n.js');
const { TPL_EN } = await import('../src/i18n-extra.js');
i18n.setLang('en');
await i18n.ready();

test('sayı + kelime ve kalıplı hesap satırları çevrilir', () => {
  assert.equal(i18n.t('17 bölüm'), '17 chapters');
  assert.equal(i18n.t('3 parça ·'), '3 parts ·');
  assert.equal(i18n.t('aralık 1,67 × 2 m · kenara 0,83 / 1 m'), 'spacing 1,67 × 2 m · to wall 0,83 / 1 m');
  assert.equal(i18n.t('Aylık (30 gün) = 72 kWh × 3 TL = 216 TL').includes('Monthly'), true);
  const multi = i18n.t('P = 6 × 15 W = 90 W\nSigorta: I ≤ In → B10 A · kablo taşıma akımı 17,5 A ≥ 10 A');
  assert.match(multi, /Breaker: I ≤ In → B10 A · cable ampacity 17,5 A ≥ 10 A/);
});

test('kalıp tablosunda iki taraftaki # sayısı eşit', () => {
  for (const [k, v] of Object.entries(TPL_EN)) assert.equal((k.match(/#/g) || []).length, (v.match(/#/g) || []).length, k);
});

test('cihaz ve el kitabı özetlerinin İngilizcesi var', async () => {
  const D = await import('../src/devices/catalog.js');
  const list = Object.values(D).find(Array.isArray);
  for (const d of list) for (const s of [d.name, d.summary]) assert.notEqual(i18n.t(s), s, s);
});
