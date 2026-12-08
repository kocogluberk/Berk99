import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS, LESSONS } from '../src/lessons/index.js';
import { Simulation } from '../src/sim/simulation.js';
import { getPart } from '../src/parts/index.js';
import { loadAllTheory } from '../src/lessons/index.js';

await loadAllTheory(); // konu anlatımı tembel yüklenir

test('ders kataloğu tutarlı', () => {
  const ids = new Set();
  for (const l of LESSONS) {
    assert.ok(!ids.has(l.id), `yinelenen id ${l.id}`);
    ids.add(l.id);
    assert.ok(LEVELS.some((v) => v.n === l.level), `${l.id} seviyesi`);
    assert.ok(l.theory?.length >= 4, `${l.id} teori`);
    assert.ok(l.steps?.length >= 3, `${l.id} adımlar`);
    assert.ok(l.quiz?.length >= 2, `${l.id} sınav`);
    assert.ok(l.summary?.length >= 2, `${l.id} özet`);
    for (const q of l.quiz) assert.ok(q.answer >= 0 && q.answer < q.options.length, `${l.id} cevap aralığı`);
    for (const s of l.steps) {
      const k = s.kind || 'do';
      assert.ok(['do', 'measure', 'calc', 'observe', 'predict'].includes(k), `${l.id} adım türü ${k}`);
      if (k === 'do') assert.equal(typeof s.check, 'function', `${l.id} check`);
      if (k === 'calc') assert.ok(Number.isFinite(typeof s.answer === 'function' ? NaN : s.answer) || typeof s.answer === 'function', `${l.id} calc`);
      if (k === 'measure') assert.equal(typeof s.answer, 'function', `${l.id} measure`);
      if (k === 'predict') assert.ok(s.answer >= 0 && s.answer < s.options.length, `${l.id} predict`);
      assert.ok(s.why, `${l.id}: "${s.text.slice(0, 30)}" neden açıklaması yok`);
    }
  }
});

test('her dersin başlangıç devresi kurulur ve hatasız çalışır', () => {
  for (const l of LESSONS.filter((q) => q.setup)) {
    const c = l.setup();
    const sim = new Simulation(c);
    for (let k = 0; k < 30; k++) sim.advance(1 / 60);
    for (const comp of c.components) {
      if (getPart(comp.type).board) {
        const st = sim.states.get(comp.id);
        assert.equal(st?.error ?? null, null, `${l.id}: ${st?.error?.message}`);
      }
      assert.ok(!comp.props.burned && !comp.props.blown, `${l.id}: ${comp.label} başta yanık`);
    }
    const ctx = { circuit: c, sim };
    // kontrol ve cevap fonksiyonları başlangıç devresinde hata fırlatmamalı
    for (const s of l.steps) {
      if (s.check) s.check(ctx);
      if (typeof s.answer === 'function') s.answer(ctx);
    }
  }
});
