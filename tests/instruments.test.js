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

// ---------------------------------------------------------------- multimetre jakları ve sigortaları

function mmCircuit(mode, jack, R, V = 12) {
  const c = new Circuit();
  const b = c.addComponent('dcsupply', { voltage: V }, { x: 0, z: 0 });
  const r = c.addComponent('resistor', { resistance: R, ratedPower: 50 }, { x: 5, z: 0 });
  const mm = c.addComponent('multimeter', { mode }, { x: 10, z: 0 });
  c.addWire({ id: b.id, t: 0 }, { id: r.id, t: 0 });
  c.addWire({ id: r.id, t: 1 }, { id: mm.id, t: jack });
  c.addWire({ id: mm.id, t: 1 }, { id: b.id, t: 1 });
  const sim = new Simulation(c);
  const events = [];
  const run = (n = 20) => {
    for (let k = 0; k < n; k++) events.push(...(sim.advance(1 / 60).events || []));
    return sim.result.comp.get(mm.id);
  };
  return { c, sim, mm, run, events, warn: () => sim.result.compWarnings?.get?.(mm.id) ?? sim.result.warnings.join(' ') };
}

test('multimetre uç sırası sabit: 0 = V/Ω/mA, 1 = COM, 10A jakı sonda', async () => {
  const { getPart, localTerminals } = await import('../src/parts/index.js');
  const c = new Circuit();
  const mm = c.addComponent('multimeter', {}, { x: 0, z: 0 });
  const names = localTerminals(mm).map((t) => t.name);
  assert.deepEqual(names, ['V/Ω/mA (+)', 'COM (−)', '10A']);
  assert.ok(getPart('multimeter').check);
});

test('multimetre: mA jakı 0,1 Ω şöntle, 10A jakı 0,01 Ω şöntle akım ölçer', () => {
  let t = mmCircuit('a', 0, 100);
  near(t.run().reading.value, 12 / 100.11, 1e-3);
  assert.equal(t.mm.props.blown, false);
  t = mmCircuit('a', 2, 12);
  const r = t.run();
  near(r.reading.value, 12 / 12.02, 2e-3);
  assert.equal(r.jack, '10A');
  assert.equal(t.mm.props.blown, false);
});

test('multimetre: mA jakından 400 mA üstü geçerse sigorta atar, FUSE yazar, onarılınca ölçer', () => {
  const t = mmCircuit('a', 0, 12);
  const r = t.run();
  assert.equal(t.mm.props.blown, 'mA');
  assert.equal(r.reading.text, 'FUSE');
  assert.ok(t.events.some((e) => /400 mA sigortası attı/.test(e)));
  assert.ok(Math.abs(t.sim.result.comp.get(t.c.components[1].id).I) < 1e-4, 'sigorta atınca akım kesilir');
  assert.match(String(t.warn()), /sigorta atık/);
  t.mm.props.blown = false;
  t.c.components[1].props.resistance = 100;
  t.sim.changed();
  near(t.run().reading.value, 0.12, 2e-3);
});

test('multimetre: akım kademesinde kaynağa paralel bağlanınca sigorta atar (10A jakı da)', () => {
  for (const jack of [0, 2]) {
    const c = new Circuit();
    const b = c.addComponent('dcsupply', { voltage: 12 }, { x: 0, z: 0 });
    const mm = c.addComponent('multimeter', { mode: 'a' }, { x: 6, z: 0 });
    c.addWire({ id: b.id, t: 0 }, { id: mm.id, t: jack });
    c.addWire({ id: b.id, t: 1 }, { id: mm.id, t: 1 });
    const sim = new Simulation(c);
    for (let k = 0; k < 10; k++) sim.advance(1 / 60);
    assert.equal(mm.props.blown, jack ? '10A' : 'mA');
  }
});

test('multimetre: prob 10A jakında kalmışken gerilim ölçmek kısa devre yapar ve uyarır', () => {
  const t = mmCircuit('vdc', 2, 100);
  const r = t.run();
  near(Math.abs(r.I10), 0.12, 2e-3);
  assert.match(String(t.warn()), /10A jakında kalmış/);
});

test('multimetre: 10A ucu olmayan eski kayıt (iki kablolu) aynen çalışır', () => {
  const t = mmCircuit('vdc', 0, 100);
  near(t.run().reading.value, 12, 1e-3);
  assert.equal(t.warn() == null || !/10A/.test(String(t.warn())), true);
});

test('osiloskop ×10 prob devreyi on kat az yükler', () => {
  const v = (probe) => {
    const c = new Circuit();
    const b = c.addComponent('dcsupply', { voltage: 10 }, { x: 0, z: 0 });
    const r = c.addComponent('resistor', { resistance: 1e6 }, { x: 5, z: 0 });
    const sc = c.addComponent('scope', { probe1: probe }, { x: 10, z: 0 });
    c.addWire({ id: b.id, t: 0 }, { id: r.id, t: 0 });
    c.addWire({ id: r.id, t: 1 }, { id: sc.id, t: 0 });
    c.addWire({ id: b.id, t: 1 }, { id: sc.id, t: 2 });
    const sim = new Simulation(c);
    for (let k = 0; k < 10; k++) sim.advance(1 / 60);
    return sim.result.comp.get(sc.id).V;
  };
  near(v(1), 5, 0.01);
  near(v(10), 10 * 10 / 11, 0.01);
});

