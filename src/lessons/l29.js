// Seviye 29 — Devre Teorisi 2: ileri konular (üniversite)
// Bağımlı kaynaklı devrelerde Thevenin (test kaynağı), iki kapılı devre parametreleri (z, h, ABCD) ve kaskad,
// üç fazlı sistemler (yıldız, √3, nötr akımı), bağlaşımlı bobinler (karşılıklı endüktans, nokta kuralı),
// ikinci derece bant durduran / bant geçiren süzgeç tasarımı ve ölçekleme.
import { lab, first, comps, I, plot, sketch, sym, byLabel, ARROW_DEF } from './kit.js';
import { phaseDeg } from './l16.js';

const fmt = (v, d = 2) => v.toFixed(d).replace('.', ',');
const fmtS = (v, d = 2) => fmt(v, d).replace('-', '−'); // eksi işaretli değerler için tipografik eksi
const par = (a, b) => (a * b) / (a + b);
const amp = (x, label) => I(x, comps(x, 'ammeter').find((c) => c.label === label));
const vm = (x, label) => {
  const m = comps(x, 'voltmeter').find((c) => c.label === label);
  return x.sim.result?.comp.get(m?.id)?.V ?? 0;
};
const mm = (x, label) => {
  const m = comps(x, 'multimeter').find((c) => c.label === label);
  return x.sim.result?.comp.get(m?.id)?.reading?.value ?? 0;
};
const res = (x, label) => byLabel(x, label)?.props.resistance ?? 0;
const closed = (x, label) => !!byLabel(x, label)?.props.closed;
const fgen = (x) => first(x, 'funcgen');

// ---------------------------------------------------------------- 29.1 bağımlı kaynak (evirici op-amp: v_o = −K·v_a)
const D1 = { VS: 3, R1: 2000, RG: 10000, RF: 10000, R3: 5000 };
const K1 = D1.RF / D1.RG;
const gth1 = (rf) => 1 / D1.R1 + 1 / D1.RG + (1 + rf / D1.RG) / D1.R3;
const RTH1 = 1 / gth1(D1.RF); // 1 kΩ
const ISC1 = D1.VS / D1.R1; // 1,5 mA
const VOC1 = ISC1 * RTH1; // 1,5 V
const RWRONG1 = 1 / (1 / D1.R1 + 1 / D1.RG + 1 / D1.R3); // bağımlı kaynağı da sıfırlayınca (yanlış)
const RF500 = ((1 / 500 - 1 / D1.R1 - 1 / D1.RG) * D1.R3 - 1) * D1.RG; // 60 kΩ
const testMode = (x) => (byLabel(x, 'V_s')?.props.voltage ?? 9) <= 0.01 && !closed(x, 'Kısa devre') && closed(x, 'Test');
// çözümlü örnekler (simülatörde aynı yapıyla doğrulandı: V_a, I_kd, I_t binde birkaç içinde)
const E1 = { VS: 6, R1: 3000, RG: 6000, RF: 12000, R3: 9000 };
const E1K = E1.RF / E1.RG; // 2
const E1G = 1 / E1.R1 + 1 / E1.RG + (1 + E1K) / E1.R3;
const E1RTH = 1 / E1G; // 1,2 kΩ
const E1ISC = E1.VS / E1.R1; // 2 mA
const E1VOC = E1ISC * E1RTH; // 2,4 V
const E2 = { R: 2000, GM1: 0.25e-3, GM2: 1e-3 };
const E2R1 = 1 / (1 / E2.R - E2.GM1); // 4 kΩ
const E2R2 = 1 / (1 / E2.R - E2.GM2); // −2 kΩ
const E3RTH = 800;
const E3_1K = (1 / E3RTH - 1 / D1.R1 - 1 / D1.RG) * D1.R3; // 1 + K
const E3K = E3_1K - 1;
const E3RF = E3K * D1.RG; // 22,5 kΩ
const rthK = (k) => 1 / (1 / D1.R1 + 1 / D1.RG + (1 + k) / D1.R3);
const rthPlot = plot({
  series: [{ fn: (k) => rthK(k) / 1000, label: 'R_th (kΩ)' }],
  x0: 0,
  x1: 10,
  y0: 0,
  y1: 1.4,
  xlabel: 'K = R_f / R_g',
  ylabel: 'R_th (kΩ)',
  marks: [{ x: K1, y: RTH1 / 1000, label: 'başlangıç: K = 1' }],
  hlines: [{ y: RWRONG1 / 1000, label: 'R₁ ‖ R_g ‖ R₃' }],
});

const depFig = sketch(
  `${ARROW_DEF}${sym.battery(40, 95, 'V_s')}${sym.wire([[40, 70], [40, 40], [70, 40]])}${sym.resistor(95, 40, 'R₁')}${sym.wire([[120, 40], [200, 40]])}${sym.dot(160, 40)}${sym.text(160, 30, 'a')}${sym.resistor(160, 80, 'R_g', true)}${sym.wire([[160, 105], [160, 150]])}${sym.resistor(225, 40, 'R₃')}${sym.wire([[250, 40], [290, 40], [290, 70]])}<path class="sk-s" d="M290 70 L310 95 L290 120 L270 95 Z"/>${sym.text(290, 92, '+', 'sk-p')}${sym.text(290, 110, '−', 'sk-p')}${sym.text(318, 99, '−K·v_a', 'sk-t', 'start')}${sym.wire([[290, 120], [290, 150], [40, 150], [40, 120]])}${sym.ground(160, 150)}${sym.arrow(200, 20, 240, 20, 'b')}${sym.text(200, 62, 'açık uçlar: a–toprak', 'sk-al')}`,
  400,
  180,
);

// ---------------------------------------------------------------- 29.2 iki kapılı (T ağı)
const T2 = { V1: 12, RA: 1000, RB: 2000, RC: 3000 };
const Z11 = T2.RA + T2.RC;
const Z21 = T2.RC;
const H11 = T2.RA + par(T2.RB, T2.RC);
const H21 = -T2.RC / (T2.RB + T2.RC);
const AP = 1 + T2.RA / T2.RC;
const BP = T2.RA + T2.RB + (T2.RA * T2.RB) / T2.RC;
const CP = 1 / T2.RC;
const DP = 1 + T2.RB / T2.RC;
const ATOT = AP * AP + BP * CP; // 3
const I1OPEN = T2.V1 / Z11;
const I2SC = (T2.V1 / H11) * -H21;
// çözümlü örnekler
const X21 = { RA: 200, RB: 300, RC: 600 };
const X21Z = { z11: X21.RA + X21.RC, z22: X21.RB + X21.RC, z21: X21.RC };
const X21DZ = X21Z.z11 * X21Z.z22 - X21Z.z21 * X21Z.z21;
const X21A = X21Z.z11 / X21Z.z21;
const X21B = X21DZ / X21Z.z21;
const X21C = 1 / X21Z.z21;
const X21D = X21Z.z22 / X21Z.z21;
const X22RL = 6000; // uygulamadaki T ağının kapı 2’sine yük (simülatörde: V₂ ≈ 6,17 V, R_giriş ≈ 3,18 kΩ)
const X22V2 = (T2.V1 * X22RL) / (AP * X22RL + BP);
const X22RIN = (AP * X22RL + BP) / (CP * X22RL + DP);
const X23 = { hie: 2000, hfe: 150, hoe: 20e-6, RL: 3000 };
const X23AI = X23.hfe / (1 + X23.hoe * X23.RL);
const X23AV = (-X23AI * X23.RL) / X23.hie;
const cascFig = sketch(
  `${ARROW_DEF}${sym.wire([[20, 45], [80, 45]])}${sym.wire([[20, 105], [80, 105]])}${sym.box(115, 75, 70, 80, 'T₁')}${sym.wire([[150, 45], [220, 45]])}${sym.wire([[150, 105], [220, 105]])}${sym.box(255, 75, 70, 80, 'T₂')}${sym.wire([[290, 45], [350, 45]])}${sym.wire([[290, 105], [350, 105]])}${sym.arrow(25, 35, 60, 35, 'I₁')}${sym.text(30, 80, 'V₁')}${sym.text(185, 80, 'V₂ = V₁′')}${sym.arrow(160, 35, 205, 35, '−I₂ = I₁′')}${sym.text(340, 80, 'V₃')}${sym.text(185, 130, '[V₁; I₁] = T₁ · T₂ · [V₃; −I₃]', 'sk-al')}`,
  380,
  140,
);

const tFig = sketch(
  `${ARROW_DEF}${sym.wire([[30, 40], [70, 40]])}${sym.resistor(95, 40, 'R_a')}${sym.wire([[120, 40], [200, 40]])}${sym.dot(160, 40)}${sym.resistor(225, 40, 'R_b')}${sym.wire([[250, 40], [330, 40]])}${sym.resistor(160, 85, 'R_c', true)}${sym.wire([[160, 110], [160, 140]])}${sym.wire([[30, 140], [330, 140]])}${sym.dot(160, 140)}${sym.arrow(35, 28, 65, 28, 'I₁')}${sym.arrow(325, 28, 295, 28, 'I₂')}${sym.text(30, 95, 'V₁', 'sk-t')}${sym.text(332, 95, 'V₂', 'sk-t')}${sym.text(30, 55, '+', 'sk-p')}${sym.text(332, 55, '+', 'sk-p')}`,
  360,
  170,
);

// ---------------------------------------------------------------- 29.3 üç faz (op-amp’lı faz kaydırıcılarla)
const P3 = { VM: 5, F: 50, C: 1e-6, RL: 1000 };
const W50 = 2 * Math.PI * 50;
const RPH3 = Math.round(Math.sqrt(3) / (W50 * P3.C)); // 5513 Ω: her kat −120°
const VF3 = P3.VM / Math.SQRT2;
const VL3 = Math.sqrt(3) * VF3;
const IN3 = (VF3 / 500 - VF3 / P3.RL) * 1000; // R_A = 500 Ω iken nötr akımı (mA)
const inMa = (x) => mm(x, 'I_N (V/1 Ω)') * 1000;
// fazör yardımcıları (birim faz gerilimi: A 0°, B −120°, C +120°)
const ANG3 = [0, -120, 120].map((d) => (d * Math.PI) / 180);
/** Σ Y_k·V_k (V_k birim fazör) → [re, im] */
const ysum = (ys) => ys.reduce(([re, im], y, k) => [re + y * Math.cos(ANG3[k]), im + y * Math.sin(ANG3[k])], [0, 0]);
/** Nötrsüz yıldız yükte k. fazın gerilimi / V_f (Millman) */
const phaseOpen = (ys, k) => {
  const [nr, ni] = ysum(ys);
  const s = ys.reduce((a, b) => a + b, 0);
  return Math.hypot(Math.cos(ANG3[k]) - nr / s, Math.sin(ANG3[k]) - ni / s);
};
// çözümlü örnekler
const X31 = { VH: 400, RD: 60 };
const X31IF = X31.VH / X31.RD;
const X31IH = Math.sqrt(3) * X31IF;
const X31P = 3 * X31.VH * X31IF;
const X31IY = X31.VH / Math.sqrt(3) / (X31.RD / 3);
const X32Y = [1 / 1000, 1 / 2000, 1 / 1000]; // R_B = 2 kΩ (simülatörde: I_N ≈ 1,8 mA; nötrsüz V_AN′ ≈ 3,23 V)
const X32IN = Math.hypot(...ysum(X32Y)) * VF3 * 1000; // mA
const X33VN = Math.hypot(...ysum(X32Y)) / X32Y.reduce((a, b) => a + b, 0); // V_N′N / V_f
const X33VA = phaseOpen(X32Y, 0);
const X33VB = phaseOpen(X32Y, 1);

const phasePlot = plot({
  series: [0, 1, 2].map((k) => ({ fn: (t) => Math.sin((2 * Math.PI * t) / 20 - (k * 2 * Math.PI) / 3), label: `v_${'ABC'[k]}` })),
  x0: 0,
  x1: 40,
  y0: -1.2,
  y1: 1.2,
  xlabel: 't (ms)',
  ylabel: 'v / V_m',
});
const starFig = sketch(
  `${ARROW_DEF}${sym.arrow(120, 90, 220, 90, '')}${sym.text(232, 94, 'V_AN', 'sk-t', 'start')}${sym.arrow(120, 90, 70, 3.4, '')}${sym.text(60, 12, 'V_CN', 'sk-t', 'end')}${sym.arrow(120, 90, 70, 176.6, '')}${sym.text(60, 176, 'V_BN', 'sk-t', 'end')}<path class="sk-a" d="M70 176.6 L220 90" marker-end="url(#ar)" style="stroke-dasharray:5 4"/>${sym.text(170, 150, 'V_AB = V_AN − V_BN', 'sk-al', 'start')}${sym.text(300, 60, '|V_AB| = √3·V_f', 'sk-t')}${sym.text(300, 80, 'V_AN’den 30° ileride', 'sk-al')}`,
  400,
  185,
);

// ---------------------------------------------------------------- 29.4 bağlaşımlı bobinler (trafo modeli: L₁ = 2 H, k = 1)
const C4 = { V: 12, L1: 2, N: 0.5, RS: 10 };
const L2_4 = C4.N * C4.N * C4.L1; // 0,5 H
const M4 = C4.N * C4.L1; // 1 H
const LAID = C4.L1 + L2_4 + 2 * M4; // 4,5 H
const LOPP = C4.L1 + L2_4 - 2 * M4; // 0,5 H
const I1_4 = C4.V / (W50 * C4.L1); // A
const iMa4 = (x) => mm(x, 'I (V/10 Ω)') * 100; // V/10 Ω → mA
const pos = (x, label) => (byLabel(x, label)?.props.toB ? 'B' : 'A');
// çözümlü örnekler
const X41 = { L1: 0.04, L2: 0.01, K: 0.8, V: 5, F: 1000 };
const X41M = X41.K * Math.sqrt(X41.L1 * X41.L2);
const X41LY = X41.L1 + X41.L2 + 2 * X41M;
const X41LK = X41.L1 + X41.L2 - 2 * X41M;
const X41W = 2 * Math.PI * X41.F;
// Örnek 2: uygulamadaki trafo, sekonderde 100 Ω (seri: kaynak 0,2 + şönt 10 + primer sargısı 0,5 Ω; sekonder sargısı 0,2 Ω)
const X42 = { RL: 100, RP: 10.7, RS2: 0.2 };
const X42Z2R = X42.RL + X42.RS2;
const X42Z2I = W50 * L2_4;
const X42D = X42Z2R ** 2 + X42Z2I ** 2;
const X42REFR = ((W50 * M4) ** 2 * X42Z2R) / X42D;
const X42REFI = (-((W50 * M4) ** 2) * X42Z2I) / X42D;
const X42ZR = X42.RP + X42REFR;
const X42ZI = W50 * C4.L1 + X42REFI;
const X42I1 = C4.V / Math.hypot(X42ZR, X42ZI);
const X42V2 = (W50 * M4 * X42I1 * X42.RL) / Math.sqrt(X42D);
// aynı devre, ideal trafo + mıknatıslanma endüktansı modeliyle (denetim)
const X42ALT = (() => {
  const yr = (C4.N * C4.N) / X42Z2R; // yansıyan yük iletkenliği
  const yi = -1 / (W50 * C4.L1);
  const d = yr * yr + yi * yi;
  const zr = yr / d;
  const zi = -yi / d; // L_m ‖ yansıyan yük
  const vp = (C4.V * Math.hypot(zr, zi)) / Math.hypot(X42.RP + zr, zi);
  return (C4.N * vp * X42.RL) / X42Z2R;
})();
const coupleTable = { head: ['Bağlantı (S_a, S_b)', 'Akımın sekondere girdiği uç', 'Eşdeğer endüktans'], rows: [['(A, B): sekonder açık', 'yok (I₂ = 0)', 'L₁'], ['(A, A): seri yardımlaşan', 'noktalı (Sekonder 1)', 'L₁ + L₂ + 2M'], ['(B, B): seri karşıt', 'noktasız (Sekonder 2)', 'L₁ + L₂ − 2M']] };

const dotFig = sketch(
  `${ARROW_DEF}${sym.text(100, 18, 'Yardımlaşan (seri)')}${sym.wire([[20, 60], [40, 60]])}<path class="sk-s" d="M40 60 q8 -16 16 0 q8 -16 16 0 q8 -16 16 0"/>${sym.dot(42, 42)}${sym.text(64, 82, 'L₁')}${sym.wire([[88, 60], [112, 60]])}<path class="sk-s" d="M112 60 q8 -16 16 0 q8 -16 16 0 q8 -16 16 0"/>${sym.dot(114, 42)}${sym.text(136, 82, 'L₂')}${sym.wire([[160, 60], [180, 60]])}${sym.arrow(20, 48, 38, 48, 'i')}${sym.text(100, 110, 'L = L₁ + L₂ + 2M', 'sk-al')}${sym.text(300, 18, 'Karşıt (seri)')}${sym.wire([[220, 60], [240, 60]])}<path class="sk-s" d="M240 60 q8 -16 16 0 q8 -16 16 0 q8 -16 16 0"/>${sym.dot(242, 42)}${sym.text(264, 82, 'L₁')}${sym.wire([[288, 60], [312, 60]])}<path class="sk-s" d="M312 60 q8 -16 16 0 q8 -16 16 0 q8 -16 16 0"/>${sym.dot(358, 42)}${sym.text(336, 82, 'L₂')}${sym.wire([[360, 60], [380, 60]])}${sym.arrow(220, 48, 238, 48, 'i')}${sym.text(300, 110, 'L = L₁ + L₂ − 2M', 'sk-al')}`,
  400,
  125,
);

// ---------------------------------------------------------------- 29.5 bant durduran (çentik) süzgeç
const F5 = { R: 200, L: 1, RL: 10, C: 10e-6 };
const F05 = 1 / (2 * Math.PI * Math.sqrt(F5.L * F5.C));
const Q5 = Math.sqrt(F5.L / F5.C) / (F5.R + F5.RL);
const BW5 = F05 / Q5;
const F1_5 = F05 * (Math.sqrt(1 + 1 / (4 * Q5 * Q5)) - 1 / (2 * Q5));
const F2_5 = F05 * (Math.sqrt(1 + 1 / (4 * Q5 * Q5)) + 1 / (2 * Q5));
const DEPTH5 = F5.RL / (F5.R + F5.RL);
const lc5 = (x) => {
  const L = byLabel(x, 'L').props.inductance * 1e-3;
  const C = byLabel(x, 'C').props.capacitance * 1e-6;
  return { L, C, f0: 1 / (2 * Math.PI * Math.sqrt(L * C)) };
};
const ratio5 = (x) => {
  const vi = mm(x, 'V_giriş');
  return vi > 1e-6 ? mm(x, 'V_çıkış') / vi : 1;
};
const orig5 = (x) => byLabel(x, 'L').props.inductance === F5.L * 1000 && byLabel(x, 'C').props.capacitance === F5.C * 1e6 && res(x, 'R') === F5.R;
const notchMag = (u, q) => Math.abs(u - 1 / u) / Math.hypot(1 / q, u - 1 / u);
const notchPlot = plot({
  series: [0.5, 1.5, 5].map((q) => ({ pts: Array.from({ length: 201 }, (_, i) => { const u = 10 ** (-1 + i / 100); return [Math.log10(u), notchMag(u, q)]; }), label: `Q = ${String(q).replace('.', ',')}` })),
  x0: -1,
  x1: 1,
  y0: 0,
  y1: 1.05,
  xlabel: 'log₁₀ (f / f₀)',
  ylabel: '|H_BD|',
  hlines: [{ y: 0.707, label: '1/√2' }],
  vlines: [{ x: 0, label: 'f₀' }],
});

