// Proje partisi p6f — üniversite standardında 15 laboratuvar deneyi (üç üniversite sekmesine beşer tane).
// Kalıp presets-uni-a.js / presets-uni-b.js ile aynıdır: tasarım değerleri aşağıdaki sabitlerden kodla hesaplanır,
// META[ad].report bir lab föyüdür (amaç / kuram / tasarım / yöntem / beklenen sonuç / rapor soruları).
// Föylerdeki "Simülasyon" sütunu P6F_SIM'den gelir; tests/presets-p6f.test.js bu değerleri yeniden ölçüp
// hem kuramla hem föyle karşılaştırır.
import { table } from './presets-extra.js';
import { NMOS_MODELS } from './parts/semi.js';

const GA = 'Üniversite: analog elektronik ve devre teorisi';
const GP = 'Üniversite: güç elektroniği ve kontrol';
const GD = 'Üniversite: sayısal ve gömülü sistemler';

/** Ondalık virgüllü sayı */
export const fmt = (v, d = 2) => v.toFixed(d).replace('.', ',').replace(/^-/, '−');
/** İngilizce metin için ondalık noktalı sayı */
const fe = (v, d = 2) => v.toFixed(d).replace(/^-/, '−');
const par = (a, b) => (a * b) / (a + b);
const VT = 0.02585;
const bisect = (f, lo, hi) => {
  for (let k = 0; k < 80; k++) {
    const m = (lo + hi) / 2;
    if (f(m) > 0) hi = m;
    else lo = m;
  }
  return (lo + hi) / 2;
};
/** Karmaşık sayı yardımcıları ([re, im]) */
const cx = {
  add: (a, b) => [a[0] + b[0], a[1] + b[1]],
  sub: (a, b) => [a[0] - b[0], a[1] - b[1]],
  mul: (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]],
  div: (a, b) => {
    const d = b[0] * b[0] + b[1] * b[1];
    return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d];
  },
  abs: (a) => Math.hypot(a[0], a[1]),
};
/** Karmaşık doğrusal sistem A·x = b (Gauss eleme) */
function csolve(A, b) {
  const n = b.length;
  const M = A.map((r, i) => [...r.map((v) => [...v]), [...b[i]]]);
  for (let i = 0; i < n; i++) {
    let p = i;
    for (let r = i + 1; r < n; r++) if (cx.abs(M[r][i]) > cx.abs(M[p][i])) p = r;
    [M[i], M[p]] = [M[p], M[i]];
    for (let r = 0; r < n; r++) {
      if (r === i) continue;
      const f = cx.div(M[r][i], M[i][i]);
      for (let k = i; k <= n; k++) M[r][k] = cx.sub(M[r][k], cx.mul(f, M[i][k]));
    }
  }
  return M.map((r, i) => cx.div(r[n], r[i]));
}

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

// ======================================================================================
// A1. Thevenin eşdeğeri ve maksimum güç aktarımı
/** V_s → R1 → A; A → R2 → toprak; A → R3 → B (çıkış). Yük B–toprak. */
export const THV = { Vs: 12, R1: 1000, R2: 2200, R3: 470, RL: 1200, Rsh: 0.1 };
THV.Vth = (THV.Vs * THV.R2) / (THV.R1 + THV.R2);
THV.Rth = par(THV.R1, THV.R2) + THV.R3;
THV.In = THV.Vth / THV.Rth;
THV.P = (RL) => (THV.Vth ** 2 * RL) / (THV.Rth + RL) ** 2;
THV.Pmax = THV.Vth ** 2 / (4 * THV.Rth);
THV.VL = (RL) => (THV.Vth * RL) / (THV.Rth + RL);

function thevenin() {
  const { c, add, W } = table();
  const ps = add('dcsupply', { voltage: THV.Vs }, { x: -14, z: 0 }, 1);
  const g = add('ground', {}, { x: -14, z: 8 });
  const r1 = add('resistor', { resistance: THV.R1 }, { x: -8, z: -6 });
  const r2 = add('resistor', { resistance: THV.R2 }, { x: -4, z: 1 }, 1);
  const r3 = add('resistor', { resistance: THV.R3 }, { x: 0, z: -6 });
  const swl = add('switch', { closed: true }, { x: 5, z: -2 }, 1);
  const rl = add('resistor', { resistance: THV.RL, ratedPower: 0.5 }, { x: 5, z: 4 }, 1);
  const sws = add('switch', { closed: false }, { x: 10, z: -2 }, 1);
  const am = add('multimeter', { mode: 'a' }, { x: 10, z: 5 });
  const vm = add('multimeter', { mode: 'vdc' }, { x: 14, z: -6 });
  r1.label = 'R1';
  r2.label = 'R2';
  r3.label = 'R3';
  rl.label = 'R_L';
  swl.label = 'Yük';
  sws.label = 'Kısa devre';
  am.label = 'I_N (kısa devre)';
  vm.label = 'V_AB';
  W(ps, '−', g, 0, 'black');
  W(ps, '+', r1, 0, 'red');
  W(r1, 1, r2, 0, 'orange');
  W(r2, 1, g, 0, 'black');
  W(r1, 1, r3, 0, 'orange');
  W(r3, 1, swl, 0, 'yellow');
  W(swl, 1, rl, 0, 'yellow');
  W(rl, 1, g, 0, 'black');
  W(r3, 1, sws, 0, 'yellow');
  W(sws, 1, am, 0, 'yellow');
  W(am, 1, g, 0, 'black');
  W(vm, 0, r3, 1, 'yellow');
  W(vm, 1, g, 0, 'black');
  return c;
}

// ======================================================================================
// A2. Villard–Greinacher gerilim katlayıcı
/** V_D ≈ 0,7 V: 1N4148’in kısa şarj darbelerindeki (birkaç mA) ileri gerilimi */
export const DBL = { Vm: 10, f: 1000, C1: 10e-6, C2: 10e-6, RL: 100000, VD: 0.7 };
DBL.Vo0 = 2 * (DBL.Vm - DBL.VD); // ideal (yüksüz, dalgalanmasız) çıkış
DBL.Io = DBL.Vo0 / DBL.RL;
DBL.dV = DBL.Io / (DBL.f * DBL.C2); // tepe-tepe dalgalanma
DBL.Vo = DBL.Vo0 - DBL.dV / 2; // ortalama çıkış
DBL.clampMin = -DBL.VD;
DBL.clampMax = 2 * DBL.Vm - DBL.VD;

