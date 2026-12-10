// Seviye 18 konu anlatımı: ders açılınca yüklenir (başlangıç paketini küçük tutar).
// Ders iskeleti (adımlar, sınav, kurulum) l18.js içindedir.
import { plot, sketch, sym } from './kit.js';
import { fmt as fmtRaw, VSAT_H, VSAT_L, T5, FC4, A_OL, SPAN, A0 } from './l18.js';

/** Ondalık virgül ve tipografik eksi işareti (−) */
const fmt = (v, d = 2) => fmtRaw(v, d).replace('-', '−');

const invFig = sketch(
  `${sym.text(20, 74, 'v_g', 'sk-t', 'start')}${sym.wire([[30, 80], [55, 80]])}${sym.resistor(80, 80, 'R_g')}${sym.wire([[105, 80], [160, 80]])}${sym.dot(140, 80)}${sym.wire([[140, 80], [140, 30], [175, 30]])}${sym.resistor(200, 30, 'R_f')}${sym.wire([[225, 30], [290, 30], [290, 100]])}<path class="sk-s" d="M160 65 V135 L230 100 Z"/>${sym.text(168, 84, '−', 'sk-p', 'start')}${sym.text(168, 124, '+', 'sk-p', 'start')}${sym.wire([[160, 120], [130, 120], [130, 150]])}${sym.ground(130, 150)}${sym.wire([[230, 100], [320, 100]])}${sym.dot(290, 100)}${sym.text(325, 104, 'v_ç', 'sk-t', 'start')}`,
  360,
  175,
);

 // tanh'ın orta noktasındaki küçük sinyal kazancı (10⁴)
const VMID = (VSAT_H + VSAT_L) / 2;

 // V+ = V− iken çıkış
const modelOut = (vd) => VSAT_L + SPAN * 0.5 * (1 + Math.tanh((A_OL * vd) / SPAN));

const vdFor = (vo) => (Math.atanh((2 * (vo - VSAT_L)) / SPAN - 1) * SPAN) / A_OL;

const VD_APP = vdFor(-2.35);

 // uygulama devresinde V+ − V− (V)
const clampV = (v) => Math.min(VSAT_H, Math.max(VSAT_L, v));

const db = (g) => 20 * Math.log10(g);

const mV = (v, d = 2) => fmt(v * 1000, d);

/** Op-amp üçgeni: üst giriş (x, y − 20), alt giriş (x, y + 20), çıkış (x + 70, y) */
const tri = (x, y, top = '−', bot = '+') =>
  `<path class="sk-s" d="M${x} ${y - 35} V${y + 35} L${x + 70} ${y} Z"/>${sym.text(x + 8, y - 16, top, 'sk-p', 'start')}${sym.text(x + 8, y + 24, bot, 'sk-p', 'start')}`;

// 18.1
const E1_1 = 0.3 * (1 + 33 / 10);

const VG_MAX = -VSAT_L / 4.7;

const VG_MIN = -VSAT_H / 4.7;

const ACL = A0 / (1 + A0 / 11);

const nonInvFig = sketch(
  `${sym.ground(40, 40)}${sym.wire([[40, 40], [55, 40]])}${sym.resistor(80, 40, 'R_g')}${sym.wire([[105, 40], [175, 40]])}${sym.dot(130, 40)}${sym.wire([[130, 40], [130, 80], [160, 80]])}${sym.resistor(200, 40, 'R_f')}${sym.wire([[225, 40], [290, 40], [290, 100]])}${tri(160, 100)}${sym.text(20, 124, 'v_g', 'sk-t', 'start')}${sym.wire([[38, 120], [160, 120]])}${sym.wire([[230, 100], [320, 100]])}${sym.dot(290, 100)}${sym.text(325, 104, 'v_ç', 'sk-t', 'start')}`,
  360,
  160,
);

const olFig = plot({
  series: [{ fn: (x) => modelOut(x / 1000), label: 'model (±9 V)' }],
  x0: -2,
  x1: 2,
  y0: -10,
  y1: 10,
  xlabel: 'V+ − V− (mV)',
  ylabel: 'v_ç (V)',
  hlines: [{ y: VSAT_H, label: `${fmt(VSAT_H, 1)} V` }, { y: VSAT_L, label: `${fmt(VSAT_L)} V` }],
});

const clFig = plot({
  series: [{ fn: (x) => clampV(-4.7 * x), label: 'evirici, −4,7' }, { fn: (x) => clampV(5.7 * x), label: 'evirmeyen, 5,7', dash: true }],
  x0: -3,
  x1: 3,
  y0: -10,
  y1: 10,
  xlabel: 'v_g (V)',
  ylabel: 'v_ç (V)',
  vlines: [{ x: VG_MAX, label: 'doyum' }],
});

// 18.2
const E2_1 = -30 * (0.5 / 10 + -0.3 / 15 + 1 / 60);

const E2_VP = 2.5 * 0.5;

const E2_OUT = E2_VP + (E2_VP - 1);

const EPS = 0.01;

const KB = ((1 + EPS) / (2 + EPS)) * 2;

 // v_b katsayısı
const ACM = KB - 1;

const AD = (KB + 1) / 2;

const CMRR = db(AD / ACM);

const CMRR_WORST = db(2 / (4 * EPS));

const sumFig = sketch(
  `${sym.text(15, 34, 'v₁', 'sk-t', 'start')}${sym.wire([[30, 30], [55, 30]])}${sym.resistor(80, 30, 'R₁')}${sym.text(15, 84, 'v₂', 'sk-t', 'start')}${sym.wire([[30, 80], [55, 80]])}${sym.resistor(80, 80, 'R₂')}${sym.wire([[105, 30], [130, 30], [130, 100], [160, 100]])}${sym.wire([[105, 80], [130, 80]])}${sym.dot(130, 80)}${sym.dot(130, 100)}${sym.wire([[130, 100], [130, 180], [175, 180]])}${sym.resistor(200, 180, 'R_f')}${sym.wire([[225, 180], [290, 180], [290, 120]])}${tri(160, 120)}${sym.wire([[160, 140], [148, 140]])}${sym.ground(148, 140)}${sym.wire([[230, 120], [320, 120]])}${sym.dot(290, 120)}${sym.text(325, 124, 'v_ç', 'sk-t', 'start')}${sym.text(150, 62, 'sanal toprak', 'sk-t', 'start')}`,
  360,
  200,
);

const diffFig = sketch(
  `${sym.text(15, 54, 'v_a', 'sk-t', 'start')}${sym.wire([[32, 50], [55, 50]])}${sym.resistor(80, 50, 'R₁')}${sym.wire([[105, 50], [160, 50]])}${sym.dot(135, 50)}${sym.wire([[135, 50], [135, 20], [175, 20]])}${sym.resistor(200, 20, 'R₂')}${sym.wire([[225, 20], [290, 20], [290, 70]])}${tri(160, 70)}${sym.text(15, 94, 'v_b', 'sk-t', 'start')}${sym.wire([[32, 90], [55, 90]])}${sym.resistor(80, 90, 'R₃')}${sym.wire([[105, 90], [160, 90]])}${sym.dot(135, 90)}${sym.resistor(135, 125, 'R₄', true)}${sym.wire([[135, 90], [135, 100]])}${sym.wire([[135, 150], [135, 160]])}${sym.ground(135, 160)}${sym.wire([[230, 70], [320, 70]])}${sym.dot(290, 70)}${sym.text(325, 74, 'v_ç', 'sk-t', 'start')}`,
  360,
  185,
);

// 18.3
const E3_SLOPE = -0.5 / (100e3 * 1e-6);

const E3_TSAT = -VSAT_L / -E3_SLOPE;

const E3_PP = (1 * (1 / 250 / 2)) / 1e-3;

const FU3 = 1 / (2 * Math.PI * 10e3 * 0.1e-6);

const FP3 = 1 / (2 * Math.PI * 1e6 * 0.1e-6);

const intFig = sketch(
  `${sym.text(20, 104, 'v_g', 'sk-t', 'start')}${sym.wire([[38, 100], [55, 100]])}${sym.resistor(80, 100, 'R')}${sym.wire([[105, 100], [160, 100]])}${sym.dot(135, 100)}${sym.wire([[135, 100], [135, 30], [175, 30]])}${sym.dot(135, 65)}${sym.wire([[135, 65], [175, 65]])}${sym.cap(200, 65, 'C')}${sym.resistor(200, 30, 'R_p')}${sym.wire([[225, 30], [290, 30], [290, 120]])}${sym.wire([[225, 65], [290, 65]])}${sym.dot(290, 65)}${tri(160, 120)}${sym.wire([[160, 140], [145, 140], [145, 160]])}${sym.ground(145, 160)}${sym.wire([[230, 120], [320, 120]])}${sym.dot(290, 120)}${sym.text(325, 124, 'v_ç', 'sk-t', 'start')}`,
  360,
  185,
);

const bodeInt = plot({
  series: [
    { pts: Array.from({ length: 121 }, (_, i) => { const lf = -1 + i / 30; return [lf, db(FU3 / 10 ** lf)]; }), label: 'ideal −1/(sRC)' },
    { pts: Array.from({ length: 121 }, (_, i) => { const lf = -1 + i / 30; const f = 10 ** lf; return [lf, db(100 / Math.sqrt(1 + (f / FP3) ** 2))]; }), label: 'R_p = 1 MΩ ile', dash: true },
  ],
  x0: -1,
  x1: 3,
  y0: -20,
  y1: 70,
  xlabel: 'log₁₀ (f / Hz)',
  ylabel: '|H| (dB)',
  vlines: [{ x: Math.log10(FP3), label: 'f_p' }, { x: Math.log10(FU3), label: 'f_u' }],
  hlines: [{ y: 0 }],
});

// 18.4
const magLP = (u, q) => 1 / Math.sqrt((1 - u * u) ** 2 + (u / q) ** 2);

const E4_R = 1 / (2 * Math.PI * 1000 * Math.sqrt(20e-9 * 10e-9));

const E4_G = 1 / Math.sqrt(1 + (2000 / FC4) ** 4);

const E4_F0 = 1 / (2 * Math.PI * 10e3 * Math.sqrt(40e-9 * 10e-9));

const E4_Q = Math.sqrt(40e-9 * 10e-9) / (10e-9 * 2);

const E4_PEAK = E4_Q / Math.sqrt(1 - 1 / (4 * E4_Q * E4_Q));

const E4_FPK = E4_F0 * Math.sqrt(1 - 1 / (2 * E4_Q * E4_Q));

const Q_SWAP = Math.sqrt(10e-9 * 20e-9) / (20e-9 * 2);

const skFig = sketch(
  `${sym.text(10, 114, 'v_g', 'sk-t', 'start')}${sym.wire([[28, 110], [40, 110]])}${sym.resistor(65, 110, 'R₁')}${sym.wire([[90, 110], [110, 110]])}${sym.dot(110, 110)}${sym.resistor(135, 110, 'R₂')}${sym.wire([[160, 110], [200, 110]])}${sym.dot(175, 110)}${sym.cap(175, 145, 'C₂', true)}${sym.wire([[175, 110], [175, 120]])}${sym.wire([[175, 170], [175, 175]])}${sym.ground(175, 175)}${sym.wire([[110, 110], [110, 30], [125, 30]])}${sym.cap(150, 30, 'C₁')}${sym.wire([[175, 30], [300, 30], [300, 90]])}${tri(200, 90)}${sym.wire([[200, 70], [188, 70], [188, 45], [285, 45], [285, 90]])}${sym.wire([[270, 90], [335, 90]])}${sym.dot(285, 90)}${sym.dot(300, 90)}${sym.text(338, 94, 'v_ç', 'sk-t', 'start')}${sym.text(110, 128, 'A', 'sk-p')}${sym.text(175, 102, 'B', 'sk-p')}`,
  375,
  200,
);

const qFig = plot({
  series: [0.5, Math.SQRT1_2, 1, 2].map((q) => ({ pts: Array.from({ length: 121 }, (_, i) => { const lu = -1 + i / 60; return [lu, db(magLP(10 ** lu, q))]; }), label: `Q = ${fmt(q, q === Math.SQRT1_2 ? 3 : 1)}` })),
  x0: -1,
  x1: 1,
  y0: -40,
  y1: 10,
  xlabel: 'log₁₀ (f / f₀)',
  ylabel: 'dB',
  hlines: [{ y: -3, label: '−3 dB' }],
});

// 18.5
const VTH = 0.5 * VSAT_H;

const VTL = 0.5 * VSAT_L;

const E5_TH = VSAT_H / 3;

const E5_TL = VSAT_L / 3;

const T_HIGH = 0.01 * Math.log((VSAT_H - VTL) / (VSAT_H - VTH));

const T_LOW = T5 - T_HIGH;

const E5_B = 1 / 31;

const E5_DV = E5_B * SPAN;

const hystFig = plot({
  series: [
    { pts: [[-8, VSAT_H], [VTH, VSAT_H], [VTH, VSAT_L], [8, VSAT_L]], label: 'v_g artarken' },
    { pts: [[8, VSAT_L], [VTL, VSAT_L], [VTL, VSAT_H], [-8, VSAT_H]], label: 'v_g azalırken', dash: true },
  ],
  x0: -8,
  x1: 8,
  y0: -10,
  y1: 10,
  xlabel: 'v_g (− girişi, V)',
  ylabel: 'v_ç (V)',
  vlines: [{ x: VTL, label: 'V_TL' }, { x: VTH, label: 'V_TH' }],
});

const schFig = sketch(
  `${sym.text(15, 74, 'v_g', 'sk-t', 'start')}${sym.wire([[35, 70], [160, 70]])}${tri(160, 90)}${sym.wire([[160, 110], [120, 110]])}${sym.dot(120, 110)}${sym.resistor(120, 140, 'R₂', true)}${sym.wire([[120, 110], [120, 115]])}${sym.wire([[120, 165], [120, 170]])}${sym.ground(120, 170)}${sym.wire([[230, 90], [320, 90]])}${sym.dot(290, 90)}${sym.wire([[290, 90], [290, 150], [255, 150]])}${sym.resistor(230, 150, 'R₁')}${sym.wire([[205, 150], [150, 150], [150, 110]])}${sym.dot(150, 110)}${sym.text(325, 94, 'v_ç', 'sk-t', 'start')}`,
  360,
  195,
);

function relaxWave() {
  const out = [];
  const cap = [];
  let vc = VTL;
  let hi = true;
  const dt = 0.0001;
  for (let t = 0; t <= 0.05 + 1e-9; t += dt) {
    const vs = hi ? VSAT_H : VSAT_L;
    out.push([t * 1000, vs]);
    cap.push([t * 1000, vc]);
    vc = vs + (vc - vs) * Math.exp(-dt / 0.01);
    if (hi && vc >= VTH) hi = false;
    else if (!hi && vc <= VTL) hi = true;
  }
  return [out, cap];
}

const [W_OUT, W_CAP] = relaxWave();

const waveFig = plot({
  series: [{ pts: W_OUT, label: 'v_ç (CH1)' }, { pts: W_CAP, label: 'v_C (CH2)' }],
  x0: 0,
  x1: 50,
  y0: -10,
  y1: 10,
  xlabel: 't (ms)',
  ylabel: 'V',
  hlines: [{ y: VTH, label: 'V_TH' }, { y: VTL, label: 'V_TL' }],
});

