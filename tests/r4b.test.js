import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Circuit } from '../src/circuit.js';
import { Simulation } from '../src/sim/simulation.js';
import { PARTS as R4B } from '../src/parts/r4b.js';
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

function supply(V = 5) {
  const c = new Circuit();
  const bat = c.addComponent('battery', { voltage: V, internalR: 0.01 }, { x: -20, z: 0 });
  return { c, bat, P: { id: bat.id, t: 0 }, G: { id: bat.id, t: 1 } };
}
function load(c, from, to, R = 10000) {
  const r = add(c, 'resistor', { resistance: R });
  c.addWire(from, { id: r.id, t: 0 });
  c.addWire({ id: r.id, t: 1 }, to);
  return r;
}
/** Uno + entegre: U(pin adı), T(entegre pin adı) yardımcıları */
function withUno(code, type) {
  const c = new Circuit();
  const uno = c.addComponent('uno', { code }, { x: 0, z: 10 });
  const u = c.addComponent(type, {}, { x: 0, z: 0 });
  return { c, uno, u, U: (n) => pin(c, uno, n), T: (n) => pin(c, u, n) };
}

test('r4b: 12 parça; bilgi kartı, fiyat, İngilizce ad, kart pinleri tüm terminalleri açıklar', () => {
  assert.equal(R4B.length, 12);
  for (const def of R4B) {
    const ds = datasheetOf(def.type);
    assert.ok(ds?.pins, `${def.type}: bilgi kartı/pinler`);
    for (const t of def.terminals) assert.ok(ds.pins[t.name], `${def.type}: ${t.name} pini açıklanmamış`);
    assert.ok(Number.isFinite(PRICES[def.type]), `${def.type}: fiyat`);
    assert.ok(partNameEn(def.type), `${def.type}: İngilizce ad`);
    assert.equal(def.category, 'Entegre');
  }
});

test('r4b: her parça beslenince çözüm hatasız', () => {
  for (const def of R4B) {
    const { c, P, G } = supply(5);
    const u = c.addComponent(def.type, {}, { x: 0, z: 0 });
    const n = localTerminals(u).length;
    const r = add(c, 'resistor', { resistance: 1000 });
    c.addWire(P, { id: r.id, t: 0 });
    c.addWire({ id: r.id, t: 1 }, { id: u.id, t: 0 });
    c.addWire(G, { id: u.id, t: n - 1 });
    const res = c.solve();
    assert.ok(res.comp.get(u.id), `${def.type}: sonuç yok`);
    assert.ok(!res.warnings.some((w) => /çözülemedi/.test(w)), `${def.type}: ${res.warnings.join(' | ')}`);
  }
});

test('74HC138: seçilen çıkış LOW, diğerleri HIGH; etkinleştirme kapalıyken hepsi HIGH', () => {
  for (const [sel, en] of [[0, 1], [3, 1], [5, 1], [7, 1], [5, 0]]) {
    const { c, P, G } = supply(5);
    const u = add(c, 'hc138');
    const T = (n) => pin(c, u, n);
    c.addWire(P, T('VCC'));
    c.addWire(G, T('GND'));
    ['A', 'B', 'C'].forEach((n, i) => c.addWire((sel >> i) & 1 ? P : G, T(n)));
    c.addWire(en ? P : G, T('G1'));
    c.addWire(G, T('G2A̅'));
    c.addWire(G, T('G2B̅'));
    const loads = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => load(c, T(`Y${i}`), G));
    const r = c.solve();
    loads.forEach((l, i) => {
      const v = r.comp.get(l.id).V;
      if (en && i === sel) assert.ok(v < 0.3, `sel=${sel}: Y${i} = ${v}`);
      else assert.ok(v > 4.5, `sel=${sel} en=${en}: Y${i} = ${v}`);
    });
  }
});

