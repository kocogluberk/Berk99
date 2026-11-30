import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Circuit } from '../src/circuit.js';
import { Simulation } from '../src/sim/simulation.js';

const near = (a, b, tol) => assert.ok(Math.abs(a - b) <= tol, `${a} ≉ ${b} (±${tol})`);

/** Basit yardımcı: pil + parçaları seri bağlar (kablolarla). */
function seriesLoop(V, parts, internalR = 0) {
  const c = new Circuit();
  const bat = c.addComponent('battery', { voltage: V, internalR }, { x: 0, z: 0 });
  let prev = { id: bat.id, t: 0 };
  const comps = parts.map(([type, props], i) => {
    const p = c.addComponent(type, props, { x: 4 + i * 4, z: -4 });
    c.addWire(prev, { id: p.id, t: 0 });
    prev = { id: p.id, t: p.type === 'npn' ? 2 : 1 };
    return p;
  });
  c.addWire(prev, { id: bat.id, t: 1 });
  return { c, bat, comps };
}

test('diyot iletimde ~0,7 V düşürür', () => {
  const { c, comps } = seriesLoop(5, [
    ['resistor', { resistance: 1000, ratedPower: 1 }],
    ['diode', {}],
  ]);
  const r = c.solve();
  const vd = r.comp.get(comps[1].id).V;
  assert.ok(vd > 0.55 && vd < 0.8, `Vd=${vd}`);
  near(r.comp.get(comps[0].id).I, (5 - vd) / 1000, 1e-5);
});

test('ters bağlı diyot akım geçirmez', () => {
  const c = new Circuit();
  const bat = c.addComponent('battery', { voltage: 5 }, { x: 0, z: 0 });
  const r1 = c.addComponent('resistor', { resistance: 1000 }, { x: 4, z: 0 });
  const d = c.addComponent('diode', {}, { x: 8, z: 0 });
  c.addWire({ id: bat.id, t: 0 }, { id: r1.id, t: 0 });
  c.addWire({ id: r1.id, t: 1 }, { id: d.id, t: 1 }); // katoda
  c.addWire({ id: d.id, t: 0 }, { id: bat.id, t: 1 });
  const r = c.solve();
  assert.ok(Math.abs(r.comp.get(d.id).I) < 1e-6);
});

test('kırmızı LED + 220 Ω @ 5 V ≈ 14 mA', () => {
  const { c, comps } = seriesLoop(5, [
    ['resistor', { resistance: 220 }],
    ['led', { color: 'red' }],
  ]);
  const r = c.solve();
  const I = r.comp.get(comps[1].id).I;
  near(I, 0.014, 0.002);
  assert.equal(comps[1].props.burned, false);
});

test('dirençsiz LED yanar', () => {
  const { c, comps } = seriesLoop(9, [['led', { color: 'green' }]]);
  const r = c.solve();
  assert.equal(comps[0].props.burned, true);
  assert.ok(r.events.some((e) => e.includes('YANDI')));
});

test('RC devresi t = RC anında %63’e ulaşır', () => {
  const R = 1000;
  const C = 100; // µF → τ = 0,1 s
  const { c, comps } = seriesLoop(10, [
    ['resistor', { resistance: R, ratedPower: 5 }],
    ['capacitor', { capacitance: C }],
  ]);
  const sim = new Simulation(c);
  sim.h = 0.2e-3;
  for (let k = 0; k < 500; k++) sim.advance(0.2e-3);
  const vc = sim.result.comp.get(comps[1].id).V;
  near(vc / 10, 1 - Math.exp(-1), 0.02);
});

test('bobin akımı L/R zaman sabitiyle yükselir', () => {
  const { c, comps } = seriesLoop(10, [
    ['resistor', { resistance: 99, ratedPower: 10 }],
    ['inductor', { inductance: 100, resistance: 1 }],
  ]);
  const sim = new Simulation(c);
  sim.h = 0.05e-3;
  for (let k = 0; k < 20; k++) sim.advance(0.05e-3); // τ = 1 ms
  const I = sim.result.comp.get(comps[1].id).I;
  near(I / 0.1, 1 - Math.exp(-1), 0.03);
});

test('zener gerilimi sabitler', () => {
  const c = new Circuit();
  const bat = c.addComponent('battery', { voltage: 12 }, { x: 0, z: 0 });
  const r1 = c.addComponent('resistor', { resistance: 470, ratedPower: 2 }, { x: 4, z: 0 });
  const z = c.addComponent('zener', { vz: 5.1 }, { x: 8, z: 0 });
  c.addWire({ id: bat.id, t: 0 }, { id: r1.id, t: 0 });
  c.addWire({ id: r1.id, t: 1 }, { id: z.id, t: 1 }); // katot +'ya: ters kutup
  c.addWire({ id: z.id, t: 0 }, { id: bat.id, t: 1 });
  const r = c.solve();
  near(-r.comp.get(z.id).V, 5.1, 0.25);
});

