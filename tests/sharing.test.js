import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Circuit, wirePath2D } from '../src/circuit.js';
import { toSpice, spiceNum } from '../src/export/spice.js';

function rc() {
  const c = new Circuit();
  const g = c.addComponent('funcgen', { freq: 1000, amplitude: 1 }, { x: 0, z: 0 }, 1);
  const r = c.addComponent('resistor', { resistance: 1000 }, { x: 3, z: -2 });
  const k = c.addComponent('capacitor', { capacitance: 0.1 }, { x: 6, z: 0 }, 1);
  const gnd = c.addComponent('ground', {}, { x: 3, z: 3 });
  c.addWire({ id: g.id, t: 0 }, { id: r.id, t: 0 });
  c.addWire({ id: r.id, t: 1 }, { id: k.id, t: 0 });
  c.addWire({ id: k.id, t: 1 }, { id: gnd.id, t: 0 });
  c.addWire({ id: g.id, t: 1 }, { id: gnd.id, t: 0 });
  return { c, g, r, k };
}

test('spiceNum mühendislik ön ekleri', () => {
  assert.equal(spiceNum(1000), '1k');
  assert.equal(spiceNum(1e-7), '100n');
  assert.equal(spiceNum(4700000), '4.7Meg');
  assert.equal(spiceNum(0.22), '220m');
  assert.equal(spiceNum(0), '0');
});

test('RC devresinin SPICE netlisti', () => {
  const { c } = rc();
  const s = toSpice(c);
  const lines = s.split('\n');
  const R = lines.find((l) => l.startsWith('R1 '));
  const C = lines.find((l) => l.startsWith('C1 '));
  const V = lines.find((l) => l.startsWith('V'));
  assert.ok(R && C && V, s);
  assert.match(R, / 1k$/);
  assert.match(C, / 100n$/);
  assert.match(V, /SIN\(0 1 1k\)/);
  // jeneratör GND ve kondansatör alt ucu toprak (0)
  assert.equal(C.split(' ')[2], '0');
  assert.equal(V.split(' ')[2], '0');
  // direnç ile kondansatör ortak düğümü paylaşır
  assert.equal(R.split(' ')[2], C.split(' ')[1]);
  assert.ok(s.includes('.tran') && s.trim().endsWith('.end'));
});

test('desteklenmeyen parçalar yorum olarak yazılır, modeller eklenir', () => {
  const c = new Circuit();
  const b = c.addComponent('battery', { voltage: 5 }, { x: 0, z: 0 });
  const led = c.addComponent('led', { color: 'green' }, { x: 4, z: 0 });
  const u = c.addComponent('hcsr04', {}, { x: 8, z: 4 });
  c.addWire({ id: b.id, t: 0 }, { id: led.id, t: 0 });
  c.addWire({ id: led.id, t: 1 }, { id: b.id, t: 1 });
  const s = toSpice(c);
  assert.match(s, /\.model LED_GREEN D\(/);
  assert.ok(s.split('\n').some((l) => l.startsWith(`* ${u.label}:`)), s);
});

test('kablo büküm noktaları yolu belirler', () => {
  const c = new Circuit();
  const a = c.addComponent('junction', {}, { x: 0, z: 0 });
  const b = c.addComponent('junction', {}, { x: 4, z: 4 });
  const w = c.addWire({ id: a.id, t: 0 }, { id: b.id, t: 0 });
  assert.deepEqual(wirePath2D(c, w), [{ x: 0, z: 0 }, { x: 4, z: 0 }, { x: 4, z: 4 }]);
  w.via = [{ x: 0, z: 2 }];
  assert.deepEqual(wirePath2D(c, w), [{ x: 0, z: 0 }, { x: 0, z: 2 }, { x: 4, z: 2 }, { x: 4, z: 4 }]);
});

test('not kartı çözücüyü etkilemez ve kayıtta korunur', () => {
  const { c, r } = rc();
  const before = c.solve();
  const n = c.addComponent('note', { text: 'Alçak geçiren filtre', color: 'blue' }, { x: 2, z: 6 });
  c.wires[0].via = [{ x: 1, z: -2 }];
  const after = c.solve();
  assert.ok(Math.abs((before.comp.get(r.id).I ?? 0) - (after.comp.get(r.id).I ?? 0)) < 1e-9);
  const back = Circuit.fromJSON(JSON.parse(JSON.stringify(c.toJSON())));
  assert.equal(back.getComponent(n.id).props.text, 'Alçak geçiren filtre');
  assert.deepEqual(back.wires[0].via, [{ x: 1, z: -2 }]);
  assert.ok(!toSpice(back).includes('Alçak'));
});
