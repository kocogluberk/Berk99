// Anahtarlamalı güç kaynağı entegreleriyle dört proje: LM2575, MC34063A, UC3843, TL494.
// Tasarım değerleri aşağıdaki sabitlerdedir; föyler (labs/prj-s.js) ve testler aynı sabitleri kullanır.
// SIM_SMPS: tests/presets-smps.test.js içinde ölçülen değerlerin yuvarlanmışı.
import { table } from './presets-extra.js';

/** Ondalık virgüllü sayı */
export const fmt = (v, d = 2) => v.toFixed(d).replace('.', ',').replace(/^-/, '−');

// ====================================================================== 1. LM2575 düşürücü
/** 12 V → 5 V / 1 A; L = 330 µH (0,1 Ω), C_o = 330 µF */
export const LMB = { Vg: 12, Vo: 5, R: 5, L: 330e-6, rL: 0.1, C: 330e-6, f: 52000, Vsat: 0.9, VF: 0.41 };
LMB.D = (LMB.Vo + LMB.rL * 1 + LMB.VF) / (LMB.Vg - LMB.Vsat + LMB.VF);
LMB.dI = ((LMB.Vg - LMB.Vsat - LMB.Vo - LMB.rL) * LMB.D) / (LMB.f * LMB.L);
LMB.Pin = LMB.Vg * (LMB.D * 1 + 0.005);
LMB.eta = 5 / LMB.Pin;

function lm2575Buck() {
  const { c, add, W } = table();
  const ps = add('dcsupply', { voltage: LMB.Vg }, { x: -15, z: 0 }, 1);
  const g = add('ground', {}, { x: -15, z: 7 });
  const ai = add('ammeter', {}, { x: -11, z: -6 });
  const ci = add('electrolytic', { capacitance: 100, ratedVoltage: 50 }, { x: -7, z: 2 }, 1);
  const u = add('lm2575', { vout: '5', model: 'sw' }, { x: -4, z: -4 });
  const d = add('schottky', {}, { x: 0, z: 3 }, 3);
  const l = add('inductor', { inductance: LMB.L * 1e3, resistance: LMB.rL }, { x: 3, z: -4 });
  const co = add('electrolytic', { capacitance: LMB.C * 1e6, ratedVoltage: 16 }, { x: 7, z: 2 }, 1);
  const ao = add('ammeter', {}, { x: 10, z: -6 });
  const r = add('resistor', { resistance: LMB.R, ratedPower: 10, kind: 'wire' }, { x: 13, z: 2 }, 1);
  const vm = add('multimeter', { mode: 'vdc' }, { x: 18, z: 2 });
  const sc = add('scope', { timeDiv: 1e-5, vDiv1: 5, vDiv2: 2 }, { x: 3, z: 9 });
  Object.assign(ai, { label: 'I_g' });
  Object.assign(ao, { label: 'I_o' });
  ci.label = 'C_g';
  d.label = 'D1';
  l.label = 'L1';
  co.label = 'C_o';
  r.label = 'R_yük';
  vm.label = 'V_o';
  W(ps, '−', g, 0, 'black');
  W(ps, '+', ai, 0, 'red');
  W(ai, 1, ci, '+', 'red');
  W(ci, '+', u, 'VIN', 'red');
  W(ci, '−', g, 0, 'black');
  W(u, 'GND', g, 0, 'black');
  W(u, 'ON/OFF', u, 'GND', 'black');
  W(u, 'OUT', l, 0, 'orange');
  W(d, 'Katot', l, 0, 'orange');
  W(d, 'Anot', g, 0, 'black');
  W(l, 1, co, '+', 'red');
  W(u, 'FB', co, '+', 'green');
  W(co, '−', g, 0, 'black');
  W(co, '+', ao, 0, 'red');
  W(ao, 1, r, 0, 'red');
  W(r, 1, g, 0, 'black');
  W(vm, 0, co, '+', 'red');
  W(vm, 1, g, 0, 'black');
  W(sc, 'CH1', l, 0, 'yellow');
  W(sc, 'CH2', co, '+', 'green');
  W(sc, 'GND', g, 0, 'black');
  return c;
}

// ====================================================================== 2. MC34063A ters çeviren
/** 5 V → −12 V / 50 mA; L = 88 µH, C_T = 1,5 nF, R_SC = 0,24 Ω, R1 = 1,2 kΩ, R2 = 10,4 kΩ (10 k + 390) */
export const MCI = { Vg: 5, Vo: 12.1, R: 240, L: 88e-6, rL: 0.1, CT: 1.5e-9, Rsc: 0.24, C: 100e-6, R1: 1200, R2: 10400, Vsat: 1, VF: 0.4 };
MCI.Vo = 1.25 * (1 + MCI.R2 / MCI.R1);
MCI.Io = MCI.Vo / MCI.R;
MCI.ton = MCI.CT / 4e-5;
MCI.Ipk = 0.3 / MCI.Rsc;
/** t_açık / t_kapalı = (V_o + V_F) / (V_g − V_sat) */
MCI.ratio = (MCI.Vo + MCI.VF) / (MCI.Vg - MCI.Vsat);
MCI.IpkNeed = 2 * MCI.Io * (MCI.ratio + 1);

