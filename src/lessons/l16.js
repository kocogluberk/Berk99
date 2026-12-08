// Seviye 16 — AC devre analizi ve güç (üniversite)
// Fazör ve empedans, rezonans ve Q, aktif/reaktif/görünür güç, güç faktörü düzeltme, trafo ve üç faz.
import { lab, first, comps, meter, plot, sketch, sym, byLabel, ARROW_DEF } from './kit.js';

const GEN_R = 50;
const fmt = (v, d = 2) => v.toFixed(d).replace('.', ',');
const deg = (r) => (r * 180) / Math.PI;

/**
 * Osiloskop kaydından f frekanslı bileşenin genliği ve fazı (son tam periyotlar üzerinde
 * en küçük kareler / Fourier katsayısı). Dönen faz radyan, sin referanslı.
 */
export function scopeFit(x, scope, ch, f) {
  const buf = x.sim.states.get(scope?.id)?.buf;
  if (!buf || buf.length < 8) return null;
  const T = 1 / f;
  const t1 = buf[buf.length - 1][0];
  const n = Math.floor((t1 - buf[0][0]) / T);
  if (n < 1) return null;
  const t0 = t1 - n * T;
  let a = 0;
  let b = 0;
  let dc = 0;
  for (let i = 1; i < buf.length; i++) {
    const [ta, va] = [buf[i - 1][0], buf[i - 1][ch]];
    const [tb, vb] = [buf[i][0], buf[i][ch]];
    if (ta < t0 || va == null || vb == null) continue;
    const dt = tb - ta;
    const w = 2 * Math.PI * f;
    a += ((va * Math.sin(w * ta) + vb * Math.sin(w * tb)) / 2) * dt;
    b += ((va * Math.cos(w * ta) + vb * Math.cos(w * tb)) / 2) * dt;
    dc += ((va + vb) / 2) * dt;
  }
  const span = n * T;
  a *= 2 / span;
  b *= 2 / span;
  return { amp: Math.hypot(a, b), phase: Math.atan2(b, a), dc: dc / span };
}

/** CH2’nin CH1’e göre faz farkı (derece, CH2 öndeyse pozitif) */
export function phaseDeg(x, scope, f) {
  const p1 = scopeFit(x, scope, 1, f);
  const p2 = scopeFit(x, scope, 2, f);
  if (!p1 || !p2) return null;
  let d = deg(p2.phase - p1.phase);
  while (d > 180) d -= 360;
  while (d < -180) d += 360;
  return d;
}

/** Ortalama güç: CH1 gerilimi × akım (CH2 / R_şönt), son tam periyotlar üzerinde zaman ortalaması */
export function avgPower(x, scope, f, rShunt) {
  const buf = x.sim.states.get(scope?.id)?.buf;
  if (!buf || buf.length < 8) return null;
  const T = 1 / f;
  const t1 = buf[buf.length - 1][0];
  const n = Math.floor((t1 - buf[0][0]) / T);
  if (n < 1) return null;
  const t0 = t1 - n * T;
  let e = 0;
  for (let i = 1; i < buf.length; i++) {
    if (buf[i - 1][0] < t0) continue;
    const pa = buf[i - 1][1] * (buf[i - 1][2] / rShunt);
    const pb = buf[i][1] * (buf[i][2] / rShunt);
    e += ((pa + pb) / 2) * (buf[i][0] - buf[i - 1][0]);
  }
  return e / (n * T);
}

const mm = (x, label) => {
  const m = comps(x, 'multimeter').find((c) => c.label === label);
  return m ? x.sim.result?.comp.get(m.id)?.reading?.value ?? 0 : meter(x, 'vac') ?? 0;
};
const fgen = (x) => first(x, 'funcgen');

// 16.1: R = 1 kΩ (+50 Ω jeneratör), C = 1 µF, f = 100 Hz
const R1 = 1000 + GEN_R;
const XC1 = 1 / (2 * Math.PI * 100 * 1e-6);
const TH1 = deg(Math.atan(XC1 / R1));
// 16.2: R = 100 Ω, L = 100 mH (1 Ω), C = 1 µF
const RT2 = 100 + GEN_R + 1;
const F02 = 1 / (2 * Math.PI * Math.sqrt(0.1 * 1e-6));
const Q2 = Math.sqrt(0.1 / 1e-6) / RT2;
// 16.3: 12 V, 50 Hz, R = 10 Ω, L = 50 mH (+ sargı 0,5 Ω), kaynak iç direnci 0,2 Ω
const XL3 = 2 * Math.PI * 50 * 0.05;
const RT3 = 10 + 0.5 + 0.2;
const Z3 = Math.hypot(RT3, XL3);
const I3 = 12 / Z3;
// 16.4: 12 V, 50 Hz, yük R = 20 Ω + L = 100 mH (sargı 0,5 Ω)
const W = 2 * Math.PI * 50;
const RL4 = 20.5;
const XL4 = W * 0.1;
const B4 = XL4 / (RL4 * RL4 + XL4 * XL4);
const CPF = (B4 / W) * 1e6; // µF
const PF4 = RL4 / Math.hypot(RL4, XL4);

const triangle = sketch(
  `${ARROW_DEF}<path class="sk-s" d="M40 140 H300 V40 Z"/>${sym.text(170, 160, 'P (W): aktif güç')}${sym.text(312, 95, 'Q (VAr)', 'sk-t', 'start')}${sym.text(150, 78, 'S (VA)', 'sk-t', 'end')}${sym.text(85, 132, 'φ', 'sk-p')}`,
  400,
  170,
);

// ------------------------------------------------------------------ konu anlatımı yardımcıları
// Karmaşık sayılar (örneklerdeki tüm sayılar bunlarla üretilir)
const cx = (re, im = 0) => ({ re, im });
const cpol = (m, dg) => cx(m * Math.cos((dg * Math.PI) / 180), m * Math.sin((dg * Math.PI) / 180));
const cadd = (...zs) => zs.reduce((a, b) => cx(a.re + b.re, a.im + b.im), cx(0));
const csub = (a, b) => cx(a.re - b.re, a.im - b.im);
const cmul = (a, b) => cx(a.re * b.re - a.im * b.im, a.re * b.im + a.im * b.re);
const cdiv = (a, b) => {
  const d = b.re * b.re + b.im * b.im;
  return cx((a.re * b.re + a.im * b.im) / d, (a.im * b.re - a.re * b.im) / d);
};
const conj = (a) => cx(a.re, -a.im);
const cabs = (a) => Math.hypot(a.re, a.im);
const carg = (a) => deg(Math.atan2(a.im, a.re));
const cpar = (a, b) => cdiv(cmul(a, b), cadd(a, b));
const ZLw = (w, L) => cx(0, w * L);
const ZCw = (w, C) => cx(0, -1 / (w * C));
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

