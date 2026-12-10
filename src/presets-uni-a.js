// Üniversite standardında projeler (A): analog elektronik ve devre teorisi laboratuvar deneyleri.
// Her proje gerçek bir lab föyüne karşılık gelir: tasarım değerleri E12/E24 serisinden, ölçüm aletleri bağlı,
// META'daki "report" alanı amaç / kuram / tasarım hesabı / yöntem / beklenen sonuç / rapor sorularını içerir.
// Tasarım tablosundaki sayılar aşağıdaki sabitlerden kodla hesaplanır; "Simülasyon" sütunu
// tests/presets-uni-a.test.js'te ölçülen değerlerin yuvarlanmış hâlidir (test ikisini karşılaştırır).
import { table } from './presets-extra.js';
import { BJT_MODELS } from './parts/semi.js';
import { VT } from './parts/util.js';
import { ntcR } from './parts/basic.js';

const G = 'Üniversite: analog elektronik ve devre teorisi';

/** Ondalık virgüllü sayı */
export const fmt = (v, d = 2) => v.toFixed(d).replace('.', ',').replace(/^-/, '−');
const par = (a, b) => (a * b) / (a + b);
const k = (r) => `${fmt(r / 1000, r % 1000 ? 1 : 0)} kΩ`;

/** ±V çift besleme + toprak. Dönen: { sp (+V kaynağı), sn (−V kaynağı), g (toprak) } */
function dual(add, W, x, z, v = 12) {
  const sp = add('dcsupply', { voltage: v }, { x, z: z - 4 }, 1);
  const sn = add('dcsupply', { voltage: v }, { x, z: z + 4 }, 1);
  const g = add('ground', {}, { x: x + 4, z });
  sp.label = `+${v} V`;
  sn.label = `−${v} V`;
  W(sp, '−', g, 0, 'black');
  W(sn, '+', g, 0, 'black');
  return { sp, sn, g };
}
/** TL072/TL074 beslemesi */
function powerOp(W, u, P, vcc = 'VCC', vee = 'GND') {
  W(u, vcc, P.sp, '+', 'red');
  W(u, vee, P.sn, '−', 'blue');
}

// ================================================================ 1. Ortak emetörlü yükselteç

export const CE = { Vcc: 12, R1: 22000, R2: 4700, RC: 2200, RE: 470, RL: 10000, vin: 0.003, f: 1000 };
{
  const m = BJT_MODELS.npn.BC547;
  CE.beta = m.bf;
  CE.vth = (CE.Vcc * CE.R2) / (CE.R1 + CE.R2);
  CE.rth = par(CE.R1, CE.R2);
  let ic = 3e-3;
  for (let i = 0; i < 80; i++) ic = (CE.beta * (CE.vth - VT * Math.log(ic / m.Is))) / (CE.rth + (CE.beta + 1) * CE.RE);
  CE.Ic = ic;
  CE.Vbe = VT * Math.log(ic / m.Is);
  CE.Vce = CE.Vcc - ic * CE.RC - (ic * (CE.beta + 1) * CE.RE) / CE.beta;
  CE.gm = ic / VT;
  CE.rpi = CE.beta / CE.gm;
  CE.Rload = par(CE.RC, CE.RL);
  CE.Av = CE.gm * CE.Rload; // baypaslı |A_v|
  CE.Av0 = (CE.beta * CE.Rload) / (CE.rpi + (CE.beta + 1) * CE.RE); // baypassız |A_v|
  CE.Rin = par(CE.rth, CE.rpi);
}

function ceAmp() {
  const { c, add, W } = table();
  const ps = add('dcsupply', { voltage: CE.Vcc }, { x: -15, z: 3 }, 1);
  const gnd = add('ground', {}, { x: -11, z: 9 });
  const fg = add('funcgen', { waveform: 'sine', freq: CE.f, amplitude: CE.vin }, { x: -15, z: -6 }, 1);
  const cin = add('electrolytic', { capacitance: 10, ratedVoltage: 25 }, { x: -10, z: -3 });
  const r1 = add('resistor', { resistance: CE.R1 }, { x: -6, z: -6 }, 1);
  const r2 = add('resistor', { resistance: CE.R2 }, { x: -6, z: 4 }, 1);
  const q = add('npn', { model: 'BC547' }, { x: -1, z: -1 });
  const am = add('multimeter', { mode: 'a' }, { x: 3, z: -10 });
  const rc = add('resistor', { resistance: CE.RC }, { x: 3, z: -5 }, 1);
  const vm = add('multimeter', { mode: 'vdc' }, { x: 3, z: 2 });
  const re = add('resistor', { resistance: CE.RE }, { x: -1, z: 6 }, 1);
  const sw = add('switch', { closed: true }, { x: 3, z: 7 }, 1);
  const ce = add('electrolytic', { capacitance: 1000, ratedVoltage: 16 }, { x: 6, z: 7 }, 1);
  const cout = add('electrolytic', { capacitance: 10, ratedVoltage: 25 }, { x: 8, z: -4 });
  const rl = add('resistor', { resistance: CE.RL }, { x: 10, z: 2 }, 1);
  const sc = add('scope', { timeDiv: 0.0005, vDiv1: 0.005, vDiv2: 0.5 }, { x: 14, z: -6 });
  r1.label = 'R1';
  r2.label = 'R2';
  rc.label = 'R_C';
  re.label = 'R_E';
  rl.label = 'R_L';
  cin.label = 'C_giriş';
  cout.label = 'C_çıkış';
  ce.label = 'C_E (baypas)';
  sw.label = 'Baypas';
  am.label = 'I_C';
  vm.label = 'V_CE';
  W(ps, '−', gnd, 0, 'black');
  W(ps, '+', am, 0, 'red');
  W(am, 1, rc, 0, 'red');
  W(rc, 1, q, 'C', 'orange');
  W(ps, '+', r1, 0, 'red');
  W(r1, 1, q, 'B', 'blue');
  W(r2, 0, q, 'B', 'blue');
  W(r2, 1, gnd, 0, 'black');
  W(q, 'E', re, 0, 'green');
  W(re, 1, gnd, 0, 'black');
  W(q, 'E', sw, 0, 'green');
  W(sw, 1, ce, '+', 'green');
  W(ce, '−', gnd, 0, 'black');
  W(fg, 'Çıkış', cin, '−', 'yellow');
  W(cin, '+', q, 'B', 'blue');
  W(fg, 'GND', gnd, 0, 'black');
  W(q, 'C', cout, '+', 'orange');
  W(cout, '−', rl, 0, 'orange');
  W(rl, 1, gnd, 0, 'black');
  W(vm, 0, q, 'C', 'orange');
  W(vm, 1, q, 'E', 'green');
  W(sc, 'CH1', fg, 'Çıkış', 'yellow');
  W(sc, 'CH2', rl, 0, 'cyan');
  W(sc, 'GND', gnd, 0, 'black');
  return c;
}

// ================================================================ 2. Enstrümantasyon yükselteci + Wheatstone köprüsü

