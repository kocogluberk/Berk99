// Seviye 19 konu anlatımı: ders açılınca yüklenir (başlangıç paketini küçük tutar).
// Ders iskeleti (adımlar, sınav, kurulum) l19.js içindedir.
import { plot, sketch, sym, ARROW_DEF } from './kit.js';
import { VT, bisect, ILED, mod3, CYC3, BK, bkRipple, B75, B50, B1, BS, boostLoss, X1, X2, X3, DCM680, PL, P1 } from './l19.js';

// 19.1 çoğunluk (2/3) fonksiyonu, Karnaugh haritası
const kmap = {
  head: ['A \\ BC', '00', '01', '11', '10'],
  rows: [
    ['0', '0', '0', '**1**', '0'],
    ['1', '0', '**1**', '**1**', '**1**'],
  ],
};

const buckFig = sketch(
  `${ARROW_DEF}${sym.battery(30, 95, 'V_g')}${sym.wire([[30, 70], [30, 40], [70, 40]])}${sym.switch(95, 40, 'Q (PWM, D)')}${sym.wire([[120, 40], [170, 40]])}${sym.dot(150, 40)}${sym.wire([[150, 40], [150, 70]])}${sym.diode(150, 95, 'D', true)}${sym.wire([[150, 120], [150, 150], [30, 150], [30, 120]])}<path class="sk-s" d="M170 40 q6 -12 12 0 q6 -12 12 0 q6 -12 12 0 q6 -12 12 0"/>${sym.text(194, 24, 'L')}${sym.wire([[218, 40], [300, 40]])}${sym.dot(250, 40)}${sym.wire([[250, 40], [250, 70]])}${sym.cap(250, 95, 'C', true)}${sym.wire([[250, 120], [250, 150], [150, 150]])}${sym.wire([[300, 40], [300, 70]])}${sym.resistor(300, 95, 'R', true)}${sym.wire([[300, 120], [300, 150], [250, 150]])}${sym.text(330, 44, 'V_ç', 'sk-t', 'start')}`,
  380,
  170,
);

const convPlot = plot({
  series: [
    { pts: Array.from({ length: 101 }, (_, i) => [i / 100, i / 100]), label: 'Buck: D' },
    { pts: Array.from({ length: 91 }, (_, i) => { const d = i / 100; return [d, 1 / (1 - d)]; }), label: 'Boost: 1/(1−D)' },
  ],
  x0: 0,
  x1: 1,
  y0: 0,
  y1: 10,
  xlabel: 'Görev oranı D',
  ylabel: 'V_ç / V_g',
});

const loopFig = sketch(
  `${ARROW_DEF}${sym.text(18, 74, 'r', 'sk-t', 'start')}${sym.arrow(28, 70, 66, 70)}<circle class="sk-s" cx="80" cy="70" r="13"/>${sym.text(80, 75, 'Σ')}${sym.text(62, 92, '−', 'sk-p')}${sym.arrow(93, 70, 135, 70, 'e')}${sym.box(185, 70, 100, 40, 'C(s) = Kp + Ki/s')}${sym.arrow(235, 70, 270, 70, 'u')}${sym.box(305, 70, 70, 40, 'G(s)')}${sym.wire([[340, 70], [365, 70], [365, 130], [80, 130]])}${sym.arrow(80, 130, 80, 84)}${sym.text(370, 64, 'y', 'sk-t', 'start')}${sym.text(185, 150, 'Arduino: analogRead → hesap → analogWrite', 'sk-al')}`,
  390,
  165,
);

// ------------------------------------------------------------------ konu anlatımı: sayılar ve şekiller
const fmt = (v, d = 2) => v.toFixed(d).replace('.', ',').replace('-', '−');

/** Simülatörde betikle ölçülen değerler (≈ 2,5 s sonra, bir periyodun ortalaması / tepe-tepe; seri monitör) */
const SIM = { led: 0.0077, buck50: 5.67, buck75pp: 0.052, boost40: 19.4, boost40pp: 0.47, boost50: 23.25, boost75: 45.1, boost80: 54.9, piPeak: 431, piAwPeak: 401, kp10: 381, kp13lo: 379, kp13hi: 390 };

// 19.1: doğruluk tablosu karşılaştırmaları (örneklerin sağlaması)
const bitsOf = (m, n) => Array.from({ length: n }, (_, i) => (m >> (n - 1 - i)) & 1);

const allRows = (n) => Array.from({ length: 2 ** n }, (_, m) => bitsOf(m, n));

const diffRows = (f, g, rows) => rows.filter((r) => !!f(...r) !== !!g(...r)).length;

const maj = (a, b, c) => a + b + c >= 2;

const K1 = diffRows((a, b) => (!a && !b) || (!a && b) || (a && b), (a, b) => !a || b, allRows(2));

const BCD = Array.from({ length: 10 }, (_, m) => bitsOf(m, 4));

const ge5 = (a, b, c, d) => 8 * a + 4 * b + 2 * c + d >= 5;

const K3a = diffRows(ge5, (a, b, c, d) => (a && !b && !c) || (!a && b && d) || (!a && b && c), BCD);

const K3b = diffRows(ge5, (a, b, c, d) => a || (b && d) || (b && c), BCD);

const majTable = { head: ['m', 'A', 'B', 'C', 'F'], rows: allRows(3).map((r, m) => [`m${m}`, ...r.map(String), maj(...r) ? '**1**' : '0']) };

const VLED = 2.2 + 2 * VT * Math.log(ILED / 0.02);

const gateFig = sketch(
  `${[['A', 'B', 35, 'AB'], ['B', 'C', 90, 'BC'], ['A', 'C', 145, 'AC']].map(([p, q, y, o]) => `${sym.text(48, y - 4, p, 'sk-p', 'end')}${sym.text(48, y + 12, q, 'sk-p', 'end')}${sym.wire([[55, y - 8], [85, y - 8]])}${sym.wire([[55, y + 8], [85, y + 8]])}${sym.box(110, y, 50, 36, 'VE')}${sym.text(152, y - 5, o, 'sk-al')}`).join('')}${sym.wire([[135, 35], [170, 35], [170, 54], [192, 54]])}${sym.wire([[135, 90], [170, 90], [170, 70], [192, 70]])}${sym.box(220, 62, 56, 36, 'VEYA')}${sym.wire([[248, 62], [262, 62], [262, 102], [272, 102]])}${sym.wire([[135, 145], [262, 145], [262, 118], [272, 118]])}${sym.box(300, 110, 56, 36, 'VEYA')}${sym.wire([[328, 110], [360, 110]])}${sym.text(366, 114, 'F', 'sk-p', 'start')}${sym.text(220, 32, '74HC32', 'sk-al')}${sym.text(110, 172, '74HC08', 'sk-al')}`,
  390,
  180,
);

// 19.2: zamanlama, durum diyagramı, senkron tasarım
const cnt = (t) => Math.max(0, Math.floor(t + 0.5));

 // t: saat periyodu cinsinden; yükselen kenarlar t = 0,5; 1,5; …
const tline = (fn, off) => Array.from({ length: 1601 }, (_, i) => { const t = i / 200; return [t, off + 0.8 * fn(t)]; });

const timingPlot = plot({
  series: [
    { pts: tline((t) => (t - Math.floor(t) >= 0.5 ? 1 : 0), 4), label: 'CLK' },
    { pts: tline((t) => cnt(t) & 1, 2), label: 'Q₁' },
    { pts: tline((t) => (cnt(t) >> 1) & 1, 0), label: 'Q₂' },
  ],
  x0: 0,
  x1: 8,
  y0: -0.3,
  y1: 5.2,
  ticksY: [],
  ticksX: [0, 1, 2, 3, 4, 5, 6, 7, 8],
  xlabel: 'zaman (saat periyodu)',
  ylabel: 'CLK · Q₁ · Q₂',
});

const stateFig = sketch(
  `${ARROW_DEF}${[[90, 45, '00'], [290, 45, '01'], [290, 135, '10'], [90, 135, '11']].map(([x, y, s]) => `<circle class="sk-s" cx="${x}" cy="${y}" r="17"/>${sym.text(x, y + 5, s)}`).join('')}${sym.arrow(108, 45, 271, 45, '↑CLK')}${sym.arrow(290, 63, 290, 116)}${sym.text(300, 94, '↑CLK', 'sk-al', 'start')}${sym.arrow(272, 135, 109, 135, '↑CLK')}${sym.arrow(90, 117, 90, 64)}${sym.text(80, 94, '↑CLK', 'sk-al', 'end')}${sym.text(190, 172, 'durum = Q₂Q₁ (Moore: çıkış = durum)', 'sk-al')}`,
  380,
  180,
);

const syncTable = {
  head: ['Q₂Q₁', 'Q₂⁺Q₁⁺', 'D₁ = Q̅₁', 'D₂ = Q₂ ⊕ Q₁'],
  rows: [0, 1, 2, 3].map((s) => {
    const q1 = s & 1;
    const q2 = s >> 1;
    const d1 = 1 - q1;
    const d2 = q2 ^ q1;
    return [`${q2}${q1}`, `${d2}${d1}`, String(d1), String(d2)];
  }),
};

const XTAL = 32768;

const XTAL_S = '32 768';

const N_XTAL = Math.log2(XTAL);

const S2 = { f: 5, win: 0.5 * 10 };

const S2_T4 = 4 / S2.f;

const FROM11 = mod3(3);

const LIN = { Vg: 12, Vo: 5, Io: 1, eta: 0.9 };