export const THEORY = {
  'l18-opamp': [
      { h: 'Neden önemli?' },
      { p: 'Bir termokupl santigrat derece başına yaklaşık 40 µV, bir mikrofon birkaç mV üretir; Arduino’nun ADC’si ise volt mertebesinde gerilim bekler. Aradaki boşluğu kapatan parça neredeyse her zaman bir **işlemsel yükselteç** (op-amp) ile iki dirençtir. İşin güzel yanı şu: op-amp’in kendi kazancı sıcaklıkla, üretimle, beslemeyle oynar; ama doğru bağlanınca devrenin kazancı yalnızca iki direncin oranına bağlı kalır. Bu dersin konusu bu “hile”nin nedeni.' },
      { h: 'Op-amp nedir, açık çevrimde ne yapar?' },
      { p: 'Op-amp, iki girişi (+ evirmeyen, − evirici) ve bir çıkışı olan bir **fark yükseltecidir**: çıkış, girişlerin farkının A katıdır. A’ya **açık çevrim kazancı** denir (geri besleme yokken ölçülen kazanç). Çıkış besleme gerilimlerini aşamaz; bu sınırda kalmasına **doyum** denir.' },
      { formula: 'v_ç = A · (V+ − V−)      (V_alt ≤ v_ç ≤ V_üst)', where: `Bu simülatörün LM358 modelinde çıkış, iki sınır arasında yumuşak bir tanh eğrisi çizer. Orta noktadaki eğim A ≈ ${fmt(A0, 0)} (10⁴); sınırlar ±9 V beslemede ${fmt(VSAT_L)} V ve +${fmt(VSAT_H, 1)} V.` },
      { fig: olFig, caption: `Modelin açık çevrim transfer eğrisi: yalnızca ±1–2 mV’luk bir fark çıkışı bir uçtan öbür uca taşır. V+ = V− iken çıkış tam ortada, ${fmt(VMID, 2)} V’tadır.` },
      { p: 'Bu eğri tek başına kullanışsızdır: 1 mV’luk bir kayma bile çıkışı doyurur. Çözüm **negatif geri beslemedir**: çıkışın bir kısmını − girişine geri vermek. Çıkış yükselirse V− de yükselir, fark küçülür, çıkış geri çekilir. Benzetme olarak termostatı düşün: oda soğudukça kombiyi açar, ısındıkça kapatır, sonunda sıcaklık ayar noktasına oturur. Benzetme şurada bozulur: termostat açık/kapalı çalışır ve sıcaklık ayar noktası çevresinde salınır; op-amp ise sürekli ayarlar ve salınmadan dengeye oturur (en azından bu idealleştirilmiş modelde).' },
      { h: 'İki altın kural (negatif geri beslemede)' },
      { list: ['**Girişlere akım girmez** (giriş direnci ∞).', `**V+ = V−**: çıkış, iki girişin gerilimini eşitleyecek şekilde ayarlanır (sanal kısa devre). Açık çevrim kazancı A çok büyük olduğu için (bu modelde orta noktada ~10⁴, gerçek LM358’de ~10⁵) çok küçük bir V+ − V− farkı yeterlidir.`] },
      { p: `İkinci kural bir varsayım değil, birinci formülün sonucudur: V+ − V− = v_ç / A. Çıkış birkaç volt, A on binler mertebesindeyse fark mV’un altında kalır. Uygulama devresinde v_ç ≈ −2,35 V için modelin gerektirdiği fark yalnızca ${mV(Math.abs(VD_APP), 2)} mV’tur. Kural, çıkış doyunca bozulur: çıkış artık ayarlanamaz, fark büyüyebilir.` },
      { h: 'Kazançların türetilmesi' },
      { fig: invFig, caption: 'Evirici yükselteç: + girişi toprakta → − girişi “sanal toprak”.' },
      { steps: ['Evirici: + girişi toprakta, kural 2’den V− = 0 (sanal toprak: toprağa bağlı değildir ama 0 V’tadır).', 'R_g’deki akım: i = (v_g − 0) / R_g.', 'Kural 1: bu akım op-amp’e giremez, tamamı R_f’den geçer.', 'R_f’nin çıkış ucu: v_ç = 0 − i·R_f = −(R_f/R_g)·v_g.'] },
      { fig: nonInvFig, caption: 'Evirmeyen yükselteç: giriş doğrudan + ucuna, R_f–R_g bölücüsü − ucuna.' },
      { steps: ['Evirmeyen: v_g doğrudan + girişine gelir; kural 2’den V− = v_g.', 'R_f ile R_g bir bölücü oluşturur ve − girişi akım çekmez: V− = v_ç · R_g/(R_g + R_f).', 'İkisini eşitle: v_ç = v_g · (R_g + R_f)/R_g = (1 + R_f/R_g)·v_g.'] },
      { formula: 'Evirici:      v_ç = −(R_f / R_g) · v_g\nEvirmeyen:   v_ç = (1 + R_f / R_g) · v_g', where: 'Evirici: R_g’den gelen akım (v_g/R_g) girişe giremez, R_f’den akar. Evirmeyen: bölücü V− = v_ç·R_g/(R_g+R_f) = v_g.' },
      { p: 'Giriş direnci de farklıdır. Evirici yükselteci kaynak, sanal toprağa bağlı R_g olarak görür (giriş direnci = R_g). Evirmeyen yükseltecin girişi doğrudan op-amp ucudur, giriş direnci pratikte sonsuzdur. R_f = 0 ve R_g = ∞ seçilirse kazanç 1 olur: **gerilim izleyici** (buffer).' },
      { h: 'Sonlu kazancın etkisi' },
      { steps: ['Evirmeyen yapıda geri besleme oranı β = R_g/(R_g + R_f): çıkışın − girişine dönen kesri.', 'v_ç = A·(v_g − β·v_ç).', 'v_ç·(1 + Aβ) = A·v_g, dolayısıyla A_cl = v_ç/v_g = A/(1 + Aβ).', 'Aβ ≫ 1 ise 1 yanında ihmal edilir: A_cl ≈ 1/β = 1 + R_f/R_g.'] },
      { formula: 'Gerçek kazanç:  A_cl = A / (1 + A·β)  ≈  1/β   (Aβ ≫ 1)', where: 'β = R_g/(R_g + R_f): geri besleme oranı. Döngü kazancı Aβ büyük oldukça kapalı çevrim kazancı yalnızca dirençlere bağlıdır.' },
      { p: 'Göreli hata yaklaşık 1/(Aβ) kadardır. Kazanç büyüdükçe β küçülür, döngü kazancı azalır ve hata büyür: kazanç ile doğruluk arasında bir alışveriş vardır.' },
      { fig: clFig, caption: `Kapalı çevrim transfer eğrileri (R_g = 10 kΩ, R_f = 47 kΩ). Doğrusal bölge eğimi kazançtır; dışında çıkış ${fmt(VSAT_L)} V ya da +${fmt(VSAT_H, 1)} V’ta düzleşir.` },
      { h: 'Çözümlü örnekler' },
      { example: { title: 'Örnek 1: evirmeyen yükselteç', q: 'Evirmeyen yükselteçte R_g = 10 kΩ, R_f = 33 kΩ, giriş 0,3 V. Çıkış kaç volt, devre doyar mı (±9 V besleme)?', given: ['R_g = 10 kΩ, R_f = 33 kΩ', 'v_g = 0,3 V'], steps: ['Kazanç: 1 + 33/10 = 4,3.', `v_ç = 4,3 × 0,3 = ${fmt(E1_1)} V.`, `Sınır +${fmt(VSAT_H, 1)} V’un çok altında: doyum yok.`], result: `v_ç = ${fmt(E1_1)} V, işaret girişle aynı.`, verify: [E1_1, 1.29, 0.001] } },
      { example: { title: 'Örnek 2: uygulama devresinin doğrusal aralığı', q: 'Uygulamadaki evirici (R_g = 10 kΩ, R_f = 47 kΩ, ±9 V) hangi giriş aralığında doymadan çalışır?', steps: ['Kazanç −4,7: pozitif giriş negatif çıkış üretir.', `Negatif sınır ${fmt(VSAT_L)} V: v_g ≤ ${fmt(-VSAT_L)}/4,7 = ${fmt(VG_MAX, 3)} V.`, `Pozitif sınır +${fmt(VSAT_H, 1)} V: v_g ≥ −${fmt(VSAT_H, 1)}/4,7 = ${fmt(VG_MIN, 3)} V.`], result: `Doğrusal aralık yaklaşık ${fmt(VG_MIN)} V ile +${fmt(VG_MAX)} V arası; sınırlar simetrik değil çünkü modelin üst sınırı beslemeden 1,5 V, alt sınırı 0,02 V içeride.`, verify: [VG_MAX, 1.9106, 0.001] } },
      { example: { title: 'Örnek 3: sonlu A ile kazanç hatası', q: 'İdeal kazancı 11 olan evirmeyen yükselteçte A = 10⁴ ise gerçek kazanç ve göreli hata nedir?', steps: ['β = 1/11.', `Aβ = 10⁴/11 ≈ ${fmt(A0 / 11, 0)}.`, `A_cl = 10⁴ / (1 + ${fmt(A0 / 11, 0)}) ≈ ${fmt(ACL, 3)}.`, `Hata: (11 − ${fmt(ACL, 3)})/11 ≈ %${fmt(((11 - ACL) / 11) * 100, 2)}, yani yaklaşık 1/(Aβ).`], result: `A_cl ≈ ${fmt(ACL, 3)}: hata binde bir mertebesinde.`, verify: [ACL, 10.988, 0.001] } },
      { box: 'mistake', text: 'Çıkışın besleme gerilimini aşabileceğini sanmak. LM358’in çıkışı bu modelde (V−)+0,02 V ile (V+)−1,5 V arasında kalır: ±9 V beslemede −8,98 … +7,5 V. Bu sınırı aşan kazanç × giriş, çıkışı **doyurur** ve sanal kısa devre kuralı geçerliliğini yitirir.' },
      { box: 'mistake', text: 'Girişleri ters bağlamak: R_f’yi + girişine götürürsen geri besleme pozitif olur, çıkış bir sınıra yapışır ve iki kural da geçersizleşir. Sanal kısa devreyi yalnızca negatif geri beslemede kullan.' },
      { h: 'İdeal, model ve gerçek LM358' },
      { table: { head: ['Özellik', 'İdeal', 'Bu simülatör', 'Gerçek LM358 (yaklaşık)'], rows: [['Açık çevrim kazancı', '∞', `orta noktada ${fmt(A0, 0)}, uçlara doğru düşer`, '~10⁵ (100 dB)'], ['Giriş akımı', '0', '0', 'onlarca nA'], ['Çıkış salınımı (±9 V)', '±9 V', `${fmt(VSAT_L)} … +${fmt(VSAT_H, 1)} V`, 'benzer; yüke bağlı'], ['Kazanç-bant genişliği (GBW)', '∞', 'modellenmez (frekanstan bağımsız)', '~0,7 MHz (LM358B: 1,2 MHz)'], ['Yükselme hızı (slew)', '∞', 'modellenmez', '~0,3 V/µs (LM358B: 0,5 V/µs)'], ['Çıkış direnci', '0', '20 Ω', 'düşük, akım sınırlı'], ['Giriş ortak mod aralığı', 'sınırsız', 'modellenmez', 'V+ − 1,5 V’a kadar']] } },
      { box: 'note', text: `Modelde V+ = V− iken çıkış besleme aralığının ortasında (${fmt(VMID, 2)} V) durur; bu, girişe yansıyan ≈ ${mV(Math.abs(vdFor(0)), 3)} mV’luk bir ofset gibi davranır. Kablolar 1 mΩ’dur; 10 kΩ’luk dirençlerin yanında etkisi milyonda birin altındadır.` },
      { box: 'tip', title: 'Kazanç 1’in altına inebilir mi?', text: 'Evirmeyen yükseltecin kazancı 1 + R_f/R_g’dir ve hiçbir direnç seçimiyle 1’in altına inmez. Sinyali zayıflatman gerekiyorsa ya kazancı −R_f/R_g olan evirici yapıyı (R_f &lt; R_g) kullanırsın ya da önce bir gerilim bölücüyle zayıflatıp ardından izleyiciyle tamponlarsın.' },
      { recap: ['Op-amp bir fark yükseltecidir: v_ç = A·(V+ − V−), besleme sınırlarında doyar.', 'Negatif geri beslemede girişlere akım girmez ve V+ ≈ V− olur (sanal kısa devre).', 'Evirici −R_f/R_g (giriş direnci R_g), evirmeyen 1 + R_f/R_g (giriş direnci çok yüksek).', 'Sonlu A ile A_cl = A/(1 + Aβ); hata yaklaşık 1/(Aβ).', 'Doğrusal aralık = çıkış sınırları / kazanç; dışında kurallar geçersiz.'] },
      { check: [
        { q: 'Evirici yükseltecin − girişi neden “sanal” toprak, gerçek toprak değildir?', a: 'Gerilimi geri besleme sayesinde ≈ 0 V’tur ama toprağa iletken bir yol yoktur; çıkış doyarsa bu gerilim sıfırdan uzaklaşır.' },
        { q: 'Kazancı 1 + R_f/R_g olan devrede R_f ve R_g’yi 10 kat büyütürsen kazanç değişir mi?', a: 'İdealde hayır, yalnız oran önemlidir. Gerçekte büyük dirençler giriş akımları ve gürültüyle daha çok hata üretir.' },
        { q: 'Kazanç −100 olan evirici ±9 V beslemede 0,1 V girişle ne üretir?', a: `İdeal −10 V olurdu; bu imkânsız, çıkış ${fmt(VSAT_L)} V’ta doyar.` },
        { q: 'Evirici ve evirmeyen yükselteçten hangisi yüksek iç dirençli bir sensör için daha uygundur?', a: 'Evirmeyen: girişi akım çekmez. Evirici, sensörü R_g ile yükler ve ölçülen gerilimi düşürür.' },
      ] },
    ],
  'l18-toplayici': [
      { h: 'Neden önemli?' },
      { p: 'Bir ses mikserinde dört mikrofonun sesi, her biri kendi düğmesiyle ayarlanarak tek bir çıkışta toplanır. Bir yük hücresinde (tartı sensörü) ise asıl bilgi iki ucun gerilim **farkındadır**: her iki uç da yaklaşık 2,5 V’tayken aralarındaki fark yalnızca birkaç mV’tur. Birinci iş için **toplayıcı**, ikinci iş için **fark yükselteci** kullanılır. İkisi de önceki dersin iki kuralından birkaç satırda türetilir.' },
      { h: 'Evirici toplayıcı' },
      { fig: sumFig, caption: 'Evirici toplayıcı: her giriş kendi direnciyle aynı sanal toprak düğümüne akım basar.' },
      { steps: ['+ girişi toprakta olduğundan − girişi sanal topraktır: V− = 0.', 'Her girişin akımı yalnız kendi gerilimine ve direncine bağlıdır: iₖ = vₖ/Rₖ. Girişler birbirini etkilemez, çünkü ortak düğümün gerilimi sabit 0 V’tur.', 'Op-amp’e akım girmediği için akımların toplamı R_f’den geçer: i_f = Σ vₖ/Rₖ.', 'v_ç = 0 − i_f·R_f.'] },
      { formula: 'v_ç = −R_f · (v₁/R₁ + v₂/R₂ + …)', where: 'Sanal toprak sayesinde her giriş akımı bağımsızdır ve R_f’de toplanır. R₁ = R, R₂ = 2R, R₃ = 4R … seçilirse ikili ağırlıklı **DAC** (sayısal–analog çevirici) elde edilir.' },
      { p: 'Her girişin **ağırlığı** R_f/Rₖ’dir. Sanal toprak burada bir “akım toplama noktası” gibi çalışır; bu yüzden düğüme ne kadar giriş eklenirse eklensin, ötekilerin ağırlığı bozulmaz. Pasif bir direnç ağıyla toplama yapsaydın her yeni giriş düğüm gerilimini değiştirir, tüm ağırlıkları kaydırırdı.' },
      { table: { head: ['Kod (b₂b₁b₀)', 'v_ç (V)'], rows: Array.from({ length: 8 }, (_, n) => [n.toString(2).padStart(3, '0'), fmt(-((n >> 2) & 1) - ((n >> 1) & 1) / 2 - (n & 1) / 4)]) } },
      { p: '3 bitlik ikili ağırlıklı DAC: her bit 0 V ya da 1 V; R₁ = 10 kΩ (b₂), R₂ = 20 kΩ (b₁), R₃ = 40 kΩ (b₀), R_f = 10 kΩ. Her kod bir öncekinden 0,25 V daha negatif çıkış verir. Bit sayısı arttıkça direnç oranları da büyür (8 bitte 128:1), uyum zorlaşır; pratik DAC’lar bu yüzden R–2R merdiveni kullanır.' },
      { h: 'Fark yükselteci' },
      { fig: diffFig, caption: 'Fark yükselteci: v_a evirici yoldan, v_b R₃–R₄ bölücüsü üzerinden evirmeyen yoldan girer.' },
      { steps: ['Süperpozisyon kullan (devre doğrusal, doyum yok).', 'Yalnız v_a varken (v_b = 0): + girişi R₃–R₄ üzerinden toprakta, devre evirici: −(R₂/R₁)·v_a.', 'Yalnız v_b varken (v_a = 0): V+ = v_b·R₄/(R₃ + R₄); devre bu gerilim için evirmeyen yükselteç: (1 + R₂/R₁)·V+.', 'R₁ = R₃ ve R₂ = R₄ ise ikinci terim (R₂/R₁)·v_b olur; toplam (R₂/R₁)·(v_b − v_a).'] },
      { formula: 'v_ç = (R₂/R₁) · (v_b − v_a)     (R₁ = R₃, R₂ = R₄ iken)', where: 'v_a evirici yoldan (R₁, R₂), v_b evirmeyen yoldan (R₃–R₄ bölücüsü).' },
      { p: `İki girişe ortak gelen gerilim (ortak mod, örneğin uzun kablolarda indüklenen 50 Hz gürültü) **reddedilir**, yalnızca fark yükseltilir. Ortak mod reddetme oranı (CMRR), fark kazancının ortak mod kazancına oranıdır ve dirençlerin eşleşmesine bağlıdır: birim kazançta tek bir direnç %1 saparsa CMRR ≈ ${fmt(CMRR, 0)} dB, dört direnç de %1 toleranslıysa en kötü durumda ≈ ${fmt(CMRR_WORST, 0)} dB. Bu yüzden ölçüm için üç op-amp’lı **enstrümantasyon yükselteçleri** (INA128 gibi) kullanılır: kazanç tek dirençle ayarlanır, giriş dirençleri çok yüksektir.` },
      { formula: 'CMRR = 20·log₁₀ (A_d / A_cm)', where: 'A_d: fark kazancı, A_cm: iki girişe aynı gerilim verildiğinde çıkış/giriş oranı.' },
      { p: 'Fark yükseltecinin bir zayıflığı giriş direncidir. v_b kaynağı R₃ + R₄’ü görür; v_a kaynağı ise R₁’i, ama R₁’in öbür ucu sıfırda değil V− ≈ V+ gerilimindedir, dolayısıyla çektiği akım v_b’ye de bağlıdır. Kaynakların iç direnci varsa R₁ ve R₃’e eklenir ve eşleşmeyi bozar. Enstrümantasyon yükselteci önüne iki izleyici koyarak bu sorunu çözer.' },
      { formula: 'Enstrümantasyon yükselteci:  v_ç = (1 + 2R/R_G) · (v_b − v_a)', where: 'Köprü sensörleri (yük hücresi, gerinim ölçer), EKG.' },
      { h: 'Çözümlü örnekler' },
      { example: { title: 'Örnek 1: üç girişli ağırlıklı toplam', q: 'R_f = 30 kΩ olan evirici toplayıcıya v₁ = 0,5 V (R₁ = 10 kΩ), v₂ = −0,3 V (R₂ = 15 kΩ), v₃ = 1 V (R₃ = 60 kΩ) bağlı. Çıkış?', steps: ['Ağırlıklar: 30/10 = 3, 30/15 = 2, 30/60 = 0,5.', 'Ağırlıklı toplam: 3·0,5 + 2·(−0,3) + 0,5·1 = 1,5 − 0,6 + 0,5 = 1,4 V.', 'Evirme: v_ç = −1,4 V.'], result: `v_ç = ${fmt(E2_1)} V; negatif giriş toplamdan düşülür.`, verify: [E2_1, -1.4, 0.001] } },
      { example: { title: 'Örnek 2: uygulama devresindeki fark yükselteci, adım adım', q: 'Uygulamadaki fark yükseltecinde (tüm dirençler 10 kΩ, v_a = 1 V) v_b’yi 2,5 V yaparsan V+, R₁ akımı ve çıkış ne olur?', steps: [`V+ = 2,5 · 10k/(10k + 10k) = ${fmt(E2_VP)} V; kural 2’den V− = ${fmt(E2_VP)} V.`, `R₁ akımı (v_a’dan V−’ye): (1 − ${fmt(E2_VP)})/10k = −25 µA, yani akım V−’den v_a’ya doğru akar.`, `Aynı akım R₂’den geçer: v_ç = V− + 25 µA·10 kΩ = ${fmt(E2_VP)} + 0,25 = ${fmt(E2_OUT)} V.`], result: `v_ç = ${fmt(E2_OUT)} V = v_b − v_a. Formül ile düğüm analizi aynı sonucu verir.`, verify: [E2_OUT, 1.5, 0.001] } },
      { example: { title: 'Örnek 3: %1 uyumsuzluğun bedeli', q: 'Birim kazançlı fark yükseltecinde R₄ = 10,1 kΩ, öteki dirençler 10 kΩ. Ortak mod kazancı ve CMRR nedir? Girişlerde 3 V ortak mod varken çıkıştaki hata ne kadardır?', steps: [`v_b katsayısı: 2·R₄/(R₃ + R₄) = 2·10,1/20,1 ≈ ${fmt(KB, 4)}; v_a katsayısı −1.`, `A_cm = ${fmt(KB, 4)} − 1 ≈ ${fmt(ACM, 4)}; A_d = (${fmt(KB, 4)} + 1)/2 ≈ ${fmt(AD, 4)}.`, `CMRR = 20·log₁₀(${fmt(AD, 4)}/${fmt(ACM, 4)}) ≈ ${fmt(CMRR, 1)} dB.`, `3 V ortak modda hata: 3 × ${fmt(ACM, 4)} ≈ ${mV(3 * ACM, 1)} mV.`], result: `CMRR ≈ ${fmt(CMRR, 1)} dB; birkaç mV’luk bir sensör farkını ölçerken ${mV(3 * ACM, 0)} mV’luk hata kabul edilemez.`, verify: [CMRR, 46.09, 0.002] } },
      { box: 'tip', text: 'Toplayıcının çıkışı evrilmiş çıkar; gerekirse arkasına bir −1 kazançlı evirici eklenir. Ses mikserleri tam olarak böyle çalışır.' },
      { box: 'mistake', text: 'Fark yükseltecinin girişlerine iç direnci yüksek bir kaynak (ör. 10 kΩ’luk bir bölücü) bağlamak. Kaynağın direnci R₁ ya da R₃’e eklenir, kazanç ve ortak mod reddi bozulur. Önce bir gerilim izleyiciyle tamponla.' },
      { box: 'mistake', text: 'Toplayıcıda bir girişi “boşta” bırakmanın 0 V vermekle aynı olduğunu sanmak. Boştaki giriş akım basmaz, bu doğru; ama gerçek devrede uzun açık kablo gürültü toplar. Kullanılmayan girişi toprağa bağla.' },
      { box: 'note', text: 'Simülatörde dirençler tam değerindedir ve op-amp modelinin çıkışı yalnız V+ − V− farkına bağlıdır, bu yüzden uygulamadaki fark yükselteci ortak modu kusursuza yakın reddeder. Gerçekte direnç toleransı, op-amp’in kendi CMRR’si (LM358 için tipik 70–85 dB) ve giriş ortak mod aralığı (V+ − 1,5 V’un üstü kullanılamaz) sınır koyar; son ikisi modellenmez. Kabloların 1 mΩ direnci 10 kΩ’luk kolların yanında ihmal edilebilir.' },
      { box: 'note', title: 'Sanal toprak girişleri neden ayırır?', text: 'Evirici düğüm 0 V’ta tutulduğu için her giriş direncinden geçen akım yalnız kendi kaynağına bağlıdır: iₖ = vₖ/Rₖ. Bu akımlar düğümde toplanır ve tamamı R_f’den geçer. Pasif bir direnç toplayıcısında ise ortak düğümün gerilimi her girişle değişir; kaynaklar birbirini yükler ve ağırlıklar birbirinden bağımsız ayarlanamaz.' },
      { recap: ['Toplayıcı: v_ç = −R_f Σ vₖ/Rₖ; sanal toprak girişleri birbirinden ayırır.', 'Ağırlık R_f/Rₖ’dir; ikili oranlar basit bir DAC verir.', 'Fark yükselteci süperpozisyonla türetilir: R₁ = R₃, R₂ = R₄ iken (R₂/R₁)(v_b − v_a).', 'CMRR direnç eşleşmesiyle sınırlıdır; %1 uyumsuzluk onlarca dB demektir.', 'Yüksek dirençli kaynaklar için enstrümantasyon yükselteci kullanılır.'] },
      { check: [
        { q: 'Toplayıcıda R₁’i yarıya indirirsen v₂’nin çıkışa etkisi değişir mi?', a: 'Hayır. Sanal toprak 0 V’ta sabit kaldığı için v₂’nin akımı yalnız v₂/R₂’dir; değişen yalnız v₁’in ağırlığıdır.' },
        { q: 'Fark yükseltecinde R₂/R₁ = 10 ama R₄/R₃ = 1 seçilirse ne olur?', a: 'Oranlar eşit olmadığı için ortak mod çıkışa geçer; v_b’nin katsayısı (1 + 10)·0,5 = 5,5 olur, v_a’nınki −10: devre artık saf fark almaz.' },
        { q: '4 bitlik ikili ağırlıklı DAC’ta en küçük ve en büyük direnç oranı kaçtır?', a: '1:8 (R, 2R, 4R, 8R). Oran bit sayısıyla 2^(n−1) olarak büyür.' },
        { q: 'CMRR 60 dB olan bir yükselteçte 1 V ortak mod çıkışa ne kadar sızar (A_d = 1)?', a: '60 dB = 1000 kat: yaklaşık 1 mV.' },
      ] },
    ],
  'l18-integrator': [
      { h: 'Neden önemli?' },
      { p: 'Bir otomobilin hız sabitleyicisi, hedef hızın altında kaldığı her saniyeyi “biriktirir” ve gaz pedalını buna göre biraz daha açar: bu, PID denetleyicinin I (integral) terimidir. Bilgisayarlardan önce diferansiyel denklemler tam olarak bu dersteki devrelerle, op-amp’lı **analog bilgisayarlarla** çözülürdü. Bugün de üçgen dalga üreteçleri, yük yükselteçleri ve ADC’lerin bir kısmı bir integratörün çevresine kurulur.' },
      { h: 'İntegratör' },
      { fig: intFig, caption: 'Pratik integratör: C geri besleme yolunda, paralelindeki büyük R_p DC kazancını sınırlar.' },
      { steps: ['+ girişi toprakta: V− = 0 (sanal toprak).', 'R’deki akım i = v_g/R; op-amp’e giremez, kondansatörü doldurur.', 'Kondansatörün sol ucu 0 V’ta, sağ ucu v_ç’de: i = C·d(0 − v_ç)/dt = −C·dv_ç/dt.', 'Eşitle: v_g/R = −C·dv_ç/dt, dolayısıyla dv_ç/dt = −v_g/(RC). İki yanın integrali aşağıdaki formüldür.'] },
      { formula: 'v_ç(t) = −(1/RC) · ∫ v_g dt + v_ç(0)      H(s) = −1/(sRC)', where: 'R’den gelen akım v_g/R kondansatörü doldurur: C·dv_C/dt = v_g/R. Sanal toprak sayesinde v_ç = −v_C.' },
      { p: 'Op-amp’in işi burada şudur: pasif bir RC devresinde kondansatör doldukça üzerindeki gerilim artar, akım azalır ve dolum üstelleşir. İntegratörde kondansatörün bir ucu sanal toprakta tutulduğu için akım her an tam v_g/R olur; kondansatör ne kadar dolu olursa olsun akım düşmez. Benzetme: kovayı sabit debili bir musluk doldurur, seviye zamanla doğrusal artar. Benzetmenin bozulduğu yer: kova taşar ve durur, integratörün “taşması” ise doyumdur ve bunu çıkışın besleme sınırı belirler.' },
      { p: 'Sabit girişte çıkış doğrusal rampa çizer; kare dalga girişte **üçgen dalga** oluşur. Tepe-tepe değer:' },
      { formula: 'Δv_ç = V_g · (T/2) / (RC)', where: 'Yarım periyot boyunca sabit V_g integre edilir.' },
      { p: 'Frekans uzayında s = jω konursa |H| = 1/(ωRC) bulunur: frekans 10 katına çıkınca kazanç 10 kat düşer (−20 dB/dekad). Kazancın 1 olduğu frekans f_u = 1/(2πRC)’dir. Faz sabit +90°’dir (integralin −90°’si ile evirmenin 180°’si).' },
      { h: 'Pratik integratör' },
      { p: 'DC’de C açık devredir: kazanç sonsuz olur ve en küçük giriş ofseti çıkışı zamanla beslemeye (doymaya) sürükler. Çözüm: C’ye paralel büyük bir R_p. Devre artık f ≫ 1/(2πR_pC) frekanslarda integratör, altında R_p/R kazançlı evirici gibi davranır (kayıplı integratör = alçak geçiren filtre).' },
      { formula: 'H(s) = −(R_p/R) · 1 / (1 + s·R_p·C)', where: 'Geri besleme empedansı R_p ∥ (1/sC) = R_p/(1 + sR_pC); evirici formülünde R_f yerine konur. f_p = 1/(2πR_pC) üstünde ideal integratöre yaklaşır.' },
      { fig: bodeInt, caption: `Uygulama değerleriyle (R = 10 kΩ, C = 0,1 µF, R_p = 1 MΩ) genlik cevabı: f_p ≈ ${fmt(FP3)} Hz altında 40 dB’de düzleşir, f_u ≈ ${fmt(FU3, 0)} Hz’te 0 dB’den geçer.` },
      { h: 'Türev alıcı' },
      { formula: 'v_ç = −RC · dv_g/dt      H(s) = −sRC', where: 'R ile C yer değiştirir. Kazanç frekansla doğrusal artar: yüksek frekanslı gürültüyü büyütür ve kararsızlığa yatkındır. Pratikte girişe seri küçük bir R eklenir.' },
      { p: 'Türetme integratörün aynası: bu kez C’nin akımı C·dv_g/dt’dir ve R_f üzerinden çıkışa −RC·dv_g/dt gerilimi düşürür. Üçgen dalgayı türev alıcıya verirsen kare dalga geri gelir: üçgenin eğimi her yarım periyotta sabittir.' },
      { p: 'Pratik türev alıcıda girişteki C’ye seri küçük bir R_s eklenir. Böylece yüksek frekansta C kısa devreye dönse bile kazanç −R/R_s ile sınırlanır; devre yalnızca 1/(2πR_sC)’nin altındaki frekanslarda türev alır. İntegratördeki R_p ile türev alıcıdaki R_s aynı fikrin iki yüzüdür: ideal davranışı ancak işe yarayan frekans bandında korumak, bandın dışında kazancı sonlu bir değerde kesmek.' },
      { fig: plot({ series: [{ pts: Array.from({ length: 201 }, (_, i) => { const t = i / 100; return [t, (Math.floor(t * 2) % 2 ? -1 : 1)]; }), label: 'v_g (kare)' }, { pts: Array.from({ length: 201 }, (_, i) => { const t = i / 100; const p = (t * 2) % 2; return [t, p < 1 ? -p * 1.25 + 0.625 : (p - 1) * 1.25 - 0.625]; }), label: 'v_ç (üçgen)' }], x0: 0, x1: 2, y0: -1.2, y1: 1.2, xlabel: 'periyot', ylabel: 'normalize' }), caption: 'Evirici integratör: girişin pozitif yarısında çıkış aşağı iner.' },
      { h: 'Çözümlü örnekler' },
      { example: { title: 'Örnek 1: sabit girişte doyuma kadar geçen süre', q: 'İdeal integratörde (R_p yok) R = 100 kΩ, C = 1 µF, çıkış başlangıçta 0 V. Girişe 0,5 V DC verilirse çıkış eğimi nedir, ±9 V beslemede kaç saniyede doyar?', steps: ['RC = 100 kΩ × 1 µF = 0,1 s.', `Eğim: −0,5/0,1 = ${fmt(E3_SLOPE, 0)} V/s (pozitif giriş, aşağı inen rampa).`, `Alt sınır ${fmt(VSAT_L)} V: t = ${fmt(-VSAT_L)}/5 ≈ ${fmt(E3_TSAT, 2)} s.`], result: `Yaklaşık ${fmt(E3_TSAT, 1)} s sonra çıkış ${fmt(VSAT_L)} V’ta kalır; giriş sıfıra dönse bile kondansatör boşalmaz, çıkış orada bekler.`, verify: [E3_TSAT, 1.796, 0.001] } },
      { example: { title: 'Örnek 2: uygulama devresi, başka bir frekansta', q: 'Uygulamadaki integratöre (R = 10 kΩ, C = 0,1 µF) ±1 V kare dalgayı 250 Hz’te verirsen üçgenin tepe-tepe değeri ne olur?', steps: ['T = 1/250 = 4 ms, yarım periyot 2 ms.', 'RC = 1 ms.', `Δv = 1 V × 2 ms / 1 ms = ${fmt(E3_PP, 1)} V.`], result: `Tepe-tepe ${fmt(E3_PP, 1)} V: frekans arttıkça üçgen küçülür (Δv ∝ 1/f).`, verify: [E3_PP, 2, 0.001] } },
      { example: { title: 'Örnek 3: kayıplı integratörün köşe frekansları', q: 'Uygulamadaki devrede (R = 10 kΩ, C = 0,1 µF, R_p = 1 MΩ) DC kazancı, f_p ve birim kazanç frekansı f_u nedir?', steps: ['DC’de C açık: kazanç −R_p/R = −100 (40 dB).', `f_p = 1/(2π·1 MΩ·0,1 µF) ≈ ${fmt(FP3)} Hz.`, `f_u = 1/(2π·10 kΩ·0,1 µF) ≈ ${fmt(FU3, 1)} Hz.`, 'f_p ile f_u arası iki dekad: bu aralıkta devre ideal integratör gibi −20 dB/dekad düşer.'], result: `100 Hz’lik kare dalga f_p’nin yaklaşık 60 katı üstünde: R_p’nin etkisi ihmal edilebilir.`, verify: [FU3, 159.15, 0.001] } },
      { box: 'mistake', text: 'R_p’yi “gereksiz” diye çıkarmak. Gerçek op-amp’in birkaç mV’luk ofseti ideal integratörde sürekli integre edilir ve çıkış birkaç saniyede doyar. Simülatördeki modelin ofseti çok küçüktür, kayma yavaştır ama yine olur.' },
      { box: 'mistake', text: 'Üçgenin genliğini hesaplamadan düşük frekans seçmek. Δv = V_g·T/(2RC) çıkış aralığını (±9 V beslemede ≈ 16,5 V) aşarsa üçgenin tepeleri kesilir, yamuk bir dalga görürsün.' },
      { box: 'note', text: 'Simülatörde op-amp’in yükselme hızı ve bant genişliği modellenmez; kare dalganın kenarları kusursuzdur. Gerçek LM358 (~0,3 V/µs, ~0,7 MHz) 100 Hz’te aynı sonucu verir, ama kHz’ler üstünde türev alıcı ve integratör idealden belirgin sapar. Ölçtüğün tepe-tepe değer hesaptan birkaç yüzde düşük çıkabilir (bu devrede ≈ 4,7 V); farkın büyük kısmı simülasyonun sonlu zaman adımından (bu frekansta periyot başına yalnız ~40 adım) gelir; fonksiyon üretecinin 50 Ω iç direnci de girişi ~%0,5 azaltır.' },
      { box: 'note', title: 'Kova benzetmesi', text: 'İntegratörü bir kova gibi düşün: v_g/R akımı musluk, C kova, v_ç su seviyesi (ters işaretli). Musluk açık kaldıkça seviye doğrusal değişir; giriş işaret değiştirince yön döner. Kova sonludur (çıkış besleme sınırında doyar); girişin ortalaması sıfır değilse, tek bir mV’luk ofset bile olsa, kova eninde sonunda taşar. R_p bu kovadaki küçük bir delik gibidir: kısa vadede fark edilmez, uzun vadeli birikimi boşaltır.' },
      { recap: ['Sanal toprak, kondansatör akımını v_g/R’de sabit tutar: v_ç = −(1/RC)∫v_g dt.', 'Kare dalga → üçgen; Δv = V_g·T/(2RC).', '|H| = 1/(ωRC): −20 dB/dekad, f_u = 1/(2πRC).', 'Paralel R_p DC kazancını −R_p/R ile sınırlar; f_p = 1/(2πR_pC) altında devre evirici olur.', 'Türev alıcı −sRC: kazanç frekansla artar, gürültüye duyarlıdır.'] },
      { check: [
        { q: 'İntegratörde R’yi iki katına çıkarırsan üçgenin genliği ve f_u nasıl değişir?', a: 'İkisi de yarıya iner: akım v_g/R yarıya düşer, aynı sürede kondansatör yarı gerilime dolar.' },
        { q: 'Kayıplı integratör 0,1 Hz’lik bir sinüs için nasıl davranır (uygulama değerleri)?', a: 'f_p ≈ 1,6 Hz’in altında olduğundan yaklaşık −100 kazançlı evirici gibi: integral almaz, yalnızca yükseltir.' },
        { q: 'İdeal integratörün girişine sıfır ortalamalı bir sinüs verirsen çıkışın DC bileşenini ne belirler?', a: 'Başlangıç koşulu v_ç(0): integralin sabiti. Bu yüzden ideal integratör başladığı yere göre kayık bir sinüs üretebilir.' },
        { q: 'Türev alıcıya üçgen dalga verilirse çıkış neye benzer?', a: 'Kare dalgaya: üçgenin eğimi her yarım periyotta sabit, işaret değiştirerek gider gelir.' },
      ] },
    ],
  'l18-sallenkey': [
      { h: 'Neden önemli?' },
      { p: 'Bir mikrodenetleyici sinyali saniyede 10 000 kez örnekliyorsa 5 kHz’in üstündeki her bileşen, örneklemeden sonra sahte bir düşük frekans gibi görünür (örtüşme, aliasing). Bu yüzden ADC’nin önüne neredeyse her zaman bir **alçak geçiren filtre** konur. Ses sistemlerinde hoparlör ayırıcıları, sensörlerde şebeke gürültüsünü bastıran filtreler de aynı aileden gelir. Bu derste iki direnç, iki kondansatör ve bir izleyiciden oluşan, en çok kullanılan ikinci derece yapıyı türeteceksin.' },
      { h: 'Neden aktif filtre?' },
      { p: 'İki pasif RC basamağı arka arkaya bağlanınca birbirini yükler ve Q ≤ 0,5’te kalır (köşe yumuşak). Op-amp’lı filtreler bobinsiz olarak Q’yu istenen değere getirir, düşük çıkış direnciyle sonraki katı yüklemeden sürer.' },
      { p: '**Q** (kalite faktörü), köşe frekansı çevresindeki cevabın ne kadar “sivri” olduğunu söyler: küçük Q yumuşak bir dönüş, büyük Q köşede bir tepecik demektir. **Derece**, transfer fonksiyonunun paydasındaki s’nin en yüksek kuvvetidir ve köşeden sonraki eğimi belirler: derece başına −20 dB/dekad.' },
      { h: 'Transfer fonksiyonunun türetilmesi' },
      { fig: skFig, caption: 'Birim kazançlı Sallen–Key alçak geçiren: op-amp izleyici, C₁ çıkıştan A düğümüne geri besler.' },
      { steps: ['Op-amp izleyici: V− = v_ç ve kural 2’den V+ = V_B = v_ç.', 'B düğümü (akım girişe girmez): R₂’den gelen akım C₂’ye akar: (V_A − v_ç)/R₂ = sC₂·v_ç, dolayısıyla V_A = v_ç·(1 + sR₂C₂).', 'A düğümü: R₁’den gelen akım R₂’ye ve C₁’e ayrılır: (v_g − V_A)/R₁ = (V_A − v_ç)/R₂ + sC₁·(V_A − v_ç).', 'V_A’yı yerine koy ve düzenle: v_g = v_ç·[s²R₁R₂C₁C₂ + sC₂(R₁ + R₂) + 1].', 'Standart biçimle karşılaştır: 1/ω₀² = R₁R₂C₁C₂ ve 1/(ω₀Q) = C₂(R₁ + R₂).'] },
      { formula: 'H(s) = ω₀² / (s² + (ω₀/Q)·s + ω₀²)\nω₀ = 1/√(R₁R₂C₁C₂)      Q = √(R₁R₂C₁C₂) / [C₂(R₁ + R₂)]', where: 'Birim kazançlı Sallen–Key; C₁ çıkıştan geri besleme kondansatörü, C₂ + girişinden toprağa.' },
      { p: 'C₁’in işi kritik: köşe frekansı çevresinde çıkış, A düğümünü C₁ üzerinden “yukarı çeker” ve bu pozitif geri besleme Q’yu 0,5’in üstüne taşır. R₁ = R₂ = R iken Q = √(C₁/C₂)/2 olur; yani Q’yu yalnızca kondansatör oranı belirler.' },
      { p: 'Sınır durumlara bakmak türetmeyi denetlemenin iyi yoludur. Çok düşük frekansta kondansatörler açık devredir: R₁ ve R₂’den akım geçmez, izleyici girişi aynen verir (|H| = 1). Çok yüksek frekansta C₂ + girişini toprağa kısa devre eder, çıkış sıfıra gider; payda s² ile büyüdüğü için eğim −40 dB/dekad olur. Direnç ve kondansatörlerin yerleri değiştirilirse aynı yapı **yüksek geçiren** Sallen–Key filtreye dönüşür.' },
      { p: `R₁ = R₂ = 10 kΩ, C₁ = 20 nF, C₂ = 10 nF → f_c ≈ ${fmt(FC4, 0)} Hz, Q = √2·10⁻⁸·10⁴ / (10⁻⁸·2·10⁴) ≈ 0,707: **Butterworth** (geçiş bandı en düz).` },
      { formula: '|H(jω)| = 1 / √[(1 − u²)² + (u/Q)²]      u = f/f₀', where: 'Q = 0,707 için 1/√(1 + u⁴) olur: Butterworth. f = f₀’da |H| = Q; Q = 0,707 iken köşe tam −3 dB’dir.' },
      { fig: plot({ series: [{ pts: Array.from({ length: 121 }, (_, i) => { const u = 10 ** (-1 + i / 60); return [Math.log10(u), -10 * Math.log10(1 + u ** 4)]; }), label: '2. derece Butterworth' }, { pts: Array.from({ length: 121 }, (_, i) => { const u = 10 ** (-1 + i / 60); return [Math.log10(u), -10 * Math.log10(1 + u ** 2)]; }), label: '1. derece RC' }], x0: -1, x1: 1, y0: -45, y1: 3, xlabel: 'log₁₀ (f / f_c)', ylabel: 'dB', hlines: [{ y: -3, label: '−3 dB' }], vlines: [{ x: 0, label: 'f_c' }] }), caption: 'İkinci derece filtre köşeden sonra dekad başına 40 dB, birinci derece 20 dB söndürür.' },
      { table: { head: ['Q', 'Tip', 'Özellik'], rows: [['0,5', 'Kritik sönümlü (Bessel’e yakın)', 'Aşmasız adım cevabı, yumuşak köşe'], ['0,707', 'Butterworth', 'En düz geçiş bandı'], ['> 0,707', 'Chebyshev', 'Daha dik geçiş, bantta dalgalanma (tepecik)']] } },
      { fig: qFig, caption: 'Aynı f₀, farklı Q: Q büyüdükçe köşede tepecik oluşur; köşeden uzakta eğimler aynıdır (−40 dB/dekad).' },
      { box: 'tip', text: 'Osiloskobu seçip **📈 Frekans taraması (Bode)** düğmesine basarak bu filtrenin tüm frekans cevabını tek seferde çizdirebilirsin (Ders 5.4).' },
      { h: 'Çözümlü örnekler' },
      { example: { title: 'Örnek 1: 1 kHz Butterworth tasarımı', q: 'C₁ = 20 nF, C₂ = 10 nF ve R₁ = R₂ = R ile köşe frekansı 1 kHz olan birim kazançlı Sallen–Key filtre için R kaç olmalı?', steps: ['Q = √(C₁/C₂)/2 = √2/2 ≈ 0,707: Butterworth, dirençten bağımsız.', 'f₀ = 1/(2π·R·√(C₁C₂)) ⇒ R = 1/(2π·f₀·√(C₁C₂)).', `√(20 nF · 10 nF) ≈ 14,14 nF; R = 1/(2π · 1000 · 14,14·10⁻⁹) ≈ ${fmt(E4_R / 1000)} kΩ.`], result: `R ≈ ${fmt(E4_R / 1000, 1)} kΩ; standart 11 kΩ ile f₀ ≈ ${fmt(1 / (2 * Math.PI * 11e3 * Math.sqrt(2e-16)), 0)} Hz olur.`, verify: [E4_R, 11254, 0.001] } },
      { example: { title: 'Örnek 2: uygulama filtresi, 2 kHz’te', q: `Uygulamadaki filtrede (f_c ≈ ${fmt(FC4, 0)} Hz, Q = 0,707) 1 V tepe genlikli 2 kHz sinüsün çıkış genliği ne olur?`, steps: [`u = 2000/${fmt(FC4, 1)} ≈ ${fmt(2000 / FC4, 3)}.`, `u⁴ ≈ ${fmt((2000 / FC4) ** 4, 2)}; |H| = 1/√(1 + u⁴) ≈ ${fmt(E4_G, 3)}.`, `dB olarak: 20·log₁₀(${fmt(E4_G, 3)}) ≈ ${fmt(db(E4_G), 1)} dB.`], result: `Çıkış yaklaşık ${fmt(E4_G, 2)} V tepe (${fmt(db(E4_G), 1)} dB). Birinci derece RC aynı oranda yalnızca ≈ ${fmt(db(1 / Math.sqrt(1 + (2000 / FC4) ** 2)), 1)} dB söndürürdü.`, verify: [E4_G, 0.3019, 0.002] } },
      { example: { title: 'Örnek 3: C₁ büyüyünce tepecik', q: 'R₁ = R₂ = 10 kΩ, C₂ = 10 nF tutulup C₁ = 40 nF yapılırsa f₀, Q, en büyük kazanç ve tepeciğin frekansı ne olur?', steps: [`f₀ = 1/(2π·10k·√(40n·10n)) = 1/(2π·10k·20 nF) ≈ ${fmt(E4_F0, 0)} Hz.`, `Q = √(40/10)/2 = ${fmt(E4_Q, 1)}.`, `Q > 0,707 olduğunda tepe |H|max = Q/√(1 − 1/(4Q²)) ≈ ${fmt(E4_PEAK, 3)} (${fmt(db(E4_PEAK), 2)} dB).`, `Tepe frekansı f₀·√(1 − 1/(2Q²)) ≈ ${fmt(E4_FPK, 0)} Hz.`], result: `Köşe ${fmt(E4_F0, 0)} Hz’e iner ve cevapta ≈ ${fmt(db(E4_PEAK), 1)} dB’lik bir tepecik çıkar; adım cevabı da artık aşma yapar.`, verify: [E4_PEAK, 1.1547, 0.001] } },
      { box: 'mistake', text: `C₁ ile C₂’yi karıştırmak. C₁ = 10 nF (geri besleme), C₂ = 20 nF (toprağa) takılırsa f₀ aynı kalır ama Q = ${fmt(Q_SWAP, 3)}’e düşer: köşe çok yumuşar, f₀’da kazanç −3 dB yerine ≈ ${fmt(db(Q_SWAP), 0)} dB olur.` },
      { box: 'mistake', text: 'Köşe frekansında kazancın her zaman −3 dB olduğunu sanmak. f₀’da |H| = Q’dur; −3 dB yalnızca Butterworth (Q = 0,707) için köşeye denk gelir.' },
      { box: 'note', text: 'Simülatördeki op-amp modelinin bant genişliği sınırı yoktur, dolayısıyla filtre hangi frekansta denenirse denensin ideal formüle uyar. Gerçek LM358’in ~0,7 MHz’lik GBW’si ve yükselme hızı, yüksek frekanslarda çıkışın C₁ üzerinden gelen sinyali bastıramamasına yol açar; söndürme bir noktadan sonra yeniden azalır. Bu etki modellenmez. Kondansatörler ideal ve tam değerindedir (gerçekte %5–10 tolerans Q ve f₀’ı kaydırır).' },
      { box: 'note', title: 'Neden op-amp gerekir?', text: 'Her bağımsız enerji deposu (kondansatör) bir kutup ekler: tek RC −20 dB/dekad, iki RC −40 dB/dekad eğim verir. Ama iki pasif RC’yi art arda bağlamak Q’yu en fazla 0,5’te tutar: kutuplar gerçel kalır, köşe yumuşaktır. Sallen–Key’deki pozitif geri besleme kutupları karmaşık düzleme taşır ve Q’yu 0,5’in üstüne çıkararak köşeyi keskinleştirir.' },
      { recap: ['Sallen–Key: izleyici op-amp + 2R + 2C, ikinci derece alçak geçiren.', 'Düğüm denklemlerinden H(s) = 1/(s²R₁R₂C₁C₂ + sC₂(R₁ + R₂) + 1).', 'ω₀ = 1/√(R₁R₂C₁C₂); eşit dirençlerde Q = √(C₁/C₂)/2.', 'Butterworth (Q = 0,707): köşede −3 dB, ötesinde −40 dB/dekad.', 'f₀’da |H| = Q: büyük Q tepecik ve aşma demektir.'] },
      { check: [
        { q: 'Tüm dirençleri iki katına çıkarırsan f₀ ve Q nasıl değişir?', a: 'f₀ yarıya iner (√(R₁R₂) iki kat), Q değişmez: payda ve paydaki R’ler oranda sadeleşir.' },
        { q: 'Neden pasif iki RC katıyla Q = 0,707 elde edilemez?', a: 'Pasif RC ağının kutupları gerçek eksende kalır, en iyi durumda Q = 0,5. Sallen–Key’de çıkıştan C₁ üzerinden gelen geri besleme kutupları karmaşık yapar ve Q’yu yükseltir.' },
        { q: 'Butterworth filtrede f = 10·f_c’de kazanç kaç dB’dir?', a: '−10·log₁₀(1 + 10⁴) ≈ −40 dB: bir dekad, iki derece.' },
        { q: 'Bu filtrenin girişine 50 Hz’lik bir sinüs verirsen çıkışın genliği ve faz kayması ne olur?', a: `f/f₀ ≈ 0,04: genlik pratikte 1 (0 dB), faz kayması çok küçük (−atan[(u/Q)/(1 − u²)] ≈ −${fmt((Math.atan((50 / FC4) / Math.SQRT1_2 / (1 - (50 / FC4) ** 2)) * 180) / Math.PI, 1)}°). Geçiş bandındadır.` },
      ] },
    ],
  'l18-osilator': [
      { h: 'Neden önemli?' },
      { p: 'Akşam alacakaranlığında yanan bir sokak lambası düşün: ışık sensörünün gerilimi eşik çevresinde yavaşça ve gürültüyle dolaşır. Basit bir eşik karşılaştırıcısı bu sırada lambayı saniyede onlarca kez yakıp söndürür. Çözüm, eşiği çıkışın durumuna bağlamaktır: lamba bir kez yandıysa sönmesi için ışığın belirgin biçimde artması gerekir. Bu fikir **Schmitt tetikleyicidir**; ona bir RC eklediğinde ise kendi kendine salınan bir saat elde edersin.' },
      { h: 'Karşılaştırıcı: geri beslemesiz op-amp' },
      { p: `Geri besleme yoksa op-amp’in transfer eğrisi (18.1’deki açık çevrim eğrisi) çok diktir: bu modelde yaklaşık ±1 mV’luk bir fark çıkışı bir sınırdan öbürüne taşır. Bir girişe referans, öbürüne sinyal verilirse çıkış “sinyal referanstan büyük mü?” sorusunun cevabını verir: ya ${fmt(VSAT_H, 1)} V ya ${fmt(VSAT_L)} V. Sorun: sinyalin üstündeki birkaç mV’luk gürültü bile eşik çevresinde çıkışı defalarca çevirir.` },
      { h: 'Schmitt tetikleyici' },
      { p: 'Çıkış, bir bölücüyle **+ girişine** geri beslenir (pozitif geri besleme). Çıkış her zaman doyumdadır; eşik çıkışın durumuna bağlıdır: yukarı geçiş için V_TH = β·V_sat+, aşağı geçiş için V_TL = β·V_sat−. Aradaki **histerezis** gürültülü yavaş sinyallerin çıkışta titreşim (çoklu geçiş) yaratmasını önler.' },
      { fig: schFig, caption: 'Evirici Schmitt tetikleyici: sinyal − girişine, çıkışın β kesri R₁–R₂ bölücüsüyle + girişine.' },
      { steps: ['+ girişi akım çekmez, R₁–R₂ saf bir bölücüdür: V+ = β·v_ç, β = R₂/(R₁ + R₂).', 'Çıkış V_sat+’dayken V+ = β·V_sat+. v_g bu değeri aşınca V+ − V− negatife döner ve çıkış V_sat−’ye geçer: üst eşik V_TH = β·V_sat+.', 'Geçiş kendini besler: çıkış düşerken V+ de düşer, fark daha da negatifleşir. Bu yüzden geçiş ara değerde durmaz (negatif geri beslemenin tersi).', 'Çıkış artık V_sat−’de, V+ = β·V_sat−. Geri dönüş için v_g bu yeni ve daha düşük eşiğin altına inmelidir: V_TL = β·V_sat−.'] },
      { formula: 'β = R₂ / (R₁ + R₂)      V_TH = β·V_sat+      V_TL = β·V_sat−', where: `R₁ = R₂ → β = 0,5. Bu modelde ±9 V beslemede V_sat+ ≈ ${fmt(VSAT_H, 1)} V, V_sat− ≈ ${fmt(VSAT_L, 2)} V.` },
      { fig: hystFig, caption: `Histerezis çevrimi (β = 0,5): girişin artarken ${fmt(VTH)} V’ta, azalırken ${fmt(VTL)} V’ta çıkışı çevirdiğine dikkat et. Eşikler arasında çıkış geçmişini hatırlar.` },
      { p: 'Benzetme: bir kapı mandalı. Kapıyı açmak için kolu belirli bir noktanın ötesine itmen, kapatmak için de başka bir noktaya çekmen gerekir; arada kapı son durumunda kalır. Benzetmenin bozulduğu yer: mandal mekanik olarak tutar, Schmitt ise durumunu yalnızca besleme varken, çıkışın + girişine geri verdiği gerilim sayesinde “hatırlar”.' },
      { h: 'Relaksasyon osilatörü' },
      { p: '− girişine çıkıştan bir RC bağlanır. Kondansatör çıkışa doğru dolar; eşiği geçince çıkış ters döner ve kondansatör diğer yöne dolmaya başlar. Sonuç: çıkışta kare dalga, kondansatörde üstel “üçgen”.' },
      { steps: ['Çıkış V_H’deyken kondansatör R üzerinden V_H’ye doğru dolar: v_C(t) = V_H + (v_C(0) − V_H)·e^(−t/RC).', 'Başlangıç alt eşik V_TL, bitiş üst eşik V_TH: V_TH = V_H + (V_TL − V_H)·e^(−t₁/RC).', 't₁’i çöz: t₁ = RC·ln[(V_H − V_TL)/(V_H − V_TH)].', 'Düşüş yarısı aynı mantıkla V_L’ye doğru: t₂ = RC·ln[(V_L − V_TH)/(V_L − V_TL)]. Periyot T = t₁ + t₂.', 'Simetrik doyumda (V_L = −V_H) iki yarı eşittir ve V_TH = βV_H yazılınca T = 2RC·ln[(1 + β)/(1 − β)] çıkar.'] },
      { formula: 'Simetrik doyumda:  T = 2RC · ln[(1 + β)/(1 − β)]     β = 0,5 → T ≈ 2,2·RC', where: `Asimetrik doyum hesabıyla (bu model) R = 10k, C = 1 µF → T ≈ ${fmt(T5 * 1000, 2)} ms, f ≈ ${fmt(1 / T5, 0)} Hz.` },
      { fig: waveFig, caption: `Uygulama değerleriyle hesaplanan dalga biçimleri: kondansatör iki eşik arasında üstel olarak gidip gelir. Asimetrik sınırlar yüzünden yüksek ve alçak yarılar biraz farklı uzunluktadır (${fmt(T_HIGH * 1000, 1)} ms ve ${fmt(T_LOW * 1000, 1)} ms).` },
      { table: { head: ['Devre', 'Geri besleme', 'Çıkış', 'Kullanım'], rows: [['Yükselteç', 'negatif', 'doğrusal, sınırlar arasında', 'kazanç, filtre'], ['Karşılaştırıcı', 'yok', 'iki durum, tek eşik', 'temiz sinyalde eşik algılama'], ['Schmitt tetikleyici', 'pozitif', 'iki durum, iki eşik', 'gürültülü sinyalde eşik algılama'], ['Relaksasyon osilatörü', 'pozitif + RC negatif', 'kare dalga', 'saat, ton üreteci']] } },
      { h: 'Sinüs osilatörleri ve Barkhausen ölçütü' },
      { p: 'Doğrusal bir osilatör, döngü kazancı Aβ(jω₀) = 1 (genlik 1, faz 0°/360°) olan frekansta salınır. **Wien köprüsü** (A = 3, RC köprüsü), **RC faz kaydırmalı** (3 RC katı 180°, A ≥ 29), **Colpitts/Hartley** (LC tank) ve **kristal** osilatörler bu ilkeyle çalışır. Genliği sabitlemek için kazancı hafif azaltan doğrusal olmayan bir eleman (lamba, diyot, JFET) gerekir.' },
      { h: 'Çözümlü örnekler' },
      { example: { title: 'Örnek 1: β = 1/3 ile eşikler', q: '±9 V beslemeli modelde R₁ = 20 kΩ, R₂ = 10 kΩ olan evirici Schmitt tetikleyicinin eşikleri ve histerezis genişliği nedir?', steps: ['β = 10/(20 + 10) = 1/3.', `V_TH = ${fmt(VSAT_H, 1)}/3 = ${fmt(E5_TH, 3)} V.`, `V_TL = ${fmt(VSAT_L)}/3 ≈ ${fmt(E5_TL, 3)} V.`, `Genişlik: ${fmt(E5_TH, 3)} − (${fmt(E5_TL, 3)}) ≈ ${fmt(E5_TH - E5_TL, 2)} V.`], result: `Eşikler +${fmt(E5_TH, 2)} V ve ${fmt(E5_TL, 2)} V; histerezis ≈ ${fmt(E5_TH - E5_TL, 2)} V.`, verify: [E5_TH - E5_TL, 5.493, 0.001] } },
      { example: { title: 'Örnek 2: uygulama osilatörünün yükselen yarısı', q: 'Uygulamadaki osilatörde (R = 10 kΩ, C = 1 µF, β = 0,5) çıkış yüksekken kondansatörün alt eşikten üst eşiğe dolması ne kadar sürer?', steps: [`Eşikler: V_TH = ${fmt(VTH)} V, V_TL = ${fmt(VTL)} V; dolum hedefi V_H = ${fmt(VSAT_H, 1)} V.`, `t₁ = RC·ln[(V_H − V_TL)/(V_H − V_TH)] = 10 ms · ln(${fmt(VSAT_H - VTL)}/${fmt(VSAT_H - VTH)}).`, `ln(${fmt((VSAT_H - VTL) / (VSAT_H - VTH), 3)}) ≈ ${fmt(Math.log((VSAT_H - VTL) / (VSAT_H - VTH)), 3)} ⇒ t₁ ≈ ${fmt(T_HIGH * 1000, 2)} ms.`], result: `Yüksek yarı ≈ ${fmt(T_HIGH * 1000, 2)} ms. Periyot için alçak yarıyı da aynı yöntemle hesaplayıp eklemelisin.`, verify: [T_HIGH * 1000, 11.623, 0.001] } },
      { example: { title: 'Örnek 3: gürültüye göre histerezis seçimi', q: 'Sinyalde yaklaşık 0,4 V tepe-tepe gürültü var. Histerezisin en az 0,5 V olması isteniyor. R₂ = 1 kΩ iken R₁ en çok ne olabilir (±9 V, bu model)?', steps: [`Genişlik β·(V_sat+ − V_sat−) = β·${fmt(SPAN)} V ≥ 0,5 V ⇒ β ≥ ${fmt(0.5 / SPAN, 4)}.`, `β = R₂/(R₁ + R₂) ⇒ R₁ ≤ R₂·(1 − β)/β ≈ ${fmt((1 - 0.5 / SPAN) / (0.5 / SPAN), 1)} kΩ.`, `Standart 30 kΩ seç: β = 1/31, genişlik ≈ ${fmt(E5_DV, 3)} V.`], result: `R₁ = 30 kΩ ile histerezis ≈ ${fmt(E5_DV, 2)} V; gürültünün tepe-tepe değerinden geniş olduğu için çoklu geçiş olmaz.`, verify: [E5_DV, 0.5316, 0.001] } },
      { box: 'mistake', text: 'Schmitt devresinde geri beslemeyi − girişine bağlamak: devre doğrusal bir yükselteç olur, histerezis kaybolur ve osilasyon oluşmaz.' },
      { box: 'mistake', text: 'Eşikleri besleme geriliminden hesaplamak. Eşikler β·V_sat’tır ve V_sat beslemeden farklıdır: bu modelde üstte 1,5 V, altta 0,02 V eksik. ±9 V ile ±4,5 V eşik beklersen üst eşikte yanılırsın.' },
      { box: 'note', text: 'Simülatörde op-amp çıkışı anında geçiş yapar (yükselme hızı modellenmez), bu yüzden kare dalganın kenarları dikeydir. Gerçek LM358 ~0,3 V/µs ile 16 V’luk bir geçişi ~50 µs’de tamamlar: 45 Hz’te önemsiz, birkaç kHz’te periyodu belirgin uzatır. Gerçek uygulamada bu iş için çıkışı hızlı geçen özel karşılaştırıcılar (LM393 gibi) seçilir.' },
      { box: 'note', title: 'Periyodun fiziksel anlamı', text: 'Kondansatör uzaktaki bir hedefe (±V_sat) doğru üstel olarak ilerler ama yolun ortasında, ±β·V_sat eşiğinde yakalanıp geri döndürülür. β küçükse kondansatör kısa ve hızlı bir yol kat eder, frekans yükselir. β 1’e yaklaştıkça eşik hedefe yaklaşır; üstel eğrinin son kısmı çok yavaş olduğu için periyot logaritmik biçimde uzar.' },
      { recap: ['Geri beslemesiz op-amp bir karşılaştırıcıdır; gürültü eşik çevresinde çoklu geçiş yaratır.', 'Pozitif geri besleme iki eşik üretir: V_TH = β·V_sat+, V_TL = β·V_sat−; arası histerezistir.', 'Schmitt + RC = relaksasyon osilatörü; her yarı periyot RC·ln(...) ile hesaplanır.', 'Simetrik sınırlarda T = 2RC·ln[(1 + β)/(1 − β)].', 'Sinüs osilatörleri Barkhausen ölçütüyle çalışır: Aβ = 1.'] },
      { check: [
        { q: 'Schmitt tetikleyicide R₁’i büyütürsen histerezis nasıl değişir?', a: 'β = R₂/(R₁ + R₂) küçülür, iki eşik sıfıra yaklaşır: histerezis daralır, gürültüye karşı koruma azalır.' },
        { q: 'Relaksasyon osilatöründe C’yi iki katına çıkarırsan kondansatördeki tepe-tepe gerilim değişir mi?', a: 'Hayır. Tepe-tepe değeri eşikler belirler (V_TH − V_TL); C yalnızca bu eşikler arasında geçen süreyi, yani frekansı değiştirir.' },
        { q: 'Bu modelde osilatör çıkışının görev oranı neden tam %50 değildir?', a: `Çıkış sınırları asimetriktir (+${fmt(VSAT_H, 1)} V, ${fmt(VSAT_L)} V); eşikler ve dolum hedefleri farklı olduğundan yüksek ve alçak yarılar farklı sürer.` },
        { q: 'Karşılaştırıcı ile negatif geri beslemeli yükselteç arasındaki temel fark nedir?', a: 'Karşılaştırıcıda çıkış her zaman sınırlardan birindedir ve sanal kısa devre kuralı geçersizdir; yükselteçte çıkış doğrusal bölgede kalır ve V+ ≈ V− olur.' },
      ] },
    ],
};

