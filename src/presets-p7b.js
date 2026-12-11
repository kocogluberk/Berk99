// Proje partisi p7b — projesi olmayan 14 üniversite dersine (seviye 14–17) birer föylü laboratuvar deneyi.
// Kalıp presets-uni-a.js / presets-p6f.js ile aynıdır: tasarım değerleri aşağıdaki sabitlerden kodla hesaplanır,
// UNI_META[ad].report bir lab föyüdür (amaç / kuram / tasarım / yöntem / beklenen sonuç / rapor soruları).
// Föylerdeki "Simülasyon" sütunu P7B_SIM'den gelir; tests/presets-p7b.test.js bu değerleri yeniden ölçüp
// hem kuramla hem föyle karşılaştırır.
// Kuram hesapları simülatördeki parça modellerini (ampermetre 0,01 Ω, voltmetre 10 MΩ, jeneratör 50 Ω,
// osiloskop 1 MΩ / ×10 probta 10 MΩ, trafo sargı dirençleri ve 2 H mıknatıslanma endüktansı, Shockley diyot,
// Ebers–Moll BJT) içerir; böylece kuram ile ölçüm arasındaki fark yalnız sayısal çözümden gelir.
import { table } from './presets-extra.js';
import { DIODE_MODELS, BJT_MODELS, NMOS_MODELS, ledParams } from './parts/semi.js';
import { VT } from './parts/util.js';

const GA = 'Üniversite: analog elektronik ve devre teorisi';
const GP = 'Üniversite: güç elektroniği ve kontrol';

/** Ondalık virgüllü sayı */
export const fmt = (v, d = 2) => v.toFixed(d).replace('.', ',').replace(/^-/, '−');
/** İngilizce metin için ondalık noktalı sayı */
const fe = (v, d = 2) => v.toFixed(d).replace(/^-/, '−');
const par = (a, b) => (a * b) / (a + b);
const bisect = (f, lo, hi) => {
  for (let k = 0; k < 100; k++) {
    const m = (lo + hi) / 2;
    if (f(m) > 0) hi = m;
    else lo = m;
  }
  return (lo + hi) / 2;
};

/** Gerçel doğrusal sistem A·x = b (Gauss eleme) */
function rsolve(A, b) {
  const n = b.length;
  const M = A.map((r, i) => [...r, b[i]]);
  for (let i = 0; i < n; i++) {
    let p = i;
    for (let r = i + 1; r < n; r++) if (Math.abs(M[r][i]) > Math.abs(M[p][i])) p = r;
    [M[i], M[p]] = [M[p], M[i]];
    for (let r = 0; r < n; r++) {
      if (r === i) continue;
      const f = M[r][i] / M[i][i];
      for (let k = i; k <= n; k++) M[r][k] -= f * M[i][k];
    }
  }
  return M.map((r, i) => r[n] / r[i]);
}
/**
 * Düğüm analizi: n bilinmeyen düğüm (1…n, 0 = toprak); dallar [a, b, R], kaynaklar [düğüm, V, R_iç] (Norton'a çevrilir).
 * Dönen dizi [0, V1, …, Vn].
 */
function nodal(n, branches, sources = []) {
  const G = Array.from({ length: n }, () => Array(n).fill(0));
  const I = Array(n).fill(0);
  const stamp = (a, b, g) => {
    if (a) G[a - 1][a - 1] += g;
    if (b) G[b - 1][b - 1] += g;
    if (a && b) {
      G[a - 1][b - 1] -= g;
      G[b - 1][a - 1] -= g;
    }
  };
  for (const [a, b, R] of branches) stamp(a, b, 1 / R);
  for (const [a, V, R] of sources) {
    stamp(a, 0, 1 / R);
    I[a - 1] += V / R;
  }
  return [0, ...rsolve(G, I)];
}

/** Karmaşık sayı yardımcıları ([re, im]) */
const cx = {
  add: (a, b) => [a[0] + b[0], a[1] + b[1]],
  sub: (a, b) => [a[0] - b[0], a[1] - b[1]],
  mul: (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]],
  div: (a, b) => {
    const d = b[0] * b[0] + b[1] * b[1];
    return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d];
  },
  inv: (a) => cx.div([1, 0], a),
  abs: (a) => Math.hypot(a[0], a[1]),
  arg: (a) => Math.atan2(a[1], a[0]),
};
/** Karmaşık doğrusal sistem A·x = b */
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

/** Seri RLC basamak cevabı (C'ye paralel R_p): RK4 ile v_C(t) örnekleri ve aşma / %2 oturma süresi */
export function rlcStep({ V, R, L, C, Rp = Infinity, T = 1, dt = 2e-5 }) {
  const f = (i, v) => [(V - R * i - v) / L, (i - v / Rp) / C];
  let i = 0;
  let v = 0;
  const out = [[0, 0]];
  for (let t = 0; t < T; t += dt) {
    const k1 = f(i, v);
    const k2 = f(i + (dt / 2) * k1[0], v + (dt / 2) * k1[1]);
    const k3 = f(i + (dt / 2) * k2[0], v + (dt / 2) * k2[1]);
    const k4 = f(i + dt * k3[0], v + dt * k3[1]);
    i += (dt / 6) * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]);
    v += (dt / 6) * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]);
    out.push([t + dt, v]);
  }
  return out;
}
/** Basamak cevabından aşma (%) ve %2 oturma süresi */
export function stepMetrics(pts, vf) {
  const max = Math.max(...pts.map((p) => p[1]));
  let ts = 0;
  for (const [t, v] of pts) if (Math.abs(v - vf) > 0.02 * vf) ts = t;
  return { os: Math.max(0, ((max - vf) / vf) * 100), ts };
}

const RA = 0.01; // ampermetre iç direnci
const RV = 1e7; // voltmetre / multimetre iç direnci
const RSW = 1e-3; // kapalı anahtar
const RPS = 0.01; // ayarlı güç kaynağı iç direnci
const RFG = 50; // sinyal jeneratörü çıkış direnci
const RSC = 1e6; // osiloskop girişi (×1 prob)
const RSC10 = 1e7; // ×10 prob

const HDR = ['Büyüklük', 'Değer', 'Nasıl seçildi'];
const EXP = ['Ölçüm', 'Kuram', 'Simülasyon'];
const mA = (i, d = 2) => `${fmt(i * 1000, d)} mA`;
const ms = (t, d = 1) => `${fmt(t * 1000, d)} ms`;

// ======================================================================================
// 1. Wheatstone köprüsü + PT100 (l14-dugum)
/** T → R1 → A → R2 → 0 ; T → R3 → B → R_x → 0 ; A → ampermetre → M → R_g → B */
export const WB = { Vs: 5, R1: 100, R2: 100, R3: 100, Rg: 100, T: 50, alpha: 0.00385 };
WB.Rx = 100 * (1 + WB.alpha * WB.T);
/** Düğümler: 1 = T, 2 = A, 3 = B, 4 = M */
WB.solve = (R3 = WB.R3, Rx = WB.Rx) => {
  const v = nodal(
    4,
    [
      [1, 2, WB.R1],
      [2, 0, WB.R2],
      [1, 3, R3],
      [3, 0, Rx],
      [2, 4, RA],
      [4, 3, WB.Rg],
      [2, 0, RV],
      [3, 0, RV],
    ],
    [[1, WB.Vs, RPS]],
  );
  return { VA: v[2], VB: v[3], Ig: (v[2] - v[4]) / RA };
};
WB.s = WB.solve();
/** Galvanometre kolu yokken (açık devre) köprü çıkışı */
WB.Voc = WB.Vs * (WB.Rx / (WB.R3 + WB.Rx) - WB.R2 / (WB.R1 + WB.R2));

function bridge() {
  const { c, add, W } = table();
  const ps = add('dcsupply', { voltage: WB.Vs }, { x: -14, z: 0 }, 1);
  const g = add('ground', {}, { x: -14, z: 8 });
  const r1 = add('resistor', { resistance: WB.R1, kind: 'metal', tolerance: 1 }, { x: -6, z: -4 }, 1);
  const r2 = add('resistor', { resistance: WB.R2, kind: 'metal', tolerance: 1 }, { x: -6, z: 4 }, 1);
  const r3 = add('resistor', { resistance: WB.R3, kind: 'metal', tolerance: 1 }, { x: 6, z: -4 }, 1);
  const rx = add('resistor', { resistance: Math.round(WB.Rx * 100) / 100, kind: 'metal', tolerance: 1 }, { x: 6, z: 4 }, 1);
  const am = add('ammeter', {}, { x: -2, z: 0 });
  const rg = add('resistor', { resistance: WB.Rg }, { x: 2, z: 0 });
  const va = add('voltmeter', {}, { x: -10, z: 4 });
  const vb = add('voltmeter', {}, { x: 11, z: 1 });
  r1.label = 'R1';
  r2.label = 'R2';
  r3.label = 'R3';
  rx.label = 'PT100 (50 °C)';
  rg.label = 'R_g';
  am.label = 'I_g';
  va.label = 'V_A';
  vb.label = 'V_B';
  W(ps, '−', g, 0, 'black');
  W(ps, '+', r1, 0, 'red');
  W(r1, 0, r3, 0, 'red');
  W(r1, 1, r2, 0, 'orange');
  W(r2, 1, g, 0, 'black');
  W(r3, 1, rx, 0, 'blue');
  W(rx, 1, g, 0, 'black');
  W(r1, 1, am, '+', 'orange');
  W(am, '−', rg, 0, 'yellow');
  W(rg, 1, r3, 1, 'blue');
  W(va, '+', r2, 0, 'orange');
  W(va, '−', g, 0, 'black');
  W(vb, '+', rx, 0, 'blue');
  W(vb, '−', g, 0, 'black');
  return c;
}

// ======================================================================================
// 2. Paralel iki akü: çevre akımları (l14-cevre)
export const BAT = { E1: 12.6, E2: 12.4, r1: 0.47, r2: 1.0, RL: 22 };
BAT.Ra = RPS + BAT.r1 + RA;
BAT.Rb = RPS + BAT.r2 + RA;
BAT.Rl = RSW + RA + BAT.RL;
/** Göz 1: E1 – r1 – r2 – E2 (saat yönü), göz 2: E2 – yük. Dönen: I1 (akü A), I2 − I1 (akü B), I2 (yük) */
BAT.solve = (load = true) => {
  if (!load) {
    const i = (BAT.E1 - BAT.E2) / (BAT.Ra + BAT.Rb);
    return { I1: i, I2: 0, iA: i, iB: -i, iL: 0 };
  }
  const A = [
    [BAT.Ra + BAT.Rb, -BAT.Rb],
    [-BAT.Rb, BAT.Rb + BAT.Rl],
  ];
  const [I1, I2] = rsolve(A, [BAT.E1 - BAT.E2, BAT.E2]);
  return { I1, I2, iA: I1, iB: I2 - I1, iL: I2 };
};
BAT.on = BAT.solve(true);
BAT.off = BAT.solve(false);

function batteries() {
  const { c, add, W } = table();
  const e1 = add('dcsupply', { voltage: BAT.E1 }, { x: -13, z: 1 }, 1);
  const r1 = add('resistor', { resistance: BAT.r1, ratedPower: 2, kind: 'wire' }, { x: -9, z: -6 });
  const a1 = add('ammeter', {}, { x: -5, z: -6 });
  const e2 = add('dcsupply', { voltage: BAT.E2 }, { x: -1, z: 5 }, 1);
  const r2 = add('resistor', { resistance: BAT.r2, ratedPower: 2, kind: 'wire' }, { x: -1, z: -1 }, 1);
  const a2 = add('ammeter', {}, { x: 3, z: -2 }, 1);
  const sw = add('switch', { closed: true }, { x: 7, z: -6 });
  const al = add('ammeter', {}, { x: 11, z: -6 });
  const rl = add('resistor', { resistance: BAT.RL, ratedPower: 10, kind: 'wire' }, { x: 12, z: 1 }, 1);
  const g = add('ground', {}, { x: -7, z: 7 });
  e1.label = 'Akü A (12,6 V)';
  e2.label = 'Akü B (12,4 V)';
  r1.label = 'r_A';
  r2.label = 'r_B';
  a1.label = 'I_A';
  a2.label = 'I_B';
  al.label = 'I_L';
  sw.label = 'Yük anahtarı';
  rl.label = 'R_L';
  W(e1, '−', g, 0, 'black');
  W(e2, '−', g, 0, 'black');
  W(e1, '+', r1, 0, 'red');
  W(r1, 1, a1, '+', 'red');
  W(e2, '+', r2, 1, 'red');
  W(r2, 0, a2, '+', 'red');
  W(a2, '−', a1, '−', 'orange');
  W(a1, '−', sw, 0, 'orange');
  W(sw, 1, al, '+', 'orange');
  W(al, '−', rl, 0, 'yellow');
  W(rl, 1, g, 0, 'black');
  return c;
}

// ======================================================================================
// 3. Süperpozisyonla ADC seviye kaydırıcı (l14-superpozisyon)
/** F (jeneratör) → R1 → N ; +5 V → R2 → N ; N → R3 → 0. ±10 V → 0–5 V: V_N = V_in/4 + 2,5 */
export const LS = { A: 10, f: 100, Vref: 5, R1: 20000, R2: 10000, R3: 20000 };
/** Düğümler: 1 = F, 2 = N, 3 = S (+5 V). Kaynak gerilimleri (vin, vref) ile çözüm */
LS.solve = (vin, vref) => {
  const v = nodal(
    3,
    [
      [1, 2, LS.R1],
      [1, 0, RSC],
      [2, 0, LS.R3],
      [2, 0, RSC],
      [3, 2, LS.R2],
    ],
    [
      [1, vin, RFG],
      [3, vref, RPS],
    ],
  );
  return v[2];
};
LS.a = LS.solve(1, 0); // V_in katkısının kazancı
LS.b = LS.solve(0, LS.Vref); // V_ref katkısı
LS.aIdeal = 1 / LS.R1 / (1 / LS.R1 + 1 / LS.R2 + 1 / LS.R3);
LS.bIdeal = (LS.Vref / LS.R2) / (1 / LS.R1 + 1 / LS.R2 + 1 / LS.R3);
LS.lo = LS.b - LS.A * LS.a;
LS.hi = LS.b + LS.A * LS.a;

function levelShift() {
  const { c, add, W } = table();
  const fg = add('funcgen', { waveform: 'sine', freq: LS.f, amplitude: LS.A }, { x: -13, z: 0 }, 1);
  const g = add('ground', {}, { x: -13, z: 7 });
  const r1 = add('resistor', { resistance: LS.R1, kind: 'metal', tolerance: 1 }, { x: -6, z: -5 });
  const r3 = add('resistor', { resistance: LS.R3, kind: 'metal', tolerance: 1 }, { x: 1, z: 2 }, 1);
  const r2 = add('resistor', { resistance: LS.R2, kind: 'metal', tolerance: 1 }, { x: 7, z: -2 }, 1);
  const ps = add('dcsupply', { voltage: LS.Vref }, { x: 7, z: 5 }, 1);
  const sc = add('scope', { timeDiv: 0.002, vDiv1: 5, vDiv2: 1 }, { x: 13, z: 1 });
  fg.label = 'Sensör sinyali (±10 V)';
  r1.label = 'R1';
  r2.label = 'R2';
  r3.label = 'R3';
  ps.label = 'V_ref';
  W(fg, 'GND', g, 0, 'black');
  W(fg, 'Çıkış', r1, 0, 'yellow');
  W(r1, 1, r3, 0, 'green');
  W(r3, 1, g, 0, 'black');
  W(ps, '+', r2, 1, 'red');
  W(r2, 0, r1, 1, 'green');
  W(ps, '−', g, 0, 'black');
  W(sc, 'CH1', fg, 'Çıkış', 'yellow');
  W(sc, 'CH2', r3, 0, 'green');
  W(sc, 'GND', g, 0, 'black');
  return c;
}

