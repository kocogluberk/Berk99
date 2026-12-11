// Soru Bankası: her ders kapsanmış mı, soru sayıları/türleri, çözümler, sayısal denetimler, şekiller.
import test from 'node:test';
import assert from 'node:assert/strict';
import { QB_LEVELS, KINDS, OPEN_KINDS, loadQLevel, questionText } from '../src/qbank/index.js';

const isUni = (lv) => lv.track === 'uni';
// QB_ONLY=14,15 ile yalnız bazı seviyeler denetlenebilir (yazım sırasında)
const ONLY = (process.env.QB_ONLY || '').split(',').filter(Boolean).map(Number);
const levels = ONLY.length ? QB_LEVELS.filter((l) => ONLY.includes(l.n)) : QB_LEVELS;

const plain = (s) => String(s ?? '');
const bad = /NaN|Infinity|undefined|\[object Object\]|\$\{/;

for (const lv of levels) {
  test(`Soru bankası seviye ${lv.n}: ${lv.title}`, async () => {
    const d = await loadQLevel(lv.n);
    assert.equal(d.level, lv.n, 'level alanı');
    const ids = lv.lessons.map((l) => l.id);
    assert.deepEqual(
      d.lessons.map((L) => L.id),
      ids,
      'dersler derslerdeki sırayla ve eksiksiz olmalı',
    );
    for (const L of d.lessons) {
      const where = `${lv.n}/${L.id}`;
      assert.ok(Array.isArray(L.intro) && L.intro.length >= 3, `${where}: konu özeti en az 3 blok`);
      const introLen = L.intro.map((b) => JSON.stringify(b)).join('').length;
      assert.ok(introLen >= 1200, `${where}: konu özeti çok kısa (${introLen})`);
      for (const b of L.intro) {
        const s = JSON.stringify(b);
        assert.ok(!bad.test(s.replace(/"fig":"[^"]*"/g, '')), `${where}: özet bloğunda bozuk değer: ${s.slice(0, 120)}`);
        if (b.fig) assert.ok(/^<svg[\s\S]*<\/svg>$/.test(b.fig.trim()) && !/NaN|undefined/.test(b.fig), `${where}: özet şekli geçersiz`);
      }
      const qs = L.questions;
      const n = qs.length;
      const open = qs.filter((q) => OPEN_KINDS.includes(q.kind)).length;
      const calc = qs.filter((q) => q.kind === 'hesap' || q.kind === 'devre').length;
      if (isUni(lv)) {
        assert.ok(n >= 12, `${where}: en az 12 soru (${n})`);
        assert.ok(open >= 4, `${where}: en az 4 açık uçlu (${open})`);
        assert.ok(qs.some((q) => q.kind === 'turetme'), `${where}: en az 1 türetme sorusu`);
        assert.ok(qs.some((q) => q.kind === 'tasarim'), `${where}: en az 1 tasarım sorusu`);
        assert.ok(calc >= 5, `${where}: en az 5 hesap/devre sorusu (${calc})`);
      } else {
        assert.ok(n >= 10, `${where}: en az 10 soru (${n})`);
        assert.ok(open >= 4, `${where}: en az 4 açık uçlu (${open})`);
        assert.ok(calc >= 4 || qs.filter((q) => q.kind === 'kod').length >= 4, `${where}: en az 4 hesap/devre (ya da kod) sorusu (${calc})`);
      }
      for (const d3 of [1, 2, 3]) assert.ok(qs.some((q) => q.diff === d3), `${where}: zorluk ${d3} sorusu yok`);
      const seen = new Set();
      qs.forEach((q, k) => {
        const w = `${where} soru ${k + 1}`;
        assert.ok(KINDS[q.kind], `${w}: tür geçersiz (${q.kind})`);
        assert.ok([1, 2, 3].includes(q.diff), `${w}: zorluk 1-3`);
        assert.ok(plain(q.q).trim().length >= 25, `${w}: soru metni kısa`);
        assert.ok(Array.isArray(q.solution) && q.solution.length >= 1 && q.solution.every((s) => plain(s).trim().length > 0), `${w}: çözüm adımları`);
        if (q.kind !== 'kavram' || q.diff > 1) assert.ok(q.solution.length >= 2 || plain(q.solution[0]).length >= 160, `${w}: çözüm adım adım olmalı`);
        assert.ok(plain(q.answer).trim().length > 0, `${w}: sonuç`);
        const txt = questionText(q);
        assert.ok(!bad.test(txt), `${w}: metinde bozuk değer: ${txt.match(bad)?.[0]}`);
        const key = plain(q.q).trim();
        assert.ok(!seen.has(key), `${w}: aynı soru iki kez`);
        seen.add(key);
        if (q.fig) assert.ok(/^<svg[\s\S]*<\/svg>$/.test(q.fig.trim()) && !/NaN|undefined/.test(q.fig), `${w}: şekil geçersiz`);
        for (const v of q.verify || []) {
          const [got, want, tol = 0.01] = v;
          assert.ok(Number.isFinite(got) && Number.isFinite(want), `${w}: verify sayı değil (${got}, ${want})`);
          const err = want === 0 ? Math.abs(got) : Math.abs(got - want) / Math.abs(want);
          assert.ok(err <= tol, `${w}: verify tutmuyor: ${got} ≠ ${want} (bağıl hata ${err.toFixed(4)} > ${tol})`);
        }
      });
      if (qs.filter((q) => q.kind === 'hesap').length) {
        const withVerify = qs.filter((q) => q.kind === 'hesap' && q.verify?.length).length;
        assert.ok(withVerify >= Math.ceil(qs.filter((q) => q.kind === 'hesap').length * 0.6), `${where}: hesap sorularının çoğu verify taşımalı (${withVerify})`);
      }
    }
  });
}