function doubler() {
  const { c, add, W } = table();
  const fg = add('funcgen', { waveform: 'sine', freq: DBL.f, amplitude: DBL.Vm }, { x: -13, z: 0 }, 1);
  const g = add('ground', {}, { x: -13, z: 7 });
  // C1 kutupsuz (MKT): ilk yarım periyotta C2 dolarken C1 kısa süre ters gerilim görür
  const c1 = add('capacitor', { capacitance: DBL.C1 * 1e6, ratedVoltage: 63, kind: 'film' }, { x: -7, z: -5 });
  const d1 = add('diode', { model: '1N4148' }, { x: -3, z: 1 }, 3);
  const d2 = add('diode', { model: '1N4148' }, { x: 2, z: -5 });
  const c2 = add('electrolytic', { capacitance: DBL.C2 * 1e6, ratedVoltage: 35 }, { x: 7, z: 1 }, 1);
  const rl = add('resistor', { resistance: DBL.RL }, { x: 11, z: 1 }, 1);
  const vm = add('multimeter', { mode: 'vdc' }, { x: 15, z: 1 });
  const sc = add('scope', { timeDiv: 0.0005, vDiv1: 5, vDiv2: 5 }, { x: 3, z: 7 });
  fg.label = 'Jeneratör (10 V tepe)';
  c1.label = 'C1 (kenetleme)';
  d1.label = 'D1';
  d2.label = 'D2';
  c2.label = 'C2 (tepe tutucu)';
  rl.label = 'R_L';
  vm.label = 'V_o';
  W(fg, 'GND', g, 0, 'black');
  W(fg, 'Çıkış', c1, 0, 'yellow');
  W(c1, 1, d1, 'Katot', 'orange');
  W(d1, 'Anot', g, 0, 'black');
  W(c1, 1, d2, 'Anot', 'orange');
  W(d2, 'Katot', c2, '+', 'red');
  W(c2, '−', g, 0, 'black');
  W(rl, 0, c2, '+', 'red');
  W(rl, 1, g, 0, 'black');
  W(vm, 0, c2, '+', 'red');
  W(vm, 1, g, 0, 'black');
  W(sc, 'CH1', c1, 1, 'orange');
  W(sc, 'CH2', c2, '+', 'green');
  W(sc, 'GND', g, 0, 'black');
  return c;
}

// ======================================================================================
// A3. Ağırlıklı toplayıcı: 3 bitlik op-amp DAC
/** b₂ → 10k, b₁ → 20k, b₀ → 40,2k (E96); R_f = 10k; ikinci kat −1 kazançlı evirici */
export const SUM = { Vref: 5, R: [40200, 20000, 10000], Rf: 10000, Ri: 10000 };
/** n kodunda birinci kat çıkışı (negatif) ve ikinci kat çıkışı */
SUM.v1 = (n) => -SUM.Vref * SUM.Rf * SUM.R.reduce((s, r, i) => s + ((n >> i) & 1) / r, 0);
SUM.vo = (n) => -SUM.v1(n);
SUM.lsb = SUM.vo(1);
SUM.fs = SUM.vo(7);

function summer() {
  const { c, add, W } = table();
  const P = dual(add, W, -15, 1);
  const vr = add('dcsupply', { voltage: SUM.Vref }, { x: -10, z: -7 }, 1);
  const dip = add('dipswitch', { s1: true, s2: false, s3: true }, { x: -7, z: 0 });
  const rs = SUM.R.map((r, i) => add('resistor', { resistance: r, kind: 'metal', tolerance: 1 }, { x: -2, z: -6 + 4 * (2 - i) }));
  const u = add('tl072', {}, { x: 4, z: 0 });
  const rf = add('resistor', { resistance: SUM.Rf, kind: 'metal', tolerance: 1 }, { x: 4, z: -7 });
  const ri = add('resistor', { resistance: SUM.Ri, kind: 'metal', tolerance: 1 }, { x: 9, z: 4 });
  const rf2 = add('resistor', { resistance: SUM.Ri, kind: 'metal', tolerance: 1 }, { x: 9, z: 8 });
  const v1 = add('multimeter', { mode: 'vdc' }, { x: 10, z: -5 });
  const vo = add('multimeter', { mode: 'vdc' }, { x: 15, z: 1 });
  vr.label = 'V_ref';
  dip.label = 'b₂ b₁ b₀';
  rs[0].label = 'R₀ (b₀)';
  rs[1].label = 'R₁ (b₁)';
  rs[2].label = 'R₂ (b₂)';
  rf.label = 'R_f';
  ri.label = 'R_i';
  rf2.label = 'R_f2';
  v1.label = 'V₁ (toplayıcı)';
  vo.label = 'V_o';
  u.label = 'U1 (TL072)';
  W(u, 'VCC', P.sp, '+', 'red');
  W(u, 'GND', P.sn, '−', 'blue');
  W(vr, '−', P.g, 0, 'black');
  // anahtar 1 → b₂ (MSB), 2 → b₁, 3 → b₀ (dip okumasıyla aynı sıra)
  ['1', '2', '3'].forEach((t) => W(vr, '+', dip, t, 'red'));
  W(dip, '1′', rs[2], 0, 'orange');
  W(dip, '2′', rs[1], 0, 'orange');
  W(dip, '3′', rs[0], 0, 'orange');
  for (const r of rs) W(r, 1, u, 'IN1−', 'yellow');
  W(u, 'IN1+', P.g, 0, 'black');
  W(rf, 0, u, 'IN1−', 'yellow');
  W(rf, 1, u, 'OUT1', 'green');
  W(u, 'OUT1', ri, 0, 'green');
  W(ri, 1, u, 'IN2−', 'blue');
  W(rf2, 0, u, 'IN2−', 'blue');
  W(rf2, 1, u, 'OUT2', 'purple');
  W(u, 'IN2+', P.g, 0, 'black');
  W(v1, 0, u, 'OUT1', 'green');
  W(v1, 1, P.g, 0, 'black');
  W(vo, 0, u, 'OUT2', 'purple');
  W(vo, 1, P.g, 0, 'black');
  return c;
}

// ======================================================================================
// A4. Twin-T çentik süzgeci
/** R = 10k, C = 15 nF; R/2 = iki 10k paralel, 2C = iki 15 nF paralel. Çıkış osiloskopla (1 MΩ) yüklü. */
export const TT = { R: 10000, C: 15e-9, Rload: 1e6, amp: 1 };
TT.f0 = 1 / (2 * Math.PI * TT.R * TT.C);
/** Yüklü twin-T’nin |V_çıkış/V_giriş| değeri (düğüm denklemleri, karmaşık) */
TT.H = (f) => {
  const w = 2 * Math.PI * f;
  const gR = [1 / TT.R, 0];
  const gR2 = [2 / TT.R, 0];
  const yC = [0, w * TT.C];
  const y2C = [0, 2 * w * TT.C];
  const gL = [1 / TT.Rload, 0];
  const z = [0, 0];
  const S = (...a) => a.reduce(cx.add, [0, 0]);
  const neg = (a) => [-a[0], -a[1]];
  // bilinmeyenler: M1 (R–R ortası), M2 (C–C ortası), O (çıkış); giriş = 1
  const A = [
    [S(gR, gR, y2C), z, neg(gR)],
    [z, S(yC, yC, gR2), neg(yC)],
    [neg(gR), neg(yC), S(gR, yC, gL)],
  ];
  const b = [gR, yC, z];
  return cx.abs(csolve(A, b)[2]);
};

