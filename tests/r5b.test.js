import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Circuit } from '../src/circuit.js';
import { Simulation } from '../src/sim/simulation.js';
import { PARTS as R5B } from '../src/parts/r5b.js';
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
let zs = 0;
const add = (c, type, props = {}) => c.addComponent(type, props, { x: 40 + (zs % 7) * 4, z: 20 + (zs++ % 11) * 3 });
const T2 = (r, k) => ({ id: r.id, t: k });

function supply(V = 5) {
  const c = new Circuit();
  const bat = c.addComponent('battery', { voltage: V, internalR: 0.01 }, { x: -20, z: 0 });
  return { c, bat, P: { id: bat.id, t: 0 }, G: { id: bat.id, t: 1 } };
}
/** ±V simetrik besleme: P (+V), G (0), N (−V) */
function dual(V = 12) {
  const c = new Circuit();
  const a = c.addComponent('battery', { voltage: V, internalR: 0.01 }, { x: -20, z: 0 });
  const b = c.addComponent('battery', { voltage: V, internalR: 0.01 }, { x: -20, z: 8 });
  c.addWire(T2(a, 1), T2(b, 0));
  return { c, P: T2(a, 0), G: T2(a, 1), N: T2(b, 1) };
}
/** Bir düğüme göre küçük gerilim kaynağı: dönüş + ucu */
function vsrc(c, ref, V) {
  const b = add(c, 'battery', { voltage: V, internalR: 0.001 });
  c.addWire(T2(b, 1), ref);
  return T2(b, 0);
}
function load(c, from, to, R = 10000) {
  const r = add(c, 'resistor', { resistance: R });
  c.addWire(from, T2(r, 0));
  c.addWire(T2(r, 1), to);
  return r;
}
const vOf = (res, r) => res.comp.get(r.id).V;
function withUno(code, type) {
  const c = new Circuit();
  const uno = c.addComponent('uno', { code }, { x: 0, z: 10 });
  const u = c.addComponent(type, {}, { x: 0, z: 0 });
  return { c, uno, u, U: (n) => pin(c, uno, n), T: (n) => pin(c, u, n) };
}
function run(c, s = 0.1) {
  const sim = new Simulation(c);
  for (let k = 0; k < Math.round(s * 60); k++) sim.advance(1 / 60);
  return sim;
}
const bits = (sim, loads, th = 2.5) => loads.reduce((a, l, i) => a | ((sim.result.comp.get(l.id).V > th ? 1 : 0) << i), 0);

test('r5b: 17 parça; bilgi kartı, fiyat, İngilizce ad, simge, kart pinleri tüm terminalleri açıklar', async () => {
  const { GLYPHS } = await import('../src/parts/r5b.js');
  assert.equal(R5B.length, 17);
  for (const def of R5B) {
    const ds = datasheetOf(def.type);
    assert.ok(ds?.pins, `${def.type}: bilgi kartı/pinler`);
    for (const t of def.terminals) assert.ok(ds.pins[t.name], `${def.type}: ${t.name} pini açıklanmamış`);
    assert.ok(Number.isFinite(PRICES[def.type]), `${def.type}: fiyat`);
    assert.ok(partNameEn(def.type), `${def.type}: İngilizce ad`);
    assert.ok(GLYPHS[def.type], `${def.type}: simge`);
    assert.equal(def.category, 'Entegre');
    assert.equal(new Set(def.terminals.map((t) => t.name)).size, def.terminals.length, `${def.type}: yinelenen pin adı`);
  }
});

test('r5b: her parça beslenince çözüm hatasız', () => {
  for (const def of R5B) {
    const { c, P, G } = supply(9);
    const u = c.addComponent(def.type, {}, { x: 0, z: 0 });
    const n = localTerminals(u).length;
    const r = add(c, 'resistor', { resistance: 1000 });
    c.addWire(P, T2(r, 0));
    c.addWire(T2(r, 1), { id: u.id, t: 0 });
    c.addWire(G, { id: u.id, t: n - 1 });
    const res = c.solve();
    assert.ok(res.comp.get(u.id), `${def.type}: sonuç yok`);
    assert.ok(!res.warnings.some((w) => /çözülemedi/.test(w)), `${def.type}: ${res.warnings.join(' | ')}`);
  }
});

// ---------------------------------------------------------------- sayısal

