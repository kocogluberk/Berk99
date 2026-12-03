import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Circuit } from '../src/circuit.js';
import { PARTS as R3 } from '../src/parts/r3.js';
import { localTerminals } from '../src/parts/index.js';
import { datasheetOf } from '../src/parts/datasheets.js';
import { PRICES } from '../src/prices.js';
import { partNameEn } from '../src/i18n.js';

const near = (a, b, tol, msg = '') => assert.ok(Math.abs(a - b) <= tol, `${msg} ${a} ≉ ${b} (±${tol})`);
const pin = (c, comp, name) => {
  const i = c.terminalsOf(comp).findIndex((p) => p.name === name);
  assert.ok(i >= 0, `${comp.type}: ${name} yok`);
  return { id: comp.id, t: i };
};

function supply(V = 5) {
  const c = new Circuit();
  const bat = c.addComponent('battery', { voltage: V, internalR: 0.01 }, { x: -20, z: 0 });
  return { c, P: { id: bat.id, t: 0 }, G: { id: bat.id, t: 1 } };
}
function load(c, from, G, R = 10000) {
  const r = c.addComponent('resistor', { resistance: R }, { x: 30, z: Math.random() * 20 });
  c.addWire(from, { id: r.id, t: 0 });
  c.addWire({ id: r.id, t: 1 }, G);
  return r;
}

test('r3: 60 yeni parça, her birinin bilgi kartı, fiyatı ve İngilizce adı var', () => {
  assert.equal(R3.length, 60);
  for (const def of R3) {
    assert.ok(datasheetOf(def.type)?.pins, `${def.type}: bilgi kartı/pinler`);
    assert.ok(Number.isFinite(PRICES[def.type]), `${def.type}: fiyat`);
    assert.ok(partNameEn(def.type), `${def.type}: İngilizce ad`);
  }
});

test('r3: her yeni parça beslenince çözüm hatasız', () => {
  for (const def of R3) {
    const { c, P, G } = supply(5);
    const u = c.addComponent(def.type, {}, { x: 0, z: 0 });
    const n = localTerminals(u).length;
    if (n >= 2) {
      const r = c.addComponent('resistor', { resistance: 1000 }, { x: 10, z: 0 });
      c.addWire(P, { id: r.id, t: 0 });
      c.addWire({ id: r.id, t: 1 }, { id: u.id, t: 0 });
      c.addWire(G, { id: u.id, t: n - 1 });
    }
    const res = c.solve();
    assert.ok(res.comp.get(u.id), `${def.type}: sonuç yok`);
    assert.ok(!res.warnings.some((w) => /çözülemedi/.test(w)), `${def.type}: ${res.warnings.join(' | ')}`);
  }
});

test('r3: kapı entegreleri doğruluk tabloları', () => {
  const T = {
    hc02: [['1A', '1B'], '1Y', 'VCC', 'GND', (a, b) => !(a || b)],
    hc14: [['1A'], '1Y', 'VCC', 'GND', (a) => !a],
    hc10: [['1A', '1B', '1C'], '1Y', 'VCC', 'GND', (a, b, d) => !(a && b && d)],
    hc11: [['1A', '1B', '1C'], '1Y', 'VCC', 'GND', (a, b, d) => a && b && d],
    hc27: [['1A', '1B', '1C'], '1Y', 'VCC', 'GND', (a, b, d) => !(a || b || d)],
    cd4001: [['A', 'B'], 'J', 'VDD', 'VSS', (a, b) => !(a || b)],
    cd4011: [['A', 'B'], 'J', 'VDD', 'VSS', (a, b) => !(a && b)],
    cd4069: [['1A'], '1Y', 'VDD', 'VSS', (a) => !a],
    cd4070: [['A', 'B'], 'J', 'VDD', 'VSS', (a, b) => a !== b],
    cd4071: [['A', 'B'], 'J', 'VDD', 'VSS', (a, b) => a || b],
    cd4081: [['A', 'B'], 'J', 'VDD', 'VSS', (a, b) => a && b],
    cd4093: [['A', 'B'], 'J', 'VDD', 'VSS', (a, b) => !(a && b)],
  };
  for (const [type, [ins, out, vcc, gnd, fn]] of Object.entries(T)) {
    for (let m = 0; m < 1 << ins.length; m++) {
      const bits = ins.map((_, i) => (m >> i) & 1);
      const { c, P, G } = supply(type.startsWith('cd') ? 9 : 5);
      const u = c.addComponent(type, {}, { x: 0, z: 0 });
      c.addWire(P, pin(c, u, vcc));
      c.addWire(G, pin(c, u, gnd));
      ins.forEach((n, i) => c.addWire(bits[i] ? P : G, pin(c, u, n)));
      const r = load(c, pin(c, u, out), G);
      const v = c.solve().comp.get(r.id).V;
      const vs = type.startsWith('cd') ? 9 : 5;
      assert.equal(v > vs / 2 ? 1 : 0, fn(...bits.map(Boolean)) ? 1 : 0, `${type} ${bits.join('')} → ${v}`);
    }
  }
});