function twinT() {
  const { c, add, W } = table();
  const fg = add('funcgen', { waveform: 'sine', freq: Math.round(TT.f0), amplitude: TT.amp }, { x: -14, z: 0 }, 1);
  const g = add('ground', {}, { x: -14, z: 8 });
  const ra = add('resistor', { resistance: TT.R, kind: 'metal', tolerance: 1 }, { x: -6, z: -8 });
  const rb = add('resistor', { resistance: TT.R, kind: 'metal', tolerance: 1 }, { x: 2, z: -8 });
  const c2a = add('capacitor', { capacitance: TT.C * 1e6, kind: 'film', tolerance: 1 }, { x: -4, z: -4 }, 1);
  const c2b = add('capacitor', { capacitance: TT.C * 1e6, kind: 'film', tolerance: 1 }, { x: 0, z: -4 }, 1);
  const ca = add('capacitor', { capacitance: TT.C * 1e6, kind: 'film', tolerance: 1 }, { x: -6, z: 2 });
  const cb = add('capacitor', { capacitance: TT.C * 1e6, kind: 'film', tolerance: 1 }, { x: 2, z: 2 });
  const rc = add('resistor', { resistance: TT.R, kind: 'metal', tolerance: 1 }, { x: -4, z: 7 }, 1);
  const rd = add('resistor', { resistance: TT.R, kind: 'metal', tolerance: 1 }, { x: 0, z: 7 }, 1);
  const sc = add('scope', { timeDiv: 0.0005, vDiv1: 0.5, vDiv2: 0.5 }, { x: 11, z: 0 });
  fg.label = 'Jeneratör';
  ra.label = 'R (giriş)';
  rb.label = 'R (çıkış)';
  c2a.label = '2C (a)';
  c2b.label = '2C (b)';
  ca.label = 'C (giriş)';
  cb.label = 'C (çıkış)';
  rc.label = 'R/2 (a)';
  rd.label = 'R/2 (b)';
  W(fg, 'GND', g, 0, 'black');
  // alçak geçiren T: R – (2C) – R
  W(fg, 'Çıkış', ra, 0, 'yellow');
  W(ra, 1, rb, 0, 'orange');
  W(ra, 1, c2a, 0, 'orange');
  W(ra, 1, c2b, 0, 'orange');
  W(c2a, 1, g, 0, 'black');
  W(c2b, 1, g, 0, 'black');
  // yüksek geçiren T: C – (R/2) – C
  W(fg, 'Çıkış', ca, 0, 'yellow');
  W(ca, 1, cb, 0, 'blue');
  W(ca, 1, rc, 0, 'blue');
  W(ca, 1, rd, 0, 'blue');
  W(rc, 1, g, 0, 'black');
  W(rd, 1, g, 0, 'black');
  W(rb, 1, cb, 1, 'green');
  W(sc, 'CH1', fg, 'Çıkış', 'yellow');
  W(sc, 'CH2', rb, 1, 'green');
  W(sc, 'GND', g, 0, 'black');
  return c;
}

// ======================================================================================
// A5. Ortak kaynaklı MOSFET yükselteç (2N7000)
/** V_DD = 12 V, R1 = 1 MΩ, R2 = 330 kΩ, R_D = 2,2 kΩ, R_S = 470 Ω (baypaslı), R_L = 10 kΩ; 1 kHz, 10 mV tepe */
export const CS = { Vdd: 12, R1: 1e6, R2: 330e3, RD: 2200, RS: 470, RL: 10000, vin: 0.01, f: 1000, lam: 0.01 };
{
  const m = NMOS_MODELS['2N7000'];
  CS.k = m.k;
  CS.vth = m.vth;
  CS.VG = (CS.Vdd * CS.R2) / (CS.R1 + CS.R2);
  // I_D = (k/2)·(V_G − I_D·R_S − V_th)²·(1 + λ·V_DS), V_DS = V_DD − I_D·(R_D + R_S)
  CS.Id = bisect((id) => id - (CS.k / 2) * Math.max(0, CS.VG - id * CS.RS - CS.vth) ** 2 * (1 + CS.lam * (CS.Vdd - id * (CS.RD + CS.RS))), 0, 0.02);
  CS.vov = CS.VG - CS.Id * CS.RS - CS.vth;
  CS.Vgs = CS.vov + CS.vth;
  CS.Vds = CS.Vdd - CS.Id * (CS.RD + CS.RS);
  CS.gm = CS.k * CS.vov * (1 + CS.lam * CS.Vds);
  CS.ro = 1 / ((CS.k / 2) * CS.vov ** 2 * CS.lam);
  CS.Rload = 1 / (1 / CS.RD + 1 / CS.RL + 1 / CS.ro);
  CS.Av = CS.gm * CS.Rload; // baypaslı |A_v|
  CS.Av0 = (CS.gm * CS.Rload) / (1 + CS.gm * CS.RS); // baypassız |A_v| (r_o ihmal)
  CS.Rin = par(CS.R1, CS.R2);
}

function csAmp() {
  const { c, add, W } = table();
  const ps = add('dcsupply', { voltage: CS.Vdd }, { x: -15, z: 3 }, 1);
  const gnd = add('ground', {}, { x: -11, z: 9 });
  const fg = add('funcgen', { waveform: 'sine', freq: CS.f, amplitude: CS.vin }, { x: -15, z: -6 }, 1);
  const cin = add('electrolytic', { capacitance: 1, ratedVoltage: 25 }, { x: -10, z: -3 });
  const r1 = add('resistor', { resistance: CS.R1 }, { x: -6, z: -6 }, 1);
  const r2 = add('resistor', { resistance: CS.R2 }, { x: -6, z: 4 }, 1);
  const q = add('nmos', { model: '2N7000', vth: CS.vth, k: CS.k }, { x: -1, z: -1 });
  const am = add('multimeter', { mode: 'a' }, { x: 3, z: -10 });
  const rd = add('resistor', { resistance: CS.RD }, { x: 3, z: -5 }, 1);
  const vm = add('multimeter', { mode: 'vdc' }, { x: 3, z: 2 });
  const rs = add('resistor', { resistance: CS.RS }, { x: -1, z: 6 }, 1);
  const sw = add('switch', { closed: true }, { x: 3, z: 7 }, 1);
  const cs = add('electrolytic', { capacitance: 220, ratedVoltage: 16 }, { x: 6, z: 7 }, 1);
  const cout = add('electrolytic', { capacitance: 10, ratedVoltage: 25 }, { x: 8, z: -4 });
  const rl = add('resistor', { resistance: CS.RL }, { x: 10, z: 2 }, 1);
  const sc = add('scope', { timeDiv: 0.0005, vDiv1: 0.01, vDiv2: 0.5 }, { x: 14, z: -6 });
  r1.label = 'R1';
  r2.label = 'R2';
  rd.label = 'R_D';
  rs.label = 'R_S';
  rl.label = 'R_L';
  q.label = 'Q1 (2N7000)';
  cin.label = 'C_giriş';
  cout.label = 'C_çıkış';
  cs.label = 'C_S (baypas)';
  sw.label = 'Baypas';
  am.label = 'I_D';
  vm.label = 'V_DS';
  W(ps, '−', gnd, 0, 'black');
  W(ps, '+', am, 0, 'red');
  W(am, 1, rd, 0, 'red');
  W(rd, 1, q, 'Drain', 'orange');
  W(ps, '+', r1, 0, 'red');
  W(r1, 1, q, 'Gate', 'blue');
  W(r2, 0, q, 'Gate', 'blue');
  W(r2, 1, gnd, 0, 'black');
  W(q, 'Source', rs, 0, 'green');
  W(rs, 1, gnd, 0, 'black');
  W(q, 'Source', sw, 0, 'green');
  W(sw, 1, cs, '+', 'green');
  W(cs, '−', gnd, 0, 'black');
  W(fg, 'Çıkış', cin, '−', 'yellow');
  W(cin, '+', q, 'Gate', 'blue');
  W(fg, 'GND', gnd, 0, 'black');
  W(q, 'Drain', cout, '+', 'orange');
  W(cout, '−', rl, 0, 'orange');
  W(rl, 1, gnd, 0, 'black');
  W(vm, 0, q, 'Drain', 'orange');
  W(vm, 1, q, 'Source', 'green');
  W(sc, 'CH1', fg, 'Çıkış', 'yellow');
  W(sc, 'CH2', rl, 0, 'cyan');
  W(sc, 'GND', gnd, 0, 'black');
  return c;
}

