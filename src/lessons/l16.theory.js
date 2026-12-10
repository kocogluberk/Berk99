// Seviye 16 konu anlatımı: ders açılınca yüklenir (başlangıç paketini küçük tutar).
// Ders iskeleti (adımlar, sınav, kurulum) l16.js içindedir.
import { plot, sketch, sym, ARROW_DEF } from './kit.js';
import { fmt, deg, R1, XC1, TH1, RT2, F02, XL3, RT3, W, RL4, XL4, B4, PF4, cx, cadd, cmul, cdiv, cabs, cpar, ZLw, ZCw, W02, E21, E22, E23, E31, E41, G4, E43, trafoP, E51, E52, E53 } from './l16.js';

const triangle = sketch(
  `${ARROW_DEF}<path class="sk-s" d="M40 140 H300 V40 Z"/>${sym.text(170, 160, 'P (W): aktif güç')}${sym.text(312, 95, 'Q (VAr)', 'sk-t', 'start')}${sym.text(150, 78, 'S (VA)', 'sk-t', 'end')}${sym.text(85, 132, 'φ', 'sk-p')}`,
  400,
  170,
);

const cpol = (m, dg) => cx(m * Math.cos((dg * Math.PI) / 180), m * Math.sin((dg * Math.PI) / 180));

const csub = (a, b) => cx(a.re - b.re, a.im - b.im);

const conj = (a) => cx(a.re, -a.im);

const carg = (a) => deg(Math.atan2(a.im, a.re));

const sf = (v, d = 2) => fmt(v, d).replace('-', '−');

const cfmt = (z, d = 1) => `${sf(z.re, d)} ${z.im < 0 ? '−' : '+'} j${fmt(Math.abs(z.im), d)}`;

const pfmt = (z, d = 1, a = 1) => `${fmt(cabs(z), d)}∠${sf(carg(z), a)}°`;

// bobin sembolü (yatay ya da dikey)
const coil = (x, y, label = '', vertical = false) =>
  `<g transform="translate(${x} ${y})${vertical ? ' rotate(90)' : ''}"><path class="sk-s" d="M-25 0 H-18 a6 6 0 0 1 12 0 a6 6 0 0 1 12 0 a6 6 0 0 1 12 0 H25"/></g>${label ? sym.text(x + (vertical ? 14 : 0), y + (vertical ? 4 : -12), label, 'sk-t', vertical ? 'start' : 'middle') : ''}`;

const src = (x, y, label) => `${sym.meter(x, y, '~')}${sym.text(x - 16, y + 4, label, 'sk-t', 'end')}`;

// 16.1 örnekleri
const E11_XL = 2 * Math.PI * 1000 * 0.02;

const E11_Z = cadd(cx(100), ZLw(2 * Math.PI * 1000, 0.02));

const E12_V1 = cpol(10, 30);

const E12_V2 = cpol(5, -60);

const E12_S = cadd(E12_V1, E12_V2);

const E13_W = 2 * Math.PI * 200;

const E13_Z = cadd(cx(R1), ZCw(E13_W, 1e-6));

const E13_I = cdiv(cx(5 / Math.SQRT2), E13_Z);

const E13_VR = 1000 * cabs(E13_I);

const VRP1 = (5 * 1000) / Math.hypot(R1, XC1);

const FIG11_TIME = plot({
  series: [
    { fn: (t) => 5 * Math.sin(2 * Math.PI * 100 * t * 1e-3), label: 'v (CH1)', color: '#38bdf8' },
    { fn: (t) => VRP1 * Math.sin(2 * Math.PI * 100 * t * 1e-3 + (TH1 * Math.PI) / 180), label: 'v_R ∝ i (CH2)', color: '#f59e0b' },
  ],
  x0: 0,
  x1: 20,
  y0: -6,
  y1: 6,
  xlabel: 't (ms)',
  ylabel: 'gerilim (V)',
});

const FIG11_CIRC = sketch(
  `${src(40, 95, '5 V, 100 Hz')}${sym.wire([[40, 83], [40, 40], [65, 40]])}${sym.resistor(90, 40, 'R_iç 50 Ω')}${sym.wire([[115, 40], [150, 40]])}${sym.cap(175, 40, 'C 1 µF')}${sym.wire([[200, 40], [270, 40], [270, 70]])}${sym.resistor(270, 95, 'R 1 kΩ', true)}${sym.wire([[270, 120], [270, 150], [40, 150], [40, 107]])}${sym.dot(130, 40)}${sym.text(130, 62, 'CH1')}${sym.dot(270, 55)}${sym.text(300, 58, 'CH2', 'sk-t', 'start')}${sym.text(320, 100, 'V_R (RMS)', 'sk-t', 'start')}`,
  380,
  170,
);

const VC_SHIFT = (1 - Math.sqrt(1 - 1 / (2 * 2 * 2))) * 100;

 // Q = 2 için V_C tepesinin f₀’dan kayması (%)
const FIG21_CIRC = sketch(
  `${src(40, 95, '5 V')}${sym.wire([[40, 83], [40, 40], [65, 40]])}${sym.resistor(90, 40, 'R_iç 50 Ω')}${sym.wire([[115, 40], [140, 40]])}${coil(165, 40, 'L 100 mH (1 Ω)')}${sym.wire([[190, 40], [220, 40]])}${sym.cap(245, 40, 'C 1 µF')}${sym.wire([[270, 40], [320, 40], [320, 70]])}${sym.resistor(320, 95, 'R 100 Ω', true)}${sym.wire([[320, 120], [320, 150], [40, 150], [40, 107]])}`,
  380,
  170,
);

const FIG21_Z = plot({
  series: [
    { fn: (f) => 2 * Math.PI * f * 0.1, label: 'X_L', color: '#22c55e', dash: true },
    { fn: (f) => 1 / (2 * Math.PI * f * 1e-6), label: 'X_C', color: '#f472b6', dash: true },
    { fn: (f) => Math.hypot(RT2, 2 * Math.PI * f * 0.1 - 1 / (2 * Math.PI * f * 1e-6)), label: '|Z|', color: '#38bdf8' },
  ],
  x0: 100,
  x1: 1000,
  y0: 0,
  y1: 1600,
  xlabel: 'f (Hz)',
  ylabel: 'Ω',
  hlines: [{ y: RT2, label: 'R_toplam' }],
});

const E32_Z = cx(8, 6);

const E32_I = cdiv(cx(120), E32_Z);

const E32_S = cmul(cx(120), conj(E32_I));

const E33_W = 2 * Math.PI * 60;

const E33_Z = cx(RT3, E33_W * 0.05);

const E33_I = 12 / cabs(E33_Z);

const FIG31_P = plot({
  series: [
    { fn: (a) => Math.SQRT2 * Math.cos((a * Math.PI) / 180), label: 'v', color: '#38bdf8' },
    { fn: (a) => Math.SQRT2 * Math.cos(((a - 60) * Math.PI) / 180), label: 'i', color: '#22c55e' },
    { fn: (a) => 2 * Math.cos((a * Math.PI) / 180) * Math.cos(((a - 60) * Math.PI) / 180), label: 'p = v·i', color: '#f59e0b' },
  ],
  x0: 0,
  x1: 360,
  y0: -1.6,
  y1: 1.6,
  ticksX: [0, 90, 180, 270, 360],
  xlabel: 'ωt (derece)',
  ylabel: 'birim (V = I = 1)',
  hlines: [{ y: 0.5, label: 'P = VI cos φ' }],
});

const E42_W = 2 * Math.PI * 60;

const E42_XL = E42_W * 0.1;

const E42_B = E42_XL / (RL4 * RL4 + E42_XL * E42_XL);

const E42_C = E42_B / E42_W;

const E42_Is = (C) => 12 / cabs(cadd(cx(1.2), cpar(cx(RL4, E42_XL), ZCw(E42_W, C))));

const PF4_ANG = deg(Math.acos(PF4));

const IS4 = (Cuf) => (12 / cabs(cadd(cx(1.2), Cuf > 0 ? cpar(cx(RL4, XL4), ZCw(W, Cuf * 1e-6)) : cx(RL4, XL4)))) * 1000;

const FIG41_PH = (() => {
  const o = [50, 40];
  const Lg = 150;
  const a = (PF4_ANG * Math.PI) / 180;
  const A = [o[0] + Lg * Math.cos(a), o[1] + Lg * Math.sin(a)];
  const B = [A[0], o[1]];
  return sketch(
    `${ARROW_DEF}${sym.arrow(o[0] - 20, o[1], 340, o[1], '')}${sym.text(340, o[1] - 8, 'V (referans)', 'sk-t', 'end')}<path class="sk-a" d="M${o[0]} ${o[1]} L${A[0].toFixed(1)} ${A[1].toFixed(1)}" marker-end="url(#ar)"/>${sym.text(A[0] - 50, A[1] - 10, 'I_yük', 'sk-al', 'end')}<path class="sk-a" d="M${A[0].toFixed(1)} ${A[1].toFixed(1)} L${B[0].toFixed(1)} ${(B[1] + 3).toFixed(1)}" marker-end="url(#ar)"/>${sym.text(A[0] + 8, (A[1] + B[1]) / 2, 'I_C = jωC·V', 'sk-al', 'start')}${sym.text(A[0] + 8, (A[1] + B[1]) / 2 + 16, '(pf = 1 için)', 'sk-t', 'start')}${sym.text(o[0] + 30, o[1] + 30, 'φ₁', 'sk-p')}<path class="sk-a" d="M${o[0]} ${o[1] + 4} L${(B[0] - 3).toFixed(1)} ${o[1] + 4}" marker-end="url(#ar)"/>${sym.text((o[0] + B[0]) / 2 + 30, o[1] - 8, 'I_kaynak = V·G')}`,
    380,
    200,
  );
})();

const FIG41_I = plot({
  series: [{ pts: Array.from({ length: 201 }, (_, i) => [i, IS4(i)]), label: 'kaynak akımı', color: '#38bdf8' }],
  x0: 0,
  x1: 200,
  y0: 0,
  y1: 400,
  xlabel: 'C_pf (µF)',
  ylabel: 'I_kaynak (mA)',
});

const VAB = csub(cpol(1, 0), cpol(1, -120));

const FIG51_EQ = sketch(
  `${src(30, 95, '12 V')}${sym.wire([[30, 83], [30, 40], [45, 40]])}${sym.resistor(70, 40, '40 Ω')}${sym.wire([[95, 40], [105, 40]])}${sym.resistor(130, 40, '0,5 Ω')}${sym.wire([[155, 40], [240, 40]])}${sym.dot(190, 40)}${sym.wire([[190, 40], [190, 70]])}${coil(190, 95, '', true)}${sym.text(178, 99, 'L_m 2 H', 'sk-t', 'end')}${sym.wire([[190, 120], [190, 150]])}${sym.dot(190, 150)}${sym.box(255, 95, 30, 110, '')}${sym.text(255, 99, '1:n')}${sym.text(255, 165, 'ideal')}${sym.wire([[270, 40], [285, 40]])}${sym.resistor(310, 40, '0,2 Ω')}${sym.wire([[335, 40], [355, 40], [355, 70]])}${sym.resistor(355, 95, '', true)}${sym.text(345, 135, 'R_yük', 'sk-t', 'end')}${sym.wire([[355, 120], [355, 150], [270, 150]])}${sym.wire([[240, 150], [30, 150], [30, 107]])}`,
  390,
  175,
);

const FIG51_P = plot({
  series: [{ pts: Array.from({ length: 191 }, (_, i) => { const n = 0.1 + i * 0.01; return [n, trafoP(n, 10)]; }), label: 'P_yük (W)', color: '#22c55e' }],
  x0: 0.1,
  x1: 2,
  y0: 0,
  y1: 1,
  xlabel: 'sarım oranı n = N₂/N₁',
  ylabel: 'yük gücü (W)',
  hlines: [{ y: 12 ** 2 / (4 * 40), label: 'ideal üst sınır V²/4R_s' }],
});

const FIG52_3F = (() => {
  const c = [150, 105];
  const r = 75;
  const p = (dg) => [c[0] + r * Math.cos((dg * Math.PI) / 180), c[1] - r * Math.sin((dg * Math.PI) / 180)];
  const [a, b, cc] = [p(0), p(-120), p(120)];
  const ar = (q, cls = 'sk-a') => `<path class="${cls}" d="M${c[0]} ${c[1]} L${q[0].toFixed(1)} ${q[1].toFixed(1)}" marker-end="url(#ar)"/>`;
  return sketch(
    `${ARROW_DEF}${ar(a)}${ar(b)}${ar(cc)}${sym.text(a[0] + 6, a[1] + 4, 'V_a ∠0°', 'sk-al', 'start')}${sym.text(b[0] - 6, b[1] + 6, 'V_b ∠−120°', 'sk-al', 'end')}${sym.text(cc[0] - 6, cc[1], 'V_c ∠120°', 'sk-al', 'end')}<path class="sk-a" d="M${b[0].toFixed(1)} ${b[1].toFixed(1)} L${a[0].toFixed(1)} ${a[1].toFixed(1)}" marker-end="url(#ar)" style="stroke-dasharray:5 4"/>${sym.text((a[0] + b[0]) / 2 + 12, (a[1] + b[1]) / 2 + 18, 'V_ab = V_a − V_b', 'sk-al', 'start')}${sym.text(300, 40, '|V_ab| = √3·|V_a|', 'sk-t', 'middle')}`,
    380,
    200,
  );
})();

// ---------------------------------------------------------------- derinleşme (üniversite düzeyi)
const cinv = (z) => cdiv(cx(1), z);

const cneg = (z) => cx(-z.re, -z.im);

// 16.1 derinleşme: AC düğüm analizi
const FX = { V: 10, w: 1000, R1: 10, C: 100e-6, L: 20e-3, R2: 20 };

const FX_ZC = ZCw(FX.w, FX.C);

const FX_ZL = ZLw(FX.w, FX.L);

const FX_ZB = cadd(cx(FX.R2), FX_ZL);

const FX_ZP = cpar(FX_ZC, FX_ZB);

const FX_VA = cdiv(cmul(cx(FX.V), FX_ZP), cadd(cx(FX.R1), FX_ZP));

const FX_VB = cdiv(cmul(FX_VA, cx(FX.R2)), FX_ZB); // gerilim bölücüyle

const FX_Y11 = cadd(cx(1 / FX.R1), cinv(FX_ZC), cinv(FX_ZL));

const FX_Y12 = cneg(cinv(FX_ZL));

const FX_Y22 = cadd(cinv(FX_ZL), cx(1 / FX.R2));

const FX_B1 = cx(FX.V / FX.R1);

const FX_DET = csub(cmul(FX_Y11, FX_Y22), cmul(FX_Y12, FX_Y12));

const FX_VAn = cdiv(cmul(FX_Y22, FX_B1), FX_DET);

const FX_VBn = cdiv(cmul(cneg(FX_Y12), FX_B1), FX_DET); // düğüm denklemleriyle (bağımsız yol)

const FX_I1 = cdiv(csub(cx(FX.V), FX_VA), cx(FX.R1));

const FX_IC = cdiv(FX_VA, FX_ZC);

const FX_IL = cdiv(csub(FX_VA, FX_VB), FX_ZL);

const FX_PS = FX.V * FX_I1.re;

const FX_PR = cabs(FX_I1) ** 2 * FX.R1 + cabs(FX_IL) ** 2 * FX.R2;

const FX_ROWS = [
  ['R1 = 10 Ω', cfmt(cx(FX.R1), 0), pfmt(FX_I1, 3), pfmt(cmul(FX_I1, cx(FX.R1)), 2)],
  ['C = 100 µF', cfmt(FX_ZC, 0), pfmt(FX_IC, 3), pfmt(FX_VA, 2)],
  ['L = 20 mH', cfmt(FX_ZL, 0), pfmt(FX_IL, 3), pfmt(csub(FX_VA, FX_VB), 2)],
  ['R2 = 20 Ω', cfmt(cx(FX.R2), 0), pfmt(FX_IL, 3), pfmt(FX_VB, 2)],
];

// 16.2 derinleşme: gerçek tank devresi
const TK = { L: 1e-3, C: 10e-9, r: 10, Rs: 20000 };

const TK_W0 = 1 / Math.sqrt(TK.L * TK.C);

const TK_F0 = TK_W0 / (2 * Math.PI);

const TK_Q = (TK_W0 * TK.L) / TK.r;

const TK_W = Math.sqrt(1 / (TK.L * TK.C) - (TK.r / TK.L) ** 2);

const TK_RD = TK.L / (TK.r * TK.C);

const TK_Z = cpar(cx(TK.r, TK_W * TK.L), ZCw(TK_W, TK.C)); // birim pf frekansında doğrudan hesap

const TK_RT = (TK_RD * TK.Rs) / (TK_RD + TK.Rs);

const TK_QL = TK_RT / (TK_W0 * TK.L);

const TK_BW = TK_F0 / TK_QL;

const tankPlot = plot({
  series: [10, 30].map((r) => ({ fn: (f) => cabs(cpar(cx(r, 2 * Math.PI * f * 1e3 * TK.L), ZCw(2 * Math.PI * f * 1e3, TK.C))) / 1000, label: `r = ${r} Ω`, n: 400 })),
  x0: 40,
  x1: 60,
  y0: 0,
  y1: 11,
  xlabel: 'f (kHz)',
  ylabel: '|Z| (kΩ)',
  vlines: [{ x: TK_F0 / 1000, label: 'f₀' }],
});

// 16.3 derinleşme: harmonikli akımda güç
const HX = { V: 230, I1: 5, ph1: 20, I3: 3, I5: 1.5 };

