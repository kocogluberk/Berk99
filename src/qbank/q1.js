// Soru Bankası — Seviye 1: Elektriğin temelleri
// Bütün sayılar aşağıdaki sabitlerden hesaplanır; metinler bu değerleri şablonla kullanır.
import { sketch, sym, loopSketch, ARROW_DEF } from '../lessons/kit.js';

const fmt = (x, d = 2) => x.toFixed(d).replace('.', ',');
const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
/** Bilimsel gösterim: 2,81 × 10²⁰ */
const sci = (v, d = 2) => {
  const e = Math.floor(Math.log10(Math.abs(v)));
  return `${fmt(v / 10 ** e, d)} × 10${String(e).replace('-', '⁻').replace(/\d/g, (c) => SUP[c])}`;
};
const E_PER_C = 1 / 1.602176634e-19; // 1 C’deki elektron sayısı

// ------------------------------------------------------------------ 1.1 sayıları
const A2 = { Q: 18, t: 60 };
A2.I = A2.Q / A2.t;
const A4 = { I: 0.15, t: 5 * 60 };
A4.Q = A4.I * A4.t;
A4.N = A4.Q * E_PER_C;
const A5 = { Q: 3000, I: 0.5 };
A5.t = A5.Q / A5.I;
const A6 = { V1: 9, Q1: 2, V2: 1.5, Q2: 600 };
A6.W1 = A6.V1 * A6.Q1;
A6.W2 = A6.V2 * A6.Q2;
const A9 = { V1: 9, I1: 0.3, V2: 4.5, I2: 0.15 };
A9.P1 = A9.V1 * A9.I1;
A9.P2 = A9.V2 * A9.I2;
const A12 = { I: 0.02, V: 2, t: 3600 };
A12.Q = A12.I * A12.t;
A12.W = A12.V * A12.Q;

// ------------------------------------------------------------------ 1.2 sayıları
const K3 = { E: 9, r: 0.5, F: 0.05, R: 30 };
K3.I = K3.E / (K3.R + K3.r + K3.F);
const K4 = { E: 9, r: 0.5, F: 0.05, fuse: 0.5 };
K4.I = K4.E / (K4.r + K4.F);
const K5 = { E: 3, r: 0.3, w: 0.002 };
K5.I = K5.E / (K5.r + K5.w);
K5.Vr = K5.I * K5.r;
K5.P = K5.Vr * K5.I;
const K6 = { V: 230, P1: 1800, P2: 2400, F: 16 };
K6.I1 = K6.P1 / K6.V;
K6.I2 = K6.P2 / K6.V;
K6.I = K6.I1 + K6.I2;
const K10 = { Rc: 0.05, I1: 2, I2: 40 };
K10.V1 = K10.I1 * K10.Rc;
K10.V2 = K10.I2 * K10.Rc;
K10.P1 = K10.V1 * K10.I1;
K10.P2 = K10.V2 * K10.I2;

// ------------------------------------------------------------------ 1.3 sayıları
const M3 = { I: 0.001, V: 2.2 };
M3.R = M3.V / M3.I;
const M4 = { E: 9, R1: 1000, R2: 2200 };
M4.I = M4.E / (M4.R1 + M4.R2);
M4.V1 = M4.I * M4.R1;
M4.V2 = M4.I * M4.R2;
const M6 = { V: 12, R: 1e7 };
M6.I = M6.V / M6.R;
const M7 = { V: 5, R: 10, RA: 0.1 };
M7.I0 = M7.V / M7.R;
M7.I1 = M7.V / (M7.R + M7.RA);
M7.err = ((M7.I0 - M7.I1) / M7.I0) * 100;
const M8 = { E: 9, r: 1.5, RA: 0.1, fuse: 0.4 };
M8.Iideal = M8.E / M8.RA;
M8.I = M8.E / (M8.r + M8.RA);

// ------------------------------------------------------------------ 1.4 sayıları
const D2 = (3 * 10 + 3) * 10;
const D3 = (5 * 10 + 6) * 10 ** 4;
const D4 = (6 * 10 + 8) * 100;
const RHO_CU = 1.7e-8;
const RHO_NI = 1.1e-6;
const D5 = { L: 20, A: 1.5e-6 };
D5.R = (RHO_CU * D5.L) / D5.A;
const D6 = { R: 44, A: 0.2e-6 };
D6.L = (D6.R * D6.A) / RHO_NI;
const D7 = { V: 9, I: 0.04 };
D7.P = D7.V * D7.I;
const E12_STEP = 10 ** (1 / 12);
const D8 = { want: 50, lo: 47, hi: 56 };
D8.elo = ((D8.want - D8.lo) / D8.want) * 100;
D8.ehi = ((D8.hi - D8.want) / D8.want) * 100;
const D10 = { R: 4700, tol: 0.05, meas: 4620 };
D10.lo = D10.R * (1 - D10.tol);
D10.hi = D10.R * (1 + D10.tol);

// ------------------------------------------------------------------ 1.5 sayıları
const AA = { E: 1.5, r: 0.15, C: 2500 };
const B2 = { n: 3 };
B2.E = B2.n * AA.E;
B2.r = B2.n * AA.r;
const B3 = { C: 2000, I: 250 };
B3.h = B3.C / B3.I;
const B4 = { V: 3.7, C: 3 };
B4.Wh = B4.V * B4.C;
B4.J = B4.Wh * 3600;
const B5 = { E: 3, r: 0.3, R: 10 };
B5.I = B5.E / (B5.R + B5.r);
B5.V = B5.I * B5.R;
const B6 = { E: 3, r: 0.3, R: 1 };
B6.I = B6.E / (B6.R + B6.r);
B6.V = B6.E - B6.I * B6.r;
const B7 = { E: 9, V: 8.25, R: 18 };
B7.I = B7.V / B7.R;
B7.r = (B7.E - B7.V) / B7.I;
const B8 = { I: 2, E9: 9, r9: 1.5, n: 6 };
B8.V9 = B8.E9 - B8.I * B8.r9;
B8.Eaa = B8.n * AA.E;
B8.raa = B8.n * AA.r;
B8.Vaa = B8.Eaa - B8.I * B8.raa;
const B9 = { R: 10 };
B9.r = AA.r / 2;
B9.C = 2 * AA.C;
B9.I = AA.E / (B9.R + B9.r);
B9.h = B9.C / (B9.I * 1000);
const B12 = { n: 4, I: 1 };
B12.E = B12.n * AA.E;
B12.r = B12.n * AA.r;
B12.V = B12.E - B12.I * B12.r;
B12.h = AA.C / 1000 / B12.I;
const B13 = { aaWh: AA.E * (AA.C / 1000), v9Wh: 9 * 0.5 };

// ------------------------------------------------------------------ şekiller
const FIG_11 = loopSketch([{ kind: 'switch', label: 'Anahtar' }, { kind: 'lamp', label: 'Ampul' }], '9 V', { meter: 'I' });
const FIG_12 = sketch(
  `${ARROW_DEF}${sym.battery(40, 85, '9 V')}${sym.wire([[40, 60], [40, 30], [70, 30]])}${sym.resistor(95, 30, 'Sigorta')}${sym.wire([[120, 30], [135, 30]])}${sym.switch(160, 30, 'S1')}${sym.wire([[185, 30], [270, 30], [270, 73]])}${sym.lamp(270, 85)}${sym.text(288, 89, 'Ampul', 'sk-t', 'start')}${sym.wire([[270, 97], [270, 140], [40, 140], [40, 110]])}${sym.wire([[220, 30], [220, 60]])}<g transform="translate(220 85) rotate(90)">${sym.switch(0, 0)}</g>${sym.wire([[220, 110], [220, 140]])}${sym.dot(220, 30)}${sym.dot(220, 140)}${sym.text(203, 89, 'S2', 'sk-t', 'end')}`,
  340,
  165,
);
const FIG_13 = loopSketch([{ kind: 'resistor', label: 'R1 1 kΩ' }, { kind: 'resistor', label: 'R2 2,2 kΩ' }], '9 V');

