import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Circuit } from '../src/circuit.js';
import { Simulation } from '../src/sim/simulation.js';

const near = (a, b, tol) => assert.ok(Math.abs(a - b) <= tol, `${a} ≉ ${b} (±${tol})`);
const pin = (c, comp, name) => c.terminalsOf(comp).findIndex((p) => p.name === name);

function supply(V = 5) {
  const c = new Circuit();
  const bat = c.addComponent('battery', { voltage: V }, { x: -20, z: 0 });
  const P = { id: bat.id, t: 0 };
  const G = { id: bat.id, t: 1 };
  return { c, P, G };
}

test('555 astable frekansı ≈ 1,44 / ((R1 + 2R2)·C)', () => {
  const { c, P, G } = supply(9);
  const u = c.addComponent('ne555', {}, { x: 0, z: 0 });
  const T = (n) => ({ id: u.id, t: pin(c, u, n) });
  const r1 = c.addComponent('resistor', { resistance: 1000 }, { x: 5, z: 0 });
  const r2 = c.addComponent('resistor', { resistance: 10000 }, { x: 10, z: 0 });
  const cap = c.addComponent('electrolytic', { capacitance: 10 }, { x: 15, z: 0 });
  c.addWire(P, T('VCC'));
  c.addWire(P, T('RESET'));
  c.addWire(G, T('GND'));
  c.addWire(P, { id: r1.id, t: 0 });
  c.addWire({ id: r1.id, t: 1 }, T('DIS'));
  c.addWire(T('DIS'), { id: r2.id, t: 0 });
  c.addWire({ id: r2.id, t: 1 }, T('THR'));
  c.addWire(T('THR'), T('TRIG'));
  c.addWire(T('THR'), { id: cap.id, t: 0 });
  c.addWire({ id: cap.id, t: 1 }, G);
  const sim = new Simulation(c);
  const edges = [];
  let prev = 0;
  for (let k = 0; k < 2000; k++) {
    sim.advance(1e-3);
    const q = sim.states.get(u.id).q;
    if (q && !prev) edges.push(sim.time);
    prev = q;
  }
  const periods = edges.slice(2).map((t, i) => t - edges[i + 1]);
  const f = 1 / (periods.reduce((a, b) => a + b, 0) / periods.length);
  near(f, 1.44 / (21000 * 10e-6), 0.4);
});

test('LM358 evirmeyen yükselteç kazancı 1 + Rf/Rg', () => {
  const { c, P, G } = supply(12);
  const op = c.addComponent('lm358', {}, { x: 0, z: 0 });
  const T = (n) => ({ id: op.id, t: pin(c, op, n) });
  const vin = c.addComponent('battery', { voltage: 1 }, { x: -10, z: 5 });
  const rf = c.addComponent('resistor', { resistance: 20000 }, { x: 5, z: 0 });
  const rg = c.addComponent('resistor', { resistance: 10000 }, { x: 10, z: 0 });
  c.addWire(P, T('VCC'));
  c.addWire(G, T('GND'));
  c.addWire({ id: vin.id, t: 0 }, T('IN1+'));
  c.addWire({ id: vin.id, t: 1 }, G);
  c.addWire(T('OUT1'), { id: rf.id, t: 0 });
  c.addWire({ id: rf.id, t: 1 }, T('IN1−'));
  c.addWire(T('IN1−'), { id: rg.id, t: 0 });
  c.addWire({ id: rg.id, t: 1 }, G);
  const r = c.solve();
  near(r.comp.get(op.id).V, 3, 0.02);
});

