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
/** 24 V, 50 Hz; ayar direnci R (R_min + pot 1–orta), C_t = 1 µF; kapı direnci 1 kΩ; yük 220 Ω.
 *  D_r, negatif alternansta C_t’yi −V_D’de tutar: her pozitif alternans aynı başlangıçtan dolar. */
export const DIM = { Vrms: 24, C: 1e-6, Rmin: 4700, Pot: 250000, RG: 1000, RL: 220, VG: 0.575, IG: 200e-6, VD: 0.6 };
DIM.Vm = DIM.Vrms * Math.SQRT2;
/** Kapı eşiği: v_C = V_GK + I_GT·R_G */
DIM.Vth = DIM.VG + DIM.IG * DIM.RG;
/** Kapı diyotu (simülasyon modeli: 1 mA’de 0,65 V, n = 1,8) üzerinden R_G ile akan akım */
DIM.ig = (v) => {
  let i = 0;
  for (let k = 0; k < 30; k++) i = Math.max(0, 1e-3 * Math.exp((v - i * DIM.RG - 0.65) / (1.8 * 0.02585)) * 0.5 + i * 0.5);
  return i;
};
/** R (Ω) için tetikleme açısı α (derece): C·dv/dt = (V_m·sin θ − v)/R − i_G, v(θ₀) = −V_D (kenetleme bıraktığında);
 *  kapı akımı I_GT’ye ulaştığı an */
DIM.alpha = (R) => {
  const th0 = -Math.asin(DIM.VD / DIM.Vm);
  let v = -DIM.VD;
  const h = 2e-6;
  const f = (t, x) => ((DIM.Vm * Math.sin(W50 * t) - x) / R - DIM.ig(x)) / DIM.C;
  for (let t = th0 / W50; t < 0.01; t += h) {
    const k1 = f(t, v);
    const k2 = f(t + h, v + h * k1);
    v += (h * (k1 + k2)) / 2;
    if (DIM.ig(v) >= DIM.IG) return deg(W50 * (t + h));
  }
  return 180;
};
/** Yük geriliminin ortalama ve RMS değeri: α’dan π’ye kadar v_s − V_T (sayısal integral) */
DIM.VT = 0.9;
DIM.int = (a, fn) => {
  let s = 0;
  const n = 2000;
  const th0 = rad(a);
  const d = (Math.PI - th0) / n;
  for (let k = 0; k < n; k++) s += fn(Math.max(0, DIM.Vm * Math.sin(th0 + (k + 0.5) * d) - DIM.VT)) * d;
  return s / (2 * Math.PI);
};
DIM.avg = (a) => DIM.int(a, (v) => v);
DIM.rms = (a) => Math.sqrt(DIM.int(a, (v) => v * v));
DIM.avgIdeal = (a) => (DIM.Vm * (1 + Math.cos(rad(a)))) / (2 * Math.PI);
DIM.P = (a) => DIM.rms(a) ** 2 / DIM.RL;
/** Ayar konumları (pot %): açık ve kısık */
DIM.posA = 15;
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
  const dr = add('diode', { model: '1N4148' }, { x: 2, z: 6 }, 1);
  const sc = add('scope', { timeDiv: 0.005, vDiv1: 10, vDiv2: 10 }, { x: 8, z: 7 });
  const mr = add('multimeter', { mode: 'vac' }, { x: 8, z: -7 });
  s.label = 'AC 24 V';
  q.label = 'SCR';
  rl.label = 'R_yük (ısıtıcı)';
  rmin.label = 'R_min';
  pot.label = 'Güç ayarı (pot)';
  cg.label = 'C_t';
  rg.label = 'R_G';
  dr.label = 'D_r';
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
  // D_r: negatif alternansta C_t’yi −V_D’ye kenetler (her periyot aynı başlangıç)
  W(dr, 'Anot', q, 'K', 'orange');
  W(dr, 'Katot', pot, 'Orta', 'purple');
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
// P5. Takometre geri beslemeli konum servosu (l27-ikinci)
/** Çift integratör tesis (τ = 10 kΩ · 4,7 µF): p″ = a/τ². Kontrol: a = g_p·(r − p) − g_v·τ·ṗ (hız geri beslemesi).
 *  Kapalı çevrim: τ²s² + g_v·τ·s + g_p = 0 → ω_n = √g_p/τ, ζ = g_v/(2√g_p). Referans −r olarak girer (evirici toplayıcı). */
export const SRV = { R: 10000, Rf: 10000, Rp: 10000, Ri: 10000, Ci: 4.7e-6, Rv: 20000, Rv2: 10000, r: 0.5, f: 0.5 };
SRV.tau = SRV.Ri * SRV.Ci;
SRV.gp = SRV.Rf / SRV.Rp;
SRV.gv = (Rv) => SRV.Rf / Rv;
SRV.wn = Math.sqrt(SRV.gp) / SRV.tau;
SRV.zeta = (Rv) => SRV.gv(Rv) / (2 * Math.sqrt(SRV.gp));
SRV.mp = (z) => (z >= 1 ? 0 : Math.exp((-Math.PI * z) / Math.sqrt(1 - z * z)) * 100);
SRV.tp = (z) => Math.PI / (SRV.wn * Math.sqrt(1 - z * z));
SRV.ts = (z) => 4 / (z * SRV.wn);
SRV.z1 = SRV.zeta(SRV.Rv);
SRV.z2 = SRV.zeta(SRV.Rv2);
/** Kritik sönüm (ζ = 1) için R_v */
SRV.Rcrit = SRV.Rf / (2 * Math.sqrt(SRV.gp));

function servo() {
  const { c, add, W } = table();
  const P = dual(add, W, -15, 0, 9);
  const g = add('funcgen', { waveform: 'square', freq: SRV.f, amplitude: -SRV.r / 2, offset: -SRV.r / 2, duty: 50 }, { x: -10, z: -7 }, 1);
  const rr = add('resistor', { resistance: SRV.R }, { x: -6, z: -9 });
  const rp = add('resistor', { resistance: SRV.Rp }, { x: -6, z: 8 });
  const rv = add('resistor', { resistance: SRV.Rv }, { x: -2, z: 8 });
  const u1 = add('lm358', {}, { x: -2, z: 0 });
  const rf = add('resistor', { resistance: SRV.Rf }, { x: -2, z: -6 });
  const ri1 = add('resistor', { resistance: SRV.Ri }, { x: 3, z: -9 });
  const ci1 = add('capacitor', { capacitance: SRV.Ci * 1e6, kind: 'film' }, { x: 3, z: -5 });
  const u2 = add('lm358', {}, { x: 8, z: 0 });
  const ri2 = add('resistor', { resistance: SRV.Ri }, { x: 8, z: -9 });
  const ci2 = add('capacitor', { capacitance: SRV.Ci * 1e6, kind: 'film' }, { x: 8, z: -5 });
  const rn1 = add('resistor', { resistance: 10000 }, { x: 3, z: 5 });
  const rn2 = add('resistor', { resistance: 10000 }, { x: 7, z: 8 });
  const sc = add('scope', { timeDiv: 0.1, vDiv1: 0.2, vDiv2: 0.2 }, { x: 13, z: 5 });
  const vm = add('voltmeter', {}, { x: 14, z: -5 }, 1);
  g.label = 'Referans (−r, kare)';
  rr.label = 'R_r';
  rp.label = 'R_p (konum)';
  rv.label = 'R_v (hız)';
  rf.label = 'R_f';
  ri1.label = 'R_i1';
  ci1.label = 'C_i1';
  ri2.label = 'R_i2';
  ci2.label = 'C_i2';
  rn1.label = 'R_e1';
  rn2.label = 'R_e2';
  u1.label = 'U1 (toplayıcı + hız)';
  u2.label = 'U2 (konum + evirici)';
  vm.label = 'p (konum)';
  for (const u of [u1, u2]) {
    W(u, 'VCC', P.sp, '+', 'red');
    W(u, 'GND', P.sn, '−', 'blue');
  }
  W(g, 'GND', P.g, 0, 'black');
  // U1/1: a = −(R_f/R_r)·(−r) − (R_f/R_p)·p − (R_f/R_v)·(τ·ṗ)
  W(g, 'Çıkış', rr, 0, 'yellow');
  W(rr, 1, u1, 'IN1−', 'yellow');
  W(rp, 1, u1, 'IN1−', 'blue');
  W(rv, 1, u1, 'IN1−', 'purple');
  W(u1, 'IN1+', P.g, 0, 'black');
  W(u1, 'IN1−', rf, 0, 'green');
  W(rf, 1, u1, 'OUT1', 'green');
  // U1/2: hız integratörü x₁ = −(1/τ)∫a  (x₁ = −τ·ṗ)
  W(u1, 'OUT1', ri1, 0, 'orange');
  W(ri1, 1, u1, 'IN2−', 'orange');
  W(u1, 'IN2−', ci1, 0, 'orange');
  W(ci1, 1, u1, 'OUT2', 'orange');
  W(u1, 'IN2+', P.g, 0, 'black');
  // U2/1: konum integratörü p = −(1/τ)∫x₁
  W(u1, 'OUT2', ri2, 0, 'orange');
  W(ri2, 1, u2, 'IN1−', 'orange');
  W(u2, 'IN1−', ci2, 0, 'orange');
  W(ci2, 1, u2, 'OUT1', 'orange');
  W(u2, 'IN1+', P.g, 0, 'black');
  // U2/2: takometre işareti τ·ṗ = −x₁ (evirici)
  W(u1, 'OUT2', rn1, 0, 'purple');
  W(rn1, 1, u2, 'IN2−', 'purple');
  W(u2, 'IN2−', rn2, 0, 'purple');
  W(rn2, 1, u2, 'OUT2', 'purple');
  W(u2, 'IN2+', P.g, 0, 'black');
  W(u2, 'OUT2', rv, 0, 'purple');
  W(u2, 'OUT1', rp, 0, 'blue');
  W(sc, 'CH1', g, 'Çıkış', 'yellow');
  W(sc, 'CH2', u2, 'OUT1', 'blue');
  W(sc, 'GND', P.g, 0, 'black');
  W(vm, '+', u2, 'OUT1', 'blue');
  W(vm, '−', P.g, 0, 'black');
  return c;
}

