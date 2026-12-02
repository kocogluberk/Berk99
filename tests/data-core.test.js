// Veri analizi çekirdeği: eğri uydurma, istatistik, CSV, eksen bölmeleri ve gerçek devrede değer taraması.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { linearFit, expFit, quadFit, stats, toCSV, niceTicks, siFmt, sweepValues, quantities, sweepProps, runSweep, readQuantity } from '../src/ui/data-core.js';
import { PRESETS } from '../src/presets.js';
import { Simulation } from '../src/sim/simulation.js';
import { getPart } from '../src/parts/index.js';
import { gpioTerminals } from '../src/mcu/boards.js';

const near = (a, b, tol) => assert.ok(Math.abs(a - b) <= tol, `${a} ≉ ${b}`);

test('doğrusal, üstel ve ikinci derece uydurma', () => {
  const xs = [0, 1, 2, 3, 4];
  const l = linearFit(xs, xs.map((x) => 2 * x + 1));
  near(l.a, 2, 1e-12);
  near(l.b, 1, 1e-12);
  near(l.r2, 1, 1e-12);
  const e = expFit(xs, xs.map((x) => 5 * Math.exp(-0.5 * x)));
  near(e.A, 5, 1e-9);
  near(e.k, -0.5, 1e-12);
  const q = quadFit(xs, xs.map((x) => 3 * x * x - 2 * x + 7));
  near(q.a, 3, 1e-9);
  near(q.b, -2, 1e-9);
  near(q.c, 7, 1e-9);
  assert.equal(linearFit([1], [2]), null);
  assert.ok(linearFit([0, 1, 2, 3], [0, 1, 0, 1]).r2 < 0.5, 'gürültülü veride R² düşük');
});

test('istatistik, CSV, eksen ve biçim', () => {
  const s = stats([1, 2, 3, 4, null, NaN]);
  assert.equal(s.n, 4);
  assert.equal(s.mean, 2.5);
  assert.equal(s.min, 1);
  assert.equal(toCSV(['x', 'y'], [[0.5, 1e-3], [1, null]]), 'x;y\n0,5;0,001\n1;');
  assert.equal(toCSV(['a'], [[1.5]], '.'), 'a\n1.5');
  assert.deepEqual(niceTicks(0, 10, 5), [0, 2, 4, 6, 8, 10]);
  assert.equal(siFmt(0.0042), '4,2 m');
  assert.equal(siFmt(4700), '4,7 k');
  assert.deepEqual(sweepValues(0, 9, 4), [0, 3, 6, 9]);
  near(sweepValues(1, 100, 3, true)[1], 10, 1e-9);
});

test('gerçek devrede tarama: pil gerilimi → direnç akımı doğrusal, eğim = 1/R', () => {
  const c = PRESETS.find((p) => p.name === 'Seri dirençler') ? null : null;
  void c;
  const circuit = PRESETS.find((p) => p.name === 'LED + direnç').build();
  const sim = new Simulation(circuit);
  for (let k = 0; k < 10; k++) sim.advance(1 / 60);
  const qs = quantities(circuit, sim.states, getPart, gpioTerminals);
  const r = circuit.components.find((k) => k.type === 'resistor');
  const qV = qs.find((q) => q.id === `V:${r.id}`);
  const qI = qs.find((q) => q.id === `I:${r.id}`);
  assert.ok(qV && qI, 'direncin gerilim ve akım büyüklükleri');
  const props = sweepProps(circuit, getPart);
  const bat = props.find((p) => p.key === 'voltage');
  assert.ok(bat, 'pil gerilimi taranabilir');
  const before = circuit.getComponent(bat.compId).props.voltage;
  const rows = runSweep({ circuit, sim }, { compId: bat.compId, key: 'voltage', values: sweepValues(3, 9, 7), settle: 0.1 }, [qV, qI]);
  assert.equal(rows.length, 7);
  assert.equal(circuit.getComponent(bat.compId).props.voltage, before, 'tarama sonrası eski değer');
  // direnç Ohm yasasına uyar: V = I·R → V'ye karşı I doğrusu, eğim 1/R
  const fit = linearFit(rows.map((r) => r[1]), rows.map((r) => r[2]));
  near(1 / fit.a, r.props.resistance, r.props.resistance * 0.01);
  assert.ok(fit.r2 > 0.999);
  assert.ok(readQuantity(qI, sim) > 0);
});

test('zamanla kayıt + üstel uydurma: RC şarjında τ = R·C', async () => {
  const { Circuit } = await import('../src/circuit.js');
  const c = new Circuit();
  const b = c.addComponent('battery', { voltage: 9, internalR: 0 }, { x: 0, z: 0 });
  const r = c.addComponent('resistor', { resistance: 10000 }, { x: 4, z: 0 });
  const k = c.addComponent('electrolytic', { capacitance: 100, ratedVoltage: 16 }, { x: 8, z: 0 });
  c.addWire({ id: b.id, t: 0 }, { id: r.id, t: 0 });
  c.addWire({ id: r.id, t: 1 }, { id: k.id, t: 0 });
  c.addWire({ id: k.id, t: 1 }, { id: b.id, t: 1 });
  const sim = new Simulation(c);
  const q = quantities(c, sim.states, getPart, gpioTerminals).find((x) => x.id === `V:${r.id}`);
  const ts = [];
  const vs = [];
  for (let i = 0; i <= 30; i++) {
    sim.advance(i ? 0.1 : 0);
    ts.push(i * 0.1);
    vs.push(readQuantity(q, sim));
  }
  const f = expFit(ts.slice(1), vs.slice(1));
  near(-1 / f.k, 1, 0.08); // 10 kΩ × 100 µF = 1 s
  assert.ok(f.r2 > 0.99, `r2 ${f.r2}`);
});
