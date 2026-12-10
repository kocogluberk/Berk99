// Seviye 15 konu anlatımı: ders açılınca yüklenir (başlangıç paketini küçük tutar).
// Ders iskeleti (adımlar, sınav, kurulum) l15.js içindedir.
import { plot, sketch, sym, ARROW_DEF } from './kit.js';
import { GEN_R, fmt, rlc, L0, C0, P0 } from './l15.js';

const stepPlot = (tau) =>
  plot({
    series: [{ pts: Array.from({ length: 101 }, (_, i) => { const t = (i / 100) * 5; return [t, 1 - Math.exp(-t)]; }), label: 'v_C / V (şarj)' }, { pts: Array.from({ length: 101 }, (_, i) => { const t = (i / 100) * 5; return [t, Math.exp(-t)]; }), label: 'i / I₀' }],
    x0: 0,
    x1: 5,
    y0: 0,
    y1: 1.05,
    xlabel: `t / τ${tau ? ` (τ = ${tau})` : ''}`,
    ylabel: 'oran',
    marks: [{ x: 1, y: 0.632, label: '%63,2' }, { x: 1, y: 0.368, label: '%36,8' }],
    vlines: [{ x: 1, label: 'τ' }, { x: 5, label: '5τ ≈ %99,3' }],
  });

const dampPlot = plot({
  series: [0.15, 1, 2.5].map((z) => ({
    pts: Array.from({ length: 161 }, (_, i) => {
      const t = (i / 160) * 16;
      let y;
      if (z < 1) { const wd = Math.sqrt(1 - z * z); y = 1 - Math.exp(-z * t) * (Math.cos(wd * t) + (z / wd) * Math.sin(wd * t)); }
      else if (z === 1) y = 1 - Math.exp(-t) * (1 + t);
      else { const r = Math.sqrt(z * z - 1); const s1 = -z + r; const s2 = -z - r; y = 1 + (s2 * Math.exp(s1 * t) - s1 * Math.exp(s2 * t)) / (s1 - s2); }
      return [t, y];
    }),
    label: `ζ = ${String(z).replace('.', ',')}`,
  })),
  x0: 0,
  x1: 16,
  y0: 0,
  y1: 1.7,
  xlabel: 'ω₀·t',
  ylabel: 'v_C / V',
  hlines: [{ y: 1, label: 'son değer' }],
});

// ---------------------------------------------------------------- konu anlatımı: sayılar ve şekiller
const pc = (v, d = 1) => fmt(v * 100, d);

const ms = (s, d = 1) => fmt(s * 1000, d);

// Normalize ikinci derece adım cevabı (ω₀ = 1)
const stepN = (z, t) => {
  if (Math.abs(z - 1) < 1e-9) return 1 - Math.exp(-t) * (1 + t);
  if (z < 1) {
    const wd = Math.sqrt(1 - z * z);
    return 1 - Math.exp(-z * t) * (Math.cos(wd * t) + (z / wd) * Math.sin(wd * t));
  }
  const r = Math.sqrt(z * z - 1);
  const s1 = -z + r;
  const s2 = -z - r;
  return 1 + (s2 * Math.exp(s1 * t) - s1 * Math.exp(s2 * t)) / (s1 - s2);
};

/** %2 bandına son giriş anı (ω₀·t cinsinden) */
const settle = (z) => {
  let last = 0;
  for (let t = 0; t <= 40; t += 0.01) if (Math.abs(stepN(z, t) - 1) > 0.02) last = t;
  return last;
};

// Şekil yardımcıları
const coil = (x, y, label = '') => `<path class="sk-s" d="M${x - 25} ${y} H${x - 20} a5 5 0 0 1 10 0 a5 5 0 0 1 10 0 a5 5 0 0 1 10 0 a5 5 0 0 1 10 0 H${x + 25}"/>${label ? sym.text(x, y - 12, label) : ''}`;

const coilV = (x, y, label = '') => `<path class="sk-s" d="M${x} ${y - 25} V${y - 20} a5 5 0 0 1 0 10 a5 5 0 0 1 0 10 a5 5 0 0 1 0 10 a5 5 0 0 1 0 10 V${y + 25}"/>${label ? sym.text(x - 12, y + 4, label, 'sk-t', 'end') : ''}`;

const diodeUp = (x, y, label = '') => `<g transform="translate(${x} ${y}) rotate(-90)"><path class="sk-s" d="M-25 0 H-8 M8 0 H25 M-8 -9 V9 L8 0 Z M8 -9 V9"/></g>${label ? sym.text(x + 14, y + 4, label, 'sk-t', 'start') : ''}`;

/** Seri döngü: kaynak, R, L, C (C dikey, çıkış). */
const seriesLoop = (src, rl, ll, cl, il, vl, eq) =>
  sketch(
    `${ARROW_DEF}${sym.battery(60, 85, src)}${sym.wire([[60, 60], [60, 30], [80, 30]])}${sym.resistor(105, 30, rl)}${sym.wire([[130, 30], [155, 30]])}${coil(180, 30, ll)}${sym.wire([[205, 30], [280, 30], [280, 60]])}${sym.cap(280, 85, '', true)}${sym.wire([[280, 110], [280, 140], [60, 140], [60, 110]])}` +
      `${sym.arrow(215, 46, 255, 46, il)}${sym.text(294, 80, cl, 'sk-t', 'start')}${sym.text(294, 100, vl, 'sk-al', 'start')}${sym.text(170, 100, eq, 'sk-al')}`,
    380,
    160,
  );

// 15.1
const rcFig = sketch(
  `${ARROW_DEF}${sym.battery(40, 85, 'V')}${sym.wire([[40, 60], [40, 30], [70, 30]])}${sym.switch(95, 30, 't = 0')}${sym.wire([[120, 30], [150, 30]])}${sym.resistor(175, 30, 'R')}${sym.wire([[200, 30], [270, 30], [270, 60]])}${sym.cap(270, 85, '', true)}${sym.wire([[270, 110], [270, 140], [40, 140], [40, 110]])}` +
    `${sym.arrow(210, 46, 250, 46, 'i')}${sym.text(284, 80, 'C', 'sk-t', 'start')}${sym.text(284, 100, 'v_C', 'sk-al', 'start')}${sym.text(155, 100, 'V = R·i + v_C', 'sk-al')}`,
  380,
  160,
);

const RC1 = { V: 9, R: 2200, C: 47e-6 };

const RC1_TAU = RC1.R * RC1.C;

const RC1_I0 = RC1.V / RC1.R;

const RC1_T99 = RC1_TAU * Math.log(100);

const RC_T = (4700 + GEN_R) * 4.7e-6;

 // uygulamadaki τ (metinde yazılmaz)
const RC_VTOP = 5 * (1 - Math.exp(-0.125 / RC_T));

const RC_IFALL = RC_VTOP / (4700 + GEN_R);

const RC3 = { V: 12, R1: 10000, R2: 10000, C: 10e-6, v0: 2, t: 0.05 };

const RC3_VTH = (RC3.V * RC3.R2) / (RC3.R1 + RC3.R2);

const RC3_RTH = (RC3.R1 * RC3.R2) / (RC3.R1 + RC3.R2);

const RC3_TAU = RC3_RTH * RC3.C;

const RC3_V = RC3_VTH + (RC3.v0 - RC3_VTH) * Math.exp(-RC3.t / RC3_TAU);

// 15.2
const rlFig = sketch(
  `${ARROW_DEF}${sym.battery(40, 85, 'V')}${sym.wire([[40, 60], [40, 30], [70, 30]])}${sym.switch(95, 30, 'S')}${sym.wire([[120, 30], [150, 30]])}${sym.resistor(175, 30, 'R')}${sym.wire([[200, 30], [330, 30], [330, 60]])}${sym.wire([[260, 30], [260, 60]])}${coilV(260, 85, 'L')}${diodeUp(330, 85, 'D')}` +
    `${sym.wire([[260, 110], [260, 140]])}${sym.wire([[330, 110], [330, 140], [40, 140], [40, 110]])}${sym.dot(260, 30)}${sym.dot(260, 140)}${sym.arrow(295, 112, 295, 58, '')}${sym.text(190, 158, 'S açılınca akım L → D halkasında döner', 'sk-al')}`,
  380,
  170,
);

const rlPlot = (() => {
  const a = Array.from({ length: 101 }, (_, i) => i / 20);
  const e5 = 1 - Math.exp(-5);
  return plot({
    series: [
      { pts: [...a.map((t) => [t, 1 - Math.exp(-t)]), ...a.map((t) => [5 + t, e5 * Math.exp(-t)])], label: 'i / I∞' },
      { pts: [...a.map((t) => [t, Math.exp(-t)]), ...a.map((t) => [5 + t, -e5 * Math.exp(-t)])], label: 'v_L / V' },
    ],
    x0: 0,
    x1: 10,
    y0: -1.1,
    y1: 1.1,
    xlabel: 't / τ',
    ylabel: 'oran',
    hlines: [{ y: 0 }],
    vlines: [{ x: 5, label: 'kaynak 0 V' }],
  });
})();

const RL1 = { V: 12, L: 0.1, R: 47, t: 0.001 };

const RL1_TAU = RL1.L / RL1.R;

const RL1_I = RL1.V / RL1.R;

const RL1_IT = RL1_I * (1 - Math.exp(-RL1.t / RL1_TAU));

const RL_VR2 = 470 * (10 / 10) * 0.002;

 // doğrusal yaklaşım: (V/L)·t·R
const RL_VR2X = 470 * (10 / 521) * (1 - Math.exp(-0.002 / (10 / 521)));

const FB = { V: 12, L: 0.1, R: 400, dt: 1e-6 };

const FB_I = FB.V / FB.R;

const FB_V = (FB.L * FB_I) / FB.dt;

const FB_TAU = FB.L / FB.R;

// 15.3
const rlcFig = seriesLoop('V', 'R', 'L', 'C', 'i', 'v_C', 'L·di/dt + R·i + v_C = V');

const Z2 = 0.2;

const WD2 = Math.sqrt(1 - Z2 * Z2);

const TP2 = Math.PI / WD2;

const MP2 = Math.exp((-Math.PI * Z2) / WD2);

const envPlot = plot({
  series: [
    { fn: (t) => stepN(Z2, t), label: 'v_C / V (ζ = 0,2)' },
    { fn: (t) => 1 + Math.exp(-Z2 * t) / WD2, label: 'zarf', dash: true, color: '#94a3b8' },
    { fn: (t) => 1 - Math.exp(-Z2 * t) / WD2, dash: true, color: '#94a3b8' },
  ],
  x0: 0,
  x1: 20,
  y0: -0.1,
  y1: 2.1,
  xlabel: 'ω₀·t',
  ylabel: 'v_C / V',
  hlines: [{ y: 1 }],
  vlines: [{ x: TP2, label: 't_p' }],
  marks: [{ x: TP2, y: 1 + MP2, label: `1 + M_p ≈ ${fmt(1 + MP2)}` }],
});

const E31 = rlc(10, 1e-3, 1e-6);

const RLC_ENV = Math.exp(-P0.alpha * 0.5);

 // uygulamada yarım periyot sonunda zarf
const MP3 = 0.25;

const Z3 = -Math.log(MP3) / Math.sqrt(Math.PI ** 2 + Math.log(MP3) ** 2);

const R3 = 2 * Z3 * Math.sqrt(0.5 / 10e-6);

// 15.4
const TS_PTS = Array.from({ length: 116 }, (_, i) => {
  const z = 0.2 + i * 0.02;
  return [z, settle(z)];
});

const TS_BEST = TS_PTS.reduce((b, p) => (p[1] < b[1] ? p : b));

const TS_1 = settle(1);

const TS_07 = settle(0.7);

const MP_BEST = Math.exp((-Math.PI * TS_BEST[0]) / Math.sqrt(1 - TS_BEST[0] ** 2));

const tsPlot = plot({
  series: [{ pts: TS_PTS, label: '%2 oturma süresi' }],
  x0: 0.2,
  x1: 2.5,
  y0: 0,
  y1: 22,
  xlabel: 'ζ',
  ylabel: 'ω₀ · t_s',
  vlines: [{ x: 1, label: 'ζ = 1' }],
  marks: [{ x: TS_BEST[0], y: TS_BEST[1], label: `en kısa: ζ ≈ ${fmt(TS_BEST[0])}` }],
});

const REGIMES = [
  ['470 Ω', 470],
  ['1 kΩ', 1000],
  ['10 kΩ', 10000],
].map(([lbl, Rp]) => {
  const p = rlc(Rp + GEN_R + 1, L0, C0);
  if (p.zeta < 1) return [lbl, fmt(p.zeta, 2), `−${fmt(p.alpha, 1)} ± j${fmt(p.wd, 1)}`, `≈ ${ms(4 / p.alpha, 0)} ms (4/α)`];
  const d = Math.sqrt(p.alpha ** 2 - p.w0 ** 2);
  const s1 = -p.alpha + d;
  return [lbl, fmt(p.zeta, 2), `−${fmt(-s1, 1)} ve −${fmt(p.alpha + d, 0)}`, `≈ ${ms(Math.log(50) / -s1, 0)} ms (3,9/|s₁|)`];
});

const CRIT_26 = 1 - 2 * Math.exp(-1);

const CRIT_91 = 1 - 5 * Math.exp(-4);

const S41 = { L: 10e-3, C: 100e-9, Rx: 70 };

const S41_RC = 2 * Math.sqrt(S41.L / S41.C);

const S42 = rlc(2200 + GEN_R + 1, L0, C0);

const S42_D = Math.sqrt(S42.alpha ** 2 - S42.w0 ** 2);

const S42_S1 = -S42.alpha + S42_D;

const S42_S2 = -S42.alpha - S42_D;

const S42_TAU = -1 / S42_S1;

const S42_RCT = (2200 + GEN_R + 1) * C0;

const S43 = rlc(2 * 0.7 * Math.sqrt(0.1 / 10e-6), 0.1, 10e-6);

const S43_R = 2 * 0.7 * Math.sqrt(0.1 / 10e-6);

const S43_MP = Math.exp((-Math.PI * 0.7) / Math.sqrt(1 - 0.49));

// 15.5
const sFig = seriesLoop('V₀/s', 'R', 'sL', '1/(sC)', 'I(s)', 'V_C(s)', 'I = (V₀/s) / (R + sL + 1/sC)');

const polePlot = (() => {
  const circ = Array.from({ length: 61 }, (_, i) => {
    const th = Math.PI / 2 + (i / 60) * Math.PI;
    return [Math.cos(th), Math.sin(th)];
  });
  const wd = Math.sqrt(1 - 0.15 ** 2);
  const r = Math.sqrt(2.5 ** 2 - 1);
  return plot({
    series: [{ pts: circ, dash: true, color: '#94a3b8' }],
    x0: -5,
    x1: 1.5,
    y0: -1.3,
    y1: 1.3,
    xlabel: 'Re(s) / ω₀',
    ylabel: 'Im(s) / ω₀',
    vlines: [{ x: 0 }],
    hlines: [{ y: 0 }],
    marks: [{ x: -0.15, y: wd, label: 'ζ = 0,15' }, { x: -0.15, y: -wd }, { x: -1, y: 0, label: 'ζ=1' }, { x: -2.5 + r, y: 0 }, { x: -2.5 - r, y: 0, label: 'ζ = 2,5' }],
  });
})();

const LP1 = { V: 5, R: 10000, C: 10e-6, t: 0.2 };

const LP1_A = 1 / (LP1.R * LP1.C);

const LP1_V = LP1.V * (1 - Math.exp(-LP1_A * LP1.t));

const LP2 = rlc(1001, 1, 10e-6);

const LP2_D = Math.sqrt(LP2.alpha ** 2 - LP2.w0 ** 2);

const LP2_S1 = -LP2.alpha + LP2_D;

const LP2_S2 = -LP2.alpha - LP2_D;

const LP2_K1 = (10 * LP2_S2) / (LP2_S1 - LP2_S2);

const LP2_K2 = (-10 * LP2_S1) / (LP2_S1 - LP2_S2);

const LP2_V = 10 + LP2_K1 * Math.exp(LP2_S1 * 0.01) + LP2_K2 * Math.exp(LP2_S2 * 0.01);

const LP3 = { V: 10, L: 1, R: 3300, C: 10e-6 };

const LP3_DI = LP3.V / LP3.L;

const LP_FAST = 1 / (rlc(3301, 1, 10e-6).alpha + Math.sqrt(rlc(3301, 1, 10e-6).alpha ** 2 - 1e5));

// ---------------------------------------------------------------- derinleşme (üniversite düzeyi)
const sg = (v, d = 2) => fmt(v, d).replace('-', '−');

/** Durum uzayında RK4 (x: dizi, f: (x) => türev dizisi) */
const rk4 = (f, x0, dt, n) => {
  let x = [...x0];
  for (let k = 0; k < n; k++) {
    const k1 = f(x);
    const k2 = f(x.map((v, i) => v + (dt / 2) * k1[i]));
    const k3 = f(x.map((v, i) => v + (dt / 2) * k2[i]));
    const k4 = f(x.map((v, i) => v + dt * k3[i]));
    x = x.map((v, i) => v + (dt / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]));
  }
  return x;
};

// 15.1 derinleşme: şarj enerjisi, sızıntılı kondansatör
const EN = { V: 10, C: 100e-6 };

const EN_ROWS = [100, 1000, 10000].map((R) => {
  const tau = R * EN.C;
  const n = 20000;
  const dt = (10 * tau) / n;
  const W = Array.from({ length: n }, (_, k) => (EN.V / R) ** 2 * Math.exp((-2 * (k + 0.5) * dt) / tau) * R * dt).reduce((a, b) => a + b, 0);
  return [R >= 1000 ? `${R / 1000} kΩ` : `${R} Ω`, `${ms(tau, 0)} ms`, `${fmt((EN.V / R) * 1000, 1)} mA`, fmt(W * 1000, 3)];
});

const RX = { V: 10, R: 100e3, C: 10e-6, Rp: 1e6, t: 1 };

const RX_VINF = (RX.V * RX.Rp) / (RX.R + RX.Rp);

const RX_TAU = (RX.C * RX.R * RX.Rp) / (RX.R + RX.Rp);