// ======================================================================================
// P6. Faz kaydırmalı RC osilatör (l27-kararlilik)
/** Üç CR kademesi (C = 1 µF, R = 10 kΩ; sonuncusu evirici girişi); R_f = 330 kΩ → K = 33 > 29 */
export const PSO = { R: 10000, C: 1e-6, Rf: 330000 };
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
export const TRI = { Vm: 5, f: 50, C: 1e-6, RL: 1000, VD: 0.7 };
TRI.Rph = Math.round(Math.sqrt(3) / (W50 * TRI.C));
TRI.Vp = TRI.Vm - TRI.VD;
TRI.avg = ((3 * Math.sqrt(3)) / (2 * Math.PI)) * TRI.Vp;
/** Geçiş anında iki faz eşit (V_m·sin 30°) ve iki diyot akımı paylaşır */
TRI.min = TRI.Vm * Math.sin(rad(30)) - TRI.VD;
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
  averager(add, W, [rl, 0], [P.g, 0], 12, 1, 'V_ort (DC)');
  return c;
}

// ======================================================================================
// P12. Nokta kuralıyla orta uçlu tam dalga doğrultucu (l29-baglasim)
/** 12 V AC → iki özdeş 2:1 trafo (primerler paralel); sekonderler seri: yardımlaşan bağlantıda uçlar arası 2·n·V,
 *  orta nokta (CT) toprak. İki 1N4007 + 100 Ω yük. */
export const CT = { V: 12, n: 0.5, RL: 100, VD: 0.8, Rsec: 0.2, Rp: 0.5, Rsrc: 0.2 };
CT.Vs = CT.V * CT.n; // her sekonder RMS
CT.Vm = CT.Vs * Math.SQRT2;
CT.Vend = 2 * CT.Vs; // uçtan uca (yardımlaşan)
CT.Vp = CT.Vm - CT.VD;
CT.avgFull = (2 * CT.Vp) / Math.PI;
CT.avgHalf = CT.Vp / Math.PI;
CT.rmsFull = CT.Vp / Math.SQRT2;
CT.Iavg = CT.avgFull / CT.RL;
CT.PIV = 2 * CT.Vm;

function centerTap() {
  const { c, add, W } = table();
  const s = add('acsource', { vrms: CT.V, freq: 50 }, { x: -15, z: 0 }, 1);
  const t1 = add('transformer', { ratio: CT.n }, { x: -8, z: -5 });
  const t2 = add('transformer', { ratio: CT.n }, { x: -8, z: 5 });
  const sa = add('spdt', { toB: false }, { x: -2, z: 3 });
  const sb = add('spdt', { toB: false }, { x: -2, z: 8 });
  const g = add('ground', {}, { x: -3, z: -1 });
  const d1 = add('diode', { model: '1N4007' }, { x: 3, z: -6 });
  const d2 = add('diode', { model: '1N4007' }, { x: 3, z: 8 });
  const rl = add('resistor', { resistance: CT.RL, ratedPower: 1 }, { x: 8, z: 1 }, 1);
  const me = add('multimeter', { mode: 'vac' }, { x: 3, z: -2 });
  const sc = add('scope', { timeDiv: 0.005, vDiv1: 5, vDiv2: 5 }, { x: 13, z: 7 });
  s.label = 'AC 12 V';
  t1.label = 'T1 (2:1)';
  t2.label = 'T2 (2:1)';
  sa.label = 'S_a';
  sb.label = 'S_b';
  g.label = 'CT (orta nokta)';
  d1.label = 'D1';
  d2.label = 'D2';
  rl.label = 'R_yük (100 Ω)';
  me.label = 'V_uç-uç';
  // primerler paralel, noktalı uçlar (Primer 1) L’de
  W(s, 'L', t1, 'Primer 1', 'red');
  W(s, 'N', t1, 'Primer 2', 'blue');
  W(s, 'L', t2, 'Primer 1', 'red');
  W(s, 'N', t2, 'Primer 2', 'blue');
  // T1: Sekonder 1 (noktalı) → uç 1, Sekonder 2 → CT
  W(t1, 'Sekonder 2', g, 0, 'black');
  W(t1, 'Sekonder 1', d1, 'Anot', 'yellow');
  // T2: S_a = A, S_b = A → Sekonder 1 (noktalı) CT’de, Sekonder 2 uç 2 (yardımlaşan seri)
  //     S_a = B, S_b = B → ters (karşıt): iki uç aynı fazda
  W(sa, 'COM', g, 0, 'black');
  W(sa, 'A', t2, 'Sekonder 1', 'green');
  W(sa, 'B', t2, 'Sekonder 2', 'orange');
  W(sb, 'COM', d2, 'Anot', 'green');
  W(sb, 'A', t2, 'Sekonder 2', 'orange');
  W(sb, 'B', t2, 'Sekonder 1', 'green');
  W(d1, 'Katot', rl, 0, 'red');
  W(d2, 'Katot', rl, 0, 'red');
  W(rl, 1, g, 0, 'black');
  W(me, 0, d1, 'Anot', 'yellow');
  W(me, 1, d2, 'Anot', 'green');
  W(sc, 'CH1', d1, 'Anot', 'yellow');
  W(sc, 'CH2', rl, 0, 'red');
  W(sc, 'GND', g, 0, 'black');
  averager(add, W, [rl, 0], [g, 0], 9, -8, 'V_ort (DC)');
  return c;
}

export const PROJECTS = [
  { group: GP, name: 'Doğrultuculu akü şarj cihazı: iletim açısı ve şarj akımı', build: charger },
  { group: GP, name: 'RC faz kaydırmalı tristör dimmer (ısıtıcı güç ayarı)', build: dimmer },
  { group: GP, name: 'Rezonans süzgeçli H-köprü evirici: kareden sinüse', build: resInverter },
  { group: GP, name: 'Tip 1 izleme sistemi: rampa hatası ve K_v', build: tracker },
  { group: GP, name: 'Takometre geri beslemeli konum servosu: ζ ayarı', build: servo },
  { group: GP, name: 'Faz kaydırmalı RC osilatör: kritik kazanç 29', build: phaseShiftOsc },
  { group: GD, name: '74HC138 kod çözücüyle tam toplayıcı', build: decoderAdder },
  { group: GD, name: 'Yarışma butonu: ilk basan kilitler (74HC74)', build: quizLockout },
  { group: GA, name: 'Howland akım kaynağı: op-amp ile GKAK', build: howland },
  { group: GA, name: '50 Ω T zayıflatıcı (6 dB) ve kaskad bağlantı', build: tPad },
  { group: GA, name: 'Üç fazlı yarım dalga (3 darbeli) doğrultucu', build: threePulse },
  { group: GA, name: 'Nokta kuralı: iki sekonderle orta uçlu tam dalga doğrultucu', build: centerTap },
];


// ======================================================================================
// laboratuvar föyleri

/** Simülasyonda ölçülen değerler (tests/presets-p7e.test.js bunları yeniden ölçüp doğrular). */
export const P7E_SIM = {
  chg: { iavg: 0.2752, ipk: 0.7424, irms: 0.4023, cond: 97.8 }, // A, A, A, °
  dim: { aA: 63, avgA: 8.0, rmsA: 14.86, aB: 117, avgB: 3.22, rmsB: 8.35 }, // °, V, V (α 0,5 ms adıma yuvarlı: ±9°)
  rinv: { vrms: 10.27, v1: 14.43, thd: 3.98 }, // V, V tepe, %
  trk: { eUp: 99.57, eStep: 0.15 }, // mV
  srv: { mp1: 0, tp1: 0, mp2: 0, tp2: 0, yf: 0 }, // %, ms, %, ms, mV
  pso: { f: 6.206, pp: 15.47, sig27: -0.655 }, // Hz, V, 1/s
  dec: { table: '00 01 01 10 01 10 10 11' },
  how: { i10: 0.9994, i22: 0.9989, i47: 0.9966, ib: 0.819, ic: 1.2799 }, // mA
  pad: { v1: 0.9973, v2: 0.5012, zin: 49.75, v3: 0.2512 },
  tri: { avg: 3.464, min: 1.9, max: 4.319 },
  ct: { vend: 0, avgF: 0, fr: 100, vendOpp: 0, avgH: 0 }, // V, V, Hz, V, V
};
const S = P7E_SIM;
const HDR = ['Büyüklük', 'Değer', 'Nasıl seçildi'];
const EXP = ['Ölçüm', 'Kuram', 'Simülasyon'];
const mA = (i, d = 1) => `${fmt(i * 1000, d)} mA`;
const dB = (x, d = 2) => `${fmt(x, d)} dB`;