const LIN_BUCK_PIN = (LIN.Vo * LIN.Io) / LIN.eta;

const iLPlot = (() => {
  const T = 1000 / BK.f;
  const lo = B75.Io - B75.dI / 2;
  const hi = B75.Io + B75.dI / 2;
  const pts = [];
  for (let k = 0; k < 2; k++) pts.push([k * T, lo], [k * T + B75.D * T, hi]);
  pts.push([2 * T, lo]);
  return plot({ series: [{ pts, label: 'i_L' }], x0: 0, x1: 2 * T, y0: 0.82, y1: 0.98, xlabel: 'zaman (ms)', ylabel: 'i_L (A)', hlines: [{ y: B75.Io, label: 'ortalama = V_ç/R' }], vlines: [{ x: B75.D * T, label: 'Q kesime' }] });
})();

const D63 = bisect((d) => boostLoss(d) - 63, 0.5, 0.93);

const DPEAK = 1 - Math.sqrt(BS.rL / BS.R);

const MPEAK = 1 / (2 * Math.sqrt(BS.rL / BS.R));

const boostPlot = plot({
  series: [
    { fn: (d) => BS.Vg / (1 - d), label: 'ideal 12/(1 − D)', n: 200 },
    { pts: Array.from({ length: 98 }, (_, i) => [i / 100, boostLoss(i / 100)]), label: 'kayıplı model' },
  ],
  x0: 0,
  x1: 0.97,
  y0: 0,
  y1: 130,
  xlabel: 'Görev oranı D',
  ylabel: 'V_ç (V)',
  hlines: [{ y: 63, label: 'C dayanma 63 V' }],
  marks: [{ x: 0.4, y: SIM.boost40 }, { x: 0.5, y: SIM.boost50 }, { x: 0.75, y: SIM.boost75 }, { x: 0.8, y: SIM.boost80, label: 'simülatör' }],
});

function piRun(Kp, Ki, T = 3) {
  let v = 0;
  let integ = 0;
  const out = [];
  for (let k = 0; k * PL.dt <= T + 1e-9; k++) {
    const y = Math.floor((v * 1023) / 5);
    const e = PL.r - y;
    integ += e * PL.dt;
    const u = Math.min(255, Math.max(0, Kp * e + Ki * integ));
    const vs = (5 * Math.trunc(u)) / 255 / 2;
    out.push([k * PL.dt, y]);
    v = vs + (v - vs) * Math.exp(-PL.dt / PL.tau);
  }
  return out;
}

const PI5 = piRun(2, 5);

const PI5_PEAK = Math.max(...PI5.map((p) => p[1]));

const piPlot = plot({
  series: [
    { pts: piRun(2, 0), label: 'yalnız P (Kp = 2)' },
    { pts: PI5, label: 'PI, Ki = 5' },
    { pts: piRun(2, 2), label: 'PI, Ki = 2' },
  ],
  x0: 0,
  x1: 3,
  y0: 0,
  y1: 460,
  xlabel: 't (s)',
  ylabel: 'y (ADC)',
  hlines: [{ y: PL.r, label: 'hedef r' }],
});

const TAU_CL = PL.tau / (1 + 2 * PL.K);

const KP_MAX5 = (() => {
  const a = Math.exp(-0.005 / PL.tau);
  return (1 + a) / (PL.K * (1 - a));
})();

const AW_CODE = `// Anti-windup: u doyumdayken integrali biriktirme
int y = analogRead(A0);
int e = hedef - y;
float u = Kp * e + Ki * (integral + e * 0.02);
if (u > 0 && u < 255) {
  integral = integral + e * 0.02;   // yalnız doyum dışında
}
u = constrain(u, 0, 255);
analogWrite(9, (int)u);`;