// ======================================================================================
// 4. Bölücü çıkışında yükleme hatası (l14-thevenin)
export const LD = { Vs: 12, R1: 47000, R2: 100000, loads: [10000, 100000, 1000000] };
LD.Vth = (LD.Vs * LD.R2) / (LD.R1 + LD.R2);
LD.Rth = par(LD.R1, LD.R2);
/** Voltmetre (10 MΩ) ile birlikte R_L yükünde okunan gerilim */
LD.V = (RL = Infinity) => {
  const Rl = RL === Infinity ? RV : par(RL, RV);
  return (LD.Vth * Rl) / (LD.Rth + Rl);
};
LD.err = (RL) => (1 - RL / (LD.Rth + RL)) * 100; // ideal ölçerle yükleme hatası (%)
/** İki yük yöntemi: (R_a, V_a), (R_b, V_b) → R_th, V_th */
LD.twoLoad = (Ra, Va, Rb, Vb) => {
  const Rth = (Va - Vb) / (Vb / Rb - Va / Ra);
  return { Rth, Vth: Va * (1 + Rth / Ra) };
};

function loading() {
  const { c, add, W } = table();
  const ps = add('dcsupply', { voltage: LD.Vs }, { x: -13, z: 0 }, 1);
  const g = add('ground', {}, { x: -8, z: 7 });
  const r1 = add('resistor', { resistance: LD.R1, kind: 'metal', tolerance: 1 }, { x: -8, z: -5 });
  const r2 = add('resistor', { resistance: LD.R2, kind: 'metal', tolerance: 1 }, { x: -3, z: 2 }, 1);
  const vm = add('voltmeter', {}, { x: 14, z: -1 });
  r1.label = 'R1';
  r2.label = 'R2';
  vm.label = 'V_çıkış';
  W(ps, '+', r1, 0, 'red');
  W(r1, 1, r2, 0, 'orange');
  W(r2, 1, g, 0, 'black');
  W(ps, '−', g, 0, 'black');
  let prev = null;
  LD.loads.forEach((R, i) => {
    const x = 2 + 4 * i;
    const sw = add('switch', { closed: false }, { x, z: -5 });
    const rl = add('resistor', { resistance: R, kind: 'metal', tolerance: 1 }, { x, z: 2 }, 1);
    const nm = R >= 1e6 ? `${R / 1e6} MΩ` : `${R / 1000} kΩ`;
    sw.label = `S${i + 1} (${nm})`;
    rl.label = `R_L${i + 1} (${nm})`;
    W(sw, 1, rl, 0, 'yellow');
    W(rl, 1, g, 0, 'black');
    if (prev) W(prev, 0, sw, 0, 'orange');
    else W(r1, 1, sw, 0, 'orange');
    prev = sw;
  });
  W(vm, '+', prev, 0, 'orange');
  W(vm, '−', g, 0, 'black');
  return c;
}

// ======================================================================================
// 5. Araç tavan lambası gecikmesi (l15-rc)
export const DL = { Vs: 12, Rc: 1000, Rd: 100000, C: 47e-6, Rled: 470, mos: '2N7000' };
DL.Vth = NMOS_MODELS[DL.mos].vth;
DL.Rp = par(DL.Rd, RV); // deşarj direnci: R_d ∥ voltmetre
DL.tau = DL.Rp * DL.C;
DL.V0 = (DL.Vs * DL.Rp) / (DL.Rp + DL.Rc + RSW + RPS);
DL.tOff = DL.tau * Math.log(DL.V0 / DL.Vth);
DL.tauCh = par(DL.Rc + RSW + RPS, DL.Rp) * DL.C; // kapı açıkken dolma zaman sabiti
{
  const lp = ledParams('white');
  // tam iletimde LED akımı: V_s = V_LED(I) + I·(R + R_A) (MOSFET triyot bölgesinde, V_DS ≈ 0)
  DL.Iled = bisect((i) => lp.nVt * Math.log(i / lp.Is + 1) + i * (DL.Rled + RA) - DL.Vs, 1e-6, 0.05);
}

function domeLight() {
  const { c, add, W } = table();
  const ps = add('dcsupply', { voltage: DL.Vs }, { x: -13, z: 0 }, 1);
  const g = add('ground', {}, { x: -10, z: 8 });
  const sw = add('switch', { closed: true }, { x: -9, z: -6 });
  const rc = add('resistor', { resistance: DL.Rc }, { x: -5, z: -6 });
  const cap = add('electrolytic', { capacitance: DL.C * 1e6, ratedVoltage: 25 }, { x: -2, z: 3 }, 1);
  const rd = add('resistor', { resistance: DL.Rd }, { x: 2, z: 3 }, 1);
  const vm = add('voltmeter', {}, { x: -6, z: 4 });
  const q = add('nmos', { model: DL.mos, vth: DL.Vth, k: NMOS_MODELS[DL.mos].k }, { x: 6, z: 4 });
  const led = add('led', { color: 'white' }, { x: 8, z: -7 }, 1);
  const rl = add('resistor', { resistance: DL.Rled }, { x: 12, z: -4 }, 1);
  const am = add('ammeter', {}, { x: 12, z: 2 }, 1);
  sw.label = 'Kapı anahtarı';
  rc.label = 'R_c';
  cap.label = 'C';
  rd.label = 'R_d';
  vm.label = 'V_C';
  q.label = 'Q (2N7000)';
  led.label = 'Tavan LED';
  rl.label = 'R_LED';
  am.label = 'I_LED';
  W(ps, '−', g, 0, 'black');
  W(ps, '+', sw, 0, 'red');
  W(sw, 1, rc, 0, 'red');
  W(rc, 1, cap, '+', 'orange');
  W(cap, '−', g, 0, 'black');
  W(rd, 0, cap, '+', 'orange');
  W(rd, 1, g, 0, 'black');
  W(vm, '+', cap, '+', 'orange');
  W(vm, '−', g, 0, 'black');
  W(q, 'Gate', cap, '+', 'orange');
  W(q, 'Source', g, 0, 'black');
  W(ps, '+', led, 'Anot', 'red');
  W(led, 'Katot', rl, 0, 'yellow');
  W(rl, 1, am, '+', 'yellow');
  W(am, '−', q, 'Drain', 'yellow');
  return c;
}

// ======================================================================================
// 6. Solenoit sürücü: RL yükselişi ve serbest geçiş (l15-rl)
export const SOL = { Vs: 12, L: 2, rL: 20, Rf: 47, diode: '1N4007' };
SOL.Ron = SOL.rL + RA + RSW + RPS;
SOL.Iinf = SOL.Vs / SOL.Ron;
SOL.tauOn = SOL.L / SOL.Ron;
/** Kesimden sonra bobin akımı diyot (+ R_f) üzerinden söner: L·di/dt = −(r_L + R_A + R_f)·i − V_D(i) */
SOL.decay = (Rf) => {
  const p = DIODE_MODELS[SOL.diode].p;
  const vd = (i) => p.nVt * Math.log(i / p.Is + 1);
  const R = SOL.rL + RA + Rf;
  const dt = 1e-5;
  let i = SOL.Iinf;
  let t = 0;
  const target = SOL.Iinf * Math.exp(-1);
  while (i > target) {
    const f = (x) => -(R * x + vd(x)) / SOL.L;
    const k1 = f(i);
    const k2 = f(i + (dt / 2) * k1);
    const k3 = f(i + (dt / 2) * k2);
    const k4 = f(i + dt * k3);
    i += (dt / 6) * (k1 + 2 * k2 + 2 * k3 + k4);
    t += dt;
  }
  return { t63: t, Vpk: -(SOL.Iinf * Rf + vd(SOL.Iinf)), tauR: SOL.L / R };
};
SOL.slow = SOL.decay(RSW);
SOL.fast = SOL.decay(SOL.Rf);

function solenoid() {
  const { c, add, W } = table();
  const ps = add('dcsupply', { voltage: SOL.Vs }, { x: -13, z: 0 }, 1);
  const g = add('ground', {}, { x: 3, z: 8 });
  const sw = add('switch', { closed: false }, { x: -8, z: -6 });
  const am = add('ammeter', {}, { x: -2, z: -1 }, 1);
  const L = add('inductor', { inductance: SOL.L * 1000, resistance: SOL.rL }, { x: -2, z: 4 }, 1);
  const d = add('diode', { model: SOL.diode }, { x: 5, z: -6 });
  const rf = add('resistor', { resistance: SOL.Rf, ratedPower: 5, kind: 'wire' }, { x: 8, z: 1 }, 1);
  const sb = add('switch', { closed: true }, { x: 12, z: 1 }, 1);
  const sc = add('scope', { timeDiv: 0.05, vDiv1: 10, vDiv2: 2 }, { x: -9, z: 5 });
  sw.label = 'Sürücü anahtarı';
  am.label = 'I_bobin';
  L.label = 'Solenoit (2 H, 20 Ω)';
  d.label = 'D (serbest geçiş)';
  rf.label = 'R_f';
  sb.label = 'R_f köprüsü (yavaş)';
  W(ps, '−', g, 0, 'black');
  W(ps, '+', sw, 0, 'red');
  W(sw, 1, am, '+', 'orange');
  W(am, '−', L, 0, 'orange');
  W(L, 1, g, 0, 'black');
  W(d, 'Katot', sw, 1, 'orange');
  W(d, 'Anot', rf, 0, 'blue');
  W(rf, 1, g, 0, 'black');
  W(sb, 0, rf, 0, 'blue');
  W(sb, 1, rf, 1, 'black');
  W(sc, 'CH1', sw, 1, 'yellow');
  W(sc, 'GND', g, 0, 'black');
  return c;
}

// ======================================================================================
// 7. Sönümlü salınımdan bobin ölçümü (l15-rlc)
export const RD = { V: 5, L: 10, rL: 56, C: 22e-6 };
RD.R = RD.rL + RSW + RPS; // devredeki toplam seri direnç
RD.Rp = RSC10; // ×10 prob C'ye paralel
{
  // s² + s·(R/L + 1/(R_p·C)) + (1 + R/R_p)/(L·C) = 0
  const b = RD.R / RD.L + 1 / (RD.Rp * RD.C);
  const c0 = (1 + RD.R / RD.Rp) / (RD.L * RD.C);
  RD.alpha = b / 2;
  RD.w0 = Math.sqrt(c0);
  RD.wd = Math.sqrt(c0 - RD.alpha ** 2);
  RD.fd = RD.wd / (2 * Math.PI);
  RD.Td = 1 / RD.fd;
  RD.delta = RD.alpha * RD.Td; // logaritmik azalma
  RD.Q = RD.w0 / (2 * RD.alpha);
  RD.vf = (RD.V * RD.Rp) / (RD.Rp + RD.R);
}
/** Ölçülen T_d ve Δ'dan L ve R (R_p ihmal) */
RD.fromMeas = (Td, delta) => {
  const a = delta / Td;
  const wd = (2 * Math.PI) / Td;
  const L = 1 / ((wd * wd + a * a) * RD.C);
  return { L, R: 2 * a * L, alpha: a };
};

function ringdown() {
  const { c, add, W } = table();
  const ps = add('dcsupply', { voltage: RD.V }, { x: -13, z: 0 }, 1);
  const g = add('ground', {}, { x: -13, z: 8 });
  const sw = add('switch', { closed: false }, { x: -8, z: -6 });
  const L = add('inductor', { inductance: RD.L * 1000, resistance: RD.rL }, { x: -1, z: -6 });
  const cap = add('capacitor', { capacitance: RD.C * 1e6, kind: 'film', ratedVoltage: 63, tolerance: 5 }, { x: 5, z: 1 }, 1);
  const sc = add('scope', { timeDiv: 0.1, vDiv1: 2, vDiv2: 2, probe1: 10, probe2: 10 }, { x: 11, z: 1 });
  sw.label = 'Basamak anahtarı';
  L.label = 'Bilinmeyen bobin';
  cap.label = 'C (22 µF, %5)';
  W(ps, '−', g, 0, 'black');
  W(ps, '+', sw, 0, 'red');
  W(sw, 1, L, 0, 'red');
  W(L, 1, cap, 0, 'orange');
  W(cap, 1, g, 0, 'black');
  W(sc, 'CH2', cap, 0, 'green');
  W(sc, 'GND', g, 0, 'black');
  return c;
}

// ======================================================================================
// 8. Kritik sönüm tasarımı (l15-sonum)
export const CD = { V: 5, L: 10, rL: 1, C: 10e-6, Rs: [200, 2000, 10000] };
CD.Rc = 2 * Math.sqrt(CD.L / CD.C); // kritik toplam direnç
CD.w0 = 1 / Math.sqrt(CD.L * CD.C);
CD.zeta = (R) => (R + CD.rL + RSW + RPS) / CD.Rc;
CD.vf = (R) => (CD.V * RSC10) / (RSC10 + R + CD.rL + RSW + RPS);
CD.m = Object.fromEntries(
  CD.Rs.map((R) => {
    const pts = rlcStep({ V: CD.V, R: R + CD.rL + RSW + RPS, L: CD.L, C: CD.C, Rp: RSC10, T: 1.5 });
    return [R, stepMetrics(pts, CD.vf(R))];
  }),
);

function damping() {
  const { c, add, W } = table();
  const ps = add('dcsupply', { voltage: CD.V }, { x: -13, z: 0 }, 1);
  const g = add('ground', {}, { x: -13, z: 8 });
  const sw = add('switch', { closed: false }, { x: -8, z: -6 });
  const r = add('resistor', { resistance: CD.Rs[1], kind: 'metal', tolerance: 1 }, { x: -3, z: -6 });
  const L = add('inductor', { inductance: CD.L * 1000, resistance: CD.rL }, { x: 3, z: -6 });
  const cap = add('capacitor', { capacitance: CD.C * 1e6, kind: 'film', ratedVoltage: 63, tolerance: 5 }, { x: 7, z: 1 }, 1);
  const sc = add('scope', { timeDiv: 0.05, vDiv1: 2, vDiv2: 2, probe1: 10, probe2: 10 }, { x: 12, z: 6 });
  sw.label = 'Basamak anahtarı';
  r.label = 'R (sönüm)';
  L.label = 'L (10 H)';
  cap.label = 'C (10 µF)';
  W(ps, '−', g, 0, 'black');
  W(ps, '+', sw, 0, 'red');
  W(sw, 1, r, 0, 'red');
  W(r, 1, L, 0, 'orange');
  W(L, 1, cap, 0, 'orange');
  W(cap, 1, g, 0, 'black');
  W(sc, 'CH1', sw, 1, 'yellow');
  W(sc, 'CH2', cap, 0, 'green');
  W(sc, 'GND', g, 0, 'black');
  return c;
}

// ======================================================================================
// 9. Laplace ile iki katlı RC süzgeç (l15-laplace)
export const LP = { V: 10, R1: 10000, C1: 10e-6, R2: 10000, C2: 10e-6, ts: [0.05, 0.1, 0.3, 0.6] };
{
  const a = LP.R1 * LP.C1 * LP.R2 * LP.C2;
  const b = LP.R1 * LP.C1 + LP.R2 * LP.C2 + LP.R1 * LP.C2;
  const d = Math.sqrt(b * b - 4 * a);
  LP.a = a;
  LP.b = b;
  LP.p1 = (-b + d) / (2 * a); // yavaş kutup
  LP.p2 = (-b - d) / (2 * a); // hızlı kutup
  LP.k1 = LP.p2 / (LP.p1 - LP.p2);
  LP.k2 = LP.p1 / (LP.p2 - LP.p1);
}
LP.v2 = (t) => LP.V * (1 + LP.k1 * Math.exp(LP.p1 * t) + LP.k2 * Math.exp(LP.p2 * t));
/** v1 = V2(s)·(1 + sR2C2) → aynı kutuplar, farklı artıklar */
LP.v1 = (t) => {
  const r = (p) => (1 + p * LP.R2 * LP.C2) / (LP.a * p);
  return LP.V * (1 + (r(LP.p1) / (LP.p1 - LP.p2)) * Math.exp(LP.p1 * t) + (r(LP.p2) / (LP.p2 - LP.p1)) * Math.exp(LP.p2 * t));
};
LP.t63 = bisect((t) => LP.v2(t) - 0.632 * LP.V, 0, 2);