// 16.2 örnekleri
const W02 = 2 * Math.PI * F02;
const E21 = { L: 0.01, C: 100e-9, R: 20 };
E21.f0 = 1 / (2 * Math.PI * Math.sqrt(E21.L * E21.C));
E21.Q = Math.sqrt(E21.L / E21.C) / E21.R;
E21.BW = E21.f0 / E21.Q;
const E22 = { R: 220 + GEN_R + 1 };
E22.a = E22.R / (2 * 0.1);
E22.w1 = -E22.a + Math.sqrt(E22.a ** 2 + W02 ** 2);
E22.w2 = E22.a + Math.sqrt(E22.a ** 2 + W02 ** 2);
E22.f1 = E22.w1 / (2 * Math.PI);
E22.f2 = E22.w2 / (2 * Math.PI);
E22.Q = Math.sqrt(0.1 / 1e-6) / E22.R;
const E23 = { f0: 1e6, L: 100e-6, R: 5, f: 1.01e6 };
E23.w0 = 2 * Math.PI * E23.f0;
E23.C = 1 / (E23.w0 ** 2 * E23.L);
E23.Q = (E23.w0 * E23.L) / E23.R;
E23.u = E23.f / E23.f0;
E23.g = 1 / Math.sqrt(1 + E23.Q ** 2 * (E23.u - 1 / E23.u) ** 2);
E23.gz = E23.R / cabs(cadd(cx(E23.R), ZLw(2 * Math.PI * E23.f, E23.L), ZCw(2 * Math.PI * E23.f, E23.C)));
const VC_SHIFT = (1 - Math.sqrt(1 - 1 / (2 * 2 * 2))) * 100; // Q = 2 için V_C tepesinin f₀’dan kayması (%)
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

// 16.3 örnekleri
const E31 = { V: 230, I: 6.5, P: 1200 };
E31.S = E31.V * E31.I;
E31.pf = E31.P / E31.S;
E31.Q = Math.sqrt(E31.S ** 2 - E31.P ** 2);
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

// 16.4 örnekleri
const E41 = { P: 15000, pf1: 0.7, pf2: 0.95, V: 230 };
E41.t1 = Math.tan(Math.acos(E41.pf1));
E41.t2 = Math.tan(Math.acos(E41.pf2));
E41.QC = E41.P * (E41.t1 - E41.t2);
E41.C = E41.QC / (W * E41.V ** 2);
E41.I1 = E41.P / (E41.pf1 * E41.V);
E41.I2 = E41.P / (E41.pf2 * E41.V);
const E42_W = 2 * Math.PI * 60;
const E42_XL = E42_W * 0.1;
const E42_B = E42_XL / (RL4 * RL4 + E42_XL * E42_XL);
const E42_C = E42_B / E42_W;
const E42_Is = (C) => 12 / cabs(cadd(cx(1.2), cpar(cx(RL4, E42_XL), ZCw(E42_W, C))));
const G4 = RL4 / (RL4 * RL4 + XL4 * XL4);
const E43 = { P: 144 * G4, QL: 144 * B4 };
E43.Q2 = E43.P * Math.tan(Math.acos(0.95));
E43.QC = E43.QL - E43.Q2;
E43.C = E43.QC / (W * 144);
E43.pf = G4 / Math.hypot(G4, B4 - W * E43.C);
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

// 16.5 örnekleri: trafo modeli = primer 0,5 Ω + primerde 2 H mıknatıslanma + ideal 1:n + sekonder 0,2 Ω
const trafoP = (n, RL, w = W) => {
  const Z2 = cx((RL + 0.2) / (n * n));
  const Zp = cpar(ZLw(w, 2), Z2);
  const Ip = cdiv(cx(12), cadd(cx(40 + 0.2 + 0.5), Zp));
  const Vp = cmul(Ip, Zp);
  const Is = cabs(Vp) * n / (RL + 0.2);
  return Is * Is * RL;
};
const E51 = { n: 12 / 230, RL: 4 };
E51.I2 = 12 / E51.RL;
E51.I1 = E51.n * E51.I2;
E51.Zin = E51.RL / E51.n ** 2;
const E52 = { RL: 160 };
E52.n = Math.sqrt(E52.RL / 40);
E52.Pid = 12 ** 2 / (4 * 40);
E52.Pm = trafoP(E52.n, E52.RL);
E52.P11 = trafoP(1, E52.RL);
const E53 = { VL: 400, Z: cx(30, 40) };
E53.Vf = E53.VL / Math.sqrt(3);
E53.I = E53.Vf / cabs(E53.Z);
E53.P = 3 * E53.I ** 2 * E53.Z.re;
E53.pf = E53.Z.re / cabs(E53.Z);
E53.PL = Math.sqrt(3) * E53.VL * E53.I * E53.pf;
E53.Id = E53.VL / cabs(E53.Z);
E53.ILd = Math.sqrt(3) * E53.Id;
E53.Pd = 3 * E53.Id ** 2 * E53.Z.re;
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

