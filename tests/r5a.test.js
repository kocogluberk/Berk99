// r5a parçaları: pasifler ve ayrık yarı iletkenler — datasheet değerleriyle elektriksel davranış, kartlar, modeller.
import './helpers/canvas-stub.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Circuit } from '../src/circuit.js';
import { Simulation } from '../src/sim/simulation.js';
import { PARTS as R5A, varicapC, inrushR, toroidL, TOROID_MODELS } from '../src/parts/r5a.js';
import { localTerminals } from '../src/parts/index.js';
import { datasheetOf } from '../src/parts/datasheets.js';
import { PRICES } from '../src/prices.js';
import { partNameEn } from '../src/i18n.js';
import { ICONS } from '../src/ui/library.js';
import { buildModel, modelBounds } from '../src/models/index.js';
import { checkSheet } from './sheet-rules.js';

const near = (a, b, tol, msg = '') => assert.ok(Math.abs(a - b) <= tol, `${msg} ${a} ≉ ${b} (±${tol})`);
const T = (comp, t) => ({ id: comp.id, t });
let zz = 0;
function supply(V = 5, c = new Circuit()) {
  const bat = c.addComponent('battery', { voltage: V, internalR: 0.001 }, { x: -20, z: (zz += 7) });
  return { c, P: T(bat, 0), G: T(bat, 1), bat };
}
/** İkinci kaynak (eksi ucu ortak GND’ye) */
function supply2(c, G, V) {
  const s = supply(V, c);
  c.addWire(s.G, G);
  return s.P;
}
function res(c, a, b, R) {
  const r = c.addComponent('resistor', { resistance: R, ratedPower: 1000 }, { x: 30, z: (zz += 5) });
  c.addWire(a, T(r, 0));
  c.addWire(T(r, 1), b);
  return r;
}
const TYPES = ['varicap', 'resonator', 'toroid', 'trimcap', 'x2cap', 'inrushntc', 'thermalfuse', 'cmchoke', 'gdt', 'igbt', 'q2n3055', 'tip125', 'opto4n35', 'ujt', 'put'];

test('r5a: 15 parça; kart, fiyat, İngilizce ad, simge', () => {
  assert.deepEqual(R5A.map((p) => p.type), TYPES);
  for (const def of R5A) {
    const ds = datasheetOf(def.type);
    assert.ok(ds?.pins, `${def.type}: bilgi kartı/pinler`);
    const c = { type: def.type, props: def.defaults(), label: def.prefix };
    for (const t of localTerminals(c)) assert.ok(ds.pins[t.name], `${def.type}: ${t.name} ucu kartta açıklanmamış`);
    const specs = typeof ds.specs === 'function' ? ds.specs(c) : ds.specs;
    assert.ok(specs.length >= 4 && specs.every((r) => r.length === 2 && !/undefined|NaN/.test(r.join(' '))), `${def.type}: specs`);
    assert.ok(Number.isFinite(PRICES[def.type]) && PRICES[def.type] > 0, `${def.type}: fiyat`);
    assert.ok(partNameEn(def.type), `${def.type}: İngilizce ad`);
    assert.ok(ICONS[def.type], `${def.type}: simge`);
  }
});

test('r5a: ayrıntılı kartlar kurallara uyar', () => {
  for (const t of TYPES) assert.deepEqual(checkSheet(t), [], t);
});

