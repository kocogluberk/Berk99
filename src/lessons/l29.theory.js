// Seviye 29 konu anlatımı: ders açılınca yüklenir (başlangıç paketini küçük tutar).
// Ders iskeleti (adımlar, sınav, kurulum) l29.js içindedir.
import { plot, sketch, sym, ARROW_DEF } from './kit.js';
import { fmt, par, D1, K1, RTH1, ISC1, VOC1, RWRONG1, T2, Z11, Z21, AP, BP, CP, ATOT, W50, RPH3, VF3, C4, L2_4, M4, LAID, LOPP, F5, F05, Q5, BW5, F1_5, F2_5, DEPTH5 } from './l29.js';

const fmtS = (v, d = 2) => fmt(v, d).replace('-', '−');

// çözümlü örnekler (simülatörde aynı yapıyla doğrulandı: V_a, I_kd, I_t binde birkaç içinde)
const E1 = { VS: 6, R1: 3000, RG: 6000, RF: 12000, R3: 9000 };

const E1K = E1.RF / E1.RG;

 // 2
const E1G = 1 / E1.R1 + 1 / E1.RG + (1 + E1K) / E1.R3;

const E1RTH = 1 / E1G;

 // 1,2 kΩ
const E1ISC = E1.VS / E1.R1;

 // 2 mA
const E1VOC = E1ISC * E1RTH;

 // 2,4 V
const E2 = { R: 2000, GM1: 0.25e-3, GM2: 1e-3 };

const E2R1 = 1 / (1 / E2.R - E2.GM1);

 // 4 kΩ
const E2R2 = 1 / (1 / E2.R - E2.GM2);

 // −2 kΩ
const E3RTH = 800;

const E3_1K = (1 / E3RTH - 1 / D1.R1 - 1 / D1.RG) * D1.R3;

 // 1 + K
const E3K = E3_1K - 1;

const E3RF = E3K * D1.RG;

 // 22,5 kΩ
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

const DP = 1 + T2.RB / T2.RC;

// çözümlü örnekler
const X21 = { RA: 200, RB: 300, RC: 600 };

const X21Z = { z11: X21.RA + X21.RC, z22: X21.RB + X21.RC, z21: X21.RC };

const X21DZ = X21Z.z11 * X21Z.z22 - X21Z.z21 * X21Z.z21;

const X21A = X21Z.z11 / X21Z.z21;

const X21B = X21DZ / X21Z.z21;

const X21C = 1 / X21Z.z21;

const X21D = X21Z.z22 / X21Z.z21;

const X22RL = 6000;

 // uygulamadaki T ağının kapı 2’sine yük (simülatörde: V₂ ≈ 6,17 V, R_giriş ≈ 3,18 kΩ)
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

const X32Y = [1 / 1000, 1 / 2000, 1 / 1000];

 // R_B = 2 kΩ (simülatörde: I_N ≈ 1,8 mA; nötrsüz V_AN′ ≈ 3,23 V)
const X32IN = Math.hypot(...ysum(X32Y)) * VF3 * 1000;

 // mA
const X33VN = Math.hypot(...ysum(X32Y)) / X32Y.reduce((a, b) => a + b, 0);

 // V_N′N / V_f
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

const X52F = 100;

 // simülatörde 100 Hz’de |H| ≈ 0,915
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

// ------------------------------------------------------------------ derinleşme bölümleri
// 29.1 — sonlu açık çevrim kazancı (uygulama devresi), emetör izleyici
/** Op-amp açık çevrim kazancı A iken evirici katın etkin kazancı K_e = K / (1 + (1 + K)/A) */
const keffA = (a) => K1 / (1 + (1 + K1) / a);

/** A sonluyken a–toprak R_th: v₋ = K_e·v_a/A, R_g akımı (1 − K_e/A)·v_a/R_g */
const rthA = (a) => 1 / (1 / D1.R1 + (1 - keffA(a) / a) / D1.RG + (1 + keffA(a)) / D1.R3);

const GAIN_LBL = { 10: '10', 100: '100', 1000: '1000', 10000: '10⁴', 100000: '10⁵' };

const GAIN_ROWS = [10, 100, 1000, 1e4, 1e5].map((a) => [GAIN_LBL[a], fmt(keffA(a), 4), fmt(rthA(a), 1), `%${fmt(((rthA(a) - RTH1) / RTH1) * 100, a >= 1e4 ? 3 : 2)}`]);

const X14 = { RPI: 2500, BETA: 100, RE: 1000, RS: 10000, RB: 47000 };

const X14RINB = X14.RPI + (X14.BETA + 1) * X14.RE;

const X14RIN = par(X14.RB, X14RINB);

const X14RSP = par(X14.RS, X14.RB);

const X14RS = (X14.RPI + X14RSP) / (X14.BETA + 1);

const X14ROUT = par(X14.RE, X14RS);

// denetim: emetöre V_t = 1 V, düğüm düğüm çözüm
const X14ROUT2 = (() => {
  const vt = 1;
  const ib = -vt / (X14.RPI + X14RSP); // beyzden emetöre r_π akımı
  const it = vt / X14.RE - (X14.BETA + 1) * ib;
  return vt / it;
})();

// 29.2 — Örnek 1’deki T ağının bütün takımları, kaynak dirençli Thevenin
const X24Y = { y11: X21Z.z22 / X21DZ, y12: -X21Z.z21 / X21DZ, y22: X21Z.z11 / X21DZ };

const X24H = { h11: X21DZ / X21Z.z22, h12: X21Z.z21 / X21Z.z22, h21: -X21Z.z21 / X21Z.z22, h22: 1 / X21Z.z22 };

const PARAM_ROWS = [
  ['z', `z₁₁ = ${fmt(X21Z.z11, 0)} Ω`, `z₁₂ = z₂₁ = ${fmt(X21Z.z21, 0)} Ω`, `z₂₂ = ${fmt(X21Z.z22, 0)} Ω`, 'z₁₂ = z₂₁'],
  ['y', `y₁₁ = ${fmt(X24Y.y11 * 1000, 3)} mS`, `y₁₂ = y₂₁ = ${fmtS(X24Y.y12 * 1000, 3)} mS`, `y₂₂ = ${fmt(X24Y.y22 * 1000, 3)} mS`, 'y₁₂ = y₂₁'],
  ['h', `h₁₁ = ${fmt(X24H.h11, 0)} Ω`, `h₁₂ = ${fmt(X24H.h12, 3)}, h₂₁ = ${fmtS(X24H.h21, 3)}`, `h₂₂ = ${fmt(X24H.h22 * 1000, 3)} mS`, 'h₁₂ = −h₂₁'],
  ['ABCD', `A = ${fmt(X21A, 3)}`, `B = ${fmt(X21B, 0)} Ω, C = ${fmt(X21C * 1000, 3)} mS`, `D = ${fmt(X21D, 2)}`, 'AD − BC = 1'],
];

const X24 = { VS: 10, RS: 100 };

const X24P = X21Z.z21 * X21Z.z21;

 // z₁₂·z₂₁
const X24ZTH = X21Z.z22 - X24P / (X21Z.z11 + X24.RS);

const X24VTH = (X21Z.z21 * X24.VS) / (X21Z.z11 + X24.RS);

const X24PMAX = X24VTH ** 2 / (4 * X24ZTH);

const X24ZIN = X21Z.z11 - X24P / (X21Z.z22 + X24ZTH);

// 29.3 — simetrili bileşenler, iki wattmetre
const cpol = (m, deg) => [m * Math.cos((deg * Math.PI) / 180), m * Math.sin((deg * Math.PI) / 180)];

const cadd = (...zs) => zs.reduce(([a, b], [c, d]) => [a + c, b + d], [0, 0]);

const crot = ([re, im], deg) => {
  const r = (deg * Math.PI) / 180;
  return [re * Math.cos(r) - im * Math.sin(r), re * Math.sin(r) + im * Math.cos(r)];
};

const cabs = ([re, im]) => Math.hypot(re, im);

const cang = ([re, im]) => (Math.atan2(im, re) * 180) / Math.PI;

/** Açıyı tam dereceye yuvarlayıp yaz (−0° çıkmasın) */
const deg = (z) => fmtS(Math.round(cang(z)) || 0, 0);

const X34 = { IA: 20, IB: 15, IC: 10 };

const X34I = [cpol(X34.IA, 0), cpol(X34.IB, -120), cpol(X34.IC, 120)];

const X34SUM = cadd(...X34I);

const X34_0 = X34SUM.map((v) => v / 3);

const X34_1 = cadd(X34I[0], crot(X34I[1], 120), crot(X34I[2], 240)).map((v) => v / 3);

const X34_2 = cadd(X34I[0], crot(X34I[1], 240), crot(X34I[2], 120)).map((v) => v / 3);

const WM2 = { V: 400, I: 10 };

const wattPlot = plot({
  series: [
    { fn: (p) => (WM2.V * WM2.I * Math.cos(((30 + p) * Math.PI) / 180)) / 1000, label: 'W₁ (kW)' },
    { fn: (p) => (WM2.V * WM2.I * Math.cos(((30 - p) * Math.PI) / 180)) / 1000, label: 'W₂ (kW)' },
    { fn: (p) => (Math.sqrt(3) * WM2.V * WM2.I * Math.cos((p * Math.PI) / 180)) / 1000, label: 'P = W₁ + W₂', dash: true },
  ],
  x0: -90,
  x1: 90,
  y0: -2.5,
  y1: 7.5,
  xlabel: 'Yük açısı φ (°), endüktif yük pozitif',
  ylabel: 'kW',
  hlines: [{ y: 0 }],
  vlines: [{ x: 60, label: 'W₁ = 0' }],
  ticksX: [-90, -60, -30, 0, 30, 60, 90],
});

// 29.4 — kaçak endüktans (açık/kısa devre deneyi), rezonanslı kablosuz aktarım
const X43 = { V1: 230, I1: 0.1, V2: 23, VK: 12, IK: 0.4 };

const X43L1 = X43.V1 / (W50 * X43.I1);

const X43M = X43.V2 / (W50 * X43.I1);

const X43LK = X43.VK / (W50 * X43.IK);

 // L₁(1 − k²)
const X43K = Math.sqrt(1 - X43LK / X43L1);

const X43L2 = X43M ** 2 / (X43K ** 2 * X43L1);

const X44 = { F: 100e3, L: 24e-6, R: 0.15, K: 0.2, RL: 5, V: 10 };

const X44W = 2 * Math.PI * X44.F;

const X44XL = X44W * X44.L;

const X44Q = X44XL / X44.R;

const X44C = 1 / (X44W * X44XL);

const X44WM = X44.K * X44XL;

/** Seri–seri ayarlı bağlantının rezonanstaki verimi (özdeş sargılar, R₁ = R₂ = R) */
const wptEta = (rl) => {
  const rr = X44WM ** 2 / (X44.R + rl);
  return (rr / (X44.R + rr)) * (rl / (X44.R + rl));
};

const X44RR = X44WM ** 2 / (X44.R + X44.RL);

const X44ETA = wptEta(X44.RL);