test('r3: op-amp ailesi — LM741 (±9 V), LM324, TL072 evirmeyen kazanç 3', () => {
  for (const [type, out, inp, inn, vcc, gnd, sym] of [
    ['lm741', 'OUT', 'IN+', 'IN−', 'V+', 'V−', true],
    ['lm324', 'OUT1', 'IN1+', 'IN1−', 'VCC', 'GND', false],
    ['tl072', 'OUT1', 'IN1+', 'IN1−', 'VCC', 'GND', false],
    ['mcp6002', 'OUT1', 'IN1+', 'IN1−', 'VCC', 'GND', false],
  ]) {
    const c = new Circuit();
    const b1 = c.addComponent('battery', { voltage: 9, internalR: 0.01 }, { x: -20, z: 0 });
    const P = { id: b1.id, t: 0 };
    const G = { id: b1.id, t: 1 };
    let neg = G;
    if (sym) {
      const b2 = c.addComponent('battery', { voltage: 9, internalR: 0.01 }, { x: -20, z: 8 });
      c.addWire({ id: b2.id, t: 0 }, G);
      neg = { id: b2.id, t: 1 };
    }
    const u = c.addComponent(type, {}, { x: 0, z: 0 });
    c.addWire(P, pin(c, u, vcc));
    c.addWire(neg, pin(c, u, gnd));
    const vin = c.addComponent('battery', { voltage: type === 'mcp6002' ? 1 : 1.5, internalR: 0.01 }, { x: -10, z: 5 });
    c.addWire({ id: vin.id, t: 0 }, pin(c, u, inp));
    c.addWire({ id: vin.id, t: 1 }, G);
    const rf = c.addComponent('resistor', { resistance: 20000 }, { x: 5, z: 0 });
    const rg = c.addComponent('resistor', { resistance: 10000 }, { x: 10, z: 0 });
    c.addWire(pin(c, u, out), { id: rf.id, t: 0 });
    c.addWire({ id: rf.id, t: 1 }, pin(c, u, inn));
    c.addWire(pin(c, u, inn), { id: rg.id, t: 0 });
    c.addWire({ id: rg.id, t: 1 }, G);
    const r = c.solve();
    const vo = r.comp.get(rf.id).V + r.comp.get(rg.id).V;
    near(vo, type === 'mcp6002' ? 3 : 4.5, 0.05, type);
  }
});

test('r3: açık kollektör karşılaştırıcılar pull-up ile', () => {
  for (const [type, out, inp, inn] of [
    ['lm393', 'OUT1', 'IN1+', 'IN1−'],
    ['lm339', 'OUT1', 'IN1+', 'IN1−'],
  ]) {
    for (const [vp, vn, hi] of [
      [3, 2, true],
      [2, 3, false],
    ]) {
      const { c, P, G } = supply(5);
      const u = c.addComponent(type, {}, { x: 0, z: 0 });
      c.addWire(P, pin(c, u, 'VCC'));
      c.addWire(G, pin(c, u, 'GND'));
      for (const [v, t] of [
        [vp, inp],
        [vn, inn],
      ]) {
        const b = c.addComponent('battery', { voltage: v, internalR: 0.01 }, { x: -10, z: v * 4 });
        c.addWire({ id: b.id, t: 0 }, pin(c, u, t));
        c.addWire({ id: b.id, t: 1 }, G);
      }
      const pu = c.addComponent('resistor', { resistance: 10000 }, { x: 10, z: 0 });
      c.addWire(P, { id: pu.id, t: 0 });
      c.addWire({ id: pu.id, t: 1 }, pin(c, u, out));
      const drop = c.solve().comp.get(pu.id).V; // pull-up üzerindeki düşüm
      if (hi) assert.ok(drop < 0.2, `${type}: HIGH beklenirdi (${drop})`);
      else assert.ok(drop > 4.5, `${type}: LOW beklenirdi (${drop})`);
    }
  }
});

