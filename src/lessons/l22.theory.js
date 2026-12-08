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
      { recap: ['Alet devrenin parçasıdır: voltmetre R_m’yi paralel, ampermetre R_A’yı seri bağlar.', 'Hatayı Thevenin eşdeğeriyle bul: voltmetrede −R_th/(R_th + R_m), ampermetrede −R_A/(R_th + R_A).', 'Hata, aletin direncine değil, aletin direncinin devre direncine oranına bağlıdır.', 'Multimetrede siyah prob COM’da; büyük ya da bilinmeyen akımda kırmızı prob 10A jakına, iş bitince VΩmA’ya.', 'Yükleme sistematiktir: önceden hesaplanır, gerekirse ölçüm sonucu düzeltilir.'] },
      {
        check: [
          { q: 'Thevenin direnci 1 kΩ olan bir düğümü 10 MΩ’luk voltmetreyle ölçmek ne kadar hata yapar?', a: 'Yaklaşık −%0,01 (1 k / 10 001 k). Düşük empedanslı düğümlerde voltmetrenin yüklemesi ihmal edilir.' },
          { q: 'Voltmetre 4,90 V okuyor; düğümün R_th’si 200 kΩ, alet 10 MΩ. Gerçek (alet yokken) gerilim kaç?', a: `V_th = 4,90 · (0,2 + 10) / 10 ≈ ${fmt(C1_FIX, 3)} V. Sistematik hata ters formülle düzeltilir.` },
          { q: 'Prob 10A jakında unutulmuş, kademe V⎓. Bu probla 12 V güç kaynağının uçlarına dokunursan ne olur?', a: `10A jakı COM’a 0,01 Ω ile bağlıdır: akım yüzlerce ampere (kaynağın 0,01 Ω iç direnciyle ≈ ${fmt(C1_ISHORT, 0)} A) çıkmak ister ve 10 A sigortası atar.` },
          { q: 'Beklenen akımı bilmiyorsan hangi jaktan başlarsın, neden?', a: '10A jakından. Akım küçük çıkarsa VΩmA jakına geçersin; tersini yaparsan 400 mA sigortasını yakma riskin vardır.' },
          { q: 'Voltmetre hatası neden hep negatif, yani alet neden hep eksik okur?', a: 'R_m, R_th ile bölücü oluşturur; R_m/(R_th + R_m) oranı 1’den küçüktür. Pasif bir alet uçtaki gerilimi artıramaz.' },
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
      { recap: ['Köprü iki bölücünün farkıdır; ortak gerilimi çıkarıp yalnızca dengesizliği gösterir.', 'Denge koşulu R1·R_x = R2·R3; V_s’den ve dedektör direncinden bağımsızdır.', 'Sıfır yönteminde dedektör yalnızca sıfırı göstermelidir; doğruluk bilinen üç dirence bağlıdır.', 'Sapma yönteminde |V_AB| ≈ V_s·ΔR/(4R); hızlıdır ama V_s ve dedektör kalibrasyonuna bağlıdır ve büyük ΔR’de doğrusal değildir.', 'Algılayıcılar (NTC, gerinim ölçer, LDR) köprüyle okunur.'] },
      {
        check: [
          { q: 'Dengedeki köprüde 10 MΩ’luk voltmetreyi 1 MΩ’luk osiloskop kanalıyla değiştirirsen okuma değişir mi?', a: 'Hayır, sıfır kalır. Dengede A ile B aynı potansiyelde olduğundan dedektörden akım geçmez; dedektörün direnci önemsizdir.' },
          { q: 'Sapma yönteminde 50 mV okunuyordu. Kaynak gerilimi %2 düşerse ne okunur?', a: 'Yaklaşık 49 mV. Dengesizlik gerilimi V_s ile doğru orantılıdır; sapma yönteminin zayıf noktası budur.' },
          { q: 'Eşit kollu 10 V’luk köprüde V_AB = +20 mV okundu (bu derstekiyle aynı bağlantı). R_x hangi yönde, yüzde kaç değişti?', a: 'V_AB ≈ −V_s·x/4 → x = −4 · 0,02 / 10 = −0,008: R_x yaklaşık %0,8 azaldı.' },
          { q: 'Bu derste NTC ısındığında V_AB neden pozitif olur?', a: 'NTC’nin direnci düşer, sağ koldaki bölücü B düğümünü aşağı çeker; V_A sabit 5 V kaldığından V_A − V_B artı olur.' },
          { q: 'Oran kolları ±%1, standart kol R3 ±%0,5 ise sıfır yöntemiyle ölçülen R_x’in en kötü durum belirsizliği?', a: 'Bağıl hatalar toplanır: %1 + %1 + %0,5 = ±%2,5.' },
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
          result: `5,00 V ± ${fmt((5 * E33_WC) / 100, 3)} V (en kötü) ya da ± ${fmt((5 * E33_RSS) / 100, 3)} V (RSS). Dirençleri iyileştirince kaynağın payı belirsizlik bütçesinde en büyük kalem hâline geldi.`,
          verify: [E33_EXACT, E33_WC, 0.01],
        },
      },
      { h: 'Sık yapılan hatalar ve gerçek dünya' },
      { box: 'mistake', title: 'Yakın iki değerin farkı', text: '5,02 V ± 0,02 V ile 4,98 V ± 0,02 V’un farkı 0,04 V ± 0,04 V’tur: bağıl belirsizlik %100. Farklarda mutlak hatalar toplanır; neredeyse eşit iki büyüklüğün farkı, ölçülen değerlerden çok daha belirsizdir. Köprünün (22.2) farkı doğrudan ölçmesi bu yüzden değerlidir.' },
      { box: 'mistake', title: 'Gereksiz hane yazmak', text: '“5,714286 V ± 0,06 V” yazmak yanlış bir kesinlik izlenimi verir. Belirsizliği 1–2 anlamlı haneye yuvarla, sonucu da aynı haneye: 5,71 V ± 0,06 V.' },
      { box: 'tip', text: 'Simülatörde dirençler tam etiket değerindedir; tolerans alanı yalnızca etikettir. Bu yüzden en kötü durumu, direnç değerlerini **elle** tolerans sınırına çekerek kuracaksın. Gerçek laboratuvarda aynı işi dirençleri ölçüp kaydederek yaparsın.' },
      { box: 'note', title: 'Simülatör neyi modellemez?', text: 'Simülatördeki aletlerin okumasında gürültü ve son hane sayım hatası yoktur; rastgele hata **modellenmez**, aynı devre her seferinde aynı sayıyı verir. Dirençlerin sıcaklıkla değişimi (sıcaklık katsayısı) ve yaşlanma da yoktur. Gerçek ölçümde tekrar ve ortalama bu yüzden gereklidir.' },
      { recap: ['Mutlak hata Δx, bağıl hata Δx/x; sonuç daima belirsizliğiyle ve uygun hane sayısıyla yazılır.', 'Sistematik hata düzeltilir, rastgele hata ortalamayla √N kat küçülür.', 'Yayılım: Δy ≈ Σ(∂f/∂xᵢ)Δxᵢ; çarpım/bölümde bağıl, toplam/farkta mutlak hatalar toplanır, üs çarpan olur.', 'Bölücüde ΔV/V ≈ (1 − k)(ε₂ − ε₁): ortak sapma sadeleşir, zıt sapma en kötü durumdur.', 'En kötü durum güvenli ama kötümser; RSS bağımsız sapmalar için gerçekçi tahmindir.'] },
      {
        check: [
          { q: '3,3 V ± 0,1 V ve 1,2 V ± 0,1 V seri iki gerilim toplanıyor. Toplamın en kötü ve RSS belirsizliği?', a: 'Toplamda mutlak hatalar: en kötü 4,5 V ± 0,2 V; RSS √(0,1² + 0,1²) ≈ ±0,14 V.' },
          { q: 'R = V / I hesaplanıyor; V ±%1, I ±%2. RSS bağıl belirsizlik?', a: '√(1² + 2²) ≈ %2,2. Bölümde bağıl hatalar birleşir.' },
          { q: 'Gürültülü bir ölçümün tek okumalık standart sapması 8 mV. 64 okumanın ortalamasının standart sapması?', a: '8 / √64 = 1 mV. Ortalama rastgele hatayı küçültür, sistematik hatayı değiştirmez.' },
          { q: '±%5’lik dirençlerle k = 0,9 olan bir bölücüde çıkışın en kötü bağıl hatası?', a: '(1 − 0,9) · 2 · %5 = %1. Büyük bölme oranında çıkış toleranslara az duyarlıdır.' },
          { q: 'Kesin ama doğru olmayan bir aleti nasıl fark edersin?', a: 'Tekrarlı okumaları birbirine yakındır ama daha iyi bilinen bir referansla (kalibratör, ikinci alet) karşılaştırınca hep aynı yönde sapar.' },
        ],
      },
    ],
  'l22-osiloskop': [
      { h: 'Neden önemli?' },
      { p: 'Bir motor sürücüsünün PWM çıkışını multimetreyle ölçünce 2,5 V görürsün; oysa çıkış aslında 0 ile 5 V arasında hızla açılıp kapanıyordur. Bir ses yükseltecinin çıkışı tepelerinden kırpılıyorsa multimetre bunu sana söylemez. Osiloskop gerilimi zamanın fonksiyonu olarak çizer: şekli, tepeyi, periyodu ve iki sinyal arasındaki gecikmeyi görürsün. Ama ekrandaki eğri bir sayı değildir; bu derste eğriden güvenilir sayı çıkarmayı öğreneceksin.' },
      { h: 'Önce ekranı kur' },
      { p: 'Osiloskopta ölçmenin ilk adımı ayardır. **Zaman tabanı** (zaman/bölme), yatay ekseninin bir karesinin kaç saniyeye karşılık geldiğidir; ekranda 2–5 periyot görünecek biçimde seçilir: daha fazlası dalgayı sıkıştırır ve zaman okumasını kabalaştırır, daha azı periyodu göstermez. **V/bölme** ise dalga ekranın yüksekliğinin büyük kısmını dolduracak ama taşmayacak biçimde seçilir. Okuma çözünürlüğü yaklaşık bölmenin onda biridir; dalga ne kadar büyük çizilirse bağıl okuma hatası o kadar küçük olur.' },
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
      { recap: ['Önce ayar: ekranda 2–5 periyot, dalga dikeyde olabildiğince büyük.', 'T = bölme × zaman/bölme; φ = 360°·Δt/T, aynı yöndeki sıfır geçişlerinden okunur.', 'RMS, karenin ortalamasının köküdür: sinüste V_t/√2, kare dalgada V_t, üçgende V_t/√3.', 'V_rms² = V_DC² + V_ac,rms²: güçler toplanır, gerilimler değil.', 'Aletin AC kuplajlı mı, true RMS mi olduğunu bil; osiloskop girişinin de devreyi yüklediğini unutma.'] },
      {
        check: [
          { q: '50 Hz şebeke sinüsünü 1 ms/bölmede izliyorsun. Ekran uygun mu? Hangi ayarı seçersin?', a: 'Ekranda 10 · 0,001 · 50 = 0,5 periyot görünür, yetersiz. 5 ms/bölmede 2,5 periyot görünür.' },
          { q: '0 V ile 5 V arasında gidip gelen %25 görev oranlı PWM’nin ortalaması ve RMS’si nedir?', a: 'Ortalama 5 · 0,25 = 1,25 V; RMS = 5 · √0,25 = 2,5 V. v² zamanın %25’inde 25, kalanında 0’dır.' },
          { q: 'CH2’nin sıfır geçişi CH1’inkinden önce geliyor. CH2 önde mi, geride mi?', a: 'Önde (φ > 0). Önce geçen dalga öndedir; RC yüksek geçirenin çıkışı buna örnektir.' },
          { q: '230 V RMS şebeke geriliminin tepe ve tepeden tepeye değeri yaklaşık kaçtır?', a: 'V_t = 230 · √2 ≈ 325 V; V_tt ≈ 650 V. Yalıtım ve kondansatör gerilimleri tepeye göre seçilir.' },
          { q: 'Saf 3 V DC gerilimi bu simülatörün multimetresiyle V∿ kademesinde ölçersen ne görürsün? AC kuplajlı gerçek bir alet ne gösterir?', a: 'Simülatör DC dahil true RMS hesapladığından 3 V gösterir; AC kuplajlı gerçek alet DC’yi attığı için ≈ 0 V gösterir.' },
        ],
      },
    ],
  'l22-ikikapili': [
      { h: 'Neden önemli?' },
      { p: 'Bir hoparlör kutusundaki ayırıcı (crossover) filtre, tize giden sinyali bas hoparlöründen uzak tutar; bir ADC’nin önündeki süzgeç, örnekleme frekansının yarısının üstündeki gürültüyü bastırır. Bu devrelerin veri sayfalarında hep aynı dil kullanılır: “−3 dB noktası 1,6 kHz, eğim −20 dB/dekat”. Bu derste bir devrenin frekans cevabını nokta nokta ölçmeyi, sonucu desibele çevirmeyi ve ölçümün kaynak ile yükten nasıl etkilendiğini öğreneceksin.' },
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
          'f ≫ f_c: 1 ihmal edilir, |H| ≈ f_c/f → A_dB ≈ −20·log(f/f_c). Frekans 10 kat artınca kazanç 20 dB düşer: −20 dB/dekat (2 katta ≈ −6 dB/oktav).',
        ],
      },
      { table: { head: ['f / f_c', '|H|', 'A (dB)', 'Faz'], rows: [['0,1', '0,995', '−0,04', '−5,7°'], ['0,5', '0,894', '−0,97', '−26,6°'], ['1', '0,707', '−3,01', '−45°'], ['2', '0,447', '−6,99', '−63,4°'], ['10', '0,0995', '−20,04', '−84,3°']] } },
      { fig: plot({ series: [{ pts: Array.from({ length: 121 }, (_, i) => { const f = 10 ** (1.5 + i / 48); return [Math.log10(f), dB(1 / Math.hypot(1, f / FC5))]; }), label: 'yüksüz' }, { pts: Array.from({ length: 121 }, (_, i) => { const f = 10 ** (1.5 + i / 48); return [Math.log10(f), dB(0.5 / Math.hypot(1, f / (2 * FC5)))]; }), label: '1 kΩ yüklü' }], x0: 1.5, x1: 4, y0: -24, y1: 2, xlabel: 'log₁₀ f (Hz)', ylabel: 'kazanç (dB)', hlines: [{ y: -3, label: '−3 dB' }], vlines: [{ x: Math.log10(FC5), label: 'f_c' }] }), caption: `R = 1 kΩ, C = 100 nF: f_c ≈ ${fmt(FC5, 0)} Hz. Kesimin üstünde eğim −20 dB/dekat (−6 dB/oktav). Yük bağlanınca geçirme bandı −6 dB’ye iner, köşe 2·f_c’ye kayar.` },
      { fig: phaseFig, caption: 'Aynı devrenin faz eğrisi. Yüksüz devrede −45° tam f_c’de; yük bağlanınca −45° noktası da 2·f_c’ye kayar.' },
      { h: 'Ölçme yöntemi' },
      { p: 'Kazanç, **giriş kapısında ölçülen** V₁’e göre tanımlanır, jeneratörün kadranındaki değere göre değil. Jeneratörün 50 Ω’luk çıkış direnci yüzünden uç gerilimi frekansla değişir (yüksek frekansta devre daha çok akım çeker); V₁’i her frekansta yeniden ölçersen bu etki oranda sadeleşir ve f_c yalnızca devrenin R’si ile belirlenir. Her noktada: frekansı ayarla → V₁ ve V₂’yi oku → oranı dB’ye çevir → fazı osiloskoptan al.' },
      { p: 'Yük bağlanınca çıkış kapısının gerisini Thevenin eşdeğerine indir: kondansatörün gördüğü kaynak V₁·R_L/(R + R_L), iç direnci R ‖ R_L olur. Aynı RC formülü bu yeni değerlerle uygulanınca aşağıdaki yüklü transfer fonksiyonu çıkar.' },
      { box: 'tip', text: 'Noktaları elle toplamak yerine osiloskop panelindeki **Frekans taraması (Bode)** düğmesi aynı ölçümü otomatik yapar (CH1 giriş, CH2 çıkış). Önce birkaç noktayı elle ölç, sonra taramayla karşılaştır.' },
      { box: 'warn', text: 'Transfer fonksiyonu sonlandırmaya bağlıdır: çıkışa R_L bağlanırsa H = [R_L/(R + R_L)] / (1 + jωC·(R ‖ R_L)) olur. Bir iki kapılının “kazancı” söylenirken yük mutlaka belirtilir. Sinyal jeneratörü bu simülatörde en çok 5 kHz verir; daha yüksek dekatlar ölçülemez.' },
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
      { recap: ['İki kapılı devre kapı büyüklükleriyle tanımlanır; yüksüz gerilim kazancı H = z₂₁/z₁₁ = 1/(1 + jf/f_c).', 'A_dB = 20·log(V₂/V₁); −3 dB’de |H| = 1/√2 ve faz −45°.', 'Kesimin üstünde eğim −20 dB/dekat: frekans 10 kat artınca kazanç 20 dB düşer.', 'V₁ ve V₂ aynı frekansta, aynı türde (RMS), kapıların kendisinde ölçülür: kaynak direnci orandan düşer.', 'Yük sonlandırması hem geçirme bandı kazancını hem köşe frekansını değiştirir.'] },
      {
        check: [
          { q: '−40 dB kazanç kaç katlık gerilim oranıdır?', a: '10^(−40/20) = 0,01: çıkış girişin yüzde biridir.' },
          { q: 'Birinci derece alçak geçirende f = 3·f_c’de kazanç ve faz yaklaşık nedir?', a: '|H| = 1/√10 ≈ 0,316 → −10 dB; faz −arctan 3 ≈ −71,6°.' },
          { q: 'Filtrenin −3 dB noktasında çıkış gücü girişteki duruma göre ne olur?', a: 'Yarıya iner: gerilim oranı 1/√2 ise güç oranı 1/2’dir (10·log 0,5 ≈ −3 dB).' },
          { q: 'Aynı RC devreyi 600 Ω çıkışlı bir jeneratörle sürersen ve V₁’i devrenin girişinde ölçersen ölçülen f_c değişir mi?', a: 'Değişmez; oran kapıda alındığı için kaynak direnci sadeleşir. Kazancı jeneratör kadranına göre hesaplasaydın f_c = 1/(2π(R + 600 Ω)C)’ye düşerdi.' },
          { q: 'Bir devrede kesimin üstünde −40 dB/dekat eğim ölçtün. Bu ne anlatır?', a: 'İkinci dereceden bir filtre: art arda iki RC kesimi ya da bir LC devresi gibi iki enerji depolayan elemanlı bir yapı.' },
        ],
      },
    ],
};