function ladder() {
  const { c, add, W } = table();
  const ps = add('dcsupply', { voltage: LP.V }, { x: -13, z: 0 }, 1);
  const g = add('ground', {}, { x: -13, z: 8 });
  const sw = add('switch', { closed: false }, { x: -8, z: -6 });
  const r1 = add('resistor', { resistance: LP.R1, kind: 'metal', tolerance: 1 }, { x: -3, z: -6 });
  const c1 = add('capacitor', { capacitance: LP.C1 * 1e6, kind: 'film', ratedVoltage: 63, tolerance: 5 }, { x: 0, z: 2 }, 1);
  const r2 = add('resistor', { resistance: LP.R2, kind: 'metal', tolerance: 1 }, { x: 4, z: -6 });
  const c2 = add('capacitor', { capacitance: LP.C2 * 1e6, kind: 'film', ratedVoltage: 63, tolerance: 5 }, { x: 8, z: 2 }, 1);
  const v1 = add('voltmeter', {}, { x: -4, z: 3 });
  const v2 = add('voltmeter', {}, { x: 13, z: 2 });
  sw.label = 'Basamak anahtarı';
  r1.label = 'R1';
  c1.label = 'C1';
  r2.label = 'R2';
  c2.label = 'C2';
  v1.label = 'v₁';
  v2.label = 'v₂ (çıkış)';
  W(ps, '−', g, 0, 'black');
  W(ps, '+', sw, 0, 'red');
  W(sw, 1, r1, 0, 'red');
  W(r1, 1, c1, 0, 'orange');
  W(c1, 1, g, 0, 'black');
  W(r1, 1, r2, 0, 'orange');
  W(r2, 1, c2, 0, 'green');
  W(c2, 1, g, 0, 'black');
  W(v1, '+', c1, 0, 'orange');
  W(v1, '−', g, 0, 'black');
  W(v2, '+', c2, 0, 'green');
  W(v2, '−', g, 0, 'black');
  return c;
}

// ======================================================================================
// 10. Fazörle RC faz kaydırma ağı (l16-fazor)
export const PS = { A: 10, R: 10000, C: 10e-9 };
PS.f0 = 1 / (2 * Math.PI * Math.sqrt(6) * PS.R * PS.C);
PS.fset = Math.round(PS.f0);
/** Düğümler: 1 = F (jeneratör), 2, 3, 4 = çıkış. Dönen: çıkış/giriş(F) fazörü */
PS.H = (f) => {
  const w = 2 * Math.PI * f;
  const yc = [0, w * PS.C];
  const gR = [1 / PS.R, 0];
  const gS = [1 / RSC, 0];
  const Z = [0, 0];
  const A = [
    [cx.add(cx.add([1 / RFG, 0], gS), yc), cx.sub(Z, yc), Z, Z],
    [cx.sub(Z, yc), cx.add(cx.add(yc, yc), gR), cx.sub(Z, yc), Z],
    [Z, cx.sub(Z, yc), cx.add(cx.add(yc, yc), gR), cx.sub(Z, yc)],
    [Z, Z, cx.sub(Z, yc), cx.add(cx.add(yc, gR), gS)],
  ];
  const v = csolve(A, [[1 / RFG, 0], Z, Z, Z]);
  return cx.div(v[3], v[0]);
};
PS.g = (f) => cx.abs(PS.H(f));
PS.ph = (f) => (cx.arg(PS.H(f)) * 180) / Math.PI;

function phaseShift() {
  const { c, add, W } = table();
  const fg = add('funcgen', { waveform: 'sine', freq: PS.fset, amplitude: PS.A }, { x: -13, z: 0 }, 1);
  const g = add('ground', {}, { x: -13, z: 7 });
  const cs = [];
  const rs = [];
  for (let k = 0; k < 3; k++) {
    cs.push(add('capacitor', { capacitance: PS.C * 1e6, kind: 'film', ratedVoltage: 63, tolerance: 5 }, { x: -8 + 7 * k, z: -5 }));
    rs.push(add('resistor', { resistance: PS.R, kind: 'metal', tolerance: 1 }, { x: -4 + 7 * k, z: 2 }, 1));
    cs[k].label = `C${k + 1}`;
    rs[k].label = `R${k + 1}`;
  }
  const sc = add('scope', { timeDiv: 0.0005, vDiv1: 5, vDiv2: 0.2 }, { x: 13, z: 6 });
  fg.label = 'Jeneratör (10 V tepe)';
  W(fg, 'GND', g, 0, 'black');
  W(fg, 'Çıkış', cs[0], 0, 'yellow');
  for (let k = 0; k < 3; k++) {
    W(cs[k], 1, rs[k], 0, 'orange');
    W(rs[k], 1, g, 0, 'black');
    if (k < 2) W(cs[k], 1, cs[k + 1], 0, 'orange');
  }
  W(sc, 'CH1', fg, 'Çıkış', 'yellow');
  W(sc, 'CH2', rs[2], 0, 'green');
  W(sc, 'GND', g, 0, 'black');
  return c;
}

// ======================================================================================
// 11. Üç voltmetre yöntemi (l16-guc)
export const TV = { V: 12, f: 50, Rint: 0.2, R: 10, L: 0.1, rL: 15 };
{
  const w = 2 * TV.f * Math.PI;
  const Zc = [TV.rL, w * TV.L];
  const Zt = cx.add([TV.Rint + TV.R, 0], Zc);
  const I = cx.div([TV.V, 0], Zt);
  TV.I = cx.abs(I);
  TV.Vt = cx.abs(cx.mul(I, cx.add([TV.R, 0], Zc))); // kaynak uçlarındaki gerilim
  TV.VR = TV.I * TV.R;
  TV.VZ = TV.I * cx.abs(Zc);
  TV.P = TV.I ** 2 * TV.rL;
  TV.Q = TV.I ** 2 * w * TV.L;
  TV.S = TV.VZ * TV.I;
  TV.pf = TV.P / TV.S;
  TV.phi = (Math.atan2(w * TV.L, TV.rL) * 180) / Math.PI;
}
/** Üç voltmetre formülü */
TV.power = (V, VR, VZ) => (V * V - VR * VR - VZ * VZ) / (2 * TV.R);

function threeVolt() {
  const { c, add, W } = table();
  const ac = add('acsource', { vrms: TV.V, freq: TV.f }, { x: -13, z: 0 }, 1);
  const g = add('ground', {}, { x: -13, z: 8 });
  const r = add('resistor', { resistance: TV.R, ratedPower: 2, kind: 'metal', tolerance: 1 }, { x: -4, z: -6 });
  const L = add('inductor', { inductance: TV.L * 1000, resistance: TV.rL }, { x: 5, z: 1 }, 1);
  const mv = add('multimeter', { mode: 'vac' }, { x: -7, z: 4 });
  const mr = add('multimeter', { mode: 'vac' }, { x: 1, z: -9 });
  const mz = add('multimeter', { mode: 'vac' }, { x: 11, z: 1 });
  ac.label = 'AC 12 V / 50 Hz';
  r.label = 'R (10 Ω, ölçü)';
  L.label = 'Bobin (yük)';
  mv.label = 'V';
  mr.label = 'V_R';
  mz.label = 'V_Z';
  W(ac, 'N', g, 0, 'black');
  W(ac, 'L', r, 0, 'red');
  W(r, 1, L, 0, 'orange');
  W(L, 1, ac, 'N', 'blue');
  W(mv, 0, ac, 'L', 'red');
  W(mv, 1, ac, 'N', 'black');
  W(mr, 0, r, 0, 'red');
  W(mr, 1, r, 1, 'black');
  W(mz, 0, L, 0, 'red');
  W(mz, 1, L, 1, 'black');
  return c;
}

// ======================================================================================
// 12. Trafo ile hoparlör empedans uydurma (l16-trafo)
export const TR = { A: 10, f: 1000, Ro: 750, RL: 8, Lm: 2, Rp: 0.5, Rs: 0.2, ratios: [1, 0.5, 0.1] };
TR.Rsrc = TR.Ro + RFG;
TR.calc = (k) => {
  const w = 2 * Math.PI * TR.f;
  const Rsec = par(TR.RL, RV) + TR.Rs;
  const Zr = [Rsec / (k * k), 0]; // yansıyan yük
  const Zm = [0, w * TR.Lm];
  const Zp = cx.inv(cx.add(cx.inv(Zr), cx.inv(Zm)));
  const Zin = cx.add([TR.Rsrc + TR.Rp, 0], Zp);
  const Vpi = cx.div(cx.mul([TR.A, 0], Zp), Zin);
  const VL = (cx.abs(Vpi) * k * par(TR.RL, RV)) / Rsec;
  const Vp = cx.abs(cx.div(cx.mul([TR.A, 0], cx.add([TR.Rp, 0], Zp)), Zin)); // primer uçları (tepe)
  return { VL: VL / Math.SQRT2, P: (VL * VL) / 2 / TR.RL, Vp: Vp / Math.SQRT2, Zin: TR.RL / (k * k) };
};
TR.kopt = Math.sqrt(TR.RL / TR.Rsrc);
TR.Pmax = (TR.A / Math.SQRT2) ** 2 / (4 * TR.Rsrc);
TR.r = Object.fromEntries(TR.ratios.map((k) => [k, TR.calc(k)]));

function trafo() {
  const { c, add, W } = table();
  const fg = add('funcgen', { waveform: 'sine', freq: TR.f, amplitude: TR.A }, { x: -13, z: 0 }, 1);
  const g = add('ground', {}, { x: -13, z: 7 });
  const ro = add('resistor', { resistance: TR.Ro, kind: 'metal', tolerance: 1 }, { x: -7, z: -5 });
  const t = add('transformer', { ratio: 0.1 }, { x: 0, z: 0 });
  const sp = add('resistor', { resistance: TR.RL, ratedPower: 1 }, { x: 6, z: 1 }, 1);
  const ml = add('multimeter', { mode: 'vac' }, { x: 11, z: 1 });
  const mp = add('multimeter', { mode: 'vac' }, { x: -5, z: 5 });
  fg.label = 'Yükselteç çıkışı (10 V tepe)';
  ro.label = 'R_o (çıkış direnci)';
  t.label = 'T (N_s/N_p)';
  sp.label = 'Hoparlör (8 Ω)';
  ml.label = 'V_L';
  mp.label = 'V_P';
  W(fg, 'GND', g, 0, 'black');
  W(fg, 'Çıkış', ro, 0, 'yellow');
  W(ro, 1, t, 'Primer 1', 'yellow');
  W(t, 'Primer 2', g, 0, 'black');
  W(t, 'Sekonder 1', sp, 0, 'green');
  W(sp, 1, t, 'Sekonder 2', 'blue');
  W(t, 'Sekonder 2', g, 0, 'black');
  W(ml, 0, sp, 0, 'green');
  W(ml, 1, sp, 1, 'black');
  W(mp, 0, t, 'Primer 1', 'yellow');
  W(mp, 1, t, 'Primer 2', 'black');
  return c;
}

// ======================================================================================
// 13. 1N4148 I–V karakterizasyonu (l17-diyot)
export const DI = { Vs: 5, Rs: [47000, 4700, 470], model: '1N4148' };
DI.p = DIODE_MODELS[DI.model].p;
DI.n = DI.p.nVt / VT;
DI.Is = DI.p.Is;
/** Yük doğrusu + Shockley: V_s = V_D + I·(R + R_A + R_iç), voltmetre paralel */
DI.op = (R) => {
  const Rt = R + RA + RPS;
  const V = bisect((v) => DI.Is * (Math.exp(v / DI.p.nVt) - 1) + 1e-12 * v + v / RV - (DI.Vs - v) / Rt, 0, 1);
  return { V, I: (DI.Vs - V) / Rt - V / RV };
};
DI.pts = DI.Rs.map((R) => DI.op(R));
DI.slope = DI.n * VT * Math.log(10); // V/dekad
DI.rd = (I) => (DI.n * VT) / I;

function diodeIv() {
  const { c, add, W } = table();
  const ps = add('dcsupply', { voltage: DI.Vs }, { x: -12, z: 0 }, 1);
  const g = add('ground', {}, { x: -12, z: 7 });
  const am = add('ammeter', {}, { x: -7, z: -6 });
  const r = add('resistor', { resistance: DI.Rs[1], kind: 'metal', tolerance: 1 }, { x: -1, z: -6 });
  const d = add('diode', { model: DI.model }, { x: 4, z: 1 }, 1);
  const vm = add('voltmeter', {}, { x: 9, z: 1 });
  am.label = 'I_D';
  r.label = 'R_s';
  d.label = 'D (1N4148)';
  vm.label = 'V_D';
  W(ps, '−', g, 0, 'black');
  W(ps, '+', am, '+', 'red');
  W(am, '−', r, 0, 'red');
  W(r, 1, d, 'Anot', 'orange');
  W(d, 'Katot', g, 0, 'black');
  W(vm, '+', d, 'Anot', 'orange');
  W(vm, '−', g, 0, 'black');
  return c;
}

// ======================================================================================
// 14. BJT sabit akımlı LED sürücü (l17-bjt-kutup)
export const BJ = { Vcc: 12, R1: 10000, R2: 3300, RE: 100, n: 3, color: 'red' };
BJ.Vbb = (BJ.Vcc * BJ.R2) / (BJ.R1 + BJ.R2);
BJ.Rbb = par(BJ.R1, BJ.R2);
/** Ebers–Moll ileri aktif: V_BB = I_B·R_BB + V_BE + I_E·R_E, I_C = I_S·e^(V_BE/V_T) */
BJ.q = (model = 'BC547', nLed = BJ.n) => {
  const P = BJT_MODELS.npn[model];
  const vbe = bisect((v) => {
    const ic = P.Is * (Math.exp(v / VT) - 1);
    const ib = ic / P.bf;
    return ib * BJ.Rbb + v + (ic + ib) * BJ.RE - BJ.Vbb;
  }, 0.3, 0.9);
  const Ic = P.Is * (Math.exp(vbe / VT) - 1);
  const lp = ledParams(BJ.color);
  const vled = lp.nVt * Math.log(Ic / lp.Is + 1);
  const VE = Ic * (1 + 1 / P.bf) * BJ.RE;
  return { Ic, vbe, VE, Vce: BJ.Vcc - nLed * vled - Ic * RA - VE, bf: P.bf, vled };
};
BJ.ideal = (BJ.Vbb - 0.7) / BJ.RE; // R_BB ihmal, V_BE = 0,7 V
BJ.a = BJ.q('BC547', 3);
BJ.b = BJ.q('BC547', 2);
BJ.c = BJ.q('2N2222', 3);

function ledDriver() {
  const { c, add, W } = table();
  const ps = add('dcsupply', { voltage: BJ.Vcc }, { x: -14, z: 0 }, 1);
  const g = add('ground', {}, { x: -14, z: 8 });
  const r1 = add('resistor', { resistance: BJ.R1 }, { x: -9, z: -4 }, 1);
  const r2 = add('resistor', { resistance: BJ.R2 }, { x: -9, z: 4 }, 1);
  const q = add('npn', { model: 'BC547' }, { x: -3, z: 0 });
  const re = add('resistor', { resistance: BJ.RE }, { x: -3, z: 6 }, 1);
  const leds = [0, 1, 2].map((k) => add('led', { color: BJ.color }, { x: 1 + 4 * k, z: -7 }));
  const sw = add('switch', { closed: false }, { x: 9, z: -3 });
  const am = add('ammeter', {}, { x: 4, z: -2 }, 1);
  const vm = add('voltmeter', {}, { x: 4, z: 4 });
  r1.label = 'R1';
  r2.label = 'R2';
  q.label = 'Q (BC547)';
  re.label = 'R_E';
  leds.forEach((l, k) => (l.label = `LED${k + 1}`));
  sw.label = 'LED3 köprüsü';
  am.label = 'I_C';
  vm.label = 'V_CE';
  W(ps, '−', g, 0, 'black');
  W(ps, '+', leds[0], 'Anot', 'red');
  W(leds[0], 'Katot', leds[1], 'Anot', 'orange');
  W(leds[1], 'Katot', leds[2], 'Anot', 'orange');
  W(leds[2], 'Katot', am, '+', 'yellow');
  W(sw, 0, leds[2], 'Anot', 'orange');
  W(sw, 1, leds[2], 'Katot', 'yellow');
  W(am, '−', q, 'C', 'yellow');
  W(q, 'E', re, 0, 'green');
  W(re, 1, g, 0, 'black');
  W(ps, '+', r1, 0, 'red');
  W(r1, 1, q, 'B', 'blue');
  W(r2, 0, q, 'B', 'blue');
  W(r2, 1, g, 0, 'black');
  W(vm, '+', q, 'C', 'yellow');
  W(vm, '−', q, 'E', 'green');
  return c;
}