test('r3: LM386 kazanç 20, VS/2 etrafında', () => {
  const { c, P, G } = supply(9);
  const u = c.addComponent('lm386', {}, { x: 0, z: 0 });
  c.addWire(P, pin(c, u, 'VS'));
  c.addWire(G, pin(c, u, 'GND'));
  c.addWire(G, pin(c, u, 'IN−'));
  const s = c.addComponent('battery', { voltage: 0.05, internalR: 0.01 }, { x: -10, z: 5 });
  c.addWire({ id: s.id, t: 0 }, pin(c, u, 'IN+'));
  c.addWire({ id: s.id, t: 1 }, G);
  const r = load(c, pin(c, u, 'OUT'), G, 1000);
  near(c.solve().comp.get(r.id).V, 5.48, 0.08);
});

test('r3: regülatörler ve TL431', () => {
  for (const [type, vin, exp] of [
    ['lm7809', 12, 9],
    ['lm7812', 15, 12],
    ['l78l05', 9, 5],
    ['lp2950', 5, 3.3],
    ['lm2940', 5.7, 5],
    ['lm2940', 5.2, 4.7],
  ]) {
    const { c, P, G } = supply(vin);
    const u = c.addComponent(type, {}, { x: 0, z: 0 });
    c.addWire(P, pin(c, u, 'GİRİŞ'));
    c.addWire(G, pin(c, u, 'GND'));
    const r = load(c, pin(c, u, 'ÇIKIŞ'), G, 1000);
    near(c.solve().comp.get(r.id).V, exp, 0.12, `${type} @${vin}`);
  }
  const { c, P, G } = supply(12);
  const u = c.addComponent('tl431', {}, { x: 0, z: 0 });
  const rs = c.addComponent('resistor', { resistance: 1000 }, { x: 5, z: 0 });
  c.addWire(P, { id: rs.id, t: 0 });
  c.addWire({ id: rs.id, t: 1 }, pin(c, u, 'KATOT'));
  c.addWire(G, pin(c, u, 'ANOT'));
  const r1 = c.addComponent('resistor', { resistance: 10000 }, { x: 10, z: 0 });
  const r2 = c.addComponent('resistor', { resistance: 10000 }, { x: 15, z: 0 });
  c.addWire(pin(c, u, 'KATOT'), { id: r1.id, t: 0 });
  c.addWire({ id: r1.id, t: 1 }, pin(c, u, 'REF'));
  c.addWire(pin(c, u, 'REF'), { id: r2.id, t: 0 });
  c.addWire({ id: r2.id, t: 1 }, G);
  near(c.solve().comp.get(u.id).V, 4.99, 0.05, 'TL431');
});

test('r3: tristör kapı darbesiyle iletir ve mandallanır; triyak da', () => {
  for (const [type, A, K, Gt] of [
    ['scr', 'A', 'K', 'G'],
    ['triac', 'MT2', 'MT1', 'G'],
  ]) {
    const { c, P, G } = supply(9);
    const u = c.addComponent(type, {}, { x: 0, z: 0 });
    const lamp = c.addComponent('resistor', { resistance: 100, ratedPower: 2 }, { x: 5, z: 0 });
    c.addWire(P, { id: lamp.id, t: 0 });
    c.addWire({ id: lamp.id, t: 1 }, pin(c, u, A));
    c.addWire(G, pin(c, u, K));
    const sw = c.addComponent('switch', { closed: false }, { x: 10, z: 0 });
    const rg = c.addComponent('resistor', { resistance: 330 }, { x: 15, z: 0 });
    c.addWire(P, { id: sw.id, t: 0 });
    c.addWire({ id: sw.id, t: 1 }, { id: rg.id, t: 0 });
    c.addWire({ id: rg.id, t: 1 }, pin(c, u, Gt));
    assert.ok(c.solve().comp.get(lamp.id).I < 1e-4, `${type}: tetiklenmeden iletmemeli`);
    sw.props.closed = true;
    assert.ok(c.solve().comp.get(lamp.id).I > 0.07, `${type}: kapı akımıyla iletmeli`);
    sw.props.closed = false;
    assert.ok(c.solve().comp.get(lamp.id).I > 0.07, `${type}: kapı kalkınca da iletimde kalmalı`);
  }
});

