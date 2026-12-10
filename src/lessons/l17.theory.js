// Seviye 17 konu anlatımı: ders açılınca yüklenir (başlangıç paketini küçük tutar).
// Ders iskeleti (adımlar, sınav, kurulum) l17.js içindedir.
import { plot, sketch, sym, loopSketch, ARROW_DEF } from './kit.js';
import { NMOS_MODELS, mosI } from '../parts/semi.js';
import { VT, fmt, NVT, IS4148, vdOf, diodeOp, D1, R_CLIP, CX2_IT, BC547, Q2N2222, Q, GM, VG5, ID5, VOV5, GM5 } from './l17.js';

const mA = (a, d = 2) => fmt(a * 1000, d);

 // n·V_T = 1,9 · 25,85 mV
const N4148 = NVT / VT;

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

const DX3_VD = (0.1 * DX3_RD) / (2200 + DX3_RD);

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

const CX2_HI = clipOut(5, 1.5);

// Örnek 3: Arduino girişi koruması, 12 V hata, R = 10 kΩ, 5 V’a ve GND’ye 1N4148
const CX3_I = (() => {
  let id = (12 - 5.7) / 10000;
  for (let i = 0; i < 40; i++) id = (12 - 5 - vdOf(id)) / 10000;
  return id;
})();

const CX3_VIN = 5 + vdOf(CX3_I);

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
const CE_X = 0.004 / VT;

 // 4 mV tepe girişin v_be/V_T oranı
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

export const THEORY = {
  'l17-diyot': [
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
      { box: 'tip', title: 'Dekad başına gerilim', text: 'Shockley denkleminden akım 10 kat artınca V_D, n·V_T·ln 10 kadar artar. n = 1 için bu ≈ 60 mV’tur; simülatördeki 1N4148 modelinde (n = 1,9) ≈ 113 mV. Yani akımı 1 mA’den 10 mA’e çıkarmak gerilimi ancak 0,1 V civarında değiştirir: iletimdeki diyot yaklaşık sabit gerilimli bir eleman gibi davranır ve “0,7 V” yaklaşımının işe yaramasının nedeni budur.' },
      { recap: ['Shockley: I_D = I_S(e^(V_D/nV_T) − 1); gerilim akımın logaritmasıyla büyür.', 'Çalışma noktası: yük doğrusu I_D = (V_s − V_D)/R ile diyot eğrisinin kesişimi.', 'Yinelemede akımı yük doğrusundan, gerilimi logaritmadan güncelle: birkaç adımda yakınsar.', 'İdeal, sabit düşüm, parçalı doğrusal ve üstel model: kaynak gerilimi V_D’den çok büyükse farkları küçüktür.', 'r_d = nV_T/I_D: Q noktasındaki eğimin tersi; küçük sinyal analizinin temeli.'] },
      { check: [{ q: 'I_S neden bu kadar küçük olduğu hâlde diyot 10 mA iletebiliyor?', a: `Çünkü akım e^(V_D/nV_T) ile çarpılır. 0,72 V’ta bu çarpan yaklaşık ${fmt(0.01 / IS4148 / 1e6, 1)} milyondur; nA mertebesindeki I_S, mA mertebesine çıkar.` }, { q: 'Yük doğrusunun eğimini ne belirler ve R büyürse Q noktası nereye kayar?', a: 'Eğim −1/R’dir. R büyürse doğru yatıklaşır, kısa devre akımı V_s/R küçülür; Q daha düşük akıma ve biraz daha düşük V_D’ye kayar.' }, { q: 'n = 1 olan bir diyotta r_d, aynı akımda n = 1,9 olan diyota göre nasıl olur?', a: 'r_d = nV_T/I_D olduğundan n ile orantılıdır: yaklaşık 1,9 kat daha küçük olur.' }, { q: 'Parçalı doğrusal modelin r_D değeri neden Q noktasındaki r_d’ye eşit değildir?', a: 'r_D iki uzak noktadan (1 mA ve 10 mA) geçen kirişin eğimidir; r_d ise tek bir noktadaki teğetin eğimidir. Üstel eğride kiriş ve teğet eğimleri farklıdır.' }] },
    ],
  'l17-kirpici': [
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
      { box: 'note', title: 'Kenetleyicinin fiziksel anlamı', text: 'Kenetleyicide kondansatör küçük bir pil gibi davranır: diyotun ilettiği kısa anlarda tepe değere kadar dolar, diyot tıkalıyken R_L·C ≫ T olduğu sürece yükünü neredeyse korur. Çıkış = giriş + kondansatördeki DC gerilim olduğundan dalga şekli bozulmadan yukarı ya da aşağı kayar. R_L·C periyotla kıyaslanabilir olursa kondansatör yarım periyotta boşalır ve tepeler sarkar (derinleşme bölümünde hesaplanıyor).' },
      { recap: ['Paralel kırpıcı: çıkış −V_D ile V_bias + V_D arasında; fazlalık seri dirençte düşer.', 'Aktarım karakteristiği üç bölgeli; kırpılan bölgede eğim r_d/(R + r_d), sıfır değil.', 'V_D akıma bağlıdır: düşük akımda 0,7 V’un altında kalır. Kesin değer için Shockley ile yinele.', 'Kenetleyici DC seviyeyi kaydırır, tepe-tepe aynı kalır; katlayıcı yüksüzde ≈ 2V_p − 2V_D verir.', 'Jeneratörün 50 Ω iç direnci seri dirence eklenir.'] },
      { check: [{ q: 'V_bias’ı negatif yaparsan (−1 V) pozitif kırpma seviyesi ne olur?', a: 'V_bias + V_D ≈ −1 + 0,7 = −0,3 V civarı. D1 sinyal −0,3 V’u geçer geçmez iletir; çıkış −0,7 ile yaklaşık −0,3 V arasında kalır.' }, { q: 'Kırpıcıda R’yi 100 Ω’a düşürürsen kırpma seviyesi nasıl değişir?', a: 'İletimdeki akım yaklaşık 10 kat artar; V_D logaritmik olarak, nV_T·ln 10 ≈ 0,11 V kadar yükselir. Ayrıca diyot ve R çok daha fazla güç harcar.' }, { q: 'Kenetleyicide R_L·C süresi periyottan küçük olursa ne görürsün?', a: 'Kondansatör her periyotta önemli ölçüde boşalır; çıkış artık düzgün kaydırılmış sinüs değil, bozuk ve DC seviyesi kayan bir dalga olur. Kenetleme için R_L·C ≫ T gerekir.' }, { q: 'İki kademeli Cockcroft–Walton (×4) yüksüzde yaklaşık ne verir? (V_p = 10 V, V_D = 0,7 V)', a: 'Her kademe ≈ 2V_p ekler, her diyot V_D kaybettirir: 4 × 10 − 4 × 0,7 = 37,2 V.' }] },
    ],
  'l17-bjt-kutup': [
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
      { box: 'note', title: 'R_E neden kararlı kılar?', text: 'R_E yerel bir negatif geri beslemedir: I_C herhangi bir nedenle (β farkı, ısınma) artarsa V_E = I_E·R_E artar. Baz gerilimi bölücüyle sabit tutulduğu için V_BE = V_B − V_E küçülür ve I_C’yi geri çeker. Bölücü akımı baz akımından çok büyük seçilirse (≈ 10·I_B) V_B de β’dan neredeyse bağımsız kalır. Bu iki önlem birlikte Q noktasını parçadan parçaya taşınabilir yapar.' },
      { recap: ['Aktif bölge: B–E iletimde, B–C tıkalı; Q noktası genellikle V_CE ≈ V_CC/2.', 'Bölücüyü Thevenin’e indir, baz–emetör çevresinde KGY yaz: I_B = (V_th − V_BE)/(R_th + (β+1)R_E).', 'R_E bazdan (β + 1) kat büyük görünür; (β+1)R_E ≫ R_th ise I_C ≈ (V_th − V_BE)/R_E, β’dan bağımsız.', 'V_BE = V_T·ln(I_C/I_S): akımla logaritmik değişir, 0,7 V yalnızca bir başlangıç tahminidir.', 'Hesaptan sonra V_CE ile bölgeyi doğrula.'] },
      { check: [{ q: 'R_th’yi küçültmek (R1 ve R2’yi aynı oranda küçültmek) kararlılığa nasıl etki eder? Bedeli nedir?', a: 'R_th/β terimi küçülür, I_C β’ya daha az duyarlı olur. Bedeli: bölücü kaynaktan daha çok akım çeker ve yükseltecin giriş direnci düşer.' }, { q: 'Simülatörde V_CE’yi 2 V’tan 8 V’a çıkarırsan sabit I_B’de I_C neden değişmez?', a: 'Modelde Early etkisi yoktur (V_A = ∞); aktif bölgedeki çıkış eğrileri yataydır. Gerçek transistörde I_C biraz artardı.' }, { q: 'Örnek 2’de V_CC’yi 9 V’tan 12 V’a çıkarırsan I_C yaklaşık ne olur?', a: `V_th ≈ 12·10/43 ≈ ${fmt((12 * 10) / 43, 2)} V olur; I_C ≈ (V_th − V_BE)/R_E ≈ (${fmt((12 * 10) / 43, 2)} − 0,68)/680 ≈ ${mA(((12 * 10) / 43 - 0.68) / 680, 1)} mA. Akım yaklaşık V_th − V_BE ile orantılı artar, V_CC ile değil.` }, { q: 'Transistör doyumdaysa β’yı artırmak I_C’yi neden değiştirmez?', a: 'Doyumda I_C’yi transistör değil dış devre belirler: I_C ≈ (V_CC − V_CE,doy)/(R_C + R_E). Baz fazla akım alsa da kollektör daha fazla akım çekemez.' }] },
    ],
  'l17-ce': [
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
      { box: 'tip', title: 'Kazancı tek bakışta tahmin et', text: 'Baypaslı ve yüksüz CE’de |A_v| ≈ g_m·R_C = I_C·R_C/V_T: kazanç, R_C üzerindeki DC gerilimin V_T’ye oranıdır. R_C üzerinde 5 V düşüyorsa |A_v| ≈ 5/0,026 ≈ 190. Baypassız durumda |A_v| ≈ R_C/R_E olur: kazanç yalnız iki direncin oranına bağlıdır, β’dan ve sıcaklıktan neredeyse bağımsızdır. Yük bağlanınca R_C yerine R_C ‖ R_L yazılır.' },
      { recap: ['Küçük sinyal: Q etrafında üstel eğrinin teğeti; e^x ≈ 1 + x, x = v_be/V_T ≪ 1 olmalı.', 'g_m = I_C/V_T yalnızca akıma bağlı; r_π = β/g_m, r_e ≈ 1/g_m.', 'Baypaslı A_v ≈ −g_m·R_C; baypassız A_v ≈ −R_C/(r_e + R_E) ≈ −R_C/R_E.', 'Toplam kazanç için girişteki bölücüyü ve R_C ‖ R_L’yi hesaba kat.', 'Kazanç ile doğrusallık, kararlılık ve salınım payı arasında ödünleşim vardır.'] },
      { check: [{ q: 'I_C’yi iki katına çıkarırsan baypaslı kazanç ve giriş direnci nasıl değişir?', a: 'g_m iki katına çıkar, A_v ≈ −g_m·R_C de iki katına çıkar (R_C aynı ve transistör aktif kalırsa). r_π = β/g_m yarıya iner, giriş direnci düşer.' }, { q: 'R_E’nin yarısını baypaslarsan kazanç nedir? (R_E1 baypassız, R_E2 baypaslı)', a: 'AC’de yalnız baypassız kısım kalır: A_v ≈ −R_C/(r_e + R_E1). DC’de ise R_E1 + R_E2 toplamı kararlılığı sağlamaya devam eder.' }, { q: 'Hibrit-π modelinde β neden kazanç formülünde (baypaslı) görünmez?', a: 'Kazanç g_m·R_C’dir ve g_m yalnızca I_C’ye bağlıdır. β yalnızca r_π’yi, yani girişin çektiği akımı belirler; kaynak ideal değilse toplam kazançta dolaylı etkisi olur.' }, { q: 'v_be tepe değeri 10 mV olursa (x ≈ 0,387) çıkışın pozitif ve negatif yarı dalgaları nasıl farklılaşır?', a: 'e^0,387 − 1 ≈ 0,47 ve 1 − e^−0,387 ≈ 0,32: i_c bir yönde %47 artarken öbür yönde %32 azalır. Kollektörde aşağı salınım yukarıdakinden belirgin biçimde büyük olur; bozulma gözle görülür.' }] },
    ],
  'l17-mosfet': [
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
      { box: 'note', title: 'Aynı akımda BJT ile MOSFET', text: 'BJT’de g_m = I_C/V_T, doymadaki MOSFET’te g_m = 2I_D/V_ov’dir. Aynı 1 mA’de BJT ≈ 39 mS verir; V_ov = 0,2 V ile çalışan MOSFET ise 10 mS, yaklaşık dörtte biri. MOSFET katlarının kazancı bu yüzden genellikle daha düşüktür; karşılığında kapı DC akım çekmez ve giriş direnci pratikte sonsuzdur.' },
      { recap: ['Doymada I_D = (k/2)(V_GS − V_th)²(1 + λV_DS); koşul V_DS ≥ V_ov.', 'Kare yasası kanal yükünün kanal boyunca entegrasyonundan çıkar; kısılmada akım V_DS’den bağımsızlaşır.', 'Kaynak dirençli kutuplama ikinci derece denklem verir; V_GS > V_th veren kök geçerlidir.', 'g_m = k·V_ov = 2I_D/V_ov = √(2kI_D); A_v ≈ −g_m·R_D.', 'Aynı akımda BJT’nin g_m’si daha büyük, MOSFET’in giriş direnci çok daha yüksektir.'] },
      { check: [{ q: 'I_D’yi dört katına çıkarırsan MOSFET’in g_m’si kaç katına çıkar? BJT’ninki?', a: 'MOSFET: g_m = √(2kI_D) olduğundan 2 katına. BJT: g_m = I_C/V_T olduğundan 4 katına.' }, { q: 'Uygulama devresinde R1’i büyütürsen (R2 sabit) I_D ve kazanç nasıl değişir?', a: 'V_G düşer, V_ov ve I_D küçülür; g_m = √(2kI_D) azalır, kazanç düşer. V_G, V_th’nin altına inerse transistör kesime gider.' }, { q: 'λ = 0 olsaydı doymada akaç küçük sinyal modelinde nasıl görünürdü?', a: 'İdeal bir akım kaynağı gibi: r_o = 1/(λI_D) sonsuz olur, kazanç yalnızca R_D ile belirlenir. λ > 0 iken r_o, R_D’ye paralel girer ve kazancı biraz düşürür.' }, { q: 'Kapı akımı sıfırsa bölücü dirençlerini neden megaohm mertebesinde seçmek mantıklı?', a: 'Bölücü kapıyı yüklemediği için V_G yalnızca oranla belirlenir; büyük dirençler kaynaktan az akım çeker ve AC’de girişe paralel gelen R1 ‖ R2 büyük kalır, sinyal kaynağı yüklenmez.' }] },
    ],
};