export default {
  level: 1,
  lessons: [
    // ================================================================== 1.1
    {
      id: 'l1-elektrik',
      intro: [
        { h: 'Konu özeti: yük, akım ve gerilim' },
        { p: `Maddeyi oluşturan atomlarda artı (+) yüklü **protonlar** ve eksi (−) yüklü **elektronlar** bulunur. Bakır gibi **iletkenlerde** dış elektronlar serbestçe dolaşabilir; plastik, cam, kauçuk gibi **yalıtkanlarda** sıkıca bağlıdır. Elektrik yükünün birimi **coulomb (C)**’dur: 1 C ≈ ${sci(E_PER_C)} elektron. Yük yoktan var olmaz, yok olmaz; yalnızca yer değiştirir.` },
        { p: 'Bir iletkenin kesitinden saniyede geçen yük miktarı **akımdır**. Sembolü I, birimi **amper (A)**. 1 A, saniyede 1 C yük geçmesi demektir. Akım bir “akış hızıdır”: aynı yük kısa sürede geçerse akım büyük olur.' },
        { formula: 'I = Q / t', where: 'I: akım (A) · Q: geçen yük (C) · t: süre (s)' },
        { p: 'Yükleri iten şey iki nokta arasındaki **potansiyel farkı**, yani **gerilimdir**. Sembolü V (ya da U), birimi **volt (V)**. Gerilim her zaman **iki nokta arasında** tanımlanır ve birim yük başına aktarılan enerjidir: 1 V, 1 C yükün 1 J enerji kazanması ya da bırakması demektir.' },
        { formula: 'V = W / Q', where: 'V: gerilim (V) · W: aktarılan enerji (J, joule) · Q: yük (C)' },
        {
          table: {
            head: ['Ön ek', 'Sembol', 'Çarpan', 'Örnek'],
            rows: [
              ['mikro', 'µ', '10⁻⁶', '500 µA = 0,5 mA'],
              ['mili', 'm', '10⁻³', '20 mA = 0,02 A'],
              ['kilo', 'k', '10³', '1 kΩ = 1000 Ω'],
              ['mega', 'M', '10⁶', '10 MΩ = 10 000 000 Ω'],
            ],
          },
        },
        {
          table: {
            head: ['Elektrik', 'Su tesisatı benzetmesi'],
            rows: [
              ['Gerilim (V)', 'Su basıncı / yükseklik farkı'],
              ['Akım (A)', 'Borudan saniyede geçen su'],
              ['Direnç (Ω)', 'Borunun darlığı'],
              ['Pil', 'Pompa'],
              ['Anahtar', 'Vana'],
            ],
          },
        },
        { p: 'Akım yalnızca **kapalı devrede**, yani kaynağın bir ucundan çıkıp öbür ucuna dönen kesintisiz bir yolda akar. Tek yollu bir devrede akım her noktada aynıdır; yükler yolda birikmez ve “harcanmaz”, harcanan şey enerjidir. Tarihsel uzlaşmayla akım yönü **+ uçtan − uca** kabul edilir (konvansiyonel akım); elektronlar gerçekte ters yönde hareket eder, hesap sonucu değişmez.' },
        { fig: FIG_11, caption: 'Dersin devresi: pil, anahtar, ampul ve seri bağlı ampermetre. Ok konvansiyonel akım yönüdür.' },
        { box: 'mistake', text: 'Gerilimle akımı karıştırmak: 9 V’luk pil “9 V akım” vermez. Gerilim itme, akım akıştır; ne kadar akım akacağına bağlanan devre karar verir. Bir de akımın ampulde “tükendiğini” sanmak: ampule giren akım aynen çıkar.' },
        { box: 'tip', text: 'Birim çevirme: A → mA için virgülü üç basamak sağa (0,4 A = 400 mA), mA → A için üç basamak sola (35 mA = 0,035 A) kaydır. Hesaba başlamadan bütün değerleri temel birime (A, s, C) çevir.' },
        { recap: ['Akım = saniyede geçen yük: **I = Q / t**, birimi amper.', 'Gerilim = birim yük başına enerji: **V = W / Q**, birimi volt; iki nokta arasında ölçülür.', 'Akım yalnız kapalı devrede akar; tek yolda her noktada aynıdır.', 'Ampermetre devreye **seri** bağlanır.'] },
      ],
      questions: [
        {
          kind: 'kavram',
          diff: 1,
          q: 'İletken ile yalıtkan arasındaki fark nedir? Kabloların içinin bakır, dışının plastik olmasını bu farkla açıkla.',
          solution: [
            'İletkenlerde (bakır, alüminyum gibi metaller) atomların en dıştaki elektronları gevşek bağlıdır ve malzeme içinde serbestçe dolaşabilir; gerilim uygulanınca bu serbest elektronlar akım oluşturur.',
            'Yalıtkanlarda (plastik, cam, kauçuk) elektronlar atomlarına sıkıca bağlıdır; normal gerilimlerde akım hemen hemen hiç akmaz.',
            'Kablonun bakır çekirdeği akımı az kayıpla taşır; plastik kılıf ise akımın dışarı, örneğin dokunan bir insana ya da yan kabloya geçmesini engeller.',
          ],
          answer: 'İletkende serbest elektron vardır, yalıtkanda yoktur; bakır akımı taşır, plastik kılıf güvenliği sağlar.',
        },
        {
          kind: 'hesap',
          diff: 1,
          q: `Bir telin kesitinden ${A2.t} saniyede ${A2.Q} C yük geçiyor. Akım kaç amper, kaç miliamperdir?`,
          given: [`Q = ${A2.Q} C`, `t = ${A2.t} s`],
          hint: 'Akım, saniyede geçen yüktür.',
          solution: [`Formül: I = Q / t.`, `I = ${A2.Q} C / ${A2.t} s = ${fmt(A2.I, 1)} A.`, `1 A = 1000 mA olduğundan ${fmt(A2.I, 1)} × 1000 = ${fmt(A2.I * 1000, 0)} mA.`],
          answer: `${fmt(A2.I, 1)} A = ${fmt(A2.I * 1000, 0)} mA`,
          verify: [[A2.I, 0.3, 0.001]],
        },
        {
          kind: 'hesap',
          diff: 1,
          q: 'Birimleri çevir: (a) 1,2 A kaç mA? (b) 35 mA kaç A? (c) 500 µA kaç mA?',
          hint: 'mili = binde bir, mikro = milyonda bir.',
          solution: ['(a) A → mA: 1000 ile çarp: 1,2 × 1000 = 1200 mA.', '(b) mA → A: 1000’e böl: 35 / 1000 = 0,035 A.', '(c) 1 mA = 1000 µA olduğundan 500 / 1000 = 0,5 mA.'],
          answer: '(a) 1200 mA · (b) 0,035 A · (c) 0,5 mA',
          verify: [
            [1.2 * 1000, 1200, 0.001],
            [35 / 1000, 0.035, 0.001],
            [500e-6 / 1e-3, 0.5, 0.001],
          ],
        },
        {
          kind: 'hesap',
          diff: 2,
          q: `${fmt(A4.I * 1000, 0)} mA çeken bir ampul ${A4.t / 60} dakika yanıyor. Ampulden kaç coulomb yük ve yaklaşık kaç elektron geçer?`,
          given: [`I = ${fmt(A4.I * 1000, 0)} mA`, `t = ${A4.t / 60} dk`, '1 elektronun yükü ≈ 1,602 × 10⁻¹⁹ C'],
          hint: 'Önce birimleri A ve s’ye çevir; sonra I = Q / t’yi Q için düzenle.',
          solution: [
            `Birim çevir: ${fmt(A4.I * 1000, 0)} mA = ${fmt(A4.I, 2)} A; ${A4.t / 60} dk = ${A4.t} s.`,
            `Q = I · t = ${fmt(A4.I, 2)} A × ${A4.t} s = ${fmt(A4.Q, 0)} C.`,
            `Elektron sayısı = Q / e = ${fmt(A4.Q, 0)} / (1,602 × 10⁻¹⁹) ≈ ${sci(A4.N)}.`,
            'Bu kadar büyük sayılarla uğraşmamak için yükü coulomb ile ölçeriz.',
          ],
          answer: `${fmt(A4.Q, 0)} C ≈ ${sci(A4.N)} elektron`,
          verify: [
            [A4.Q, 45, 0.001],
            [A4.N, 45 / 1.602e-19, 0.01],
          ],
        },
        {
          kind: 'hesap',
          diff: 2,
          q: `Bir şarj devresi pile sabit ${fmt(A5.I, 1)} A akım veriyor. Pile ${A5.Q} C yük aktarmak kaç saniye, kaç dakika sürer?`,
          given: [`I = ${fmt(A5.I, 1)} A`, `Q = ${A5.Q} C`],
          solution: [`I = Q / t ⇒ t = Q / I.`, `t = ${A5.Q} C / ${fmt(A5.I, 1)} A = ${fmt(A5.t, 0)} s.`, `Dakikaya çevir: ${fmt(A5.t, 0)} / 60 = ${fmt(A5.t / 60, 0)} dk.`],
          answer: `${fmt(A5.t, 0)} s = ${fmt(A5.t / 60, 0)} dakika`,
          verify: [[A5.t, 100 * 60, 0.001]],
        },
        {
          kind: 'hesap',
          diff: 2,
          q: `(a) ${A6.V1} V’luk bir pil devreden ${A6.Q1} C yük geçirdiğinde yüklere ne kadar enerji verir? (b) ${fmt(A6.V2, 1)} V’luk bir kalem pil ${A6.Q2} C yük taşıdığında?`,
          given: [`(a) V = ${A6.V1} V, Q = ${A6.Q1} C`, `(b) V = ${fmt(A6.V2, 1)} V, Q = ${A6.Q2} C`],
          hint: 'Gerilim, birim yük başına enerjidir.',
          solution: [`V = W / Q ⇒ W = V · Q.`, `(a) W = ${A6.V1} V × ${A6.Q1} C = ${A6.W1} J.`, `(b) W = ${fmt(A6.V2, 1)} V × ${A6.Q2} C = ${A6.W2} J.`, 'Her coulomb, pilin geriliminin volt değeri kadar joule taşır.'],
          answer: `(a) ${A6.W1} J · (b) ${A6.W2} J`,
          verify: [
            [A6.W1, 18, 0.001],
            [A6.W2, 900, 0.001],
          ],
        },
        {
          kind: 'kavram',
          diff: 2,
          q: 'Akım neden yalnızca kapalı devrede akar? Su tesisatı benzetmesiyle açıkla ve benzetmenin nerede bozulduğunu belirt.',
          solution: [
            'Pil yüklere enerji verir ama yükler ancak pilin bir ucundan çıkıp diğer ucuna dönebilecekleri kesintisiz bir yol varsa sürekli akabilir. Yol bir yerde koparsa yükler birikemeyeceği için akış hemen durur.',
            'Benzetme: pompa (pil) suyu basar, borular (kablolar) kapalı bir döngü oluşturursa su döner; vana (anahtar) kapanınca akış durur. Basınç (gerilim) hâlâ vardır, eksik olan yoldur.',
            'Benzetmenin bozulduğu yer: kesik bir borudan su dışarı fışkırır, kopuk bir kablodan ise elektrik “dökülmez”; akım yalnızca durur.',
            'Değerlendirmede beklenen noktalar: kesintisiz dönüş yolu, açık devrede akım sıfır ama gerilim var, benzetmenin sınırı.',
          ],
          answer: 'Yüklerin kaynağa geri dönebileceği kesintisiz bir yol gerekir; yol kopunca akım durur (gerilim kalır).',
        },
        {
          kind: 'yorum',
          diff: 2,
          q: 'Bir öğrenci ampulün önüne konan ampermetrede 300 mA okuyor ve “ampulden sonra koyarsam akım daha az çıkar, çünkü ampul akımın bir kısmını harcar” diyor. Bu düşünceyi yorumla.',
          solution: [
            'Tek yollu (seri) bir devrede yük hiçbir yerde birikmez ve yok olmaz; ampule saniyede ne kadar yük giriyorsa o kadarı çıkar.',
            'Ampulün harcadığı şey akım değil, yüklerin taşıdığı **enerjidir**: her coulomb ampulden geçerken enerjisini ışık ve ısı olarak bırakır, gerilimi düşer ama akış hızı aynı kalır.',
            'Bisiklet zinciri benzetmesi: zincir arka tekerlekte iş yapar ama orada ne yavaşlar ne kısalır.',
            'Sonuç: ampermetre ampulden sonra da 300 mA gösterir.',
          ],
          answer: 'Yanlış; seri devrede akım her noktada aynıdır (300 mA). Harcanan şey enerjidir.',
        },
        {
          kind: 'hesap',
          diff: 3,
          q: `Dersin deneyinde ${A9.V1} V’ta ampermetre ${fmt(A9.I1 * 1000, 0)} mA, pil ${fmt(A9.V2, 1)} V’a indirilince ${fmt(A9.I2 * 1000, 0)} mA gösteriyor. Ampulün gücü P = V · I olduğuna göre iki durumdaki gücü ve ikinci gücün birinciye oranını bul. Ampul neden “yarı parlaklıkta” değil de çok daha sönük yanar?`,
          given: [`V₁ = ${A9.V1} V, I₁ = ${fmt(A9.I1 * 1000, 0)} mA`, `V₂ = ${fmt(A9.V2, 1)} V, I₂ = ${fmt(A9.I2 * 1000, 0)} mA`],
          solution: [
            `P₁ = ${A9.V1} V × ${fmt(A9.I1, 2)} A = ${fmt(A9.P1, 2)} W.`,
            `P₂ = ${fmt(A9.V2, 1)} V × ${fmt(A9.I2, 2)} A = ${fmt(A9.P2, 3)} W.`,
            `Oran: ${fmt(A9.P2, 3)} / ${fmt(A9.P1, 2)} = ${fmt(A9.P2 / A9.P1, 2)}, yani dörtte bir.`,
            'Gerilim yarıya inince hem akım yarıya iner hem de her coulomb yarı enerji bırakır: ½ × ½ = ¼. Işık güce bağlı olduğu için ampul çok daha sönük yanar.',
          ],
          answer: `P₁ = ${fmt(A9.P1, 2)} W, P₂ = ${fmt(A9.P2, 3)} W; oran ${fmt(A9.P2 / A9.P1, 2)} (dörtte bir)`,
          verify: [
            [A9.P1, 2.7, 0.001],
            [A9.P2 / A9.P1, 0.25, 0.001],
          ],
        },
        {
          kind: 'yorum',
          diff: 3,
          q: 'Kablodaki elektronlar saniyede bir milimetreden bile az ilerler. Buna rağmen anahtarı kapattığın anda odanın öbür ucundaki lamba neden hemen yanar? Açıkla.',
          solution: [
            'Kablo, iletken olduğu için zaten serbest elektronlarla doludur; lamba yanmak için pilden çıkan “ilk” elektronun gelmesini beklemez.',
            'Anahtar kapanınca gerilimin oluşturduğu itme (elektrik alanı) bütün döngüye neredeyse ışık hızına yakın bir hızla yayılır ve devredeki bütün elektronlar hemen hemen aynı anda kaymaya başlar.',
            'Benzetme: ağzına kadar dolu bir hortumun bir ucundan su itersen diğer ucundan hemen su çıkar; çıkan su senin ittiğin su değildir.',
            'Beklenen ana noktalar: kablo baştan yükle dolu, itme hızla yayılır, tek tek elektronun hızı ile sinyalin yayılma hızı farklı şeylerdir.',
          ],
          answer: 'Kablo zaten elektronla doludur; itme (alan) döngüye neredeyse anında yayılır, bütün elektronlar aynı anda kaymaya başlar.',
        },
        {
          kind: 'kavram',
          diff: 3,
          q: 'Konvansiyonel akım yönü ile elektronların gerçek hareket yönü neden terstir? Devre hesaplarında konvansiyonel yönü kullanmak neden yanlış sonuç vermez?',
          solution: [
            'Akım yönü, elektron keşfedilmeden önce artı yükün akışı varsayılarak + uçtan − uca seçildi. Sonradan metallerde hareket edenin eksi yüklü elektronlar olduğu anlaşıldı; bunlar − uçtan + uca gider.',
            'Eksi yükün bir yöne hareketi, eşit miktarda artı yükün ters yöne hareketiyle aynı akımı (aynı yük taşınımını) oluşturur: I = Q / t’de hem işaret hem yön birlikte ters döner.',
            'Bu yüzden akımın büyüklüğü, gerilim düşümleri ve enerji hesapları değişmez; yalnızca kullandığımız yön etiketi bir uzlaşmadır. Tutarlı kalmak yeterlidir.',
          ],
          answer: 'Tarihsel bir uzlaşmadır; eksi yükün bir yöne akışı artı yükün ters yöne akışıyla eşdeğer olduğundan hesaplar değişmez.',
        },
        {
          kind: 'hesap',
          diff: 3,
          q: `Bir LED, üzerinde ${A12.V} V varken ${fmt(A12.I * 1000, 0)} mA akım çekiyor. Bir saat boyunca LED’den kaç coulomb yük geçer ve LED bu sürede kaç joule enerji alır? Sonucu iki farklı yoldan sağla.`,
          given: [`V = ${A12.V} V`, `I = ${fmt(A12.I * 1000, 0)} mA`, 't = 1 saat'],
          hint: 'Önce Q = I · t, sonra W = V · Q. Sağlama: güç P = V · I, enerji = P · t.',
          solution: [
            `t = 1 saat = ${A12.t} s; I = ${fmt(A12.I, 2)} A.`,
            `Q = I · t = ${fmt(A12.I, 2)} × ${A12.t} = ${fmt(A12.Q, 0)} C.`,
            `W = V · Q = ${A12.V} V × ${fmt(A12.Q, 0)} C = ${fmt(A12.W, 0)} J.`,
            `Sağlama: P = V · I = ${A12.V} × ${fmt(A12.I, 2)} = ${fmt(A12.V * A12.I, 2)} W; W = P · t = ${fmt(A12.V * A12.I, 2)} × ${A12.t} = ${fmt(A12.V * A12.I * A12.t, 0)} J ✓`,
          ],
          answer: `${fmt(A12.Q, 0)} C, ${fmt(A12.W, 0)} J`,
          verify: [
            [A12.Q, 72, 0.001],
            [A12.W, A12.V * A12.I * A12.t, 0.001],
          ],
        },
      ],
    },

    // ================================================================== 1.2
    {
      id: 'l1-kisadevre',
      intro: [
        { h: 'Konu özeti: açık, kapalı ve kısa devre' },
        {
          table: {
            head: ['Durum', 'Ne olur?', 'Akım'],
            rows: [
              ['**Kapalı devre**', 'Akım yükün (ampul, motor, ısıtıcı) içinden geçerek kaynağa döner.', 'Yükün izin verdiği kadar'],
              ['**Açık devre**', 'Yol bir yerde kopuktur (anahtar açık, kablo kopuk).', 'Sıfır'],
              ['**Kısa devre**', 'Akım yükü atlayıp neredeyse dirençsiz bir yoldan kaynağa döner.', 'Çok büyük'],
            ],
          },
        },
        { p: 'Burada **yük**, enerjiyi işe çeviren parça demektir (ampul, motor); elektrik yüküyle karıştırma. Açık devrede gerilim kaybolmaz: kopukluğun iki ucu arasında kaynağın bütün gerilimi görülür, eksik olan yalnızca yoldur.' },
        { p: 'Kısa devrede akımı sınırlayan tek şey kabloların ve kaynağın çok küçük **iç direncidir**. Akım onlarca, yüzlerce ampere çıkabilir; kablolar ısınır, yalıtım erir, pil ısınıp şişebilir, yangın çıkabilir. Yol direnci ile akım arasındaki ilişki:' },
        { formula: 'I = E / (R_yol + r)', where: 'E: kaynağın gerilimi (V) · R_yol: dış yolun direnci (Ω) · r: kaynağın iç direnci (Ω). R_yol → 0 olunca akımı yalnız r sınırlar.' },
        { p: 'Paralel iki yol varsa akım ikisine de bölünür ama direnci küçük olan yola çok daha büyük pay düşer. Ampulün uçları dirençsiz bir telle birleştirilirse ampulün uçları arasında gerilim kalmaz ve ampul söner.' },
        { fig: FIG_12, caption: 'Dersin devresi: pil, sigorta, S1 ve ampul seri; S2 kapanınca ampulün iki ucunu kısa devre eder.' },
        { p: '**Sigorta**, belirli bir akımın üstünde eriyerek devreyi açan, bilerek konmuş “zayıf halkadır”. Kaynağa yakın ve **seri** bağlanır; böylece arkasındaki bütün kabloları korur. Değeri normal çalışma akımının biraz üstünde, kablonun güvenle taşıyabileceği akımın altında seçilir. Aynı hattaki cihazların akımları toplanır (I = P / V ile bulunur); toplam sigorta değerini aşarsa sigorta atar. **Kaçak akım rölesi** ise giden ve dönen akımı karşılaştırır, ~30 mA fark görünce açar ve insanı korur.' },
        { box: 'mistake', text: 'Atan sigortayı daha büyüğüyle ya da bir tel parçasıyla değiştirmek. Sigorta artık korumaz; bir sonraki arızada kablo yanar. Doğru sıra: önce arızanın nedenini bul ve gider, sonra aynı değerde sigorta tak.' },
        { box: 'warn', text: 'Gerçek bir pilin uçlarını doğrudan birleştirme; özellikle lityum piller kısa devrede çok ısınıp tutuşabilir. Şebeke elektriğine asla müdahale etme.' },
        { recap: ['Kapalı devrede akım yükten geçer; açık devrede akım sıfır, gerilim vardır.', 'Kısa devrede akımı yalnız iç dirençler sınırlar: akım çok büyür.', 'Sigorta seri ve kaynağa yakın bağlanır; normal akımın biraz üstünde seçilir.', 'Aynı hattaki cihazların akımları toplanır.'] },
      ],
      questions: [
        {
          kind: 'kavram',
          diff: 1,
          q: 'Açık devre, kapalı devre ve kısa devreyi tanımla. Her birinde akım ve kaynağın uçlarındaki gerilim için ne söylenebilir?',
          solution: [
            '**Kapalı devre:** akım yükün içinden geçerek kaynağa döner; akımın büyüklüğünü yük belirler, kaynak gerilimi yüke uygulanır.',
            '**Açık devre:** yol bir yerde kopuktur; akım sıfırdır. Kaynağın gerilimi durur ve kopukluğun iki ucu arasında görülür.',
            '**Kısa devre:** akım yükü atlayıp neredeyse dirençsiz bir yoldan döner; akım çok büyür, yükün üzerindeki gerilim sıfıra iner. Gerçek bir pilde iç direnç yüzünden uç gerilimi de belirgin düşer.',
          ],
          answer: 'Kapalı: yükün belirlediği akım · Açık: akım 0, gerilim var · Kısa: akım çok büyük, yükte gerilim yok.',
        },
        {
          kind: 'kavram',
          diff: 1,
          q: 'Sigorta devreye nasıl ve nereye bağlanır? Neden böyle bağlandığını açıkla.',
          solution: [
            'Sigorta, devrenin bütün akımı içinden geçecek şekilde **seri** bağlanır; aşırı akımda eriyince tek yol koptuğu için bütün devre kesilir.',
            'Kaynağa **yakın** konur; böylece sigortadan sonraki bütün kablolar ve cihazlar korunur. Sigortanın önündeki kısa bir kablo bölümü korumasız kalır, bu yüzden o bölüm kısa tutulur.',
            'Paralel bağlansaydı akımın yalnız bir kısmı içinden geçer ve eridiğinde devre çalışmaya devam ederdi: hiçbir koruma sağlamazdı.',
          ],
          answer: 'Seri ve kaynağa yakın: eridiğinde bütün devreyi keser ve arkasındaki kabloları korur.',
        },
        {
          kind: 'hesap',
          diff: 1,
          q: `Dersin devresinde ${K3.E} V’luk pilin iç direnci ${fmt(K3.r, 1)} Ω, sigortanın direnci ${fmt(K3.F, 2)} Ω ve ampul ${K3.R} Ω. S1 kapalı, S2 açıkken akım kaç amperdir? 0,5 A’lik sigorta atar mı?`,
          given: [`E = ${K3.E} V`, `r = ${fmt(K3.r, 1)} Ω`, `R_sigorta = ${fmt(K3.F, 2)} Ω`, `R_ampul = ${K3.R} Ω`],
          hint: 'Tek yollu devrede bütün dirençler toplanır ve akımı birlikte sınırlar.',
          solution: [
            `Toplam direnç: ${K3.R} + ${fmt(K3.r, 1)} + ${fmt(K3.F, 2)} = ${fmt(K3.R + K3.r + K3.F, 2)} Ω (kablolar ihmal).`,
            `I = E / R_toplam = ${K3.E} / ${fmt(K3.R + K3.r + K3.F, 2)} ≈ ${fmt(K3.I, 3)} A.`,
            `${fmt(K3.I, 3)} A < 0,5 A: sigorta atmaz, ampul yanar.`,
          ],
          answer: `≈ ${fmt(K3.I, 3)} A; sigorta atmaz.`,
          verify: [[K3.I, 0.2946, 0.001]],
        },
        {
          kind: 'hesap',
          diff: 2,
          q: `Aynı devrede S1 ve S2 birlikte kapatılırsa (ampul kısa devre) akım kaç amper olur? Bu akım sigortanın ${fmt(K4.fuse, 1)} A’lik değerinin kaç katıdır?`,
          given: [`E = ${K4.E} V`, `r = ${fmt(K4.r, 1)} Ω`, `R_sigorta = ${fmt(K4.F, 2)} Ω`, 'S2 yolu ≈ 0 Ω'],
          solution: [
            'S2 ampulün uçlarını birleştirdiği için ampul yoldan çıkar; geriye pilin iç direnci ve sigorta kalır.',
            `I = ${K4.E} / (${fmt(K4.r, 1)} + ${fmt(K4.F, 2)}) = ${K4.E} / ${fmt(K4.r + K4.F, 2)} ≈ ${fmt(K4.I, 1)} A.`,
            `Oran: ${fmt(K4.I, 1)} / ${fmt(K4.fuse, 1)} ≈ ${fmt(K4.I / K4.fuse, 0)} kat. Sigorta hemen atar.`,
          ],
          answer: `≈ ${fmt(K4.I, 1)} A, sigorta değerinin yaklaşık ${fmt(K4.I / K4.fuse, 0)} katı.`,
          verify: [[K4.I, 9 / 0.55, 0.001]],
        },
        {
          kind: 'hesap',
          diff: 2,
          q: `İki AA pil seri (toplam ${K5.E} V, iç direnç ${fmt(K5.r, 1)} Ω) iki kısa kabloyla (toplam ${fmt(K5.w * 1000, 0)} mΩ) doğrudan kısa devre ediliyor. Akım kaç amper olur? Pillerin iç direncinde kaç watt ısıya döner (P = V · I)?`,
          given: [`E = ${K5.E} V`, `r = ${fmt(K5.r, 1)} Ω`, `R_kablo = ${fmt(K5.w * 1000, 0)} mΩ`],
          solution: [
            `I = E / (r + R_kablo) = ${K5.E} / ${fmt(K5.r + K5.w, 3)} ≈ ${fmt(K5.I, 2)} A.`,
            `İç dirençteki gerilim: V_r = I · r = ${fmt(K5.I, 2)} × ${fmt(K5.r, 1)} ≈ ${fmt(K5.Vr, 2)} V (kaynak geriliminin neredeyse tamamı).`,
            `P = V_r · I ≈ ${fmt(K5.Vr, 2)} × ${fmt(K5.I, 2)} ≈ ${fmt(K5.P, 1)} W. Bu ısı küçük pil gövdesinde açığa çıkar: pil hızla ısınır.`,
          ],
          answer: `≈ ${fmt(K5.I, 1)} A; pillerde ≈ ${fmt(K5.P, 0)} W ısı.`,
          verify: [
            [K5.I, 9.934, 0.001],
            [K5.P, (K5.E * K5.E * K5.r) / (K5.r + K5.w) ** 2, 0.001],
          ],
        },
        {
          kind: 'hesap',
          diff: 2,
          q: `${K6.V} V’luk bir hatta ${K6.P1} W’lık saç kurutma makinesi ve ${K6.P2} W’lık ütü aynı anda çalışıyor. Hat ${K6.F} A’lik otomatik sigortayla korunuyor. Sigorta atar mı?`,
          given: [`V = ${K6.V} V`, `P₁ = ${K6.P1} W`, `P₂ = ${K6.P2} W`, `Sigorta ${K6.F} A`],
          hint: 'Her cihazın akımı I = P / V; aynı hattaki akımlar toplanır.',
          solution: [
            `Saç kurutma: ${K6.P1} / ${K6.V} ≈ ${fmt(K6.I1, 2)} A.`,
            `Ütü: ${K6.P2} / ${K6.V} ≈ ${fmt(K6.I2, 2)} A.`,
            `Toplam: ≈ ${fmt(K6.I, 2)} A > ${K6.F} A.`,
            'Sigorta (kısa bir gecikmeyle) atar. Biri başka bir hatta takılmalıdır.',
          ],
          answer: `Toplam ≈ ${fmt(K6.I, 1)} A; ${K6.F} A’i aştığı için sigorta atar.`,
          verify: [[K6.I, (K6.P1 + K6.P2) / K6.V, 0.001]],
        },
        {
          kind: 'tasarim',
          diff: 2,
          q: 'Bir cihaz normal çalışırken 3,5 A çekiyor; kablosu güvenle en fazla 10 A taşıyabiliyor. Elinde 2 A, 5 A, 15 A ve 20 A’lik sigortalar var. Hangisini seçersin? Diğerlerini neden seçmediğini gerekçelendir.',
          solution: [
            'Kural: sigorta normal akımın biraz üstünde, kablonun taşıyabileceği akımın altında olmalı. Yani 3,5 A < I_sigorta < 10 A.',
            '**2 A:** normal çalışma akımının altında; cihaz her açıldığında atar.',
            '**15 A ve 20 A:** kablonun 10 A sınırının üstünde; arıza akımı 10–15 A arasında kalırsa kablo ısınıp yanarken sigorta atmaz.',
            '**5 A:** normal akıma pay bırakır (3,5 A’in ~1,4 katı) ve kabloyu korur. Seçim budur.',
          ],
          answer: '5 A: normal akımın üstünde, kablonun sınırının altında tek seçenek.',
        },
        {
          kind: 'yorum',
          diff: 2,
          q: 'Bir el fenerinde ampul yanmıyor. Voltmetreyi açık konumdaki anahtarın iki ucuna bağlayınca 9 V, ampulün iki ucuna bağlayınca 0 V okuyorsun. Bu ölçümleri yorumla.',
          solution: [
            'Anahtar açıkken devre açık devredir; akım sıfırdır.',
            'Akım sıfır olduğu için ampulde gerilim düşmez: ampulün iki ucu aynı potansiyeldedir, 0 V okunur.',
            'Kaynağın bütün gerilimi kopukluğun, yani açık anahtarın uçlarında görünür: 9 V. Bu, pilin dolu olduğunu ve kopukluğun anahtarda olduğunu gösterir.',
            'Sonuç: arıza yok, anahtar açık. Anahtar kapatıldığı hâlde aynı ölçüm görülseydi anahtar bozuk (kontak yapmıyor) olurdu.',
          ],
          answer: 'Devre anahtarda açık: akım yok, gerilimin tamamı açık anahtarda, ampulde 0 V.',
        },
        {
          kind: 'yorum',
          diff: 3,
          q: '“Kısa devrede akım en kolay yolu seçtiği için ampul söner” sözü neden ancak yarı doğrudur? Akımın paralel yollar arasında nasıl bölündüğünü kullanarak daha doğru bir açıklama yaz.',
          solution: [
            'Akım tek bir yolu “seçmez”; birden fazla yol varsa hepsine bölünür. Direnci küçük yola büyük, direnci büyük yola küçük pay düşer.',
            'S2 ampule paralel ve neredeyse 0 Ω olduğu için ampulün iki ucunu aynı noktaya bağlar. Aynı noktadaki iki uç arasında gerilim olmaz.',
            'Gerilim yoksa ampulden geçen akım da (pratikte) sıfırdır: ampul, yolu kapandığı için değil, **uçları arasında gerilim kalmadığı için** söner.',
            'Değerlendirme: bölünme fikri, ampulün geriliminin sıfıra inmesi, toplam akımın yalnızca iç dirençlerle sınırlanması.',
          ],
          answer: 'Akım yollara bölünür; kısa devre ampulün gerilimini sıfıra indirdiği için ampulden akım geçmez.',
        },
        {
          kind: 'hesap',
          diff: 3,
          q: `Bir uzatma kablosunun direnci ${fmt(K10.Rc, 2)} Ω. Normalde ${K10.I1} A, bir kısa devrede ${K10.I2} A taşıyor. Her iki durumda kablonun üzerindeki gerilimi ve kabloda ısıya dönen gücü (P = V · I) bul. Akım ${K10.I2 / K10.I1} katına çıkınca ısı kaç katına çıktı?`,
          given: [`R_kablo = ${fmt(K10.Rc, 2)} Ω`, `I₁ = ${K10.I1} A`, `I₂ = ${K10.I2} A`],
          hint: 'Kablonun uçlarındaki gerilim V = I · R_kablo.',
          solution: [
            `Normal: V₁ = ${K10.I1} × ${fmt(K10.Rc, 2)} = ${fmt(K10.V1, 1)} V; P₁ = ${fmt(K10.V1, 1)} × ${K10.I1} = ${fmt(K10.P1, 1)} W.`,
            `Kısa devre: V₂ = ${K10.I2} × ${fmt(K10.Rc, 2)} = ${fmt(K10.V2, 1)} V; P₂ = ${fmt(K10.V2, 1)} × ${K10.I2} = ${fmt(K10.P2, 0)} W.`,
            `Oran: ${fmt(K10.P2, 0)} / ${fmt(K10.P1, 1)} = ${fmt(K10.P2 / K10.P1, 0)}. Akım ${K10.I2 / K10.I1} kat artınca hem gerilim hem akım ${K10.I2 / K10.I1} kat arttığı için ısı ${K10.I2 / K10.I1}² = ${(K10.I2 / K10.I1) ** 2} katına çıkar.`,
            'Bu yüzden kısa devrede kablo hızla ısınır; sigorta bu ısı yalıtımı eritmeden devreyi açmalıdır.',
          ],
          answer: `${fmt(K10.P1, 1)} W → ${fmt(K10.P2, 0)} W; ${fmt(K10.P2 / K10.P1, 0)} kat`,
          verify: [
            [K10.P2 / K10.P1, (K10.I2 / K10.I1) ** 2, 0.001],
            [K10.P2, 80, 0.001],
          ],
        },
        {
          kind: 'kavram',
          diff: 3,
          q: 'Kaçak akım rölesi ile sigorta arasındaki farkı açıkla. Neden evlerde ikisi birlikte kullanılır?',
          solution: [
            '**Sigorta** hattan geçen toplam akıma bakar; akım değerini (ör. 16 A) aşınca açar. Amacı aşırı yük ve kısa devrede kabloları ve cihazları ısınmaktan korumaktır.',
            '**Kaçak akım rölesi** hatta giden ve dönen akımı karşılaştırır. Normalde ikisi eşittir; fark ~30 mA’i aşarsa akım başka bir yoldan (ör. bir insanın üzerinden toprağa) kaçıyor demektir ve röle devreyi keser.',
            'Bir insanın üzerinden geçen 30–50 mA kalp için tehlikelidir ama sigortanın 16 A’lik değerine göre çok küçüktür; sigorta bunu fark etmez.',
            'Bu yüzden ikisi birlikte kullanılır: sigorta tesisatı, kaçak akım rölesi insanı korur.',
          ],
          answer: 'Sigorta toplam akım çok büyüyünce, kaçak akım rölesi giden-dönen farkı ~30 mA’i aşınca açar; biri kabloyu, öbürü insanı korur.',
        },
      ],
    },

    // ================================================================== 1.3
    {
      id: 'l1-multimetre',
      intro: [
        { h: 'Konu özeti: multimetreyle ölçmek' },
        { p: 'Multimetre tek alette voltmetre, ampermetre ve ohmmetreyi birleştirir. Siyah prob her zaman **COM (−)** jakına takılır; kırmızı prob gerilim, direnç ve küçük akımlar için **V/Ω/mA** jakında durur, büyük akımlar için ayrı **10A** jakına alınır. Ölçmeden önce doğru kademe seçilir.' },
        {
          table: {
            head: ['Kademe', 'Ne ölçer', 'Nasıl bağlanır'],
            rows: [
              ['V ⎓', 'DC gerilim', 'Ölçülen parçanın iki ucuna **paralel**'],
              ['V ∿', 'AC gerilim (RMS)', 'Paralel'],
              ['A', 'Akım', 'Devre açılıp araya **seri**'],
              ['Ω', 'Direnç', 'Parça **enerjisizken** uçlarına'],
              ['🔊', 'Süreklilik', 'Enerjisiz kablonun iki ucuna'],
            ],
          },
        },
        { p: '**Voltmetre** iki nokta arasındaki farkı ölçtüğü için iki noktaya da dokunur; iç direnci çok büyüktür (tipik 10 MΩ), devreden neredeyse akım çekmez. **Ampermetre** içinden geçen akımı sayar; akım onun içinden geçmek zorunda olduğu için devre açılıp araya konur. İç direnci çok küçüktür (~0,1 Ω), akımı neredeyse değiştirmez.' },
        { p: '**Ohmmetre** parçaya kendisi küçük, bilinen bir akım verir (ör. 1 mA) ve oluşan gerilimi ölçer; direnci bu ikisinin oranından hesaplar. Devrede başka bir kaynak ya da paralel yol varsa sonuç bozulur; bu yüzden parça enerjisiz olmalı, mümkünse bir ucu devreden ayrılmalıdır.' },
        { formula: 'R = V / I', where: 'R: direnç (Ω) · V: parçanın uçlarında oluşan gerilim (V) · I: ohmmetrenin verdiği akım (A)' },
        { steps: ['Ne ölçeceğim? Kademeyi seç.', 'Nereye bağlayacağım? Gerilim: iki uca; akım: devreyi açıp araya; direnç: enerjiyi kesip uçlara.', 'Kırmızı prob doğru jakta mı?', 'Bitti mi? Kademeyi V’ye geri al.'] },
        { fig: FIG_13, caption: 'Dersin devresi: 9 V pile seri R1 = 1 kΩ ve R2 = 2,2 kΩ. Seri devrede akım her noktada aynıdır.' },
        { box: 'mistake', text: 'Multimetre **A** kademesindeyken pilin uçlarına dokunmak kısa devredir: ampermetrenin direnci neredeyse sıfır olduğu için çok büyük akım akar, aletin sigortası (VΩmA jakında tipik 400 mA) atar. Ölçümden sonra kademeyi A’da unutmak da aynı kazaya yol açar.' },
        { box: 'tip', text: 'Kırmızı probu + tarafa koyarsan değer pozitif çıkar; ters koyarsan eksi işaretli okursun. Bu bir arıza değildir, yön bilgisidir. Bilinmeyen gerilimi (aralık seçmeli aletlerde) en yüksek aralıktan başlayarak ölç.' },
        { recap: ['Gerilim paralel, akım seri, direnç enerjisiz ölçülür.', 'Voltmetre iç direnci çok büyük, ampermetreninki çok küçük: ikisi de devreyi az bozar.', 'Ohmmetre: R = V / I.', 'A kademesi kaynağa doğrudan bağlanmaz.'] },
      ],
      questions: [
        {
          kind: 'kavram',
          diff: 1,
          q: 'Voltmetre neden ölçülen parçaya paralel, ampermetre neden seri bağlanır? İç dirençlerinin büyüklüğü bu bağlantıyla nasıl ilişkilidir?',
          solution: [
            'Gerilim iki nokta arasındaki farktır; voltmetre bu iki noktaya birden dokunmalıdır, yani parçaya paralel bağlanır. Paralel bağlı bir alet devreden akım çekmemelidir; bu yüzden voltmetrenin iç direnci çok büyüktür (≈ 10 MΩ).',
            'Akım bir yoldan geçen yük akışıdır; ampermetre bunu sayabilmek için yolun içinde olmalı, yani seri bağlanır. Seri bir alet akımı azaltmamalıdır; bu yüzden ampermetrenin iç direnci çok küçüktür (≈ 0,1 Ω).',
            'İki durumda da amaç aynıdır: ölçüm aleti ölçtüğü büyüklüğü değiştirmemeli.',
          ],
          answer: 'Voltmetre iki nokta arasını ölçer (paralel, R çok büyük); ampermetre yoldaki akımı sayar (seri, R çok küçük).',
        },
        {
          kind: 'kavram',
          diff: 1,
          q: 'Direnç ölçerken devrenin neden enerjisiz olması gerekir? Ölçülen parçanın bir ucunu devreden ayırmak neden önerilir?',
          solution: [
            'Ohmmetre kendi küçük akımını verip oluşan gerilimden R = V / I hesaplar. Devrede bir pil açıksa o da parçanın uçlarına gerilim ekler ve hesap tamamen bozulur; gerçek aletler de zarar görebilir.',
            'Parça devredeyken yanındaki başka dirençler ona paralel yollar oluşturur; ohmmetrenin akımı bu yollara da bölünür ve okunan değer gerçek değerden küçük çıkar.',
            'Bu yüzden enerji kesilir ve parçanın en az bir ucu devreden ayrılır.',
          ],
          answer: 'Başka kaynaklar hesabı bozar ve paralel yollar okumayı düşürür; enerji kesilir, bir uç ayrılır.',
        },
        {
          kind: 'hesap',
          diff: 1,
          q: `Bir ohmmetre ölçtüğü parçaya ${fmt(M3.I * 1000, 0)} mA veriyor ve parçanın uçlarında ${fmt(M3.V, 1)} V oluşuyor. Ekranda kaç ohm yazar? Bu kaç kΩ’dur?`,
          given: [`I = ${fmt(M3.I * 1000, 0)} mA`, `V = ${fmt(M3.V, 1)} V`],
          solution: [`R = V / I.`, `I = ${fmt(M3.I * 1000, 0)} mA = ${fmt(M3.I, 3)} A.`, `R = ${fmt(M3.V, 1)} / ${fmt(M3.I, 3)} = ${fmt(M3.R, 0)} Ω = ${fmt(M3.R / 1000, 1)} kΩ.`],
          answer: `${fmt(M3.R, 0)} Ω = ${fmt(M3.R / 1000, 1)} kΩ`,
          verify: [[M3.R, 2200, 0.001]],
        },
        {
          kind: 'hesap',
          diff: 1,
          q: `Dersin devresinde ${M4.E} V’luk pile R1 = ${M4.R1 / 1000} kΩ ve R2 = ${fmt(M4.R2 / 1000, 1)} kΩ seri bağlı. R1 ile R2 arasına konan ampermetre kaç mA gösterir? Ampermetreyi pil ile R1 arasına taşırsan okuma değişir mi?`,
          given: [`E = ${M4.E} V`, `R1 = ${M4.R1} Ω`, `R2 = ${M4.R2} Ω`],
          hint: 'Seri dirençlerin toplamı akımı belirler; I = V / R (Seviye 2’de ayrıntılı).',
          solution: [
            `Toplam direnç: ${M4.R1} + ${M4.R2} = ${M4.R1 + M4.R2} Ω.`,
            `I = ${M4.E} / ${M4.R1 + M4.R2} ≈ ${fmt(M4.I * 1000, 2)} mA.`,
            'Tek yollu devrede akım her noktada aynıdır; ampermetrenin yeri okumayı değiştirmez.',
          ],
          answer: `≈ ${fmt(M4.I * 1000, 2)} mA; yeri değişince okuma aynı kalır.`,
          verify: [[M4.I * 1000, 2.8125, 0.001]],
        },
        {
          kind: 'hesap',
          diff: 2,
          q: `Aynı devrede voltmetreyi önce R1’in, sonra R2’nin uçlarına bağlıyorsun. Hangi değerleri okursun? İkisinin toplamı neye eşittir?`,
          given: [`I ≈ ${fmt(M4.I * 1000, 4)} mA`, `R1 = ${M4.R1} Ω`, `R2 = ${M4.R2} Ω`],
          solution: [
            `Bir direncin gerilimi V = I · R.`,
            `V1 = ${fmt(M4.I, 7)} A × ${M4.R1} Ω ≈ ${fmt(M4.V1, 2)} V.`,
            `V2 = ${fmt(M4.I, 7)} A × ${M4.R2} Ω ≈ ${fmt(M4.V2, 2)} V.`,
            `Toplam: ${fmt(M4.V1, 2)} + ${fmt(M4.V2, 2)} = ${fmt(M4.V1 + M4.V2, 2)} V = pil gerilimi. Büyük direnç gerilimin büyük payını alır (Kirchhoff gerilim yasası, Seviye 2).`,
          ],
          answer: `V1 ≈ ${fmt(M4.V1, 2)} V, V2 ≈ ${fmt(M4.V2, 2)} V; toplam ${fmt(M4.V1 + M4.V2, 0)} V`,
          verify: [
            [M4.V2, (9 * 2200) / 3200, 0.001],
            [M4.V1 + M4.V2, 9, 0.001],
          ],
        },
        {
          kind: 'hesap',
          diff: 2,
          q: `İç direnci ${M6.R / 1e6} MΩ olan bir voltmetre ${M6.V} V’luk bir akünün uçlarına bağlanıyor. Voltmetreden kaç mikroamper geçer? Bu akım ölçümü bozar mı?`,
          given: [`V = ${M6.V} V`, `R_iç = ${M6.R / 1e6} MΩ`],
          solution: [`I = V / R = ${M6.V} / 10 000 000 = ${sci(M6.I, 1)} A.`, `1 µA = 10⁻⁶ A olduğundan ${fmt(M6.I * 1e6, 1)} µA.`, 'Bu, akünün verebileceği akımın yanında yok denecek kadar küçüktür; voltmetre ölçtüğü gerilimi pratikte değiştirmez.'],
          answer: `${fmt(M6.I * 1e6, 1)} µA; ölçümü bozmaz.`,
          verify: [[M6.I * 1e6, 1.2, 0.001]],
        },
        {
          kind: 'hesap',
          diff: 2,
          q: `${M7.V} V’luk ideal bir kaynağa ${M7.R} Ω’luk bir direnç bağlı. Araya iç direnci ${fmt(M7.RA, 1)} Ω olan bir ampermetre konuyor. Ampermetresiz ve ampermetreli akımları bul; ampermetre akımı yüzde kaç azaltır?`,
          given: [`V = ${M7.V} V`, `R = ${M7.R} Ω`, `R_A = ${fmt(M7.RA, 1)} Ω`],
          hint: 'Ampermetre seri bağlandığı için onun direnci de toplama eklenir.',
          solution: [
            `Ampermetresiz: I₀ = ${M7.V} / ${M7.R} = ${fmt(M7.I0 * 1000, 0)} mA.`,
            `Ampermetreli: I = ${M7.V} / (${M7.R} + ${fmt(M7.RA, 1)}) = ${M7.V} / ${fmt(M7.R + M7.RA, 1)} ≈ ${fmt(M7.I1 * 1000, 1)} mA.`,
            `Azalma: (${fmt(M7.I0 * 1000, 0)} − ${fmt(M7.I1 * 1000, 1)}) / ${fmt(M7.I0 * 1000, 0)} × 100 ≈ %${fmt(M7.err, 2)}.`,
            'Küçük dirençli devrelerde ampermetrenin etkisi büyür; 10 Ω’luk bir yükte bile hata yaklaşık %1’dir.',
          ],
          answer: `${fmt(M7.I0 * 1000, 0)} mA → ≈ ${fmt(M7.I1 * 1000, 1)} mA; ≈ %${fmt(M7.err, 1)} azalma`,
          verify: [[M7.err, (0.1 / 10.1) * 100, 0.001]],
        },
        {
          kind: 'hesap',
          diff: 3,
          q: `Kademesi A’da unutulmuş bir multimetre (iç direnç ${fmt(M8.RA, 1)} Ω) ${M8.E} V’luk bir kare pilin (iç direnç ${fmt(M8.r, 1)} Ω) uçlarına dokunduruluyor. Pil ideal olsaydı ve gerçek pilde akım ne olurdu? VΩmA jakının ${fmt(M8.fuse * 1000, 0)} mA’lik sigortası atar mı?`,
          given: [`E = ${M8.E} V`, `r = ${fmt(M8.r, 1)} Ω`, `R_A = ${fmt(M8.RA, 1)} Ω`, `Sigorta ${fmt(M8.fuse * 1000, 0)} mA`],
          solution: [
            `İdeal pil (r = 0): I = ${M8.E} / ${fmt(M8.RA, 1)} = ${fmt(M8.Iideal, 0)} A.`,
            `Gerçek pil: I = ${M8.E} / (${fmt(M8.r, 1)} + ${fmt(M8.RA, 1)}) = ${M8.E} / ${fmt(M8.r + M8.RA, 1)} ≈ ${fmt(M8.I, 2)} A.`,
            `${fmt(M8.I, 2)} A, ${fmt(M8.fuse, 1)} A’lik sigortanın yaklaşık ${fmt(M8.I / M8.fuse, 0)} katı: sigorta atar.`,
            'Bu bir kısa devredir: akımı yalnız pilin iç direnci ve aletin küçük direnci sınırlar.',
          ],
          answer: `İdeal ${fmt(M8.Iideal, 0)} A, gerçek ≈ ${fmt(M8.I, 2)} A; sigorta atar.`,
          verify: [[M8.I, 9 / 1.6, 0.001]],
        },
        {
          kind: 'yorum',
          diff: 2,
          q: 'Kırmızı probu pilin − ucuna, siyah probu + ucuna koyunca ekranda −9,0 V görüyorsun. Alet bozuk mu? Bu bilgiyi bir devrede nasıl kullanabilirsin?',
          solution: [
            'Alet bozuk değildir. Multimetre “kırmızı probun potansiyeli eksi siyah probun potansiyeli” farkını gösterir.',
            'Kırmızı − uçta (düşük), siyah + uçta (yüksek) olduğu için fark −9 V çıkar; büyüklük doğru, işaret ters.',
            'Kullanım: bilinmeyen bir devrede hangi noktanın daha yüksek potansiyelde olduğunu işaretten anlarsın; artı okuma kırmızı probun olduğu noktanın daha yüksek olduğunu gösterir. Akım ölçerken eksi işaret de akımın varsayılan yöne ters aktığını gösterir.',
          ],
          answer: 'Bozuk değil; problar ters. İşaret hangi noktanın daha yüksek potansiyelde olduğunu söyler.',
        },
        {
          kind: 'yorum',
          diff: 3,
          q: 'Bir öğrenci breadboard’daki devre çalışırken 10 kΩ’luk bir direnci yerinden sökmeden ohmmetreyle ölçüyor ve 6,8 kΩ okuyor. Direnç bozuk mu? Okumanın olası nedenlerini ve doğru ölçüm yöntemini açıkla.',
          solution: [
            'Bu okumadan direncin bozuk olduğu sonucu çıkarılamaz.',
            'Birinci neden: devre enerjili; pilin oluşturduğu gerilim ohmmetrenin kendi ölçüm gerilimine eklenir ya da ondan çıkar ve R = V / I hesabı anlamsızlaşır.',
            'İkinci neden: direnç devredeyken ona bağlı başka parçalar paralel yollar oluşturur; ohmmetrenin akımı bölünür ve okunan değer gerçek değerden **küçük** çıkar (paralel eşdeğer her koldan küçüktür, Seviye 2).',
            'Doğru yöntem: enerjiyi kes, direncin en az bir bacağını devreden çıkar, probları parmakla tutmadan ölç. 10 kΩ ±%5 için 9,5–10,5 kΩ arası bir okuma sağlam demektir.',
          ],
          answer: 'Enerjili devre ve paralel yollar okumayı bozar; enerjiyi kesip bir ucu ayırarak yeniden ölçmeli.',
        },
        {
          kind: 'tasarim',
          diff: 3,
          q: 'Pilli bir el feneri yanmıyor. Yalnız bir multimetren var. Arızayı bulmak için sırasıyla hangi ölçümleri, hangi kademede ve nasıl yaparsın? Bir ölçüm planı yaz ve her adımın sonucunu nasıl yorumlayacağını belirt.',
          solution: [
            '1) **Pil:** V ⎓ kademesinde pilin uçlarını ölç; mümkünse feneri açıkken (yük altında) de ölç. Boşta normal ama yükte çok düşük gerilim, iç direnci büyümüş yorgun pil demektir.',
            '2) **Ampul:** enerjiyi kes (pili çıkar), Ω ya da süreklilik kademesinde ampulün iki ucunu ölç. Sonsuz (OL) okuma kopuk flaman demektir.',
            '3) **Anahtar ve kablolar:** süreklilik kademesinde anahtar kapalıyken iki ucunu ölç; bip yoksa anahtar kontak yapmıyordur. Aynı şekilde yaylar ve bağlantı şeritleri.',
            '4) **Gerekirse akım:** her şey sağlam görünüyorsa pili tak, A kademesinde devreyi bir yerden açıp araya seri bağla; sıfır akım hâlâ bir kopukluk olduğunu gösterir.',
            'Değerlendirme: doğru kademeler (V paralel, Ω/süreklilik enerjisiz, A seri), güvenli sıra (önce gerilim, sonra enerjisiz ölçümler) ve her sonucun yorumu.',
          ],
          answer: 'Sıra: pil gerilimi (boşta/yükte) → enerjisiz ampul ve süreklilik → anahtar/kablo sürekliliği → gerekirse seri akım ölçümü.',
        },
        {
          kind: 'kavram',
          diff: 2,
          q: 'Süreklilik (🔊) kademesi ne işe yarar? Ölçümden sonra multimetreyi neden V kademesine geri almak gerekir?',
          solution: [
            'Süreklilik kademesi, iki nokta arasında çok küçük dirençli bir bağlantı olup olmadığını sesle bildirir: bip varsa yol sağlamdır (kablo kopuk değil, anahtar kontak yapıyor). Enerjisiz devrede kullanılır.',
            'Alet A kademesinde bırakılırsa bir sonraki ölçümde probları bir kaynağın uçlarına dokunduğunda neredeyse 0 Ω’luk bir yol oluşur: kısa devre, büyük akım, atan sigorta.',
            'V kademesi ise iç direnci çok büyük olduğu için yanlışlıkla nereye dokunulursa dokunulsun güvenlidir. Bu yüzden iş bitince kademe V’ye alınır.',
          ],
          answer: 'Süreklilik kopukluk arar (bip = bağlantı var); A kademesi unutulursa sonraki dokunuş kısa devre olur, V güvenlidir.',
        },
      ],
    },

    // ================================================================== 1.4
    {
      id: 'l1-direnc',
      intro: [
        { h: 'Konu özeti: direnç ve renk kodları' },
        { p: '**Direnç**, bir malzemenin akıma karşı gösterdiği zorluktur; sembolü R, birimi **ohm (Ω)**. Elektronlar ilerlerken atomlara çarpar; bu çarpışmalar akımı sınırlar ve enerjinin bir kısmını ısıya çevirir. Bir telin direnci malzemesine, uzunluğuna ve kesitine bağlıdır:' },
        { formula: 'R = ρ · L / A', where: 'ρ: özdirenç (Ω·m) · L: uzunluk (m) · A: kesit alanı (m²); 1 mm² = 10⁻⁶ m²' },
        { list: ['Tel **uzadıkça** direnç artar (yol uzar).', 'Tel **kalınlaştıkça** direnç azalır (yol genişler).', 'Bakırın özdirenci çok düşüktür (≈ 1,7 × 10⁻⁸ Ω·m): kablolar bakırdır.', 'Nikromun özdirenci yüksektir (≈ 1,1 × 10⁻⁶ Ω·m): ısıtıcı telleri nikromdur.'] },
        { p: 'Küçük dirençlerin değeri renk bantlarıyla gösterilir. 4 bantlı kodda **1. ve 2. bant** rakamları, **3. bant** çarpanı (kaç sıfır eklenecek), **4. bant** toleransı verir. Ayrık duran tolerans bandı (altın, gümüş) sağa alınır ve soldan okunur.' },
        {
          table: {
            head: ['Renk', 'Rakam', 'Çarpan', 'Tolerans'],
            rows: [
              ['Siyah', '0', '×1', '–'],
              ['Kahverengi', '1', '×10', '±%1'],
              ['Kırmızı', '2', '×100', '±%2'],
              ['Turuncu', '3', '×1 k', '–'],
              ['Sarı', '4', '×10 k', '–'],
              ['Yeşil', '5', '×100 k', '±%0,5'],
              ['Mavi', '6', '×1 M', '±%0,25'],
              ['Mor', '7', '×10 M', '±%0,1'],
              ['Gri', '8', '×100 M', '±%0,05'],
              ['Beyaz', '9', '×1000 M', '–'],
              ['Altın', '–', '×0,1', '±%5'],
              ['Gümüş', '–', '×0,01', '±%10'],
            ],
          },
        },
        { p: `**Tolerans**, gerçek değerin yazılı değerden en fazla ne kadar sapabileceğidir: ±%5’lik 1 kΩ, 950–1050 Ω arasında olabilir. Değerler standart dizilerden seçilir; **E12**: 10, 12, 15, 18, 22, 27, 33, 39, 47, 56, 68, 82 (ve 10’un katları). Her değer bir öncekinin yaklaşık ${fmt(E12_STEP)} katıdır.` },
        { p: 'Direnç üzerinde harcanan güç ısıya dönüşür; parçanın güvenle atabileceği ısı sınırına **anma gücü** denir (breadboard dirençleri genelde ¼ W). Güç P = V · I ile bulunur; anma gücü aşılırsa direnç ısınır, kararır ve yanar.' },
        { box: 'mistake', text: 'Bantları ters yönden okumak: altın ya da gümüş hiçbir zaman ilk bant değildir. Ölçerken direncin iki ucunu parmaklarla tutmak da hatadır: vücut paralel bir yol oluşturur ve özellikle yüksek değerlerde okuma düşük çıkar.' },
        { box: 'tip', text: 'Üçüncü bandı “kaç sıfır” diye oku: kahverengi bir sıfır, kırmızı iki, turuncu üç (kΩ’a geçiş), sarı dört. Sarı–mor–turuncu → 47 000 Ω = 47 kΩ.' },
        { recap: ['R = ρ·L/A: uzunlukla artar, kesitle azalır, malzemeye bağlıdır.', 'Renk kodu: rakam – rakam – çarpan – tolerans.', 'Tolerans gerçek değerin aralığını verir; değerler E12 gibi dizilerden seçilir.', 'P = V · I anma gücünü aşmamalıdır.'] },
      ],
      questions: [
        {
          kind: 'kavram',
          diff: 1,
          q: 'Bir telin direnci hangi üç etkene bağlıdır? Her birinin direnci nasıl etkilediğini nedeniyle açıkla.',
          solution: [
            '**Uzunluk (L):** uzun tel, yüklerin çarpışa çarpışa geçmesi gereken yolu uzatır; iki kat uzunluk iki kat direnç demektir.',
            '**Kesit alanı (A):** kalın tel yan yana akan “şerit” sayısını artırır; kesit iki katına çıkınca direnç yarıya iner.',
            '**Malzeme (ρ, özdirenç):** malzemenin kendi zorluk katsayısıdır; bakırda çok küçük, nikromda büyüktür.',
            'Hepsi R = ρ · L / A formülünde toplanır.',
          ],
          answer: 'Uzunlukla doğru, kesitle ters orantılı, malzemenin özdirencine bağlı: R = ρ·L/A.',
        },
        {
          kind: 'hesap',
          diff: 1,
          q: 'Bantları **turuncu – turuncu – kahverengi – altın** olan direncin değeri ve toleransı nedir?',
          hint: 'Üçüncü bant kaç sıfır ekleneceğini söyler.',
          solution: ['Turuncu = 3, turuncu = 3 → 33.', 'Kahverengi çarpan ×10 → 33 × 10 = 330 Ω.', 'Altın = ±%5.'],
          answer: `${D2} Ω ±%5`,
          verify: [[D2, 330, 0.001]],
        },
        {
          kind: 'hesap',
          diff: 1,
          q: 'Bantları **yeşil – mavi – sarı – gümüş** olan direncin değeri nedir? Gerçek değeri hangi aralıkta olabilir?',
          solution: [
            'Yeşil = 5, mavi = 6 → 56.',
            `Sarı çarpan ×10 000 → 56 × 10 000 = ${D3} Ω = ${fmt(D3 / 1000, 0)} kΩ.`,
            `Gümüş = ±%10: ${fmt(D3 / 1000, 0)} kΩ’un %10’u ${fmt(D3 / 10000, 0)} kΩ.`,
            `Aralık: ${fmt((D3 * 0.9) / 1000, 0)} kΩ ile ${fmt((D3 * 1.1) / 1000, 0)} kΩ.`,
          ],
          answer: `${fmt(D3 / 1000, 0)} kΩ ±%10 (${fmt((D3 * 0.9) / 1000, 0)}–${fmt((D3 * 1.1) / 1000, 0)} kΩ)`,
          verify: [
            [D3, 560000, 0.001],
            [D3 * 0.9, 504000, 0.001],
          ],
        },
        {
          kind: 'hesap',
          diff: 2,
          q: 'Bantları **mavi – gri – kırmızı – altın** olan bir direnç hangi değerdedir? Gerçek değeri en az ve en çok kaç ohm olabilir?',
          solution: [
            `Mavi = 6, gri = 8 → 68; kırmızı ×100 → ${D4} Ω = ${fmt(D4 / 1000, 1)} kΩ.`,
            `Altın ±%5: ${D4} × 0,05 = ${fmt(D4 * 0.05, 0)} Ω.`,
            `En az: ${D4} − ${fmt(D4 * 0.05, 0)} = ${fmt(D4 * 0.95, 0)} Ω; en çok: ${D4} + ${fmt(D4 * 0.05, 0)} = ${fmt(D4 * 1.05, 0)} Ω.`,
          ],
          answer: `${fmt(D4 / 1000, 1)} kΩ; ${fmt(D4 * 0.95, 0)}–${fmt(D4 * 1.05, 0)} Ω`,
          verify: [
            [D4 * 0.95, 6460, 0.001],
            [D4 * 1.05, 7140, 0.001],
          ],
        },
        {
          kind: 'hesap',
          diff: 2,
          q: `${D5.L} m uzunluğunda, ${fmt(D5.A * 1e6, 1)} mm² kesitli bakır bir telin direnci kaç ohmdur?`,
          given: ['ρ_bakır = 1,7 × 10⁻⁸ Ω·m', `L = ${D5.L} m`, `A = ${fmt(D5.A * 1e6, 1)} mm²`],
          hint: 'Kesiti m²’ye çevirmeyi unutma: 1 mm² = 10⁻⁶ m².',
          solution: [
            `A = ${fmt(D5.A * 1e6, 1)} mm² = ${fmt(D5.A * 1e6, 1)} × 10⁻⁶ m².`,
            `R = ρ · L / A = 1,7 × 10⁻⁸ × ${D5.L} / (${fmt(D5.A * 1e6, 1)} × 10⁻⁶).`,
            `Pay: 3,4 × 10⁻⁷ Ω·m²; bölüm ≈ ${fmt(D5.R, 3)} Ω.`,
            'Kablo direnci çok küçüktür; bu yüzden devre hesaplarında çoğu zaman ihmal edilir.',
          ],
          answer: `≈ ${fmt(D5.R, 3)} Ω`,
          verify: [[D5.R, 0.22667, 0.001]],
        },
        {
          kind: 'hesap',
          diff: 2,
          q: `Bir ısıtıcı için ${D6.R} Ω’luk tel gerekiyor. Kesiti ${fmt(D6.A * 1e6, 1)} mm² olan nikrom tel (ρ ≈ 1,1 × 10⁻⁶ Ω·m) kullanılırsa kaç metre tel gerekir?`,
          given: [`R = ${D6.R} Ω`, `A = ${fmt(D6.A * 1e6, 1)} mm²`, 'ρ ≈ 1,1 × 10⁻⁶ Ω·m'],
          solution: [`R = ρ·L/A ⇒ L = R · A / ρ.`, `A = ${fmt(D6.A * 1e6, 1)} × 10⁻⁶ m².`, `L = ${D6.R} × ${fmt(D6.A * 1e6, 1)} × 10⁻⁶ / (1,1 × 10⁻⁶) = ${fmt(D6.L, 1)} m.`],
          answer: `≈ ${fmt(D6.L, 0)} m`,
          verify: [[D6.L, (44 * 0.2) / 1.1, 0.001]],
        },
        {
          kind: 'hesap',
          diff: 3,
          q: `Bir direncin uçlarında ${D7.V} V var ve içinden ${fmt(D7.I * 1000, 0)} mA geçiyor. Direnç kaç watt harcar? ¼ W’lık bir direnç uygun mu?`,
          given: [`V = ${D7.V} V`, `I = ${fmt(D7.I * 1000, 0)} mA`, 'Anma gücü ¼ W'],
          solution: [
            `P = V · I = ${D7.V} V × ${fmt(D7.I, 2)} A = ${fmt(D7.P, 2)} W.`,
            `¼ W = 0,25 W < ${fmt(D7.P, 2)} W: anma gücü aşılır, direnç aşırı ısınır ve zamanla yanar.`,
            'Daha büyük anma güçlü direnç seçilmelidir. ½ W bile sınıra yakın kalır; 1 W rahat bir seçimdir (güvenlik payı 2.6’da).',
          ],
          answer: `${fmt(D7.P, 2)} W; ¼ W yetmez.`,
          verify: [[D7.P, 0.36, 0.001]],
        },
        {
          kind: 'hesap',
          diff: 3,
          q: `Hesabın ${D8.want} Ω çıktı ama E12 dizisinde bu değer yok. En yakın iki standart değer hangileridir, her biri hesaplanan değerden yüzde kaç sapar? E12’de ardışık iki değerin oranı neden yaklaşık ${fmt(E12_STEP, 2)}’dir?`,
          solution: [
            `E12 dizisinde 50’nin çevresi: … 39, ${D8.lo}, ${D8.hi}, 68 … → ${D8.lo} Ω ve ${D8.hi} Ω.`,
            `${D8.lo} Ω: (${D8.want} − ${D8.lo}) / ${D8.want} × 100 = %${fmt(D8.elo, 0)} küçük.`,
            `${D8.hi} Ω: (${D8.hi} − ${D8.want}) / ${D8.want} × 100 = %${fmt(D8.ehi, 0)} büyük. En yakın: ${D8.lo} Ω.`,
            `Dizi 12 adımda tam 10 kat arttığı için her adım 10’un 12. kökü kadardır: 10^(1/12) ≈ ${fmt(E12_STEP, 3)}. Böylece ±%10 toleranslı komşu değerlerin aralıkları neredeyse boşluksuz birleşir.`,
          ],
          answer: `${D8.lo} Ω (%${fmt(D8.elo, 0)}) ya da ${D8.hi} Ω (%${fmt(D8.ehi, 0)}); oran 10^(1/12) ≈ ${fmt(E12_STEP, 2)}`,
          verify: [
            [D8.elo, 6, 0.001],
            [E12_STEP ** 12, 10, 0.001],
          ],
        },
        {
          kind: 'kavram',
          diff: 2,
          q: 'Renk kodunu hangi uçtan okumaya başlarsın? Altın bantla başlayan bir okuma neden kesinlikle yanlıştır?',
          solution: [
            'Tolerans bandı (genellikle altın ya da gümüş) diğer bantlardan biraz ayrık durur. Direnci, bu bant sağda kalacak şekilde çevirir ve soldan okursun.',
            'Altın ve gümüşün rakam karşılığı yoktur; yalnız çarpan (×0,1, ×0,01) ya da tolerans olarak kullanılırlar. İlk bant bir rakam olmak zorunda olduğundan altınla başlayan okuma imkânsızdır: direnç ters tutuluyordur.',
          ],
          answer: 'Tolerans bandı sağa alınıp soldan okunur; altın/gümüş rakam olmadığı için ilk bant olamaz.',
        },
        {
          kind: 'yorum',
          diff: 2,
          q: `Üzerinde ${fmt(D10.R / 1000, 1)} kΩ ±%5 yazan bir direnci ölçünce ${fmt(D10.meas / 1000, 2)} kΩ okuyorsun. Arkadaşın “direnç bozuk, 4,7 olmalıydı” diyor. Ölçümü yorumla.`,
          solution: [
            `Tolerans aralığını hesapla: ${D10.R} × 0,95 = ${fmt(D10.lo, 0)} Ω, ${D10.R} × 1,05 = ${fmt(D10.hi, 0)} Ω.`,
            `Ölçülen ${D10.meas} Ω bu aralıkta: direnç sağlamdır.`,
            `Sapma: (${D10.R} − ${D10.meas}) / ${D10.R} ≈ %${fmt(((D10.R - D10.meas) / D10.R) * 100, 1)}; %5’in altında.`,
            'Üretimde hiçbir direnç tam yazılı değerde çıkmaz; tolerans tam olarak bu sapmanın sınırını verir.',
          ],
          answer: `Sağlam: ${fmt(D10.lo, 0)}–${fmt(D10.hi, 0)} Ω aralığında.`,
          verify: [[D10.lo, 4465, 0.001]],
        },
        {
          kind: 'yorum',
          diff: 3,
          q: 'Bir öğrenci 1 MΩ’luk bir direnci iki ucundan parmaklarıyla tutarak ölçüyor ve yaklaşık 600 kΩ okuyor; 100 Ω’luk bir direnci aynı şekilde ölçünce ise 100 Ω okuyor. Bu iki sonucu açıkla.',
          solution: [
            'Parmaklar direncin iki ucuna dokunduğunda vücut dirence **paralel** ikinci bir yol oluşturur. Ohmmetrenin akımı iki yola bölünür, alet daha fazla akım görür ve daha küçük direnç gösterir.',
            'Vücudun parmaktan parmağa direnci, cildin durumuna göre yaklaşık yüzlerce kΩ ile birkaç MΩ arasındadır. 1 MΩ’luk dirençle aynı mertebede olduğu için okumayı belirgin düşürür.',
            '100 Ω’luk direnç vücut direncinden binlerce kat küçüktür; akımın neredeyse tamamı dirençten geçer ve vücudun etkisi fark edilmez.',
            'Ders: yüksek değerli dirençleri ölçerken parmakla tutma; probları timsah ağızlı uçlarla bağla.',
          ],
          answer: 'Vücut paralel bir yol oluşturur; yüksek dirençte etkisi büyük, küçük dirençte ihmal edilebilir.',
        },
        {
          kind: 'tasarim',
          diff: 3,
          q: 'Bir yandan elektrikli bir ısıtıcının ısıtma telini, bir yandan da ona akım taşıyan kabloyu tasarlıyorsun. Her biri için bakır mı nikrom mu seçersin; ince mi kalın mı, uzun mu kısa mı olmalı? R = ρ·L/A’yı kullanarak gerekçelendir.',
          solution: [
            '**Kablo:** amacı akımı az kayıpla taşımaktır; direnci küçük olmalıdır. Düşük özdirençli bakır, olabildiğince kısa ve akıma uygun kalınlıkta seçilir (A büyük → R küçük). Böylece kablo ısınmaz.',
            '**Isıtıcı teli:** amacı ısı üretmektir; belirli, görece büyük bir direnç istenir. Yüksek özdirençli nikrom kullanılır; istenen direnç uygun uzunluk ve ince kesitle elde edilir. Nikrom ayrıca yüksek sıcaklıkta oksitlenmeye dayanıklıdır.',
            'Aynı akım ikisinden de geçer; ısı direnci büyük olanda açığa çıkar. Bu yüzden ısıtıcı teli kızarırken kablo soğuk kalır.',
            'Değerlendirme: ρ, L ve A’nın her birinin yönünü doğru kullanmak; kablo için küçük R, ısıtıcı için büyük R hedefi.',
          ],
          answer: 'Kablo: bakır, kalın, kısa (küçük R). Isıtıcı: nikrom, ince, uygun uzunlukta (büyük R).',
        },
      ],
    },

    // ================================================================== 1.5
    {
      id: 'l1-pil',
      intro: [
        { h: 'Konu özeti: piller, kapasite ve iç direnç' },
        { p: 'Pil, iki farklı elektrot ve aralarındaki elektrolitten oluşur; kimyasal tepkime uçlar arasında gerilim yaratır. Alkalin AA hücre ~1,5 V, Li-ion hücre ~3,7 V üretir. Pilin ne kadar dayanacağını **kapasite** söyler (birimi **mAh**); taşıdığı enerji gerilim ile kapasitenin çarpımıdır.' },
        { formula: 'W = V · Q     ·     t ≈ kapasite / akım', where: 'W: enerji (Wh) · V: gerilim (V) · Q: kapasite (Ah) · 1 Wh = 3600 J. Örn. 2500 mAh / 250 mA ≈ 10 saat (ideal).' },
        {
          table: {
            head: ['Bağlantı', 'Gerilim', 'Kapasite', 'İç direnç'],
            rows: [
              ['**Seri** (+ → −)', 'Toplanır', 'Aynı kalır', 'Toplanır'],
              ['**Paralel** (+ ile +, − ile −)', 'Aynı kalır', 'Toplanır', 'Azalır (iki eş pil: yarıya)'],
            ],
          },
        },
        { p: 'Gerçek bir pil, ideal bir gerilim kaynağı **E** ile ona seri küçük bir **iç dirençten r** oluşur. Yük akım çektikçe iç dirençte I·r kadar gerilim kaybolur ve uç gerilimi düşer. Akım hem yükten hem iç dirençten geçtiği için I = E / (R + r).' },
        { formula: 'V_uç = E − I · r     ·     I = E / (R + r)', where: 'E: boştaki gerilim · I: çekilen akım · r: iç direnç · R: yük direnci' },
        {
          table: {
            head: ['Pil (tipik)', 'Gerilim', 'İç direnç', 'Kapasite'],
            rows: [
              ['AA alkalin', '1,5 V', '≈ 0,15 Ω', '≈ 2500 mAh'],
              ['9 V kare pil', '9 V', '≈ 1,5 Ω', '≈ 500 mAh'],
              ['Li-ion 18650', '3,7 V', '≈ 0,08 Ω', '≈ 3000 mAh'],
            ],
          },
        },
        { box: 'mistake', text: 'Yeni ile eski ya da farklı tip pilleri birlikte kullanmak: seride zayıf pil önce biter ve zorlanır, paralelde dolu pil boş olanı şarj etmeye çalışır. Boştaki gerilime bakıp “pil dolu” demek de yanıltıcıdır; yorgun pilin iç direnci büyümüştür ve yük altında gerilimi çöker.' },
        { box: 'tip', text: 'Gerilimleri farklı pilleri mAh ile değil **Wh** ile karşılaştır: enerji hem kapasiteye hem gerilime bağlıdır. 9 V pillerin iç direnci büyük olduğundan motor gibi büyük akımlı yüklere uygun değildir.' },
        { recap: ['Seri: gerilim ve iç direnç toplanır, kapasite aynı.', 'Paralel: gerilim aynı, kapasite artar, iç direnç azalır.', 'V_uç = E − I·r; büyük akımda gerilim düşer.', 'Enerji W = V · Q (Wh).'] },
      ],
      questions: [
        {
          kind: 'kavram',
          diff: 1,
          q: 'İki aynı pili seri ve paralel bağlamak gerilimi, kapasiteyi ve iç direnci nasıl etkiler? Her birinin nedenini kısaca açıkla.',
          solution: [
            '**Seri:** her pil yüke bir “basamak” daha enerji ekler, gerilimler toplanır. Aynı akım iki pilin de içinden geçtiği için ikisi aynı hızla boşalır: kapasite (mAh) artmaz. Akım iki iç dirençten de geçer: iç dirençler toplanır.',
            '**Paralel:** iki pilin uçları aynı noktalara bağlı, gerilim aynı kalır. Yük akımı iki pil arasında paylaşılır: her biri yarı akım verir, toplam kapasite iki katına çıkar ve iç dirençteki kayıp yarıya iner (iç direnç yarıya).',
          ],
          answer: 'Seri: V ve r toplanır, kapasite aynı. Paralel: V aynı, kapasite iki kat, r yarıya.',
        },
        {
          kind: 'hesap',
          diff: 1,
          q: `Her biri ${fmt(AA.E, 1)} V, ${fmt(AA.r, 2)} Ω iç dirençli ve ${AA.C} mAh’lik ${B2.n} AA pil seri bağlanıyor. Toplam gerilim, toplam iç direnç ve kapasite nedir?`,
          given: [`E = ${fmt(AA.E, 1)} V`, `r = ${fmt(AA.r, 2)} Ω`, `C = ${AA.C} mAh`, `n = ${B2.n}`],
          solution: [`Gerilim: ${B2.n} × ${fmt(AA.E, 1)} = ${fmt(B2.E, 1)} V.`, `İç direnç: ${B2.n} × ${fmt(AA.r, 2)} = ${fmt(B2.r, 2)} Ω.`, `Kapasite seride değişmez: ${AA.C} mAh.`],
          answer: `${fmt(B2.E, 1)} V, ${fmt(B2.r, 2)} Ω, ${AA.C} mAh`,
          verify: [
            [B2.E, 4.5, 0.001],
            [B2.r, 0.45, 0.001],
          ],
        },
        {
          kind: 'hesap',
          diff: 1,
          q: `${B3.C} mAh’lik bir pil ${B3.I} mA çeken bir oyuncağı yaklaşık kaç saat çalıştırır (ideal durum)?`,
          given: [`C = ${B3.C} mAh`, `I = ${B3.I} mA`],
          solution: [`Süre ≈ kapasite / akım.`, `t = ${B3.C} mAh / ${B3.I} mA = ${fmt(B3.h, 0)} saat.`, 'Gerçekte büyük akımda ve soğukta kullanılabilir kapasite biraz azalır; süre bir miktar kısalır.'],
          answer: `≈ ${fmt(B3.h, 0)} saat`,
          verify: [[B3.h, 8, 0.001]],
        },
        {
          kind: 'hesap',
          diff: 2,
          q: `Bir Li-ion 18650 hücre ${fmt(B4.V, 1)} V ve ${B4.C * 1000} mAh. Taşıdığı enerji kaç Wh ve kaç joule’dür?`,
          given: [`V = ${fmt(B4.V, 1)} V`, `Q = ${B4.C * 1000} mAh`],
          solution: [`mAh → Ah: ${B4.C * 1000} mAh = ${B4.C} Ah.`, `W = V · Q = ${fmt(B4.V, 1)} × ${B4.C} = ${fmt(B4.Wh, 1)} Wh.`, `1 Wh = 3600 J → ${fmt(B4.Wh, 1)} × 3600 = ${fmt(B4.J, 0)} J.`],
          answer: `${fmt(B4.Wh, 1)} Wh = ${fmt(B4.J, 0)} J`,
          verify: [
            [B4.Wh, 11.1, 0.001],
            [B4.J, 3.7 * 3 * 3600, 0.001],
          ],
        },
        {
          kind: 'hesap',
          diff: 2,
          q: `Dersin deneyinde iki AA pil seri (E = ${B5.E} V, r = ${fmt(B5.r, 1)} Ω) ${B5.R} Ω’luk bir ampulü besliyor. Akım ve ampulün gerilimi nedir? İç dirençte kaç volt kaybolur?`,
          given: [`E = ${B5.E} V`, `r = ${fmt(B5.r, 1)} Ω`, `R = ${B5.R} Ω`],
          solution: [
            `I = E / (R + r) = ${B5.E} / ${fmt(B5.R + B5.r, 1)} ≈ ${fmt(B5.I, 3)} A.`,
            `Ampulün gerilimi: V = I · R ≈ ${fmt(B5.I, 3)} × ${B5.R} ≈ ${fmt(B5.V, 2)} V.`,
            `Kayıp: I · r ≈ ${fmt(B5.I, 3)} × ${fmt(B5.r, 1)} ≈ ${fmt(B5.E - B5.V, 3)} V. Ölçtüğün değerin 3 V’tan biraz düşük çıkmasının nedeni budur.`,
          ],
          answer: `I ≈ ${fmt(B5.I, 3)} A, V ≈ ${fmt(B5.V, 2)} V, kayıp ≈ ${fmt(B5.E - B5.V, 2)} V`,
          verify: [[B5.V, B5.E - B5.I * B5.r, 0.001]],
        },
        {
          kind: 'hesap',
          diff: 2,
          q: `Aynı pil grubu (E = ${B6.E} V, r = ${fmt(B6.r, 1)} Ω) bu kez ${B6.R} Ω’luk bir yüke bağlanıyor. Uç gerilimi kaç volt olur? Gerilimin yüzde kaçı pilin içinde kaybolur?`,
          given: [`E = ${B6.E} V`, `r = ${fmt(B6.r, 1)} Ω`, `R = ${B6.R} Ω`],
          solution: [
            `I = ${B6.E} / (${B6.R} + ${fmt(B6.r, 1)}) = ${B6.E} / ${fmt(B6.R + B6.r, 1)} ≈ ${fmt(B6.I, 3)} A.`,
            `V_uç = E − I·r = ${B6.E} − ${fmt(B6.I, 3)} × ${fmt(B6.r, 1)} ≈ ${fmt(B6.V, 2)} V.`,
            `Kayıp: ${fmt(B6.E - B6.V, 2)} V, yani %${fmt(((B6.E - B6.V) / B6.E) * 100, 0)}. Yük küçüldükçe (akım büyüdükçe) iç dirençteki kayıp artar.`,
          ],
          answer: `≈ ${fmt(B6.V, 2)} V; ≈ %${fmt(((B6.E - B6.V) / B6.E) * 100, 0)} kayıp`,
          verify: [[B6.V, (B6.E * B6.R) / (B6.R + B6.r), 0.001]],
        },
        {
          kind: 'hesap',
          diff: 3,
          q: `Bir 9 V pilin boştaki gerilimi ${fmt(B7.E, 2)} V. Uçlarına ${B7.R} Ω’luk bir direnç bağlayınca gerilim ${fmt(B7.V, 2)} V’a düşüyor. Pilin iç direnci kaç ohmdur?`,
          given: [`E = ${fmt(B7.E, 2)} V (boşta)`, `V_uç = ${fmt(B7.V, 2)} V`, `R = ${B7.R} Ω`],
          hint: 'Önce yükten geçen akımı bul; kaybolan gerilim iç dirençte düşmüştür.',
          solution: [
            'Boştaki voltmetre neredeyse akım çekmediği için okuduğu değer E’dir.',
            `Yük akımı: I = V_uç / R = ${fmt(B7.V, 2)} / ${B7.R} ≈ ${fmt(B7.I, 4)} A.`,
            `Kayıp: E − V_uç = ${fmt(B7.E - B7.V, 2)} V.`,
            `r = (E − V_uç) / I = ${fmt(B7.E - B7.V, 2)} / ${fmt(B7.I, 4)} ≈ ${fmt(B7.r, 2)} Ω.`,
          ],
          answer: `r ≈ ${fmt(B7.r, 2)} Ω`,
          verify: [[B7.r, B7.R * (B7.E / B7.V - 1), 0.001]],
        },
        {
          kind: 'hesap',
          diff: 3,
          q: `Bir motor ${B8.I} A çekiyor. Onu (a) bir 9 V kare pille (r ≈ ${fmt(B8.r9, 1)} Ω), (b) ${B8.n} AA pilin seri bağlanmasıyla (her biri ${fmt(AA.E, 1)} V, ${fmt(AA.r, 2)} Ω) besliyorsun. ${B8.I} A çekilirken iki durumda uç gerilimi ne olur? Hangisi bu yük için uygundur?`,
          given: [`I = ${B8.I} A`, `9 V pil: r = ${fmt(B8.r9, 1)} Ω`, `${B8.n} × AA: ${fmt(AA.E, 1)} V, ${fmt(AA.r, 2)} Ω`],
          solution: [
            `(a) V = 9 − ${B8.I} × ${fmt(B8.r9, 1)} = ${fmt(B8.V9, 1)} V: gerilimin üçte biri pilin içinde kaybolur.`,
            `(b) Seri: E = ${B8.n} × ${fmt(AA.E, 1)} = ${fmt(B8.Eaa, 0)} V, r = ${B8.n} × ${fmt(AA.r, 2)} = ${fmt(B8.raa, 1)} Ω. V = ${fmt(B8.Eaa, 0)} − ${B8.I} × ${fmt(B8.raa, 1)} = ${fmt(B8.Vaa, 1)} V.`,
            `AA grubu aynı boştaki gerilimde çok daha az kayıp verir (${fmt(B8.Vaa, 1)} V > ${fmt(B8.V9, 1)} V); ayrıca kapasitesi (≈ 2500 mAh) 9 V pilinkinin (≈ 500 mAh) beş katıdır.`,
            'Gerçek bir 9 V pil bu kadar akımda iç ısınma ve kimyasal sınırlar yüzünden çok daha kötü davranır; bu hesap iyimser bir modeldir.',
          ],
          answer: `(a) ≈ ${fmt(B8.V9, 1)} V · (b) ≈ ${fmt(B8.Vaa, 1)} V; AA grubu uygundur.`,
          verify: [
            [B8.V9, 6, 0.001],
            [B8.Vaa, 7.2, 0.001],
          ],
        },
        {
          kind: 'hesap',
          diff: 2,
          q: `İki AA pil (${fmt(AA.E, 1)} V, ${fmt(AA.r, 2)} Ω, ${AA.C} mAh) **paralel** bağlanıp ${B9.R} Ω’luk bir ampulü besliyor. Grubun iç direnci, kapasitesi, akım ve ideal çalışma süresi nedir?`,
          given: [`E = ${fmt(AA.E, 1)} V`, `r = ${fmt(AA.r, 2)} Ω (her biri)`, `C = ${AA.C} mAh (her biri)`, `R = ${B9.R} Ω`],
          solution: [
            `Paralel iki eş pil: E = ${fmt(AA.E, 1)} V, r = ${fmt(AA.r, 2)} / 2 = ${fmt(B9.r, 3)} Ω, C = ${B9.C} mAh.`,
            `I = ${fmt(AA.E, 1)} / (${B9.R} + ${fmt(B9.r, 3)}) ≈ ${fmt(B9.I * 1000, 1)} mA.`,
            `Süre ≈ ${B9.C} mAh / ${fmt(B9.I * 1000, 1)} mA ≈ ${fmt(B9.h, 1)} saat.`,
            'Tek pile göre gerilim aynı, süre yaklaşık iki katı.',
          ],
          answer: `r = ${fmt(B9.r, 3)} Ω, ${B9.C} mAh, I ≈ ${fmt(B9.I * 1000, 0)} mA, ≈ ${fmt(B9.h, 0)} saat`,
          verify: [[B9.h, (B9.C / 1000) * ((B9.R + B9.r) / AA.E), 0.001]],
        },
        {
          kind: 'yorum',
          diff: 2,
          q: 'Kumandadan çıkardığın bir AA pili voltmetreyle ölçüyorsun: 1,48 V. Ama pili bir el fenerine takıp yanarken ölçünce 0,9 V görüyorsun. Pil dolu mu? Ölçümleri yorumla.',
          solution: [
            'Boştaki ölçümde voltmetre neredeyse akım çekmez; I ≈ 0 olduğu için iç dirençte kayıp olmaz ve okunan değer E’ye eşittir. Yorgun bir pil bile boşta 1,5 V’a yakın görünebilir.',
            'Yük altında V = E − I·r. 0,9 V’a düşmesi, iç dirençte yaklaşık 0,58 V kaybolduğunu gösterir; normal bir AA’nın (r ≈ 0,15 Ω) fener akımında bu kadar kayıp olmaz.',
            'Pil boşaldıkça iç direnci büyür. Sonuç: pil yorgundur; asıl gösterge yük altındaki gerilimdir.',
          ],
          answer: 'Pil yorgun: iç direnci büyümüş, boşta normal görünüyor ama yük altında gerilimi çöküyor.',
        },
        {
          kind: 'kavram',
          diff: 2,
          q: 'Biri dolu biri yarı boş iki pili paralel bağlamak neden sakıncalıdır? Akımın hangi yönde akacağını açıklayarak yanıtla.',
          solution: [
            'Dolu pilin E’si boş olanınkinden biraz büyüktür. Paralel bağlanınca iki pilin uçları aynı noktalardadır; aradaki gerilim farkı iki iç direncin üzerinden bir akım sürer.',
            'Bu akım dolu pilden çıkıp boş pile **ters yönde** girer: dolu pil boş olanı “şarj etmeye” çalışır. Yük bağlı olmasa bile enerji ısıya harcanır.',
            'İç dirençler küçük olduğu için bu akım büyük olabilir; şarj edilmeye uygun olmayan pillerde ısınma, sızıntı, hatta şişme görülebilir. Bu yüzden paralel bağlanan piller aynı tip ve aynı dolulukta olmalıdır.',
          ],
          answer: 'Gerilim farkı dolu pilden boş pile ters bir akım sürer; enerji boşa ısıya gider, pil zarar görebilir.',
        },
        {
          kind: 'tasarim',
          diff: 3,
          q: `Bir cihaz yaklaşık 6 V ile ${B12.I} A çekiyor. Elinde AA piller (${fmt(AA.E, 1)} V, ${fmt(AA.r, 2)} Ω, ${AA.C} mAh) ve bir 9 V kare pil (≈ 1,5 Ω, ≈ 500 mAh) var. Hangi pil düzenini seçersin? Uç gerilimini ve çalışma süresini hesaplayarak gerekçelendir.`,
          solution: [
            `${B12.n} AA seri: E = ${fmt(B12.E, 0)} V, r = ${fmt(B12.r, 1)} Ω. ${B12.I} A’de V = ${fmt(B12.E, 0)} − ${B12.I} × ${fmt(B12.r, 1)} = ${fmt(B12.V, 1)} V; süre ≈ ${AA.C} mAh / ${B12.I * 1000} mA = ${fmt(B12.h, 1)} saat.`,
            `9 V pil: gerilimi cihaza fazla gelir ve düşürmek ayrıca devre ister; ${B12.I} A’de iç direnci ${fmt(B12.I * 1.5, 1)} V kaybettirir ve 500 mAh ile ancak ≈ ${fmt(0.5 / B12.I, 1)} saat dayanır.`,
            `Daha uzun süre gerekiyorsa iki adet ${B12.n}’lü AA grubunu paralel bağlamak (aynı tip ve dolulukta) kapasiteyi ${2 * AA.C} mAh’e çıkarır, iç direnci yarıya indirir.`,
            'Değerlendirme: gerilim uygunluğu, yük altındaki gerilim, kapasite/süre ve iç direnç gerekçesi.',
          ],
          answer: `${B12.n} AA seri: ≈ ${fmt(B12.V, 1)} V, ≈ ${fmt(B12.h, 1)} saat; 9 V pil uygun değil.`,
          verify: [
            [B12.V, 5.4, 0.001],
            [B12.h, 2.5, 0.001],
          ],
        },
        {
          kind: 'yorum',
          diff: 3,
          q: 'Bir arkadaşın “AA pil 2500 mAh, 9 V pil 500 mAh; o hâlde AA pil beş kat fazla enerji taşır” diyor. Bu karşılaştırmayı yorumla ve doğru karşılaştırmayı yap.',
          solution: [
            'mAh yalnız yük miktarını (kapasiteyi) söyler; enerji hem yük miktarına hem de her yükün taşıdığı enerjiye, yani gerilime bağlıdır: W = V · Q.',
            `AA: 1,5 V × 2,5 Ah = ${fmt(B13.aaWh, 2)} Wh.`,
            `9 V: 9 V × 0,5 Ah = ${fmt(B13.v9Wh, 1)} Wh.`,
            `Yani 9 V pil tek bir AA’dan biraz daha fazla enerji taşır (${fmt(B13.v9Wh / B13.aaWh, 1)} kat). Ama 9 V’u elde etmek için altı AA seri gerekir; altı AA ${fmt(6 * B13.aaWh, 1)} Wh taşır, yani 9 V pilin yaklaşık beş katı.`,
            'Sonuç: gerilimleri farklı piller Wh ile karşılaştırılır.',
          ],
          answer: `Yanlış karşılaştırma: AA ≈ ${fmt(B13.aaWh, 2)} Wh, 9 V ≈ ${fmt(B13.v9Wh, 1)} Wh. Wh ile karşılaştırılmalı.`,
          verify: [
            [B13.aaWh, 3.75, 0.001],
            [B13.v9Wh, 4.5, 0.001],
          ],
        },
      ],
    },
  ],
};
