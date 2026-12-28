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
  assert.equal(i18n.t('32 bölüm · 199 ders'), '32 chapters · 199 lessons');
  const multi = i18n.t('Gerçek akım = (5 − 1.9) / 220 Ω = 14,1 mA\nDirençteki güç = 43,7 mW → 0.125 W direnç yeterli');
  assert.match(multi, /^Actual current = \(5 − 1\.9\) \/ 220 Ω = 14,1 mA\nPower in the resistor = 43,7 mW/);
});

test('Araçlar hesaplayıcılarının başlığı, alanları ve sonuç satırları çevrilir', async () => {
  const { CALCS } = await import('../src/ui/calculators.js');
  const out = [];
  for (const c of CALCS) {
    const html = c.run(Object.fromEntries(c.fields.map((f) => [f.k, f.def]))).html.replace(/<svg[\s\S]*?<\/svg>/g, '');
    const lines = [c.title, c.hint || '', ...c.fields.map((f) => f.label), ...html.split(/<[^>]*>/)].map((s) => s.trim());
    for (const s of lines) if (/[a-zçğıöşü]{3}/i.test(s) && i18n.t(s) === s) out.push(`${c.id}: ${s}`);
  }
  assert.deepEqual(out, []);
});

test('kalıp tablosunda iki taraftaki # sayısı eşit', () => {
  for (const [k, v] of Object.entries(TPL_EN)) assert.equal((k.match(/#/g) || []).length, (v.match(/#/g) || []).length, k);
});

test('cihaz ve el kitabı özetlerinin İngilizcesi var', async () => {
  const D = await import('../src/devices/catalog.js');
  const list = Object.values(D).find(Array.isArray);
  for (const d of list) for (const s of [d.name, d.summary]) assert.notEqual(i18n.t(s), s, s);
});

test('yalın sayılar değişmez; ders listesindeki alt başlık ve parça etiketleri İngilizceye çevrilir', async () => {
  for (const n of ['1', '2', '5', '10']) assert.equal(i18n.t(n), n);
  assert.equal(i18n.t('±%1'), '±1%');
  assert.equal(i18n.t('%5'), '5%');
  const { LESSONS } = await import('../src/lessons/index.js');
  const tr = /[çğışöüÇĞİŞÖÜ]|\b(ve|ile|pil|kaynak|bobin|diyot|anahtar|direnci?|trafo|buton|ampermetre|voltmetre|multimetre|sigorta|besleme)\b/i;
  const out = [];
  for (const l of LESSONS) for (const s of [l.tagline, ...(l.parts || []).slice(0, 3)]) if (s && tr.test(s) && i18n.t(s) === s) out.push(`${l.id}: ${s}`);
  assert.deepEqual(out, []);
});