test('74HC165 + Arduino shiftIn: 8 anahtar tek seferde okunur', () => {
  const code = `
const int LOAD = 8, CLKEN = 9, DATA = 11, CLK = 12;
byte last = 0;
void setup() { Serial.begin(9600); pinMode(LOAD, OUTPUT); pinMode(CLKEN, OUTPUT); pinMode(CLK, OUTPUT); pinMode(DATA, INPUT);
  digitalWrite(LOAD, HIGH); digitalWrite(CLKEN, HIGH); }
void loop() {
  digitalWrite(LOAD, LOW); delayMicroseconds(5); digitalWrite(LOAD, HIGH); delayMicroseconds(5);
  digitalWrite(CLK, HIGH); digitalWrite(CLKEN, LOW);
  byte v = shiftIn(DATA, CLK, MSBFIRST);
  digitalWrite(CLKEN, HIGH);
  Serial.println(v);
  delay(50);
}`;
  const { c, U, T } = withUno(code, 'hc165');
  c.addWire(U('5V'), T('VCC'));
  c.addWire(U('GND'), T('GND'));
  c.addWire(U('8'), T('SH/LD̅'));
  c.addWire(U('9'), T('CLK INH'));
  c.addWire(U('12'), T('CLK'));
  c.addWire(T('QH'), U('11'));
  c.addWire(U('GND'), T('SER'));
  // A..H anahtarları: kapalı → 5 V, açık → 10 kΩ pull-down ile 0; desen H..A = 1011 0010
  const pattern = 0b10110010;
  ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'].forEach((n, i) => {
    const sw = add(c, 'switch', { closed: !!((pattern >> i) & 1) });
    c.addWire(U('5V'), { id: sw.id, t: 0 });
    c.addWire({ id: sw.id, t: 1 }, T(n));
    load(c, T(n), U('GND'), 10000);
  });
  const sim = new Simulation(c);
  for (let k = 0; k < 20; k++) sim.advance(1 / 60);
  const st = sim.states.get(c.components.find((x) => x.type === 'uno').id);
  const lines = st.serial.map((l) => (typeof l === 'string' ? l : l.text)).filter((l) => /^\d+$/.test(String(l).trim()));
  assert.ok(lines.length >= 2, `seri çıktı yok: ${JSON.stringify(st.serial.slice(0, 5))}`);
  assert.equal(Number(lines[lines.length - 1]), pattern);
});

test('74HC165: anahtarla SH/LD̅ ve saat — paralel yükleme ve QH̅ tümleyen', () => {
  const { c, P, G } = supply(5);
  const u = add(c, 'hc165');
  const T = (n) => pin(c, u, n);
  c.addWire(P, T('VCC'));
  c.addWire(G, T('GND'));
  c.addWire(G, T('SH/LD̅')); // sürekli yükle
  c.addWire(G, T('CLK'));
  c.addWire(G, T('CLK INH'));
  c.addWire(G, T('SER'));
  ['A', 'B', 'C', 'D', 'E', 'F', 'G'].forEach((n) => c.addWire(G, T(n)));
  c.addWire(P, T('H'));
  const q = load(c, T('QH'), G);
  const nq = load(c, T('QH̅'), G);
  const r = c.solve();
  assert.ok(r.comp.get(q.id).V > 4.5);
  assert.ok(r.comp.get(nq.id).V < 0.3);
});

test('74HC4051: seçilen kanal Ron ≈ 100 Ω ile Z’ye bağlanır, E̅ HIGH iken hepsi açık', () => {
  for (const [ch, en] of [[0, 1], [5, 1], [6, 0]]) {
    const { c, P, G } = supply(5);
    const u = add(c, 'hc4051');
    const T = (n) => pin(c, u, n);
    c.addWire(P, T('VCC'));
    c.addWire(G, T('GND'));
    c.addWire(G, T('VEE'));
    c.addWire(en ? G : P, T('E̅'));
    ['S0', 'S1', 'S2'].forEach((n, i) => c.addWire((ch >> i) & 1 ? P : G, T(n)));
    // her kanala farklı gerilim: Yk → 1 kΩ bölücü yerine doğrudan direnç kaynaktan; Z → 1 kΩ yük
    const src = add(c, 'battery', { voltage: 2, internalR: 0.01 });
    c.addWire({ id: src.id, t: 1 }, G);
    for (let k = 0; k < 8; k++) if (k === ch) c.addWire({ id: src.id, t: 0 }, T(`Y${k}`));
    const rl = load(c, T('Z'), G, 1000);
    const v = c.solve().comp.get(rl.id).V;
    if (en) near(v, (2 * 1000) / (1000 + 100), 0.03, `kanal ${ch}`);
    else assert.ok(v < 0.01, `E̅ HIGH: ${v}`);
  }
});

