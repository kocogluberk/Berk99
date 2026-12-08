// Seviye 32 — Haberleşme Teorisi (üniversite)
// Genlik modülasyonu ve zarf dedektörü, kanal seçimi ve bant genişliği, darbe modülasyonu (PWM),
// sayısal modülasyon (OOK/FSK) ve gürültü–SNR–kanal kapasitesi. Seviye 9 protokol kullanımını anlatır;
// burada sinyalin kendisi incelenir.
import { lab, first, comps, byLabel, scopePP, plot, sketch, sym, ARROW_DEF, serialHas, noError, codeOf } from './kit.js';
import { scopeFit } from './l16.js';

const fmt = (v, d = 2) => v.toFixed(d).replace('.', ',').replace('-', '−');
const GEN_R = 50; // sinyal jeneratörü çıkış direnci
const SCOPE_R = 1e6; // osiloskop giriş direnci
const par = (a, b) => (a * b) / (a + b);

/** Osiloskop kanalının son T saniyesi: en küçük, en büyük, zaman ortalaması ve örnekler */
export function scopeWin(x, scope, ch, T) {
  const buf = x.sim.states.get(scope?.id)?.buf;
  if (!buf || buf.length < 4) return null;
  const t1 = buf[buf.length - 1][0];
  const pts = buf.filter((s) => s[0] >= t1 - T && s[ch] != null);
  if (pts.length < 4) return null;
  let lo = Infinity;
  let hi = -Infinity;
  let sum = 0;
  let span = 0;
  for (let i = 1; i < pts.length; i++) {
    const dt = pts[i][0] - pts[i - 1][0];
    sum += ((pts[i][ch] + pts[i - 1][ch]) / 2) * dt;
    span += dt;
    lo = Math.min(lo, pts[i][ch]);
    hi = Math.max(hi, pts[i][ch]);
  }
  return { lo, hi, avg: sum / span, pts };
}
/** Son T saniyede kanalın eşiği yukarı doğru kaç kez geçtiği */
export function risingEdges(x, scope, ch, T, th = 2.5) {
  const w = scopeWin(x, scope, ch, T);
  if (!w) return 0;
  let n = 0;
  for (let i = 1; i < w.pts.length; i++) if (w.pts[i - 1][ch] < th && w.pts[i][ch] >= th) n++;
  return n;
}
/** CH1 ile CH2’nin aynı mantık seviyesinde olduğu sürenin oranı (0…1) */
export function bitAgreement(x, scope, T) {
  const w = scopeWin(x, scope, 1, T);
  if (!w) return 0;
  let same = 0;
  let n = 0;
  for (const s of w.pts) {
    if (s[2] == null) continue;
    n++;
    if (s[1] > 2.5 === s[2] > 2.5) same++;
  }
  return n ? same / n : 0;
}
/** CH1’in son düşen kenarından CH2’nin onu izleyen düşen kenarına kadar geçen süre (s) */
export function fallDelay(x, scope) {
  const buf = x.sim.states.get(scope?.id)?.buf;
  if (!buf || buf.length < 4) return 0;
  let j = -1;
  for (let i = buf.length - 1; i > 0; i--) {
    if (buf[i][2] == null || buf[i - 1][2] == null) continue;
    if (j < 0 && buf[i - 1][2] > 2.5 && buf[i][2] <= 2.5) j = i;
    if (j >= 0 && buf[i - 1][1] > 2.5 && buf[i][1] <= 2.5) return buf[j][0] - buf[i][0];
  }
  return 0;
}
const scopeOf = (x, label) => comps(x, 'scope').find((c) => c.label === label) || first(x, 'scope');
const mmOf = (x, label) => {
  const m = comps(x, 'multimeter').find((c) => c.label === label);
  return m ? x.sim.result?.comp.get(m.id)?.reading?.value ?? 0 : 0;
};
const P = (x, label) => byLabel(x, label)?.props || {};

// ---------------------------------------------------------------- 32.1 sabitleri
const FC1 = 2000;
const FM1 = 25;
const AC1 = 4;
const ASB1 = 1;
const M1 = (2 * ASB1) / AC1;
const RC_LO = 0.002;
const RC_HI = 0.008;
const amPlot = plot({
  series: [
    { fn: (t) => (1 + 0.5 * Math.cos((2 * Math.PI * t) / 40)) * Math.sin((2 * Math.PI * t) / 2.5), n: 480, label: 'AM dalgası' },
    { fn: (t) => 1 + 0.5 * Math.cos((2 * Math.PI * t) / 40), color: '#f59e0b', dash: true, label: 'zarf = A_c·(1 + m·cos ω_m t)' },
  ],
  x0: 0,
  x1: 80,
  y0: -1.7,
  y1: 1.7,
  xlabel: 't (ms) — m = 0,5 (çizimde taşıyıcı seyreltilmiştir)',
  ylabel: 'v / A_c',
  hlines: [{ y: 1.5, label: 'V_max = A_c(1 + m)' }, { y: 0.5, label: 'V_min = A_c(1 − m)' }],
});
const spectrum = (f0, df, labels) =>
  sketch(
    `${ARROW_DEF}${sym.arrow(30, 130, 370, 130, '')}${sym.text(365, 148, 'f', 'sk-t', 'end')}` +
      `<path class="sk-a" d="M200 130 V35" marker-end="url(#ar)"/><path class="sk-a" d="M130 130 V95" marker-end="url(#ar)"/><path class="sk-a" d="M270 130 V95" marker-end="url(#ar)"/>` +
      `${sym.text(200, 26, labels[0])}${sym.text(130, 86, labels[1])}${sym.text(270, 86, labels[1])}` +
      `${sym.text(130, 148, `${f0} − ${df}`)}${sym.text(200, 148, `${f0}`)}${sym.text(270, 148, `${f0} + ${df}`)}` +
      `<path class="sk-s" d="M130 160 H270"/>${sym.text(200, 174, 'BW = 2·f_m')}`,
    400,
    180,
  );
const C_LIGHT = 3e8; // m/s
const lambda4 = (f) => C_LIGHT / (4 * f); // çeyrek dalga anten boyu (m)
const rcMax = (m, fm) => Math.sqrt(1 - m * m) / (2 * Math.PI * fm * m); // köşegen kırpılma sınırı (s)
// Örnek 1: zarftan m
const E11_VMAX = 8;
const E11_VMIN = 2;
const E11_FM = 4500;
const E11_M = (E11_VMAX - E11_VMIN) / (E11_VMAX + E11_VMIN);
const E11_AC = (E11_VMAX + E11_VMIN) / 2;
const E11_ASB = (E11_M * E11_AC) / 2;
// Örnek 2: dedektör RC seçimi
const E12_FC = 3000;
const E12_FM = 40;
const E12_M = 0.6;
const E12_R = 22000;
const E12_RCMIN = 10 / E12_FC;
const E12_RCMAX = rcMax(E12_M, E12_FM);
const E12_C = 0.22e-6;
const E12_RC = E12_R * E12_C;
// Örnek 3: güç dağılımı (50 Ω yükte)
const E13_AC = 4;
const E13_ASB = 1.5;
const E13_RL = 50;
const E13_M = (2 * E13_ASB) / E13_AC;
const E13_PC = E13_AC ** 2 / (2 * E13_RL);
const E13_PSB = E13_ASB ** 2 / (2 * E13_RL);
const E13_RATIO = (2 * E13_PSB) / (E13_PC + 2 * E13_PSB);
// Simülatörde ölçüldü (başlangıç devresi, m = 0,5; yalnız C değiştirildi): [C (µF), CH2 en küçük, CH2 en büyük, 25 Hz bileşeni]
const AM_MEAS = [
  [0.01, 0.0, 5.74, null],
  [0.1, 1.18, 5.61, 1.59],
  [1, 1.58, 5.13, 1.7],
];
const AM_OVER_LO = 0.53; // m = 1,5 iken (yan bantlar 3 V) CH2’nin dibi, C = 0,47 µF
const CHK13 = rcMax(0.8, 1) / rcMax(0.4, 1);
const detSketch = sketch(
  `<circle class="sk-s" cx="40" cy="95" r="14"/>${sym.text(40, 99, '~')}${sym.text(40, 30, 'AM girişi')}` +
    `${sym.wire([[40, 81], [40, 50], [105, 50]])}${sym.diode(130, 50, 'D')}${sym.wire([[155, 50], [330, 50]])}` +
    `${sym.wire([[220, 50], [220, 70]])}${sym.resistor(220, 95, 'R', true)}${sym.wire([[220, 120], [220, 140]])}` +
    `${sym.wire([[290, 50], [290, 70]])}${sym.cap(290, 95, 'C', true)}${sym.wire([[290, 120], [290, 140]])}` +
    `${sym.wire([[40, 109], [40, 140], [330, 140]])}${sym.ground(180, 140)}${sym.dot(220, 50)}${sym.dot(290, 50)}` +
    `${sym.text(335, 40, 'v_çıkış ≈ zarf', 'sk-t', 'end')}${sym.text(255, 168, 'R‖C: tepe tutucu + yavaş boşalma')}`,
  380,
  175,
);
const overPlot = plot({
  series: [
    { fn: (t) => (1 + 1.5 * Math.cos((2 * Math.PI * t) / 40)) * Math.sin((2 * Math.PI * t) / 2.5), n: 480, label: 'AM dalgası, m = 1,5' },
    { fn: (t) => Math.abs(1 + 1.5 * Math.cos((2 * Math.PI * t) / 40)), color: '#f59e0b', dash: true, label: 'dedektörün izlediği |zarf|' },
    { fn: (t) => 1 + 1.5 * Math.cos((2 * Math.PI * t) / 40), color: '#22c55e', label: 'gerçek mesaj 1 + m·cos ω_m t' },
  ],
  x0: 0,
  x1: 80,
  y0: -2.7,
  y1: 2.7,
  xlabel: 't (ms), çizim ölçeksiz',
  ylabel: 'v / A_c',
});

// ---------------------------------------------------------------- 32.2 sabitleri
const L2 = 1; // H
const RL2 = 10; // sargı direnci
const FA2 = 500;
const FB2 = 1000;
const C2 = 0.1e-6;
const R2 = 220;
const RT2 = R2 + 2 * GEN_R + RL2;
const F02 = 1 / (2 * Math.PI * Math.sqrt(L2 * C2));
const Q2 = Math.sqrt(L2 / C2) / RT2;
const hSel = (f, C, Rt, L = L2) => 1 / Math.hypot(1, (2 * Math.PI * f * L - 1 / (2 * Math.PI * f * C)) / Rt);
const REJ2 = -20 * Math.log10(hSel(FB2, C2, RT2) / hSel(FA2, C2, RT2));
const CB2 = 1 / ((2 * Math.PI * FB2) ** 2 * L2); // F
const bw2 = (x) => (P(x, 'R').resistance + 2 * GEN_R + P(x, 'L').resistance) / (2 * Math.PI * P(x, 'L').inductance * 1e-3);
const detune2 = (x, f) => {
  const L = P(x, 'L').inductance * 1e-3;
  const C = P(x, 'C').capacitance * 1e-6;
  const Rt = P(x, 'R').resistance + 2 * GEN_R + P(x, 'L').resistance;
  return Math.abs(2 * Math.PI * f * L - 1 / (2 * Math.PI * f * C)) / Rt;
};
// Örnek 1: orta dalga radyo ayarı
const E21_L = 220e-6;
const E21_F = 1e6;
const E21_C = 1 / ((2 * Math.PI * E21_F) ** 2 * E21_L);
const E21_RATIO = (1700 / 530) ** 2;
// Örnek 2: başka bir LC ile komşu kanal
const E22_C = 0.22e-6;
const E22_R = 470;
const E22_RT = E22_R + 2 * GEN_R + RL2;
const E22_F0 = 1 / (2 * Math.PI * Math.sqrt(L2 * E22_C));
const E22_Q = Math.sqrt(L2 / E22_C) / E22_RT;
const E22_FN = 700;
const E22_U = E22_FN / E22_F0;
const E22_H = hSel(E22_FN, E22_C, E22_RT);
// Örnek 3: 30 dB bastırma isteği
const E23_DB = 30;
const E23_U = FB2 / F02;
const E23_X = Math.sqrt(10 ** (E23_DB / 10) - 1);
const E23_Q = E23_X / (E23_U - 1 / E23_U);
const E23_RT = Math.sqrt(L2 / C2) / E23_Q;
const E23_R = E23_RT - 2 * GEN_R - RL2;
const E23_BW = E23_RT / (2 * Math.PI * L2);
const fdmSketch = sketch(
  `${ARROW_DEF}${sym.arrow(20, 140, 370, 140, '')}${sym.text(362, 158, 'f', 'sk-t', 'end')}` +
    [90, 190, 290].map((x, i) => `<path class="sk-s" d="M${x - 30} 140 V112 L${x} 97 L${x + 30} 112 V140"/>${sym.text(x, 128, 'ABC'[i])}${sym.text(x, 158, `f_${'ABC'[i]}`)}`).join('') +
    `<path class="sk-s" stroke-dasharray="5 4" d="M110 140 C150 140 160 42 190 42 C220 42 230 140 270 140"/>${sym.text(190, 32, 'alıcı süzgeci (B’ye ayarlı)')}` +
    `<path class="sk-s" d="M160 75 H220"/>${sym.text(252, 79, 'BW')}`,
  380,
  170,
);
const supSketch = sketch(
  `${ARROW_DEF}${sym.box(45, 60, 60, 30, 'anten')}${sym.arrow(75, 60, 105, 60)}${sym.box(140, 60, 64, 30, 'RF süzg.')}${sym.arrow(172, 60, 200, 60)}` +
    `<circle class="sk-s" cx="215" cy="60" r="14"/>${sym.text(215, 64, '×')}${sym.arrow(229, 60, 255, 60)}${sym.box(300, 60, 84, 30, 'ara frekans')}` +
    `${sym.box(215, 130, 80, 28, 'yerel osilatör')}${sym.arrow(215, 116, 215, 75)}${sym.arrow(300, 75, 300, 105)}${sym.box(300, 122, 84, 28, 'dedektör')}` +
    `${sym.text(215, 22, 'f_IF = f_LO − f_RF')}`,
  380,
  160,
);

// ---------------------------------------------------------------- 32.3 sabitleri
const VCC = 5;
const TRI_LO = 0.5;
const TRI_PP = 4;
const VM3 = 1.5;
const D3 = (VM3 - TRI_LO) / TRI_PP;
const KPWM = VCC / TRI_PP; // modülatör + süzgeç kazancı (V/V)
const ripple = (V, D, T, RC) => (V * D * (1 - D) * T) / RC;
// Örnek 1: farklı üçgen ve besleme
const E31_LO = 1;
const E31_HI = 4;
const E31_VM = 2.2;
const E31_V = 12;
const E31_D = (E31_VM - E31_LO) / (E31_HI - E31_LO);
// Örnek 2: süzgeç tasarımı, iki taşıyıcı frekansı
const E32_FM = 20;
const E32_DV = 0.05;
const E32_RC = (fs) => (VCC * 0.25) / fs / E32_DV; // D = 0,5 en kötü durum
const E32_FC = (fs) => 1 / (2 * Math.PI * E32_RC(fs));
const E32_ATT = 1 / Math.hypot(1, E32_FM / E32_FC(5000));
// Örnek 3: Fourier ile dalgacık (D = 0,25, C = 0,47 µF)
const E33_RC = 10000 * 0.47e-6;
const E33_B1 = ((2 * VCC) / Math.PI) * Math.sin(Math.PI * D3);
const E33_ATT = 1 / Math.hypot(1, 2 * Math.PI * 1000 * E33_RC);
const E33_PP_F = 2 * E33_B1 * E33_ATT;
const E33_PP_T = ripple(VCC, D3, 1e-3, E33_RC);
const E33_PP_SIM = 0.18; // simülatörde ölçüldü (başlangıç devresi, yalnız C = 0,47 µF)
const PWM_HI = 4.94; // simülatörde ölçülen karşılaştırıcı çıkışı HIGH seviyesi
const PWM_LO = 0.035;
const pwmSpec = sketch(
  `${ARROW_DEF}${sym.arrow(20, 140, 370, 140, '')}${sym.text(362, 158, 'f', 'sk-t', 'end')}` +
    `<path class="sk-a" d="M40 140 V40" marker-end="url(#ar)"/>${sym.text(40, 32, 'DC + mesaj')}<path class="sk-a" d="M52 140 V100" marker-end="url(#ar)"/>` +
    [[170, 'f_s'], [300, '2·f_s']].map(([x, l], i) => `<path class="sk-a" d="M${x} 140 V${i ? 105 : 75}" marker-end="url(#ar)"/><path class="sk-a" d="M${x - 14} 140 V${i ? 122 : 108}" marker-end="url(#ar)"/><path class="sk-a" d="M${x + 14} 140 V${i ? 122 : 108}" marker-end="url(#ar)"/>${sym.text(x, 158, l)}`).join('') +
    `<path class="sk-s" stroke-dasharray="5 4" d="M30 50 H85 C110 50 120 120 160 132 L360 138"/>${sym.text(115, 62, 'alçak geçiren', 'sk-t', 'start')}${sym.text(48, 158, 'f_m')}`,
  380,
  170,
);
const pwmPlot = plot({
  series: [
    { fn: (t) => { const p = t - Math.floor(t); return 0.5 + 4 * (p < 0.5 ? 2 * p : 2 - 2 * p); }, n: 400, label: 'üçgen taşıyıcı' },
    { fn: (t) => 2.5 + 1.5 * Math.sin((2 * Math.PI * t) / 8), color: '#f59e0b', label: 'mesaj v_m' },
    { fn: (t) => { const p = t - Math.floor(t); const tri = 0.5 + 4 * (p < 0.5 ? 2 * p : 2 - 2 * p); return 2.5 + 1.5 * Math.sin((2 * Math.PI * t) / 8) > tri ? 5.6 : 5.05; }, n: 800, color: '#22c55e', label: 'PWM çıkışı (ölçeksiz)' },
  ],
  x0: 0,
  x1: 8,
  y0: 0,
  y1: 6,
  xlabel: 't / T_taşıyıcı',
  ylabel: 'V',
});

// ---------------------------------------------------------------- 32.4 sabitleri
const LT4 = 0.1;
const CT4 = 0.1e-6;
const F04 = 1 / (2 * Math.PI * Math.sqrt(LT4 * CT4));
const RE4 = 47000;
const CE4 = 0.22e-6;
const TAU4 = par(RE4, SCOPE_R) * CE4;
const VH4 = 1.69;
const VTL4 = (VCC * par(10000, 100000)) / (33000 + par(10000, 100000));
const VTH4 = (VCC * 10000) / (10000 + par(33000, 104700));
const TD4 = TAU4 * Math.log(VH4 / VTL4);
const RS4 = 10000;
const Q4 = RS4 / Math.sqrt(LT4 / CT4); // paralel tank, R_s ile sürülüyor
const TTANK4 = Q4 / (Math.PI * F04); // tankın genlik zaman sabiti 2Q/ω₀
const SQ1 = (4 / Math.PI) * 2.5; // 0/5 V kare dalganın temel bileşen genliği
// Simülatörde ölçüldü (mark = f₀): tank tepe, space 900 Hz’de tank tepe; space 530 Hz’de tank tepe ve zarf; yükselen kenar gecikmesi
const TANK_MARK = 2.24;
const TANK_SP900 = 0.32;
const TANK_SP530 = 1.0;
const ENV_SP530 = 0.45;
const RISE_SIM = 8.4; // ms
// Örnek 1: Bell 103 modemi
const E41_FM = 1270;
const E41_FS = 1070;
const E41_RB = 300;
// Örnek 2: başka bir tank
const E42_C = 0.22e-6;
const E42_F0 = 1 / (2 * Math.PI * Math.sqrt(LT4 * E42_C));
const E42_Q = RS4 / Math.sqrt(LT4 / E42_C);
const E42_FS = 800;
const E42_U = E42_FS / E42_F0;
const E42_H = 1 / Math.hypot(1, E42_Q * (E42_U - 1 / E42_U));
// Örnek 3: C_e = 0,1 µF ile düşen kenar gecikmesi
const E43_CE = 0.1e-6;
const E43_TAU = par(RE4, SCOPE_R) * E43_CE;
const E43_TD = E43_TAU * Math.log(VH4 / VTL4);
const rxSketch = sketch(
  `${ARROW_DEF}${sym.box(40, 40, 60, 28, 'veri')}${sym.arrow(70, 40, 92, 40)}${sym.box(132, 40, 76, 28, 'seçici')}${sym.text(132, 14, 'mark / space')}${sym.arrow(170, 40, 200, 40, '')}${sym.box(245, 40, 86, 28, 'kanal (tel)')}` +
    `${sym.wire([[288, 40], [350, 40], [350, 110]])}${sym.arrow(350, 110, 322, 110)}${sym.box(290, 110, 60, 28, 'tank')}${sym.arrow(260, 110, 238, 110)}${sym.box(200, 110, 74, 28, 'zarf')}${sym.arrow(163, 110, 141, 110)}${sym.box(105, 110, 70, 28, 'karar')}${sym.arrow(70, 110, 40, 110)}${sym.text(25, 114, 'bit', 'sk-t', 'middle')}` +
    `${sym.text(290, 145, 'bant geçiren')}${sym.text(200, 145, 'diyot + R_e‖C_e')}${sym.text(105, 145, 'Schmitt')}`,
  380,
  155,
);
const fskOk = (x, minAgree) => {
  const sc = scopeOf(x, 'Veri / Çıkış');
  const a = risingEdges(x, sc, 1, 0.2);
  const b = risingEdges(x, sc, 2, 0.2);
  return a >= 1 && Math.abs(a - b) <= 1 && bitAgreement(x, sc, 0.2) >= minAgree;
};
const fskPlot = plot({
  series: [
    { fn: (t) => (Math.floor(t / 10) % 2 === 0 ? 1.4 : 0.8), n: 400, color: '#f59e0b', label: 'veri: 1 0 1 0' },
    { fn: (t) => 0.45 * Math.sin(2 * Math.PI * t * (Math.floor(t / 10) % 2 === 0 ? 0.8 : 0.4)) , n: 600, label: 'FSK: f_mark / f_space' },
    { fn: (t) => -1.1 + (Math.floor(t / 10) % 2 === 0 ? 0.4 * Math.sin(2 * Math.PI * t * 0.8) : 0), n: 600, color: '#22c55e', label: 'OOK: taşıyıcı var / yok' },
  ],
  x0: 0,
  x1: 40,
  y0: -1.7,
  y1: 2.2,
  xlabel: 't (bit süresi = 10 birim)',
  ylabel: '',
  ticksY: [],
});