// ======================================================================================
export const PROJECTS = [
  { group: GA, name: 'Wheatstone köprüsüyle PT100 ölçümü: düğüm analizi', build: bridge },
  { group: GA, name: 'Paralel iki akü: çevre akımlarıyla akım paylaşımı', build: batteries },
  { group: GA, name: 'Süperpozisyonla ADC seviye kaydırıcı (±10 V → 0–5 V)', build: levelShift },
  { group: GA, name: 'Bölücü çıkışında yükleme hatası: Thevenin ile iki yük yöntemi', build: loading },
  { group: GA, name: 'Araç tavan lambası gecikmesi: RC deşarjı ve MOSFET eşiği', build: domeLight },
  { group: GP, name: 'Solenoit sürücü: RL akım yükselişi ve serbest geçiş diyotu', build: solenoid },
  { group: GA, name: 'Sönümlü salınımdan bobin ölçümü: L ve sargı direnci', build: ringdown },
  { group: GA, name: 'Kritik sönüm tasarımı: aşmasız en hızlı oturma', build: damping },
  { group: GA, name: 'Laplace ile iki katlı RC süzgeç: kutuplar ve kısmi kesirler', build: ladder },
  { group: GA, name: 'Fazörle RC faz kaydırma ağı: 180° ve 1/29', build: phaseShift },
  { group: GP, name: 'Üç voltmetre yöntemiyle bobinin aktif gücü', build: threeVolt },
  { group: GA, name: 'Trafo ile hoparlör empedans uydurma (800 Ω → 8 Ω)', build: trafo },
  { group: GA, name: '1N4148 I–V karakterizasyonu: I_S, n ve dinamik direnç', build: diodeIv },
  { group: GA, name: 'BJT sabit akımlı LED sürücü: β’dan bağımsız Q noktası', build: ledDriver },
];

// ======================================================================================
// laboratuvar föyleri

/** Simülasyonda ölçülen değerler (tests/presets-p7b.test.js bunları yeniden ölçüp doğrular). */
export const P7B_SIM = {
  wb: { va: 2.553, vb: 2.661, ig: -1.074 }, // V, V, mA
  bat: { ia: 510.5, ib: 50.4, il: 560.9, ic: 131.8 }, // mA
  ls: { lo: 0.006, hi: 4.972, b: 2.489, a: 0.2483 }, // V, V, V, V/V
  ld: { v0: 8.137, v10k: 1.943, v100k: 6.171, v1m: 7.886, rth: 31.97 }, // V …, kΩ
  dl: { iled: 18.93, tau: 4.66, toff: 8.06 }, // mA, s, s
  sol: { ton: 100.5, tslow: 90.5, tfast: 29.5, vfast: -28.64 }, // ms, ms, ms, V
  rd: { td: 93.31, delta: 0.2613, l: 10.01, r: 56.05 }, // ms, –, H, Ω
  cd: { os200: 72.7, ts2k: 58.5, ts200: 384, ts10k: 388 }, // %, ms
  lp: { v2a: 2.125, v2b: 6.266, v1a: 4.852, t63: 304 }, // V, V, V, ms
  ps: { inv: 28.75, ph: 179.5, g2: 0.1169, ph2: 138.9 }, // –, °, –, °
  tv: { v: 11.97, vr: 2.97, vz: 10.38, p: 1.333, pf: 0.432 }, // V, V, V, W, –
  tr: { p1: 0.612, p05: 2.303, p01: 15.13 }, // mW
  di: { v0: 0.4917, v1: 0.6036, v2: 0.7155, n: 1.9, is: 4.31 }, // V, –, nA
  bj: { ic: 20.35, vce: 4.254, vce2: 6.155, ic2: 19.32 }, // mA, V, V, mA
};
const S = P7B_SIM;

// ---------------------------------------------------------------- 1
const WB_REPORT = {
  aim: 'Bir PT100 sıcaklık algılayıcısını Wheatstone köprüsüne bağlayıp köprünün iki orta düğüm gerilimini ve galvanometre akımını düğüm gerilimleri yöntemiyle hesaplamak, ölçmek ve köprüyü dengeleyerek algılayıcı direncini bulmak.',
  theory: [
    'Referans düğüm toprak; bilinmeyenler A (R1–R2 orta noktası) ve B (R3–PT100 orta noktası). Kaynak ideal sayılırsa iki denklem yeter',
    'A düğümü: (V_A − V_s)/R1 + V_A/R2 + (V_A − V_B)/R_g = 0; B düğümü: (V_B − V_s)/R3 + V_B/R_x + (V_B − V_A)/R_g = 0',
    'Matris biçimi G·v = i; G simetriktir, köşegen dışı terim −1/R_g. Cramer ya da Gauss eleme ile çözülür',
    `PT100: R(T) = 100 Ω·(1 + ${fmt(WB.alpha, 5)}·T); 50 °C’de ${fmt(WB.Rx, 2)} Ω`,
    'Denge koşulu R1·R_x = R2·R3: V_A = V_B, I_g = 0 ve sonuç kaynak gerilimine bağlı değildir',
  ],
  design: [
    HDR,
    ['V_s ; R1 = R2 = R3', `${WB.Vs} V ; 100 Ω`, 'PT100’ün 0 °C direnciyle eşit kollar: 0 °C’de köprü dengede'],
    ['R_x (PT100, 50 °C)', `${fmt(WB.Rx, 2)} Ω`, 'IEC 60751 doğrusal yaklaşımı'],
    ['R_g', `${WB.Rg} Ω`, 'Galvanometrenin iç direnci; ampermetre (0,01 Ω) seri'],
    ['Açık devre köprü çıkışı', `${fmt(WB.Voc * 1000, 1)} mV`, 'V_s·[R_x/(R3 + R_x) − R2/(R1 + R2)]'],
    ['Algılayıcı akımı', mA(WB.s.VB / WB.Rx, 1), `PT100’de ısınma: ${fmt((WB.s.VB ** 2 / WB.Rx) * 1000, 0)} mW (gerçek ölçümde ≤ 1 mA önerilir)`],
  ],
  procedure: [
    '1. Devreyi kur; V_A ve V_B voltmetrelerini, I_g ampermetresini oku.',
    '2. Düğüm denklemlerini 2×2 matris olarak yaz, Cramer ile V_A ve V_B’yi çöz; ölçümle karşılaştır.',
    '3. I_g = (V_A − V_B)/R_g bağıntısını ölçülen gerilimlerle sına (akımın yönüne dikkat).',
    '4. R3’ü PT100 değerine yaklaştırarak köprüyü dengele (I_g ≈ 0); dengede R_x = R2·R3/R1’den sıcaklığı hesapla.',
    '5. PT100 direncini 0 °C, 25 °C ve 100 °C’ye karşılık gelen değerlere ayarlayıp dengesiz köprü çıkışının sıcaklıkla doğrusallığını incele.',
    '6. V_s’yi 2,5 V’a düşür: dengedeki R3’ün değişmediğini, dengesiz çıkışın ise yarıya indiğini göster.',
  ],
  expected: [
    EXP,
    ['V_A', `${fmt(WB.s.VA, 3)} V`, `${fmt(S.wb.va, 3)} V`],
    ['V_B', `${fmt(WB.s.VB, 3)} V`, `${fmt(S.wb.vb, 3)} V`],
    ['I_g (A → B yönü)', mA(WB.s.Ig, 3), `${fmt(S.wb.ig, 3)} mA`],
    ['Dengede I_g', '0', '< 2 µA'],
  ],
  questions: [
    'R_g → ∞ (yüksek dirençli voltmetre) için düğüm denklemleri nasıl sadeleşir? Köprü çıkışını iki gerilim bölücüyle yaz.',
    'Köprü çıkışı sıcaklıkla neden tam doğrusal değildir? 0–100 °C aralığında doğrusallık hatasını hesapla.',
    'Bağlantı kablolarının direnci (ör. 2 × 0,5 Ω) ölçümü kaç °C bozar? Üç telli bağlantı bu hatayı nasıl giderir?',
    'Kaynak iç direnci 10 Ω olsaydı kaç bilinmeyenli bir düğüm sistemi gerekirdi?',
    'Algılayıcı akımı neden 1 mA’in altında tutulur (öz ısınma)?',
  ],
};

// ---------------------------------------------------------------- 2
const BAT_REPORT = {
  aim: 'Farklı gerilim ve iç dirençteki iki aküyü paralel bağlayıp ortak bir yükü beslerken çevre (göz) akımları yöntemiyle her akünün akımını hesaplamak, ölçmek; yük kalkınca aküler arasında dolaşan akımı göstermek.',
  theory: [
    'Göz 1: Akü A – r_A – r_B – Akü B; göz 2: Akü B – yük. Saat yönünde I1 ve I2 tanımlanır',
    '(R_a + R_b)·I1 − R_b·I2 = E_A − E_B ; −R_b·I1 + (R_b + R_L)·I2 = E_B',
    'Kol akımları göz akımlarından bulunur: I_A = I1, I_B = I2 − I1, I_L = I2. Negatif kol akımı, aküye akımın girdiğini (şarj) gösterir',
    'Yük yokken tek göz kalır: dolaşım akımı (E_A − E_B)/(R_a + R_b); zayıf akü güçlü olandan şarj edilir',
  ],
  design: [
    HDR,
    ['E_A ; r_A', `${fmt(BAT.E1, 1)} V ; ${fmt(BAT.r1, 2)} Ω`, 'Dolu akü: düşük iç direnç'],
    ['E_B ; r_B', `${fmt(BAT.E2, 1)} V ; ${fmt(BAT.r2, 2)} Ω`, 'Yaşlanmış akü: biraz düşük gerilim, yüksek iç direnç'],
    ['R_a ; R_b', `${fmt(BAT.Ra, 2)} Ω ; ${fmt(BAT.Rb, 2)} Ω`, 'Kaynak (0,01 Ω) ve ampermetre (0,01 Ω) dahil'],
    ['R_L', `${BAT.RL} Ω / 10 W`, `I_L ≈ ${fmt(BAT.on.iL, 2)} A, P ≈ ${fmt(BAT.on.iL ** 2 * BAT.RL, 1)} W`],
    ['Dolaşım akımı (yüksüz)', mA(BAT.off.iA, 0), '(E_A − E_B)/(R_a + R_b)'],
  ],
  procedure: [
    '1. İki göz için KGY denklemlerini yaz ve I1, I2’yi Cramer ile çöz.',
    '2. Yük anahtarı kapalıyken I_A, I_B ve I_L ampermetrelerini oku; KAY’ı (I_A + I_B = I_L) doğrula.',
    '3. Ölçülen akımları göz akımlarından hesaplanan kol akımlarıyla karşılaştır.',
    '4. Yük anahtarını aç: I_L = 0 iken I_A ve I_B’nin eşit büyüklükte, zıt işaretli olduğunu göster.',
    '5. r_B’yi 0,47 Ω yaparak (aküler eşleşince) akım paylaşımının nasıl değiştiğini incele.',
    '6. E_B’yi 12,2 V yap: yük bağlıyken bile Akü B’nin şarj edildiğini (I_B < 0) göster.',
  ],
  expected: [
    EXP,
    ['I_A (yük bağlı)', mA(BAT.on.iA, 1), `${fmt(S.bat.ia, 1)} mA`],
    ['I_B (yük bağlı)', mA(BAT.on.iB, 1), `${fmt(S.bat.ib, 1)} mA`],
    ['I_L', mA(BAT.on.iL, 1), `${fmt(S.bat.il, 1)} mA`],
    ['Dolaşım akımı (yüksüz)', mA(BAT.off.iA, 1), `${fmt(S.bat.ic, 1)} mA`],
  ],
  questions: [
    'Aynı devreyi düğüm yöntemiyle (tek bilinmeyen: ortak düğüm gerilimi) çöz; hangi yöntem daha az denklem gerektirir?',
    'Yüksüz durumda dolaşım akımının iki akünün iç dirençlerinde harcadığı gücü hesapla. Bu kayıp neden sürekli bir boşalmaya yol açar?',
    'Paralel bağlanacak akülerde neden aynı tip, aynı yaş ve yakın şarj durumu istenir?',
    'Akü B tamamen boş (ör. 11,5 V) olsaydı dolaşım akımı ne olurdu? Gerçek akülerde bunu sınırlayan nedir?',
    'Göz akımı yönlerini ters seçseydin sonuçlar nasıl değişirdi?',
  ],
};

// ---------------------------------------------------------------- 3
const LS_REPORT = {
  aim: 'Bir ±10 V’luk sensör sinyalini 0–5 V’luk ADC girişine uyduran üç dirençli seviye kaydırıcıyı süperpozisyon ilkesiyle tasarlamak; giriş ve referans kaynaklarının katkılarını ayrı ayrı ölçüp toplamın tam çıkışı verdiğini göstermek.',
  theory: [
    'Doğrusal devrede çıkış, her bağımsız kaynağın tek başına (diğerleri söndürülmüş) oluşturduğu çıkışların toplamıdır',
    'Gerilim kaynağı söndürülünce kısa devre olur (iç direnci kalır): V_N = a·V_in + b·V_ref',
    'a = G1/(G1 + G2 + G3), b·V_ref = V_ref·G2/(G1 + G2 + G3); G = 1/R',
    'Tasarım şartı: V_N = V_in/4 + 2,5 V → b·V_ref/a = 10 V ⇒ R2 = R1/2 ve a = 1/4 ⇒ R3 = R1',
    'Güç süperpozisyonla bulunamaz: P ∝ V² doğrusal değildir',
  ],
  design: [
    HDR,
    ['Giriş aralığı ; ADC aralığı', '±10 V ; 0–5 V', 'Kazanç 1/4, kayma +2,5 V'],
    ['R1 ; R2 ; R3', '20 kΩ ; 10 kΩ ; 20 kΩ (%1)', 'R2 = R1/2, R3 = R1'],
    ['V_ref', `${LS.Vref} V`, 'ADC referansıyla aynı besleme'],
    ['a (ideal / jeneratör + osiloskop dahil)', `${fmt(LS.aIdeal, 4)} / ${fmt(LS.a, 4)}`, 'Jeneratör 50 Ω ve osiloskop 1 MΩ girişi hesaba katıldı'],
    ['b·V_ref (ideal / gerçek)', `${fmt(LS.bIdeal, 3)} V / ${fmt(LS.b, 3)} V`, 'Osiloskop yükü orta noktayı biraz düşürür'],
    ['Kaynağın gördüğü giriş direnci', `${fmt((LS.R1 + par(LS.R2, LS.R3)) / 1000, 2)} kΩ`, 'R1 + (R2 ∥ R3): sensör az yüklenir'],
  ],
  procedure: [
    '1. Jeneratörü 10 V tepe, 100 Hz sinüse ayarla; CH1 girişi, CH2 ADC düğümünü (V_N) göstersin.',
    '2. CH2’de en küçük, en büyük ve orta değeri oku: 0–5 V aralığına sığdığını doğrula.',
    '3. Jeneratör genliğini 0 yap (yalnız V_ref etkin): V_N’nin DC değerini oku = b·V_ref.',
    '4. Genliği geri al, V_ref’i 0 V yap (yalnız giriş etkin): V_N’nin genliğini oku = a·10 V, ortalama 0.',
    '5. İki katkıyı topla ve 2. adımdaki tam çıkışla karşılaştır.',
    '6. Her durumda R3’teki gücü hesapla; güçlerin toplamının tam devredeki güce eşit olmadığını göster.',
  ],
  expected: [
    EXP,
    ['V_N en küçük', `${fmt(LS.lo, 3)} V`, `${fmt(S.ls.lo, 3)} V`],
    ['V_N en büyük', `${fmt(LS.hi, 3)} V`, `${fmt(S.ls.hi, 3)} V`],
    ['Yalnız V_ref: b·V_ref', `${fmt(LS.b, 3)} V`, `${fmt(S.ls.b, 3)} V`],
    ['Yalnız giriş: a', fmt(LS.a, 4), fmt(S.ls.a, 4)],
  ],
  questions: [
    'Giriş ±12 V’a çıkarsa V_N hangi aralığa düşer? ADC girişini korumak için ne eklenmelidir?',
    'ADC’nin örnekleme kondansatörü (ör. 14 pF) ve 10 kΩ’dan küçük kaynak direnci isteği bu devrede karşılanıyor mu? Thevenin direncini hesapla.',
    'Dirençler %1 toleranslı ise en kötü durumda kayma ve kazanç hatası kaç LSB olur (10 bit, 5 V)?',
    'Süperpozisyonu bağımlı kaynak içeren bir devrede uygularken bağımlı kaynak neden söndürülmez?',
    'Aynı işi op-amplı bir fark yükselteciyle yapsaydın hangi üstünlükleri olurdu?',
  ],
};