// ================================================================== Derinleşme (üniversite düzeyi ek bölümler)
const sf = (v, d = 2) => fmt(v, d).replace('-', '−');
const smA = (a, d = 2) => sf(a * 1000, d);
// Her dersin özetinden (recap) önce eklenir; özet ve kendini sına listeleri genişletilir.

/** Ek blokları dersin özetinden önce yerleştirir, özet ve kendini sına maddelerini ekler. */
function deepen(theory, extra) {
  for (const [id, d] of Object.entries(extra)) {
    const t = theory[id];
    t.splice(t.findIndex((b) => b.recap), 0, ...d.blocks);
    t.find((b) => b.recap).recap.push(...d.recap);
    t.find((b) => b.check).check.push(...d.check);
  }
}

const par = (...rs) => 1 / rs.reduce((s, r) => s + 1 / r, 0);

// ---- 17.1 Newton–Raphson ve eşdeğer model: V_s = 1,5 V, R = 100 Ω, V₀ = 0,70 V
const NR = { Vs: 1.5, R: 100, V0: 0.7 };
const idOf = (v) => IS4148 * (Math.exp(v / NVT) - 1);
const NR_STEPS = (() => {
  const out = [];
  let v = NR.V0;
  for (let k = 0; k < 5; k++) {
    const id = idOf(v);
    const g = (IS4148 * Math.exp(v / NVT)) / NVT;
    const ieq = id - g * v;
    out.push({ v, id, ir: (NR.Vs - v) / NR.R, g, ieq });
    v = (NR.Vs / NR.R - ieq) / (1 / NR.R + g); // KAY: (V_s − v)/R = g·v + I_eq
  }
  return out;
})();
const NR_REF = diodeOp(NR.Vs, NR.R);
const NR_RD = NVT / NR_REF.Id;
/** Lambert W (ana dal), Newton yinelemesiyle */
const lambertW = (z) => {
  let w = Math.log(z) - Math.log(Math.log(z));
  for (let i = 0; i < 60; i++) {
    const e = Math.exp(w);
    w -= (w * e - z) / (e * (w + 1));
  }
  return w;
};
const LW_I = (NVT / NR.R) * lambertW(((IS4148 * NR.R) / NVT) * Math.exp((NR.Vs + IS4148 * NR.R) / NVT)) - IS4148;
const TC_VD = (0.65 - 1.21 - 3 * VT) / 298.15; // n = 1, V_g0 ≈ 1,21 V, T = 298 K

const nrTable = {
  head: ['k', 'V_k (V)', 'Diyot denklemi I_D(V_k) (mA)', 'Direnç akımı (V_s − V_k)/R (mA)', 'Fark (mA)'],
  rows: NR_STEPS.map((s, k) => [String(k), sf(s.v, 5), smA(s.id, 4), smA(s.ir, 4), smA(Math.abs(s.ir - s.id), 4)]),
};

