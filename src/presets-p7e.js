// Proje partisi p7e — projesi olmayan 12 üniversite dersine (26–29. seviye) birer föylü laboratuvar projesi.
// Kalıp presets-p6f.js ile aynıdır: tasarım değerleri aşağıdaki sabitlerden kodla hesaplanır, UNI_META[ad].report
// bir lab föyüdür. Föylerdeki "Simülasyon" sütunu P7E_SIM'den gelir; tests/presets-p7e.test.js bu değerleri yeniden
// ölçüp hem kuramla hem föyle karşılaştırır.
import { table } from './presets-extra.js';

const GA = 'Üniversite: analog elektronik ve devre teorisi';
const GP = 'Üniversite: güç elektroniği ve kontrol';
const GD = 'Üniversite: sayısal ve gömülü sistemler';

/** Ondalık virgüllü sayı */
export const fmt = (v, d = 2) => v.toFixed(d).replace('.', ',').replace(/^-/, '−');
/** İngilizce metin için ondalık noktalı sayı */
const fe = (v, d = 2) => v.toFixed(d).replace(/^-/, '−');
const par = (a, b) => (a * b) / (a + b);
const rad = (d) => (d * Math.PI) / 180;
const deg = (r) => (r * 180) / Math.PI;
const W50 = 2 * Math.PI * 50;
/** Karmaşık sayı yardımcıları ([re, im]) */
const cx = {
  add: (a, b) => [a[0] + b[0], a[1] + b[1]],
  mul: (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]],
  div: (a, b) => {
    const d = b[0] * b[0] + b[1] * b[1];
    return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d];
  },
  abs: (a) => Math.hypot(a[0], a[1]),
  par: (a, b) => cx.div(cx.mul(a, b), cx.add(a, b)),
};
const bisect = (f, lo, hi) => {
  for (let k = 0; k < 80; k++) {
    const m = (lo + hi) / 2;
    if (f(lo) * f(m) <= 0) hi = m;
    else lo = m;
  }
  return (lo + hi) / 2;
};

/** ±V çift besleme + toprak */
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
/** RC ortalama alıcı + DC multimetre (hi–lo arasındaki gerilimin ortalaması) */
function averager(add, W, hi, lo, x, z, label) {
  const r = add('resistor', { resistance: 10000 }, { x, z });
  const cf = add('capacitor', { capacitance: 22, kind: 'film', ratedVoltage: 63 }, { x: x + 4, z: z + 3 }, 1);
  const m = add('multimeter', { mode: 'vdc' }, { x: x + 4, z: z - 3 });
  r.label = 'R_ort';
  cf.label = 'C_ort';
  m.label = label;
  W(hi[0], hi[1], r, 0, 'green');
  W(r, 1, cf, 0, 'green');
  W(cf, 1, lo[0], lo[1], 'black');
  W(m, 0, cf, 0, 'green');
  W(m, 1, cf, 1, 'black');
  return m;
}

// ======================================================================================
// P1. Doğrultuculu akü şarjı (l26-dogrultucu)
/** 15 V AC → köprü → akü (12 V) + seri 10 Ω. V_D: 1N4007’nin ≈ 0,7 A tepe akımındaki ileri gerilimi. */
export const CHG = { Vrms: 15, f: 50, Vb: 12, R: 10, VD: 0.85, Rint: 0.2 };
CHG.Vm = CHG.Vrms * Math.SQRT2;
CHG.E = CHG.Vb + 2 * CHG.VD;
CHG.Rt = CHG.R + CHG.Rint;
CHG.th1 = Math.asin(CHG.E / CHG.Vm);
/** İletim açısı (derece, her alternansta) */
CHG.cond = 180 - 2 * deg(CHG.th1);
CHG.Iavg = (2 * CHG.Vm * Math.cos(CHG.th1) - CHG.E * (Math.PI - 2 * CHG.th1)) / (Math.PI * CHG.Rt);
CHG.Ipk = (CHG.Vm - CHG.E) / CHG.Rt;
CHG.Irms = Math.sqrt(
  ((CHG.Vm ** 2 / 2) * (Math.PI - 2 * CHG.th1 + Math.sin(2 * CHG.th1)) - 4 * CHG.Vm * CHG.E * Math.cos(CHG.th1) + CHG.E ** 2 * (Math.PI - 2 * CHG.th1)) /
    (Math.PI * CHG.Rt ** 2),
);
CHG.PR = CHG.Irms ** 2 * CHG.R;
CHG.Pb = CHG.Vb * CHG.Iavg;
/** 2 Ah aküyü %20’den %80’e doldurma süresi (saat) */
CHG.hours = (0.6 * 2) / CHG.Iavg;

function charger() {
  const { c, add, W } = table();
  const s = add('acsource', { vrms: CHG.Vrms, freq: CHG.f }, { x: -14, z: 0 }, 1);
  const d1 = add('diode', { model: '1N4007' }, { x: -8, z: -5 });
  const d2 = add('diode', { model: '1N4007' }, { x: -4, z: -2 });
  const d3 = add('diode', { model: '1N4007' }, { x: -8, z: 5 });
  const d4 = add('diode', { model: '1N4007' }, { x: -4, z: 2 });
  const bat = add('battery', { voltage: CHG.Vb, internalR: 0 }, { x: 3, z: -4 }, 1);
  const r = add('resistor', { resistance: CHG.R, ratedPower: 5, kind: 'wire' }, { x: 3, z: 4 }, 1);
  const sc = add('scope', { timeDiv: 0.005, vDiv1: 5, vDiv2: 2 }, { x: -2, z: 8 });
  const mr = add('multimeter', { mode: 'vac' }, { x: 13, z: -6 });
  [d1, d2, d3, d4].forEach((d, i) => (d.label = `D${i + 1}`));
  s.label = 'Trafo çıkışı (15 V)';
  bat.label = 'Akü (12 V)';
  r.label = 'R_s (10 Ω)';
  mr.label = 'V_Rs (RMS)';
  // köprü: D1/D2 katotları → +, D3/D4 anotları ← −
  W(s, 'L', d1, 'Anot', 'red');
  W(s, 'N', d2, 'Anot', 'blue');
  W(d1, 'Katot', bat, '+', 'red');
  W(d2, 'Katot', bat, '+', 'red');
  W(bat, '−', r, 0, 'black');
  W(r, 1, d3, 'Anot', 'black');
  W(r, 1, d4, 'Anot', 'black');
  W(d3, 'Katot', s, 'L', 'red');
  W(d4, 'Katot', s, 'N', 'blue');
  W(sc, 'CH1', d1, 'Katot', 'yellow');
  W(sc, 'CH2', r, 0, 'green');
  W(sc, 'GND', r, 1, 'black');
  W(mr, 0, r, 0, 'green');
  W(mr, 1, r, 1, 'black');
  averager(add, W, [r, 0], [r, 1], 7, 3, 'V_Rs (ortalama)');
  return c;
}