for (const [clocks, want, rco] of [[6, 15, 1], [7, 0, 0], [3, 12, 0]]) {
  test(`74HC161: LOAD̅ ile 9 yüklenir, ${clocks} saatle ${want} (RCO ${rco})`, () => {
    const code = `
void pulse() { digitalWrite(2, HIGH); digitalWrite(2, LOW); }
void setup() { pinMode(2, OUTPUT); pinMode(3, OUTPUT); digitalWrite(2, LOW);
  digitalWrite(3, LOW); pulse(); digitalWrite(3, HIGH);
  for (int i = 0; i < ${clocks}; i++) pulse(); }
void loop() { delay(10); }`;
    const { c, U, T } = withUno(code, 'hc161');
    c.addWire(U('5V'), T('VCC'));
    c.addWire(U('GND'), T('GND'));
    c.addWire(U('2'), T('CLK'));
    c.addWire(U('3'), T('LOAD̅'));
    for (const n of ['CLR̅', 'ENP', 'ENT', 'A', 'D']) c.addWire(U('5V'), T(n));
    for (const n of ['B', 'C']) c.addWire(U('GND'), T(n));
    const loads = ['QA', 'QB', 'QC', 'QD'].map((n) => load(c, T(n), U('GND'), 100000));
    const r = load(c, T('RCO'), U('GND'), 100000);
    const sim = run(c);
    assert.equal(bits(sim, loads), want);
    assert.equal(vOf(sim.result, r) > 2.5 ? 1 : 0, rco);
  });
}

test('74HC161: CLR̅ LOW sayıyı hemen sıfırlar; ENP LOW saymayı durdurur', () => {
  const code = `
void setup() { pinMode(2, OUTPUT); for (int i = 0; i < 5; i++) { digitalWrite(2, HIGH); digitalWrite(2, LOW); } }
void loop() { delay(10); }`;
  for (const [clr, enp, want] of [[1, 1, 5], [1, 0, 0], [0, 1, 0]]) {
    const { c, U, T } = withUno(code, 'hc161');
    c.addWire(U('5V'), T('VCC'));
    c.addWire(U('GND'), T('GND'));
    c.addWire(U('2'), T('CLK'));
    c.addWire(clr ? U('5V') : U('GND'), T('CLR̅'));
    c.addWire(enp ? U('5V') : U('GND'), T('ENP'));
    for (const n of ['LOAD̅', 'ENT']) c.addWire(U('5V'), T(n));
    for (const n of ['A', 'B', 'C', 'D']) c.addWire(U('GND'), T(n));
    const loads = ['QA', 'QB', 'QC', 'QD'].map((n) => load(c, T(n), U('GND'), 100000));
    assert.equal(bits(run(c), loads), want, `CLR̅=${clr} ENP=${enp}`);
  }
});

test('74HC164 + Arduino shiftOut: 0xB2 → QH…QA = 1011 0010; A·B veri kapısı', () => {
  for (const [bHigh, want] of [[1, 0xb2], [0, 0]]) {
    const code = `
void setup() { pinMode(2, OUTPUT); pinMode(3, OUTPUT); shiftOut(2, 3, MSBFIRST, 0xB2); }
void loop() { delay(10); }`;
    const { c, U, T } = withUno(code, 'hc164');
    c.addWire(U('5V'), T('VCC'));
    c.addWire(U('GND'), T('GND'));
    c.addWire(U('2'), T('A'));
    c.addWire(bHigh ? U('5V') : U('GND'), T('B'));
    c.addWire(U('3'), T('CLK'));
    c.addWire(U('5V'), T('CLR̅'));
    const loads = ['QA', 'QB', 'QC', 'QD', 'QE', 'QF', 'QG', 'QH'].map((n) => load(c, T(n), U('GND'), 100000));
    assert.equal(bits(run(c), loads), want, `B=${bHigh}`);
  }
});

