// v7: "Neden?" açıklamaları ve hesaplayıcılar
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Simulation } from '../src/sim/simulation.js';
import { PRESETS } from '../src/presets.js';
import { explain, kclAt, explainHTML, LESSON_OF } from '../src/ui/explain.js';
import { LESSONS } from '../src/lessons/index.js';
import * as C from '../src/ui/calculators.js';

const near = (a, b, tol) => assert.ok(Math.abs(a - b) <= tol, `${a} ≉ ${b} (±${tol})`);

test('Neden? her projedeki her parça için sayısal, NaN içermeyen açıklama üretir', () => {
  for (const p of PRESETS.filter((q) => q.build)) {
    const c = p.build();
    const sim = new Simulation(c);
    for (let i = 0; i < 10; i++) sim.advance(1 / 60);
    for (const comp of c.components) {
      const html = explainHTML(comp, { circuit: c, sim });
      assert.ok(!/NaN|undefined|\[object/.test(html), `${p.name} / ${comp.type}`);
      for (const k of kclAt(comp, { circuit: c, sim })) near(k.sum, 0, 1e-3);
    }
  }
});

test('Neden? 555 frekansını bağlı R1/R2/C ile hesaplar', () => {
  const c = PRESETS.find((p) => p.name.includes('555')).build();
  const sim = new Simulation(c);
  sim.advance(1 / 60);
  const e = explain(c.components.find((k) => k.type === 'ne555'), { circuit: c, sim });
  assert.ok(e.lines.some((l) => /f = 1,44.*Hz/.test(l.f || '')));
});

test('Neden? ders bağlantıları var olan derslere gider', () => {
  const ids = new Set(LESSONS.map((l) => l.id));
  for (const [type, id] of Object.entries(LESSON_OF)) assert.ok(ids.has(id), `${type} → ${id}`);
});

test('hesaplayıcılar: SI ayrıştırma, renk kodu, E serisi', () => {
  near(C.parseSI('4k7'), 4700, 1e-9);
  near(C.parseSI('100n'), 1e-7, 1e-15);
  near(C.parseSI('2,2M'), 2.2e6, 1e-6);
  near(C.parseSI('15m'), 0.015, 1e-12);
  assert.deepEqual(C.colorCode(4700).map((b) => b.name), ['Sarı', 'Mor', 'Kırmızı', 'Altın']);
  assert.deepEqual(C.colorCode(220, 5, 1).map((b) => b.name), ['Kırmızı', 'Kırmızı', 'Siyah', 'Siyah', 'Kahverengi']);
  assert.deepEqual(C.colorCode(4.7).map((b) => b.name), ['Sarı', 'Mor', 'Altın', 'Altın']);
  assert.equal(C.decodeBands([4, 7], 2), 4700);
  assert.equal(C.nearestE(206.7, C.E12, 'up'), 220);
  assert.equal(C.nearestE(1050), 1000);
});

test('hesaplayıcılar: LED, bölücü, Ohm, RC, 555, seri/paralel, pil, ADC', () => {
  const l = C.ledResistor(5, 1.9, 0.015);
  near(l.R, 206.67, 0.01);
  assert.equal(l.Rstd, 220);
  near(C.divider(9, 10000, 4700).Vout, 2.878, 0.001);
  near(C.dividerR2(5, 3.3, 10000), 19411.76, 0.1);
  const o = C.ohm({ V: 9, R: 330 });
  near(o.I, 0.02727, 1e-5);
  near(o.P, 0.24545, 1e-5);
  near(C.ohm({ P: 1, R: 100 }).V, 10, 1e-9);
  near(C.rc(10000, 100e-6).tau, 1, 1e-12);
  near(C.astable555(1000, 47000, 10e-6).f, 1.5189, 1e-3);
  near(C.astable555(C.astable555R2(1, 1000, 10e-6) > 0 ? 1000 : 0, C.astable555R2(1, 1000, 10e-6), 10e-6).f, 1.0, 0.01);
  assert.equal(C.seriesR([220, 330, 470]), 1020);
  near(C.parallelR([100, 100]), 50, 1e-9);
  near(C.batteryLife(2000, 25), 64, 1e-9);
  near(C.adcToV(512), 2.5024, 1e-4);
  assert.equal(C.vToAdc(2.5), 512);
  for (const calc of C.CALCS) {
    const vals = Object.fromEntries(calc.fields.map((f) => [f.k, f.def]));
    assert.ok(!/NaN|undefined/.test(calc.run(vals).html), calc.id);
  }
});

test('Kirchhoff: bağlantı noktasına giren ve çıkan akımlar toplamı sıfır', async () => {
  const { Circuit } = await import('../src/circuit.js');
  const c = new Circuit();
  const b = c.addComponent('battery', { voltage: 9 }, { x: -8, z: 0 });
  const r1 = c.addComponent('resistor', { resistance: 100 }, { x: 4, z: -3 });
  const r2 = c.addComponent('resistor', { resistance: 300 }, { x: 4, z: 3 });
  const j = c.addComponent('junction', {}, { x: 0, z: 0 });
  c.addWire({ id: b.id, t: 0 }, { id: j.id, t: 0 });
  c.addWire({ id: j.id, t: 0 }, { id: r1.id, t: 0 });
  c.addWire({ id: j.id, t: 0 }, { id: r2.id, t: 0 });
  c.addWire({ id: r1.id, t: 1 }, { id: b.id, t: 1 });
  c.addWire({ id: r2.id, t: 1 }, { id: b.id, t: 1 });
  const sim = new Simulation(c);
  sim.advance(1 / 60);
  const [k] = kclAt(j, { circuit: c, sim });
  assert.equal(k.items.length, 3);
  near(k.sum, 0, 1e-6);
  near(Math.max(...k.items.map((x) => Math.abs(x.I))), 0.12, 1e-3);
});