// ---------------------------------------------------------------- 4
const LD_REPORT = {
  aim: 'Bir gerilim bölücünün çıkışını Thevenin eşdeğeriyle modelleyip farklı yüklerde (sonraki kat, ölçü aleti) ortaya çıkan yükleme hatasını hesaplamak; kısa devre yapmadan, iki yük ölçümüyle V_th ve R_th’yi bulmak.',
  theory: [
    'Bölücünün çıkışından bakınca: V_th = V_s·R2/(R1 + R2), R_th = R1 ∥ R2',
    'Yükte okunan gerilim V_L = V_th·R_L/(R_th + R_L); yükleme hatası = R_th/(R_th + R_L)',
    'Ölçü aleti de bir yüktür: 10 MΩ’luk voltmetre bile R_th/(R_th + 10 MΩ) kadar düşük okur',
    'İki yük yöntemi: R_a’da V_a, R_b’de V_b ölçülürse R_th = (V_a − V_b)/(V_b/R_b − V_a/R_a), V_th = V_a·(1 + R_th/R_a). Kısa devre akımı gerekmez',
  ],
  design: [
    HDR,
    ['V_s ; R1 ; R2', '12 V ; 47 kΩ ; 100 kΩ', 'Yüksek dirençli bölücü (az akım çeken referans)'],
    ['V_th', `${fmt(LD.Vth, 3)} V`, 'V_s·R2/(R1 + R2)'],
    ['R_th', `${fmt(LD.Rth / 1000, 2)} kΩ`, 'R1 ∥ R2'],
    ['Hata: 10 kΩ / 100 kΩ / 1 MΩ yük', `%${fmt(LD.err(1e4), 1)} / %${fmt(LD.err(1e5), 1)} / %${fmt(LD.err(1e6), 1)}`, 'R_th/(R_th + R_L)'],
    ['Voltmetre (10 MΩ) hatası', `%${fmt(LD.err(1e7), 2)}`, 'Açık devre okumasında bile vardır'],
  ],
  procedure: [
    '1. Tüm anahtarlar açıkken V_çıkış’ı oku (≈ V_th; voltmetre yükü kadar düşük).',
    '2. Yalnız S1’i (10 kΩ) kapat, V_çıkış’ı oku; sonra S2 (100 kΩ) ve S3 (1 MΩ) için tekrarla.',
    '3. Her yükte yükleme hatasını ölçümden hesapla ve R_th/(R_th + R_L) ile karşılaştır.',
    '4. 100 kΩ ve 10 kΩ ölçümleriyle iki yük yöntemini uygula: R_th ve V_th’yi bul.',
    '5. Bulduğun Thevenin eşdeğeriyle 1 MΩ’daki gerilimi tahmin et ve ölçümle sına.',
    '6. Hatanın %1’in altında kalması için en küçük yük direncini hesapla.',
  ],
  expected: [
    EXP,
    ['V_çıkış (açık, voltmetreyle)', `${fmt(LD.V(), 3)} V`, `${fmt(S.ld.v0, 3)} V`],
    ['V_çıkış (10 kΩ)', `${fmt(LD.V(1e4), 3)} V`, `${fmt(S.ld.v10k, 3)} V`],
    ['V_çıkış (100 kΩ)', `${fmt(LD.V(1e5), 3)} V`, `${fmt(S.ld.v100k, 3)} V`],
    ['V_çıkış (1 MΩ)', `${fmt(LD.V(1e6), 3)} V`, `${fmt(S.ld.v1m, 3)} V`],
    ['R_th (iki yük yöntemi)', `${fmt(LD.Rth / 1000, 2)} kΩ`, `${fmt(S.ld.rth, 2)} kΩ`],
  ],
  questions: [
    'Gerçek bir pilin ya da güneş panelinin iç direnci neden kısa devre yerine iki yük yöntemiyle ölçülür?',
    'Bölücünün çıkışına bir gerilim izleyici (op-amp) eklenince yükleme hatası neden ortadan kalkar?',
    'Aynı oranı 4,7 kΩ / 10 kΩ ile kursaydın yükleme hatası ve bölücünün çektiği akım nasıl değişirdi? Ödünleşimi açıkla.',
    'İki yük yönteminde R_a ve R_b birbirine çok yakın seçilirse sonuç neden belirsizleşir?',
    'Voltmetrenin iç direncini bu devreyle nasıl ölçebilirsin?',
  ],
};

// ---------------------------------------------------------------- 5
const DL_REPORT = {
  aim: 'Bir otomobil tavan lambasının kapı kapandıktan sonra gecikmeli sönmesini RC deşarjı ve MOSFET eşik gerilimiyle gerçekleştirmek; zaman sabitini ve lambanın sönme anını kuramla karşılaştırmak.',
  theory: [
    'Kapı açıkken C, R_c üzerinden V₀’a dolar (τ_dolma = (R_c ∥ R_d)·C, çok kısa)',
    'Kapı kapanınca C yalnız R_d (∥ voltmetre) üzerinden boşalır: v_C(t) = V₀·e^(−t/τ), τ = R_d·C',
    'MOSFET kapısı akım çekmez; LED, v_C eşik gerilimi V_th’nin altına düşünce söner: t_s = τ·ln(V₀/V_th)',
    'Birinci derece devre kalıbı: v(t) = v(∞) + [v(0) − v(∞)]·e^(−t/τ)',
  ],
  design: [
    HDR,
    ['R_c ; R_d ; C', '1 kΩ ; 100 kΩ ; 47 µF', 'R_c ≪ R_d: kapı açılınca hemen dolsun, yavaş boşalsın'],
    ['τ (R_d ∥ 10 MΩ voltmetre)', `${fmt(DL.tau, 2)} s`, 'Voltmetre τ’yu %1 kısaltır'],
    ['V₀', `${fmt(DL.V0, 2)} V`, 'V_s·R_d/(R_c + R_d)'],
    ['V_th (2N7000)', `${fmt(DL.Vth, 1)} V`, 'Model eşik gerilimi; gerçek parçada 0,8–3 V saçılır'],
    ['t_s (sönme)', `${fmt(DL.tOff, 2)} s`, 'τ·ln(V₀/V_th)'],
    ['LED akımı (tam iletim)', mA(DL.Iled, 1), 'Beyaz LED + 470 Ω'],
  ],
  procedure: [
    '1. Kapı anahtarı kapalı (kapı açık) iken V_C ve LED akımını oku.',
    '2. Anahtarı aç (kapı kapandı) ve aynı anda süre tutmaya başla.',
    '3. V_C’nin V₀/e’ye (≈ %36,8) düştüğü anı kaydet: τ.',
    '4. LED akımının sıfıra indiği anı kaydet ve τ·ln(V₀/V_th) ile karşılaştır.',
    '5. C’yi 100 µF yaparak gecikmenin C ile doğru orantılı arttığını göster.',
    '6. Voltmetreyi çıkarıp yeniden ölç: ölçü aletinin zaman sabitine etkisini tartış.',
  ],
  expected: [
    EXP,
    ['LED akımı (kapı açık)', mA(DL.Iled, 2), `${fmt(S.dl.iled, 2)} mA`],
    ['τ (V₀/e’ye düşüş)', `${fmt(DL.tau, 2)} s`, `${fmt(S.dl.tau, 2)} s`],
    ['t_s (LED söner)', `${fmt(DL.tOff, 2)} s`, `${fmt(S.dl.toff, 2)} s`],
  ],
  questions: [
    'Gerçek araçta lamba 15 s yanık kalsın istenirse (V_th = 2,1 V) R_d = 1 MΩ için C ne olmalıdır?',
    'V_th parçadan parçaya 1–3 V değişirse gecikme hangi aralıkta değişir? Bu bağımlılığı azaltmak için ne yapılabilir (karşılaştırıcı, 555)?',
    'LED neden birden değil de son yarım saniyede yavaşça kararır? MOSFET’in doyma bölgesi akım denklemiyle açıkla.',
    'Elektrolitik kondansatörün kaçak akımı (ör. 1 µA) gecikmeyi nasıl etkiler?',
    'MOSFET yerine BJT kullanılsaydı baz akımı deşarjı nasıl değiştirirdi?',
  ],
};

// ---------------------------------------------------------------- 6
const SOL_REPORT = {
  aim: 'Bir solenoit (röle/valf bobini) sürücüsünde bobin akımının τ = L/R ile yükselişini ölçmek; anahtar açılınca bobin akımının sürekliliğini, serbest geçiş diyotunun işlevini ve seri dirençle hızlı söndürmenin bedelini (yüksek ters gerilim) incelemek.',
  theory: [
    'Açılışta L·di/dt + R·i = V_s → i(t) = (V_s/R)·(1 − e^(−t/τ)), τ = L/R',
    'Bobin akımı anlık değişemez: anahtar açılınca akım diyot üzerinden dolaşmaya devam eder, aksi halde L·di/dt çok büyük bir gerilim sıçraması doğurur',
    'Söndürmede L·di/dt = −(r_L + R_f)·i − V_D(i): yalnız diyotla τ ≈ L/r_L (yavaş), seri R_f ile τ ≈ L/(r_L + R_f) (hızlı)',
    'Hızlı söndürmenin bedeli: anahtar açılır açılmaz V_X ≈ −(I₀·R_f + V_D); anahtar V_s + |V_X| gerilime dayanmalıdır',
  ],
  design: [
    HDR,
    ['L ; r_L', '2 H ; 20 Ω', 'Küçük bir valf / kontaktör bobini'],
    ['I∞ ; τ_açma', `${mA(SOL.Iinf, 0)} ; ${ms(SOL.tauOn)}`, 'V_s/R ; L/R (ampermetre ve anahtar dahil)'],
    ['D', '1N4007', '1 A, 1000 V: bobin akımına ve ters gerilime dayanır'],
    ['R_f', `${SOL.Rf} Ω / 5 W`, `Söndürme τ ≈ ${ms(SOL.fast.tauR)}; tepe gerilimi ≈ ${fmt(SOL.fast.Vpk, 1)} V`],
    ['t₆₃ söndürme (yalnız D / D + R_f)', `${ms(SOL.slow.t63)} / ${ms(SOL.fast.t63)}`, 'Diyot gerilimi dahil sayısal çözüm'],
  ],
  procedure: [
    '1. "R_f köprüsü" kapalı (yalnız diyot) iken sürücü anahtarını kapat; bobin akımının %63,2’ye ulaştığı anı ölç: τ_açma.',
    '2. Akım oturunca I∞’u oku ve V_s/R ile karşılaştır.',
    '3. Sürücü anahtarını aç: akımın sıfıra hemen düşmediğini, diyot üzerinden söndüğünü göster; %36,8’e iniş süresini ölç.',
    '4. Osiloskopta (CH1) anahtar ucundaki gerilimi incele: yalnız diyotla ≈ −0,8 V.',
    '5. "R_f köprüsü"nü aç (R_f devrede), işlemi tekrarla: söndürme süresini ve tepe gerilimini ölç.',
    '6. Ölçümleri tabloya yaz; hız ile anahtar gerilim zorlanması arasındaki ödünleşimi yorumla.',
  ],
  expected: [
    EXP,
    ['τ_açma (%63,2)', ms(SOL.tauOn), `${fmt(S.sol.ton, 1)} ms`],
    ['t₆₃ söndürme, yalnız D', ms(SOL.slow.t63), `${fmt(S.sol.tslow, 1)} ms`],
    ['t₆₃ söndürme, D + R_f', ms(SOL.fast.t63), `${fmt(S.sol.tfast, 1)} ms`],
    ['V_X tepe (D + R_f)', `${fmt(SOL.fast.Vpk, 1)} V`, `${fmt(S.sol.vfast, 1)} V`],
  ],
  questions: [
    'Diyot hiç olmasaydı anahtar açılınca ne olurdu? Gerçek bir transistör anahtarda bu neden kalıcı hasar verir?',
    'Söndürme diyotu yerine zener + diyot (ör. 24 V) kullanılırsa söndürme süresi ve tepe gerilimi ne olur?',
    'Röle kontaklarının yavaş bırakması neden istenmez? Hangi uygulamalarda R_f ya da zener tercih edilir?',
    'τ_açma’yı yarıya indirmek için bobine seri direnç eklenirse aynı tutma akımı için besleme ne olmalıdır (L/R sürücü)?',
    'Bobinde depolanan enerji ½·L·I² ne kadardır ve söndürmede nerede harcanır?',
  ],
};

// ---------------------------------------------------------------- 7
const RD_REPORT = {
  aim: 'Değeri bilinmeyen bir bobini bilinen bir kondansatörle seri RLC devresine bağlayıp basamak cevabındaki sönümlü salınımdan endüktansı ve sargı direncini ölçmek (ring-down yöntemi).',
  theory: [
    'Seri RLC: L·C·v_C″ + R·C·v_C′ + v_C = V → s² + (R/L)·s + 1/(LC) = 0',
    'α = R/(2L), ω₀ = 1/√(LC), ω_d = √(ω₀² − α²); az sönümlü cevap: v_C = V[1 − e^(−αt)(cos ω_d t + (α/ω_d) sin ω_d t)]',
    'Ardışık tepelerin oranı logaritmik azalmayı verir: Δ = ln(x_n/x_(n+1)) = α·T_d',
    'Ölçümden: α = Δ/T_d, ω₀² = ω_d² + α², L = 1/(ω₀²·C), R = 2αL',
    `Q = ω₀/(2α) ≈ π/Δ; bu devrede Q ≈ ${fmt(RD.Q, 1)}`,
  ],
  design: [
    HDR,
    ['C (bilinen)', '22 µF film, %5', 'Kayıpsız ve kutupsuz: ters gerilim görebilir'],
    ['L ; r_L (bilinmeyen, gerçek)', `${RD.L} H ; ${RD.rL} Ω`, 'Ölçülmesi istenen değerler'],
    ['f_d ; T_d', `${fmt(RD.fd, 2)} Hz ; ${ms(RD.Td, 2)}`, 'Simülatörün 0,5 ms adımına göre periyot başına ≈ 190 adım'],
    ['α ; Δ', `${fmt(RD.alpha, 2)} 1/s ; ${fmt(RD.delta, 3)}`, 'R/(2L) ; α·T_d'],
    ['Osiloskop', '×10 prob (10 MΩ)', 'C’ye paralel yük α’yı ancak %1 kadar artırır'],
  ],
  procedure: [
    '1. Basamak anahtarını kapat; CH2’de v_C’nin 5 V çevresinde sönümlü salınımını izle.',
    '2. İlk beş tepenin zamanlarını ve 5 V’un üstündeki yüksekliklerini oku.',
    '3. T_d’yi tepeler arası ortalama süreden, Δ’yı ln(x₁/x₅)/4’ten hesapla.',
    '4. α, ω₀, L ve R’yi hesapla; bobinin gerçek değerleriyle karşılaştır.',
    '5. C’yi 10 µF yap ve ölçümü tekrarla: L sonucunun değişmediğini, f_d’nin √(22/10) kat arttığını göster.',
    '6. Tepeler arasının yarı periyotta değil tam periyotta alınmasının nedenini tartış.',
  ],
  expected: [
    EXP,
    ['T_d', ms(RD.Td, 2), `${fmt(S.rd.td, 2)} ms`],
    ['Δ (logaritmik azalma)', fmt(RD.delta, 4), fmt(S.rd.delta, 4)],
    ['L (ölçümden)', `${fmt(RD.L, 2)} H`, `${fmt(S.rd.l, 2)} H`],
    ['R (ölçümden)', `${fmt(RD.R, 1)} Ω`, `${fmt(S.rd.r, 1)} Ω`],
  ],
  questions: [
    'C’nin %5 toleransı L sonucuna nasıl yansır? Hata yayılımını yaz.',
    'Bulunan R neden bobinin DC sargı direncinden büyük olabilir (çekirdek kayıpları, deri etkisi)?',
    'Q çok büyük (ör. 100) olsaydı Δ’yı nasıl daha doğru ölçerdin?',
    'Kare dalga yerine tek basamak kullanmanın, salınım tamamen sönmeden yeni basamak gelmemesi açısından önemi nedir?',
    'Aynı yöntem gitar manyetiği ya da hoparlör bobini için nasıl uygulanabilir?',
  ],
};

