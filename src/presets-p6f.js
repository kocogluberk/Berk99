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
  const rp = 1 / (1 / CS.RD + 1 / CS.RL);
  CS.Av0 = (CS.gm * rp) / (1 + CS.gm * CS.RS + (CS.RS + rp) / CS.ro); // baypassız |A_v| (r_o dahil tam ifade)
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
  const ux = add('hc86', {}, { x: 4, z: -6 });
  const ua = add('hc08', {}, { x: 4, z: 1 });
  const uo = add('hc32', {}, { x: 4, z: 8 });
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

// ======================================================================================
// laboratuvar föyleri

/** Simülasyonda ölçülen değerler (tests/presets-p6f.test.js bunları yeniden ölçüp doğrular). */
export const P6F_SIM = {
  thv: { vth: 8.25, iN: 7.13, vl: 4.2, p470: 12.08, p1200: 14.69, p2200: 13.28 }, // V, mA, V, mW
  dbl: { vo: 18.25, lo: -0.68, hi: 18.92, dv: 17.4 }, // V, V, V, mV
  sum: { lsb: 1.244, v5: 6.244, fs: 8.743 },
  tt: { g025: 0.671, g05: 0.344, g1: 0.004, g2: 0.353, g4: 0.69 },
  cs: { id: 1.65, vds: 7.59, av: 57.0, av0: 3.59 }, // mA, V
  bb: { vo40: -7.56, vo60: -17.19, dv40: 63.5, dv60: 191 }, // V, V, mV, mV
  reg: { vo: 5.14, iin: 0.239, pd: 1.64, eta: 42.0, vo2: 8.99, vdrop: 4.38 }, // V, A, W, %, V, V
  pf: { v: 11.88, ia: 0.1736, ib: 0.1251, pfa: 0.716, pfb: 0.993 },
  onf: { T: 0.374, lo: 343, hi: 412 }, // s, ADC, ADC
  id: { yinf: 537, tau: 0.337 }, // ADC, s
  fa: { iS: 7.7, iC: 8.5 }, // mA
  jc: { f: 2.1, seq: '0000→1000→1100→1110→1111→0111→0011→0001→0000' },
  adc: { n: [123, 378, 511, 828] },
  fm: { f1: 37, f2: 230 },
  maj: { table: '00010111' },
};
const S = P6F_SIM;
const HDR = ['Büyüklük', 'Değer', 'Nasıl seçildi'];
const EXP = ['Ölçüm', 'Kuram', 'Simülasyon'];
const dB = (g) => `${fmt(20 * Math.log10(g), 1)} dB`;
const mW = (p) => `${fmt(p * 1000, 2)} mW`;
const sgn = (v, d) => `${v < 0 ? '−' : ''}${fmt(Math.abs(v), d)}`;

const THV_REPORT = {
  aim: 'Doğrusal bir direnç ağının a–b uçlarına göre Thevenin ve Norton eşdeğerini açık devre ve kısa devre ölçümleriyle bulmak; yük direnci R_th’ye eşit olduğunda güç aktarımının en büyük olduğunu göstermek.',
  theory: [
    'Thevenin: doğrusal ağ, uçlarından bakıldığında V_th kaynağı ile seri R_th’ye eşdeğerdir; Norton: I_N = V_th/R_th kaynağı paralel R_th',
    'V_th = açık devre gerilimi = V_s·R2/(R1 + R2); R_th = kaynaklar söndürülünce görülen direnç = (R1 ∥ R2) + R3',
    'Ölçümle: R_th = V_aç/I_kısa — kaynakları söndürmeye gerek kalmaz',
    'Yük gücü P_L = V_th²·R_L/(R_th + R_L)²; dP_L/dR_L = 0 → R_L = R_th, P_max = V_th²/(4R_th), verim %50',
  ],
  design: [
    HDR,
    ['V_s ; R1 ; R2 ; R3', '12 V ; 1 kΩ ; 2,2 kΩ ; 470 Ω', 'Üç E12 direnç: Thevenin direnci yaklaşık 1,2 kΩ olacak biçimde'],
    ['V_th', `${fmt(THV.Vth)} V`, 'V_s·R2/(R1 + R2)'],
    ['R_th', `${fmt(THV.Rth, 1)} Ω`, `R1 ∥ R2 = ${fmt(par(THV.R1, THV.R2), 1)} Ω, üstüne R3`],
    ['I_N', `${fmt(THV.In * 1000)} mA`, 'V_th/R_th; ampermetrenin 0,1 Ω şöntü ihmal edilebilir'],
    ['R_L (en yakın E12)', '1,2 kΩ', `P(1,2 kΩ) = ${mW(THV.P(1200))}, P_max = ${mW(THV.Pmax)}: fark binde birden az`],
  ],
  procedure: [
    '1. "Yük" anahtarını aç, "Kısa devre" anahtarını açık tut: V_AB multimetresi açık devre gerilimini (V_th) gösterir.',
    '2. "Kısa devre" anahtarını kapat: ampermetre (A kademesi) a–b kısa devre akımını (I_N) gösterir; R_th = V_th/I_N’yi hesapla.',
    '3. "Kısa devre"yi aç, "Yük"ü kapat. R_L = 1,2 kΩ iken V_AB’yi oku ve P_L = V_AB²/R_L’yi hesapla.',
    '4. R_L’yi 470 Ω, 680 Ω, 1,2 kΩ, 1,5 kΩ, 2,2 kΩ ve 4,7 kΩ yaparak her biri için V_AB ve P_L’yi tabloya geçir.',
    '5. P_L–R_L eğrisini logaritmik eksende çiz; tepe noktasını R_th ile karşılaştır.',
    '6. Ölçtüğün V_th ve R_th ile Thevenin eşdeğer devresini kurup aynı R_L’lerde V_AB’yi yeniden ölç (eşdeğerliğin sınaması).',
  ],
  expected: [
    EXP,
    ['V_th (açık devre)', `${fmt(THV.Vth)} V`, `${fmt(S.thv.vth)} V`],
    ['I_N (kısa devre)', `${fmt(THV.In * 1000)} mA`, `${fmt(S.thv.iN)} mA`],
    ['V_AB (R_L = 1,2 kΩ)', `${fmt(THV.VL(1200))} V`, `${fmt(S.thv.vl)} V`],
    ['P_L (470 Ω)', mW(THV.P(470)), `${fmt(S.thv.p470)} mW`],
    ['P_L (1,2 kΩ ≈ R_th)', mW(THV.P(1200)), `${fmt(S.thv.p1200)} mW`],
    ['P_L (2,2 kΩ)', mW(THV.P(2200)), `${fmt(S.thv.p2200)} mW`],
  ],
  questions: [
    'R_th’yi kaynağı söndürerek (V_s yerine kısa devre) ohmmetreyle ölç; neden kaynak bağlıyken ohmmetre kullanılamaz?',
    'Ampermetrenin iç direnci 10 Ω olsaydı I_N ölçümü yüzde kaç hatalı olurdu?',
    'Maksimum güç aktarımında verim neden %50’dir? Bir enerji dağıtım şebekesi neden bu noktada çalıştırılmaz?',
    'R_L = R_th/2 ve R_L = 2·R_th’de güçlerin eşit olduğunu göster.',
    'Ağa R2’ye paralel bağımlı bir akım kaynağı eklenseydi R_th’yi nasıl ölçerdin (test kaynağı yöntemi)?',
  ],
};

const DBL_REPORT = {
  aim: 'Kenetleyici (C1–D1) ve tepe dedektöründen (D2–C2) oluşan Villard–Greinacher gerilim katlayıcıyı kurmak; kenetlenmiş dalga biçimini ve yük altında çıkış gerilimi ile dalgalanmasını ölçmek.',
  theory: [
    'Kenetleyici: negatif yarı periyotta D1 iletir ve C1’i ≈ V_m − V_D’ye doldurur; düğüm gerilimi −V_D ile 2V_m − V_D arasında salınır (dalga yukarı kaydırılır)',
    'Tepe dedektörü: D2, C2’yi kenetlenmiş dalganın tepesine doldurur; yüksüz V_o ≈ 2·(V_m − V_D)',
    'Yük altında C2 her periyotta bir kez dolar: ΔV ≈ I_o/(f·C2), ortalama V_o ≈ 2(V_m − V_D) − ΔV/2',
    'Her diyot en çok 2V_m ters gerilim görür; C1 V_m’ye, C2 2V_m’ye göre seçilir',
  ],
  design: [
    HDR,
    ['V_m ; f', '10 V ; 1 kHz', 'Sinyal jeneratörü (50 Ω çıkış), 20 V tepe-tepe'],
    ['C1 ; C2', '10 µF (MKT) ; 10 µF / 35 V', 'C1 ilk yarım periyotta ters kutuplanabilir: kutupsuz seçildi'],
    ['V_D (1N4148)', `${fmt(DBL.VD, 1)} V`, 'Kısa şarj darbelerinde birkaç mA’de ileri gerilim'],
    ['V_o yüksüz', `${fmt(DBL.Vo0, 1)} V`, '2·(V_m − V_D)'],
    ['I_o ; ΔV', `${fmt(DBL.Io * 1e6, 0)} µA ; ${fmt(DBL.dV * 1000, 1)} mV`, 'R_L = 100 kΩ; I_o/(f·C2)'],
    ['V_RRM gereksinimi', `${fmt(2 * DBL.Vm, 0)} V`, '1N4148: 100 V, bol pay'],
  ],
  procedure: [
    '1. Jeneratörü 10 V tepe, 1 kHz sinüse ayarla; osiloskop CH1 = C1–D1 düğümü, CH2 = çıkış (C2).',
    '2. CH1’de kenetlenmiş dalganın en küçük ve en büyük değerini oku; dalganın ≈ V_m kadar yukarı kaydığını doğrula.',
    '3. V_o multimetresini oku; CH2’yi AC kuplaja alıp (ya da ölçeği büyütüp) tepe-tepe dalgalanmayı ölç.',
    '4. R_L’yi 10 kΩ’a düşür; V_o ve ΔV’nin nasıl değiştiğini not et.',
    '5. Frekansı 100 Hz’e indir ve dalgalanmanın 1/f ile büyüdüğünü göster.',
    '6. Devreye bir kat (iki diyot + iki kondansatör) daha ekleyerek dörtleyiciye dönüştürmeyi tasarla.',
  ],
  expected: [
    EXP,
    ['Kenet düğümü en küçük', `${sgn(DBL.clampMin, 2)} V`, `${sgn(S.dbl.lo, 2)} V`],
    ['Kenet düğümü en büyük', `${fmt(DBL.clampMax, 1)} V`, `${fmt(S.dbl.hi, 2)} V`],
    ['V_o (R_L = 100 kΩ)', `${fmt(DBL.Vo, 2)} V`, `${fmt(S.dbl.vo)} V`],
    ['ΔV_o (tepe-tepe)', `${fmt(DBL.dV * 1000, 1)} mV`, `${fmt(S.dbl.dv, 1)} mV`],
  ],
  questions: [
    'Kenet düğümünün tepesi neden tam 2V_m − V_D değil de biraz altındadır? Jeneratörün 50 Ω iç direncinin etkisini açıkla.',
    'R_L = 10 kΩ’da ΔV ve V_o’yu hesapla; neden katlayıcılar yalnız küçük akımlı yüklerde (CRT, fotoçoğaltıcı, iyonlaştırıcı) kullanılır?',
    'n katlı Cockcroft–Walton zincirinde yük altında gerilim düşümü n’e nasıl bağlıdır?',
    'D1 ters bağlansaydı çıkış ne olurdu? Negatif gerilim katlayıcı nasıl elde edilir?',
    'C1 elektrolitik seçilip ters bağlansaydı ne olurdu? Bu devrede kutupsuz kondansatör neden güvenlidir?',
  ],
};