export const L16 = [
  // ------------------------------------------------------------------ 16.1
  {
    id: 'l16-fazor',
    level: 16,
    title: '16.1 Fazör ve empedans',
    tagline: 'Sinüsü döner bir vektörle göster',
    duration: '35 dk',
    parts: ['Sinyal jeneratörü (sinüs)', 'Kondansatör', 'Direnç', 'Osiloskop', 'Multimetre'],
    goals: ['Sinüzoidal kararlı halde fazör gösterimini kullanmak', 'R, L, C empedanslarını karmaşık sayıyla yazmak', 'Akım ile gerilim arasındaki faz farkını osiloskopta ölçmek'],
    theory: [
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
      { formula: 'Seri RC:  Z = R − j·X_C,   |Z| = √(R² + X_C²),   θ = −arctan(X_C / R)', where: 'X_C = 1/(ωC). Akım gerilimden θ kadar öndedir.' },
      { fig: sketch(`${ARROW_DEF}${sym.arrow(60, 120, 330, 120, '')}${sym.text(330, 138, 'Re')}${sym.arrow(60, 160, 60, 20, '')}${sym.text(48, 24, 'Im', 'sk-t', 'end')}<path class="sk-a" d="M60 120 L230 120" marker-end="url(#ar)"/>${sym.text(145, 112, 'V_R (akımla aynı fazda)', 'sk-al')}<path class="sk-a" d="M230 120 L230 165" marker-end="url(#ar)"/>${sym.text(238, 150, '−jX_C·I', 'sk-al', 'start')}<path class="sk-a" d="M60 120 L230 165" marker-end="url(#ar)"/>${sym.text(120, 160, 'V (kaynak)', 'sk-al')}`, 380, 180), caption: 'Seri RC fazör diyagramı: kaynak gerilimi, V_R’den θ kadar geride; yani akım kaynak geriliminden öndedir.' },
      { p: `Bu devrede f = 100 Hz, C = 1 µF → X_C ≈ ${fmt(XC1, 0)} Ω; R_toplam = 1050 Ω → |Z| ≈ ${fmt(Math.hypot(R1, XC1), 0)} Ω, θ ≈ ${fmt(TH1, 1)}°.` },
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
      { recap: ['Tek frekanslı kararlı halde sinüs, karmaşık bir fazörle (genlik ve açı) temsil edilir.', 'Zamanda türev, fazörde jω ile çarpmadır; Z_L = jωL, Z_C = 1/(jωC) buradan gelir.', 'Empedanslar seri toplanır, admitanslar paralel toplanır; Ohm yasası karmaşık sayılarla aynen geçerlidir.', 'Seri RC’de akım öndedir; açı θ = arctan(X_C/R) ile bulunur, frekans arttıkça küçülür.', 'Fazör gerilimler vektör gibi toplanır; ölçü aletleri RMS gösterir.'] },
      {
        check: [
          { q: 'Frekansı iki katına çıkarırsan X_C ve X_L nasıl değişir?', a: 'X_C = 1/(ωC) yarıya iner, X_L = ωL iki katına çıkar. İkisi frekansa ters yönde bağlıdır.' },
          { q: 'DC’de (f = 0) kondansatör ve bobin nasıl davranır?', a: 'X_C → ∞, kondansatör açık devredir; X_L = 0, bobin (sargı direnci dışında) kısa devredir.' },
          { q: `Osiloskopta f = 100 Hz için iki sinüs arasında Δt = 1 ms ölçtün. Faz farkı kaç derece?`, a: `φ = 360° · Δt / T = 360° · 0,001 · 100 = ${fmt(360 * 0.001 * 100, 0)}°.` },
          { q: 'Fazör yöntemi anahtar kapandıktan sonraki ilk milisaniyeleri açıklar mı?', a: 'Hayır. Fazör yalnız kararlı halde geçerlidir; geçici olay için diferansiyel denklem ya da zaman alanı simülasyonu gerekir.' },
        ],
      },
    ],
    setup() {
      const L = lab();
      const g = L.add('funcgen', { waveform: 'sine', freq: 100, amplitude: 5 }, -11, 0, 1);
      const c = L.add('capacitor', { capacitance: 1, kind: 'film' }, -4, -4);
      const r = L.add('resistor', { resistance: 1000 }, 3, 0, 1);
      const sc = L.add('scope', { timeDiv: 0.002, vDiv1: 2, vDiv2: 2 }, 4, 8);
      const m = L.add('multimeter', { mode: 'vac' }, 9, 0);
      c.label = 'C';
      r.label = 'R';
      m.label = 'V_R (RMS)';
      L.wire(L.T(g, 'Çıkış'), L.T(c, 0), 'red');
      L.wire(L.T(c, 1), L.T(r, 0), 'orange');
      L.wire(L.T(r, 1), L.T(g, 'GND'), 'black');
      L.wire(L.T(sc, 'CH1'), L.T(g, 'Çıkış'), 'yellow');
      L.wire(L.T(sc, 'CH2'), L.T(r, 0), 'blue');
      L.wire(L.T(sc, 'GND'), L.T(g, 'GND'), 'black');
      L.wire(L.T(m, 0), L.T(r, 0), 'blue');
      L.wire(L.T(m, 1), L.T(r, 1), 'black');
      L.note('CH1: jeneratör çıkışı · CH2: v_R (akımla aynı fazda)', 0, -8);
      return L.c;
    },
    setupText: '100 Hz, 5 V tepe sinüs → **C = 1 µF** → **R = 1 kΩ**. CH1 jeneratör çıkışını, CH2 direnç gerilimini (akımı) gösteriyor; multimetre V_R’nin RMS değerini ölçüyor.',
    steps: [
      { kind: 'calc', text: 'f = 100 Hz’de X_C = 1/(2πfC) kaç Ω?', unit: 'Ω', answer: XC1, tol: 0.02, why: `1 / (2π · 100 · 10⁻⁶) ≈ ${fmt(XC1, 0)} Ω.` },
      { kind: 'calc', text: 'Akım, kaynak geriliminden kaç **derece** önde? (R_toplam = 1050 Ω)', unit: '°', answer: TH1, tol: 0.03, why: `θ = arctan(X_C / R) = arctan(${fmt(XC1, 0)} / 1050) ≈ ${fmt(TH1, 1)}°.` },
      { kind: 'measure', text: 'Osiloskopta CH2’nin CH1’den önde olduğu faz farkını ölç (derece).', unit: '°', answer: (x) => phaseDeg(x, first(x, 'scope'), fgen(x).props.freq) ?? 0, tol: 0.06, abs: 2, why: 'Δt · 360° / T. CH2 tepesi CH1 tepesinden önce gelir: kapasitif devrede akım öndedir.' },
      { kind: 'measure', text: 'Multimetredeki V_R (RMS) kaç volt?', unit: 'V', answer: (x) => mm(x, 'V_R (RMS)'), tol: 0.03, abs: 0.02, why: `I_rms = (5/√2) / |Z| ≈ ${fmt((5 / Math.SQRT2 / Math.hypot(R1, XC1)) * 1000)} mA → V_R = 1000 · I ≈ ${fmt(((5 / Math.SQRT2) * 1000) / Math.hypot(R1, XC1))} V. Tepe değer değil, RMS!` },
      { text: 'Yalnızca **jeneratör frekansını** değiştirerek faz farkını **45° ± 3°** yap.', hint: 'θ = 45° ⇔ X_C = R_toplam ⇔ f = 1/(2π·1050·1 µF) ≈ 152 Hz.', check: (x) => { const f = fgen(x).props.freq; const th = deg(Math.atan(1 / (2 * Math.PI * f * byLabel(x, 'C').props.capacitance * 1e-6) / (byLabel(x, 'R').props.resistance + GEN_R))); return Math.abs(th - 45) <= 3 && byLabel(x, 'C').props.capacitance === 1; }, why: 'Bu frekans aynı zamanda RC filtresinin **köşe (−3 dB) frekansıdır**: |V_R| = V/√2.' },
    ],
    quiz: [
      { q: 'L = 10 mH, f = 1 kHz. Bobinin empedansı?', options: ['10 Ω', 'j62,8 Ω', '−j62,8 Ω', '62,8 kΩ'], answer: 1, explain: 'jωL = j·2π·1000·0,01 ≈ j62,8 Ω.' },
      { q: 'Saf kapasitif devrede akım gerilime göre?', options: ['90° geride', '90° önde', 'Aynı fazda', '180° ters'], answer: 1, explain: 'i = C·dv/dt: sinüsün türevi kosinüs, 90° önde.' },
      { q: 'Z = 30 + j40 Ω. |Z| ve açı?', options: ['70 Ω, 45°', '50 Ω, 53,1°', '50 Ω, 36,9°', '10 Ω, 53,1°'], answer: 1, explain: '√(900 + 1600) = 50; arctan(40/30) ≈ 53,1° (endüktif).' },
    ],
    summary: ['Tek frekanslı kararlı halde fazör: V = V_m∠θ; d/dt → jω.', 'Z_R = R, Z_L = jωL, Z_C = 1/(jωC).', 'Seri RC: akım önde, θ = arctan(X_C/R); X_C = R köşe frekansıdır.', 'Ölçü aletleri RMS gösterir: V_rms = V_m/√2.'],
  },

  // ------------------------------------------------------------------ 16.2
  {
    id: 'l16-rezonans',
    level: 16,
    title: '16.2 Rezonans, Q faktörü ve bant genişliği',
    tagline: 'X_L = X_C olduğunda',
    duration: '35 dk',
    parts: ['Sinyal jeneratörü (sinüs)', 'Direnç', 'Bobin (100 mH)', 'Kondansatör (1 µF)', 'Multimetre'],
    goals: ['Seri rezonans frekansını hesaplayıp bulmak', 'Kalite faktörü Q ve bant genişliği ilişkisini kullanmak', 'Rezonansta reaktif elemanlar üzerindeki gerilim büyümesini açıklamak'],
    theory: [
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
      { recap: ['Seri RLC’de X_L = X_C olduğunda ω₀ = 1/√(LC); empedans R’ye iner, akım en büyük olur.', 'f₀ altında devre kapasitif, üstünde endüktiftir.', 'Q = ω₀L/R = (1/R)√(L/C); BW = f₀/Q seri RLC için tamdır, f₀ ise f₁ ile f₂’nin geometrik ortasıdır.', 'Rezonansta V_L = V_C = Q·V: kaynak geriliminden çok büyük olabilir.', 'Paralel rezonansta empedans en büyük, kaynak akımı en küçüktür.'] },
      {
        check: [
          { q: 'L’yi 4 katına çıkarırsan f₀ ne olur?', a: 'f₀ ∝ 1/√L olduğu için yarıya iner.' },
          { q: 'Seri direnci iki katına çıkarırsan f₀, Q ve BW nasıl değişir?', a: 'f₀ değişmez (R’ye bağlı değil); Q yarıya iner, BW iki katına çıkar.' },
          { q: 'Bir seri rezonans devresinde f₁ = 400 Hz, f₂ = 900 Hz ölçüldü. f₀ kaç Hz?', a: `Geometrik orta: √(400 · 900) = ${fmt(Math.sqrt(400 * 900), 0)} Hz. Aritmetik ortalama (650 Hz) yanlış olur.` },
          { q: 'Kaynak 10 V RMS, Q = 30. Kondansatör 250 V dayanımlı olabilir mi?', a: `Hayır. V_C ≈ 30 · 10 = 300 V RMS, tepe değeri ≈ ${fmt(300 * Math.SQRT2, 0)} V; dayanma geriliminin çok üstünde.` },
          { q: 'Rezonans frekansının altında seri RLC’de akım gerilime göre önde mi geride mi?', a: 'Önde: X_C > X_L olduğu için devre kapasitif davranır.' },
        ],
      },
    ],
    setup() {
      const L = lab();
      const g = L.add('funcgen', { waveform: 'sine', freq: 200, amplitude: 5 }, -11, 0, 1);
      const ind = L.add('inductor', { inductance: 100, resistance: 1 }, -5, -4);
      const c = L.add('capacitor', { capacitance: 1, kind: 'film' }, 1, -4);
      const r = L.add('resistor', { resistance: 100 }, 6, 0, 1);
      const m = L.add('multimeter', { mode: 'vac' }, 10, 0);
      const mc = L.add('multimeter', { mode: 'vac' }, 1, -9);
      ind.label = 'L';
      c.label = 'C';
      r.label = 'R';
      m.label = 'V_R (RMS)';
      mc.label = 'V_C (RMS)';
      L.wire(L.T(g, 'Çıkış'), L.T(ind, 0), 'red');
      L.wire(L.T(ind, 1), L.T(c, 0), 'orange');
      L.wire(L.T(c, 1), L.T(r, 0), 'orange');
      L.wire(L.T(r, 1), L.T(g, 'GND'), 'black');
      L.wire(L.T(m, 0), L.T(r, 0), 'blue');
      L.wire(L.T(m, 1), L.T(r, 1), 'black');
      L.wire(L.T(mc, 0), L.T(c, 0), 'green');
      L.wire(L.T(mc, 1), L.T(c, 1), 'green');
      L.note('V_R ∝ akım · V_C: kondansatör gerilimi', 0, 7);
      return L.c;
    },
    setupText: 'Sinüs jeneratörü (5 V tepe, şu an **200 Hz**) → **L = 100 mH** → **C = 1 µF** → **R = 100 Ω**. Multimetreler akımı (V_R) ve kondansatör gerilimini ölçüyor.',
    steps: [
      { kind: 'calc', text: 'Rezonans frekansı f₀ kaç **Hz**?', unit: 'Hz', answer: F02, tol: 0.02, why: `1 / (2π√(0,1 · 10⁻⁶)) ≈ ${fmt(F02, 0)} Hz.` },
      { kind: 'calc', text: 'Q = (1/R_toplam)·√(L/C) kaç? (R_toplam = 100 + 50 + 1 Ω)', unit: '', answer: Q2, tol: 0.03, why: `√(10⁵) / 151 ≈ ${fmt(Q2)}; BW = f₀/Q ≈ ${fmt(F02 / Q2, 0)} Hz.` },
      { kind: 'measure', text: '200 Hz’de V_R (RMS) kaç volt?', unit: 'V', answer: (x) => mm(x, 'V_R (RMS)'), tol: 0.05, abs: 0.02, why: 'Rezonansın çok altında: kondansatörün reaktansı baskın, akım küçük.' },
      { text: 'Jeneratör frekansını **rezonansa** ayarla: V_R en büyük değerinin en az %97’si olsun.', hint: `f₀ ≈ ${Math.round(F02)} Hz.`, check: (x) => { const f = fgen(x).props.freq; const XL = 2 * Math.PI * f * 0.1; const XC = 1 / (2 * Math.PI * f * byLabel(x, 'C').props.capacitance * 1e-6); return Math.abs(XL - XC) / RT2 <= 0.25 && byLabel(x, 'C').props.capacitance === 1; }, why: 'X_L = X_C: empedans yalnızca R_toplam; akım en büyük ve kaynakla aynı fazda.' },
      { kind: 'measure', text: 'Rezonansta kondansatör gerilimi V_C (RMS) kaç volt?', unit: 'V', answer: (x) => mm(x, 'V_C (RMS)'), tol: 0.06, abs: 0.05, why: `≈ Q × V_kaynak,rms = ${fmt(Q2)} × 3,54 ≈ ${fmt(Q2 * 3.54, 1)} V: kaynaktan büyük!` },
      { kind: 'predict', text: 'R = 10 Ω yapılırsa (R_toplam = 61 Ω) tepe nasıl değişir?', options: ['Daha geniş ve alçak', 'Daha sivri ve yüksek; bant daralır', 'Değişmez'], answer: 1, why: 'Q = 316/61 ≈ 5,2: seçicilik artar, V_C ≈ 18 V olur.' },
    ],
    quiz: [
      { q: 'L = 1 mH, C = 1 nF. f₀?', options: ['≈ 5 kHz', '≈ 159 kHz', '≈ 1 MHz', '≈ 31,6 kHz'], answer: 1, explain: '1/(2π√10⁻¹²) = 10⁶/2π ≈ 159 kHz.' },
      { q: 'f₀ = 10 kHz, Q = 20. Bant genişliği?', options: ['200 kHz', '500 Hz', '2 kHz', '20 Hz'], answer: 1, explain: 'BW = f₀/Q.' },
      { q: 'Seri rezonansta devrenin empedansı?', options: ['Sonsuz', 'Sıfır', 'Yalnızca R (en küçük)', 'Yalnızca X_L'], answer: 2, explain: 'Reaktanslar birbirini götürür.' },
    ],
    summary: ['ω₀ = 1/√(LC): X_L = X_C, Z = R (seri), akım en büyük.', 'Q = ω₀L/R; BW = f₀/Q.', 'Rezonansta V_L = V_C = Q·V: gerilim büyümesi.', 'Paralel rezonansta empedans en büyüktür.'],
  },

  // ------------------------------------------------------------------ 16.3
  {
    id: 'l16-guc',
    level: 16,
    title: '16.3 Aktif, reaktif ve görünür güç',
    tagline: 'P, Q, S ve güç üçgeni',
    duration: '30 dk',
    parts: ['AC kaynak (12 V, 50 Hz)', 'Direnç (10 Ω)', 'Bobin (50 mH)', 'Osiloskop', 'Multimetre'],
    goals: ['Anlık gücün ortalamasını (aktif güç) hesaplamak', 'Reaktif ve görünür gücü, güç faktörünü bulmak', 'Karmaşık güç S = V·I* ile güç üçgenini kurmak'],
    theory: [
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
      { p: `Bu devrede R_toplam ≈ ${fmt(RT3, 1)} Ω (yük 10 Ω + sargı 0,5 Ω + kaynak 0,2 Ω), X_L = 2π·50·0,05 ≈ ${fmt(XL3, 1)} Ω → |Z| ≈ ${fmt(Z3, 1)} Ω, I ≈ ${fmt(I3 * 1000, 0)} mA, pf ≈ ${fmt(RT3 / Z3, 3)}.` },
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
      { recap: ['Anlık güç p = v·i, 2ω frekansında salınır; ortalaması aktif güç P = VI cos φ’dir.', 'Reaktif güç Q = VI sin φ, kaynakla yük arasında gidip gelen enerjinin genliğidir.', 'Karmaşık güç S = V·I* = P + jQ = I²Z; |S| = VI görünür güçtür.', 'pf = P/S; endüktif yükte Q > 0 ve akım geride, kapasitif yükte Q < 0.', 'Hat ve trafo, aktif değil görünür akımı taşır.'] },
      {
        check: [
          { q: 'Bir yükün P = 600 W, Q = 800 VAr. S ve güç faktörü?', a: 'S = √(600² + 800²) = 1000 VA; pf = 600/1000 = 0,6 (Q > 0 olduğu için endüktif).' },
          { q: 'Anlık güç neden şebeke frekansının iki katında salınır?', a: 'İki sinüsün çarpımı, cos a·cos b özdeşliğiyle sabit bir terim ile 2ω frekanslı bir terime ayrılır.' },
          { q: 'Aynı P’yi pf = 0,5 ile çeken yük, pf = 1 olana göre hattan kaç kat akım çeker? Hat kaybı?', a: 'I = P/(V·pf) olduğu için 2 kat akım; kayıp I²R ile 4 kat.' },
          { q: 'Saf dirençte p(t) hiç negatif olur mu?', a: 'Hayır. φ = 0 iken p = VI(1 + cos 2ωt) ≥ 0: enerji hep kaynaktan dirence akar.' },
        ],
      },
    ],
    setup() {
      const L = lab();
      const s = L.add('acsource', { vrms: 12, freq: 50 }, -11, 0, 1);
      const ind = L.add('inductor', { inductance: 50, resistance: 0.5 }, -4, -4);
      const r = L.add('resistor', { resistance: 10, ratedPower: 10, kind: 'wire' }, 3, 0, 1);
      const sc = L.add('scope', { timeDiv: 0.005, vDiv1: 5, vDiv2: 5 }, 4, 8);
      const m = L.add('multimeter', { mode: 'vac' }, 9, 0);
      ind.label = 'L';
      r.label = 'R';
      m.label = 'V_R (RMS)';
      L.wire(L.T(s, 'L'), L.T(ind, 0), 'red');
      L.wire(L.T(ind, 1), L.T(r, 0), 'orange');
      L.wire(L.T(r, 1), L.T(s, 'N'), 'black');
      L.wire(L.T(sc, 'CH1'), L.T(s, 'L'), 'yellow');
      L.wire(L.T(sc, 'CH2'), L.T(r, 0), 'blue');
      L.wire(L.T(sc, 'GND'), L.T(s, 'N'), 'black');
      L.wire(L.T(m, 0), L.T(r, 0), 'blue');
      L.wire(L.T(m, 1), L.T(r, 1), 'black');
      L.note('Endüktif yük: R = 10 Ω + L = 50 mH', 0, -8);
      return L.c;
    },
    setupText: '12 V, 50 Hz AC kaynak → **L = 50 mH** → **R = 10 Ω**. Multimetre direnç gerilimini (RMS) ölçüyor: I = V_R / 10 Ω.',
    steps: [
      { kind: 'measure', text: 'V_R (RMS) kaç volt?', unit: 'V', answer: (x) => mm(x, 'V_R (RMS)'), tol: 0.03, abs: 0.02, why: `I ≈ ${fmt(I3 * 1000, 0)} mA → V_R ≈ ${fmt(I3 * 10)} V.` },
      { kind: 'calc', text: 'Güç faktörü cos φ = R_toplam / |Z| kaç?', unit: '', answer: RT3 / Z3, tol: 0.03, why: `${fmt(RT3, 1)} / ${fmt(Z3, 1)} ≈ ${fmt(RT3 / Z3, 3)}; φ ≈ ${fmt(deg(Math.atan(XL3 / RT3)), 1)}° (akım geride).` },
      { kind: 'calc', text: 'Kaynağın verdiği görünür güç S = V·I kaç **VA**?', unit: 'VA', answer: 12 * I3, tol: 0.03, why: `12 × ${fmt(I3, 3)} ≈ ${fmt(12 * I3)} VA.` },
      { kind: 'calc', text: 'Yükün aktif gücü P = I²·(R + R_sargı) kaç **W**? (10,5 Ω)', unit: 'W', answer: I3 * I3 * 10.5, tol: 0.03, why: `${fmt(I3, 3)}² × 10,5 ≈ ${fmt(I3 * I3 * 10.5)} W. Bobinin ideal kısmı ortalamada güç çekmez.` },
      { kind: 'measure', text: 'Osiloskop kaydından anlık gücün ortalaması p = v(t)·i(t) kaç W? (CH1 = v, CH2 / 10 Ω = i)', unit: 'W', answer: (x) => avgPower(x, first(x, 'scope'), 50, 10) ?? 0, tol: 0.06, abs: 0.05, why: 'p(t) = v(t)·i(t)’nin ortalaması P’dir; cos(2ωt) terimi ortalamada kaybolur.' },
      { text: 'Yalnızca **R**’yi değiştirerek güç faktörünü **≥ 0,9** yap.', hint: 'cos φ ≥ 0,9 ⇔ R_toplam ≥ 2,07·X_L ≈ 32,5 Ω → R ≈ 33 Ω. Direnç büyüdükçe akım ve güç azalır; pf düzeltmenin doğru yolu 16.4’te.', check: (x) => { const R = byLabel(x, 'R').props.resistance + 0.7; return R / Math.hypot(R, XL3) >= 0.9; }, why: 'Bu yalnızca bir hesap alıştırması: gerçek yükün direnci değiştirilemez, pf kondansatörle düzeltilir.' },
    ],
    quiz: [
      { q: 'V = 230 V, I = 5 A, cos φ = 0,8. P ve Q?', options: ['1150 W, 0 VAr', '920 W, 690 VAr', '690 W, 920 VAr', '1150 W, 920 VAr'], answer: 1, explain: 'S = 1150 VA; P = 920 W; Q = 1150·0,6 = 690 VAr.' },
      { q: 'Saf bobinin çektiği ortalama güç?', options: ['V·I', 'Sıfır', 'V²/X_L', 'I²·X_L watt'], answer: 1, explain: 'Enerji depolanıp geri verilir; P = 0, yalnızca Q.' },
      { q: 'Görünür gücün birimi?', options: ['W', 'VAr', 'VA', 'Wh'], answer: 2, explain: 'S = V·I [VA].' },
    ],
    summary: ['P = VI cos φ (W), Q = VI sin φ (VAr), S = VI (VA), S² = P² + Q².', 'pf = cos φ = P/S; endüktif yükte akım geride.', 'Anlık gücün ortalaması aktif güçtür.'],
  },

  // ------------------------------------------------------------------ 16.4
  {
    id: 'l16-pf',
    level: 16,
    title: '16.4 Güç faktörü düzeltme',
    tagline: 'Paralel kondansatörle reaktif gücü yerinde üret',
    duration: '30 dk',
    parts: ['AC kaynak (12 V, 50 Hz)', 'Endüktif yük (R + L)', 'Kondansatör', 'Anahtar', 'Şönt (1 Ω)', 'Multimetre'],
    goals: ['Endüktif yükün reaktif gücünü hesaplamak', 'Hedef güç faktörü için gerekli kondansatörü bulmak', 'Düzeltmenin kaynak akımını azalttığını, yükün gücünü değiştirmediğini ölçmek'],
    theory: [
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
      { formula: 'Admitansla:  Y_yük = 1/(R + jX_L) = G − jB   →   ω·C = B', where: `R = 20,5 Ω, X_L ≈ ${fmt(XL4, 1)} Ω → B ≈ ${fmt(B4 * 1000, 2)} mS → C ≈ ${fmt(CPF, 1)} µF.` },
      { table: { head: ['Büyüklük', 'Düzeltme öncesi', 'pf = 1'], rows: [['Güç faktörü', fmt(PF4, 3), '1,000'], ['Kaynak akımı', `${fmt((12 / Math.hypot(RL4, XL4)) * 1000, 0)} mA`, `${fmt(((12 * RL4) / (RL4 * RL4 + XL4 * XL4)) * 1000, 0)} mA`], ['Aktif güç', 'aynı', 'aynı']] } },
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
          result: `C ≈ ${fmt(E42_C * 1e6, 1)} µF. X_L büyüdüğü hâlde B, ω’dan yavaş arttığı için gereken C 50 Hz’e göre küçülür. Simülatörde kaynağı 60 Hz yapıp bu değeri denersen akım ≈ 131 mA çıkar.`,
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
      { recap: ['Endüktif yükün reaktif gücü, paralel kondansatörle yerinde karşılanır.', 'Kaynak akımı V·√(G² + (ωC − B)²); en küçük değer ωC = B iken V·G’dir.', 'C = P(tan φ₁ − tan φ₂)/(ωV²), V RMS alınır.', 'Yükün P’si ve kendi akımı değişmez; hat akımı ve I²R kaybı azalır.', 'Aşırı kompanzasyon pf’yi kapasitif yapar ve akımı yeniden artırır; pratikte 0,95 civarı hedeflenir.'] },
      {
        check: [
          { q: 'Şebeke gerilimi iki katına çıkarsa aynı Q_C için gereken C nasıl değişir?', a: 'C = Q_C/(ωV²) olduğu için dörtte birine iner.' },
          { q: 'Düzeltmeden sonra yükün üzerindeki akım değişir mi?', a: 'Hayır. Yük aynı gerilimi görür, aynı akımı çeker. Değişen kaynak ve hat akımıdır.' },
          { q: 'Yük tamamen kapalıyken kompanzasyon kondansatörü bağlı kalırsa kaynak ne çeker?', a: 'Yalnız kondansatörün reaktif akımı ωCV: pf ≈ 0 (kapasitif). Otomatik panolar bu yüzden yük azaldıkça kademeleri devreden çıkarır.' },
          { q: 'pf = 1 noktasında kaynak akımı neden tamamen sıfır olmaz?', a: 'Kondansatör yalnız reaktif kısmı (B) dengeler; yükün aktif akımı V·G kaynaktan gelmek zorundadır.' },
        ],
      },
    ],
    setup() {
      const L = lab();
      const s = L.add('acsource', { vrms: 12, freq: 50 }, -12, 0, 1);
      const sh = L.add('resistor', { resistance: 1, ratedPower: 1, kind: 'wire' }, -8, -5);
      const ind = L.add('inductor', { inductance: 100, resistance: 0.5 }, 1, -5);
      const r = L.add('resistor', { resistance: 20, ratedPower: 10, kind: 'wire' }, 6, 0, 1);
      const sw = L.add('switch', { closed: false }, -3, -1, 1);
      const c = L.add('capacitor', { capacitance: 10, kind: 'film', ratedVoltage: 63 }, -3, 4, 1);
      const m = L.add('multimeter', { mode: 'vac' }, -8, -9);
      sh.label = 'Şönt 1 Ω';
      ind.label = 'L';
      r.label = 'R';
      sw.label = 'Kompanzasyon';
      c.label = 'C_pf';
      m.label = 'Kaynak akımı (V/1 Ω)';
      L.wire(L.T(s, 'L'), L.T(sh, 0), 'red');
      L.wire(L.T(sh, 1), L.T(ind, 0), 'red');
      L.wire(L.T(ind, 1), L.T(r, 0), 'orange');
      L.wire(L.T(r, 1), L.T(s, 'N'), 'black');
      L.wire(L.T(sh, 1), L.T(sw, 0), 'red');
      L.wire(L.T(sw, 1), L.T(c, 0), 'red');
      L.wire(L.T(c, 1), L.T(s, 'N'), 'black');
      L.wire(L.T(m, 0), L.T(sh, 0), 'blue');
      L.wire(L.T(m, 1), L.T(sh, 1), 'blue');
      L.note('Kaynak → şönt → [yük (L + R) ‖ anahtar + C]', 0, 8);
      return L.c;
    },
    setupText: '12 V, 50 Hz kaynak, endüktif yük (**L = 100 mH + R = 20 Ω**) ve anahtarı açık **C_pf = 10 µF** kompanzasyon kondansatörü. Multimetre 1 Ω şönt üzerinden kaynak akımını gösteriyor (1 mV = 1 mA).',
    steps: [
      { kind: 'measure', text: 'Düzeltme öncesi kaynak akımı (RMS) kaç **mA**?', unit: 'mA', answer: (x) => mm(x, 'Kaynak akımı (V/1 Ω)') * 1000, tol: 0.03, abs: 2, why: `≈ 12 / |21,7 + j31,4| ≈ ${fmt((12 / Math.hypot(RL4 + 1.2, XL4)) * 1000, 0)} mA (1 Ω şönt ve 0,2 Ω kaynak direnci dahil).` },
      { kind: 'calc', text: 'Yükün güç faktörü cos φ = R / |Z_yük| kaç? (R = 20,5 Ω, sargı dahil)', unit: '', answer: PF4, tol: 0.03, why: `20,5 / ${fmt(Math.hypot(RL4, XL4), 1)} ≈ ${fmt(PF4, 3)}: oldukça kötü.` },
      { kind: 'calc', text: 'pf = 1 için gereken kondansatör kaç **µF**?', unit: 'µF', answer: CPF, tol: 0.04, why: `C = B/ω = ${fmt(B4 * 1000, 2)} mS / 314,16 ≈ ${fmt(CPF, 1)} µF.` },
      { text: 'C_pf’yi hesapladığın değere ayarla ve **Kompanzasyon** anahtarını kapat. Kaynak akımı en az **%40** düşsün.', hint: `C_pf ≈ ${Math.round(CPF)} µF.`, check: (x) => { const c = byLabel(x, 'C_pf').props.capacitance; return first(x, 'switch').props.closed && c >= CPF * 0.85 && c <= CPF * 1.15; }, why: 'Kondansatör, bobinin ihtiyaç duyduğu reaktif akımı yerinde sağlıyor: kaynak ve hat yalnızca aktif akımı taşıyor.' },
      { kind: 'measure', text: 'Düzeltme sonrası kaynak akımı (RMS) kaç **mA**?', unit: 'mA', answer: (x) => mm(x, 'Kaynak akımı (V/1 Ω)') * 1000, tol: 0.05, abs: 3, why: `≈ V·G = 12 × ${fmt((RL4 / (RL4 * RL4 + XL4 * XL4)) * 1000, 1)} mS ≈ ${fmt(((12 * RL4) / (RL4 * RL4 + XL4 * XL4)) * 1000, 0)} mA. Yükün aktif gücü değişmedi!` },
      { kind: 'predict', text: 'C_pf = 200 µF yapılırsa kaynak akımı?', options: ['Daha da azalır', 'Yeniden artar (aşırı kompanzasyon, kapasitif pf)', 'Sıfır olur'], answer: 1, why: 'Fazla kondansatör kendi reaktif akımını kaynaktan çeker: pf kapasitif tarafta düşer.' },
    ],
    quiz: [
      { q: 'P = 10 kW, pf 0,6 (endüktif) → 1,0 için gereken Q_C?', options: ['6 kVAr', '8 kVAr', '13,3 kVAr', '10 kVAr'], answer: 2, explain: 'tan φ₁ = 0,8/0,6 = 1,333 → Q_C = 10 × 1,333 = 13,3 kVAr.' },
      { q: 'Kompanzasyon kondansatörü yüke nasıl bağlanır?', options: ['Seri', 'Paralel', 'Trafonun sekonderine seri', 'Toprağa'], answer: 1, explain: 'Paralel bağlantı yükün gerilimini ve gücünü değiştirmez.' },
      { q: 'pf düzeltme neyi azaltır?', options: ['Yükün aktif gücünü', 'Kaynaktan çekilen akımı ve hat kayıplarını', 'Şebeke frekansını', 'Yük gerilimini'], answer: 1, explain: 'Hat akımı küçülür: I²R kayıpları azalır.' },
    ],
    summary: ['Paralel C, endüktif yükün reaktif gücünü yerinde karşılar.', 'C = P(tan φ₁ − tan φ₂)/(ωV²) ya da ωC = B.', 'Kaynak akımı azalır, yükün P’si değişmez; aşırı kompanzasyondan kaçın.'],
  },

  // ------------------------------------------------------------------ 16.5
  {
    id: 'l16-trafo',
    level: 16,
    title: '16.5 Trafo, empedans yansıtma ve üç faz',
    tagline: 'Z_giriş = Z_yük / n²',
    duration: '35 dk',
    parts: ['AC kaynak', 'Kaynak direnci (40 Ω)', 'Transformatör', 'Yük (10 Ω)', 'Multimetre'],
    goals: ['İdeal trafo denklemlerini yazmak', 'Sekonder yükünün primere yansıyan empedansını hesaplamak', 'Trafo ile empedans uydurmayı ve üç fazlı sistemin temel ilişkilerini kullanmak'],
    theory: [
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
      { p: 'Trafo yalnızca gerilim değiştirmez, **empedansı n² ile ölçekler**. 40 Ω iç dirençli bir kaynaktan 10 Ω’luk yüke en çok gücü aktarmak için yük, primerden 40 Ω görünmelidir: n² = 10/40 → **n = 0,5** (2:1 düşürücü). Lambalı ses yükselteçlerinin çıkış trafoları bunu yapar.' },
      { p: '**Neden R_yük = R_kaynak?** Kaynak V_s ve iç direnç R_s, yük R_L ise P = V_s²·R_L/(R_s + R_L)². R_L’ye göre türev alıp sıfıra eşitlersen (R_s + R_L) − 2R_L = 0 ⇒ R_L = R_s. Bu noktada gücün yarısı kaynağın iç direncinde harcanır: verim %50’dir. Bu yüzden uydurma sinyal ve ses devrelerinde aranır; şebekede amaç verimdir, uydurma yapılmaz.' },
      { fig: FIG51_EQ, caption: 'Simülatördeki trafonun eşdeğer devresi ve uygulamadaki kaynak: primer sargı 0,5 Ω, primerde 2 H mıknatıslanma endüktansı, ideal 1:n trafo, sekonder sargı 0,2 Ω.' },
      { fig: FIG51_P, caption: 'Bu eşdeğer devreyle hesaplanan yük gücü (10 Ω yük). Tepe n ≈ 0,5 civarındadır; sargı dirençleri ve mıknatıslanma akımı yüzünden ideal üst sınıra tam ulaşılmaz.' },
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
      { recap: ['İdeal trafo: V₂/V₁ = n, I₂/I₁ = 1/n, güç korunur; bunlar Faraday yasası ve mmk dengesinden gelir.', 'Sekonderdeki empedans primerden Z_yük/n² görünür.', 'Maksimum güç R_yük = R_kaynak iken aktarılır, verim o zaman %50’dir; n = √(R_yük/R_kaynak).', 'Üç faz: 120° aralıklı üç fazör; toplamları sıfır, V_hat = √3·V_faz.', 'P_3φ = √3·V_L·I_L·cos φ; aynı empedans üçgende yıldıza göre 3 kat güç çeker.'] },
      {
        check: [
          { q: 'n = 0,1 olan trafonun sekonder akımı 2 A. Primer akımı kaç?', a: 'I₁ = n·I₂ = 0,1 · 2 = 0,2 A.' },
          { q: 'Uzun iletim hatları neden 154 kV ya da 380 kV gibi yüksek gerilimle çalışır?', a: 'Aynı güç için akım gerilimle ters orantılıdır; hat kaybı I²R olduğundan gerilimi 10 kat artırmak kaybı 100 kat azaltır.' },
          { q: 'Dengeli yıldız yükte nötr iletkeni kopsa ne olur? Dengesizse?', a: 'Dengeli yükte nötr akımı zaten sıfırdır, değişen bir şey olmaz. Dengesiz yükte yıldız noktası kayar, bazı fazlar 230 V’tan fazlasını görür ve cihazlar zarar görebilir.' },
          { q: 'Maksimum güç aktarımı koşulunda verim kaçtır? Şebekede neden istenmez?', a: '%50: gücün yarısı kaynağın iç direncinde ısıya döner. Şebekede amaç gücü en az kayıpla iletmektir.' },
        ],
      },
    ],
    setup() {
      const L = lab();
      const s = L.add('acsource', { vrms: 12, freq: 50 }, -12, 0, 1);
      const rs = L.add('resistor', { resistance: 40, ratedPower: 5, kind: 'wire' }, -7, -4);
      const t = L.add('transformer', { ratio: 1 }, 0, 0);
      const rl = L.add('resistor', { resistance: 10, ratedPower: 5, kind: 'wire' }, 7, 0, 1);
      const m = L.add('multimeter', { mode: 'vac' }, 11, 0);
      rs.label = 'R_kaynak';
      rl.label = 'R_yük';
      m.label = 'V_yük (RMS)';
      L.wire(L.T(s, 'L'), L.T(rs, 0), 'red');
      L.wire(L.T(rs, 1), L.T(t, 'Primer 1'), 'red');
      L.wire(L.T(t, 'Primer 2'), L.T(s, 'N'), 'black');
      L.wire(L.T(t, 'Sekonder 1'), L.T(rl, 0), 'orange');
      L.wire(L.T(t, 'Sekonder 2'), L.T(rl, 1), 'black');
      L.wire(L.T(m, 0), L.T(rl, 0), 'blue');
      L.wire(L.T(m, 1), L.T(rl, 1), 'black');
      L.note('Kaynak: 12 V + 40 Ω iç direnç · Yük: 10 Ω', 0, 7);
      return L.c;
    },
    setupText: '12 V AC kaynak, **40 Ω** iç direnç (R_kaynak) → transformatör (şu an **1:1**) → **10 Ω** yük. Multimetre yük gerilimini gösteriyor.',
    steps: [
      { kind: 'measure', text: '1:1 trafoyla yük gerilimi (RMS) kaç V?', unit: 'V', answer: (x) => mm(x, 'V_yük (RMS)'), tol: 0.04, abs: 0.03, why: 'Yük doğrudan 40 Ω’a karşı: ≈ 12 · 10 / 50,9 ≈ 2,36 V (sargı dirençleri dahil). Güç ≈ 0,56 W.' },
      { kind: 'calc', text: 'Maksimum güç için gereken sarım oranı n = N₂/N₁?', unit: '', answer: 0.5, tol: 0.02, why: 'Z_giriş = 10 / n² = 40 → n = 0,5.' },
      { text: 'Trafonun oranını maksimum güç aktaracak değere ayarla.', hint: 'Trafoyu seç → Oran → 0,5.', check: (x) => first(x, 'transformer').props.ratio === 0.5, why: 'Primerden bakınca yük artık ~40 Ω görünüyor: R_L = R_th koşulu.' },
      { kind: 'measure', text: 'Şimdi yük gerilimi (RMS) kaç V?', unit: 'V', answer: (x) => mm(x, 'V_yük (RMS)'), tol: 0.04, abs: 0.03, why: 'Primerde ≈ 6 V, sekonderde ≈ 3 V → P ≈ 0,9 W: 1:1’e göre %60 daha fazla güç.' },
      { kind: 'calc', text: 'Yıldız bağlı dengeli bir yükte faz gerilimi 230 V. Hat gerilimi kaç V?', unit: 'V', answer: 230 * Math.sqrt(3), tol: 0.01, why: '√3 · 230 ≈ 398 V (şebekenin “400 V”u).' },
      { kind: 'calc', text: '400 V hat gerilimli üç fazlı motor 10 A hat akımı çekiyor, cos φ = 0,85. Aktif güç kaç **kW**?', unit: 'kW', answer: (Math.sqrt(3) * 400 * 10 * 0.85) / 1000, tol: 0.02, why: '√3 · 400 · 10 · 0,85 ≈ 5,89 kW.' },
    ],
    quiz: [
      { q: '230 V / 23 V trafonun sekonderine 10 Ω bağlı. Primerden görünen direnç?', options: ['100 Ω', '1 kΩ', '0,1 Ω', '10 Ω'], answer: 1, explain: 'n = 0,1 → 10 / 0,01 = 1000 Ω.' },
      { q: 'Üçgen bağlı yükte hat akımı ile faz akımı ilişkisi?', options: ['Eşit', 'I_L = √3 · I_faz', 'I_L = I_faz / √3', 'I_L = 3 · I_faz'], answer: 1, explain: 'Üçgende hat akımı iki faz akımının fazör farkıdır.' },
      { q: 'İdeal trafoda hangisi korunur?', options: ['Gerilim', 'Akım', 'Güç', 'Empedans'], answer: 2, explain: 'V₁I₁ = V₂I₂.' },
    ],
    summary: ['V₂/V₁ = n, I₂/I₁ = 1/n, Z_giriş = Z_yük/n².', 'Trafo ile empedans uydurma: n = √(R_L/R_s).', 'Üç faz: yıldızda V_L = √3 V_faz; P = √3 V_L I_L cos φ.', 'Dengeli üç faz, faz başına tek fazlı eşdeğerle çözülür.'],
  },
];