// ---------------------------------------------------------------- 8
const CD_REPORT = {
  aim: 'Seri RLC devresinde aşmasız en hızlı oturmayı veren kritik sönüm direncini hesaplamak; az, kritik ve aşırı sönümlü cevaplarda aşma ve %2 oturma süresini ölçerek tasarım ödünleşimini göstermek.',
  theory: [
    'ζ = R/(2√(L/C)) = R/R_k; ζ < 1 az sönüm (salınım), ζ = 1 kritik, ζ > 1 aşırı sönüm',
    'Kritik direnç R_k = 2√(L/C); kritik cevap: v_C = V[1 − (1 + ω₀t)e^(−ω₀t)], aşmasız',
    'Az sönümde aşma %OS = 100·e^(−πζ/√(1 − ζ²)); oturma uzundur',
    'Aşırı sönümde yavaş kutup s ≈ −ω₀/(2ζ) cevabı yavaşlatır; %2 oturma süresi ζ ile büyür',
  ],
  design: [
    HDR,
    ['L ; C', '10 H (1 Ω) ; 10 µF', `ω₀ = ${fmt(CD.w0, 0)} rad/s; periyot ≈ ${ms((2 * Math.PI) / CD.w0, 0)}: adım (0,5 ms) bol yeter`],
    ['R_k = 2√(L/C)', `${fmt(CD.Rc, 0)} Ω`, 'Toplam direnç: R + r_L ≈ 2 kΩ (E24)'],
    ['ζ (200 Ω / 2 kΩ / 10 kΩ)', `${fmt(CD.zeta(200), 2)} / ${fmt(CD.zeta(2000), 2)} / ${fmt(CD.zeta(10000), 2)}`, 'Üç rejimden birer örnek'],
    ['%OS (200 Ω)', `%${fmt(CD.m[200].os, 1)}`, 'e^(−πζ/√(1 − ζ²))'],
    ['t_s %2 (kritik)', ms(CD.m[2000].ts), '(1 + ω₀t)e^(−ω₀t) = 0,02 → ω₀t ≈ 5,8'],
  ],
  procedure: [
    '1. R = 2 kΩ iken basamak anahtarını kapat; CH2’de v_C’nin 5 V’a aşmadan oturduğunu izle.',
    '2. v_C’nin 4,9–5,1 V bandına kalıcı olarak girdiği anı ölç: t_s.',
    '3. Anahtarı aç, C boşalınca R’yi 200 Ω yap ve tekrarla: en büyük değeri ve t_s’yi ölç; %OS’yi hesapla.',
    '4. R = 10 kΩ ile tekrarla.',
    '5. Üç cevabı aynı eksende çiz; ζ, %OS ve t_s’yi tabloya yaz.',
    '6. t_s’yi en küçük yapan R’yi kritik direncin çevresinde (1,5 kΩ, 1,8 kΩ) arayarak hafif az sönümün (%OS < %2) neden daha da hızlı oturabileceğini göster.',
  ],
  expected: [
    EXP,
    ['%OS (200 Ω)', `%${fmt(CD.m[200].os, 1)}`, `%${fmt(S.cd.os200, 1)}`],
    ['t_s (200 Ω)', ms(CD.m[200].ts, 0), `${fmt(S.cd.ts200, 0)} ms`],
    ['t_s (2 kΩ, kritik)', ms(CD.m[2000].ts, 1), `${fmt(S.cd.ts2k, 1)} ms`],
    ['t_s (10 kΩ)', ms(CD.m[10000].ts, 0), `${fmt(S.cd.ts10k, 0)} ms`],
  ],
  questions: [
    'Analog ölçü aletinin iğnesi ve bir araç süspansiyonu için hangi sönüm oranı seçilir? Neden?',
    'ζ = 0,707 için aşma ve oturma süresini hesapla; bu değer neden sık kullanılır?',
    'Kritik direnç bobinin sargı direncinden küçük olsaydı kritik sönüm elde edilebilir miydi?',
    'Bu devrenin çıkışına aynı sönümü veren bir op-amp süzgeci (Sallen–Key) nasıl tasarlanır?',
    'Aşırı sönümlü cevabı tek bir zaman sabitiyle yaklaşıklamak ne zaman yeterlidir?',
  ],
};

// ---------------------------------------------------------------- 9
const LP_REPORT = {
  aim: 'İki katlı RC alçak geçiren süzgecin basamak cevabını Laplace dönüşümüyle (s-domeni empedansları, transfer fonksiyonu, kutuplar, kısmi kesirler) çözmek ve iki düğümdeki gerilimi zaman içinde ölçerek doğrulamak.',
  theory: [
    'Empedanslar: R ve 1/(sC). İki düğüm denklemi çözülünce H(s) = V₂/V₁ₙ = 1/[s²R1C1R2C2 + s(R1C1 + R2C2 + R1C2) + 1]',
    `Kutuplar (gerçel, sol yarı düzlem): p₁ = ${fmt(LP.p1, 2)} 1/s, p₂ = ${fmt(LP.p2, 2)} 1/s; ara yük (R1C2) yüzünden τ’lar basitçe çarpılmaz`,
    'Basamak: V₂(s) = V/[s·a(s − p₁)(s − p₂)] → v₂(t) = V[1 + k₁e^(p₁t) + k₂e^(p₂t)], k₁ = p₂/(p₁ − p₂), k₂ = p₁/(p₂ − p₁)',
    'Başlangıç değer teoremi: v₂(0⁺) = 0 ve v₂′(0⁺) = 0 (iki kat süzgeç başlangıçta yatay başlar); son değer teoremi: v₂(∞) = V',
  ],
  design: [
    HDR,
    ['R1 = R2 ; C1 = C2', '10 kΩ ; 10 µF film', 'Her katın τ’su 100 ms'],
    ['a ; b', `${fmt(LP.a, 4)} s² ; ${fmt(LP.b, 2)} s`, 'H(s) paydası a·s² + b·s + 1'],
    ['p₁ ; p₂', `${fmt(LP.p1, 3)} ; ${fmt(LP.p2, 2)} 1/s`, '(−b ± √(b² − 4a))/(2a)'],
    ['k₁ ; k₂', `${fmt(LP.k1, 4)} ; ${fmt(LP.k2, 4)}`, 'Artıklar (kısmi kesirler)'],
    ['%63,2 süresi', ms(LP.t63, 0), 'v₂(t) = 0,632·V çözümü'],
  ],
  procedure: [
    '1. Düğüm denklemlerini s-domeninde yaz, H(s)’yi ve kutupları bul.',
    '2. Kısmi kesirlerle v₂(t)’yi ve v₁(t)’yi çıkar; 50, 100, 300 ve 600 ms’deki değerlerini hesapla.',
    '3. Basamak anahtarını kapat; v₁ ve v₂ voltmetrelerini bu anlarda oku (simülasyonu duraklatarak).',
    '4. v₂’nin 6,32 V’a ulaştığı anı ölç ve kurama karşılaştır.',
    '5. v₂’yi tek kutuplu (yalnız p₁) yaklaşımla hesapla; erken anlarda hatanın neden büyük olduğunu açıkla.',
    '6. İki kat arasına bir gerilim izleyici konulsaydı kutuplar ne olurdu? H(s)’yi yeniden yaz.',
  ],
  expected: [
    EXP,
    ['v₂ (100 ms)', `${fmt(LP.v2(0.1), 3)} V`, `${fmt(S.lp.v2a, 3)} V`],
    ['v₂ (300 ms)', `${fmt(LP.v2(0.3), 3)} V`, `${fmt(S.lp.v2b, 3)} V`],
    ['v₁ (100 ms)', `${fmt(LP.v1(0.1), 3)} V`, `${fmt(S.lp.v1a, 3)} V`],
    ['%63,2 süresi (v₂)', ms(LP.t63, 0), `${fmt(S.lp.t63, 0)} ms`],
  ],
  questions: [
    'İkinci kat birinci katı yüklemeseydi (izleyiciyle ayrılmış) kutuplar −10 ve −10 1/s olurdu; bu durumda v₂(t) nasıl yazılır (katlı kutup)?',
    'H(s)’nin kutupları neden her zaman gerçeldir? Pasif RC ağıyla salınım elde edilebilir mi?',
    'Başlangıç değer teoremiyle v₁′(0⁺) = V/(R1C1) olduğunu göster ve ölçümle karşılaştır.',
    'R2 = 100 kΩ, C2 = 1 µF yapılsaydı (aynı τ, daha az yükleme) kutuplar nasıl değişirdi?',
    'Bu süzgecin −3 dB frekansını H(jω)’dan hesapla.',
  ],
};

// ---------------------------------------------------------------- 10
const PS_REPORT = {
  aim: 'Üç kademeli CR faz kaydırma ağının (faz kaydırmalı osilatörün geri besleme ağı) transfer fonksiyonunu fazörlerle hesaplamak; f₀’da 180° faz ve 1/29 zayıflatma olduğunu osiloskopla ölçmek.',
  theory: [
    'Sinüzoidal kararlı halde Z_C = 1/(jωC), Z_R = R; devre karmaşık düğüm denklemleriyle (fazörlerle) çözülür',
    'Üç CR kademesi için H(jω) = V_o/V_i = 1/[1 − 5/(ωRC)² − j(6/(ωRC) − 1/(ωRC)³)]',
    'Sanal kısım sıfır olduğunda faz 180°: ω₀ = 1/(√6·RC), |H| = 1/29',
    'Osilatörde kazancı ≥ 29 olan evirici bir yükselteç bu ağı kapatınca Barkhausen ölçütü (döngü kazancı 1∠0°) sağlanır',
  ],
  design: [
    HDR,
    ['R ; C', '10 kΩ ; 10 nF', 'Kademeler özdeş'],
    ['f₀', `${fmt(PS.f0, 1)} Hz`, `1/(2π√6·RC); jeneratör ${PS.fset} Hz’e ayarlı`],
    ['|H(f₀)| ; faz', `1/${fmt(1 / PS.g(PS.fset), 2)} ; ${fmt(Math.abs(PS.ph(PS.fset)), 1)}°`, 'Jeneratör 50 Ω ve osiloskop 1 MΩ dahil fazör çözümü (ideal 1/29, 180°)'],
    ['|H(2f₀)| ; faz', `${fmt(PS.g(2 * PS.fset), 4)} ; ${fmt(PS.ph(2 * PS.fset), 1)}°`, 'Frekans yükselince zayıflatma azalır, faz 90°’ye iner'],
    ['Giriş ; beklenen çıkış', `10 V tepe ; ${fmt(10 * PS.g(PS.fset) * 1000, 0)} mV tepe`, 'CH2 0,2 V/bölme'],
  ],
  procedure: [
    '1. Fazör düğüm denklemlerini (4 düğüm) yaz ya da H(jω) formülünden |H| ve ∠H’yi f₀’da hesapla.',
    '2. Jeneratörü 650 Hz, 10 V tepe sinüse ayarla; CH1 giriş, CH2 çıkış.',
    '3. Tepe-tepe genliklerden |H|’yi, sıfır geçişleri arasındaki zaman farkından fazı (Δt·f·360°) ölç.',
    '4. Çıkışın girişe göre ters (180°) olduğunu XY kipinde ya da iki dalgayı üst üste koyarak doğrula.',
    '5. Frekansı 2f₀ ve f₀/2 yap; ölçümleri tekrarla ve |H| – f, ∠H – f eğrilerini çiz.',
    '6. Ağın çıkışına 1 MΩ yerine 100 kΩ yük bağlanınca f₀ ve |H|’nin nasıl kaydığını fazörle hesapla.',
  ],
  expected: [
    EXP,
    ['1/|H| (f₀)', fmt(1 / PS.g(PS.fset), 2), fmt(S.ps.inv, 2)],
    ['|faz| (f₀)', `${fmt(Math.abs(PS.ph(PS.fset)), 1)}°`, `${fmt(S.ps.ph, 1)}°`],
    ['|H| (2f₀)', fmt(PS.g(2 * PS.fset), 4), fmt(S.ps.g2, 4)],
    ['faz (2f₀)', `${fmt(PS.ph(2 * PS.fset), 1)}°`, `${fmt(S.ps.ph2, 1)}°`],
  ],
  questions: [
    'H(jω) ifadesini kademe kademe (merdiven) çözerek türet.',
    'Simülasyonda f₀’daki zayıflatma neden 29 yerine ≈ 28,8 çıktı? Zaman adımının (periyodun 1/40’ı) fazör sonucuna etkisini tartış.',
    'RC sırası değiştirilip (seri R, paralel C) alçak geçiren ağ yapılırsa f₀ ve zayıflatma ne olur?',
    'Op-amplı faz kaydırmalı osilatörde ağın ilk kademesi neden op-ampın çıkış direncinden etkilenir; son kademe evirici girişe nasıl bağlanmalıdır?',
    'Kademeler arasına tampon konulsaydı 180° için gereken frekans ve kazanç ne olurdu?',
  ],
};