// ======================================================================================
// P2. RC faz kaydırmalı tristör dimmer (l26-scr)
/** 24 V, 50 Hz; ayar direnci R (pot 1–orta) + 1 kΩ, C = 1 µF; kapı direnci 1 kΩ; yük 220 Ω. */
export const DIM = { Vrms: 24, C: 1e-6, Rmin: 1000, Pot: 50000, RG: 1000, RL: 220, VG: 0.575, IG: 200e-6, VT: 0.9 };
DIM.Vm = DIM.Vrms * Math.SQRT2;
DIM.Vth = DIM.VG + DIM.IG * DIM.RG;
/** R (Ω) için kapı gerilimi ilk kez eşiği geçtiğinde α (derece). Kapı yüklemesi ihmal: v_C = V_m/√(1+(ωRC)²)·sin(θ − φ) */
DIM.alpha = (R) => {
  const x = W50 * R * DIM.C;
  const phi = Math.atan(x);
  const vc = DIM.Vm / Math.hypot(1, x);
  if (vc <= DIM.Vth) return 180;
  return Math.min(180, deg(phi + Math.asin(DIM.Vth / vc)));
};
DIM.avg = (a) => (DIM.Vm * (1 + Math.cos(rad(a)))) / (2 * Math.PI);
DIM.rms = (a) => (DIM.Vm / 2) * Math.sqrt(1 - a / 180 + Math.sin(2 * rad(a)) / (2 * Math.PI));
DIM.P = (a) => DIM.rms(a) ** 2 / DIM.RL;
/** Ayar konumları (pot %): kısık ve açık */
DIM.posA = 10;
DIM.posB = 40;
DIM.R = (pos) => DIM.Rmin + (pos / 100) * DIM.Pot;
DIM.aA = DIM.alpha(DIM.R(DIM.posA));
DIM.aB = DIM.alpha(DIM.R(DIM.posB));

function dimmer() {
  const { c, add, W } = table();
  const s = add('acsource', { vrms: DIM.Vrms, freq: 50 }, { x: -14, z: 0 }, 1);
  const q = add('scr', {}, { x: -4, z: -6 });
  const rl = add('resistor', { resistance: DIM.RL, ratedPower: 5, kind: 'wire' }, { x: 3, z: 0 }, 1);
  const rmin = add('resistor', { resistance: DIM.Rmin }, { x: -10, z: 3 });
  const pot = add('potentiometer', { resistance: DIM.Pot, position: DIM.posA }, { x: -6, z: 3 });
  const cg = add('capacitor', { capacitance: DIM.C * 1e6, kind: 'film', ratedVoltage: 63 }, { x: -2, z: 6 }, 1);
  const rg = add('resistor', { resistance: DIM.RG }, { x: -1, z: 2 });
  const sc = add('scope', { timeDiv: 0.005, vDiv1: 10, vDiv2: 10 }, { x: 8, z: 7 });
  const mr = add('multimeter', { mode: 'vac' }, { x: 8, z: -7 });
  s.label = 'AC 24 V';
  q.label = 'SCR';
  rl.label = 'R_yük (ısıtıcı)';
  rmin.label = 'R_min';
  pot.label = 'Güç ayarı (pot)';
  cg.label = 'C_t';
  rg.label = 'R_G';
  mr.label = 'V_yük (RMS)';
  W(s, 'L', q, 'A', 'red');
  W(q, 'K', rl, 0, 'orange');
  W(rl, 1, s, 'N', 'black');
  // RC tetikleme: anot → R_min → pot (1–orta) → C_t → katot; C_t gerilimi R_G üzerinden kapıya
  W(s, 'L', rmin, 0, 'red');
  W(rmin, 1, pot, '1', 'purple');
  W(pot, 'Orta', cg, 0, 'purple');
  W(cg, 1, q, 'K', 'orange');
  W(pot, 'Orta', rg, 0, 'purple');
  W(rg, 1, q, 'G', 'purple');
  W(sc, 'CH1', s, 'L', 'yellow');
  W(sc, 'CH2', rl, 0, 'blue');
  W(sc, 'GND', s, 'N', 'black');
  W(mr, 0, rl, 0, 'blue');
  W(mr, 1, rl, 1, 'black');
  averager(add, W, [rl, 0], [rl, 1], 11, -1, 'V_yük (ortalama)');
  return c;
}

// ======================================================================================
// P3. Rezonans süzgeçli H-köprü evirici (l26-evirici)
/** 12 V H-köprü, 50 Hz kare; seri L = 1 H (5 Ω sargı), C = 10 µF; yük 100 Ω */
export const RINV = { Vdc: 12, f: 50, L: 1, RLw: 5, C: 10e-6, R: 100 };
RINV.f0 = 1 / (2 * Math.PI * Math.sqrt(RINV.L * RINV.C));
RINV.Q = Math.sqrt(RINV.L / RINV.C) / (RINV.R + RINV.RLw);
/** n. harmoniğin yük gerilimi tepe değeri */
RINV.vn = (n) => {
  const w = n * 2 * Math.PI * RINV.f;
  const v = (4 * RINV.Vdc) / (n * Math.PI);
  return (v * RINV.R) / Math.hypot(RINV.R + RINV.RLw, w * RINV.L - 1 / (w * RINV.C));
};
RINV.V1 = RINV.vn(1);
RINV.V1rms = RINV.V1 / Math.SQRT2;
{
  let s = 0;
  for (let n = 3; n < 400; n += 2) s += RINV.vn(n) ** 2;
  RINV.THD = Math.sqrt(s) / RINV.V1;
  RINV.Vrms = Math.sqrt((RINV.V1 ** 2 + s) / 2);
}
RINV.P = RINV.Vrms ** 2 / RINV.R;
RINV.Vc = (RINV.V1 / RINV.R) / (2 * Math.PI * RINV.f * RINV.C);
/** Süzgeçsiz (yük doğrudan köprüde) kare dalganın THD’si */
RINV.THDsq = Math.sqrt(Math.PI ** 2 / 8 - 1);

