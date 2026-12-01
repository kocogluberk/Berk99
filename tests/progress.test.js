// Seviye sınavları, rozetler ve sertifika
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS, LESSONS } from '../src/lessons/index.js';
import { examPool, drawExam, gradeExam, EXTRA, EXAM_SIZE } from '../src/lessons/exams.js';
import { BADGES, summarize, earnedBadges, skillMap, certificateHTML } from '../src/ui/progress.js';

test('her seviyenin sınav havuzu en az 10 soru ve sorular geçerli', () => {
  for (const lv of LEVELS) {
    const pool = examPool(lv.n);
    assert.ok(pool.length >= EXAM_SIZE, `seviye ${lv.n}: ${pool.length}`);
    for (const q of pool) assert.ok(q.q && q.options?.length >= 2 && q.answer >= 0 && q.answer < q.options.length, `${lv.n}: ${q.q}`);
    assert.equal(EXTRA[lv.n]?.length, 5);
  }
});

test('sınav çekimi tekrarsız ve tohuma göre tekrarlanabilir; puanlama', () => {
  const a = drawExam(2, 42);
  const b = drawExam(2, 42);
  assert.deepEqual(a.map((q) => q.q), b.map((q) => q.q));
  assert.equal(new Set(a.map((q) => q.q)).size, a.length);
  const all = gradeExam(a, Object.fromEntries(a.map((q, i) => [i, q.answer])));
  assert.equal(all.pct, 1);
  assert.equal(all.passed, true);
  const none = gradeExam(a, {});
  assert.equal(none.passed, false);
});

test('rozetler ilerlemeye göre kazanılır', () => {
  const isDone = (ids) => (l) => ids.has(l.id);
  const empty = summarize({}, isDone(new Set()));
  assert.equal(earnedBadges(empty).length, 0);
  const l7 = new Set(LESSONS.filter((l) => l.level === 7).map((l) => l.id));
  const S = summarize({ __exam: { 1: { best: 1, passed: true } }, __ch: Object.fromEntries([...Array(10)].map((_, i) => [`c${i}`, 3])), __stats: { faults: 3, guides: 1, guidesSolo: 1, lookups: [...Array(20)].map((_, i) => `t${i}`) } }, isDone(l7));
  const got = new Set(earnedBadges(S).map((b) => b.id));
  for (const id of ['ilk-adim', 'lv1', 'kusursuz', 'kodcu', 'tasarimci', 'muhendis', 'kurucu', 'kendi-basina', 'dedektif', 'kelime-avcisi']) assert.ok(got.has(id), id);
  assert.ok(!got.has('tam-kurs'));
  assert.equal(new Set(BADGES.map((b) => b.id)).size, BADGES.length);
  const map = skillMap(S);
  assert.equal(map.length, LEVELS.length);
  assert.equal(map.find((r) => r.n === 7).done, l7.size);
});

test('sertifika adı kaçışlı yazar ve özet içerir', () => {
  const S = summarize({ __exam: { 2: { best: 0.8, passed: true } } }, () => false);
  const html = certificateHTML('<script>x</script> Ayşe', S, new Date(2026, 0, 5));
  assert.ok(!html.includes('<script>x'));
  assert.match(html, /&lt;script&gt;x&lt;\/script&gt; Ayşe/);
  assert.match(html, /BAŞARI SERTİFİKASI/);
  assert.match(html, /%80/);
});