function mc34063Inverter() {
  const { c, add, W } = table();
  const ps = add('dcsupply', { voltage: MCI.Vg }, { x: -15, z: 0 }, 1);
  const g = add('ground', {}, { x: -15, z: 7 });
  const ai = add('ammeter', {}, { x: -11, z: -6 });
  const ci = add('electrolytic', { capacitance: 100, ratedVoltage: 16 }, { x: -7, z: 2 }, 1);
  const rs = add('resistor', { resistance: MCI.Rsc, ratedPower: 1, kind: 'metal' }, { x: -6, z: -8 });
  const u = add('mc34063', {}, { x: -2, z: -3 });
  const ct = add('capacitor', { capacitance: MCI.CT * 1e6 }, { x: -3, z: 3 }, 1);
  const l = add('inductor', { inductance: MCI.L * 1e3, resistance: MCI.rL }, { x: 3, z: 3 }, 1);
  const d = add('schottky', {}, { x: 4, z: -7 }, 2);
  const r2 = add('resistor', { resistance: MCI.R2 }, { x: 8, z: 3 }, 1);
  const r1 = add('resistor', { resistance: MCI.R1 }, { x: 7, z: -3 });
  const co = add('electrolytic', { capacitance: MCI.C * 1e6, ratedVoltage: 25 }, { x: 11, z: 2 }, 1);
  const r = add('resistor', { resistance: MCI.R, ratedPower: 1 }, { x: 14, z: 2 }, 1);
  const vm = add('multimeter', { mode: 'vdc' }, { x: 18, z: 2 });
  const sc = add('scope', { timeDiv: 2e-5, vDiv1: 5, vDiv2: 5 }, { x: 3, z: 10 });
  ai.label = 'I_g';
  ci.label = 'C_g';
  rs.label = 'R_SC';
  ct.label = 'C_T';
  l.label = 'L1';
  d.label = 'D1';
  r1.label = 'R1';
  r2.label = 'R2';
  co.label = 'C_o';
  r.label = 'R_yük';
  vm.label = 'V_o';
  W(ps, '−', g, 0, 'black');
  W(ps, '+', ai, 0, 'red');
  W(ai, 1, ci, '+', 'red');
  W(ci, '−', g, 0, 'black');
  W(ci, '+', u, 'VCC', 'red');
  W(ci, '+', rs, 0, 'red');
  W(rs, 1, u, 'IPK', 'orange');
  W(u, 'IPK', u, 'SWC', 'orange');
  W(u, 'IPK', u, 'DRC', 'orange');
  W(u, 'SWE', l, 0, 'yellow');
  W(l, 1, g, 0, 'black');
  W(d, 'Katot', l, 0, 'yellow');
  // eksi hat: entegrenin GND ucu da buradadır
  W(d, 'Anot', co, '−', 'blue');
  W(u, 'GND', co, '−', 'blue');
  W(ct, 1, co, '−', 'blue');
  W(ct, 0, u, 'CT', 'white');
  W(co, '+', g, 0, 'black');
  W(r, 0, g, 0, 'black');
  W(r, 1, co, '−', 'blue');
  W(r2, 0, g, 0, 'black');
  W(r2, 1, u, 'FB', 'green');
  W(r1, 0, u, 'FB', 'green');
  W(r1, 1, co, '−', 'blue');
  W(vm, 0, co, '−', 'blue');
  W(vm, 1, g, 0, 'black');
  W(sc, 'CH1', l, 0, 'yellow');
  W(sc, 'CH2', co, '−', 'blue');
  W(sc, 'GND', g, 0, 'black');
  return c;
}

// ====================================================================== 3. UC3843 yükseltici
/** 12 V → 18 V / 0,5 A; akım kipi */
export const UCB = { Vg: 12, R: 36, L: 150e-6, rL: 0.08, C: 100e-6, RT: 10000, CT: 3.3e-9, Rs: 0.33, R1: 62000, R2: 10000, Rc: 47000, Cc: 10e-9, VF: 0.4, rds: 0.044 };
UCB.Vo = 2.5 * (1 + UCB.R1 / UCB.R2);
UCB.Io = UCB.Vo / UCB.R;
UCB.f = 1.72 / (UCB.RT * UCB.CT);
UCB.D = 1 - UCB.Vg / (UCB.Vo + UCB.VF);
UCB.IL = UCB.Io / (1 - UCB.D);
UCB.dI = (UCB.Vg * UCB.D) / (UCB.f * UCB.L);
UCB.Ipk = UCB.IL + UCB.dI / 2;
UCB.Imax = 1 / UCB.Rs;