test('r5a: 3B modeller tarayıcısız kurulur, sınırlar sonlu, ağ sayısı makul', () => {
  for (const t of TYPES) {
    const c = new Circuit();
    const comp = c.addComponent(t, {}, { x: 0, z: 0 });
    const g = buildModel(comp);
    const b = modelBounds(g);
    assert.ok([b.min.x, b.min.y, b.min.z, b.max.x, b.max.y, b.max.z].every(Number.isFinite), `${t}: sınır`);
    // DIP bacakları breadboard deliğine iner (diğer DIP’ler gibi)
    assert.ok(b.min.y > (t === 'opto4n35' ? -0.6 : -0.05), `${t}: zeminin altına taşıyor (${b.min.y})`);
    let meshes = 0;
    g.traverse((o) => o.isMesh && meshes++);
    assert.ok(meshes >= 3 && meshes <= 25, `${t}: ${meshes} ağ`);
  }
  // seçenekli modeller de kurulur
  for (const [t, props] of [['toroid', { uh: 220 }], ['trimcap', { range: 10, position: 80 }], ['x2cap', { capacitance: 1 }], ['cmchoke', { mh: 27 }], ['resonator', { freq: 8 }], ['thermalfuse', { tf: 152 }]]) {
    const c = new Circuit();
    const g = buildModel(c.addComponent(t, props, { x: 0, z: 0 }));
    assert.ok(Number.isFinite(modelBounds(g).max.y), `${t} ${JSON.stringify(props)}`);
  }
});

test('r5a: her parça beslenince çözüm hatasız', () => {
  for (const def of R5A) {
    const { c, P, G } = supply(5);
    const u = c.addComponent(def.type, {}, { x: 0, z: 0 });
    const n = localTerminals(u).length;
    res(c, P, T(u, 0), 1000);
    c.addWire(G, T(u, n - 1));
    const r = c.solve();
    assert.ok(r.comp.get(u.id), `${def.type}: sonuç yok`);
    assert.ok(!r.warnings.some((w) => /çözülemedi/.test(w)), `${def.type}: ${r.warnings.join(' | ')}`);
    const sim = new Simulation(c);
    for (let k = 0; k < 10; k++) sim.advance(1 / 60);
    assert.ok(!sim.result.warnings.some((w) => /çözülemedi/.test(w)), `${def.type} (zamanlı): ${sim.result.warnings.join(' | ')}`);
  }
});

// ---------------------------------------------------------------- pasifler

test('varikap MV2109: 4 V’ta 33 pF, C2/C30 ≈ 2,7; ters gerilimde akım yok', () => {
  near(varicapC(4) * 1e12, 33, 0.01, 'C(4 V)');
  const tr = varicapC(2) / varicapC(30);
  assert.ok(tr >= 2.5 && tr <= 3.2, `ayar oranı ${tr}`);
  const { c, P, G } = supply(4);
  const u = c.addComponent('varicap', {}, { x: 0, z: 0 });
  res(c, P, T(u, 0), 100000); // katot +
  c.addWire(T(u, 1), G);
  const sim = new Simulation(c);
  for (let k = 0; k < 5; k++) sim.advance(0.01);
  const r = sim.result.comp.get(u.id);
  near(r.V, 4, 0.01, 'ters gerilim');
  near(r.C, 33, 0.1, 'rapor kapasitesi');
  // ileri yönde diyot gibi iletir
  const f = supply(5);
  const d = f.c.addComponent('varicap', {}, { x: 0, z: 0 });
  res(f.c, f.P, T(d, 1), 1000); // anot +
  f.c.addWire(T(d, 0), f.G);
  const rf = f.c.solve().comp.get(d.id);
  assert.ok(rf.V < -0.6 && rf.V > -0.85, `ileri gerilim ${rf.V}`);
});

test('varikap: RC şarjı yük tabanlı (C gerilimle küçülür → sabit 33 pF’tan hızlı yükselir)', () => {
  const { c, P, G } = supply(10);
  const u = c.addComponent('varicap', {}, { x: 0, z: 0 });
  res(c, P, T(u, 0), 1e6);
  c.addWire(T(u, 1), G);
  const sim = new Simulation(c);
  sim.h = 1e-6;
  sim.advance(30e-6); // τ(33 pF) = 33 µs
  const v = sim.result.comp.get(u.id).V;
  assert.ok(v > 3 && v < 10, `30 µs’de ${v} V`);
});