const SUM_REPORT = {
  aim: 'Evirici toplayıcıyı ağırlıklı giriş dirençleriyle 3 bitlik sayısal–analog dönüştürücü olarak kullanmak; sekiz kodun çıkışını ölçüp LSB, tam ölçek ve doğrusallığı incelemek.',
  theory: [
    'Evirici girişi sanal topraktır: her giriş akımı I_k = V_k/R_k birbirinden bağımsızdır ve tamamı R_f’den akar',
    'V₁ = −R_f·Σ(V_k/R_k); ağırlıklar R, 2R, 4R seçilirse V₁ = −V_ref·(R_f/R)·(b₂ + b₁/2 + b₀/4)',
    'İkinci kat (R_i = R_f2) birim kazançlı evirici: V_o = −V₁, çıkış pozitif olur',
    'LSB = V_ref·R_f/(4R); tam ölçek = 7·LSB; direnç toleransı kodlar arası adımları (DNL) bozar',
  ],
  design: [
    HDR,
    ['R₂ ; R₁ ; R₀', '10 kΩ ; 20 kΩ ; 40,2 kΩ', 'İkili ağırlık; 40 kΩ yerine E96 40,2 kΩ (%0,5 hata)'],
    ['R_f ; R_i = R_f2', '10 kΩ ; 10 kΩ', 'MSB kazancı 1, ikinci kat −1'],
    ['V_ref', '5 V', 'Bitler DIP anahtarla V_ref’e bağlanır; açık giriş akım akıtmaz'],
    ['LSB', `${fmt(SUM.lsb, 3)} V`, `V_ref·R_f/R₀ = 5·10/40,2`],
    ['Tam ölçek (111)', `${fmt(SUM.fs, 3)} V`, 'TL072 ±12 V beslemede ±10,5 V doyumunun altında'],
  ],
  procedure: [
    '1. ±12 V ve V_ref = 5 V kaynaklarını aç. DIP anahtarları 101’e ayarla (b₂ = 1, b₁ = 0, b₀ = 1).',
    '2. V₁ (toplayıcı çıkışı) ve V_o multimetrelerini oku; V₁’in negatif, V_o’nun eşit büyüklükte pozitif olduğunu doğrula.',
    '3. 000’dan 111’e kadar sekiz kodun hepsinde V_o’yu ölç ve tabloya yaz.',
    '4. Ardışık kodlar arasındaki adımları hesapla; en büyük ve en küçük adımı LSB ile karşılaştır (DNL).',
    '5. Ölçülen noktalara doğru uydur; kazanç ve ofset hatasını hesapla.',
    '6. R₀’ı 39 kΩ (E12) yapıp 001 ve 111 kodlarını yeniden ölç; adım hatasını yorumla.',
  ],
  expected: [
    EXP,
    ['V_o (001 = LSB)', `${fmt(SUM.lsb, 3)} V`, `${fmt(S.sum.lsb, 3)} V`],
    ['V₁ (101)', `${sgn(SUM.v1(5), 3)} V`, `${sgn(-S.sum.v5, 3)} V`],
    ['V_o (101)', `${fmt(SUM.vo(5), 3)} V`, `${fmt(S.sum.v5, 3)} V`],
    ['V_o (111 = tam ölçek)', `${fmt(SUM.fs, 3)} V`, `${fmt(S.sum.fs, 3)} V`],
    ['Seviye sayısı', '8', '8 (monoton)'],
  ],
  questions: [
    '8 bitlik ağırlıklı dirençli DAC için en büyük ve en küçük direnç oranı ne olur? Bunun üretimdeki sakıncası nedir? R-2R merdivenle karşılaştır.',
    'Açık bir anahtarın girişi topraklamak yerine boşta bırakması neden sorun çıkarmaz? Anahtarın 50 Ω direnci MSB’de ne kadar hata yaratır?',
    'R₂’nin ±%1 toleransı 011 → 100 geçişinde en kötü durumda ne kadar adım hatası (DNL) doğurur?',
    'Çıkışı 0–5 V aralığına ölçeklemek için R_f ne olmalı?',
    'Toplayıcının çıkış ofseti op-ampın giriş ofset gerilimine göre neden (1 + R_f/(R₀∥R₁∥R₂)) kat büyür?',
  ],
};

const TT_REPORT = {
  aim: 'Pasif twin-T (çift T) çentik süzgecinin f₀’daki derin söndürmesini ve iki yanındaki genlik cevabını ölçmek; düğüm analiziyle hesaplanan |H(f)| ile karşılaştırmak.',
  theory: [
    'İki T ağı paraleldir: alçak geçiren T (R – 2C – R) ve yüksek geçiren T (C – R/2 – C); f₀’da iki yolun çıkış akımları eşit genlikli ve ters fazlıdır',
    'Dengeli ağda çentik frekansı f₀ = 1/(2πRC); f₀’da iletim sıfırı yükten bağımsızdır',
    'Yüksüz: H(jx) = (1 − x²)/(1 − x² + 4jx), x = f/f₀; Q = 1/4 — çentik geniş, −3 dB noktaları x = √5 ± 2',
    'Gerçek eleman toleransı sıfırı f₀ çevresinde sonlu bir minimuma dönüştürür; derin çentik %1’lik elemanlar ya da ayar ister',
  ],
  design: [
    HDR,
    ['R ; C', '10 kΩ ; 15 nF', `f₀ = 1/(2πRC) = ${fmt(TT.f0, 0)} Hz`],
    ['R/2 ; 2C', '2 × 10 kΩ paralel ; 2 × 15 nF paralel', 'Oranlar tam tutsun diye aynı değerli eleman çiftleri'],
    ['Yük', '1 MΩ (osiloskop)', 'Düğüm denklemlerine katıldı; f₀’daki sıfırı bozmaz'],
    ['|H| (f₀/4 ; 4f₀)', `${fmt(TT.H(TT.f0 / 4), 3)} ; ${fmt(TT.H(4 * TT.f0), 3)}`, 'Üç düğümlü karmaşık doğrusal sistemin çözümü'],
    ['−3 dB bandı (yüksüz)', `${fmt(TT.f0 * (Math.sqrt(5) - 2), 0)} – ${fmt(TT.f0 * (Math.sqrt(5) + 2), 0)} Hz`, 'x = √5 ∓ 2: Q = 1/4'],
  ],
  procedure: [
    '1. Jeneratörü 1 V tepe sinüse ayarla; CH1 = giriş, CH2 = süzgeç çıkışı.',
    `2. Frekansı f₀/4, f₀/2, f₀ (${fmt(TT.f0, 0)} Hz), 2f₀ ve 4f₀ yap; her birinde CH2/CH1 tepe-tepe oranını ölç.`,
    '3. f₀ çevresinde frekansı ±%5 adımlarla değiştirerek en derin noktayı bul; derinliği dB olarak yaz.',
    '4. f₀/10 ve 10f₀’da kazancın 1’e yaklaştığını doğrula (süzgeç yalnız çentik bölgesini söndürür).',
    '5. Bir "C (giriş)" kondansatörünü 16,5 nF (+%10) yapıp çentik derinliğinin ve frekansının nasıl değiştiğini ölç.',
  ],
  expected: [
    EXP,
    ['|H| (f₀/4)', fmt(TT.H(TT.f0 / 4), 3), fmt(S.tt.g025, 3)],
    ['|H| (f₀/2)', fmt(TT.H(TT.f0 / 2), 3), fmt(S.tt.g05, 3)],
    ['|H| (f₀)', '0 (−∞ dB)', `${fmt(S.tt.g1, 3)} (${dB(S.tt.g1)})`],
    ['|H| (2f₀)', fmt(TT.H(2 * TT.f0), 3), fmt(S.tt.g2, 3)],
    ['|H| (4f₀)', fmt(TT.H(4 * TT.f0), 3), fmt(S.tt.g4, 3)],
  ],
  questions: [
    'Yüksüz twin-T’nin H(jx) ifadesini düğüm denklemlerinden türet ve x = 1’de sıfır olduğunu göster.',
    'Q = 1/4 neden pratikte yetersizdir? Çıkışı bir gerilim izleyiciyle tamponlayıp R/2 ve 2C’nin ortak ucunu toprak yerine çıkışın k katına bağlayan aktif twin-T’de Q nasıl artar?',
    '50 Hz şebeke uğultusunu süzmek için R = 10 kΩ ile C ne olmalı? En yakın E6 değerle f₀ kaç olur?',
    'Bir kondansatör %10 saparsa çentik derinliği neden sonlu kalır? Ayar için hangi elemanı potansiyometre yapardın?',
    'Twin-T’yi op-amp’ın geri besleme yoluna koyarak bir osilatör (ya da seçici yükselteç) nasıl elde edilir?',
  ],
};