const CHG_REPORT = {
  aim: 'Köprü doğrultucunun bir aküyü seri dirençle doldururken yalnız kaynak gerilimi akü geriliminin üstündeyken akım geçirdiğini göstermek; iletim açısını, ortalama/tepe/RMS şarj akımını hesaplayıp ölçmek ve şarj süresini tahmin etmek.',
  theory: [
    'Diyotlar ancak |v_s| > E = V_akü + 2V_D iken iletir: θ₁ = arcsin(E/V_m), her alternansta iletim açısı π − 2θ₁',
    'İletimde i(θ) = (V_m·sin θ − E)/R; tepe akım (V_m − E)/R',
    'Ortalama akım I_ort = [2V_m·cos θ₁ − E·(π − 2θ₁)]/(π·R): aküye giden yük (Ah) bunu belirler',
    'RMS akım direncin ısınmasını (I_rms²·R) ve diyot/trafo boyutunu belirler; darbeli akımda I_rms/I_ort > 1,1',
    'Seri R akımı sınırlar; R olmasaydı akım yalnız trafo ve diyot dirençleriyle sınırlı kalırdı (aşırı tepe akım)',
  ],
  design: [
    HDR,
    ['V_s ; V_m', `${fmt(CHG.Vrms, 0)} V ; ${fmt(CHG.Vm, 2)} V`, '12 V akü için 15 V’luk trafo sargısı'],
    ['V_akü ; V_D', `${fmt(CHG.Vb, 0)} V ; ${fmt(CHG.VD, 2)} V`, 'Akü (ideal kaynak); 1N4007’nin ≈ 0,7 A tepe akımındaki düşümü'],
    ['R_s (+ kaynak iç direnci)', `${fmt(CHG.R, 0)} Ω (+${fmt(CHG.Rint, 1)} Ω)`, `Tepe akımı ${fmt(CHG.Ipk, 2)} A ile sınırlar (1N4007: 30 A darbe, 1 A sürekli)`],
    ['θ₁ ; iletim açısı', `${fmt(deg(CHG.th1), 1)}° ; ${fmt(CHG.cond, 1)}°`, 'arcsin(E/V_m); π − 2θ₁'],
    ['P(R_s) ; P(akü)', `${fmt(CHG.PR, 2)} W ; ${fmt(CHG.Pb, 2)} W`, 'I_rms²·R; V_akü·I_ort — 5 W’lık tel direnç seçildi'],
    ['Şarj süresi (2 Ah, %20 → %80)', `${fmt(CHG.hours, 1)} saat`, '1,2 Ah / I_ort (gerilim yükseldikçe akım azalır: gerçekte daha uzun)'],
  ],
  procedure: [
    '1. Osiloskop CH1 = köprü çıkışı, CH2 = R_s gerilimi (1 V = 100 mA) olacak biçimde bağla; GND köprünün eksi ucunda.',
    '2. CH2’de akım darbelerinin her alternansta yalnız tepe çevresinde aktığını gözle; darbe genişliğini ölç ve 180°’ye oranla.',
    '3. CH2’nin tepe değerinden I_tepe’yi, “V_Rs (ortalama)” multimetresinden I_ort’u, “V_Rs (RMS)”den I_rms’yi hesapla.',
    '4. Akü gerilimini 11 V ve 13 V yaparak (boş ve dolu akü) I_ort ve iletim açısının nasıl değiştiğini tabloya yaz.',
    '5. R_s’yi 4,7 Ω yap: I_tepe ve I_rms’nin I_ort’tan hızlı arttığını göster; direnç ve diyot ısınmasını yorumla.',
    '6. 2 Ah’lik akünün %20’den %80’e dolma süresini ölçtüğün I_ort ile tahmin et.',
  ],
  expected: [
    EXP,
    ['İletim açısı (her alternans)', `${fmt(CHG.cond, 1)}°`, `${fmt(S.chg.cond, 1)}°`],
    ['I_tepe', mA(CHG.Ipk, 0), mA(S.chg.ipk, 0)],
    ['I_ort', mA(CHG.Iavg, 0), mA(S.chg.iavg, 0)],
    ['I_rms', mA(CHG.Irms, 0), mA(S.chg.irms, 0)],
  ],
  questions: [
    'Akü gerilimi 14,4 V’a (dolu) çıktığında I_ort ne olur? Bu doğal “akım azalması” neden basit şarj cihazlarında yeterli sayılır?',
    'Aynı I_ort’u seri R yerine bir bobinle sınırlamanın kayıp açısından üstünlüğü nedir?',
    'Kondansatör filtresi eklenirse iletim açısı ve tepe akım nasıl değişir?',
    'I_rms/I_ort oranının (biçim faktörü) trafo seçimindeki önemini açıkla.',
    'Akü ters bağlanırsa ne olur? Basit bir koruma öner.',
  ],
};

const DIM_REPORT = {
  aim: 'Tristörün kapısını bir RC zamanlama devresiyle tetikleyen yarım dalga faz kontrollü “dimmer”ı kurmak; potansiyometreyle tetikleme açısını değiştirip yükün ortalama ve RMS gerilimini (ısıtıcı gücünü) ölçmek.',
  theory: [
    'Negatif alternansta D_r, C_t’yi −V_D’ye kenetler; pozitif alternansta C_t, R üzerinden v_s ile dolar: C·dv/dt = (v_s − v)/R − i_G',
    'v_C, kapı eşiğine (I_GT = 200 µA → v_C ≈ V_GK + I_GT·R_G) ulaştığında tristör tetiklenir: R ↑ → α ↑',
    'Tetiklenen tristör akım tutma değerinin altına inene (alternans sonu) kadar iletir; yük v_s − V_T görür',
    'V_ort = V_m(1 + cos α)/2π, V_rms = (V_m/2)·√(1 − α/π + sin 2α/2π) (ideal); V_T ≈ 0,9 V bu değerleri biraz düşürür',
    'Isıtıcı gücü P = V_rms²/R_yük: α = 90°’de tam dalganın ¼’ü, kontrolsüz yarım dalganın yarısı',
  ],
  design: [
    HDR,
    ['V_s ; V_m', `${fmt(DIM.Vrms, 0)} V ; ${fmt(DIM.Vm, 2)} V`, 'Tristör dersindeki kaynakla aynı'],
    ['C_t ; R_min ; pot', `1 µF ; ${fmt(DIM.Rmin / 1000, 1)} kΩ ; ${fmt(DIM.Pot / 1000, 0)} kΩ`, 'RC = 4,7 … 255 ms: α ≈ 20° … 180°'],
    ['R_G ; eşik', `${fmt(DIM.RG / 1000, 0)} kΩ ; ≈ ${fmt(DIM.Vth, 2)} V`, '2N5060 I_GT = 200 µA (duyarlı kapı)'],
    ['Pot %15 → R', `${fmt(DIM.R(DIM.posA) / 1000, 1)} kΩ → α ≈ ${fmt(DIM.aA, 0)}°`, 'RC denkleminin sayısal çözümü (kapı yükü dahil)'],
    ['Pot %40 → R', `${fmt(DIM.R(DIM.posB) / 1000, 1)} kΩ → α ≈ ${fmt(DIM.aB, 0)}°`, 'Aynı yöntem'],
    ['R_yük', `${fmt(DIM.RL, 0)} Ω (5 W)`, `α = 0’da P = ${fmt(DIM.P(0), 2)} W`],
  ],
  procedure: [
    '1. Osiloskop CH1 = kaynak, CH2 = yük gerilimi; pot %15’te dalgada tetikleme anını ölç ve α’ya çevir (20 ms = 360°).',
    '2. “V_yük (ortalama)” ve “V_yük (RMS)” multimetrelerini oku; P = V_rms²/R_yük’ü hesapla.',
    '3. Potu %0, %15, %30, %40, %50 yap; her konumda α, V_ort, V_rms ve P’yi tabloya geçir.',
    '4. P–α eğrisini çiz; α’nın 90°’yi geçince gücün hızla düştüğünü göster.',
    '5. D_r’yi çıkar: kapı diyotunun kondansatörü kenetlemesi yüzünden α aralığının nasıl kaydığını gözle.',
    '6. Aynı devrenin triyak + diyak ile iki alternansta çalışan sürümünü tasarla.',
  ],
  expected: [
    EXP,
    ['α (pot %15)', `${fmt(DIM.aA, 0)}°`, `${fmt(S.dim.aA, 0)}° (±9°)`],
    ['V_ort (pot %15)', `${fmt(DIM.avg(DIM.aA), 2)} V`, `${fmt(S.dim.avgA, 2)} V`],
    ['V_rms (pot %15)', `${fmt(DIM.rms(DIM.aA), 2)} V`, `${fmt(S.dim.rmsA, 2)} V`],
    ['α (pot %40)', `${fmt(DIM.aB, 0)}°`, `${fmt(S.dim.aB, 0)}° (±9°)`],
    ['V_ort (pot %40)', `${fmt(DIM.avg(DIM.aB), 2)} V`, `${fmt(S.dim.avgB, 2)} V`],
    ['V_rms (pot %40)', `${fmt(DIM.rms(DIM.aB), 2)} V`, `${fmt(S.dim.rmsB, 2)} V`],
  ],
  questions: [
    'Kenetleme diyotu D_r olmasaydı kapı diyotu C_t’yi nasıl kenetlerdi? α aralığı neden daralır?',
    'Basit RC ile neden α ≈ 180°’ye kadar inmek zordur? Rampa–eşik (ders 26.3) yönteminin üstünlüğü nedir?',
    'Endüktif bir yükte (motor) tristör alternans sonunda neden hemen sönmez? Serbest geçiş diyotunun görevi nedir?',
    'Isıtıcıda faz kontrolü yerine sıfır geçişli (tam alternans paketli) kontrol neden tercih edilir? Şebeke harmoniklerini tartış.',
    'Tetikleme anı simülasyonun 0,5 ms adımına yuvarlanıyor. Bu, α’da kaç derecelik belirsizliğe karşılık gelir?',
  ],
};

const RINV_REPORT = {
  aim: 'H-köprünün ürettiği 50 Hz kare dalgayı seri LC rezonans süzgeciyle süzerek dirençli yükte sinüse yakın bir AC elde etmek; temel bileşeni, harmonik bozulmayı (THD) ve rezonans kondansatörünün gerilim zorlanmasını hesaplayıp ölçmek.',
  theory: [
    'Kare dalga: v = (4V_DC/π)·Σ sin(nωt)/n (n tek); süzgeçsiz yükte THD = √(π²/8 − 1) ≈ %48',
    'Seri LC, f₀ = 1/(2π√(LC)) ≈ 50 Hz’e ayarlıysa temel bileşen için kısa devre, n. harmonik için Z_n ≈ nωL − 1/(nωC)',
    'Yükteki n. harmonik: V_n·R/|R + R_L + jX_n|; Q = √(L/C)/(R + R_L) büyüdükçe süzme keskinleşir',
    'Rezonansta kondansatör ve bobin gerilimi Q·V₁ mertebesindedir: bileşenler buna göre seçilmelidir',
  ],
  design: [
    HDR,
    ['V_DC ; f', `${fmt(RINV.Vdc, 0)} V ; ${fmt(RINV.f, 0)} Hz`, 'H-köprü evirici dersindeki köprü ve sürücü'],
    ['L_r ; C_r', `${fmt(RINV.L, 0)} H (${fmt(RINV.RLw, 0)} Ω) ; ${fmt(RINV.C * 1e6, 0)} µF`, `f₀ = ${fmt(RINV.f0, 2)} Hz (≈ 50 Hz)`],
    ['R_yük ; Q', `${fmt(RINV.R, 0)} Ω ; ${fmt(RINV.Q, 2)}`, '√(L/C)/(R + R_L)'],
    ['V₁ (yük, tepe)', `${fmt(RINV.V1, 2)} V`, `4·12/π = ${fmt((4 * RINV.Vdc) / Math.PI, 2)} V’un R/|Z| kadarı`],
    ['V_C (tepe)', `${fmt(RINV.Vc, 1)} V`, 'I₁/(ωC): 100 V’luk film kondansatör'],
    ['THD (kuram)', `%${fmt(RINV.THD * 100, 1)}`, 'n = 3 … 399 harmonik toplamı'],
  ],
  procedure: [
    '1. Osiloskop CH1 = köprü çıkışı (A–B), CH2 = yük gerilimi; kare dalga ile sinüse yakın yük gerilimini karşılaştır.',
    '2. “V_yük (RMS)” multimetresini oku; P = V²/R’yi hesapla.',
    '3. CH2’nin tepe değerinden temel bileşeni, mümkünse FFT ile 3. ve 5. harmoniği ölç; THD’yi hesapla.',
    '4. C_r’yi kısa devre et (yalnız L): yük geriliminin genliği ve biçimi nasıl değişti?',
    '5. C_r’yi 4,7 µF ve 22 µF yap: rezonans kayınca temel bileşenin düştüğünü göster.',
    '6. R_yük’ü 47 Ω’a düşür (Q artar): THD ve C_r gerilimindeki değişimi tabloya yaz.',
  ],
  expected: [
    EXP,
    ['V_yük (RMS)', `${fmt(RINV.Vrms, 2)} V`, `${fmt(S.rinv.vrms, 2)} V`],
    ['V₁ (temel, tepe)', `${fmt(RINV.V1, 2)} V`, `${fmt(S.rinv.v1, 2)} V`],
    ['THD (yük gerilimi)', `%${fmt(RINV.THD * 100, 1)}`, `%${fmt(S.rinv.thd, 1)}`],
    ['THD (süzgeçsiz kare)', `%${fmt(RINV.THDsq * 100, 1)}`, '—'],
  ],
  questions: [
    'Simülasyondaki THD kuramdan biraz küçük çıkıyor; 0,5 ms’lik zaman adımının yüksek harmonikleri nasıl etkileyeceğini tartış.',
    'Yük değişirse (R küçülürse) Q nasıl değişir ve süzme kalitesi neden yüke bağlıdır?',
    'SPWM + LC alçak geçiren süzgeçli eviricinin bu rezonans yaklaşımına göre üstünlükleri nelerdir?',
    'Kare dalga frekansı f₀’dan %10 saparsa yük gerilimi ne olur?',
    'Bu devrede MOSFET’ler akımın sıfıra yakın olduğu anda mı anahtarlanıyor? Yumuşak anahtarlamayı tartış.',
  ],
};

