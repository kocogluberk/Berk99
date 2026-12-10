// Seviye 22 konu anlatımı: ders açılınca yüklenir (başlangıç paketini küçük tutar).
// Ders iskeleti (adımlar, sınav, kurulum) l22.js içindedir.
import { plot, sketch, sym, ARROW_DEF, loopSketch } from './kit.js';
import { MM_SHUNT_MA, MM_SHUNT_10A, MM_FUSE_MA, scopeRin } from '../parts/instruments.js';
import { WIRE_RESISTANCE } from '../sim/solver.js';
import { fmt, RM_V, par, dB, ntc, RX40, VAB40, WC_MAX, RSS_MV, F4, FC4, H4, PH4, DT4, FC5 } from './l22.js';

/** İşaretli biçim: eksi için uzun eksi işareti */
const sfmt = (v, d = 2) => (v < 0 ? '−' : '') + fmt(Math.abs(v), d);

// ------------------------------------------------ konu anlatımı örnekleri (sayılar koddan üretilir)
const RIN1 = scopeRin(1);

 // osiloskop ×1 prob
const RIN10 = scopeRin(10);

 // ×10 prob
// 22.1 Örnek 1: 10 V, 100 kΩ + 100 kΩ bölücü, 10 MΩ voltmetre
const E11_RTH = par(100e3, 100e3);

const E11_V = (5 * RM_V) / (E11_RTH + RM_V);

const E11_ERR = (100 * E11_RTH) / (E11_RTH + RM_V);

// 22.1 Örnek 2: V_th = 2 V, R_th = 200 kΩ algılayıcı çıkışı, osiloskop ×1 ve ×10
const E12_RTH = 200e3;

const E12_V1 = (2 * RIN1) / (E12_RTH + RIN1);

const E12_V10 = (2 * RIN10) / (E12_RTH + RIN10);

const E12_FIX = (E12_V1 * (E12_RTH + RIN1)) / RIN1;

 // düzeltilmiş değer
// 22.1 Örnek 3: uygulamadaki pil devresi, yük 3 Ω; üç kablo × 1 mΩ
const E13_RL = 3;

const E13_W = 3 * WIRE_RESISTANCE;

const E13_IMA = 1.5 / (E13_RL + MM_SHUNT_MA + E13_W);

const E13_I10 = 1.5 / (E13_RL + MM_SHUNT_10A + E13_W);

const E13_ERR = ((1.5 / E13_RL - E13_I10) / (1.5 / E13_RL)) * 100;

// 22.1 kendini sına: 4,90 V okuma, R_th = 200 kΩ, R_m = 10 MΩ
const C1_FIX = (4.9 * (200e3 + RM_V)) / RM_V;

const C1_ISHORT = 12 / (0.01 + MM_SHUNT_10A + 2 * WIRE_RESISTANCE);

// 22.2 Örnek 1: R1 = 2 kΩ, R2 = 5 kΩ, denge R3 = 1,36 kΩ
const E21_RX = (1360 * 5000) / 2000;

// 22.2 Örnek 2: 350 Ω gerinim ölçer, GF = 2, ε = 500 µm/m, V_s = 5 V
const E22_X = 2 * 500e-6;

const E22_APX = ((5 * E22_X) / 4) * 1000;

 // mV
const E22_EX = ((5 * E22_X) / (2 * (2 + E22_X))) * 1000;

 // mV
// 22.2 Örnek 3: uygulama köprüsü 25 °C’de dengeli (R3 = 10 kΩ), NTC 30 °C
const E23_RX = ntc(30);

const E23_VB = (10 * E23_RX) / (10000 + E23_RX);

const E23_VAB = 5 - E23_VB;

const E23_APX = (10 * (10000 - E23_RX)) / 40000;

const RTH_BR = par(10000, 8200) + par(10000, 10000);

// 22.3 Örnek 1: P = V·I, V = 12,0 V ± 0,1 V, I = 0,500 A ± 0,005 A
const E31_EV = (0.1 / 12) * 100;

const E31_EI = (0.005 / 0.5) * 100;

const E31_WC = E31_EV + E31_EI;

const E31_RSS = Math.hypot(E31_EV, E31_EI);

// 22.3 Örnek 2: ±(%0,8 + 3 sayım), 0,01 V çözünürlük
const E32_U = 0.008 * 3.3 + 3 * 0.01;

const E32_U05 = 0.008 * 0.5 + 3 * 0.01;

// 22.3 Örnek 3: V_s = 10 V ± %0,5, R1 = R2 = 10 kΩ ± %1
const E33_WC = 0.5 + 0.5 * 2 * 1;

 // %
const E33_EXACT = (((10.05 * 10100) / (9900 + 10100) - 5) / 5) * 100;

const E33_RSS = Math.hypot(0.5, 0.5 * 1, 0.5 * 1);

// 22.4 Örnek 1: 0,5 ms/bölme, periyot 3,2 bölme; 0,5 V/bölme, V_tt 5,6 bölme
const E41_T = 3.2 * 0.5;

 // ms
const E41_F = 1000 / E41_T;

const E41_VTT = 5.6 * 0.5;

const E41_RMS = E41_VTT / (2 * Math.SQRT2);

// 22.4 Örnek 2: f = 400 Hz, Δt = 0,30 ms geride, R = 4,7 kΩ → C?
const E42_PH = 360 * 0.3e-3 * 400;

const E42_FC = 400 / Math.tan((E42_PH * Math.PI) / 180);

const E42_C = 1 / (2 * Math.PI * 4700 * E42_FC);

 // F
// 22.4 Örnek 3: uygulama devresi 100 Hz’de, sonra 1 V DC kayma
const E43_H = 1 / Math.hypot(1, 100 / FC4);

const E43_RMS = (5 / Math.SQRT2) * E43_H;

const E43_PH = (Math.atan(100 / FC4) * 180) / Math.PI;

const E43_DT = (E43_PH / 360) * 10;

 // ms
const E43_TOT = Math.hypot(1, E43_RMS);

// 22.5 Örnek 2: R = 4,7 kΩ, C = 22 nF, f = 5 kHz
const E52_FC = 1 / (2 * Math.PI * 4700 * 22e-9);

const E52_H = 1 / Math.hypot(1, 5000 / E52_FC);

const E52_PH = (Math.atan(5000 / E52_FC) * 180) / Math.PI;

// 22.5 Örnek 3: uygulama devresi 1 kHz’de, yüksüz ve 1 kΩ yüklü
const E53_U = dB(1 / Math.hypot(1, 1000 / FC5));

const E53_L = dB(0.5 / Math.hypot(1, 1000 / (2 * FC5)));

const loadFig = sketch(
  `${sym.battery(40, 90, 'V_s')}${sym.wire([[40, 65], [40, 25], [95, 25]])}${sym.resistor(120, 25, 'R1')}${sym.wire([[145, 25], [270, 25]])}${sym.dot(180, 25)}${sym.wire([[180, 25], [180, 62]])}${sym.resistor(180, 87, 'R2', true)}${sym.wire([[180, 112], [180, 150]])}${sym.dot(180, 150)}${sym.wire([[270, 25], [270, 62]])}${sym.resistor(270, 87, 'R_m', true)}${sym.wire([[270, 112], [270, 150], [40, 150], [40, 115]])}${sym.meter(325, 87, 'V', 'alet')}${sym.text(225, 170, 'R2 ‖ R_m: alet, ölçtüğü devrenin parçasıdır')}`,
  380,
  180,
);

const bridgeFig = sketch(
  `${sym.wire([[190, 15], [100, 85]])}${sym.wire([[190, 15], [280, 85]])}${sym.wire([[100, 85], [190, 155]])}${sym.wire([[280, 85], [190, 155]])}${sym.dot(190, 15)}${sym.dot(190, 155)}${sym.dot(100, 85)}${sym.dot(280, 85)}${sym.text(128, 42, 'R1', 'sk-t', 'end')}${sym.text(252, 42, 'R2', 'sk-t', 'start')}${sym.text(128, 135, 'R3', 'sk-t', 'end')}${sym.text(252, 135, 'R_x', 'sk-t', 'start')}${sym.wire([[100, 85], [178, 85]])}${sym.wire([[202, 85], [280, 85]])}${sym.meter(190, 85, 'V')}${sym.text(88, 89, 'A', 'sk-p', 'end')}${sym.text(292, 89, 'B', 'sk-p', 'start')}${sym.text(190, 9, '+V_s')}${sym.ground(190, 155)}${sym.text(330, 60, 'Denge:', 'sk-t')}${sym.text(330, 78, 'V_AB = 0', 'sk-t')}${sym.text(330, 96, 'R1·R_x = R2·R3', 'sk-t')}`,
  400,
  180,
);

const twoPortFig = sketch(
  `${ARROW_DEF}${sym.box(190, 85, 130, 90, 'İki kapılı devre')}${sym.wire([[40, 55], [125, 55]])}${sym.wire([[40, 115], [125, 115]])}${sym.wire([[255, 55], [340, 55]])}${sym.wire([[255, 115], [340, 115]])}${sym.arrow(55, 45, 105, 45, 'I₁')}${sym.arrow(325, 45, 275, 45, 'I₂')}${sym.text(30, 60, '+', 'sk-p', 'end')}${sym.text(30, 120, '−', 'sk-p', 'end')}${sym.text(22, 90, 'V₁', 'sk-t', 'end')}${sym.text(350, 60, '+', 'sk-p', 'start')}${sym.text(350, 120, '−', 'sk-p', 'start')}${sym.text(358, 90, 'V₂', 'sk-t', 'start')}${sym.text(190, 155, 'giriş kapısı (1)  →  çıkış kapısı (2)')}`,
  380,
  170,
);

const ammFig = loopSketch([{ kind: 'resistor', label: 'R_A (şönt)' }, { kind: 'resistor', label: 'R_yük' }], '1,5 V');

const jackCirc = (x, cls, name, l1, l2) =>
  `<circle class="sk-s" cx="${x}" cy="75" r="13"/><circle class="sk-d" cx="${x}" cy="75" r="5"/>${sym.text(x, 50, name, cls)}${sym.text(x, 112, l1)}${sym.text(x, 128, l2)}`;

const jackFig = sketch(
  `${sym.box(190, 85, 350, 120, '')}${jackCirc(70, 'sk-p', '10A', `${fmt(MM_SHUNT_10A)} Ω şönt`, '10 A sigorta')}${jackCirc(190, 'sk-p', 'COM', 'siyah prob', 'her ölçümde')}${jackCirc(310, 'sk-p', 'VΩmA', `V, Ω, ${fmt(MM_SHUNT_MA, 1)} Ω şönt`, `${MM_FUSE_MA * 1000} mA sigorta`)}${sym.text(190, 162, 'Kırmızı prob tek jakta durur; siyah prob hep COM’dadır.')}`,
  380,
  170,
);

const ntcBridge = (t) => 5 - (10 * ntc(t)) / (10000 + ntc(t));

const bridgeTFig = plot({
  series: [{ fn: ntcBridge, label: 'tam ifade' }, { fn: (t) => (10 * (10000 - ntc(t))) / 40000, label: 'V_s·ΔR/4R yaklaşımı', dash: true }],
  x0: 0,
  x1: 60,
  y0: -4,
  y1: 3,
  xlabel: 'NTC sıcaklığı (°C)',
  ylabel: 'V_AB (V)',
  hlines: [{ y: 0, label: '' }],
  marks: [{ x: 25, y: 0, label: 'denge (25 °C)' }, { x: 40, y: VAB40, label: '40 °C' }],
});

// hedef tahtası: doğruluk ve kesinlik (sabit noktalar)
const PTS_A = [[-4, -3], [3, -5], [-2, 4], [5, 2], [0, -1], [-5, 1]];

const PTS_B = [[-14, 30], [-38, 12], [25, -30], [33, 22], [-26, -28], [8, 40]];

const target = (cx, pts, dx, dy, l1, l2) =>
  `<circle class="sk-s" cx="${cx}" cy="80" r="55"/><circle class="sk-s" cx="${cx}" cy="80" r="33"/><circle class="sk-s" cx="${cx}" cy="80" r="11"/>${pts.map(([x, y]) => sym.dot(cx + dx + x, 80 + dy + y)).join('')}${sym.text(cx, 155, l1)}${sym.text(cx, 170, l2)}`;

const dartFig = sketch(`${target(100, PTS_A, 26, -22, 'kesin ama doğru değil', '(sistematik hata)')}${target(280, PTS_B, 0, 0, 'ortalaması doğru, kesin değil', '(rastgele hata)')}`, 380, 178);

const rmsFig = plot({
  series: [{ fn: (t) => 5 * Math.sin(2 * Math.PI * t), label: 'v(t), V_t = 5 V' }, { fn: (t) => 25 * Math.sin(2 * Math.PI * t) ** 2, label: 'v²(t)' }],
  x0: 0,
  x1: 2,
  y0: -6,
  y1: 26,
  xlabel: 't / T (periyot)',
  ylabel: 'V  ve  V²',
  hlines: [{ y: 12.5, label: 'ortalama v² = V_t²/2 = 12,5' }],
});

const rcPortFig = sketch(
  `${sym.meter(40, 85, '~')}${sym.wire([[40, 73], [40, 30], [80, 30]])}${sym.resistor(105, 30, 'R')}${sym.wire([[130, 30], [240, 30]])}${sym.dot(70, 30)}${sym.dot(175, 30)}${sym.wire([[175, 30], [175, 60]])}${sym.cap(175, 85, 'C', true)}${sym.wire([[175, 110], [175, 140]])}${sym.wire([[40, 97], [40, 140], [330, 140]])}${sym.dot(175, 140)}${sym.dot(70, 140)}${sym.switch(265, 30, 'anahtar')}${sym.wire([[290, 30], [330, 30], [330, 60]])}${sym.resistor(330, 85, 'R_L', true)}${sym.wire([[330, 110], [330, 140]])}${sym.text(70, 22, 'V₁', 'sk-p')}${sym.text(205, 22, 'V₂', 'sk-p')}${sym.text(70, 162, 'giriş kapısı')}${sym.text(205, 162, 'çıkış kapısı')}`,
  380,
  170,
);

const phaseFig = plot({
  series: [{ pts: Array.from({ length: 121 }, (_, i) => { const f = 10 ** (1.5 + i / 48); return [Math.log10(f), (-Math.atan(f / FC5) * 180) / Math.PI]; }), label: 'yüksüz' }, { pts: Array.from({ length: 121 }, (_, i) => { const f = 10 ** (1.5 + i / 48); return [Math.log10(f), (-Math.atan(f / (2 * FC5)) * 180) / Math.PI]; }), label: '1 kΩ yüklü' }],
  x0: 1.5,
  x1: 4,
  y0: -90,
  y1: 0,
  xlabel: 'log₁₀ f (Hz)',
  ylabel: 'faz (°)',
  hlines: [{ y: -45, label: '−45°' }],
  vlines: [{ x: Math.log10(FC5), label: 'f_c' }],
});

// ------------------------------------------------ derinleşme bölümleri (lisans düzeyi): sayılar koddan üretilir

// 22.1 derinleşme: V–I yöntemi, kritik direnç, AC yükleme
const VI_RK = Math.sqrt(MM_SHUNT_MA * RM_V); // simülatör aletleriyle kritik direnç (1 kΩ)

const viFig = plot({
  series: [
    { pts: Array.from({ length: 161 }, (_, i) => { const lr = -1 + (i * 8) / 160; const r = 10 ** lr; return [lr, (100 * r) / (r + RM_V)]; }), label: 'A: voltmetre R_x üzerinde' },
    { pts: Array.from({ length: 161 }, (_, i) => { const lr = -1 + (i * 8) / 160; return [lr, (100 * MM_SHUNT_MA) / 10 ** lr]; }), label: 'B: ampermetre içeride' },
  ],
  x0: -1,
  x1: 7,
  y0: 0,
  y1: 2,
  xlabel: 'log₁₀ (R_x / Ω)',
  ylabel: '|bağıl hata| (%)',
  vlines: [{ x: Math.log10(VI_RK), label: 'R_k = 1 kΩ' }],
});

const AC_FY = 1 / (2 * Math.PI * par(100e3, 1e6) * 100e-12); // R_th = 100 kΩ, 1 MΩ ‖ 100 pF

const VI4 = { RA: 0.5, RM: 1e6, Rx: 22e3 };

const VI4_RK = Math.sqrt(VI4.RA * VI4.RM);

const VI4_PAR = par(VI4.Rx, VI4.RM); // A bağlantısında okunan V/I

const VI4_SER = VI4.Rx + VI4.RA; // B bağlantısında okunan V/I

const VI4_EP = (100 * (VI4_PAR - VI4.Rx)) / VI4.Rx;

const VI4_ES = (100 * VI4.RA) / VI4.Rx;

const VI4_FIX = (VI4_PAR * VI4.RM) / (VI4.RM - VI4_PAR); // A sonucunun düzeltilmesi