const CS_FL = 1 / (2 * Math.PI * (CS.Rin + 50) * 1e-6);
const CS_REPORT = {
  aim: 'Gerilim bölücüyle kutuplanmış, kaynağı baypaslı 2N7000 ortak kaynaklı yükseltecin DC çalışma noktasını (I_D, V_DS) ve küçük sinyal kazancını ölçüp kare yasası modeliyle karşılaştırmak.',
  theory: [
    'Doymada (V_DS > V_GS − V_th): I_D = (k/2)·(V_GS − V_th)²·(1 + λV_DS); kapı akımı sıfır olduğundan V_G = V_DD·R2/(R1 + R2)',
    'Kutuplama denklemi: V_G = V_GS + I_D·R_S → I_D için ikinci derece denklem; R_S geri beslemesi I_D’yi V_th dağılımına karşı kararlı kılar',
    'Küçük sinyal: g_m = k·V_ov = √(2k·I_D), r_o = 1/(λ·I_D)',
    'Baypaslı: A_v = −g_m·(R_D ∥ R_L ∥ r_o); baypassız, R = R_D ∥ R_L: A_v = −g_m·R/(1 + g_m·R_S + (R_S + R)/r_o)',
    'Giriş direnci R1 ∥ R2 (kapı yalıtılmış): BJT’ye göre çok büyük, kuplaj kondansatörü küçük seçilebilir',
  ],
  design: [
    HDR,
    ['2N7000 modeli', `k = ${fmt(CS.k, 1)} A/V², V_th = ${fmt(CS.vth, 1)} V`, 'Simülatör modelindeki parametreler; λ = 0,01 V⁻¹'],
    ['V_G', `${fmt(CS.VG, 3)} V`, 'R1 = 1 MΩ, R2 = 330 kΩ: bölücü akımı yalnız 9 µA'],
    ['I_D ; V_ov', `${fmt(CS.Id * 1000, 2)} mA ; ${fmt(CS.vov * 1000, 0)} mV`, 'Kutuplama denkleminin sayısal (ikiye bölme) çözümü'],
    ['V_DS', `${fmt(CS.Vds, 2)} V`, `> V_ov: doymada; R_D = 2,2 kΩ, R_S = 470 Ω`],
    ['g_m ; r_o', `${fmt(CS.gm * 1000, 1)} mS ; ${fmt(CS.ro / 1000, 0)} kΩ`, 'Q noktasından'],
    ['|A_v| baypaslı ; baypassız', `${fmt(CS.Av, 1)} ; ${fmt(CS.Av0, 2)}`, `R_D ∥ R_L ∥ r_o = ${fmt(CS.Rload / 1000, 2)} kΩ`],
    ['R_giriş ; f_alt', `${fmt(CS.Rin / 1000, 0)} kΩ ; ${fmt(CS_FL, 2)} Hz`, 'C_giriş = 1 µF yeter; C_S = 220 µF (1 kHz’de 0,7 Ω ≪ 1/g_m)'],
  ],
  procedure: [
    '1. Jeneratör genliğini 0 yap; kondansatörlerin dolması için 2–3 s bekle. I_D (A kademesi) ve V_DS multimetrelerini oku.',
    '2. V_G ve V_S’yi ölçüp V_GS’yi bul; V_DS > V_GS − V_th (doyma) koşulunu doğrula.',
    '3. Jeneratörü 1 kHz, 10 mV tepe sinüse ayarla (Baypas kapalı). CH1 = giriş, CH2 = R_L üzerindeki çıkış; kazancı ve 180° faz farkını ölç.',
    '4. Baypas anahtarını aç ve kazancı yeniden ölç.',
    '5. Girişi 50 mV’a çıkararak baypaslı durumda çıkıştaki bozulmayı (kare yasası doğrusal olmayışı) gözle.',
    '6. R2’yi 360 kΩ yapıp I_D’nin ne kadar değiştiğini ölç; V_ov’un küçüklüğünün duyarlılığa etkisini yorumla.',
  ],
  expected: [
    EXP,
    ['I_D (DC)', `${fmt(CS.Id * 1000, 2)} mA`, `${fmt(S.cs.id, 2)} mA`],
    ['V_DS (DC)', `${fmt(CS.Vds, 2)} V`, `${fmt(S.cs.vds, 2)} V`],
    ['|A_v| baypaslı', fmt(CS.Av, 1), fmt(S.cs.av, 1)],
    ['|A_v| baypassız', fmt(CS.Av0, 2), fmt(S.cs.av0, 2)],
    ['Giriş–çıkış fazı', '180°', '180° (evirici)'],
  ],
  questions: [
    'Aynı I_D’de BJT’nin g_m’si (I_C/V_T) 2N7000’inkinin kaç katıdır? MOSFET yükselteçlerinin kazancı neden daha düşüktür?',
    'V_th üretimde 0,8–3 V arasında dağılır. R_S = 0 olsaydı V_th’deki 0,1 V’luk değişim I_D’yi ne kadar değiştirirdi? R_S ile karşılaştır.',
    'Baypassız kazançta r_o’yu R_D ∥ R_L’ye paralel saymak neden yanlış sonuç verir? İki hesabı ölçtüğün değerle karşılaştır.',
    'Girişi 50 mV’a çıkarınca çıkışın iki yarısı neden eşit değildir? I_D = (k/2)(V_ov + v_gs)² açılımından ikinci harmoniği bul.',
    'Bu kat ortak kapılı ya da ortak savaklı (kaynak izleyici) bağlansaydı kazanç ve çıkış direnci ne olurdu?',
  ],
};

const BB_REPORT = {
  aim: 'Ters çeviren buck-boost dönüştürücüde çıkış geriliminin görev oranıyla (D < 0,5 düşürme, D > 0,5 yükseltme) değişimini ve dalgalanmasını ölçmek; ideal ve kayıplı modelle karşılaştırmak.',
  theory: [
    'Anahtar iletimdeyken bobin V_g’ye bağlanır ve enerji depolar; kesimdeyken diyot üzerinden yüke boşalır ve çıkışı negatif yönde doldurur',
    'Volt-saniye dengesi: V_g·D = |V_o|·(1 − D) → V_o = −V_g·D/(1 − D)',
    'Kayıplı model: D·(V_g − I_L·r_ds) − (1 − D)·(|V_o| + V_F) − I_L·r_L = 0, I_L = |V_o|/(R(1 − D))',
    'ΔI_L = V_g·D/(L·f_s); çıkış akımı yalnız kesim aralığında beslenir: ΔV_o = I_o·D/(f_s·C)',
    'Sürekli iletim: R < R_kr = 2L·f_s/(1 − D)²',
  ],
  design: [
    HDR,
    ['V_g ; f_s', '12 V ; 5 kHz', 'Yüzen kapı sürücüsü: jeneratör GND’si anahtarlama düğümüne (S)'],
    ['L ; r_L', '4,7 mH ; 0,3 Ω', `ΔI_L (D = 0,4) = ${fmt(BB.dI(0.4) * 1000, 0)} mA < 2·I_L = ${fmt(2 * BB.iL(0.4) * 1000, 0)} mA: sürekli iletim`],
    ['C ; R', '100 µF ; 100 Ω', `R_kr (D = 0,4) = ${fmt(BB.Rcrit(0.4), 0)} Ω > 100 Ω`],
    ['V_o ideal (D = 0,4 ; 0,6)', `${sgn(-BB.ideal(0.4), 1)} V ; ${sgn(-BB.ideal(0.6), 1)} V`, '−V_g·D/(1 − D)'],
    ['V_o kayıplı (D = 0,4 ; 0,6)', `${sgn(-BB.vo(0.4), 2)} V ; ${sgn(-BB.vo(0.6), 2)} V`, 'Schottky V_F ve r_L kayıpları, ikiye bölme ile çözüm'],
    ['ΔV_o (D = 0,4 ; 0,6)', `${fmt(BB.dV(0.4) * 1000, 0)} mV ; ${fmt(BB.dV(0.6) * 1000, 0)} mV`, 'I_o·D/(f_s·C)'],
  ],
  procedure: [
    '1. Görev oranını %40’a ayarla; V_o multimetresinin (+ ucu çıkışta) negatif okuduğunu doğrula.',
    '2. Osiloskopta CH1 = anahtarlama düğümü, CH2 = çıkış. Anahtarlama düğümünün +12 V ile −(|V_o| + V_F) arasında gidip geldiğini gözle.',
    '3. V_o’yu ve CH2’den çıkış dalgalanmasını ölç.',
    '4. Görev oranını %25, %50, %60 ve %70 yap; her birinde V_o’yu ölçüp ideal ve kayıplı modelle tabloya yaz.',
    '5. |V_o|–D eğrisini çiz; D = 0,5’te |V_o| ≈ V_g olduğunu, yüksek D’de kayıpların büyüdüğünü göster.',
    '6. R_yük’ü 470 Ω yap; dalgalanmanın ve sürekli iletim koşulunun değişimini yorumla.',
  ],
  expected: [
    EXP,
    ['V_o (D = 0,4)', `${sgn(-BB.vo(0.4), 2)} V (ideal −8)`, `${sgn(S.bb.vo40, 2)} V`],
    ['V_o (D = 0,6)', `${sgn(-BB.vo(0.6), 2)} V (ideal −18)`, `${sgn(S.bb.vo60, 2)} V`],
    ['ΔV_o (D = 0,4)', `${fmt(BB.dV(0.4) * 1000, 0)} mV`, `${fmt(S.bb.dv40, 0)} mV`],
    ['ΔV_o (D = 0,6)', `${fmt(BB.dV(0.6) * 1000, 0)} mV`, `${fmt(S.bb.dv60, 0)} mV`],
  ],
  questions: [
    'Buck-boost’ta giriş ve çıkış akımları neden ikisi de darbelidir? Giriş ve çıkış kondansatörü seçimini buck ve boost ile karşılaştır.',
    'Anahtar ve diyotun gördüğü en büyük gerilim V_g + |V_o|’dur; D = 0,7’de bunu hesapla.',
    'D → 1’de ideal kazanç sonsuza giderken kayıplı modelde |V_o| neden bir tepe yapıp düşer? Kayıplı denklemden |V_o|(D)’yi çiz.',
    'Çıkışın toprağa göre negatif olması geri besleme ölçümünde ne sorun çıkarır? Bir evirici op-amp ile nasıl çözülür?',
    'Aynı işlevi gören SEPIC ve Ćuk dönüştürücülerinin buck-boost’a göre üstünlükleri nelerdir?',
  ],
};

