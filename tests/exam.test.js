// Sınav modu: sayısal cevap okuma, havuz, seçim dengesi, puanlama, kitapçık, basılı kâğıt; rapor blokları.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LESSONS } from '../src/lessons/index.js';
import { buildPool, drawExam, grade, numericAnswer, numOk, toNumber, bookletB, rng, standsAlone } from '../src/exam/core.js';
import { paperHtml } from '../src/exam/paper.js';
import { loadAllQ } from '../src/qbank/index.js';
import { reportBlocks, instruments, si } from '../src/ui/lab-report.js';
import { steps } from '../src/labs/num.js';
import { reportHtml, reportDocx } from '../src/export/report.js';

const ids = (n) => LESSONS.filter((l) => l.level === n).map((l) => l.id);

test('tek sayılı cevap okunur, birden çok sayılı ya da açıklamalı cevap okunmaz', () => {
  assert.deepEqual(numericAnswer('**I ≈ 14,1 mA**'), { sym: 'I', v: 14.1, unit: 'mA' });
  assert.deepEqual(numericAnswer('v_ç = −2,35 V.'), { sym: 'v_ç', v: -2.35, unit: 'V' });
  assert.deepEqual(numericAnswer('THD ≈ %48,3'), { sym: 'THD', v: 48.3, unit: '%' });
  assert.deepEqual(numericAnswer('17 280 satır'), { sym: '', v: 17280, unit: 'satır' });
  for (const s of ['0,3 A = 300 mA', '4,5 V, 0,45 Ω', '0 0 1 0 1', '≈ 3,24 V — güvenli', '±0,044 V', 'I ≥ 5 A', '%70 azalır mı', '1·10⁻⁷ F', 'LED yanar', '0011']) assert.equal(numericAnswer(s), null, s);
  assert.equal(toNumber('−1 250,5'), -1250.5);
  assert.ok(numOk('14,3', 14.1) && !numOk('15', 14.1) && !numOk('', 0) && numOk('0', 0));
});

test('sayısal soruların doğru cevabı kendi denetimiyle (verify) uyumlu', async () => {
  let n = 0;
  let ok = 0;
  for (const [, d] of await loadAllQ())
    for (const L of d.lessons)
      for (const q of L.questions) {
        const a = ['hesap', 'devre'].includes(q.kind) && numericAnswer(q.answer);
        if (!a || !q.verify?.length) continue;
        n++;
        // verify SI biriminde ya da gösterilen birimde olabilir: 10'un kuvveti kadar fark serbest.
        // Bir kısım soruda verify geri yerine koyma yapar (cevabın kendisini değil verileni sınar); çoğunluk tutmalı.
        if (q.verify.some(([v]) => [-12, -9, -6, -3, -2, 0, 2, 3, 6, 9, 12].some((e) => Math.abs(Math.abs(v) - Math.abs(a.v) * 10 ** e) <= Math.abs(v) * 0.03 + 1e-15))) ok++;
      }
  assert.ok(n > 150, `sayısal soru ${n}`);
  assert.ok(ok / n > 0.85, `${ok}/${n}`);
});

test('önceki soruya dayanan sorular sınava girmez', () => {
  for (const q of ['Aynı devrede akım kaç?', '**Önceki** röle bobininde enerji?', 'Yukarıdaki devrede V kaç?']) assert.ok(!standsAlone({ q }), q);
  for (const q of ['Bir devrede aynı akım geçer mi?', 'Dersin devresi (9 V) için akım kaç?']) assert.ok(standsAlone({ q }), q);
});

test('seçim: istenen sayılar, tekrar yok, aynı tohum aynı sınav, dersler dengeli, toplam 100', async () => {
  const want = [...ids(3), ...ids(14)];
  const pool = await buildPool(want);
  assert.equal(new Set(pool.map((q) => q.id)).size, pool.length);
  const cfg = { seed: 42, counts: { test: 10, num: 4, open: 6 }, diffs: [1, 2, 3] };
  const a = drawExam(pool, cfg);
  assert.equal(a.length, 20);
  assert.equal(new Set(a.map((q) => q.id)).size, 20);
  assert.deepEqual(a.map((q) => q.id), drawExam(pool, cfg).map((q) => q.id));
  assert.notDeepEqual(a.map((q) => q.id), drawExam(pool, { ...cfg, seed: 43 }).map((q) => q.id));
  assert.equal(a.reduce((s, q) => s + q.pts, 0), 100);
  const n = {};
  a.forEach((q) => (n[q.lesson || q.level] = (n[q.lesson || q.level] || 0) + 1));
  assert.ok(Math.max(...Object.values(n)) <= 4, JSON.stringify(n));
  assert.ok(drawExam(pool, { ...cfg, diffs: [3] }).every((q) => q.type === 'test' || q.diff === 3));
  const one = await buildPool([want[0]]);
  assert.ok(one.every((q) => q.lesson === want[0]), 'tek ders seçilince yalnız o ders');
});