// ---- 17.2 kenetleyicide sarkma, Cockcroft–Walton
const CL = { Vp: 5, VD: 0.7, T: 1, tau: 3 }; // süreler ms
const clampFig = plot({
  series: [
    { pts: Array.from({ length: 601 }, (_, i) => { const t = i / 200; return [t, t % CL.T < CL.T / 2 ? CL.Vp : -CL.Vp]; }), label: 'v_giriş (±5 V kare)', color: '#94a3b8', dash: true },
    { pts: Array.from({ length: 601 }, (_, i) => { const t = i / 200; const ph = t % CL.T; return [t, ph < CL.T / 2 ? (2 * CL.Vp - CL.VD) * Math.exp(-ph / CL.tau) : -CL.VD]; }), label: 'v_çıkış (R_L·C = 3T)' },
  ],
  x0: 0,
  x1: 3,
  y0: -6,
  y1: 10,
  xlabel: 't (ms), T = 1 ms',
  ylabel: 'V',
  hlines: [{ y: 2 * CL.Vp - CL.VD, label: '2V_p − V_D' }],
});
const K4 = { Vp: 8, f: 500, C: 2.2e-6, RL: 47e3, VD: 0.7 };
K4.tau = K4.RL * K4.C;
K4.th = 1 / (2 * K4.f);
K4.V0 = 2 * K4.Vp - K4.VD;
K4.Vend = K4.V0 * Math.exp(-K4.th / K4.tau);
K4.droop = K4.V0 - K4.Vend;
K4.lin = (K4.V0 * K4.th) / K4.tau;
K4.Cmin = K4.th / (K4.RL * -Math.log(0.99));
const CW = { I: 1e-3, f: 50, C: 100e-6, Vp: 10, VD: 0.7 };
CW.u = CW.I / (CW.f * CW.C);
const cwTable = {
  head: ['Kat sayısı n', 'Yüksüz çıkış 2n(V_p − V_D) (V)', 'Yük altında düşüm ΔV (V)', 'Yüklü çıkış (V)', 'Dalgalanma δV (V)'],
  rows: [1, 2, 3, 4, 5].map((n) => {
    const v0 = 2 * n * (CW.Vp - CW.VD);
    const dv = CW.u * ((2 * n ** 3) / 3 + n ** 2 / 2 - n / 6);
    return [String(n), sf(v0, 1), sf(dv, 2), sf(v0 - dv, 1), sf((CW.u * n * (n + 1)) / 2, 2)];
  }),
};

// ---- 17.3 kararlılık katsayıları (uygulama devresi, R_E = 470 Ω)
const B0 = BC547.bf;
const SV = -B0 / (Q.rth + (B0 + 1) * 470);
const SB = (Q.rth + 470) / (Q.rth + (B0 + 1) * 470);
const SI = ((B0 + 1) * (1 + Q.rth / 470)) / (1 + B0 + Q.rth / 470);
const DIC_T = SV * -0.1; // 50 K ısınma, −2 mV/K
const betaTable = {
  head: ['β', 'Bölücü + R_E: I_C (mA)', 'V_CE (V)', 'Sabit I_B (β = 250’de aynı Q): I_C (mA)', 'Sabit I_B: V_CE (V)'],
  rows: [100, 150, 250, 400, 600].map((b) => {
    const q = bjtBias({ beta: b });
    const icf = (b * Q.Ic) / B0;
    const vf = 12 - icf * 2670;
    return [String(b), smA(q.Ic, 3), sf(q.Vce, 2), smA(icf, 2), vf > 0.2 ? sf(vf, 2) : 'doyum (≈ 0,2)'];
  }),
};
const D4 = { vcc: 15, ic: 2e-3, ve: 1.5, vce: 7.5, bmin: 100 };
D4.re = D4.ve / D4.ic;
D4.rc = (D4.vcc - D4.vce - D4.ve) / D4.ic;
D4.vbe = VT * Math.log(D4.ic / BC547.Is);
D4.vb = D4.ve + D4.vbe;
D4.idiv = (10 * D4.ic) / D4.bmin;
D4.r2 = D4.vb / D4.idiv;
D4.r1 = (D4.vcc - D4.vb) / (D4.idiv + D4.ic / D4.bmin);
D4.r1x = (D4.r1 * 11e3) / D4.r2;
const d4 = (beta, r1 = 62e3) => bjtBias({ vcc: 15, r1, r2: 11e3, rc: 3000, re: 750, beta });
const D4_100 = d4(100);
const D4_250 = d4(250);
const D4_400 = d4(400);
const D4_56 = d4(250, 56e3);

// ---- 17.4 Early etkisi, alt frekans, harmonik bozulma
const C4 = { VA: 80, Ic: 1.5e-3, beta: 150, RC: 4700, RL: 10e3, Rs: 1000, Rth: 15e3, RE: 1200, CE: 47e-6 };
C4.gm = C4.Ic / VT;
C4.re = 1 / C4.gm;
C4.rpi = C4.beta / C4.gm;
C4.ro = C4.VA / C4.Ic;
C4.Rout = par(C4.RC, C4.ro, C4.RL);
C4.Av = -C4.gm * C4.Rout;
C4.AvNoRo = -C4.gm * par(C4.RC, C4.RL);
C4.Rin = par(C4.Rth, C4.rpi);
C4.div = C4.Rin / (C4.Rin + C4.Rs);
C4.tot = C4.div * C4.Av;
C4.alt = (-C4.beta * C4.Rout * C4.div) / C4.rpi; // β·i_b biçimiyle bağımsız yol
C4.rseen = par(C4.RE, C4.re + par(C4.Rs, C4.Rth) / (C4.beta + 1));
C4.fL = 1 / (2 * Math.PI * C4.CE * C4.rseen);
/** e^(x·cos θ) açılımının n. harmonik katsayısı (sayısal Fourier) */
const harm = (x, n) => {
  const N = 720;
  let s = 0;
  for (let i = 0; i < N; i++) {
    const t = (2 * Math.PI * i) / N;
    s += Math.exp(x * Math.cos(t)) * Math.cos(n * t);
  }
  return (2 * s) / N;
};
const hd2 = (x) => harm(x, 2) / harm(x, 1);
const HD2_4 = hd2(0.004 / VT);
const hdFig = plot({
  series: [
    { fn: (v) => 100 * hd2(v / 1000 / VT), label: 'Tam üstel (sayısal Fourier)' },
    { fn: (v) => (100 * (v / 1000 / VT)) / 4, label: 'Yaklaşım x/4', dash: true },
  ],
  x0: 0.5,
  x1: 20,
  y0: 0,
  y1: 20,
  xlabel: 'v̂_be (mV, tepe)',
  ylabel: 'HD2 (%)',
  marks: [{ x: 4, y: 100 * HD2_4, label: '4 mV' }],
});

// ---- 17.5 g_m/I_D, r_o, dejenere ortak kaynak
const M4 = { Id: 3e-3, RD: 1500, RL: 4700, RS: 100 };
M4.vov = Math.sqrt((2 * M4.Id) / KM);
M4.gm = (2 * M4.Id) / M4.vov;
M4.ro = 1 / (LAMBDA * M4.Id);
M4.Rd = par(M4.RD, M4.RL);
M4.exact = (M4.gm * M4.ro * M4.Rd) / (M4.Rd + M4.ro + M4.RS + M4.gm * M4.ro * M4.RS);
M4.simple = (M4.gm * M4.Rd) / (1 + M4.gm * M4.RS);
M4.noDeg = M4.gm * par(M4.Rd, M4.ro);
const INTR5 = 2 / (LAMBDA * VOV5);
const gmTable = {
  head: ['I_D (mA)', 'V_ov (V)', 'g_m (mS)', 'g_m/I_D (V⁻¹)', 'r_o = 1/(λI_D) (kΩ)', 'g_m·r_o', 'BJT g_m (mS)'],
  rows: [0.5e-3, 1e-3, 2e-3, 5e-3, 10e-3].map((id) => {
    const vov = Math.sqrt((2 * id) / KM);
    const gm = (2 * id) / vov;
    const ro = 1 / (LAMBDA * id);
    return [sf(id * 1000, 1), sf(vov, 3), sf(gm * 1000, 1), sf(gm / id, 1), sf(ro / 1000, 1), sf(gm * ro, 0), sf((id / VT) * 1000, 1)];
  }),
};

