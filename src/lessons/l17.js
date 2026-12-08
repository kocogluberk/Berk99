// Seviye 17 — Elektronik I (üniversite)
// Diyot modelleri ve yük doğrusu, kırpıcı/kenetleyici/katlayıcı, BJT kutuplama, ortak emetör yükselteç, MOSFET ortak kaynak.
import { lab, first, I, V, scopePP, plot, sketch, sym, byLabel, loopSketch, ARROW_DEF } from './kit.js';
import { DIODE_MODELS, BJT_MODELS, NMOS_MODELS, mosI } from '../parts/semi.js';
import { VT as VT_SIM } from '../parts/util.js';

const VT = VT_SIM; // 0,02585 V (25 °C), simülatörle aynı sabit
const fmt = (v, d = 2) => v.toFixed(d).replace('.', ',');
const mA = (a, d = 2) => fmt(a * 1000, d);

/** Osiloskop kanalının son penceredeki en büyük / en küçük değeri */
export function scopeMinMax(x, scope, ch) {
  const buf = x.sim.states.get(scope?.id)?.buf;
  if (!buf?.length) return null;
  const t1 = buf[buf.length - 1][0];
  const win = scope.props.timeDiv * 10;
  let lo = Infinity;
  let hi = -Infinity;
  for (const s of buf) {
    if (s[0] < t1 - win || s[ch] == null) continue;
    lo = Math.min(lo, s[ch]);
    hi = Math.max(hi, s[ch]);
  }
  return hi >= lo ? { lo, hi } : null;
}
/** Kazanç = CH2 tepe-tepe / CH1 tepe-tepe */
export function scopeGain(x) {
  const sc = first(x, 'scope');
  const a = scopePP(x, sc, 1);
  const b = scopePP(x, sc, 2);
  return a && b ? b / a : 0;
}

// 17.1 diyot: 1N4148 modeli (0,72 V @ 10 mA, n = 1,9), parametreler src/parts/semi.js’ten
const D4148 = DIODE_MODELS['1N4148'].p;
const NVT = D4148.nVt; // n·V_T = 1,9 · 25,85 mV
const N4148 = NVT / VT;
const IS4148 = D4148.Is;
const vdOf = (Id) => NVT * Math.log(Id / IS4148 + 1); // Shockley’in tersi
function diodeOp(Vs, R) {
  let Id = (Vs - 0.7) / R;
  for (let i = 0; i < 60; i++) Id = (Vs - (0.72 + NVT * Math.log(Math.max(Id, 1e-9) / 0.01))) / R;
  return { Id, Vd: Vs - Id * R };
}
/** Basit yineleme adımları: I_k = (V_s − V_D,k−1)/R, V_D,k = nV_T·ln(I_k/I_S) */
function diodeIter(Vs, R, k = 3) {
  const out = [];
  let vd = 0.7;
  for (let i = 0; i < k; i++) {
    const id = (Vs - vd) / R;
    vd = vdOf(id);
    out.push({ id, vd });
  }
  return out;
}
const D1 = diodeOp(5, 1000);
// Parçalı doğrusal model: 1 mA ve 10 mA noktalarından geçen doğru
const PWL_RD = (vdOf(0.01) - vdOf(0.001)) / 0.009;
const PWL_VG = vdOf(0.001) - 0.001 * PWL_RD;
const PWL_I = (5 - PWL_VG) / (1000 + PWL_RD);
// Örnekler
const DX1 = diodeOp(12, 2200);
const DX1_IT = diodeIter(12, 2200, 3);
const DX2 = diodeOp(3, 1000);
const DX2_RD = NVT / DX2.Id;
const DX3_RD = NVT / DX1.Id;
const DX3_VD = (0.1 * DX3_RD) / (2200 + DX3_RD); // 100 mV tepe dalgalanmanın diyottaki payı

// 17.2 kırpıcı: R = 1 kΩ + jeneratörün 50 Ω iç direnci, iki 1N4148
const R_CLIP = 1000 + 50;
/** Kırpıcı çıkışı: (v_g − v)/R = I_D1(v − V_b) − I_D2(−v), yarılama ile */
function clipOut(vin, Vb, R = R_CLIP) {
  const Id = (v) => IS4148 * (Math.exp(v / NVT) - 1);
  let lo = -Math.abs(vin) - Math.abs(Vb) - 2;
  let hi = Math.abs(vin) + Math.abs(Vb) + 2;
  for (let i = 0; i < 80; i++) {
    const m = (lo + hi) / 2;
    const f = (vin - m) / R - Id(m - Vb) + Id(-m);
    if (f > 0) lo = m;
    else hi = m;
  }
  return (lo + hi) / 2;
}
// Örnek 1 (sabit düşüm): 10 V tepe, V_bias = 4 V, R = 1 kΩ
const CX1_HI = 4 + 0.7;
const CX1_I = (10 - CX1_HI) / 1000;
// Örnek 2 (uygulama devresi, V_bias = 1,5 V): tepe akımı yinelemesi
const CX2_IT = [];
{
  let v = 1.5 + 0.7;
  for (let i = 0; i < 3; i++) {
    const id = (5 - v) / R_CLIP;
    v = 1.5 + vdOf(id);
    CX2_IT.push({ id, v });
  }
}
const CX2_HI = clipOut(5, 1.5);
// Örnek 3: Arduino girişi koruması, 12 V hata, R = 10 kΩ, 5 V’a ve GND’ye 1N4148
const CX3_I = (() => {
  let id = (12 - 5.7) / 10000;
  for (let i = 0; i < 40; i++) id = (12 - 5 - vdOf(id)) / 10000;
  return id;
})();
const CX3_VIN = 5 + vdOf(CX3_I);

// 17.3 BJT gerilim bölücü kutuplama: 12 V, R1 = 22k, R2 = 4,7k, RC = 2,2k, RE = 470
export function bjtQ(beta, Is) {
  const vth = (12 * 4.7) / 26.7;
  const rth = (22e3 * 4.7e3) / 26.7e3;
  let Ic = 3e-3;
  for (let i = 0; i < 60; i++) Ic = (beta * (vth - VT * Math.log(Ic / Is))) / (rth + (beta + 1) * 470);
  return { Ic, Ib: Ic / beta, Vb: vth - (Ic / beta) * rth, Ve: (Ic * (beta + 1) * 470) / beta, Vc: 12 - Ic * 2200, vth, rth };
}
const BC547 = BJT_MODELS.npn.BC547;
const Q2N2222 = BJT_MODELS.npn['2N2222'];
const Q = bjtQ(BC547.bf, BC547.Is);
const Q2 = bjtQ(Q2N2222.bf, Q2N2222.Is);
const GM = Q.Ic / VT;
const Q_VBE = VT * Math.log(Q.Ic / BC547.Is);

/** Genel gerilim bölücü + R_E kutuplaması (I_C = β·I_B, V_BE = V_T·ln(I_C/I_S)) */
function bjtBias({ vcc = 12, r1 = 22e3, r2 = 4.7e3, rc = 2200, re = 470, beta = BC547.bf, Is = BC547.Is }) {
  const vth = (vcc * r2) / (r1 + r2);
  const rth = (r1 * r2) / (r1 + r2);
  let Ic = 1e-3;
  for (let i = 0; i < 80; i++) Ic = (beta * (vth - VT * Math.log(Ic / Is))) / (rth + (beta + 1) * re);
  const Ib = Ic / beta;
  const vbe = VT * Math.log(Ic / Is);
  const Ve = (Ic + Ib) * re;
  const Vc = vcc - Ic * rc;
  return { Ic, Ib, vbe, Ve, Vc, Vce: Vc - Ve, vth, rth };
}
// Örnek 1: sabit baz akımı, 12 V, R_B = 1 MΩ, R_C = 2,2 kΩ, V_BE ≈ 0,68 V
const BX1_IB = (12 - 0.68) / 1e6;
const BX1_A = { ic: BC547.bf * BX1_IB, beta: BC547.bf };
const BX1_B = { ic: Q2N2222.bf * BX1_IB, beta: Q2N2222.bf };
// Örnek 2: 9 V, R1 = 33k, R2 = 10k, R_C = 1,8k, R_E = 680 Ω (BC547)
const BX2 = bjtBias({ vcc: 9, r1: 33e3, r2: 10e3, rc: 1800, re: 680 });
const BX2_APPROX = (BX2.vth - 0.7) / 680;
// Örnek 3: uygulama devresi, R_E = 1 kΩ
const BX3 = bjtBias({ re: 1000 });
// Duyarlılık: β 250 → 150 iken I_C’nin bağıl değişimi, R_E = 470 Ω
const SENS = 1 - bjtBias({ beta: 150 }).Ic / Q.Ic;

/** BC547 çıkış eğrisi: verilen I_B ve V_CE için I_C (simülatördeki Ebers–Moll taşıma modeli) */
function bjtIc(Ib, Vce, P = BC547) {
  const ibOf = (vbe) => (P.Is / P.bf) * (Math.exp(vbe / VT) - 1) + (P.Is / P.br) * (Math.exp((vbe - Vce) / VT) - 1);
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 70; i++) {
    const m = (lo + hi) / 2;
    if (ibOf(m) > Ib) hi = m;
    else lo = m;
  }
  const vbe = (lo + hi) / 2;
  const vbc = vbe - Vce;
  return P.Is * (Math.exp(vbe / VT) - Math.exp(vbc / VT)) - (P.Is / P.br) * (Math.exp(vbc / VT) - 1);
}
const IB_SET = [4e-6, 8e-6, 12e-6, 16e-6];
const outPlot = plot({
  series: [
    ...IB_SET.map((ib) => ({ pts: Array.from({ length: 121 }, (_, i) => { const v = i / 10; return [v, bjtIc(ib, v) * 1000]; }), label: `I_B = ${fmt(ib * 1e6, 0)} µA` })),
    { pts: [[0, (12 / 2670) * 1000], [12, 0]], label: 'DC yük doğrusu', color: '#a78bfa', dash: true },
  ],
  x0: 0,
  x1: 12,
  y0: 0,
  y1: 5,
  xlabel: 'V_CE (V)',
  ylabel: 'I_C (mA)',
  marks: [{ x: Q.Vc - Q.Ve, y: Q.Ic * 1000, label: 'Q' }],
});

/** NPN sembolü: B (x−20, y), C (x+16, y−30), E (x+16, y+30) */
const npnSym = (x, y) =>
  `<circle class="sk-s" cx="${x + 8}" cy="${y}" r="21"/><path class="sk-s" d="M${x - 20} ${y} H${x} M${x} ${y - 12} V${y + 12} M${x} ${y - 6} L${x + 16} ${y - 18} V${y - 30} M${x} ${y + 6} L${x + 16} ${y + 18} V${y + 30}"/><path class="sk-s" d="M${x + 16} ${y + 18} L${x + 7.2} ${y + 16.4} L${x + 12} ${y + 10} Z"/>`;
const biasSketch = sketch(
  `${sym.wire([[30, 20], [146, 20]])}${sym.text(30, 13, 'V_CC = 12 V', 'sk-t', 'start')}` +
    `${sym.resistor(70, 45, 'R1', true)}${sym.wire([[70, 70], [70, 100], [110, 100]])}${sym.dot(70, 100)}${sym.resistor(70, 125, 'R2', true)}${sym.ground(70, 150)}` +
    `${npnSym(130, 100)}${sym.resistor(146, 45, 'R_C', true)}${sym.resistor(146, 155, 'R_E', true)}${sym.ground(146, 180)}` +
    `${ARROW_DEF}${sym.arrow(195, 100, 225, 100, '')}` +
    `${sym.battery(250, 140, 'V_th')}${sym.wire([[250, 115], [250, 100], [262, 100]])}${sym.resistor(287, 100, 'R_th')}${sym.wire([[312, 100], [320, 100]])}${sym.ground(250, 165)}` +
    `${npnSym(340, 100)}${sym.wire([[356, 70], [356, 50]])}${sym.text(356, 44, 'R_C → V_CC', 'sk-t')}${sym.resistor(356, 155, 'R_E', true)}${sym.ground(356, 180)}`,
  400,
  200,
);

// 17.4 küçük sinyal
const CE_X = 0.004 / VT; // 4 mV tepe girişin v_be/V_T oranı
const CE_UP = Math.exp(CE_X) - 1;
const CE_DN = 1 - Math.exp(-CE_X);
// Örnek 1: I_C = 2 mA, β = 200
const EX1_GM = 0.002 / VT;
const EX1_RPI = 200 / EX1_GM;
// Örnek 2: uygulama devresi, R_E = 1 kΩ (17.3 Örnek 3)
const EX2_GM = BX3.Ic / VT;
const EX2_AV = EX2_GM * 2200;
const EX2_AV_NB = 2200 / (1 / EX2_GM + 1000);
// Örnek 3: kaynak ve yük dirençli, I_C = 2 mA, β = 200, R_th = 8 kΩ, R_C = 3,3 kΩ, R_L = 10 kΩ, R_s = 600 Ω
const EX3_RIN = 1 / (1 / 8000 + 1 / EX1_RPI);
const EX3_RCL = (3300 * 10000) / 13300;
const EX3_DIV = EX3_RIN / (EX3_RIN + 600);
const EX3_AV = EX1_GM * EX3_RCL;
const EX3_TOT = EX3_DIV * EX3_AV;
const tanPlot = plot({
  series: [
    { fn: (v) => BC547.Is * Math.exp(v / VT) * 1000, label: 'i_C = I_S·e^(v_BE/V_T)' },
    { fn: (v) => (Q.Ic + GM * (v - Q_VBE)) * 1000, label: 'Teğet (eğim g_m)', dash: true },
  ],
  x0: 0.64,
  x1: 0.71,
  y0: 0,
  y1: 8,
  xlabel: 'v_BE (V)',
  ylabel: 'i_C (mA)',
  marks: [{ x: Q_VBE, y: Q.Ic * 1000, label: 'Q' }],
  ticksX: [0.64, 0.66, 0.68, 0.7],
});
const hybridPi = sketch(
  `${ARROW_DEF}${sym.text(20, 44, 'B', 'sk-t', 'start')}${sym.dot(30, 50)}${sym.wire([[30, 50], [100, 50], [100, 75]])}${sym.resistor(100, 100, 'r_π', true)}${sym.wire([[100, 125], [100, 150]])}${sym.text(80, 82, '+', 'sk-t')}${sym.text(80, 126, '−', 'sk-t')}${sym.text(72, 104, 'v_π', 'sk-t', 'end')}` +
    `${sym.wire([[30, 150], [330, 150]])}${sym.dot(30, 150)}${sym.text(20, 168, 'E', 'sk-t', 'start')}` +
    `${sym.wire([[190, 50], [190, 84]])}<circle class="sk-s" cx="190" cy="100" r="16"/><path class="sk-a" d="M190 90 L190 110" marker-end="url(#ar)"/>${sym.wire([[190, 116], [190, 150]])}${sym.text(212, 104, 'g_m·v_π', 'sk-t', 'start')}` +
    `${sym.wire([[190, 50], [330, 50]])}${sym.dot(290, 50)}${sym.wire([[290, 50], [290, 75]])}${sym.resistor(290, 100, 'R_C', true)}${sym.wire([[290, 125], [290, 150]])}${sym.dot(330, 50)}${sym.text(330, 38, 'C: v_çıkış', 'sk-t')}`,
  380,
  180,
);

// 17.5 MOSFET: 2N7000 (Vth = 2,1 V, k = 0,3 A/V²), VG = 12·680k/1,68M, RS = 470
const VG5 = (12 * 680) / 1680;
let ID5 = 0;
{
  let lo = 0;
  let hi = 0.02;
  for (let i = 0; i < 80; i++) {
    const m = (lo + hi) / 2;
    const v = VG5 - 2.1 - 470 * m;
    if (v < 0 || 0.15 * v * v < m) hi = m;
    else lo = m;
  }
  ID5 = lo;
}
const VOV5 = Math.sqrt(ID5 / 0.15);
const GM5 = 0.3 * VOV5;