test('74HC245: DIR HIGH → A’dan B’ye, DIR LOW → B’den A’ya; OE̅ HIGH → iki yan da yüksek empedans', () => {
  for (const [dir, oe] of [[1, 0], [0, 0], [1, 1]]) {
    const { c, P, G } = supply(5);
    const u = add(c, 'hc245');
    const T = (n) => pin(c, u, n);
    c.addWire(P, T('VCC'));
    c.addWire(G, T('GND'));
    c.addWire(dir ? P : G, T('DIR'));
    c.addWire(oe ? P : G, T('OE̅'));
    const pattern = 0b10100110;
    const src = dir ? 'A' : 'B';
    const dst = dir ? 'B' : 'A';
    for (let i = 0; i < 8; i++) c.addWire((pattern >> i) & 1 ? P : G, T(`${src}${i + 1}`));
    const loads = Array.from({ length: 8 }, (_, i) => load(c, T(`${dst}${i + 1}`), G, 1000));
    const r = c.solve();
    const got = loads.reduce((a, l, i) => a | ((vOf(r, l) > 4.5 ? 1 : 0) << i), 0);
    if (oe) loads.forEach((l) => assert.ok(Math.abs(vOf(r, l)) < 0.01, 'OE̅ HIGH: çıkış sürülmemeli'));
    else assert.equal(got, pattern, `DIR=${dir}`);
    // yol sürücüsü: 1 kΩ yükte (5 mA) HIGH ≥ 4,8 V
    if (!oe) loads.forEach((l, i) => (pattern >> i) & 1 && assert.ok(vOf(r, l) > 4.8));
  }
});

test('74HC125: iki tampon aynı hatta — yalnız OE̅ LOW olan sürer; hiçbiri sürmezse hat pull-down ile 0', () => {
  for (const [oe1, oe2, want] of [[0, 1, 5], [1, 0, 0], [1, 1, 0]]) {
    const { c, P, G } = supply(5);
    const u = add(c, 'hc125');
    const T = (n) => pin(c, u, n);
    c.addWire(P, T('VCC'));
    c.addWire(G, T('GND'));
    c.addWire(P, T('1A'));
    c.addWire(G, T('2A'));
    c.addWire(oe1 ? P : G, T('1OE̅'));
    c.addWire(oe2 ? P : G, T('2OE̅'));
    c.addWire(T('1Y'), T('2Y'));
    for (const n of ['3OE̅', '4OE̅']) c.addWire(P, T(n));
    for (const n of ['3A', '4A']) c.addWire(G, T(n));
    const bus = load(c, T('1Y'), G, 10000);
    near(vOf(c.solve(), bus), want, 0.05, `OE̅1=${oe1} OE̅2=${oe2}`);
  }
});

test('74HC574: CLK kenarında 1D…8D yakalanır, sonra D değişse de tutulur; OE̅ HIGH çıkışı bırakır', () => {
  for (const oe of [0, 1]) {
    const code = `
void setup() { for (int p = 2; p <= 11; p++) pinMode(p, OUTPUT);
  digitalWrite(11, ${oe ? 'HIGH' : 'LOW'});
  byte v = 0x5A;
  for (int i = 0; i < 8; i++) digitalWrite(2 + i, (v >> i) & 1);
  digitalWrite(10, HIGH); digitalWrite(10, LOW);
  for (int i = 0; i < 8; i++) digitalWrite(2 + i, HIGH); }
void loop() { delay(10); }`;
    const { c, U, T } = withUno(code, 'hc574');
    c.addWire(U('5V'), T('VCC'));
    c.addWire(U('GND'), T('GND'));
    for (let i = 0; i < 8; i++) c.addWire(U(String(2 + i)), T(`${i + 1}D`));
    c.addWire(U('10'), T('CLK'));
    c.addWire(U('11'), T('OE̅'));
    const loads = Array.from({ length: 8 }, (_, i) => load(c, T(`${i + 1}Q`), U('GND'), 10000));
    assert.equal(bits(run(c), loads), oe ? 0 : 0x5a, `OE̅=${oe}`);
  }
});