const TRK_REPORT = {
  aim: 'İntegratör içeren (tip 1) bir tesisi oransal kontrolle kapalı çevrimde sürmek; basamak girişte kalıcı hatanın sıfır, rampa girişte ise v/K_v kadar sabit olduğunu ölçmek (konum servosu benzeşimi).',
  theory: [
    'Tesis: y′ = (1/T_i)·u (motor konumu gibi integratör); kontrolör u = K·e; açık çevrim L(s) = K/(T_i·s): tip 1',
    'Basamak: e_ss = r/(1 + L(0)) = 0 — integratör kendi başına hatayı sıfırlar',
    'Rampa r = v·t: e_ss = v/K_v, K_v = lim s·L(s) = K/T_i',
    'Kapalı çevrim birinci derece: τ = T_i/K; K büyüdükçe rampa hatası ve τ küçülür',
  ],
  design: [
    HDR,
    ['K = R_f/R', `${fmt(TRK.K, 0)}`, '20 kΩ / 10 kΩ evirici toplayıcı'],
    ['T_i = R_i·C_i', `${fmt(TRK.Ti * 1000, 0)} ms`, '10 kΩ, 10 µF integratör (tesis)'],
    ['K_v ; τ', `${fmt(TRK.Kv, 0)} 1/s ; ${fmt(TRK.tau * 1000, 0)} ms`, 'K/T_i; T_i/K'],
    ['Rampa eğimi v', `${fmt(TRK.slope, 0)} V/s`, '1 V tepe, 0,5 Hz üçgen: 4·A·f'],
    ['e_ss (rampa)', `${fmt(TRK.ess * 1000, 0)} mV`, 'v/K_v'],
  ],
  procedure: [
    '1. Üçgen referansta osiloskopta r (CH1) ve y’yi (CH2) izle: y, r’yi sabit bir gecikmeyle takip eder.',
    '2. Yükselen rampanın ortasında “e = r − y” voltmetresini oku; inen rampada işaretin döndüğünü göster.',
    '3. R_f’yi 40 kΩ yap (K = 4): rampa hatasının yarıya indiğini doğrula.',
    '4. Jeneratörü kare dalgaya çevir: basamaktan birkaç τ sonra hatanın sıfıra indiğini ölç.',
    '5. Basamak cevabında τ’yu (%63 noktası) ölç ve T_i/K ile karşılaştır.',
    '6. Tesisi birinci derece (C_i’ye paralel 10 kΩ) yaparak tip 0’a çevir; basamak hatasının artık sıfır olmadığını göster.',
  ],
  expected: [
    EXP,
    ['e_ss (rampa, K = 2)', `${fmt(TRK.ess * 1000, 1)} mV`, `${fmt(S.trk.eUp, 1)} mV`],
    ['e_ss (basamak)', '0 mV', `${fmt(S.trk.eStep, 2)} mV`],
    ['τ (kapalı çevrim)', `${fmt(TRK.tau * 1000, 0)} ms`, `${fmt(TRK.tau * 1000, 0)} ms (basamaktan ölçülür)`],
  ],
  questions: [
    'Aynı tesis PI kontrolörle sürülseydi sistem tipi ve rampa hatası ne olurdu?',
    'Parabolik (ivmeli) referansta tip 1 sistemin hatası nedir?',
    'K’yı çok büyütmenin gerçek bir motor konum servosunda (sürtünme, doyum, ölçüm gürültüsü) sakıncaları nelerdir?',
    'Ölçülen hata kuramdan biraz küçük; jeneratör iç direncini ve op-amp’ın sonlu kazancını tartış.',
    'Tip 1 sistemde sabit bir yük bozucusu (tesis girişine eklenen sabit u_d) kalıcı konum hatası yaratır mı?',
  ],
};

const SRV_REPORT = {
  aim: 'İki integratörden oluşan (eylemsizlikli motor konumu benzeri) tesisi oransal konum kontrolü ve takometre (hız) geri beslemesiyle kapalı çevrimde sürmek; hız geri beslemesi kazancıyla sönüm oranını ayarlayıp yüzde aşımı ve tepe zamanını ölçmek.',
  theory: [
    'Tesis: p″ = a/τ² (iki integratör); kontrol a = g_p·(r − p) − g_v·τ·ṗ',
    'Kapalı çevrim: τ²s² + g_v·τ·s + g_p = 0 → ω_n = √g_p/τ, ζ = g_v/(2√g_p)',
    'Hız geri beslemesi kutupları ω_n’yi değiştirmeden sol yarı düzleme çeker: yalnız ζ değişir',
    'M_p = exp(−πζ/√(1 − ζ²)), t_p = π/(ω_n√(1 − ζ²)), t_s ≈ 4/(ζω_n); tip 2 tesis: basamakta kalıcı hata sıfır',
    'g_v = 0 (hız geri beslemesi yok): ζ = 0, sönümsüz salınım — saf konum kontrolü çift integratörü kararlı yapamaz',
  ],
  design: [
    HDR,
    ['τ = R_i·C_i', `${fmt(SRV.tau * 1000, 0)} ms`, '10 kΩ, 4,7 µF; iki özdeş integratör'],
    ['g_p = R_f/R_p ; ω_n', `${fmt(SRV.gp, 0)} ; ${fmt(SRV.wn, 2)} rad/s`, '√g_p/τ'],
    ['R_v = 20 kΩ', `g_v = ${fmt(SRV.gv(SRV.Rv), 2)} → ζ = ${fmt(SRV.z1, 2)}`, `M_p = %${fmt(SRV.mp(SRV.z1), 1)}, t_p = ${fmt(SRV.tp(SRV.z1) * 1000, 0)} ms`],
    ['R_v = 10 kΩ', `g_v = ${fmt(SRV.gv(SRV.Rv2), 2)} → ζ = ${fmt(SRV.z2, 2)}`, `M_p = %${fmt(SRV.mp(SRV.z2), 1)}, t_p = ${fmt(SRV.tp(SRV.z2) * 1000, 0)} ms`],
    ['Kritik sönüm için R_v', `${fmt(SRV.Rcrit / 1000, 0)} kΩ`, 'ζ = 1: R_f/(2√g_p)'],
    ['Referans', `0 ↔ ${fmt(SRV.r, 1)} V, ${fmt(SRV.f, 1)} Hz kare`, 'Toplayıcıya −r olarak girer; yarım periyot ≫ t_s'],
  ],
  procedure: [
    '1. CH1 = −r, CH2 = konum p. Yükselen basamakta p’nin tepe ve son değerini oku; M_p’yi hesapla.',
    '2. Basamaktan ilk tepeye kadar geçen süreyi (t_p) ölç; ardışık tepelerin aralığından ω_d’yi bul.',
    '3. R_v’yi 10 kΩ yap (g_v iki katı): aşımın küçüldüğünü, ω_n’nin (salınım hızının) değişmediğini göster.',
    '4. R_v’yi 5 kΩ yap (ζ = 1): aşımsız cevabı ve yükselme süresini ölç.',
    '5. R_v’yi sök (g_v = 0): sönümsüz salınımı gözle; ω_n’yi frekansından ölç.',
    '6. R_p’yi 5 kΩ yap (g_p = 2): ω_n ve ζ’nin nasıl değiştiğini hesapla ve ölç.',
  ],
  expected: [
    EXP,
    ['M_p (R_v = 20 kΩ)', `%${fmt(SRV.mp(SRV.z1), 1)}`, `%${fmt(S.srv.mp1, 1)}`],
    ['t_p (R_v = 20 kΩ)', `${fmt(SRV.tp(SRV.z1) * 1000, 0)} ms`, `${fmt(S.srv.tp1, 0)} ms`],
    ['M_p (R_v = 10 kΩ)', `%${fmt(SRV.mp(SRV.z2), 1)}`, `%${fmt(S.srv.mp2, 1)}`],
    ['t_p (R_v = 10 kΩ)', `${fmt(SRV.tp(SRV.z2) * 1000, 0)} ms`, `${fmt(S.srv.tp2, 0)} ms`],
    ['Son değer (r = 0,5 V)', `${fmt(SRV.r * 1000, 0)} mV`, `${fmt(S.srv.yf, 0)} mV`],
  ],
  questions: [
    'Hız geri beslemesi yerine kontrolöre türev (D) terimi eklemek aynı karakteristik denklemi verir mi? Farkı nedir (sıfır)?',
    'Gerçek bir DC motorda takometre yerine enkoder kullanılırsa hız bilgisi nasıl elde edilir?',
    'g_p’yi artırınca hem ω_n hem ζ değişiyor; ζ’yi sabit tutmak için g_v nasıl ayarlanmalı?',
    'Tesise sürtünme (p″ = a/τ² − b·ṗ) eklenirse sönüm nasıl değişir?',
    'Bu sistem neden rampa referansını da sıfır kalıcı hatayla izler (tip 2)?',
  ],
};