// ======================================================================================
// P1. Ters çeviren buck-boost dönüştürücü
/** Simülatördeki Schottky (1N5819) modelinin ileri gerilimi: 0,1 A’de 0,35 V, n = 1,4 */
const vfSch = (i) => 0.35 + 1.4 * VT * Math.log(Math.max(i, 1e-6) / 0.1);
export const BB = { Vg: 12, f: 5000, L: 4.7e-3, rL: 0.3, C: 100e-6, R: 100, rds: 0.0125, D: 0.4, D2: 0.6 };
/** İdeal |V_o| = V_g·D/(1 − D) */
BB.ideal = (D) => (BB.Vg * D) / (1 - D);
/** Kayıplı: D·(V_g − I_L·r_ds) − (1 − D)·(V_o + V_F) − I_L·r_L = 0, I_L = V_o/(R(1 − D)) */
BB.vo = (D) =>
  bisect((v) => {
    const iL = v / (BB.R * (1 - D));
    return (1 - D) * (v + vfSch(iL)) + iL * BB.rL - D * (BB.Vg - iL * BB.rds);
  }, 0, 100);
BB.iL = (D) => BB.vo(D) / (BB.R * (1 - D));
BB.dI = (D) => (BB.Vg * D) / (BB.L * BB.f);
BB.dV = (D) => ((BB.vo(D) / BB.R) * D) / (BB.f * BB.C);
BB.Rcrit = (D) => (2 * BB.L * BB.f) / (1 - D) ** 2;

function buckBoost() {
  const { c, add, W } = table();
  const ps = add('dcsupply', { voltage: BB.Vg }, { x: -13, z: 0 }, 1);
  const g = add('ground', {}, { x: -13, z: 7 });
  const fg = add('funcgen', { waveform: 'square', freq: BB.f, amplitude: 5, offset: 5, duty: BB.D * 100 }, { x: -8, z: -8 });
  const q = add('nmos', { model: 'IRLZ44N' }, { x: -7, z: -2 });
  const ind = add('inductor', { inductance: BB.L * 1000, resistance: BB.rL }, { x: -2, z: 4 }, 1);
  const d = add('schottky', {}, { x: 3, z: -2 }, 2);
  const cap = add('electrolytic', { capacitance: BB.C * 1e6, ratedVoltage: 35 }, { x: 7, z: 2 }, 3);
  const r = add('resistor', { resistance: BB.R, ratedPower: 10, kind: 'wire' }, { x: 11, z: 2 }, 1);
  const vm = add('multimeter', { mode: 'vdc' }, { x: 15, z: 2 });
  const sc = add('scope', { timeDiv: 0.0005, vDiv1: 10, vDiv2: 5 }, { x: 5, z: 8 });
  fg.label = 'PWM sürücü (yüzen)';
  q.label = 'Q1';
  ind.label = 'L';
  d.label = 'D1';
  cap.label = 'C_o';
  r.label = 'R_yük';
  vm.label = 'V_o';
  W(ps, '−', g, 0, 'black');
  W(ps, '+', q, 'Drain', 'red');
  W(fg, 'GND', q, 'Source', 'blue');
  W(fg, 'Çıkış', q, 'Gate', 'yellow');
  W(q, 'Source', ind, 0, 'orange');
  W(ind, 1, g, 0, 'black');
  // diyot: anot negatif çıkışta, katot anahtarlama düğümünde
  W(d, 'Katot', q, 'Source', 'orange');
  W(d, 'Anot', cap, '−', 'blue');
  W(cap, '+', g, 0, 'black');
  W(r, 0, g, 0, 'black');
  W(r, 1, cap, '−', 'blue');
  W(vm, 0, cap, '−', 'blue');
  W(vm, 1, g, 0, 'black');
  W(sc, 'CH1', q, 'Source', 'yellow');
  W(sc, 'CH2', cap, '−', 'green');
  W(sc, 'GND', g, 0, 'black');
  return c;
}

// ======================================================================================
// P2. LM317 ayarlı regülatör: kayıp, verim ve ısıl tasarım
export const REG = { Vin: 12, R1: 240, R2: 750, R2b: 1500, RL: 22, Vref: 1.25, Iadj: 50e-6, Ta: 40, Tjmax: 125, thJC: 5, thJA: 50, thCS: 0.5 };
REG.vo = (R2) => REG.Vref * (1 + R2 / REG.R1) + REG.Iadj * R2;
REG.Vo = REG.vo(REG.R2);
REG.IL = REG.Vo / REG.RL;
REG.Idiv = REG.Vref / REG.R1;
REG.Iin = REG.IL + REG.Idiv + REG.Iadj;
REG.Pd = (REG.Vin - REG.Vo) * REG.Iin;
REG.eta = (REG.Vo * REG.IL) / (REG.Vin * REG.Iin);
REG.Tj0 = REG.Ta + REG.Pd * REG.thJA; // soğutucusuz
REG.thSA = (REG.Tjmax - REG.Ta) / REG.Pd - REG.thJC - REG.thCS; // gereken en büyük soğutucu ısıl direnci
REG.Vo2 = REG.vo(REG.R2b);
REG.VinMin = REG.Vo + 1.6; // simülatör modelindeki düşüş gerilimi

function lm317Reg() {
  const { c, add, W } = table();
  const ps = add('dcsupply', { voltage: REG.Vin }, { x: -14, z: 0 }, 1);
  const g = add('ground', {}, { x: -14, z: 8 });
  const am = add('multimeter', { mode: 'a' }, { x: -9, z: -6 });
  const u = add('lm317', {}, { x: -3, z: -6 });
  const cin = add('capacitor', { capacitance: 0.1 }, { x: -8, z: 2 }, 1);
  const r1 = add('resistor', { resistance: REG.R1, kind: 'metal', tolerance: 1 }, { x: 2, z: -2 }, 1);
  const r2 = add('resistor', { resistance: REG.R2, kind: 'metal', tolerance: 1 }, { x: 2, z: 5 }, 1);
  const co = add('electrolytic', { capacitance: 10, ratedVoltage: 25 }, { x: 6, z: 1 }, 1);
  const rl = add('resistor', { resistance: REG.RL, ratedPower: 5, kind: 'wire' }, { x: 10, z: 1 }, 1);
  const vm = add('multimeter', { mode: 'vdc' }, { x: 14, z: 1 });
  const vin = add('multimeter', { mode: 'vdc' }, { x: -3, z: 6 });
  am.label = 'I_giriş';
  u.label = 'U1 (LM317)';
  cin.label = 'C_giriş';
  r1.label = 'R1 (240 Ω)';
  r2.label = 'R2';
  co.label = 'C_o';
  rl.label = 'R_L';
  vm.label = 'V_o';
  vin.label = 'V_giriş';
  W(ps, '−', g, 0, 'black');
  W(ps, '+', am, '10A', 'red');
  W(am, 1, u, 'IN', 'red');
  W(cin, 0, u, 'IN', 'red');
  W(cin, 1, g, 0, 'black');
  W(u, 'OUT', r1, 0, 'orange');
  W(r1, 1, u, 'ADJ', 'yellow');
  W(r1, 1, r2, 0, 'yellow');
  W(r2, 1, g, 0, 'black');
  W(u, 'OUT', co, '+', 'orange');
  W(co, '−', g, 0, 'black');
  W(rl, 0, co, '+', 'orange');
  W(rl, 1, g, 0, 'black');
  W(vm, 0, co, '+', 'orange');
  W(vm, 1, g, 0, 'black');
  W(vin, 0, u, 'IN', 'red');
  W(vin, 1, g, 0, 'black');
  return c;
}