const RX_V = RX_VINF * (1 - Math.exp(-RX.t / RX_TAU));

const RX_NUM = rk4(([v]) => [((RX.V - v) / RX.R - v / RX.Rp) / RX.C], [0], 1e-3, Math.round(RX.t / 1e-3))[0];

const RX_T9 = RX_TAU * Math.log(RX_VINF / (RX_VINF - 9));

const RX_T9i = RX.R * RX.C * Math.log(RX.V / (RX.V - 9));

// 15.2 derinleşme: kenetleme ve söndürme süresi
const RLX = { V: 24, L: 0.05, R: 24, Vz: 33, Vd: 0.7 };

const RLX_I0 = RLX.V / RLX.R;

const RLX_TAU = RLX.L / RLX.R;

const rlxT0 = (Vk) => RLX_TAU * Math.log(1 + (RLX.R * RLX_I0) / Vk);

const rlxI = (Vk, t) => Math.max(0, (RLX_I0 + Vk / RLX.R) * Math.exp(-t / RLX_TAU) - Vk / RLX.R);

const CLAMPS = [
  { Vk: RLX.Vd, label: 'yalnız diyot (0,7 V)' },
  { Vk: 12 + RLX.Vd, label: 'diyot + 12 V Zener' },
  { Vk: RLX.Vz + RLX.Vd, label: 'diyot + 33 V Zener' },
];

const RLX_K = RLX.Vz + RLX.Vd;

const RLX_T0 = rlxT0(RLX_K);

const RLX_Q = RLX_TAU * RLX_I0 - (RLX_K / RLX.R) * RLX_T0; // ∫ i dt (A·s)

const RLX_EZ = RLX.Vz * RLX_Q;

const RLX_ED = RLX.Vd * RLX_Q;

const RLX_E = 0.5 * RLX.L * RLX_I0 ** 2;

const RLX_NUM = (() => {
  let i = RLX_I0;
  let t = 0;
  const dt = 1e-7;
  while (i > 0) {
    i -= (dt * (RLX.R * i + RLX_K)) / RLX.L;
    t += dt;
  }
  return t;
})();

const clampPlot = plot({
  series: CLAMPS.map((c) => ({ pts: Array.from({ length: 161 }, (_, k) => [k * 0.05, rlxI(c.Vk, k * 0.05e-3)]), label: c.label })),
  x0: 0,
  x1: 8,
  y0: 0,
  y1: 1.05,
  xlabel: 'kesimden sonra t (ms)',
  ylabel: 'i / I₀',
  vlines: [{ x: RLX_TAU * 1000, label: 'τ' }],
});

const CLAMP_ROWS = CLAMPS.map((c) => [c.label, `${fmt(rlxT0(c.Vk) * 1000, 2)} ms`, `${fmt(RLX.V + c.Vk, 1)} V`]);

// 15.3 derinleşme: faz düzlemi ve paralel RLC doğal cevabı
const dStepN = (z, t) => (Math.abs(z - 1) < 1e-9 ? t * Math.exp(-t) : (Math.exp(-z * t) * Math.sin(Math.sqrt(1 - z * z) * t)) / Math.sqrt(1 - z * z));

const phasePlot = plot({
  series: [0.2, 1].map((z) => ({ pts: Array.from({ length: 301 }, (_, k) => { const t = k * 0.1; return [stepN(z, t) - 1, dStepN(z, t)]; }), label: `ζ = ${fmt(z, 1)}` })),
  x0: -1.1,
  x1: 0.7,
  y0: -0.7,
  y1: 1,
  xlabel: 'v_C / V − 1',
  ylabel: 'i / (ω₀·C·V)',
  hlines: [{ y: 0 }],
  vlines: [{ x: 0 }],
  marks: [{ x: -1, y: 0, label: 't = 0' }],
});

const PX = { R: 200, L: 10e-3, C: 1e-6, v0: 10, i0: 0, t: 0.2e-3 };

const PX_A = 1 / (2 * PX.R * PX.C);

const PX_W0 = 1 / Math.sqrt(PX.L * PX.C);

const PX_Z = PX_A / PX_W0;

const PX_WD = PX_W0 * Math.sqrt(1 - PX_Z ** 2);

const PX_DV0 = -(PX.v0 / PX.R + PX.i0) / PX.C;

const PX_B2 = (PX_DV0 + PX_A * PX.v0) / PX_WD;

const PX_V = Math.exp(-PX_A * PX.t) * (PX.v0 * Math.cos(PX_WD * PX.t) + PX_B2 * Math.sin(PX_WD * PX.t));

const PX_RK = rk4(([v, iL]) => [-(v / PX.R + iL) / PX.C, v / PX.L], [PX.v0, PX.i0], 1e-7, 2000)[0];

const PX_Q = PX.R * Math.sqrt(PX.C / PX.L);

const LD_Z = Math.log(2) / Math.sqrt(4 * Math.PI ** 2 + Math.log(2) ** 2);

// 15.4 derinleşme: zaman domeni ölçütleri tablosu ve tolerans
const riseN = (z) => {
  let t10 = null;
  for (let t = 0; t < 40; t += 0.001) {
    const y = stepN(z, t);
    if (t10 == null && y >= 0.1) t10 = t;
    if (y >= 0.9) return t - t10;
  }
  return NaN;
};

const SPEC = [0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1].map((z) => {
  const p = rlc(2 * z, 1, 1); // ω₀ = 1
  return { z, mp: p.Mp, tp: z < 1 ? Math.PI / p.wd : null, tr: riseN(z), ts: settle(z) };
});

const SPEC_ROWS = SPEC.map((s) => [fmt(s.z, 1), `%${fmt(s.mp * 100, 1)}`, s.tp ? fmt(s.tp, 2) : '—', fmt(s.tr, 2), fmt(s.ts, 2)]);

const SPEC_OF = (z) => SPEC.find((s) => Math.abs(s.z - z) < 1e-9);

const TX5 = { L: 47e-3, C: 1e-6, z: 0.7, tL: 0.1, tC: 0.1, tR: 0.01 };

const TX5_RC = 2 * TX5.z * Math.sqrt(TX5.L / TX5.C);

const TX5_R = 300; // E24

const zOf = (R, L, C) => (R / 2) * Math.sqrt(C / L);

const TX5_Z = zOf(TX5_R, TX5.L, TX5.C);

const TX5_ZLO = zOf(TX5_R * (1 - TX5.tR), TX5.L * (1 + TX5.tL), TX5.C * (1 - TX5.tC));

const TX5_ZHI = zOf(TX5_R * (1 + TX5.tR), TX5.L * (1 - TX5.tL), TX5.C * (1 + TX5.tC));

const mpOf = (z) => Math.exp((-Math.PI * z) / Math.sqrt(1 - z * z));

const TX5_LIN = TX5.tR + 0.5 * TX5.tC + 0.5 * TX5.tL;

// 15.5 derinleşme: karmaşık kutuplu kısmi kesirler
const cm = (a, b) => ({ re: a.re * b.re - a.im * b.im, im: a.re * b.im + a.im * b.re });

const cdv = (a, b) => {
  const d = b.re ** 2 + b.im ** 2;
  return { re: (a.re * b.re + a.im * b.im) / d, im: (a.im * b.re - a.re * b.im) / d };
};

const LX = { V: 10, v0: 2, R: 12, L: 10e-3, C: 100e-6, t: 1e-3 };

const LX_A = LX.R / (2 * LX.L);

const LX_W0 = 1 / Math.sqrt(LX.L * LX.C);

const LX_WD = Math.sqrt(LX_W0 ** 2 - LX_A ** 2);

const LX_S1 = { re: -LX_A, im: LX_WD };

// K = (V − v₀)·ω₀² / [s₁·(s₁ − s₂)],  s₁ − s₂ = 2jω_d
const LX_K = cdv({ re: (LX.V - LX.v0) * LX_W0 ** 2, im: 0 }, cm(LX_S1, { re: 0, im: 2 * LX_WD }));

const LX_KM = Math.hypot(LX_K.re, LX_K.im);

const LX_KA = Math.atan2(LX_K.im, LX_K.re);

const LX_VT = LX.V + 2 * LX_KM * Math.exp(-LX_A * LX.t) * Math.cos(LX_WD * LX.t + LX_KA);

const LX_RK = rk4(([v, i]) => [i / LX.C, (LX.V - LX.R * i - v) / LX.L], [LX.v0, 0], 1e-7, Math.round(LX.t / 1e-7))[0];

const LX_IAMP = (LX.V - LX.v0) / (LX.L * LX_WD);

const LX_TM = Math.atan2(LX_WD, LX_A) / LX_WD;

const LX_IMAX = LX_IAMP * Math.exp(-LX_A * LX_TM) * Math.sin(LX_WD * LX_TM);

const LX_ROWS = [
  ['s = 0', fmt(LX.V, 2), '—', `${fmt(LX.V, 0)} V (son değer)`],
  [`s₁ = −${fmt(LX_A, 0)} + j${fmt(LX_WD, 0)}`, `${sg(LX_K.re)} ${LX_K.im < 0 ? '−' : '+'} j${fmt(Math.abs(LX_K.im))}`, `${fmt(LX_KM)}∠${sg((LX_KA * 180) / Math.PI, 1)}°`, `2|K|·e^(−${fmt(LX_A, 0)}t)·cos(${fmt(LX_WD, 0)}t + ∠K)`],
  [`s₂ = −${fmt(LX_A, 0)} − j${fmt(LX_WD, 0)}`, `${sg(LX_K.re)} ${LX_K.im < 0 ? '+' : '−'} j${fmt(Math.abs(LX_K.im))}`, `${fmt(LX_KM)}∠${sg((-LX_KA * 180) / Math.PI, 1)}°`, 's₁ teriminin eşleniği'],
];