test('NPN transistör anahtar olarak doyuma gider', () => {
  const c = new Circuit();
  const bat = c.addComponent('battery', { voltage: 9 }, { x: 0, z: 0 });
  const rc = c.addComponent('resistor', { resistance: 1000, ratedPower: 1 }, { x: 4, z: 0 });
  const rb = c.addComponent('resistor', { resistance: 10000 }, { x: 4, z: 4 });
  const q = c.addComponent('npn', {}, { x: 8, z: 0 });
  c.addWire({ id: bat.id, t: 0 }, { id: rc.id, t: 0 });
  c.addWire({ id: rc.id, t: 1 }, { id: q.id, t: 0 }); // C
  c.addWire({ id: bat.id, t: 0 }, { id: rb.id, t: 0 });
  c.addWire({ id: rb.id, t: 1 }, { id: q.id, t: 1 }); // B
  c.addWire({ id: q.id, t: 2 }, { id: bat.id, t: 1 }); // E
  const r = c.solve();
  const rq = r.comp.get(q.id);
  assert.equal(rq.region, 'doyum');
  assert.ok(rq.V < 0.3, `Vce=${rq.V}`);
  near(rq.I, 0.0088, 0.0005);
});

test('NPN baz akımı yokken kesimde', () => {
  const c = new Circuit();
  const bat = c.addComponent('battery', { voltage: 9 }, { x: 0, z: 0 });
  const rc = c.addComponent('resistor', { resistance: 1000 }, { x: 4, z: 0 });
  const q = c.addComponent('npn', {}, { x: 8, z: 0 });
  c.addWire({ id: bat.id, t: 0 }, { id: rc.id, t: 0 });
  c.addWire({ id: rc.id, t: 1 }, { id: q.id, t: 0 });
  c.addWire({ id: q.id, t: 2 }, { id: bat.id, t: 1 });
  const r = c.solve();
  assert.ok(Math.abs(r.comp.get(q.id).I) < 1e-6);
});

test('N-MOSFET gate gerilimiyle anahtarlanır', () => {
  const build = (vg) => {
    const c = new Circuit();
    const bat = c.addComponent('battery', { voltage: 12 }, { x: 0, z: 0 });
    const gate = c.addComponent('battery', { voltage: vg }, { x: 0, z: 6 });
    const load = c.addComponent('resistor', { resistance: 100, ratedPower: 5 }, { x: 4, z: 0 });
    const m = c.addComponent('nmos', {}, { x: 8, z: 0 });
    c.addWire({ id: bat.id, t: 0 }, { id: load.id, t: 0 });
    c.addWire({ id: load.id, t: 1 }, { id: m.id, t: 1 });
    c.addWire({ id: m.id, t: 2 }, { id: bat.id, t: 1 });
    c.addWire({ id: gate.id, t: 0 }, { id: m.id, t: 0 });
    c.addWire({ id: gate.id, t: 1 }, { id: bat.id, t: 1 });
    return { r: c.solve(), m };
  };
  const off = build(0);
  const on = build(5);
  assert.ok(Math.abs(off.r.comp.get(off.m.id).I) < 1e-6);
  near(on.r.comp.get(on.m.id).I, 0.12, 0.005);
});

test('potansiyometre gerilim bölücü', () => {
  const c = new Circuit();
  const bat = c.addComponent('battery', { voltage: 10 }, { x: 0, z: 0 });
  const pot = c.addComponent('potentiometer', { resistance: 10000, position: 30 }, { x: 4, z: 0 });
  c.addWire({ id: bat.id, t: 0 }, { id: pot.id, t: 0 });
  c.addWire({ id: pot.id, t: 2 }, { id: bat.id, t: 1 });
  const r = c.solve();
  near(r.comp.get(pot.id).wiper, 7, 0.01);
});

test('sigorta aşırı akımda atar', () => {
  const { c, comps } = seriesLoop(12, [
    ['fuse', { rating: 0.5 }],
    ['resistor', { resistance: 10, ratedPower: 50 }],
  ]);
  const r = c.solve();
  assert.equal(comps[0].props.blown, true);
  assert.equal(r.summary.current, 0);
});