export const INA = { Vs: 5, Rb: 10000, R5: 10000, RG: 2200, R3: 10000, R4: 10000, T0: 25, T1: 35 };
INA.G1 = 1 + (2 * INA.R5) / INA.RG;
INA.G = INA.G1 * (INA.R4 / INA.R3);
/** NTC üst kolda: V_B = V_s·R_b/(R_b + R_NTC); V_A = V_s/2. V_d = V_B − V_A */
INA.vd = (T) => INA.Vs * (INA.Rb / (INA.Rb + ntcR(T)) - 0.5);
INA.Vd1 = INA.vd(INA.T1);
INA.Vo1 = INA.G * INA.Vd1;
INA.Vcm = INA.Vs / 2;

function instAmp() {
  const { c, add, W } = table();
  const P = dual(add, W, -15, 1);
  const vb = add('dcsupply', { voltage: INA.Vs }, { x: -15, z: -9 }, 1);
  const ra = add('resistor', { resistance: INA.Rb, kind: 'metal', tolerance: 1 }, { x: -8, z: -6 }, 1);
  const rb = add('resistor', { resistance: INA.Rb, kind: 'metal', tolerance: 1 }, { x: -8, z: 3 }, 1);
  const rc = add('resistor', { resistance: INA.Rb, kind: 'metal', tolerance: 1 }, { x: -4, z: 3 }, 1);
  const th = add('ntc', { temperature: INA.T0 }, { x: -4, z: -6 }, 1);
  const vd = add('multimeter', { mode: 'vdc' }, { x: -8, z: 8 });
  const u = add('tl074', {}, { x: 2, z: 0 });
  const r5a = add('resistor', { resistance: INA.R5 }, { x: 0, z: -7 });
  const r5b = add('resistor', { resistance: INA.R5 }, { x: 0, z: 7 });
  const rg = add('resistor', { resistance: INA.RG }, { x: -3, z: 0 }, 1);
  const r3a = add('resistor', { resistance: INA.R3 }, { x: 7, z: -7 });
  const r4a = add('resistor', { resistance: INA.R4 }, { x: 11, z: -7 });
  const r3b = add('resistor', { resistance: INA.R3 }, { x: 7, z: 7 });
  const r4b = add('resistor', { resistance: INA.R4 }, { x: 11, z: 7 });
  const vo = add('multimeter', { mode: 'vdc' }, { x: 14, z: 0 });
  vb.label = 'V_köprü';
  ra.label = 'R_a';
  rb.label = 'R_b';
  rc.label = 'R_c';
  th.label = 'R_x (NTC)';
  vd.label = 'V_d';
  rg.label = 'R_G';
  r5a.label = 'R5 (üst)';
  r5b.label = 'R5 (alt)';
  r3a.label = 'R3';
  r4a.label = 'R4';
  r3b.label = 'R3′';
  r4b.label = 'R4′';
  vo.label = 'V_çıkış';
  powerOp(W, u, P, 'VCC+', 'VCC−');
  // köprü: sol kol R_a / R_b (A = V_s/2), sağ kol NTC (üst) / R_c (B)
  W(vb, '−', P.g, 0, 'black');
  W(vb, '+', ra, 0, 'red');
  W(vb, '+', th, 0, 'red');
  W(ra, 1, rb, 0, 'orange');
  W(rb, 1, P.g, 0, 'black');
  W(th, 1, rc, 0, 'green');
  W(rc, 1, P.g, 0, 'black');
  W(vd, 0, th, 1, 'green'); // + ucu B
  W(vd, 1, ra, 1, 'orange'); // − ucu A
  // giriş katı: A1 (+ ← A), A2 (+ ← B), R_G iki eviren giriş arasında
  W(ra, 1, u, 'IN1+', 'orange');
  W(th, 1, u, 'IN2+', 'green');
  W(u, 'IN1−', rg, 0, 'purple');
  W(rg, 1, u, 'IN2−', 'purple');
  W(u, 'OUT1', r5a, 0, 'yellow');
  W(r5a, 1, u, 'IN1−', 'yellow');
  W(u, 'OUT2', r5b, 0, 'yellow');
  W(r5b, 1, u, 'IN2−', 'yellow');
  // fark katı: A3, V_çıkış = (R4/R3)·(v_O2 − v_O1)
  W(u, 'OUT1', r3a, 0, 'blue');
  W(r3a, 1, u, 'IN3−', 'blue');
  W(u, 'IN3−', r4a, 0, 'blue');
  W(r4a, 1, u, 'OUT3', 'blue');
  W(u, 'OUT2', r3b, 0, 'cyan');
  W(r3b, 1, u, 'IN3+', 'cyan');
  W(u, 'IN3+', r4b, 0, 'cyan');
  W(r4b, 1, P.g, 0, 'black');
  // kullanılmayan dördüncü op-amp: gerilim izleyici, girişi toprakta
  W(u, 'IN4+', P.g, 0, 'black');
  W(u, 'IN4−', u, 'OUT4', 'black');
  W(vo, 0, u, 'OUT3', 'orange');
  W(vo, 1, P.g, 0, 'black');
  return c;
}

// ================================================================ 3. Sallen–Key Butterworth alçak geçiren

export const SK = { R1: 15000, R2: 8200, C1: 22e-9, C2: 10e-9, amp: 1 };
SK.w0 = 1 / Math.sqrt(SK.R1 * SK.R2 * SK.C1 * SK.C2);
SK.fc = SK.w0 / (2 * Math.PI);
SK.Q = Math.sqrt(SK.R1 * SK.R2 * SK.C1 * SK.C2) / (SK.C2 * (SK.R1 + SK.R2));
/** Birim kazançlı ikinci derece alçak geçirenin genlik cevabı */
SK.H = (f) => {
  const x = f / SK.fc;
  return 1 / Math.hypot(1 - x * x, x / SK.Q);
};

function sallenKey() {
  const { c, add, W } = table();
  const P = dual(add, W, -15, 1);
  const fg = add('funcgen', { waveform: 'sine', freq: 100, amplitude: SK.amp }, { x: -9, z: -7 }, 1);
  const r1 = add('resistor', { resistance: SK.R1 }, { x: -4, z: -3 });
  const r2 = add('resistor', { resistance: SK.R2 }, { x: 1, z: -3 });
  const c1 = add('capacitor', { capacitance: SK.C1 * 1e6, kind: 'film' }, { x: 1, z: -8 });
  const c2 = add('capacitor', { capacitance: SK.C2 * 1e6, kind: 'film' }, { x: 2, z: 4 }, 1);
  const u = add('tl072', {}, { x: 7, z: 1 });
  const sc = add('scope', { timeDiv: 0.002, vDiv1: 0.5, vDiv2: 0.5 }, { x: 14, z: 6 });
  r1.label = 'R₁';
  r2.label = 'R₂';
  c1.label = 'C₁';
  c2.label = 'C₂';
  powerOp(W, u, P);
  W(fg, 'GND', P.g, 0, 'black');
  W(fg, 'Çıkış', r1, 0, 'yellow');
  W(r1, 1, r2, 0, 'yellow');
  W(r1, 1, c1, 0, 'green');
  W(c1, 1, u, 'OUT1', 'green');
  W(r2, 1, u, 'IN1+', 'yellow');
  W(u, 'IN1+', c2, 0, 'yellow');
  W(c2, 1, P.g, 0, 'black');
  W(u, 'IN1−', u, 'OUT1', 'green');
  // kullanılmayan ikinci yarı: izleyici, girişi toprakta
  W(u, 'IN2+', P.g, 0, 'black');
  W(u, 'IN2−', u, 'OUT2', 'black');
  W(sc, 'CH1', fg, 'Çıkış', 'yellow');
  W(sc, 'CH2', u, 'OUT1', 'cyan');
  W(sc, 'GND', P.g, 0, 'black');
  return c;
}