test('CD4066: kontrol HIGH → ~470 Ω (5 V) / ~180 Ω (10 V); LOW → açık', () => {
  for (const [V, R] of [[5, 470], [10, 180]]) {
    const { c, P, G } = supply(V);
    const u = add(c, 'cd4066');
    const T = (n) => pin(c, u, n);
    c.addWire(P, T('VDD'));
    c.addWire(G, T('VSS'));
    c.addWire(P, T('CTRL A'));
    c.addWire(G, T('CTRL B'));
    c.addWire(G, T('CTRL C'));
    c.addWire(G, T('CTRL D'));
    c.addWire(P, T('A1'));
    c.addWire(P, T('B1'));
    const ra = load(c, T('A2'), G, 1000);
    const rb = load(c, T('B2'), G, 1000);
    const r = c.solve();
    near(r.comp.get(ra.id).V, (V * 1000) / (1000 + R), 0.05, `${V} V`);
    assert.ok(r.comp.get(rb.id).V < 0.01);
  }
});

test('CD4511 + 7 segment: BCD rakamları, 6/9 kuyruksuz, LT̅ ve BL̅', () => {
  const SEGS = { 0: 'abcdef', 2: 'abdeg', 6: 'cdefg', 7: 'abc', 9: 'abcfg' };
  const cases = [...Object.entries(SEGS).map(([d, s]) => [Number(d), 1, 1, s]), [3, 0, 1, 'abcdefg'], [3, 1, 0, '']];
  for (const [d, lt, bl, segs] of cases) {
    const { c, P, G } = supply(5);
    const u = add(c, 'cd4511');
    const T = (n) => pin(c, u, n);
    c.addWire(P, T('VDD'));
    c.addWire(G, T('VSS'));
    c.addWire(lt ? P : G, T('LT̅'));
    c.addWire(bl ? P : G, T('BL̅'));
    c.addWire(G, T('LE'));
    ['A', 'B', 'C', 'D'].forEach((n, i) => c.addWire((d >> i) & 1 ? P : G, T(n)));
    const ds = add(c, 'sevenseg');
    const D = (n) => pin(c, ds, n);
    c.addWire(D('COM'), G);
    for (const s of 'abcdefg') load(c, T(s), D(s), 330);
    const r = c.solve();
    const lit = r.comp.get(ds.id).segs;
    for (const s of 'abcdefg') {
      if (segs.includes(s)) assert.ok(lit[s] > 0.4, `${d}: ${s} yanmalı (${lit[s]})`);
      else assert.ok(lit[s] < 0.05, `${d}: ${s} sönük olmalı (${lit[s]})`);
    }
  }
});

test('CD4511: segment akımı ≈ (VDD − 0,6 − Vf) / (R + 50 Ω)', () => {
  const { c, P, G } = supply(5);
  const u = add(c, 'cd4511');
  const T = (n) => pin(c, u, n);
  c.addWire(P, T('VDD'));
  c.addWire(G, T('VSS'));
  c.addWire(P, T('LT̅'));
  c.addWire(P, T('BL̅'));
  c.addWire(G, T('LE'));
  ['A', 'B', 'C', 'D'].forEach((n) => c.addWire(G, T(n)));
  const r = load(c, T('a'), G, 330);
  const v = c.solve().comp.get(r.id).V;
  near(v, ((5 - 0.6) * 330) / 380, 0.05);
});