// ======================================================================================
// P3. Güç faktörü düzeltme
/** 12 V_rms 50 Hz; yük R = 47 Ω + L = 150 mH (r_L = 2 Ω); düzeltme C = 33 µF (film); akım 1 Ω şöntle ölçülür. */
export const PF = { V: 12, f: 50, R: 47, L: 0.15, rL: 2, C: 33e-6, Rsh: 1, Rsrc: 0.2 };
{
  const w = 2 * Math.PI * PF.f;
  const Zl = [PF.R + PF.rL, w * PF.L];
  const Y = cx.div([1, 0], Zl);
  PF.w = w;
  PF.XL = w * PF.L;
  PF.Copt = PF.XL / (((PF.R + PF.rL) ** 2 + PF.XL ** 2) * w);
  /** Yük uçlarındaki gerilim: kaynak iç direnci (0,2 Ω) + şönt (1 Ω) ile bölünür. withC: düzeltme kondansatörü bağlı */
  PF.vload = (withC) => {
    const Yt = withC ? cx.add(Y, [0, w * PF.C]) : Y;
    const Zt = cx.div([1, 0], Yt);
    return PF.V * cx.abs(cx.div(Zt, cx.add(Zt, [PF.Rsrc + PF.Rsh, 0])));
  };
  /** yük uçlarında V_rms için kaynak akımı, güç faktörü, güçler */
  PF.calc = (withC, V = PF.vload(withC)) => {
    const Yt = withC ? cx.add(Y, [0, w * PF.C]) : Y;
    const I = V * cx.abs(Yt);
    const pf = Yt[0] / cx.abs(Yt);
    const P = V * V * Y[0];
    return { V, I, pf, P, S: V * I, Q: -V * V * Yt[1], IL: V * cx.abs(Y), phi: (Math.atan2(-Yt[1], Yt[0]) * 180) / Math.PI };
  };
  PF.a = PF.calc(false);
  PF.b = PF.calc(true);
}

function pfCorrection() {
  const { c, add, W } = table();
  const s = add('acsource', { vrms: PF.V, freq: PF.f }, { x: -14, z: 0 }, 1);
  const sh = add('resistor', { resistance: PF.Rsh, ratedPower: 1, kind: 'metal', tolerance: 1 }, { x: -9, z: -6 });
  const ish = add('multimeter', { mode: 'vac' }, { x: -9, z: -1 });
  const vac = add('multimeter', { mode: 'vac' }, { x: -4, z: 6 });
  const sw = add('switch', { closed: false }, { x: -1, z: -6 });
  const cap = add('capacitor', { capacitance: PF.C * 1e6, ratedVoltage: 63, kind: 'film' }, { x: 3, z: 1 }, 1);
  const r = add('resistor', { resistance: PF.R, ratedPower: 5, kind: 'wire' }, { x: 8, z: -6 });
  const ind = add('inductor', { inductance: PF.L * 1000, resistance: PF.rL }, { x: 12, z: 1 }, 1);
  const vr = add('multimeter', { mode: 'vac' }, { x: 13, z: -6 });
  const sc = add('scope', { timeDiv: 0.005, vDiv1: 10, vDiv2: 0.2 }, { x: 6, z: 7 });
  s.label = 'Şebeke (12 V)';
  sh.label = 'R_şönt (1 Ω)';
  ish.label = 'I (şönt, V≙A)';
  vac.label = 'V_yük';
  sw.label = 'Düzeltme';
  cap.label = 'C_düz';
  r.label = 'R (yük)';
  ind.label = 'L (motor sargısı)';
  vr.label = 'V_R';
  W(s, 'L', sh, 0, 'brown');
  W(sh, 1, sw, 0, 'brown');
  W(sh, 1, r, 0, 'brown');
  W(sw, 1, cap, 0, 'brown');
  W(cap, 1, s, 'N', 'blue');
  W(r, 1, ind, 0, 'orange');
  W(ind, 1, s, 'N', 'blue');
  W(ish, 0, sh, 0, 'brown');
  W(ish, 1, sh, 1, 'brown');
  W(vac, 0, sh, 1, 'brown');
  W(vac, 1, s, 'N', 'blue');
  W(vr, 0, r, 0, 'orange');
  W(vr, 1, r, 1, 'orange');
  W(sc, 'CH1', sh, 1, 'yellow');
  W(sc, 'CH2', s, 'L', 'green');
  W(sc, 'GND', sh, 1, 'black');
  return c;
}

// ======================================================================================
// P4. Histerezisli aç-kapa denetimi (Arduino + RC tesis)
/** D8 → R = 10k → [C = 100 µF ∥ R_y = 10k] → A0. Eşikler 350 / 410 (ADC), örnekleme 10 ms. */
/** V_OH: Uno pininin 25 Ω çıkış direnci LED kolunun ≈ 3,4 mA’iyle ≈ 0,09 V düşer */
export const ONF = { R: 10000, Ry: 10000, C: 100e-6, lo: 350, hi: 410, Ts: 0.01, Vcc: 5, Voh: 4.91 };
ONF.tau = par(ONF.R, ONF.Ry) * ONF.C;
ONF.yinf = (ONF.Voh * ONF.Ry) / (ONF.R + ONF.Ry);
ONF.vlo = (ONF.lo * ONF.Vcc) / 1023;
ONF.vhi = (ONF.hi * ONF.Vcc) / 1023;
ONF.ton = ONF.tau * Math.log((ONF.yinf - ONF.vlo) / (ONF.yinf - ONF.vhi));
ONF.toff = ONF.tau * Math.log(ONF.vhi / ONF.vlo);
ONF.T = ONF.ton + ONF.toff;
ONF.duty = ONF.ton / ONF.T;
/** Ayrık model (kodun aynısı, 10 ms örnekleme): kalıcı salınımın periyodu, y’nin en küçük/en büyük değeri (ADC) */
export function onoffModel() {
  const a = Math.exp(-ONF.Ts / ONF.tau);
  let v = 0;
  let u = 0;
  let t = 0;
  const ups = [];
  let lo = Infinity;
  let hi = -Infinity;
  for (let k = 0; k < 4000; k++) {
    const y = Math.round((v / ONF.Vcc) * 1023);
    if (y < ONF.lo && !u) {
      u = 1;
      ups.push(t);
    } else if (y > ONF.hi) u = 0;
    if (t > 10) {
      lo = Math.min(lo, y);
      hi = Math.max(hi, y);
    }
    v = v * a + (u ? ONF.yinf : 0) * (1 - a);
    t += ONF.Ts;
  }
  const late = ups.filter((x) => x > 10);
  return { T: (late.at(-1) - late[0]) / (late.length - 1), lo, hi };
}
const ONF_M = onoffModel();