const HX_P = HX.V * HX.I1 * Math.cos((HX.ph1 * Math.PI) / 180);

const HX_Q1 = HX.V * HX.I1 * Math.sin((HX.ph1 * Math.PI) / 180);

const HX_IR = Math.hypot(HX.I1, HX.I3, HX.I5);

const HX_S = HX.V * HX_IR;

const HX_PF = HX_P / HX_S;

const HX_DISP = Math.cos((HX.ph1 * Math.PI) / 180);

const HX_DF = HX.I1 / HX_IR;

const HX_THD = Math.hypot(HX.I3, HX.I5) / HX.I1;

const HX_D = Math.sqrt(HX_S ** 2 - HX_P ** 2 - HX_Q1 ** 2);

const hxV = (t) => Math.SQRT2 * HX.V * Math.sin(W * t);

const hxI = (t) => Math.SQRT2 * (HX.I1 * Math.sin(W * t - (HX.ph1 * Math.PI) / 180) + HX.I3 * Math.sin(3 * W * t) + HX.I5 * Math.sin(5 * W * t));

const HX_NUM = (() => {
  const n = 4000;
  const T = 0.02;
  let p = 0;
  let i2 = 0;
  for (let k = 0; k < n; k++) {
    const t = ((k + 0.5) * T) / n;
    p += hxV(t) * hxI(t);
    i2 += hxI(t) ** 2;
  }
  return { P: p / n, I: Math.sqrt(i2 / n) };
})();

const HX_PFnum = HX_NUM.P / (HX.V * HX_NUM.I);

const HX_I1C = HX.I1 * HX_DISP;

const HX_IR2 = Math.hypot(HX_I1C, HX.I3, HX.I5);

const HX_PF2 = HX_I1C / HX_IR2;

const harmPlot = plot({
  series: [
    { fn: (t) => hxV(t * 1e-3) / 40, label: 'v / 40 (V)', color: '#38bdf8' },
    { fn: (t) => hxI(t * 1e-3), label: 'i (A)', color: '#f59e0b' },
    { fn: (t) => Math.SQRT2 * HX.I1 * Math.sin(W * t * 1e-3 - (HX.ph1 * Math.PI) / 180), label: 'i₁ (temel)', color: '#22c55e', dash: true },
  ],
  x0: 0,
  x1: 20,
  y0: -14,
  y1: 14,
  xlabel: 't (ms)',
  ylabel: 'A  (v ölçekli)',
  hlines: [{ y: 0 }],
});

// 16.4 derinleşme: harmonik rezonans
const PFX = { P: 400e3, pf1: 0.75, pf2: 0.95, V: 400, Ssc: 6e6, step: 25e3 };

const PFX_T1 = Math.tan(Math.acos(PFX.pf1));

const PFX_T2 = Math.tan(Math.acos(PFX.pf2));

const PFX_QN = PFX.P * (PFX_T1 - PFX_T2);

const PFX_QC = Math.ceil(PFX_QN / PFX.step) * PFX.step;

const PFX_PF = PFX.P / Math.hypot(PFX.P, PFX.P * PFX_T1 - PFX_QC);

const PFX_HR = Math.sqrt(PFX.Ssc / PFX_QC);

const PFX_FR = 50 * PFX_HR;

const PFX_LS = PFX.V ** 2 / PFX.Ssc / W;

const PFX_CC = PFX_QC / (PFX.V ** 2 * W);

const PFX_FR2 = 1 / (2 * Math.PI * Math.sqrt(PFX_LS * PFX_CC)); // L_s ve C’den bağımsız hesap

const PFX_DV = PFX_QC / PFX.Ssc;

const HARM = [5, 7, 11, 13];

const HR_ROWS = [50, 100, 150, 225, 300, 400].map((q) => {
  const h = Math.sqrt(PFX.Ssc / (q * 1e3));
  const near = HARM.reduce((b, k) => (Math.abs(k - h) < Math.abs(b - h) ? k : b));
  return [`${q}`, fmt(h, 2), `${fmt(50 * h, 0)} Hz`, `%${fmt((100 * q * 1e3) / PFX.Ssc, 2)}`, Math.abs(near - h) < 0.5 ? `tehlikeli: ${near}. harmoniğe yakın` : 'karakteristik harmoniklerden uzak'];
});

// 16.5 derinleşme: gerçek trafo
const TRX = { S: 2300, V1: 230, V2: 115, Voc: 115, Ioc: 0.6, Poc: 30, Vsc: 12, Isc: 10, Psc: 70, pf: 0.8 };

const TRX_REQ = TRX.Psc / TRX.Isc ** 2;

const TRX_ZEQ = TRX.Vsc / TRX.Isc;

const TRX_XEQ = Math.sqrt(TRX_ZEQ ** 2 - TRX_REQ ** 2);

const TRX_RC = TRX.Voc ** 2 / TRX.Poc;

const TRX_QOC = Math.sqrt((TRX.Voc * TRX.Ioc) ** 2 - TRX.Poc ** 2);

const TRX_XM = TRX.Voc ** 2 / TRX_QOC;

const TRX_I = TRX.S / TRX.V1;

const TRX_SIN = Math.sqrt(1 - TRX.pf ** 2);

const TRX_DVA = TRX_I * (TRX_REQ * TRX.pf + TRX_XEQ * TRX_SIN);

const TRX_VS = cadd(cx(TRX.V1), cmul(cpol(TRX_I, -deg(Math.acos(TRX.pf))), cx(TRX_REQ, TRX_XEQ)));

const TRX_DVE = cabs(TRX_VS) - TRX.V1;

const trxEta = (x, pf) => (x * TRX.S * pf) / (x * TRX.S * pf + TRX.Poc + x * x * TRX.Psc);

const TRX_XMAX = Math.sqrt(TRX.Poc / TRX.Psc);

const effPlot = plot({
  series: [1, 0.8].map((pf) => ({ pts: Array.from({ length: 116 }, (_, k) => { const x = 0.05 + k * 0.01; return [x, 100 * trxEta(x, pf)]; }), label: `pf = ${fmt(pf, 1)}` })),
  x0: 0,
  x1: 1.2,
  y0: 75,
  y1: 100,
  xlabel: 'yük oranı x = I / I_anma',
  ylabel: 'verim (%)',
  vlines: [{ x: TRX_XMAX, label: 'P_bakır = P_demir' }],
  marks: [{ x: TRX_XMAX, y: 100 * trxEta(TRX_XMAX, 1), label: `%${fmt(100 * trxEta(TRX_XMAX, 1), 1)}` }],
});

