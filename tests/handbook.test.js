// Elektrikçinin El Kitabı: her bölüm yüklenir, blokları geçerli, yeterince ayrıntılı ve şekilleri düzgün SVG.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CHAPTERS, loadChapter, sectionText } from '../src/handbook/index.js';
import { blocksHTML, theoryWords } from '../src/ui/blocks.js';
import { LIVE } from '../src/handbook/live-list.js';

const KINDS = ['h', 'p', 'list', 'steps', 'code', 'formula', 'fig', 'box', 'table', 'example', 'recap', 'check', 'calc', 'checklist', 'gallery', 'live'];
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

test('el kitabı: bölüm listesi tutarlı', () => {
  assert.ok(CHAPTERS.length >= 15);
  assert.equal(new Set(CHAPTERS.map((c) => c.id)).size, CHAPTERS.length);
  for (const c of CHAPTERS) assert.ok(c.title && c.summary && c.icon, c.id);
});

for (const c of CHAPTERS) {
  test(`el kitabı bölümü: ${c.title}`, async () => {
    const d = await loadChapter(c.id);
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
        if (k === 'checklist') {
          const cl = b.checklist;
          assert.match(cl.id || '', /^[a-z0-9-]+$/, `${c.id}/${s.id}: kontrol listesi kimliği`);
          assert.ok(cl.title && cl.items?.length >= 3 && cl.items.every((x) => typeof x === 'string' && x), `${c.id}/${s.id}: kontrol listesi en az 3 madde`);
        }
        if (k === 'live') assert.ok(LIVE.some((x) => x.id === b.live), `${c.id}/${s.id}: canlı şema yok: ${b.live}`);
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
    assert.ok(words >= 2500, `${c.id}: en az 2500 kelime (şu an ${words})`);
    assert.ok(visuals >= 4, `${c.id}: en az 4 şekil/tablo (şu an ${visuals})`);
    assert.ok(figs >= 2, `${c.id}: en az 2 şekil (şu an ${figs})`);
    const last = d.sections.at(-1).blocks;
    assert.ok(last.some((b) => b.recap?.length >= 5), `${c.id}: bölüm sonu özeti (≥5 madde)`);
    assert.ok(last.some((b) => b.check?.length >= 5), `${c.id}: bölüm sonu kendini sına (≥5 soru)`);
    if (d.quiz) {
      assert.ok(d.quiz.length >= 12, `${c.id}: en az 12 test sorusu`);
      assert.equal(new Set(d.quiz.map((q) => q.q)).size, d.quiz.length, `${c.id}: tekrarlanan test sorusu`);
      for (const q of d.quiz) {
        assert.ok(q.q && q.why, `${c.id}: soru/açıklama eksik: ${q.q}`);
        assert.ok(q.o?.length === 4 && new Set(q.o).size === 4, `${c.id}: 4 farklı şık: ${q.q}`);
        assert.ok(Number.isInteger(q.a) && q.a >= 0 && q.a < 4, `${c.id}: doğru şık: ${q.q}`);
        for (const x of [q.q, q.why, ...q.o]) assert.ok(!/undefined|NaN/.test(x), `${c.id}: soruda undefined/NaN: ${q.q}`);
      }
      // doğru şık hep aynı harfte olmasın
      const n = [0, 0, 0, 0];
      for (const q of d.quiz) n[q.a]++;
      assert.ok(Math.max(...n) <= Math.ceil(d.quiz.length * 0.5) && Math.min(...n) >= 1, `${c.id}: doğru şıklar dengesiz (${n})`);
    }
  });
}
