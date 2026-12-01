import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Circuit } from '../src/circuit.js';
import { Simulation } from '../src/sim/simulation.js';

const near = (a, b, tol, msg = '') => assert.ok(Math.abs(a - b) <= tol, `${msg} ${a} ≉ ${b} (±${tol})`);
function mk() {
  const c = new Circuit();
  let x = 0;
  const add = (type, props = {}) => c.addComponent(type, props, { x: (x += 5), z: 0 });
  const w = (a, ta, b, tb) => c.addWire({ id: a.id, t: ta }, { id: b.id, t: tb });
  const run = (sim, s) => {
    for (let k = 0; k < Math.round(s * 60); k++) sim.advance(1 / 60);
  };
  return { c, add, w, run };
}
const R = (sim, comp) => sim.result.comp.get(comp.id);

test('SPDT anahtar akımı A ya da B koluna yönlendirir', () => {
  const { c, add, w } = mk();
  const b = add('battery', { voltage: 5 });
  const s = add('spdt');
  const ra = add('resistor', { resistance: 100 });
  const rb = add('resistor', { resistance: 100 });
  w(b, 0, s, 1);
  w(s, 0, ra, 0);
  w(s, 2, rb, 0);
  w(ra, 1, b, 1);
  w(rb, 1, b, 1);
  const sim = new Simulation(c);
  sim.refresh();
  near(R(sim, ra).I, 0.05, 1e-3);
  near(R(sim, rb).I, 0, 1e-6);
  s.props.toB = true;
  sim.changed();
  sim.refresh();
  near(R(sim, rb).I, 0.05, 1e-3);
  near(R(sim, ra).I, 0, 1e-6);
});

test('DIP anahtar, reed ve eğim anahtarı', () => {
  const { c, add, w } = mk();
  const b = add('battery', { voltage: 5 });
  const d = add('dipswitch');
  const r = add('resistor', { resistance: 500 });
  w(b, 0, d, 1); // 2
  w(d, 6, r, 0); // 2'
  w(r, 1, b, 1);
  const sim = new Simulation(c);
  sim.refresh();
  near(R(sim, r).I, 0, 1e-6);
  d.props.s2 = true;
  sim.changed();
  sim.refresh();
  near(R(sim, r).I, 0.01, 1e-4);
  assert.equal(R(sim, d).value, 0b0100);

  const m = mk();
  const b2 = m.add('battery', { voltage: 5 });
  const reed = m.add('reed');
  const tilt = m.add('tilt');
  const r2 = m.add('resistor', { resistance: 500 });
  m.w(b2, 0, reed, 0);
  m.w(reed, 1, tilt, 0);
  m.w(tilt, 1, r2, 0);
  m.w(r2, 1, b2, 1);
  const s2 = new Simulation(m.c);
  s2.refresh();
  near(R(s2, r2).I, 0, 1e-6, 'mıknatıs yok');
  reed.props.magnet = true;
  s2.changed();
  s2.refresh();
  near(R(s2, r2).I, 0.01, 1e-4, 'mıknatıs var');
  tilt.props.tilted = true;
  s2.changed();
  s2.refresh();
  near(R(s2, r2).I, 0, 1e-6, 'eğik');
});

test('Hoparlör 8 Ω; aşırı güçte yanar', () => {
  const { c, add, w, run } = mk();
  const b = add('battery', { voltage: 1.5 });
  const sp = add('speaker');
  w(b, 0, sp, 0);
  w(sp, 1, b, 1);
  const sim = new Simulation(c);
  sim.refresh();
  near(R(sim, sp).I, 1.5 / 8, 1e-3);
  assert.ok(R(sim, sp).sounding);
  b.props.voltage = 9;
  sim.changed();
  run(sim, 0.2);
  assert.ok(sp.props.burned);
});

test('LED bar: her LED ayrı sürülür', () => {
  const { c, add, w } = mk();
  const b = add('battery', { voltage: 5 });
  const bar = add('bargraph');
  const r1 = add('resistor', { resistance: 220 });
  const r2 = add('resistor', { resistance: 220 });
  w(b, 0, r1, 0);
  w(r1, 1, bar, 0); // A1
  w(bar, 19, b, 1); // K1
  w(b, 0, r2, 0);
  w(r2, 1, bar, 4); // A5
  w(bar, 15, b, 1); // K5
  const sim = new Simulation(c);
  sim.refresh();
  const rep = R(sim, bar);
  assert.equal(rep.lit, 2);
  assert.ok(rep.seg[0] > 0.5 && rep.seg[4] > 0.5 && rep.seg[1] === 0);
});