const DEEP16 = {
  fazor: {
    body: [
      { h: 'Derinleşme: fazör hangi çözümü verir?' },
      { p: 'Fazör yöntemi aslında diferansiyel denklemin **özel çözümünü** bulma yöntemidir. Seri RL’de L·di/dt + R·i = V_m·cos ωt denkleminde i = Re{I·e^(jωt)} denenirse türev jω ile çarpmaya dönüşür ve (R + jωL)·I = V cebirsel denklemi çıkar. Tam çözüm ise özel çözüm ile homojen çözümün toplamıdır: i(t) = Re{I·e^(jωt)} + A·e^(−t/τ). Fazör yalnız ilk terimi verir; ikinci terim (geçici hal) birkaç τ içinde söner. Bu yüzden fazör sonucu yalnız **kararlı halde** ve yalnız **doğrusal** devrede geçerlidir; anahtarlama anını 15. seviyedeki yöntemler açıklar.' },
      { p: 'Fazörler doğrusal olduğu için 14. seviyedeki bütün yöntemler aynen kullanılır: KAY ve KGY fazörlerle yazılır, direncin yerine Z, iletkenliğin yerine **admitans** Y = 1/Z = G + jB gelir (G: kondüktans, B: süseptans; birimleri S). Düğüm denklemleri Y·V = I biçiminde karmaşık katsayılı bir doğrusal sistemdir; Cramer, Gauss eliminasyonu, süperpozisyon ve Thevenin–Norton eşdeğerleri karmaşık sayılarla aynen çalışır. Bağımlı kaynak yoksa Y matrisi yine simetriktir.' },
      { formula: 'Y · V = I        Y_kk = Σ (k düğümüne bağlı admitanslar)        Y_kl = −(k–l arası admitans)' },
      { p: '**Farklı frekanslar.** Devrede farklı frekanslı kaynaklar varsa her frekans için ayrı bir fazör devresi çözülür (empedanslar frekansa bağlıdır) ve sonuçlar **zamanda** toplanır. Farklı frekanslı fazörler doğrudan toplanamaz, çünkü aynı e^(jωt) çarpanını paylaşmazlar. Bu, 14.3’teki süperpozisyonun frekans uzayındaki hâlidir; Fourier serisiyle her periyodik sinyale genişler.' },
      { formula: 'V_rms = √[(1/T)·∫v² dt]      sinüs: V_rms = V_m/√2\nFarklı frekanslı bileşenler: V_rms = √(V₀² + V₁,rms² + V₂,rms² + …)', where: 'Son eşitlik, farklı frekanslı terimlerin çarpımlarının ortalamasının sıfır olmasından (ortogonallik) gelir. V_m/√2 yalnız saf sinüs için doğrudur: kare dalgada V_rms = V_m, üçgen dalgada V_m/√3.' },
      { example: { title: 'Örnek 4: AC düğüm analizi', q: `ω = ${FX.w} rad/s’de ${FX.V}∠0° V (RMS) kaynak, R1 = ${FX.R1} Ω üzerinden A düğümüne bağlı. A’dan toprağa C = 100 µF; A’dan B’ye L = 20 mH; B’den toprağa R2 = ${FX.R2} Ω. (a) Empedansları yaz. (b) Düğüm (admitans) denklemleriyle V_A ve V_B’yi bul. (c) KAY’ı ve güç dengesini sağla; v_B(t)’yi yaz.`, steps: [`Empedanslar: Z_C = 1/(jωC) = ${cfmt(FX_ZC, 0)} Ω, Z_L = jωL = ${cfmt(FX_ZL, 0)} Ω. Admitanslar: 1/R1 = ${fmt(1 / FX.R1, 2)} S, 1/Z_C = j${fmt(cinv(FX_ZC).im, 2)} S, 1/Z_L = −j${fmt(-cinv(FX_ZL).im, 2)} S, 1/R2 = ${fmt(1 / FX.R2, 2)} S.`, `Y matrisi (S): Y_AA = ${cfmt(FX_Y11, 2)}, Y_AB = Y_BA = ${cfmt(FX_Y12, 2)}, Y_BB = ${cfmt(FX_Y22, 2)}; sağ taraf [V/R1; 0] = [${fmt(FX.V / FX.R1, 1)}; 0] A.`, `det Y = Y_AA·Y_BB − Y_AB² = ${cfmt(FX_DET, 4)} S². Cramer: V_A = Y_BB·${fmt(FX.V / FX.R1, 1)}/det ≈ ${cfmt(FX_VAn, 3)} = ${pfmt(FX_VAn, 3)} V; V_B = −Y_BA·${fmt(FX.V / FX.R1, 1)}/det ≈ ${cfmt(FX_VBn, 3)} = ${pfmt(FX_VBn, 3)} V.`, `Bağımsız sağlama (empedans indirgeme): Z_C ‖ (R2 + Z_L) = ${cfmt(FX_ZP, 2)} Ω; V_A = V·Z_p/(R1 + Z_p) = ${pfmt(FX_VA, 3)} V; V_B = V_A·R2/(R2 + Z_L) = ${pfmt(FX_VB, 3)} V.`, `KAY (A): I_R1 = ${cfmt(FX_I1, 3)} A, I_C + I_L = ${cfmt(cadd(FX_IC, FX_IL), 3)} A: eşit. Güç: kaynak Re{V·I_R1*} = ${fmt(FX_PS, 3)} W; dirençler |I_R1|²·R1 + |I_L|²·R2 = ${fmt(FX_PR, 3)} W (C ve L ortalama güç almaz).`, `Zaman domeni: v_B(t) = √2·${fmt(cabs(FX_VB), 2)}·cos(${FX.w}t ${carg(FX_VB) < 0 ? '−' : '+'} ${fmt(Math.abs(carg(FX_VB)), 1)}°) = ${fmt(Math.SQRT2 * cabs(FX_VB), 2)}·cos(${FX.w}t ${carg(FX_VB) < 0 ? '−' : '+'} ${fmt(Math.abs(carg(FX_VB)), 1)}°) V.`], result: `V_A ≈ ${pfmt(FX_VA, 2)} V, V_B ≈ ${pfmt(FX_VB, 2)} V; kaynak ${fmt(FX_PS, 2)} W verir. Düğüm yöntemi karmaşık sayılarla DC’deki gibi çalışır.`, verify: [cabs(FX_VBn), cabs(FX_VB), 1e-9] } },
      { table: { head: ['Eleman', 'Z (Ω)', 'Akım (A, RMS)', 'Gerilim (V, RMS)'], rows: FX_ROWS } },
      { p: 'Örnek 4’ün bütün kol fazörleri (genlik∠faz). R2 ve L seri olduğu için aynı akımı taşır; C ve R2–L kolu aynı V_A gerilimini görür.' },
      { box: 'design', title: 'RC faz kaydırmalı osilatörün geri besleme ağı', text: 'Üç özdeş RC katından (seri C, toprağa R) oluşan bir ağ 1 kHz’de toplam 180° faz kaydırmalı. **İsterler:** f = 1 kHz ± %2; ağı süren yükseltecin çıkış direnci ihmal edilebilir; son katın yükü ≥ 100 kΩ. **Kısıtlar:** C E6 serisinden (ör. 10 nF), R E24 serisinden. **İpucu:** katlar birbirini yüklediği için her katı ayrı ayrı 60° yapmak yanlış sonuç verir. Fazörlerle merdivenin transfer fonksiyonunu düğüm denklemlerinden yaz ve sanal kısmı sıfırlayan frekansı bul; sonucu bu ağ için bilinen f = 1/(2π·√6·RC) ve 1/29 zayıflatma ile karşılaştır, yükselteç kazancını buna göre seç.' },
      { box: 'read', text: 'Hayt–Kemmerly–Durbin, *Engineering Circuit Analysis*: sinüzoidal kararlı hal analizi ve fazörler. Alexander–Sadiku, *Fundamentals of Electric Circuits*: sinüzoidler, fazörler ve sinüzoidal kararlı hal analizi. Nilsson–Riedel, *Electric Circuits*: sinüzoidal kararlı hal analizi.' },
    ],
    recap: 'Fazör, diferansiyel denklemin kararlı hal (özel) çözümüdür; düğüm ve göz yöntemleri admitans ve empedansla aynen çalışır; farklı frekanslar ayrı çözülüp zamanda toplanır.',
    check: [
      { q: '3 V DC ile 4 V RMS’lik bir sinüsün toplamının RMS değeri nedir?', a: '√(3² + 4²) = 5 V. Farklı frekanslı (DC ve AC) bileşenlerin kareleri toplanır; 7 V değildir.' },
      { q: 'Seri RL’ye sinüs uygulandığı an akım neden hemen fazör çözümündeki gibi olmaz?', a: 'Tam çözüm, özel (fazör) çözüm ile homojen çözümün toplamıdır: i(t) = Re{I·e^(jωt)} + A·e^(−t/τ). Bobin akımı t = 0’da sıfır olduğu için A genellikle sıfır değildir; geçici terim birkaç τ = L/R içinde söner.' },
    ],
  },
  rezonans: {
    body: [
      { h: 'Derinleşme: gerçek tank devresi' },
      { p: 'Paralel rezonansta (tank devresi) L ve C aynı iki düğüm arasındadır. İdeal tankta Y = jωC + 1/(jωL) ve ω₀ = 1/√(LC)’de admitans sıfır, empedans sonsuzdur. Gerçek bobinin sargı direnci r bu tabloyu değiştirir: tank, r + jωL kolu ile C’nin paralelidir.' },
      { steps: ['Admitans: Y = jωC + 1/(r + jωL) = jωC + (r − jωL)/(r² + ω²L²).', 'Birim güç faktörü (Y gerçel) için sanal kısım sıfır olmalı: ωC = ωL/(r² + ω²L²) ⇒ r² + ω²L² = L/C ⇒ ω = √(1/(LC) − r²/L²).', 'Bu frekansta Y = r/(r² + ω²L²) = r·C/L; empedans tamamen gerçeldir ve **dinamik direnç** R_D = L/(r·C) olur.', 'Q = ω₀L/r ≫ 1 iken düzeltme küçüktür: ω ≈ ω₀·√(1 − 1/Q²) ve R_D = Q²·r = Q·ω₀L.'] },
      { p: 'Son bağıntı genel bir dönüşümün özel hâlidir: Q’su yüksek bir seri r–X kolu, aynı frekansta **paralel** bir R_p–X_p koluna eşdeğerdir. Q = X/r için R_p = r·(1 + Q²) ≈ Q²·r ve X_p = X·(1 + 1/Q²) ≈ X. RF devrelerinde kayıplar hangi modele uygunsa ona çevrilir ve paralel dirençler birleştirilir.' },
      { p: '**Yüklü Q.** Tank tek başına çalışmaz: onu süren kaynağın iç direnci R_s ve beslediği yük R_L de tanka paralel bağlanır. Toplam paralel direnç R_T = R_D ‖ R_s ‖ R_L, **yüklü Q** ise Q_L = R_T/(ω₀L) olur (paralel devrede Q = R/X); bant genişliği BW = f₀/Q_L. Kaynak ve yük Q’yu her zaman düşürür. Yükü R_D’ye eşit seçersen (güç uydurma) Q yarıya iner: seçicilik ile güç aktarımı arasındaki temel değiş tokuş budur.' },
      { fig: tankPlot, caption: `L = 1 mH, C = 10 nF tank devresinin empedans büyüklüğü. r = 10 Ω’da R_D = ${fmt(TK_RD / 1000, 1)} kΩ; r = 30 Ω’da tepe ${fmt(TK.L / (30 * TK.C) / 1000, 2)} kΩ’a iner ve eğri genişler. Tepe, seri RLC’nin aksine **en büyük** empedanstır.` },
      { p: '**Kesin bant kenarları.** Seri RLC’de yarım güç frekansları tam olarak ω₁,₂ = ∓R/(2L) + √((R/2L)² + ω₀²)’dir; ω₀ = √(ω₁·ω₂), yani aritmetik değil **geometrik** ortalamadır. Q yüksekse fark ihmal edilir; Q ≈ 1–2 gibi düşük değerlerde tepe doğrusal frekans ekseninde belirgin biçimde asimetrik görünür.' },
      { example: { title: 'Örnek 4: kayıplı bobinli tank ve yüklü Q', q: `Bir tank devresi: L = 1 mH (sargı direnci r = ${TK.r} Ω), C = 10 nF. Tank, iç direnci R_s = ${TK.Rs / 1000} kΩ olan bir akım kaynağıyla (transistör çıkışı gibi) sürülüyor. (a) İdeal f₀ ve bobinin Q’su? (b) Birim güç faktörü frekansı ve dinamik direnç R_D? (c) Yüklü Q ve bant genişliği?`, steps: [`(a) ω₀ = 1/√(LC) = ${fmt(TK_W0, 0)} rad/s, f₀ ≈ ${fmt(TK_F0 / 1000, 2)} kHz. Q = ω₀L/r = ${fmt(TK_W0 * TK.L, 1)}/${TK.r} ≈ ${fmt(TK_Q, 1)}.`, `(b) ω = √(1/(LC) − r²/L²) = √(10¹¹ − 10⁸) ≈ ${fmt(TK_W, 0)} rad/s ⇒ f ≈ ${fmt(TK_W / (2 * Math.PI) / 1000, 2)} kHz (ideal f₀’dan yalnız %${fmt((1 - TK_W / TK_W0) * 100, 2)} aşağıda).`, `R_D = L/(r·C) = 10⁻³/(${TK.r} · 10⁻⁸) = ${fmt(TK_RD / 1000, 1)} kΩ. Sağlama: bu frekansta Z = (r + jωL) ‖ 1/(jωC) doğrudan hesaplanınca ${cfmt(TK_Z, 1)} Ω çıkar: sanal kısım sıfır, gerçel kısım R_D.`, `(c) R_T = R_D ‖ R_s = ${fmt(TK_RD / 1000, 0)}k ‖ ${fmt(TK.Rs / 1000, 0)}k ≈ ${fmt(TK_RT / 1000, 2)} kΩ. Q_L = R_T/(ω₀L) ≈ ${fmt(TK_RT, 0)}/${fmt(TK_W0 * TK.L, 1)} ≈ ${fmt(TK_QL, 1)}.`, `BW = f₀/Q_L ≈ ${fmt(TK_F0 / 1000, 2)} kHz / ${fmt(TK_QL, 1)} ≈ ${fmt(TK_BW / 1000, 2)} kHz. Yüksüz tankta BW = f₀/Q ≈ ${fmt(TK_F0 / TK_Q / 1000, 2)} kHz olurdu.`], result: `f ≈ ${fmt(TK_W / (2 * Math.PI) / 1000, 2)} kHz, R_D = ${fmt(TK_RD / 1000, 1)} kΩ, Q = ${fmt(TK_Q, 1)} → Q_L ≈ ${fmt(TK_QL, 1)}, BW ≈ ${fmt(TK_BW / 1000, 2)} kHz. Kaynak direnci bant genişliğini yaklaşık %${fmt((TK_BW / (TK_F0 / TK_Q) - 1) * 100, 0)} artırdı.`, verify: [TK_Z.re, TK_RD, 1e-6] } },
      { box: 'design', title: 'RFID okuyucu anteni', text: '13,56 MHz’de çalışan bir RFID okuyucunun anteni seri rezonansla sürülecek: anten bobini L = 1,5 µH, seri kaybı 0,8 Ω; okuyucunun çıkış katı düşük empedanslıdır (≈ 1 Ω). **İsterler:** 13,56 MHz’de tam rezonans; okuyucunun veri yan bantları (±424 kHz) en çok 3 dB zayıflamalı. **İpucu:** önce C’yi bul; sonra toplam seri dirençle Q’yu ve BW = f₀/Q’yu hesapla. Q fazla yüksekse seri bir sönüm direnci ekle ve bunun anten akımını (dolayısıyla manyetik alanı) ne kadar azalttığını hesapla. Gerçekte kondansatör toleransı ve antene yakın metal L’yi kaydırır; bir ayar kondansatörü (trimer) gerekip gerekmediğini değerlendir.' },
      { box: 'read', text: 'Hayt–Kemmerly–Durbin, *Engineering Circuit Analysis*: frekans cevabı, seri ve paralel rezonans. Alexander–Sadiku, *Fundamentals of Electric Circuits*: frekans cevabı, kalite faktörü ve bant genişliği. Horowitz–Hill, *The Art of Electronics*: LC rezonans devreleri ve ayarlı devreler.' },
    ],
    recap: 'Kayıplı tankta birim pf frekansı ω₀·√(1 − 1/Q²), dinamik direnç R_D = L/(rC) = Q²r; kaynak ve yük Q’yu düşürür: Q_L = R_T/(ω₀L).',
    check: [
      { q: 'Q = 50 olan bir bobinin seri kayıp direnci r = 2 Ω. Rezonansta eşdeğer paralel direnci yaklaşık nedir?', a: `R_p = r·(1 + Q²) = 2 · 2501 ≈ ${fmt((2 * 2501) / 1000, 1)} kΩ.` },
      { q: 'Dinamik direnci 10 kΩ olan bir tanka 10 kΩ’luk bir yük bağlarsan Q ve bant genişliği nasıl değişir?', a: 'Toplam paralel direnç yarıya (5 kΩ) iner; Q_L = R_T/(ω₀L) de yarıya iner, bant genişliği iki katına çıkar.' },
    ],
  },
  guc: {
    body: [
      { h: 'Derinleşme: sinüs olmayan akımda güç' },
      { p: 'Doğrultuculu adaptörler, LED sürücüleri ve frekans çeviriciler şebekeden sinüs olmayan, darbeli bir akım çeker. Gerilim sinüs kalsa bile akım, temel bileşen (50 Hz) ile harmoniklerin (150, 250 Hz …) toplamıdır. Gücü 14.3’teki ortogonallik belirler: ortalama güç yalnız **aynı frekanslı** gerilim ve akım bileşenlerinden doğar.' },
      { formula: 'P = Σₖ V_k·I_k·cos φ_k        V saf sinüsse:  P = V₁·I₁·cos φ₁\nI_rms = √(I₁² + I₃² + I₅² + …)        THD_I = √(I₃² + I₅² + …) / I₁', where: 'V_k, I_k: k. harmoniğin RMS değerleri, φ_k: aralarındaki faz. Harmonik akımlar (gerilim sinüsse) güç taşımaz ama I_rms’yi, yani kablo ısınmasını ve S’yi büyütür.' },
      { formula: 'pf = P / (V_rms·I_rms) = (I₁/I_rms)·cos φ₁ = [1/√(1 + THD_I²)]·cos φ₁', where: 'İlk çarpan **bozulma faktörü**, ikincisi **kayma (displacement) faktörü**. Saf sinüste ilk çarpan 1’dir ve pf = cos φ olur.' },
      { fig: harmPlot, caption: `Örnek 4’teki akım: temel bileşen ${HX.I1} A (gerilimden ${HX.ph1}° geride) + ${HX.I3} A 3. harmonik + ${fmt(HX.I5, 1)} A 5. harmonik (RMS). Gerilim 40’a bölünerek aynı eksene çizildi. Kesikli çizgi yalnız temel bileşendir; güç yalnız ondan gelir.` },
      { p: 'Ayrım uygulamada önemlidir: kondansatör yalnız kayma faktörünü (cos φ₁) düzeltir. Harmonik kaynaklı düşük pf’yi kondansatörle düzeltemezsin; aktif güç faktörü düzeltme (PFC) devresi ya da harmonik süzgeci gerekir. Belirli güçteki cihazların harmonik akımları IEC 61000-3-2 gibi standartlarla sınırlandırılmıştır. S² = P² + Q₁² + D² biçiminde yazıldığında, harmoniklerden gelen ve ne aktif ne de temel reaktif güç olan kısma **bozulma gücü** D (VA) denir.' },
      { p: '**Karmaşık gücün korunumu.** Bir devredeki bütün elemanların karmaşık güçlerinin toplamı sıfırdır: Σ S_k = 0 (kaynaklarınki verilen güç olarak eksi işaretle). Bu, yalnız KAY ve KGY’ye dayanan **Tellegen teoreminin** bir sonucudur. Aktif ve reaktif güç ayrı ayrı korunur: kaynağın verdiği Q, bobinlerin çektiği Q_L ile kondansatörlerin verdiği Q_C’nin farkına eşittir. Güç üçgenleri bu yüzden vektör gibi toplanabilir; S’nin büyüklükleri (VA) ise genel olarak toplanmaz.' },
      { example: { title: 'Örnek 4: harmonikli yükte gerçek güç faktörü', q: `${HX.V} V’luk saf sinüs şebekeden beslenen bir yük, temel bileşeni ${HX.I1} A (RMS, gerilimden ${HX.ph1}° geride), 3. harmoniği ${HX.I3} A ve 5. harmoniği ${HX.I5} A olan bir akım çekiyor. (a) P, I_rms ve S’yi bul. (b) Gerçek güç faktörünü, kayma ve bozulma faktörlerini ve THD’yi hesapla. (c) Temel bileşenin faz kaymasını tümüyle gideren ideal bir kondansatör pf’yi kaça çıkarır?`, steps: [`(a) Gerilim yalnız 50 Hz içerdiğinden P = V·I₁·cos φ₁ = ${HX.V} · ${HX.I1} · cos ${HX.ph1}° ≈ ${fmt(HX_P, 1)} W. I_rms = √(${HX.I1}² + ${HX.I3}² + ${fmt(HX.I5, 1)}²) ≈ ${fmt(HX_IR, 3)} A; S = V·I_rms ≈ ${fmt(HX_S, 1)} VA.`, `(b) pf = P/S ≈ ${fmt(HX_PF, 4)}. Kayma faktörü cos ${HX.ph1}° ≈ ${fmt(HX_DISP, 4)}; bozulma faktörü I₁/I_rms ≈ ${fmt(HX_DF, 4)}; çarpımları ${fmt(HX_DISP * HX_DF, 4)} = pf. THD_I = √(${HX.I3}² + ${fmt(HX.I5, 1)}²)/${HX.I1} ≈ %${fmt(HX_THD * 100, 1)}.`, `Güç bileşenleri: Q₁ = V·I₁·sin φ₁ ≈ ${fmt(HX_Q1, 1)} VAr, bozulma gücü D = √(S² − P² − Q₁²) ≈ ${fmt(HX_D, 1)} VA.`, `Sağlama: v(t)·i(t) bir periyotta 4000 noktayla ortalanınca P ≈ ${fmt(HX_NUM.P, 1)} W ve I_rms ≈ ${fmt(HX_NUM.I, 3)} A çıkar ⇒ pf ≈ ${fmt(HX_PFnum, 4)}.`, `(c) Kondansatör yalnız temel akımın reaktif bileşenini götürür: I₁ → I₁·cos φ₁ ≈ ${fmt(HX_I1C, 3)} A. Harmonikler değişmez (şebeke gerilimi saf sinüs kabul edildi). Yeni I_rms ≈ ${fmt(HX_IR2, 3)} A ⇒ pf ≈ ${fmt(HX_I1C, 3)}/${fmt(HX_IR2, 3)} ≈ ${fmt(HX_PF2, 3)}.`], result: `pf ≈ ${fmt(HX_PF, 3)} (kayma ${fmt(HX_DISP, 3)} × bozulma ${fmt(HX_DF, 3)}); kondansatörle ancak ${fmt(HX_PF2, 3)}’e çıkar. Harmoniklerin bıraktığı açığı yalnız PFC ya da süzgeç kapatır.`, verify: [HX_PF, HX_PFnum, 1e-4] } },
      { box: 'design', title: 'Atölye hattının yük dengesi', text: 'Bir atölye hattı 230 V, 16 A sigortalı. Bağlanacak yükler: 2 kW rezistanslı ısıtıcı, pf = 0,8 (endüktif) 1,5 kW’lık bir motor ve toplam 600 W’lık bilgisayar ve LED sürücüleri (kayma faktörü ≈ 1, THD_I ≈ %100). **İsterler:** sigorta atmasın (I_rms ≤ 16 A, tercihen %20 payla ≤ 13 A); kablo ısınmasını değerlendir. **İpucu:** her yükün P, Q ve harmonik akımını ayrı yaz; temel bileşenleri fazör olarak, harmonikleri RMS olarak topla. Farklı cihazların harmonik akımları kısmen birbirini götürebilir; en kötü durum için doğrudan topla. Gerekirse yükleri iki hatta bölmeyi ya da motora kondansatör eklemeyi karşılaştır.' },
      { box: 'read', text: 'Alexander–Sadiku, *Fundamentals of Electric Circuits*: AC güç analizi, karmaşık güç ve korunumu. Nilsson–Riedel, *Electric Circuits*: sinüzoidal kararlı halde güç hesapları. Mohan–Undeland–Robbins, *Power Electronics: Converters, Applications, and Design*: şebeke frekanslı doğrultucuların akım harmonikleri ve güç faktörü.' },
    ],
    recap: 'Sinüs olmayan akımda pf = (I₁/I_rms)·cos φ₁ (bozulma × kayma faktörü); harmonikler güç taşımaz ama I_rms’yi büyütür. Karmaşık güç korunur: Σ S = 0.',
    check: [
      { q: 'Bir anahtarlamalı adaptörün akımı gerilimle aynı fazda (cos φ₁ = 1) ama THD_I = %80. Güç faktörü nedir; kondansatör eklemek düzeltir mi?', a: `pf = 1/√(1 + 0,8²) ≈ ${fmt(1 / Math.sqrt(1.64), 3)}. Hayır: kondansatör yalnız temel bileşenin faz kaymasını düzeltir; burada kayma zaten yok. Harmonikler için aktif PFC ya da süzgeç gerekir.` },
      { q: 'Bir devrede kaynak 500 VAr veriyor, bobinler toplam 800 VAr çekiyor. Kondansatörlerin toplam reaktif gücü nedir?', a: 'Karmaşık güç korunur: Q_kaynak = Q_L − Q_C ⇒ Q_C = 800 − 500 = 300 VAr (kondansatörler 300 VAr “üretir”).' },
    ],
  },
  pf: {
    body: [
      { h: 'Derinleşme: harmonik rezonans ve gerilim yükselmesi' },
      { p: 'Kompanzasyon kondansatörü şebekeye bağlandığında yalnız değildir: şebekenin (besleyen trafo ve hattın) endüktansı L_s ile birlikte bir **paralel rezonans devresi** oluşturur. Harmonik akım üreten yükler (sürücüler, doğrultucular) bu devreye harmonik frekansta bir akım kaynağı gibi akım basar. Rezonans frekansı bir harmoniğin yakınındaysa o harmoniğin gerilimi kat kat büyür; kondansatörler aşırı ısınır, sigortaları atar ve diğer cihazlar bozuk gerilimden etkilenir.' },
      { steps: ['Baradan görülen kısa devre gücü S_sc ise şebekenin 50 Hz’deki reaktansı X_s = V²/S_sc’dir.', 'Kondansatör bataryasının 50 Hz’deki reaktansı X_C = V²/Q_C’dir.', 'h. harmonikte bu reaktanslar h·X_s ve X_C/h olur; rezonans koşulu h_r·X_s = X_C/h_r’dir.', 'Çözüm: h_r = √(X_C/X_s) = √(S_sc/Q_C) ve f_r = h_r · 50 Hz.'] },
      { formula: 'h_r = √(S_sc / Q_C)        ΔV/V ≈ Q_C / S_sc', where: 'S_sc: baradaki kısa devre gücü (VA), Q_C: bağlı kondansatör gücü (VAr). İkinci bağıntı, kondansatör bağlanınca bara geriliminin ne kadar yükseldiğinin yaklaşığıdır (ΔV ≈ Q·X_s/V).' },
      { table: { head: ['Q_C (kVAr)', 'h_r', 'f_r', 'ΔV/V', 'Değerlendirme'], rows: HR_ROWS } },
      { p: `S_sc = ${fmt(PFX.Ssc / 1e6, 0)} MVA’lık 400 V bara. 6 darbeli sürücülerin karakteristik harmonikleri 5, 7, 11, 13’tür; h_r bunlardan birine ±0,5 yakınsa batarya ayarsız bağlanmamalıdır. Bataryanın kademeleri devreye girip çıktıkça h_r de değişir.` },
      { p: 'Endüstride buna karşı **ayarlı (detuned) kompanzasyon** kullanılır: her kondansatör kademesine seri bir reaktör bağlanır ve seri LC kolu 5. harmoniğin altında bir frekansa ayarlanır (ör. X_L/X_C = %7 için f = 50/√0,07 ≈ 189 Hz). Kol bu frekansın üstündeki bütün harmoniklerde endüktif davranır; böylece şebeke endüktansıyla paralel rezonans kurulamaz. Reaktör kondansatörün 50 Hz’deki gerilimini yaklaşık 1/(1 − 0,07) ≈ 1,075 kat yükseltir; kondansatörün anma gerilimi buna göre seçilir.' },
      { p: '**Kademeli kompanzasyon.** Yük gün içinde değişir; sabit bir kondansatör hafif yükte aşırı kompanzasyona (kapasitif pf, gerilim yükselmesi) yol açar. Reaktif güç rölesi ölçtüğü cos φ’ye göre kademeleri (ör. 1:2:4 oranlı) kontaktörlerle devreye alır. Kondansatör, boşaltma direnciyle boşalmadan yeniden bağlanırsa ani akım çok büyür; bu yüzden kademeler arasında bekleme süresi bırakılır. Bu dersteki simülasyonda kaynak saf sinüstür ve harmonik üreten yük yoktur; harmonik rezonans burada gözlenmez.' },
      { example: { title: 'Örnek 4: kompanzasyon bataryası ve rezonans kontrolü', q: `${PFX.V} V’luk bir fabrika barasında yük P = ${fmt(PFX.P / 1000, 0)} kW, pf = ${fmt(PFX.pf1, 2)} (endüktif). Baranın kısa devre gücü S_sc = ${fmt(PFX.Ssc / 1e6, 0)} MVA. (a) pf’yi ${fmt(PFX.pf2, 2)}’e çıkarmak için gereken Q_C’yi bul ve ${fmt(PFX.step / 1000, 0)} kVAr’lık kademelerle bataryayı seç. (b) Ulaşılan pf nedir? (c) Şebeke ile batarya hangi harmonikte rezonansa girer, bara gerilimi ne kadar yükselir? (d) Sonuç kabul edilebilir mi?`, steps: [`(a) tan φ₁ = tan(arccos ${fmt(PFX.pf1, 2)}) ≈ ${fmt(PFX_T1, 4)}, tan φ₂ ≈ ${fmt(PFX_T2, 4)}. Q_C = P·(tan φ₁ − tan φ₂) ≈ ${fmt(PFX_QN / 1000, 1)} kVAr ⇒ ${fmt(PFX_QC / PFX.step, 0)} × ${fmt(PFX.step / 1000, 0)} = ${fmt(PFX_QC / 1000, 0)} kVAr seçilir.`, `(b) Kalan reaktif güç P·tan φ₁ − Q_C ≈ ${fmt((PFX.P * PFX_T1 - PFX_QC) / 1000, 1)} kVAr ⇒ pf = P/√(P² + Q²) ≈ ${fmt(PFX_PF, 4)}.`, `(c) h_r = √(S_sc/Q_C) = √(${fmt(PFX.Ssc / 1000, 0)}/${fmt(PFX_QC / 1000, 0)}) ≈ ${fmt(PFX_HR, 3)} ⇒ f_r ≈ ${fmt(PFX_FR, 1)} Hz. Gerilim yükselmesi ΔV/V ≈ ${fmt(PFX_QC / 1000, 0)}/${fmt(PFX.Ssc / 1000, 0)} ≈ %${fmt(PFX_DV * 100, 2)}.`, `Bağımsız sağlama: X_s = V²/S_sc ≈ ${fmt((PFX.V ** 2 / PFX.Ssc) * 1000, 2)} mΩ ⇒ L_s ≈ ${fmt(PFX_LS * 1e6, 1)} µH; Y eşdeğeri faz başına C = Q_C/(ω·V²) ≈ ${fmt(PFX_CC * 1e6, 0)} µF ⇒ f_r = 1/(2π√(L_s·C)) ≈ ${fmt(PFX_FR2, 1)} Hz.`, `(d) Rezonans 5. harmoniğin (250 Hz) çok yakınında: sürücülerin 5. harmonik akımı büyütülür. Batarya %7’lik ayarlı reaktörle kurulmalı ya da kademe birleşimleri h_r’yi 5 ve 7’den uzak tutacak şekilde planlanmalıdır.`], result: `Q_C = ${fmt(PFX_QC / 1000, 0)} kVAr, pf ≈ ${fmt(PFX_PF, 3)}; h_r ≈ ${fmt(PFX_HR, 2)} (≈ ${fmt(PFX_FR, 0)} Hz), ΔV ≈ %${fmt(PFX_DV * 100, 1)}. Ayarsız batarya bu barada tehlikelidir.`, verify: [PFX_FR, PFX_FR2, 1e-9] } },
      { box: 'design', title: 'Otomatik kompanzasyon panosu', text: 'Gün içinde 80–400 kW arasında değişen, pf’si 0,72–0,80 olan bir tesis için otomatik kompanzasyon panosu tasarla (400 V, S_sc = 8 MVA, tesiste 6 darbeli sürücüler var). **İsterler:** her yük düzeyinde pf 0,95–1 arasında kalsın, kapasitif tarafa geçmesin; 5. ve 7. harmonikte rezonans olmasın. **İpucu:** en büyük ve en küçük yük için gereken Q_C’yi bul; kademe oranlarını (ör. 1:2:4) en küçük adım en küçük yükün ihtiyacından küçük kalacak şekilde seç. Her kademe birleşimi için h_r’yi hesapla ve neden ayarlı (%7) reaktör kullanman gerektiğini göster; reaktörün kondansatör gerilimini artırdığını da hesaba kat.' },
      { box: 'read', text: 'Alexander–Sadiku, *Fundamentals of Electric Circuits*: güç faktörü düzeltme. Glover–Sarma–Overbye, *Power System Analysis and Design*: reaktif güç, kompanzasyon ve gerilim kontrolü. Arrillaga–Watson, *Power System Harmonics*: harmonik kaynakları, rezonans ve süzgeçler.' },
    ],
    recap: 'Kondansatör ile şebeke endüktansı h_r = √(S_sc/Q_C) harmoniğinde rezonansa girer; bara gerilimi ≈ Q_C/S_sc oranında yükselir. Çözüm: ayarlı reaktör ve kademeli batarya.',
    check: [
      { q: 'S_sc = 10 MVA olan bir baraya 400 kVAr kondansatör bağlanıyor. Rezonans hangi harmonikte?', a: `h_r = √(10 000/400) = ${fmt(Math.sqrt(10000 / 400), 0)}: tam 5. harmonikte (250 Hz). Bu batarya ayarlı reaktörsüz bağlanmamalıdır.` },
      { q: 'Ayarlı (detuned) reaktör rezonansı nasıl önler?', a: 'Kondansatöre seri bağlanan reaktör kolu 5. harmoniğin altındaki bir frekansa (≈ 189 Hz) ayarlar; bu frekansın üstünde kol endüktif olur ve şebeke endüktansıyla paralel rezonans kuracak kapasitif davranış ortadan kalkar.' },
    ],
  },
  trafo: {
    body: [
      { h: 'Derinleşme: gerçek trafonun eşdeğer devresi' },
      { p: 'İdeal trafonun dört varsayımı vardır: sargılar dirençsizdir, bütün akı iki sargıyı da sarar (kaçak yok), çekirdeğin geçirgenliği sonsuzdur (mıknatıslanma akımı sıfır) ve çekirdekte kayıp yoktur. Her varsayım eşdeğer devrede bir elemana dönüşür:' },
      { list: ['**R₁, R₂:** sargı (bakır) dirençleri; kayıp I²R, yükle karesel artar.', '**X_l1, X_l2:** kaçak reaktanslar; yalnız bir sargıyı saran akıdan gelir ve yük altında gerilim düşümüne yol açar.', '**X_m:** mıknatıslanma reaktansı; yüksüz çalışmada bile çekilen, gerilimden 90° geride mıknatıslanma akımını temsil eder.', '**R_c:** çekirdek (demir) kaybı: histerezis ve girdap akımları. Gerilime ve frekansa bağlıdır, yüke neredeyse bağlı değildir.'] },
      { p: 'Sekonder elemanları primere 1/n² ile yansıtılır (n = N₂/N₁: R₂′ = R₂/n², X_l2′ = X_l2/n²). X_m ve R_c seri elemanlardan çok büyük olduğundan girişe taşınabilir; buna **yaklaşık eşdeğer devre** denir ve seri kollar R_eq = R₁ + R₂′, X_eq = X_l1 + X_l2′ olarak birleşir.' },
      { p: '**Deneylerle parametreler.** *Açık devre deneyi:* bir sargı (genellikle AG) anma geriliminde, diğeri boş. Akım küçüktür, seri elemanlardaki kayıp ihmal edilir; ölçülen güç çekirdek kaybıdır ve R_c, X_m buradan bulunur. *Kısa devre deneyi:* bir sargı kısa devre edilir, diğerine anma akımını geçirecek kadar düşük bir gerilim (anmanın birkaç yüzdesi) uygulanır. Akı küçük olduğundan demir kaybı ihmal edilir; ölçülen güç bakır kaybıdır.' },
      { formula: 'Kısa devre:  R_eq = P_sc/I_sc²,   Z_eq = V_sc/I_sc,   X_eq = √(Z_eq² − R_eq²)\nRegülasyon:  ΔV ≈ I·(R_eq·cos φ + X_eq·sin φ)   (endüktif yük)\nVerim:  η = x·S·pf / (x·S·pf + P_demir + x²·P_bakır,anma)', where: 'x: yük oranı I/I_anma. η’nın en büyük olduğu yük x = √(P_demir/P_bakır,anma), yani bakır kaybının demir kaybına eşit olduğu noktadır.' },
      { fig: effPlot, caption: `Örnek 4’teki trafonun verimi (P_demir = ${TRX.Poc} W, P_bakır,anma = ${TRX.Psc} W). Tepe x ≈ ${fmt(TRX_XMAX, 2)}’de; pf düşünce aynı akımda çıkış gücü azalır, kayıplar değişmez, verim düşer.` },
      { p: 'Mıknatıslanma endüktansı aslında doğrusal değildir: çekirdek anma geriliminin biraz üstünde doymaya başlar ve mıknatıslanma akımı tepeli, harmonikli bir biçim alır. Trafo, gerilimin sıfırdan geçtiği anda enerjilenirse akı anma tepesinin iki katına (kalıcı akıyla daha da fazlasına) çıkmaya çalışır; çekirdek derin doyuma girer ve anma akımının birkaç katı **ani mıknatıslanma akımı** (inrush) çekilir. Simülatördeki trafoda kaçak endüktans, çekirdek kaybı ve doyma modellenmez (2 H doğrusal mıknatıslanma endüktansı ve sargı dirençleri vardır).' },
      { example: { title: 'Örnek 4: deneylerden eşdeğer devre, regülasyon ve verim', q: `${fmt(TRX.S / 1000, 1)} kVA, ${TRX.V1}/${TRX.V2} V bir trafoda iki deney yapılıyor. Açık devre (AG tarafı): ${TRX.Voc} V, ${fmt(TRX.Ioc, 1)} A, ${TRX.Poc} W. Kısa devre (YG tarafı, AG kısa): ${TRX.Vsc} V, ${TRX.Isc} A, ${TRX.Psc} W. (a) Yaklaşık eşdeğer devrenin parametrelerini bul (R_eq, X_eq YG tarafına; R_c, X_m AG tarafına göre). (b) Tam yükte, pf = ${fmt(TRX.pf, 1)} endüktif yükte gerilim regülasyonunu yaklaşık formülle ve fazörlerle hesapla. (c) Tam yük verimini ve verimin en yüksek olduğu yük oranını bul.`, steps: [`Anma akımı (YG): I = S/V₁ = ${TRX.S}/${TRX.V1} = ${fmt(TRX_I, 0)} A: kısa devre deneyi tam anma akımında yapılmış.`, `(a) Kısa devre: R_eq = ${TRX.Psc}/${TRX.Isc}² = ${fmt(TRX_REQ, 2)} Ω, Z_eq = ${TRX.Vsc}/${TRX.Isc} = ${fmt(TRX_ZEQ, 2)} Ω, X_eq = √(${fmt(TRX_ZEQ, 2)}² − ${fmt(TRX_REQ, 2)}²) ≈ ${fmt(TRX_XEQ, 3)} Ω.`, `Açık devre: R_c = V²/P = ${TRX.Voc}²/${TRX.Poc} ≈ ${fmt(TRX_RC, 1)} Ω. Görünür güç ${fmt(TRX.Voc * TRX.Ioc, 1)} VA ⇒ Q = √(${fmt(TRX.Voc * TRX.Ioc, 1)}² − ${TRX.Poc}²) ≈ ${fmt(TRX_QOC, 1)} VAr ⇒ X_m = V²/Q ≈ ${fmt(TRX_XM, 1)} Ω (YG tarafına taşımak için (230/115)² = 4 ile çarpılır).`, `(b) Yaklaşık: ΔV ≈ ${fmt(TRX_I, 0)}·(${fmt(TRX_REQ, 2)}·${fmt(TRX.pf, 1)} + ${fmt(TRX_XEQ, 3)}·${fmt(TRX_SIN, 1)}) ≈ ${fmt(TRX_DVA, 2)} V ⇒ regülasyon ≈ %${fmt((100 * TRX_DVA) / TRX.V1, 2)}.`, `Fazörlerle: V₂′ = ${TRX.V1}∠0° alınır, I = ${fmt(TRX_I, 0)}∠${sf(-deg(Math.acos(TRX.pf)), 2)}° A. V₁ = V₂′ + I·(R_eq + jX_eq) ≈ ${cfmt(TRX_VS, 2)} V, |V₁| ≈ ${fmt(cabs(TRX_VS), 2)} V ⇒ ΔV ≈ ${fmt(TRX_DVE, 2)} V. Yaklaşık formülün hatası %${fmt((100 * Math.abs(TRX_DVE - TRX_DVA)) / TRX_DVE, 2)}.`, `(c) Tam yük: P_çıkış = ${TRX.S}·${fmt(TRX.pf, 1)} = ${fmt(TRX.S * TRX.pf, 0)} W, kayıplar ${TRX.Poc} + ${TRX.Psc} = ${TRX.Poc + TRX.Psc} W ⇒ η ≈ %${fmt(100 * trxEta(1, TRX.pf), 2)}. En yüksek verim x = √(${TRX.Poc}/${TRX.Psc}) ≈ ${fmt(TRX_XMAX, 3)} yükte: η_max ≈ %${fmt(100 * trxEta(TRX_XMAX, TRX.pf), 2)} (pf = ${fmt(TRX.pf, 1)}).`], result: `R_eq = ${fmt(TRX_REQ, 2)} Ω, X_eq ≈ ${fmt(TRX_XEQ, 2)} Ω, R_c ≈ ${fmt(TRX_RC, 0)} Ω, X_m ≈ ${fmt(TRX_XM, 0)} Ω; regülasyon ≈ %${fmt((100 * TRX_DVE) / TRX.V1, 1)}; η_tam ≈ %${fmt(100 * trxEta(1, TRX.pf), 1)}, en yüksek verim ≈ %${fmt(TRX_XMAX * 100, 0)} yükte.`, verify: [TRX_DVA, TRX_DVE, 0.01] } },
      { box: 'design', title: 'Dağıtım trafosu seçimi', text: 'Bir site için 250 kVA’lık dağıtım trafosu seçiyorsun; ortalama pf 0,9. Yük günün 6 saati %90, 10 saati %40, 8 saati %10. Üreticinin iki seçeneği var: A) P_demir = 0,40 kW, P_bakır,anma = 3,2 kW; B) amorf çekirdekli, P_demir = 0,15 kW, P_bakır,anma = 3,6 kW, %20 daha pahalı. **İsterler:** yıllık kayıp enerjisini (kWh) ve maliyetini karşılaştır; fiyat farkının kaç yılda geri döndüğünü bul. **İpucu:** demir kaybı 24 saat sürer, bakır kaybı x² ile ölçeklenir. “Tüm gün verimi” = günlük çıkış enerjisi / (çıkış + kayıp enerjisi). Elektrik ve trafo fiyatlarını kendin varsay ve varsayımlarını açıkça yaz.' },
      { box: 'read', text: 'Chapman, *Electric Machinery Fundamentals*: transformatörler, eşdeğer devre, açık ve kısa devre deneyleri, regülasyon ve verim. Fitzgerald–Kingsley–Umans, *Electric Machinery*: manyetik devreler ve transformatörler. Alexander–Sadiku, *Fundamentals of Electric Circuits*: manyetik kuplajlı devreler ve ideal trafo.' },
    ],
    recap: 'Gerçek trafo: seri R_eq + jX_eq, paralel R_c ‖ X_m; açık devre deneyi demir, kısa devre deneyi bakır kaybını verir. ΔV ≈ I(R cos φ + X sin φ); verim, bakır kaybı demir kaybına eşitken en yüksektir.',
    check: [
      { q: 'Açık devre deneyi neden demir kaybını, kısa devre deneyi neden bakır kaybını verir?', a: 'Açık devrede akım çok küçüktür (yalnız mıknatıslanma akımı), I²R ihmal edilir; çekirdek anma akısında çalıştığı için ölçülen güç demir kaybıdır. Kısa devrede anma akımı akar ama uygulanan gerilim anmanın birkaç yüzdesidir; akı ve ona bağlı demir kaybı ihmal edilir, ölçülen güç bakır kaybıdır.' },
      { q: 'P_demir = 50 W, P_bakır,anma = 200 W olan bir trafonun verimi hangi yük oranında en yüksektir?', a: `x = √(50/200) = ${fmt(Math.sqrt(50 / 200), 1)}: yarım yükte; bu noktada bakır kaybı da 50 W’tır.` },
    ],
  },
};