function resInverter() {
  const { c, add, W } = table();
  const s = add('dcsupply', { voltage: RINV.Vdc }, { x: -15, z: 0 }, 1);
  const g = add('funcgen', { waveform: 'square', freq: RINV.f, amplitude: RINV.Vdc / 2, offset: RINV.Vdc / 2, duty: 50 }, { x: -14, z: 7 }, 1);
  const q1 = add('pmos', {}, { x: -8, z: -5 });
  const q2 = add('nmos', { model: 'IRLZ44N' }, { x: -8, z: 5 });
  const q3 = add('pmos', {}, { x: 12, z: -5 });
  const q4 = add('nmos', { model: 'IRLZ44N' }, { x: 12, z: 5 });
  const l = add('inductor', { inductance: RINV.L * 1000, resistance: RINV.RLw }, { x: -3, z: -2 });
  const cc = add('capacitor', { capacitance: RINV.C * 1e6, kind: 'film', ratedVoltage: 100 }, { x: 2, z: -2 });
  const r = add('resistor', { resistance: RINV.R, ratedPower: 5, kind: 'wire' }, { x: 7, z: 0 }, 1);
  const sc = add('scope', { timeDiv: 0.005, vDiv1: 5, vDiv2: 5 }, { x: 1, z: 8 });
  const m = add('multimeter', { mode: 'vac' }, { x: 2, z: -8 });
  s.label = 'V_DC (12 V)';
  g.label = 'Sürücü (50 Hz)';
  q1.label = 'Q1';
  q2.label = 'Q2';
  q3.label = 'Q3';
  q4.label = 'Q4';
  l.label = 'L_r';
  cc.label = 'C_r';
  r.label = 'R_yük';
  m.label = 'V_yük (RMS)';
  for (const q of [q1, q3]) W(q, 'Source', s, '+', 'red');
  for (const q of [q2, q4]) W(q, 'Source', s, '−', 'black');
  W(q1, 'Drain', q2, 'Drain', 'orange');
  W(q3, 'Drain', q4, 'Drain', 'blue');
  W(g, 'Çıkış', q1, 'Gate', 'purple');
  W(g, 'Çıkış', q2, 'Gate', 'purple');
  W(g, 'GND', s, '−', 'black');
  W(q1, 'Drain', q3, 'Gate', 'orange');
  W(q1, 'Drain', q4, 'Gate', 'orange');
  W(q1, 'Drain', l, 0, 'orange');
  W(l, 1, cc, 0, 'green');
  W(cc, 1, r, 0, 'green');
  W(r, 1, q3, 'Drain', 'blue');
  W(sc, 'CH1', q1, 'Drain', 'yellow');
  W(sc, 'CH2', r, 0, 'green');
  W(sc, 'GND', q3, 'Drain', 'black');
  W(m, 0, r, 0, 'green');
  W(m, 1, r, 1, 'black');
  return c;
}

// ======================================================================================
// P4. Tip 1 izleme sistemi (l27-kalici)
/** K = R_f/R = 2, integratör T_i = R_i·C_i = 0,1 s → K_v = K/T_i = 20 s⁻¹; üçgen referans 1 V tepe, 0,5 Hz */
export const TRK = { R: 10000, Rf: 20000, Ri: 10000, Ci: 10e-6, A: 1, f: 0.5 };
TRK.K = TRK.Rf / TRK.R;
TRK.Ti = TRK.Ri * TRK.Ci;
TRK.Kv = TRK.K / TRK.Ti;
TRK.tau = 1 / TRK.Kv;
TRK.slope = 4 * TRK.A * TRK.f;
TRK.ess = TRK.slope / TRK.Kv;

function tracker() {
  const { c, add, W } = table();
  const P = dual(add, W, -15, 0, 9);
  const g = add('funcgen', { waveform: 'triangle', freq: TRK.f, amplitude: TRK.A }, { x: -10, z: -6 }, 1);
  const rr = add('resistor', { resistance: TRK.R }, { x: -6, z: -9 });
  const ry = add('resistor', { resistance: TRK.R }, { x: -6, z: 6 });
  const u1 = add('lm358', {}, { x: -2, z: 0 });
  const rf = add('resistor', { resistance: TRK.Rf }, { x: -1, z: -6 });
  const ri = add('resistor', { resistance: TRK.Ri }, { x: 3, z: -9 });
  const ci = add('capacitor', { capacitance: TRK.Ci * 1e6, kind: 'film' }, { x: 6, z: -6 });
  const u2 = add('lm358', {}, { x: 7, z: 3 });
  const rn1 = add('resistor', { resistance: 10000 }, { x: 3, z: 6 });
  const rn2 = add('resistor', { resistance: 10000 }, { x: 8, z: 8 });
  const ve = add('voltmeter', {}, { x: 12, z: -7 });
  const sc = add('scope', { timeDiv: 0.2, vDiv1: 0.5, vDiv2: 0.5 }, { x: 13, z: 2 });
  g.label = 'Referans r (üçgen)';
  rr.label = 'R_r';
  ry.label = 'R_y';
  rf.label = 'R_f (K = 2)';
  ri.label = 'R_i';
  ci.label = 'C_i';
  u1.label = 'U1 (kontrolör + tesis)';
  u2.label = 'U2 (evirici)';
  rn1.label = 'R_e1';
  rn2.label = 'R_e2';
  ve.label = 'e = r − y';
  sc.label = 'Osiloskop';
  for (const u of [u1, u2]) {
    W(u, 'VCC', P.sp, '+', 'red');
    W(u, 'GND', P.sn, '−', 'blue');
  }
  W(g, 'GND', P.g, 0, 'black');
  // U1/1: a = −K·(r − y) (evirici toplayıcı; geri besleme −y olarak girer)
  W(g, 'Çıkış', rr, 0, 'yellow');
  W(rr, 1, u1, 'IN1−', 'yellow');
  W(ry, 1, u1, 'IN1−', 'blue');
  W(u1, 'IN1+', P.g, 0, 'black');
  W(u1, 'IN1−', rf, 0, 'green');
  W(rf, 1, u1, 'OUT1', 'green');
  // U1/2: tesis = integratör (motor konumu gibi): y′ = −a/T_i
  W(u1, 'OUT1', ri, 0, 'orange');
  W(ri, 1, u1, 'IN2−', 'orange');
  W(u1, 'IN2−', ci, 0, 'orange');
  W(ci, 1, u1, 'OUT2', 'orange');
  W(u1, 'IN2+', P.g, 0, 'black');
  // U2/1: −y (geri besleme için evirici)
  W(u1, 'OUT2', rn1, 0, 'blue');
  W(rn1, 1, u2, 'IN1−', 'blue');
  W(u2, 'IN1−', rn2, 0, 'green');
  W(rn2, 1, u2, 'OUT1', 'green');
  W(u2, 'IN1+', P.g, 0, 'black');
  W(u2, 'OUT1', ry, 0, 'blue');
  // kullanılmayan U2/2 izleyici olarak toprağa
  W(u2, 'IN2+', P.g, 0, 'black');
  W(u2, 'IN2−', u2, 'OUT2', 'white');
  W(ve, '+', g, 'Çıkış', 'yellow');
  W(ve, '−', u1, 'OUT2', 'blue');
  W(sc, 'CH1', g, 'Çıkış', 'yellow');
  W(sc, 'CH2', u1, 'OUT2', 'blue');
  W(sc, 'GND', P.g, 0, 'black');
  return c;
}