test('puanlama: doğru, boş, yanlış cezası, kısmi puan, zayıf konular', () => {
  const T = (id, lesson, pts) => ({ id, type: 'test', lesson, level: 1, pts, options: ['a', 'b'], answer: 1 });
  const qs = [T('1', 'x', 20), T('2', 'x', 20), T('3', 'y', 20), { id: '4', type: 'num', lesson: 'y', level: 1, pts: 20, num: { v: 5, unit: 'V' } }, { id: '5', type: 'open', lesson: 'z', level: 1, pts: 20 }];
  const r = grade(qs, { 0: 1, 1: 0, 3: '5,1', 4: 'yanıt' }, { 4: 0.5 }, 4);
  assert.equal(r.score, 45); // 20 + 20 + 10 − 20/4
  assert.deepEqual([r.right, r.wrong, r.blank, r.pending], [2, 1, 1, 0]);
  assert.deepEqual(r.weak.map((w) => w.lesson).sort(), ['x', 'y', 'z']);
  assert.equal(grade(qs, {}, {}, 4).score, 0);
  assert.equal(grade(qs, { 0: 1, 1: 1, 2: 1, 3: '5', 4: 'a' }, { 4: 1 }).score, 100);
});

test('B kitapçığı aynı soruların karışık hali; doğru şık doğru kalır', async () => {
  const a = drawExam(await buildPool(ids(14)), { seed: 5, counts: { test: 10, num: 2, open: 2 }, diffs: [1, 2, 3] });
  const b = bookletB(a, 5);
  assert.deepEqual(b.map((q) => q.id).sort(), a.map((q) => q.id).sort());
  assert.notDeepEqual(b.map((q) => q.id), a.map((q) => q.id));
  for (const q of b.filter((x) => x.type === 'test')) {
    const o = a.find((x) => x.id === q.id);
    assert.equal(q.options[q.answer], o.options[o.answer]);
  }
  const o = { title: 'Vize <1>', minutes: 60, penalty: 4 };
  const sheet = paperHtml([['A', a], ['B', b]], o, 'sheet');
  const key = paperHtml([['A', a], ['B', b]], o, 'key');
  assert.ok(sheet.includes('Vize &lt;1&gt;') && !/undefined|NaN/.test(sheet + key));
  assert.ok(!sheet.includes('class="sol"'), 'soru kâğıdında çözüm yok');
  assert.ok(key.includes('class="sol"'));
  assert.equal(sheet.match(/<article class="q">/g).length, 2 * a.length);
});

test('tohumlu üreteç 0–1 arasında', () => {
  for (const s of [0, 1, 999999999]) {
    const r = rng(s);
    for (let i = 0; i < 200; i++) {
      const v = r();
      assert.ok(v >= 0 && v < 1);
    }
  }
});

test('laboratuvar raporu: hata hesabı, boş alanlar, HTML ve Word', () => {
  const lab = { aim: 'Amaç & <b>', theory: ['a'], procedure: ['1. Kur', '2. Ölç'], expected: [['Ölçüm', 'Kuram', 'Simülasyon'], ['I', '15,0 mA', '14,9 mA'], ['V', '5 V', '5 V']], questions: ['Neden?'] };
  const b = reportBlocks(lab, { m: ['14,7 mA'], x: [['Ek', '10 V', '11 V'], ['', '', '']], a: [], end: 'Uydu.\nİyi.' }, [{ n: 2, name: 'Direnç' }], [{ svg: '<svg viewBox="0 0 1 1"/>', caption: 'Şema' }]);
  const T = b.filter((x) => x.table).map((x) => x.table.rows);
  assert.deepEqual(T[1], [['I', '15,0 mA', '14,7 mA', '%2,0'], ['V', '5 V', '—', '—']]);
  assert.deepEqual(T[2], [['Ek', '10 V', '11 V', '%10,0']]);
  const html = reportHtml({ title: 'R', portrait: true, rows: [['Ad', 'X']] }, b);
  assert.ok(html.includes('A4 portrait') && html.includes('Amaç &amp; &lt;b&gt;') && html.includes('<ol><li>Kur</li>') && html.includes('Şekil 1. Şema'));
  assert.ok(reportDocx({ title: 'R', rows: [] }, b.map((x) => (x.svg ? { png: { b64: 'AAAA', w: 1, h: 1 }, caption: '' } : x))).length > 1000);
  assert.equal(si(0.0147, 'A'), '14,7 mA');
  assert.equal(si(-5, 'V'), '-5,00 V');
  assert.equal(si(0, 'V'), '0,00 V');
  const circuit = { components: [{ id: 1, type: 'voltmeter', label: 'VM1' }, { id: 2, type: 'led', label: 'D1' }] };
  assert.deepEqual(instruments({ circuit, sim: { result: { comp: new Map([[1, { V: 3.3 }], [2, { V: 1 }]]) } } }), [{ label: 'VM1', text: '3,30 V' }]);
});

test('föy adımları: yalnız tamamı sıralı numaralıysa numara atılır', () => {
  assert.deepEqual(steps(['1. Kur', '2. Ölç']), ['Kur', 'Ölç']);
  assert.deepEqual(steps(['Kur', 'Oku', '3. ve 4. kolu aç']), ['Kur', 'Oku', '3. ve 4. kolu aç']);
});