test('r3: TVS ve varistör kırılma geriliminde sınırlar, fotodiyot ışıkla akım verir', () => {
  for (const [type, vbr] of [
    ['tvs', 6.8],
    ['mov', 22],
  ]) {
    for (const sign of [1, -1]) {
      const { c, P, G } = supply(vbr * 2);
      const u = c.addComponent(type, { vbr }, { x: 0, z: 0 });
      const rs = c.addComponent('resistor', { resistance: 100, ratedPower: 5 }, { x: 5, z: 0 });
      c.addWire(P, { id: rs.id, t: 0 });
      c.addWire({ id: rs.id, t: 1 }, { id: u.id, t: sign > 0 ? 0 : 1 });
      c.addWire(G, { id: u.id, t: sign > 0 ? 1 : 0 });
      const v = Math.abs(c.solve().comp.get(u.id).V);
      near(v, vbr, type === 'mov' ? vbr * 0.25 : 0.6, `${type} ${sign}`);
    }
  }
  const { c, P, G } = supply(5);
  const pd = c.addComponent('photodiode', { lux: 1000 }, { x: 0, z: 0 });
  c.addWire(P, pin(c, pd, 'Katot'));
  const r = load(c, pin(c, pd, 'Anot'), G, 10000);
  near(c.solve().comp.get(r.id).V, 0.5, 0.02, 'fotodiyot');
});

test('r3: resetlenebilir sigorta aşırı akımda atar, gerilim kalkınca döner', () => {
  const { c, P, G } = supply(5);
  const f = c.addComponent('polyfuse', { hold: 0.5 }, { x: 0, z: 0 });
  const sw = c.addComponent('switch', { closed: true }, { x: 5, z: 0 });
  c.addWire(P, { id: sw.id, t: 0 });
  c.addWire({ id: sw.id, t: 1 }, { id: f.id, t: 0 });
  const r = load(c, { id: f.id, t: 1 }, G, 2);
  assert.ok(c.solve().comp.get(r.id).I < 0.05, 'atmalıydı');
  sw.props.closed = false;
  c.solve();
  sw.props.closed = true;
  const I = c.solve().comp.get(r.id).I;
  assert.ok(I < 0.05 || I > 1, `geri dönüş sonrası tutarlı akım: ${I}`);
});

test('r3: direnç dizisi, mikro switch, lazer, ADXL335, TCRT5000', () => {
  {
    const { c, P, G } = supply(5);
    const u = c.addComponent('resnet', { resistance: 10000 }, { x: 0, z: 0 });
    c.addWire(G, pin(c, u, 'COM'));
    c.addWire(P, pin(c, u, '3'));
    c.addWire(P, pin(c, u, '7'));
    near(c.solve().comp.get(u.id).I, 0.001, 0.0001, 'resnet');
  }
  {
    const { c, P, G } = supply(5);
    const u = c.addComponent('microswitch', {}, { x: 0, z: 0 });
    c.addWire(P, pin(c, u, 'COM'));
    const rnc = load(c, pin(c, u, 'NC'), G, 1000);
    const rno = load(c, pin(c, u, 'NO'), G, 1000);
    let r = c.solve();
    assert.ok(r.comp.get(rnc.id).V > 4.9 && r.comp.get(rno.id).V < 0.01);
    u.props.pressed = true;
    r = c.solve();
    assert.ok(r.comp.get(rno.id).V > 4.9 && r.comp.get(rnc.id).V < 0.01);
  }
  {
    const { c, P, G } = supply(5);
    const u = c.addComponent('laser', {}, { x: 0, z: 0 });
    c.addWire(P, pin(c, u, 'S'));
    c.addWire(G, pin(c, u, '−'));
    near(c.solve().comp.get(u.id).I, 0.03, 0.008, 'lazer');
  }
  {
    const { c, P, G } = supply(3.3);
    const u = c.addComponent('adxl335', { ax: 0, ay: 1, az: -1 }, { x: 0, z: 0 });
    c.addWire(P, pin(c, u, 'VCC'));
    c.addWire(G, pin(c, u, 'GND'));
    const rx = load(c, pin(c, u, 'X'), G, 1e7);
    const ry = load(c, pin(c, u, 'Y'), G, 1e7);
    const rz = load(c, pin(c, u, 'Z'), G, 1e7);
    const r = c.solve();
    near(r.comp.get(rx.id).V, 1.65, 0.03);
    near(r.comp.get(ry.id).V, 1.98, 0.03);
    near(r.comp.get(rz.id).V, 1.32, 0.03);
  }
  {
    const { c, P, G } = supply(5);
    const u = c.addComponent('tcrt5000', {}, { x: 0, z: 0 });
    c.addWire(P, pin(c, u, 'VCC'));
    c.addWire(G, pin(c, u, 'GND'));
    const r = load(c, pin(c, u, 'OUT'), G, 100000);
    assert.ok(c.solve().comp.get(r.id).V < 0.5, 'beyaz zeminde LOW');
    u.props.obstacle = false;
    assert.ok(c.solve().comp.get(r.id).V > 4.5, 'siyah çizgide HIGH');
  }
});