// ======================================================================================
// P5. Seri RLC adım cevabı (l27-ikinci)
/** Kare dalga 0 ↔ 1 V, 2 Hz; jeneratör 50 Ω + R + bobin sargısı 10 Ω; L = 1 H, C = 10 µF */
export const RLC = { Rg: 50, R: 150, RLw: 10, L: 1, C: 10e-6, V: 1, f: 2 };
RLC.wn = 1 / Math.sqrt(RLC.L * RLC.C);
RLC.zeta = (R) => ((RLC.Rg + R + RLC.RLw) / 2) * Math.sqrt(RLC.C / RLC.L);
RLC.mp = (z) => (z >= 1 ? 0 : Math.exp((-Math.PI * z) / Math.sqrt(1 - z * z)) * 100);
RLC.tp = (z) => Math.PI / (RLC.wn * Math.sqrt(1 - z * z));
RLC.z1 = RLC.zeta(RLC.R);
/** Kritik sönüm (ζ = 1) için gereken R */
RLC.Rcrit = 2 * Math.sqrt(RLC.L / RLC.C) - RLC.Rg - RLC.RLw;
RLC.R2 = 560;
RLC.z2 = RLC.zeta(RLC.R2);

function rlcStep() {
  const { c, add, W } = table();
  const g = add('funcgen', { waveform: 'square', freq: RLC.f, amplitude: RLC.V / 2, offset: RLC.V / 2, duty: 50 }, { x: -12, z: 0 }, 1);
  const gnd = add('ground', {}, { x: -12, z: 7 });
  const r = add('resistor', { resistance: RLC.R }, { x: -6, z: -5 });
  const l = add('inductor', { inductance: RLC.L * 1000, resistance: RLC.RLw }, { x: 0, z: -5 });
  const cc = add('capacitor', { capacitance: RLC.C * 1e6, kind: 'film', ratedVoltage: 63 }, { x: 5, z: 1 }, 1);
  const sc = add('scope', { timeDiv: 0.01, vDiv1: 0.5, vDiv2: 0.5 }, { x: 0, z: 7 });
  const vm = add('voltmeter', {}, { x: 10, z: 1 }, 1);
  g.label = 'Adım (0 ↔ 1 V, 2 Hz)';
  r.label = 'R (sönüm)';
  l.label = 'L (kütle)';
  cc.label = 'C (yay)';
  vm.label = 'y = v_C';
  W(g, 'GND', gnd, 0, 'black');
  W(g, 'Çıkış', r, 0, 'yellow');
  W(r, 1, l, 0, 'orange');
  W(l, 1, cc, 0, 'green');
  W(cc, 1, gnd, 0, 'black');
  W(sc, 'CH1', g, 'Çıkış', 'yellow');
  W(sc, 'CH2', cc, 0, 'green');
  W(sc, 'GND', gnd, 0, 'black');
  W(vm, '+', cc, 0, 'green');
  W(vm, '−', gnd, 0, 'black');
  return c;
}

// ======================================================================================
// P6. Faz kaydırmalı RC osilatör (l27-kararlilik)
/** Üç CR kademesi (C = 1 µF, R = 10 kΩ; sonuncusu evirici girişi); R_f = 470 kΩ → K = 47 > 29 */
export const PSO = { R: 10000, C: 1e-6, Rf: 470000 };
PSO.RC = PSO.R * PSO.C;
PSO.f = 1 / (2 * Math.PI * Math.sqrt(6) * PSO.RC);
PSO.Kcr = 29;
PSO.K = PSO.Rf / PSO.R;
/** (1 + K)x³ + 6x² + 5x + 1 = 0, x = sRC: karmaşık kök çiftinin gerçek kısmı (1/s) ve sanal kısmı (rad/s) */
PSO.roots = (K) => {
  const a = 1 + K;
  const p = (x) => a * x ** 3 + 6 * x * x + 5 * x + 1;
  const r = bisect(p, -10, 0); // gerçek kök
  // p(x) = (x − r)(a x² + b x + c)
  const b = 6 + a * r;
  const cc = 5 + b * r;
  const re = -b / (2 * a);
  const im = Math.sqrt(Math.max(0, 4 * a * cc - b * b)) / (2 * a);
  return { real: r / PSO.RC, sigma: re / PSO.RC, w: im / PSO.RC };
};
PSO.r = PSO.roots(PSO.K);
PSO.GMdB = 20 * Math.log10(PSO.Kcr / PSO.K);

function phaseShiftOsc() {
  const { c, add, W } = table();
  const P = dual(add, W, -15, 0, 9);
  const u = add('lm358', {}, { x: 4, z: 4 });
  const cs = [0, 1, 2].map((i) => add('capacitor', { capacitance: PSO.C * 1e6, kind: 'film' }, { x: -7 + 5 * i, z: -6 }));
  const rs = [0, 1].map((i) => add('resistor', { resistance: PSO.R }, { x: -5 + 5 * i, z: -1 }, 1));
  const r3 = add('resistor', { resistance: PSO.R }, { x: 9, z: -6 });
  const rf = add('resistor', { resistance: PSO.Rf }, { x: 10, z: 8 });
  const sc = add('scope', { timeDiv: 0.05, vDiv1: 5, vDiv2: 2 }, { x: -4, z: 7 });
  const kick = add('button', {}, { x: -9, z: 4 });
  const rk = add('resistor', { resistance: 100000 }, { x: -6, z: 3 });
  u.label = 'U1 (−K)';
  cs.forEach((x, i) => (x.label = `C${i + 1}`));
  rs.forEach((x, i) => (x.label = `R${i + 1}`));
  r3.label = 'R3 (= R_giriş)';
  rf.label = 'R_f';
  kick.label = 'Dürt';
  rk.label = 'R_dürt';
  W(u, 'VCC', P.sp, '+', 'red');
  W(u, 'GND', P.sn, '−', 'blue');
  // çıkış → C1 → (R1) → C2 → (R2) → C3 → R3 → IN− (sanal toprak)
  W(u, 'OUT1', cs[0], 0, 'orange');
  W(cs[0], 1, cs[1], 0, 'orange');
  W(cs[0], 1, rs[0], 0, 'orange');
  W(rs[0], 1, P.g, 0, 'black');
  W(cs[1], 1, cs[2], 0, 'orange');
  W(cs[1], 1, rs[1], 0, 'orange');
  W(rs[1], 1, P.g, 0, 'black');
  W(cs[2], 1, r3, 0, 'orange');
  W(r3, 1, u, 'IN1−', 'yellow');
  W(u, 'IN1−', rf, 0, 'green');
  W(rf, 1, u, 'OUT1', 'green');
  W(u, 'IN1+', P.g, 0, 'black');
  // kullanılmayan yarı: izleyici, girişi toprakta
  W(u, 'IN2+', P.g, 0, 'black');
  W(u, 'IN2−', u, 'OUT2', 'white');
  // dürtme butonu: +9 V’u 100 kΩ ile ladder’ın ilk düğümüne verir (sıfır denge noktasından çıkış)
  W(kick, 0, P.sp, '+', 'red');
  W(kick, 1, rk, 0, 'red');
  W(rk, 1, rs[0], 0, 'red');
  W(sc, 'CH1', u, 'OUT1', 'yellow');
  W(sc, 'CH2', cs[2], 1, 'blue');
  W(sc, 'GND', P.g, 0, 'black');
  return c;
}