// ---------------------------------------------------------------- 32.5 sabitleri
const AS5 = 1.5;
const AN5 = 0.4;
const SNR5 = 20 * Math.log10(AS5 / AN5);
const RIN5 = 10000;
const RF_MAX5 = RIN5 * (VCC / (2 * AN5) - 1);
const SHANNON = (3000 * Math.log2(1 + 1000)) / 1000;
const K_B = 1.380649e-23;
const vTherm = (R, B, T = 300) => Math.sqrt(4 * K_B * T * R * B);
// Simülatörde ölçüldü (gürültü 0, sinyal 4 Hz): R_f → [V_TH, V_TL]
const HY_SIM = [
  [220000, 2.61, 2.385],
  [100000, 2.74, 2.247],
];
const dbTable = [1, 3, 6, 10, 20, 30, 40].map((d) => [`${d} dB`, fmt(10 ** (d / 10), d >= 10 ? 0 : 2), fmt(10 ** (d / 20), d >= 40 ? 0 : d >= 20 ? 1 : 2)]);
// Örnek 1: dB
const E51_VS = 0.8;
const E51_VN = 0.025;
const E51_DB = 20 * Math.log10(E51_VS / E51_VN);
// Örnek 2: Shannon, Wi-Fi benzeri kanal
const E52_B = 20e6;
const E52_DB = 25;
const E52_C = E52_B * Math.log2(1 + 10 ** (E52_DB / 10));
const E52_TARGET = 300e6;
const E52_NEED_DB = 10 * Math.log10(2 ** (E52_TARGET / E52_B) - 1);
// Örnek 3: eşlik bitinin kaçırdığı hatalar
const E53_N = 9;
const E53_P = 1e-3;
const E53_P1 = E53_N * E53_P * (1 - E53_P) ** (E53_N - 1);
const E53_P2 = ((E53_N * (E53_N - 1)) / 2) * E53_P ** 2 * (1 - E53_P) ** (E53_N - 2);
const sci = (v, d = 2) => {
  const e = Math.floor(Math.log10(Math.abs(v)));
  const sup = String(e).replace('-', '⁻').replace(/\d/g, (c) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[c]);
  return `${fmt(v / 10 ** e, d)}·10${sup}`;
};
const hystSketch = sketch(
  `${ARROW_DEF}${sym.arrow(40, 140, 360, 140, '')}${sym.arrow(60, 150, 60, 20, '')}${sym.text(355, 158, 'v_giriş', 'sk-t', 'end')}${sym.text(68, 22, 'v_çıkış', 'sk-t', 'start')}` +
    `<path class="sk-s" d="M60 125 H250 V45 H350"/><path class="sk-s" stroke-dasharray="5 4" d="M350 45 H150 V125"/>` +
    `${sym.arrow(200, 125, 235, 125)}${sym.arrow(300, 45, 265, 45)}${sym.text(150, 158, 'V_TL')}${sym.text(250, 158, 'V_TH')}` +
    `<path class="sk-s" d="M150 98 H250"/>${sym.text(200, 92, 'ΔV_H')}${sym.text(40, 49, '5 V', 'sk-t', 'end')}${sym.text(40, 129, '0', 'sk-t', 'end')}`,
  380,
  170,
);
const hyst5 = (x) => (VCC * P(x, 'R_in').resistance) / (P(x, 'R_in').resistance + P(x, 'R_f').resistance);
const PAR_CODE = `// Cift eslik (even parity) ile hata sezme
const byte VERI = 0x5A;          // gonderilecek 8 bit: 0101 1010
const byte KANAL_HATASI = 0x00;  // kanalda bozulan bitler (XOR maskesi)

byte eslik(byte b) {             // 1'lerin sayisi tekse 1, ciftse 0
  byte p = 0;
  for (int i = 0; i < 8; i++) p ^= (b >> i) & 1;
  return p;
}

void setup() {
  Serial.begin(9600);
}

void loop() {
  byte p = eslik(VERI);                // gonderici eslik bitini ekler
  byte alinan = VERI ^ KANAL_HATASI;   // kanal bazi bitleri cevirir
  Serial.print("Gonderilen eslik biti: ");
  Serial.println(p);
  // ALICI: buraya eslik denetimini yaz
  delay(500);
}
`;
const PAR_SOL = PAR_CODE.replace('KANAL_HATASI = 0x00;', 'KANAL_HATASI = 0x04;').replace(
  '  // ALICI: buraya eslik denetimini yaz\n',
  '  if (eslik(alinan) == p) Serial.println("Hata yok");\n  else Serial.println("HATA sezildi");\n',
);
const snrPlot = plot({
  series: [{ fn: (d) => Math.log2(1 + 10 ** (d / 10)), label: 'C / B = log₂(1 + SNR)' }, { fn: (d) => d / 3.01, dash: true, label: '≈ SNR_dB / 3 (yüksek SNR)' }],
  x0: -10,
  x1: 40,
  y0: 0,
  y1: 14,
  xlabel: 'SNR (dB)',
  ylabel: 'bit/s / Hz',
  marks: [{ x: 0, y: 1, label: '0 dB → 1' }, { x: 30, y: Math.log2(1001), label: '30 dB → 9,97' }],
});