test('CD4040: Arduino 300 düşen kenar → Q çıkışları 300’ün ikili hali; RESET sıfırlar', () => {
  const code = `
void setup() { pinMode(2, OUTPUT); pinMode(3, OUTPUT); digitalWrite(3, LOW);
  for (int i = 0; i < 300; i++) { digitalWrite(2, HIGH); digitalWrite(2, LOW); } }
void loop() { delay(10); }`;
  const { c, U, T } = withUno(code, 'cd4040');
  c.addWire(U('5V'), T('VDD'));
  c.addWire(U('GND'), T('VSS'));
  c.addWire(U('2'), T('CLK'));
  c.addWire(U('3'), T('RESET'));
  const loads = Array.from({ length: 12 }, (_, i) => load(c, T(`Q${i + 1}`), U('GND'), 100000));
  const sim = new Simulation(c);
  for (let k = 0; k < 6; k++) sim.advance(1 / 60);
  const n = loads.reduce((a, l, i) => a | ((sim.result.comp.get(l.id).V > 2.5 ? 1 : 0) << i), 0);
  assert.equal(n, 300);
  // RESET HIGH
  const { c: c2, P, G } = supply(5);
  const u2 = add(c2, 'cd4040');
  c2.addWire(P, pin(c2, u2, 'VDD'));
  c2.addWire(G, pin(c2, u2, 'VSS'));
  c2.addWire(P, pin(c2, u2, 'RESET'));
  c2.addWire(G, pin(c2, u2, 'CLK'));
  const q1 = load(c2, pin(c2, u2, 'Q1'), G);
  assert.ok(c2.solve().comp.get(q1.id).V < 0.1);
});

test('ULN2003A: Arduino ile 28BYJ-48 bobinleri yarım adım sırasıyla sürülür', () => {
  const code = `
const int IN[4] = {8, 9, 10, 11};
const char *SEQ[8] = {"1000","1100","0100","0110","0010","0011","0001","1001"};
int s = 0;
void setup() { for (int i = 0; i < 4; i++) pinMode(IN[i], OUTPUT); }
void loop() {
  for (int i = 0; i < 4; i++) digitalWrite(IN[i], SEQ[s][i] == '1' ? HIGH : LOW);
  s = (s + 1) % 8;
  delay(100);
}`;
  const { c, U, T } = withUno(code, 'uln2003');
  const psu = add(c, 'battery', { voltage: 5, internalR: 0.05 });
  c.addWire({ id: psu.id, t: 1 }, U('GND'));
  c.addWire(U('GND'), T('E'));
  c.addWire({ id: psu.id, t: 0 }, T('COM'));
  ['8', '9', '10', '11'].forEach((g, i) => c.addWire(U(g), T(`${i + 1}B`)));
  // 28BYJ-48 (5 V): faz başına ≈ 50 Ω bobin + endüktans; ortak kırmızı uç +5 V
  const coils = [1, 2, 3, 4].map((i) => {
    const L = add(c, 'inductor', { inductance: 20, resistance: 50 });
    c.addWire({ id: psu.id, t: 0 }, { id: L.id, t: 0 });
    c.addWire({ id: L.id, t: 1 }, T(`${i}C`));
    return L;
  });
  const sim = new Simulation(c);
  const seen = [];
  for (let k = 0; k < 60; k++) {
    sim.advance(1 / 60);
    const I = coils.map((L) => Math.abs(sim.result.comp.get(L.id).I));
    const bits = I.map((i) => (i > 0.04 ? 1 : 0)).join('');
    if (seen[seen.length - 1] !== bits) seen.push(bits);
    // akan akım ≈ (5 − VCE(sat)) / 50 Ω
    I.forEach((i) => i > 0.04 && near(i, (5 - 0.85) / 50, 0.012, 'bobin akımı'));
  }
  const HALF = ['1000', '1100', '0100', '0110', '0010', '0011', '0001', '1001'];
  const steady = seen.filter((b) => HALF.includes(b));
  assert.ok(steady.length >= 5, `adımlar: ${seen.join(' ')}`);
  for (let k = 1; k < steady.length; k++) assert.equal(HALF.indexOf(steady[k]), (HALF.indexOf(steady[k - 1]) + 1) % 8, `sıra: ${steady.join(' ')}`);
});