test('LM358 karşılaştırıcı olarak doyuma gider', () => {
  const { c, P, G } = supply(9);
  const op = c.addComponent('lm358', {}, { x: 0, z: 0 });
  const T = (n) => ({ id: op.id, t: pin(c, op, n) });
  const ref = c.addComponent('battery', { voltage: 2 }, { x: -10, z: 5 });
  const sig = c.addComponent('battery', { voltage: 3 }, { x: -10, z: 9 });
  c.addWire(P, T('VCC'));
  c.addWire(G, T('GND'));
  c.addWire({ id: sig.id, t: 0 }, T('IN1+'));
  c.addWire({ id: ref.id, t: 0 }, T('IN1−'));
  c.addWire({ id: sig.id, t: 1 }, G);
  c.addWire({ id: ref.id, t: 1 }, G);
  const r = c.solve();
  near(r.comp.get(op.id).V, 7.5, 0.1);
});

test('mantık kapıları doğruluk tabloları', () => {
  const cases = { hc00: (a, b) => !(a && b), hc08: (a, b) => a && b, hc32: (a, b) => a || b, hc86: (a, b) => a !== b };
  for (const [type, fn] of Object.entries(cases)) {
    for (const [a, b] of [
      [0, 0],
      [0, 1],
      [1, 0],
      [1, 1],
    ]) {
      const { c, P, G } = supply(5);
      const u = c.addComponent(type, {}, { x: 0, z: 0 });
      const T = (n) => ({ id: u.id, t: pin(c, u, n) });
      c.addWire(P, T('VCC'));
      c.addWire(G, T('GND'));
      c.addWire(a ? P : G, T('1A'));
      c.addWire(b ? P : G, T('1B'));
      const led = c.addComponent('resistor', { resistance: 1000 }, { x: 5, z: 5 });
      c.addWire(T('1Y'), { id: led.id, t: 0 });
      c.addWire({ id: led.id, t: 1 }, G);
      const r = c.solve();
      const v = r.comp.get(led.id).V;
      assert.equal(v > 2.5 ? 1 : 0, fn(a, b) ? 1 : 0, `${type} ${a}${b} → ${v}`);
    }
  }
});

test('74HC04 NOT kapısı', () => {
  const { c, P, G } = supply(5);
  const u = c.addComponent('hc04', {}, { x: 0, z: 0 });
  const T = (n) => ({ id: u.id, t: pin(c, u, n) });
  c.addWire(P, T('VCC'));
  c.addWire(G, T('GND'));
  c.addWire(G, T('1A'));
  const r1 = c.addComponent('resistor', { resistance: 1000 }, { x: 5, z: 5 });
  c.addWire(T('1Y'), { id: r1.id, t: 0 });
  c.addWire({ id: r1.id, t: 1 }, G);
  near(c.solve().comp.get(r1.id).V, 4.85, 0.2);
});

test('7805 regülatör 9 V girişte 5 V verir, yetersiz girişte düşer', () => {
  for (const [vin, exp] of [
    [9, 5],
    [12, 5],
    [6, 4],
  ]) {
    const { c, P, G } = supply(vin);
    const u = c.addComponent('lm7805', {}, { x: 0, z: 0 });
    const load = c.addComponent('resistor', { resistance: 100, ratedPower: 5 }, { x: 5, z: 0 });
    c.addWire(P, { id: u.id, t: 0 });
    c.addWire(G, { id: u.id, t: 1 });
    c.addWire({ id: u.id, t: 2 }, { id: load.id, t: 0 });
    c.addWire({ id: load.id, t: 1 }, G);
    const r = c.solve();
    near(r.comp.get(load.id).V, exp, 0.1);
  }
});

test('optokuplör giriş LED’i yanınca çıkış iletir', () => {
  const { c, P, G } = supply(5);
  const u = c.addComponent('pc817', {}, { x: 0, z: 0 });
  const T = (n) => ({ id: u.id, t: pin(c, u, n) });
  const rin = c.addComponent('resistor', { resistance: 330 }, { x: 5, z: 0 });
  const rout = c.addComponent('resistor', { resistance: 1000 }, { x: 10, z: 0 });
  c.addWire(P, { id: rin.id, t: 0 });
  c.addWire({ id: rin.id, t: 1 }, T('Anot'));
  c.addWire(T('Katot'), G);
  c.addWire(P, { id: rout.id, t: 0 });
  c.addWire({ id: rout.id, t: 1 }, T('Kollektör'));
  c.addWire(T('Emiter'), G);
  const r = c.solve();
  assert.ok(r.comp.get(rout.id).I > 0.004, `Ic=${r.comp.get(rout.id).I}`);
});

