// Menü görselleri: her cihaz, seviye, bölüm, arıza, araç, parça ve malzemenin üretilmiş bir resmi olmalı (`npm run menu-art`).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { DEVICES } from '../src/devices/catalog.js';
import { LEVELS } from '../src/lessons/index.js';
import { CHAPTERS } from '../src/handbook/index.js';
import { GALLERY } from '../src/handbook/gallery.js';
import { FAULTS } from '../src/repair/index.js';
import { allParts } from '../src/parts/index.js';
import { art, artUrl } from '../src/ui/menu-art.js';

const DIR = new URL('../src/assets/menu/', import.meta.url);
const files = new Set(fs.readdirSync(DIR));
const tools = [...fs.readFileSync(new URL('../src/ui/calculators.js', import.meta.url), 'utf8').matchAll(/\['open\w+', '(\w+)',/g)].map((m) => m[1]);
const materials = Object.values(GALLERY).flatMap((g) => g.items);
const want = [
  ...DEVICES.map((d) => `dev-${d.id}`),
  ...LEVELS.map((l) => `lvl-${l.n}`),
  ...CHAPTERS.map((c) => `hb-${c.id}`),
  ...FAULTS.map((f) => `rp-${f.id}`),
  ...tools.map((t) => `tool-${t}`),
  ...allParts().filter((p) => !p.hidden).map((p) => `part-${p.type}`),
  ...materials.map((m) => m.id),
];

test('her menü öğesinin görseli var, fazlalık yok', () => {
  assert.equal(tools.length, 8);
  assert.deepEqual(want.filter((n) => !files.has(`${n}.webp`)), [], 'görseli eksik: npm run menu-art -- <ad>');
  const set = new Set(want.map((n) => `${n}.webp`));
  assert.deepEqual([...files].filter((f) => !set.has(f)), [], 'kullanılmayan görsel');
});

test('görseller geçerli webp, boş değil ve küçük', () => {
  let sum = 0;
  for (const n of want) {
    const b = fs.readFileSync(new URL(`${n}.webp`, DIR));
    assert.equal(b.toString('latin1', 0, 4) + b.toString('latin1', 8, 12), 'RIFFWEBP', n);
    assert.ok(b.length > 700 && b.length < 60 * 1024, `${n}: ${b.length} bayt`);
    sum += b.length;
  }
  assert.ok(sum < 6 * 1024 * 1024, `toplam ${(sum / 1048576).toFixed(1)} MB`);
});

test('malzeme galerisi: kimlikler tek, metinler dolu ve kısa, görseller en çok 25 KB', () => {
  const src = fs.readFileSync(new URL('../scripts/menu-art/materials.js', import.meta.url), 'utf8');
  assert.equal(new Set(materials.map((m) => m.id)).size, materials.length, 'yinelenen kimlik');
  for (const [k, g] of Object.entries(GALLERY)) assert.ok(g.title && g.items.length >= 5, k);
  for (const { id, name, text } of materials) {
    assert.match(id, /^mz-[a-z0-9-]+$/);
    assert.ok(name && name.length < 60, id);
    assert.ok(text.length > 40 && text.length < 260 && /[.!?]$/.test(text), `${id}: metin ${text.length}`);
    assert.match(src, new RegExp(`^  '?${id.slice(3)}'?: \\(\\) =>`, 'm'), `${id}: materials.js'de modeli yok`);
    assert.ok(fs.statSync(new URL(`${id}.webp`, DIR)).size <= 25 * 1024, `${id}: 25 KB'tan büyük`);
  }
});

test('art(): ekran okuyucudan gizli, tembel yüklenen resim', () => {
  assert.match(artUrl('lvl-1'), /assets\/menu\/lvl-1\.webp$/);
  assert.match(art('lvl-1', 'x'), /class="art x" aria-hidden="true"><img [^>]*alt="" loading="lazy"/);
});