const DEEP_YUKLEME = [
  { h: 'Derinleşme: V–I yöntemi ve kritik direnç' },
  { p: 'Bir direnci, üzerindeki gerilimi ve içinden geçen akımı ölçüp R = V/I ile bulmak (gerilim–akım yöntemi) iki aletin yüklemesini aynı anda içerir. İki bağlantı vardır ve her biri sonuca farklı bir aletin hatasını taşır:' },
  {
    steps: [
      '**A bağlantısı** (voltmetre doğrudan R_x uçlarında, ampermetre bu ikilinin dışında): voltmetre doğru gerilimi görür, ama ampermetre R_x’in akımına voltmetrenin çektiği akımı da ekler. Okunan oran R_ölç = V/I = R_x ‖ R_m olur.',
      'A’nın bağıl hatası: (R_x ‖ R_m − R_x)/R_x = −R_x/(R_x + R_m) ≈ −R_x/R_m. Küçük dirençlerde ihmal edilir.',
      '**B bağlantısı** (ampermetre R_x’e seri, voltmetre ikisinin birden üzerinde): ampermetre doğru akımı görür, ama voltmetre şöntteki I·R_A düşümünü de ölçer: R_ölç = R_x + R_A, bağıl hata +R_A/R_x. Büyük dirençlerde ihmal edilir.',
      'İki hatayı eşitle: R_x/R_m = R_A/R_x → R_k = √(R_A·R_m). R_x ≪ R_k ise A, R_x ≫ R_k ise B bağlantısı seçilir.',
    ],
  },
  { formula: 'A:  R_ölç = R_x ‖ R_m      B:  R_ölç = R_x + R_A      R_k = √(R_A · R_m)', where: 'R_k: iki bağlantının eşit hata verdiği kritik direnç. Hata sistematiktir; aletlerin iç dirençleri biliniyorsa iki bağlantının sonucu da ters formülle düzeltilir.' },
  { fig: viFig, caption: 'Simülatördeki aletlerle (multimetrenin mA girişi R_A = 0,1 Ω, voltmetre R_m = 10 MΩ) iki bağlantının hatası. Eğriler R_k = √(0,1 · 10⁷) = 1 kΩ’da kesişir; o noktada bile hata yalnızca %0,01’dir.' },
  { p: 'Çok küçük dirençlerde (mΩ mertebesindeki şönt, kontak, kablo) B bağlantısında prob uçlarının ve kabloların direnci de R_A gibi seri girer. Çaresi **dört uçlu (Kelvin)** ölçümdür: akım bir çift uçtan basılır, gerilim ayrı bir çift uçla direncin gövdesinden alınır. Gerilim uçlarından akım geçmediği için onların direnci sonuca girmez. 22.2’deki köprünün düşük direnç sürümü (Kelvin köprüsü) aynı fikre dayanır.' },
  { h: 'Derinleşme: AC’de yükleme ve giriş empedansı' },
  { p: `Gerçek bir aletin girişi saf direnç değil, Z_in = R_in ‖ 1/(jωC_in) empedansıdır. Thevenin bakışı aynen geçerlidir, yalnız dirençlerin yerine empedanslar gelir: V_okunan/V_th = Z_in/(Z_th + Z_in). Dirençli bir kaynakta bu oran, köşe frekansı f_y = 1/(2π·(R_th ‖ R_in)·C_in) olan bir RC alçak geçiren gibi davranır: alet ölçtüğü düğüme bir süzgeç ekler. Örneğin R_th = 100 kΩ ve ×1 kanal 1 MΩ ‖ 100 pF ise (kablo dahil; ×1 problar için tipik mertebe) f_y ≈ ${fmt(AC_FY / 1000, 1)} kHz’dir: bu frekansta okuma DC değerinin 1/√2’sine iner ve faz −45° kayar. ×10 probta R_in on kat büyür, C_in de kabaca on kat küçülür; köşe yaklaşık on kat yukarı çıkar. Giriş kapasitesi bu simülatörde **modellenmez**.` },
  {
    list: [
      'Akım ölçerde şöntün yanında sigorta ve prob kablolarının direnci de seridir. El multimetrelerinin kılavuzundaki **yük gerilimi** (burden voltage, örneğin “1,8 mV/mA”) bu toplam düşümü verir: düşük gerilimli devrede asıl hata kaynağı odur.',
      'İbreli (analog) voltmetrede R_m kademeye bağlıdır ve duyarlılık Ω/V olarak verilir: 20 kΩ/V’luk bir alet 10 V kademesinde 200 kΩ’dur. Kademe büyüdükçe yükleme azalır ama okuma çözünürlüğü kötüleşir.',
      'Elektronik voltmetrenin girişinden küçük bir kaçak (bias) akımı da akar. GΩ mertebesindeki düğümlerde (pH elektrodu, fotodiyot) hata R_m’den çok bu akımın R_th üzerinde düşürdüğü gerilimden gelir.',
    ],
  },
  {
    example: {
      title: 'Örnek 4: V–I yöntemiyle direnç ölçümü ve bağlantı seçimi',
      q: 'Bir laboratuvarda iç direnci R_A = 0,5 Ω olan bir ampermetre ve iç direnci R_m = 1 MΩ olan bir voltmetre var. Yaklaşık 22 kΩ olduğu bilinen bir direnç V–I yöntemiyle ölçülecek. (a) Kritik direnci bul ve bağlantıyı seç. (b) İki bağlantıda okunan V/I oranı ve bağıl hata ne olur? (c) Yanlış bağlantıyla alınmış sonucu nasıl düzeltirsin?',
      given: ['R_A = 0,5 Ω', 'R_m = 1 MΩ', 'R_x ≈ 22 kΩ'],
      steps: [
        `R_k = √(0,5 · 10⁶) ≈ ${fmt(VI4_RK, 0)} Ω. R_x = 22 kΩ bundan çok büyük → B bağlantısı (ampermetre içeride).`,
        `A bağlantısı: R_ölç = 22 kΩ ‖ 1 MΩ ≈ ${fmt(VI4_PAR, 0)} Ω; hata ≈ −%${fmt(-VI4_EP, 2)}.`,
        `B bağlantısı: R_ölç = 22 000 + 0,5 = ${fmt(VI4_SER, 1)} Ω; hata ≈ +%${fmt(VI4_ES, 4)}.`,
        `A’nın sonucu sistematik olarak düzeltilebilir: R_x = R_ölç·R_m/(R_m − R_ölç) = ${fmt(VI4_PAR, 0)} · 10⁶ / (10⁶ − ${fmt(VI4_PAR, 0)}) ≈ ${fmt(VI4_FIX, 0)} Ω.`,
      ],
      result: `B bağlantısı ≈ %0,002 hatayla doğrudan doğru sonucu verir; A bağlantısı ≈ %${fmt(-VI4_EP, 1)} eksik okur ama R_m biliniyorsa düzeltilir. Kural: büyük direnç → ampermetre içeride; küçük direnç → voltmetre doğrudan direncin üzerinde.`,
      verify: [VI4_FIX, VI4.Rx, 1e-9],
    },
  },
  { box: 'design', title: 'Pil izleme bölücüsü', text: 'Bir 3,3 V mikrodenetleyici, 4 hücreli Li-ion paketin (12–16,8 V) gerilimini ADC ile izleyecek. İsterler: 16,8 V’ta ADC girişi ≤ 3,0 V; bölücünün sürekli çektiği akım ≤ 10 µA (paket uykuda boşalmasın); ADC’nin eşdeğer giriş direnci 2 MΩ kabul edilirse yükleme hatası ≤ %0,5. Kısıt: yalnız E24 serisi dirençler. Önce yalnız direnç oranıyla çöz, sonra üç isterin aynı anda sağlanıp sağlanmadığını R_th/R_in oranıyla sına. İpucu: sağlanmıyorsa seçenekler şunlardır: hatayı hesapla düzeltmek (sistematik), bölücü çıkışına ADC’nin örnekleme anındaki akımını karşılayan bir kondansatör koymak ya da tampon op-amp kullanmak. Her birinin bedelini (doğruluk, akım, maliyet) yaz.' },
  { box: 'read', text: 'Alexander–Sadiku, *Fundamentals of Electric Circuits*: DC ölçü aletlerinin (ampermetre, voltmetre, ohmmetre) tasarımı ve Thevenin teoreminin uygulamaları. Horowitz–Hill, *The Art of Electronics*: giriş ve çıkış empedansı, osiloskop probları. Helfrick–Cooper, *Modern Electronic Instrumentation and Measurement Techniques*: elektronik voltmetreler, yükleme etkisi ve dört uçlu ölçüm.' },
];

// 22.2 derinleşme: köprü duyarlılığı, yarım/tam köprü
const brS = (r) => r / (1 + r) ** 2;

const BR_X = 0.01;

const BR_ROWS = [
  ['Çeyrek köprü', '1', 'V_s·x / [2(2 + x)]', 'V_s / 4', (x) => x / (2 * (2 + x)), 0.25],
  ['Yarım köprü', '2 (komşu kollar, zıt yönlü)', 'V_s·x / 2', 'V_s / 2', (x) => x / 2, 0.5],
  ['Tam köprü', '4 (karşılıklı kollar aynı yönlü)', 'V_s·x', 'V_s', (x) => x, 1],
].map(([n, k, ex, s, f, a]) => [n, k, ex, s, `${fmt(5000 * f(BR_X), 2)} mV`, `%${fmt((100 * (a * BR_X - f(BR_X))) / f(BR_X), 2)}`]);

const brFig = plot({
  series: [{ pts: Array.from({ length: 161 }, (_, i) => { const lr = -2 + i / 40; return [lr, 4 * brS(10 ** lr)]; }), label: 'S / (V_s/4)' }],
  x0: -2,
  x1: 2,
  y0: 0,
  y1: 1.1,
  xlabel: 'log₁₀ r,   r = R_x / R2',
  ylabel: 'bağıl duyarlılık',
  marks: [{ x: 0, y: 1, label: 'r = 1' }, { x: -1, y: 4 * brS(0.1), label: 'r = 0,1' }],
});

const PT = { R0: 100, a: 0.00385, Vs: 1 };

const ptR = (T) => PT.R0 * (1 + PT.a * T);

const ptV = (T) => PT.Vs * (ptR(T) / (PT.R0 + ptR(T)) - 0.5); // |V_AB|

const PT_V100 = ptV(100);

const PT_APX = (PT.Vs * PT.a * 100) / 4;

const PT_V50 = ptV(50);

const PT_T50 = (100 * PT_V50) / PT_V100;

const PT_P = (PT.Vs / 2) ** 2 / PT.R0;

const DEEP_WHEATSTONE = [
  { h: 'Derinleşme: köprü duyarlılığı ve oran seçimi' },
  { p: 'Sapma yönteminde köprüden beklenen, R_x’teki küçük bir bağıl değişime olabildiğince büyük bir V_AB vermesidir. Dengedeki köprüde sağ kolun oranını r = R_x/R2 ile gösterelim (denge gereği sol kolda da R3/R1 = r’dir). Sol kol sabit kaldığından duyarlılığı yalnız sağ kol belirler:' },
  {
    steps: [
      'V_B = V_s·R_x/(R2 + R_x). R_x’e göre türev: ∂V_B/∂R_x = V_s·R2/(R2 + R_x)².',
      'Bağıl değişime göre duyarlılık: S = R_x·∂V_B/∂R_x = V_s·R2·R_x/(R2 + R_x)² = V_s·r/(1 + r)².',
      'dS/dr = V_s·(1 − r)/(1 + r)³ sıfır olunca r = 1: en büyük duyarlılık V_s/4, eşit oranlı köprüdedir.',
      'r = 10 ya da r = 0,1’de S = V_s·10/121 ≈ V_s/12: duyarlılık üçte birine iner. Bu yüzden oran kolları R_x’in değerine yakın seçilir.',
    ],
  },
  { formula: 'S = ∂V_AB / (∂R_x / R_x) = V_s · r / (1 + r)²,      r = R_x / R2', where: 'En büyük değer r = 1’de V_s/4’tür. Uyarma gerilimi V_s’yi büyütmek duyarlılığı artırır ama algılayıcıyı ısıtır (aşağıdaki listeye bak).' },
  { fig: brFig, caption: 'Köprü duyarlılığının oran kollarına bağlılığı (eşit oranlıya normalize). Eğri r ↔ 1/r simetriktir ve r = 1’de en büyüktür.' },
  { h: 'Derinleşme: yarım ve tam köprü, sıcaklık dengelemesi' },
  { p: 'Bükülen bir kirişin üst yüzü uzarken alt yüzü kısalır. Biri üstte, biri altta iki gerinim ölçer komşu iki kola konursa (R_x = R(1 + x), R2 = R(1 − x)) V_B = V_s(1 + x)/2 olur ve V_AB = −V_s·x/2 **tam doğrusal** çıkar: payda artık x içermez. Dört kolun hepsi aktifse (karşılıklı kollar aynı yönde değişir) çıkış V_s·x’e çıkar. Tablo V_s = 5 V ve x = %1 için hesaplandı.' },
  { table: { head: ['Yapı', 'Aktif kol', 'Çıkış |V_AB| (tam)', 'Duyarlılık', 'x = %1, V_s = 5 V', 'Doğrusal yaklaşımın hatası'], rows: BR_ROWS } },
  { p: 'Aynı fikir sıcaklık dengelemesi de sağlar. Komşu iki koldaki aynı tip iki ölçer sıcaklıkla aynı oranda değişir: R_x = R(1 + x + t), R2 = R(1 + t) yazılırsa x = 0 iken V_B tam V_s/2 kalır. Köprü yalnız komşu kollar arasındaki **farkı** gördüğü için ortak değişim sadeleşir. Kuvvet görmeyen bu ikinci ölçere “sahte” (dummy) ölçer denir.' },
  {
    list: [
      `**Kendi kendine ısınma:** dengede her kolda P = (V_s/2)²/R harcanır. 350 Ω’luk bir ölçerde 10 V uyarma ≈ ${fmt((25 / 350) * 1000, 0)} mW eder; bu yüzden uyarma çoğunlukla birkaç volt ile sınırlanır.`,
      '**Kablo direnci:** çeyrek köprüde uzaktaki algılayıcıya giden iki kablo R_x’e seri girer ve sıcaklıkla değişir. Üç telli bağlantıda kablolardan biri komşu kola alınır ve etkisi büyük ölçüde sadeleşir.',
      '**Dedektör yüklemesi:** sonlu dirençli bir dedektörden I_g = V_AB/(R_th + R_g) akar; gerilim okuyan bir yükselteçte R_g ≫ R_th seçilerek bu etki ihmal edilir.',
      '**Isıl EMK:** DC uyarmada bağlantı noktalarındaki mikrovoltluk ısıl gerilimler sinyale eklenir; uyarmanın işareti değiştirilip iki okuma birbirinden çıkarılarak ayıklanır. Kendi kendine ısınma ve ısıl EMK simülatörde **modellenmez**.',
    ],
  },
  {
    example: {
      title: 'Örnek 4: Pt100 köprüsünde doğrusalsızlık hatası',
      q: 'Bir Pt100 algılayıcı (R = 100 Ω·(1 + 0,00385·T), T °C cinsinden) eşit kollu bir çeyrek köprüde kullanılıyor: R1 = R2 = R3 = 100 Ω, V_s = 1 V, köprü 0 °C’de dengede. (a) 100 °C’de |V_AB| tam formülle ve küçük değişim yaklaşımıyla kaçtır? (b) Gösterge, 0 °C ve 100 °C okumalarından geçen doğruyla kalibre edilirse gerçek 50 °C’de kaç °C gösterir? (c) Dengede Pt100’de harcanan güç kaçtır?',
      given: ['R(T) = 100·(1 + 0,00385·T) Ω', 'R1 = R2 = R3 = 100 Ω', 'V_s = 1 V'],
      steps: [
        `100 °C: x = ΔR/R = 0,385 → |V_AB| = V_s·x/[2(2 + x)] = 0,385/4,77 ≈ ${fmt(PT_V100 * 1000, 2)} mV. Yaklaşık V_s·x/4 = ${fmt(PT_APX * 1000, 2)} mV: yaklaşım %${fmt((100 * (PT_APX - PT_V100)) / PT_V100, 1)} fazla.`,
        `50 °C: x = 0,1925 → |V_AB| ≈ ${fmt(PT_V50 * 1000, 2)} mV. İki uçtan geçen doğru 50 °C’de ${fmt(PT_V100 * 500, 2)} mV beklerdi.`,
        `Gösterge: T = 100 · ${fmt(PT_V50 * 1000, 2)} / ${fmt(PT_V100 * 1000, 2)} ≈ ${fmt(PT_T50, 2)} °C → hata ≈ +${fmt(PT_T50 - 50, 1)} °C.`,
        `Dengede her kolda V_s/2 = 0,5 V vardır: P = 0,5²/100 = ${fmt(PT_P * 1000, 1)} mW. Pt100’ler çoğu zaman ≈ 1 mA’lik küçük bir akımla uyarılır; ısınma hatası böylece küçük tutulur.`,
      ],
      result: `|V_AB(100 °C)| ≈ ${fmt(PT_V100 * 1000, 1)} mV; doğrusal kalibrasyonla gerçek 50 °C ≈ ${fmt(PT_T50, 1)} °C okunur. Çeyrek köprünün doğrusalsızlığı geniş aralıklı algılayıcıda derecelerce hata yapar; çare ya tam formülü yazılımda tersine çevirmek ya da algılayıcıyı sabit akımla sürüp V = I·R’yi doğrudan okumaktır. (Pt100’ün kendi küçük doğrusalsızlığı burada ihmal edildi.)`,
      verify: [PT_V100, (PT.Vs * 0.385) / (2 * 2.385), 1e-9],
    },
  },
  { box: 'design', title: 'Mutfak terazisi arayüzü', text: 'Bir mutfak terazisi için yük hücresi arayüzü tasarla. Veriler: 1 kΩ’luk tam köprü yük hücresi, tam skalada (5 kg) çıkış 1 mV/V. İsterler: 1 g çözünürlük; 0–40 °C’de sıfır kayması ≤ 2 g. Kısıtlar: tek 3,3 V besleme, programlanabilir kazancı 128’e kadar çıkan 24 bitlik bir ΔΣ ADC, pil ömrü için köprü akımı olabildiğince küçük. Uyarma gerilimini, kazancı ve ADC referansını nasıl seçersin? İpucu: ADC referansını köprü uyarmasından türetirsen (oransal, ratiometric ölçüm) V_s’deki dalgalanma sadeleşir. 1 g, tam skalanın 1/5000’idir; 3,3 V uyarmada kaç µV’a karşılık geldiğini hesapla ve ADC gürültüsüyle karşılaştır. Köprüyü yalnız ölçüm anında beslemeyi de düşün.' },
  { box: 'read', text: 'Helfrick–Cooper, *Modern Electronic Instrumentation and Measurement Techniques*: Wheatstone ve Kelvin köprüleri, AC köprüleri. Bentley, *Principles of Measurement Systems*: köprü devreleri, gerinim ölçer ve direnç termometresi arayüzleri. Alexander–Sadiku, *Fundamentals of Electric Circuits*: Wheatstone köprüsünün devre analizi.' },
];

// 22.3 derinleşme: GUM, korelasyon, Monte Carlo
const GU = { Vs: 12, U95: 0.02, R1: 22e3, R2: 10e3, t: 0.01 };

const GU_K = GU.R2 / (GU.R1 + GU.R2);

const GU_V = GU.Vs * GU_K;

const GU_UVS = GU.U95 / 2 / GU.Vs; // kaynağın bağıl standart belirsizliği

const GU_UR = GU.t / Math.sqrt(3); // düzgün dağılım

const GU_C = 1 - GU_K;

const GU_UREL = Math.sqrt(GU_UVS ** 2 + 2 * (GU_C * GU_UR) ** 2);

const GU_U = GU_V * GU_UREL;

