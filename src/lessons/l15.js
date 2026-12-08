// Seviye 15 — Birinci ve ikinci derece devrelerde geçici hal (üniversite)
// RC ve RL adım cevabı, seri RLC, sönüm rejimleri, Laplace dönüşümüyle çözüm.
import { lab, first, I, V, scopePP, plot, byLabel, sketch, sym, ARROW_DEF } from './kit.js';

const GEN_R = 50; // Ω — sinyal jeneratörünün çıkış direnci
const fmt = (v, d = 2) => v.toFixed(d).replace('.', ',');

/** Seri RLC parametreleri (R toplam, L henry, C farad) */
export function rlc(R, L, C) {
  const w0 = 1 / Math.sqrt(L * C);
  const alpha = R / (2 * L);
  const zeta = alpha / w0;
  const wd = zeta < 1 ? w0 * Math.sqrt(1 - zeta * zeta) : 0;
  const Mp = zeta < 1 ? Math.exp((-Math.PI * zeta) / Math.sqrt(1 - zeta * zeta)) : 0;
  return { w0, alpha, zeta, wd, Mp, f0: w0 / (2 * Math.PI), fd: wd / (2 * Math.PI) };
}

const rcTau = (x) => (byLabel(x, 'R').props.resistance + GEN_R) * byLabel(x, 'C').props.capacitance * 1e-6;
const rlTau = (x) => (byLabel(x, 'L').props.inductance * 1e-3) / (byLabel(x, 'R').props.resistance + GEN_R + byLabel(x, 'L').props.resistance);
const rlcOf = (x) => rlc(byLabel(x, 'R').props.resistance + GEN_R + byLabel(x, 'L').props.resistance, byLabel(x, 'L').props.inductance * 1e-3, byLabel(x, 'C').props.capacitance * 1e-6);

/** Kare dalga + seri devre + osiloskop (CH1 giriş, CH2 ölçülen eleman) */
function squareBench(L, parts, { freq, amp = 2.5, off = 2.5, timeDiv, vDiv = 1 }) {
  const g = L.add('funcgen', { waveform: 'square', freq, amplitude: amp, offset: off }, -11, 0, 1);
  const sc = L.add('scope', { timeDiv, vDiv1: vDiv, vDiv2: vDiv }, 3, 8);
  let prev = L.T(g, 'Çıkış');
  parts.forEach((p, i) => {
    L.wire(prev, L.T(p, 0), i ? 'orange' : 'red');
    prev = L.T(p, 1);
  });
  L.wire(prev, L.T(g, 'GND'), 'black');
  L.wire(L.T(sc, 'CH1'), L.T(g, 'Çıkış'), 'yellow');
  L.wire(L.T(sc, 'GND'), L.T(g, 'GND'), 'black');
  return { g, sc };
}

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

// 15.3–15.4 başlangıç değerleri
const R0 = 100;
const L0 = 10; // H
const C0 = 22e-6;
const P0 = rlc(R0 + GEN_R + 1, L0, C0);
const RCRIT = 2 * Math.sqrt(L0 / C0) - GEN_R - 1;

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
const RC_T = (4700 + GEN_R) * 4.7e-6; // uygulamadaki τ (metinde yazılmaz)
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
const RL_VR2 = 470 * (10 / 10) * 0.002; // doğrusal yaklaşım: (V/L)·t·R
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
const RLC_ENV = Math.exp(-P0.alpha * 0.5); // uygulamada yarım periyot sonunda zarf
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
const LP_FAST = 1 / (rlc(3301, 1, 10e-6).alpha + Math.sqrt(rlc(3301, 1, 10e-6).alpha ** 2 - 1e5)); // hızlı kutbun zaman sabiti (s)

