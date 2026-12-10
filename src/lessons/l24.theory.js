// Seviye 24 konu anlatımı: ders açılınca yüklenir (başlangıç paketini küçük tutar).
// Ders iskeleti (adımlar, sınav, kurulum) l24.js içindedir.
import { plot, sketch, sym, ARROW_DEF } from './kit.js';
import { GEN_R, EPS0, MU0, C_LIGHT, fmt, V1, C1, SOL, LSOL } from './l24.js';

const plateFig = sketch(
  `${ARROW_DEF}<rect class="sk-s" x="70" y="34" width="200" height="8"/><rect class="sk-s" x="70" y="128" width="200" height="8"/>${sym.text(60, 42, '+Q', 'sk-p', 'end')}${sym.text(60, 138, '−Q', 'sk-p', 'end')}${[95, 130, 165, 200, 235].map((px) => sym.arrow(px, 46, px, 124)).join('')}${sym.text(214, 90, 'E = σ/ε', 'sk-al', 'start')}<rect x="115" y="20" width="60" height="68" rx="3" fill="none" class="sk-a" style="stroke-dasharray:5 4"/>${sym.text(145, 14, 'Gauss yüzeyi', 'sk-al')}${sym.arrow(300, 44, 300, 126)}${sym.arrow(300, 126, 300, 44)}${sym.text(310, 90, 'd', 'sk-t', 'start')}${sym.text(170, 158, 'Plaka alanı A,  V = E·d', 'sk-t')}`,
  380,
  170,
);

const rlPlot = plot({
  series: [
    { fn: (t) => 1 - Math.exp(-t), label: 'i / I_son' },
    { fn: (t) => Math.exp(-t), label: 'v_L / V', dash: true },
  ],
  x0: 0,
  x1: 5,
  y0: 0,
  y1: 1.05,
  xlabel: 't / τ   (τ = L / R)',
  ylabel: 'normalize',
  hlines: [{ y: 0.632, label: '%63,2' }],
  vlines: [{ x: 1, label: 'τ' }],
});

const faradayPlot = plot({
  series: [
    { fn: (t) => Math.cos(2 * Math.PI * t), label: 'Φ(t) / Φ_max' },
    { fn: (t) => Math.sin(2 * Math.PI * t), label: 'e(t) / E_max = −dΦ/dt', dash: true },
  ],
  x0: 0,
  x1: 2,
  y0: -1.2,
  y1: 1.2,
  xlabel: 't / T',
  ylabel: 'normalize',
});

const hallFig = sketch(
  `${ARROW_DEF}<rect class="sk-s" x="90" y="55" width="200" height="60" rx="3"/>${sym.arrow(30, 85, 88, 85, 'I')}${sym.arrow(292, 85, 350, 85)}${sym.text(190, 46, '+ + + + + + +', 'sk-p')}${sym.text(190, 132, '− − − − − − −', 'sk-p')}<circle class="sk-s" cx="150" cy="85" r="8"/><circle class="sk-d" cx="150" cy="85" r="2.5"/><circle class="sk-s" cx="230" cy="85" r="8"/><circle class="sk-d" cx="230" cy="85" r="2.5"/>${sym.text(190, 90, 'B (sayfadan dışarı)', 'sk-al')}${sym.arrow(318, 118, 318, 56)}${sym.text(326, 104, 'V_H', 'sk-t', 'start')}${sym.text(190, 158, 'F = q·v × B taşıyıcıları bir kenara iter → enine gerilim', 'sk-t')}`,
  380,
  170,
);

const dispPlot = plot({
  series: [
    { fn: (t) => Math.sin(2 * Math.PI * t), label: 'v_C(t)' },
    { fn: (t) => Math.cos(2 * Math.PI * t), label: 'i = C·dv/dt', dash: true },
  ],
  x0: 0,
  x1: 2,
  y0: -1.2,
  y1: 1.2,
  xlabel: 't / T',
  ylabel: 'normalize',
});

// ------------------------------------------------------------------ konu anlatımı: örnek sayıları ve şekiller
// Çözümlü örneklerdeki bütün sayılar buradaki sabitlerden üretilir (verify ile el hesabına karşı denetlenir).
const Q_E = 1.602e-19;

 // C