test('CD4060: RC osilatör f ≈ 1/(2,2·Rt·Ct); Q4 = f/16; MR HIGH sıfırlar', () => {
  const { c, P, G } = supply(9);
  const u = add(c, 'cd4060');
  const T = (n) => pin(c, u, n);
  c.addWire(P, T('VDD'));
  c.addWire(G, T('VSS'));
  c.addWire(G, T('MR'));
  // ortak düğüm X: Rt → RTC, Ct → CTC, Rs → RS
  const rt = add(c, 'resistor', { resistance: 100000 });
  c.addWire(T('RTC'), T2(rt, 0));
  const X = T2(rt, 1);
  const cap = add(c, 'capacitor', { capacitance: 0.1 });
  c.addWire(T('CTC'), T2(cap, 0));
  c.addWire(T2(cap, 1), X);
  const rs = add(c, 'resistor', { resistance: 1e6 });
  c.addWire(X, T2(rs, 0));
  c.addWire(T2(rs, 1), T('RS'));
  const q4 = load(c, T('Q4'), G, 100000);
  const sim = new Simulation(c);
  for (let k = 0; k < 60; k++) sim.advance(1 / 60);
  const n0 = sim.states.get(u.id).n;
  for (let k = 0; k < 120; k++) sim.advance(1 / 60);
  const f = (sim.states.get(u.id).n - n0) / 2;
  near(f, 1 / (2.2 * 100000 * 0.1e-6), 4.5, 'osilatör frekansı');
  // Q4: sayının 4. biti
  assert.equal(vOf(sim.result, q4) > 4.5 ? 1 : 0, (sim.states.get(u.id).n >> 3) & 1);
  // MR HIGH
  const s2 = supply(9);
  const u2 = add(s2.c, 'cd4060');
  s2.c.addWire(s2.P, pin(s2.c, u2, 'VDD'));
  s2.c.addWire(s2.G, pin(s2.c, u2, 'VSS'));
  s2.c.addWire(s2.P, pin(s2.c, u2, 'MR'));
  s2.c.addWire(s2.G, pin(s2.c, u2, 'RS'));
  const l2 = load(s2.c, pin(s2.c, u2, 'Q14'), s2.G);
  assert.ok(vOf(s2.c.solve(), l2) < 0.05);
});

test('CD4060: Arduino 1000 düşen kenar → Q4…Q10 = 1000’in ikili hali', () => {
  const code = `
void setup() { pinMode(2, OUTPUT); for (int i = 0; i < 1000; i++) { digitalWrite(2, HIGH); digitalWrite(2, LOW); } }
void loop() { delay(10); }`;
  const { c, U, T } = withUno(code, 'cd4060');
  c.addWire(U('5V'), T('VDD'));
  c.addWire(U('GND'), T('VSS'));
  c.addWire(U('GND'), T('MR'));
  c.addWire(U('2'), T('RS'));
  const loads = ['Q4', 'Q5', 'Q6', 'Q7', 'Q8', 'Q9', 'Q10'].map((n) => load(c, T(n), U('GND'), 100000));
  assert.equal(bits(run(c), loads), 1000 >> 3);
});

test('CD4026: sayıcı + kod çözücü — 7 darbe → “7” (a, b, c), CO LOW; 13 darbe → “3”, CO HIGH; DEI LOW söndürür', () => {
  for (const [pulses, digit, dei] of [[7, 7, 1], [13, 3, 1], [6, 6, 1], [8, 8, 0]]) {
    const code = `
void setup() { pinMode(2, OUTPUT); for (int i = 0; i < ${pulses}; i++) { digitalWrite(2, HIGH); digitalWrite(2, LOW); } }
void loop() { delay(10); }`;
    const { c, U, T } = withUno(code, 'cd4026');
    c.addWire(U('5V'), T('VDD'));
    c.addWire(U('GND'), T('VSS'));
    c.addWire(U('2'), T('CLK'));
    c.addWire(U('GND'), T('CLK INH'));
    c.addWire(U('GND'), T('RESET'));
    c.addWire(dei ? U('5V') : U('GND'), T('DEI'));
    const segs = ['a', 'b', 'c', 'd', 'e', 'f', 'g'].map((n) => load(c, T(n), U('GND'), 100000));
    const co = load(c, T('CO'), U('GND'), 100000);
    const ucs = load(c, T('UCS'), U('GND'), 100000);
    const sim = run(c);
    const font = ['1111110', '0110000', '1101101', '1111001', '0110011', '1011011', '1011111', '1110000', '1111111', '1111011'];
    const want = dei ? font[digit] : '0000000';
    assert.equal(segs.map((l) => (vOf(sim.result, l) > 2.5 ? '1' : '0')).join(''), want, `${pulses} darbe`);
    assert.equal(vOf(sim.result, co) > 2.5 ? 1 : 0, digit < 5 ? 1 : 0, 'CO');
    assert.equal(vOf(sim.result, ucs) > 2.5 ? '1' : '0', font[digit][2], 'UCS (geçitsiz c)');
  }
});