const REG_REPORT = {
  aim: 'LM317 ayarlı regülatörün çıkış gerilimini iki dirençle ayarlamak; giriş/çıkış güçlerinden kaybı ve verimi ölçmek, eklem sıcaklığını hesaplayıp gereken soğutucuyu seçmek ve düşüş gerilimini gözlemek.',
  theory: [
    'LM317 OUT–ADJ arasında V_ref = 1,25 V tutar: V_o = V_ref·(1 + R2/R1) + I_ADJ·R2 (I_ADJ ≈ 50 µA)',
    'Doğrusal regülatörde fazla gerilim ısıya dönüşür: P_D = (V_giriş − V_o)·I_giriş; verim η ≈ V_o/V_giriş',
    'Isıl devre: T_J = T_A + P_D·(θ_JC + θ_CS + θ_SA); soğutucusuz T_J = T_A + P_D·θ_JA',
    'Regülasyon için V_giriş − V_o en az düşüş gerilimi kadar (LM317’de ≈ 1,6–2 V) olmalıdır; altında çıkış girişi izler',
  ],
  design: [
    HDR,
    ['R1 ; R2', '240 Ω ; 750 Ω', 'R1’den 5,2 mA (en az yük akımı ≥ 3,5 mA); R2 E24’ten'],
    ['V_o', `${fmt(REG.Vo, 2)} V`, '1,25·(1 + 750/240) + 50 µA·750 Ω'],
    ['I_L ; I_giriş', `${fmt(REG.IL * 1000, 0)} mA ; ${fmt(REG.Iin * 1000, 0)} mA`, 'R_L = 22 Ω (5 W tel sargılı); bölücü ve ADJ akımı eklenir'],
    ['P_D ; η', `${fmt(REG.Pd, 2)} W ; %${fmt(REG.eta * 100, 1)}`, `(12 − ${fmt(REG.Vo, 2)})·I_giriş`],
    ['T_J soğutucusuz', `${fmt(REG.Tj0, 0)} °C`, `T_A = 40 °C, θ_JA = 50 °C/W: 125 °C sınırına çok yakın`],
    ['Gereken θ_SA', `≤ ${fmt(REG.thSA, 0)} °C/W`, 'T_J ≤ 125 °C; θ_JC = 5, θ_CS = 0,5 °C/W (macunlu): küçük bir TO-220 soğutucusu yeter'],
    ['R2 = 1,5 kΩ’da V_o', `${fmt(REG.Vo2, 2)} V`, 'Ayar aralığının sınanması'],
  ],
  procedure: [
    '1. 12 V girişi aç; I_giriş (10 A jakı), V_giriş ve V_o multimetrelerini oku.',
    '2. P_giriş = V_giriş·I_giriş, P_çıkış = V_o²/R_L ve P_D = P_giriş − P_çıkış’ı hesapla; uyarı penceresindeki ısınma iletisini not et.',
    '3. Verimi hesapla ve V_o/V_giriş oranıyla karşılaştır.',
    '4. R2’yi 1,5 kΩ yap; yeni V_o’yu ölç ve formülle karşılaştır. Sonra 750 Ω’a geri al.',
    '5. Giriş gerilimini 12 V’tan 6 V’a adım adım düşür; V_o’nun hangi girişte regülasyondan çıktığını (düşüş gerilimini) bul.',
    '6. Ölçtüğün P_D ile soğutucusuz T_J’yi hesapla ve gereken soğutucu ısıl direncini seç.',
  ],
  expected: [
    EXP,
    ['V_o (R2 = 750 Ω)', `${fmt(REG.Vo, 2)} V`, `${fmt(S.reg.vo, 2)} V`],
    ['I_giriş', `${fmt(REG.Iin, 3)} A`, `${fmt(S.reg.iin, 3)} A`],
    ['P_D', `${fmt(REG.Pd, 2)} W`, `${fmt(S.reg.pd, 2)} W`],
    ['η', `%${fmt(REG.eta * 100, 1)}`, `%${fmt(S.reg.eta, 1)}`],
    ['V_o (R2 = 1,5 kΩ)', `${fmt(REG.Vo2, 2)} V`, `${fmt(S.reg.vo2, 2)} V`],
    ['V_o (V_giriş = 6 V, düşüşte)', `≈ 6 − 1,6 = 4,4 V`, `${fmt(S.reg.vdrop, 2)} V`],
  ],
  questions: [
    'Aynı 5 V / 236 mA yükü %85 verimli bir buck dönüştürücü besleseydi kayıp kaç W olurdu? Pil ömrüne etkisini yorumla.',
    'R1 neden 240 Ω gibi küçük seçilir? Yük çıkarıldığında (I_L = 0) R1 = 2,4 kΩ olsaydı ne olurdu?',
    'ADJ ucuna 10 µF kondansatör bağlamak dalgalanma bastırmayı nasıl iyileştirir? Bu durumda koruma diyotu neden gerekir?',
    'T_A = 60 °C’de aynı yükü taşımak için θ_SA ne olmalı? Termal kapanma devreye girerse çıkışta ne gözlenir?',
    'LM317’yi R = 1,25 V/I direnciyle sabit akım kaynağı (LED sürücü) olarak bağla; 350 mA için R’yi hesapla.',
  ],
};

const PF_REPORT = {
  aim: 'Endüktif bir yükün (R + L, motor sargısı benzetimi) güç faktörünü ölçmek; paralel kondansatörle düzeltip kaynak akımının ve görünür gücün azaldığını, aktif gücün değişmediğini göstermek.',
  theory: [
    'P = V·I·cos φ (W), Q = V·I·sin φ (VAr), S = V·I (VA), S² = P² + Q²; güç faktörü PF = P/S = cos φ',
    'RL yükte akım gerilimden φ = arctan(X_L/R) geri kalır; Y = 1/(R + jX_L) = G − jB_L',
    'Paralel C, B_C = ωC kadar sığal susseptans ekler; B_C = B_L olunca kaynak yalnız aktif akım çeker: C = X_L/(ω·(R² + X_L²))',
    'Kaynak akımı I = V·|G + j(B_C − B_L)|; yük akımı ve aktif güç kondansatörden etkilenmez',
  ],
  design: [
    HDR,
    ['Yük', '47 Ω + 150 mH (r_L = 2 Ω)', `X_L = ωL = ${fmt(PF.XL, 1)} Ω ≈ R: φ ≈ ${fmt(PF.a.phi, 0)}°`],
    ['PF (düzeltmesiz)', fmt(PF.a.pf, 3), `cos(arctan(${fmt(PF.XL, 1)}/49))`],
    ['Gereken C', `${fmt(PF.Copt * 1e6, 1)} µF`, 'X_L/(ω(R² + X_L²)); seçilen 33 µF / 63 V film (kutupsuz)'],
    ['P ; Q ; S (düzeltmesiz)', `${fmt(PF.a.P, 2)} W ; ${fmt(PF.a.Q, 2)} VAr ; ${fmt(PF.a.S, 2)} VA`, `V_yük = ${fmt(PF.a.V, 2)} V (kaynak 0,2 Ω + şönt 1 Ω düşümü)`],
    ['Akım ölçümü', '1 Ω şönt + AC voltmetre', 'V_şönt (V) = I (A); ampermetre DC okur, AC için şönt kullanılır'],
  ],
  procedure: [
    '1. "Düzeltme" anahtarı açıkken I (şönt), V_yük ve V_R multimetrelerini (V∿, RMS) oku.',
    '2. Yük akımını I_R = V_R/R’den bul; P = I_R²·(R + r_L), S = V_yük·I ve PF = P/S’yi hesapla.',
    '3. Osiloskopta CH1 (şönt üstü, akım) ile CH2 (şebeke) arasındaki zaman farkından φ’yi ölç ve cos φ ile karşılaştır.',
    '4. "Düzeltme" anahtarını kapat; ölçümleri yinele. I’nın düştüğünü, V_R’nin (aktif gücün) değişmediğini doğrula.',
    '5. Güç üçgenini düzeltmeden önce ve sonra çiz; kondansatörün sağladığı reaktif gücü (Q_C = V²ωC) hesapla.',
    '6. C’yi 47 µF yapıp aşırı düzeltmede PF’nin yeniden düştüğünü ve akımın öne geçtiğini göster.',
  ],
  expected: [
    EXP,
    ['V_yük', `${fmt(PF.a.V, 2)} V`, `${fmt(S.pf.v, 2)} V`],
    ['I (düzeltmesiz)', `${fmt(PF.a.I, 4)} A`, `${fmt(S.pf.ia, 4)} A`],
    ['I (C = 33 µF)', `${fmt(PF.b.I, 4)} A`, `${fmt(S.pf.ib, 4)} A`],
    ['PF (düzeltmesiz)', fmt(PF.a.pf, 3), fmt(S.pf.pfa, 3)],
    ['PF (düzeltmeli)', fmt(PF.b.pf, 3), fmt(S.pf.pfb, 3)],
  ],
  questions: [
    'Kaynak akımı %28 azalınca hat kayıpları (I²R) yüzde kaç azalır? Elektrik dağıtım şirketleri neden reaktif güç cezası uygular?',
    'Kondansatör seri bağlansaydı ne olurdu? Neden düzeltme her zaman yüke paralel yapılır?',
    '230 V / 50 Hz şebekede 1 kW, PF = 0,7 bir motoru PF = 0,95’e çıkarmak için gereken C’yi hesapla.',
    'Doğrultuculu (kondansatör girişli) yüklerde PF neden kondansatörle düzeltilemez? Bozulma (harmonik) güç faktörünü açıkla.',
    'Üç fazlı bir tesiste kompanzasyon kondansatörleri yıldız ve üçgen bağlandığında gereken kapasitans oranı nedir?',
  ],
};

