// Seviye 23 konu anlatımı: ders açılınca yüklenir (başlangıç paketini küçük tutar).
// Ders iskeleti (adımlar, sınav, kurulum) l23.js içindedir.
import { plot, sketch, sym, ARROW_DEF } from './kit.js';
import { GEN_R, fmt, TAU1, A1, D1, PK1, F02, Q2, A2, K2, FP3, FZ3, FM3, PHM3, L4, RL4, C4, Z4, Q4, MP4 } from './l23.js';

const range = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n));

const ltiFig = sketch(
  `${ARROW_DEF}${sym.text(22, 60, 'x(t)', 'sk-t', 'start')}${sym.arrow(58, 64, 128, 64, 'giriş')}${sym.box(190, 64, 120, 50, 'h(t)  ⇄  H(s)')}${sym.arrow(252, 64, 322, 64, 'çıkış')}${sym.text(330, 60, 'y(t)', 'sk-t', 'start')}${sym.text(190, 120, 'y(t) = x(t) ∗ h(t)        Y(s) = H(s)·X(s)', 'sk-al')}${sym.text(190, 142, 'DZD sistem, dürtü cevabı h(t) ile tümüyle belirlenir', 'sk-al')}`,
  380,
  155,
);

const impulsePlot = plot({
  series: [
    { pts: range(120, (u) => [u * 5, Math.exp(-u * 5)]), label: 'τ·h(t) = e^(−t/τ)' },
    { pts: range(120, (u) => [u * 5, 1 - Math.exp(-u * 5)]), label: 's(t) = 1 − e^(−t/τ)' },
  ],
  x0: 0,
  x1: 5,
  y0: 0,
  y1: 1.05,
  xlabel: 't / τ',
  ylabel: 'normalize',
  vlines: [{ x: 1, label: 'τ' }],
});

const sq = (t, N) => {
  let s = 0;
  for (let n = 1; n <= N; n += 2) s += Math.sin(2 * Math.PI * n * t) / n;
  return (4 / Math.PI) * s;
};

const partialPlot = plot({
  series: [
    { pts: range(200, (u) => [u * 2, sq(u * 2, 1)]), label: 'yalnız n = 1' },
    { pts: range(200, (u) => [u * 2, sq(u * 2, 5)]), label: 'n = 1, 3, 5' },
    { pts: range(400, (u) => [u * 2, sq(u * 2, 25)]), label: 'n ≤ 25' },
  ],
  x0: 0,
  x1: 2,
  y0: -1.4,
  y1: 1.4,
  xlabel: 't / T',
  ylabel: 'x(t) / A',
  hlines: [{ y: 1, label: 'A' }, { y: 4 / Math.PI, label: '4A/π' }],
});

const lagMag = (lf) => 20 * Math.log10(Math.hypot(1, 10 ** lf / FZ3) / Math.hypot(1, 10 ** lf / FP3));

const lagAsym = (lf) => (lf < Math.log10(FP3) ? 0 : lf < Math.log10(FZ3) ? -20 * (lf - Math.log10(FP3)) : -20);

const bodeMag = plot({
  series: [
    { pts: range(160, (u) => [u * 4, lagMag(u * 4)]), label: '|H(jω)| gerçek' },
    { pts: range(160, (u) => [u * 4, lagAsym(u * 4)]), label: 'asimptot', dash: true },
  ],
  x0: 0,
  x1: 4,
  y0: -25,
  y1: 3,
  xlabel: 'log₁₀ f (Hz)',
  ylabel: 'kazanç (dB)',
  vlines: [{ x: Math.log10(FP3), label: 'f_p' }, { x: Math.log10(FZ3), label: 'f_z' }],
  ticksY: [-20, -15, -10, -5, 0],
});

const bodePh = plot({
  series: [{ pts: range(160, (u) => [u * 4, ((Math.atan(10 ** (u * 4) / FZ3) - Math.atan(10 ** (u * 4) / FP3)) * 180) / Math.PI]), label: '∠H(jω)' }],
  x0: 0,
  x1: 4,
  y0: -60,
  y1: 0,
  xlabel: 'log₁₀ f (Hz)',
  ylabel: 'faz (°)',
  vlines: [{ x: Math.log10(FM3), label: 'f_m = √(f_p·f_z)' }],
  marks: [{ x: Math.log10(FM3), y: -PHM3, label: `−${fmt(PHM3, 1)}°` }],
  h: 170,
});

const lagFig = sketch(
  `${sym.text(18, 44, 'v_g', 'sk-t', 'start')}${sym.wire([[40, 40], [70, 40]])}${sym.resistor(95, 40, 'R1')}${sym.wire([[120, 40], [250, 40]])}${sym.dot(180, 40)}${sym.wire([[180, 40], [180, 50]])}${sym.resistor(180, 75, 'R2', true)}${sym.cap(180, 125, 'C', true)}${sym.wire([[180, 150], [180, 160], [40, 160]])}${sym.ground(180, 160)}${sym.text(258, 44, 'v_ç', 'sk-t', 'start')}${sym.text(300, 100, 'H(s) = (1 + sR2C) / (1 + s(R1+R2)C)', 'sk-al')}`,
  420,
  185,
);

 // ζ = 1/√2 için R
const MR4 = 1 / (2 * Z4 * Math.sqrt(1 - Z4 * Z4));

const mag2 = (u, z) => 1 / Math.hypot(1 - u * u, 2 * z * u);

const peakPlot = plot({
  series: [0.1, 0.25, 0.707, 1.5].map((z) => ({ pts: range(160, (v) => { const lu = -1 + 2 * v; return [lu, 20 * Math.log10(mag2(10 ** lu, z))]; }), label: `ζ = ${String(z).replace('.', ',')}` })),
  x0: -1,
  x1: 1,
  y0: -40,
  y1: 16,
  xlabel: 'log₁₀ (ω / ω₀)',
  ylabel: '|H| (dB)',
  vlines: [{ x: 0, label: 'ω₀' }],
  ticksY: [-40, -30, -20, -10, 0, 10],
});

const poleFig = sketch(
  `${ARROW_DEF}${sym.arrow(30, 95, 350, 95)}${sym.text(352, 112, 'σ (Re)')}${sym.arrow(250, 180, 250, 10)}${sym.text(262, 18, 'jω (Im)', 'sk-t', 'start')}<path class="sk-s" d="M250 95 m-110 0 a110 110 0 0 1 110 -110" style="stroke-dasharray:4 4"/><path class="sk-s" d="M250 95 m-110 0 a110 110 0 0 0 110 110" style="stroke-dasharray:4 4"/>${sym.text(206, 22, '×', 'sk-p')}${sym.text(206, 178, '×', 'sk-p')}<path class="sk-a" d="M250 95 L208 20"/>${sym.text(196, 60, 'ω₀', 'sk-al', 'end')}${sym.text(232, 78, 'θ', 'sk-p')}${sym.text(120, 60, 'cos θ = ζ', 'sk-al')}${sym.text(205, 110, '−ζω₀', 'sk-al')}${sym.text(262, 26, 'ω_d', 'sk-al', 'start')}${sym.text(90, 150, 'sol yarı düzlem: kararlı', 'sk-al')}`,
  390,
  190,
);

const aliasPlot = plot({
  series: [
    { pts: range(400, (u) => [u * 100, Math.sin(2 * Math.PI * 0.09 * u * 100)]), label: 'gerçek: 90 Hz' },
    { pts: range(200, (u) => [u * 100, -Math.sin(2 * Math.PI * 0.01 * u * 100)]), label: 'görünen: 10 Hz', dash: true },
  ],
  x0: 0,
  x1: 100,
  y0: -1.3,
  y1: 1.3,
  xlabel: 't (ms) — örnekler her 10 ms’de (f_s = 100 Hz)',
  ylabel: 'x(t)',
  marks: Array.from({ length: 11 }, (_, n) => ({ x: n * 10, y: Math.sin(2 * Math.PI * 0.9 * n) })),
});

const foldPlot = plot({
  series: [{ pts: range(300, (u) => { const f = u * 300; const r = f % 100; return [f, Math.min(r, 100 - r)]; }), label: 'görünen frekans' }],
  x0: 0,
  x1: 300,
  y0: 0,
  y1: 60,
  xlabel: 'gerçek frekans f (Hz),  f_s = 100 Hz',
  ylabel: 'f_görünen (Hz)',
  hlines: [{ y: 50, label: 'f_s / 2 (Nyquist)' }],
  marks: [{ x: 10, y: 10, label: '10' }, { x: 90, y: 10, label: '90' }, { x: 110, y: 10, label: '110' }],
  h: 170,
});

// ------------------------------------------------------------------ konu anlatımı: ortak yardımcılar ve çözümlü örnek sayıları
const sf = (v, d = 2) => `${v < 0 ? '−' : ''}${fmt(Math.abs(v), d)}`;

const dB = (g) => 20 * Math.log10(g);

const DEG = 180 / Math.PI;

// 23.1 örnekleri
const E11_TAU = 0.01;

 // s
const E11_A = 3;

 // V adım
const E11 = E11_A * (1 - Math.exp(-2));

 // t = 2τ'daki çıkış
const E11_NUM = (() => {
  // konvolüsyon integralini sayısal (dikdörtgen) toplamla hesapla: y(2τ) = Σ x·h(t − λ)·Δλ
  const n = 20000;
  const t = 2 * E11_TAU;
  const d = t / n;
  let s = 0;
  for (let k = 0; k < n; k++) s += E11_A * (1 / E11_TAU) * Math.exp(-(t - (k + 0.5) * d) / E11_TAU) * d;
  return s;
})();

const E12_TAU = 2200 * 10e-6;

 // 22 ms
const E12_APX = (3 * 0.002) / E12_TAU;

const E12_EX = 3 * (1 - Math.exp(-0.002 / E12_TAU));

const E13_T4 = TAU1 * Math.log(5);

 // 5 V adımda 4 V'a ulaşma süresi
const E13_V05 = 5 * (1 - Math.exp(-0.5 / TAU1));

const pulseNorm = (u, d) => (u < d ? 1 - Math.exp(-u) : (1 - Math.exp(-d)) * Math.exp(-(u - d))) / d;

const pulsePlot = plot({
  series: [
    { pts: range(200, (v) => [v * 4, Math.exp(-v * 4)]), label: 'τ·h(t)' },
    { pts: range(200, (v) => [v * 4, pulseNorm(v * 4, 0.1)]), label: 'Δ = 0,1τ' },
    { pts: range(200, (v) => [v * 4, pulseNorm(v * 4, 0.5)]), label: 'Δ = 0,5τ' },
    { pts: range(200, (v) => [v * 4, pulseNorm(v * 4, 1)]), label: 'Δ = τ' },
  ],
  x0: 0,
  x1: 4,
  y0: 0,
  y1: 1.05,
  xlabel: 't / τ',
  ylabel: 'y · τ / (A·Δ)',
});

// 23.2 örnekleri
const E21 = [1, 3, 5].map((n) => (4 * 12) / (n * Math.PI));

const E22_C1 = (8 * 2) / Math.PI ** 2;

const E22_FRAC = (E22_C1 / Math.SQRT2 / (2 / Math.sqrt(3))) ** 2;

const att2 = (n) => 1 / Math.hypot(1, Q2 * (n - 1 / n));

 // |H(nf₀)| / |H(f₀)|
const E23 = (1 / 3) * att2(3);

 // çıkışta 3. harmonik / temel
const H2ROWS = [1, 3, 5, 7].map((n) => [`${n}`, `${fmt((n * F02) / 1000, 2)} kHz`, `${fmt(4 / (n * Math.PI), 3)}·A`, n === 1 ? '1' : `1 / ${fmt(1 / att2(n), 1)}`, `%${fmt((100 * att2(n)) / n, n === 1 ? 0 : 2)}`]);

const SQ3_TH = (() => {
  // jeneratör f₀/3'te kare dalga: tüm tek harmoniklerin V_R (RMS) toplamı
  let s = 0;
  for (let n = 1; n < 400; n += 2) {
    const u = n / 3;
    const c = ((4 * A2) / (n * Math.PI)) * K2 / Math.hypot(1, Q2 * (u - 1 / u));
    s += (c * c) / 2;
  }
  return Math.sqrt(s);
})();

const specPlot = plot({
  series: [
    { pts: [1, 3, 5, 7, 9, 11].flatMap((n) => [[n - 0.15, 0], [n - 0.15, 4 / (n * Math.PI)], [n - 0.15, 0]]), label: 'kare: 4/(nπ)' },
    { pts: [1, 3, 5, 7, 9, 11].flatMap((n) => [[n + 0.15, 0], [n + 0.15, 8 / (n * n * Math.PI ** 2)], [n + 0.15, 0]]), label: 'üçgen: 8/(n²π²)' },
  ],
  x0: 0,
  x1: 12,
  y0: 0,
  y1: 1.4,
  xlabel: 'harmonik numarası n  (frekans n·f₀)',
  ylabel: 'cₙ / A',
  ticksX: [1, 3, 5, 7, 9, 11],
  h: 180,
});

// 23.3 örnekleri
const E31_FC = 1 / (2 * Math.PI * 3300 * 47e-9);

const E31_DB = dB(1 / Math.hypot(1, 10));

const E31_PH = -Math.atan(10) * DEG;

const E32_FP = 1 / (2 * Math.PI * 5700 * 0.47e-6);

const E32_FZ = 1 / (2 * Math.PI * 1000 * 0.47e-6);

const E32_A = 1000 / 5700;

const E32_PHM = Math.asin((1 - E32_A) / (1 + E32_A)) * DEG;

const E32_FM = Math.sqrt(E32_FP * E32_FZ);

const lagH = (f) => Math.hypot(1, f / FZ3) / Math.hypot(1, f / FP3);

const E33_DB = dB(lagH(100));

const E33_AS = -20 * Math.log10(100 / FP3);

const E33_PH = (Math.atan(100 / FZ3) - Math.atan(100 / FP3)) * DEG;

const BODE_FC = (() => {
  // Bode aracı −3 dB'yi ilk noktaya (10 Hz) göre arar: |H(f)| = |H(10)| − 3 dB olan f
  const target = dB(lagH(10)) - 3;
  let lo = 10;
  let hi = 1000;
  for (let k = 0; k < 60; k++) {
    const m = Math.sqrt(lo * hi);
    if (dB(lagH(m)) > target) lo = m;
    else hi = m;
  }
  return lo;
})();

const pzFig = sketch(
  `${ARROW_DEF}${sym.arrow(20, 80, 365, 80)}${sym.text(362, 98, 'σ', 'sk-t', 'end')}${sym.arrow(320, 150, 320, 12)}${sym.text(330, 20, 'jω', 'sk-t', 'start')}${sym.text(250, 85, '×', 'sk-p')}${sym.text(250, 64, '−ω_p', 'sk-al')}<circle class="sk-s" cx="110" cy="80" r="6"/>${sym.text(110, 64, '−ω_z', 'sk-al')}${sym.text(250, 112, 'kutup: 1/((R1+R2)C)', 'sk-t')}${sym.text(110, 112, 'sıfır: 1/(R2·C)', 'sk-t')}${sym.text(190, 140, 'ikisi de sol yarı düzlemde, gerçek eksen üstünde', 'sk-al')}`,
  380,
  155,
);

// 23.4 örnekleri
const mpOf = (z) => Math.exp((-Math.PI * z) / Math.sqrt(1 - z * z));

const E41_Z = 0.3;

const E41_W0 = 2 * Math.PI * 100;

const E41_WD = E41_W0 * Math.sqrt(1 - E41_Z ** 2);

const E41_MP = mpOf(E41_Z);

const E41_TP = Math.PI / E41_WD;

const E41_MR = 1 / (2 * E41_Z * Math.sqrt(1 - E41_Z ** 2));

const E42_Z = -Math.log(0.1) / Math.sqrt(Math.PI ** 2 + Math.log(0.1) ** 2);

const E42_RT = 2 * E42_Z * Math.sqrt(0.5 / 2e-6);

const E42_R = E42_RT - GEN_R - RL4;

const E43_RT = 220 + GEN_R + RL4;

const W04 = 1 / Math.sqrt(L4 * C4);

const E43_Z = (E43_RT / 2) * Math.sqrt(C4 / L4);

const E43_MP = mpOf(E43_Z);

const E43_TP = Math.PI / (W04 * Math.sqrt(1 - E43_Z ** 2));

const E43_TS = 4 / (E43_Z * W04);

const step2 = (u, z) => {
  if (z < 1) {
    const wd = Math.sqrt(1 - z * z);
    return 1 - Math.exp(-z * u) * (Math.cos(wd * u) + (z / wd) * Math.sin(wd * u));
  }
  if (z === 1) return 1 - Math.exp(-u) * (1 + u);
  const r = Math.sqrt(z * z - 1);
  const s1 = -z + r;
  const s2 = -z - r;
  return 1 + (s2 * Math.exp(s1 * u) - s1 * Math.exp(s2 * u)) / (s1 - s2);
};

const stepPlot = plot({
  series: [0.1, 0.25, 0.707, 1.5].map((z) => ({ pts: range(240, (v) => [v * 16, step2(v * 16, z)]), label: `ζ = ${String(z).replace('.', ',')}` })),
  x0: 0,
  x1: 16,
  y0: 0,
  y1: 1.9,
  xlabel: 'ω₀·t (rad)',
  ylabel: 'y(t)  (birim adım)',
  hlines: [{ y: 1, label: 'son değer' }],
  ticksY: [0, 0.5, 1, 1.5],
});

// 23.5 örnekleri
const alias = (f, fs) => Math.abs(f - fs * Math.round(f / fs));

const E51 = [1300, 2200, 700].map((f) => alias(f, 1000));

const E52_H90 = 1 / Math.hypot(1, 90 / 10);

const E52_H10 = 1 / Math.hypot(1, 10 / 10);

const E53 = alias(40, 50);

const ALIAS_ROWS = [10, 40, 60, 90, 110, 130, 190, 240].map((f) => [`${f} Hz`, f < 50 ? 'altında' : 'üstünde', `${alias(f, 100)} Hz`, alias(f, 100) === f ? 'doğru' : 'örtüşme']);

const adcFig = sketch(
  `${ARROW_DEF}${sym.text(14, 54, 'x(t)', 'sk-t', 'start')}${sym.arrow(46, 50, 76, 50)}${sym.box(128, 50, 100, 44, 'analog AGF')}${sym.text(128, 88, 'f_c < f_s / 2', 'sk-al')}${sym.arrow(178, 50, 208, 50)}${sym.box(250, 50, 80, 44, 'ADC')}${sym.text(250, 88, 'her T_s’de örnek', 'sk-al')}${sym.arrow(290, 50, 330, 50, 'x[n]')}${sym.text(334, 54, 'kod', 'sk-t', 'start')}${sym.text(190, 120, 'AGF: alçak geçiren (örtüşme önleyici) süzgeç; örneklemeden ÖNCE', 'sk-al')}`,
  380,
  135,
);

// ------------------------------------------------------------------ derinleşme bölümleri (lisans düzeyi): sayılar koddan üretilir

// 23.1 derinleşme: kararlılık, özfonksiyon, konvolüsyon cebiri
const fact = (n) => (n <= 1 ? 1 : n * fact(n - 1));

const erlangFig = plot({
  series: [1, 2, 3, 4].map((n) => ({ pts: range(200, (v) => { const u = v * 10; return [u, (u ** (n - 1) * Math.exp(-u)) / fact(n - 1)]; }), label: `n = ${n} kat` })),
  x0: 0,
  x1: 10,
  y0: 0,
  y1: 1.05,
  xlabel: 't / τ',
  ylabel: 'τ · hₙ(t)',
});

const FIR_CODE = `// N katsayılı FIR süzgeç: y[n] = Σ h[k]·x[n − k]  (ayrık konvolüsyon)
float fir(float xn) {
  static float x[N];          // son N giriş (dairesel tampon)
  static int i = 0;
  x[i] = xn;                  // en yeni örnek
  float y = 0;
  for (int k = 0; k < N; k++)
    y += h[k] * x[(i - k + N) % N];   // h[k] · x[n − k]
  i = (i + 1) % N;
  return y;
}`;

