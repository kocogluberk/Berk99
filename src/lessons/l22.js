// Seviye 22 — Devre Teorisi ve Ölçme Laboratuvarı (üniversite)
// Ölçme tekniği: aletin yükleme etkisi, Wheatstone köprüsü (sıfır ve sapma yöntemi), tolerans ve belirsizlik
// yayılımı, osiloskopla tepe/RMS/periyot/faz ölçümü, iki kapılı devrede kazanç (dB) ve kesim frekansı.
import { lab, first, comps, scopePP, plot, sketch, sym, byLabel, ARROW_DEF, loopSketch } from './kit.js';
import { phaseDeg } from './l16.js';
import { scopeFreq } from './l18.js';

import { MM_SHUNT_MA, MM_SHUNT_10A, MM_FUSE_MA, scopeRin } from '../parts/instruments.js';
import { WIRE_RESISTANCE } from '../sim/solver.js';

const fmt = (v, d = 2) => v.toFixed(d).replace('.', ',');
/** İşaretli biçim: eksi için uzun eksi işareti */
const sfmt = (v, d = 2) => (v < 0 ? '−' : '') + fmt(Math.abs(v), d);
const GEN_R = 50; // sinyal jeneratörünün çıkış direnci
const RM_V = 1e7; // voltmetre ve multimetrenin (V kademesi) iç direnci
const RM_A = 0.01; // multimetrenin 10A jakındaki şönt direnci (VΩmA jakı: 0,1 Ω, 400 mA sigortalı)
const par = (a, b) => (a * b) / (a + b);
const dB = (k) => 20 * Math.log10(k);

/** İşaretli voltmetre okuması (+ uç − uca göre) */
const vm = (x, label) => {
  const m = comps(x, 'voltmeter').find((c) => c.label === label);
  return x.sim.result?.comp.get(m?.id)?.V ?? 0;
};
/** Etiketli multimetrenin okuması */
const mm = (x, label) => {
  const m = comps(x, 'multimeter').find((c) => c.label === label);
  return x.sim.result?.comp.get(m?.id)?.reading?.value ?? 0;
};
const fgen = (x) => first(x, 'funcgen');
const res = (x, label) => byLabel(x, label)?.props.resistance ?? 0;

// 22.1: 12 V, R1 = R2 = 1 MΩ bölücü + 10 MΩ voltmetre; 1,5 V pil + 1,5 Ω yük + multimetre (A, 10A jakı, 0,01 Ω)
const V1_IDEAL = 6;
const V1_READ = (12 * par(1e6, RM_V)) / (1e6 + par(1e6, RM_V));
const E1 = ((V1_IDEAL - V1_READ) / V1_IDEAL) * 100; // %
const I1_IDEAL = 1.5 / 1.5;
const I1_READ = 1.5 / (1.5 + RM_A);
const E1A = ((I1_IDEAL - I1_READ) / I1_IDEAL) * 100; // %

// 22.2: 10 V, R1 = R2 = 10 kΩ, R3 ayarlı (başta 8,2 kΩ), R_x = NTC (10 kΩ @ 25 °C, B = 3950)
const ntc = (t) => 10000 * Math.exp(3950 * (1 / (t + 273.15) - 1 / 298.15));
const VAB0 = 10 * (8200 / 18200 - 0.5);
const RX40 = ntc(40);
const VAB40 = 10 * (0.5 - RX40 / (10000 + RX40));
const bridgeV = (x) => vm(x, 'V_AB');

// 22.3: 10 V, R1 = R2 = 10 kΩ (±%5)
const WC_MAX = (10 * 10500) / (9500 + 10500);
const RSS_MV = 5 * 0.5 * Math.hypot(0.05, 0.05) * 1000;
const WC_K01 = (((10 * 1050) / (8550 + 1050) - 1) / 1) * 100; // k = 0,1 bölücüde en kötü durum, %

// 22.4: 200 Hz, 5 V tepe, R = 10 kΩ (+50 Ω), C = 100 nF
const F4 = 200;
const FC4 = 1 / (2 * Math.PI * (10000 + GEN_R) * 0.1e-6);
const H4 = 1 / Math.hypot(1, F4 / FC4);
const VC4_RMS = (5 / Math.SQRT2) * H4;
const PH4 = (Math.atan(F4 / FC4) * 180) / Math.PI;
const DT4 = (PH4 / 360) * (1000 / F4); // ms

// 22.5: R = 1 kΩ, C = 100 nF; kazanç jeneratör ucunda ÖLÇÜLEN girişe göre → 50 Ω hesaba girmez
const FC5 = 1 / (2 * Math.PI * 1000 * 0.1e-6);
const G5K = dB(1 / Math.hypot(1, 5000 / FC5));
const gainDb = (x) => {
  const vi = mm(x, 'V_giriş (RMS)');
  const vo = mm(x, 'V_çıkış (RMS)');
  return vi > 1e-6 && vo > 1e-9 ? dB(vo / vi) : -200;
};

// ------------------------------------------------ konu anlatımı örnekleri (sayılar koddan üretilir)
const RIN1 = scopeRin(1); // osiloskop ×1 prob
const RIN10 = scopeRin(10); // ×10 prob
// 22.1 Örnek 1: 10 V, 100 kΩ + 100 kΩ bölücü, 10 MΩ voltmetre
const E11_RTH = par(100e3, 100e3);
const E11_V = (5 * RM_V) / (E11_RTH + RM_V);
const E11_ERR = (100 * E11_RTH) / (E11_RTH + RM_V);
// 22.1 Örnek 2: V_th = 2 V, R_th = 200 kΩ algılayıcı çıkışı, osiloskop ×1 ve ×10
const E12_RTH = 200e3;
const E12_V1 = (2 * RIN1) / (E12_RTH + RIN1);
const E12_V10 = (2 * RIN10) / (E12_RTH + RIN10);
const E12_FIX = (E12_V1 * (E12_RTH + RIN1)) / RIN1; // düzeltilmiş değer
// 22.1 Örnek 3: uygulamadaki pil devresi, yük 3 Ω; üç kablo × 1 mΩ
const E13_RL = 3;
const E13_W = 3 * WIRE_RESISTANCE;
const E13_IMA = 1.5 / (E13_RL + MM_SHUNT_MA + E13_W);
const E13_I10 = 1.5 / (E13_RL + MM_SHUNT_10A + E13_W);
const E13_ERR = ((1.5 / E13_RL - E13_I10) / (1.5 / E13_RL)) * 100;
// 22.1 kendini sına: 4,90 V okuma, R_th = 200 kΩ, R_m = 10 MΩ
const C1_FIX = (4.9 * (200e3 + RM_V)) / RM_V;
const C1_ISHORT = 12 / (0.01 + MM_SHUNT_10A + 2 * WIRE_RESISTANCE); // güç kaynağı iç direnci 0,01 Ω