// ---------------------------------------------------------------- 11
const TV_REPORT = {
  aim: 'Wattmetre kullanmadan, bilinen bir seri dirençle üç voltmetre ölçümünden bir bobinin aktif gücünü ve güç faktörünü bulmak; sonucu I²·r ile karşılaştırarak aktif, reaktif ve görünür güç ilişkisini göstermek.',
  theory: [
    'Seri R ve yük Z: fazörlerde V = V_R + V_Z. Kosinüs teoremi: V² = V_R² + V_Z² + 2·V_R·V_Z·cos φ',
    'Yük gücü P = V_Z·I·cos φ, I = V_R/R ⇒ P = (V² − V_R² − V_Z²)/(2R)',
    'Güç faktörü cos φ = P/(V_Z·I); görünür güç S = V_Z·I, reaktif güç Q = √(S² − P²)',
    'Bobinin aktif gücü yalnız sargı direncinde harcanır: P = I²·r_L; endüktans yalnız reaktif güç taşır (Q = I²·ωL)',
  ],
  design: [
    HDR,
    ['Kaynak', '12 V / 50 Hz (iç direnç 0,2 Ω)', 'Güvenli trafo çıkışı'],
    ['R (ölçü direnci)', '10 Ω, %1, 2 W', `I ≈ ${mA(TV.I, 0)}: P_R ≈ ${fmt(TV.I ** 2 * TV.R, 2)} W`],
    ['Bobin: L ; r_L', '100 mH ; 15 Ω', `X_L = ${fmt(2 * Math.PI * TV.f * TV.L, 1)} Ω, φ = ${fmt(TV.phi, 1)}°`],
    ['P ; Q ; S (bobin)', `${fmt(TV.P, 3)} W ; ${fmt(TV.Q, 3)} var ; ${fmt(TV.S, 3)} VA`, 'I²r ; I²ωL ; V_Z·I'],
    ['cos φ (bobin)', fmt(TV.pf, 3), 'r_L/|Z|'],
  ],
  procedure: [
    '1. Üç multimetreyi AC (RMS) kademesine al: V kaynak uçlarını, V_R ölçü direncini, V_Z bobini ölçsün.',
    '2. V, V_R ve V_Z’yi oku; V_R + V_Z’nin V’den büyük olduğuna dikkat et (fazörler aynı fazda değil).',
    '3. I = V_R/R ve P = (V² − V_R² − V_Z²)/(2R)’yi hesapla.',
    '4. cos φ, S ve Q’yu hesapla; fazör üçgenini ölçekli çiz.',
    '5. P’yi I²·r_L ile karşılaştır.',
    '6. Bobine 47 µF seri kondansatör ekleyerek (rezonansa yaklaşarak) ölçümü tekrarla ve güç faktörünün nasıl değiştiğini yorumla.',
  ],
  expected: [
    EXP,
    ['V (kaynak uçları)', `${fmt(TV.Vt, 2)} V`, `${fmt(S.tv.v, 2)} V`],
    ['V_R', `${fmt(TV.VR, 2)} V`, `${fmt(S.tv.vr, 2)} V`],
    ['V_Z', `${fmt(TV.VZ, 2)} V`, `${fmt(S.tv.vz, 2)} V`],
    ['P (üç voltmetre)', `${fmt(TV.P, 3)} W`, `${fmt(S.tv.p, 3)} W`],
    ['cos φ', fmt(TV.pf, 3), fmt(S.tv.pf, 3)],
  ],
  questions: [
    'Üç voltmetre yönteminde hata neden V_R ≈ V_Z seçildiğinde en küçüktür? Bu devrede ölçü direncini nasıl seçerdin?',
    'Gerilimlerden birindeki %1 okuma hatası P’de yüzde kaç hataya yol açar?',
    'Aynı yöntemin akım karşılığı (üç ampermetre yöntemi) nasıl kurulur?',
    'Bobinin demir çekirdeği olsaydı ölçülen P neden I²·r_L’den büyük çıkardı?',
    'Karmaşık güç S = V·I* ile P + jQ’yu fazörlerden yeniden hesapla.',
  ],
};

// ---------------------------------------------------------------- 12
const TR_REPORT = {
  aim: 'Yüksek çıkış dirençli bir yükseltecin 8 Ω hoparlöre en çok gücü aktarması için çıkış trafosunun sarım oranını empedans yansıtmayla seçmek; farklı oranlarda yük gücünü ölçüp en uygun oranı doğrulamak.',
  theory: [
    'İdeal trafo: V_s/V_p = N_s/N_p = k, I_p = k·I_s; sekonderdeki Z_L primerden Z_L/k² olarak görünür',
    'Maksimum güç aktarımı: Z_L/k² = R_kaynak → k = √(R_L/R_kaynak)',
    'P_max = V_rms²/(4·R_kaynak); doğrudan bağlantıda (k = 1) yükün aldığı güç R_L ≪ R_kaynak olduğu için çok küçüktür',
    'Gerçek trafo: sargı dirençleri (0,5 Ω / 0,2 Ω) ve 2 H mıknatıslanma endüktansı. 1 kHz’de X_m ≈ 12,6 kΩ ≫ 800 Ω olduğu için etkisi küçüktür',
  ],
  design: [
    HDR,
    ['Kaynak', '10 V tepe, 1 kHz; 50 Ω + 750 Ω', 'Tüp/transistörlü katın 800 Ω çıkış direnci'],
    ['k_opt = √(R_L/R_kaynak)', fmt(TR.kopt, 3), 'Listedeki 10:1 (N_s/N_p = 0,1)'],
    ['P_max', `${fmt(TR.Pmax * 1000, 2)} mW`, 'V_rms²/(4·800 Ω)'],
    ['Yansıyan direnç (k = 1 / 0,5 / 0,1)', `${fmt(TR.r[1].Zin, 0)} / ${fmt(TR.r[0.5].Zin, 0)} / ${fmt(TR.r[0.1].Zin, 0)} Ω`, '8 Ω/k²'],
    ['Hoparlör', '8 Ω, 1 W', 'Güç direnç olarak modellendi'],
  ],
  procedure: [
    '1. Trafoyu 1:1 yap; V_L ve V_P’yi (AC RMS) oku, P_L = V_L²/8 Ω’u hesapla.',
    '2. Oranı 2:1 (0,5) ve 10:1 (0,1) yaparak ölçümü tekrarla.',
    '3. Her oranda primerden görünen direnci V_P ve kaynak akımından (V_R_o/R_o) hesapla; 8/k² ile karşılaştır.',
    '4. P_L – k eğrisini çiz ve en büyük gücün k_opt’ta olduğunu göster.',
    '5. Jeneratör frekansını 50 Hz’e indir: mıknatıslanma endüktansının (X_m ≈ 628 Ω) yansıyan dirençle paralel kalıp gücü nasıl düşürdüğünü ölç.',
  ],
  expected: [
    EXP,
    ['P_L (k = 1)', `${fmt(TR.r[1].P * 1000, 3)} mW`, `${fmt(S.tr.p1, 3)} mW`],
    ['P_L (k = 0,5)', `${fmt(TR.r[0.5].P * 1000, 3)} mW`, `${fmt(S.tr.p05, 3)} mW`],
    ['P_L (k = 0,1)', `${fmt(TR.r[0.1].P * 1000, 2)} mW`, `${fmt(S.tr.p01, 2)} mW`],
    ['P_max (kuram)', `${fmt(TR.Pmax * 1000, 2)} mW`, '—'],
  ],
  questions: [
    'k = 0,1’de güç neden P_max’ın biraz altında kalır? Sargı dirençlerinin ve X_m’nin payını ayrı ayrı hesapla.',
    'Bir ses yükseltecinde trafonun alt kesim frekansını mıknatıslanma endüktansı nasıl belirler?',
    'Üç fazlı yıldız bağlı bir yükte faz ve hat gerilimi arasındaki √3 ilişkisini fazörle göster.',
    'Ses frekans bandında (20 Hz–20 kHz) neden geniş bantlı çıkış trafoları pahalıdır?',
    'Modern transistör yükselteçleri neden çıkış trafosuz (doğrudan 8 Ω) çalışabilir?',
  ],
};

// ---------------------------------------------------------------- 13
const DI_REPORT = {
  aim: 'Bir 1N4148 sinyal diyotunun ileri I–V eğrisini üç dekad akımda ölçüp Shockley denkleminin parametrelerini (ideallik katsayısı n, doyma akımı I_S) çıkarmak ve çalışma noktasındaki dinamik direnci hesaplamak.',
  theory: [
    'Shockley: I_D = I_S·(e^(V_D/(n·V_T)) − 1), V_T = kT/q ≈ 25,85 mV (25 °C)',
    'Yük doğrusu: I_D = (V_s − V_D)/R; çalışma noktası diyot eğrisiyle kesişimdir (yineleme ya da ikiye bölme ile)',
    'Akım 10 kat artınca V_D, n·V_T·ln 10 kadar artar: n = ΔV_D/(V_T·ln(I₂/I₁))',
    'Dinamik direnç r_d = dV_D/dI_D = n·V_T/I_D; küçük sinyalde diyot bu dirençle modellenir',
  ],
  design: [
    HDR,
    ['V_s ; R_s', '5 V ; 47 kΩ / 4,7 kΩ / 470 Ω', 'Yaklaşık 0,1 / 1 / 10 mA: üç dekad'],
    ['Model n ; I_S', `${fmt(DI.n, 2)} ; ${fmt(DI.Is * 1e9, 2)} nA`, 'Simülatörün 1N4148 modeli (10 mA’de 0,72 V)'],
    ['Dekad başına artış', `${fmt(DI.slope * 1000, 0)} mV`, 'n·V_T·ln 10'],
    ['r_d (1 mA)', `${fmt(DI.rd(DI.pts[1].I), 1)} Ω`, 'n·V_T/I_D'],
    ['Ölçü aletleri', 'Ampermetre 0,01 Ω ; voltmetre 10 MΩ', '0,1 mA’de voltmetre akımı ≈ 50 nA, ihmal edilebilir'],
  ],
  procedure: [
    '1. R_s = 47 kΩ ile V_D ve I_D’yi oku.',
    '2. R_s’yi 4,7 kΩ ve 470 Ω yaparak ölçümü tekrarla.',
    '3. Noktaları yarı logaritmik eksende (log I – V) çiz; doğrunun eğiminden n’yi bul.',
    '4. Orta noktadan I_S = I_D/e^(V_D/(nV_T))’yi hesapla.',
    '5. Her noktada yük doğrusu + Shockley denklemini yinelemeyle çöz ve ölçümle karşılaştır; sabit 0,7 V modelinin akım hatasını hesapla.',
    '6. 1 mA’de r_d’yi hem formülden hem de R_s’yi %10 değiştirip ΔV/ΔI’dan bul.',
  ],
  expected: [
    EXP,
    ['V_D (47 kΩ, ≈ 0,1 mA)', `${fmt(DI.pts[0].V, 4)} V`, `${fmt(S.di.v0, 4)} V`],
    ['V_D (4,7 kΩ, ≈ 1 mA)', `${fmt(DI.pts[1].V, 4)} V`, `${fmt(S.di.v1, 4)} V`],
    ['V_D (470 Ω, ≈ 9 mA)', `${fmt(DI.pts[2].V, 4)} V`, `${fmt(S.di.v2, 4)} V`],
    ['n (eğimden)', fmt(DI.n, 3), fmt(S.di.n, 3)],
    ['I_S', `${fmt(DI.Is * 1e9, 2)} nA`, `${fmt(S.di.is, 2)} nA`],
  ],
  questions: [
    'Gerçek 1N4148’de çok yüksek akımlarda (> 50 mA) log I – V doğrusu neden bükülür (seri direnç)? Bu etkiyi modele nasıl eklersin?',
    'Sıcaklık 25 °C’den 75 °C’ye çıkınca sabit akımda V_D yaklaşık ne kadar değişir (≈ −2 mV/°C)? Diyot termometresi nasıl yapılır?',
    'n = 1 olan ideal bir diyotta dekad başına artış ne olurdu?',
    'Küçük sinyal r_d’yi kullanarak bir diyotlu zayıflatıcının (akımla ayarlı direnç) kazancını hesapla.',
    'Ölçümde voltmetreyi ampermetreden önce (kaynak tarafına) bağlasaydın hangi akımda hata belirgin olurdu?',
  ],
};

// ---------------------------------------------------------------- 14
const BJ_REPORT = {
  aim: 'Gerilim bölücü ve emetör direnciyle kutuplanmış bir BJT’yi LED dizisi için sabit akım kaynağı olarak kullanmak; Q noktasını Thevenin eşdeğeriyle hesaplayıp ölçmek, kollektör yükünden ve β’dan bağımsızlığını göstermek.',
  theory: [
    'Baz bölücünün Thevenin eşdeğeri: V_BB = V_CC·R2/(R1 + R2), R_BB = R1 ∥ R2',
    'Giriş çevresi: V_BB = I_B·R_BB + V_BE + I_E·R_E ⇒ I_C ≈ (V_BB − V_BE)/(R_E + R_BB/β)',
    'R_E ≫ R_BB/β ise I_C β’dan neredeyse bağımsızdır (emetör geri beslemesi); kollektör tarafındaki yük I_C’yi değiştirmez',
    'Aktif bölgede kalma şartı: V_CE = V_CC − n·V_LED − V_E > ≈ 0,3 V',
    'V_BE, Ebers–Moll ilişkisinden I_C = I_S·e^(V_BE/V_T) ile yinelemeli çözülür',
  ],
  design: [
    HDR,
    ['V_CC ; R1 ; R2', '12 V ; 10 kΩ ; 3,3 kΩ', `V_BB = ${fmt(BJ.Vbb, 3)} V, R_BB = ${fmt(BJ.Rbb / 1000, 2)} kΩ`],
    ['R_E', `${BJ.RE} Ω`, `Kaba hesap (V_BE = 0,7 V, R_BB ihmal): I_C ≈ ${mA(BJ.ideal, 1)}`],
    ['V_BE ; I_C (BC547, β = 250)', `${fmt(BJ.a.vbe, 3)} V ; ${mA(BJ.a.Ic, 2)}`, 'Model I_S = 10 fA ile yinelemeli çözüm'],
    ['I_C (2N2222, β = 150)', mA(BJ.c.Ic, 2), `β %40 düşünce I_C %${fmt((1 - BJ.c.Ic / BJ.a.Ic) * 100, 1)} düşer`],
    ['3 kırmızı LED ; V_CE', `${fmt(BJ.a.vled, 2)} V/LED ; ${fmt(BJ.a.Vce, 2)} V`, 'Transistör aktif bölgede, LED başına ≈ 20 mA'],
  ],
  procedure: [
    '1. Thevenin eşdeğerini çıkar ve I_C, V_E, V_CE’yi önce kaba (V_BE = 0,7 V), sonra yinelemeli olarak hesapla.',
    '2. Devreyi çalıştır; I_C ve V_CE’yi oku.',
    '3. "LED3 köprüsü"nü kapat (2 LED): I_C’nin değişmediğini, V_CE’nin bir LED gerilimi kadar arttığını göster.',
    '4. Köprüyü aç, transistör modelini 2N2222 (β = 150) yap: I_C’deki değişimi ölç.',
    '5. V_CC’yi 9 V’a düşür: hem V_BB’nin hem I_C’nin orantılı düştüğünü göster; bölücü yerine zener referansı öner.',
    '6. Kaç LED’e kadar transistörün aktif bölgede kaldığını hesapla.',
  ],
  expected: [
    EXP,
    ['I_C (BC547, 3 LED)', mA(BJ.a.Ic, 2), `${fmt(S.bj.ic, 2)} mA`],
    ['V_CE (3 LED)', `${fmt(BJ.a.Vce, 2)} V`, `${fmt(S.bj.vce, 2)} V`],
    ['V_CE (2 LED)', `${fmt(BJ.b.Vce, 2)} V`, `${fmt(S.bj.vce2, 2)} V`],
    ['I_C (2N2222, 3 LED)', mA(BJ.c.Ic, 2), `${fmt(S.bj.ic2, 2)} mA`],
  ],
  questions: [
    'R_E = 0 (yalnız bölücü) olsaydı β’nın 250’den 150’ye düşmesi I_C’yi ne kadar değiştirirdi?',
    'Kaynak gerilimi değişimine karşı I_C’yi sabitlemek için R2 yerine hangi eleman (zener, iki diyot) konulabilir? İki diyotlu çözüm V_BE’nin sıcaklık kaymasını nasıl dengeler?',
    'Transistörde harcanan güç ve ısınma kaç LED’de en büyük olur?',
    'Bu devre neden bir "akım aynası" ya da LED sürücü entegresiyle (ör. sabit akım çipleri) değiştirilir?',
    'Aynı Q noktasını 2N7000 MOSFET ile kurmak için kaynak direncini nasıl seçerdin?',
  ],
};