const PSO_REPORT = {
  aim: 'Üç kademeli CR merdiveni ve evirici yükselteçten oluşan faz kaydırmalı osilatörün kararlılık sınırını Routh–Hurwitz ile bulmak; kazanç kritik değeri (29) aştığında kendini sürdüren salınımın başladığını, altında söndüğünü ölçmek.',
  theory: [
    'CR merdiveni (son R sanal toprakta): H(s) = x³/(x³ + 6x² + 5x + 1), x = sRC; evirici −K ile çevrim: (1 + K)x³ + 6x² + 5x + 1 = 0',
    'Routh: 6·5 > (1 + K)·1 → K < 29 kararlı; K = 29’da kutuplar sanal eksende, ω = 1/(√6·RC)',
    'K > 29: karmaşık kutup çifti sağ yarı düzlemde, genlik e^{σt} ile büyür; op-amp doyumu genliği sınırlar',
    'Salınım frekansı büyüyen kutbun sanal kısmına yakındır: K arttıkça f, f₀’ın altına kayar',
  ],
  design: [
    HDR,
    ['R ; C', `${fmt(PSO.R / 1000, 0)} kΩ ; ${fmt(PSO.C * 1e6, 0)} µF`, `f₀ = 1/(2π√6·RC) = ${fmt(PSO.f, 2)} Hz`],
    ['K = R_f/R', `${fmt(PSO.K, 0)} (R_f = ${fmt(PSO.Rf / 1000, 0)} kΩ)`, `K_kr = 29’un %${fmt((PSO.K / 29 - 1) * 100, 0)} üstü: güvenli başlama, az bozulma`],
    ['Kutuplar (K = 33)', `σ = ${fmt(PSO.r.sigma, 2)} 1/s, ω = ${fmt(PSO.r.w, 1)} rad/s`, `f = ${fmt(PSO.r.w / (2 * Math.PI), 2)} Hz`],
    ['Kutuplar (K = 27)', `σ = ${fmt(PSO.roots(27).sigma, 2)} 1/s`, 'Kararlı: salınım söner'],
    ['Kazanç payı (K = 33)', dB(PSO.GMdB), '20·log(29/K) < 0: kararsız'],
  ],
  procedure: [
    '1. “Dürt” butonuna kısa bas (sıfır denge noktasından çıkmak için küçük bir bozucu). CH1’de çıkışın büyüyüp doyumda salındığını gözle.',
    '2. Salınım frekansını ölç ve hem f₀ hem K = 33 için kutup frekansıyla karşılaştır.',
    '3. CH2’de (merdiven çıkışı) dalganın çıkıştan çok daha sinüs olduğunu göster: merdiven alçak frekansları zayıflatan bir süzgeçtir.',
    '4. R_f’yi 270 kΩ yap (K = 27): genliğin üstel söndüğünü ölç; iki tepe oranından σ’yı hesapla.',
    '5. R_f’yi 290 kΩ’a (K_kr) yaklaştır; sönme/büyüme hızının sıfıra yaklaştığını gözle.',
    '6. R_f’yi 470 kΩ yap: doyumun artmasıyla frekansın düştüğünü ve dalganın kareleştiğini göster.',
  ],
  expected: [
    EXP,
    ['f (K = 33)', `${fmt(PSO.r.w / (2 * Math.PI), 2)} Hz`, `${fmt(S.pso.f, 2)} Hz`],
    ['Çıkış tepe-tepe', 'Doyum (≈ ±8 V)', `${fmt(S.pso.pp, 1)} V`],
    ['σ (K = 27)', `${fmt(PSO.roots(27).sigma, 2)} 1/s`, `${fmt(S.pso.sig27, 2)} 1/s`],
  ],
  questions: [
    'Merdiven elemanlarının yerini değiştirip (seri R, paralel C) kurarsan kritik kazanç ve frekans ne olur?',
    'Genliği doyum yerine bir AGC (ör. diyot–direnç ya da lamba) ile sınırlamanın dalga biçimine etkisi nedir?',
    'Ölçülen σ kuramdan biraz hızlı; LM358’in sonlu açık çevrim kazancı ve çıkış direnci bunu nasıl açıklar?',
    'Nyquist ölçütüyle aynı K_kr’yi bul: |L(jω₁₈₀)| = K/29.',
    'Bir kontrol çevriminde istenmeyen salınım (ders 27.5) ile osilatördeki istenen salınımın ortak koşulu nedir?',
  ],
};

const DEC_REPORT = {
  aim: '3→8 kod çözücünün (74HC138) her çıkışının bir minterm olduğunu kullanarak tam toplayıcının toplam ve elde çıkışlarını “minterm toplamı” biçiminde gerçeklemek; aktif düşük çıkışlar için De Morgan’ı uygulamak.',
  theory: [
    'Kod çözücü: girişteki CBA sayısına karşılık gelen Y_n çıkışı 0 (aktif düşük): Y̅_n = m_n',
    'Herhangi bir 3 değişkenli fonksiyon F = Σm_i; aktif düşük çıkışlarla F = NAND(Y̅_i, …) (De Morgan)',
    'Tam toplayıcı: S = Σm(1, 2, 4, 7), C_o = Σm(3, 5, 6, 7)',
    'Dört girişli NAND = NAND(VE(a, b), VE(c, d)): 74HC08 + 74HC00',
  ],
  design: [
    HDR,
    ['Girişler', 'A = 1. kol, B = 2. kol, Cᵢ = 3. kol', '10 kΩ aşağı çekme; A en düşük bit'],
    ['S', 'NAND(Y̅1·Y̅2, Y̅4·Y̅7)', 'U2 1. ve 2. VE, U3 1. NAND'],
    ['C_o', 'NAND(Y̅3·Y̅5, Y̅6·Y̅7)', 'U2 3. ve 4. VE, U3 2. NAND'],
    ['Etkinleştirme', 'G1 = 1, G2A̅ = G2B̅ = 0', 'Yoksa tüm çıkışlar 1 (F = 0)'],
    ['Entegre sayısı', '3 (138 + 08 + 00)', 'Kapılarla tam toplayıcı da 3 entegre ister'],
  ],
  procedure: [
    '1. Tam toplayıcının doğruluk tablosunu yaz ve S ile C_o’nun mintermlerini belirle.',
    '2. DIP anahtarlarla 000 … 111 birleşimlerini sırayla uygula; S (yeşil) ve C_o (kırmızı) LED’lerini tabloya geçir.',
    '3. Mantık probuyla her birleşimde 74HC138’in hangi çıkışının 0 olduğunu doğrula.',
    '4. G1’i 0’a çek: her iki LED’in söndüğünü göster (etkinleştirme girişi).',
    '5. Aynı entegrelerle S ⊕ C_o ya da çoğunluk fonksiyonu gibi başka bir fonksiyonu yalnız bağlantı değiştirerek kur.',
  ],
  expected: [
    EXP,
    ['C_o S (CᵢBA = 000 … 111)', [0, 1, 2, 3, 4, 5, 6, 7].map((n) => { const f = DEC.f(n & 1, (n >> 1) & 1, (n >> 2) & 1); return `${f.co}${f.s}`; }).join(' '), S.dec.table],
    ['Kullanılan kapı', '4 × VE + 2 × NAND', '3 entegre'],
  ],
  questions: [
    'Dört bitlik bir toplayıcı için bu yöntem ölçeklenebilir mi? Kaç girişli kod çözücü gerekirdi?',
    'Aktif yüksek çıkışlı bir kod çözücü olsaydı hangi kapı (VEYA) gerekirdi?',
    'İki 74HC138’i G girişleriyle 4→16 kod çözücüye nasıl genişletirsin?',
    'Bellek adres çözmede kod çözücünün görevi nedir? Örnek bir adres haritası çiz.',
    'Çoklayıcıyla (ders 28.2) aynı fonksiyonu kurmakla karşılaştır: hangisi daha az bağlantı ister?',
  ],
};

const QUIZ_REPORT = {
  aim: 'İki D flip-flop’u çapraz kilitleyerek “ilk basan kazanır” yarışma devresini kurmak; kenar tetiklemenin, asenkron silmenin (CLR̅) ve bir flip-flop çıkışının ötekinin verisini kilitlemesinin bellek davranışını göstermek.',
  theory: [
    'D flip-flop yalnız CLK’nin yükselen kenarında Q⁺ = D alır; kenarlar arasında durumunu korur',
    'Çapraz kilit: D₁ = Q̅₂, D₂ = Q̅₁. İlk basan kendi Q’sunu 1 yapar ve ötekinin D’sini 0’a çeker: ikinci basış 0 yükler',
    'CLR̅ asenkron ve aktif düşüktür: sunucu butonu iki flip-flop’u saatten bağımsız sıfırlar',
    'İki basış aynı ns penceresine düşerse kurulma/tutma süresi çiğnenebilir (yarı kararlılık); gerçek devrede butonlar eşzamanlanır',
  ],
  design: [
    HDR,
    ['Entegre', '74HC74 (çift D flip-flop)', 'Her yarışmacıya bir flip-flop'],
    ['Buton girişleri', 'Basınca +5 V, 10 kΩ aşağı çekme', 'Bırakılan butonda CLK = 0'],
    ['Sıfırlama', 'CLR̅: 10 kΩ yukarı çekme, buton GND’ye', 'Aktif düşük'],
    ['Çıkış', '330 Ω + LED', '≈ 9 mA'],
    ['PRE̅', '+5 V’a bağlı', 'Kullanılmıyor'],
  ],
  procedure: [
    '1. Beslemeyi aç; iki LED’in de sönük olduğunu doğrula (gerekirse sunucu butonuna bas).',
    '2. 2. yarışmacının butonuna bas: Işık 2 yanmalı. Ardından 1. yarışmacıya bas: Işık 1 yanmamalı.',
    '3. Sunucu butonuyla sıfırla; sırayı ters çevirip tekrarla.',
    '4. Mantık probuyla 1D ve 2D uçlarını izle: ilk basıştan sonra karşı tarafın D’sinin 0 olduğunu göster.',
    '5. Bir butonu basılı tutarken sunucu butonuna bas: CLR̅’nin saatten bağımsız çalıştığını gözle.',
    '6. Devreyi üç yarışmacıya genişletmek için D girişlerinin nasıl kurulacağını (NOR ile) tasarla.',
  ],
  expected: [
    EXP,
    ['2 önce basar', 'Işık 2 yanar, 1 kilitli', 'Işık 2 yanar, 1 kilitli'],
    ['Sıfırla sonra 1 önce basar', 'Işık 1 yanar', 'Işık 1 yanar'],
    ['Sıfırla', 'İkisi de söner', 'İkisi de söner'],
  ],
  questions: [
    'Butonların sıçraması (bounce) bu devrede sorun yaratır mı? Neden?',
    'İki yarışmacı aynı anda basarsa (aynı saat kenarı) ne olabilir? Bunu çözmek için ne önerirsin?',
    'Aynı işlevi SR mandallarla (74HC02) kurmayı tasarla; flip-flop çözümüyle karşılaştır.',
    'CLR̅ yerine eşzamanlı (saatli) bir sıfırlama kullanılsaydı devre nasıl değişirdi?',
    'Bir buzzer’ı “herhangi bir ışık yandı” sinyaliyle sürmek için hangi kapı gerekir?',
  ],
};