test('seramik rezonatör: dış uçlarda 15 pF yük kondansatörü (τ = 1 MΩ · 15 pF)', () => {
  const { c, P, G } = supply(5);
  const u = c.addComponent('resonator', {}, { x: 0, z: 0 });
  res(c, P, T(u, 0), 1e6);
  c.addWire(T(u, 1), G);
  const sim = new Simulation(c);
  sim.h = 2e-7;
  sim.advance(15e-6);
  near(sim.result.comp.get(u.id).V, 5 * (1 - Math.exp(-1)), 0.12, 'τ’da %63');
  assert.equal(sim.result.comp.get(u.id).freq, 16);
});

test('toroid: L/R akım yükselmesi (100 µH) ve anma akımında yumuşak doyum', () => {
  const m = TOROID_MODELS[100];
  near(toroidL(m, 0) * 1e6, 100, 1e-9);
  near(toroidL(m, 3) / toroidL(m, 0), 0.8, 0.001, 'anma akımında L');
  const { c, P, G } = supply(1);
  const u = c.addComponent('toroid', { uh: 100 }, { x: 0, z: 0 });
  res(c, P, T(u, 0), 10);
  c.addWire(T(u, 1), G);
  const sim = new Simulation(c);
  sim.h = 1e-7;
  const Rt = 10 + m.dcr + 0.001;
  const tau = m.L / Rt;
  sim.advance(tau);
  near(sim.result.comp.get(u.id).I, (1 / Rt) * (1 - Math.exp(-1)), 0.003, 'τ’da %63');
});

test('trimer: kapasite rotor konumuyla doğrusal; RC τ doğrular', () => {
  const at = (pos) => {
    const { c, P, G } = supply(5);
    const u = c.addComponent('trimcap', { range: 30, position: pos }, { x: 0, z: 0 });
    res(c, P, T(u, 0), 1e6);
    c.addWire(T(u, 1), G);
    const sim = new Simulation(c);
    sim.h = 2e-7;
    const C = sim.refresh().comp.get(u.id).C;
    return { C, sim, u };
  };
  near(at(0).C, 6.5, 1e-9);
  near(at(100).C, 30, 1e-9);
  near(at(50).C, 18.25, 1e-9);
  const { sim, u } = at(100);
  sim.advance(30e-6); // τ = 1 MΩ · 30 pF
  near(sim.result.comp.get(u.id).V, 5 * (1 - Math.exp(-1)), 0.12);
});

test('X2 kondansatör: 230 V 50 Hz’de 470 nF ≈ 34 mA RMS (I = 2πfCV); bacak aralığı kapasiteye göre', () => {
  const c = new Circuit();
  const ac = c.addComponent('acsource', { vrms: 230, freq: 50 }, { x: -20, z: 0 });
  const u = c.addComponent('x2cap', { capacitance: 0.47 }, { x: 0, z: 0 });
  res(c, T(ac, 0), T(u, 0), 100);
  c.addWire(T(u, 1), T(ac, 1));
  const sim = new Simulation(c);
  sim.advance(0.04); // geçici durum
  let pk = 0;
  for (let k = 0; k < 40; k++) {
    sim.advance(0.0005);
    pk = Math.max(pk, Math.abs(sim.result.comp.get(u.id).I));
  }
  near(pk / Math.SQRT2, 2 * Math.PI * 50 * 0.47e-6 * 230, 0.0025, 'RMS akım');
  assert.ok(!sim.result.warnings.some((w) => /275 V/.test(w)), '230 V uyarı vermez');
  const w = (cap) => {
    const t = localTerminals({ type: 'x2cap', props: { capacitance: cap } });
    return (t[1].x - t[0].x) * 5.08;
  };
  near(w(0.1), 10.16, 1e-6);
  near(w(0.47), 15.24, 1e-6);
  near(w(1), 22.86, 1e-6);
});