// ================================================================== Derinleşme (üniversite düzeyi ek bölümler)
// Her dersin özetinden (recap) önce eklenir; özet ve kendini sına listeleri genişletilir.
const sf = fmt;

/** Ek blokları dersin özetinden önce yerleştirir, özet ve kendini sına maddelerini ekler. */
function deepen(theory, extra) {
  for (const [id, d] of Object.entries(extra)) {
    const t = theory[id];
    t.splice(t.findIndex((b) => b.recap), 0, ...d.blocks);
    t.find((b) => b.recap).recap.push(...d.recap);
    t.find((b) => b.check).check.push(...d.check);
  }
}

/** Karmaşık sayı yardımcıları: [re, im] */
const cdiv = ([a, b], [c, d]) => { const m = c * c + d * d; return [(a * c + b * d) / m, (b * c - a * d) / m]; };
const cabs = ([a, b]) => Math.hypot(a, b);

// ---- 18.1 gerçek op-amp: tek kutuplu model (LM358 sınıfı: A₀ = 10⁵, GBW = 1 MHz, SR = 0,3 V/µs)
const OP = { A0: 1e5, GBW: 1e6, SR: 0.3e6 };
OP.fa = OP.GBW / OP.A0;
const bodeOp = plot({
  series: [
    { pts: Array.from({ length: 141 }, (_, i) => { const lf = i / 20; return [lf, db(OP.A0 / Math.hypot(1, 10 ** lf / OP.fa))]; }), label: 'açık çevrim |A|' },
    ...[1, 10, 100].map((g) => ({ pts: Array.from({ length: 141 }, (_, i) => { const lf = i / 20; return [lf, db(g / Math.hypot(1, (10 ** lf * g) / OP.GBW))]; }), label: `1/β = ${g}`, dash: true })),
  ],
  x0: 0,
  x1: 7,
  y0: -10,
  y1: 105,
  xlabel: 'log₁₀ (f / Hz)',
  ylabel: 'dB',
  ticksX: [0, 1, 2, 3, 4, 5, 6, 7],
});
const E4 = { G: 11, Vin: 0.4, Vos: 2e-3, f: 5000 };
E4.fcl = OP.GBW / E4.G;
E4.Vp = E4.G * E4.Vin;
E4.fFP = OP.SR / (2 * Math.PI * E4.Vp);
E4.mag = E4.G / Math.hypot(1, E4.f / E4.fcl);
E4.ph = (Math.atan(E4.f / E4.fcl) * 180) / Math.PI;
E4.exact = (() => { const A = cdiv([OP.A0, 0], [1, E4.f / OP.fa]); return cabs(cdiv(A, [1 + A[0] / E4.G, A[1] / E4.G])); })();
E4.out = E4.Vos * E4.G;
E4.vmax = OP.SR / (2 * Math.PI * 20e3);