test('IR LED ileri gerilimi ~1,25 V', () => {
  const { c, add, w } = mk();
  const b = add('battery', { voltage: 5 });
  const r = add('resistor', { resistance: 220 });
  const ir = add('irled');
  w(b, 0, r, 0);
  w(r, 1, ir, 0);
  w(ir, 1, b, 1);
  const sim = new Simulation(c);
  sim.refresh();
  near(R(sim, ir).V, 1.25, 0.1);
  near(R(sim, ir).I, (5 - 1.25) / 220, 1.5e-3);
});

test('Fototransistör ışıkla akım geçirir', () => {
  const { c, add, w } = mk();
  const b = add('battery', { voltage: 5 });
  const r = add('resistor', { resistance: 1000 });
  const q = add('phototr', { lux: 1000 });
  w(b, 0, r, 0);
  w(r, 1, q, 0);
  w(q, 1, b, 1);
  const sim = new Simulation(c);
  sim.refresh();
  near(R(sim, q).I, 1.5e-3, 1e-4);
  q.props.lux = 0;
  sim.changed();
  sim.refresh();
  near(R(sim, q).I, 0, 1e-6);
});

test('LM35 10 mV/°C verir', () => {
  const { c, add, w, run } = mk();
  const b = add('battery', { voltage: 5 });
  const s = add('lm35', { temperature: 37 });
  w(b, 0, s, 0);
  w(s, 2, b, 1);
  const vm = add('voltmeter');
  w(vm, 0, s, 1);
  w(vm, 1, b, 1);
  const sim = new Simulation(c);
  run(sim, 0.1);
  near(R(sim, s).V, 0.37, 0.005);
});

test('P-MOSFET high-side anahtar', () => {
  const { c, add, w } = mk();
  const b = add('battery', { voltage: 12 });
  const q = add('pmos');
  const load = add('resistor', { resistance: 100, ratedPower: 5 });
  const sw = add('spdt'); // gate: A → +12 (kapalı), B → GND (açık)
  w(b, 0, q, 2);
  w(q, 1, load, 0);
  w(load, 1, b, 1);
  w(sw, 1, q, 0);
  w(sw, 0, b, 0);
  w(sw, 2, b, 1);
  const sim = new Simulation(c);
  sim.refresh();
  near(R(sim, load).I, 0, 1e-4, 'kapalı');
  sw.props.toB = true;
  sim.changed();
  sim.refresh();
  assert.ok(R(sim, load).I > 0.11, `açık ${R(sim, load).I}`);
});

test('TIP120 küçük baz akımıyla büyük yük sürer', () => {
  const { c, add, w } = mk();
  const b = add('battery', { voltage: 12 });
  const rb = add('resistor', { resistance: 10000 });
  const q = add('tip120');
  const load = add('resistor', { resistance: 24, ratedPower: 10 });
  w(b, 0, rb, 0);
  w(rb, 1, q, 0);
  w(b, 0, load, 0);
  w(load, 1, q, 1);
  w(q, 2, b, 1);
  const sim = new Simulation(c);
  sim.refresh();
  const r = R(sim, q);
  assert.equal(r.region, 'doyum');
  assert.ok(r.Ib < 0.0015, `Ib ${r.Ib}`);
  near(R(sim, load).I, (12 - 0.85) / 24, 0.03);
});

test('LM317: Vout = 1,25 (1 + R2/R1)', () => {
  const { c, add, w } = mk();
  const b = add('battery', { voltage: 12 });
  const u = add('lm317');
  const r1 = add('resistor', { resistance: 240 });
  const r2 = add('resistor', { resistance: 720 });
  const load = add('resistor', { resistance: 500 });
  w(b, 0, u, 2);
  w(u, 1, r1, 0);
  w(r1, 1, u, 0);
  w(u, 0, r2, 0);
  w(r2, 1, b, 1);
  w(u, 1, load, 0);
  w(load, 1, b, 1);
  const sim = new Simulation(c);
  sim.refresh();
  near(R(sim, load).V, 1.25 * (1 + 720 / 240), 0.08);
});

test('Süperkapasitör R·C ile dolar', () => {
  const { c, add, w, run } = mk();
  const b = add('battery', { voltage: 5 });
  const r = add('resistor', { resistance: 1, ratedPower: 50 });
  const cap = add('supercap', { capacitance: 1e6 });
  w(b, 0, r, 0);
  w(r, 1, cap, 0);
  w(cap, 1, b, 1);
  const sim = new Simulation(c);
  run(sim, 1);
  near(R(sim, cap).V, 5 * (1 - Math.exp(-1)), 0.2);
});