const HOW_REPORT = {
  aim: 'Op-amp ile gerilim kontrollü akım kaynağı (Howland) kurmak; yük akımının yükten bağımsız ve V_in/R1’e eşit olduğunu ölçmek; direnç uyumsuzluğunun bağımlı kaynağın Norton eşdeğerine sonlu — hatta negatif — bir çıkış direnci eklediğini göstermek.',
  theory: [
    'Sanal kısa devre: v₋ = v₊ = v_L, V_o = v_L(1 + R4/R3)',
    'Yük düğümü: I_L = (V_in − v_L)/R1 + (V_o − v_L)/R2 = V_in/R1 + v_L·[R4/(R2·R3) − 1/R1]',
    'Norton eşdeğeri: I_N = V_in/R1, 1/R_o = 1/R1 − R4/(R2·R3); R1·R3 = R2·R4 ise R_o → ∞ (ideal GKAK, g_m = 1/R1)',
    'Uyum bozulursa R_o sonlu: R4 küçükse pozitif, büyükse negatif direnç (bağımlı kaynak etkisi)',
    'Çıkış doyumu yük aralığını sınırlar: V_o = 2·I·R_L ≤ V_doyum',
  ],
  design: [
    HDR,
    ['R1 = R2 = R3 = R4', '1 kΩ (%1)', 'Köprü dengesi R1R3 = R2R4'],
    ['V_in ; g_m', `${fmt(HOW.Vin, 0)} V ; 1 mS`, `I_L = ${fmt(HOW.In() * 1000, 0)} mA`],
    ['R_L,maks', `≈ ${fmt(HOW.RLmax / 1000, 1)} kΩ`, '±12 V’ta LM358 çıkışı ≈ 10,5 V’a çıkar; V_o = 2·I·R_L'],
    ['R4 = 900 Ω → R_o', `${fmt(HOW.Rob / 1000, 0)} kΩ`, '1/R1 − R4/(R2R3)'],
    ['R4 = 1,1 kΩ → R_o', `${fmt(1 / HOW.Go({ ...HOW, R4: 1100 }) / 1000, 0)} kΩ`, 'Negatif çıkış direnci'],
  ],
  procedure: [
    '1. R_L = 1 kΩ, 2,2 kΩ ve 4,7 kΩ iken I_L’yi oku: akımın yükten bağımsız olduğunu göster.',
    '2. Her yükte V_L ve V_o’yu ölç; V_o = 2·V_L bağıntısını doğrula ve en büyük yükü bul.',
    '3. V_in’i 0,5 V ve 2 V yap: I_L = V_in/R1 (geçiş iletkenliği) doğrusallığını tabloya yaz.',
    '4. R4’ü 900 Ω yap; iki yükteki akımlardan R_o = ΔV_L/(−ΔI_L)’yi hesapla.',
    '5. R4’ü 1,1 kΩ yap: yük büyüdükçe akımın arttığını (negatif R_o) göster.',
    '6. R_L’yi 10 kΩ yap: çıkış doyuma girince akım kaynağının davranışını kaybettiğini gözle.',
  ],
  expected: [
    EXP,
    ['I_L (R_L = 1 kΩ)', '1,000 mA', `${fmt(S.how.i10, 3)} mA`],
    ['I_L (R_L = 4,7 kΩ)', '1,000 mA', `${fmt(S.how.i47, 3)} mA`],
    ['I_L (R4 = 900 Ω, 2,2 kΩ)', `${fmt(HOW.IL(2200, { ...HOW, R4: HOW.R4b }) * 1000, 3)} mA`, `${fmt(S.how.ib, 3)} mA`],
    ['I_L (R4 = 1,1 kΩ, 2,2 kΩ)', `${fmt(HOW.IL(2200, { ...HOW, R4: 1100 }) * 1000, 3)} mA`, `${fmt(S.how.ic, 3)} mA`],
  ],
  questions: [
    'Yükteki küçük akım düşüşünü (≈ %0,3) op-amp’ın sonlu kazancıyla açıkla.',
    '%1 toleranslı dirençlerle en kötü durumda R_o ne olur?',
    'Negatif çıkış direnci hangi koşulda devreyi kararsız yapar (R_L > |R_o|)?',
    'Bu kaynağı bir kondansatörü sabit akımla doldurmakta kullanırsan v_C(t) nasıl olur? (rampa üreteci)',
    'Ders 29.1’deki test kaynağı yöntemiyle R_o’yu nasıl ölçerdin?',
  ],
};

const PAD_REPORT = {
  aim: '50 Ω sistem için 6 dB’lik simetrik T zayıflatıcı tasarlamak; giriş direncinin uyumlu (≈ 50 Ω) kaldığını, zayıflamanın ABCD parametreleriyle hesaplandığını ve iki katın kaskadında ABCD matrislerinin çarpılarak 12 dB verdiğini ölçmek.',
  theory: [
    'Simetrik T ağı: seri kollar R_a = R_b, paralel kol R_c; K = 10^(dB/20)',
    'Uyumlu tasarım: R_a = Z₀(K − 1)/(K + 1), R_c = 2Z₀K/(K² − 1) → Z_giriş = Z₀ (Z₀ ile sonlandırıldığında)',
    'ABCD: A = D = 1 + R_a/R_c, B = 2R_a + R_a²/R_c, C = 1/R_c; Z_L yükünde V₁/V₂ = A + B/Z_L',
    'Kaskad: [ABCD]_top = [ABCD]₁·[ABCD]₂; uyumlu katlarda dB’ler toplanır',
  ],
  design: [
    HDR,
    ['Z₀ ; zayıflama', `${fmt(PAD.Z0, 0)} Ω ; ${fmt(PAD.dB, 0)} dB`, `K = ${fmt(PAD.K, 3)}`],
    ['R_a = R_b', `${fmt(PAD.Ra, 1)} Ω`, `Kuram ${fmt(PAD.RaIdeal, 2)} Ω → E96`],
    ['R_c', `${fmt(PAD.Rc, 1)} Ω`, `Kuram ${fmt(PAD.RcIdeal, 2)} Ω → E96`],
    ['A ; B ; C', `${fmt(PAD.A, 3)} ; ${fmt(PAD.B, 2)} Ω ; ${fmt(PAD.C * 1000, 2)} mS`, 'AD − BC = 1 (karşılıklı ağ)'],
    ['Kaynak', `${fmt(PAD.Vs, 0)} V + 50 Ω`, 'Uyumlu kaynak: V₁ ≈ V_s/2'],
  ],
  procedure: [
    '1. Anahtar A’da (tek kat, 50 Ω yük): V₁, V₂ ve I₁’i oku; Z_giriş = V₁/I₁ ve zayıflama 20·log(V₁/V₂)’yi hesapla.',
    '2. Yükü sökerek (açık devre) ve kısa devre ederek A, B, C, D parametrelerini ölçümden çıkar.',
    '3. Anahtarı B’ye al (iki kat kaskad): V₁ ve V₃’ü oku; toplam zayıflamayı hesapla.',
    '4. Ölçtüğün tek kat ABCD matrisinin karesini alıp kaskad sonucuyla karşılaştır.',
    '5. Yükü 100 Ω yap: uyumsuz yükte zayıflamanın ve giriş direncinin değiştiğini göster.',
  ],
  expected: [
    EXP,
    ['Z_giriş (tek kat)', `${fmt(PAD.zin(PAD.Z0), 2)} Ω`, `${fmt(S.pad.zin, 2)} Ω`],
    ['V₂ (tek kat)', `${fmt(PAD.V2, 4)} V`, `${fmt(S.pad.v2, 4)} V`],
    ['Zayıflama (tek kat)', dB(PAD.dB1), dB(20 * Math.log10(S.pad.v1 / S.pad.v2))],
    ['V₃ (iki kat)', `${fmt(PAD.V3, 4)} V`, `${fmt(S.pad.v3, 4)} V`],
    ['Zayıflama (iki kat)', dB(PAD.dB2), dB(PAD.dB2)],
  ],
  questions: [
    'Aynı 6 dB’i π ağıyla tasarla; T ile π arasında Y–Δ dönüşümünü göster.',
    'Zayıflatıcı neden bir yükseltecin çıkışını uyumsuz yüke karşı “yalıtır”? Geri dönüş kaybını (return loss) tartış.',
    'E96’ya yuvarlamanın zayıflamaya ve Z_giriş’e etkisi ne kadar?',
    '6 dB’lik bir zayıflatıcıda yükteki güç kaynağın verebileceği en büyük gücün yüzde kaçıdır?',
    'Yüksek frekansta (yüzlerce MHz) bu direnç ağının davranışını ne bozar?',
  ],
};