function uc3843Boost() {
  const { c, add, W } = table();
  const ps = add('dcsupply', { voltage: UCB.Vg }, { x: -17, z: 0 }, 1);
  const g = add('ground', {}, { x: -17, z: 8 });
  const ai = add('ammeter', {}, { x: -13, z: -9 });
  const ci = add('electrolytic', { capacitance: 100, ratedVoltage: 25 }, { x: -13, z: 2 }, 1);
  const rt = add('resistor', { resistance: UCB.RT }, { x: -9, z: 3 }, 1);
  const ct = add('capacitor', { capacitance: UCB.CT * 1e6 }, { x: -6, z: 4 }, 1);
  const cr = add('capacitor', { capacitance: 0.1 }, { x: -11, z: -4 }, 1);
  const u = add('uc3843', { model: 'UC3843' }, { x: -6, z: -3 });
  const rc = add('resistor', { resistance: UCB.Rc }, { x: -3, z: -8 });
  const cc = add('capacitor', { capacitance: UCB.Cc * 1e6 }, { x: 1, z: -8 });
  const rg = add('resistor', { resistance: 10 }, { x: -1, z: -1 });
  const q = add('nmos', { model: 'IRF540N', vth: 4, k: 8 }, { x: 3, z: 1 });
  const rs = add('resistor', { resistance: UCB.Rs, ratedPower: 2, kind: 'metal' }, { x: 3, z: 6 }, 1);
  const l = add('inductor', { inductance: UCB.L * 1e3, resistance: UCB.rL }, { x: 5, z: -10 });
  const d = add('schottky', {}, { x: 8, z: -5 });
  const co = add('electrolytic', { capacitance: UCB.C * 1e6, ratedVoltage: 35 }, { x: 11, z: 2 }, 1);
  const r1 = add('resistor', { resistance: UCB.R1 }, { x: 7, z: 2 }, 1);
  const r2 = add('resistor', { resistance: UCB.R2 }, { x: 7, z: 7 }, 1);
  const r = add('resistor', { resistance: UCB.R, ratedPower: 15, kind: 'wire' }, { x: 14, z: 2 }, 1);
  const vm = add('multimeter', { mode: 'vdc' }, { x: 18, z: 2 });
  const sc = add('scope', { timeDiv: 1e-5, vDiv1: 10, vDiv2: 0.2 }, { x: -2, z: 11 });
  ai.label = 'I_g';
  ci.label = 'C_g';
  rt.label = 'R_T';
  ct.label = 'C_T';
  cr.label = 'C_ref';
  rc.label = 'R_k';
  cc.label = 'C_k';
  rg.label = 'R_G';
  q.label = 'Q1';
  rs.label = 'R_S';
  l.label = 'L1';
  d.label = 'D1';
  co.label = 'C_o';
  r1.label = 'R1';
  r2.label = 'R2';
  r.label = 'R_yük';
  vm.label = 'V_o';
  W(ps, '−', g, 0, 'black');
  W(ps, '+', ai, 0, 'red');
  W(ai, 1, ci, '+', 'red');
  W(ci, '−', g, 0, 'black');
  W(ci, '+', u, 'VCC', 'red');
  W(ai, 1, l, 0, 'red');
  W(u, 'GND', g, 0, 'black');
  W(u, 'VREF', rt, 0, 'orange');
  W(u, 'VREF', cr, 0, 'orange');
  W(cr, 1, g, 0, 'black');
  W(rt, 1, u, 'RT/CT', 'white');
  W(ct, 0, u, 'RT/CT', 'white');
  W(ct, 1, g, 0, 'black');
  W(u, 'OUT', rg, 0, 'yellow');
  W(rg, 1, q, 'Gate', 'yellow');
  W(q, 'Drain', l, 1, 'orange');
  W(q, 'Source', rs, 0, 'blue');
  W(q, 'Source', u, 'ISENSE', 'blue');
  W(rs, 1, g, 0, 'black');
  W(d, 'Anot', l, 1, 'orange');
  W(d, 'Katot', co, '+', 'red');
  W(co, '−', g, 0, 'black');
  W(r, 0, co, '+', 'red');
  W(r, 1, g, 0, 'black');
  W(r1, 0, co, '+', 'red');
  W(r1, 1, r2, 0, 'green');
  W(r2, 1, g, 0, 'black');
  W(r2, 0, u, 'VFB', 'green');
  W(u, 'COMP', rc, 0, 'white');
  W(rc, 1, cc, 0, 'white');
  W(cc, 1, r2, 0, 'green');
  W(vm, 0, co, '+', 'red');
  W(vm, 1, g, 0, 'black');
  W(sc, 'CH1', q, 'Drain', 'yellow');
  W(sc, 'CH2', q, 'Source', 'blue');
  W(sc, 'GND', g, 0, 'black');
  return c;
}

// ====================================================================== 4. TL494 ayarlı düşürücü
/** 24 V → 5 … 15 V; üst anahtar P-MOSFET, yumuşak kalkış DTC ile */
export const TLB = { Vg: 24, R: 12, L: 330e-6, rL: 0.08, C: 470e-6, RT: 12000, CT: 2.2e-9, R2: 10000, Ra: 10000, Rpot: 40000, pos: 70, Cf: 10e-9, Cc: 0.22e-6, Css: 0.1e-6, Rss: 47000, VF: 0.4, Vr: 2.95 };
TLB.f = 1.1 / (TLB.RT * TLB.CT);
export const tlVo = (pos = TLB.pos) => 2.5 * (1 + (TLB.Ra + (TLB.Rpot * pos) / 100) / TLB.R2);
TLB.Vo = tlVo();
TLB.D = (TLB.Vo + TLB.VF) / (TLB.Vg + TLB.VF);
TLB.dI = ((TLB.Vg - TLB.Vo) * TLB.D) / (TLB.f * TLB.L);
TLB.f0 = 1 / (2 * Math.PI * Math.sqrt(TLB.L * TLB.C));
TLB.tss = TLB.Rss * TLB.Css * Math.log(5 / 1);

