// Arayüz kodundaki t('…') metinlerinin ve index.html düğmelerinin İngilizcesi var mı?
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

globalThis.document ??= { documentElement: { lang: '' }, body: null, querySelectorAll: () => [], addEventListener() {} };
globalThis.localStorage ??= { getItem: (k) => (k === 'devre3b.lang' ? 'en' : null), setItem() {}, removeItem() {} };
const i18n = await import('../src/i18n.js');
try {
  i18n.setLang('en');
} catch {
  /* gövde yok: yalnız sözlük gerekli */
}
await i18n.ready();
const { helpTexts, helpHTML } = await import('../src/ui/help.js');

const root = new URL('../', import.meta.url);
const read = (p) => readFileSync(new URL(p, root), 'utf8');
// İki dilde aynı yazılanlar
const SAME = new Set(['Nominal', 'Normal', 'PCB SVG', 'Via', 'DRC', 'pin', 'Google Drive…', 'Dil / Language', 'F8', 'F10', 'http://192.168.4.10/', 'CSV', 'Sonar']);
const missing = (s) => /[a-zçğıöşü]/i.test(s) && !SAME.has(s) && i18n.t(s) === s;

test('t(…) ile çevrilen her arayüz metninin İngilizcesi var', () => {
  const files = ['src/main.js', ...readdirSync(new URL('src/ui', root)).filter((f) => f.endsWith('.js')).map((f) => `src/ui/${f}`)];
  const out = new Set();
  for (const f of files)
    for (const m of read(f).matchAll(/\bt\('((?:[^'\\]|\\.)+)'\)/g)) {
      const k = m[1].replace(/\\'/g, "'");
      if (missing(k)) out.add(`${f}: ${k}`);
    }
  assert.deepEqual([...out], []);
});

test('index.html düğme ve ipucu metinlerinin İngilizcesi var', () => {
  const out = new Set();
  for (const m of read('index.html').matchAll(/(?:data-text|title|aria-label|placeholder)="([^"]+)"/g)) if (missing(m[1])) out.add(m[1]);
  assert.deepEqual([...out], []);
});

test('yardım penceresi: bütün satırlar çevrili, tuşlar <kbd> içinde', () => {
  assert.deepEqual(helpTexts().filter(missing), []);
  const h = helpHTML();
  assert.match(h, /<kbd>Ctrl<\/kbd><kbd>K<\/kbd>/);
  assert.equal((h.match(/<section>/g) || []).length, 4);
});