// ================================================================ 4. Gevşemeli (relaxation) osilatör

export const RLX = { R1: 10000, R2: 4700, R: 33000, C: 1e-6, Vsat: 12 - 1.5 };
RLX.beta = RLX.R2 / (RLX.R1 + RLX.R2);
RLX.T = 2 * RLX.R * RLX.C * Math.log((1 + RLX.beta) / (1 - RLX.beta));
RLX.f = 1 / RLX.T;
RLX.vth = RLX.beta * RLX.Vsat;

function relaxOsc() {
  const { c, add, W } = table();
  const P = dual(add, W, -15, 1);
  const u = add('tl072', {}, { x: -2, z: 1 });
  const r1 = add('resistor', { resistance: RLX.R1 }, { x: 4, z: 7 });
  const r2 = add('resistor', { resistance: RLX.R2 }, { x: -2, z: 8 }, 1);
  const r = add('resistor', { resistance: RLX.R }, { x: 2, z: -6 });
  const cc = add('capacitor', { capacitance: RLX.C * 1e6, kind: 'film' }, { x: -7, z: -4 }, 1);
  const sc = add('scope', { timeDiv: 0.02, vDiv1: 5, vDiv2: 2 }, { x: 12, z: 0 });
  r1.label = 'R₁';
  r2.label = 'R₂';
  r.label = 'R';
  cc.label = 'C';
  powerOp(W, u, P);
  W(u, 'OUT1', r1, 1, 'orange');
  W(r1, 0, u, 'IN1+', 'orange');
  W(u, 'IN1+', r2, 0, 'blue');
  W(r2, 1, P.g, 0, 'black');
  W(u, 'OUT1', r, 1, 'green');
  W(r, 0, u, 'IN1−', 'green');
  W(u, 'IN1−', cc, 0, 'green');
  W(cc, 1, P.g, 0, 'black');
  W(u, 'IN2+', P.g, 0, 'black');
  W(u, 'IN2−', u, 'OUT2', 'black');
  W(sc, 'CH1', u, 'OUT1', 'yellow');
  W(sc, 'CH2', cc, 0, 'cyan');
  W(sc, 'GND', P.g, 0, 'black');
  return c;
}

// ================================================================ 5. Seri RLC rezonans

export const RLC = { L: 0.1, RLw: 20, C: 220e-9, R: 100, Rg: 50, amp: 5 };
RLC.f0 = 1 / (2 * Math.PI * Math.sqrt(RLC.L * RLC.C));
RLC.Rt = RLC.R + RLC.RLw + RLC.Rg;
RLC.Z0 = Math.sqrt(RLC.L / RLC.C);
RLC.Q = RLC.Z0 / RLC.Rt;
RLC.BW = RLC.f0 / RLC.Q;
RLC.f1 = RLC.f0 * (Math.sqrt(1 + 1 / (4 * RLC.Q * RLC.Q)) - 1 / (2 * RLC.Q));
RLC.f2 = RLC.f1 + RLC.BW;
RLC.Erms = RLC.amp / Math.SQRT2;
/** Frekansa göre V_R (RMS) */
RLC.vr = (f) => {
  const w = 2 * Math.PI * f;
  return (RLC.Erms * RLC.R) / Math.hypot(RLC.Rt, w * RLC.L - 1 / (w * RLC.C));
};
RLC.vc0 = (RLC.Erms / RLC.Rt) * RLC.Z0;

function seriesRlc() {
  const { c, add, W } = table();
  const gnd = add('ground', {}, { x: -10, z: 8 });
  const fg = add('funcgen', { waveform: 'sine', freq: 500, amplitude: RLC.amp }, { x: -14, z: 0 }, 1);
  const ind = add('inductor', { inductance: RLC.L * 1000, resistance: RLC.RLw }, { x: -7, z: -5 });
  const cc = add('capacitor', { capacitance: RLC.C * 1e6, kind: 'film', ratedVoltage: 63 }, { x: 0, z: -5 });
  const r = add('resistor', { resistance: RLC.R }, { x: 5, z: 1 }, 1);
  const mr = add('multimeter', { mode: 'vac' }, { x: 9, z: 1 }, 1);
  const mc = add('multimeter', { mode: 'vac' }, { x: 0, z: -10 });
  const sc = add('scope', { timeDiv: 0.0005, vDiv1: 2, vDiv2: 1 }, { x: 13, z: 7 });
  ind.label = 'L';
  cc.label = 'C';
  r.label = 'R';
  mr.label = 'V_R (RMS)';
  mc.label = 'V_C (RMS)';
  W(fg, 'GND', gnd, 0, 'black');
  W(fg, 'Çıkış', ind, 0, 'red');
  W(ind, 1, cc, 0, 'orange');
  W(cc, 1, r, 0, 'orange');
  W(r, 1, gnd, 0, 'black');
  W(mr, 0, r, 0, 'blue');
  W(mr, 1, r, 1, 'black');
  W(mc, 0, cc, 0, 'green');
  W(mc, 1, cc, 1, 'green');
  W(sc, 'CH1', fg, 'Çıkış', 'yellow');
  W(sc, 'CH2', r, 0, 'cyan');
  W(sc, 'GND', gnd, 0, 'black');
  return c;
}

// ================================================================ 6. Evirici integratör: kare → üçgen

export const INT = { R: 10000, C: 100e-9, Rp: 1e6, amp: 1, f: 200, Rg: 50 };
INT.tau = (INT.R + INT.Rg) * INT.C;
INT.pp = (INT.amp * (1 / (2 * INT.f))) / INT.tau; // Δv = V·(T/2)/RC
INT.fp = 1 / (2 * Math.PI * INT.Rp * INT.C);
INT.slope = INT.amp / INT.tau;

function integrator() {
  const { c, add, W } = table();
  const P = dual(add, W, -15, 1);
  const fg = add('funcgen', { waveform: 'square', freq: INT.f, amplitude: INT.amp }, { x: -9, z: -6 }, 1);
  const r = add('resistor', { resistance: INT.R }, { x: -4, z: -2 });
  const cc = add('capacitor', { capacitance: INT.C * 1e6, kind: 'film' }, { x: 2, z: -6 });
  const rp = add('resistor', { resistance: INT.Rp }, { x: 2, z: -10 });
  const u = add('tl072', {}, { x: 3, z: 2 });
  const sc = add('scope', { timeDiv: 0.002, vDiv1: 1, vDiv2: 1 }, { x: 13, z: 4 });
  r.label = 'R';
  cc.label = 'C';
  rp.label = 'R_p';
  powerOp(W, u, P);
  W(fg, 'GND', P.g, 0, 'black');
  W(fg, 'Çıkış', r, 0, 'yellow');
  W(r, 1, u, 'IN1−', 'yellow');
  W(u, 'IN1−', cc, 0, 'green');
  W(cc, 1, u, 'OUT1', 'green');
  W(u, 'IN1−', rp, 0, 'green');
  W(rp, 1, u, 'OUT1', 'green');
  W(u, 'IN1+', P.g, 0, 'black');
  W(u, 'IN2+', P.g, 0, 'black');
  W(u, 'IN2−', u, 'OUT2', 'black');
  W(sc, 'CH1', fg, 'Çıkış', 'yellow');
  W(sc, 'CH2', u, 'OUT1', 'cyan');
  W(sc, 'GND', P.g, 0, 'black');
  return c;
}