const GU_MC = (() => {
  // Monte Carlo: sabit tohumlu doğrusal eşlenik üreteç, tam bölücü formülü
  let s = 20240611;
  const rnd = () => (s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296;
  const n = 40000;
  let m = 0;
  let q = 0;
  for (let i = 0; i < n; i++) {
    const g = Math.sqrt(-2 * Math.log(rnd() || 1e-12)) * Math.cos(2 * Math.PI * rnd());
    const vs = GU.Vs * (1 + GU_UVS * g);
    const r1 = GU.R1 * (1 + GU.t * (2 * rnd() - 1));
    const r2 = GU.R2 * (1 + GU.t * (2 * rnd() - 1));
    const v = (vs * r2) / (r1 + r2);
    m += v;
    q += v * v;
  }
  m /= n;
  return Math.sqrt(q / n - m * m);
})();

const TRI_S = 5 / Math.sqrt(6); // ±%5 dirençli k = 0,5 bölücüde çıkışın standart sapması (%)

const triFig = plot({
  series: [
    { pts: Array.from({ length: 121 }, (_, i) => { const y = -6 + i / 10; return [y, Math.max(0, (5 - Math.abs(y)) / 25)]; }), label: 'gerçek dağılım (üçgen)' },
    { pts: Array.from({ length: 121 }, (_, i) => { const y = -6 + i / 10; return [y, Math.exp(-(y * y) / (2 * TRI_S ** 2)) / (TRI_S * Math.sqrt(2 * Math.PI))]; }), label: 'aynı σ’lı normal', dash: true },
  ],
  x0: -6,
  x1: 6,
  y0: 0,
  y1: 0.22,
  xlabel: 'çıkışın bağıl sapması (%)',
  ylabel: 'olasılık yoğunluğu (1/%)',
  vlines: [{ x: -2 * TRI_S, label: '−2σ' }, { x: 2 * TRI_S, label: '+2σ' }],
});

const DEEP_BELIRSIZLIK = [
  { h: 'Derinleşme: standart belirsizlik ve GUM yöntemi' },
  { p: 'Uluslararası belirsizlik kılavuzu GUM (*Guide to the Expression of Uncertainty in Measurement*) her kaynağı bir **standart belirsizliğe** u, yani bir standart sapmaya çevirir. Standart belirsizlik bileşenleri, kaynağın türüne göre değil **değerlendirme yöntemine** göre ikiye ayrılır: **A türü değerlendirme** tekrarlı ölçümlerin istatistiğinden yapılır (u = s/√N, s: örneklem standart sapması); **B türü değerlendirme** başka bilgilerden yapılır (tolerans, veri sayfası, kalibrasyon sertifikası) ve bir dağılım varsayılarak standart sapmaya çevrilir:' },
  { table: { head: ['Bilgi', 'Varsayılan dağılım', 'Standart belirsizlik u', 'Örnek'], rows: [['±a sınırı, içi eşit olası', 'Düzgün (dikdörtgen)', 'a / √3', 'Direnç toleransı; son hanenin yarısı'], ['±a sınırı, ortası daha olası', 'Üçgen', 'a / √6', 'İki düzgün sapmanın farkı'], ['Genişletilmiş U ve k verilmiş', 'Normal', 'U / k', 'Kalibrasyon sertifikası'], ['N tekrarlı okuma', 'Normal (A türü)', 's / √N', 'Gürültülü ölçüm']] } },
  { formula: 'u_c(y)² = Σ cᵢ²·u(xᵢ)² + 2·Σ_(j > i) cᵢ·cⱼ·u(xᵢ)·u(xⱼ)·r(xᵢ, xⱼ)        U = k · u_c', where: 'cᵢ = ∂f/∂xᵢ duyarlılık katsayısı, r(xᵢ, xⱼ): iki girdinin korelasyon katsayısı (−1…+1). Bağımsız girdilerde ikinci terim düşer ve bilinen RSS kalır. Sonuç yaklaşık normalse k = 2 yaklaşık %95 kapsam verir.' },
  {
    steps: [
      'Bölücüde bağıl duyarlılıklar c₂ = +(1 − k) ve c₁ = −(1 − k)’dır; iki direncin bağıl standart belirsizliği u_R olsun.',
      'Bağımsız dirençler (r = 0): u_k/k = (1 − k)·√2·u_R.',
      'Birlikte sapan dirençler (r = +1): kovaryans terimi 2·c₁·c₂·u_R² = −2(1 − k)²·u_R² ekler; varyans terimlerini tam götürür ve u_k = 0 olur.',
      'Bu yüzden hassas bölücülerde tek tek direnç yerine aynı alttaş üzerinde üretilmiş **direnç dizileri** kullanılır: mutlak toleransları büyük olsa da oran toleransları ve oran sıcaklık katsayıları çok daha küçüktür.',
    ],
  },
  { box: 'mistake', title: 'İki sık karışıklık: A/B türü ve iki ayrı k', text: '(1) A ve B türü, standart belirsizliğin **nasıl değerlendirildiğini** söyler; hatanın rastgele mi sistematik mi olduğunu söylemez. Veri sayfasındaki bir tolerans (B türü değerlendirme) üretimdeki rastgele saçılmayı anlatabilir; tekrarlı okumalardan bulunan s/√N (A türü değerlendirme) ise ortalamanın standart belirsizliğidir. GUM’da ikisi de bir standart sapma olarak aynı formülle birleştirilir. (2) Bu derste k harfi iki ayrı şeydir: bölücü oranı k = R2/(R1 + R2) ve genişletilmiş belirsizlikteki **kapsam çarpanı** k (U = k·u_c). Kapsam çarpanını her zaman güven düzeyiyle birlikte yaz: “U = 0,04 V (k = 2, ≈ %95)”. Ayrıca ±a sınırlarının RSS toplamı (Örnek 3’teki gibi) bir sınır tahminidir; GUM’daki birleşik standart belirsizlik u_c’ye ancak her sınır dağılımına göre (düzgünde √3 ile) bölünerek geçilir.' },
  { p: 'Belirsizliğin dağılımı da önemlidir. Bu deneydeki gibi ±%5’lik iki bağımsız direncin oluşturduğu k = 0,5 bölücüde Δk/k ≈ 0,5·(ε₂ − ε₁) olur; iki düzgün sapmanın farkı **üçgen** dağılır. Çok sayıda bağımsız kaynağın toplamı ise merkezi limit teoremi gereği normale yaklaşır: RSS ile k = 2 kullanmanın makul olması buradan gelir. Doğrusal yaklaşımdan şüphe edilen durumlarda (büyük sapmalar, eğriliği belirgin f) **Monte Carlo** yöntemi kullanılır: girdiler varsayılan dağılımlarından binlerce kez çekilir, sonuç her seferinde tam formülle hesaplanır ve çıkışın dağılımına doğrudan bakılır.' },
  { fig: triFig, caption: `±%5’lik iki bağımsız dirençli k = 0,5 bölücüde çıkışın dağılımı: üçgen, σ = 5/√6 ≈ %${fmt(TRI_S, 2)}. Aynı σ’lı normal eğri ona çok yakındır; ±2σ aralığı üçgen dağılımın ≈ %${fmt(100 * (1 - (1 - (2 * TRI_S) / 5) ** 2), 1)}’sını kapsar.` },
  {
    example: {
      title: 'Örnek 4: GUM bütçesi ve Monte Carlo denetimi',
      q: '12 V’luk bir referans kaynağın kalibrasyon sertifikası U = 0,02 V (k = 2) diyor. Kaynağa R1 = 22 kΩ, R2 = 10 kΩ’luk (ikisi de ±%1, birbirinden bağımsız) bir bölücü bağlandı. Çıkışın birleşik standart belirsizliğini ve %95 genişletilmiş belirsizliğini GUM yöntemiyle bul, sonucu Monte Carlo ile denetle. İki direnç aynı dizi paketinden olsaydı ve tamamen birlikte sapsaydı ne değişirdi?',
      given: ['V_s = 12 V, U = 0,02 V (k = 2)', 'R1 = 22 kΩ, R2 = 10 kΩ, ±%1 (düzgün)'],
      steps: [
        `k = 10/32 = ${fmt(GU_K, 4)} → V_ç = ${fmt(GU_V, 4)} V.`,
        `Kaynak (normal): u/V = (0,02/2)/12 = %${fmt(100 * GU_UVS, 4)}.`,
        `Dirençler (düzgün): u_R = %1/√3 = %${fmt(100 * GU_UR, 3)}; bağıl duyarlılıklar ±(1 − k) = ±${fmt(GU_C, 4)}.`,
        `u_c/V = √(${fmt(100 * GU_UVS, 4)}² + 2·(${fmt(GU_C, 4)} · ${fmt(100 * GU_UR, 3)})²) % ≈ %${fmt(100 * GU_UREL, 3)} → u_c ≈ ${fmt(GU_U * 1000, 1)} mV; U = 2·u_c ≈ ${fmt(2 * GU_U * 1000, 0)} mV.`,
        `Monte Carlo (40 000 deneme, tam bölücü formülü): çıkışın standart sapması ≈ ${fmt(GU_MC * 1000, 1)} mV; doğrusal GUM sonucuyla uyumlu.`,
        `r = +1 olsaydı direnç terimleri birbirini götürürdü: u_c ≈ ${fmt(GU_V * GU_UVS * 1000, 1)} mV (yalnız kaynak).`,
      ],
      result: `V_ç = ${fmt(GU_V, 3)} V ± ${fmt(2 * GU_U, 3)} V (k = 2, ≈ %95). Bütçenin baskın kalemi dirençlerdir; birlikte sapan (izlemeli) dirençlerle kaynak baskın hale gelir ve belirsizlik yaklaşık ${fmt(GU_UREL / GU_UVS, 0)} kat küçülür.`,
      verify: [GU_MC, GU_U, 0.03],
    },
  },
  { box: 'design', title: 'Şönt ile akım ölçümünün belirsizlik bütçesi', text: 'Bir güneş paneli izleme kartı 0–10 A akımı 10 mΩ’luk bir şönt, kazancı 33 olan bir yükselteç ve 12 bitlik, 3,3 V referanslı bir ADC ile ölçecek. İster: tüm aralıkta genişletilmiş belirsizlik (k = 2) ≤ tam skalanın %1’i; ortam −10…+60 °C. Veriler: şönt ±%0,5 ve 75 ppm/°C; yükselteç kazancı ±%0,3, kayma (offset) gerilimi ±200 µV; ADC referansı ±%0,2; ADC’nin ±½ LSB kuantalama hatası. Bir bütçe tablosu kur (kaynak, dağılım, u, duyarlılık, katkı), baskın kalemi bul ve onu iyileştirmenin en ucuz yolunu öner. İpucu: kayma gerilimi küçük akımlarda baskındır ve sıfır akımda ölçülüp çıkarılabilir (sistematik); şönt için 25 °C’den en büyük sıcaklık farkını al.' },
  { box: 'read', text: 'JCGM 100:2008, *Evaluation of measurement data — Guide to the expression of uncertainty in measurement* (GUM): A ve B türü değerlendirme, birleşik ve genişletilmiş belirsizlik, korelasyon. Taylor, *An Introduction to Error Analysis*: hata yayılımı, standart sapma ve ortalamanın standart sapması. Bentley, *Principles of Measurement Systems*: ölçme sistemlerinde hata ve belirsizlik bütçesi.' },
];

// 22.4 derinleşme: bant genişliği–yükselme süresi, prob kompanzasyonu
const PRB = { R1: 9e6, R2: 1e6, C2: 100e-12 };

const PRB_C1 = (PRB.R2 * PRB.C2) / PRB.R1;

const PRB_CIN = (PRB_C1 * PRB.C2) / (PRB_C1 + PRB.C2);

const prbStep = (c1, t) => {
  // R1‖C1 ile R2‖C2 bölücüsünün birim adım cevabı, ×10 ile 1’e normalize
  const a = c1 / (c1 + PRB.C2);
  const b = PRB.R2 / (PRB.R1 + PRB.R2);
  const tau = par(PRB.R1, PRB.R2) * (c1 + PRB.C2);
  return 10 * (b + (a - b) * Math.exp(-t / tau));
};

const prbFig = plot({
  series: [
    { pts: Array.from({ length: 121 }, (_, i) => [i * 5, prbStep(PRB_C1, i * 5e-6)]), label: 'doğru: C1 = R2C2/R1' },
    { pts: Array.from({ length: 121 }, (_, i) => [i * 5, prbStep(0.8 * PRB_C1, i * 5e-6)]), label: 'eksik: 0,8·C1' },
    { pts: Array.from({ length: 121 }, (_, i) => [i * 5, prbStep(1.2 * PRB_C1, i * 5e-6)]), label: 'aşırı: 1,2·C1' },
  ],
  x0: 0,
  x1: 600,
  y0: 0.7,
  y1: 1.25,
  xlabel: 't (µs)',
  ylabel: 'ekranda ×10 · v_osk (birim adım)',
  hlines: [{ y: 1, label: '' }],
});

const BW_ERR = 100 * (1 - 1 / Math.hypot(1, 0.5)); // 100 MHz osiloskop, 50 MHz sinüs

const RTK = Math.sqrt(1.03 ** 2 - 1); // %3 yükselme süresi hatası için t_sis / t_x sınırı

const BW_ROWS = [20e6, 100e6, 200e6, 500e6, 1e9].map((b) => [b >= 1e9 ? `${fmt(b / 1e9, 0)} GHz` : `${fmt(b / 1e6, 0)} MHz`, `${fmt((0.35 / b) * 1e9, 2)} ns`, `${fmt(((0.35 / b) * 1e9) / RTK, 1)} ns`, `${fmt(b / 4e6, 0)} MHz`]);

const RT = { meas: 5e-9, scope: 100e6, probe: 250e6 };

const RT_S = 0.35 / RT.scope;

const RT_P = 0.35 / RT.probe;

const RT_X = Math.sqrt(RT.meas ** 2 - RT_S ** 2 - RT_P ** 2);

const RT_BW = 0.35 / (RTK * RT_X);

const DEEP_OSILOSKOP = [
  { h: 'Derinleşme: bant genişliği ve yükselme süresi' },
  { p: 'Gerçek osiloskobun dikey yükselteci bir alçak geçiren süzgeçtir. **Bant genişliği** (BW), sinüs genliğinin −3 dB’ye (%70,7) düştüğü frekanstır: tam BW frekansındaki bir sinüs ekranda ≈ %29 küçük görünür. Yükselteç tek kutuplu bir süzgeç gibi modellenirse (H = 1/(1 + jf/BW)) zaman bölgesindeki karşılığı da türetilir:' },
  {
    steps: [
      'Tek kutuplu sistemin birim adım cevabı 1 − e^(−t/τ), τ = 1/(2π·BW).',
      '%10’a ulaşma anı t₁ = τ·ln(1/0,9), %90’a ulaşma anı t₂ = τ·ln 10.',
      'Yükselme süresi t_r = t₂ − t₁ = τ·ln 9 ≈ 2,197·τ = 2,197/(2π·BW) ≈ 0,35/BW.',
      'Birbirini yüklemeyen kademeler zincirinde (sinyal kaynağı, prob, osiloskop) yükselme süreleri yaklaşık karesel toplanır: t_ölç ≈ √(t_x² + t_prob² + t_osk²).',
    ],
  },
  { formula: 't_r ≈ 0,35 / BW        t_ölç ≈ √( t_x² + t_prob² + t_osk² )        |H(f)| = 1 / √(1 + (f/BW)²)', where: 'Tek kutuplu yükselteç modeli. Pratik kurallar: sinüs genliğini %3 içinde ölçmek için BW ≥ 4·f; yükselme süresini %3 içinde ölçmek için sistemin yükselme süresi sinyalinkinin ≈ 1/4’ünden küçük olmalı.' },
  { table: { head: ['Osiloskop + prob BW', 'Kendi t_r’si', '%3 hatayla ölçülebilen en kısa t_r', '%3 genlik hatasıyla en yüksek sinüs'], rows: BW_ROWS } },
  { p: `Örneğin 100 MHz’lik bir osiloskop 50 MHz’lik sinüsü ≈ %${fmt(BW_ERR, 0)} küçük gösterir. Bu simülatörde osiloskobun bant genişliği sınırı **modellenmez**; ekran yalnız simülasyon adımlarıyla örneklenir.` },
  { h: 'Derinleşme: ×10 probun kompanzasyonu ve sayısal osiloskop' },
  { p: '×10 prob, ucundaki R1 = 9 MΩ ile osiloskobun R2 = 1 MΩ girişinden oluşan bir bölücüdür. Osiloskop girişine kablo ve giriş kapasitesinden oluşan bir C2 paralel gelir; yalnız dirençli bir bölücü yüksek frekansta bu yüzden alçak geçirene dönüşürdü. Çözüm R1’e paralel, ayarlı bir C1 koymaktır:' },
  {
    steps: [
      'Kol empedansları: Z₁ = R1/(1 + jωR1C1), Z₂ = R2/(1 + jωR2C2).',
      'H = Z₂/(Z₁ + Z₂). R1C1 = R2C2 = τ seçilirse her iki paydada da (1 + jωτ) çıkar ve sadeleşir.',
      'Sonuç H = R2/(R1 + R2) = 1/10: oran **frekanstan bağımsız** olur. Bu koşula prob kompanzasyonu denir.',
      `C2 = 100 pF için C1 = R2·C2/R1 ≈ ${fmt(PRB_C1 * 1e12, 1)} pF. Prob ucundan görülen kapasite C1 ile C2’nin serisidir: ≈ ${fmt(PRB_CIN * 1e12, 0)} pF, yani doğrudan bağlantıdaki 100 pF’ın yaklaşık onda biri.`,
    ],
  },
  { fig: prbFig, caption: 'Kompanze edilmiş, eksik ve aşırı kompanze ×10 probun birim adım cevabı (C2 = 100 pF). Kenarın hemen ardındaki değer C1/(C1 + C2) ile, son değer R2/(R1 + R2) ile belirlenir; aradaki geçiş (R1 ‖ R2)(C1 + C2) ≈ 0,1 ms zaman sabitiyle olur. Prob bu yüzden osiloskobun 1 kHz’lik kalibrasyon kare dalgasına bağlanıp vidası düz tepe görülene dek ayarlanır.' },
  { p: 'Sayısal osiloskop ayrıca bir ADC’dir. Örnekleme hızı f_s, sinyalin en yüksek anlamlı frekansının birkaç katı olmalıdır (23.5). Kayıt uzunluğu sabitse zaman tabanı büyüdükçe f_s düşer: f_s = kayıt uzunluğu / (10 · zaman/bölme). Birçok osiloskobun dikey çözünürlüğü 8 bittir: 8 dikey bölmeye 256 seviye, yani bir seviye bölmenin 1/32’si kadardır. Küçük bir sinyali büyük V/bölmede ölçmek bu yüzden kuantalama hatasını da büyütür.' },
  {
    example: {
      title: 'Örnek 4: Ekrandaki yükselme süresinden gerçeğe',
      q: 'Bant genişliği 100 MHz olan bir osiloskop ve 250 MHz’lik bir probla bir saat sinyalinin %10–90 yükselme süresi 5,0 ns ölçüldü. (a) Osiloskobun ve probun kendi yükselme süreleri nedir? (b) Sinyalin gerçek yükselme süresi kaçtır, okuma yüzde kaç şaşmıştır? (c) Bu sinyali %3 hatayla ölçmek için sistemin (prob + osiloskop) bant genişliği en az ne olmalıdır?',
      given: ['BW_osk = 100 MHz', 'BW_prob = 250 MHz', 't_ölç = 5,0 ns'],
      steps: [
        `t_osk = 0,35/100 MHz = ${fmt(RT_S * 1e9, 2)} ns; t_prob = 0,35/250 MHz = ${fmt(RT_P * 1e9, 2)} ns.`,
        `t_x = √(5,0² − ${fmt(RT_S * 1e9, 2)}² − ${fmt(RT_P * 1e9, 2)}²) ≈ ${fmt(RT_X * 1e9, 2)} ns. Okuma ≈ %${fmt(100 * (RT.meas / RT_X - 1), 0)} fazla.`,
        `%3 sınırı: √(t_x² + t_sis²) ≤ 1,03·t_x → t_sis ≤ √(1,03² − 1)·t_x ≈ ${fmt(RTK, 3)} · ${fmt(RT_X * 1e9, 2)} ≈ ${fmt(RTK * RT_X * 1e9, 2)} ns.`,
        `BW_sis ≥ 0,35 / ${fmt(RTK * RT_X * 1e9, 2)} ns ≈ ${fmt(RT_BW / 1e6, 0)} MHz.`,
      ],
      result: `Gerçek yükselme süresi ≈ ${fmt(RT_X * 1e9, 1)} ns; 100 MHz’lik sistem onu ≈ %${fmt(100 * (RT.meas / RT_X - 1), 0)} uzun gösterdi. %3 doğruluk için ≈ ${fmt(RT_BW / 1e6, 0)} MHz’lik, pratikte 500 MHz sınıfı bir osiloskop ve prob gerekir.`,
      verify: [Math.hypot(RT_X, RT_S, RT_P), RT.meas, 1e-9],
    },
  },
  { box: 'design', title: 'Güç katında ölçüm düzeni', text: 'Bir motor sürücüsünde MOSFET kapı gerilimini (0–12 V, yükselme süresi ≈ 20 ns, sürücü direnci ≈ 10 Ω) ve aynı anda yüksek taraftaki anahtarlama düğümünü (0–48 V, toprağa göre yüzer) ölçmen gerekiyor. Elinde 200 MHz’lik, kanal toprakları ortak bir osiloskop, ×10 pasif problar (10 MΩ ‖ ≈ 12 pF) ve bir diferansiyel prob var. Hangi ölçüm için hangi probu seçersin? Yükselme süresi hatası ve probun kapasitif yüklemesi kabul edilebilir mi? Uzun toprak klipsi neden çınlama (ringing) yapar ve nasıl kısaltılır? İpucu: 20 ns’lik kenarın eşdeğer bant genişliği ≈ 0,35/20 ns; 12 pF ile 10 Ω’un zaman sabitini kenarla karşılaştır; birkaç on nH’lik toprak kablosu prob kapasitesiyle seri bir LC rezonansı kurar.' },
  { box: 'read', text: 'Helfrick–Cooper, *Modern Electronic Instrumentation and Measurement Techniques*: osiloskoplar, problar ve bant genişliği. Horowitz–Hill, *The Art of Electronics*: osiloskop probları, kompanzasyon ve ölçmede topraklama. Oppenheim–Willsky, *Signals and Systems*: birinci derece sistemlerin adım ve frekans cevabı (t_r–BW bağıntısının kökeni).' },
];

// 22.5 derinleşme: parametre takımları, ABCD, kaskat
const cx = (re, im = 0) => [re, im];

const cadd = (a, b) => [a[0] + b[0], a[1] + b[1]];

const cmul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];