// 22.2 Örnek 1: R1 = 2 kΩ, R2 = 5 kΩ, denge R3 = 1,36 kΩ
const E21_RX = (1360 * 5000) / 2000;
// 22.2 Örnek 2: 350 Ω gerinim ölçer, GF = 2, ε = 500 µm/m, V_s = 5 V
const E22_X = 2 * 500e-6;
const E22_APX = ((5 * E22_X) / 4) * 1000; // mV
const E22_EX = ((5 * E22_X) / (2 * (2 + E22_X))) * 1000; // mV
// 22.2 Örnek 3: uygulama köprüsü 25 °C’de dengeli (R3 = 10 kΩ), NTC 30 °C
const E23_RX = ntc(30);
const E23_VB = (10 * E23_RX) / (10000 + E23_RX);
const E23_VAB = 5 - E23_VB;
const E23_APX = (10 * (10000 - E23_RX)) / 40000;
const RTH_BR = par(10000, 8200) + par(10000, 10000); // A–B arasından görülen direnç (başlangıç)

// 22.3 Örnek 1: P = V·I, V = 12,0 V ± 0,1 V, I = 0,500 A ± 0,005 A
const E31_EV = (0.1 / 12) * 100;
const E31_EI = (0.005 / 0.5) * 100;
const E31_WC = E31_EV + E31_EI;
const E31_RSS = Math.hypot(E31_EV, E31_EI);
// 22.3 Örnek 2: ±(%0,8 + 3 sayım), 0,01 V çözünürlük
const E32_U = 0.008 * 3.3 + 3 * 0.01;
const E32_U05 = 0.008 * 0.5 + 3 * 0.01;
// 22.3 Örnek 3: V_s = 10 V ± %0,5, R1 = R2 = 10 kΩ ± %1
const E33_WC = 0.5 + 0.5 * 2 * 1; // %
const E33_EXACT = (((10.05 * 10100) / (9900 + 10100) - 5) / 5) * 100;
const E33_RSS = Math.hypot(0.5, 0.5 * 1, 0.5 * 1);

// 22.4 Örnek 1: 0,5 ms/bölme, periyot 3,2 bölme; 0,5 V/bölme, V_tt 5,6 bölme
const E41_T = 3.2 * 0.5; // ms
const E41_F = 1000 / E41_T;
const E41_VTT = 5.6 * 0.5;
const E41_RMS = E41_VTT / (2 * Math.SQRT2);
// 22.4 Örnek 2: f = 400 Hz, Δt = 0,30 ms geride, R = 4,7 kΩ → C?
const E42_PH = 360 * 0.3e-3 * 400;
const E42_FC = 400 / Math.tan((E42_PH * Math.PI) / 180);
const E42_C = 1 / (2 * Math.PI * 4700 * E42_FC); // F
// 22.4 Örnek 3: uygulama devresi 100 Hz’de, sonra 1 V DC kayma
const E43_H = 1 / Math.hypot(1, 100 / FC4);
const E43_RMS = (5 / Math.SQRT2) * E43_H;
const E43_PH = (Math.atan(100 / FC4) * 180) / Math.PI;
const E43_DT = (E43_PH / 360) * 10; // ms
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