// ================================================================ dışa aktarım

export const UNI_A_PROJECTS = [
  { group: G, name: 'Ortak emetörlü BJT yükselteç (BC547)', build: ceAmp },
  { group: G, name: 'Enstrümantasyon yükselteci ve NTC köprüsü', build: instAmp },
  { group: G, name: 'Sallen–Key Butterworth alçak geçiren süzgeç', build: sallenKey },
  { group: G, name: 'Op-amp gevşemeli osilatör (Schmitt + RC)', build: relaxOsc },
  { group: G, name: 'Seri RLC rezonans: Q ve bant genişliği', build: seriesRlc },
  { group: G, name: 'Op-amp integratör: kareden üçgen dalga', build: integrator },
];

// ================================================================ laboratuvar föyleri

/** Simülasyonda ölçülen değerler (tests/presets-uni-a.test.js bunları yeniden ölçüp ±%3 içinde doğrular). */
export const UNI_A_SIM = {
  ceIc: 2.94, // mA
  ceVce: 4.15,
  ceAv: 204,
  ceAv0: 3.74,
  inaVd: 529, // mV
  inaVo: 5.34,
  inaG: 10.09,
  skG100: 1.0,
  skGc: 0.703,
  skG2: 0.239,
  skG4: 0.06,
  rlxF: 22.7,
  rlxCap: 6.6,
  rlxOut: 20.9,
  rlcVr: 2.06,
  rlcVc: 13.8,
  rlcV1: 1.51,
  rlcV2: 1.42,
  intPp: 2.37,
  intSlope: 1.0, // V/ms
  intPp2: 1.18,
};
const S = UNI_A_SIM;
const dB = (g) => `${fmt(20 * Math.log10(g), 1)} dB`;
const HDR = ['Büyüklük', 'Değer', 'Nasıl seçildi'];
const EXP = ['Ölçüm', 'Kuram', 'Simülasyon'];

const CE_FL = 1 / (2 * Math.PI * (CE.Rin + 50) * 10e-6);
const CE_REPORT = {
  aim: 'Gerilim bölücü ile kutuplanmış, emetörü baypaslı BC547 ortak emetörlü yükseltecin DC çalışma noktasını (I_C, V_CE) ve küçük sinyal gerilim kazancını ölçüp hibrit-π modeliyle karşılaştırmak.',
  theory: [
    'Thevenin eşdeğeri: V_TH = V_CC·R2/(R1 + R2), R_TH = R1 ∥ R2; taban çevresi: V_TH = I_B·R_TH + V_BE + (β + 1)·I_B·R_E',
    'I_C = β·(V_TH − V_BE) / (R_TH + (β + 1)·R_E); (β + 1)·R_E ≫ R_TH olduğunda I_C β’dan neredeyse bağımsızdır',
    'Küçük sinyal: g_m = I_C/V_T, r_π = β/g_m, V_T = kT/q ≈ 25,85 mV',
    'Baypaslı (C_E kısa devre): A_v = −g_m·(R_C ∥ R_L); baypassız: A_v = −β·(R_C ∥ R_L)/(r_π + (β + 1)·R_E) ≈ −(R_C ∥ R_L)/R_E',
    'Giriş direnci R_giriş = R_TH ∥ r_π; kuplaj kondansatörünün alt kesimi f_alt = 1/(2π·(R_giriş + R_jen)·C_giriş)',
  ],
  design: [
    HDR,
    ['V_TH ; R_TH', `${fmt(CE.vth)} V ; ${fmt(CE.rth / 1000)} kΩ`, 'R1 = 22 kΩ, R2 = 4,7 kΩ: bölücü akımı taban akımının ~40 katı (kararlı kutuplama)'],
    ['I_C (β = 250)', `${fmt(CE.Ic * 1000)} mA`, `V_BE = V_T·ln(I_C/I_S) ≈ ${fmt(CE.Vbe, 3)} V ile yinelemeli çözüm`],
    ['V_CE', `${fmt(CE.Vce)} V`, 'V_CC − I_C·R_C − I_E·R_E: aktif bölgede, iki yöne salınım payı var'],
    ['g_m ; r_π', `${fmt(CE.gm * 1000, 0)} mS ; ${fmt(CE.rpi / 1000)} kΩ`, 'Q noktasından hibrit-π parametreleri'],
    ['|A_v| baypaslı', fmt(CE.Av, 0), `g_m·(R_C ∥ R_L) = g_m·${fmt(CE.Rload / 1000)} kΩ (R_C = 2,2 kΩ, R_L = 10 kΩ)`],
    ['|A_v| baypassız', fmt(CE.Av0), 'R_E = 470 Ω AC geri beslemesi: kazanç ≈ R_C ∥ R_L / R_E'],
    ['R_giriş ; f_alt', `${fmt(CE.Rin / 1000)} kΩ ; ${fmt(CE_FL, 0)} Hz`, 'C_giriş = 10 µF: 1 kHz ölçüm frekansı alt kesimin çok üstünde; C_E = 1000 µF'],
  ],
  procedure: [
    '1. Jeneratör genliğini 0 V’a al. I_C multimetresini (A kademesi, R_C’ye seri) ve V_CE multimetresini (V ⎓, kollektör–emetör) oku.',
    '2. Ölçtüğün I_C ve V_CE’yi tasarım tablosuyla karşılaştır; V_B ve V_E’yi de ölçüp V_BE’yi bul.',
    '3. Jeneratörü 1 kHz, 3 mV tepe sinüse ayarla (Baypas anahtarı kapalı). Osiloskopta CH1 = giriş (5 mV/bölme), CH2 = R_L üzerindeki çıkış.',
    '4. CH2/CH1 tepe-tepe oranından |A_v|’yi hesapla; iki dalga arasındaki faz farkını not et.',
    '5. Baypas anahtarını aç (C_E devre dışı); CH2 ölçeğini küçült ve kazancı yeniden ölç.',
    '6. Baypaslı durumda girişi 10 mV’a çıkarıp çıkışın tepe ve dip yarılarının simetrisini gözle (doğrusal olmama).',
  ],
  expected: [
    EXP,
    ['I_C (DC)', `${fmt(CE.Ic * 1000)} mA`, `${fmt(S.ceIc)} mA`],
    ['V_CE (DC)', `${fmt(CE.Vce)} V`, `${fmt(S.ceVce)} V`],
    ['|A_v| baypaslı (1 kHz)', fmt(CE.Av, 0), fmt(S.ceAv, 0)],
    ['|A_v| baypassız', fmt(CE.Av0), fmt(S.ceAv0)],
    ['Giriş–çıkış fazı', '180°', '180° (evirici)'],
  ],
  questions: [
    'β = 150 olan bir transistörle (2N2222) I_C ne kadar değişir? Bu kutuplama yöntemini taban direnciyle kutuplamayla karşılaştır.',
    'Baypaslı kazanç neden sıcaklığa duyarlıdır, baypassız kazanç neden değildir? g_m’nin sıcaklıkla değişimini kullanarak açıkla.',
    'Giriş 10 mV’a çıkınca çıkış dalgasının iki yarısı neden farklı genlikte olur? I_C = I_S·e^(V_BE/V_T) ifadesinden yola çık.',
    'R_E’nin yalnızca bir kısmını baypaslayarak (ör. 100 Ω baypassız + 370 Ω baypaslı) kazancı ≈ 18’e nasıl ayarlarsın?',
    'C_giriş = 1 µF olsaydı alt kesim frekansı kaç olurdu ve 100 Hz’de kazanç ne olurdu?',
  ],
};