const M2N7000 = NMOS_MODELS['2N7000'];
const KM = M2N7000.k;
const VTHM = M2N7000.vth;
// λ simülatörde sabit; mosI’nin iki V_DS’teki oranından geri hesaplanır: I ∝ (1 + λV_DS)
const LAMBDA = (() => {
  const r = mosI(VTHM + 0.5, 11, 0, M2N7000).Id / mosI(VTHM + 0.5, 1, 0, M2N7000).Id;
  return (r - 1) / (11 - r);
})();
/** Kaynak dirençli kutuplamanın kapalı çözümü (λ ihmal): V_ov = (−1 + √(1 + 2kR_S(V_G − V_th))) / (kR_S) */
const vovSelf = (VG, RS, k = KM, vth = VTHM) => (-1 + Math.sqrt(1 + 2 * k * RS * (VG - vth))) / (k * RS);
// Örnek 1: V_GS = 2,5 V
const MX1_VOV = 2.5 - VTHM;
const MX1_ID = (KM / 2) * MX1_VOV ** 2;
const MX1_ID_L = MX1_ID * (1 + LAMBDA * 5);
// Örnek 2: uygulama devresi, R_S = 1 kΩ
const MX2_VOV = vovSelf(VG5, 1000);
const MX2_ID = (KM / 2) * MX2_VOV ** 2;
const MX2_GM = KM * MX2_VOV;
const MX2_VDS = 12 - MX2_ID * (1000 + 1000);
// Örnek 3: I_D = 2 mA hedefi, R_D = 2,2 kΩ
const MX3_ID = 0.002;
const MX3_VOV = Math.sqrt((2 * MX3_ID) / KM);
const MX3_RS = (VG5 - VTHM - MX3_VOV) / MX3_ID;
const MX3_GM = (2 * MX3_ID) / MX3_VOV;
const MX3_VDS = 12 - MX3_ID * (2200 + MX3_RS);
// BJT ile karşılaştırma: aynı akımda g_m oranı
const GM_RATIO = ID5 / VT / GM5;
const mosTransfer = plot({
  series: [
    { fn: (v) => (v > VTHM ? (KM / 2) * (v - VTHM) ** 2 * 1000 : 0), label: 'I_D = (k/2)(V_GS − V_th)²' },
    { fn: (v) => ((VG5 - v) / 470) * 1000, label: 'R_S doğrusu (V_G − V_GS)/R_S', dash: true },
  ],
  x0: 1.8,
  x1: 2.6,
  y0: 0,
  y1: 12,
  xlabel: 'V_GS (V)',
  ylabel: 'I_D (mA)',
  marks: [{ x: VTHM + VOV5, y: ID5 * 1000, label: 'Q' }],
  vlines: [{ x: VTHM, label: 'V_th' }],
  ticksX: [1.8, 2, 2.2, 2.4, 2.6],
});
const VGS_SET = [2.2, 2.3, 2.4];
const mosOut = plot({
  series: [
    ...VGS_SET.map((vg) => ({ fn: (v) => mosI(vg, v, 0, M2N7000).Id * 1000, label: `V_GS = ${fmt(vg, 1)} V` })),
    { fn: (v) => (KM / 2) * v * v * 1000, label: 'Sınır: V_DS = V_ov', color: '#a78bfa', dash: true },
  ],
  x0: 0,
  x1: 1,
  y0: 0,
  y1: 14,
  xlabel: 'V_DS (V)',
  ylabel: 'I_D (mA)',
});

const ioPlot = plot({
  series: [
    { pts: Array.from({ length: 121 }, (_, i) => { const v = i / 100; return [v, Math.min(10, 1000 * 0.01 * Math.exp((v - 0.72) / NVT))]; }), label: 'Diyot I_D (mA)' },
    { pts: [[0, 5], [1.2, 3.8]], label: 'Yük doğrusu (5 V, 1 kΩ)' },
  ],
  x0: 0,
  x1: 1.2,
  y0: 0,
  y1: 10,
  xlabel: 'V_D (V)',
  ylabel: 'mA',
  marks: [{ x: D1.Vd, y: D1.Id * 1000, label: 'Q' }],
});

