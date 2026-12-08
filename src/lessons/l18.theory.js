// Seviye 18 konu anlatımı: ders açılınca yüklenir (başlangıç paketini küçük tutar).
// Ders iskeleti (adımlar, sınav, kurulum) l18.js içindedir.
import { plot, sketch, sym } from './kit.js';
import { fmt, VSAT_H, VSAT_L, T5, FC4, A_OL, SPAN, A0 } from './l18.js';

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
      { table: { head: ['Özellik', 'İdeal', 'Bu simülatör', 'Gerçek LM358 (yaklaşık)'], rows: [['Açık çevrim kazancı', '∞', `orta noktada ${fmt(A0, 0)}, uçlara doğru düşer`, '~10⁵ (100 dB)'], ['Giriş akımı', '0', '0', 'onlarca nA'], ['Çıkış salınımı (±9 V)', '±9 V', `${fmt(VSAT_L)} … +${fmt(VSAT_H, 1)} V`, 'benzer; yüke bağlı'], ['Kazanç-bant genişliği (GBW)', '∞', 'modellenmez (frekanstan bağımsız)', '~1 MHz'], ['Yükselme hızı (slew)', '∞', 'modellenmez', '~0,3 V/µs'], ['Çıkış direnci', '0', '20 Ω', 'düşük, akım sınırlı'], ['Giriş ortak mod aralığı', 'sınırsız', 'modellenmez', 'V+ − 1,5 V’a kadar']] } },
      { box: 'note', text: `Modelde V+ = V− iken çıkış besleme aralığının ortasında (${fmt(VMID, 2)} V) durur; bu, girişe yansıyan ≈ ${mV(Math.abs(vdFor(0)), 3)} mV’luk bir ofset gibi davranır. Kablolar 1 mΩ’dur; 10 kΩ’luk dirençlerin yanında etkisi milyonda birin altındadır.` },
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
      { box: 'note', text: 'Simülatörde op-amp’in yükselme hızı ve bant genişliği modellenmez; kare dalganın kenarları kusursuzdur. Gerçek LM358 (~0,3 V/µs, ~1 MHz) 100 Hz’te aynı sonucu verir, ama kHz’ler üstünde türev alıcı ve integratör idealden belirgin sapar. Ölçtüğün tepe-tepe değer hesaptan birkaç yüzde düşük çıkabilir (bu devrede ≈ 4,7 V); fark büyük olasılıkla simülasyonun sonlu zaman adımından gelir.' },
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
      { box: 'note', text: 'Simülatördeki op-amp modelinin bant genişliği sınırı yoktur, dolayısıyla filtre hangi frekansta denenirse denensin ideal formüle uyar. Gerçek LM358’in ~1 MHz’lik GBW’si ve yükselme hızı, yüksek frekanslarda çıkışın C₁ üzerinden gelen sinyali bastıramamasına yol açar; söndürme bir noktadan sonra yeniden azalır. Bu etki modellenmez. Kondansatörler ideal ve tam değerindedir (gerçekte %5–10 tolerans Q ve f₀’ı kaydırır).' },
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
      { recap: ['Geri beslemesiz op-amp bir karşılaştırıcıdır; gürültü eşik çevresinde çoklu geçiş yaratır.', 'Pozitif geri besleme iki eşik üretir: V_TH = β·V_sat+, V_TL = β·V_sat−; arası histerezistir.', 'Schmitt + RC = relaksasyon osilatörü; her yarı periyot RC·ln(...) ile hesaplanır.', 'Simetrik sınırlarda T = 2RC·ln[(1 + β)/(1 − β)].', 'Sinüs osilatörleri Barkhausen ölçütüyle çalışır: Aβ = 1.'] },
      { check: [
        { q: 'Schmitt tetikleyicide R₁’i büyütürsen histerezis nasıl değişir?', a: 'β = R₂/(R₁ + R₂) küçülür, iki eşik sıfıra yaklaşır: histerezis daralır, gürültüye karşı koruma azalır.' },
        { q: 'Relaksasyon osilatöründe C’yi iki katına çıkarırsan kondansatördeki tepe-tepe gerilim değişir mi?', a: 'Hayır. Tepe-tepe değeri eşikler belirler (V_TH − V_TL); C yalnızca bu eşikler arasında geçen süreyi, yani frekansı değiştirir.' },
        { q: 'Bu modelde osilatör çıkışının görev oranı neden tam %50 değildir?', a: `Çıkış sınırları asimetriktir (+${fmt(VSAT_H, 1)} V, ${fmt(VSAT_L)} V); eşikler ve dolum hedefleri farklı olduğundan yüksek ve alçak yarılar farklı sürer.` },
        { q: 'Karşılaştırıcı ile negatif geri beslemeli yükselteç arasındaki temel fark nedir?', a: 'Karşılaştırıcıda çıkış her zaman sınırlardan birindedir ve sanal kısa devre kuralı geçersizdir; yükselteçte çıkış doğrusal bölgede kalır ve V+ ≈ V− olur.' },
      ] },
    ],
};