const ONF_REPORT = {
  aim: 'Arduino ile histerezisli aç-kapa (bang-bang) denetimini birinci derece RC tesiste (ısıtıcı benzetimi) uygulamak; kalıcı salınımın genliğini ve periyodunu ölçüp sürekli ve ayrık modelle karşılaştırmak.',
  theory: [
    'Aç-kapa denetleyici: y < ALT ise u = 1, y > ÜST ise u = 0; arada son durum korunur (histerezis bandı)',
    'Tesis birinci derecedir: τ = (R ∥ R_y)·C, açıkken y → y_∞ = V_OH·R_y/(R + R_y), kapalıyken y → 0',
    'Isınma süresi t_on = τ·ln((y_∞ − y_alt)/(y_∞ − y_üst)); soğuma süresi t_off = τ·ln(y_üst/y_alt); T = t_on + t_off',
    'Örnekleme (T_s) gecikmesi y’nin eşikleri aşmasına izin verir: genlik bandı büyür ve periyot uzar',
    'Histerezis olmasaydı (ALT = ÜST) denetleyici örnekleme hızında açılıp kapanırdı (röle/kontaktör yıpranması)',
  ],
  design: [
    HDR,
    ['R ; R_y ; C', '10 kΩ ; 10 kΩ ; 100 µF', `τ = ${fmt(ONF.tau, 2)} s (ısıl kütle), y_∞ = ${fmt(ONF.yinf, 2)} V`],
    ['ALT ; ÜST', `${ONF.lo} ; ${ONF.hi} (ADC)`, `${fmt(ONF.vlo, 3)} V ; ${fmt(ONF.vhi, 3)} V — bant ≈ 0,29 V`],
    ['V_OH', `${fmt(ONF.Voh, 2)} V`, 'Pin 25 Ω çıkış direnci, LED kolu ≈ 3,4 mA çeker'],
    ['t_on ; t_off', `${fmt(ONF.ton * 1000, 0)} ms ; ${fmt(ONF.toff * 1000, 0)} ms`, 'Sürekli zaman çözümü'],
    ['T ; görev oranı', `${fmt(ONF.T * 1000, 0)} ms ; %${fmt(ONF.duty * 100, 0)}`, 'Ortalama sıcaklığı tutmak için gereken ısıtıcı gücü oranı'],
    ['T (ayrık model)', `${fmt(ONF_M.T * 1000, 0)} ms`, `T_s = 10 ms örneklemeli benzetim: y ${ONF_M.lo}…${ONF_M.hi}`],
  ],
  procedure: [
    '1. Kodu yükle ve çalıştır; Seri Çizici’de y ve u eğrilerini izle, osiloskopta CH1 = y (kondansatör), CH2 = D8.',
    '2. Kalıcı salınım oturduktan sonra (≈ 3 s) y’nin en küçük ve en büyük değerini oku; eşiklerle karşılaştır.',
    '3. Art arda on açılma anından ortalama periyodu ve her periyottaki açık kalma süresini ölç.',
    '4. ALT/ÜST eşiklerini 370/390 yaparak bandı daralt; periyodun ve anahtarlama sayısının nasıl değiştiğini ölç.',
    '5. delay(10) satırını delay(50) yap; örnekleme gecikmesinin genliği büyüttüğünü göster.',
    '6. R_y’yi 4,7 kΩ yap (ısı kaybı arttı): y_∞ ayar noktasının altına düşer mi? Denetleyici ne yapar?',
  ],
  expected: [
    EXP,
    ['y en küçük (ADC)', `${ONF.lo} (ayrık model ${ONF_M.lo})`, String(S.onf.lo)],
    ['y en büyük (ADC)', `${ONF.hi} (ayrık model ${ONF_M.hi})`, String(S.onf.hi)],
    ['Periyot T', `${fmt(ONF.T * 1000, 0)} ms (ayrık model ${fmt(ONF_M.T * 1000, 0)} ms)`, `${fmt(S.onf.T * 1000, 0)} ms`],
  ],
  questions: [
    'Sürekli model T’yi neden ayrık modelden ve ölçümden kısa verir? Örnekleme gecikmesini her eşik geçişine ekleyerek düzeltilmiş T’yi hesapla.',
    'Gerçek bir ısıtıcıda ölü zaman (sensör gecikmesi) da vardır. Ölü zaman genliği nasıl etkiler?',
    'Bu tesisi PI denetleyiciyle PWM üzerinden sürmek ile aç-kapa sürmeyi enerji, kalıcı hata ve aktüatör ömrü açısından karşılaştır.',
    'Kombi, buzdolabı ve ütü termostatlarında histerezis bandı neden birkaç °C seçilir?',
    'Bant sıfıra giderken anahtarlama frekansı ne olur? Tanımlayıcı fonksiyon yöntemiyle salınım koşulunu tartış.',
  ],
};

const ID_REPORT = {
  aim: 'Bilinmeyen bir birinci derece tesisin (RC benzetimi) açık çevrim basamak cevabını Arduino ile kaydedip kazancını (K) ve zaman sabitini (τ) bulmak; devre elemanlarından hesaplanan değerlerle karşılaştırmak.',
  theory: [
    'Birinci derece tesis: τ·dy/dt + y = K·u; G(s) = K/(τs + 1)',
    'Basamak cevabı: y(t) = K·Δu·(1 − e^(−t/τ)); t = τ’da son değerin %63,2’si, 3τ’da %95, 4τ’da %98’i',
    'Kalıcı kazanç K = Δy/Δu (ADC birimi / PWM birimi); zaman sabiti %63,2 noktasından ya da ln(1 − y/y_∞) doğrusunun eğiminden',
    'Yükselme süresi (%10 → %90) t_r = τ·ln 9 ≈ 2,2τ; %2 yerleşme t_s = τ·ln 50 ≈ 3,9τ',
    'Bu RC tesiste K = (R_y/(R + R_y))·1023/255 ve τ = (R ∥ R_y)·C — tanılanan model kuram ile doğrulanabilir',
  ],
  design: [
    HDR,
    ['R ; R_y ; C', '22 kΩ ; 47 kΩ ; 22 µF', `τ = (22k ∥ 47k)·22 µF = ${fmt(ID.tau * 1000, 0)} ms`],
    ['K', `${fmt(ID.K, 3)} ADC/PWM`, `R_y/(R + R_y) = ${fmt(ID.kv, 3)}; 10 bit ADC / 8 bit PWM ölçeği 1023/255`],
    ['Basamak', `u: 0 → ${ID.u} (t = ${ID.t0} s)`, `y_∞ = K·${ID.u} = ${fmt(ID.yinf, 0)} ADC (${fmt(ID.Vinf, 2)} V)`],
    ['Örnekleme', `${fmt(ID.Ts * 1000, 0)} ms`, `τ/T_s ≈ ${fmt(ID.tau / ID.Ts, 0)}: τ yeterli çözünürlükle okunur`],
    ['t_r ; t_s', `${fmt(ID.tr * 1000, 0)} ms ; ${fmt(ID.ts * 1000, 0)} ms`, 'τ·ln 9 ; τ·ln 50'],
  ],
  procedure: [
    '1. Kodu yükle ve çalıştır; Seri Çizici’de y(t)’yi izle. Seri monitörden t, u, y satırlarını kaydet.',
    '2. Basamaktan önceki y değerini (≈ 0) ve 3 s sonraki son değeri (y_∞) oku; K = Δy/Δu’yu hesapla.',
    '3. y’nin 0,632·y_∞’ye ulaştığı anı bul; basamak anından farkı τ’dur.',
    '4. Doğrulama: ln(1 − y/y_∞)–t grafiğini çiz; eğim −1/τ olmalı. İki τ kestirimini karşılaştır.',
    '5. %10 ve %90 noktalarından t_r’yi ölç ve 2,2τ ile karşılaştır.',
    '6. U değerini 100 yaparak basamağı yinele; K’nın değişmediğini (doğrusallık) doğrula.',
  ],
  expected: [
    EXP,
    ['y_∞ (ADC)', fmt(ID.yinf, 0), String(S.id.yinf)],
    ['K = Δy/Δu', fmt(ID.K, 3), fmt(S.id.yinf / ID.u, 3)],
    ['τ (%63,2 noktası)', `${fmt(ID.tau * 1000, 0)} ms`, `${fmt(S.id.tau * 1000, 0)} ms`],
  ],
  questions: [
    'Ölçtüğün K kuramdan biraz küçüktür. Pinin 25 Ω çıkış direnci bu farkı açıklar mı, yoksa R_y’ye paralel bağlı ölçü aletleri mi? Hesapla.',
    'Yalnız %63,2 noktasından bulunan τ gürültüye neden duyarlıdır? Logaritmik doğru uydurma bunu nasıl azaltır?',
    'Tanıladığın modelle bir PI denetleyiciyi kutup–sıfır götürme yöntemiyle (T_i = τ) tasarla; kapalı çevrim zaman sabitini 0,1 s yapmak için K_p ne olmalı?',
    'Tesiste ölü zaman (ör. 50 ms) olsaydı basamak cevabından nasıl ayırt ederdin? Ziegler–Nichols tepki eğrisi yöntemini açıkla.',
    'Örnekleme periyodu 200 ms olsaydı τ ne kadar doğru kestirilebilirdi?',
  ],
};

const FA_REPORT = {
  aim: 'Tam toplayıcının doğruluk tablosunu çıkarıp toplam ve elde fonksiyonlarını XOR/VE/VEYA kapılarıyla gerçekleştirmek; sekiz giriş birleşiminin hepsini sınamak.',
  theory: [
    'Toplam: S = A ⊕ B ⊕ Cᵢ (tek sayıda 1 varsa 1); elde: C_o = A·B + Cᵢ·(A ⊕ B)',
    'Üret (G = A·B) ve yay (P = A ⊕ B) sinyalleri: C_o = G + P·Cᵢ — ileri eldeli toplayıcıların temeli',
    'n bitlik dalgalı eldeli toplayıcıda en kötü gecikme ≈ n·t_elde',
    'LED akımı: I = (V_OH − V_F)/R; 74HC çıkışı birkaç mA’de V_OH ≈ 4,7 V verir',
  ],
  design: [
    HDR,
    ['Kapılar', '74HC86 (XOR), 74HC08 (VE), 74HC32 (VEYA)', 'İki XOR, iki VE, bir VEYA: 3 entegre; kullanılmayan girişler toprağa'],
    ['Girişler', 'DIP anahtar + 10 kΩ aşağı çekme', 'Anahtar açıkken giriş kararlı 0 (CMOS girişi boşta bırakılmaz)'],
    ['LED direnci', '330 Ω', `I_LED ≈ (4,7 − ${fmt(FA.VF, 1)})/330 ≈ ${fmt(((4.7 - FA.VF) / FA.Rled) * 1000, 1)} mA`],
    ['Sınama', '8 birleşim', 'A, B, Cᵢ = 000 … 111'],
  ],
  procedure: [
    '1. 5 V’u aç. DIP anahtarlarını 000 yap; iki LED’in de sönük olduğunu doğrula.',
    '2. A, B, Cᵢ’yi ikili sayma sırasıyla 001’den 111’e kadar değiştir; her adımda S ve C_o LED’lerini doğruluk tablosuna yaz.',
    '3. Tablonun S = A ⊕ B ⊕ Cᵢ ve C_o = AB + Cᵢ(A ⊕ B) ile örtüştüğünü göster.',
    '4. Mantık probuyla P = A ⊕ B ve G = A·B ara sinyallerini her birleşimde ölç.',
    '5. LED akımlarını ölçüp V_OH’yi kestir.',
  ],
  expected: [
    EXP,
    ['S (000…111 sırasıyla)', [0, 1, 2, 3, 4, 5, 6, 7].map((n) => FA.sum((n >> 2) & 1, (n >> 1) & 1, n & 1)).join(''), '01101001'],
    ['C_o (000…111 sırasıyla)', [0, 1, 2, 3, 4, 5, 6, 7].map((n) => FA.cout((n >> 2) & 1, (n >> 1) & 1, n & 1)).join(''), '00010111'],
    ['I_LED (S, yeşil ; C_o, kırmızı)', `≈ ${fmt(((4.7 - FA.VF) / FA.Rled) * 1000, 1)} mA`, `${fmt(S.fa.iS, 1)} mA ; ${fmt(S.fa.iC, 1)} mA`],
  ],
  questions: [
    'C_o’nun A, B, Cᵢ’nin çoğunluk fonksiyonu olduğunu Karnaugh haritasıyla göster ve en sade VE–VEYA biçimini yaz.',
    'Bu devreden dört tane kullanarak 4 bitlik toplayıcı kur; 0111 + 0001 işleminde elde kaç kapıdan geçer?',
    'Tam toplayıcıyı yalnız 74HC00 (NAND) kapılarıyla gerçekleştir; kaç kapı gerekir?',
    'İki tümleyen sayılarla çıkarma için B girişlerine XOR ve Cᵢ = 1 eklemenin neden yettiğini açıkla.',
    'Taşma (overflow) bayrağı işaretli toplamada nasıl üretilir?',
  ],
};