test('CD4013: Q̅→D bağlı T flip-flop frekansı ikiye böler; SET/RESET asenkron ve aktif yüksek', () => {
  for (const pulses of [5, 6]) {
    const code = `
void setup() { pinMode(2, OUTPUT); for (int i = 0; i < ${pulses}; i++) { digitalWrite(2, HIGH); digitalWrite(2, LOW); } }
void loop() { delay(10); }`;
    const { c, U, T } = withUno(code, 'cd4013');
    c.addWire(U('5V'), T('VDD'));
    c.addWire(U('GND'), T('VSS'));
    c.addWire(U('2'), T('CLK1'));
    c.addWire(T('Q̅1'), T('D1'));
    for (const n of ['SET1', 'RESET1', 'SET2', 'RESET2', 'CLK2', 'D2']) c.addWire(U('GND'), T(n));
    const q = load(c, T('Q1'), U('GND'), 100000);
    assert.equal(vOf(run(c).result, q) > 2.5 ? 1 : 0, pulses % 2, `${pulses} darbe`);
  }
  for (const [s, r, q, nq] of [[1, 0, 1, 0], [0, 1, 0, 1], [1, 1, 1, 1]]) {
    const { c, P, G } = supply(10);
    const u = add(c, 'cd4013');
    const T = (n) => pin(c, u, n);
    c.addWire(P, T('VDD'));
    c.addWire(G, T('VSS'));
    c.addWire(s ? P : G, T('SET2'));
    c.addWire(r ? P : G, T('RESET2'));
    for (const n of ['CLK2', 'D2', 'CLK1', 'D1', 'SET1', 'RESET1']) c.addWire(G, T(n));
    const lq = load(c, T('Q2'), G, 100000);
    const lnq = load(c, T('Q̅2'), G, 100000);
    const res = c.solve();
    assert.equal(vOf(res, lq) > 9 ? 1 : 0, q, `S=${s} R=${r} Q`);
    assert.equal(vOf(res, lnq) > 9 ? 1 : 0, nq, `S=${s} R=${r} Q̅`);
  }
});

// ---------------------------------------------------------------- analog

test('LM311: eşik IN− = 6 V; IN+ 5,9 V → çıkış LOW (< 0,4 V), 6,1 V → HIGH; ±12 V’ta emetör GND ile 5 V mantık çıkışı', () => {
  for (const [vin, hi] of [[5.9, 0], [6.1, 1]]) {
    const { c, P, G } = supply(12);
    const u = add(c, 'lm311');
    const T = (n) => pin(c, u, n);
    c.addWire(P, T('V+'));
    c.addWire(G, T('V−'));
    c.addWire(G, T('GND'));
    const a = load(c, P, T('IN−'), 10000);
    load(c, T('IN−'), G, 10000);
    c.addWire(vsrc(c, G, vin), T('IN+'));
    const pu = load(c, P, T('OUT'), 1000);
    const res = c.solve();
    const vo = 12 - vOf(res, pu);
    if (hi) assert.ok(vo > 11.9, `IN+=${vin}: ${vo}`);
    else assert.ok(vo < 0.4, `IN+=${vin}: ${vo}`);
    assert.ok(a);
  }
  for (const [vin, hi] of [[-3, 0], [3, 1]]) {
    const { c, P, G, N } = dual(12);
    const u = add(c, 'lm311');
    const T = (n) => pin(c, u, n);
    c.addWire(P, T('V+'));
    c.addWire(N, T('V−'));
    c.addWire(G, T('GND'));
    c.addWire(G, T('IN−'));
    c.addWire(vsrc(c, G, vin), T('IN+'));
    const logic = vsrc(c, G, 5);
    const pu = load(c, logic, T('OUT'), 4700);
    const vo = 5 - vOf(c.solve(), pu);
    if (hi) near(vo, 5, 0.05);
    else assert.ok(vo < 0.3 && vo > -0.05, `çıkış ${vo}`);
  }
});

