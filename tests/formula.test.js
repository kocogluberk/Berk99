// Formül dizgisi: bütün formüllerde hiçbir karakter kaybolmamalı; temel kalıplar doğru biçimlenmeli.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formulaHTML, inline } from '../src/ui/formula.js';

const norm = (s) => [...s.replace(/[⁰¹²³⁴-⁹⁺⁻ⁿ]/g, (c) => c.normalize('NFKC')).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/&nbsp;/g, ' ').replace(/[\s_^()[\]{}/​:·]/g, '')].sort().join('');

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

test('alt simgeden sonraki hazır üs değişkenin üssüdür', () => {
  assert.match(formulaHTML('P = V_rms² / R'), /<sup>.*2.*<\/sup><sub>.*rms.*<\/sub>/);
  assert.doesNotMatch(formulaHTML('P = V_rms² / R'), /rms²/);
  assert.match(formulaHTML('e^(−2·g·h / v_son²)'), /<sub>[^²]*son[^²]*<\/sub>/);
  assert.equal(inline('V_rms² ve x^2'), 'V<sub>rms</sub>² ve x<sup>2</sup>');
});

test('ondalıklı üs ve ayrı eşitlikler', () => {
  assert.equal(inline('P ∝ m^1,5'), 'P ∝ m<sup>1,5</sup>');
  assert.equal((formulaHTML('ω = √(v · c) &nbsp;&nbsp; T = 2π / ω').match(/fx-eq/g) || []).length, 2, '&nbsp;&nbsp; eşitlikleri ayırır');
});

test('işlev çağrısı paydada bölünmez; açıklama dizisi satır satır yazılır', async () => {
  const den = (f) => formulaHTML(f).match(/fx-de">(.*?)<\/span><\/span>(?:<\/span>|$)/)?.[0].replace(/<[^>]+>/g, '');
  assert.match(formulaHTML('C = 2πε / ln(b/a)').replace(/<[^>]+>/g, '|'), /ln.*b.*a/);
  assert.ok(den('konum = toplam(a · b) / toplam(b)')?.includes('b'), 'toplam(b) bütünüyle paydada');
  assert.doesNotMatch(formulaHTML('y = 1 / 2(a + b)'), /fx-fr/, 'belirsiz yazım kesre çevrilmez');
  const { whereList } = await import('../src/ui/formula.js');
  const h = whereList(['v: hız (cm/s)', 'Robot `dur()` ile durur'], (x) => x);
  assert.match(h, /fx-sym/);
  assert.match(h, /fx-line/);
});

test('sözlük bağlantısı yanlış anlamlı kelimeyi bağlamaz', async () => {
  const { autoLink } = await import('../src/lessons/glossary.js');
  assert.doesNotMatch(autoLink('Zaman aşımı dolunca dur.'), /data-term="asim"/);
  assert.match(autoLink('Adım cevabında aşım %12 oldu.'), /data-term="asim"/);
  assert.doesNotMatch(autoLink('Yolu kesmek gerekir.'), /gl-term/);
});

test('etiketle yazılmış simgeler formülde düz yazı görünmez', () => {
  const h = formulaHTML('I<sub>k</sub> = U<sub>0</sub> / Z<sub>s</sub>');
  assert.doesNotMatch(h, /&lt;/);
  assert.equal((h.match(/<sub>/g) || []).length, 3);
  assert.doesNotMatch(formulaHTML('L = L<sub>0</sub> · 2<sup>(T<sub>r</sub> − T<sub>a</sub>) / 10</sup>'), /&lt;/, 'iç içe etiket');
  assert.equal((formulaHTML('S ≤ 16 → S<sub>PE</sub> = S<br>16 &lt; S').match(/fx-row/g) || []).length, 2);
});

test('bütün ders, soru bankası, el kitabı, tamir ve formül kartı formüllerinde karakter kaybı yok', async () => {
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
  const { FAULTS, loadFault } = await import('../src/repair/index.js');
  for (const f of FAULTS) walk(await loadFault(f.id));
  const { readdirSync } = await import('node:fs');
  for (const f of readdirSync(new URL('../src/guides/', import.meta.url))) walk((await import(`../src/guides/${f}`)).default);
  const { FORMULAS } = await import('../src/lessons/glossary.js');
  for (const f of FORMULAS) all.push(f.f);
  assert.ok(all.length > 700, `formül sayısı ${all.length}`);
  const bad = all.filter((f) => norm(formulaHTML(f).replace(/<[^>]+>/g, '')) !== norm(f.replace(/<\/?(sub|sup|b|br|i|em)\b[^>]*>/g, '')));
  assert.deepEqual(bad, []);
  assert.deepEqual(all.filter((f) => /&lt;\/?[a-z]/.test(formulaHTML(f))), [], 'formülde görünen HTML etiketi');
});