// ======================================================================================
// P7. 74HC138 kod çözücüyle tam toplayıcı (l28-mux)
/** Tam toplayıcı mintermleri: S = Σm(1, 2, 4, 7), C_o = Σm(3, 5, 6, 7) (bit sırası C_i B A → C B A girişi) */
export const DEC = { S: [1, 2, 4, 7], Co: [3, 5, 6, 7] };
DEC.f = (a, b, ci) => ({ s: a ^ b ^ ci, co: (a & b) | (ci & (a ^ b)) });

function decoderAdder() {
  const { c, add, W } = table();
  const ps = add('dcsupply', { voltage: 5 }, { x: -15, z: 0 }, 1);
  const g = add('ground', {}, { x: -15, z: 7 });
  const dip = add('dipswitch', { s1: true, s2: false, s3: false }, { x: -10, z: -3 });
  const pd = [0, 1, 2].map((k) => add('resistor', { resistance: 10000 }, { x: -12 + 4 * k, z: 4 }, 1));
  const dec = add('hc138', {}, { x: -1, z: 0 });
  const an = add('hc08', {}, { x: 6, z: -5 });
  const nd = add('hc00', {}, { x: 6, z: 5 });
  const rS = add('resistor', { resistance: 330 }, { x: 11, z: -3 });
  const rC = add('resistor', { resistance: 330 }, { x: 11, z: 3 });
  const lS = add('led', { color: 'green' }, { x: 15, z: -3 }, 1);
  const lC = add('led', { color: 'red' }, { x: 15, z: 3 }, 1);
  dip.label = 'A B Cᵢ';
  pd.forEach((r, k) => (r.label = `R_${'ABC'[k]}`));
  dec.label = 'U1 (74HC138)';
  an.label = 'U2 (74HC08)';
  nd.label = 'U3 (74HC00)';
  lS.label = 'S';
  lC.label = 'C_o';
  W(ps, '−', g, 0, 'black');
  // girişler: anahtar k → +5 V, sinyal ucu 10 kΩ ile GND’ye çekili
  const sig = [];
  for (let k = 0; k < 3; k++) {
    W(dip, `${k + 1}`, ps, '+', 'red');
    W(dip, `${k + 1}′`, pd[k], 0, ['yellow', 'green', 'blue'][k]);
    W(pd[k], 1, g, 0, 'black');
    sig.push([dip, `${k + 1}′`]);
  }
  // 74HC138: A = anahtar 1, B = anahtar 2, C = anahtar 3 (Cᵢ); G1 = 1, G2A̅ = G2B̅ = 0
  W(sig[0][0], sig[0][1], dec, 0, 'yellow');
  W(sig[1][0], sig[1][1], dec, 1, 'green');
  W(sig[2][0], sig[2][1], dec, 2, 'blue');
  W(dec, 3, g, 0, 'black');
  W(dec, 4, g, 0, 'black');
  W(dec, 5, ps, '+', 'red');
  W(dec, 15, ps, '+', 'red');
  W(dec, 7, g, 0, 'black');
  for (const u of [an, nd]) {
    W(u, 'VCC', ps, '+', 'red');
    W(u, 'GND', g, 0, 'black');
  }
  const Y = (i) => [14, 13, 12, 11, 10, 9, 8, 6][i];
  // S = NAND(AND(Y̅1, Y̅2), AND(Y̅4, Y̅7)) ; C_o = NAND(AND(Y̅3, Y̅5), AND(Y̅6, Y̅7))
  W(dec, Y(1), an, '1A', 'white');
  W(dec, Y(2), an, '1B', 'white');
  W(dec, Y(4), an, '2A', 'white');
  W(dec, Y(7), an, '2B', 'white');
  W(dec, Y(3), an, '3A', 'orange');
  W(dec, Y(5), an, '3B', 'orange');
  W(dec, Y(6), an, '4A', 'orange');
  W(dec, Y(7), an, '4B', 'orange');
  W(an, '1Y', nd, '1A', 'green');
  W(an, '2Y', nd, '1B', 'green');
  W(an, '3Y', nd, '2A', 'red');
  W(an, '4Y', nd, '2B', 'red');
  for (const t of ['3A', '3B', '4A', '4B']) W(nd, t, g, 0, 'black');
  W(nd, '1Y', rS, 0, 'green');
  W(rS, 1, lS, 'Anot', 'green');
  W(lS, 'Katot', g, 0, 'black');
  W(nd, '2Y', rC, 0, 'red');
  W(rC, 1, lC, 'Anot', 'red');
  W(lC, 'Katot', g, 0, 'black');
  return c;
}

// ======================================================================================
// P8. Yarışma butonu: ilk basan kilitler (l28-mandal)
function quizLockout() {
  const { c, add, W } = table();
  const ps = add('dcsupply', { voltage: 5 }, { x: -15, z: 0 }, 1);
  const g = add('ground', {}, { x: -15, z: 7 });
  const b1 = add('button', {}, { x: -10, z: -6 });
  const b2 = add('button', {}, { x: -10, z: 6 });
  const br = add('button', {}, { x: -4, z: 9 });
  const p1 = add('resistor', { resistance: 10000 }, { x: -6, z: -3 }, 1);
  const p2 = add('resistor', { resistance: 10000 }, { x: -6, z: 3 }, 1);
  const pr = add('resistor', { resistance: 10000 }, { x: -9, z: 0 });
  const ff = add('hc74', {}, { x: 1, z: 0 });
  const r1 = add('resistor', { resistance: 330 }, { x: 7, z: -5 });
  const r2 = add('resistor', { resistance: 330 }, { x: 7, z: 5 });
  const l1 = add('led', { color: 'red' }, { x: 12, z: -5 }, 1);
  const l2 = add('led', { color: 'blue' }, { x: 12, z: 5 }, 1);
  b1.label = '1. yarışmacı';
  b2.label = '2. yarışmacı';
  br.label = 'Sunucu: sıfırla';
  p1.label = 'R_c1';
  p2.label = 'R_c2';
  pr.label = 'R_sıfır';
  ff.label = 'U1 (74HC74)';
  l1.label = 'Işık 1';
  l2.label = 'Işık 2';
  W(ps, '−', g, 0, 'black');
  W(ff, 'VCC', ps, '+', 'red');
  W(ff, 'GND', g, 0, 'black');
  // yarışmacı butonları: basınca CLK = 1 (yükselen kenar), bırakınca 10 kΩ ile 0
  W(b1, 0, ps, '+', 'red');
  W(b1, 1, ff, '1CLK', 'yellow');
  W(ff, '1CLK', p1, 0, 'yellow');
  W(p1, 1, g, 0, 'black');
  W(b2, 0, ps, '+', 'red');
  W(b2, 1, ff, '2CLK', 'blue');
  W(ff, '2CLK', p2, 0, 'blue');
  W(p2, 1, g, 0, 'black');
  // çapraz kilit: D1 = Q̅2, D2 = Q̅1 → önce basan ötekinin D’sini 0 yapar
  W(ff, '2Q̅', ff, '1D', 'white');
  W(ff, '1Q̅', ff, '2D', 'white');
  // sıfırlama: CLR̅ uçları 10 kΩ ile +5 V’a çekili, buton GND’ye çeker
  W(ff, '1CLR̅', pr, 1, 'purple');
  W(ff, '2CLR̅', pr, 1, 'purple');
  W(pr, 0, ps, '+', 'red');
  W(br, 0, ff, '1CLR̅', 'purple');
  W(br, 1, g, 0, 'black');
  W(ff, '1PRE̅', ps, '+', 'red');
  W(ff, '2PRE̅', ps, '+', 'red');
  W(ff, '1Q', r1, 0, 'orange');
  W(r1, 1, l1, 'Anot', 'orange');
  W(l1, 'Katot', g, 0, 'black');
  W(ff, '2Q', r2, 0, 'orange');
  W(r2, 1, l2, 'Anot', 'orange');
  W(l2, 'Katot', g, 0, 'black');
  return c;
}