export const L32 = [
  // ------------------------------------------------------------------ 32.1
  {
    id: 'l32-am',
    level: 32,
    title: '32.1 Genlik modülasyonu ve zarf dedektörü',
    tagline: 'Taşıyıcı + iki yan bant = AM',
    duration: '40 dk',
    parts: ['Sinyal jeneratörü × 3 (taşıyıcı ve iki yan bant)', 'Schottky diyot', 'Direnç (10 kΩ)', 'Kondansatör', 'Osiloskop'],
    goals: ['AM dalgasını taşıyıcı ve iki yan bandın toplamı olarak yazmak', 'Modülasyon indeksini zarftan ve spektrumdan bulmak', 'Zarf dedektöründe RC zaman sabitini seçmek', 'Aşırı modülasyonun ve yanlış RC’nin etkisini açıklamak'],
    theory: [
      { h: 'Neden modülasyon?' },
      { p: 'Ses gibi düşük frekanslı bir mesaj doğrudan yayınlanamaz: anten boyu dalga boyuyla orantılıdır ve bütün vericiler aynı bandı kullanırdı. Mesaj, yüksek frekanslı bir **taşıyıcının** genliğine (AM), frekansına (FM) ya da fazına (PM) bindirilir; her vericiye ayrı bir taşıyıcı frekansı verilir.' },
      { p: `Sayılarla bak: bir anten, boyu dalga boyunun (λ = c / f) dörtte biri kadar olduğunda verimli ışır. 1 kHz’lik bir ses tonu için λ/4 = ${fmt(lambda4(1e3) / 1000, 0)} km eder, yani anten kurmak olanaksızdır. Aynı ses 1 MHz’lik bir orta dalga taşıyıcısına bindirilince λ/4 = ${fmt(lambda4(1e6), 0)} m olur: bir yayın direği. Modülasyon, mesajı anteni ve kanalı olan bir frekans bölgesine **taşır**; mesajın kendisi değişmez.` },
      { h: 'AM dalgası nereden çıkar?' },
      { p: 'Mesaj tek bir ton olsun: v_m(t) = A_m·cos ω_m t. AM’de taşıyıcının genliği sabit A_c yerine A_c + v_m(t) olur. A_c parantezine alınırsa **modülasyon indeksi** m = A_m / A_c ortaya çıkar: mesajın taşıyıcıya göre bağıl büyüklüğü. m ≤ 1 kaldıkça genlik hiç negatif olmaz ve tepeleri birleştiren eğri (**zarf**) mesajın kendisidir.' },
      { formula: 'v(t) = A_c·[1 + m·cos ω_m t]·sin ω_c t  =  A_c·sin ω_c t + (m·A_c/2)·sin(ω_c − ω_m)t + (m·A_c/2)·sin(ω_c + ω_m)t', where: 'm: modülasyon indeksi (0…1). Çarpım, trigonometrik özdeşlikle üç sinüsün toplamına açılır: taşıyıcı, alt yan bant, üst yan bant.' },
      { steps: ['Özdeşliği yaz: cos a · sin b = ½·[sin(b + a) + sin(b − a)].', 'a = ω_m t, b = ω_c t al: m·A_c·cos ω_m t · sin ω_c t = (m·A_c/2)·[sin(ω_c + ω_m)t + sin(ω_c − ω_m)t].', 'Taşıyıcı terimi A_c·sin ω_c t olduğu gibi kalır. Sonuç: biri f_c’de, ikisi f_c ± f_m’de üç ayrı sinüs. Çarpma (modülasyon) yeni frekanslar üretir; doğrusal bir devre bunu yapamaz.', 'Zarfın tepesi cos = 1’de V_max = A_c(1 + m), dibi cos = −1’de V_min = A_c(1 − m). Farkı toplama böl: m = (V_max − V_min) / (V_max + V_min). Toplamın yarısı da A_c’yi verir.'] },
      { fig: amPlot, caption: 'AM dalgası ve zarfı. Zarftan: m = (V_max − V_min) / (V_max + V_min).' },
      { fig: spectrum('f_c', 'f_m', ['A_c', 'm·A_c / 2']), caption: 'AM spektrumu. Bilgi yan bantlardadır; tek tonlu mesajda bant genişliği 2·f_m.' },
      { p: 'Mesaj birçok frekans içerdiğinde (konuşma, müzik) her bileşen kendi yan bant çiftini üretir: f_c’nin altında mesaj spektrumunun ayna görüntüsü, üstünde kendisi durur. Bu yüzden AM’nin bant genişliği **mesajdaki en yüksek frekansın iki katıdır**.' },
      { p: `Simülatördeki sinyal jeneratörünün modülasyon girişi yoktur. Bu yüzden AM dalgası **denklemin sağ tarafından** kurulur: seri bağlı üç jeneratör, taşıyıcı ${FC1} Hz / ${AC1} V, yan bantlar ${FC1 - FM1} Hz ve ${FC1 + FM1} Hz / ${ASB1} V. Toplamları tam olarak f_m = ${FM1} Hz ile modüle edilmiş bir AM dalgasıdır ve m = 2·A_yb / A_c olur.` },
      { h: 'Güç: bilgi nerede taşınır?' },
      { p: 'Genliği A olan bir sinüs R direncinde ortalama A²/(2R) güç harcar. Taşıyıcının payı A_c²/(2R), her yan bandınki (m·A_c/2)²/(2R) = m²·A_c²/(8R). İki yan bant toplam m²·A_c²/(4R) eder. Oranı alıp A_c²/(4R) ile sadeleştirince aşağıdaki sonuç çıkar. Taşıyıcı hiç bilgi taşımaz: frekansı ve genliği mesajdan bağımsızdır, yalnızca alıcıya “zarf burada” diye referans verir.' },
      { formula: 'P_yan bant / P_toplam = m² / (2 + m²)', where: 'm = 1’de bile gücün yalnız üçte biri bilgi taşır; taşıyıcı bastırılmış (DSB-SC) ve tek yan bant (SSB) yöntemleri bu yüzden geliştirilmiştir.' },
      { h: 'Zarf dedektörü' },
      { fig: detSketch, caption: 'Zarf dedektörü: diyot tepelerde kondansatörü doldurur, tepeler arasında kesime girer ve C yalnız R üzerinden boşalır.' },
      { p: 'Diyot yalnızca pozitif tepeleri geçirir, kondansatör tepe değerini tutar, direnç onu yavaşça boşaltır. Çıkış taşıyıcının tepelerini birleştiren eğriyi, yani mesajı izler. Benzetme: diyot bir tek yönlü vana, kondansatör bir kova, direnç kovanın dibindeki küçük delik. Benzetmenin bozulduğu yer: gerçek diyotun yaklaşık 0,2–0,3 V’luk (Schottky) bir eşiği vardır, bu yüzden zarfın çok küçük kısımları kaybolur. Zaman sabiti iki sınır arasında seçilir:' },
      { formula: '1 / f_c  ≪  R·C  ≤  √(1 − m²) / (2π·f_m·m)', where: `Sol sınır aşılırsa çıkış taşıyıcıyı izler (büyük dalgacık); sağ sınır aşılırsa kondansatör zarfın inişine yetişemez (köşegen kırpılma). Burada 1/f_c = 0,5 ms ve sağ sınır ≈ ${fmt(rcMax(M1, FM1) * 1000, 1)} ms.` },
      { p: '**Sağ sınır nereden gelir?** Diyot kesimdeyken kondansatör gerilimi v, eğimi v/(RC) olan bir üstelle düşer. Zarf e(t) = A_c(1 + m·cos ω_m t) inerken eğimi A_c·m·ω_m·sin ω_m t’dir. Çıkışın zarfı izlemesi için her anda v/(RC) ≥ |de/dt| gerekir, yani RC ≤ (1 + m·cos x) / (m·ω_m·sin x), x = ω_m t. Sağ tarafın türevini sıfıra eşitleyince en küçük değer cos x = −m’de çıkar; orada sin x = √(1 − m²) olduğundan sınır √(1 − m²) / (m·ω_m) olur. m → 1 iken sınır sıfıra iner: %100 modülasyonda zarfın en dibini kusursuz izlemek olanaksızdır.' },
      { table: { head: ['C (R = 10 kΩ)', 'RC', 'CH2 en küçük … en büyük', '25 Hz bileşeni (ideal 2 V)'], rows: AM_MEAS.map(([c, lo, hi, a]) => [c < 0.1 ? `${fmt(c * 1000, 0)} nF` : `${fmt(c, c < 1 ? 1 : 0)} µF`, `${fmt(10 * c, 1)} ms`, `${fmt(lo)} … ${fmt(hi)} V`, a == null ? 'çıkış taşıyıcıyı izliyor' : `${fmt(a)} V`]) } },
      { p: 'Tablo simülatörde, başlangıç devresinde yalnız C değiştirilerek ölçüldü. RC = 0,1 ms iken çıkış her taşıyıcı periyodunda sıfıra iner; RC büyüdükçe dalgacık küçülür ve mesaj bileşeni ideale yaklaşır, ama 2 V’a hiç ulaşmaz: diyot eşiği ve kaynak dirençleri tepeleri kırpar. Kendi seçeceğin değeri uygulamada ölç.' },
      { fig: overPlot, caption: 'Aşırı modülasyon (m = 1,5): zarf sıfırın altına iner, dedektör ise mutlak değerini izler. Yeşil eğri gönderilen mesaj, turuncu eğri geri kazanılan.' },
      { box: 'mistake', text: `m > 1 (aşırı modülasyon): zarf sıfırı keser, taşıyıcının fazı ters döner. Zarf dedektörü mesajı değil doğrultulmuş hâlini verir; bozulma süzmeyle giderilemez. Simülatörde yan bantlar 3 V yapılınca (m = 1,5) CH2’nin dibi yaklaşık ${fmt(AM_OVER_LO)} V’ta kalır ve dalga biçimi iki tümsekli olur.` },
      { box: 'mistake', text: 'RC’yi “ne kadar büyük o kadar temiz” sanmak. Dalgacık azalır ama köşegen kırpılma başlar: çıkış zarfın inen kısmında düz bir üstel çizer ve mesajın genliği düşer. Sağ sınırı m ve en yüksek mesaj frekansıyla hesapla.' },
      { h: 'Çözümlü örnekler' },
      {
        example: {
          title: 'Örnek 1: Zarftan modülasyon indeksi ve spektrum',
          q: `Osiloskopta bir AM dalgasının zarfı ${E11_VMAX} V ile ${E11_VMIN} V arasında salınıyor; mesaj ${fmt(E11_FM / 1000, 1)} kHz’lik tek bir ton. m, taşıyıcı genliği, yan bant genlikleri ve bant genişliği nedir?`,
          given: [`V_max = ${E11_VMAX} V`, `V_min = ${E11_VMIN} V`, `f_m = ${fmt(E11_FM / 1000, 1)} kHz`],
          steps: [`m = (${E11_VMAX} − ${E11_VMIN}) / (${E11_VMAX} + ${E11_VMIN}) = ${fmt(E11_M, 1)}.`, `A_c = (V_max + V_min) / 2 = ${fmt(E11_AC, 0)} V (iki denklemi topla).`, `Her yan bant: m·A_c/2 = ${fmt(E11_M, 1)} · ${fmt(E11_AC, 0)} / 2 = ${fmt(E11_ASB, 1)} V.`, `BW = 2·f_m = ${fmt((2 * E11_FM) / 1000, 0)} kHz.`, `Denetim: üç bileşen aynı anda tepe yaptığında ${fmt(E11_AC, 0)} + 2·${fmt(E11_ASB, 1)} = ${fmt(E11_AC + 2 * E11_ASB, 0)} V = V_max olmalı.`],
          result: `m = ${fmt(E11_M, 1)}, A_c = ${fmt(E11_AC, 0)} V, yan bantlar ${fmt(E11_ASB, 1)} V, BW = ${fmt((2 * E11_FM) / 1000, 0)} kHz. Avrupa’daki orta dalga kanal aralığının da 9 kHz olması bu yüzdendir: ses 4,5 kHz ile sınırlanır.`,
          verify: [E11_AC + 2 * E11_ASB, E11_VMAX, 1e-9],
        },
      },
      {
        example: {
          title: 'Örnek 2: Dedektör için kondansatör seçmek',
          q: `Bir zarf dedektöründe taşıyıcı ${fmt(E12_FC / 1000, 0)} kHz, en yüksek mesaj frekansı ${E12_FM} Hz, m en çok ${fmt(E12_M, 1)}. R = ${E12_R / 1000} kΩ. RC taşıyıcı periyodunun en az 10 katı olsun. Hangi C aralığı uygun, standart 0,22 µF olur mu?`,
          given: [`f_c = ${fmt(E12_FC / 1000, 0)} kHz`, `f_m = ${E12_FM} Hz`, `m = ${fmt(E12_M, 1)}`, `R = ${E12_R / 1000} kΩ`],
          steps: [`Alt sınır: RC ≥ 10 / f_c = ${fmt(E12_RCMIN * 1000)} ms.`, `Üst sınır: √(1 − ${fmt(E12_M, 1)}²) / (2π · ${E12_FM} · ${fmt(E12_M, 1)}) = ${fmt(Math.sqrt(1 - E12_M ** 2), 1)} / ${fmt(2 * Math.PI * E12_FM * E12_M, 1)} ≈ ${fmt(E12_RCMAX * 1000)} ms.`, `C aralığı: ${fmt((E12_RCMIN / E12_R) * 1e6, 3)} µF … ${fmt((E12_RCMAX / E12_R) * 1e6, 3)} µF.`, `0,22 µF ile RC = ${fmt(E12_RC * 1000)} ms: iki sınırın arasında.`],
          result: `0,22 µF uygundur (RC ≈ ${fmt(E12_RC * 1000, 1)} ms). Pencere dardır: m büyüdükçe ya da mesaj frekansı arttıkça üst sınır alt sınıra yaklaşır; o zaman taşıyıcı frekansını yükseltmek gerekir.`,
          verify: [E12_RCMAX * 1000, 5.305, 0.01],
        },
      },
      {
        example: {
          title: 'Örnek 3: Vericinin gücü nereye gidiyor?',
          q: `Bir AM vericisi ${E13_RL} Ω’luk antene ${E13_AC} V’luk taşıyıcı ve ${fmt(E13_ASB, 1)} V’luk iki yan bant veriyor. Toplam güç ve bilgi taşıyan gücün oranı nedir? Sonucu m²/(2 + m²) ile karşılaştır.`,
          steps: [`Taşıyıcı: ${E13_AC}² / (2 · ${E13_RL}) = ${fmt(E13_PC * 1000, 0)} mW.`, `Her yan bant: ${fmt(E13_ASB, 1)}² / (2 · ${E13_RL}) = ${fmt(E13_PSB * 1000, 1)} mW; ikisi ${fmt(2 * E13_PSB * 1000, 0)} mW.`, `Toplam ${fmt((E13_PC + 2 * E13_PSB) * 1000, 0)} mW; oran ${fmt(2 * E13_PSB * 1000, 0)} / ${fmt((E13_PC + 2 * E13_PSB) * 1000, 0)} ≈ %${fmt(E13_RATIO * 100, 1)}.`, `m = 2 · ${fmt(E13_ASB, 1)} / ${E13_AC} = ${fmt(E13_M)} → m² / (2 + m²) = ${fmt(E13_M ** 2, 4)} / ${fmt(2 + E13_M ** 2, 4)}.`],
          result: `Gücün yalnız %${fmt(E13_RATIO * 100, 1)}’i bilgi taşır; geri kalanı taşıyıcıdır. İki yol aynı sonucu verir, formül doğru türetilmiştir.`,
          verify: [E13_RATIO, E13_M ** 2 / (2 + E13_M ** 2), 1e-9],
        },
      },
      { h: 'Simülatör ile gerçek dünya' },
      { box: 'tip', text: 'Simülasyonda görülmeyenler: karıştırıcı (mikser), ara frekans katı, anten ve yayılım modellenmez; bunlar yalnız teoride anlatılır. Üç jeneratörün iç dirençleri (3 × 50 Ω) kondansatörü doldururken pozitif tepeleri bir miktar bastırır: gerçek bir kaynak empedansı etkisidir.' },
      { list: ['Sinyal jeneratörü en çok 5 kHz üretir; bu yüzden “radyo” 2 kHz’e ölçeklenmiştir. Gerçek orta dalga yayını 530–1700 kHz arasındadır, ama oranlar (f_c ≫ f_m, RC penceresi) aynıdır.', 'Çözücü zaman adımını en yüksek kaynak frekansının periyodunun yaklaşık 1/40’ı seçer (10 µs’nin altına inmez). Tepe değerleri bu örnekleme yüzünden yüzde birkaç sapabilir.', 'Kaynaklar ideal sinüstür ve gürültü yoktur; gerçek alıcıda zayıf sinyal gürültüyle birlikte gelir ve dedektör eşiği küçük sinyalleri yutar. Gerçek alıcılar bu yüzden önce yükseltir ve otomatik kazanç kontrolü (AGC) kullanır.'] },
      { recap: ['AM = taşıyıcı + alt ve üst yan bant; yan bant genliği m·A_c/2, bant genişliği 2·f_m,max.', 'Yan bantlar cos·sin çarpımının toplam–fark özdeşliğinden çıkar: modülasyon yeni frekanslar üretir.', 'm = (V_max − V_min)/(V_max + V_min); m > 1 zarfı bozar ve süzmeyle düzelmez.', 'Bilgi taşıyan güç oranı m²/(2 + m²); m = 1’de bile üçte bir.', 'Zarf dedektörü: 1/f_c ≪ RC ≤ √(1 − m²)/(2π·f_m·m); üst sınır zarfın en dik inişinden gelir.'] },
      {
        check: [
          { q: 'Taşıyıcı 10 kHz, mesaj 1 kHz ve 3 kHz’lik iki ton içeriyor. Spektrumda hangi frekanslar bulunur, bant genişliği kaçtır?', a: '7, 9, 10, 11 ve 13 kHz. Bant genişliğini en yüksek mesaj frekansı belirler: 2 · 3 = 6 kHz.' },
          { q: 'Zarf dedektörünün çıkışında mesajın yanında bir DC seviye de görülür. Nereden gelir, nasıl ayrılır?', a: 'Taşıyıcı genliğinden (A_c, eksi diyot düşümü). Seri bir kondansatör DC’yi atar; gerçek alıcılarda bu DC seviye otomatik kazanç kontrolü için kullanılır.' },
          { q: 'm = 0,8 iken izin verilen en büyük RC, m = 0,4’tekinin kaç katıdır (f_m aynı)?', a: `√(1 − m²)/m oranı: (0,6/0,8) / (0,917/0,4) ≈ ${fmt(CHK13)}. Derin modülasyonda pencere üçte birine daralır.` },
          { q: 'Bu deneyde taşıyıcıyı 50 kHz yapıp RC penceresini genişletebilir misin?', a: 'Hayır: simülatördeki jeneratör en çok 5 kHz üretir. Gerçekte taşıyıcıyı yükseltmek pencereyi genişletir, çünkü alt sınır 1/f_c küçülür.' },
        ],
      },
    ],
    setup() {
      const L = lab();
      const gc = L.add('funcgen', { waveform: 'sine', freq: FC1, amplitude: AC1, offset: 0 }, -12, -6, 1);
      const g1 = L.add('funcgen', { waveform: 'sine', freq: FC1 - FM1, amplitude: ASB1, offset: 0 }, -12, 0, 1);
      const g2 = L.add('funcgen', { waveform: 'sine', freq: FC1 + FM1, amplitude: ASB1, offset: 0 }, -12, 6, 1);
      const d = L.add('schottky', {}, -3, -8);
      const r = L.add('resistor', { resistance: 10000 }, 3, -3, 1);
      const c = L.add('capacitor', { capacitance: 0.01, kind: 'film' }, 7, -3, 1);
      const sc = L.add('scope', { timeDiv: 0.005, vDiv1: 2, vDiv2: 2 }, 4, 7);
      gc.label = 'Taşıyıcı';
      g1.label = 'Alt yan bant';
      g2.label = 'Üst yan bant';
      d.label = 'D';
      r.label = 'R';
      c.label = 'C';
      L.wire(L.T(gc, 'GND'), L.T(g1, 'Çıkış'), 'orange');
      L.wire(L.T(g1, 'GND'), L.T(g2, 'Çıkış'), 'orange');
      L.wire(L.T(gc, 'Çıkış'), L.T(d, 0), 'red');
      L.wire(L.T(d, 1), L.T(r, 0), 'green');
      L.wire(L.T(d, 1), L.T(c, 0), 'green');
      L.wire(L.T(r, 1), L.T(g2, 'GND'), 'black');
      L.wire(L.T(c, 1), L.T(g2, 'GND'), 'black');
      L.wire(L.T(sc, 'CH1'), L.T(gc, 'Çıkış'), 'yellow');
      L.wire(L.T(sc, 'CH2'), L.T(d, 1), 'blue');
      L.wire(L.T(sc, 'GND'), L.T(g2, 'GND'), 'black');
      L.note('Seri üç jeneratör = AM dalgası (CH1) · Diyot + R‖C = zarf dedektörü (CH2)', 0, -12);
      return L.c;
    },
    setupText: `Seri bağlı üç sinüs jeneratörü: **taşıyıcı ${FC1} Hz / ${AC1} V**, **yan bantlar ${FC1 - FM1} Hz ve ${FC1 + FM1} Hz / ${ASB1} V**. Toplam (CH1) bir AM dalgasıdır. Schottky diyot, **R = 10 kΩ** ve şimdilik çok küçük **C = 10 nF** zarf dedektörünü oluşturuyor (CH2).`,
    steps: [
      { kind: 'calc', text: `Taşıyıcı ${AC1} V, yan bantların her biri ${ASB1} V. Modülasyon indeksi m kaç?`, unit: '', answer: M1, tol: 0.02, why: `Yan bant genliği m·A_c/2 → m = 2·${ASB1} / ${AC1} = ${fmt(M1, 1)}. Mesaj frekansı f_m = ${FC1 + FM1} − ${FC1} = ${FM1} Hz.` },
      { kind: 'calc', text: 'Zarfın en büyük değeri V_max = A_c·(1 + m) kaç volt?', unit: 'V', answer: AC1 * (1 + M1), tol: 0.02, why: `${AC1} · 1,5 = ${fmt(AC1 * (1 + M1), 0)} V; en küçük değer A_c·(1 − m) = ${fmt(AC1 * (1 - M1), 0)} V. Üç sinüs aynı anda tepe yaptığında genlikler toplanır.` },
      { kind: 'measure', text: 'CH1’de AM dalgasının **tepe-tepe** değerini ölç.', unit: 'V', answer: (x) => scopePP(x, first(x, 'scope'), 1) ?? 0, tol: 0.05, abs: 0.2, why: `≈ 2·V_max = ${fmt(2 * AC1 * (1 + M1), 0)} V. Dalganın “şişip inceldiği” periyot 1/f_m = ${1000 / FM1} ms’dir.` },
      { text: 'CH2 şu an taşıyıcının yarım dalgalarını gösteriyor: RC = 0,1 ms çok küçük. **C**’yi değiştirerek zaman sabitini **2 ms ≤ R·C ≤ 8 ms** aralığına getir.', hint: 'R = 10 kΩ → C = 0,2…0,8 µF; örneğin 0,47 µF (RC = 4,7 ms).', check: (x) => { const rc = P(x, 'R').resistance * P(x, 'C').capacitance * 1e-6; return rc >= RC_LO && rc <= RC_HI && P(x, 'R').resistance >= 4700; }, why: 'RC artık taşıyıcı periyodunun (0,5 ms) ~10 katı: tepeler arasında gerilim tutulur. Aynı zamanda zarfın en hızlı inişini izleyecek kadar da kısadır.' },
      { kind: 'measure', text: 'CH2’de dedektör çıkışının (geri kazanılan mesaj) **tepe-tepe** değerini ölç.', unit: 'V', answer: (x) => scopePP(x, first(x, 'scope'), 2) ?? 0, tol: 0.08, abs: 0.2, why: `İdeal değer V_max − V_min = 2·m·A_c = ${fmt(2 * M1 * AC1, 0)} V. Diyot düşümü, kaynak iç dirençleri ve tepeler arası boşalma yüzünden biraz küçüktür (≈ 3,7 V). Çıkıştaki ${FM1} Hz’lik dalga mesajın kendisidir.` },
      { text: 'Yalnızca **yan bant genliklerini** değiştirerek modülasyonu **%100 (m = 1)** yap.', hint: 'm = 2·A_yb / A_c = 1 → iki yan bant da 2 V.', check: (x) => { const a = P(x, 'Alt yan bant').amplitude; const b = P(x, 'Üst yan bant').amplitude; const ac = P(x, 'Taşıyıcı').amplitude; return ac === AC1 && Math.abs(a - b) <= 0.05 && Math.abs((a + b) / ac - 1) <= 0.03; }, why: 'Zarf artık 0 ile 2·A_c arasında salınır; CH2’nin dibi sıfıra iner. Yan bant gücü toplamın üçte biridir — AM’de ulaşılabilecek en iyi oran.' },
      { kind: 'predict', text: 'C = 4,7 µF (RC = 47 ms) yapılırsa dedektör çıkışı nasıl olur?', options: ['Daha temiz ve daha büyük mesaj', 'Zarfın inişini izleyemez: köşegen kırpılma, mesaj genliği düşer', 'Çıkış sıfır olur'], answer: 1, why: 'Kondansatör R üzerinden zarfın düştüğünden daha yavaş boşalır; diyot kesimde kalır ve çıkış üstel bir doğru boyunca iner. Simülasyonda 25 Hz bileşeni yaklaşık yarıya düşer.' },
    ],
    quiz: [
      { q: 'Bir AM dalgasında V_max = 9 V, V_min = 3 V. Modülasyon indeksi?', options: ['0,33', '0,5', '0,67', '3'], answer: 1, explain: '(9 − 3) / (9 + 3) = 0,5.' },
      { q: 'f_c = 1 MHz taşıyıcı 5 kHz’e kadar ses ile modüle ediliyor. AM bant genişliği?', options: ['5 kHz', '10 kHz', '1 MHz', '2 MHz'], answer: 1, explain: 'BW = 2·f_m,max = 10 kHz (995 kHz…1005 kHz).' },
      { q: 'm = 1 iken yan bantlardaki güç toplam gücün ne kadarıdır?', options: ['%100', '%50', '%33', '%11'], answer: 2, explain: 'm² / (2 + m²) = 1/3.' },
      { q: 'Zarf dedektöründe RC taşıyıcı periyoduna yakın seçilirse?', options: ['Köşegen kırpılma olur', 'Çıkışta büyük taşıyıcı dalgacığı kalır', 'Diyot yanar', 'Mesaj frekansı değişir'], answer: 1, explain: 'Kondansatör iki tepe arasında fazla boşalır; RC ≫ 1/f_c olmalıdır.' },
    ],
    summary: ['AM = taşıyıcı + alt ve üst yan bant; yan bant genliği m·A_c/2, BW = 2·f_m.', 'm = (V_max − V_min)/(V_max + V_min); m > 1 bozulmadır.', 'Zarf dedektörü: 1/f_c ≪ RC ≤ √(1 − m²)/(2π f_m m).', 'Yan bant gücü oranı m²/(2 + m²): AM güç açısından verimsizdir.'],
  },

  // ------------------------------------------------------------------ 32.2
  {
    id: 'l32-kanal',
    level: 32,
    title: '32.2 Bant genişliği ve kanal seçimi',
    tagline: 'İki istasyondan birini LC ile ayıkla',
    duration: '35 dk',
    parts: ['Sinyal jeneratörü × 2 (iki “istasyon”)', 'Bobin (1 H)', 'Kondansatör', 'Direnç', 'Osiloskop'],
    goals: ['Frekans bölmeli çoğullamayı (FDM) ve kanal seçimini açıklamak', 'Yüklü Q ile seçicilik ve bant genişliği arasındaki ilişkiyi kullanmak', 'Komşu kanal bastırmasını dB olarak hesaplamak', 'Seçicilik ile sinyalin gerektirdiği bant genişliği arasındaki ödünleşimi görmek'],
    theory: [
      { h: 'Aynı ortam, birçok verici' },
      { p: 'Havada (ya da kabloda) aynı anda birçok vericinin sinyali **toplanmış** hâlde bulunur. Her vericiye ayrı bir frekans bandı verilirse (frekans bölmeli çoğullama, FDM) alıcı, istediği bandı geçiren bir süzgeçle kanalı seçer. Radyo ayar düğmesi bir LC devresinin rezonans frekansını kaydırır.' },
      { fig: fdmSketch, caption: 'FDM: her istasyon kendi bandında. Alıcı süzgeci B’nin bandını geçirir, A ve C’yi bastırır ama sıfırlayamaz.' },
      { table: { head: ['Hizmet', 'Kanal genişliği', 'Neden bu kadar?'], rows: [['Orta dalga AM yayını', '9 kHz (Avrupa), 10 kHz (Amerika)', 'Ses ≈ 4,5 kHz ile sınırlanır, AM iki yan bant ister'], ['Analog telefon hattı', '≈ 3,1 kHz (300–3400 Hz)', 'Konuşmanın anlaşılması için yeterli band'], ['FM radyo', '200 kHz', 'Geniş frekans sapması + 15 kHz ses + stereo'], ['Wi-Fi kanalı', '20 MHz (ve katları)', 'Yüksek veri hızı geniş bant ister (Shannon, 32.5)']] } },
      { h: 'Seri RLC süzgecin denklemleri' },
      { p: 'Bu derste kanal seçici, kaynak ile çıkış direnci arasına seri bağlı bir L ve C’dir. Döngünün empedansı Z = R_t + j(ωL − 1/(ωC)). Sanal kısım ω₀L = 1/(ω₀C) olduğunda, yani ω₀ = 1/√(LC)’de sıfırlanır: bobinin ve kondansatörün reaktansları birbirini götürür, akım yalnız R_t ile sınırlanır. Bu frekansta her iki reaktansın büyüklüğü de √(L/C)’dir; **kalite faktörü** Q bu reaktansın toplam dirence oranıdır.' },
      { formula: 'f₀ = 1 / (2π√(LC))      Q = (1/R_t)·√(L/C)      BW = f₀ / Q = R_t / (2π·L)', where: 'R_t: döngüdeki toplam direnç (yük + kaynak iç dirençleri + sargı). Seri devrede BW yalnız R_t ve L’ye bağlıdır; C ile ayar yapılırken bant genişliği değişmez.' },
      { steps: ['Çıkış R üzerinden alınır; rezonanstaki değere oranı H = R_t / Z = 1 / [1 + j(ωL − 1/(ωC)) / R_t].', 'ωL = (ω/ω₀)·ω₀L ve 1/(ωC) = (ω₀/ω)·(1/(ω₀C)) yaz; ikisinde de ω₀L = 1/(ω₀C) = Q·R_t olduğundan sanal kısım Q·(ω/ω₀ − ω₀/ω) olur.', 'Büyüklük: |H| = 1/√(1 + Q²(f/f₀ − f₀/f)²). Bu formül yalnız Q’ya ve f/f₀ oranına bağlıdır: aynı Q’lu bütün süzgeçler aynı eğriyi çizer.', 'Yarım güç (−3 dB) noktaları Q·(f/f₀ − f₀/f) = ±1’de. İki kökü çıkarınca f₂ − f₁ = f₀/Q = R_t/(2πL): bant genişliği.'] },
      { formula: '|H(f)| = 1 / √(1 + Q²·(f/f₀ − f₀/f)²)', where: 'Rezonanstaki değere göre normalize akım (ve V_R). Komşu kanalın bastırılması: 20·log₁₀|H(f_komşu)| dB.' },
      { fig: plot({ series: [3, 10, 30].map((q) => ({ pts: Array.from({ length: 201 }, (_, i) => { const u = 0.4 + (i / 200) * 2; return [u, 20 * Math.log10(1 / Math.sqrt(1 + q * q * (u - 1 / u) ** 2))]; }), label: `Q = ${q}` })), x0: 0.4, x1: 2.4, y0: -40, y1: 2, xlabel: 'f / f₀', ylabel: '|H| (dB)', hlines: [{ y: -3, label: '−3 dB' }], vlines: [{ x: 2, label: 'komşu kanal (2·f₀)' }] }), caption: 'Seçicilik eğrisi: Q büyüdükçe komşu kanal daha çok bastırılır ama geçirme bandı daralır.' },
      { h: 'Ne kadar dar?' },
      { p: 'Süzgeç istenen sinyalin **yan bantlarını** da geçirmelidir: AM için BW ≥ 2·f_m. Çok yüksek Q yan bantları keser (ses boğuklaşır, veri darbeleri yayılır); çok düşük Q komşu kanalı içeri alır. Tek bir LC devresinde bu iki istek birbirine bağlıdır: L sabitken komşu kanalı daha çok bastırmanın tek yolu R_t’yi küçültmek, bu da bandı daraltmaktır.' },
      { p: `Bu devrede iki “istasyon” ${FA2} Hz ve ${FB2} Hz’de 2 V’luk iki jeneratördür ve seri bağlandıkları için gerilimleri toplanır. L = 1 H, C = 0,1 µF → f₀ ≈ ${fmt(F02, 1)} Hz; R_t = ${R2} + 2·50 + ${RL2} = ${RT2} Ω → Q ≈ ${fmt(Q2, 1)}, BW ≈ ${fmt(F02 / Q2, 1)} Hz. İki jeneratör de döngüde olduğu için iki tane 50 Ω sayılır.` },
      { p: 'Ayar için neden C değiştirilir? f₀ ∝ 1/√C olduğundan frekansı k katına çıkarmak için C’yi k² kat küçültmek gerekir; BW = R_t/(2πL) ise C’ye hiç bağlı değildir. Bu yüzden ayar düğmesi döndükçe bant genişliği sabit kalır, Q = f₀/BW ise f₀ ile birlikte büyür: aynı devre yüksek frekansta daha seçicidir.' },
      { h: 'Süperheterodin: seçiciliği sabitlemek' },
      { p: 'Gerçek alıcılar bu ikilemi süperheterodin yapıyla çözer: sinyal önce sabit bir **ara frekansa** (IF) kaydırılır, seçiciliği sabit ve dik bir ara frekans süzgeci sağlar. Kaydırma çarpmayla yapılır: cos a · cos b = ½[cos(a − b) + cos(a + b)]. Gelen f_RF, yerel osilatörün f_LO’su ile çarpılınca f_LO − f_RF farkı çıkar; ayar düğmesi yalnız f_LO’yu değiştirir ve istenen istasyon her zaman aynı IF’ye (orta dalgada 455 kHz) düşer.' },
      { fig: supSketch, caption: 'Süperheterodin alıcı: karıştırıcı (×) istenen istasyonu sabit ara frekansa taşır; seçiciliği IF süzgeci sağlar.' },
      { p: 'Bedeli **imaj frekansıdır**: f_LO + f_IF’deki bir istasyon da aynı fark frekansını üretir (f_RF + 2·f_IF). Antenin arkasındaki kaba RF süzgeci (bu dersteki gibi bir LC) imajı bastırmak için oradadır; komşu kanalı ise IF süzgeci halleder.' },
      { h: 'Çözümlü örnekler' },
      {
        example: {
          title: 'Örnek 1: Orta dalga radyonun ayar kondansatörü',
          q: `Bir kristal radyonun bobini ${fmt(E21_L * 1e6, 0)} µH. ${fmt(E21_F / 1e6, 0)} MHz’deki istasyon için C kaç pF olmalı? Bütün orta dalga bandını (530–1700 kHz) taramak için kondansatörün en büyük / en küçük değer oranı ne olmalı?`,
          given: [`L = ${fmt(E21_L * 1e6, 0)} µH`, `f = ${fmt(E21_F / 1e6, 0)} MHz`],
          steps: ['f₀ = 1/(2π√(LC)) denklemini C için çöz: C = 1 / ((2πf)²·L).', `(2π · 10⁶)² · ${fmt(E21_L * 1e6, 0)}·10⁻⁶ = ${fmt((2 * Math.PI * E21_F) ** 2 * E21_L / 1e9, 2)}·10⁹ → C ≈ ${fmt(E21_C * 1e12, 0)} pF.`, 'f ∝ 1/√C olduğundan C_max / C_min = (f_max / f_min)².', `(1700 / 530)² ≈ ${fmt(E21_RATIO, 1)}.`],
          result: `C ≈ ${fmt(E21_C * 1e12, 0)} pF; ayar kondansatörü yaklaşık ${fmt(E21_RATIO, 0)} kat değişebilmeli. Eski radyolardaki iç içe plakalı döner kondansatörler (≈ 30–365 pF) tam bu oranı sağlar.`,
          verify: [E21_C * 1e12, 115.1, 0.005],
        },
      },
      {
        example: {
          title: 'Örnek 2: Komşu kanal ne kadar bastırılır?',
          q: `Uygulamadaki bobin (1 H, ${RL2} Ω) ve iki jeneratörle C = ${fmt(E22_C * 1e6, 2)} µF, R = ${E22_R} Ω kullanılıyor. f₀, Q, BW nedir; ${E22_FN} Hz’deki bir istasyon kaç dB bastırılır?`,
          given: ['L = 1 H', `C = ${fmt(E22_C * 1e6, 2)} µF`, `R_t = ${E22_R} + 2·50 + ${RL2} = ${E22_RT} Ω`],
          steps: [`f₀ = 1/(2π√(1 · ${fmt(E22_C * 1e6, 2)}·10⁻⁶)) ≈ ${fmt(E22_F0, 1)} Hz.`, `√(L/C) ≈ ${fmt(Math.sqrt(L2 / E22_C), 0)} Ω → Q = ${fmt(Math.sqrt(L2 / E22_C), 0)} / ${E22_RT} ≈ ${fmt(E22_Q)}; BW = ${E22_RT} / (2π · 1) ≈ ${fmt(E22_RT / (2 * Math.PI), 1)} Hz.`, `f/f₀ = ${fmt(E22_U, 3)} → f/f₀ − f₀/f = ${fmt(E22_U - 1 / E22_U, 3)}; Q ile çarp: ${fmt(E22_Q * (E22_U - 1 / E22_U))}.`, `|H| = 1/√(1 + ${fmt(E22_Q * (E22_U - 1 / E22_U))}²) ≈ ${fmt(E22_H, 3)} → 20·log₁₀ ≈ −${fmt(-20 * Math.log10(E22_H), 1)} dB.`],
          result: `Komşu istasyon yaklaşık ${fmt(-20 * Math.log10(E22_H), 1)} dB bastırılır: genliği ${fmt(1 / E22_H, 1)} kat küçülür ama kaybolmaz. Q yalnız ${fmt(E22_Q, 1)} olduğu için seçicilik zayıftır.`,
          verify: [-20 * Math.log10(E22_H), 15.4, 0.01],
        },
      },
      {
        example: {
          title: 'Örnek 3: 30 dB bastırma neye mal olur?',
          q: `Uygulamadaki ${FA2} Hz / ${FB2} Hz istasyonları için L = 1 H, C = 0,1 µF kalsın. Komşu kanalı en az ${E23_DB} dB bastırmak için R en çok kaç Ω olabilir ve o zaman A istasyonu en çok kaç Hz’lik mesaj taşıyabilir?`,
          steps: [`${E23_DB} dB → |H| = 10^(−${E23_DB}/20); 1 + x² = 10^(${E23_DB}/10) → x = Q·(u − 1/u) ≥ ${fmt(E23_X, 1)}.`, `u = ${FB2} / ${fmt(F02, 1)} = ${fmt(E23_U, 3)} → u − 1/u = ${fmt(E23_U - 1 / E23_U, 3)} → Q ≥ ${fmt(E23_Q, 1)}.`, `R_t = √(L/C) / Q ≤ ${fmt(Math.sqrt(L2 / C2), 0)} / ${fmt(E23_Q, 1)} ≈ ${fmt(E23_RT, 0)} Ω. İki jeneratör (100 Ω) ve sargı (${RL2} Ω) çıkınca R ≤ ${fmt(E23_R, 0)} Ω.`, `BW = R_t/(2πL) ≈ ${fmt(E23_BW, 1)} Hz → AM için f_m ≤ BW/2 ≈ ${fmt(E23_BW / 2, 1)} Hz.`],
          result: `R en çok ≈ ${fmt(E23_R, 0)} Ω olabilir ve mesaj ≈ ${fmt(E23_BW / 2, 0)} Hz ile sınırlanır. Kaynak dirençleri bütçenin çoğunu yer: tek bir LC ile hem dik hem geniş süzgeç yapılamaz.`,
          verify: [E23_R, 38.5, 0.02],
        },
      },
      { h: 'Sık hatalar ve simülatörle fark' },
      { box: 'mistake', text: 'Q hesabında yalnız yük direncini almak. Jeneratörün 50 Ω’u ve bobin sargısı da döngüdedir; “yüklü Q” her zaman bobinin kendi Q’sundan küçüktür.' },
      { box: 'mistake', text: 'dB hesabında 10·log kullanmak. |H| bir gerilim (genlik) oranıdır: 20·log₁₀|H|. 10·log yalnız güç oranlarına uygulanır.' },
      { box: 'tip', text: 'Karıştırıcı (frekans kaydırma) ve ara frekans katı simülatörde modellenmez; yalnız teoride yer alır. Ayrıca sayısal çözücü zaman adımını en yüksek kaynak frekansının periyodunun ~1/40’ı seçer: 1 kHz’deki ölçümler el hesabından birkaç yüzde, dB olarak 1–2 dB sapabilir.' },
      { list: ['Bobin, seri sargı direnciyle (burada 10 Ω) modellenir; nüve kaybı, sargılar arası kapasite ve kendi rezonansı yoktur. Gerçek 1 H’lik bobin büyük, ağır ve kayıplıdır: ses frekansında LC süzgeç yerine bu yüzden aktif RC süzgeçler kullanılır.', 'Jeneratörler 50 Ω çıkış dirençlidir ve en çok 5 kHz üretir; bu yüzden “istasyonlar” ses bandına yerleştirildi. Gerçek radyo frekansında aynı denklemler µH ve pF değerleriyle çalışır.', 'Osiloskop girişi (1 MΩ) R’ye paralel ama 220 Ω’un yanında etkisi ihmal edilebilir.'] },
      { recap: ['Kanal seçimi = istenen bandı geçiren, diğerlerini bastıran süzgeç (FDM).', 'Seri RLC: f₀ = 1/(2π√(LC)), Q = √(L/C)/R_t, BW = R_t/(2πL); R_t kaynak ve sargı dirençlerini de içerir.', '|H| = 1/√(1 + Q²(f/f₀ − f₀/f)²); bastırma 20·log₁₀|H| dB.', 'Ayar C ile yapılır: BW sabit kalır, Q f₀ ile büyür.', 'Seçicilik ile bant genişliği tek LC’de birbirine bağlıdır; süperheterodin seçiciliği sabit bir IF süzgecine taşır.'] },
      {
        check: [
          { q: 'Seri RLC’de L’yi iki katına çıkarıp C’yi yarıya indirirsen f₀, Q ve BW nasıl değişir (R_t sabit)?', a: 'LC çarpımı aynı: f₀ değişmez. √(L/C) iki kat → Q iki kat; BW = R_t/(2πL) yarıya iner. Seçicilik L/C oranıyla artırılır.' },
          { q: 'IF = 455 kHz, alıcı 1000 kHz’e ayarlı ve f_LO > f_RF. Yerel osilatör frekansı ve imaj frekansı nedir?', a: 'f_LO = 1455 kHz; imaj f_LO + 455 = 1910 kHz. 1910 kHz’deki bir verici RF süzgecinden sızarsa aynı IF’ye düşer.' },
          { q: 'Bir süzgeç komşu kanalı 20 dB bastırıyor. Komşu kanalın gücü kaç kat azalır, genliği kaç kat?', a: 'Güç 100 kat, genlik 10 kat. dB her iki oran için aynı sayıdır; genlikte 20·log, güçte 10·log kullanılır.' },
          { q: 'Uygulamada R’yi büyütmek A istasyonunun çıkıştaki genliğini neden pek değiştirmez de B’nin sızıntısını artırır?', a: 'Rezonansta çıkış 2 V·R/R_t’dir ve R büyüdükçe 1’e yaklaşır. B ise rezonans dışında: Q düştükçe |H(f_B)| büyür, sızıntı artar.' },
        ],
      },
    ],
    setup() {
      const L = lab();
      const ga = L.add('funcgen', { waveform: 'sine', freq: FA2, amplitude: 2, offset: 0 }, -12, -4, 1);
      const gb = L.add('funcgen', { waveform: 'sine', freq: FB2, amplitude: 2, offset: 0 }, -12, 4, 1);
      const l = L.add('inductor', { inductance: 1000, resistance: RL2 }, -5, -8);
      const c = L.add('capacitor', { capacitance: 0.1, kind: 'film' }, 1, -8);
      const r = L.add('resistor', { resistance: R2 }, 6, -2, 1);
      const sc = L.add('scope', { timeDiv: 0.002, vDiv1: 2, vDiv2: 1 }, 4, 8);
      ga.label = 'İstasyon A';
      gb.label = 'İstasyon B';
      l.label = 'L';
      c.label = 'C';
      r.label = 'R';
      L.wire(L.T(ga, 'GND'), L.T(gb, 'Çıkış'), 'orange');
      L.wire(L.T(ga, 'Çıkış'), L.T(l, 0), 'red');
      L.wire(L.T(l, 1), L.T(c, 0), 'orange');
      L.wire(L.T(c, 1), L.T(r, 0), 'green');
      L.wire(L.T(r, 1), L.T(gb, 'GND'), 'black');
      L.wire(L.T(sc, 'CH1'), L.T(ga, 'Çıkış'), 'yellow');
      L.wire(L.T(sc, 'CH2'), L.T(r, 0), 'blue');
      L.wire(L.T(sc, 'GND'), L.T(gb, 'GND'), 'black');
      L.note('CH1: iki istasyonun toplamı (“anten”) · CH2: V_R (seçilen kanal)', 0, -12);
      return L.c;
    },
    setupText: `İki istasyon seri: **A = ${FA2} Hz**, **B = ${FB2} Hz** (ikisi de 2 V tepe). Toplam sinyal (CH1) **L = 1 H** (sargı ${RL2} Ω) → **C = 0,1 µF** → **R = ${R2} Ω** seri rezonans devresine giriyor; çıkış R üzerinden alınıyor (CH2).`,
    steps: [
      { kind: 'calc', text: 'L = 1 H, C = 0,1 µF. Devre hangi frekansa ayarlı (f₀, Hz)?', unit: 'Hz', answer: F02, tol: 0.02, why: `1 / (2π√(1 · 10⁻⁷)) ≈ ${fmt(F02, 1)} Hz: A istasyonuna (${FA2} Hz) ayarlı.` },
      { kind: 'calc', text: `Yüklü kalite faktörü Q kaç? (R_t = ${RT2} Ω)`, unit: '', answer: Q2, tol: 0.03, why: `√(L/C) = √(10⁷) ≈ 3162 Ω → Q = 3162 / ${RT2} ≈ ${fmt(Q2)}; BW = f₀/Q ≈ ${fmt(F02 / Q2, 1)} Hz.` },
      { kind: 'measure', text: 'CH2’de A istasyonunun (500 Hz) genliğini ölç (tepe, V). Dalga neredeyse saf sinüstür: tepe-tepe / 2.', unit: 'V', answer: (x) => scopeFit(x, first(x, 'scope'), 2, P(x, 'İstasyon A').freq)?.amp ?? 0, tol: 0.06, abs: 0.03, why: `Rezonansta gerilim dirençlere bölünür: 2 V · ${R2}/${RT2} ≈ ${fmt((2 * R2) / RT2)} V (500 Hz, f₀’ın hemen yanında olduğu için ≈ ${fmt(((2 * R2) / RT2) * hSel(FA2, C2, RT2))} V).` },
      { kind: 'calc', text: `B istasyonu (${FB2} Hz) A’ya göre kaç **dB** bastırılır? (pozitif sayı gir; |H| formülünü kullan)`, unit: 'dB', answer: REJ2, tol: 0.05, why: `f/f₀ = ${fmt(FB2 / F02, 3)} → Q·(f/f₀ − f₀/f) ≈ ${fmt(Q2 * (FB2 / F02 - F02 / FB2), 1)} → |H| ≈ ${fmt(hSel(FB2, C2, RT2), 3)} → ≈ ${fmt(REJ2, 1)} dB. CH2’de B, A’nın üzerinde küçük bir dalgacık olarak görünür.` },
      { text: 'A istasyonu f_m = 50 Hz’lik bir mesajla AM yayın yapacak: yan bantlar için **BW ≥ 100 Hz** gerekir. Yalnızca **R**’yi değiştirerek bant genişliğini **100…200 Hz** aralığına getir.', hint: 'BW = R_t / (2πL) ≥ 100 Hz → R_t ≥ 628 Ω → R ≥ 518 Ω; örneğin 560 Ω.', check: (x) => { const b = bw2(x); return b >= 100 && b <= 200; }, why: 'Direnç arttıkça Q düşer, bant genişler: yan bantlar geçer ama komşu kanal bastırması da azalır. Seçicilik ile bant genişliği birlikte iyileştirilemez.' },
      { text: 'Şimdi **C**’yi değiştirerek alıcıyı **B istasyonuna** (1000 Hz) ayarla.', hint: `C = 1 / ((2π·1000)²·L) ≈ ${fmt(CB2 * 1e9, 1)} nF = ${fmt(CB2 * 1e6, 4)} µF.`, check: (x) => detune2(x, P(x, 'İstasyon B').freq) <= 0.3 && Math.abs(P(x, 'İstasyon B').freq - FB2) < 1, why: 'Frekans iki katına çıktığı için kapasite dörtte birine indi (f₀ ∝ 1/√C). Radyodaki ayar kondansatörü tam olarak bunu yapar.' },
      { kind: 'measure', text: 'CH2’de B istasyonunun (1000 Hz) genliği şimdi kaç volt (tepe)?', unit: 'V', answer: (x) => scopeFit(x, first(x, 'scope'), 2, P(x, 'İstasyon B').freq)?.amp ?? 0, tol: 0.08, abs: 0.05, why: 'Rezonansta ≈ 2 V · R / R_t (R = 560 Ω için ≈ 1,67 V). Bant genişliği değişmedi ama Q = f₀/BW iki katına çıktı: aynı devre yüksek frekansta daha seçicidir.' },
    ],
    quiz: [
      { q: 'f₀ = 455 kHz, BW = 10 kHz olan ara frekans süzgecinin Q değeri?', options: ['4,55', '45,5', '455', '0,022'], answer: 1, explain: 'Q = f₀ / BW = 45,5.' },
      { q: 'Seri RLC’de yalnız C değiştirilerek ayar yapılırsa bant genişliği?', options: ['C ile doğru orantılı değişir', 'Değişmez (BW = R/2πL)', 'f₀ ile doğru orantılı artar', 'Sıfır olur'], answer: 1, explain: 'BW = R_t/(2πL); C’ye bağlı değildir.' },
      { q: 'Süzgecin bandı AM sinyalinin 2·f_m genişliğinden dar seçilirse?', options: ['Komşu kanal içeri girer', 'Yan bantlar zayıflar: mesajın yüksek frekansları kaybolur', 'Taşıyıcı frekansı kayar', 'Modülasyon indeksi artar'], answer: 1, explain: 'Bilgi yan bantlardadır; kesilirlerse mesaj bozulur.' },
      { q: 'Frekans bölmeli çoğullamada (FDM) kanallar nasıl ayrılır?', options: ['Farklı zaman dilimleriyle', 'Farklı taşıyıcı frekansları ve bant geçiren süzgeçlerle', 'Farklı genliklerle', 'Farklı kablolarla'], answer: 1, explain: 'Her kanal ayrı bir frekans bandını kullanır; alıcı süzgeçle seçer.' },
    ],
    summary: ['Kanal seçimi = istenen bandı geçiren, diğerlerini bastıran süzgeç.', 'Q = f₀/BW; seri RLC’de BW = R_t/(2πL), ayar C ile yapılır.', 'Komşu kanal bastırması: |H| = 1/√(1 + Q²(f/f₀ − f₀/f)²).', 'BW sinyalin bant genişliğinden (AM: 2f_m) dar olamaz: seçicilik–bant ödünleşimi.'],
  },

  // ------------------------------------------------------------------ 32.3
  {
    id: 'l32-pwm',
    level: 32,
    title: '32.3 Darbe modülasyonu: PWM üretimi ve demodülasyonu',
    tagline: 'Bilgi darbenin genişliğinde',
    duration: '40 dk',
    parts: ['Sinyal jeneratörü × 2 (üçgen taşıyıcı, mesaj)', 'MCP6002 (karşılaştırıcı olarak)', '5 V kaynak', 'Direnç (10 kΩ)', 'Kondansatör', 'Osiloskop'],
    goals: ['PAM, PWM ve PPM’i ayırt etmek', 'Üçgen taşıyıcı ve karşılaştırıcıyla PWM üretmek (doğal örnekleme)', 'PWM’in ortalamasının D·V olduğunu ve alçak geçirenle mesajın geri kazanıldığını ölçmek', 'Dalgacık ile mesaj bant genişliği arasında süzgeç seçmek'],
    theory: [
      { h: 'Neden darbe?' },
      { p: 'Bir motor sürücüsü, bir D sınıfı ses yükselteci ya da bir uzaktan kumanda servo motoru aynı fikri kullanır: bilgiyi gerilimin **ne kadar** olduğuna değil, **ne kadar süre** açık kaldığına yazmak. Anahtar ya tam açık ya tam kapalı olduğu için üzerinde neredeyse güç harcanmaz (verim %90’ın üstü), ve alıcı tarafında sinyalin genliği bozulsa bile darbenin kenarları yerinde durdukça bilgi kaybolmaz.' },
      { h: 'Darbe modülasyonları' },
      { table: { head: ['Tür', 'Mesaj neyi değiştirir?', 'Özellik'], rows: [['PAM', 'Darbenin genliğini', 'Örneklemenin kendisi; gürültüye açık'], ['PWM', 'Darbenin genişliğini', 'Genlik sabit: anahtarlamalı yükselteç, motor sürme, D sınıfı ses'], ['PPM', 'Darbenin konumunu', 'Düşük ortalama güç: optik ve RC kumanda bağlantıları'], ['PCM', 'Örnekler sayıya (koda) çevrilir', 'Sayısal haberleşmenin temeli']] } },
      { h: 'Doğal örneklemeli PWM' },
      { p: 'Mesaj v_m, ondan çok daha hızlı bir **üçgen taşıyıcıyla** karşılaştırılır. Mesaj üçgenden büyükken çıkış HIGH’dır. Üçgen doğrusal olduğu için darbe genişliği mesajın o andaki değeriyle doğru orantılıdır.' },
      { fig: pwmPlot, caption: 'Üçgen (0,5…4,5 V) ile mesajın karşılaştırılması. Mesaj yükseldikçe darbeler genişler.' },
      { p: '**D formülü nereden gelir?** Üçgenin yükselen yarısında gerilim V_alt’tan V_üst’e doğrusal çıkar; inen yarısında simetrik olarak geri iner. v_m sabit kabul edilecek kadar yavaşsa, üçgenin v_m’nin altında kaldığı süre her yarıda (v_m − V_alt)/(V_üst − V_alt) oranındadır. İki yarı aynı olduğundan bütün periyot için de aynı oran çıkar: doluluk oranı D. Doğrusallık üçgenin doğrusallığından gelir; testere dişi de olurdu, sinüs olsaydı D ile v_m arasındaki ilişki eğrilirdi.' },
      { formula: 'D = (v_m − V_alt) / (V_üst − V_alt)        ⟨v_PWM⟩ = D · V_CC', where: `Burada üçgen ${fmt(TRI_LO, 1)}…${fmt(TRI_LO + TRI_PP, 1)} V, V_CC = ${VCC} V → çıkışın ortalaması v_m ile doğrusal değişir; eğim V_CC / (V_üst − V_alt) = ${fmt(KPWM)} V/V.` },
      { p: 'Ortalama, bir periyottaki alanın periyoda bölümüdür: D·T süre boyunca V_CC, kalan sürede 0 → ⟨v⟩ = D·V_CC. Modülatör ve süzgeç birlikte, kazancı V_CC/(V_üst − V_alt) olan doğrusal bir yükselteç gibi davranır; mesaj arada yalnız zamana çevrilmiştir.' },
      { h: 'Demodülasyon: yalnızca alçak geçiren' },
      { p: 'PWM dalgasının spektrumunda mesajın kendisi (ortalama terim) ile taşıyıcı frekansı ve katları çevresinde yan bantlar vardır. Köşe frekansı ikisinin arasında kalan bir alçak geçiren süzgeç taşıyıcıyı atar, mesajı bırakır:' },
      { fig: pwmSpec, caption: 'PWM spektrumu (şematik): DC ve mesaj en altta, taşıyıcı f_s ve katları çevresinde yan bantlar. Alçak geçiren yalnız soldaki bölgeyi bırakır.' },
      { formula: 'f_m  ≪  f_köşe = 1/(2πRC)  ≪  f_taşıyıcı        ΔV_dalgacık ≈ V_CC·D·(1 − D)·T / (RC)', where: 'Dalgacık D = 0,5’te en büyüktür. Örnekleme teoremiyle bağlantı: her taşıyıcı periyodu mesajdan bir örnek taşır, bu yüzden f_taşıyıcı > 2·f_m şarttır (uygulamada ≥ 10 kat).' },
      { steps: ['RC ≫ T ise kondansatör gerilimi bir periyotta ortalamadan (D·V_CC) pek uzaklaşmaz; R’den geçen akım yaklaşık sabittir.', 'HIGH süresince (D·T) akım (V_CC − D·V_CC)/R = V_CC(1 − D)/R’dir.', 'Bu akım C’yi D·T boyunca doldurur: ΔV = I·Δt / C = V_CC·(1 − D)·D·T / (RC).', 'D(1 − D) en büyük değerini D = 0,5’te alır (0,25): en kötü dalgacık V_CC·T/(4RC).'] },
      { p: 'Dalgacığa frekans tarafından da bakılabilir. 0/V_CC darbe dizisinin Fourier serisinde n. harmoniğin genliği (2V_CC/(nπ))·|sin(nπD)|’dir. Birinci dereceden RC süzgeci f_s’deki harmoniği yaklaşık f_köşe/f_s oranında küçültür. Bu bakış, süzgecin neden “taşıyıcıdan on kat aşağıda” seçildiğini açıklar: on kat aşağı, birinci harmoniği on kat bastırmak demektir. Daha fazlası için ya taşıyıcı yükseltilir ya da ikinci dereceden (LC ya da iki katlı RC) süzgeç kullanılır.' },
      { h: 'Çözümlü örnekler' },
      {
        example: {
          title: 'Örnek 1: Doluluk oranı ve ortalama',
          q: `Bir modülatörde üçgen ${E31_LO}…${E31_HI} V arasında, karşılaştırıcı 0/${E31_V} V çıkış veriyor. Mesaj o an ${fmt(E31_VM, 1)} V. D ve süzülmüş çıkış nedir? Çıkışın mesaja göre eğimi kaç V/V?`,
          steps: [`D = (${fmt(E31_VM, 1)} − ${E31_LO}) / (${E31_HI} − ${E31_LO}) = ${fmt(E31_D, 1)}.`, `⟨v⟩ = D·V_CC = ${fmt(E31_D, 1)} · ${E31_V} = ${fmt(E31_D * E31_V, 1)} V.`, `Eğim = V_CC / (V_üst − V_alt) = ${E31_V} / ${E31_HI - E31_LO} = ${fmt(E31_V / (E31_HI - E31_LO), 0)} V/V.`],
          result: `D = %${fmt(E31_D * 100, 0)}, çıkış ${fmt(E31_D * E31_V, 1)} V. Modülatör + süzgeç ${fmt(E31_V / (E31_HI - E31_LO), 0)} kazançlı bir yükselteç gibidir; motor sürücüler ve D sınıfı yükselteçler bu ilkeyle çalışır.`,
          verify: [E31_D * E31_V, 4.8, 1e-9],
        },
      },
      {
        example: {
          title: 'Örnek 2: Birinci dereceden süzgeç yeter mi?',
          q: `V_CC = ${VCC} V’luk PWM ile en çok ${E32_FM} Hz’lik bir mesaj taşınacak; dalgacık her D için ${fmt(E32_DV * 1000, 0)} mV’u geçmesin. Taşıyıcı 1 kHz ve 5 kHz iken tek RC süzgeç ne verir?`,
          steps: [`En kötü durum D = 0,5: RC ≥ V_CC·T / (4·ΔV).`, `1 kHz: RC ≥ ${fmt(E32_RC(1000) * 1000, 0)} ms → f_köşe = ${fmt(E32_FC(1000), 1)} Hz. Mesajdan (${E32_FM} Hz) aşağıda: mesaj de bastırılır, tasarım tutmaz.`, `5 kHz (jeneratörün üst sınırı): RC ≥ ${fmt(E32_RC(5000) * 1000, 0)} ms → f_köşe ≈ ${fmt(E32_FC(5000), 1)} Hz.`, `${E32_FM} Hz’de kazanç 1/√(1 + (${E32_FM}/${fmt(E32_FC(5000), 1)})²) ≈ ${fmt(E32_ATT)} (≈ −${fmt(-20 * Math.log10(E32_ATT), 1)} dB).`],
          result: `1 kHz taşıyıcıyla tek RC bu isteği karşılayamaz; 5 kHz’de karşılar ama mesajın tepesi ≈ ${fmt(-20 * Math.log10(E32_ATT), 1)} dB zayıflar. Gerçek tasarımlar taşıyıcıyı mesajın yüzlerce katına çıkarır (D sınıfı seste 300 kHz ve üstü).`,
          verify: [E32_FC(5000), 31.83, 0.01],
        },
      },
      {
        example: {
          title: 'Örnek 3: Dalgacığa iki yoldan bak',
          q: `Uygulamadaki devrede (1 kHz, D = %${fmt(D3 * 100, 0)}, R = 10 kΩ) C = 0,47 µF olsun. Dalgacığın tepe-tepe değerini önce zaman bölgesi formülüyle, sonra yalnız birinci harmonikle tahmin et.`,
          steps: [`Zaman bölgesi: ΔV ≈ ${VCC} · ${fmt(D3)} · ${fmt(1 - D3)} · 1 ms / ${fmt(E33_RC * 1000, 1)} ms ≈ ${fmt(E33_PP_T, 3)} V.`, `Birinci harmonik: (2·${VCC}/π)·sin(π · ${fmt(D3)}) ≈ ${fmt(E33_B1)} V genlik.`, `RC süzgecinin 1 kHz’deki kazancı 1/√(1 + (2π · 1000 · ${fmt(E33_RC * 1000, 1)} ms)²) ≈ ${fmt(E33_ATT, 4)}.`, `Tepe-tepe ≈ 2 · ${fmt(E33_B1)} · ${fmt(E33_ATT, 4)} ≈ ${fmt(E33_PP_F, 3)} V.`],
          result: `İki tahmin ${fmt(E33_PP_F)}…${fmt(E33_PP_T)} V aralığında; simülatörde ölçülen ≈ ${fmt(E33_PP_SIM)} V arada kalıyor. Zaman formülü sabit akım varsayımıyla biraz fazla, tek harmonik ise üst harmonikleri unuttuğu için biraz az verir.`,
          verify: [E33_PP_T, 0.1995, 0.01],
        },
      },
      { h: 'Sık hatalar ve simülatörle fark' },
      { box: 'mistake', text: 'Mesajın üçgenin sınırlarını aşması: D %0 ya da %100’de kırpılır (aşırı modülasyon) ve geri kazanılan dalganın tepeleri düzleşir. Simülatörde mesaj 2,5 V genlikle verilince süzgeç çıkışı yaklaşık 0 V ve 4,9 V’ta düzleşir.' },
      { box: 'mistake', text: 'Mesaj ve taşıyıcı jeneratörlerini karşılaştırıcının yanlış girişlerine bağlamak. Mesaj (+) girişe gidince mesaj büyüdükçe darbe genişler; yer değiştirirsen D = 1 − D olur ve çıkış ters döner.' },
      { box: 'tip', text: 'Simülatör, Arduino’nun `analogWrite` çıkışını anahtarlanan bir dalga olarak değil **ortalamasıyla** çözer; darbeleri görmek için bu derste PWM gerçek bir karşılaştırıcıyla üretiliyor. PAM ve PPM için hazır bir modülatör yoktur; onlar yalnız teoride kalır.' },
      { list: [`MCP6002 raydan raya bir op-amp’tır; simülatörde çıkışı ölçülen değerlerle ≈ ${fmt(PWM_LO, 2)} V ile ${fmt(PWM_HI)} V arasında salınır, bu yüzden ortalama D·5 V’tan biraz sapar.`, 'Op-amp modeli anlıktır: yükselme hızı (slew rate) ve yayılma gecikmesi modellenmez. Gerçek MCP6002 karşılaştırıcı olarak yavaştır; çok dar darbelerde (D’nin %0 ya da %100’e yakın olduğu yerlerde) kenarlar yuvarlanır ve doğrusallık bozulur.', 'Taşıyıcı jeneratörü en çok 5 kHz üretir ve 50 Ω çıkış dirençlidir; op-amp girişleri akım çekmediği için bu direnç burada etkisizdir.'] },
      { recap: ['PAM genliği, PWM genişliği, PPM konumu değiştirir; PCM örnekleri sayıya çevirir.', 'Üçgen + karşılaştırıcı: D = (v_m − V_alt)/(V_üst − V_alt); doğrusallık üçgenin doğrusallığından gelir.', 'Demodülasyon bir alçak geçirendir: ⟨v⟩ = D·V_CC, kazanç V_CC/(V_üst − V_alt).', 'Dalgacık ≈ V_CC·D(1 − D)·T/RC; en kötü D = 0,5’te V_CC·T/(4RC).', 'f_m ≪ f_köşe ≪ f_taşıyıcı; tek RC yetmezse taşıyıcı yükseltilir ya da süzgeç derecesi artırılır.'] },
      {
        check: [
          { q: 'Üçgen yerine testere dişi (yükselip birden düşen) taşıyıcı kullanılsa D formülü değişir mi? Ne değişir?', a: 'D formülü aynı kalır, çünkü testere de doğrusaldır. Fark: darbenin bir kenarı her periyotta sabit anda olur (tek kenar modülasyonu); üçgende iki kenar simetrik hareket eder.' },
          { q: 'D = 0,1 ve D = 0,9’da dalgacık neden aynıdır?', a: 'Formül D(1 − D) içerir ve bu çarpım iki değerde de 0,09’dur: kısa HIGH ile kısa LOW, kondansatöre aynı yük salınımını yaptırır.' },
          { q: 'Mesajın tepe-tepe değeri sabitken taşıyıcı frekansını iki katına çıkarırsan RC ne olabilir?', a: 'Dalgacık T/RC ile orantılı: aynı dalgacık için RC yarıya inebilir. Köşe frekansı iki kat yükselir, mesaj bandına daha çok yer kalır.' },
          { q: 'Karşılaştırıcı çıkışının HIGH seviyesi 5 V yerine 4,5 V olsa geri kazanılan mesaj ne olur?', a: 'Kazanç V_HIGH/(V_üst − V_alt) olduğundan mesaj %10 küçülür ama biçimi bozulmaz: bilgi darbe genişliğindedir, genlik yalnız ölçeği belirler.' },
        ],
      },
    ],
    setup() {
      const L = lab();
      const ps = L.add('dcsupply', { voltage: VCC }, -16, 0, 1);
      const tri = L.add('funcgen', { waveform: 'triangle', freq: 1000, amplitude: TRI_PP / 2, offset: TRI_LO + TRI_PP / 2 }, -10, -7, 1);
      const msg = L.add('funcgen', { waveform: 'sine', freq: 5, amplitude: 0, offset: VM3 }, -10, 7, 1);
      const u = L.add('mcp6002', {}, -2, 0);
      const r = L.add('resistor', { resistance: 10000 }, 4, -4);
      const c = L.add('capacitor', { capacitance: 0.22, kind: 'film' }, 8, 0, 1);
      const sc = L.add('scope', { timeDiv: 0.02, vDiv1: 2, vDiv2: 1 }, 6, 9);
      ps.label = '5 V';
      tri.label = 'Taşıyıcı (üçgen)';
      msg.label = 'Mesaj';
      u.label = 'Karşılaştırıcı';
      r.label = 'R';
      c.label = 'C';
      const G = L.T(ps, '−');
      L.wire(L.T(u, 'VCC'), L.T(ps, '+'), 'red');
      L.wire(L.T(u, 'GND'), G, 'black');
      L.wire(L.T(tri, 'Çıkış'), L.T(u, 'IN1−'), 'orange');
      L.wire(L.T(tri, 'GND'), G, 'black');
      L.wire(L.T(msg, 'Çıkış'), L.T(u, 'IN1+'), 'green');
      L.wire(L.T(msg, 'GND'), G, 'black');
      L.wire(L.T(u, 'OUT1'), L.T(r, 0), 'yellow');
      L.wire(L.T(r, 1), L.T(c, 0), 'blue');
      L.wire(L.T(c, 1), G, 'black');
      L.wire(L.T(sc, 'CH1'), L.T(u, 'OUT1'), 'yellow');
      L.wire(L.T(sc, 'CH2'), L.T(c, 0), 'blue');
      L.wire(L.T(sc, 'GND'), G, 'black');
      L.note('Modülatör: mesaj (+) ile üçgen (−) karşılaştırılır · Demodülatör: R–C alçak geçiren', 0, -12);
      return L.c;
    },
    setupText: `**Üçgen taşıyıcı** 1 kHz, ${fmt(TRI_LO, 1)}…${fmt(TRI_LO + TRI_PP, 1)} V; **mesaj** şimdilik sabit ${fmt(VM3, 1)} V (genliği 0 olan jeneratörün DC kayması). Raydan raya op-amp karşılaştırıcı olarak çalışıyor: çıkışı (CH1) 0/5 V PWM. **R = 10 kΩ, C = 0,22 µF** süzgecinin çıkışı CH2’de.`,
    steps: [
      { kind: 'calc', text: `Mesaj ${fmt(VM3, 1)} V, üçgen ${fmt(TRI_LO, 1)}…${fmt(TRI_LO + TRI_PP, 1)} V. Doluluk oranı D yüzde kaç?`, unit: '%', answer: D3 * 100, tol: 0.03, why: `D = (${fmt(VM3, 1)} − ${fmt(TRI_LO, 1)}) / ${TRI_PP} = ${fmt(D3)} → %${D3 * 100}. CH1’de darbe 0,25 ms, periyot 1 ms.` },
      { kind: 'calc', text: 'Süzgeç çıkışının ortalaması ⟨v⟩ = D·V_CC kaç volt?', unit: 'V', answer: D3 * VCC, tol: 0.03, why: `${fmt(D3)} · ${VCC} = ${fmt(D3 * VCC)} V.` },
      { kind: 'measure', text: 'CH2’nin **ortalama** değerini ölç (dalgacığın ortası).', unit: 'V', answer: (x) => scopeWin(x, first(x, 'scope'), 2, 0.2)?.avg ?? 0, tol: 0.04, abs: 0.03, why: `≈ ${fmt(D3 * VCC)} V: alçak geçiren, darbe dizisinin ortalamasını alır. Üzerindeki ~0,4 V’luk 1 kHz dalgacık süzgecin yeterince dar olmadığını gösteriyor.` },
      { text: 'Mesaj jeneratörünün **DC kaymasını** değiştirerek süzgeç çıkışının ortalamasını **3,0 V ± 0,1 V** yap (genlik 0 kalsın).', hint: 'D = 3,0 / 5 = 0,6 → v_m = 0,5 + 0,6·4 = 2,9 V.', check: (x) => { const a = scopeWin(x, first(x, 'scope'), 2, 0.2)?.avg ?? 0; return Math.abs(a - 3) <= 0.1 && P(x, 'Mesaj').amplitude <= 0.05; }, why: 'Modülatör + süzgeç doğrusal bir “gerilim aktarıcı”dır: v_çıkış = 1,25·(v_m − 0,5). Bilgi darbe genişliğinde taşındı ve ortalama alınarak geri kazanıldı.' },
      { text: 'Şimdi gerçek bir mesaj gönder: mesaj jeneratörünü **5 Hz sinüs, genlik 1 V, DC kayma 2,5 V** yap.', hint: 'Mesaj 1,5…3,5 V arasında salınır; üçgenin sınırları (0,5…4,5 V) içinde kalır.', check: (x) => { const m = P(x, 'Mesaj'); const a = scopeFit(x, first(x, 'scope'), 2, m.freq)?.amp ?? 0; return m.waveform === 'sine' && Math.abs(m.amplitude - 1) <= 0.1 && Math.abs(m.offset - 2.5) <= 0.1 && Math.abs(m.freq - 5) <= 1 && a >= 1; }, why: 'CH1’de darbeler periyodik olarak genişleyip daralıyor; CH2’de 5 Hz’lik sinüs yeniden ortaya çıkıyor.' },
      { kind: 'measure', text: 'CH2’de geri kazanılan 5 Hz sinüsün **genliğini** ölç (tepe; 1 kHz dalgacığı sayma).', unit: 'V', answer: (x) => scopeFit(x, first(x, 'scope'), 2, P(x, 'Mesaj').freq)?.amp ?? 0, tol: 0.08, abs: 0.05, why: `Eğim ${fmt(KPWM)} V/V → 1 V’luk mesaj için ≈ ${fmt(KPWM * 0.99)} V (çıkış 0…5 V’a tam ulaşamadığı ve prob yükü yüzünden biraz az). Mesaj genliğe değil darbe genişliğine yazıldığı için karşılaştırıcı çıkışındaki genlik hataları onu bozmaz.` },
      { text: 'Dalgacık hâlâ büyük. Yalnızca **C**’yi değiştir: dalgacık **≤ 0,2 V** olsun ama köşe frekansı **10 Hz’in altına inmesin**.', hint: 'ΔV ≈ 5·0,25·1 ms / RC ≤ 0,2 V → RC ≥ 6,25 ms; f_köşe ≥ 10 Hz → RC ≤ 15,9 ms. R = 10 kΩ → C ≈ 1 µF.', check: (x) => { const rc = P(x, 'R').resistance * P(x, 'C').capacitance * 1e-6; return rc >= 0.00625 && rc <= 0.0159 && P(x, 'Mesaj').amplitude >= 0.9; }, why: 'f_köşe ≈ 16 Hz: taşıyıcı (1 kHz) 60 kat bastırılır, 5 Hz mesaj neredeyse zayıflamaz. Taşıyıcı ile mesaj frekansı arasındaki bu boşluk, örnekleme teoreminin gerektirdiği “koruma bandı”dır.' },
    ],
    quiz: [
      { q: '0/12 V, %30 doluluk oranlı PWM’in ortalaması?', options: ['3,6 V', '4 V', '8,4 V', '12 V'], answer: 0, explain: 'D·V = 0,3 · 12 = 3,6 V.' },
      { q: 'Mesajın en yüksek frekansı 3 kHz ise PWM taşıyıcısı kuramsal olarak en az?', options: ['1,5 kHz', '3 kHz', '6 kHz', '30 Hz'], answer: 2, explain: 'Her periyot bir örnektir: f_taşıyıcı > 2·f_m (uygulamada çok daha fazlası).' },
      { q: 'PWM’de bilgi neden genlik gürültüsüne PAM’den daha dayanıklıdır?', options: ['Daha yüksek gerilim kullanır', 'Bilgi kenarların zamanlamasındadır; genlik sınırlanıp yeniden üretilebilir', 'Bant genişliği daha dardır', 'Taşıyıcı sinüstür'], answer: 1, explain: 'Alıcı darbeyi karşılaştırıcıyla temizleyebilir; genlik bozulması bilgiye dokunmaz.' },
      { q: 'Alçak geçirenin RC’si gereğinden büyük seçilirse?', options: ['Dalgacık artar', 'Mesajın kendisi de zayıflar ve gecikir', 'Doluluk oranı değişir', 'Taşıyıcı frekansı düşer'], answer: 1, explain: 'Köşe frekansı mesaj bandının içine iner.' },
    ],
    summary: ['PAM genliği, PWM genişliği, PPM konumu değiştirir; PCM örnekleri kodlar.', 'Üçgen + karşılaştırıcı: D = (v_m − V_alt)/(V_üst − V_alt).', 'Demodülasyon alçak geçirendir: ⟨v⟩ = D·V_CC.', 'f_m ≪ f_köşe ≪ f_taşıyıcı; dalgacık ≈ V·D(1 − D)·T/RC.'],
  },

  // ------------------------------------------------------------------ 32.4
  {
    id: 'l32-fsk',
    level: 32,
    title: '32.4 Sayısal modülasyon: OOK ve FSK',
    tagline: 'Bitleri iki frekansla gönder, süzgeçle geri al',
    duration: '45 dk',
    parts: ['Sinyal jeneratörü × 3 (mark, space, veri)', 'CD4011 (4 NAND: veri seçici)', 'Bobin + kondansatör (tank)', 'Diyot (1N4148), R_e, C_e', 'LM393 karşılaştırıcı', 'Osiloskop × 2'],
    goals: ['ASK/OOK, FSK ve PSK’yi tanımak', 'Eşevresiz (zarf dedektörlü) FSK alıcısının katlarını izlemek', 'Zarf süzgecinin bit kenarlarına eklediği gecikmeyi hesaplayıp ölçmek', 'Bit hızı ile süzgeç zaman sabiti ve bant genişliği arasındaki ilişkiyi kurmak'],
    theory: [
      { h: 'Neden sayısal modülasyon?' },
      { p: 'Garaj kapısı kumandası, kablosuz hava istasyonu, eski telefon modemleri ve uzay sondaları bitleri bir taşıyıcıya bindirir. Kablo üzerinden doğrudan 0/5 V göndermek kısa mesafede çalışır; ama tel bir kanal süzgeci gibi davranır, hava ise yalnız yüksek frekansı taşır. Bitleri bir taşıyıcının genliğine, frekansına ya da fazına yazmak, analog modülasyonun mesajı “iki seviyeli” olan özel hâlidir.' },
      { h: 'Bitleri taşıyıcıya bindirmek' },
      { table: { head: ['Yöntem', '1 biti', '0 biti', 'Yaklaşık bant genişliği'], rows: [['OOK (ASK)', 'Taşıyıcı var', 'Taşıyıcı yok', '≈ 2·R_b'], ['FSK', 'f_mark', 'f_space', '≈ |f_mark − f_space| + 2·R_b'], ['BPSK', 'Faz 0°', 'Faz 180°', '≈ 2·R_b (eşevreli alıcı gerekir)']] } },
      { fig: fskPlot, caption: 'Aynı veri için FSK ve OOK dalgaları. FSK, birbirini tamamlayan iki OOK dalgasının toplamıdır.' },
      { p: '**Bant genişlikleri nereden gelir?** OOK, taşıyıcının T_b süreli dikdörtgen bir darbeyle çarpılmasıdır. T_b süreli bir darbenin spektrumu sinc biçimlidir ve ilk sıfırları ±1/T_b = ±R_b’dedir. Çarpma (32.1’deki gibi) bu spektrumu f_c’nin iki yanına taşır: ana lob f_c − R_b’den f_c + R_b’ye uzanır, yani ≈ 2·R_b. FSK iki OOK dalgasının toplamıdır; biri f_space, öteki f_mark çevresinde. İki ana lobu birlikte kapsamak için |Δf| + 2·R_b gerekir. Hızlı bit, dar darbe, geniş spektrum: bu ters orantı bütün sayısal haberleşmenin temelidir.' },
      { p: 'Bu devrede dört NAND kapısı bir **veri seçici** oluşturur: veri 1 iken **mark** jeneratörünün, 0 iken **space** jeneratörünün kare dalgası hatta çıkar. Yalnızca mark kolu bırakılırsa OOK elde edilir; alıcı zaten yalnız mark frekansını dinlediği için ikisini aynı biçimde çözer.' },
      { formula: 'J = (veri·mark)̅     K = veri̅     L = (K·space)̅     çıkış = (J·L)̅ = veri·mark + veri̅·space', where: 'Son eşitlik De Morgan’dan: (J·L)̅ = J̅ + L̅. Bu, 2’den 1’e çoklayıcının (MUX) yalnız NAND ile yazılmış hâlidir; veri seçme girişi gibi davranır.' },
      { h: 'Eşevresiz alıcı' },
      { fig: rxSketch, caption: 'Eşevresiz FSK/OOK zinciri: tank frekansı genliğe, zarf dedektörü genliği seviyeye, karar devresi seviyeyi bite çevirir.' },
      { p: `**1) Bant geçiren:** R_s = 10 kΩ üzerinden sürülen paralel LC tankı (L = 100 mH, C_t = 100 nF) yalnız f₀ çevresini geçirir; kare dalganın harmoniklerini de atar. **2) Zarf dedektörü:** diyot + R_e‖C_e, tank gerilimini “mark var/yok” seviyesine çevirir. **3) Karar devresi:** karşılaştırıcı zarfı bir eşikle karşılaştırıp temiz 0/5 V bit üretir. Eşikte küçük bir histerezis vardır (V_TH ≈ ${fmt(VTH4)} V, V_TL ≈ ${fmt(VTL4)} V; ayrıntısı 32.5’te); LM393’ün ikinci yarısı çıkışı eviriyor.` },
      { p: `Paralel tank, seri RLC’nin “ikizidir”: rezonansta empedansı en büyüktür, bu yüzden R_s ile oluşturduğu bölücü en az zayıflatmayı o frekansta yapar. Yüklü kalite faktörü Q = R_s / √(L/C) = ${RS4 / 1000} kΩ / ${fmt(Math.sqrt(LT4 / CT4), 0)} Ω = ${fmt(Q4, 0)} ve normalize yanıt 32.2’deki |H| formülüyle aynıdır. Kare dalga 0/5 V olduğu için tankın gördüğü temel bileşen (4/π)·2,5 ≈ ${fmt(SQ1)} V genliklidir; diyot ve R_e yükü yüzünden simülatörde tank tepesi ≈ ${fmt(TANK_MARK)} V’ta kalır. Space 900 Hz’de ise tank yalnız ≈ ${fmt(TANK_SP900)} V’a çıkar.` },
      { formula: 't_gecikme ≈ τ·ln(V_H / V_TL)        τ = (R_e ‖ R_prob)·C_e', where: `Mark bittiğinde zarf V_H’den üstel olarak boşalır ve V_TL’yi geçince çıkış düşer. R_prob = 1 MΩ osiloskop girişidir: τ = (47k ‖ 1M) · 0,22 µF ≈ ${fmt(TAU4 * 1000, 2)} ms.` },
      { p: `Formülün kökü tek satırdır: v(t) = V_H·e^(−t/τ) = V_TL denklemini t için çöz. Yükselen kenarda durum farklıdır: önce tankın genliği kurulmalıdır (zaman sabiti 2Q/ω₀ = Q/(π·f₀) ≈ ${fmt(TTANK4 * 1000, 1)} ms), sonra kondansatör diyot üzerinden dolar ve zarf, son değerinin büyük bölümünü oluşturan V_TH’yi geçmelidir. Bu yüzden simülatörde yükselen kenar gecikmesi düşen kenardakinden uzundur (≈ ${fmt(RISE_SIM, 0)} ms). İki kenarın farklı gecikmesi “1” bitlerini kısaltır: buna **bit çarpıtması** denir.` },
      { h: 'Bit hızı sınırı' },
      { p: 'Zarf süzgeci taşıyıcı dalgacığını bastıracak kadar yavaş, bit kenarlarını izleyecek kadar hızlı olmalıdır: 1/f_c ≪ τ ≪ T_b. Tankın kendisi de Q/(π·f₀) kadar bir kurulma süresi ekler. Bit hızı arttıkça hem süzgeçler hızlanmalı hem de kanal bandı genişlemelidir: bant genişliği ile bit hızı aynı madalyonun iki yüzüdür.' },
      { formula: 'R_s,max = 2·B  [sembol/s]        R_b = 2·B·log₂M  [bit/s]', where: 'Nyquist: B Hz’lik gürültüsüz bir kanaldan saniyede en çok 2B sembol geçer. Her sembol M seviyeden birini taşıyorsa log₂M bit eder. M’yi sonsuz büyütmeyi gürültü engeller; o sınır Shannon’dır (32.5).' },
      { h: 'Çözümlü örnekler' },
      {
        example: {
          title: 'Örnek 1: Bell 103 modeminin bant genişliği',
          q: `Eski Bell 103 modemi bir yönde f_mark = ${E41_FM} Hz, f_space = ${E41_FS} Hz ve ${E41_RB} bit/s kullanır. Yaklaşık bant genişliği nedir? Aynı hız OOK ile gönderilseydi?`,
          steps: [`Δf = ${E41_FM} − ${E41_FS} = ${E41_FM - E41_FS} Hz.`, `FSK: Δf + 2·R_b = ${E41_FM - E41_FS} + 2·${E41_RB} = ${E41_FM - E41_FS + 2 * E41_RB} Hz.`, `OOK: 2·R_b = ${2 * E41_RB} Hz.`, `Kanal: ${E41_FS - E41_RB}…${E41_FM + E41_RB} Hz, telefon bandının (300–3400 Hz) içinde; karşı yön başka bir frekans çiftine yerleştirilir (FDM).`],
          result: `FSK ≈ ${E41_FM - E41_FS + 2 * E41_RB} Hz, OOK ≈ ${2 * E41_RB} Hz. FSK biraz daha fazla band harcar ama karar eşiği sinyal gücüne bağlı değildir: iki süzgeçten hangisi daha güçlüyse o kazanır.`,
          verify: [E41_FM - E41_FS + 2 * E41_RB, 800, 0],
        },
      },
      {
        example: {
          title: 'Örnek 2: Tank space frekansını ne kadar bastırır?',
          q: `Uygulamadaki tankta C_t = ${fmt(E42_C * 1e6, 2)} µF kullanılsaydı (L = 100 mH, R_s = 10 kΩ) mark hangi frekansta olmalıydı ve ${E42_FS} Hz’lik space kaç dB bastırılırdı?`,
          steps: [`f₀ = 1/(2π√(0,1 · ${fmt(E42_C * 1e6, 2)}·10⁻⁶)) ≈ ${fmt(E42_F0, 0)} Hz: mark buraya konur.`, `Q = R_s / √(L/C) = 10 000 / ${fmt(Math.sqrt(LT4 / E42_C), 0)} ≈ ${fmt(E42_Q, 1)}.`, `u = ${E42_FS} / ${fmt(E42_F0, 0)} = ${fmt(E42_U, 3)} → u − 1/u = ${fmt(E42_U - 1 / E42_U, 3)} → Q·(…) ≈ ${fmt(E42_Q * (E42_U - 1 / E42_U), 2)}.`, `|H| ≈ ${fmt(E42_H, 3)} → ${fmt(20 * Math.log10(E42_H), 1)} dB.`],
          result: `Mark ≈ ${fmt(E42_F0, 0)} Hz; space ≈ ${fmt(-20 * Math.log10(E42_H), 0)} dB (yaklaşık ${fmt(1 / E42_H, 0)} kat) bastırılır. Zarf eşiği bu iki genliğin arasına konursa karar güvenlidir.`,
          verify: [-20 * Math.log10(E42_H), 18.97, 0.01],
        },
      },
      {
        example: {
          title: 'Örnek 3: Daha küçük C_e ile düşen kenar',
          q: `Uygulamadaki alıcıda C_e = ${fmt(E43_CE * 1e6, 1)} µF olsaydı (R_e = 47 kΩ, prob 1 MΩ, V_H = ${fmt(VH4)} V, V_TL = ${fmt(VTL4)} V) düşen kenar gecikmesi ne olurdu? 20 bit/s’de bit süresinin yüzde kaçıdır?`,
          steps: [`R_e ‖ R_prob = ${fmt(par(RE4, SCOPE_R) / 1000, 1)} kΩ → τ = ${fmt(par(RE4, SCOPE_R) / 1000, 1)} kΩ · ${fmt(E43_CE * 1e6, 1)} µF ≈ ${fmt(E43_TAU * 1000, 2)} ms.`, `ln(${fmt(VH4)} / ${fmt(VTL4)}) ≈ ${fmt(Math.log(VH4 / VTL4), 3)}.`, `t ≈ ${fmt(E43_TAU * 1000, 2)} · ${fmt(Math.log(VH4 / VTL4), 3)} ≈ ${fmt(E43_TD * 1000)} ms.`, `T_b = 50 ms → oran ≈ %${fmt((E43_TD / 0.05) * 100, 1)}.`],
          result: `Gecikme ≈ ${fmt(E43_TD * 1000, 1)} ms. τ’yu küçültmek kenarı hızlandırır; alt sınırı taşıyıcı periyodu koyar (τ ≫ 1/f₀ ≈ ${fmt(1000 / F04, 2)} ms), yoksa zarfta taşıyıcı dalgacığı kalır.`,
          verify: [E43_TD * 1000, 2.01, 0.01],
        },
      },
      { h: 'Sık hatalar ve simülatörle fark' },
      { box: 'mistake', text: `Mark ve space frekanslarını tank bandının içine birlikte sığdırmak ya da space’in bir harmoniğini mark’a denk getirmek. Kare dalganın 3. harmoniği temel bileşenin üçte biridir: space 530 Hz yapılınca (530 × 3 ≈ f₀) simülatörde tank ≈ ${fmt(TANK_SP530, 1)} V’a, zarf ≈ ${fmt(ENV_SP530)} V’a çıkar. Bu devrede eşiğin altında kalır ama karar payı yarıdan fazla erir; daha zayıf bir mark’ta alıcı iki durumu karıştırır.` },
      { box: 'mistake', text: 'Gecikmeyi yalnız düşen kenardan hesaplayıp bit süresini ona göre seçmek. Yükselen kenarda tankın kurulma süresi de eklenir; tasarımda iki kenarın büyüğü esas alınır.' },
      { box: 'tip', text: 'Simülatörde Arduino `tone()` çıkışı gerçek bir kare dalga olarak değil ortalamasıyla çözülür; bu yüzden iki frekans sinyal jeneratörleriyle üretiliyor. PSK için gereken eşevreli (taşıyıcıyı yeniden üreten) alıcı ve FM/PLL modellenmez; yalnız teoride yer alır.' },
      { list: ['Jeneratörler en çok 5 kHz üretir; bu yüzden taşıyıcılar 1–2 kHz, bit hızı onlarca bit/s. Gerçek 433 MHz kumandalar aynı zinciri binlerce bit/s ile çalıştırır.', 'Kanal bir tel parçasıdır: zayıflama, yansıma ve gürültü yoktur. Gerçek bağlantıda zarf genliği mesafeyle değişir, bu yüzden sabit eşikli OOK alıcıları otomatik eşik ya da kazanç kontrolü kullanır.', 'CD4011 ve LM393 modelleri anlıktır; kapı ve karşılaştırıcı yayılma gecikmeleri (gerçekte yüzlerce ns) modellenmez. Burada ms düzeyindeki süzgeç gecikmeleri baskın olduğu için fark önemsizdir.'] },
      { recap: ['OOK: taşıyıcı var/yok; FSK: iki frekans; PSK: iki faz. FSK = iki tamamlayıcı OOK.', 'Bant genişliği bit hızıyla büyür: OOK ≈ 2R_b, FSK ≈ Δf + 2R_b (dikdörtgen darbenin sinc spektrumundan).', 'Eşevresiz alıcı: bant geçiren (tank) → zarf dedektörü → histerezisli karar devresi.', 'Düşen kenar gecikmesi ≈ τ·ln(V_H/V_TL); yükselen kenara tankın kurulma süresi Q/(πf₀) eklenir.', 'Nyquist: B Hz’den en çok 2B sembol/s; çok seviyeli sembollerle R_b = 2B·log₂M.'] },
      {
        check: [
          { q: 'Bu devrede space jeneratörünün genliğini ve DC kaymasını 0 yaparsan alıcı çalışmaya devam eder mi? Neden?', a: 'Evet: space girişi LOW kalınca L = 1 olur ve çıkış veri·mark’a indirgenir. Veri 0 iken çıkış sabit kalır, tank uyarılmaz, zarf sıfırdır. Bu OOK’tur; alıcı zaten yalnız mark frekansını dinliyordu.' },
          { q: 'Tankın Q’sunu iki katına çıkarmak (R_s’yi büyütmek) space bastırmasını ve bit hızını nasıl etkiler?', a: 'Space daha çok bastırılır, ama tankın kurulma süresi Q/(πf₀) iki katına çıkar: yükselen kenar gecikir ve en yüksek bit hızı düşer. Seçicilik–hız ödünleşimi 32.2’deki seçicilik–bant ödünleşiminin aynısıdır.' },
          { q: 'B = 3 kHz’lik bir kanalda 16 seviyeli semboller kullanılırsa Nyquist sınırı kaç bit/s olur?', a: '2 · 3000 · log₂16 = 24 000 bit/s. Bu seviyeleri ayırt edebilmek için yeterli SNR gerekir; Shannon sınırı onu söyler.' },
          { q: 'Karar devresinde histerezis olmasaydı zarftaki taşıyıcı dalgacığı ne yapardı?', a: 'Zarf eşiğin yakınından geçerken dalgacık onu eşiğin iki yanına birkaç kez taşır; her kenarda çıkışta kısa darbe salvoları oluşur. Histerezis bunu önler (32.5).' },
        ],
      },
    ],
    setup() {
      const L = lab();
      const ps = L.add('dcsupply', { voltage: VCC }, -22, 0, 1);
      const sq = (f, z) => L.add('funcgen', { waveform: 'square', freq: f, amplitude: 2.5, offset: 2.5, duty: 50 }, -16, z, 1);
      const gm = sq(1200, -8);
      const gs = sq(900, 0);
      const gd = sq(10, 8);
      const u = L.add('cd4011', {}, -8, 0);
      const rs = L.add('resistor', { resistance: 10000 }, -3, -5);
      const l = L.add('inductor', { inductance: 100, resistance: 1 }, 0, 0, 1);
      const ct = L.add('capacitor', { capacitance: 0.1, kind: 'film' }, 3, 0, 1);
      const d = L.add('diode', { model: '1N4148' }, 6, -5);
      const re = L.add('resistor', { resistance: RE4 }, 9, 0, 1);
      const ce = L.add('capacitor', { capacitance: 0.22, kind: 'film' }, 12, 0, 1);
      const cmp = L.add('lm393', {}, 18, 0);
      const ra = L.add('resistor', { resistance: 33000 }, 15, -7, 1);
      const rb = L.add('resistor', { resistance: 10000 }, 15, 6, 1);
      const rf = L.add('resistor', { resistance: 100000 }, 18, -5);
      const rp1 = L.add('resistor', { resistance: 4700 }, 21, -7, 1);
      const rp2 = L.add('resistor', { resistance: 4700 }, 24, -7, 1);
      const s1 = L.add('scope', { timeDiv: 0.02, vDiv1: 2, vDiv2: 2 }, -4, 12);
      const s2 = L.add('scope', { timeDiv: 0.02, vDiv1: 1, vDiv2: 1 }, 10, 12);
      ps.label = '5 V';
      gm.label = 'Mark';
      gs.label = 'Space';
      gd.label = 'Veri';
      u.label = 'Veri seçici';
      rs.label = 'R_s';
      l.label = 'L';
      ct.label = 'C_t';
      d.label = 'D';
      re.label = 'R_e';
      ce.label = 'C_e';
      cmp.label = 'Karar devresi';
      rf.label = 'R_h';
      s1.label = 'Veri / Çıkış';
      s2.label = 'Tank / Zarf';
      const G = L.T(ps, '−');
      const V = L.T(ps, '+');
      for (const g of [gm, gs, gd]) L.wire(L.T(g, 'GND'), G, 'black');
      L.wire(L.T(u, 'VDD'), V, 'red');
      L.wire(L.T(u, 'VSS'), G, 'black');
      // J = NAND(veri, mark) · K = NOT veri · L = NAND(K, space) · M = NAND(J, L)
      L.wire(L.T(gd, 'Çıkış'), L.T(u, 'A'), 'green');
      L.wire(L.T(gm, 'Çıkış'), L.T(u, 'B'), 'orange');
      L.wire(L.T(gd, 'Çıkış'), L.T(u, 'C'), 'green');
      L.wire(L.T(gd, 'Çıkış'), L.T(u, 'D'), 'green');
      L.wire(L.T(u, 'K'), L.T(u, 'E'), 'white');
      L.wire(L.T(gs, 'Çıkış'), L.T(u, 'F'), 'orange');
      L.wire(L.T(u, 'J'), L.T(u, 'G'), 'white');
      L.wire(L.T(u, 'L'), L.T(u, 'H'), 'white');
      L.wire(L.T(u, 'M'), L.T(rs, 0), 'yellow');
      L.wire(L.T(rs, 1), L.T(l, 0), 'yellow');
      L.wire(L.T(rs, 1), L.T(ct, 0), 'yellow');
      L.wire(L.T(l, 1), G, 'black');
      L.wire(L.T(ct, 1), G, 'black');
      L.wire(L.T(rs, 1), L.T(d, 0), 'yellow');
      L.wire(L.T(d, 1), L.T(re, 0), 'blue');
      L.wire(L.T(d, 1), L.T(ce, 0), 'blue');
      L.wire(L.T(re, 1), G, 'black');
      L.wire(L.T(ce, 1), G, 'black');
      L.wire(L.T(cmp, 'VCC'), V, 'red');
      L.wire(L.T(cmp, 'GND'), G, 'black');
      L.wire(L.T(d, 1), L.T(cmp, 'IN1−'), 'blue');
      L.wire(L.T(ra, 0), V, 'red');
      L.wire(L.T(ra, 1), L.T(rb, 0), 'orange');
      L.wire(L.T(rb, 1), G, 'black');
      L.wire(L.T(ra, 1), L.T(cmp, 'IN1+'), 'orange');
      L.wire(L.T(rf, 0), L.T(cmp, 'IN1+'), 'orange');
      L.wire(L.T(rf, 1), L.T(cmp, 'OUT1'), 'white');
      L.wire(L.T(rp1, 0), V, 'red');
      L.wire(L.T(rp1, 1), L.T(cmp, 'OUT1'), 'white');
      L.wire(L.T(cmp, 'IN2−'), L.T(cmp, 'OUT1'), 'white');
      L.wire(L.T(cmp, 'IN2+'), L.T(cmp, 'IN1+'), 'orange');
      L.wire(L.T(rp2, 0), V, 'red');
      L.wire(L.T(rp2, 1), L.T(cmp, 'OUT2'), 'green');
      L.wire(L.T(s1, 'CH1'), L.T(gd, 'Çıkış'), 'yellow');
      L.wire(L.T(s1, 'CH2'), L.T(cmp, 'OUT2'), 'blue');
      L.wire(L.T(s1, 'GND'), G, 'black');
      L.wire(L.T(s2, 'CH1'), L.T(rs, 1), 'yellow');
      L.wire(L.T(s2, 'CH2'), L.T(d, 1), 'blue');
      L.wire(L.T(s2, 'GND'), G, 'black');
      L.note('VERİCİ: veri → mark / space seçici', -12, -13);
      L.note('ALICI: tank (bant geçiren) → zarf dedektörü → karar devresi', 10, -13);
      return L.c;
    },
    setupText: '**Verici:** “Veri” jeneratörü (10 Hz kare = 1010… bit dizisi) NAND’lerle **Mark** (şu an 1200 Hz) ve **Space** (900 Hz) kare dalgaları arasında seçim yapıyor. **Alıcı:** R_s + L‖C_t tankı → 1N4148 + R_e‖C_e zarf dedektörü → LM393. “Veri / Çıkış” osiloskobu gönderilen (CH1) ve alınan (CH2) bitleri, “Tank / Zarf” osiloskobu ara katları gösteriyor. Alıcı şu an hiçbir şey çözemiyor.',
    steps: [
      { kind: 'calc', text: 'Tank devresi (L = 100 mH, C_t = 100 nF) hangi frekansı geçirir (Hz)?', unit: 'Hz', answer: F04, tol: 0.02, why: `1 / (2π√(0,1 · 10⁻⁷)) ≈ ${fmt(F04, 0)} Hz. Mark 1200 Hz’de olduğu için tank gerilimi küçük kalıyor ve zarf eşiğe ulaşamıyor.` },
      { text: '**Mark** jeneratörünün frekansını tankın rezonansına ayarla; “Veri / Çıkış” osiloskobunda CH2 veriyi izlesin.', hint: `f_mark ≈ ${Math.round(F04)} Hz. Space 900 Hz’de kalsın.`, check: (x) => Math.abs(P(x, 'Space').freq - 900) < 1 && fskOk(x, 0.8), why: 'Veri 1 iken tank rezonansa girip zarfı eşiğin üstüne çıkarıyor; veri 0 iken 900 Hz bastırılıyor. Alıcı frekansı genliğe, genliği bite çevirdi.' },
      { kind: 'measure', text: '“Tank / Zarf” osiloskobunda CH2’nin (zarf) mark sırasındaki **tepe** değerini ölç.', unit: 'V', answer: (x) => scopeWin(x, scopeOf(x, 'Tank / Zarf'), 2, 0.2)?.hi ?? 0, tol: 0.06, abs: 0.08, why: `≈ ${fmt(VH4)} V: tank tepe gerilimi (≈ 2,2 V) eksi diyot düşümü. Üst eşik ${fmt(VTH4)} V’un üzerinde olduğu için çıkış HIGH olur.` },
      { kind: 'calc', text: 'Veri 10 Hz’lik kare dalga: her yarı periyot bir bit. Bit süresi T_b kaç **ms**?', unit: 'ms', answer: 50, tol: 0.02, why: 'Periyot 100 ms, iki bit içerir → T_b = 50 ms, bit hızı R_b = 20 bit/s.' },
      { kind: 'calc', text: `Mark bitince zarf ${fmt(VH4)} V’tan boşalır; çıkış ${fmt(VTL4)} V’ta düşer. τ = ${fmt(TAU4 * 1000, 2)} ms ile düşen kenardaki gecikme kaç **ms**?`, unit: 'ms', answer: TD4 * 1000, tol: 0.08, why: `t = τ·ln(V_H / V_TL) = ${fmt(TAU4 * 1000, 2)} · ln(${fmt(VH4)} / ${fmt(VTL4)}) ≈ ${fmt(TD4 * 1000, 1)} ms.` },
      { kind: 'measure', text: '“Veri / Çıkış” osiloskobunda verinin düşen kenarı ile çıkışın düşen kenarı arasındaki gecikmeyi ölç (**ms**).', unit: 'ms', answer: (x) => fallDelay(x, scopeOf(x, 'Veri / Çıkış')) * 1000, tol: 0.1, abs: 0.4, why: `≈ ${fmt(TD4 * 1000, 1)} ms: hesapla uyuşur. Yükselen kenardaki gecikme ise daha uzundur: tankın kurulması (≈ Q/(πf₀) ≈ 2 ms) ve eşiğin zarfın son değerinin ≈ %85’inde olması nedeniyle simülatörde ≈ 8–9 ms. Bu iki gecikme bitleri çarpıtır.` },
      { text: 'Bit hızını **en az 50 bit/s** yap (Veri ≥ 25 Hz) ve **C_e**’yi küçülterek alıcının bitleri yine doğru çözmesini sağla.', hint: 'T_b = 20 ms oldu; τ ≈ T_b/10 → C_e ≈ 47 nF (0,047 µF). Çok küçültürsen taşıyıcı dalgacığı eşikte titreşim yapar.', check: (x) => P(x, 'Veri').freq >= 25 && fskOk(x, 0.83), why: 'Gecikme τ ile orantılıdır; bit süresi kısaldıkça zarf süzgeci hızlanmalıdır. Alt sınırı taşıyıcı periyodu (0,63 ms) koyar: bit hızını artırmanın yolu daha yüksek taşıyıcı ve daha geniş banttır.' },
    ],
    quiz: [
      { q: 'OOK ile 1200 bit/s gönderiliyor. Yaklaşık (sıfırdan sıfıra) bant genişliği?', options: ['600 Hz', '1200 Hz', '2400 Hz', '12 kHz'], answer: 2, explain: '≈ 2·R_b = 2400 Hz.' },
      { q: 'f_mark = 1200 Hz, f_space = 2200 Hz, R_b = 300 bit/s olan FSK için yaklaşık bant genişliği?', options: ['300 Hz', '1000 Hz', '1600 Hz', '3400 Hz'], answer: 2, explain: '|Δf| + 2·R_b = 1000 + 600 = 1600 Hz.' },
      { q: 'Eşevresiz FSK alıcısında bant geçiren süzgeçten sonra gelen kat?', options: ['Karıştırıcı', 'Zarf dedektörü', 'Faz kilitlemeli döngü', 'Örnekle-tut'], answer: 1, explain: 'Süzgeç frekansı genliğe çevirir; zarf dedektörü genliği seviye yapar; karşılaştırıcı karar verir.' },
      { q: 'B = 3 kHz’lik gürültüsüz bir kanaldan ikili (2 seviyeli) işaretleşmeyle en çok kaç bit/s geçer?', options: ['1,5 kbit/s', '3 kbit/s', '6 kbit/s', 'Sınırsız'], answer: 2, explain: 'Nyquist: 2B sembol/s; ikili işaretleşmede 6 kbit/s.' },
    ],
    summary: ['OOK: taşıyıcı var/yok; FSK: iki frekans; PSK: iki faz.', 'Eşevresiz alıcı: bant geçiren → zarf dedektörü → karşılaştırıcı.', 'Zarf süzgeci: 1/f_c ≪ τ ≪ T_b; gecikme ≈ τ·ln(V_H/V_eşik).', 'Bit hızı arttıkça gereken bant genişliği artar: OOK ≈ 2R_b, FSK ≈ Δf + 2R_b.'],
  },

  // ------------------------------------------------------------------ 32.5
  {
    id: 'l32-gurultu',
    level: 32,
    title: '32.5 Gürültü, SNR, kanal kapasitesi ve hata sezme',
    tagline: 'Histerezis ve eşlik bitiyle gürültüye karşı',
    duration: '40 dk',
    parts: ['Sinyal jeneratörü × 2 (veri sinyali, girişim)', 'LM393 karşılaştırıcı', 'Dirençler', 'Multimetre', 'Osiloskop', 'Arduino Uno (eşlik biti kodu)'],
    goals: ['Sinyal–gürültü oranını dB olarak hesaplamak', 'Shannon kapasitesini ve bant genişliği–SNR takasını kullanmak', 'Karar devresine histerezis ekleyerek gürültü bağışıklığı sağlamak', 'Eşlik bitiyle tek bit hatasını sezmek ve sınırını bilmek'],
    theory: [
      { h: 'Neden önemli?' },
      { p: 'Bir modemin hızını, bir Wi-Fi bağlantısının duvarın arkasında neden yavaşladığını, uzay sondalarının neden birkaç watt’la milyarlarca kilometreden veri gönderebildiğini aynı iki sayı belirler: kanalın bant genişliği ve sinyalin gürültüye oranı. Bu derste bu oranı ölçmeyi, onunla bir kanalın taşıyabileceği en yüksek bit hızını bulmayı ve gürültünün yine de bozduğu bitlere karşı iki savunmayı (histerezis ve eşlik biti) göreceksin.' },
      { h: 'Gürültü ve SNR' },
      { p: 'Her kanal sinyale gürültü ekler: dirençlerin ısıl gürültüsü (P_n = k·T·B, bant genişliğiyle orantılı), yarı iletken gürültüsü, başka vericilerden girişim. Alıcının başarısını gürültünün mutlak değeri değil, sinyale **oranı** belirler:' },
      { formula: 'SNR = P_s / P_n = (V_s,rms / V_n,rms)²        SNR_dB = 10·log₁₀(P_s/P_n) = 20·log₁₀(V_s / V_n)', where: 'Aynı dirençte ölçülen RMS gerilimler. İki sinüs için RMS oranı tepe oranına eşittir.' },
      { p: '**Neden bir yerde 10, öbüründe 20?** Desibel tanım gereği güç oranının 10·log₁₀’udur. Güç gerilimin karesiyle orantılı olduğundan (P = V²/R) log₁₀(V²) = 2·log₁₀V olur ve gerilim oranında çarpan 20’ye çıkar. Logaritma, çarpılan kazançları ve kayıpları toplanabilir hâle getirir: 20 dB’lik bir yükselteçten sonra 6 dB’lik bir kayıp, net 14 dB demektir.' },
      { table: { head: ['dB', 'Güç oranı', 'Gerilim oranı'], rows: dbTable } },
      { formula: 'V_n,rms = √(4·k·T·R·B)', where: `Isıl (Johnson) gürültü; k = 1,38·10⁻²³ J/K. Örneğin 10 kΩ, 300 K ve 10 kHz bant için ≈ ${fmt(vTherm(1e4, 1e4) * 1e6)} µV. Gürültü B ile büyüdüğünden süzgeç bandını gereğinden geniş tutmak SNR’yi düşürür.` },
      { h: 'Shannon kapasitesi' },
      { formula: 'C = B · log₂(1 + SNR)   [bit/s]', where: 'B: bant genişliği (Hz), SNR: doğrusal güç oranı (dB değil!). Bu hızın altında, uygun kodlamayla hata olasılığı istenildiği kadar küçültülebilir; üstünde hiçbir yöntemle hatasız iletim olmaz.' },
      { p: 'Sezgisel kaynağı şudur: gürültü genliği V_n iken alıcı birbirinden yaklaşık V_n kadar ayrık seviyeleri güvenle ayırabilir; toplam genlik √(P_s + P_n) olduğundan ayırt edilebilir seviye sayısı M ≈ √(1 + SNR) olur. Nyquist’in 2B sembol/s’siyle çarpınca 2B·log₂√(1 + SNR) = B·log₂(1 + SNR) çıkar. (Bu bir türetme değil, akılda tutma yoludur; Shannon’ın ispatı olasılık kuramıyla yapılır.)' },
      { fig: snrPlot, caption: 'Hz başına kapasite. Yüksek SNR’de her 3 dB yaklaşık 1 bit/s/Hz kazandırır; bant genişliği ise kapasiteyi doğrusal artırır.' },
      { p: 'Grafikteki kesikli doğru şuradan gelir: SNR ≫ 1 iken log₂(1 + SNR) ≈ log₂SNR = SNR_dB / (10·log₁₀2) ≈ SNR_dB / 3,01. SNR ≪ 1 iken ise ln(1 + x) ≈ x olduğundan C ≈ 1,44·B·SNR: kapasite güçle doğrusal artar. İlk bölgede bant genişliği, ikinci bölgede güç daha değerlidir.' },
      { h: 'Karar devresinde histerezis' },
      { p: 'Tek eşikli bir karşılaştırıcı, sinyal eşikten geçerken üzerindeki gürültü yüzünden defalarca konum değiştirir: tek bir kenar yerine bir **darbe salvosu** çıkar. Çıkıştan + girişe pozitif geri besleme (Schmitt) iki eşik oluşturur; gürültünün tepe-tepe değeri eşikler arasındaki farktan küçük kaldıkça çıkış tek kez değişir.' },
      { fig: hystSketch, caption: 'Histerezisli karar devresinin aktarım eğrisi: giriş yükselirken V_TH’de, düşerken V_TL’de geçiş olur. Aradaki bölgede çıkış önceki durumunu korur.' },
      { p: 'Eşikleri süperpozisyonla bulabilirsin. + girişin gerilimi, girişten R_in üzerinden ve çıkıştan R_f üzerinden gelen katkıların ağırlıklı ortalamasıdır: v₊ = (v_giriş·R_f + v_çıkış·R_in) / (R_in + R_f). Geçiş, v₊ referansa (burada 2,5 V) eşit olduğunda olur. Çıkış 0 iken bunu v_giriş için çözünce V_TH = V_ref·(1 + R_in/R_f); çıkış V_CC iken V_TL = V_ref·(1 + R_in/R_f) − V_CC·R_in/R_f. Fark V_CC·R_in/R_f’dir.' },
      { formula: 'ΔV_H = V_TH − V_TL ≈ V_CC · R_in / (R_in + R_f)        koşul:  ΔV_H > V_gürültü,tepe-tepe', where: 'R_in: sinyalle + giriş arasındaki direnç, R_f: çıkıştan + girişe geri besleme. Bedeli: karar anı gecikir ve ΔV_H’den küçük sinyaller hiç algılanmaz.' },
      { p: 'Bu yaklaşık formül + düğümündeki sıçramadır ve girişe göre eşik farkı V_CC·R_in/R_f’den biraz küçüktür. R_f ≫ R_in iken ikisi neredeyse aynıdır; R_f küçüldükçe ayrılırlar. Bu derste (ve görev adımlarındaki hesapta) güvenli tarafta kalmak için yaklaşık formül kullanılır: onunla seçilen R_f gerçekte biraz daha geniş bir histerezis verir.' },
      { table: { head: ['R_f', 'V_CC·R_in/(R_in + R_f)', 'V_CC·R_in/R_f', 'Simülatörde V_TH − V_TL'], rows: HY_SIM.map(([rf, th, tl]) => [`${rf / 1000} kΩ`, `${fmt((VCC * RIN5) / (RIN5 + rf), 3)} V`, `${fmt((VCC * RIN5) / rf, 3)} V`, `${fmt(th, 2)} − ${fmt(tl, 3)} = ${fmt(th - tl, 3)} V`]) } },
      { h: 'Hata sezme: eşlik biti' },
      { p: 'Gürültü yine de bir biti çevirebilir. Gönderici veriye, 1’lerin toplam sayısını çift yapan bir **eşlik biti** ekler; alıcı sayıyı yeniden hesaplar. Tek sayıda bit hatası yakalanır, **çift sayıda hata gözden kaçar** ve hatanın yeri bilinmez. Daha güçlü kodlar (CRC, Hamming) daha çok artıklıkla daha fazlasını sezer ya da düzeltir: Shannon’ın vaat ettiği “kodlamayla hatasız iletim”in ilk adımıdır.' },
      { code: 'byte eslik(byte b) {            // XOR zinciri: her 1 sonucu ceviri\n  byte p = 0;\n  for (int i = 0; i < 8; i++)\n    p ^= (b >> i) & 1;            // i. biti en sağa kaydir, maskele\n  return p;                       // 1\'ler tekse 1, ciftse 0\n}' },
      { p: 'XOR’un toplama mod 2 olması burada iş görür: her 1 biti p’yi çevirir, 0’lar dokunmaz. İki bit birden çevrilirse p iki kez çevrilir ve başa döner; eşliğin çift hatayı görememesinin cebirsel nedeni budur.' },
      { h: 'Çözümlü örnekler' },
      {
        example: {
          title: 'Örnek 1: Ölçümden SNR’ye',
          q: `Bir yükselteç çıkışında sinyal ${fmt(E51_VS, 1)} V RMS, sinyal kapalıyken ölçülen gürültü ${fmt(E51_VN * 1000, 0)} mV RMS. SNR’yi dB ve güç oranı olarak bul. Sinyal yarıya düşerse SNR kaç dB olur?`,
          steps: [`Gerilim oranı ${fmt(E51_VS, 1)} / ${fmt(E51_VN, 3)} = ${fmt(E51_VS / E51_VN, 0)}.`, `SNR_dB = 20·log₁₀(${fmt(E51_VS / E51_VN, 0)}) ≈ ${fmt(E51_DB, 1)} dB.`, `Güç oranı = ${fmt(E51_VS / E51_VN, 0)}² = ${fmt((E51_VS / E51_VN) ** 2, 0)}.`, `Gerilim yarıya inince 20·log₁₀(0,5) ≈ −6 dB: ${fmt(E51_DB - 20 * Math.log10(2), 1)} dB.`],
          result: `SNR ≈ ${fmt(E51_DB, 1)} dB (güç oranı ${fmt((E51_VS / E51_VN) ** 2, 0)}); sinyal yarıya inince ≈ ${fmt(E51_DB - 20 * Math.log10(2), 1)} dB. dB’de çarpanlar çıkarmaya dönüşür.`,
          verify: [E51_DB, 30.1, 0.005],
        },
      },
      {
        example: {
          title: 'Örnek 2: Band mı, güç mü?',
          q: `Bir kablosuz kanal B = ${E52_B / 1e6} MHz ve SNR = ${E52_DB} dB. Shannon kapasitesi nedir? ${E52_TARGET / 1e6} Mbit/s için aynı bantta SNR kaç dB olmalı; bunun yerine bant iki katına çıkarılsa ne olur?`,
          steps: [`${E52_DB} dB → SNR = 10^(${E52_DB}/10) ≈ ${fmt(10 ** (E52_DB / 10), 1)}.`, `C = ${E52_B / 1e6}·10⁶ · log₂(${fmt(1 + 10 ** (E52_DB / 10), 1)}) ≈ ${E52_B / 1e6}·10⁶ · ${fmt(Math.log2(1 + 10 ** (E52_DB / 10)), 2)} ≈ ${fmt(E52_C / 1e6, 0)} Mbit/s.`, `${E52_TARGET / 1e6} Mbit/s için log₂(1 + SNR) = ${E52_TARGET / E52_B} → SNR = 2^${E52_TARGET / E52_B} − 1 = ${2 ** (E52_TARGET / E52_B) - 1} → ≈ ${fmt(E52_NEED_DB, 1)} dB.`, `Bant 40 MHz, SNR ${E52_DB} dB: C ≈ ${fmt((2 * E52_C) / 1e6, 0)} Mbit/s (bant genişliği doğrusal etki eder).`],
          result: `Kapasite ≈ ${fmt(E52_C / 1e6, 0)} Mbit/s. Hedef için SNR’yi ≈ ${fmt(E52_NEED_DB - E52_DB, 0)} dB artırmak (gücü ≈ ${fmt(10 ** ((E52_NEED_DB - E52_DB) / 10), 0)} kat) ya da bantı iki katına çıkarmak gerekir; Wi-Fi’nin hızlanmak için kanalları birleştirmesi bu yüzdendir.`,
          verify: [E52_C / 1e6, 166.2, 0.005],
        },
      },
      {
        example: {
          title: 'Örnek 3: Eşlik biti neyi kaçırır?',
          q: `8 veri + 1 eşlik bitlik çerçevelerde her bit birbirinden bağımsız olarak p = ${sci(E53_P, 0)} olasılıkla bozuluyor. Bir çerçevede tam bir hata (sezilir) ve tam iki hata (sezilmez) olasılıkları nedir?`,
          steps: [`Tam bir hata: n·p·(1 − p)^(n−1) = ${E53_N} · ${sci(E53_P, 0)} · ${fmt((1 - E53_P) ** (E53_N - 1), 4)} ≈ ${sci(E53_P1)}.`, `Tam iki hata: C(${E53_N}, 2)·p²·(1 − p)^(n−2) = ${(E53_N * (E53_N - 1)) / 2} · ${sci(E53_P ** 2, 0)} · ${fmt((1 - E53_P) ** (E53_N - 2), 4)} ≈ ${sci(E53_P2)}.`, `Oran: sezilemeyen çift hata, tek hatadan ≈ ${fmt(E53_P1 / E53_P2, 0)} kat daha seyrek.`],
          result: `Tek hata ≈ ${sci(E53_P1)}, sezilmeyen çift hata ≈ ${sci(E53_P2)}. p küçükken eşlik biti hataların büyük çoğunluğunu yakalar; p büyüdükçe (ya da hatalar patlama hâlinde geldikçe) yetersiz kalır ve CRC gerekir.`,
          verify: [E53_P2, 3.57e-5, 0.01],
        },
      },
      { h: 'Sık hatalar ve simülatörle fark' },
      { box: 'mistake', text: 'Shannon formülüne dB değerini doğrudan yazmak. 30 dB → SNR = 10³; log₂(1 + 30) değil log₂(1 + 1000) alınır.' },
      { box: 'mistake', text: 'Gürültüyü tepe değeriyle, sinyali RMS ile (ya da tersi) karşılaştırmak. SNR’de iki taraf aynı ölçüyle alınmalıdır; multimetrenin AC kademesi RMS gösterir.' },
      { box: 'mistake', text: 'Histerezisi “ne kadar çok o kadar iyi” sanmak. ΔV_H sinyalin kendi salınımına yaklaşınca çıkış hiç değişmez; ayrıca geniş histerezis karar anını kaydırır ve bit kenarlarını geciktirir.' },
      { box: 'tip', text: 'Simülatörde rastgele gürültü kaynağı yoktur. Bu derste “gürültü” yerine veri sinyaline seri bağlı 430 Hz’lik küçük bir sinüs (belirli bir girişim) kullanılıyor; SNR tanımı ve histerezisin etkisi aynen geçerlidir ama bit hata oranı (BER) gibi istatistiksel büyüklükler ölçülemez.' },
      { list: ['Dirençlerin ısıl gürültüsü modellenmez: simülatördeki 10 kΩ tamamen sessizdir.', 'Jeneratörler 50 Ω çıkış dirençlidir ve en çok 5 kHz üretir. R_in = 10 kΩ’a eklenen 2 × 50 Ω eşikleri yüzde birin altında kaydırır.', 'LM393 açık kollektörlüdür; HIGH seviyesini 1 kΩ pull-up verir ve R_f bu düğümü biraz yükler. Model anlıktır: yayılma gecikmesi yoktur.'] },
      { recap: ['SNR_dB = 10·log(P_s/P_n) = 20·log(V_s/V_n); dB çarpımları toplamaya çevirir.', 'Isıl gürültü √(4kTRB): bant genişledikçe gürültü de büyür.', 'Shannon: C = B·log₂(1 + SNR), SNR doğrusal. Yüksek SNR’de 3 dB ≈ 1 bit/s/Hz; düşük SNR’de C ≈ 1,44·B·SNR.', 'Schmitt eşikleri süperpozisyondan: giriş tarafında ΔV = V_CC·R_in/R_f; yaklaşık V_CC·R_in/(R_in + R_f) güvenli taraftadır. Koşul ΔV_H > gürültü tepe-tepe.', 'Eşlik biti tek sayıda bit hatasını sezer; çift hataları kaçırır, düzeltme yapmaz.'] },
      {
        check: [
          { q: 'Bir kanalın SNR’si 3 dB artırılırsa yüksek SNR bölgesinde kapasite ne kadar değişir? B iki katına çıkarılırsa?', a: '3 dB güç oranını ikiye katlar: log₂ yaklaşık 1 artar, yani Hz başına ≈ 1 bit/s. B’yi ikiye katlamak (aynı SNR’de) kapasiteyi doğrudan iki katına çıkarır; ama gerçekte gürültü de B ile büyüdüğünden SNR biraz düşer.' },
          { q: 'R_in = 10 kΩ, R_f = 150 kΩ, V_CC = 5 V, referans 2,5 V. Girişe göre V_TH ve V_TL kaçtır?', a: `V_TH = 2,5·(1 + 10/150) ≈ ${fmt(2.5 * (1 + 1 / 15))} V; V_TL = V_TH − 5·10/150 ≈ ${fmt(2.5 * (1 + 1 / 15) - 5 / 15)} V. Fark ≈ ${fmt(5 / 15)} V; yaklaşık formül ${fmt(50 / 160, 3)} V verirdi.` },
          { q: 'Gürültü tepe-tepe değeri 0,3 V iken R_f = 220 kΩ yeterli olur mu?', a: 'Hayır: girişe göre histerezis yalnız ≈ 0,23 V, gürültünün tepe-tepe değerinden küçük. Eşik geçişlerinde yine fazladan darbe çıkabilir.' },
          { q: '0xA5 baytının çift eşlik biti nedir? Kanalda 0x81 maskesiyle iki bit çevrilirse alıcı ne der?', a: '1010 0101’de dört tane 1 var: eşlik biti 0. 0x81 iki biti çevirir, 1’lerin sayısı yine çift kalır: alıcı “Hata yok” der, hata gözden kaçar.' },
        ],
      },
    ],
    setup() {
      const L = lab();
      const ps = L.add('dcsupply', { voltage: VCC }, -18, 0, 1);
      const gs = L.add('funcgen', { waveform: 'sine', freq: 50, amplitude: AS5, offset: 2.5 }, -12, 5, 1);
      const gn = L.add('funcgen', { waveform: 'sine', freq: 430, amplitude: AN5, offset: 0 }, -12, -4, 1);
      const rin = L.add('resistor', { resistance: RIN5 }, -6, -8);
      const cmp = L.add('lm393', {}, 0, 0);
      const ra = L.add('resistor', { resistance: 10000 }, -5, 5, 1);
      const rb = L.add('resistor', { resistance: 10000 }, -2, 8, 1);
      const rp = L.add('resistor', { resistance: 1000 }, 5, -5, 1);
      const rf = L.add('resistor', { resistance: 1000000 }, 1, -8);
      const sc = L.add('scope', { timeDiv: 0.01, vDiv1: 1, vDiv2: 2 }, 8, 7);
      const m = L.add('multimeter', { mode: 'vac' }, -12, -11);
      const uno = L.add('uno', { code: PAR_CODE }, 16, -6);
      ps.label = '5 V';
      gs.label = 'Sinyal';
      gn.label = 'Gürültü';
      rin.label = 'R_in';
      rf.label = 'R_f';
      cmp.label = 'Karar devresi';
      m.label = 'V_gürültü (RMS)';
      uno.label = 'Eşlik biti';
      const G = L.T(ps, '−');
      const V = L.T(ps, '+');
      L.wire(L.T(gs, 'GND'), G, 'black');
      L.wire(L.T(gs, 'Çıkış'), L.T(gn, 'GND'), 'orange');
      L.wire(L.T(gn, 'Çıkış'), L.T(rin, 0), 'yellow');
      L.wire(L.T(rin, 1), L.T(cmp, 'IN1+'), 'yellow');
      L.wire(L.T(rf, 0), L.T(cmp, 'IN1+'), 'yellow');
      L.wire(L.T(rf, 1), L.T(cmp, 'OUT1'), 'blue');
      L.wire(L.T(ra, 0), V, 'red');
      L.wire(L.T(ra, 1), L.T(rb, 0), 'orange');
      L.wire(L.T(rb, 1), G, 'black');
      L.wire(L.T(ra, 1), L.T(cmp, 'IN1−'), 'orange');
      L.wire(L.T(rp, 0), V, 'red');
      L.wire(L.T(rp, 1), L.T(cmp, 'OUT1'), 'blue');
      L.wire(L.T(cmp, 'VCC'), V, 'red');
      L.wire(L.T(cmp, 'GND'), G, 'black');
      L.wire(L.T(sc, 'CH1'), L.T(gn, 'Çıkış'), 'yellow');
      L.wire(L.T(sc, 'CH2'), L.T(cmp, 'OUT1'), 'blue');
      L.wire(L.T(sc, 'GND'), G, 'black');
      L.wire(L.T(m, 0), L.T(gn, 'Çıkış'), 'white');
      L.wire(L.T(m, 1), L.T(gn, 'GND'), 'white');
      L.note('Sinyal + gürültü → R_in → karşılaştırıcı (+) · eşik 2,5 V · R_f: histerezis', -2, -13);
      L.note('Arduino devreye bağlı değil: eşlik biti programını çalıştırır (Seri Monitör)', 16, -11);
      return L.c;
    },
    setupText: `**Sinyal:** 50 Hz sinüs, ${fmt(AS5, 1)} V tepe, 2,5 V ortalama (yavaş bir veri dalgası). Ona seri **Gürültü:** 430 Hz, ${fmt(AN5, 1)} V tepe. Toplam (CH1) **R_in = 10 kΩ** üzerinden LM393’ün + girişine gidiyor; − giriş 2,5 V eşikte. **R_f = 1 MΩ** neredeyse hiç histerezis sağlamıyor. Çıkış CH2’de. Kenardaki Arduino eşlik biti programını çalıştırıyor.`,
    steps: [
      { kind: 'measure', text: 'Multimetreden gürültü geriliminin RMS değerini oku.', unit: 'V', answer: (x) => mmOf(x, 'V_gürültü (RMS)'), tol: 0.03, abs: 0.01, why: `Sinüs için V_rms = V_tepe/√2 = ${fmt(AN5, 1)}/1,414 ≈ ${fmt(AN5 / Math.SQRT2, 3)} V. Sinyalin AC bileşeni: ${fmt(AS5, 1)}/√2 ≈ ${fmt(AS5 / Math.SQRT2, 3)} V.` },
      { kind: 'calc', text: `Sinyal ${fmt(AS5 / Math.SQRT2, 3)} V RMS, gürültü ${fmt(AN5 / Math.SQRT2, 3)} V RMS. SNR kaç **dB**?`, unit: 'dB', answer: SNR5, tol: 0.03, why: `20·log₁₀(${fmt(AS5 / Math.SQRT2, 3)} / ${fmt(AN5 / Math.SQRT2, 3)}) = 20·log₁₀(${fmt(AS5 / AN5)}) ≈ ${fmt(SNR5, 1)} dB (güç oranı ≈ ${fmt((AS5 / AN5) ** 2, 1)}).` },
      { kind: 'measure', text: 'CH2’de 100 ms’lik ekranda (10 bölme) kaç **yükselen kenar** var? Temiz bir 50 Hz sinyalde 5 olmalıydı.', unit: 'adet', answer: (x) => risingEdges(x, first(x, 'scope'), 2, 0.1), tol: 0.12, abs: 1, why: 'Sinyal 2,5 V eşiğinden geçerken gürültü onu eşiğin iki yanına birkaç kez taşıyor: her geçişte fazladan darbeler oluşuyor. Bir sayıcı ya da UART alıcısı bunları ayrı bitler sanardı.' },
      { kind: 'calc', text: `Gürültü tepe-tepe ${fmt(2 * AN5, 1)} V. ΔV_H ≥ ${fmt(2 * AN5, 1)} V için R_f **en çok** kaç **kΩ** olabilir? (R_in = 10 kΩ, V_CC = 5 V; güvenli taraftaki yaklaşık formülü kullan: ΔV_H ≈ V_CC·R_in/(R_in + R_f))`, unit: 'kΩ', answer: RF_MAX5 / 1000, tol: 0.05, why: `5·10 / (10 + R_f) ≥ ${fmt(2 * AN5, 1)} → R_f ≤ 10·(5/${fmt(2 * AN5, 1)} − 1) = ${fmt(RF_MAX5 / 1000, 1)} kΩ.` },
      { text: '**R_f**’yi histerezis gürültünün tepe-tepe değerini aşacak biçimde değiştir; çıkış 100 ms’de tam **5** temiz darbe versin. (R_f’yi 15 kΩ’un altına indirme.)', hint: 'Standart değer: 47 kΩ → yaklaşık formülle ΔV_H ≈ 5·10/57 ≈ 0,88 V (girişe göre gerçek eşik farkı 5·10/47 ≈ 1,06 V; simülatörde ≈ 1,04 V).', check: (x) => { const rf = P(x, 'R_f').resistance; return rf >= 15000 && hyst5(x) >= 2 * P(x, 'Gürültü').amplitude && P(x, 'Gürültü').amplitude >= AN5 && risingEdges(x, first(x, 'scope'), 2, 0.1) === 5; }, why: 'Çıkış HIGH olunca eşik aşağı, LOW olunca yukarı kayıyor; gürültü tek başına aradaki boşluğu aşamıyor. Bu örnekte daha küçük bir histerezis de darbeleri temizleyebilir, ama garanti için ΔV_H gürültünün tepe-tepe değerinden büyük seçilir. R_f çok küçülürse histerezis sinyalin kendisini (3 V tepe-tepe) aşar ve çıkış hiç değişmez.' },
      { kind: 'calc', text: 'Telefon kanalı: B = 3 kHz, SNR = 30 dB. Shannon kapasitesi kaç **kbit/s**?', unit: 'kbit/s', answer: SHANNON, tol: 0.03, why: `30 dB → SNR = 1000. C = 3000 · log₂(1001) ≈ 3000 · 9,97 ≈ ${fmt(SHANNON, 1)} kbit/s. Analog telefon modemlerinin birkaç on kbit/s ile sınırlı kalmasının nedeni budur.` },
      { text: '**Kod görevi:** Arduino programında alıcı tarafı tamamla: alınan baytın eşliğini yeniden hesapla, gönderilenle aynıysa `Hata yok`, değilse `HATA sezildi` yazdır. Sonra `KANAL_HATASI` değerini **0x04** (tek bit) yap.', hint: '`if (eslik(alinan) == p) Serial.println("Hata yok"); else Serial.println("HATA sezildi");`', code: true, solution: PAR_SOL, check: (x) => serialHas(x, 'HATA sezildi') && /eslik\s*\(\s*alinan\s*\)/.test(codeOf(x)) && noError(x), why: '0x5A’da dört tane 1 var → eşlik biti 0. Bir bit çevrilince 1’lerin sayısı tek olur ve alıcının hesabı tutmaz. `KANAL_HATASI = 0x06` (iki bit) denersen “Hata yok” yazar: eşlik biti çift sayıda hatayı göremez.' },
    ],
    quiz: [
      { q: 'Sinyal 2 V RMS, gürültü 20 mV RMS. SNR?', options: ['20 dB', '40 dB', '100 dB', '10 dB'], answer: 1, explain: '20·log₁₀(100) = 40 dB.' },
      { q: 'B = 1 MHz, SNR = 0 dB (sinyal gücü = gürültü gücü). Kapasite?', options: ['0', '1 Mbit/s', '2 Mbit/s', '0,5 Mbit/s'], answer: 1, explain: 'C = B·log₂(1 + 1) = B = 1 Mbit/s. Gürültü kadar zayıf sinyalle bile haberleşilebilir.' },
      { q: '7 bitlik 1011001 verisine çift eşlik biti eklenecek. Eşlik biti?', options: ['0', '1', 'Fark etmez', 'Hesaplanamaz'], answer: 0, explain: 'Dört tane 1 var (çift) → eşlik biti 0.' },
      { q: 'Tek eşlik bitli bir çerçevede iki bit birden bozulursa alıcı?', options: ['Hatayı sezer ve düzeltir', 'Hatayı sezer ama düzeltemez', 'Hatayı sezemez', 'Çerçeveyi iki kez ister'], answer: 2, explain: '1’lerin sayısının tek/çift oluşu değişmez; hata fark edilmez.' },
    ],
    summary: ['SNR_dB = 10·log(P_s/P_n) = 20·log(V_s/V_n).', 'Shannon: C = B·log₂(1 + SNR); SNR doğrusal oran olarak yazılır.', 'Histerezis (ΔV_H > gürültü tepe-tepe) karar devresindeki çoklu geçişleri önler.', 'Eşlik biti tek sayıda bit hatasını sezer; çift hataları kaçırır, düzeltme yapmaz.'],
  },
];