/** Bilimsel gösterim: 2,82·10⁻⁴ */
const sci = (v, d = 2) => {
  const [m, e] = v.toExponential(d).split('e');
  const up = { '-': '⁻', '+': '', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
  return `${m.replace('.', ',')}·10${[...e].map((ch) => up[ch]).join('')}`;
};

/** Uzunluğu uygun birimle yaz (km, m, cm, nm). */
const lenStr = (m) => (m >= 1000 ? `${fmt(m / 1000, 0)} km` : m >= 1 ? `${fmt(m, 0)} m` : m >= 0.01 ? `${fmt(m * 100, 1)} cm` : `${fmt(m * 1e9, 0)} nm`);

/** Küçük gerilimi uygun birimle yaz (mV, µV, nV, pV). */
const voltStr = (v) => (v >= 1e-3 ? `${fmt(v * 1e3, 2)} mV` : v >= 1e-6 ? `${fmt(v * 1e6, 1)} µV` : v >= 1e-9 ? `${fmt(v * 1e9, 1)} nV` : `${fmt(v * 1e12, 0)} pV`);

// 24.1 örnekleri
const PP = { A: 50e-4, d: 0.2e-3, er: 3.3, V: 10 };

 // polyester film kondansatör
const PP_C = (EPS0 * PP.er * PP.A) / PP.d;

 // F
const PP_E = PP.V / PP.d;

 // V/m
const SPH = { r: 0.15, Eb: 3e6 };

 // Van de Graaff kubbesi, havanın delinme alanı
const SPH_Q = 4 * Math.PI * EPS0 * SPH.r ** 2 * SPH.Eb;

 // C
const SH = { C2: 150, R: 470 };

 // uygulama devresi, farklı C2
const SH_CS = (C1 * SH.C2) / (C1 + SH.C2);

 // µF, seri eşdeğer
const SH_V = (C1 * V1) / (C1 + SH.C2);

const SH_W = 0.5 * SH_CS * 1e-6 * V1 ** 2;

 // J
const SH_TAU = SH.R * SH_CS * 1e-6;

 // s
const WE1 = 0.5 * EPS0 * 1e6 ** 2;

 // J/m³, 1 MV/m havada
// 24.2 örnekleri
const WIRE = { I: 10, r: 0.05 };

const WIRE_B = (MU0 * WIRE.I) / (2 * Math.PI * WIRE.r);

 // T
const AIRC = { N: 300, D: 0.02, l: 0.05 };

const AIRC_A = Math.PI * (AIRC.D / 2) ** 2;

const AIRC_L = (MU0 * AIRC.N ** 2 * AIRC_A) / AIRC.l;

 // H
const RL = { R: 220, L: 2, t: 0.01 };

const RL_RT = RL.R + GEN_R + 10;

const RL_TAU = RL.L / RL_RT;

 // s
const RL_I = 5 / RL_RT;

 // A
const RL_IT = RL_I * (1 - Math.exp(-RL.t / RL_TAU));

 // A
const WM1 = 1 / (2 * MU0);

 // J/m³, 1 T havada
// 24.3 örnekleri
const RAIL = { B: 0.5, l: 0.2, v: 3, R: 2 };

const RAIL_E = RAIL.B * RAIL.l * RAIL.v;

const RAIL_I = RAIL_E / RAIL.R;

const RAIL_F = RAIL.B * RAIL_I * RAIL.l;

const QI = { N: 20, D: 0.04, B: 0.5e-3, f: 125e3 };

const QI_A = Math.PI * (QI.D / 2) ** 2;

const QI_PHI = QI.B * QI_A;

const QI_E = QI.N * 2 * Math.PI * QI.f * QI_PHI;

 // V tepe
const TR = { V1: 24, n: 0.5, Lm: 2, R: 1000 };

const TR_I2 = (TR.n * TR.V1) / TR.R;

 // A
const TR_IR = TR.n * TR_I2;

 // A, primere yansıyan
const TR_IM = TR.V1 / (2 * Math.PI * 50 * TR.Lm);

 // A, mıknatıslanma
const TR_I1 = Math.hypot(TR_IR, TR_IM);

const CHK3 = 100 * 2 * Math.PI * 50 * 2e-3;

 // V, kendini sına
// 24.4 örnekleri
const SPK = { N: 60, d: 0.025, B: 1, I: 0.5 };

const SPK_L = SPK.N * Math.PI * SPK.d;

const SPK_F = SPK.B * SPK.I * SPK_L;

const HALL2 = { t: 0.2e-3, n: 5e21, I: 2e-3, VH: 0.5e-3 };

const HALL2_NQT = HALL2.n * Q_E * HALL2.t;

const HALL2_B = (HALL2.VH * HALL2_NQT) / HALL2.I;

 // T
const HT = { I: 5e-3, B: 0.02, t: 0.2e-3 };

 // tablo koşulları
const vh = (n) => (HT.I * HT.B) / (n * Q_E * HT.t);

const RLY = { V: 5, R: 70, pull: 0.045, k: 1.3 };

const RLY_I = RLY.k * RLY.pull;

const RLY_RS = RLY.V / RLY_I - RLY.R;

const RLY_I15 = RLY.V / (RLY.R + 15);

const RLY_P15 = RLY_I15 ** 2 * RLY.R;

const RLY_P0 = RLY.V ** 2 / RLY.R;

// 24.5 örnekleri
const C_CALC = 1 / Math.sqrt(MU0 * EPS0);

const ETA0 = Math.sqrt(MU0 / EPS0);

const LAM433 = C_LIGHT / 433e6;

const FR4 = { er: 4.4, l: 0.15 };

const FR4_V = C_LIGHT / Math.sqrt(FR4.er);

const FR4_T = FR4.l / FR4_V;

const AC5 = { f: 500, C: 0.1e-6, Rs: 100 };

const AC5_XC = 1 / (2 * Math.PI * AC5.f * AC5.C);

const AC5_Z = Math.hypot(AC5.Rs + GEN_R, AC5_XC);

const AC5_I = (5 / AC5_Z) * 1000;

 // mA tepe
const AC5_PH = (Math.atan(AC5_XC / AC5.Rs) * 180) / Math.PI;

const SPEC = [
  ['50 Hz (şebeke)', 50],
  ['5 kHz (simülatördeki jeneratörün üst sınırı)', 5e3],
  ['1 MHz (orta dalga radyo)', 1e6],
  ['5 GHz (Wi-Fi)', 5e9],
  ['540 THz (yeşil ışık)', 540e12],
];

const pointFig = sketch(
  `${ARROW_DEF}<circle cx="190" cy="85" r="48" fill="none" class="sk-a" style="stroke-dasharray:5 4"/>${[0, 45, 90, 135, 180, 225, 270, 315]
    .map((a) => {
      const r = (a * Math.PI) / 180;
      return sym.arrow((190 + 16 * Math.cos(r)).toFixed(1), (85 + 16 * Math.sin(r)).toFixed(1), (190 + 70 * Math.cos(r)).toFixed(1), (85 + 70 * Math.sin(r)).toFixed(1));
    })
    .join('')}<circle class="sk-s" cx="190" cy="85" r="12"/>${sym.text(190, 89, '+Q', 'sk-p')}${sym.text(250, 26, 'Gauss küresi (r)', 'sk-al', 'start')}${sym.text(190, 174, 'E her noktada küreye dik, büyüklüğü yalnız r’ye bağlı', 'sk-t')}`,
  380,
  180,
);

const ePlot = plot({
  series: [
    { fn: (r) => 1 / r ** 2, label: 'nokta yük: 1/r²' },
    { fn: (r) => 1 / r, label: 'uzun tel: 1/r', dash: true },
    { fn: () => 1, label: 'geniş plaka: sabit' },
  ],
  x0: 0.5,
  x1: 3,
  y0: 0,
  y1: 4.2,
  xlabel: 'uzaklık r (r = 1’de normalize)',
  ylabel: 'E / E(1)',
});

const wirePlot = plot({
  series: [{ fn: (r) => (r < 1 ? r : 1 / r), label: 'B / B(a)' }],
  x0: 0,
  x1: 5,
  y0: 0,
  y1: 1.1,
  xlabel: 'r / a   (a: tel yarıçapı)',
  ylabel: 'normalize',
  vlines: [{ x: 1, label: 'r = a' }],
});

const solFig = sketch(
  `${ARROW_DEF}${[80, 100, 120, 140, 160, 180, 200, 220, 240, 260, 280, 300].map((x) => `<circle class="sk-s" cx="${x}" cy="55" r="6"/><circle class="sk-d" cx="${x}" cy="55" r="2"/><circle class="sk-s" cx="${x}" cy="115" r="6"/><path class="sk-s" d="M${x - 4} 111 L${x + 4} 119 M${x - 4} 119 L${x + 4} 111"/>`).join('')}${sym.arrow(80, 76, 300, 76)}${sym.text(312, 80, 'B', 'sk-p', 'start')}<rect x="110" y="96" width="160" height="52" fill="none" class="sk-a" style="stroke-dasharray:5 4"/>${sym.text(190, 93, 'h (içeride)', 'sk-al')}${sym.text(276, 146, 'dışarıda H ≈ 0', 'sk-t', 'start')}${sym.text(190, 168, 'Ampère halkası: H·h = (N/l)·h·I  →  H = N·I/l', 'sk-t')}${sym.text(20, 40, 'akım dışarı (•)', 'sk-t', 'start')}${sym.text(20, 136, 'içeri (×)', 'sk-t', 'start')}`,
  380,
  178,
);

const railFig = sketch(
  `${ARROW_DEF}${sym.wire([
    [60, 40],
    [340, 40],
  ])}${sym.wire([
    [60, 130],
    [340, 130],
  ])}${sym.wire([
    [60, 40],
    [60, 60],
  ])}${sym.wire([
    [60, 110],
    [60, 130],
  ])}${sym.resistor(60, 85, 'R', true)}<rect class="sk-s" x="236" y="34" width="8" height="102"/>${[110, 160, 200, 290, 322]
    .flatMap((x) => [65, 108].map((y) => sym.text(x, y, '×', 'sk-p')))
    .join('')}${sym.arrow(252, 85, 300, 85, 'v')}${sym.arrow(226, 118, 226, 52)}${sym.text(218, 88, 'I', 'sk-al', 'end')}${sym.text(150, 30, 'alan A = l·x', 'sk-t')}${sym.text(352, 89, 'l', 'sk-t', 'start')}${sym.text(190, 158, 'B sayfaya giriyor (×) · Φ = B·l·x artıyor → e = B·l·v', 'sk-t')}`,
  380,
  170,
);

const relayPlot = plot({
  series: [
    {
      pts: [
        [0, 0],
        [45, 0],
        [45, 1],
        [80, 1],
      ],
      label: 'akım artarken',
    },
    {
      pts: [
        [80, 1.03],
        [20, 1.03],
        [20, 0.03],
        [0, 0.03],
      ],
      label: 'akım azalırken',
      dash: true,
    },
  ],
  x0: 0,
  x1: 80,
  y0: -0.1,
  y1: 1.5,
  xlabel: 'bobin akımı (mA)',
  ylabel: 'kontak (0 açık, 1 çekili)',
  ticksY: [0, 1],
  vlines: [
    { x: 20, label: 'bırakma' },
    { x: 45, label: 'çekme' },
  ],
});

const bagFig = sketch(
  `${ARROW_DEF}${sym.wire([
    [30, 85],
    [190, 85],
  ])}${sym.wire([
    [220, 85],
    [350, 85],
  ])}<rect class="sk-s" x="190" y="45" width="6" height="80"/><rect class="sk-s" x="214" y="45" width="6" height="80"/>${sym.arrow(40, 72, 85, 72, 'I')}<ellipse cx="120" cy="85" rx="8" ry="40" fill="none" class="sk-a" style="stroke-dasharray:5 4"/><path d="M120 45 C 170 45, 205 50, 205 85 C 205 120, 170 125, 120 125" fill="none" class="sk-a" style="stroke-dasharray:2 3"/>${sym.text(108, 36, 'S₁', 'sk-al')}${sym.text(178, 36, 'S₂', 'sk-al')}${sym.text(205, 140, '∂D/∂t', 'sk-al')}${sym.text(20, 158, 'S₁ teli keser: iletim akımı I', 'sk-t', 'start')}${sym.text(20, 172, 'S₂ plakaların arasından geçer: yalnız yer değiştirme akımı', 'sk-t', 'start')}`,
  380,
  180,
);

// ------------------------------------------------------------------ derinleşme bölümleri (lisans düzeyi): sayılar koddan üretilir
const pts = (n, x0, x1, f) => Array.from({ length: n + 1 }, (_, i) => { const x = x0 + ((x1 - x0) * i) / n; return [x, f(x)]; });

// 24.1 derinleşme: Poisson, sınır koşulları, koaksiyel yapı
const coaxFig = plot({
  series: [{ pts: pts(200, 0.04, 0.96, (x) => 1 / (x * Math.log(1 / x))), label: 'E_max · b / V' }],
  x0: 0,
  x1: 1,
  y0: 0,
  y1: 12,
  xlabel: 'a / b',
  ylabel: 'normalize en büyük alan',
  marks: [{ x: 1 / Math.E, y: Math.E, label: 'a/b = 1/e' }],
});

const CO = { a: 0.45e-3, b: 1.47e-3, er: 2.25, V: 1000, len: 10 };

const CO_LN = Math.log(CO.b / CO.a);

const CO_CP = (2 * Math.PI * EPS0 * CO.er) / CO_LN; // F/m

const CO_EMAX = CO.V / (CO.a * CO_LN);

const CO_AOPT = CO.b / Math.E;

const CO_EOPT = (CO.V * Math.E) / CO.b;

const CO_Z0 = (60 / Math.sqrt(CO.er)) * CO_LN;

const CO_CNUM = (() => {
  // C′ = 2W′/V², W′ = ∫ ½εE²·2πr dr (orta nokta toplamı)
  const n = 20000;
  const d = (CO.b - CO.a) / n;
  let w = 0;
  for (let k = 0; k < n; k++) {
    const r = CO.a + (k + 0.5) * d;
    const e = CO.V / (r * CO_LN);
    w += 0.5 * EPS0 * CO.er * e * e * 2 * Math.PI * r * d;
  }
  return (2 * w) / CO.V ** 2;
})();

const DEEP_GAUSS = [
  { h: 'Derinleşme: Poisson denklemi ve sınır koşulları' },
  { p: 'Gauss yasasının noktasal biçimi ∇·D = ρ’dur. Elektrostatikte alan korunumludur (∮E·dl = 0), bu yüzden E = −∇V yazılabilir. Homojen bir ortamda bu ikisi tek bir denklemde birleşir; iki ortamın sınırında ise Gauss ve korunumluluk yasaları küçük kutu ve küçük halkalara uygulanarak sınır koşulları çıkar:' },
  { formula: '∇²V = −ρ / ε   (Poisson)        ∇²V = 0   (yüksüz bölgede: Laplace)\nSınırda:   D₁ₙ − D₂ₙ = ρ_s        E₁ₜ = E₂ₜ', where: 'n: sınıra dik, t: sınıra teğet bileşen; ρ_s: arayüzdeki serbest yüzey yükü. Teklik teoremi: sınırlarda gerilimi (ya da yükü) belli bir bölgede Laplace denkleminin tek bir çözümü vardır. Simetriden “tahmin edilen” bir alan denklemi ve sınır koşullarını sağlıyorsa doğru çözüm odur.' },
  { p: 'Sınır koşullarının önemli bir sonucu: plakalara paralel iki katmanlı bir dielektrikte (arayüzde serbest yük yok) D katmanlardan aynen geçer, E ise ε ile ters orantılı bölüşülür: E₁/E₂ = ε₂/ε₁. Kondansatör, katman kapasitelerinin serisi gibi davranır. Düşük ε’lu katman (çoğunlukla istenmeyen bir hava boşluğu) alanın büyük kısmını üstlenir ve ilk o delinir. Yüksek gerilim yalıtımındaki hava kabarcıklarının **kısmi boşalma** (partial discharge) başlatması bu yüzdendir.' },
  { h: 'Derinleşme: koaksiyel yapının kapasitesi ve alan tasarımı' },
  {
    steps: [
      'İç iletkenin yarıçapı a, dış iletkenin iç yarıçapı b; iç iletkende birim boyda +λ yük. r yarıçaplı, ℓ boylu silindirik Gauss yüzeyi: D·2πrℓ = λℓ → E = λ/(2πεr), a ≤ r ≤ b.',
      'Gerilim: V = ∫ₐᵇ E dr = (λ/(2πε))·ln(b/a).',
      'Birim boy kapasitesi: C′ = λ/V = 2πε/ln(b/a). Eş merkezli kürelerde aynı yolla C = 4πε·ab/(b − a) çıkar.',
      'En büyük alan iç iletkenin yüzeyindedir: E_max = V/(a·ln(b/a)). b sabitken a·ln(b/a) çarpımının türevi ln(b/a) − 1’dir; sıfır olduğu yerde, yani b/a = e ≈ 2,72’de E_max en küçüktür. Yüksek gerilim kablolarında oran bu yüzden bu değere yakın seçilir.',
    ],
  },
  { formula: 'C′ = 2πε / ln(b/a)        E(r) = V / (r · ln(b/a))        E_max = V / (a · ln(b/a))', where: 'Koaksiyel yapı, a ≤ r ≤ b. Alan merkezden uzaklıkla 1/r gibi azalır; delinmeyi iç iletkenin yüzeyindeki alan belirler.' },
  { fig: coaxFig, caption: 'Dış yarıçap sabitken iç iletkenin yüzeyindeki alanın a/b oranına bağlılığı. Minimum a/b = 1/e’dedir ve yassıdır: oran ondan biraz saptığında alan çok az artar.' },
  {
    list: [
      '**Saçak alanı:** sonlu plakalı kondansatörün kenarında alan dışarı taşar; gerçek C, εA/d’den biraz büyüktür. Aralık plaka boyutuna göre küçüldükçe etki azalır.',
      '**Dielektrik kaybı ve ESR:** AC alanda dielektrik her periyotta yeniden kutuplanır ve enerjinin bir kısmı ısıya döner. Kayıp, kayıp faktörü tan δ ile verilir; kondansatör ideal C’ye seri bir eşdeğer direnç (ESR) gibi davranır.',
      '**Dielektrik soğurma:** kısa devre edilip bırakılan bir kondansatörün uçlarında gerilim yavaş yavaş geri gelir; örnekle-tut devrelerinde hata kaynağıdır.',
      'Saçak alanı, tan δ, ESR ve dielektrik soğurma simülatörde **modellenmez**.',
    ],
  },
  {
    example: {
      title: 'Örnek 4: Koaksiyel kablonun kapasitesi ve en büyük alanı',
      q: 'Polietilen dielektrikli (ε_r = 2,25) bir koaksiyel kablonun iç iletken yarıçapı a = 0,45 mm, dielektriğin dış yarıçapı b = 1,47 mm. (a) Birim boy kapasitesini ve 10 m’lik kablonun kapasitesini bul. (b) Kablo 1 kV’a dayanacak: dielektrikteki en büyük alan nerede ve kaçtır? (c) b sabit kalmak üzere E_max’ı en küçük yapan a nedir, kazanç ne kadardır? (d) Kapasiteyi alan enerjisinden (W′ = ∫½εE²dA) bağımsız olarak denetle.',
      given: ['a = 0,45 mm', 'b = 1,47 mm', 'ε_r = 2,25', 'V = 1 kV', 'ℓ = 10 m'],
      steps: [
        `ln(b/a) = ln ${fmt(CO.b / CO.a, 3)} ≈ ${fmt(CO_LN, 4)}; C′ = 2π · 8,854·10⁻¹² · 2,25 / ${fmt(CO_LN, 4)} ≈ ${fmt(CO_CP * 1e12, 1)} pF/m; 10 m → ${fmt(CO_CP * CO.len * 1e9, 2)} nF.`,
        `E_max = V/(a·ln(b/a)) = 1000/(0,45·10⁻³ · ${fmt(CO_LN, 4)}) ≈ ${fmt(CO_EMAX / 1e6, 2)} MV/m, iç iletkenin yüzeyinde.`,
        `a_opt = b/e ≈ ${fmt(CO_AOPT * 1e3, 3)} mm → E_max = V·e/b ≈ ${fmt(CO_EOPT / 1e6, 2)} MV/m: yalnızca %${fmt((100 * (CO_EMAX - CO_EOPT)) / CO_EMAX, 1)} daha düşük; minimum çok yassıdır.`,
        `Enerji denetimi: W′ = ∫ₐᵇ ½ε·[V/(r·ln(b/a))]²·2πr dr sayısal olarak (20 000 halka) → C′ = 2W′/V² ≈ ${fmt(CO_CNUM * 1e12, 1)} pF/m.`,
        `Ek: aynı oran Z₀ = (60 Ω/√ε_r)·ln(b/a) ≈ ${fmt(CO_Z0, 1)} Ω verir; bu ölçüler 50 Ω’luk RG-58 sınıfı kablolara yakındır (24.5).`,
      ],
      result: `C′ ≈ ${fmt(CO_CP * 1e12, 0)} pF/m (10 m’de ≈ ${fmt(CO_CP * CO.len * 1e9, 2)} nF); 1 kV’ta E_max ≈ ${fmt(CO_EMAX / 1e6, 1)} MV/m. Polietilenin delinme alanı bunun çok üstünde olduğundan kablo bu gerilimde güvenli çalışır; asıl sınırı kusurlar ve hava boşlukları belirler.`,
      verify: [CO_CNUM, CO_CP, 1e-4],
    },
  },
  { box: 'design', title: 'Kapasitif dokunmatik tuş', text: 'Bir kapasitif dokunmatik tuş tasarla: bakır elektrot, üstünde 2 mm kalınlığında cam panel (ε_r ≈ 7). İsterler: parmak dokununca kapasite değişimi ≥ 1 pF; elektrotun toprağa parazitik kapasitesi ≤ 15 pF; komşu tuşlar birbirini tetiklemesin. Parmağı cam üstünde çapı ≈ 10 mm olan topraklı iletken bir disk gibi düşünüp paralel plaka formülüyle elektrot boyutunu kestir. Sonra saçak alanının, elektrotun altındaki toprak düzleminin (parazitik C) ve elektrotu çevreleyen, elektrotla aynı gerilimle sürülen koruma halkasının (guard ring) etkisini tartış. İpucu: koruma halkası elektrotla aynı potansiyelde olduğundan aralarındaki kapasiteden akım akmaz; alan çizgileri yukarı, parmağa doğru yönlenir.' },
  { box: 'read', text: 'Cheng, *Field and Wave Electromagnetics*: Gauss yasası, Poisson ve Laplace denklemleri, sınır koşulları, kapasitans ve elektrostatik enerji. Sadiku, *Elements of Electromagnetics*: elektrostatik sınır değer problemleri, koaksiyel ve küresel kondansatörler. Griffiths, *Introduction to Electrodynamics*: elektrostatik, teklik teoremleri ve dielektrikler.' },
];

// 24.2 derinleşme: Biot–Savart, sonlu solenoid, manyetik devre
const solB = (u, ld) => {
  // eksende B / (μ₀NI/l); u = z/(l/2), ld = l/D
  const h = ld; // l/2 ÷ R = l/D
  const c1 = (h * (1 - u)) / Math.hypot(h * (1 - u), 1);
  const c2 = (h * (1 + u)) / Math.hypot(h * (1 + u), 1);
  return (c1 + c2) / 2;
};

const SOL_CEN = solB(0, AIRC.l / AIRC.D);

const solFigB = plot({
  series: [
    { pts: pts(200, -1.6, 1.6, (u) => solB(u, AIRC.l / AIRC.D)), label: `l/D = ${fmt(AIRC.l / AIRC.D, 1)}` },
    { pts: pts(200, -1.6, 1.6, (u) => solB(u, 10)), label: 'l/D = 10' },
  ],
  x0: -1.6,
  x1: 1.6,
  y0: 0,
  y1: 1.1,
  xlabel: 'z / (l/2)   (±1: bobinin uçları)',
  ylabel: 'B / (μ₀NI/l)',
  vlines: [{ x: -1, label: '' }, { x: 1, label: '' }],
});

const MC = { mur: 2000, lc: 0.05, A: 40e-6, Bmax: 0.3 };

const relC = (mur = MC.mur) => MC.lc / (MU0 * mur * MC.A);

const relG = (g) => g / (MU0 * MC.A);

const GAP_ROWS = [0, 0.1e-3, 0.25e-3, 0.5e-3, 1e-3].map((g) => {
  const N = 100;
  const rt = relC() + relG(g);
  const L = N ** 2 / rt;
  const Is = (MC.Bmax * MC.A * rt) / N;
  return [`${fmt(g * 1000, 2)} mm`, `${fmt(L * 1000, 2)} mH`, `${fmt(Is, 3)} A`, `${fmt(0.5 * L * Is ** 2 * 1000, 2)} mJ`, `%${fmt((100 * relG(g)) / rt, 1)}`];
});

const MD = { N: 60, g: 0.3e-3 };

const MD_RC = relC();

const MD_RG = relG(MD.g);

const MD_RT = MD_RC + MD_RG;

const MD_L = MD.N ** 2 / MD_RT;

const MD_IS = (MC.Bmax * MC.A * MD_RT) / MD.N;

const MD_L0 = MD.N ** 2 / MD_RC;

const MD_IS0 = (MC.Bmax * MC.A * MD_RC) / MD.N;

const MD_L3 = MD.N ** 2 / (relC(3000) + MD_RG);

const DEEP_AMPERE = [
  { h: 'Derinleşme: Biot–Savart ve sonlu solenoid' },
  { p: 'Ampère yasası alanı yalnız yüksek simetride verir. Genel araç **Biot–Savart yasasıdır**: her akım parçasının katkısı vektörel olarak toplanır. Halkanın ekseni üzerindeki alan doğrudan integralden çıkar; solenoid, yan yana dizilmiş halkaların toplamıdır.' },
  { formula: 'dB = (μ₀ / 4π) · I · dl × r̂ / r²        Halka ekseninde:  B = μ₀·I·R² / [2·(R² + z²)^(3/2)]\nSonlu solenoidin ekseninde:  B(z) = (μ₀·N·I / 2l) · (cos α₁ + cos α₂)', where: 'R: halka yarıçapı; z: merkezden eksen boyunca uzaklık; α₁, α₂: eksendeki noktadan solenoidin iki ucundaki sarımlara bakış açıları. Uzun solenoidde iki açı da sıfıra gider ve B = μ₀NI/l olur; tam uçta alan bunun yaklaşık yarısıdır.' },
  { p: `Örnek 2’deki bobinde (D = ${fmt(AIRC.D * 100, 0)} cm, l = ${fmt(AIRC.l * 100, 0)} cm) merkezde cos α = 2,5/√(2,5² + 1²) ≈ ${fmt(SOL_CEN, 3)}: alan, uzun solenoid formülünün verdiği değerin ≈ ${fmt(SOL_CEN, 2)} katıdır ve uçlara doğru yarısına iner. Kısa bobinde L = μ₀N²A/l bu yüzden gerçek değerden büyük çıkar; ölçü oranına bağlı bu düzeltmeye Nagaoka katsayısı denir.` },
  { fig: solFigB, caption: 'Sonlu solenoidin ekseni boyunca alan, uzun solenoid değerine oranla. Kısa bobinde (l/D = 2,5) alan merkezde bile belirgin biçimde düşüktür; uzun bobinde (l/D = 10) içeride neredeyse düzgündür. İki durumda da uçlarda yaklaşık yarıdır.' },
  { h: 'Derinleşme: manyetik devre ve hava aralığı' },
  { p: 'Yüksek μ_r’li bir çekirdekte akı neredeyse tümüyle çekirdeğin içinde kalır, tıpkı bir telin içindeki akım gibi. Bu benzerlik devre analizine çok benzeyen bir hesap yöntemi verir:' },
  {
    steps: [
      'Ampère yasasını çekirdek boyunca kapalı yola uygula: H_ç·l_ç + H_g·g = N·I (g: hava aralığının uzunluğu).',
      'Akı her kesitten aynen geçer (manyetik Gauss): Φ = B·A; çekirdekte B = μ₀μ_r·H_ç, aralıkta B = μ₀·H_g (saçak alanı ihmal).',
      'Yerine koy: Φ·[l_ç/(μ₀μ_rA) + g/(μ₀A)] = N·I. Köşeli parantezdeki terimler **relüktanstır** (ℛ = l/(μA)) ve seri dirençler gibi toplanır.',
      'Akı bağı NΦ = N²I/ℛ_top olduğundan L = N²/ℛ_top. Aralık relüktansı, aynı boydaki çekirdeğinkinden μ_r kat büyüktür: g = l_ç/μ_r olduğunda ikisi eşitlenir.',
    ],
  },
  { formula: 'ℱ = N·I = Φ · ℛ_top        ℛ = l / (μ·A)        L = N² / (ℛ_ç + ℛ_g)        B = N·I / (A · ℛ_top)', where: 'ℱ: manyetomotor kuvvet (amper-sarım). Benzetme: ℱ ↔ gerilim, Φ ↔ akım, ℛ ↔ direnç. Benzetmenin bozulduğu yer: relüktansta enerji harcanmaz, depolanır; ayrıca μ_r sabit değildir ve doymada hızla düşer.' },
  { p: 'Hava aralığı neden bilerek açılır? (1) L, çekirdeğin sıcaklığa ve akıma bağlı μ_r’sinden neredeyse bağımsız olur. (2) Aynı akımda B küçülür, doyma akımı büyür. (3) Depolanabilen en büyük enerji ½·L·I_sat² = ½·B_max²·A²·ℛ_top’tur ve ℛ_top ile artar; enerji ağırlıkla aralıkta depolanır. Güç elektroniğindeki bobinler ve flyback trafoları bu yüzden aralıklıdır; sıradan trafolarda ise mıknatıslanma akımı küçük kalsın diye aralık istenmez. Tablo, μ_r = 2000, l_ç = 50 mm, A = 40 mm², N = 100 sarımlı bir ferrit çekirdek için hesaplandı (tasarım sınırı B_max = 0,3 T).' },
  { table: { head: ['Hava aralığı g', 'L', 'I_sat (B = 0,3 T)', 'En büyük enerji ½LI²', 'Enerjinin aralıktaki payı'], rows: GAP_ROWS } },
  {
    example: {
      title: 'Örnek 4: Hava aralıklı ferrit bobin',
      q: 'Ferrit bir çekirdekte μ_r = 2000, manyetik yol uzunluğu l_ç = 50 mm, kesit A = 40 mm²; çekirdeğe g = 0,3 mm hava aralığı açılmış ve N = 60 sarım sarılmış. Doymaya karşı tasarım sınırı B_max = 0,3 T. (a) Çekirdek ve aralık relüktanslarını, L’yi bul. (b) Doymadan taşınabilecek akım nedir? Aralık olmasaydı L ve bu akım ne olurdu? (c) Enerjinin yüzde kaçı aralıkta depolanır? (d) Sıcaklıkla μ_r 3000’e çıkarsa L yüzde kaç değişir?',
      given: ['μ_r = 2000', 'l_ç = 50 mm', 'A = 40 mm²', 'g = 0,3 mm', 'N = 60', 'B_max = 0,3 T'],
      steps: [
        `ℛ_ç = l_ç/(μ₀μ_rA) ≈ ${sci(MD_RC, 3)} A/Wb; ℛ_g = g/(μ₀A) ≈ ${sci(MD_RG, 3)} A/Wb; ℛ_top ≈ ${sci(MD_RT, 3)} A/Wb.`,
        `L = N²/ℛ_top = 3600/${sci(MD_RT, 3)} ≈ ${fmt(MD_L * 1e3, 3)} mH.`,
        `I_sat = B_max·A·ℛ_top/N = 0,3 · 40·10⁻⁶ · ${sci(MD_RT, 3)}/60 ≈ ${fmt(MD_IS, 2)} A. Aralıksız: L ≈ ${fmt(MD_L0 * 1e3, 2)} mH, I_sat ≈ ${fmt(MD_IS0 * 1000, 0)} mA.`,
        `Seri relüktanslarda aynı akı geçtiğinden enerji relüktanslarla orantılı paylaşılır: ℛ_g/ℛ_top ≈ %${fmt((100 * MD_RG) / MD_RT, 1)} aralıkta.`,
        `μ_r = 3000: ℛ_ç ≈ ${sci(relC(3000), 3)} A/Wb → L ≈ ${fmt(MD_L3 * 1e3, 3)} mH, yani yalnızca +%${fmt(100 * (MD_L3 / MD_L - 1), 1)}.`,
      ],
      result: `L ≈ ${fmt(MD_L * 1e3, 2)} mH ve I_sat ≈ ${fmt(MD_IS, 2)} A. Aralık L’yi ≈ ${fmt(MD_L0 / MD_L, 0)} kat azalttı ama doyma akımını aynı oranda artırdı; depolanabilen enerji ≈ ${fmt((MD_L * MD_IS ** 2) / (MD_L0 * MD_IS0 ** 2), 0)} kat büyüdü ve L, μ_r’deki değişime neredeyse duyarsız hale geldi.`,
      verify: [MD_L * MD_IS, MD.N * MC.Bmax * MC.A, 1e-9],
    },
  },
  { box: 'design', title: 'Düşürücü dönüştürücü bobini', text: 'Bir düşürücü (buck) dönüştürücü için L = 47 µH, tepe akımı 3 A olan bir bobin tasarla. Elinde kesiti A = 50 mm², manyetik yol uzunluğu l_ç = 40 mm olan bir ferrit E çekirdek çifti (μ_r ≈ 2000, B_sat ≈ 0,35 T; tasarımda 0,3 T’yi aşma) ve orta bacağa açılabilen bir hava aralığı var. Sarım sayısını ve aralığı seç; sargının pencereye sığıp sığmadığını ve bakır kaybını (I_rms²·R) kontrol et. İpucu: önce N ≥ L·I_tepe/(B_max·A) ile en az sarımı bul, sonra L = N²/ℛ_top’tan gereken ℛ_top’u ve buradan g ≈ μ₀·A·(ℛ_top − ℛ_ç)’yi hesapla. Aralıktaki saçak alanının etkin kesiti büyüttüğünü, dolayısıyla L’yi biraz artırdığını unutma.' },
  { box: 'read', text: 'Cheng, *Field and Wave Electromagnetics*: Biot–Savart yasası, manyetik devreler ve endüktans. Chapman, *Electric Machinery Fundamentals*: manyetik devreler, relüktans, hava aralığı ve B–H eğrisi. Erickson–Maksimović, *Fundamentals of Power Electronics*: bobin ve trafo tasarımı, hava aralığı ve doyma.' },
];

// 24.3 derinleşme: genel Faraday, bağlaşık bobinler, girdap kaybı
const LM = { rho: 4.7e-7, B: 1.5, f: 50, dens: 7650, mur: 4000, m: 2 };

const eddyV = (d, B = LM.B, f = LM.f) => (Math.PI ** 2 * f ** 2 * B ** 2 * d ** 2) / (6 * LM.rho); // W/m³

const LM_P35 = eddyV(0.35e-3) / LM.dens; // W/kg

const LM_P50 = eddyV(0.5e-3) / LM.dens;

const LM_DELTA = Math.sqrt((2 * LM.rho) / (2 * Math.PI * LM.f * MU0 * LM.mur));

const LM_NUM = (() => {
  // kalınlık boyunca J²ρ ortalaması: J = ωBx/ρ (tepe), zaman ortalaması ½
  const d = 0.35e-3;
  const n = 20000;
  const w = 2 * Math.PI * LM.f;
  let s = 0;
  for (let k = 0; k < n; k++) {
    const x = -d / 2 + ((k + 0.5) * d) / n;
    const j = (w * LM.B * x) / LM.rho;
    s += 0.5 * j * j * LM.rho;
  }
  return s / n / LM.dens;
})();

const eddyFig = plot({
  series: [
    { pts: pts(100, 0, 1, (dm) => eddyV(dm * 1e-3) / LM.dens), label: 'B = 1,5 T' },
    { pts: pts(100, 0, 1, (dm) => eddyV(dm * 1e-3, 1.0) / LM.dens), label: 'B = 1,0 T' },
  ],
  x0: 0,
  x1: 1,
  y0: 0,
  y1: 3,
  xlabel: 'sac kalınlığı d (mm)',
  ylabel: 'girdap kaybı (W/kg), 50 Hz',
  vlines: [{ x: LM_DELTA * 1000, label: 'δ' }],
});

const DEEP_FARADAY = [
  { h: 'Derinleşme: trafo EMK’sı, hareket EMK’sı ve akı kuralı' },
  { p: 'EMK iki farklı yoldan doğabilir: duran bir devrede zamanla değişen B (**trafo EMK’sı**, ∮E·dl = −∫∂B/∂t·dS) ya da sabit bir alanda hareket eden iletken (**hareket EMK’sı**, ∮(v × B)·dl). Ray örneğinde ikincisini kullandık. İkisi tek bir “akı kuralında” birleşir:' },
  { formula: 'e = ∮ (E + v × B) · dl = −∫ ∂B/∂t · dS + ∮ (v × B) · dl = −dΦ/dt', where: 'Yol hareket etsin ya da etmesin EMK, yolun çevrelediği akının toplam değişim hızıdır. Kayan kontaklı bazı düzeneklerde akı kuralı dikkatle uygulanmalıdır; temel yasa her zaman Lorentz kuvvetidir (24.4).' },
  { h: 'Derinleşme: bağlaşık bobinler ve gerçek trafo' },
  { formula: 'v₁ = L₁·di₁/dt + M·di₂/dt        v₂ = M·di₁/dt + L₂·di₂/dt\nW = ½·L₁·i₁² + M·i₁·i₂ + ½·L₂·i₂²  ≥ 0    →    M ≤ √(L₁·L₂)', where: 'Akımlar noktalı uçlardan giriyorsa M artı alınır. Depolanan enerji hiçbir (i₁, i₂) çifti için negatif olamayacağından bu ikinci dereceden ifadenin ayırt edicisi M² − L₁L₂ ≤ 0 olmalıdır: k ≤ 1 bağıntısının kanıtı budur.' },
  { p: 'Gerçek trafo, ideal trafoya şu elemanlar eklenerek modellenir (T eşdeğer devresi): sargı dirençleri R₁ ve R₂; ortak çekirdeğe ulaşmayan akıyı temsil eden kaçak endüktanslar L_σ1 ve L_σ2 (k < 1’den gelir); primere paralel mıknatıslanma endüktansı L_m ve çekirdek kayıplarını temsil eden bir R_c. Kaçak endüktans yük akımıyla gerilim düşümü yapar; R_c, trafo boştayken bile ısınmasının nedenidir. Simülatördeki trafo bunlardan yalnızca sarım oranını, L_m’yi ve sargı dirençlerini içerir; kaçak endüktans ve R_c **modellenmez**.' },
  { h: 'Derinleşme: girdap akımı kaybı ve laminasyon' },
  {
    steps: [
      'Kalınlığı d, öteki boyutları çok büyük, özdirenci ρ olan bir sac, yüzeyine paralel B_m·sin ωt alanında olsun. Sacın orta düzleminden x uzaklıkta kapanan ince bir akım halkası, birim genişlik başına 2x’lik bir alanı çevreler.',
      'Faraday: halkadaki elektrik alanın tepe değeri E = ω·B_m·x, akım yoğunluğu J = E/ρ = ω·B_m·x/ρ; anlık kayıp yoğunluğu J²ρ.',
      'Zamanda ortalama (sin²’nin ortalaması ½) ve kalınlık boyunca ortalama (⟨x²⟩ = d²/12): P_v = ω²B_m²d²/(24ρ) = π²f²B_m²d²/(6ρ).',
      'Kayıp d² ile büyür: aynı demiri d kalınlıkta, birbirinden yalıtılmış saclara bölmek (laminasyon) kaybı d² oranında düşürür. Ferritlerin özdirenci çok yüksek olduğundan girdap kaybı küçüktür; yüksek frekanslı çekirdekler bu yüzden ferrittir.',
    ],
  },
  { formula: 'P_v = π² · f² · B_m² · d² / (6ρ)    (d ≲ δ)        δ = √( 2ρ / (ω·μ) )', where: 'Girdap akımı kaybı yoğunluğu (W/m³). Formül, alanın sacın içine tam girdiği, yani sacın deri derinliğinden (δ; 24.5) ince olduğu durumda geçerlidir. Çekirdek kaybının öteki parçası olan histerezis kaybı f ile orantılıdır ve ayrıca eklenir.' },
  { fig: eddyFig, caption: `Silisyumlu sacta (ρ ≈ 4,7·10⁻⁷ Ω·m, yoğunluk 7650 kg/m³) 50 Hz’de girdap akımı kaybı. δ çizgisi μ_r ≈ ${LM.mur} varsayımıyla hesaplanan deri derinliğidir; ondan kalın saclarda formül kaybı olduğundan büyük gösterir.` },
  {
    example: {
      title: 'Örnek 4: Trafo sacında girdap akımı kaybı',
      q: 'Bir 50 Hz trafosunun çekirdeği silisyumlu sactan (ρ = 4,7·10⁻⁷ Ω·m, yoğunluk 7650 kg/m³, μ_r ≈ 4000 kabul) yapılacak; B_m = 1,5 T. (a) 0,35 mm’lik sacta kilogram başına girdap kaybı nedir? (b) 0,50 mm’lik sac kullanılırsa kayıp ne olur? 2 kg’lık çekirdekte fark kaç W eder? (c) Deri derinliğini hesaplayıp formülün geçerliliğini sına.',
      given: ['ρ = 4,7·10⁻⁷ Ω·m', 'B_m = 1,5 T', 'f = 50 Hz', 'd = 0,35 mm ve 0,50 mm', 'm = 2 kg'],
      steps: [
        `P_v = π²·50²·1,5²·(0,35·10⁻³)²/(6·4,7·10⁻⁷) ≈ ${fmt(eddyV(0.35e-3), 0)} W/m³ → ${fmt(eddyV(0.35e-3), 0)}/7650 ≈ ${fmt(LM_P35, 3)} W/kg.`,
        `Denetim: J²ρ kalınlık boyunca 20 000 dilimde sayısal ortalanınca ${fmt(LM_NUM, 3)} W/kg.`,
        `0,50 mm: kayıp (0,50/0,35)² ≈ ${fmt((0.5 / 0.35) ** 2, 2)} kat → ${fmt(LM_P50, 3)} W/kg. 2 kg’da fark ≈ ${fmt(LM.m * (LM_P50 - LM_P35), 2)} W.`,
        `δ = √(2ρ/(ωμ₀μ_r)) ≈ ${fmt(LM_DELTA * 1000, 2)} mm. 0,35 mm ondan belirgin biçimde ince; 0,50 mm sınıra yakın. Bloklu (lamine edilmemiş) 10 mm’lik bir çekirdekte d ≫ δ olur ve formül geçersizdir: akı yüzeyde toplanır, kayıp yine de çok büyüktür.`,
      ],
      result: `Girdap kaybı 0,35 mm’de ≈ ${fmt(LM_P35, 2)} W/kg, 0,50 mm’de ≈ ${fmt(LM_P50, 2)} W/kg. Toplam çekirdek kaybı histerezis kaybıyla birlikte daha büyüktür; ince sac, sürekli çalışan şebeke trafolarında yıllık enerji kaybını belirgin biçimde azaltır.`,
      verify: [LM_NUM, LM_P35, 1e-3],
    },
  },
  { box: 'design', title: 'Kablosuz şarj bağlantısı', text: '5 W’lık bir kablosuz şarj bağlantısı tasarla: verici ve alıcı bobinlerin çapı 4 cm, aralarında 5 mm; ölçülen bağlaşım k ≈ 0,3, iki bobinin endüktansı ≈ 10 µH, sargı dirençleri ≈ 0,1 Ω; çalışma frekansı 100–200 kHz. İster: alıcı tarafta 5 V’ta 1 A, toplam verim ≥ %70. Bu gevşek bağlaşımda kaçak endüktans büyüktür: alıcıya seri bir kondansatörle rezonans kurmanın (seri kompanzasyon) neden gerekli olduğunu açıkla, kondansatör değerini seç ve bobin kalitesi Q = ωL/R ile k’nın verimi nasıl sınırladığını tartış. İpucu: iki rezonanslı bağlantının erişebileceği en yüksek verim k²·Q₁·Q₂ çarpımı büyüdükçe 1’e yaklaşır. Bobinlerin arkasına konan ferrit levhanın işlevini de yaz.' },
  { box: 'read', text: 'Chapman, *Electric Machinery Fundamentals*: trafo eşdeğer devresi, kaçak ve mıknatıslanma endüktansları, çekirdek kayıpları. Fitzgerald–Kingsley–Umans, *Electric Machinery*: manyetik bağlaşımlı devreler ve elektromekanik enerji dönüşümü. Cheng, *Field and Wave Electromagnetics*: zamanla değişen alanlar, Faraday yasası ve hareket EMK’sı.' },
];

// 24.4 derinleşme: enerji yöntemiyle kuvvet, Bl çarpanı, güç dengesi
const VC = { Bl: 5, R: 6, V: 10, v: 0.5 };

const VC_E = VC.Bl * VC.v;

const VC_I = (VC.V - VC_E) / VC.R;

const VC_F = VC.Bl * VC_I;

const VC_PIN = VC.V * VC_I;

const VC_PJ = VC_I ** 2 * VC.R;

const VC_PM = VC_F * VC.v;

const VC_FS = (VC.Bl * VC.V) / VC.R;

const VC_V0 = VC.V / VC.Bl;

const VC_PMAX = VC.V ** 2 / (4 * VC.R);

const vcFig = plot({
  series: [
    { pts: pts(100, 0, VC_V0, (v) => (VC.Bl * (VC.V - VC.Bl * v)) / VC.R), label: 'kuvvet F (N)' },
    { pts: pts(100, 0, VC_V0, (v) => (v * VC.Bl * (VC.V - VC.Bl * v)) / VC.R), label: 'mekanik güç F·v (W)', dash: true },
  ],
  x0: 0,
  x1: VC_V0,
  y0: 0,
  y1: 9,
  xlabel: 'hız v (m/s)',
  ylabel: 'N  |  W',
  marks: [{ x: VC_V0 / 2, y: VC_PMAX, label: 'en büyük güç' }],
});

const DEEP_LORENTZ = [
  { h: 'Derinleşme: enerji yöntemiyle kuvvet' },
  { p: 'Karmaşık geometrilerde kuvveti F = I·L × B ile parça parça toplamak zordur. Daha güçlü yol **sanal iş** ilkesidir: hareketli parça dx kadar yer değiştirirken yapılan mekanik iş, sistemin enerji dengesinden bulunur.' },
  {
    steps: [
      'Bobin akımı I sabit tutulurken (kaynak bağlı) parça dx kadar yer değiştirsin; endüktans konuma bağlı, L(x).',
      'Kaynağın bu sürede verdiği enerji: ∫v·I dt = I·dλ = I²·dL. Alanda depolanan enerjinin artışı: d(½LI²) = ½I²·dL.',
      'Aradaki fark mekanik işe gider: F·dx = I²·dL − ½I²·dL = ½I²·dL → F = ½·I²·dL/dx.',
      'Tek hava aralıklı elektromıknatısta çekirdek relüktansı ihmal edilirse ℛ ≈ g/(μ₀A) ve L = N²μ₀A/g. Aralık kapandıkça (g azaldıkça) L artar, kuvvet çekicidir: F = ½·I²·N²μ₀A/g². B = μ₀NI/g yerine konunca F = B²A/(2μ₀): yukarıdaki formül yeniden çıktı.',
    ],
  },
  { formula: 'F = ½ · I² · dL/dx   (I sabit)        F = B²·A / (2μ₀)   (aralık yüzeyinde)', where: 'Kuvvet, endüktansı (ya da depolanan enerjiyi) artıran yöndedir: elektromıknatıs armatürü çeker, solenoid valfin pistonu bobinin içine çekilir. Aynı yöntem kondansatör plakaları için F = ½·V²·dC/dx verir.' },
  { h: 'Derinleşme: elektromekanik dönüşüm, geri EMK ve Bl çarpanı' },
  { p: 'Lorentz kuvveti ile hareket EMK’sı aynı fiziğin iki yüzüdür. B alanında boyu l olan bir iletken I akımıyla F = B·l·I kuvveti görür; aynı iletken v hızıyla hareket ederse uçlarında e = B·l·v gerilimi doğar. Hoparlörde bu çarpana **Bl çarpanı** (T·m = N/A = V·s/m), DC motorda **motor sabiti** denir: SI birimlerinde moment sabiti (N·m/A) ile geri EMK sabiti (V·s/rad) sayıca eşittir. Elektrik tarafından bakınca hareketli bobin şöyle görünür:' },
  { formula: 'V = R·I + L·dI/dt + Bl·v        F = Bl·I        V·I = I²·R + d(½·L·I²)/dt + F·v', where: 'Bl·v: geri EMK. Son satır güç dengesidir: kaynak gücü = ısı + manyetik enerjinin değişimi + mekanik güç. Mekanik güç F·v, geri EMK ile akımın çarpımına (e·I) eşittir.' },
  { p: 'Sabit V ile sürülen ve endüktansı ihmal edilen bir aktüatörde I = (V − Bl·v)/R ve F = Bl·(V − Bl·v)/R olur: kuvvet hızla doğrusal azalır; v = 0’da durma kuvveti, F = 0’da boşta hız V/Bl’dir. Mekanik güç F·v bir paraboldür, en büyük değeri V²/(4R)’dir ve boşta hızın yarısında görülür; o noktada giriş gücünün yarısı ısıya gider (verim %50).' },
  { fig: vcFig, caption: 'Örnek 4’teki aktüatörün kuvvet–hız doğrusu ve mekanik güç parabolü. En büyük mekanik güç boşta hızın yarısındadır; en yüksek verim ise boşta hıza yakın, düşük güçte elde edilir.' },
  {
    list: [
      '**Hall katsayısı** R_H = 1/(n·q): işareti taşıyıcı türünü, büyüklüğü yoğunluğu verir. İletkenlikle birlikte ölçülürse **hareketlilik** μ = σ·R_H bulunur; yarı iletken üretiminde Hall ölçümünün asıl kullanımı budur.',
      'Gerçek bir Hall elemanında alan sıfırken de küçük bir gerilim görülür (kontakların tam karşı karşıya olmamasından gelen **ofset**) ve duyarlılık sıcaklıkla değişir. Tümleşik sensörler akımın yönünü periyodik olarak döndürüp (spinning current) ofseti ortalamayla yok eder.',
      '**Siklotron frekansı** ω_c = q·B/m hızdan bağımsızdır: düzgün alandaki yükler, hızları ne olursa olsun (göreli olmayan hızlarda) aynı sürede tur atar. Siklotron ve manyetron bu özelliğe dayanır.',
      'Simülatörde Hall sensörü ve röle kurallarla modellenir; ofset, sıcaklık etkisi ve kuvvetin hava aralığına bağlılığı **modellenmez**.',
    ],
  },
  {
    example: {
      title: 'Örnek 4: Ses bobinli aktüatörde güç dengesi',
      q: 'Ses bobini tipi bir doğrusal aktüatörün Bl çarpanı 5 T·m, bobin direnci 6 Ω; endüktansı ihmal edilecek. Bobin 10 V DC ile sürülüyor. (a) Hareketli parça 0,5 m/s hızla giderken geri EMK, akım ve kuvvet nedir? (b) Bu anda güç dengesini (elektrik, ısı, mekanik) kur; verim kaçtır? (c) Durma kuvveti, boşta hız ve en büyük mekanik güç nedir?',
      given: ['Bl = 5 T·m', 'R = 6 Ω', 'V = 10 V', 'v = 0,5 m/s'],
      steps: [
        `Geri EMK e = Bl·v = 5 · 0,5 = ${fmt(VC_E, 1)} V; I = (V − e)/R = (10 − ${fmt(VC_E, 1)})/6 ≈ ${fmt(VC_I, 3)} A; F = Bl·I ≈ ${fmt(VC_F, 2)} N.`,
        `Güç: giriş V·I ≈ ${fmt(VC_PIN, 2)} W; ısı I²R ≈ ${fmt(VC_PJ, 3)} W; mekanik F·v ≈ ${fmt(VC_PM, 3)} W. Toplam ${fmt(VC_PJ + VC_PM, 2)} W = giriş.`,
        `Verim = F·v/(V·I) = e/V = %${fmt((100 * VC_PM) / VC_PIN, 0)}.`,
        `Durma kuvveti Bl·V/R ≈ ${fmt(VC_FS, 2)} N; boşta hız V/Bl = ${fmt(VC_V0, 1)} m/s; en büyük mekanik güç V²/(4R) ≈ ${fmt(VC_PMAX, 2)} W, v = ${fmt(VC_V0 / 2, 1)} m/s’de.`,
      ],
      result: `0,5 m/s’de F ≈ ${fmt(VC_F, 2)} N ve verim %${fmt((100 * VC_PM) / VC_PIN, 0)}: hız düşükken gücün çoğu bobinde ısıya döner. Verim e/V oranına eşittir; bu yüzden aktüatörler ve motorlar boşta hıza yakın çalıştırıldığında verimlidir.`,
      verify: [VC_PIN, VC_PJ + VC_PM, 1e-9],
    },
  },
  { box: 'design', title: 'Açık döngülü Hall akım sensörü', text: 'Açık döngülü bir Hall akım sensörü tasarla: akım taşıyan bara, hava aralıklı bir ferrit toroidin içinden tek sarım olarak geçiyor; Hall elemanı aralığa yerleştirilecek. İsterler: 0–25 A ölçüm; tam skalada aralıktaki alan, Hall IC’nin doğrusal aralığı olan ±40 mT’yi aşmasın; çözünürlük ≈ 25 mA. Kısıtlar: çekirdek B_sat ≈ 0,35 T; Hall IC’nin duyarlılığı ≈ 50 mV/mT, çıkış gürültüsü ≈ 1 mV RMS. Hava aralığını seç (ipucu: aralık relüktansı baskınsa B ≈ μ₀·I/g). Çözünürlük isteri bu gürültüyle sağlanıyor mu? Ofseti ve sıcaklık kaymasını nasıl kalibre edersin? Kapalı döngülü (sıfır akılı) sensöre geçmenin getirisini ve bedelini tartış.' },
  { box: 'read', text: 'Griffiths, *Introduction to Electrodynamics*: Lorentz kuvveti, manyetik kuvvetlerin iş yapmaması ve hareket EMK’sı. Chapman, *Electric Machinery Fundamentals*: doğrusal DC makinesi, endüklenen kuvvet ve gerilim, motor sabitleri. Streetman–Banerjee, *Solid State Electronic Devices*: Hall etkisi ve taşıyıcı hareketliliğinin ölçülmesi.' },
];

// 24.5 derinleşme: Poynting, deri etkisi, yansıma
const CU = { sigma: 5.8e7 };

const skin = (f, sigma, mur = 1) => 1 / Math.sqrt(Math.PI * f * MU0 * mur * sigma);

const lenAuto = (m) => (m >= 1 ? `${fmt(m, 1)} m` : m >= 0.01 ? `${fmt(m * 100, 1)} cm` : m >= 1e-3 ? `${fmt(m * 1000, 2)} mm` : `${fmt(m * 1e6, 1)} µm`);

const MAT_ROWS = [
  ['Bakır', 5.8e7, 1, '5,8·10⁷'],
  ['Deniz suyu (tipik)', 4, 80, '≈ 4'],
].map(([n, s, er, sl]) => [n, sl, `≈ ${er}`, `${sci(s / (2 * Math.PI * EPS0 * er), 2)} Hz`, lenAuto(skin(50, s)), lenAuto(skin(1e6, s))]);

const skinFig = plot({
  series: [{ pts: pts(200, 0, 10, (lf) => Math.log10(skin(10 ** lf, CU.sigma))), label: 'bakır' }],
  x0: 0,
  x1: 10,
  y0: -6,
  y1: -1,
  xlabel: 'log₁₀ f (Hz)',
  ylabel: 'log₁₀ δ (m)',
  marks: [{ x: Math.log10(50), y: Math.log10(skin(50, CU.sigma)), label: '50 Hz' }, { x: 6, y: Math.log10(skin(1e6, CU.sigma)), label: '1 MHz' }, { x: 9, y: Math.log10(skin(1e9, CU.sigma)), label: '1 GHz' }],
});

const RF = { P: 0.1, Z0: 50, ZL: 75, GdBi: 2, r: 3, f: 2.4e9 };

const RF_G = (RF.ZL - RF.Z0) / (RF.ZL + RF.Z0);

const RF_PD = RF.P * (1 - RF_G ** 2);

const RF_GAIN = 10 ** (RF.GdBi / 10);

const RF_EIRP = RF_PD * RF_GAIN;

const RF_S = RF_EIRP / (4 * Math.PI * RF.r ** 2);

const RF_E = Math.sqrt(RF_S * ETA0);

const RF_H = RF_E / ETA0;

const RF_LAM = C_LIGHT / RF.f;

const DEEP_MAXWELL = [
  { h: 'Derinleşme: Poynting vektörü ve enerji akışı' },
  { p: 'Elektromanyetik dalga enerji taşır. Enerjinin akış yönü ve yoğunluğu **Poynting vektörüyle** verilir: S = E × H (W/m²). Faraday ve Ampère–Maxwell denklemlerinden türetilen **Poynting teoremi**, kapalı bir yüzeyden içeri giren gücün, alanlarda depolanan enerjinin artışına ve ısıya (J·E) eşit olduğunu söyler: devrelerdeki güç dengesinin alan biçimidir.' },
  { formula: '−∮ (E × H) · dS = d/dt ∫ (½εE² + ½μH²) dV + ∫ J · E dV\nDüzlem dalga:  S = E_rms² / η        Uzak alan:  S = P·G / (4πr²),   E_rms = √(S·η₀)', where: 'P·G: antene verilen güç × anten kazancı (EIRP). Uzak alan bağıntısı r ≫ λ ve r antenin boyutuna göre büyükken geçerlidir; boşlukta η₀/(4π) ≈ 30 Ω olduğundan E_rms ≈ √(30·EIRP)/r kısayolu kullanılır.' },
  { p: 'Şaşırtıcı bir sonuç: DC akım taşıyan bir kabloda bile enerji telin içinden değil, çevresindeki alandan akar. Dirençli telin yüzeyinde E tel boyuncadır (üzerinde gerilim düşer), H teli sarar; S = E × H tele doğru, içeri bakar ve yüzey boyunca toplamı tam olarak I²R’dir. Tel enerjiyi taşımaz, ona yol gösterir; iletim hattında da güç iki iletkenin arasındaki alanda ilerler.' },
  { h: 'Derinleşme: iletken ortam ve deri etkisi' },
  { p: 'İletkenliği σ olan bir ortamda Ampère–Maxwell yasasının sağ tarafında iki akım yarışır: iletim akımı σE ve yer değiştirme akımı jωεE. Oranları σ/(ωε)’dur: ≫ 1 ise ortam iyi iletken gibi davranır ve dalga içeride hızla söner; ≪ 1 ise iyi yalıtkan gibi davranır. Aynı malzeme frekansa göre ikisi de olabilir:' },
  { table: { head: ['Malzeme', 'σ (S/m)', 'ε_r', 'σ = ωε olduğu frekans', 'δ (50 Hz)', 'δ (1 MHz)'], rows: MAT_ROWS } },
  { formula: 'δ = 1 / √(π·f·μ·σ)        R_AC ≈ R_DC · r / (2δ)    (yuvarlak tel, r ≫ δ)', where: 'Deri derinliği: iyi iletkende alan ve akım yoğunluğu yüzeyden δ derinlikte 1/e’ye iner. Yüksek frekansta akım yalnızca yüzeydeki ince kabukta aktığından direnç artar; birbirinden yalıtılmış ince tellerden örülen Litz teli bu yüzden kullanılır. Trafo saclarının (24.3) ve deniz altı haberleşmesinin çok düşük frekans seçmesinin nedeni de budur.' },
  { fig: skinFig, caption: 'Bakırda deri derinliğinin frekansla değişimi (log–log): frekans 100 kat artınca δ 10 kat incelir. 50 Hz’de ≈ 9,3 mm, 1 MHz’de ≈ 66 µm, 1 GHz’de ≈ 2 µm.' },
  { p: 'Devre boyutu dalga boyunun onda birini aştığında (pratik kural) iletim hattı etkileri belirir. Z₀ empedanslı bir hat Z_L yüküyle sonlanırsa gelen dalganın bir kısmı yansır; yansıma katsayısı Γ = (Z_L − Z₀)/(Z_L + Z₀)’dır ve yüke aktarılan güç gelen gücün (1 − |Γ|²) katıdır. Γ = 0 ise hat **uyumludur**. Simülatör toplu parametreli olduğundan bu yansımalar **görülmez**.' },
  {
    example: {
      title: 'Örnek 4: Uyumsuz anten ve 3 m’deki alan',
      q: '2,4 GHz’lik bir verici 100 mW (20 dBm) gücü 50 Ω’luk bir kabloyla, giriş empedansı 75 Ω olan bir antene veriyor; antenin kazancı 2 dBi, kablo kaybı ihmal. (a) Yansıma katsayısı, yansıyan güç oranı ve antene giden güç nedir? (b) EIRP nedir? (c) Antenden 3 m uzakta güç yoğunluğu, RMS elektrik alan ve manyetik alan şiddeti kaçtır? Uzak alan varsayımı geçerli mi?',
      given: ['P = 100 mW', 'Z₀ = 50 Ω, Z_L = 75 Ω', 'G = 2 dBi', 'r = 3 m', 'f = 2,4 GHz'],
      steps: [
        `Γ = (75 − 50)/(75 + 50) = ${fmt(RF_G, 2)}; |Γ|² = %${fmt(100 * RF_G ** 2, 0)} yansır → antene ${fmt(RF_PD * 1000, 0)} mW gider. Geri dönüş kaybı −20·log₁₀ ${fmt(RF_G, 1)} ≈ ${fmt(-20 * Math.log10(RF_G), 1)} dB.`,
        `G = 10^(2/10) ≈ ${fmt(RF_GAIN, 3)} → EIRP = ${fmt(RF_PD, 3)} · ${fmt(RF_GAIN, 3)} ≈ ${fmt(RF_EIRP * 1000, 0)} mW.`,
        `S = EIRP/(4π·3²) ≈ ${fmt(RF_S * 1000, 2)} mW/m².`,
        `E_rms = √(S·η₀) ≈ ${fmt(RF_E, 3)} V/m; H = E/η₀ ≈ ${fmt(RF_H * 1000, 2)} mA/m. Kısayol: √(30·EIRP)/r ≈ ${fmt(Math.sqrt(30 * RF_EIRP) / RF.r, 3)} V/m.`,
        `λ = c/f ≈ ${fmt(RF_LAM * 100, 1)} cm; r ≈ ${fmt(RF.r / RF_LAM, 0)}λ: uzak alan varsayımı geçerli.`,
      ],
      result: `Uyumsuzluk gücün yalnızca %${fmt(100 * RF_G ** 2, 0)}’ünü geri yollar; 3 m’de E_rms ≈ ${fmt(RF_E, 2)} V/m, S ≈ ${fmt(RF_S * 1000, 2)} mW/m². Alan uzaklıkla 1/r, güç yoğunluğu 1/r² azalır.`,
      verify: [RF_E, Math.sqrt(30 * RF_EIRP) / RF.r, 0.002],
    },
  },
  { box: 'design', title: 'Uzun kabloda saat sinyali', text: 'Bir sensör kartından 3 m uzaktaki işlemciye 10 MHz saatli bir SPI hattı taşınacak; kenarların yükselme süresi ≈ 5 ns. Kablo: Z₀ ≈ 100 Ω bükümlü çift, dalga hızı ≈ 0,7c. Sürücünün çıkış direnci ≈ 20 Ω, alıcı girişi yüksek empedanslı (≈ 5 pF). İster: alıcıda çınlama ve çift kenar (yansıma kaynaklı yanlış saat) olmasın. Önce hattın tek yön gecikmesini hesapla ve yükselme süresiyle karşılaştırarak hattın “elektriksel olarak uzun” olduğunu göster. Seri (kaynak) sonlandırma ile paralel (yük) sonlandırmayı güç tüketimi, alıcıdaki dalga biçimi ve birden çok alıcı bağlanması açısından karşılaştır; her iki uçta Γ’yı hesapla. Alternatif olarak hız düşürmeyi ya da diferansiyel sürücüyü (RS-485, LVDS) tartış.' },
  { box: 'read', text: 'Cheng, *Field and Wave Electromagnetics*: Poynting teoremi, kayıplı ortamda düzlem dalgalar, deri derinliği ve iletim hatları. Sadiku, *Elements of Electromagnetics*: elektromanyetik dalga yayılımı ve iletim hatları. Pozar, *Microwave Engineering*: iletim hattı teorisi, yansıma katsayısı ve empedans uydurma.' },
];

export const THEORY = {
  'l24-gauss': [
      { h: 'Neden önemli?' },
      { box: 'life', text: 'Telefonunun ekranı parmağını bir kapasitans değişiminden tanır: camın altındaki saydam elektrotlarla parmağın arasında birkaç pikofaradlık bir kondansatör oluşur ve parmak yaklaştıkça bu kapasite artar. Kamera flaşı ise bir kondansatörde biriktirdiği enerjiyi milisaniyede boşaltır. İkisini anlamak için alanın nerede ve ne kadar güçlü olduğunu, enerjinin nerede durduğunu bilmen gerekir.' },
      { h: 'Elektrik alan ve akı' },
      { p: '**Elektrik alan** E, bir noktaya konan küçük artı deneme yüküne birim yük başına etkiyen kuvvettir: E = F/q, birimi V/m (= N/C). Alanı **alan çizgileriyle** çizeriz: çizgiler artı yükten çıkar, eksi yükte biter; sık oldukları yerde alan güçlüdür. **Elektrik akısı** Φ_E = ∫E·dS, bir yüzeyden “geçen” alan miktarıdır: alanın yüzeye dik bileşeni çarpı yüzey alanı.' },
      { p: 'Akıyı bir çemberden geçen yağmura benzetebilirsin: çember yağmura dik tutulursa çok, yana yatırılırsa az su geçer. Benzetme şurada bozulur: alan çizgileri gerçek, sayılabilir nesneler değil, bir çizim kuralıdır; akı da bir şeyin aktığını söylemez. Ayrıca malzeme içinde kutuplanma yükleri E’yi zayıflatır ama **D = εE** vektörü yalnızca serbest yüke bağlıdır. Gauss yasasını bu yüzden D ile yazarız.' },
      { fig: pointFig, caption: 'Nokta yükün alan çizgileri ve küresel Gauss yüzeyi: simetri sayesinde E yüzey üzerinde sabittir.' },
      { h: 'Gauss yasası' },
      { formula: '∮ D · dS = Q_serbest        D = ε·E = ε₀·ε_r·E', where: 'Kapalı bir yüzeyden çıkan toplam elektrik akısı, yüzeyin içindeki serbest yüke eşittir. ε₀ = 8,854 × 10⁻¹² F/m.' },
      { steps: ['+Q yükünü merkez alan, yarıçapı r olan bir küre seç. **Gauss yüzeyi**, hesap için hayal ettiğimiz kapalı yüzeydir; gerçek bir nesne olması gerekmez.', 'Simetri gereği D her noktada küreye diktir ve büyüklüğü küre üzerinde aynıdır; integral çarpıma döner: ∮D·dS = D·4πr².', 'Gauss yasası: D·4πr² = Q → D = Q/(4πr²).', 'Boşlukta E = D/ε₀ = Q/(4πε₀r²): Coulomb yasası. Alan uzaklığın karesiyle azalır, çünkü aynı akı alanı r² ile büyüyen bir yüzeye yayılır.'] },
      { p: 'Gauss yasası her zaman doğrudur ama alanı hesaplamaya yalnızca simetri varken yarar: küresel (nokta yük), silindirik (uzun yüklü tel, E = λ/(2πεr), λ: birim boydaki yük) ve düzlemsel (geniş plaka). Üçünde alan uzaklıkla farklı değişir:' },
      { fig: ePlot, caption: 'Alanın uzaklıkla değişimi (r = 1’de 1’e normalize): nokta yükte 1/r², uzun yüklü telde 1/r, geniş plakanın yakınında sabit.' },
      { h: 'Paralel plakalı kondansatör' },
      { p: 'Alanı A, aralığı d olan iki paralel plakaya ±Q yükü verilsin (d ≪ plaka boyutu, saçak alanı ihmal). Bir yüzü iletkenin içinde, diğer yüzü plakalar arasında kalan kutu biçimli bir Gauss yüzeyi seçilirse akı yalnızca aradaki yüzden çıkar: D·A_kutu = σ·A_kutu → **E = σ/ε = Q/(εA)**. Alan düzgündür; plakalar arası gerilim V = ∫E·dl = E·d olur.' },
      { fig: plateFig, caption: 'Paralel plakalı kondansatör: düzgün alan E = σ/ε, gerilim V = E·d.' },
      { formula: 'C = Q / V = ε₀·ε_r·A / d', where: 'Kapasitans yalnızca **geometriye ve dielektriğe** bağlıdır; uygulanan gerilime değil.' },
      { p: 'Dielektrik neden C’yi büyütür? Alan, malzemenin moleküllerini kutuplar; yüzeylerde biriken bağlı yükler plaka yükünün bir kısmını örter ve aynı Q için E, dolayısıyla V, ε_r kat küçülür. C = Q/V de ε_r kat büyür. Pratik sınır **delinme alanıdır**: E bu değeri aşarsa dielektrik iletkenleşir ve kondansatör bozulur.' },
      { table: { head: ['Dielektrik', 'ε_r (tipik)', 'Delinme alanı (tipik)'], rows: [['Hava', '1,0006', '≈ 3 MV/m'], ['Polyester (MKT)', '≈ 3,3', '≈ 300 MV/m'], ['Kâğıt (yağlı)', '≈ 3,5', '≈ 15–40 MV/m (kalınlığa ve yağa bağlı)'], ['Seramik (X7R)', '≈ 2000–4000', '≈ 10 MV/m']] } },
      { h: 'Alanda depolanan enerji' },
      { formula: 'W = ½·C·V² = ½·Q·V        w_e = ½·ε·E²  (J/m³)', where: 'Enerji plakalarda değil, aradaki **alanda** depolanır: W = w_e × (A·d).' },
      { p: 'Nereden geliyor? Kondansatör q yükündeyken gerilimi v = q/C’dir; dq kadar yükü taşımak v·dq iş ister. 0’dan Q’ya toplarsan W = ∫(q/C)·dq = Q²/(2C) = ½CV². C = εA/d ve V = E·d yerine konunca W = ½εE²·(A·d) çıkar: enerji, alanın kapladığı hacimle orantılıdır.' },
      { h: 'Yük paylaşımı' },
      { p: `V gerilimine dolmuş C₁, boş bir C₂’ye bağlanırsa yük yok olamaz: Q = C₁V = (C₁ + C₂)·V_son → **V_son = C₁V/(C₁ + C₂)**. Enerji ise korunmaz: ½·C₁C₂/(C₁ + C₂)·V² kadarı aradaki dirençte ısıya dönüşür ve bu miktar **direncin değerinden bağımsızdır**. Bu derste C₁ = C₂ = ${C1} µF, V = ${V1} V.` },
      { h: 'Çözümlü örnekler' },
      { example: { title: 'Örnek 1: Film kondansatörün kapasitesi ve alanı', q: `Plaka alanı A = ${fmt(PP.A * 1e4, 0)} cm², aralığı d = ${fmt(PP.d * 1e3, 1)} mm olan polyester (ε_r = ${fmt(PP.er, 1)}) dielektrikli bir kondansatör ${PP.V} V’a dolduruluyor. C, E ve Q kaç?`, given: [`A = ${sci(PP.A, 0)} m²`, `d = ${sci(PP.d, 0)} m`, `ε_r = ${fmt(PP.er, 1)}`], steps: [`C = ε₀ε_r·A/d = 8,854·10⁻¹² · ${fmt(PP.er, 1)} · ${sci(PP.A, 0)} / ${sci(PP.d, 0)} ≈ ${fmt(PP_C * 1e12, 0)} pF.`, `E = V/d = ${PP.V} / ${sci(PP.d, 0)} = ${fmt(PP_E / 1000, 0)} kV/m.`, `Q = C·V ≈ ${fmt(PP_C * 1e12, 0)} pF · ${PP.V} V ≈ ${fmt(PP_C * PP.V * 1e9, 2)} nC.`], result: `C ≈ ${fmt(PP_C * 1e12, 0)} pF, E = ${fmt(PP_E / 1000, 0)} kV/m. Bu alan polyesterin delinme alanının yalnızca %${fmt((PP_E / 300e6) * 100, 2)}’si: güvenlik payı çok büyük, kapasite ise küçük. Büyük C için folyolar sarılır ve dielektrik inceltilir.`, verify: [PP_C * 1e12, 730.5, 0.002] } },
      { example: { title: 'Örnek 2: Metal küre ne kadar yük tutar?', q: `Yarıçapı r = ${fmt(SPH.r * 100, 0)} cm olan metal bir küre (Van de Graaff kubbesi) havada duruyor. Hava ≈ ${fmt(SPH.Eb / 1e6, 0)} MV/m’de delinir. Küre en çok kaç µC yük tutar, yüzey gerilimi kaç kV olur?`, steps: ['Kubbeyi saran küresel bir Gauss yüzeyi, dışarıdaki alanın tüm yük merkezdeymiş gibi olduğunu gösterir: E = Q/(4πε₀r²).', `En büyük alan yüzeydedir. Q_max = 4πε₀r²·E_b = 4π · 8,854·10⁻¹² · ${fmt(SPH.r, 2)}² · ${sci(SPH.Eb, 0)} ≈ ${fmt(SPH_Q * 1e6, 2)} µC.`, `Yüzey gerilimi: V = Q/(4πε₀r) = E_b·r = ${sci(SPH.Eb, 0)} · ${fmt(SPH.r, 2)} = ${fmt((SPH.Eb * SPH.r) / 1000, 0)} kV.`], result: `Yaklaşık ${fmt(SPH_Q * 1e6, 1)} µC ve ${fmt((SPH.Eb * SPH.r) / 1000, 0)} kV. Kubbe büyüdükçe iki sınır da yükselir; sivri uçlarda ise r küçük olduğundan alan yerel olarak büyür ve kıvılcım oradan başlar.`, verify: [SPH_Q * 1e6, 7.51, 0.005] } },
      { example: { title: 'Örnek 3: Uygulama devresinde farklı bir C2', q: `Uygulamadaki devre: C1 = ${C1} µF, ${V1} V’a dolu; R2 = ${SH.R} Ω. C2 yerine ${SH.C2} µF’lık boş bir kondansatör bağlansaydı son gerilim, R2’de ısıya dönen enerji ve paylaşımın zaman sabiti ne olurdu?`, steps: [`Yük: Q = C1·V = ${C1} µF · ${V1} V = ${fmt((C1 * V1) / 1000, 0)} mC.`, `Son gerilim: V_son = Q/(C1 + C2) = ${fmt((C1 * V1) / 1000, 0)} mC / ${C1 + SH.C2} µF = ${fmt(SH_V, 1)} V.`, `Kayıp: ½·(C1·C2/(C1 + C2))·V² = ½ · ${fmt(SH_CS, 0)} µF · ${V1}² = ${fmt(SH_W * 1000, 1)} mJ.`, `Akım R2 ve seri bağlı iki kondansatörden geçer: τ = R2·C1C2/(C1 + C2) = ${SH.R} Ω · ${fmt(SH_CS, 0)} µF ≈ ${fmt(SH_TAU * 1000, 1)} ms.`], result: `Gerilimler ${fmt(SH_V, 1)} V’ta eşitlenir, ${fmt(SH_W * 1000, 1)} mJ R2’de ısıya döner ve eşitlenme yaklaşık 5τ ≈ ${fmt(5 * SH_TAU * 1000, 0)} ms sürer. Uygulamada aynı hesabı C2 = ${C1} µF için yapacaksın.`, verify: [SH_W * 1000, 3, 0.001] } },
      { h: 'Sık hatalar ve gerçek dünya' },
      { box: 'mistake', text: 'Gauss yasasını simetri olmayan bir durumda “E·A = Q/ε” diye kullanmak: yasa toplam akıyı verir; alanın tek tek noktalardaki değerini ancak E yüzey üzerinde sabit ve yüzeye dikse verir. Kısa plakalı bir kondansatörün kenarındaki saçak alanı bu kestirmeyle bulunamaz.' },
      { box: 'mistake', text: 'Kapasitansın gerilime bağlı olduğunu sanmak: C = Q/V oranı sabittir, V iki katına çıkınca Q da iki katına çıkar. (Gerçek X7R seramiklerde C, DC gerilim arttıkça belirgin düşer; bu malzeme kusuru simülatörde modellenmez.)' },
      { box: 'warn', text: 'Simülatör bir alan çözücü değildir: kondansatör tek bir C değeriyle (toplu parametre) modellenir; plaka alanı, aralık, dielektrik delinmesi ve saçak alanı simülasyonda görülmez. Geometri hesabı el hesabıdır; devrede ölçebildiğimiz büyüklükler V, Q = C·V ve enerjidir. Voltmetrelerin 10 MΩ iç direnci kondansatörleri çok yavaş (τ ≈ 1000 s) boşaltır.' },
      ...DEEP_GAUSS,
      { box: 'tip', title: 'Fiziksel anlamı: dielektrik ne yapar?', text: 'Dielektrikteki moleküller alanla hizalanır (kutuplanır) ve plakalardaki yükün bir kısmını içeriden “perdeler”: aynı gerilimde plakalara ε_r kat daha fazla yük sığar, C ε_r kat büyür. Dielektrik dayanım ise ayrı bir özelliktir (V/m): ε_r’si büyük bir malzeme daha düşük alanda delinebilir. Kondansatör seçerken ikisi birlikte değerlendirilir: ε_r birim hacme düşen kapasiteyi, dayanım ise en büyük gerilimi belirler.' },
      { recap: ['E = F/q; akı Φ_E = ∫E·dS, alanın bir yüzeyden geçen miktarıdır.', 'Gauss: ∮D·dS = Q_serbest; simetri varsa alanı verir: nokta yükte Q/(4πε₀r²), plakada σ/ε.', 'C = εA/d yalnızca geometri ve dielektriğe bağlıdır; dielektrik C’yi ε_r kat büyütür, delinme alanı gerilimi sınırlar.', 'W = ½CV² = Q²/(2C); enerji alanda durur, yoğunluğu ½εE².', 'Yük paylaşımında yük korunur, enerjinin bir kısmı dirençte ısıya döner.', 'Poisson/Laplace denklemi ve sınır koşulları (D normal, E teğet bileşende sürekli) alanı belirler; koaksiyelde C′ = 2πε/ln(b/a), E_max = V/(a·ln(b/a)); katmanlı dielektrikte alan düşük ε’lu katmanda yoğunlaşır.'] },
      { check: [{ q: 'Nokta yükten uzaklık iki katına çıkınca alan ne olur? Uzun yüklü telde?', a: 'Nokta yükte dörtte birine (1/r²), telde yarıya (1/r) iner.' }, { q: 'Dolu bir kondansatör kaynaktan ayrıldıktan sonra plakaları birbirinden uzaklaştırılırsa V ne olur?', a: 'Q sabit kalır, C = εA/d azalır, V = Q/C artar. Depolanan enerjideki artış, plakaları ayırmak için yapılan mekanik işten gelir.' }, { q: 'Kapalı bir yüzeyin içinde +2 µC ve −2 µC yük var. Yüzeyden çıkan net akı nedir? Yüzeyde alan her yerde sıfır mıdır?', a: 'Net akı sıfırdır. Alan ise sıfır olmak zorunda değildir: akının bir bölgeden girip başka bölgeden çıkması yeterlidir.' }, { q: 'Yük paylaşımında R2 büyütülürse ısıya dönen enerji değişir mi?', a: 'Hayır; yalnızca süre (τ = R·C₁C₂/(C₁ + C₂)) uzar. Kayıp, kondansatörler ve başlangıç gerilimiyle belirlenir.' }, { q: 'Havada E = 1 MV/m olan bir bölgede enerji yoğunluğu kaç J/m³?', a: `w_e = ½ε₀E² = ½ · 8,854·10⁻¹² · 10¹² ≈ ${fmt(WE1, 2)} J/m³. Havanın delinmeye yakın alanında bile yoğunluk küçüktür; bu yüzden büyük enerji için ε_r’si yüksek, ince dielektrik gerekir.` }, { q: 'Plakalar arasında 0,1 mm hava ve 0,2 mm polyester (ε_r = 3,3) katmanı olan bir kondansatöre gerilim uygulanıyor. Hangi katmandaki alan daha büyüktür, kaç kat?', a: 'Hava katmanındaki: arayüzde serbest yük olmadığından D iki katmanda aynıdır, E_hava/E_polyester = ε_polyester/ε_hava = 3,3. Hava hem daha zayıf bir yalıtkandır hem de daha büyük alanı taşır; ilk o delinir.' }, { q: 'Koaksiyel kablonun b/a oranını büyütürsen birim boy kapasitesi nasıl değişir?', a: 'Azalır: C′ = 2πε/ln(b/a). Oran e ≈ 2,72’den e² ≈ 7,4’e çıkarılınca ln(b/a) 1’den 2’ye çıkar ve C′ yarıya iner.' }] },
    ],
  'l24-ampere': [
      { h: 'Neden önemli?' },
      { box: 'life', text: 'Arabanın ateşleme bobini 12 V’luk aküden binlerce voltluk kıvılcım üretir; MR cihazı ise süperiletken bir solenoidin içinde 1,5–3 T’lık düzgün bir alan tutar. İkisinin tasarımı da aynı soruyla başlar: sarılmış bir telden geçen akım ne kadar alan üretir ve bu alanda ne kadar enerji saklanır?' },
      { h: 'Manyetik alan ve amper-sarım' },
      { p: 'Akım taşıyan her tel çevresinde kapalı halkalar biçiminde bir manyetik alan oluşturur; yönünü **sağ el kuralı** verir: başparmak akım yönünde, kıvrılan parmaklar alan yönünde. İki büyüklük kullanırız: **H** (A/m), yalnızca akımlardan ve geometriden belirlenen alan şiddeti; **B** (tesla), malzemenin katkısını da içeren akı yoğunluğu. B = μH bağıntısındaki μ_r, malzemenin alanı kaç kat güçlendirdiğini söyleyen **bağıl geçirgenliktir**.' },
      { p: 'Bobini su borusundaki ağır bir çarka benzetebilirsin: akımı başlatmak da durdurmak da zaman ister (eylemsizlik). Benzetme şurada bozulur: çark sürtünmeyle enerji harcar, ideal bobin ise enerjiyi kaybetmez, alanında saklar ve geri verir.' },
      { h: 'Ampère yasası' },
      { formula: '∮ H · dl = I_çevrelenen        B = μ·H = μ₀·μ_r·H', where: 'Kapalı bir yol boyunca manyetik alan şiddetinin çizgi integrali, yolun çevrelediği toplam akıma eşittir. μ₀ = 4π × 10⁻⁷ H/m.' },
      { steps: ['Uzun düz telin çevresinde, merkezi telde olan r yarıçaplı bir çember seç (**Ampère halkası**).', 'Simetriden H çember boyunca sabit ve çembere teğettir: ∮H·dl = H·2πr.', 'Ampère: H·2πr = I → H = I/(2πr); boşlukta B = μ₀I/(2πr).', 'Telin içinde (r < a, akım kesite düzgün yayılmış) halka akımın yalnızca r²/a² kadarını çevreler: H = I·r/(2πa²). Alan eksende sıfır, tel yüzeyinde en büyüktür.'] },
      { fig: wirePlot, caption: 'Yarıçapı a olan düz telin alanı: içeride r ile doğrusal artar, dışarıda 1/r ile azalır (tel yüzeyindeki değere normalize).' },
      { p: 'Boyu l, sarım sayısı N olan **uzun** bir solenoidin içinde alan düzgün, dışında yaklaşık sıfırdır. Bir kenarı içeride, karşı kenarı dışarıda kalan dikdörtgen yol seçilirse yalnızca içerideki kenar katkı verir: H·l = N·I → **H = N·I / l**, B = μN·I/l.' },
      { fig: solFig, caption: 'Solenoidin kesiti: üstte akım sayfadan dışarı (•), altta içeri (×). Kesikli Ampère halkasının yalnızca içteki kenarı katkı verir.' },
      { h: 'Akı bağı ve endüktans' },
      { formula: 'Φ = B·A        λ = N·Φ        L = λ / I = μ₀·μ_r·N²·A / l', where: 'Endüktans da kapasitans gibi yalnızca geometriye ve malzemeye bağlıdır. Sarım sayısının **karesiyle** artar: her sarım hem alanı üretir hem de akıyı bağlar.' },
      { steps: ['İçerideki akı yoğunluğu: B = μN·I/l.', 'Tek sarımı kesen akı: Φ = B·A = μN·I·A/l.', 'N sarımın hepsi aynı akıyı keser; **akı bağı** λ = N·Φ = μN²·I·A/l.', 'Endüktansın tanımı L = λ/I: akım sadeleşir, L = μN²A/l kalır. L akıma değil, geometriye ve μ’ye bağlıdır (doyma yoksa).'] },
      { p: `Örnek: N = ${SOL.N}, A = 4 cm², l = 10 cm, μ_r = ${SOL.mur} (ferrit/demir çekirdek) → L ≈ ${fmt(LSOL)} H. Bu dersteki bobin 2 H ve sargı direnci 10 Ω olarak alınmıştır.` },
      { table: { head: ['Çekirdek', 'μ_r (tipik)', 'Doyma B_sat (tipik)'], rows: [['Hava, plastik', '1', 'doymaz'], ['Toz demir', '≈ 10–100', '≈ 1–1,5 T'], ['Ferrit (MnZn)', '≈ 2000–5000', '≈ 0,4–0,5 T'], ['Silisyumlu sac (trafo)', '≈ 4000–8000 (tane yönlendirilmiş sacta haddeleme yönünde ≈ 30 000’e kadar)', '≈ 1,5–2 T']] } },
      { formula: 'W = ½·L·I²        w_m = B² / (2μ)  (J/m³)', where: 'Enerji çekirdekteki ve hava aralığındaki manyetik alanda depolanır.' },
      { p: 'Nereden geliyor? Bobin uçlarındaki gerilim v = L·di/dt, aldığı güç p = v·i = L·i·di/dt. 0’dan I’ya integral alınınca W = ∫L·i·di = ½LI². Solenoidde L = μN²A/l ve B = μNI/l yerine konunca W = B²/(2μ)·(A·l): enerji yoğunluğu çarpı hacim.' },
      { h: 'Devrede ölçülen büyüklük: τ = L/R' },
      { p: 'Bobinin uç denklemi v = dλ/dt = L·di/dt’dir (Faraday yasasının devre biçimi). Seri RL devresine V basamağı uygulanınca L·di/dt + R·i = V → **i(t) = (V/R)·(1 − e^(−t/τ))**, τ = L/R. Akımı doğrudan göremeyiz; seri direncin gerilimi v_R = R·i osiloskopta akımın kopyasıdır.' },
      { fig: rlPlot, caption: 'RL devresinde akım (mavi) ve bobin gerilimi (kesikli). t = τ’da akım son değerinin %63,2’sindedir.' },
      { h: 'Çözümlü örnekler' },
      { example: { title: 'Örnek 1: Kablonun pusulaya etkisi', q: `${WIRE.I} A taşıyan uzun düz bir kablodan ${fmt(WIRE.r * 100, 0)} cm uzaktaki manyetik alan kaç µT? Dünya’nın alanıyla (≈ 50 µT) karşılaştır.`, steps: [`B = μ₀I/(2πr) = 4π·10⁻⁷ · ${WIRE.I} / (2π · ${fmt(WIRE.r, 2)}).`, `4π/2π = 2 sadeleşir: B = 2·10⁻⁷ · ${WIRE.I} / ${fmt(WIRE.r, 2)} = ${fmt(WIRE_B * 1e6, 0)} µT.`], result: `${fmt(WIRE_B * 1e6, 0)} µT: Dünya alanıyla aynı mertebede, pusula belirgin sapar. Gidiş ve dönüş iletkenleri yan yana olan bir kabloda iki alan birbirini büyük ölçüde götürür.`, verify: [WIRE_B * 1e6, 40, 1e-6] } },
      { example: { title: 'Örnek 2: Hava çekirdekli bobin', q: `Çapı ${fmt(AIRC.D * 100, 0)} cm, boyu ${fmt(AIRC.l * 100, 0)} cm olan plastik bir makaraya ${AIRC.N} sarım sarılıyor (hava çekirdek). Endüktansı kaç mH? Sarım iki katına çıkarılsa?`, steps: [`Kesit: A = π·(${fmt(AIRC.D / 2, 2)})² ≈ ${sci(AIRC_A)} m².`, `L = μ₀N²A/l = 4π·10⁻⁷ · ${AIRC.N}² · ${sci(AIRC_A)} / ${fmt(AIRC.l, 2)} ≈ ${fmt(AIRC_L * 1000, 2)} mH.`, `${2 * AIRC.N} sarımda N² dört katına çıkar: ≈ ${fmt(4 * AIRC_L * 1000, 2)} mH.`], result: `Yaklaşık ${fmt(AIRC_L * 1000, 2)} mH (${2 * AIRC.N} sarımda ${fmt(4 * AIRC_L * 1000, 2)} mH). Boy, çapın yalnızca ${fmt(AIRC.l / AIRC.D, 1)} katı olduğu için uzun solenoid formülü L’yi biraz büyük verir: uçlarda alan dışarı taşar.`, verify: [AIRC_L * 1000, 0.711, 0.002] } },
      { example: { title: 'Örnek 3: Uygulama devresinde R = 220 Ω olsaydı', q: `Uygulamadaki devre: 0–5 V kare dalga (${GEN_R} Ω çıkış), L = ${RL.L} H (sargı 10 Ω). Seri direnç 100 Ω yerine ${RL.R} Ω olsaydı τ, son akım ve yükselen kenardan ${fmt(RL.t * 1000, 0)} ms sonra CH2’de görülen gerilim ne olurdu?`, steps: [`R_toplam = ${RL.R} + ${GEN_R} + 10 = ${RL_RT} Ω.`, `τ = L/R_toplam = ${RL.L} / ${RL_RT} ≈ ${fmt(RL_TAU * 1000, 2)} ms; I_son = 5 / ${RL_RT} ≈ ${fmt(RL_I * 1000, 2)} mA.`, `t = ${fmt(RL.t * 1000, 0)} ms: i = I_son·(1 − e^(−t/τ)) = ${fmt(RL_I * 1000, 2)} · (1 − e^(−${fmt(RL.t / RL_TAU, 2)})) ≈ ${fmt(RL_IT * 1000, 2)} mA.`, `CH2 direncin gerilimidir: v_R = ${RL.R} Ω · i ≈ ${fmt(RL.R * RL_IT, 2)} V.`], result: `τ ≈ ${fmt(RL_TAU * 1000, 2)} ms, I_son ≈ ${fmt(RL_I * 1000, 2)} mA, ${fmt(RL.t * 1000, 0)} ms’de v_R ≈ ${fmt(RL.R * RL_IT, 2)} V. Direnç büyüyünce τ kısalır ama son akım da küçülür. Uygulamada aynı hesabı 100 Ω için yapıp osiloskopla karşılaştıracaksın.`, verify: [RL_IT * 1000, 13.45, 0.003] } },
      { h: 'Sık hatalar ve gerçek dünya' },
      { box: 'mistake', text: 'τ hesabında yalnızca görünen direnci almak: akım jeneratörün 50 Ω çıkış direncinden ve bobinin sargı direncinden de geçer. Uygulamada yalnızca 100 Ω’u kullanırsan τ’yu %60 uzun beklersin.' },
      { box: 'mistake', text: 'B ile H’yi karıştırmak: H akımdan ve geometriden gelir (A/m), B çekirdeğe bağlıdır (T). Demir çekirdek aynı akımda H’yi değil B’yi (ve L’yi) μ_r kat büyütür; doyma sınırı B için verilir.' },
      { box: 'warn', text: 'Simülatörde bobin sabit L ve seri sargı direnciyle modellenir. Çekirdek doyması (B–H eğrisi), histerezis kaybı, sarımlar arası kapasitans ve bobinin dışına taşan alan simülasyonda görülmez; N, A, l ve B hesapları el hesabıdır. Gerçek demir çekirdek ~1,5 T’da doyar ve L hızla düşer.' },
      ...DEEP_AMPERE,
      { box: 'mistake', title: 'B ile H’yi karıştırmak', text: 'H (A/m), akımın ve geometrinin oluşturduğu “manyetik zorlama”dır; Ampère yasası doğrudan H’yi verir. B (T) ise malzemenin bu zorlamaya cevabıdır: B = μ₀·μ_r·H. Solenoide demir çekirdek sokmak H’yi değiştirmez, B’yi μ_r kat büyütür; ama yalnız doymaya kadar. Ayrıca ferromanyetik malzemede μ_r sabit değildir, H ile değişir; tablolardaki değerler doğrusal bölgedeki tipik değerlerdir.' },
      { recap: ['Ampère: ∮H·dl = I_çevrelenen; düz telde B = μ₀I/(2πr), uzun solenoidde B = μN·I/l.', 'B = μ₀μ_r·H; ferromanyetik çekirdek B’yi büyütür, doyma B_sat’ta sınırlar.', 'L = λ/I = μN²A/l: sarım sayısının karesiyle artar, doyma yoksa akıma bağlı değildir.', 'W = ½LI²; enerji yoğunluğu B²/(2μ).', 'Seri RL’de τ = L/R_toplam; direncin gerilimi akımın kopyasıdır.', 'Manyetik devrede ℱ = N·I = Φ·ℛ_top, relüktanslar (ℛ = l/(μA)) seri toplanır ve L = N²/ℛ_top; hava aralığı L’yi μ_r’den bağımsızlaştırır, doyma akımını ve depolanabilen enerjiyi artırır.'] },
      { check: [{ q: 'Düz telden 2 cm uzakta B = 100 µT. 8 cm uzakta kaç µT olur?', a: '25 µT: tel dışında B ∝ 1/r ve uzaklık dört katına çıktı.' }, { q: 'Solenoidin içine μ_r = 1000 olan bir çekirdek konursa aynı akımda H, B ve L ne olur?', a: 'H değişmez (yalnız akıma bağlı); B ve L yaklaşık 1000 kat artar. B doymaya yaklaşınca μ düşer ve artış durur.' }, { q: 'Solenoidin boyu iki katına çıkarılır, sarım sayısı ve kesit aynı kalırsa L ne olur?', a: 'Yarıya iner (L = μN²A/l): sarımlar seyrekleşir, B ve akı yarıya düşer.' }, { q: 'Seri RL devresinde akım son değerinin %95’ine ne zaman ulaşır?', a: '1 − e^(−t/τ) = 0,95 → t = τ·ln 20 ≈ 3τ.' }, { q: 'Hava aralığında B = 1 T. Enerji yoğunluğu kaç kJ/m³?', a: `w_m = B²/(2μ₀) = 1 / (2 · 4π·10⁻⁷) ≈ ${fmt(WM1 / 1000, 0)} kJ/m³. Elektrik alanla (24.1’deki 1 MV/m örneği) karşılaştırınca manyetik alanın çok daha yoğun enerji taşıdığı görülür.` }, { q: 'Aralıklı bir ferrit çekirdekte ℛ_g ≈ 20·ℛ_ç. Sıcaklıkla μ_r %30 düşerse L ne kadar değişir?', a: 'ℛ_ç 1/0,7 ≈ 1,43 katına çıkar; ℛ_top 21 birimden ≈ 21,43’e çıkar, L ≈ %2 düşer. Aralıksız çekirdekte L doğrudan %30 düşerdi.' }, { q: 'Uzun bir solenoidin tam ucunda, eksen üzerindeki alan merkezdekine göre yaklaşık ne kadardır?', a: 'Yarısı: uçtaki noktadan bakınca bir uçtaki sarımlar 90°’de (cos α = 0), öteki uçtakiler ≈ 0°’de (cos α ≈ 1) görülür; B ≈ μ₀NI/(2l).' }] },
    ],
  'l24-faraday': [
      { h: 'Neden önemli?' },
      { box: 'life', text: 'Telefonunu kablosuz şarj altlığına koyduğunda iki bobin arasında hiç tel yoktur; enerji değişen manyetik akı üzerinden geçer. Elektro gitarın manyetiği de aynı ilkeyle çalışır: titreşen çelik tel mıknatısın akısını değiştirir ve bobinde milivoltluk bir ses sinyali doğar. Sabit bir mıknatıs ise bobinin yanında saatlerce dursa tek bir mikrovolt üretmez.' },
      { h: 'Akı değişimi ve EMK' },
      { p: '**Manyetik akı** Φ = ∫B·dS (birimi weber, Wb = T·m²), bir yüzeyden geçen B miktarıdır. **EMK** (elektromotor kuvvet), kapalı bir yol boyunca birim yük başına yapılan iştir; devrede bir pil gibi davranır ama kaynağı kimyasal değil, değişen akıdır. Faraday’ın gözlemi: EMK akının büyüklüğüne değil, **değişim hızına** bağlıdır.' },
      { h: 'Faraday ve Lenz' },
      { formula: 'e = −N · dΦ/dt        ∮ E · dl = −d/dt ∫ B · dS', where: 'Bir sargıda endüklenen gerilim, sargıyı kesen akının **değişim hızıyla** orantılıdır. Eksi işareti Lenz yasasıdır: endüklenen akım, kendisini doğuran akı değişimine karşı koyar.' },
      { fig: faradayPlot, caption: 'Sinüzoidal akı ve endüklenen gerilim: gerilim, akının türevidir; akının tepe yaptığı anda sıfırdır.' },
      { p: 'Lenz yasasının somut hali: bakır bir borunun içine bırakılan güçlü bir mıknatıs çok yavaş düşer. Düşen mıknatıs borudaki akıyı değiştirir, boru duvarında **girdap akımları** dolaşır ve onların alanı mıknatısı frenler. İşaret ters olsaydı endüklenen akım düşüşü hızlandırır, enerji yoktan var olurdu.' },
      { h: 'Türetme: raylarda kayan çubuk' },
      { steps: ['Aralığı l olan iki ray bir uçta R direnciyle kapatılmış; B sayfaya dik ve düzgün. Raylar üstünde v hızıyla kayan bir çubuk devreyi tamamlıyor.', 'Devrenin çevrelediği alan l·x’tir ve x her saniye v kadar artar: Φ = B·l·x, dΦ/dt = B·l·v.', 'Faraday: |e| = B·l·v. Aynı sonuç çubuktaki yüklere etkiyen q·v × B kuvvetinden de çıkar: birim yük başına kuvvet v·B, çubuk boyunca iş v·B·l.', 'Lenz: akım I = e/R çubukta F = B·I·l kuvveti doğurur ve bu kuvvet harekete karşıdır. Çubuğu sabit hızla itmek için F·v = e·I kadar mekanik güç gerekir: jeneratörün enerji dengesi.'] },
      { fig: railFig, caption: 'Raylarda kayan çubuk: alan sayfaya giriyor, çubuk sağa gidince akı artar; endüklenen akım bu artışa karşı koyan yönde (devrede saat yönünün tersine) döner.' },
      { table: { head: ['Durum', 'dΦ/dt', 'Endüklenen EMK'], rows: [['Bobinin yanında duran sabit mıknatıs', '0', 'Yok'], ['Mıknatıs bobine yaklaşıyor ya da uzaklaşıyor', '≠ 0', 'Var; yönü harekete göre değişir'], ['Trafo primerinde sabit DC akım', '0', 'Yok (sekonder 0 V)'], ['DC devresi anahtarla açılıp kapanıyor', 'Kısa süre ≠ 0', 'Tek darbe'], ['Primerde 50 Hz AC', 'Sürekli ≠ 0', 'Sürekli 50 Hz sinüs']] } },
      { h: 'Karşılıklı endüktans' },
      { formula: 'v₂ = M · di₁/dt        M = k·√(L₁·L₂)        (0 ≤ k ≤ 1)', where: 'Birinci sargının akımı, ikinci sargıyı da kesen bir akı üretir. k bağlaşım katsayısıdır; ortak demir çekirdekte k ≈ 1.' },
      { p: 'Aynı çekirdek akısı Φ her iki sargıyı keserse v₁ = N₁·dΦ/dt ve v₂ = N₂·dΦ/dt olur; oranlanınca **v₂/v₁ = N₂/N₁ = n**. Sinüzoidal akı Φ = Φ_max·sin ωt için gerilimin etkin değeri:' },
      { formula: 'V_rms = (2π/√2) · f · N · Φ_max ≈ 4,44 · f · N · Φ_max', where: 'Trafo gerilim denklemi. Çekirdek kesiti, Φ_max = B_max·A doymaya girmeyecek biçimde seçilir.' },
      { steps: ['Φ = Φ_max·sin ωt ise e = N·dΦ/dt = N·ω·Φ_max·cos ωt.', 'Tepe değer: E_max = N·2πf·Φ_max.', 'Sinüste etkin değer tepe/√2’dir: V_rms = (2π/√2)·f·N·Φ_max ≈ 4,44·f·N·Φ_max.'] },
      { h: 'DC’de ne olur?' },
      { p: 'Sabit akımda dΦ/dt = 0: sekonderde gerilim **yoktur** ve primer yalnızca sargı direnci kadar (bu modelde 0,5 Ω) direnç gösterir; akımı sınırlayan bir şey yoksa sargı yanar. Yalnızca akımın **değiştiği** anlarda (bağlama ve kesme anı) kısa bir darbe endüklenir. Bu devrede pil bağlandığı anda sekonderde ≈ 4,4 V’luk, ≈ 20 ms zaman sabitiyle sönen tek bir darbe oluşur.' },
      { h: 'Çözümlü örnekler' },
      { example: { title: 'Örnek 1: Ray jeneratörü', q: `B = ${fmt(RAIL.B, 1)} T alanda, aralığı ${fmt(RAIL.l * 100, 0)} cm olan raylar üstünde bir çubuk ${RAIL.v} m/s ile kayıyor; devre ${RAIL.R} Ω ile kapalı. EMK, akım, çubuğu frenleyen kuvvet ve gereken mekanik güç ne?`, steps: [`e = B·l·v = ${fmt(RAIL.B, 1)} · ${fmt(RAIL.l, 1)} · ${RAIL.v} = ${fmt(RAIL_E, 2)} V.`, `I = e/R = ${fmt(RAIL_E, 2)} / ${RAIL.R} = ${fmt(RAIL_I, 2)} A.`, `F = B·I·l = ${fmt(RAIL.B, 1)} · ${fmt(RAIL_I, 2)} · ${fmt(RAIL.l, 1)} = ${fmt(RAIL_F * 1000, 0)} mN.`, `Mekanik güç F·v = ${fmt(RAIL_F * RAIL.v * 1000, 0)} mW; elektriksel güç e·I = ${fmt(RAIL_E * RAIL_I * 1000, 0)} mW.`], result: `EMK ${fmt(RAIL_E, 2)} V, akım ${fmt(RAIL_I, 2)} A, fren kuvveti ${fmt(RAIL_F * 1000, 0)} mN. Mekanik ve elektriksel güç eşittir: Lenz yasası enerji korunumunun kendisidir.`, verify: [RAIL_F * RAIL.v * 1000, 45, 1e-6] } },
      { example: { title: 'Örnek 2: Kablosuz şarj bobini', q: `Kablosuz şarj alıcısının bobini ${QI.N} sarımlı, çapı ${fmt(QI.D * 100, 0)} cm. Verici, bobinden geçen ve tepe değeri ${fmt(QI.B * 1000, 1)} mT olan ${fmt(QI.f / 1000, 0)} kHz’lik sinüzoidal bir alan üretiyor (alan bobin yüzeyinde düzgün varsayılsın). Endüklenen gerilimin tepe ve etkin değeri ne?`, steps: [`A = π·(${fmt(QI.D / 2, 2)})² ≈ ${sci(QI_A)} m²; Φ_max = B·A ≈ ${sci(QI_PHI)} Wb.`, `E_max = N·2πf·Φ_max = ${QI.N} · 2π · ${fmt(QI.f / 1000, 0)}·10³ · ${sci(QI_PHI)} ≈ ${fmt(QI_E, 2)} V.`, `V_rms = E_max/√2 ≈ ${fmt(QI_E / Math.SQRT2, 2)} V.`], result: `Tepe ≈ ${fmt(QI_E, 2)} V, etkin ≈ ${fmt(QI_E / Math.SQRT2, 2)} V. Akı yoğunluğu çok küçük olduğu halde gerilim yüksektir, çünkü e frekansla orantılıdır. Kablosuz şarjın 50 Hz yerine yüz kilohertzler mertebesinde çalışmasının nedeni budur.`, verify: [QI_E, 9.87, 0.002] } },
      { example: { title: 'Örnek 3: Uygulama trafosunda mıknatıslanma akımı', q: `Uygulamadaki trafo (n = ${fmt(TR.n, 1)}, primerde L_m = ${TR.Lm} H mıknatıslanma endüktansı, sekonderde 1 kΩ yük) 12 V yerine ${TR.V1} V (RMS), 50 Hz kaynağa bağlansaydı primer kaç mA (RMS) çekerdi? Sargı dirençlerini ihmal et.`, steps: [`Sekonder: V₂ = n·V₁ = ${fmt(TR.n * TR.V1, 0)} V; I₂ = V₂/1 kΩ = ${fmt(TR_I2 * 1000, 0)} mA.`, `Yük akımının primere yansıyan kısmı: I₁′ = n·I₂ = ${fmt(TR_IR * 1000, 0)} mA (gerilimle aynı fazda).`, `Mıknatıslanma akımı: I_m = V₁/(ωL_m) = ${TR.V1} / (2π · 50 · ${TR.Lm}) ≈ ${fmt(TR_IM * 1000, 1)} mA (90° geride).`, `Fazörel toplam: I₁ = √(I₁′² + I_m²) ≈ ${fmt(TR_I1 * 1000, 1)} mA.`], result: `≈ ${fmt(TR_I1 * 1000, 1)} mA. Hafif yükte primer akımının büyük kısmı çekirdeği mıknatıslamaya gider ve ortalama güç taşımaz. Bu devrede AC kolda ampermetre olmadığı için bu bir el hesabıdır.`, verify: [TR_I1 * 1000, 38.67, 0.002] } },
      { h: 'Sık hatalar ve gerçek dünya' },
      { box: 'mistake', text: 'EMK’yı akının büyüklüğüyle orantılı sanmak: güçlü ama sabit bir mıknatıs hiç gerilim üretmez, zayıf ama hızlı değişen bir alan büyük gerilim üretir. Sinüste gerilim, akının sıfırdan geçtiği anda en büyüktür.' },
      { box: 'mistake', text: 'Trafoyu DC’yi de düşüren bir eleman sanmak: DC’de sekonder 0 V’tur ve primer yalnızca sargı direncidir. Bir trafoyu sınırlayıcı direnç olmadan pile ya da DC kaynağa bağlamak gerçekte sargıyı ısıtıp yakar.' },
      { box: 'warn', text: 'Simülatördeki transformatör: ideal sarım oranı + primerde 2 H mıknatıslanma endüktansı + sargı dirençleri (primer 0,5 Ω, sekonder 0,2 Ω). Kaçak akı (k < 1), çekirdek doyması, histerezis ve girdap akımı kayıpları modellenmez; akı Φ doğrudan ölçülemez, 4,44·f·N·Φ hesabı el hesabıdır. Hareketle endükleme (bir mıknatısı bobine yaklaştırma) da simülasyonda yoktur.' },
      ...DEEP_FARADAY,
      { box: 'tip', title: 'Fiziksel anlamı: Faraday’daki eksi işareti', text: 'Eksi işareti (Lenz yasası), endüklenen akımın akı değişimine karşı koyan yönde aktığını söyler. İşaret pozitif olsaydı endüklenen akım akıyı daha da artırır, bu da daha büyük akım endüklerdi: enerji yoktan var olurdu. Bir iletkeni mıknatısa hızla yaklaştırınca hissedilen direnç, girdap akımı freni ve indüksiyonlu ocak bu ilkenin sonuçlarıdır.' },
      { recap: ['Φ = ∫B·dS; Faraday: e = −N·dΦ/dt, EMK akının değişim hızına bağlıdır.', 'Lenz: endüklenen akım kendisini doğuran değişime karşı koyar; enerji korunumunun sonucudur.', 'Hareketle endükleme: e = B·l·v; frenleyici kuvvet F = B·I·l, mekanik güç = elektriksel güç.', 'Ortak akıda v₂/v₁ = N₂/N₁; M = k·√(L₁L₂).', 'V_rms = 4,44·f·N·Φ_max; DC’de dΦ/dt = 0, sekonder gerilimi yoktur.', 'EMK = −dΦ/dt hem trafo hem hareket EMK’sını kapsar; bağlaşık bobinlerde enerji koşulu k ≤ 1’i verir; girdap kaybı P_v = π²f²B_m²d²/(6ρ) laminasyonla d² oranında düşer.'] },
      { check: [{ q: 'Bir bobindeki akı iki katına çıkarılıyor ama bu değişim iki kat uzun sürede yapılıyor. EMK nasıl değişir?', a: 'Değişmez: ΔΦ iki kat, Δt de iki kat, oran aynı kalır.' }, { q: 'Ray jeneratöründe direnç sökülüp devre açılırsa çubuğu itmek kolaylaşır mı?', a: 'Evet. EMK yine oluşur ama akım akmaz, B·I·l fren kuvveti sıfırdır; elektriksel güç sıfır olduğu için mekanik iş de gerekmez.' }, { q: 'Sinüzoidal akıda EMK hangi anda en büyüktür?', a: 'Akının sıfırdan geçtiği anda: türev (eğim) orada en büyüktür. Akının tepe anında EMK sıfırdır.' }, { q: 'Sekonderi açık devre olan bir trafo neden yine de primerden akım çeker?', a: 'Çekirdeği mıknatıslamak için: primer, L_m’den V/(ωL_m) kadar akım çeker. Bu akım gerilimden 90° geridedir ve ortalama güç taşımaz.' }, { q: '100 sarımlı bir bobindeki akı Φ(t) = 2 mWb · sin(2π·50·t). Tepe EMK kaç volt?', a: `E_max = N·ω·Φ_max = 100 · 2π·50 · 0,002 ≈ ${fmt(CHK3, 1)} V.` }, { q: 'Trafo sacının kalınlığını yarıya indirirsen (aynı B_m ve f) girdap akımı kaybı ne olur?', a: 'P_v ∝ d² olduğundan dörtte birine iner (sac deri derinliğinden ince kaldıkça).' }, { q: 'İki bobin arasındaki k = M/√(L₁L₂) neden 1’i aşamaz?', a: 'Depolanan enerji W = ½L₁i₁² + Mi₁i₂ + ½L₂i₂² her akım çifti için sıfır ya da artı olmalıdır. Bu ikinci dereceden ifadenin hiç negatif olmaması M² ≤ L₁L₂ koşulunu gerektirir.' }] },
    ],
  'l24-lorentz': [
      { h: 'Neden önemli?' },
      { box: 'life', text: 'Hoparlörün bobini kalıcı bir mıknatısın aralığında durur; ses sinyali bobinden geçtikçe F = B·I·L kuvveti zarı ileri geri iter. Telefon kılıfını kapattığında ekranın kararmasını, arabadaki ABS’nin tekerlek hızını ölçmesini ise Hall sensörleri sağlar. İkisinin kökü aynı denklemdir: manyetik alan hareket eden yüke kuvvet uygular.' },
      { h: 'Lorentz kuvveti' },
      { formula: 'F = q·(E + v × B)        F = I·L × B  →  |F| = B·I·L·sin θ', where: 'Manyetik kuvvet hıza diktir: iş yapmaz, yalnızca yön değiştirir. Akım taşıyan iletkende taşıyıcılara etkiyen kuvvetlerin toplamı iletkeni iter: motorun çalışma ilkesi.' },
      { p: 'Manyetik kuvvetin büyüklüğü q·v·B·sin θ’dır: hız alana paralelse kuvvet yoktur, dikse en büyüktür. Yönünü **sağ el kuralı** verir (parmaklar v’den B’ye kıvrılır, başparmak F’yi gösterir; eksi yükte kuvvet terstir). Kuvvet hıza dik kaldığı için düzgün alandaki yük çember çizer: q·v·B = m·v²/r → **r = m·v/(q·B)**. Kütle spektrometresi bu yarıçap farkıyla iyonları ayırır.' },
      { steps: ['Kesiti A, boyu L olan bir telde birim hacimde n taşıyıcı olsun; her biri v_d **sürüklenme hızıyla** (taşıyıcıların ortalama ilerleme hızı) ilerlesin.', 'Teldeki taşıyıcı sayısı n·A·L, her birine etkiyen kuvvet q·v_d·B (tel alana dik).', 'Toplam: F = n·A·L·q·v_d·B. Akım I = n·q·v_d·A olduğundan **F = B·I·L**.'] },
      { h: 'Hall etkisi' },
      { p: 'Kalınlığı t olan ince bir yarı iletken levhadan I akımı geçerken levhaya dik bir B alanı uygulanırsa taşıyıcılar bir kenara sapar ve orada birikir. Biriken yükün enine alanı E_H, manyetik kuvveti dengeleyene kadar büyür: q·E_H = q·v_d·B. Sürüklenme hızı v_d = I/(n·q·w·t) yerine konursa:' },
      { formula: 'V_H = E_H · w = I · B / (n · q · t)', where: 'n: taşıyıcı yoğunluğu (m⁻³), q = 1,602 × 10⁻¹⁹ C, t: levha kalınlığı. n küçük olduğu için yarı iletkenlerde V_H metallere göre çok büyüktür.' },
      { fig: hallFig, caption: 'Hall levhası: akım soldan sağa, alan levhaya dik; taşıyıcılar bir kenarda birikir ve V_H oluşur.' },
      { table: { head: ['Malzeme', 'n (m⁻³, tipik)', `V_H (I = ${fmt(HT.I * 1000, 0)} mA, B = ${fmt(HT.B * 1000, 0)} mT, t = ${fmt(HT.t * 1000, 1)} mm)`], rows: [['Bakır', '8,5·10²⁸', voltStr(vh(8.5e28))], ['Hall sensörü yarı iletkeni', '≈ 10²²', voltStr(vh(1e22))], ['Az katkılı silisyum', '≈ 10²¹', voltStr(vh(1e21))]] } },
      { p: 'Hall geriliminin işareti taşıyıcının yüküne bağlıdır: elektronlar ve delikler aynı kenara sapar ama yükleri zıt olduğundan V_H ters çıkar. Hall ölçümü, bir yarı iletkenin n mi p tipi mi olduğunu ve taşıyıcı yoğunluğunu bulmanın standart yoludur.' },
      { p: 'A3144 gibi **dijital** Hall sensörlerinde bu milivoltluk gerilim yükseltilir ve bir karşılaştırıcıya verilir: alan eşiği aşınca açık kollektörlü çıkış transistörü iletime geçer, çıkış LOW olur.' },
      { h: 'Elektromıknatıs ve röle' },
      { formula: 'F ≈ B² · A / (2μ₀)        B ≈ μ₀ · N · I / g   (g: hava aralığı)', where: 'Kutup yüzeyindeki çekme kuvveti akı yoğunluğunun karesiyle, dolayısıyla **akımın karesiyle** orantılıdır ve hava aralığı küçüldükçe hızla artar.' },
      { p: 'Rölede armatür çekilince hava aralığı kapanır; aynı kuvvet için çok daha az amper-sarım yeter. Bu yüzden **çekme akımı bırakma akımından büyüktür** (histerezis). Bu derste röle bobini 70 Ω; çekme 45 mA, bırakma 20 mA.' },
      { fig: relayPlot, caption: 'Simülatördeki rölenin kuralı: akım 45 mA’i aşınca çeker (düz çizgi), 20 mA’in altına inince bırakır (kesikli). Aradaki bölgede röle önceki durumunu korur.' },
      { h: 'Çözümlü örnekler' },
      { example: { title: 'Örnek 1: Hoparlör bobinine etkiyen kuvvet', q: `Bir hoparlör bobini ${SPK.N} sarım, çapı ${fmt(SPK.d * 100, 1)} cm; mıknatıs aralığındaki alan B = ${SPK.B} T ve tellere dik. Bobinden ${fmt(SPK.I, 1)} A geçerken zara etkiyen kuvvet kaç newton?`, steps: [`Aralıktaki tel boyu: L = N·π·d = ${SPK.N} · π · ${fmt(SPK.d, 3)} ≈ ${fmt(SPK_L, 2)} m.`, `F = B·I·L = ${SPK.B} · ${fmt(SPK.I, 1)} · ${fmt(SPK_L, 2)} ≈ ${fmt(SPK_F, 2)} N.`], result: `≈ ${fmt(SPK_F, 2)} N. Bobinin her noktasında tel alana dik ve kuvvet aynı yöndedir, katkılar toplanır. Akım yön değiştirince kuvvet de yön değiştirir; ses sinyali böylece zarın hareketine dönüşür.`, verify: [SPK_F, 2.356, 0.002] } },
      { example: { title: 'Örnek 2: Hall geriliminden alanı bulmak', q: `Kalınlığı ${fmt(HALL2.t * 1000, 1)} mm, taşıyıcı yoğunluğu ${sci(HALL2.n, 0)} m⁻³ olan bir Hall levhasından ${fmt(HALL2.I * 1000, 0)} mA geçiyor ve ${fmt(HALL2.VH * 1000, 1)} mV Hall gerilimi ölçülüyor. Alan kaç mT?`, steps: ['V_H = I·B/(n·q·t) → B = V_H·n·q·t / I.', `n·q·t = ${sci(HALL2.n, 0)} · 1,602·10⁻¹⁹ · ${sci(HALL2.t, 0)} ≈ ${fmt(HALL2_NQT, 4)} C/m².`, `B = ${sci(HALL2.VH, 0)} · ${fmt(HALL2_NQT, 4)} / ${sci(HALL2.I, 0)} ≈ ${fmt(HALL2_B * 1000, 1)} mT.`], result: `≈ ${fmt(HALL2_B * 1000, 1)} mT. Duyarlılık yalnızca ${fmt((HALL2.VH * 1000) / HALL2_B, 1)} mV/T’dır; bu yüzden Hall sensörleri yükselteci kendi içinde taşır.`, verify: [HALL2_B * 1000, 40.05, 0.002] } },
      { example: { title: 'Örnek 3: Röle bobinine seri direnç', q: `Uygulamadaki röle bobini ${RLY.R} Ω, çekme akımı ${fmt(RLY.pull * 1000, 0)} mA. Röleyi ${RLY.V} V ile sürüyorsun ve bobinde harcanan gücü azaltmak için seri bir direnç ekleyeceksin; güvenli çekme için akım çekme akımının en az ${fmt(RLY.k, 1)} katı kalsın. Seri direnç en çok kaç ohm olabilir? Bobin gücü ne kadar azalır?`, steps: [`Hedef akım: ${fmt(RLY.k, 1)} · ${fmt(RLY.pull * 1000, 0)} mA = ${fmt(RLY_I * 1000, 1)} mA.`, `Toplam direnç: ${RLY.V} V / ${fmt(RLY_I * 1000, 1)} mA ≈ ${fmt(RLY_RS + RLY.R, 1)} Ω → seri direnç ≈ ${fmt(RLY_RS, 1)} Ω (standart değer 15 Ω).`, `15 Ω ile akım ${RLY.V} / ${RLY.R + 15} ≈ ${fmt(RLY_I15 * 1000, 1)} mA; bobin gücü I²·${RLY.R} ≈ ${fmt(RLY_P15 * 1000, 0)} mW.`, `Direnç olmadan bobin gücü ${RLY.V}²/${RLY.R} ≈ ${fmt(RLY_P0 * 1000, 0)} mW.`], result: `En çok ≈ ${fmt(RLY_RS, 1)} Ω. Bobin gücü ${fmt(RLY_P0 * 1000, 0)} mW’tan ${fmt(RLY_P15 * 1000, 0)} mW’a iner. Daha büyük direnç çekme payını tüketir; çekili tutmak için gereken 20 mA ise rahatça aşılır.`, verify: [RLY_RS, 15.47, 0.002] } },
      { h: 'Sık hatalar ve gerçek dünya' },
      { box: 'mistake', text: 'Elektromıknatıs kuvvetini akımla doğru orantılı sanmak: F ∝ B² ∝ I². Akımı yarıya indirmek tutma kuvvetini dörtte birine düşürür; hava aralığı iki katına çıkarsa kuvvet (aynı akımda) yine kabaca dörtte birine iner.' },
      { box: 'mistake', text: 'Röle ve elektromıknatıs bobinini korumasız sürmek: gerçek bobinin endüktansı vardır ve akım kesilince L·di/dt yüzlerce voltluk bir sıçrama üretir; bobine ters paralel diyot bağlanır. Simülatörde bu bobinler endüktanssız olduğu için sıçrama görülmez; bu, diyotun gereksiz olduğu anlamına gelmez.' },
      { box: 'warn', text: 'Simülatör alanı hesaplamaz: röle “bobin akımı 45 mA’i aşınca çeker, 20 mA’in altına inince bırakır” kuralıyla, elektromıknatıs 40 Ω’luk bir sargı ve “0,15 A’in üstünde tutar” eşiğiyle modellenir; bobinlerin endüktansı (ve kesilince oluşan gerilim sıçraması) yoktur. Hall sensörünün mıknatısı elle yaklaştırılıp uzaklaştırılır; elektromıknatısın alanı sensörü **etkilemez**. V_H, B ve F değerleri el hesabıdır.' },
      ...DEEP_LORENTZ,
      { box: 'tip', title: 'Hall geriliminin işareti ne söyler?', text: 'Aynı akım ve alan yönünde n-tipi ve p-tipi yarı iletkende V_H ters işaretlidir: işaret baskın taşıyıcının türünü, büyüklük ise yoğunluğunu verir (n = I·B/(q·t·V_H)). Yarı iletkenlerde taşıyıcı yoğunluğunu ölçmenin standart yolu budur. Metallerde n çok büyük olduğundan V_H çok küçüktür; Hall algılayıcıları bu yüzden yarı iletkenden yapılır.' },
      { recap: ['F = q(E + v × B); manyetik kuvvet hıza diktir, iş yapmaz, yükü r = mv/(qB) çemberine sokar.', 'Telde F = B·I·L·sin θ: taşıyıcılara etkiyen kuvvetlerin toplamı; hoparlör ve motorun ilkesi.', 'Hall: V_H = I·B/(n·q·t); küçük n’li yarı iletkende ölçülebilir, işareti taşıyıcı tipini verir.', 'Elektromıknatıs: F ≈ B²A/(2μ₀), B ≈ μ₀NI/g; röle çekme akımı bırakma akımından büyüktür.', 'Simülatör eşik akımlarını modeller; alan, kuvvet ve bobin endüktansı modellenmez.', 'Kuvvet enerji yöntemiyle F = ½I²·dL/dx’tir; Lorentz kuvveti ve hareket EMK’sı aynı Bl çarpanıyla bağlıdır (F = Bl·I, e = Bl·v) ve güç dengesi V·I = I²R + F·v’dir.'] },
      { check: [{ q: 'Bir elektron ve bir proton aynı hızla aynı B alanına dik giriyor. Yörüngeleri nasıl farklıdır?', a: 'Zıt yönlere dönerler (yükler zıt). Proton yaklaşık 1836 kat ağır olduğundan r = mv/(qB) yarıçapı da o kadar büyüktür.' }, { q: 'Hall levhasının malzemesi bakırla değiştirilirse (I, B, t aynı) V_H neden neredeyse kaybolur?', a: 'Bakırda n ≈ 10²⁹ m⁻³ mertebesindedir: aynı akım için taşıyıcılar çok yavaş sürüklenir, v_d·B kuvveti ve V_H milyonlarca kat küçülür.' }, { q: 'Alan levhaya paralel uygulanırsa Hall gerilimi ne olur?', a: 'Sıfır: kuvvet v × B ile orantılıdır ve v ∥ B iken sıfırdır. Hall sensörü yalnızca yüzeyine dik bileşeni algılar.' }, { q: 'Elektromıknatısın hava aralığı yarıya inerse aynı akımda çekme kuvveti kabaca ne olur?', a: 'B ≈ μ₀NI/g iki katına, F ∝ B² dört katına çıkar (çekirdek doymadıkça).' }, { q: 'Bir kablodaki akımı temas etmeden Hall sensörüyle nasıl ölçersin?', a: 'Kablonun alanı akımla orantılıdır. Kabloyu saran yarıklı bir demir halkanın yarığına Hall sensörü konursa V_H akımla orantılı olur; pens ampermetreler DC akımı böyle ölçer.' }, { q: 'Tek hava aralıklı bir elektromıknatısta akım sabitken aralık yarıya indirilirse çekme kuvveti ne olur?', a: 'F = ½I²·N²μ₀A/g² olduğundan 4 katına çıkar (çekirdek relüktansı ihmal edilirse).' }, { q: 'Sabit gerilimle sürülen bir DC motorun mekanik gücü hangi hızda en büyüktür ve o noktada verim nedir?', a: 'Boşta hızın yarısında; endüktans ve sürtünme ihmal edilirse geri EMK besleme geriliminin yarısıdır, giriş gücünün yarısı ısıya gider: verim %50.' }] },
    ],
  'l24-maxwell': [
      { h: 'Neden önemli?' },
      { box: 'life', text: 'Wi-Fi modemi, GPS uydusu ve mikrodalga fırın aynı şeyi yayar: boşlukta ışık hızıyla ilerleyen, birbirini besleyen elektrik ve manyetik alanlar. Maxwell bunu 1865’te yalnızca kâğıt üzerinde, dört denklemden çıkardı; hesapladığı hız ışığın ölçülmüş hızına eşit çıktı. Işığın da bir elektromanyetik dalga olduğu böyle anlaşıldı.' },
      { h: 'Maxwell denklemleri' },
      { table: { head: ['Yasa', 'İntegral biçim', 'Anlamı'], rows: [['Gauss (elektrik)', '∮ D·dS = Q', 'Elektrik alanın kaynağı yüktür'], ['Gauss (manyetik)', '∮ B·dS = 0', 'Manyetik tek kutup yoktur'], ['Faraday', '∮ E·dl = −d/dt ∫ B·dS', 'Değişen manyetik akı elektrik alan üretir'], ['Ampère–Maxwell', '∮ H·dl = I + d/dt ∫ D·dS', 'Akım **ve değişen elektrik akısı** manyetik alan üretir']] } },
      { p: 'Önceki derslerin her biri bu tablonun bir satırıydı: 24.1’de elektrik Gauss yasası, 24.2’de Ampère, 24.3’te Faraday. Manyetik Gauss yasası akı çizgilerinin hep kapalı olduğunu söyler: bir mıknatısı ne kadar bölersen böl, her parçanın iki kutbu olur. Aynı yasalar noktasal (diferansiyel) biçimde de yazılır:' },
      { formula: '∇·D = ρ      ∇·B = 0      ∇×E = −∂B/∂t      ∇×H = J + ∂D/∂t', where: 'Diverjans (∇·) alanın bir noktadan ne kadar “kaynadığını”, rotasyonel (∇×) o noktanın çevresinde ne kadar döndüğünü ölçer. ρ: yük yoğunluğu, J: akım yoğunluğu.' },
      { h: 'Yer değiştirme akımı' },
      { p: 'Kondansatörün plakaları arasında yük taşıyıcı akmaz; yine de AC’de devreden akım geçer. Ampère yasası yalnızca iletim akımıyla yazılırsa, plakaların arasından geçen bir yüzey için sonuç sıfır, teli kesen yüzey için I çıkar: çelişki. Maxwell’in eklediği **J_d = ∂D/∂t** terimi bunu giderir. Paralel plakada D = Q/A olduğundan:' },
      { fig: bagFig, caption: 'Aynı kenar çizgisine dayanan iki yüzey: S₁ teli keser, S₂ plakaların arasından geçer. Ampère yasası ikisinde aynı sonucu vermeli; farkı ∂D/∂t kapatır.' },
      { formula: 'I_d = A · dD/dt = dQ/dt = C · dv/dt', where: 'Plakalar arasındaki yer değiştirme akımı, tellerdeki iletim akımına **tam olarak eşittir**. Sinüste I_d = ωC·V_m ve akım gerilimden 90° öndedir.' },
      { fig: dispPlot, caption: 'Kondansatör gerilimi ve yer değiştirme akımı: akım, gerilimin türevidir (90° önde).' },
      { h: 'Elektromanyetik dalga' },
      { p: 'Faraday ve Ampère–Maxwell denklemleri birbirini besler: değişen E, B üretir; değişen B, E üretir. Kaynaksız boşlukta bu ikisi birleşince dalga denklemi çıkar; alanlar birbirine ve yayılma yönüne diktir.' },
      { steps: ['Boşlukta yük ve akım yok. E’nin y, B’nin z yönünde olduğu ve yalnızca x ile t’ye bağlı bir dalga ara.', 'Faraday, xy düzlemindeki küçük bir halkaya uygulanınca: ∂E/∂x = −∂B/∂t.', 'Ampère–Maxwell (yalnızca yer değiştirme akımıyla) xz düzlemindeki halkaya uygulanınca: ∂B/∂x = −μ₀ε₀·∂E/∂t.', 'Birincinin x’e, ikincinin t’ye göre türevi alınıp birleştirilince: ∂²E/∂x² = μ₀ε₀·∂²E/∂t². Bu bir dalga denklemidir; hızı v = 1/√(μ₀ε₀).', `Sayılarla: 1/√(4π·10⁻⁷ · 8,854·10⁻¹²) ≈ ${sci(C_CALC, 3)} m/s, yani ışık hızı. Aynı denklemlerden E/B = c çıkar.`] },
      { formula: 'c = 1/√(μ₀ε₀) ≈ 3 × 10⁸ m/s      λ = c / f      η₀ = E/H = √(μ₀/ε₀) ≈ 377 Ω', where: 'Ortamda hız v = c/√(ε_r·μ_r) olur. η₀ boşluğun dalga empedansıdır.' },
      { table: { head: ['Sabit', 'Simge', 'Değer'], rows: [['Boşluğun elektrik geçirgenliği', 'ε₀', `${sci(EPS0, 3)} F/m`], ['Boşluğun manyetik geçirgenliği', 'μ₀', `4π·10⁻⁷ ≈ ${sci(MU0, 4)} H/m`], ['Işık hızı', 'c = 1/√(μ₀ε₀)', `${sci(C_CALC, 3)} m/s`], ['Boşluğun dalga empedansı', 'η₀ = √(μ₀/ε₀)', `${fmt(ETA0, 1)} Ω`], ['Temel yük', 'q', `${sci(Q_E, 3)} C`]] } },
      { table: { head: ['Frekans', 'Boşlukta λ = c/f'], rows: SPEC.map(([n, f]) => [n, lenStr(C_LIGHT / f)]) } },
      { formula: 'İletim hattı:  Z₀ = √(L′/C′)      v = 1/√(L′·C′)', where: 'L′ ve C′ birim uzunluk başına endüktans ve kapasitans. LC devresinde enerjinin ½CV² ↔ ½LI² arasında f₀ = 1/(2π√(LC)) ile gidip gelmesi, dalgada E ve H alanları arasındaki enerji alışverişinin toplu parametreli karşılığıdır.' },
      { h: 'Çözümlü örnekler' },
      { example: { title: 'Örnek 1: 433 MHz kumanda anteni', q: 'Garaj kapısı kumandalarının çoğu 433 MHz’te çalışır. Boşluktaki dalga boyu ve çeyrek dalga anten boyu kaç cm?', steps: [`λ = c/f = ${sci(C_LIGHT, 3)} / 433·10⁶ ≈ ${fmt(LAM433 * 100, 1)} cm.`, `Çeyrek dalga: λ/4 ≈ ${fmt(LAM433 * 25, 1)} cm.`], result: `λ ≈ ${fmt(LAM433 * 100, 1)} cm; anten için ≈ ${fmt(LAM433 * 25, 1)} cm’lik bir tel yeter. Kartın kendisi birkaç santimetredir; anten boyu ise artık dalga boyuyla belirlenir.`, verify: [LAM433, 0.6924, 0.001] } },
      { example: { title: 'Örnek 2: Baskı devre yolunda gecikme', q: `FR-4 kart malzemesinde ε_r ≈ ${fmt(FR4.er, 1)} (μ_r = 1). Tamamen dielektrik içinde kalan ${fmt(FR4.l * 100, 0)} cm’lik bir iç katman yolunda sinyal hangi hızla ilerler, gecikme kaç ns olur?`, steps: [`v = c/√(ε_r·μ_r) = ${sci(C_LIGHT, 3)} / √${fmt(FR4.er, 1)} ≈ ${sci(FR4_V, 3)} m/s.`, `t = l/v = ${fmt(FR4.l, 2)} / ${sci(FR4_V, 3)} ≈ ${fmt(FR4_T * 1e9, 2)} ns.`], result: `≈ ${fmt(FR4_T * 1e9, 2)} ns. Uygulamadaki 1 kHz sinüsün periyodu 1 ms’dir; gecikme bunun milyonda biri mertebesindedir. Simülatördeki gibi “her yerde aynı anda” varsaymak bu yüzden yeterli; kenar süreleri nanosaniyelere inen dijital hatlarda ise yol bir iletim hattı gibi tasarlanır.`, verify: [FR4_V, 1.429e8, 0.002] } },
      { example: { title: 'Örnek 3: Uygulama devresi 500 Hz’te', q: `Uygulamadaki devre: 5 V tepe sinüs (${GEN_R} Ω çıkış), C = 100 nF, R_şönt = ${AC5.Rs} Ω. Jeneratör ${AC5.f} Hz’e alınırsa yer değiştirme akımının tepe değeri ve CH2’nin CH1’e göre faz farkı ne olur? Dirençleri ihmal etme.`, steps: [`X_C = 1/(2π · ${AC5.f} · 10⁻⁷) ≈ ${fmt(AC5_XC, 0)} Ω.`, `Toplam direnç ${AC5.Rs} + ${GEN_R} = ${AC5.Rs + GEN_R} Ω; |Z| = √(${AC5.Rs + GEN_R}² + X_C²) ≈ ${fmt(AC5_Z, 0)} Ω.`, `Tepe akım: 5 / ${fmt(AC5_Z, 0)} ≈ ${fmt(AC5_I, 3)} mA; CH2’de ${AC5.Rs} Ω · i ≈ ${fmt(AC5_I * AC5.Rs, 0)} mV tepe.`, `CH1 jeneratörün çıkış ucundadır (50 Ω’un sonrası); oradan görülen empedans ${AC5.Rs} Ω + X_C: faz = arctan(X_C/${AC5.Rs}) ≈ ${fmt(AC5_PH, 1)}°.`], result: `Tepe akım ≈ ${fmt(AC5_I, 2)} mA, faz farkı ≈ ${fmt(AC5_PH, 1)}°. Frekans yarıya inince akım da yaklaşık yarıya iner ve kondansatör baskınlaştığı için faz 90°’ye yaklaşır.`, verify: [AC5_I, 1.569, 0.002] } },
      { h: 'Sık hatalar ve gerçek dünya' },
      { box: 'mistake', text: 'Yer değiştirme akımını plakalar arasından geçen yük sanmak: aradan hiçbir taşıyıcı geçmez. ∂D/∂t, değişen elektrik alanın manyetik alan üretmesidir; “akım” adını Ampère yasasında iletim akımıyla aynı yeri tuttuğu için alır.' },
      { box: 'mistake', text: 'λ = c/f’yi her ortamda boşluktaki c ile hesaplamak: kabloda ve baskı devrede dalga c/√ε_r ile ilerler. Polietilen dielektrikli 50 Ω koaksiyelde dalga boyu boşluktakinin yaklaşık üçte ikisidir.' },
      { box: 'warn', text: 'Simülatör toplu parametreli bir devre çözücüdür: gerilim tüm tel boyunca aynı anda değişir; yayılma gecikmesi, yansıma, ışıma (anten) ve dalga boyu **simülasyonda görülmez**. Bu yaklaşım devre boyutu ≪ λ iken geçerlidir: 1 kHz’de λ = 300 km’dir, masadaki devre için kusursuzdur; 2,4 GHz’de λ = 12,5 cm olduğundan baskı devre yolları bile iletim hattı gibi ele alınır. Dalga hesapları bu derste yalnızca el hesabıdır.' },
      ...DEEP_MAXWELL,
      { box: 'mistake', title: 'Yer değiştirme akımını yük akışı sanmak', text: 'Kondansatörün plakaları arasından yük geçmez; ∂D/∂t bir alan değişimidir. Yine de manyetik alan üretmesi bakımından iletim akımıyla aynı etkiyi yapar ve Ampère yasasına bu yüzden akım gibi girer. Fiziksel anlamı: değişen elektrik alan manyetik alan, değişen manyetik alan elektrik alan üretir; ikisi birbirini sürdürerek boşlukta ışık hızıyla ilerler.' },
      { recap: ['Dört Maxwell denklemi: iki Gauss yasası, Faraday ve Ampère–Maxwell; önceki derslerin her biri bir satırdır.', 'Yer değiştirme akımı ∂D/∂t kondansatörde sürekliliği sağlar: I_d = C·dv/dt, sinüste ωC·V_m.', 'Faraday ile Ampère–Maxwell birleşince dalga denklemi çıkar; hız c = 1/√(μ₀ε₀).', 'λ = c/f; ortamda v = c/√(ε_r·μ_r); boşluğun empedansı ≈ 377 Ω, hatta Z₀ = √(L′/C′).', 'Devre boyutu ≪ λ ise toplu parametre (ve bu simülatör) yeterlidir; değilse yayılma ve yansıma hesaba girer.', 'Enerji Poynting vektörü S = E × H ile akar (düzlem dalgada E_rms²/η, uzak alanda P·G/(4πr²)); iletkende alan δ = 1/√(πfμσ) deri derinliğinde söner; hat sonundaki yansıma Γ = (Z_L − Z₀)/(Z_L + Z₀) ile belirlenir.'] },
      { check: [{ q: 'Kondansatörün plaka alanı iki katına çıkarılırsa (aralık ve sinüs aynı) toplam I_d ve yoğunluk J_d nasıl değişir?', a: 'C iki katına çıkar, I_d = C·dv/dt de iki katına çıkar. J_d = ε·dE/dt ise değişmez, çünkü E = v/d aynıdır; artan, akımın yayıldığı alandır.' }, { q: 'Manyetik Gauss yasası (∮B·dS = 0) ne anlama gelir?', a: 'Kapalı bir yüzeye giren manyetik akının tamamı geri çıkar; tek başına bir kuzey ya da güney kutbu yoktur.' }, { q: 'Boşlukta E = 1 V/m genlikli bir düzlem dalgada H ve B kaçtır?', a: `H = E/η₀ ≈ ${fmt((1 / ETA0) * 1000, 2)} mA/m, B = E/c ≈ ${fmt((1 / C_LIGHT) * 1e9, 2)} nT.` }, { q: '50 Hz şebekede 100 m’lik bir uzatma kablosu için toplu parametre yaklaşımı geçerli midir?', a: `Evet: λ ≈ ${lenStr(C_LIGHT / 50)}; kablo bunun yalnızca yüz binde ${fmt((100 / (C_LIGHT / 50)) * 1e5, 1)}’si kadardır.` }, { q: 'Bir antenin boyu neden dalga boyuyla ilişkilidir?', a: 'Anten, üzerindeki akım dalgası λ/2 ya da λ/4 boyunda olunca rezonansa girer ve enerjiyi verimli yayar; λ’dan çok kısa bir tel çok az ışıma yapar.' }, { q: 'Boşlukta E_rms = 10 V/m olan bir düzlem dalganın güç yoğunluğu kaçtır?', a: 'S = E_rms²/η₀ = 100/377 ≈ 0,27 W/m².' }, { q: 'Bakırda 1 MHz’de deri derinliği yaklaşık kaçtır? Yarıçapı 0,5 mm olan bir telin AC direnci DC’ye göre ne olur?', a: 'δ = 1/√(πfμσ) ≈ 66 µm. R_AC/R_DC ≈ r/(2δ) ≈ 0,5/0,132 ≈ 3,8: yaklaşık 4 kat (r ≫ δ yaklaşımıyla).' }] },
    ],
};
