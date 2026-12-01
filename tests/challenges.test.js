// Tasarım görevleri: başlangıç tezgâhı puan almamalı, örnek çözüm 3 yıldız almalı.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CHALLENGES, scoreChallenge, grade } from '../src/lessons/challenges.js';
import { LESSONS } from '../src/lessons/index.js';
import { Simulation } from '../src/sim/simulation.js';

const run = (c, frames = 40) => {
  const sim = new Simulation(c);
  for (let i = 0; i < frames; i++) sim.advance(1 / 60);
  return { circuit: c, sim };
};

test('yıldız hesabı: zorunlular + bonuslar', () => {
  assert.equal(grade([{ ok: true, req: true }, { ok: false }, { ok: false }]).stars, 1);
  assert.equal(grade([{ ok: true, req: true }, { ok: true }, { ok: true }, { ok: true }]).stars, 3);
  assert.equal(grade([{ ok: false, req: true }, { ok: true }]).stars, 0);
});

for (const ch of CHALLENGES) {
  test(`görev ${ch.id}: başlangıç 0★, çözüm 3★`, () => {
    assert.ok(ch.title && ch.brief && ch.hint && ch.allowed.length, 'metinler');
    if (ch.lesson) assert.ok(LESSONS.some((l) => l.id === ch.lesson), `ders ${ch.lesson}`);
    const s = scoreChallenge(ch, run(ch.start()));
    assert.equal(s.stars, 0, `başlangıç ${JSON.stringify(s.checks.filter((k) => k.ok).map((k) => k.text))}`);
    const r = scoreChallenge(ch, run(ch.solution()));
    assert.equal(r.stars, 3, `çözüm: ${r.checks.filter((k) => !k.ok).map((k) => k.text).join(' ; ')}`);
  });
}

test('görev: izin verilmeyen parça zorunlu kontrolü düşürür', () => {
  const ch = CHALLENGES.find((c) => c.id === 'c-led10');
  const c = ch.solution();
  c.addComponent('uno', {}, { x: 20, z: 0 });
  const r = scoreChallenge(ch, run(c));
  assert.equal(r.ok, false);
});