const JC_REPORT = {
  aim: 'Seri girişli kaydırmalı yazmacın (74HC164) son çıkışını evirip girişe vererek 4 bitlik Johnson (bükümlü halka) sayıcı kurmak; 2n = 8 durumlu diziyi ve çıkış frekansını doğrulamak.',
  theory: [
    'Kaydırmalı yazmaçta her saat kenarında Q_A ← giriş, Q_B ← Q_A, …; giriş = Q̅_D olunca 1’ler dolar, sonra 0’lar dolar',
    'n bitlik Johnson sayıcı 2n durumludur (halka sayıcı n): 0000 → 1000 → 1100 → 1110 → 1111 → 0111 → 0011 → 0001',
    'Her çıkış f_saat/(2n) frekanslı, %50 görev oranlı kare dalgadır; ardışık çıkışlar 360°/(2n) faz kaymalıdır',
    'Her durum yalnız iki komşu bitle (2 girişli VE) çözülebilir; geçişlerde tek bit değiştiği için çözücüde aksaklık (glitch) olmaz',
    '555 kararsız saat: f = 1,44/((R_A + 2R_B)·C)',
  ],
  design: [
    HDR,
    ['Saat (555)', `${fmt(JC.f, 2)} Hz`, 'R_A = 10 kΩ, R_B = 68 kΩ, C = 4,7 µF: durumlar gözle izlenebilsin'],
    ['Durum sayısı', String(JC.states), '2n, n = 4 (Q_A…Q_D kullanıldı)'],
    ['Q_D frekansı', `${fmt(JC.fout, 3)} Hz`, 'f_saat/8'],
    ['Geri besleme', '74HC04: A = B = Q̅_D', '164’ün A·B veri girişlerinin ikisi de aynı sinyale bağlı; CLR̅ = 1'],
  ],
  procedure: [
    '1. 5 V’u aç; LED’lerin 0000’dan başlayıp her saat darbesinde bir 1 daha yaktığını izle.',
    '2. Sekiz saat darbesi boyunca Q_A…Q_D durumlarını tabloya yaz; dizinin tekrarladığını doğrula.',
    '3. Osiloskopta CH1 = saat, CH2 = Q_D; Q_D’nin periyodunun 8 saat periyodu olduğunu ölç.',
    '4. Q_A ve Q_C’nin faz farkını (90°) ölç.',
    '5. Q̅_D yerine Q_D’yi doğrudan geri besle (evirici yok): devre ne yapar? Halka sayıcı için ne gerekir?',
  ],
  expected: [
    EXP,
    ['Durum dizisi (Q_A Q_B Q_C Q_D)', JC.seq.map(bits4).concat('0000').join('→'), S.jc.seq],
    ['Saat frekansı', `${fmt(JC.f, 2)} Hz`, `${fmt(S.jc.f, 2)} Hz`],
    ['Q_D frekansı', `${fmt(JC.fout, 3)} Hz`, `${fmt(S.jc.f / 8, 3)} Hz`],
  ],
  questions: [
    '4 bitlik Johnson sayıcının 16 durumdan 8’i kullanılmaz. 0100 gibi geçersiz bir durumdan başlarsa ne olur? Kendi kendini düzelten geri besleme öner.',
    '8 durumun her birini 2 girişli VE kapılarıyla çözen ifadeleri yaz.',
    'Johnson sayıcı ile 3 fazlı (120°) kare dalga üretmek için kaç bit gerekir?',
    'Aynı işi 74HC74 flip-flop’larıyla yapmak ile 74HC164 kullanmayı entegre sayısı ve kablolama açısından karşılaştır.',
    'CD4017 onluk sayıcının içinde 5 bitlik Johnson sayıcı ve çözücü bulunur; çıkış sayısını açıkla.',
  ],
};

const ADC_REPORT = {
  aim: 'Arduino’nun 10 bitlik ardışık yaklaşımlı ADC’siyle bilinen gerilimleri ölçüp niceleme adımını (LSB) ve niceleme hatasını incelemek; ham kodu gerilime dönüştürmek.',
  theory: [
    'n bitlik ADC: N = ⌊2ⁿ·V/V_ref⌋, 0 ≤ N ≤ 2ⁿ − 1; LSB = V_ref/2ⁿ',
    'Ardışık yaklaşım (SAR): MSB’den başlayarak n karşılaştırmada ikili arama; örnekle-tut kondansatörü dönüşüm boyunca girişi sabit tutar',
    'Niceleme hatası ±½ LSB (yuvarlamalı) ya da 0…1 LSB (kesmeli); düzgün dağılımlı hatanın RMS’i LSB/√12',
    'İdeal SNR = 6,02·n + 1,76 dB; giriş kaynağının çıkış direnci küçük (≤ 10 kΩ) olmalı ya da girişe kondansatör konmalı',
  ],
  design: [
    HDR,
    ['V_ref ; n', '5 V ; 10 bit', `LSB = ${fmt(ADC.lsb * 1000, 3)} mV`],
    ['Niceleme gürültüsü', `${fmt(ADC.qrms * 1000, 2)} mV_rms`, 'LSB/√12'],
    ['İdeal SNR', `${fmt(ADC.snr, 1)} dB`, '6,02·10 + 1,76'],
    ['Kaynak', '10 kΩ potansiyometre + 100 nF', 'Thevenin direnci ≤ 2,5 kΩ; örnekle-tut kondansatörünü hızlı doldurur'],
    ['Gerilim hesabı', 'mV = N·5000/1024', 'Tam sayı (long) aritmetiği: taşmayı önler'],
  ],
  procedure: [
    '1. Kodu yükle; potansiyometreyi %12’ye ayarla. Multimetrenin V_A0 okuması ile seri monitördeki N ve mV’yi kaydet.',
    '2. Potansiyometreyi %37, %50 ve %81’e getirip ölçümleri yinele.',
    '3. Her noktada kuramsal N = ⌊1024·V/5⌋’i hesapla; ölçülen N ile farkın en çok 1 LSB olduğunu göster.',
    '4. Hesaplanan mV ile multimetre değeri arasındaki farkı LSB cinsinden yaz (niceleme hatası).',
    '5. Potansiyometreyi en küçük adımla çevirerek N’nin bir artması için gereken gerilim değişimini (≈ 4,9 mV) ölç.',
    '6. analogReference(INTERNAL) (1,1 V) kullanılsaydı LSB ve ölçüm aralığı ne olurdu? Hesapla.',
  ],
  expected: [
    EXP,
    ...ADC.pos.map((p, i) => [`N (%${p} → ${fmt(ADC.v(p), 3)} V)`, String(ADC.N(ADC.v(p))), `${S.adc.n[i]} (±1 LSB)`]),
    ['LSB', `${fmt(ADC.lsb * 1000, 3)} mV`, `${fmt(ADC.lsb * 1000, 3)} mV`],
  ],
  questions: [
    'Simülatör N = round(1023·V/5) kullanır, AVR veri sayfası ⌊1024·V/5⌋ verir. İki tanım arasındaki en büyük fark kaç LSB’dir? Hangi gerilimlerde ortaya çıkar?',
    'Aynı gerilimi 16 kez okuyup ortalamak (aşırı örnekleme) çözünürlüğü kaç bit artırır? Bunun için girişte hangi koşul (gürültü) gerekir?',
    '0–20 mA akım döngüsünü 250 Ω dirençle ölçerken 1 LSB kaç µA’e karşılık gelir?',
    'Potansiyometre 1 MΩ olsaydı örnekle-tut kondansatörünün (14 pF) dolma süresi neden sorun olurdu?',
    'ADC’yi bir sıcaklık sensörüyle (LM35, 10 mV/°C) kullanırken çözünürlük kaç °C’dir? Nasıl iyileştirilir?',
  ],
};