const CC = { tau: 0.005, A: 2 };

const CC_HPK = 1 / (Math.E * CC.tau); // iki katlı dürtü cevabının tepesi (1/s)

const CC_Y2 = CC.A * (1 - 3 * Math.exp(-2)); // t = 2τ’da iki katın adım cevabı

const CC_Y1 = CC.A * (1 - Math.exp(-2)); // tek kat

const CC_NUM = (() => {
  // y(2τ) = ∫ A·h₂(t − λ) dλ: orta nokta toplamı, h₂(t) = (t/τ²)e^(−t/τ)
  const n = 20000;
  const t = 2 * CC.tau;
  const d = t / n;
  let s = 0;
  for (let k = 0; k < n; k++) {
    const u = t - (k + 0.5) * d;
    s += CC.A * (u / CC.tau ** 2) * Math.exp(-u / CC.tau) * d;
  }
  return s;
})();

const DEEP_LTI = [
  { h: 'Derinleşme: nedensellik, kararlılık ve özfonksiyonlar' },
  { p: 'DZD sistemin iki temel özelliği doğrudan dürtü cevabından okunur. Bu, h(t)’nin sistemi tümüyle belirlemesinin somut bir sonucudur.' },
  {
    steps: [
      '**Nedensellik:** çıkış gelecekteki girişe bağlı olmamalı. Konvolüsyonda λ > t için h(t − λ) sıfır olmalıdır, yani h(t) = 0 (t < 0).',
      '**BIBO kararlılığı** (sınırlı giriş → sınırlı çıkış): her an |x| ≤ M ise |y(t)| ≤ ∫|h(λ)|·|x(t − λ)| dλ ≤ M·∫|h(λ)| dλ. Yeter ve gerek koşul ∫|h(t)| dt < ∞’dur.',
      'RC için ∫(1/τ)e^(−t/τ) dt = 1: kararlı. h(t) = e^(+at) (a > 0) ise integral ıraksar: kutbu sağ yarı düzlemde olan sistem kararsızdır.',
      'Laplace karşılığı: rasyonel H(s)’nin bütün kutuplarının gerçek kısmı negatifse sistem kararlıdır. Sanal eksen üzerindeki kutup (ideal integratör 1/s, kayıpsız LC) sınırdadır: sınırlı bir giriş (kendi rezonans frekansındaki sinüs ya da sabit) bile çıkışı sınırsız büyütür.',
    ],
  },
  { formula: 'Kararlılık:  ∫ |h(t)| dt &lt; ∞        Özfonksiyon:  x = e^(st)  →  y = H(s)·e^(st),    H(s) = ∫ h(λ)·e^(−sλ) dλ', where: 'e^(st) bir DZD sistemden biçimi bozulmadan geçer; yalnız karmaşık bir sayıyla, H(s) ile çarpılır. s = jω konunca bu, sinüs kararlı hal cevabının (Bode, 23.3) temelidir.' },
  { p: 'Kanıt bir satırdır: y(t) = ∫h(λ)·e^(s(t − λ)) dλ = e^(st)·∫h(λ)·e^(−sλ) dλ. Sağdaki integral t’ye bağlı değildir; adı H(s)’dir. Sinüs, e^(jωt) ile e^(−jωt)’nin toplamı olduğundan DZD sistemin sinüse cevabı aynı frekansta bir sinüstür: genlik |H(jω)| ile çarpılır, faz ∠H(jω) kadar kayar. Doğrusal olmayan sistem ise yeni frekanslar (harmonikler) üretir; harmonik bozulma ölçümü bu yüzden doğrusallığın pratik sınamasıdır.' },
  { h: 'Derinleşme: konvolüsyonun cebiri ve ayrık zaman' },
  {
    list: [
      '**Değişme:** x ∗ h = h ∗ x. Giriş ile sistemin rolleri yer değiştirebilir.',
      '**Birleşme:** (x ∗ h₁) ∗ h₂ = x ∗ (h₁ ∗ h₂). Art arda bağlı ve birbirini yüklemeyen iki sistem, dürtü cevabı h₁ ∗ h₂ (s bölgesinde H₁·H₂) olan tek bir sisteme eşdeğerdir. Pasif devreler birbirini yüklediğinde bu geçersizdir (22.5).',
      '**Dağılma:** x ∗ (h₁ + h₂) = x ∗ h₁ + x ∗ h₂: paralel sistemlerin cevapları toplanır.',
      '**Kayma ve türev:** x(t − t₀) ∗ h = y(t − t₀); bir konvolüsyonun türevi, çarpanlardan birinin türeviyle konvolüsyonudur. Adım ve dürtü cevabı arasındaki h = ds/dt bağıntısı buradan gelir.',
    ],
  },
  { p: 'n tane özdeş, birbirinden tamponla ayrılmış RC katının dürtü cevabı, h’nin kendisiyle n − 1 kez konvolüsyonudur: hₙ(t) = tⁿ⁻¹·e^(−t/τ) / ((n − 1)!·τⁿ). Her yeni kat cevabı geciktirir ve yayar: tepe (n − 1)·τ’da, ağırlık merkezi n·τ’dadır. “Çok katlı süzgeç keskin kenarı yuvarlar” sezgisinin kesin biçimi budur; kat sayısı arttıkça eğri bir Gauss çanına benzer (merkezi limit teoremi).' },
  { fig: erlangFig, caption: 'Tamponlu n özdeş RC katının dürtü cevabı. Her konvolüsyon cevabı sağa kaydırır ve genişletir; eğrilerin altındaki alan hep 1’dir (DC kazancı 1).' },
  { p: 'Sayısal sistemde integralin yerini toplam alır: y[n] = Σₖ x[k]·h[n − k]. Mikrodenetleyicideki FIR (sonlu dürtü cevaplı) süzgeç tam olarak budur: h[k] katsayıları süzgecin dürtü cevabıdır. Örnek 1’deki sayısal denetim de integrali böyle bir toplamla yaklaştırmıştı.' },
  { code: FIR_CODE },
  {
    example: {
      title: 'Örnek 4: İki katlı sistemin dürtü ve adım cevabı',
      q: 'Zaman sabiti τ = 5 ms olan iki özdeş RC alçak geçiren kat, araya konan bir gerilim izleyiciyle (birbirini yüklemeden) art arda bağlanıyor. (a) Toplam dürtü cevabını konvolüsyonla bul. (b) Dürtü cevabının tepe anı ve değeri nedir? (c) 2 V’luk adım girişinde t = 10 ms’deki çıkış kaçtır? Tek kat olsaydı ne olurdu?',
      given: ['τ = 5 ms (her kat)', 'h₁(t) = (1/τ)e^(−t/τ)', 'adım: 2 V'],
      steps: [
        'h₂(t) = (h₁ ∗ h₁)(t) = ∫₀ᵗ (1/τ)e^(−λ/τ) · (1/τ)e^(−(t − λ)/τ) dλ = (1/τ²)·e^(−t/τ)·∫₀ᵗ dλ = (t/τ²)·e^(−t/τ).',
        `Tepe: dh₂/dt = (1/τ²)·e^(−t/τ)·(1 − t/τ) = 0 → t = τ = 5 ms; h₂(τ) = 1/(e·τ) ≈ ${fmt(CC_HPK, 1)} s⁻¹.`,
        'Adım cevabı: s₂(t) = ∫₀ᵗ h₂ dλ = 1 − e^(−t/τ)·(1 + t/τ) (kısmi integrasyon).',
        `t = 10 ms = 2τ: y = 2·(1 − 3e^(−2)) ≈ ${fmt(CC_Y2, 3)} V. Tek kat: 2·(1 − e^(−2)) ≈ ${fmt(CC_Y1, 3)} V.`,
        `Denetim: konvolüsyon integralini 20 000 şeritle sayısal toplayınca ${fmt(CC_NUM, 3)} V.`,
      ],
      result: `y(10 ms) ≈ ${fmt(CC_Y2, 2)} V (tek katta ≈ ${fmt(CC_Y1, 2)} V). İkinci kat cevabı geciktirir: s₂(0) = 0 olduğu gibi başlangıç eğimi de sıfırdır, çıkış “S” biçiminde yükselir.`,
      verify: [CC_NUM, CC_Y2, 0.001],
    },
  },
  { box: 'design', title: 'Hareketli ortalama ile şebeke paraziti bastırma', text: 'Bir sıcaklık algılayıcısının çıkışı 1 kHz’de örnekleniyor ve sinyale 50 Hz şebeke paraziti biniyor. İsterler: 50 Hz ve harmonikleri en az 40 dB bastırılsın; 0–2 Hz’lik gerçek sıcaklık değişimleri en çok %1 zayıflasın; toplam gecikme ≤ 50 ms. Kısıt: mikrodenetleyicide yalnız toplama ve kaydırma ucuz, çarpma pahalı. N örneklik hareketli ortalamayı (h[n] = 1/N, n = 0…N − 1) incele: frekans cevabının sıfırları nerededir, N = 20 neden özel bir seçimdir, gecikmesi kaç ms’dir? Şebeke frekansı %1 kayarsa bastırma ne olur? İpucu: hareketli ortalama, sürekli zamandaki dikdörtgen h(t)’nin ayrık karşılığıdır ve sıfırları f = k·f_s/N’dedir. İki hareketli ortalamayı art arda bağlamanın (h ∗ h, üçgen pencere) etkisini de tartış.' },
  { box: 'read', text: 'Oppenheim–Willsky, *Signals and Systems*: DZD sistemler, konvolüsyon toplamı ve integrali, nedensellik ve kararlılık. Lathi, *Linear Systems and Signals*: sürekli ve ayrık zamanlı sistemlerin zaman bölgesi analizi. Haykin–Van Veen, *Signals and Systems*: konvolüsyon ve DZD sistemlerin özellikleri.' },
];

// 23.2 derinleşme: karmaşık biçim, Gibbs, darbe dizisi
const GIBBS = (() => {
  let m = 0;
  for (let i = 1; i <= 4000; i++) m = Math.max(m, sq((i / 4000) * 0.01, 401));
  return m;
})();

const PW = { A: 5, D: 0.25, f0: 1000, fc: 50 };

const pwC = (n, D = PW.D, A = PW.A) => ((2 * A) / (n * Math.PI)) * Math.abs(Math.sin(n * Math.PI * D));

const PW_DC = PW.A * PW.D;

const PW_RMS = PW.A * Math.sqrt(PW.D);

const PW_AC2 = PW.A ** 2 * PW.D * (1 - PW.D);

const PW_THD = Math.sqrt(PW_AC2 - pwC(1) ** 2 / 2) / (pwC(1) / Math.SQRT2);

const PW_SUM = (() => {
  let s = 0;
  for (let n = 1; n <= 100000; n++) s += pwC(n) ** 2 / 2;
  return s;
})();

const PW_OUT1 = pwC(1) / Math.hypot(1, PW.f0 / PW.fc);

const PW_OUT2 = pwC(2) / Math.hypot(1, (2 * PW.f0) / PW.fc);

const pulseSpec = plot({
  series: [
    { pts: Array.from({ length: 16 }, (_, k) => k + 1).flatMap((n) => [[n, 0], [n, pwC(n, 0.25, 1)], [n, 0]]), label: 'cₙ / A,  D = 0,25' },
    { pts: range(300, (v) => { const x = 0.05 + v * 16; return [x, ((2 / (x * Math.PI)) * Math.abs(Math.sin(x * Math.PI * 0.25)))]; }), label: 'zarf (2/nπ)|sin(nπD)|', dash: true },
  ],
  x0: 0,
  x1: 16.5,
  y0: 0,
  y1: 0.5,
  xlabel: 'harmonik numarası n',
  ylabel: 'cₙ / A',
  ticksX: [1, 4, 8, 12, 16],
});

const DEEP_FOURIER = [
  { h: 'Derinleşme: karmaşık üstel biçim ve serinin özellikleri' },
  { p: 'Euler bağıntısıyla cos ve sin, e^(±jnω₀t) cinsinden yazılınca seri daha derli toplu bir biçim alır. Bu biçim hem Fourier dönüşümüne hem de DZD sistemlere doğrudan bağlanır: e^(jnω₀t) özfonksiyon olduğundan (23.1) süzgecin çıkışındaki katsayı yalnızca H(jnω₀)·Xₙ’dir.' },
  { formula: 'x(t) = Σ_(n = −∞…∞) Xₙ · e^(jnω₀t)        Xₙ = (1/T) ∫_T x(t) · e^(−jnω₀t) dt\nXₙ = (aₙ − j·bₙ) / 2,    X₋ₙ = Xₙ*,    cₙ = 2·|Xₙ|  (n ≥ 1)', where: 'Gerçek bir sinyalde negatif frekanslı katsayılar pozitiflerin eşleniğidir; ikisi toplanınca gerçek bir sinüs çıkar. Parseval: P = Σ |Xₙ|² = X₀² + Σ_(n ≥ 1) cₙ²/2.' },
  {
    list: [
      '**Zamanda kayma:** x(t − t₀) → Xₙ·e^(−jnω₀t₀). Genlik spektrumu değişmez, yalnız fazlar n ile orantılı döner.',
      '**Türev:** dx/dt → jnω₀·Xₙ. Sinyalin k. türevinde ilk kez bir sıçrama varsa katsayılar 1/n^(k+1) gibi azalır: kare dalga (k = 0) 1/n, üçgen (k = 1) 1/n². Sinyal ne kadar düzgünse spektrumu o kadar dardır; EMU açısından yumuşak kenarlı sinyallerin tercih edilmesinin nedeni budur.',
      '**Dirichlet koşulları:** bir periyotta mutlak integrallenebilen, sonlu sayıda süreksizliği ve uç değeri olan sinyalin serisi yakınsar; süreksizlik noktasında sıçramanın ortalamasına yakınsar.',
      `**Gibbs olayı:** kısmi toplam, süreksizliğin yanında sıçramanın ≈ %9’u kadar taşar. Terim sayısı arttıkça taşma süreksizliğe doğru daralır ama **küçülmez**: ±A kare dalgada 401. harmoniğe kadar alınan toplamın tepesi ≈ ${fmt(GIBBS, 3)}·A’dır (sınır değer (2/π)·Si(π) ≈ 1,179·A). Ortalama karesel hata ise sıfıra gider.`,
    ],
  },
  { h: 'Derinleşme: darbe dizisinin (PWM) spektrumu' },
  {
    steps: [
      'Görev oranı D, 0 ile A arasında gidip gelen darbe dizisi: bir periyotta 0 ≤ t < D·T aralığında x = A, kalanında 0.',
      'X₀ = A·D (ortalama). n ≥ 1 için Xₙ = (A/T)·∫₀^(DT) e^(−jnω₀t) dt = A·(1 − e^(−j2πnD)) / (j2πn).',
      '|1 − e^(−jθ)| = 2·|sin(θ/2)| olduğundan |Xₙ| = A·|sin(nπD)|/(nπ) → tepe genlik cₙ = (2A/(nπ))·|sin(nπD)|.',
      'n·D tam sayı olduğunda cₙ = 0: %25 görevde 4., 8., 12. harmonikler yoktur; %50’de bütün çift harmonikler. D küçüldükçe zarfın ilk sıfırı (n = 1/D) yukarı kayar: dar darbe geniş spektrum demektir (zaman–bant genişliği ikiliği).',
    ],
  },
  { formula: 'cₙ = (2A / nπ) · |sin(nπD)|        V_rms² = A²·D        V_rms,AC² = A²·D·(1 − D)\nTHD = √( V_rms,AC² − c₁²/2 ) / ( c₁ / √2 )', where: 'THD (toplam harmonik bozulma): harmoniklerin RMS toplamının temel bileşenin RMS değerine oranı. Parseval sayesinde harmonikleri tek tek toplamadan hesaplanır.' },
  { fig: pulseSpec, caption: '%25 görev oranlı darbe dizisinin çizgi spektrumu ve sinc biçimli zarfı. Zarfın sıfırları n = 4, 8, 12…’dedir; bu harmonikler spektrumda yoktur.' },
  {
    example: {
      title: 'Örnek 4: PWM sinyalinin spektrumu, THD ve süzgeç çıkışı',
      q: '0 ile 5 V arasında gidip gelen, 1 kHz’lik, %25 görev oranlı bir PWM sinyali, kesim frekansı 50 Hz olan birinci derece bir RC alçak geçirene giriyor. (a) DC bileşen ve ilk dört harmoniğin tepe genliği nedir? (b) Toplam RMS, AC RMS ve THD kaçtır? (c) Süzgeç çıkışında temel ve 2. harmoniğin tepe genliği kaç mV kalır?',
      given: ['A = 5 V', 'D = 0,25', 'f₀ = 1 kHz', 'f_c = 50 Hz'],
      steps: [
        `DC: A·D = ${fmt(PW_DC, 2)} V.`,
        `cₙ = (10/(nπ))·|sin(nπ/4)|: c₁ ≈ ${fmt(pwC(1), 3)} V, c₂ ≈ ${fmt(pwC(2), 3)} V, c₃ ≈ ${fmt(pwC(3), 3)} V, c₄ = 0 (n·D = 1 tam sayı).`,
        `V_rms = 5·√0,25 = ${fmt(PW_RMS, 2)} V; V_rms,AC = 5·√(0,25·0,75) ≈ ${fmt(Math.sqrt(PW_AC2), 3)} V.`,
        `THD = √(${fmt(PW_AC2, 4)} − ${fmt(pwC(1), 3)}²/2) / (${fmt(pwC(1), 3)}/√2) ≈ ${fmt(PW_THD, 3)} → %${fmt(100 * PW_THD, 0)}.`,
        `Denetim: Σ cₙ²/2 (n ≤ 100 000) = ${fmt(PW_SUM, 4)} V², Parseval’den beklenen ${fmt(PW_AC2, 4)} V².`,
        `Süzgeç: |H(1 kHz)| = 1/√(1 + 20²) → temel ≈ ${fmt(PW_OUT1 * 1000, 0)} mV; |H(2 kHz)| = 1/√(1 + 40²) → 2. harmonik ≈ ${fmt(PW_OUT2 * 1000, 1)} mV.`,
      ],
      result: `DC ${fmt(PW_DC, 2)} V, THD ≈ %${fmt(100 * PW_THD, 0)}. RC çıkışında 1,25 V DC’nin üstünde ≈ ${fmt(PW_OUT1 * 1000, 0)} mV tepe genlikli 1 kHz dalgalanma kalır; yüksek harmonikler hem daha küçük başlar hem daha çok zayıflar.`,
      verify: [PW_SUM, PW_AC2, 1e-4],
    },
  },
  { box: 'design', title: 'PWM’den DC kontrol gerilimi', text: 'Arduino’nun 490 Hz’lik PWM çıkışından (0–5 V, görev %0–100) bir RC süzgeçle DC kontrol gerilimi üretilecek. İsterler: her görev oranında çıkıştaki dalgalanma ≤ 10 mV tepeden tepeye; görev oranı değiştirilince çıkış 50 ms içinde son değerinin %2’sine otursun. Önce en kötü görev oranını bul: temel harmoniğin genliği (2A/π)·|sin(πD)| nerede en büyüktür? Tek kutuplu RC iki isteri aynı anda sağlayabilir mi? Sağlayamıyorsa ikinci derece süzgeci (iki RC katı ya da LC) ve PWM frekansını yükseltmeyi karşılaştır. İpucu: 50 ms’de %2’ye oturmak τ ≤ 50 ms/ln 50 ≈ 12,8 ms ister; bu τ ile 490 Hz’de ne kadar zayıflatma elde edildiğini hesapla.' },
  { box: 'read', text: 'Oppenheim–Willsky, *Signals and Systems*: periyodik sinyallerin Fourier serisi gösterimi, özellikleri ve DZD sistemlerin Fourier serisi girişine cevabı. Lathi, *Linear Systems and Signals*: Fourier serisi, Parseval ve Gibbs olayı. Mohan–Undeland–Robbins, *Power Electronics*: PWM dalga biçimlerinin harmonik analizi.' },
];

