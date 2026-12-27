// Laboratuvar föyleri: her projede ve derste var, biçimi tam, sayılar geçerli.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PROJECTS, META } from '../src/projects.js';
import { LESSONS } from '../src/lessons/index.js';
import { loadProjectLab, loadLessonExtra, projectBatch, lessonBatch } from '../src/labs/index.js';
import { labNumber, labError } from '../src/labs/num.js';

const ONLY = process.env.LAB; // ör. LAB=prj-a node --test tests/labs.test.js
const texts = (o) => (typeof o === 'string' ? [o] : Array.isArray(o) ? o.flatMap(texts) : o && typeof o === 'object' ? Object.values(o).flatMap(texts) : []);

function check(name, r, uni) {
  assert.ok(r, `föy yok: ${name}`);
  assert.ok(r.aim?.length > 30, `amaç: ${name}`);
  assert.ok(r.theory?.length >= 3, `kuram: ${name}`);
  assert.ok(r.procedure?.length >= 5, `adımlar: ${name}`);
  assert.ok(r.expected?.length >= 3, `beklenen sonuçlar (başlık + ≥2 satır): ${name}`);
  for (const k of ['expected', 'design']) for (const row of r[k] || []) assert.equal(row.length, 3, `${k} 3 sütun: ${name}`);
  if (r.design) assert.doesNotMatch(r.design[0][1], /^[≈%]?\s*\d/, `tasarım tablosunun ilk satırı başlık olmalı: ${name}: ${r.design[0].join(' | ')}`);
  if (!uni) assert.deepEqual(r.expected[0], ['Ölçüm', 'Kuram', 'Simülasyon'], name);
  if (!uni) assert.equal(new Set(r.expected.map((x) => x[0])).size, r.expected.length, `yinelenen ölçüm adı: ${name}`);
  for (const k of ['safety', 'theory', 'procedure', 'errors', 'questions', 'answers', 'extend']) if (r[k] !== undefined) assert.ok(Array.isArray(r[k]), `${k} liste olmalı: ${name}`);
  assert.ok(r.errors?.length >= 3, `sık hatalar: ${name}`);
  assert.ok(r.questions?.length >= 4, `sorular: ${name}`);
  assert.equal(r.answers?.length, r.questions.length, `her sorunun cevabı: ${name}`);
  assert.ok(r.extend?.length >= 2, `geliştirme: ${name}`);
  for (const s of texts(r)) {
    assert.doesNotMatch(s, /\b(NaN|undefined|Infinity)\b|\[object|\*\*|<[a-zA-Z/]/, `${name}: ${s.slice(0, 80)}`);
    assert.ok(s.trim().length > 0, `boş metin: ${name}`);
    assert.doesNotMatch(s, /\d\.\d(?!\d{2}(\D|$))[\d]*\s?(V|A|Ω|kΩ|mA|Hz|kHz|ms|µF|W)\b/, `ondalık virgül: ${name}: ${s.slice(0, 80)}`);
  }
}

test('her projenin laboratuvar föyü tam', async () => {
  for (const p of PROJECTS) if (!ONLY || projectBatch(p) === ONLY) check(p.name, await loadProjectLab(p.name), !!META[p.name]?.report);
});

test('her dersin laboratuvar föyü, kullanım alanı ve ileri çalışması var', async () => {
  for (const l of LESSONS) {
    if (ONLY && lessonBatch(l) !== ONLY) continue;
    const e = await loadLessonExtra(l.id);
    check(l.id, e?.lab);
    assert.ok(e.uses?.length >= 3, `kullanım alanı: ${l.id}`);
    assert.ok(e.extend?.length >= 3, `ileri çalışma: ${l.id}`);
  }
});

test('föy sayısı okuma ve bağıl hata', () => {
  assert.deepEqual(labNumber('≈ 22,7 Hz'), { v: 22.7, unit: 'Hz' });
  assert.deepEqual(labNumber('4,7 kΩ'), { v: 4700, unit: 'Ω' });
  assert.equal(labNumber('−3,4 V').v, -3.4);
  assert.equal(labNumber('%9,3').v, 9.3);
  assert.equal(labNumber('1.250 Hz').v, 1250);
  assert.ok(Math.abs(labNumber('15 mA').v - 0.015) < 1e-12);
  assert.equal(labNumber('3,00 V ideal / 2,63 V kayıplı'), null);
  assert.equal(labNumber('yanıp söner'), null);
  assert.ok(Math.abs(labError('5,00 V', '4,9 V') + 2) < 1e-9);
  assert.ok(Math.abs(labError('15 mA', '14,7') + 2) < 1e-9, 'birimsiz ölçüm kuramın biriminde');
  assert.ok(Math.abs(labError('4,7 kΩ', '4700 Ω')) < 1e-9);
  assert.equal(labError('5 V', '5 A'), null);
});