export const L17 = [
  // ------------------------------------------------------------------ 17.1
  {
    id: 'l17-diyot',
    level: 17,
    title: '17.1 Diyot modelleri ve yük doğrusu',
    tagline: 'İdeal, sabit düşüm, üstel',
    duration: '30 dk',
    parts: ['DC kaynak', 'Direnç (1 kΩ)', 'Diyot (1N4148)', 'Voltmetre', 'Ampermetre'],
    goals: ['Shockley diyot denklemini ve parametrelerini (I_S, n, V_T) açıklamak', 'Çalışma noktasını yük doğrusu ve yinelemeyle bulmak', 'Üç modelin hatasını karşılaştırıp dinamik direnci hesaplamak'],
    theory: [
      { h: 'Neden önemli?' },
      { p: 'Bir sensör girişini koruyan diyot, bir AM radyonun dedektörü ya da bir LED sürücüsü: hepsinde diyodun gerilimi ile akımı birlikte belirlenir. “Diyot 0,7 V düşürür” kuralı çoğu hesapta yeter; ama akım on kat değişince gerilimin neden yalnızca yüz milivolt kadar değiştiğini ya da küçük bir AC sinyalin diyodu neden birkaç ohmluk bir direnç gibi gördüğünü açıklamaz. Bu derste aynı diyodu dört modelle çözüp hangisinin ne zaman yeterli olduğunu göreceksin.' },
      { h: 'Shockley denklemi' },
      { formula: 'I_D = I_S · (e^(V_D / nV_T) − 1)      V_T = kT/q ≈ 25,85 mV (25 °C)', where: 'I_S: doyma akımı (fA–nA), n: idealite faktörü (1–2). Bu simülatördeki 1N4148: 10 mA’de 0,72 V, n = 1,9.' },
      { p: 'Denklem pn ekleminin fiziğinden gelir. İleri gerilim, eklemdeki potansiyel engelini V_D kadar alçaltır; engeli aşabilecek enerjideki taşıyıcıların sayısı Boltzmann dağılımı gereği e^(V_D/V_T) oranında artar. **−1** terimi ters yönde her zaman akan küçük sızıntıdır, yani I_S. **n** ise eklemdeki yeniden birleşme gibi ikincil etkileri toplayan bir düzeltmedir: ideal eklemde 1, gerçek silisyum diyotlarda 1 ile 2 arası.' },
      { p: `Simülatör I_S’yi doğrudan vermez, bilinen bir noktadan türetir. İletimde e^(V_D/nV_T) ≫ 1 olduğundan −1 atılır: I_F = I_S·e^(V_F/nV_T) ⇒ I_S = I_F·e^(−V_F/nV_T). V_F = 0,72 V, I_F = 10 mA, nV_T = ${fmt(NVT * 1000, 1)} mV koyunca I_S ≈ ${fmt(IS4148 * 1e9, 1)} nA çıkar. Denklemi gerilim için çözersen **V_D = nV_T·ln(I_D/I_S)** bulunur: gerilim, akımın logaritmasıyla büyür.` },
      { table: { head: ['Parametre', 'Simülatör (1N4148)', 'Gerçek parça / ders kitabı'], rows: [['I_S', `≈ ${fmt(IS4148 * 1e9, 1)} nA (türetilmiş)`, 'Birkaç nA mertebesi; SPICE modelleri arasında değişir'], ['n', fmt(N4148, 1), 'Ders kitabı örneklerinde çoğu zaman 1 ya da 2 alınır'], ['V_F', '0,72 V @ 10 mA', 'Veri sayfasında üst sınır olarak verilir (≤ 1 V @ 10 mA)'], ['V_T', '25,85 mV, sabit', 'Sıcaklıkla değişir (kT/q)'], ['Ters kırılma, eklem kapasitesi', 'Modellenmez', 'Var: ters gerilim sınırı 100 V, birkaç pF eklem kapasitesi']] } },
      { h: 'Çalışma noktası: yük doğrusu ve yineleme' },
      { p: 'Devrede KGY yaz: V_s = I_D·R + V_D ⇒ **I_D = (V_s − V_D)/R**. Bu doğru diyottan bağımsızdır; devrenin geri kalanının izin verdiği (V_D, I_D) çiftlerini gösterir ve eksenleri (V_s, 0) ile (0, V_s/R) noktalarında keser. Diyot eğrisi ise diyodun izin verdiği çiftlerdir. İkisini birden sağlayan tek nokta çalışma noktasıdır: **Q**.' },
      { fig: loopSketch([{ kind: 'resistor', label: 'R = 1 kΩ' }, { kind: 'diode', label: '1N4148' }], 'V_s = 5 V'), caption: 'Uygulama devresi: kaynak, seri direnç ve ileri yönde diyot. Ampermetre ile voltmetre şekilde gösterilmedi.' },
      { p: 'Denklem üstel olduğu için devreyle birlikte **doğrusal değildir**: kapalı biçimde çözülmez. İki yol vardır: grafikte **yük doğrusu** ile kesişimi bulmak ya da sayısal **yineleme** (Newton–Raphson). Devre simülatörleri ikincisini yapar.' },
      { fig: ioPlot, caption: 'Diyot eğrisi ile yük doğrusu I = (5 − V_D)/1 kΩ’nın kesişimi çalışma noktasıdır (Q).' },
      { box: 'tip', text: 'Yineleme: I = (V_s − V_D)/R ile başla, V_D = V_F + nV_T·ln(I / I_F) ile gerilimi güncelle, tekrarla. 3–4 adımda mV hassasiyetine ulaşılır.' },
      { p: 'Neden bu kadar hızlı yakınsar? Akımdaki bir hata, logaritma yüzünden gerilimde çok küçük bir hataya dönüşür: R = 1 kΩ’da 0,1 mA’lik hata, V_D’yi yalnızca nV_T·(0,1/4,3) ≈ 1 mV kaydırır. Ters sırayla (V_D’den üstel ile I hesaplayarak) yinelersen hata her adımda büyür ve çözüm ıraksar.' },
      { h: 'Dört model ve dinamik direnç' },
      { p: `**Parçalı doğrusal** model, diyodu bir eşik gerilimi V_γ ile seri bir r_D direnci olarak düşünür. Eğriden iki nokta seçilir: 1N4148 modelinde 1 mA ve 10 mA noktalarından geçen doğru r_D ≈ ${fmt(PWL_RD, 1)} Ω ve V_γ ≈ ${fmt(PWL_VG, 3)} V verir. Bu modelin yük doğrusuyla kesişimi doğrusal bir denklemdir: I_D = (V_s − V_γ)/(R + r_D).` },
      { table: { head: ['Model', 'Varsayım', 'Bu devrede I_D'], rows: [['İdeal', 'İletimde 0 V', '5,00 mA'], ['Sabit düşüm', 'İletimde 0,7 V', '4,30 mA'], ['Parçalı doğrusal', `V_γ ≈ ${fmt(PWL_VG, 2)} V + r_D ≈ ${fmt(PWL_RD, 1)} Ω`, `${mA(PWL_I)} mA`], ['Üstel (Shockley)', 'Tam denklem', `${fmt(D1.Id * 1000)} mA (V_D ≈ ${fmt(D1.Vd, 3)} V)`]] } },
      { formula: 'r_d = dV_D / dI_D = n·V_T / I_D', where: `Çalışma noktasında eğrinin eğiminin tersi. Burada ≈ ${fmt((NVT / D1.Id), 1)} Ω. Akım iki katına çıkarsa r_d yarıya iner.` },
      { p: 'Türetme: iletimde I_D ≈ I_S·e^(V_D/nV_T) olduğundan dI_D/dV_D = I_S·e^(V_D/nV_T)/nV_T = I_D/nV_T. Tersi r_d’dir. Q noktasında eğriye çizilen teğet, küçük bir Δv için Δi ≈ Δv/r_d tahminini verir. Benzetme: dağ yolunda durduğun yerdeki eğim, birkaç adım için iyi bir tahmindir; uzun yürüyüşte yol kıvrılır. Yani büyük sinyalde r_d sabit kalmaz ve küçük sinyal modeli bozulur.' },
      { example: { title: 'Örnek 1: yineleme ile çalışma noktası', q: '12 V kaynak, 2,2 kΩ seri direnç ve 1N4148 (bu simülatörün modeli). I_D ve V_D nedir? Sabit düşüm modeliyle karşılaştır.', given: ['V_s = 12 V, R = 2,2 kΩ', `nV_T = ${fmt(NVT * 1000, 1)} mV, I_S ≈ ${fmt(IS4148 * 1e9, 1)} nA`], steps: [`Sabit düşüm: I_D = (12 − 0,7)/2,2 kΩ = ${mA(DX1_IT[0].id, 3)} mA.`, `1. yineleme: V_D = nV_T·ln(I_D/I_S) = ${fmt(DX1_IT[0].vd, 4)} V.`, `2. yineleme: I_D = (12 − ${fmt(DX1_IT[0].vd, 4)})/2,2 kΩ = ${mA(DX1_IT[1].id, 3)} mA → V_D = ${fmt(DX1_IT[1].vd, 4)} V.`, `3. yineleme: I_D = ${mA(DX1_IT[2].id, 3)} mA; gerilimdeki değişim artık 0,1 mV’un altında.`], result: `I_D ≈ ${mA(DX1.Id, 2)} mA, V_D ≈ ${fmt(DX1.Vd, 3)} V. Kaynak geriliminin diyot gerilimine oranı büyük olduğu için sabit düşüm modelinin akım hatası yalnızca %${fmt((1 - DX1_IT[0].id / DX1.Id) * 100, 2)}.`, verify: [DX1.Id, 0.005142, 0.002] } },
      { example: { title: 'Örnek 2: uygulama devresi, kaynak 3 V', q: 'Uygulama devresinde (1 kΩ, 1N4148) kaynağı 3 V yaparsan çalışma noktası ve dinamik direnç ne olur?', steps: ['Yük doğrusu: eksenleri (3 V, 0) ve (0, 3 mA) noktalarında keser.', `Başlangıç: I = (3 − 0,7)/1 kΩ = 2,3 mA. V_D = 0,72 + nV_T·ln(2,3/10) ≈ ${fmt(0.72 + NVT * Math.log(0.23), 3)} V.`, `Güncelle: I = (3 − ${fmt(0.72 + NVT * Math.log(0.23), 3)})/1 kΩ ≈ ${mA(DX2.Id)} mA; bir adım daha V_D’yi yalnızca ${fmt(Math.abs(DX2.Vd - (0.72 + NVT * Math.log(0.23))) * 1000, 1)} mV değiştirir.`, `r_d = nV_T/I_D = ${fmt(NVT * 1000, 1)} mV / ${mA(DX2.Id)} mA ≈ ${fmt(DX2_RD, 1)} Ω.`], result: `I_D ≈ ${mA(DX2.Id)} mA, V_D ≈ ${fmt(DX2.Vd, 3)} V, r_d ≈ ${fmt(DX2_RD, 1)} Ω. Kaynak düştükçe akım azalır, V_D birkaç on mV iner, r_d büyür.`, verify: [DX2.Vd, 0.6489, 0.002] } },
      { example: { title: 'Örnek 3: dalgalanmanın diyoda düşen payı', q: 'Örnek 1’deki 12 V kaynağın üzerinde 100 mV tepe değerli bir dalgalanma (ripple) var. Diyodun uçlarında bu dalgalanmanın ne kadarı görünür?', steps: ['Süperpozisyon: DC kısım Q noktasını belirler (Örnek 1). Küçük AC kısım için diyot, Q’daki r_d direnciyle değiştirilir.', `r_d = ${fmt(NVT * 1000, 1)} mV / ${mA(DX1.Id)} mA ≈ ${fmt(DX3_RD, 2)} Ω.`, `AC eşdeğer bir gerilim bölücüdür: v_d = v_s · r_d/(R + r_d) = 100 mV · ${fmt(DX3_RD, 2)}/(2200 + ${fmt(DX3_RD, 2)}).`], result: `v_d ≈ ${fmt(DX3_VD * 1000, 2)} mV tepe: diyot, dalgalanmanın yalnızca yaklaşık %${fmt((DX3_VD / 0.1) * 100, 2)}’ini görür. Basit referans gerilim devrelerinin fikri budur.`, verify: [DX3_VD, 0.000432, 0.01] } },
      { box: 'mistake', text: `r_d’yi DC direnç V_D/I_D ile karıştırmak. Örnek 1’de V_D/I_D ≈ ${fmt(DX1.Vd / DX1.Id, 0)} Ω, oysa r_d ≈ ${fmt(DX3_RD, 1)} Ω. Küçük sinyal hesabında her zaman eğim (türev) kullanılır.` },
      { box: 'mistake', text: 'Yinelemeyi ters kurmak: V_D’yi tahmin edip akımı üstelden hesaplamak. Birkaç mV’luk hata akımı katlarca değiştirir ve döngü ıraksar. Akımı yük doğrusundan, gerilimi logaritmadan güncelle.' },
      { box: 'note', title: 'Gerçek dünyayla fark', text: 'Simülatörde V_T 25 °C’ye sabitlenmiştir: sıcaklık **modellenmez**. Gerçek bir silisyum diyotta sabit akımda V_D yaklaşık −2 mV/°C değişir. Ters kırılma, eklem kapasitesi ve ters toparlanma süresi de bu diyot modelinde yoktur; yüksek frekansta ya da yüksek ters gerilimde gerçek parça farklı davranır.' },
      { recap: ['Shockley: I_D = I_S(e^(V_D/nV_T) − 1); gerilim akımın logaritmasıyla büyür.', 'Çalışma noktası: yük doğrusu I_D = (V_s − V_D)/R ile diyot eğrisinin kesişimi.', 'Yinelemede akımı yük doğrusundan, gerilimi logaritmadan güncelle: birkaç adımda yakınsar.', 'İdeal, sabit düşüm, parçalı doğrusal ve üstel model: kaynak gerilimi V_D’den çok büyükse farkları küçüktür.', 'r_d = nV_T/I_D: Q noktasındaki eğimin tersi; küçük sinyal analizinin temeli.'] },
      { check: [{ q: 'I_S neden bu kadar küçük olduğu hâlde diyot 10 mA iletebiliyor?', a: `Çünkü akım e^(V_D/nV_T) ile çarpılır. 0,72 V’ta bu çarpan yaklaşık ${fmt(0.01 / IS4148 / 1e6, 1)} milyondur; nA mertebesindeki I_S, mA mertebesine çıkar.` }, { q: 'Yük doğrusunun eğimini ne belirler ve R büyürse Q noktası nereye kayar?', a: 'Eğim −1/R’dir. R büyürse doğru yatıklaşır, kısa devre akımı V_s/R küçülür; Q daha düşük akıma ve biraz daha düşük V_D’ye kayar.' }, { q: 'n = 1 olan bir diyotta r_d, aynı akımda n = 1,9 olan diyota göre nasıl olur?', a: 'r_d = nV_T/I_D olduğundan n ile orantılıdır: yaklaşık 1,9 kat daha küçük olur.' }, { q: 'Parçalı doğrusal modelin r_D değeri neden Q noktasındaki r_d’ye eşit değildir?', a: 'r_D iki uzak noktadan (1 mA ve 10 mA) geçen kirişin eğimidir; r_d ise tek bir noktadaki teğetin eğimidir. Üstel eğride kiriş ve teğet eğimleri farklıdır.' }] },
    ],
    setup() {
      const L = lab();
      const s = L.add('dcsupply', { voltage: 5 }, -9, 1, 1);
      const am = L.add('ammeter', {}, -4, -4);
      const r = L.add('resistor', { resistance: 1000 }, 1, -4);
      const d = L.add('diode', { model: '1N4148' }, 6, 1, 1);
      const vm = L.add('voltmeter', {}, 10, 1, 1);
      r.label = 'R';
      L.wire(L.T(s, '+'), L.T(am, '+'), 'red');
      L.wire(L.T(am, '−'), L.T(r, 0), 'red');
      L.wire(L.T(r, 1), L.T(d, 'Anot'), 'orange');
      L.wire(L.T(d, 'Katot'), L.T(s, '−'), 'black');
      L.wire(L.T(vm, '+'), L.T(d, 'Anot'), 'orange');
      L.wire(L.T(vm, '−'), L.T(d, 'Katot'), 'black');
      return L.c;
    },
    setupText: '5 V → ampermetre → **1 kΩ** → **1N4148** diyot. Voltmetre diyot gerilimini ölçüyor.',
    steps: [
      { kind: 'calc', text: 'Sabit düşüm modeliyle (0,7 V) I_D kaç mA?', unit: 'mA', answer: 4.3, tol: 0.01, why: '(5 − 0,7)/1 kΩ = 4,3 mA.' },
      { kind: 'measure', text: 'Diyot gerilimi V_D (V)?', unit: 'V', answer: (x) => V(x, first(x, 'voltmeter')), tol: 0.02, abs: 0.005, why: `Üstel model: ≈ ${fmt(D1.Vd, 3)} V. 0,7 V varsayımı iyi bir yaklaşım ama tam değil.` },
      { kind: 'measure', text: 'Diyot akımı I_D (mA)?', unit: 'mA', answer: (x) => I(x, first(x, 'ammeter')) * 1000, tol: 0.02, abs: 0.01, why: 'Sabit düşüm modelinin hatası %1’den az: çoğu tasarım için yeterli.' },
      { kind: 'calc', text: 'Bu çalışma noktasında dinamik direnç r_d = nV_T / I_D kaç Ω? (n = 1,9)', unit: 'Ω', answer: NVT / D1.Id, tol: 0.04, why: `0,0491 V / ${fmt(D1.Id * 1000)} mA ≈ ${fmt(NVT / D1.Id, 1)} Ω.` },
      { text: 'Kaynak gerilimini değiştirerek diyot akımını **10 mA ± %3** yap.', hint: 'V_s = 10 mA · 1 kΩ + V_D(10 mA) = 10 + 0,72 ≈ 10,7 V.', check: (x) => Math.abs(I(x, first(x, 'ammeter')) - 0.01) <= 0.0003, why: 'Akım 2,3 kat arttı ama V_D yalnızca ~40 mV arttı: üstel eğrinin “dik” bölgesi.' },
      { kind: 'predict', text: 'Akım 10 kat artarsa V_D yaklaşık ne kadar artar? (n = 1,9)', options: ['10 kat', '≈ 0,11 V (nV_T·ln 10)', '0,7 V', 'Değişmez'], answer: 1, why: 'ΔV = nV_T·ln(10) = 0,0491 × 2,303 ≈ 113 mV: on katta bir sabit artış (logaritmik ilişki).' },
    ],
    quiz: [
      { q: 'Diyodun dinamik direnci I_D = 1 mA’de 50 Ω ise 5 mA’de?', options: ['250 Ω', '50 Ω', '10 Ω', '5 Ω'], answer: 2, explain: 'r_d ∝ 1/I_D.' },
      { q: 'V_T = kT/q oda sıcaklığında yaklaşık?', options: ['0,7 V', '26 mV', '1 V', '2,6 mV'], answer: 1, explain: '≈ 25,85 mV (25 °C).' },
      { q: 'Yük doğrusunun eksenleri kestiği noktalar (V_s = 5 V, R = 1 kΩ)?', options: ['(5 V, 0) ve (0, 5 mA)', '(0,7 V, 0) ve (0, 4,3 mA)', '(5 V, 5 mA)', '(0, 0)'], answer: 0, explain: 'I = 0 → V_D = V_s; V_D = 0 → I = V_s/R.' },
    ],
    summary: ['I_D = I_S(e^(V_D/nV_T) − 1): doğrusal olmayan eleman.', 'Çalışma noktası: yük doğrusu kesişimi ya da yineleme.', 'Sabit düşüm modeli (0,7 V) çoğu zaman yeterli.', 'r_d = nV_T/I_D: küçük sinyal analizinin temeli.'],
  },

  // ------------------------------------------------------------------ 17.2
  {
    id: 'l17-kirpici',
    level: 17,
    title: '17.2 Kırpıcı, kenetleyici ve gerilim katlayıcı',
    tagline: 'Diyotla dalga şekillendirme',
    duration: '30 dk',
    parts: ['Sinyal jeneratörü', 'Direnç', '2 diyot', 'Ayarlı DC kaynak', 'Osiloskop'],
    goals: ['Paralel diyot kırpıcının çıkışını çizmek', 'Kırpma seviyesini DC kaynakla ayarlamak', 'Kenetleyici ve gerilim katlayıcının çalışmasını açıklamak'],
    theory: [
      { h: 'Neden önemli?' },
      { p: 'Arduino’nun analog girişine yanlışlıkla 12 V gelirse ne olur? Mikrodenetleyicinin içindeki koruma diyotları akımı besleme hattına aktarır; dışarıda bir seri direnç yoksa bu diyotlar yanar. Aynı fikir gitar “distortion” pedallarında sinyali bilerek kırpmak, radyo alıcılarında anteni korumak, eski televizyonlarda görüntü sinyalinin siyah seviyesini sabitlemek ve mikrodalga fırının yüksek gerilimini üretmek için kullanılır. Hepsi diyodun tek bir özelliğine dayanır: belirli bir gerilimin altında açık devre, üstünde neredeyse sabit gerilimli bir kaynak gibi davranması.' },
      { h: 'Kırpıcı (sınırlayıcı)' },
      { p: 'Sinyal bir dirençten geçip çıkışa gelir; çıkış ile toprak arasına bağlı diyot, çıkış V_bias + V_D’yi aşmaya çalıştığında iletime geçer ve fazlalığı dirence “yıkar”. Ters yönlü ikinci diyot negatif tarafı −V_D’de keser. Ses devrelerinde aşırı sinyal koruması, ADC girişlerinin korunması ve “distortion” pedalları bu yapıyı kullanır.' },
      { p: '**Aktarım karakteristiği** (çıkışın girişe göre grafiği) üç bölgeden oluşur. İki diyot da kesimdeyken akım yoktur, R’de gerilim düşmez: v_çıkış = v_giriş, eğim 1. D1 iletime geçince çıkış V_bias + V_D’ye bağlanır; bu noktadan sonra girişteki her fazla volt R’nin üzerine düşer. Eğim sıfır olmaz, r_d/(R + r_d) kadar kalır: üstel diyotta kırpılan uç biraz yuvarlaktır. D2 aynı işi negatif tarafta −V_D’de yapar.' },
      { formula: 'v_çıkış ≈ v_giriş           (−V_D < v_giriş < V_bias + V_D)\nv_çıkış ≈ V_bias + V_D     (v_giriş üstteyse; D1 iletimde)\nv_çıkış ≈ −V_D             (v_giriş alttaysa; D2 iletimde)', where: 'V_D sabit değildir: iletimdeki diyodun akımına, yani (v_giriş − v_çıkış)/R’ye bağlıdır. Uygulamada jeneratörün 50 Ω iç direnci de R’ye eklenir: toplam 1050 Ω.' },
      { fig: sketch(`${sym.text(30, 70, 'v_giriş', 'sk-t', 'start')}${sym.wire([[30, 80], [55, 80]])}${sym.resistor(80, 80, 'R 1k')}${sym.wire([[105, 80], [200, 80]])}${sym.dot(160, 80)}${sym.diode(160, 120, 'D1', true)}${sym.wire([[160, 80], [160, 95]])}${sym.wire([[160, 145], [160, 150]])}${sym.battery(160, 165, '')}${sym.text(140, 170, 'V_bias', 'sk-t', 'end')}${sym.wire([[160, 80], [240, 80], [240, 95]])}<g transform="translate(240 120) rotate(-90)"><path class="sk-s" d="M-25 0 H-8 M8 0 H25 M-8 -9 V9 L8 0 Z M8 -9 V9"/></g>${sym.text(255, 124, 'D2', 'sk-t', 'start')}${sym.wire([[240, 145], [240, 190], [160, 190]])}${sym.ground(200, 190)}${sym.text(205, 70, 'v_çıkış', 'sk-t', 'start')}`, 300, 215), caption: 'D1 + V_bias pozitif tarafı (V_bias + 0,7 V), D2 negatif tarafı (−0,7 V) keser.' },
      { fig: plot({ series: [{ fn: (v) => clipOut(v, 0), label: 'V_bias = 0 V' }, { fn: (v) => clipOut(v, 2), label: 'V_bias = 2 V' }, { fn: (v) => v, label: 'Kırpma yok (v_çıkış = v_giriş)', dash: true, color: '#94a3b8' }], x0: -6, x1: 6, y0: -3, y1: 5, xlabel: 'v_giriş: jeneratörün iç gerilimi (V)', ylabel: 'v_çıkış (V)' }), caption: 'Shockley modeliyle hesaplanan aktarım karakteristiği (R = 1050 Ω, iki 1N4148). Kırılma noktaları keskin değil; kırpılan bölgede eğim küçük ama sıfır değil.' },
      { fig: plot({ series: [{ fn: (t) => 5 * Math.sin(2 * Math.PI * 50 * t / 1000), label: 'Giriş: 5 V tepe, 50 Hz' }, { fn: (t) => clipOut(5 * Math.sin(2 * Math.PI * 50 * t / 1000), 2), label: 'Çıkış (V_bias = 2 V)' }], x0: 0, x1: 20, y0: -6, y1: 6, xlabel: 't (ms)', ylabel: 'V' }), caption: 'Zaman ekseninde aynı devre: pozitif tepe yaklaşık V_bias + V_D’de, negatif tepe −V_D’de düzleşir.' },
      { h: 'Kenetleyici (DC seviye kaydırıcı)' },
      { p: 'Seri kondansatör + paralel diyot: kondansatör ilk tepede V_p − V_D’ye dolar ve yük direnci üzerinden ancak çok yavaş boşalabilir (R_L·C ≫ T). Çıkış, girişin **tamamen bir tarafa kaydırılmış** hâlidir: tepe-tepe değer aynı, DC seviyesi değişir. Analog TV’lerde siyah seviyesini sabitlemek için kullanılırdı.' },
      { p: 'Neden böyle? Diyot, kondansatörü yalnızca bir yönde doldurabilir. Giriş negatif tepeye indiğinde diyot iletir ve C’yi V_p − V_D’ye doldurur. Giriş yükselirken diyot tıkalıdır; C’deki gerilim değişmeden kaldığı için çıkış, giriş ile C geriliminin toplamıdır: v_çıkış = v_giriş + (V_p − V_D). Benzetme: bir asansörün kabloyu yalnız yukarı çeken mandalı; ama gerçek C, R_L üzerinden yavaşça boşalır, mandal biraz kayar ve her periyotta diyot kısa bir akım darbesiyle kaybı yeniden doldurur.' },
      { h: 'Gerilim katlayıcı' },
      { formula: 'V_çıkış ≈ 2·V_p − 2·V_D', where: 'Kenetleyici + tepe dedektörü (yarım dalga Villard/Greinacher). Kademeler eklenerek ×3, ×4… elde edilir (Cockcroft–Walton): mikrodalga fırın, foto flaş, CRT yüksek gerilimi.' },
      { p: 'Türetme: ilk kademe bir kenetleyicidir; çıkışı −V_D ile 2V_p − V_D arasında salınır. İkinci kademe bu salınımın tepesini bir diyot ve kondansatörle yakalar (tepe dedektörü) ve ikinci bir V_D kaybeder: 2V_p − V_D − V_D. Yük akımı çekildikçe çıkış düşer ve dalgalanır; formül yüksüz durumu verir.' },
      { table: { head: ['Devre', 'Yapı', 'Çıkış', 'Tepe-tepe'], rows: [['Paralel kırpıcı', 'Seri R + paralel D (+ V_bias)', '−V_D … V_bias + V_D arasında', 'Küçülür'], ['Kenetleyici', 'Seri C + paralel D', 'Bir uç ≈ −V_D’ye oturur', 'Aynı kalır'], ['Yarım dalga katlayıcı', 'Kenetleyici + tepe dedektörü', 'DC ≈ 2V_p − 2V_D', 'DC (yüksüz)']] } },
      { example: { title: 'Örnek 1: sabit düşüm modeliyle kırpma sınırları', q: '10 V tepe sinüs, R = 1 kΩ, V_bias = 4 V ve ters yönlü ikinci diyotlu kırpıcı. Çıkış hangi aralıkta kalır ve pozitif tepede D1’den kaç mA geçer? (V_D = 0,7 V, kaynak iç direnci yok)', steps: [`Üst sınır: V_bias + V_D = 4 + 0,7 = ${fmt(CX1_HI, 1)} V. Alt sınır: −V_D = −0,7 V.`, 'Pozitif tepede çıkış sınırda sabittir; fazlalık R’nin üzerindedir.', `I_D1 = (10 − ${fmt(CX1_HI, 1)}) / 1 kΩ = ${mA(CX1_I, 1)} mA.`, `R’nin tepe gücü: (${fmt(10 - CX1_HI, 1)} V)² / 1 kΩ ≈ ${fmt((10 - CX1_HI) ** 2, 1)} mW.`], result: `Çıkış −0,7 V ile ${fmt(CX1_HI, 1)} V arasında; D1 tepede ${mA(CX1_I, 1)} mA taşır. Bu, 1N4148’in 200 mA sınırının çok altındadır.`, verify: [CX1_I, 0.0053, 0.001] } },
      { example: { title: 'Örnek 2: uygulama devresi, V_bias = 1,5 V', q: 'Uygulama devresinde (5 V tepe, 1 kΩ + 50 Ω iç direnç, 1N4148) V_bias’ı 1,5 V yaparsan çıkışın en büyük değeri ne olur? Shockley modeliyle yinele.', given: ['R_toplam = 1050 Ω', `nV_T = ${fmt(NVT * 1000, 1)} mV, I_S ≈ ${fmt(IS4148 * 1e9, 1)} nA`], steps: [`Başlangıç: V_D = 0,7 V ⇒ çıkış 2,2 V, I = (5 − 2,2)/1050 = ${mA(CX2_IT[0].id, 3)} mA.`, `V_D = nV_T·ln(I/I_S) ⇒ çıkış = 1,5 + V_D = ${fmt(CX2_IT[0].v, 4)} V.`, `Yeniden: I = (5 − ${fmt(CX2_IT[0].v, 4)})/1050 = ${mA(CX2_IT[1].id, 3)} mA ⇒ çıkış = ${fmt(CX2_IT[1].v, 4)} V.`, `Üçüncü adımda değişim 0,1 mV’un altında: çıkış ≈ ${fmt(CX2_IT[2].v, 3)} V.`], result: `En büyük çıkış ≈ ${fmt(CX2_HI, 2)} V. V_D burada yalnızca ≈ ${fmt(CX2_HI - 1.5, 2)} V: akım birkaç mA olduğu için 0,7 V’un altında kalır. Simülatör de bu modeli çözer.`, verify: [CX2_HI, 2.1558, 0.002] } },
      { example: { title: 'Örnek 3: analog giriş koruması', q: 'Bir analog girişe 10 kΩ seri direnç konmuş; giriş pininden 5 V hattına ve GND’ye birer 1N4148 bağlı (pin → 5 V yönünde iletecek şekilde). Girişe yanlışlıkla 12 V gelirse koruma diyodundan geçen akım ve pindeki gerilim ne olur? 5 V hattı sabit kabul et.', steps: ['Üstteki diyot iletir; devre: 12 V → 10 kΩ → diyot → 5 V. Bu, 17.1’deki yük doğrusu probleminin aynısıdır; kaynak 12 − 5 = 7 V.', `Sabit düşüm başlangıcı: I = (7 − 0,7)/10 kΩ = 0,63 mA.`, `Shockley ile yineleme: V_D = nV_T·ln(I/I_S) ≈ ${fmt(vdOf(CX3_I), 3)} V ⇒ I ≈ ${mA(CX3_I, 3)} mA.`, `Pin gerilimi: 5 V + V_D ≈ ${fmt(CX3_VIN, 2)} V.`], result: `Diyottan ≈ ${mA(CX3_I, 2)} mA geçer, pin ≈ ${fmt(CX3_VIN, 2)} V’ta tutulur. Direnç olmasaydı 12 V kaynak diyodu doğrudan 5 V hattına bağlardı ve akımı yalnız kaynağın iç direnci sınırlardı.`, verify: [CX3_I, 0.000641, 0.005] } },
      { box: 'mistake', text: 'Kırpıcıda seri direnci unutmak: diyot iletime geçtiğinde kaynağı kısa devre eder ve diyot yanar. R, kırpılan fazlalık gerilimi üzerine alır.' },
      { box: 'mistake', text: 'Osiloskopta CH1’in tam ±5 V olmasını beklemek. CH1 jeneratörün çıkış ucunu ölçer; diyot iletirken akım jeneratörün 50 Ω iç direncinden de geçer ve tepeler birkaç on mV aşağı çöker.' },
      { box: 'mistake', text: 'Kenetleyicinin tepe-tepe değeri değiştirdiğini sanmak. Kenetleyici yalnızca DC seviyeyi kaydırır; tepe-tepe değeri değiştiren kırpıcıdır.' },
      { box: 'note', title: 'Gerçek dünyayla fark', text: 'Simülatördeki diyot modelinde eklem kapasitesi ve ters toparlanma süresi **modellenmez**. 50 Hz’de bunun önemi yoktur; ancak yüksek frekanslı bir kırpıcıda gerçek diyot ters yöne geçerken kısa bir süre daha iletir ve kırpılan kenarlar bozulur. 5 V hattının, koruma diyodunun bastığı akımı emebileceği de varsayılır; gerçek devrede hafif yüklü bir regülatörün çıkışı bu akımla yükselebilir.' },
      { recap: ['Paralel kırpıcı: çıkış −V_D ile V_bias + V_D arasında; fazlalık seri dirençte düşer.', 'Aktarım karakteristiği üç bölgeli; kırpılan bölgede eğim r_d/(R + r_d), sıfır değil.', 'V_D akıma bağlıdır: düşük akımda 0,7 V’un altında kalır. Kesin değer için Shockley ile yinele.', 'Kenetleyici DC seviyeyi kaydırır, tepe-tepe aynı kalır; katlayıcı yüksüzde ≈ 2V_p − 2V_D verir.', 'Jeneratörün 50 Ω iç direnci seri dirence eklenir.'] },
      { check: [{ q: 'V_bias’ı negatif yaparsan (−1 V) pozitif kırpma seviyesi ne olur?', a: 'V_bias + V_D ≈ −1 + 0,7 = −0,3 V civarı. D1 sinyal −0,3 V’u geçer geçmez iletir; çıkış −0,7 ile yaklaşık −0,3 V arasında kalır.' }, { q: 'Kırpıcıda R’yi 100 Ω’a düşürürsen kırpma seviyesi nasıl değişir?', a: 'İletimdeki akım yaklaşık 10 kat artar; V_D logaritmik olarak, nV_T·ln 10 ≈ 0,11 V kadar yükselir. Ayrıca diyot ve R çok daha fazla güç harcar.' }, { q: 'Kenetleyicide R_L·C süresi periyottan küçük olursa ne görürsün?', a: 'Kondansatör her periyotta önemli ölçüde boşalır; çıkış artık düzgün kaydırılmış sinüs değil, bozuk ve DC seviyesi kayan bir dalga olur. Kenetleme için R_L·C ≫ T gerekir.' }, { q: 'İki kademeli Cockcroft–Walton (×4) yüksüzde yaklaşık ne verir? (V_p = 10 V, V_D = 0,7 V)', a: 'Her kademe ≈ 2V_p ekler, her diyot V_D kaybettirir: 4 × 10 − 4 × 0,7 = 37,2 V.' }] },
    ],
    setup() {
      const L = lab();
      const g = L.add('funcgen', { waveform: 'sine', freq: 50, amplitude: 5 }, -12, 0, 1);
      const r = L.add('resistor', { resistance: 1000 }, -6, -4);
      const d1 = L.add('diode', { model: '1N4148' }, 0, -1, 1);
      const b = L.add('dcsupply', { voltage: 0 }, 0, 4, 1);
      const d2 = L.add('diode', { model: '1N4148' }, 5, 1, 3);
      const sc = L.add('scope', { timeDiv: 0.005, vDiv1: 2, vDiv2: 2 }, 6, 8);
      d1.label = 'D1';
      d2.label = 'D2';
      b.label = 'V_bias';
      L.wire(L.T(g, 'Çıkış'), L.T(r, 0), 'red');
      L.wire(L.T(r, 1), L.T(d1, 'Anot'), 'orange');
      L.wire(L.T(d1, 'Katot'), L.T(b, '+'), 'orange');
      L.wire(L.T(b, '−'), L.T(g, 'GND'), 'black');
      L.wire(L.T(r, 1), L.T(d2, 'Katot'), 'orange');
      L.wire(L.T(d2, 'Anot'), L.T(g, 'GND'), 'black');
      L.wire(L.T(sc, 'CH1'), L.T(g, 'Çıkış'), 'yellow');
      L.wire(L.T(sc, 'CH2'), L.T(r, 1), 'blue');
      L.wire(L.T(sc, 'GND'), L.T(g, 'GND'), 'black');
      L.note('CH1: giriş (±5 V) · CH2: kırpılmış çıkış', 0, -8);
      return L.c;
    },
    setupText: '50 Hz, 5 V tepe sinüs → **1 kΩ** → çıkış. D1 (V_bias = 0 V üzerinden) ve ters yönlü D2 çıkışı toprağa göre sınırlıyor.',
    steps: [
      { kind: 'predict', text: 'V_bias = 0 V iken çıkış hangi aralıkta kalır?', options: ['−5 V … +5 V', '≈ −0,7 V … +0,7 V', '0 … 5 V', '0 V sabit'], answer: 1, why: 'Her iki yönde bir diyot iletime geçip çıkışı yaklaşık bir diyot düşümünde tutar.' },
      { kind: 'measure', text: 'CH2’nin tepe-tepe değeri (V)?', unit: 'V', answer: (x) => scopePP(x, first(x, 'scope'), 2) ?? 0, tol: 0.05, abs: 0.03, why: 'İki diyot düşümü: ≈ 2 × 0,68 V. Uçlar tam düz değil, üstel eğri yüzünden hafif yuvarlak.' },
      { text: '**V_bias**’ı ayarlayarak pozitif kırpma seviyesini **3,7 V ± 0,3 V** yap.', hint: 'Kırpma = V_bias + V_D → V_bias ≈ 3 V.', check: (x) => { const m = scopeMinMax(x, first(x, 'scope'), 2); return !!m && Math.abs(m.hi - 3.7) <= 0.3; }, why: 'Ayarlanabilir sınırlayıcı: negatif taraf hâlâ −0,7 V’ta.' },
      { kind: 'measure', text: 'Şimdi çıkışın en büyük değeri (V)?', unit: 'V', answer: (x) => scopeMinMax(x, first(x, 'scope'), 2)?.hi ?? 0, tol: 0.05, abs: 0.05, why: 'V_bias + V_D(i) — diyot akımı (5 − 3,7)/1k ≈ 1,3 mA tepede, V_D ≈ 0,62 V.' },
      { kind: 'calc', text: '5 V tepe girişli yarım dalga gerilim katlayıcının (Si diyot, 0,7 V) yüksüz DC çıkışı kaç V?', unit: 'V', answer: 2 * 5 - 2 * 0.7, tol: 0.02, why: '2 × 5 − 2 × 0,7 = 8,6 V.' },
      { kind: 'predict', text: 'Kenetleyici devresinde çıkışın tepe-tepe değeri girişe göre?', options: ['İki katı', 'Aynı (yalnız DC seviyesi kayar)', 'Yarısı', 'Sıfır'], answer: 1, why: 'Kondansatör yalnızca bir DC kayma ekler.' },
    ],
    quiz: [
      { q: 'Paralel kırpıcıda seri direncin görevi?', options: ['Kazanç', 'Diyot iletimdeyken fazla gerilimi üstlenmek ve akımı sınırlamak', 'Filtreleme', 'Kutuplama'], answer: 1, explain: 'Diyot kaynağı doğrudan kısa devre etmesin.' },
      { q: '10 V tepe sinüsü −0,7 V’un üstüne kenetleyen devrenin çıkışı yaklaşık hangi aralıkta?', options: ['−10 … +10 V', '−0,7 … +19,3 V', '0 … 10 V', '−19,3 … +0,7 V'], answer: 1, explain: 'Tepe-tepe 20 V korunur, alt uç −0,7 V’a oturur.' },
    ],
    summary: ['Paralel diyot + seri R: kırpıcı; seviye V_bias + V_D.', 'Seri C + paralel D: kenetleyici (DC kaydırma, tepe-tepe aynı).', 'Kenetleyici + tepe dedektörü: katlayıcı, ≈ 2V_p − 2V_D.'],
  },

  // ------------------------------------------------------------------ 17.3
  {
    id: 'l17-bjt-kutup',
    level: 17,
    title: '17.3 BJT DC kutuplama ve Q noktası',
    tagline: 'Gerilim bölücü + emetör direnci',
    duration: '35 dk',
    parts: ['DC kaynak (12 V)', 'NPN (BC547)', '4 direnç', 'Ampermetre', 'Voltmetre'],
    goals: ['Gerilim bölücü kutuplamayı Thevenin eşdeğeriyle çözmek', 'Q noktasını (I_C, V_CE) hesaplayıp ölçmek', 'Emetör direncinin β değişimine karşı kararlılık sağladığını göstermek'],
    theory: [
      { h: 'Neden kutuplama?' },
      { p: 'Bir fabrika aynı tip BC547’den bir günde binlercesini üretir ve her birinin akım kazancı β farklı çıkar. Bir mikrofon ön yükseltecini seri üretime sokacaksan devre, rafından hangi transistör gelirse gelsin aynı çalışmalıdır. Kutuplama tasarımının asıl işi budur: transistörü doğru bölgeye oturtmak ve oradan kaymamasını sağlamak.' },
      { p: 'Transistörün yükselteç olarak çalışması için **aktif bölgede** bir DC çalışma noktası (Q noktası) gerekir: B–E iletimde, B–C tıkalı. Q noktası çıkış salınımı için yer bırakacak şekilde, genellikle V_CE ≈ V_CC/2 civarında seçilir.' },
      { table: { head: ['Bölge', 'B–E eklemi', 'B–C eklemi', 'Davranış'], rows: [['Kesim', 'Tıkalı', 'Tıkalı', 'I_C ≈ 0: açık anahtar'], ['Aktif', 'İletimde', 'Tıkalı', 'I_C = β·I_B: yükselteç'], ['Doyum', 'İletimde', 'İletimde', 'V_CE ≈ 0,1–0,3 V: kapalı anahtar']] } },
      { h: 'Simülatördeki BJT modeli' },
      { p: `Simülatör Ebers–Moll taşıma modelini kullanır. Aktif bölgede I_C = I_S·e^(V_BE/V_T) (n = 1), I_B = I_C/β_F. Buradan **V_BE = V_T·ln(I_C/I_S)**: V_BE sabit 0,7 V değil, akımla logaritmik değişen bir gerilimdir. BC547 için I_S = ${fmt(BC547.Is * 1e14, 0)}·10⁻¹⁴ A, β_F = ${BC547.bf}; 2N2222 için I_S = ${fmt(Q2N2222.Is * 1e14, 0)}·10⁻¹⁴ A, β_F = ${Q2N2222.bf}.` },
      { table: { head: ['Parametre', 'Simülatör', 'Gerçek parça / ders kitabı'], rows: [['β (BC547)', `${BC547.bf}, her parçada aynı`, 'Kazanç grubuna göre geniş aralık (A, B, C grupları yaklaşık 110–800)'], ['β (2N2222)', `${Q2N2222.bf}`, 'Akıma ve sıcaklığa bağlı; veri sayfası bir aralık verir'], ['Early gerilimi V_A', 'Modellenmez (V_A = ∞): aktif bölgede eğriler tamamen yatay', 'Onlarca volt mertebesi; I_C, V_CE ile hafifçe artar'], ['Sıcaklık', 'Modellenmez (V_T sabit)', 'Sabit I_C’de V_BE ≈ −2 mV/°C; β sıcaklıkla artar'], ['Ters β (β_R)', `${BC547.br} (BC547)`, 'Küçük; doyumda önem kazanır']] } },
      { h: 'Gerilim bölücü analizi' },
      { fig: biasSketch, caption: 'Solda uygulama devresi. Sağda baz tarafı Thevenin eşdeğerine indirilmiş hâli: V_th kaynağı R_th üzerinden bazı sürer.' },
      { steps: ['Bölücüyü bazdan ayırıp Thevenin eşdeğerini bul: açık devre gerilimi V_th = V_CC·R2/(R1 + R2), kaynaklar sıfırlanınca görülen direnç R_th = R1 ‖ R2.', 'Baz–emetör çevresinde KGY yaz: V_th = I_B·R_th + V_BE + I_E·R_E.', 'Aktif bölgede I_E = I_B + I_C = (β + 1)·I_B; yerine koy: V_th − V_BE = I_B·[R_th + (β + 1)·R_E].', 'I_B’yi çek, I_C = β·I_B bul. V_BE, I_C’ye bağlı olduğundan gerekirse bir kez daha yinele.', 'Kollektör–emetör çevresi: V_CE = V_CC − I_C·R_C − I_E·R_E. V_CE > 0,3 V ise aktif bölge varsayımı doğrudur.'] },
      { formula: 'V_th = V_CC · R2/(R1+R2)      R_th = R1 ‖ R2\nI_B = (V_th − V_BE) / (R_th + (β+1)·R_E)      I_C = β·I_B\nV_CE = V_CC − I_C·R_C − I_E·R_E', where: `Bu devrede: V_th ≈ ${fmt(Q.vth, 3)} V, R_th ≈ ${fmt(Q.rth / 1000, 2)} kΩ, β = 250, V_BE ≈ ${fmt(Q_VBE, 2)} V → I_C ≈ ${fmt(Q.Ic * 1000, 2)} mA, V_CE ≈ ${fmt(Q.Vc - Q.Ve, 2)} V.` },
      { p: '(β + 1)·R_E terimine **yansıtılmış direnç** denir: bazdan bakınca emetördeki direnç β + 1 kat büyük görünür, çünkü emetörden baz akımının β + 1 katı akar. Benzetme: bir kaldıraç; ucu az itersin ama öbür uç büyük kuvvet görür. Benzetme şurada bozulur: kaldıraç iki yönde de çalışır, yansıtma ise yalnızca aktif bölgede, β sabitken geçerlidir.' },
      { fig: outPlot, caption: 'Simülatör modelinden hesaplanan BC547 çıkış eğrileri ve DC yük doğrusu I_C ≈ (12 − V_CE)/(R_C + R_E). Early etkisi modellenmediği için aktif bölgedeki eğriler yataydır; soldaki dik kısım doyum bölgesidir.' },
      { h: 'Kararlılık' },
      { p: '(β+1)·R_E ≫ R_th ise I_C ≈ (V_th − V_BE)/R_E olur: **β’dan neredeyse bağımsız**. Bu önemlidir çünkü aynı tip transistörlerde β 100–800 arasında dağılır ve sıcaklıkla artar. R_E bir **negatif geri besleme** elemanıdır: I_C artarsa V_E artar, V_BE azalır, I_C geri düşer.' },
      { p: `Türetme: I_C = β(V_th − V_BE)/(R_th + (β+1)R_E). Pay ve paydayı β’ya böl: I_C = (V_th − V_BE)/(R_th/β + (1 + 1/β)R_E). β büyüdükçe R_th/β ve 1/β terimleri küçülür; geriye (V_th − V_BE)/R_E kalır. Bu devrede β 250’den 150’ye inerse model I_C’de yalnızca %${fmt(SENS * 100, 1)} düşüş öngörür.` },
      { table: { head: ['Kutuplama', 'β’ya duyarlılık', 'Not'], rows: [['Sabit baz akımı (tek R_B)', 'Çok yüksek', 'I_C = β·I_B: β iki katına çıkarsa I_C de'], ['Kollektör geri beslemeli', 'Orta', 'R_B kollektörden'], ['Gerilim bölücü + R_E', 'Düşük', 'Endüstri standardı']] } },
      { box: 'tip', text: 'Hızlı tasarım kuralı: V_E ≈ V_CC/10, R2’den geçen akım ≈ 10·I_B, V_CE ≈ V_CC/2.' },
      { example: { title: 'Örnek 1: sabit baz akımlı kutuplamanın zaafı', q: '12 V, tek R_B = 1 MΩ ile baz sürülüyor, R_C = 2,2 kΩ, emetör doğrudan toprakta. V_BE ≈ 0,68 V al. β = 250 ve β = 150 için I_C ve V_CE nedir?', steps: [`I_B = (12 − 0,68)/1 MΩ = ${fmt(BX1_IB * 1e6, 2)} µA: β’dan bağımsız.`, `β = ${BX1_A.beta}: I_C = ${mA(BX1_A.ic)} mA, V_CE = 12 − 2,2k·I_C = ${fmt(12 - 2200 * BX1_A.ic, 2)} V.`, `β = ${BX1_B.beta}: I_C = ${mA(BX1_B.ic)} mA, V_CE = ${fmt(12 - 2200 * BX1_B.ic, 2)} V.`], result: `β %40 düşünce I_C de %40 düştü (${mA(BX1_A.ic)} → ${mA(BX1_B.ic)} mA) ve Q noktası ${fmt(12 - 2200 * BX1_A.ic, 1)} V’tan ${fmt(12 - 2200 * BX1_B.ic, 1)} V’a kaydı. Geri besleme olmadığı için I_C, β ile birebir orantılıdır.`, verify: [BX1_A.ic, 0.00283, 0.001] } },
      { example: { title: 'Örnek 2: gerilim bölücü, 9 V besleme', q: 'V_CC = 9 V, R1 = 33 kΩ, R2 = 10 kΩ, R_C = 1,8 kΩ, R_E = 680 Ω, BC547 (β = 250, I_S = 10⁻¹⁴ A). I_C ve V_CE’yi bul; yaklaşık formülle karşılaştır.', steps: [`V_th = 9·10/43 = ${fmt(BX2.vth, 3)} V, R_th = 33k ‖ 10k = ${fmt(BX2.rth / 1000, 2)} kΩ.`, `V_BE = 0,7 V ile ilk tahmin: I_B = (${fmt(BX2.vth, 3)} − 0,7)/(${fmt(BX2.rth / 1000, 2)}k + 251·680) ≈ ${fmt(((BX2.vth - 0.7) / (BX2.rth + 251 * 680)) * 1e6, 2)} µA.`, `V_BE = V_T·ln(I_C/I_S) ile güncelle: V_BE ≈ ${fmt(BX2.vbe, 3)} V, I_C ≈ ${mA(BX2.Ic, 3)} mA.`, `V_E = I_E·R_E ≈ ${fmt(BX2.Ve, 2)} V, V_C = 9 − I_C·1,8k ≈ ${fmt(BX2.Vc, 2)} V, V_CE ≈ ${fmt(BX2.Vce, 2)} V.`, `Yaklaşık formül (V_th − 0,7)/R_E = ${mA(BX2_APPROX, 2)} mA: farkın çoğu V_BE’nin 0,7 V değil ${fmt(BX2.vbe, 2)} V olmasından gelir.`], result: `I_C ≈ ${mA(BX2.Ic)} mA, V_CE ≈ ${fmt(BX2.Vce, 2)} V: aktif bölgede, iki yönde salınım payı var.`, verify: [BX2.Ic, 0.001991, 0.003] } },
      { example: { title: 'Örnek 3: uygulama devresi, R_E = 1 kΩ', q: 'Uygulama devresinde (12 V, R1 = 22k, R2 = 4,7k, R_C = 2,2k, BC547) R_E’yi 470 Ω yerine 1 kΩ yaparsan Q noktası ne olur?', steps: [`Bölücü aynı: V_th ≈ ${fmt(BX3.vth, 3)} V, R_th ≈ ${fmt(BX3.rth / 1000, 2)} kΩ.`, `Yansıtılmış direnç: (β + 1)·R_E = 251 kΩ ≫ R_th, yani I_C ≈ (V_th − V_BE)/R_E beklenir.`, `Yinelemeyle: V_BE ≈ ${fmt(BX3.vbe, 3)} V, I_C ≈ ${mA(BX3.Ic, 3)} mA.`, `V_CE = 12 − I_C·2,2k − I_E·1k ≈ ${fmt(BX3.Vce, 2)} V.`], result: `I_C ≈ ${mA(BX3.Ic)} mA, V_CE ≈ ${fmt(BX3.Vce, 2)} V. R_E büyüdükçe akım R_E ile ters orantılı küçülür, kararlılık artar ama Q noktası V_CC/2’nin üstüne çıkar.`, verify: [BX3.Ic, 0.0014208, 0.002] } },
      { box: 'mistake', text: 'I_E·R_E yerine I_B·R_E yazmak. Emetör direncinden baz akımı değil emetör akımı geçer; bazdan bakıldığında bu direnç (β + 1) kat büyük görünür.' },
      { box: 'mistake', text: 'Hesabı bitirip bölgeyi kontrol etmemek. V_CE 0,3 V’un altında çıktıysa transistör doyumdadır, I_C = β·I_B geçersizdir; devreyi doyum modeliyle (V_CE ≈ 0,2 V) yeniden çöz.' },
      { box: 'note', title: 'Gerçek dünyayla fark', text: 'Simülatörde β her BC547 için tam 250’dir ve sıcaklıkla değişmez; gerçek parçalarda kazanç grubu ve sıcaklık β’yı belirgin biçimde değiştirir. Bu yüzden simülatörde iki transistör değiştirince gördüğün küçük fark, gerçek devrede R_E’siz bir kutuplamada çok daha büyük olur. Early etkisi de modellenmez: gerçek transistörde I_C, V_CE ile hafifçe artar.' },
      { recap: ['Aktif bölge: B–E iletimde, B–C tıkalı; Q noktası genellikle V_CE ≈ V_CC/2.', 'Bölücüyü Thevenin’e indir, baz–emetör çevresinde KGY yaz: I_B = (V_th − V_BE)/(R_th + (β+1)R_E).', 'R_E bazdan (β + 1) kat büyük görünür; (β+1)R_E ≫ R_th ise I_C ≈ (V_th − V_BE)/R_E, β’dan bağımsız.', 'V_BE = V_T·ln(I_C/I_S): akımla logaritmik değişir, 0,7 V yalnızca bir başlangıç tahminidir.', 'Hesaptan sonra V_CE ile bölgeyi doğrula.'] },
      { check: [{ q: 'R_th’yi küçültmek (R1 ve R2’yi aynı oranda küçültmek) kararlılığa nasıl etki eder? Bedeli nedir?', a: 'R_th/β terimi küçülür, I_C β’ya daha az duyarlı olur. Bedeli: bölücü kaynaktan daha çok akım çeker ve yükseltecin giriş direnci düşer.' }, { q: 'Simülatörde V_CE’yi 2 V’tan 8 V’a çıkarırsan sabit I_B’de I_C neden değişmez?', a: 'Modelde Early etkisi yoktur (V_A = ∞); aktif bölgedeki çıkış eğrileri yataydır. Gerçek transistörde I_C biraz artardı.' }, { q: 'Örnek 2’de V_CC’yi 9 V’tan 12 V’a çıkarırsan I_C yaklaşık ne olur?', a: `V_th ≈ 12·10/43 ≈ ${fmt((12 * 10) / 43, 2)} V olur; I_C ≈ (V_th − V_BE)/R_E ≈ (${fmt((12 * 10) / 43, 2)} − 0,68)/680 ≈ ${mA(((12 * 10) / 43 - 0.68) / 680, 1)} mA. Akım yaklaşık V_th − V_BE ile orantılı artar, V_CC ile değil.` }, { q: 'Transistör doyumdaysa β’yı artırmak I_C’yi neden değiştirmez?', a: 'Doyumda I_C’yi transistör değil dış devre belirler: I_C ≈ (V_CC − V_CE,doy)/(R_C + R_E). Baz fazla akım alsa da kollektör daha fazla akım çekemez.' }] },
    ],
    setup() {
      const L = lab();
      const s = L.add('dcsupply', { voltage: 12 }, -12, 1, 1);
      const r1 = L.add('resistor', { resistance: 22000 }, -6, -3, 1);
      const r2 = L.add('resistor', { resistance: 4700 }, -6, 5, 1);
      const q = L.add('npn', { model: 'BC547' }, 0, 1);
      const am = L.add('ammeter', {}, 3, -6);
      const rc = L.add('resistor', { resistance: 2200 }, 3, -2, 1);
      const re = L.add('resistor', { resistance: 470 }, 2, 6, 1);
      const vce = L.add('voltmeter', {}, 8, 1, 1);
      r1.label = 'R1';
      r2.label = 'R2';
      rc.label = 'R_C';
      re.label = 'R_E';
      vce.label = 'V_CE';
      L.wire(L.T(s, '+'), L.T(r1, 0), 'red');
      L.wire(L.T(s, '+'), L.T(am, '+'), 'red');
      L.wire(L.T(am, '−'), L.T(rc, 0), 'red');
      L.wire(L.T(rc, 1), L.T(q, 'C'), 'orange');
      L.wire(L.T(r1, 1), L.T(q, 'B'), 'blue');
      L.wire(L.T(r2, 0), L.T(q, 'B'), 'blue');
      L.wire(L.T(q, 'E'), L.T(re, 0), 'green');
      L.wire(L.T(re, 1), L.T(s, '−'), 'black');
      L.wire(L.T(r2, 1), L.T(s, '−'), 'black');
      L.wire(L.T(vce, '+'), L.T(q, 'C'), 'orange');
      L.wire(L.T(vce, '−'), L.T(q, 'E'), 'green');
      L.note('R1 = 22k, R2 = 4,7k, R_C = 2,2k, R_E = 470 Ω', 0, -9);
      return L.c;
    },
    setupText: '12 V, gerilim bölücü kutuplamalı **BC547** (β ≈ 250). Ampermetre kollektör akımını, voltmetre V_CE’yi ölçüyor.',
    steps: [
      { kind: 'calc', text: 'Bölücünün Thevenin gerilimi V_th kaç V?', unit: 'V', answer: Q.vth, tol: 0.01, why: '12 · 4,7 / 26,7 ≈ 2,112 V.' },
      { kind: 'calc', text: 'β = 250, V_BE ≈ 0,68 V ile I_C kaç **mA**?', unit: 'mA', answer: Q.Ic * 1000, tol: 0.03, why: `(2,112 − 0,68)/(3873 + 251·470) × 250 ≈ ${fmt(Q.Ic * 1000, 2)} mA.` },
      { kind: 'measure', text: 'Ampermetredeki I_C (mA)?', unit: 'mA', answer: (x) => I(x, first(x, 'ammeter')) * 1000, tol: 0.03, abs: 0.02, why: 'El hesabı ile simülasyon uyuşuyor: model aynı Ebers–Moll denklemleri.' },
      { kind: 'measure', text: 'V_CE (V)?', unit: 'V', answer: (x) => V(x, first(x, 'voltmeter')), tol: 0.03, abs: 0.03, why: `≈ ${fmt(Q.Vc - Q.Ve, 2)} V: aktif bölgede, iki yönde salınım payı var.` },
      { text: 'Transistörü **2N2222** (β ≈ 150) ile değiştir. I_C’nin değişimini gözle.', hint: 'Transistörü seç → Model → 2N2222.', check: (x) => first(x, 'npn').props.model === '2N2222', why: `β %40 düştü ama I_C ≈ ${fmt(Q2.Ic * 1000, 2)} mA: yalnızca ~%${fmt(Math.abs(1 - Q2.Ic / Q.Ic) * 100, 0)} değişti. R_E’nin geri beslemesi işte bu.` },
      { kind: 'predict', text: 'R_E = 0 olsaydı (emetör doğrudan toprakta) β değişimi I_C’yi nasıl etkilerdi?', options: ['Hiç etkilemezdi', 'Çok etkilerdi; transistör doyuma da gidebilirdi', 'I_C sıfır olurdu'], answer: 1, why: 'Geri besleme yok: I_B’yi yalnız R_th belirler, I_C = β·I_B tamamen β’ya bağlı.' },
    ],
    quiz: [
      { q: 'NPN aktif bölgede hangi eklemler nasıl kutuplanır?', options: ['BE ileri, BC ileri', 'BE ileri, BC ters', 'BE ters, BC ileri', 'İkisi de ters'], answer: 1, explain: 'İkisi ileri: doyma; ikisi ters: kesim.' },
      { q: 'V_CC = 10 V, I_C = 2 mA, R_C = 2 kΩ, R_E = 500 Ω. V_CE ≈ ?', options: ['5 V', '6 V', '4 V', '9 V'], answer: 0, explain: '10 − 4 − 1 = 5 V (I_E ≈ I_C).' },
      { q: 'R_E’nin kutuplamaya etkisi?', options: ['Kazancı artırır', 'Q noktasını β ve sıcaklığa karşı kararlı kılar', 'Gürültüyü artırır', 'Hiç etkisi yok'], answer: 1, explain: 'Negatif DC geri besleme.' },
    ],
    summary: ['Bölücüyü Thevenin’e indir: V_th, R_th.', 'I_B = (V_th − V_BE)/(R_th + (β+1)R_E), I_C = βI_B.', '(β+1)R_E ≫ R_th → I_C ≈ (V_th − V_BE)/R_E: β’dan bağımsız.', 'Q noktası: V_CE ≈ V_CC/2 civarı.'],
  },

  // ------------------------------------------------------------------ 17.4
  {
    id: 'l17-ce',
    level: 17,
    title: '17.4 Ortak emetörlü yükselteç ve küçük sinyal modeli',
    tagline: 'A_v = −g_m · R_C',
    duration: '40 dk',
    parts: ['17.3’teki kutuplama', 'Kuplaj kondansatörü', 'Emetör baypas kondansatörü', 'Sinyal jeneratörü', 'Osiloskop'],
    goals: ['Hibrit-π modelinin parametrelerini (g_m, r_π, r_e) Q noktasından hesaplamak', 'Ortak emetör kazancını hesaplayıp osiloskopla ölçmek', 'Emetör baypasının kazanca etkisini açıklamak'],
    theory: [
      { h: 'Neden önemli?' },
      { p: 'Bir dinamik mikrofon konuşurken birkaç milivolt üretir; bir hoparlör sürücüsü ya da bir ADC ise volt mertebesinde sinyal ister. Aradaki yüzlerce katlık farkı kapatmanın en eski ve hâlâ en yaygın yolu ortak emetörlü yükselteçtir. Bu derste transistörün o kazancı nereden aldığını, kazancın neden işaretinin eksi olduğunu ve neden bazen bilerek kazançtan vazgeçildiğini türeteceksin.' },
      { h: 'Küçük sinyal fikri' },
      { p: 'Süperpozisyon (14.3) doğrusal olmayan devrede **küçük** sinyaller için yaklaşık olarak kullanılır: DC kutuplama Q noktasını belirler, küçük AC sinyal bu noktanın etrafında doğrusal davranır. Transistör, Q noktasındaki eğimlerle tanımlanan doğrusal bir modelle değiştirilir.' },
      { p: 'Gösterim: büyük harf ve büyük alt indis DC değeri (I_C), küçük harf ve küçük alt indis yalnız AC kısmı (i_c), küçük harf ve büyük alt indis toplamı (i_C = I_C + i_c) gösterir.' },
      { h: 'g_m ve r_π’nin türetilmesi' },
      { steps: ['Aktif bölgede i_C = I_S·e^(v_BE/V_T). Toplam gerilimi DC ve AC kısma ayır: v_BE = V_BE + v_be.', 'i_C = I_S·e^(V_BE/V_T)·e^(v_be/V_T) = I_C·e^(v_be/V_T).', 'Küçük x için e^x ≈ 1 + x: i_C ≈ I_C + (I_C/V_T)·v_be. AC kısım i_c = g_m·v_be, buradan g_m = I_C/V_T.', 'Baz akımı i_b = i_c/β = (g_m/β)·v_be olduğundan bazdan görülen direnç r_π = v_be/i_b = β/g_m.', 'Emetörden görülen direnç: i_e = (β+1)·i_b ⇒ r_e = v_be/i_e = r_π/(β+1) ≈ 1/g_m.'] },
      { formula: 'g_m = I_C / V_T      r_π = β / g_m      r_e = 1 / g_m ≈ V_T / I_E', where: `I_C ≈ ${fmt(Q.Ic * 1000, 2)} mA → g_m ≈ ${fmt(GM * 1000, 0)} mS, r_e ≈ ${fmt(1 / GM, 1)} Ω, r_π ≈ ${fmt(250 / GM / 1000, 2)} kΩ.` },
      { fig: tanPlot, caption: 'BC547 modelinin i_C–v_BE eğrisi ve Q noktasındaki teğet. Teğetin eğimi g_m’dir; Q’dan birkaç mV uzakta eğri ile teğet hâlâ çakışır, birkaç on mV’ta ayrılır.' },
      { p: 'Dikkat: g_m yalnızca I_C’ye bağlıdır, transistörün tipine ya da β’ya bağlı değildir. Aynı akımda bir BC547 ile bir güç transistörünün g_m’si aynıdır; β yalnızca r_π’yi, yani giriş direncini değiştirir.' },
      { h: 'Hibrit-π eşdeğeri ve kazanç' },
      { fig: hybridPi, caption: 'Baypaslı ortak emetör katının küçük sinyal eşdeğeri. AC’de V_CC ve baypaslı emetör toprak sayılır; R_C bu yüzden kollektörden toprağa bağlıdır. Bölücünün R_th’si girişte r_π’ye paraleldir (çizilmedi). Simülatörde r_o (Early direnci) yoktur.' },
      { p: 'Şekilden kazanç doğrudan okunur: v_π = v_giriş, kollektöre giren akım −g_m·v_π olduğundan v_çıkış = −g_m·v_π·R_C. Eksi işaretin anlamı: giriş artınca i_c artar, R_C’deki düşüm büyür, kollektör gerilimi iner.' },
      { formula: 'R_E baypaslı:    A_v = v_çıkış / v_giriş ≈ −g_m · R_C\nBaypassız:      A_v ≈ −R_C / (r_e + R_E) ≈ −R_C / R_E', where: `Baypaslı ≈ −${fmt(GM * 2200, 0)}, baypassız ≈ −${fmt(2200 / (470 + 1 / GM), 2)}. Eksi işaret: çıkış girişle 180° ters fazlı.` },
      { p: 'Baypassız durumun türetmesi: R_E’den (β+1)·i_b akar, giriş çevresi v_giriş = i_b·r_π + (β+1)·i_b·R_E verir. v_çıkış = −β·i_b·R_C olduğundan A_v = −β·R_C/(r_π + (β+1)·R_E). Pay ve paydayı β+1’e böl, β/(β+1) ≈ 1 al: A_v ≈ −R_C/(r_e + R_E).' },
      { p: 'Baypas kondansatörü AC’de R_E’yi kısa devre eder: DC kararlılık korunur, AC kazanç büyür. Ama kazanç artık g_m’ye, yani sıcaklığa ve I_C’ye bağlıdır ve büyük sinyallerde **bozulma** (distorsiyon) artar. R_E’nin bir kısmını baypaslamak ikisi arasında bir uzlaşmadır.' },
      { table: { head: ['Parametre', 'Baypaslı', 'Baypassız'], rows: [['Gerilim kazancı', 'Çok yüksek (~ −250)', 'Düşük (~ −4,6)'], ['Giriş direnci', 'R_th ‖ r_π (≈ 1,4 kΩ)', 'R_th ‖ (β+1)(r_e+R_E) (≈ 3,8 kΩ)'], ['Doğrusallık', 'Zayıf', 'İyi'], ['β/sıcaklık bağımlılığı', 'Yüksek', 'Düşük']] } },
      { h: 'Küçük ne kadar küçük?' },
      { p: `e^x ≈ 1 + x yaklaşımının hatası x²/2 terimidir. Uygulamadaki 4 mV tepe giriş için x = 4/25,85 ≈ ${fmt(CE_X, 3)}. Tam üstel ile i_c pozitif tepede I_C’nin %${fmt(CE_UP * 100, 1)}’i kadar artar, negatif tepede yalnızca %${fmt(CE_DN * 100, 1)}’i kadar azalır. Çıkış artık simetrik değildir: ikinci harmonik bozulma bu asimetriden doğar. Tepe-tepe değer ise doğrusal tahmine çok yakın kalır.` },
      { example: { title: 'Örnek 1: hibrit-π parametreleri', q: 'Bir BJT I_C = 2 mA’de çalışıyor, β = 200. g_m, r_π ve r_e kaç?', steps: [`g_m = I_C/V_T = 2 mA / 25,85 mV ≈ ${fmt(EX1_GM * 1000, 1)} mS.`, `r_π = β/g_m = 200 / ${fmt(EX1_GM * 1000, 1)} mS ≈ ${fmt(EX1_RPI / 1000, 3)} kΩ.`, `r_e = r_π/(β+1) ≈ ${fmt(EX1_RPI / 201, 1)} Ω (≈ 1/g_m = ${fmt(1 / EX1_GM, 1)} Ω).`], result: `g_m ≈ ${fmt(EX1_GM * 1000, 1)} mS, r_π ≈ ${fmt(EX1_RPI / 1000, 2)} kΩ, r_e ≈ ${fmt(1 / EX1_GM, 1)} Ω. Akım iki katına çıksa g_m iki katına çıkar, r_π ve r_e yarıya iner.`, verify: [EX1_RPI, 2585, 0.001] } },
      { example: { title: 'Örnek 2: uygulama devresi, R_E = 1 kΩ', q: 'Uygulama devresinde R_E’yi 1 kΩ yaparsan (17.3 Örnek 3’teki Q noktası) baypaslı ve baypassız kazanç ne olur?', steps: [`17.3 Örnek 3’ten I_C ≈ ${mA(BX3.Ic, 3)} mA.`, `g_m = I_C/V_T ≈ ${fmt(EX2_GM * 1000, 1)} mS, r_e = 1/g_m ≈ ${fmt(1 / EX2_GM, 1)} Ω.`, `Baypaslı: |A_v| = g_m·R_C = ${fmt(EX2_GM * 1000, 1)} mS · 2,2 kΩ ≈ ${fmt(EX2_AV, 0)}.`, `Baypassız: |A_v| = R_C/(r_e + R_E) = 2200/(${fmt(1 / EX2_GM, 1)} + 1000) ≈ ${fmt(EX2_AV_NB, 2)}.`], result: `Baypaslı kazanç ≈ −${fmt(EX2_AV, 0)}, baypassız ≈ −${fmt(EX2_AV_NB, 2)}. Akım düştüğü için baypaslı kazanç küçüldü; baypassız kazanç ise neredeyse yalnızca R_C/R_E oranına bağlı.`, verify: [EX2_AV, 120.9, 0.003] } },
      { example: { title: 'Örnek 3: kaynak ve yük dirençleriyle toplam kazanç', q: 'I_C = 2 mA, β = 200 olan baypaslı bir katta R_th = 8 kΩ, R_C = 3,3 kΩ. Girişi 600 Ω iç dirençli bir kaynak sürüyor, çıkışa 10 kΩ yük bağlanmış. v_çıkış/v_kaynak nedir?', steps: [`Giriş direnci: R_giriş = R_th ‖ r_π = 8k ‖ ${fmt(EX1_RPI / 1000, 3)}k ≈ ${fmt(EX3_RIN / 1000, 3)} kΩ.`, `Girişteki bölücü: v_be/v_kaynak = R_giriş/(R_giriş + 600) ≈ ${fmt(EX3_DIV, 3)}.`, `Yük, R_C’ye AC’de paraleldir: R_C ‖ R_L = ${fmt(EX3_RCL / 1000, 3)} kΩ ⇒ |v_çıkış/v_be| = g_m·(R_C ‖ R_L) ≈ ${fmt(EX3_AV, 1)}.`, `Toplam: ${fmt(EX3_DIV, 3)} · ${fmt(EX3_AV, 1)} ≈ ${fmt(EX3_TOT, 1)}.`], result: `v_çıkış/v_kaynak ≈ −${fmt(EX3_TOT, 0)}. Yüksüz ve ideal kaynakla hesaplanan g_m·R_C ≈ ${fmt(EX1_GM * 3300, 0)} değerinden belirgin biçimde düşük: hem kaynak direnci hem yük kazançtan pay alır.`, verify: [EX3_TOT, 146.87, 0.002] } },
      { box: 'mistake', text: 'Girişe büyük sinyal vermek: baypaslı yükselteçte 20 mV’luk giriş bile 5 V’luk çıkış salınımı ister; transistör kesime/doyuma girer ve dalga kırpılır. Küçük sinyal modeli yalnızca v_be ≪ V_T için geçerlidir.' },
      { box: 'mistake', text: 'Kazancı artırmak için yalnız R_C’yi büyütmek. R_C büyüdükçe I_C·R_C artar, kollektör DC gerilimi düşer ve V_CE azalır; çıkışın aşağı salınım payı biter ve dalga dipte doyuma girer. Kazanç ile salınım payı birlikte tasarlanır.' },
      { box: 'mistake', text: 'g_m hesabında I_C yerine I_B ya da mA yerine A karıştırmak. g_m = I_C/V_T, mA/mV = S: 1 mA için yaklaşık 38,7 mS.' },
      { box: 'note', title: 'Gerçek dünyayla fark', text: 'Simülatördeki BJT modelinde eklem kapasiteleri ve baz yayılma direnci **modellenmez**; bu yüzden kazanç frekansla düşmez. Gerçek bir ortak emetör katında Miller etkisi yüksek frekansta kazancı azaltır. Early etkisi de olmadığı için çıkış direnci r_o sonsuzdur; gerçek devrede R_C ‖ r_o kazancı biraz düşürür.' },
      { recap: ['Küçük sinyal: Q etrafında üstel eğrinin teğeti; e^x ≈ 1 + x, x = v_be/V_T ≪ 1 olmalı.', 'g_m = I_C/V_T yalnızca akıma bağlı; r_π = β/g_m, r_e ≈ 1/g_m.', 'Baypaslı A_v ≈ −g_m·R_C; baypassız A_v ≈ −R_C/(r_e + R_E) ≈ −R_C/R_E.', 'Toplam kazanç için girişteki bölücüyü ve R_C ‖ R_L’yi hesaba kat.', 'Kazanç ile doğrusallık, kararlılık ve salınım payı arasında ödünleşim vardır.'] },
      { check: [{ q: 'I_C’yi iki katına çıkarırsan baypaslı kazanç ve giriş direnci nasıl değişir?', a: 'g_m iki katına çıkar, A_v ≈ −g_m·R_C de iki katına çıkar (R_C aynı ve transistör aktif kalırsa). r_π = β/g_m yarıya iner, giriş direnci düşer.' }, { q: 'R_E’nin yarısını baypaslarsan kazanç nedir? (R_E1 baypassız, R_E2 baypaslı)', a: 'AC’de yalnız baypassız kısım kalır: A_v ≈ −R_C/(r_e + R_E1). DC’de ise R_E1 + R_E2 toplamı kararlılığı sağlamaya devam eder.' }, { q: 'Hibrit-π modelinde β neden kazanç formülünde (baypaslı) görünmez?', a: 'Kazanç g_m·R_C’dir ve g_m yalnızca I_C’ye bağlıdır. β yalnızca r_π’yi, yani girişin çektiği akımı belirler; kaynak ideal değilse toplam kazançta dolaylı etkisi olur.' }, { q: 'v_be tepe değeri 10 mV olursa (x ≈ 0,387) çıkışın pozitif ve negatif yarı dalgaları nasıl farklılaşır?', a: 'e^0,387 − 1 ≈ 0,47 ve 1 − e^−0,387 ≈ 0,32: i_c bir yönde %47 artarken öbür yönde %32 azalır. Kollektörde aşağı salınım yukarıdakinden belirgin biçimde büyük olur; bozulma gözle görülür.' }] },
    ],
    setup() {
      const L = lab();
      const s = L.add('dcsupply', { voltage: 12 }, -12, 6, 1);
      const g = L.add('funcgen', { waveform: 'sine', freq: 500, amplitude: 0.004 }, -13, -3, 1);
      const cin = L.add('electrolytic', { capacitance: 10, ratedVoltage: 16 }, -8, -3);
      const r1 = L.add('resistor', { resistance: 22000 }, -4, -6, 1);
      const r2 = L.add('resistor', { resistance: 4700 }, -4, 3, 1);
      const q = L.add('npn', { model: 'BC547' }, 1, -1);
      const rc = L.add('resistor', { resistance: 2200 }, 4, -6, 1);
      const re = L.add('resistor', { resistance: 470 }, 3, 4, 1);
      const sw = L.add('switch', { closed: true }, 7, 3, 1);
      const ce = L.add('electrolytic', { capacitance: 1000, ratedVoltage: 16 }, 7, 7, 1);
      const sc = L.add('scope', { timeDiv: 0.001, vDiv1: 0.005, vDiv2: 1 }, 10, -4);
      cin.label = 'C_giriş';
      ce.label = 'C_E (baypas)';
      sw.label = 'Baypas';
      rc.label = 'R_C';
      re.label = 'R_E';
      L.wire(L.T(s, '+'), L.T(r1, 0), 'red');
      L.wire(L.T(s, '+'), L.T(rc, 0), 'red');
      L.wire(L.T(rc, 1), L.T(q, 'C'), 'orange');
      L.wire(L.T(r1, 1), L.T(q, 'B'), 'blue');
      L.wire(L.T(r2, 0), L.T(q, 'B'), 'blue');
      L.wire(L.T(q, 'E'), L.T(re, 0), 'green');
      L.wire(L.T(re, 1), L.T(s, '−'), 'black');
      L.wire(L.T(r2, 1), L.T(s, '−'), 'black');
      L.wire(L.T(q, 'E'), L.T(sw, 0), 'green');
      L.wire(L.T(sw, 1), L.T(ce, '+'), 'green');
      L.wire(L.T(ce, '−'), L.T(s, '−'), 'black');
      L.wire(L.T(g, 'Çıkış'), L.T(cin, '−'), 'yellow');
      L.wire(L.T(cin, '+'), L.T(q, 'B'), 'blue');
      L.wire(L.T(g, 'GND'), L.T(s, '−'), 'black');
      L.wire(L.T(sc, 'CH1'), L.T(g, 'Çıkış'), 'yellow');
      L.wire(L.T(sc, 'CH2'), L.T(q, 'C'), 'orange');
      L.wire(L.T(sc, 'GND'), L.T(s, '−'), 'black');
      L.note('CH1: giriş (4 mV tepe, 500 Hz) · CH2: kollektör', 0, -10);
      return L.c;
    },
    setupText: '17.3’teki kutuplama + **4 mV tepe, 500 Hz** giriş (10 µF kuplaj) + R_E’ye paralel **1000 µF baypas** (anahtar kapalı). CH1 giriş, CH2 kollektör.',
    steps: [
      { kind: 'calc', text: 'g_m = I_C / V_T kaç **mS**? (I_C’yi 17.3’ten al, V_T = 25,85 mV)', unit: 'mS', answer: GM * 1000, tol: 0.04, why: `${fmt(Q.Ic * 1000, 2)} mA / 25,85 mV ≈ ${fmt(GM * 1000, 0)} mS.` },
      { kind: 'calc', text: 'Baypaslı kazancın büyüklüğü |A_v| = g_m · R_C?', unit: '', answer: GM * 2200, tol: 0.04, why: `${fmt(GM * 1000, 0)} mS × 2,2 kΩ ≈ ${fmt(GM * 2200, 0)}.` },
      { kind: 'measure', text: 'Osiloskopta kazancı ölç: CH2 tepe-tepe / CH1 tepe-tepe.', unit: '', answer: (x) => scopeGain(x), tol: 0.12, why: 'Çıkış ≈ 2 V tepe-tepe; teoriye çok yakın, hatta biraz yüksek çıkar: 4 mV bile tam “küçük” değil ve üstel eğri tepe-tepe değeri hafifçe büyütür (baypasın 500 Hz’deki 0,3 Ω reaktansı ise kazancı çok az düşürür).' },
      { kind: 'observe', text: 'CH1 ve CH2’yi karşılaştır: girişin tepesinde çıkış dipte.', why: 'Ortak emetör eviricidir: v_be artınca i_c artar, R_C’deki düşüm artar, v_C düşer.' },
      { text: '**Baypas** anahtarını aç (C_E devreden çıksın).', check: (x) => !first(x, 'switch').props.closed && scopeGain(x) < 20, why: `Kazanç ≈ R_C/(r_e + R_E) ≈ ${fmt(2200 / (470 + 1 / GM), 1)}’e düştü: dalga şekli artık bozulmasız ama küçük.` },
      { kind: 'measure', text: 'Baypassız kazanç (CH2/CH1 tepe-tepe)?', unit: '', answer: (x) => scopeGain(x), tol: 0.1, why: 'R_E’deki AC geri besleme kazancı R_C/R_E’ye sabitledi: g_m’den (yani sıcaklıktan) bağımsız.' },
    ],
    quiz: [
      { q: 'I_C = 1 mA iken g_m?', options: ['1 mS', '≈ 38,7 mS', '25 mS', '≈ 387 mS'], answer: 1, explain: '1 mA / 25,85 mV.' },
      { q: 'Ortak emetör yükseltecinde giriş ile çıkış arasındaki faz?', options: ['0°', '90°', '180°', '45°'], answer: 2, explain: 'Evirici.' },
      { q: 'R_C = 4,7 kΩ, R_E = 1 kΩ (baypassız). Kazanç yaklaşık?', options: ['−4,7', '−47', '−470', '−1'], answer: 0, explain: '−R_C/R_E.' },
    ],
    summary: ['Küçük sinyal: Q noktası etrafında doğrusal model.', 'g_m = I_C/V_T, r_π = β/g_m, r_e = 1/g_m.', 'Baypaslı A_v ≈ −g_m·R_C, baypassız ≈ −R_C/R_E.', 'Kazanç ↔ doğrusallık ve kararlılık ödünleşimi.'],
  },

  // ------------------------------------------------------------------ 17.5
  {
    id: 'l17-mosfet',
    level: 17,
    title: '17.5 MOSFET kutuplama ve ortak kaynaklı yükselteç',
    tagline: 'Kare yasası ve g_m = 2I_D / V_ov',
    duration: '35 dk',
    parts: ['DC kaynak (12 V)', 'N-MOSFET (2N7000)', 'Dirençler', 'Kondansatörler', 'Sinyal jeneratörü', 'Osiloskop'],
    goals: ['Doyma bölgesi kare yasasıyla I_D’yi hesaplamak', 'Kaynak dirençli kutuplamayı çözmek', 'MOSFET’in g_m’sini bulup ortak kaynak kazancını ölçmek ve BJT ile karşılaştırmak'],
    theory: [
      { h: 'Neden önemli?' },
      { p: 'Telefonundaki işlemcide milyarlarca MOSFET var; her mantık kapısı, her bellek hücresi bu elemandan yapılır. Analog tarafta da MOSFET’in en büyük üstünlüğü kapısının neredeyse hiç akım çekmemesidir: pH probu ya da piezo sensör gibi çok yüksek iç dirençli bir kaynağı yüklemeden yükseltebilir. Bu derste aynı ortak emetör fikrini MOSFET’e taşıyacak ve iki elemanın g_m’sinin neden farklı olduğunu türeteceksin.' },
      { h: 'Kare yasası' },
      { p: 'Kapıya V_th’den büyük bir gerilim uygulanınca oksidin altında ince bir elektron kanalı oluşur. Kanaldaki yük, kapı ile kanal arasındaki gerilimin eşiği aşan kısmıyla orantılıdır: birim uzunluk başına Q(x) = C_ox·W·(V_GS − V(x) − V_th). Burada V(x), kaynaktan x uzaklıkta kanalın gerilimidir; C_ox birim alan başına oksit kapasitesi, W kanal genişliği, L kanal boyudur.' },
      { steps: ['Akım = yük × hız. Elektron hızı µ_n·dV/dx olduğundan I_D = µ_n·C_ox·W·(V_GS − V(x) − V_th)·dV/dx.', 'Her iki tarafı x = 0’dan L’ye, V = 0’dan V_DS’ye entegre et: I_D·L = µ_n·C_ox·W·[(V_GS − V_th)·V_DS − V_DS²/2].', 'k = µ_n·C_ox·W/L tanımıyla triyot bölge formülü çıkar: I_D = k·(V_ov·V_DS − V_DS²/2).', 'V_DS = V_ov olduğunda akaç ucunda kanal yükü sıfıra iner (kısılma). Daha büyük V_DS akımı artırmaz; formüle V_DS = V_ov koy: I_D = (k/2)·V_ov².', 'Kısılma noktasının kanal boyunca biraz kayması, gerçekte akımı V_DS ile hafifçe artırır: bunu (1 + λV_DS) çarpanı temsil eder.'] },
      { formula: 'Doyma (V_DS ≥ V_GS − V_th):   I_D = (k/2) · (V_GS − V_th)² · (1 + λV_DS)\nTriyot (V_DS < V_ov):        I_D = k · (V_ov·V_DS − V_DS²/2)', where: 'V_ov = V_GS − V_th: aşırı sürme gerilimi. 2N7000 modeli: V_th = 2,1 V, k = 0,3 A/V², λ = 0,01 V⁻¹.' },
      { fig: mosOut, caption: 'Simülatördeki 2N7000 modelinin çıkış eğrileri. Kesikli eğri V_DS = V_ov sınırıdır: solu triyot, sağı doyma. Doymada eğriler λ = 0,01 V⁻¹ yüzünden çok hafif eğimlidir.' },
      { box: 'warn', title: 'Terim karışıklığı', text: 'MOSFET’te “doyma” (saturation), akımın V_DS’ye artık bağlı olmadığı bölgedir ve yükselteç burada çalışır. BJT’de “doyum” ise iki eklemin de iletimde olduğu, anahtarın kapalı olduğu bölgedir. Adlar benzer, anlamlar neredeyse terstir.' },
      { table: { head: ['Parametre', 'Simülatör (2N7000)', 'Gerçek parça / ders kitabı'], rows: [['V_th', `${fmt(VTHM, 1)} V, sabit`, 'Veri sayfası geniş bir aralık verir (yaklaşık 0,8–3 V); parçadan parçaya değişir'], ['k', `${fmt(KM, 1)} A/V² (I_D = (k/2)·V_ov²)`, 'Veri sayfasında doğrudan verilmez. Bazı kitaplar K = k/2 kullanır (I_D = K·V_ov²): aynı parça için K = ' + fmt(KM / 2, 2) + ' A/V²'], ['λ', `${fmt(LAMBDA, 2)} V⁻¹, tüm MOSFET modellerinde aynı`, 'Kanal boyuna bağlı; ders kitabı örneklerinde çoğu zaman 0 alınır'], ['V_GS < V_th', 'I_D = 0 (eşik altı akım modellenmez)', 'Üstel olarak azalan küçük bir eşik altı akımı vardır'], ['Gövde diyotu', 'Var (1N4007 parametreleriyle)', 'Var; parçaya özgü']] } },
      { h: 'Kaynak dirençli kutuplama' },
      { p: 'Kapı akımı sıfır olduğu için bölücü yüksüzdür: V_G = V_DD·R2/(R1+R2). V_GS = V_G − I_D·R_S konulunca I_D için **ikinci derece denklem** çıkar; iki kökten V_GS > V_th olanı geçerlidir.' },
      { p: 'Türetme: bilinmeyeni V_ov seç. V_GS = V_G − I_D·R_S ve I_D = (k/2)·V_ov² ise V_ov + V_th = V_G − (k/2)·R_S·V_ov². Düzenle: (k·R_S/2)·V_ov² + V_ov − (V_G − V_th) = 0. Pozitif kök:' },
      { formula: 'V_ov = [−1 + √(1 + 2·k·R_S·(V_G − V_th))] / (k·R_S)      I_D = (k/2)·V_ov²', where: 'Negatif kök V_ov < 0, yani V_GS < V_th verir: transistör kesimde olurdu, akım sıfır olurdu. Bu yüzden fiziksel değildir. λ bu çözümde ihmal edilir.' },
      { p: `Bu devrede V_G ≈ ${fmt(VG5, 3)} V, R_S = 470 Ω → I_D ≈ ${fmt(ID5 * 1000, 2)} mA, V_ov ≈ ${fmt(VOV5, 3)} V.` },
      { fig: mosTransfer, caption: 'Grafik çözüm: MOSFET’in aktarım eğrisi ile kaynak direncinin doğrusu I_D = (V_G − V_GS)/R_S’nin kesişimi Q noktasıdır. R_S büyürse doğru yatıklaşır, Q daha düşük akıma kayar.' },
      { p: 'R_S, BJT’deki R_E ile aynı işi görür: I_D artarsa V_S yükselir, V_GS küçülür, akım geri düşer. V_th’nin parçadan parçaya geniş değiştiği gerçek MOSFET’lerde bu geri besleme daha da önemlidir.' },
      { h: 'g_m ve kazanç' },
      { formula: 'g_m = ∂I_D/∂V_GS = k·V_ov = 2·I_D / V_ov      A_v ≈ −g_m · R_D  (R_S baypaslı)', where: `g_m ≈ ${fmt(GM5 * 1000, 1)} mS → A_v ≈ −${fmt(GM5 * 1000, 1)}.` },
      { p: `Türetme: I_D = (k/2)·V_ov²’nin V_GS’ye göre türevi k·V_ov’dir. k = 2I_D/V_ov² yerine konunca g_m = 2I_D/V_ov, V_ov = √(2I_D/k) konunca g_m = √(2k·I_D) bulunur. BJT ile karşılaştır: BJT’de g_m akımla doğru orantılı, MOSFET’te akımın kareköküyle artar. Bu devredeki akımda bir BJT’nin g_m’si (I_D/V_T) yaklaşık ${fmt(GM_RATIO, 1)} kat daha büyük olurdu, çünkü V_ov/2 ≈ ${fmt(VOV5 * 500, 0)} mV, V_T’den büyüktür.` },
      { table: { head: ['Özellik', 'BJT', 'MOSFET'], rows: [['Kontrol', 'Akım (I_B)', 'Gerilim (V_GS), kapı akımı ≈ 0'], ['g_m', 'I_C / V_T (doğrusal)', '2I_D / V_ov (√I_D ile)'], ['Aynı akımda g_m', 'Daha büyük', 'Daha küçük (V_ov ≫ V_T)'], ['Giriş direnci', 'r_π (kΩ)', 'Çok yüksek (GΩ)']] } },
      { box: 'tip', text: 'Bu derste kullanılan 2N7000’in k’sı büyük olduğu için küçük V_ov’da bile yüksek g_m elde ediliyor. Tümleşik devrelerdeki küçük MOSFET’lerde k ≈ µA/V²–mA/V² mertebesindedir.' },
      { example: { title: 'Örnek 1: doyma bölgesi akımı', q: `2N7000 modeli (V_th = ${fmt(VTHM, 1)} V, k = ${fmt(KM, 1)} A/V²) V_GS = 2,5 V, V_DS = 5 V ile sürülüyor. Hangi bölgede çalışır, I_D kaç mA?`, steps: [`V_ov = 2,5 − ${fmt(VTHM, 1)} = ${fmt(MX1_VOV, 1)} V. V_DS = 5 V ≥ V_ov olduğundan doyma.`, `λ’sız: I_D = (k/2)·V_ov² = ${fmt(KM / 2, 2)} · ${fmt(MX1_VOV, 1)}² = ${mA(MX1_ID, 1)} mA.`, `λ ile: ${mA(MX1_ID, 1)} mA · (1 + ${fmt(LAMBDA, 2)} · 5) = ${mA(MX1_ID_L, 1)} mA.`], result: `I_D ≈ ${mA(MX1_ID_L, 1)} mA (λ ihmal edilirse ${mA(MX1_ID, 0)} mA). λ’nın etkisi burada %${fmt(LAMBDA * 5 * 100, 0)}.`, verify: [MX1_ID, 0.024, 0.001] } },
      { example: { title: 'Örnek 2: uygulama devresi, R_S = 1 kΩ', q: `Uygulama devresinde (V_G ≈ ${fmt(VG5, 3)} V, R_D = 1 kΩ) R_S’yi 470 Ω yerine 1 kΩ yaparsan I_D, V_DS ve g_m ne olur?`, steps: [`V_G − V_th = ${fmt(VG5 - VTHM, 3)} V, k·R_S = ${fmt(KM * 1000, 0)} V⁻¹.`, `V_ov = [−1 + √(1 + 2·${fmt(KM * 1000, 0)}·${fmt(VG5 - VTHM, 3)})]/${fmt(KM * 1000, 0)} ≈ ${fmt(MX2_VOV, 4)} V.`, `I_D = (k/2)·V_ov² ≈ ${mA(MX2_ID, 3)} mA. Kontrol: V_GS = V_G − I_D·R_S ≈ ${fmt(VG5 - MX2_ID * 1000, 3)} V = V_th + V_ov.`, `V_DS = 12 − I_D·(R_D + R_S) ≈ ${fmt(MX2_VDS, 2)} V ≥ V_ov: doymada.`, `g_m = k·V_ov ≈ ${fmt(MX2_GM * 1000, 1)} mS.`], result: `I_D ≈ ${mA(MX2_ID, 3)} mA, V_DS ≈ ${fmt(MX2_VDS, 2)} V, g_m ≈ ${fmt(MX2_GM * 1000, 1)} mS. Simülatör λ = ${fmt(LAMBDA, 2)} V⁻¹ yüzünden akımı yaklaşık %0,5 daha büyük gösterir.`, verify: [MX2_ID, 0.0026249, 0.002] } },
      { example: { title: 'Örnek 3: hedef akım için R_S tasarımı', q: `Aynı bölücüyle (V_G ≈ ${fmt(VG5, 3)} V) 2N7000’den I_D = 2 mA geçirmek istiyorsun, R_D = 2,2 kΩ. R_S ne olmalı, baypaslı kazanç ne olur?`, steps: [`V_ov = √(2I_D/k) = √(2 · 2 mA / ${fmt(KM, 1)}) ≈ ${fmt(MX3_VOV * 1000, 1)} mV.`, `V_GS = V_th + V_ov ≈ ${fmt(VTHM + MX3_VOV, 3)} V; R_S = (V_G − V_GS)/I_D ≈ ${fmt(MX3_RS / 1000, 2)} kΩ.`, `Bölge kontrolü: V_DS = 12 − 2 mA·(2,2k + ${fmt(MX3_RS / 1000, 2)}k) ≈ ${fmt(MX3_VDS, 2)} V ≫ V_ov.`, `g_m = 2I_D/V_ov ≈ ${fmt(MX3_GM * 1000, 1)} mS; |A_v| = g_m·R_D ≈ ${fmt(MX3_GM * 2200, 0)}.`], result: `R_S ≈ ${fmt(MX3_RS / 1000, 2)} kΩ (standart değer olarak 1,3 kΩ), A_v ≈ −${fmt(MX3_GM * 2200, 0)}. Standart değer seçilince akım biraz değişir; hesabı o değerle yinele.`, verify: [MX3_RS, 1320.8, 0.002] } },
      { box: 'mistake', text: 'k ile K’yı karıştırmak. Bir kaynakta I_D = (k/2)·V_ov², ötekinde I_D = K·V_ov² yazılıyorsa K = k/2’dir. Formüle yanlış olanı koyarsan akım tam iki kat yanlış çıkar.' },
      { box: 'mistake', text: 'İkinci derece denklemin iki kökünü de geçerli saymak. V_GS < V_th veren kök fiziksel değildir: o gerilimde kanal yoktur, akım sıfırdır.' },
      { box: 'mistake', text: 'Bölge kontrolünü unutmak. Kare yasası yalnızca V_DS ≥ V_ov iken geçerlidir; R_D çok büyürse V_DS düşer, MOSFET triyot bölgesine girer ve kazanç çöker.' },
      { box: 'note', title: 'Gerçek dünyayla fark', text: 'Simülatördeki MOSFET modelinde kapı kapasiteleri **modellenmez**: kapı DC’de de AC’de de sonsuz dirençli görünür. Gerçek 2N7000’in kapısı onlarca pF’lık bir kapasitedir; yüksek frekansta giriş empedansı düşer. Eşik altı akımı ve sıcaklık etkisi de modellenmez. Gerçek parçada V_th’nin geniş dağılımı yüzünden bu derste hesaplanan akım bir parçadan ötekine katlarca değişebilir; R_S geri beslemesi bu yüzden zorunludur.' },
      { recap: ['Doymada I_D = (k/2)(V_GS − V_th)²(1 + λV_DS); koşul V_DS ≥ V_ov.', 'Kare yasası kanal yükünün kanal boyunca entegrasyonundan çıkar; kısılmada akım V_DS’den bağımsızlaşır.', 'Kaynak dirençli kutuplama ikinci derece denklem verir; V_GS > V_th veren kök geçerlidir.', 'g_m = k·V_ov = 2I_D/V_ov = √(2kI_D); A_v ≈ −g_m·R_D.', 'Aynı akımda BJT’nin g_m’si daha büyük, MOSFET’in giriş direnci çok daha yüksektir.'] },
      { check: [{ q: 'I_D’yi dört katına çıkarırsan MOSFET’in g_m’si kaç katına çıkar? BJT’ninki?', a: 'MOSFET: g_m = √(2kI_D) olduğundan 2 katına. BJT: g_m = I_C/V_T olduğundan 4 katına.' }, { q: 'Uygulama devresinde R1’i büyütürsen (R2 sabit) I_D ve kazanç nasıl değişir?', a: 'V_G düşer, V_ov ve I_D küçülür; g_m = √(2kI_D) azalır, kazanç düşer. V_G, V_th’nin altına inerse transistör kesime gider.' }, { q: 'λ = 0 olsaydı doymada akaç küçük sinyal modelinde nasıl görünürdü?', a: 'İdeal bir akım kaynağı gibi: r_o = 1/(λI_D) sonsuz olur, kazanç yalnızca R_D ile belirlenir. λ > 0 iken r_o, R_D’ye paralel girer ve kazancı biraz düşürür.' }, { q: 'Kapı akımı sıfırsa bölücü dirençlerini neden megaohm mertebesinde seçmek mantıklı?', a: 'Bölücü kapıyı yüklemediği için V_G yalnızca oranla belirlenir; büyük dirençler kaynaktan az akım çeker ve AC’de girişe paralel gelen R1 ‖ R2 büyük kalır, sinyal kaynağı yüklenmez.' }] },
    ],
    setup() {
      const L = lab();
      const s = L.add('dcsupply', { voltage: 12 }, -12, 6, 1);
      const g = L.add('funcgen', { waveform: 'sine', freq: 500, amplitude: 0 }, -13, -3, 1);
      const cin = L.add('capacitor', { capacitance: 0.1, kind: 'film' }, -8, -3);
      const r1 = L.add('resistor', { resistance: 1e6 }, -4, -6, 1);
      const r2 = L.add('resistor', { resistance: 680000 }, -4, 3, 1);
      const m = L.add('nmos', { model: '2N7000', vth: 2.1, k: 0.3 }, 1, -1);
      const am = L.add('ammeter', {}, 4, -9);
      const rd = L.add('resistor', { resistance: 1000 }, 4, -5, 1);
      const rs = L.add('resistor', { resistance: 470 }, 3, 4, 1);
      const cs = L.add('electrolytic', { capacitance: 1000, ratedVoltage: 16 }, 7, 4, 1);
      const sc = L.add('scope', { timeDiv: 0.001, vDiv1: 0.01, vDiv2: 0.5 }, 10, -4);
      rd.label = 'R_D';
      rs.label = 'R_S';
      L.wire(L.T(s, '+'), L.T(r1, 0), 'red');
      L.wire(L.T(s, '+'), L.T(am, '+'), 'red');
      L.wire(L.T(am, '−'), L.T(rd, 0), 'red');
      L.wire(L.T(rd, 1), L.T(m, 'Drain'), 'orange');
      L.wire(L.T(r1, 1), L.T(m, 'Gate'), 'blue');
      L.wire(L.T(r2, 0), L.T(m, 'Gate'), 'blue');
      L.wire(L.T(m, 'Source'), L.T(rs, 0), 'green');
      L.wire(L.T(rs, 1), L.T(s, '−'), 'black');
      L.wire(L.T(r2, 1), L.T(s, '−'), 'black');
      L.wire(L.T(m, 'Source'), L.T(cs, '+'), 'green');
      L.wire(L.T(cs, '−'), L.T(s, '−'), 'black');
      L.wire(L.T(g, 'Çıkış'), L.T(cin, 0), 'yellow');
      L.wire(L.T(cin, 1), L.T(m, 'Gate'), 'blue');
      L.wire(L.T(g, 'GND'), L.T(s, '−'), 'black');
      L.wire(L.T(sc, 'CH1'), L.T(g, 'Çıkış'), 'yellow');
      L.wire(L.T(sc, 'CH2'), L.T(m, 'Drain'), 'orange');
      L.wire(L.T(sc, 'GND'), L.T(s, '−'), 'black');
      L.note('R1 = 1 MΩ, R2 = 680 kΩ, R_D = 1 kΩ, R_S = 470 Ω (baypaslı)', 0, -11);
      return L.c;
    },
    setupText: '12 V, gerilim bölücü + kaynak dirençli **2N7000**; R_S 1000 µF ile baypaslı. Sinyal jeneratörü (500 Hz) şimdilik **0 V** genlikte: önce DC çalışma noktasını ölçeceksin. CH1 giriş, CH2 akaç (drain).',
    steps: [
      { kind: 'calc', text: 'Kapı gerilimi V_G kaç V?', unit: 'V', answer: VG5, tol: 0.01, why: '12 · 680k / 1,68M ≈ 4,857 V (kapı akımı yok, bölücü yüksüz).' },
      { kind: 'calc', text: 'I_D = 0,15·(V_G − 2,1 − 470·I_D)² denklemini çöz: I_D kaç **mA**?', unit: 'mA', answer: ID5 * 1000, tol: 0.03, why: `İkinci derece denklemin geçerli kökü ≈ ${fmt(ID5 * 1000, 2)} mA (V_ov ≈ ${fmt(VOV5, 3)} V). Diğer kök V_GS < V_th verir.` },
      { kind: 'measure', text: 'Ampermetredeki I_D (mA)?', unit: 'mA', answer: (x) => I(x, first(x, 'ammeter')) * 1000, tol: 0.04, abs: 0.05, why: 'λ = 0,01 (kanal boyu modülasyonu) yüzünden hesaptan biraz büyük.' },
      { kind: 'calc', text: 'g_m = 2·I_D / V_ov kaç **mS**?', unit: 'mS', answer: GM5 * 1000, tol: 0.04, why: `2 × ${fmt(ID5 * 1000, 2)} mA / ${fmt(VOV5, 3)} V ≈ ${fmt(GM5 * 1000, 1)} mS.` },
      { text: 'Jeneratörün genliğini **10 mV** (0,01 V) yap: küçük sinyal uygula.', hint: 'Jeneratörü seç → Genlik 0,01.', check: (x) => { const a = first(x, 'funcgen').props.amplitude; return a >= 0.005 && a <= 0.02; }, why: 'v_gs = 10 mV ≪ 2·V_ov ≈ 380 mV: küçük sinyal koşulu sağlanıyor.' },
      { kind: 'measure', text: 'Kazancı ölç: CH2 / CH1 tepe-tepe.', unit: '', answer: (x) => scopeGain(x), tol: 0.12, why: `Teori ≈ g_m·R_D ≈ ${fmt(GM5 * 1000, 0)}.` },
      { text: 'Yalnızca **R_D**’yi değiştirerek kazancı yaklaşık **yarıya** indir (≈ 25–32).', hint: 'A_v ∝ R_D → R_D ≈ 470–560 Ω. I_D değişmez, çünkü MOSFET doymada kaldıkça akım R_D’den bağımsızdır.', check: (x) => { const gn = scopeGain(x); const rd = byLabel(x, 'R_D').props.resistance; return rd < 800 && gn >= 22 && gn <= 34; }, why: 'Doyma bölgesinde akaç bir akım kaynağı gibidir: kazanç doğrudan yük direncine orantılı.' },
    ],
    quiz: [
      { q: 'k = 2 mA/V², V_th = 1 V, V_GS = 3 V (doyma). I_D?', options: ['2 mA', '4 mA', '8 mA', '1 mA'], answer: 1, explain: '(2m/2)·2² = 4 mA.' },
      { q: 'MOSFET’in doymada kalma koşulu?', options: ['V_DS ≥ V_GS − V_th', 'V_DS ≤ V_th', 'V_GS < V_th', 'I_G > 0'], answer: 0, explain: 'Akaç ucunda kanal kısılmış olmalı.' },
      { q: 'Aynı akımda hangisinin g_m’si genelde daha büyüktür?', options: ['BJT', 'MOSFET', 'Eşit'], answer: 0, explain: 'I_C/V_T ile 2I_D/V_ov: V_T (26 mV) ≪ V_ov/2 (tipik 100–200 mV).' },
    ],
    summary: ['Doymada I_D = (k/2)(V_GS − V_th)².', 'Kaynak dirençli kutuplama → ikinci derece denklem.', 'g_m = 2I_D/V_ov; A_v ≈ −g_m·R_D.', 'MOSFET: gerilim kontrollü, çok yüksek giriş direnci.'],
  },
];