export const ONF_CODE = `// Histerezisli aç-kapa (bang-bang) denetim — tesis: D8 → 10k → [100 µF ∥ 10k] → A0
// y < ALT olunca ısıtıcı (D8) açılır, y > UST olunca kapanır; arada son durumunu korur.
const int ALT = ${ONF.lo};
const int UST = ${ONF.hi};
int u = 0;

void setup() {
  pinMode(8, OUTPUT);
  Serial.begin(115200);
}

void loop() {
  int y = analogRead(A0);
  if (y < ALT) u = 1;
  else if (y > UST) u = 0;
  digitalWrite(8, u);
  Serial.print("y:");
  Serial.print(y);
  Serial.print(" u:");
  Serial.println(u);
  delay(${ONF.Ts * 1000});
}
`;

function onOff() {
  const { c, add, W } = table('uno', ONF_CODE, { x: -9, z: 0 });
  const b = c.components[0];
  b.label = 'Denetleyici (Uno)';
  const r = add('resistor', { resistance: ONF.R }, { x: 3, z: -6 });
  const cap = add('electrolytic', { capacitance: ONF.C * 1e6, ratedVoltage: 16 }, { x: 7, z: 0 }, 1);
  const ry = add('resistor', { resistance: ONF.Ry }, { x: 11, z: 0 }, 1);
  const led = add('led', { color: 'red' }, { x: 3, z: 6 }, 1);
  const rled = add('resistor', { resistance: 1000 }, { x: 0, z: 9 });
  const sc = add('scope', { timeDiv: 0.2, vDiv1: 0.5, vDiv2: 2 }, { x: 13, z: 7 });
  r.label = 'R';
  cap.label = 'C (ısıl kütle)';
  ry.label = 'R_y (ısı kaybı)';
  led.label = 'Isıtıcı';
  rled.label = 'R_LED';
  W(b, '8', r, 0, 'orange');
  W(r, 1, cap, '+', 'yellow');
  W(cap, '−', b, 'GND', 'black');
  W(ry, 0, cap, '+', 'yellow');
  W(ry, 1, b, 'GND', 'black');
  W(cap, '+', b, 'A0', 'green');
  W(b, '8', led, 'Anot', 'orange');
  W(led, 'Katot', rled, 0, 'black');
  W(rled, 1, b, 'GND', 'black');
  W(sc, 'CH1', cap, '+', 'green');
  W(sc, 'CH2', b, '8', 'orange');
  W(sc, 'GND', b, 'GND', 'black');
  return c;
}

// ======================================================================================
// P5. Birinci derece tesisin basamak cevabından tanılanması
/** D9 (PWM, 1 s’de 0 → 200) → R = 22k → [C = 22 µF ∥ R_y = 47k] → A0 */
export const ID = { R: 22000, Ry: 47000, C: 22e-6, u: 200, t0: 1, Ts: 0.01 };
ID.tau = par(ID.R, ID.Ry) * ID.C;
ID.kv = ID.Ry / (ID.R + ID.Ry); // V/V
ID.K = ID.kv * (1023 / 255); // ADC birimi / PWM birimi
ID.yinf = ID.K * ID.u;
ID.Vinf = (5 * ID.u * ID.kv) / 255;
ID.t63 = ID.tau;
ID.tr = ID.tau * Math.log(9); // %10 → %90 yükselme süresi
ID.ts = ID.tau * Math.log(50); // %2 yerleşme

export const ID_CODE = `// Birinci derece tesis tanılama: 1. saniyede u = 0 → ${ID.u} basamağı, y her 10 ms'de yazdırılır.
// Seri Çizici y(t)'yi çizer; K = Δy/Δu ve τ (son değerin %63,2'sine varış süresi) okunur.
const int U = ${ID.u};
unsigned long t0;

void setup() {
  Serial.begin(115200);
  analogWrite(9, 0);
  t0 = millis();
}

void loop() {
  unsigned long t = millis() - t0;
  int u = 0;
  if (t >= ${ID.t0 * 1000}) u = U;
  analogWrite(9, u);
  int y = analogRead(A0);
  Serial.print("t:");
  Serial.print(t);
  Serial.print(" u:");
  Serial.print(u);
  Serial.print(" y:");
  Serial.println(y);
  delay(${ID.Ts * 1000});
}
`;

function identify() {
  const { c, add, W } = table('uno', ID_CODE, { x: -9, z: 0 });
  const b = c.components[0];
  b.label = 'Uno';
  const r = add('resistor', { resistance: ID.R }, { x: 3, z: -6 });
  const cap = add('electrolytic', { capacitance: ID.C * 1e6, ratedVoltage: 16 }, { x: 7, z: 0 }, 1);
  const ry = add('resistor', { resistance: ID.Ry }, { x: 11, z: 0 }, 1);
  const vm = add('multimeter', { mode: 'vdc' }, { x: 15, z: -6 });
  const sc = add('scope', { timeDiv: 0.2, vDiv1: 1, vDiv2: 1 }, { x: 8, z: 7 });
  r.label = 'R';
  cap.label = 'C';
  ry.label = 'R_y';
  vm.label = 'y (V)';
  W(b, '9', r, 0, 'orange');
  W(r, 1, cap, '+', 'yellow');
  W(cap, '−', b, 'GND', 'black');
  W(ry, 0, cap, '+', 'yellow');
  W(ry, 1, b, 'GND', 'black');
  W(cap, '+', b, 'A0', 'green');
  W(vm, 0, cap, '+', 'green');
  W(vm, 1, b, 'GND', 'black');
  W(sc, 'CH1', cap, '+', 'green');
  W(sc, 'GND', b, 'GND', 'black');
  return c;
}

// ======================================================================================
// D1. 1 bitlik tam toplayıcı (74HC86 + 74HC08 + 74HC32)
export const FA = { Vcc: 5, Rled: 330, Rpd: 10000, VF: 2.0 };
FA.sum = (a, b, ci) => a ^ b ^ ci;
FA.cout = (a, b, ci) => (a & b) | (ci & (a ^ b));
FA.Iled = (FA.Vcc - FA.VF) / FA.Rled;

/** Mantık girişleri: dip anahtar VCC’ye bağlar, 10k aşağı çekme dirençleri anahtar açıkken 0 verir. */
function inputs(add, W, ps, g, x, z, labels) {
  const dip = add('dipswitch', {}, { x, z });
  const pins = labels.map((l, i) => {
    W(ps, '+', dip, String(i + 1), 'red');
    const r = add('resistor', { resistance: FA.Rpd }, { x: x + 4 + 3 * i, z: z + 6 }, 1);
    r.label = `R_${l}`;
    W(dip, `${i + 1}′`, r, 0, 'yellow');
    W(r, 1, g, 0, 'black');
    return [dip, `${i + 1}′`];
  });
  return { dip, pins };
}
function ledOut(add, W, g, src, x, z, label, color) {
  const r = add('resistor', { resistance: FA.Rled }, { x, z });
  const led = add('led', { color }, { x: x + 4, z: z + 2 }, 1);
  r.label = `R (${label})`;
  led.label = label;
  W(...src, r, 0, 'orange');
  W(r, 1, led, 'Anot', 'orange');
  W(led, 'Katot', g, 0, 'black');
  return led;
}