// ======================================================================================
// P9. Howland akım kaynağı (l29-bagimli)
/** V_in = 1 V, R1 = R2 = R3 = R4 = 1 kΩ → I_L = V_in/R1 = 1 mA (gerilim kontrollü akım kaynağı) */
export const HOW = { Vin: 1, R1: 1000, R2: 1000, R3: 1000, R4: 1000, RL: 2200 };
/** Norton eşdeğeri: I_N = V_in/R1, 1/R_o = 1/R1 − R4/(R2·R3) */
HOW.In = (h = HOW) => h.Vin / h.R1;
HOW.Go = (h = HOW) => 1 / h.R1 - h.R4 / (h.R2 * h.R3);
HOW.IL = (RL, h = HOW) => HOW.In(h) / (1 + HOW.Go(h) * RL);
HOW.R4b = 900;
HOW.Rob = 1 / HOW.Go({ ...HOW, R4: HOW.R4b });
/** Çıkış doyumu: V_o = v_L(1 + R4/R3) ≤ ≈ 10,5 V → R_L,maks */
HOW.Vsat = 10.5;
HOW.RLmax = HOW.Vsat / (1 + HOW.R4 / HOW.R3) / HOW.In();

function howland() {
  const { c, add, W } = table();
  const P = dual(add, W, -15, 0, 12);
  const vin = add('dcsupply', { voltage: HOW.Vin }, { x: -10, z: -6 }, 1);
  const r1 = add('resistor', { resistance: HOW.R1, kind: 'metal', tolerance: 1 }, { x: -6, z: -9 });
  const r2 = add('resistor', { resistance: HOW.R2, kind: 'metal', tolerance: 1 }, { x: 2, z: -9 });
  const r3 = add('resistor', { resistance: HOW.R3, kind: 'metal', tolerance: 1 }, { x: -6, z: 5 });
  const r4 = add('resistor', { resistance: HOW.R4, kind: 'metal', tolerance: 1 }, { x: 4, z: 7 });
  const u = add('lm358', {}, { x: 1, z: 1 });
  const am = add('ammeter', {}, { x: -3, z: -4 });
  const rl = add('resistor', { resistance: HOW.RL }, { x: -6, z: 0 }, 1);
  const vl = add('voltmeter', {}, { x: 10, z: -4 }, 1);
  const vo = add('voltmeter', {}, { x: 12, z: 3 }, 1);
  vin.label = 'V_in (kontrol)';
  r1.label = 'R1';
  r2.label = 'R2';
  r3.label = 'R3';
  r4.label = 'R4';
  u.label = 'U1 (LM358)';
  am.label = 'I_L';
  rl.label = 'R_L (yük)';
  vl.label = 'V_L';
  vo.label = 'V_o';
  W(u, 'VCC', P.sp, '+', 'red');
  W(u, 'GND', P.sn, '−', 'blue');
  // kullanılmayan ikinci yarı: izleyici, girişi toprakta
  W(u, 'IN2+', P.g, 0, 'black');
  W(u, 'IN2−', u, 'OUT2', 'white');
  W(vin, '−', P.g, 0, 'black');
  W(vin, '+', r1, 0, 'red');
  // evirmeyen giriş düğümü (yük düğümü): R1 ve R2 buraya; yük ampermetre üzerinden
  W(r1, 1, u, 'IN1+', 'yellow');
  W(r2, 0, u, 'IN1+', 'yellow');
  W(r2, 1, u, 'OUT1', 'green');
  W(u, 'IN1+', am, '+', 'yellow');
  W(am, '−', rl, 0, 'yellow');
  W(rl, 1, P.g, 0, 'black');
  W(u, 'IN1−', r3, 1, 'blue');
  W(r3, 0, P.g, 0, 'black');
  W(u, 'IN1−', r4, 0, 'blue');
  W(r4, 1, u, 'OUT1', 'green');
  W(vl, '+', rl, 0, 'yellow');
  W(vl, '−', P.g, 0, 'black');
  W(vo, '+', u, 'OUT1', 'green');
  W(vo, '−', P.g, 0, 'black');
  return c;
}

// ======================================================================================
// P10. 50 Ω T zayıflatıcı ve kaskad (l29-ikikapili)
/** 6 dB, Z₀ = 50 Ω T ağı: seri kollar Z₀(K − 1)/(K + 1), paralel kol 2Z₀K/(K² − 1); E96’ya yuvarlanmış */
export const PAD = { Z0: 50, dB: 6, Vs: 2 };
PAD.K = 10 ** (PAD.dB / 20);
PAD.RaIdeal = (PAD.Z0 * (PAD.K - 1)) / (PAD.K + 1);
PAD.RcIdeal = (2 * PAD.Z0 * PAD.K) / (PAD.K ** 2 - 1);
PAD.Ra = 16.5;
PAD.Rc = 66.5;
PAD.A = 1 + PAD.Ra / PAD.Rc;
PAD.B = PAD.Ra + PAD.Ra + (PAD.Ra * PAD.Ra) / PAD.Rc;
PAD.C = 1 / PAD.Rc;
PAD.D = PAD.A;
/** Tek kat: giriş direnci (R_L yüklü) ve gerilim oranı */
PAD.zin = (RL) => PAD.Ra + par(PAD.Rc, PAD.Ra + RL);
PAD.att1 = (PAD.A * PAD.Z0 + PAD.B) / PAD.Z0; // V1/V2, R_L = Z₀
/** İki kat: ABCD çarpımı */
PAD.A2 = PAD.A * PAD.A + PAD.B * PAD.C;
PAD.B2 = PAD.A * PAD.B + PAD.B * PAD.D;
PAD.att2 = (PAD.A2 * PAD.Z0 + PAD.B2) / PAD.Z0;
PAD.zin2 = PAD.Ra + par(PAD.Rc, PAD.Ra + PAD.zin(PAD.Z0));
PAD.V1 = (PAD.Vs * PAD.zin(PAD.Z0)) / (PAD.Z0 + PAD.zin(PAD.Z0));
PAD.V2 = PAD.V1 / PAD.att1;
PAD.V1c = (PAD.Vs * PAD.zin2) / (PAD.Z0 + PAD.zin2);
PAD.V3 = PAD.V1c / PAD.att2;
PAD.dB1 = 20 * Math.log10(PAD.att1);
PAD.dB2 = 20 * Math.log10(PAD.att2);