test('akım sınırlayıcı NTC 5D-9: soğukken 5 Ω, akımla kendini ısıtıp direnci düşer', () => {
  near(inrushR(25), 5, 1e-9);
  assert.ok(inrushR(0) > 10 && inrushR(140) < 0.4, 'B ≈ 3000 eğrisi');
  const { c, P, G } = supply(12);
  const u = c.addComponent('inrushntc', {}, { x: 0, z: 0 });
  res(c, P, T(u, 0), 6);
  c.addWire(T(u, 1), G);
  const sim = new Simulation(c);
  sim.advance(0.01);
  const cold = sim.result.comp.get(u.id);
  near(cold.R, 5, 0.05, 'soğuk direnç');
  near(cold.I, 12 / 11, 0.02, 'ilk akım');
  for (let k = 0; k < 8; k++) sim.advance(20);
  const hot = sim.result.comp.get(u.id);
  assert.ok(hot.R < 0.6, `sıcak direnç ${hot.R}`);
  assert.ok(hot.T > 100 && hot.T < 170, `disk sıcaklığı ${hot.T}`);
  assert.ok(hot.I > 1.85, `ısınınca akım ${hot.I}`);
});

test('termal sigorta: Tf altında iletir, Tf’de kalıcı açar, soğuyunca açık kalır', () => {
  const { c, P, G } = supply(12);
  const u = c.addComponent('thermalfuse', { temperature: 114 }, { x: 0, z: 0 });
  res(c, P, T(u, 0), 12);
  c.addWire(T(u, 1), G);
  const sim = new Simulation(c);
  sim.advance(0.1);
  near(sim.result.comp.get(u.id).I, 1, 0.01, '114 °C iletir');
  assert.ok(sim.result.warnings.some((w) => /Tf’ye yakın/.test(w)), 'Th uyarısı');
  u.props.temperature = 115;
  sim.changed();
  sim.advance(0.1);
  assert.equal(u.props.blown, true);
  u.props.temperature = 25;
  sim.changed();
  sim.advance(0.1);
  assert.equal(sim.result.comp.get(u.id).I, 0, 'soğuyunca da açık');
});

test('ortak mod bobini: fark modu akımı kaçak endüktansı, ortak mod akımı tam L’yi görür', () => {
  const run = (mode) => {
    const { c, P, G } = supply(1);
    const u = c.addComponent('cmchoke', { mh: 10 }, { x: 0, z: 0 });
    res(c, P, T(u, 0), 10);
    if (mode === 'dm') {
      // A1 → A2 → B2 → B1 → GND: akılar zıt
      c.addWire(T(u, 1), T(u, 3));
      c.addWire(T(u, 2), G);
    } else {
      // iki sargı paralel, aynı yönde
      c.addWire(T(u, 0), T(u, 2));
      c.addWire(T(u, 1), T(u, 3));
      c.addWire(T(u, 1), G);
    }
    const sim = new Simulation(c);
    sim.h = 1e-6;
    sim.advance(5e-5);
    return sim.result.comp.get(u.id);
  };
  const dm = run('dm');
  const cm = run('cm');
  // fark modu: Ldm = 2·L·(1 − k) = 0,2 mH, τ ≈ 20 µs → 50 µs’de son değerin > %85’i
  assert.ok(dm.idm > 0.085, `fark modu ${dm.idm}`);
  // ortak mod: L ≈ 10 mH → di/dt ≈ 1 V / 10 mH = 100 A/s → 50 µs’de ≈ 5 mA (toplam)
  near(cm.icm * 2, 0.005, 0.0006, 'ortak mod akımı');
  assert.ok(Math.abs(cm.idm) < 1e-4);
});

