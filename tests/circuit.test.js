import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildCircuit, Circuit } from '../src/circuit.js';

const close = (a, b, tol = 1e-3) => assert.ok(Math.abs(a - b) <= tol * Math.max(1, Math.abs(b)), `${a} ≉ ${b}`);
const byLabel = (c, l) => c.components.find((x) => x.label === l);

test('seri dirençler: eşdeğer direnç toplamdır', () => {
  const c = buildCircuit({
    voltage: 12,
    hasSwitch: true,
    components: [
      { type: 'resistor', value: 100, ratedPower: 5 },
      { type: 'resistor', value: 200, ratedPower: 5 },
    ],
  });
  const r = c.solve();
  close(r.summary.Req, 300, 1e-3);
  close(r.summary.current, 0.04);
  close(r.comp.get(byLabel(c, 'R1').id).V, 4);
  close(r.comp.get(byLabel(c, 'R2').id).V, 8);
});

test('paralel dirençler', () => {
  const c = buildCircuit({
    voltage: 10,
    components: [
      { type: 'resistor', value: 100, branch: 1, ratedPower: 5 },
      { type: 'resistor', value: 100, branch: 2, ratedPower: 5 },
      { type: 'resistor', value: 50, branch: 3, ratedPower: 5 },
    ],
  });
  const r = c.solve();
  close(r.summary.Req, 25);
  close(r.comp.get(byLabel(c, 'R3').id).I, 0.2);
});

test('karma devre ve iç direnç', () => {
  const c = buildCircuit({
    voltage: 9,
    internalR: 1,
    components: [
      { type: 'resistor', value: 10, ratedPower: 50 },
      { type: 'resistor', value: 20, branch: 1, ratedPower: 50 },
      { type: 'resistor', value: 20, branch: 2, ratedPower: 50 },
    ],
  });
  const r = c.solve();
  close(r.summary.Req, 20);
  close(r.summary.current, 9 / 21);
});

test('açık anahtar akımı keser', () => {
  const c = buildCircuit({ voltage: 9, hasSwitch: true, components: [{ type: 'lamp', value: 30 }] });
  byLabel(c, 'S1').props.closed = false;
  const r = c.solve();
  assert.ok(Math.abs(r.summary.current) < 1e-6);
  assert.ok(r.warnings.some((w) => w.includes('akım geçmiyor')));
});

test('aşırı güçte ampul yanar', () => {
  const c = buildCircuit({ voltage: 24, components: [{ type: 'lamp', value: 10, ratedPower: 3 }] });
  const r = c.solve();
  assert.equal(byLabel(c, 'L1').props.burned, true);
  assert.equal(r.events.length, 1);
});

test('kısa devre algılanır', () => {
  const c = buildCircuit({ voltage: 9, components: [] });
  const r = c.solve();
  assert.ok(r.shortCircuit);
});

test('pil yoksa uyarı verir', () => {
  const c = new Circuit();
  c.addComponent('resistor');
  const r = c.solve();
  assert.equal(r.ok, false);
});

test('JSON ile kaydet / aç aynı sonucu verir', () => {
  const c = buildCircuit({
    voltage: 12,
    hasSwitch: true,
    components: [
      { type: 'resistor', value: 10, ratedPower: 50 },
      { type: 'lamp', value: 20, branch: 1 },
      { type: 'motor', value: 15, branch: 2 },
    ],
  });
  const r1 = c.solve();
  const c2 = Circuit.fromJSON(JSON.parse(JSON.stringify(c.toJSON())));
  const r2 = c2.solve();
  close(r2.summary.current, r1.summary.current);
  assert.equal(c2.components.length, c.components.length);
  const added = c2.addComponent('resistor');
  assert.ok(!c.components.some((x) => x.id === added.id));
});

test('ayrı toprak sembolleri aynı düğümdür (aralarında kablo gerekmez)', () => {
  const c = new Circuit();
  const b = c.addComponent('battery', { voltage: 9, internalR: 0.01 }, { x: 0, z: 0 });
  const r = c.addComponent('resistor', { resistance: 1000 }, { x: 10, z: 0 });
  const g1 = c.addComponent('ground', {}, { x: 0, z: 10 });
  const g2 = c.addComponent('ground', {}, { x: 10, z: 10 });
  c.addWire({ id: b.id, t: 0 }, { id: r.id, t: 0 });
  c.addWire({ id: r.id, t: 1 }, { id: g2.id, t: 0 });
  c.addWire({ id: b.id, t: 1 }, { id: g1.id, t: 0 });
  const I = Math.abs(c.solve().comp.get(r.id).I);
  assert.ok(Math.abs(I - 0.009) < 1e-4, String(I));
});