function tPad() {
  const { c, add, W } = table();
  const s = add('dcsupply', { voltage: PAD.Vs }, { x: -15, z: 0 }, 1);
  const g = add('ground', {}, { x: -15, z: 7 });
  const rs = add('resistor', { resistance: PAD.Z0 }, { x: -12, z: -5 });
  const a1 = add('ammeter', {}, { x: -8, z: -5 });
  const ra = add('resistor', { resistance: PAD.Ra, kind: 'metal', tolerance: 1 }, { x: -4, z: -5 });
  const rc = add('resistor', { resistance: PAD.Rc, kind: 'metal', tolerance: 1 }, { x: -2, z: 1 }, 1);
  const rb = add('resistor', { resistance: PAD.Ra, kind: 'metal', tolerance: 1 }, { x: 0, z: -5 });
  const sw = add('spdt', { toB: false }, { x: 4, z: -5 });
  const rl1 = add('resistor', { resistance: PAD.Z0 }, { x: 4, z: 3 }, 1);
  const ra2 = add('resistor', { resistance: PAD.Ra, kind: 'metal', tolerance: 1 }, { x: 8, z: -8 });
  const rc2 = add('resistor', { resistance: PAD.Rc, kind: 'metal', tolerance: 1 }, { x: 10, z: -2 }, 1);
  const rb2 = add('resistor', { resistance: PAD.Ra, kind: 'metal', tolerance: 1 }, { x: 12, z: -8 });
  const rl2 = add('resistor', { resistance: PAD.Z0 }, { x: 15, z: -3 }, 1);
  const v1 = add('voltmeter', {}, { x: -8, z: 4 }, 1);
  const v2 = add('voltmeter', {}, { x: 8, z: 5 }, 1);
  const v3 = add('voltmeter', {}, { x: 14, z: 5 }, 1);
  s.label = 'Kaynak (2 V)';
  rs.label = 'R_kaynak (50 Ω)';
  a1.label = 'I₁';
  ra.label = 'R_a';
  rb.label = 'R_b';
  rc.label = 'R_c';
  sw.label = 'Kaskad (B)';
  rl1.label = 'R_L1 (50 Ω)';
  ra2.label = 'R_a2';
  rb2.label = 'R_b2';
  rc2.label = 'R_c2';
  rl2.label = 'R_L2 (50 Ω)';
  v1.label = 'V₁';
  v2.label = 'V₂';
  v3.label = 'V₃';
  W(s, '−', g, 0, 'black');
  W(s, '+', rs, 0, 'red');
  W(rs, 1, a1, '+', 'red');
  W(a1, '−', ra, 0, 'red');
  W(ra, 1, rc, 0, 'orange');
  W(ra, 1, rb, 0, 'orange');
  W(rc, 1, g, 0, 'black');
  W(rb, 1, sw, 'COM', 'yellow');
  W(sw, 'A', rl1, 0, 'yellow');
  W(rl1, 1, g, 0, 'black');
  W(sw, 'B', ra2, 0, 'green');
  W(ra2, 1, rc2, 0, 'orange');
  W(ra2, 1, rb2, 0, 'orange');
  W(rc2, 1, g, 0, 'black');
  W(rb2, 1, rl2, 0, 'blue');
  W(rl2, 1, g, 0, 'black');
  W(v1, '+', ra, 0, 'red');
  W(v1, '−', g, 0, 'black');
  W(v2, '+', rb, 1, 'yellow');
  W(v2, '−', g, 0, 'black');
  W(v3, '+', rb2, 1, 'blue');
  W(v3, '−', g, 0, 'black');
  return c;
}

// ======================================================================================
// P11. Üç fazlı yarım dalga (3 darbeli) doğrultucu (l29-ucfaz)
/** 5 V tepe, 50 Hz üç faz (op-amp tüm geçiren katlarla); 3 × 1N4148, yük 1 kΩ nötre */
export const TRI = { Vm: 5, f: 50, C: 1e-6, RL: 1000, VD: 0.65 };
TRI.Rph = Math.round(Math.sqrt(3) / (W50 * TRI.C));
TRI.Vp = TRI.Vm - TRI.VD;
TRI.avg = ((3 * Math.sqrt(3)) / (2 * Math.PI)) * TRI.Vp;
TRI.min = TRI.Vp * Math.sin(rad(30));
TRI.fr = 3 * TRI.f;
TRI.avg1 = TRI.Vp / Math.PI; // tek faz yarım dalga karşılaştırması
TRI.rf = Math.sqrt(((1 / 2 + (3 * Math.sqrt(3)) / (8 * Math.PI)) * TRI.Vp ** 2) / TRI.avg ** 2 - 1);

function threePulse() {
  const { c, add, W } = table();
  const P = dual(add, W, -15, 0, 9);
  const fg = add('funcgen', { waveform: 'sine', freq: TRI.f, amplitude: TRI.Vm }, { x: -10, z: 5 }, 1);
  const u1 = add('lm358', {}, { x: -5, z: -2 });
  const u2 = add('lm358', {}, { x: -5, z: 7 });
  fg.label = 'Sinüs 5 V, 50 Hz';
  u1.label = 'U1 (A izleyici, B)';
  u2.label = 'U2 (C)';
  W(fg, 'GND', P.g, 0, 'black');
  for (const u of [u1, u2]) {
    W(u, 'VCC', P.sp, '+', 'red');
    W(u, 'GND', P.sn, '−', 'blue');
  }
  W(fg, 'Çıkış', u1, 'IN1+', 'red');
  W(u1, 'IN1−', u1, 'OUT1', 'red');
  const allpass = (src, u, k, x, z, name) => {
    const r1 = add('resistor', { resistance: 10000 }, { x, z });
    const r2 = add('resistor', { resistance: 10000 }, { x: x + 4, z });
    const rp = add('resistor', { resistance: TRI.Rph }, { x, z: z + 3 });
    const cc = add('capacitor', { capacitance: TRI.C * 1e6, kind: 'film' }, { x: x + 4, z: z + 3 });
    r1.label = `R_g${name}`;
    r2.label = `R_f${name}`;
    rp.label = `R_φ${name}`;
    cc.label = `C_φ${name}`;
    W(src[0], src[1], r1, 0, 'yellow');
    W(r1, 1, u, `IN${k}−`, 'yellow');
    W(u, `IN${k}−`, r2, 0, 'green');
    W(r2, 1, u, `OUT${k}`, 'green');
    W(src[0], src[1], rp, 0, 'yellow');
    W(rp, 1, u, `IN${k}+`, 'orange');
    W(u, `IN${k}+`, cc, 0, 'orange');
    W(cc, 1, P.g, 0, 'black');
  };
  allpass([u1, 'OUT1'], u1, 2, -1, -10, 'B');
  allpass([u1, 'OUT2'], u2, 1, -1, 3, 'C');
  // kullanılmayan U2/2 izleyici
  W(u2, 'IN2+', P.g, 0, 'black');
  W(u2, 'IN2−', u2, 'OUT2', 'white');
  const da = add('diode', { model: '1N4148' }, { x: 7, z: -6 });
  const db = add('diode', { model: '1N4148' }, { x: 7, z: -3 });
  const dc = add('diode', { model: '1N4148' }, { x: 7, z: 0 });
  const rl = add('resistor', { resistance: TRI.RL }, { x: 11, z: -3 }, 1);
  const sc = add('scope', { timeDiv: 0.005, vDiv1: 2, vDiv2: 2 }, { x: 10, z: 7 });
  da.label = 'D_A';
  db.label = 'D_B';
  dc.label = 'D_C';
  rl.label = 'R_yük (1 kΩ)';
  W(u1, 'OUT1', da, 'Anot', 'red');
  W(u1, 'OUT2', db, 'Anot', 'yellow');
  W(u2, 'OUT1', dc, 'Anot', 'blue');
  W(da, 'Katot', rl, 0, 'orange');
  W(db, 'Katot', rl, 0, 'orange');
  W(dc, 'Katot', rl, 0, 'orange');
  W(rl, 1, P.g, 0, 'black');
  W(sc, 'CH1', u1, 'OUT1', 'red');
  W(sc, 'CH2', rl, 0, 'orange');
  W(sc, 'GND', P.g, 0, 'black');
  averager(add, W, [rl, 0], [P.g, 0], 12, -9, 'V_ort (DC)');
  return c;
}

