import test from 'node:test';
import assert from 'node:assert/strict';
import { LiveMeter } from '../src/ui/live-meter.js';
import { getPart } from '../src/parts/index.js';
import { PROJECTS } from '../src/projects.js';
import { Simulation } from '../src/sim/simulation.js';

const simOf = (name) => {
  const sim = new Simulation(PROJECTS.find((p) => p.name === name).build());
  sim.advance(0.05);
  return sim;
};
const meterOn = (sim) => {
  const uno = sim.circuit.components.find((c) => getPart(c.type).board);
  const ch = { id: 'x', kind: 'pin', compId: uno.id, gpio: 13 };
  return Object.assign(Object.create(LiveMeter.prototype), { getPart, list: [ch], channel: 'x', buf: [] });
};

test('Canlı Ölçümler: kart pinini okur', () => {
  const sim = simOf('Trafik ışığı');
  const m = meterOn(sim);
  m.sample(sim);
  assert.equal(m.buf.length, 1);
  assert.ok(m.buf[0].v > 4, `D13 = ${m.buf[0].v} V`);
});

test('Canlı Ölçümler: devre değişince eski kanal hata vermez', () => {
  const m = meterOn(simOf('Trafik ışığı'));
  m.list[0].compId = 'c99'; // eski devrenin kartı, yeni devrede bu kimlikte parça yok
  const next = simOf('LED + direnç');
  assert.equal(next.circuit.getComponent('c99'), null);
  assert.doesNotThrow(() => m.sample(next));
  assert.equal(m.buf.length, 0);
});
