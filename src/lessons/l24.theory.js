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
      { recap: ['E = F/q; akı Φ_E = ∫E·dS, alanın bir yüzeyden geçen miktarıdır.', 'Gauss: ∮D·dS = Q_serbest; simetri varsa alanı verir: nokta yükte Q/(4πε₀r²), plakada σ/ε.', 'C = εA/d yalnızca geometri ve dielektriğe bağlıdır; dielektrik C’yi ε_r kat büyütür, delinme alanı gerilimi sınırlar.', 'W = ½CV² = Q²/(2C); enerji alanda durur, yoğunluğu ½εE².', 'Yük paylaşımında yük korunur, enerjinin bir kısmı dirençte ısıya döner.'] },
      { check: [{ q: 'Nokta yükten uzaklık iki katına çıkınca alan ne olur? Uzun yüklü telde?', a: 'Nokta yükte dörtte birine (1/r²), telde yarıya (1/r) iner.' }, { q: 'Dolu bir kondansatör kaynaktan ayrıldıktan sonra plakaları birbirinden uzaklaştırılırsa V ne olur?', a: 'Q sabit kalır, C = εA/d azalır, V = Q/C artar. Depolanan enerjideki artış, plakaları ayırmak için yapılan mekanik işten gelir.' }, { q: 'Kapalı bir yüzeyin içinde +2 µC ve −2 µC yük var. Yüzeyden çıkan net akı nedir? Yüzeyde alan her yerde sıfır mıdır?', a: 'Net akı sıfırdır. Alan ise sıfır olmak zorunda değildir: akının bir bölgeden girip başka bölgeden çıkması yeterlidir.' }, { q: 'Yük paylaşımında R2 büyütülürse ısıya dönen enerji değişir mi?', a: 'Hayır; yalnızca süre (τ = R·C₁C₂/(C₁ + C₂)) uzar. Kayıp, kondansatörler ve başlangıç gerilimiyle belirlenir.' }, { q: 'Havada E = 1 MV/m olan bir bölgede enerji yoğunluğu kaç J/m³?', a: `w_e = ½ε₀E² = ½ · 8,854·10⁻¹² · 10¹² ≈ ${fmt(WE1, 2)} J/m³. Havanın delinmeye yakın alanında bile yoğunluk küçüktür; bu yüzden büyük enerji için ε_r’si yüksek, ince dielektrik gerekir.` }] },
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
      { table: { head: ['Çekirdek', 'μ_r (tipik)', 'Doyma B_sat (tipik)'], rows: [['Hava, plastik', '1', 'doymaz'], ['Toz demir', '≈ 10–100', '≈ 1–1,5 T'], ['Ferrit (MnZn)', '≈ 2000–5000', '≈ 0,4–0,5 T'], ['Silisyumlu sac (trafo)', '≈ 4000–8000', '≈ 1,5–2 T']] } },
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
      { recap: ['Ampère: ∮H·dl = I_çevrelenen; düz telde B = μ₀I/(2πr), uzun solenoidde B = μN·I/l.', 'B = μ₀μ_r·H; ferromanyetik çekirdek B’yi büyütür, doyma B_sat’ta sınırlar.', 'L = λ/I = μN²A/l: sarım sayısının karesiyle artar, doyma yoksa akıma bağlı değildir.', 'W = ½LI²; enerji yoğunluğu B²/(2μ).', 'Seri RL’de τ = L/R_toplam; direncin gerilimi akımın kopyasıdır.'] },
      { check: [{ q: 'Düz telden 2 cm uzakta B = 100 µT. 8 cm uzakta kaç µT olur?', a: '25 µT: tel dışında B ∝ 1/r ve uzaklık dört katına çıktı.' }, { q: 'Solenoidin içine μ_r = 1000 olan bir çekirdek konursa aynı akımda H, B ve L ne olur?', a: 'H değişmez (yalnız akıma bağlı); B ve L yaklaşık 1000 kat artar. B doymaya yaklaşınca μ düşer ve artış durur.' }, { q: 'Solenoidin boyu iki katına çıkarılır, sarım sayısı ve kesit aynı kalırsa L ne olur?', a: 'Yarıya iner (L = μN²A/l): sarımlar seyrekleşir, B ve akı yarıya düşer.' }, { q: 'Seri RL devresinde akım son değerinin %95’ine ne zaman ulaşır?', a: '1 − e^(−t/τ) = 0,95 → t = τ·ln 20 ≈ 3τ.' }, { q: 'Hava aralığında B = 1 T. Enerji yoğunluğu kaç kJ/m³?', a: `w_m = B²/(2μ₀) = 1 / (2 · 4π·10⁻⁷) ≈ ${fmt(WM1 / 1000, 0)} kJ/m³. Elektrik alanla (24.1’deki 1 MV/m örneği) karşılaştırınca manyetik alanın çok daha yoğun enerji taşıdığı görülür.` }] },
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
      { p: 'Sabit akımda dΦ/dt = 0: sekonderde gerilim **yoktur** ve primer yalnızca sargı direnci kadar (bu modelde 0,5 Ω) direnç gösterir; akımı sınırlayan bir şey yoksa sargı yanar. Yalnızca akımın **değiştiği** anlarda (bağlama ve kesme anı) kısa bir darbe endüklenir. Bu devrede pil bağlandığı anda sekonderde ≈ 4,3 V’luk, ≈ 20 ms zaman sabitiyle sönen tek bir darbe oluşur.' },
      { h: 'Çözümlü örnekler' },
      { example: { title: 'Örnek 1: Ray jeneratörü', q: `B = ${fmt(RAIL.B, 1)} T alanda, aralığı ${fmt(RAIL.l * 100, 0)} cm olan raylar üstünde bir çubuk ${RAIL.v} m/s ile kayıyor; devre ${RAIL.R} Ω ile kapalı. EMK, akım, çubuğu frenleyen kuvvet ve gereken mekanik güç ne?`, steps: [`e = B·l·v = ${fmt(RAIL.B, 1)} · ${fmt(RAIL.l, 1)} · ${RAIL.v} = ${fmt(RAIL_E, 2)} V.`, `I = e/R = ${fmt(RAIL_E, 2)} / ${RAIL.R} = ${fmt(RAIL_I, 2)} A.`, `F = B·I·l = ${fmt(RAIL.B, 1)} · ${fmt(RAIL_I, 2)} · ${fmt(RAIL.l, 1)} = ${fmt(RAIL_F * 1000, 0)} mN.`, `Mekanik güç F·v = ${fmt(RAIL_F * RAIL.v * 1000, 0)} mW; elektriksel güç e·I = ${fmt(RAIL_E * RAIL_I * 1000, 0)} mW.`], result: `EMK ${fmt(RAIL_E, 2)} V, akım ${fmt(RAIL_I, 2)} A, fren kuvveti ${fmt(RAIL_F * 1000, 0)} mN. Mekanik ve elektriksel güç eşittir: Lenz yasası enerji korunumunun kendisidir.`, verify: [RAIL_F * RAIL.v * 1000, 45, 1e-6] } },
      { example: { title: 'Örnek 2: Kablosuz şarj bobini', q: `Kablosuz şarj alıcısının bobini ${QI.N} sarımlı, çapı ${fmt(QI.D * 100, 0)} cm. Verici, bobinden geçen ve tepe değeri ${fmt(QI.B * 1000, 1)} mT olan ${fmt(QI.f / 1000, 0)} kHz’lik sinüzoidal bir alan üretiyor (alan bobin yüzeyinde düzgün varsayılsın). Endüklenen gerilimin tepe ve etkin değeri ne?`, steps: [`A = π·(${fmt(QI.D / 2, 2)})² ≈ ${sci(QI_A)} m²; Φ_max = B·A ≈ ${sci(QI_PHI)} Wb.`, `E_max = N·2πf·Φ_max = ${QI.N} · 2π · ${fmt(QI.f / 1000, 0)}·10³ · ${sci(QI_PHI)} ≈ ${fmt(QI_E, 2)} V.`, `V_rms = E_max/√2 ≈ ${fmt(QI_E / Math.SQRT2, 2)} V.`], result: `Tepe ≈ ${fmt(QI_E, 2)} V, etkin ≈ ${fmt(QI_E / Math.SQRT2, 2)} V. Akı yoğunluğu çok küçük olduğu halde gerilim yüksektir, çünkü e frekansla orantılıdır. Kablosuz şarjın 50 Hz yerine yüz kilohertzler mertebesinde çalışmasının nedeni budur.`, verify: [QI_E, 9.87, 0.002] } },
      { example: { title: 'Örnek 3: Uygulama trafosunda mıknatıslanma akımı', q: `Uygulamadaki trafo (n = ${fmt(TR.n, 1)}, primerde L_m = ${TR.Lm} H mıknatıslanma endüktansı, sekonderde 1 kΩ yük) 12 V yerine ${TR.V1} V (RMS), 50 Hz kaynağa bağlansaydı primer kaç mA (RMS) çekerdi? Sargı dirençlerini ihmal et.`, steps: [`Sekonder: V₂ = n·V₁ = ${fmt(TR.n * TR.V1, 0)} V; I₂ = V₂/1 kΩ = ${fmt(TR_I2 * 1000, 0)} mA.`, `Yük akımının primere yansıyan kısmı: I₁′ = n·I₂ = ${fmt(TR_IR * 1000, 0)} mA (gerilimle aynı fazda).`, `Mıknatıslanma akımı: I_m = V₁/(ωL_m) = ${TR.V1} / (2π · 50 · ${TR.Lm}) ≈ ${fmt(TR_IM * 1000, 1)} mA (90° geride).`, `Fazörel toplam: I₁ = √(I₁′² + I_m²) ≈ ${fmt(TR_I1 * 1000, 1)} mA.`], result: `≈ ${fmt(TR_I1 * 1000, 1)} mA. Hafif yükte primer akımının büyük kısmı çekirdeği mıknatıslamaya gider ve ortalama güç taşımaz. Bu devrede AC kolda ampermetre olmadığı için bu bir el hesabıdır.`, verify: [TR_I1 * 1000, 38.67, 0.002] } },
      { h: 'Sık hatalar ve gerçek dünya' },
      { box: 'mistake', text: 'EMK’yı akının büyüklüğüyle orantılı sanmak: güçlü ama sabit bir mıknatıs hiç gerilim üretmez, zayıf ama hızlı değişen bir alan büyük gerilim üretir. Sinüste gerilim, akının sıfırdan geçtiği anda en büyüktür.' },
      { box: 'mistake', text: 'Trafoyu DC’yi de düşüren bir eleman sanmak: DC’de sekonder 0 V’tur ve primer yalnızca sargı direncidir. Bir trafoyu sınırlayıcı direnç olmadan pile ya da DC kaynağa bağlamak gerçekte sargıyı ısıtıp yakar.' },
      { box: 'warn', text: 'Simülatördeki transformatör: ideal sarım oranı + primerde 2 H mıknatıslanma endüktansı + sargı dirençleri (primer 0,5 Ω, sekonder 0,2 Ω). Kaçak akı (k < 1), çekirdek doyması, histerezis ve girdap akımı kayıpları modellenmez; akı Φ doğrudan ölçülemez, 4,44·f·N·Φ hesabı el hesabıdır. Hareketle endükleme (bir mıknatısı bobine yaklaştırma) da simülasyonda yoktur.' },
      { recap: ['Φ = ∫B·dS; Faraday: e = −N·dΦ/dt, EMK akının değişim hızına bağlıdır.', 'Lenz: endüklenen akım kendisini doğuran değişime karşı koyar; enerji korunumunun sonucudur.', 'Hareketle endükleme: e = B·l·v; frenleyici kuvvet F = B·I·l, mekanik güç = elektriksel güç.', 'Ortak akıda v₂/v₁ = N₂/N₁; M = k·√(L₁L₂).', 'V_rms = 4,44·f·N·Φ_max; DC’de dΦ/dt = 0, sekonder gerilimi yoktur.'] },
      { check: [{ q: 'Bir bobindeki akı iki katına çıkarılıyor ama bu değişim iki kat uzun sürede yapılıyor. EMK nasıl değişir?', a: 'Değişmez: ΔΦ iki kat, Δt de iki kat, oran aynı kalır.' }, { q: 'Ray jeneratöründe direnç sökülüp devre açılırsa çubuğu itmek kolaylaşır mı?', a: 'Evet. EMK yine oluşur ama akım akmaz, B·I·l fren kuvveti sıfırdır; elektriksel güç sıfır olduğu için mekanik iş de gerekmez.' }, { q: 'Sinüzoidal akıda EMK hangi anda en büyüktür?', a: 'Akının sıfırdan geçtiği anda: türev (eğim) orada en büyüktür. Akının tepe anında EMK sıfırdır.' }, { q: 'Sekonderi açık devre olan bir trafo neden yine de primerden akım çeker?', a: 'Çekirdeği mıknatıslamak için: primer, L_m’den V/(ωL_m) kadar akım çeker. Bu akım gerilimden 90° geridedir ve ortalama güç taşımaz.' }, { q: '100 sarımlı bir bobindeki akı Φ(t) = 2 mWb · sin(2π·50·t). Tepe EMK kaç volt?', a: `E_max = N·ω·Φ_max = 100 · 2π·50 · 0,002 ≈ ${fmt(CHK3, 1)} V.` }] },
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
      { recap: ['F = q(E + v × B); manyetik kuvvet hıza diktir, iş yapmaz, yükü r = mv/(qB) çemberine sokar.', 'Telde F = B·I·L·sin θ: taşıyıcılara etkiyen kuvvetlerin toplamı; hoparlör ve motorun ilkesi.', 'Hall: V_H = I·B/(n·q·t); küçük n’li yarı iletkende ölçülebilir, işareti taşıyıcı tipini verir.', 'Elektromıknatıs: F ≈ B²A/(2μ₀), B ≈ μ₀NI/g; röle çekme akımı bırakma akımından büyüktür.', 'Simülatör eşik akımlarını modeller; alan, kuvvet ve bobin endüktansı modellenmez.'] },
      { check: [{ q: 'Bir elektron ve bir proton aynı hızla aynı B alanına dik giriyor. Yörüngeleri nasıl farklıdır?', a: 'Zıt yönlere dönerler (yükler zıt). Proton yaklaşık 1836 kat ağır olduğundan r = mv/(qB) yarıçapı da o kadar büyüktür.' }, { q: 'Hall levhasının malzemesi bakırla değiştirilirse (I, B, t aynı) V_H neden neredeyse kaybolur?', a: 'Bakırda n ≈ 10²⁹ m⁻³ mertebesindedir: aynı akım için taşıyıcılar çok yavaş sürüklenir, v_d·B kuvveti ve V_H milyonlarca kat küçülür.' }, { q: 'Alan levhaya paralel uygulanırsa Hall gerilimi ne olur?', a: 'Sıfır: kuvvet v × B ile orantılıdır ve v ∥ B iken sıfırdır. Hall sensörü yalnızca yüzeyine dik bileşeni algılar.' }, { q: 'Elektromıknatısın hava aralığı yarıya inerse aynı akımda çekme kuvveti kabaca ne olur?', a: 'B ≈ μ₀NI/g iki katına, F ∝ B² dört katına çıkar (çekirdek doymadıkça).' }, { q: 'Bir kablodaki akımı temas etmeden Hall sensörüyle nasıl ölçersin?', a: 'Kablonun alanı akımla orantılıdır. Kabloyu saran yarıklı bir demir halkanın yarığına Hall sensörü konursa V_H akımla orantılı olur; pens ampermetreler DC akımı böyle ölçer.' }] },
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
      { recap: ['Dört Maxwell denklemi: iki Gauss yasası, Faraday ve Ampère–Maxwell; önceki derslerin her biri bir satırdır.', 'Yer değiştirme akımı ∂D/∂t kondansatörde sürekliliği sağlar: I_d = C·dv/dt, sinüste ωC·V_m.', 'Faraday ile Ampère–Maxwell birleşince dalga denklemi çıkar; hız c = 1/√(μ₀ε₀).', 'λ = c/f; ortamda v = c/√(ε_r·μ_r); boşluğun empedansı ≈ 377 Ω, hatta Z₀ = √(L′/C′).', 'Devre boyutu ≪ λ ise toplu parametre (ve bu simülatör) yeterlidir; değilse yayılma ve yansıma hesaba girer.'] },
      { check: [{ q: 'Kondansatörün plaka alanı iki katına çıkarılırsa (aralık ve sinüs aynı) toplam I_d ve yoğunluk J_d nasıl değişir?', a: 'C iki katına çıkar, I_d = C·dv/dt de iki katına çıkar. J_d = ε·dE/dt ise değişmez, çünkü E = v/d aynıdır; artan, akımın yayıldığı alandır.' }, { q: 'Manyetik Gauss yasası (∮B·dS = 0) ne anlama gelir?', a: 'Kapalı bir yüzeye giren manyetik akının tamamı geri çıkar; tek başına bir kuzey ya da güney kutbu yoktur.' }, { q: 'Boşlukta E = 1 V/m genlikli bir düzlem dalgada H ve B kaçtır?', a: `H = E/η₀ ≈ ${fmt((1 / ETA0) * 1000, 2)} mA/m, B = E/c ≈ ${fmt((1 / C_LIGHT) * 1e9, 2)} nT.` }, { q: '50 Hz şebekede 100 m’lik bir uzatma kablosu için toplu parametre yaklaşımı geçerli midir?', a: `Evet: λ ≈ ${lenStr(C_LIGHT / 50)}; kablo bunun yalnızca yüz binde ${fmt((100 / (C_LIGHT / 50)) * 1e5, 1)}’si kadardır.` }, { q: 'Bir antenin boyu neden dalga boyuyla ilişkilidir?', a: 'Anten, üzerindeki akım dalgası λ/2 ya da λ/4 boyunda olunca rezonansa girer ve enerjiyi verimli yayar; λ’dan çok kısa bir tel çok az ışıma yapar.' }] },
    ],
};