export const THEORY = {
  'l16-fazor': [
      { h: 'Neden önemli?' },
      { p: 'Prizdeki gerilim, hoparlör kablosundaki sinyal, radyo anteni: hepsinde akım ve gerilim sinüs gibi salınır. Devrede yalnız direnç varken Ohm yasası yeter. Kondansatör ya da bobin girince akımın tepesi ile gerilimin tepesi aynı anda gelmez ve her seferinde diferansiyel denklem çözmek gerekir. Mühendisler bunun yerine **fazör** kısayolunu kullanır: devreyi yine V = I · Z ile çözersin, yalnız sayılar karmaşıktır.' },
      { box: 'life', text: 'Hoparlörün üzerindeki “8 Ω” bir **empedans** değeridir, sabit bir direnç değil: frekansa göre değişir. Hoparlör filtreleri (crossover) bu derste kuracağın RC hesabının biraz genişletilmiş hâliyle tasarlanır.' },
      { h: 'Fazör' },
      { p: 'Doğrusal bir devre tek frekanslı sinüsle sürülürse kararlı halde **tüm** akım ve gerilimler aynı frekansta sinüs olur; yalnızca genlik ve faz değişir. Bu yüzden v(t) = V_m·cos(ωt + θ) yerine yalnızca karmaşık sayı **V = V_m∠θ** (fazör) yazılır. Türev jω ile çarpmaya dönüşür, diferansiyel denklemler karmaşık cebire iner.' },
      { p: '**Neden işe yarar?** Euler formülü e^(jx) = cos x + j·sin x sayesinde v(t) = Re{V_m·e^(jθ)·e^(jωt)} yazılır. e^(jωt) çarpanı devredeki her terimde ortaktır, bu yüzden düşürülür; geriye genliği ve başlangıç açısını taşıyan V = V_m·e^(jθ) kalır. Benzetme: dönme dolaptaki bir kabinin yere düşen gölgesi. Kabin çemberde sabit hızla döner (fazör), gölgesi ileri geri salınır (sinüs). Benzetmenin bozulduğu yer: fazör yalnız **tek frekanslı** ve **kararlı halde** geçerlidir. Anahtarın kapandığı andaki geçici olayı ya da diyot gibi doğrusal olmayan bir parçayı fazörle çözemezsin.' },
      { h: 'Empedans formüllerinin türetilmesi' },
      {
        steps: [
          'Direnç: v = R·i her an geçerlidir. Fazörde V = R·I olur, açı farkı yoktur.',
          'Bobin: v = L·di/dt. i = Re{I·e^(jωt)} ise di/dt = Re{jω·I·e^(jωt)}, yani V = jωL·I. Z_L = jωL; j ile çarpmak +90° döndürmek demektir, gerilim akımdan 90° öndedir.',
          'Kondansatör: i = C·dv/dt aynı yolla I = jωC·V verir. Z_C = V/I = 1/(jωC) = −j/(ωC); akım gerilimden 90° öndedir.',
          'Seri elemanlarda aynı akım geçer, fazör gerilimler toplanır (Kirchhoff gerilim yasası): Z_toplam = Z₁ + Z₂ + … Paralelde admitanslar (Y = 1/Z) toplanır.',
          'Seri RC: Z = R − j/(ωC) = R − jX_C. Büyüklük Pisagor’dan |Z| = √(R² + X_C²), açı θ = arctan(−X_C/R) çıkar. **Reaktans** X, empedansın sanal kısmıdır ve ohm birimindedir.',
        ],
      },
      { table: { head: ['Eleman', 'Empedans Z', 'Akım–gerilim faz ilişkisi'], rows: [['Direnç', 'R', 'Aynı fazda'], ['Bobin', 'jωL', 'Gerilim akımdan 90° önde (ELI)'], ['Kondansatör', '1/(jωC) = −j/(ωC)', 'Akım gerilimden 90° önde (ICE)']] } },
      { formula: 'Seri RC:  Z = R − j·X_C,   |Z| = √(R² + X_C²),   θ = −arctan(X_C / R)', where: 'X_C = 1/(ωC). θ negatiftir: akım gerilimden |θ| = arctan(X_C/R) kadar öndedir.' },
      { fig: sketch(`${ARROW_DEF}${sym.arrow(60, 120, 330, 120, '')}${sym.text(330, 138, 'Re')}${sym.arrow(60, 160, 60, 20, '')}${sym.text(48, 24, 'Im', 'sk-t', 'end')}<path class="sk-a" d="M60 120 L230 120" marker-end="url(#ar)"/>${sym.text(145, 112, 'V_R (akımla aynı fazda)', 'sk-al')}<path class="sk-a" d="M230 120 L230 165" marker-end="url(#ar)"/>${sym.text(238, 150, '−jX_C·I', 'sk-al', 'start')}<path class="sk-a" d="M60 120 L230 165" marker-end="url(#ar)"/>${sym.text(120, 160, 'V (kaynak)', 'sk-al')}`, 380, 180), caption: 'Seri RC fazör diyagramı: kaynak gerilimi, V_R’den θ kadar geride; yani akım kaynak geriliminden öndedir.' },
      { p: 'Uygulamadaki devrede f = 100 Hz, C = 1 µF ve R_toplam = 1050 Ω. Önce X_C = 1/(2πfC)’yi, sonra faz farkının büyüklüğü |θ| = arctan(X_C / R)’yi bulacaksın; yukarıdaki örnekler aynı yolu izler.' },
      { fig: FIG11_CIRC, caption: 'Uygulama devresi. Jeneratörün 50 Ω iç direnci de seri R’ye eklenir; CH2, akımla aynı fazdaki v_R’yi gösterir.' },
      { fig: FIG11_TIME, caption: 'Aynı devrenin zaman ekseninde görüntüsü (100 Hz). Turuncu eğri (akım) maviden önce tepe yapar: kapasitif devrede akım öndedir.' },
      { box: 'tip', text: 'Osiloskopta faz farkı: iki dalganın aynı yöndeki sıfır geçişleri arasındaki süre Δt ölçülür, φ = 360° · Δt / T. Akımı görmek için direnç gerilimine bakılır (v_R = R·i).' },
      { h: 'Çözümlü örnekler' },
      {
        example: {
          title: 'Örnek 1: Seri RL empedansı',
          q: 'R = 100 Ω direnç ile L = 20 mH bobin seri bağlı, f = 1 kHz. Empedansı karmaşık ve kutupsal biçimde yaz.',
          given: ['R = 100 Ω', 'L = 20 mH', 'f = 1 kHz'],
          steps: [`ω = 2π·1000 ≈ ${fmt(2 * Math.PI * 1000, 0)} rad/s.`, `X_L = ωL = ${fmt(2 * Math.PI * 1000, 0)} · 0,02 ≈ ${fmt(E11_XL, 1)} Ω.`, `Z = ${cfmt(E11_Z)} Ω.`, `|Z| = √(100² + ${fmt(E11_XL, 1)}²) ≈ ${fmt(cabs(E11_Z), 1)} Ω, θ = arctan(${fmt(E11_XL, 1)}/100) ≈ ${fmt(carg(E11_Z), 1)}°.`],
          result: `Z ≈ ${pfmt(E11_Z)} Ω. Açı pozitif: endüktif devre, akım gerilimden geride.`,
          verify: [cabs(E11_Z), Math.sqrt(100 ** 2 + (2 * Math.PI * 1000 * 0.02) ** 2), 1e-9],
        },
      },
      {
        example: {
          title: 'Örnek 2: Fazörleri toplamak',
          q: 'Seri bağlı iki elemanın gerilimleri v₁ = 10·cos(ωt + 30°) V ve v₂ = 5·cos(ωt − 60°) V. Toplam gerilimin genliği ve açısı nedir?',
          steps: [`V₁ = 10∠30° = ${cfmt(E12_V1, 2)} V.`, `V₂ = 5∠−60° = ${cfmt(E12_V2, 2)} V.`, `Topla: V = ${cfmt(E12_S, 2)} V.`, `Kutupsala çevir: |V| ≈ ${fmt(cabs(E12_S), 2)} V, açı ≈ ${sf(carg(E12_S), 1)}°.`],
          result: `v(t) ≈ ${fmt(cabs(E12_S), 2)}·cos(ωt + ${sf(carg(E12_S), 1)}°) V. Genlikler düz toplansaydı 15 V çıkardı; iki fazör 90° farklı olduğu için sonuç √(10² + 5²)’dir.`,
          verify: [cabs(E12_S), Math.hypot(10, 5), 1e-9],
        },
      },
      {
        example: {
          title: 'Örnek 3: Uygulama devresi 200 Hz’de',
          q: 'Uygulamadaki devrede (5 V tepe, R_toplam = 1050 Ω, C = 1 µF) jeneratörü 200 Hz’e alırsan akımın faz açısı ve multimetredeki V_R ne olur?',
          given: ['V_m = 5 V', 'R_toplam = 1050 Ω', 'C = 1 µF', 'f = 200 Hz'],
          steps: [`X_C = 1/(2π·200·10⁻⁶) ≈ ${fmt(-E13_Z.im, 1)} Ω.`, `Z = ${cfmt(E13_Z)} Ω = ${pfmt(E13_Z)} Ω.`, `RMS kaynak 5/√2 ≈ ${fmt(5 / Math.SQRT2, 3)} V alınırsa I = V/Z ≈ ${fmt(cabs(E13_I) * 1000, 3)} mA ∠${sf(carg(E13_I), 1)}° (RMS).`, `V_R = 1000 Ω · I ≈ ${fmt(E13_VR, 2)} V (RMS).`],
          result: `Akım ≈ ${fmt(carg(E13_I), 1)}° önde, V_R ≈ ${fmt(E13_VR, 2)} V. Frekans arttıkça X_C küçülür: açı azalır, V_R büyür. Simülatörde bu ayarla yaklaşık 2,69 V okunur.`,
          verify: [E13_VR, 2.69, 0.01],
        },
      },
      { h: 'Sık yapılan hatalar ve gerçek dünya' },
      { box: 'mistake', title: 'Genlikleri düz toplamak', text: 'Seri RC’de V_R = 3 V ve V_C = 4 V ölçtüysen kaynak 7 V değil 5 V’tur. Gerilimler fazördür; aralarındaki açıyı hesaba katmadan toplayamazsın.' },
      { box: 'mistake', title: 'Tepe ile RMS’yi karıştırmak', text: 'Jeneratörde ayarladığın genlik tepe değerdir, multimetre ise RMS gösterir. Bir hesapta ikisini karıştırırsan sonuç √2 kat şaşar. Bir de hesap makinesinin derece/radyan kipini kontrol et.' },
      { box: 'mistake', title: 'İç direnci unutmak', text: 'Jeneratörün 50 Ω çıkış direnci seri R’ye eklenir. 1 kΩ’un yanında küçüktür ama açıda yaklaşık bir derecelik fark yaratır.' },
      { box: 'note', title: 'Simülatör neyi modeller?', text: 'Jeneratör ideal bir sinüs kaynağı ve ona seri 50 Ω olarak modellenir. Kondansatör ideal: kaçak akımı ve seri kayıp direnci (ESR) modellenmez. Multimetrenin AC kademesi son yaklaşık 100 ms’lik pencerede gerçek RMS hesaplar; ucuz gerçek multimetrelerin çoğu yalnız sinüste doğru okur ve frekans aralığı sınırlıdır. Her kablo 1 mΩ’dur, burada ihmal edilebilir.' },
      ...DEEP16.fazor.body,
      { box: 'note', title: 'j neden 90° döndürür?', text: 'j ile çarpmak fazörün açısına 90° ekler. Türev almak da sinüsü çeyrek periyot öne kaydırır: d/dt cos ωt = −ω·sin ωt = ω·cos(ωt + 90°). Bu yüzden fazör dünyasında d/dt yerine jω yazılır. Bobinde v = L·di/dt olduğundan V = jωL·I: gerilim akımdan 90° öndedir. Kondansatörde i = C·dv/dt olduğundan V = I/(jωC) = −j·I/(ωC): gerilim akımdan 90° geridedir.' },
      { box: 'tip', title: 'Fazörün büyüklüğü: tepe mi, RMS mi?', text: 'Bu bölümde fazör tepe genlikle (V_m∠θ) yazıldı; güç hesaplarında ve derinleşme örneklerinde ise RMS fazör (V_m/√2 ∠θ) kullanılır. Bütün fazörler aynı √2 ile ölçeklendiği için empedans, kazanç ve faz açısı ikisinde de aynı çıkar. Fark yalnız güçtedir: tepe fazörlerle S = ½·V·I*, RMS fazörlerle S = V·I*. Hesabın başında hangi kuralı kullandığını not et.' },
      { recap: ['Tek frekanslı kararlı halde sinüs, karmaşık bir fazörle (genlik ve açı) temsil edilir.', 'Zamanda türev, fazörde jω ile çarpmadır; Z_L = jωL, Z_C = 1/(jωC) buradan gelir.', 'Empedanslar seri toplanır, admitanslar paralel toplanır; Ohm yasası karmaşık sayılarla aynen geçerlidir.', 'Seri RC’de akım öndedir; açı θ = arctan(X_C/R) ile bulunur, frekans arttıkça küçülür.', 'Fazör gerilimler vektör gibi toplanır; ölçü aletleri RMS gösterir.', DEEP16.fazor.recap] },
      {
        check: [
          { q: 'Frekansı iki katına çıkarırsan X_C ve X_L nasıl değişir?', a: 'X_C = 1/(ωC) yarıya iner, X_L = ωL iki katına çıkar. İkisi frekansa ters yönde bağlıdır.' },
          { q: 'DC’de (f = 0) kondansatör ve bobin nasıl davranır?', a: 'X_C → ∞, kondansatör açık devredir; X_L = 0, bobin (sargı direnci dışında) kısa devredir.' },
          { q: `Osiloskopta f = 100 Hz için iki sinüs arasında Δt = 1 ms ölçtün. Faz farkı kaç derece?`, a: `φ = 360° · Δt / T = 360° · 0,001 · 100 = ${fmt(360 * 0.001 * 100, 0)}°.` },
          { q: 'Fazör yöntemi anahtar kapandıktan sonraki ilk milisaniyeleri açıklar mı?', a: 'Hayır. Fazör yalnız kararlı halde geçerlidir; geçici olay için diferansiyel denklem ya da zaman alanı simülasyonu gerekir.' },
        ...DEEP16.fazor.check,
        ],
      },
    ],
  'l16-rezonans': [
      { h: 'Neden önemli?' },
      { p: 'Eski bir radyonun ayar düğmesini çevirdiğinde bir kondansatörün değerini değiştirirsin. Antene aynı anda onlarca istasyon gelir; alıcıdaki LC devresi yalnız birinin frekansında “açılır”, ötekileri bastırır. Aynı olay istenmeden de olur: şebekedeki kompanzasyon kondansatörleri bir harmonikle rezonansa girerse aşırı gerilim ve akım oluşur, kondansatörler ısınıp arızalanır.' },
      { h: 'Seri rezonans' },
      { formula: 'Z = R + j(ωL − 1/ωC)   →   X_L = X_C  ⇔  ω₀ = 1/√(LC)', where: 'Rezonansta empedans saf dirençtir ve en küçüktür; akım en büyüktür, gerilim ile akım aynı fazdadır.' },
      { p: '**Türetme.** Seri RLC’de akımın büyüklüğü |I| = V / √(R² + (ωL − 1/ωC)²). Pay sabittir; payda, sanal kısım sıfır olduğunda en küçüktür: ωL = 1/(ωC) ⇒ ω² = 1/(LC) ⇒ ω₀ = 1/√(LC), f₀ = ω₀/(2π). f₀’ın altında kondansatörün reaktansı baskındır (devre kapasitif, akım önde); üstünde bobinin reaktansı baskındır (devre endüktif, akım geride). f₀ tam geçiş noktasıdır.' },
      { p: 'Benzetme: salıncaktaki çocuğu kendi doğal salınım hızında itersen her itiş enerji biriktirir. Bobin ile kondansatör de enerjiyi her yarım periyotta birbirine aktarır; kaynak yalnız dirençte ısıya dönen kısmı yerine koyar. Benzetmenin bozulduğu yer: salıncağın periyodu büyük açılarda değişir, RLC ise doğrusaldır; genlik ne olursa olsun f₀ aynı kalır.' },
      { fig: FIG21_CIRC, caption: 'Uygulama devresi. R_toplam’a direnç, jeneratörün 50 Ω’u ve bobinin 1 Ω sargı direnci girer.' },
      { fig: FIG21_Z, caption: 'Uygulama devresinin empedansı. X_L doğru gibi artar, X_C hiperbol gibi azalır; kesiştikleri frekansta |Z| en küçük değerine, R_toplam’a iner.' },
      { h: 'Q faktörü ve bant genişliği' },
      { formula: 'Q = ω₀L / R = (1/R)·√(L/C)      BW = f₀ / Q      f₁,₂ ≈ f₀ ∓ BW/2', where: 'BW: akımın en büyük değerin 1/√2’sine düştüğü iki frekans arası (−3 dB bant genişliği). f₀ ∓ BW/2 yalnız Q büyükken iyi bir yaklaşımdır.' },
      {
        steps: [
          'Yarım güç noktasında akım I_max/√2’dir; bu |Z| = √2·R, yani |ωL − 1/(ωC)| = R demektir.',
          'Her iki tarafı ω/L ile çarp: ω² ∓ (R/L)·ω − ω₀² = 0.',
          'Pozitif kökler: ω₁,₂ = ∓R/(2L) + √((R/2L)² + ω₀²).',
          'Fark: ω₂ − ω₁ = R/L. Q = ω₀L/R ile BW = (ω₂ − ω₁)/(2π) = f₀/Q çıkar. Bu sonuç seri RLC için yaklaşık değil, **tamdır**.',
          'Çarpım: ω₁·ω₂ = ω₀². Yani f₀, f₁ ile f₂’nin aritmetik değil **geometrik** ortasıdır; tepe logaritmik eksende simetriktir.',
        ],
      },
      { p: `Q’nun enerji tanımı: Q = 2π · (depolanan en büyük enerji) / (bir periyotta kaybolan enerji). Q = 100 olan bir devrede bir periyotta kaybolan enerjinin depolanan enerjiye oranı yalnız yaklaşık %${fmt((2 * Math.PI) / 100 * 100, 1)} olur. Q’yu yükselten şey bu yüzden **kaybı azaltmaktır**: daha kalın sargı teli, daha küçük seri direnç.` },
      { fig: plot({ series: [1, 3, 8].map((q) => ({ pts: Array.from({ length: 161 }, (_, i) => { const u = 10 ** (-1 + i / 80); return [Math.log10(u), 1 / Math.sqrt(1 + q * q * (u - 1 / u) ** 2)]; }), label: `Q = ${q}` })), x0: -1, x1: 1, y0: 0, y1: 1.05, xlabel: 'log₁₀ (f / f₀)', ylabel: 'I / I_max', hlines: [{ y: 0.707, label: '1/√2' }], vlines: [{ x: 0, label: 'f₀' }] }), caption: 'Normalize akım eğrisi: Q büyüdükçe tepe sivrileşir, bant daralır (seçicilik artar).' },
      { h: 'Gerilim büyümesi' },
      { p: 'Rezonansta bobin ve kondansatör gerilimleri birbirini götürür ama **ayrı ayrı** Q × V_kaynak kadardır. Q = 50 olan bir devrede 1 V’luk kaynak kondansatör üzerinde 50 V üretir: radyo alıcılarında seçicilik bu sayede elde edilir; güç sistemlerinde ise tehlikeli aşırı gerilimlere yol açabilir.' },
      { p: `**Türetme.** Rezonansta I = V/R, dolayısıyla V_C = I·X_C = V/(ω₀CR) = Q·V; aynı yolla V_L = I·ω₀L = Q·V. Bir ayrıntı: Q küçükken V_C’nin tepesi f₀’ın biraz altına kayar, ω = ω₀·√(1 − 1/(2Q²)) noktasında oluşur. Q = 2 için bu kayma yaklaşık %${fmt(VC_SHIFT, 1)} kadardır; Q büyüdükçe yok olur.` },
      { box: 'tip', text: 'Paralel LC’de durum tersidir: rezonansta empedans **en büyüktür** (ideal durumda sonsuz) ve kaynaktan çekilen akım en küçüktür. Bu yapı “tank devresi” olarak osilatörlerde kullanılır.' },
      { table: { head: ['Özellik', 'Seri RLC', 'Paralel RLC'], rows: [['Rezonansta empedans', 'En küçük (= R)', 'En büyük (ideal LC’de ∞)'], ['Kaynak akımı', 'En büyük', 'En küçük'], ['Q kat büyüyen', 'V_L = V_C = Q·V', 'I_L = I_C = Q·I'], ['f₀ altında davranış', 'Kapasitif', 'Endüktif'], ['Tipik kullanım', 'Seçici filtre, ayar devresi', 'Osilatör tankı, tuzak filtre']] } },
      { h: 'Çözümlü örnekler' },
      {
        example: {
          title: 'Örnek 1: f₀, Q ve bant genişliği',
          q: 'Seri RLC: L = 10 mH, C = 100 nF, R = 20 Ω. Rezonans frekansını, Q’yu ve bant genişliğini bul.',
          given: ['L = 10 mH', 'C = 100 nF', 'R = 20 Ω'],
          steps: [`LC = 0,01 · 10⁻⁷ = 10⁻⁹ s²; f₀ = 1/(2π·√10⁻⁹) ≈ ${fmt(E21.f0, 0)} Hz.`, `√(L/C) = √(10⁵) ≈ ${fmt(Math.sqrt(E21.L / E21.C), 1)} Ω; Q = ${fmt(Math.sqrt(E21.L / E21.C), 1)} / 20 ≈ ${fmt(E21.Q, 2)}.`, `BW = f₀/Q ≈ ${fmt(E21.BW, 0)} Hz.`],
          result: `f₀ ≈ ${fmt(E21.f0, 0)} Hz, Q ≈ ${fmt(E21.Q, 1)}, BW ≈ ${fmt(E21.BW, 0)} Hz. Kaynak 1 V ise rezonansta kondansatörde ≈ ${fmt(E21.Q, 1)} V vardır.`,
          verify: [E21.f0, 1 / (2 * Math.PI * Math.sqrt(1e-9)), 1e-9],
        },
      },
      {
        example: {
          title: 'Örnek 2: Uygulamadaki L ve C, R = 220 Ω ile',
          q: 'Uygulamadaki L = 100 mH (1 Ω) ve C = 1 µF’ı koru, direnci 220 Ω yap (jeneratörün 50 Ω’u da var). Yarım güç frekansları f₁ ve f₂’yi tam formülle bul, yaklaşık formülle karşılaştır.',
          given: ['L = 100 mH', 'C = 1 µF', `R_toplam = 220 + 50 + 1 = ${E22.R} Ω`],
          steps: [`ω₀ = 1/√(LC) ≈ ${fmt(W02, 1)} rad/s; R/(2L) = ${E22.R}/0,2 = ${fmt(E22.a, 0)} s⁻¹.`, `√(${fmt(E22.a, 0)}² + ${fmt(W02, 1)}²) ≈ ${fmt(Math.sqrt(E22.a ** 2 + W02 ** 2), 1)} rad/s.`, `ω₁ ≈ ${fmt(E22.w1, 1)}, ω₂ ≈ ${fmt(E22.w2, 1)} rad/s → f₁ ≈ ${fmt(E22.f1, 1)} Hz, f₂ ≈ ${fmt(E22.f2, 1)} Hz.`, `BW = f₂ − f₁ ≈ ${fmt(E22.f2 - E22.f1, 1)} Hz; Q = √(L/C)/R ≈ ${fmt(E22.Q, 3)} ve f₀/Q aynı sonucu verir.`, `Yaklaşık formül f₀ ∓ BW/2 ise ${fmt(F02 - (E22.f2 - E22.f1) / 2, 0)} Hz ve ${fmt(F02 + (E22.f2 - E22.f1) / 2, 0)} Hz verir: Q bu kadar küçükken belirgin şekilde yanılır.`],
          result: `f₁ ≈ ${fmt(E22.f1, 0)} Hz, f₂ ≈ ${fmt(E22.f2, 0)} Hz. f₁·f₂ = f₀² sağlanır; tepe doğrusal eksende sağa doğru yayvandır.`,
          verify: [E22.f2 - E22.f1, F02 / E22.Q, 1e-9],
        },
      },
      {
        example: {
          title: 'Örnek 3: Radyo alıcısının seçiciliği',
          q: 'Bir alıcı 1 MHz istasyonuna L = 100 µH bobin ve R = 5 Ω seri kayıpla ayarlanıyor. Gereken C, Q ve 10 kHz yukarıdaki komşu istasyonun akımı tepeye göre ne kadar bastırılır?',
          given: ['f₀ = 1 MHz', 'L = 100 µH', 'R = 5 Ω', 'f = 1,01 MHz'],
          steps: [`C = 1/(ω₀²·L) ≈ ${fmt(E23.C * 1e12, 1)} pF.`, `Q = ω₀L/R = ${fmt(E23.w0 * E23.L, 1)}/5 ≈ ${fmt(E23.Q, 1)}; BW ≈ ${fmt(E23.f0 / E23.Q / 1000, 2)} kHz.`, `Normalize akım: I/I_max = 1/√(1 + Q²(u − 1/u)²), u = f/f₀ = 1,01 → u − 1/u ≈ ${fmt(E23.u - 1 / E23.u, 4)}.`, `Q·(u − 1/u) ≈ ${fmt(E23.Q * (E23.u - 1 / E23.u), 2)} → I/I_max ≈ ${fmt(E23.g, 3)}.`],
          result: `Komşu istasyonun akımı tepedekinin yaklaşık %${fmt(E23.g * 100, 0)} düzeyine iner (≈ ${sf(20 * Math.log10(E23.g), 1)} dB). Daha iyi seçicilik için ya Q artırılır ya da birden çok ayarlı katman kullanılır.`,
          verify: [E23.g, E23.gz, 1e-9],
        },
      },
      { h: 'Sık yapılan hatalar ve gerçek dünya' },
      { box: 'mistake', title: 'ω₀ ile f₀’ı karıştırmak', text: '1/√(LC) açısal frekanstır (rad/s). Hertz için 2π’ye bölmeyi unutursan sonuç 6,28 kat büyük çıkar.' },
      { box: 'mistake', title: 'Yalnız görünen direnci almak', text: 'Q ve bant genişliğinde devredeki **bütün** seri dirençler sayılır: jeneratörün çıkış direnci ve bobinin sargı direnci dahil. Bu yüzden gerçek Q, hesapta yalnız R’yi kullandığından küçüktür.' },
      { box: 'warn', text: 'Rezonanstaki gerilim büyümesi kaynak gerilimini Q kat aşabilir. Kondansatörün dayanma gerilimini kaynağa göre değil, Q·V tepe değerine göre seç. Şebekeye bağlı bir LC devresinde bu yüzlerce volt demektir; bu tür deneyleri yalnız simülatörde ya da düşük gerilimli jeneratörle yap.' },
      { box: 'note', title: 'Simülatör neyi modeller?', text: 'Bobin ideal endüktans ile seri sargı direnci olarak modellenir; çekirdek kaybı, doyma ve sargılar arası kapasite modellenmez. Gerçek bir bobinin bu kapasite yüzünden kendi rezonansı vardır ve bundan yüksek frekansta bobin gibi davranmaz. Kondansatör de idealdir. Bu yüzden simülatördeki Q, aynı değerli gerçek parçalarla kuracağın devreden biraz yüksek çıkabilir.' },
      ...DEEP16.rezonans.body,
      { box: 'tip', title: 'f₀’ı hassas ölçmek', text: 'Rezonans eğrisinin tepesi düzdür: f₀’ın %1 yakınında akım binde birler mertebesinde değişir, genlik tepesini gözle bulmak zordur. Kaynak gerilimi ile R üzerindeki gerilim arasındaki faz ise f₀’da sıfırdan geçer ve tam orada en dik değişir. Osiloskopta iki kanalın sıfır geçişlerinin çakıştığı (ya da XY modunda elipsin doğruya dönüştüğü) frekansı aramak çok daha hassastır.' },
      { recap: ['Seri RLC’de X_L = X_C olduğunda ω₀ = 1/√(LC); empedans R’ye iner, akım en büyük olur.', 'f₀ altında devre kapasitif, üstünde endüktiftir.', 'Q = ω₀L/R = (1/R)√(L/C); BW = f₀/Q seri RLC için tamdır, f₀ ise f₁ ile f₂’nin geometrik ortasıdır.', 'Rezonansta V_L = V_C = Q·V: kaynak geriliminden çok büyük olabilir.', 'Paralel rezonansta empedans en büyük, kaynak akımı en küçüktür.', DEEP16.rezonans.recap] },
      {
        check: [
          { q: 'L’yi 4 katına çıkarırsan f₀ ne olur?', a: 'f₀ ∝ 1/√L olduğu için yarıya iner.' },
          { q: 'Seri direnci iki katına çıkarırsan f₀, Q ve BW nasıl değişir?', a: 'f₀ değişmez (R’ye bağlı değil); Q yarıya iner, BW iki katına çıkar.' },
          { q: 'Bir seri rezonans devresinde f₁ = 400 Hz, f₂ = 900 Hz ölçüldü. f₀ kaç Hz?', a: `Geometrik orta: √(400 · 900) = ${fmt(Math.sqrt(400 * 900), 0)} Hz. Aritmetik ortalama (650 Hz) yanlış olur.` },
          { q: 'Kaynak 10 V RMS, Q = 30. Kondansatör 250 V dayanımlı olabilir mi?', a: `Hayır. V_C ≈ 30 · 10 = 300 V RMS, tepe değeri ≈ ${fmt(300 * Math.SQRT2, 0)} V; dayanma geriliminin çok üstünde.` },
          { q: 'Rezonans frekansının altında seri RLC’de akım gerilime göre önde mi geride mi?', a: 'Önde: X_C > X_L olduğu için devre kapasitif davranır.' },
        ...DEEP16.rezonans.check,
        ],
      },
    ],
  'l16-guc': [
      { h: 'Neden önemli?' },
      { p: 'Bir fabrikanın elektrik faturasında iki ayrı satır görürsün: aktif enerji (kWh) ve reaktif enerji (kVArh). Motorlar, trafolar ve balastlar şebekeden iş yapmayan ama hattı dolduran bir akım da çeker. Bunu anlamak için gücü üç parçaya ayırırız: ısıya ya da mekanik işe dönüşen **aktif** güç, kaynakla yük arasında gidip gelen **reaktif** güç ve hattın taşımak zorunda olduğu **görünür** güç.' },
      { h: 'Anlık ve ortalama güç' },
      { p: 'v(t) = √2·V·cos ωt, i(t) = √2·I·cos(ωt − φ) için anlık güç p(t) = V·I·cos φ + V·I·cos(2ωt − φ). İkinci terimin ortalaması sıfırdır; enerji kaynakla bobin/kondansatör arasında **gidip gelir**. Ortalama değer **aktif güçtür**.' },
      {
        steps: [
          'p(t) = v(t)·i(t) = 2VI·cos ωt·cos(ωt − φ).',
          'cos a·cos b = ½[cos(a − b) + cos(a + b)] özdeşliğiyle: p(t) = VI·cos φ + VI·cos(2ωt − φ).',
          'İkinci terim 2ω frekansında salınır; bir periyot boyunca ortalaması sıfırdır. Geriye P = VI·cos φ kalır.',
          'cos(2ωt − φ) açılırsa p(t) = VI·cos φ·(1 + cos 2ωt) + VI·sin φ·sin 2ωt. İlk parça hiç negatif olmaz: dirence giden enerjidir. İkincinin ortalaması sıfır, genliği VI·sin φ’dir: **reaktif güç Q bu gidip gelen salınımın genliğidir**.',
        ],
      },
      { fig: FIG31_P, caption: 'φ = 60° için v, i ve p = v·i (birim değerler). p’nin negatif olduğu aralıklarda yük, depoladığı enerjiyi kaynağa geri verir; ortalaması VI·cos 60° = 0,5’tir.' },
      { formula: 'P = V·I·cos φ  [W]      Q = V·I·sin φ  [VAr]      S = V·I = √(P² + Q²)  [VA]      pf = cos φ = P / S', where: 'V, I: RMS değerler. φ: gerilim ile akım arasındaki açı = empedansın açısı.' },
      { h: 'Karmaşık güç ve güç üçgeni' },
      { p: 'Fazörlerle V = V∠θ_v, I = I∠θ_i (RMS) yazılır ve **karmaşık güç** S = V·I* tanımlanır; I* akımın eşleniğidir (açısı ters işaretli). Böylece S = VI∠(θ_v − θ_i) = VI·cos φ + j·VI·sin φ = P + jQ. Eşlenik alınmasaydı açılar toplanırdı ve sonuç fiziksel bir şey anlatmazdı. V = Z·I koyarsan S = |I|²·Z = I²R + j·I²X bulunur: aktif güç yalnız dirençlerde, reaktif güç yalnız reaktanslarda oluşur.' },
      { fig: triangle, caption: 'Güç üçgeni. Karmaşık güç S = V·I* = P + jQ. Endüktif yükte Q > 0 (akım geride).' },
      { table: { head: ['Yük', 'φ', 'Q', 'Güç faktörü'], rows: [['Saf direnç', '0°', '0', '1'], ['R + L (motor, trafo)', '0° … 90°', '> 0 (çeker)', 'geri (endüktif)'], ['R + C', '−90° … 0°', '< 0 (üretir)', 'ileri (kapasitif)'], ['Saf L ya da saf C', '±90°', '±V·I', '0']] } },
      { p: `Uygulamadaki devrede R_toplam ≈ ${fmt(RT3, 1)} Ω (yük 10 Ω + sargı 0,5 Ω + kaynak 0,2 Ω) ve X_L = 2π·50·0,05 ≈ ${fmt(XL3, 1)} Ω. |Z|’yi, akımı ve güç faktörünü bu iki sayıdan adımlarda sen bulacaksın.` },
      { box: 'tip', text: 'Elektrik sayacı (aktif) kWh’i sayar ama hatlar ve trafolar **görünür akımı** taşımak zorundadır. Bu yüzden sanayide düşük güç faktörü cezalandırılır (reaktif enerji bedeli).' },
      { h: 'Çözümlü örnekler' },
      {
        example: {
          title: 'Örnek 1: Ölçümden güç faktörü',
          q: 'Bir motor 230 V’ta 6,5 A (RMS) çekiyor, wattmetre 1200 W gösteriyor. Görünür gücü, güç faktörünü ve reaktif gücü bul.',
          given: ['V = 230 V', 'I = 6,5 A', 'P = 1200 W'],
          steps: [`S = V·I = 230 · 6,5 = ${fmt(E31.S, 0)} VA.`, `pf = P/S = 1200/${fmt(E31.S, 0)} ≈ ${fmt(E31.pf, 3)}; φ ≈ ${fmt(deg(Math.acos(E31.pf)), 1)}°.`, `Q = √(S² − P²) = √(${fmt(E31.S, 0)}² − 1200²) ≈ ${fmt(E31.Q, 0)} VAr.`],
          result: `S ≈ ${fmt(E31.S, 0)} VA, pf ≈ ${fmt(E31.pf, 2)} (endüktif), Q ≈ ${fmt(E31.Q, 0)} VAr.`,
          verify: [Math.hypot(E31.P, E31.Q), E31.S, 1e-9],
        },
      },
      {
        example: {
          title: 'Örnek 2: Karmaşık güç S = V·I*',
          q: '120 V (RMS, açı 0°) kaynağa Z = 8 + j6 Ω yük bağlı. Akım fazörünü ve karmaşık gücü bul; P’yi I²R ile karşılaştır.',
          given: ['V = 120∠0° V', 'Z = 8 + j6 Ω'],
          steps: [`|Z| = 10 Ω, açı ≈ ${fmt(carg(E32_Z), 2)}°. I = V/Z = ${pfmt(E32_I, 1, 2)} A = ${cfmt(E32_I, 1)} A.`, `I* = ${cfmt(conj(E32_I), 1)} A.`, `S = V·I* = 120 · (${cfmt(conj(E32_I), 1)}) = ${cfmt(E32_S, 0)} VA.`, `Kontrol: I²R = ${fmt(cabs(E32_I), 0)}² · 8 = ${fmt(cabs(E32_I) ** 2 * 8, 0)} W, I²X = ${fmt(cabs(E32_I) ** 2 * 6, 0)} VAr.`],
          result: `P = ${fmt(E32_S.re, 0)} W, Q = ${fmt(E32_S.im, 0)} VAr, S = ${fmt(cabs(E32_S), 0)} VA, pf = 0,8 geri.`,
          verify: [E32_S.re, cabs(E32_I) ** 2 * 8, 1e-9],
        },
      },
      {
        example: {
          title: 'Örnek 3: Uygulama devresi 60 Hz’de',
          q: 'Uygulamadaki AC kaynağı 60 Hz’e alırsan (12 V; R = 10 Ω, L = 50 mH, sargı 0,5 Ω, kaynak 0,2 Ω) akım, yükün aktif ve reaktif gücü ile güç faktörü ne olur?',
          given: ['V = 12 V', `R_toplam = ${fmt(RT3, 1)} Ω`, 'L = 50 mH', 'f = 60 Hz'],
          steps: [`X_L = 2π·60·0,05 ≈ ${fmt(E33_Z.im, 2)} Ω; Z = ${cfmt(E33_Z, 2)} Ω, |Z| ≈ ${fmt(cabs(E33_Z), 2)} Ω.`, `I = 12/|Z| ≈ ${fmt(E33_I * 1000, 0)} mA.`, `Yükün aktif gücü P = I²·10,5 ≈ ${fmt(E33_I ** 2 * 10.5, 2)} W; reaktif güç Q = I²·X_L ≈ ${fmt(E33_I ** 2 * E33_Z.im, 2)} VAr.`, `pf = R_toplam/|Z| ≈ ${fmt(RT3 / cabs(E33_Z), 3)}.`],
          result: `Frekans arttıkça X_L büyür: akım ve aktif güç azalır, güç faktörü kötüleşir. Simülatör bu ayarda V_R ≈ 5,50 V gösterir, yani I ≈ 550 mA: hesapla %1 içinde uyuşur.`,
          verify: [E33_I * 10, 5.5, 0.01],
        },
      },
      { h: 'Sık yapılan hatalar ve güvenlik' },
      { box: 'mistake', text: 'P = V·I yazmak yalnızca saf dirençte (cos φ = 1) doğrudur. Motor gibi endüktif yüklerde V·I, görünür güçtür.' },
      { box: 'mistake', title: 'Güçleri düz toplamak', text: 'S = P + Q değildir; S² = P² + Q². Birden fazla yükün P’leri kendi arasında, Q’ları (işaretleriyle) kendi arasında toplanır, S en son hesaplanır.' },
      { box: 'mistake', title: 'Tepe değerle yazmak', text: 'Tepe değerlerle P = ½·V_m·I_m·cos φ’dir. RMS kullanınca ½ kaybolur. Formülde hangi değeri kullandığını karıştırma.' },
      { box: 'warn', text: 'Simülatördeki AC kaynağın 230 V seçeneği gerçekte öldürücüdür. Şebeke gücünü sıradan bir osiloskopla ölçmeye kalkma: osiloskobun GND ucu priz toprağına bağlıdır, onu L’ye bağlamak doğrudan kısa devredir; N bile her zaman toprak potansiyelinde değildir. Gerçek ölçümde yalıtımlı diferansiyel prob ya da güç analizörü kullanılır. Bu dersteki 12 V, güvenli bir trafo çıkışını temsil eder.' },
      { box: 'note', title: 'Simülatör neyi modeller?', text: 'AC kaynak ideal sinüs ve seri 0,2 Ω iç dirençtir; gerçek şebekede harmonikler ve gerilim dalgalanması olur. Bobin ideal endüktans ile seri sargı direncidir: demir kaybı modellenmez, ısınan yalnız sargı direncidir. Adaptör ya da LED sürücü gibi doğrusal olmayan yükler sinüs olmayan akım çeker; o zaman pf = P/S yine geçerlidir ama cos φ’ye eşit olmaz.' },
      ...DEEP16.guc.body,
      { box: 'mistake', title: 'Eşleniği unutmak', text: 'Karmaşık gücü S = V·I diye yazarsan açılar toplanır: V = 10∠0°, I = 2∠−30° için V·I = 20∠−30° çıkar ve endüktif yük kapasitif (Q negatif) görünür. Doğrusu S = V·I* = 20∠+30° ≈ 17,3 + j10 VA’dır: P ≈ 17,3 W, Q = 10 VAr (endüktif).' },
      { recap: ['Anlık güç p = v·i, 2ω frekansında salınır; ortalaması aktif güç P = VI cos φ’dir.', 'Reaktif güç Q = VI sin φ, kaynakla yük arasında gidip gelen enerjinin genliğidir.', 'Karmaşık güç S = V·I* = P + jQ = I²Z; |S| = VI görünür güçtür.', 'pf = P/S; endüktif yükte Q > 0 ve akım geride, kapasitif yükte Q < 0.', 'Hat ve trafo, aktif değil görünür akımı taşır.', DEEP16.guc.recap] },
      {
        check: [
          { q: 'Bir yükün P = 600 W, Q = 800 VAr. S ve güç faktörü?', a: 'S = √(600² + 800²) = 1000 VA; pf = 600/1000 = 0,6 (Q > 0 olduğu için endüktif).' },
          { q: 'Anlık güç neden şebeke frekansının iki katında salınır?', a: 'İki sinüsün çarpımı, cos a·cos b özdeşliğiyle sabit bir terim ile 2ω frekanslı bir terime ayrılır.' },
          { q: 'Aynı P’yi pf = 0,5 ile çeken yük, pf = 1 olana göre hattan kaç kat akım çeker? Hat kaybı?', a: 'I = P/(V·pf) olduğu için 2 kat akım; kayıp I²R ile 4 kat.' },
          { q: 'Saf dirençte p(t) hiç negatif olur mu?', a: 'Hayır. φ = 0 iken p = VI(1 + cos 2ωt) ≥ 0: enerji hep kaynaktan dirence akar.' },
        ...DEEP16.guc.check,
        ],
      },
    ],
  'l16-pf': [
      { h: 'Neden önemli?' },
      { p: `Bir atölyedeki motorlar pf = 0,7 ile çalışıyorsa hatlar ve trafo, aynı işi pf = 1 ile yapan bir tesise göre yaklaşık %${fmt((1 / 0.7 - 1) * 100, 0)} fazla akım taşır. Bu fazla akım kabloları ısıtır (kayıp akımın karesiyle artar), trafonun kapasitesini doldurur ve dağıtım şirketi tarafından reaktif enerji bedeli olarak faturaya yansır. Çözüm şaşırtıcı derecede basittir: yükün yanına bir kondansatör bankası koymak.` },
      { h: 'Fikir' },
      { p: 'Endüktif yük Q_L kadar reaktif güç çeker. Yüke **paralel** bir kondansatör −Q_C üretir. Q_C = Q_L olursa kaynak yalnızca aktif güç P’yi sağlar: akımı en küçük olur. Yükün kendi akımı ve gücü değişmez.' },
      { p: 'Benzetme: bobin ile kondansatör, enerjiyi her yarım periyotta birbirine veren iki komşu gibidir. Kondansatör yokken bobin her seferinde enerjiyi uzaktaki santralden “ödünç” alır ve hat bu gidip gelen akımı taşır. Kondansatör yanına konunca alışveriş komşular arasında kalır. Benzetme şurada bozulur: alışveriş yalnız tek frekansta tam dengelenir; yük ya da frekans değişirse denge bozulur.' },
      { h: 'Formülün türetilmesi' },
      {
        steps: [
          'Yükün admitansı Y = 1/(R + jX_L) = R/(R² + X_L²) − j·X_L/(R² + X_L²) = G − jB. G aktif (iletkenlik), B reaktif (endüktif süseptans) kısımdır.',
          'Yükün akımı I_yük = V·(G − jB); paralel kondansatörün akımı I_C = jωC·V, gerilimden 90° önde, yani bobinin reaktif akımına tam ters yönde.',
          'Kaynak akımı I_kaynak = I_yük + I_C = V·[G + j(ωC − B)], büyüklüğü V·√(G² + (ωC − B)²).',
          'Bu ifade ωC = B olduğunda en küçüktür ve V·G’ye iner: kaynak yalnız aktif akımı taşır. C büyütülmeye devam edilirse (ωC − B) yeniden büyür, akım yeniden artar.',
          'Güç diliyle: Q_L = V²·B, Q_C = V²·ωC. Hedef Q₂ = P·tan φ₂ için Q_C = Q_L − Q₂ = P(tan φ₁ − tan φ₂), buradan C = Q_C/(ωV²).',
        ],
      },
      { formula: 'Q_C = P · (tan φ₁ − tan φ₂)      C = Q_C / (ω · V²)', where: 'φ₁: düzeltme öncesi, φ₂: hedef açı. pf = 1 için tan φ₂ = 0.' },
      { fig: FIG41_PH, caption: 'Akım fazörleri (V referans). Yükün akımı φ₁ kadar geride; kondansatör akımı yukarı doğru eklenir ve sanal kısmı sıfırlarsa kaynak akımı V ile aynı fazda ve en kısa olur.' },
      { formula: 'Admitansla:  Y_yük = 1/(R + jX_L) = G − jB   →   ω·C = B', where: `Uygulamada R = 20,5 Ω, X_L ≈ ${fmt(XL4, 1)} Ω. Önce B = X_L / (R² + X_L²)’yi, sonra C = B / ω’yı hesapla.` },
      { table: { head: ['Büyüklük', 'Düzeltme öncesi', 'pf = 1'], rows: [['Güç faktörü', 'R / |Z_yük| (< 1)', '1,000'], ['Kaynak akımı', 'V / |Z_yük|', 'V·G (en küçük)'], ['Reaktif güç', 'yükün Q’su', 'kondansatör karşılar'], ['Aktif güç', 'aynı', 'aynı']] } },
      { fig: FIG41_I, caption: 'Uygulama devresinde kaynak akımının C_pf’ye göre değişimi (1 Ω şönt ve 0,2 Ω kaynak direnci dahil). Eğri dibe indikten sonra yeniden yükselir.' },
      { box: 'tip', text: 'Gereğinden büyük kondansatör (aşırı kompanzasyon) pf’yi kapasitif tarafa geçirir ve akım yeniden artar. Sanayide kademeli otomatik kompanzasyon panoları kullanılır.' },
      { h: 'Çözümlü örnekler' },
      {
        example: {
          title: 'Örnek 1: Atölye kompanzasyonu',
          q: 'Tek fazlı 230 V, 50 Hz bir atölye P = 15 kW’ı pf = 0,7 (endüktif) ile çekiyor. pf’yi 0,95’e çıkarmak için gereken kondansatör ve hat akımının değişimi nedir?',
          given: ['P = 15 kW', 'pf₁ = 0,7', 'pf₂ = 0,95', 'V = 230 V'],
          steps: [`tan φ₁ = tan(arccos 0,7) ≈ ${fmt(E41.t1, 4)}; tan φ₂ = tan(arccos 0,95) ≈ ${fmt(E41.t2, 4)}.`, `Q_C = 15 000 · (${fmt(E41.t1, 4)} − ${fmt(E41.t2, 4)}) ≈ ${fmt(E41.QC / 1000, 2)} kVAr.`, `C = Q_C/(ωV²) = ${fmt(E41.QC, 0)} / (314,16 · 230²) ≈ ${fmt(E41.C * 1e6, 0)} µF.`, `Hat akımı: önce P/(V·pf₁) ≈ ${fmt(E41.I1, 1)} A, sonra P/(V·pf₂) ≈ ${fmt(E41.I2, 1)} A.`],
          result: `≈ ${fmt(E41.C * 1e6, 0)} µF (≈ ${fmt(E41.QC / 1000, 1)} kVAr) ile hat akımı ${fmt(E41.I1, 0)} A’den ${fmt(E41.I2, 0)} A’e iner; hat kaybı yaklaşık %${fmt((1 - (E41.I2 / E41.I1) ** 2) * 100, 0)} azalır.`,
          verify: [E41.P * E41.t1 - W * E41.C * E41.V ** 2, E41.P * E41.t2, 1e-9],
        },
      },
      {
        example: {
          title: 'Örnek 2: Aynı yük 60 Hz şebekede',
          q: 'Uygulamadaki yük (R = 20,5 Ω sargı dahil, L = 100 mH) 60 Hz’lik bir şebekede çalışsaydı pf = 1 için kaç µF gerekirdi? Admitans yöntemini kullan.',
          given: ['R = 20,5 Ω', 'L = 100 mH', 'f = 60 Hz'],
          steps: [`ω = 2π·60 ≈ ${fmt(E42_W, 1)} rad/s, X_L = ωL ≈ ${fmt(E42_XL, 2)} Ω.`, `R² + X_L² ≈ ${fmt(RL4 ** 2 + E42_XL ** 2, 1)} Ω²; B = X_L/(R² + X_L²) ≈ ${fmt(E42_B * 1000, 2)} mS.`, `ωC = B ⇒ C = B/ω ≈ ${fmt(E42_C * 1e6, 1)} µF.`, `Şönt ve kaynak direnciyle birlikte kaynak akımı ${fmt(E42_Is(1e-12) * 1000, 0)} mA’den ≈ ${fmt(E42_Is(E42_C) * 1000, 0)} mA’e iner.`],
          result: `C ≈ ${fmt(E42_C * 1e6, 1)} µF. Burada X_L > R olduğundan X_L büyüyünce B = X_L/(R² + X_L²) **küçülür** (50 Hz’te ≈ 0,0223 S, 60 Hz’te ≈ 0,0205 S); üstelik C = B/ω’daki ω da büyüdüğü için gereken C 50 Hz’e göre belirgin biçimde küçülür. Simülatörde kaynağı 60 Hz yapıp bu değeri denersen akım ≈ 131 mA çıkar.`,
          verify: [E42_Is(E42_C) * 1000, 130.6, 0.02],
        },
      },
      {
        example: {
          title: 'Örnek 3: Hedef pf = 0,95 olsaydı',
          q: 'Uygulama devresinde (12 V, 50 Hz) yük doğrudan 12 V görüyor kabul et. pf = 1 yerine yalnız 0,95 hedeflenseydi kaç µF yeterdi?',
          given: ['V = 12 V', `G ≈ ${fmt(G4 * 1000, 2)} mS`, `B ≈ ${fmt(B4 * 1000, 2)} mS`],
          steps: [`P = V²·G = 144 · ${fmt(G4, 5)} ≈ ${fmt(E43.P, 3)} W; Q_L = V²·B ≈ ${fmt(E43.QL, 3)} VAr.`, `Hedef Q₂ = P·tan(arccos 0,95) ≈ ${fmt(E43.Q2, 3)} VAr.`, `Q_C = Q_L − Q₂ ≈ ${fmt(E43.QC, 3)} VAr; C = Q_C/(ωV²) ≈ ${fmt(E43.C * 1e6, 1)} µF.`, `Kontrol: yeni pf = G/√(G² + (B − ωC)²) ≈ ${fmt(E43.pf, 3)}.`],
          result: `≈ ${fmt(E43.C * 1e6, 1)} µF yeterdi. pf = 1’e göre yaklaşık %${fmt((1 - E43.C / (B4 / W)) * 100, 0)} daha az kondansatör: son yüzdeler pahalıdır, bu yüzden sanayide genellikle 0,95 civarı hedeflenir.`,
          verify: [E43.pf, 0.95, 1e-6],
        },
      },
      { h: 'Sık yapılan hatalar ve güvenlik' },
      { box: 'mistake', title: 'Kondansatörü seri bağlamak', text: 'Seri kondansatör yükün gerilimini ve gücünü değiştirir, hatta bobinle seri rezonans kurup aşırı gerilim üretebilir. Kompanzasyon her zaman yüke **paralel** yapılır.' },
      { box: 'mistake', title: 'Yükün gücünün azaldığını sanmak', text: 'Düzeltme sonrası azalan, kaynaktan ve hattan geçen akımdır. Yükün kendi akımı, P’si ve Q’su aynıdır; değişen, Q’nun nereden karşılandığıdır.' },
      { box: 'mistake', title: 'Tepe gerilimle hesaplamak', text: 'C = Q_C/(ωV²) formülünde V, RMS değerdir. Tepe değeri koyarsan kondansatörü yarı değerde seçersin.' },
      { box: 'warn', text: 'Gerçek kompanzasyon kondansatörleri 230/400 V’a bağlıdır ve anahtar açıldıktan sonra da yüklü kalabilir; bu yüzden üzerlerinde deşarj dirençleri bulunur ve dokunmadan önce beklenir. Kompanzasyon panosuna yalnız yetkili elektrikçi müdahale eder. AC için üretilmiş, kutupsuz ve AC gerilim değeri yazılı kondansatör kullanılır; elektrolitik kondansatör AC’de ısınır ve patlayabilir.' },
      { box: 'note', title: 'Simülatör neyi modeller?', text: 'Kondansatör idealdir: kayıp, ısınma ve yaşlanma modellenmez. Anahtar ideal bir dirençtir; gerçek kompanzasyonda kondansatör devreye girerken oluşan ani akım kontakları aşındırır, bu yüzden özel kontaktörler kullanılır. Simülatörde kontak aşınması ya da ark yoktur.' },
      ...DEEP16.pf.body,
      { box: 'tip', title: 'Kazanç bir sayıyla', text: 'Hat kaybı I²·R_hat’tır ve aynı P için hat akımı I = P/(V·cos φ)’dir. pf 0,7’den 1’e çıkarsa akım 0,7 katına, kayıp 0,7² ≈ 0,49 katına (yaklaşık yarıya) iner. Başka bir bakışla aynı hat ve trafo, aynı akımla 1/0,7 ≈ 1,43 kat, yani yaklaşık %43 daha fazla aktif güç taşıyabilir.' },
      { recap: ['Endüktif yükün reaktif gücü, paralel kondansatörle yerinde karşılanır.', 'Kaynak akımı V·√(G² + (ωC − B)²); en küçük değer ωC = B iken V·G’dir.', 'C = P(tan φ₁ − tan φ₂)/(ωV²), V RMS alınır.', 'Yükün P’si ve kendi akımı değişmez; hat akımı ve I²R kaybı azalır.', 'Aşırı kompanzasyon pf’yi kapasitif yapar ve akımı yeniden artırır; pratikte 0,95 civarı hedeflenir.', DEEP16.pf.recap] },
      {
        check: [
          { q: 'Şebeke gerilimi iki katına çıkarsa aynı Q_C için gereken C nasıl değişir?', a: 'C = Q_C/(ωV²) olduğu için dörtte birine iner.' },
          { q: 'Düzeltmeden sonra yükün üzerindeki akım değişir mi?', a: 'Hayır. Yük aynı gerilimi görür, aynı akımı çeker. Değişen kaynak ve hat akımıdır.' },
          { q: 'Yük tamamen kapalıyken kompanzasyon kondansatörü bağlı kalırsa kaynak ne çeker?', a: 'Yalnız kondansatörün reaktif akımı ωCV: pf ≈ 0 (kapasitif). Otomatik panolar bu yüzden yük azaldıkça kademeleri devreden çıkarır.' },
          { q: 'pf = 1 noktasında kaynak akımı neden tamamen sıfır olmaz?', a: 'Kondansatör yalnız reaktif kısmı (B) dengeler; yükün aktif akımı V·G kaynaktan gelmek zorundadır.' },
        ...DEEP16.pf.check,
        ],
      },
    ],
  'l16-trafo': [
      { h: 'Neden önemli?' },
      { p: 'Şarj cihazındaki küçük trafo, mahalle trafosu ve santral çıkışındaki dev yükseltici trafo aynı yasaya uyar. Enerji uzak mesafeye yüksek gerilimle taşınır, çünkü aynı güç için akım küçülür ve hattaki I²R kaybı akımın karesiyle azalır. Ses tarafında da trafo, yüksek empedanslı bir kaynağı düşük empedanslı bir hoparlöre “uydurur”. Şebekenin kendisi ise üç fazlıdır; evine bu üç fazdan biri gelir.' },
      { h: 'İdeal trafo' },
      { formula: 'V₂ / V₁ = n = N₂ / N₁      I₂ / I₁ = 1 / n      Z_giriş = Z_yük / n²', where: 'Güç korunur: V₁I₁ = V₂I₂. Gerçek trafoda sargı dirençleri, kaçak endüktans ve mıknatıslanma endüktansı (bu modelde 2 H) eklenir.' },
      {
        steps: [
          'Faraday yasası: N sarımlı bir sargıda indüklenen gerilim v = N·dΦ/dt. İdeal trafoda iki sargı aynı manyetik akıyı (Φ) paylaşır.',
          'İki sargının denklemini oranla: dΦ/dt sadeleşir, v₂/v₁ = N₂/N₁ = n.',
          'İdeal çekirdeği mıknatıslamak için akım gerekmez; sargıların manyetomotor kuvvetleri birbirini dengeler: N₁·i₁ = N₂·i₂ ⇒ i₂/i₁ = 1/n. İki sonuç birlikte v₁i₁ = v₂i₂ (güç korunumu) verir.',
          'Primerden görünen empedans: Z_giriş = V₁/I₁ = (V₂/n)/(n·I₂) = (1/n²)·(V₂/I₂) = Z_yük/n².',
        ],
      },
      { p: 'Trafo yalnızca gerilim değiştirmez, **empedansı n² ile ölçekler**. 160 Ω iç dirençli bir kaynaktan 10 Ω’luk yüke en çok gücü aktarmak için yük, primerden 160 Ω görünmelidir: n² = 10/160 → **n = 0,25** (4:1 düşürücü). Lambalı ses yükselteçlerinin çıkış trafoları bunu yapar.' },
      { p: '**Neden R_yük = R_kaynak?** Kaynak V_s ve iç direnç R_s, yük R_L ise P = V_s²·R_L/(R_s + R_L)². R_L’ye göre türev alıp sıfıra eşitlersen (R_s + R_L) − 2R_L = 0 ⇒ R_L = R_s. Bu noktada gücün yarısı kaynağın iç direncinde harcanır: verim %50’dir. Bu yüzden uydurma sinyal ve ses devrelerinde aranır; şebekede amaç verimdir, uydurma yapılmaz.' },
      { fig: FIG51_EQ, caption: 'Simülatördeki trafonun eşdeğer devresi ve uygulamadaki kaynak: primer sargı 0,5 Ω, primerde 2 H mıknatıslanma endüktansı, ideal 1:n trafo, sekonder sargı 0,2 Ω.' },
      { fig: FIG51_P, caption: 'Bu eşdeğer devreyle hesaplanan yük gücü (10 Ω yük). Tepe, n² = R_yük / R_kaynak koşulunun verdiği oranın yakınındadır; sargı dirençleri ve mıknatıslanma akımı yüzünden ideal üst sınıra tam ulaşılmaz.' },
      { h: 'Üç fazlı sistemler' },
      { p: 'Şebeke üç faz taşır: genlikleri eşit, aralarında 120° faz farkı olan üç sinüs. Dengeli yükte nötr akımı sıfırdır; aynı gücü taşımak için tek faza göre daha az iletken gerekir ve motorlar döner alan elde eder.' },
      { p: `**Türetme.** V_a = V∠0°, V_b = V∠−120°, V_c = V∠+120° yaz. Toplam: 1 + (−½ − j√3/2) + (−½ + j√3/2) = 0; dengeli yükte faz akımları da aynı simetriye sahip olduğu için nötr akımı sıfırdır. Hat gerilimi V_ab = V_a − V_b = V·[1 − (−½ − j√3/2)] = V·(3/2 + j√3/2) = √3·V∠30°. Kontrol: |1 − 1∠−120°| ≈ ${fmt(cabs(VAB), 4)} = √3, açı ${fmt(carg(VAB), 0)}°. 230 V faz gerilimi bu yüzden ≈ 400 V hat gerilimi verir.` },
      { fig: FIG52_3F, caption: 'Üç faz gerilim fazörü. Kesikli ok V_ab = V_a − V_b: boyu faz geriliminin √3 katı, açısı V_a’dan 30° ileridedir.' },
      { table: { head: ['Bağlantı', 'Hat gerilimi V_L', 'Hat akımı I_L'], rows: [['Yıldız (Y)', '√3 · V_faz (400 = √3 · 230)', 'I_faz'], ['Üçgen (Δ)', 'V_faz', '√3 · I_faz']] } },
      { formula: 'P_3φ = √3 · V_L · I_L · cos φ = 3 · V_faz · I_faz · cos φ', where: 'Dengeli üç fazlı sistem, faz başına tek fazlı eşdeğerle (bu dersteki gibi) çözülür.' },
      { h: 'Çözümlü örnekler' },
      {
        example: {
          title: 'Örnek 1: Şebeke trafosunun primerden görünüşü',
          q: '230 V / 12 V ideal trafonun sekonderine 4 Ω yük bağlı. Sekonder ve primer akımlarını, primerden görünen direnci bul.',
          given: ['V₁ = 230 V', 'V₂ = 12 V', 'R_yük = 4 Ω'],
          steps: [`n = 12/230 ≈ ${fmt(E51.n, 4)}.`, `I₂ = 12/4 = ${fmt(E51.I2, 0)} A; I₁ = n·I₂ ≈ ${fmt(E51.I1 * 1000, 1)} mA.`, `Z_giriş = 4/n² ≈ ${fmt(E51.Zin, 0)} Ω. Kontrol: 230 V / ${fmt(E51.I1, 4)} A aynı sonucu verir.`],
          result: `Primer yalnız ≈ ${fmt(E51.I1 * 1000, 0)} mA çeker ve 4 Ω’luk yük şebekeden ≈ ${fmt(E51.Zin / 1000, 2)} kΩ gibi görünür. Güç iki tarafta da ${fmt(12 * E51.I2, 0)} W’tır.`,
          verify: [230 / E51.I1, E51.Zin, 1e-9],
        },
      },
      {
        example: {
          title: 'Örnek 2: Aynı kaynak, farklı yük',
          q: 'Uygulamadaki kaynakla (12 V, 40 Ω iç direnç) 10 Ω yerine 160 Ω’luk bir yükü beslemek istiyorsun. Hangi sarım oranı en çok gücü verir? Simülatörün trafo modeli ne kadar güç verir?',
          given: ['V_s = 12 V', 'R_s = 40 Ω', 'R_yük = 160 Ω'],
          steps: [`Z_giriş = R_yük/n² = 40 ⇒ n = √(160/40) = ${fmt(E52.n, 0)}: bu kez yükseltici (1:2) trafo gerekir.`, `İdeal üst sınır: P = V_s²/(4R_s) = 144/160 = ${fmt(E52.Pid, 2)} W.`, `Eşdeğer devreyle (sargı dirençleri, 2 H mıknatıslanma, kaynağın 0,2 Ω’u) hesap: P ≈ ${fmt(E52.Pm, 3)} W.`, `Karşılaştırma: aynı yük 1:1 trafoyla yalnız ≈ ${fmt(E52.P11, 3)} W alır.`],
          result: `n = 2 ile ≈ ${fmt(E52.Pm, 2)} W, yani ideal sınırın %${fmt((E52.Pm / E52.Pid) * 100, 0)}’i. Simülatörde bu ayarla yük gerilimi ≈ 11,8 V okunur (≈ 0,87 W).`,
          verify: [E52.Pm, 0.874, 0.02],
        },
      },
      {
        example: {
          title: 'Örnek 3: Yıldız ve üçgen bağlı yük',
          q: 'Faz başına Z = 30 + j40 Ω olan dengeli bir yük, 400 V hat gerilimli şebekeye önce yıldız (Y), sonra üçgen (Δ) bağlanıyor. Her iki durumda hat akımını ve toplam aktif gücü bul.',
          given: ['V_L = 400 V', 'Z_faz = 30 + j40 Ω'],
          steps: [`|Z| = 50 Ω, cos φ = 30/50 = ${fmt(E53.pf, 1)}.`, `Y: V_faz = 400/√3 ≈ ${fmt(E53.Vf, 1)} V, I_L = I_faz ≈ ${fmt(E53.I, 2)} A, P = 3·I²·R ≈ ${fmt(E53.P, 0)} W.`, `Kontrol: √3·400·${fmt(E53.I, 2)}·0,6 ≈ ${fmt(E53.PL, 0)} W.`, `Δ: her faz 400 V görür, I_faz = 400/50 = ${fmt(E53.Id, 0)} A, I_L = √3·8 ≈ ${fmt(E53.ILd, 2)} A, P = 3·8²·30 = ${fmt(E53.Pd, 0)} W.`],
          result: `Aynı empedanslar üçgende ${fmt(E53.Pd / E53.P, 0)} kat güç çeker. Yıldız-üçgen yol vermenin mantığı budur: motor yıldızda düşük akımla kalkar, sonra üçgene geçer.`,
          verify: [E53.P, E53.PL, 1e-9],
        },
      },
      { h: 'Sık yapılan hatalar ve güvenlik' },
      { box: 'mistake', text: 'Yıldız bağlı yükte hat gerilimini (400 V) faz empedansına uygulamak. Yıldızda her faz empedansı 230 V görür.' },
      { box: 'mistake', title: 'Empedansı n ile ölçeklemek', text: 'Gerilim n ile, akım 1/n ile ölçeklendiği için empedans **n²** ile ölçeklenir. 10:1 trafo yükü 10 değil 100 kat büyük gösterir.' },
      { box: 'mistake', title: 'Trafonun DC’yi de dönüştürdüğünü sanmak', text: 'Faraday yasası akının **değişimine** bağlıdır; sabit akımda dΦ/dt = 0, sekonderde gerilim oluşmaz. Primer DC’de yalnız sargı direnci gibi davranır ve aşırı akım çeker.' },
      { box: 'warn', text: 'Gerçek bir şebeke trafosunun primeri 230 V’tur; sekonder 12 V olsa bile primer bağlantıları ve klemensleri açıkta bırakılmaz, sigortasız kullanılmaz. Üç fazlı tesiste iki faz arasında 400 V vardır ve yalnız yetkili kişiler çalışır. Düşürücü trafoyu ters bağlamak (düşük gerilim sargısını şebekeye) sargıyı yakar ve öteki tarafta tehlikeli gerilim oluşturabilir.' },
      { box: 'note', title: 'Simülatör neyi modeller?', text: 'Trafo; ideal 1:n trafo, 0,5 Ω primer ve 0,2 Ω sekonder sargı direnci, primerde 2 H doğrusal mıknatıslanma endüktansı ve sargılar arasında çok yüksek bir yalıtım direnci olarak modellenir. Çekirdek kaybı, doyma ve kaçak endüktans modellenmez. Bu derste üç fazlı bir kaynak kurulmuyor: üç faz hesapları, gerçek mühendislikte olduğu gibi faz başına tek fazlı eşdeğerle yapılır.' },
      ...DEEP16.trafo.body,
      { box: 'note', title: 'Akıyı yük değil gerilim belirler', text: 'v₁ = N₁·dΦ/dt olduğundan çekirdekteki akının tepe değeri Φ_tepe = V₁,tepe/(ω·N₁)’dir: akıyı primer gerilimi ve frekans belirler. Yük akımı artınca sekonder akımının yarattığı akıyı primer ek bir akım çekerek dengeler; çekirdekteki net akı yükten neredeyse bağımsız kalır. Aynı gerilimde frekans düşerse akı artar: 60 Hz için tasarlanmış bir trafo 50 Hz’te %20 fazla akıyla çalışır ve çekirdek doyuma yaklaşabilir.' },
      { recap: ['İdeal trafo: V₂/V₁ = n, I₂/I₁ = 1/n, güç korunur; bunlar Faraday yasası ve mmk dengesinden gelir.', 'Sekonderdeki empedans primerden Z_yük/n² görünür.', 'Maksimum güç R_yük = R_kaynak iken aktarılır, verim o zaman %50’dir; n = √(R_yük/R_kaynak).', 'Üç faz: 120° aralıklı üç fazör; toplamları sıfır, V_hat = √3·V_faz.', 'P_3φ = √3·V_L·I_L·cos φ; aynı empedans üçgende yıldıza göre 3 kat güç çeker.', DEEP16.trafo.recap] },
      {
        check: [
          { q: 'n = 0,1 olan trafonun sekonder akımı 2 A. Primer akımı kaç?', a: 'I₁ = n·I₂ = 0,1 · 2 = 0,2 A.' },
          { q: 'Uzun iletim hatları neden 154 kV ya da 380 kV gibi yüksek gerilimle çalışır?', a: 'Aynı güç için akım gerilimle ters orantılıdır; hat kaybı I²R olduğundan gerilimi 10 kat artırmak kaybı 100 kat azaltır.' },
          { q: 'Dengeli yıldız yükte nötr iletkeni kopsa ne olur? Dengesizse?', a: 'Dengeli yükte nötr akımı zaten sıfırdır, değişen bir şey olmaz. Dengesiz yükte yıldız noktası kayar, bazı fazlar 230 V’tan fazlasını görür ve cihazlar zarar görebilir.' },
          { q: 'Maksimum güç aktarımı koşulunda verim kaçtır? Şebekede neden istenmez?', a: '%50: gücün yarısı kaynağın iç direncinde ısıya döner. Şebekede amaç gücü en az kayıpla iletmektir.' },
        ...DEEP16.trafo.check,
        ],
      },
    ],
};