const INA_REPORT = {
  aim: 'Üç op-amplı enstrümantasyon yükseltecini kurup NTC’li Wheatstone köprüsünün küçük fark gerilimini yükseltmek; fark kazancını ölçmek ve köprünün ortak mod gerilimini bastırdığını göstermek.',
  theory: [
    'Köprü çıkışı: V_d = V_B − V_A = V_s·(R_c/(R_c + R_x) − 1/2); dengede (R_x = R_c) V_d = 0, her iki uç V_s/2 ortak mod gerilimindedir',
    'NTC: R_x(T) = R₂₅·exp(B·(1/T − 1/298,15 K)), R₂₅ = 10 kΩ, B = 3950 K; ısınınca direnç düşer, V_B yükselir',
    'Giriş katı (A1, A2 evirmeyen): fark kazancı G₁ = 1 + 2·R5/R_G, ortak mod kazancı 1 (R_G’den ortak mod akımı geçmez); girişler köprüyü yüklemez',
    'Fark katı (A3): V_çıkış = (R4/R3)·(v_O2 − v_O1); toplam G = (1 + 2·R5/R_G)·(R4/R3)',
    'CMRR = 20·log(G_d/G_cm): fark katındaki direnç uyumsuzluğu ortak mod kazancını sıfırdan uzaklaştırır, bu yüzden ±%1 ya da daha iyi eşlenmiş dirençler kullanılır',
  ],
  design: [
    HDR,
    ['R_G', '2,2 kΩ', 'G ≈ 10 için R_G = 2·R5/(G − 1) = 2,22 kΩ → E12: 2,2 kΩ'],
    ['R5 (iki adet)', '10 kΩ', 'Giriş katı geri besleme dirençleri; tek R_G ile kazanç ayarı'],
    ['R3 = R4 = R3′ = R4′', '10 kΩ, ±%1', 'Birim kazançlı fark katı; eşleşme CMRR’yi belirler'],
    ['G = (1 + 2R5/R_G)·R4/R3', fmt(INA.G), 'Tek dirençle (R_G) ayarlanan toplam fark kazancı'],
    ['V_s ; V_cm', `${fmt(INA.Vs, 0)} V ; ${fmt(INA.Vcm, 1)} V`, 'NTC öz ısınması < 1 mW: (2,5 V)²/10 kΩ ≈ 0,63 mW'],
    ['R_x (35 °C)', `${fmt(ntcR(INA.T1) / 1000)} kΩ`, 'B = 3950 K ilişkisinden'],
    ['V_d ; V_çıkış (35 °C)', `${fmt(INA.Vd1 * 1000, 0)} mV ; ${fmt(INA.Vo1)} V`, 'TL074 ±12 V beslemede ±10,5 V doyumunun altında kalır'],
  ],
  procedure: [
    '1. ±12 V beslemeyi ve 5 V köprü kaynağını aç. NTC 25 °C’de: V_d ve V_çıkış multimetrelerini oku (denge).',
    '2. Köprünün A ve B noktalarını ayrı ayrı toprağa göre ölç: ortak mod gerilimi V_cm’yi not et.',
    '3. Köprü kaynağını 10 V’a çıkar (V_cm iki katına çıkar, köprü dengede kalır); V_çıkış’ın değişmediğini doğrula, sonra 5 V’a geri al.',
    '4. NTC sıcaklığını 35 °C yap; V_d’yi (köprü fark gerilimi) ve V_çıkış’ı oku.',
    '5. G = V_çıkış/V_d oranını hesapla ve 1 + 2R5/R_G ile karşılaştır.',
    '6. NTC’yi 25…45 °C arasında 5 °C adımlarla değiştirip V_çıkış–T eğrisini çiz; doğrusallığını yorumla.',
  ],
  expected: [
    EXP,
    ['V_çıkış (25 °C, denge)', '0 V', '< 5 mV'],
    ['V_çıkış (denge, V_s = 10 V → V_cm = 5 V)', '0 V', '< 5 mV'],
    ['V_d (35 °C)', `${fmt(INA.Vd1 * 1000, 0)} mV`, `${fmt(S.inaVd, 0)} mV`],
    ['V_çıkış (35 °C)', `${fmt(INA.Vo1)} V`, `${fmt(S.inaVo)} V`],
    ['G = V_çıkış/V_d', fmt(INA.G), fmt(S.inaG)],
  ],
  questions: [
    'V_d’yi yükseltmek için tek bir op-amplı fark yükselteci yeterli olmaz mıydı? Köprünün çıkış direncinin (≈ 5 kΩ) fark yükseltecinin kazancını ve CMRR’sini nasıl bozacağını hesapla.',
    'R4′ %1 büyük olsaydı ortak mod kazancı ve V_cm = 2,5 V’ta çıkıştaki hata kaç mV olurdu? CMRR’yi dB olarak bul.',
    'NTC köprüsünün çıkışı sıcaklıkla neden doğrusal değildir? 25–45 °C aralığında doğrusallaştırmak için ne önerirsin?',
    'Kazancı 100’e çıkarmak için R_G kaç olmalı? Bu durumda 35 °C’de çıkış ne olur, devre neyle sınırlanır?',
    'Köprüyü AC ile beslemenin (taşıyıcılı ölçüm) op-amp ofset ve 1/f gürültüsü açısından üstünlüğü nedir?',
  ],
};