test('NE5532: ±15 V, eviren ×−10 600 Ω yükü sürer; ±15 V’ta çıkış ≈ ±13 V’ta doyar', () => {
  for (const [vin, want] of [[0.5, -5], [-1, 10], [2, -13.2]]) {
    const { c, P, G, N } = dual(15);
    const u = add(c, 'ne5532');
    const T = (n) => pin(c, u, n);
    c.addWire(P, T('V+'));
    c.addWire(N, T('V−'));
    c.addWire(G, T('IN1+'));
    load(c, vsrc(c, G, vin), T('IN1−'), 1000);
    load(c, T('IN1−'), T('OUT1'), 10000);
    const rl = load(c, T('OUT1'), G, 600);
    // ikinci yarı izleyici
    c.addWire(T('OUT2'), T('IN2−'));
    c.addWire(G, T('IN2+'));
    near(vOf(c.solve(), rl), want, Math.abs(want) > 12 ? 0.4 : 0.03, `Vin=${vin}`);
  }
});

test('CA3140: tek 9 V beslemede 0,2 V izlenir (negatif raya yakın), 10 MΩ kaynak direnci hata yaratmaz; tepe ≈ V+ − 2,5 V', () => {
  for (const [vin, want, tol] of [[0.2, 0.2, 0.005], [3, 3, 0.005], [8, 6.5, 0.1]]) {
    const { c, P, G } = supply(9);
    const u = add(c, 'ca3140');
    const T = (n) => pin(c, u, n);
    c.addWire(P, T('V+'));
    c.addWire(G, T('V−'));
    load(c, vsrc(c, G, vin), T('IN+'), 10e6);
    c.addWire(T('OUT'), T('IN−'));
    const rl = load(c, T('OUT'), G, 10000);
    near(vOf(c.solve(), rl), want, tol, `Vin=${vin}`);
  }
});

test('INA128: G = 1 + 50 kΩ/RG — 10 mV fark × 101 (RG 500 Ω) = 1,01 V; RG yokken G = 1; ortak mod bastırılır', () => {
  for (const [rg, vcm, vd, want] of [[500, 2.5, 0.01, 1.01], [null, 2.5, 0.01, 0.01], [500, 5, 0, 0], [5000, -3, 0.05, 0.55]]) {
    const { c, P, G, N } = dual(12);
    const u = add(c, 'ina128');
    const T = (n) => pin(c, u, n);
    c.addWire(P, T('V+'));
    c.addWire(N, T('V−'));
    c.addWire(G, T('REF'));
    const cm = vsrc(c, G, vcm);
    c.addWire(cm, T('V−IN'));
    c.addWire(vd ? vsrc(c, cm, vd) : cm, T('V+IN'));
    if (rg) load(c, T('RG'), T('RG′'), rg);
    const rl = load(c, T('VO'), G, 10000);
    const res = c.solve();
    near(vOf(res, rl), want, Math.max(0.002, Math.abs(want) * 0.01), `RG=${rg} Vcm=${vcm}`);
  }
});

test('TDA2030A: ±12 V, 22 kΩ/680 Ω evirmeyen (×33,4) — 0,1 V → 3,34 V, 8 Ω’da 0,42 A; büyük girişte ≈ ±10,4 V doyum', () => {
  for (const [vin, want, tol] of [[0.1, 3.335, 0.05], [-0.05, -1.668, 0.03], [1, 10.4, 0.25]]) {
    const { c, P, G, N } = dual(12);
    const u = add(c, 'tda2030');
    const T = (n) => pin(c, u, n);
    c.addWire(P, T('+VS'));
    c.addWire(N, T('−VS'));
    c.addWire(vsrc(c, G, vin), T('IN+'));
    load(c, T('OUT'), T('IN−'), 22000);
    load(c, T('IN−'), G, 680);
    const spk = load(c, T('OUT'), G, 8);
    const res = c.solve();
    near(vOf(res, spk), want, tol, `Vin=${vin}`);
    if (vin === 0.1) near(res.comp.get(spk.id).I, want / 8, 0.01);
  }
});

test('LM334: RSET 68 Ω → ≈ 1 mA; besleme 5 V’tan 24 V’a çıkınca akım %1’den az değişir', () => {
  const Is = [];
  for (const V of [5, 12, 24]) {
    const { c, P, G } = supply(V);
    const u = add(c, 'lm334');
    const T = (n) => pin(c, u, n);
    c.addWire(P, T('V+'));
    load(c, T('R'), T('V−'), 68);
    const rl = load(c, T('V−'), G, 1000);
    const res = c.solve();
    Is.push(res.comp.get(rl.id).I);
  }
  near(Is[0], 0.0677 / 68, 0.00003, 'ISET');
  assert.ok(Math.abs(Is[2] - Is[0]) / Is[0] < 0.01, Is.join(' '));
  // uyum gerilimi yetmezse akım düşer
  const { c, P, G } = supply(1.5);
  const u = add(c, 'lm334');
  c.addWire(P, pin(c, u, 'V+'));
  load(c, pin(c, u, 'R'), pin(c, u, 'V−'), 68);
  const rl = load(c, pin(c, u, 'V−'), G, 1000);
  const res = c.solve();
  assert.ok(res.comp.get(rl.id).I < 0.0008);
  assert.ok(res.warnings.some((w) => /en az ~1 V/.test(w)));
});