const FM_REPORT = {
  aim: 'Dış kesme (INT0) ile bir sinyalin yükselen kenarlarını sayan, 1 s kapı süreli frekans ölçer yapmak; ISR kurallarını (kısa ISR, volatile, atomik okuma) uygulamak ve ölçüm çözünürlüğünü incelemek.',
  theory: [
    'Kesme: donanım olayı (D2’de yükselen kenar) ana programı durdurur, ISR çalışır ve kalınan yere dönülür',
    'ISR kısa tutulur (yalnız sayaç++); ISR ile ana döngünün paylaştığı değişken volatile tanımlanır',
    'Çok baytlı değişken (long) okunurken kesmeler kapatılır (noInterrupts) — okuma atomik olur',
    'Kapı süresi T_g’de sayılan kenar sayısı N: f = N/T_g; çözünürlük ±1 sayım = ±1/T_g Hz',
    'Düşük frekansta periyot ölçmek (iki kenar arası micros()) daha hassastır; geçiş frekansı f ≈ √(f_saat/T_g)’dir',
  ],
  design: [
    HDR,
    ['Kapı süresi', `${FM.gate} s`, `Çözünürlük ±${fmt(FM.res, 0)} Hz`],
    ['Giriş', 'D2 (INT0), 1 kΩ seri direnç', 'Jeneratör 0–5 V kare dalga; seri direnç pinin koruma diyotlarını sınırlar'],
    ['Sınama frekansları', `${FM.f1} Hz ; ${FM.f2} Hz`, 'Biri düşük, biri orta frekans'],
    ['millis() kapısı', 'kapi += 1000', 'Kapı sınırı kaymaz: döngü gecikmeleri birikmez'],
  ],
  procedure: [
    `1. Jeneratörü ${FM.f1} Hz, 0–5 V kare dalgaya ayarla; seri monitörde ilk satırı yok say (kısmi kapı), sonraki değerleri kaydet.`,
    `2. Frekansı ${FM.f2} Hz’e çıkar; iki kapı sonra okunan değeri kaydet.`,
    '3. Frekansı 2,5 kHz’e çıkar; ölçümün hâlâ doğru olduğunu göster.',
    '4. Kodda RISING yerine CHANGE kullan; okunan değerin iki katına çıktığını açıkla.',
    '5. Kapı süresini 100 ms yap ve 37 Hz’i yeniden ölç: çözünürlüğün ±10 Hz’e düştüğünü göster.',
    '6. ISR içine Serial.print eklemenin neden yanlış olduğunu tartış.',
  ],
  expected: [
    EXP,
    [`f (${FM.f1} Hz giriş)`, `${FM.f1} ± 1 Hz`, `${S.fm.f1} Hz`],
    [`f (${FM.f2} Hz giriş)`, `${FM.f2} ± 1 Hz`, `${S.fm.f2} Hz`],
    ['İlk kapı (kısmi)', 'eksik sayım', 'eksik sayım'],
  ],
  questions: [
    '37 Hz’i ±0,01 Hz çözünürlükle ölçmek için kapı süresi ne olmalıdır? Bunun yerine periyot ölçümü önerip micros() çözünürlüğüyle (4 µs) hatayı hesapla.',
    'sayac neden volatile olmalıdır? Derleyici iyileştirmesinin ana döngüde neye yol açabileceğini açıkla.',
    'noInterrupts() olmadan 4 baytlık sayacın okunması sırasında kesme gelirse hangi hatalı değerler okunabilir?',
    'Mekanik bir anahtarın kenarlarını saymak istesek sıçrama (bounce) yüzünden ne olur? Donanım ve yazılım çözümü öner.',
    'Uno’nun INT0 kesmesiyle sayılabilecek en yüksek frekansı ISR süresine (≈ 5 µs) göre kestir.',
  ],
};

const MAJ_REPORT = {
  aim: 'Üç girişli çoğunluk (oylama) fonksiyonunu doğruluk tablosu ve Karnaugh haritasıyla sadeleştirmek; iki düzeyli NAND–NAND yapısıyla gerçekleştirip sınamak.',
  theory: [
    'Çoğunluk: en az iki giriş 1 ise F = 1; mintermler Σm(3, 5, 6, 7)',
    'Karnaugh haritasında üç ikili grup: F = AB + BC + AC (en sade çarpımlar toplamı)',
    'De Morgan: AB + BC + AC = ((AB)′·(BC)′·(AC)′)′ — iki düzeyli VE–VEYA yapısı NAND–NAND’a dönüşür',
    'NAND evrenseldir: her Boole fonksiyonu yalnız NAND kapılarıyla kurulabilir',
  ],
  design: [
    HDR,
    ['Birinci düzey', '74HC00: (AB)′, (BC)′, (AC)′', 'Üç adet 2 girişli NAND; dördüncü kapının girişleri toprakta'],
    ['İkinci düzey', '74HC10: üç girişli NAND', 'F = ((AB)′(BC)′(AC)′)′'],
    ['Girişler', 'DIP anahtar + 10 kΩ aşağı çekme', 'A, B, C oyları'],
    ['Çıkış', 'Yeşil LED + 330 Ω', 'F = 1: öneri kabul'],
  ],
  procedure: [
    '1. Doğruluk tablosunu doldur ve Karnaugh haritasında grupları çizerek F’yi sadeleştir.',
    '2. 5 V’u aç; DIP anahtarlarıyla ABC = 000 … 111 birleşimlerini sırayla uygula ve LED’i tabloya yaz.',
    '3. Mantık probuyla birinci düzey NAND çıkışlarını her birleşimde ölç; De Morgan dönüşümünü doğrula.',
    '4. Gecikmeyi tartış: her yol iki kapıdan geçer (iki düzeyli mantık).',
    '5. Aynı fonksiyonu tam toplayıcının elde çıkışıyla karşılaştır.',
  ],
  expected: [
    EXP,
    ['F (000…111 sırasıyla)', [0, 1, 2, 3, 4, 5, 6, 7].map((n) => MAJ.f((n >> 2) & 1, (n >> 1) & 1, n & 1)).join(''), S.maj.table],
    ['Kapı sayısı / entegre', '3 × NAND2 + 1 × NAND3 / 2', '2 entegre'],
  ],
  questions: [
    'F’yi çarpımlar toplamı yerine toplamlar çarpımı biçiminde (Karnaugh’ta 0’ları gruplayarak) yaz ve NOR–NOR ile gerçekleştir.',
    'Beş girişli çoğunluk fonksiyonu için kaç çarpım terimi gerekir?',
    'Üçlü yedekli (TMR) sistemlerde çoğunluk kapısı neden kullanılır? Kapının kendisi arızalanırsa ne olur?',
    '74HC10 yerine yalnız 74HC00 kullanılsaydı üç girişli NAND nasıl elde edilirdi? Gecikme nasıl değişir?',
    'Bu devrenin çıkışının tam toplayıcının elde çıkışıyla aynı olmasının nedeni nedir?',
  ],
};

export const META = {
  'Thevenin eşdeğeri ve maksimum güç aktarımı': {
    lvl: 3,
    lesson: 'l14-maxguc',
    desc: `12 V, 1k / 2,2k / 470 Ω’luk ağın Thevenin eşdeğeri açık ve kısa devre ölçümüyle bulunur: V_th = ${fmt(THV.Vth)} V, R_th ≈ ${fmt(THV.Rth, 0)} Ω. R_L = 1,2 kΩ’da yük gücü en büyük (≈ ${fmt(THV.Pmax * 1000, 1)} mW).`,
    report: THV_REPORT,
  },
  'Villard–Greinacher gerilim katlayıcı': {
    lvl: 3,
    lesson: 'l17-kirpici',
    desc: `C1–D1 kenetleyici ve D2–C2 tepe dedektörü 10 V tepe, 1 kHz sinüsü ≈ 2·(V_m − V_D) DC’ye katlar: 100 kΩ yükte ≈ ${fmt(S.dbl.vo, 1)} V ve ≈ ${fmt(DBL.dV * 1000, 0)} mV dalgalanma.`,
    report: DBL_REPORT,
  },
  'Op-amp ağırlıklı toplayıcı: 3 bitlik DAC': {
    lvl: 3,
    lesson: 'l18-toplayici',
    desc: `TL072 evirici toplayıcıda 10k / 20k / 40,2k ağırlıklı girişler ve DIP anahtarlar 3 bitlik DAC oluşturur; ikinci kat işareti çevirir. LSB ≈ ${fmt(SUM.lsb, 2)} V, tam ölçek ≈ ${fmt(SUM.fs, 2)} V.`,
    report: SUM_REPORT,
  },
  'Twin-T çentik süzgeci': {
    lvl: 3,
    lesson: 'l29-suzgec',
    desc: `R = 10 kΩ, C = 15 nF’lık pasif çift T süzgeç f₀ = 1/(2πRC) ≈ ${fmt(TT.f0, 0)} Hz’i söndürür (≈ ${dB(S.tt.g1)}); f₀/4 ve 4f₀’da kazanç ≈ ${fmt(TT.H(TT.f0 / 4), 2)}.`,
    report: TT_REPORT,
  },
  'Ortak kaynaklı MOSFET yükselteç (2N7000)': {
    lvl: 3,
    lesson: 'l17-mosfet',
    desc: `Bölücü kutuplamalı, kaynağı baypaslı 2N7000 yükselteç: I_D ≈ ${fmt(CS.Id * 1000, 2)} mA, V_DS ≈ ${fmt(CS.Vds, 1)} V; 1 kHz’de kazanç ≈ ${fmt(CS.Av, 0)} (baypas açılınca ≈ ${fmt(CS.Av0, 1)}).`,
    report: CS_REPORT,
  },
  'Ters çeviren buck-boost dönüştürücü (5 kHz)': {
    lvl: 3,
    lesson: 'l19-boost',
    desc: `12 V girişli ayrık buck-boost: IRLZ44N, 4,7 mH, 1N5819, 100 µF, 100 Ω yük. V_o = −V_g·D/(1 − D): D = 0,4’te ≈ ${sgn(S.bb.vo40, 1)} V (ideal −8), D = 0,6’da ≈ ${sgn(S.bb.vo60, 1)} V (ideal −18).`,
    report: BB_REPORT,
  },
  'LM317 regülatör: kayıp, verim ve soğutucu': {
    lvl: 3,
    lesson: 'l26-isil',
    desc: `LM317, 240 Ω / 750 Ω ile 12 V’tan ≈ ${fmt(REG.Vo, 2)} V üretir; 22 Ω yükte ≈ ${fmt(REG.Pd, 1)} W ısı, verim ≈ %${fmt(REG.eta * 100, 0)}. Soğutucusuz T_J ≈ ${fmt(REG.Tj0, 0)} °C: gereken soğutucu θ_SA ≤ ${fmt(REG.thSA, 0)} °C/W.`,
    report: REG_REPORT,
  },
  'Güç faktörü düzeltme (RL yük + kondansatör)': {
    lvl: 3,
    lesson: 'l16-pf',
    desc: `12 V / 50 Hz, 47 Ω + 150 mH yükün güç faktörü ≈ ${fmt(PF.a.pf, 2)}; paralel 33 µF ile 0,99’un üzerine çıkar, kaynak akımı ≈ ${fmt(PF.a.I * 1000, 0)} mA’den ≈ ${fmt(PF.b.I * 1000, 0)} mA’e düşer, aktif güç değişmez.`,
    report: PF_REPORT,
  },
  'Histerezisli aç-kapa denetim (Arduino + RC tesis)': {
    lvl: 3,
    lesson: 'l27-geribesleme',
    desc: `Arduino, τ = ${fmt(ONF.tau, 1)} s’lik RC “ısıtıcı” tesisini ${ONF.lo}/${ONF.hi} ADC eşikleriyle aç-kapa sürer: y bant içinde salınır, periyot ≈ ${fmt(S.onf.T * 1000, 0)} ms (sürekli model ${fmt(ONF.T * 1000, 0)} ms, 10 ms örneklemeli model ${fmt(ONF_M.T * 1000, 0)} ms).`,
    report: ONF_REPORT,
  },
  'Birinci derece tesis tanılama: K ve τ': {
    lvl: 3,
    lesson: 'l27-birinci',
    desc: `Arduino, RC tesise 0 → ${ID.u} PWM basamağı uygulayıp cevabı kaydeder: K = Δy/Δu ≈ ${fmt(ID.K, 2)}, τ ≈ ${fmt(ID.tau * 1000, 0)} ms (%63,2 noktası); ölçülen τ ≈ ${fmt(S.id.tau * 1000, 0)} ms.`,
    report: ID_REPORT,
  },
  '1 bitlik tam toplayıcı (74HC86/08/32)': {
    lvl: 3,
    lesson: 'l28-toplayici',
    desc: 'İki XOR, iki VE ve bir VEYA kapısıyla tam toplayıcı: S = A ⊕ B ⊕ Cᵢ, C_o = AB + Cᵢ(A ⊕ B). DIP anahtarlarla 8 birleşimin hepsi LED’lerde sınanır.',
    report: FA_REPORT,
  },
  '4 bitlik Johnson sayıcı (74HC164)': {
    lvl: 3,
    lesson: 'l28-kaydirma',
    desc: `74HC164’ün Q_D çıkışı 74HC04 ile evrilip girişe verilir: 8 durumlu Johnson dizisi (0000 → 1000 → … → 0001). 555 saati ≈ ${fmt(JC.f, 1)} Hz, Q_D ≈ ${fmt(JC.fout, 2)} Hz.`,
    report: JC_REPORT,
  },
  'Arduino ADC: niceleme ve çözünürlük': {
    lvl: 3,
    lesson: 'l31-adc',
    desc: `Potansiyometre gerilimi 10 bitlik ADC ile okunur: LSB = 5 V/1024 ≈ ${fmt(ADC.lsb * 1000, 2)} mV; ham kod ve hesaplanan mV seri monitörde multimetreyle karşılaştırılır (fark ≤ 1 LSB).`,
    report: ADC_REPORT,
  },
  'Kesme ile frekans ölçer (attachInterrupt)': {
    lvl: 3,
    lesson: 'l31-kesme',
    desc: `D2’ye gelen her yükselen kenar INT0 kesmesinde sayılır; 1 s kapı süresi sonunda sayı = frekans. ${FM.f1} Hz ve ${FM.f2} Hz girişler ±1 Hz çözünürlükle ölçülür.`,
    report: FM_REPORT,
  },
  'Karnaugh ile çoğunluk devresi (yalnız NAND)': {
    lvl: 3,
    lesson: 'l19-karnaugh',
    desc: 'Üç oydan en az ikisi 1 ise LED yanar: Karnaugh ile F = AB + BC + AC, De Morgan ile 74HC00 + 74HC10 NAND–NAND yapısı. 8 birleşimin hepsi sınanır.',
    report: MAJ_REPORT,
  },
};