const SK_REPORT = {
  aim: 'Birim kazançlı ikinci derece Sallen–Key alçak geçiren süzgeci Butterworth (Q ≈ 0,707) olarak tasarlamak; genlik cevabını birkaç frekansta ölçüp köşe frekansında −3 dB’i ve −40 dB/dekad söndürmeyi doğrulamak.',
  theory: [
    'H(s) = ω₀² / (s² + (ω₀/Q)·s + ω₀²); op-amp gerilim izleyici olarak çalışır, geçiş bandı kazancı 1',
    'ω₀ = 1/√(R₁R₂C₁C₂), Q = √(R₁R₂C₁C₂) / (C₂·(R₁ + R₂)); C₁ çıkıştan geri besleme kondansatörüdür',
    '|H(f)| = 1/√((1 − x²)² + (x/Q)²), x = f/f_c; Butterworth (Q = 1/√2) için |H| = 1/√(1 + x⁴): geçiş bandı en düz',
    'f = f_c’de |H| = 1/√2 (−3 dB); f ≫ f_c’de |H| ≈ (f_c/f)²: −40 dB/dekad, −12 dB/oktav',
  ],
  design: [
    HDR,
    ['C₂ ; C₁', '10 nF ; 22 nF', 'C₁/C₂ ≥ 4Q² = 2 olmalı; E12’de 2,2 oranı'],
    ['R₁ ; R₂', '15 kΩ ; 8,2 kΩ', `Eşit dirençle Q = ${fmt(Math.sqrt(2.2) / 2, 3)} olurdu; R₁/R₂ ≈ 1,83 oranı Q’yu 0,707’ye çeker`],
    ['Q', fmt(SK.Q, 3), '√(R₁R₂C₁C₂)/(C₂(R₁ + R₂))'],
    ['f_c', `${fmt(SK.fc, 0)} Hz`, '1/(2π√(R₁R₂C₁C₂)) ≈ 1 kHz hedefi'],
    ['|H(2f_c)| ; |H(4f_c)|', `${fmt(SK.H(2 * SK.fc), 3)} ; ${fmt(SK.H(4 * SK.fc), 4)}`, `${dB(SK.H(2 * SK.fc))} ; ${dB(SK.H(4 * SK.fc))}`],
    ['Op-amp', 'TL072, ±12 V', 'JFET girişli: giriş akımı R’lerde ofset üretmez'],
  ],
  procedure: [
    '1. Jeneratörü 1 V tepe sinüs, 100 Hz’e ayarla; osiloskopta CH1 = giriş, CH2 = çıkış (0,5 V/bölme).',
    '2. CH2/CH1 tepe-tepe oranıyla geçiş bandı kazancını ölç.',
    `3. Frekansı ${fmt(SK.fc, 0)} Hz’e (f_c) getir; kazancı ve CH1–CH2 faz farkını (kuram −90°) ölç.`,
    '4. Kazancın tam 0,707 olduğu frekansı ince ayarla bul ve f_c’nin ölçülen değeri olarak kaydet.',
    `5. ${fmt(2 * SK.fc, 0)} Hz ve ${fmt(4 * SK.fc, 0)} Hz’de ölçüm yap; zaman tabanını 0,5 ms/bölmeye, CH2’yi 0,1 V/bölmeye al.`,
    '6. Ölçtüğün noktaları log-log (dB–log f) eksende çiz, söndürme eğimini dB/dekad olarak bul.',
  ],
  expected: [
    EXP,
    ['|H| (100 Hz)', fmt(SK.H(100), 3), fmt(S.skG100, 3)],
    [`|H| (f_c = ${fmt(SK.fc, 0)} Hz)`, `${fmt(SK.H(SK.fc), 3)} (${dB(SK.H(SK.fc))})`, `${fmt(S.skGc, 3)} (${dB(S.skGc)})`],
    ['|H| (2·f_c)', `${fmt(SK.H(2 * SK.fc), 3)} (${dB(SK.H(2 * SK.fc))})`, `${fmt(S.skG2, 3)} (${dB(S.skG2)})`],
    ['|H| (4·f_c)', `${fmt(SK.H(4 * SK.fc), 3)} (${dB(SK.H(4 * SK.fc))})`, `${fmt(S.skG4, 3)} (${dB(S.skG4)})`],
  ],
  questions: [
    'C₁ ile C₂’nin yerleri değiştirilirse Q kaç olur? Genlik cevabında ne gözlersin?',
    'Aynı f_c’yi birinci derece RC süzgeçle elde etseydin 4·f_c’deki söndürme kaç dB olurdu? İkisini karşılaştır.',
    'Bileşenlerin ±%5 toleransı f_c ve Q’yu en kötü durumda ne kadar kaydırır? Duyarlılık ifadesini türet.',
    'Op-amp’ın sonlu kazanç-bant genişliği çarpımı (TL072: 3 MHz) yüksek frekansta süzgecin söndürmesini neden bozar?',
    'Aynı yapıyla 4. derece Butterworth yapmak için iki katın Q değerleri ne olmalıdır?',
  ],
};

const RLX_LN = Math.log((1 + RLX.beta) / (1 - RLX.beta));
const RLX_REPORT = {
  aim: 'Op-amp Schmitt tetikleyici ve RC zamanlama devresinden oluşan gevşemeli (relaxation) osilatörün frekansını ve eşik gerilimlerini hesaplayıp osiloskopla ölçmek.',
  theory: [
    'Schmitt tetikleyici: R₁ (çıkış → +giriş) ve R₂ (+giriş → toprak) pozitif geri besleme; β = R₂/(R₁ + R₂), eşikler ±β·V_sat (histerezis 2β·V_sat)',
    'Kondansatör R üzerinden çıkışın ulaştığı ±V_sat’a doğru üstel dolar: v_C(t) = V_sat − (V_sat + β·V_sat)·e^(−t/RC)',
    'v_C eşiğe ulaşınca çıkış devrilir; bir yarım periyot t₁ = RC·ln((1 + β)/(1 − β))',
    'Simetrik doyumda: T = 2RC·ln((1 + β)/(1 − β)), f = 1/(2RC·ln((1 + β)/(1 − β))); β = 0,5 için T ≈ 2,2·RC',
    'Çıkış kare dalga (±V_sat), kondansatör gerilimi üstel parçalardan oluşan üçgene benzer dalga (tepe-tepe 2β·V_sat)',
  ],
  design: [
    HDR,
    ['β = R₂/(R₁ + R₂)', fmt(RLX.beta, 3), 'R₁ = 10 kΩ, R₂ = 4,7 kΩ'],
    ['ln((1 + β)/(1 − β))', fmt(RLX_LN, 3), 'β < 0,5: daha küçük histerezis, periyot ≈ 1,33·RC'],
    ['RC', `${fmt(RLX.R * RLX.C * 1000, 0)} ms`, 'R = 33 kΩ, C = 1 µF (film)'],
    ['T ; f', `${fmt(RLX.T * 1000, 1)} ms ; ${fmt(RLX.f, 1)} Hz`, '2RC·ln((1 + β)/(1 − β))'],
    ['V_sat', `±${fmt(RLX.Vsat, 1)} V`, 'TL072, ±12 V besleme: çıkış raylara ≈ 1,5 V yaklaşır'],
    ['Eşikler ±β·V_sat', `±${fmt(RLX.vth)} V`, 'Kondansatör bu iki değer arasında salınır'],
  ],
  procedure: [
    '1. ±12 V beslemeyi aç; osiloskopta CH1 = çıkış (5 V/bölme), CH2 = kondansatör (2 V/bölme), zaman tabanı 20 ms/bölme.',
    '2. Çıkış kare dalgasının tepe değerlerini (+V_sat, −V_sat) ölç.',
    '3. Kondansatör geriliminin tepe ve dip değerlerini ölç; β·V_sat eşikleriyle karşılaştır.',
    '4. Ardışık iki yükselen kenar arasından periyodu ölç, frekansı hesapla.',
    '5. R₂’yi 10 kΩ yap (β = 0,5) ve periyodu yeniden ölç; T ≈ 2,2·RC bağıntısını doğrula.',
    '6. R’yi 15 kΩ yap; frekansın R ile ters orantılı değiştiğini göster.',
  ],
  expected: [
    EXP,
    ['f', `${fmt(RLX.f, 1)} Hz`, `${fmt(S.rlxF, 1)} Hz`],
    ['v_C tepe-tepe (2β·V_sat)', `${fmt(2 * RLX.vth)} V`, `${fmt(S.rlxCap)} V`],
    ['Çıkış tepe-tepe (2·V_sat)', `${fmt(2 * RLX.Vsat, 1)} V`, `${fmt(S.rlxOut, 1)} V`],
  ],
  questions: [
    'Pozitif doyum +10,5 V, negatif doyum −9 V olsaydı periyot ve görev oranı nasıl değişirdi? Formülü genelleştir.',
    'Op-amp’ın sonlu dönüş hızı (slew rate) yüksek frekansta periyodu nasıl etkiler? TL072 (13 V/µs) ile LM358 (0,5 V/µs) karşılaştır.',
    'Kondansatör gerilimini bir integratörle değiştirirsen (kare–üçgen fonksiyon üreteci) üçgen neden tam doğrusal olur?',
    'Görev oranını frekansı değiştirmeden ayarlamak için R’ye ne eklersin?',
    'Barkhausen ölçütü bu osilatöre neden uygulanmaz? Gevşemeli ve harmonik osilatörleri karşılaştır.',
  ],
};