function tl494Buck() {
  const { c, add, W } = table();
  const ps = add('dcsupply', { voltage: TLB.Vg }, { x: -18, z: 0 }, 1);
  const g = add('ground', {}, { x: -18, z: 8 });
  const ai = add('ammeter', {}, { x: -14, z: -10 });
  const ci = add('electrolytic', { capacitance: 100, ratedVoltage: 50 }, { x: -14, z: 1 }, 1);
  const u = add('tl494', {}, { x: -5, z: -1 });
  const rb1 = add('resistor', { resistance: 4700 }, { x: -11, z: -6 });
  const rb2 = add('resistor', { resistance: 4700 }, { x: -11, z: 1 }, 1);
  const cc = add('capacitor', { capacitance: TLB.Cc * 1e6 }, { x: -7, z: -6 });
  const css = add('capacitor', { capacitance: TLB.Css * 1e6 }, { x: -3, z: -6 });
  const rss = add('resistor', { resistance: TLB.Rss }, { x: -11, z: 6 });
  const ct = add('capacitor', { capacitance: TLB.CT * 1e6 }, { x: -7, z: 6 }, 1);
  const rt = add('resistor', { resistance: TLB.RT }, { x: -4, z: 6 }, 1);
  const rgs = add('resistor', { resistance: 470, ratedPower: 1 }, { x: 2, z: -10 });
  const rg = add('resistor', { resistance: 1000, ratedPower: 1 }, { x: 2, z: -3 });
  const q = add('pmos', {}, { x: 6, z: -7 });
  const d = add('schottky', {}, { x: 5, z: 3 }, 3);
  const l = add('inductor', { inductance: TLB.L * 1e3, resistance: TLB.rL }, { x: 9, z: -4 });
  const co = add('electrolytic', { capacitance: TLB.C * 1e6, ratedVoltage: 35 }, { x: 16, z: 2 }, 1);
  const cf = add('capacitor', { capacitance: TLB.Cf * 1e6 }, { x: 8, z: 7 });
  const pot = add('potentiometer', { resistance: TLB.Rpot, position: TLB.pos }, { x: 12, z: 6 });
  const ra = add('resistor', { resistance: TLB.Ra }, { x: 12, z: 1 }, 1);
  const r2 = add('resistor', { resistance: TLB.R2 }, { x: 2, z: 6 }, 1);
  const r = add('resistor', { resistance: TLB.R, ratedPower: 25, kind: 'wire' }, { x: 19, z: 2 }, 1);
  const vm = add('multimeter', { mode: 'vdc' }, { x: 23, z: 2 });
  const sc = add('scope', { timeDiv: 1e-5, vDiv1: 1, vDiv2: 10 }, { x: -2, z: 12 });
  ai.label = 'I_g';
  ci.label = 'C_g';
  rb1.label = 'R3';
  rb2.label = 'R4';
  cc.label = 'C_k';
  css.label = 'C_ss';
  rss.label = 'R_ss';
  ct.label = 'C_T';
  rt.label = 'R_T';
  rgs.label = 'R_GS';
  rg.label = 'R_G';
  q.label = 'Q1';
  d.label = 'D1';
  l.label = 'L1';
  co.label = 'C_o';
  cf.label = 'C_f';
  pot.label = 'V_o ayarı';
  ra.label = 'R1';
  r2.label = 'R2';
  r.label = 'R_yük';
  vm.label = 'V_o';
  W(ps, '−', g, 0, 'black');
  W(ps, '+', ai, 0, 'red');
  W(ai, 1, ci, '+', 'red');
  W(ci, '−', g, 0, 'black');
  W(ci, '+', u, 'VCC', 'red');
  W(ai, 1, q, 'Source', 'red');
  W(q, 'Source', rgs, 0, 'red');
  W(rgs, 1, q, 'Gate', 'yellow');
  W(rg, 1, q, 'Gate', 'yellow');
  W(rg, 0, u, 'C1', 'yellow');
  W(u, 'C2', u, 'C1', 'yellow');
  W(u, 'E1', g, 0, 'black');
  W(u, 'E2', u, 'E1', 'black');
  W(u, 'GND', g, 0, 'black');
  W(u, 'OUTPUT CTRL', g, 0, 'black');
  W(rt, 0, u, 'RT', 'white');
  W(rt, 1, g, 0, 'black');
  W(ct, 0, u, 'CT', 'white');
  W(ct, 1, g, 0, 'black');
  W(u, 'REF', rb1, 0, 'orange');
  W(rb1, 1, rb2, 0, 'orange');
  W(rb2, 1, g, 0, 'black');
  W(rb2, 0, u, '1IN−', 'orange');
  W(u, 'FEEDBACK', cc, 0, 'white');
  W(cc, 1, u, '1IN−', 'white');
  W(u, 'REF', css, 0, 'orange');
  W(css, 1, u, 'DTC', 'blue');
  W(rss, 0, u, 'DTC', 'blue');
  W(rss, 1, g, 0, 'black');
  W(u, '2IN−', u, 'REF', 'orange');
  W(u, '2IN+', g, 0, 'black');
  W(q, 'Drain', l, 0, 'orange');
  W(d, 'Katot', l, 0, 'orange');
  W(d, 'Anot', g, 0, 'black');
  W(l, 1, co, '+', 'red');
  W(co, '−', g, 0, 'black');
  W(r, 0, co, '+', 'red');
  W(r, 1, g, 0, 'black');
  W(ra, 0, co, '+', 'red');
  W(ra, 1, pot, 0, 'green');
  W(pot, 1, r2, 0, 'green');
  W(r2, 1, g, 0, 'black');
  W(r2, 0, u, '1IN+', 'green');
  W(cf, 0, r2, 0, 'green');
  W(cf, 1, co, '+', 'red');
  W(vm, 0, co, '+', 'red');
  W(vm, 1, g, 0, 'black');
  W(sc, 'CH1', u, 'CT', 'white');
  W(sc, 'CH2', q, 'Drain', 'orange');
  W(sc, 'GND', g, 0, 'black');
  return c;
}

const GE = 'Güç elektroniği';
const GP = 'Üniversite: güç elektroniği ve kontrol';
export const NAMES = {
  lm: 'LM2575 ile 12 V → 5 V düşürücü',
  mc: 'MC34063A ile 5 V’tan −12 V',
  uc: 'UC3843 ile akım kipli yükseltici (12 → 18 V)',
  tl: 'TL494 ile ayarlı düşürücü (24 → 5…15 V)',
};
export const PROJECTS = [
  { group: GE, name: NAMES.lm, build: lm2575Buck },
  { group: GE, name: NAMES.mc, build: mc34063Inverter },
  { group: GP, name: NAMES.uc, build: uc3843Boost },
  { group: GP, name: NAMES.tl, build: tl494Buck },
];

// ---------------------------------------------------------------------- ölçülen değerler
export const SIM_SMPS = {
  lm: { vo: 5.0, ig: 0.485, D: 48.0, dI: 0.167, eta: 85.8, d24: 23.5, eta24: 86.8, etaL: 80.7 },
  mc: { vo: -12.1, ig: 0.177, ipk: 1.24, eta: 69, etaL: 47, dv: 60 },
  uc: { vo: 18.0, f: 51.0, D: 35.9, dI: 0.55, vs: 0.349, eta: 94.7, d15: 19.0, voOver: 15.8, ipkOver: 3.01 },
  tl: { vo: 12.0, f: 42.1, D: 51.4, dI: 0.445, eta: 94, voMin: 5.0, voMax: 15.0, peak: 14.3 },
};