test('ULN2003A: COM diyodu bobin geri tepmesini besleme + ~1 V’ta sınırlar; VCE(sat) ≈ 0,9 V @ 100 mA', () => {
  const { c, P, G } = supply(12);
  const u = add(c, 'uln2003');
  const T = (n) => pin(c, u, n);
  c.addWire(G, T('E'));
  const ctl = add(c, 'battery', { voltage: 5, internalR: 0.01 });
  c.addWire({ id: ctl.id, t: 1 }, G);
  const sw = add(c, 'switch', { closed: true });
  c.addWire({ id: ctl.id, t: 0 }, { id: sw.id, t: 0 });
  c.addWire({ id: sw.id, t: 1 }, T('1B'));
  load(c, T('1B'), G, 100000);
  const rl = load(c, P, T('1C'), 111);
  let r = c.solve();
  const vce = 12 - r.comp.get(rl.id).V;
  near(vce, 0.9, 0.12, 'VCE(sat)');
  // endüktif yük + COM bağlı: anahtar açılınca 1C, 12 V + diyot düşümünü pek aşmaz
  const { c: c2, P: P2, G: G2 } = supply(12);
  const u2 = add(c2, 'uln2003');
  const T2 = (n) => pin(c2, u2, n);
  c2.addWire(G2, T2('E'));
  c2.addWire(P2, T2('COM'));
  const ctl2 = add(c2, 'battery', { voltage: 5, internalR: 0.01 });
  c2.addWire({ id: ctl2.id, t: 1 }, G2);
  const sw2 = add(c2, 'switch', { closed: true });
  c2.addWire({ id: ctl2.id, t: 0 }, { id: sw2.id, t: 0 });
  c2.addWire({ id: sw2.id, t: 1 }, T2('1B'));
  load(c2, T2('1B'), G2, 100000);
  const L = add(c2, 'inductor', { inductance: 5000, resistance: 120 });
  c2.addWire(P2, { id: L.id, t: 0 });
  c2.addWire({ id: L.id, t: 1 }, T2('1C'));
  const probe = load(c2, T2('1C'), G2, 1e7);
  const sim = new Simulation(c2);
  for (let k = 0; k < 30; k++) sim.advance(1 / 60);
  assert.ok(Math.abs(sim.result.comp.get(L.id).I) > 0.08);
  sw2.props.closed = false;
  sim.dirty = true;
  let vmax = 0;
  for (let k = 0; k < 20; k++) {
    sim.advance(1 / 240);
    vmax = Math.max(vmax, sim.result.comp.get(probe.id).V);
  }
  assert.ok(vmax > 12.3 && vmax < 14.5, `geri tepme ${vmax}`);
});