// ---- 18.2 enstrümantasyon yükselteci ve direnç toleransı
const cmrrW = (g, eps) => db((1 + g) / (4 * eps));
const cmrrTable = {
  head: ['Direnç toleransı ε', 'G = 1', 'G = 10', 'G = 100'],
  rows: [0.01, 0.001, 0.0001].map((e) => [`%${fmt(e * 100, 2)}`, ...[1, 10, 100].map((g) => `${fmt(cmrrW(g, e), 0)} dB`)]),
};
const IA = { R: 25e3, G1: 100, Rg: 499, R1: 10e3, R2: 40e3, eps: 0.001, vcm: 2.5, exc: 5, sens: 2e-3 };
IA.RgIdeal = (2 * IA.R) / (IA.G1 - 1);
IA.g1 = 1 + (2 * IA.R) / IA.Rg;
IA.g2 = IA.R2 / IA.R1;
IA.G = IA.g1 * IA.g2;
IA.vfs = IA.exc * IA.sens;
IA.vout = IA.G * IA.vfs;
IA.acmExact = (() => {
  const e = IA.eps;
  const [r1, r2, r3, r4] = [IA.R1 * (1 + e), IA.R2 * (1 - e), IA.R1 * (1 - e), IA.R2 * (1 + e)];
  return (r4 * r1 - r2 * r3) / (r1 * (r3 + r4));
})();
IA.acmApprox = (IA.g2 * 4 * IA.eps) / (1 + IA.g2);
IA.cmrr2 = db(IA.g2 / IA.acmExact);
IA.cmrr = db(IA.G / IA.acmExact);
IA.err = IA.vcm * IA.acmExact;