const X44I1 = X44.V / (X44.R + X44RR);

const X44PIN = X44.V * X44I1;

const X44PL = ((X44WM * X44I1) / (X44.R + X44.RL)) ** 2 * X44.RL;

const X44RLOPT = X44.R * Math.sqrt(1 + (X44.K * X44Q) ** 2);

/** En büyük verim, başarım ölçütü x = k²Q₁Q₂ cinsinden */
const etaMax = (x) => x / (1 + Math.sqrt(1 + x)) ** 2;

const X44EMAX = etaMax((X44.K * X44Q) ** 2);

/** η_max = 0,9 için gereken kQ: (u − 1)/(u + 1) = 0,9 ⇒ u = 19 ⇒ k²Q² = 360 */
const KQ90 = Math.sqrt(19 ** 2 - 1);

const effPlot = plot({
  series: [30, 100, 300].map((q) => ({
    pts: Array.from({ length: 101 }, (_, i) => {
      const lk = -2 + i / 50;
      return [lk, 100 * etaMax((10 ** lk * q) ** 2)];
    }),
    label: `Q = ${q}`,
  })),
  x0: -2,
  x1: 0,
  y0: 0,
  y1: 100,
  xlabel: 'log₁₀ k',
  ylabel: 'η_max (%)',
  vlines: [{ x: Math.log10(X44.K), label: 'k = 0,2' }],
  hlines: [{ y: 90, label: '%90' }],
});

const leakFig = sketch(
  `${sym.wire([[20, 40], [60, 40]])}<path class="sk-s" d="M60 40 q8 -16 16 0 q8 -16 16 0 q8 -16 16 0"/>${sym.text(84, 18, 'L_σ = (1 − k²)·L₁')}${sym.wire([[108, 40], [210, 40]])}${sym.dot(150, 40)}${sym.wire([[150, 40], [150, 55]])}<path class="sk-s" d="M150 55 q14 6 0 12 q14 6 0 12 q14 6 0 12 V125"/>${sym.text(168, 88, 'L_m = k²·L₁', 'sk-t', 'start')}${sym.wire([[150, 125], [150, 140]])}${sym.dot(150, 140)}${sym.wire([[20, 140], [210, 140]])}${sym.box(255, 90, 90, 110, 'ideal 1 : n_e')}${sym.wire([[300, 40], [350, 40]])}${sym.wire([[300, 140], [350, 140]])}${sym.text(20, 94, 'V₁', 'sk-t', 'start')}${sym.text(360, 94, 'V₂', 'sk-t', 'end')}${sym.text(255, 162, 'n_e = √(L₂/L₁) / k', 'sk-al')}`,
  380,
  170,
);

// 29.5 — kutup–sıfır, tolerans
/** 50 Hz’e ayarlı ideal (r = 0) çentikte C, (1 + tol) katına çıkınca 50 Hz’deki |H| (dB); Q da √(1 + tol) ile küçülür */
const tolDb = (q, tol) => 20 * Math.log10(notchMag(Math.sqrt(1 + tol), q / Math.sqrt(1 + tol)));

const TOLS = [-0.05, -0.02, 0.02, 0.05];

const TOL_ROWS = [1.5, 5, 10, 30].map((q) => [fmt(q, 1).replace(',0', ''), ...TOLS.map((t) => `${fmtS(tolDb(q, t), 1)} dB`)]);

const X54 = { L: 0.5, r: 4, R: 150, F: 60, TOL: 0.05 };

const X54W0 = 2 * Math.PI * X54.F;

const X54C = 1 / (X54W0 ** 2 * X54.L);

const X54A = (X54.R + X54.r) / (2 * X54.L);

const X54WD = Math.sqrt(X54W0 ** 2 - X54A ** 2);

const X54ZR = X54.r / (2 * X54.L);

const X54ZI = Math.sqrt(X54W0 ** 2 - X54ZR ** 2);

const X54Q = X54W0 / (2 * X54A);

const X54D = [Math.hypot(X54ZR, X54W0 - X54ZI), Math.hypot(X54ZR, X54W0 + X54ZI), Math.hypot(X54A, X54W0 - X54WD), Math.hypot(X54A, X54W0 + X54WD)];

const X54H0 = (X54D[0] * X54D[1]) / (X54D[2] * X54D[3]);

const X54F0P = X54.F / Math.sqrt(1 + X54.TOL);

const X54X = X54W0 * X54.L - 1 / (X54W0 * X54C * (1 + X54.TOL));

const X54HT = Math.hypot(X54.r, X54X) / Math.hypot(X54.R + X54.r, X54X);