const TRI_REPORT = {
  aim: 'Üç fazlı yıldız kaynağın fazlarını diyotlarla ortak bir yüke bağlayarak üç darbeli (yarım dalga) doğrultucu kurmak; ortalama çıkışı, en küçük değeri ve 3f dalgalanma frekansını hesaplayıp tek fazlı doğrultucuyla karşılaştırmak.',
  theory: [
    'Her an en yüksek gerilimli fazın diyotu iletir; diğerleri ters kutuplanır: çıkış fazların üst zarfıdır',
    'Bir faz 120° boyunca (30° … 150°) iletir: V_ort = (3√3/2π)·V_p ≈ 0,827·V_p',
    'Geçiş anında iki faz eşit: V_min = V_m·sin 30° − V_D = V_m/2 − V_D',
    'Dalgalanma frekansı 3f (150 Hz): süzgeç tek fazlı yarım dalgaya göre çok daha küçük olabilir',
    'Yük akımının dönüşü nötrdür: nötr iletkeni DC bileşeni taşır',
  ],
  design: [
    HDR,
    ['V_m ; f', `${fmt(TRI.Vm, 0)} V ; ${fmt(TRI.f, 0)} Hz`, 'Üç faz dersindeki kaynak (izleyici + iki tüm geçiren kat)'],
    ['R_φ ; C_φ', `${fmt(TRI.Rph, 0)} Ω ; ${fmt(TRI.C * 1e6, 0)} µF`, '√3/(ωC): her kat −120°'],
    ['Diyot ; V_D', `1N4148 ; ${fmt(TRI.VD, 1)} V`, 'Birkaç mA’de ileri gerilim'],
    ['R_yük', `${fmt(TRI.RL, 0)} Ω`, `I_ort ≈ ${fmt(TRI.avg, 1)} mA: LM358 çıkışı rahat sürer`],
    ['V_ort (kuram)', `${fmt(TRI.avg, 2)} V`, `0,827·(V_m − V_D); tek fazlı yarım dalga ${fmt(TRI.avg1, 2)} V`],
  ],
  procedure: [
    '1. CH1 = A fazı, CH2 = yük gerilimi; çıkışın üç fazın üst zarfı olduğunu ve her 20 ms’de üç tepe bulunduğunu göster.',
    '2. “V_ort (DC)” multimetresini oku ve 0,827·(V_m − V_D) ile karşılaştır.',
    '3. CH2’nin en küçük ve en büyük değerini ölç; tepe-tepe dalgalanmayı hesapla.',
    '4. D_B ve D_C’yi sök (tek faz yarım dalga): ortalamanın ve dalgalanmanın nasıl değiştiğini tabloya yaz.',
    '5. Yüke 100 µF paralel bağla; dalgalanmayı ΔV ≈ I/(3f·C) ile karşılaştır.',
    '6. Altı diyotlu köprüyle (6 darbeli) V_ort = (3√3/π)·V_m olacağını hesapla ve kurmayı tasarla.',
  ],
  expected: [
    EXP,
    ['V_ort', `${fmt(TRI.avg, 2)} V`, `${fmt(S.tri.avg, 2)} V`],
    ['V_min', `${fmt(TRI.min, 2)} V`, `${fmt(S.tri.min, 2)} V`],
    ['V_maks', `${fmt(TRI.Vp, 2)} V`, `${fmt(S.tri.max, 2)} V`],
    ['Dalgalanma frekansı', `${fmt(TRI.fr, 0)} Hz`, '150 Hz (40 ms’de 6 tepe)'],
  ],
  questions: [
    'Ortalama değerin kuramdan biraz düşük çıkmasını diyot düşümünün akımla değişmesi ve faz kaydırıcıların hatasıyla açıkla.',
    'Bu doğrultucunun beslediği trafonun sekonderinde DC akım bileşeni neden sorun yaratır?',
    'Altı darbeli köprü doğrultucuda dalgalanma frekansı ve V_ort nedir? Nötr gerekli midir?',
    'Bir fazın diyotu açık devre olursa çıkış dalga biçimi nasıl değişir? Osiloskopta nasıl tanırsın?',
    'Endüstride 12 darbeli doğrultucular neden kullanılır?',
  ],
};

const CT_REPORT = {
  aim: 'İki özdeş trafonun sekonderlerini nokta kuralına göre seri bağlayıp orta uçlu bir sargı elde etmek; yardımlaşan bağlantıda uçlar arası gerilimin 2·n·V olduğunu, iki diyotla tam dalga doğrultma yapıldığını ve sargılardan biri ters bağlanınca devrenin yarım dalgaya düştüğünü ölçmek.',
  theory: [
    'Nokta kuralı: akım noktalı uçlardan girerken gerilimler aynı yönde endüklenir; noktalı uç → noktasız uç → noktalı uç seri bağlantısı yardımlaşandır',
    'Yardımlaşan seri: v_uç = v₁ + v₂ = 2·n·v_p; orta nokta toprakken iki uç 180° zıt fazdadır',
    'Orta uçlu tam dalga: her alternansta bir diyot iletir; V_ort = 2(V_m − V_D)/π, dalgalanma 2f, her diyot 2V_m ters gerilim görür',
    'Karşıt seri: v_uç = v₁ − v₂ = 0; iki uç aynı fazda, iki diyot aynı alternansta iletir: yarım dalga (V_ort = (V_m − V_D)/π)',
  ],
  design: [
    HDR,
    ['Kaynak ; n', `${fmt(CT.V, 0)} V, 50 Hz ; ${fmt(CT.n, 1)} (2:1)`, 'Primerler paralel, noktalı uçlar L’de'],
    ['Her sekonder', `${fmt(CT.Vs, 0)} V RMS (V_m = ${fmt(CT.Vm, 2)} V)`, 'n·V'],
    ['Uç-uç (yardımlaşan)', `${fmt(CT.Vend, 0)} V RMS`, '“12 V orta uçlu” sargı'],
    ['Diyot ; V_D ; PIV', `1N4007 ; ${fmt(CT.VD, 1)} V ; ${fmt(CT.PIV, 1)} V`, 'Ters gerilim 2V_m: 1000 V’luk diyotta bol pay'],
    ['R_yük ; I_ort', `${fmt(CT.RL, 0)} Ω ; ${fmt(CT.Iavg * 1000, 0)} mA`, '2(V_m − V_D)/(π·R)'],
  ],
  procedure: [
    '1. S_a = S_b = A (yardımlaşan): “V_uç-uç” multimetresini oku; 2·n·V ile karşılaştır.',
    '2. Osiloskop CH1 = uç 1, CH2 = yük: yükte her 10 ms’de bir tepe (100 Hz) olduğunu göster; V_ort’u oku.',
    '3. İki anahtarı da B’ye al (T2 ters, karşıt): V_uç-uç’un ≈ 0’a düştüğünü, yükte 50 Hz yarım dalga kaldığını göster.',
    '4. Karşıt bağlantıda V_ort’u oku ve (V_m − V_D)/π ile karşılaştır.',
    '5. Yalnız bir anahtarı çevir (S_a = A, S_b = B): T2’nin kısa devre olup olmadığını ve devrenin ne yaptığını açıkla.',
    '6. Bir diyotun ters gerilimini osiloskopla ölç ve 2V_m ile karşılaştır.',
  ],
  expected: [
    EXP,
    ['V_uç-uç (yardımlaşan)', `${fmt(CT.Vend, 2)} V`, `${fmt(S.ct.vend, 2)} V`],
    ['V_ort (yardımlaşan)', `${fmt(CT.avgFull, 2)} V`, `${fmt(S.ct.avgF, 2)} V`],
    ['Dalgalanma frekansı', '100 Hz', `${fmt(S.ct.fr, 0)} Hz`],
    ['V_uç-uç (karşıt)', '0 V', `${fmt(S.ct.vendOpp, 2)} V`],
    ['V_ort (karşıt)', `${fmt(CT.avgHalf, 2)} V`, `${fmt(S.ct.avgH, 2)} V`],
  ],
  questions: [
    'Orta uçlu doğrultucuyu köprü doğrultucuyla diyot sayısı, diyot ters gerilimi ve trafo kullanımı açısından karşılaştır.',
    'Gerçek trafolarda iki sekonder tam özdeş değilse (n₁ ≠ n₂) yükte ne görürsün?',
    'Sekonderleri paralel bağlamak (akımı artırmak) için nokta kuralı neden daha da kritiktir? Ters paralel bağlanırsa ne olur?',
    'Bağlaşım katsayısı k < 1 (kaçak endüktans) diyot iletim anlarını nasıl etkiler?',
    'Simetrik ±V besleme elde etmek için aynı orta uçlu sargıyı nasıl kullanırsın?',
  ],
};