// ---- 18.3 integratörün DC hataları, türev alıcının kararlılığı
const I4 = { R: 20e3, C: 47e-9, Rp: 470e3, Vos: 3e-3, Ib: 50e-9, f: 100 };
I4.fu = 1 / (2 * Math.PI * I4.R * I4.C);
I4.fp = 1 / (2 * Math.PI * I4.Rp * I4.C);
I4.e1 = I4.Vos * (1 + I4.Rp / I4.R);
I4.e2 = I4.Ib * I4.Rp;
I4.r1 = I4.Vos / (I4.R * I4.C);
I4.r2 = I4.Ib / I4.C;
I4.tsat = VSAT_H / (I4.r1 + I4.r2);
I4.phErr = (Math.atan(I4.fp / I4.f) * 180) / Math.PI;
I4.phApprox = ((I4.fp / I4.f) * 180) / Math.PI;
const DIF = { R: 10e3, C: 0.1e-6 };
DIF.fz = 1 / (2 * Math.PI * DIF.R * DIF.C);
DIF.fr = Math.sqrt(OP.GBW * DIF.fz);
const difFig = plot({
  series: [
    { pts: Array.from({ length: 141 }, (_, i) => { const lf = i / 20; return [lf, db(OP.A0 / Math.hypot(1, 10 ** lf / OP.fa))]; }), label: 'açık çevrim |A|' },
    { pts: Array.from({ length: 141 }, (_, i) => { const lf = i / 20; return [lf, db(Math.hypot(1, 10 ** lf / DIF.fz))]; }), label: 'gürültü kazancı |1/β| = |1 + sRC|', dash: true },
  ],
  x0: 0,
  x1: 7,
  y0: -10,
  y1: 105,
  xlabel: 'log₁₀ (f / Hz)',
  ylabel: 'dB',
  ticksX: [0, 1, 2, 3, 4, 5, 6, 7],
  vlines: [{ x: Math.log10(DIF.fr), label: 'kesişim' }],
});

