import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Circuit } from '../src/circuit.js';
import { Simulation } from '../src/sim/simulation.js';

const near = (a, b, tol) => assert.ok(Math.abs(a - b) <= tol, `${a} ≉ ${b} (±${tol})`);

function loop(bat, load) {
  const c = new Circuit();
  const b = c.addComponent('battery', bat, { x: 0, z: 0 });
  const r = c.addComponent(load[0], load[1], { x: 5, z: 0 });
  c.addWire({ id: b.id, t: 0 }, { id: r.id, t: 0 });
  c.addWire({ id: r.id, t: 1 }, { id: b.id, t: 1 });
  return { c, b, r };
}

test('gerçekçi pil zamanla boşalır', () => {
  const { c, b } = loop({ voltage: 9, internalR: 1.5, realistic: true, capacity: 100, soc: 1 }, ['resistor', { resistance: 90, ratedPower: 5 }]);
  const sim = new Simulation(c);
  // ~0,1 A → 100 mAh yaklaşık 1 saat; 30 dakika ilerlet
  for (let k = 0; k < 120; k++) sim.advance(15);
  const soc = b.props.soc;
  assert.ok(soc > 0.4 && soc < 0.62, `soc=${soc}`);
  assert.ok(sim.result.comp.get(b.id).hoursLeft > 0.3);
});

test('güneş paneli: kısa devre akımı ışıkla orantılı, açık devre ~Voc', () => {
  const c = new Circuit();
  const pv = c.addComponent('solar', { irradiance: 1000, watts: 1, voc: 6 }, { x: 0, z: 0 });
  const vm = c.addComponent('voltmeter', {}, { x: 5, z: 0 });
  c.addWire({ id: pv.id, t: 0 }, { id: vm.id, t: 0 });
  c.addWire({ id: pv.id, t: 1 }, { id: vm.id, t: 1 });
  const r = c.solve();
  near(r.comp.get(vm.id).V, 6, 0.3);
  const c2 = new Circuit();
  const pv2 = c2.addComponent('solar', { irradiance: 500, watts: 1, voc: 6 }, { x: 0, z: 0 });
  const am = c2.addComponent('ammeter', {}, { x: 5, z: 0 });
  c2.addWire({ id: pv2.id, t: 0 }, { id: am.id, t: 0 });
  c2.addWire({ id: pv2.id, t: 1 }, { id: am.id, t: 1 });
  near(c2.solve().comp.get(am.id).I, (1 / 6) * 1.25 * 0.5, 0.01);
});

test('aşırı yüklenen direnç ısınır ve yanar', () => {
  const { c, r } = loop({ voltage: 12 }, ['resistor', { resistance: 100, ratedPower: 0.25 }]); // 1,44 W ≈ 5,8×
  const sim = new Simulation(c);
  let events = [];
  for (let k = 0; k < 6 * 60; k++) events.push(...(sim.advance(1 / 60).events || []));
  assert.equal(r.props.burned, true);
  assert.ok(events.some((e) => e.includes('YANDI')));
  assert.equal(sim.result.comp.get(r.id).I, 0);
});

test('toleranslar açıkken direnç değeri sabit ve sınır içinde sapar', () => {
  const { c, r } = loop({ voltage: 10 }, ['resistor', { resistance: 1000, tolerance: 10 }]);
  c.settings.tolerances = true;
  const i1 = c.solve().comp.get(r.id).I;
  const i2 = c.solve().comp.get(r.id).I;
  assert.equal(i1, i2);
  assert.ok(Math.abs(10 / i1 - 1000) <= 100 && Math.abs(10 / i1 - 1000) > 0.01, `R=${10 / i1}`);
  c.settings.tolerances = false;
  near(c.solve().comp.get(r.id).I, 0.01, 1e-6);
});

test('gizli arızalar: kopuk ve kısa devre parça, kopuk kablo', () => {
  let t = loop({ voltage: 9 }, ['resistor', { resistance: 100, fault: 'open' }]);
  assert.equal(t.c.solve().comp.get(t.r.id).I, 0);
  t = loop({ voltage: 9, internalR: 1 }, ['resistor', { resistance: 100, fault: 'short' }]);
  assert.ok(t.c.solve().comp.get(t.r.id).I > 5);
  t = loop({ voltage: 9 }, ['resistor', { resistance: 100 }]);
  t.c.wires[0].broken = true;
  assert.equal(t.c.solve().comp.get(t.r.id).I, 0);
});

test('arıza oyunu davranışı değiştiren bir arıza yerleştirir', async () => {
  const { PRESETS } = await import('../src/presets.js');
  const { injectFault } = await import('../src/ui/faults.js');
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (const name of ['LED + direnç', '555 yanıp sönen LED', '7805 regülatör']) {
    const c = PRESETS.find((p) => p.name === name).build();
    const f = injectFault(c, rnd);
    assert.ok(f, `${name}: arıza yok`);
    const target = f.target === 'wire' ? c.getWire(f.id) : c.getComponent(f.id);
    assert.ok(f.target === 'wire' ? target.broken : target.props.fault, name);
  }
});