test('röle bobini enerjilenince NO kontağı kapanır', () => {
  const c = new Circuit();
  const bat = c.addComponent('battery', { voltage: 5 }, { x: 0, z: 0 });
  const k = c.addComponent('relay', {}, { x: 6, z: 0 });
  const lamp = c.addComponent('lamp', { resistance: 50, ratedPower: 1 }, { x: 10, z: 0 });
  c.addWire({ id: bat.id, t: 0 }, { id: k.id, t: 0 });
  c.addWire({ id: k.id, t: 1 }, { id: bat.id, t: 1 });
  c.addWire({ id: bat.id, t: 0 }, { id: k.id, t: 2 });
  c.addWire({ id: k.id, t: 3 }, { id: lamp.id, t: 0 });
  c.addWire({ id: lamp.id, t: 1 }, { id: bat.id, t: 1 });
  const r = c.solve();
  near(r.comp.get(lamp.id).I, 0.1, 0.002);
});

test('elektrolitik kondansatör ters bağlanınca patlar', () => {
  const c = new Circuit();
  const bat = c.addComponent('battery', { voltage: 9 }, { x: 0, z: 0 });
  const r1 = c.addComponent('resistor', { resistance: 10, ratedPower: 50 }, { x: 4, z: 0 });
  const cap = c.addComponent('electrolytic', { capacitance: 10 }, { x: 8, z: 0 });
  c.addWire({ id: bat.id, t: 0 }, { id: r1.id, t: 0 });
  c.addWire({ id: r1.id, t: 1 }, { id: cap.id, t: 1 }); // − ucu +'ya
  c.addWire({ id: cap.id, t: 0 }, { id: bat.id, t: 1 });
  const sim = new Simulation(c);
  let events = [];
  for (let k = 0; k < 100; k++) events.push(...sim.advance(1e-3).events);
  assert.equal(cap.props.blown, true);
  assert.ok(events.some((e) => e.includes('PATLADI')));
});

test('breadboard: aynı şeritteki bacaklar kablosuz bağlanır', () => {
  const c = new Circuit();
  const bb = c.addComponent('breadboard', { size: 'half' }, { x: 0, z: 0 });
  // Pil kablolarla raylara, direnç ve LED deliklere takılı
  const bat = c.addComponent('battery', { voltage: 5 }, { x: -12, z: 0 }, 1);
  const term = (name) => c.terminalsOf(bb).findIndex((t) => t.name === name);
  // direnç: a5 ile a9 arası (x = (4-15)*0.5 = -5.5 ve -3.5) → merkez -4.5, z = -3 (a satırı)
  const r1 = c.addComponent('resistor', { resistance: 220 }, { x: -4.5, z: -3 });
  // LED: b9 ve b11 (x = -3.5, -2.5) — anot b9 (direncin şeridi), katot b11
  const led = c.addComponent('led', { color: 'red' }, { x: -3, z: -2.5 });
  c.addWire({ id: bat.id, t: 0 }, { id: bb.id, t: term('c5') });
  c.addWire({ id: bat.id, t: 1 }, { id: bb.id, t: term('c11') });
  const r = c.solve();
  near(r.comp.get(led.id).I, 0.014, 0.002);
  assert.ok(c.elev.get(r1.id) > 0, 'direnç breadboard üstüne yükseltilmeli');
});

test('breadboard: farklı şeritler bağlı değildir', () => {
  const c = new Circuit();
  const bb = c.addComponent('breadboard', { size: 'half' }, { x: 0, z: 0 });
  const bat = c.addComponent('battery', { voltage: 5 }, { x: -12, z: 0 }, 1);
  const term = (name) => c.terminalsOf(bb).findIndex((t) => t.name === name);
  const r1 = c.addComponent('resistor', { resistance: 220 }, { x: -4.5, z: -3 });
  c.addWire({ id: bat.id, t: 0 }, { id: bb.id, t: term('c5') });
  c.addWire({ id: bat.id, t: 1 }, { id: bb.id, t: term('f9') }); // alt yarı: farklı şerit
  const r = c.solve();
  assert.equal(r.comp.get(r1.id).I, 0);
});

test('breadboard güç rayı boydan boya bağlıdır', () => {
  const c = new Circuit();
  const bb = c.addComponent('breadboard', { size: 'half' }, { x: 0, z: 0 });
  const terms = c.terminalsOf(bb);
  const rail = terms.map((t, i) => [t, i]).filter(([t]) => t.rail === 'top+');
  const bat = c.addComponent('battery', { voltage: 5 }, { x: -12, z: 0 }, 1);
  const r1 = c.addComponent('resistor', { resistance: 100 }, { x: 10, z: 8 });
  c.addWire({ id: bat.id, t: 0 }, { id: bb.id, t: rail[0][1] });
  c.addWire({ id: r1.id, t: 0 }, { id: bb.id, t: rail[rail.length - 1][1] });
  c.addWire({ id: r1.id, t: 1 }, { id: bat.id, t: 1 });
  const r = c.solve();
  near(r.comp.get(r1.id).I, 0.05, 1e-4);
});