test('CD4017 saat darbelerini sayar', () => {
  const { c, add, w, run } = mk();
  const b = add('battery', { voltage: 5 });
  const u = add('cd4017');
  const btn = add('button');
  const rpd = add('resistor', { resistance: 10000 });
  w(b, 0, u, 15);
  w(b, 1, u, 7);
  w(u, 14, b, 1); // RST
  w(u, 12, b, 1); // INH
  w(b, 0, btn, 0);
  w(btn, 1, u, 13);
  w(u, 13, rpd, 0);
  w(rpd, 1, b, 1);
  const sim = new Simulation(c);
  run(sim, 0.1);
  for (let i = 0; i < 3; i++) {
    btn.props.pressed = true;
    sim.changed();
    run(sim, 0.05);
    btn.props.pressed = false;
    sim.changed();
    run(sim, 0.05);
  }
  assert.equal(R(sim, u).count, 3);
});

test('74HC74: D girişini saat kenarında tutar; Q̅→D ile bölücü', () => {
  const { c, add, w, run } = mk();
  const b = add('battery', { voltage: 5 });
  const u = add('hc74');
  const btn = add('button');
  const rpd = add('resistor', { resistance: 10000 });
  w(b, 0, u, 13);
  w(b, 1, u, 6);
  w(b, 0, u, 0); // CLR̅
  w(b, 0, u, 3); // PRE̅
  w(u, 5, u, 1); // Q̅ → D
  w(b, 0, btn, 0);
  w(btn, 1, u, 2);
  w(u, 2, rpd, 0);
  w(rpd, 1, b, 1);
  const sim = new Simulation(c);
  run(sim, 0.1);
  const seq = [];
  for (let i = 0; i < 4; i++) {
    btn.props.pressed = true;
    sim.changed();
    run(sim, 0.05);
    btn.props.pressed = false;
    sim.changed();
    run(sim, 0.05);
    seq.push(R(sim, u).q[0]);
  }
  assert.deepEqual(seq, [1, 0, 1, 0]);
});

test('L293D motoru iki yönde döndürür', () => {
  const { c, add, w } = mk();
  const v5 = add('battery', { voltage: 5 });
  const v9 = add('battery', { voltage: 9 });
  const u = add('l293d');
  const m = add('motor', { resistance: 20, ratedPower: 10 });
  const s = add('spdt');
  w(v5, 1, v9, 1);
  w(v5, 0, u, 15);
  w(v9, 0, u, 7);
  w(v5, 1, u, 3);
  w(v5, 0, u, 0); // EN
  // 1A = SPDT COM: A→5V, B→GND; 2A = GND
  w(s, 1, u, 1);
  w(s, 0, v5, 0);
  w(s, 2, v5, 1);
  w(u, 6, v5, 1);
  w(u, 2, m, 0);
  w(u, 5, m, 1);
  const sim = new Simulation(c);
  sim.refresh();
  sim.refresh();
  const I1 = R(sim, m).I;
  assert.ok(I1 > 0.25, `ileri ${I1}`);
  w(u, 6, v5, 0);
  c.wires = c.wires.filter((x) => !(x.a.id === u.id && x.a.t === 6 && x.b.id === v5.id && x.b.t === 1));
  s.props.toB = true;
  sim.changed();
  sim.refresh();
  sim.refresh();
  assert.ok(R(sim, m).I < -0.25, `geri ${R(sim, m).I}`);
});

test('Parça varyantları: transistör, MOSFET, diyot modelleri', async () => {
  const { getPart } = await import('../src/parts/index.js');
  // 2N2222 ile BC547'den farklı kazanç
  const gain = (model) => {
    const { c, add, w } = mk();
    const b = add('battery', { voltage: 9 });
    const rb = add('resistor', { resistance: 470000 });
    const q = add('npn', { model });
    const rc = add('resistor', { resistance: 100 });
    w(b, 0, rb, 0);
    w(rb, 1, q, 1);
    w(b, 0, rc, 0);
    w(rc, 1, q, 0);
    w(q, 2, b, 1);
    const sim = new Simulation(c);
    sim.refresh();
    return R(sim, q).I / R(sim, q).Ib;
  };
  near(gain('BC547'), 250, 15, 'BC547 β');
  near(gain('2N2222'), 150, 10, '2N2222 β');
  // 2N7000: küçük sinyal MOSFET, IRLZ44N'den çok daha az akım
  const nm = getPart('nmos');
  const props = { model: '2N7000' };
  nm.schema[0].apply({ props }, '2N7000');
  assert.equal(props.vth, 2.1);
  // diyot modelleri parametre değiştirir
  const vd = (model) => {
    const { c, add, w } = mk();
    const b = add('battery', { voltage: 5 });
    const r = add('resistor', { resistance: 470 });
    const d = add('diode', { model });
    w(b, 0, r, 0);
    w(r, 1, d, 0);
    w(d, 1, b, 1);
    const sim = new Simulation(c);
    sim.refresh();
    return R(sim, d).V ?? (R(sim, r).V ? 5 - R(sim, r).V : 0);
  };
  assert.ok(vd('1N4148') !== vd('1N5408'));
});