const notchFig = sketch(
  `${ARROW_DEF}<circle class="sk-s" cx="40" cy="95" r="14"/><path class="sk-s" d="M31 95 q4.5 -9 9 0 q4.5 9 9 0"/>${sym.text(18, 99, 'v_g', 'sk-t', 'end')}${sym.wire([[40, 81], [40, 40], [85, 40]])}${sym.resistor(110, 40, 'R')}${sym.wire([[135, 40], [190, 40], [190, 55]])}${sym.dot(190, 40)}<path class="sk-s" d="M190 55 q14 6 0 12 q14 6 0 12 q14 6 0 12 V100"/>${sym.text(210, 82, 'L, r', 'sk-t', 'start')}${sym.cap(190, 125, 'C', true)}${sym.wire([[190, 150], [190, 160], [40, 160], [40, 109]])}${sym.wire([[190, 40], [300, 40]])}${sym.wire([[190, 160], [300, 160]])}${sym.text(300, 30, 'V_çıkış (+)')}${sym.text(300, 175, '(−)')}${sym.arrow(300, 55, 300, 145, '')}${sym.text(310, 104, 'H_BD', 'sk-al', 'start')}${sym.text(110, 70, 'V_R → H_BG', 'sk-al')}`,
  380,
  185,
);
// çözümlü örnekler
const X51 = { F0: 1000, BW: 100, R: 100 };
const X51L = X51.R / (2 * Math.PI * X51.BW);
const X51C = 1 / ((2 * Math.PI * X51.F0) ** 2 * X51L);
const X51Q = X51.F0 / X51.BW;
const X51F1 = X51.F0 * (Math.sqrt(1 + 1 / (4 * X51Q * X51Q)) - 1 / (2 * X51Q));
const X51F2 = X51.F0 * (Math.sqrt(1 + 1 / (4 * X51Q * X51Q)) + 1 / (2 * X51Q));
const X52F = 100; // simülatörde 100 Hz’de |H| ≈ 0,915
const X52XL = 2 * Math.PI * X52F * F5.L;
const X52XC = 1 / (2 * Math.PI * X52F * F5.C);
const X52H = Math.hypot(F5.RL, X52XL - X52XC) / Math.hypot(F5.R + F5.RL, X52XL - X52XC);
const X52HS = (() => {
  // standart biçim: (s² + (r/L)s + ω₀²) / (s² + ((R + r)/L)s + ω₀²), s = jω
  const w = 2 * Math.PI * X52F;
  const w0 = 2 * Math.PI * F05;
  const re = w0 * w0 - w * w;
  return Math.hypot(re, (w * F5.RL) / F5.L) / Math.hypot(re, (w * (F5.R + F5.RL)) / F5.L);
})();
const X53F = 60;
const X53KF = X53F / F05;
const X53L = F5.L / X53KF;
const X53C = F5.C / X53KF;
const X53F0 = 1 / (2 * Math.PI * Math.sqrt(X53L * X53C));