function fullAdder() {
  const { c, add, W } = table();
  const ps = add('dcsupply', { voltage: FA.Vcc }, { x: -14, z: 0 }, 1);
  const g = add('ground', {}, { x: -14, z: 8 });
  W(ps, '−', g, 0, 'black');
  const { dip, pins } = inputs(add, W, ps, g, -10, -6, ['A', 'B', 'Cᵢ']);
  dip.label = 'A B Cᵢ';
  const [A, B, CI] = pins;
  const ux = add('hc86', {}, { x: 2, z: -6 });
  const ua = add('hc08', {}, { x: 2, z: 1 });
  const uo = add('hc32', {}, { x: 2, z: 8 });
  ux.label = 'U1 (XOR)';
  ua.label = 'U2 (VE)';
  uo.label = 'U3 (VEYA)';
  for (const u of [ux, ua, uo]) {
    W(u, 'VCC', ps, '+', 'red');
    W(u, 'GND', g, 0, 'black');
  }
  // P = A ⊕ B; S = P ⊕ Cᵢ
  W(...A, ux, '1A', 'yellow');
  W(...B, ux, '1B', 'green');
  W(ux, '1Y', ux, '2A', 'purple');
  W(...CI, ux, '2B', 'blue');
  // G = A·B; P·Cᵢ; C_o = G + P·Cᵢ
  W(...A, ua, '1A', 'yellow');
  W(...B, ua, '1B', 'green');
  W(ux, '1Y', ua, '2A', 'purple');
  W(...CI, ua, '2B', 'blue');
  W(ua, '1Y', uo, '1A', 'orange');
  W(ua, '2Y', uo, '1B', 'orange');
  for (const p of ['3A', '3B', '4A', '4B']) {
    W(ux, p, g, 0, 'black');
    W(ua, p, g, 0, 'black');
  }
  for (const p of ['2A', '2B', '3A', '3B', '4A', '4B']) W(uo, p, g, 0, 'black');
  ledOut(add, W, g, [ux, '2Y'], 8, -6, 'S (toplam)', 'green');
  ledOut(add, W, g, [uo, '1Y'], 8, 3, 'C_o (elde)', 'red');
  return c;
}

// ======================================================================================
// D2. 4 bitlik Johnson sayıcı (74HC164 + 74HC04)
/** 555 saat: R_A = 10 kΩ, R_B = 68 kΩ, C = 4,7 µF */
export const JC = { RA: 10000, RB: 68000, C: 4.7e-6, n: 4 };
JC.f = 1.44 / ((JC.RA + 2 * JC.RB) * JC.C);
JC.states = 2 * JC.n;
JC.fout = JC.f / JC.states;
/** Johnson dizisi (bit 0 = QA) */
JC.seq = (() => {
  const s = [0];
  for (let k = 1; k < JC.states; k++) {
    const p = s[k - 1];
    const qd = (p >> (JC.n - 1)) & 1;
    s.push(((p << 1) & (2 ** JC.n - 1)) | (qd ? 0 : 1));
  }
  return s;
})();
const bits4 = (v) => [0, 1, 2, 3].map((i) => (v >> i) & 1).join('');

function johnson() {
  const { c, add, W } = table();
  const ps = add('dcsupply', { voltage: 5 }, { x: -14, z: 0 }, 1);
  const g = add('ground', {}, { x: -14, z: 8 });
  W(ps, '−', g, 0, 'black');
  const vcc = (comp, pin) => W(comp, pin, ps, '+', 'red');
  const gnd = (comp, pin) => W(comp, pin, g, 0, 'black');
  const t = add('ne555', {}, { x: -9, z: -6 });
  const ra = add('resistor', { resistance: JC.RA }, { x: -13, z: -9 }, 1);
  const rb = add('resistor', { resistance: JC.RB }, { x: -10, z: -1 }, 1);
  const ct = add('electrolytic', { capacitance: JC.C * 1e6, ratedVoltage: 16 }, { x: -6, z: -1 }, 1);
  const cc = add('capacitor', { capacitance: 0.01 }, { x: -5, z: -9 }, 1);
  t.label = 'U0 (555 saat)';
  vcc(t, 'VCC');
  vcc(t, 'RESET');
  gnd(t, 'GND');
  W(ps, '+', ra, 0, 'red');
  W(ra, 1, t, 'DIS', 'yellow');
  W(t, 'DIS', rb, 0, 'yellow');
  W(rb, 1, t, 'THR', 'yellow');
  W(t, 'THR', t, 'TRIG', 'yellow');
  W(t, 'THR', ct, '+', 'yellow');
  gnd(ct, '−');
  W(t, 'CTRL', cc, 0, 'blue');
  gnd(cc, 1);
  const sr = add('hc164', {}, { x: 0, z: -3 });
  const inv = add('hc04', {}, { x: 0, z: 5 });
  sr.label = 'U1 (74HC164)';
  inv.label = 'U2 (74HC04)';
  for (const u of [sr, inv]) {
    vcc(u, 'VCC');
    gnd(u, 'GND');
  }
  vcc(sr, 'CLR̅');
  W(t, 'OUT', sr, 'CLK', 'yellow');
  // geri besleme: A = B = Q̅D
  W(sr, 'QD', inv, '1A', 'purple');
  W(inv, '1Y', sr, 'A', 'blue');
  W(inv, '1Y', sr, 'B', 'blue');
  for (const p of ['2A', '3A', '4A', '5A', '6A']) gnd(inv, p);
  const outs = ['QA', 'QB', 'QC', 'QD'];
  const cols = ['yellow', 'green', 'blue', 'red'];
  outs.forEach((q, i) => {
    const r = add('resistor', { resistance: 330 }, { x: 7 + 3 * i, z: -8 }, 1);
    const led = add('led', { color: cols[i] }, { x: 7 + 3 * i, z: -3 }, 1);
    r.label = `R_${q}`;
    led.label = q;
    W(sr, q, r, 0, 'orange');
    W(r, 1, led, 'Anot', 'orange');
    W(led, 'Katot', g, 0, 'black');
  });
  const sc = add('scope', { timeDiv: 0.5, vDiv1: 5, vDiv2: 5 }, { x: 10, z: 6 });
  W(sc, 'CH1', t, 'OUT', 'yellow');
  W(sc, 'CH2', sr, 'QD', 'red');
  W(sc, 'GND', g, 0, 'black');
  return c;
}

// ======================================================================================
// D3. ADC: niceleme ve çözünürlük
export const ADC = { Vref: 5, bits: 10, Rpot: 10000, pos: [12, 37, 50, 81] };
ADC.lsb = ADC.Vref / 2 ** ADC.bits;
/** AVR veri sayfası: N = ⌊1024·V/V_ref⌋ */
ADC.N = (v) => Math.min(1023, Math.floor((2 ** ADC.bits * v) / ADC.Vref));
ADC.v = (pos) => (ADC.Vref * pos) / 100;
ADC.qrms = ADC.lsb / Math.sqrt(12);
ADC.snr = 6.02 * ADC.bits + 1.76;