test('74HC595 + Arduino shiftOut ile 8 çıkış', () => {
  const c = new Circuit();
  const code = `
const int DATA = 2, CLK = 3, LATCH = 4;
void setup() { pinMode(DATA, OUTPUT); pinMode(CLK, OUTPUT); pinMode(LATCH, OUTPUT);
  digitalWrite(LATCH, LOW); shiftOut(DATA, CLK, MSBFIRST, 0b10100101); digitalWrite(LATCH, HIGH); }
void loop() { delay(100); }`;
  const uno = c.addComponent('uno', { code }, { x: 0, z: 10 });
  const u = c.addComponent('hc595', {}, { x: 0, z: 0 });
  const U = (n) => ({ id: uno.id, t: pin(c, uno, n) });
  const T = (n) => ({ id: u.id, t: pin(c, u, n) });
  c.addWire(U('5V'), T('VCC'));
  c.addWire(U('GND'), T('GND'));
  c.addWire(U('5V'), T('SRCLR'));
  c.addWire(U('GND'), T('OE'));
  c.addWire(U('2'), T('SER'));
  c.addWire(U('3'), T('SRCLK'));
  c.addWire(U('4'), T('RCLK'));
  const loads = ['QA', 'QB', 'QC', 'QD', 'QE', 'QF', 'QG', 'QH'].map((q, i) => {
    const r = c.addComponent('resistor', { resistance: 1000 }, { x: -10 + i * 3, z: -8 });
    c.addWire(T(q), { id: r.id, t: 0 });
    c.addWire({ id: r.id, t: 1 }, U('GND'));
    return r;
  });
  const sim = new Simulation(c);
  for (let k = 0; k < 10; k++) sim.advance(1 / 60);
  const bits = loads.map((r) => (sim.result.comp.get(r.id).V > 2.5 ? 1 : 0)).reverse().join('');
  assert.equal(bits, '10100101');
});

test('74HC14 Schmitt histerezisi: tek kapılı RC osilatör ≈ 1/(2·RC·ln(7/3)) frekansında salınır', () => {
  const { c, P, G } = supply(5);
  const u = c.addComponent('hc14', {}, { x: 0, z: 0 });
  const T = (n) => ({ id: u.id, t: pin(c, u, n) });
  const r = c.addComponent('resistor', { resistance: 10000 }, { x: 5, z: 0 });
  const cap = c.addComponent('electrolytic', { capacitance: 10 }, { x: 10, z: 0 });
  c.addWire(P, T('VCC'));
  c.addWire(G, T('GND'));
  for (const n of ['2A', '3A', '4A', '5A', '6A']) c.addWire(G, T(n));
  c.addWire(T('1Y'), { id: r.id, t: 0 });
  c.addWire({ id: r.id, t: 1 }, T('1A'));
  c.addWire(T('1A'), { id: cap.id, t: 0 });
  c.addWire({ id: cap.id, t: 1 }, G);
  const sim = new Simulation(c);
  const edges = [];
  let prev = 0;
  for (let k = 0; k < 3000; k++) {
    sim.advance(1e-3);
    const q = sim.states.get(u.id).out[0];
    if (q && !prev) edges.push(sim.time);
    prev = q;
  }
  assert.ok(edges.length >= 6, `salınım yok (${edges.length} kenar)`);
  const periods = edges.slice(2).map((t, i) => t - edges[i + 1]);
  const f = 1 / (periods.reduce((a, b) => a + b, 0) / periods.length);
  near(f, 1 / (2 * 10000 * 10e-6 * Math.log(7 / 3)), 0.8);
});
