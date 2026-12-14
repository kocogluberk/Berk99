// Soru Bankası — Seviye 30: Nümerik Analiz ve Bilgisayar Programlama (üniversite)
// Tüm sayılar aşağıdaki sabitlerden hesaplanır; verify ikinci bir yoldan (farklı formül / elle doğrulanmış sabit) denetler.
const fmt = (x, d = 2) => x.toFixed(d).replace('.', ',');
const fmtS = (x, d = 2) => (x < 0 ? '−' : '') + fmt(Math.abs(x), d);
const sci = (x, d = 3) => {
  const [m, e] = x.toExponential(d).split('e');
  const ee = Number(e);
  return `${fmtS(Number(m), d)}·10${ee < 0 ? '⁻' : ''}${String(Math.abs(ee)).replace(/\d/g, (c) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[c])}`;
};

// ================================================================ 30.1 kök bulma
const NVT = 1.9 * 0.02585;
const IS = 0.1 / Math.exp(0.72 / NVT);
const fD = (v, R) => IS * (Math.exp(v / NVT) - 1) - (5 - v) / R;
const dfD = (v, R) => (IS / NVT) * Math.exp(v / NVT) + 1 / R;
function newton(R, v0 = 0.7) {
  let v = v0;
  let k = 0;
  let dv = 1;
  while (Math.abs(dv) > 1e-6 && k < 500) {
    dv = fD(v, R) / dfD(v, R);
    v -= dv;
    k++;
  }
  return { v, k };
}
function bisect(R, a, b, eps) {
  let k = 0;
  while (b - a > eps) {
    const c = (a + b) / 2;
    if (fD(c, R) > 0) b = c;
    else a = c;
    k++;
  }
  return { v: (a + b) / 2, k };
}
const VD = newton(1000);
const VDb = bisect(1000, 0, 1, 1e-9).v; // bağımsız: çok dar ikiye bölme
const ID = (5 - VD.v) / 1000;
const ID2 = IS * (Math.exp(VD.v / NVT) - 1);
const VD220 = newton(220);
const ID220 = (5 - VD220.v) / 220;
const ID220b = IS * (Math.exp(VD220.v / NVT) - 1);
const V03 = newton(1000, 0.3);
const V03_1 = 0.3 - fD(0.3, 1000) / dfD(0.3, 1000);
const BIS1 = Math.ceil(Math.log2(1 / 0.001));
const BIS2 = Math.ceil(Math.log2(2 / 1e-4));
const f05 = fD(0.5, 1000);
const f06 = fD(0.6, 1000);
const N1 = 0.7 - fD(0.7, 1000) / dfD(0.7, 1000);
const numDer = (v) => (fD(v + 1e-7, 1000) - fD(v - 1e-7, 1000)) / 2e-7;
const N1b = 0.7 - fD(0.7, 1000) / numDer(0.7);
const SEC = 0.6 - (f06 * (0.6 - 0.5)) / (f06 - f05);
const SECb = (0.5 * f06 - 0.6 * f05) / (f06 - f05);

// ================================================================ 30.2 Gauss eleme
const RK = [1, 2.2, 1, 4.7, 3.3, 2.2, 4.7]; // kΩ
const [R1, R2, R3, R4, R5, R6, R7] = RK;
const G0 = [
  [1 / R1 + 1 / R2 + 1 / R4, -1 / R2, 0],
  [-1 / R2, 1 / R2 + 1 / R3 + 1 / R5, -1 / R3],
  [0, -1 / R3, 1 / R3 + 1 / R6 + 1 / R7],
];
const b0 = [5 / R1, 0, 5 / R7];
function gauss(A0, bb) {
  const A = A0.map((r) => r.slice());
  const b = bb.slice();
  const n = b.length;
  const ms = [];
  for (let k = 0; k < n - 1; k++)
    for (let i = k + 1; i < n; i++) {
      const m = A[i][k] / A[k][k];
      ms.push(m);
      for (let j = k; j < n; j++) A[i][j] -= m * A[k][j];
      b[i] -= m * b[k];
    }
  const x = new Array(n).fill(0);
  for (let i = n - 1; i >= 0; i--) {
    let s = b[i];
    for (let j = i + 1; j < n; j++) s -= A[i][j] * x[j];
    x[i] = s / A[i][i];
  }
  return { U: A, c: b, x, ms };
}
const det3 = (M) =>
  M[0][0] * (M[1][1] * M[2][2] - M[1][2] * M[2][1]) - M[0][1] * (M[1][0] * M[2][2] - M[1][2] * M[2][0]) + M[0][2] * (M[1][0] * M[2][1] - M[1][1] * M[2][0]);
const cramer = (M, b) => {
  const D = det3(M);
  return [0, 1, 2].map((c) => det3(M.map((row, i) => row.map((v, j) => (j === c ? b[i] : v)))) / D);
};
const GS = gauss(G0, b0);
const CR = cramer(G0, b0);
const V2kcl = (GS.x[0] / R2 + GS.x[2] / R3) / G0[1][1];
const U11 = G0[1][1] - (G0[1][0] * G0[0][1]) / G0[0][0];
// 2×2 el örneği
const H2 = { A: [[3, -1], [-1, 2]], b: [10, 0] };
const H2g = (() => {
  const m = H2.A[1][0] / H2.A[0][0];
  const a22 = H2.A[1][1] - m * H2.A[0][1];
  const b2 = H2.b[1] - m * H2.b[0];
  const x2 = b2 / a22;
  const x1 = (H2.b[0] - H2.A[0][1] * x2) / H2.A[0][0];
  return { m, a22, b2, x1, x2 };
})();
const H2det = H2.A[0][0] * H2.A[1][1] - H2.A[0][1] * H2.A[1][0];
const H2x1c = (H2.b[0] * H2.A[1][1] - H2.A[0][1] * H2.b[1]) / H2det;
const H2x2c = (H2.A[0][0] * H2.b[1] - H2.b[0] * H2.A[1][0]) / H2det;
// işlem sayısı
const ops = (n) => {
  let s = 0;
  for (let k = 1; k < n; k++) s += (n - k) * (n - k + 1); // her satır: (n−k+1) çarpma (sağ taraf dahil)
  return s;
};
const OP100 = ops(100);
const OP1000 = ops(1000);
// küçük pivot, 3 anlamlı basamak
const r3 = (x) => Number(x.toPrecision(3));
const EPS = 1e-4;
const SP_noPiv = (() => {
  const m = r3(1 / EPS);
  const a22 = r3(1 - r3(m * 1));
  const b2 = r3(2 - r3(m * 1));
  const x2 = r3(b2 / a22);
  const x1 = r3(r3(1 - x2) / EPS);
  return { m, a22, b2, x1, x2 };
})();
const SP_piv = (() => {
  const m = r3(EPS / 1);
  const a22 = r3(1 - r3(m * 1));
  const b2 = r3(1 - r3(m * 2));
  const x2 = r3(b2 / a22);
  const x1 = r3(2 - x2);
  return { m, a22, b2, x1, x2 };
})();
const SP_x2 = (1 - 2 * EPS) / (1 - EPS);
const SP_x1 = 2 - SP_x2;

// ================================================================ 30.3 sayısal integral
const trap = (f, a, b, n) => {
  const h = (b - a) / n;
  let s = (f(a) + f(b)) / 2;
  for (let i = 1; i < n; i++) s += f(a + i * h);
  return s * h;
};
const simp = (f, a, b, n) => {
  const h = (b - a) / n;
  let s = f(a) + f(b);
  for (let i = 1; i < n; i++) s += (i % 2 ? 4 : 2) * f(a + i * h);
  return (s * h) / 3;
};
const T4 = trap(Math.sin, 0, Math.PI, 4);
const S4 = simp(Math.sin, 0, Math.PI, 4);
const T8 = trap(Math.sin, 0, Math.PI, 8);
const S8 = simp(Math.sin, 0, Math.PI, 8);
const E4 = 2 - T4;
const E8 = 2 - T8;
const ROM = T8 + (T8 - T4) / 3;
const TE = trap(Math.exp, 0, 1, 2);
const SE = simp(Math.exp, 0, 1, 2);
const EX = Math.E - 1;
const H_MAX = Math.sqrt((12 * 1e-4) / Math.PI);
const N_REQ = Math.ceil(Math.PI / H_MAX);
const E_REQ = 2 - trap(Math.sin, 0, Math.PI, N_REQ);
const E_PREV = 2 - trap(Math.sin, 0, Math.PI, N_REQ - 20);
const SIG = { V0: 2.5, Vm: 2, f: 50 };
const W = 2 * Math.PI * SIG.f;
const sig = (t) => SIG.V0 + SIG.Vm * Math.sin(W * t);
const RMS = Math.sqrt(SIG.V0 ** 2 + SIG.Vm ** 2 / 2);
const RMSnum = Math.sqrt(simp((t) => sig(t) ** 2, 0, 0.02, 200) / 0.02);
const RMS21 = Math.sqrt(trap((t) => sig(t) ** 2, 0, 0.02, 20) / 0.02);
const TW = 0.025;
const MEAN25 = SIG.V0 + (SIG.Vm * (1 - Math.cos(W * TW))) / (W * TW);
const MEAN25n = simp(sig, 0, TW, 1000) / TW;

// ================================================================ 30.4 diferansiyel denklemler
const TAU = 0.1;
const VS = 5;
const fode = (v, tau = TAU) => (VS - v) / tau;
const euler = (h, tEnd, tau = TAU) => {
  let v = 0;
  for (let i = 0; i < Math.round(tEnd / h); i++) v += h * fode(v, tau);
  return v;
};
const rk4 = (h, tEnd, tau = TAU) => {
  let v = 0;
  for (let i = 0; i < Math.round(tEnd / h); i++) {
    const k1 = fode(v, tau);
    const k2 = fode(v + (h * k1) / 2, tau);
    const k3 = fode(v + (h * k2) / 2, tau);
    const k4 = fode(v + h * k3, tau);
    v += (h * (k1 + 2 * k2 + 2 * k3 + k4)) / 6;
  }
  return v;
};
const exact = (t, tau = TAU) => VS * (1 - Math.exp(-t / tau));
const EU2 = euler(0.05, 0.1);
const EU2c = VS * (1 - (1 - 0.05 / TAU) ** 2);
const EX1 = exact(0.1);
const EU4 = euler(0.025, 0.1);
const EU4c = VS * (1 - 0.75 ** 4);
const errEu = (h) => euler(h, 0.1) - EX1;
const ERR_R = errEu(0.01) / errEu(0.005);
const RK1 = rk4(0.1, 0.1);
const RK1c = VS * (1 - (1 - 1 + 1 / 2 - 1 / 6 + 1 / 24));
const UN = { h: 0.25, n: 4 };
const UNv = euler(UN.h, UN.h * UN.n);
const UNc = VS * (1 - (1 - UN.h / TAU) ** UN.n);
const errRk = (h) => Math.abs(rk4(h, 0.1) - EX1);
const BE = { h: 0.25 };
const BEv = (VS * (BE.h / TAU)) / (1 + BE.h / TAU);
const BEv2 = (() => {
  // geri Euler: v1 = v0 + h·f(v1) → çöz (doğrusal): sabit nokta yinelemesi yerine Newton (tek adım, doğrusal olduğu için tam)
  const g = (v) => v - 0 - BE.h * fode(v);
  const dg = 1 + BE.h / TAU;
  return 0 - g(0) / dg;
})();
const BEex = exact(BE.h);

// ================================================================ 30.5 eğri uydurma
const ntcOhm = (t) => 10000 * Math.exp(3950 * (1 / (t + 273.15) - 1 / 298.15));
const adcOf = (t) => Math.round((1023 * 10000) / (ntcOhm(t) + 10000.05));
const TK = [20, 25, 30, 35, 40];
const AK = TK.map(adcOf);
function lsq(xs, ys) {
  const n = xs.length;
  const xo = xs.reduce((s, q) => s + q, 0) / n;
  const yo = ys.reduce((s, q) => s + q, 0) / n;
  let sxy = 0;
  let sxx = 0;
  for (let i = 0; i < n; i++) {
    sxy += (xs[i] - xo) * (ys[i] - yo);
    sxx += (xs[i] - xo) ** 2;
  }
  const a = sxy / sxx;
  return { a, b: yo - a * xo, xo, yo, sxy, sxx };
}
function lsqNormal(xs, ys) {
  const n = xs.length;
  const Sx = xs.reduce((s, q) => s + q, 0);
  const Sy = ys.reduce((s, q) => s + q, 0);
  const Sxx = xs.reduce((s, q) => s + q * q, 0);
  const Sxy = xs.reduce((s, q, i) => s + q * ys[i], 0);
  const a = (n * Sxy - Sx * Sy) / (n * Sxx - Sx * Sx);
  return { a, b: (Sy - a * Sx) / n };
}
const FIT = lsq(AK, TK);
const FITn = lsqNormal(AK, TK);
const adcRaw = (t) => (1023 * 10000) / (ntcOhm(t) + 10000);
const ADCSLOPE = (t) => adcRaw(t + 0.5) - adcRaw(t - 0.5); // basamak/°C
const A32 = adcOf(32);
const interpT = (adc) => {
  let i = 0;
  while (i < TK.length - 2 && adc > AK[i + 1]) i++;
  return TK[i] + ((TK[i + 1] - TK[i]) * (adc - AK[i])) / (AK[i + 1] - AK[i]);
};
const T32i = interpT(A32);
const T32l = FIT.a * A32 + FIT.b;
const T32ln = FITn.a * A32 + FITn.b;
const A60 = adcOf(60);
const T60l = FIT.a * A60 + FIT.b;
const TOY = { x: [0, 1, 2, 3], y: [1.0, 2.9, 5.1, 7.0] };
const TOYf = lsq(TOY.x, TOY.y);
const TOYn = lsqNormal(TOY.x, TOY.y);
const TOYres = TOY.x.map((x, i) => TOY.y[i] - (TOYf.a * x + TOYf.b));
const EXPD = { x: [0, 1, 2, 3] };
EXPD.y = EXPD.x.map((x) => Number((2 * Math.exp(0.5 * x)).toFixed(3)));
const EXPf = lsq(EXPD.x, EXPD.y.map(Math.log));
const EXP_A = Math.exp(EXPf.b);
const RN20 = Math.round(ntcOhm(20));
const RN40 = Math.round(ntcOhm(40));
const Bfit = Math.log(RN20 / RN40) / (1 / 293.15 - 1 / 313.15);
const XC = 1e-3;
const CAN_bad = Math.fround(1 - Math.fround(Math.cos(XC)));
const CAN_good = Math.fround(2 * Math.fround(Math.sin(XC / 2)) ** 2);
const CAN_true = 1 - Math.cos(XC);
const CAN_err = ((CAN_bad - CAN_true) / CAN_true) * 100;