export const THEORY = {
  'l29-bagimli': [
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
      { box: 'tip', title: 'Fiziksel anlamı ve hızlı sağlama', text: 'R_th, uçlara 1 V uygulayınca devrenin kaç amper “geri ittiğinin” tersidir. Bağımlı kaynak R₃’ün öbür ucunu −K·v_a’ya çektiği için R₃ üzerindeki gerilim (1 + K) kat büyür ve test kaynağından (1 + K) kat fazla akım çekilir: uçlar daha “sert” görünür. Sağlama için iki uç durumu dene: K = 0’da sonuç dirençlerin paralel eşdeğerine inmeli; K → ∞’da R₃ terimi baskın olur ve R_th → R₃/(1 + K) gibi sıfıra gitmelidir.' },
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
      { box: 'note', title: 'Simülatör neyi modeller?', text: 'µA741 burada küçük sinyal açık çevrim kazancı ≈ 10⁵ (çıkış orta noktasındayken; raylara yaklaştıkça düşer), çıkış direnci 75 Ω olan ve çıkışı raylara 2 V’tan fazla yaklaşamayan bir yükselteçtir. Girişleri akım çekmez; ofset gerilimi, giriş kutuplama akımı ve frekansla düşen kazanç (kazanç-bant genişliği) **modellenmez**. Bu yüzden − girişi neredeyse tam 0 V’tadır ve ölçümler hesapla binde birkaç içinde örtüşür. Gerçek bir 741’de ≈ 80 nA giriş akımı ve 1–2 mV ofset vardır; mA düzeyindeki bu deneyde etkileri ihmal edilir. Bağımlı kaynak modeli ise ancak çıkış doymadıkça geçerlidir: K·|v_a| ≈ 10 V’u aşarsa v_o artık v_a ile orantılı değildir ve R_th formülü bozulur.' },
      { box: 'life', text: 'Ses yükselteçlerinde hoparlörü süren çıkış katının çıkış direnci, geri besleme sayesinde miliohm düzeyine iner; kataloglardaki “sönüm faktörü” bunu anlatır. Fikir bu dersle aynıdır: hiçbir direnci değiştirmeden, kazanç uçlardan görünen direnci belirler.' },
      { h: 'Derinleşme: Miller teoremi, sonlu kazanç ve düğüm matrisinin simetrisi' },
      { p: '**Miller teoreminin genel biçimi.** İki düğüm (1 ve 2) arasına Z empedansı bağlı ve V₂ = K·V₁ olsun; K, devrenin geri kalanınca belirlenen gerilim oranıdır. 1. düğümden Z’ye akan akım (V₁ − V₂)/Z = V₁(1 − K)/Z’dir; aynı akımı, 1. düğümden toprağa bağlı Z₁ = Z/(1 − K) çeker. 2. düğüm tarafında aynı akım −V₂(1 − 1/K)/Z olarak görünür ve Z₂ = Z/(1 − 1/K) bulunur. Böylece köprü eleman, iki ayrı toprak bağlantılı elemana dönüşür.' },
      { formula: 'Z₁ = Z / (1 − K)        Z₂ = Z / (1 − 1/K) = Z·K / (K − 1)', where: 'K = V₂/V₁, Z yerindeyken hesaplanan oran. Bu dersteki devrede K = −K_v olduğundan Z₁ = R₃/(1 + K_v). K’yı Z’siz devreden almak bir yaklaşımdır; yükseltecin çıkış direnci büyükse hata verir.' },
      { list: ['**K < 0 (evirici kazanç):** Z₁ = Z/(1 + |K|) küçülür. Kolektör–beyz sığasının girişte (1 + |K|) kat büyük görünmesi (Miller sığası) yükselteçlerin bant genişliğini sınırlayan başlıca etkidir.', '**0 < K < 1 (izleyici):** Z₁ = Z/(1 − K) büyür. Buna **önyükleme** (bootstrapping) denir; K = 0,99 ile bir direnç girişten 100 kat büyük görünür.', '**K > 1 (evirmeyen kazanç):** Z₁ negatif olur. Negatif empedans dönüştürücü (NIC) bu ilkeyle çalışır.'] },
      { p: '**Sonlu açık çevrim kazancı.** İdeal op-amp’ta − giriş tam sanal topraktır; gerçekte v₋ = −v_o/A’dır. Evirici katın − giriş düğümünde KAY yazılırsa (v_a − v₋)/R_g = (v₋ − v_o)/R_f ve v₋ = −v_o/A’dan etkin kazanç K_e = K/(1 + (1 + K)/A) çıkar; R_g’nin a düğümünden çektiği akım da (1 − K_e/A) katına iner. Thevenin iletkenliği G_th = 1/R₁ + (1 − K_e/A)/R_g + (1 + K_e)/R₃ olur. Uygulamadaki değerlerle (K = 1) kodla hesaplanan tablo:' },
      { table: { head: ['Açık çevrim kazancı A', 'Etkin kazanç K_e', 'R_th (Ω)', 'İdeale göre hata'], rows: GAIN_ROWS } },
      { p: 'Simülatördeki µA741 modelinin küçük sinyal kazancı A ≈ 10⁵’tir (modeldeki 2·10⁵ parametresi, tanh biçimli çıkış eğrisinin orta noktasında yarıya iner). Bu kazanç hatayı yüz binde birler düzeyinde tutar; ölçümlerin hesapla bu kadar iyi örtüşmesinin bir nedeni budur. Kazancın frekansla düşmesi simülatörde modellenmez; gerçek bir 741’de kazanç-bant genişliği çarpımı yaklaşık 1 MHz olduğundan A, 10 kHz dolayında yaklaşık 100’e iner ve tablodaki hatalar AC ölçümde görünür hâle gelir.' },
      { p: '**Düğüm matrisi neden simetrik değil?** Yalnız dirençli bir devrede düğüm iletkenlik matrisi simetriktir (G_ij = G_ji): i ile j arasındaki direnç iki düğümün denkleminde aynı katsayıyla görünür. Bir GKAK (i = g_m·v_x) ise kontrol düğümünün **sütununa**, akımı bastığı düğümün **satırına** g_m ekler; karşı hücreye eklemez. Matris simetrisini, devre de karşılıklılığını (iki kapılıda z₁₂ = z₂₁) kaybeder. SPICE gibi benzetim programları bu yüzden simetrik olmayan genel bir doğrusal sistemi değiştirilmiş düğüm analiziyle (MNA) çözer; gerilim kaynaklı bağımlı kaynaklar (GKGK, AKGK) akımları ek bilinmeyen olarak sisteme katar.' },
      {
        example: {
          title: 'Örnek 4: Emetör izleyicinin giriş ve çıkış direnci',
          q: `Bir emetör izleyicide transistörün küçük sinyal modeli: beyz–emetör arasında r_π = ${fmt(X14.RPI / 1000, 1)} kΩ ve kolektörden emetöre i_c = β·i_b akımı basan bir AKAK (β = ${X14.BETA}). Emetörden toprağa R_E = ${fmt(X14.RE / 1000, 0)} kΩ, beyzden toprağa kutuplama direnci R_B = ${fmt(X14.RB / 1000, 0)} kΩ; kaynak direnci R_s = ${fmt(X14.RS / 1000, 0)} kΩ, kolektör AC topraktır. (a) Kaynağın gördüğü giriş direncini (R_B dahil), (b) emetörden görülen çıkış direncini test kaynağıyla bul.`,
          given: [`r_π = ${fmt(X14.RPI / 1000, 1)} kΩ, β = ${X14.BETA}`, `R_E = ${fmt(X14.RE / 1000, 0)} kΩ, R_B = ${fmt(X14.RB / 1000, 0)} kΩ, R_s = ${fmt(X14.RS / 1000, 0)} kΩ`],
          steps: [
            '(a) Beyze V_t uygula, beyze giren akım i_b olsun. Emetör düğümünde R_E’den i_b + β·i_b = (β + 1)·i_b akar: V_t = i_b·r_π + (β + 1)·i_b·R_E.',
            `Beyzden bakış: r_π + (β + 1)·R_E = ${fmt(X14.RPI / 1000, 1)} + ${X14.BETA + 1} × ${fmt(X14.RE / 1000, 0)} = ${fmt(X14RINB / 1000, 1)} kΩ; R_B ile paralel: R_giriş = ${fmt(X14.RB / 1000, 0)}k ‖ ${fmt(X14RINB / 1000, 1)}k ≈ ${fmt(X14RIN / 1000, 2)} kΩ.`,
            `(b) Bağımsız kaynak sıfırlanır: beyzden toprağa R_s′ = R_s ‖ R_B ≈ ${fmt(X14RSP / 1000, 2)} kΩ kalır. Emetöre V_t uygulanınca beyz yolu r_π + R_s′ üzerinden toprağa bağlanır: i_b = −V_t/(r_π + R_s′).`,
            'Emetör düğümünde KAY (giren = çıkan): I_t + β·i_b + i_b = V_t/R_E ⇒ I_t = V_t·[1/R_E + (β + 1)/(r_π + R_s′)].',
            `R_çıkış = R_E ‖ (r_π + R_s′)/(β + 1) = ${fmt(X14.RE, 0)} Ω ‖ ${fmt(X14RS, 1)} Ω ≈ ${fmt(X14ROUT, 1)} Ω. Düğüm düğüm sayısal denetim: ${fmt(X14ROUT2, 1)} Ω.`,
          ],
          result: `R_giriş ≈ ${fmt(X14RIN / 1000, 1)} kΩ (kutuplama direnci R_B ile paralel olduğu için 47 kΩ’un altında kalır), R_çıkış ≈ ${fmt(X14ROUT, 0)} Ω. Bağımlı kaynak emetördeki direnci beyzden (β + 1) kat büyük, beyz tarafındaki direnci emetörden (β + 1) kat küçük gösterir; emetör izleyicinin “empedans dönüştürücü” adı buradan gelir.`,
          verify: [X14ROUT, X14ROUT2, 1e-9],
        },
      },
      { box: 'design', title: 'Negatif direnç (NIC)', text: 'İster: uçlarından −2 kΩ görünen, ±2 V tepe sinyale kadar doğrusal kalan iki uçlu bir devre. Kısıtlar: tek op-amp, ±12 V besleme (çıkış yaklaşık ±10 V’ta doyar), E12 serisi dirençler. İpucu: kazancı K = 1 + R_a/R_b olan evirmeyen yükseltecin + girişini uç olarak kullan, çıkışını R üzerinden aynı uca geri bağla; Miller bağıntısı Z₁ = R/(1 − K) negatif bir direnç verir. Doğrusal aralığı K·2 V ≤ 10 V koşulundan çıkar. Devreyi R_k iç dirençli bir kaynağa bağladığında R_k ile −2 kΩ’un paralel eşdeğerinin işaretine göre devrenin kararlı mı yoksa doymaya kaçan bir anahtar mı olduğunu tartış.' },
      { box: 'read', text: 'Hayt–Kemmerly–Durbin — *Engineering Circuit Analysis*: bağımlı kaynaklı devrelerde Thevenin ve Norton eşdeğerleri. Alexander–Sadiku — *Fundamentals of Electric Circuits*: bağımlı kaynaklar ve test kaynağı yöntemi. Sedra–Smith — *Microelectronic Circuits*: Miller teoremi, BJT küçük sinyal modelleri, emetör izleyici ve önyükleme.' },
      { recap: ['Bağımlı kaynak bir dış uyarı değil, yükselten elemanın modelidir; analizde kontrol bağıntısı ek denklem olarak yazılır.', 'Thevenin, Norton ve süperpozisyonda yalnız bağımsız kaynaklar sıfırlanır.', 'R_th iki yoldan bulunur: V_ad / I_kd ya da bağımsız kaynaklar sıfırken V_t / I_t. Bağımsız kaynak yoksa yalnız test kaynağı işe yarar.', 'Uçları arasındaki gerilimi (1 + K) kat büyüten bir yükseltece bağlı direnç, (1 + K) kat küçük görünür (Miller).', 'Bağımlı kaynak R_th’yi büyütebilir, küçültebilir ya da negatif yapabilir; negatif R_th devrenin dışarıya güç verdiği anlamına gelir.', 'Miller: Z₁ = Z/(1 − K); K < 0 küçültür, 0 < K < 1 büyütür (önyükleme), K > 1 negatif direnç verir. Sonlu kazançta K_e = K/(1 + (1 + K)/A).'] },
      {
        check: [
          { q: 'Uygulama devresinde K = 0 olsaydı (R_f = 0) R_th kaç olurdu? Neden?', a: `Bağımlı kaynak 0 V üretir, R₃’ün öbür ucu topraktaymış gibi olur: R_th = R₁ ‖ R_g ‖ R₃ = ${fmt(RWRONG1, 0)} Ω. Bağımlı kaynağı yok sayan yöntem yalnız bu durumda doğru çıkar.` },
          { q: 'Bir devrede V_ad = 4 V ölçülüyor; uçlar kısa devre edilince akım, V_ad’nin süreceği yönün tersine 2 mA akıyor. R_th hakkında ne söylersin?', a: 'I_kd’nin işareti V_ad ile zıttır: R_th = 4 V / (−2 mA) = −2 kΩ. Negatif eşdeğer direnç; içeride bir aktif eleman (bağımlı kaynak) olmalı.' },
          { q: 'Test kaynağını 1 V yerine 5 V seçsen R_th sonucu değişir mi?', a: 'Doğrusal devrede I_t de 5 katına çıkar, oran aynı kalır. Yalnız op-amp çıkışı −K·V_t olduğundan büyük K ile 5 V çıkışı doyma sınırına itebilir; o zaman sonuç bozulur.' },
          { q: 'Bir AKAK’ın kontrol akımı, kısa devre edilen uçlardan geçen akımsa V_ad / I_kd yönteminde bağımlı kaynak “susar” mı?', a: 'Hayır. Kısa devrede o akım sıfır olmaz, büyüyebilir; bağımlı kaynak çalışmaya devam eder ve I_kd denklemine girer. “Kısa devrede susar” kolaylığı yalnız kontrol büyüklüğü uç gerilimi olduğunda geçerlidir.' },
          { q: 'R₃’ten geçen akımı yazarak R₃’ün neden R₃/(1 + K) gibi göründüğünü göster.', a: 'i = (v_a − (−K·v_a))/R₃ = (1 + K)·v_a/R₃ = v_a / (R₃/(1 + K)). a düğümü açısından aynı v_a ile aynı akımı çeken direnç R₃/(1 + K)’dır.' },
          { q: 'Kazancı K = +0,95 olan bir izleyicinin girişi ile çıkışı arasına 100 kΩ bağlanmış. Girişten bu direnç nasıl görünür?', a: 'Miller: Z₁ = 100 kΩ/(1 − 0,95) = 2 MΩ. Önyükleme (bootstrapping) direnci 20 kat büyük gösterir.' },
          { q: 'Uygulama devresinde op-amp’ın açık çevrim kazancı yalnız A = 10 olsaydı R_th ne olurdu? Neden ideal değerden büyük?', a: `Tablodan ≈ ${fmt(rthA(10), 0)} Ω. Etkin kazanç K_e = 1/(1 + 2/10) ≈ ${fmt(keffA(10), 3)}’e düşer; R₃’ü küçük gösteren (1 + K_e) çarpanı azalır, ayrıca R_g’den çekilen akım (1 − K_e/A) katına iner. İletkenlik azaldığı için direnç büyür.` },
        ],
      },
    ],
  'l29-ikikapili': [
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
      { box: 'mistake', title: 'y₁₁ = 1/z₁₁ sanmak', text: `z₁₁ çıkış **açıkken**, y₁₁ çıkış **kısayken** ölçülür; ikisi farklı devrelerin giriş büyüklükleridir ve genelde y₁₁ ≠ 1/z₁₁’dir. Doğru dönüşüm y₁₁ = z₂₂/Δz’dir. Bu dersteki T ağında 1/z₁₁ = ${fmt((1 / Z11) * 1000, 3)} mS iken y₁₁ = ${fmt(((T2.RB + T2.RC) / (Z11 * (T2.RB + T2.RC) - Z21 * Z21)) * 1000, 3)} mS’dir (kısa çıkışta R_b, R_c’ye paralel girer ve giriş direnci düşer). Matris olarak [y] = [z]⁻¹; tek tek elemanların tersi değil.` },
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
      { h: 'Derinleşme: sonlandırılmış iki kapılı ve bağlantı kuralları' },
      { p: 'Gerçek kullanımda bir iki kapılı iki uçtan da sonlandırılır: girişte iç empedansı Z_s olan bir V_s kaynağı, çıkışta Z_L yükü. z denklemlerine V₁ = V_s − Z_s·I₁ ve V₂ = −Z_L·I₂ konunca dört bilinmeyenli sistem iki denkleme iner ve tasarımın bütün büyüklükleri kapalı biçimde çıkar:' },
      { formula: 'Z_giriş = z₁₁ − z₁₂z₂₁ / (z₂₂ + Z_L)\nZ_th (kapı 2) = z₂₂ − z₁₂z₂₁ / (z₁₁ + Z_s)        V_th = z₂₁·V_s / (z₁₁ + Z_s)\nV₂ / V_s = z₂₁·Z_L / [ (z₁₁ + Z_s)(z₂₂ + Z_L) − z₁₂z₂₁ ]', where: 'Z_L → ∞ için Z_giriş = z₁₁; Z_L = 0 için Z_giriş = Δz/z₂₂ = h₁₁. Aynı biçim y, h ve ABCD takımlarıyla da yazılabilir; hangi takımın verildiğine göre seçilir.' },
      { steps: ['Çıkış: V₂ = −Z_L·I₂ ikinci z denklemine konur: −Z_L·I₂ = z₂₁I₁ + z₂₂I₂ ⇒ I₂ = −z₂₁·I₁/(z₂₂ + Z_L).', 'Bu I₂ birinci denkleme konur: V₁ = [z₁₁ − z₁₂z₂₁/(z₂₂ + Z_L)]·I₁. Köşeli parantez Z_giriş’tir: yük, z₁₂z₂₁ çarpanıyla girişe “yansır”.', 'Kapı 2’den bakınca roller değişir: V_s = 0 yapılır, girişte Z_s kalır; aynı işlemle Z_th = z₂₂ − z₁₂z₂₁/(z₁₁ + Z_s). Açık çıkışta I₂ = 0, I₁ = V_s/(z₁₁ + Z_s) ve V_th = z₂₁·I₁.', 'Bağlaşımlı bobinlerin yansıyan empedansı (29.4) bunun özel hâlidir: z₁₁ = jωL₁, z₂₂ = jωL₂, z₁₂z₂₁ = (jωM)² = −(ωM)² ⇒ Z_giriş = jωL₁ + (ωM)²/(jωL₂ + Z_L).'] },
      { p: '**Bağlantı kuralları.** İki iki kapılı birleştirildiğinde hangi kapı büyüklüklerinin **ortak** olduğuna bakılır; ortak büyüklükleri bağımsız değişken alan takımın matrisleri **toplanır**:' },
      { list: ['**Seri–seri** (girişler seri, çıkışlar seri): kapı akımları ortak → [z] = [z_a] + [z_b].', '**Paralel–paralel**: kapı gerilimleri ortak → [y] = [y_a] + [y_b].', '**Seri–paralel** (girişler seri, çıkışlar paralel): [h] = [h_a] + [h_b]; geri beslemeli yükselteçlerin seri–paralel (gerilim örnekleyen, gerilim karşılaştıran) yapısı.', '**Kaskad**: [T] = [T_a]·[T_b] (ABCD), sıra önemli.'] },
      { p: 'Toplama kuralları, birleştirmeden sonra her kapıya giren akımın aynı kapının öbür ucundan aynen çıkmasına (**kapı koşulu**) dayanır. Ortak toprağı olan iki üç uçlu ağ seri bağlanınca topraklar arasında dolaşan bir akım bu koşulu bozabilir ve [z] toplamı yanlış sonuç verir; bunu denetleyen sınamaya Brune sınaması denir. Güvenli yol, ağlardan birini 1:1 ideal trafoyla yalıtmaktır. Dönüşüm formülleriyle Örnek 1’deki T ağının dört takımı (kodla hesaplandı; her satırda karşılıklılığın o takımdaki biçimi görülüyor):' },
      { table: { head: ['Takım', 'Giriş tarafı', 'Geçiş terimleri', 'Çıkış tarafı', 'Karşılıklılık'], rows: PARAM_ROWS } },
      {
        example: {
          title: 'Örnek 4: Kaynak dirençli sürüşte en büyük güç',
          q: `Örnek 1’deki T ağı (R_a = ${X21.RA} Ω, R_b = ${X21.RB} Ω, R_c = ${X21.RC} Ω) kapı 1’den iç direnci ${X24.RS} Ω olan ${X24.VS} V’luk bir kaynakla sürülüyor. Kapı 2’nin Thevenin eşdeğerini z parametreleriyle bul; en çok güç çeken yük direncini, bu gücü ve o yük takılıyken kaynağın gördüğü giriş direncini hesapla. Sonucu eleman düzeyinde denetle.`,
          given: [`z₁₁ = ${X21Z.z11} Ω, z₂₂ = ${X21Z.z22} Ω, z₁₂ = z₂₁ = ${X21Z.z21} Ω`, `V_s = ${X24.VS} V, Z_s = ${X24.RS} Ω`],
          steps: [
            `z₁₁ + Z_s = ${X21Z.z11 + X24.RS} Ω, z₁₂z₂₁ = ${fmt(X24P / 1e5, 1)}·10⁵ Ω².`,
            `Z_th = z₂₂ − z₁₂z₂₁/(z₁₁ + Z_s) = ${X21Z.z22} − ${fmt(X24P / (X21Z.z11 + X24.RS), 0)} = ${fmt(X24ZTH, 0)} Ω.`,
            `V_th = z₂₁·V_s/(z₁₁ + Z_s) = ${X21Z.z21} × ${X24.VS} / ${X21Z.z11 + X24.RS} ≈ ${fmt(X24VTH, 3)} V.`,
            `En büyük güç R_L = Z_th = ${fmt(X24ZTH, 0)} Ω’da: P_max = V_th²/(4·R_L) ≈ ${fmt(X24PMAX * 1000, 1)} mW; yük gerilimi V_th/2 ≈ ${fmt(X24VTH / 2, 2)} V.`,
            `Bu yükte Z_giriş = z₁₁ − z₁₂z₂₁/(z₂₂ + R_L) = ${X21Z.z11} − ${fmt(X24P / (X21Z.z22 + X24ZTH), 1)} ≈ ${fmt(X24ZIN, 1)} Ω.`,
            `Eleman düzeyinde: kaynak sıfırken kapı 2’den R_b + R_c ‖ (R_a + R_s) = ${X21.RB} + ${X21.RC} ‖ ${X21.RA + X24.RS} = ${fmt(X21.RB + par(X21.RC, X21.RA + X24.RS), 0)} Ω görünür.`,
          ],
          result: `Kapı 2 ≈ ${fmt(X24VTH, 2)} V arkasında ${fmt(X24ZTH, 0)} Ω’dur; ${fmt(X24ZTH, 0)} Ω’luk yük ≈ ${fmt(X24PMAX * 1000, 1)} mW çeker ve kaynak ≈ ${fmt(X24ZIN, 0)} Ω görür. Kaynak direnci, açık devre z₂₂ = ${X21Z.z22} Ω yerine daha küçük bir çıkış direnci verdi: kapı 1’in sonlandırılması kapı 2’yi etkiler.`,
          verify: [X24ZTH, X21.RB + par(X21.RC, X21.RA + X24.RS), 1e-9],
        },
      },
      { box: 'design', title: '600 Ω’luk 10 dB T zayıflatıcı', text: 'İster: 600 Ω’luk bir ses hattına takılacak, 10 dB zayıflatan simetrik T ağı; iki ucu da 600 Ω ile sonlandırıldığında her uçtan 600 Ω görünmeli. Kısıtlar: E24 serisi %1 dirençler; en kötü toleransta zayıflama 10 ± 0,2 dB, giriş direnci 600 Ω ± %2. İpucu: simetrik ağda R_a = R_b. Z_giriş formülünde Z_L = 600 Ω koyup Z_giriş = 600 Ω ve V₂/V₁ = 10^(−10/20) koşullarından iki denklem kur; sonuçları bilinen R_a = Z₀(N − 1)/(N + 1), R_c = 2Z₀N/(N² − 1) (N = 10^(dB/20)) bağıntılarıyla karşılaştır, sonra en yakın E24 değerleriyle tolerans çözümlemesini yap.' },
      { box: 'read', text: 'Hayt–Kemmerly–Durbin — *Engineering Circuit Analysis*: iki kapılı ağlar ve parametre dönüşümleri. Nilsson–Riedel — *Electric Circuits*: sonlandırılmış iki kapılı devreler. Alexander–Sadiku — *Fundamentals of Electric Circuits*: iki kapılıların bağlantıları. David M. Pozar — *Microwave Engineering*: ABCD matrisiyle kaskad ve S parametreleri.' },
      { recap: ['Doğrusal, kaynaksız bir iki kapılı dört parametreyle tanımlanır; akımlar iki kapıda da devreye giren yönde pozitiftir.', 'Her parametre, karşı kapıdaki bağımsız büyüklük sıfırlanarak ölçülür: z açık devre, y kısa devre, h ve ABCD karma.', 'T ağı: z₁₁ = R_a + R_c, z₂₂ = R_b + R_c, z₁₂ = z₂₁ = R_c; ABCD’ye A = z₁₁/z₂₁, B = Δz/z₂₁, C = 1/z₂₁, D = z₂₂/z₂₁ ile geçilir.', 'Yüklü kapı: V₂/V₁ = R_L/(A·R_L + B), R_giriş = (A·R_L + B)/(C·R_L + D).', 'Kaskadda ABCD matrisleri sırayla çarpılır; yükleme etkisi B₁C₂ teriminde kendiliğinden hesaba girer.', 'Karşılıklı devrede z₁₂ = z₂₁ ve AD − BC = 1; bağımlı kaynak bu eşitliği bozar.', 'Sonlandırılmış iki kapılı: Z_giriş = z₁₁ − z₁₂z₂₁/(z₂₂ + Z_L), Z_th = z₂₂ − z₁₂z₂₁/(z₁₁ + Z_s); seri–seri z, paralel–paralel y, seri–paralel h toplanır, kaskadda ABCD çarpılır.'] },
      {
        check: [
          { q: 'Bir iki kapılıda z₁₂ ≠ z₂₁ ölçüyorsun. İçinde ne olabilir?', a: 'Bağımlı kaynak içeren aktif bir eleman (transistör, op-amp). Yalnız R, L, C ve trafodan oluşan devreler karşılıklıdır.' },
          { q: 'Uygulamadaki T ağında z₂₂’yi ölçmek için hangi deneyi yapardın, ne bulmayı beklersin?', a: `Kaynağı kapı 2’ye taşı, kapı 1’i açık bırak (I₁ = 0), V₂/I₂’yi ölç: z₂₂ = R_b + R_c = ${fmt((T2.RB + T2.RC) / 1000, 0)} kΩ.` },
          { q: 'Simetrik (z₁₁ = z₂₂) ve karşılıklı bir devrede ABCD parametrelerinden hangi ikisi kesin eşittir?', a: 'A = z₁₁/z₂₁ ve D = z₂₂/z₂₁ olduğundan A = D.' },
          { q: 'Uygulamadaki iki özdeş T kaskad bağlıyken toplam B kaçtır?', a: `B_top = A·B + B·D = B·(A + D) = ${fmt(BP / 1000, 3)} kΩ × ${fmt(AP + DP, 0)} = ${fmt((BP * (AP + DP)) / 1000, 0)} kΩ (matris çarpımının sağ üst elemanı).` },
          { q: 'Kaskad hesaplarında neden z yerine ABCD kullanılır?', a: 'z ile kaskad için ara kapının büyüklüklerini denklemlerden ayrıca yok etmek gerekir. ABCD’de bir katın çıkış ikilisi tam olarak sonrakinin giriş ikilisi olduğundan iş tek bir matris çarpımına iner.' },
          { q: 'Z_giriş = z₁₁ − z₁₂z₂₁/(z₂₂ + Z_L) ifadesi Z_L → ∞ ve Z_L = 0 için neye indirgenir?', a: 'Z_L → ∞: z₁₁ (açık çıkış). Z_L = 0: z₁₁ − z₁₂z₂₁/z₂₂ = Δz/z₂₂ = h₁₁ = 1/y₁₁ (kısa çıkış).' },
          { q: 'Ortak topraklı iki üç uçlu ağ seri–seri bağlanınca z matrislerini toplamak neden her zaman doğru sonuç vermez?', a: 'Toplama, her kapıya giren akımın aynı kapıdan çıkmasını (kapı koşulu) varsayar. Topraklar arasında dolaşan bir akım bu koşulu bozabilir; ağlardan biri 1:1 ideal trafoyla yalıtılırsa koşul sağlanır.' },
        ],
      },
    ],
  'l29-ucfaz': [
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
      { box: 'mistake', title: 'Gücü yanlış büyüklüklerle yazmak', text: 'P = √3·V·I·cos φ formülünde V ve I **hat** büyüklükleridir; faz büyüklükleriyle yazılan biçim 3·V_f·I_f·cos φ’dir. İkisini karıştırıp √3·V_f·I_f yazmak gücü √3 kat küçük, 3·V_h·I_h yazmak √3 kat büyük bulur. φ ise her iki biçimde de hat gerilimi ile hat akımı arasındaki değil, **bir yükün** (fazın) gerilimi ile akımı arasındaki açıdır.' },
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
      { h: 'Derinleşme: simetrili bileşenler ve iki wattmetre yöntemi' },
      { p: 'Dengesiz bir üç fazlı büyüklük kümesini (I_A, I_B, I_C) çözümlemenin genel yolu, onu üç **dengeli** kümenin toplamı olarak yazmaktır (Fortescue, 1918): **pozitif sıra** (A-B-C sırasıyla 120° aralıklı), **negatif sıra** (A-C-B sırasıyla) ve **sıfır sıra** (üçü aynı fazda). a = 1∠120° döndürme işleciyle (a² = 1∠240°, a³ = 1, 1 + a + a² = 0):' },
      { formula: 'I₀ = (I_A + I_B + I_C) / 3\nI₁ = (I_A + a·I_B + a²·I_C) / 3\nI₂ = (I_A + a²·I_B + a·I_C) / 3\nI_A = I₀ + I₁ + I₂     I_B = I₀ + a²I₁ + aI₂     I_C = I₀ + aI₁ + a²I₂', where: 'a = 1∠120° = −0,5 + j0,866. Bileşenler A fazına göre verilir; pozitif sırada B fazı A’dan 120° geride olduğu için I₁’in B’deki karşılığı a²I₁’dir.' },
      { steps: ['Tanım: son satırdaki üç eşitlik (her faz = sıfır + pozitif + negatif sıra katkısı).', 'Üçünü topla: I₁ ve I₂’nin katsayıları 1 + a² + a = 0 olur, geriye I_A + I_B + I_C = 3I₀ kalır.', 'İkinciyi a ile, üçüncüyü a² ile çarpıp birinciye ekle: I₁’in katsayısı 1 + a³ + a³ = 3, I₀’ınki 1 + a + a² = 0, I₂’ninki 1 + a² + a⁴ = 1 + a² + a = 0 ⇒ I₁ formülü.', 'Sonuç: nötr akımı **I_N = 3I₀**’dır; dengeli bir yükte yalnız I₁ vardır. Bir yükün dengesizliği I₂/I₁ oranıyla ölçülür.'] },
      { p: 'Bu ayrıştırma güç sistemlerinin ortak dilidir: dönen makineler negatif sıra akımında ters dönen bir alan görür ve rotorları ısınır; koruma röleleri negatif ve sıfır sıra bileşenlerini ayrı ayrı izler; tek faz–toprak kısa devresi gibi dengesiz arızalar, üç ayrı sıra devresinin birleştirilmesiyle hesaplanır. Yukarıdaki harmonik notu da bu dille söylenebilir: 3. harmonik akımlar üç fazda aynı fazdadır, yani **sıfır sıra** gibi davranır ve nötrde üç katı olarak toplanır.' },
      { p: '**İki wattmetre yöntemi.** Nötrsüz (üç telli) bir sistemde toplam güç iki wattmetreyle ölçülür: akım bobinleri A ve C hatlarına, gerilim bobinleri V_AB ve V_CB’ye bağlanır. Anlık güç p = v_AN·i_A + v_BN·i_B + v_CN·i_C’de i_B = −i_A − i_C (nötr yok) konunca p = v_AB·i_A + v_CB·i_C çıkar: iki okumanın toplamı, yük dengesiz olsa bile toplam güçtür (Blondel teoremi: n telli sistem n − 1 wattmetre ister). Dengeli yükte okumalar ve onlardan çıkan bilgiler:' },
      { formula: 'W₁ = V_h·I_h·cos(30° + φ)        W₂ = V_h·I_h·cos(30° − φ)\nP = W₁ + W₂        Q = √3·(W₂ − W₁)        tan φ = √3·(W₂ − W₁) / (W₁ + W₂)', where: 'A-B-C sırası; φ yükün empedans açısıdır (endüktifte pozitif). Toplam: V_h·I_h·2·cos 30°·cos φ = √3·V_h·I_h·cos φ. φ > 60° (cos φ < 0,5) iken W₁ negatiftir; analog wattmetre ters sapar, bağlantısı çevrilip okuma eksiyle alınır.' },
      { fig: wattPlot, caption: `V_h = ${WM2.V} V, I_h = ${WM2.I} A’lik dengeli yükte iki wattmetre okuması: toplamları her açıda √3·V_h·I_h·cos φ’dir (kesikli). Farkları yükün reaktif gücünü verir. Simülatörde wattmetre yoktur; bu bölüm hesap düzeyindedir.` },
      {
        example: {
          title: 'Örnek 4: Dengesiz yükün simetrili bileşenleri',
          q: `230 V’luk (faz–nötr) dört telli bir şebekede A, B, C fazları sırasıyla ${X34.IA}, ${X34.IB} ve ${X34.IC} A’lik dirençsel yük çekiyor (her akım kendi faz gerilimiyle aynı fazda). Akımların sıfır, pozitif ve negatif sıra bileşenlerini, nötr akımını ve dengesizlik oranı I₂/I₁’i bul.`,
          given: [`I_A = ${X34.IA}∠0°, I_B = ${X34.IB}∠−120°, I_C = ${X34.IC}∠120° A`, 'a = 1∠120°'],
          steps: [
            `Toplam: I_A + I_B + I_C = ${fmt(X34SUM[0], 2)} − j${fmt(-X34SUM[1], 2)} A ⇒ I₀ = toplam/3 ≈ ${fmt(cabs(X34_0), 2)}∠${deg(X34_0)}° A.`,
            `I₁: a·I_B = ${X34.IB}∠0°, a²·I_C = ${X34.IC}∠360° = ${X34.IC}∠0° ⇒ I₁ = (${X34.IA} + ${X34.IB} + ${X34.IC})/3 = ${fmt(cabs(X34_1), 1)}∠${deg(X34_1)}° A.`,
            `I₂: a²·I_B = ${X34.IB}∠120°, a·I_C = ${X34.IC}∠240° ⇒ I₂ ≈ ${fmt(cabs(X34_2), 2)}∠${deg(X34_2)}° A.`,
            `Nötr: I_N = 3·I₀ ≈ ${fmt(3 * cabs(X34_0), 2)} A; doğrudan toplamın büyüklüğüyle aynı.`,
            `Dengesizlik: I₂/I₁ ≈ ${fmt(cabs(X34_2), 2)}/${fmt(cabs(X34_1), 0)} ≈ %${fmt((100 * cabs(X34_2)) / cabs(X34_1), 1)}.`,
            `Sağlama: I₀ + I₁ + I₂ = ${fmt(cadd(X34_0, X34_1, X34_2)[0], 2)} + j${fmt(Math.abs(cadd(X34_0, X34_1, X34_2)[1]), 2)} A = I_A.`,
          ],
          result: `I₀ ≈ ${fmt(cabs(X34_0), 2)} A, I₁ = ${fmt(cabs(X34_1), 0)} A, I₂ ≈ ${fmt(cabs(X34_2), 2)} A; I_N ≈ ${fmt(3 * cabs(X34_0), 2)} A (= 5√3). Faz akımlarındaki 20–15–10 A dağılımı yaklaşık %${fmt((100 * cabs(X34_2)) / cabs(X34_1), 0)}’lik bir negatif sıra ve aynı büyüklükte bir sıfır sıra bileşeni demektir; bu yük üç telli bir motor besleseydi negatif sıra kısmı motoru ısıtırdı.`,
          verify: [3 * cabs(X34_0), 5 * Math.sqrt(3), 1e-9],
        },
      },
      { box: 'design', title: 'Apartman panosunda faz dağılımı', text: 'İster: 24 daireli bir apartmanın dairelerini üç faza dağıt. Daireler ortalama 2–4 kW çekiyor, akşam saatlerinde bazıları 7 kW’a çıkıyor. Kısıtlar: gerçekçi en kötü senaryoda nötr akımı faz akımının yarısını aşmamalı; nötr koparsa hiçbir fazın gerilimi 253 V’u (230 V + %10) uzun süre aşmamalı. İpucu: senaryoları I₀ ve I₂ bileşenleriyle tanımla; nötr kopması için Millman formülünü en dengesiz dağılımla dene ve bir aşırı/düşük gerilim (nötr kopma) rölesinin neden gerektiğini, dağıtımın bunu tek başına çözüp çözemeyeceğini tartış.' },
      { box: 'read', text: 'Alexander–Sadiku — *Fundamentals of Electric Circuits*: dengeli üç fazlı devreler ve iki wattmetre yöntemi. Nilsson–Riedel — *Electric Circuits*: dengeli üç fazlı devreler ve güç ölçümü. John J. Grainger, William D. Stevenson — *Power System Analysis*: simetrili bileşenler ve dengesiz arıza hesabı.' },
      { recap: ['Dengeli üç faz: eşit genlik, 120° aralık; fazör toplamı her an sıfırdır, faz sırası motorun dönüş yönünü belirler.', 'Yıldızda V_h = √3·V_f (fazör farkı: √3·V_f∠30°), I_h = I_f; üçgende V_h = V_f, I_h = √3·I_f; Z_Δ = 3·Z_Y.', 'Dengeli yükte toplam anlık güç sabittir: P = √3·V_h·I_h·cos φ.', 'Nötr akımı faz akımlarının fazör toplamıdır; dengeli yükte sıfırdır.', 'Nötr yoksa yıldız noktası Millman formülüne göre kayar: hafif yüklü fazın gerilimi yükselir, ağır yüklününki düşer.', 'Dengesiz küme = sıfır + pozitif + negatif sıra (a = 1∠120°), I_N = 3I₀. Üç telli sistemde P = W₁ + W₂, Q = √3(W₂ − W₁).'] },
      {
        check: [
          { q: 'Üçgen bağlı dengeli bir yükün kol akımı 5 A. Hat akımı kaç amperdir?', a: `I_h = √3 × 5 ≈ ${fmt(5 * Math.sqrt(3), 2)} A: her hat akımı iki kol akımının fazör farkıdır.` },
          { q: 'Dengeli bir sistemde faz sırası A-B-C’den A-C-B’ye değişirse hat geriliminin büyüklüğü ya da nötr akımı değişir mi?', a: 'Hayır. Üç fazör yine eşit ve 120° aralıklıdır: toplam sıfır, |V_h| = √3·V_f. Değişen yalnız dönen alanın yönüdür: motor ters döner.' },
          { q: 'Uygulamada nötr bağlıyken R_A’yı değiştirmek V_AN′ okumasını neden etkilemez?', a: 'Nötr teli N′’yü (yalnız 1 Ω’luk şöntle) kaynağın nötrüne bağlar; her yük kendi faz gerilimini doğrudan görür. Değişen yalnız o fazın akımı ve nötr akımıdır.' },
          { q: 'Nötrü kopuk dengeli yıldız yükte bir faz yükü tümüyle sökülürse kalan iki yük ne görür?', a: `Kalan iki eş yük seri olarak hat gerilimini paylaşır: her biri √3·V_f/2 ≈ 0,87·V_f görür; 230 V’luk fazlarda ≈ ${fmt((230 * Math.sqrt(3)) / 2, 0)} V.` },
          { q: '230 V için yapılmış bir ısıtıcıyı yanlışlıkla iki faz arasına (400 V) bağlarsan gücü kaç katına çıkar?', a: `Direnç sabitse P ∝ V²: (400/230)² ≈ ${fmt((400 / 230) ** 2, 1)} kat. Isıtıcı büyük olasılıkla yanar.` },
          { q: 'Dengeli bir yükte iki wattmetre eşit okuyor (W₁ = W₂). Güç katsayısı nedir? W₁ = 0 okunursa?', a: 'W₁ = W₂ ⇒ tan φ = 0, cos φ = 1. W₁ = 0 ⇒ cos(30° + φ) = 0, φ = 60°, cos φ = 0,5; bütün güç W₂’den okunur.' },
          { q: 'Nötrsüz (üç telli) bir sistemde hat akımlarının sıfır sıra bileşeni neden her zaman sıfırdır?', a: 'Nötr yoksa KAY gereği I_A + I_B + I_C = 0, yani 3I₀ = 0. Üç telli sistemde yalnız pozitif ve negatif sıra akımlar akabilir; 3. harmonik akımlar da bu yüzden hatlarda dolaşamaz.' },
        ],
      },
    ],
  'l29-baglasim': [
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
      { box: 'tip', title: 'Noktaları ölçerek bulmak', text: 'Etiketsiz bir trafoda noktalar pil ve DC voltmetreyle bulunur: voltmetreyi sekondere bağla, primere bir pili kısa bir an bağla. Anahtar kapandığı anda voltmetre **artı** yönde sapıyorsa, pilin + ucunun bağlı olduğu primer ucu ile voltmetrenin + ucunun bağlı olduğu sekonder ucu noktalı (aynı kutuplu) uçlardır. Anahtar açılırken sapma ters yöndedir; okunan şey akımın değişim hızıdır, sürekli DC akım değil. Endüktif bir devreyi ani açmanın gerilim sıçraması yaptığını unutma: pili sargıdan ayırırken uçlara dokunma.' },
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
      { h: 'Derinleşme: kaçak endüktans ve gerçek trafonun eşdeğer devresi' },
      { p: 'Simülatördeki trafoda k = 1’dir, kaçak akı modellenmez. Gerçek sargılarda akının bir kısmı yalnız tek sargıyı keser; bu **kaçak akı**, k < 1 ve M < √(L₁L₂) demektir. Devre denklemleri aynı kalır; ama k < 1’in sonuçlarını görmek için bağlaşımlı bobinleri, iki basit deneyle ölçülebilen bir eşdeğer devreye çevirmek işe yarar:' },
      { steps: ['**Sekonder açık** (I₂ = 0): primerden bakılan endüktans L_aç = L₁; sekonderde V₂ = jωM·I₁ okunur.', '**Sekonder kısa** (V₂ = 0): ikinci denklemden I₂ = −(M/L₂)·I₁. Birinciye konunca V₁ = jω(L₁ − M²/L₂)·I₁; kısa devre endüktansı L_kd = L₁ − M²/L₂ = L₁(1 − k²).', 'Demek ki **k² = 1 − L_kd/L_aç**: k, primer tarafından yapılan iki ölçümle bulunur. L_kd, sekonder kısa devreyken bile akımı sınırlayan **kaçak endüktanstır**.', 'Eşdeğer devre (aşağıda): seri L_σ = (1 − k²)L₁, paralel mıknatıslanma L_m = k²L₁ ve oranı n_e = √(L₂/L₁)/k olan ideal trafo. Denetim: açık devrede L_σ + L_m = L₁; kısa devrede yalnız L_σ; açık sekonder gerilimi n_e·jωk²L₁·I₁ = jωk√(L₁L₂)·I₁ = jωM·I₁; sekonderden bakınca n_e²·k²L₁ = L₂. Dört z parametresinin hepsi tutar, yani model kesindir.'] },
      { fig: leakFig, caption: 'k < 1 olan bağlaşımlı bobinlerin kesin eşdeğeri: kaçak endüktans primer tarafında toplanmıştır. k = 1’de L_σ = 0, n_e = n olur ve simülatördeki model (L₁ ile paralel ideal trafo) elde edilir.' },
      { p: 'Kaçak endüktansın pratik sonuçları: yük akımı L_σ’dan geçtiği için sekonder gerilimi yük arttıkça düşer (gerilim regülasyonu); kısa devre akımını yalnız L_σ ve sargı dirençleri sınırlar; anahtarlamalı güç kaynaklarında L_σ’da depolanan enerji anahtar kesilince bir gerilim sıçraması üretir ve bastırıcı (snubber) ister. Şebeke trafolarında k 0,99’un üstündedir; hava aralıklı kablosuz şarj bobinlerinde ise 0,1–0,5 dolayındadır.' },
      { h: 'Derinleşme: rezonanslı bağlaşım ve kablosuz güç aktarımı' },
      { p: 'k küçükken primer akımının büyük kısmı yalnız mıknatıslanmaya (L_m) gider ve aktarım verimsizleşir. Çare, iki sargıyı da birer seri kondansatörle **aynı frekansa** ayarlamaktır (seri–seri kompanzasyon): ω₀ = 1/√(L₁C₁) = 1/√(L₂C₂). Rezonansta sekonder çevresinin empedansı saf dirençtir (R₂ + R_L); yansıyan empedans (ωM)²/(R₂ + R_L) de saf direnç olur ve kaynak yalnız gerçek güç görür. Verim, primerde ve sekonderde iki gerilim bölücünün çarpımıdır:' },
      { formula: 'R_yans = (ωM)² / (R₂ + R_L)\nη = [R_yans / (R₁ + R_yans)] · [R_L / (R₂ + R_L)]\nR_L,opt = R₂·√(1 + k²Q₁Q₂)        η_max = k²Q₁Q₂ / (1 + √(1 + k²Q₁Q₂))²', where: 'Q₁ = ωL₁/R₁, Q₂ = ωL₂/R₂: sargıların nitelik katsayıları. u = √(1 + k²Q₁Q₂) ile η_max = (u − 1)/(u + 1). Verimi belirleyen tek büyüklük k²Q₁Q₂’dir (başarım ölçütü): k yarıya inerse aynı verim için Q₁Q₂ dört katına çıkmalıdır.' },
      { fig: effPlot, caption: `Özdeş iki sargı (Q₁ = Q₂ = Q), en iyi yükte ulaşılabilecek en büyük verim. %90 için k·Q ≈ ${fmt(KQ90, 1)} gerekir: k = 0,1’de Q ≈ ${fmt(KQ90 / 0.1, 0)}, k = 0,2’de Q ≈ ${fmt(KQ90 / 0.2, 0)}.` },
      { p: 'Simülatörde trafo k = 1 ile modellenir; kaçak akı, çekirdek kaybı ve frekansla artan sargı direnci (deri etkisi) modellenmez. Bu bölümdeki k < 1 ve 100 kHz hesapları kâğıt üzerindedir.' },
      {
        example: {
          title: 'Örnek 3: Açık ve kısa devre deneyinden k ve kaçak endüktans',
          q: `Etiketi silinmiş küçük bir trafoya 50 Hz’de iki deney yapılıyor. Sekonder açıkken primere ${X43.V1} V uygulanınca primer akımı ${fmt(X43.I1 * 1000, 0)} mA, sekonder gerilimi ${X43.V2} V. Sekonder kısa devreyken primere ${X43.VK} V uygulanınca primer akımı ${fmt(X43.IK * 1000, 0)} mA. Sargı dirençlerini ihmal ederek L₁, M, k, L₂ ve kaçak endüktansı bul.`,
          given: ['ω = 314,2 rad/s', 'Açık devre: V₁, I₁, V₂', 'Kısa devre: V_kd, I_kd'],
          steps: [
            `Açık devre: L₁ = V₁/(ωI₁) = ${X43.V1}/(314,2 × ${fmt(X43.I1, 1)}) ≈ ${fmt(X43L1, 2)} H; M = V₂/(ωI₁) ≈ ${fmt(X43M, 3)} H.`,
            `Kısa devre: L_kd = ${X43.VK}/(314,2 × ${fmt(X43.IK, 1)}) ≈ ${fmt(X43LK * 1000, 1)} mH = L₁(1 − k²).`,
            `k² = 1 − L_kd/L₁ = 1 − ${fmt(X43LK / X43L1, 4)} = ${fmt(X43K ** 2, 4)} ⇒ k ≈ ${fmt(X43K, 4)}.`,
            `L₂ = M²/(k²L₁) ≈ ${fmt(X43L2 * 1000, 1)} mH. Denetim: M/√(L₁L₂) = ${fmt(X43M / Math.sqrt(X43L1 * X43L2), 4)} = k.`,
            `Eşdeğer devre: L_σ = L_kd ≈ ${fmt(X43LK * 1000, 1)} mH, L_m = k²L₁ ≈ ${fmt(X43K ** 2 * X43L1, 2)} H, n_e = √(L₂/L₁)/k ≈ ${fmt(Math.sqrt(X43L2 / X43L1) / X43K, 4)}.`,
          ],
          result: `L₁ ≈ ${fmt(X43L1, 2)} H, L₂ ≈ ${fmt(X43L2 * 1000, 0)} mH, M ≈ ${fmt(X43M, 3)} H, k ≈ ${fmt(X43K, 3)}; kaçak endüktans (primere göre) ≈ ${fmt(X43LK * 1000, 0)} mH. k bire çok yakın olsa da sekonder kısa devreyken akımı sınırlayan yalnız bu küçük endüktanstır. Gerçek deneyde sargı direnci de akımı sınırlar; bir wattmetreyle ölçülen güçten direnç ve reaktans ayrıştırılır.`,
          verify: [X43K, Math.sqrt(1 - X43.VK / X43.IK / (X43.V1 / X43.I1)), 1e-9],
        },
      },
      {
        example: {
          title: 'Örnek 4: Rezonanslı kablosuz güç aktarımı',
          q: `Özdeş iki bobin: L = ${fmt(X44.L * 1e6, 0)} µH, sargı direnci ${fmt(X44.R, 2)} Ω, f = ${fmt(X44.F / 1000, 0)} kHz, bağlaşım k = ${fmt(X44.K, 1)}. İki taraf da seri kondansatörle ${fmt(X44.F / 1000, 0)} kHz’e ayarlanıyor; sekonderde R_L = ${X44.RL} Ω yük, primerde ${X44.V} V (RMS) kaynak var. Kondansatörü, Q’yu, yansıyan direnci, verimi ve yük gücünü bul. En iyi yük direnci ve en büyük verim nedir?`,
          given: [`L₁ = L₂ = ${fmt(X44.L * 1e6, 0)} µH, R₁ = R₂ = ${fmt(X44.R, 2)} Ω`, `k = ${fmt(X44.K, 1)}, f = ${fmt(X44.F / 1000, 0)} kHz`],
          steps: [
            `ω ≈ ${fmt(X44W / 1e5, 3)}·10⁵ rad/s; ωL ≈ ${fmt(X44XL, 2)} Ω, Q = ωL/R ≈ ${fmt(X44Q, 1)}; C = 1/(ω²L) ≈ ${fmt(X44C * 1e9, 1)} nF.`,
            `ωM = k·ωL ≈ ${fmt(X44WM, 3)} Ω; R_yans = (ωM)²/(R + R_L) = ${fmt(X44WM ** 2, 3)}/${fmt(X44.R + X44.RL, 2)} ≈ ${fmt(X44RR, 3)} Ω.`,
            `η = [${fmt(X44RR, 3)}/(${fmt(X44.R, 2)} + ${fmt(X44RR, 3)})]·[${X44.RL}/${fmt(X44.R + X44.RL, 2)}] ≈ %${fmt(X44ETA * 100, 1)}.`,
            `I₁ = V/(R + R_yans) ≈ ${fmt(X44I1, 2)} A; P_giriş ≈ ${fmt(X44PIN, 1)} W. Sekonder akımı |I₂| = ωM·I₁/(R + R_L), P_L = |I₂|²·R_L ≈ ${fmt(X44PL, 1)} W (= η·P_giriş).`,
            `En iyi yük: R_L,opt = R·√(1 + k²Q²) ≈ ${fmt(X44RLOPT, 2)} Ω; η_max = k²Q²/(1 + √(1 + k²Q²))² ≈ %${fmt(X44EMAX * 100, 1)}.`,
          ],
          result: `C ≈ ${fmt(X44C * 1e9, 0)} nF, Q ≈ ${fmt(X44Q, 0)}, η ≈ %${fmt(X44ETA * 100, 1)}, P_L ≈ ${fmt(X44PL, 0)} W. Yük ${fmt(X44RLOPT, 1)} Ω’a indirilirse verim ancak %${fmt(X44EMAX * 100, 1)}’e çıkar: k²Q² ≈ ${fmt((X44.K * X44Q) ** 2, 0)} olan bu bağlantıda sınır, yükten çok bobinlerin Q’su ve aradaki boşluktur.`,
          verify: [wptEta(X44RLOPT), X44EMAX, 1e-9],
        },
      },
      { box: 'design', title: '5 W kablosuz şarj bağlantısı', text: 'İster: 5 W’lık bir kablosuz şarj bağlantısı; bobinler arası hava boşluğu 5 mm, bobin çapı yaklaşık 40 mm; yalnız bobinlerin verimi ≥ %85. Kısıtlar: çalışma frekansı yüz kHz mertebesinde; Litz teliyle bobin Q’su en çok ≈ 100; telefon ±5 mm kayabilir (k birkaç kat değişebilir). İpucu: η_max formülünden gereken k²Q₁Q₂’yi bul ve en kötü hizalamadaki k ile karşılaştır. Şarj boyunca yük direnci değiştiği için R_L,opt’u izleyen bir DC–DC katı ya da frekans/kompanzasyon ayarı düşün; seri–seri yapıda kompanzasyon kondansatörlerinin neden k’dan ve yükten bağımsız seçilebildiğini de göster.' },
      { box: 'read', text: 'Hayt–Kemmerly–Durbin — *Engineering Circuit Analysis*: manyetik bağlaşımlı devreler, doğrusal trafo. Alexander–Sadiku — *Fundamentals of Electric Circuits*: karşılıklı endüktans, nokta kuralı, doğrusal ve ideal trafo. Stephen J. Chapman — *Electric Machinery Fundamentals*: gerçek trafonun eşdeğer devresi, açık devre ve kısa devre deneyleri. Erickson–Maksimović — *Fundamentals of Power Electronics*: trafo modelleri ve kaçak endüktans.' },
      { recap: ['Bağlaşımlı bobinler: V₁ = jωL₁I₁ ± jωMI₂, V₂ = ±jωMI₁ + jωL₂I₂; M = k√(L₁L₂) ve enerji ≥ 0 koşulundan k ≤ 1.', 'Nokta kuralı: iki akım da noktalı uçtan giriyorsa (ya da ikisi de çıkıyorsa) M’li terimler artı, aksi halde eksi.', 'Açık devre deneyi: L₁ = V₁/(ωI₁), M = V₂/(ωI₁).', 'Seri bağlantı: L = L₁ + L₂ ± 2M; iki ölçümden M = (L_yard − L_karşıt)/4.', 'k = 1’de L₂ = n²L₁ ve M = nL₁; ideal trafo ayrıca L₁ → ∞ sınırıdır. Yüklü sekonder primerde (ωM)²/Z₂₂ olarak görünür.', 'k < 1’de L_kd = L₁(1 − k²) kaçak endüktanstır ve k² = 1 − L_kd/L_aç; rezonanslı aktarımda en büyük verim yalnız k²Q₁Q₂ ile belirlenir.'] },
      {
        check: [
          { q: 'Uygulamadaki trafo 1:1 (n = 1) olsaydı karşıt seri bağlantıda ne olurdu?', a: `L₂ = L₁ ve M = L₁ olduğundan L_karşıt = 0. Akımı yalnız dirençler (≈ 10,9 Ω) sınırlar: 12 V’ta ≈ ${fmt(12 / 10.9, 1)} A. Gerçek trafoda kaçak akı nedeniyle küçük bir endüktans kalır ama akım yine çok büyür.` },
          { q: 'Sekonder açıkken ölçülen V₂’de sekonderin kendi endüktansı L₂ neden görünmez?', a: 'V₂ = jωM·I₁ + jωL₂·I₂ ve açık sekonderde I₂ = 0: L₂’li terim yok olur.' },
          { q: 'L₁ = L₂ = 8 mH, k = 0,5 ise L_yard ve L_karşıt kaçtır?', a: 'M = 0,5 × 8 = 4 mH; L_yard = 8 + 8 + 8 = 24 mH, L_karşıt = 8 + 8 − 8 = 8 mH.' },
          { q: 'Nokta işaretleri silinmiş bir trafoda noktaları nasıl bulursun?', a: 'İki sargıyı seri bağlayıp AC akımı ölç, sonra sargılardan birinin uçlarını ters çevirip tekrar ölç. Akımın küçük olduğu bağlantı yardımlaşandır: o bağlantıda akımın iki sargıya girdiği uçlar noktalı (aynı kutuplu) uçlardır.' },
          { q: 'Bir ölçümde M = 1,2·√(L₁L₂) bulursan ne düşünürsün?', a: 'k > 1 fiziksel olarak imkânsızdır (depolanan enerji bazı akımlarda negatif olurdu). Ölçümde hata vardır: sargı dirençleri ihmal edilmiş, frekans yanlış alınmış ya da L₁, L₂ farklı koşulda ölçülmüş olabilir.' },
          { q: 'Simülatördeki trafonun sekonderini kısa devre edip primerden endüktans ölçseydin ne bulurdun?', a: 'Simülatörde k = 1 olduğundan L_kd = L₁(1 − k²) = 0: primer akımını yalnız sargı dirençleri ve devredeki seri dirençler sınırlar. Gerçek bir trafoda kaçak endüktans kalır ve akımı sınırlar.' },
          { q: 'Kablosuz aktarımda bobinlerin arası açılınca k yarıya iniyor. Aynı en büyük verimi korumak için bobinlerin Q’su ne olmalı?', a: 'En büyük verim yalnız k²Q₁Q₂’ye bağlıdır: k yarıya inince Q₁Q₂ dört katına çıkmalı; özdeş bobinlerde her birinin Q’su iki katına.' },
        ],
      },
    ],
  'l29-suzgec': [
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
      { box: 'tip', title: 'Q’nun fiziksel anlamı', text: 'Rezonansta L ile C arasında gidip gelen enerji, her periyotta dirençte harcanan enerjiyle karşılaştırılır: Q = 2π × (depolanan enerji) / (bir periyotta kaybolan enerji). Seri RLC’de bu oran ω₀L/(R + r)’ye eşittir. Büyük Q, enerjinin uzun süre salındığı, dolayısıyla yalnız ω₀’a yakın frekansların “beslenebildiği” dar bir rezonans demektir; bant genişliğinin f₀/Q olmasının sezgisi budur.' },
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
      { h: 'Derinleşme: kutup–sıfır yerleşimi ve eleman duyarlılığı' },
      { p: 'H(s)’nin paydası s² + (ω₀/Q)s + ω₀²’nin kökleri süzgecin **kutuplarıdır**. Q > ½ iken s = −ω₀/(2Q) ± jω₀√(1 − 1/(4Q²)); büyüklükleri |s| = ω₀’dır, yani kutuplar karmaşık düzlemde yarıçapı ω₀ olan bir çemberin üzerindedir ve Q büyüdükçe jω eksenine yaklaşır. Çentiğin **sıfırları** payın kökleridir: ideal bobinde s = ±jω₀, tam jω ekseninin üzerinde; bu yüzden f₀’da çıkış tam sıfırdır. Sargı direnci r payı s² + (r/L)s + ω₀² yapar ve sıfırları eksenden −r/(2L) kadar sola çeker: çentik artık sonlu derinliktedir.' },
      { formula: 'Kutuplar:  p₁,₂ = −α ± jω_d,      α = (R + r)/(2L),   ω_d = √(ω₀² − α²)\nSıfırlar:  z₁,₂ = −r/(2L) ± j√(ω₀² − (r/2L)²)\n|H(jω)| = |jω − z₁|·|jω − z₂| / ( |jω − p₁|·|jω − p₂| )', where: 'Son satır geometrik yorumdur: jω eksenindeki bir noktanın sıfırlara ve kutuplara uzaklıklarının oranı (pay ve paydanın baş katsayıları 1). jω bir sıfıra yaklaşınca pay küçülür (çentik), bir kutba yaklaşınca payda küçülür (tepe). Q = ω₀/(2α).' },
      { p: '**Duyarlılık.** Bir y büyüklüğünün x elemanına göre bağıl duyarlılığı S_x^y = (∂y/∂x)·(x/y)’dir: x’teki %1 değişimin y’de yaklaşık yüzde kaç değişim yaptığını söyler. ω₀ = (LC)^(−½) olduğundan S_L^ω₀ = S_C^ω₀ = −½; Q = √(L/C)/(R + r) için S_L^Q = ½, S_C^Q = −½, S_R^Q = −R/(R + r). Yani %5’lik bir kondansatör hatası çentiği yaklaşık %2,5 kaydırır.' },
      { p: 'Bu kaymanın ne kadar zarar verdiği Q’ya bağlıdır. f₀ çevresinde küçük bağıl sapma δ = (f − f₀)/f₀ için u − 1/u ≈ 2δ olduğundan ideal çentikte |H| ≈ 2Qδ/√(1 + (2Qδ)²) ≈ 2Qδ’dır (2Qδ ≪ 1). **Dar (yüksek Q) çentik, hedefi ıskaladığında daha az bastırır**: aynı kayma, Q ile orantılı daha büyük bir kaçak verir. Aşağıdaki tablo, 50 Hz’e tam ayarlanmış ideal (r = 0) bir çentikte kondansatör toleransının 50 Hz’deki bastırmayı nasıl bozduğunu gösteriyor (kodla hesaplandı; Q’nun C ile değişimi dahil, ayarlı durumda bastırma sonsuzdur):' },
      { table: { head: ['Q', 'C %5 küçük', 'C %2 küçük', 'C %2 büyük', 'C %5 büyük'], rows: TOL_ROWS } },
      { p: 'Sonuç bir tasarım çatışmasıdır: dar çentik komşu frekanslara dokunmaz ama ayar hassasiyeti ister; geniş çentik toleransa dayanıklıdır ama yararlı sinyalden de keser. Pratik çözümler: ayarlı (trimmer) eleman, şebeke frekansını izleyen anahtarlamalı kondansatörlü süzgeç ya da sayısal süzgeç. Bobinin çekirdek kayıpları ve sargılar arası sığası simülatörde modellenmez; gerçekte bunlar da sıfırları ve kutupları kaydırır.' },
      {
        example: {
          title: 'Örnek 4: 60 Hz çentiğin kutup–sıfır çözümlemesi ve tolerans',
          q: `60 Hz çentik: L = ${fmt(X54.L, 1)} H (sargı direnci r = ${X54.r} Ω), R = ${X54.R} Ω, çıkış L + C kolundan. (a) f₀ = ${X54.F} Hz için C’yi bul. (b) Kutupları, sıfırları ve Q’yu hesapla; f₀’daki derinliği kutup–sıfır uzaklıklarından bul. (c) Kondansatör %${X54.TOL * 100} büyük çıkarsa çentik nereye kayar ve ${X54.F} Hz’deki bastırma kaç dB olur?`,
          given: [`L = ${fmt(X54.L, 1)} H, r = ${X54.r} Ω, R = ${X54.R} Ω`, `f₀ = ${X54.F} Hz`],
          steps: [
            `(a) ω₀ = 2π·${X54.F} ≈ ${fmt(X54W0, 1)} rad/s; C = 1/(ω₀²L) ≈ ${fmt(X54C * 1e6, 2)} µF.`,
            `(b) α = (R + r)/(2L) = ${fmt(X54A, 0)} s⁻¹, ω_d = √(ω₀² − α²) ≈ ${fmt(X54WD, 1)} rad/s ⇒ p₁,₂ ≈ −${fmt(X54A, 0)} ± j${fmt(X54WD, 1)} s⁻¹; Q = ω₀/(2α) ≈ ${fmt(X54Q, 3)}.`,
            `Sıfırlar: −r/(2L) = −${fmt(X54ZR, 0)} s⁻¹, sanal kısım ≈ ${fmt(X54ZI, 2)} rad/s: jω eksenine çok yakın.`,
            `s = jω₀’dan uzaklıklar: sıfırlara ${fmt(X54D[0], 2)} ve ${fmt(X54D[1], 1)}, kutuplara ${fmt(X54D[2], 1)} ve ${fmt(X54D[3], 1)} ⇒ |H(jω₀)| ≈ ${fmt(X54H0, 4)} (${fmtS(20 * Math.log10(X54H0), 1)} dB). Doğrudan: r/(R + r) = ${X54.r}/${X54.R + X54.r} ≈ ${fmt(X54.r / (X54.R + X54.r), 4)}.`,
            `(c) C′ = ${fmt(1 + X54.TOL, 2)}·C ⇒ f₀′ = ${X54.F}/√${fmt(1 + X54.TOL, 2)} ≈ ${fmt(X54F0P, 2)} Hz. ${X54.F} Hz’de kolun net reaktansı X = ωL − 1/(ωC′) ≈ ${fmt(X54X, 2)} Ω; |H| = |r + jX|/|R + r + jX| ≈ ${fmt(X54HT, 3)} (${fmtS(20 * Math.log10(X54HT), 1)} dB).`,
          ],
          result: `C ≈ ${fmt(X54C * 1e6, 2)} µF, Q ≈ ${fmt(X54Q, 2)}; ayarlıyken çentik dibi ${fmtS(20 * Math.log10(X54H0), 1)} dB. %${X54.TOL * 100}’lik kondansatör hatası çentiği ${fmt(X54F0P, 1)} Hz’e kaydırır ve ${X54.F} Hz’deki bastırmayı ${fmtS(20 * Math.log10(X54HT), 1)} dB’e indirir: ayarlı duruma göre ≈ ${fmt(20 * Math.log10(X54HT / X54H0), 0)} dB kayıp. Q bu kadar düşükken bile tolerans, çentik dibinin keskinliğini harcıyor.`,
          verify: [X54H0, X54.r / (X54.R + X54.r), 1e-9],
        },
      },
      { box: 'design', title: 'EKG için 50 Hz çentik', text: 'İster: EKG ön yükseltecinin ardına 50 Hz çentik; 49,8–50,2 Hz bandında en az 20 dB bastırma, 35 Hz’de ve 70 Hz’de en çok 1 dB kayıp. Kısıtlar: %1 toleranslı kondansatörler, bobin kullanılmayacak (boyut ve manyetik gürültü). İpucu: 1 dB koşulu Q için bir alt sınır, 20 dB koşulu (tolerans kaymasını da δ’ya ekleyerek) bir üst sınır verir; önce bu aralığın boş olmadığını göster. Sonra pasif RC ikiz-T (twin-T) ile durum değişkenli (state-variable) aktif süzgeci, Q ile f₀’ı bağımsız ayarlamaya izin verip vermemelerine göre karşılaştır.' },
      { box: 'read', text: 'M. E. Van Valkenburg — *Analog Filter Design*: ikinci derece hücreler, duyarlılık ve çentik süzgeçler. Rolf Schaumann, Mac E. Van Valkenburg — *Design of Analog Filters*: kutup–sıfır yerleşimi, ölçekleme ve eleman duyarlılığı. Franco — *Design with Operational Amplifiers and Analog Integrated Circuits*: aktif bant geçiren ve çentik süzgeçler. Hayt–Kemmerly–Durbin — *Engineering Circuit Analysis*: frekans yanıtı, rezonans ve ölçekleme.' },
      { recap: ['Seri RLC: çıkış R’den alınırsa bant geçiren, L + C’den alınırsa bant durduran; aynı paydayı paylaşırlar ve H_BG + H_BD = 1.', 'ω₀ = 1/√(LC), Q = √(L/C)/(R + r), BG = f₀/Q = (R + r)/(2πL).', '−3 dB frekansları (u − 1/u)² = 1/Q² denkleminden gelir: f₁·f₂ = f₀², f₂ − f₁ = BG.', 'Çentiğin derinliği bobin direnciyle sınırlıdır: |H(f₀)| = r/(R + r).', 'Empedans ölçekleme (R, L × k_m; C ÷ k_m) ve frekans ölçekleme (L, C ÷ k_f) süzgecin biçimini (Q) korur.', 'Kutuplar −ω₀/(2Q) ± jω₀√(1 − 1/(4Q²)) (ω₀ yarıçaplı çember); çentik sıfırları r yüzünden −r/(2L) sola kayar. S_C^ω₀ = −½: dar çentik eleman toleransına daha duyarlıdır.'] },
      {
        check: [
          { q: 'Uygulamadaki devrede çıkışı R’nin uçlarından alsaydın f₀’da |H| kaç olurdu?', a: `L + C kolu f₀’da yalnız r’dir: |H| = R/(R + r) = 200/210 ≈ ${fmt(F5.R / (F5.R + F5.RL), 3)}. Bant geçiren süzgecin tepe kazancı r yüzünden tam 1 değildir.` },
          { q: 'Q’yu iki katına çıkarmak için yalnız R’yi değiştireceksen ne yaparsın?', a: 'Q = √(L/C)/(R + r): R + r yarıya inmeli, 210 Ω → 105 Ω, yani R = 95 Ω. BG de yarıya iner, ama çentik dibi r/(R + r) iki kat yükselir (sığlaşır).' },
          { q: 'Bir bant geçirende f₁ = 900 Hz, f₂ = 1100 Hz ölçülüyor. f₀ ve Q?', a: `f₀ = √(f₁·f₂) = √(9,9·10⁵) ≈ ${fmt(Math.sqrt(900 * 1100), 0)} Hz (aritmetik ortalama 1000 Hz değil); Q = f₀/(f₂ − f₁) ≈ ${fmt(Math.sqrt(900 * 1100) / 200, 2)}.` },
          { q: 'Empedans ölçeklemede k_m = 10 seçmek kaynağı nasıl etkiler?', a: 'Bütün empedanslar 10 kat büyür, kaynaktan çekilen akım 10 kat küçülür. Kaynağın iç direnci (burada 50 Ω) süzgecin dirençlerine göre daha da küçük kaldığından tasarım ondan daha az etkilenir.' },
          { q: 'Çentiğin derinliğini ve genişliğini (Q) yalnız R ile bağımsız ayarlayabilir misin?', a: 'Hayır. Derinlik r/(R + r), Q = √(L/C)/(R + r). R’yi büyütmek çentiği derinleştirir ama Q’yu düşürür (genişletir). Hem derin hem dar çentik için r küçük, √(L/C) büyük olmalı.' },
          { q: '%4 büyük bir kondansatör ω₀’ı ve Q’yu yaklaşık yüzde kaç değiştirir?', a: 'S_C^ω₀ = −½: ω₀ ≈ %2 düşer. S_C^Q = −½: √(L/C) küçüldüğünden Q da ≈ %2 düşer.' },
          { q: 'Bant geçiren H_BG’nin sıfırları nerededir? Bu, düşük ve yüksek frekanstaki davranışı nasıl açıklar?', a: 'Pay (ω₀/Q)·s: bir sıfır s = 0’da, öteki sonsuzdadır (pay birinci, payda ikinci derece). Sıfır frekansta ve sonsuzda |H| → 0; iki yanda da eğim 20 dB/dekattır.' },
        ],
      },
    ],
};