// ======================================================================================
// P12. Trafoyla empedans uydurma (l29-baglasim)
/** 12 V, 50 Hz kaynak + 100 Ω iç direnç; yük 25 Ω. Trafo 2:1 (n = 0,5): yansıyan direnç R_L/n² = 100 Ω. */
export const MATCH = { V: 12, Rs: 100, RL: 25, n: 0.5, L1: 2, Rp: 0.5, Rsec: 0.2, Rsrc: 0.2 };
{
  const m = MATCH;
  const w = W50;
  const zm = [0, w * m.L1];
  const zr = [(m.RL + m.Rsec) / (m.n * m.n), 0];
  const zp = cx.par(zm, zr);
  const zin = cx.add(zp, [m.Rp, 0]);
  const ztot = cx.add(zin, [m.Rs + m.Rsrc, 0]);
  const i1 = cx.div([m.V, 0], ztot);
  const vpi = cx.abs(cx.mul(i1, zp));
  m.Zin = cx.abs(zin);
  m.I1 = cx.abs(i1);
  m.VL = (vpi * m.n * m.RL) / (m.RL + m.Rsec);
  m.PL = m.VL ** 2 / m.RL;
  m.Pideal = m.V ** 2 / (4 * m.Rs);
  m.VLd = (m.V * m.RL) / (m.Rs + m.Rsrc + m.RL);
  m.PLd = m.VLd ** 2 / m.RL;
  m.nOpt = Math.sqrt(m.RL / m.Rs);
}

function matching() {
  const { c, add, W } = table();
  const s = add('acsource', { vrms: MATCH.V, freq: 50 }, { x: -14, z: 0 }, 1);
  const rs = add('resistor', { resistance: MATCH.Rs, ratedPower: 2, kind: 'wire' }, { x: -10, z: -5 });
  const sw = add('spdt', { toB: false }, { x: -5, z: -5 });
  const t = add('transformer', { ratio: MATCH.n }, { x: 2, z: -6 });
  const rl = add('resistor', { resistance: MATCH.RL, ratedPower: 2, kind: 'wire' }, { x: 8, z: -6 }, 1);
  const rld = add('resistor', { resistance: MATCH.RL, ratedPower: 2, kind: 'wire' }, { x: 0, z: 4 }, 1);
  const mt = add('multimeter', { mode: 'vac' }, { x: 13, z: -6 });
  const md = add('multimeter', { mode: 'vac' }, { x: 6, z: 5 });
  const mi = add('multimeter', { mode: 'vac' }, { x: -10, z: -9 });
  s.label = 'Kaynak 12 V (R_i = 100 Ω)';
  rs.label = 'R_i (100 Ω)';
  sw.label = 'A: trafo · B: doğrudan';
  t.label = 'T (2:1)';
  rl.label = 'R_L (trafo, 25 Ω)';
  rld.label = 'R_L (doğrudan, 25 Ω)';
  mt.label = 'V_L (trafo)';
  md.label = 'V_L (doğrudan)';
  mi.label = 'V_Ri';
  W(s, 'L', rs, 0, 'red');
  W(rs, 1, sw, 'COM', 'red');
  W(sw, 'A', t, 'Primer 1', 'orange');
  W(t, 'Primer 2', s, 'N', 'black');
  W(t, 'Sekonder 1', rl, 0, 'yellow');
  W(rl, 1, t, 'Sekonder 2', 'green');
  W(sw, 'B', rld, 0, 'blue');
  W(rld, 1, s, 'N', 'black');
  W(mt, 0, rl, 0, 'yellow');
  W(mt, 1, rl, 1, 'green');
  W(md, 0, rld, 0, 'blue');
  W(md, 1, rld, 1, 'black');
  W(mi, 0, rs, 0, 'red');
  W(mi, 1, rs, 1, 'red');
  return c;
}

export const PROJECTS = [
  { group: GP, name: 'Doğrultuculu akü şarj cihazı: iletim açısı ve şarj akımı', build: charger },
  { group: GP, name: 'RC faz kaydırmalı tristör dimmer (ısıtıcı güç ayarı)', build: dimmer },
  { group: GP, name: 'Rezonans süzgeçli H-köprü evirici: kareden sinüse', build: resInverter },
  { group: GP, name: 'Tip 1 izleme sistemi: rampa hatası ve K_v', build: tracker },
  { group: GP, name: 'Seri RLC adım cevabı: kütle–yay benzeşimi', build: rlcStep },
  { group: GP, name: 'Faz kaydırmalı RC osilatör: kritik kazanç 29', build: phaseShiftOsc },
  { group: GD, name: '74HC138 kod çözücüyle tam toplayıcı', build: decoderAdder },
  { group: GD, name: 'Yarışma butonu: ilk basan kilitler (74HC74)', build: quizLockout },
  { group: GA, name: 'Howland akım kaynağı: op-amp ile GKAK', build: howland },
  { group: GA, name: '50 Ω T zayıflatıcı (6 dB) ve kaskad bağlantı', build: tPad },
  { group: GA, name: 'Üç fazlı yarım dalga (3 darbeli) doğrultucu', build: threePulse },
  { group: GA, name: 'Trafoyla empedans uydurma: yansıyan yük R_L/n²', build: matching },
];

export const META = {};
export const UNI_META = {};
export const EN = {};