const cinv = (a) => { const d = a[0] ** 2 + a[1] ** 2; return [a[0] / d, -a[1] / d]; };

const cabs = (a) => Math.hypot(a[0], a[1]);

/** 2×2 karmaşık matris çarpımı */
const mmul = (P, Q) => [0, 1].map((i) => [0, 1].map((j) => cadd(cmul(P[i][0], Q[0][j]), cmul(P[i][1], Q[1][j]))));

/** Seri R, paralel C’den oluşan RC L-kesiminin ABCD matrisi */
const rcT = (R, Cap, f) => mmul([[cx(1), cx(R)], [cx(0), cx(1)]], [[cx(1), cx(0)], [cx(0, 2 * Math.PI * f * Cap), cx(1)]]);

const CAS = { R: 10e3, C: 10e-9 };

const CAS_FC = 1 / (2 * Math.PI * CAS.R * CAS.C);

const casH = (f) => cabs(cinv(mmul(rcT(CAS.R, CAS.C, f), rcT(CAS.R, CAS.C, f))[0][0])); // yüksüz: |V₂/V₁| = 1/|A|

const CAS_H1 = casH(CAS_FC);

const CAS_DB = dB(CAS_H1);

const CAS_U3 = Math.sqrt((Math.sqrt(53) - 7) / 2);

const CAS_UB = Math.sqrt(Math.SQRT2 - 1);

const casFig = plot({
  series: [
    { pts: Array.from({ length: 121 }, (_, i) => { const lu = -2 + i / 30; return [lu, dB(1 / Math.hypot(1, 10 ** lu))]; }), label: 'tek kesim' },
    { pts: Array.from({ length: 121 }, (_, i) => { const lu = -2 + i / 30; return [lu, dB(1 / (1 + 10 ** (2 * lu)))]; }), label: 'iki kesim, tamponlu', dash: true },
    { pts: Array.from({ length: 121 }, (_, i) => { const lu = -2 + i / 30; return [lu, dB(casH(CAS_FC * 10 ** lu))]; }), label: 'iki kesim, doğrudan' },
  ],
  x0: -2,
  x1: 2,
  y0: -60,
  y1: 3,
  xlabel: 'log₁₀ (f / f_c)',
  ylabel: 'kazanç (dB)',
  hlines: [{ y: -3, label: '−3 dB' }],
  ticksY: [-60, -40, -20, 0],
});

const DEEP_IKIKAPILI = [
  { h: 'Derinleşme: parametre takımları ve ABCD matrisi' },
  { p: 'z parametreleri tek seçenek değildir. Aynı dört büyüklük (V₁, I₁, V₂, I₂) arasında her zaman iki doğrusal denklem kurulur; hangi ikisinin bağımsız değişken seçildiği, hangi ölçme koşulunun kolay olduğuna ve kutuların nasıl bağlandığına göre değişir.' },
  { table: { head: ['Takım', 'Tanım', 'Ölçme koşulu', 'Nerede işe yarar?'], rows: [['z (empedans)', 'V = Z·I', 'Kapılar açık devre (I = 0)', 'Seri bağlanan iki kapılılarda Z’ler toplanır'], ['y (admitans)', 'I = Y·V', 'Kapılar kısa devre (V = 0)', 'Paralel bağlananlarda Y’ler toplanır'], ['h (hibrit)', 'V₁ = h₁₁I₁ + h₁₂V₂,  I₂ = h₂₁I₁ + h₂₂V₂', 'Girişte açık, çıkışta kısa devre', 'BJT küçük sinyal modeli (h_fe = h₂₁)'], ['ABCD (iletim)', 'V₁ = A·V₂ + B·I₂′,  I₁ = C·V₂ + D·I₂′', 'I₂′: çıkıştan yüke akan akım', 'Kaskat bağlantıda matrisler çarpılır']] } },
  { p: '**Kaskat** (art arda) bağlantıda birinci kutunun çıkış gerilimi ve akımı ikincinin giriş gerilimi ve akımıdır. ABCD takımında çıkış akımı I₂′ yüke doğru (dışarı) tanımlandığından bu süreklilik doğrudan matris çarpımına dönüşür: [V₁; I₁] = T₁·T₂·[V₃; I₃′]. Temel yapı taşları:' },
  { formula: 'Seri Z:  T = [[1, Z], [0, 1]]        Paralel Y:  T = [[1, 0], [Y, 1]]\nRC L-kesimi:  T = [[1, R], [0, 1]] · [[1, 0], [jωC, 1]] = [[1 + jωRC, R], [jωC, 1]]', where: 'Z_L ile sonlanan kutuda V₂/V₁ = Z_L/(A·Z_L + B), giriş empedansı Z_in = (A·Z_L + B)/(C·Z_L + D). Pasif, karşılıklı (reciprocal) her devrede AD − BC = 1’dir.' },
  {
    steps: [
      'Yüksüz (Z_L → ∞): V₂/V₁ = 1/A = 1/(1 + jωRC). 22.5’teki sonuçla aynı.',
      'R_L yüklü: V₂/V₁ = 1/(A + B/R_L) = 1/(1 + R/R_L + jωRC).',
      'Pay ve paydayı R_L/(R + R_L) ile düzenle: V₂/V₁ = [R_L/(R + R_L)] / (1 + jωC·(R ‖ R_L)). Uyarı kutusundaki Thevenin sonucu matris yoluyla da çıktı.',
    ],
  },
  { h: 'Derinleşme: yükleme yüzünden H’ler çarpılmaz' },
  { p: 'İki özdeş RC kesimi doğrudan art arda bağlanırsa toplam kazanç H₁·H₂ olmaz: ikinci kesimin girişi (R + 1/jωC) birinci kesimin çıkışını yükler. Matris çarpımı tam sonucu verir:' },
  { formula: 'T² = [[1 + jωτ, R], [jωC, 1]]²  →  A_top = (1 + jωτ)² + R·jωC = 1 + 3jωτ − (ωτ)²\nH = 1 / A_top = 1 / (1 − u² + 3j·u),      u = ωτ = f / f_c', where: 'Araya ideal bir gerilim izleyici (tampon) konmuş zincirde ise H = 1/(1 + ju)². Paydanın orta katsayısı 2 yerine 3 olur: kutuplar birbirinden ayrılır, köşe aşağı kayar.' },
  { p: `Doğrudan bağlı zincirin −3 dB frekansı (1 − u²)² + 9u² = 2 denkleminden u² = (√53 − 7)/2 → u ≈ ${fmt(CAS_U3, 3)} çıkar; tamponlu zincirde u = √(√2 − 1) ≈ ${fmt(CAS_UB, 3)}’tür. Aynı elemanlarla pasif zincir belirgin biçimde daha dar bantlıdır. Bunu önlemenin iki yolu vardır: ikinci kesimin empedansını büyütmek (ör. R₂ = 10·R₁, C₂ = C₁/10: aynı τ ile yükleme on kat azalır) ya da araya bir tampon (op-amp izleyici) koymak.` },
  { fig: casFig, caption: 'Tek RC kesimi, araya tampon konmuş iki kesim ve doğrudan bağlı iki kesim. Yüksek frekansta iki kesimli eğrilerin ikisi de −40 dB/dekad iner; köşe bölgesinde doğrudan bağlı zincir yükleme yüzünden ≈ 3,5 dB daha düşüktür.' },
  {
    example: {
      title: 'Örnek 4: İki RC kesiminin kaskatı (ABCD ile)',
      q: 'R = 10 kΩ ve C = 10 nF’lik iki özdeş RC alçak geçiren kesim doğrudan art arda bağlanıyor, çıkış yüksüz. (a) Tek kesimin f_c’si nedir? (b) ABCD matrislerini çarparak f = f_c’deki kazancı dB olarak bul ve “her kesim −3 dB, toplam −6 dB” tahminiyle karşılaştır. (c) Zincirin −3 dB frekansı nedir; araya tampon konsaydı ne olurdu?',
      given: ['R = 10 kΩ', 'C = 10 nF', 'iki kesim, çıkış yüksüz'],
      steps: [
        `f_c = 1/(2π · 10⁴ · 10⁻⁸) ≈ ${fmt(CAS_FC, 1)} Hz; bu frekansta ωτ = 1.`,
        'Tek kesim: T = [[1 + j, 10⁴ Ω], [j·10⁻⁴ S, 1]]. T²’nin A elemanı: (1 + j)² + 10⁴ · j·10⁻⁴ = 2j + j = 3j.',
        `H = 1/(3j) → |H| = 1/3 → ${sfmt(CAS_DB, 2)} dB, faz −90°. “−6 dB” tahmininden ≈ ${fmt(-6.0206 - CAS_DB, 1)} dB daha düşük.`,
        `−3 dB noktası: u ≈ ${fmt(CAS_U3, 3)} → f ≈ ${fmt(CAS_U3 * CAS_FC, 0)} Hz. Tamponlu zincirde u ≈ ${fmt(CAS_UB, 3)} → f ≈ ${fmt(CAS_UB * CAS_FC, 0)} Hz.`,
      ],
      result: `f_c ≈ ${fmt(CAS_FC / 1000, 2)} kHz’de kazanç ≈ ${sfmt(CAS_DB, 1)} dB; zincirin köşesi ≈ ${fmt(CAS_U3 * CAS_FC, 0)} Hz. Kazançlar dB’de ancak kesimler birbirini yüklemiyorsa toplanır.`,
      verify: [CAS_H1, 1 / 3, 1e-9],
    },
  },
  { box: 'design', title: 'ADC önünde pasif örtüşme önleyici süzgeç', text: 'Bir 12 bitlik ADC’nin önüne, 10 kHz örnekleme için örtüşme önleyici süzgeç gerekiyor. İsterler: 0–500 Hz bandında kazanç kaybı ≤ 1 dB; 5 kHz’de zayıflatma ≥ 20 dB. Kısıtlar: yalnız R ve C; süzgeci süren kaynağın çıkış direnci 1 kΩ; ADC girişi ortalama 10 kΩ’luk bir yük gibi davranıyor. Tek kesim yeter mi? İki kesimde empedans ölçeklemesi (ikinci kesimi 10 kat yüksek empedanslı yapmak) yükü ve kaynağı nasıl etkiler? İpucu: kaynak direncini zincirin önüne seri bir Z, ADC girişini sonlandırma Z_L olarak koy; tüm zinciri tek bir T matrisine indirip |V₂/V_s|’yi frekansa karşı tablola. Hedeflere pasif devreyle ulaşılamıyorsa op-amp’lı ikinci derece bir süzgece (ör. Sallen–Key) geçmenin gerekçesini yaz.' },
  { box: 'read', text: 'Hayt–Kemmerly–Durbin, *Engineering Circuit Analysis*: iki kapılı devreler; y, z, h ve t (ABCD) parametreleri. Nilsson–Riedel, *Electric Circuits*: two-port circuits, sonlandırılmış iki kapılının analizi ve kaskat bağlantı. Alexander–Sadiku, *Fundamentals of Electric Circuits*: two-port networks, parametreler arası dönüşüm tabloları ve bağlantı biçimleri.' },
];

