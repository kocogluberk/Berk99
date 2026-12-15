// Formül dizgisi: bütün formüllerde hiçbir karakter kaybolmamalı; temel kalıplar doğru biçimlenmeli.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formulaHTML, inline } from '../src/ui/formula.js';

const norm = (s) => [...s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/[\s_^()[\]{}/​:·]/g, '')].sort().join('');

test('kesir, kök, alt/üst simge', () => {
  const h = formulaHTML('f_c = 1 / (2π · R · C)');
  const plain = (x) => x.replace(/<(?!\/?(sub|sup)\b)[^>]+>/g, '');
  assert.match(plain(h), /f<sub>c<\/sub>/);
  assert.match(h, /class="fx-fr"><span class="fx-nu">.*?1.*?<\/span><span class="fx-de">/);
  assert.match(formulaHTML('ω₀ = 1 / √(LC)'), /fx-sq/);
  assert.match(formulaHTML('V_C(t) = V · (1 − e^(−t/τ))'), /<sup>/);
  assert.doesNotMatch(formulaHTML('Okunan = V / 5 V × 1023'), /fx-fr/, 'belirsiz "V / 5 V" kesre çevrilmez');
  assert.match(formulaHTML('Göz 1:  (R1 + R3)·I₁ = 10'), /fx-lab">Göz 1</);
  assert.equal(inline('V_T ve e^(−t/τ)'), 'V<sub>T</sub> ve e<sup>−t/τ</sup>');
});

test('bütün ders, soru bankası, el kitabı ve formül kartı formüllerinde karakter kaybı yok', async () => {
  const all = [];
  const walk = (o) => {
    if (!o || typeof o !== 'object') return;
    if (typeof o.formula === 'string') all.push(o.formula);
    for (const k in o) walk(o[k]);
  };
  for (let n = 1; n <= 32; n++) {
    walk(await import(`../src/lessons/l${n}.theory.js`).catch(() => null));
    walk((await import(`../src/qbank/q${n}.js`).catch(() => null))?.default);
  }
  const { loadAll } = await import('../src/handbook/index.js');
  for (const [, d] of await loadAll()) walk(d);
  const { FORMULAS } = await import('../src/lessons/glossary.js');
  for (const f of FORMULAS) all.push(f.f);
  assert.ok(all.length > 700, `formül sayısı ${all.length}`);
  const bad = all.filter((f) => norm(formulaHTML(f).replace(/<[^>]+>/g, '')) !== norm(f));
  assert.deepEqual(bad, []);
});