/** Proje adları ve açıklamalarının İngilizcesi (i18n-extra.js'e bağlı) */
const EN_TEXT = {
  'Thevenin eşdeğeri ve maksimum güç aktarımı': [
    'Thevenin equivalent and maximum power transfer',
    `The Thevenin equivalent of a 12 V, 1k / 2.2k / 470 Ω network is found from open- and short-circuit measurements: V_th = ${fe(THV.Vth)} V, R_th ≈ ${fe(THV.Rth, 0)} Ω. Load power peaks at R_L = 1.2 kΩ (≈ ${fe(THV.Pmax * 1000, 1)} mW).`,
  ],
  'Villard–Greinacher gerilim katlayıcı': [
    'Villard–Greinacher voltage doubler',
    `A C1–D1 clamp and a D2–C2 peak detector double a 10 V peak, 1 kHz sine to ≈ 2·(V_m − V_D) DC: ≈ ${fe(S.dbl.vo, 1)} V into 100 kΩ with ≈ ${fe(DBL.dV * 1000, 0)} mV ripple.`,
  ],
  'Op-amp ağırlıklı toplayıcı: 3 bitlik DAC': [
    'Op-amp weighted summer: 3-bit DAC',
    `A TL072 inverting summer with 10k / 20k / 40.2k binary-weighted inputs and DIP switches forms a 3-bit DAC; a second stage restores the sign. LSB ≈ ${fe(SUM.lsb, 2)} V, full scale ≈ ${fe(SUM.fs, 2)} V.`,
  ],
  'Twin-T çentik süzgeci': [
    'Twin-T notch filter',
    `A passive twin-T with R = 10 kΩ, C = 15 nF rejects f₀ = 1/(2πRC) ≈ ${fe(TT.f0, 0)} Hz (≈ ${fe(20 * Math.log10(S.tt.g1), 1)} dB); gain at f₀/4 and 4f₀ is ≈ ${fe(TT.H(TT.f0 / 4), 2)}.`,
  ],
  'Ortak kaynaklı MOSFET yükselteç (2N7000)': [
    'Common-source MOSFET amplifier (2N7000)',
    `Divider-biased 2N7000 amplifier with bypassed source resistor: I_D ≈ ${fe(CS.Id * 1000, 2)} mA, V_DS ≈ ${fe(CS.Vds, 1)} V; gain at 1 kHz ≈ ${fe(CS.Av, 0)} (≈ ${fe(CS.Av0, 1)} with the bypass removed).`,
  ],
  'Ters çeviren buck-boost dönüştürücü (5 kHz)': [
    'Inverting buck-boost converter (5 kHz)',
    `Discrete buck-boost from 12 V: IRLZ44N, 4.7 mH, 1N5819, 100 µF, 100 Ω load. V_o = −V_g·D/(1 − D): ≈ ${fe(S.bb.vo40, 1)} V at D = 0.4 (ideal −8), ≈ ${fe(S.bb.vo60, 1)} V at D = 0.6 (ideal −18).`,
  ],
  'LM317 regülatör: kayıp, verim ve soğutucu': [
    'LM317 regulator: dissipation, efficiency and heatsink',
    `An LM317 with 240 Ω / 750 Ω makes ≈ ${fe(REG.Vo, 2)} V from 12 V; with a 22 Ω load it dissipates ≈ ${fe(REG.Pd, 1)} W at ≈ ${fe(REG.eta * 100, 0)} % efficiency. Without a heatsink T_J ≈ ${fe(REG.Tj0, 0)} °C: a heatsink with θ_SA ≤ ${fe(REG.thSA, 0)} °C/W is needed.`,
  ],
  'Güç faktörü düzeltme (RL yük + kondansatör)': [
    'Power factor correction (RL load + capacitor)',
    `A 47 Ω + 150 mH load on 12 V / 50 Hz has a power factor of ≈ ${fe(PF.a.pf, 2)}; a parallel 33 µF raises it above 0.99 and the source current drops from ≈ ${fe(PF.a.I * 1000, 0)} mA to ≈ ${fe(PF.b.I * 1000, 0)} mA while the real power stays the same.`,
  ],
  'Histerezisli aç-kapa denetim (Arduino + RC tesis)': [
    'Hysteresis on-off control (Arduino + RC plant)',
    `An Arduino drives a τ = ${fe(ONF.tau, 1)} s RC "heater" plant on/off with ${ONF.lo}/${ONF.hi} ADC thresholds: y oscillates inside the band with a period of ≈ ${fe(S.onf.T * 1000, 0)} ms (continuous model ${fe(ONF.T * 1000, 0)} ms, 10 ms sampled model ${fe(ONF_M.T * 1000, 0)} ms).`,
  ],
  'Birinci derece tesis tanılama: K ve τ': [
    'First-order plant identification: K and τ',
    `An Arduino applies a 0 → ${ID.u} PWM step to an RC plant and logs the response: K = Δy/Δu ≈ ${fe(ID.K, 2)}, τ ≈ ${fe(ID.tau * 1000, 0)} ms (63.2 % point); measured τ ≈ ${fe(S.id.tau * 1000, 0)} ms.`,
  ],
  '1 bitlik tam toplayıcı (74HC86/08/32)': [
    '1-bit full adder (74HC86/08/32)',
    'Full adder from two XOR, two AND and one OR gate: S = A ⊕ B ⊕ Cᵢ, C_o = AB + Cᵢ(A ⊕ B). All 8 input combinations are tested on LEDs with DIP switches.',
  ],
  '4 bitlik Johnson sayıcı (74HC164)': [
    '4-bit Johnson counter (74HC164)',
    `The Q_D output of a 74HC164 is inverted by a 74HC04 and fed back to the input: an 8-state Johnson sequence (0000 → 1000 → … → 0001). 555 clock ≈ ${fe(JC.f, 1)} Hz, Q_D ≈ ${fe(JC.fout, 2)} Hz.`,
  ],
  'Arduino ADC: niceleme ve çözünürlük': [
    'Arduino ADC: quantization and resolution',
    `A potentiometer voltage is read by the 10-bit ADC: LSB = 5 V/1024 ≈ ${fe(ADC.lsb * 1000, 2)} mV; the raw code and computed mV on the serial monitor are compared with a multimeter (difference ≤ 1 LSB).`,
  ],
  'Kesme ile frekans ölçer (attachInterrupt)': [
    'Interrupt-driven frequency meter (attachInterrupt)',
    `Every rising edge on D2 is counted in the INT0 interrupt; after a 1 s gate the count equals the frequency. ${FM.f1} Hz and ${FM.f2} Hz inputs are measured with ±1 Hz resolution.`,
  ],
  'Karnaugh ile çoğunluk devresi (yalnız NAND)': [
    'Majority circuit by Karnaugh map (NAND only)',
    'The LED lights when at least two of three votes are 1: Karnaugh gives F = AB + BC + AC, De Morgan turns it into a 74HC00 + 74HC10 NAND–NAND circuit. All 8 combinations are tested.',
  ],
};
export const EN = {};
for (const [name, [en, enDesc]] of Object.entries(EN_TEXT)) {
  EN[name] = en;
  EN[META[name].desc] = enDesc;
}