const RLC_REPORT = {
  aim: 'Seri RLC devresinin frekans cevabını ölçerek rezonans frekansını, kalite faktörünü ve bant genişliğini bulmak; rezonansta kondansatör geriliminin kaynaktan büyük olduğunu göstermek.',
  theory: [
    'Z(f) = R_T + j(ωL − 1/(ωC)), R_T = R + R_L(sargı) + R_jen (50 Ω); I = E/|Z|, V_R = I·R',
    'f₀ = 1/(2π√(LC)): X_L = X_C, Z = R_T (en küçük), akım en büyük ve kaynakla aynı fazda',
    'Q = (1/R_T)·√(L/C) = ω₀L/R_T; bant genişliği BW = f₂ − f₁ = f₀/Q',
    'Yarı güç frekansları: f₁,₂ = f₀·(√(1 + 1/(4Q²)) ∓ 1/(2Q)); bu noktalarda akım I_max/√2, faz ±45°',
    'Rezonansta V_C = V_L = Q·E: reaktif elemanlarda kaynaktan büyük gerilim (gerilim büyümesi)',
  ],
  design: [
    HDR,
    ['L ; C', '100 mH (R_L = 20 Ω) ; 220 nF', 'f₀ ≈ 1 kHz, jeneratör aralığında'],
    ['R ; R_T', `100 Ω ; ${fmt(RLC.Rt, 0)} Ω`, 'Akım ölçme direnci + sargı + jeneratör iç direnci'],
    ['f₀', `${fmt(RLC.f0, 0)} Hz`, '1/(2π√(LC))'],
    ['√(L/C) ; Q', `${fmt(RLC.Z0, 0)} Ω ; ${fmt(RLC.Q)}`, 'Karakteristik empedans / R_T'],
    ['BW', `${fmt(RLC.BW, 0)} Hz`, 'f₀/Q'],
    ['f₁ ; f₂', `${fmt(RLC.f1, 0)} Hz ; ${fmt(RLC.f2, 0)} Hz`, 'Yarı güç noktaları'],
    ['E (RMS) ; V_C(f₀)', `${fmt(RLC.Erms)} V ; ${fmt(RLC.vc0, 1)} V`, '5 V tepe sinüs; Q·E (kondansatör 63 V’luk seçildi)'],
  ],
  procedure: [
    '1. Jeneratörü 5 V tepe sinüse ayarla; V_R (RMS) ve V_C (RMS) multimetrelerini AC kademesinde bağla.',
    '2. 500 Hz – 2 kHz arasında 100 Hz adımlarla V_R’yi ölç, I = V_R/R’yi hesapla ve tabloya yaz.',
    `3. V_R’nin en büyük olduğu frekansı ince ayarla bul (beklenen ${fmt(RLC.f0, 0)} Hz); osiloskopta CH1–CH2 fazının sıfır olduğunu doğrula.`,
    '4. Rezonansta V_C’yi ölç ve kaynak geriliminin RMS değeriyle oranla (Q).',
    '5. V_R’nin en büyük değerin 0,707 katına indiği iki frekansı (f₁ < f₀ < f₂) bul; BW = f₂ − f₁ ve Q = f₀/BW hesapla.',
    '6. R’yi 47 Ω yapıp ölçümü tekrarla; eğrinin daraldığını ve V_C’nin arttığını göster.',
  ],
  expected: [
    EXP,
    [`V_R (f₀ = ${fmt(RLC.f0, 0)} Hz)`, `${fmt(RLC.vr(RLC.f0))} V`, `${fmt(S.rlcVr)} V`],
    ['V_C (f₀)', `${fmt(RLC.vc0, 1)} V`, `${fmt(S.rlcVc, 1)} V`],
    [`V_R (f₁ = ${fmt(RLC.f1, 0)} Hz)`, `${fmt(RLC.vr(RLC.f1))} V`, `${fmt(S.rlcV1)} V`],
    [`V_R (f₂ = ${fmt(RLC.f2, 0)} Hz)`, `${fmt(RLC.vr(RLC.f2))} V`, `${fmt(S.rlcV2)} V`],
    ['Q = V_C/E', fmt(RLC.Q), fmt(S.rlcVc / RLC.Erms)],
  ],
  questions: [
    'Ölçtüğün Q ile √(L/C)/R hesabı arasındaki farkın kaynakları nelerdir? Jeneratör iç direnci ve sargı direncini hesaba katmazsan Q kaç çıkardı?',
    'V_C’nin en büyük olduğu frekans tam olarak f₀ mıdır? V_C(f) ifadesinin türevini alarak göster.',
    'Aynı L ve C ile paralel RLC devresinde rezonansta empedans ve kaynak akımı nasıl davranır?',
    'Radyo alıcısında 10 kHz bant genişliğiyle 1 MHz’e ayar yapmak için Q kaç olmalı? Bu Q için R ne olmalı (L = 100 µH)?',
    'f₁ ve f₂’nin geometrik ortalamasının f₀’a eşit olduğunu (f₀² = f₁·f₂) ölçümlerinle doğrula.',
  ],
};