// 23.3 derinleşme: genel Bode kuralları, kararlılık payları
const LG = { K: 500, w: [10, 1000, 10000] };

const lgMag = (w, K = LG.K) => K / LG.w.reduce((p, wi) => p * Math.hypot(1, w / wi), 1);

const lgPh = (w) => -LG.w.reduce((p, wi) => p + Math.atan(w / wi), 0) * DEG;

/** log ölçekte ikiye bölme: f(w) işaret değiştirene dek */
const bisectLog = (f, lo, hi) => {
  for (let k = 0; k < 80; k++) {
    const m = Math.sqrt(lo * hi);
    if (f(m) > 0) lo = m;
    else hi = m;
  }
  return Math.sqrt(lo * hi);
};

const LG_WCA = Math.sqrt(LG.K * LG.w[0] * LG.w[1]);

const LG_WC = bisectLog((w) => lgMag(w) - 1, 10, 1e5);

const LG_PHC = lgPh(LG_WC);

const LG_PM = 180 + LG_PHC;

const LG_W180 = bisectLog((w) => lgPh(w) + 180, 10, 1e6);

const LG_M180 = lgMag(LG_W180);

const LG_GM = -dB(LG_M180);

const LG_WC2 = bisectLog((w) => lgMag(w, 100) - 1, 10, 1e5);

const LG_PM2 = 180 + lgPh(LG_WC2);

const LG_PMC = (() => {
  // aynı faz payı, karmaşık çarpımla: L(jω) = K / Π(1 + jω/ωᵢ)
  let re = LG.K;
  let im = 0;
  for (const wi of LG.w) {
    const a = 1;
    const b = LG_WC / wi;
    const d = a * a + b * b;
    [re, im] = [(re * a + im * b) / d, (im * a - re * b) / d];
  }
  return 180 + Math.atan2(im, re) * DEG;
})();

const loopFig = plot({
  series: [
    { pts: range(200, (v) => { const lw = v * 5; return [lw, dB(lgMag(10 ** lw))]; }), label: '|L(jω)| (dB)' },
    { pts: range(200, (v) => { const lw = v * 5; return [lw, (lgPh(10 ** lw) + 180) / 3]; }), label: '(∠L + 180°) / 3', dash: true },
  ],
  x0: 0,
  x1: 5,
  y0: -60,
  y1: 60,
  xlabel: 'log₁₀ ω (rad/s)',
  ylabel: 'dB  |  derece/3',
  hlines: [{ y: 0, label: '0 dB  |  −180°' }],
  vlines: [{ x: Math.log10(LG_WC), label: 'ω_c' }, { x: Math.log10(LG_W180), label: 'ω₁₈₀' }],
  ticksY: [-60, -40, -20, 0, 20, 40, 60],
});

const DEEP_BODE = [
  { h: 'Derinleşme: genel Bode kuralları' },
  { p: 'Her rasyonel H(s), bir sabitin, orijindeki kutup ve sıfırların, gerçek kutup ve sıfırların ve karmaşık eşlenik çiftlerin çarpımı olarak yazılabilir. Logaritmik eksende çarpım toplamaya döndüğünden toplam Bode eğrisi aşağıdaki katkıların toplamıdır:' },
  { table: { head: ['Terim', 'Genlik', 'Faz', 'Not'], rows: [['K (sabit)', '20·log₁₀|K| dB, düz', '0° (K < 0 ise ±180°)', 'Eğriyi yukarı ya da aşağı kaydırır'], ['sⁿ (orijinde n sıfır)', '+20n dB/dekad; ω = 1’de 0 dB', '+90n°', 'Türev alıcı'], ['1/sⁿ (orijinde n kutup)', '−20n dB/dekad', '−90n°', 'İntegratör; DC kazancı sonsuz'], ['1/(1 + s/ω_p)ⁿ', 'köşeden sonra −20n dB/dekad', '0° → −90n°', 'Köşede −3n dB'], ['ω₀² / (s² + 2ζω₀s + ω₀²)', 'ω₀’dan sonra −40 dB/dekad', '0° → −180°', 'ζ küçükse köşede tepe (23.4)'], ['1 − s/ω_z (sağ yarı düzlem sıfırı)', '+20 dB/dekad, sol yarı düzlemdekiyle aynı', '0° → −90°', 'Minimum fazlı değildir: faz geriletir'], ['e^(−sT) (saf gecikme)', '0 dB, her frekansta', '−ω·T radyan, sınırsız', 'Örnekleme, iletim gecikmesi']] } },
  { p: 'Bütün kutup ve sıfırları sol yarı düzlemde olan sistemlere **minimum fazlı** denir. Aynı genlik eğrisini veren sistemler arasında en az faz gecikmesi onlardadır ve Bode’un kazanç–faz bağıntısı gereği fazları genlik eğiminden kestirilebilir: geniş bir aralıkta −20n dB/dekad eğim yaklaşık −90n° faz demektir. Sağ yarı düzlem sıfırı ya da saf gecikme genliği değiştirmeden fazı geriletir; bu sistemlerde genlik eğrisine bakıp fazı tahmin etmek yanıltır.' },
  {
    list: [
      'Tek kutupta asimptotun en büyük hatası köşededir: 3,01 dB. Bir oktav uzakta (2ω_p ya da ω_p/2) hata ≈ 0,97 dB, bir dekad uzakta ≈ 0,04 dB’dir.',
      'Faz asimptotu (köşenin bir dekad altında 0°, bir dekad üstünde −90°, arada dekad başına −45°’lik doğru) en çok ≈ 5,7° şaşar.',
      '**Grup gecikmesi** τ_g = −dφ/dω. Tek kutupta τ_g = (1/ω_p)/(1 + (ω/ω_p)²): geçirme bandında sabit 1/ω_p’dir; bu banttaki sinyaller biçimleri bozulmadan bu kadar gecikir.',
    ],
  },
  { h: 'Derinleşme: geri besleme döngüsünde kararlılık payları' },
  { p: 'Bode çiziminin asıl kullanım yeri geri beslemeli sistemlerdir. Döngü kazancı L(s) olan negatif geri beslemeli bir sistemin kapalı döngü transfer fonksiyonu T = L/(1 + L)’dir. 1 + L(jω) = 0, yani |L| = 1 ve ∠L = −180° aynı frekansta sağlanırsa sistem salınım sınırındadır. Bu sınıra uzaklık iki payla ölçülür:' },
  { formula: 'Kesim frekansı ω_c:   |L(jω_c)| = 1    →    PM = 180° + ∠L(jω_c)\nFaz kesim frekansı ω₁₈₀:   ∠L(jω₁₈₀) = −180°    →    GM = −20·log₁₀ |L(jω₁₈₀)|  dB', where: 'Faz payı (PM) ve kazanç payı (GM). Açık döngüsü kararlı, minimum fazlı bir sistemde ikisi de pozitifse kapalı döngü kararlıdır. Tasarım hedefi çoğunlukla PM ≈ 45–60°, GM ≥ 6–10 dB’dir. PM küçüldükçe kapalı döngünün adım cevabı daha çok aşar; ikinci derece yaklaşımında PM ≈ 100·ζ derecedir (ζ ≲ 0,6 için).' },
  { fig: loopFig, caption: 'Örnek 4’teki döngü kazancı: genlik (dB) ve 3’e bölünmüş faz (∠L + 180°). Kesikli eğrinin ω_c’deki değeri × 3 faz payını, ω₁₈₀’de sıfırdan geçişi faz kesimini verir.' },
  {
    example: {
      title: 'Örnek 4: Döngü kazancından faz ve kazanç payı',
      q: 'Bir sıcaklık denetim döngüsünün açık döngü kazancı L(s) = 500 / [(1 + s/10)(1 + s/1000)(1 + s/10 000)] (ω rad/s). (a) Asimptotlarla kesim frekansını kestir. (b) Kesim frekansını tam olarak bul ve faz payını hesapla. (c) Faz kesim frekansını ve kazanç payını bul. (d) Kazanç 100’e düşürülürse kesim frekansı ve faz payı ne olur?',
      given: ['K = 500', 'kutuplar: 10, 1000, 10 000 rad/s'],
      steps: [
        `Asimptot: 10–1000 rad/s arası −20, 1000–10 000 arası −40 dB/dekad. İkinci aralıkta |L| ≈ 500·10·1000/ω² = 1 → ω_c ≈ √(5·10⁶) ≈ ${fmt(LG_WCA, 0)} rad/s.`,
        `Tam: |L(jω)| = 1 sayısal olarak (ikiye bölmeyle) çözülünce ω_c ≈ ${fmt(LG_WC, 0)} rad/s. ∠L = −[arctan(ω_c/10) + arctan(ω_c/1000) + arctan(ω_c/10⁴)] ≈ ${sf(LG_PHC, 1)}° → PM ≈ ${fmt(LG_PM, 1)}°.`,
        `∠L = −180°: ω₁₈₀ ≈ ${fmt(LG_W180, 0)} rad/s; |L(jω₁₈₀)| ≈ ${fmt(LG_M180, 3)} → GM ≈ ${fmt(LG_GM, 1)} dB.`,
        `K = 100: asimptotla ω_c birinci aralığa iner (100·10/ω = 1 → ≈ 1000 rad/s); tam çözüm ω_c ≈ ${fmt(LG_WC2, 0)} rad/s, PM ≈ ${fmt(LG_PM2, 1)}°.`,
      ],
      result: `PM ≈ ${fmt(LG_PM, 0)}°, GM ≈ ${fmt(LG_GM, 1)} dB: döngü kararlı ama çok az sönümlü; adım cevabı büyük aşım ve uzun çınlama gösterir. K’yı 5 kat azaltmak PM’yi ≈ ${fmt(LG_PM2, 0)}°’ye çıkarır, ama düşük frekans kazancı ve dolayısıyla kalıcı hal doğruluğu düşer; ikisini birlikte istemek bir kompanzatör (bu dersteki gecikme ağı gibi) gerektirir.`,
      verify: [LG_PMC, LG_PM, 1e-6],
    },
  },
  { box: 'design', title: 'Gecikme ağıyla motor hız döngüsü', text: 'Bir motor hız döngüsünde tesis G(s) = 1/[(1 + s/2)(1 + s/50)] (ω rad/s), denetleyici şimdilik saf bir kazanç K. İsterler: birim basamak referansta kalıcı hal hatası 1/(1 + K) ≤ %2; faz payı ≥ 45°. Önce yalnız K ile iki isterin birlikte sağlanıp sağlanmadığını Bode üzerinde sına. Sağlanmıyorsa bu dersteki gecikme (lag) ağını ekle: düşük frekansta kazancı yüksek tutup kesim frekansı çevresinde kazancı α = R2/(R1 + R2) kadar düşüren ağın köşelerini (ω_p, ω_z) nereye koyarsın? İpucu: sıfırı yeni kesim frekansının yaklaşık bir dekad altına koy ki ağın faz gecikmesi ω_c’de birkaç dereceyi geçmesin; ağın getirdiği yavaş kutbun adım cevabında uzun bir “kuyruk” bıraktığını da not et.' },
  { box: 'read', text: 'Nise, *Control Systems Engineering*: frekans cevabı teknikleri, asimptotik Bode çizimi, kazanç ve faz payı, gecikme kompanzasyonu. Ogata, *Modern Control Engineering*: frekans cevabı analizi ve minimum fazlı sistemler. Alexander–Sadiku, *Fundamentals of Electric Circuits*: frekans cevabı ve Bode çizimleri.' },
];

// 23.4 derinleşme: adım cevabının türetilmesi, logaritmik azalma, bant genişliği
const bw2 = (z) => Math.sqrt(1 - 2 * z * z + Math.sqrt(4 * z ** 4 - 4 * z * z + 2));

const riseTime = (z) => {
  // %10–90 yükselme süresi (ω₀·t cinsinden), adım cevabını tarayarak
  let t10 = null;
  for (let u = 0; u < 40; u += 0.0005) {
    const y = step2(u, z);
    if (t10 === null && y >= 0.1) t10 = u;
    if (y >= 0.9) return u - t10;
  }
  return NaN;
};

/** Birim geri beslemeli L = ω₀²/[s(s + 2ζω₀)] döngüsünün faz payı (kapalı döngüsü standart ikinci derece) */
const pm2 = (z) => Math.atan((2 * z) / Math.sqrt(Math.sqrt(1 + 4 * z ** 4) - 2 * z * z)) * DEG;

/** %2 oturma süresi (ω₀·t), adım cevabını sondan tarayarak */
const settle = (z) => {
  for (let u = 60; u > 0; u -= 0.001) if (Math.abs(step2(u, z) - 1) > 0.02) return u;
  return 0;
};

const Z2ROWS = [0.2, 0.3, 0.4, 0.5, 0.6, 0.707, 0.8, 1].map((z) => [fmt(z, z === 0.707 ? 3 : 1), `%${fmt(z < 1 ? 100 * mpOf(z) : 0, 1)}`, fmt(bw2(z), 2), fmt(riseTime(z), 2), `${fmt(settle(z), 1)} (4/ζ = ${fmt(4 / z, 1)})`, `${fmt(pm2(z), 1)}°`]);

const mpPlot = plot({
  series: [
    { pts: range(200, (v) => { const z = 0.02 + v * 0.97; return [z, 100 * mpOf(z)]; }), label: 'aşım M_p (%)' },
    { pts: range(200, (v) => { const z = 0.02 + v * 0.97; return [z, 50 * bw2(z)]; }), label: '50 · ω_BW / ω₀', dash: true },
  ],
  x0: 0,
  x1: 1,
  y0: 0,
  y1: 100,
  xlabel: 'sönüm oranı ζ',
  ylabel: '%',
  marks: [{ x: 0.5, y: 100 * mpOf(0.5), label: '%16' }, { x: 0.707, y: 100 * mpOf(0.707), label: '%4' }],
});

const LD = { z: 0.15, fin: 2, Td: 2e-3, L: 10e-3 };

const LD_MP = mpOf(LD.z);

const LD_P1 = Number((LD.fin * (1 + LD_MP)).toFixed(3)); // ölçülen (3 haneye yuvarlanmış) ilk tepe

const LD_P2 = Number((LD.fin * (1 + LD_MP ** 3)).toFixed(3)); // aynı yöndeki ikinci tepe

const LD_X1 = LD_P1 - LD.fin;

const LD_X2 = LD_P2 - LD.fin;

const LD_DEL = Math.log(LD_X1 / LD_X2);

const LD_ZE = LD_DEL / Math.sqrt(4 * Math.PI ** 2 + LD_DEL ** 2);

const LD_WD = (2 * Math.PI) / LD.Td;

const LD_W0 = LD_WD / Math.sqrt(1 - LD_ZE ** 2);

const LD_C = 1 / (LD_W0 ** 2 * LD.L);

const LD_R = 2 * LD_ZE * Math.sqrt(LD.L / LD_C);

const LD_MPE = mpOf(LD_ZE);

const DEEP_IKINCI = [
  { h: 'Derinleşme: adım cevabının türetilmesi' },
  {
    steps: [
      'Birim adım için Y(s) = ω₀² / [s·(s² + 2ζω₀s + ω₀²)]. Kısmi kesirler: Y(s) = 1/s − (s + 2ζω₀) / [(s + ζω₀)² + ω_d²], ω_d = ω₀·√(1 − ζ²).',
      'Payı (s + ζω₀) + ζω₀ diye ayır; dönüşüm tablosundan e^(−ζω₀t)·cos ω_d t ve e^(−ζω₀t)·sin ω_d t terimleri gelir: y(t) = 1 − e^(−ζω₀t)·[cos ω_d t + (ζ/√(1 − ζ²))·sin ω_d t].',
      'Tepe anları: dy/dt (yani dürtü cevabı) = (ω₀/√(1 − ζ²))·e^(−ζω₀t)·sin ω_d t = 0 → ω_d·t = kπ. İlk tepe t_p = π/ω_d.',
      't_p yerine konunca cos π = −1, sin π = 0: y(t_p) = 1 + e^(−ζω₀π/ω_d) = 1 + e^(−πζ/√(1 − ζ²)). Aşım formülü buradan gelir.',
    ],
  },
  { p: 'Aynı yöndeki ardışık iki tepe arasında T_d = 2π/ω_d geçer ve zarf bu sürede e^(−ζω₀T_d) kadar küçülür. Bu oranın doğal logaritmasına **logaritmik azalma** (logarithmic decrement) δ denir. Osiloskopta görülen bir çınlamadan ζ’yı ölçmenin güvenilir yoludur: yalnızca tepelerin son değere göre yüksekliklerinin **oranı** gerekir, dikey ölçeğin kalibrasyonu sadeleşir. Birkaç periyot arayla ölçülürse (δ = (1/m)·ln(xₖ/xₖ₊ₘ)) okuma hatası da küçülür.' },
  { formula: 'δ = ln( xₖ / xₖ₊₁ ) = 2πζ / √(1 − ζ²)    →    ζ = δ / √(4π² + δ²)\nω_BW = ω₀ · √( 1 − 2ζ² + √(4ζ⁴ − 4ζ² + 2) )        Q = 2π · (depolanan enerji) / (bir periyotta harcanan enerji)', where: 'xₖ: k. tepenin son değere göre aşımı. ω_BW: kazancın DC değerinin −3 dB altına indiği frekans. Q’nun enerji tanımı az sönümde 1/(2ζ)’ya eşittir ve devre olmayan sistemlere (mekanik rezonatör, kuvars kristal) de uygulanır.' },
  { table: { head: ['ζ', 'Aşım M_p', 'ω_BW / ω₀', 'ω₀·t_r (%10–90)', 'ω₀·t_s (%2)', 'Faz payı (birim geri besleme)'], rows: Z2ROWS } },
  { p: 'Tablodaki yükselme ve oturma süreleri adım cevabı sayısal taranarak bulundu. 4/(ζω₀) kestirimi yalnızca üstel zarfı izler: aşımın %2 sınırına yakın olduğu ζ ≈ 0,7–0,8 bölgesinde sıçramalı biçimde şaşar ve ζ ≥ 1’de geçersizdir. Son sütun, kapalı döngüsü bu standart biçimde olan birim geri beslemeli döngünün (L = ω₀²/[s(s + 2ζω₀)]) tam faz payıdır; ζ ≲ 0,6’da “PM ≈ 100·ζ” kuralına uyar.' },
  { fig: mpPlot, caption: 'Aşım ve bant genişliğinin ζ’ya bağlılığı. ζ arttıkça aşım hızla düşer ama bant genişliği de daralır: hızlı ve az aşımlı cevap arasında bir uzlaşma vardır; çoğu tasarım ζ ≈ 0,5–0,7 seçer.' },
  { h: 'Derinleşme: modelin sınırları' },
  {
    list: [
      '**Baskın kutuplar:** gerçek sistemlerin çoğu ikiden fazla kutup taşır. Öteki kutuplar baskın çiftten 5–10 kat daha soldaysa (daha hızlı sönüyorsa) cevap yaklaşık ikinci derecedir; değilse aşım ve oturma süresi formüllerden sapar.',
      '**Ek sıfır:** paya bir (1 + s/ω_z) çarpanı eklenirse adım cevabına kendi türevi de katılır: y = y₂ + (1/ω_z)·dy₂/dt. ω_z baskın kutuplara yakınsa aşım formülün verdiğinden belirgin biçimde büyür.',
      '**Bobin kayıpları:** sargı direnci seri dirence eklenir; yüksek frekansta deri etkisi ve çekirdek kayıpları bu direnci frekansla artırır, Q’yu düşürür. Simülatörde yalnızca sabit sargı direnci **modellenir**.',
    ],
  },
  {
    example: {
      title: 'Örnek 4: Çınlamadan ζ, ω₀ ve devre değerleri',
      q: `Çıkışı kondansatörden alınan seri bir RLC devresinin (L = 10 mH) adım cevabı osiloskopta izleniyor. Son değer 2,000 V; ilk tepe ${fmt(LD_P1, 3)} V, aynı yöndeki ikinci tepe ${fmt(LD_P2, 3)} V; iki tepe arası 2,00 ms. (a) Logaritmik azalmadan ζ’yı bul. (b) ω₀’ı, C’yi ve devredeki toplam seri direnci hesapla. (c) Bulduğun ζ ile ilk tepeyi formülden yeniden hesaplayarak ölçümü denetle.`,
      given: ['L = 10 mH', 'son değer 2,000 V', `tepeler ${fmt(LD_P1, 3)} V ve ${fmt(LD_P2, 3)} V`, 'T_d = 2,00 ms'],
      steps: [
        `Aşımlar: x₁ = ${fmt(LD_X1, 3)} V, x₂ = ${fmt(LD_X2, 3)} V → δ = ln(x₁/x₂) = ln ${fmt(LD_X1 / LD_X2, 3)} ≈ ${fmt(LD_DEL, 4)}.`,
        `ζ = δ/√(4π² + δ²) ≈ ${fmt(LD_DEL, 4)}/${fmt(Math.sqrt(4 * Math.PI ** 2 + LD_DEL ** 2), 3)} ≈ ${fmt(LD_ZE, 4)}.`,
        `ω_d = 2π/T_d ≈ ${fmt(LD_WD, 0)} rad/s; ω₀ = ω_d/√(1 − ζ²) ≈ ${fmt(LD_W0, 0)} rad/s (f₀ ≈ ${fmt(LD_W0 / (2 * Math.PI), 0)} Hz).`,
        `C = 1/(ω₀²·L) ≈ ${fmt(LD_C * 1e6, 2)} µF; R_top = 2ζ·√(L/C) ≈ ${fmt(LD_R, 2)} Ω.`,
        `Denetim: M_p = e^(−πζ/√(1 − ζ²)) ≈ ${fmt(LD_MPE, 4)} → ilk tepe 2·(1 + M_p) ≈ ${fmt(2 * (1 + LD_MPE), 3)} V; ölçülenle uyumlu.`,
      ],
      result: `ζ ≈ ${fmt(LD_ZE, 3)} (Q ≈ ${fmt(1 / (2 * LD_ZE), 1)}), f₀ ≈ ${fmt(LD_W0 / (2 * Math.PI), 0)} Hz, C ≈ ${fmt(LD_C * 1e6, 1)} µF, R_top ≈ ${fmt(LD_R, 1)} Ω. R_top, kaynak direnci ve bobinin sargı direnci dahil toplam seri dirençtir; parçalarına ayırmak için ek ölçüm gerekir.`,
      verify: [LD_ZE, LD.z, 0.01],
    },
  },
  { box: 'design', title: 'Düşürücü dönüştürücünün çıkış süzgeci', text: 'Bir düşürücü (buck) dönüştürücünün çıkış süzgeci L = 22 µH ve C = 100 µF’tan oluşuyor; yük direnci R, kondansatöre paralel ve 1 Ω ile 10 Ω arasında değişiyor. İster: girişteki ani bir değişime çıkışın adım cevabında aşım her yükte ≤ %20. Önce süzgecin transfer fonksiyonunu kur ve ζ’nın yüke bağlılığını göster (ipucu: H = 1/(LCs² + (L/R)s + 1) → ζ = (1/2R)·√(L/C); yük hafifledikçe ζ küçülür). İsteri sağlamak için C’ye paralel, seri R_d–C_d’den oluşan bir sönüm kolu tasarla: R_d’yi √(L/C) civarında, C_d’yi C’nin birkaç katı seçmenin gerekçesini tartış ve kayıp güç ile boyut açısından bedelini yaz. (Gerçek dönüştürücüde denetim döngüsü de bu cevabı değiştirir; burada açık döngülü süzgeci düşün.)' },
  { box: 'read', text: 'Nise, *Control Systems Engineering*: ikinci derece sistemlerin zaman cevabı, aşım ve oturma süresi, baskın kutup yaklaşımı, ek kutup ve sıfırların etkisi. Ogata, *Modern Control Engineering*: geçici rejim cevabı ve ikinci derece sistemlerin frekans cevabı. Hayt–Kemmerly–Durbin, *Engineering Circuit Analysis*: RLC devrelerinin doğal ve adım cevabı, Q ve bant genişliği.' },
];

