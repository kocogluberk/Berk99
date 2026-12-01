// Güvenlik modu: gerçek hayattaki tehlikelerin tespiti
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Circuit } from '../src/circuit.js';
import { Simulation } from '../src/sim/simulation.js';
import { analyzeSafety, hazardLevels } from '../src/safety.js';

const T = (c, k, n) => ({ id: k.id, t: typeof n === 'number' ? n : c.terminalsOf(k).findIndex((q) => q.name === n) });
const run = (c, sec = 0.2) => {
  const s = new Simulation(c);
  for (let i = 0; i < Math.round(sec * 60); i++) s.advance(1 / 60);
  return s;
};
const keys = (c, s) => analyzeSafety(c, s).map((h) => h.key.split(':')[0]);

test('güvenli devre: pil + 220 Ω + LED → tehlike yok', () => {
  const c = new Circuit();
  const b = c.addComponent('battery', { voltage: 5 }, { x: -6, z: 0 });
  const r = c.addComponent('resistor', { resistance: 220 }, { x: 0, z: 0 });
  const l = c.addComponent('led', {}, { x: 4, z: 0 });
  c.addWire(T(c, b, 0), T(c, r, 0));
  c.addWire(T(c, r, 1), T(c, l, 0));
  c.addWire(T(c, l, 1), T(c, b, 1));
  assert.deepEqual(analyzeSafety(c, run(c)), []);
});

test('dirençsiz LED: aşırı akım uyarısı ve çözüm formülü', () => {
  const c = new Circuit();
  const b = c.addComponent('battery', { voltage: 5 }, { x: -6, z: 0 });
  const l = c.addComponent('led', {}, { x: 4, z: 0 });
  c.addWire(T(c, b, 0), T(c, l, 0));
  c.addWire(T(c, l, 1), T(c, b, 1));
  const s = new Simulation(c);
  s.advance(1 / 60);
  const h = analyzeSafety(c, s).find((x) => x.key.startsWith('led'));
  assert.ok(h, JSON.stringify(analyzeSafety(c, s)));
  assert.equal(h.level, 'warn');
  assert.match(h.fix, /seri direnç/);
});

test('kısa devre ve Li-ion pil → tehlike (en üstte)', () => {
  const c = new Circuit();
  const b = c.addComponent('battery', { voltage: 3.7, model: 'liion', internalR: 0.08 }, { x: 0, z: 0 });
  c.addWire(T(c, b, 0), T(c, b, 1));
  const s = run(c, 0.05);
  const hs = analyzeSafety(c, s);
  assert.equal(hs[0].level, 'danger');
  assert.ok(hs.some((h) => h.key.startsWith('short')));
  assert.ok(hs.some((h) => h.key.startsWith('liion') && h.level === 'danger'));
  assert.equal(hazardLevels(hs).get(b.id), 'danger');
});

test('şebeke gerilimi ve ters elektrolitik', () => {
  const c = new Circuit();
  const ac = c.addComponent('acsource', { vrms: 230, freq: 50 }, { x: -8, z: 0 });
  const r = c.addComponent('resistor', { resistance: 100000, ratedPower: 5 }, { x: 0, z: 0 });
  c.addWire(T(c, ac, 0), T(c, r, 0));
  c.addWire(T(c, r, 1), T(c, ac, 1));
  const dc = c.addComponent('dcsupply', { voltage: 12 }, { x: -8, z: 8 });
  const e = c.addComponent('electrolytic', { capacitance: 100, ratedVoltage: 25 }, { x: 0, z: 8 });
  c.addWire(T(c, dc, '+'), T(c, e, 1)); // ters: + kaynağı kondansatörün − ucuna
  c.addWire(T(c, dc, '−'), T(c, e, 0));
  const k = keys(c, run(c, 0.3));
  assert.ok(k.includes('mains'), k.join());
  assert.ok(k.includes('cap-rev'), k.join());
});

test('bobin + transistör, diyot yok → geri EMK uyarısı; diyotla kaybolur', () => {
  const build = (withDiode) => {
    const c = new Circuit();
    const b = c.addComponent('battery', { voltage: 12 }, { x: -8, z: 0 });
    const m = c.addComponent('motor', { resistance: 20 }, { x: 0, z: -4 });
    const q = c.addComponent('npn', {}, { x: 0, z: 4 });
    const rb = c.addComponent('resistor', { resistance: 1000 }, { x: -4, z: 6 });
    const P = (k, n) => T(c, k, n);
    c.addWire(P(b, 0), P(m, 0));
    c.addWire(P(m, 1), P(q, 0));
    c.addWire(P(q, 2), P(b, 1));
    c.addWire(P(b, 0), P(rb, 0));
    c.addWire(P(rb, 1), P(q, 1));
    if (withDiode) {
      const d = c.addComponent('diode', {}, { x: 4, z: -4 });
      c.addWire(P(d, 1), P(m, 0)); // katot + tarafa
      c.addWire(P(d, 0), P(m, 1));
    }
    return c;
  };
  const c1 = build(false);
  assert.ok(keys(c1, run(c1)).includes('flyback'));
  const c2 = build(true);
  assert.ok(!keys(c2, run(c2)).includes('flyback'));
});

test('Arduino pininden aşırı akım → pin uyarısı', () => {
  const c = new Circuit();
  const u = c.addComponent('uno', { code: 'void setup(){ pinMode(13, OUTPUT); digitalWrite(13, HIGH); }\nvoid loop(){}' }, { x: 0, z: 0 });
  const l = c.addComponent('led', {}, { x: 6, z: -8 });
  c.addWire(T(c, u, '13'), T(c, l, 0));
  c.addWire(T(c, l, 1), T(c, u, 'GND'));
  const k = keys(c, run(c, 0.3));
  assert.ok(k.includes('pin') || k.includes('led'), k.join());
});

test('aşırı ısınan direnç: önce uyarı, yanınca bilgi', () => {
  const c = new Circuit();
  const b = c.addComponent('dcsupply', { voltage: 12 }, { x: -6, z: 0 });
  const r = c.addComponent('resistor', { resistance: 47, ratedPower: 0.25 }, { x: 0, z: 0 });
  c.addWire(T(c, b, '+'), T(c, r, 0));
  c.addWire(T(c, r, 1), T(c, b, '−'));
  const s = new Simulation(c);
  let sawHeat = false;
  for (let i = 0; i < 600 && !r.props.burned; i++) {
    s.advance(1 / 60);
    if (keys(c, s).includes('heat')) sawHeat = true;
  }
  assert.ok(sawHeat, 'ısınma uyarısı görülmeli');
  assert.ok(r.props.burned);
  s.advance(1 / 60);
  assert.ok(keys(c, s).includes('burned'));
});