const DEEP15 = {
  rc: {
    body: [
      { h: 'Derinleşme: şarjın enerji bedeli, bant genişliği ve gerçek kondansatör' },
      { p: '**Şarjın enerji bedeli.** V kaynağı boş C’yi R üzerinden doldururken kaynağın verdiği enerji W_k = ∫V·i dt = V·Q = C·V²’dir. Kondansatörde depolanan ise ½·C·V²’dir. Geri kalan ½·C·V² dirençte ısıya döner ve bu, şaşırtıcı biçimde **R’den bağımsızdır**: R küçülünce akım büyür ama süre kısalır; ∫i²R dt değişmez. Adım kaynakla doldurmanın verimi her zaman %50’dir.' },
      { formula: 'W_R = ∫₀^∞ i²·R dt = ∫₀^∞ (V/R)²·e^(−2t/τ)·R dt = (V²/R)·(τ/2) = ½·C·V²' },
      { table: { head: ['R', 'τ', 'i(0⁺)', 'W_R (mJ), sayısal integral'], rows: EN_ROWS } },
      { p: `${EN.V} V, ${fmt(EN.C * 1e6, 0)} µF; integral 0–10τ aralığında 20 000 adımla alındı. ½·C·V² = ${fmt(0.5 * EN.C * EN.V ** 2 * 1000, 3)} mJ: direnç 100 kat değişse de kayıp aynı.` },
      { p: 'Bu sonuç CMOS sayısal devrelerin güç tüketimini açıklar: her çıkış geçişinde yük kapasitesi doldurulur ya da boşaltılır ve geçiş başına ½·C·V² ısıya döner; dinamik güç P ≈ α·C·V²·f’dir (α: geçiş etkinliği). Tasarruf R’yi değiştirerek değil, V’yi ya da f’yi düşürerek yapılır. Kaybı azaltmanın tek yolu kondansatörü adım yerine yavaş yükselen bir kaynakla doldurmaktır (adyabatik şarj): rampanın süresi τ’dan çok uzunsa dirençteki kayıp küçülür.' },
      { p: '**Zamanda ve frekansta aynı devre.** RC alçak geçiren süzgecin −3 dB frekansı f_c = 1/(2πτ)’dur. Adım cevabının %10’dan %90’a yükselme süresi t_r = τ·ln 9 ≈ 2,2·τ’dur. İkisi çarpılırsa t_r·f_c = ln 9/(2π) ≈ 0,35 çıkar. Bu bağıntı ölçü aleti seçiminde kullanılır: 100 MHz bant genişlikli bir osiloskop yaklaşık 3,5 ns’lik bir yükselme süresine sahiptir ve daha hızlı kenarları olduğundan yavaş gösterir.' },
      { p: '**Keyfî giriş: konvolüsyon.** Adım cevabını bilmek her girişin cevabını bilmektir. RC’nin dürtü cevabı h(t) = (1/τ)·e^(−t/τ)’dur ve herhangi bir giriş için v_C(t) = ∫₀^t h(t − λ)·v(λ) dλ. Rampa girişte (v = k·t) bu integral v_C = k·[t − τ·(1 − e^(−t/τ))] verir: geçici hal sönünce çıkış girişi tam τ kadar **gecikmeyle** izler. 15.5’teki Laplace dönüşümü bu integrali çarpmaya çevirir.' },
      { p: '**Gerçek kondansatör.** Elektrolitik kondansatörün paralel bir sızıntı direnci R_p (MΩ mertebesi, sıcaklıkla düşer) ve seri bir ESR’si vardır. R_p kondansatöre paralel bir yük gibidir: son değer V·R_p/(R + R_p)’ye iner ve τ = C·(R‖R_p) olur. ESR ise anahtar kapandığı an i(0⁺)·ESR kadar bir **basamak** üretir; anahtarlamalı güç kaynaklarında çıkış dalgalanmasının büyük kısmı bu basamaktır. Simülatörde ESR ve sızıntı modellenmez.' },
      { example: { title: 'Örnek 4: sızıntılı kondansatör', q: `${RX.V} V kaynak R = 100 kΩ üzerinden C = 10 µF’lık bir elektrolitik kondansatörü dolduruyor. Kondansatörün sızıntısı paralel R_p = 1 MΩ ile modelleniyor. (a) Son değer ve τ nedir? (b) t = ${RX.t} s’de v_C kaçtır? (c) v_C kaç saniyede 9 V’a ulaşır; ideal kondansatörle karşılaştır.`, steps: [`Kondansatörün uçlarından Thevenin eşdeğeri: V_th = ${RX.V}·R_p/(R + R_p) = ${RX.V}·1/1,1 ≈ ${fmt(RX_VINF, 3)} V; R_th = R‖R_p ≈ ${fmt((RX.R * RX.Rp) / (RX.R + RX.Rp) / 1000, 2)} kΩ.`, `τ = R_th·C ≈ ${fmt((RX.R * RX.Rp) / (RX.R + RX.Rp) / 1000, 2)} kΩ · 10 µF ≈ ${fmt(RX_TAU, 3)} s (ideal kondansatörde ${fmt(RX.R * RX.C, 1)} s).`, `(b) v_C(${RX.t} s) = ${fmt(RX_VINF, 3)}·(1 − e^(−${RX.t}/${fmt(RX_TAU, 3)})) = ${fmt(RX_VINF, 3)}·(1 − ${fmt(Math.exp(-RX.t / RX_TAU), 4)}) ≈ ${fmt(RX_V, 3)} V.`, `(c) ${fmt(RX_VINF, 3)}·(1 − e^(−t/τ)) = 9 ⇒ t = τ·ln[${fmt(RX_VINF, 3)}/(${fmt(RX_VINF, 3)} − 9)] ≈ ${fmt(RX_T9, 2)} s.`, `İdeal kondansatörle: t = RC·ln(10/1) ≈ ${fmt(RX_T9i, 2)} s. Sızıntı, son değeri 9 V’a çok yaklaştırdığı için 9 V’a varış yaklaşık ${fmt(RX_T9 / RX_T9i, 1)} kat uzar.`, `Sağlama: durum denklemi C·dv/dt = (V − v)/R − v/R_p sayısal (RK4, 1 ms adım) çözülünce t = ${RX.t} s’de ${fmt(RX_NUM, 3)} V bulunur.`], result: `v_C(∞) ≈ ${fmt(RX_VINF, 2)} V, τ ≈ ${fmt(RX_TAU, 3)} s, v_C(${RX.t} s) ≈ ${fmt(RX_V, 2)} V; 9 V’a varış ≈ ${fmt(RX_T9, 1)} s (ideal ${fmt(RX_T9i, 1)} s). Son değere yakın eşiklerde sızıntı zamanlamayı büyük ölçüde bozar.`, verify: [RX_V, RX_NUM, 1e-4] } },
      { box: 'design', title: 'Güç açılışı reset devresi', text: 'Bir mikrodenetleyicinin besleme gerilimi 0’dan 3,3 V’a yaklaşık 1 ms’de yükseliyor. RESET pini 0,7·V_DD’nin altındayken düşük kabul ediliyor ve besleme oturduktan sonra en az 20 ms düşük kalmalı. Pinin içinde değeri 30–60 kΩ arasında değişebilen bir pull-up direnci var. **İsterler:** en kötü durumda reset süresi ≥ 20 ms, en iyi durumda ≤ 200 ms. **Kısıtlar:** kondansatör %20 toleranslı seramik. **İpucu:** dış R ile iç pull-up paralel çalışır; τ’yu Thevenin direnciyle hesapla ve eşiğe varış için t = τ·ln[1/(1 − 0,7)] ≈ 1,2·τ bağıntısını kullan. Kısa bir besleme kesintisinden sonra kondansatörün hızla boşalması için R’ye ters paralel bir diyot ekle ve bu olmadan ne olacağını açıkla.' },
      { box: 'read', text: 'Hayt–Kemmerly–Durbin, *Engineering Circuit Analysis*: temel RL ve RC devreleri. Nilsson–Riedel, *Electric Circuits*: birinci derece RL ve RC devrelerinin cevabı. Horowitz–Hill, *The Art of Electronics*: kondansatörler ve RC devreleri, yükselme süresi ile bant genişliği ilişkisi.' },
    ],
    recap: 'Adım kaynakla şarjda dirençte harcanan enerji R’den bağımsız olarak ½CV²’dir; t_r ≈ 2,2τ ve t_r·f_c ≈ 0,35. Sızıntı (R_p) son değeri ve τ’yu küçültür.',
    check: [
      { q: '100 µF’lık boş kondansatör 12 V’a 10 Ω üzerinden dolduruluyor. Dirençte ne kadar enerji harcanır? Direnç 1 kΩ olsaydı?', a: `½·C·V² = ½ · 100·10⁻⁶ · 144 = ${fmt(0.5 * 100e-6 * 144 * 1000, 1)} mJ. Sonuç R’den bağımsızdır: 1 kΩ’da da ${fmt(0.5 * 100e-6 * 144 * 1000, 1)} mJ, yalnız şarj 100 kat uzun sürer.` },
      { q: 'τ = 1 µs olan bir RC süzgecin yükselme süresi ve −3 dB frekansı nedir?', a: `t_r = τ·ln 9 ≈ ${fmt(Math.log(9), 2)} µs; f_c = 1/(2πτ) ≈ ${fmt(1 / (2 * Math.PI * 1e-6) / 1000, 0)} kHz. Çarpımları ≈ 0,35.` },
    ],
  },
  rl: {
    body: [
      { h: 'Derinleşme: kenetleme gerilimi ve söndürme süresi' },
      { p: 'Yukarıda serbest geçiş diyotunun bobin gerilimini güvenli tuttuğunu ama rölenin bırakmasını geciktirdiğini gördük. Nedenini sayıyla görelim. Anahtar açıldıktan sonra akım bobin–diyot–(varsa) kenetleme elemanı halkasında döner. Halkadaki toplam karşı gerilim V_k (diyot düşümü artı varsa Zener gerilimi), sargı direnci R ise:' },
      { formula: 'L·di/dt = −(R·i + V_k)   →   i(t) = (I₀ + V_k/R)·e^(−t/τ) − V_k/R\nAkımın sıfıra indiği an:   t₀ = τ · ln(1 + R·I₀ / V_k),   τ = L/R', where: 'Diyot akım sıfıra inince kesime girer; akım bundan sonra sıfır kalır. V_k → 0 için t₀ → ∞: diyot düşümü olmasaydı akım yalnız üstel olarak sönerdi.' },
      { p: 'V_k küçükse (yalnız diyot, ≈ 0,7 V) logaritmanın içi büyür ve söndürme birkaç τ sürer. Diyota seri bir Zener eklenirse V_k büyür ve akım neredeyse doğrusal olarak, di/dt ≈ −V_k/L hızıyla söner: V_k ≫ R·I₀ iken t₀ ≈ L·I₀/V_k. Bedeli anahtarın gördüğü gerilimdir: kesim anında anahtar V + V_k’ye dayanmalıdır. Hızlı bırakma ile anahtar gerilimi arasında doğrudan bir değiş tokuş vardır. Hangi seçenek olursa olsun bobinin enerjisi ½·L·I₀² halkada (sargı direnci, diyot ve Zener) harcanır.' },
      { fig: clampPlot, caption: `24 V’luk solenoid: L = 50 mH, R = 24 Ω, I₀ = 1 A, τ ≈ ${fmt(RLX_TAU * 1000, 2)} ms. Kenetleme gerilimi büyüdükçe akım daha dik ve doğrusala yakın söner.` },
      { table: { head: ['Kenetleme', 't₀ (akım sıfır)', 'Anahtarın gördüğü tepe gerilim'], rows: CLAMP_ROWS } },
      { h: 'Derinleşme: gerçek bobin' },
      { list: ['**Doygunluk:** demir ya da ferrit çekirdekte akım belli bir değeri geçince çekirdek doyar, L hızla düşer ve di/dt = V/L sıçrar. Anahtarlamalı güç kaynaklarında bu, akımın kontrolsüz yükselmesi ve anahtarın hasarı demektir; bobin seçilirken doyma akımı tepe akımın üstünde olmalıdır.', '**Sargılar arası kapasite:** bobin kendi kapasitesiyle bir **öz rezonans frekansı** (SRF) oluşturur; bu frekansın üstünde kondansatör gibi davranır. Kenetlemesiz kesimde gözlenen yüksek frekanslı sönümlü çınlama bu kapasiteden gelir; tepe gerilimi de L·di/dt formülünün öngördüğü sonsuz değer yerine enerji dengesiyle sınırlanır: ½·L·I₀² ≈ ½·C_p·V².', '**Çekirdek kaybı:** histerezis ve girdap akımları, frekansla artan bir paralel direnç gibi davranır ve Q’yu düşürür.', 'Simülatörde bu üç etki de modellenmez: bobin ideal L ile seri sargı direncidir.'] },
      { example: { title: 'Örnek 4: solenoid valfte diyot ve Zener kenetleme', q: `${RLX.V} V’luk bir solenoid valf: L = 50 mH, sargı direnci 24 Ω, MOSFET ile sürülüyor. Kesimde akım (a) yalnız bir serbest geçiş diyotu (0,7 V) ile, (b) diyota seri ${RLX.Vz} V’luk bir Zener ile kenetleniyor. Her durumda akımın sıfıra inme süresini ve MOSFET’in gördüğü tepe gerilimi bul; (b)’de bobin enerjisinin nereye gittiğini hesapla.`, steps: [`I₀ = ${RLX.V}/${RLX.R} = ${fmt(RLX_I0, 0)} A, τ = L/R = ${fmt(RLX_TAU * 1000, 3)} ms, bobin enerjisi ½·L·I₀² = ${fmt(RLX_E * 1000, 0)} mJ.`, `(a) V_k = 0,7 V: t₀ = τ·ln(1 + 24·1/0,7) = ${fmt(RLX_TAU * 1000, 3)} · ${fmt(Math.log(1 + (RLX.R * RLX_I0) / RLX.Vd), 3)} ≈ ${fmt(rlxT0(RLX.Vd) * 1000, 2)} ms. MOSFET ≈ ${fmt(RLX.V + RLX.Vd, 1)} V görür.`, `(b) V_k = ${fmt(RLX_K, 1)} V: t₀ = τ·ln(1 + 24/${fmt(RLX_K, 1)}) = ${fmt(RLX_TAU * 1000, 3)} · ${fmt(Math.log(1 + (RLX.R * RLX_I0) / RLX_K), 4)} ≈ ${fmt(RLX_T0 * 1000, 2)} ms: ${fmt(rlxT0(RLX.Vd) / RLX_T0, 1)} kat hızlı. MOSFET ≈ ${fmt(RLX.V + RLX_K, 1)} V görür; 60 V’luk bir parça sınırda kalır, 75–100 V’luk seçilir.`, `Söndürme süresince geçen yük: ∫i dt = τ·I₀ − (V_k/R)·t₀ = ${fmt(RLX_TAU * 1000, 3)} − ${fmt(RLX_K / RLX.R, 3)} · ${fmt(RLX_T0 * 1000, 3)} ≈ ${fmt(RLX_Q * 1000, 3)} mC.`, `Enerji dağılımı: Zener ${RLX.Vz}·${fmt(RLX_Q * 1000, 3)} ≈ ${fmt(RLX_EZ * 1000, 1)} mJ, diyot ≈ ${fmt(RLX_ED * 1000, 2)} mJ, sargı direnci kalan ≈ ${fmt((RLX_E - RLX_EZ - RLX_ED) * 1000, 1)} mJ. Yalnız diyotta ise enerjinin çoğu sargı direncinde harcanır.`, `Sağlama: L·di/dt = −(R·i + V_k) denklemi 0,1 µs adımla sayısal integre edilince akım ${fmt(RLX_NUM * 1000, 3)} ms’de sıfıra iner.`], result: `(a) t₀ ≈ ${fmt(rlxT0(RLX.Vd) * 1000, 1)} ms, ${fmt(RLX.V + RLX.Vd, 1)} V; (b) t₀ ≈ ${fmt(RLX_T0 * 1000, 2)} ms, ${fmt(RLX.V + RLX_K, 1)} V. Zener hızlı bırakma sağlar, karşılığında anahtar ve Zener daha çok zorlanır.`, verify: [RLX_T0, RLX_NUM, 1e-3] } },
      { box: 'design', title: 'Solenoid kilit sürücüsü', text: '12 V, 0,5 A’lik bir solenoid kilit (L ≈ 80 mH, sargı direnci 24 Ω) lojik seviyeli bir MOSFET’le (V_DS,max = 30 V) sürülecek. **İsterler:** kilit, sinyal kesildikten sonra en geç 3 ms içinde bırakmalı (akım tutma akımının, ör. 0,1 A’in altına inmeli); MOSFET’in gördüğü gerilim %20 payla sınırın altında kalmalı. **İpucu:** t₀ formülünü sıfır yerine 0,1 A’e inme süresi için yeniden türet. Yalnız diyot, diyot + Zener ve RC söndürücü (snubber) seçeneklerini V + V_k ≤ 24 V sınırıyla karşılaştır. Seçtiğin Zener’in darbe enerjisini ve kilit saniyede bir çalışırsa ortalama gücünü hesapla.' },
      { box: 'read', text: 'Hayt–Kemmerly–Durbin, *Engineering Circuit Analysis*: RL devreleri ve doğal cevap. Horowitz–Hill, *The Art of Electronics*: endüktif yüklerin anahtarlanması ve endüktif tepme (inductive kick). Mohan–Undeland–Robbins, *Power Electronics: Converters, Applications, and Design*: söndürücü (snubber) devreleri.' },
    ],
    recap: 'Kenetleme gerilimi V_k büyüdükçe bobin akımı hızlı söner: t₀ = τ·ln(1 + R·I₀/V_k). Bedeli, anahtarın V + V_k’ye dayanmasıdır; ½LI₀² her durumda halkada harcanır.',
    check: [
      { q: 'Serbest geçiş diyotuna seri bir Zener eklemek rölenin bırakmasını neden hızlandırır?', a: 'Halkadaki karşı gerilim V_k büyür; akım di/dt ≈ −V_k/L hızıyla, neredeyse doğrusal söner. t₀ = τ·ln(1 + R·I₀/V_k) V_k büyüdükçe küçülür.' },
      { q: 'Zener kenetlemeli bir devrede anahtar hangi gerilime dayanmalıdır?', a: `Besleme artı kenetleme gerilimi: V + V_Z + V_D. Örnek 4’te ${fmt(RLX.V + RLX_K, 1)} V; anma gerilimi bunun belirgin biçimde üstünde bir MOSFET seçilir.` },
    ],
  },
  rlc: {
    body: [
      { h: 'Derinleşme: durum uzayı ve faz düzlemi' },
      { p: 'İkinci derece denklemi iki birinci derece denkleme bölmek genel bir yöntemdir. Enerji depolarının değişkenleri (kondansatör gerilimi, bobin akımı) **durum değişkenleri**dir: t anındaki değerleri, girişle birlikte, devrenin geleceğini tümüyle belirler. Seri RLC için x = [v_C, i]ᵀ alınırsa:' },
      { formula: 'd/dt [v_C ; i] = [ 0 , 1/C ; −1/L , −R/L ] · [v_C ; i] + [ 0 ; 1/L ] · V\niz(A) = −R/L = −2α        det(A) = 1/(LC) = ω₀²', where: 'A matrisinin özdeğerleri det(sI − A) = s² + 2α·s + ω₀² = 0’ın kökleridir: karakteristik denklemle aynı.' },
      { p: 'Bu biçimin üç yararı var. (1) n enerji depolu her devre n boyutlu bir ẋ = A·x + B·u sistemine dönüşür; sayısal integrasyon yöntemleri (Euler, trapez, Runge–Kutta) doğrudan uygulanır. (2) Özdeğerler kutuplardır; iz ve determinant α ile ω₀’ı hemen verir. (3) **Faz düzlemi** çizilebilir: v_C’ye karşı i. Az sönümlü cevap son değere doğru içe kıvrılan bir spiraldir; her tur bir salınım periyodudur.' },
      { fig: phasePlot, caption: 'Faz düzlemi (ω₀ = 1’e normalize): yatay eksen son değerden sapma, dikey eksen akım. ζ = 0,2 cevabı başlangıç noktasından (−1, 0) son değere (0, 0) spiral çizerek gelir; her yatay eksen kesişimi akımın sıfır olduğu bir tepe ya da çukurdur. ζ = 1 eğrisi tek bir yay çizer ve ekseni geçmez.' },
      { h: 'Derinleşme: paralel RLC ve logaritmik azalma' },
      { p: '**Paralel RLC.** R, L ve C aynı iki düğüm arasındaysa KAY yazılır: C·dv/dt + v/R + i_L = I. Bu, seri RLC’nin **dualidir** (14.2): karakteristik denklem yine s² + 2αs + ω₀² = 0 ve ω₀ = 1/√(LC) aynıdır; ama α = 1/(2RC) olur. Fark önemli bir yerdedir: paralel devrede R **büyüdükçe** sönüm azalır (R → ∞: kayıpsız LC tankı), seri devrede R küçüldükçe azalır.' },
      { formula: 'Seri:     α = R/(2L),   ζ = (R/2)·√(C/L),   Q = 1/(2ζ) = (1/R)·√(L/C)\nParalel:  α = 1/(2RC),  ζ = (1/(2R))·√(L/C),  Q = R·√(C/L)' },
      { p: '**Logaritmik azalma.** Osiloskopta bir periyot arayla iki tepenin oranı x₁/x₂ = e^(α·T_d)’dir. Doğal logaritması δ = ln(x₁/x₂) = 2πζ/√(1 − ζ²) **logaritmik azalma**dır ve ζ’yı ölçmenin en sağlam yoludur: tek bir aşmayı değil birçok tepeyi kullanır, son değerin bilinmesini gerektirmez. n periyot arayla ölçülen tepeler için δ = (1/n)·ln(x₀/x_n); ters çevirince ζ = δ/√(4π² + δ²) ≈ δ/(2π).' },
      { example: { title: 'Örnek 4: paralel RLC’nin doğal cevabı', q: `Paralel RLC: R = ${PX.R} Ω, L = 10 mH, C = 1 µF. Kondansatör başlangıçta ${PX.v0} V’a dolu, bobin akımı sıfır; kaynak yok. α, ω₀, ζ ve ω_d’yi bul; v(t)’yi yaz ve t = 0,2 ms’deki gerilimi hesapla. Başlangıç türevini durum değişkenlerinden nasıl bulduğunu göster.`, steps: [`α = 1/(2RC) = ${fmt(PX_A, 0)} s⁻¹, ω₀ = 1/√(LC) = ${fmt(PX_W0, 0)} rad/s, ζ = α/ω₀ = ${fmt(PX_Z, 2)} (az sönümlü), ω_d = ω₀·√(1 − ζ²) ≈ ${fmt(PX_WD, 0)} rad/s. Q = R·√(C/L) = ${fmt(PX_Q, 1)}.`, `v(t) = e^(−αt)·(B₁·cos ω_d t + B₂·sin ω_d t); v(0) = ${PX.v0} V ⇒ B₁ = ${PX.v0}.`, `Başlangıç türevi KAY’dan: C·dv/dt(0⁺) = −v(0)/R − i_L(0) = −${fmt((PX.v0 / PX.R) * 1000, 0)} mA ⇒ dv/dt(0⁺) = ${sg(PX_DV0, 0)} V/s. Türev yalnız durum değişkenlerinin (v_C(0), i_L(0)) başlangıç değerlerinden bulunur.`, `dv/dt(0) = −α·B₁ + ω_d·B₂ ⇒ B₂ = (${sg(PX_DV0, 0)} + ${fmt(PX_A * PX.v0, 0)}) / ${fmt(PX_WD, 0)} ≈ ${sg(PX_B2, 3)}.`, `t = 0,2 ms: e^(−αt) = e^(−${fmt(PX_A * PX.t, 1)}) ≈ ${fmt(Math.exp(-PX_A * PX.t), 4)}, ω_d·t ≈ ${fmt(PX_WD * PX.t, 4)} rad ⇒ v ≈ ${fmt(Math.exp(-PX_A * PX.t), 4)}·(${PX.v0}·(${sg(Math.cos(PX_WD * PX.t), 4)}) ${PX_B2 < 0 ? '−' : '+'} ${fmt(Math.abs(PX_B2), 3)}·${fmt(Math.sin(PX_WD * PX.t), 4)}) ≈ ${sg(PX_V, 3)} V.`, `Sağlama: durum denklemleri dv/dt = −(v/R + i_L)/C, di_L/dt = v/L RK4 ile (0,1 µs adım) çözülünce ${sg(PX_RK, 3)} V çıkar.`], result: `v(t) = e^(−${fmt(PX_A, 0)}t)·[${PX.v0}·cos(${fmt(PX_WD, 0)}t) ${PX_B2 < 0 ? '−' : '+'} ${fmt(Math.abs(PX_B2), 2)}·sin(${fmt(PX_WD, 0)}t)] V; v(0,2 ms) ≈ ${sg(PX_V, 2)} V. Gerilim yarım periyottan kısa sürede işaret değiştirdi: enerji bobine geçti.`, verify: [PX_V, PX_RK, 1e-4] } },
      { box: 'design', title: 'Kablodaki çınlamayı bastırmak', text: 'Bir saat sinyali 20 cm’lik bir kabloyla taşınıyor; kablonun ve konnektörün toplam endüktansı ≈ 200 nH, alıcı girişinin kapasitesi ≈ 50 pF, sürücünün çıkış direnci 10 Ω. **İsterler:** alıcıdaki aşma ≤ %5; %10–90 yükselme süresi ≤ 15 ns. **Kısıtlar:** yalnız sürücü çıkışına seri bir direnç ekleyebilirsin. **İpucu:** sistemi seri RLC olarak modelle; ζ’yı aşma isteğinden bul, toplam R’yi 2ζ·√(L/C)’den hesapla ve yükselme süresini 15.4’teki tabloyla kontrol et. İki istek çelişirse hangisinden ödün verirsin? Kablo uzadıkça bu toplu model neden geçerliliğini yitirir (iletim hattı)?' },
      { box: 'read', text: 'Hayt–Kemmerly–Durbin, *Engineering Circuit Analysis*: RLC devresi, kaynaksız ve adım cevapları. Nilsson–Riedel, *Electric Circuits*: RLC devrelerinin doğal ve adım cevabı. Ogata, *Modern Control Engineering*: durum uzayı gösterimi, özdeğerler ve faz düzlemi.' },
    ],
    recap: 'Durum değişkenleri (v_C, i_L) ile ẋ = A·x + B·u: iz(A) = −2α, det(A) = ω₀². Paralel RLC’de α = 1/(2RC); logaritmik azalma δ = 2πζ/√(1 − ζ²).',
    check: [
      { q: 'Paralel RLC’de R’yi artırmak sönümü nasıl değiştirir?', a: 'Azaltır: α = 1/(2RC). R → ∞’da kayıpsız bir LC tankı kalır. Seri devrede ise tersine R küçüldükçe sönüm azalır (dualite).' },
      { q: 'Bir periyot arayla ölçülen iki tepenin oranı 2. ζ yaklaşık kaçtır?', a: `δ = ln 2 ≈ 0,693; ζ = δ/√(4π² + δ²) ≈ ${fmt(LD_Z, 3)} (küçük ζ yaklaşığı δ/2π ≈ ${fmt(Math.log(2) / (2 * Math.PI), 3)}).` },
    ],
  },
  sonum: {
    body: [
      { h: 'Derinleşme: zaman domeni ölçütleri' },
      { p: 'Kontrol ve devre tasarımında ikinci derece cevap dört sayıyla tanımlanır: **yükselme süresi** t_r (%10’dan %90’a), **tepe zamanı** t_p = π/ω_d, **aşma** M_p ve **oturma süresi** t_s (%2 bandı). Hepsi yalnız ζ’ya bağlıdır ve 1/ω₀ ile ölçeklenir: ω₀ iki katına çıkarsa bütün süreler yarıya iner, aşma değişmez. Bu yüzden tablolar ω₀·t cinsinden verilir.' },
      { table: { head: ['ζ', 'M_p', 'ω₀·t_p', 'ω₀·t_r (%10–90)', 'ω₀·t_s (%2)'], rows: SPEC_ROWS } },
      { p: 'Normalize adım cevabından sayısal olarak hesaplandı (t_r ve t_s 0,001 ve 0,01 adımlı tarama). t_s sütunundaki düzensizlik, salınım tepelerinin bandın içine girip çıkmasından gelir (yukarıdaki testere dişli grafik).' },
      { p: `Tablo temel değiş tokuşu gösteriyor: ζ küçüldükçe yükselme hızlanır ama aşma ve oturma kötüleşir. ζ = 0,5’te ω₀·t_r ≈ ${fmt(SPEC_OF(0.5).tr, 2)}, ζ = 1’de ${fmt(SPEC_OF(1).tr, 2)}: kritik sönüm, aşmayı sıfırlamanın bedelini yaklaşık ${fmt(SPEC_OF(1).tr / SPEC_OF(0.5).tr, 1)} kat yavaş yükselmeyle öder. Ölçülen aşmadan ζ’ya geçiş ζ = −ln M_p / √(π² + ln² M_p) ile yapılır.` },
      { h: 'Derinleşme: tolerans duyarlılığı ve paralel sönüm' },
      { p: 'Seri RLC’de ζ = (R/2)·√(C/L). Logaritmik türev alınırsa bağıl değişimler toplanır. **Bağıl duyarlılık** S = (∂ζ/ζ)/(∂x/x), her parametrenin yüzde hatasının ζ’ya yüzde kaç yansıdığını söyler:' },
      { formula: 'Δζ/ζ ≈ ΔR/R + ½·ΔC/C − ½·ΔL/L        Δω₀/ω₀ ≈ −½·(ΔL/L + ΔC/C)', where: 'Duyarlılıklar: S_R = 1, S_C = ½, S_L = −½. Birinci dereceden (doğrusal) yaklaşımdır; büyük toleranslarda tam formülle kontrol edilir.' },
      { p: '**En kötü durum analizi** her toleransı ζ’yı aynı yöne iten uca koyar; **istatistiksel (RSS) analiz** ise bağımsız hataların kareleri toplamının karekökünü alır ve daha gerçekçi ama daha iyimser bir aralık verir. %10’luk L ve C ile %1’lik R, en kötü durumda ζ’yı yaklaşık ±%11 oynatır; M_p ζ’ya üstel bağlı olduğundan aşma bu aralıkta kat kat değişebilir.' },
      { p: 'Sönüm yalnız seri dirençle eklenmez. Kondansatöre paralel bir R_p, karakteristik denkleme α katkısı olarak 1/(2R_p·C) ekler; bu, L/(R_p·C) değerinde bir seri dirence eşdeğerdir. Güç elektroniğinde giriş süzgeçleri, DC’de kayıp oluşturmasın diye R_p’ye seri büyük bir kondansatörle (R–C sönüm kolu) bu yolla sönümlendirilir.' },
      { example: { title: 'Örnek 4: toleranslarla ζ ve aşma aralığı', q: `L = ${fmt(TX5.L * 1000, 0)} mH (±%10) ve C = 1 µF (±%10) ile seri RLC’de ζ = ${fmt(TX5.z, 1)} hedefleniyor. (a) Gereken toplam R’yi bul ve E24 serisinden seç. (b) R %1 toleranslıysa en kötü durumda ζ ve aşma hangi aralıkta değişir? (c) Doğrusal duyarlılık formülünün tahminiyle karşılaştır.`, steps: [`(a) R = 2ζ·√(L/C) = 1,4·√(${fmt(TX5.L * 1000, 0)}·10⁻³/10⁻⁶) = 1,4 · ${fmt(Math.sqrt(TX5.L / TX5.C), 1)} ≈ ${fmt(TX5_RC, 1)} Ω. E24’te en yakın değer ${TX5_R} Ω; ζ_nom = (${TX5_R}/2)·√(C/L) ≈ ${fmt(TX5_Z, 3)}, M_p ≈ %${fmt(mpOf(TX5_Z) * 100, 1)}.`, `(b) ζ’yı en çok düşüren uç: R −%1, C −%10, L +%10 ⇒ ζ_min = ${fmt(TX5_Z, 3)} · 0,99 · √(0,9/1,1) ≈ ${fmt(TX5_ZLO, 3)}, M_p ≈ %${fmt(mpOf(TX5_ZLO) * 100, 1)}.`, `ζ’yı en çok artıran uç: R +%1, C +%10, L −%10 ⇒ ζ_max = ${fmt(TX5_Z, 3)} · 1,01 · √(1,1/0,9) ≈ ${fmt(TX5_ZHI, 3)}, M_p ≈ %${fmt(mpOf(TX5_ZHI) * 100, 1)}.`, `(c) Doğrusal tahmin: |Δζ/ζ| ≈ 1·%1 + ½·%10 + ½·%10 = %${fmt(TX5_LIN * 100, 0)} ⇒ ζ ≈ ${fmt(TX5_Z * (1 - TX5_LIN), 3)} … ${fmt(TX5_Z * (1 + TX5_LIN), 3)}. Tam değerlerle (${fmt(TX5_ZLO, 3)} … ${fmt(TX5_ZHI, 3)}) karşılaştırınca %10’luk toleranslarda yaklaşımın yeterli olduğu görülür.`, `Sonuç: aşma %${fmt(mpOf(TX5_ZHI) * 100, 1)} ile %${fmt(mpOf(TX5_ZLO) * 100, 1)} arasında, yani yaklaşık ${fmt(mpOf(TX5_ZLO) / mpOf(TX5_ZHI), 1)} kat değişebilir.`], result: `R = ${TX5_R} Ω; ζ ≈ ${fmt(TX5_ZLO, 2)} … ${fmt(TX5_ZHI, 2)}, M_p ≈ %${fmt(mpOf(TX5_ZHI) * 100, 1)} … %${fmt(mpOf(TX5_ZLO) * 100, 1)}. Aşma sınırı sıkıysa L ve C toleransı (her biri ½ ağırlıklı) R’den önce iyileştirilmelidir.`, verify: [TX5_ZLO, rlc(TX5_R * (1 - TX5.tR), TX5.L * (1 + TX5.tL), TX5.C * (1 - TX5.tC)).zeta, 1e-9] } },
      { box: 'design', title: 'Giriş süzgecinin sönümlendirilmesi', text: 'Bir anahtarlamalı güç kaynağının girişindeki LC süzgeç (L = 22 µH, C = 100 µF seramik, ESR ≈ 2 mΩ) güç açılışında kondansatör gerilimini neredeyse iki katına çıkarıyor. **İsterler:** açılışta aşma ≤ %20; süzgecin anahtarlama frekansındaki (100 kHz) zayıflatması belirgin biçimde azalmasın; DC’de ek kayıp olmasın. **İpucu:** C’ye paralel, seri bağlı bir R_d–C_d kolu ekle; C_d ≫ C seçerek R_d’nin yalnız rezonans çevresinde etkili olmasını sağla. R_d’yi √(L/C) mertebesinden başlat, ζ’yı simülasyonla ayarla ve C_d’nin boyut ve maliyetini değerlendir.' },
      { box: 'read', text: 'Nise, *Control Systems Engineering*: ikinci derece sistemlerin zaman cevabı ölçütleri (t_r, t_p, M_p, t_s). Ogata, *Modern Control Engineering*: geçici cevap analizi. Erickson–Maksimović, *Fundamentals of Power Electronics*: giriş süzgeci tasarımı ve sönümlendirme.' },
    ],
    recap: 'Ölçütler (t_r, t_p, M_p, t_s) yalnız ζ’ya bağlıdır ve 1/ω₀ ile ölçeklenir; seri RLC’de Δζ/ζ ≈ ΔR/R + ½ΔC/C − ½ΔL/L.',
    check: [
      { q: 'Seri RLC’de L %10 artar, C %10 azalırsa ζ yaklaşık yüzde kaç değişir?', a: `Doğrusal yaklaşım: ½·(−%10) − ½·(+%10) = −%10. Tam hesap: √(0,9/1,1) ≈ ${fmt(Math.sqrt(0.9 / 1.1), 3)}, yani −%${fmt((1 - Math.sqrt(0.9 / 1.1)) * 100, 1)}.` },
      { q: 'ζ’yı 0,7’den 0,4’e düşürürsen yükselme süresi, aşma ve oturma süresi nasıl değişir?', a: `Tablodan: ω₀·t_r ${fmt(SPEC_OF(0.7).tr, 2)} → ${fmt(SPEC_OF(0.4).tr, 2)} (hızlanır), M_p %${fmt(SPEC_OF(0.7).mp * 100, 1)} → %${fmt(SPEC_OF(0.4).mp * 100, 1)} (artar), ω₀·t_s ${fmt(SPEC_OF(0.7).ts, 2)} → ${fmt(SPEC_OF(0.4).ts, 2)} (uzar).` },
    ],
  },
  laplace: {
    body: [
      { h: 'Derinleşme: karmaşık kutuplu kısmi kesirler' },
      { p: 'Az sönümlü devrede kutuplar karmaşık eşleniktir: s₁,₂ = −α ± jω_d. Kısmi kesir açılımı yine geçerlidir; yalnız katsayılar da karmaşık eşlenik çıkar: F(s) = K/(s − s₁) + K*/(s − s₁*) + …. İki terimin ters dönüşümü toplanınca sanal kısımlar birbirini götürür:' },
      { formula: 'K·e^(s₁t) + K*·e^(s₁* t) = 2|K|·e^(−αt)·cos(ω_d·t + ∠K)', where: 'K = (s − s₁)·F(s) |_(s = s₁) (rezidü). Tek bir karmaşık sayı hem genliği hem fazı verir; eşlenik kutbun rezidüsünü ayrıca hesaplamaya gerek yoktur.' },
      { p: '**Katlı kutup.** Kritik sönümde olduğu gibi aynı kutup iki kez geçiyorsa açılım K₁/(s + α) + K₂/(s + α)² biçimindedir; ikinci terim t·e^(−αt) verir. Genel kural: m katlı bir kutup, t^(m−1)·e^(pt)’ye kadar terimler üretir. K₂ = [(s + α)²·F(s)]_(s = −α), K₁ ise aynı ifadenin s’ye göre türevinin s = −α’daki değeridir.' },
      { p: '**Dürtü cevabı ve konvolüsyon.** H(s)’nin ters dönüşümü h(t), devrenin birim dürtüye δ(t) cevabıdır. Konvolüsyon teoremi L{h * x} = H(s)·X(s), zamandaki y(t) = ∫₀^t h(t − λ)·x(λ) dλ integralini s-domeninde çarpmaya çevirir. Adım cevabı, dürtü cevabının integralidir: Y(s) = H(s)/s. Bir doğrusal devreyi tümüyle tanımlamak için tek bir fonksiyon yeter: h(t) ya da H(s).' },
      { p: '**Kararlılık.** Sınırlı her girişe sınırlı çıkış veren (BIBO kararlı) bir sistemin bütün kutupları sol yarı düzlemdedir. Sanal eksende tek katlı kutup (kayıpsız LC) sınırda kararlıdır: sönmeyen salınım üretir ve aynı frekanslı bir girişle sürülürse cevap t·sin ω₀t gibi sınırsız büyür. Kayıplı pasif RLC devreleri her zaman kararlıdır; sağ yarı düzlem kutbu ancak enerji verebilen bağımlı kaynaklar (yükselteçler, geri besleme) içeren devrelerde ortaya çıkar.' },
      { table: { head: ['Kutup', 'Rezidü K', '|K|∠K', 'Zaman terimi'], rows: LX_ROWS } },
      { p: `Örnek 4’teki V_C(s)’nin kısmi kesir açılımı (R = 12 Ω, L = 10 mH, C = 100 µF, v_C(0) = 2 V, 10 V adım). Sağlama: t = 0’da 10 + 2|K|·cos ∠K = 10 ${LX_KA > Math.PI / 2 || LX_KA < -Math.PI / 2 ? '−' : '+'} ${fmt(Math.abs(2 * LX_KM * Math.cos(LX_KA)), 2)} = ${fmt(LX.V + 2 * LX_KM * Math.cos(LX_KA), 2)} V = v_C(0).` },
      { example: { title: 'Örnek 4: başlangıç koşullu az sönümlü devre', q: `Seri RLC: R = ${LX.R} Ω, L = 10 mH, C = 100 µF. Kondansatör başlangıçta ${LX.v0} V’a dolu, akım sıfır; t = 0’da ${LX.V} V’luk adım uygulanıyor. (a) V_C(s)’yi başlangıç koşuluyla yaz. (b) Karmaşık kutuplu kısmi kesirlerle v_C(t)’yi bul. (c) t = 1 ms’deki v_C’yi ve akımın en büyük değerini hesapla.`, steps: [`s-domeni: kondansatör 1/(sC) ile seri ${LX.v0}/s kaynağıdır. KGY: ${LX.V}/s − ${LX.v0}/s = I(s)·(R + sL + 1/(sC)) ⇒ I(s) = [(V − v₀)/L] / (s² + 2αs + ω₀²); V_C(s) = I(s)/(sC) + v₀/s.`, `α = R/(2L) = ${fmt(LX_A, 0)} s⁻¹, ω₀ = 1/√(LC) = ${fmt(LX_W0, 0)} rad/s, ω_d = √(ω₀² − α²) = ${fmt(LX_WD, 0)} rad/s. Kutuplar 0 ve −${fmt(LX_A, 0)} ± j${fmt(LX_WD, 0)}.`, `Rezidüler: s = 0’da (V − v₀) + v₀ = ${LX.V} (son değer). s₁’de K = (V − v₀)·ω₀² / [s₁·(s₁ − s₂)] = ${fmt((LX.V - LX.v0) * LX_W0 ** 2 / 1e6, 0)}·10⁶ / [(−${fmt(LX_A, 0)} + j${fmt(LX_WD, 0)})·(j${fmt(2 * LX_WD, 0)})] ≈ ${fmt(LX_KM, 2)}∠${sg((LX_KA * 180) / Math.PI, 2)}°.`, `v_C(t) = ${LX.V} + ${fmt(2 * LX_KM, 2)}·e^(−${fmt(LX_A, 0)}t)·cos(${fmt(LX_WD, 0)}t + ${sg((LX_KA * 180) / Math.PI, 2)}°) V.`, `t = 1 ms: e^(−${fmt(LX_A * LX.t, 1)}) ≈ ${fmt(Math.exp(-LX_A * LX.t), 4)}; ${fmt(LX_WD, 0)}·0,001 rad = ${fmt((LX_WD * LX.t * 180) / Math.PI, 2)}° ⇒ cos(${fmt(((LX_WD * LX.t + LX_KA) * 180) / Math.PI, 2)}°) ≈ ${sg(Math.cos(LX_WD * LX.t + LX_KA), 4)} ⇒ v_C ≈ ${fmt(LX_VT, 3)} V.`, `Akım: i(t) = [(V − v₀)/(L·ω_d)]·e^(−αt)·sin ω_d t = ${fmt(LX_IAMP, 2)}·e^(−${fmt(LX_A, 0)}t)·sin(${fmt(LX_WD, 0)}t) A. di/dt = 0 ⇒ tan(ω_d·t) = ω_d/α ⇒ t ≈ ${fmt(LX_TM * 1000, 3)} ms, i_max ≈ ${fmt(LX_IMAX, 3)} A.`, `Sağlama: durum denklemleri RK4 ile (0,1 µs adım) çözülünce v_C(1 ms) = ${fmt(LX_RK, 3)} V.`], result: `v_C(t) = ${LX.V} + ${fmt(2 * LX_KM, 1)}·e^(−${fmt(LX_A, 0)}t)·cos(${fmt(LX_WD, 0)}t + ${sg((LX_KA * 180) / Math.PI, 1)}°) V; v_C(1 ms) ≈ ${fmt(LX_VT, 2)} V, i_max ≈ ${fmt(LX_IMAX, 2)} A (t ≈ ${fmt(LX_TM * 1000, 2)} ms).`, verify: [LX_VT, LX_RK, 1e-4] } },
      { box: 'design', title: 'Pasif ikinci derece alçak geçiren süzgeç', text: 'Bir sensör sinyali için kesim frekansı 1 kHz olan, Butterworth (ζ ≈ 0,707) cevaplı pasif bir RLC alçak geçiren süzgeç tasarla. Kaynak direnci 600 Ω, yük ≥ 100 kΩ (ihmal edilebilir). **İsterler:** 1 kHz’de −3 dB ± 0,5 dB; 10 kHz’de en az 35 dB zayıflatma; adım cevabında aşma ≈ %4. **Kısıtlar:** L ≤ 100 mH; bu boyuttaki bir bobinin sargı direnci yaklaşık 50 Ω. **İpucu:** H(s) = ω₀²/(s² + 2ζω₀s + ω₀²)’de ω₀ = 2π·1 kHz ve 2ζω₀ = R_top/L yaz; kaynak direncini ve sargı direncini R_top’a kat. Kutupları s-düzleminde işaretle ve 10 kHz’deki zayıflatmayı |H(jω)|’dan hesapla.' },
      { box: 'read', text: 'Oppenheim–Willsky, *Signals and Systems*: Laplace dönüşümü, yakınsama bölgesi, konvolüsyon ve kararlılık. Nise, *Control Systems Engineering*: transfer fonksiyonu, kutuplar ve kararlılık. Alexander–Sadiku, *Fundamentals of Electric Circuits*: Laplace dönüşümünün devre analizine uygulanması.' },
    ],
    recap: 'Karmaşık kutup çifti 2|K|·e^(−αt)·cos(ω_d t + ∠K) terimi verir; y = h * x ⇔ Y = H·X; BIBO kararlılık için bütün kutuplar sol yarı düzlemde olmalıdır.',
    check: [
      { q: 'F(s)’nin s₁ = −3 + j4 kutbundaki rezidüsü K = 2∠−30° ise bu kutup çiftinin zaman fonksiyonu nedir?', a: '2|K|·e^(−3t)·cos(4t + ∠K) = 4·e^(−3t)·cos(4t − 30°).' },
      { q: 'H(s) = 1/(s + a) olan bir sistemin dürtü ve adım cevapları nedir?', a: 'h(t) = e^(−at). Adım: H(s)/s = (1/a)·[1/s − 1/(s + a)] ⇒ (1/a)·(1 − e^(−at)). Adım cevabı dürtü cevabının integralidir.' },
    ],
  },
};