export const L22 = [
  // ------------------------------------------------------------------ 22.1
  {
    id: 'l22-yukleme',
    level: 22,
    title: '22.1 Ölçü aletinin yükleme etkisi',
    tagline: 'Alet, ölçtüğü devreyi değiştirir',
    duration: '35 dk',
    parts: ['Ayarlı güç kaynağı (12 V)', 'Dirençler (2 × 1 MΩ)', 'Voltmetre (10 MΩ)', 'Pil (1,5 V)', 'Yük direnci (1,5 Ω)', 'Multimetre (A kademesi)'],
    goals: ['Voltmetrenin iç direncinin ölçülen düğümü nasıl yüklediğini Thevenin eşdeğeriyle hesaplamak', 'Ampermetrenin şönt direncinin araya girme (insertion) hatasını bulmak', 'Yükleme hatasını önceden kestirip kabul edilebilir sınıra indirecek devre empedansını seçmek'],
    theory: [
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
    setup() {
      const L = lab();
      const ps = L.add('dcsupply', { voltage: 12 }, -13, -2, 1);
      const g = L.add('ground', {}, -13, 5);
      const r1 = L.add('resistor', { resistance: 1e6, kind: 'metal', tolerance: 1 }, -7, -7);
      const r2 = L.add('resistor', { resistance: 1e6, kind: 'metal', tolerance: 1 }, -3, -2, 1);
      const v = L.add('voltmeter', {}, 2, -2, 1);
      ps.label = 'V_s';
      r1.label = 'R1';
      r2.label = 'R2';
      v.label = 'V_çıkış';
      L.wire(L.T(ps, '+'), L.T(r1, 0), 'red');
      L.wire(L.T(r1, 1), L.T(r2, 0), 'orange');
      L.wire(L.T(r2, 1), L.T(ps, '−'), 'black');
      L.wire(L.T(ps, '−'), L.T(g, 0), 'black');
      L.wire(L.T(v, '+'), L.T(r2, 0), 'blue');
      L.wire(L.T(v, '−'), L.T(r2, 1), 'black');
      // ikinci deney: düşük dirençli kolda akım ölçümü
      const b = L.add('battery', { voltage: 1.5, internalR: 0 }, 8, -2, 1);
      const m = L.add('multimeter', { mode: 'a' }, 13, -7);
      const rl = L.add('resistor', { resistance: 1.5, ratedPower: 5, kind: 'wire' }, 18, -2, 1);
      b.label = 'Pil 1,5 V';
      m.label = 'A (multimetre)';
      rl.label = 'R_yük';
      L.wire(L.T(b, '+'), L.T(m, 2), 'red'); // ≈ 1 A: 10A jakı
      L.wire(L.T(m, 1), L.T(rl, 0), 'orange');
      L.wire(L.T(rl, 1), L.T(b, '−'), 'black');
      L.note('Deney A: 12 V → R1 → R2 bölücüsü, voltmetre R2 üzerinde', -6, 9);
      L.note('Deney B: 1,5 V pil → multimetre (A, 10A jakı) → R_yük = 1,5 Ω', 13, 9);
      return L.c;
    },
    setupText: 'Solda **12 V** kaynağa bağlı **R1 = R2 = 1 MΩ** gerilim bölücü ve çıkışını ölçen voltmetre (ideal değer 6 V). Sağda bağımsız ikinci deney: **1,5 V** pil, seri bağlı multimetre (A kademesi, kırmızı uç **10A** jakında) ve **1,5 Ω** yük (ideal akım 1 A).',
    steps: [
      { kind: 'calc', text: 'Deney A: voltmetrenin iç direnci 10 MΩ. R2 ‖ R_m’yi hesaba katarak voltmetrenin **okuyacağı** gerilimi bul (V).', unit: 'V', answer: V1_READ, tol: 0.01, why: `R2 ‖ R_m = 1 M ‖ 10 M ≈ 909,1 kΩ → V = 12 · 909,1 / 1909,1 ≈ ${fmt(V1_READ, 3)} V. Thevenin yoluyla: V_th = 6 V, R_th = 500 kΩ → 6 · 10 / 10,5.` },
      { kind: 'measure', text: 'Voltmetre gerçekte kaç volt gösteriyor?', unit: 'V', answer: (x) => vm(x, 'V_çıkış'), tol: 0.01, abs: 0.01, why: 'Hesapla aynı: alet ideal 6 V’u değil, kendisinin de parçası olduğu devrenin gerilimini ölçer.' },
      { kind: 'calc', text: 'Yükleme hatası ideal değerin yüzde kaçı? (mutlak değer, %)', unit: '%', answer: E1, tol: 0.03, why: `R_th / (R_th + R_m) = 0,5 / 10,5 ≈ %${fmt(E1)}. Aynı sonuç: (6 − ${fmt(V1_READ, 3)}) / 6.` },
      { text: 'Bölme oranını (1/2) bozmadan, **R1 ve R2’yi eşit tutarak** değiştir: voltmetre 6 V’u en çok **%0,5** hatayla okusun.', hint: 'Hata = R_th / (R_th + 10 MΩ) ≤ 0,005 → R_th ≤ ≈ 50 kΩ → R1 = R2 ≤ 100 kΩ. Örneğin 10 kΩ + 10 kΩ.', check: (x) => { const a = res(x, 'R1'); return a >= 100 && a === res(x, 'R2') && Math.abs(vm(x, 'V_çıkış') - V1_IDEAL) <= 0.005 * V1_IDEAL; }, why: 'Düğümün Thevenin direnci alet direncinin en az 200’de birine indi. Bedeli: bölücü kaynaktan daha çok akım çeker; tasarım, yükleme hatası ile boşta akım arasında bir uzlaşmadır.' },
      { kind: 'measure', text: 'Deney B: multimetre kaç **amper** gösteriyor?', unit: 'A', answer: (x) => Math.abs(mm(x, 'A (multimetre)')), tol: 0.01, abs: 0.005, why: `10A jakının 0,01 Ω şöntü devreye seri girer: I = 1,5 / (1,5 + 0,01) ≈ ${fmt(I1_READ, 3)} A; alet yokken 1 A akardı. (Simülasyonda her bağlantı kablosu 1 mΩ’dur; üç kabloyla okuma ≈ 0,991 A çıkar.)` },
      { kind: 'predict', text: 'Kırmızı uç 10A yerine **VΩmA** jakına takılsaydı ne olurdu?', options: ['Daha hassas ölçerdi, sakıncası yok', '≈ 0,94 A akar, 400 mA sigortası atar ve ekranda FUSE yazar', 'Alet gerilim ölçmeye başlardı'], answer: 1, why: 'VΩmA jakının şöntü 0,1 Ω’dur: I = 1,5 / 1,6 ≈ 0,94 A > 400 mA. Sigorta atınca kol açılır, akım kesilir. Beklenen akım belli değilse ölçüme **her zaman 10A jakından** başlanır.' },
      { kind: 'calc', text: 'Ampermetrenin araya girme hatası yüzde kaç? (mutlak değer, %)', unit: '%', answer: E1A, tol: 0.03, why: `R_A / (R_yük + R_A) = 0,01 / 1,51 ≈ %${fmt(E1A)}. Şönt üzerinde ≈ 10 mV düşer (“burden voltage”). VΩmA jakının 0,1 Ω şöntüyle aynı devrede hata 0,1 / 1,6 ≈ %6,3 olurdu: küçük şönt, küçük hata. Hata aletin direncine değil, **aletin direncinin devre direncine oranına** bağlıdır: aynı 0,1 Ω, 120 Ω’luk bir yükte yalnızca %0,08 hata yapar.` },
    ],
    quiz: [
      { q: 'Thevenin direnci 100 kΩ olan bir düğüm 10 MΩ’luk voltmetreyle ölçülüyor. Yükleme hatası yaklaşık?', options: ['−%0,1', '−%1', '−%10', '+%1'], answer: 1, explain: '100 k / (100 k + 10 M) ≈ %0,99; alet eksik okur.' },
      { q: 'Aynı 100 kΩ’luk düğüm 1 MΩ girişli osiloskopla ölçülürse hata?', options: ['≈ −%1', '≈ −%9', '≈ −%50', 'Sıfır'], answer: 1, explain: '100 k / 1,1 M ≈ %9,1: osiloskop, multimetreden on kat daha çok yükler.' },
      { q: 'Ampermetrenin şönt direnci neden olabildiğince küçük yapılır?', options: ['Daha çok akım çeksin diye', 'Seri girdiği kolun toplam direncini ve akımını değiştirmesin diye', 'Gerilimi yükseltmek için', 'Aleti korumak için'], answer: 1, explain: 'I = V/(R + R_A): R_A ≪ R olmalıdır.' },
      { q: 'Yükleme hatası hangi tür hatadır?', options: ['Rastgele hata; tekrar ölçünce ortalamada kaybolur', 'Sistematik hata; hesaplanıp düzeltilebilir', 'Okuma (paralaks) hatası', 'Kuantalama hatası'], answer: 1, explain: 'Her ölçümde aynı yönde ve aynı oranda ortaya çıkar; R_th ve R_m bilinirse düzeltilir.' },
    ],
    summary: ['Voltmetre R_m’yi paralel, ampermetre R_A’yı seri bağlar: alet devrenin parçasıdır.', 'Voltmetre hatası −R_th/(R_th + R_m); ampermetre hatası −R_A/(R_th + R_A).', 'Kural: R_m ≥ 100·R_th ve R_A ≤ R_th/100 ise hata %1’in altındadır.', 'Yükleme sistematiktir: önceden hesaplanır, gerekirse ölçüm sonucu düzeltilir.'],
  },

  // ------------------------------------------------------------------ 22.2
  {
    id: 'l22-wheatstone',
    level: 22,
    title: '22.2 Wheatstone köprüsü: sıfır ve sapma yöntemi',
    tagline: 'Bilinmeyeni, bilinenle dengeleyerek ölç',
    duration: '40 dk',
    parts: ['Ayarlı güç kaynağı (10 V)', 'Oran dirençleri (2 × 10 kΩ, ±%1)', 'Ayarlı kol R3', 'NTC termistör (R_x)', 'Voltmetre (köprü dedektörü)'],
    goals: ['Köprünün denge koşulunu türetmek ve bilinmeyen direnci sıfır yöntemiyle bulmak', 'Dengesiz köprünün çıkış gerilimini hesaplayıp sapma yöntemiyle direnç değişimini ölçmek', 'Sıfır yönteminin neden kaynak geriliminden ve dedektör kalibrasyonundan bağımsız olduğunu açıklamak'],
    theory: [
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
    setup() {
      const L = lab();
      const ps = L.add('dcsupply', { voltage: 10 }, -13, 0, 1);
      const g = L.add('ground', {}, -13, 7);
      const r1 = L.add('resistor', { resistance: 10000, kind: 'metal', tolerance: 1 }, -6, -4, 1);
      const r3 = L.add('resistor', { resistance: 8200, kind: 'metal', tolerance: 1 }, -6, 4, 1);
      const r2 = L.add('resistor', { resistance: 10000, kind: 'metal', tolerance: 1 }, 6, -4, 1);
      const th = L.add('ntc', { temperature: 25 }, 6, 4, 1);
      const v = L.add('voltmeter', {}, 0, 0);
      ps.label = 'V_s';
      r1.label = 'R1';
      r2.label = 'R2';
      r3.label = 'R3 (ayarlı)';
      th.label = 'R_x (NTC)';
      v.label = 'V_AB';
      L.wire(L.T(ps, '+'), L.T(r1, 0), 'red');
      L.wire(L.T(r1, 0), L.T(r2, 0), 'red');
      L.wire(L.T(r1, 1), L.T(r3, 0), 'orange');
      L.wire(L.T(r2, 1), L.T(th, 0), 'green');
      L.wire(L.T(r3, 1), L.T(ps, '−'), 'black');
      L.wire(L.T(th, 1), L.T(r3, 1), 'black');
      L.wire(L.T(ps, '−'), L.T(g, 0), 'black');
      L.wire(L.T(v, '+'), L.T(r1, 1), 'orange');
      L.wire(L.T(v, '−'), L.T(r2, 1), 'green');
      L.note('A: R1–R3 ortak noktası · B: R2–R_x ortak noktası · V_AB = V_A − V_B', 0, -9);
      return L.c;
    },
    setupText: '10 V’luk köprü: sol kol **R1 = 10 kΩ** (üst) ve **R3 = 8,2 kΩ** (alt, ayarlı standart), sağ kol **R2 = 10 kΩ** (üst) ve **R_x = NTC** (alt, şu an 25 °C). Voltmetrenin + ucu A’da, − ucu B’de: V_AB’yi **işaretiyle** gösterir.',
    steps: [
      { kind: 'calc', text: 'Başlangıçta (R3 = 8,2 kΩ, R_x = 10 kΩ) köprü çıkışı V_AB = V_A − V_B kaç volt? (işaretiyle)', unit: 'V', answer: VAB0, tol: 0.03, why: `V_A = 10 · 8,2 / 18,2 ≈ 4,505 V; V_B = 5,000 V → V_AB ≈ ${fmt(VAB0, 3)} V.` },
      { kind: 'measure', text: 'Voltmetrede V_AB kaç volt? (işaretiyle)', unit: 'V', answer: bridgeV, tol: 0.02, abs: 0.005, why: 'Hesabın binde biri kadar altında: 10 MΩ’luk voltmetre, A–B arasından görülen ≈ 9,5 kΩ’luk Thevenin direncini çok az yükler. Dengede bu etki tümüyle kaybolur.' },
      { text: '**R3’ü ayarlayarak** köprüyü dengele: |V_AB| ≤ 10 mV.', hint: 'R3 / R1 = R_x / R2 → R3 = 10 kΩ. Denge yakınında V_AB, R3’ün her 1 Ω’u için ≈ 0,25 mV değişir.', check: (x) => Math.abs(bridgeV(x)) <= 0.01, why: 'Dengede R_x = R3 · R2 / R1 = 10 kΩ: termistörün 25 °C’deki direncini, kaynak gerilimini hiç kullanmadan ölçtün.' },
      { text: 'Termistörü ısıt: NTC’nin sıcaklığını **40 °C** yap (R3’e dokunma).', hint: 'NTC’yi seç → Sıcaklık → 40 °C.', check: (x) => first(x, 'ntc')?.props.temperature === 40 && Math.abs(bridgeV(x)) > 0.1, why: 'R_x küçüldü, V_B düştü, köprü dengeden çıktı: V_AB artık sıcaklığın bir ölçüsü (sapma yöntemi).' },
      { kind: 'measure', text: '40 °C’de dengesizlik gerilimi V_AB kaç volt?', unit: 'V', answer: bridgeV, tol: 0.02, abs: 0.005, why: `V_B = 10 · R_x / (10 k + R_x) ≈ ${fmt(5 - VAB40, 3)} V → V_AB = 5 − V_B ≈ ${fmt(VAB40, 3)} V. Değişim büyük (ΔR/R ≈ −%47) olduğu için V_s·ΔR/4R yaklaşımı burada kullanılamaz.` },
      { kind: 'calc', text: 'Ölçtüğün V_AB’den R_x’i hesapla (Ω). V_B = 5 − V_AB, R_x = R2 · V_B / (V_s − V_B).', unit: 'Ω', answer: RX40, tol: 0.03, why: `V_B ≈ ${fmt(5 - VAB40, 3)} V → R_x = 10 k · ${fmt(5 - VAB40, 3)} / ${fmt(5 + VAB40, 3)} ≈ ${fmt(RX40, 0)} Ω. Bu sonuç V_s’nin tam 10 V ve voltmetrenin kalibreli olmasına dayanır.` },
      { text: 'Şimdi aynı direnci **sıfır yöntemiyle** ölç: R3’ü ayarlayıp 40 °C’de köprüyü yeniden dengele (|V_AB| ≤ 10 mV).', hint: `V_AB > 0 ise R3 büyüktür, azalt. Denge R3 = R_x ≈ ${Math.round(RX40)} Ω’da (±20 Ω).`, check: (x) => first(x, 'ntc')?.props.temperature === 40 && Math.abs(bridgeV(x)) <= 0.01, why: `R3 ≈ ${fmt(RX40, 0)} Ω = R_x: iki yöntem aynı değeri verdi. Sıfır yönteminde sonucu yalnızca R1, R2, R3 belirler.` },
    ],
    quiz: [
      { q: 'R1 = 1 kΩ, R2 = 10 kΩ, denge R3 = 472 Ω’da sağlandı. R_x?', options: ['47,2 Ω', '472 Ω', '4,72 kΩ', '21,2 kΩ'], answer: 2, explain: 'R_x = R3 · R2 / R1 = 472 · 10 = 4,72 kΩ.' },
      { q: 'Dengedeki köprüde kaynak gerilimi %10 düşerse dedektör?', options: ['%10 sapar', 'Sıfırda kalır', 'Ters yönde sapar', 'Tam skala sapar'], answer: 1, explain: 'Denge koşulu yalnızca direnç oranlarına bağlıdır; V_s çarpan olarak girer ve 0 · V_s = 0.' },
      { q: 'Eşit kollu 5 V’luk köprüde bir kol %1 artarsa |V_AB| yaklaşık?', options: ['50 mV', '12,5 mV', '5 mV', '1,25 mV'], answer: 1, explain: 'V_s · ΔR / (4R) = 5 · 0,01 / 4 = 12,5 mV.' },
      { q: 'Sıfır yönteminde dedektörün iç direnci sonucu neden etkilemez?', options: ['Çok büyük olduğu için', 'Dengede dedektörden akım geçmediği için', 'Kaynak ideal olduğu için', 'R3 çok küçük olduğu için'], answer: 1, explain: 'V_AB = 0 iken dedektör akımı sıfırdır; yükleme etkisi yoktur.' },
    ],
    summary: ['Köprü iki bölücünün farkıdır: V_AB = V_s·[R3/(R1+R3) − R_x/(R2+R_x)].', 'Denge: R1·R_x = R2·R3; kaynak geriliminden ve dedektör direncinden bağımsız.', 'Sapma yöntemi: küçük değişimde |V_AB| ≈ V_s·ΔR/(4R); hızlı ama V_s ve dedektör kalibrasyonuna bağlı.', 'Algılayıcılar (NTC, gerinim ölçer, LDR) köprüyle okunur.'],
  },

  // ------------------------------------------------------------------ 22.3
  {
    id: 'l22-belirsizlik',
    level: 22,
    title: '22.3 Ölçme hatası, tolerans ve belirsizlik yayılımı',
    tagline: 'Sonuç, belirsizliğiyle birlikte anlamlıdır',
    duration: '35 dk',
    parts: ['Ayarlı güç kaynağı (10 V)', 'Dirençler (2 × 10 kΩ, ±%5)', 'Voltmetre'],
    goals: ['Mutlak ve bağıl hatayı, sistematik ve rastgele hatayı ayırt etmek', 'Eleman toleranslarının çıkış büyüklüğüne yayılımını duyarlılık katsayılarıyla hesaplamak', 'En kötü durum ile istatistiksel (karesel toplam) belirsizliği karşılaştırmak'],
    theory: [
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
    setup() {
      const L = lab();
      const ps = L.add('dcsupply', { voltage: 10 }, -11, 0, 1);
      const g = L.add('ground', {}, -11, 7);
      const r1 = L.add('resistor', { resistance: 10000 }, -4, -5);
      const r2 = L.add('resistor', { resistance: 10000 }, 2, 0, 1);
      const v = L.add('voltmeter', {}, 8, 0, 1);
      ps.label = 'V_s';
      r1.label = 'R1';
      r2.label = 'R2';
      v.label = 'V_çıkış';
      L.wire(L.T(ps, '+'), L.T(r1, 0), 'red');
      L.wire(L.T(r1, 1), L.T(r2, 0), 'orange');
      L.wire(L.T(r2, 1), L.T(ps, '−'), 'black');
      L.wire(L.T(ps, '−'), L.T(g, 0), 'black');
      L.wire(L.T(v, '+'), L.T(r2, 0), 'blue');
      L.wire(L.T(v, '−'), L.T(r2, 1), 'black');
      L.note('Anma değerleri: R1 = R2 = 10 kΩ, karbon film ±%5', 0, -9);
      return L.c;
    },
    setupText: '10 V kaynak, **R1 = R2 = 10 kΩ (±%5 karbon film)** gerilim bölücü ve çıkışı ölçen voltmetre. Anma çıkışı 5 V. Soru: seri üretimde bu çıkış hangi aralıkta kalır?',
    steps: [
      { kind: 'calc', text: 'Dirençler ±%5 sınırlarında serbestçe sapabiliyorsa çıkışın alabileceği **en büyük** değer kaç volt?', unit: 'V', answer: WC_MAX, tol: 0.005, why: `En kötü köşe: R2 = 10,5 kΩ (+%5), R1 = 9,5 kΩ (−%5) → 10 · 10,5 / 20 = ${fmt(WC_MAX)} V. Formülle: (1 − k)·2t = 0,5 · %10 = %5.` },
      { text: 'Bu en kötü durumu devrede kur: R1’i −%5, R2’yi +%5 sınırına çek.', hint: 'R1 = 9500 Ω, R2 = 10500 Ω.', check: (x) => Math.abs(res(x, 'R1') - 9500) <= 1 && Math.abs(res(x, 'R2') - 10500) <= 1, why: 'Köşe analizi: n eleman için 2ⁿ köşe vardır; çıkışın her elemana göre türevinin işareti, hangi köşenin en kötü olduğunu söyler.' },
      { kind: 'measure', text: 'En kötü durumda voltmetre kaç volt gösteriyor?', unit: 'V', answer: (x) => vm(x, 'V_çıkış'), tol: 0.005, abs: 0.005, why: `≈ ${fmt(WC_MAX)} V (voltmetrenin yüklemesi yalnızca ≈ %0,05: R_th ≈ 5 kΩ ≪ 10 MΩ). Anma değerinden +%5 sapma.` },
      { kind: 'calc', text: 'İki sapma bağımsızsa karesel toplam (RSS) belirsizliği kaç **mV**? u = V_ç · (1 − k) · √(t₁² + t₂²)', unit: 'mV', answer: RSS_MV, tol: 0.03, why: `5 V · 0,5 · √(0,05² + 0,05²) = 5 · 0,5 · 0,0707 ≈ ${fmt(RSS_MV, 0)} mV; en kötü durumun (250 mV) 1/√2’si.` },
      { kind: 'calc', text: 'Aynı ±%5 dirençlerle 10:1 bölücü kurulsaydı (R1 = 9 kΩ, R2 = 1 kΩ, k = 0,1) çıkışın en kötü durum bağıl hatası yüzde kaç olurdu?', unit: '%', answer: WC_K01, tol: 0.06, why: `Birinci derece: (1 − k)·2t = 0,9 · %10 = %9. Tam hesap: 10 · 1,05 / (8,55 + 1,05) = 1,0938 V → +%${fmt(WC_K01)}. Küçük oranlarda hata toleransların toplamına yaklaşır.` },
      { text: 'Tasarımı iyileştir: R1 ve R2’yi yeniden **10 kΩ** yap ve ikisini de **metal film (±%1)** seç.', hint: 'Direnci seç → Tip: Metal film (±%1) → Direnç: 10 kΩ. İki direnç için de.', check: (x) => ['R1', 'R2'].every((n) => byLabel(x, n)?.props.tolerance === 1 && Math.abs(res(x, n) - 10000) <= 1), why: 'En kötü durum artık ±%1: 5,00 V ± 0,05 V. Belirsizlik bütçesinde en büyük katkıyı veren kalemi küçültmek, alet değiştirmekten daha etkilidir.' },
      { kind: 'predict', text: 'Aynı makaradan çıkan iki direnç ısınınca ikisi de %2 artarsa çıkış gerilimi?', options: ['%2 artar', '%1 artar', 'Değişmez', '%2 azalır'], answer: 2, why: 'k = R2/(R1 + R2) yalnızca orana bağlıdır; ortak sapma sadeleşir. Hassas bölücülerde bu yüzden eşlenmiş (aynı gövdede) direnç dizileri kullanılır.' },
    ],
    quiz: [
      { q: 'Gerçek değeri 5,00 V olan gerilim 4,90 V ölçüldü. Bağıl hata?', options: ['−%2', '+%2', '−%0,1', '−%10'], answer: 0, explain: '(4,90 − 5,00) / 5,00 = −0,02.' },
      { q: 'P = V² / R. V ±%1, R ±%2 belirsizse P’nin en kötü durum bağıl hatası?', options: ['±%3', '±%4', '±%2', '±%5'], answer: 1, explain: 'Üs çarpan olarak gelir: 2·%1 + %2 = %4.' },
      { q: 'Aynı ölçüm 100 kez tekrarlanıp ortalaması alınırsa hangi hata küçülür?', options: ['Sistematik hata', 'Rastgele hata (√N kat)', 'Yükleme hatası', 'Kalibrasyon hatası'], answer: 1, explain: 'Ortalamanın standart sapması σ/√N; sistematik hata ortalamayla gitmez.' },
      { q: '±(%0,5 + 2 sayım) doğruluklu, 0,01 V çözünürlüklü multimetre 10,00 V okuyor. Belirsizlik?', options: ['±0,05 V', '±0,07 V', '±0,02 V', '±0,5 V'], answer: 1, explain: '%0,5 · 10 = 0,05 V; 2 sayım = 0,02 V; toplam ±0,07 V.' },
    ],
    summary: ['Mutlak hata Δx, bağıl hata Δx/x; sonuç daima belirsizliğiyle yazılır.', 'Yayılım: Δy ≈ Σ(∂f/∂xᵢ)Δxᵢ; çarpım/bölümde bağıl, toplam/farkta mutlak hatalar toplanır.', 'Bölücüde ΔV/V ≈ (1 − k)(ε₂ − ε₁): ortak sapma sadeleşir, zıt sapma en kötü durumdur.', 'En kötü durum güvenli ama kötümser; RSS bağımsız sapmalar için gerçekçi tahmindir.'],
  },

  // ------------------------------------------------------------------ 22.4
  {
    id: 'l22-osiloskop',
    level: 22,
    title: '22.4 Osiloskopla ölçme: tepe, RMS, periyot ve faz farkı',
    tagline: 'Ekrandaki eğriden sayıya',
    duration: '40 dk',
    parts: ['Sinyal jeneratörü (sinüs, 200 Hz)', 'Direnç (10 kΩ)', 'Kondansatör (100 nF)', 'Osiloskop (2 kanal)', 'Multimetre (V∿)'],
    goals: ['Zaman tabanını ölçülecek sinyale göre seçmek ve periyodu, frekansı okumak', 'Tepe, tepeden tepeye ve RMS değerleri birbirine çevirmek; DC bileşenin RMS’e katkısını hesaplamak', 'İki kanal arasındaki zaman kaymasından faz farkını bulmak'],
    theory: [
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
    setup() {
      const L = lab();
      const g = L.add('funcgen', { waveform: 'sine', freq: F4, amplitude: 5, offset: 0 }, -11, 0, 1);
      const r = L.add('resistor', { resistance: 10000, kind: 'metal', tolerance: 1 }, -4, -4);
      const c = L.add('capacitor', { capacitance: 0.1, kind: 'film' }, 3, 0, 1);
      const sc = L.add('scope', { timeDiv: 0.05, vDiv1: 2, vDiv2: 2 }, 0, 9);
      const m = L.add('multimeter', { mode: 'vac' }, 9, 0);
      r.label = 'R';
      c.label = 'C';
      m.label = 'V_C (RMS)';
      L.wire(L.T(g, 'Çıkış'), L.T(r, 0), 'red');
      L.wire(L.T(r, 1), L.T(c, 0), 'orange');
      L.wire(L.T(c, 1), L.T(g, 'GND'), 'black');
      L.wire(L.T(sc, 'CH1'), L.T(g, 'Çıkış'), 'yellow');
      L.wire(L.T(sc, 'CH2'), L.T(c, 0), 'blue');
      L.wire(L.T(sc, 'GND'), L.T(g, 'GND'), 'black');
      L.wire(L.T(m, 0), L.T(c, 0), 'blue');
      L.wire(L.T(m, 1), L.T(c, 1), 'black');
      L.note('CH1: jeneratör çıkışı · CH2: kondansatör gerilimi v_C', 0, -8);
      return L.c;
    },
    setupText: '200 Hz, 5 V tepe sinüs → **R = 10 kΩ** → **C = 100 nF**. CH1 jeneratör çıkışını, CH2 kondansatör gerilimini gösteriyor; multimetre v_C’nin RMS değerini ölçüyor. Osiloskobun zaman tabanı **50 ms/bölme**: ekranda dalga seçilemiyor.',
    steps: [
      { text: 'Osiloskobun **zaman/bölme** ayarını, ekranda **2–5 periyot** görünecek biçimde seç.', hint: 'T = 1/200 = 5 ms. 10 bölmelik ekranda 1 ms/bölme → 2 periyot, 2 ms/bölme → 4 periyot.', check: (x) => { const n = 10 * (first(x, 'scope')?.props.timeDiv ?? 0) * fgen(x).props.freq; return n >= 2 && n <= 5; }, why: '50 ms/bölmede ekrana 100 periyot sığıyordu: zaman ölçülemez. Doğru zaman tabanı ölçmenin ön koşuludur.' },
      { kind: 'measure', text: 'CH1’den bir periyodun süresini oku: T kaç **ms**?', unit: 'ms', answer: (x) => { const f = scopeFreq(x, first(x, 'scope'), 1); return f > 0 ? 1000 / f : 1000 / fgen(x).props.freq; }, tol: 0.03, why: '2 ms/bölmede bir periyot 2,5 bölme → T = 5 ms → f = 200 Hz. Jeneratör kadranıyla aynı olmalı.' },
      { kind: 'measure', text: 'CH2’de v_C’nin **tepeden tepeye** değeri V_tt kaç volt?', unit: 'V', answer: (x) => scopePP(x, first(x, 'scope'), 2) ?? 0, tol: 0.04, abs: 0.1, why: `2 · 5 V · |H| ≈ ${fmt(10 * H4)} V (osiloskobun 1 MΩ’luk girişi 10 kΩ’luk kaynağı ≈ %1 yükler: 22.1). Ekranda ≈ 3 bölme.` },
      { kind: 'calc', text: 'Bu tepeden tepeye değerden v_C’nin RMS’ini hesapla: V_rms = V_tt / (2√2) kaç volt? (yüklemesiz kuramsal değeri kullan)', unit: 'V', answer: VC4_RMS, tol: 0.03, why: `${fmt(10 * H4)} / 2,828 ≈ ${fmt(VC4_RMS, 3)} V. Aynı sonuç: (5/√2) · ${fmt(H4, 3)}.` },
      { kind: 'measure', text: 'Multimetre (V∿) v_C için kaç volt gösteriyor?', unit: 'V', answer: (x) => mm(x, 'V_C (RMS)'), tol: 0.02, abs: 0.02, why: 'Osiloskoptan hesapladığın RMS ile aynı (≈ %1 içinde): iki bağımsız aletin birbirini doğrulaması ölçmede en güçlü denetimdir.' },
      { kind: 'measure', text: 'İki kanalın sıfır geçişleri arasındaki Δt’den faz farkını bul: v_C girişten kaç **derece** geride?', unit: '°', answer: (x) => -(phaseDeg(x, first(x, 'scope'), fgen(x).props.freq) ?? 0), tol: 0.05, abs: 2, why: `Δt ≈ ${fmt(DT4)} ms → φ = 360° · ${fmt(DT4)} / 5 ≈ ${fmt(PH4, 1)}°. Kuram: arctan(f / f_c) = arctan(200 / ${fmt(FC4, 1)}).` },
      { text: 'Jeneratöre **DC kayma** ekle: frekans ve genlik aynı kalsın, multimetre **3,0 V ± 0,1 V** göstersin.', hint: `V_rms = √(V_DC² + V_ac²): 3² = V_DC² + ${fmt(VC4_RMS)}² → V_DC ≈ ${fmt(Math.sqrt(9 - VC4_RMS ** 2))} V. Kondansatör DC’de açık devredir: kayma v_C’ye (neredeyse) aynen ulaşır.`, check: (x) => { const p = fgen(x).props; const v = mm(x, 'V_C (RMS)'); return p.waveform === 'sine' && p.freq === F4 && p.amplitude === 5 && Math.abs(p.offset) >= 0.5 && Math.abs(v - 3) <= 0.1; }, why: 'DC ve AC bileşenler karesel toplanır: 2,1² + 2,2² ≈ 3,0². Filtre AC’yi 0,62’ye indirirken DC’yi geçirir; osiloskopta dalga yukarı kayar ama tepeden tepeye değeri değişmez.' },
    ],
    quiz: [
      { q: 'Zaman tabanı 0,5 ms/bölme; bir periyot 4 bölme. Frekans?', options: ['2 kHz', '500 Hz', '250 Hz', '125 Hz'], answer: 1, explain: 'T = 2 ms → f = 500 Hz.' },
      { q: 'T = 10 ms, iki dalganın sıfır geçişleri arasında 1,25 ms var. Faz farkı?', options: ['12,5°', '45°', '90°', '22,5°'], answer: 1, explain: '360° · 1,25 / 10 = 45°.' },
      { q: 'V_tt = 20 V olan üçgen dalganın RMS değeri?', options: ['7,07 V', '10 V', '5,77 V', '14,1 V'], answer: 2, explain: 'V_t = 10 V → 10/√3 ≈ 5,77 V.' },
      { q: '3 V DC üzerine 4 V RMS sinüs binmiş. Toplam RMS?', options: ['7 V', '5 V', '3,5 V', '1 V'], answer: 1, explain: '√(3² + 4²) = 5 V.' },
    ],
    summary: ['Önce ayar: ekranda 2–5 periyot, dalga dikeyde olabildiğince büyük.', 'T = bölme × zaman/bölme; φ = 360°·Δt/T, sıfır geçişlerinden okunur.', 'Sinüste V_rms = V_tt/(2√2); kare V_t, üçgen V_t/√3.', 'V_rms² = V_DC² + V_ac,rms²; aletin AC kuplajlı mı, true RMS mi olduğunu bil.'],
  },

  // ------------------------------------------------------------------ 22.5
  {
    id: 'l22-ikikapili',
    level: 22,
    title: '22.5 İki kapılı devrede frekans cevabı ölçümü',
    tagline: 'Kazancı nokta nokta ölç, Bode eğrisini kur',
    duration: '40 dk',
    parts: ['Sinyal jeneratörü (sinüs)', 'Direnç (1 kΩ)', 'Kondansatör (100 nF)', 'Yük direnci (1 kΩ) ve anahtar', 'Multimetre × 2 (V∿)', 'Osiloskop'],
    goals: ['İki kapılı devrenin gerilim transfer fonksiyonunu giriş ve çıkış kapısında ölçerek bulmak', 'Kazancı dB’ye çevirmek, −3 dB kesim frekansını ve fazını ölçmek', 'Kaynak ve yük sonlandırmasının ölçülen cevabı nasıl değiştirdiğini göstermek'],
    theory: [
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
    setup() {
      const L = lab();
      const g = L.add('funcgen', { waveform: 'sine', freq: 200, amplitude: 5 }, -13, 0, 1);
      const r = L.add('resistor', { resistance: 1000, kind: 'metal', tolerance: 1 }, -6, -4);
      const c = L.add('capacitor', { capacitance: 0.1, kind: 'film' }, 0, 0, 1);
      const sw = L.add('switch', { closed: false }, 5, -4);
      const rl = L.add('resistor', { resistance: 1000, kind: 'metal', tolerance: 1 }, 9, 0, 1);
      const mi = L.add('multimeter', { mode: 'vac' }, -8, -10);
      const mo = L.add('multimeter', { mode: 'vac' }, 4, -10);
      const sc = L.add('scope', { timeDiv: 0.001, vDiv1: 2, vDiv2: 2 }, -2, 9);
      r.label = 'R';
      c.label = 'C';
      sw.label = 'Yük anahtarı';
      rl.label = 'R_yük';
      mi.label = 'V_giriş (RMS)';
      mo.label = 'V_çıkış (RMS)';
      L.wire(L.T(g, 'Çıkış'), L.T(r, 0), 'red');
      L.wire(L.T(r, 1), L.T(c, 0), 'orange');
      L.wire(L.T(c, 1), L.T(g, 'GND'), 'black');
      L.wire(L.T(c, 0), L.T(sw, 0), 'orange');
      L.wire(L.T(sw, 1), L.T(rl, 0), 'orange');
      L.wire(L.T(rl, 1), L.T(c, 1), 'black');
      L.wire(L.T(mi, 0), L.T(r, 0), 'yellow');
      L.wire(L.T(mi, 1), L.T(g, 'GND'), 'black');
      L.wire(L.T(mo, 0), L.T(c, 0), 'blue');
      L.wire(L.T(mo, 1), L.T(c, 1), 'black');
      L.wire(L.T(sc, 'CH1'), L.T(r, 0), 'yellow');
      L.wire(L.T(sc, 'CH2'), L.T(c, 0), 'blue');
      L.wire(L.T(sc, 'GND'), L.T(g, 'GND'), 'black');
      L.note('Giriş kapısı: jeneratör ucu (V₁) · Çıkış kapısı: C uçları (V₂) · Yük anahtarı açık', 0, -14);
      return L.c;
    },
    setupText: 'RC alçak geçiren iki kapılı: **R = 1 kΩ**, **C = 100 nF**. Giriş kapısında V_giriş, çıkış kapısında V_çıkış multimetreleri (RMS); osiloskopta CH1 giriş, CH2 çıkış. **R_yük = 1 kΩ** anahtarla ayrılmış (açık). Jeneratör 200 Hz’de.',
    steps: [
      { kind: 'calc', text: 'Yüksüz devrenin kesim frekansı f_c = 1/(2πRC) kaç **Hz**? (V₁ girişte ölçüldüğü için R = 1 kΩ)', unit: 'Hz', answer: FC5, tol: 0.02, why: `1 / (2π · 1000 · 10⁻⁷) ≈ ${fmt(FC5, 0)} Hz. Jeneratörün 50 Ω’u V₁’in **önünde** kalır; orana girmez.` },
      { text: 'Yalnızca jeneratör frekansını değiştirerek **−3 dB noktasını** bul: 20·log(V_çıkış / V_giriş) = −3 ± 0,3 dB.', hint: `Hedef oran 0,707. f ≈ ${Math.round(FC5)} Hz civarını dene; oran büyükse frekansı artır.`, check: (x) => !first(x, 'switch').props.closed && Math.abs(gainDb(x) + 3.01) <= 0.3, why: 'V_çıkış / V_giriş = 1/√2: çıkış gücü yarıya indi. Ölçülen frekans, hesapladığın f_c ile örtüşüyor.' },
      { kind: 'measure', text: 'Kesim frekansında çıkış girişten kaç **derece** geride? (osiloskop: Δt · 360° / T)', unit: '°', answer: (x) => -(phaseDeg(x, first(x, 'scope'), fgen(x).props.freq) ?? 0), tol: 0.05, abs: 2, why: 'arctan(f / f_c) = arctan(1) = 45°. Genlik koşulu (−3 dB) ile faz koşulu (−45°) aynı frekansı verir: birbirini denetleyen iki bağımsız ölçüm.' },
      { kind: 'calc', text: 'f = 5 kHz’de beklenen kazanç kaç **dB**? (eksi işaretiyle)', unit: 'dB', answer: G5K, tol: 0.03, why: `f / f_c = ${fmt(5000 / FC5)} → |H| = 1/√(1 + ${fmt((5000 / FC5) ** 2)}) ≈ ${fmt(10 ** (G5K / 20), 3)} → ${fmt(G5K, 1)} dB. Asimptot (−20·log(f/f_c)) ${fmt(-dB(5000 / FC5), 1)} dB verir; köşeye yakın olduğumuz için fark var.` },
      { text: 'Jeneratörü **5 kHz**’e ayarla (yük anahtarı açık).', hint: 'Jeneratörü seç → Frekans → 5000 Hz.', check: (x) => fgen(x).props.freq >= 4900 && !first(x, 'switch').props.closed, why: 'Durdurma bandındasın: kondansatörün reaktansı (≈ 318 Ω) R’den küçük, gerilimin çoğu R üzerinde kalıyor.' },
      { kind: 'measure', text: 'Bu frekansta ölçülen kazanç kaç **dB**? (20·log(V_çıkış / V_giriş), eksi işaretiyle)', unit: 'dB', answer: gainDb, tol: 0.05, abs: 0.4, why: `≈ ${fmt(G5K, 1)} dB. V_giriş’in de düştüğüne dikkat et (≈ 3,3 V; 200 Hz’de 3,5 V idi): 50 Ω’luk kaynak direnci yüzünden. Oran aldığın için sonucu etkilemedi. Simülasyon 5 kHz’de periyot başına yalnızca 20 zaman adımı attığından ölçüm kuramdan ≈ 0,3 dB sapabilir.` },
      { text: 'Çıkış kapısını sonlandır: **Yük anahtarını kapat** ve frekansı geçirme bandına indir; kazanç **−6 ± 0,5 dB** olsun.', hint: 'R_yük = R olduğundan DC kazancı 1/2 = −6,02 dB. Yeni köşe 2·f_c ≈ 3,2 kHz; 300 Hz ve altı güvenli.', check: (x) => first(x, 'switch').props.closed && Math.abs(gainDb(x) + 6.02) <= 0.5, why: 'Yük, R ile bölücü oluşturdu: geçirme bandı kazancı R_L/(R + R_L) = 0,5 oldu ve çıkış direnci R ‖ R_L = 500 Ω’a indiği için köşe iki katına çıktı. Aynı iki kapılı, farklı sonlandırma, farklı frekans cevabı.' },
    ],
    quiz: [
      { q: 'V₁ = 2 V, V₂ = 0,2 V (RMS). Kazanç?', options: ['−10 dB', '−20 dB', '−14 dB', '+20 dB'], answer: 1, explain: '20·log(0,1) = −20 dB.' },
      { q: 'Birinci derece alçak geçirende f = 10·f_c’deki kazanç yaklaşık?', options: ['−3 dB', '−6 dB', '−20 dB', '−40 dB'], answer: 2, explain: 'Kesimin üstünde eğim −20 dB/dekat.' },
      { q: 'Kazanç ölçülürken V₁ neden her frekansta yeniden okunur?', options: ['Multimetre ısındığı için', 'Kaynağın iç direnci yüzünden giriş gerilimi frekansla değiştiği için', 'Kondansatör boşaldığı için', 'Gerek yoktur'], answer: 1, explain: 'Devrenin giriş empedansı frekansa bağlıdır; iç dirençli kaynağın uç gerilimi de öyle.' },
      { q: 'Yüksüz RC alçak geçirenin çıkışına R_L = R bağlanırsa köşe frekansı?', options: ['Yarıya iner', 'Değişmez', 'İki katına çıkar', 'Sıfır olur'], answer: 2, explain: 'Zaman sabiti C·(R ‖ R_L) = RC/2 → f_c iki katı.' },
    ],
    summary: ['İki kapılı devre kapı büyüklükleriyle tanımlanır; yüksüz gerilim kazancı H = z₂₁/z₁₁.', 'A_dB = 20·log(V₂/V₁); −3 dB’de |H| = 1/√2 ve faz −45°.', 'V₁ ve V₂ aynı frekansta, kapıların kendisinde ölçülür: kaynak direnci orandan düşer.', 'Yük sonlandırması hem geçirme bandı kazancını hem köşe frekansını değiştirir.'],
  },
];