export const THEORY = {
  'l22-yukleme': [
      { h: 'Neden önemli?' },
      { p: 'Bir arkadaşın, pil gerilimini mikrodenetleyiciye okutmak için iki adet 1 MΩ’luk dirençle bölücü kurmuş. Kâğıtta çıkış 6 V olmalı; multimetre 5,71 V gösteriyor. Kaynak da dirençler de sağlam. Eksik olan, ölçü aletinin de devreye bağlanan bir direnç olduğunu hesaba katmaktır.' },
      { box: 'life', text: 'Lastik basıncını ölçerken manometreyi sibobun üzerine bastırdığında bir miktar hava kaçar; okuduğun değer, ölçmeden önceki basınçtan biraz düşüktür. Elektrikte voltmetre devreden akım çeker, ampermetre devreye direnç ekler. Benzetmenin bozulduğu yer: kaçan hava geri gelmez, aleti sökünce devre ise eski hâline döner.' },
      { h: 'İdeal alet yoktur' },
      { p: 'İdeal voltmetre hiç akım çekmez (R_m = ∞), ideal ampermetrenin üzerinde hiç gerilim düşmez (R_A = 0). Gerçek aletler bu sınırlara yalnızca yaklaşır. Bu simülatörde **voltmetre ve multimetrenin gerilim kademeleri (V⎓ ve V∿) 10 MΩ**, **osiloskop kanalları ×1 probla 1 MΩ, ×10 probla 10 MΩ**, **ampermetre 0,01 Ω** olarak modellenmiştir. Multimetrenin üç jakı vardır: siyah prob her zaman **COM**’dadır; kırmızı prob gerilim, direnç ve küçük akım için **VΩmA** jakına (0,1 Ω şönt, 400 mA sigorta), büyük akım için **10A** jakına (0,01 Ω şönt, 10 A sigorta) takılır. **Şönt**, akımı üzerinde düşürdüğü küçük gerilimden ölçmeye yarayan bilinen değerli dirençtir.' },
      { fig: jackFig, caption: 'Simülatördeki multimetrenin jakları ve iç değerleri. Gerçek el multimetrelerinde şönt değerleri modele göre değişir; kılavuzda “burden voltage” (yük gerilimi, örneğin mV/mA) olarak verilir.' },
      { h: 'Voltmetre: paralel yük' },
      { p: 'Voltmetre ölçtüğü iki düğüm arasına R_m direnci bağlar. Hatayı bulmak için devreyi iki uçtan görülen **Thevenin eşdeğerine** indiririz: V_th, uçlar boştayken (alet yokken) aradaki gerilim; R_th, kaynaklar söndürülünce (gerilim kaynağı kısa devre) uçlardan görülen dirençtir.' },
      {
        steps: [
          'Ölçülen iki ucun gerisindeki devreyi V_th ve ona seri R_th ile değiştir. Bölücüde V_th = V_s · R2 / (R1 + R2), R_th = R1 ‖ R2.',
          'Voltmetreyi bağla: R_th ile R_m seri bir döngü oluşturur, I = V_th / (R_th + R_m) akar.',
          'Alet yalnızca kendi uçlarındaki gerilimi gösterir: V_okunan = I · R_m = V_th · R_m / (R_th + R_m).',
          'Bağıl hata = (V_okunan − V_th) / V_th = R_m / (R_th + R_m) − 1 = −R_th / (R_th + R_m).',
          'R_th ≪ R_m ise hata ≈ −R_th / R_m: oran 1/100 olduğunda hata yaklaşık %1’dir.',
        ],
      },
      { fig: loadFig, caption: 'Gerilim bölücüyü ölçen voltmetre: R_m, R2’ye paralel gelir ve çıkışı aşağı çeker.' },
      { formula: 'V_okunan = V_th · R_m / (R_th + R_m)      bağıl hata = −R_th / (R_th + R_m)', where: 'R_th: ölçülen iki uç arasından görülen eşdeğer direnç (bölücüde R1 ‖ R2). Hata her zaman negatiftir: alet eksik okur.' },
      { fig: plot({ series: [{ fn: (u) => (100 * 10 ** u) / (1 + 10 ** u), label: 'eksik okuma (%)' }], x0: -3, x1: 1, y0: 0, y1: 100, xlabel: 'log₁₀ (R_th / R_m)', ylabel: 'hata (%)', marks: [{ x: Math.log10(0.05), y: 100 * (0.05 / 1.05), label: 'bu deney: %4,8' }], vlines: [{ x: -2, label: '%1 kuralı' }] }), caption: 'Yükleme hatası yalnızca R_th / R_m oranına bağlıdır. R_m ≥ 100 · R_th ise hata %1’in altındadır.' },
      { h: 'Ampermetre: seri direnç' },
      { p: 'Ampermetre ölçülen kolu keser ve araya kendi şöntünü sokar. Aynı Thevenin bakışıyla: kolun geri kalanı V_th ve R_th ise alet yokken I = V_th / R_th akardı, alet takılınca payda R_A kadar büyür. Şöntün üzerinde düşen I · R_A gerilimi yükten eksilir.' },
      { fig: ammFig, caption: 'Akım ölçümü: şönt yüke seri girer. Kolun toplam direnci R_yük + R_A + kablolar olur.' },
      { formula: 'I_okunan = V_th / (R_th + R_A)      bağıl hata = −R_A / (R_th + R_A)', where: 'R_A: ampermetrenin şönt (iç) direnci; R_th: aletin takıldığı kolun geri kalan toplam direnci. Düşük dirençli, düşük gerilimli devrelerde önemlidir.' },
      { table: { head: ['Alet', 'İdeal', 'Bu simülatörde', 'Hata ne zaman büyür?'], rows: [['Voltmetre / multimetre (V)', 'R_m = ∞', '10 MΩ', 'Yüksek empedanslı düğüm (MΩ mertebesi)'], ['Osiloskop kanalı, ×1 prob', 'R_m = ∞', '1 MΩ', '100 kΩ üstü kaynak direnci'], ['Osiloskop kanalı, ×10 prob', 'R_m = ∞', '10 MΩ', 'Voltmetreyle aynı'], ['Ampermetre', 'R_A = 0', '0,01 Ω', 'Pratikte ihmal edilir'], ['Multimetre (A), VΩmA jakı', 'R_A = 0', '0,1 Ω (en çok 400 mA)', 'Birkaç Ω’luk yük, düşük gerilim'], ['Multimetre (A), 10A jakı', 'R_A = 0', '0,01 Ω (en çok 10 A)', '1 Ω altı yük']] } },
      { box: 'tip', text: 'Gerçek osiloskop probunda dirençle birlikte ≈ 10–100 pF giriş kapasitesi de vardır; yüksek frekansta asıl yüklemeyi o yapar ve ×10 prob bu yüzden kullanılır. Bu simülatörde giriş kapasitesi **modellenmez**; osiloskobun ayarlarından kanal probu **×10** seçilirse giriş direnci 1 MΩ’dan 10 MΩ’a çıkar.' },
      { h: 'Çözümlü örnekler' },
      {
        example: {
          title: 'Örnek 1: Düşük empedanslı bölücü',
          q: '10 V kaynağa iki adet 100 kΩ dirençle bölücü kuruldu. Çıkışı 10 MΩ’luk voltmetreyle ölçersen ne okursun, hata yüzde kaçtır?',
          given: ['V_s = 10 V', 'R1 = R2 = 100 kΩ', 'R_m = 10 MΩ'],
          steps: ['Thevenin: V_th = 10 · 100 / 200 = 5 V, R_th = 100 k ‖ 100 k = 50 kΩ.', `V_okunan = 5 · 10 000 / (50 + 10 000) ≈ ${fmt(E11_V, 4)} V.`, `Hata = 50 / 10 050 ≈ %${fmt(E11_ERR, 2)}.`],
          result: `Voltmetre ≈ ${fmt(E11_V, 3)} V okur; eksik okuma yaklaşık %${fmt(E11_ERR, 1)}. R_th / R_m = 1/200 olduğu için %1 kuralının içindesin.`,
          verify: [E11_V, 5 * (1 - E11_ERR / 100), 1e-9],
        },
      },
      {
        example: {
          title: 'Örnek 2: Osiloskop probunu seçmek ve sonucu düzeltmek',
          q: 'Bir algılayıcının çıkışı V_th = 2 V, R_th = 200 kΩ. Osiloskopla ×1 ve ×10 probla ne okunur? ×1 okumasından gerçek değeri nasıl geri hesaplarsın?',
          given: ['V_th = 2 V', 'R_th = 200 kΩ', '×1: 1 MΩ, ×10: 10 MΩ'],
          steps: [`×1: V = 2 · 1 / (0,2 + 1) ≈ ${fmt(E12_V1, 3)} V, hata ≈ −%${fmt(100 * (1 - E12_V1 / 2), 1)}.`, `×10: V = 2 · 10 / (0,2 + 10) ≈ ${fmt(E12_V10, 3)} V, hata ≈ −%${fmt(100 * (1 - E12_V10 / 2), 1)}.`, 'Yükleme sistematik olduğu için tersine çevrilebilir: V_th = V_okunan · (R_th + R_m) / R_m.', `${fmt(E12_V1, 3)} · 1,2 / 1 = ${fmt(E12_FIX, 3)} V.`],
          result: `×10 prob hatayı ${fmt((1 - E12_V1 / 2) / (1 - E12_V10 / 2), 1)} kat küçültür. R_th biliniyorsa ×1 okuması bile hesapla düzeltilir.`,
          verify: [E12_FIX, 2, 1e-9],
        },
      },
      {
        example: {
          title: 'Örnek 3: Uygulamadaki pil devresi, 3 Ω yükle',
          q: 'Uygulamadaki 1,5 V pil (iç direnci 0) ve multimetre devresinde yükü 3 Ω yaparsan, kırmızı prob VΩmA jakında ve 10A jakında iken ne olur? Simülasyondaki üç kablonun her biri 1 mΩ’dur.',
          given: ['V = 1,5 V', 'R_yük = 3 Ω', 'VΩmA: 0,1 Ω / 400 mA', '10A: 0,01 Ω', 'kablolar: 3 × 1 mΩ'],
          steps: [`Alet yokken I = 1,5 / 3 = 0,5 A. Bu değer 400 mA’dan büyük: jak seçimi baştan belli.`, `VΩmA jakı: I = 1,5 / (3 + 0,1 + 0,003) ≈ ${fmt(E13_IMA, 3)} A > 0,4 A → sigorta atar, ekranda FUSE yazar.`, `10A jakı: I = 1,5 / (3 + 0,01 + 0,003) ≈ ${fmt(E13_I10, 4)} A.`, `Araya girme hatası (kablolar dahil) ≈ %${fmt(E13_ERR, 2)}; şöntte ≈ ${fmt(E13_I10 * MM_SHUNT_10A * 1000, 1)} mV düşer.`],
          result: `Doğru jak 10A’dır; alet ≈ ${fmt(E13_I10, 3)} A gösterir. Yük küçüldükçe aynı şönt daha büyük yüzde hata yapar.`,
          verify: [E13_I10, 0.4978, 0.001],
        },
      },
      { h: 'Sık yapılan hatalar ve gerçek dünya' },
      { box: 'mistake', text: 'Hatayı aletin “hassasiyetine” bağlamak. Yükleme **sistematik** bir hatadır: aleti ne kadar pahalı alırsan al, R_th / R_m oranı aynıysa aynı yüzdeyle eksik okursun; ama hesaplanıp düzeltilebilir.' },
      { box: 'warn', text: 'Akım ölçerken **jak seçimi** önemlidir: 400 mA’dan büyük akım VΩmA jakından geçirilirse sigorta atar ve ekranda FUSE yazar. Büyük akımda kırmızı prob **10A** jakına takılır. Ölçüm bitince probu VΩmA jakına geri al: 10A jakı her kademede COM’a neredeyse kısa devredir; orada unutulan probla gerilim ölçmeye kalkmak kaynağı kısa devre eder.' },
      { box: 'mistake', title: 'Ampermetreyi paralel bağlamak', text: 'Akım kademesindeki multimetre bir voltmetre gibi iki noktaya değdirilirse, şönt o iki noktayı kısa devre eder. Ampermetre her zaman kolu açıp araya **seri** girer.' },
      { box: 'note', title: 'Simülatör neyi modeller?', text: 'Alet dirençleri, iki jakın şöntleri ve sigortaları modellenir; her bağlantı kablosu 1 mΩ’dur. Sigorta, akım sınırı aştığı adımda hemen atar; gerçek sigortalar akımın büyüklüğüne ve süresine (I²t) bağlı olarak gecikmeyle atar. Ω kademesi devreye 1 mA ölçüm akımı basar ve en çok 2 MΩ gösterir; bu yüzden direnç enerjisiz devrede ölçülür. Gerçek osiloskopta ×10 prob takıp kanalı ×1’de bırakırsan ekran 10 kat küçük okur; simülatörde prob seçimi tek ayardır.' },
      ...DEEP_YUKLEME,
      { box: 'tip', title: 'Yüklemeyi deneyle yakalamak', text: 'Okumanın aletten etkilenip etkilenmediğini anlamanın en kolay yolu, aynı noktayı iki farklı giriş direnciyle ölçmektir: osiloskopta ×1 (1 MΩ) ve ×10 (10 MΩ) prob, multimetrede mA (0,1 Ω) ve 10A (0,01 Ω) girişleri. İki okuma aynıysa yükleme ihmal edilebilir; farklıysa gerçek değer, aletin direnci idealleştikçe okumaların yaklaştığı değerdir. Fiziksel anlamı: her alet ölçtüğü devreden bir miktar enerji çeker ya da devreye bir miktar direnç ekler; bu etki devrenin kendi direncinin yanında ne kadar küçükse okuma o kadar doğrudur.' },
      { recap: ['Alet devrenin parçasıdır: voltmetre R_m’yi paralel, ampermetre R_A’yı seri bağlar.', 'Hatayı Thevenin eşdeğeriyle bul: voltmetrede −R_th/(R_th + R_m), ampermetrede −R_A/(R_th + R_A).', 'Hata, aletin direncine değil, aletin direncinin devre direncine oranına bağlıdır.', 'Multimetrede siyah prob COM’da; büyük ya da bilinmeyen akımda kırmızı prob 10A jakına, iş bitince VΩmA’ya.', 'Yükleme sistematiktir: önceden hesaplanır, gerekirse ölçüm sonucu düzeltilir.', 'V–I yönteminde R_x, R_k = √(R_A·R_m)’den küçükse voltmetre doğrudan R_x’e, büyükse ampermetre içeride bağlanır; AC’de aletin giriş kapasitesi yüklemeyi frekansla büyütür.'] },
      {
        check: [
          { q: 'Thevenin direnci 1 kΩ olan bir düğümü 10 MΩ’luk voltmetreyle ölçmek ne kadar hata yapar?', a: 'Yaklaşık −%0,01 (1 k / 10 001 k). Düşük empedanslı düğümlerde voltmetrenin yüklemesi ihmal edilir.' },
          { q: 'Voltmetre 4,90 V okuyor; düğümün R_th’si 200 kΩ, alet 10 MΩ. Gerçek (alet yokken) gerilim kaç?', a: `V_th = 4,90 · (0,2 + 10) / 10 ≈ ${fmt(C1_FIX, 3)} V. Sistematik hata ters formülle düzeltilir.` },
          { q: 'Prob 10A jakında unutulmuş, kademe V⎓. Bu probla 12 V güç kaynağının uçlarına dokunursan ne olur?', a: `10A jakı COM’a 0,01 Ω ile bağlıdır: akım yüzlerce ampere (kaynağın 0,01 Ω iç direnciyle ≈ ${fmt(C1_ISHORT, 0)} A) çıkmak ister ve 10 A sigortası atar.` },
          { q: 'Beklenen akımı bilmiyorsan hangi jaktan başlarsın, neden?', a: '10A jakından. Akım küçük çıkarsa VΩmA jakına geçersin; tersini yaparsan 400 mA sigortasını yakma riskin vardır.' },
          { q: 'Voltmetre hatası neden hep negatif, yani alet neden hep eksik okur?', a: 'R_m, R_th ile bölücü oluşturur; R_m/(R_th + R_m) oranı 1’den küçüktür. Pasif bir alet uçtaki gerilimi artıramaz.' }, { q: 'Simülatördeki aletlerle (multimetrenin mA girişi R_A = 0,1 Ω, voltmetre R_m = 10 MΩ) V–I yöntemiyle 100 Ω’luk bir direnç ölçeceksin. Hangi bağlantı daha az hata verir?', a: 'R_k = √(0,1 · 10⁷) = 1 kΩ ve 100 Ω bundan küçük: voltmetre doğrudan R_x üzerine (A bağlantısı). Hata ≈ −R_x/R_m = −%0,001; ampermetre içeride olsaydı +R_A/R_x = +%0,1 olurdu.' }, { q: 'R_th = 100 kΩ olan bir düğümü 1 MΩ ‖ 100 pF girişli bir kanalla ölçüyorsun. Okuma hangi frekansta DC değerinin 1/√2’sine iner?', a: 'f = 1/(2π·(R_th ‖ R_in)·C_in) = 1/(2π · 90,9 kΩ · 100 pF) ≈ 17,5 kHz. Giriş kapasitesi ölçülen düğüme bir RC alçak geçiren ekler.' }
        ],
      },
    ],
  'l22-wheatstone': [
      { h: 'Neden önemli?' },
      { p: 'Mutfak terazisindeki yük hücresi, 1 kg yük altında direncini yalnızca binde bir kadar değiştirir. 5 V’luk bir noktayı voltmetreyle ölçüp 5,000 V ile 4,995 V arasındaki farkı yakalamaya çalışmak zordur: büyük bir sayının içindeki küçük değişimi aramış olursun. Wheatstone köprüsü bu ortak 5 V’u çıkarır ve dedektöre yalnızca **farkı** gösterir. Dijital termometreler, basınç algılayıcıları ve teraziler bu yüzden köprüyle okunur.' },
      { box: 'life', text: 'Eski eşit kollu terazide bilinmeyen kütleyi, bilinen ağırlıklarla dengelersin; ibrenin yalnızca “ortada mı?” sorusuna doğru cevap vermesi yeter. Köprünün sıfır yöntemi de böyledir. Benzetmenin bozulduğu yer: terazi kütleleri doğrudan karşılaştırır, köprü ise **direnç oranlarını** karşılaştırır; bu yüzden bilinen üç direncin hepsi sonuca girer.' },
      { h: 'Köprü = iki gerilim bölücünün farkı' },
      { fig: bridgeFig, caption: 'Wheatstone köprüsü. Sol kol R1–R3 (A düğümü), sağ kol R2–R_x (B düğümü). Dedektör A ile B arasındaki farkı ölçer.' },
      { formula: 'V_AB = V_s · [ R3 / (R1 + R3) − R_x / (R2 + R_x) ]', where: 'Her kol kendi başına bir gerilim bölücüdür (dedektör akım çekmiyorsa). Köprü, iki bölücünün çıkışlarını birbirinden çıkarır.' },
      { p: `Dedektörün gördüğü Thevenin direnci, iki kolun paralel dirençlerinin toplamıdır: R_th = R1 ‖ R3 + R2 ‖ R_x. Uygulamanın başında bu ≈ ${fmt(RTH_BR / 1000, 2)} kΩ’dur; 10 MΩ’luk voltmetre bunu ancak binde bir yükler (22.1).` },
      { h: 'Sıfır (denge) yöntemi' },
      {
        steps: [
          'V_AB = 0 için iki bölücünün oranı eşit olmalı: R3 / (R1 + R3) = R_x / (R2 + R_x).',
          'İçler dışlar çarpımı: R3·R2 + R3·R_x = R_x·R1 + R_x·R3.',
          'R3·R_x iki tarafta da var, sadeleşir: R3·R2 = R1·R_x.',
          'Bilinmeyeni yalnız bırak: R_x = R3 · R2 / R1. V_s denklemin hiçbir yerinde kalmadı.',
        ],
      },
      { formula: 'V_AB = 0   ⇔   R3 / R1 = R_x / R2   ⇔   R_x = R3 · R2 / R1', where: 'R1, R2: oran kolları (hassas, bilinen). R3: ayarlı standart kol. Denge V_s’den bağımsızdır.' },
      { p: 'Dengede dedektörden akım geçmez; dolayısıyla dedektörün iç direnci (yükleme etkisi) ve kalibrasyonu sonucu etkilemez, kaynak gerilimi dalgalansa bile denge bozulmaz. Dedektörden yalnızca “sıfır mı, değil mi?” sorusuna yanıt beklenir. Ölçümün doğruluğu yalnızca üç bilinen direncin doğruluğuna bağlıdır: 22.1’deki yükleme sorunu burada kendiliğinden ortadan kalkar.' },
      { h: 'Sapma yöntemi' },
      { p: 'Algılayıcılarda (termistör, gerinim ölçer, LDR) direnç sürekli değişir; her an yeniden dengelemek yerine köprü bir noktada dengelenir ve **dengesizlik gerilimi** ölçülür. Eşit kollu köprüde (R1 = R2 = R3 = R, R_x = R + ΔR) yaklaşık formül şöyle türetilir:' },
      {
        steps: [
          'Bağıl değişimi x = ΔR / R ile göster: R_x = R·(1 + x).',
          'V_A = V_s · R / 2R = V_s / 2; V_B = V_s · (1 + x) / (2 + x).',
          'V_AB = V_s · [1/2 − (1 + x)/(2 + x)] = V_s · [(2 + x) − 2(1 + x)] / [2(2 + x)] = −V_s · x / [2(2 + x)].',
          'x ≪ 1 ise payda 2(2 + x) ≈ 4 olur: V_AB ≈ −V_s · x / 4. Tam ifade, x büyüdükçe bu doğrudan uzaklaşır (doğrusal olmayan bölge).',
        ],
      },
      { formula: 'V_AB ≈ −V_s · ΔR / (4R)      (ΔR ≪ R)', where: 'Duyarlılık V_s/4 volt / (birim bağıl değişim). Büyük ΔR’de ilişki doğrusal değildir; tam ifade kullanılmalıdır.' },
      { fig: bridgeTFig, caption: '25 °C’de dengelenmiş uygulama köprüsünün çıkışı. Kesik çizgi küçük değişim yaklaşımıdır: dengeden uzaklaştıkça hatası büyür.' },
      { table: { head: ['Özellik', 'Sıfır yöntemi', 'Sapma yöntemi'], rows: [['Ölçülen', 'R3 (dengede)', 'V_AB'], ['V_s’ye bağımlılık', 'Yok', 'Doğru orantılı'], ['Dedektör', 'Yalnızca sıfırı göstermeli', 'Kalibreli olmalı'], ['Hız', 'Yavaş (ayar gerekir)', 'Anlık, sürekli'], ['Kullanım', 'Hassas direnç ölçümü', 'Algılayıcı okuma']] } },
      { p: `Bu deneyde R_x bir **NTC termistördür** (sıcaklık arttıkça direnci azalan direnç): R(T) = 10 kΩ · exp[B·(1/T − 1/298,15 K)], B = 3950 K, T kelvin cinsinden. 25 °C’de 10 kΩ, 40 °C’de ≈ ${fmt(RX40, 0)} Ω.` },
      { h: 'Çözümlü örnekler' },
      {
        example: {
          title: 'Örnek 1: Sıfır yöntemiyle direnç',
          q: 'R1 = 2 kΩ, R2 = 5 kΩ olan bir köprü, R3 = 1,36 kΩ’da dengeye geliyor. R_x kaçtır? Kaynak 10 V yerine 9 V olsaydı sonuç değişir miydi?',
          given: ['R1 = 2 kΩ', 'R2 = 5 kΩ', 'R3 = 1,36 kΩ (dengede)'],
          steps: ['Denge koşulu: R1·R_x = R2·R3.', `R_x = 1360 · 5000 / 2000 = ${fmt(E21_RX, 0)} Ω.`, 'V_s formülde yok: 9 V’ta da denge aynı R3 değerinde olur.'],
          result: `R_x = ${fmt(E21_RX / 1000, 1)} kΩ; sonuç kaynak geriliminden bağımsızdır.`,
          verify: [E21_RX, 3400, 1e-9],
        },
      },
      {
        example: {
          title: 'Örnek 2: Gerinim ölçer (strain gauge)',
          q: '350 Ω’luk bir gerinim ölçer, eşit kollu 5 V’luk köprünün bir kolunda. Ölçer faktörü GF = 2 (ΔR/R = GF · ε), uygulanan gerinim ε = 500 µm/m. Dedektör kaç mV görür; yaklaşık formül ne kadar şaşar?',
          given: ['R = 350 Ω', 'GF = 2', 'ε = 500 · 10⁻⁶', 'V_s = 5 V'],
          steps: [`x = ΔR/R = 2 · 500 · 10⁻⁶ = ${fmt(E22_X, 3)} → ΔR = ${fmt(350 * E22_X, 2)} Ω.`, `Yaklaşık: |V_AB| = 5 · ${fmt(E22_X, 3)} / 4 = ${fmt(E22_APX, 4)} mV.`, `Tam: 5 · x / [2(2 + x)] = ${fmt(E22_EX, 4)} mV.`, `Fark ≈ %${fmt((100 * (E22_APX - E22_EX)) / E22_EX, 2)}.`],
          result: `≈ ${fmt(E22_EX, 2)} mV. Bu kadar küçük bir sinyal için köprü çıkışı genellikle bir enstrümantasyon yükselteciyle büyütülür; x ≪ 1 olduğundan yaklaşım burada güvenle kullanılır.`,
          verify: [E22_EX, E22_APX, 0.001],
        },
      },
      {
        example: {
          title: 'Örnek 3: Uygulama köprüsü 30 °C’de',
          q: 'Uygulamadaki köprü 25 °C’de dengelendi (R3 = 10 kΩ). NTC 30 °C’ye ısınırsa V_AB kaç volt olur? Yaklaşık formül ne verir?',
          given: ['V_s = 10 V', 'R1 = R2 = R3 = 10 kΩ', 'NTC: 10 kΩ @ 25 °C, B = 3950 K'],
          steps: [`R_x(30 °C) = 10 000 · exp[3950 · (1/303,15 − 1/298,15)] ≈ ${fmt(E23_RX, 0)} Ω.`, `V_B = 10 · ${fmt(E23_RX, 0)} / (10 000 + ${fmt(E23_RX, 0)}) ≈ ${fmt(E23_VB, 3)} V; V_A = 5 V.`, `V_AB = 5 − ${fmt(E23_VB, 3)} ≈ ${fmt(E23_VAB, 3)} V.`, `Yaklaşık: 10 · (10 000 − ${fmt(E23_RX, 0)}) / 40 000 ≈ ${fmt(E23_APX, 3)} V; ΔR/R ≈ −%${fmt(100 * (1 - E23_RX / 10000), 0)} olduğu için fark belirgin.`],
          result: `V_AB ≈ +${fmt(E23_VAB, 2)} V (simülasyonda ≈ 0,544 V). Sıfır yöntemiyle ölçseydin denge R3 = R_x ≈ ${fmt(E23_RX / 1000, 2)} kΩ’da olurdu.`,
          verify: [E23_VAB, 0.5436, 0.005],
        },
      },
      { h: 'Sık yapılan hatalar ve gerçek dünya' },
      { box: 'mistake', title: 'Oranı ters kurmak', text: 'R_x = R3 · R2 / R1 yerine R3 · R1 / R2 yazmak. Bu derste R1 = R2 olduğundan fark görünmez ve alışkanlık yerleşir. Formülü her seferinde “aynı bölücüdeki iki direncin oranı eşit” diye kur.' },
      { box: 'mistake', title: 'Yaklaşık formülü her yerde kullanmak', text: 'V_s·ΔR/4R yalnızca küçük değişimlerde geçerlidir. 40 °C’de ΔR/R ≈ −%47’dir; yaklaşım orada belirgin biçimde yanlış sonuç verir. Bir de V_AB’nin işareti voltmetrenin hangi ucunun A’da olduğuna bağlıdır; okumayı yorumlamadan önce bağlantıyı kontrol et.' },
      { box: 'tip', text: 'Gerçek köprülerde bağlantı kablolarının direnci, ısıl EMK’lar ve ölçüm akımının algılayıcıyı ısıtması (kendi kendine ısınma) ek hata kaynaklarıdır; düşük dirençlerde dört uçlu Kelvin köprüsü kullanılır. Simülasyonda her kablo 1 mΩ’dur; kΩ’luk kolların yanında ihmal edilir. Isıl EMK ve kendi kendine ısınma **modellenmez**: NTC’nin sıcaklığı yalnızca senin ayarladığın değerdir.' },
      { box: 'note', title: 'Oran kollarının toleransı', text: 'Sıfır yönteminde R_x = R3 · R2 / R1 olduğundan üç direncin bağıl hataları toplanır (22.3): ±%1’lik üç dirençle en kötü durumda ±%3. Simülatörde dirençler tam etiket değerindedir; gerçek köprülerde oran kolları kalibre edilir.' },
      ...DEEP_WHEATSTONE,
      { box: 'tip', title: 'Fiziksel anlamı: köprü bir oran ölçer', text: 'Sapma yönteminde V_AB, besleme V_s ile doğru orantılıdır. Köprü çıkışını okuyan ADC’nin referansı da aynı V_s’den alınırsa (**oransal**, İng. ratiometric bağlantı) kaynağın sapması pay ile paydada birlikte görünür ve sadeleşir: ADC’nin sayısı yalnız ΔR/R’ye bağlı kalır. Yük hücresi yükselteçlerinin köprü uyarma gerilimini kendi referanslarından üretmesinin nedeni budur. Köprü, aslında bir gerilim değil iki direnç oranının farkını ölçer.' },
      { recap: ['Köprü iki bölücünün farkıdır; ortak gerilimi çıkarıp yalnızca dengesizliği gösterir.', 'Denge koşulu R1·R_x = R2·R3; V_s’den ve dedektör direncinden bağımsızdır.', 'Sıfır yönteminde dedektör yalnızca sıfırı göstermelidir; doğruluk bilinen üç dirence bağlıdır.', 'Sapma yönteminde |V_AB| ≈ V_s·ΔR/(4R); hızlıdır ama V_s ve dedektör kalibrasyonuna bağlıdır ve büyük ΔR’de doğrusal değildir.', 'Algılayıcılar (NTC, gerinim ölçer, LDR) köprüyle okunur.', 'Köprü duyarlılığı V_s·r/(1 + r)²’dir ve r = 1’de en büyüktür; yarım ve tam köprü duyarlılığı artırır, doğrusalsızlığı ve ortak sıcaklık etkisini yok eder.'] },
      {
        check: [
          { q: 'Dengedeki köprüde 10 MΩ’luk voltmetreyi 1 MΩ’luk osiloskop kanalıyla değiştirirsen okuma değişir mi?', a: 'Hayır, sıfır kalır. Dengede A ile B aynı potansiyelde olduğundan dedektörden akım geçmez; dedektörün direnci önemsizdir.' },
          { q: 'Sapma yönteminde 50 mV okunuyordu. Kaynak gerilimi %2 düşerse ne okunur?', a: 'Yaklaşık 49 mV. Dengesizlik gerilimi V_s ile doğru orantılıdır; sapma yönteminin zayıf noktası budur.' },
          { q: 'Eşit kollu 10 V’luk köprüde V_AB = +20 mV okundu (bu derstekiyle aynı bağlantı). R_x hangi yönde, yüzde kaç değişti?', a: 'V_AB ≈ −V_s·x/4 → x = −4 · 0,02 / 10 = −0,008: R_x yaklaşık %0,8 azaldı.' },
          { q: 'Bu derste NTC ısındığında V_AB neden pozitif olur?', a: 'NTC’nin direnci düşer, sağ koldaki bölücü B düğümünü aşağı çeker; V_A sabit 5 V kaldığından V_A − V_B artı olur.' },
          { q: 'Oran kolları ±%1, standart kol R3 ±%0,5 ise sıfır yöntemiyle ölçülen R_x’in en kötü durum belirsizliği?', a: 'Bağıl hatalar toplanır: %1 + %1 + %0,5 = ±%2,5.' }, { q: 'Yarım köprüde (komşu kollarda zıt yönlü iki ölçer) V_s = 5 V ve x = 0,001 iken çıkış kaçtır? Aynı x’te çeyrek köprü ne verir?', a: 'Yarım köprü: 5 · 0,001/2 = 2,5 mV ve tam doğrusal. Çeyrek köprü: 5 · 0,001/[2(2,001)] ≈ 1,25 mV, yani yarısı.' }, { q: 'R_x ≈ 1 kΩ olan bir algılayıcıyı R2 = 10 kΩ’luk bir kolla okursan duyarlılık eşit kollu köprüye göre ne olur?', a: 'r = 0,1 → S = V_s · 0,1/1,21 ≈ 0,083·V_s; eşit kolludaki 0,25·V_s’nin yaklaşık üçte biri. Oran kolları R_x’e yakın seçilmelidir.' }
        ],
      },
    ],
  'l22-belirsizlik': [
      { h: 'Neden önemli?' },
      { p: 'Masandaki prototipte bölücünün çıkışı 5,00 V çıktı ve ADC referansı için uygun. Aynı kartı 10 000 adet ürettiğinde her kartta 5,00 V mu olacak? Hayır: her direnç kendi toleransı içinde biraz farklıdır. Bir sonucu “5 V” diye vermek de yetmez; 5,00 V ± 0,05 V ile 5 V ± 0,5 V çok farklı iki bilgidir. Mühendis, ölçtüğü ya da tasarladığı her büyüklüğün **ne kadar güvenilir** olduğunu da söylemek zorundadır.' },
      { h: 'Hata ve belirsizlik' },
      { p: 'Ölçülen değer x_ö, gerçek değer x_g ise **mutlak hata** Δx = x_ö − x_g, **bağıl hata** ε = Δx / x_g’dir. Gerçek değer bilinmediğinden pratikte hatanın kendisi değil, içinde kalacağı aralık, yani **belirsizlik** verilir: V = 5,00 V ± 0,05 V gibi.' },
      { table: { head: ['Hata türü', 'Özelliği', 'Örnek', 'Çaresi'], rows: [['Sistematik', 'Her ölçümde aynı yön ve büyüklük', 'Yükleme etkisi, sıfır kayması, kalibrasyon', 'Hesapla düzelt, kalibre et'], ['Rastgele', 'Ölçümden ölçüme saçılır', 'Gürültü, okuma kararsızlığı', 'Tekrarla, ortalama al (σ/√N)'], ['Kaba', 'Yanlış kademe, yanlış bağlantı', 'mA yerine A okumak', 'Dikkat, tekrar']] } },
      { p: '**Doğruluk** (accuracy) ortalamanın gerçek değere yakınlığı, **kesinlik** (precision) tekrarlanan ölçümlerin birbirine yakınlığıdır. Bir alet kesin ama yanlış olabilir (sistematik hata). Sayısal multimetrelerin doğruluğu ±(okumanın %’si + son hanede sayım) biçiminde verilir; örneğin ±(%0,5 + 2 sayım). **Sayım**, ekranın son hanesinin bir adımıdır: 0,01 V çözünürlükte 2 sayım = 0,02 V.' },
      { fig: dartFig, caption: 'Hedef tahtası benzetmesi. Benzetmenin bozulduğu yer: ölçmede tahtanın merkezini (gerçek değeri) göremezsin; sistematik hatayı ancak daha iyi bir referansla karşılaştırarak fark edersin.' },
      { h: 'Belirsizliğin yayılımı' },
      { p: 'Sonuç y, ölçülen ya da toleranslı büyüklüklerden hesaplanıyorsa (y = f(x₁, x₂, …)), her xᵢ’nin küçük sapması y’ye bir **duyarlılık katsayısıyla** çarpılarak geçer. Bu, fonksiyonun birinci derece Taylor açılımıdır: eğri, çalışma noktasının hemen çevresinde doğruya benzer.' },
      { formula: 'y = f(x₁, x₂, …)   →   Δy ≈ Σ (∂f/∂xᵢ) · Δxᵢ', where: 'Birinci derece Taylor açılımı. ∂f/∂xᵢ: duyarlılık katsayısı. Çarpım ve bölümlerde bağıl hatalar, toplam ve farklarda mutlak hatalar toplanır.' },
      { formula: 'En kötü durum:  |Δy| ≤ Σ |∂f/∂xᵢ| · |Δxᵢ|        Karesel toplam (RSS):  u_y = √( Σ (∂f/∂xᵢ)² · uᵢ² )', where: 'En kötü durum bütün elemanların aynı anda en olumsuz köşede olduğunu varsayar; RSS bağımsız sapmaların istatistiksel birleşimidir ve her zaman daha küçüktür.' },
      { table: { head: ['İşlem', 'En kötü durum', 'Karesel toplam'], rows: [['y = a ± b', 'Δy = Δa + Δb (mutlak)', 'u = √(Δa² + Δb²)'], ['y = a · b  ya da  a / b', 'ε_y = ε_a + ε_b (bağıl)', 'ε_y = √(ε_a² + ε_b²)'], ['y = aⁿ', 'ε_y = |n| · ε_a', 'aynı'], ['y = c · a (c kesin)', 'ε_y = ε_a', 'aynı']] } },
      { p: 'Çarpım kuralı logaritmik türevden gelir: y = a·b ise ln y = ln a + ln b, türevi alınınca dy/y = da/a + db/b. Üslü ifadede ln y = n·ln a, dolayısıyla ε_y = n·ε_a. P = V²/R’de gerilimin hatası bu yüzden iki kat ağırlıkla girer.' },
      { h: 'Gerilim bölücüde' },
      {
        steps: [
          'k = R2 / (R1 + R2). R2’ye göre türev: ∂k/∂R2 = R1 / (R1 + R2)².',
          'Bağıl duyarlılık: (R2 / k) · ∂k/∂R2 = (R1 + R2) · R1 / (R1 + R2)² = R1 / (R1 + R2) = 1 − k.',
          'R1’e göre: ∂k/∂R1 = −R2 / (R1 + R2)², bağıl duyarlılık −(1 − k).',
          'Topla: Δk/k ≈ (1 − k)·(ε₂ − ε₁). V_ç = V_s·k olduğundan kaynağın bağıl hatası da doğrudan eklenir.',
        ],
      },
      { formula: 'V_ç = V_s · k,   k = R2 / (R1 + R2)   →   ΔV_ç / V_ç ≈ ΔV_s/V_s + (1 − k) · (ε₂ − ε₁)', where: 'ε₁, ε₂: R1 ve R2’nin bağıl sapmaları. En kötü durumda ε₂ = +t, ε₁ = −t: bağıl hata (1 − k)·2t.' },
      { p: `Bu deneyde k = 0,5 ve t = %5: en kötü durum ±%5, yani 5,00 V ± 0,25 V (tam hesap: ${fmt(WC_MAX, 3)} V ve 4,750 V). RSS ile ±${fmt(RSS_MV, 0)} mV. İki direnç **aynı yönde** saparsa (ε₁ = ε₂) çıkış hiç değişmez: bölücü dirençlerin mutlak değerine değil **oranına** bağlıdır.` },
      { fig: plot({ series: [{ fn: (k) => (1 - k) * 10, label: 'en kötü durum' }, { fn: (k) => (1 - k) * Math.hypot(5, 5), label: 'RSS' }], x0: 0, x1: 1, y0: 0, y1: 10, xlabel: 'bölme oranı k = R2 / (R1 + R2)', ylabel: 'çıkış hatası (± %)', marks: [{ x: 0.5, y: 5, label: 'bu deney' }] }), caption: '±%5’lik iki dirençle kurulan bölücüde çıkışın bağıl hatası. Küçük bölme oranlarında tolerans neredeyse iki katına çıkar.' },
      { box: 'note', title: 'Tolerans sınırı ve standart belirsizlik', text: 'Bu derste tolerans sınırlarını doğrudan karesel topluyoruz; sonuç “olası sapmanın” pratik bir tahminidir. Uluslararası belirsizlik kılavuzunda (GUM) ±t sınırlı düzgün dağılımın standart belirsizliği t/√3 alınır ve sonuç bir kapsam çarpanıyla (çoğunlukla k = 2) genişletilir. Yöntemi raporunda mutlaka yaz.' },
      { h: 'Çözümlü örnekler' },
      {
        example: {
          title: 'Örnek 1: Güç ölçümünün belirsizliği',
          q: 'Bir yükün gerilimi 12,0 V ± 0,1 V, akımı 0,500 A ± 0,005 A ölçüldü. P = V · I gücünü belirsizliğiyle yaz.',
          given: ['V = 12,0 V ± 0,1 V', 'I = 0,500 A ± 0,005 A'],
          steps: ['P = 12,0 · 0,500 = 6,00 W.', `Bağıl hatalar: ε_V = 0,1/12 ≈ %${fmt(E31_EV, 2)}, ε_I = 0,005/0,5 = %${fmt(E31_EI, 2)}.`, `Çarpım → bağıl hatalar: en kötü %${fmt(E31_WC, 2)} → ±${fmt((6 * E31_WC) / 100, 2)} W.`, `RSS: √(${fmt(E31_EV, 2)}² + ${fmt(E31_EI, 2)}²) ≈ %${fmt(E31_RSS, 2)} → ±${fmt((6 * E31_RSS) / 100, 2)} W.`],
          result: `P = 6,00 W ± ${fmt((6 * E31_WC) / 100, 2)} W (en kötü durum) ya da ± ${fmt((6 * E31_RSS) / 100, 2)} W (RSS).`,
          verify: [E31_RSS, Math.sqrt(E31_EV ** 2 + E31_EI ** 2), 1e-9],
        },
      },
      {
        example: {
          title: 'Örnek 2: Multimetre doğruluğunu okumak',
          q: 'Doğruluğu ±(%0,8 + 3 sayım), çözünürlüğü 0,01 V olan kademede 3,30 V okunuyor. Belirsizlik nedir? Aynı kademede 0,50 V okunsaydı bağıl belirsizlik ne olurdu?',
          steps: [`Okumanın %0,8’i: 0,008 · 3,30 = ${fmt(0.008 * 3.3, 4)} V; 3 sayım = 0,03 V.`, `Toplam: ±${fmt(E32_U, 4)} V ≈ ±0,06 V (%${fmt((100 * E32_U) / 3.3, 1)}).`, `0,50 V’ta: 0,004 + 0,03 = ±${fmt(E32_U05, 3)} V → %${fmt((100 * E32_U05) / 0.5, 1)}.`],
          result: 'Sayım terimi sabit olduğundan küçük okumalarda bağıl belirsizlik büyür. Kural: okuma, kademenin tam skalasına olabildiğince yakın olacak biçimde en düşük uygun kademeyi seç.',
          verify: [E32_U, 0.0564, 1e-6],
        },
      },
      {
        example: {
          title: 'Örnek 3: Uygulama bölücüsü, metal film ve kaynak toleransı',
          q: 'Uygulamadaki bölücüyü ±%1’lik metal film dirençlerle (10 kΩ + 10 kΩ) kurduğunu ve 10 V kaynağın da ±%0,5 belirsiz olduğunu düşün. Çıkışın en kötü durum ve RSS belirsizliği nedir?',
          given: ['V_s = 10 V ± %0,5', 'R1 = R2 = 10 kΩ ± %1', 'k = 0,5'],
          steps: [`En kötü: %0,5 + (1 − 0,5) · 2 · %1 = %${fmt(E33_WC, 1)} → 5,00 V ± ${fmt((5 * E33_WC) / 100, 3)} V.`, `Tam köşe hesabı: 10,05 · 10,1 / (9,9 + 10,1) → +%${fmt(E33_EXACT, 2)}.`, `RSS: √(0,5² + 0,5² + 0,5²) ≈ %${fmt(E33_RSS, 2)} → ±${fmt((5 * E33_RSS) / 100, 3)} V.`],
          result: `5,00 V ± ${fmt((5 * E33_WC) / 100, 3)} V (en kötü) ya da ± ${fmt((5 * E33_RSS) / 100, 3)} V (RSS). Dirençler %1’e iyileştirilince kaynağın payı (%0,5) artık her bir direncin bölücü çıkışına yansıyan payına (0,5 × %1 = %0,5) eşittir: bütçede üç eşit kalem vardır. Çıkışı daha da iyileştirmek için dirençlerle birlikte kaynağı da iyileştirmek gerekir.`,
          verify: [E33_EXACT, E33_WC, 0.01],
        },
      },
      { h: 'Sık yapılan hatalar ve gerçek dünya' },
      { box: 'mistake', title: 'Yakın iki değerin farkı', text: '5,02 V ± 0,02 V ile 4,98 V ± 0,02 V’un farkı 0,04 V ± 0,04 V’tur: bağıl belirsizlik %100. Farklarda mutlak hatalar toplanır; neredeyse eşit iki büyüklüğün farkı, ölçülen değerlerden çok daha belirsizdir. Köprünün (22.2) farkı doğrudan ölçmesi bu yüzden değerlidir.' },
      { box: 'mistake', title: 'Gereksiz hane yazmak', text: '“5,714286 V ± 0,06 V” yazmak yanlış bir kesinlik izlenimi verir. Belirsizliği 1–2 anlamlı haneye yuvarla, sonucu da aynı haneye: 5,71 V ± 0,06 V.' },
      { box: 'tip', text: 'Simülatörde dirençler tam etiket değerindedir; tolerans alanı yalnızca etikettir. Bu yüzden en kötü durumu, direnç değerlerini **elle** tolerans sınırına çekerek kuracaksın. Gerçek laboratuvarda aynı işi dirençleri ölçüp kaydederek yaparsın.' },
      { box: 'note', title: 'Simülatör neyi modellemez?', text: 'Simülatördeki aletlerin okumasında gürültü ve son hane sayım hatası yoktur; rastgele hata **modellenmez**, aynı devre her seferinde aynı sayıyı verir. Dirençlerin sıcaklıkla değişimi (sıcaklık katsayısı) ve yaşlanma da yoktur. Gerçek ölçümde tekrar ve ortalama bu yüzden gereklidir.' },
      ...DEEP_BELIRSIZLIK,
      { box: 'tip', title: 'Fiziksel anlamı: belirsizlik bir aralıktır', text: '“5,00 V ± 0,05 V” yazmak, gerçek değerin bu aralıkta olduğunu belirli bir güvenle söylemektir; tek bir sayıdan daha dürüst bir bilgidir. Sistematik hata bilinirse düzeltilir ve sonuçtan çıkarılır; geriye kalan, düzeltmenin kendi belirsizliğidir. Rastgele hata ise ortalamayla küçülür ama hiçbir zaman sıfırlanmaz. İki sonucu karşılaştırırken sayılara değil aralıklara bak: aralıklar örtüşüyorsa iki ölçüm birbiriyle çelişmez.' },
      { recap: ['Mutlak hata Δx, bağıl hata Δx/x; sonuç daima belirsizliğiyle ve uygun hane sayısıyla yazılır.', 'Sistematik hata düzeltilir, rastgele hata ortalamayla √N kat küçülür.', 'Yayılım: Δy ≈ Σ(∂f/∂xᵢ)Δxᵢ; çarpım/bölümde bağıl, toplam/farkta mutlak hatalar toplanır, üs çarpan olur.', 'Bölücüde ΔV/V ≈ (1 − k)(ε₂ − ε₁): ortak sapma sadeleşir, zıt sapma en kötü durumdur.', 'En kötü durum güvenli ama kötümser; RSS bağımsız sapmalar için gerçekçi tahmindir.', 'GUM: her kaynak standart belirsizliğe çevrilir (düzgün a/√3, sertifika U/k, tekrar s/√N), duyarlılıkla birleştirilir, korelasyon hesaba katılır ve U = k·u_c (k = 2 ≈ %95) raporlanır.'] },
      {
        check: [
          { q: '3,3 V ± 0,1 V ve 1,2 V ± 0,1 V seri iki gerilim toplanıyor. Toplamın en kötü ve RSS belirsizliği?', a: 'Toplamda mutlak hatalar: en kötü 4,5 V ± 0,2 V; RSS √(0,1² + 0,1²) ≈ ±0,14 V.' },
          { q: 'R = V / I hesaplanıyor; V ±%1, I ±%2. RSS bağıl belirsizlik?', a: '√(1² + 2²) ≈ %2,2. Bölümde bağıl hatalar birleşir.' },
          { q: 'Gürültülü bir ölçümün tek okumalık standart sapması 8 mV. 64 okumanın ortalamasının standart sapması?', a: '8 / √64 = 1 mV. Ortalama rastgele hatayı küçültür, sistematik hatayı değiştirmez.' },
          { q: '±%5’lik dirençlerle k = 0,9 olan bir bölücüde çıkışın en kötü bağıl hatası?', a: '(1 − 0,9) · 2 · %5 = %1. Büyük bölme oranında çıkış toleranslara az duyarlıdır.' },
          { q: 'Kesin ama doğru olmayan bir aleti nasıl fark edersin?', a: 'Tekrarlı okumaları birbirine yakındır ama daha iyi bilinen bir referansla (kalibratör, ikinci alet) karşılaştırınca hep aynı yönde sapar.' }, { q: 'Veri sayfası bir direnç için yalnız ±%2 tolerans veriyor. GUM’a göre standart belirsizliği nedir?', a: 'Sınır içinde her değer eşit olası (düzgün dağılım) varsayılır: u = %2/√3 ≈ %1,15.' }, { q: 'Bölücünün iki direnci aynı yönde ve aynı oranda sapıyorsa (r = +1) çıkış belirsizliğine katkıları ne olur? Neden?', a: 'Sıfır olur. Bölme oranı yalnız R2/R1 oranına bağlıdır; ortak bağıl sapma pay ve paydada sadeleşir. GUM’da kovaryans terimi varyans terimlerini tam olarak götürür.' }
        ],
      },
    ],
  'l22-osiloskop': [
      { h: 'Neden önemli?' },
      { p: 'Bir motor sürücüsünün PWM çıkışını multimetreyle ölçünce 2,5 V görürsün; oysa çıkış aslında 0 ile 5 V arasında hızla açılıp kapanıyordur. Bir ses yükseltecinin çıkışı tepelerinden kırpılıyorsa multimetre bunu sana söylemez. Osiloskop gerilimi zamanın fonksiyonu olarak çizer: şekli, tepeyi, periyodu ve iki sinyal arasındaki gecikmeyi görürsün. Ama ekrandaki eğri bir sayı değildir; bu derste eğriden güvenilir sayı çıkarmayı öğreneceksin.' },
      { h: 'Önce ekranı kur' },
      { p: 'Osiloskopta ölçmenin ilk adımı ayardır. **Zaman tabanı** (zaman/bölme), yatay eksenin bir karesinin kaç saniyeye karşılık geldiğidir; ekranda 2–5 periyot görünecek biçimde seçilir: daha fazlası dalgayı sıkıştırır ve zaman okumasını kabalaştırır, daha azı periyodu göstermez. **V/bölme** ise dalga ekranın yüksekliğinin büyük kısmını dolduracak ama taşmayacak biçimde seçilir. Okuma çözünürlüğü yaklaşık bölmenin onda biridir; dalga ne kadar büyük çizilirse bağıl okuma hatası o kadar küçük olur.' },
      { formula: 'T = (bir periyodun bölme sayısı) × (zaman/bölme)      f = 1 / T      ekrandaki periyot sayısı = 10 · (zaman/bölme) · f', where: 'Ekran yatayda 10 bölmedir.' },
      { h: 'Genlik ölçüleri' },
      { p: '**Tepe** değeri V_t, sıfırdan en yüksek noktaya; **tepeden tepeye** V_tt, en düşükten en yükseğe olan farktır. **RMS** (etkin değer) ise ısıtma gücüyle tanımlanır: bir dirençte aynı ortalama gücü harcatan DC gerilim. Güç v²/R ile orantılı olduğundan önce karesi alınır, ortalaması bulunur, sonra karekökü alınır: adı da buradan gelir (root mean square).' },
      {
        steps: [
          'Sinüs: v = V_t·sin ωt → v² = V_t²·sin² ωt = V_t²·(1 − cos 2ωt) / 2.',
          'cos 2ωt’nin bir periyottaki ortalaması sıfırdır; v²’nin ortalaması V_t² / 2 kalır.',
          'Karekök: V_rms = V_t / √2 ≈ 0,707·V_t.',
          'Kare dalga (±V_t): v² her an V_t²’dir, V_rms = V_t. Üçgen: v doğrusal değişir, (v/V_t)²’nin −1…+1 aralığındaki ortalaması 1/3’tür, V_rms = V_t / √3.',
          'DC + AC: v = V_DC + v_ac → v² = V_DC² + 2·V_DC·v_ac + v_ac². Ortadaki terimin ortalaması sıfırdır (v_ac’nin ortalaması sıfır), geriye V_rms² = V_DC² + V_ac,rms² kalır.',
        ],
      },
      { fig: rmsFig, caption: 'v²(t) eğrisi hep sıfırın üstündedir ve ortalaması V_t²/2’dir. Karekökü 5/√2 ≈ 3,54 V, yani RMS değeridir.' },
      { table: { head: ['Dalga (DC’siz)', 'V_tt (tepeden tepeye)', 'V_rms', 'Tepe faktörü V_t / V_rms'], rows: [['Sinüs', '2·V_t', 'V_t / √2 = 0,707·V_t', '1,414'], ['Kare (%50)', '2·V_t', 'V_t', '1'], ['Üçgen / testere', '2·V_t', 'V_t / √3 = 0,577·V_t', '1,732']] } },
      { formula: 'V_rms = √( (1/T) ∫ v²(t) dt )        v(t) = V_DC + v_ac(t)   →   V_rms = √( V_DC² + V_ac,rms² )', where: 'RMS, aynı dirençte aynı ısıyı üreten DC gerilimdir. DC ve AC bileşenlerin güçleri toplanır, gerilimleri değil.' },
      { box: 'warn', text: 'Bu simülatörün multimetresi V∿ kademesinde son ≈ 100 ms içindeki **gerçek etkin değeri (true RMS, DC dahil)** gösterir. Gerçek multimetrelerin çoğu V∿ kademesinde AC kuplajlıdır (DC’yi atar) ve ucuz olanlar ortalamaya duyarlıdır: yalnızca sinüste doğru, kare dalgada ≈ %11 fazla okur. Ortalamaya duyarlı alet davranışı simülasyonda **görülmez**.' },
      { h: 'Faz farkı' },
      { p: 'İkinci dalga birinciden Δt kadar gecikiyorsa v₂ = V·sin[ω(t − Δt)] = V·sin(ωt − ωΔt) yazılır. Faz farkı φ = ω·Δt = 2π·Δt/T radyandır; dereceye çevirince aşağıdaki formül çıkar. Bir periyot 360°’ye karşılık gelir.' },
      { formula: 'φ = 360° · Δt / T', where: 'Δt: iki dalganın **aynı yöndeki** sıfır (orta seviye) geçişleri arasındaki süre. CH2, CH1’den sonra geçiyorsa geridedir (φ < 0).' },
      { fig: plot({ series: [{ fn: (t) => 5 * Math.sin(2 * Math.PI * F4 * t / 1000), label: 'CH1: giriş' }, { fn: (t) => 5 * H4 * Math.sin(2 * Math.PI * F4 * t / 1000 - Math.atan(F4 / FC4)), label: 'CH2: v_C' }], x0: 0, x1: 10, y0: -6, y1: 6, xlabel: 't (ms)', ylabel: 'V', vlines: [{ x: 5, label: '' }, { x: 5 + DT4, label: 'Δt' }] }), caption: `Bu deneyin beklenen ekranı: T = 5 ms, v_C girişten Δt ≈ ${fmt(DT4)} ms (≈ ${fmt(PH4, 1)}°) geride ve ${fmt(H4, 2)} katı genlikte.` },
      { p: `RC alçak geçirende çıkış girişten φ = −arctan(f / f_c) kadar geridedir. Burada R_toplam = 10 kΩ + 50 Ω (jeneratör), C = 100 nF → f_c ≈ ${fmt(FC4, 1)} Hz; 200 Hz’de |H| ≈ ${fmt(H4, 3)}, φ ≈ −${fmt(PH4, 1)}°.` },
      { h: 'Çözümlü örnekler' },
      {
        example: {
          title: 'Örnek 1: Ekrandan frekans ve RMS',
          q: 'Zaman tabanı 0,5 ms/bölme, V/bölme 0,5 V. Bir sinüsün periyodu 3,2 bölme, tepeden tepeye yüksekliği 5,6 bölme. Frekans ve RMS nedir? Zaman tabanı uygun mu?',
          given: ['0,5 ms/bölme', '0,5 V/bölme', 'periyot: 3,2 bölme', 'V_tt: 5,6 bölme'],
          steps: [`T = 3,2 · 0,5 = ${fmt(E41_T, 1)} ms → f = 1 / ${fmt(E41_T, 1)} ms = ${fmt(E41_F, 0)} Hz.`, `V_tt = 5,6 · 0,5 = ${fmt(E41_VTT, 1)} V → V_t = ${fmt(E41_VTT / 2, 1)} V.`, `V_rms = V_tt / (2√2) ≈ ${fmt(E41_RMS, 3)} V.`, `Ekranda 10 / 3,2 ≈ ${fmt(10 / 3.2, 1)} periyot var: 2–5 aralığında, ayar uygun.`],
          result: `f = ${fmt(E41_F, 0)} Hz, V_rms ≈ ${fmt(E41_RMS, 2)} V. Okuma çözünürlüğü ≈ 0,1 bölme olduğundan T yaklaşık ±%3, V_tt yaklaşık ±%2 belirsizdir.`,
          verify: [E41_RMS, 1.4 / Math.SQRT2, 1e-9],
        },
      },
      {
        example: {
          title: 'Örnek 2: Faz farkından kondansatörü bulmak',
          q: 'Bir RC alçak geçirende (R = 4,7 kΩ, kaynak direnci ihmal) 400 Hz’de çıkışın sıfır geçişi girişten 0,30 ms sonra geliyor. Faz farkı ve C kaçtır?',
          given: ['f = 400 Hz', 'Δt = 0,30 ms', 'R = 4,7 kΩ'],
          steps: [`T = 2,5 ms → φ = 360° · 0,30 / 2,5 = ${fmt(E42_PH, 1)}° (geride).`, `φ = arctan(f / f_c) → f_c = 400 / tan ${fmt(E42_PH, 1)}° ≈ ${fmt(E42_FC, 1)} Hz.`, `C = 1 / (2π · 4700 · ${fmt(E42_FC, 1)}) ≈ ${fmt(E42_C * 1e9, 1)} nF.`],
          result: `φ ≈ −${fmt(E42_PH, 1)}°, C ≈ ${fmt(E42_C * 1e9, 1)} nF. Faz ölçümü, genlik ölçümünden bağımsız ikinci bir yoldur; ikisi birbirini denetler.`,
          verify: [1 / (2 * Math.PI * 4700 * E42_C), E42_FC, 1e-9],
        },
      },
      {
        example: {
          title: 'Örnek 3: Uygulama devresi 100 Hz’de',
          q: 'Uygulamadaki devrede (5 V tepe, 10 kΩ + 50 Ω, 100 nF) frekansı 100 Hz’e indirirsen v_C’nin RMS değeri, faz farkı ve Δt ne olur? Sonra jeneratöre 1 V DC kayma eklersen multimetre ne gösterir?',
          given: ['V_t = 5 V', 'R_toplam = 10,05 kΩ', 'C = 100 nF', 'f = 100 Hz'],
          steps: [`f_c ≈ ${fmt(FC4, 1)} Hz → |H| = 1/√(1 + (100/${fmt(FC4, 1)})²) ≈ ${fmt(E43_H, 3)}.`, `V_C,rms = (5/√2) · ${fmt(E43_H, 3)} ≈ ${fmt(E43_RMS, 3)} V.`, `φ = arctan(100/${fmt(FC4, 1)}) ≈ ${fmt(E43_PH, 1)}° → Δt = ${fmt(E43_PH, 1)}/360 · 10 ms ≈ ${fmt(E43_DT, 2)} ms.`, `1 V DC kondansatörde neredeyse aynen kalır: V_rms = √(1² + ${fmt(E43_RMS, 3)}²) ≈ ${fmt(E43_TOT, 3)} V.`],
          result: `Kuramsal değerler ≈ ${fmt(E43_RMS, 2)} V ve ≈ ${fmt(E43_TOT, 2)} V. Simülasyonda okumalar yaklaşık %1 daha düşük çıkar (≈ 2,95 V ve ≈ 3,12 V): osiloskobun 1 MΩ ve multimetrenin 10 MΩ girişi 10 kΩ’luk kaynağı yükler (22.1). 100 Hz için zaman tabanı 2 ya da 5 ms/bölme olmalıdır.`,
          verify: [E43_RMS, 2.954, 0.015],
        },
      },
      { h: 'Sık yapılan hatalar ve gerçek dünya' },
      { box: 'mistake', text: 'Sıfır geçişi yerine tepeleri karşılaştırmak. Tepe yassıdır, yeri belirsizdir; sıfır geçişinde eğim en büyüktür ve zaman en hassas oradan okunur. İki kanalın sıfır çizgisi (GND seviyesi) aynı ayarlanmadan faz ölçülmez.' },
      { box: 'mistake', title: 'Tepe, tepeden tepeye ve RMS’yi karıştırmak', text: 'Jeneratörün “genlik” ayarı tepe değeridir, ekranda kolay okunan V_tt’dir, multimetre RMS gösterir. Sinüs için aralarında 2 ve √2 çarpanları vardır; sinüs formülünü kare ya da üçgen dalgaya uygulamak da ayrı bir hatadır (tablodaki tepe faktörüne bak).' },
      { box: 'note', title: 'Simülatör neyi modeller?', text: 'Osiloskop kanalları yalnızca giriş direnciyle (×1: 1 MΩ, ×10: 10 MΩ) modellenir; giriş kapasitesi ve bant genişliği sınırı modellenmez, ekran simülasyon adımlarıyla örneklenir. İki kanalın toprağı ortaktır. Gerçek masa osiloskoplarında GND klipsi şebeke toprağına bağlıdır: onu devrenin toprak olmayan bir noktasına takmak o noktayı toprağa kısa devre eder. Simülatörde bu toprak bağlantısı modellenmez, yine de klipsi her zaman devrenin ortak (eksi) ucuna takma alışkanlığı edin.' },
      ...DEEP_OSILOSKOP,
      { box: 'tip', title: 'Fiziksel anlamı: RMS, tepe ve ortalama', text: 'RMS değer, aynı direnç üzerinde aynı ortalama ısıyı üreten DC gerilimdir; bu yüzden güç ve ısınma hesabında hep RMS kullanılır. Tepe değer, yalıtımın ve yarı iletkenlerin dayanması gereken gerilimi belirler. Ortalama (DC) değer ise taşınan yükü anlatır: akü şarjı ve doğrultucu çıkışı gibi Q = I·t hesaplarında o kullanılır. Aynı dalga için üç sayı da doğrudur; hangisinin gerektiği sorulan soruya bağlıdır.' },
      { recap: ['Önce ayar: ekranda 2–5 periyot, dalga dikeyde olabildiğince büyük.', 'T = bölme × zaman/bölme; φ = 360°·Δt/T, aynı yöndeki sıfır geçişlerinden okunur.', 'RMS, karenin ortalamasının köküdür: sinüste V_t/√2, kare dalgada V_t, üçgende V_t/√3.', 'V_rms² = V_DC² + V_ac,rms²: güçler toplanır, gerilimler değil.', 'Aletin AC kuplajlı mı, true RMS mi olduğunu bil; osiloskop girişinin de devreyi yüklediğini unutma.', 'Osiloskop bir alçak geçirendir: t_r ≈ 0,35/BW ve yükselme süreleri karesel toplanır; ×10 prob R1C1 = R2C2 ile kompanze edilince oranı frekanstan bağımsız olur.'] },
      {
        check: [
          { q: '50 Hz şebeke sinüsünü 1 ms/bölmede izliyorsun. Ekran uygun mu? Hangi ayarı seçersin?', a: 'Ekranda 10 · 0,001 · 50 = 0,5 periyot görünür, yetersiz. 5 ms/bölmede 2,5 periyot görünür.' },
          { q: '0 V ile 5 V arasında gidip gelen %25 görev oranlı PWM’nin ortalaması ve RMS’si nedir?', a: 'Ortalama 5 · 0,25 = 1,25 V; RMS = 5 · √0,25 = 2,5 V. v² zamanın %25’inde 25, kalanında 0’dır.' },
          { q: 'CH2’nin sıfır geçişi CH1’inkinden önce geliyor. CH2 önde mi, geride mi?', a: 'Önde (φ > 0). Önce geçen dalga öndedir; RC yüksek geçirenin çıkışı buna örnektir.' },
          { q: '230 V RMS şebeke geriliminin tepe ve tepeden tepeye değeri yaklaşık kaçtır?', a: 'V_t = 230 · √2 ≈ 325 V; V_tt ≈ 650 V. Yalıtım ve kondansatör gerilimleri tepeye göre seçilir.' },
          { q: 'Saf 3 V DC gerilimi bu simülatörün multimetresiyle V∿ kademesinde ölçersen ne görürsün? AC kuplajlı gerçek bir alet ne gösterir?', a: 'Simülatör DC dahil true RMS hesapladığından 3 V gösterir; AC kuplajlı gerçek alet DC’yi attığı için ≈ 0 V gösterir.' }, { q: 'Bant genişliği 200 MHz olan bir osiloskobun kendi yükselme süresi yaklaşık kaçtır? Bununla 1 ns’lik bir kenarı doğru ölçebilir misin?', a: 't_r ≈ 0,35/200 MHz = 1,75 ns. Hayır: ekranda ≈ √(1² + 1,75²) ≈ 2 ns görülür; okuma kenarın kendisinden çok osiloskobu gösterir.' }, { q: '×10 probun C1’i olması gerekenden küçük ayarlanmış. 1 kHz kare dalga ekranda nasıl görünür?', a: 'Kenarın hemen ardından çıkış son değerin altında başlar (C1/(C1 + C2) < R2/(R1 + R2)) ve (R1 ‖ R2)(C1 + C2) zaman sabitiyle yavaşça tırmanır: köşeler yuvarlak görünür. C1 büyükse tersine, kenarda sivri bir aşım ve ardından sönen bir iniş görülür.' }
        ],
      },
    ],
  'l22-ikikapili': [
      { h: 'Neden önemli?' },
      { p: 'Bir hoparlör kutusundaki ayırıcı (crossover) filtre, tize giden sinyali bas hoparlöründen uzak tutar; bir ADC’nin önündeki süzgeç, örnekleme frekansının yarısının üstündeki gürültüyü bastırır. Bu devrelerin veri sayfalarında hep aynı dil kullanılır: “−3 dB noktası 1,6 kHz, eğim −20 dB/dekad”. Bu derste bir devrenin frekans cevabını nokta nokta ölçmeyi, sonucu desibele çevirmeyi ve ölçümün kaynak ile yükten nasıl etkilendiğini öğreneceksin.' },
      { h: 'İki kapılı devre' },
      { p: '**İki kapılı devre** (two-port), içini bilmesen de yalnızca iki uç çiftindeki gerilim ve akımlarla tanımlanan bir kutudur: sinyal giriş kapısından girer, çıkış kapısından çıkar. Benzetme: içini açmadan, yalnızca ne koyup ne aldığına bakarak tanıdığın bir kara kutu. Benzetmenin bozulduğu yer: kutunun çıkışı, çıkışa ne bağladığına (yüke) bağlıdır; bu yüzden ölçüm koşulu (yük, kaynak) mutlaka belirtilir.' },
      { fig: twoPortFig, caption: 'İki kapılı devre: içi bilinmese de iki kapıdaki gerilim ve akımlarla tanımlanır.' },
      { formula: 'V₁ = z₁₁·I₁ + z₁₂·I₂      V₂ = z₂₁·I₁ + z₂₂·I₂', where: 'Açık devre empedans (z) parametreleri: z₁₁ = V₁/I₁ (I₂ = 0), z₂₁ = V₂/I₁ (I₂ = 0)… Bu dersteki RC L-kesimi için z₁₁ = R + 1/(jωC), z₁₂ = z₂₁ = z₂₂ = 1/(jωC).' },
      {
        steps: [
          'Çıkış kapısı açık (I₂ = 0): girişten giren I₁ akımının tamamı R’den ve C’den geçer.',
          'Giriş: V₁ = I₁·(R + Z_C) → z₁₁ = R + 1/(jωC). Çıkış: V₂ = I₁·Z_C → z₂₁ = 1/(jωC).',
          'H = V₂ / V₁ = z₂₁ / z₁₁ = Z_C / (R + Z_C). Pay ve paydayı jωC ile çarp: H = 1 / (1 + jωRC).',
          'ωRC = 2πf·RC = f / f_c, burada f_c = 1/(2πRC). Büyüklük |H| = 1/√(1 + (f/f_c)²), açı ∠H = −arctan(f/f_c).',
        ],
      },
      { formula: 'H(jω) = V₂ / V₁ |(I₂ = 0) = z₂₁ / z₁₁ = 1 / (1 + jωRC) = 1 / (1 + j·f/f_c),      f_c = 1 / (2πRC)', where: 'Çıkış kapısı açıkken (yüksüz) gerilim transfer fonksiyonu. |H| = 1/√(1 + (f/f_c)²), ∠H = −arctan(f/f_c).' },
      { fig: rcPortFig, caption: 'Uygulama devresi iki kapılı olarak: V₁ jeneratör ucunda, V₂ kondansatör uçlarında ölçülür. Anahtar kapanınca R_L çıkış kapısını sonlandırır.' },
      { h: 'Desibel ve Bode noktaları' },
      { p: 'Güç gerilimin karesiyle orantılıdır (P = V²/R). Güç oranı için 10·log kullanılır; aynı dirence göre gerilim oranına geçince kare, logaritmanın önüne 2 olarak iner: 10·log(V₂²/V₁²) = 20·log(V₂/V₁). Desibel, çarpımları toplamaya çevirir: art arda bağlı iki katın kazançları dB’de toplanır.' },
      { formula: 'A_dB = 20 · log₁₀ ( V₂,rms / V₁,rms )', where: 'Gerilim oranı için 20·log. Yarı güç noktası: |H| = 1/√2 → −3,01 dB.' },
      {
        steps: [
          'f ≪ f_c: (f/f_c)² ihmal edilir, |H| ≈ 1 → 0 dB. Düz geçirme bandı.',
          'f = f_c: |H| = 1/√2 → 20·log(0,707) = −3,01 dB; faz −45°.',
          'f ≫ f_c: 1 ihmal edilir, |H| ≈ f_c/f → A_dB ≈ −20·log(f/f_c). Frekans 10 kat artınca kazanç 20 dB düşer: −20 dB/dekad (2 katta ≈ −6 dB/oktav).',
        ],
      },
      { table: { head: ['f / f_c', '|H|', 'A (dB)', 'Faz'], rows: [['0,1', '0,995', '−0,04', '−5,7°'], ['0,5', '0,894', '−0,97', '−26,6°'], ['1', '0,707', '−3,01', '−45°'], ['2', '0,447', '−6,99', '−63,4°'], ['10', '0,0995', '−20,04', '−84,3°']] } },
      { fig: plot({ series: [{ pts: Array.from({ length: 121 }, (_, i) => { const f = 10 ** (1.5 + i / 48); return [Math.log10(f), dB(1 / Math.hypot(1, f / FC5))]; }), label: 'yüksüz' }, { pts: Array.from({ length: 121 }, (_, i) => { const f = 10 ** (1.5 + i / 48); return [Math.log10(f), dB(0.5 / Math.hypot(1, f / (2 * FC5)))]; }), label: '1 kΩ yüklü' }], x0: 1.5, x1: 4, y0: -24, y1: 2, xlabel: 'log₁₀ f (Hz)', ylabel: 'kazanç (dB)', hlines: [{ y: -3, label: '−3 dB' }], vlines: [{ x: Math.log10(FC5), label: 'f_c' }] }), caption: `R = 1 kΩ, C = 100 nF: f_c ≈ ${fmt(FC5, 0)} Hz. Kesimin üstünde eğim −20 dB/dekad (−6 dB/oktav). Yük bağlanınca geçirme bandı −6 dB’ye iner, köşe 2·f_c’ye kayar.` },
      { fig: phaseFig, caption: 'Aynı devrenin faz eğrisi. Yüksüz devrede −45° tam f_c’de; yük bağlanınca −45° noktası da 2·f_c’ye kayar.' },
      { h: 'Ölçme yöntemi' },
      { p: 'Kazanç, **giriş kapısında ölçülen** V₁’e göre tanımlanır, jeneratörün kadranındaki değere göre değil. Jeneratörün 50 Ω’luk çıkış direnci yüzünden uç gerilimi frekansla değişir (yüksek frekansta devre daha çok akım çeker); V₁’i her frekansta yeniden ölçersen bu etki oranda sadeleşir ve f_c yalnızca devrenin R’si ile belirlenir. Her noktada: frekansı ayarla → V₁ ve V₂’yi oku → oranı dB’ye çevir → fazı osiloskoptan al.' },
      { p: 'Yük bağlanınca çıkış kapısının gerisini Thevenin eşdeğerine indir: kondansatörün gördüğü kaynak V₁·R_L/(R + R_L), iç direnci R ‖ R_L olur. Aynı RC formülü bu yeni değerlerle uygulanınca aşağıdaki yüklü transfer fonksiyonu çıkar.' },
      { box: 'tip', text: 'Noktaları elle toplamak yerine osiloskop panelindeki **Frekans taraması (Bode)** düğmesi aynı ölçümü otomatik yapar (CH1 giriş, CH2 çıkış). Önce birkaç noktayı elle ölç, sonra taramayla karşılaştır.' },
      { box: 'warn', text: 'Transfer fonksiyonu sonlandırmaya bağlıdır: çıkışa R_L bağlanırsa H = [R_L/(R + R_L)] / (1 + jωC·(R ‖ R_L)) olur. Bir iki kapılının “kazancı” söylenirken yük mutlaka belirtilir. Sinyal jeneratörü bu simülatörde en çok 5 kHz verir; daha yüksek dekadlar ölçülemez.' },
      { h: 'Çözümlü örnekler' },
      {
        example: {
          title: 'Örnek 1: Oran ile desibel arasında gidip gelmek',
          q: 'Çıkış/giriş oranı 0,35 olan devrenin kazancı kaç dB’dir? −15 dB kazanç hangi gerilim oranına karşılık gelir?',
          steps: [`20 · log₁₀(0,35) = 20 · (${sfmt(Math.log10(0.35), 4)}) ≈ ${sfmt(dB(0.35), 2)} dB.`, `Ters yön: oran = 10^(A_dB/20) = 10^(−0,75) ≈ ${fmt(10 ** (-15 / 20), 3)}.`, 'Akılda tut: −6 dB ≈ yarı, −20 dB = onda bir, −40 dB = yüzde bir.'],
          result: `0,35 → ${sfmt(dB(0.35), 1)} dB; −15 dB → ≈ ${fmt(10 ** (-15 / 20), 3)} kat.`,
          verify: [10 ** (dB(0.35) / 20), 0.35, 1e-9],
        },
      },
      {
        example: {
          title: 'Örnek 2: Başka bir RC filtrede 5 kHz',
          q: 'R = 4,7 kΩ, C = 22 nF olan yüksüz RC alçak geçirenin kesim frekansı nedir? 5 kHz’de kazanç ve faz ne olur, asimptot ne verir?',
          given: ['R = 4,7 kΩ', 'C = 22 nF', 'f = 5 kHz'],
          steps: [`f_c = 1/(2π · 4700 · 22 · 10⁻⁹) ≈ ${fmt(E52_FC, 0)} Hz.`, `f/f_c ≈ ${fmt(5000 / E52_FC, 3)} → |H| = 1/√(1 + ${fmt((5000 / E52_FC) ** 2, 2)}) ≈ ${fmt(E52_H, 4)}.`, `A = 20·log(${fmt(E52_H, 4)}) ≈ ${sfmt(dB(E52_H), 2)} dB; faz ≈ −${fmt(E52_PH, 1)}°.`, `Asimptot: −20·log(${fmt(5000 / E52_FC, 3)}) ≈ ${sfmt(-dB(5000 / E52_FC), 2)} dB.`],
          result: `f_c ≈ ${fmt(E52_FC / 1000, 2)} kHz; 5 kHz’de ≈ ${sfmt(dB(E52_H), 1)} dB, −${fmt(E52_PH, 0)}°. Köşeye üç kat uzaklıkta asimptot gerçek değerden ≈ ${fmt(-dB(5000 / E52_FC) - dB(E52_H), 1)} dB farklıdır.`,
          verify: [dB(E52_H), -10.627, 0.001],
        },
      },
      {
        example: {
          title: 'Örnek 3: Uygulama devresi 1 kHz’de, yüklü ve yüksüz',
          q: 'Uygulamadaki devrede (R = 1 kΩ, C = 100 nF) jeneratörü 1 kHz’e ayarlarsan yük anahtarı açıkken ve kapalıyken (R_L = 1 kΩ) kazanç kaç dB olur?',
          given: ['R = 1 kΩ', 'C = 100 nF', 'R_L = 1 kΩ', 'f = 1 kHz'],
          steps: [`Yüksüz: f_c ≈ ${fmt(FC5, 0)} Hz, f/f_c ≈ ${fmt(1000 / FC5, 3)} → A ≈ ${sfmt(E53_U, 2)} dB.`, `Yüklü: Thevenin ile kazanç çarpanı R_L/(R + R_L) = 0,5, iç direnç R ‖ R_L = 500 Ω → köşe 2·f_c ≈ ${fmt(2 * FC5, 0)} Hz.`, `|H| = 0,5 / √(1 + (1000/${fmt(2 * FC5, 0)})²) → A ≈ ${sfmt(E53_L, 2)} dB.`],
          result: `Yüksüz ≈ ${sfmt(E53_U, 1)} dB, yüklü ≈ ${sfmt(E53_L, 1)} dB. Simülasyonda ölçülen değerler sırasıyla ≈ −1,48 dB ve ≈ −6,44 dB; küçük fark aletlerin yüklemesindendir. Yük, aynı frekansta kazancı yaklaşık 5 dB düşürdü.`,
          verify: [E53_L, -6.44, 0.01],
        },
      },
      { h: 'Sık yapılan hatalar ve gerçek dünya' },
      { box: 'mistake', title: 'Gerilim oranında 10·log kullanmak', text: 'Gerilim (ya da akım) oranı için 20·log, güç oranı için 10·log kullanılır. 0,707’lik gerilim oranını 10·log ile çevirirsen −1,5 dB bulursun ve kesim frekansını yanlış yerde ararsın.' },
      { box: 'mistake', title: 'V₁’i jeneratör kadranından almak', text: 'Kadrandaki 5 V tepe, devrenin girişindeki gerilim değildir: 50 Ω iç dirençte frekansa bağlı bir düşüm olur. Bir de V₁ ve V₂’yi aynı türde ölç: biri RMS, öteki tepe olursa oran √2 kat (3 dB) şaşar.' },
      { box: 'note', title: 'Simülatör neyi modeller?', text: 'Jeneratör ideal kaynak ve seri 50 Ω olarak, osiloskop yalnızca giriş direnciyle, multimetre 10 MΩ ve ≈ 100 ms’lik true RMS penceresiyle modellenir. Prob ve kablo kapasitesi modellenmez; gerçek laboratuvarda yüksek frekansta bunlar çıkış kapısına paralel gelerek köşeyi aşağı çeker. Gerçek film kondansatörlerin toleransı (çoğunlukla ±%5–10) da ölçülen f_c’yi hesaptan kaydırır.' },
      ...DEEP_IKIKAPILI,
      { box: 'tip', title: 'Ölçüm noktalarını logaritmik seç', text: 'Frekans cevabını ölçerken noktaları doğrusal değil **logaritmik** aralıklarla seç: her dekadda 1–2–5 (ör. 100, 200, 500, 1000 Hz). Bode çiziminde her dekad aynı genişlikte görünür; doğrusal aralıklı noktalar yüksek frekansta yığılır, alçak frekansları ve köşe bölgesini ise boş bırakır. Köşe frekansının çevresine (f_c/2 … 2·f_c) birkaç ek nokta koy: eğimin değiştiği ve fazın en hızlı döndüğü yer orasıdır.' },
      { recap: ['İki kapılı devre kapı büyüklükleriyle tanımlanır; yüksüz gerilim kazancı H = z₂₁/z₁₁ = 1/(1 + jf/f_c).', 'A_dB = 20·log(V₂/V₁); −3 dB’de |H| = 1/√2 ve faz −45°.', 'Kesimin üstünde eğim −20 dB/dekad: frekans 10 kat artınca kazanç 20 dB düşer.', 'V₁ ve V₂ aynı frekansta, aynı türde (RMS), kapıların kendisinde ölçülür: kaynak direnci orandan düşer.', 'Yük sonlandırması hem geçirme bandı kazancını hem köşe frekansını değiştirir.', 'Kaskat bağlantıda ABCD matrisleri çarpılır; kesimler birbirini yüklüyorsa H’ler çarpılmaz ve köşe frekansı aşağı kayar.'] },
      {
        check: [
          { q: '−40 dB kazanç kaç katlık gerilim oranıdır?', a: '10^(−40/20) = 0,01: çıkış girişin yüzde biridir.' },
          { q: 'Birinci derece alçak geçirende f = 3·f_c’de kazanç ve faz yaklaşık nedir?', a: '|H| = 1/√10 ≈ 0,316 → −10 dB; faz −arctan 3 ≈ −71,6°.' },
          { q: 'Filtrenin −3 dB noktasında çıkış gücü girişteki duruma göre ne olur?', a: 'Yarıya iner: gerilim oranı 1/√2 ise güç oranı 1/2’dir (10·log 0,5 ≈ −3 dB).' },
          { q: 'Aynı RC devreyi 600 Ω çıkışlı bir jeneratörle sürersen ve V₁’i devrenin girişinde ölçersen ölçülen f_c değişir mi?', a: 'Değişmez; oran kapıda alındığı için kaynak direnci sadeleşir. Kazancı jeneratör kadranına göre hesaplasaydın f_c = 1/(2π(R + 600 Ω)C)’ye düşerdi.' },
          { q: 'Bir devrede kesimin üstünde −40 dB/dekad eğim ölçtün. Bu ne anlatır?', a: 'İkinci dereceden bir filtre: art arda iki RC kesimi ya da bir LC devresi gibi iki enerji depolayan elemanlı bir yapı.' }, { q: 'Paralel bağlı tek bir C’nin ABCD matrisi nedir? Karşılıklılık koşulunu (AD − BC = 1) sağlıyor mu?', a: 'T = [[1, 0], [jωC, 1]]. AD − BC = 1·1 − 0·jωC = 1: sağlıyor, pasif her devre gibi.' }, { q: 'İki özdeş RC kesimi doğrudan bağlanınca tek kesimin f_c’sinde kazanç neden −6 dB değil ≈ −9,5 dB’dir?', a: 'İkinci kesim birincinin çıkışını yükler; H₁·H₂ çarpımı yalnız kesimler birbirini yüklemiyorsa geçerlidir. Matris çarpımı paydayı 1 − u² + 3ju yapar; u = 1’de |H| = 1/3 → −9,54 dB.' }
        ],
      },
    ],
};