const SAFE = [
  'Gerçek devrede çalışırken bobin, diyot ve MOSFET sıcak olur; besleme kapandıktan sonra da kondansatörlerin boşalmasını bekle.',
  'İlk çalıştırmayı akım sınırlı kaynakla yap: ters bağlı bir diyot ya da kopuk geri besleme saniyeler içinde parça yakar.',
];

const UC_REPORT = {
  aim: 'UC3843 ile akım kipli bir yükseltici (boost) kurmak; osilatör frekansını, görev oranını, bobin tepe akımını ve akım sınırını ölçüp hesapla karşılaştırmak.',
  safety: [...SAFE, 'Yükselticinin çıkışını yüksüz ve geri beslemesiz çalıştırma: gerilim kondansatörün dayanımını aşana dek yükselir.'],
  theory: [
    'Yükselticide Q1 iletimdeyken L1 girişten enerji depolar, kesimdeyken bobin gerilimi girişe eklenip D1 üzerinden çıkışa akar. Volt-saniye dengesi: V_o + V_F = V_g / (1 − D).',
    'Osilatör R_T ve C_T ile kurulur: f ≈ 1,72 / (R_T·C_T). C_T ucundaki testere 1,1 V ile 2,8 V arasında gider gelir.',
    'Akım kipinde hata yükselteci darbe genişliğini değil, periyot başına TEPE AKIMI belirler: R_S üzerindeki gerilim (V_COMP − 1,4 V)/3’e ulaşınca çıkış kapanır. Eşik en çok 1 V’tur; bu da I_max = 1 V / R_S demektir.',
    'Bobin ortalaması I_L = I_o/(1 − D), dalgalanması ΔI_L = V_g·D/(f·L), tepe akımı I_L + ΔI_L/2’dir.',
    'Çıkış, bölücü VFB ucunu 2,5 V’a getirecek değere oturur: V_o = 2,5 V·(1 + R1/R2).',
    'Görev oranı %50’yi aşarsa akım kipinde bozucu etki her periyotta büyür (alt harmonik salınım). Bu tasarımda D ≈ %35 olduğundan eğim dengelemesi gerekmez.',
  ],
  design: [
    ['Büyüklük', 'Değer', 'Nasıl seçildi'],
    ['R_T, C_T', '10 kΩ, 3,3 nF', `f ≈ 1,72/(R_T·C_T) = ${fmt(UCB.f / 1000, 1)} kHz`],
    ['R1, R2', '62 kΩ, 10 kΩ', `V_o = 2,5·(1 + 6,2) = ${fmt(UCB.Vo, 1)} V`],
    ['L1', '150 µH', `ΔI_L = V_g·D/(f·L) = ${fmt(UCB.dI, 2)} A (I_L’nin ≈ %${fmt((100 * UCB.dI) / UCB.IL, 0)}’i)`],
    ['R_S', '0,33 Ω / 2 W', `I_max = 1/R_S = ${fmt(UCB.Imax, 1)} A; anma yükünde tepe ${fmt(UCB.Ipk, 2)} A`],
    ['Q1 / D1', 'IRF540N / 1N5819', 'Kapı ≈ 10,7 V sürülür; drenaj V_o + V_F ≈ 18,4 V görür. 1N5819 1 A’lik: daha büyük yükte 1N5822'],
    ['R_k, C_k', '47 kΩ, 10 nF', `Sıfır ${fmt(1 / (2 * Math.PI * UCB.Rc * UCB.Cc), 0)} Hz’te; düşük frekansta kazanç yüksek, kalıcı hata ≈ 0`],
  ],
  procedure: [
    'Devreyi çalıştır ve V_o ölçü aletinin 18 V’a oturmasını bekle. Zaman yavaş akar: her darbe ayrı hesaplanır.',
    'Osiloskopta CH1’de (drenaj, 10 V/bölme) 0 ile ≈ 18,4 V arasında kare dalga, CH2’de (R_S, 0,2 V/bölme) iletim boyunca yükselen rampa görülmeli. Periyodu okuyup f’yi bul.',
    'İletim süresini periyoda bölerek D’yi ölç; CH2’nin en yüksek noktasından tepe akımını hesapla (I = V / R_S).',
    'I_g ampermetresinden (ortalamayı gösterir) giriş gücünü, V_o²/R’den çıkış gücünü bul ve verimi hesapla.',
    'Girişi 15 V yap: V_o’nun değişmediğini, D’nin küçüldüğünü gözle.',
    'Girişi 12 V’a al, R_yük’ü 8 Ω yap: CH2 tepesi 1 V’ta kırpılır, V_o düşer ve “akım sınırında” uyarısı çıkar.',
    'U1’in türünü UC3842 yap: 12 V, 16 V’luk kalkış eşiğinin altında kaldığı için darbe üretilmez; çıkışta yalnız L1 ve D1’den geçen ≈ 11,6 V kalır.',
  ],
  expected: [
    ['Ölçüm', 'Kuram', 'Simülasyon'],
    ['V_o', `${fmt(UCB.Vo, 1)} V`, `${fmt(SIM_SMPS.uc.vo, 1)} V`],
    ['Anahtarlama frekansı', `${fmt(UCB.f / 1000, 1)} kHz`, `${fmt(SIM_SMPS.uc.f, 1)} kHz`],
    ['Görev oranı D', `%${fmt(UCB.D * 100, 1)}`, `%${fmt(SIM_SMPS.uc.D, 1)}`],
    ['Bobin akımı dalgalanması ΔI_L', `${fmt(UCB.dI, 2)} A`, `${fmt(SIM_SMPS.uc.dI, 2)} A`],
    ['R_S tepe gerilimi', `${fmt(UCB.Ipk * UCB.Rs, 2)} V`, `${fmt(SIM_SMPS.uc.vs, 2)} V`],
    ['Görev oranı (V_g = 15 V)', `%${fmt((1 - 15 / (UCB.Vo + UCB.VF)) * 100, 1)}`, `%${fmt(SIM_SMPS.uc.d15, 1)}`],
    ['Tepe akımı (R_yük = 8 Ω, sınırda)', `${fmt(UCB.Imax, 2)} A`, `${fmt(SIM_SMPS.uc.ipkOver, 2)} A`],
  ],
  errors: [
    'ISENSE boşta ya da GND’de bırakılır → akım ölçülmez, darbe hiç erken kapanmaz; bobin doyar ve Q1 yanar → ISENSE doğrudan R_S’nin üst ucuna gitmeli.',
    'R_T doğrudan 12 V’a bağlanır → frekans besleme gerilimiyle değişir → R_T VREF’e (5 V, pin 8) bağlanmalı.',
    'Gerçek devrede ISENSE’e süzgeç konmaz → Q1 açılırken oluşan sivri darbe akımı sınırı erken tetikler, V_o tutmaz → 1 kΩ + 470 pF süzgeç ekle.',
    'R1 ile R2 yer değiştirir → V_o = 2,5·(1 + 10/62) ≈ 2,9 V istenir, yükseltici girişin altına inemediği için darbe hiç gelmez, çıkış ≈ 11,6 V’ta kalır.',
  ],
  questions: [
    'Ölçülen D, 1 − V_g/(V_o + V_F) hesabından neden biraz büyüktür?',
    'R_S 0,33 Ω yerine 0,15 Ω olsaydı kısa süreli aşırı yükte bobin akımı nereye kadar çıkardı? 3 A’lik bobinde ne olur?',
    'Aynı devrede 12 V’tan 30 V üretilseydi D kaç olurdu ve hangi yeni sorun çıkardı?',
    'Gerilim kipine göre akım kipinin giriş gerilimi değişince üstünlüğü nedir?',
    'UC3842 bu devrede çalışmadığı halde şebeke adaptörlerinde neden tercih edilir?',
  ],
  answers: [
    `Hesap Q1’i, R_S’yi ve bobinin direncini kayıpsız sayar. İletimde bobine düşen gerilim V_g’den I·(r_L + r_ds + R_S) ≈ ${fmt(UCB.IL * (UCB.rL + UCB.rds + UCB.Rs), 2)} V eksiktir; aynı enerjiyi depolamak için anahtar biraz daha uzun açık kalmalıdır.`,
    `Sınır 1 V/0,15 Ω ≈ ${fmt(1 / 0.15, 1)} A olur. 3 A’lik bobinin çekirdeği doyar, endüktansı düşer ve akım bir sonraki darbede çok daha hızlı yükselir; Q1 ve D1 zarar görür. R_S, bobinin doyma akımına göre seçilir.`,
    `D = 1 − 12/30,4 ≈ %${fmt((1 - 12 / 30.4) * 100, 0)}. %50 aşıldığı için alt harmonik salınım başlar: darbeler bir geniş bir dar olur. R_T/C_T rampasının küçük bir bölümünü (örneğin bir emetör izleyiciyle) ISENSE’e ekleyen eğim dengelemesi gerekir.`,
    'V_g artınca bobin akımı aynı periyot içinde daha hızlı yükselir ve aynı tepe akımına daha erken ulaşır; darbe kendiliğinden kısalır. Gerilim kipinde ise önce çıkışın bozulması, sonra hata yükseltecinin düzeltmesi beklenir.',
    'Şebekede entegre, 300 V’tan yüksek değerli tek bir dirençle beslenip kalkar. 16 V kalkış ile 10 V kapanış arasındaki 6 V’luk pay, yardımcı sargı devreye girene dek VCC kondansatöründeki yükle çalışmaya yeter. 3843’te bu pay yalnız ≈ 0,8 V’tur.',
  ],
  extend: [
    'R2’yi 6,2 kΩ yapıp 27,5 V üret; D ≈ %57’de darbe genişliklerinin periyottan periyoda değişip değişmediğini osiloskopta incele.',
    'U1’i UC3845’e çevir: çıkış frekansının osilatörün yarısına indiğini ve dalgalanmanın iki katına çıktığını ölç.',
    'Mühendislik analizi → Monte Carlo’da R1 ve R2’ye %1 ve %5 tolerans verip V_o’nun dağılımını karşılaştır.',
  ],
};