test('GDT: 90 V altında yalıtkan, 90 V’ta ateşler (ark ≈ 15 V), akım küçülünce söner', () => {
  const { c, P, G } = supply(80);
  const u = c.addComponent('gdt', {}, { x: 0, z: 0 });
  res(c, P, T(u, 0), 1000);
  c.addWire(T(u, 1), G);
  const sim = new Simulation(c);
  sim.advance(0.05);
  assert.equal(sim.result.comp.get(u.id).on, false);
  assert.ok(Math.abs(sim.result.comp.get(u.id).I) < 1e-6);
  const s2 = supply(100);
  const g2 = s2.c.addComponent('gdt', {}, { x: 0, z: 0 });
  res(s2.c, s2.P, T(g2, 0), 1000);
  s2.c.addWire(T(g2, 1), s2.G);
  const sim2 = new Simulation(s2.c);
  sim2.advance(0.05);
  const r = sim2.result.comp.get(g2.id);
  assert.equal(r.on, true);
  near(r.V, 15 + 0.5 * r.I, 0.05, 'ark gerilimi');
  near(r.I, (100 - 15) / 1000.5, 0.002, 'ark akımı');
  // akım tutma değerinin altına inince söner
  s2.bat.props.voltage = 20; // (20 − 15) / 1 kΩ = 5 mA < 20 mA
  sim2.changed();
  sim2.advance(0.05);
  assert.equal(sim2.result.comp.get(g2.id).on, false);
});

// ---------------------------------------------------------------- yarı iletkenler

test('IGBT IRG4BC30U: VGE = 15 V, IC = 12 A’de VCE(on) ≈ 1,95 V; VGE = 0’da kesim; ters akım yok', () => {
  const on = (vge, vcc = 24, R = (24 - 1.95) / 12) => {
    const { c, P, G } = supply(vcc);
    const q = c.addComponent('igbt', {}, { x: 0, z: 0 });
    c.addWire(supply2(c, G, vge), T(q, 0));
    res(c, P, T(q, 1), R);
    c.addWire(T(q, 2), G);
    return c.solve().comp.get(q.id);
  };
  const r = on(15);
  near(r.I, 12, 0.3, 'IC');
  near(r.V, 1.95, 0.15, 'VCE(on)');
  assert.ok(Math.abs(on(0).I) < 1e-6, 'kesim');
  // eşik (3 – 6 V) altında iletmez
  assert.ok(Math.abs(on(3).I) < 1e-6, 'VGE = 3 V');
  // ters yönde (E +, C −) gövde diyotu yok
  const { c, P, G } = supply(5);
  const q = c.addComponent('igbt', {}, { x: 0, z: 0 });
  c.addWire(supply2(c, G, 15), T(q, 0));
  res(c, P, T(q, 2), 10);
  c.addWire(T(q, 1), G);
  assert.ok(Math.abs(c.solve().comp.get(q.id).I) < 1e-4, 'ters akım');
});

test('2N3055: IC ≈ 4 A’de hFE 20 – 70 ve VBE(on) ≤ 1,5 V; 4 A / 0,4 A’de VCE(sat) ≤ 1,1 V', () => {
  // aktif: VCE = 4 V, IB ≈ 0,1 A
  {
    const { c, P, G } = supply(4);
    const q = c.addComponent('q2n3055', {}, { x: 0, z: 0 });
    res(c, supply2(c, G, 10), T(q, 0), 87);
    c.addWire(T(q, 1), G);
    c.addWire(P, T(q, 2));
    const r = c.solve().comp.get(q.id);
    assert.ok(r.I > 3 && r.I < 5, `IC ${r.I}`);
    assert.ok(r.hfe >= 20 && r.hfe <= 70, `hFE ${r.hfe}`);
    assert.ok(r.vbe <= 1.5 && r.vbe > 0.9, `VBE ${r.vbe}`);
    assert.equal(r.region, 'aktif');
  }
  // doyum
  {
    const { c, P, G } = supply(12);
    const q = c.addComponent('q2n3055', {}, { x: 0, z: 0 });
    res(c, supply2(c, G, 10), T(q, 0), 8.7 / 0.4);
    c.addWire(T(q, 1), G);
    res(c, P, T(q, 2), 11 / 4);
    const r = c.solve().comp.get(q.id);
    near(r.I, 4, 0.2, 'IC');
    assert.ok(r.V <= 1.1, `VCE(sat) ${r.V}`);
    assert.equal(r.region, 'doyum');
  }
});

