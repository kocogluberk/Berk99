import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Circuit } from '../src/circuit.js';
import { Simulation } from '../src/sim/simulation.js';

const near = (a, b, tol) => assert.ok(Math.abs(a - b) <= tol, `${a} ≉ ${b} (±${tol})`);

test('multimetre AC kademesi sinüsün RMS değerini ölçer', () => {
  const c = new Circuit();
  const ac = c.addComponent('acsource', { vrms: 12 }, { x: 0, z: 0 });
  const mm = c.addComponent('multimeter', { mode: 'vac' }, { x: 5, z: 0 });
  c.addWire({ id: ac.id, t: 0 }, { id: mm.id, t: 0 });
  c.addWire({ id: ac.id, t: 1 }, { id: mm.id, t: 1 });
  const sim = new Simulation(c);
  for (let k = 0; k < 30; k++) sim.advance(1 / 60);
  near(sim.result.comp.get(mm.id).reading.value, 12, 0.3);
  assert.ok(sim.h * 1 >= 0);
});

test('RC alçak geçiren filtre kesim frekansında ~%70 geçirir', () => {
  // R = 1 kΩ, C = 1 µF → fc ≈ 159 Hz
  const c = new Circuit();
  const fg = c.addComponent('funcgen', { freq: 159.15, amplitude: 1, waveform: 'sine' }, { x: 0, z: 0 });
  const r = c.addComponent('resistor', { resistance: 950 }, { x: 4, z: 0 }); // + 50 Ω çıkış direnci
  const cap = c.addComponent('capacitor', { capacitance: 1 }, { x: 8, z: 0 });
  c.addWire({ id: fg.id, t: 0 }, { id: r.id, t: 0 });
  c.addWire({ id: r.id, t: 1 }, { id: cap.id, t: 0 });
  c.addWire({ id: cap.id, t: 1 }, { id: fg.id, t: 1 });
  const sim = new Simulation(c);
  let peak = 0;
  for (let k = 0; k < 60; k++) {
    sim.advance(1 / 60);
    if (k > 20) {
      // adım içinde örnekleme: tepe değeri izle
    }
  }
  for (let k = 0; k < 400; k++) {
    sim.advance(1 / 4000);
    peak = Math.max(peak, sim.result.comp.get(cap.id).V);
  }
  near(peak, Math.SQRT1_2, 0.06);
});

test('transformatör ve köprü diyot: 230 V → ~12 V AC → doğrultulmuş DC', () => {
  const c = new Circuit();
  const ac = c.addComponent('acsource', { vrms: 230 }, { x: 0, z: 0 });
  const tr = c.addComponent('transformer', { ratio: 0.0522 }, { x: 5, z: 0 });
  const br = c.addComponent('bridge', {}, { x: 10, z: 0 });
  const cap = c.addComponent('electrolytic', { capacitance: 1000, ratedVoltage: 25 }, { x: 14, z: 0 });
  const load = c.addComponent('resistor', { resistance: 1000 }, { x: 14, z: 4 });
  c.addWire({ id: ac.id, t: 0 }, { id: tr.id, t: 0 });
  c.addWire({ id: ac.id, t: 1 }, { id: tr.id, t: 1 });
  c.addWire({ id: tr.id, t: 2 }, { id: br.id, t: 1 });
  c.addWire({ id: tr.id, t: 3 }, { id: br.id, t: 2 });
  c.addWire({ id: br.id, t: 0 }, { id: cap.id, t: 0 });
  c.addWire({ id: br.id, t: 3 }, { id: cap.id, t: 1 });
  c.addWire({ id: cap.id, t: 0 }, { id: load.id, t: 0 });
  c.addWire({ id: cap.id, t: 1 }, { id: load.id, t: 1 });
  const sim = new Simulation(c);
  for (let k = 0; k < 60; k++) sim.advance(1 / 60);
  const v = sim.result.comp.get(cap.id).V;
  assert.ok(v > 13.5 && v < 16.5, `Vdc=${v}`);
  assert.equal(cap.props.blown, false);
});

test('osiloskop örnek kaydeder', () => {
  const c = new Circuit();
  const fg = c.addComponent('funcgen', { freq: 100, amplitude: 3, waveform: 'square' }, { x: 0, z: 0 });
  const sc = c.addComponent('scope', {}, { x: 5, z: 0 });
  c.addWire({ id: fg.id, t: 0 }, { id: sc.id, t: 0 });
  c.addWire({ id: fg.id, t: 1 }, { id: sc.id, t: 2 });
  const sim = new Simulation(c);
  for (let k = 0; k < 10; k++) sim.advance(1 / 60);
  const buf = sim.states.get(sc.id).buf;
  assert.ok(buf.length > 100);
  const vs = buf.map((b) => b[1]);
  near(Math.max(...vs), 3, 0.1);
  near(Math.min(...vs), -3, 0.1);
  assert.equal(buf[0][2], null);
});

test('multimetre direnç ölçer', () => {
  const c = new Circuit();
  const r = c.addComponent('resistor', { resistance: 4700 }, { x: 0, z: 0 });
  const mm = c.addComponent('multimeter', { mode: 'ohm' }, { x: 5, z: 0 });
  c.addWire({ id: r.id, t: 0 }, { id: mm.id, t: 0 });
  c.addWire({ id: r.id, t: 1 }, { id: mm.id, t: 1 });
  const sim = new Simulation(c);
  sim.advance(0.01);
  near(sim.result.comp.get(mm.id).reading.value, 4700, 5);
});