const TL_REPORT = {
  aim: 'TL494 ile 24 V’tan 5 – 15 V ayarlı düşürücü kurmak; osilatörü, darbe genişlik denetimini, yumuşak kalkışı ve döngü dengelemesini incelemek.',
  safety: SAFE,
  theory: [
    'TL494 gerilim kiplidir: C_T’deki 0 – 3 V testere, FEEDBACK ve DTC gerilimleriyle karşılaştırılır. Testere ikisini de geçince çıkış transistörü açılır; FEEDBACK yükseldikçe darbe daralır.',
    'Osilatör frekansı f ≈ 1,1 / (R_T·C_T).',
    'Çıkış transistörleri (C1, C2) Q1’in kapısını aşağı çeker. Q1 P-kanallıdır: kaynağı 24 V’tadır, kapısı ondan 7 – 8 V aşağı inince iletir. R_GS, transistör kapanınca kapıyı yeniden 24 V’a çeker.',
    'Çıkış, bölücü 1IN+ ucunu 2,5 V’luk referansa eşitleyecek değere oturur: V_o = 2,5 V·(1 + R_üst/R2).',
    `L1 ve C_o ikinci dereceden bir süzgeçtir: f₀ = 1/(2π√(L·C)) ≈ ${fmt(TLB.f0, 0)} Hz üstünde faz 180° döner. C_f bölücüye faz öne alma katar, C_k düşük frekans kazancını yükseltir; ikisi olmadan döngü salınır.`,
    'DTC ucuna C_ss ile verilen 5 V, R_ss üzerinden yavaşça iner: açılışta darbeler sıfırdan başlayıp genişler (yumuşak kalkış).',
  ],
  design: [
    ['Büyüklük', 'Değer', 'Nasıl seçildi'],
    ['R_T, C_T', '12 kΩ, 2,2 nF', `f ≈ 1,1/(R_T·C_T) = ${fmt(TLB.f / 1000, 1)} kHz`],
    ['R1 + ayar, R2', '10 kΩ + 40 kΩ ayarlı, 10 kΩ', `V_o = ${fmt(tlVo(0), 0)} … ${fmt(tlVo(100), 0)} V; %70 konumda ${fmt(TLB.Vo, 1)} V`],
    ['L1', '330 µH', `ΔI_L = (V_g − V_o)·D/(f·L) = ${fmt(TLB.dI, 2)} A`],
    ['C_o', '470 µF / 35 V', `LC köşesi ${fmt(TLB.f0, 0)} Hz, anahtarlama frekansının ${fmt(TLB.f / TLB.f0, 0)}’de biri`],
    ['C_ss, R_ss', '100 nF, 47 kΩ', `DTC 5 V’tan 1 V’a ${fmt(TLB.tss * 1000, 1)} ms’de iner`],
    ['R_GS, R_G', '470 Ω, 1 kΩ (1 W)', 'Kapı gerilimi 24·470/1470 ≈ 7,7 V; iletimde ≈ 0,39 W harcar'],
  ],
  procedure: [
    'Devreyi başlat ve V_o’yu izle: ilk ≈ 3 ms çıkış sıfırdır, sonra yükselir, kısa bir aşımın ardından 12 V’a oturur.',
    'Osiloskopta CH1’de C_T testeresini (0 – 3 V), CH2’de Q1’in drenajını gözle. Testere FEEDBACK gerilimini geçtiği anda drenajın 24 V’a çıktığını doğrula; periyodu ölç.',
    'D’yi ölç ve (V_o + V_F)/(V_g + V_F) ile karşılaştır.',
    '“V_o ayarı” potansiyometresini %0, %50 ve %100 yap; her birinde çıkışı kaydet ve formülle karşılaştır.',
    'I_g ampermetresinin gösterdiği ortalama akımdan giriş gücünü bulup verimi hesapla.',
    'C_f’nin değerini 1 nF’a indir ve yeniden başlat: çıkışın daha uzun süre çınladığını gözle.',
    'R_ss’yi 4,7 kΩ yapıp yumuşak kalkışı kısalt; aşımı karşılaştır.',
  ],
  expected: [
    ['Ölçüm', 'Kuram', 'Simülasyon'],
    ['V_o (ayar %70)', `${fmt(TLB.Vo, 1)} V`, `${fmt(SIM_SMPS.tl.vo, 1)} V`],
    ['V_o (ayar %0)', `${fmt(tlVo(0), 1)} V`, `${fmt(SIM_SMPS.tl.voMin, 1)} V`],
    ['V_o (ayar %100)', `${fmt(tlVo(100), 1)} V`, `${fmt(SIM_SMPS.tl.voMax, 1)} V`],
    ['Anahtarlama frekansı', `${fmt(TLB.f / 1000, 1)} kHz`, `${fmt(SIM_SMPS.tl.f, 1)} kHz`],
    ['Görev oranı D', `%${fmt(TLB.D * 100, 1)}`, `%${fmt(SIM_SMPS.tl.D, 1)}`],
    ['Bobin akımı dalgalanması ΔI_L', `${fmt(TLB.dI, 2)} A`, `${fmt(SIM_SMPS.tl.dI, 2)} A`],
    ['Kalkışta en yüksek V_o', 'aşım beklenir', `${fmt(SIM_SMPS.tl.peak, 1)} V`],
  ],
  errors: [
    'Kullanılmayan ikinci yükseltecin girişleri boşta bırakılır → çıkışı rastgele yükselip darbeleri keser → 2IN+ GND’ye, 2IN− REF’e.',
    'Bölücü 1IN−’ye, referans 1IN+’ya bağlanır → geri besleme pozitif olur, çıkış 24 V’a kadar çıkar → çıkış arttıkça FEEDBACK de artmalı: bölücü 1IN+’da.',
    'Q1 yerine N-kanallı MOSFET takılır → gövde diyotu sürekli iletir, çıkış ≈ 23 V olur → üst anahtar P-kanallı ya da bootstrap’lı N-kanallı olmalı.',
    'C_f unutulur → döngüde faz payı kalmaz, çıkış 12 V çevresinde salınır, bobin öter.',
  ],
  questions: [
    'Kapı direnç bölücüsü R_GS–R_G çıkarılıp C1 doğrudan kapıya bağlansaydı ne olurdu?',
    'Bu devrede LC köşesinin üstünde neden faz öne alma (C_f) gerekir?',
    'V_o’yu 5 V’a indirince verim neden düşer?',
    'OUTPUT CTRL REF’e bağlanırsa bu devrede ne değişir?',
    'İkinci hata yükselteciyle 1,5 A’lik akım sınırı nasıl kurulur?',
  ],
  answers: [
    'C1 iletince kapı ≈ 1 V’a iner ve V_GS ≈ −23 V olur; çoğu MOSFET’in kapısı ±20 V’a dayanır ve delinir. Bölücü V_GS’yi ≈ −7,5 V’ta tutar. Ayrıca R_GS olmadan kapı yükü boşalamaz, Q1 kapanmaz.',
    `Süzgeç ${fmt(TLB.f0, 0)} Hz üstünde ≈ 180° geciktirir; negatif geri beslemenin 180°’siyle toplam 360° olur ve döngü kazancı 1’den büyükken salınım başlar. C_f, R_üst ile 1/(2π·38 kΩ·10 nF) ≈ ${fmt(1 / (2 * Math.PI * 38000 * TLB.Cf), 0)} Hz’te bir sıfır ekleyip geçiş frekansında 40° dolayında faz kazandırır.`,
    `Çıkış gücü 12 V’ta 12 W iken 5 V’ta ≈ ${fmt(25 / 12, 1)} W’a iner, ama entegrenin (≈ 0,18 W) ve diyotun kaybı pek azalmaz. Diyot da periyodun daha uzun bölümünde (1 − D) iletir; 0,4 V’luk düşümü 5 V’un yanında 12 V’a göre daha büyük paydır.`,
    'Transistörler sırayla açılır. C1 ile C2 birleşik olduğundan kapı yine her testerede sürülür, ama TL494 iki darbe arasında ölü süreyi korur; devre aynı biçimde çalışır. Asıl fark, iki ayrı anahtar sürülen push-pull düzende görülür.',
    'GND dönüşüne küçük bir şönt (örneğin 0,1 Ω) konur; 1,5 A’de 0,15 V düşer. Bu gerilim 2IN+’ya, REF’ten bölünmüş 0,15 V 2IN−’ye verilir. Akım sınırı aşınca ikinci yükselteç FEEDBACK’i yükseltir ve darbeyi daraltır: sabit akım kipi.',
  ],
  extend: [
    'Şönt direnç ve ikinci hata yükselteciyle akım sınırı ekleyip sabit gerilim – sabit akım kaynağı kur.',
    'Mühendislik analizi → Geçici hal’de yükü 12 Ω ve 6 Ω yapıp çıkış dalgalanmasını ve verimi karşılaştır.',
    'C1 ve C2’yi ayırıp OUTPUT CTRL’yi REF’e al; iki dirençli yükte push-pull darbelerini mantık analizöründe göster.',
  ],
};