test('TIP125 (PNP Darlington): 3 A’de hFE ≥ 1000, VEB(on) ≤ 2,5 V; 3 A / 12 mA’de VCE(sat) ≤ 2 V', () => {
  {
    // VEC = 3 V: emiter 12 V, kollektör 9 V kaynağa
    const { c, P, G } = supply(12);
    const q = c.addComponent('tip125', {}, { x: 0, z: 0 });
    c.addWire(P, T(q, 2));
    c.addWire(T(q, 1), supply2(c, G, 9));
    res(c, T(q, 0), G, 8000);
    const r = c.solve().comp.get(q.id);
    assert.ok(r.I > 2.5 && r.I < 4, `IC ${r.I}`);
    assert.ok(r.hfe >= 1000, `hFE ${r.hfe}`);
    assert.ok(r.veb <= 2.5 && r.veb > 1.2, `VEB ${r.veb}`);
  }
  {
    // high-side yük: 12 V, 3,3 Ω (≈ 3 A), IB ≈ 12 mA
    const { c, P, G } = supply(12);
    const q = c.addComponent('tip125', {}, { x: 0, z: 0 });
    c.addWire(P, T(q, 2));
    res(c, T(q, 1), G, 3.3);
    res(c, T(q, 0), G, 10 / 0.012);
    const r = c.solve().comp.get(q.id);
    near(r.Ib, 0.012, 0.0015, 'IB');
    assert.ok(r.I > 2.9, `IC ${r.I}`);
    assert.ok(r.V <= 2, `VCE(sat) ${r.V}`);
  }
  {
    // baz emitere bağlı → kesim
    const { c, P, G } = supply(12);
    const q = c.addComponent('tip125', {}, { x: 0, z: 0 });
    c.addWire(P, T(q, 2));
    c.addWire(P, T(q, 0));
    res(c, T(q, 1), G, 10);
    assert.ok(Math.abs(c.solve().comp.get(q.id).I) < 1e-6);
  }
});

test('4N35: IF = 10 mA, VCE = 10 V’ta CTR ≥ %100; B–E direnci kazancı düşürür; giriş–çıkış yalıtımlı', () => {
  const run = (rbe, ifOn = true) => {
    const { c, P, G } = supply(5);
    const u = c.addComponent('opto4n35', {}, { x: 0, z: 0 });
    if (ifOn) res(c, P, T(u, 0), (5 - 1.22) / 0.01);
    c.addWire(T(u, 1), G);
    // çıkış ayrı (yalıtılmış) 10 V kaynağa
    const out = supply(10, c);
    c.addWire(T(u, 4), out.P);
    c.addWire(T(u, 3), out.G);
    if (rbe) res(c, T(u, 5), out.G, rbe);
    return c.solve().comp.get(u.id);
  };
  const r = run(0);
  near(r.If, 0.01, 0.0005, 'IF');
  assert.ok(r.ctr >= 1, `CTR ${r.ctr}`);
  assert.ok(run(1e6).ctr > 0.9 * r.ctr * 0.8, '1 MΩ az etkiler');
  assert.ok(run(10000).ctr < 0.1, '10 kΩ B–E kazancı çökertir');
  assert.ok(Math.abs(run(0, false).I) < 1e-6, 'LED sönükken çıkış kapalı');
});