export const L29 = [
  // ------------------------------------------------------------------ 29.1
  {
    id: 'l29-bagimli',
    level: 29,
    title: '29.1 Bağımlı kaynaklı devreler ve test kaynağı ile Thevenin',
    tagline: 'Bağımlı kaynak sıfırlanmaz',
    duration: '40 dk',
    parts: ['Op-amp (µA741) — bağımlı kaynak', '±12 V çift besleme', 'Ayarlı kaynak (V_s)', 'Test kaynağı (1 V)', 'Dirençler', 'Voltmetre', '2 ampermetre', '2 anahtar'],
    goals: ['Dört bağımlı kaynak türünü tanımak ve op-amp ile gerçeklemek', 'Bağımlı kaynak içeren devrede düğüm denklemini yazmak', 'Thevenin direncini V_ad / I_kd ve test kaynağı yöntemleriyle bulmak', 'Bağımlı kaynağın eşdeğer direnci nasıl değiştirdiğini ölçmek'],
    theory: [
      { h: 'Neden önemli?' },
      { p: 'Bir mikrofon ön yükseltecinin giriş direnci, bir sensör arayüzünün çıkış direnci ya da bir güç kaynağının yük altında ne kadar “sert” kaldığı sorulduğunda cevap neredeyse her zaman bir **Thevenin direncidir**. Bu devrelerin içinde transistör ya da op-amp vardır ve onların doğrusal modeli bağımlı kaynaktır. Dirençleri seri/paralel toplayarak bulduğun değer burada yanlış çıkar: geri besleme, bir yükseltecin giriş direncini megaohmlara çıkarabilir ya da birkaç ohma indirebilir. Bu derste yanlışın nereden geldiğini ve doğru değeri bulmanın iki yolunu göreceksin.' },
      { h: 'Bağımlı (kontrollü) kaynak' },
      { p: 'Bağımsız kaynağın değeri devreden etkilenmez. **Bağımlı kaynağın** değeri ise devredeki başka bir gerilim ya da akımla orantılıdır. Transistör ve op-amp gibi yükselten elemanların doğrusal modeli tam olarak budur; bu yüzden elektronik devrelerin analizi bağımlı kaynaklı devre analizidir.' },
      { table: { head: ['Tür', 'Bağıntı', 'Tipik gerçekleme'], rows: [['GKGK (VCVS)', 'v = μ·v_x', 'Op-amp yükselteç (kazanç μ)'], ['AKAK (CCCS)', 'i = β·i_x', 'BJT: i_c = β·i_b'], ['GKAK (VCCS)', 'i = g_m·v_x', 'MOSFET / BJT küçük sinyal modeli'], ['AKGK (CCVS)', 'v = r·i_x', 'Geçiş direnci (transimpedans) yükselteci']] } },
      { p: 'Seviye 14’teki düğüm ve çevre yöntemleri aynen geçerlidir; yalnız bağımlı kaynağın **kontrol bağıntısı** ek denklem olarak yazılır. Süperpozisyonda ve Thevenin direncini bulurken **yalnız bağımsız kaynaklar sıfırlanır**; bağımlı kaynak yerinde kalır, çünkü o bir “kaynak” değil, devrenin bir özelliğidir.' },
      { p: '**Neden sıfırlanmaz?** Bağımsız bir kaynağı sıfırlamak “dış uyarıyı kapat, devre kendi başına nasıl davranıyor bakalım” demektir. Bağımlı kaynak ise bir uyarı değil, transistörün ya da op-amp’in **nasıl çalıştığının** tarifidir: transistörün beslemesi açık kaldıkça i_c = β·i_b ilişkisi de geçerlidir. Onu sıfırlamak, ölçüm yaparken yükselteci devreden söküp atmak olur. Benzetme: bağımlı kaynak, depodaki su seviyesine göre kendiliğinden açılıp kapanan bir vanadır. Ana musluğu (bağımsız kaynağı) kapatsan da vana mekanizması yerinde durur; dışarıdan depoya su eklersen (test kaynağı) vana yine tepki verir. Benzetmenin bozulduğu yer: gerçek vananın gecikmesi ve sürtünmesi vardır, doğrusal bağımlı kaynak ise anında ve tam orantılı tepki verir.' },
      { h: 'Bu dersin devresi' },
      { fig: depFig, caption: 'a düğümüne bağlı gerilim kontrollü gerilim kaynağı: v_o = −K·v_a. Laboratuvarda evirici op-amp ile kurulur (K = R_f / R_g).' },
      { p: 'Evirici op-amp’in − girişi sanal topraktır (Seviye 18): R_g, a düğümünden toprağa bağlıymış gibi v_a/R_g akım çeker ve çıkış v_o = −(R_f/R_g)·v_a olur. R₃ bu çıkışı a düğümüne geri bağlar. a düğümünde KAY:' },
      { formula: '(v_a − V_s)/R₁ + v_a/R_g + (v_a − (−K·v_a))/R₃ = 0\nv_a · [ 1/R₁ + 1/R_g + (1 + K)/R₃ ] = V_s / R₁', where: 'R₃’ün uçları arasındaki gerilim v_a değil (1 + K)·v_a’dır: bağımlı kaynak R₃’ü (1 + K) kat **küçük** gösterir (Miller etkisi).' },
      { h: 'Thevenin direnci: iki yol' },
      { formula: '1)  R_th = V_ad / I_kd\n2)  Bağımsız kaynakları sıfırla, uçlara V_t uygula, I_t’yi ölç:  R_th = V_t / I_t', where: 'V_ad: açık devre gerilimi, I_kd: kısa devre akımı. Bağımlı kaynak varken dirençleri seri/paralel toplayarak R_th bulunamaz; bu iki yoldan biri kullanılır.' },
      { p: '**Test kaynağı neden çalışır?** Uçlardan bakınca devre, Thevenin teoremine göre V_th ile seri bir R_th’dir. V_th, bağımsız kaynakların süperpozisyonla oluşturduğu gerilimdir; onları sıfırladığında V_th = 0 olur ve geriye yalnız R_th kalır. Uçlara V_t uygular, devreye giren I_t’yi bulursan R_th = V_t / I_t. Bağımlı kaynak varken I_t’yi bulmak için düğüm denklemi yazılır ve kontrol büyüklüğü (burada v_a) test gerilimi cinsinden ifade edilir. Bu devrede v_a = V_t olduğundan:' },
      { formula: 'I_t = V_t/R₁ + V_t/R_g + (1 + K)·V_t/R₃   ⇒   G_th = I_t / V_t = 1/R₁ + 1/R_g + (1 + K)/R₃', where: 'V_s = 0 iken R₁’in sol ucu toprağa bağlıdır. Üçüncü terim, R₃’ün uçları arasındaki (1 + K)·V_t geriliminden gelir.' },
      { p: `Bu devrede G_th = 1/2k + 1/10k + (1 + 1)/5k = 0,5 + 0,1 + 0,4 = 1 mS → **R_th = ${fmt(RTH1 / 1000, 0)} kΩ**. Kısa devrede v_a = 0 olduğundan bağımlı kaynak da susar: I_kd = V_s/R₁ = ${fmt(ISC1 * 1000, 1)} mA; V_ad = I_kd · R_th = ${fmt(VOC1, 1)} V.` },
      { p: '**V_ad / I_kd yolunda dikkat.** Bu devrede kısa devre deneyinde bağımlı kaynağın susması, kontrol büyüklüğünün tam da kısa devre edilen uç gerilimi olmasındandır. Her devrede böyle değildir: kontrol büyüklüğü başka bir koldaki akımsa (örneğin bir transistörün beyz akımı) bağımlı kaynak kısa devrede de çalışır ve I_kd’ye katkı verir. Genel kural: iki ölçümü de bağımlı kaynak yerindeyken yap, hangisinin “sustuğunu” denklemler söylesin.' },
      { fig: rthPlot, caption: `K büyüdükçe R₃’ten geri dönen akım artar, R_th düşer. K = 0’da bağımlı kaynak 0 V üretir ve doğru değer, dirençlerin paralel eşdeğeriyle (${fmt(RWRONG1 / 1000, 2)} kΩ) çakışır: “yanlış” yöntem yalnız bu özel durumda doğru sonuç verir.` },
      { box: 'tip', text: 'Devrede **hiç bağımsız kaynak yoksa** V_ad = 0 ve I_kd = 0 olur; 0/0 belirsizdir. O durumda tek yol test kaynağı yöntemidir.' },
      { h: 'Çözümlü örnekler' },
      {
        example: {
          title: 'Örnek 1: Aynı yapı, başka değerler',
          q: 'Dersin devresini V_s = 6 V, R₁ = 3 kΩ, R_g = 6 kΩ, R_f = 12 kΩ, R₃ = 9 kΩ ile kur. a–toprak uçlarından V_ad, I_kd ve R_th nedir? Açık devrede op-amp çıkışı kaç volttur?',
          given: ['K = R_f / R_g', 'Op-amp’in − girişi sanal toprak', 'Op-amp çıkışı doymuyor'],
          steps: [
            `K = 12 kΩ / 6 kΩ = ${fmt(E1K, 0)}.`,
            `G_th = 1/3k + 1/6k + (1 + ${fmt(E1K, 0)})/9k = ${fmt(1000 / E1.R1, 3)} + ${fmt(1000 / E1.RG, 3)} + ${fmt(((1 + E1K) / E1.R3) * 1000, 3)} = ${fmt(E1G * 1000, 3)} mS → R_th = ${fmt(E1RTH, 0)} Ω.`,
            `Kısa devre: v_a = 0, bağımlı kaynak susar; I_kd = V_s/R₁ = 6 V / 3 kΩ = ${fmt(E1ISC * 1000, 1)} mA.`,
            `V_ad = I_kd · R_th = ${fmt(E1ISC * 1000, 1)} mA × ${fmt(E1RTH / 1000, 1)} kΩ = ${fmt(E1VOC, 1)} V. Çıkış v_o = −K·v_a = ${fmtS(-E1K * E1VOC, 1)} V: ±12 V beslemenin doyma sınırından (≈ ±10 V) uzak, model geçerli.`,
          ],
          result: `Thevenin eşdeğeri ${fmt(E1VOC, 1)} V arkasında ${fmt(E1RTH / 1000, 1)} kΩ. Bağımlı kaynak yok sayılsaydı ${fmt(1 / (1 / E1.R1 + 1 / E1.RG + 1 / E1.R3), 0)} Ω bulunurdu. Simülatörde bu değerlerle V_a, I_kd ve I_t hesapla binde birkaç içinde örtüşür.`,
          verify: [E1VOC, 2.4, 1e-9],
        },
      },
      {
        example: {
          title: 'Örnek 2: Bağımsız kaynaksız kutu ve negatif direnç',
          q: 'İki uçlu bir kutuda uçlar arasında R = 2 kΩ ve uç gerilimi v ile kontrol edilen, üst uca doğru g_m·v akım basan bir GKAK var. g_m = 0,25 mS ve g_m = 1 mS için uçlardan görülen direnç nedir?',
          given: ['R = 2 kΩ', 'GKAK: i = g_m·v, akım üst uca doğru'],
          steps: [
            'Bağımsız kaynak yok: V_ad = 0 ve I_kd = 0, oran belirsiz. Tek yol test kaynağı.',
            'Uçlara V_t uygula. R’den V_t/R akar; bağımlı kaynak aynı düğüme g_m·V_t bastığı için test kaynağının vermesi gereken akım azalır: I_t = V_t/R − g_m·V_t.',
            `g_m = 0,25 mS: G = 0,5 − 0,25 = ${fmt((1 / E2.R - E2.GM1) * 1000, 2)} mS → R_th = ${fmt(E2R1 / 1000, 0)} kΩ.`,
            `g_m = 1 mS: G = 0,5 − 1 = ${fmtS((1 / E2.R - E2.GM2) * 1000, 1)} mS → R_th = ${fmtS(E2R2 / 1000, 0)} kΩ.`,
          ],
          result: 'İlk durumda bağımlı kaynak direnci büyütür. İkincide R_th negatiftir: uçlara gerilim uygulayınca kutu akımı geri iter, yani güç **verir**; bu enerji bağımlı kaynağı besleyen (şekilde görünmeyen) güç kaynağından gelir. Osilatörler, LC tankının kayıp direncini böyle bir negatif dirençle sıfırlar.',
          verify: [E2R2, -2000, 1e-9],
        },
      },
      {
        example: {
          title: 'Örnek 3: Kazançla R_th ayarlamak',
          q: 'Uygulama devresinde (R₁ = 2 kΩ, R_g = 10 kΩ, R₃ = 5 kΩ) R_th’yi 800 Ω yapmak için R_f kaç olmalı? V_s = 3 V iken V_ad ne olur?',
          steps: [
            `İstenen G_th = 1/800 Ω = ${fmt((1 / E3RTH) * 1000, 2)} mS.`,
            `Sabit kısım 1/R₁ + 1/R_g = 0,6 mS; kalan (1 + K)/R₃ = ${fmt((1 / E3RTH - 0.6e-3) * 1000, 2)} mS ⇒ 1 + K = ${fmt(E3_1K, 2)}.`,
            `K = ${fmt(E3K, 2)} ⇒ R_f = K·R_g = ${fmt(E3RF / 1000, 1)} kΩ.`,
            `I_kd değişmez (kısa devrede kaynak susar): ${fmt(ISC1 * 1000, 1)} mA. V_ad = ${fmt(ISC1 * 1000, 1)} mA × 0,8 kΩ = ${fmt(ISC1 * E3RTH, 2)} V.`,
          ],
          result: `Kazanç R_th ile birlikte V_ad’yi düşürdü, I_kd ise sabit kaldı: bu devrede K, Norton akımına dokunmadan yalnız iç direnci ayarlıyor. Simülatörde R_f = ${fmt(E3RF / 1000, 1)} kΩ ile 1 V’luk test kaynağı ${fmt(1 / E3RTH * 1000, 2)} mA çeker.`,
          verify: [E3RF, 22500, 1e-9],
        },
      },
      { h: 'Sık yapılan hatalar ve gerçek dünya' },
      { box: 'mistake', text: `Bağımlı kaynağı da “sıfırlayıp” R₁ ‖ R_g ‖ R₃ = ${fmt(RWRONG1, 0)} Ω bulmak. Doğru değer ${fmt(RTH1, 0)} Ω’dur; K büyüdükçe fark açılır. Bağımlı kaynak R_th’yi küçültebilir, büyütebilir, hatta negatif yapabilir.` },
      { box: 'mistake', title: 'Test akımının yönü', text: 'R_th = V_t / I_t’de I_t, test kaynağının + ucundan çıkıp devreye **giren** akımdır. Ampermetre akım − ucundan girecek biçimde bağlıysa okuma eksi işaretli görünür (bu derste I_t ampermetresi böyle bağlı); bunu “negatif direnç” sanma, büyüklüğü ve yönü ayrı ayrı düşün.' },
      { box: 'note', title: 'Simülatör neyi modeller?', text: 'µA741 burada açık çevrim kazancı 2·10⁵, çıkış direnci 75 Ω olan ve çıkışı raylara 2 V’tan fazla yaklaşamayan bir yükselteçtir. Girişleri akım çekmez; ofset gerilimi, giriş kutuplama akımı ve frekansla düşen kazanç (kazanç-bant genişliği) **modellenmez**. Bu yüzden − girişi neredeyse tam 0 V’tadır ve ölçümler hesapla binde birkaç içinde örtüşür. Gerçek bir 741’de ≈ 80 nA giriş akımı ve 1–2 mV ofset vardır; mA düzeyindeki bu deneyde etkileri ihmal edilir. Bağımlı kaynak modeli ise ancak çıkış doymadıkça geçerlidir: K·|v_a| ≈ 10 V’u aşarsa v_o artık v_a ile orantılı değildir ve R_th formülü bozulur.' },
      { box: 'life', text: 'Ses yükselteçlerinde hoparlörü süren çıkış katının çıkış direnci, geri besleme sayesinde miliohm düzeyine iner; kataloglardaki “sönüm faktörü” bunu anlatır. Fikir bu dersle aynıdır: hiçbir direnci değiştirmeden, kazanç uçlardan görünen direnci belirler.' },
      { recap: ['Bağımlı kaynak bir dış uyarı değil, yükselten elemanın modelidir; analizde kontrol bağıntısı ek denklem olarak yazılır.', 'Thevenin, Norton ve süperpozisyonda yalnız bağımsız kaynaklar sıfırlanır.', 'R_th iki yoldan bulunur: V_ad / I_kd ya da bağımsız kaynaklar sıfırken V_t / I_t. Bağımsız kaynak yoksa yalnız test kaynağı işe yarar.', 'Uçları arasındaki gerilimi (1 + K) kat büyüten bir yükseltece bağlı direnç, (1 + K) kat küçük görünür (Miller).', 'Bağımlı kaynak R_th’yi büyütebilir, küçültebilir ya da negatif yapabilir; negatif R_th devrenin dışarıya güç verdiği anlamına gelir.'] },
      {
        check: [
          { q: 'Uygulama devresinde K = 0 olsaydı (R_f = 0) R_th kaç olurdu? Neden?', a: `Bağımlı kaynak 0 V üretir, R₃’ün öbür ucu topraktaymış gibi olur: R_th = R₁ ‖ R_g ‖ R₃ = ${fmt(RWRONG1, 0)} Ω. Bağımlı kaynağı yok sayan yöntem yalnız bu durumda doğru çıkar.` },
          { q: 'Bir devrede V_ad = 4 V ölçülüyor; uçlar kısa devre edilince akım, V_ad’nin süreceği yönün tersine 2 mA akıyor. R_th hakkında ne söylersin?', a: 'I_kd’nin işareti V_ad ile zıttır: R_th = 4 V / (−2 mA) = −2 kΩ. Negatif eşdeğer direnç; içeride bir aktif eleman (bağımlı kaynak) olmalı.' },
          { q: 'Test kaynağını 1 V yerine 5 V seçsen R_th sonucu değişir mi?', a: 'Doğrusal devrede I_t de 5 katına çıkar, oran aynı kalır. Yalnız op-amp çıkışı −K·V_t olduğundan büyük K ile 5 V çıkışı doyma sınırına itebilir; o zaman sonuç bozulur.' },
          { q: 'Bir AKAK’ın kontrol akımı, kısa devre edilen uçlardan geçen akımsa V_ad / I_kd yönteminde bağımlı kaynak “susar” mı?', a: 'Hayır. Kısa devrede o akım sıfır olmaz, büyüyebilir; bağımlı kaynak çalışmaya devam eder ve I_kd denklemine girer. “Kısa devrede susar” kolaylığı yalnız kontrol büyüklüğü uç gerilimi olduğunda geçerlidir.' },
          { q: 'R₃’ten geçen akımı yazarak R₃’ün neden R₃/(1 + K) gibi göründüğünü göster.', a: 'i = (v_a − (−K·v_a))/R₃ = (1 + K)·v_a/R₃ = v_a / (R₃/(1 + K)). a düğümü açısından aynı v_a ile aynı akımı çeken direnç R₃/(1 + K)’dır.' },
        ],
      },
    ],
    setup() {
      const L = lab();
      const sp = L.add('dcsupply', { voltage: 12 }, -15, -3, 1);
      const sn = L.add('dcsupply', { voltage: 12 }, -15, 3, 1);
      const g = L.add('ground', {}, -12, 0);
      const G = L.T(g, 0);
      const vs = L.add('dcsupply', { voltage: D1.VS }, -9, 2, 1);
      const r1 = L.add('resistor', { resistance: D1.R1 }, -6, -3);
      const rg = L.add('resistor', { resistance: D1.RG }, -1, -3);
      const u = L.add('lm741', {}, 4, 0);
      const rf = L.add('resistor', { resistance: D1.RF }, 4, -5);
      const r3 = L.add('resistor', { resistance: D1.R3 }, 1, -9);
      const v = L.add('voltmeter', {}, -4, 4, 1);
      const sw = L.add('switch', { closed: false }, -1, 7);
      const am = L.add('ammeter', {}, 3, 7);
      const vt = L.add('dcsupply', { voltage: 1 }, 12, 9, 1);
      const swt = L.add('switch', { closed: false }, 8, 11);
      const amt = L.add('ammeter', {}, 3, 11);
      sp.label = '+12 V';
      sn.label = '−12 V';
      vs.label = 'V_s';
      r1.label = 'R₁';
      rg.label = 'R_g';
      rf.label = 'R_f';
      r3.label = 'R₃';
      v.label = 'V_a';
      sw.label = 'Kısa devre';
      am.label = 'I_kd';
      vt.label = 'V_t';
      swt.label = 'Test';
      amt.label = 'I_t';
      const a = L.T(r1, 1);
      L.wire(L.T(sp, '−'), G, 'black');
      L.wire(L.T(sn, '+'), G, 'black');
      L.wire(L.T(u, 'V+'), L.T(sp, '+'), 'red');
      L.wire(L.T(u, 'V−'), L.T(sn, '−'), 'blue');
      L.wire(L.T(vs, '−'), G, 'black');
      L.wire(L.T(vs, '+'), L.T(r1, 0), 'red');
      L.wire(a, L.T(rg, 0), 'yellow');
      L.wire(L.T(rg, 1), L.T(u, 'IN−'), 'yellow');
      L.wire(L.T(u, 'IN−'), L.T(rf, 0), 'green');
      L.wire(L.T(rf, 1), L.T(u, 'OUT'), 'green');
      L.wire(L.T(u, 'IN+'), G, 'black');
      L.wire(a, L.T(r3, 0), 'orange');
      L.wire(L.T(r3, 1), L.T(u, 'OUT'), 'orange');
      L.wire(L.T(v, '+'), a, 'yellow');
      L.wire(L.T(v, '−'), G, 'black');
      L.wire(a, L.T(sw, 0), 'yellow');
      L.wire(L.T(sw, 1), L.T(am, 0), 'yellow');
      L.wire(L.T(am, 1), G, 'black');
      L.wire(L.T(vt, '+'), L.T(swt, 1), 'red');
      L.wire(L.T(swt, 0), L.T(amt, 1), 'red');
      L.wire(L.T(amt, 0), a, 'yellow');
      L.wire(L.T(vt, '−'), G, 'black');
      L.note('a düğümü: R₁, R_g, R₃ ve ölçü aletlerinin birleştiği nokta\nOp-amp çıkışı = −(R_f/R_g)·v_a  (bağımlı kaynak)', -2, -13);
      return L.c;
    },
    setupText: `**V_s = 3 V** → **R₁ = 2 kΩ** → **a** düğümü. Evirici op-amp (R_g = R_f = 10 kΩ → K = ${fmt(K1, 0)}) a düğümünün gerilimini ölçüp çıkışında **−K·v_a** üretiyor; **R₃ = 5 kΩ** bu çıkışı a’ya geri bağlıyor. Eşdeğeri aranan uçlar: **a–toprak**. “Kısa devre” anahtarı uçları I_kd ampermetresi üzerinden kısa devre eder; “Test” anahtarı 1 V’luk test kaynağını I_t ampermetresi üzerinden a’ya bağlar. İkisi de açık. (İki anahtarı aynı anda kapatma: test kaynağını kısa devre edersin.)`,
    steps: [
      { kind: 'calc', text: 'a–toprak uçlarından görülen Thevenin direnci kaç **Ω**? (G_th = 1/R₁ + 1/R_g + (1 + K)/R₃, K = 1)', unit: 'Ω', answer: RTH1, tol: 0.02, why: `0,5 + 0,1 + 0,4 = 1 mS → ${fmt(RTH1, 0)} Ω. Bağımlı kaynak yok sayılsaydı ${fmt(RWRONG1, 0)} Ω çıkardı.` },
      { kind: 'measure', text: 'Açık devre gerilimi V_ad = V_a kaç volt?', unit: 'V', answer: (x) => vm(x, 'V_a'), tol: 0.02, abs: 0.01, why: `v_a = (V_s/R₁)·R_th = 1,5 mA × 1 kΩ = ${fmt(VOC1, 2)} V. Op-amp çıkışı −1,5 V’tur.` },
      { text: '**Kısa devre** anahtarını kapat: a–toprak uçları ampermetre üzerinden kısa devre olsun.', hint: 'Anahtara iki kez tıkla. I_kd ampermetresi 1,5 mA göstermeli.', check: (x) => closed(x, 'Kısa devre') && !closed(x, 'Test') && Math.abs(amp(x, 'I_kd') - ISC1) <= 0.05 * ISC1, why: 'v_a = 0 olunca kontrol gerilimi sıfırlanır: bağımlı kaynak 0 V üretir, R_g ve R₃’ten akım geçmez. Kısa devre akımını yalnız V_s ve R₁ belirler.' },
      { kind: 'measure', text: 'Kısa devre akımı I_kd kaç **mA**?', unit: 'mA', answer: (x) => amp(x, 'I_kd') * 1000, tol: 0.02, abs: 0.01, why: `V_s/R₁ = 3/2000 = ${fmt(ISC1 * 1000, 1)} mA → R_th = V_ad/I_kd = 1,5 V / 1,5 mA = 1 kΩ: hesapla aynı.` },
      { text: '**Test kaynağı yöntemi:** Kısa devre anahtarını aç, bağımsız kaynağı sıfırla (**V_s = 0 V**), sonra **Test** anahtarını kapat.', hint: 'Önce Kısa devre’yi aç. V_s’yi seç → Gerilim = 0. Test anahtarını kapat. Op-amp beslemelerine dokunma: bağımlı kaynak çalışmaya devam etmeli.', check: (x) => testMode(x) && amp(x, 'I_t') > 1e-4, why: 'V_s = 0 V kısa devre demektir: R₁’in sol ucu toprağa bağlanır. Bağımlı kaynak ise hâlâ −K·v_a üretir; yöntemin bütün inceliği budur.' },
      { kind: 'measure', text: 'V_t = 1 V için test akımı I_t kaç **mA**? (Ampermetre ters bağlı olduğu için eksi gösterebilir; büyüklüğünü yaz.)', unit: 'mA', answer: (x) => amp(x, 'I_t') * 1000, tol: 0.02, abs: 0.01, why: 'I_t = V_t·G_th = 1 V × 1 mS = 1 mA → R_th = V_t/I_t = 1 kΩ. Üç yol (hesap, V_ad/I_kd, test kaynağı) aynı sonucu verdi.' },
      { text: 'Test düzeninde kal. Yalnız **R_f**’yi değiştirerek Thevenin direncini **500 Ω**’a indir (I_t = 2 mA ± %5).', hint: `G_th = 2 mS olmalı: (1 + K)/5k = 1,4 mS → K = 6 → R_f = ${fmt(RF500 / 1000, 0)} kΩ.`, check: (x) => testMode(x) && res(x, 'R₁') === D1.R1 && res(x, 'R_g') === D1.RG && res(x, 'R₃') === D1.R3 && Math.abs(amp(x, 'I_t') - 0.002) <= 1e-4, why: 'Hiçbir direnç 500 Ω’a yakın değil; eşdeğer direnci kazanç belirledi. Geri beslemeli yükselteçlerin giriş/çıkış dirençleri bu yolla istenen değere çekilir.' },
    ],
    quiz: [
      { q: 'Thevenin direnci bulunurken hangi kaynaklar sıfırlanır?', options: ['Tüm kaynaklar', 'Yalnız bağımsız kaynaklar', 'Yalnız bağımlı kaynaklar', 'Hiçbiri'], answer: 1, explain: 'Bağımlı kaynak kontrol büyüklüğüne bağlıdır; devrenin parçası olarak yerinde kalır.' },
      { q: 'Bir devrenin uçlarında V_ad = 6 V, I_kd = 4 mA ölçülüyor. R_th?', options: ['24 Ω', '667 Ω', '1,5 kΩ', '2,4 kΩ'], answer: 2, explain: 'R_th = V_ad / I_kd = 6 / 0,004 = 1500 Ω.' },
      { q: 'İçinde yalnız dirençler ve bağımlı kaynaklar olan (bağımsız kaynaksız) bir devrenin Thevenin eşdeğeri?', options: ['V_th ≠ 0, R_th = 0', 'Yalnız R_th (V_th = 0); test kaynağıyla bulunur', 'Eşdeğeri yoktur', 'Yalnız V_th'], answer: 1, explain: 'Uyaracak bağımsız kaynak olmadığından V_th = 0; R_th = V_t/I_t.' },
      { q: 'Kazancı −K olan yükseltecin girişi ile çıkışı arasına R bağlanmış. Girişten bu direnç nasıl görünür?', options: ['R·(1 + K)', 'R / (1 + K)', 'R', 'K·R'], answer: 1, explain: 'Uçlarındaki gerilim (1 + K)·v: akım (1 + K) katına çıkar (Miller etkisi).' },
    ],
    summary: ['Bağımlı kaynak: değeri devredeki bir v ya da i ile orantılı (GKGK, AKAK, GKAK, AKGK).', 'Analizde kontrol bağıntısı ek denklemdir; yalnız bağımsız kaynaklar sıfırlanır.', 'R_th = V_ad / I_kd ya da test kaynağı ile V_t / I_t.', 'Bağımlı kaynak eşdeğer direnci değiştirir: burada R₃ → R₃/(1 + K).'],
  },

  // ------------------------------------------------------------------ 29.2
  {
    id: 'l29-ikikapili',
    level: 29,
    title: '29.2 İki kapılı devre parametreleri: z, h, ABCD ve kaskad',
    tagline: 'Kutunun içini açmadan dört sayıyla tanı',
    duration: '40 dk',
    parts: ['Ayarlı kaynak (12 V)', 'İki T ağı (6 direnç)', '2 ampermetre', '2 voltmetre', '2 anahtar'],
    goals: ['Açık devre deneyiyle z parametrelerini ölçmek', 'Kısa devre deneyiyle h₁₁, h₂₁ ve B parametrelerini bulmak', 'T ağının parametrelerini eleman değerlerinden yazmak', 'Kaskad bağlantıda ABCD matrislerinin çarpıldığını doğrulamak'],
    theory: [
      { h: 'Neden önemli?' },
      { p: 'Bir yükselteç katının, bir anten eşleme ağının ya da yüz kilometrelik bir enerji hattının içini her seferinde baştan çözmek zorunda değilsin. İki kapıda yapılan birkaç dış ölçüm, o kutuyu hangi kaynağa ve hangi yüke bağlarsan bağla davranışını kestirmeye yeter. Transistör katalogları h parametrelerini, enerji hattı hesapları ABCD sabitlerini bu yüzden verir. Bu dersin anahtar fikri: bir kutuyu dört sayıyla tanımlamak ve kutular art arda bağlanınca matrisleri çarpmak.' },
      { h: 'İki kapılı devre' },
      { p: 'Giriş kapısı (V₁, I₁) ve çıkış kapısı (V₂, I₂) olan doğrusal bir devre, içindeki eleman sayısı ne olursa olsun **dört parametreyle** tümüyle tanımlanır. Akımlar her iki kapıda da devreye **giren** yönde pozitif alınır. Hangi iki büyüklüğün bağımsız seçildiğine göre farklı parametre takımları çıkar.' },
      { fig: tFig, caption: 'T ağı ve kapı büyüklüklerinin yönleri. I₂ devreye giren yönde tanımlıdır.' },
      { p: '**Neden dört sayı?** İçinde bağımsız kaynak olmayan doğrusal bir devrede dört kapı büyüklüğünden ikisini dışarıdan dayatırsan öbür ikisi kesinleşir. Süperpozisyona göre her biri, dayatılan ikisinin doğrusal birleşimidir. Örneğin I₁ ve I₂’yi akım kaynaklarıyla verirsen V₁ = z₁₁·I₁ + z₁₂·I₂ olur; I₂ = 0 alınca z₁₁ = V₁/I₁ kalır. Ölçme koşulu tanımın kendisinden çıkar: bir parametreyi yalnız bırakmak için öbür bağımsız büyüklük sıfırlanır. Hangi ikiliyi seçeceğin kullanıma bağlıdır: iki kutu seri bağlanacaksa akımları ortaktır (z uygun), paralel bağlanacaksa gerilimleri ortaktır (y uygun).' },
      { table: { head: ['Takım', 'Denklemler', 'Ölçme koşulu', 'Nerede kullanılır'], rows: [['z (empedans)', 'V₁ = z₁₁I₁ + z₁₂I₂\nV₂ = z₂₁I₁ + z₂₂I₂', 'Karşı kapı **açık** (I = 0)', 'Seri bağlı iki kapılılar'], ['y (admitans)', 'I₁ = y₁₁V₁ + y₁₂V₂\nI₂ = y₂₁V₁ + y₂₂V₂', 'Karşı kapı **kısa** (V = 0)', 'Paralel bağlı iki kapılılar'], ['h (hibrit)', 'V₁ = h₁₁I₁ + h₁₂V₂\nI₂ = h₂₁I₁ + h₂₂V₂', 'Çıkış kısa / giriş açık', 'Transistör (h_fe = β, h_ie)'], ['ABCD (iletim)', 'V₁ = A·V₂ − B·I₂\nI₁ = C·V₂ − D·I₂', 'Çıkış açık (A, C) / kısa (B, D)', 'Kaskad bağlantı, iletim hatları']] } },
      { h: 'T ağının parametreleri' },
      { formula: 'z₁₁ = R_a + R_c      z₂₂ = R_b + R_c      z₁₂ = z₂₁ = R_c', where: 'Çıkış açıkken (I₂ = 0) R_b’den akım geçmez: V₂ = R_c·I₁ ve V₁ = (R_a + R_c)·I₁.' },
      { formula: 'A = 1 + R_a/R_c     B = R_a + R_b + R_a·R_b/R_c     C = 1/R_c     D = 1 + R_b/R_c', where: 'Karşılıklı (resiprok) devrede z₁₂ = z₂₁ ve AD − BC = 1. Yalnız R, L, C ve trafo içeren her devre karşılıklıdır; bağımlı kaynak bu simetriyi bozar.' },
      { p: '**Türetme.** Çıkış açıkken (I₂ = 0): A = V₁/V₂ = (R_a + R_c)/R_c ve C = I₁/V₂ = 1/R_c. Çıkış kısayken (V₂ = 0): girişten görülen direnç R_a + R_b ‖ R_c, akım bölücüden −I₂ = I₁·R_c/(R_b + R_c). Bunlardan D = I₁/(−I₂) = (R_b + R_c)/R_c ve B = V₁/(−I₂) = (R_a + R_b ‖ R_c)·(R_b + R_c)/R_c = R_a + R_b + R_a·R_b/R_c. Ölçmek yerine z biliniyorsa dönüşüm tablosu kullanılır (Δz = z₁₁·z₂₂ − z₁₂·z₂₁):' },
      { table: { head: ['ABCD', 'z cinsinden', 'Fiziksel anlamı'], rows: [['A', 'z₁₁ / z₂₁', 'Açık çıkışta gerilim oranı V₁/V₂'], ['B', 'Δz / z₂₁', 'Kısa çıkışta geçiş direnci V₁/(−I₂)'], ['C', '1 / z₂₁', 'Açık çıkışta geçiş iletkenliği I₁/V₂'], ['D', 'z₂₂ / z₂₁', 'Kısa çıkışta akım oranı I₁/(−I₂)']] } },
      { p: `Bu derste R_a = 1 kΩ, R_b = 2 kΩ, R_c = 3 kΩ: z₁₁ = ${fmt(Z11 / 1000, 0)} kΩ, z₂₁ = ${fmt(Z21 / 1000, 0)} kΩ; A = ${fmt(AP, 3)}, B = ${fmt(BP, 0)} Ω, C = ${fmt(CP * 1000, 3)} mS, D = ${fmt(DP, 3)} (AD − BC = ${fmt(AP * DP - BP * CP, 0)}).` },
      { h: 'Yüklü iki kapılı ve kaskad bağlantı' },
      { p: 'Çıkışa R_L bağlanınca V₂ = −I₂·R_L olur. ABCD denklemlerine konunca V₁ = (A + B/R_L)·V₂ ve I₁ = (C + D/R_L)·V₂ bulunur; oranlarından gerilim kazancı ve giriş direnci çıkar:' },
      { formula: 'V₂ / V₁ = R_L / (A·R_L + B)        R_giriş = (A·R_L + B) / (C·R_L + D)', where: 'R_L → ∞ (açık) için V₂/V₁ = 1/A ve R_giriş = A/C = z₁₁; R_L = 0 (kısa) için R_giriş = B/D. Kaskadın ikinci katı birinciye tam olarak böyle bir yük gibi görünür.' },
      { fig: cascFig, caption: 'Kaskad: birinci katın çıkış ikilisi (V₂, −I₂), ikinci katın giriş ikilisidir (V₁′, I₁′).' },
      { formula: '[A B; C D]_toplam = [A₁ B₁; C₁ D₁] · [A₂ B₂; C₂ D₂]   →   A_top = A₁A₂ + B₁C₂', where: 'Birinci katın çıkış büyüklükleri ikinci katın giriş büyüklükleridir; ABCD takımı tam bunun için tanımlanmıştır.' },
      { p: '**Neden −I₂?** ABCD tanımında çıkış akımı devreden **çıkan** yönde (−I₂) yazılır. Böylece birinci katın (V₂, −I₂) ikilisi ikinci katın (V₁′, I₁′) ikilisiyle birebir aynı olur ve [V₁; I₁] = T₁·[V₂; −I₂] = T₁·T₂·[V₃; −I₃] yazılabilir. Çarpım sırası önemlidir (kaynağa yakın kat solda): matris çarpımı değişmeli değildir, farklı iki kat yer değiştirirse sonuç da değişir.' },
      { h: 'Çözümlü örnekler' },
      {
        example: {
          title: 'Örnek 1: T ağının z ve ABCD parametreleri',
          q: 'R_a = 200 Ω, R_b = 300 Ω, R_c = 600 Ω olan T ağının z parametrelerini yaz, dönüşüm tablosuyla ABCD’yi bul ve karşılıklılığı (AD − BC = 1) denetle.',
          given: ['R_a = 200 Ω, R_b = 300 Ω, R_c = 600 Ω'],
          steps: [
            `z₁₁ = R_a + R_c = ${fmt(X21Z.z11, 0)} Ω, z₂₂ = R_b + R_c = ${fmt(X21Z.z22, 0)} Ω, z₁₂ = z₂₁ = ${fmt(X21Z.z21, 0)} Ω.`,
            `Δz = ${fmt(X21Z.z11, 0)} × ${fmt(X21Z.z22, 0)} − ${fmt(X21Z.z21, 0)}² = ${fmt(X21DZ / 1e5, 1)}·10⁵ Ω².`,
            `A = ${fmt(X21Z.z11, 0)}/${fmt(X21Z.z21, 0)} = ${fmt(X21A, 3)}, B = Δz/z₂₁ = ${fmt(X21B, 0)} Ω, C = 1/${fmt(X21Z.z21, 0)} = ${fmt(X21C * 1000, 3)} mS, D = ${fmt(X21Z.z22, 0)}/${fmt(X21Z.z21, 0)} = ${fmt(X21D, 2)}.`,
            `Denetim: B = R_a + R_b + R_a·R_b/R_c = 200 + 300 + 100 = ${fmt(X21.RA + X21.RB + (X21.RA * X21.RB) / X21.RC, 0)} Ω. AD − BC = ${fmt(X21A * X21D, 3)} − ${fmt(X21B * X21C, 3)} = ${fmt(X21A * X21D - X21B * X21C, 3)}.`,
          ],
          result: 'İki yol (eleman formülü ve z’den dönüşüm) aynı ABCD’yi verdi; determinantın 1 çıkması devrenin karşılıklı olduğunu doğruluyor.',
          verify: [X21A * X21D - X21B * X21C, 1, 1e-9],
        },
      },
      {
        example: {
          title: 'Örnek 2: Uygulamadaki T ağı, 6 kΩ yükle',
          q: `Uygulamadaki T ağının (A = ${fmt(AP, 3)}, B ≈ ${fmt(BP / 1000, 2)} kΩ, C = ${fmt(CP * 1000, 3)} mS, D = ${fmt(DP, 3)}) kapı 2’sine 6 kΩ’luk bir direnç bağlanıyor. V₁ = 12 V iken V₂, giriş direnci ve I₁ ne olur?`,
          given: ['V₁ = 12 V', 'R_L = 6 kΩ'],
          steps: [
            `A·R_L + B = ${fmt(AP, 3)} × 6 kΩ + ${fmt(BP / 1000, 3)} kΩ = ${fmt((AP * X22RL + BP) / 1000, 3)} kΩ.`,
            `V₂ = V₁ · R_L / (A·R_L + B) = 12 × 6 / ${fmt((AP * X22RL + BP) / 1000, 3)} ≈ ${fmt(X22V2, 2)} V.`,
            `C·R_L + D = ${fmt(CP * X22RL, 1)} + ${fmt(DP, 3)} = ${fmt(CP * X22RL + DP, 3)} → R_giriş = ${fmt((AP * X22RL + BP) / 1000, 3)} kΩ / ${fmt(CP * X22RL + DP, 3)} ≈ ${fmt(X22RIN / 1000, 2)} kΩ.`,
            `I₁ = 12 V / ${fmt(X22RIN / 1000, 2)} kΩ ≈ ${fmt((T2.V1 / X22RIN) * 1000, 2)} mA. Denetim (eleman düzeyinde): R_c ‖ (R_b + R_L) = 3k ‖ 8k, R_a ile seri → ${fmt((T2.RA + par(T2.RC, T2.RB + X22RL)) / 1000, 2)} kΩ.`,
          ],
          result: `Yük, açık devre gerilimini ${fmt((T2.V1 * Z21) / Z11, 0)} V’tan ≈ ${fmt(X22V2, 2)} V’a indirdi ve giriş direncini ${fmt(Z11 / 1000, 0)} kΩ’dan ≈ ${fmt(X22RIN / 1000, 2)} kΩ’a düşürdü. Simülatörde kapı 2’ye 6 kΩ eklenince aynı V₂ ve I₁ okunur.`,
          verify: [X22RIN, T2.RA + par(T2.RC, T2.RB + X22RL), 1e-9],
        },
      },
      {
        example: {
          title: 'Örnek 3: Transistörün h parametreleriyle kazanç',
          q: 'Ortak emetörlü bir katta h_ie = 2 kΩ, h_fe = 150, h_re ≈ 0, h_oe = 20 µS. Kolektöre R_L = 3 kΩ yük bağlı. Akım kazancı A_i = I₂/I₁ ve gerilim kazancı A_v = V₂/V₁ nedir?',
          given: ['h_ie = 2 kΩ, h_fe = 150', 'h_re ≈ 0, h_oe = 20 µS', 'R_L = 3 kΩ'],
          steps: [
            'Çıkış denklemi I₂ = h_fe·I₁ + h_oe·V₂, yük V₂ = −I₂·R_L. Yerine koy: I₂·(1 + h_oe·R_L) = h_fe·I₁.',
            `A_i = h_fe / (1 + h_oe·R_L) = 150 / ${fmt(1 + X23.hoe * X23.RL, 2)} ≈ ${fmt(X23AI, 1)}.`,
            'Giriş denklemi (h_re = 0): V₁ = h_ie·I₁.',
            `A_v = V₂/V₁ = −A_i·R_L / h_ie = −${fmt(X23AI, 1)} × 3 / 2 ≈ ${fmtS(X23AV, 0)}.`,
          ],
          result: `A_i ≈ ${fmt(X23AI, 1)}, A_v ≈ ${fmtS(X23AV, 0)} (eksi: çıkış girişe göre ters fazlı). h_oe, yani transistörün çıkış iletkenliği, akım kazancını h_fe’nin biraz altına çeker. Bağımlı kaynak (h_fe) içerdiği için bu iki kapılı karşılıklı değildir.`,
          verify: [X23AV, -(X23.hfe * X23.RL) / (X23.hie * (1 + X23.hoe * X23.RL)), 1e-9],
        },
      },
      { h: 'Sık yapılan hatalar ve gerçek dünya' },
      { box: 'mistake', text: `Kaskad iki katın gerilim oranını A₁·A₂ sanmak. İkinci kat birinciyi **yükler**; doğru sonuç A₁A₂ + B₁C₂’dir. Buradaki özdeş iki T için A² = ${fmt(AP * AP, 2)} ama A_top = ${fmt(ATOT, 0)}.` },
      { box: 'mistake', title: 'I₂ yönü', text: 'I₂ devreye giren yönde tanımlıdır. Kısa devre deneyinde akım kapı 2’den dışarı akıyorsa I₂ negatif yazılır; işaret atlanırsa h₂₁ pozitif, B negatif çıkar ve dönüşüm formülleri tutarsızlaşır.' },
      { box: 'mistake', title: 'Ölçme koşulunu karıştırmak', text: 'z parametreleri karşı kapı açıkken, y parametreleri karşı kapı kısayken ölçülür. Örneğin z₂₁’i çıkış kısa devreyken ölçmeye çalışırsan V₂ = 0 olduğundan anlamlı bir oran elde edemezsin.' },
      { box: 'note', title: 'Simülatör ve gerçek dünya', text: 'Bu derste dirençler idealdir. Ampermetrenin iç direnci 0,01 Ω, voltmetreninki 10 MΩ’dur: “açık” kapıdan yine de mikroamper düzeyinde akım geçer, ölçümler hesaptan yüz binde birkaç sapar. Yüksek frekansta bir kapıyı gerçekten açık ya da kısa yapmak zorlaşır (kablo sığası, tel endüktansı); RF mühendisleri bu yüzden kapıları 50 Ω’la sonlandırarak S parametrelerini ölçer. S parametreleri ve frekansa bağlı parazitik etkiler bu simülatörde **modellenmez**.' },
      { recap: ['Doğrusal, kaynaksız bir iki kapılı dört parametreyle tanımlanır; akımlar iki kapıda da devreye giren yönde pozitiftir.', 'Her parametre, karşı kapıdaki bağımsız büyüklük sıfırlanarak ölçülür: z açık devre, y kısa devre, h ve ABCD karma.', 'T ağı: z₁₁ = R_a + R_c, z₂₂ = R_b + R_c, z₁₂ = z₂₁ = R_c; ABCD’ye A = z₁₁/z₂₁, B = Δz/z₂₁, C = 1/z₂₁, D = z₂₂/z₂₁ ile geçilir.', 'Yüklü kapı: V₂/V₁ = R_L/(A·R_L + B), R_giriş = (A·R_L + B)/(C·R_L + D).', 'Kaskadda ABCD matrisleri sırayla çarpılır; yükleme etkisi B₁C₂ teriminde kendiliğinden hesaba girer.', 'Karşılıklı devrede z₁₂ = z₂₁ ve AD − BC = 1; bağımlı kaynak bu eşitliği bozar.'] },
      {
        check: [
          { q: 'Bir iki kapılıda z₁₂ ≠ z₂₁ ölçüyorsun. İçinde ne olabilir?', a: 'Bağımlı kaynak içeren aktif bir eleman (transistör, op-amp). Yalnız R, L, C ve trafodan oluşan devreler karşılıklıdır.' },
          { q: 'Uygulamadaki T ağında z₂₂’yi ölçmek için hangi deneyi yapardın, ne bulmayı beklersin?', a: `Kaynağı kapı 2’ye taşı, kapı 1’i açık bırak (I₁ = 0), V₂/I₂’yi ölç: z₂₂ = R_b + R_c = ${fmt((T2.RB + T2.RC) / 1000, 0)} kΩ.` },
          { q: 'Simetrik (z₁₁ = z₂₂) ve karşılıklı bir devrede ABCD parametrelerinden hangi ikisi kesin eşittir?', a: 'A = z₁₁/z₂₁ ve D = z₂₂/z₂₁ olduğundan A = D.' },
          { q: 'Uygulamadaki iki özdeş T kaskad bağlıyken toplam B kaçtır?', a: `B_top = A·B + B·D = B·(A + D) = ${fmt(BP / 1000, 3)} kΩ × ${fmt(AP + DP, 0)} = ${fmt((BP * (AP + DP)) / 1000, 0)} kΩ (matris çarpımının sağ üst elemanı).` },
          { q: 'Kaskad hesaplarında neden z yerine ABCD kullanılır?', a: 'z ile kaskad için ara kapının büyüklüklerini denklemlerden ayrıca yok etmek gerekir. ABCD’de bir katın çıkış ikilisi tam olarak sonrakinin giriş ikilisi olduğundan iş tek bir matris çarpımına iner.' },
        ],
      },
    ],
    setup() {
      const L = lab();
      const s = L.add('dcsupply', { voltage: T2.V1 }, -15, 1, 1);
      const a1 = L.add('ammeter', {}, -12, -4);
      const ra = L.add('resistor', { resistance: T2.RA }, -8, -4);
      const rc = L.add('resistor', { resistance: T2.RC }, -5, 0, 1);
      const rb = L.add('resistor', { resistance: T2.RB }, -2, -4);
      const v2 = L.add('voltmeter', {}, 1, 1, 1);
      const sk = L.add('switch', { closed: false }, 1, -8);
      const a2 = L.add('ammeter', {}, 5, -8);
      const sc = L.add('switch', { closed: false }, 4, -4);
      const ra2 = L.add('resistor', { resistance: T2.RA }, 8, -4);
      const rc2 = L.add('resistor', { resistance: T2.RC }, 11, 0, 1);
      const rb2 = L.add('resistor', { resistance: T2.RB }, 14, -4);
      const v3 = L.add('voltmeter', {}, 17, 1, 1);
      const g = L.add('ground', {}, -5, 6);
      const G = L.T(g, 0);
      s.label = 'V₁';
      a1.label = 'I₁';
      ra.label = 'R_a';
      rb.label = 'R_b';
      rc.label = 'R_c';
      v2.label = 'V₂';
      sk.label = 'Kısa devre';
      a2.label = 'I₂';
      sc.label = 'Kaskad';
      ra2.label = 'R_a2';
      rb2.label = 'R_b2';
      rc2.label = 'R_c2';
      v3.label = 'V₃';
      L.wire(L.T(s, '+'), L.T(a1, 0), 'red');
      L.wire(L.T(a1, 1), L.T(ra, 0), 'red');
      L.wire(L.T(ra, 1), L.T(rc, 0), 'orange');
      L.wire(L.T(ra, 1), L.T(rb, 0), 'orange');
      L.wire(L.T(rc, 1), G, 'black');
      L.wire(L.T(s, '−'), G, 'black');
      const p2 = L.T(rb, 1);
      L.wire(L.T(v2, '+'), p2, 'yellow');
      L.wire(L.T(v2, '−'), G, 'black');
      L.wire(p2, L.T(sk, 0), 'yellow');
      L.wire(L.T(sk, 1), L.T(a2, 0), 'yellow');
      L.wire(L.T(a2, 1), G, 'black');
      L.wire(p2, L.T(sc, 0), 'green');
      L.wire(L.T(sc, 1), L.T(ra2, 0), 'green');
      L.wire(L.T(ra2, 1), L.T(rc2, 0), 'orange');
      L.wire(L.T(ra2, 1), L.T(rb2, 0), 'orange');
      L.wire(L.T(rc2, 1), G, 'black');
      L.wire(L.T(v3, '+'), L.T(rb2, 1), 'blue');
      L.wire(L.T(v3, '−'), G, 'black');
      L.note('1. kat: R_a–R_c–R_b (T ağı) · Kapı 2: V₂ voltmetresinin uçları\n2. kat (özdeş) “Kaskad” anahtarıyla eklenir', 0, 9);
      return L.c;
    },
    setupText: '**V₁ = 12 V** kaynak, I₁ ampermetresi üzerinden bir **T ağını** (R_a = 1 kΩ, R_b = 2 kΩ, R_c = 3 kΩ) besliyor. Kapı 2 şu an **açık**: V₂ voltmetresi açık devre gerilimini gösteriyor. “Kısa devre” anahtarı kapı 2’yi I₂ ampermetresi üzerinden kısa devre eder; “Kaskad” anahtarı özdeş ikinci T ağını ekler (çıkışı V₃).',
    steps: [
      { kind: 'measure', text: 'Kapı 2 açıkken giriş akımı I₁ kaç **mA**?', unit: 'mA', answer: (x) => amp(x, 'I₁') * 1000, tol: 0.02, abs: 0.01, why: `z₁₁ = V₁/I₁ = 12 V / ${fmt(I1OPEN * 1000, 0)} mA = ${fmt(Z11 / 1000, 0)} kΩ = R_a + R_c. R_b’den akım geçmediği için sonuca girmez.` },
      { kind: 'calc', text: 'V₂ voltmetresini oku ve z₂₁ = V₂ / I₁ değerini **kΩ** olarak hesapla.', unit: 'kΩ', answer: Z21 / 1000, tol: 0.02, why: `V₂ = 9 V → 9 / 3 mA = ${fmt(Z21 / 1000, 0)} kΩ = R_c: iki kapının ortak kolu. Aynı ölçümden A = V₁/V₂ = 12/9 = ${fmt(AP, 3)}.` },
      { text: '**Kısa devre deneyi:** “Kısa devre” anahtarını kapat (V₂ = 0).', hint: 'Anahtara iki kez tıkla; V₂ voltmetresi 0 V, I₂ ampermetresi ≈ 3,27 mA göstermeli.', check: (x) => closed(x, 'Kısa devre') && !closed(x, 'Kaskad') && Math.abs(amp(x, 'I₂') - I2SC) <= 0.05 * I2SC, why: `Girişten görülen direnç artık h₁₁ = R_a + R_b ‖ R_c = ${fmt(H11 / 1000, 1)} kΩ: I₁ ${fmt((T2.V1 / H11) * 1000, 2)} mA’ya çıktı.` },
      { kind: 'measure', text: 'Kısa devre edilen kapıdan geçen akımın büyüklüğü |I₂| kaç **mA**?', unit: 'mA', answer: (x) => amp(x, 'I₂') * 1000, tol: 0.02, abs: 0.01, why: `Akım bölücü: I₁ · R_c/(R_b + R_c) = ${fmt((T2.V1 / H11) * 1000, 2)} × 0,6 ≈ ${fmt(I2SC * 1000, 2)} mA. B = V₁/|I₂| = 12 V / ${fmt(I2SC * 1000, 2)} mA ≈ ${fmt(BP, 0)} Ω.` },
      { kind: 'calc', text: 'İleri akım kazancı h₂₁ = I₂ / I₁ kaç? (**İşaretiyle**: I₂ devreye giren yönde tanımlı.)', unit: '', answer: H21, tol: 0.03, why: `Akım kapı 2’den dışarı çıkıyor: I₂ negatif. h₂₁ = −R_c/(R_b + R_c) = ${fmt(H21, 1)}. Pasif devrede |h₂₁| ≤ 1; transistörde aynı parametre β’dır (≈ 100–300).` },
      { text: '**Kaskad:** “Kısa devre” anahtarını aç, “Kaskad” anahtarını kapat. İkinci katın açık devre çıkışı V₃ voltmetresinde.', hint: 'Önce Kısa devre’yi aç, sonra Kaskad’ı kapat. V₃ ≈ 4 V olmalı.', check: (x) => closed(x, 'Kaskad') && !closed(x, 'Kısa devre') && Math.abs(vm(x, 'V₃') - T2.V1 / ATOT) <= 0.1, why: `V₂ artık 9 V değil ≈ 5,33 V: ikinci kat (giriş direnci 4 kΩ) birinciyi yükledi. Bu yüzden toplam oran A·A değildir.` },
      { kind: 'calc', text: 'İki özdeş katın toplam A parametresi (A_top = A·A + B·C = V₁/V₃) kaç?', unit: '', answer: ATOT, tol: 0.02, why: `(${fmt(AP, 3)})² + ${fmt(BP, 0)} × ${fmt(CP * 1000, 3)} mS = ${fmt(AP * AP, 3)} + ${fmt(BP * CP, 3)} = ${fmt(ATOT, 0)} → V₃ = 12/3 = 4 V: voltmetreyle aynı.` },
    ],
    quiz: [
      { q: 'z₁₁ nasıl ölçülür?', options: ['Çıkış kısa devre iken V₁/I₁', 'Çıkış açık iken V₁/I₁', 'Giriş açık iken V₂/I₂', 'Çıkış açık iken V₂/V₁'], answer: 1, explain: 'z parametreleri karşı kapı açıkken (I₂ = 0) ölçülür.' },
      { q: 'R_a = 10 Ω, R_b = 20 Ω, R_c = 30 Ω olan T ağında z₂₂?', options: ['30 Ω', '40 Ω', '50 Ω', '60 Ω'], answer: 2, explain: 'z₂₂ = R_b + R_c = 50 Ω.' },
      { q: 'Kaskad bağlı iki kapılılarda hangi parametre matrisleri doğrudan çarpılır?', options: ['z', 'y', 'h', 'ABCD'], answer: 3, explain: 'Bir katın çıkışı (V₂, −I₂) ötekinin girişidir: iletim (ABCD) matrisleri çarpılır.' },
      { q: 'Karşılıklı (resiprok) bir iki kapılı için hangisi doğrudur?', options: ['z₁₁ = z₂₂', 'z₁₂ = z₂₁ ve AD − BC = 1', 'h₂₁ = 1', 'B = C'], answer: 1, explain: 'z₁₁ = z₂₂ ise devre ayrıca simetriktir; karşılıklılık z₁₂ = z₂₁ demektir.' },
    ],
    summary: ['İki kapılı devre dört parametreyle tanımlanır; akımlar devreye giren yönde pozitiftir.', 'z: açık devre deneyi; y: kısa devre deneyi; h: karma; ABCD: iletim.', 'T ağı: z₁₁ = R_a + R_c, z₂₂ = R_b + R_c, z₁₂ = z₂₁ = R_c.', 'Kaskadda ABCD matrisleri çarpılır: A_top = A₁A₂ + B₁C₂ (yükleme dahil).'],
  },

  // ------------------------------------------------------------------ 29.3
  {
    id: 'l29-ucfaz',
    level: 29,
    title: '29.3 Üç fazlı sistemler: yıldız bağlantı, √3 ve nötr akımı',
    tagline: '120° aralıklı üç sinüs',
    duration: '45 dk',
    parts: ['Sinyal jeneratörü (50 Hz sinüs)', '2 × LM358 (izleyici + iki faz kaydırıcı)', '±9 V çift besleme', 'Yıldız bağlı yük (3 × 1 kΩ)', 'Nötr şöntü (1 Ω) ve anahtarı', '3 multimetre (AC)', 'Osiloskop'],
    goals: ['Dengeli üç fazlı gerilimleri fazörle yazmak', 'Yıldız bağlantıda hat gerilimi = √3 × faz gerilimi ilişkisini ölçmek', 'Dengeli yükte nötr akımının sıfır olduğunu, dengesiz yükte fazör toplamı kadar aktığını göstermek', 'Nötrü kopuk dengesiz yükte yıldız noktası kaymasını hesaplamak'],
    theory: [
      { h: 'Neden önemli?' },
      { p: 'Evine gelen 230 V aslında üç fazlı bir sistemin tek bir fazıdır: apartman panosuna üç faz ve bir nötr gelir, daireler fazlara paylaştırılır. Santraldeki generatörden fabrikadaki motora kadar enerji neredeyse her yerde üç fazla üretilir ve taşınır. Bunun iki nedeni var: aynı gücü taşımak için tek fazlıdan daha az iletken gerekir ve dengeli üç fazın toplam anlık gücü **sabittir**, bu yüzden motorlar titreşmeden döner. Bu derste fazörlerle hat gerilimini, nötr akımını ve nötr kopmasının neden cihaz yaktığını çözeceksin.' },
      { h: 'Dengeli üç fazlı kaynak' },
      { formula: 'V_AN = V_f∠0°      V_BN = V_f∠−120°      V_CN = V_f∠+120°      V_AN + V_BN + V_CN = 0', where: 'V_f: faz (faz–nötr) geriliminin RMS değeri. Sıra A-B-C (pozitif sıra): B, A’dan 120° geridedir.' },
      { p: '**Toplam neden sıfır?** 1∠0° + 1∠−120° + 1∠120° = 1 + (−0,5 − j0,866) + (−0,5 + j0,866) = 0: eşit uzunluklu üç fazör uç uca eklenince eşkenar üçgen kapanır. Zaman düzleminde de her an sin θ + sin(θ − 120°) + sin(θ + 120°) = 0’dır. **Faz sırası** (A-B-C mi, A-C-B mi) üç fazlı motorun dönüş yönünü belirler: iki fazın yeri değişirse dönen manyetik alan, dolayısıyla motor ters döner.' },
      { fig: phasePlot, caption: 'Üç faz gerilimi: her an toplamları sıfırdır.' },
      { h: 'Hat ve faz büyüklükleri' },
      { p: '**Faz gerilimi** bir faz ile nötr arasındaki, **hat gerilimi** iki faz arasındaki gerilimdir. Yıldız (Y) bağlantıda her yük bir faz ile nötr arasındadır; üçgen (Δ) bağlantıda her yük iki faz arasındadır ve nötr kullanılmaz.' },
      { fig: starFig, caption: 'Hat gerilimi iki faz geriliminin fazör farkıdır: 2·V_f·cos 30° = √3·V_f.' },
      { formula: 'V_AB = V_f∠0° − V_f∠−120° = V_f·(1,5 + j0,866) = √3·V_f∠30°', where: '|1,5 + j0,866| = √(2,25 + 0,75) = √3. Geometrik bakış: kenarları V_f ve aradaki açı 120° olan ikizkenar üçgenin tabanı 2·V_f·cos 30°’dir.' },
      { table: { head: ['Bağlantı', 'Gerilim', 'Akım'], rows: [['Yıldız (Y)', 'V_h = √3 · V_f', 'I_h = I_f'], ['Üçgen (Δ)', 'V_h = V_f', 'I_h = √3 · I_f']] } },
      { formula: 'P = 3·V_f·I_f·cos φ = √3·V_h·I_h·cos φ      Z_Δ = 3·Z_Y', where: 'Dengeli Δ yük, kol empedansı üçte biri olan Y yüke eşdeğerdir; dengeli sistem tek faz eşdeğeriyle çözülür.' },
      { p: '**Anlık güç neden sabit?** Dirençsel yükte bir fazın anlık gücü v²/R = (V_m²/2R)·(1 − cos(2ωt − 2θ_k))’dir: 2ω frekansıyla sıfır ile tepe arasında salınır. Üç fazda kosinüs terimlerinin açıları 2·120° = 240° aralıklıdır; bu üç terim de dengeli bir üçlü oluşturur ve toplamları sıfırdır. Geriye sabit 3·V_m²/(2R) = 3·V_f²/R kalır. Tek fazlı bir motor bu yüzden 100 Hz’lik bir moment dalgalanmasıyla çalışır, üç fazlı motor çalışmaz.' },
      { h: 'Nötr akımı ve dengesiz yük' },
      { formula: 'I_N = I_A + I_B + I_C = V_AN/Z_A + V_BN/Z_B + V_CN/Z_C', where: 'Z_A = Z_B = Z_C ise toplam sıfırdır: nötr iletkeni akım taşımaz. Yükler farklıysa fark nötrden döner.' },
      { formula: 'Nötr yoksa (Millman):   V_N′N = (Y_A·V_AN + Y_B·V_BN + Y_C·V_CN) / (Y_A + Y_B + Y_C)', where: 'Yıldız noktası N′ kayar: ağır yüklü fazın gerilimi düşer, hafif yüklülerin yükselir. Binalarda “nötr kopması” bu yüzden cihaz yakar.' },
      { p: '**Millman’ın kaynağı:** nötr teli yokken yıldız noktası N′, gerilimi bilinmeyen tek bir düğümdür. Bu düğümde KAY yazılır: Σ (V_kN − V_N′N)·Y_k = 0, buradan V_N′N = Σ Y_k·V_kN / Σ Y_k. Yük dengeliyse pay, dengeli üçlünün toplamı olduğundan sıfırdır: N′ nötr potansiyelinde kalır ve nötr teli kopsa bile hiçbir şey değişmez. Dengesiz yükte ise her fazın yükü V_kN − V_N′N görür.' },
      { box: 'tip', text: `**Simülatör notu:** parça kutusunda üç fazlı kaynak ve faz açısı ayarı yoktur. Bu derste üç faz, tek bir 50 Hz sinüsten **tüm geçiren** (all-pass) op-amp katlarıyla üretilir: H = (1 − jωRC)/(1 + jωRC), genlik 1, faz −2·arctan(ωRC). ωRC = √3 (C = 1 µF, R = ${RPH3} Ω) her katta tam −120° verir. Düzenek yalnız 50 Hz’de dengelidir; jeneratör frekansını değiştirme.` },
      { h: 'Çözümlü örnekler' },
      {
        example: {
          title: 'Örnek 1: Üçgen yük ve yıldız eşdeğeri',
          q: 'Hat gerilimi 400 V olan dengeli şebekeye, her kolu 60 Ω olan üçgen bağlı bir ısıtıcı bağlanıyor. Kol akımı, hat akımı ve toplam güç nedir? Sonucu yıldız eşdeğeriyle denetle.',
          given: ['V_h = 400 V', 'Z_Δ = 60 Ω (dirençsel)'],
          steps: [
            `Üçgende her kol hat gerilimini görür: I_f = 400 / 60 ≈ ${fmt(X31IF, 2)} A.`,
            `Hat akımı iki kol akımının fazör farkıdır: I_h = √3·I_f ≈ ${fmt(X31IH, 2)} A.`,
            `P = 3·V_f·I_f = 3 × 400 × ${fmt(X31IF, 2)} ≈ ${fmt(X31P / 1000, 1)} kW (cos φ = 1).`,
            `Denetim: Z_Y = 60/3 = 20 Ω, faz gerilimi 400/√3 ≈ ${fmt(X31.VH / Math.sqrt(3), 1)} V → I = ${fmt(X31.VH / Math.sqrt(3), 1)} / 20 ≈ ${fmt(X31IY, 2)} A: hat akımıyla aynı.`,
          ],
          result: `Hat akımı ≈ ${fmt(X31IH, 2)} A, güç ${fmt(X31P / 1000, 1)} kW. Aynı üç direnç yıldız bağlansaydı her biri yalnız ${fmt(X31.VH / Math.sqrt(3), 0)} V görür, güç üçte bire inerdi.`,
          verify: [X31IY, X31IH, 1e-9],
        },
      },
      {
        example: {
          title: 'Örnek 2: Dengesiz yükte nötr akımı',
          q: 'Uygulama devresinde nötr bağlıyken R_A = R_C = 1 kΩ bırakılıp yalnız R_B = 2 kΩ yapılsaydı (V_f = 5/√2 V) nötr akımı kaç mA olurdu?',
          given: [`V_f = 5/√2 ≈ ${fmt(VF3, 2)} V (RMS)`, 'R_A = R_C = 1 kΩ, R_B = 2 kΩ'],
          steps: [
            'Nötr bağlı olduğundan her yük kendi faz gerilimini görür; akımlar I_k = V_kN / R_k.',
            'I_B’yi iki parçaya ayır: V_BN/2k = V_BN/1k − V_BN/2k. Üç adet V/1k terimi dengeli bir üçlüdür, toplamı sıfır.',
            `Geriye I_N = −V_BN / 2 kΩ kalır: büyüklüğü V_f / 2 kΩ = ${fmt(VF3, 3)} / 2000 ≈ ${fmt(X32IN, 2)} mA, açısı −120° + 180° = 60°.`,
          ],
          result: `|I_N| ≈ ${fmt(X32IN, 2)} mA. Faz akımlarının büyüklükleri toplamı ≈ ${fmt((VF3 * 2.5), 1)} mA olsa da nötr yalnız “eksik kalan” kısmı taşır. Simülatörde aynı değişiklikle I_N multimetresi bunu %2 içinde gösterir.`,
          verify: [X32IN, (VF3 / 2000) * 1000, 1e-9],
        },
      },
      {
        example: {
          title: 'Örnek 3: Aynı yükte nötr kopması',
          q: 'Örnek 2’deki yükte (R_B = 2 kΩ) nötr teli koparsa yıldız noktası ne kadar kayar, faz yükleri hangi gerilimleri görür?',
          steps: [
            'Admitanslar: Y_A = Y_C = 1 mS, Y_B = 0,5 mS; toplam 2,5 mS.',
            'Pay: Y_A·V_A + Y_B·V_B + Y_C·V_C = 1 mS·(V_A + V_B + V_C) − 0,5 mS·V_B = −0,5 mS·V_f∠−120°.',
            `V_N′N = −0,5/2,5 · V_f∠−120° = ${fmt(X33VN, 2)}·V_f∠60° ≈ ${fmt(X33VN * VF3, 2)} V.`,
            `V_BN′ = V_f∠−120° − V_N′N = ${fmt(1 + X33VN, 1)}·V_f∠−120° ≈ ${fmt(X33VB * VF3, 2)} V.`,
            `V_AN′ = V_f − ${fmt(X33VN, 2)}·V_f∠60° → |0,9 − j0,173|·V_f ≈ ${fmt(X33VA, 3)}·V_f ≈ ${fmt(X33VA * VF3, 2)} V; C fazı simetrik olarak aynı değeri görür.`,
          ],
          result: `Hafif yüklü B fazının gerilimi %${fmt((X33VB - 1) * 100, 0)} yükseldi, A ve C ise %${fmt((1 - X33VA) * 100, 1)} düştü. Simülatörde nötr anahtarı açılınca V_AN′ multimetresi hesaplanan değeri %1 içinde gösterir.`,
          verify: [X33VA, Math.sqrt(0.84), 1e-9],
        },
      },
      { h: 'Sık yapılan hatalar ve gerçek dünya' },
      { box: 'mistake', text: 'Hat gerilimini 2·V_f sanmak. İki faz zıt değil 120° aralıklıdır: fark √3·V_f’dir (230 V → 400 V).' },
      { box: 'mistake', title: 'Büyüklükleri toplamak', text: 'Nötr akımı faz akımlarının **fazör** toplamıdır. Üç faz da 10 A taşıyorsa nötr akımı 30 A değil 0 A’dir; dengesiz yükte de büyüklüklerin farkı değil, fazör toplamı hesaplanır.' },
      { box: 'note', title: 'Simülatör ve gerçek dünya', text: 'LM358 burada ±9 V ile beslenir ve çıkışı ≈ −9 V ile +7,5 V arasında kalır; 5 V tepe sinyal bu sınırların içindedir. Kondansatörler idealdir. Multimetre RMS değerini son 0,1 s’lik pencereden (50 Hz’de 5 periyot) hesaplar: bir değişiklikten sonra okumanın oturması için kısa bir süre bekle. Dengeli yükte nötrde okunan küçük akım, faz kaydırıcıların sonlu kazancından kalan artıktır. Gerçek binalarda nötr akımının önemli bir kaynağı ise bu simülatörde **modellenmeyen** harmoniklerdir: bilgisayar ve LED sürücülerinin akımındaki 3. harmonikler üç fazda aynı fazdadır, birbirini yok etmez, nötrde **toplanır**. Bu yüzden ofis binalarında nötr iletkeni faz iletkeninden ince seçilmez.' },
      { box: 'life', text: 'Elektrikçiler apartmanlarda daireleri üç faza dengeli dağıtmaya çalışır; amaç nötr akımını ve nötr kopması durumunda oluşacak gerilim kaymasını küçük tutmaktır. Nötr bağlantısı gevşemiş bir panoda lambaların bir dairede parlayıp ötekinde sönükleşmesi, Örnek 3’teki yıldız noktası kaymasının belirtisidir.' },
      { recap: ['Dengeli üç faz: eşit genlik, 120° aralık; fazör toplamı her an sıfırdır, faz sırası motorun dönüş yönünü belirler.', 'Yıldızda V_h = √3·V_f (fazör farkı: √3·V_f∠30°), I_h = I_f; üçgende V_h = V_f, I_h = √3·I_f; Z_Δ = 3·Z_Y.', 'Dengeli yükte toplam anlık güç sabittir: P = √3·V_h·I_h·cos φ.', 'Nötr akımı faz akımlarının fazör toplamıdır; dengeli yükte sıfırdır.', 'Nötr yoksa yıldız noktası Millman formülüne göre kayar: hafif yüklü fazın gerilimi yükselir, ağır yüklününki düşer.'] },
      {
        check: [
          { q: 'Üçgen bağlı dengeli bir yükün kol akımı 5 A. Hat akımı kaç amperdir?', a: `I_h = √3 × 5 ≈ ${fmt(5 * Math.sqrt(3), 2)} A: her hat akımı iki kol akımının fazör farkıdır.` },
          { q: 'Dengeli bir sistemde faz sırası A-B-C’den A-C-B’ye değişirse hat geriliminin büyüklüğü ya da nötr akımı değişir mi?', a: 'Hayır. Üç fazör yine eşit ve 120° aralıklıdır: toplam sıfır, |V_h| = √3·V_f. Değişen yalnız dönen alanın yönüdür: motor ters döner.' },
          { q: 'Uygulamada nötr bağlıyken R_A’yı değiştirmek V_AN′ okumasını neden etkilemez?', a: 'Nötr teli N′’yü (yalnız 1 Ω’luk şöntle) kaynağın nötrüne bağlar; her yük kendi faz gerilimini doğrudan görür. Değişen yalnız o fazın akımı ve nötr akımıdır.' },
          { q: 'Nötrü kopuk dengeli yıldız yükte bir faz yükü tümüyle sökülürse kalan iki yük ne görür?', a: `Kalan iki eş yük seri olarak hat gerilimini paylaşır: her biri √3·V_f/2 ≈ 0,87·V_f görür; 230 V’luk fazlarda ≈ ${fmt((230 * Math.sqrt(3)) / 2, 0)} V.` },
          { q: '230 V için yapılmış bir ısıtıcıyı yanlışlıkla iki faz arasına (400 V) bağlarsan gücü kaç katına çıkar?', a: `Direnç sabitse P ∝ V²: (400/230)² ≈ ${fmt((400 / 230) ** 2, 1)} kat. Isıtıcı büyük olasılıkla yanar.` },
        ],
      },
    ],
    setup() {
      const L = lab();
      const sp = L.add('dcsupply', { voltage: 9 }, -18, -3, 1);
      const sn = L.add('dcsupply', { voltage: 9 }, -18, 3, 1);
      const g = L.add('ground', {}, -15, 0);
      const G = L.T(g, 0);
      const fg = L.add('funcgen', { waveform: 'sine', freq: P3.F, amplitude: P3.VM }, -12, 2, 1);
      const u1 = L.add('lm358', {}, -6, -2);
      const u2 = L.add('lm358', {}, -6, 8);
      sp.label = '+9 V';
      sn.label = '−9 V';
      u1.label = 'U1';
      u2.label = 'U2';
      L.wire(L.T(sp, '−'), G, 'black');
      L.wire(L.T(sn, '+'), G, 'black');
      L.wire(L.T(fg, 'GND'), G, 'black');
      for (const u of [u1, u2]) {
        L.wire(L.T(u, 'VCC'), L.T(sp, '+'), 'red');
        L.wire(L.T(u, 'GND'), L.T(sn, '−'), 'blue');
      }
      // A fazı: gerilim izleyici
      L.wire(L.T(fg, 'Çıkış'), L.T(u1, 'IN1+'), 'red');
      L.wire(L.T(u1, 'IN1−'), L.T(u1, 'OUT1'), 'red');
      const A = L.T(u1, 'OUT1');
      const B = L.T(u1, 'OUT2');
      const C = L.T(u2, 'OUT1');
      // tüm geçiren kat: giriş → çıkış arasında −120°
      const allpass = (inT, u, k, z, name) => {
        const r1 = L.add('resistor', { resistance: 10000 }, -1, z);
        const r2 = L.add('resistor', { resistance: 10000 }, 3, z);
        const rp = L.add('resistor', { resistance: RPH3 }, -1, z + 3);
        const c = L.add('capacitor', { capacitance: P3.C * 1e6, kind: 'film' }, 3, z + 3);
        rp.label = `R_φ${name}`;
        c.label = `C_φ${name}`;
        L.wire(inT, L.T(r1, 0), 'yellow');
        L.wire(L.T(r1, 1), L.T(u, `IN${k}−`), 'yellow');
        L.wire(L.T(u, `IN${k}−`), L.T(r2, 0), 'green');
        L.wire(L.T(r2, 1), L.T(u, `OUT${k}`), 'green');
        L.wire(inT, L.T(rp, 0), 'yellow');
        L.wire(L.T(rp, 1), L.T(u, `IN${k}+`), 'orange');
        L.wire(L.T(u, `IN${k}+`), L.T(c, 0), 'orange');
        L.wire(L.T(c, 1), G, 'black');
      };
      allpass(A, u1, 2, -9, 'B');
      allpass(B, u2, 1, 12, 'C');
      const ra = L.add('resistor', { resistance: P3.RL }, 9, -4);
      const rb = L.add('resistor', { resistance: P3.RL }, 9, 0);
      const rc = L.add('resistor', { resistance: P3.RL }, 9, 4);
      const rn = L.add('resistor', { resistance: 1 }, 14, 6);
      const swn = L.add('switch', { closed: true }, 14, 9);
      const mab = L.add('multimeter', { mode: 'vac' }, 9, -9);
      const man = L.add('multimeter', { mode: 'vac' }, 14, -6);
      const mn = L.add('multimeter', { mode: 'vac' }, 19, 6);
      const sc = L.add('scope', { timeDiv: 0.005, vDiv1: 2, vDiv2: 2 }, 18, -1);
      ra.label = 'R_A';
      rb.label = 'R_B';
      rc.label = 'R_C';
      rn.label = 'R_N (1 Ω)';
      swn.label = 'Nötr';
      mab.label = 'V_AB';
      man.label = 'V_AN′';
      mn.label = 'I_N (V/1 Ω)';
      L.wire(A, L.T(ra, 0), 'red');
      L.wire(B, L.T(rb, 0), 'yellow');
      L.wire(C, L.T(rc, 0), 'blue');
      const N = L.T(ra, 1);
      L.wire(N, L.T(rb, 1), 'white');
      L.wire(L.T(rb, 1), L.T(rc, 1), 'white');
      L.wire(N, L.T(rn, 0), 'white');
      L.wire(L.T(rn, 1), L.T(swn, 0), 'white');
      L.wire(L.T(swn, 1), G, 'black');
      L.wire(L.T(mab, 0), A, 'red');
      L.wire(L.T(mab, 1), B, 'yellow');
      L.wire(L.T(man, 0), A, 'red');
      L.wire(L.T(man, 1), N, 'white');
      L.wire(L.T(mn, 0), L.T(rn, 0), 'white');
      L.wire(L.T(mn, 1), L.T(rn, 1), 'white');
      L.wire(L.T(sc, 'CH1'), A, 'red');
      L.wire(L.T(sc, 'CH2'), B, 'yellow');
      L.wire(L.T(sc, 'GND'), G, 'black');
      L.note('Üç faz kaynağı: A = izleyici (0°) · B = A’dan −120° · C = B’den −120° (= +120°)\nYük: yıldız bağlı R_A, R_B, R_C · yıldız noktası N′, nötr hattı R_N + anahtar', 2, -14);
      return L.c;
    },
    setupText: `50 Hz, 5 V tepe sinüsten üç faz üretiliyor: **A** (izleyici çıkışı), **B** (A’dan 120° geride), **C** (B’den 120° geride). Yük **yıldız** bağlı üç adet **1 kΩ**; yıldız noktası N′, **1 Ω**’luk nötr şöntü ve kapalı “Nötr” anahtarı üzerinden kaynağın nötrüne (toprak) bağlı. Multimetreler V_AB (hat), V_AN′ (faz) ve nötr şöntündeki gerilimi (1 mV = 1 mA) gösteriyor; osiloskopta CH1 = A, CH2 = B.`,
    steps: [
      { kind: 'calc', text: 'Faz gerilimi V_f = 5/√2 V (RMS). Hat gerilimi V_AB kaç volt (RMS)?', unit: 'V', answer: VL3, tol: 0.02, why: `√3 × ${fmt(VF3, 3)} = ${fmt(VL3, 2)} V. Şebekede aynı oran: 230 V → 400 V.` },
      { kind: 'measure', text: 'V_AB multimetresi kaç volt gösteriyor?', unit: 'V', answer: (x) => mm(x, 'V_AB'), tol: 0.02, abs: 0.03, why: `≈ ${fmt(VL3, 2)} V: 2·V_f (7,07 V) değil √3·V_f. V_AN′ multimetresi ise ${fmt(VF3, 2)} V gösterir; oranları 1,73.` },
      { kind: 'measure', text: 'Osiloskopta B fazı A fazından kaç **derece geride**?', unit: '°', answer: (x) => -(phaseDeg(x, first(x, 'scope'), P3.F) ?? 0), tol: 0.03, abs: 3, why: 'Δt ≈ 6,67 ms; 360° × 6,67/20 = 120°. Tüm geçiren kat genliği değiştirmeden yalnız fazı kaydırdı.' },
      { kind: 'measure', text: 'Dengeli yükte nötr akımı kaç **mA**? (I_N multimetresi: 1 mV = 1 mA)', unit: 'mA', answer: inMa, tol: 0.1, abs: 0.2, why: `Her faz ${fmt(VF3, 2)} mA taşıyor ama fazör toplamları sıfır: nötrde yalnız faz kaydırıcıların küçük hatasından kalan ≈ 0,05 mA var. Dengeli sistemde nötr iletkeni kaldırılabilir (üç telli iletim).` },
      { text: 'Yükü **dengesiz** yap: yalnız **R_A**’yı **500 Ω**’a düşür (nötr bağlı kalsın).', hint: 'R_A’yı seç → Direnç = 500 Ω. I_N multimetresi ≈ 3,5 mV göstermeli.', check: (x) => res(x, 'R_A') === 500 && res(x, 'R_B') === P3.RL && res(x, 'R_C') === P3.RL && closed(x, 'Nötr') && Math.abs(inMa(x) - IN3) <= 0.3, why: 'Nötr bağlıyken her faz hâlâ kendi V_f’sini görür: V_AN′ değişmedi, yalnız I_A iki katına çıktı. Dengesizliğin farkı nötrden döner.' },
      { kind: 'calc', text: 'Bu durumda nötr akımı |I_A + I_B + I_C| kaç **mA**? (I_A = V_f/500, I_B = I_C = V_f/1000 büyüklüğünde)', unit: 'mA', answer: IN3, tol: 0.03, why: `I_B + I_C = −(V_f/1000)∠0° (dengeli üçlünün iki üyesi, üçüncüsünün eksilisidir). I_N = ${fmt(VF3 * 2, 2)} − ${fmt(VF3, 2)} = ${fmt(IN3, 2)} mA; multimetre de bunu gösteriyor.` },
      { text: '**Nötr kopması:** yük dengesizken “Nötr” anahtarını **aç** ve V_AN′ multimetresini izle.', hint: 'Anahtara iki kez tıkla. V_AN′ 3,54 V’tan ≈ 2,65 V’a düşmeli.', check: (x) => !closed(x, 'Nötr') && res(x, 'R_A') === 500 && Math.abs(mm(x, 'V_AN′') - 0.75 * VF3) <= 0.15, why: `Millman: V_N′N = V_f·(2 − 1)/(2 + 1 + 1) = V_f/4 ≈ ${fmt(VF3 / 4, 2)} V. Ağır yüklü A fazı 0,75·V_f = ${fmt(0.75 * VF3, 2)} V’a düştü; B ve C fazları ≈ ${fmt(VF3 * Math.sqrt(1.3125), 2)} V’a yükseldi. Gerçek tesisatta bu, hafif yüklü fazdaki cihazları yakar.` },
    ],
    quiz: [
      { q: 'Yıldız bağlı dengeli sistemde hat gerilimi 380 V. Faz gerilimi?', options: ['127 V', '190 V', '≈ 219 V', '380 V'], answer: 2, explain: '380 / √3 ≈ 219 V.' },
      { q: 'Dengeli üç fazlı yıldız yükte nötr akımı neden sıfırdır?', options: ['Nötr iletkeni ince olduğu için', 'Eşit genlikli, 120° aralıklı üç fazörün toplamı sıfır olduğu için', 'Yük akım çekmediği için', 'Güç faktörü 1 olduğu için'], answer: 1, explain: 'I_A + I_B + I_C = 0; güç faktöründen bağımsızdır.' },
      { q: 'Kol empedansı 30 Ω olan dengeli üçgen yükün yıldız eşdeğerinde kol empedansı?', options: ['10 Ω', '17,3 Ω', '30 Ω', '90 Ω'], answer: 0, explain: 'Z_Y = Z_Δ / 3.' },
      { q: 'V_h = 400 V, I_h = 10 A, cos φ = 0,8 olan dengeli yükün aktif gücü?', options: ['3,2 kW', '≈ 5,54 kW', '6,93 kW', '9,6 kW'], answer: 1, explain: '√3 · 400 · 10 · 0,8 ≈ 5543 W.' },
    ],
    summary: ['Dengeli üç faz: eşit genlik, 120° aralık; fazör toplamı sıfır.', 'Yıldız: V_h = √3·V_f, I_h = I_f. Üçgen: V_h = V_f, I_h = √3·I_f. Z_Δ = 3·Z_Y.', 'Dengeli yükte I_N = 0; dengesiz yükte I_N = I_A + I_B + I_C.', 'Nötr yoksa yıldız noktası kayar (Millman): faz gerilimleri dengesizleşir.'],
  },

  // ------------------------------------------------------------------ 29.4
  {
    id: 'l29-baglasim',
    level: 29,
    title: '29.4 Bağlaşımlı bobinler: karşılıklı endüktans ve nokta kuralı',
    tagline: 'L₁ + L₂ ± 2M',
    duration: '40 dk',
    parts: ['AC kaynak (12 V, 50 Hz)', 'Transformatör (2:1) — bağlaşımlı iki bobin', 'Şönt direnç (10 Ω)', '2 SPDT anahtar', '2 multimetre (AC)'],
    goals: ['Bağlaşımlı iki bobinin fazör denklemlerini M ile yazmak', 'Nokta kuralıyla karşılıklı gerilimin işaretini belirlemek', 'Açık devre deneyiyle M’yi ölçmek', 'Seri yardımlaşan ve karşıt bağlantıdan M ve k’yi bulmak'],
    theory: [
      { h: 'Neden önemli?' },
      { p: 'Kablosuz şarj pedi telefonuna, trafo sekonderine, bir anahtarlamalı güç kaynağının sargısı çıkışa enerjiyi tel olmadan, ortak manyetik akı üzerinden aktarır. Aynı etki istenmediğinde **karışma** (crosstalk) olur: yan yana döşenmiş iki kablo birbirine sinyal sızdırır. İkisini de aynı model anlatır: iki bobin, her birinin öz endüktansı ve aralarındaki karşılıklı endüktans M. Bu derste M’nin işaretini nokta kuralıyla belirlemeyi ve M’yi iki basit deneyle ölçmeyi öğreneceksin.' },
      { h: 'Bağlaşımlı bobin denklemleri' },
      { p: 'Seviye 16’da trafoyu **ideal** eleman olarak (gerilim oranı n, empedans yansıtma) kullandık; Seviye 24’te karşılıklı endüksiyonun fiziğini gördük. Devre teorisinde ise iki sargı, öz endüktansları L₁, L₂ ve aralarındaki **karşılıklı endüktans M** ile üç parametreli bir eleman olarak çözülür:' },
      { formula: 'V₁ = jωL₁·I₁ ± jωM·I₂\nV₂ = ±jωM·I₁ + jωL₂·I₂', where: 'İşaret nokta kuralıyla belirlenir. M = k·√(L₁·L₂), 0 ≤ k ≤ 1 (bağlaşım katsayısı).' },
      { p: '**Denklemler nereden geliyor?** Bir sargının **akı bağı** λ (sarım sayısı × içinden geçen akı), iki akımın katkılarının toplamıdır: λ₁ = L₁·i₁ ± M·i₂ ve λ₂ = ±M·i₁ + L₂·i₂. Faraday yasası v = dλ/dt’yi verir; sinüzoidal sürekli halde d/dt yerine jω yazılınca yukarıdaki fazör denklemleri çıkar. İki denklemde aynı M görünür (M₁₂ = M₂₁); bu, enerjinin korunmasının sonucudur ve bağlaşımlı bobinleri karşılıklı (resiprok) bir iki kapılı yapar: z₁₁ = jωL₁, z₂₂ = jωL₂, z₁₂ = z₂₁ = ±jωM.' },
      { formula: 'W = ½·L₁·i₁² + ½·L₂·i₂² ± M·i₁·i₂ ≥ 0   ⇒   M ≤ √(L₁·L₂)', where: 'Depolanan enerji hiçbir i₁, i₂ için negatif olamaz. Eksi işaretli durumda W’nin en küçük değeri i₂ = (M/L₂)·i₁ iken ½·i₁²·(L₁ − M²/L₂)’dir; bunun ≥ 0 olması M² ≤ L₁·L₂ demektir. k = 1, akının tamamının iki sargıdan da geçtiği sınırdır.' },
      { h: 'Nokta kuralı' },
      { p: 'Bir sargının **noktalı** ucundan giren akım, öteki sargının noktalı ucunda **pozitif** kutuplu gerilim endükler. İki akım da noktalı uçtan giriyorsa (ya da ikisi de çıkıyorsa) akılar birbirini destekler: M’li terimler **+**; biri girip öteki çıkıyorsa **−** alınır. Bu trafoda noktalı uçlar **Primer 1** ve **Sekonder 1**’dir.' },
      { p: 'Nokta neden gerekli? Devre şemasında sargıların çekirdeğe hangi yönde sarıldığı görünmez. Nokta, bu üç boyutlu bilgiyi tek işaretle taşır: noktalı uçlar, aynı anda aynı kutupta olan uçlardır. Benzetme: iki kişi aynı ipi çekiyor; aynı yöne çekerlerse kuvvetler toplanır (yardımlaşan), zıt yöne çekerlerse birbirini azaltır (karşıt). Benzetmenin bozulduğu yer: ipteki kuvvet anında aktarılır, bağlaşımda ise karşılıklı gerilim akımın kendisiyle değil **değişim hızıyla** orantılıdır; DC akım öbür sargıda gerilim oluşturmaz.' },
      { fig: dotFig, caption: 'Seri bağlı bağlaşımlı bobinler: aynı akım iki sargıdan da geçer.' },
      { formula: 'L_yard = L₁ + L₂ + 2M      L_karşıt = L₁ + L₂ − 2M      →      M = (L_yard − L_karşıt) / 4', where: 'Tek bir akımla iki eşdeğer endüktans ölçülür; M’yi bulmanın klasik laboratuvar yöntemi.' },
      { p: '**Türetme:** seri yardımlaşanda aynı i iki sargıya da noktalı uçtan girer: V₁ = jωL₁·I + jωM·I ve V₂ = jωL₂·I + jωM·I. Uçtan uca gerilim V₁ + V₂ = jω(L₁ + L₂ + 2M)·I. Karşıt bağlantıda M’li iki terim eksi işaret alır. İki ölçümün farkı L₁ ile L₂’yi yok eder: L_yard − L_karşıt = 4M. Bu yöntem nokta yerlerini bilmeyi de gerektirmez: büyük endüktans veren bağlantı yardımlaşandır.' },
      { table: coupleTable },
      { h: 'Açık devre deneyi ve simülatördeki trafo' },
      { formula: 'I₂ = 0  →  V₁ = jωL₁·I₁,   V₂ = jωM·I₁   →   L₁ = V₁/(ω·I₁),   M = V₂/(ω·I₁)', where: 'Sekonder açıkken ölçülen gerilim yalnız karşılıklı endüktanstan gelir.' },
      { p: `Simülatördeki trafo modeli: primerde L₁ = ${C4.L1} H mıknatıslanma endüktansı, kaçak akı yok (**k = 1**), sarım oranı n. Bu durumda L₂ = n²·L₁ ve M = n·L₁ olur. n = 0,5 için L₂ = ${fmt(L2_4, 1)} H, M = ${fmt(M4, 0)} H; L_yard = ${fmt(LAID, 1)} H, L_karşıt = ${fmt(LOPP, 1)} H. Sargı dirençleri 0,5 Ω ve 0,2 Ω’dur; ωL yanında ihmal edilir.` },
      { p: '**k = 1 neden L₂ = n²·L₁ ve M = n·L₁ verir?** Akının tamamı ortaksa bir sargının endüktansı sarım sayısının karesiyle orantılıdır: L = N²/ℛ (ℛ: çekirdeğin manyetik direnci, relüktans). Karşılıklı endüktans ise M = N₁·N₂/ℛ’dir. Oranlarından L₂/L₁ = (N₂/N₁)² = n² ve M/L₁ = n çıkar; M = √(L₁·L₂) kendiliğinden sağlanır. İdeal trafo bunun da ötesinde L₁ → ∞ sınırıdır: mıknatıslanma akımı sıfıra iner ve yalnız oran n kalır.' },
      { p: `**T eşdeğeri.** Alt uçları ortak, noktaları aynı tarafta olan bağlaşımlı bobinler; seri kolları L₁ − M ve L₂ − M, ortak kolu M olan bir T ağına eşdeğerdir (önceki dersteki T ağının z parametreleriyle karşılaştır). Uygulamadaki değerlerle L₂ − M = ${fmt(L2_4 - M4, 1)} H çıkar: negatif endüktans yalnız hesap modelinde vardır, tek başına bir eleman olarak kurulamaz.` },
      { box: 'tip', text: 'k = 1 ve n = 1 olan (özdeş iki sargı) bir trafoda karşıt bağlantı L = 0 verir: akılar tam olarak birbirini yok eder, geriye yalnız sargı direnci kalır. “Endüktanssız” tel sargı dirençler bu yüzden çift yönlü (bifilar) sarılır.' },
      { h: 'Çözümlü örnekler' },
      {
        example: {
          title: 'Örnek 1: İki bobin, iki seri bağlantı',
          q: 'L₁ = 40 mH, L₂ = 10 mH ve k = 0,8 olan iki bobin seri bağlanıyor. M’yi, yardımlaşan ve karşıt bağlantının eşdeğer endüktansını ve 5 V (RMS), 1 kHz kaynakla her birinde akan akımı bul. Sargı dirençlerini ihmal et.',
          given: ['L₁ = 40 mH, L₂ = 10 mH, k = 0,8', 'V = 5 V, f = 1 kHz'],
          steps: [
            `M = k·√(L₁L₂) = 0,8 × √(40 × 10) mH = 0,8 × 20 = ${fmt(X41M * 1000, 0)} mH.`,
            `L_yard = 40 + 10 + 2 × ${fmt(X41M * 1000, 0)} = ${fmt(X41LY * 1000, 0)} mH; L_karşıt = 40 + 10 − ${fmt(2 * X41M * 1000, 0)} = ${fmt(X41LK * 1000, 0)} mH.`,
            `ω = 2π·1000 ≈ ${fmt(X41W, 0)} rad/s. I_yard = 5 / (${fmt(X41W, 0)} × ${fmt(X41LY, 3)}) ≈ ${fmt((X41.V / (X41W * X41LY)) * 1000, 2)} mA.`,
            `I_karşıt = 5 / (${fmt(X41W, 0)} × ${fmt(X41LK, 3)}) ≈ ${fmt((X41.V / (X41W * X41LK)) * 1000, 1)} mA.`,
            `Ters yön denetimi: (L_yard − L_karşıt)/4 = (${fmt(X41LY * 1000, 0)} − ${fmt(X41LK * 1000, 0)})/4 = ${fmt(((X41LY - X41LK) / 4) * 1000, 0)} mH = M.`,
          ],
          result: `Uçlarının yerini değiştirmek, aynı iki bobinin endüktansını ${fmt(X41LY / X41LK, 1)} kat değiştirir; akım da aynı oranda değişir.`,
          verify: [(X41LY - X41LK) / 4, X41M, 1e-9],
        },
      },
      {
        example: {
          title: 'Örnek 2: Yüklü sekonder ve yansıyan empedans',
          q: 'Uygulamadaki trafonun (L₁ = 2 H, L₂ = 0,5 H, M = 1 H) sekonder uçlarına, anahtarlar (A, B) konumundayken 100 Ω bağlanıyor. Primer devresindeki seri direnç 10,7 Ω (kaynak 0,2 + şönt 10 + primer sargısı 0,5), sekonder sargısı 0,2 Ω. Primer akımını ve V₂’yi bul.',
          given: ['ω = 314,2 rad/s', 'Z₂₂ = R_L + 0,2 Ω + jωL₂'],
          steps: [
            `Sekonder çevresi: Z₂₂ = ${fmt(X42Z2R, 1)} + j${fmt(X42Z2I, 1)} Ω. KGY: 0 = jωM·I₁ + Z₂₂·I₂ ⇒ I₂ = −jωM·I₁ / Z₂₂.`,
            `Primer denklemine koy: V = (10,7 + jωL₁)·I₁ + (ωM)²/Z₂₂ · I₁. Yansıyan empedans (ωM)²/Z₂₂ = ${fmt((W50 * M4) ** 2 / 1e4, 2)}·10⁴ / (${fmt(X42Z2R, 1)} + j${fmt(X42Z2I, 1)}) ≈ ${fmt(X42REFR, 1)} − j${fmt(-X42REFI, 1)} Ω.`,
            `Z_giriş = (10,7 + ${fmt(X42REFR, 1)}) + j(${fmt(W50 * C4.L1, 1)} − ${fmt(-X42REFI, 1)}) ≈ ${fmt(X42ZR, 1)} + j${fmt(X42ZI, 1)} Ω, |Z_giriş| ≈ ${fmt(Math.hypot(X42ZR, X42ZI), 0)} Ω.`,
            `I₁ = 12 / ${fmt(Math.hypot(X42ZR, X42ZI), 0)} ≈ ${fmt(X42I1 * 1000, 1)} mA; |I₂| = ωM·I₁/|Z₂₂| ≈ ${fmt((X42V2 / X42.RL) * 1000, 1)} mA; V₂ = |I₂|·R_L ≈ ${fmt(X42V2, 2)} V.`,
          ],
          result: `V₂ ≈ ${fmt(X42V2, 2)} V. Yansıyan empedansın sanal kısmı negatiftir: sekonderin endüktif yükü primerden kapasitif bir terim gibi görünür ve jωL₁’in bir kısmını “iptal eder”. İdeal trafo + L₁ modeliyle (L₁ ‖ yükün n²’ye bölünmüşü) aynı V₂ bulunur. Simülatörde V₂ hesapla binde birkaç içinde örtüşür; primer akımı ise ≈ %3–4 fazla okunur (aşağıdaki nota bak).`,
          verify: [X42V2, X42ALT, 1e-9],
        },
      },
      { h: 'Sık yapılan hatalar ve gerçek dünya' },
      { box: 'mistake', text: 'Seri iki bobinin endüktansını her zaman L₁ + L₂ sanmak. Bu yalnız aralarında manyetik bağlaşım yoksa (M = 0) doğrudur.' },
      { box: 'mistake', title: 'Karşılıklı terimin işaretini yanlış akıma bağlamak', text: 'V₁ denklemindeki jωM·I₂ teriminin işaretini **öbür** sargının akımının noktaya göre yönü belirler. Bir sargının kendi akım yönü yalnız kendi jωL·I teriminin işaretini (pasif işaret kuralı) belirler; iki kuralı karıştırınca yardımlaşan bağlantı karşıt gibi çözülür.' },
      { box: 'note', title: 'Simülatör neyi modeller?', text: 'Trafo; primerde 0,5 Ω, sekonderde 0,2 Ω sargı direnci, primerde 2 H’lik doğrusal mıknatıslanma endüktansı ve ideal bir dönüştürücüden oluşur. Bu yüzden k tam olarak 1’dir ve L₁ = 2 H her sarım oranında aynıdır. Kaçak akı (k < 1), çekirdek kaybı, doyma ve sargılar arası sığa **modellenmez**. Simülatör 50 Hz’lik bir periyodu 40 zaman adımına böler; mıknatıslanma endüktansı bu adımlarla tümlendiği için akımı gerilimden tam 90° değil birkaç derece eksik geride kalır. Yüksüz deneylerde bu fark binde birkaçtır, sekonder yüklüyken primer akımı hesaptan birkaç yüzde fazla okunur.' },
      { box: 'life', text: 'Kablosuz şarjda iki sargı arasında hava boşluğu vardır; k bire yakın değildir ve bobinler hizadan çıktıkça hızla düşer. Telefonu pedin tam ortasına koymanın nedeni budur: k küçüldükçe aynı gücü aktarmak için daha büyük primer akımı ve daha fazla kayıp gerekir.' },
      { recap: ['Bağlaşımlı bobinler: V₁ = jωL₁I₁ ± jωMI₂, V₂ = ±jωMI₁ + jωL₂I₂; M = k√(L₁L₂) ve enerji ≥ 0 koşulundan k ≤ 1.', 'Nokta kuralı: iki akım da noktalı uçtan giriyorsa (ya da ikisi de çıkıyorsa) M’li terimler artı, aksi halde eksi.', 'Açık devre deneyi: L₁ = V₁/(ωI₁), M = V₂/(ωI₁).', 'Seri bağlantı: L = L₁ + L₂ ± 2M; iki ölçümden M = (L_yard − L_karşıt)/4.', 'k = 1’de L₂ = n²L₁ ve M = nL₁; ideal trafo ayrıca L₁ → ∞ sınırıdır. Yüklü sekonder primerde (ωM)²/Z₂₂ olarak görünür.'] },
      {
        check: [
          { q: 'Uygulamadaki trafo 1:1 (n = 1) olsaydı karşıt seri bağlantıda ne olurdu?', a: `L₂ = L₁ ve M = L₁ olduğundan L_karşıt = 0. Akımı yalnız dirençler (≈ 10,9 Ω) sınırlar: 12 V’ta ≈ ${fmt(12 / 10.9, 1)} A. Gerçek trafoda kaçak akı nedeniyle küçük bir endüktans kalır ama akım yine çok büyür.` },
          { q: 'Sekonder açıkken ölçülen V₂’de sekonderin kendi endüktansı L₂ neden görünmez?', a: 'V₂ = jωM·I₁ + jωL₂·I₂ ve açık sekonderde I₂ = 0: L₂’li terim yok olur.' },
          { q: 'L₁ = L₂ = 8 mH, k = 0,5 ise L_yard ve L_karşıt kaçtır?', a: 'M = 0,5 × 8 = 4 mH; L_yard = 8 + 8 + 8 = 24 mH, L_karşıt = 8 + 8 − 8 = 8 mH.' },
          { q: 'Nokta işaretleri silinmiş bir trafoda noktaları nasıl bulursun?', a: 'İki sargıyı seri bağlayıp AC akımı ölç, sonra sargılardan birinin uçlarını ters çevirip tekrar ölç. Akımın küçük olduğu bağlantı yardımlaşandır: o bağlantıda akımın iki sargıya girdiği uçlar noktalı (aynı kutuplu) uçlardır.' },
          { q: 'Bir ölçümde M = 1,2·√(L₁L₂) bulursan ne düşünürsün?', a: 'k > 1 fiziksel olarak imkânsızdır (depolanan enerji bazı akımlarda negatif olurdu). Ölçümde hata vardır: sargı dirençleri ihmal edilmiş, frekans yanlış alınmış ya da L₁, L₂ farklı koşulda ölçülmüş olabilir.' },
        ],
      },
    ],
    setup() {
      const L = lab();
      const s = L.add('acsource', { vrms: C4.V, freq: 50 }, -12, 0, 1);
      const r = L.add('resistor', { resistance: C4.RS, ratedPower: 5, kind: 'wire' }, -7, -4);
      const t = L.add('transformer', { ratio: C4.N }, 0, 0);
      const sa = L.add('spdt', { toB: false }, 0, 6);
      const sb = L.add('spdt', { toB: true }, 7, 6);
      const mi = L.add('multimeter', { mode: 'vac' }, -7, -9);
      const m2 = L.add('multimeter', { mode: 'vac' }, 8, -2);
      r.label = 'R_ş';
      t.label = 'T';
      sa.label = 'S_a';
      sb.label = 'S_b';
      mi.label = 'I (V/10 Ω)';
      m2.label = 'V₂';
      L.wire(L.T(s, 'L'), L.T(r, 0), 'red');
      L.wire(L.T(r, 1), L.T(t, 'Primer 1'), 'red');
      L.wire(L.T(t, 'Primer 2'), L.T(sa, 'COM'), 'orange');
      L.wire(L.T(sa, 'A'), L.T(t, 'Sekonder 1'), 'yellow');
      L.wire(L.T(sa, 'B'), L.T(t, 'Sekonder 2'), 'green');
      L.wire(L.T(s, 'N'), L.T(sb, 'COM'), 'black');
      L.wire(L.T(sb, 'A'), L.T(t, 'Sekonder 2'), 'green');
      L.wire(L.T(sb, 'B'), L.T(t, 'Sekonder 1'), 'yellow');
      L.wire(L.T(mi, 0), L.T(r, 0), 'blue');
      L.wire(L.T(mi, 1), L.T(r, 1), 'blue');
      L.wire(L.T(m2, 0), L.T(t, 'Sekonder 1'), 'yellow');
      L.wire(L.T(m2, 1), L.T(t, 'Sekonder 2'), 'green');
      L.note('S_a: Primer 2 → A = Sekonder 1 / B = Sekonder 2\nS_b: kaynak N → A = Sekonder 2 / B = Sekonder 1\n(A, B) sekonder açık · (A, A) yardımlaşan · (B, B) karşıt', 2, 11);
      return L.c;
    },
    setupText: '12 V, 50 Hz kaynak → **10 Ω** şönt → trafonun primeri (noktalı uç: Primer 1). Trafo **2:1** (n = 0,5). İki SPDT anahtar sekonderin devreye nasıl gireceğini seçer: **S_a = A, S_b = B** (şimdiki durum) → primer doğrudan kaynağa döner, **sekonder açık**; **(A, A)** → sekonder primere seri, akım iki sargıya da noktalı uçtan girer (**yardımlaşan**); **(B, B)** → sekonder ters çevrilmiş seri (**karşıt**). Multimetreler şönt gerilimini (I = V/10 Ω) ve sekonder gerilimi V₂’yi gösteriyor.',
    steps: [
      { kind: 'measure', text: 'Sekonder açıkken primer akımı kaç **mA**? (I = şönt gerilimi / 10 Ω)', unit: 'mA', answer: iMa4, tol: 0.03, abs: 0.3, why: `I₁ ≈ V/(ωL₁) = 12 / (314,2 × 2) ≈ ${fmt(I1_4 * 1000, 1)} mA → L₁ = V/(ω·I₁) ≈ 2 H. (10,7 Ω’luk toplam direnç 628 Ω’luk reaktansın yanında ihmal edilir.)` },
      { kind: 'measure', text: 'Açık sekonderde V₂ kaç volt (RMS)?', unit: 'V', answer: (x) => mm(x, 'V₂'), tol: 0.03, abs: 0.05, why: 'Sekonderden akım geçmiyor; bu gerilim yalnız primer akımının endüklediği jωM·I₁’dir.' },
      { kind: 'calc', text: 'Bu iki ölçümden karşılıklı endüktans M = V₂ / (ω·I₁) kaç **H**? (ω = 314,2 rad/s)', unit: 'H', answer: M4, tol: 0.04, why: `≈ 6,0 V / (314,2 × 0,0191 A) ≈ ${fmt(M4, 0)} H. Model değeri M = n·L₁ = 0,5 × 2 = 1 H.` },
      { kind: 'calc', text: 'L₁ = 2 H, L₂ = 0,5 H, M = 1 H. **Yardımlaşan** seri bağlantının eşdeğer endüktansı kaç **H**?', unit: 'H', answer: LAID, tol: 0.02, why: `2 + 0,5 + 2·1 = ${fmt(LAID, 1)} H → beklenen akım 12/(314,2 × 4,5) ≈ ${fmt((C4.V / (W50 * LAID)) * 1000, 2)} mA.` },
      { text: 'Sargıları **yardımlaşan** seri bağla: **S_b**’yi A konumuna çevir (S_a = A, S_b = A).', hint: 'S_b’ye iki kez tıkla. Akım ≈ 8,5 mA’ya düşmeli.', check: (x) => pos(x, 'S_a') === 'A' && pos(x, 'S_b') === 'A' && Math.abs(iMa4(x) - (C4.V / (W50 * LAID)) * 1000) <= 0.6, why: `Akım Primer 1’den (noktalı) girip Primer 2’den çıkıyor, sonra Sekonder 1’den (noktalı) giriyor: akılar toplanır. L = V/(ω·I) ≈ ${fmt(LAID, 1)} H: L₁ + L₂ = 2,5 H’den çok büyük.` },
      { text: 'Şimdi **karşıt** bağla: iki anahtarı da B konumuna getir (S_a = B, S_b = B).', hint: 'S_a ve S_b’ye birer kez daha iki kez tıkla. Akım belirgin biçimde artmalı.', check: (x) => pos(x, 'S_a') === 'B' && pos(x, 'S_b') === 'B' && iMa4(x) > 60, why: 'Akım sekondere bu kez noktasız uçtan (Sekonder 2) giriyor: sekonderin akısı primerinkine karşı. Eşdeğer endüktans küçüldü, akım arttı.' },
      { kind: 'measure', text: 'Karşıt bağlantıda akım kaç **mA**?', unit: 'mA', answer: iMa4, tol: 0.03, abs: 1, why: `L_karşıt = V/(ω·I) ≈ 12/(314,2 × 0,076) ≈ ${fmt(LOPP, 1)} H = 2 + 0,5 − 2·1. M = (L_yard − L_karşıt)/4 = (4,5 − 0,5)/4 = 1 H: açık devre deneyiyle aynı. k = M/√(L₁L₂) = 1/√1 = 1.` },
    ],
    quiz: [
      { q: 'L₁ = 8 mH, L₂ = 2 mH, k = 0,5. Karşılıklı endüktans M?', options: ['1 mH', '2 mH', '4 mH', '5 mH'], answer: 1, explain: 'M = k·√(L₁L₂) = 0,5 · √16 = 2 mH.' },
      { q: 'Seri yardımlaşan bağlantıda 14 mH, karşıt bağlantıda 6 mH ölçülüyor. M?', options: ['2 mH', '4 mH', '8 mH', '10 mH'], answer: 0, explain: 'M = (14 − 6)/4 = 2 mH.' },
      { q: 'Akım birinci sargıya noktalı ucundan giriyor, ikinci sargıdan noktalı ucundan çıkıyor. M’li terimlerin işareti?', options: ['Artı', 'Eksi', 'Sıfır', 'Frekansa bağlı'], answer: 1, explain: 'Biri girip öteki çıkıyorsa akılar zıttır: −jωM·I.' },
      { q: 'Sekonderi açık bağlaşımlı bobinde primerden 2 A (RMS), 50 Hz akım geçiyor; M = 0,1 H. Sekonder gerilimi?', options: ['0,2 V', '10 V', '≈ 31,4 V', '≈ 62,8 V'], answer: 3, explain: 'V₂ = ωM·I₁ = 314,2 × 0,1 × 2 ≈ 62,8 V.' },
    ],
    summary: ['V₁ = jωL₁I₁ ± jωMI₂, V₂ = ±jωMI₁ + jωL₂I₂; M = k√(L₁L₂).', 'Nokta kuralı: akımların ikisi de noktalı uçtan giriyorsa M’li terimler artı.', 'Açık devre: M = V₂/(ωI₁). Seri: L = L₁ + L₂ ± 2M, M = (L_yard − L_karşıt)/4.', 'İdeal trafo k = 1, L → ∞ sınır durumudur.'],
  },

  // ------------------------------------------------------------------ 29.5
  {
    id: 'l29-suzgec',
    level: 29,
    title: '29.5 Pasif süzgeç tasarımı: bant durduran, bant genişliği ve ölçekleme',
    tagline: '50 Hz uğultusunu söndür, sonra süzgeci taşı',
    duration: '45 dk',
    parts: ['Sinyal jeneratörü (sinüs)', 'Direnç (200 Ω)', 'Bobin (1 H, 10 Ω)', 'Kondansatör (10 µF)', '2 multimetre (AC)'],
    goals: ['İkinci derece bant geçiren ve bant durduran transfer fonksiyonlarını standart biçimde yazmak', 'Merkez frekans, Q ve bant genişliğinden eleman değerlerini seçmek', 'Kesim frekanslarını hesaplayıp ölçümle doğrulamak', 'Empedans ve frekans ölçeklemeyle hazır bir tasarımı yeni koşullara taşımak'],
    theory: [
      { h: 'Neden önemli?' },
      { p: 'Bir EKG cihazı kalpten gelen milivoltluk sinyali kaydederken, şebekeden kablolara endüklenen 50 Hz’lik uğultuyla boğuşur. Ses masalarında, ölçü aletlerinde ve gitar yükselteçlerinde sorun aynıdır. Çözüm, yalnız o frekansı söndüren ve gerisine dokunmayan bir **çentik (bant durduran) süzgeç**tir. Tersine, bir radyo alıcısı yalnız seçtiği istasyonun bandını geçiren bir **bant geçiren** süzgeç ister. Bu derste ikisini aynı seri RLC devresinden elde edecek, sonra tasarımı ölçekleme ile istediğin frekansa ve empedans düzeyine taşıyacaksın.' },
      { h: 'Aynı devre, iki süzgeç' },
      { p: 'Seviye 16’da seri RLC’nin rezonansını, Seviye 23’te ikinci derece sistemin sönümünü inceledik. Şimdi aynı devreye **tasarımcı** gözüyle bakıyoruz: istenen merkez frekansı ve bant genişliğini verecek R, L, C’yi seçmek. Seri R–L–C’de çıkış **R üzerinden** alınırsa bant geçiren, **L + C üzerinden** alınırsa bant durduran (çentik) süzgeç elde edilir:' },
      { fig: notchFig, caption: 'Uygulamanın devresi: çıkış L + C kolundan alınınca bant durduran (H_BD), R’nin uçlarından alınınca bant geçiren (H_BG) süzgeç olur. r: bobinin sargı direnci.' },
      { formula: 'H_BG(s) = (ω₀/Q)·s / (s² + (ω₀/Q)·s + ω₀²)         H_BD(s) = (s² + ω₀²) / (s² + (ω₀/Q)·s + ω₀²)', where: 'ω₀ = 1/√(LC), Q = ω₀L/R = (1/R)·√(L/C). Paydalar aynı; H_BG + H_BD = 1 (tamamlayıcı süzgeçler).' },
      { p: '**Türetme.** Çıkış L + C kolundan alınırsa gerilim bölücü H_BD = Z_LC / (R + Z_LC) olur. Z_LC = jωL + 1/(jωC) = (1 − ω²LC)/(jωC). Pay ve paydayı jωC ile çarpınca H_BD = (1 − ω²LC)/(1 − ω²LC + jωRC). s = jω yazıp LC’ye bölünce standart biçim çıkar: ω₀² = 1/(LC) ve s’li terimin katsayısı R/L = ω₀/Q, yani Q = ω₀L/R. Çıkış R’den alınırsa pay jωRC olur; iki süzgecin payları toplanınca paydayı verdiğinden H_BG + H_BD = 1: giriş gerilimi her frekansta iki çıkış arasında paylaşılır.' },
      { fig: notchPlot, caption: 'Bant durduran süzgeç: f₀’da çıkış sıfıra iner; Q büyüdükçe çentik daralır.' },
      { formula: 'BG = f₀ / Q = R / (2πL)      f₁,₂ = f₀·( √(1 + 1/(4Q²)) ∓ 1/(2Q) )      f₁·f₂ = f₀²', where: 'BG: −3 dB bant genişliği (Hz). Kesim frekansları f₀ çevresinde **geometrik** simetriktir; f₀ ∓ BG/2 yalnız Q ≫ 1 için iyi bir yaklaşımdır.' },
      { p: '**Kesim frekansları nereden?** u = ω/ω₀ ile |H_BD| = |u − 1/u| / √((u − 1/u)² + 1/Q²). |H| = 1/√2 olması için (u − 1/u)² = 1/Q², yani u − 1/u = ±1/Q gerekir. Bunlar u² ∓ u/Q − 1 = 0 denklemleridir; pozitif kökler u₁,₂ = √(1 + 1/(4Q²)) ∓ 1/(2Q). Köklerin çarpımı 1 (f₁·f₂ = f₀²), farkı 1/Q’dur (f₂ − f₁ = f₀/Q = BG). Dirençsiz bobinde |H_BG|² + |H_BD|² = 1 olduğundan bant geçirenin kesim frekansları da aynıdır.' },
      { p: `**Tasarım:** 50 Hz şebeke uğultusunu bastıran çentik. L = 1 H, C = 10 µF → f₀ = ${fmt(F05, 1)} Hz. R = 200 Ω ve bobinin 10 Ω’luk sargı direnciyle Q = √(L/C)/(R + r) = 316,2/210 ≈ ${fmt(Q5, 2)}, BG ≈ ${fmt(BW5, 1)} Hz, f₁ ≈ ${fmt(F1_5, 1)} Hz, f₂ ≈ ${fmt(F2_5, 1)} Hz.` },
      { box: 'tip', text: `Gerçek bobinin sargı direnci r çentiği sığlaştırır: f₀’da L + C kolu kısa devre değil r’dir, çıkış **r/(R + r)** oranına iner (burada ≈ %${fmt(DEPTH5 * 100, 1)}, yani ${fmtS(20 * Math.log10(DEPTH5), 0)} dB). Derin çentik için düşük dirençli bobin ya da aktif (op-amp’lı) çentik süzgeç gerekir.` },
      { h: 'Ölçekleme' },
      { p: 'Süzgeç tabloları ω₀ = 1 rad/s, R = 1 Ω için **normalize** değerler verir. Gerçek devreye iki bağımsız ölçeklemeyle geçilir; ikisi de transfer fonksiyonunun **biçimini** (Q, çentik derinliği) değiştirmez.' },
      { table: { head: ['Ölçekleme', 'R′', 'L′', 'C′', 'Sonuç'], rows: [['Empedans (k_m)', 'k_m · R', 'k_m · L', 'C / k_m', 'Tüm empedanslar k_m katı; f₀ ve Q aynı'], ['Frekans (k_f)', 'R', 'L / k_f', 'C / k_f', 'Frekans ekseni k_f kat kayar; Q aynı'], ['İkisi birlikte', 'k_m · R', '(k_m/k_f) · L', 'C / (k_m·k_f)', 'Empedans k_m kat, f₀ k_f kat; Q aynı']] } },
      { p: '**Neden biçim korunur?** Empedans ölçeklemede her elemanın empedansı k_m ile çarpılır: k_m·R, jω(k_m·L), 1/(jω·C/k_m) = k_m/(jωC). Gerilim bölücüde pay ve payda aynı k_m ile çarpıldığı için oran değişmez; yalnız akımlar k_m kat küçülür. Frekans ölçeklemede ise k_f kat yüksek frekansta aynı empedansları istiyoruz: j(k_f·ω)·L′ = jωL ⇒ L′ = L/k_f, C için de aynısı. LC çarpımı k_f² kat küçülür (ω₀ k_f kat artar), L/C oranı ise değişmez: Q aynı kalır.' },
      { h: 'Çözümlü örnekler' },
      {
        example: {
          title: 'Örnek 1: Bant geçiren süzgeç tasarımı',
          q: 'f₀ = 1 kHz, BG = 100 Hz olan seri RLC bant geçiren süzgeç tasarla; R = 100 Ω (bobin direnci dahil) kullan. L, C, Q ve kesim frekanslarını bul.',
          given: ['f₀ = 1 kHz, BG = 100 Hz', 'R = 100 Ω'],
          steps: [
            `BG = R/(2πL) ⇒ L = R/(2π·BG) = 100/(2π·100) ≈ ${fmt(X51L * 1000, 1)} mH.`,
            `ω₀² = 1/(LC) ⇒ C = 1/((2π·1000)²·L) ≈ ${fmt(X51C * 1e9, 0)} nF.`,
            `Q = f₀/BG = ${fmt(X51Q, 0)}; denetim: √(L/C)/R = √(${fmt(X51L, 4)}/${fmt(X51C * 1e9, 0)} nF)/100 ≈ ${fmt(Math.sqrt(X51L / X51C) / X51.R, 2)}.`,
            `f₁ = 1000·(√(1 + 1/400) − 0,05) ≈ ${fmt(X51F1, 1)} Hz, f₂ ≈ ${fmt(X51F2, 1)} Hz; farkları ${fmt(X51F2 - X51F1, 1)} Hz = BG.`,
          ],
          result: `L ≈ ${fmt(X51L * 1000, 0)} mH, C ≈ ${fmt(X51C * 1e9, 0)} nF. Q = 10 gibi yüksek bir değerde kesim frekansları f₀ ± BG/2’ye (950 ve 1050 Hz) çok yakındır; Q küçüldükçe bu yaklaşım bozulur.`,
          verify: [X51F1 * X51F2, X51.F0 ** 2, 1e-9],
        },
      },
      {
        example: {
          title: 'Örnek 2: Uygulamadaki çentik, 100 Hz’de',
          q: 'Uygulamadaki süzgeçte (R = 200 Ω, L = 1 H, r = 10 Ω, C = 10 µF) jeneratör 100 Hz’e ayarlanırsa |H| = V_çıkış / V_giriş ne olur? dB olarak yaz.',
          given: ['f = 100 Hz', 'R = 200 Ω, r = 10 Ω, L = 1 H, C = 10 µF'],
          steps: [
            `X_L = 2π·100·1 ≈ ${fmt(X52XL, 1)} Ω, X_C = 1/(2π·100·10⁻⁵) ≈ ${fmt(X52XC, 1)} Ω; kolun net reaktansı X = ${fmt(X52XL - X52XC, 1)} Ω (endüktif: f > f₀).`,
            `Pay: |r + jX| = √(10² + ${fmt(X52XL - X52XC, 1)}²) ≈ ${fmt(Math.hypot(F5.RL, X52XL - X52XC), 1)} Ω. Payda: |R + r + jX| = √(210² + ${fmt(X52XL - X52XC, 1)}²) ≈ ${fmt(Math.hypot(F5.R + F5.RL, X52XL - X52XC), 1)} Ω.`,
            `|H| ≈ ${fmt(X52H, 3)}, yani 20·log₁₀ ${fmt(X52H, 3)} ≈ ${fmtS(20 * Math.log10(X52H), 2)} dB.`,
          ],
          result: `100 Hz, f₀’ın iki katı olduğu hâlde genliğin ≈ %${fmt((1 - X52H) * 100, 0)} kadarı hâlâ kayboluyor: Q ≈ ${fmt(Q5, 1)} olan bu çentik geniştir. Standart biçimdeki transfer fonksiyonu (s² + (r/L)s + ω₀²)/(s² + ((R + r)/L)s + ω₀²) aynı sonucu verir; simülatörde 100 Hz’de okunan oran da hesapla %1 içinde örtüşür.`,
          verify: [X52H, X52HS, 1e-9],
        },
      },
      {
        example: {
          title: 'Örnek 3: Çentiği 60 Hz şebekeye taşımak',
          q: 'Aynı süzgeç 60 Hz şebekeli bir ülkede kullanılacak. R ve Q değişmeden f₀’ı tam 60 Hz’e taşımak için L ve C ne olmalı? Bant genişliği ne olur?',
          steps: [
            `k_f = 60 / ${fmt(F05, 2)} ≈ ${fmt(X53KF, 4)}.`,
            `L′ = L/k_f ≈ ${fmt(X53L * 1000, 0)} mH, C′ = C/k_f ≈ ${fmt(X53C * 1e6, 2)} µF (R ve r aynı kalır).`,
            `Denetim: f₀′ = 1/(2π√(L′C′)) ≈ ${fmt(X53F0, 2)} Hz; √(L′/C′) = √(L/C), Q aynı.`,
            `BG′ = k_f·BG ≈ ${fmt(X53KF * BW5, 1)} Hz (ya da (R + r)/(2πL′)).`,
          ],
          result: `L ≈ ${fmt(X53L * 1000, 0)} mH, C ≈ ${fmt(X53C * 1e6, 2)} µF. Gerçekte bu değerler standart seride bulunmaz: en yakın standart kondansatör seçilir, bobin ayarlanabilir alınır ya da çentik ayarlı bir aktif süzgeçle yapılır.`,
          verify: [X53F0, 60, 1e-9],
        },
      },
      { h: 'Sık yapılan hatalar ve gerçek dünya' },
      { box: 'mistake', text: 'Frekansı 10 katına çıkarmak için yalnız L’yi (ya da yalnız C’yi) 100’e bölmek. f₀ doğru yere gelir ama √(L/C) değiştiği için Q, yani süzgecin biçimi bozulur. Frekans ölçeklemede L ve C **birlikte** k_f’ye bölünür.' },
      { box: 'mistake', title: 'Aritmetik simetri', text: `Kesim frekanslarını f₀ ± BG/2 almak. Uygulamadaki Q ≈ ${fmt(Q5, 1)} için bu, alt kesimi ${fmt(F05 - BW5 / 2, 1)} Hz verir; doğru değer ${fmt(F1_5, 1)} Hz’dir. Düşük Q’da kesim frekansları f₀’a oranca eşit uzaklıktadır, farkça değil.` },
      { box: 'mistake', title: 'Bobin direncini unutmak', text: 'Q ve BG hesaplarında seri direnç R + r’dir. r’yi unutmak Q’yu olduğundan büyük, çentiği olduğundan derin gösterir; ideal bobinle hesaplanan çentik dibi sıfırdır, gerçekte r/(R + r) kalır.' },
      { box: 'note', title: 'Simülatör neyi modeller?', text: 'Bobin, ideal bir endüktans ile seri sargı direncidir; çekirdek kaybı, doyma ve sargılar arası sığa (öz rezonans) **modellenmez**. Kondansatör idealdir (ESR ve kaçak akım yok). Jeneratörün 50 Ω iç direnci vardır; giriş jeneratör ucunda ölçüldüğü için oran etkilenmez, yalnız V_giriş frekansla biraz değişir. Devre zaman adımlarıyla çözüldüğünden çentiğin dibinde küçük bir sayısal hata kalır: kuramsal %4,8 yerine %5–6 dolayında okunur. Gerçek bir bobinin direnci frekansla artar (deri etkisi, çekirdek kayıpları); bu yüzden gerçek çentik hesaplanandan daha sığ olabilir.' },
      { box: 'life', text: 'Gerçek uğultu yalnız 50 Hz değildir: doğrultucular ve anahtarlamalı kaynaklar 100, 150, 250 Hz gibi harmonikler de üretir. Tek bir çentik yalnız birini söndürür. Bu yüzden ses cihazlarında ya birkaç çentik art arda kullanılır ya da sorun kaynağında (topraklama döngüsü, kablo yerleşimi) çözülür.' },
      { recap: ['Seri RLC: çıkış R’den alınırsa bant geçiren, L + C’den alınırsa bant durduran; aynı paydayı paylaşırlar ve H_BG + H_BD = 1.', 'ω₀ = 1/√(LC), Q = √(L/C)/(R + r), BG = f₀/Q = (R + r)/(2πL).', '−3 dB frekansları (u − 1/u)² = 1/Q² denkleminden gelir: f₁·f₂ = f₀², f₂ − f₁ = BG.', 'Çentiğin derinliği bobin direnciyle sınırlıdır: |H(f₀)| = r/(R + r).', 'Empedans ölçekleme (R, L × k_m; C ÷ k_m) ve frekans ölçekleme (L, C ÷ k_f) süzgecin biçimini (Q) korur.'] },
      {
        check: [
          { q: 'Uygulamadaki devrede çıkışı R’nin uçlarından alsaydın f₀’da |H| kaç olurdu?', a: `L + C kolu f₀’da yalnız r’dir: |H| = R/(R + r) = 200/210 ≈ ${fmt(F5.R / (F5.R + F5.RL), 3)}. Bant geçiren süzgecin tepe kazancı r yüzünden tam 1 değildir.` },
          { q: 'Q’yu iki katına çıkarmak için yalnız R’yi değiştireceksen ne yaparsın?', a: 'Q = √(L/C)/(R + r): R + r yarıya inmeli, 210 Ω → 105 Ω, yani R = 95 Ω. BG de yarıya iner, ama çentik dibi r/(R + r) iki kat yükselir (sığlaşır).' },
          { q: 'Bir bant geçirende f₁ = 900 Hz, f₂ = 1100 Hz ölçülüyor. f₀ ve Q?', a: `f₀ = √(f₁·f₂) = √(9,9·10⁵) ≈ ${fmt(Math.sqrt(900 * 1100), 0)} Hz (aritmetik ortalama 1000 Hz değil); Q = f₀/(f₂ − f₁) ≈ ${fmt(Math.sqrt(900 * 1100) / 200, 2)}.` },
          { q: 'Empedans ölçeklemede k_m = 10 seçmek kaynağı nasıl etkiler?', a: 'Bütün empedanslar 10 kat büyür, kaynaktan çekilen akım 10 kat küçülür. Kaynağın iç direnci (burada 50 Ω) süzgecin dirençlerine göre daha da küçük kaldığından tasarım ondan daha az etkilenir.' },
          { q: 'Çentiğin derinliğini ve genişliğini (Q) yalnız R ile bağımsız ayarlayabilir misin?', a: 'Hayır. Derinlik r/(R + r), Q = √(L/C)/(R + r). R’yi büyütmek çentiği derinleştirir ama Q’yu düşürür (genişletir). Hem derin hem dar çentik için r küçük, √(L/C) büyük olmalı.' },
        ],
      },
    ],
    setup() {
      const L = lab();
      const g = L.add('funcgen', { waveform: 'sine', freq: 20, amplitude: 5 }, -11, 1, 1);
      const r = L.add('resistor', { resistance: F5.R }, -5, -4);
      const ind = L.add('inductor', { inductance: F5.L * 1000, resistance: F5.RL }, 1, -1, 1);
      const c = L.add('capacitor', { capacitance: F5.C * 1e6, kind: 'film' }, 1, 4, 1);
      const mi = L.add('multimeter', { mode: 'vac' }, -8, -9);
      const mo = L.add('multimeter', { mode: 'vac' }, 7, 1);
      r.label = 'R';
      ind.label = 'L';
      c.label = 'C';
      mi.label = 'V_giriş';
      mo.label = 'V_çıkış';
      L.wire(L.T(g, 'Çıkış'), L.T(r, 0), 'red');
      L.wire(L.T(r, 1), L.T(ind, 0), 'orange');
      L.wire(L.T(ind, 1), L.T(c, 0), 'orange');
      L.wire(L.T(c, 1), L.T(g, 'GND'), 'black');
      L.wire(L.T(mi, 0), L.T(g, 'Çıkış'), 'yellow');
      L.wire(L.T(mi, 1), L.T(g, 'GND'), 'black');
      L.wire(L.T(mo, 0), L.T(r, 1), 'blue');
      L.wire(L.T(mo, 1), L.T(g, 'GND'), 'black');
      L.note('Bant durduran: giriş → R → çıkış düğümü → L → C → toprak\n|H| = V_çıkış / V_giriş', 0, -13);
      return L.c;
    },
    setupText: 'Sinüs jeneratörü (5 V tepe, şu an **20 Hz**) → **R = 200 Ω** → çıkış düğümü → **L = 1 H** (sargı direnci 10 Ω) → **C = 10 µF** → toprak. V_giriş multimetresi jeneratörün çıkış ucundaki, V_çıkış ise L + C kolu üzerindeki gerilimi (RMS) gösteriyor. Kazanç **|H| = V_çıkış / V_giriş**; giriş jeneratörün ucunda ölçüldüğü için 50 Ω’luk iç direnç hesaba girmez.',
    steps: [
      { kind: 'calc', text: 'Çentiğin merkez frekansı f₀ = 1/(2π√(LC)) kaç **Hz**?', unit: 'Hz', answer: F05, tol: 0.02, why: `1 / (2π·√(1 × 10⁻⁵)) ≈ ${fmt(F05, 1)} Hz.` },
      { kind: 'calc', text: 'Bant genişliği BG = (R + r)/(2πL) kaç **Hz**? (R + r = 210 Ω)', unit: 'Hz', answer: BW5, tol: 0.03, why: `210 / (2π × 1) ≈ ${fmt(BW5, 1)} Hz; Q = f₀/BG ≈ ${fmt(Q5, 2)}. Geniş bir çentik: düşük Q.` },
      { text: 'Jeneratör frekansını **çentiğin dibine** ayarla: V_çıkış en küçük olsun (|H| < 0,1).', hint: `f₀ ≈ ${fmt(F05, 1)} Hz. Frekansı değiştirdikten sonra multimetrelerin oturması için kısa bir süre bekle.`, check: (x) => orig5(x) && Math.abs(fgen(x).props.freq - F05) <= 0.02 * F05 && ratio5(x) < 0.1, why: 'X_L = X_C: L + C kolunun reaktansı sıfır, geriye yalnız sargı direnci kalıyor. 20 Hz’de |H| ≈ 0,95 idi; burada giriş neredeyse tümüyle R üzerinde düşüyor.' },
      { kind: 'measure', text: 'Çentiğin dibinde |H| = V_çıkış / V_giriş yüzde kaç?', unit: '%', answer: (x) => ratio5(x) * 100, tol: 0.08, abs: 0.4, why: `Kuramsal dip r/(R + r) = 10/210 ≈ %${fmt(DEPTH5 * 100, 1)}; ölçüm %5–6 dolayında (dip çok dar olduğundan frekansın tam oturmaması ve sayısal çözümün küçük faz hatası birkaç binde ekler). 50 Hz uğultusu yaklaşık 20’de birine iniyor.` },
      { text: 'Frekansı **alt kesim frekansı f₁**’e ayarla: f₀’ın altında |H| = 0,707 ± 0,03 olan nokta.', hint: `f₁ = f₀·(√(1 + 1/(4Q²)) − 1/(2Q)) ≈ ${fmt(F1_5, 1)} Hz.`, check: (x) => orig5(x) && fgen(x).props.freq < F05 * 0.9 && Math.abs(ratio5(x) - Math.SQRT1_2) <= 0.03, why: `≈ ${fmt(F1_5, 1)} Hz. Üst kesim f₂ = f₀²/f₁ ≈ ${fmt(F2_5, 1)} Hz: f₀’a uzaklıkları eşit değil (14 Hz ve 19 Hz), oranları eşit. Farkları BG ≈ ${fmt(BW5, 1)} Hz.` },
      { text: '**Frekans ölçekleme (k_f = 10):** yalnız L ve C’yi değiştirerek çentiği **≈ 503 Hz**’e taşı (Q aynı kalsın), sonra jeneratörü yeni f₀’a ayarlayıp çentiği doğrula.', hint: 'L′ = L/10 = 100 mH, C′ = C/10 = 1 µF; R ve sargı direnci aynı. Jeneratör ≈ 503 Hz.', check: (x) => { const p = lc5(x); return res(x, 'R') === F5.R && Math.abs(p.L - F5.L / 10) <= 0.02 * (F5.L / 10) && Math.abs(p.C - F5.C / 10) <= 0.02 * (F5.C / 10) && Math.abs(fgen(x).props.freq - p.f0) <= 0.02 * p.f0 && ratio5(x) < 0.1; }, why: `√(L/C) = √(0,1/10⁻⁶) = 316,2 Ω değişmedi: Q hâlâ ${fmt(Q5, 2)}, BG ise 10 katına (${fmt(BW5 * 10, 0)} Hz) çıktı. Eğrinin logaritmik eksendeki biçimi aynı, yalnız yeri kaydı.` },
      { kind: 'calc', text: '**Empedans ölçekleme (k_m = 10):** bu 503 Hz’lik süzgeçte R = 2 kΩ kullanmak istiyorsun (L′ = 1 H olur). Aynı f₀ ve Q için C kaç **µF** olmalı?', unit: 'µF', answer: 0.1, tol: 0.02, why: 'C′ = C/k_m = 1 µF / 10 = 0,1 µF. Denetim: f₀ = 1/(2π√(1 × 10⁻⁷)) ≈ 503 Hz, bobinin 10 Ω direnci de 100 Ω’a ölçeklenirse Q = √(L/C)/(R + r) = 3162/2100 ≈ 1,51, öncekiyle aynı. Empedans düzeyi 10 kat arttı: süzgeç kaynağı 10 kat daha az yükler.' },
    ],
    quiz: [
      { q: 'f₀ = 1 kHz, Q = 5 olan bant geçiren süzgecin bant genişliği?', options: ['50 Hz', '200 Hz', '500 Hz', '5 kHz'], answer: 1, explain: 'BG = f₀/Q = 200 Hz.' },
      { q: 'Seri RLC’de bant **durduran** çıkış hangi eleman(lar) üzerinden alınır?', options: ['R', 'Yalnız L', 'Yalnız C', 'Seri L + C'], answer: 3, explain: 'f₀’da L + C kolunun toplam reaktansı sıfırdır: çıkış söner.' },
      { q: 'Bir süzgeçte tüm dirençler ve endüktanslar 100 ile çarpılıp tüm kapasiteler 100’e bölünüyor. Ne değişir?', options: ['f₀ 100 katına çıkar', 'Q 100 katına çıkar', 'Yalnız empedans düzeyi; f₀ ve Q aynı kalır', 'Hiçbir şey, akımlar da aynı kalır'], answer: 2, explain: 'Empedans ölçekleme: LC çarpımı ve √(L/C)/R oranı korunur; akımlar 100’de bire iner.' },
      { q: 'Normalize prototip: R = 1 Ω, L = 1 H, C = 1 F (ω₀ = 1 rad/s). R = 1 kΩ ve ω₀ = 10⁴ rad/s için L ve C?', options: ['100 mH, 100 nF', '1 H, 1 µF', '10 mH, 1 µF', '100 mH, 10 µF'], answer: 0, explain: 'L′ = k_m/k_f = 1000/10⁴ = 0,1 H; C′ = 1/(k_m·k_f) = 10⁻⁷ F.' },
    ],
    summary: ['Seri RLC: çıkış R’den → bant geçiren, L + C’den → bant durduran; H_BG + H_BD = 1.', 'f₀ = 1/(2π√(LC)), Q = √(L/C)/R, BG = f₀/Q = R/(2πL); f₁·f₂ = f₀².', 'Çentik derinliği bobin direnciyle sınırlıdır: r/(R + r).', 'Empedans ölçekleme: R, L × k_m; C ÷ k_m. Frekans ölçekleme: L, C ÷ k_f. İkisi de Q’yu korur.'],
  },
];