const M7 = (lesson, desc, report) => ({ lvl: 3, lesson, desc, report });
/** Föylü üniversite projeleri (projects.js’te uni() ile lvl 4 olur) */
export const UNI_META = {
  'Doğrultuculu akü şarj cihazı: iletim açısı ve şarj akımı': M7(
    'l26-dogrultucu',
    `15 V AC, 1N4007 köprü ve 10 Ω seri dirençle 12 V akü şarjı: diyotlar yalnız her alternansın ≈ ${fmt(CHG.cond, 0)}°’lik tepe bölümünde iletir. Ortalama şarj akımı ≈ ${fmt(CHG.Iavg * 1000, 0)} mA, tepe ≈ ${fmt(CHG.Ipk * 1000, 0)} mA.`,
    CHG_REPORT,
  ),
  'RC faz kaydırmalı tristör dimmer (ısıtıcı güç ayarı)': M7(
    'l26-scr',
    `24 V, 50 Hz’te 2N5060 tristör, 1 µF + 250 kΩ potlu RC zamanlama ile tetiklenir: pot %15’te α ≈ ${fmt(DIM.aA, 0)}° (V_ort ≈ ${fmt(DIM.avg(DIM.aA), 1)} V), %40’ta α ≈ ${fmt(DIM.aB, 0)}° (≈ ${fmt(DIM.avg(DIM.aB), 1)} V). 220 Ω ısıtıcının gücü potla ayarlanır.`,
    DIM_REPORT,
  ),
  'Rezonans süzgeçli H-köprü evirici: kareden sinüse': M7(
    'l26-evirici',
    `12 V H-köprünün 50 Hz kare dalgası seri 1 H + 10 µF rezonans süzgeçten (f₀ ≈ ${fmt(RINV.f0, 1)} Hz) geçer: 100 Ω yükte ≈ ${fmt(RINV.Vrms, 1)} V RMS, THD ≈ %${fmt(RINV.THD * 100, 1)} (süzgeçsiz kare dalga %48).`,
    RINV_REPORT,
  ),
  'Tip 1 izleme sistemi: rampa hatası ve K_v': M7(
    'l27-kalici',
    `Op-amp integratör tesisi (T_i = 0,1 s) K = 2 oransal kontrolle sürülür: K_v = ${fmt(TRK.Kv, 0)} 1/s. ${fmt(TRK.slope, 0)} V/s’lik rampada sabit ${fmt(TRK.ess * 1000, 0)} mV hata, basamakta sıfır hata.`,
    TRK_REPORT,
  ),
  'Takometre geri beslemeli konum servosu: ζ ayarı': M7(
    'l27-ikinci',
    `Çift integratör tesis (τ = ${fmt(SRV.tau * 1000, 0)} ms) konum ve hız geri beslemesiyle sürülür: ω_n ≈ ${fmt(SRV.wn, 1)} rad/s. R_v = 20 kΩ’ta ζ = ${fmt(SRV.z1, 2)} → %${fmt(SRV.mp(SRV.z1), 0)} aşım; 10 kΩ’ta ζ = ${fmt(SRV.z2, 2)} → %${fmt(SRV.mp(SRV.z2), 0)}.`,
    SRV_REPORT,
  ),
  'Faz kaydırmalı RC osilatör: kritik kazanç 29': M7(
    'l27-kararlilik',
    `Üç CR kademesi (10 kΩ, 1 µF) ve evirici LM358: Routh’a göre K > 29’da kararsız. K = 33 ile ≈ ${fmt(PSO.r.w / (2 * Math.PI), 1)} Hz’te kendini sürdüren salınım (f₀ = ${fmt(PSO.f, 2)} Hz); K = 27’de genlik σ ≈ ${fmt(PSO.roots(27).sigma, 2)} 1/s ile söner.`,
    PSO_REPORT,
  ),
  '74HC138 kod çözücüyle tam toplayıcı': M7(
    'l28-mux',
    '74HC138’in aktif düşük çıkışları mintermlerdir: S = Σm(1, 2, 4, 7) ve C_o = Σm(3, 5, 6, 7), 74HC08 + 74HC00 ile dört girişli NAND olarak toplanır. DIP anahtarlarla 8 birleşimin hepsi LED’lerde sınanır.',
    DEC_REPORT,
  ),
  'Yarışma butonu: ilk basan kilitler (74HC74)': M7(
    'l28-mandal',
    'İki D flip-flop çapraz kilitli (D₁ = Q̅₂, D₂ = Q̅₁): ilk basan yarışmacının ışığı yanar, ötekinin basışı 0 yükler. 74HC74’ün aktif düşük CLR̅ uçları sunucu butonuyla ikisini birden sıfırlar.',
    QUIZ_REPORT,
  ),
  'Howland akım kaynağı: op-amp ile GKAK': M7(
    'l29-bagimli',
    `Dört eşit 1 kΩ dirençli Howland devresi (LM358, ±12 V): 1 V kontrol gerilimi 1 kΩ … 4,7 kΩ yükte 1 mA basar. R4 = 900 Ω ile R_o = +${fmt(HOW.Rob / 1000, 0)} kΩ, 1,1 kΩ ile −10 kΩ (negatif direnç).`,
    HOW_REPORT,
  ),
  '50 Ω T zayıflatıcı (6 dB) ve kaskad bağlantı': M7(
    'l29-ikikapili',
    `16,5 Ω / 66,5 Ω / 16,5 Ω T ağı 50 Ω yükte ${fmt(PAD.dB1, 2)} dB zayıflatır, giriş direnci ≈ ${fmt(PAD.zin(PAD.Z0), 1)} Ω kalır. İki kat kaskadda ABCD matrisleri çarpılır: ${fmt(PAD.dB2, 2)} dB.`,
    PAD_REPORT,
  ),
  'Üç fazlı yarım dalga (3 darbeli) doğrultucu': M7(
    'l29-ucfaz',
    `Op-amp’lı üç faz kaynağı (5 V tepe, 50 Hz) üç 1N4148 ile 1 kΩ yükü besler: çıkış fazların üst zarfı, V_ort ≈ 0,827·(V_m − V_D) ≈ ${fmt(TRI.avg, 2)} V, dalgalanma ${fmt(TRI.fr, 0)} Hz.`,
    TRI_REPORT,
  ),
  'Nokta kuralı: iki sekonderle orta uçlu tam dalga doğrultucu': M7(
    'l29-baglasim',
    `İki 2:1 trafonun 6 V’luk sekonderleri yardımlaşan seri bağlanınca uçlar arası ${fmt(CT.Vend, 0)} V olur; iki 1N4007 ile 100 Ω yükte ≈ ${fmt(CT.avgFull, 1)} V ortalama, 100 Hz dalgalanma. Sargılardan biri ters (karşıt) bağlanınca uçlar aynı fazda: yarım dalga.`,
    CT_REPORT,
  ),
};

/** lvl 1–3 projeler: bu partide yok (hepsi 26–29. seviye, üniversite) */
export const META = {};

/** Proje adları ve açıklamalarının İngilizcesi (i18n-extra.js'e bağlı) */
const EN_TEXT = {
  'Doğrultuculu akü şarj cihazı: iletim açısı ve şarj akımı': [
    'Rectifier battery charger: conduction angle and charge current',
    `12 V battery charging from 15 V AC through a 1N4007 bridge and a 10 Ω series resistor: the diodes conduct only for the ≈ ${fe(CHG.cond, 0)}° peak part of each half cycle. Average charge current ≈ ${fe(CHG.Iavg * 1000, 0)} mA, peak ≈ ${fe(CHG.Ipk * 1000, 0)} mA.`,
  ],
  'RC faz kaydırmalı tristör dimmer (ısıtıcı güç ayarı)': [
    'RC phase-shift thyristor dimmer (heater power control)',
    `On 24 V, 50 Hz a 2N5060 thyristor is fired by a 1 µF + 250 kΩ pot RC timing network: at 15 % pot α ≈ ${fe(DIM.aA, 0)}° (V_avg ≈ ${fe(DIM.avg(DIM.aA), 1)} V), at 40 % α ≈ ${fe(DIM.aB, 0)}° (≈ ${fe(DIM.avg(DIM.aB), 1)} V). The pot sets the power of a 220 Ω heater.`,
  ],
  'Rezonans süzgeçli H-köprü evirici: kareden sinüse': [
    'H-bridge inverter with resonant filter: square to sine',
    `The 50 Hz square wave of a 12 V H-bridge passes a series 1 H + 10 µF resonant filter (f₀ ≈ ${fe(RINV.f0, 1)} Hz): ≈ ${fe(RINV.Vrms, 1)} V RMS on a 100 Ω load with THD ≈ ${fe(RINV.THD * 100, 1)} % (unfiltered square wave 48 %).`,
  ],
  'Tip 1 izleme sistemi: rampa hatası ve K_v': [
    'Type 1 tracking system: ramp error and K_v',
    `An op-amp integrator plant (T_i = 0.1 s) is driven by proportional control with K = 2: K_v = ${fe(TRK.Kv, 0)} 1/s. A constant ${fe(TRK.ess * 1000, 0)} mV error on a ${fe(TRK.slope, 0)} V/s ramp, zero error on a step.`,
  ],
  'Takometre geri beslemeli konum servosu: ζ ayarı': [
    'Position servo with tachometer feedback: setting ζ',
    `A double-integrator plant (τ = ${fe(SRV.tau * 1000, 0)} ms) is driven with position and velocity feedback: ω_n ≈ ${fe(SRV.wn, 1)} rad/s. With R_v = 20 kΩ, ζ = ${fe(SRV.z1, 2)} → ${fe(SRV.mp(SRV.z1), 0)} % overshoot; with 10 kΩ, ζ = ${fe(SRV.z2, 2)} → ${fe(SRV.mp(SRV.z2), 0)} %.`,
  ],
  'Faz kaydırmalı RC osilatör: kritik kazanç 29': [
    'RC phase-shift oscillator: critical gain 29',
    `Three CR sections (10 kΩ, 1 µF) and an inverting LM358: by Routh the loop is unstable for K > 29. With K = 33 a self-sustained oscillation at ≈ ${fe(PSO.r.w / (2 * Math.PI), 1)} Hz (f₀ = ${fe(PSO.f, 2)} Hz); with K = 27 the amplitude decays at σ ≈ ${fe(PSO.roots(27).sigma, 2)} 1/s.`,
  ],
  '74HC138 kod çözücüyle tam toplayıcı': [
    'Full adder with a 74HC138 decoder',
    'The active-low outputs of a 74HC138 are minterms: S = Σm(1, 2, 4, 7) and C_o = Σm(3, 5, 6, 7) are summed as four-input NANDs built from a 74HC08 + 74HC00. All 8 combinations are tested on LEDs with DIP switches.',
  ],
  'Yarışma butonu: ilk basan kilitler (74HC74)': [
    'Quiz buzzer: first press locks out (74HC74)',
    'Two cross-locked D flip-flops (D₁ = Q̅₂, D₂ = Q̅₁): the light of the first contestant comes on and the other press clocks in a 0. The host button clears both through the active-low CLR̅ pins of the 74HC74.',
  ],
  'Howland akım kaynağı: op-amp ile GKAK': [
    'Howland current source: an op-amp VCCS',
    `Howland circuit with four equal 1 kΩ resistors (LM358, ±12 V): a 1 V control voltage pushes 1 mA into 1 kΩ … 4.7 kΩ loads. With R4 = 900 Ω, R_o = +${fe(HOW.Rob / 1000, 0)} kΩ; with 1.1 kΩ, −10 kΩ (negative resistance).`,
  ],
  '50 Ω T zayıflatıcı (6 dB) ve kaskad bağlantı': [
    '50 Ω T attenuator (6 dB) and cascade connection',
    `A 16.5 Ω / 66.5 Ω / 16.5 Ω T network attenuates by ${fe(PAD.dB1, 2)} dB into 50 Ω while the input resistance stays ≈ ${fe(PAD.zin(PAD.Z0), 1)} Ω. Two stages in cascade multiply their ABCD matrices: ${fe(PAD.dB2, 2)} dB.`,
  ],
  'Üç fazlı yarım dalga (3 darbeli) doğrultucu': [
    'Three-phase half-wave (3-pulse) rectifier',
    `An op-amp three-phase source (5 V peak, 50 Hz) feeds a 1 kΩ load through three 1N4148s: the output is the upper envelope of the phases, V_avg ≈ 0.827·(V_m − V_D) ≈ ${fe(TRI.avg, 2)} V, ripple at ${fe(TRI.fr, 0)} Hz.`,
  ],
  'Nokta kuralı: iki sekonderle orta uçlu tam dalga doğrultucu': [
    'Dot convention: centre-tapped full-wave rectifier from two secondaries',
    `The 6 V secondaries of two 2:1 transformers in series-aiding give ${fe(CT.Vend, 0)} V end to end; two 1N4007s give ≈ ${fe(CT.avgFull, 1)} V average on a 100 Ω load with 100 Hz ripple. With one winding reversed (opposing) the ends are in phase: half-wave.`,
  ],
};
export const EN = {};
for (const [name, [en, enDesc]] of Object.entries(EN_TEXT)) {
  EN[name] = en;
  EN[UNI_META[name].desc] = enDesc;
}