// ======================================================================================
/** Ders ↔ proje, açıklama, föy */
export const UNI_META = {
  'Wheatstone köprüsüyle PT100 ölçümü: düğüm analizi': {
    lvl: 3,
    lesson: 'l14-dugum',
    desc: `5 V beslemeli Wheatstone köprüsündeki PT100 (50 °C’de ${fmt(WB.Rx, 2)} Ω) ve 100 Ω galvanometre kolu düğüm analiziyle çözülür: V_A ≈ ${fmt(WB.s.VA, 2)} V, V_B ≈ ${fmt(WB.s.VB, 2)} V, I_g ≈ ${fmt(Math.abs(WB.s.Ig) * 1000, 2)} mA; R3 = R_x’te köprü dengelenir.`,
    report: WB_REPORT,
  },
  'Paralel iki akü: çevre akımlarıyla akım paylaşımı': {
    lvl: 3,
    lesson: 'l14-cevre',
    desc: `12,6 V / 0,47 Ω ve 12,4 V / 1 Ω’luk iki akü 22 Ω yükü birlikte besler: göz akımlarıyla I_A ≈ ${fmt(BAT.on.iA * 1000, 0)} mA, I_B ≈ ${fmt(BAT.on.iB * 1000, 0)} mA. Yük kalkınca güçlü akü zayıfını ≈ ${fmt(BAT.off.iA * 1000, 0)} mA ile şarj eder.`,
    report: BAT_REPORT,
  },
  'Süperpozisyonla ADC seviye kaydırıcı (±10 V → 0–5 V)': {
    lvl: 3,
    lesson: 'l14-superpozisyon',
    desc: `20k / 10k / 20k dirençler ±10 V sinyali V_in/4 + 2,5 V’a çevirir; giriş ve 5 V referansın katkıları ayrı ayrı ölçülüp toplanır. Çıkış ≈ ${fmt(LS.lo, 2)}–${fmt(LS.hi, 2)} V.`,
    report: LS_REPORT,
  },
  'Bölücü çıkışında yükleme hatası: Thevenin ile iki yük yöntemi': {
    lvl: 3,
    lesson: 'l14-thevenin',
    desc: `47k / 100k bölücünün çıkışı V_th = ${fmt(LD.Vth, 2)} V, R_th ≈ ${fmt(LD.Rth / 1000, 1)} kΩ’luk bir kaynaktır: 10 kΩ yükte gerilim %${fmt(LD.err(1e4), 0)} düşer. V_th ve R_th kısa devre yapılmadan iki yük ölçümüyle bulunur.`,
    report: LD_REPORT,
  },
  'Araç tavan lambası gecikmesi: RC deşarjı ve MOSFET eşiği': {
    lvl: 3,
    lesson: 'l15-rc',
    desc: `Kapı kapanınca 47 µF, 100 kΩ üzerinden boşalır (τ ≈ ${fmt(DL.tau, 1)} s); 2N7000’in kapısı ${fmt(DL.Vth, 1)} V eşiğin altına inince beyaz LED söner: t ≈ τ·ln(V₀/V_th) ≈ ${fmt(DL.tOff, 1)} s.`,
    report: DL_REPORT,
  },
  'Solenoit sürücü: RL akım yükselişi ve serbest geçiş diyotu': {
    lvl: 3,
    lesson: 'l15-rl',
    desc: `2 H / 20 Ω bobinin akımı τ = L/R ≈ ${fmt(SOL.tauOn * 1000, 0)} ms ile ${fmt(SOL.Iinf * 1000, 0)} mA’e yükselir. Kesince akım 1N4007 üzerinden söner; seri 47 Ω söndürmeyi ≈ ${fmt(SOL.slow.t63 * 1000, 0)} ms’den ≈ ${fmt(SOL.fast.t63 * 1000, 0)} ms’ye kısaltır, bedeli ≈ ${fmt(Math.abs(SOL.fast.Vpk), 0)} V ters gerilim.`,
    report: SOL_REPORT,
  },
  'Sönümlü salınımdan bobin ölçümü: L ve sargı direnci': {
    lvl: 3,
    lesson: 'l15-rlc',
    desc: `Bilinmeyen bobin 22 µF ile seri RLC yapılır; basamak cevabındaki ≈ ${fmt(RD.fd, 1)} Hz salınımın periyodu ve logaritmik azalmasından (Δ ≈ ${fmt(RD.delta, 2)}) L = ${RD.L} H ve R ≈ ${RD.rL} Ω geri bulunur.`,
    report: RD_REPORT,
  },
  'Kritik sönüm tasarımı: aşmasız en hızlı oturma': {
    lvl: 3,
    lesson: 'l15-sonum',
    desc: `10 H / 10 µF seri RLC’de kritik direnç 2√(L/C) = ${fmt(CD.Rc / 1000, 0)} kΩ: aşma olmadan %2 bandına ≈ ${fmt(CD.m[2000].ts * 1000, 0)} ms’de oturur. 200 Ω’da %${fmt(CD.m[200].os, 0)} aşma ve ≈ ${fmt(CD.m[200].ts * 1000, 0)} ms, 10 kΩ’da ≈ ${fmt(CD.m[10000].ts * 1000, 0)} ms.`,
    report: CD_REPORT,
  },
  'Laplace ile iki katlı RC süzgeç: kutuplar ve kısmi kesirler': {
    lvl: 3,
    lesson: 'l15-laplace',
    desc: `İki katlı 10 kΩ / 10 µF süzgecin H(s) kutupları ${fmt(LP.p1, 2)} ve ${fmt(LP.p2, 2)} 1/s; kısmi kesirlerle bulunan v₂(t) ölçülen basamak cevabıyla örtüşür (%63,2 süresi ≈ ${fmt(LP.t63 * 1000, 0)} ms).`,
    report: LP_REPORT,
  },
  'Fazörle RC faz kaydırma ağı: 180° ve 1/29': {
    lvl: 3,
    lesson: 'l16-fazor',
    desc: `10 kΩ / 10 nF’lık üç CR kademesi f₀ = 1/(2π√6·RC) ≈ ${fmt(PS.f0, 0)} Hz’de girişi 180° çevirir ve 1/29’a zayıflatır; fazör hesabı osiloskopta genlik oranı ve faz farkıyla doğrulanır.`,
    report: PS_REPORT,
  },
  'Üç voltmetre yöntemiyle bobinin aktif gücü': {
    lvl: 3,
    lesson: 'l16-guc',
    desc: `12 V / 50 Hz’de 10 Ω ölçü direnci ve 100 mH / 15 Ω bobin: üç AC voltmetre okumasından P = (V² − V_R² − V_Z²)/2R ≈ ${fmt(TV.P, 2)} W ve cos φ ≈ ${fmt(TV.pf, 2)} bulunur; sonuç I²·r ile aynıdır.`,
    report: TV_REPORT,
  },
  'Trafo ile hoparlör empedans uydurma (800 Ω → 8 Ω)': {
    lvl: 3,
    lesson: 'l16-trafo',
    desc: `800 Ω çıkış dirençli kaynak 8 Ω hoparlörü doğrudan (1:1) ancak ≈ ${fmt(TR.r[1].P * 1000, 1)} mW ile sürer; N_s/N_p = 0,1’lik trafo yükü 800 Ω gösterir ve güç ≈ ${fmt(TR.r[0.1].P * 1000, 1)} mW’a (P_max ${fmt(TR.Pmax * 1000, 1)} mW) çıkar.`,
    report: TR_REPORT,
  },
  '1N4148 I–V karakterizasyonu: I_S, n ve dinamik direnç': {
    lvl: 3,
    lesson: 'l17-diyot',
    desc: `5 V ve 47k / 4,7k / 470 Ω ile 1N4148’in 0,1–10 mA’deki ileri gerilimleri ölçülür: dekad başına ≈ ${fmt(DI.slope * 1000, 0)} mV artıştan n ≈ ${fmt(DI.n, 1)}, I_S ≈ ${fmt(DI.Is * 1e9, 1)} nA; 1 mA’de r_d ≈ ${fmt(DI.rd(DI.pts[1].I), 0)} Ω.`,
    report: DI_REPORT,
  },
  'BJT sabit akımlı LED sürücü: β’dan bağımsız Q noktası': {
    lvl: 3,
    lesson: 'l17-bjt-kutup',
    desc: `10k / 3,3k bölücü ve 100 Ω emetör direnciyle BC547 üç kırmızı LED’i ≈ ${fmt(BJ.a.Ic * 1000, 1)} mA ile sürer; LED sayısı değişince I_C sabit kalır, β 250 → 150 (2N2222) olunca yalnız %${fmt((1 - BJ.c.Ic / BJ.a.Ic) * 100, 0)} düşer.`,
    report: BJ_REPORT,
  },
};
/** lvl 1–3 projeler (bu partide yok: hepsi üniversite föylü) */
export const META = {};

/** Proje adları ve açıklamalarının İngilizcesi (i18n-extra.js'e bağlı) */
const EN_TEXT = {
  'Wheatstone köprüsüyle PT100 ölçümü: düğüm analizi': [
    'PT100 measurement with a Wheatstone bridge: nodal analysis',
    `A PT100 (${fe(WB.Rx, 2)} Ω at 50 °C) in a 5 V Wheatstone bridge with a 100 Ω galvanometer branch is solved by nodal analysis: V_A ≈ ${fe(WB.s.VA, 2)} V, V_B ≈ ${fe(WB.s.VB, 2)} V, I_g ≈ ${fe(Math.abs(WB.s.Ig) * 1000, 2)} mA; the bridge balances at R3 = R_x.`,
  ],
  'Paralel iki akü: çevre akımlarıyla akım paylaşımı': [
    'Two batteries in parallel: current sharing by mesh analysis',
    `A 12.6 V / 0.47 Ω and a 12.4 V / 1 Ω battery feed a 22 Ω load together: mesh currents give I_A ≈ ${fe(BAT.on.iA * 1000, 0)} mA, I_B ≈ ${fe(BAT.on.iB * 1000, 0)} mA. With the load removed the stronger battery charges the weaker one at ≈ ${fe(BAT.off.iA * 1000, 0)} mA.`,
  ],
  'Süperpozisyonla ADC seviye kaydırıcı (±10 V → 0–5 V)': [
    'ADC level shifter by superposition (±10 V → 0–5 V)',
    `20k / 10k / 20k resistors turn a ±10 V signal into V_in/4 + 2.5 V; the contributions of the input and the 5 V reference are measured separately and added. Output ≈ ${fe(LS.lo, 2)}–${fe(LS.hi, 2)} V.`,
  ],
  'Bölücü çıkışında yükleme hatası: Thevenin ile iki yük yöntemi': [
    'Loading error at a divider output: Thevenin and the two-load method',
    `The output of a 47k / 100k divider is a source with V_th = ${fe(LD.Vth, 2)} V and R_th ≈ ${fe(LD.Rth / 1000, 1)} kΩ: a 10 kΩ load drops the voltage by ${fe(LD.err(1e4), 0)} %. V_th and R_th are found from two load measurements without a short circuit.`,
  ],
  'Araç tavan lambası gecikmesi: RC deşarjı ve MOSFET eşiği': [
    'Car dome light delay: RC discharge and MOSFET threshold',
    `When the door closes, 47 µF discharges through 100 kΩ (τ ≈ ${fe(DL.tau, 1)} s); the white LED goes out when the 2N7000 gate falls below its ${fe(DL.Vth, 1)} V threshold: t ≈ τ·ln(V₀/V_th) ≈ ${fe(DL.tOff, 1)} s.`,
  ],
  'Solenoit sürücü: RL akım yükselişi ve serbest geçiş diyotu': [
    'Solenoid driver: RL current rise and freewheeling diode',
    `The current of a 2 H / 20 Ω coil rises to ${fe(SOL.Iinf * 1000, 0)} mA with τ = L/R ≈ ${fe(SOL.tauOn * 1000, 0)} ms. At turn-off it decays through a 1N4007; a series 47 Ω shortens the decay from ≈ ${fe(SOL.slow.t63 * 1000, 0)} ms to ≈ ${fe(SOL.fast.t63 * 1000, 0)} ms at the cost of ≈ ${fe(Math.abs(SOL.fast.Vpk), 0)} V reverse voltage.`,
  ],
  'Sönümlü salınımdan bobin ölçümü: L ve sargı direnci': [
    'Measuring an inductor from damped ringing: L and winding resistance',
    `An unknown coil forms a series RLC with 22 µF; from the period and logarithmic decrement (Δ ≈ ${fe(RD.delta, 2)}) of the ≈ ${fe(RD.fd, 1)} Hz ringing in the step response, L = ${RD.L} H and R ≈ ${RD.rL} Ω are recovered.`,
  ],
  'Kritik sönüm tasarımı: aşmasız en hızlı oturma': [
    'Critical damping design: fastest settling without overshoot',
    `In a 10 H / 10 µF series RLC the critical resistance 2√(L/C) is ${fe(CD.Rc / 1000, 0)} kΩ: it settles to the 2 % band in ≈ ${fe(CD.m[2000].ts * 1000, 0)} ms without overshoot. 200 Ω gives ${fe(CD.m[200].os, 0)} % overshoot and ≈ ${fe(CD.m[200].ts * 1000, 0)} ms, 10 kΩ ≈ ${fe(CD.m[10000].ts * 1000, 0)} ms.`,
  ],
  'Laplace ile iki katlı RC süzgeç: kutuplar ve kısmi kesirler': [
    'Two-stage RC filter by Laplace: poles and partial fractions',
    `The H(s) of a two-stage 10 kΩ / 10 µF filter has poles at ${fe(LP.p1, 2)} and ${fe(LP.p2, 2)} 1/s; v₂(t) from partial fractions matches the measured step response (63.2 % time ≈ ${fe(LP.t63 * 1000, 0)} ms).`,
  ],
  'Fazörle RC faz kaydırma ağı: 180° ve 1/29': [
    'RC phase-shift network by phasors: 180° and 1/29',
    `Three 10 kΩ / 10 nF CR sections invert the input by 180° and attenuate it to 1/29 at f₀ = 1/(2π√6·RC) ≈ ${fe(PS.f0, 0)} Hz; the phasor result is checked on the oscilloscope by amplitude ratio and phase difference.`,
  ],
  'Üç voltmetre yöntemiyle bobinin aktif gücü': [
    'Real power of a coil by the three-voltmeter method',
    `12 V / 50 Hz, a 10 Ω sense resistor and a 100 mH / 15 Ω coil: three AC voltmeter readings give P = (V² − V_R² − V_Z²)/2R ≈ ${fe(TV.P, 2)} W and cos φ ≈ ${fe(TV.pf, 2)}; the result equals I²·r.`,
  ],
  'Trafo ile hoparlör empedans uydurma (800 Ω → 8 Ω)': [
    'Speaker impedance matching with a transformer (800 Ω → 8 Ω)',
    `A source with 800 Ω output resistance drives an 8 Ω speaker directly (1:1) with only ≈ ${fe(TR.r[1].P * 1000, 1)} mW; an N_s/N_p = 0.1 transformer makes the load look like 800 Ω and the power rises to ≈ ${fe(TR.r[0.1].P * 1000, 1)} mW (P_max ${fe(TR.Pmax * 1000, 1)} mW).`,
  ],
  '1N4148 I–V karakterizasyonu: I_S, n ve dinamik direnç': [
    '1N4148 I–V characterization: I_S, n and dynamic resistance',
    `With 5 V and 47k / 4.7k / 470 Ω the forward voltage of a 1N4148 is measured at 0.1–10 mA: the ≈ ${fe(DI.slope * 1000, 0)} mV per decade rise gives n ≈ ${fe(DI.n, 1)}, I_S ≈ ${fe(DI.Is * 1e9, 1)} nA; r_d ≈ ${fe(DI.rd(DI.pts[1].I), 0)} Ω at 1 mA.`,
  ],
  'BJT sabit akımlı LED sürücü: β’dan bağımsız Q noktası': [
    'BJT constant-current LED driver: a β-independent Q point',
    `With a 10k / 3.3k divider and a 100 Ω emitter resistor a BC547 drives three red LEDs at ≈ ${fe(BJ.a.Ic * 1000, 1)} mA; I_C stays constant when the LED count changes and drops only ${fe((1 - BJ.c.Ic / BJ.a.Ic) * 100, 0)} % when β goes 250 → 150 (2N2222).`,
  ],
};
export const EN = {};
for (const [name, [en, enDesc]] of Object.entries(EN_TEXT)) {
  EN[name] = en;
  EN[UNI_META[name].desc] = enDesc;
}