export const L15 = [
  // ------------------------------------------------------------------ 15.1
  {
    id: 'l15-rc',
    level: 15,
    title: '15.1 RC devresinin adım cevabı',
    tagline: 'Birinci derece diferansiyel denklem',
    duration: '30 dk',
    parts: ['Sinyal jeneratörü (kare)', 'Direnç', 'Kondansatör', 'Osiloskop'],
    goals: ['RC devresinin diferansiyel denklemini kurmak ve çözmek', 'Zaman sabitini osiloskopta %63 noktasından okumak', 'Genel çözüm kalıbını (başlangıç, son değer, τ) her birinci derece devreye uygulamak'],
    theory: [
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
      { recap: ['KGY ve i = C·dv/dt → RC·dv_C/dt + v_C = V: birinci derece doğrusal denklem, çözümü üsteldir.', 'Her birinci derece devre: x(t) = x(∞) + [x(0⁺) − x(∞)]·e^(−t/τ), τ = R_th·C.', 'v_C süreklidir (sıçraması sonsuz akım ister); akım ise anahtarlama anında sıçrayabilir.', 'Her τ’da kalan fark %36,8’ine iner: τ’da %63,2, 5τ’da %99,3 tamamlanır.', 'Kaynakların iç direnci (jeneratörde 50 Ω) R_th’ye eklenir.'] },
      { check: [
        { q: 'Boşalan bir kondansatörün gerilimi 3τ sonra başlangıç değerinin yüzde kaçıdır?', a: `e^(−3) ≈ %${pc(Math.exp(-3))}. Kalan değer her τ’da 0,368 ile çarpılır.` },
        { q: 'Aynı RC’de R’yi iki katına çıkarırsan i(0⁺) ve τ nasıl değişir?', a: 'i(0⁺) = V/R yarıya iner, τ = RC iki katına çıkar. Kondansatör aynı yükü daha küçük akımla, daha uzun sürede toplar.' },
        { q: 'Uygulamada kare dalgayı 4 Hz’den 40 Hz’e çıkarırsan CH2 neye benzer?', a: 'Yarım periyot 12,5 ms olur, τ’dan kısadır: kondansatör dolup boşalmaya vakit bulamaz. CH2 ortalama değer (≈ 2,5 V) etrafında küçük genlikli bir üçgene benzer.' },
        { q: 'Teğet yöntemiyle τ ölçerken neden t = 0’daki teğeti kullanırız?', a: 'Eğim yalnız başlangıçta (V − v_C(0))/τ kadar basittir; bu teğet son değer çizgisini tam τ’da keser. Başka bir noktadaki teğet farklı bir süre verir.' },
      ] },
    ],
    setup() {
      const L = lab();
      const r = L.add('resistor', { resistance: 4700 }, -5, -4);
      const c = L.add('capacitor', { capacitance: 4.7 }, 2, 0, 1);
      r.label = 'R';
      c.label = 'C';
      const { sc } = squareBench(L, [r, c], { freq: 4, timeDiv: 0.02, vDiv: 1 });
      L.wire(L.T(sc, 'CH2'), L.T(c, 0), 'blue');
      L.note('CH1: giriş (0–5 V kare) · CH2: kondansatör', 0, -8);
      return L.c;
    },
    setupText: '4 Hz, 0–5 V kare dalga → **R = 4,7 kΩ** → **C = 4,7 µF**. Osiloskop CH1 girişi, CH2 kondansatör gerilimini gösteriyor. Simülasyonu çalıştır ve osiloskopu seç.',
    steps: [
      { kind: 'calc', text: 'Zaman sabiti τ = (R + 50 Ω)·C kaç **ms**?', unit: 'ms', answer: (4700 + GEN_R) * 4.7e-3, tol: 0.03, why: '4750 Ω × 4,7 µF ≈ 22,3 ms.' },
      { kind: 'observe', text: 'Osiloskopta CH2’nin üstel olarak yükselip düştüğünü gör. Kare dalganın her yarım periyodu (125 ms) yaklaşık 5,6τ: kondansatör tam dolup boşalıyor.', why: '125 / 22,3 ≈ 5,6 τ > 5τ.' },
      { kind: 'measure', text: 'CH2 eğrisinde gerilimin **3,16 V**’a (5 V’un %63’ü) ulaştığı süre kaç ms?', unit: 'ms', answer: (x) => rcTau(x) * 1000, tol: 0.1, why: 'Bu süre tam olarak τ’dur.' },
      { kind: 'calc', text: 'Yükselen kenardan **10 ms** sonra v_C kaç volt? (C başta boş)', unit: 'V', answer: 5 * (1 - Math.exp(-10 / ((4700 + GEN_R) * 4.7e-3))), tol: 0.03, why: 'v_C = 5·(1 − e^(−10/22,3)) ≈ 1,81 V.' },
      { text: 'Yalnızca **R**’yi değiştirerek τ’yu **47 ms ± %10** yap.', hint: 'R + 50 = 47 ms / 4,7 µF = 10 kΩ → R ≈ 10 kΩ. Kare dalga artık tam dolmaya yetmeyecek; bunu da gözle.', check: (x) => { const t = rcTau(x) * 1000; return t >= 42.3 && t <= 51.7 && byLabel(x, 'C').props.capacitance === 4.7; }, why: 'Yarım periyot şimdi ~2,7τ: CH2 tam 5 V’a ulaşamadan geri dönüyor (üçgene benzeyen dalga). Bu, alçak geçiren filtrenin zaman domenindeki görünümüdür.' },
    ],
    quiz: [
      { q: 'v_C(0) = 2 V, son değer 10 V, τ = 1 ms. t = 1 ms’de v_C?', options: ['6,3 V', '7,06 V', '8 V', '3,7 V'], answer: 1, explain: '10 + (2 − 10)·e^(−1) = 10 − 2,94 = 7,06 V.' },
      { q: 'Anahtar kapandığı anda (t = 0⁺) boş kondansatör nasıl davranır?', options: ['Açık devre', 'Kısa devre', 'Akım kaynağı', 'Sonsuz direnç'], answer: 1, explain: 'Gerilim sıfırdan başlar; akım yalnızca R ile sınırlanır.' },
      { q: 'Kondansatörün gördüğü Thevenin direnci 2 kΩ, C = 10 µF. τ?', options: ['0,2 ms', '2 ms', '20 ms', '200 ms'], answer: 2, explain: '2000 × 10⁻⁵ = 0,02 s.' },
    ],
    summary: ['RC·dv/dt + v = V → üstel çözüm, τ = R_th·C.', 'x(t) = x(∞) + [x(0⁺) − x(∞)]·e^(−t/τ).', 'v_C süreklidir, akım sıçrayabilir.', 't = τ’da %63, 5τ’da %99.'],
  },

  // ------------------------------------------------------------------ 15.2
  {
    id: 'l15-rl',
    level: 15,
    title: '15.2 RL devresi ve bobin akımının sürekliliği',
    tagline: 'τ = L / R',
    duration: '25 dk',
    parts: ['Sinyal jeneratörü (kare)', 'Direnç', 'Bobin (10 H)', 'Osiloskop'],
    goals: ['RL devresinin adım cevabını çıkarmak', 'Bobin akımının anlık değişemeyeceğini açıklamak', 'Endüktif yük kesilirken oluşan gerilim sıçramasını ve serbest geçiş diyotunu yorumlamak'],
    theory: [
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
      { example: { title: 'Örnek 1: akım ne kadar hızlı kurulur?', q: '12 V kaynak, L = 100 mH ve toplam R = 47 Ω seri bağlı. Zaman sabiti, son akım ve anahtar kapandıktan 1 ms sonraki akım nedir?', given: ['V = 12 V', 'L = 100 mH', 'R = 47 Ω'], steps: [`τ = L/R = 0,1 / 47 ≈ ${ms(RL1_TAU, 2)} ms.`, `I∞ = V/R = 12 / 47 ≈ ${fmt(RL1_I * 1000, 0)} mA.`, `i(1 ms) = ${fmt(RL1_I * 1000, 0)} · (1 − e^(−1/${ms(RL1_TAU, 2)})) ≈ ${fmt(RL1_IT * 1000, 1)} mA.`], result: `τ ≈ ${ms(RL1_TAU, 2)} ms, I∞ ≈ ${fmt(RL1_I * 1000, 0)} mA, 1 ms sonra ≈ ${fmt(RL1_IT * 1000, 1)} mA (son değerin %${pc(RL1_IT / RL1_I, 0)}’i).`, verify: [RL1_IT * 1000, 95.74, 0.002] } },
      { example: { title: 'Örnek 2: uygulama devresinde ilk milisaniyeler', q: 'Uygulamadaki devre: 0–10 V kare dalga, L = 10 H (sargı direnci 1 Ω), R = 470 Ω, jeneratör 50 Ω. Yükselen kenardan hemen sonra bobin gerilimi ve akımın artış hızı nedir? 2 ms sonra CH2’de (R üzerinde) yaklaşık kaç volt görürsün?', given: ['V = 10 V', 'L = 10 H', 'R = 470 Ω'], steps: ['t = 0⁺’da akım hâlâ 0’dır (süreklilik): dirençlerde düşüm yok, 10 V’un tamamı bobinin ideal kısmındadır, v_L(0⁺) = 10 V.', 'di/dt = v_L / L = 10 / 10 = 1 A/s, yani 1 mA/ms.', `2 ms, τ’nun yanında kısadır; eğri hâlâ neredeyse düzdür: i ≈ 2 mA → v_R ≈ 470 × 0,002 = ${fmt(RL_VR2)} V.`, `Kesin çözüm üstel olduğu için değer biraz küçüktür (≈ ${fmt(RL_VR2X)} V): eğri baştan beri hafifçe bükülür.`], result: `v_L(0⁺) = 10 V, di/dt = 1 A/s; 2 ms sonra CH2 ≈ ${fmt(RL_VR2X)} V (doğrusal yaklaşımla ${fmt(RL_VR2)} V).`, verify: [RL_VR2X, 0.893, 0.01] } },
      { example: { title: 'Örnek 3: röle bobini ve serbest geçiş diyotu', q: '12 V’luk bir röle bobini: L = 0,1 H, sargı direnci 400 Ω. Transistör akımı 1 µs’de keserse diyotsuz bobin uçlarında yaklaşık ne gerilim oluşur? Diyot varken transistör ne görür, akım ne sürede söner?', given: ['V = 12 V', 'L = 0,1 H', 'R = 400 Ω', 'Δt = 1 µs'], steps: [`Kesilmeden önceki akım: I₀ = 12 / 400 = ${fmt(FB_I * 1000, 0)} mA.`, `Diyotsuz: v ≈ L·ΔI/Δt = 0,1 × 0,03 / 10⁻⁶ ≈ ${fmt(FB_V, 0)} V. Küçük sinyal transistörlerinin dayanımının çok üstü.`, 'Diyotla: bobin gerilimi ≈ 0,7 V’ta kalır; transistörün kollektörü 12 + 0,7 ≈ 12,7 V görür.', `Akım yaklaşık τ = L/R = ${ms(FB_TAU, 2)} ms ile söner (diyot düşümü sönmeyi biraz hızlandırır); 5τ ≈ ${ms(5 * FB_TAU, 2)} ms’de biter.`], result: `Diyotsuz ≈ ${fmt(FB_V, 0)} V, diyotla ≈ 12,7 V; akım yaklaşık ${ms(5 * FB_TAU, 2)} ms’de söner.`, verify: [FB_V, 3000, 0.001] } },
      { h: 'Sık yapılan hatalar ve gerçek dünya' },
      { box: 'mistake', text: 'RC alışkanlığıyla τ = R·L yazmak. Birim kontrolü yanlışı hemen gösterir: H/Ω = (V·s/A)/(V/A) = s; Ω·H ise süre değildir.' },
      { box: 'mistake', text: 'Serbest geçiş diyotunu ters takmak. Katot kaynağın + ucuna bakmalıdır; ters takılırsa anahtar kapanınca kaynağı diyot üzerinden kısa devre eder.' },
      { box: 'note', title: 'Simülatörde ve gerçekte', text: 'Simülatördeki bobin, ideal bir L ile seri sargı direncinden oluşur (bu derste 1 Ω). Çekirdek doygunluğu, histerezis ve sargılar arası kapasite modellenmez. Gerçek 10 H’lik bir bobin demir çekirdekli, ağır bir parçadır ve sargı direnci genellikle 1 Ω’dan çok büyüktür. Simülatörde açık anahtar tamamen açık devredir; kontakta oluşan ark modellenmez. Jeneratörün 50 Ω’u ve her kablonun 1 mΩ’u devrededir.' },
      { recap: ['L·di/dt + R·i = V → i(t) = (V/R)·(1 − e^(−t/τ)), τ = L/R (R: döngüdeki toplam direnç).', 'Bobin akımı süreklidir; t = 0⁺’da boş bobin açık devre, DC son durumda kısa devre gibidir.', 'R büyüdükçe τ küçülür: hedef akım küçülür, başlangıç eğimi V/L ise değişmez.', 'Enerji ½·L·i²; akımı aniden kesmek v = L·di/dt ile çok yüksek gerilim üretir.', 'Serbest geçiş diyotu bobin akımına yol açar ve anahtar gerilimini kaynak + 0,7 V ile sınırlar.'] },
      { check: [
        { q: 'Akım taşıyan bir bobinde anahtar açıldığı an akım ve gerilim ne yapar?', a: 'Akım aynı değerle devam etmek ister; bunu sağlamak için bobin gerilimi işaret değiştirip büyür. Yol yoksa bu gerilim ark ya da delinmeyle boşalır.' },
        { q: 'RL’de τ’yu iki katına çıkarmanın iki yolu nedir, farkları ne?', a: 'L’yi iki katına çıkarmak ya da toplam R’yi yarıya indirmek. İkincisi son akımı da iki katına çıkarır; birincisi son akımı değiştirmez.' },
        { q: '100 mH’lik bobinde 0,2 A akarken ne kadar enerji depolanır?', a: `½ · 0,1 · 0,2² = ${fmt(0.5 * 0.1 * 0.04 * 1000, 0)} mJ.` },
        { q: 'Kare dalgada bobin gerilimi v_L kenarlarda neye benzer?', a: 'Her kenarda sıçrar (yükselen kenarda +V’a, düşende −V’a yakın) ve τ ile sıfıra söner. Akımın türevi olduğu için sivri darbeler görürsün.' },
        { q: 'Serbest geçiş diyotu rölenin bırakmasını neden geciktirir?', a: 'Akım diyot halkasında yalnız sargı direnci ve küçük diyot düşümüyle söner (τ ≈ L/R); manyetik alan hemen kaybolmaz. Daha hızlı bırakma için diyota seri bir zener eklenir; bedeli anahtarın daha yüksek gerilim görmesidir.' },
      ] },
    ],
    setup() {
      const L = lab();
      const ind = L.add('inductor', { inductance: 10000, resistance: 1 }, -4, -4);
      const r = L.add('resistor', { resistance: 470 }, 3, 0, 1);
      ind.label = 'L';
      r.label = 'R';
      const { sc } = squareBench(L, [ind, r], { freq: 5, amp: 5, off: 5, timeDiv: 0.02, vDiv: 2 });
      L.wire(L.T(sc, 'CH2'), L.T(r, 0), 'blue');
      L.note('CH2 = R üzerindeki gerilim = R · i (akımın şekli)', 0, -8);
      return L.c;
    },
    setupText: '5 Hz, 0–10 V kare dalga → **L = 10 H** (iç direnç 1 Ω) → **R = 470 Ω**. CH2 direnç gerilimini, yani akımı gösteriyor.',
    steps: [
      { kind: 'calc', text: 'τ = L / (R + 50 + 1) kaç **ms**?', unit: 'ms', answer: (10 / 521) * 1000, tol: 0.03, why: '10 H / 521 Ω ≈ 19,2 ms.' },
      { kind: 'calc', text: 'Son durumdaki akım I∞ kaç **mA**?', unit: 'mA', answer: (10 / 521) * 1000, tol: 0.03, why: '10 V / 521 Ω ≈ 19,2 mA (sayısal eşitlik tesadüf: τ = L/R, I = V/R ve L = V = 10).' },
      { kind: 'observe', text: 'CH2’de akımın kare dalga gibi sıçramadığını, üstel olarak yükseldiğini gör.', why: 'Bobin akımın anlık değişmesine karşı koyar: L·di/dt kaynağın gerilimini “yutar”.' },
      { kind: 'measure', text: 'CH2’nin tepe-tepe değeri (V)?', unit: 'V', answer: (x) => scopePP(x, first(x, 'scope'), 2) ?? 0, tol: 0.08, abs: 0.1, why: 'Yarım periyot 100 ms ≈ 5,2τ: akım neredeyse son değere ulaşır, v_R ≈ 470 × 19,2 mA ≈ 9 V.' },
      { text: 'Yalnızca **R**’yi değiştirerek τ’yu **10 ms ± %10** yap.', hint: 'R + 51 = 10 H / 10 ms = 1 kΩ → R ≈ 950 Ω (standart 1 kΩ da olur).', check: (x) => { const t = rlTau(x) * 1000; return t >= 9 && t <= 11; }, why: 'R büyüdükçe τ = L/R küçülür: RC’nin tersine!' },
      { kind: 'predict', text: '0,1 A taşıyan 10 H’lik bobinin devresi 1 µs’de kesilirse uçlarında yaklaşık ne kadar gerilim oluşur?', options: ['10 V', '1 kV', '1 MV', '0 V'], answer: 2, why: 'v = L·Δi/Δt = 10 × 0,1 / 10⁻⁶ = 10⁶ V (gerçekte kıvılcım/delinme bunu sınırlar). Serbest geçiş diyotu bu yüzden şart.' },
    ],
    quiz: [
      { q: 'L = 50 mH, R = 100 Ω. τ?', options: ['5 s', '0,5 ms', '2 ms', '5 ms'], answer: 1, explain: '0,05 / 100 = 0,5 ms.' },
      { q: 'DC’de uzun süre sonra ideal bobin nasıl davranır?', options: ['Açık devre', 'Kısa devre', 'Kondansatör', 'Akım kaynağı'], answer: 1, explain: 'di/dt = 0 → v_L = 0.' },
      { q: 'Röle bobinine ters paralel diyot neden konur?', options: ['Röleyi hızlandırmak', 'Kesilme anındaki gerilim sıçramasını sönümlemek', 'Akımı artırmak', 'AC’ye çevirmek'], answer: 1, explain: 'Bobin akımı diyot üzerinden yavaşça söner.' },
    ],
    summary: ['L·di/dt + R·i = V → τ = L/R.', 'Bobin akımı süreklidir; DC son durumda kısa devre.', 'Endüktif yük kesilince gerilim sıçrar: serbest geçiş diyotu kullan.'],
  },

  // ------------------------------------------------------------------ 15.3
  {
    id: 'l15-rlc',
    level: 15,
    title: '15.3 Seri RLC: ikinci derece devre',
    tagline: 'ω₀, α ve ζ',
    duration: '35 dk',
    parts: ['Sinyal jeneratörü (kare)', 'Direnç', 'Bobin (10 H)', 'Kondansatör (22 µF)', 'Osiloskop'],
    goals: ['Seri RLC’nin ikinci derece diferansiyel denklemini kurmak', 'Karakteristik denklemden ω₀, α ve ζ’yı hesaplamak', 'Sönümlü salınım frekansını osiloskopta ölçmek'],
    theory: [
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
      { recap: ['KGY ve i = C·v_C′ → LC·v_C″ + RC·v_C′ + v_C = V; e^(st) denemesi karakteristik denklemi verir.', 'α = R/2L (sönüm katsayısı), ω₀ = 1/√LC (doğal frekans), ζ = α/ω₀ = (R/2)·√(C/L).', 'ζ < 1: kökler −α ± jω_d, cevap sönen salınımdır; ω_d = ω₀·√(1 − ζ²).', 'İlk tepe t_p = π/ω_d’de, aşma M_p = e^(−πζ/√(1−ζ²)); zarf e^(−αt) ile küçülür.', 'Enerji L ile C arasında gidip gelir, R her turda bir kısmını ısıya çevirir.'] },
      { check: [
        { q: 'L’yi 4 katına çıkarırsan ω₀ ve ζ nasıl değişir?', a: 'ω₀ = 1/√(LC) yarıya iner; ζ = (R/2)·√(C/L) de yarıya iner. Cevap hem yavaşlar hem daha salınımlı olur.' },
        { q: 'İlk tepe anında devre akımı nedir?', a: 'Sıfır. i = C·v_C′ ve v_C′, ω_d·t = π’de sıfırdır. Akım o anda yön değiştirir.' },
        { q: 'R = 0 olsaydı (ideal LC) adım cevabı nasıl olurdu?', a: 'α = 0, ζ = 0: v_C = V·(1 − cos ω₀t). 0 ile 2V arasında sonsuza kadar salınır; enerji kaybı yoktur.' },
        { q: 'Ardışık iki tepenin oranı ölçülürse ne bulunur?', a: 'Bir periyot arayla tepeler e^(−α·T_d) oranında küçülür (T_d = 2π/ω_d). Oranın logaritması α’yı, dolayısıyla ζ’yı verir.' },
        { q: 'İkinci derece devre neden aşabilir de RC aşamaz?', a: 'v_C son değere ulaştığında bobinde hâlâ akım ve enerji vardır; akım anında duramadığı için C’yi doldurmaya devam eder. RC’de böyle ikinci bir depo yoktur.' },
      ] },
    ],
    setup() {
      const L = lab();
      const r = L.add('resistor', { resistance: R0 }, -6, -4);
      const ind = L.add('inductor', { inductance: L0 * 1000, resistance: 1 }, -1, -4);
      const c = L.add('capacitor', { capacitance: C0 * 1e6, kind: 'film', ratedVoltage: 63 }, 4, 0, 1);
      r.label = 'R';
      ind.label = 'L';
      c.label = 'C';
      const { sc } = squareBench(L, [r, ind, c], { freq: 1, timeDiv: 0.05, vDiv: 2 });
      L.wire(L.T(sc, 'CH2'), L.T(c, 0), 'blue');
      L.note('CH2: kondansatör gerilimi (adım cevabı)', 0, -8);
      return L.c;
    },
    setupText: '1 Hz, 0–5 V kare dalga → **R = 100 Ω** → **L = 10 H** → **C = 22 µF**. CH2 kondansatör gerilimini gösteriyor. Simülasyonu çalıştırıp osiloskopu seç.',
    steps: [
      { kind: 'calc', text: 'Doğal frekans ω₀ = 1/√(LC) kaç **rad/s**?', unit: 'rad/s', answer: P0.w0, tol: 0.02, why: `1 / √(10 × 22·10⁻⁶) ≈ ${fmt(P0.w0, 1)} rad/s.` },
      { kind: 'calc', text: 'Sönüm oranı ζ = (R_toplam / 2)·√(C/L) kaç? (R_toplam = 151 Ω)', unit: '', answer: P0.zeta, tol: 0.03, why: `75,5 × √(2,2·10⁻⁶) ≈ ${fmt(P0.zeta, 3)} < 1 → az sönümlü.` },
      { kind: 'observe', text: 'Osiloskopta CH2’nin her kenardan sonra **sönen bir salınım** yaptığını gör: önce 5 V’u aşıyor, sonra altına iniyor…', why: 'Karmaşık eşlenik kökler: enerji L ile C arasında gidip geliyor, R her turda bir kısmını ısıya çeviriyor.' },
      { kind: 'calc', text: 'Sönümlü salınım frekansı f_d = ω_d / 2π kaç **Hz**?', unit: 'Hz', answer: P0.fd, tol: 0.03, why: `ω_d = ω₀√(1 − ζ²) ≈ ${fmt(P0.wd, 1)} rad/s → f_d ≈ ${fmt(P0.fd)} Hz (periyot ≈ ${fmt(1000 / P0.fd, 0)} ms).` },
      { kind: 'calc', text: 'İlk aşma yüzdesi M_p = e^(−πζ/√(1−ζ²)) kaç **%**?', unit: '%', answer: P0.Mp * 100, tol: 0.04, why: `≈ %${fmt(P0.Mp * 100, 0)}: ilk tepe yaklaşık ${fmt(5 * (1 + P0.Mp), 1)} V.` },
      { text: '**C**’yi değiştirerek doğal frekansı **yarıya** indir.', hint: 'ω₀ ∝ 1/√C → C’yi 4 katına çıkar: 88 µF.', check: (x) => { const c = byLabel(x, 'C').props.capacitance; return c >= 80 && c <= 96 && byLabel(x, 'L').props.inductance === L0 * 1000; }, why: 'Salınım periyodu iki katına çıktı. ζ = (R/2)√(C/L) de iki katına çıktı: salınım daha çabuk sönüyor.' },
    ],
    quiz: [
      { q: 'L = 1 H, C = 1 µF. ω₀?', options: ['1 rad/s', '1000 rad/s', '10⁶ rad/s', '159 rad/s'], answer: 1, explain: '1/√(10⁻⁶) = 1000 rad/s (f₀ ≈ 159 Hz).' },
      { q: 'ζ = 0,5 olan sistem nasıl davranır?', options: ['Aşırı sönümlü', 'Kritik sönümlü', 'Az sönümlü (aşmalı salınım)', 'Kararsız'], answer: 2, explain: 'ζ < 1.' },
      { q: 'Seri RLC’de R artarsa ζ?', options: ['Artar', 'Azalır', 'Değişmez'], answer: 0, explain: 'ζ = (R/2)√(C/L).' },
    ],
    summary: ['LC·v″ + RC·v′ + v = V: ikinci derece.', 'α = R/2L, ω₀ = 1/√LC, ζ = α/ω₀.', 'ζ < 1 salınım (ω_d = ω₀√(1−ζ²)), ζ = 1 kritik, ζ > 1 aşırı sönüm.', 'Aşma M_p = e^(−πζ/√(1−ζ²)).'],
  },

  // ------------------------------------------------------------------ 15.4
  {
    id: 'l15-sonum',
    level: 15,
    title: '15.4 Az, kritik ve aşırı sönüm',
    tagline: 'R ile cevabı şekillendir',
    duration: '30 dk',
    parts: ['Sinyal jeneratörü (kare)', 'Direnç', 'Bobin (10 H)', 'Kondansatör (22 µF)', 'Osiloskop'],
    goals: ['Kritik sönüm direncini hesaplamak', 'Üç rejimi osiloskopta karşılaştırmak', 'Oturma süresi ile aşma arasındaki tasarım ödünleşimini görmek'],
    theory: [
      { h: 'Neden önemli?' },
      { p: 'Kapı kapatıcı kapıyı çarpmadan ama bekletmeden kapatmalı; ölçü aletinin ibresi doğru değerin etrafında sallanmadan oturmalı; bir güç kaynağı açılırken çıkış, beslediği entegreyi yakacak kadar aşmamalı. Üçü de aynı soruyu sorar: **ne kadar sönüm?** Seri RLC’de bu ayarın tek düğmesi toplam seri dirençtir.' },
      { h: 'Kritik direnç' },
      { p: 'Kök türünü, karekökün altındaki α² − ω₀² ifadesinin işareti belirler. Sınır α = ω₀’dır: R/(2L) = 1/√(LC). Buradan R’yi çekersen:' },
      { formula: 'ζ = 1  ⇔  R_kritik = 2·√(L/C)', where: `L = 10 H, C = 22 µF → R_kritik ≈ ${fmt(2 * Math.sqrt(L0 / C0), 0)} Ω (toplam).` },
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
      { recap: ['Kritik sönüm: α = ω₀ ⇔ R_toplam = 2·√(L/C).', 'ζ = 1: v_C = V·[1 − (1 + αt)·e^(−αt)], aşmasız en hızlı cevap.', 'ζ ≫ 1: baskın kök s₁ ≈ −1/(RC); R büyüdükçe cevap yavaşlar.', 'ζ < 1: t_s ≈ 4/α = 4/(ζω₀) (zarf tahmini); R artınca salınım daha çabuk söner.', `%2 ölçütüyle en kısa oturma ζ ≈ ${fmt(TS_BEST[0])} civarındadır; ζ ≈ 0,7 aşma ile hız arasında bir uzlaşmadır.`] },
      { check: [
        { q: 'ζ = 0,5 olan bir seri RLC’yi kritik sönüme getirmek için toplam R’yi kaç katına çıkarmalısın?', a: 'ζ, R ile doğru orantılıdır (ζ = (R/2)·√(C/L)): 2 katına.' },
        { q: 'ζ = 10 olan RLC’nin yavaş zaman sabiti yaklaşık nedir?', a: 'τ ≈ RC, çünkü s₁ ≈ −1/(RC). Bobin pratikte etkisizdir; devre basit bir RC gibi dolar.' },
        { q: 'Kritik sönümde t = 1/α anında son değerin yüzde kaçına ulaşılır?', a: `1 − 2·e^(−1) ≈ %${pc(CRIT_26, 0)}. RC’deki %63’ten azdır, çünkü bobin akımı sıfırdan başladığı için v_C′(0) = 0’dır.` },
        { q: 'Osiloskopta kritik sönümü aşırı sönümden nasıl ayırt edersin?', a: 'İkisi de aşmasızdır; kritikte son değere varış en kısadır. R’yi biraz azaltınca küçük bir aşma beliriyorsa kritiğe yakınsın.' },
        { q: 'Kapı kapatıcılar neden ζ ≥ 1’e, ölçü aletleri ≈ 0,7’ye ayarlanır?', a: 'Kapının hedefi aşması, yani çarpması kabul edilemez. İbrede küçük bir aşma sorun değildir; hızlı okumak daha önemlidir.' },
      ] },
    ],
    setup() {
      const L = lab();
      const r = L.add('resistor', { resistance: R0, ratedPower: 1 }, -6, -4);
      const ind = L.add('inductor', { inductance: L0 * 1000, resistance: 1 }, -1, -4);
      const c = L.add('capacitor', { capacitance: C0 * 1e6, kind: 'film', ratedVoltage: 63 }, 4, 0, 1);
      r.label = 'R';
      ind.label = 'L';
      c.label = 'C';
      const { sc } = squareBench(L, [r, ind, c], { freq: 1, timeDiv: 0.05, vDiv: 2 });
      L.wire(L.T(sc, 'CH2'), L.T(c, 0), 'blue');
      L.note('R’yi değiştir, CH2’deki cevabın şeklini izle', 0, -8);
      return L.c;
    },
    setupText: '15.3’teki devre (R = 100 Ω, az sönümlü). Bu derste yalnızca **R**’yi değiştirerek üç rejimi göreceksin.',
    steps: [
      { kind: 'measure', text: 'Az sönümlü durumda CH2’nin tepe-tepe değeri (V)? (aşmalar 0–5 V aralığının dışına taşar)', unit: 'V', answer: (x) => scopePP(x, first(x, 'scope'), 2) ?? 0, tol: 0.08, abs: 0.1, why: 'Tepe-tepe > 5 V: üstte ve altta aşma var.' },
      { kind: 'calc', text: 'Kritik sönüm için **R** (direnç parçasının değeri) kaç Ω olmalı? (R_toplam = R + 51 Ω)', unit: 'Ω', answer: RCRIT, tol: 0.04, why: `2√(L/C) ≈ ${fmt(2 * Math.sqrt(L0 / C0), 0)} Ω − 51 Ω ≈ ${fmt(RCRIT, 0)} Ω.` },
      { text: 'R’yi kritik sönüm değerine ayarla (**±%10**).', hint: `≈ ${Math.round(RCRIT)} Ω; standart 1,2 kΩ ya da 1,5 kΩ yakın.`, check: (x) => Math.abs(rlcOf(x).zeta - 1) <= 0.1, why: 'CH2 artık 5 V’u aşmadan, salınımsız ve en kısa sürede oturuyor.' },
      { kind: 'measure', text: 'Kritik sönümde CH2 tepe-tepe değeri (V)?', unit: 'V', answer: (x) => scopePP(x, first(x, 'scope'), 2) ?? 0, tol: 0.08, abs: 0.1, why: 'Yaklaşık 5 V: aşma yok.' },
      { text: 'Şimdi devreyi **aşırı sönümlü** yap: ζ ≥ 3.', hint: 'R_toplam ≥ 3 × 1348 Ω → R ≈ 4,7 kΩ.', check: (x) => rlcOf(x).zeta >= 3, why: 'Cevap daha da yavaşladı: yarım periyotta (500 ms) 5 V’a bile ulaşamayabilir.' },
      { kind: 'predict', text: 'Hangi ζ değeri aşmasız **en hızlı** oturur?', options: ['0,1', '1', '5'], answer: 1, why: 'Kritik sönüm.' },
    ],
    quiz: [
      { q: 'L = 0,1 H, C = 10 µF için kritik toplam direnç?', options: ['100 Ω', '200 Ω', '10 Ω', '1 kΩ'], answer: 1, explain: '2·√(0,1/10⁻⁵) = 2·100 = 200 Ω.' },
      { q: 'Aşırı sönümlü RLC’nin kökleri?', options: ['Karmaşık eşlenik', 'İki farklı negatif reel', 'Sanal', 'Pozitif reel'], answer: 1, explain: 'α > ω₀ → √ reel.' },
      { q: 'ζ = 0,2 sisteminin yaklaşık aşması?', options: ['%5', '%20', '%53', '%100'], answer: 2, explain: 'e^(−π·0,2/√0,96) ≈ 0,53.' },
    ],
    summary: ['R_kritik = 2√(L/C) (toplam seri direnç).', 'ζ < 1 aşmalı, ζ = 1 aşmasız en hızlı, ζ > 1 yavaş.', 't_s ≈ 4/(ζω₀); tasarımda ζ ≈ 0,7 sık bir uzlaşmadır.'],
  },

  // ------------------------------------------------------------------ 15.5
  {
    id: 'l15-laplace',
    level: 15,
    title: '15.5 Laplace dönüşümü ile devre çözümü',
    tagline: 'Türevi s ile çarp, cebirle çöz',
    duration: '35 dk',
    parts: ['DC kaynak', 'Anahtar', 'Direnç', 'Bobin', 'Kondansatör', 'Voltmetre'],
    goals: ['Elemanların s-domeni empedanslarını (R, sL, 1/sC) kullanmak', 'Transfer fonksiyonunu ve kutupları bulmak', 'Başlangıç ve son değer teoremlerini uygulamak'],
    theory: [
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
      { recap: ['L{f′} = s·F(s) − f(0⁻): türev s ile çarpmaya dönüşür, başlangıç koşulu ek terim olur.', 'Empedanslar R, sL, 1/(sC); başlangıç koşulları seri kaynaklar (L·i(0), v(0)/s) olarak eklenir.', 'H(s)’nin payda kökleri kutuplardır; her kutup bir e^(s·t) terimi doğurur, sol yarı düzlem sönen terim demektir.', 'Kısmi kesirler ve dönüşüm tablosuyla zaman fonksiyonuna dönülür.', 'Başlangıç değeri lim(s→∞) s·F(s); son değer lim(s→0) s·F(s), yalnız kararlı sistemde.'] },
      { check: [
        { q: 'f(t) = 2 − 2·e^(−4t) ise F(s) nedir? Son değer teoremiyle kontrol et.', a: 'F(s) = 2/s − 2/(s + 4) = 8 / [s·(s + 4)]. lim(s→0) s·F(s) = 8/4 = 2 = f(∞).' },
        { q: 'Başlangıçta 3 V’a dolu bir kondansatörün s-domeni modeli nedir?', a: '1/(sC) empedansına seri 3/s gerilim kaynağı (ya da eşdeğeri olarak paralel bir akım kaynağı).' },
        { q: 'Kutupları s = −2 ± j10 olan bir sistemin adım cevabı nasıldır?', a: `e^(−2t) zarfıyla sönen, ω = 10 rad/s’lik (≈ ${fmt(10 / (2 * Math.PI))} Hz) bir salınım. Zarfın zaman sabiti 0,5 s’dir.` },
        { q: 'F(s) = 1/[s·(s − 2)] için son değer teoremi −1/2 verir. Doğru mu?', a: 'Hayır. s = 2 kutbu sağ yarı düzlemdedir; f(t) = (e^(2t) − 1)/2 sınırsız büyür. Teorem burada geçersizdir.' },
      ] },
    ],
    setup() {
      const L = lab();
      const s = L.add('dcsupply', { voltage: 10 }, -11, 1, 1);
      const sw = L.add('switch', { closed: false }, -7, -4);
      const r = L.add('resistor', { resistance: 3300, ratedPower: 0.5 }, -2, -4);
      const ind = L.add('inductor', { inductance: 1000, resistance: 1 }, 3, -4);
      const c = L.add('electrolytic', { capacitance: 10, ratedVoltage: 25 }, 7, 1, 1);
      const vm = L.add('voltmeter', {}, 11, 1, 1);
      r.label = 'R';
      ind.label = 'L';
      c.label = 'C';
      L.wire(L.T(s, '+'), L.T(sw, 0), 'red');
      L.wire(L.T(sw, 1), L.T(r, 0), 'red');
      L.wire(L.T(r, 1), L.T(ind, 0), 'orange');
      L.wire(L.T(ind, 1), L.T(c, '+'), 'orange');
      L.wire(L.T(c, '−'), L.T(s, '−'), 'black');
      L.wire(L.T(vm, '+'), L.T(c, '+'), 'blue');
      L.wire(L.T(vm, '−'), L.T(c, '−'), 'black');
      L.note('R = 3,3 kΩ, L = 1 H, C = 10 µF → aşırı sönümlü', 0, 7);
      return L.c;
    },
    setupText: '10 V → anahtar (açık) → **R = 3,3 kΩ** → **L = 1 H** → **C = 10 µF**. Voltmetre kondansatör gerilimini gösteriyor.',
    steps: [
      { kind: 'calc', text: 'α = R/(2L) kaç **1/s**? (R ≈ 3301 Ω, sargı direnci dahil)', unit: '1/s', answer: 3301 / 2, tol: 0.02, why: '3301 / 2 ≈ 1650 s⁻¹; ω₀ = 1/√(1·10⁻⁵) ≈ 316 rad/s → ζ ≈ 5,2: aşırı sönümlü.' },
      { kind: 'calc', text: 'Baskın (yavaş) kutup s₁ = −α + √(α² − ω₀²) kaç **1/s**?', unit: '1/s', answer: -1650.5 + Math.sqrt(1650.5 ** 2 - 1e5), tol: 0.03, why: 's₁ ≈ −30,6 s⁻¹, s₂ ≈ −3270 s⁻¹. Cevabın yavaşlığını s₁ belirler (zaman sabiti ≈ 1/30,6 ≈ 33 ms).' },
      { kind: 'calc', text: 'Son değer teoremiyle v_C(∞) kaç V?', unit: 'V', answer: 10, tol: 0.01, why: 'lim s·(10/s)·H(s) = 10·H(0) = 10 V: DC’de C açık devre, akım yok, tüm gerilim C üzerinde.' },
      { text: 'Anahtarı kapat ve kondansatörün dolmasını bekle (**≥ 9,9 V**).', check: (x) => first(x, 'switch').props.closed && V(x, first(x, 'voltmeter')) >= 9.9, why: '5 baskın zaman sabiti ≈ 165 ms sonra son değere oturdu.' },
      { kind: 'measure', text: 'Son durumda devre akımı kaç **µA**? (voltmetrenin iç direnci yüzünden çok küçük bir akım kalır)', unit: 'µA', answer: (x) => I(x, byLabel(x, 'R')) * 1e6, tol: 0.5, abs: 1.5, why: 'Pratikte sıfır: s → 0’da kondansatörün empedansı 1/(sC) → ∞.' },
      { kind: 'predict', text: 'Kutuplardan biri sağ yarı düzlemde (s > 0) olsaydı cevap nasıl olurdu?', options: ['Daha hızlı otururdu', 'Üstel olarak büyürdü (kararsız)', 'Değişmezdi'], answer: 1, why: 'e^(s·t), s > 0 ise sınırsız büyür. Osilatörler ve geri beslemeli sistemlerde kararlılık analizi tam olarak budur.' },
    ],
    quiz: [
      { q: 'Bobinin s-domeni empedansı?', options: ['L/s', 'sL', '1/(sL)', 'L'], answer: 1, explain: 'v = L·di/dt → V = sL·I (sıfır başlangıç).' },
      { q: 'F(s) = 5 / [s(s + 2)] için f(∞)?', options: ['0', '2,5', '5', '∞'], answer: 1, explain: 'lim s→0 s·F(s) = 5/2.' },
      { q: 'H(s) = 1/(s + 3)’ün kutbu?', options: ['s = 3', 's = −3', 's = 0', 'Kutbu yok'], answer: 1, explain: 'Payda sıfır: s = −3 (sol yarı düzlem, kararlı).' },
    ],
    summary: ['L{df/dt} = sF(s) − f(0⁻): diferansiyel denklem → cebir.', 'Empedanslar: R, sL, 1/sC.', 'Kutuplar = karakteristik denklemin kökleri; sol yarı düzlem = kararlı.', 'Son değer: lim s→0 s·F(s).'],
  },
];
