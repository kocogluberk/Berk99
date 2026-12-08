// Seviye 23 — Lineer Sistem Teorisi: sinyaller ve sistemler (üniversite)
// DZD sistem, dürtü/adım cevabı ve konvolüsyon; Fourier serisi; transfer fonksiyonu, kutup–sıfır ve Bode;
// ikinci derece sistem (ζ, aşım, rezonans tepesi); örnekleme teoremi ve örtüşme.
import { lab, first, scopePP, plot, sketch, sym, byLabel, lastNum, codeOf, noError, ARROW_DEF } from './kit.js';
import { phaseDeg } from './l16.js';

const GEN_R = 50; // Ω — sinyal jeneratörünün çıkış direnci
const fmt = (v, d = 2) => v.toFixed(d).replace('.', ',');
const fgen = (x) => first(x, 'funcgen');
const scope = (x) => first(x, 'scope');
const pp = (x, ch) => scopePP(x, scope(x), ch) ?? 0;
const range = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n));

/** Osiloskop belleğindeki (3 ekran) en yüksek değer */
function scopeMax(x, ch) {
  const buf = x.sim.states.get(scope(x)?.id)?.buf;
  if (!buf?.length) return 0;
  let hi = -Infinity;
  for (const s of buf) if (s[ch] != null && s[ch] > hi) hi = s[ch];
  return Number.isFinite(hi) ? hi : 0;
}
/** Multimetre (AC, RMS) okuması */
const vac = (x) => {
  const m = first(x, 'multimeter');
  return m ? x.sim.result?.comp.get(m.id)?.reading?.value ?? 0 : 0;
};

// ------------------------------------------------------------------ 23.1: RC, R = 1 kΩ (+50 Ω), C = 100 µF
const R1 = 1000;
const C1 = 100e-6;
const TAU1 = (R1 + GEN_R) * C1; // 0,105 s
const A1 = 5; // V — darbe yüksekliği
const D1 = 0.01; // s — darbe genişliği (1 Hz, %1)
const SLOPE1 = A1 / TAU1; // V/s — adım cevabının başlangıç eğimi
const PK1 = A1 * (1 - Math.exp(-D1 / TAU1)); // darbe sonundaki tam değer
const pulse = (x) => {
  const p = fgen(x).props;
  const width = (p.duty ?? 50) / 100 / p.freq;
  const high = p.offset + p.amplitude;
  const low = p.offset - p.amplitude;
  const tau = (byLabel(x, 'R').props.resistance + GEN_R) * byLabel(x, 'C').props.capacitance * 1e-6;
  return { width, high, low, area: (high - low) * width, peak: (high - low) * (1 - Math.exp(-width / tau)), square: p.waveform === 'square' };
};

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

// ------------------------------------------------------------------ 23.2: seri RLC bant geçiren (harmonik seçici)
const L2 = 0.1;
const RL2 = 1;
const C2 = 1e-6;
const R2 = 10;
const RT2 = R2 + GEN_R + RL2;
const F02 = 1 / (2 * Math.PI * Math.sqrt(L2 * C2));
const F2SET = Math.round(F02 * 10) / 10; // 503,3 Hz
const Q2 = Math.sqrt(L2 / C2) / RT2;
const A2 = 5;
const K2 = R2 / RT2;
const VS2 = (A2 / Math.SQRT2) * K2; // sinüste V_R (RMS)
const VSQ2 = VS2 * (4 / Math.PI);
const VTR2 = VS2 * (8 / Math.PI ** 2);
const onF0 = (x, n = 1) => Math.abs(fgen(x).props.freq * n - F02) / F02 <= 0.03;
const sameTank = (x) => byLabel(x, 'L').props.inductance === L2 * 1000 && byLabel(x, 'C').props.capacitance === C2 * 1e6 && byLabel(x, 'R').props.resistance === R2;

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

// ------------------------------------------------------------------ 23.3: gecikme (lag) ağı — bir kutup, bir sıfır
const RA3 = 9000;
const RB3 = 1000;
const C3 = 1e-6;
const lagOf = (x) => {
  const ra = byLabel(x, 'R1').props.resistance;
  const rb = byLabel(x, 'R2').props.resistance;
  const c = byLabel(x, 'C').props.capacitance * 1e-6;
  const fp = 1 / (2 * Math.PI * (ra + rb) * c);
  const fz = 1 / (2 * Math.PI * rb * c);
  const f = fgen(x).props.freq;
  return { fp, fz, f, k: rb / (ra + rb), mag: Math.hypot(1, f / fz) / Math.hypot(1, f / fp), ph: ((Math.atan(f / fz) - Math.atan(f / fp)) * 180) / Math.PI };
};
const FP3 = 1 / (2 * Math.PI * (RA3 + RB3) * C3);
const FZ3 = 1 / (2 * Math.PI * RB3 * C3);
const FM3 = Math.sqrt(FP3 * FZ3);
const PHM3 = (Math.asin((1 - RB3 / (RA3 + RB3)) / (1 + RB3 / (RA3 + RB3))) * 180) / Math.PI;
const ratio3 = (x) => (pp(x, 1) > 0 ? pp(x, 2) / pp(x, 1) : 0);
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

// ------------------------------------------------------------------ 23.4: RLC alçak geçiren (çıkış: kondansatör)
const L4 = 1;
const RL4 = 10;
const C4 = 10e-6;
const R4 = 100;
const sys2 = (x) => {
  const rt = byLabel(x, 'R').props.resistance + GEN_R + byLabel(x, 'L').props.resistance;
  const l = byLabel(x, 'L').props.inductance * 1e-3;
  const c = byLabel(x, 'C').props.capacitance * 1e-6;
  const zeta = (rt / 2) * Math.sqrt(c / l);
  return { zeta, f0: 1 / (2 * Math.PI * Math.sqrt(l * c)) };
};
const Z4 = ((R4 + GEN_R + RL4) / 2) * Math.sqrt(C4 / L4);
const Q4 = 1 / (2 * Z4);
const F04 = 1 / (2 * Math.PI * Math.sqrt(L4 * C4));
const F4SET = Math.round(F04 * 10) / 10; // 50,3 Hz
const MP4 = Math.exp((-Math.PI * Z4) / Math.sqrt(1 - Z4 * Z4));
const RBW4 = Math.SQRT2 * Math.sqrt(L4 / C4) - GEN_R - RL4; // ζ = 1/√2 için R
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

// ------------------------------------------------------------------ 23.5: örnekleme (Arduino ADC)
const SAMPLE_CODE = `// Örnekleme: A0'daki sinüsü Ts aralıkla ölç, 1 saniyelik pencerede frekansını tahmin et
const int Ts = 10;          // örnekleme periyodu (ms)  →  fs = 1000 / Ts
unsigned long sonraki = 0;
unsigned long pencere = 0;
int onceki = 0;
int gecis = 0;              // orta seviyeyi yukarı doğru geçiş sayısı

void setup() {
  Serial.begin(9600);
}

void loop() {
  unsigned long simdi = millis();
  if (simdi >= sonraki) {
    sonraki = sonraki + Ts;
    int x = analogRead(A0);                 // örnek x[n]
    if (onceki < 512 && x >= 512) gecis++;  // bir periyot daha
    onceki = x;
  }
  if (simdi - pencere >= 1000) {            // her 1 s'de bir rapor
    pencere = pencere + 1000;
    Serial.print("fs=");
    Serial.print(1000 / Ts);
    Serial.print(" f=");
    Serial.println(gecis);
    gecis = 0;
  }
}
`;
const SAMPLE_SOL = SAMPLE_CODE.replace('const int Ts = 10;', 'const int Ts = 2; ');
const fsOf = (x) => lastNum(x, /fs=(\d+)/);
const fMeas = (x) => lastNum(x, /f=(\d+)\s*$/);
const tsOf = (x) => {
  const m = codeOf(x).match(/const\s+int\s+Ts\s*=\s*(\d+)/);
  return m ? parseInt(m[1], 10) : 0;
};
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
const E11_TAU = 0.01; // s
const E11_A = 3; // V adım
const E11 = E11_A * (1 - Math.exp(-2)); // t = 2τ'daki çıkış
const E11_NUM = (() => {
  // konvolüsyon integralini sayısal (dikdörtgen) toplamla hesapla: y(2τ) = Σ x·h(t − λ)·Δλ
  const n = 20000;
  const t = 2 * E11_TAU;
  const d = t / n;
  let s = 0;
  for (let k = 0; k < n; k++) s += E11_A * (1 / E11_TAU) * Math.exp(-(t - (k + 0.5) * d) / E11_TAU) * d;
  return s;
})();
const E12_TAU = 2200 * 10e-6; // 22 ms
const E12_APX = (3 * 0.002) / E12_TAU;
const E12_EX = 3 * (1 - Math.exp(-0.002 / E12_TAU));
const E13_T4 = TAU1 * Math.log(5); // 5 V adımda 4 V'a ulaşma süresi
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
const att2 = (n) => 1 / Math.hypot(1, Q2 * (n - 1 / n)); // |H(nf₀)| / |H(f₀)|
const E23 = (1 / 3) * att2(3); // çıkışta 3. harmonik / temel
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