// ---- 18.4 yüksek dereceli Butterworth, Sallen–Key duyarlılığı
const bwQ = (n) => Array.from({ length: Math.floor(n / 2) }, (_, k) => 1 / (2 * Math.sin(((2 * k + 1) * Math.PI) / (2 * n))));
const bwTable = {
  head: ['Derece n', '2. derece katların Q değerleri', 'Ek 1. derece kat'],
  rows: [2, 3, 4, 5, 6, 8].map((n) => [String(n), bwQ(n).map((q) => fmt(q, 3)).reverse().join(' · '), n % 2 ? 'var' : 'yok']),
};
const F4 = { f0: 2000, R: 10e3, ftest: 10e3 };
F4.s = 1 / (2 * Math.PI * F4.f0 * F4.R); // √(C₁C₂)
F4.st = bwQ(4).map((q) => ({ q, c1: 2 * q * F4.s, c2: F4.s / (2 * q) }));
F4.u = F4.ftest / F4.f0;
F4.cascade = F4.st.reduce((p, s) => p * magLP(F4.u, s.q), 1);
F4.bw = 1 / Math.sqrt(1 + F4.u ** 8);
F4.st2 = magLP(F4.u, F4.st[0].q);
const bw4Fig = plot({
  series: [
    ...F4.st.map((s, k) => ({ pts: Array.from({ length: 121 }, (_, i) => { const lu = -1 + i / 60; return [lu, db(magLP(10 ** lu, s.q))]; }), label: `kat ${k + 1}: Q = ${fmt(s.q, 3)}`, dash: true })),
    { pts: Array.from({ length: 121 }, (_, i) => { const lu = -1 + i / 60; return [lu, db(F4.st.reduce((p, s) => p * magLP(10 ** lu, s.q), 1))]; }), label: 'toplam (4. derece)' },
  ],
  x0: -1,
  x1: 1,
  y0: -80,
  y1: 10,
  xlabel: 'log₁₀ (f / f₀)',
  ylabel: 'dB',
  hlines: [{ y: -3, label: '−3 dB' }],
});
const KBW = 3 - Math.SQRT2;

// ---- 18.5 Wien köprüsü
const W4 = { R: 10e3, C: 10e-9, Rg: 10e3, Rf: 22e3, v0: 0.01, v1: 5 };
W4.A = 1 + W4.Rf / W4.Rg;
W4.f0 = 1 / (2 * Math.PI * W4.R * W4.C);
W4.sigma = (W4.A - 3) / (2 * W4.R * W4.C);
W4.tg = Math.log(W4.v1 / W4.v0) / W4.sigma;
W4.fd = W4.f0 * Math.sqrt(1 - ((3 - W4.A) / 2) ** 2);
const PS = { R: 10e3, C: 10e-9 };
PS.f = 1 / (2 * Math.PI * Math.sqrt(6) * PS.R * PS.C);
const wienBeta = (u) => 1 / Math.sqrt(9 + (u - 1 / u) ** 2);
const wienFig = plot({
  series: [{ fn: (lu) => wienBeta(10 ** lu), label: '|β(jω)| Wien ağı' }],
  x0: -1,
  x1: 1,
  y0: 0,
  y1: 0.4,
  xlabel: 'log₁₀ (f / f₀)',
  ylabel: '|β|',
  marks: [{ x: 0, y: 1 / 3, label: '1/3, faz 0°' }],
  hlines: [{ y: 1 / 3 }],
});

