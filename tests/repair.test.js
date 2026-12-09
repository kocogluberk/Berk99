// Tamir Atölyesi: her arıza anlatımı yüklenir, blokları geçerli, yeterince ayrıntılı ve şekilleri düzgün SVG.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FAULTS, GROUPS, loadFault } from '../src/repair/index.js';
import { sectionText } from '../src/handbook/index.js';
import { blocksHTML, theoryWords } from '../src/ui/blocks.js';

const KINDS = ['h', 'p', 'list', 'steps', 'code', 'formula', 'fig', 'box', 'table', 'example', 'recap', 'check', 'calc'];
const BOXES = ['tip', 'warn', 'life', 'note', 'example', 'history', 'mistake'];

// SVG etiket dengesi: açılan her etiket kapanmalı
function svgBalanced(s) {
  const stack = [];
  for (const m of s.matchAll(/<(\/?)([a-zA-Z][\w-]*)([^>]*?)(\/?)>/g)) {
    const [, close, name, , self] = m;
    if (self) continue;
    if (close) {
      if (stack.pop() !== name) return false;
    } else stack.push(name);
  }
  return stack.length === 0;
}

test('tamir: arıza listesi tutarlı', () => {
  assert.ok(FAULTS.length >= 20);
  assert.equal(new Set(FAULTS.map((c) => c.id)).size, FAULTS.length);
  const groups = new Set(GROUPS.map((g) => g[0]));
  for (const c of FAULTS) assert.ok(c.title && c.summary && c.icon && c.board && groups.has(c.group), c.id);
});

for (const c of FAULTS) {
  test(`tamir anlatımı: ${c.title}`, async () => {
    const d = await loadFault(c.id);
    assert.ok(Array.isArray(d.sections) && d.sections.length >= 5, `${c.id}: en az 5 kısım`);
    assert.equal(new Set(d.sections.map((s) => s.id)).size, d.sections.length, `${c.id}: kısım kimlikleri benzersiz`);
    let words = 0;
    let visuals = 0;
    let figs = 0;
    for (const s of d.sections) {
      assert.match(s.id, /^[a-z0-9-]+$/, `${c.id}/${s.id}: kimlik biçimi`);
      assert.ok(s.title && Array.isArray(s.blocks) && s.blocks.length >= 2, `${c.id}/${s.id}: içerik`);
      words += theoryWords(s.blocks);
      for (const b of s.blocks) {
        const k = Object.keys(b).find((x) => KINDS.includes(x));
        assert.ok(k, `${c.id}/${s.id}: bilinmeyen blok ${JSON.stringify(Object.keys(b))}`);
        if (k === 'fig') {
          figs++;
          assert.match(b.fig, /^<svg[\s>]/, `${c.id}/${s.id}: şekil SVG ile başlar`);
          assert.ok(svgBalanced(b.fig), `${c.id}/${s.id}: SVG etiketleri dengeli`);
          assert.ok(!/NaN|undefined/.test(b.fig), `${c.id}/${s.id}: şekilde NaN/undefined`);
        }
        if (k === 'fig' || k === 'table') visuals++;
        if (k === 'table') {
          assert.ok(b.table.head.length >= 2 && b.table.rows.length >= 2, `${c.id}/${s.id}: tablo boyutu`);
          for (const r of b.table.rows) assert.equal(r.length, b.table.head.length, `${c.id}/${s.id}: tablo sütun sayısı (${r[0]})`);
        }
        if (k === 'box') assert.ok(BOXES.includes(b.box) && b.text, `${c.id}/${s.id}: kutu türü/metni`);
        if (k === 'example') assert.ok(b.example.q && b.example.steps?.length >= 2 && b.example.result, `${c.id}/${s.id}: çözümlü örnek eksik`);
        if (k === 'check') for (const q of b.check) assert.ok(q.q && q.a, `${c.id}/${s.id}: soru/cevap`);
        if (k === 'calc') {
          const vals = Object.fromEntries(b.calc.inputs.map((p) => [p.k, p.options ? (isNaN(Number(p.v)) ? p.v : Number(p.v)) : Number(p.v)]));
          const out = b.calc.out(vals);
          assert.equal(typeof out, 'string', `${c.id}/${s.id}: hesap aracı metin döndürür`);
          assert.ok(!/NaN|undefined|Infinity/.test(out), `${c.id}/${s.id}: hesap aracı çıktısı: ${out}`);
        }
        for (const v of Object.values(b)) if (typeof v === 'string') assert.ok(!/\bundefined\b|NaN/.test(v), `${c.id}/${s.id}: metinde undefined/NaN`);
      }
      const html = blocksHTML(s.blocks, new Set(), `t-${s.id}-`);
      assert.ok(html.length > 100, `${c.id}/${s.id}: HTML üretildi`);
      assert.ok(sectionText(s).length > 200, `${c.id}/${s.id}: aranabilir metin`);
    }
    assert.ok(words >= 2000, `${c.id}: en az 2000 kelime (şu an ${words})`);
    assert.ok(visuals >= 4, `${c.id}: en az 4 şekil/tablo (şu an ${visuals})`);
    assert.ok(figs >= 2, `${c.id}: en az 2 şekil (şu an ${figs})`);
    const last = d.sections.at(-1).blocks;
    assert.ok(last.some((b) => b.recap?.length >= 5), `${c.id}: bölüm sonu özeti (≥5 madde)`);
    assert.ok(last.some((b) => b.check?.length >= 5), `${c.id}: bölüm sonu kendini sına (≥5 soru)`);
  });
}