test('NE556: iki yarı bağımsız astable — frekanslar f ≈ 1,44/((R1+2R2)C)', () => {
  const c = new Circuit();
  const bat = c.addComponent('battery', { voltage: 9, internalR: 0.01 }, { x: -20, z: 0 });
  const P = { id: bat.id, t: 0 };
  const G = { id: bat.id, t: 1 };
  const u = add(c, 'ne556');
  const T = (n) => pin(c, u, n);
  c.addWire(P, T('VCC'));
  c.addWire(G, T('GND'));
  const outs = [];
  for (const [k, R2, C] of [[1, 10000, 10], [2, 4700, 10]]) {
    c.addWire(P, T(`RESET${k}`));
    load(c, P, T(`DIS${k}`), 1000);
    load(c, T(`DIS${k}`), T(`THR${k}`), R2);
    c.addWire(T(`THR${k}`), T(`TRIG${k}`));
    const cap = add(c, 'capacitor', { capacitance: C });
    c.addWire(T(`THR${k}`), { id: cap.id, t: 0 });
    c.addWire({ id: cap.id, t: 1 }, G);
    outs.push([load(c, T(`OUT${k}`), G, 10000), 1.44 / ((1000 + 2 * R2) * C * 1e-6)]);
  }
  const sim = new Simulation(c);
  const edges = outs.map(() => []);
  const last = outs.map(() => 0);
  for (let k = 0; k < 600; k++) {
    sim.advance(0.001);
    outs.forEach(([r], i) => {
      const hi = sim.result.comp.get(r.id).V > 4.5 ? 1 : 0;
      if (hi && !last[i]) edges[i].push(sim.time);
      last[i] = hi;
    });
  }
  outs.forEach(([, f], i) => {
    const e = edges[i].slice(1);
    assert.ok(e.length >= 3, `yarı ${i + 1}: kenar yok`);
    const fm = (e.length - 1) / (e[e.length - 1] - e[0]);
    near(fm, f, f * 0.12, `yarı ${i + 1}`);
  });
});

test('LM7905: −12 V girişten −5 V; yük akımı ve ısı', () => {
  const c = new Circuit();
  const bat = c.addComponent('battery', { voltage: 12, internalR: 0.01 }, { x: -20, z: 0 });
  // pil + ucu GND, − ucu −12 V
  const GND = { id: bat.id, t: 0 };
  const NEG = { id: bat.id, t: 1 };
  const u = add(c, 'lm7905');
  c.addWire(GND, pin(c, u, 'GND'));
  c.addWire(NEG, pin(c, u, 'GİRİŞ'));
  const rl = load(c, pin(c, u, 'ÇIKIŞ'), GND, 50);
  const r = c.solve();
  near(r.comp.get(rl.id).V, -5, 0.08, 'Vout');
  const ru = r.comp.get(u.id);
  near(ru.V, -5, 0.08);
  near(ru.I, 0.1, 0.005, 'I');
  near(ru.P, 0.7, 0.05, 'P');
  // giriş yetersiz (−5 V): çıkış ≈ −(5 − 1,1)
  const c2 = new Circuit();
  const b2 = c2.addComponent('battery', { voltage: 5, internalR: 0.01 }, { x: -20, z: 0 });
  const u2 = add(c2, 'lm7905');
  c2.addWire({ id: b2.id, t: 0 }, pin(c2, u2, 'GND'));
  c2.addWire({ id: b2.id, t: 1 }, pin(c2, u2, 'GİRİŞ'));
  const rl2 = load(c2, pin(c2, u2, 'ÇIKIŞ'), { id: b2.id, t: 0 }, 1000);
  const r2 = c2.solve();
  near(r2.comp.get(rl2.id).V, -3.9, 0.15);
  assert.ok(r2.warnings.some((w) => /yetersiz/.test(w)));
});

test('ICL7660: 5 V → ≈ −5 V; 1 kΩ yükte Rout ≈ 55 Ω düşümü; pompa kondansatörsüz çıkış yok', () => {
  for (const withPump of [true, false]) {
    const { c, P, G } = supply(5);
    const u = add(c, 'icl7660');
    const T = (n) => pin(c, u, n);
    c.addWire(P, T('V+'));
    c.addWire(G, T('GND'));
    if (withPump) {
      const cp = add(c, 'electrolytic', { capacitance: 10, ratedVoltage: 16 });
      c.addWire(T('CAP+'), { id: cp.id, t: 0 });
      c.addWire({ id: cp.id, t: 1 }, T('CAP−'));
    }
    const co = add(c, 'electrolytic', { capacitance: 10, ratedVoltage: 16 });
    c.addWire(G, { id: co.id, t: 0 });
    c.addWire({ id: co.id, t: 1 }, T('VOUT'));
    const rl = load(c, T('VOUT'), G, 1000);
    const sim = new Simulation(c);
    for (let k = 0; k < 10; k++) sim.advance(1 / 60);
    const r = sim.result;
    const v = r.comp.get(rl.id).V;
    if (withPump) {
      near(v, (-5 * 1000) / 1055, 0.03, 'Vout');
      near(r.comp.get(u.id).I, 5 / 1055, 0.0003, 'Iout');
    } else {
      assert.ok(Math.abs(v) < 0.05, `pompasız ${v}`);
      assert.ok(r.warnings.some((w) => /pompa/.test(w)));
    }
  }
});