test('r3: DC jak, USB-C ve LiPo kaynak gibi davranır', () => {
  for (const [type, V] of [
    ['barreljack', 12],
    ['usbc', 5],
    ['lipo', 3.7],
  ]) {
    const c = new Circuit();
    const s = c.addComponent(type, {}, { x: 0, z: 0 });
    const r = load(c, { id: s.id, t: 0 }, { id: s.id, t: 1 }, 1000);
    near(c.solve().comp.get(r.id).V, V, 0.02, type);
  }
});

test('r3 projeleri: kurulur, 2 sn hatasız çalışır ve davranışları doğru', async () => {
  const { R3_PROJECTS } = await import('../src/presets-r3.js');
  const { Simulation } = await import('../src/sim/simulation.js');
  const get = (n) => R3_PROJECTS.find((p) => p.name === n).build();
  for (const p of R3_PROJECTS) {
    const c = p.build();
    const sim = new Simulation(c);
    for (let k = 0; k < 120; k++) sim.advance(1 / 60);
    for (const comp of c.components) assert.ok(!comp.props.burned && !comp.props.blown, `${p.name}: ${comp.label} yandı`);
    assert.ok(!sim.result.warnings.some((w) => /çözülemedi|Kısa devre/.test(w)), `${p.name}: ${sim.result.warnings.join(' | ')}`);
  }
  // alarm: kapı açılınca çalar, kapanınca da çalmaya devam eder
  {
    const c = get('Tristörlü kapı alarmı (mandallı)');
    const bz = c.components.find((x) => x.type === 'buzzer');
    const door = c.components.find((x) => x.type === 'microswitch');
    assert.ok(!c.solve().comp.get(bz.id).sounding);
    door.props.pressed = true;
    assert.ok(c.solve().comp.get(bz.id).sounding);
    door.props.pressed = false;
    assert.ok(c.solve().comp.get(bz.id).sounding, 'mandallı kalmalı');
  }
  // TL431: voltmetre ~4,99 V
  {
    const c = get('TL431 hassas 5 V referans');
    const vm = c.components.find((x) => x.type === 'voltmeter');
    near(c.solve().comp.get(vm.id).V, 4.99, 0.05);
  }
  // karanlık algılayıcı: karanlıkta LED yanar, aydınlıkta söner
  {
    const c = get('Karanlık algılayıcı (LM393 + LDR modülü)');
    const led = c.components.find((x) => x.type === 'led');
    const ldr = c.components.find((x) => x.type === 'ldrmod');
    assert.ok(c.solve().comp.get(led.id).I > 0.005, 'karanlıkta yanmalı');
    ldr.props.lux = 1500;
    assert.ok(c.solve().comp.get(led.id).I < 0.001, 'aydınlıkta sönmeli');
  }
  // CD4093 flaşör salınır
  {
    const c = get('Schmitt NAND flaşör (CD4093)');
    const led = c.components.find((x) => x.type === 'led');
    const sim = new Simulation(c);
    let edges = 0;
    let prev = null;
    for (let k = 0; k < 600; k++) {
      sim.advance(1 / 60);
      const on = sim.result.comp.get(led.id).I > 0.002;
      if (prev !== null && on !== prev) edges++;
      prev = on;
    }
    assert.ok(edges >= 4, `geçiş: ${edges}`);
  }
});