export const THEORY = {
  'l19-karnaugh': [
      { h: 'Neden önemli?' },
      { p: 'Bir uçağın hızını üç ayrı sensör ölçer; uçuş bilgisayarı **en az ikisinin** söylediğine güvenir. Biri bozulsa bile karar doğru kalır. Bu karar devresi, bu dersin konusu olan **çoğunluk (2/3 oylama) fonksiyonudur**. Aynı fonksiyonu daha az kapıyla kurmak; daha az yonga alanı, daha kısa gecikme ve daha az güç demektir. FPGA ve işlemci tasarım araçları bu sadeleştirmeyi her gün milyonlarca kez yapar.' },
      { h: 'Boole cebrinin temel kuralları' },
      { p: 'Boole cebrinde değişkenler yalnız 0 ya da 1 olur; **·** VE, **+** VEYA, üst çizgi DEĞİL demektir. Her kural, değişkenin iki değeri tek tek denenerek kanıtlanır (**tam tümevarım**). Örneğin A + A·B = A, çünkü A = 1 ise iki taraf da 1, A = 0 ise iki taraf da 0’dır.' },
      { table: { head: ['Kural', 'VE biçimi', 'VEYA biçimi'], rows: [['Özdeşlik', 'A·1 = A', 'A + 0 = A'], ['Tümleme', 'A·A̅ = 0', 'A + A̅ = 1'], ['Yutma', 'A·(A + B) = A', 'A + A·B = A'], ['De Morgan', '(A·B)̅ = A̅ + B̅', '(A + B)̅ = A̅·B̅'], ['Birleştirme', 'A·B + A·B̅ = A', '(A + B)(A + B̅) = A']] } },
      { p: 'Sadeleştirmenin asıl aracı **birleştirme** kuralıdır ve iki adımda türetilir: A·B + A·B̅ = A·(B + B̅) (dağılma) = A·1 (tümleme) = A. Yalnız **bir** değişkende farklı olan iki çarpım terimi birleşir ve o değişken yok olur. Karnaugh haritası bu kuralı gözle uygulamanın yoludur.' },
      { h: 'Doğruluk tablosundan kanonik ifadeye' },
      { p: '**Minterm**, tüm değişkenleri birer kez içeren ve tablonun yalnız tek satırında 1 olan çarpımdır: m5 = A·B̅·C (101). Fonksiyonun 1 olduğu satırların mintermlerini VEYA’larsan **kanonik çarpımlar toplamı** (SOP) elde edersin. Her zaman doğrudur ama genellikle en pahalı biçimdir.' },
      { table: majTable },
      { p: '**Çoğunluk (2/3 oylama) fonksiyonu**: üç girişten en az ikisi 1 ise çıkış 1. Tabloda 4 satır 1 verir: m3, m5, m6, m7. Kanonik ifade **F = A̅BC + AB̅C + ABC̅ + ABC**; 4 adet 3-girişli VE ve bir 4-girişli VEYA ister.' },
      { h: 'Karnaugh haritası' },
      { table: kmap },
      { caption: 'Karnaugh haritası: sütunlar **Gray kodu** sırasında (00, 01, 11, 10), yani komşu hücreler yalnız bir bitte farklıdır. Her dikey/yatay 2’li grup bir değişkeni yok eder.' },
      { p: 'Neden Gray sırası? Harita, komşu iki hücre birleştirme kuralına uyacak şekilde dizilir. m3 ile m7 (011 ve 111) yalnız A’da farklıdır: A̅BC + ABC = BC. İkilik sırada (00, 01, 10, 11) 01 ile 10 yan yana düşerdi ama iki bitte farklıdırlar ve birleşmezler.' },
      { formula: 'F = A·B + B·C + A·C', where: 'Üç adet 2’li grup (BC sütunu, AB ve AC çiftleri). ABC hücresi üç grupta da kullanılır: örtüşme serbesttir. Sonuç: 3 adet 2-girişli VE + 2 adet 2-girişli VEYA, yani iki entegre (74HC08 + 74HC32).' },
      { p: 'Aynı sonuca cebirle de varılır: ABC’yi **X + X = X** kuralıyla üç kez yaz ve her kopyayı bir komşusuyla birleştir: (A̅BC + ABC) + (AB̅C + ABC) + (ABC̅ + ABC) = BC + AC + AB. Haritadaki “örtüşen grup” tam olarak bu kopyalamadır.' },
      { fig: gateFig, caption: 'Uygulamadaki gerçekleme: üç VE (74HC08) ve art arda iki VEYA (74HC32). İkinci VEYA, birincinin çıkışını AC ile birleştirir.' },
      { box: 'tip', text: 'Gruplama kuralları: grup boyutu 2’nin kuvveti (1, 2, 4, 8); gruplar mümkün olduğunca **büyük** ve **az** olmalı; harita kenarları birbirine komşudur (silindir/simit). Kullanılmayan girişler (“farketmez”, X) işine yarıyorsa 1 sayılabilir.' },
      { h: 'Çözümlü örnekler' },
      { example: { title: 'Örnek 1: cebirle sadeleştirme', q: 'F = A̅B̅ + A̅B + AB ifadesini en sade biçime getir ve doğruluk tablosuyla sağla.', steps: ['İlk iki terim yalnız B’de farklı: A̅B̅ + A̅B = A̅·(B̅ + B) = A̅.', 'Kalan: F = A̅ + AB. Dağılma: A̅ + AB = (A̅ + A)·(A̅ + B) = 1·(A̅ + B).', `Sağlama: dört satırın hepsinde iki ifade karşılaştırıldı; farklı satır sayısı ${K1}.`], result: 'F = A̅ + B (yalnız A = 1, B = 0 iken 0). Üç terim yerine bir DEĞİL ve bir VEYA.', verify: [K1, 0, 0] } },
      { example: { title: 'Örnek 2: uygulama devresinde A = 1, B = 1, C = 0', q: 'Uygulama devresinde anahtarları A = 1, B = 1, C = 0 yaparsan hangi kapı çıkışları 1 olur, LED’den yaklaşık kaç mA geçer? Kapalı bir anahtarın 10 kΩ pull-down direnci kaç mA çeker?', given: ['V_CC = 5 V, LED direnci 330 Ω, pull-down 10 kΩ', 'Yeşil LED: 20 mA’de 2,2 V (simülatör modeli)', '74HC çıkış direnci ≈ 40 Ω (simülatör modeli)'], steps: ['VE kapıları: AB = 1, BC = 0, AC = 0. Birinci VEYA: AB + BC = 1; ikinci VEYA: 1 + AC = 1, yani F = 1 (m6).', `LED akımı: I = (5 V − V_LED) / (330 + 40) Ω. V_LED akıma zayıf bağlıdır; birkaç tekrarla V_LED ≈ ${fmt(VLED)} V, I ≈ ${fmt(ILED * 1000)} mA.`, `Pull-down: kapalı anahtarlı girişte 5 V / 10 kΩ = ${fmt(5 / 10, 1)} mA; açık anahtarlı girişte 0.`], result: `F = 1, LED ≈ ${fmt(ILED * 1000, 1)} mA ile yanar (simülatörde ölçülen ≈ ${fmt(SIM.led * 1000, 1)} mA). Her kapalı anahtar 0,5 mA harcar.`, verify: [ILED, SIM.led, 0.01] } },
      { example: { title: 'Örnek 3: farketmez hücrelerle 4 değişken', q: 'BCD kodlu bir rakam (ABCD, A en anlamlı bit) 5 ya da daha büyükse 1 veren devreyi en az kapıyla tasarla. 1010–1111 kodları hiç gelmez.', steps: ['1’ler: m5, m6, m7, m8, m9. Farketmez (X): m10–m15.', 'X’leri kullanmadan en iyi gruplar: m8 + m9 → AB̅C̅, m5 + m7 → A̅BD, m6 + m7 → A̅BC. Üç adet 3-girişli VE.', 'X’leri 1 sayınca: A = 1 olan alt yarı (m8–m15) tek 8’li grup → A; m5, m7, m13, m15 → BD; m6, m7, m14, m15 → BC.', `Sağlama: 0–9 arası on kodda iki ifadenin hatalı satır sayısı ${K3a} ve ${K3b}.`], result: 'F = A + BD + BC: iki adet 2-girişli VE ve bir 3-girişli VEYA. Farketmez hücreler grupları büyüttü ve her terimden değişken düşürdü.', verify: [K3a + K3b, 0, 0] } },
      { h: 'Sık yapılan hatalar ve gerçek dünya' },
      { box: 'mistake', text: 'CMOS girişini boşta bırakmak. 74HC girişleri çok yüksek empedanslıdır; boşta kalan giriş gürültüyle rastgele 0/1 olur. Bu devrede her anahtar çıkışı 10 kΩ ile GND’ye **çekiliyor** (pull-down).' },
      { box: 'mistake', text: 'Çapraz hücreleri gruplamak (ör. m3 ile m6) ya da 3’lü, 6’lı grup kurmak. Grup yalnız dikdörtgen ve 2^k hücreli olabilir; çapraz hücreler iki bitte farklıdır. Kenar komşuluğunu (00 ve 10 sütunları) unutmak da daha büyük bir grubu kaçırtır.' },
      { box: 'note', title: 'Simülatör ile gerçek fark', text: 'Simülatörde boşta kalan 74HC girişi 0 okunur ve parça uyarı verir; gerçek yongada aynı giriş rastgele değişir. Kapıların nanosaniye mertebesindeki yayılma gecikmesi modellenmez; bu yüzden giriş değişirken gerçek devrede görülebilen kısa “glitch”ler (hazard) burada görünmez.' },
      { recap: ['Her Boole kuralı değişkenin iki değeri denenerek kanıtlanır; sadeleştirmenin özü A·X + A̅·X = X’tir.', 'Doğruluk tablosunun 1 satırları mintermlerdir; toplamları kanonik SOP verir.', 'Karnaugh haritası Gray sırasıyla dizilir; dikdörtgen, 2^k hücreli, olabildiğince büyük gruplar seçilir, kenarlar komşudur.', 'Örtüşen gruplar serbesttir (X + X = X); farketmez hücreler işine yarıyorsa 1 sayılır.', 'Çoğunluk fonksiyonu F = AB + BC + AC; CMOS girişleri asla boşta kalmaz.'] },
      { check: [{ q: 'F = AB + A̅C + BC ifadesinde BC terimi gerekli mi?', a: 'Mantıksal olarak hayır (uzlaşma kuralı): BC = 1 iken ya A = 1 (AB = 1) ya da A = 0’dır (A̅C = 1). Terim yeni bir 1 eklemez. Gerçek devrede yine de eklenebilir; A değişirken oluşabilecek kısa glitch’i önler.' }, { q: '4 değişkenli haritada dört köşe hücresi (m0, m2, m8, m10) bir grup olur mu?', a: 'Evet. Harita bir simit gibidir: üst ile alt satır, sol ile sağ sütun komşudur. Dört köşe B̅D̅ terimini verir.' }, { q: 'Çoğunluk devresini yalnız NAND kapılarıyla nasıl kurarsın?', a: 'De Morgan: AB + BC + AC = ((AB)̅·(BC)̅·(AC)̅)̅. Üç adet 2-girişli NAND ve bir adet 3-girişli NAND yeter; iki katmanlı VE-VEYA, iki katmanlı NAND-NAND’e birebir dönüşür.' }, { q: 'Dört girişli “en az 3/4” çoğunluk fonksiyonu kaç minterm içerir?', a: 'Üç ya da dört girişin 1 olduğu satırlar: C(4,3) + C(4,4) = 4 + 1 = 5 minterm.' }] },
    ],
  'l19-sayici': [
      { h: 'Neden önemli?' },
      { p: 'Kol saatindeki kuvars kristal saniyede 32 768 kez titreşir. Saniyeyi saymak için bu sinyal art arda **ikiye bölünür** ve sonunda 1 Hz kalır. Bilgisayarın her yazmacı, trafik ışığı denetleyicisi ve çamaşır makinesinin program seçicisi aynı yapıyı kullanır: bir **durum** saklayan bellek ve saat geldikçe sonraki durumu hesaplayan mantık.' },
      { h: 'Kombinasyonel ↔ ardışık' },
      { p: 'Kombinasyonel devrenin çıkışı yalnız **şu anki** girişlere bağlıdır. Ardışık devre bir **durum** (bellek) taşır: çıkış = f(durum, giriş), sonraki durum = g(durum, giriş). Bu bir **sonlu durum makinesidir (FSM)**. Durum, saatin yükselen kenarında güncellenir.' },
      { p: '**Kenar tetikleme**, durumun yalnız saatin 0 → 1 geçtiği anda değişmesidir; saat 1’de beklerken D değişse bile Q değişmez. Bu sayede Q̅ kendi D girişine geri bağlanabilir: kenar anında eski Q̅ okunur, yeni Q yazılır ve döngü sonraki kenara kadar durur. Seviye tetiklemeli bir mandalda (latch) aynı bağlantı, saat 1 kaldıkça salınırdı. Gerçek yongada D, kenardan önce **kurulma süresi** (t_su) ve sonra **tutma süresi** (t_h) boyunca sabit kalmalıdır.' },
      { table: { head: ['CLK', 'D', 'Q⁺'], rows: [['↑', '0', '0'], ['↑', '1', '1'], ['0, 1, ↓', 'x', 'Q (değişmez)']] } },
      { formula: 'D = Q̅   ⇒   Q⁺ = Q̅  (her kenarda tersine döner)\nf_Q = f_CLK / 2', where: 'Bir T flip-flop frekansı ikiye böler. n tanesi zincirlenirse f_CLK / 2ⁿ: n bitlik sayıcı.' },
      { p: 'Neden tam yarı? Q her yükselen kenarda bir kez değişir. Q’nun bir tam periyodu (0 → 1 → 0) iki değişim, yani **iki saat periyodu** sürer: T_Q = 2·T_CLK. Görev oranı da saatinki ne olursa olsun %50 çıkar.' },
      { p: '**Ripple yukarı sayıcı:** İkinci flip-flop’un saati birincinin **Q̅** çıkışından alınır. Q₁ 1 → 0 düşerken Q̅₁ 0 → 1 yükselir ve Q₂ döner: tam ikilik taşıma. Durumlar: 00 → 01 → 10 → 11 → 00 (Q₂Q₁).' },
      { fig: timingPlot, caption: 'Zaman diyagramı: Q₁ her yükselen saat kenarında, Q₂ ise Q₁ her 1 → 0 düştüğünde döner. Q₂’nin periyodu dört saat periyodudur.' },
      { fig: stateFig, caption: 'Durum diyagramı: dört durum, her yükselen kenarda bir ok. Çıkışlar doğrudan durumdan okunduğu için bu bir Moore makinesidir.' },
      { box: 'tip', text: 'Saat Q₁’den alınırsa (Q̅₁ yerine) Q₂, Q₁’in **yükselişinde** döner: 00 → 11 → 10 → 01 → 00, yani **aşağı** sayıcı.' },
      { h: 'Senkron tasarım: durum tablosundan devreye' },
      { p: 'Senkron sayıcıda tüm flip-flop’lar **aynı** saati görür; sonraki durum kombinasyonel mantıkla hesaplanır. Yöntem: (1) durumları kodla, (2) her durumun sonraki durumunu tabloya yaz, (3) her D girişini bu tablodan Karnaugh ile sadeleştir. 2 bitlik yukarı sayıcı:' },
      { table: syncTable },
      { p: 'Q₁ her kenarda döner (D₁ = Q̅₁); Q₂ yalnız Q₁ = 1 iken döner (taşıma), bu da D₂ = Q₂ ⊕ Q₁ verir. Tüm çıkışlar aynı kenardan tek bir t_pd sonra değişir; ara durum oluşmaz.' },
      { box: 'tip', text: 'PRE̅ ve CLR̅ asenkron, aktif-düşük girişlerdir: normal çalışmada **1**’e (VCC) bağlanır. CLR̅’yi kısa süre 0 yapmak sayıcıyı sıfırlar.' },
      { h: 'Çözümlü örnekler' },
      { example: { title: 'Örnek 1: saat kristalinden 1 Hz', q: `Kuvars saat kristali ${XTAL_S} Hz’dir. 1 Hz elde etmek için kaç T flip-flop zincirlenmeli? 10. katın çıkış frekansı nedir?`, steps: ['Her kat ikiye böler: f_n = f_CLK / 2ⁿ.', `2ⁿ = ${XTAL_S} ⇒ n = log₂ ${XTAL_S} = ${N_XTAL}.`, `10. kat: ${XTAL_S} / 2¹⁰ = ${XTAL / 2 ** 10} Hz.`], result: `${N_XTAL} kat. Saat kristallerinin 2’nin tam kuvveti seçilmesinin nedeni budur.`, verify: [N_XTAL, 15, 0] } },
      { example: { title: 'Örnek 2: uygulama sayıcısı, 5 Hz saatle', q: `Uygulamadaki sayıcının saatini ${S2.f} Hz yaparsan Q₁ ve Q₂ frekansları, her LED durumunun süresi ve osiloskobun ${S2.win} s’lik penceresinde (0,5 s/böl × 10) görünen Q₂ periyodu sayısı ne olur?`, steps: [`Q₁ = ${S2.f} / 2 = ${fmt(S2.f / 2, 1)} Hz, Q₂ = ${S2.f} / 4 = ${fmt(S2.f / 4)} Hz.`, `Durum her yükselen kenarda değişir: her durum 1/${S2.f} = ${fmt(1 / S2.f, 1)} s sürer; 4 durumluk tur ${fmt(S2_T4, 1)} s.`, `Pencere: ${S2.win} s / ${fmt(S2_T4, 1)} s = ${fmt(S2.win / S2_T4)} periyot.`], result: `Q₂ = ${fmt(S2.f / 4)} Hz; ekranda ${fmt(S2.win / S2_T4)} Q₂ periyodu görünür. Ölçümde tam periyot saymak için pencereyi kenarlarla hizalamak gerekir.`, verify: [S2.win / S2_T4, 6.25, 0.001] } },
      { example: { title: 'Örnek 3: senkron mod-3 sayıcı', q: 'Q₂Q₁: 00 → 01 → 10 → 00 diye dönen senkron mod-3 sayıcının D₁ ve D₂ denklemlerini çıkar. Kullanılmayan 11 durumuna düşerse ne olur?', steps: ['Durum tablosu: 00 → 01, 01 → 10, 10 → 00; 11 farketmez (X).', 'D₁ (Q₁⁺) yalnız 00’da 1: D₁ = Q̅₂·Q̅₁.', 'D₂ (Q₂⁺) yalnız 01’de 1; 11’i X → 1 sayarsan Q₁ = 1 olan iki hücre 2’li grup olur: D₂ = Q₁.', `Sağlama: 00’dan başlayınca ${CYC3} kenarda başa dönülüyor. 11’den başlarsa ilk kenarda ${FROM11.toString(2).padStart(2, '0')} durumuna geçer, yani döngüye girer.`], result: 'D₁ = Q̅₂·Q̅₁ (bir NOR), D₂ = Q₁ (bir kablo). Sayıcı kendini düzeltir: yasak duruma takılmaz.', verify: [CYC3, 3, 0] } },
      { h: 'Sık yapılan hatalar ve gerçek dünya' },
      { box: 'mistake', text: 'Ripple sayıcıyı yüksek hızda senkron sanmak. Her kat bir öncekinin gecikmesini ekler (t_pd ≈ 10–20 ns/kat); çıkışlar aynı anda değişmez ve kod çözücüde kısa “glitch”ler oluşur. Hızlı tasarımda **senkron sayıcı** (ortak saat + kombinasyonel sonraki-durum mantığı) kullanılır.' },
      { box: 'mistake', text: 'Kullanılmayan durumları unutmak. Mod-3 sayıcıda 11 durumu tasarlanmazsa, açılışta ya da bir gürültüde oraya düşen devre sonsuza dek takılabilir. Her yasak durumun nereye gittiğini tabloyla kontrol et.' },
      { box: 'note', title: 'Simülatör ile gerçek fark', text: 'Simülatördeki 74HC74 saat kenarında D’yi anında okur: yayılma gecikmesi, kurulma/tutma ihlali ve metastabilite modellenmez, ripple sayıcının ara durumları görünmez. Boşta bırakılan CLR̅/PRE̅ simülatörde 1 kabul edilir; gerçek yongada bu girişler mutlaka VCC’ye bağlanır.' },
      { recap: ['Ardışık devre: durum (flip-flop) + sonraki durum mantığı; durum saat kenarında güncellenir.', 'D = Q̅ bağlantısı T flip-flop yapar: f/2 ve %50 görev oranı; n kat f/2ⁿ verir.', 'Pozitif kenarlı flip-flop’larla ripple sayıcıda Q̅ zinciri yukarı, Q zinciri aşağı sayar.', 'Senkron tasarım: durum tablosu → her D için Karnaugh; kullanılmayan durumlar farketmez sayılır ama nereye gittikleri kontrol edilir.', 'Kat gecikmeleri ve kurulma/tutma süreleri gerçek hız sınırını belirler.'] },
      { check: [{ q: 'Saat 1 iken D’yi değiştirirsen Q ne yapar?', a: 'Hiçbir şey. Kenar tetiklemeli flip-flop D’yi yalnız 0 → 1 geçişinde okur; seviye tetiklemeli mandal olsaydı Q, D’yi izlerdi.' }, { q: 'Uygulamadaki saatin görev oranı %30 olsaydı Q₁’in görev oranı ne olurdu?', a: '%50. Q₁ yalnız yükselen kenarlarda döner ve iki kenar arası tam bir periyottur; saatin yüksek kalma süresi sonuca girmez.' }, { q: '3 bitlik ripple yukarı sayıcıda her kat 15 ns gecikmeliyse 011 → 100 geçişinde neler görülür?', a: 'Q₁ 15 ns sonra düşer (010), Q₂ 30 ns sonra düşer (000), Q₃ 45 ns sonra yükselir (100). Yaklaşık 45 ns boyunca kod çözücü 010 ve 000 gibi yanlış değerler okuyabilir.' }, { q: 'Mod-5 sayıcı için en az kaç flip-flop gerekir?', a: '2² = 4 < 5 ≤ 2³ = 8 olduğu için 3. Üç durum kullanılmaz ve farketmez olarak tasarıma katılır.' }] },
    ],
  'l19-buck': [
      { h: 'Neden önemli?' },
      { p: 'Dizüstü bilgisayarın işlemcisi 1 V civarında onlarca amper çeker ve enerjisini 12–20 V’luk bir hattan alır. Lineer regülatörle bu dönüşüm gücün %90’ından fazlasını ısıya çevirirdi. Telefon şarj cihazları, USB-C adaptörleri ve anakarttaki işlemci besleme katları bu yüzden **anahtarlamalı** dönüştürücü kullanır; en temeli buck’tır.' },
      { h: 'Anahtarlamalı güç kaynağının fikri' },
      { p: 'Lineer regülatör fazla gerilimi transistörde **ısıya** çevirir: 12 V → 5 V, 1 A’de 7 W kayıp (%42 verim). Buck dönüştürücü ise anahtarı tamamen açıp kapatır; ideal anahtar ve bobin güç harcamaz, verim %90’ın üstüne çıkar.' },
      { table: { head: [`${LIN.Vg} V → ${LIN.Vo} V, ${LIN.Io} A`, 'Lineer regülatör', `Buck (η = %${LIN.eta * 100} varsayımı)`], rows: [['Giriş akımı', `${fmt(LIN.Io, 1)} A`, `${fmt(LIN_BUCK_PIN / LIN.Vg)} A`], ['Giriş gücü', `${fmt(LIN.Vg * LIN.Io, 1)} W`, `${fmt(LIN_BUCK_PIN)} W`], ['Isıya giden', `${fmt((LIN.Vg - LIN.Vo) * LIN.Io, 1)} W`, `${fmt(LIN_BUCK_PIN - LIN.Vo * LIN.Io)} W`], ['Verim', `%${fmt((100 * LIN.Vo) / LIN.Vg, 1)}`, `%${LIN.eta * 100}`]] } },
      { fig: buckFig, caption: 'Buck: Q iletimdeyken bobin V_g − V_ç ile şarj olur; kesimdeyken diyot üzerinden −V_ç ile boşalır.' },
      { h: 'V_ç = D·V_g nereden gelir?' },
      { p: 'Bobin denklemi v_L = L·di/dt’dir: bobin geriliminin işareti akımın artacağını mı azalacağını mı söyler. Periyot T = 1/f, **görev oranı** D ise anahtarın iletimde kaldığı kesirdir. İki aralığı ayrı yaz (ideal anahtar ve diyot, akım hiç sıfıra inmiyor):' },
      { steps: ['Q iletimde (süre D·T): bobinin solu V_g, sağı V_ç; v_L = V_g − V_ç > 0, akım ΔI₊ = (V_g − V_ç)·D·T / L kadar artar.', 'Q kesimde (süre (1 − D)·T): akım diyot üzerinden döner, bobinin solu ≈ 0 V; v_L = −V_ç, akım ΔI₋ = V_ç·(1 − D)·T / L kadar azalır.', 'Kararlı durumda akım her periyotta aynı yere döner: ΔI₊ = ΔI₋. L ve T sadeleşir, geriye volt-saniye dengesi kalır.'] },
      { formula: 'Volt-saniye dengesi (sürekli iletim):\n(V_g − V_ç)·D·T = V_ç·(1 − D)·T   ⇒   V_ç = D·V_g', where: 'D: görev oranı (iletim süresi / periyot). Kararlı durumda bobin akımı bir periyotta net değişmez: ortalama bobin gerilimi sıfır.' },
      { p: 'Kondansatör için eşi **amper-saniye dengesidir**: kararlı durumda C’nin ortalama akımı sıfırdır, dolayısıyla ortalama bobin akımı yük akımına eşittir: I_L = V_ç / R.' },
      { h: 'Dalgalanma ve sürekli iletim' },
      { p: 'Akım dalgalanması ΔI_L doğrudan ilk adımdaki artıştır; V_ç = D·V_g koyunca ΔI_L = V_g·D·(1 − D)/(L·f) olur. En büyük dalgalanma D = 0,5’tedir; D = 0,25 ile 0,75 aynı dalgalanmayı verir. Gerilim dalgalanması için: üçgen akımın ortalamanın üstünde kalan kısmı C’yi doldurur. Bu üçgenin alanı ΔQ = ½ · (T/2) · (ΔI_L/2) = ΔI_L·T/8’dir ve ΔV = ΔQ/C buradan gelir.' },
      { formula: 'ΔI_L = (V_g − V_ç)·D / (L·f)      ΔV_ç ≈ ΔI_L / (8·f·C)', where: 'Frekans artınca hem akım hem gerilim dalgalanması düşer; bu yüzden gerçek dönüştürücüler 100 kHz–2 MHz’de çalışır ve bobinleri µH mertebesindedir. Bu tezgâh simülasyonda 500 Hz’e ölçeklenmiştir (L = 47 mH, C = 470 µF).' },
      { fig: iLPlot, caption: `Uygulama değerleriyle (D = ${fmt(B75.D)}, R = ${BK.R} Ω) ideal bobin akımı: D·T boyunca yükselir, kalan sürede düşer. Ortalaması yük akımıdır.` },
      { p: 'Dalgalanmanın yarısı ortalama akımı aşarsa akım her periyotta sıfıra iner: **kesintili iletim** (DCM). O zaman V_ç = D·V_g geçerli değildir; hafif yükte çıkış yükselir. Sınır I_ç = ΔI_L/2’dir; buradan **kritik yük direnci** R_kr = 2·L·f/(1 − D) çıkar. R bundan büyükse (yük hafifse) DCM başlar.' },
      { box: 'tip', text: 'High-side N-MOSFET’in kapısı **source’a göre** sürülmelidir; source anahtarlama düğümünde 0 ↔ V_g arasında gezer. Gerçek devrelerde bunu **bootstrap** kondansatörü veya yalıtımlı sürücü yapar. Burada jeneratörün GND’si source’a bağlıdır (yüzen sürücü).' },
      { h: 'Çözümlü örnekler' },
      { example: { title: 'Örnek 1: dizüstü adaptöründen USB', q: `${B1.Vg} V’luk adaptörden ${B1.Vo} V, ${B1.Io} A çeken bir USB çıkışı ideal buck ile besleniyor. Görev oranı ve adaptörden çekilen ortalama akım ne olur? Lineer regülatörle kıyasla.`, steps: [`D = V_ç / V_g = ${B1.Vo} / ${B1.Vg} = ${fmt(B1.D, 3)}.`, `Kayıpsız güç dengesi: V_g·I_g = V_ç·I_ç ⇒ I_g = D·I_ç = ${fmt(B1.Ig, 3)} A.`, `Lineer regülatörde I_g = I_ç = ${B1.Io} A ve kayıp (${B1.Vg} − ${B1.Vo})·${B1.Io} = ${(B1.Vg - B1.Vo) * B1.Io} W olurdu.`], result: `D ≈ %${fmt(B1.D * 100, 1)}, I_g ≈ ${fmt(B1.Ig)} A. Buck, gerilimi düşürürken akımı yükseltir: bir DC “transformatör” gibidir.`, verify: [B1.Ig, 0.5263, 0.001] } },
      { example: { title: 'Örnek 2: uygulama tezgâhında dalgalanma, D = 0,75', q: `Uygulamadaki buck’ta (V_g = ${BK.Vg} V, L = 47 mH, f = ${BK.f} Hz, C = 470 µF, R = ${BK.R} Ω) görev oranını ${fmt(B75.D)} yaparsan ideal çıkış, bobin akım dalgalanması ve çıkış gerilim dalgalanması ne olur? Sürekli iletimde mi kalınır?`, steps: [`V_ç = ${fmt(B75.D)} · ${BK.Vg} = ${fmt(B75.Vo, 1)} V, I_ç = ${fmt(B75.Io, 2)} A.`, `ΔI_L = (${BK.Vg} − ${fmt(B75.Vo, 0)}) · ${fmt(B75.D)} / (0,047 · ${BK.f}) = ${fmt(B75.dI, 4)} A.`, `ΔV_ç = ΔI_L / (8 · ${BK.f} · 470 µF) = ${fmt(B75.dV * 1000, 1)} mV.`, `Sürekli iletim: I_ç = ${fmt(B75.Io)} A ≫ ΔI_L/2 = ${fmt(B75.dI / 2, 3)} A. Kritik direnç R_kr = 2·0,047·${BK.f}/${fmt(1 - B75.D)} = ${fmt(B75.Rkr, 0)} Ω.`], result: `ΔV_ç ≈ ${fmt(B75.dV * 1000, 0)} mV tepe-tepe; simülatörde CH2’de ölçülen ≈ ${fmt(SIM.buck75pp * 1000, 0)} mV. Yük ${fmt(B75.Rkr, 0)} Ω’dan hafif olana dek sürekli iletim sürer.`, verify: [B75.dV, 0.0509, 0.01] } },
      { example: { title: 'Örnek 3: kayıplı model ve verim, D = 0,5', q: `Aynı tezgâhta D = ${fmt(B50.D, 1)} iken diyot düşümü ve dirençler hesaba katılınca çıkış kaç volt olur, verim nedir? (r_L = ${fmt(BK.rL, 1)} Ω; MOSFET simülatör modelinde 10 V kapıda ≈ ${fmt(BK.rds, 4)} Ω; Schottky 0,1 A’de 0,35 V.)`, steps: ['Volt-saniye dengesine düşümleri ekle: D·(V_g − V_ç − I·r_ds − I·r_L) + (1 − D)·(−V_F − V_ç − I·r_L) = 0.', 'Düzenle: V_ç = D·V_g − (1 − D)·V_F − I·(r_L + D·r_ds). V_F akıma bağlı olduğu için birkaç tekrarla çöz.', `Sonuç: I ≈ ${fmt(B50.Io, 3)} A, V_F ≈ ${fmt(B50.VF, 3)} V, V_ç ≈ ${fmt(B50.Vo)} V (ideal ${fmt(B50.D * BK.Vg, 1)} V).`, `Kayıplar: diyot ${fmt(B50.Pd * 1000, 0)} mW, bobin ${fmt(B50.PrL * 1000, 0)} mW, MOSFET ${fmt(B50.Pq * 1000, 1)} mW; çıkış ${fmt(B50.Pout)} W.`], result: `V_ç ≈ ${fmt(B50.Vo)} V (simülatör ≈ ${fmt(SIM.buck50)} V), η ≈ %${fmt(B50.eta * 100, 1)}. Aynı çıkışı lineer regülatör %${fmt((100 * B50.Vo) / BK.Vg, 0)} verimle verirdi. Anahtarlama kayıpları dahil değildir.`, verify: [B50.Vo, SIM.buck50, 0.01] } },
      { h: 'Sık yapılan hatalar ve gerçek dünya' },
      { box: 'mistake', text: 'Serbest geçiş (freewheel) diyotunu unutmak. Anahtar açıldığında bobin akımını sürdürmek ister; yol yoksa L·di/dt dev bir gerilim sıçraması üretir ve MOSFET’i yakar. Schottky seçilir çünkü düşümü (~0,35 V) ve toparlanma süresi küçüktür.' },
      { box: 'mistake', text: 'Dalgalanma formüllerini kesintili iletimde kullanmak ya da D’yi doğrudan V_ç/V_g diye hesaplayıp kayıpları unutmak. Kayıplı devrede aynı çıkış için D biraz daha büyük olmalıdır.' },
      { box: 'note', title: 'Simülatör ile gerçek fark', text: 'Simülatör 500 Hz’lik bir periyodu 40 adımda (50 µs) çözer; görev oranı bu yüzden yaklaşık %2,5’lik basamaklarla etkili olur (denemede %31 ile %32,5 aynı çıkışı verdi). MOSFET ve diyot kapasitesiz, durağan modellerdir: anahtarlama (geçiş) kayıpları ve diyot toparlanması modellenmez. Kondansatörde ESR yoktur; gerçek devrede çıkış dalgalanmasının büyük kısmı ESR’den gelir. Bobin doyuma girmez.' },
      { recap: ['Volt-saniye dengesi: kararlı durumda bobinin ortalama gerilimi sıfır ⇒ V_ç = D·V_g.', 'Amper-saniye dengesi: kondansatörün ortalama akımı sıfır ⇒ ortalama bobin akımı = yük akımı.', 'ΔI_L = V_g·D(1 − D)/(L·f), ΔV_ç ≈ ΔI_L/(8·f·C): L, C ve f büyüdükçe dalgalanma düşer.', 'Hafif yükte (R > 2Lf/(1 − D)) kesintili iletim başlar ve V_ç = D·V_g bozulur.', 'Gerçek çıkış diyot düşümü ve dirençler yüzünden idealin biraz altındadır; kontrolcü D’yi buna göre artırır.'] },
      { check: [{ q: 'Buck’ta bobini kaldırıp anahtarı doğrudan kondansatöre bağlasan ne olur?', a: 'Anahtar iletime geçtiği an C, V_g’ye çok büyük bir akım darbesiyle dolar; enerji direnç ve anahtarda ısıya döner. Bobin, akım değişimini sınırlayıp enerjiyi kayıpsız taşıyan elemandır.' }, { q: 'Uygulama değerleriyle D = 0,5’te ΔI_L kaç olur, neden en büyük değerdir?', a: `ΔI_L = 12·0,5·0,5/(0,047·500) ≈ ${fmt(bkRipple(0.5), 3)} A. D·(1 − D) çarpımı D = 0,5’te en büyüktür (0,25).` }, { q: 'Çıkış dalgalanmasını yarıya indirmek için C’yi mi, f’yi mi değiştirirsin?', a: 'ΔV ∝ 1/(L·C·f²). C’yi iki katına çıkarmak dalgalanmayı yarıya, f’yi iki katına çıkarmak dörtte birine indirir; ama f arttıkça anahtarlama kayıpları artar.' }, { q: 'Buck’ın giriş akımı neden darbelidir ve ne gerektirir?', a: 'Q kesimdeyken kaynaktan akım çekilmez, iletimdeyken I_L çekilir. Bu darbeler kablolarda gürültü yapar; girişe, anahtara yakın bir kondansatör (giriş filtresi) konur.' }] },
    ],
  'l19-boost': [
      { h: 'Neden önemli?' },
      { p: 'Tek hücreli lityum pil 3,0–4,2 V verir; powerbank’in USB çıkışı ise 5 V ister. Ekran arka ışıkları onlarca, güneş paneli eviricileri yüzlerce volt ister. Transformatör kullanmadan DC gerilimi **yükseltmenin** en basit yolu bir bobin, bir anahtar ve bir diyottur: boost dönüştürücü.' },
      { h: 'Bobin enerji pompası' },
      { p: 'Anahtar **kapalıyken** bobin doğrudan V_g’ye bağlanır, akımı yükselir (enerji depolar). Anahtar **açılınca** bobin akımını sürdürmek için gerilimini ters çevirir; V_g ile **seri** toplanarak diyot üzerinden çıkış kondansatörünü şarj eder.' },
      { p: 'Benzetme: akan sudaki bir vanayı aniden kapatırsan su durmak istemez ve basınç sıçrar (su koçu). Boost bu sıçramayı diyotla kondansatöre yönlendirip toplar. Benzetme şurada bozulur: su koçunda akış durur ve enerji darbeyle dağılır; boost’ta bobin akımı hiç kesilmez, yalnız yolu değişir ve her periyot kontrollü bir enerji paketi aktarılır.' },
      { h: 'Türetme: ideal ve kayıplı oran' },
      { steps: ['Q iletimde (D·T): bobin V_g ile toprak arasında, v_L = V_g; akım V_g·D·T/L kadar artar. Diyot ters kutuplu, yükü yalnız C besler.', 'Q kesimde ((1 − D)·T): akım diyottan çıkışa akar, v_L = V_g − V_ç < 0; akım (V_ç − V_g)·(1 − D)·T/L kadar azalır.', 'Artış = azalış: V_g·D = (V_ç − V_g)·(1 − D) ⇒ V_ç = V_g/(1 − D).'] },
      { formula: 'Volt-saniye dengesi:\nV_g·D·T + (V_g − V_ç)(1 − D)·T = 0   ⇒   V_ç = V_g / (1 − D)', where: 'D = 0,5 → 2×; D = 0,75 → 4×. Kayıpsız varsayımla P_g = P_ç → I_g = I_ç / (1 − D).' },
      { fig: convPlot, caption: 'İdeal dönüşüm oranları. Gerçek boost’ta bobin ve MOSFET direnci yüzünden oran yüksek D’de bir tepe yapıp **düşer**; tepenin yeri r_L/R oranına bağlıdır.' },
      { p: 'Kayıplı oranın kaynağı: bobin akımı giriş akımıdır, I_L = I_ç/(1 − D). Bobin direncindeki düşüm I_L·r_L, D büyüdükçe hızla artar. Volt-saniye denklemine bu düşümü ekle: V_g − I_L·r_L = (1 − D)·V_ç. I_L = V_ç/(R·(1 − D)) koyup V_ç’yi yalnız bırakınca aşağıdaki formül çıkar. Diyot düşümü de eklenirse pay V_g − (1 − D)·V_F olur.' },
      { formula: 'Gerçek (bobin direnci r_L ile):  V_ç/V_g ≈ 1/(1 − D) · 1 / (1 + r_L / ((1 − D)²·R))', where: '(1 − D)² küçüldükçe paydadaki terim büyür: yüksek oranlar için tek kademe boost verimsizleşir. Oran (1 − D)² = r_L/R olduğunda en büyüktür.' },
      { fig: boostPlot, caption: `Uygulama tezgâhı (R = ${BS.R} Ω, r_L = ${fmt(BS.rL, 1)} Ω): ideal eğri, diyot ve dirençli model ve simülatörde ölçülen ortalama çıkışlar. 63 V çizgisi kondansatörün dayanma gerilimidir.` },
      { table: { head: ['Özellik', 'Buck', 'Boost', 'Buck-boost (evirici)'], rows: [['V_ç / V_g', 'D', '1/(1 − D)', '−D/(1 − D)'], ['Anahtar', 'üst taraf (yüzen sürücü)', 'alt taraf (toprağa göre)', 'üst taraf'], ['Giriş akımı', 'darbeli', 'sürekli (bobin akımı)', 'darbeli'], ['Çıkışa giden akım', 'sürekli (bobinden)', 'darbeli (diyottan)', 'darbeli'], ['Çıkış dalgalanması', 'ΔI_L/(8·f·C)', 'I_ç·D/(f·C)', 'I_ç·D/(f·C)']] } },
      { box: 'tip', text: 'Bu devrede MOSFET alt tarafta (source GND’de) olduğu için kapı sürücüsü toprak referanslıdır: buck’tan daha kolay sürülür.' },
      { h: 'Çözümlü örnekler' },
      { example: { title: 'Örnek 1: powerbank, 3,7 V → 5 V', q: `${fmt(X1.Vg, 1)} V’luk lityum hücreden ${X1.Vo} V, ${X1.Io} A veren ideal boost için görev oranı ve pilden çekilen akım ne olur?`, steps: [`1 − D = V_g/V_ç = ${fmt(X1.Vg, 1)}/${X1.Vo} ⇒ D = ${fmt(X1.D, 2)}.`, `Güç korunumu: I_g = I_ç/(1 − D) = ${X1.Io}/${fmt(1 - X1.D, 2)} = ${fmt(X1.Ig, 3)} A.`, 'Bu akım aynı zamanda ortalama bobin akımıdır; MOSFET ve bobin buna göre seçilir.'], result: `D = %${fmt(X1.D * 100, 0)}, pilden ≈ ${fmt(X1.Ig)} A. Pil boşaldıkça V_g düşer, kontrolcü D’yi büyütür ve pil akımı artar.`, verify: [X1.D, 0.26, 0.001] } },
      { example: { title: 'Örnek 2: uygulama tezgâhı, D = 0,4', q: `Uygulamadaki boost’ta (V_g = ${BS.Vg} V, L = 47 mH, f = ${BS.f} Hz, C = 470 µF, R = ${BS.R} Ω) D = ${fmt(X2.D, 1)} için ideal çıkışı, akımları ve dalgalanmaları bul.`, steps: [`V_ç = ${BS.Vg}/(1 − ${fmt(X2.D, 1)}) = ${fmt(X2.Vo, 1)} V; I_ç = ${fmt(X2.Vo, 0)}/${BS.R} = ${fmt(X2.Io, 3)} A.`, `I_g = I_L = I_ç/(1 − D) = ${fmt(X2.IL, 3)} A.`, `ΔI_L = V_g·D/(L·f) = ${BS.Vg}·${fmt(X2.D, 1)}/(0,047·${BS.f}) = ${fmt(X2.dI, 3)} A. I_L > ΔI_L/2 olduğu için sürekli iletim.`, `Q iletimdeyken (D·T) yükü yalnız C besler: ΔV = I_ç·D/(f·C) = ${fmt(X2.dV, 2)} V.`], result: `İdeal ${fmt(X2.Vo, 0)} V, ΔV ≈ ${fmt(X2.dV, 2)} V tepe-tepe. Simülatörde ortalama ≈ ${fmt(SIM.boost40, 1)} V ve ≈ ${fmt(SIM.boost40pp, 2)} V tepe-tepe ölçülür; fark diyot ve bobin kayıplarıdır.`, verify: [X2.dV, 0.5006, 0.01] } },
      { example: { title: 'Örnek 3: kayıplı model, D = 0,8 ve 63 V sınırı', q: `Aynı tezgâhta D = ${fmt(X3.D, 1)} iken çıkış ne olur? Kondansatörün 63 V sınırı hangi D’de aşılır?`, steps: [`İdeal: ${BS.Vg}/${fmt(1 - X3.D, 1)} = ${fmt(X3.ideal, 0)} V. Yalnız r_L ile: oran ${fmt(X3.M, 2)}, yani ≈ ${fmt(X3.M * BS.Vg, 1)} V.`, `Bobin akımı I_L = V_ç/(R·(1 − D)) ≈ ${fmt(X3.IL, 2)} A; Schottky bu akımda V_F ≈ ${fmt(X3.VF, 2)} V (gerçek 1N5819’un 1 A sınırının çok üstünde bir akım).`, `Diyot ve MOSFET düşümü de eklenince (1 − D)·V_ç = V_g − I_L·(r_L + D·r_ds) − (1 − D)·V_F denkleminin çözümü V_ç ≈ ${fmt(X3.Vo, 1)} V.`, `Aynı denklemi V_ç = 63 V için D’ye göre çöz: D ≈ ${fmt(D63, 3)}.`], result: `V_ç ≈ ${fmt(X3.Vo, 1)} V (simülatör ≈ ${fmt(SIM.boost80, 1)} V). D ≈ %${fmt(D63 * 100, 0)}’in üstünde 63 V aşılır; simülatörde D = %85’te kondansatör “patladı” uyarısıyla devreden çıkar.`, verify: [X3.Vo, SIM.boost80, 0.02] } },
      { h: 'Sık yapılan hatalar ve gerçek dünya' },
      { box: 'mistake', text: 'Boost çıkışını yüksüz bırakıp anahtarlamak. Her periyotta bobin enerjisi (½LI²) kondansatöre aktarılır; yük yoksa gerilim sınırsız yükselir ve kondansatör/MOSFET zarar görür. Kontrolcüler aşırı gerilim koruması (OVP) içerir.' },
      { box: 'mistake', text: 'Bobini çıkış akımına göre seçmek. Bobinden geçen akım giriş akımıdır: I_L = I_ç/(1 − D). D = 0,75’te bu, yük akımının 4 katıdır; tepe değeri (I_L + ΔI_L/2) bobinin doyum akımının altında kalmalıdır.' },
      { box: 'note', title: 'Simülatör ile gerçek fark', text: 'Simülatördeki bobin doğrusaldır: doyum modellenmez, L akımdan bağımsızdır. Kondansatör ESR’siz, MOSFET ve diyot kapasitesizdir; geçiş kayıpları yoktur. Buna karşın kondansatörün dayanma gerilimi modellenir. Görev oranı buck’taki gibi yaklaşık %2,5’lik basamaklarla etkili olur.' },
      { recap: ['Volt-saniye dengesi: V_g·D = (V_ç − V_g)(1 − D) ⇒ V_ç = V_g/(1 − D).', 'Güç korunumu: I_g = I_L = I_ç/(1 − D); bobin ve anahtar yük akımından büyük akım taşır.', 'Çıkış dalgalanması ΔV ≈ I_ç·D/(f·C): Q iletimdeyken yükü yalnız C besler.', 'Bobin direnci (1 − D)² ile büyüyen bir kayıp terimi getirir; oran bir tepe yapar, tek kademe boost pratikte ~5–8× ile sınırlıdır.', 'Yüksüz çalıştırma ve kondansatörün dayanma gerilimi tasarımın parçasıdır.'] },
      { check: [{ q: 'Boost’ta D = 0 olursa çıkış ne olur?', a: 'Anahtar hiç iletmez; kaynak bobin ve diyot üzerinden doğrudan çıkışa bağlanır: V_ç ≈ V_g − V_F. Boost, girişten düşük gerilim üretemez.' }, { q: `Uygulama tezgâhında yük ${DCM680.R} Ω olursa D = 0,5’te sürekli iletim sürer mi?`, a: `İdeal I_L = (24/${DCM680.R})/0,5 ≈ ${fmt(DCM680.IL, 3)} A, ΔI_L/2 ≈ ${fmt(DCM680.half, 3)} A. Ortalama dalgalanmanın yarısından küçük: akım her periyotta sıfıra iner (kesintili iletim) ve çıkış 24 V’un üstüne kayar.` }, { q: 'Aynı L, C ve f ile boost’un çıkış dalgalanması neden buck’tan büyüktür?', a: 'Buck’ta C’ye sürekli bobin akımı gelir ve C yalnız küçük üçgen dalgalanmayı süzer. Boost’ta çıkışa akım yalnız (1 − D)·T boyunca diyottan gelir; D·T boyunca bütün yük akımını C tek başına verir.' }, { q: 'Kayıplı formülde oran hangi D’de en büyüktür? Uygulama değerleriyle hesapla.', a: `M(D) = (1 − D)/((1 − D)² + r_L/R) türevi sıfır olunca (1 − D)² = r_L/R. Burada 1 − D = √(0,2/68) ⇒ D ≈ ${fmt(DPEAK, 3)}, en büyük oran ≈ ${fmt(MPEAK, 1)}. Bu tezgâhta kondansatör o noktaya varmadan dayanma sınırını aşar.` }] },
    ],
  'l19-pid': [
      { h: 'Neden önemli?' },
      { p: 'Arabanın hız sabitleyicisi yokuşta gazı kendiliğinden açar. Fırın termostatı, dronun dengesi ve 19.3’teki buck’ın çıkışını sabit tutan yonga aynı fikri kullanır: çıkışı ölç, hedefle karşılaştır, farka göre düzelt. Endüstrideki kontrol döngülerinin büyük çoğunluğu bir PID ya da onun sadeleşmiş hali olan PI’dır.' },
      { h: 'Açık ve kapalı çevrim' },
      { p: 'Açık çevrimde çıkış ölçülmez: yük veya parça değişirse çıkış kayar. Kapalı çevrimde çıkış **y** ölçülür, hedef **r** ile karşılaştırılır; hata **e = r − y** kontrolcüye girer ve kontrol sinyali **u** üretilir.' },
      { fig: loopFig, caption: 'Kapalı çevrim: kontrolcü C(s), tesis G(s). Arduino ADC ile ölçer, PWM ile sürer.' },
      { h: 'Tesisin modeli' },
      { p: '**Tesis**, kontrol edilen sistemdir; burada bir RC devresi. PWM’in ortalaması V_p = 5·u/255 V’tur. Kondansatör düğümüne KAY yaz: (V_p − v)/R = C·dv/dt + v/R_yük. R = R_yük = 10 kΩ ile R·C·dv/dt = V_p − 2·v. Kararlı durumda v = V_p/2 (bölücü); zaman sabiti τ = (R ∥ R_yük)·C. Laplace’ta G(s) = K/(τ·s + 1): **birinci dereceden** tesis.' },
      { formula: 'u(t) = Kp·e(t) + Ki·∫e dt + Kd·de/dt', where: 'P: hataya orantılı (hızlı tepki). I: geçmiş hatayı biriktirir (kalıcı hatayı sıfırlar). D: hatanın eğilimine tepki (aşmayı sönümler, gürültüye duyarlı).' },
      { h: 'Kalıcı hata: P neden yetmez, I neden yeter?' },
      { steps: ['Kararlı durumda tesis y = K·u, kontrolcü u = Kp·e, hata e = r − y verir.', 'Yerine koy: y = K·Kp·(r − y) ⇒ y·(1 + Kp·K) = Kp·K·r.', 'e = r/(1 + Kp·K): Kp sonlu oldukça hata sıfır olamaz, çünkü u’yu üreten hatanın kendisidir.', 'İntegral eklenince: kararlı durumda ∫e dt sabittir; türevi olan e sıfır olmak zorundadır. u’yu artık integral tutar.'] },
      { formula: 'Yalnız P, DC kazancı K olan tesis:\ny_ss = (Kp·K / (1 + Kp·K)) · r      e_ss = r / (1 + Kp·K)', where: 'Bu tesiste PWM (0–255) → 0–5 V, bölücü ½, ADC 0–1023: K ≈ 255⁻¹·5·0,5·1023/5 ≈ 2,0 ADC/PWM birimi. Kp = 2 → e_ss = 400/5 = 80.' },
      { p: 'Geri besleme tesisi hızlandırır da: sürekli zamanda kapalı çevrimin zaman sabiti τ/(1 + Kp·K) olur. Bedeli, kontrolcünün büyük u istemesi ve doyuma (0 ya da 255) girmesidir.' },
      { table: { head: ['Terim ↑', 'Yükselme süresi', 'Aşma', 'Kalıcı hata'], rows: [['Kp', 'Azalır', 'Artar', 'Azalır (sıfır olmaz)'], ['Ki', 'Azalır', 'Artar', '**Sıfırlanır**'], ['Kd', 'Az değişir', 'Azalır', 'Değişmez']] } },
      { fig: piPlot, caption: `Uygulamadaki döngünün ayrık modeli (20 ms, tamsayı ADC, u 0–255 sınırlı). Büyük Ki hızlı ama aşmalı (tepe ≈ ${PI5_PEAK}), küçük Ki aşmasız ama yavaş. Simülatör aynı eğrileri verir.` },
      { h: 'Ayrık zaman ve kararlılık' },
      { p: 'Arduino 20 ms’de bir ölçer ve u’yu sonraki ölçüme dek sabit tutar. Bu aralıkta tesis tam çözülür: y[k+1] = a·y[k] + b·u[k], a = e^(−dt/τ), b = K·(1 − a). u = Kp·(r − y) koyunca y[k+1] = (a − Kp·b)·y[k] + Kp·b·r. **Kutup** p = a − Kp·b’nin mutlak değeri 1’den küçükse hata her adımda küçülür; p < −1 olursa her adımda işaret değiştirerek büyür. Sürekli zamanda her Kp ile kararlı görünen birinci derece tesis, örnekleme yüzünden bir kazanç sınırı kazanır.' },
      { box: 'tip', text: 'Ayrık zamanda integral, örnekleme aralığıyla (dt = 20 ms) çarpılan hata toplamıdır. Örnekleme, tesisin zaman sabitinden (τ = 5k·47 µF ≈ 0,24 s) en az ~10 kat hızlı olmalı.' },
      { h: 'Çözümlü örnekler' },
      { example: { title: 'Örnek 1: Kp = 5 ile kalıcı hata', q: `Uygulamadaki tesiste (K ≈ ${fmt(PL.K, 3)}, r = ${PL.r}) yalnız P kontrol, Kp = ${P1.Kp} ile kalıcı hata ve u ne olur? Doyuma girer mi?`, steps: [`Kp·K = ${P1.Kp} · ${fmt(PL.K, 3)} = ${fmt(P1.Kp * PL.K, 2)}.`, `e_ss = ${PL.r}/(1 + ${fmt(P1.Kp * PL.K, 2)}) = ${fmt(P1.e, 1)} ADC birimi; y_ss ≈ ${fmt(PL.r - P1.e, 0)}.`, `u = Kp·e ≈ ${fmt(P1.Kp * P1.e, 0)} < 255: kararlı durumda doyum yok.`], result: `e_ss ≈ ${fmt(P1.e, 0)}. Kp’yi büyütmek hatayı küçültür ama sıfırlamaz.`, verify: [P1.e, 36.3, 0.01] } },
      { example: { title: 'Örnek 2: uygulama tesisinin K ve τ değerleri', q: 'Uygulamadaki devrenin (R = R_yük = 10 kΩ, C = 47 µF, PWM 0–255, ADC 0–1023, 5 V) DC kazancını, zaman sabitini ve Kp = 2 ile kapalı çevrimin zaman sabitini bul. 20 ms örnekleme yeterince hızlı mı?', steps: [`K = (5 V/255) · ½ · (1023/5 V) = ${fmt(PL.K, 3)} ADC birimi / PWM birimi.`, `τ = (10k ∥ 10k) · 47 µF = 5 kΩ · 47 µF = ${fmt(PL.tau, 3)} s.`, `Kapalı çevrim: τ_k = τ/(1 + Kp·K) = ${fmt(PL.tau, 3)}/(1 + ${fmt(2 * PL.K, 2)}) = ${fmt(TAU_CL * 1000, 1)} ms.`, `dt/τ_k = 20/${fmt(TAU_CL * 1000, 1)} ≈ ${fmt(0.02 / TAU_CL, 2)}: tesise göre hızlı (${fmt(PL.tau / 0.02, 0)} kat) ama kapalı çevrime göre sınırda.`], result: `K ≈ ${fmt(PL.K, 2)}, τ ≈ ${fmt(PL.tau, 3)} s, τ_k ≈ ${fmt(TAU_CL * 1000, 0)} ms. Kp büyüdükçe τ_k örnekleme aralığına yaklaşır ve sürekli zaman modeli geçerliliğini yitirir.`, verify: [TAU_CL, 0.0469, 0.01] } },
      { example: { title: 'Örnek 3: ayrık döngünün kararlılık sınırı', q: 'Örnek 2’nin değerleriyle, yalnız P kontrolde ayrık döngünün hangi Kp’de kararsızlaştığını bul ve simülatörle karşılaştır.', steps: [`a = e^(−0,02/${fmt(PL.tau, 3)}) = ${fmt(PL.a, 4)}; b = K·(1 − a) = ${fmt(PL.b, 4)}.`, `Kp = 2: p = ${fmt(PL.a - 2 * PL.b, 3)} (0 ile 1 arası, salınımsız yaklaşır). Kp = 10: p = ${fmt(PL.a - 10 * PL.b, 3)} (işaret değiştirerek söner).`, `Sınır p = −1: Kp_max = (1 + a)/b = ${fmt(PL.kpMax, 1)}.`, `Simülatör: Kp = 10’da y ${SIM.kp10}’de sabitlenir (formül ${fmt((PL.r * 10 * PL.K) / (1 + 10 * PL.K), 0)}); Kp = 13’te ${SIM.kp13lo} ile ${SIM.kp13hi} arasında sürekli salınır.`], result: `Kp ≲ ${fmt(PL.kpMax, 1)}. Sınırın üstünde döngü dengeye oturmaz; u’nun 0–255 sınırı salınımı büyümekten alıkoyar ama hata sıfıra inmez.`, verify: [PL.kpMax, 11.7, 0.01] } },
      { h: 'Sık yapılan hatalar ve gerçek dünya' },
      { box: 'mistake', text: '**İntegral sarması (windup):** çıkış sınırdayken (u = 255) integral büyümeye devam eder; hedefe varınca uzun bir aşma olur. Çözüm: u doyumdayken integrali dondurmak (anti-windup) veya integrali sınırlamak.' },
      { code: AW_CODE },
      { p: `Yukarıdaki değişiklikle (Ki = 5) simülatörde tepe değer ${SIM.piPeak}’den ${SIM.piAwPeak}’e iner: başlangıçta u = 255’te doyumdayken biriken integral aşmanın asıl nedeniydi.` },
      { box: 'mistake', text: 'Ayrık integralde dt’yi unutmak ya da döngü süresini yanlış varsaymak. Kod integral += e·0,02 yazıyor; döngü seri yazdırma veya başka işler yüzünden yavaşlarsa Ki etkin olarak değişir. Hassas uygulamada dt, millis() farkıyla ölçülür.' },
      { box: 'note', title: 'Simülatör ile gerçek fark', text: 'Simülatörde döngü yaklaşık 20 ms’de bir döner ve ölçüm gürültüsüzdür; gerçek ADC birkaç birim titrer ve türev terimi bu gürültüyü büyütür. Tesis ideal direnç ve ESR’siz kondansatörden oluşur. Buradaki ayrık model simülatörle örtüşür (Ki = 5’te tepe ikisinde de 431); gerçek bir kartta zamanlama ve gürültü küçük farklar getirir.' },
      { recap: ['Kapalı çevrim: e = r − y ölçülür, kontrolcü u üretir; yük ve parça değişimleri kendiliğinden düzeltilir.', 'Birinci derece tesis G(s) = K/(τs + 1); bu RC tesisinde K ≈ 2 ADC/PWM, τ ≈ 0,24 s.', 'Yalnız P: e_ss = r/(1 + Kp·K); integral, kararlı durumda e = 0’ı zorunlu kılar.', 'Ayrık döngüde kutup a − Kp·b; |p| < 1 kararlılık koşulu, burada Kp ≲ 11,7.', 'Doyum + integral = windup; doyumda integrali dondurmak aşmayı keser.'] },
      { check: [{ q: 'Tesisin kazancı K yarıya inse, yalnız P’de ve PI’da kalıcı hata ne olur?', a: `P’de e_ss = r/(1 + Kp·K) büyür (Kp = 2, K = 1 için ${fmt(PL.r / 3, 0)}). PI’da kalıcı hata yine sıfırdır; integral daha büyük bir u’ya kadar birikir. Kapalı çevrimin asıl kazancı budur: parça değerlerine duyarsızlık.` }, { q: 'Kd terimi tamsayı ADC ölçümüyle neden sorun çıkarır?', a: 'y bir birim zıpladığında de/dt = 1/0,02 = 50 birim/s olur; Kd bu sıçramayı u’ya büyük bir darbe olarak yansıtır. Türev genellikle filtrelenir ya da hata yerine ölçüme (y) uygulanır.' }, { q: 'Örnekleme süresini 20 ms’den 5 ms’ye indirirsen Kp sınırı nasıl değişir?', a: `a = e^(−0,005/τ) bire yaklaşır, b küçülür: Kp_max = (1 + a)/b ≈ ${fmt(KP_MAX5, 0)}. Hızlı örnekleme sınırı yaklaşık dört kat yükseltir.` }, { q: 'Hedef 600 ADC olsaydı PI hatayı sıfırlayabilir miydi?', a: `Hayır. u = 255’te bile kondansatör en fazla 2,5 V’a (ADC ≈ ${fmt(255 * PL.K, 0)}) çıkar, çünkü bölücü ½’dir. Hedefe ulaşılamaz; integral sınırsız büyür (windup).` }] },
    ],
};