const INT_REPORT = {
  aim: 'Paralel geri besleme dirençli pratik evirici integratörle kare dalgayı üçgen dalgaya dönüştürmek; çıkış eğimini ve tepe-tepe değerini ölçüp v_ç = −(1/RC)∫v_g dt bağıntısını doğrulamak.',
  theory: [
    'İdeal evirici integratör: v_ç(t) = −(1/RC)·∫v_g dt, H(jω) = −1/(jωRC): kazanç −20 dB/dekad, faz +90° (eviriciyle)',
    'Kare giriş ±V: her yarım periyotta çıkış eğimi ∓V/RC; üçgen tepe-tepe Δv = V·(T/2)/RC = V/(2f·RC)',
    'R_p ∥ C: DC kazancını −R_p/R ile sınırlar, ofset ve giriş akımı kaynaklı kaymayla doymayı önler; f_p = 1/(2π·R_p·C) altında devre evirici yükseltece döner',
    'Jeneratörün 50 Ω iç direnci R ile seri: etkin zaman sabiti (R + 50 Ω)·C',
  ],
  design: [
    HDR,
    ['R ; C', '10 kΩ ; 100 nF (film)', 'RC ≈ 1 ms: 200 Hz’de yarım periyot (2,5 ms) RC’nin 2,5 katı'],
    ['(R + R_jen)·C', `${fmt(INT.tau * 1000, 3)} ms`, 'Jeneratörün 50 Ω iç direnci dahil'],
    ['R_p', '1 MΩ', `DC kazancı R_p/R = 100; f_p = ${fmt(INT.fp, 2)} Hz ≪ 200 Hz`],
    ['Eğim V/RC', `${fmt(INT.slope / 1000, 3)} V/ms`, '±1 V kare giriş'],
    ['Δv (200 Hz)', `${fmt(INT.pp)} V`, 'V/(2f·RC); TL072 ±12 V doyumunun çok altında'],
    ['Δv (400 Hz)', `${fmt(INT.pp / 2)} V`, 'Frekansla ters orantılı'],
  ],
  procedure: [
    '1. Jeneratörü ±1 V (1 V tepe) kare dalga, 200 Hz’e ayarla; osiloskopta CH1 = giriş, CH2 = çıkış (1 V/bölme, 2 ms/bölme).',
    '2. Çıkışın üçgen olduğunu ve girişin pozitif yarısında aşağı indiğini (evirici) gözle.',
    '3. Üçgenin tepe-tepe değerini ve bir rampanın eğimini (ΔV/Δt) ölç.',
    '4. Çıkışın DC ortalamasını ölç; R_p’nin ofseti nasıl sınırladığını tartış.',
    '5. Frekansı 400 Hz’e çıkar; tepe-tepe değerin yarıya indiğini doğrula.',
    '6. Girişi sinüse çevir ve 100 Hz–1 kHz arasında kazanç ve fazı ölç; −20 dB/dekad eğimi göster.',
  ],
  expected: [
    EXP,
    ['Δv (200 Hz)', `${fmt(INT.pp)} V`, `${fmt(S.intPp)} V`],
    ['Rampa eğimi', `${fmt(INT.slope / 1000, 3)} V/ms`, `${fmt(S.intSlope)} V/ms`],
    ['Δv (400 Hz)', `${fmt(INT.pp / 2)} V`, `${fmt(S.intPp2)} V`],
    ['Çıkış DC ortalaması', '0 V', '< 0,1 V'],
  ],
  questions: [
    'Ölçtüğün tepe-tepe değeri kuramla karşılaştır: jeneratörün 50 Ω iç direncinin ve R_p’nin etkisini ayrı ayrı hesapla (her biri yüzde kaç?) ve kalan farkın olası kaynaklarını tartış.',
    'R_p çıkarılırsa girişte 2 mV ofset varken çıkış kaç saniyede +10,5 V doyuma ulaşır?',
    'Kare dalganın görev oranı %50’den farklı olursa (ör. %60) çıkışta ne olur? R_p olmadan ve R_p ile ayrı ayrı açıkla.',
    'Aynı devrede R ile C’nin yerini değiştirirsen ne elde edersin? Bu devrenin pratikteki gürültü sorununu ve çözümünü açıkla.',
    '20 Hz’lik kare dalga uygulanırsa çıkış neden üçgen olmaktan çıkar? f_p ile ilişkilendir.',
  ],
};

export const UNI_A_META = {
  'Ortak emetörlü BJT yükselteç (BC547)': {
    lvl: 3,
    lesson: 'l17-ce',
    desc: `Gerilim bölücü kutuplamalı, emetörü baypaslı BC547 yükselteç: I_C ≈ ${fmt(CE.Ic * 1000)} mA, V_CE ≈ ${fmt(CE.Vce, 1)} V; 1 kHz’de kazanç ≈ ${fmt(CE.Av, 0)} (baypas açılınca ≈ ${fmt(CE.Av0, 1)}).`,
    report: CE_REPORT,
  },
  'Enstrümantasyon yükselteci ve NTC köprüsü': {
    lvl: 3,
    lesson: 'l22-wheatstone',
    desc: `Üç op-amplı (TL074) enstrümantasyon yükselteci, NTC’li Wheatstone köprüsünün fark gerilimini G = 1 + 2·10k/2,2k ≈ ${fmt(INA.G, 1)} kat yükseltir; 2,5 V ortak mod gerilimi bastırılır, 35 °C’de çıkış ≈ ${fmt(INA.Vo1, 1)} V.`,
    report: INA_REPORT,
  },
  'Sallen–Key Butterworth alçak geçiren süzgeç': {
    lvl: 3,
    lesson: 'l18-sallenkey',
    desc: `R₁ = 15k, R₂ = 8,2k, C₁ = 22 nF, C₂ = 10 nF ile ikinci derece Butterworth süzgeç: f_c ≈ ${fmt(SK.fc, 0)} Hz, Q ≈ ${fmt(SK.Q, 2)}; köşe frekansında −3 dB, üstünde −40 dB/dekad.`,
    report: SK_REPORT,
  },
  'Op-amp gevşemeli osilatör (Schmitt + RC)': {
    lvl: 3,
    lesson: 'l18-osilator',
    desc: `Schmitt tetikleyici (β = ${fmt(RLX.beta, 2)}) ve 33 kΩ / 1 µF RC: f = 1/(2RC·ln((1+β)/(1−β))) ≈ ${fmt(RLX.f, 1)} Hz kare dalga; kondansatör ±${fmt(RLX.vth, 1)} V arasında salınır.`,
    report: RLX_REPORT,
  },
  'Seri RLC rezonans: Q ve bant genişliği': {
    lvl: 3,
    lesson: 'l16-rezonans',
    desc: `L = 100 mH, C = 220 nF, R = 100 Ω: f₀ ≈ ${fmt(RLC.f0, 0)} Hz, Q ≈ ${fmt(RLC.Q, 1)}, BW ≈ ${fmt(RLC.BW, 0)} Hz. Rezonansta kondansatör gerilimi ≈ ${fmt(RLC.vc0, 0)} V, kaynağın ${fmt(RLC.Q, 1)} katı.`,
    report: RLC_REPORT,
  },
  'Op-amp integratör: kareden üçgen dalga': {
    lvl: 3,
    lesson: 'l18-integrator',
    desc: `R = 10 kΩ, C = 100 nF, R_p = 1 MΩ’lu evirici integratör: ±1 V, 200 Hz kare dalga ≈ ${fmt(INT.pp, 1)} V tepe-tepe üçgene dönüşür (Δv = V/(2f·RC)).`,
    report: INT_REPORT,
  },
};