test('UJT 2N2646: Vp ≈ η·VBB + 0,5 V’ta ateşler, RBB ≈ 7 kΩ; RC gevşemeli osilatör çalışır', () => {
  // RBB: emiter boşta, B2–B1 arası 10 V
  {
    const { c, P, G } = supply(10);
    const u = c.addComponent('ujt', {}, { x: 0, z: 0 });
    c.addWire(P, T(u, 2));
    c.addWire(T(u, 1), G);
    const r = c.solve().comp.get(u.id);
    near(10 / r.ib2, 7000, 50, 'RBB');
  }
  const fire = (ve) => {
    const { c, P, G } = supply(10);
    const u = c.addComponent('ujt', {}, { x: 0, z: 0 });
    c.addWire(P, T(u, 2));
    c.addWire(T(u, 1), G);
    res(c, supply2(c, G, ve), T(u, 0), 1000);
    return c.solve().comp.get(u.id);
  };
  assert.ok(fire(6.5).I < 5e-6, 'Vp altında Ie < Ip (5 µA)');
  const on = fire(9);
  assert.ok(on.on && on.I > 4e-3, `Vp üstünde iletir (${on.I})`);
  assert.ok(on.V < 4, `negatif direnç: emiter gerilimi çöker (${on.V})`);
  // osilatör: 12 V, 47 kΩ, 100 nF
  const { c, P, G } = supply(12);
  const u = c.addComponent('ujt', {}, { x: 0, z: 0 });
  res(c, P, T(u, 2), 470);
  res(c, T(u, 1), G, 47);
  const cap = c.addComponent('capacitor', { capacitance: 0.1 }, { x: 5, z: 5 });
  res(c, P, T(u, 0), 47000);
  c.addWire(T(u, 0), T(cap, 0));
  c.addWire(T(cap, 1), G);
  const sim = new Simulation(c);
  sim.h = 2e-6;
  const vs = [];
  for (let k = 0; k < 400; k++) {
    sim.advance(5e-5);
    vs.push(sim.result.comp.get(cap.id).V);
  }
  const tail = vs.slice(120);
  assert.ok(Math.max(...tail) > 7 && Math.max(...tail) < 9, `tepe ${Math.max(...tail)}`);
  assert.ok(Math.min(...tail) < 4.5, `vadi ${Math.min(...tail)}`);
  let falls = 0;
  for (let k = 121; k < vs.length; k++) if (vs[k - 1] > 6 && vs[k] < 5) falls++;
  // 14 ms’de ≈ 3 – 5 boşalma (f ≈ 200 – 300 Hz)
  assert.ok(falls >= 2 && falls <= 6, `boşalma sayısı ${falls}`);
});

test('PUT 2N6027: anot kapıdan ≈ 0,7 V yükseğe çıkınca mandallanır, Iv altında söner', () => {
  const build = (va) => {
    const { c, P, G } = supply(10);
    const u = c.addComponent('put', {}, { x: 0, z: 0 });
    // kapı bölücüsü 10 k / 10 k (VG = 5 V, RG = 5 kΩ)
    res(c, P, T(u, 1), 10000);
    res(c, T(u, 1), G, 10000);
    const sa = supply(va, c);
    c.addWire(sa.G, G);
    res(c, sa.P, T(u, 0), 10000);
    res(c, T(u, 2), G, 100);
    return { c, u, sa };
  };
  const off = build(5.3);
  const s1 = new Simulation(off.c);
  s1.advance(0.01);
  assert.equal(s1.result.comp.get(off.u.id).on, false, 'VA − VG = 0,3 V: kapalı');
  const on = build(6.5);
  const s2 = new Simulation(on.c);
  s2.advance(0.01);
  const r = s2.result.comp.get(on.u.id);
  assert.equal(r.on, true, 'VA − VG > 0,7 V: iletir');
  assert.ok(r.V < 1.2, `iletimde A–K ${r.V}`);
  // anot gerilimi kapı altına inse de (mandal) iletimde kalır
  on.sa.bat.props.voltage = 3;
  s2.changed();
  s2.advance(0.01);
  assert.equal(s2.result.comp.get(on.u.id).on, true, 'mandal: 0,22 mA > Iv');
  on.sa.bat.props.voltage = 0.8; // (0,8 − ~0,45) / 10 kΩ ≈ 35 µA
  s2.changed();
  s2.advance(0.01);
  assert.equal(s2.result.comp.get(on.u.id).on, false, 'Iv (70 µA) altında söner');
});
