// Konu anlatımı kalite denetimi: genişletilmiş seviyelerde her ders ortak iskelete uyar
// (çözümlü örnekler, görseller, özet, kendini sına, asgari uzunluk) ve örneklerdeki sayılar doğrulanır.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS, LESSONS } from '../src/lessons/index.js';
import { theoryWords } from '../src/ui/lessons.js';
import { loadAllTheory } from '../src/lessons/index.js';

await loadAllTheory(); // konu anlatımı tembel yüklenir

/** Anlatımı genişletilmiş seviyeler (partiler ilerledikçe eklenir). LEVELS=7,13 ile tek seviye denenebilir. */
export const EXPANDED = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32];
const only = process.env.LEVELS ? process.env.LEVELS.split(',').map(Number) : EXPANDED;
const uni = (n) => LEVELS.find((v) => v.n === n)?.track === 'uni';
const strs = (v, out = []) => {
  if (typeof v === 'string') out.push(v);
  else if (Array.isArray(v)) v.forEach((x) => strs(x, out));
  else if (v && typeof v === 'object') Object.values(v).forEach((x) => strs(x, out));
  return out;
};

test('genişletilmiş derslerin konu anlatımı ortak iskelete uyar', () => {
  for (const l of LESSONS.filter((q) => only.includes(q.level))) {
    const th = l.theory;
    const of = (k) => th.filter((b) => b[k]);
    const ex = of('example');
    assert.ok(ex.length >= 2, `${l.id}: çözümlü örnek ${ex.length} (en az 2)`);
    for (const { example: e } of ex) {
      assert.ok(e.q && e.q.length >= 20, `${l.id}: örnek sorusu`);
      assert.ok(e.steps?.length >= 2 && e.result, `${l.id}: "${e.title || e.q.slice(0, 20)}" çözüm adımları / sonuç`);
      if (e.verify) {
        const [got, want, tol = 0.01] = e.verify;
        assert.ok(Math.abs(got - want) <= Math.max(Math.abs(want) * tol, 1e-9), `${l.id}: "${e.title}" sayısı ${got} ≉ ${want}`);
      }
    }
    const recap = of('recap');
    assert.equal(recap.length, 1, `${l.id}: özet kutusu`);
    assert.ok(recap[0].recap.length >= 4, `${l.id}: özet en az 4 madde`);
    const check = of('check');
    assert.equal(check.length, 1, `${l.id}: kendini sına`);
    assert.ok(check[0].check.length >= 4 && check[0].check.every((c) => c.q && c.a), `${l.id}: kendini sına en az 4 soru`);
    const visuals = of('fig').length + of('table').length + of('code').length;
    assert.ok(visuals >= 2, `${l.id}: görsel blok ${visuals} (en az 2)`);
    const words = theoryWords(th);
    const min = uni(l.level) ? 1600 : 450;
    if (uni(l.level)) {
      // üniversite dersleri: derinleşme bölümü, sınav düzeyi 4. örnek, tasarım problemi, ileri okuma
      assert.ok(ex.length >= 4, `${l.id}: üniversite dersinde en az 4 çözümlü örnek`);
      assert.ok(th.some((b) => /^Derinleşme/.test(b.h || '')), `${l.id}: Derinleşme başlığı`);
      assert.equal(th.filter((b) => b.box === 'design').length, 1, `${l.id}: tasarım problemi`);
      assert.equal(th.filter((b) => b.box === 'read').length, 1, `${l.id}: ileri okuma`);
      assert.ok(check[0].check.length >= 6, `${l.id}: kendini sına en az 6 soru`);
    }
    assert.ok(words >= min, `${l.id}: ${words} kelime (en az ${min})`);
    assert.ok(of('h').length >= 4, `${l.id}: en az 4 başlık`);
    for (const b of of('fig')) assert.ok(/^<svg[\s>]/.test(b.fig.trim()) && b.fig.trim().endsWith('</svg>'), `${l.id}: şekil SVG değil`);
    for (const b of of('fig')) assert.ok(!/NaN|Infinity|undefined/.test(b.fig), `${l.id}: şekilde geçersiz sayı (${b.caption ?? ''})`);
    for (const s of strs(th)) {
      assert.ok(s.trim().length > 0, `${l.id}: boş metin`);
      assert.ok(!/undefined|NaN|\[object Object\]/.test(s.replace(/<svg[\s\S]*<\/svg>/, '')), `${l.id}: bozuk metin: ${s.slice(0, 80)}`);
    }
  }
});

test('yeni blok türleri yalnız bilinen alanları taşır', () => {
  for (const l of LESSONS)
    for (const b of l.theory) {
      const k = Object.keys(b)[0];
      assert.ok(['h', 'p', 'list', 'steps', 'code', 'formula', 'fig', 'box', 'table', 'calc', 'caption', 'example', 'recap', 'check'].includes(k), `${l.id}: bilinmeyen blok ${k}`);
    }
});