deepen(THEORY, {
  'l18-opamp': {
    blocks: [
      { h: 'Derinleşme: kazanç–bant genişliği çarpımı' },
      { p: 'Gerçek bir op-amp’in açık çevrim kazancı frekansla düşer. Kararlılık için içeriden bilerek tek bir baskın kutup yerleştirilir (frekans dengeleme): A(s) = A₀/(1 + s/ω_a). ω_a çok düşüktür (LM358’de A₀ ≈ 10⁵ ve GBW ≈ 0,7 MHz ile f_a ≈ 7 Hz); bunun üstünde |A| ≈ ω_t/ω olur, ω_t = A₀·ω_a. **f_t = A₀·f_a** büyüklüğüne birim kazanç frekansı ya da **kazanç–bant genişliği çarpımı (GBW)** denir.' },
      { steps: ['Evirmeyen yapıda A_cl = A/(1 + Aβ). A(s) = A₀/(1 + s/ω_a) koy.', 'Pay ve paydayı (1 + s/ω_a) ile çarp: A_cl = A₀ / (1 + s/ω_a + A₀β).', '(1 + A₀β)’yı dışarı al: A_cl = [A₀/(1 + A₀β)] / [1 + s/(ω_a(1 + A₀β))].', 'A₀β ≫ 1 iken A₀/(1 + A₀β) ≈ 1/β ve ω_a(1 + A₀β) ≈ β·ω_t.'] },
      { formula: 'A_cl(s) ≈ (1/β) / (1 + s/(β·ω_t))      f_−3dB = β · GBW', where: 'β = R_g/(R_g + R_f). 1/β’ya **gürültü kazancı** denir; evirmeyende kazancın kendisi, evirici yapıda ise |kazanç| + 1’dir. Kazanç × bant genişliği sabittir: kazancı 10 kat artırırsan bant 10 kat daralır.' },
      { fig: bodeOp, caption: 'Tek kutuplu op-amp modeli (A₀ = 10⁵, GBW = 1 MHz: hesap kolaylığı için yuvarlak, genel amaçlı bir değer; LM358’in veri sayfası değeri 0,7 MHz’tir). Kapalı çevrim eğrisi, gürültü kazancı doğrusunun açık çevrim eğrisini kestiği yerde kırılır: orada döngü kazancı Aβ = 1’dir.' },
      { p: '**Yükselme hızı (slew rate, SR)** büyük sinyal sınırıdır: çıkış SR’den hızlı değişemez. Genliği V̂ olan sinüsün en büyük eğimi 2πf·V̂’dır; SR’yi aşarsa sinüs üçgene benzer bir dalgaya bozulur. Bozulmasız tam çıkış verilebilen en yüksek frekansa **tam güç bant genişliği** denir: **f_FP = SR/(2π·V̂)**. Küçük sinyal bant genişliği (β·GBW) ile karıştırılmamalıdır; hangisi küçükse o sınırlar.' },
      { p: '**DC hatalar:** giriş ofset gerilimi V_os, + girişine seri bir kaynak gibi davranır ve gürültü kazancıyla çıkışa taşınır. Giriş kutuplama akımı I_B, R_f üzerinden bir gerilim düşürür. En kötü durumda ikisi toplanır. + girişine R_g ‖ R_f değerinde bir direnç koymak iki girişin kutuplama akımı etkilerini eşitler; geriye yalnızca ofset akımı (I_os = |I_B+ − I_B−|) kalır.' },
      { formula: 'v_ç,DC hata ≈ V_os·(1 + R_f/R_g) + I_B·R_f      R_ç,kapalı = r_o / (1 + Aβ)', where: 'Negatif geri besleme çıkış direncini de döngü kazancı kadar küçültür. **Simülatördeki op-amp modelinde bant genişliği, yükselme hızı ve kutuplama akımı modellenmez**; ofset yalnızca modelin orta nokta kaymasından gelir.' },
      { example: { title: 'Örnek 4: bant, yükselme hızı ve ofset birlikte', q: `GBW = 1 MHz, SR = 0,3 V/µs, V_os = 2 mV olan bir op-amp ile kazancı ${E4.G} olan evirmeyen yükselteç kuruluyor. Giriş ${fmt(E4.Vin, 1)} V tepe sinüs. (a) Küçük sinyal −3 dB bandı, (b) çıkışın bozulmadan verilebildiği en yüksek frekans, (c) ${E4.f / 1000} kHz’de kazancın büyüklüğü ve faz kayması, (d) çıkıştaki DC ofset nedir?`, steps: [
        `(a) β = 1/${E4.G}; f_−3dB = β·GBW ≈ ${fmt(E4.fcl / 1000, 1)} kHz.`,
        `(b) Çıkış tepe değeri V̂ = ${E4.G}·${fmt(E4.Vin, 1)} = ${fmt(E4.Vp, 1)} V. f_FP = SR/(2πV̂) = 0,3·10⁶/(2π·${fmt(E4.Vp, 1)}) ≈ ${fmt(E4.fFP / 1000, 2)} kHz. Bu, küçük sinyal bandından çok düşüktür: bu genlikte sınırı yükselme hızı koyar.`,
        `(c) Tek kutuplu modelle |A_cl| = ${E4.G}/√(1 + (f/f_−3dB)²) ≈ ${fmt(E4.mag, 3)}, faz ≈ −${fmt(E4.ph, 2)}°. A(s)’in tam ifadesiyle A/(1 + Aβ) hesaplanınca ${fmt(E4.exact, 3)} bulunur.`,
        `(d) Ofset gürültü kazancıyla çarpılır: ${E4.Vos * 1000} mV · ${E4.G} = ${fmt(E4.out * 1000, 0)} mV.`,
      ], result: `f_−3dB ≈ ${fmt(E4.fcl / 1000, 1)} kHz, f_FP ≈ ${fmt(E4.fFP / 1000, 1)} kHz, |A_cl(${E4.f / 1000} kHz)| ≈ ${fmt(E4.mag, 2)}, DC ofset ≈ ${fmt(E4.out * 1000, 0)} mV`, verify: [E4.mag, E4.exact, 0.002] } },
      { box: 'design', title: 'Mikrofon ön yükselteci, 40 dB', text: 'Bir dinamik mikrofonun (≈ 5 mV tepe) sinyalini 20 Hz–20 kHz bandında 40 dB yükselten bir ön yükselteç tasarla; GBW = 1 MHz, SR = 0,3 V/µs olan bir op-amp kullanacaksın. **İsterler:** 20 kHz’de kazanç düşüşü 1 dB’den az; çıkış 0,5 V tepeye kadar bozulmasız. **İpucu:** tek katta 1/β = 100 ile bant 10 kHz’de kalır. İki kat (her biri ×10) kullanırsan her katın bandı ≈ 100 kHz olur; iki eş kutbun birleşik −3 dB frekansı f·√(√2 − 1) ≈ 0,64·f’dir. 20 kHz’deki düşüşü ve f_FP’yi kontrol et.' },
      { box: 'read', text: 'Franco, *Design with Operational Amplifiers and Analog Integrated Circuits*: op-amp’in statik sınırlamaları (ofset, kutuplama akımı) ve dinamik sınırlamaları (GBW, yükselme hızı). Sedra–Smith, *Microelectronic Circuits*: ideal olmayan op-amp ve frekans cevabı. Horowitz–Hill, *The Art of Electronics*: op-amp seçimi ve pratik sınırlar.' },
    ],
    recap: ['Tek kutuplu op-amp: f_−3dB = β·GBW (gürültü kazancıyla bölünür); büyük sinyalde f_FP = SR/(2πV̂); DC hata ≈ V_os(1 + R_f/R_g) + I_B·R_f.'],
    check: [
      { q: 'GBW = 1 MHz olan op-amp ile kazancı −10 olan evirici yükselteç kuruluyor. −3 dB bandı kaç kHz?', a: 'Evirici yapıda gürültü kazancı 1 + R_f/R_g = 11’dir; bant ≈ 1 MHz/11 ≈ 91 kHz (100 kHz değil).' },
      { q: 'SR = 0,3 V/µs olan op-amp 20 kHz’de en fazla kaç volt tepe sinüs verebilir?', a: `V̂ = SR/(2πf) = 0,3·10⁶/(2π·20 000) ≈ ${fmt(E4.vmax, 1)} V. Daha büyük genlikte çıkış üçgenimsi biçimde bozulur.` },
    ],
  },
  'l18-toplayici': {
    blocks: [
      { h: 'Derinleşme: gürültü kazancı ve direnç toleransı' },
      { p: 'Toplayıcıda her girişin sinyal kazancı R_f/Rₖ’dir; ama op-amp’in gördüğü geri besleme oranı tüm giriş dirençlerinin paralelinden belirlenir: β = (R₁ ‖ R₂ ‖ …)/[(R₁ ‖ R₂ ‖ …) + R_f]. Giriş sayısı arttıkça gürültü kazancı 1/β = 1 + R_f/(R₁ ‖ R₂ ‖ …) büyür; bant genişliği (β·GBW) daralır, ofset ve op-amp gürültüsü daha çok yükseltilir. Dört eşit girişli birim ağırlıklı bir mikserde her girişin kazancı 1 olduğu hâlde gürültü kazancı 5’tir.' },
      { p: 'Fark yükseltecinin ortak mod reddi tamamen direnç oranlarının eşleşmesine bağlıdır. Ortak mod kazancının genel ifadesi A_cm = (R₄R₁ − R₂R₃)/[R₁(R₃ + R₄)]’dır; oranlar tam eşitse pay sıfırdır. Her direnç ±ε toleranslıysa en kötü durumda oranlar 4ε kadar ayrışır ve:' },
      { formula: 'A_cm ≈ G·δ / (1 + G)      CMRR_en kötü ≈ (1 + G) / (4ε)', where: 'G = R₂/R₁ fark kazancı, δ ≈ 4ε oranların göreli uyumsuzluğu. Kazanç yükseldikçe CMRR de iyileşir. Bu yüzden hassas fark yükselteçleri lazerle ayarlanmış tümleşik direnç ağlarıyla yapılır.' },
      { table: cmrrTable },
      { caption: 'Tek op-amp’lı fark yükseltecinin en kötü durum CMRR’si, direnç toleransına ve fark kazancına göre (op-amp’in kendi CMRR’si sonsuz varsayıldı).' },
      { h: 'Derinleşme: üç op-amp’lı enstrümantasyon yükselteci' },
      { steps: ['Giriş katı: iki evirmeyen tampon; çıkışları R–R_G–R zinciriyle birbirine bağlı.', 'Sanal kısa devre her tamponun − girişini kendi girişine eşitler: R_G’nin uçlarında v_a ve v_b vardır, R_G’den i = (v_b − v_a)/R_G akar.', 'Girişlere akım girmediğinden aynı akım iki R’den de geçer: tampon çıkışlarının farkı i·(2R + R_G) = (v_b − v_a)(1 + 2R/R_G).', 'Ortak mod sinyalde (v_a = v_b) R_G’den akım geçmez: iki çıkış da girişi 1 kazançla izler. Ortak mod kazancı 1, fark kazancı (1 + 2R/R_G).', 'Çıkış katı bir fark yükselteci (kazanç G₂): ortak modu kendi CMRR’siyle bastırır. Toplam CMRR ≈ G₁ · CMRR₂.'] },
      { formula: 'v_ç = (1 + 2R/R_G) · (R₂/R₁) · (v_b − v_a)      CMRR_toplam ≈ G₁ · CMRR₂', where: 'Kazanç tek bir direnç (R_G) ile ayarlanır ve iki giriş de yüksek empedanslıdır; köprü sensörlerinin standart arayüzü budur.' },
      { p: 'İkili ağırlıklı DAC’ın pratik zaafı direnç aralığıdır: n bitte en büyük direnç en küçüğün 2ⁿ⁻¹ katıdır ve hepsinin aynı göreli doğrulukta olması gerekir. **R–2R merdiveni** yalnızca iki değer kullanır: her düğümden sağa bakıldığında 2R ‖ 2R = R görülür, bu yüzden akım her düğümde ikiye bölünür. Tümleşik DAC’lar bu yapıyı tercih eder. Simülatörde dirençler tam değerlidir; tolerans **modellenmez**.' },
      { example: { title: 'Örnek 4: yük hücresi için enstrümantasyon yükselteci', q: `Bir yük hücresi köprüsü ${IA.exc} V ile besleniyor, duyarlılığı ${IA.sens * 1000} mV/V; köprü çıkışlarının ortak modu ${fmt(IA.vcm, 1)} V. Üç op-amp’lı enstrümantasyon yükseltecinde R = ${IA.R / 1000} kΩ, çıkış katı R₂/R₁ = ${IA.R2 / 1000}k/${IA.R1 / 1000}k. Giriş katı kazancı ${IA.G1} olacak biçimde R_G’yi bul ve %1’lik standart değere yuvarla. Tam ölçek çıkışı nedir? Çıkış katının dirençleri %${fmt(IA.eps * 100, 1)} toleranslıysa en kötü CMRR ve ortak modun yarattığı çıkış hatası ne olur?`, steps: [
        `R_G = 2R/(G₁ − 1) = 50 kΩ/${IA.G1 - 1} ≈ ${fmt(IA.RgIdeal, 0)} Ω → E96’dan ${IA.Rg} Ω; G₁ = 1 + 2R/R_G ≈ ${fmt(IA.g1, 1)}.`,
        `Toplam kazanç G = G₁·G₂ ≈ ${fmt(IA.g1, 1)}·${fmt(IA.g2, 0)} ≈ ${fmt(IA.G, 0)}. Tam ölçek fark ${IA.exc}·${IA.sens * 1000} mV = ${fmt(IA.vfs * 1000, 0)} mV → çıkış ≈ ${fmt(IA.vout, 2)} V.`,
        `En kötü dirençler: R₁ ve R₄ +%${fmt(IA.eps * 100, 1)}, R₂ ve R₃ −%${fmt(IA.eps * 100, 1)}. A_cm = (R₄R₁ − R₂R₃)/[R₁(R₃ + R₄)] ≈ ${fmt(IA.acmExact * 1000, 3)}·10⁻³ (yaklaşık formül G₂·4ε/(1 + G₂) = ${fmt(IA.acmApprox * 1000, 2)}·10⁻³).`,
        `Çıkış katının CMRR’si ≈ 20·log(G₂/A_cm) ≈ ${fmt(IA.cmrr2, 1)} dB. Giriş katı ortak modu 1 ile, farkı G₁ ile geçirdiği için toplam CMRR ≈ ${fmt(IA.cmrr, 1)} dB.`,
        `Ortak modun çıkışa sızan kısmı: ${fmt(IA.vcm, 1)} V · A_cm ≈ ${fmt(IA.err * 1000, 1)} mV, yani tam ölçeğin ≈ %${fmt((100 * IA.err) / IA.vout, 2)}’si. Bu sabit bir ofset gibidir ve darasıyla (sıfırlama) giderilebilir; ortak mod değişirse (ör. besleme dalgalanması) hata da değişir.`,
      ], result: `R_G = ${IA.Rg} Ω, çıkış ≈ ${fmt(IA.vout, 2)} V; CMRR ≈ ${fmt(IA.cmrr, 0)} dB, ortak mod hatası ≈ ${fmt(IA.err * 1000, 0)} mV`, verify: [IA.acmExact, IA.acmApprox, 0.01] } },
      { box: 'design', title: 'EKG ön ucu', text: 'Elektrotlardan gelen ≈ 1 mV’luk kalp sinyalini 1000 kat yükselten bir ön uç tasarla. Vücut 50 Hz şebekeden 1 V’a varan ortak mod gerilimi topluyor. **İsterler:** çıkışta 50 Hz bileşeni sinyalin %1’inden küçük olsun (yani CMRR ≥ 100 dB); giriş empedansı ≥ 10 MΩ; tek 5 V besleme. **İpucu:** kazancın büyük kısmını giriş katına ver (CMRR ≈ G₁·CMRR₂); elektrotlardaki DC kutuplanma gerilimi (yüz mV mertebesinde olabilir) giriş katını doyurmasın diye kazancı iki aşamaya böl ve araya bir yüksek geçiren koy. Ortak mod gerilimini ölçüp tersini vücuda geri veren “sağ bacak sürücüsü”nü araştır.' },
      { box: 'read', text: 'Franco, *Design with Operational Amplifiers and Analog Integrated Circuits*: fark ve enstrümantasyon yükselteçleri, direnç uyumsuzluğunun etkisi. Sedra–Smith, *Microelectronic Circuits*: fark yükselteci ve enstrümantasyon yükselteci. Horowitz–Hill, *The Art of Electronics*: hassas ölçüm devreleri ve DAC yapıları.' },
    ],
    recap: ['Gürültü kazancı 1 + R_f/(R₁‖R₂‖…) girişler arttıkça büyür; fark yükseltecinde CMRR_en kötü ≈ (1 + G)/(4ε); üç op-amp’lı yapıda CMRR ≈ G₁·CMRR₂.'],
    check: [
      { q: 'R_f = 10 kΩ ve dört adet 10 kΩ girişli toplayıcının gürültü kazancı kaçtır? GBW = 1 MHz ise bant ne olur?', a: 'R₁‖…‖R₄ = 2,5 kΩ; gürültü kazancı 1 + 10/2,5 = 5; bant ≈ 1 MHz/5 = 200 kHz (her girişin kazancı 1 olduğu hâlde).' },
      { q: 'Enstrümantasyon yükseltecinde ortak mod sinyal giriş katından neden 1 kazançla geçer?', a: 'v_a = v_b iken sanal kısa devre R_G’nin iki ucunu aynı gerilime getirir; R_G’den akım geçmez, dolayısıyla R’lerde de gerilim düşmez ve iki tampon çıkışı girişi aynen izler.' },
    ],
  },
  'l18-integrator': {
    blocks: [
      { h: 'Derinleşme: integratörün DC hataları' },
      { p: 'İdeal integratörün DC kazancı sonsuzdur; bu yüzden op-amp’in giriş hataları da integre edilir. V_os, + girişine seri bir kaynak gibi düşünülür: sanal kısa devre − girişini V_os’ta tutar, R’den V_os/R akımı geçer ve C’yi sürekli doldurur. Kutuplama akımı I_B ise doğrudan C’den çekilir. Çıkış bu yüzden sabit bir eğimle kayar ve sonunda doyar:' },
      { formula: 'İdeal (R_p yok):     dv_ç/dt ≈ V_os/(R·C) + I_B/C\nKayıplı (R_p ile):   v_ç,DC ≈ V_os·(1 + R_p/R) + I_B·R_p', where: 'İşaretler hatanın yönüne bağlıdır; en kötü durumda iki terim toplanır. R_p, DC gürültü kazancını sonsuzdan 1 + R_p/R’ye indirir. Simülatörde kutuplama akımı modellenmez; ofset modelin orta nokta kaymasından gelir.' },
      { p: 'Bedeli: R_p integratörü f_p = 1/(2πR_pC) altında bir evirici yükseltece çevirir. f ≫ f_p’de faz −90°’ye (evirme dışında) yaklaşır; faz hatası atan(f_p/f) ≈ f_p/f radyandır. Sonlu A₀ da benzer biçimde davranır: R_p olmasa bile DC kazanç A₀ ile sınırlıdır ve integratörün kutbu yaklaşık 1/(2π·A₀·RC)’ye kayar. Yüksek frekans tarafında ise op-amp’in GBW’si devreye girer ve ideal −20 dB/dekad eğrisinden ayrılma f_t çevresinde başlar.' },
      { h: 'Derinleşme: türev alıcı neden çınlar?' },
      { p: 'Türev alıcıda geri besleme ağı R ile girişteki C’den oluşur; op-amp’in gördüğü gürültü kazancı 1/β = 1 + sRC’dir: f_z = 1/(2πRC) üstünde +20 dB/dekad yükselir. Açık çevrim kazancı ise −20 dB/dekad iner. Kararlılığı belirleyen, iki eğrinin kesiştiği yerdeki **yaklaşma hızı**dır: burada 40 dB/dekad. Döngü kazancının fazı −180°’ye yaklaşır, faz payı neredeyse sıfırdır. Sonuç: kesişim frekansında sönümü çok az bir rezonans, yani adım girişinde uzun süren çınlama.' },
      { formula: 'f_kesişim ≈ √(GBW · f_z) = √(GBW / (2πRC))', where: 'Çare, girişteki C’ye seri R_s (gürültü kazancını yüksek frekansta 1 + R/R_s’de durdurur) ve/veya R’ye paralel küçük bir C_f’dir: ikisi de kesişimde yaklaşma hızını 20 dB/dekada indirir.' },
      { fig: difFig, caption: `R = 10 kΩ, C = 0,1 µF’lık türev alıcı, GBW = 1 MHz’lik op-amp ile: gürültü kazancı f_z ≈ ${fmt(DIF.fz, 0)} Hz’ten sonra yükselir ve açık çevrim eğrisini ≈ ${fmt(DIF.fr / 1000, 1)} kHz’te keser. Simülatörde op-amp bant genişliği modellenmediği için bu çınlama görülmez.` },
      { example: { title: 'Örnek 4: kayıplı integratörün hata bütçesi', q: `Bir integratörde R = ${I4.R / 1000} kΩ, C = ${I4.C * 1e9} nF, R_p = ${I4.Rp / 1000} kΩ. Op-amp’in V_os = ${I4.Vos * 1000} mV, I_B = ${I4.Ib * 1e9} nA. (a) f_u ve f_p, (b) çıkıştaki en kötü DC hata, (c) R_p sökülürse çıkışın +${fmt(VSAT_H, 1)} V’a doyması için geçen süre, (d) ${I4.f} Hz’te faz hatası nedir?`, steps: [
        `(a) f_u = 1/(2πRC) ≈ ${fmt(I4.fu, 1)} Hz, f_p = 1/(2πR_pC) ≈ ${fmt(I4.fp, 2)} Hz; DC kazanç R_p/R = ${fmt(I4.Rp / I4.R, 1)}.`,
        `(b) Ofset terimi: ${I4.Vos * 1000} mV·(1 + ${fmt(I4.Rp / I4.R, 1)}) ≈ ${fmt(I4.e1 * 1000, 1)} mV; kutuplama terimi: ${I4.Ib * 1e9} nA·${I4.Rp / 1000} kΩ ≈ ${fmt(I4.e2 * 1000, 1)} mV. En kötü durumda toplam ≈ ${fmt((I4.e1 + I4.e2) * 1000, 0)} mV.`,
        `(c) Eğim: V_os/(RC) ≈ ${fmt(I4.r1, 2)} V/s ve I_B/C ≈ ${fmt(I4.r2, 2)} V/s; toplam ≈ ${fmt(I4.r1 + I4.r2, 2)} V/s. ${fmt(VSAT_H, 1)} V’a ≈ ${fmt(I4.tsat, 2)} s’de ulaşır.`,
        `(d) Faz hatası = atan(f_p/f) = atan(${fmt(I4.fp / I4.f, 4)}) ≈ ${fmt(I4.phErr, 2)}°; küçük açı yaklaşımı f_p/f radyan ≈ ${fmt(I4.phApprox, 2)}°.`,
      ], result: `DC hata ≈ ${fmt((I4.e1 + I4.e2) * 1000, 0)} mV (R_p ile); R_p’siz ≈ ${fmt(I4.tsat, 1)} s’de doyum; faz hatası ≈ ${fmt(I4.phErr, 1)}°`, verify: [I4.phErr, I4.phApprox, 0.01] } },
      { box: 'design', title: 'Kare–üçgen fonksiyon üreteci', text: 'Bir integratör ile evirmeyen bir Schmitt tetikleyiciyi halka hâline getirip 1 kHz’te ±5 V üçgen ve kare dalga üreten bir devre tasarla (±9 V besleme). **İsterler:** frekans tek bir potansiyometreyle 100 Hz–1 kHz arasında ayarlanabilsin, üçgenin genliği frekansla değişmesin. **İpucu:** üçgenin tepe değeri Schmitt eşiklerine eşittir; integratörün eğimi kare dalga genliği/(RC)’dir. Frekansı R, C ve Schmitt direnç oranı cinsinden türet. Op-amp’in yükselme hızı kare dalganın kenarlarını ve üçgenin tepelerini nasıl etkiler?' },
      { box: 'read', text: 'Franco, *Design with Operational Amplifiers and Analog Integrated Circuits*: integratörler, türev alıcılar ve kararlılık (gürültü kazancı, yaklaşma hızı). Sedra–Smith, *Microelectronic Circuits*: op-amp integratörü ve türev alıcı, DC hataların etkisi. Horowitz–Hill, *The Art of Electronics*: integratörlerin pratik sorunları.' },
    ],
    recap: ['İdeal integratör V_os ve I_B’yi de integre eder (eğim V_os/RC + I_B/C); R_p ile DC hata V_os(1 + R_p/R) + I_B·R_p. Türev alıcı √(GBW·f_z) çevresinde 40 dB/dekad yaklaşma yüzünden çınlar.'],
    check: [
      { q: 'İdeal integratörde girişi topraklasan bile çıkış neden zamanla doyar?', a: 'Op-amp’in ofset gerilimi R üzerinden V_os/R akımı, kutuplama akımı da I_B akımı çeker; bu akımlar C’yi sürekli doldurur. DC kazanç sonsuz olduğundan çıkış rampa çizerek bir sınıra gider. R_p bu kazancı sınırlar.' },
      { q: 'R = 10 kΩ, C = 0,1 µF’lık türev alıcı GBW = 1 MHz’lik op-amp ile kurulursa çınlama yaklaşık hangi frekansta görülür?', a: `f_z = 1/(2πRC) ≈ ${fmt(DIF.fz, 0)} Hz; kesişim √(GBW·f_z) ≈ ${fmt(DIF.fr / 1000, 1)} kHz civarında.` },
    ],
  },
  'l18-sallenkey': {
    blocks: [
      { h: 'Derinleşme: kutuplar, duyarlılık ve eşit elemanlı tasarım' },
      { p: 'İkinci derece paydanın kökleri s = −ω₀/(2Q) ± jω₀·√(1 − 1/(4Q²))’dir. Q > 0,5 iken kutuplar karmaşık eşleniktir; s-düzleminde orijinden ω₀ uzaklıkta, sanal eksenle açısı Q ile belirlenir: Q büyüdükçe kutuplar sanal eksene yaklaşır, tepecik ve adım cevabında aşma büyür. Q → ∞ kutupları eksene oturtur: osilatör.' },
      { p: '**Duyarlılık**, bir elemandaki göreli değişimin bir büyüklükte yarattığı göreli değişimdir: S_x^Q = (x/Q)·∂Q/∂x. Birim kazançlı Sallen–Key’de ω₀’ın her elemana duyarlılığı −1/2’dir; Q’nun C₁ ve C₂’ye duyarlılığı ±1/2, R₁ = R₂ iken dirençlere duyarlılığı sıfırdır. Bu küçük değerler birim kazançlı yapıyı toleranslara karşı dayanıklı kılar.' },
      { p: 'Pratikte sık kullanılan öteki seçenek **eşit elemanlı** yapıdır: R₁ = R₂ = R, C₁ = C₂ = C ve op-amp K = 1 + R_b/R_a kazançlı evirmeyen yükselteç. Düğüm denklemleri aynı yolla çözülünce ω₀ = 1/(RC) ve Q = 1/(3 − K) çıkar. Q yalnızca kazançla ayarlanır, ama duyarlılık K → 3’te patlar:' },
      { formula: 'Q = 1/(3 − K)      S_K^Q = K/(3 − K)      Butterworth: K = 3 − √2 ≈ 1,586', where: `Butterworth için S_K^Q ≈ ${fmt(KBW / (3 - KBW), 2)}: K’daki %1 hata Q’da ≈ %${fmt(KBW / (3 - KBW), 1)} hata yapar. Q = 10 için K = 2,9 ve S ≈ 29: %1’lik direnç hatası Q’yu ≈ %29 değiştirir, K ≥ 3 ise devre salınır.` },
      { h: 'Derinleşme: yüksek dereceli filtreler' },
      { p: 'n. derece bir filtre, ikinci derece katların (n tekse bir de birinci derece katın) art arda bağlanmasıyla yapılır. Butterworth kutupları birim çember üzerinde eşit aralıklı dizilir; her kutup çiftinin Q’su Q_k = 1/(2·sin((2k − 1)π/(2n))) olur. Toplam cevap katların çarpımıdır; tek tek katlar Butterworth değildir, yalnızca çarpımları maksimum düzdür. Pratik kural: tepecikli (yüksek Q) kat sinyal yolunun sonuna konur ki önceki katlarda doymaya yol açmasın.' },
      { table: bwTable },
      { caption: 'Butterworth katlarının Q değerleri (koddan hesaplandı). Diğer tipler (Bessel, Chebyshev) için hem Q hem de her katın f₀’ı tablolardan alınır; Butterworth’te tüm katlar aynı f₀’dadır.' },
      { fig: bw4Fig, caption: 'Dördüncü derece Butterworth: Q ≈ 0,541 ve Q ≈ 1,307 katlarının ayrı ayrı ve birlikte cevabı. Toplam eğri köşeye kadar düz, sonra −80 dB/dekad iner.' },
      { p: 'Gerçek op-amp’le iki ikincil etki vardır. Birincisi GBW: op-amp kazancı f₀ çevresinde hâlâ büyük olmalıdır, yoksa Q ve f₀ kayar (yüksek Q’lu katlar daha hassastır). İkincisi, birim kazançlı Sallen–Key alçak geçirende çok yüksek frekansta sinyal C₁ üzerinden doğrudan çıkışa sızar ve op-amp’in çıkış direnci ile döngü kazancı bunu bastıramaz: durdurma bandındaki zayıflama bir noktadan sonra yeniden azalır. **Simülatörde op-amp ideal olduğundan bu etkiler görülmez.**' },
      { example: { title: 'Örnek 4: dördüncü derece Butterworth kademesi', q: `f₀ = ${F4.f0 / 1000} kHz’lik dördüncü derece Butterworth alçak geçiren filtreyi iki birim kazançlı Sallen–Key katıyla kur; her katta R₁ = R₂ = ${F4.R / 1000} kΩ. Kondansatör değerlerini bul. ${F4.ftest / 1000} kHz’te toplam zayıflama kaç dB olur ve bu değer tek bir ikinci derece Butterworth ile nasıl karşılaştırılır?`, steps: [
        `R₁ = R₂ = R iken Q = ½·√(C₁/C₂) ve ω₀ = 1/(R·√(C₁C₂)). Buradan √(C₁C₂) = 1/(2πf₀R) ≈ ${fmt(F4.s * 1e9, 3)} nF, C₁ = 2Q·√(C₁C₂), C₂ = √(C₁C₂)/(2Q).`,
        `Tablodan n = 4 için Q = ${fmt(F4.st[0].q, 3)} ve ${fmt(F4.st[1].q, 3)}.`,
        `Kat 1 (Q = ${fmt(F4.st[0].q, 3)}): C₁ ≈ ${fmt(F4.st[0].c1 * 1e9, 2)} nF, C₂ ≈ ${fmt(F4.st[0].c2 * 1e9, 2)} nF.`,
        `Kat 2 (Q = ${fmt(F4.st[1].q, 3)}): C₁ ≈ ${fmt(F4.st[1].c1 * 1e9, 2)} nF, C₂ ≈ ${fmt(F4.st[1].c2 * 1e9, 2)} nF.`,
        `u = f/f₀ = ${fmt(F4.u, 0)}: katların çarpımı |H₁|·|H₂| ≈ ${F4.cascade.toExponential(3).replace('.', ',')} → ${sf(db(F4.cascade), 1)} dB. Butterworth formülü 1/√(1 + u⁸) ile aynı.`,
        `Tek ikinci derece Butterworth aynı frekansta ${sf(db(1 / Math.sqrt(1 + F4.u ** 4)), 1)} dB verirdi: iki kat, yaklaşık ${fmt(db(1 / Math.sqrt(1 + F4.u ** 4)) - db(F4.cascade), 0)} dB daha fazla bastırır.`,
      ], result: `Kat 1: ${fmt(F4.st[0].c1 * 1e9, 2)} nF / ${fmt(F4.st[0].c2 * 1e9, 2)} nF, kat 2: ${fmt(F4.st[1].c1 * 1e9, 2)} nF / ${fmt(F4.st[1].c2 * 1e9, 2)} nF; ${F4.ftest / 1000} kHz’te ${sf(db(F4.cascade), 1)} dB`, verify: [F4.cascade, F4.bw, 0.001] } },
      { box: 'design', title: 'ADC öncesi örtüşme önleyici filtre', text: 'Saniyede 10 000 örnek alan 10 bitlik bir ADC’nin önüne Butterworth alçak geçiren bir filtre tasarla. **İsterler:** 0–1 kHz geçiş bandında düşüş 0,5 dB’den az; f_s/2 = 5 kHz ve üstünde zayıflama en az 60 dB (≈ 10 bitin 1 LSB’si). **İpucu:** Butterworth zayıflaması 10·log₁₀(1 + (f/f_c)^(2n))’dir; iki koşul f_c ve n için iki eşitsizlik verir, en küçük n’yi bul. Çıkan derece pratik değilse örnekleme frekansını artırmayı (aşırı örnekleme) ya da Chebyshev gibi daha dik bir tipi düşün. Katları birim kazançlı Sallen–Key ile kur ve yüksek Q’lu katı sona koy.' },
      { box: 'read', text: 'Franco, *Design with Operational Amplifiers and Analog Integrated Circuits*: aktif filtreler, Sallen–Key ve çok katlı tasarım. Van Valkenburg, *Analog Filter Design*: yaklaşım fonksiyonları (Butterworth, Chebyshev, Bessel) ve duyarlılık. Sedra–Smith, *Microelectronic Circuits*: filtre transfer fonksiyonları ve ikinci derece katlar.' },
    ],
    recap: ['Kutuplar −ω₀/(2Q) ± jω₀√(1 − 1/4Q²); eşit elemanlı Sallen–Key’de Q = 1/(3 − K) ve S_K^Q = K/(3 − K). n. derece Butterworth: Q_k = 1/(2 sin((2k − 1)π/2n)) olan katların çarpımı.'],
    check: [
      { q: 'Eşit elemanlı Sallen–Key ile Q = 10 elde etmek istersen K kaç olmalı ve neden riskli?', a: 'Q = 1/(3 − K) ⇒ K = 2,9. Duyarlılık S_K^Q = K/(3 − K) = 29: kazançtaki %1 hata Q’yu ≈ %29 değiştirir; K 3’ü aşarsa kutuplar sağ yarı düzleme geçer ve devre salınır.' },
      { q: 'Altıncı derece Butterworth filtre için katların Q değerleri nedir?', a: `Q_k = 1/(2 sin((2k − 1)π/12)): ${bwQ(6).map((q) => fmt(q, 3)).join(', ')}. Üç adet ikinci derece kat gerekir.` },
    ],
  },
  'l18-osilator': {
    blocks: [
      { h: 'Derinleşme: Wien köprüsü osilatörünün analizi' },
      { p: 'Wien osilatöründe evirmeyen bir yükselteç (kazanç A = 1 + R_f/R_g) çıkışını bir RC ağı üzerinden kendi + girişine verir: seri kol Z_s = R + 1/(sC), paralel kol Z_p = R/(1 + sRC). Geri besleme oranı β(s) = Z_p/(Z_s + Z_p) sadeleştirilince:' },
      { formula: 'β(s) = sRC / (s²R²C² + 3sRC + 1)      β(jω₀) = 1/3,  ω₀ = 1/(RC)', where: 'u = f/f₀ ile |β| = 1/√(9 + (u − 1/u)²). f₀’da faz kayması sıfırdır, büyüklük en büyük değeri 1/3’e ulaşır: Barkhausen koşulu A = 3 ister.' },
      { fig: wienFig, caption: 'Wien ağının geri besleme oranı: f₀’da 1/3’lük tepe ve 0° faz. Faz, f < f₀’da pozitif (öne), f > f₀’da negatif (geri) olduğundan döngü yalnızca f₀ çevresinde kendini güçlendirir.' },
      { p: 'Kapalı döngünün karakteristik denklemi 1 − A·β(s) = 0’dır: **s²R²C² + (3 − A)·sRC + 1 = 0**. Kökler s = ω₀·[(A − 3)/2 ± j√(1 − ((3 − A)/2)²)]. A < 3 iken kutuplar sol yarı düzlemdedir, salınım söner; A = 3 iken tam sanal eksende, genlik belirsizdir; A > 3 iken sağ yarı düzlemdedir ve genlik e^(σt) ile büyür, σ = (A − 3)/(2RC). Barkhausen ölçütü bu yüzden **gerekli ama yeterli değildir**: gerçek bir osilatörde A başlangıçta 3’ün biraz üstünde seçilir, genlik büyüdükçe doğrusal olmayan bir eleman (ters paralel diyotlar, akkor lamba, JFET ile otomatik kazanç denetimi) etkin kazancı tam 3’e indirir. Kazancın ne kadar yumuşak sınırlandığı, sinüsün bozulmasını (THD) belirler.' },
      { p: '**RC faz kaydırmalı osilatör:** eşit üç CR yüksek geçiren hücre (birbirini yükleyerek) 180°’lik faz kaymasını f = 1/(2π√6·RC) frekansında sağlar ve bu frekansta ağın zayıflaması 1/29’dur; evirici yükseltecin kazancı en az 29 olmalıdır. Üç hücre gerekir, çünkü tek bir RC hücresi en fazla 90°’ye yaklaşır ve iki hücre 180°’ye ancak f → 0 sınırında (sonsuz zayıflamayla) yaklaşır.' },
      { p: 'Relaksasyon osilatörünün ideal olmayan yanı da benzer bir sınır taşır: op-amp çıkışı yükselme hızıyla (SR) döner. Geçiş sırasında kondansatör hâlâ eski yöne dolduğu için her yarı periyot yaklaşık ΔV_ç/SR kadar uzar; yüksek frekanslarda bu hata büyür ve karşılaştırıcı yongaları (yükselme hızı yerine yayılma gecikmesi tanımlı) tercih edilir. **Simülatörde yükselme hızı modellenmez.**' },
      { example: { title: 'Örnek 4: Wien osilatörünün başlaması', q: `Wien köprüsünde R = ${W4.R / 1000} kΩ, C = ${W4.C * 1e9} nF; yükseltecin R_g = ${W4.Rg / 1000} kΩ, R_f = ${W4.Rf / 1000} kΩ. f₀, döngünün kutupları ve salınım frekansı nedir? Gürültüden gelen ${W4.v0 * 1000} mV’luk bir başlangıç genliği kaç ms’de ${W4.v1} V tepeye ulaşır? Neden ayrıca bir genlik sınırlayıcı gerekir?`, steps: [
        `f₀ = 1/(2πRC) ≈ ${fmt(W4.f0, 1)} Hz. Yükseltecin kazancı A = 1 + ${W4.Rf / 1000}/${W4.Rg / 1000} = ${fmt(W4.A, 1)} > 3.`,
        `Karakteristik denklem s²R²C² + (3 − A)sRC + 1 = 0 ⇒ σ = (A − 3)/(2RC) = ${fmt(W4.A - 3, 1)}/(2·${fmt(W4.R * W4.C * 1e6, 0)} µs) = ${fmt(W4.sigma, 0)} s⁻¹ (sağ yarı düzlem: genlik büyür).`,
        `Sanal kısım ω₀·√(1 − ((3 − A)/2)²) ⇒ f ≈ ${fmt(W4.fd, 1)} Hz; f₀’dan yalnızca %${fmt(100 * (1 - W4.fd / W4.f0), 2)} düşük.`,
        `Genlik e^(σt) ile büyür: t = ln(${W4.v1}/${fmt(W4.v0, 2)})/σ ≈ ${fmt(W4.tg * 1000, 1)} ms (yaklaşık ${fmt(W4.tg * W4.fd, 0)} periyot).`,
        'Sınırlayıcı olmazsa genlik op-amp doyana dek büyür ve dalga tepelerden kırpılır; kırpma etkin kazancı 3’e indirir ama büyük harmonik bozulma pahasına. Diyotlu ya da otomatik kazanç denetimli bir sınırlayıcı kazancı daha yumuşak düşürür.',
      ], result: `f ≈ ${fmt(W4.fd, 0)} Hz, σ = ${fmt(W4.sigma, 0)} s⁻¹; ${W4.v1} V’a ≈ ${fmt(W4.tg * 1000, 1)} ms’de ulaşır`, verify: [W4.fd, W4.f0, 0.01] } },
      { box: 'design', title: 'Düşük bozulmalı 1 kHz sinüs kaynağı', text: '±9 V beslemeyle 1 kHz, 2 V tepe ve toplam harmonik bozulması %1’in altında bir sinüs üreten Wien osilatörü tasarla. **İsterler:** frekans hatası ≤ %2 (%1’lik R ve %5’lik C ile), her açılışta güvenle başlasın. **İpucu:** R_f’yi ikiye böl ve bir parçasına ters paralel iki diyot bağla; küçük genlikte kazanç 3’ün biraz üstünde, diyotlar iletince 3’ün biraz altında kalsın. Diyot iletim eşiği ile çıkış genliği arasındaki bağıntıyı türet. Daha düşük bozulma için JFET’li otomatik kazanç denetimini incele.' },
      { box: 'read', text: 'Sedra–Smith, *Microelectronic Circuits*: sinüs osilatörleri, genlik denetimi ve dalga biçimi üreteçleri. Franco, *Design with Operational Amplifiers and Analog Integrated Circuits*: osilatörler ve doğrusal olmayan devreler. Horowitz–Hill, *The Art of Electronics*: osilatörler ve karşılaştırıcılar.' },
    ],
    recap: ['Wien: β(jω₀) = 1/3, karakteristik denklem s²R²C² + (3 − A)sRC + 1 = 0; genlik e^((A − 3)t/2RC) ile büyür, kararlı genlik için doğrusal olmayan kazanç denetimi gerekir.'],
    check: [
      { q: 'Wien osilatöründe kazancı tam 3’e ayarlamak neden pratik bir çözüm değildir?', a: 'Kutuplar tam sanal eksende olur; en küçük tolerans ya da sıcaklık kayması onları sola (salınım söner) ya da sağa (genlik doyuma kadar büyür) iter ve genlik tanımsızdır. Kazanç 3’ün biraz üstünde başlatılır, genlik doğrusal olmayan bir elemanla sabitlenir.' },
      { q: 'R = 10 kΩ, C = 10 nF’lık üç hücreli RC faz kaydırmalı osilatörün frekansı ve gereken kazanç nedir?', a: `f = 1/(2π√6·RC) ≈ ${fmt(PS.f, 0)} Hz; ağ bu frekansta 1/29 zayıflattığından evirici yükseltecin kazancı en az 29 olmalıdır.` },
    ],
  },
});