test('MOC3021: LED ≥ 15 mA tetikler ve mandallanır; 8 mA tetiklemez', () => {
  const build = (Rled) => {
    const { c, P, G } = supply(5);
    const u = add(c, 'moc3021');
    const T = (n) => pin(c, u, n);
    const sw = add(c, 'switch', { closed: true });
    c.addWire(P, { id: sw.id, t: 0 });
    load(c, { id: sw.id, t: 1 }, T('Anot'), Rled);
    c.addWire(T('Katot'), G);
    const hv = add(c, 'battery', { voltage: 24, internalR: 0.01 });
    const rl = load(c, { id: hv.id, t: 0 }, T('MT2'), 1000);
    c.addWire(T('MT1'), { id: hv.id, t: 1 });
    return { c, u, rl, sw };
  };
  const on = build(220);
  let sim = new Simulation(on.c);
  for (let k = 0; k < 5; k++) sim.advance(1 / 60);
  const I = sim.result.comp.get(on.rl.id).I;
  near(Math.abs(I), (24 - 1.8) / 1000, 0.002, 'iletim akımı');
  assert.ok(sim.result.comp.get(on.u.id).If > 0.015);
  // LED kesilse de DC yükte iletim sürer (tutma akımı üstünde)
  on.sw.props.closed = false;
  sim.dirty = true;
  for (let k = 0; k < 5; k++) sim.advance(1 / 60);
  assert.ok(Math.abs(sim.result.comp.get(on.rl.id).I) > 0.02, 'mandal');
  const off = build(470);
  sim = new Simulation(off.c);
  for (let k = 0; k < 5; k++) sim.advance(1 / 60);
  assert.ok(Math.abs(sim.result.comp.get(off.rl.id).I) < 1e-5, '8 mA ile tetiklenmemeli');
});

test('TL074: dört kanal ±12 V ile çalışır — 4 ayrı eviren yükselteç (×−2)', () => {
  const c = new Circuit();
  const b1 = c.addComponent('battery', { voltage: 12, internalR: 0.01 }, { x: -20, z: 0 });
  const b2 = c.addComponent('battery', { voltage: 12, internalR: 0.01 }, { x: -20, z: 5 });
  const GND = { id: b1.id, t: 1 };
  c.addWire(GND, { id: b2.id, t: 0 });
  const u = add(c, 'tl074');
  const T = (n) => pin(c, u, n);
  c.addWire({ id: b1.id, t: 0 }, T('VCC+'));
  c.addWire({ id: b2.id, t: 1 }, T('VCC−'));
  const vin = [0.5, 1, -1.5, 2];
  vin.forEach((v, i) => {
    const k = i + 1;
    const s = add(c, 'battery', { voltage: Math.abs(v), internalR: 0.01 });
    if (v > 0) c.addWire({ id: s.id, t: 1 }, GND);
    else c.addWire({ id: s.id, t: 0 }, GND);
    load(c, { id: s.id, t: v > 0 ? 0 : 1 }, T(`IN${k}−`), 10000);
    load(c, T(`IN${k}−`), T(`OUT${k}`), 20000);
    c.addWire(GND, T(`IN${k}+`));
  });
  const r = c.solve();
  const ru = r.comp.get(u.id);
  // rapor gerilimleri TL072 gibi VCC− ucuna göredir (−12 V)
  [ru.V, ru.V2, ru.V3, ru.V4].forEach((vo, i) => near(vo - 12, -2 * vin[i], 0.02, `OUT${i + 1}`));
  assert.ok(Math.abs(ru.vs - 24) < 0.1);
});