export const META = {
  [NAMES.lm]: {
    lvl: 2,
    lesson: 'l10-regulator',
    desc: `LM2575, bir bobin ve bir Schottky ile 12 V’tan 5 V / 1 A: giriş yalnız ≈ ${fmt(SIM_SMPS.lm.ig, 2)} A çeker, verim ≈ %${fmt(SIM_SMPS.lm.eta, 0)}. Osiloskopta 52 kHz’lik anahtarlama görülür; “Hızlı” benzetime geçince gerçek zamanlı akar.`,
  },
  [NAMES.mc]: {
    lvl: 3,
    lesson: 'l10-regulator',
    desc: `5 V’luk USB beslemesinden op-amp için −12 V / 50 mA: MC34063A ters çeviren düzende. Tepe akımı R_SC ile ≈ ${fmt(MCI.Ipk, 2)} A’de sınırlanır, hafif yükte darbeler atlanır.`,
  },
};
export const UNI_META = {
  [NAMES.uc]: {
    lesson: 'l19-boost',
    desc: `Akım kipli PWM denetleyicisi UC3843, IRF540N ve 150 µH ile 12 V → 18 V / 0,5 A yükseltici: f ≈ ${fmt(UCB.f / 1000, 0)} kHz, D ≈ %${fmt(SIM_SMPS.uc.D, 0)}. Her darbede akım sınırı (1 V / R_S) ve düşük gerilim kilidi denenir.`,
    report: UC_REPORT,
  },
  [NAMES.tl]: {
    lesson: 'l19-buck',
    desc: `TL494 ve P-MOSFET ile 24 V → 5…15 V ayarlı düşürücü: ${fmt(TLB.f / 1000, 0)} kHz, yumuşak kalkış, döngü dengelemesi. Testere ile FEEDBACK karşılaştırmasından PWM’in doğuşu osiloskopta izlenir.`,
    report: TL_REPORT,
  },
};