// 23.5 derinleşme: örneklenmiş spektrum, ZOH, kuantalama, örtüşme önleyici süzgeç derecesi
const triX = (f) => Math.max(0, 1 - Math.abs(f));

const sampled = (f, fs) => { let s = 0; for (let k = -4; k <= 4; k++) s += triX(f - k * fs); return s; };

const replicaFig = plot({
  series: [
    { pts: range(500, (v) => [v * 5, sampled(v * 5, 2.5)]), label: 'f_s = 2,5·B (kopyalar ayrık)' },
    { pts: range(500, (v) => [v * 5, sampled(v * 5, 1.6)]), label: 'f_s = 1,6·B (örtüşme)', dash: true },
  ],
  x0: 0,
  x1: 5,
  y0: 0,
  y1: 1.6,
  xlabel: 'f / B',
  ylabel: 'T_s · |X_s(f)|',
  vlines: [{ x: 1.25, label: 'f_s/2' }, { x: 0.8, label: '' }],
});

const QROWS = [8, 10, 12, 16, 24].map((n) => [`${n}`, `${2 ** n}`, n >= 16 ? `${fmt((5 / 2 ** n) * 1e6, 2)} µV` : `${fmt((5 / 2 ** n) * 1e3, 2)} mV`, `${fmt(6.02 * n + 1.76, 1)} dB`]);

const AAF = { fmax: 1000, fs: 10000, fc: 2000, bits: 10, fs2: 50000 };

const AAF_A = 20 * Math.log10(2 ** (AAF.bits + 1));

const aafN = (fs) => Math.log10(10 ** (AAF_A / 10) - 1) / (2 * Math.log10((fs - AAF.fmax) / AAF.fc));

const AAF_NR = aafN(AAF.fs);

const AAF_N = Math.ceil(AAF_NR);

const AAF_NR2 = aafN(AAF.fs2);

const AAF_N2 = Math.ceil(AAF_NR2);

const AAF_PB = 10 * Math.log10(1 + (AAF.fmax / AAF.fc) ** (2 * AAF_N));

const DEEP_ORNEKLEME = [
  { h: 'Derinleşme: örneklenmiş sinyalin spektrumu' },
  {
    steps: [
      'İdeal örnekleme, x(t)’yi T_s aralıklı bir dürtü dizisiyle çarpmaktır: x_s(t) = x(t)·Σₙ δ(t − nT_s).',
      'Dürtü dizisi periyodiktir ve Fourier serisinin bütün katsayıları eşittir: Σₙ δ(t − nT_s) = (1/T_s)·Σₖ e^(jk·2πf_s·t).',
      'e^(jk2πf_s t) ile çarpmak spektrumu k·f_s kadar kaydırır (frekansta kayma özelliği). Sonuç: X_s(f) = (1/T_s)·Σₖ X(f − k·f_s).',
      'Spektrum f_s aralıklarla kopyalanır. Kopyalar üst üste binmiyorsa (f_s > 2B) ideal bir alçak geçiren temel kopyayı ayırıp sinyali eksiksiz geri kurar; biniyorsa binen kısımlar artık ayrılamaz. Örtüşmenin frekans bölgesindeki resmi budur.',
    ],
  },
  { formula: 'X_s(f) = (1/T_s) · Σ_(k = −∞…∞) X(f − k·f_s)        x(t) = Σₙ x[n] · sinc( (t − nT_s) / T_s )', where: 'İkinci ifade ideal geri kurmadır (Whittaker–Shannon interpolasyonu): her örneğin yerine bir sinc darbesi konup toplanır. sinc(u) = sin(πu)/(πu), kesimi f_s/2 olan ideal alçak geçirenin dürtü cevabıdır.' },
  { fig: replicaFig, caption: 'Bant genişliği B olan bir spektrumun örneklendikten sonraki kopyaları. f_s = 2,5·B’de kopyalar arasında boşluk kalır; f_s = 1,6·B’de kopyalar 0,6·B ile B arasında üst üste biner ve toplamları ayrılamaz.' },
  { h: 'Derinleşme: gerçek DAC ve ADC’nin sınırları' },
  { p: 'Gerçek DAC sinc darbeleri üretemez; her örneği bir sonrakine kadar tutar (**sıfırıncı derece tutucu**, ZOH). ZOH’un dürtü cevabı T_s genişlikli bir dikdörtgendir; frekans cevabı |H(f)| = |sin(πf/f_s)/(πf/f_s)| olur ve T_s/2 kadar gecikme ekler. Bant kenarında (f_s/2) zayıflatma 2/π, yani ≈ −3,92 dB’dir. Yüksek kaliteli ses DAC’larında bu “sinc düşüşü” sayısal bir ön düzeltme süzgeciyle telafi edilir; k·f_s ± f’deki görüntüleri bastırmak için de DAC’tan sonra bir **yeniden kurma süzgeci** konur.' },
  { p: 'ADC ise genliği de ayrıklaştırır. N bitlik, V_FS aralıklı bir ADC’nin adımı Δ = V_FS/2ᴺ’dir. Sinyal birçok adımı tarıyorsa kuantalama hatası −Δ/2…+Δ/2 arasında düzgün dağılmış kabul edilir ve RMS değeri Δ/√12 olur. Tam ölçekli sinüsün RMS’i V_FS/(2√2) olduğundan:' },
  { formula: 'SNR_q = 20·log₁₀[ (V_FS / 2√2) / (Δ / √12) ] = 20·log₁₀( 2ᴺ · √1,5 ) ≈ 6,02·N + 1,76 dB', where: 'İdeal N bitlik ADC’nin tam ölçekli sinüs için sinyal/kuantalama gürültüsü oranı. Gerçek ADC’de ısıl gürültü ve doğrusalsızlık eklenir; ölçülen SNR’den geri hesaplanan bit sayısına ENOB (etkin bit sayısı) denir.' },
  { table: { head: ['Bit sayısı N', 'Seviye sayısı', 'Δ (V_FS = 5 V)', 'İdeal SNR_q'], rows: QROWS } },
  { p: 'Kuantalama gürültüsü 0…f_s/2 bandına düzgün yayılır. f_s ilgilenilen bandın çok üstüne çıkarılıp (aşırı örnekleme) bandın dışı sayısal bir süzgeçle atılırsa bant içindeki gürültü gücü azalır: f_s’in her dört katına çıkışı ≈ 6 dB, yani yaklaşık bir bit kazandırır. Aşırı örneklemenin ikinci faydası örtüşme önleyici analog süzgecin işini kolaylaştırmasıdır (Örnek 4). Bu dersin uygulaması yalnız örnekleme zamanlamasını inceler; ADC’nin kuantalama gürültüsü ve analog süzgeç bu deneyin konusu değildir.' },
  {
    example: {
      title: 'Örnek 4: Örtüşme önleyici süzgecin derecesi',
      q: 'Bir algılayıcı sinyali 0–1 kHz bandında; 10 bitlik bir ADC ile f_s = 10 kHz’de örneklenecek. Bant içine katlanan her bileşenin tam ölçeğin ½ LSB’sinin altında kalması isteniyor. Örtüşme önleyici süzgeç, kesim frekansı 2 kHz olan bir Butterworth alçak geçiren: |H|² = 1/(1 + (f/f_c)²ⁿ). (a) Gereken zayıflatma ve en düşük derece n nedir? (b) Bu süzgeç 1 kHz’deki sinyali ne kadar zayıflatır? (c) f_s = 50 kHz’e çıkarılırsa (aşırı örnekleme) derece kaça iner?',
      given: ['bant 0–1 kHz', 'N = 10 bit', 'f_s = 10 kHz', 'Butterworth, f_c = 2 kHz'],
      steps: [
        'Bant içine katlanabilen en düşük frekans f_s − f_max = 9 kHz’dir (|9 − 10| = 1 kHz). Bunun üstündeki her bileşen de en az bu kadar zayıflatılmalıdır.',
        `½ LSB, tam ölçeğin 1/2¹¹’idir → gereken zayıflatma A = 20·log₁₀(2048) ≈ ${fmt(AAF_A, 1)} dB.`,
        `10·log₁₀(1 + (9/2)²ⁿ) ≥ ${fmt(AAF_A, 1)} → n ≥ log₁₀(10^(A/10) − 1)/(2·log₁₀ 4,5) ≈ ${fmt(AAF_NR, 2)} → n = ${AAF_N}.`,
        `n = ${AAF_N} iken 1 kHz’de: 10·log₁₀(1 + 0,5^${2 * AAF_N}) ≈ ${fmt(AAF_PB, 4)} dB; bant içi kayıp ihmal edilir.`,
        `f_s = 50 kHz: katlanma sınırı 49 kHz, oran 49/2 = 24,5 → n ≥ ${fmt(AAF_NR2, 2)} → n = ${AAF_N2}.`,
      ],
      result: `Doğrudan örneklemede ${AAF_N}. derece bir süzgeç (örneğin üç ikinci derece Sallen–Key katı) gerekir; 5 kat aşırı örneklemeyle ${AAF_N2}. derece yeter, kalan işi sayısal süzgeç ve seyreltme (decimation) yapar. Bedeli daha hızlı bir ADC ve daha çok işlemdir.`,
      verify: [AAF_N, 6, 0],
    },
  },
  { box: 'design', title: 'Konuşma kayıt zinciri', text: 'Bir el telsizi için konuşma kayıt zinciri tasarla: ses bandı 300 Hz–3,4 kHz; 12 bitlik ADC; işlemci en çok 64 kS/s örnekleyebiliyor; kayıt 8 kS/s’de saklanacak. İsterler: bant içi dalgalanma ≤ 0,5 dB; bant içine katlanan her bileşen ≥ 70 dB bastırılmış. İki mimariyi karşılaştır: (1) doğrudan 8 kS/s örnekleme ve yüksek dereceli analog süzgeç; (2) 64 kS/s aşırı örnekleme, düşük dereceli analog süzgeç, ardından sayısal süzgeç ve 8’e seyreltme. Her birinde analog süzgecin derecesini kestir; seyreltmeden önce sayısal süzgecin neden şart olduğunu açıkla. İpucu: seyreltme de bir örneklemedir; 4 kHz’in üstündeki sayısal bileşenler 8 kS/s’de yeniden katlanır.' },
  { box: 'read', text: 'Oppenheim–Schafer, *Discrete-Time Signal Processing*: sürekli zamanlı sinyallerin örneklenmesi, geri kurma, aşırı örnekleme ve kuantalama gürültüsü. Oppenheim–Willsky, *Signals and Systems*: dürtü dizisiyle örnekleme ve örnekleme teoremi. Proakis–Manolakis, *Digital Signal Processing*: analog–sayısal ve sayısal–analog dönüşüm, örnekleme oranı dönüşümü.' },
];