deepen(THEORY, {
  'l17-diyot': {
    blocks: [
      { h: 'Derinleşme: Newton–Raphson ve eşdeğer (companion) model' },
      { p: 'Diyotlu devrenin çalışma noktası tek bir doğrusal olmayan denklemin köküdür. Diyot düğümüne KAY yazıp her şeyi bir tarafa topla: **f(V) = (V_s − V)/R − I_S·(e^(V/nV_T) − 1) = 0**. Newton–Raphson yöntemi f’yi bulunduğun noktada teğetiyle değiştirir ve teğetin sıfırını bir sonraki tahmin yapar. Kökün yakınında her adımda hatanın **karesi** alınır (karesel yakınsama): doğru basamak sayısı her adımda kabaca ikiye katlanır.' },
      { formula: 'V_(k+1) = V_k − f(V_k) / f′(V_k)\nf′(V) = −1/R − I_S·e^(V/nV_T) / nV_T', where: 'f′’nin ikinci terimi diyodun o noktadaki iletkenliğidir: g_k = I_S·e^(V_k/nV_T)/nV_T ≈ I_D/nV_T = 1/r_d.' },
      { p: 'Aynı adımın devre yorumu daha öğreticidir. Diyot akımını V_k çevresinde birinci dereceden aç: i ≈ I_k + g_k·(v − V_k) = g_k·v + I_eq, burada **I_eq = I_k − g_k·V_k**. Yani diyot, o adım için bir **g_k iletkenliği ile paralel bir I_eq akım kaynağına** dönüşür; devre artık doğrusaldır ve düğüm analiziyle (MNA) çözülür. Bulunan gerilim yeni V_k olur, eşdeğer yeniden kurulur. SPICE ve bu simülatör tam olarak bunu yapar; ayrıca üstel terim bir adımda taşmasın diye yeni gerilimi SPICE’taki **pnjlim** kuralıyla sınırlar ve her eklemin yanına 10⁻¹² S’lik küçük bir GMIN iletkenliği koyar.' },
      { p: `Bölümün başındaki basit yineleme (akımı yük doğrusundan, gerilimi logaritmadan güncellemek) ise bir **sabit nokta** yinelemesidir. I_(k+1) = (V_s − V_D(I_k))/R’nin türevi −(nV_T/I)/R = −r_d/R olduğundan hata her adımda yaklaşık **r_d/R** ile çarpılır: doğrusal yakınsama. R ≫ r_d olan tipik devrelerde bu oran çok küçüktür ve yöntem hızlıdır (aşağıdaki örnekte r_d/R ≈ ${sf(NR_RD / NR.R, 3)}); ama R küçülüp r_d’ye yaklaşırsa yakınsama yavaşlar.` },
      { table: nrTable },
      { caption: `Örnek 4’teki devrede (V_s = ${sf(NR.Vs, 1)} V, R = ${NR.R} Ω) Newton adımları. Çalışma noktasında diyot denkleminden ve dirençten hesaplanan akımlar eşitlenir; fark her adımda kabaca karesi alınarak küçülür.` },
      { h: 'Derinleşme: kapalı çözüm, sıcaklık ve seri direnç' },
      { p: 'Seri R’li diyot devresinin aslında kapalı bir çözümü vardır. V_s = I·R + nV_T·ln(I/I_S + 1) denkleminde x = I + I_S ve u = x·R/nV_T değişkenlerini koyunca u·e^u = sabit biçimine gelinir; bu denklemin çözümü **Lambert W** fonksiyonudur (W(z)·e^(W(z)) = z).' },
      { formula: 'I_D = (nV_T / R) · W( (I_S·R / nV_T) · e^((V_s + I_S·R) / nV_T) ) − I_S', where: `Örnek 4’ün değerleriyle W formülü I_D ≈ ${smA(LW_I, 3)} mA verir; Newton sonucuyla aynıdır. W’nin kendisi de sayısal olarak (yine Newton ile) hesaplandığından bu çözüm pratikte yinelemeden kurtarmaz, ama analitik incelemelerde işe yarar.` },
      { p: 'Sıcaklık etkisi I_S’den gelir. n = 1 için yarı iletken fiziği I_S ∝ T³·e^(−V_g0/V_T) verir (V_g0 ≈ 1,21 V, silisyumun 0 K’e uzatılmış bant aralığı gerilimi). V_D = V_T·ln(I/I_S) ifadesinin sabit akımda T’ye göre türevi alınınca aşağıdaki bağıntı çıkar. Silisyumda bu yaklaşık −2 mV/K demektir; diyot ve BJT’lerin termometre olarak kullanılmasının, bant aralığı referanslarının ve paralel diyotlarda akım kapma (current hogging) sorununun kaynağı budur. **Simülatörde sıcaklık modellenmez.**' },
      { formula: 'dV_D/dT |_(I sabit) ≈ (V_D − V_g0 − 3V_T) / T', where: `V_D = 0,65 V, T = 298 K → ≈ ${sf(TC_VD * 1000, 1)} mV/K.` },
      { p: 'Son olarak gerçek diyotta yarı iletken gövdenin ve kontakların **seri direnci R_s** vardır: V_D = nV_T·ln(I/I_S) + I·R_s. Yarı logaritmik (log I – V) grafikte düşük akımlarda eğri düz bir doğrudur ve eğiminden n bulunur; yüksek akımda doğrudan sapma R_s’yi verir. Parametre çıkarımının ders kitabı yöntemi budur. Bu simülatörün diyot modelinde R_s yoktur; bu yüzden çok yüksek akımlarda bile eğri logaritmik kalır.' },
      { example: { title: 'Örnek 4: iki Newton adımı ve eşdeğer devre', q: `1N4148 (bu simülatörün modeli, nV_T = ${sf(NVT * 1000, 2)} mV, I_S ≈ ${sf(IS4148 * 1e9, 2)} nA) ${sf(NR.Vs, 1)} V kaynağa ${NR.R} Ω ile bağlı. V₀ = ${sf(NR.V0, 2)} V tahmininden başlayarak iki Newton adımı at; her adımda diyodun eşdeğer iletkenliğini ve akım kaynağını yaz. Sonucu yakınsamış çözümle karşılaştır.`, steps: [
        `Adım 0: I₀ = I_S·(e^(V₀/nV_T) − 1) ≈ ${smA(NR_STEPS[0].id, 3)} mA, g₀ = I₀/nV_T ≈ ${sf(NR_STEPS[0].g * 1000, 1)} mS, I_eq = I₀ − g₀·V₀ ≈ ${smA(NR_STEPS[0].ieq, 1)} mA (eksi işaretli).`,
        `Doğrusal devreyi çöz: (V_s − V)/R = g₀·V + I_eq ⇒ V₁ = (V_s/R − I_eq)/(1/R + g₀) ≈ ${sf(NR_STEPS[1].v, 4)} V.`,
        `Adım 1: I₁ ≈ ${smA(NR_STEPS[1].id, 3)} mA, g₁ ≈ ${sf(NR_STEPS[1].g * 1000, 1)} mS, I_eq ≈ ${smA(NR_STEPS[1].ieq, 1)} mA ⇒ V₂ ≈ ${sf(NR_STEPS[2].v, 5)} V.`,
        `Yakınsamış çözüm: V_D ≈ ${sf(NR_REF.Vd, 5)} V, I_D ≈ ${smA(NR_REF.Id, 3)} mA. İki adımda fark mV’un çok altına inmiştir.`,
        `Sağlama: r_d = nV_T/I_D ≈ ${sf(NR_RD, 2)} Ω. Sabit nokta yinelemesi hatayı adım başına r_d/R ≈ ${sf(NR_RD / NR.R, 3)} ile çarpardı; o da burada hızlıdır.`,
      ], result: `V_D ≈ ${sf(NR_STEPS[2].v, 4)} V, I_D ≈ ${smA((NR.Vs - NR_STEPS[2].v) / NR.R, 2)} mA (iki adım)`, verify: [NR_STEPS[2].v, NR_REF.Vd, 0.001] } },
      { box: 'design', title: 'Diyot termometre', text: '1N4148 ile 0–100 °C aralığını ölçen ve Arduino’nun 10 bitlik ADC’siyle (5 V referans) en az 0,5 °C çözünürlük veren bir devre tasarla. **İsterler:** diyot sabit bir akımla (100 µA–1 mA arası) sürülsün; kendi kendini ısıtma ihmal edilebilir olsun; her parça iki noktada kalibre edilebilsin. **Kısıt:** tek 5 V besleme. **İpucu:** −2 mV/K × 100 K ≈ 200 mV’luk bir aralık var; ADC’nin bir adımı 5 V/1024 ≈ 4,9 mV olduğundan doğrudan okuma ancak ≈ 2,4 °C çözünürlük verir. Aralığı 0–5 V’a yayan ofsetli bir fark yükselteci (yaklaşık ×20) gerekir. Akımı sabit tutmak neden önemli? (İpucu: V_D akımın logaritmasıyla değişir.)' },
      { box: 'read', text: 'Sedra–Smith, *Microelectronic Circuits*: diyot modelleri, küçük sinyal modeli ve sıcaklık etkisi. Razavi, *Fundamentals of Microelectronics*: pn eklemi ve diyot modelleri. Chapra–Canale, *Numerical Methods for Engineers*: Newton–Raphson ve yakınsama hızı. Vladimirescu, *The SPICE Book*: doğrusal olmayan elemanların devre simülatöründe modellenmesi.' },
    ],
    recap: ['Newton–Raphson diyodu her adımda g_k ‖ I_eq eşdeğeriyle doğrusallaştırır ve karesel yakınsar; sabit nokta yinelemesinde hata adım başına ≈ r_d/R ile çarpılır. Sabit akımda V_D ≈ −2 mV/K değişir (simülatörde modellenmez).'],
    check: [
      { q: 'Sabit nokta yinelemesi (akım yük doğrusundan, gerilim logaritmadan) hangi durumda yavaşlar?', a: 'Hata her adımda yaklaşık r_d/R ile çarpılır. R, diyodun dinamik direncine yaklaştıkça (çok küçük seri dirençte, yüksek akımda) bu oran 1’e yaklaşır ve yakınsama yavaşlar. Newton–Raphson’da ise kök yakınında hata her adımda karesi alınarak küçülür.' },
      { q: 'Sabit 1 mA ile sürülen bir silisyum diyot 25 °C’den 75 °C’ye ısınırsa V_D yaklaşık ne kadar değişir?', a: 'Yaklaşık −2 mV/K × 50 K ≈ −0,1 V: gerilim düşer. Bu simülatörde sıcaklık modellenmediği için bu etki görülmez.' },
    ],
  },
  'l17-kirpici': {
    blocks: [
      { h: 'Derinleşme: kenetleyicide sarkma (tilt)' },
      { p: 'Kenetleyici, kondansatörün iki tepe arasında hiç boşalmadığı varsayımıyla anlatıldı. Gerçekte yük direnci R_L kondansatörü sürekli boşaltır. Kare dalga girişte (±V_p) kararlı durumu inceleyelim: negatif yarıda diyot iletir ve çıkışı −V_D’ye kenetler; kondansatör V_C = V_p − V_D’ye dolar. Pozitif yarıda diyot tıkalıdır ve çıkış v_ç = V_p + V_C = 2V_p − V_D değerinden başlar. Giriş sabit olduğundan kondansatör yalnızca R_L üzerinden boşalır ve çıkış R_L·C zaman sabitiyle üstel olarak düşer:' },
      { formula: 'v_ç(t) = (2V_p − V_D) · e^(−t / R_L·C)        (pozitif yarı, 0 ≤ t ≤ T/2)\nΔV = (2V_p − V_D)·(1 − e^(−T/2R_LC))  ≈  (2V_p − V_D) · (T/2) / (R_L·C)', where: 'Yaklaşım T ≪ R_L·C iken geçerlidir (e^(−x) ≈ 1 − x). Bağıl sarkma ≈ T/(2R_L·C): R_L·C = 10T seçmek yaklaşık %5 sarkma verir.' },
      { fig: clampFig, caption: 'Kararlı durumda kenetleyici çıkışı, sarkmayı görünür kılmak için kasıtlı olarak küçük bir R_L·C = 3T ile. Her negatif yarıda diyot kondansatörü yeniden doldurur ve çıkış −V_D’ye oturur (doldurma anlık varsayıldı).' },
      { p: 'Negatif yarıda diyot yalnızca kaybedilen yükü (C·ΔV) geri koyar; bu yüzden diyot akımı kısa ve sivri darbelerden oluşur. Aynı mantık, tepe dedektörü ile katlayıcının yük altındaki davranışını da belirler: kondansatör tepeden tepeye I_yük/f kadar yük kaybeder.' },
      { h: 'Derinleşme: yük altında gerilim çoğaltıcı' },
      { p: 'n katlı (her kat iki diyot ve iki kondansatör) Cockcroft–Walton çoğaltıcı yüksüzken 2n·V_p üretir (diyot düşümleriyle 2n·(V_p − V_D)). Yük akımı I çekildiğinde her kondansatör her periyotta I/f mertebesinde yük kaybeder; bu kayıplar zincir boyunca birikir. Eşit kondansatörlü (C) zincir için standart sonuç:' },
      { formula: 'ΔV = (I / fC) · (2n³/3 + n²/2 − n/6)        δV = (I / fC) · n(n + 1)/2', where: 'ΔV: ortalama çıkıştaki düşüm, δV: tepe-tepe dalgalanma, f: giriş frekansı. n = 1 (yarım dalga katlayıcı) için ikisi de I/(fC) olur.' },
      { table: cwTable },
      { caption: `V_p = ${CW.Vp} V, V_D = ${sf(CW.VD, 1)} V, I = ${CW.I * 1000} mA, f = ${CW.f} Hz, C = ${CW.C * 1e6} µF (I/fC = ${sf(CW.u, 2)} V). Yüksüz çıkış n ile doğrusal artar, düşüm ise n³ ile: kat eklemenin getirisi hızla azalır.` },
      { p: 'Bu yüzden yüksek gerilim kaynaklarında frekans yükseltilir (onlarca kHz) ve kat sayısı sınırlı tutulur. Yüklü çıkış 2n(V_p − V_D) − ΔV, n arttıkça önce büyür sonra küçülür; ΔV ≈ (2n³/3)·I/(fC) yaklaşımıyla türev sıfırlanırsa en iyi kat sayısı **n_opt ≈ √((V_p − V_D)·fC/I)** çıkar (tablodaki değerlerle √(9,3/0,2) ≈ 7; tam formülle de yüklü çıkış n = 7’de ≈ 80 V ile en büyüktür). Bu formüller eşit kondansatörleri, yarım dalga beslemeyi ve ideal diyotları varsayar; diyot düşümleri ayrıca çıkarılır.' },
      { p: 'Kenetleyici ve çoğaltıcıdan ayrı olarak, diyotların ikinci bir gerçek dünya etkisi koruma diyotlarında görülür: girişteki hata akımı 5 V hattına aktarılır. 5 V regülatörü akım **yutamaz**; hattaki yük, enjekte edilen akımdan azsa hat gerilimi yükselir (supply pumping). Simülatördeki ideal gerilim kaynakları akım yutabildiği için bu etki **modellenmez**.' },
      { example: { title: 'Örnek 4: kenetleyicinin sarkması ve en küçük kondansatör', q: `±${K4.Vp} V, ${K4.f} Hz kare dalga bir kenetleyiciye uygulanıyor: C = ${sf(K4.C * 1e6, 1)} µF, R_L = ${K4.RL / 1000} kΩ, V_D = ${sf(K4.VD, 1)} V. Kararlı durumda pozitif yarının başındaki ve sonundaki çıkış, sarkma ve doğrusal yaklaşımın hatası nedir? Sarkmayı %1’in altında tutmak için en küçük C ne olmalı?`, steps: [
        `Zaman sabiti: τ = R_L·C = ${K4.RL / 1000} kΩ · ${sf(K4.C * 1e6, 1)} µF = ${sf(K4.tau * 1000, 1)} ms. Yarım periyot T/2 = ${sf(K4.th * 1000, 1)} ms ≪ τ.`,
        `Pozitif yarının başı: 2V_p − V_D = ${sf(K4.V0, 1)} V.`,
        `Sonu: ${sf(K4.V0, 1)}·e^(−${sf(K4.th * 1000, 1)}/${sf(K4.tau * 1000, 1)}) ≈ ${sf(K4.Vend, 3)} V; sarkma ΔV ≈ ${sf(K4.droop * 1000, 0)} mV (%${sf((100 * K4.droop) / K4.V0, 2)}).`,
        `Doğrusal yaklaşım: ΔV ≈ ${sf(K4.V0, 1)}·(T/2)/τ ≈ ${sf(K4.lin * 1000, 0)} mV; tam sonuçtan farkı yaklaşık %${sf(100 * (K4.lin / K4.droop - 1), 1)}.`,
        `%1 sınırı: 1 − e^(−(T/2)/(R_L·C)) ≤ 0,01 ⇒ C ≥ (T/2)/(R_L·(−ln 0,99)) ≈ ${sf(K4.Cmin * 1e6, 2)} µF. Seçilen ${sf(K4.C * 1e6, 1)} µF sınırı az farkla sağlar.`,
      ], result: `ΔV ≈ ${sf(K4.droop * 1000, 0)} mV; C_min ≈ ${sf(K4.Cmin * 1e6, 2)} µF`, verify: [K4.lin, K4.droop, 0.01] } },
      { box: 'design', title: 'Dayanıklı analog giriş katı', text: 'Bir 0–5 V sensör sinyalini mikrodenetleyicinin ADC’sine taşıyan ve girişe yanlışlıkla ±24 V gelse bile hasar görmeyen bir giriş katı tasarla. **İsterler:** normal aralıkta sinyali %0,1’den fazla bozmasın; hata durumunda besleme hattını pompalamasın. **Kısıtlar:** koruma diyotlarının sızıntısı ve ADC’nin örnekleme kapasitesi, seri dirençle birlikte bir RC oluşturur. **İpucu:** seri R’yi en kötü hata akımını (≈ (24 − 5,3)/R) sınırlayacak ama ADC’nin örnekleme süresinde kondansatörü doldurmaya engel olmayacak biçimde seç; diyotları besleme hattı yerine bir Zener/TVS’ye kenetlemeyi düşün.' },
      { box: 'read', text: 'Sedra–Smith, *Microelectronic Circuits*: diyot uygulamaları (sınırlayıcı, kenetleyici, tepe dedektörü, katlayıcı). Boylestad–Nashelsky, *Electronic Devices and Circuit Theory*: kırpıcılar, kenetleyiciler ve gerilim çoğaltıcılar. Horowitz–Hill, *The Art of Electronics*: diyot devreleri ve giriş koruması.' },
    ],
    recap: ['Kenetleyicide sarkma ≈ (2V_p − V_D)·(T/2)/(R_L·C); n katlı Cockcroft–Walton’da yük altındaki düşüm n³ ile büyür.'],
    check: [
      { q: 'R_L·C = 10T olan bir kenetleyicide kare dalganın düz kısmı yaklaşık yüzde kaç sarkar?', a: 'Bağıl sarkma ≈ (T/2)/(R_L·C) = 1/20, yani yaklaşık %5.' },
      { q: 'Cockcroft–Walton çoğaltıcıya kat eklemek neden bir noktadan sonra yüklü çıkışı artırmaz?', a: 'Yüksüz çıkış n ile doğrusal artar (2n·V_p), ama yük altındaki düşüm yaklaşık (I/fC)·2n³/3 ile büyür. Bir kat sayısından sonra eklenen kat, kazandırdığından fazla düşüm getirir; çözüm frekansı ya da C’yi büyütmektir.' },
    ],
  },
  'l17-bjt-kutup': {
    blocks: [
      { h: 'Derinleşme: kararlılık katsayıları' },
      { p: 'Kutuplamanın kalitesini sayıyla ifade etmek için I_C’yi değişen parametrelerin fonksiyonu olarak yazıp tam diferansiyelini alırız: **ΔI_C ≈ S_β·Δβ + S_V·ΔV_BE + S_I·ΔI_CBO**. Her katsayı, bir parametredeki küçük değişimin akıma ne kadar yansıdığını söyler. Gerilim bölücü + R_E devresinde I_C = β(V_th − V_BE)/(R_th + (β+1)R_E) ifadesinin türevleri:' },
      { formula: 'S_V = ∂I_C/∂V_BE = −β / (R_th + (β+1)·R_E)\n(β/I_C)·∂I_C/∂β = (R_th + R_E) / (R_th + (β+1)·R_E)\nS_I = ∂I_C/∂I_CBO = (β+1)(1 + R_th/R_E) / (1 + β + R_th/R_E)', where: 'İkinci satır normalize duyarlılıktır: β’daki %1’lik değişimin I_C’de yüzde kaç değişim yarattığı. S_I, ters sızıntı akımı I_CBO içindir.' },
      { p: `Türetme (β için): pay ve paydayı β’ya göre türevle, pay A = V_th − V_BE sabit: ∂I_C/∂β = A·(R_th + R_E)/D², D = R_th + (β+1)R_E. β/I_C ile çarpınca D’lerden biri sadeleşir. Uygulama devresinde (R_th ≈ ${sf(Q.rth / 1000, 2)} kΩ, R_E = 470 Ω, β = 250): normalize S_β ≈ ${sf(SB, 4)}, yani β’daki %10’luk değişim I_C’yi yalnızca ≈ %${sf(SB * 10, 2)} değiştirir. S_V ≈ ${sf(SV * 1000, 2)} mA/V ve S_I ≈ ${sf(SI, 1)}.` },
      { p: `Sıcaklık bu katsayılar üzerinden etki eder. V_BE sabit akımda yaklaşık −2 mV/K değişir; 50 K’lik bir ısınma ΔV_BE ≈ −0,1 V demektir ve ΔI_C ≈ S_V·ΔV_BE ≈ +${smA(DIC_T, 3)} mA (%${sf((100 * DIC_T) / Q.Ic, 1)}) getirir. β da sıcaklıkla artar ve silisyumda I_CBO yaklaşık her 10 K’de iki katına çıkar; ama nA mertebesinde olduğu için küçük sinyal transistörlerinde genellikle ihmal edilir. **Simülatörde sıcaklık, I_CBO ve β dağılımı modellenmez.**` },
      { table: betaTable },
      { caption: 'Uygulama devresinin (12 V, 22k/4,7k, R_C = 2,2 kΩ, R_E = 470 Ω) β’ya duyarlılığı, simülatördeki Ebers–Moll denklemleriyle hesaplandı. Sağdaki sütunlar, β = 250’de aynı I_C’yi veren tek R_B’li (sabit baz akımlı, R_E’siz, R_C = 2,67 kΩ) bir devredir: β iki katına çıkınca akım da iki katına çıkar ve transistör doyuma girer.' },
      { h: 'Derinleşme: Early etkisi ve ısıl kaçak' },
      { p: 'Gerçek BJT’de kollektör–baz geriliminin artması baz bölgesini daraltır ve I_C’yi V_CE ile hafifçe artırır (**Early etkisi**): I_C = I_S·e^(V_BE/V_T)·(1 + V_CE/V_A). V_A Early gerilimidir (küçük sinyal transistörlerinde onlarca–yüzlerce volt). Çıkış eğrileri yatay değil eğimlidir ve hepsinin uzantısı V_CE = −V_A noktasında kesişir. Kutuplamada bu, I_C’yi V_CE/V_A oranında (örneğin 6 V/100 V = %6) artıran ikinci dereceden bir etkidir; asıl önemi küçük sinyalde, çıkış direnci r_o = V_A/I_C olarak ortaya çıkar (17.4). Simülatörün BJT modelinde Early etkisi **yoktur**.' },
      { p: 'Isıl kaçak (thermal runaway): transistörün harcadığı güç P = V_CE·I_C eklemi ısıtır, ısınma aynı V_BE’de daha çok akım demektir, daha çok akım daha çok ısı… Döngünün kırılıp kırılmayacağı R_E’ye ve Q noktasına bağlıdır. R_tot = R_C + R_E ile P_C = I_C·V_CC − I_C²·R_tot olduğundan:' },
      { formula: 'dP_C / dI_C = V_CC − 2·I_C·R_tot = 2·V_CE − V_CC', where: 'V_CE < V_CC/2 ise türev negatiftir: akım artınca transistörün gücü azalır, ısıl geri besleme kendini söndürür. V_CE > V_CC/2 olan katlarda (ör. küçük R_C’li güç katları) R_E ve soğutucu şarttır.' },
      { example: { title: 'Örnek 4: β = 100–400 için kutuplama tasarımı', q: `V_CC = ${D4.vcc} V, BC547 modeli (I_S = 10⁻¹⁴ A). Hedef: I_C = 2 mA, V_E = ${sf(D4.ve, 1)} V, V_CE = ${sf(D4.vce, 1)} V. β üretimde 100–400 arasında dağılıyor. Bölücü akımını en kötü baz akımının 10 katı al, dirençleri E24 serisinden seç ve β = 100, 250, 400 için gerçek I_C’yi hesapla.`, steps: [
        `R_E = V_E/I_C ≈ ${sf(D4.re, 0)} Ω (E24’te var). R_C = (V_CC − V_CE − V_E)/I_C = ${sf(D4.rc / 1000, 1)} kΩ.`,
        `V_BE = V_T·ln(I_C/I_S) = 25,85 mV · ln(2·10¹¹) ≈ ${sf(D4.vbe, 3)} V ⇒ V_B ≈ ${sf(D4.vb, 3)} V.`,
        `En kötü baz akımı β = 100’de 20 µA; bölücü akımı 200 µA ⇒ R2 = V_B/200 µA ≈ ${sf(D4.r2 / 1000, 2)} kΩ → **11 kΩ**. R1 baz akımını da taşır: R1 ≈ (${D4.vcc} − ${sf(D4.vb, 2)})/220 µA ≈ ${sf(D4.r1 / 1000, 1)} kΩ; R2’yi 11 kΩ’a yuvarladığımız için oranı korumak ≈ ${sf(D4.r1x / 1000, 1)} kΩ ister.`,
        `E24 adayları 56 kΩ ve 62 kΩ: 56 kΩ ile β = 250’de I_C ≈ ${smA(D4_56.Ic, 2)} mA (hedefin %${sf(100 * (D4_56.Ic / 0.002 - 1), 0)} üstü); **62 kΩ** ile ≈ ${smA(D4_250.Ic, 3)} mA.`,
        `Tam çözüm (V_BE akımla güncellenerek): β = 100 → I_C ≈ ${smA(D4_100.Ic, 3)} mA, V_CE ≈ ${sf(D4_100.Vce, 2)} V; β = 400 → I_C ≈ ${smA(D4_400.Ic, 3)} mA, V_CE ≈ ${sf(D4_400.Vce, 2)} V.`,
        `Dört katlık β aralığı I_C’de yalnızca %${sf(100 * (D4_400.Ic / D4_100.Ic - 1), 0)}’lik bir yayılma yaratıyor; transistör her durumda aktif bölgede.`,
      ], result: `R_E = 750 Ω, R_C = 3 kΩ, R1 = 62 kΩ, R2 = 11 kΩ; I_C ≈ ${smA(D4_100.Ic, 2)}–${smA(D4_400.Ic, 2)} mA`, verify: [D4_250.Ic, 0.002, 0.03] } },
      { box: 'design', title: 'Pille çalışan kararlı kutuplama', text: '9 V pille çalışan bir ön yükselteç katı için kutuplama tasarla. **İsterler:** −20 … +70 °C ve β = 100–400 aralığında I_C’nin değişimi ±%5’i aşmasın; pil 9 V’tan 7 V’a düşerken de transistör aktif bölgede kalsın. **Kısıt:** bölücü akımı 0,5 mA’i geçmesin. **İpucu:** üç kararlılık katsayısını birlikte değerlendir; V_E’yi büyütmek S_V’yi küçültür ama salınım payını azaltır. V_th besleme ile orantılı olduğundan, pilin düşmesine karşı baz referansını bir LED ya da Zener ile sabitlemeyi düşün.' },
      { box: 'read', text: 'Sedra–Smith, *Microelectronic Circuits*: BJT’nin DC kutuplanması ve Early etkisi. Boylestad–Nashelsky, *Electronic Devices and Circuit Theory*: kutuplama kararlılığı ve kararlılık katsayıları. Horowitz–Hill, *The Art of Electronics*: transistör kutuplaması ve ısıl kaçak.' },
    ],
    recap: ['Kararlılık katsayıları: S_V = −β/(R_th + (β+1)R_E), normalize S_β = (R_th + R_E)/(R_th + (β+1)R_E); V_CE < V_CC/2 olan katta ısıl geri besleme kendini söndürür.'],
    check: [
      { q: 'R_E’yi iki katına çıkarırsan S_V yaklaşık nasıl değişir? Bedeli nedir?', a: 'Paydada (β+1)·R_E baskın olduğundan S_V yaklaşık yarıya iner: I_C, V_BE’nin sıcaklıkla kaymasına yarı yarıya daha az duyarlı olur. Bedeli: V_E büyür, aynı V_CC’de V_CE ve çıkış salınım payı azalır (ya da aynı akım için bölücü yeniden hesaplanmalı).' },
      { q: 'Bir katta V_CE = 0,3·V_CC. Isıl kaçak açısından bu iyi mi kötü mü?', a: 'İyi. dP_C/dI_C = 2V_CE − V_CC = −0,4·V_CC < 0: akım artarsa transistörün harcadığı güç azalır, ısınma kendiliğinden sınırlanır.' },
    ],
  },
  'l17-ce': {
    blocks: [
      { h: 'Derinleşme: Early etkisi ve içsel kazanç' },
      { p: 'Hibrit-π modeline kollektör ile emetör arasına bir **r_o = V_A/I_C** direnci eklenir (Early etkisi, 17.3). Bu direnç, bağımlı akım kaynağının paralelindedir ve AC’de R_C ile yüke paralel gelir. Transistörün ulaşabileceği en büyük gerilim kazancına **içsel kazanç** denir: R_C → ∞ iken |A_v| = g_m·r_o = (I_C/V_T)·(V_A/I_C) = V_A/V_T. Akım sadeleşir: V_A = 100 V ile her akımda ≈ 3870 (≈ 72 dB). Yüksek kazançlı tümleşik yükselteçlerde R_C yerine aktif yük (akım aynası) kullanılmasının nedeni budur.' },
      { formula: 'r_o = V_A / I_C      g_m·r_o = V_A / V_T\nA_v = −g_m · (R_C ‖ r_o ‖ R_L)', where: 'V_A: Early gerilimi. Bu simülatörün BJT modelinde Early etkisi yoktur (r_o = ∞), bu yüzden simülatörde kazanç g_m·R_C formülüne tam uyar.' },
      { p: 'Alt kesim frekansı: kuplaj kondansatörleri ve emetör baypas kondansatörü her biri bir yüksek geçiren köşe oluşturur. Genellikle baskın olan C_E’dir, çünkü emetörden bakılan direnç çok küçüktür: emetör, bazdaki direnci (β+1)’e bölünmüş görür ve buna r_e eklenir. Kısa devre zaman sabitleri yöntemiyle:' },
      { formula: 'f_L,E ≈ 1 / (2π·C_E·R_E,gör)      R_E,gör = R_E ‖ [ r_e + (R_s ‖ R_th)/(β+1) ]', where: 'R_E,gör onlarca ohm mertebesindedir; bu yüzden C_E yüzlerce µF’a çıkabilir. Yüksek frekans tarafında ise Miller etkisi (C_µ’nün (1 + g_m·R_C′) kat büyümesi) kazancı düşürür; eklem kapasiteleri simülatörde modellenmez.' },
      { h: 'Derinleşme: harmonik bozulma' },
      { p: 'Girişe v_be = V̂·cos θ uygulanırsa i_C = I_C·e^(x·cos θ), x = V̂/V_T. Üsteli ikinci dereceye kadar aç ve cos²θ = (1 + cos 2θ)/2 kullan: i_C ≈ I_C·[1 + x·cos θ + x²/4 + (x²/4)·cos 2θ]. Buradan iki sonuç çıkar: ortalama akım x²/4 oranında kayar ve ikinci harmoniğin temel bileşene oranı **HD2 ≈ x/4** olur. Tam sonuç, değiştirilmiş Bessel fonksiyonlarıyla I₂(x)/I₁(x)’tir; aşağıdaki şekil bunu sayısal Fourier ile hesaplar.' },
      { formula: 'HD2 ≈ x/4 = V̂_be / (4·V_T)', where: `Uygulamadaki 4 mV tepe giriş için x ≈ ${sf(0.004 / VT, 3)}, HD2 ≈ %${sf(100 * HD2_4, 1)}. Emetör direnci baypassız bırakılırsa v_be = v_giriş/(1 + g_m·R_E) olur ve geri besleme kalan bozulmayı bir kez daha (1 + g_m·R_E) kat bastırır: **aynı çıkış genliğinde** HD2 (1 + g_m·R_E) kat, **aynı girişte** ise (1 + g_m·R_E)² kat küçülür (negatif geri beslemenin doğrusallaştırıcı etkisi).` },
      { fig: hdFig, caption: 'Baypaslı ortak emetör katında ikinci harmonik bozulma, v_be tepe genliğine göre. x/4 yaklaşımı birkaç mV’a kadar çok iyidir; büyük genliklerde tam değerin biraz üstünde kalır.' },
      { example: { title: 'Örnek 4: Early etkisi, kaynak/yük ve alt kesim frekansı', q: `Baypaslı bir ortak emetör katında I_C = ${sf(C4.Ic * 1000, 1)} mA, β = ${C4.beta}, V_A = ${C4.VA} V; R_th = ${C4.Rth / 1000} kΩ, R_C = ${sf(C4.RC / 1000, 1)} kΩ, R_E = ${sf(C4.RE / 1000, 1)} kΩ (C_E = ${C4.CE * 1e6} µF ile tam baypaslı), kaynak iç direnci R_s = ${C4.Rs / 1000} kΩ, yük R_L = ${C4.RL / 1000} kΩ. Orta bant v_ç/v_s kazancını ve C_E’nin belirlediği alt kesim frekansını bul. r_o’yu ihmal etmek kazancı yüzde kaç şişirirdi?`, steps: [
        `g_m = I_C/V_T ≈ ${sf(C4.gm * 1000, 1)} mS, r_e ≈ ${sf(C4.re, 1)} Ω, r_π = β/g_m ≈ ${sf(C4.rpi / 1000, 2)} kΩ, r_o = V_A/I_C ≈ ${sf(C4.ro / 1000, 1)} kΩ.`,
        `Kollektördeki toplam direnç: R_C ‖ r_o ‖ R_L ≈ ${sf(C4.Rout / 1000, 3)} kΩ ⇒ A_v = −g_m·(…) ≈ ${sf(C4.Av, 1)}.`,
        `Giriş direnci R_g = R_th ‖ r_π ≈ ${sf(C4.Rin / 1000, 2)} kΩ; kaynak bölücüsü R_g/(R_g + R_s) ≈ ${sf(C4.div, 3)}.`,
        `Toplam: v_ç/v_s ≈ ${sf(C4.div, 3)} · (${sf(C4.Av, 1)}) ≈ ${sf(C4.tot, 1)}.`,
        `r_o ihmal edilseydi A_v ≈ ${sf(C4.AvNoRo, 1)} olurdu: %${sf(100 * (C4.AvNoRo / C4.Av - 1), 1)} fazla.`,
        `C_E’nin gördüğü direnç: (R_s ‖ R_th)/(β+1) ≈ ${sf(par(C4.Rs, C4.Rth) / (C4.beta + 1), 2)} Ω, r_e ile ≈ ${sf(C4.re + par(C4.Rs, C4.Rth) / (C4.beta + 1), 2)} Ω, R_E ile paralel ≈ ${sf(C4.rseen, 2)} Ω ⇒ f_L ≈ 1/(2π·${C4.CE * 1e6} µF·${sf(C4.rseen, 1)} Ω) ≈ ${sf(C4.fL, 0)} Hz.`,
      ], result: `v_ç/v_s ≈ ${sf(C4.tot, 1)}; f_L ≈ ${sf(C4.fL, 0)} Hz`, verify: [C4.tot, C4.alt, 0.001] } },
      { box: 'design', title: 'Mikrofon ön yükselteci', text: '9 V ile çalışan tek transistörlü bir mikrofon ön yükselteci tasarla. **İsterler:** |A_v| = 40 ± %10 (β = 100–400 boyunca), giriş direnci ≥ 10 kΩ, 20 Hz’de en fazla 3 dB düşüş, 2 V tepe-tepe çıkışta HD2 < %1, yük 10 kΩ. **İpucu:** emetör direncini ikiye böl: baypassız R_E1 kazancı A_v ≈ −(R_C ‖ R_L)/(r_e + R_E1) ile β’dan bağımsız kılar; bozulma için v_be = v_giriş/(1 + g_m·R_E1) tepe değerinin ≈ 1 mV’un (HD2 = x/4 < %1) altında kaldığını kontrol et. C_E ve kuplaj kondansatörlerini kısa devre zaman sabitleriyle boyutlandır.' },
      { box: 'read', text: 'Sedra–Smith, *Microelectronic Circuits*: BJT küçük sinyal modeli, Early etkisi ve yükselteçlerin frekans cevabı. Razavi, *Fundamentals of Microelectronics*: ortak emetör katı, emetör dejenerasyonu ve frekans cevabı. Gray–Hurst–Lewis–Meyer, *Analysis and Design of Analog Integrated Circuits*: doğrusal olmayan bozulma ve aktif yükler.' },
    ],
    recap: ['Early etkisi r_o = V_A/I_C ekler: A_v = −g_m(R_C ‖ r_o ‖ R_L), içsel kazanç V_A/V_T; ikinci harmonik ≈ v̂_be/(4V_T), dejenerasyon onu aynı çıkış genliğinde (1 + g_m·R_E) kat, aynı girişte (1 + g_m·R_E)² kat azaltır.'],
    check: [
      { q: 'V_A = 100 V olan bir BJT’nin içsel kazancı g_m·r_o kaçtır? I_C’ye bağlı mı?', a: 'g_m·r_o = V_A/V_T = 100/0,02585 ≈ 3870 (≈ 72 dB). I_C sadeleştiği için akımdan bağımsızdır.' },
      { q: 'Baypaslı katta girişe 2 mV tepe verirsen ikinci harmonik bozulma yaklaşık yüzde kaç olur?', a: 'x = 2/25,85 ≈ 0,077; HD2 ≈ x/4 ≈ %1,9.' },
    ],
  },
  'l17-mosfet': {
    blocks: [
      { h: 'Derinleşme: kanal boyu modülasyonu ve içsel kazanç' },
      { p: 'Doymada V_DS arttıkça kısılma noktası akaçtan kaynağa doğru kayar, etkin kanal kısalır ve akım (1 + λV_DS) çarpanıyla hafifçe artar. Küçük sinyal modelinde bu, akaç ile kaynak arasında bir **r_o = ∂V_DS/∂I_D ≈ 1/(λ·I_D)** direnci demektir. İçsel kazanç g_m·r_o = (2I_D/V_ov)·(1/(λI_D)) = **2/(λ·V_ov)**: BJT’de V_A/V_T olan büyüklüğün MOSFET karşılığı. Küçük V_ov hem g_m/I_D’yi hem de içsel kazancı büyütür.' },
      { formula: 'r_o ≈ 1/(λ·I_D)      g_m·r_o ≈ 2/(λ·V_ov)      g_m/I_D = 2/V_ov', where: `Simülatörün 2N7000 modelinde λ = ${sf(LAMBDA, 3)} V⁻¹; uygulama devresinin Q noktasında (V_ov ≈ ${sf(VOV5, 3)} V) içsel kazanç ≈ ${sf(INTR5, 0)}.` },
      { table: gmTable },
      { caption: 'Simülatördeki 2N7000 modeli (k = 0,3 A/V², λ = 0,01 V⁻¹) için akımla değişen küçük sinyal büyüklükleri. Son sütun aynı akımdaki BJT’nin g_m’sidir (g_m/I_C = 1/V_T ≈ 38,7 V⁻¹): MOSFET’in g_m/I_D’si yalnızca V_ov, 2V_T’ye yaklaşınca BJT’ye yetişir.' },
      { h: 'Derinleşme: kare yasasının sınırları ve gövde etkisi' },
      { p: '**Eşik altı (zayıf evirtim):** V_GS, V_th’nin biraz altındayken akım sıfır değildir; MOSFET bu bölgede BJT gibi üstel davranır: I_D ∝ e^(V_GS/(n·V_T)), n ≈ 1,2–1,5. g_m/I_D burada en büyük değerine, 1/(n·V_T)’ye ulaşır; düşük güçlü analog devreler bu yüzden eşik altında çalıştırılır. Kare yasasının verdiği 2/V_ov, V_ov → 0’da sonsuza gider; bu fiziksel değildir ve modelin eşik yakınında geçersiz olduğunu gösterir. **Simülatörde eşik altı modellenmez:** V_GS < V_th iken akım tam sıfırdır.' },
      { p: '**Hız doyması:** kısa kanallı (nanometre ölçekli) transistörlerde yüksek alanda elektron hızı doyar ve akım V_ov² yerine V_ov ile yaklaşık doğrusal artar. **Gövde etkisi:** tümleşik devrede kaynak gövdeye (substrat) göre yükselirse eşik gerilimi artar. Bu üç etki de ayrık 2N7000 ile yapılan bu derste ikincil kalır; 2N7000’de gövde kılıf içinde kaynağa bağlıdır, bu yüzden V_SB = 0’dır.' },
      { formula: 'V_th = V_th0 + γ·(√(2φ_F + V_SB) − √(2φ_F))      k = µ_n·C_ox·(W/L)', where: 'γ: gövde etkisi katsayısı, φ_F: Fermi potansiyeli. Tasarımcı k’yı W/L oranıyla ayarlar: aynı akımda W/L’yi dört katına çıkarmak V_ov’yi yarıya indirir, g_m’yi iki katına çıkarır.' },
      { example: { title: 'Örnek 4: dejenere ortak kaynak katı, r_o dahil', q: `2N7000 modeli (k = ${sf(KM, 1)} A/V², λ = ${sf(LAMBDA, 2)} V⁻¹) I_D = ${M4.Id * 1000} mA’de kutuplanmış. R_D = ${sf(M4.RD / 1000, 1)} kΩ, çıkışa R_L = ${sf(M4.RL / 1000, 1)} kΩ bağlı; kaynak direncinin ${M4.RS} Ω’luk kısmı baypassız, gerisi baypaslı. g_m, r_o ve gerilim kazancını bul; dejenerasyonsuz kazançla karşılaştır.`, steps: [
        `V_ov = √(2I_D/k) ≈ ${sf(M4.vov, 4)} V, g_m = 2I_D/V_ov ≈ ${sf(M4.gm * 1000, 1)} mS, r_o = 1/(λI_D) ≈ ${sf(M4.ro / 1000, 1)} kΩ.`,
        `Akaçtaki dış direnç: R_D ‖ R_L ≈ ${sf(M4.Rd, 0)} Ω.`,
        `Dejenerasyonsuz (R_S tam baypaslı): A_v = −g_m·(R_D ‖ R_L ‖ r_o) ≈ ${sf(-M4.noDeg, 1)}.`,
        `R_S’li tam ifade (akaç–kaynak arasında r_o ile): A_v = −g_m·r_o·R′_D / [R′_D + r_o + R_S + g_m·r_o·R_S] ≈ ${sf(-M4.exact, 2)}.`,
        `r_o’yu ihmal eden basit formül: −g_m·R′_D/(1 + g_m·R_S) ≈ ${sf(-M4.simple, 2)}; fark %${sf(100 * Math.abs(M4.simple / M4.exact - 1), 1)}. Dejenerasyon çıkış direncini büyüttüğü için r_o’nun etkisi neredeyse kaybolur.`,
        `Bedel: kazanç ≈ ${sf(M4.noDeg / M4.exact, 1)} kat düştü; karşılığında kazanç g_m’ye (yani V_th ve k dağılımına) çok daha az bağlı, giriş daha büyük sinyali bozulmadan kabul eder.`,
      ], result: `A_v ≈ ${sf(-M4.exact, 2)} (dejenerasyonsuz ≈ ${sf(-M4.noDeg, 1)})`, verify: [M4.exact, M4.simple, 0.02] } },
      { box: 'design', title: 'Eşik dağılımına dayanıklı ortak kaynak katı', text: '12 V ile çalışan, 2N7000 ile kazancı −8 ± %15 olan bir ortak kaynak yükselteci tasarla. **İsterler:** veri sayfasındaki V_th dağılımı (yaklaşık 0,8–3 V) boyunca I_D 1–3 mA aralığında kalsın; çıkış en az 4 V tepe-tepe bozulmadan salınabilsin. **İpucu:** I_D’nin V_th’ye duyarlılığı için V_G’yi büyük, R_S’yi büyük seç (I_D ≈ (V_G − V_th − V_ov)/R_S); kazanç için R_S’nin yalnızca küçük bir kısmını baypassız bırak ve A_v ≈ −R′_D/(1/g_m + R_S1) bağıntısını kullan. Her iki uç V_th değerinde bölge kontrolü (V_DS ≥ V_ov) yap.' },
      { box: 'read', text: 'Razavi, *Fundamentals of Microelectronics*: MOSFET fiziği, kanal boyu modülasyonu ve ortak kaynak katı. Sedra–Smith, *Microelectronic Circuits*: MOS alan etkili transistörler ve küçük sinyal modeli. Tsividis, *Operation and Modeling of the MOS Transistor*: zayıf evirtim, gövde etkisi ve kısa kanal etkileri.' },
    ],
    recap: ['r_o ≈ 1/(λI_D) ve içsel kazanç 2/(λV_ov); g_m/I_D = 2/V_ov (BJT’de 1/V_T). Kare yasası eşik altında ve kısa kanalda geçersizdir; gövde etkisi V_SB ile V_th’yi yükseltir.'],
    check: [
      { q: 'Aynı I_D’de V_ov’yi yarıya indirirsen (W/L’yi dört katına çıkararak) g_m ve içsel kazanç nasıl değişir?', a: 'g_m = 2I_D/V_ov iki katına çıkar; r_o = 1/(λI_D) aynı kalır (λ sabit varsayımıyla), dolayısıyla içsel kazanç 2/(λV_ov) de iki katına çıkar.' },
      { q: 'Kare yasası g_m/I_D = 2/V_ov verir. V_ov → 0’da bu neden fiziksel değildir?', a: 'Formül sonsuza gider; gerçekte eşik yakınında transistör zayıf evirtime geçer ve g_m/I_D, 1/(n·V_T) değerinde (n ≈ 1,2–1,5 ile ≈ 26–32 V⁻¹) doyar. Kare yasası bu bölgeyi modellemez (simülatörde de V_GS < V_th iken akım sıfırdır).' },
    ],
  },
});