test('ampermetre kaynağa paralel bağlanınca uyarır', () => {
  const c = new Circuit();
  const b = c.addComponent('dcsupply', { voltage: 12 }, { x: 0, z: 0 });
  const a = c.addComponent('ammeter', {}, { x: 6, z: 0 });
  c.addWire({ id: b.id, t: 0 }, { id: a.id, t: 0 });
  c.addWire({ id: b.id, t: 1 }, { id: a.id, t: 1 });
  const sim = new Simulation(c);
  for (let k = 0; k < 5; k++) sim.advance(1 / 60);
  assert.match(sim.result.warnings.join(' ') + String(sim.result.compWarnings?.get?.(a.id) ?? ''), /paralel bağlanmış olabilir/);
});

// ---------------------------------------------------------------- bağlantı noktaları (uç istasyonları)

test('her alet ve kaynak ucunun rol rengi ve sahne etiketi var; kablo direğin tepesine oturur', async () => {
  const { getPart, localTerminals } = await import('../src/parts/index.js');
  const { POST_Y } = await import('../src/parts/util.js');
  for (const type of ['multimeter', 'scope', 'logic8', 'logicprobe', 'ammeter', 'voltmeter', 'funcgen', 'dcsupply', 'acsource']) {
    const def = getPart(type);
    assert.equal(def.termY, POST_Y, `${type} termY`);
    const terms = localTerminals({ type, props: def.defaults() });
    for (const t of terms) {
      assert.ok(t.tag && t.tag.length <= 5, `${type}.${t.name} etiketi`);
      assert.equal(typeof t.color, 'number', `${type}.${t.name} rengi`);
    }
    // komşu uçlar yakalanabilir aralıkta
    for (const a of terms) for (const b of terms) if (a !== b) assert.ok(Math.hypot(a.x - b.x, a.z - b.z) >= 0.6, `${type}: ${a.name}–${b.name} çok yakın`);
  }
  // kaynaktan türetilen küçük parçalar (jak, USB-C, LiPo) zemin yüksekliğinde kalır
  for (const type of ['barreljack', 'usbc', 'lipo', 'lipo4s']) assert.equal(getPart(type).termY, undefined, type);
});

test('uç sırası sabit: osiloskop, mantık analizörü ve mantık probu (kayıtlı kablolar indisle bağlanır)', async () => {
  const { getPart } = await import('../src/parts/index.js');
  const names = (t) => getPart(t).terminals.map((p) => p.name);
  assert.deepEqual(names('scope'), ['CH1', 'CH2', 'GND']);
  assert.deepEqual(names('logic8'), ['D0', 'D1', 'D2', 'D3', 'D4', 'D5', 'D6', 'D7', 'GND']);
  assert.deepEqual(names('logicprobe'), ['Uç', 'GND']);
  assert.deepEqual(names('funcgen'), ['Çıkış', 'GND']);
});

test('uzun kayıtta multimetre RMS doğru kalır, örnek dizisi sınırlı büyür', () => {
  const c = new Circuit();
  const ac = c.addComponent('acsource', { vrms: 12 }, { x: 0, z: 0 });
  const mm = c.addComponent('multimeter', { mode: 'vac' }, { x: 5, z: 0 });
  c.addWire({ id: ac.id, t: 0 }, { id: mm.id, t: 0 });
  c.addWire({ id: ac.id, t: 1 }, { id: mm.id, t: 1 });
  const sim = new Simulation(c);
  for (let k = 0; k < 600; k++) sim.advance(1 / 60); // 10 s
  near(sim.result.comp.get(mm.id).reading.value, 12, 0.3);
  const st = sim.states.get(mm.id);
  assert.ok(st.sq.length - (st.h || 0) < 20000, `RMS penceresi şişti: ${st.sq.length}`);
});

test('uzun kayıtta osiloskop tamponu sınırlı kalır ve görünen pencereyi kapsar', () => {
  const c = new Circuit();
  const fg = c.addComponent('funcgen', { freq: 1000, amplitude: 1, waveform: 'sine' }, { x: 0, z: 0 });
  const sc = c.addComponent('scope', {}, { x: 5, z: 0 });
  c.addWire({ id: fg.id, t: 0 }, { id: sc.id, t: 0 });
  c.addWire({ id: fg.id, t: 1 }, { id: sc.id, t: 2 });
  const sim = new Simulation(c);
  for (let k = 0; k < 240; k++) sim.advance(1 / 60); // 4 s
  const buf = sim.states.get(sc.id).buf;
  const win = sc.props.timeDiv * 10;
  assert.ok(buf.length <= 36000, `tampon şişti: ${buf.length}`);
  const span = buf[buf.length - 1][0] - buf[0][0];
  assert.ok(span >= Math.min(win, 3.9) * 0.99, `pencere eksik: ${span} < ${win}`);
});