export const THEORY = {
  'l23-lti': [
      { h: 'Neden önemli?' },
      { box: 'life', text: 'Bir konser salonunun akustiğini ölçmek için mühendisler sahnede tek bir balon patlatır ve salondaki yankıyı kaydeder. Bu kısa kayıt salonun **dürtü cevabı**dır. Stüdyoda kaydedilmiş bir kemanı bu kayıtla hesapla birleştirince (konvolüsyon) keman o salonda çalınmış gibi duyulur. Tek ölçüm, her girişe verilecek cevabı söyler.' },
      { h: 'Sistem bakışı' },
      { p: 'Seviye 15’te RC devresini **devre** olarak çözdük (KGY, diferansiyel denklem). Şimdi aynı devreye **sistem** olarak bakıyoruz: içinde ne olduğuyla değil, bir giriş sinyali x(t)’yi hangi çıkış sinyali y(t)’ye dönüştürdüğüyle ilgileniyoruz. Devre, yay–kütle düzeneği ya da bir motor: denklemleri aynıysa sistem olarak da aynıdır.' },
      { fig: ltiFig, caption: 'Giriş–çıkış gösterimi. Zaman bölgesinde konvolüsyon, s bölgesinde çarpım.' },
      { table: { head: ['Özellik', 'Tanım', 'Sınama'], rows: [['Ölçekleme (homojenlik)', 'x → y ise  a·x → a·y', 'Girişi 2 katına çıkar: çıkış da tam 2 katı olmalı'], ['Toplamsallık', 'x₁ → y₁, x₂ → y₂ ise  x₁ + x₂ → y₁ + y₂', 'Süperpozisyon (Seviye 14)'], ['Zamanla değişmezlik', 'x(t − t₀) → y(t − t₀)', 'Aynı darbeyi daha geç uygula: cevap yalnızca kayar']] } },
      { p: 'İlk iki özellik birlikte **doğrusallık**tır; üçü birlikte **DZD** (doğrusal zamanla değişmez, İng. LTI) sistemi tanımlar. Sabit değerli R, L, C’den oluşan her devre DZD’dir. Diyot (doğrusal değil) ya da değeri zamanla değişen bir direnç (zamanla değişen) bu sınıfın dışındadır.' },
      { p: 'Bu özellikler karmaşık bir girişi basit parçalara bölüp her parçanın cevabını ayrı bulmana ve sonuçları toplamana izin verir. Doğrusal olmayan sistemde bu toplama geçersizdir. Gerçek devreler de ancak belli bir aralıkta DZD’dir: yükselteç besleme gerilimine dayanınca (doyum) model bozulur.' },
      { h: 'Dürtü cevabı ve konvolüsyon' },
      { p: 'Birim dürtü δ(t): süresi sıfıra giderken alanı 1 kalan darbe. Sistemin δ(t)’ye verdiği cevap **h(t)**’dir. Herhangi bir giriş, kaydırılmış ve ölçeklenmiş dar darbelerin toplamı olarak yazılabilir; her darbenin cevabı (alanı × kaydırılmış h) bilindiğine göre doğrusallık ve zamanla değişmezlik gereği toplam cevap:' },
      {
        steps: [
          'Girişi genişliği Δλ olan ince şeritlere böl. λ anındaki şerit, yüksekliği x(λ), alanı x(λ)·Δλ olan dar bir darbedir.',
          'Tek bir dar darbe dürtü gibi davranır: cevabı alanı × h’dir. Darbe λ anında geldiği için **zamanla değişmezlik** gereği cevap da λ kadar kayar: x(λ)·Δλ·h(t − λ).',
          '**Doğrusallık** gereği tüm şeritlerin cevapları toplanır: y(t) ≈ Σ x(λ)·h(t − λ)·Δλ.',
          'Δλ → 0 iken toplam integrale döner. Nedensel sistemde (cevap sebepten önce başlamaz) h(t < 0) = 0 olduğundan yalnız λ ≤ t olan geçmiş girişler katkı verir.',
        ],
      },
      { formula: 'y(t) = ∫ x(λ) · h(t − λ) dλ  =  x(t) ∗ h(t)', where: 'Konvolüsyon integrali. Laplace bölgesinde Y(s) = H(s)·X(s); H(s), h(t)’nin Laplace dönüşümüdür.' },
      { p: 'Konvolüsyonu bir **hafıza** gibi düşünebilirsin: çıkış, geçmiş girişlerin ağırlıklı toplamıdır ve ağırlık h(t − λ)’dır. RC devresinde h üstel azaldığı için yakın geçmiş çok, uzak geçmiş az sayılır; kondansatör eski olayları yavaş yavaş “unutur”. Benzetmenin sınırı: gerçek hafıza seçerek saklar, DZD sistem her girişi aynı h ile tartar.' },
      { h: 'RC devresinin dürtü ve adım cevabı' },
      {
        steps: [
          'KGY: x = R·i + y ve i = C·dy/dt → τ·dy/dt + y = x, τ = RC.',
          'Birim adım (t ≥ 0’da x = 1) ve y(0) = 0 için çözüm: s(t) = 1 − e^(−t/τ). Kondansatör gerilimi aniden değişemez, bu yüzden s(0) = 0’dır.',
          'Dürtü, adımın türevidir (δ = du/dt). Sistem DZD olduğundan cevapları da aynı ilişkiyi taşır: h(t) = ds/dt = (1/τ)·e^(−t/τ).',
          'Laplace ile kontrol: τ·s·Y + Y = X → H(s) = Y/X = 1/(1 + sτ). Bu, (1/τ)·e^(−t/τ) fonksiyonunun dönüşümüdür.',
        ],
      },
      { formula: 'RC alçak geçiren:   H(s) = 1 / (1 + sτ)   ⇄   h(t) = (1/τ)·e^(−t/τ)\nAdım cevabı:   s(t) = ∫₀ᵗ h(λ) dλ = 1 − e^(−t/τ)      h(t) = ds/dt', where: 'τ = RC. Adım, dürtünün integralidir; DZD sistemde cevaplar da aynı ilişkiyi taşır.' },
      { fig: impulsePlot, caption: 'Dürtü cevabı adım cevabının türevidir: s(t)’nin t = 0’daki eğimi 1/τ, yani h(0⁺).' },
      { h: 'Gerçek darbe ile dürtü yaklaşımı' },
      { p: `Gerçek dürtü üretilemez; yerine süresi τ’dan çok kısa bir darbe kullanılır. Yüksekliği A, genişliği Δ ≪ τ olan darbenin **alanı** A·Δ’dır ve cevabı yaklaşık (A·Δ)·h(t) olur: tepe değeri **A·Δ/τ**. Bu devrede τ = 1050 Ω × 100 µF = ${fmt(TAU1 * 1000, 0)} ms, darbe 5 V × 10 ms → tepe ≈ ${fmt(A1 * D1 / TAU1, 3)} V (tam değer 5·(1 − e^(−Δ/τ)) = ${fmt(PK1, 3)} V).` },
      { p: 'Yaklaşım neden fazla verir? Darbe sürerken kondansatör dolar, R üzerindeki gerilim ve dolum akımı azalır; yaklaşım ise tüm yükün ilk eğimle aktığını varsayar.' },
      { fig: pulsePlot, caption: 'Alanı A·Δ olan darbelerin cevabı, alana bölünerek çizildi. Δ = 0,1τ’da eğri h(t)’ye neredeyse oturur; Δ = τ’da tepe belirgin biçimde düşük ve geç kalır.' },
      { box: 'tip', text: 'Dürtü yaklaşımında darbenin **biçimi** değil **alanı** önemlidir: 5 V × 10 ms ile 2,5 V × 20 ms neredeyse aynı cevabı verir. Çekiçle vurup bir yapının titreşimini ölçmek (modal analiz) tam olarak budur.' },
      { h: 'Çözümlü örnekler' },
      {
        example: {
          title: 'Örnek 1: Konvolüsyonla adım cevabı',
          q: 'h(t) = (1/τ)·e^(−t/τ), τ = 10 ms olan sisteme t = 0’da 3 V’luk adım uygulanıyor. Konvolüsyon integraliyle t = 20 ms’deki çıkışı bul.',
          given: ['τ = 10 ms', 'x(t) = 3 V (t ≥ 0)', 't = 20 ms = 2τ'],
          steps: ['y(t) = ∫₀ᵗ 3 · (1/τ)·e^(−(t − λ)/τ) dλ. Giriş sabit olduğundan integralin dışına çıkar.', 'u = t − λ değişkeniyle: y(t) = 3 · ∫₀ᵗ (1/τ)·e^(−u/τ) du = 3·(1 − e^(−t/τ)).', `t = 2τ: y = 3·(1 − e^(−2)) ≈ ${fmt(E11, 3)} V.`, `Kontrol: integrali 20 000 ince şeritle sayısal toplayınca da ${fmt(E11_NUM, 3)} V çıkıyor.`],
          result: `y(20 ms) ≈ ${fmt(E11, 2)} V. Adım cevabı, dürtü cevabının integralinin giriş genliğiyle çarpımıdır.`,
          verify: [E11_NUM, E11, 0.001],
        },
      },
      {
        example: {
          title: 'Örnek 2: Yaklaşım ne kadar iyi?',
          q: 'R = 2,2 kΩ, C = 10 µF olan RC alçak geçirene 3 V yüksekliğinde, 2 ms genişliğinde darbe uygulanıyor. Çıkışın tepe değerini dürtü yaklaşımıyla ve tam olarak hesapla; hata yüzde kaç?',
          given: ['τ = 2,2 kΩ × 10 µF = 22 ms', 'A = 3 V', 'Δ = 2 ms'],
          steps: [`Alan: A·Δ = 3 × 0,002 = 0,006 V·s. Yaklaşık tepe = alan/τ = 0,006/0,022 ≈ ${fmt(E12_APX, 4)} V.`, `Tam değer: darbe sonunda y = A·(1 − e^(−Δ/τ)) = 3·(1 − e^(−2/22)) ≈ ${fmt(E12_EX, 4)} V.`, `Bağıl hata: (${fmt(E12_APX, 4)} − ${fmt(E12_EX, 4)}) / ${fmt(E12_EX, 4)} ≈ %${fmt(((E12_APX - E12_EX) / E12_EX) * 100, 1)}.`],
          result: `Δ/τ ≈ 0,09 için yaklaşım ≈ %${fmt(((E12_APX - E12_EX) / E12_EX) * 100, 1)} fazla verir. Kabaca hata ≈ Δ/(2τ).`,
          verify: [E12_EX, 3 * (1 - Math.exp(-1 / 11)), 1e-9],
        },
      },
      {
        example: {
          title: 'Örnek 3: Uygulama devresinde adım',
          q: 'Uygulamadaki devrede (R_toplam = 1050 Ω, C = 100 µF) giriş 0’dan 5 V’a sıçrıyor ve öyle kalıyor. Çıkış kaç ms’de 4 V’a ulaşır? 0,5 s sonra nerededir?',
          given: [`τ = ${fmt(TAU1 * 1000, 0)} ms`, 'A = 5 V'],
          steps: ['s(t) = 5·(1 − e^(−t/τ)) = 4 → e^(−t/τ) = 0,2.', `t = τ·ln 5 ≈ ${fmt(TAU1 * 1000, 0)} × ${fmt(Math.log(5), 3)} ≈ ${fmt(E13_T4 * 1000, 0)} ms.`, `t = 0,5 s ≈ ${fmt(0.5 / TAU1, 2)}τ: y = 5·(1 − e^(−${fmt(0.5 / TAU1, 2)})) ≈ ${fmt(E13_V05, 2)} V.`],
          result: `≈ ${fmt(E13_T4 * 1000, 0)} ms’de 4 V; yarım saniyede çıkış ≈ ${fmt(E13_V05, 2)} V, yani son değerin ≈ %${fmt((E13_V05 / 5) * 100, 0)}’u. %50 görev oranlı 1 Hz kare dalgada her yarım periyot tam bir adım cevabıdır.`,
          verify: [E13_T4, 0.105 * Math.log(5), 0.001],
        },
      },
      { h: 'Sık yapılan hatalar ve gerçek dünya' },
      { box: 'mistake', title: 'Konvolüsyonu çarpma sanmak', text: 'y(t) = x(t)·h(t) yanlıştır. Zaman bölgesinde çarpım değil konvolüsyon vardır; çarpım yalnız s (ya da frekans) bölgesinde geçerlidir: Y(s) = H(s)·X(s).' },
      { box: 'mistake', title: 'Darbenin yüksekliğine bakmak', text: 'Dar darbede cevabı yükseklik değil **alan** belirler. Ama bu yalnız Δ ≪ τ iken doğrudur: Δ, τ ile karşılaştırılabilir hale gelince cevap artık h(t) biçiminde değildir.' },
      { box: 'mistake', title: 'İç direnci unutmak', text: 'Jeneratörün 50 Ω çıkış direnci R ile seridir: τ = 1050 Ω × C. Atlarsan τ’yu ≈ %5 küçük bulursun.' },
      { box: 'note', title: 'Simülatör neyi modeller?', text: 'Jeneratör, ideal bir gerilim kaynağı ve ona seri 50 Ω olarak modellenir; kare dalganın kenarı bir zaman adımında anında değişir. Gerçek jeneratörün sonlu yükselme süresi 10 ms’lik darbenin yanında önemsizdir. Bu devrede simülatörün zaman adımı 0,5 ms’dir, yani 10 ms’lik darbe 20 adımla çözülür. Kondansatör idealdir: kaçak akımı ve seri kayıp direnci modellenmez. Her kablo 1 mΩ’dur, ihmal edilir.' },
      ...DEEP_LTI,
      { box: 'tip', title: 'Birimler ve fiziksel anlamı', text: 'δ(t)’nin alanı 1, süresi saniye olduğundan birimi 1/s’dir. Bu yüzden gerilimden gerilime bir sistemde h(t) de 1/s birimindedir: RC için (1/τ)·e^(−t/τ). Konvolüsyonda h(t − λ)·dλ çarpımı boyutsuz olur ve y, x ile aynı birimi taşır; adım cevabı s(t) ise boyutsuzdur (V/V). Fiziksel anlamı: h(t), sistemin geçmişi ne kadar “hatırladığını” gösteren bir ağırlık fonksiyonudur. t anındaki çıkış, geçmişteki girişlerin h ile ağırlıklandırılmış toplamıdır; RC devresi yakın geçmişi güçlü, τ’dan çok eski girişleri çok zayıf hatırlar.' },
      { recap: ['DZD sistem: ölçekleme + toplamsallık + zamanla değişmezlik; sabit R, L, C devreleri bu sınıftadır.', 'Konvolüsyon, girişi dar darbelere bölüp her birinin kaydırılmış h cevabını toplamaktan doğar: y = x ∗ h.', 'Zamanda konvolüsyon, s bölgesinde çarpımdır: Y(s) = H(s)·X(s).', 'RC için h(t) = (1/τ)e^(−t/τ), s(t) = 1 − e^(−t/τ); h = ds/dt.', 'Δ ≪ τ olan darbenin cevabı ≈ alan × h(t); yaklaşımın hatası kabaca Δ/(2τ).', 'Nedensel sistemde h(t < 0) = 0, BIBO kararlı sistemde ∫|h| sonludur; e^(st) özfonksiyondur ve birbirini yüklemeyen art arda sistemlerin dürtü cevapları konvolüsyonla birleşir.'] },
      {
        check: [
          { q: 'Bir sistemin girişini 3 µs geciktirdiğinde çıkışın biçimi de değişiyor. Sistem hangi özelliği sağlamıyor?', a: 'Zamanla değişmezliği. DZD sistemde gecikmiş giriş yalnız aynı miktarda gecikmiş çıkış verir; biçim değişmez.' },
          { q: 'τ = 1 ms olan RC devresine 1 µs’lik darbe mi, 1 ms’lik darbe mi dürtü sayılır?', a: '1 µs’lik darbe. Δ/τ = 0,001 olduğundan cevap neredeyse tam alan × h(t) olur; 1 ms’lik darbede Δ = τ ve yaklaşım belirgin biçimde bozulur.' },
          { q: 'Adım cevabı s(t) = 2·(1 − e^(−t/0,5)) olan sistemin dürtü cevabı nedir?', a: 'h(t) = ds/dt = 2 · (1/0,5)·e^(−t/0,5) = 4·e^(−2t) (t ≥ 0).' },
          { q: 'Bir yükselteç küçük girişlerde ölçekleme sınamasını geçiyor, büyük girişlerde geçemiyor. Neden?', a: 'Büyük girişte çıkış besleme gerilimine dayanır (doyum). Sistem yalnız belli bir çalışma aralığında doğrusaldır.' }, { q: 'h(t) = e^(2t)·u(t) olan bir sistem BIBO kararlı mıdır?', a: 'Hayır: ∫₀^∞ e^(2t) dt ıraksar. H(s) = 1/(s − 2) kutbunu s = +2’de, sağ yarı düzlemde taşır.' }, { q: 'Bir sisteme 1 kHz’lik saf sinüs uyguladın; çıkışta 3 kHz bileşeni de var. Ne sonuç çıkarırsın?', a: 'Sistem DZD değildir (büyük olasılıkla doğrusal değil, örneğin kırpıyor). DZD sistemde e^(jωt) özfonksiyondur; çıkışta yalnız girişte bulunan frekanslar görülebilir.' }
        ],
      },
    ],
  'l23-fourier': [
      { h: 'Neden önemli?' },
      { p: 'Bir mikrodenetleyicinin 16 MHz’lik saat sinyali kare dalgadır. Kare dalga 48 MHz, 80 MHz, 112 MHz’de de enerji taşır; bu harmonikler kablolardan yayılıp FM radyoyu bozabilir. Elektronik cihazların elektromanyetik uyumluluk (EMU) sınamalarında ölçülen tam olarak budur. Aynı fikir ses analizinde, şebekedeki bozulmanın ölçülmesinde ve titreşim izlemede kullanılır: bir sinyali, içindeki sinüslerin listesiyle anlatmak.' },
      { h: 'Fourier serisi' },
      { p: 'Periyodu T olan her (makul) sinyal, temel frekans f₀ = 1/T ve tam katlarındaki sinüslerin toplamıdır. n·f₀ frekanslı bileşene **n. harmonik** denir. Bileşenlerin genliklerini frekansa karşı çizen grafiğe **spektrum** denir; periyodik sinyalin spektrumu yalnız f₀’ın katlarında çizgilerden oluşur.' },
      { formula: 'x(t) = a₀ + Σ [ aₙ·cos(nω₀t) + bₙ·sin(nω₀t) ]\naₙ = (2/T)∫x(t)cos(nω₀t)dt      bₙ = (2/T)∫x(t)sin(nω₀t)dt', where: 'a₀ ortalama (DC) değer; integraller bir periyot üzerinden. n. harmoniğin genliği cₙ = √(aₙ² + bₙ²).' },
      { p: 'Katsayı formülleri **diklik** (ortogonallik) özelliğinden gelir: bir periyot boyunca sin(nω₀t)·sin(mω₀t)’nin integrali n ≠ m ise sıfır, n = m ise T/2’dir. x(t)’yi sin(nω₀t) ile çarpıp integral alınca öteki bütün terimler sıfırlanır, geriye yalnız bₙ·T/2 kalır. Bu işlem bir “matematiksel süzgeçtir”: yalnız n. harmoniği yakalar. Prizma benzetmesi burada işe yarar: beyaz ışığı renklerine ayırır. Bozulduğu yer: prizma sürekli bir renk yelpazesi verir, Fourier serisi ise yalnız periyodik sinyallerde ve yalnız ayrık frekanslarda geçerlidir.' },
      { h: 'Kare dalganın katsayılarının türetilmesi' },
      {
        steps: [
          'Kare dalga: 0 < t < T/2’de x = +A, T/2 < t < T’de x = −A. Ortalama sıfır: a₀ = 0.',
          'Dalga tek fonksiyondur (x(−t) = −x(t)); kosinüs çift olduğundan tüm aₙ = 0. Yalnız sinüs terimleri kalır.',
          'bₙ = (2/T)·[ ∫₀^(T/2) A·sin(nω₀t) dt − ∫_(T/2)^T A·sin(nω₀t) dt ]. Her integral (1 − cos nπ)·T/(2πn) çıkar; iki yarı eşit katkı verir.',
          'Sonuç: bₙ = (2A / nπ)·(1 − cos nπ). Tek n’de cos nπ = −1 → bₙ = 4A/(nπ); çift n’de cos nπ = 1 → bₙ = 0.',
        ],
      },
      { table: { head: ['Dalga (tepe A, ortalama 0)', 'n. harmonik genliği', 'Hangi n?', 'Temel bileşen'], rows: [['Kare (%50)', '4A / (nπ)', 'yalnız tek n', '**1,273·A**'], ['Üçgen', '8A / (n²π²)', 'yalnız tek n', '**0,811·A**'], ['Testere', '2A / (nπ)', 'tüm n', '0,637·A'], ['Kare (±A), görev oranı D', '(4A / nπ)·|sin(nπD)|', 'nD tam sayı olmayanlar', '(4A/π)·sin(πD); D ≠ 0,5 iken ortalama A·(2D − 1) ≠ 0']] } },
      { fig: specPlot, caption: 'Kare ve üçgen dalganın çizgi spektrumu (genlik, A’ya oranla). İkisinde de çift harmonik yok; üçgeninki 1/n² ile çok daha hızlı söner.' },
      { fig: partialPlot, caption: 'Kare dalganın kısmi toplamları. Yalnız n = 1 alınırsa tepesi 4A/π ≈ 1,27A olan bir sinüs kalır: temel bileşen kare dalganın kendisinden **büyüktür**. Kenardaki taşma (Gibbs olayı) sıçrama yüksekliğinin ≈ %9’u kadardır (tepe ≈ 1,18A) ve terim sayısı artsa da kaybolmaz, yalnız kenara doğru daralır.' },
      { p: 'Yarım dalga simetrisi (x(t + T/2) = −x(t)) olan sinyallerde **çift harmonik bulunmaz**: %50 kare ve üçgen böyledir. Süreksizliği olan sinyalin harmonikleri 1/n ile (kare, testere), yalnızca köşesi olanınki 1/n² ile (üçgen) azalır: sinyal ne kadar “yumuşak” ise yüksek harmonikleri o kadar zayıftır.' },
      { h: 'Süzgeç = harmonik seçici' },
      { p: 'DZD sistemde her harmonik **bağımsız** işlenir (süperpozisyon): n. harmonik H(jnω₀) ile çarpılır. Alçak geçiren süzgeç yüksek harmonikleri zayıflatıp kare dalgayı yuvarlar; dar bantlı bir süzgeç ise yalnızca tek bir harmoniği geçirir.' },
      { formula: `Seri RLC, çıkış R üzerinde:   |H(jω)| = (R/R_toplam) / √(1 + Q²·(ω/ω₀ − ω₀/ω)²)`, where: `Bu devrede f₀ = 1/(2π√(LC)) ≈ ${fmt(F02, 1)} Hz, R_toplam = 10 + 50 + 1 = 61 Ω, Q ≈ ${fmt(Q2, 1)}. Rezonansta |H| = 10/61; 3. harmonik ise Q·(3 − 1/3) ≈ 14 kat bastırılır.` },
      { p: 'Bu formül de türetilebilir: H = R / (R_toplam + jωL + 1/(jωC)). Payda R_toplam·[1 + jQ·(ω/ω₀ − ω₀/ω)] biçiminde yazılır; Q = ω₀L/R_toplam. Rezonansta (ω = ω₀) sanal kısım sıfırlanır ve devre saf bir direnç bölücüsüne iner.' },
      { table: { head: ['n', 'Frekans', 'Girişte genlik', 'Süzgeç (f₀’a göre)', 'Çıkışta, temele oranla'], rows: H2ROWS } },
      { p: 'Tablo, jeneratör f₀’dayken kare dalganın harmoniklerinin süzgeçten sonra ne kaldığını gösteriyor: 3. harmonik zaten 3 kat küçük başlar, üstüne süzgeç onu yaklaşık 14 kat bastırır. Çıkış bu yüzden neredeyse saf sinüstür.' },
      { p: 'Parseval bağıntısı: sinyalin gücü harmonik güçlerinin toplamıdır. ±A kare dalganın RMS değeri A, temel bileşenininki (4/π)·A/√2 ≈ 0,90·A’dır: gücün 8/π² ≈ **%81**’i temel bileşende, kalan %19’u harmoniklerdedir.' },
      { h: 'Çözümlü örnekler' },
      {
        example: {
          title: 'Örnek 1: Kare dalganın ilk üç harmoniği',
          q: '±12 V, 50 Hz kare dalganın ilk üç sıfırdan farklı harmoniğinin frekansını ve tepe genliğini bul.',
          given: ['A = 12 V', 'f₀ = 50 Hz', 'görev oranı %50'],
          steps: ['%50 kare dalgada yalnız tek harmonikler var: n = 1, 3, 5 → 50, 150, 250 Hz.', `c₁ = 4·12/π ≈ ${fmt(E21[0], 2)} V.`, `c₃ = 4·12/(3π) ≈ ${fmt(E21[1], 2)} V, c₅ = 4·12/(5π) ≈ ${fmt(E21[2], 2)} V.`],
          result: `50 Hz’de ${fmt(E21[0], 2)} V, 150 Hz’de ${fmt(E21[1], 2)} V, 250 Hz’de ${fmt(E21[2], 2)} V. 100 Hz ve 200 Hz’de bileşen yok.`,
          verify: [E21[1], 16 / Math.PI, 1e-9],
        },
      },
      {
        example: {
          title: 'Örnek 2: Üçgenin gücü nerede?',
          q: '±2 V üçgen dalganın temel bileşeninin RMS değerini bul. Toplam gücün yüzde kaçı temel bileşendedir? (Üçgenin RMS değeri A/√3.)',
          given: ['A = 2 V'],
          steps: [`c₁ = 8A/π² = 16/π² ≈ ${fmt(E22_C1, 3)} V tepe → RMS ${fmt(E22_C1 / Math.SQRT2, 3)} V.`, `Üçgenin RMS’i: 2/√3 ≈ ${fmt(2 / Math.sqrt(3), 3)} V.`, `Güç oranı = (${fmt(E22_C1 / Math.SQRT2, 3)} / ${fmt(2 / Math.sqrt(3), 3)})² = 96/π⁴ ≈ ${fmt(E22_FRAC, 4)}.`],
          result: `Temel bileşenin güç payı ≈ %${fmt(E22_FRAC * 100, 1)}; kare dalgada bu pay %81’di. Üçgen sinüse çok daha yakındır.`,
          verify: [E22_FRAC, 96 / Math.PI ** 4, 1e-9],
        },
      },
      {
        example: {
          title: 'Örnek 3: Uygulama süzgecinde 3. harmonik',
          q: `Uygulama devresinde (Q ≈ ${fmt(Q2, 2)}, f₀ ≈ ${fmt(F02, 1)} Hz) jeneratör f₀’da kare dalga verirken çıkıştaki 3. harmonik, temel bileşenin yüzde kaçıdır?`,
          given: [`Q ≈ ${fmt(Q2, 2)}`, 'girişte c₃/c₁ = 1/3'],
          steps: ['Girişte 3. harmonik temelin 1/3’üdür (4A/3π ÷ 4A/π).', `Süzgeç 3f₀’da f₀’a göre 1/√(1 + Q²(3 − 1/3)²) ≈ 1/${fmt(1 / att2(3), 2)} kat geçirir.`, `Çıkışta oran: (1/3) × 1/${fmt(1 / att2(3), 2)} ≈ ${fmt(E23, 4)}.`],
          result: `Yaklaşık %${fmt(E23 * 100, 1)}. RMS toplamını yalnız √(1 + ${fmt(E23, 3)}²) ≈ ${fmt(Math.hypot(1, E23), 4)} kat büyütür: multimetre pratikte yalnız temel bileşeni okur.`,
          verify: [E23, 1 / (3 * Math.hypot(1, Q2 * (8 / 3))), 1e-9],
        },
      },
      { h: 'Sık yapılan hatalar ve gerçek dünya' },
      { box: 'mistake', title: 'Temel bileşeni A sanmak', text: '±A kare dalganın temel sinüsünün tepesi A değil 4A/π ≈ 1,27A’dır. Kare dalganın tepesi temel bileşeninkinden küçük çünkü öteki harmonikler tepeyi “düzleştirir”.' },
      { box: 'mistake', title: 'Tepe ve RMS’i karıştırmak', text: 'Fourier katsayıları tepe genliğidir; multimetre RMS gösterir. Bir sinüs bileşeninin RMS’i tepe/√2’dir, ama kare dalganın RMS’i tepesine eşittir (A). Bu ikisini karıştırmak sonucu √2 kat şaşırtır.' },
      { box: 'mistake', title: 'Harmonik numarasını karıştırmak', text: 'Jeneratör f₀/2’deyken süzgeç jeneratörün **2.** harmoniğini görür. Harmonik numarası her zaman jeneratörün frekansına göre sayılır, süzgecinkine göre değil.' },
      { box: 'warn', text: `Simülatör, jeneratör periyodu başına yaklaşık 40 zaman adımı atar (adım 1/(40·f), en çok 0,5 ms, en az 10 µs). Kondansatör ve bobin bu ayrık adımlarla çözülür; periyot başına adım azaldıkça salınımlar yapay olarak sönümlenir. Bu yüzden 3. ve daha yüksek harmonikler simülasyonda gerçektekinden küçük çıkar. Örneğin jeneratör f₀/3’te kare dalga verirken hesap ≈ ${fmt(SQ3_TH, 2)} V verir, simülatör ise ≈ 0,18 V okur. Bu derste yalnızca doğru ölçülebilen **temel bileşen** ölçülüyor; yüksek harmonikler teoride.` },
      { box: 'note', title: 'Gerçek dünyayla fark', text: 'Simülatörde jeneratör ideal dalga üretir ve bobinin yalnız sargı direnci (1 Ω) modellenir. Gerçek bir 100 mH bobinin çekirdek kayıpları ve sargılar arası kapasitesi vardır; Q biraz düşer ve süzgeç yüksek frekansta beklenenden fazla sızdırabilir. Her kablo 1 mΩ’dur, 61 Ω’un yanında ihmal edilir.' },
      ...DEEP_FOURIER,
      { box: 'tip', title: 'Fiziksel anlamı: harmonikler neden 1/n ya da 1/n² ile söner?', text: 'Bir katsayı integrali, sinyalin o frekanstaki sinüsle ne kadar benzeştiğini ölçen bir iç çarpımdır. Sıçrama içeren sinyal (kare dalga) bu sıçramayı kurmak için yüksek frekanslı bileşenlere ihtiyaç duyar: genlikler yalnız 1/n ile söner. Kendisi sürekli, türevi sıçramalı sinyalde (üçgen) 1/n², daha yumuşak sinyallerde daha da hızlı söner. Hızlı kenarlı dijital sinyallerin temel frekanslarının çok üstünde elektromanyetik girişim üretmesinin nedeni budur.' },
      { recap: ['Periyodik sinyal = DC + f₀’ın tam katlarındaki sinüsler; katsayılar diklik sayesinde tek tek bulunur.', 'Kare: 4A/(nπ), yalnız tek n. Üçgen: 8A/(n²π²). Temel bileşenler 1,27A ve 0,81A.', 'Simetri harmonikleri yok eder; sinyal ne kadar yumuşaksa spektrumu o kadar hızlı söner.', 'DZD sistem her harmoniği H(jnω₀) ile ayrı çarpar; yüksek Q’lu bant geçiren tek harmoniği seçer.', 'Parseval: güç, harmonik güçlerinin toplamıdır; kare dalgada %81 temel bileşende.', 'Karmaşık biçimde Xₙ = (1/T)∫x·e^(−jnω₀t)dt; darbe dizisinde cₙ = (2A/nπ)·|sin(nπD)|, n·D tam sayıysa harmonik yoktur; THD, Parseval ile V_rms,AC ve temel bileşenden bulunur.'] },
      {
        check: [
          { q: 'Ortalaması 2 V olan bir kare dalganın a₀ katsayısı nedir?', a: 'a₀ = 2 V. a₀ sinyalin bir periyottaki ortalamasıdır (DC bileşen).' },
          { q: '1 kHz testere dişi dalganın 2 kHz’de bileşeni var mı?', a: 'Evet. Testerede yarım dalga simetrisi yoktur, tüm harmonikler bulunur: c₂ = 2A/(2π) = A/π.' },
          { q: 'Kare dalgayı daha çok terimle toplarsan kenardaki taşma kaybolur mu?', a: 'Hayır. Gibbs taşması sıçramanın ≈ %9’unda kalır; yalnız süreksizliğe doğru daralır.' },
          { q: 'Q değeri 5’ten 50’ye çıkarılırsa 3. harmonik bastırması nasıl değişir?', a: 'Bastırma ≈ Q·(3 − 1/3) olduğundan yaklaşık 10 kat artar (≈ 14 kattan ≈ 133 kata).' },
          { q: 'Bir sinyalin harmonikleri 1/n² ile azalıyor. Sinyalde sıçrama var mı?', a: 'Büyük olasılıkla yok: sıçrama 1/n’lik azalma üretir. 1/n² sürekli ama köşeli bir sinyale (üçgen gibi) işaret eder.' }, { q: '%20 görev oranlı bir darbe dizisinde hangi harmonikler sıfırdır?', a: 'n·D tam sayı olanlar: n = 5, 10, 15, … Çünkü cₙ ∝ |sin(nπD)| ve sin(kπ) = 0.' }, { q: 'Kare dalganın Fourier serisinden 1000 terim alırsan süreksizlikteki taşma kaybolur mu?', a: 'Hayır. Gibbs taşması sıçramanın ≈ %9’u kadar kalır; terim sayısı arttıkça yalnızca süreksizliğe doğru daralır. Ortalama karesel hata ise sıfıra gider.' }
        ],
      },
    ],
  'l23-bode': [
      { h: 'Neden önemli?' },
      { p: 'Bir sıcaklık denetleyicisini ya da bir drone’un açı döngüsünü ayarlayan mühendis önce şu soruyu sorar: sistem hangi frekansta ne kadar kazanç veriyor ve ne kadar geciktiriyor? Fazla gecikme, geri beslemeli bir döngüyü salınıma sokar. Bu dersteki gecikme (lag) ağı, kontrol döngülerinde yüksek frekans kazancını kısmak için kullanılan bir **dengeleyici**dir (kompanzatör). Bode çizimi de bu soruların cevabını tek bakışta veren dildir.' },
      { h: 'Transfer fonksiyonu' },
      { p: 'Başlangıç koşulları sıfırken çıkışın Laplace dönüşümünün girişinkine oranı **H(s)**’dir. Devrede empedanslar R, sL, 1/(sC) yazılıp gerilim bölücü kurulur; sonuç s’nin iki polinomunun oranıdır. Payın kökleri **sıfırlar**, paydanın kökleri **kutuplar**dır.' },
      { p: 'Kutup, H’nin sonsuza gittiği s değeridir; sistemin doğal davranışını (e^(−ω_p·t) gibi sönen terimleri) belirler. Sıfırda ise H = 0’dır. Kutbun gerçek kısmı negatifse terim söner ve sistem kararlıdır.' },
      { fig: lagFig, caption: 'Gecikme (lag) ağı: çıkış, R2 + C kolunun üzerinden alınır.' },
      {
        steps: [
          'Çıkış kolu R2 ile C’nin serisidir: Z_ç = R2 + 1/(sC). Giriş tarafındaki toplam empedans R1 + Z_ç.',
          'Gerilim bölücü: H(s) = Z_ç / (R1 + Z_ç) = (R2 + 1/sC) / (R1 + R2 + 1/sC).',
          'Pay ve paydayı sC ile çarp: H(s) = (1 + sR2C) / (1 + s(R1 + R2)C).',
          'Standart biçim için ω_z = 1/(R2C), ω_p = 1/((R1 + R2)C) tanımla: H(s) = (1 + s/ω_z) / (1 + s/ω_p).',
          'Uç değerler: s → 0’da H → 1 (kondansatör açık devre), s → ∞’da H → R2/(R1 + R2) (kondansatör kısa devre).',
        ],
      },
      { formula: 'H(s) = (R2 + 1/sC) / (R1 + R2 + 1/sC) = (1 + s/ω_z) / (1 + s/ω_p)\nω_z = 1 / (R2·C)        ω_p = 1 / ((R1 + R2)·C)', where: 'Bir sıfır (s = −ω_z) ve bir kutup (s = −ω_p); ω_p < ω_z. Kutup sol yarı düzlemde: sistem kararlı.' },
      { fig: pzFig, caption: 'Kutup–sıfır haritası: × kutup, ○ sıfır. Kutup orijine daha yakın (daha düşük frekans); sıfır onun bir dekad solunda.' },
      { h: 'Bode çizimi: asimptotlar nereden gelir?' },
      { p: 'Kararlı halde sinüs girişe cevap, s = jω konarak bulunur: çıkış genliği |H(jω)| ile çarpılır, fazı ∠H(jω) kadar kayar. **Bode çizimi** bu ikisini logaritmik frekans eksenine karşı verir; genlik desibel cinsindendir: 20·log₁₀|H|.' },
      {
        steps: [
          'Tek kutup: |1/(1 + jω/ω_p)| = 1/√(1 + (ω/ω_p)²).',
          'ω ≪ ω_p: kök ≈ 1, kazanç ≈ 0 dB. Bu düşük frekans asimptotudur.',
          'ω ≫ ω_p: kök ≈ ω/ω_p, kazanç ≈ −20·log₁₀(ω/ω_p). Frekans 10 katına çıkınca log 1 artar, kazanç 20 dB düşer: **−20 dB/dekad**.',
          'ω = ω_p: kazanç 1/√2 → 20·log₁₀(0,707) ≈ −3,01 dB. Faz −arctan(1) = −45°. İki asimptot burada kesişir; gerçek eğri köşede asimptotun 3 dB altındadır.',
          'Sıfır aynı hesabın tersidir: köşede +3 dB ve +45°, sonra +20 dB/dekad.',
        ],
      },
      { table: { head: ['Çarpan', 'Köşe frekansında', 'Köşeden sonra genlik eğimi', 'Faz katkısı'], rows: [['Kutup 1/(1 + s/ω_p)', '−3 dB, −45°', '**−20 dB/dekad**', '0° → −90°'], ['Sıfır (1 + s/ω_z)', '+3 dB, +45°', '**+20 dB/dekad**', '0° → +90°'], ['Sabit K', '20·log K', '0', '0°']] } },
      { fig: bodeMag, caption: `Bu devrenin genlik eğrisi: f_p ≈ ${fmt(FP3, 1)} Hz’e kadar 0 dB, sonra −20 dB/dekad; f_z ≈ ${fmt(FZ3, 0)} Hz’de sıfır eğimi geri alır ve eğri R2/(R1+R2) = 0,1 → −20 dB’de düzleşir.` },
      { fig: bodePh, caption: 'Faz: kutup geriletir, sıfır geri getirir. En büyük gecikme iki köşenin geometrik ortasındadır.' },
      { h: 'En büyük faz gecikmesi' },
      {
        steps: [
          'Faz: φ(ω) = arctan(ω/ω_z) − arctan(ω/ω_p).',
          'Türevi sıfırla: ω_z/(ω_z² + ω²) = ω_p/(ω_p² + ω²) → ω²·(ω_z − ω_p) = ω_p·ω_z·(ω_z − ω_p) → ω_m = √(ω_p·ω_z). Logaritmik eksende iki köşenin tam ortası.',
          'Bu noktada ω_m/ω_z = √α ve ω_m/ω_p = 1/√α (α = ω_p/ω_z = R2/(R1 + R2)). Fark açısının tanjantı tan φ = (√α − 1/√α)/2 = (α − 1)/(2√α).',
          'Dik üçgende karşı kenar 1 − α, komşu kenar 2√α ise hipotenüs √((1 − α)² + 4α) = 1 + α’dır. Buradan |sin φ_max| = (1 − α)/(1 + α).',
          'Kazanç da bu noktada |H| = √(1 + α)/√(1 + 1/α) = √α’dır: dB ekseninde de iki düzlüğün tam ortası.',
        ],
      },
      { formula: 'f_m = √(f_p · f_z)        sin φ_max = (1 − α) / (1 + α),   α = R2 / (R1 + R2)', where: `α = 0,1 → φ_max = ${fmt(PHM3, 1)}°, f_m ≈ ${fmt(FM3, 1)} Hz.` },
      { box: 'tip', text: 'Logaritmik eksende çarpım toplama döner: karmaşık bir H(s)’nin Bode eğrisi, her kutup ve sıfırın basit eğrilerinin **toplamıdır**. Bu yüzden elle, yalnızca köşe frekanslarını işaretleyip düz çizgiler çizerek kabaca doğru bir frekans cevabı elde edilir.' },
      { h: 'Çözümlü örnekler' },
      {
        example: {
          title: 'Örnek 1: Tek kutuplu RC',
          q: 'R = 3,3 kΩ, C = 47 nF RC alçak geçiren için köşe frekansını bul. Köşenin 10 katı frekansta kazanç kaç dB, faz kaç derecedir?',
          given: ['R = 3,3 kΩ', 'C = 47 nF'],
          steps: [`f_c = 1/(2π·3300·47·10⁻⁹) ≈ ${fmt(E31_FC, 0)} Hz.`, `f = 10·f_c: |H| = 1/√(1 + 10²) = 1/√101 → 20·log₁₀ ≈ ${sf(E31_DB, 2)} dB.`, `Faz = −arctan(10) ≈ ${sf(E31_PH, 1)}°.`],
          result: `f_c ≈ ${fmt(E31_FC / 1000, 2)} kHz; 10·f_c’de ${sf(E31_DB, 1)} dB ve ${sf(E31_PH, 1)}°. Asimptot −20 dB diyordu: köşeden bir dekad uzakta hata yalnız ${fmt(Math.abs(E31_DB + 20), 2)} dB.`,
          verify: [E31_DB, -10 * Math.log10(101), 1e-9],
        },
      },
      {
        example: {
          title: 'Örnek 2: Başka bir gecikme ağı',
          q: 'R1 = 4,7 kΩ, R2 = 1 kΩ, C = 0,47 µF ile kurulan gecikme ağının f_p, f_z, yüksek frekans kazancını (dB) ve en büyük faz gecikmesini bul.',
          given: ['R1 + R2 = 5,7 kΩ', 'R2 = 1 kΩ', 'C = 0,47 µF'],
          steps: [`f_p = 1/(2π·5700·0,47·10⁻⁶) ≈ ${fmt(E32_FP, 1)} Hz; f_z = 1/(2π·1000·0,47·10⁻⁶) ≈ ${fmt(E32_FZ, 1)} Hz.`, `α = 1/5,7 ≈ ${fmt(E32_A, 3)} → yüksek frekansta 20·log₁₀ α ≈ ${sf(dB(E32_A), 1)} dB.`, `sin φ_max = (1 − α)/(1 + α) ≈ ${fmt((1 - E32_A) / (1 + E32_A), 3)} → φ_max ≈ ${fmt(E32_PHM, 1)}°.`, `Bu gecikme f_m = √(f_p·f_z) ≈ ${fmt(E32_FM, 0)} Hz’de olur.`],
          result: `f_p ≈ ${fmt(E32_FP, 0)} Hz, f_z ≈ ${fmt(E32_FZ, 0)} Hz, kazanç ${sf(dB(E32_A), 1)} dB’de düzleşir, en çok ${fmt(E32_PHM, 1)}° gecikme ≈ ${fmt(E32_FM, 0)} Hz’de.`,
          verify: [E32_FZ / E32_FP, 5.7, 1e-9],
        },
      },
      {
        example: {
          title: 'Örnek 3: Uygulama devresi 100 Hz’de',
          q: `Uygulamadaki ağda (f_p ≈ ${fmt(FP3, 1)} Hz, f_z ≈ ${fmt(FZ3, 0)} Hz) jeneratör 100 Hz’e alınırsa kazanç kaç dB, faz kaç derece olur? Asimptotik çizim ne der?`,
          given: ['R1 = 9 kΩ, R2 = 1 kΩ, C = 1 µF', 'f = 100 Hz'],
          steps: [`|H| = √(1 + (100/${fmt(FZ3, 1)})²) / √(1 + (100/${fmt(FP3, 2)})²) ≈ ${fmt(lagH(100), 4)} → ${sf(E33_DB, 2)} dB.`, `Asimptot: f_p’den sonra −20·log₁₀(100/${fmt(FP3, 2)}) ≈ ${sf(E33_AS, 2)} dB (sıfır henüz devrede değil).`, `Faz: arctan(100/${fmt(FZ3, 1)}) − arctan(100/${fmt(FP3, 2)}) ≈ ${sf(E33_PH, 1)}°.`],
          result: `Gerçek ${sf(E33_DB, 1)} dB, asimptot ${sf(E33_AS, 1)} dB: fark ${fmt(E33_DB - E33_AS, 1)} dB, çünkü 100 Hz sıfıra yakın ve sıfırın +3 dB’lik yuvarlaması başlamış. Faz ≈ ${sf(E33_PH, 0)}°.`,
          verify: [lagH(100), Math.hypot(1, 100 * 2 * Math.PI * 1e-3) / Math.hypot(1, 100 * 2 * Math.PI * 1e-2), 1e-9],
        },
      },
      { h: 'Sık yapılan hatalar ve gerçek dünya' },
      { box: 'mistake', title: 'ω ile f’yi karıştırmak', text: 'ω_p = 1/((R1 + R2)C) rad/s cinsindendir; Hz için 2π’ye böl. Bu devrede ω_p = 100 rad/s, f_p ≈ 15,9 Hz’dir. 2π’yi unutmak köşeyi 6,28 kat yanlış yere koyar.' },
      { box: 'mistake', title: '10·log ile 20·log’u karıştırmak', text: 'Gerilim (ya da akım) oranı için 20·log₁₀, güç oranı için 10·log₁₀ kullanılır. 0,1 gerilim oranı −20 dB’dir, −10 dB değil.' },
      { box: 'mistake', title: 'Kazancı jeneratör ayarına göre hesaplamak', text: 'Jeneratörün 50 Ω iç direnci yüzünden uçtaki gerilim ayarlanan genlikten biraz düşüktür. Kazanç her zaman CH2/CH1 (çıkış/gerçek giriş) olarak ölçülür; bu devrede CH1 jeneratör ucunda olduğundan 50 Ω hesabı bozmaz.' },
      { box: 'note', title: 'Bode aracı', text: `Osiloskop seçiliyken panelde **Frekans taraması (Bode)** düğmesi var: jeneratörü 10 Hz ile 5 kHz arasında 24 logaritmik noktada sinüse ayarlar, CH2/CH1 kazancını ve faz farkını ölçer. İşaretlediği “−3 dB” noktası **ilk noktaya (10 Hz) göre** aranır. Bu devrede kutup 10 Hz’e çok yakın olduğundan kazanç 10 Hz’de zaten ${sf(dB(lagH(10)), 1)} dB’dir; araç bu yüzden −3 dB’yi f_p’de değil, hesapla ≈ ${fmt(BODE_FC, 0)} Hz civarında gösterir. Köşeyi hesabınla karşılaştırırken bunu hesaba kat.` },
      { box: 'note', title: 'Gerçek dünyayla fark', text: 'Simülasyonda dirençler ve kondansatör idealdir; toleranslar devre ayarlarından açılmadıkça değerler tam değerdir. Gerçekte %5’lik bir kondansatör iki köşeyi birlikte %5 kaydırır ama oranlarını (α) değiştirmez. Her kablo 1 mΩ’dur ve osiloskop ucu 1 MΩ ile yükler; kΩ’luk dirençlerin yanında ikisi de ihmal edilir.' },
      ...DEEP_BODE,
      { box: 'mistake', title: '“Köşede her zaman −3 dB olur” sanmak', text: '−3 dB ve −45° kuralı yalnız tek başına, öbür kutup ve sıfırlardan en az bir dekad uzaktaki bir kutup için geçerlidir. Yakında başka bir kutup ya da sıfır varsa onun katkısı da eklenir: aynı frekansta iki kutup köşede −6 dB ve −90° verir, zincirin −3 dB noktası ise köşenin altına, ≈ 0,64·f_c’ye kayar. Ölçtüğün −3 dB frekansını doğrudan 1/(2πRC) ile eşitlemeden önce kutup–sıfır yerleşimine bak.' },
      { recap: ['H(s) = Y(s)/X(s): empedanslarla gerilim bölücü kurulur; payın kökleri sıfır, paydanın kökleri kutup.', 'Sinüs kararlı hal: s = jω; genlik |H(jω)|, faz ∠H(jω).', 'Kutup: köşede −3 dB ve −45°, sonra −20 dB/dekad. Sıfır tam tersini yapar.', 'Bode eğrisi, logaritmik eksende kutup ve sıfır katkılarının toplamıdır; asimptotlar köşeden bir dekad uzakta çok iyi tutar.', 'Lag ağı: f_p = 1/2π(R1+R2)C, f_z = 1/2πR2C; en büyük gecikme √(f_p·f_z)’de, sin φ_max = (1 − α)/(1 + α).', 'Geri beslemede kararlılık Bode’dan okunur: |L| = 1’de PM = 180° + ∠L, ∠L = −180°’de GM = −20·log|L|; hedef çoğunlukla PM ≈ 45–60°, GM ≥ 6–10 dB.'] },
      {
        check: [
          { q: 'Bir sistemin kazancı 1 kHz’de −6 dB, 10 kHz’de −26 dB. Bu aralıkta kaç kutup etkin?', a: 'Bir dekadda 20 dB düşüş: tek kutup (−20 dB/dekad).' },
          { q: 'Lag ağında C’yi iki katına çıkarırsan f_p, f_z ve φ_max nasıl değişir?', a: 'f_p ve f_z ikisi de yarıya iner; oranları α değişmediği için φ_max aynı kalır, yalnız daha düşük frekansa kayar.' },
          { q: 'H(s) = (1 + s/1000)/(1 + s/100) için DC ve çok yüksek frekans kazancı kaç dB?', a: 'DC’de H = 1 → 0 dB. s → ∞’da H → 100/1000 = 0,1 → −20 dB.' },
          { q: 'Kutup köşesinde asimptot 0 dB derken gerçek kazanç kaç dB?', a: '≈ −3 dB, çünkü |1/(1 + j)| = 1/√2. Asimptotik çizimin en büyük hatası köşededir.' }, { q: '1 − s/ω_z (sağ yarı düzlem sıfırı) ile 1 + s/ω_z’nin Bode eğrilerini karşılaştır.', a: 'Genlikler aynıdır (köşeden sonra +20 dB/dekad, köşede +3 dB). Faz ise 1 + s/ω_z’de 0 → +90°, 1 − s/ω_z’de 0 → −90° gider: sağ yarı düzlem sıfırı fazı geriletir, sistem minimum fazlı değildir.' }, { q: 'Minimum fazlı bir döngü kazancının genliği kesim frekansı çevresinde geniş bir aralıkta −40 dB/dekad eğimle iniyor. Faz payı için ne beklersin?', a: 'Faz −180°’ye yakın olur, PM ≈ 0: döngü salınım sınırındadır. İyi sönümlü bir döngüde genlik, kesim frekansını yaklaşık −20 dB/dekad eğimle geçmelidir.' }
        ],
      },
    ],
  'l23-ikinci': [
      { h: 'Neden önemli?' },
      { box: 'life', text: 'Arabanın amortisörü eskiyince tümsekten sonra araç birkaç kez yaylanır: sönüm azalmış, sistem az sönümlü hale gelmiştir. Yeni amortisörle tek bir yumuşak hareketle oturur. Hoparlör konisi, sabit disk okuma kafası, rüzgârda sallanan bir köprü ve bu dersteki RLC devresi aynı denklemle anlatılır. Hepsinde mühendisin ayarladığı tek sayı sönüm oranı ζ’dır.' },
      { h: 'Standart biçim' },
      { formula: 'H(s) = ω₀² / (s² + 2ζω₀·s + ω₀²)', where: 'DC kazancı 1 olan ikinci derece alçak geçiren sistem. ω₀: doğal frekans, ζ: sönüm oranı. Seri RLC’de çıkış kondansatörden alınırsa ω₀ = 1/√(LC), ζ = (R/2)·√(C/L).' },
      {
        steps: [
          'Seri RLC, çıkış C üzerinde. Gerilim bölücü: H(s) = (1/sC) / (R + sL + 1/sC).',
          'Pay ve paydayı sC ile çarp: H(s) = 1 / (LC·s² + RC·s + 1).',
          'Pay ve paydayı LC’ye böl: H(s) = (1/LC) / (s² + (R/L)·s + 1/LC).',
          'Standart biçimle eşleştir: ω₀² = 1/(LC) → ω₀ = 1/√(LC); 2ζω₀ = R/L → ζ = R/(2Lω₀) = (R/2)·√(C/L).',
          'Buradaki R, akım yolundaki **tüm** dirençlerin toplamıdır: dış direnç, jeneratörün 50 Ω’u ve bobinin sargı direnci.',
        ],
      },
      { p: 'Seviye 15’te bu devrenin diferansiyel denklemini çözmüştük. Sistem bakışında tek bir soru sorulur: **kutuplar nerede?** Paydanın kökleri ikinci derece denklem formülünden s = −ζω₀ ± ω₀√(ζ² − 1) çıkar. ζ < 1 için kök içi negatiftir ve kutuplar karmaşık eşleniktir: s = −ζω₀ ± jω_d, ω_d = ω₀√(1 − ζ²) (sönümlü salınım frekansı). Orijine uzaklıkları ω₀, negatif gerçek eksenle yaptıkları açının kosinüsü ζ’dır.' },
      { table: { head: ['ζ aralığı', 'Ad', 'Kutuplar', 'Adım cevabı'], rows: [['ζ = 0', 'sönümsüz', '±jω₀ (sanal eksen)', 'sonsuza dek salınır'], ['0 < ζ < 1', 'az sönümlü', 'karmaşık eşlenik', 'aşar, sönen salınımla oturur'], ['ζ = 1', 'kritik sönümlü', 'çift katlı gerçek kök: −ω₀', 'aşmadan en hızlı oturur'], ['ζ > 1', 'aşırı sönümlü', 'iki ayrı gerçek kök', 'aşmaz, yavaş oturur']] } },
      { fig: poleFig, caption: 'Karmaşık eşlenik kutup çifti. ζ küçüldükçe kutuplar sanal eksene yaklaşır: hem salınım uzun sürer hem rezonans tepesi büyür.' },
      { h: 'Frekans bölgesi: rezonans tepesi' },
      { p: 'ω = ω₀’da paydadaki s² + ω₀² terimleri birbirini götürür (s² = −ω₀²) ve geriye j·2ζω₀² kalır. H(jω₀) = ω₀² / (j·2ζω₀²) = −j/(2ζ). Büyüklüğü 1/(2ζ) = Q, açısı −90°’dir. Bu, Seviye 16’da gördüğün seri rezonanstaki gerilim büyümesinin sistem dilindeki karşılığıdır.' },
      { formula: '|H(jω₀)| = 1 / (2ζ) = Q\nTepe (ζ < 0,707):   ω_r = ω₀·√(1 − 2ζ²),   M_r = 1 / (2ζ·√(1 − ζ²))', where: 'Doğal frekansta çıkış girişin Q katıdır ve 90° geridedir. Tam tepe ω₀’ın biraz altındadır.' },
      { fig: peakPlot, caption: 'ζ küçüldükçe tepe büyür. ζ = 0,707’de tepe tam kaybolur (Butterworth: en düz cevap); ω₀’dan sonra eğim −40 dB/dekad (iki kutup).' },
      { h: 'Zaman bölgesi: aşım' },
      {
        steps: [
          'Birim adımın dönüşümü 1/s’dir: Y(s) = H(s)/s. Kısmi kesirlere ayırıp ters dönüşüm alınca (ζ < 1): y(t) = 1 − e^(−ζω₀t)·[cos(ω_d·t) + (ζ/√(1 − ζ²))·sin(ω_d·t)].',
          'Türevi alınca kosinüs terimleri sadeleşir: dy/dt = (ω₀/√(1 − ζ²))·e^(−ζω₀t)·sin(ω_d·t). Bu, dürtü cevabı h(t)’dir (Ders 23.1’deki h = ds/dt).',
          'Türev ilk kez ω_d·t = π’de sıfır olur: ilk tepe anı t_p = π/ω_d.',
          'Bu anda cos π = −1, sin π = 0: y(t_p) = 1 + e^(−ζω₀·π/ω_d) = 1 + e^(−πζ/√(1 − ζ²)). Aşım oranı M_p ikinci terimdir ve yalnız ζ’ya bağlıdır.',
          'Zarf e^(−ζω₀t), %2’ye e^(−4) ≈ 0,018 ile iner: oturma süresi t_s ≈ 4/(ζω₀).',
        ],
      },
      { formula: 'M_p = e^(−πζ / √(1 − ζ²))        t_p = π / ω_d        t_s ≈ 4 / (ζω₀)', where: 'M_p: adım cevabının son değeri aşma oranı, t_p: ilk tepe zamanı, t_s: %2 oturma süresi.' },
      { fig: stepPlot, caption: 'Birim adım cevapları, aynı ω₀ ile. ζ = 0,1 uzun süre salınır; ζ = 0,707 hafifçe (%4,3) aşar; ζ = 1,5 hiç aşmaz ama son değere geç ulaşır.' },
      { table: { head: ['ζ', 'Q = 1/2ζ', 'Tepe M_r', 'Aşım M_p'], rows: [['0,1', '5', '5,03 (14 dB)', '%73'], [`${fmt(Z4, 3)} (bu devre)`, fmt(Q4, 2), `${fmt(MR4, 2)} (${fmt(20 * Math.log10(MR4), 1)} dB)`, `%${fmt(MP4 * 100, 0)}`], ['0,5', '1', '1,15 (1,2 dB)', '%16'], ['0,707', '0,707', 'yok', '%4,3'], ['1', '0,5', 'yok', 'yok']] } },
      { box: 'tip', text: 'İki tablo sütunu aynı bilgiyi taşır: frekans cevabında **tepe** gören mühendis, adım cevabında **aşım** bekler. Ses hoparlöründen uçak otopilotuna kadar ikinci derece gibi davranan her sistemde ζ ≈ 0,5–0,7 hedeflenir: hızlı ama az aşımlı.' },
      { p: 'Benzetme: salıncaktaki çocuğu bir kez itersin. Hava direnci azsa (küçük ζ) uzun süre sallanır; çamurlu suda olsaydı (büyük ζ) salınmadan yavaşça dibe inerdi. Benzetmenin bozulduğu yer: salıncak büyük açılarda doğrusal değildir (sin θ ≈ θ yaklaşımı bozulur), RLC devresi ise her genlikte aynı ζ ile davranır.' },
      { h: 'Çözümlü örnekler' },
      {
        example: {
          title: 'Örnek 1: ζ’dan aşım ve tepe anı',
          q: 'ζ = 0,3, f₀ = 100 Hz olan ikinci derece sistemin aşımını, ilk tepe anını ve doğal frekanstaki kazancını bul.',
          given: ['ζ = 0,3', 'f₀ = 100 Hz'],
          steps: [`ω₀ = 2π·100 ≈ ${fmt(E41_W0, 1)} rad/s; ω_d = ω₀·√(1 − 0,09) ≈ ${fmt(E41_WD, 1)} rad/s.`, `M_p = e^(−π·0,3/√0,91) ≈ ${fmt(E41_MP, 3)} → %${fmt(E41_MP * 100, 1)}.`, `t_p = π/ω_d ≈ ${fmt(E41_TP * 1000, 2)} ms.`, `|H(jω₀)| = 1/(2·0,3) ≈ ${fmt(1 / 0.6, 2)}; tepe M_r = 1/(2·0,3·√0,91) ≈ ${fmt(E41_MR, 2)}.`],
          result: `Aşım ≈ %${fmt(E41_MP * 100, 0)}, ilk tepe ≈ ${fmt(E41_TP * 1000, 1)} ms’de, kazanç ω₀’da ${fmt(1 / 0.6, 2)} (tepe ${fmt(E41_MR, 2)}).`,
          verify: [E41_MP, 0.3723, 0.001],
        },
      },
      {
        example: {
          title: 'Örnek 2: İstenen aşım için direnç seçmek',
          q: 'L = 0,5 H (sargı 10 Ω), C = 2 µF, 50 Ω iç dirençli jeneratör. Aşımın %10 olması için seri dış direnç kaç ohm olmalı?',
          given: ['M_p = 0,1', 'L = 0,5 H', 'C = 2 µF', 'R_iç = 50 + 10 Ω'],
          steps: ['M_p formülünü ζ için çöz: ln M_p = −πζ/√(1 − ζ²) → ζ = −ln M_p / √(π² + ln² M_p).', `ζ = 2,303/√(9,870 + 5,302) ≈ ${fmt(E42_Z, 3)}.`, `R_toplam = 2ζ·√(L/C) = 2·${fmt(E42_Z, 3)}·√(0,5/2·10⁻⁶) = 2·${fmt(E42_Z, 3)}·500 ≈ ${fmt(E42_RT, 0)} Ω.`, `Dış direnç: ${fmt(E42_RT, 0)} − 50 − 10 ≈ ${fmt(E42_R, 0)} Ω.`],
          result: `≈ ${fmt(E42_R, 0)} Ω (standart değerlerden 510 Ω ya da 560 Ω; 560 Ω biraz daha az aşım verir).`,
          verify: [mpOf(E42_Z), 0.1, 1e-6],
        },
      },
      {
        example: {
          title: 'Örnek 3: Uygulama devresinde R = 220 Ω',
          q: 'Uygulamadaki devrede (L = 1 H ve 10 Ω, C = 10 µF, jeneratör 50 Ω) dış direnç 220 Ω olsaydı ζ, aşım, ilk tepe anı ve oturma süresi ne olurdu? Giriş 0–5 V adım.',
          given: [`R_toplam = 220 + 50 + 10 = ${E43_RT} Ω`, `ω₀ = 1/√(LC) ≈ ${fmt(W04, 1)} rad/s`],
          steps: [`ζ = (${E43_RT}/2)·√(10⁻⁵) ≈ ${fmt(E43_Z, 3)}.`, `M_p = e^(−πζ/√(1 − ζ²)) ≈ ${fmt(E43_MP, 3)} → ilk tepe 5·(1 + ${fmt(E43_MP, 3)}) ≈ ${fmt(5 * (1 + E43_MP), 2)} V.`, `t_p = π/(ω₀√(1 − ζ²)) ≈ ${fmt(E43_TP * 1000, 1)} ms.`, `t_s ≈ 4/(ζω₀) ≈ ${fmt(E43_TS * 1000, 0)} ms.`],
          result: `ζ ≈ ${fmt(E43_Z, 2)}, aşım ≈ %${fmt(E43_MP * 100, 0)}, tepe ≈ ${fmt(E43_TP * 1000, 0)} ms’de, ≈ ${fmt(E43_TS * 1000, 0)} ms’de oturur. 5 Hz kare dalganın yarım periyodu 100 ms olduğundan her basamak tam oturur; simülasyonda da tepe bu değere çok yakın çıkar.`,
          verify: [5 * (1 + E43_MP), 6.06, 0.01],
        },
      },
      { h: 'Sık yapılan hatalar ve gerçek dünya' },
      { box: 'mistake', title: 'Gizli dirençleri unutmak', text: 'ζ’yı yalnız 100 Ω ile hesaplarsan ≈ 0,16 bulursun. Jeneratörün 50 Ω’u ve bobinin 10 Ω’u da aynı akım yolunda: R_toplam = 160 Ω.' },
      { box: 'mistake', title: 'Q ile M_r’yi eşit saymak', text: 'Q = 1/(2ζ), kazancın tam ω₀’daki değeridir. En büyük kazanç M_r ise biraz aşağıdaki ω_r’dedir ve Q’dan biraz büyüktür. ζ küçükken fark önemsizdir, ζ = 0,5’te Q = 1 iken M_r ≈ 1,15’tir.' },
      { box: 'mistake', title: 'Tepe ve aşım koşullarını karıştırmak', text: 'Adım cevabında aşım ζ < 1 için vardır; frekans cevabında tepe ancak ζ < 0,707 için görülür. 0,707 < ζ < 1 aralığında sistem az da olsa aşar ama frekans eğrisinde tepe yoktur.' },
      { box: 'note', title: 'Simülatör neyi modeller?', text: 'Bobin ideal bir endüktans ve ona seri sargı direnci (burada 10 Ω) olarak modellenir; çekirdek doyması, çekirdek kayıpları ve sargılar arası kapasite modellenmez. Gerçek 1 H’lik bir demir çekirdekli bobinde bu kayıplar ζ’yı yükseltir ve aşım hesaptan küçük çıkar. Kondansatör idealdir. Kare dalganın kenarı bir zaman adımında anında değişir. Her kablo 1 mΩ’dur, 160 Ω’un yanında ihmal edilir.' },
      ...DEEP_IKINCI,
      { box: 'mistake', title: 'ζ, Q ve rezonans tepesini karıştırmak', text: 'Q = 1/(2ζ) yalnız ikinci derece sistem için tanımlıdır; büyük Q küçük sönüm demektir. |H(jω₀)| = Q her ζ için doğrudur ama genlik eğrisinin tepesi ω₀’da değil ω_r = ω₀·√(1 − 2ζ²)’dedir ve yüksekliği M_r = 1/(2ζ·√(1 − ζ²))’dir. İkisi ancak ζ küçükken birbirine yaklaşır; ζ ≥ 0,707 (yani Q ≤ 0,707) iken genlik eğrisinde tepe hiç yoktur.' },
      { recap: ['Seri RLC (çıkış C): H(s) = 1/(LCs² + RCs + 1); ω₀ = 1/√(LC), ζ = (R/2)√(C/L), R tüm seri dirençlerin toplamı.', 'Kutuplar −ζω₀ ± jω_d; ζ’ya göre az, kritik, aşırı sönümlü davranış.', 'Frekans: |H(jω₀)| = Q = 1/(2ζ); tepe yalnız ζ < 0,707 için.', 'Zaman: M_p = e^(−πζ/√(1−ζ²)), t_p = π/ω_d, t_s ≈ 4/(ζω₀).', 'Tepe ve aşım aynı kutuplardan gelir; ζ ≈ 0,5–0,7 hızlı ve az aşımlı ayardır.', 'Ardışık tepelerin logaritmik azalması δ = 2πζ/√(1 − ζ²) ölçümden ζ’yı verir; ω_BW, t_r ve t_s ζ ve ω₀ ile belirlenir, ek kutup ve sıfırlar bu formülleri bozar.'] },
      {
        check: [
          { q: 'L’yi 4 katına çıkarırsan (C ve R aynı) ω₀ ve ζ nasıl değişir?', a: 'ω₀ = 1/√(LC) yarıya iner; ζ = (R/2)√(C/L) de yarıya iner. Sistem hem yavaşlar hem daha çok aşar.' },
          { q: 'Kritik sönüm için R_toplam neye eşit olmalı?', a: 'ζ = 1 → R_toplam = 2·√(L/C).' },
          { q: 'Aşımı %20 ölçülen bir sistemin ζ’sı yaklaşık kaç?', a: 'ζ = −ln 0,2/√(π² + ln² 0,2) ≈ 0,46.' },
          { q: 'Kutuplar s = −50 ± j400 rad/s. Oturma süresi yaklaşık ne kadar?', a: 't_s ≈ 4/(ζω₀) = 4/50 = 80 ms; ζω₀ kutbun gerçek kısmının büyüklüğüdür.' }, { q: 'Osiloskopta ardışık iki tepenin son değere göre aşımlarının oranı 1,65 ölçülüyor. ζ yaklaşık kaçtır?', a: 'δ = ln 1,65 ≈ 0,50 → ζ = δ/√(4π² + δ²) ≈ 0,080. Çok az sönümlü bir sistem; Q ≈ 6,3.' }, { q: 'ζ = 0,5 ve ω₀ = 1000 rad/s olan bir sistemin −3 dB bant genişliği nedir?', a: 'ω_BW = ω₀·√(1 − 0,5 + √(0,25 − 1 + 2)) = ω₀·√(0,5 + √1,25) ≈ 1,27·ω₀ ≈ 1270 rad/s (≈ 202 Hz).' }
        ],
      },
    ],
  'l23-ornekleme': [
      { h: 'Neden önemli?' },
      { p: 'Telefonundaki mikrofon, bir drone’un ivmeölçeri, bir dijital osiloskop: hepsi sürekli bir sinyali belirli aralıklarla ölçüp sayılara çevirir. Örnekleme hızı yanlış seçilirse ölçülen sayılar tutarlı ve “makul” görünür ama yanlıştır. Örneğin pervaneden gelen hızlı titreşim, yavaş bir sallanma gibi görünüp uçuş denetleyicisini yanıltabilir. Bu hatayı sonradan fark etmek de düzeltmek de olanaksızdır; tek çare doğru tasarımdır.' },
      { h: 'Sürekli sinyalden diziye' },
      { p: 'Mikrodenetleyici bir sinyali sürekli izleyemez; T_s aralıklarla ölçer: x[n] = x(n·T_s). Saniyedeki örnek sayısı **örnekleme frekansı** f_s = 1/T_s’dir. Soru şu: bu sayı dizisinden asıl sinyal eksiksiz geri kurulabilir mi?' },
      { formula: 'Örnekleme teoremi (Nyquist–Shannon):   f_s > 2·f_max', where: 'En yüksek frekans bileşeni f_max olan sinyal, bundan iki kattan hızlı örneklenirse bilgi kaybı olmaz. f_s/2’ye **Nyquist frekansı** denir.' },
      { p: 'Koşul sağlanmazsa örnekler, daha düşük frekanslı **başka** bir sinüsün örnekleriyle birebir aynı olur. Örnek dizisine bakarak ikisini ayırt etmek olanaksızdır; yüksek frekans, düşük frekansın kılığına girer: **örtüşme** (aliasing).' },
      { fig: aliasPlot, caption: '90 Hz’lik sinüs 100 Hz’de örnekleniyor (noktalar). Aynı noktalardan 10 Hz’lik bir sinüs de geçer: sistem 10 Hz “görür”.' },
      { h: 'Örtüşme formülünün türetilmesi' },
      {
        steps: [
          'f frekanslı sinüsün örnekleri: x[n] = sin(2π·f·n·T_s).',
          'f yerine f + k·f_s koy (k tam sayı): sin(2π·f·n·T_s + 2π·k·n), çünkü f_s·T_s = 1. k·n tam sayı olduğundan 2π·k·n eklemek sinüsü değiştirmez: örnekler **aynıdır**.',
          'f yerine f_s − f koy: sin(2π·n − 2π·f·n·T_s) = −sin(2π·f·n·T_s). Örnekler yalnız işaret değiştirir (faz 180° kayar); frekans yine f görünür.',
          'Demek ki f, f_s − f, f + f_s, 2f_s − f, … aynı örnek dizisini üretir. Bunların arasında 0 … f_s/2 aralığına düşen yalnız bir tane vardır; ölçüm ona “katlanır”.',
        ],
      },
      { formula: 'f_görünen = | f − k·f_s |      (k: f’ye en yakın f_s katını veren tam sayı)', where: 'Sonuç her zaman 0 … f_s/2 aralığına “katlanır”. f_s = 100 Hz için: 60 Hz → 40 Hz, 90 Hz → 10 Hz, 110 Hz → 10 Hz, 130 Hz → 30 Hz.' },
      { fig: foldPlot, caption: 'Frekans katlanması: gerçek frekans arttıkça görünen frekans 0 ile f_s/2 arasında zikzak çizer.' },
      { table: { head: ['Gerçek f', 'Nyquist’e (50 Hz) göre', 'Görünen f (f_s = 100 Hz)', 'Sonuç'], rows: ALIAS_ROWS } },
      { p: 'Teorem neden tam olarak “2 kat” der? Her sinüsün bir “ikizi” f_s − f’dedir. f < f_s/2 ise ikizi f_s/2’nin üstüne düşer ve iki frekans ayrılabilir; ikisi tam f_s/2’de buluşur. Sinyaldeki her bileşen Nyquist frekansının altındaysa hiçbir bileşen bir başkasının ikizi olamaz ve dizi tek anlamlıdır.' },
      { h: 'Uygulama programı frekansı nasıl ölçüyor?' },
      { p: 'Program her örneği bir öncekiyle karşılaştırır: önceki örnek 512’nin altında, yenisi 512 ya da üstündeyse sinyal orta seviyeyi **yukarı doğru** geçmiştir. Her periyotta tam bir yukarı geçiş olduğundan 1 saniyedeki geçiş sayısı frekansı Hz cinsinden verir; çözünürlük ±1 Hz’dir. Önemli nokta: program sinyalin kendisini değil **örnek dizisini** sayar. Örtüşme varsa örnek dizisi görünen frekansta salındığı için sayaç da onu yazar.' },
      { h: 'Çözüm' },
      { p: 'Örtüşme bir kez oluştuktan sonra sayısal işlemle **giderilemez**: bilgi örnekleme anında kaybolmuştur. Bu yüzden ya f_s yükseltilir ya da ADC’den **önce** analog bir alçak geçiren (örtüşme önleyici) süzgeçle f_s/2’nin üstü bastırılır. Uygulamada süzgeç ideal olmadığından f_s, f_max’ın tam 2 katı seçilemez. Basit (düşük dereceli) süzgeçle çalışan ölçüm sistemlerinde f_s genellikle f_max’ın 5–10 katıdır; çok dik ve pahalı süzgeç kullanılırsa oran 2’ye yaklaştırılabilir: ses CD’si 20 kHz için 44,1 kHz ile yalnız ≈ 2,2 kat örnekler, aradaki 2 kHz’lik geçiş bandı keskin bir süzgeç ister.' },
      { fig: adcFig, caption: 'Doğru sıra: önce analog süzgeç, sonra ADC. Süzgeç ADC’den sonra konursa örtüşmüş bileşen gerçek bir sinyalden ayırt edilemez.' },
      { box: 'tip', text: 'Filmlerde hızlanan araba tekerleğinin geriye dönüyor görünmesi aynı olaydır: kamera saniyede 24 kare “örnekler”, jantın dönüş frekansı Nyquist sınırını aşınca görünen dönüş yavaşlar ya da ters döner. Benzetmenin sınırı: tekerlekte yön bilgisi de vardır (dönüş ters görünebilir); tek bir sinüs örneğinde ise “ters yön” yalnız 180°’lik bir faz kayması olarak görünür.' },
      { h: 'Çözümlü örnekler' },
      {
        example: {
          title: 'Örnek 1: Görünen frekansı bul',
          q: 'f_s = 1 kHz ile örneklenen bir sistemde 1,3 kHz, 2,2 kHz ve 700 Hz’lik sinüsler hangi frekansta görünür?',
          given: ['f_s = 1 kHz', 'Nyquist = 500 Hz'],
          steps: [`1300 Hz: en yakın f_s katı 1000 → |1300 − 1000| = ${E51[0]} Hz.`, `2200 Hz: en yakın kat 2000 → |2200 − 2000| = ${E51[1]} Hz.`, `700 Hz: en yakın kat 1000 → |700 − 1000| = ${E51[2]} Hz.`],
          result: `${E51[0]} Hz, ${E51[1]} Hz ve ${E51[2]} Hz. 1,3 kHz ile 700 Hz aynı örnek dizisini (faz farkıyla) verir: ikisi birbirinin ikizidir.`,
          verify: [E51[0] + E51[1] + E51[2], 800, 1e-9],
        },
      },
      {
        example: {
          title: 'Örnek 2: Tek kutuplu süzgeç yeter mi?',
          q: 'f_s = 100 Hz’de 10 Hz’lik bir sinyal ölçüyorsun; girişte 1 V tepe 90 Hz parazit var. ADC’den önce kesim frekansı 10 Hz olan RC süzgeç koyarsan parazit ne kadar kalır, sinyalin kendisi ne kadar zayıflar?',
          given: ['f_c = 10 Hz', 'parazit 90 Hz, 1 V', 'sinyal 10 Hz'],
          steps: [`90 Hz’de |H| = 1/√(1 + 9²) ≈ ${fmt(E52_H90, 3)} → ${sf(dB(E52_H90), 1)} dB. Parazit ≈ ${fmt(E52_H90, 2)} V tepe kalır ve 10 Hz’e örtüşür.`, `10 Hz’de |H| = 1/√2 ≈ ${fmt(E52_H10, 3)}: istenen sinyal de %${fmt((1 - E52_H10) * 100, 0)} zayıflar.`, 'Kesimi düşürmek paraziti daha çok bastırır ama sinyali de bozar; tek kutup yalnız 20 dB/dekad eğim verir.'],
          result: `Parazit yalnız ≈ ${fmt(1 / E52_H90, 1)} kat azalır, sinyal de zayıflar. Asıl çare f_s’yi yükseltmek (ör. 1 kHz: Nyquist 500 Hz) ya da daha dik, çok kutuplu süzgeç kullanmaktır.`,
          verify: [E52_H90, 1 / Math.sqrt(82), 1e-9],
        },
      },
      {
        example: {
          title: 'Örnek 3: Uygulama kodunda Ts = 20',
          q: 'Uygulama programında `const int Ts = 20;` yazılırsa f_s ve Nyquist frekansı ne olur? Jeneratör 10 Hz ve 40 Hz’deyken seri monitörde hangi f değerlerini beklersin?',
          given: ['T_s = 20 ms'],
          steps: ['f_s = 1000/20 = 50 Hz → Nyquist 25 Hz.', '10 Hz < 25 Hz: doğru görünür, program ≈ 10 yazar (periyot başına 5 örnek).', `40 Hz > 25 Hz: |40 − 50| = ${E53} Hz görünür.`],
          result: `Seri monitörde iki durumda da f ≈ ${E53} görürsün: 40 Hz, 10 Hz’in ikizi olur. Uygulamadaki 90 Hz’lik durumla aynı olay, yalnız sayılar farklı.`,
          verify: [E53, 10, 1e-9],
        },
      },
      { h: 'Sık yapılan hatalar ve gerçek dünya' },
      { box: 'mistake', title: 'Tam 2 katı yeterli sanmak', text: 'f_s = 2·f’de periyot başına tam 2 örnek düşer; örnekler sıfır geçişlerine denk gelirse sinyal hiç görünmez. Koşul kesin eşitsizliktir ve pratikte bol pay bırakılır.' },
      { box: 'mistake', title: 'Örtüşmeyi yazılımda süzmeye çalışmak', text: 'Örneklemeden sonra 90 Hz’lik parazit artık 10 Hz’lik bir sinüstür. Sayısal süzgeç onu gerçek 10 Hz’den ayıramaz. Örtüşme önleyici süzgeç **analog** olmalı ve ADC’den **önce** gelmelidir.' },
      { box: 'mistake', title: 'Sinyali ADC aralığının dışına taşırmak', text: 'Uno’nun ADC’si 0–5 V ölçer. Ortası 0 V olan bir sinüsün eksi yarısı 0 okunur ve dalga kırpılır; kırpılmış dalga yeni harmonikler üretir. Bu yüzden jeneratöre 2,5 V DC kayma verildi.' },
      { box: 'warn', text: 'Gerçek Arduino Uno’da tek analogRead ≈ 0,1 ms (≈ 104 µs) sürer (en çok ≈ 9,6 kHz örnekleme) ve Serial.print çağrıları da zaman alır. Bu programda zamanlama millis() ile yapıldığından T_s tam sayı milisaniyedir; jeneratör 0,5–4,5 V arasında salındığı için ADC aralığının (0–5 V) içinde kalır.' },
      { box: 'note', title: 'Simülatör neyi modeller?', text: 'Jeneratör gürültüsüz, ideal bir sinüs üretir; gerçek bir ölçümde gürültü ve şebeke paraziti de örtüşerek düşük frekansa katlanır. Bu derste yalnız programın kendi zamanlamasına (millis) dayanılır; analogRead’in süresi ve ADC’nin örnekle-tut devresinin ayrıntıları için simülatöre güvenme, gerçek kartın veri sayfasına bak.' },
      ...DEEP_ORNEKLEME,
      { box: 'tip', title: 'Fiziksel anlamı: örnekleme bir “bakma” işlemidir', text: 'Örnekleme, sinyale yalnız T_s aralıklarla bakmaktır; iki bakış arasında ne olduğunu ADC bilemez. f frekanslı sinüs ile f_s kadar uzaktaki sinüs, bakış anlarında aynı değerleri aldığı için ayırt edilemez. Filmlerde dönen tekerleğin yavaş ya da geriye dönüyor görünmesi (vagon tekerleği etkisi) aynı olaydır: kamera saniyede belirli sayıda kare çeker ve tekerlek parmaklarının geçişini örtüştürür.' },
      { recap: ['Örnekleme: x[n] = x(nT_s), f_s = 1/T_s; Nyquist frekansı f_s/2.', 'Teorem: f_s > 2·f_max ise sinyal örneklerinden eksiksiz geri kurulur.', 'f, f + k·f_s ve k·f_s − f aynı örnek dizisini verir; görünen frekans |f − k·f_s|, 0…f_s/2 aralığına katlanır.', 'Program sinyali değil örnek dizisini ölçer; örtüşme varsa yanlış ama tutarlı sonuç yazar.', 'Çare: f_s’yi artır ya da ADC’den önce analog alçak geçiren süzgeç kullan; sonradan düzeltilemez.', 'Örnekleme spektrumu f_s aralıklarla kopyalar; ideal geri kurma sinc interpolasyonudur, gerçek DAC (ZOH) sinc düşüşü yapar; N bitlik ADC’de SNR ≈ 6,02N + 1,76 dB ve aşırı örnekleme hem gürültüyü hem süzgeç derecesini düşürür.'] },
      {
        check: [
          { q: 'f_s = 8 kHz olan bir telefon hattında 5 kHz’lik ton hangi frekansta duyulur?', a: '|5 − 8| = 3 kHz. 5 kHz, Nyquist frekansının (4 kHz) 1 kHz üstünde; 1 kHz altına katlanır.' },
          { q: 'Bir ivmeölçer 1 kHz’de örnekleniyor ve motor titreşimi 1,02 kHz. Veride ne görürsün?', a: '|1020 − 1000| = 20 Hz’lik yavaş bir salınım. Gerçekte olmayan bu yavaş hareket denetleyiciyi yanıltabilir.' },
          { q: 'Uygulama programında Ts = 5 yazarsan 90 Hz doğru ölçülür mü? Pay yeterli mi?', a: 'f_s = 200 Hz, Nyquist 100 Hz > 90 Hz: teorem sağlanır, ama periyot başına yalnız ≈ 2,2 örnek düşer. Pay çok dar; daha küçük Ts daha güvenlidir.' },
          { q: 'Ses CD’si neden 40 kHz değil 44,1 kHz kullanır?', a: '20 kHz ile 22,05 kHz arasındaki boşluk, analog örtüşme önleyici süzgecin geçiş bandından durdurma bandına inebilmesi için pay bırakır.' }, { q: '12 bitlik ideal bir ADC’nin tam ölçekli sinüs için kuantalama SNR’si yaklaşık kaçtır?', a: '6,02 · 12 + 1,76 ≈ 74 dB.' }, { q: 'Sıfırıncı derece tutuculu bir DAC, f_s/2’deki bir sinüsü ne kadar zayıflatır?', a: '|sin(π/2)/(π/2)| = 2/π ≈ 0,637 → ≈ −3,9 dB. Bu sinc düşüşü sayısal ön düzeltmeyle ya da daha yüksek f_s ile küçültülür.' }
        ],
      },
    ],
};