export const ADC_CODE = `// 10 bit ADC: potansiyometre orta ucu → A0. Her 200 ms'de ham kod N, ondan hesaplanan
// gerilim ve LSB cinsinden çözünürlük yazdırılır (V = N · 5000 / 1024 mV).
void setup() {
  Serial.begin(9600);
  Serial.println("N | mV");
}

void loop() {
  int n = analogRead(A0);
  long mv = (long)n * 5000 / 1024;
  Serial.print("N:");
  Serial.print(n);
  Serial.print(" mV:");
  Serial.println(mv);
  delay(200);
}
`;

function adcLab() {
  const { c, add, W } = table('uno', ADC_CODE, { x: -8, z: 0 });
  const b = c.components[0];
  b.label = 'Uno';
  const pot = add('potentiometer', { resistance: ADC.Rpot, position: ADC.pos[0] }, { x: 5, z: -5 });
  const cf = add('capacitor', { capacitance: 0.1 }, { x: 9, z: 2 }, 1);
  const vm = add('multimeter', { mode: 'vdc' }, { x: 14, z: 2 });
  pot.label = 'P (10 kΩ)';
  cf.label = 'C (100 nF)';
  vm.label = 'V_A0';
  W(b, '5V', pot, '3', 'red');
  W(pot, '1', b, 'GND', 'black');
  W(pot, 'Orta', b, 'A0', 'green');
  W(cf, 0, pot, 'Orta', 'green');
  W(cf, 1, b, 'GND', 'black');
  W(vm, 0, pot, 'Orta', 'green');
  W(vm, 1, b, 'GND', 'black');
  return c;
}

// ======================================================================================
// D4. Kesme ile frekans ölçer
export const FM = { f1: 37, f2: 230, gate: 1 };
FM.res = 1 / FM.gate;

export const FM_CODE = `// Kesmeli frekans ölçer: D2'deki her yükselen kenar ISR'de sayılır, 1 s'lik kapı süresi sonunda
// sayı = frekans (Hz). ISR kısa tutulur; paylaşılan değişken volatile, okurken kesmeler kapatılır.
volatile long sayac = 0;
unsigned long kapi = 0;

void kenar() {
  sayac++;
}

void setup() {
  Serial.begin(9600);
  pinMode(2, INPUT);
  attachInterrupt(digitalPinToInterrupt(2), kenar, RISING);
  kapi = millis();
}

void loop() {
  if (millis() - kapi >= ${FM.gate * 1000}) {
    kapi = kapi + ${FM.gate * 1000};
    noInterrupts();
    long n = sayac;
    sayac = 0;
    interrupts();
    Serial.print("f:");
    Serial.print(n);
    Serial.println(" Hz");
  }
}
`;

function freqMeter() {
  const { c, add, W } = table('uno', FM_CODE, { x: -6, z: 0 });
  const b = c.components[0];
  b.label = 'Uno';
  const fg = add('funcgen', { waveform: 'square', freq: FM.f1, amplitude: 2.5, offset: 2.5 }, { x: 9, z: -5 }, 1);
  const r = add('resistor', { resistance: 1000 }, { x: 5, z: 3 });
  const sc = add('scope', { timeDiv: 0.01, vDiv1: 2, vDiv2: 2 }, { x: 12, z: 5 });
  fg.label = 'Ölçülen sinyal';
  r.label = 'R_seri (1 kΩ)';
  W(fg, 'GND', b, 'GND', 'black');
  W(fg, 'Çıkış', r, 0, 'yellow');
  W(r, 1, b, '2', 'yellow');
  W(sc, 'CH1', b, '2', 'yellow');
  W(sc, 'GND', b, 'GND', 'black');
  return c;
}

// ======================================================================================
// D5. Karnaugh ile çoğunluk (oylama) devresi — yalnız NAND
export const MAJ = { Vcc: 5 };
MAJ.f = (a, b, c) => (a & b) | (b & c) | (a & c);

function majority() {
  const { c, add, W } = table();
  const ps = add('dcsupply', { voltage: MAJ.Vcc }, { x: -14, z: 0 }, 1);
  const g = add('ground', {}, { x: -14, z: 8 });
  W(ps, '−', g, 0, 'black');
  const { dip, pins } = inputs(add, W, ps, g, -10, -6, ['A', 'B', 'C']);
  dip.label = 'Oylar A B C';
  const [A, B, C] = pins;
  const u2 = add('hc00', {}, { x: 2, z: -6 });
  const u3 = add('hc10', {}, { x: 2, z: 3 });
  u2.label = 'U1 (74HC00)';
  u3.label = 'U2 (74HC10)';
  for (const u of [u2, u3]) {
    W(u, 'VCC', ps, '+', 'red');
    W(u, 'GND', g, 0, 'black');
  }
  // birinci düzey: (AB)′, (BC)′, (AC)′
  W(...A, u2, '1A', 'yellow');
  W(...B, u2, '1B', 'green');
  W(...B, u2, '2A', 'green');
  W(...C, u2, '2B', 'blue');
  W(...A, u2, '3A', 'yellow');
  W(...C, u2, '3B', 'blue');
  W(u2, '4A', g, 0, 'black');
  W(u2, '4B', g, 0, 'black');
  // ikinci düzey: F = ((AB)′·(BC)′·(AC)′)′ = AB + BC + AC
  W(u2, '1Y', u3, '1A', 'purple');
  W(u2, '2Y', u3, '1B', 'purple');
  W(u2, '3Y', u3, '1C', 'purple');
  for (const p of ['2A', '2B', '2C', '3A', '3B', '3C']) W(u3, p, g, 0, 'black');
  ledOut(add, W, g, [u3, '1Y'], 8, -2, 'F (karar)', 'green');
  return c;
}

// ======================================================================================
// dışa aktarım

export const PROJECTS = [
  { group: GA, name: 'Thevenin eşdeğeri ve maksimum güç aktarımı', build: thevenin },
  { group: GA, name: 'Villard–Greinacher gerilim katlayıcı', build: doubler },
  { group: GA, name: 'Op-amp ağırlıklı toplayıcı: 3 bitlik DAC', build: summer },
  { group: GA, name: 'Twin-T çentik süzgeci', build: twinT },
  { group: GA, name: 'Ortak kaynaklı MOSFET yükselteç (2N7000)', build: csAmp },
  { group: GP, name: 'Ters çeviren buck-boost dönüştürücü (5 kHz)', build: buckBoost },
  { group: GP, name: 'LM317 regülatör: kayıp, verim ve soğutucu', build: lm317Reg },
  { group: GP, name: 'Güç faktörü düzeltme (RL yük + kondansatör)', build: pfCorrection },
  { group: GP, name: 'Histerezisli aç-kapa denetim (Arduino + RC tesis)', build: onOff },
  { group: GP, name: 'Birinci derece tesis tanılama: K ve τ', build: identify },
  { group: GD, name: '1 bitlik tam toplayıcı (74HC86/08/32)', build: fullAdder },
  { group: GD, name: '4 bitlik Johnson sayıcı (74HC164)', build: johnson },
  { group: GD, name: 'Arduino ADC: niceleme ve çözünürlük', build: adcLab },
  { group: GD, name: 'Kesme ile frekans ölçer (attachInterrupt)', build: freqMeter },
  { group: GD, name: 'Karnaugh ile çoğunluk devresi (yalnız NAND)', build: majority },
];

export const META = {};
/** Proje adları ve açıklamalarının İngilizcesi (i18n-extra.js'e bağlı) */
export const EN = {};