export default {
  level: 30,
  lessons: [
    // ------------------------------------------------------------------ 30.1
    {
      id: 'l30-kok',
      intro: [
        { h: 'Neden kök bulma?' },
        { p: 'Seri diyot–direnç devresinde KVL: V_s = I·R + V_d. Diyot akımı Shockley denklemiyle verildiği için bilinmeyen V_d hem üstelin içinde hem dışında kalır; temel fonksiyonlarla kapalı çözüm yoktur. Denklem **f(v) = 0** biçimine getirilir ve kökü sayısal olarak aranır. Devre simülatörleri de doğrusal olmayan her elemanda aynı işi yapar.' },
        { formula: 'f(v) = I_s·(e^(v/nV_T) − 1) − (V_s − v)/R = 0', where: `f: düğümdeki KCL artığı (A). 1N4007 modeli: I_s ≈ ${sci(IS, 2)} A, n·V_T = 1,9 × 25,85 mV ≈ 49,1 mV; V_s = 5 V, R = 1 kΩ → kök ≈ ${fmt(VD.v, 4)} V.` },
        { h: 'İkiye bölme' },
        { p: 'f(a) ve f(b) zıt işaretliyse (sürekli f için) kök [a, b] içindedir. Orta nokta c = (a + b)/2’de f’nin işaretine bakılır ve kökü içeren yarı tutulur. Her adımda aralık yarıya iner: **garanti ama yavaş** (doğrusal yakınsama, her adımda 1 bit).' },
        { formula: 'n = ⌈ log₂((b − a)/ε) ⌉', where: 'n: aralığı ε’un altına indirmek için gereken adım. [0, 1] V ve ε = 1 mV için n = 10.' },
        { h: 'Newton–Raphson' },
        { formula: 'v_(k+1) = v_k − f(v_k) / f′(v_k)\ne_(k+1) ≈ (f″ / 2f′)·e_k²', where: 'Teğetin ekseni kestiği nokta yeni tahmindir. Köke yakınken hata her adımda karesiyle küçülür (ikinci dereceden yakınsama): doğru basamak sayısı kabaca ikiye katlanır.' },
        { table: { head: ['', 'İkiye bölme', 'Newton–Raphson'], rows: [['Gereken', 'işaret değiştiren aralık', 'f′ ve iyi bir başlangıç'], ['Yakınsama', 'doğrusal (adım başına ×½)', 'ikinci dereceden'], ['Güvenilirlik', 'her zaman yakınsar', 'kötü başlangıçta yavaşlar/ıraksar'], ['Dersin devresi (1 µV/1 mV)', '10 adım → 1 mV', `${VD.k} adım → 1 µV`]] } },
        { box: 'mistake', text: `Kötü başlangıç tahmini: v₀ = 0,3 V’ta eğri yatıktır, ilk Newton adımı ≈ ${fmt(V03_1, 1)} V’a fırlar; oradan her adım yalnız ≈ nV_T ≈ 49 mV geri döner ve ${V03.k} adım sürer. Pratikte adım sınırlama ya da ikiye bölmeyle karma (korumalı) Newton kullanılır.` },
        { box: 'tip', text: 'Durma ölçütü olarak hem |Δv| hem |f(v)| küçüklüğü denetlenmeli ve en çok adım sayısı (k < 200 gibi) konmalıdır; aksi hâlde ıraksayan bir yineleme sonsuz döngüye girer.' },
      ],
      questions: [
        {
          kind: 'kavram', diff: 1,
          q: 'Seri diyot–direnç devresinin çalışma noktası neden kapalı bir formülle değil de sayısal kök bulmayla hesaplanır? f(v) fonksiyonunun fiziksel anlamını açıkla.',
          solution: [
            'KVL’de diyot akımı yerine konunca V_s = R·I_s(e^(v/nV_T) − 1) + v elde edilir: v hem üstelin içinde hem dışında. Bu aşkın denklemin temel fonksiyonlarla çözümü yoktur.',
            'f(v) = I_diyot(v) − I_direnç(v) düğümdeki KCL artığıdır (birimi amper). Kökte iki akım eşittir: çalışma noktası.',
            'v kökten büyükse diyot fazla akım çeker (f > 0), küçükse f < 0: işaret kökün hangi tarafta kaldığını söyler; ikiye bölme bunu kullanır.',
          ],
          answer: 'v hem üstel içinde hem dışında olduğu için kapalı çözüm yoktur; f(v) KCL artığıdır ve kökü çalışma noktasıdır.',
        },
        {
          kind: 'hesap', diff: 1,
          q: 'İkiye bölme [0, 1] V aralığından başlıyor ve aralık 1 mV’un altına inince duruyor. Kaç adım gerekir?',
          given: ['b − a = 1 V', 'ε = 1 mV'],
          solution: [
            'n adım sonra aralık (b − a)/2ⁿ olur; 2ⁿ ≥ 1000 gerekir.',
            '2⁹ = 512 (aralık 1,95 mV, yetmez); 2¹⁰ = 1024 (0,98 mV < 1 mV).',
            `n = ⌈log₂ 1000⌉ = ${BIS1}.`,
          ],
          answer: `${BIS1} adım`,
          verify: [[BIS1, bisect(1000, 0, 1, 0.001).k, 0.001]],
        },
        {
          kind: 'hesap', diff: 1,
          q: '[0, 2] aralığında bir kökü 10⁻⁴ duyarlıkla bulmak için ikiye bölme kaç adım ister? Newton bu duyarlığa köke yakın bir başlangıçtan kabaca kaç adımda ulaşır?',
          given: ['b − a = 2', 'ε = 10⁻⁴'],
          solution: [
            `(b − a)/ε = 2·10⁴ → log₂(20000) = ${fmt(Math.log2(20000), 2)} → n = ${BIS2}.`,
            'Newton: hata 10⁻¹ → 10⁻² → 10⁻⁴ (her adımda karesi): köke yakın başlangıçtan 2–3 adım yeterlidir.',
          ],
          answer: `İkiye bölme ${BIS2} adım; Newton yalnız birkaç (≈ 3) adım`,
          verify: [[BIS2, 15, 0.001]],
        },
        {
          kind: 'hesap', diff: 2,
          q: 'Dersin devresinde (V_s = 5 V, R = 1 kΩ, 1N4007 modeli) f(0,5 V) ve f(0,6 V) değerlerini hesapla. Kök hangi aralıktadır? Bu aralıktan ilk ikiye bölme adımı nereye gider?',
          given: [`I_s ≈ ${sci(IS, 3)} A`, 'nV_T = 49,115 mV'],
          solution: [
            `f(0,5) = I_s·(e^(0,5/0,049115) − 1) − 4,5 mA = ${fmt(IS * (Math.exp(0.5 / NVT) - 1) * 1000, 3)} − 4,5 = ${fmtS(f05 * 1000, 3)} mA.`,
            `f(0,6) = ${fmt(IS * (Math.exp(0.6 / NVT) - 1) * 1000, 3)} − 4,4 = ${fmtS(f06 * 1000, 3)} mA.`,
            'İşaret değişiyor: kök [0,5; 0,6] V aralığında.',
            `c = 0,55 V: f(0,55) = ${fmtS(fD(0.55, 1000) * 1000, 3)} mA < 0 → yeni aralık [0,55; 0,6] V.`,
          ],
          answer: `f(0,5) ≈ ${fmtS(f05 * 1000, 2)} mA, f(0,6) ≈ ${fmtS(f06 * 1000, 2)} mA; kök [0,55; 0,6] V içinde`,
          verify: [[f05 * 1000, -3.365, 0.01], [f06 * 1000, 4.29, 0.01]],
        },
        {
          kind: 'hesap', diff: 2,
          q: 'Aynı devrede Newton–Raphson v₀ = 0,7 V’tan başlıyor. f(0,7), f′(0,7) ve ilk yinelemenin sonucu v₁ nedir?',
          given: ['f′(v) = (I_s/nV_T)·e^(v/nV_T) + 1/R'],
          solution: [
            `f(0,7) = ${fmt(IS * (Math.exp(0.7 / NVT) - 1) * 1000, 2)} mA − 4,3 mA = ${fmt(fD(0.7, 1000) * 1000, 2)} mA.`,
            `f′(0,7) = ${fmt(dfD(0.7, 1000) * 1000, 3)} mS (mA/V).`,
            `v₁ = 0,7 − ${fmt(fD(0.7, 1000) * 1000, 2)}/${fmt(dfD(0.7, 1000) * 1000, 3)} = ${fmt(N1, 4)} V.`,
            'Üstel eğri dışbükey olduğundan teğet kökün sağında kalır: Newton bu taraftan köke tek yönlü (monoton) yaklaşır.',
          ],
          answer: `v₁ ≈ ${fmt(N1, 4)} V`,
          verify: [[N1, N1b, 1e-4]],
        },
        {
          kind: 'hesap', diff: 2,
          q: 'Newton yinelemesi |Δv| ≤ 1 µV olana dek sürdürülürse kök ve diyot akımı ne olur? Sonucu, kökte diyot akımı ile direnç akımının eşit olmasıyla denetle.',
          given: ['V_s = 5 V, R = 1 kΩ', 'v₀ = 0,7 V'],
          solution: [
            `Yineleme ${VD.k} adımda durur: V_d = ${fmt(VD.v, 5)} V.`,
            `Direnç akımı (5 − V_d)/R = ${fmt(ID * 1000, 4)} mA.`,
            `Diyot akımı I_s(e^(V_d/nV_T) − 1) = ${fmt(ID2 * 1000, 4)} mA: eşit (f ≈ 0).`,
            `Bağımsız denetim: çok dar ikiye bölme ${fmt(VDb, 5)} V verir.`,
          ],
          answer: `V_d ≈ ${fmt(VD.v, 4)} V, I ≈ ${fmt(ID * 1000, 2)} mA`,
          verify: [[ID, ID2, 1e-4], [VD.v, VDb, 1e-5]],
        },
        {
          kind: 'devre', diff: 2,
          q: 'Seri direnç 220 Ω yapılırsa diyot gerilimi ve akımı ne olur? Akım ≈ 4,5 kat artarken diyot geriliminin yalnız ≈ 74 mV artmasını açıkla.',
          given: ['V_s = 5 V, R = 220 Ω', 'Aynı diyot modeli'],
          solution: [
            `Newton (v₀ = 0,7 V): V_d = ${fmt(VD220.v, 4)} V, ${VD220.k} adım.`,
            `I = (5 − V_d)/220 = ${fmt(ID220 * 1000, 2)} mA (önce ${fmt(ID * 1000, 2)} mA).`,
            `Akım oranı ${fmt(ID220 / ID, 2)}; gerilim farkı ΔV = nV_T·ln(I₂/I₁) = 49,1 mV × ${fmt(Math.log(ID220 / ID), 3)} = ${fmt(NVT * Math.log(ID220b / ID2) * 1000, 1)} mV.`,
            'Diyot gerilimi akımın logaritmasıyla değişir; bu yüzden diyot “sabit ≈ 0,6–0,7 V” gibi davranır.',
          ],
          answer: `V_d ≈ ${fmt(VD220.v, 3)} V, I ≈ ${fmt(ID220 * 1000, 1)} mA`,
          verify: [[ID220, ID220b, 1e-4], [VD220.v - VD.v, NVT * Math.log(ID220b / ID2), 1e-3]],
        },
        {
          kind: 'kod', diff: 2,
          q: 'Karttaki programın `newton()` fonksiyonunda döngünün içi eksik: `dv = 0.0; k++;`. Eksik Newton adımını yaz ve döngünün durma koşulunu (`fabs(dv) > 0.000001 && k < 200`) açıkla.',
          given: ['float f(float v) ve float df(float v) hazır', 'while (fabs(dv) > 0.000001 && k < 200) { … }'],
          solution: [
            'Döngünün içi: `dv = f(v) / df(v);` ve `v = v - dv;` (ardından `k++;`).',
            'İlk satır teğetin ekseni kestiği noktaya olan uzaklığı, ikinci satır yeni tahmini verir.',
            '`fabs(dv) > 0.000001`: son düzeltme 1 µV’un altına inince dur; köke yakınken düzeltme hatanın iyi bir ölçüsüdür.',
            '`k < 200`: ıraksayan ya da çok yavaşlayan bir yinelemede programın kilitlenmemesi için güvenlik sınırı.',
            'Not: Arduino’da (AVR) `float` ve `double` 32 bittir (≈ 7 basamak); 1 µV, 0,57 V yanında ≈ 2·10⁻⁶ bağıl duyarlıktır ve float sınırına yakındır.',
          ],
          answer: '`dv = f(v) / df(v); v = v - dv;` — düzeltme 1 µV’un altına inince ya da 200 adımda durur.',
        },
        {
          kind: 'turetme', diff: 3,
          q: 'Newton–Raphson’un basit bir köke yakınken ikinci dereceden yakınsadığını, yani e_(k+1) ≈ [f″(r)/(2f′(r))]·e_k² olduğunu Taylor açılımıyla türet (r: kök, e_k = v_k − r).',
          hint: 'f(r) = 0’ı v_k etrafında ikinci dereceye kadar aç.',
          solution: [
            'Taylor: 0 = f(r) = f(v_k) + f′(v_k)(r − v_k) + ½f″(ξ)(r − v_k)², ξ, v_k ile r arasında.',
            'f′(v_k)’ya böl: f(v_k)/f′(v_k) + (r − v_k) = −f″(ξ)/(2f′(v_k))·(r − v_k)².',
            'Newton adımı v_(k+1) = v_k − f(v_k)/f′(v_k) olduğundan sol taraf r − v_(k+1) = −e_(k+1)’dir.',
            'Böylece e_(k+1) = [f″(ξ)/(2f′(v_k))]·e_k² → köke yakın v_k, ξ → r: e_(k+1) ≈ [f″(r)/(2f′(r))]·e_k².',
            'Sonuç: f′(r) ≠ 0 iken hata karesiyle küçülür. f′(r) küçükse katsayı büyür ve yakınsama ancak çok yakından başlar; çift kökte (f′(r) = 0) yakınsama doğrusala iner.',
          ],
          answer: 'Taylor açılımından e_(k+1) = f″(ξ)/(2f′(v_k))·e_k² → ikinci dereceden yakınsama.',
        },
        {
          kind: 'tasarim', diff: 3,
          q: 'Diyot devresi için hiçbir başlangıçta ıraksamayan ve köke yakınken Newton kadar hızlı olan **korumalı (karma) bir kök bulucu** tasarla. Algoritmanın adımlarını yaz ve her önlemi gerekçelendir.',
          solution: [
            '1) Başlangıçta işaret değiştiren bir aralık kur: a = 0 V (f < 0), b = V_s (f > 0). Kök her zaman bu aralıkta tutulacak.',
            '2) Her yinelemede önce Newton adımını hesapla: v_N = v − f(v)/f′(v).',
            '3) v_N aralığın dışındaysa ya da |f| yeterince azalmıyorsa Newton adımını reddet, ikiye bölme adımı at: v = (a + b)/2. (Garanti.)',
            '4) Ek olarak adımı sınırla: |Δv| ≤ birkaç·nV_T (≈ 0,1–0,2 V). Üstel terimin taşmasını ve 3,7 V gibi aşırı sıçramaları önler; SPICE’ın “junction voltage limiting” önlemi budur.',
            '5) Her adımdan sonra f(v)’nin işaretine göre a ya da b’yi güncelle; durma: |Δv| < ε VE |f| < ε_I; en çok adım sınırı (ör. 100).',
            'Gerekçe: ikiye bölme yakınsamayı garanti eder, Newton köke yakınken ikinci dereceden hızı sağlar; adım sınırlama float taşmasını (e^(v/nV_T), v ≈ 4,4 V’ta 3,4·10³⁸ sınırını aşar) engeller.',
          ],
          answer: 'Aralık [0, V_s] korunur; Newton adımı aralık içinde ve f’yi azaltıyorsa kabul, değilse ikiye bölme; adım ≈ birkaç nV_T ile sınırlanır; çift durma ölçütü ve adım sınırı.',
        },
        {
          kind: 'yorum', diff: 2,
          q: `Programda v0 = 0,3 V yapılınca sonuç yine doğru çıkıyor ama Newton ${V03.k} adım sürüyor (v0 = 0,7 V’ta ${VD.k}). İlk adımın v₁ ≈ ${fmt(V03_1, 2)} V’a gittiği görülüyor. Bu davranışı yorumla.`,
          solution: [
            '0,3 V’ta diyot akımı ihmal edilebilir; f′ ≈ 1/R’dir ve f ≈ −4,7 mA. Teğet neredeyse direnç doğrusu gibidir ve ekseni çok uzakta keser.',
            `v₁ ≈ ${fmt(V03_1, 2)} V: burada üstel terim devasadır (e^(v/nV_T) ≈ e^${fmt(V03_1 / NVT, 0)}).`,
            'Üstelin baskın olduğu bölgede f/f′ ≈ nV_T olur: her adım yalnızca ≈ 49 mV geri gelir. (3,7 − 0,57)/0,049 ≈ 64 adım; kalan birkaç adım köke yakınken ikinci dereceden yakınsamadır.',
            'Sonuç doğru çünkü bu fonksiyon dışbükey ve monoton: Newton sağ taraftan hiçbir zaman kökü aşmaz. Ama daha kötü bir başlangıç ya da 32 bit float’ta e^(v/nV_T) taşabilir (≈ 4,4 V’un üstünde).',
            'Beklenen noktalar: yatık eğim → büyük sıçrama, üstel bölgede nV_T’lik adımlar, adım sayısının kestirimi, adım sınırlama önerisi.',
          ],
          answer: `Yatık bölgedeki teğet tahmini ≈ ${fmt(V03_1, 1)} V’a fırlatır; üstel bölgede her adım ≈ nV_T geri döndüğü için ${V03.k} adım sürer.`,
        },
        {
          kind: 'hesap', diff: 3,
          q: 'Türevi hesaplamak pahalıysa kesen (secant) yöntemi kullanılır: v_(k+1) = v_k − f(v_k)·(v_k − v_(k−1))/(f(v_k) − f(v_(k−1))). Dersin devresinde v₀ = 0,5 V, v₁ = 0,6 V ile v₂’yi hesapla ve kökle karşılaştır.',
          given: [`f(0,5) ≈ ${fmtS(f05 * 1000, 3)} mA`, `f(0,6) ≈ ${fmtS(f06 * 1000, 3)} mA`],
          solution: [
            `Kesen eğimi: (f₁ − f₀)/(v₁ − v₀) = (${fmtS(f06 * 1000, 3)} − (${fmtS(f05 * 1000, 3)}))/0,1 = ${fmt(((f06 - f05) / 0.1) * 1000, 2)} mS.`,
            `v₂ = 0,6 − ${fmtS(f06 * 1000, 3)}/${fmt(((f06 - f05) / 0.1) * 1000, 2)} = ${fmt(SEC, 4)} V.`,
            `Kök ${fmt(VD.v, 4)} V: v₂ ${fmt(Math.abs(SEC - VD.v) * 1000, 1)} mV uzakta (eğri dışbükey olduğundan kesen kökün solunda kalır).`,
            'Kesen yöntemi yakınsama mertebesi ≈ 1,618; adım başına yalnız bir f hesabı gerekir.',
          ],
          answer: `v₂ ≈ ${fmt(SEC, 4)} V`,
          verify: [[SEC, SECb, 1e-6]],
        },
        {
          kind: 'kavram', diff: 2,
          q: 'İkiye bölme ve Newton–Raphson’u gereksinim, hız ve güvenilirlik açısından karşılaştır. Bir devre simülatörü hangisini, neden kullanır?',
          solution: [
            'İkiye bölme: yalnız işaret değiştiren bir aralık ister; her zaman yakınsar; ama yavaştır (her adımda 1 bit, 10⁻⁶ için ≈ 20 adım). Çok değişkenli sistemlere genellenmez.',
            'Newton: f′ ve iyi bir başlangıç ister; köke yakınken ikinci dereceden hızlıdır (2–5 adım); kötü başlangıçta yavaşlar ya da ıraksar.',
            'Simülatör binlerce bilinmeyenli doğrusal olmayan sistemi çözer; ikiye bölme bu boyuta taşınamaz. Bu yüzden çok değişkenli Newton (Jacobian ile) kullanılır; güvenilirlik için adım sınırlama ve sönümleme eklenir.',
          ],
          answer: 'İkiye bölme garanti ama yavaş ve tek değişkenli; Newton hızlı ama başlangıca duyarlı. Simülatörler korumalı çok değişkenli Newton kullanır.',
        },
      ],
    },
    // ------------------------------------------------------------------ 30.2
    {
      id: 'l30-gauss',
      intro: [
        { h: 'Düğüm denklemlerinden matrise' },
        { p: 'Toprak dışındaki her düğüme KCL yazılınca doğrusal bir denklem sistemi çıkar: **G·v = i**. G iletkenlik matrisi, v düğüm gerilimleri, i düğümlere bağımsız kaynaklardan giren akımlardır.' },
        { list: ['**Köşegen** G_ii: düğüm i’ye dokunan tüm iletkenliklerin toplamı (öbür ucu nereye giderse gitsin).', '**Köşegen dışı** G_ij = −(i ile j arasındaki doğrudan iletkenlik); bağlantı yoksa 0.', '**Sağ taraf** i_i: kaynak gerilimi V_s’ye R ile bağlı her koldan V_s/R.', 'Yalnız direnç içeren devrede G simetrik ve köşegen baskındır: pivot sorunları seyrek çıkar.'] },
        { formula: `G = [ ${fmt(G0[0][0], 4)}  ${fmtS(G0[0][1], 4)}  0 ;  ${fmtS(G0[1][0], 4)}  ${fmt(G0[1][1], 4)}  −1 ;  0  −1  ${fmt(G0[2][2], 4)} ] mS\ni = [ 5 ; 0 ; ${fmt(b0[2], 4)} ] mA`, where: `Dersin devresi (R1 … R7 = 1; 2,2; 1; 4,7; 3,3; 2,2; 4,7 kΩ). Çözüm: V1 ≈ ${fmt(GS.x[0], 3)} V, V2 ≈ ${fmt(GS.x[1], 3)} V, V3 ≈ ${fmt(GS.x[2], 3)} V.` },
        { h: 'Gauss eleme' },
        { steps: ['**İleri eleme:** k = 0 … n−2 için, k’nın altındaki her satırdan m = A[i][k]/A[k][k] katı çıkarılır (sağ taraf da). Sonunda A üst üçgendir.', '**Geri yerine koyma:** son satırda tek bilinmeyen vardır: x[n−1] = b[n−1]/A[n−1][n−1]; sonra yukarı doğru x[i] = (b[i] − Σ_(j>i) A[i][j]·x[j]) / A[i][i].', '**Sağlama:** kalan r = b − A·x hesaplanır; küçük olmalıdır.'] },
        { formula: 'İşlem sayısı ≈ n³/3 (ileri eleme) + n²/2 (geri yerine koyma)', where: 'n düğümlü devre: 10 kat büyük devre ≈ 1000 kat uzun sürer. Büyük devre simülatörleri seyrek matris teknikleriyle bu maliyeti düşürür.' },
        { box: 'mistake', text: 'Pivot A[k][k] sıfır ya da çok küçükse bölme sonsuz ya da çok büyük çarpan üretir; yuvarlama hataları büyür. **Kısmi pivotlama**: k. sütunda en büyük mutlak değerli satırı pivot satırıyla değiştir (|m| ≤ 1 olur).' },
        { box: 'tip', text: 'Kodda dizi indisleri 0’dan başlar: üç düğümde k = 0, 1 (ileri eleme), geri yerine koyma i = 2, 1, 0 sırasıyla.' },
      ],
      questions: [
        {
          kind: 'kavram', diff: 1,
          q: 'Düğüm denklemleri G·v = i biçiminde yazıldığında G matrisinin köşegen ve köşegen dışı elemanları nasıl bulunur? Dersin devresinde A[0][2] neden sıfırdır?',
          solution: [
            'Köşegen G_ii: düğüm i’ye bağlı tüm iletkenliklerin toplamı (diğer ucu başka düğüm, toprak ya da kaynak olabilir).',
            'Köşegen dışı G_ij: i ile j arasındaki doğrudan iletkenliğin eksi işaretlisi; KCL’de (v_i − v_j)/R teriminden gelir.',
            'd1 ile d3 arasında doğrudan direnç yoktur; bu yüzden A[0][2] = A[2][0] = 0. R7, d3’ü kaynağa bağlar: G₃₃’e ve sağ tarafa (V_s/R7) girer, köşegen dışına girmez.',
          ],
          answer: 'Köşegen: düğümdeki iletkenlik toplamı; köşegen dışı: −(ortak iletkenlik). d1–d3 doğrudan bağlı olmadığı için A[0][2] = 0.',
        },
        {
          kind: 'hesap', diff: 1,
          q: 'Dersin devresinde d1 düğümüne R1 = 1 kΩ (kaynaktan), R2 = 2,2 kΩ (d2’ye) ve R4 = 4,7 kΩ (toprağa) bağlı. G₁₁ ve sağ taraf b₁ nedir?',
          given: ['R1 = 1 kΩ, R2 = 2,2 kΩ, R4 = 4,7 kΩ', 'V_s = 5 V'],
          solution: [
            `G₁₁ = 1/1 + 1/2,2 + 1/4,7 = 1 + ${fmt(1 / 2.2, 4)} + ${fmt(1 / 4.7, 4)} = ${fmt(G0[0][0], 4)} mS.`,
            'b₁ = V_s/R1 = 5 mA (kaynak d1’e yalnız R1 üzerinden bağlı).',
          ],
          answer: `G₁₁ ≈ ${fmt(G0[0][0], 4)} mS, b₁ = 5 mA`,
          verify: [[G0[0][0], 1.66731, 1e-4]],
        },
        {
          kind: 'hesap', diff: 1,
          q: 'Aynı devrenin G₂₂ ve G₃₃ köşegen elemanlarını ve b₃’ü hesapla. (d2: R2 = 2,2 kΩ, R3 = 1 kΩ, R5 = 3,3 kΩ; d3: R3 = 1 kΩ, R6 = 2,2 kΩ, R7 = 4,7 kΩ kaynağa.)',
          given: ['R3: d2–d3', 'R5: d2–toprak, R6: d3–toprak, R7: kaynak–d3'],
          solution: [
            `G₂₂ = 1/2,2 + 1/1 + 1/3,3 = ${fmt(G0[1][1], 4)} mS.`,
            `G₃₃ = 1/1 + 1/2,2 + 1/4,7 = ${fmt(G0[2][2], 4)} mS (sayısal olarak G₁₁ ile aynı, çünkü aynı direnç değerleri).`,
            `b₃ = V_s/R7 = 5/4,7 = ${fmt(b0[2], 4)} mA.`,
          ],
          answer: `G₂₂ ≈ ${fmt(G0[1][1], 4)} mS, G₃₃ ≈ ${fmt(G0[2][2], 4)} mS, b₃ ≈ ${fmt(b0[2], 3)} mA`,
          verify: [[G0[1][1], 1 / 2.2 + 1 + 1 / 3.3, 1e-6], [G0[1][1], 1.757576, 1e-4]],
        },
        {
          kind: 'devre', diff: 2,
          q: '10 V kaynak 1 kΩ üzerinden d1’i besliyor; d1–toprak 1 kΩ, d1–d2 1 kΩ, d2–toprak 1 kΩ. G·v = i sistemini kur ve Gauss elemeyle (adım adım) çöz; sonucu Cramer kuralıyla doğrula.',
          given: ['Tüm dirençler 1 kΩ', 'V_s = 10 V'],
          solution: [
            'G = [3 −1; −1 2] mS, i = [10; 0] mA.',
            `İleri eleme: m = −1/3; a₂₂′ = 2 − (−1/3)(−1) = ${fmt(H2g.a22, 4)}; b₂′ = 0 − (−1/3)(10) = ${fmt(H2g.b2, 4)}.`,
            `Geri yerine koyma: v₂ = ${fmt(H2g.b2, 4)}/${fmt(H2g.a22, 4)} = ${fmt(H2g.x2, 3)} V; v₁ = (10 + v₂)/3 = ${fmt(H2g.x1, 3)} V.`,
            `Cramer: det = 3·2 − 1 = ${fmt(H2det, 0)}; v₁ = (10·2)/5 = ${fmt(H2x1c, 0)} V, v₂ = (3·0 + 10)/5 = ${fmt(H2x2c, 0)} V ✓.`,
          ],
          answer: `v₁ = ${fmt(H2g.x1, 0)} V, v₂ = ${fmt(H2g.x2, 0)} V`,
          verify: [[H2g.x1, H2x1c, 1e-9], [H2g.x2, H2x2c, 1e-9]],
        },
        {
          kind: 'devre', diff: 2,
          q: 'Dersin üç düğümlü devresinin düğüm gerilimlerini Gauss elemeyle bul ve Cramer kuralıyla (determinantlarla) doğrula.',
          given: ['G ve i giriş özetindeki gibi'],
          solution: [
            `İleri eleme sonrası üst üçgen köşegen: ${fmt(GS.U[0][0], 4)}; ${fmt(GS.U[1][1], 4)}; ${fmt(GS.U[2][2], 4)}; sağ taraf: ${fmt(GS.c[0], 3)}; ${fmt(GS.c[1], 4)}; ${fmt(GS.c[2], 4)}.`,
            `V3 = ${fmt(GS.c[2], 4)}/${fmt(GS.U[2][2], 4)} = ${fmt(GS.x[2], 4)} V.`,
            `V2 = (${fmt(GS.c[1], 4)} + 1·V3)/${fmt(GS.U[1][1], 4)} = ${fmt(GS.x[1], 4)} V.`,
            `V1 = (5 + 0,4545·V2)/${fmt(GS.U[0][0], 4)} = ${fmt(GS.x[0], 4)} V.`,
            `Cramer: det G = ${fmt(det3(G0), 4)}; V1 = ${fmt(CR[0], 4)}, V2 = ${fmt(CR[1], 4)}, V3 = ${fmt(CR[2], 4)} V ✓.`,
          ],
          answer: `V1 ≈ ${fmt(GS.x[0], 3)} V, V2 ≈ ${fmt(GS.x[1], 3)} V, V3 ≈ ${fmt(GS.x[2], 3)} V`,
          verify: [[GS.x[0], CR[0], 1e-6], [GS.x[1], CR[1], 1e-6], [GS.x[2], CR[2], 1e-6]],
        },
        {
          kind: 'hesap', diff: 2,
          q: 'Dersin matrisinde ilk eleme adımının çarpanı m = A[1][0]/A[0][0] nedir? Eleme sonrası A[1][1]’in yeni değerini bul ve G₂₂ − G₂₁G₁₂/G₁₁ formülüyle doğrula.',
          given: [`A[0][0] = ${fmt(G0[0][0], 4)}, A[0][1] = A[1][0] = ${fmtS(G0[0][1], 4)}, A[1][1] = ${fmt(G0[1][1], 4)}`],
          solution: [
            `m = ${fmtS(G0[1][0], 4)}/${fmt(G0[0][0], 4)} = ${fmtS(GS.ms[0], 4)}.`,
            `Yeni A[1][1] = ${fmt(G0[1][1], 4)} − m·(${fmtS(G0[0][1], 4)}) = ${fmt(GS.U[1][1], 4)}.`,
            `Formülle: G₂₂ − G₂₁G₁₂/G₁₁ = ${fmt(G0[1][1], 4)} − ${fmt(G0[1][0] * G0[0][1], 4)}/${fmt(G0[0][0], 4)} = ${fmt(U11, 4)} ✓.`,
            'Yorum: |m| < 1 ve köşegen küçülse de pozitif kaldı; köşegen baskın matrislerde pivotlama gerekmez.',
          ],
          answer: `m ≈ ${fmtS(GS.ms[0], 4)}, yeni A[1][1] ≈ ${fmt(GS.U[1][1], 4)}`,
          verify: [[GS.U[1][1], U11, 1e-9]],
        },
        {
          kind: 'hesap', diff: 2,
          q: 'Gauss elemenin ileri eleme aşamasında yapılan çarpma sayısı n = 100 ve n = 1000 için kabaca kaçtır? Bilgisayar 100 düğümü 1 ms’de çözüyorsa 1000 düğümü ne kadar sürede çözer?',
          given: ['Çarpma sayısı ≈ n³/3'],
          solution: [
            `n = 100: Σ (n − k)(n − k + 1) = ${OP100.toLocaleString('tr-TR')} ≈ 100³/3 ≈ 333.333.`,
            `n = 1000: ${OP1000.toLocaleString('tr-TR')} ≈ 3,3·10⁸.`,
            `Oran ≈ ${fmt(OP1000 / OP100, 0)} ≈ 10³: 1 ms × 1000 ≈ 1 s.`,
            'Bu yüzden büyük devrelerde (seyrek G) yalnız sıfır olmayan elemanlarla çalışan seyrek LU kullanılır.',
          ],
          answer: '≈ 3,3·10⁵ ve ≈ 3,3·10⁸ çarpma; 1000 düğüm ≈ 1 s (1000 kat)',
          verify: [[OP100, 100 ** 3 / 3, 0.02], [OP1000 / OP100, 1000, 0.01]],
        },
        {
          kind: 'kod', diff: 2,
          q: 'Programda `geriYerineKoy()` boş. Üst üçgen A ve sağ taraf b ile x[] düğüm gerilimlerini bulan C kodunu yaz (N = 3) ve döngü sırasını açıkla.',
          given: ['float A[3][3], b[3], x[3]; const int N = 3;', 'ileriEleme() A’yı üst üçgen yapmış durumda'],
          solution: [
            'Dış döngü sondan başa: `for (int i = N - 1; i >= 0; i--) {`',
            'Sağ taraftan bilinen terimleri çıkar: `float s = b[i]; for (int j = i + 1; j < N; j++) s -= A[i][j] * x[j];`',
            'Köşegene böl: `x[i] = s / A[i][i]; }`',
            'Neden sondan başa? Üst üçgen sistemde son satırda tek bilinmeyen vardır; x[2] bulununca x[1]’in satırında tek bilinmeyen kalır, vb.',
            'Ek öneri: çözüm sonrası `r[i] = b_orijinal[i] − Σ A_orijinal[i][j]·x[j]` hesaplanarak kalan denetlenir (bunun için A ve b’nin kopyası saklanmalı).',
          ],
          answer: '`for (i = N−1; i >= 0; i--) { s = b[i]; for (j = i+1; j < N; j++) s -= A[i][j]*x[j]; x[i] = s / A[i][i]; }`',
        },
        {
          kind: 'turetme', diff: 3,
          q: 'n×n bir sistemde ileri elemenin çarpma sayısının ≈ n³/3 olduğunu türet. Geri yerine koymanın neden yalnız ≈ n²/2 olduğunu göster.',
          solution: [
            'k. adımda (k = 1 … n−1) pivotun altındaki n − k satırın her biri güncellenir.',
            'Her satırda çarpan m için 1 bölme, sonra k. sütundan sağa (n − k) eleman ve sağ taraf için 1 çarpma: ≈ (n − k + 1) çarpma.',
            'Toplam ≈ Σ_(k=1)^(n−1) (n − k)(n − k + 1) = Σ_(j=1)^(n−1) j(j + 1) = (n − 1)n(n + 1)/3 ≈ n³/3.',
            'Geri yerine koyma: i. satırda (n − i) çarpma + 1 bölme; toplam Σ j ≈ n²/2.',
            'Sonuç: büyük n’de maliyeti ileri eleme belirler; aynı G ile birçok sağ taraf çözülecekse LU ayrıştırması bir kez yapılıp her yeni b için yalnız n² işlem harcanır.',
          ],
          answer: 'Σ(n − k)(n − k + 1) = (n³ − n)/3 ≈ n³/3; geri yerine koyma Σ(n − i) ≈ n²/2.',
        },
        {
          kind: 'tasarim', diff: 3,
          q: 'Programdaki ileri elemeyi **kısmi pivotlamalı** hâle getir: algoritmayı (ve C kodunun iskeletini) tasarla; hangi durumlarda zorunlu olduğunu ve ek maliyetini gerekçelendir.',
          solution: [
            'Her k adımında önce pivot ara: `int p = k; for (int i = k + 1; i < N; i++) if (fabs(A[i][k]) > fabs(A[p][k])) p = i;`',
            'Gerekirse satır değiştir: `if (p != k) { for (int j = 0; j < N; j++) { float t = A[k][j]; A[k][j] = A[p][j]; A[p][j] = t; } float t = b[k]; b[k] = b[p]; b[p] = t; }`',
            'Sıfır pivot denetimi: `if (fabs(A[k][k]) < 1e-12) { Serial.println("Tekil matris"); return; }` (devrede yüzen bir düğüm ya da yalnız kaynaklardan oluşan bir döngü olduğunu gösterir).',
            'Sonra olağan eleme: m = A[i][k]/A[k][k] artık |m| ≤ 1, hatalar büyütülmez.',
            'Gerekçe: denklemlerin sırası keyfidir; ilk satırın ilk elemanı sıfırsa (ya da çok küçükse) pivotsuz kod sıfıra böler ya da 3 basamaklı aritmetik örneğindeki gibi tamamen yanlış sonuç verir. Saf direnç devrelerinde G köşegen baskın olduğu için pivotlama nadiren satır değiştirir; bağımlı kaynak ve gerilim kaynağı satırları (MNA) eklenince zorunludur.',
            'Maliyet: her adımda n − k karşılaştırma, toplam ≈ n²/2: n³/3 çarpmanın yanında ihmal edilir.',
          ],
          answer: 'Her sütunda en büyük |A[i][k]| satırını pivot yap, satırları (b dahil) değiştir, tekillik denetle; ek maliyet ≈ n²/2 karşılaştırma.',
        },
        {
          kind: 'yorum', diff: 3,
          q: '0,0001·x₁ + x₂ = 1 ve x₁ + x₂ = 2 sistemi 3 anlamlı basamakla çalışan bir makinede pivotsuz ve pivotlu olarak çözülüyor. Her iki sonucu adım adım hesapla ve gerçek çözümle karşılaştırarak yorumla.',
          given: ['ε = 10⁻⁴', 'Her işlemden sonra 3 anlamlı basamağa yuvarla'],
          solution: [
            `Gerçek çözüm: x₂ = (1 − 2ε)/(1 − ε) ≈ ${fmt(SP_x2, 5)}, x₁ = 2 − x₂ ≈ ${fmt(SP_x1, 5)}.`,
            `Pivotsuz: m = 1/ε = 10⁴; a₂₂ = 1 − 10⁴ → ${sci(SP_noPiv.a22, 2)}; b₂ = 2 − 10⁴ → ${sci(SP_noPiv.b2, 2)}; x₂ = ${fmt(SP_noPiv.x2, 2)}; x₁ = (1 − x₂)/ε = ${fmt(SP_noPiv.x1, 2)}. x₁ tamamen yanlış!`,
            `Pivotlu (satırlar değiştirilir): m = ε; a₂₂ = 1 − ε → ${fmt(SP_piv.a22, 2)}; b₂ = 1 − 2ε → ${fmt(SP_piv.b2, 2)}; x₂ = ${fmt(SP_piv.x2, 2)}; x₁ = 2 − x₂ = ${fmt(SP_piv.x1, 2)}: 3 basamakta doğru.`,
            'Yorum: küçük pivot büyük çarpan (10⁴) üretti; 1 ve 2 gibi bilgiler 10⁴’ün yanında yuvarlamada kayboldu. Geri yerine koymada (1 − x₂) iki yakın sayının farkı (yok olma) ε’a bölünerek büyütüldü.',
            'Beklenen noktalar: çarpan büyüklüğü, bilginin yuvarlamada kaybı, yok olma, |m| ≤ 1 sağlayan pivotlamanın çaresi.',
          ],
          answer: `Pivotsuz: x₁ = ${fmt(SP_noPiv.x1, 0)}, x₂ = 1 (yanlış); pivotlu: x₁ = x₂ = 1 (doğru, gerçek ≈ 1,0001 / 0,9999).`,
        },
        {
          kind: 'kavram', diff: 2,
          q: 'Sayısal olarak çözülen bir denklem sisteminin sonucunu denetlemek için neden kalan r = b − A·x hesaplanır? Kalanın küçük olması çözümün doğru olduğunu her zaman garanti eder mi?',
          solution: [
            'Kalan, bulunan x’in denklemleri ne kadar sağladığını ucuzca (n² işlemle) ölçer; kodlama hatası ya da sıfır pivot gibi kaba hataları hemen ortaya çıkarır.',
            'Devrede kalanın anlamı her düğümdeki KCL artığıdır (mA): fiziksel olarak yorumlanabilir.',
            'Ama küçük kalan, kötü koşullu (koşul sayısı büyük) matrislerde x’in doğru olduğunu garanti etmez: ‖Δx‖/‖x‖ ≤ κ(A)·‖r‖/‖b‖. κ büyükse (ör. çok farklı büyüklükte dirençler, 1 Ω’luk köprü yanında 10 kΩ’lar) küçük kalan büyük çözüm hatasıyla birlikte olabilir.',
          ],
          answer: 'Kalan ucuz ve fiziksel (KCL artığı) bir denetimdir; ancak kötü koşullu sistemlerde küçük kalan büyük çözüm hatasını gizleyebilir (hata ≤ κ·bağıl kalan).',
        },
        {
          kind: 'hesap', diff: 2,
          q: 'Sağlama: Gauss elemenin verdiği V1 ve V3 ile d2 düğümüne KCL uygula ve V2’yi yeniden hesapla: V2 = (V1/R2 + V3/R3)/G₂₂.',
          given: [`V1 ≈ ${fmt(GS.x[0], 4)} V, V3 ≈ ${fmt(GS.x[2], 4)} V`, 'R2 = 2,2 kΩ, R3 = 1 kΩ', `G₂₂ ≈ ${fmt(G0[1][1], 4)} mS`],
          solution: [
            `V1/R2 = ${fmt(GS.x[0] / R2, 4)} mA; V3/R3 = ${fmt(GS.x[2] / R3, 4)} mA.`,
            `V2 = (${fmt(GS.x[0] / R2, 4)} + ${fmt(GS.x[2] / R3, 4)})/${fmt(G0[1][1], 4)} = ${fmt(V2kcl, 4)} V.`,
            'Gauss elemenin bulduğu V2 ile aynı: d2’deki KCL kalanı sıfır.',
          ],
          answer: `V2 ≈ ${fmt(V2kcl, 3)} V`,
          verify: [[V2kcl, GS.x[1], 1e-6]],
        },
      ],
    },
    // ------------------------------------------------------------------ 30.3
    {
      id: 'l30-integral',
      intro: [
        { h: 'Alanı örneklerden bulmak' },
        { p: 'Bir fonksiyonun yalnız eşit aralıklı örnekleri (h adımla f₀, f₁, …, f_n) biliniyorsa integral, örnekler arasından geçen basit eğrilerin altındaki alanlar toplanarak yaklaşık hesaplanır. Ortalama değer, RMS, enerji ve yük hesapları birer integraldir.' },
        { formula: 'Yamuk:   T = h·[ f₀/2 + f₁ + … + f_(n−1) + f_n/2 ]\nSimpson: S = (h/3)·[ f₀ + 4(f₁ + f₃ + …) + 2(f₂ + f₄ + …) + f_n ]   (n çift)', where: 'Yamuk ardışık iki örneği doğruyla, Simpson ardışık üç örneği parabolle birleştirir.' },
        { formula: 'Kesme hatası:  E_T = −(b − a)·h²·f″(ξ)/12     E_S = −(b − a)·h⁴·f⁽⁴⁾(ξ)/180', where: `h yarıya inince yamuk hatası ≈ 4’te 1’e, Simpson hatası ≈ 16’da 1’e iner. ∫₀^π sin x dx = 2 için n = 4: yamuk ${fmt(T4, 4)}, Simpson ${fmt(S4, 4)}.` },
        { h: 'Ortalama ve RMS' },
        { formula: 'V_ort = (1/T)·∫ v dt      V_rms = √( (1/T)·∫ v² dt )\nv = V₀ + V_m·sin ωt  →  V_rms = √(V₀² + V_m²/2)', where: `Dersin sinyali V₀ = 2,5 V, V_m = 2 V: V_ort = 2,5 V, V_rms = √8,25 ≈ ${fmt(RMS, 3)} V. DC ve AC bileşenlerin güçleri (kareleri) toplanır.` },
        { table: { head: ['Yöntem', 'Örnek sayısı koşulu', 'Hata mertebesi', 'Tam sonuç verdiği fonksiyonlar'], rows: [['Yamuk', 'herhangi n', 'h²', 'doğrular'], ['Simpson', 'n çift', 'h⁴', 'üçüncü dereceye kadar polinomlar']] } },
        { box: 'mistake', text: 'RMS ya da ortalama için örnekleme penceresini tam periyot seçmemek. Yarım kalan periyot ortalamayı kaydırır; 50 Hz için 20 ms (ya da katları) alınmalıdır.' },
        { box: 'tip', text: 'Periyodik bir fonksiyon tam periyot(lar) üzerinde integre edilirken yamuk kuralı beklenenden çok daha doğrudur: uçlardaki hata terimleri birbirini götürür (hata h’nin her kuvvetinden hızlı küçülür).' },
      ],
      questions: [
        {
          kind: 'kavram', diff: 1,
          q: 'Yamuk ve Simpson kurallarının temel fikrini açıkla. Simpson neden aynı örnek sayısıyla genelde daha doğrudur?',
          solution: [
            'Yamuk kuralı ardışık iki örneği doğruyla birleştirir; alan yamukların toplamıdır. Eğri bükülüyse doğru, eğrinin altında ya da üstünde kalır: hata ∝ h²·f″.',
            'Simpson ardışık üç örnekten bir parabol geçirir; eğriliği de hesaba katar. Hata ∝ h⁴·f⁽⁴⁾: aynı h ile çok daha küçüktür.',
            'Bedel: Simpson çift sayıda aralık ister; işlem sayısı ise neredeyse aynıdır (yalnız ağırlıklar 1-4-2-4-…-1).',
          ],
          answer: 'Yamuk doğrusal, Simpson parabolik ara değerleme yapar; Simpson’un hatası h⁴ ile küçülür.',
        },
        {
          kind: 'hesap', diff: 1,
          q: '∫₀^π sin x dx integralini n = 4 aralıklı yamuk kuralıyla hesapla ve gerçek değerle (2) karşılaştır.',
          given: ['h = π/4', 'Örnekler: 0; 0,7071; 1; 0,7071; 0'],
          solution: [
            'T = h·[0/2 + 0,7071 + 1 + 0,7071 + 0/2] = 0,7854 × 2,4142.',
            `T = ${fmt(T4, 4)}.`,
            `Hata: 2 − T = ${fmt(E4, 4)} (%${fmt((E4 / 2) * 100, 1)}). Fonksiyon içbükey olduğundan yamuklar eğrinin altında kalır: eksik.`,
          ],
          answer: `T ≈ ${fmt(T4, 4)} (hata ≈ %${fmt((E4 / 2) * 100, 1)})`,
          verify: [[T4, 1.896119, 1e-5]],
        },
        {
          kind: 'hesap', diff: 1,
          q: 'Aynı integrali (∫₀^π sin x dx) n = 4 aralıklı Simpson kuralıyla hesapla.',
          given: ['h = π/4', 'Ağırlıklar 1, 4, 2, 4, 1'],
          solution: [
            'S = (h/3)·[0 + 4·0,7071 + 2·1 + 4·0,7071 + 0] = 0,2618 × 7,6569.',
            `S = ${fmt(S4, 5)}.`,
            `Hata: ${fmt(Math.abs(S4 - 2), 5)} (%${fmt((Math.abs(S4 - 2) / 2) * 100, 2)}): aynı beş örnekle yamuktan ≈ ${fmt(E4 / Math.abs(S4 - 2), 0)} kat daha doğru.`,
          ],
          answer: `S ≈ ${fmt(S4, 4)}`,
          verify: [[S4, 2.004560, 1e-5]],
        },
        {
          kind: 'hesap', diff: 2,
          q: '∫₀^π sin x dx için yamuk kuralını n = 8 ile de hesapla. Hata n = 4’e göre kaç kat küçüldü? Bu, hata mertebesi hakkında ne söyler?',
          solution: [
            `T₈ = ${fmt(T8, 5)}; hata E₈ = ${fmt(E8, 5)}.`,
            `E₄ = ${fmt(E4, 5)} → oran E₄/E₈ = ${fmt(E4 / E8, 2)}.`,
            'h yarıya inince hata ≈ 4 kat küçüldü: hata ∝ h² (ikinci mertebe).',
          ],
          answer: `T₈ ≈ ${fmt(T8, 4)}; hata ≈ ${fmt(E4 / E8, 2)} kat küçüldü (∝ h²)`,
          verify: [[E4 / E8, 4, 0.02]],
        },
        {
          kind: 'hesap', diff: 2,
          q: '∫₀¹ eˣ dx integralini yalnız üç örnekle (x = 0; 0,5; 1) yamuk ve Simpson kurallarıyla hesapla; gerçek değerle karşılaştır.',
          given: ['f(0) = 1, f(0,5) = 1,64872, f(1) = 2,71828', 'h = 0,5'],
          solution: [
            `Yamuk: 0,5·[1/2 + 1,64872 + 2,71828/2] = ${fmt(TE, 5)}.`,
            `Simpson: (0,5/3)·[1 + 4·1,64872 + 2,71828] = ${fmt(SE, 5)}.`,
            `Gerçek: e − 1 = ${fmt(EX, 5)}. Hatalar: yamuk ${fmt(TE - EX, 5)} (%${fmt(((TE - EX) / EX) * 100, 2)}), Simpson ${fmt(SE - EX, 5)} (%${fmt(((SE - EX) / EX) * 100, 3)}).`,
          ],
          answer: `Yamuk ≈ ${fmt(TE, 4)}, Simpson ≈ ${fmt(SE, 4)}, gerçek ≈ ${fmt(EX, 4)}`,
          verify: [[SE, EX, 0.001], [TE, 1.75393, 1e-4]],
        },
        {
          kind: 'hesap', diff: 2,
          q: 'v(t) = 2,5 + 2·sin(2π·50·t) V sinyalinin RMS değerini formülle hesapla. Bir periyotta 21 örnekle (1 ms aralık) yamuk kuralı ne verir?',
          given: ['V₀ = 2,5 V, V_m = 2 V, f = 50 Hz', 'T = 20 ms, h = 1 ms'],
          solution: [
            `Formül: V_rms = √(V₀² + V_m²/2) = √(6,25 + 2) = √8,25 = ${fmt(RMS, 4)} V.`,
            'Sayısal: v² örneklenir, yamukla ∫₀^T v² dt hesaplanır, T’ye bölünüp karekökü alınır.',
            `21 örnekle yamuk: ${fmt(RMS21, 4)} V (tam periyotta periyodik fonksiyon → çok doğru).`,
            `İnce Simpson (200 aralık) ile denetim: ${fmt(RMSnum, 4)} V.`,
          ],
          answer: `V_rms ≈ ${fmt(RMS, 3)} V`,
          verify: [[RMS, RMSnum, 1e-6], [RMS21, RMS, 1e-6]],
        },
        {
          kind: 'hesap', diff: 2,
          q: '∫₀^π sin x dx yamuk kuralıyla 10⁻⁴’ten küçük hatayla hesaplanmak isteniyor. Hata sınırı |E| ≤ (b − a)·h²·max|f″|/12 ile en az kaç aralık gerekir? Bu n’de gerçek hata ne olur?',
          given: ['max|f″| = max|sin x| = 1', 'b − a = π'],
          solution: [
            `π·h²/12 ≤ 10⁻⁴ → h ≤ √(12·10⁻⁴/π) = ${fmt(H_MAX, 5)}.`,
            `n = π/h ≥ ${fmt(Math.PI / H_MAX, 1)} → n = ${N_REQ}.`,
            `n = ${N_REQ} için gerçek hata ${sci(E_REQ, 2)}: sınırın altında (sınır en kötü durumu varsayar, f″ her yerde 1 değil).`,
          ],
          answer: `n = ${N_REQ}; gerçek hata ≈ ${sci(E_REQ, 2)}`,
          verify: [[N_REQ, 161, 1e-9], [E_REQ, (Math.PI * (Math.PI / N_REQ) ** 2 * 2) / (12 * Math.PI), 0.01]],
        },
        {
          kind: 'kod', diff: 2,
          q: 'Programdaki `float simpson(float a, float b, int n)` fonksiyonu 0 döndürüyor. Bu fonksiyonu f(x) = sin(x) için Simpson kuralıyla yaz; n tek verilirse ne yapılmalı?',
          given: ['float f(float x) { return sin(x); }', 'n: aralık sayısı'],
          solution: [
            '`if (n % 2) n++;` — Simpson çift aralık ister; tek gelirse bir artır (ya da hata bildir).',
            '`float h = (b - a) / n; float s = f(a) + f(b);`',
            '`for (int i = 1; i < n; i++) s += (i % 2 ? 4.0 : 2.0) * f(a + i * h);`',
            '`return s * h / 3.0;`',
            'Not: i·h ile konum hesaplamak (x += h yerine) yuvarlama hatasının birikmesini önler.',
          ],
          answer: 'Uçlar ağırlık 1, tek indisler 4, çift indisler 2; toplam × h/3; n çift olmalı.',
        },
        {
          kind: 'turetme', diff: 3,
          q: 'Simpson kuralının tek parçasını türet: x = −h, 0, h noktalarındaki f₋₁, f₀, f₁ örneklerinden geçen parabolün [−h, h] üzerindeki integralinin (h/3)·(f₋₁ + 4f₀ + f₁) olduğunu göster. Kuralın üçüncü dereceden polinomlar için de tam olduğunu açıkla.',
          solution: [
            'Parabol p(x) = A + Bx + Cx². Koşullar: p(0) = A = f₀; p(±h) = A ± Bh + Ch² = f_(±1).',
            'Toplayınca: 2A + 2Ch² = f₋₁ + f₁ → C = (f₋₁ − 2f₀ + f₁)/(2h²).',
            '∫_(−h)^h p dx = 2Ah + 2Ch³/3 (tek terim Bx simetriden sıfır).',
            '= 2hf₀ + (h/3)(f₋₁ − 2f₀ + f₁) = (h/3)(f₋₁ + 4f₀ + f₁).',
            'x³ tek fonksiyondur: [−h, h] üzerindeki integrali 0, Simpson da (h/3)(−h³ + 0 + h³) = 0 verir. Bu yüzden kural kübiklerde de tamdır ve hata f⁽⁴⁾ ile orantılıdır (h⁴ mertebesi).',
          ],
          answer: '∫p = 2Ah + 2Ch³/3 = (h/3)(f₋₁ + 4f₀ + f₁); x³ teriminin simetrik integrali 0 olduğundan kübikler için de tam.',
        },
        {
          kind: 'tasarim', diff: 3,
          q: 'Arduino ile 50 Hz bir şebeke sinyalinin (DC kaymalı) ortalama ve RMS değerini ölçen bir örnekleme–integrasyon düzeni tasarla: örnekleme aralığı, pencere uzunluğu, örnek sayısı ve integrasyon kuralını seç; her seçimi gerekçelendir.',
          given: ['analogRead ≈ 0,1 ms sürer', 'ADC: 10 bit, 0–5 V'],
          solution: [
            'Pencere: tam periyot, T = 20 ms (ya da gürültüyü azaltmak için 5–10 periyot). Yarım periyot ortalamayı kaydırır.',
            'Örnekleme aralığı: h = 1 ms → bir periyotta 20 aralık, 21 örnek (ilk ve son örnek aynı fazda). analogRead süresinin çok üstünde; zamanlama `micros()` ile sabitlenmeli (delay birikimli kayar).',
            'Kural: yamuk. Tam periyotta periyodik fonksiyon için yamuk çok doğrudur; Simpson’a gerek yoktur (Simpson’un 1-4-2 ağırlıkları burada üstünlük getirmez). Uç örnekler yarım ağırlıkla toplanır.',
            'RMS: v² örnekleri integre edilir, T’ye bölünür, karekökü alınır. Ortalama: v örnekleri integre edilip T’ye bölünür.',
            'Sınırlar: şebeke frekansı 50 Hz’den biraz saparsa pencere tam periyot olmaz; birkaç periyot ortalamak ya da sıfır geçişleriyle pencereyi eşlemek hatayı azaltır. Harmonikler için örnekleme frekansı en yüksek harmoniğin ≥ 2 katı olmalı (1 kHz ile ≈ 10. harmoniğe kadar).',
          ],
          answer: 'h = 1 ms, pencere 20 ms (21 örnek, gerekirse çok periyot), yamuk kuralı; v ve v² ayrı integre edilir; zamanlama micros() ile sabit.',
        },
        {
          kind: 'hesap', diff: 2,
          q: 'Aynı sinyalin (2,5 V + 2 V tepe, 50 Hz) ortalaması yanlışlıkla 25 ms’lik bir pencereyle hesaplanırsa ne bulunur? Hata kaç mV olur?',
          given: ['V_ort = (1/T′)·∫₀^T′ v dt, T′ = 25 ms'],
          solution: [
            '∫₀^T′ (V₀ + V_m sin ωt) dt = V₀T′ + (V_m/ω)(1 − cos ωT′).',
            `ωT′ = 2π·50·0,025 = 2,5π = ${fmt(W * TW, 3)} rad; cos(2,5π) = 0.`,
            `V_ort = 2,5 + 2·1/${fmt(W * TW, 3)} = ${fmt(MEAN25, 4)} V.`,
            `Hata: ${fmt((MEAN25 - SIG.V0) * 1000, 0)} mV (%${fmt(((MEAN25 - SIG.V0) / SIG.V0) * 100, 1)}). Fazla çeyrek periyot pozitif yarım dalgaya denk geldi.`,
          ],
          answer: `≈ ${fmt(MEAN25, 3)} V (hata ≈ ${fmt((MEAN25 - SIG.V0) * 1000, 0)} mV)`,
          verify: [[MEAN25, MEAN25n, 1e-6]],
        },
        {
          kind: 'hesap', diff: 3,
          q: 'Richardson ekstrapolasyonu: yamuk hatası ∝ h² olduğundan R = T(h/2) + [T(h/2) − T(h)]/3 daha iyi bir tahmindir. ∫₀^π sin x dx için T₄ ve T₈’den R’yi hesapla; Simpson S₈ ile karşılaştır.',
          given: [`T₄ ≈ ${fmt(T4, 6)}`, `T₈ ≈ ${fmt(T8, 6)}`],
          solution: [
            `R = ${fmt(T8, 6)} + (${fmt(T8, 6)} − ${fmt(T4, 6)})/3 = ${fmt(ROM, 6)}.`,
            `Simpson n = 8: S₈ = ${fmt(S8, 6)}: aynı. (4T(h/2) − T(h))/3 cebirsel olarak Simpson kuralının kendisidir.`,
            `Hata ${sci(ROM - 2, 2)}: T₈’in hatası (${sci(E8, 2)}) yerine ≈ ${fmt(E8 / (ROM - 2), 0)} kat küçük. Aynı adım bir kez daha tekrarlanırsa (Romberg) h⁶ mertebesine çıkılır.`,
          ],
          answer: `R ≈ ${fmt(ROM, 5)} = S₈`,
          verify: [[ROM, S8, 1e-9]],
        },
        {
          kind: 'yorum', diff: 3,
          q: 'Programda ∫₀^π sin x dx için yamuk kuralı n = 4’te %5 hata verirken, aynı programın 21 örnekle hesapladığı RMS değeri multimetreyle binde birin çok altında uyuşuyor. Aynı kural neden birinde kaba, ötekinde çok doğru? Yorumla.',
          solution: [
            '∫₀^π sin x dx’te fonksiyon periyodik bir pencerede integre edilmiyor: uçlarda eğim farklı (f′(0) = 1, f′(π) = −1). Yamuk hatasının baş terimi −h²/12·[f′(b) − f′(a)] sıfırdan farklıdır.',
            'RMS’te v²(t) tam bir periyot üzerinde integre ediliyor: f′(b) = f′(a) ve tüm yüksek türevler de uçlarda eşit. Euler–Maclaurin açılımındaki tüm hata terimleri sıfırlanır; kalan hata h’nin her kuvvetinden hızlı küçülür.',
            'Sezgisel olarak: tam periyotta örnekler sinüsün her fazını eşit temsil eder; yamuk kuralı sinüsün ayrık ortalamasını tam olarak sıfır bulur (örnekleme frekansı harmonikleri katlamadığı sürece).',
            'Beklenen noktalar: uç türev farkı, Euler–Maclaurin / periyodik fonksiyon özelliği, pencerenin tam periyot olmasının önemi.',
          ],
          answer: 'Tam periyotta periyodik fonksiyonun uç türevleri eşittir; yamuk hatasının tüm terimleri sıfırlanır. sin x’in [0, π] integralinde uç türevler farklı olduğu için h² hatası kalır.',
        },
      ],
    },
    // ------------------------------------------------------------------ 30.4
    {
      id: 'l30-euler',
      intro: [
        { h: 'Başlangıç değer problemi' },
        { p: 'R üzerinden V_s ile dolan bir kondansatör için KCL: C·dv/dt = (V_s − v)/R. Bu, **dv/dt = f(t, v)** biçiminde birinci dereceden bir diferansiyel denklemdir; v(0) verilince çözüm tektir. Sayısal yöntem zamanı h adımlarıyla ilerletir.' },
        { formula: 'dv/dt = (V_s − v)/τ,  τ = R·C,  v(0) = 0\nTam çözüm: v(t) = V_s·(1 − e^(−t/τ))', where: `Dersin devresi: R = 10 kΩ, C = 10 µF → τ = 0,1 s; v(0,1 s) = 5·(1 − e⁻¹) ≈ ${fmt(EX1, 4)} V.` },
        { h: 'Euler ve RK4' },
        { formula: 'Euler (açık):  v_(n+1) = v_n + h·f(v_n)\nGeri Euler (örtük):  v_(n+1) = v_n + h·f(v_(n+1))\nRK4:  k₁ = f(v_n), k₂ = f(v_n + h·k₁/2), k₃ = f(v_n + h·k₂/2), k₄ = f(v_n + h·k₃)\n      v_(n+1) = v_n + (h/6)(k₁ + 2k₂ + 2k₃ + k₄)', where: 'Euler’in küresel hatası ∝ h (1. mertebe), RK4’ünki ∝ h⁴. RK4 adım başına f’yi dört kez hesaplar.' },
        { table: { head: ['Yöntem', 'h = 0,05 s ile v(0,1 s)', 'Hata'], rows: [['Euler', `${fmt(euler(0.05, 0.1), 4)} V`, `${fmt(euler(0.05, 0.1) - EX1, 4)} V`], ['RK4', `${fmt(rk4(0.05, 0.1), 4)} V`, `${fmtS(rk4(0.05, 0.1) - EX1, 4)} V`], ['Tam', `${fmt(EX1, 4)} V`, '—']] } },
        { h: 'Kararlılık' },
        { p: 'Bu denklemde açık Euler her adımda hatayı (1 − h/τ) ile çarpar. |1 − h/τ| < 1, yani **h < 2τ** olmalıdır; aksi hâlde sayısal çözüm salınarak büyür (ıraksar). τ < h < 2τ arasında çözüm salınır ama söner. Örtük (geri) Euler’de çarpan 1/(1 + h/τ) her h için 1’den küçüktür: koşulsuz kararlıdır.' },
        { box: 'mistake', text: 'Iraksayan bir sayısal sonucu devrenin davranışı sanmak. RC devresi her zaman monoton dolar; salınım ya da büyüme yöntemin (çok büyük adımın) kusurudur.' },
        { box: 'tip', text: 'Devre simülatörleri katı (stiff) sistemlerde — çok farklı zaman sabitleri bir aradayken — örtük yöntemler (geri Euler, yamuk, Gear) kullanır: adımı kararlılık değil, doğruluk belirler.' },
      ],
      questions: [
        {
          kind: 'kavram', diff: 1,
          q: 'RC dolma devresinin dv/dt = (V_s − v)/τ denklemini KCL’den çıkar. Bu bir “başlangıç değer problemi”dir; neden başlangıç koşulu gerekir?',
          solution: [
            'Kondansatör akımı i_C = C·dv/dt, dirençten gelen akım (V_s − v)/R. KCL: C·dv/dt = (V_s − v)/R → dv/dt = (V_s − v)/(RC).',
            'Diferansiyel denklem yalnız değişim hızını verir; aynı denklemi sağlayan sonsuz çözüm vardır (v = V_s + K·e^(−t/τ)). Hangisinin gerçekleştiğini v(0) belirler.',
            'Sayısal yöntem de v(0)’dan başlar ve her adımda hızı kullanarak bir sonraki değeri hesaplar.',
          ],
          answer: 'C·dv/dt = (V_s − v)/R; başlangıç koşulu, sonsuz çözüm ailesinden gerçek olanı (K sabitini) seçer.',
        },
        {
          kind: 'hesap', diff: 1,
          q: 'Euler yöntemiyle h = 0,05 s, τ = 0,1 s, V_s = 5 V, v(0) = 0 için iki adım at: v(0,1 s) kaç volt bulunur?',
          given: ['h/τ = 0,5'],
          solution: [
            'v₁ = 0 + 0,05·(5 − 0)/0,1 = 2,5 V.',
            `v₂ = 2,5 + 0,5·(5 − 2,5) = ${fmt(EU2, 2)} V.`,
            `Kapalı biçim: Euler bu denklemde v_n = V_s·(1 − (1 − h/τ)ⁿ) verir: 5·(1 − 0,5²) = ${fmt(EU2c, 2)} V ✓.`,
          ],
          answer: `v(0,1 s) ≈ ${fmt(EU2, 2)} V (Euler)`,
          verify: [[EU2, EU2c, 1e-9]],
        },
        {
          kind: 'hesap', diff: 1,
          q: 'Aynı devrede tam çözüme göre v(0,1 s) kaçtır? İki adımlık Euler’in hatası yüzde kaçtır?',
          given: ['v(t) = 5·(1 − e^(−t/τ))', 'τ = 0,1 s'],
          solution: [
            `v(0,1) = 5·(1 − e⁻¹) = 5 × ${fmt(1 - Math.exp(-1), 4)} = ${fmt(EX1, 4)} V.`,
            `Euler hatası: ${fmt(EU2, 2)} − ${fmt(EX1, 4)} = ${fmt(EU2 - EX1, 4)} V (%${fmt(((EU2 - EX1) / EX1) * 100, 1)}).`,
            'Euler eğimi adımın başında aldığı için (eğim azalırken) hep fazla bulur.',
          ],
          answer: `${fmt(EX1, 3)} V; Euler ≈ %${fmt(((EU2 - EX1) / EX1) * 100, 0)} fazla`,
          verify: [[EX1, 3.16060, 1e-5]],
        },
        {
          kind: 'hesap', diff: 2,
          q: 'Euler’i h = τ/4 = 0,025 s ile dört adım çalıştır. v(0,1 s) ve hata ne olur? Hata h ile nasıl ölçeklendi?',
          given: ['h/τ = 0,25', 'τ = 0,1 s'],
          solution: [
            `Adımlar: v₁ = 1,25; v₂ = ${fmt(euler(0.025, 0.05), 4)}; v₃ = ${fmt(euler(0.025, 0.075), 4)}; v₄ = ${fmt(EU4, 4)} V.`,
            `Kapalı biçim: 5·(1 − 0,75⁴) = ${fmt(EU4c, 4)} V ✓.`,
            `Hata: ${fmt(EU4 - EX1, 4)} V. h = 0,05’te ${fmt(EU2 - EX1, 4)} V idi: h yarıya inince hata ≈ ${fmt((EU2 - EX1) / (EU4 - EX1), 2)} kat küçüldü (iri adımda henüz asimptotik 2’ye ulaşmadı).`,
          ],
          answer: `v ≈ ${fmt(EU4, 3)} V, hata ≈ ${fmt(EU4 - EX1, 3)} V`,
          verify: [[EU4, EU4c, 1e-9]],
        },
        {
          kind: 'hesap', diff: 2,
          q: 'Euler’in birinci mertebeden olduğunu sayıyla göster: h = 0,01 s ve h = 0,005 s ile v(0,1 s) hatalarını hesapla ve oranlarını bul.',
          solution: [
            `h = 0,01: v = ${fmt(euler(0.01, 0.1), 5)} V, hata ${fmt(errEu(0.01), 5)} V.`,
            `h = 0,005: v = ${fmt(euler(0.005, 0.1), 5)} V, hata ${fmt(errEu(0.005), 5)} V.`,
            `Oran ${fmt(ERR_R, 3)} ≈ 2: hata ∝ h (birinci mertebe).`,
          ],
          answer: `Hata oranı ≈ ${fmt(ERR_R, 2)} (≈ 2)`,
          verify: [[ERR_R, 2, 0.03]],
        },
        {
          kind: 'hesap', diff: 2,
          q: 'RK4 ile tek bir adım, h = τ = 0,1 s, v(0) = 0: k₁, k₂, k₃, k₄ ve v(0,1 s) ne olur? Tam çözümle karşılaştır.',
          given: ['f(v) = (5 − v)/0,1'],
          solution: [
            'k₁ = f(0) = 50 V/s.',
            'k₂ = f(0 + 0,05·50) = f(2,5) = 25 V/s; k₃ = f(0 + 0,05·25) = f(1,25) = 37,5 V/s; k₄ = f(0 + 0,1·37,5) = f(3,75) = 12,5 V/s.',
            `v₁ = 0 + (0,1/6)(50 + 50 + 75 + 12,5) = ${fmt(RK1, 4)} V.`,
            `Kapalı biçim: RK4 bu denklemde e^(−z)’yi 1 − z + z²/2 − z³/6 + z⁴/24 ile yaklaşıklar (z = 1: 0,375) → 5·(1 − 0,375) = ${fmt(RK1c, 4)} V ✓. Tam ${fmt(EX1, 4)} V: tek iri adımla hata yalnız ${fmt(EX1 - RK1, 3)} V.`,
          ],
          answer: `v(0,1 s) ≈ ${fmt(RK1, 3)} V (tam ${fmt(EX1, 3)} V)`,
          verify: [[RK1, RK1c, 1e-9]],
        },
        {
          kind: 'hesap', diff: 2,
          q: 'Programda adım h = 0,25 s yapılıyor (τ = 0,1 s). Euler ile 4 adım sonra (t = 1 s) v kaç volt bulunur? Sonucu yorumla.',
          given: ['h/τ = 2,5', 'v_n = V_s·(1 − (1 − h/τ)ⁿ)'],
          solution: [
            'Çarpan 1 − h/τ = −1,5: |−1,5| > 1 → kararsız.',
            `v₁ = 12,5; v₂ = −6,25; v₃ = 21,875; v₄ = ${fmtS(UNv, 3)} V.`,
            `Kapalı biçim: 5·(1 − (−1,5)⁴) = 5·(1 − 5,0625) = ${fmtS(UNc, 3)} V ✓.`,
            'Gerçek devre 1 s’de (10τ) ≈ 5 V’a oturmuştur. Salınarak büyüyen değerler yöntemin kararsızlığıdır: h < 2τ = 0,2 s olmalıdır.',
          ],
          answer: `v(1 s) ≈ ${fmtS(UNv, 2)} V: ıraksama (h > 2τ)`,
          verify: [[UNv, UNc, 1e-9]],
        },
        {
          kind: 'kod', diff: 2,
          q: 'Programdaki `float rk4(float h, float tSon)` fonksiyonu boş. f(v) = (Vs − v)/tau için RK4 ile v(tSon)’u hesaplayan C kodunu yaz.',
          given: ['float f(float v) { return (Vs - v) / tau; }', 'v(0) = 0'],
          solution: [
            '`float v = 0.0; int n = round(tSon / h);` — adım sayısı tamsayı olarak hesaplanır (t += h biriktirmek yuvarlama yüzünden bir adım kaçırabilir).',
            '`for (int i = 0; i < n; i++) {`',
            '`  float k1 = f(v); float k2 = f(v + h * k1 / 2); float k3 = f(v + h * k2 / 2); float k4 = f(v + h * k3);`',
            '`  v += h * (k1 + 2 * k2 + 2 * k3 + k4) / 6; }`',
            '`return v;` — her adımda dört eğim: başta, iki kez ortada, sonda; ağırlıklar 1-2-2-1 (Simpson kuralına benzer).',
          ],
          answer: 'n = round(tSon/h) adım; her adımda k₁…k₄ ve v += h(k₁ + 2k₂ + 2k₃ + k₄)/6.',
        },
        {
          kind: 'turetme', diff: 3,
          q: 'Açık Euler yönteminin dv/dt = −(v − V_s)/τ denkleminde kararlı olması için h < 2τ gerektiğini türet. Geri Euler’in neden koşulsuz kararlı olduğunu göster.',
          solution: [
            'Hata (ya da sapma) e_n = v_n − V_s olsun. Euler: v_(n+1) = v_n + (h/τ)(V_s − v_n) → e_(n+1) = (1 − h/τ)·e_n.',
            'Böylece e_n = (1 − h/τ)ⁿ·e₀. Sönmesi için |1 − h/τ| < 1 → −1 < 1 − h/τ < 1 → 0 < h < 2τ.',
            'h < τ: çarpan pozitif, monoton sönüm. τ < h < 2τ: çarpan negatif, salınarak sönüm. h > 2τ: |çarpan| > 1, salınarak büyüme.',
            'Geri Euler: v_(n+1) = v_n + (h/τ)(V_s − v_(n+1)) → e_(n+1) = e_n/(1 + h/τ). Her h > 0 için |1/(1 + h/τ)| < 1: koşulsuz kararlı.',
            'Genel test denklemi y′ = λy’de: açık Euler |1 + hλ| < 1 (λ = −1/τ ile aynı sonuç), geri Euler |1/(1 − hλ)| < 1 (Re λ < 0 olan her λ için) → A-kararlılık.',
          ],
          answer: 'e_(n+1) = (1 − h/τ)·e_n → |1 − h/τ| < 1 ⇔ h < 2τ; geri Euler’de çarpan 1/(1 + h/τ) < 1 her h için.',
        },
        {
          kind: 'tasarim', diff: 3,
          q: 'Programın v(0,1 s)’yi 1 mV’tan küçük hatayla RK4 ile hesaplaması isteniyor. Adım sayısı az olsun (her f hesabı zaman alıyor). h’yi seç ve gerekçelendir; Euler ile aynı doğruluk için kaç adım gerekirdi?',
          given: ['τ = 0,1 s, V_s = 5 V', 'Hedef |hata| < 1 mV'],
          solution: [
            `Aday adımlar: h = 0,1 (1 adım) hata ${fmt(errRk(0.1) * 1000, 1)} mV; h = 0,05 (2 adım) ${fmt(errRk(0.05) * 1000, 2)} mV; h = 0,025 (4 adım) ${fmt(errRk(0.025) * 1000, 3)} mV.`,
            `Seçim: h = 0,025 s (4 adım, 16 f hesabı): hata ≈ ${fmt(errRk(0.025) * 1000, 3)} mV < 1 mV, rahat pay bırakır. h = 0,05 sınırı az farkla aşar.`,
            'Kontrol yolu: RK4’te hata ∝ h⁴ olduğundan h yarıya inince ≈ 16–20 kat küçülür (1,46 → 0,074 mV).',
            `Euler ile: küresel hata h ile orantılıdır; t = τ’da kuramsal katsayı (t/τ)·e⁻¹·V_s/(2τ) ≈ ${fmt((VS * Math.exp(-1)) / (2 * TAU), 1)} V/s, yani ≈ 9 mV/ms (h = 10 ms’de ölçülen hata ${fmt(Math.abs(errEu(0.01)) * 1000, 0)} mV). 1 mV için h ≈ 0,1 ms gerekir: ≈ 1000 adım (1000 f hesabı); bu adımda hata ${fmt(Math.abs(errEu(0.0001)) * 1000, 2)} mV.`,
            'Gerekçe: yüksek mertebe yöntem, adım başına daha pahalı olsa da aynı doğruluğu çok daha az toplam işlemle verir. Kararlılık sınırı (RK4 için h < ≈ 2,78τ) bu seçimde sorun değildir.',
          ],
          answer: `h = 0,025 s (4 RK4 adımı) → hata ≈ ${fmt(errRk(0.025) * 1000, 2)} mV; Euler’de ≈ 1000 adım gerekirdi.`,
          verify: [[errRk(0.025) * 1000, 0.07379, 0.01], [Math.abs(errEu(0.0001)) * 1000, ((VS * Math.exp(-1)) / (2 * TAU)) * 0.0001 * 1000, 0.02]],
        },
        {
          kind: 'hesap', diff: 3,
          q: 'Geri (örtük) Euler ile tek adım, h = 0,25 s = 2,5τ, v(0) = 0: v(0,25 s) ne bulunur? Açık Euler ve tam çözümle karşılaştır.',
          given: ['v_(n+1) = v_n + h·(V_s − v_(n+1))/τ'],
          solution: [
            'Bilinmeyen v_(n+1) iki tarafta: v₁(1 + h/τ) = v₀ + (h/τ)·V_s.',
            `v₁ = (0 + 2,5·5)/(1 + 2,5) = 12,5/3,5 = ${fmt(BEv, 4)} V.`,
            `Tam: 5·(1 − e^(−2,5)) = ${fmt(BEex, 4)} V; açık Euler aynı adımda 12,5 V verirdi (gerçek değerin 2,7 katı ve kararsız).`,
            'Geri Euler hatalıdır (≈ 1 V eksik) ama makul ve kararlıdır; adım sayısı arttıkça gerçeğe yakınsar. Doğrusal olmayan devrelerde her adımda bir denklem (Newton ile) çözülür.',
          ],
          answer: `v ≈ ${fmt(BEv, 3)} V (tam ${fmt(BEex, 3)} V; açık Euler 12,5 V)`,
          verify: [[BEv, BEv2, 1e-9], [BEv, 25 / 7, 1e-9]],
        },
        {
          kind: 'yorum', diff: 2,
          q: 'Seri monitörde `Euler: v = 3,75` ve `Olcum: v = 3,16` satırları görülüyor (aynı devre, t = 0,1 s). Bir öğrenci “devre ya da ADC hatalı” diyor. Bu farkı yorumla; hangisine güvenilmeli ve neden?',
          solution: [
            'Ölçüm 3,16 V, tam çözüm 5·(1 − e⁻¹) = 3,161 V ile uyuşuyor: devre ve ADC doğru (ADC adımı 4,9 mV, fark 0,59 V).',
            'Euler yalnız iki adımla (h = τ/2) çalışıyor; eğimi adımın başından alıp tüm adım boyunca sabit sayar. Eğim azalırken bu hep fazla tahmin verir: %19 hata.',
            'Hata yöntemin kesme hatasıdır; h küçültülürse (ya da RK4 kullanılırsa) sayısal sonuç ölçüme yaklaşır.',
            'Beklenen noktalar: tam çözümle karşılaştırma, kesme hatasının kaynağı ve yönü, çözüm önerisi (küçük h / yüksek mertebe).',
          ],
          answer: 'Ölçüm doğru (tam çözüm 3,16 V); 3,75 V, iri adımlı Euler’in kesme hatasıdır.',
        },
        {
          kind: 'kavram', diff: 3,
          q: 'Katı (stiff) bir sistem nedir? τ₁ = 10 µs ve τ₂ = 100 ms zaman sabitli bir devreyi 1 s boyunca açık Euler ile çözmenin neden pratik olmadığını açıkla.',
          solution: [
            'Katı sistem: zaman sabitleri arasında çok büyük oran olan sistemdir (burada 10⁴). Hızlı bileşen kısa sürede söner ama kararlılık sınırını belirlemeye devam eder.',
            'Açık Euler’de her bileşen için h < 2τ gerekir: h < 20 µs. 1 s için en az 50 000 adım; oysa ilginç davranış (yavaş bileşen) h ≈ 1–10 ms ile yeterince doğru izlenebilirdi.',
            'Örtük yöntemler (geri Euler, yamuk, Gear) koşulsuz kararlıdır: hızlı bileşen söndükten sonra adım büyütülebilir; adımı yalnız doğruluk belirler. Bedel, her adımda bir denklem sistemi çözmektir.',
            'Bu yüzden devre simülatörleri örtük yöntem ve değişken adım kullanır.',
          ],
          answer: 'Zaman sabitleri çok farklıdır; açık Euler en küçük τ’ya göre (h < 20 µs) adım ister → 50 000+ adım. Örtük yöntemlerde bu sınır yoktur.',
        },
      ],
    },
    // ------------------------------------------------------------------ 30.5
    {
      id: 'l30-egri',
      intro: [
        { h: 'İnterpolasyon mu, eğri uydurma mı?' },
        { p: '**İnterpolasyon** tablodaki noktalardan **tam geçen** bir eğri kurar ve noktalar arasını okur; veriler kesin (ya da az gürültülü) olduğunda uygundur. **Eğri uydurma** ise gürültülü ölçümlere noktalardan geçmesi gerekmeyen, en iyi uyan basit bir model (örneğin doğru) yerleştirir. Tablo dışında değer okumak (dışdeğerleme / ekstrapolasyon) ancak model doğruysa güvenilirdir.' },
        { formula: 'Doğrusal interpolasyon:  y = y_i + (y_(i+1) − y_i)·(x − x_i)/(x_(i+1) − x_i)', where: `Dersin NTC tablosu: 20, 25, 30, 35, 40 °C → ADC ${AK.join(', ')}. ADC = ${A32} → ${fmt(T32i, 2)} °C (gerçek 32 °C).` },
        { h: 'En küçük kareler doğrusu' },
        { formula: 'S = Σ (y_i − a·x_i − b)²  →  en küçük\na = Σ(x_i − x̄)(y_i − ȳ) / Σ(x_i − x̄)²      b = ȳ − a·x̄', where: `NTC için T = a·ADC + b: a ≈ ${fmt(FIT.a, 5)} °C/basamak, b ≈ ${fmtS(FIT.b, 3)} °C. 1 LSB hata ≈ ${fmt(FIT.a, 3)} °C.` },
        { h: 'Doğrusallaştırma' },
        { p: 'Üstel modeller logaritmayla doğruya dönüşür: y = A·e^(kx) → ln y = ln A + k·x. NTC: R = R₂₅·e^(B(1/T − 1/T₂₅)) → ln R = B·(1/T) + sabit; (1/T, ln R) noktalarının eğimi B’dir (T kelvin).' },
        { h: 'Hata türleri' },
        { table: { head: ['Hata', 'Kaynağı', 'Azaltma'], rows: [['Kesme (yöntem)', 'sonsuz işlemin sonlu adımla kesilmesi (doğru yerine eğri, h > 0)', 'daha küçük adım, daha yüksek mertebe'], ['Yuvarlama', 'sonlu basamak (32 bit float ≈ 7 basamak)', 'kararlı formül, double, yok olmadan kaçınmak'], ['Model', 'yanlış model seçimi (eğriye doğru uydurmak)', 'fiziğe uygun model, doğrusallaştırma'], ['Ölçüm', 'gürültü, ADC nicemlemesi', 'çok ölçümün ortalaması, eğri uydurma']] } },
        { box: 'mistake', text: `Kalibrasyon aralığı dışına doğruyla dışdeğerleme yapmak: 20–40 °C’ye uydurulan doğru 60 °C’de ${fmt(T60l, 1)} °C gösterir (≈ ${fmt(60 - T60l, 1)} °C düşük), çünkü NTC eğrisi büküktür.` },
      ],
      questions: [
        {
          kind: 'kavram', diff: 1,
          q: 'İnterpolasyon ile en küçük kareler eğri uydurmanın farkını açıkla. Gürültülü 20 ölçüm noktasına 19. dereceden interpolasyon polinomu geçirmek neden kötü bir fikirdir?',
          solution: [
            'İnterpolasyon tüm noktalardan tam geçer; eğri uydurma hataların kareleri toplamını en küçük yapan (noktalardan geçmesi gerekmeyen) basit bir model seçer.',
            'Gürültülü veride interpolasyon gürültüyü de “öğrenir”: eğri noktalar arasında gereksiz salınımlar yapar.',
            'Yüksek dereceli eşit aralıklı interpolasyon polinomu ayrıca uçlara doğru şiddetle salınır (Runge olgusu); noktalar arasındaki ve özellikle dışındaki değerler anlamsızlaşır.',
            'Doğrusu: fiziğe uygun az parametreli bir modeli en küçük karelerle uydurmak ya da parçalı (doğrusal / kübik spline) interpolasyon kullanmak.',
          ],
          answer: 'İnterpolasyon noktalardan tam geçer, eğri uydurma en iyi uyar; yüksek dereceli polinom gürültüyü izler ve uçlarda salınır (Runge).',
        },
        {
          kind: 'hesap', diff: 1,
          q: `NTC kalibrasyon tablosunda 30 °C → ADC ${AK[2]}, 35 °C → ADC ${AK[3]}. ADC = ${A32} okunuyorsa doğrusal interpolasyonla sıcaklık kaç °C?`,
          given: [`(30 °C, ${AK[2]})`, `(35 °C, ${AK[3]})`, `ADC = ${A32}`],
          solution: [
            `T = 30 + 5·(${A32} − ${AK[2]})/(${AK[3]} − ${AK[2]}) = 30 + 5·${A32 - AK[2]}/${AK[3] - AK[2]}.`,
            `T = ${fmt(T32i, 2)} °C.`,
            `Gerçek sıcaklık 32 °C: fark ${fmt(T32i - 32, 2)} °C (iki yakın nokta arasında eğri neredeyse doğru; ADC yuvarlaması da katkı verir).`,
          ],
          answer: `T ≈ ${fmt(T32i, 2)} °C`,
          verify: [[T32i, 32, 0.01]],
        },
        {
          kind: 'hesap', diff: 1,
          q: '(0; 1,0), (1; 2,9), (2; 5,1), (3; 7,0) noktalarına en küçük kareler doğrusu y = a·x + b uydur. Kalanları (artıkları) bul.',
          given: ['x = 0, 1, 2, 3', 'y = 1,0; 2,9; 5,1; 7,0'],
          solution: [
            'x̄ = 1,5; ȳ = 4,0.',
            `Σ(x − x̄)(y − ȳ) = 4,5 + 0,55 + 0,55 + 4,5 = ${fmt(TOYf.sxy, 2)}; Σ(x − x̄)² = ${fmt(TOYf.sxx, 0)}.`,
            `a = ${fmt(TOYf.sxy, 2)}/${fmt(TOYf.sxx, 0)} = ${fmt(TOYf.a, 3)}; b = 4,0 − ${fmt(TOYf.a, 3)}·1,5 = ${fmt(TOYf.b, 3)}.`,
            `Kalanlar: ${TOYres.map((r) => fmtS(r, 2)).join('; ')} (toplamları sıfır: en küçük kareler doğrusu (x̄, ȳ)’den geçer).`,
          ],
          answer: `y ≈ ${fmt(TOYf.a, 2)}·x + ${fmt(TOYf.b, 2)}`,
          verify: [[TOYf.a, TOYn.a, 1e-9], [TOYf.b, TOYn.b, 1e-9], [TOYf.a, 2.02, 1e-9]],
        },
        {
          kind: 'hesap', diff: 2,
          q: `NTC kalibrasyonundaki beş noktaya (ADC = ${AK.join(', ')}; T = 20, 25, 30, 35, 40 °C) en küçük kareler doğrusu T = a·ADC + b uydur.`,
          given: [`ADC = ${AK.join(', ')}`, 'T = 20, 25, 30, 35, 40 °C'],
          solution: [
            `x̄ = ${fmt(FIT.xo, 1)}; ȳ = ${fmt(FIT.yo, 0)} °C.`,
            `Σ(x − x̄)(y − ȳ) = ${fmt(FIT.sxy, 1)}; Σ(x − x̄)² = ${fmt(FIT.sxx, 1)}.`,
            `a = ${fmt(FIT.a, 5)} °C/basamak; b = ${fmt(FIT.yo, 0)} − ${fmt(FIT.a, 5)}·${fmt(FIT.xo, 1)} = ${fmtS(FIT.b, 3)} °C.`,
            'Sağlama (normal denklemler: a = (nΣxy − ΣxΣy)/(nΣx² − (Σx)²)) aynı sonucu verir.',
          ],
          answer: `T ≈ ${fmt(FIT.a, 4)}·ADC ${FIT.b < 0 ? '−' : '+'} ${fmt(Math.abs(FIT.b), 2)} °C`,
          verify: [[FIT.a, FITn.a, 1e-9], [FIT.b, FITn.b, 1e-9]],
        },
        {
          kind: 'hesap', diff: 2,
          q: `Bu doğru modeli (T = a·ADC + b) ADC = ${A32} için kaç °C verir? İnterpolasyonla ve gerçek sıcaklıkla (32 °C) karşılaştır; 1 LSB’lik ADC hatası kaç °C’ye karşılık gelir?`,
          given: [`a ≈ ${fmt(FIT.a, 5)}, b ≈ ${fmtS(FIT.b, 3)}`],
          solution: [
            `T = ${fmt(FIT.a, 5)} × ${A32} ${FIT.b < 0 ? '−' : '+'} ${fmt(Math.abs(FIT.b), 3)} = ${fmt(T32l, 2)} °C.`,
            `İnterpolasyon ${fmt(T32i, 2)} °C, gerçek 32 °C: doğru modelin hatası ${fmt(T32l - 32, 2)} °C, interpolasyonunki ${fmt(T32i - 32, 2)} °C.`,
            'Neden? NTC eğrisi büküktür; tek doğru beş noktanın hepsine en iyi uymaya çalışır, ortada eğriden sapar. İnterpolasyon yerel olduğu için daha doğrudur.',
            `1 LSB → ΔT = a = ${fmt(FIT.a, 3)} °C (nicemleme çözünürlüğü).`,
          ],
          answer: `≈ ${fmt(T32l, 2)} °C (hata ≈ ${fmt(T32l - 32, 2)} °C); 1 LSB ≈ ${fmt(FIT.a, 3)} °C`,
          verify: [[T32l, T32ln, 1e-9]],
        },
        {
          kind: 'hesap', diff: 2,
          q: `Bir NTC’nin direnci 20 °C’de ${RN20} Ω, 40 °C’de ${RN40} Ω ölçülüyor. R = R₀·e^(B(1/T − 1/T₀)) modeliyle B katsayısını bul.`,
          given: [`R(20 °C) = ${RN20} Ω`, `R(40 °C) = ${RN40} Ω`, 'T kelvin: 293,15 K ve 313,15 K'],
          solution: [
            'Doğrusallaştır: ln R = B·(1/T) + sabit. İki noktadan eğim: B = ln(R₁/R₂)/(1/T₁ − 1/T₂).',
            `ln(${RN20}/${RN40}) = ${fmt(Math.log(RN20 / RN40), 5)}; 1/293,15 − 1/313,15 = ${sci(1 / 293.15 - 1 / 313.15, 4)} K⁻¹.`,
            `B = ${fmt(Bfit, 0)} K.`,
          ],
          answer: `B ≈ ${fmt(Bfit, 0)} K`,
          verify: [[Bfit, 3950, 0.001]],
        },
        {
          kind: 'hesap', diff: 2,
          q: `Bir ölçümde x = 0, 1, 2, 3 için y = ${EXPD.y.map((v) => fmt(v, 3)).join('; ')} bulunuyor. y = A·e^(kx) modelini logaritmik dönüşümle doğrusal en küçük karelerle uydur.`,
          given: ['ln y = ln A + k·x'],
          solution: [
            `ln y = ${EXPD.y.map((v) => fmt(Math.log(v), 4)).join('; ')}.`,
            `(x, ln y) noktalarına doğru: eğim k = ${fmt(EXPf.a, 4)}, kesim ln A = ${fmt(EXPf.b, 4)}.`,
            `A = e^${fmt(EXPf.b, 4)} = ${fmt(EXP_A, 4)}.`,
            'Not: log uzayında en küçük kareler, bağıl hataları eşit ağırlıklandırır; orijinal uzaydaki en küçük kareler çözümünden biraz farklıdır.',
          ],
          answer: `y ≈ ${fmt(EXP_A, 3)}·e^(${fmt(EXPf.a, 3)}·x)`,
          verify: [[EXPf.a, 0.5, 0.001], [EXP_A, 2, 0.001]],
        },
        {
          kind: 'kod', diff: 2,
          q: 'Programdaki `void ekk(int x[], float y[], int n)` fonksiyonu yarım; global `egim` ve `kesim` 0 kalıyor. En küçük kareler doğrusunu hesaplayan C kodunu yaz.',
          given: ['float egim, kesim;', 'x[]: ADC değerleri, y[]: sıcaklıklar, n = 5'],
          solution: [
            'Ortalamalar: `float xo = 0, yo = 0; for (int i = 0; i < n; i++) { xo += x[i]; yo += y[i]; } xo /= n; yo /= n;`',
            'Toplamlar: `float sxy = 0, sxx = 0; for (int i = 0; i < n; i++) { float dx = x[i] - xo; sxy += dx * (y[i] - yo); sxx += dx * dx; }`',
            'Sonuç: `egim = sxy / sxx; kesim = yo - egim * xo;`',
            'Neden önce ortalamayı çıkarıyoruz? nΣx² − (Σx)² formülü, x ≈ 500 gibi büyük değerlerde birbirine çok yakın iki büyük sayının farkıdır; 32 bit float’ta yok olma (cancellation) hatası yaratır. Ortalamadan sapmalarla hesap sayısal olarak kararlıdır.',
          ],
          answer: 'Ortalamalar → sapma çarpımları toplamı sxy ve sxx → egim = sxy/sxx, kesim = ȳ − egim·x̄ (ortalamadan sapmalarla, float’ta kararlı).',
        },
        {
          kind: 'turetme', diff: 3,
          q: 'S(a, b) = Σ (y_i − a·x_i − b)² toplamını en küçük yapan a ve b’nin a = Σ(x_i − x̄)(y_i − ȳ)/Σ(x_i − x̄)², b = ȳ − a·x̄ olduğunu türet.',
          solution: [
            '∂S/∂b = −2Σ(y_i − a·x_i − b) = 0 → Σy_i = aΣx_i + n·b → b = ȳ − a·x̄ (doğru (x̄, ȳ)’den geçer).',
            '∂S/∂a = −2Σx_i(y_i − a·x_i − b) = 0 → Σx_iy_i = aΣx_i² + bΣx_i (normal denklemler).',
            'b’yi yerine koy: Σx_iy_i − ȳΣx_i = a(Σx_i² − x̄Σx_i).',
            'Σx_iy_i − nx̄ȳ = Σ(x_i − x̄)(y_i − ȳ) ve Σx_i² − nx̄² = Σ(x_i − x̄)² özdeşlikleriyle a = Σ(x_i − x̄)(y_i − ȳ)/Σ(x_i − x̄)².',
            'S, a ve b’nin dışbükey ikinci dereceden fonksiyonudur (Hessian pozitif tanımlı, x’ler hepsi aynı değilse): bulunan kritik nokta en küçüktür.',
          ],
          answer: '∂S/∂b = 0 → b = ȳ − a·x̄; ∂S/∂a = 0 ile birleştirince a = Sxy/Sxx.',
        },
        {
          kind: 'tasarim', diff: 3,
          q: 'Aynı NTC + 10 kΩ bölücüyü 0–80 °C aralığında ±0,5 °C doğrulukla okuyacak bir kalibrasyon/hesap yöntemi tasarla. Tek doğrunun neden yetmediğini, hangi modeli ve kaç kalibrasyon noktasını seçtiğini gerekçelendir.',
          solution: [
            `Tek doğru yetmez: 20–40 °C’ye uydurulan doğru 60 °C’de bile ≈ ${fmt(60 - T60l, 1)} °C düşük okur; NTC’nin direnci sıcaklıkla üstel değişir ve bölücü bunu S biçimli bir eğriye çevirir.`,
            'Seçenek 1 (fizik modeli): ADC’den R’yi hesapla (R = 10 kΩ·(1023/ADC − 1)), sonra 1/T = 1/T₀ + ln(R/R₀)/B (ya da üç parametreli Steinhart–Hart: 1/T = A + B·ln R + C·(ln R)³). Parametreler 3–5 kalibrasyon noktasından en küçük karelerle (doğrusallaştırılmış biçimde) bulunur.',
            'Seçenek 2 (tablo): 5 °C aralıklı 17 noktalı tablo + parçalı doğrusal interpolasyon. 30–35 °C aralığında interpolasyon hatası ≈ 0,1 °C idi; uçlarda eğrilik arttığı için aralıklar orada sıklaştırılabilir.',
            `Çözünürlük denetimi: ADC eğimi 25 °C’de ≈ ${fmt(ADCSLOPE(25), 1)} basamak/°C iken sıcak uçta küçülür (80 °C’de ≈ ${fmt(ADCSLOPE(80), 1)} basamak/°C → 1 LSB ≈ ${fmt(1 / ADCSLOPE(80), 2)} °C). ±0,5 °C için yeterlidir ama pay azalır; gerekirse seri direnç aralığın ortasındaki NTC direncine yakın seçilir ve birkaç okumanın ortalaması alınır.`,
            'Gerekçe: model hatası (doğru yerine eğri) en büyük hata kaynağıdır; fiziğe uygun model az noktayla tüm aralıkta doğru sonuç verir, tablo yöntemi ise hesapça ucuzdur (Arduino’da log gerekmez).',
          ],
          answer: 'Tek doğru yerine Steinhart–Hart / B modeli (3–5 nokta, doğrusallaştırılmış en küçük kareler) ya da sık aralıklı tablo + parçalı interpolasyon; uçlardaki ADC çözünürlüğü denetlenir.',
        },
        {
          kind: 'yorum', diff: 2,
          q: `NTC 60 °C’ye ısıtılıyor (ADC ≈ ${A60}). 20–40 °C verisine uydurulan doğru model ${fmt(T60l, 1)} °C gösteriyor. Bu sonucu yorumla: hata nereden geliyor ve hangi yöne?`,
          solution: [
            'Bu bir dışdeğerlemedir: model yalnız 20–40 °C aralığında veriyle desteklenir.',
            'Sıcaklık arttıkça NTC direnci azalır ve ADC artar, ama artış hızı (ADC/°C) azalır: eğri yukarı doğru bükülür. 20–40 °C’nin eğimiyle uzatılan doğru bu bükülmeyi bilmez.',
            `Aynı ADC artışına gerçekte daha büyük bir sıcaklık artışı karşılık gelir; doğru model sıcaklığı eksik tahmin eder: ${fmt(T60l, 1)} °C (≈ ${fmt(60 - T60l, 1)} °C düşük).`,
            'Bu bir model (kesme) hatasıdır; ölçüm ya da yuvarlama hatası değildir. Çare: kalibrasyon aralığını genişletmek ya da fiziğe uygun (üstel/Steinhart–Hart) model kullanmak.',
          ],
          answer: `Dışdeğerleme; eğri büküldüğü için doğru model ≈ ${fmt(60 - T60l, 0)} °C düşük okur (model hatası).`,
        },
        {
          kind: 'hesap', diff: 3,
          q: 'x = 0,001 için 1 − cos x değeri 32 bit float ile iki yoldan hesaplanıyor: (a) doğrudan `1 - cos(x)`, (b) `2*sin(x/2)*sin(x/2)`. Her birinin sonucunu ve bağıl hatasını bul; farkı açıkla.',
          given: ['32 bit float: 1’e yakın sayılar arasındaki aralık ≈ 5,96·10⁻⁸ (2⁻²⁴)', 'Gerçek değer ≈ x²/2'],
          solution: [
            `Gerçek: 1 − cos(0,001) = ${sci(CAN_true, 6)} (≈ x²/2 = 5·10⁻⁷).`,
            `(a) cos(0,001) = 0,9999995 float’a yuvarlanırken en yakın 2⁻²⁴ katına gider; fark ${sci(CAN_bad, 4)} çıkar: bağıl hata %${fmtS(CAN_err, 1)}.`,
            `(b) sin(0,0005) küçük bir sayıdır ve float’ta tam 7 basamakla temsil edilir: 2·sin²(x/2) = ${sci(CAN_good, 4)}, bağıl hata ≈ ${sci(Math.abs((CAN_good - CAN_true) / CAN_true), 1)} (float duyarlığının altında).`,
            'Açıklama: (a)’da birbirine çok yakın iki sayı çıkarılıyor; ortak ilk basamaklar sadeleşir, geriye cos’un yuvarlama hatası kalır (yok olma / catastrophic cancellation). (b) aynı niceliği çıkarma yapmadan hesaplar.',
          ],
          answer: `(a) ≈ ${sci(CAN_bad, 3)} (≈ %${fmt(Math.abs(CAN_err), 0)} hata), (b) ≈ ${sci(CAN_good, 3)} (doğru)`,
          verify: [[CAN_good, (XC * XC) / 2, 1e-4], [CAN_bad, 8 * 2 ** -24, 1e-6]],
        },
        {
          kind: 'kavram', diff: 2,
          q: 'Kesme hatası ile yuvarlama hatasını ayırt et. Sayısal türevde (f(x + h) − f(x))/h adımı h küçüldükçe toplam hata neden önce azalıp sonra artar?',
          solution: [
            'Kesme hatası yöntemden gelir: sonsuz bir işlemi (limit, integral, seri) sonlu adımla kesmenin bedelidir; ileri farkta ≈ (h/2)·|f″|, h küçüldükçe azalır.',
            'Yuvarlama hatası sonlu basamaktan gelir: f(x + h) ve f(x) her biri ≈ ε·|f| hatalıdır (ε ≈ 6·10⁻⁸ float, 1,1·10⁻¹⁶ double); farkları h’ye bölünür → ≈ 2ε|f|/h, h küçüldükçe artar.',
            'Toplam ≈ (h/2)|f″| + 2ε|f|/h; en küçük değer h ≈ 2√(ε|f|/|f″|) civarındadır (float’ta ≈ 10⁻⁴·ölçek, double’da ≈ 10⁻⁸·ölçek).',
            'Sonuç: h’yi sonsuz küçültmek doğruluğu artırmaz; uygun h ya da merkezî fark (kesme ∝ h²) seçilir.',
          ],
          answer: 'Kesme hatası yöntemden (∝ h), yuvarlama hatası sonlu basamaktan (∝ ε/h) gelir; toplamları bir en uygun h’de en küçüktür.',
        },
      ],
    },
  ],
};