export const THEORY = {
  'l15-rc': [
      { h: 'Neden önemli?' },
      { p: 'Fotoğraf makinesinin flaşı patlamadan önce birkaç saniye dolar; bir mikrodenetleyicinin reset pini besleme gelince birkaç milisaniye düşük tutulur; kapasitif dokunma sensörü parmağını, bir kondansatörün dolma süresinin uzamasından anlar. Hepsinde soru aynıdır: **anahtar konum değiştirdikten sonra gerilim ve akım zamanla nasıl değişir?** Bu geçiş bölgesine **geçici hal**, her şeyin oturduğu duruma **kalıcı hal** denir.' },
      { p: 'Direnç tek başına geçici hal üretmez: akımı yalnızca o anki gerilime bağlıdır. Kondansatör ise enerji depolar ve bu enerji bir anda değişemez. Devrenin "hafızası" budur; bu derste onu bir diferansiyel denklemle yazıp çözeceksin.' },
      { fig: rcFig, caption: 'Seri RC devresi. Anahtar t = 0’da kapanır; aynı i akımı R’den ve C’den geçer.' },
      { h: 'Diferansiyel denklem' },
      { p: 'Seri RC devresine t = 0’da V adım gerilimi uygulansın. KGY: V = R·i + v_C ve kondansatör akımı i = C·dv_C/dt. Birleştirince **birinci derece doğrusal diferansiyel denklem** elde edilir:' },
      { formula: 'RC · dv_C/dt + v_C = V      →      v_C(t) = V + (v_C(0) − V) · e^(−t/τ),   τ = RC', where: 'Homojen çözüm e^(−t/τ), özel çözüm V (son değer).' },
      { p: 'Fikir şu: kondansatörü dolduran akım, kaynak ile kondansatör arasındaki **kalan farkla** orantılıdır. Fark küçüldükçe akım da küçülür, dolma yavaşlar. Değişim hızı kendisiyle orantılı olan her büyüklük üstel davranır. Adım adım:' },
      { steps: ['KGY’den akımı yaz: i = (V − v_C) / R. Bunu i = C·dv_C/dt’ye eşitle: RC·dv_C/dt = V − v_C.', 'Değişkenleri ayır: dv_C / (V − v_C) = dt / (RC).', 'İki tarafın integralini al: −ln(V − v_C) = t / (RC) + K.', 't = 0’da v_C = v_C(0) olduğundan K = −ln(V − v_C(0)). Yerine koy: V − v_C = (V − v_C(0))·e^(−t/RC).', 'Düzenle: v_C(t) = V + (v_C(0) − V)·e^(−t/τ). Birim kontrolü: Ω·F = (V/A)·(A·s/V) = s, yani τ gerçekten bir süredir.'] },
      { p: 'Bu kalıp **her** birinci derece devrede geçerlidir: x(t) = x(∞) + [x(0⁺) − x(∞)]·e^(−t/τ). Yalnızca üç şey bulunur: başlangıç değeri, son değer ve zaman sabiti (τ = R_th·C, R_th kondansatörün gördüğü Thevenin direnci).' },
      { p: '**Thevenin direncini** bulmak için kaynakları sıfırla (gerilim kaynağını kısa devre yap) ve kondansatörün uçlarından devreye bak. Akım da aynı kalıba uyar: i(t) = C·dv_C/dt = [(V − v_C(0)) / R]·e^(−t/τ). Gerilim son değere tırmanırken akım sıfıra iner.' },
      { fig: stepPlot(), caption: 'Normalize şarj ve akım eğrileri. t = τ’da gerilim son değerin %63,2’sine ulaşır; 5τ sonra geçici hal pratikte biter.' },
      { table: { head: ['Geçen süre', 'Kapanan fark 1 − e^(−t/τ)', 'Kalan fark e^(−t/τ)'], rows: [1, 2, 3, 4, 5].map((n) => [`${n}τ`, `%${pc(1 - Math.exp(-n))}`, `%${pc(Math.exp(-n))}`]) } },
      { p: 'Tabloyu doğru oku: "%63" kuralı, **başlangıç ile son değer arasındaki farkın** %63’ünün kapandığını söyler. Boşalırken gerilim her τ’da kalan değerinin %36,8’ine iner. Eğrinin t = 0’daki eğimi (V − v_C(0)) / τ’dur; bu eğimle düz gidilseydi son değere tam τ’da varılırdı.' },
      { box: 'note', title: 'Fiziksel anlamı', text: 'τ, devrenin tepki süresidir: kaynak ile kondansatör arasındaki fark her τ’da e ≈ 2,72 kat küçülür. Su benzetmesiyle R borunun darlığı, C deponun taban alanıdır: dar boru (büyük R) ve geniş depo (büyük C) yavaş dolar, bu yüzden τ = R·C çarpımdır. τ, uygulanan V’den bağımsızdır: devre doğrusal olduğundan 1 V’luk adımda da 10 V’lukta da farkın %63’ü aynı sürede kapanır. Bu yüzden τ, devrenin kendisinin bir özelliğidir, girişin değil.' },
      { h: 'Süreklilik koşulu' },
      { p: 'Kondansatör gerilimi **anlık değişemez** (sonsuz akım gerekir): v_C(0⁺) = v_C(0⁻). Akım ise anında sıçrayabilir: t = 0⁺’da kondansatör kısa devre gibi davranır, i(0⁺) = V/R.' },
      { p: 'Neden? Yük q = C·v_C’dir. Gerilimin sıfır sürede değişmesi, sonlu bir yükün sıfır sürede taşınması, yani sonsuz akım demektir; seri direnç buna izin vermez. Benzetme: kondansatör bir su deposu, gerilim su seviyesidir; seviye ancak borunun (R) akıttığı hızla yükselir. Benzetmenin bozulduğu yer: depo dolunca taşar, ideal kondansatör ise taşmaz; akım yalnızca sıfıra iner.' },
      { box: 'tip', text: 'Osiloskopta τ’yu ölçmenin iki yolu: (1) gerilimin son değerin %63’üne ulaştığı süre, (2) eğrinin t = 0’daki teğetinin son değeri kestiği nokta. Kare dalganın yarım periyodu en az 5τ olmalı, yoksa kondansatör tam dolamaz.' },
      { h: 'Çözümlü örnekler' },
      { example: { title: 'Örnek 1: zaman sabiti ve ilk akım', q: '9 V’luk ideal bir pil, R = 2,2 kΩ ve boş bir C = 47 µF seri bağlanıyor. τ, anahtar kapandığı andaki akım ve kondansatörün %99 dolma süresi nedir?', given: ['V = 9 V', 'R = 2,2 kΩ', 'C = 47 µF', 'v_C(0) = 0'], steps: [`τ = R·C = 2200 Ω × 47·10⁻⁶ F ≈ ${ms(RC1_TAU)} ms.`, `t = 0⁺’da v_C = 0, gerilimin tamamı R üzerinde: i(0⁺) = 9 / 2200 ≈ ${fmt(RC1_I0 * 1000)} mA.`, `%99 için 1 − e^(−t/τ) = 0,99 → t = τ·ln 100 ≈ 4,6·τ ≈ ${ms(RC1_T99, 0)} ms.`], result: `τ ≈ ${ms(RC1_TAU)} ms, i(0⁺) ≈ ${fmt(RC1_I0 * 1000)} mA; kondansatör yaklaşık ${ms(RC1_T99, 0)} ms’de %99 dolar.`, verify: [RC1_TAU * 1000, 103.4, 0.001] } },
      { example: { title: 'Örnek 2: uygulama devresinde düşen kenar', q: 'Uygulamadaki devre: 0–5 V, 4 Hz kare dalga, jeneratörün iç direnci 50 Ω, R = 4,7 kΩ, C = 4,7 µF. Giriş 125 ms sonra 0 V’a düşüyor. Düşen kenardan hemen sonra akım ne olur ve v_C, τ cinsinden ne kadar sürede 1 V’un altına iner?', given: ['yarım periyot = 125 ms ≈ 5,6τ', 'R_th = 4700 + 50 Ω'], steps: [`Başlangıç koşulu: yarım periyotta dolan C, düşen kenarda v_C(0) = 5·(1 − e^(−5,6)) ≈ ${fmt(RC_VTOP)} V’tadır.`, 'Yeni son değer 0 V; jeneratör 0 V verirken de 50 Ω’u devrede kalır, R_th değişmez.', `i(0⁺) = (0 − ${fmt(RC_VTOP)}) / 4750 ≈ −${fmt(RC_IFALL * 1000)} mA: akım anında yön değiştirdi, v_C ise sıçramadı.`, `v_C(t) = ${fmt(RC_VTOP)}·e^(−t/τ) < 1 V → t > τ·ln(${fmt(RC_VTOP)}) ≈ ${fmt(Math.log(RC_VTOP))}·τ.`], result: `Akım ≈ −${fmt(RC_IFALL * 1000)} mA’e sıçrar; gerilim yaklaşık ${fmt(Math.log(RC_VTOP), 1)}τ sonra 1 V’un altına iner. τ’yu uygulamada hesaplayınca bu süreyi ms olarak bulursun.`, verify: [Math.log(RC_VTOP), 1.606, 0.01] } },
      { example: { title: 'Örnek 3: bölücü ve dolu başlangıç', q: '12 V kaynak, R1 = 10 kΩ üzerinden bir düğümü besliyor; bu düğümden toprağa R2 = 10 kΩ ve C = 10 µF paralel bağlı. Kondansatörde başlangıçta 2 V var. Anahtar kapandıktan 50 ms sonra v_C kaç volt?', given: ['V = 12 V', 'R1 = R2 = 10 kΩ', 'C = 10 µF', 'v_C(0) = 2 V'], steps: [`C’nin uçlarından Thevenin eşdeğeri: V_th = 12 · R2/(R1 + R2) = ${fmt(RC3_VTH, 0)} V; R_th = R1 ∥ R2 = ${fmt(RC3_RTH / 1000, 0)} kΩ.`, `τ = R_th·C = 5000 × 10⁻⁵ = ${ms(RC3_TAU, 0)} ms.`, `Üç değer: v_C(0⁺) = 2 V (süreklilik), v_C(∞) = ${fmt(RC3_VTH, 0)} V, τ = ${ms(RC3_TAU, 0)} ms.`, `v_C(50 ms) = 6 + (2 − 6)·e^(−1) ≈ ${fmt(RC3_V)} V.`], result: `≈ ${fmt(RC3_V)} V. Kondansatör 12 V’a değil 6 V’a doğru gider: R2 akımın bir kısmını hep çeker.`, verify: [RC3_V, 4.528, 0.001] } },
      { h: 'Sık yapılan hatalar ve gerçek dünya' },
      { box: 'mistake', text: 'Jeneratörün 50 Ω çıkış direncini unutmak. τ = (R + R_çıkış)·C; R küçükse fark büyür.' },
      { box: 'mistake', text: 'τ’yu yalnızca seri dirençle hesaplamak. Kondansatöre paralel bir direnç varsa (Örnek 3) τ = R_th·C’dir ve son değer de bölücü oranında düşer.' },
      { box: 'note', title: 'Simülatörde ve gerçekte', text: 'Simülatördeki kondansatör idealdir: seri iç direnç (ESR), sızıntı akımı ve dielektrik soğurma modellenmez. Jeneratörün 50 Ω’u ve osiloskobun 1 MΩ giriş direnci ise devrededir; bu yüzden CH1 kenardan sonra 5 V’un biraz altında görünür ve CH2’nin son değeri de 5 V’a tam ulaşmaz. Her kablo 1 mΩ’dur; burada etkisi yok sayılabilir. Çözücü zamanı 0,5 ms’lik adımlarla ilerletir (2. derece Gear yöntemi); τ onlarca milisaniye olduğundan her τ’ya onlarca adım düşer ve eğri teoriyle %1’in altında farkla örtüşür.' },
      ...DEEP15.rc.body,
      { recap: ['KGY ve i = C·dv/dt → RC·dv_C/dt + v_C = V: birinci derece doğrusal denklem, çözümü üsteldir.', 'Her birinci derece devre: x(t) = x(∞) + [x(0⁺) − x(∞)]·e^(−t/τ), τ = R_th·C.', 'v_C süreklidir (sıçraması sonsuz akım ister); akım ise anahtarlama anında sıçrayabilir.', 'Her τ’da kalan fark %36,8’ine iner: τ’da %63,2, 5τ’da %99,3 tamamlanır.', 'Kaynakların iç direnci (jeneratörde 50 Ω) R_th’ye eklenir.', DEEP15.rc.recap] },
      { check: [
        { q: 'Boşalan bir kondansatörün gerilimi 3τ sonra başlangıç değerinin yüzde kaçıdır?', a: `e^(−3) ≈ %${pc(Math.exp(-3))}. Kalan değer her τ’da 0,368 ile çarpılır.` },
        { q: 'Aynı RC’de R’yi iki katına çıkarırsan i(0⁺) ve τ nasıl değişir?', a: 'i(0⁺) = V/R yarıya iner, τ = RC iki katına çıkar. Kondansatör aynı yükü daha küçük akımla, daha uzun sürede toplar.' },
        { q: 'Uygulamada kare dalgayı 4 Hz’den 40 Hz’e çıkarırsan CH2 neye benzer?', a: 'Yarım periyot 12,5 ms olur, τ’dan kısadır: kondansatör dolup boşalmaya vakit bulamaz. CH2 ortalama değer (≈ 2,5 V) etrafında küçük genlikli bir üçgene benzer.' },
        { q: 'Teğet yöntemiyle τ ölçerken neden t = 0’daki teğeti kullanırız?', a: 'Eğim yalnız başlangıçta (V − v_C(0))/τ kadar basittir; bu teğet son değer çizgisini tam τ’da keser. Başka bir noktadaki teğet farklı bir süre verir.' },
        ...DEEP15.rc.check,
      ] },
    ],
  'l15-rl': [
      { h: 'Neden önemli?' },
      { box: 'life', text: 'Arabanın ateşleme bobini 12 V’luk aküden binlerce voltluk buji kıvılcımı üretir: bobinden geçen akım bir anda kesilir ve L·di/dt çok büyür. Aynı olay, Arduino ile bir röle sürdüğünde transistörünü yakabilir. Fark yalnızca o yüksek gerilimi isteyip istemediğindir.' },
      { p: '**Bobin** (endüktör), akım geçtiğinde manyetik alanında enerji depolayan sargıdır. **Endüktans** L, akım değişince oluşan gerilimin ölçüsüdür: v_L = L·di/dt; birimi henry (H = V·s/A). Kondansatör gerilimdeki ani değişime direnir, bobin akımdaki ani değişime.' },
      { h: 'RL’nin denklemi' },
      { fig: rlFig, caption: 'Seri RL devresi ve bobine ters paralel serbest geçiş diyotu D. S kapalıyken D ters kutuplanmıştır ve akım geçirmez.' },
      { steps: ['KGY: V = R·i + v_L = R·i + L·di/dt. Burada R döngüdeki toplam seri dirençtir (sargı direnci ve kaynak iç direnci dahil).', 'R’ye böl: (L/R)·di/dt + i = V/R. Bu, RC’deki denklemle aynı biçimdedir: bilinmeyen i, son değer V/R, katsayı L/R.', 'Aynı çözüm kalıbı geçerlidir: i(t) = i(∞) + [i(0⁺) − i(∞)]·e^(−t/τ), τ = L/R. Boş başlangıçta i(0⁺) = 0.', 'Bobin gerilimi: v_L = L·di/dt = V·e^(−t/τ). t = 0⁺’da kaynağın tüm gerilimi bobindedir; zamanla dirence geçer.'] },
      { formula: 'L · di/dt + R·i = V      →      i(t) = (V/R) · (1 − e^(−t/τ)),   τ = L/R', where: 'Bobin gerilimi v_L = L·di/dt; son durumda bobin DC’de kısa devredir.' },
      { p: 'τ = L/R neden R büyüdükçe **küçülür**? Başlangıçta akım sıfırdır, bütün V bobindedir ve akım di/dt = V/L hızıyla artar. Hedef akım V/R’dir. Bu ilk hızla gidilseydi hedefe (V/R)/(V/L) = L/R sürede varılırdı. R büyürse hedef küçülür, başlangıç hızı ise değişmez: hedefe daha çabuk varılır. RC’de ise R büyüdükçe dolum akımı azalır ve τ büyür.' },
      { fig: rlPlot, caption: 'Kare dalga: t = 0’da kaynak V’a çıkar, t = 5τ’da 0 V’a iner (döngü direnci aynı kalır). Akım hiç sıçramaz; bobin gerilimi ise iki kenarda da sıçrar ve düşen kenarda işaret değiştirir.' },
      { h: 'Akımın sürekliliği' },
      { p: 'Kondansatörün **gerilimi** sürekliyse, bobinin **akımı** süreklidir: i_L(0⁺) = i_L(0⁻). Akımın anında değişmesi sonsuz gerilim gerektirir (v = L·di/dt → ∞).' },
      { p: 'Bunu enerji de söyler: bobinde ½·L·i² kadar enerji vardır ve sonlu güçle sıfır sürede değişemez. Benzetme: bobin, borudaki hızlı akan su kütlesidir; vanayı birden kapatırsan "koç darbesi" oluşur. Benzetmenin sınırı: boru patlayınca olay biter; ideal bobinde ise gerilim sınırsız büyür. Gerçekte onu ark, yalıtım delinmesi ya da bir koruma elemanı sınırlar.' },
      { table: { head: ['Özellik', 'Kondansatör', 'Bobin'], rows: [['Sürekli büyüklük', 'Gerilim v_C', 'Akım i_L'], ['t = 0⁺ (boşken)', 'Kısa devre', 'Açık devre'], ['DC son durum', 'Açık devre', 'Kısa devre'], ['Zaman sabiti', 'R·C', 'L / R'], ['Enerji', '½·C·v²', '½·L·i²']] } },
      { h: 'Bobinli devreyi kesmek' },
      { p: 'Akım taşıyan bir bobinin (röle, motor, solenoid) devresi aniden açılırsa di/dt çok büyük olur ve uçlarında yüzlerce volt oluşur: anahtar kıvılcım yapar, transistör delinir. Çözüm: bobine ters paralel **serbest geçiş (flyback) diyotu**; akım diyot üzerinden L/R_diyot ile söner.' },
      { p: 'Diyot neden işe yarar? Normal çalışmada ters kutuplanmıştır. Anahtar açılınca bobin akımını sürdürmek için uçlarındaki gerilimi ters çevirir; diyot iletime geçer ve akıma bir halka açar. Bobin gerilimi yaklaşık bir diyot düşümünde (≈ 0,7 V) kalır, anahtar da kaynak + 0,7 V görür. Bedeli: akım yavaş söner, röle biraz geç bırakır.' },
      { box: 'tip', text: 'Bu derste bobin akımını görmek için osiloskobu **direnç** üzerine bağlıyoruz: v_R = R·i, yani CH2 akımın şeklini gösterir.' },
      { h: 'Çözümlü örnekler' },
      { example: { title: 'Örnek 1: akım ne kadar hızlı kurulur?', q: '12 V kaynak, L = 100 mH ve toplam R = 47 Ω seri bağlı. Zaman sabiti, son akım ve anahtar kapandıktan 1 ms sonraki akım nedir?', given: ['V = 12 V', 'L = 100 mH', 'R = 47 Ω'], steps: [`τ = L/R = 0,1 / 47 ≈ ${ms(RL1_TAU, 2)} ms.`, `I∞ = V/R = 12 / 47 ≈ ${fmt(RL1_I * 1000, 0)} mA.`, `i(1 ms) = ${fmt(RL1_I * 1000, 0)} · (1 − e^(−1/${ms(RL1_TAU, 2)})) ≈ ${fmt(RL1_IT * 1000, 1)} mA.`], result: `τ ≈ ${ms(RL1_TAU, 2)} ms, I∞ ≈ ${fmt(RL1_I * 1000, 0)} mA, 1 ms sonra ≈ ${fmt(RL1_IT * 1000, 1)} mA (son değerin yaklaşık %${pc(RL1_IT / RL1_I, 1)} kadarı; 1 ms, τ’nun yarısından az olduğu için %63’e daha çok var).`, verify: [RL1_IT * 1000, 95.74, 0.002] } },
      { example: { title: 'Örnek 2: uygulama devresinde ilk milisaniyeler', q: 'Uygulamadaki devre: 0–10 V kare dalga, L = 10 H (sargı direnci 1 Ω), R = 470 Ω, jeneratör 50 Ω. Yükselen kenardan hemen sonra bobin gerilimi ve akımın artış hızı nedir? 2 ms sonra CH2’de (R üzerinde) yaklaşık kaç volt görürsün?', given: ['V = 10 V', 'L = 10 H', 'R = 470 Ω'], steps: ['t = 0⁺’da akım hâlâ 0’dır (süreklilik): dirençlerde düşüm yok, 10 V’un tamamı bobinin ideal kısmındadır, v_L(0⁺) = 10 V.', 'di/dt = v_L / L = 10 / 10 = 1 A/s, yani 1 mA/ms.', `Zaman sabiti: τ = L / R_toplam = 10 / (470 + 50 + 1) ≈ ${ms(10 / 521, 1)} ms. 2 ms, τ’nun onda biri kadardır; eğri hâlâ neredeyse düzdür: i ≈ 2 mA → v_R ≈ 470 × 0,002 = ${fmt(RL_VR2)} V.`, `Kesin çözüm üstel olduğu için değer biraz küçüktür (≈ ${fmt(RL_VR2X)} V): eğri baştan beri hafifçe bükülür.`], result: `v_L(0⁺) = 10 V, di/dt = 1 A/s; 2 ms sonra CH2 ≈ ${fmt(RL_VR2X)} V (doğrusal yaklaşımla ${fmt(RL_VR2)} V).`, verify: [RL_VR2X, 0.893, 0.01] } },
      { example: { title: 'Örnek 3: röle bobini ve serbest geçiş diyotu', q: '12 V’luk bir röle bobini: L = 0,1 H, sargı direnci 400 Ω. Transistör akımı 1 µs’de keserse diyotsuz bobin uçlarında yaklaşık ne gerilim oluşur? Diyot varken transistör ne görür, akım ne sürede söner?', given: ['V = 12 V', 'L = 0,1 H', 'R = 400 Ω', 'Δt = 1 µs'], steps: [`Kesilmeden önceki akım: I₀ = 12 / 400 = ${fmt(FB_I * 1000, 0)} mA.`, `Diyotsuz: v ≈ L·ΔI/Δt = 0,1 × 0,03 / 10⁻⁶ ≈ ${fmt(FB_V, 0)} V. Küçük sinyal transistörlerinin dayanımının çok üstü.`, 'Diyotla: bobin gerilimi ≈ 0,7 V’ta kalır; transistörün kollektörü 12 + 0,7 ≈ 12,7 V görür.', `Akım τ = L/R = ${ms(FB_TAU, 2)} ms zaman sabitiyle söner. Diyot düşümü ihmal edilseydi sönme yaklaşık 5τ ≈ ${ms(5 * FB_TAU, 2)} ms sürerdi; 0,7 V’luk karşı gerilim akımı sıfıra daha erken indirir: t₀ = τ·ln(1 + R·I₀/0,7) ≈ ${ms(FB_TAU * Math.log(1 + FB.V / 0.7), 2)} ms (formülü Derinleşme bölümünde türetiyoruz).`], result: `Diyotsuz ≈ ${fmt(FB_V, 0)} V, diyotla ≈ 12,7 V; akım yaklaşık ${ms(FB_TAU * Math.log(1 + FB.V / 0.7), 1)} ms’de söner (diyot düşümü ihmal edilirse ≈ 5τ = ${ms(5 * FB_TAU, 2)} ms).`, verify: [FB_V, 3000, 0.001] } },
      { h: 'Sık yapılan hatalar ve gerçek dünya' },
      { box: 'mistake', text: 'RC alışkanlığıyla τ = R·L yazmak. Birim kontrolü yanlışı hemen gösterir: H/Ω = (V·s/A)/(V/A) = s; Ω·H ise süre değildir.' },
      { box: 'mistake', text: 'Serbest geçiş diyotunu ters takmak. Katot kaynağın + ucuna bakmalıdır; ters takılırsa anahtar kapanınca kaynağı diyot üzerinden kısa devre eder.' },
      { box: 'note', title: 'Simülatörde ve gerçekte', text: 'Simülatördeki bobin, ideal bir L ile seri sargı direncinden oluşur (bu derste 1 Ω). Çekirdek doygunluğu, histerezis ve sargılar arası kapasite modellenmez. Gerçek 10 H’lik bir bobin demir çekirdekli, ağır bir parçadır ve sargı direnci genellikle 1 Ω’dan çok büyüktür. Simülatörde açık anahtar tamamen açık devredir; kontakta oluşan ark modellenmez. Jeneratörün 50 Ω’u ve her kablonun 1 mΩ’u devrededir.' },
      ...DEEP15.rl.body,
      { recap: ['L·di/dt + R·i = V → i(t) = (V/R)·(1 − e^(−t/τ)), τ = L/R (R: döngüdeki toplam direnç).', 'Bobin akımı süreklidir; t = 0⁺’da boş bobin açık devre, DC son durumda kısa devre gibidir.', 'R büyüdükçe τ küçülür: hedef akım küçülür, başlangıç eğimi V/L ise değişmez.', 'Enerji ½·L·i²; akımı aniden kesmek v = L·di/dt ile çok yüksek gerilim üretir.', 'Serbest geçiş diyotu bobin akımına yol açar ve anahtar gerilimini kaynak + 0,7 V ile sınırlar.', DEEP15.rl.recap] },
      { check: [
        { q: 'Akım taşıyan bir bobinde anahtar açıldığı an akım ve gerilim ne yapar?', a: 'Akım aynı değerle devam etmek ister; bunu sağlamak için bobin gerilimi işaret değiştirip büyür. Yol yoksa bu gerilim ark ya da delinmeyle boşalır.' },
        { q: 'RL’de τ’yu iki katına çıkarmanın iki yolu nedir, farkları ne?', a: 'L’yi iki katına çıkarmak ya da toplam R’yi yarıya indirmek. İkincisi son akımı da iki katına çıkarır; birincisi son akımı değiştirmez.' },
        { q: '100 mH’lik bobinde 0,2 A akarken ne kadar enerji depolanır?', a: `½ · 0,1 · 0,2² = ${fmt(0.5 * 0.1 * 0.04 * 1000, 0)} mJ.` },
        { q: 'Kare dalgada bobin gerilimi v_L kenarlarda neye benzer?', a: 'Her kenarda sıçrar (yükselen kenarda +V’a, düşende −V’a yakın) ve τ ile sıfıra söner. Akımın türevi olduğu için sivri darbeler görürsün.' },
        { q: 'Serbest geçiş diyotu rölenin bırakmasını neden geciktirir?', a: 'Akım diyot halkasında yalnız sargı direnci ve küçük diyot düşümüyle söner (τ ≈ L/R); manyetik alan hemen kaybolmaz. Daha hızlı bırakma için diyota seri bir zener eklenir; bedeli anahtarın daha yüksek gerilim görmesidir.' },
        ...DEEP15.rl.check,
      ] },
    ],
  'l15-rlc': [
      { h: 'Neden önemli?' },
      { p: 'Bir kare dalgayı uzun kabloyla taşıdığında osiloskopta kenarların ardından küçük bir **çınlama** (ringing) görürsün: kablonun endüktansı ile girişin kapasitesi, aradaki dirençle birlikte bir seri RLC oluşturur. Anahtarlamalı güç kaynaklarının LC filtreleri, radyoların rezonans katları ve bir arabanın süspansiyonu da aynı ikinci derece denkleme uyar.' },
      { p: 'Birinci derece devrede tek bir enerji deposu vardı ve cevap tek bir üstel eğriydi. İki farklı depo olunca (C’de elektrik alanı, L’de manyetik alan) enerji ikisi arasında gidip gelebilir: devre **salınabilir**.' },
      { h: 'Denklem' },
      { fig: rlcFig, caption: 'Seri RLC: aynı i akımı üç elemandan geçer; çıkış kondansatör gerilimi v_C.' },
      { p: 'Seri RLC’de KGY: L·di/dt + R·i + v_C = V, i = C·dv_C/dt. Yerine koyunca:' },
      { steps: ['Kondansatörden: i = C·dv_C/dt, dolayısıyla di/dt = C·d²v_C/dt².', 'KGY’ye koy: LC·v_C″ + RC·v_C′ + v_C = V. LC’ye böl: v_C″ + (R/L)·v_C′ + v_C/(LC) = V/(LC).', 'Homojen kısım için v = e^(st) dene: türevler s ve s² getirir, e^(st) sadeleşir ve s² + (R/L)·s + 1/(LC) = 0 kalır. 2α = R/L ve ω₀² = 1/(LC) yazınca karakteristik denklem çıkar.', 'Özel çözüm sabittir: v_C = V (son durumda türevler sıfırdır).'] },
      { formula: 'LC · d²v_C/dt² + RC · dv_C/dt + v_C = V\nKarakteristik denklem:  s² + 2α·s + ω₀² = 0', where: 'α = R / (2L) (sönüm katsayısı), ω₀ = 1 / √(LC) (doğal frekans), ζ = α / ω₀ (sönüm oranı).' },
      { formula: 's₁,₂ = −α ± √(α² − ω₀²)', where: 'Köklerin türü cevabın şeklini belirler.' },
      { p: '**Doğal frekans** ω₀, direnç olmasaydı devrenin salınacağı açısal frekanstır (rad/s; f₀ = ω₀/2π Hz). **Sönüm katsayısı** α, salınım zarfının ne hızla küçüldüğünü verir (1/s). **Sönüm oranı** ζ boyutsuzdur ve ikisini karşılaştırır: ζ = α/ω₀ = (R/2)·√(C/L).' },
      { box: 'note', title: 'Fiziksel anlamı', text: 'ω₀, enerjinin C’nin elektrik alanı ile L’nin manyetik alanı arasında ne hızla gidip geldiğini söyler: büyük L (ağır kütle) ya da büyük C (yumuşak yay) salınımı yavaşlatır. α ise direncin enerjiyi ne hızla tükettiğidir; salınım zarfı 1/α = 2L/R sürede e kat küçülür. ζ ikisini oranlar: ζ küçükse zarf e kat küçülene kadar yaklaşık 1/(2πζ) salınım sığar. Uygulama devresinde ζ ≈ 0,11 olduğundan zarf e kat küçülene kadar 1,4 kadar salınım görürsün; ζ = 0,01 olsaydı bu sayı 16’ya çıkardı.' },
      { table: { head: ['Durum', 'Kökler', 'Cevap'], rows: [['ζ < 1 (az sönümlü)', 'Karmaşık eşlenik: −α ± jω_d', 'Sönen salınım, aşma var'], ['ζ = 1 (kritik)', 'Çakışık reel', 'Aşmasız en hızlı oturma'], ['ζ > 1 (aşırı sönümlü)', 'İki farklı negatif reel', 'Yavaş, aşmasız']] } },
      { h: 'Az sönümlü çözüm ve aşma' },
      { p: 'ζ < 1 iken kökler s = −α ± jω_d’dir. Euler bağıntısı e^(jθ) = cos θ + j·sin θ, karmaşık üstelleri gerçek bir salınıma çevirir: v_h = e^(−αt)·(A·cos ω_d t + B·sin ω_d t). Sabitleri başlangıç koşulları belirler: v_C(0) = 0 olduğundan A = −V; i(0) = 0 olduğundan v_C′(0) = 0, yani −α·A + ω_d·B = 0 ve B = −(α/ω_d)·V.' },
      { formula: 'ω_d = ω₀ · √(1 − ζ²)      v_C(t) = V − V·e^(−αt)·[cos ω_d t + (α/ω_d)·sin ω_d t]', where: 'Az sönümlü adım cevabı (başlangıçta boş C ve akımsız L).' },
      { formula: 't_p = π / ω_d      M_p = e^(−απ/ω_d) = e^(−πζ/√(1 − ζ²))', where: 'Türev v_C′ = V·(ω₀²/ω_d)·e^(−αt)·sin ω_d t; ilk sıfırı ω_d·t = π’de. O anda v_C = V·(1 + M_p).' },
      { fig: envPlot, caption: 'ζ = 0,2 için normalize adım cevabı ve zarfı 1 ± e^(−ζω₀t)/√(1 − ζ²). İlk tepe t_p’de; salınım zarfın içinde söner.' },
      { p: 'Enerji bakışı: C’de ½·C·v², L’de ½·L·i² depolanır. v_C tepedeyken akım sıfırdır, enerji C’dedir; çeyrek periyot sonra akım tepe yapar ve enerji L’ye geçer. R her an i²·R kadar güç harcar; zarfın e^(−αt) ile küçülmesi budur.' },
      { p: `Bu devrede R_toplam = 100 + 50 + 1 = 151 Ω, L = 10 H, C = 22 µF: **ω₀ ≈ ${fmt(P0.w0, 1)} rad/s** (f₀ ≈ ${fmt(P0.f0)} Hz), **ζ ≈ ${fmt(P0.zeta, 3)}**: belirgin şekilde az sönümlü.` },
      { box: 'tip', text: 'Mekanik benzetme: kütle–yay–sönümleyici. L ↔ kütle (eylemsizlik), C ↔ yay esnekliği, R ↔ sürtünme. Arabanın amortisörü tam olarak ζ ≈ 0,7 civarına ayarlanır. Benzetmenin sınırı: gerçek sürtünme çoğu zaman hızla doğrusal değildir; ideal R ise tam doğrusaldır.' },
      { h: 'Çözümlü örnekler' },
      { example: { title: 'Örnek 1: üç parametre', q: 'Seri RLC: L = 1 mH, C = 1 µF, toplam R = 10 Ω. ω₀, f₀, α, ζ ve sönümlü salınım frekansı f_d nedir?', given: ['L = 1 mH', 'C = 1 µF', 'R = 10 Ω'], steps: [`ω₀ = 1/√(10⁻³ · 10⁻⁶) = 1/√(10⁻⁹) ≈ ${fmt(E31.w0 / 1000, 1)}·10³ rad/s; f₀ = ω₀/2π ≈ ${fmt(E31.f0 / 1000)} kHz.`, `α = R/(2L) = 10 / 0,002 = ${fmt(E31.alpha, 0)} 1/s.`, `ζ = α/ω₀ ≈ ${fmt(E31.zeta, 3)} < 1: az sönümlü.`, `f_d = f₀·√(1 − ζ²) ≈ ${fmt(E31.fd / 1000)} kHz.`], result: `ω₀ ≈ ${fmt(E31.w0 / 1000, 1)}·10³ rad/s, ζ ≈ ${fmt(E31.zeta, 3)}, f_d ≈ ${fmt(E31.fd / 1000)} kHz: gözlenen frekans f₀’dan yalnız %${pc(1 - E31.fd / E31.f0, 1)} düşük.`, verify: [E31.zeta, 0.158, 0.01] } },
      { example: { title: 'Örnek 2: uygulamada salınım ne zaman söner?', q: 'Uygulamadaki devre: R_toplam = 151 Ω, L = 10 H, C = 22 µF, 1 Hz kare dalga (yarım periyot 500 ms). Zarf hangi zaman sabitiyle küçülür? Sonraki kenar geldiğinde salınım bitmiş olur mu?', given: ['R_toplam = 151 Ω', 'L = 10 H', 'yarım periyot = 500 ms'], steps: [`α = R/(2L) = 151 / 20 = ${fmt(P0.alpha)} 1/s; zarfın zaman sabiti 1/α ≈ ${ms(1 / P0.alpha, 0)} ms.`, `%2 oturma tahmini: t_s ≈ 4/α ≈ ${ms(4 / P0.alpha, 0)} ms. Bu, yarım periyottan biraz uzun.`, `500 ms’de zarf e^(−α·0,5) ≈ ${fmt(RLC_ENV, 3)}: salınımın genliği ≈ 5 V × ${fmt(RLC_ENV, 3)} ≈ ${fmt(5 * RLC_ENV)} V.`], result: `Zarf ≈ ${ms(1 / P0.alpha, 0)} ms’lik zaman sabitiyle söner. Sonraki kenar geldiğinde ≈ ${fmt(5 * RLC_ENV)} V’luk bir kalıntı vardır: neredeyse bitmiş ama tam değil.`, verify: [5 * RLC_ENV, 0.115, 0.01] } },
      { example: { title: 'Örnek 3: ölçülen aşmadan direnç', q: 'L = 0,5 H, C = 10 µF olan bir seri RLC’nin adım cevabında ilk aşma %25 ölçülüyor. ζ kaçtır, toplam seri direnç kaç ohm’dur?', given: ['M_p = 0,25', 'L = 0,5 H', 'C = 10 µF'], steps: ['M_p formülünün logaritmasını al: ln M_p = −πζ/√(1 − ζ²).', 'Kare al ve ζ’yı yalnız bırak: ζ = −ln M_p / √(π² + ln² M_p).', `ln 0,25 ≈ −${fmt(-Math.log(MP3), 3)} → ζ ≈ ${fmt(Z3, 3)}.`, `R = 2ζ·√(L/C) = 2 · ${fmt(Z3, 3)} · √(0,5/10⁻⁵) ≈ ${fmt(R3, 1)} Ω.`], result: `ζ ≈ ${fmt(Z3, 3)}, R_toplam ≈ ${fmt(R3, 0)} Ω. Aşma ölçümü, devrenin iç kayıplarını da içeren toplam direnci verir.`, verify: [R3, 180.5, 0.002] } },
      { h: 'Sık yapılan hatalar ve gerçek dünya' },
      { box: 'mistake', text: 'ω ile f’yi karıştırmak. ω₀ = 1/√(LC) rad/s cinsindendir; osiloskopta ölçeceğin periyot 2π/ω_d’dir, 1/ω_d değil.' },
      { box: 'mistake', text: `Gözlenen salınım frekansını ω₀ sanmak. Gözlenen ω_d = ω₀·√(1 − ζ²)’dir; ζ küçükse fark küçüktür ama ζ = 0,6’da %${pc(1 - Math.sqrt(1 - 0.36), 0)}’ye çıkar.` },
      { box: 'note', title: 'Simülatörde ve gerçekte', text: 'Simülatörde R_toplam, direnç parçası + jeneratörün 50 Ω’u + bobinin 1 Ω sargı direnci + kablolardır (her kablo 1 mΩ). Kondansatör idealdir (ESR yok); bobin ideal L ile seri dirençtir, çekirdek kaybı ve doygunluk yoktur. Osiloskobun 1 MΩ girişi kondansatöre paralel durur ama bu devrede sönüme katkısı ihmal edilebilir. Gerçek 10 H’lik demir çekirdekli bir bobinin sargı direnci genellikle yüzlerce ohm’dur ve çekirdek kayıpları eklenir; gerçekte ölçeceğin ζ simülasyondakinden belirgin biçimde büyük olur.' },
      ...DEEP15.rlc.body,
      { recap: ['KGY ve i = C·v_C′ → LC·v_C″ + RC·v_C′ + v_C = V; e^(st) denemesi karakteristik denklemi verir.', 'α = R/2L (sönüm katsayısı), ω₀ = 1/√LC (doğal frekans), ζ = α/ω₀ = (R/2)·√(C/L).', 'ζ < 1: kökler −α ± jω_d, cevap sönen salınımdır; ω_d = ω₀·√(1 − ζ²).', 'İlk tepe t_p = π/ω_d’de, aşma M_p = e^(−πζ/√(1−ζ²)); zarf e^(−αt) ile küçülür.', 'Enerji L ile C arasında gidip gelir, R her turda bir kısmını ısıya çevirir.', DEEP15.rlc.recap] },
      { check: [
        { q: 'L’yi 4 katına çıkarırsan ω₀ ve ζ nasıl değişir?', a: 'ω₀ = 1/√(LC) yarıya iner; ζ = (R/2)·√(C/L) de yarıya iner. Cevap hem yavaşlar hem daha salınımlı olur.' },
        { q: 'İlk tepe anında devre akımı nedir?', a: 'Sıfır. i = C·v_C′ ve v_C′, ω_d·t = π’de sıfırdır. Akım o anda yön değiştirir.' },
        { q: 'R = 0 olsaydı (ideal LC) adım cevabı nasıl olurdu?', a: 'α = 0, ζ = 0: v_C = V·(1 − cos ω₀t). 0 ile 2V arasında sonsuza kadar salınır; enerji kaybı yoktur.' },
        { q: 'Ardışık iki tepenin oranı ölçülürse ne bulunur?', a: 'Bir periyot arayla tepeler e^(−α·T_d) oranında küçülür (T_d = 2π/ω_d). Oranın logaritması α’yı, dolayısıyla ζ’yı verir.' },
        { q: 'İkinci derece devre neden aşabilir de RC aşamaz?', a: 'v_C son değere ulaştığında bobinde hâlâ akım ve enerji vardır; akım anında duramadığı için C’yi doldurmaya devam eder. RC’de böyle ikinci bir depo yoktur.' },
        ...DEEP15.rlc.check,
      ] },
    ],
  'l15-sonum': [
      { h: 'Neden önemli?' },
      { p: 'Kapı kapatıcı kapıyı çarpmadan ama bekletmeden kapatmalı; ölçü aletinin ibresi doğru değerin etrafında sallanmadan oturmalı; bir güç kaynağı açılırken çıkış, beslediği entegreyi yakacak kadar aşmamalı. Üçü de aynı soruyu sorar: **ne kadar sönüm?** Seri RLC’de bu ayarın tek düğmesi toplam seri dirençtir.' },
      { h: 'Kritik direnç' },
      { p: 'Kök türünü, karekökün altındaki α² − ω₀² ifadesinin işareti belirler. Sınır α = ω₀’dır: R/(2L) = 1/√(LC). Buradan R’yi çekersen:' },
      { formula: 'ζ = 1  ⇔  R_kritik = 2·√(L/C)', where: `L = 10 H, C = 22 µF → R_kritik ≈ ${fmt(2 * Math.sqrt(L0 / C0), 0)} Ω (toplam).` },
      { box: 'note', title: 'Fiziksel anlamı', text: '√(L/C) bir dirençtir (birimi Ω) ve LC devresinin **karakteristik empedansı** Z₀ adını alır. Kayıpsız LC salınımında enerji C’den L’ye tamamen geçer: ½·C·V_tepe² = ½·L·I_tepe², yani V_tepe / I_tepe = √(L/C) = Z₀. Seri R, Z₀’ın yanında küçükse bir turda enerjinin yalnız küçük bir kısmı harcanır ve salınım uzun sürer; R ≈ 2·Z₀ olunca enerji daha ilk turda tükenir ve aşma kaybolur. Uygulama devresinde Z₀ = √(10 / 22·10⁻⁶) ≈ 674 Ω, R_kritik bunun iki katıdır.' },
      { h: 'Üç rejimin çözümü' },
      { p: '**Kritik sönümde** (ζ = 1) iki kök çakışır: s = −α. Tek bir e^(−αt), iki başlangıç koşulunu sağlamaya yetmez; ikinci bağımsız çözüm t·e^(−αt)’dir. Bunu denkleme koyarsan geriye e^(st)·[t·(s + α)² + 2·(s + α)] kalır ve s = −α’da sıfırdır. v_C(0) = 0 ve v_C′(0) = 0 koşullarıyla:' },
      { formula: 'v_C(t) = V · [1 − (1 + αt)·e^(−αt)]   (ζ = 1)', where: `Aşma yok; t = 1/α’da son değerin %${pc(CRIT_26, 0)}’sı, t = 4/α’da %${pc(CRIT_91, 0)}’i.` },
      { p: '**Aşırı sönümde** (ζ > 1) iki reel kök vardır. Sıfıra yakın olanı s₁ = −α + √(α² − ω₀²) yavaş terimi belirler. ζ büyükken √(1 − x) ≈ 1 − x/2 yaklaşımıyla s₁ = −α·[1 − √(1 − ω₀²/α²)] ≈ −ω₀²/(2α) = −1/(RC). Yani çok aşırı sönümlü RLC, bobin yokmuş gibi sıradan bir RC gibi davranır: R büyüdükçe **daha da yavaşlar**.' },
      { fig: dampPlot, caption: 'Normalize adım cevapları: ζ = 0,15 salınımlı, ζ = 1 aşmasız ve en hızlı, ζ = 2,5 yavaş.' },
      { p: 'Uygulamadaki L = 10 H ve C = 22 µF ile birkaç direnç değeri (R_toplam = R + 51 Ω):' },
      { table: { head: ['R', 'ζ', 'Kökler (1/s)', 'Oturma (%2)'], rows: REGIMES } },
      { h: 'Oturma süresi' },
      { p: '%2 bandına oturma süresi yaklaşık t_s ≈ 4 / α = 4 / (ζω₀) (ζ < 1 için). Az sönümde ζ küçük, salınım uzun sürer; aşırı sönümde baskın kök s₁ = −α + √(α² − ω₀²) sıfıra yaklaşır ve cevap yine yavaşlar. **En hızlı aşmasız** cevap ζ = 1’dedir.' },
      { p: 'Formül nereden geliyor? Az sönümde hata, e^(−αt) zarfının içinde salınır. Zarfın %2’ye inmesi için e^(−αt) = 0,02 → t = ln 50 / α ≈ 3,9/α ≈ 4/α. Bu, zarfa dayalı bir tahmindir; gerçek oturma, salınımın o an nerede olduğuna göre biraz farklı çıkar.' },
      { fig: tsPlot, caption: `Gerçek %2 oturma süresi (ω₀·t_s) ζ’ya göre. Testere dişleri, salınımın bir tepesinin bandın içine girip çıkmasından gelir. En kısa değer ζ ≈ ${fmt(TS_BEST[0])}’de (ω₀·t_s ≈ ${fmt(TS_BEST[1], 1)}); ζ = 1’de ${fmt(TS_1, 1)}.` },
      { p: `Grafik bir inceliği gösteriyor: **aşmasız** en hızlı cevap ζ = 1’dedir, ama ilk aşmanın %2 bandının içinde kalmasına izin verirsen ζ ≈ ${fmt(TS_BEST[0])} daha çabuk oturur (orada aşma ≈ %${pc(MP_BEST, 1)}). Tasarımda sık seçilen ζ ≈ 0,7’de aşma %${pc(S43_MP, 1)}’dır ve %2 bandından taşar; bu yüzden %2 ölçütüyle oturması ζ = 1’den bile biraz uzundur (ω₀·t_s ≈ ${fmt(TS_07, 1)}). ζ ≈ 0,7, hızlı yükselişle küçük aşma arasında bir uzlaşmadır, en kısa oturma noktası değil.` },
      { table: { head: ['Uygulama', 'Tipik ζ', 'Neden'], rows: [['Araç süspansiyonu', '0,2–0,4 (konfor) … 0,7', 'Hafif aşma kabul, hızlı tepki'], ['Ölçü aleti ibresi', '≈ 0,7', 'Hızlı ve az salınımlı okuma'], ['Kapı kapatıcı', '≥ 1', 'Asla çarpmamalı'], ['Güç kaynağı LC filtresi', '0,5–1', 'Açılışta aşırı gerilim olmamalı']] } },
      { h: 'Çözümlü örnekler' },
      { example: { title: 'Örnek 1: kritik direnç parçası', q: 'L = 10 mH, C = 100 nF olan seri RLC’de bobinin sargı direnci 20 Ω, kaynağın iç direnci 50 Ω. Kritik sönüm için eklenecek direnç parçası kaç ohm olmalı?', given: ['L = 10 mH', 'C = 100 nF', 'iç dirençler toplamı 70 Ω'], steps: [`R_kritik = 2·√(L/C) = 2·√(10⁻² / 10⁻⁷) = 2·√(10⁵) ≈ ${fmt(S41_RC, 0)} Ω (toplam).`, `Parça: ${fmt(S41_RC, 0)} − 70 ≈ ${fmt(S41_RC - S41.Rx, 0)} Ω. En yakın standart değer 560 Ω.`, `560 Ω ile ζ = 630 / ${fmt(S41_RC, 0)} ≈ ${fmt(630 / S41_RC, 3)}: kritiğin çok az altında.`], result: `≈ ${fmt(S41_RC - S41.Rx, 0)} Ω; 560 Ω kullanılırsa ζ ≈ ${fmt(630 / S41_RC, 2)} olur, aşma gözle görülmeyecek kadar küçüktür.`, verify: [S41_RC, 632.5, 0.001] } },
      { example: { title: 'Örnek 2: uygulamada aşırı sönüm', q: 'Uygulamadaki devrede (L = 10 H, C = 22 µF, iç dirençler 51 Ω) R = 2,2 kΩ takarsan ζ, kökler ve baskın zaman sabiti ne olur? 500 ms’lik yarım periyotta kondansatör 5 V’a oturur mu?', given: ['R_toplam = 2251 Ω', 'L = 10 H', 'C = 22 µF'], steps: [`α = 2251 / 20 ≈ ${fmt(S42.alpha, 1)} 1/s, ω₀² = 1/(LC) ≈ ${fmt(S42.w0 ** 2, 0)} 1/s² → ζ = α/ω₀ ≈ ${fmt(S42.zeta, 2)} (aşırı sönümlü).`, `√(α² − ω₀²) ≈ ${fmt(S42_D, 1)} → s₁ ≈ −${fmt(-S42_S1, 1)}, s₂ ≈ −${fmt(-S42_S2, 1)} 1/s.`, `Baskın zaman sabiti: 1/|s₁| ≈ ${ms(S42_TAU, 1)} ms. RC yaklaşımı ${ms(S42_RCT, 1)} ms verirdi; ζ çok büyük olmadığı için fark %${pc(S42_RCT / S42_TAU - 1, 0)}.`, `5τ ≈ ${ms(5 * S42_TAU, 0)} ms < 500 ms.`], result: `ζ ≈ ${fmt(S42.zeta, 2)}, baskın τ ≈ ${ms(S42_TAU, 1)} ms; kondansatör yarım periyot içinde aşmadan 5 V’a oturur.`, verify: [S42_TAU * 1000, 44.59, 0.005] } },
      { example: { title: 'Örnek 3: ζ = 0,7 tasarımı', q: 'L = 0,1 H, C = 10 µF ile ζ = 0,7 istiyorsun. Toplam R, aşma ve %2 oturma süresi ne olur?', given: ['L = 0,1 H', 'C = 10 µF', 'ζ = 0,7'], steps: [`R = 2ζ·√(L/C) = 1,4 · √(10⁴) = ${fmt(S43_R, 0)} Ω.`, `ω₀ = 1/√(10⁻⁶) = ${fmt(S43.w0, 0)} rad/s; M_p = e^(−π·0,7/√0,51) ≈ %${pc(S43_MP, 1)}.`, `Zarf tahmini: t_s ≈ 4/(ζω₀) = 4/${fmt(S43.alpha, 0)} ≈ ${ms(4 / S43.alpha, 1)} ms. Yukarıdaki grafikten kesin değer: ${fmt(TS_07, 1)}/ω₀ ≈ ${ms(TS_07 / S43.w0, 1)} ms.`], result: `R = ${fmt(S43_R, 0)} Ω, aşma ≈ %${pc(S43_MP, 1)}, oturma ≈ ${ms(TS_07 / S43.w0, 1)} ms (zarf tahmini ${ms(4 / S43.alpha, 1)} ms).`, verify: [S43_R, 140, 0.001] } },
      { h: 'Sık yapılan hatalar ve gerçek dünya' },
      { box: 'mistake', text: 'R_kritik hesabında jeneratörün çıkış direncini ve bobinin sargı direncini unutmak: ζ toplam seri dirence bağlıdır.' },
      { box: 'mistake', text: 'R artınca cevabın hep yavaşladığını sanmak. Az sönüm bölgesinde R artınca salınım daha çabuk söner ve oturma kısalır; ζ = 1’i geçtikten sonra ise cevap yavaşlar.' },
      { box: 'mistake', text: 'Aşırı sönümde t_s ≈ 4/α kullanmak. O formül salınım zarfına dayanır ve yalnız ζ < 1 için geçerlidir; ζ > 1’de baskın kökün zaman sabitini (1/|s₁|) kullan.' },
      { box: 'note', title: 'Simülatörde ve gerçekte', text: 'Simülatörde direnç ve kondansatör değerleri, tolerans ayarı açılmadıkça tam değerindedir. Gerçekte direncin %1–5, kondansatörün %5–20 toleransı ve sıcaklık kayması ζ’yı birkaç yüzde oynatır; kritik sönüm pratikte "ζ ≈ 1 civarı" demektir. Kritiğin biraz altındaki bir devrenin %1’in altındaki aşmasını osiloskop ekranında görmek de zordur.' },
      ...DEEP15.sonum.body,
      { recap: ['Kritik sönüm: α = ω₀ ⇔ R_toplam = 2·√(L/C).', 'ζ = 1: v_C = V·[1 − (1 + αt)·e^(−αt)], aşmasız en hızlı cevap.', 'ζ ≫ 1: baskın kök s₁ ≈ −1/(RC); R büyüdükçe cevap yavaşlar.', 'ζ < 1: t_s ≈ 4/α = 4/(ζω₀) (zarf tahmini); R artınca salınım daha çabuk söner.', `%2 ölçütüyle en kısa oturma ζ ≈ ${fmt(TS_BEST[0])} civarındadır; ζ ≈ 0,7 aşma ile hız arasında bir uzlaşmadır.`, DEEP15.sonum.recap] },
      { check: [
        { q: 'ζ = 0,5 olan bir seri RLC’yi kritik sönüme getirmek için toplam R’yi kaç katına çıkarmalısın?', a: 'ζ, R ile doğru orantılıdır (ζ = (R/2)·√(C/L)): 2 katına.' },
        { q: 'ζ = 10 olan RLC’nin yavaş zaman sabiti yaklaşık nedir?', a: 'τ ≈ RC, çünkü s₁ ≈ −1/(RC). Bobin pratikte etkisizdir; devre basit bir RC gibi dolar.' },
        { q: 'Kritik sönümde t = 1/α anında son değerin yüzde kaçına ulaşılır?', a: `1 − 2·e^(−1) ≈ %${pc(CRIT_26, 0)}. RC’deki %63’ten azdır, çünkü bobin akımı sıfırdan başladığı için v_C′(0) = 0’dır.` },
        { q: 'Osiloskopta kritik sönümü aşırı sönümden nasıl ayırt edersin?', a: 'İkisi de aşmasızdır; kritikte son değere varış en kısadır. R’yi biraz azaltınca küçük bir aşma beliriyorsa kritiğe yakınsın.' },
        { q: 'Kapı kapatıcılar neden ζ ≥ 1’e, ölçü aletleri ≈ 0,7’ye ayarlanır?', a: 'Kapının hedefi aşması, yani çarpması kabul edilemez. İbrede küçük bir aşma sorun değildir; hızlı okumak daha önemlidir.' },
        ...DEEP15.sonum.check,
      ] },
    ],
  'l15-laplace': [
      { h: 'Neden Laplace?' },
      { p: 'Laplace dönüşümü L{f(t)} = F(s) = ∫₀^∞ f(t)·e^(−st) dt, türevi **s ile çarpmaya** çevirir: L{df/dt} = s·F(s) − f(0⁻). Böylece diferansiyel denklemler cebirsel denklemlere dönüşür ve başlangıç koşulları otomatik olarak işin içine girer.' },
      { p: 'Üç enerji deposu olan bir devrede zaman domeninde üçüncü derece bir denklem kurup sabitleri tek tek bulmak yorucudur. Kontrol mühendisliği ve filtre tasarımı bu yüzden s-domeninde çalışır: her eleman bir empedans olur, devre Ohm ve Kirchhoff yasalarıyla cebirsel olarak çözülür, sonuç tablodan zamana geri çevrilir. Burada **s = σ + jω**, birimi 1/s olan karmaşık frekanstır.' },
      { h: 'Türev neden s ile çarpma olur?' },
      { steps: ['Tanım: L{f′} = ∫₀^∞ f′(t)·e^(−st) dt.', 'Kısmi integrasyon (u = e^(−st), dv = f′·dt): [f(t)·e^(−st)]₀^∞ + s·∫₀^∞ f(t)·e^(−st) dt.', 'Re(s) yeterince büyükse üst sınırdaki terim sıfırdır, alt sınır −f(0⁻) verir: L{f′} = s·F(s) − f(0⁻).', 'Aynı yolla bir üstel: L{e^(−at)} = ∫₀^∞ e^(−(s+a)t) dt = 1/(s + a). a = 0 alınırsa birim adım: L{1} = 1/s.'] },
      { table: { head: ['f(t), t ≥ 0', 'F(s)'], rows: [['1 (birim adım)', '1/s'], ['t', '1/s²'], ['e^(−at)', '1/(s + a)'], ['e^(−at)·sin ωt', 'ω / [(s + a)² + ω²]'], ['e^(−at)·cos ωt', '(s + a) / [(s + a)² + ω²]'], ['df/dt', 's·F(s) − f(0⁻)'], ['∫₀^t f(τ) dτ', 'F(s) / s']] } },
      { table: { head: ['Eleman', 'Zaman domeni', 's-domeni empedansı'], rows: [['Direnç', 'v = R·i', 'R'], ['Bobin', 'v = L·di/dt', 'sL  (+ başlangıç akımı için L·i(0) kaynağı)'], ['Kondansatör', 'i = C·dv/dt', '1/(sC)  (+ v(0)/s kaynağı)']] } },
      { p: 'Empedanslar doğrudan türev kuralından çıkar. Bobin: v = L·di/dt → V(s) = sL·I(s) − L·i(0⁻); ilk terim sL empedansı, ikincisi başlangıç akımını temsil eden seri bir kaynaktır. Kondansatör: i = C·dv/dt → I(s) = sC·V(s) − C·v(0⁻); V(s) için çözünce 1/(sC) empedansı ile seri v(0⁻)/s kaynağı çıkar.' },
      { h: 'Seri RLC’nin transfer fonksiyonu' },
      { fig: sFig, caption: 's-domeninde seri RLC (sıfır başlangıç koşulu). Adım girişi V₀/s olur; elemanlar dirençmiş gibi seri toplanır.' },
      { formula: 'H(s) = V_C(s) / V(s) = (1/sC) / (R + sL + 1/sC) = ω₀² / (s² + 2αs + ω₀²)', where: 'Payda = karakteristik polinom; kökleri = **kutuplar**. Kutupların hepsi sol yarı düzlemdeyse sistem kararlıdır.' },
      { p: 'Bu, gerilim bölücü kuralının aynısıdır: V_C = V·Z_C / (Z_R + Z_L + Z_C). Pay ve paydayı sC ile çarpınca 1/(LCs² + RCs + 1), LC’ye bölünce ω₀²/(s² + 2αs + ω₀²) çıkar. **Transfer fonksiyonu** H(s), sıfır başlangıç koşulunda çıkışın dönüşümünün girişinkine oranıdır. **Kutup**, paydayı sıfır yapan s değeridir; her kutup cevapta bir e^(s·t) terimi doğurur.' },
      { box: 'note', title: 'Fiziksel anlamı', text: 'Bir kutbun s-düzlemindeki yeri, ürettiği zaman teriminin parmak izidir. Reel kısım σ (1/s) terimin ne hızla söndüğünü verir: kutup sanal eksenden ne kadar soldaysa terim o kadar çabuk söner (zaman sabiti 1/|σ|). Sanal kısım ω (rad/s) salınımın açısal frekansıdır; reel eksendeki kutup salınım yapmaz. Bu yüzden cevabı çoğu zaman sanal eksene en yakın kutup (baskın kutup) belirler: uygulamadaki devrede s₁ ≈ −31 s⁻¹ terimi, s₂ ≈ −3270 s⁻¹ teriminden yüz kat yavaş söner.' },
      { fig: polePlot, caption: 'ω₀’a normalize s-düzlemi; kesikli çizgi |s| = ω₀ çemberi. Az sönümde kutuplar bu çemberin üstündedir; ζ = 1’de reel eksende birleşir; aşırı sönümde biri sıfıra, diğeri sola kaçar. Sanal eksene yakın kutup yavaş söner.' },
      { p: 'Adım girişi V(s) = V₀/s. Cevap V_C(s) = V₀·ω₀² / [s·(s − s₁)(s − s₂)] **kısmi kesirlere** ayrılıp ters dönüşüm tablosundan zaman fonksiyonu yazılır:' },
      { formula: 'v_C(t) = V₀·[1 + (s₂·e^(s₁t) − s₁·e^(s₂t)) / (s₁ − s₂)]   (aşırı sönüm, s₁ ≠ s₂ reel)', where: 'Kısmi kesir katsayıları: s = 0’da V₀, s₁’de V₀·s₂/(s₁ − s₂), s₂’de −V₀·s₁/(s₁ − s₂). ω₀² = s₁·s₂ kullanıldı.' },
      { steps: ['t = 0⁻’daki başlangıç koşullarını bul: kondansatör gerilimleri, bobin akımları.', 'Devreyi s-domenine çiz: R, sL, 1/(sC); adım kaynağı V₀/s; başlangıç koşulları ek kaynaklar.', 'Düğüm ya da çevre yöntemiyle istenen büyüklüğü s’nin bir oranı olarak çöz.', 'Paydanın köklerini (kutupları) bul ve kısmi kesirlere ayır.', 'Her terimi tablodan zamana çevir; sonucu başlangıç ve son değer teoremleriyle kontrol et.'] },
      { h: 'Kısayollar' },
      { list: ['**Son değer teoremi:** f(∞) = lim(s→0) s·F(s) (kutuplar sol yarı düzlemdeyse).', '**Başlangıç değer teoremi:** f(0⁺) = lim(s→∞) s·F(s).', 'Bu devrede: v_C(∞) = lim s·(V₀/s)·H(s) = V₀·H(0) = V₀.'] },
      { box: 'tip', text: 'Ders 5.4’teki Bode grafiği, H(s)’de s = jω konarak elde edilen |H(jω)|’dır. Laplace hem geçici hali hem frekans cevabını tek çatı altında toplar.' },
      { h: 'Çözümlü örnekler' },
      { example: { title: 'Örnek 1: RC’yi Laplace ile çöz', q: '5 V adım, R = 10 kΩ, boş C = 10 µF seri. V_C(s)’i yaz, kısmi kesirlere ayır, t = 0,2 s’deki gerilimi bul.', given: ['V₀ = 5 V', 'R = 10 kΩ', 'C = 10 µF'], steps: ['Bölücü: V_C(s) = (5/s) · (1/sC) / (R + 1/sC) = (5/s) · 1/(1 + sRC).', `RC = 0,1 s: V_C(s) = ${fmt(LP1.V * LP1_A, 0)} / [s·(s + ${fmt(LP1_A, 0)})].`, `A/s + B/(s + 10) yaz: A = 50/10 = 5 (s = 0’da), B = 50/(−10) = −5 (s = −10’da).`, `Tablodan: v_C(t) = 5 − 5·e^(−10t). t = 0,2 s: 5·(1 − e^(−2)) ≈ ${fmt(LP1_V)} V.`], result: `≈ ${fmt(LP1_V)} V. Laplace, 15.1’deki sonucu verdi; tek kutup s = −10 = −1/τ.`, verify: [LP1_V, 4.323, 0.001] } },
      { example: { title: 'Örnek 2: uygulama devresi, farklı direnç', q: 'Uygulamadaki devrede (10 V, L = 1 H, C = 10 µF) direnç 3,3 kΩ yerine 1 kΩ olsaydı (toplam ≈ 1001 Ω) kutuplar ne olurdu? Anahtar kapandıktan 10 ms sonra v_C kaç volt olurdu?', given: ['V₀ = 10 V', 'R_toplam = 1001 Ω', 'L = 1 H', 'C = 10 µF'], steps: [`α = 1001/2 = ${fmt(LP2.alpha, 1)} 1/s, ω₀ = 1/√(10⁻⁵) ≈ ${fmt(LP2.w0, 1)} rad/s → ζ ≈ ${fmt(LP2.zeta, 2)}: aşırı sönümlü.`, `√(α² − ω₀²) ≈ ${fmt(LP2_D, 1)} → s₁ ≈ −${fmt(-LP2_S1, 1)}, s₂ ≈ −${fmt(-LP2_S2, 1)} 1/s.`, `Katsayılar: 10·s₂/(s₁ − s₂) ≈ −${fmt(-LP2_K1)} V ve −10·s₁/(s₁ − s₂) ≈ ${fmt(LP2_K2)} V. Kontrol: 10 − ${fmt(-LP2_K1)} + ${fmt(LP2_K2)} = 0 = v_C(0).`, `v_C(0,01) = 10 − ${fmt(-LP2_K1)}·e^(−${fmt(-LP2_S1 * 0.01, 3)}) + ${fmt(LP2_K2)}·e^(−${fmt(-LP2_S2 * 0.01, 2)}) ≈ ${fmt(LP2_V)} V.`], result: `Kutuplar ≈ −${fmt(-LP2_S1, 0)} ve −${fmt(-LP2_S2, 0)} 1/s; 10 ms sonra v_C ≈ ${fmt(LP2_V)} V. Hızlı kutbun terimi o ana kadar neredeyse sönmüştür.`, verify: [LP2_V, 6.285, 0.002] } },
      { example: { title: 'Örnek 3: başlangıç değer teoremiyle akım', q: 'Uygulamadaki devrede (10 V, R = 3,3 kΩ, L = 1 H, C = 10 µF) akımın dönüşümü I(s) nedir? i(0⁺), di/dt(0⁺) ve i(∞)’u teoremlerle bul.', given: ['V₀ = 10 V', 'L = 1 H'], steps: ['I(s) = (V₀/s) / (R + sL + 1/(sC)). Pay ve paydayı sC ile çarp, C’ye böl: I(s) = V₀ / (L·s² + R·s + 1/C).', 'i(0⁺) = lim(s→∞) s·I(s) = lim V₀·s / (L·s² + …) = 0: bobin akımının sürekliliği.', `di/dt’nin dönüşümü s·I(s) − i(0⁺) = s·I(s). Teoremi buna uygula: di/dt(0⁺) = lim(s→∞) s²·I(s) = V₀/L = ${fmt(LP3_DI, 0)} A/s.`, 'i(∞) = lim(s→0) s·I(s) = 0: DC’de kondansatör açık devredir. Kutuplar sol yarı düzlemde olduğu için teorem geçerlidir.'], result: `i(0⁺) = 0, di/dt(0⁺) = ${fmt(LP3_DI, 0)} A/s, i(∞) = 0. Fiziksel kontrol: t = 0⁺’da i ve v_C sıfırdır, 10 V’un tamamı bobindedir ve di/dt = v_L/L.`, verify: [LP3_DI, 10, 0.001] } },
      { h: 'Sık yapılan hatalar ve gerçek dünya' },
      { box: 'mistake', text: 'Son değer teoremini her yerde kullanmak. Sağ yarı düzlemde ya da sanal eksende kutup varsa (sinüs girişi, sönümsüz LC) f(∞) yoktur ama formül yine bir sayı üretir. Önce kutuplara bak.' },
      { box: 'mistake', text: 'Başlangıç koşulunu unutmak. Dolu bir kondansatörü boşmuş gibi çözersen sonuç yanlış olur: 1/(sC) ile seri v(0⁻)/s kaynağını eklemelisin.' },
      { box: 'note', title: 'Simülatörde ve gerçekte', text: `Simülatör Laplace kullanmaz: devre denklemlerini zamanda adım adım sayısal olarak entegre eder (0,5 ms’lik temel adım, 2. derece Gear yöntemi). Bu devrede hızlı kutbun zaman sabiti ${ms(LP_FAST, 2)} ms, yani adımdan kısa olduğundan anahtar kapandıktan sonraki ilk milisaniyenin ayrıntısı doğru çözülmez. Yöntem kararlı olduğundan bu terim yine söner; baskın kutup ve son değer doğru çıkar. Voltmetrenin iç direnci 10 MΩ’dur; son durumda küçük bir akım bu yüzden akar. Elektrolitik kondansatör ters bağlanırsa ya da anma geriliminin 1,2 katını aşarsa patlar; ESR ve sızıntı akımı modellenmez.` },
      ...DEEP15.laplace.body,
      { recap: ['L{f′} = s·F(s) − f(0⁻): türev s ile çarpmaya dönüşür, başlangıç koşulu ek terim olur.', 'Empedanslar R, sL, 1/(sC); başlangıç koşulları seri kaynaklar (L·i(0), v(0)/s) olarak eklenir.', 'H(s)’nin payda kökleri kutuplardır; her kutup bir e^(s·t) terimi doğurur, sol yarı düzlem sönen terim demektir.', 'Kısmi kesirler ve dönüşüm tablosuyla zaman fonksiyonuna dönülür.', 'Başlangıç değeri lim(s→∞) s·F(s); son değer lim(s→0) s·F(s), yalnız kararlı sistemde.', DEEP15.laplace.recap] },
      { check: [
        { q: 'f(t) = 2 − 2·e^(−4t) ise F(s) nedir? Son değer teoremiyle kontrol et.', a: 'F(s) = 2/s − 2/(s + 4) = 8 / [s·(s + 4)]. lim(s→0) s·F(s) = 8/4 = 2 = f(∞).' },
        { q: 'Başlangıçta 3 V’a dolu bir kondansatörün s-domeni modeli nedir?', a: '1/(sC) empedansına seri 3/s gerilim kaynağı (ya da eşdeğeri olarak paralel bir akım kaynağı).' },
        { q: 'Kutupları s = −2 ± j10 olan bir sistemin adım cevabı nasıldır?', a: `e^(−2t) zarfıyla sönen, ω = 10 rad/s’lik (≈ ${fmt(10 / (2 * Math.PI))} Hz) bir salınım. Zarfın zaman sabiti 0,5 s’dir.` },
        { q: 'F(s) = 1/[s·(s − 2)] için son değer teoremi −1/2 verir. Doğru mu?', a: 'Hayır. s = 2 kutbu sağ yarı düzlemdedir; f(t) = (e^(2t) − 1)/2 sınırsız büyür. Teorem burada geçersizdir.' },
        ...DEEP15.laplace.check,
      ] },
    ],
};