export const L23 = [
  // ------------------------------------------------------------------ 23.1
  {
    id: 'l23-lti',
    level: 23,
    title: '23.1 Doğrusal zamanla değişmez sistem: dürtü ve adım cevabı',
    tagline: 'Bir sistemi tek bir fonksiyonla tanı: h(t)',
    duration: '35 dk',
    parts: ['Sinyal jeneratörü (dar darbe)', 'Direnç (1 kΩ)', 'Kondansatör (100 µF)', 'Osiloskop'],
    goals: ['Doğrusallık (toplamsallık + ölçekleme) ve zamanla değişmezlik özelliklerini tanımlamak', 'Dürtü cevabı h(t) ile adım cevabı s(t) arasındaki türev–integral ilişkisini kullanmak', 'Dar bir darbenin cevabını “alan × h(t)” ile kestirip osiloskopta doğrulamak', 'Konvolüsyon integralinin nereden geldiğini açıklamak'],
    theory: [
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
      { recap: ['DZD sistem: ölçekleme + toplamsallık + zamanla değişmezlik; sabit R, L, C devreleri bu sınıftadır.', 'Konvolüsyon, girişi dar darbelere bölüp her birinin kaydırılmış h cevabını toplamaktan doğar: y = x ∗ h.', 'Zamanda konvolüsyon, s bölgesinde çarpımdır: Y(s) = H(s)·X(s).', 'RC için h(t) = (1/τ)e^(−t/τ), s(t) = 1 − e^(−t/τ); h = ds/dt.', 'Δ ≪ τ olan darbenin cevabı ≈ alan × h(t); yaklaşımın hatası kabaca Δ/(2τ).'] },
      {
        check: [
          { q: 'Bir sistemin girişini 3 µs geciktirdiğinde çıkışın biçimi de değişiyor. Sistem hangi özelliği sağlamıyor?', a: 'Zamanla değişmezliği. DZD sistemde gecikmiş giriş yalnız aynı miktarda gecikmiş çıkış verir; biçim değişmez.' },
          { q: 'τ = 1 ms olan RC devresine 1 µs’lik darbe mi, 1 ms’lik darbe mi dürtü sayılır?', a: '1 µs’lik darbe. Δ/τ = 0,001 olduğundan cevap neredeyse tam alan × h(t) olur; 1 ms’lik darbede Δ = τ ve yaklaşım belirgin biçimde bozulur.' },
          { q: 'Adım cevabı s(t) = 2·(1 − e^(−t/0,5)) olan sistemin dürtü cevabı nedir?', a: 'h(t) = ds/dt = 2 · (1/0,5)·e^(−t/0,5) = 4·e^(−2t) (t ≥ 0).' },
          { q: 'Bir yükselteç küçük girişlerde ölçekleme sınamasını geçiyor, büyük girişlerde geçemiyor. Neden?', a: 'Büyük girişte çıkış besleme gerilimine dayanır (doyum). Sistem yalnız belli bir çalışma aralığında doğrusaldır.' },
        ],
      },
    ],
    setup() {
      const L = lab();
      const g = L.add('funcgen', { waveform: 'square', freq: 1, amplitude: 2.5, offset: 2.5, duty: 1 }, -11, 0, 1);
      const r = L.add('resistor', { resistance: R1 }, -4, -4);
      const c = L.add('capacitor', { capacitance: C1 * 1e6, kind: 'film' }, 3, 0, 1);
      const sc = L.add('scope', { timeDiv: 0.1, vDiv1: 2, vDiv2: 0.2 }, 4, 8);
      r.label = 'R';
      c.label = 'C';
      L.wire(L.T(g, 'Çıkış'), L.T(r, 0), 'red');
      L.wire(L.T(r, 1), L.T(c, 0), 'orange');
      L.wire(L.T(c, 1), L.T(g, 'GND'), 'black');
      L.wire(L.T(sc, 'CH1'), L.T(g, 'Çıkış'), 'yellow');
      L.wire(L.T(sc, 'CH2'), L.T(c, 0), 'blue');
      L.wire(L.T(sc, 'GND'), L.T(g, 'GND'), 'black');
      L.note('Giriş x(t): 5 V × 10 ms darbe (CH1) · Çıkış y(t): v_C (CH2)', 0, -8);
      return L.c;
    },
    setupText: 'Jeneratör saniyede bir kez **5 V yüksekliğinde, 10 ms genişliğinde** darbe üretiyor (kare, 1 Hz, görev oranı %1, genlik 2,5 V + kayma 2,5 V). Sistem: **R = 1 kΩ**, **C = 100 µF** alçak geçiren; çıkış kondansatör gerilimi (CH2). Jeneratörün 50 Ω çıkış direnci R’ye eklenir.',
    steps: [
      { kind: 'calc', text: 'Sistemin zaman sabiti τ = R_toplam·C kaç **ms**? (R_toplam = 1050 Ω)', unit: 'ms', answer: TAU1 * 1000, tol: 0.02, why: `1050 Ω × 100 µF = ${fmt(TAU1 * 1000, 0)} ms. Darbe genişliği (10 ms) bunun onda birinden kısa: “dürtü” sayılabilir.` },
      { kind: 'calc', text: '5 V’luk **adım** uygulansaydı çıkışın t = 0⁺’daki eğimi kaç **V/s** olurdu? (5 V · h(0⁺) = 5/τ)', unit: 'V/s', answer: SLOPE1, tol: 0.03, why: `s(t) = 5·(1 − e^(−t/τ)) → ds/dt|₀ = 5/τ = 5 / 0,105 ≈ ${fmt(SLOPE1, 1)} V/s. Bu, 5 V ile ölçeklenmiş dürtü cevabının başlangıç değeridir.` },
      { kind: 'calc', text: 'Dürtü yaklaşımıyla darbe cevabının tepe değeri (alan × h(0⁺) = 5 V · 10 ms / τ) kaç **V**?', unit: 'V', answer: (A1 * D1) / TAU1, tol: 0.03, why: `0,05 V·s / 0,105 s ≈ ${fmt((A1 * D1) / TAU1, 3)} V. Aynı sayı: “başlangıç eğimi × darbe süresi” = ${fmt(SLOPE1, 1)} × 0,01.` },
      { kind: 'measure', text: 'Simülasyonu çalıştır, osiloskopu seç. CH2’deki darbe cevabının **tepe değeri** (tepe-tepe) kaç volt?', unit: 'V', answer: (x) => pp(x, 2), tol: 0.05, abs: 0.02, why: `Tam değer 5·(1 − e^(−10/105)) = ${fmt(PK1, 3)} V; dürtü yaklaşımı ≈ %5 fazla verdi çünkü Δ/τ ≈ 0,1 sıfır değil. Darbeden sonra çıkış e^(−t/τ) ile söner: ekranda gördüğün eğri h(t)’nin ta kendisi.` },
      { text: '**Ölçekleme sınaması:** darbe genişliğini değiştirmeden yüksekliğini **10 V** yap (genlik 5 V, DC kayma 5 V). Çıkış tepe değeri tam 2 katına çıkmalı.', hint: 'Jeneratörü seç: Genlik = 5 V, DC kayma = 5 V (alt seviye 0 V kalmalı). Görev oranı %1 kalsın.', check: (x) => { const p = pulse(x); return p.square && Math.abs(p.high - 10) <= 0.2 && Math.abs(p.low) <= 0.1 && Math.abs(p.width - D1) <= 1e-4 && Math.abs(pp(x, 2) - 2 * PK1) <= 0.08 * 2 * PK1; }, why: `Tepe ≈ ${fmt(2 * PK1, 2)} V: girişi a ile çarpmak çıkışı da a ile çarptı. Bir diyot ya da doyuma giren yükselteç bu sınamayı geçemez.` },
      { text: '**Alan sınaması:** darbeyi **2,5 V × 20 ms** yap (genlik 1,25 V, kayma 1,25 V, görev oranı %2). Alan yine 0,05 V·s; tepe değeri ilk ölçtüğüne yakın kalmalı.', hint: 'Genlik = 1,25 V, DC kayma = 1,25 V, Görev oranı = %2. Değişiklikten sonra osiloskopta bir tam periyot (1 s) bekle.', check: (x) => { const p = pulse(x); return p.square && p.width >= 0.019 && Math.abs(p.low) <= 0.1 && Math.abs(p.area - A1 * D1) <= 0.03 * A1 * D1 && Math.abs(pp(x, 2) - PK1) <= 0.1 * PK1; }, why: `Tepe ≈ ${fmt(2.5 * (1 - Math.exp(-0.02 / TAU1)), 2)} V: yükseklik yarıya indi, süre iki katına çıktı, cevap neredeyse aynı kaldı. Δ ≪ τ olduğu sürece sistemi uyaran şey darbenin alanıdır.` },
      { kind: 'predict', text: 'Görev oranını %50 yaparsan (0,5 s boyunca 5 V) CH2’de ne görürsün?', options: ['Yine küçük bir sivri darbe', '1 − e^(−t/τ) biçiminde yükselip 5 V’a oturan adım cevabı', 'Girişle aynı kare dalga', 'Sabit 2,5 V'], answer: 1, why: 'Uzun darbe artık dürtü değil adımdır; adım cevabı dürtü cevabının integralidir: s(t) = ∫h. 5τ ≈ 0,5 s sonra çıkış 5 V’a oturur.' },
    ],
    quiz: [
      { q: 'Bir sistemin dürtü cevabı h(t) = 20·e^(−20t) (t ≥ 0). Zaman sabiti?', options: ['20 s', '50 ms', '5 ms', '0,2 s'], answer: 1, explain: 'h(t) = (1/τ)e^(−t/τ) → 1/τ = 20 s⁻¹ → τ = 50 ms.' },
      { q: 'Hangisi doğrusal **değildir**?', options: ['y = 3x', 'y = dx/dt', 'y = x²', 'y = ∫x dt'], answer: 2, explain: 'x → 2x için y 4 katına çıkar: ölçekleme sağlanmaz.' },
      { q: 'Adım cevabı s(t) biliniyorsa dürtü cevabı nasıl bulunur?', options: ['s(t)’nin integrali', 's(t)’nin türevi', '1/s(t)', 's(t)·t'], answer: 1, explain: 'δ(t) = du/dt ve sistem DZD olduğundan h(t) = ds/dt.' },
      { q: 'Zaman bölgesindeki konvolüsyon s bölgesinde neye karşılık gelir?', options: ['Toplama', 'Çarpma', 'Türev', 'Bölme'], answer: 1, explain: 'y = x ∗ h  ⇄  Y(s) = H(s)·X(s).' },
    ],
    summary: ['DZD sistem: ölçekleme + toplamsallık + zamanla değişmezlik.', 'Dürtü cevabı h(t) sistemi tümüyle tanımlar: y = x ∗ h, Y(s) = H(s)X(s).', 'Adım cevabı s(t) = ∫h dt; h(t) = ds/dt. RC için h = (1/τ)e^(−t/τ).', 'Δ ≪ τ olan darbe dürtü gibi davranır: cevap ≈ alan × h(t).'],
  },

  // ------------------------------------------------------------------ 23.2
  {
    id: 'l23-fourier',
    level: 23,
    title: '23.2 Fourier serisi: periyodik sinyalin harmonikleri',
    tagline: 'Kare dalganın içindeki sinüsü süz',
    duration: '40 dk',
    parts: ['Sinyal jeneratörü (sinüs / kare / üçgen)', 'Bobin (100 mH)', 'Kondansatör (1 µF)', 'Direnç (10 Ω)', 'Multimetre (AC)', 'Osiloskop'],
    goals: ['Periyodik bir sinyali harmoniklerin toplamı olarak yazmak', 'Kare ve üçgen dalganın temel bileşen genliklerini (4A/π, 8A/π²) hesaplamak', 'Dar bantlı bir süzgeçle temel bileşeni ayırıp ölçmek', 'Simetrinin hangi harmonikleri yok ettiğini açıklamak'],
    theory: [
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
      { table: { head: ['Dalga (tepe A, ortalama 0)', 'n. harmonik genliği', 'Hangi n?', 'Temel bileşen'], rows: [['Kare (%50)', '4A / (nπ)', 'yalnız tek n', '**1,273·A**'], ['Üçgen', '8A / (n²π²)', 'yalnız tek n', '**0,811·A**'], ['Testere', '2A / (nπ)', 'tüm n', '0,637·A'], ['Kare, görev oranı D', '(4A / nπ)·|sin(nπD)|', 'nD tam sayı olmayanlar', '—']] } },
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
      { recap: ['Periyodik sinyal = DC + f₀’ın tam katlarındaki sinüsler; katsayılar diklik sayesinde tek tek bulunur.', 'Kare: 4A/(nπ), yalnız tek n. Üçgen: 8A/(n²π²). Temel bileşenler 1,27A ve 0,81A.', 'Simetri harmonikleri yok eder; sinyal ne kadar yumuşaksa spektrumu o kadar hızlı söner.', 'DZD sistem her harmoniği H(jnω₀) ile ayrı çarpar; yüksek Q’lu bant geçiren tek harmoniği seçer.', 'Parseval: güç, harmonik güçlerinin toplamıdır; kare dalgada %81 temel bileşende.'] },
      {
        check: [
          { q: 'Ortalaması 2 V olan bir kare dalganın a₀ katsayısı nedir?', a: 'a₀ = 2 V. a₀ sinyalin bir periyottaki ortalamasıdır (DC bileşen).' },
          { q: '1 kHz testere dişi dalganın 2 kHz’de bileşeni var mı?', a: 'Evet. Testerede yarım dalga simetrisi yoktur, tüm harmonikler bulunur: c₂ = 2A/(2π) = A/π.' },
          { q: 'Kare dalgayı daha çok terimle toplarsan kenardaki taşma kaybolur mu?', a: 'Hayır. Gibbs taşması sıçramanın ≈ %9’unda kalır; yalnız süreksizliğe doğru daralır.' },
          { q: 'Q değeri 5’ten 50’ye çıkarılırsa 3. harmonik bastırması nasıl değişir?', a: 'Bastırma ≈ Q·(3 − 1/3) olduğundan yaklaşık 10 kat artar (≈ 14 kattan ≈ 133 kata).' },
          { q: 'Bir sinyalin harmonikleri 1/n² ile azalıyor. Sinyalde sıçrama var mı?', a: 'Büyük olasılıkla yok: sıçrama 1/n’lik azalma üretir. 1/n² sürekli ama köşeli bir sinyale (üçgen gibi) işaret eder.' },
        ],
      },
    ],
    setup() {
      const L = lab();
      const g = L.add('funcgen', { waveform: 'sine', freq: F2SET, amplitude: A2, offset: 0 }, -12, 0, 1);
      const ind = L.add('inductor', { inductance: L2 * 1000, resistance: RL2 }, -6, -4);
      const c = L.add('capacitor', { capacitance: C2 * 1e6, kind: 'film', ratedVoltage: 100 }, -1, -4);
      const r = L.add('resistor', { resistance: R2 }, 4, 0, 1);
      const sc = L.add('scope', { timeDiv: 0.001, vDiv1: 5, vDiv2: 1 }, 2, 8);
      const m = L.add('multimeter', { mode: 'vac' }, 10, 0);
      ind.label = 'L';
      c.label = 'C';
      r.label = 'R';
      m.label = 'V_R (RMS)';
      L.wire(L.T(g, 'Çıkış'), L.T(ind, 0), 'red');
      L.wire(L.T(ind, 1), L.T(c, 0), 'orange');
      L.wire(L.T(c, 1), L.T(r, 0), 'orange');
      L.wire(L.T(r, 1), L.T(g, 'GND'), 'black');
      L.wire(L.T(sc, 'CH1'), L.T(g, 'Çıkış'), 'yellow');
      L.wire(L.T(sc, 'CH2'), L.T(r, 0), 'blue');
      L.wire(L.T(sc, 'GND'), L.T(g, 'GND'), 'black');
      L.wire(L.T(m, 0), L.T(r, 0), 'blue');
      L.wire(L.T(m, 1), L.T(r, 1), 'black');
      L.note(`Bant geçiren süzgeç: f₀ ≈ ${fmt(F02, 1)} Hz, Q ≈ ${fmt(Q2, 1)} · çıkış v_R (CH2)`, 0, -9);
      return L.c;
    },
    setupText: `**L = 100 mH** (1 Ω), **C = 1 µF**, **R = 10 Ω** seri bağlı: f₀ ≈ ${fmt(F02, 1)} Hz’e akortlu dar bir bant geçiren süzgeç. Jeneratör tam bu frekansta **5 V tepe sinüs** veriyor. Multimetre R üzerindeki RMS gerilimi ölçüyor; CH1 jeneratör ucunu, CH2 süzgeç çıkışını gösteriyor.`,
    steps: [
      { kind: 'calc', text: 'Rezonansta L ile C birbirini götürür; devre 61 Ω’luk bölücüye iner. 5 V tepe **sinüs** için V_R (RMS) kaç volt?', unit: 'V', answer: VS2, tol: 0.03, why: `(5/√2) × 10/61 ≈ ${fmt(VS2, 3)} V. Bu ölçüm süzgecin f₀’daki kazancını “kalibre eder”: genliği bilinen sinüs → bilinen çıkış.` },
      { kind: 'measure', text: 'Multimetredeki V_R (RMS) kaç volt?', unit: 'V', answer: (x) => vac(x), tol: 0.03, abs: 0.01, why: `≈ ${fmt(VS2, 2)} V. CH2’de temiz bir sinüs var; CH1’in (jeneratör ucu) küçüldüğüne dikkat et: rezonansta devre 50 Ω’luk kaynağı ağır yükler.` },
      { kind: 'calc', text: 'Jeneratör ±5 V **kare** dalgaya çevrilirse temel bileşenin tepe genliği 4A/π kaç volt?', unit: 'V', answer: (4 * A2) / Math.PI, tol: 0.02, why: `4 × 5 / π ≈ ${fmt((4 * A2) / Math.PI)} V: kare dalganın tepesi 5 V iken içindeki temel sinüsün tepesi 6,37 V.` },
      { text: 'Jeneratörün dalga biçimini **Kare** yap (frekans ve genlik aynı kalsın).', hint: 'Jeneratörü seç → Dalga: Kare. Görev oranı %50.', check: (x) => { const p = fgen(x).props; const k = vac(x) / VS2; return p.waveform === 'square' && (p.duty ?? 50) === 50 && onF0(x) && Math.abs(p.amplitude - A2) <= 0.05 && sameTank(x) && k >= 1.2 && k <= 1.33; }, why: 'CH1 artık kare, ama CH2 hâlâ (neredeyse) sinüs: süzgeç yalnız temel bileşeni geçiriyor. Multimetre değeri 4/π ≈ 1,27 katına çıktı.' },
      { kind: 'measure', text: 'Kare dalgada V_R (RMS) kaç volt?', unit: 'V', answer: (x) => vac(x), tol: 0.03, abs: 0.01, why: `Beklenen: ${fmt(VS2, 3)} × 4/π ≈ ${fmt(VSQ2, 3)} V. Oran 1,27: Fourier katsayısı ölçümle doğrulandı.` },
      { text: 'Şimdi dalga biçimini **Üçgen** yap ve V_R’nin sinüstekinin **8/π² ≈ 0,81** katına düştüğünü gör.', hint: 'Dalga: Üçgen. Beklenen V_R ≈ 0,47 V.', check: (x) => { const p = fgen(x).props; const k = vac(x) / VS2; return p.waveform === 'triangle' && onF0(x) && Math.abs(p.amplitude - A2) <= 0.05 && sameTank(x) && k >= 0.77 && k <= 0.85; }, why: `≈ ${fmt(VTR2, 2)} V. Üçgen, sinüse kareden çok daha yakındır: temel bileşeni tepe değerinin %81’i, harmonikleri 1/n² ile hızla söner.` },
      { text: 'Dalgayı yeniden **Kare** yap ve frekansı **f₀/2 ≈ 251,6 Hz**’e indir. Süzgeç artık 2. harmoniğe akortlu: çıkış ne oluyor?', hint: 'Dalga: Kare (%50), Frekans: 251,6 Hz. V_R’nin 0,16 V’un altına düşmesini bekle.', check: (x) => { const p = fgen(x).props; return p.waveform === 'square' && (p.duty ?? 50) === 50 && onF0(x, 2) && Math.abs(p.amplitude - A2) <= 0.05 && sameTank(x) && vac(x) < 0.16; }, why: '%50 kare dalgada **çift harmonik yoktur**: süzgecin geçirdiği frekansta (2f) bileşen bulunmadığı için çıkış çöktü. Kalan ≈ 0,11 V, komşu 1. ve 3. harmoniklerin süzgeç eteğinden sızıntısıdır.' },
    ],
    quiz: [
      { q: '±10 V, 1 kHz kare dalganın 3. harmoniği hangi frekansta ve hangi genlikte?', options: ['3 kHz, 4,24 V', '3 kHz, 12,7 V', '2 kHz, 6,37 V', '3 kHz, 3,33 V'], answer: 0, explain: '4·10/(3π) ≈ 4,24 V; frekans 3·f₀.' },
      { q: 'Üçgen dalganın harmonikleri kareninkinden neden daha hızlı azalır?', options: ['Genliği küçüktür', 'Süreksizliği yoktur, yalnız köşesi vardır (1/n²)', 'Frekansı düşüktür', 'DC bileşeni vardır'], answer: 1, explain: 'Sinyal ne kadar yumuşaksa spektrumu o kadar hızlı düşer: sıçrama 1/n, köşe 1/n².' },
      { q: 'Görev oranı %25 olan kare dalgada hangi harmonik **yoktur**?', options: ['2.', '3.', '4.', '5.'], answer: 2, explain: 'cₙ ∝ |sin(nπD)|; n = 4 için sin(π) = 0. %25’te 2. harmonik vardır (bu devrede f₀/2’de V_R yeniden yükselir).' },
      { q: '±A kare dalganın gücünün ne kadarı temel bileşendedir?', options: ['%50', '%64', '%81', '%100'], answer: 2, explain: '((4/π)/√2)² = 8/π² ≈ 0,81.' },
    ],
    summary: ['Periyodik sinyal = DC + f₀’ın tam katlarındaki sinüsler (harmonikler).', 'Kare: 4A/(nπ), yalnız tek n. Üçgen: 8A/(n²π²). Temel bileşenler 1,27A ve 0,81A.', 'DZD sistem her harmoniği H(jnω₀) ile ayrı ayrı çarpar; dar bantlı süzgeç tek harmoniği seçer.', 'Yarım dalga simetrisi çift harmonikleri yok eder; yumuşak sinyalin spektrumu hızlı söner.'],
  },

  // ------------------------------------------------------------------ 23.3
  {
    id: 'l23-bode',
    level: 23,
    title: '23.3 Transfer fonksiyonu, kutup–sıfır ve Bode çizimi',
    tagline: 'Bir kutup, bir sıfır: eğriyi asimptotlarla çiz',
    duration: '40 dk',
    parts: ['Sinyal jeneratörü (sinüs)', 'Direnç ×2 (9 kΩ, 1 kΩ)', 'Kondansatör (1 µF)', 'Osiloskop'],
    goals: ['Bir devrenin H(s) = V_ç(s)/V_g(s) transfer fonksiyonunu yazmak', 'Kutup ve sıfır frekanslarını bulup Bode genlik/faz eğrisini asimptotlarla çizmek', 'Kutupta −3 dB ve −20 dB/dekad eğimi, sıfırın eğimi geri aldığını ölçmek', 'En büyük faz gecikmesinin frekansını ve değerini hesaplamak'],
    theory: [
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
      { recap: ['H(s) = Y(s)/X(s): empedanslarla gerilim bölücü kurulur; payın kökleri sıfır, paydanın kökleri kutup.', 'Sinüs kararlı hal: s = jω; genlik |H(jω)|, faz ∠H(jω).', 'Kutup: köşede −3 dB ve −45°, sonra −20 dB/dekad. Sıfır tam tersini yapar.', 'Bode eğrisi, logaritmik eksende kutup ve sıfır katkılarının toplamıdır; asimptotlar köşeden bir dekad uzakta çok iyi tutar.', 'Lag ağı: f_p = 1/2π(R1+R2)C, f_z = 1/2πR2C; en büyük gecikme √(f_p·f_z)’de, sin φ_max = (1 − α)/(1 + α).'] },
      {
        check: [
          { q: 'Bir sistemin kazancı 1 kHz’de −6 dB, 10 kHz’de −26 dB. Bu aralıkta kaç kutup etkin?', a: 'Bir dekadda 20 dB düşüş: tek kutup (−20 dB/dekad).' },
          { q: 'Lag ağında C’yi iki katına çıkarırsan f_p, f_z ve φ_max nasıl değişir?', a: 'f_p ve f_z ikisi de yarıya iner; oranları α değişmediği için φ_max aynı kalır, yalnız daha düşük frekansa kayar.' },
          { q: 'H(s) = (1 + s/1000)/(1 + s/100) için DC ve çok yüksek frekans kazancı kaç dB?', a: 'DC’de H = 1 → 0 dB. s → ∞’da H → 100/1000 = 0,1 → −20 dB.' },
          { q: 'Kutup köşesinde asimptot 0 dB derken gerçek kazanç kaç dB?', a: '≈ −3 dB, çünkü |1/(1 + j)| = 1/√2. Asimptotik çizimin en büyük hatası köşededir.' },
        ],
      },
    ],
    setup() {
      const L = lab();
      const g = L.add('funcgen', { waveform: 'sine', freq: 1000, amplitude: 5, offset: 0 }, -12, 0, 1);
      const r1 = L.add('resistor', { resistance: RA3 }, -5, -4);
      const r2 = L.add('resistor', { resistance: RB3 }, 2, -1, 1);
      const c = L.add('capacitor', { capacitance: C3 * 1e6, kind: 'film' }, 2, 4, 1);
      const sc = L.add('scope', { timeDiv: 0.01, vDiv1: 2, vDiv2: 2 }, 9, 6);
      r1.label = 'R1';
      r2.label = 'R2';
      c.label = 'C';
      L.wire(L.T(g, 'Çıkış'), L.T(r1, 0), 'red');
      L.wire(L.T(r1, 1), L.T(r2, 0), 'orange');
      L.wire(L.T(r2, 1), L.T(c, 0), 'orange');
      L.wire(L.T(c, 1), L.T(g, 'GND'), 'black');
      L.wire(L.T(sc, 'CH1'), L.T(g, 'Çıkış'), 'yellow');
      L.wire(L.T(sc, 'CH2'), L.T(r2, 0), 'blue');
      L.wire(L.T(sc, 'GND'), L.T(g, 'GND'), 'black');
      L.note('Giriş v_g: jeneratör ucu (CH1) · Çıkış v_ç: R2 + C kolu (CH2)', 0, -9);
      return L.c;
    },
    setupText: '**R1 = 9 kΩ**, ardından toprağa **R2 = 1 kΩ + C = 1 µF** seri kolu. Giriş, jeneratörün ucundaki gerilimdir (CH1); çıkış R1–R2 düğümünden alınır (CH2). Jeneratör 1 kHz, 5 V tepe sinüs veriyor. Kazanç = CH2 tepe-tepe / CH1 tepe-tepe.',
    steps: [
      { kind: 'calc', text: 'Kutup frekansı f_p = 1 / (2π·(R1 + R2)·C) kaç **Hz**?', unit: 'Hz', answer: FP3, tol: 0.02, why: `1 / (2π × 10 kΩ × 1 µF) ≈ ${fmt(FP3)} Hz.` },
      { kind: 'calc', text: 'Sıfır frekansı f_z = 1 / (2π·R2·C) kaç **Hz**?', unit: 'Hz', answer: FZ3, tol: 0.02, why: `1 / (2π × 1 kΩ × 1 µF) ≈ ${fmt(FZ3, 1)} Hz: kutbun tam 10 katı (bir dekad). Aradaki −20 dB/dekad eğim toplam 20 dB düşürür.` },
      { kind: 'measure', text: '1 kHz’de kazancı ölç: CH2 tepe-tepe / CH1 tepe-tepe oranı kaç?', unit: '', answer: (x) => ratio3(x), tol: 0.05, abs: 0.004, why: 'f ≫ f_z: kondansatör kısa devre gibidir, devre R2/(R1+R2) = 0,1 bölücüsüne iner → 20·log 0,1 = **−20 dB**. Sıfır olmasaydı (R2 = 0) 1 kHz’de kazanç ≈ 0,018 (−35 dB) olur ve düşmeye devam ederdi.' },
      { text: 'Jeneratör frekansını **kutup frekansına** getir ve kazancın ≈ 0,71’e (**−3 dB**) düştüğünü gör.', hint: `f ≈ ${fmt(FP3, 1)} Hz. Osiloskopta birkaç periyot görmek için Zaman/bölme’yi 20 ms yapabilirsin.`, check: (x) => { const s = lagOf(x); const k = ratio3(x); return fgen(x).props.waveform === 'sine' && Math.abs(s.f / s.fp - 1) <= 0.06 && Math.abs(s.k - 0.1) < 0.005 && k >= 0.67 && k <= 0.75; }, why: 'Kutupta |1/(1 + j)| = 1/√2. Sıfır 10 kat uzakta olduğundan burada etkisi yalnızca +%0,5’tir.' },
      { text: 'Şimdi frekansı, faz gecikmesinin **en büyük** olduğu noktaya getir: f_m = √(f_p·f_z).', hint: `√(${fmt(FP3, 1)} × ${fmt(FZ3, 0)}) ≈ ${fmt(FM3, 1)} Hz.`, check: (x) => { const s = lagOf(x); const ph = phaseDeg(x, scope(x), s.f); return fgen(x).props.waveform === 'sine' && Math.abs(s.k - 0.1) < 0.005 && s.ph <= -54 && ph != null && ph <= -52; }, why: 'Logaritmik eksende iki köşenin tam ortası. Burada kutbun gecikmesi (−72,5°) ile sıfırın ilerletmesi (+17,5°) arasındaki fark en büyüktür.' },
      { kind: 'measure', text: 'Bu frekansta CH2, CH1’den kaç **derece** geride?', unit: '°', answer: (x) => -(phaseDeg(x, scope(x), fgen(x).props.freq) ?? 0), tol: 0.05, abs: 2, why: `φ = Δt·360°/T ≈ ${fmt(PHM3, 1)}°: arcsin(0,9/1,1). Kazanç burada √α ≈ 0,316 (−10 dB), yani düz iki bölgenin tam ortası.` },
      { text: 'Sıfırı kaydır: **R2**’yi değiştirerek yüksek frekans kazancını **−6 dB** (0,5) yap, sonra frekansı yeniden **1 kHz**’e alıp ölçümle doğrula.', hint: 'R2/(R1 + R2) = 0,5 → R2 = R1 = 9 kΩ. Frekans: 1000 Hz.', check: (x) => { const s = lagOf(x); const k = ratio3(x); return s.k >= 0.47 && s.k <= 0.53 && s.f >= 500 && k >= 0.46 && k <= 0.55; }, why: 'R2 büyüyünce sıfır aşağı kaydı (f_z ≈ 17,7 Hz) ve kutba yaklaştı (f_p ≈ 8,8 Hz): eğim bölgesi daraldı, toplam düşüş 20 dB’den 6 dB’ye indi, en büyük faz gecikmesi de 19,5°’ye geriledi.' },
    ],
    quiz: [
      { q: 'H(s) = 10 / (1 + s/100). ω = 1000 rad/s’de kazanç yaklaşık kaç dB?', options: ['20 dB', '0 dB', '−20 dB', '17 dB'], answer: 1, explain: 'DC’de 20 dB; kutuptan bir dekad sonra 20 dB düşer → 0 dB.' },
      { q: 'Bir sıfırın Bode genlik eğrisine etkisi?', options: ['Köşeden sonra −20 dB/dekad', 'Köşeden sonra +20 dB/dekad', 'Sabit +3 dB', 'Etkisi yok'], answer: 1, explain: '|1 + jω/ω_z| köşeden sonra ω ile orantılı büyür.' },
      { q: 'Gecikme ağında R2 = 0 yapılırsa?', options: ['Sıfır sonsuza gider: basit RC alçak geçiren kalır', 'Kutup kaybolur', 'Kazanç her frekansta 1 olur', 'Sistem kararsızlaşır'], answer: 0, explain: 'H(s) = 1/(1 + sR1C): tek kutup, yüksek frekansta faz −90°’ye gider.' },
      { q: 'Kutupları s = −2 ve s = +1 olan sistem?', options: ['Kararlı', 'Kararsız', 'Kritik kararlı', 'Bilinemez'], answer: 1, explain: 'Sağ yarı düzlemdeki kutup e^(+t) ile büyüyen terim üretir.' },
    ],
    summary: ['H(s) = Y(s)/X(s): payın kökleri sıfır, paydanın kökleri kutup.', 'Sinüs kararlı hal: s = jω; genlik |H(jω)|, faz ∠H(jω).', 'Kutup: köşede −3 dB/−45°, sonra −20 dB/dekad. Sıfır: tersini yapar.', 'Lag ağı: f_p = 1/2π(R1+R2)C, f_z = 1/2πR2C; en büyük faz gecikmesi √(f_p·f_z)’de.'],
  },

  // ------------------------------------------------------------------ 23.4
  {
    id: 'l23-ikinci',
    level: 23,
    title: '23.4 İkinci derece sistem: sönüm oranı, aşım ve rezonans tepesi',
    tagline: 'Aynı ζ, iki görünüm: zaman ve frekans',
    duration: '40 dk',
    parts: ['Sinyal jeneratörü (sinüs / kare)', 'Direnç (100 Ω)', 'Bobin (1 H)', 'Kondansatör (10 µF)', 'Osiloskop'],
    goals: ['İkinci derece sistemi standart biçimde (ω₀, ζ) yazmak', '|H(jω₀)| = Q = 1/(2ζ) bağıntısını ölçümle doğrulamak', 'Adım cevabındaki aşımı ζ’dan hesaplayıp ölçmek', 'Frekans cevabındaki tepe ile zaman cevabındaki aşımın aynı kutuplardan geldiğini göstermek'],
    theory: [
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
      { recap: ['Seri RLC (çıkış C): H(s) = 1/(LCs² + RCs + 1); ω₀ = 1/√(LC), ζ = (R/2)√(C/L), R tüm seri dirençlerin toplamı.', 'Kutuplar −ζω₀ ± jω_d; ζ’ya göre az, kritik, aşırı sönümlü davranış.', 'Frekans: |H(jω₀)| = Q = 1/(2ζ); tepe yalnız ζ < 0,707 için.', 'Zaman: M_p = e^(−πζ/√(1−ζ²)), t_p = π/ω_d, t_s ≈ 4/(ζω₀).', 'Tepe ve aşım aynı kutuplardan gelir; ζ ≈ 0,5–0,7 hızlı ve az aşımlı ayardır.'] },
      {
        check: [
          { q: 'L’yi 4 katına çıkarırsan (C ve R aynı) ω₀ ve ζ nasıl değişir?', a: 'ω₀ = 1/√(LC) yarıya iner; ζ = (R/2)√(C/L) de yarıya iner. Sistem hem yavaşlar hem daha çok aşar.' },
          { q: 'Kritik sönüm için R_toplam neye eşit olmalı?', a: 'ζ = 1 → R_toplam = 2·√(L/C).' },
          { q: 'Aşımı %20 ölçülen bir sistemin ζ’sı yaklaşık kaç?', a: 'ζ = −ln 0,2/√(π² + ln² 0,2) ≈ 0,46.' },
          { q: 'Kutuplar s = −50 ± j400 rad/s. Oturma süresi yaklaşık ne kadar?', a: 't_s ≈ 4/(ζω₀) = 4/50 = 80 ms; ζω₀ kutbun gerçek kısmının büyüklüğüdür.' },
        ],
      },
    ],
    setup() {
      const L = lab();
      const g = L.add('funcgen', { waveform: 'sine', freq: F4SET, amplitude: 2.5, offset: 2.5 }, -12, 0, 1);
      const r = L.add('resistor', { resistance: R4 }, -6, -4);
      const ind = L.add('inductor', { inductance: L4 * 1000, resistance: RL4 }, -1, -4);
      const c = L.add('capacitor', { capacitance: C4 * 1e6, kind: 'film', ratedVoltage: 100 }, 4, 0, 1);
      const sc = L.add('scope', { timeDiv: 0.01, vDiv1: 2, vDiv2: 2 }, 3, 8);
      r.label = 'R';
      ind.label = 'L';
      c.label = 'C';
      L.wire(L.T(g, 'Çıkış'), L.T(r, 0), 'red');
      L.wire(L.T(r, 1), L.T(ind, 0), 'orange');
      L.wire(L.T(ind, 1), L.T(c, 0), 'orange');
      L.wire(L.T(c, 1), L.T(g, 'GND'), 'black');
      L.wire(L.T(sc, 'CH1'), L.T(g, 'Çıkış'), 'yellow');
      L.wire(L.T(sc, 'CH2'), L.T(c, 0), 'blue');
      L.wire(L.T(sc, 'GND'), L.T(g, 'GND'), 'black');
      L.note(`Çıkış: v_C (CH2) · f₀ ≈ ${fmt(F04, 1)} Hz · R_toplam = R + 50 + 10 Ω`, 0, -9);
      return L.c;
    },
    setupText: `Seri **R = 100 Ω**, **L = 1 H** (sargı 10 Ω), **C = 10 µF**; çıkış kondansatör gerilimi (CH2). Jeneratör doğal frekansta (f₀ ≈ ${fmt(F04, 1)} Hz) **0–5 V** arasında salınan sinüs veriyor (genlik 2,5 V, kayma 2,5 V): girişin tepe-tepe değeri 5 V. Jeneratörün iç direnci dahil R_toplam = 160 Ω.`,
    steps: [
      { kind: 'calc', text: 'Sönüm oranı ζ = (R_toplam / 2)·√(C/L) kaç? (R_toplam = 160 Ω)', unit: '', answer: Z4, tol: 0.03, why: `80 × √(10⁻⁵) ≈ ${fmt(Z4, 3)}: az sönümlü. Kutuplar s ≈ −80 ± j306 rad/s.` },
      { kind: 'calc', text: 'Doğal frekansta |H| = Q = 1/(2ζ). Giriş 5 V tepe-tepe ise v_C kaç volt **tepe-tepe** olur?', unit: 'V', answer: 5 * Q4, tol: 0.03, why: `Q = ${fmt(Q4, 3)} → 5 × ${fmt(Q4, 3)} ≈ ${fmt(5 * Q4)} V. Çıkış girişten büyük! (DC kayma H(0) = 1 ile aynen geçer: v_C, 2,5 V çevresinde salınır.)` },
      { kind: 'measure', text: 'Osiloskopta CH2’nin tepe-tepe değeri kaç volt?', unit: 'V', answer: (x) => pp(x, 2), tol: 0.04, abs: 0.1, why: `≈ ${fmt(5 * Q4, 1)} V: pasif bir devre “kazanç” veriyor. Enerji L ile C arasında gidip gelirken biriktiği için kondansatör gerilimi kaynağı aşar (Seviye 16’daki gerilim büyümesi).` },
      { text: 'Aynı sisteme şimdi zaman bölgesinde bak: jeneratörü **Kare**, **5 Hz** yap (genlik ve kayma kalsın: 0–5 V adımlar).', hint: 'Dalga: Kare, Frekans: 5 Hz. Osiloskopta Zaman/bölme’yi 20 ms yaparsan aşımı rahat görürsün.', check: (x) => { const p = fgen(x).props; return p.waveform === 'square' && p.freq >= 1 && p.freq <= 6 && Math.abs(p.amplitude - 2.5) <= 0.05 && Math.abs(p.offset - 2.5) <= 0.05 && scopeMax(x, 2) > 5.6; }, why: 'Her yükselen kenardan sonra v_C 5 V’u aşıp sönen bir salınımla oturuyor: frekans cevabındaki tepenin zaman bölgesindeki karşılığı.' },
      { kind: 'calc', text: 'Aşım M_p = e^(−πζ/√(1−ζ²)) yüzde kaç?', unit: '%', answer: MP4 * 100, tol: 0.04, why: `ζ = ${fmt(Z4, 3)} → M_p ≈ %${fmt(MP4 * 100, 1)}: ilk tepe 5 × (1 + ${fmt(MP4, 3)}) ≈ ${fmt(5 * (1 + MP4))} V olmalı.` },
      { kind: 'measure', text: 'CH2’nin ulaştığı **en yüksek** değer (ilk tepe) kaç volt?', unit: 'V', answer: (x) => scopeMax(x, 2), tol: 0.03, abs: 0.1, why: `≈ ${fmt(5 * (1 + MP4), 1)} V. Tek bir sayı (ζ) hem rezonans kazancını (Q ≈ 2) hem aşımı (%44) doğru verdi.` },
      { text: '**R**’yi değiştirerek ζ = 0,707 (**Butterworth**) yap: aşım %5’in altına inmeli.', hint: `R_toplam = √2·√(L/C) ≈ 447 Ω → R ≈ ${Math.round(RBW4)} Ω (390 Ω standart değeri de olur).`, check: (x) => fgen(x).props.waveform === 'square' && Math.abs(sys2(x).zeta - Math.SQRT1_2) <= 0.04 && scopeMax(x, 2) < 5.4 && scopeMax(x, 2) > 4.9, why: 'İlk tepe ≈ 5,2 V (%4,3). Bu ζ’da frekans cevabında tepe yoktur ve |H(jω₀)| = 1/√2: ω₀ aynı zamanda −3 dB kesim frekansıdır. Aşımsız değil ama en hızlı “neredeyse aşımsız” ayardır.' },
    ],
    quiz: [
      { q: 'ζ = 0,05 olan sistemin doğal frekanstaki kazancı?', options: ['0,05', '5', '10', '20'], answer: 2, explain: 'Q = 1/(2ζ) = 10 (20 dB).' },
      { q: 'İkinci derece alçak geçirenin ω ≫ ω₀ bölgesindeki eğimi?', options: ['−20 dB/dekad', '−40 dB/dekad', '−60 dB/dekad', '0'], answer: 1, explain: 'İki kutup: her biri −20 dB/dekad.' },
      { q: 'Frekans cevabında tepe hangi koşulda görülür?', options: ['ζ < 1', 'ζ < 0,707', 'ζ > 1', 'Her zaman'], answer: 1, explain: 'ω_r = ω₀√(1 − 2ζ²) gerçek olmalı → ζ < 1/√2. (Adım cevabında aşım ise ζ < 1 için vardır.)' },
      { q: 'Kutuplar sanal eksene yaklaşırsa?', options: ['Sistem hızlanır ve aşım azalır', 'Salınım daha yavaş söner, tepe ve aşım büyür', 'DC kazancı artar', 'Doğal frekans sıfırlanır'], answer: 1, explain: 'Gerçek kısım −ζω₀ küçülür: zarf e^(−ζω₀t) yavaş söner.' },
    ],
    summary: ['Standart biçim: H(s) = ω₀²/(s² + 2ζω₀s + ω₀²); kutuplar −ζω₀ ± jω_d.', 'Frekans: |H(jω₀)| = Q = 1/(2ζ); tepe yalnız ζ < 0,707 için.', 'Zaman: aşım M_p = e^(−πζ/√(1−ζ²)); yalnız ζ’ya bağlı.', 'ζ = 0,707: en düz frekans cevabı, %4,3 aşım, ω₀ = −3 dB noktası.'],
  },

  // ------------------------------------------------------------------ 23.5
  {
    id: 'l23-ornekleme',
    level: 23,
    title: '23.5 Örnekleme teoremi ve örtüşme (aliasing)',
    tagline: '90 Hz’lik sinyal neden 10 Hz görünür?',
    duration: '35 dk',
    parts: ['Arduino Uno (ADC)', 'Sinyal jeneratörü (sinüs)', 'Seri monitör'],
    goals: ['Örnekleme frekansı, Nyquist frekansı ve örnekleme teoremini ifade etmek', 'f_s/2’nin üstündeki bir sinyalin hangi frekansta görüneceğini hesaplamak', 'Örtüşmeyi Arduino ADC’siyle gözlemleyip örnekleme hızını artırarak gidermek', 'Örtüşme önleyici süzgecin neden ADC’den önce olması gerektiğini açıklamak'],
    theory: [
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
      { p: 'Örtüşme bir kez oluştuktan sonra sayısal işlemle **giderilemez**: bilgi örnekleme anında kaybolmuştur. Bu yüzden ya f_s yükseltilir ya da ADC’den **önce** analog bir alçak geçiren (örtüşme önleyici) süzgeçle f_s/2’nin üstü bastırılır. Uygulamada süzgeç ideal olmadığından f_s, f_max’ın 2 değil 5–10 katı seçilir (ses CD’si: 20 kHz için 44,1 kHz).' },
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
      { box: 'warn', text: 'Gerçek Arduino Uno’da tek analogRead ≈ 0,1 ms sürer (en çok ≈ 9 kHz örnekleme) ve Serial.print çağrıları da zaman alır. Bu programda zamanlama millis() ile yapıldığından T_s tam sayı milisaniyedir; jeneratör 0,5–4,5 V arasında salındığı için ADC aralığının (0–5 V) içinde kalır.' },
      { box: 'note', title: 'Simülatör neyi modeller?', text: 'Jeneratör gürültüsüz, ideal bir sinüs üretir; gerçek bir ölçümde gürültü ve şebeke paraziti de örtüşerek düşük frekansa katlanır. Bu derste yalnız programın kendi zamanlamasına (millis) dayanılır; analogRead’in süresi ve ADC’nin örnekle-tut devresinin ayrıntıları için simülatöre güvenme, gerçek kartın veri sayfasına bak.' },
      { recap: ['Örnekleme: x[n] = x(nT_s), f_s = 1/T_s; Nyquist frekansı f_s/2.', 'Teorem: f_s > 2·f_max ise sinyal örneklerinden eksiksiz geri kurulur.', 'f, f + k·f_s ve k·f_s − f aynı örnek dizisini verir; görünen frekans |f − k·f_s|, 0…f_s/2 aralığına katlanır.', 'Program sinyali değil örnek dizisini ölçer; örtüşme varsa yanlış ama tutarlı sonuç yazar.', 'Çare: f_s’yi artır ya da ADC’den önce analog alçak geçiren süzgeç kullan; sonradan düzeltilemez.'] },
      {
        check: [
          { q: 'f_s = 8 kHz olan bir telefon hattında 5 kHz’lik ton hangi frekansta duyulur?', a: '|5 − 8| = 3 kHz. 5 kHz, Nyquist frekansının (4 kHz) 1 kHz üstünde; 1 kHz altına katlanır.' },
          { q: 'Bir ivmeölçer 1 kHz’de örnekleniyor ve motor titreşimi 1,02 kHz. Veride ne görürsün?', a: '|1020 − 1000| = 20 Hz’lik yavaş bir salınım. Gerçekte olmayan bu yavaş hareket denetleyiciyi yanıltabilir.' },
          { q: 'Uygulama programında Ts = 5 yazarsan 90 Hz doğru ölçülür mü? Pay yeterli mi?', a: 'f_s = 200 Hz, Nyquist 100 Hz > 90 Hz: teorem sağlanır, ama periyot başına yalnız ≈ 2,2 örnek düşer. Pay çok dar; daha küçük Ts daha güvenlidir.' },
          { q: 'Ses CD’si neden 40 kHz değil 44,1 kHz kullanır?', a: '20 kHz ile 22,05 kHz arasındaki boşluk, analog örtüşme önleyici süzgecin geçiş bandından durdurma bandına inebilmesi için pay bırakır.' },
        ],
      },
    ],
    setup() {
      const L = lab();
      const uno = L.add('uno', { code: SAMPLE_CODE }, -8, 0);
      const g = L.add('funcgen', { waveform: 'sine', freq: 10, amplitude: 2, offset: 2.5 }, 6, 0, 1);
      g.label = 'Sinyal';
      L.wire(L.T(g, 'Çıkış'), L.T(uno, 'A0'), 'green');
      L.wire(L.T(g, 'GND'), L.T(uno, 'GND'), 'black');
      L.note('A0 her Ts = 10 ms’de örnekleniyor (f_s = 100 Hz) · Seri monitör: fs ve ölçülen f', 0, -9);
      return L.c;
    },
    setupText: 'Jeneratör **10 Hz**, 0,5–4,5 V sinüs veriyor ve Arduino’nun **A0** girişine bağlı. Program A0’ı her **T_s = 10 ms**’de bir örnekliyor (f_s = 100 Hz), örneklerin orta seviyeyi (512) yukarı doğru kaç kez geçtiğini 1 saniye boyunca sayıp seri monitöre `fs=100 f=…` yazıyor: `f`, programın **gördüğü** frekanstır.',
    steps: [
      { kind: 'calc', text: 'T_s = 10 ms için Nyquist frekansı (f_s / 2) kaç **Hz**?', unit: 'Hz', answer: 50, tol: 0.01, why: 'f_s = 1/0,01 = 100 Hz → f_s/2 = 50 Hz. Bu programın doğru ölçebileceği en yüksek frekans 50 Hz’in altındadır.' },
      { kind: 'measure', text: 'Simülasyonu çalıştır, kartı seçip seri monitörü aç. Programın yazdığı **f** değeri kaç Hz?', unit: 'Hz', answer: (x) => fMeas(x) ?? 0, tol: 0.05, abs: 1, why: '10 Hz < 50 Hz: periyot başına 10 örnek var, sinyal doğru görülüyor.' },
      { kind: 'predict', text: 'Jeneratörü 60 Hz’e çıkarırsan (f_s = 100 Hz) program kaç Hz yazar?', options: ['60', '50', '40', '0'], answer: 2, why: '|60 − 100| = 40 Hz. 60 Hz, Nyquist frekansının (50 Hz) 10 Hz üstünde; 10 Hz altına “katlanır”.' },
      { text: 'Jeneratör frekansını **90 Hz** yap (koda dokunma) ve seri monitörde programın hâlâ **f ≈ 10** yazdığını gör.', hint: 'Jeneratörü seç → Frekans: 90 Hz. Yeni değer için 1–2 saniye bekle.', check: (x) => { const f = fMeas(x); return Math.abs(fgen(x).props.freq - 90) <= 0.5 && tsOf(x) === 10 && fsOf(x) === 100 && f != null && Math.abs(f - 10) <= 1 && noError(x); }, why: 'Örtüşme: 90 Hz’lik sinyalin 10 ms aralıklı örnekleri, 10 Hz’lik bir sinüsün örnekleriyle aynıdır. Program (ve ondan sonra gelen hiçbir yazılım) ikisini ayırt edemez.' },
      { kind: 'calc', text: 'Aynı programa (f_s = 100 Hz) **130 Hz**’lik sinyal verilirse görünen frekans kaç Hz olur?', unit: 'Hz', answer: 30, tol: 0.02, why: '|130 − 1·100| = 30 Hz. 70 Hz de 30 Hz görünürdü: 30, 70, 130, 170… hepsi aynı örnek dizisini verir.' },
      { text: '**Görev:** Kodda `Ts` değerini küçülterek örnekleme teoremini sağla; program 90 Hz’i doğru (**f = 90 ± 3**) ölçsün.', code: true, solution: SAMPLE_SOL, hint: 'f_s > 2 × 90 = 180 Hz olmalı → Ts ≤ 5 ms. Örneğin `const int Ts = 2;` (f_s = 500 Hz).', check: (x) => { const f = fMeas(x); return Math.abs(fgen(x).props.freq - 90) <= 0.5 && tsOf(x) >= 1 && tsOf(x) <= 5 && (fsOf(x) ?? 0) > 180 && f != null && Math.abs(f - 90) <= 3 && noError(x); }, why: 'f_s = 500 Hz → Nyquist 250 Hz > 90 Hz: periyot başına ≈ 5,6 örnek yeterli. Örnekleme hızını artırmak her zaman mümkün değilse girişe analog alçak geçiren süzgeç konur.' },
      { kind: 'predict', text: 'f_s = 100 Hz’de kalmak zorundasın ve girişte 90 Hz’lik parazit var. Ölçümü ne kurtarır?', options: ['Örnekleri yazılımda ortalamak (sayısal süzgeç)', 'ADC’den önce kesimi 50 Hz’in altında analog alçak geçiren süzgeç', 'ADC çözünürlüğünü 12 bite çıkarmak', 'Seri port hızını artırmak'], answer: 1, why: 'Örtüşme önleyici süzgeç **analog** olmalı ve örneklemeden **önce** gelmelidir. Örneklendikten sonra 90 Hz’lik parazit gerçek bir 10 Hz bileşeninden ayırt edilemez; sayısal süzgeç ikisini birlikte geçirir ya da birlikte bastırır.' },
    ],
    quiz: [
      { q: 'En yüksek bileşeni 3 kHz olan bir sinyal için en düşük örnekleme frekansı?', options: ['1,5 kHz', '3 kHz', '6 kHz’den büyük', '30 kHz'], answer: 2, explain: 'f_s > 2·f_max = 6 kHz.' },
      { q: 'f_s = 1 kHz ile örneklenen 900 Hz’lik sinüs hangi frekansta görünür?', options: ['900 Hz', '450 Hz', '100 Hz', '1900 Hz'], answer: 2, explain: '|900 − 1000| = 100 Hz.' },
      { q: 'Örtüşme önleyici süzgeç nereye konur?', options: ['ADC’den sonra, yazılımda', 'ADC’den önce, analog olarak', 'DAC çıkışına', 'Besleme hattına'], answer: 1, explain: 'Bilgi örnekleme anında karışır; önlem örneklemeden önce alınmalıdır.' },
      { q: 'Tam f = f_s/2’de örneklenen sinüs için hangisi doğrudur?', options: ['Her zaman doğru ölçülür', 'Genliği örnekleme anının fazına bağlı kalır; sıfır bile görünebilir', 'İki kat frekansta görünür', 'DC’ye dönüşür ve genliği iki katına çıkar'], answer: 1, explain: 'Periyot başına tam 2 örnek: örnekler sıfır geçişlerine denk gelirse sinyal hiç görünmez. Bu yüzden koşul “>”dır, “≥” değil.' },
    ],
    summary: ['Örnekleme: x[n] = x(nT_s), f_s = 1/T_s; Nyquist frekansı f_s/2.', 'Teorem: f_s > 2·f_max ise sinyal örneklerinden eksiksiz geri kurulur.', 'Aksi halde örtüşme: f_görünen = |f − k·f_s|, 0…f_s/2 aralığına katlanır.', 'Çare: f_s’yi artır ya da ADC’den önce analog alçak geçiren süzgeç kullan; sonradan düzeltilemez.'],
  },
];