const EN_TEXT = {
  [NAMES.lm]: ['12 V → 5 V step-down with LM2575', `5 V / 1 A from 12 V with an LM2575, one inductor and a Schottky diode: the input draws only ≈ ${SIM_SMPS.lm.ig.toFixed(2)} A, efficiency ≈ ${SIM_SMPS.lm.eta.toFixed(0)} %. The scope shows the 52 kHz switching; the “Fast” model runs in real time.`],
  [NAMES.mc]: ['−12 V from 5 V with MC34063A', `−12 V / 50 mA for op-amps from a 5 V USB supply: MC34063A in the inverting topology. Peak current is limited to ≈ ${MCI.Ipk.toFixed(2)} A by R_SC, and pulses are skipped at light load.`],
  [NAMES.uc]: ['Current-mode boost with UC3843 (12 → 18 V)', `12 V → 18 V / 0.5 A boost with the UC3843 current-mode PWM controller, an IRF540N and 150 µH: f ≈ ${(UCB.f / 1000).toFixed(0)} kHz, D ≈ ${SIM_SMPS.uc.D.toFixed(0)} %. Try the pulse-by-pulse current limit (1 V / R_S) and the undervoltage lockout.`],
  [NAMES.tl]: ['Adjustable step-down with TL494 (24 → 5…15 V)', `24 V → 5…15 V adjustable step-down with a TL494 and a P-MOSFET: ${(TLB.f / 1000).toFixed(0)} kHz, soft start, loop compensation. The scope shows how PWM is born from comparing the sawtooth with FEEDBACK.`],
};
export const EN = {};
for (const [name, [en, desc]] of Object.entries(EN_TEXT)) {
  EN[name] = en;
  EN[(META[name] || UNI_META[name]).desc] = desc;
}