test('LM385-1.2: 9 V / 47 kΩ (≈ 165 µA) ve 1 kΩ (≈ 7,8 mA) ile 1,235 V; az akımda uyarı', () => {
  for (const [R, tol] of [[47000, 0.004], [1000, 0.008]]) {
    const { c, P, G } = supply(9);
    const u = add(c, 'lm385');
    const T = (n) => pin(c, u, n);
    load(c, P, T('KATOT'), R);
    c.addWire(T('ANOT'), G);
    const res = c.solve();
    near(res.comp.get(u.id).V, 1.235, tol, `R=${R}`);
  }
  const { c, P, G } = supply(1.5);
  const u = add(c, 'lm385');
  load(c, P, pin(c, u, 'KATOT'), 100000);
  c.addWire(pin(c, u, 'ANOT'), G);
  const res = c.solve();
  assert.ok(res.warnings.some((w) => /15 µA/.test(w)), res.warnings.join(' | '));
});

test('ULN2803A: 8 kanal — giriş deseni çıkışlarda tersine; açık kanalda VCE(sat) < 1,2 V @ 100 mA', () => {
  const { c, P, G } = supply(12);
  const u = add(c, 'uln2803');
  const T = (n) => pin(c, u, n);
  c.addWire(G, T('GND'));
  c.addWire(P, T('COM'));
  const five = vsrc(c, G, 5);
  const pattern = 0b11001010;
  const loads = [];
  for (let i = 1; i <= 8; i++) {
    c.addWire((pattern >> (i - 1)) & 1 ? five : G, T(`${i}B`));
    loads.push(load(c, P, T(`${i}C`), 120));
  }
  const res = c.solve();
  loads.forEach((l, i) => {
    const vce = 12 - vOf(res, l);
    if ((pattern >> i) & 1) assert.ok(vce < 1.2 && vce > 0.7, `kanal ${i + 1} açık: VCE ${vce}`);
    else assert.ok(vce > 11.9, `kanal ${i + 1} kapalı: ${vce}`);
  });
});

test('IR2110: HIN → HO = VB, LIN → LO = VCC; SD HIGH ikisini de kapatır; VCC 7 V’ta UVLO', () => {
  for (const [vcc, hin, lin, sd, ho, lo] of [[12, 1, 0, 0, 1, 0], [12, 0, 1, 0, 0, 1], [12, 1, 1, 1, 0, 0], [7, 1, 1, 0, 0, 0]]) {
    const { c, P, G } = supply(vcc);
    const u = add(c, 'ir2110');
    const T = (n) => pin(c, u, n);
    c.addWire(P, T('VCC'));
    c.addWire(G, T('COM'));
    c.addWire(G, T('VSS'));
    const five = vsrc(c, G, 5);
    c.addWire(five, T('VDD'));
    // yüzen üst taraf: VS = 24 V (köprü orta noktası), VB = VS + 12 V
    const vs = vsrc(c, G, 24);
    c.addWire(vs, T('VS'));
    c.addWire(vsrc(c, vs, 12), T('VB'));
    c.addWire(hin ? five : G, T('HIN'));
    c.addWire(lin ? five : G, T('LIN'));
    c.addWire(sd ? five : G, T('SD'));
    const lho = load(c, T('HO'), vs, 1000);
    const llo = load(c, T('LO'), G, 1000);
    const res = c.solve();
    near(vOf(res, lho), ho ? 12 : 0, 0.15, `HO (VCC=${vcc} HIN=${hin} SD=${sd})`);
    near(vOf(res, llo), lo ? vcc : 0, 0.15, `LO (VCC=${vcc} LIN=${lin} SD=${sd})`);
    if (vcc === 7) assert.ok(res.warnings.some((w) => /UVLO/.test(w)));
  }
});
