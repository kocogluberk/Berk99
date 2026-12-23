// Seviye 1 konu anlatımı: ders açılınca yüklenir (başlangıç paketini küçük tutar).
// Ders iskeleti (adımlar, sınav, kurulum) l1.js içindedir.
import { plot, sketch, sym, ARROW_DEF, loopSketch } from './kit.js';

// ------------------------------------------------------------------ anlatım yardımcıları
const fmt = (v, d = 2) => v.toFixed(d).replace('.', ',');

const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';

/** Bilimsel gösterim: 6,24 × 10¹⁸ */
const sci = (v, d = 2) => {
  const e = Math.floor(Math.log10(Math.abs(v)));
  return `${fmt(v / 10 ** e, d)} × 10${String(e).replace('-', '⁻').replace(/\d/g, (c) => SUP[c])}`;
};

const E_PER_C = 1 / 1.602176634e-19;

 // 1 C’deki elektron sayısı
const WIRE_MOHM = 1;

/** Seri döngü şekli (kaynak solda, + üstte); akım oku üst kolda + → − yönünde. */
function loopFig(parts, src, arrow = '') {
  const top = 35;
  const bot = 140;
  const mid = (top + bot) / 2;
  let s = ARROW_DEF + sym.battery(40, mid, src);
  s += sym.wire([[40, mid - 25], [40, top], [70, top]]);
  let x = 70;
  for (const p of parts) {
    const cx = x + 40;
    const half = p.kind === 'lamp' || p.kind === 'meter' ? 12 : 25;
    s += sym.wire([[x, top], [cx - half, top]]);
    s += p.kind === 'meter' ? sym.meter(cx, top, p.letter, p.label) : sym[p.kind](cx, top, p.label);
    s += sym.wire([[cx + half, top], [x + 80, top]]);
    x += 80;
  }
  s += sym.wire([[x, top], [x + 10, top], [x + 10, bot], [40, bot], [40, mid + 25]]);
  if (arrow) s += sym.arrow(70, top + 30, 140, top + 30, arrow) + sym.arrow(x - 20, bot - 14, x - 90, bot - 14);
  return sketch(s, x + 30, 165);
}

// ------------------------------------------------------------------ 1.1 sayıları
const Q_EX = 3;

 // C
const T_EX = 15;

 // s
const I_EX = Q_EX / T_EX;

 // A
const I_LED = 0.02;

 // A
const T_LED = 3600;

 // s
const Q_LED = I_LED * T_LED;

 // C
const N_LED = Q_LED * E_PER_C;

const I_READ = 0.075;

 // A (ampermetre okuması, varsayım)
const T_READ = 60;

 // s
const Q_READ = I_READ * T_READ;

const Q_CHK = 1.2;

const T_CHK = 3;

const T11 = [
  { h: 'Neden önemli?' },
  { p: 'Telefon şarj aletinin üstünde “5 V, 2 A”, kalem pilin üstünde “1,5 V”, evdeki sigortanın üstünde “16 A” yazar. Bu sayılar bir cihazın neye ihtiyaç duyduğunu ve neye dayanabileceğini söyler. Bu derste hepsinin temelindeki üç kavramı öğreneceksin: **yük**, **akım** ve **gerilim**.' },
  { h: 'Her şey atomla başlar' },
  { p: 'Maddeyi oluşturan atomların merkezinde artı (+) yüklü **protonlar**, çevresinde eksi (−) yüklü **elektronlar** bulunur. Bakır gibi **iletken** metallerde en dıştaki elektronlar gevşek bağlıdır ve metal içinde serbestçe dolaşır. Plastik, cam ve kauçuk gibi **yalıtkanlarda** ise elektronlar sıkıca bağlıdır; bu yüzden kabloların içi bakır, dışı plastiktir.' },
  { p: 'Elektron fazlası olan cisim eksi, elektron eksiği olan artı yüklüdür; ikisi eşitse cisim **nötrdür**. Aynı işaretli yükler birbirini iter, zıt işaretliler çeker. Yük yoktan var olmaz, kaybolmaz; yalnızca yer değiştirir.' },
  { p: `Elektrik yükünün birimi **coulomb (C)**’dur. Bir elektronun yükü çok küçüktür: 1 coulomb ≈ ${sci(E_PER_C)} elektron. Coulomb’u, tek tek sayılamayacak kadar çok elektronu bir arada sayan bir “paket” gibi düşün: pirinci tane tane saymak yerine kilogramla tartmamız gibi.` },
  { h: 'Akım: yükün akışı' },
  { p: 'Bir iletkenin kesitinden saniyede geçen yük miktarına **elektrik akımı** denir. Sembolü **I**, birimi **amper (A)**’dır. 1 A, her saniye 1 coulomb yükün geçmesi demektir.' },
  { formula: 'I = Q / t', where: 'I: akım (A) · Q: geçen yük (C) · t: süre (s)' },
  { p: 'Akım bir “hız” ölçüsüdür, yükün kendisi değil: aynı yük kısa sürede geçerse akım büyük, uzun sürede geçerse küçüktür.' },
  { fig: plot({ series: [0.1, 0.2, 0.5].map((i) => ({ fn: (t) => i * t, label: `I = ${fmt(i, 1)} A` })), x0: 0, x1: 20, y0: 0, y1: 10, xlabel: 'Süre t (s)', ylabel: 'Geçen yük Q (C)' }), caption: 'Sabit akımda geçen yük zamanla düz bir çizgi gibi artar. Çizgi ne kadar dikse akım o kadar büyüktür: eğim = Q / t = I.' },
  { example: { title: 'Örnek 1: yük ve süreden akım', q: `Bir telin kesitinden ${T_EX} saniyede ${Q_EX} C yük geçiyor. Akım kaç amper, kaç miliamperdir?`, given: [`Q = ${Q_EX} C`, `t = ${T_EX} s`], steps: [`I = Q / t = ${Q_EX} C / ${T_EX} s = ${fmt(I_EX, 1)} A.`, `1 A = 1000 mA olduğundan ${fmt(I_EX, 1)} × 1000 = ${fmt(I_EX * 1000, 0)} mA.`], result: `Akım ${fmt(I_EX, 1)} A, yani ${fmt(I_EX * 1000, 0)} mA.`, verify: [I_EX, 0.2, 0.001] } },
  { p: 'Elektronikte çoğu zaman küçük akımlarla çalışırız: **1 mA (miliamper) = 0,001 A**. Bir LED ~20 mA, bir ampul yüzlerce mA, bir elektrikli ısıtıcı 10 A civarı akım çeker.' },
  {
    table: {
      head: ['Ön ek', 'Sembol', 'Çarpan', 'Örnek'],
      rows: [
        ['mikro', 'µ', '10⁻⁶ (milyonda bir)', 'Kol saati: birkaç µA'],
        ['mili', 'm', '10⁻³ (binde bir)', '20 mA = 0,02 A'],
        ['yok', '–', '1', '1,5 V, 2 A'],
        ['kilo', 'k', '10³ (bin)', '1 kΩ = 1000 Ω'],
        ['mega', 'M', '10⁶ (milyon)', '10 MΩ = 10⁷ Ω'],
      ],
    },
  },
  { box: 'tip', title: 'Birim çevirme kısayolu', text: 'A’dan mA’e geçerken virgülü üç basamak sağa kaydır (0,4 A = 400 mA); mA’den A’e geçerken üç basamak sola (35 mA = 0,035 A). Hesaba başlamadan önce bütün değerleri aynı birime çevirmek, hataların çoğunu baştan önler.' },
  { example: { title: 'Örnek 2: LED’den bir saatte geçen yük', q: `${fmt(I_LED * 1000, 0)} mA çeken bir LED bir saat yanıyor. Kaç coulomb, kaç elektron geçer?`, given: [`I = ${fmt(I_LED * 1000, 0)} mA`, `t = 1 saat`], steps: [`Birimleri çevir: ${fmt(I_LED * 1000, 0)} mA = ${fmt(I_LED, 2)} A; 1 saat = ${T_LED} s.`, `Formülü Q için düzenle: Q = I · t = ${fmt(I_LED, 2)} A × ${T_LED} s = ${fmt(Q_LED, 0)} C.`, `Elektron sayısı: ${fmt(Q_LED, 0)} × ${sci(E_PER_C)} ≈ ${sci(N_LED)}.`], result: `${fmt(Q_LED, 0)} C ≈ ${sci(N_LED)} elektron. Bu yüzden yükü elektron sayısıyla değil coulomb ile ölçeriz.`, verify: [Q_LED, 72, 0.001] } },
  { h: 'Gerilim: iten kuvvet' },
  { p: 'Yükleri harekete geçiren şey iki nokta arasındaki **potansiyel farkı**, yani **gerilimdir** (voltaj). Sembolü **V** veya **U**, birimi **volt (V)**’tur. Pil, kimyasal enerjiyi kullanarak + ucunda “yüksek”, − ucunda “düşük” potansiyel oluşturur.' },
  { p: 'Gerilim her zaman **iki nokta arasında** tanımlıdır ve birim yük başına aktarılan enerjidir: 1 V, 1 coulomb yükün iki nokta arasında 1 joule enerji kazanması ya da bırakması demektir. Pil yüklere enerji verir, ampul bu enerjiyi ışık ve ısıya çevirir.' },
  { p: 'Gerilimi bir kaydırağın yüksekliği gibi düşünebilirsin: pil yükleri merdivenden yukarı taşır (onlara enerji verir), yükler ampulden geçerken “kayarak” aşağı iner ve enerjilerini bırakır. Yükseklik farkı ne kadar büyükse her yükün bıraktığı enerji de o kadar büyüktür.' },
  { formula: 'V = W / Q', where: 'V: gerilim (V) · W: aktarılan enerji (J, joule) · Q: yük (C)' },
  {
    table: {
      head: ['Kaynak', 'Yaklaşık gerilim'],
      rows: [
        ['Kalem pil (AA, AAA)', '1,5 V'],
        ['Li-ion telefon pili', '3,7 V'],
        ['USB şarj çıkışı', '5 V'],
        ['Kare pil', '9 V'],
        ['Otomobil aküsü', '12 V'],
        ['Ev prizi (alternatif akım)', '230 V'],
      ],
    },
  },
  { h: 'Su benzetmesi' },
  {
    table: {
      head: ['Elektrik', 'Su tesisatı'],
      rows: [
        ['Gerilim (V)', 'Su basıncı / depo yüksekliği farkı'],
        ['Akım (A)', 'Borudan saniyede geçen su miktarı'],
        ['Direnç (Ω)', 'Borunun darlığı'],
        ['Pil', 'Suyu yukarı basan pompa'],
        ['Anahtar', 'Vana'],
        ['Kablo', 'Geniş boru'],
      ],
    },
  },
  { p: 'Basınç (gerilim) olmadan su (akım) akmaz. Boru kapalı bir döngü oluşturmazsa da su akmaz: elektrik akımı ancak **kapalı devrede**, yani kaynaktan çıkıp kaynağa dönen bir yolda akar.' },
  { p: 'Benzetme nerede bozulur? Kesik bir borudan su dışarı fışkırır, ama kopuk bir kablonun ucundan elektrik “dökülmez”: akım yalnızca durur. Ayrıca kablodaki elektronlar çok yavaş ilerler, saniyede bir milimetreden bile az; lamba yine de hemen yanar, çünkü kablo zaten elektronla doludur ve itme bütün döngüye neredeyse anında yayılır.' },
  { fig: loopFig([{ kind: 'switch', label: 'S1' }, { kind: 'lamp', label: 'Ampul' }, { kind: 'meter', letter: 'A', label: 'Ampermetre' }], '9 V', 'akım'), caption: 'Bu dersin devresi: pil → anahtar → ampul → ampermetre → pil. Oklar konvansiyonel akım yönüdür (+ → −).' },
  { h: 'Akımın yönü' },
  { p: 'Tarihsel bir uzlaşmayla **akım yönü + uçtan − uca** doğru kabul edilir (konvansiyonel akım). Aslında elektronlar ters yönde, − uçtan + uca hareket eder. Devre çözerken konvansiyonel yönü kullanırız; simülasyondaki akan parçacıklar da bu yönü gösterir.' },
  { p: 'Tek yollu bir devrede akım neden her yerde aynıdır? Bisiklet zincirini düşün: pedal (pil) zinciri döndürür, zincirin her halkası aynı hızla ilerler; iş arka tekerlekte (ampulde) yapılır ama zincir orada ne yavaşlar ne de kısalır. Elektronlar da yolda birikmez ya da kaybolmaz; bu yüzden ampulün önünde ve arkasında aynı akım ölçülür.' },
  { p: 'Akımı ölçen alete **ampermetre** denir. Akımın içinden geçmesi gerektiği için yolun üstüne, parçalarla art arda (**seri**) konur. Nasıl bağlanacağını 1.3’te ayrıntılı göreceksin.' },
  { h: 'Uygulamaya hazırlık' },
  { example: { title: 'Örnek 3: ampermetre okumasını çevirmek', q: `Uygulamada ampermetre okumasını mA olarak yazacaksın. Ekranda ${fmt(I_READ, 3)} A görseydin kaç mA yazardın? Anahtar ${T_READ} saniye kapalı kalsa ampulden kaç coulomb yük geçerdi?`, given: [`I = ${fmt(I_READ, 3)} A`, `t = ${T_READ} s`], steps: [`A’dan mA’e geçmek için 1000 ile çarp: ${fmt(I_READ, 3)} × 1000 = ${fmt(I_READ * 1000, 0)} mA.`, `Q = I · t = ${fmt(I_READ, 3)} A × ${T_READ} s = ${fmt(Q_READ, 1)} C.`], result: `${fmt(I_READ * 1000, 0)} mA; bir dakikada ${fmt(Q_READ, 1)} C.`, verify: [Q_READ, 4.5, 0.001] } },
  { h: 'Sık yapılan hatalar ve simülatör' },
  { box: 'mistake', text: 'Akımın ampulde “harcandığını” sanmak. Ampule giren akım ampulden aynen çıkar; harcanan şey enerjidir. Bu yüzden ampermetreyi ampulün önüne ya da arkasına koysan aynı değeri okursun.' },
  { box: 'mistake', text: 'Gerilimle akımı karıştırmak. 9 V’luk pil “9 V akım” vermez; gerilim itme, akım akıştır. Ne kadar akım akacağına bağlanan devre karar verir.' },
  { box: 'note', title: 'Simülatörde', text: `Simülatörde her kablo ${WIRE_MOHM} mΩ’dur. Bu dersteki pilin iç direnci 0 Ω (ideal pil), ampermetreninki 0,01 Ω’dur. Ampulün direnci sabittir (bu derste 30 Ω), ısınınca değişmez. Gerçek akkor ampulün direnci ısındıkça artar (soğukken birkaç kat küçüktür); bu simülatörde **modellenmez**.` },
  { box: 'warn', text: 'Vücudumuz da iletkendir. Şebeke elektriği (230 V) öldürücüdür: kalpten geçen ~30 mA bile tehlikelidir. Bu simülasyonda her şeyi güvenle deneyebilirsin, ama gerçekte prize asla müdahale etme!' },
  { box: 'history', text: 'Volt adı pili icat eden Alessandro **Volta**’dan, amper adı akımı inceleyen André-Marie **Ampère**’den, ohm adı Georg Simon **Ohm**’dan gelir.' },
  { recap: ['İletkenlerde elektronlar serbestçe dolaşır, yalıtkanlarda bağlıdır.', 'Akım, saniyede geçen yüktür: **I = Q / t**, birimi amper (A); 1 A = 1000 mA.', 'Gerilim iki nokta arasındaki potansiyel farkıdır (V = W / Q), birimi volt (V).', 'Akım yalnız kapalı devrede akar; tek yollu devrede her noktada aynıdır.', 'Konvansiyonel akım + uçtan − uca akar; elektronlar ters yönde hareket eder.'] },
  {
    check: [
      { q: `Bir kablodan ${T_CHK} saniyede ${fmt(Q_CHK, 1)} C yük geçiyor. Akım kaç mA?`, a: `I = Q / t = ${fmt(Q_CHK, 1)} / ${T_CHK} = ${fmt(Q_CHK / T_CHK, 1)} A = ${fmt((Q_CHK / T_CHK) * 1000, 0)} mA.` },
      { q: 'Kablonun bir ucu kopunca pilin gerilimi de kaybolur mu?', a: 'Hayır. Gerilim durur; yol kopuk olduğu için yalnız akım sıfıra iner.' },
      { q: 'Ampermetreyi ampulden önceye ya da sonraya koymak okumayı değiştirir mi?', a: 'Hayır. Tek yollu devrede akım her noktada aynıdır.' },
      { q: '1 volt enerji cinsinden ne anlatır?', a: '1 coulomb yükün iki nokta arasında 1 joule enerji kazanması ya da bırakması demektir (V = W / Q).' },
    ],
  },
];

// ------------------------------------------------------------------ 1.2 sayıları
const SC_E = 3;

 // iki AA seri
const SC_R = 0.3;

 // toplam iç direnç
const SC_W = 2 * (WIRE_MOHM / 1000);

 // iki kısa kablo
const SC_LOAD = 10;

 // Ω ampul
const SC_I = SC_E / (SC_R + SC_W);

const SC_IN = SC_E / (SC_R + SC_LOAD);

const SC_VR = SC_I * SC_R;

const SC_P = SC_VR * SC_I;

const AP_E = 9;

const AP_R = 0.5;

const AP_F = 0.05;

 // simülatörde sigorta direnci
const AP_LAMP = 30;

const AP_I = AP_E / (AP_R + AP_F + AP_LAMP);

const AP_FUSE = 0.25;

const H_V = 230;

const H_P1 = 2000;

const H_P2 = 2200;

const H_F = 16;

const H_I1 = H_P1 / H_V;

const H_I2 = H_P2 / H_V;

const H_I = H_I1 + H_I2;

const T12 = [
  { h: 'Neden önemli?' },
  { p: 'Aynı prize ısıtıcıyla su ısıtıcısını birlikte taktığında sigortanın attığını görmüş olabilirsin. Ya da ezilip yalıtımı soyulmuş bir uzatma kablosunun kıvılcım çıkardığını. İki olayın arkasında aynı soru var: akım hangi yoldan dönüyor ve o yol ne kadar akıma izin veriyor?' },
  { p: 'Bu derste bir devrenin üç temel durumunu ve devreyi koruyan **sigortayı** tanıyacaksın. Burada **yük**, enerjiyi işe çeviren parça demektir (ampul, motor, ısıtıcı); 1.1’deki elektrik yüküyle karıştırma. Devrede akımı sınırlayan şey yüktür.' },
  { h: 'Üç durum' },
  {
    table: {
      head: ['Durum', 'Ne olur?', 'Akım'],
      rows: [
        ['**Kapalı devre**', 'Akım yükün (ampul, motor…) üzerinden geçerek kaynağa döner.', 'Yükün izin verdiği kadar'],
        ['**Açık devre**', 'Yol bir yerde kopuktur (anahtar açık, kablo kopuk).', 'Sıfır'],
        ['**Kısa devre**', 'Akım yükü atlayıp neredeyse dirençsiz bir yoldan kaynağa döner.', 'Çok büyük!'],
      ],
    },
  },
  { p: 'Açık devrede gerilim kaybolmaz: kopukluğun iki ucu arasında pilin bütün gerilimi durur. Eksik olan yalnızca yoldur.' },
  { fig: sketch(`${ARROW_DEF}${sym.battery(40, 85, '9 V')}${sym.wire([[40, 60], [40, 30], [70, 30]])}${sym.resistor(95, 30, 'Sigorta')}${sym.wire([[120, 30], [135, 30]])}${sym.switch(160, 30, 'S1')}${sym.wire([[185, 30], [270, 30], [270, 73]])}${sym.lamp(270, 85)}${sym.text(288, 89, 'Ampul', 'sk-t', 'start')}${sym.wire([[270, 97], [270, 140], [40, 140], [40, 110]])}${sym.wire([[220, 30], [220, 60]])}<g transform="translate(220 85) rotate(90)">${sym.switch(0, 0)}</g>${sym.wire([[220, 110], [220, 140]])}${sym.dot(220, 30)}${sym.dot(220, 140)}${sym.text(203, 89, 'S2', 'sk-t', 'end')}${sym.arrow(242, 52, 242, 118)}`, 340, 160), caption: 'S2 kapanınca ampulün iki ucu dirençsiz bir yolla birleşir. Akım ampulü atlayıp S2’den döner (ok): kısa devre.' },
  { h: 'Kısa devrede ne olur?' },
  { p: 'Kısa devrede akımı sınırlayan tek şey kabloların ve kaynağın çok küçük **iç direncidir** (iç direnç: pilin kendi içindeki küçük direnç; 1.5’te ayrıntılı göreceksin). Akım bu yüzden onlarca, yüzlerce ampere çıkabilir: kablolar ısınır, yalıtım erir, yangın çıkabilir, pil ısınıp şişebilir.' },
  { p: 'Benzetme: barajın önündeki dar bir kanaldan (ampul) su ölçülü akar. Barajın yanında koca bir yarık açılırsa (kısa devre) su oradan boşalır ve akışı artık yalnızca barajın kendi kapağının darlığı (iç direnç) sınırlar. Benzetmenin sınırı: barajdaki su biter, pil ise kimyasal enerjisi tükenene kadar bu büyük akımı sürdürmeye çalışır ve bu sırada ısınır.' },
  { p: 'Paralel iki yol varsa akım ikisine de bölünür, ama direnci küçük olan yoldan çok daha fazlası geçer. S2’nin yolu neredeyse 0 Ω olduğundan ampulün iki ucu arasında gerilim kalmaz; ampule düşen pay pratikte sıfırdır ve ampul söner.' },
  { fig: plot({ series: [{ fn: (r) => SC_E / (r + SC_R), label: `${SC_E} V, r = ${fmt(SC_R, 1)} Ω` }], x0: 0, x1: 10, y0: 0, y1: 11, xlabel: 'Dış yolun direnci (Ω)', ylabel: 'Akım (A)', hlines: [{ y: 1, label: 'sigorta 1 A' }], marks: [{ x: 0, y: SC_I, label: 'kısa devre' }, { x: SC_LOAD, y: SC_IN, label: 'ampul' }] }), caption: 'İki kalem pile bağlanan yolun direnci küçüldükçe akım önce yavaş, sıfıra yaklaşırken çok hızlı artar. Sıfırda onu yalnız pilin iç direnci tutar.' },
  { example: { title: 'Örnek 1: iki kalem pili kısa devre etmek', q: `İki AA pil seri bağlı (${SC_E} V, toplam iç direnç ${fmt(SC_R, 1)} Ω). Uçları önce ${SC_LOAD} Ω’luk bir ampule, sonra ${WIRE_MOHM} mΩ’luk iki kabloyla doğrudan birbirine bağlanıyor. İki durumda akım ne olur? Kısa devrede pilin içinde ne kadar güç ısıya döner?`, given: [`E = ${SC_E} V`, `r = ${fmt(SC_R, 1)} Ω`, `R_ampul = ${SC_LOAD} Ω`, `R_kablo = 2 × ${WIRE_MOHM} mΩ`], steps: [`Akım, yoldaki bütün dirençlerin toplamıyla sınırlanır: I = E / (R + r). (Bunu Seviye 2’de Ohm yasası olarak göreceksin.)`, `Ampulle: I = ${SC_E} / (${SC_LOAD} + ${fmt(SC_R, 1)}) ≈ ${fmt(SC_IN)} A.`, `Kısa devrede: I = ${SC_E} / (${fmt(SC_R, 1)} + ${fmt(SC_W, 3)}) ≈ ${fmt(SC_I)} A. Bu, ampullü durumun ${fmt(SC_I / SC_IN, 0)} katı.`, `İç dirençte düşen gerilim: I · r ≈ ${fmt(SC_VR)} V. Güç P = V · I ≈ ${fmt(SC_VR)} × ${fmt(SC_I)} ≈ ${fmt(SC_P, 0)} W, hepsi pilin içinde ısıya döner.`], result: `Ampulle ≈ ${fmt(SC_IN)} A, kısa devrede ≈ ${fmt(SC_I, 1)} A. Pilin içinde ${fmt(SC_P, 0)} W’lık bir ısıtıcı çalışıyormuş gibi olur; pil hızla ısınır.`, verify: [SC_I, 9.93, 0.005] } },
  { h: 'Sigorta: bilinçli zayıf halka' },
  { p: 'Sigorta, belirli bir akımın üstünde **eriyerek devreyi açan** ince bir teldir. Devrenin en zayıf halkası olacak şekilde seçilir: bir sorun olduğunda kablolar ve cihazlar yerine sigorta yanar. Evlerde bugün çoğunlukla tekrar kurulabilen **otomatik sigortalar** kullanılır.' },
  { p: 'Sigorta kaynağa yakın ve **seri** konur; böylece arkasındaki bütün kabloları korur. Değeri, normal çalışma akımının biraz üstünde, kablonun güvenle taşıyabileceği akımın ise altında seçilir. Çok küçük seçilirse normal çalışmada atar, çok büyük seçilirse hiçbir şeyi korumaz.' },
  { example: { title: 'Örnek 2: uygulamadaki sigorta daha küçük olsaydı', q: `Uygulama devresinde ${AP_E} V pil (iç direnç ${fmt(AP_R, 1)} Ω), sigorta ve ${AP_LAMP} Ω ampul seri bağlı. Sigorta ${fmt(AP_FUSE, 2)} A’lik olsaydı S1’i kapatınca ampul yanar mıydı?`, given: [`E = ${AP_E} V`, `r = ${fmt(AP_R, 1)} Ω`, `R_sigorta = ${fmt(AP_F, 2)} Ω (simülatör)`, `R_ampul = ${AP_LAMP} Ω`], steps: [`Toplam direnç: ${AP_LAMP} + ${fmt(AP_R, 1)} + ${fmt(AP_F, 2)} = ${fmt(AP_LAMP + AP_R + AP_F)} Ω (kablolar 1 mΩ, ihmal edilir).`, `Normal akım: I = ${AP_E} / ${fmt(AP_LAMP + AP_R + AP_F)} ≈ ${fmt(AP_I, 3)} A.`, `${fmt(AP_I, 3)} A > ${fmt(AP_FUSE, 2)} A: sigorta daha ilk anda atar.`], result: `Ampul yanamaz; ${fmt(AP_FUSE, 2)} A’lik sigorta normal akımda bile atar. Uygulamadaki 0,5 A’lik sigorta normal akımın üstünde olduğu için normal çalışmada atmaz.`, verify: [AP_I, 0.2946, 0.002] } },
  { example: { title: 'Örnek 3: evde iki ısıtıcı, bir sigorta', q: `${H_V} V’luk bir prize ${H_P1} W’lık ısıtıcı ve ${H_P2} W’lık su ısıtıcısı birlikte takılıyor. Hat ${H_F} A’lik otomatik sigortayla korunuyor. Sigorta atar mı?`, given: [`V = ${H_V} V`, `P₁ = ${H_P1} W`, `P₂ = ${H_P2} W`, `Sigorta ${H_F} A`], steps: [`Güç, gerilim ile akımın çarpımıdır (P = V · I), yani I = P / V.`, `Isıtıcı: ${H_P1} / ${H_V} ≈ ${fmt(H_I1, 1)} A. Su ısıtıcısı: ${H_P2} / ${H_V} ≈ ${fmt(H_I2, 1)} A.`, `Aynı hattan beslendikleri için akımlar toplanır: ≈ ${fmt(H_I, 1)} A.`], result: `${fmt(H_I, 1)} A > ${H_F} A: sigorta atar. Tek başına her biri sınırın altındadır; ikisini farklı hatlara bağlamak gerekir.`, verify: [H_I, 18.26, 0.002] } },
  { box: 'life', text: 'Otomobillerdeki renkli bıçak sigortalar ve evlerdeki otomatik sigortalar aşırı akımda devreyi keser. **Kaçak akım rölesi** ise başka türlü çalışır: hatta giden ve dönen akımı karşılaştırır; aradaki fark 30 mA’i aşarsa (akım bir yerden, örneğin bir insanın üzerinden toprağa kaçıyorsa) devreyi keser. Sigorta kabloyu ve cihazı, kaçak akım rölesi insanı korur.' },
  { h: 'Sık yapılan hatalar ve gerçek dünya' },
  { box: 'mistake', text: 'Atan sigortayı daha büyük değerlisiyle ya da bir tel parçasıyla değiştirmek. Sigorta artık korumaz; bir sonraki arızada kablo yanar. Önce arızanın nedenini bul.' },
  { box: 'mistake', text: '“Akım yalnız en kolay yolu seçer” sözü yarı doğrudur. Akım bütün yollara bölünür; direnci küçük yola büyük pay düşer. Kısa devrede ampul, yolu tamamen kapandığı için değil, uçları arasında gerilim kalmadığı için söner.' },
  { box: 'note', title: 'Simülatörde', text: `Simülatördeki sigortanın ${fmt(AP_F, 2)} Ω direnci vardır ve akım atma değerini aştığı anda atar. Gerçek sigorta ise ısınarak erir: değerini az aşan bir akım onu saniyeler, hatta dakikalar sonra attırır, çok büyük akım milisaniyeler içinde. Bu gecikme simülatörde **modellenmez**. Pilin ve kabloların (her biri ${WIRE_MOHM} mΩ) kısa devrede ısınması da modellenmez.` },
  { box: 'tip', title: 'Kısa devreyi nasıl tanırsın?', text: 'Ampul aniden söner ama pil ya da kablolar ısınır; sigorta atar. Simülatörde olay listesinde sigortanın hangi akımda attığı yazar. Arıza ararken ilk sorulacak soru şudur: akım yükü atlayıp dönebileceği bir yol buldu mu?' },
  { box: 'warn', text: 'Gerçek hayatta bir pilin uçlarını tel veya anahtarla doğrudan birleştirme. Özellikle lityum piller kısa devrede çok ısınabilir ve tutuşabilir.' },
  { recap: ['Kapalı devrede akım yükten geçer; açık devrede yol kopuktur ve akım sıfırdır, gerilim ise durur.', 'Kısa devre, akımın yükü atlayıp neredeyse dirençsiz bir yoldan dönmesidir; akımı yalnız iç dirençler sınırlar.', 'Paralel yollarda akım bölünür; direnci küçük yola büyük pay düşer.', '**Sigorta** kaynağa yakın ve seri bağlanır; değeri normal akımın biraz üstünde seçilir.', 'Aynı hattaki cihazların akımları toplanır; toplam sigorta değerini aşarsa sigorta atar.'] },
  {
    check: [
      { q: 'Açık bir anahtarın iki ucu arasına voltmetre bağlarsan ne okursun?', a: 'Pilin gerilimine yakın bir değer. Akım akmadığı için yükte gerilim düşmez; pilin bütün gerilimi kopukluğun uçlarında görünür.' },
      { q: 'Bir devrenin normal akımı 1,2 A. 1 A, 2 A ve 20 A’lik sigortalardan hangisini seçersin?', a: '2 A. 1 A normal çalışmada atar, 20 A ise kısa devreden önce kabloyu yakabilir.' },
      { q: 'Kısa devrede ampulden geçen akım neden neredeyse sıfıra iner?', a: 'Ampulün uçları dirençsiz bir yolla birleştiği için uçları arasında gerilim kalmaz; gerilim yoksa ampulden akım geçmez.' },
      { q: 'Kaçak akım rölesi ile sigorta arasındaki fark nedir?', a: 'Sigorta toplam akım çok büyüyünce açar. Kaçak akım rölesi giden ve dönen akımın farkına bakar; 30 mA gibi küçük bir kaçakta bile açar ve insanı korur.' },
    ],
  },
];

// ------------------------------------------------------------------ 1.3 sayıları
const VM_R = 1e7;

 // Ω, gerilim kademesi
const AM_R = 0.1;

 // Ω, VΩmA jakı
const AM_R10 = 0.01;

 // Ω, 10A jakı
const OHM_I = 1e-3;

 // A, ohmmetre ölçüm akımı
const MA_FUSE = 0.4;

 // A
const VM_V = 9;

const VM_I = VM_V / VM_R;

const AE_V = 9;

const AE_R = 100;

const AE_I0 = AE_V / AE_R;

const AE_I1 = AE_V / (AE_R + AM_R);

const AE_ERR = ((AE_I0 - AE_I1) / AE_I0) * 100;

const R1 = 1000;

const R2 = 2200;

const SHORT_I = 9 / AM_R;

const CHK_V = 0.15;

const T13 = [
  { h: 'Neden önemli?' },
  { p: 'Bir cihaz çalışmadığında ilk sorular hep aynıdır: pil dolu mu, kablo kopuk mu, parça akım çekiyor mu? Bunların hepsini tek bir aletle yanıtlarsın: **multimetre**. Elektrikçiden robot yapan öğrenciye kadar herkesin ilk aldığı alettir.' },
  { p: 'Ama yanlış bağlanan multimetre yanlış sayı gösterir, hatta kendi sigortasını attırır. Bu derste neyi nasıl bağlayacağını ve bunun nedenini öğreneceksin.' },
  { h: 'Multimetre nedir?' },
  { p: 'Multimetre (avometre) tek bir alette voltmetre, ampermetre ve ohmmetreyi birleştirir. İki probu vardır: kırmızı ve siyah. Siyah prob her zaman **COM (−)** jakına takılır. Kırmızı prob gerilim, direnç ve küçük akımlar için **V/Ω/mA (+)** jakında durur; 400 mA’den büyük akımlar için ayrı **10A** jakına alınır. Ölçmeden önce mutlaka doğru **kademeyi** seçmek gerekir.' },
  {
    table: {
      head: ['Kademe', 'Ne ölçer', 'Nasıl bağlanır'],
      rows: [
        ['V ⎓', 'DC gerilim (pil, adaptör)', 'Ölçülen parçanın iki ucuna **paralel**'],
        ['V ∿', 'AC gerilim (şebeke, trafo), RMS değeri', 'Paralel'],
        ['A', 'Akım', 'Devre açılıp araya **seri**'],
        ['Ω', 'Direnç', 'Parça **enerjisizken**, uçlarına'],
        ['🔊', 'Süreklilik (bağlantı var mı)', 'Kopuk kablo ararken'],
      ],
    },
  },
  { p: 'Her ölçümden önce kendine sırayla şu dört soruyu sor:' },
  { steps: ['**Ne ölçeceğim?** Gerilim, akım ya da direnç: kademeyi buna göre seç.', '**Nereye bağlayacağım?** Gerilim için parçanın iki ucuna, akım için devreyi açıp araya, direnç için enerjiyi kesip parçanın uçlarına.', '**Kırmızı prob doğru jakta mı?** Büyük akım bekliyorsan 10A jakında olmalı.', '**Bitti mi?** Kademeyi V’ye geri al ki bir sonraki ölçüm kısa devre olmasın.'] },
  { p: 'İki terimi netleştirelim. **Seri** bağlı parçalar tek bir yolun üstünde art arda durur; aynı akım hepsinden sırayla geçer. **Paralel** bağlı parçaların iki ucu aynı iki noktaya bağlıdır; hepsinin uçları arasında aynı gerilim olur.' },
  { fig: sketch(`${ARROW_DEF}${sym.battery(40, 80, '9 V')}${sym.wire([[40, 55], [40, 30], [90, 30]])}${sym.resistor(115, 30, 'R')}${sym.wire([[140, 30], [170, 30], [170, 130], [40, 130], [40, 105]])}${sym.wire([[90, 30], [90, 80], [103, 80]])}${sym.meter(115, 80, 'V')}${sym.wire([[127, 80], [140, 80], [140, 30]])}${sym.dot(90, 30)}${sym.dot(140, 30)}${sym.text(105, 152, 'voltmetre: paralel')}${sym.battery(225, 80, '9 V')}${sym.wire([[225, 55], [225, 30], [240, 30]])}${sym.resistor(265, 30, 'R')}${sym.wire([[290, 30], [310, 30]])}${sym.meter(322, 30, 'A')}${sym.wire([[334, 30], [355, 30], [355, 130], [225, 130], [225, 105]])}${sym.text(290, 152, 'ampermetre: seri')}`, 380, 160), caption: 'Solda voltmetre direncin iki ucuna köprü gibi bağlanır, akımın yolunu değiştirmez. Sağda devre açılmış, ampermetre yolun bir parçası olmuştur.' },
  { h: 'Neden voltmetre paralel, ampermetre seri?' },
  { p: 'Voltmetre iki nokta arasındaki **farkı** ölçer; bu yüzden iki noktaya da dokunmalıdır. İç direnci çok büyüktür (10 MΩ), devreden neredeyse akım çekmez ve ölçtüğü şeyi bozmaz.' },
  { p: 'Ampermetre ise içinden geçen akımı sayar; akım onun içinden geçmek **zorunda** olmalıdır. Bu yüzden devre bir yerden açılır ve ampermetre araya konur. İç direnci çok küçüktür (~0,1 Ω).' },
  { p: 'Benzetme: voltmetre bir barajın iki yanındaki su seviyesine bakan gözlemcidir, suyu akıtmaz. Ampermetre borunun içine takılan sayaçtır, suyun hepsi içinden geçer. Benzetmenin bozulduğu yer: gerçek aletler “ideal” değildir; voltmetre çok az da olsa akım çeker, ampermetre akımı çok az da olsa azaltır. Aşağıdaki iki örnek bu etkilerin ne kadar küçük olduğunu gösteriyor.' },
  { example: { title: 'Örnek 1: voltmetre ne kadar akım çeker?', q: `İç direnci ${VM_R / 1e6} MΩ olan bir voltmetre ${VM_V} V’luk bir pilin uçlarına bağlanıyor. Voltmetreden ne kadar akım geçer?`, given: [`V = ${VM_V} V`, `R_iç = ${VM_R / 1e6} MΩ = 10⁷ Ω`], steps: [`Akım I = V / R ile bulunur (Seviye 2’de ayrıntılı göreceksin).`, `I = ${VM_V} / 10⁷ = ${sci(VM_I, 1)} A = ${fmt(VM_I * 1e6, 1)} µA.`], result: `Yalnızca ${fmt(VM_I * 1e6, 1)} µA. Miliamperlerle çalışan bir devrenin yanında bu, binde birden bile küçüktür; voltmetre devreyi pratikte bozmaz.`, verify: [VM_I * 1e6, 0.9, 0.001] } },
  { example: { title: 'Örnek 2: ampermetre akımı ne kadar değiştirir?', q: `${AE_V} V’luk pile ${AE_R} Ω’luk bir direnç bağlı. Araya iç direnci ${fmt(AM_R, 1)} Ω olan ampermetre konunca akım yüzde kaç azalır?`, given: [`V = ${AE_V} V`, `R = ${AE_R} Ω`, `R_A = ${fmt(AM_R, 1)} Ω`], steps: [`Ampermetresiz: I₀ = ${AE_V} / ${AE_R} = ${fmt(AE_I0 * 1000, 0)} mA.`, `Ampermetreyle dirençler seri olur ve toplanır: I = ${AE_V} / ${fmt(AE_R + AM_R, 1)} ≈ ${fmt(AE_I1 * 1000)} mA.`, `Bağıl fark: (${fmt(AE_I0 * 1000, 0)} − ${fmt(AE_I1 * 1000)}) / ${fmt(AE_I0 * 1000, 0)} × 100 ≈ %${fmt(AE_ERR)}.`], result: `Akım yalnızca yaklaşık %${fmt(AE_ERR, 1)} azalır. Ampermetrenin direnci, devredeki dirençlerden çok küçük olduğu sürece ölçüm güvenilirdir.`, verify: [AE_ERR, 0.1, 0.01] } },
  { h: 'Ohmmetre nasıl ölçer?' },
  { p: `Ohmmetre parçaya kendi içinden küçük ve bilinen bir akım verir (simülatördeki multimetrede ${fmt(OHM_I * 1000, 0)} mA) ve parçanın uçlarında oluşan gerilimi ölçer. Direnç bu ikisinin oranıdır. Devrede başka bir kaynak varsa o da gerilim ekler ve hesap bozulur; bu yüzden ölçülen parça enerjisiz olmalı, mümkünse en az bir ucu devreden ayrılmalıdır. Yoksa yanındaki paralel yollar da ölçüme karışır.` },
  { formula: 'R = V / I', where: 'R: direnç (Ω) · V: parçanın uçlarındaki gerilim (V) · I: ohmmetrenin verdiği akım (A)' },
  { example: { title: 'Örnek 3: uygulamadaki dirençleri ohmmetre nasıl görür?', q: `Uygulamada R1 = ${R1 / 1000} kΩ ve R2 = ${fmt(R2 / 1000, 1)} kΩ var. Ohmmetre ${fmt(OHM_I * 1000, 0)} mA verdiğine göre, her birini devreden ayırıp ölçerken uçlarında kaç volt oluşur?`, given: [`I = ${fmt(OHM_I * 1000, 0)} mA`, `R1 = ${R1} Ω`, `R2 = ${R2} Ω`], steps: [`Gerilim = akım × direnç: V = I · R.`, `R1: ${fmt(OHM_I, 3)} A × ${R1} Ω = ${fmt(OHM_I * R1, 1)} V.`, `R2: ${fmt(OHM_I, 3)} A × ${R2} Ω = ${fmt(OHM_I * R2, 1)} V.`, `Alet bu gerilimi ${fmt(OHM_I * 1000, 0)} mA’e bölerek ekrana ohm yazar.`], result: `R1 için ${fmt(OHM_I * R1, 1)} V, R2 için ${fmt(OHM_I * R2, 1)} V. Parça hâlâ 9 V’luk pile bağlı olsaydı pilin gerilimi de bu değere eklenir ve ekran yanlış bir direnç gösterirdi.`, verify: [OHM_I * R2, 2.2, 0.001] } },
  { h: 'Sık yapılan hatalar ve gerçek dünya' },
  { box: 'mistake', text: `Multimetre **A** kademesindeyken pilin iki ucuna dokunmak bir kısa devredir: ampermetrenin direnci neredeyse sıfır olduğu için çok büyük akım akar ve gerçek aletin sigortası atar. 9 V’luk ideal bir pil ${fmt(AM_R, 1)} Ω’dan ${fmt(SHORT_I, 0)} A geçirmeye çalışırdı; VΩmA jakının sigortası ise ${fmt(MA_FUSE * 1000, 0)} mA’de atar.` },
  { box: 'mistake', text: 'Ölçümden sonra kademeyi A’da unutmak. Bir sonraki gerilim ölçümünde ilk dokunuş kısa devre olur. İşin bitince kademeyi V’ye al.' },
  { box: 'tip', text: 'Bilinmeyen bir gerilimi ölçerken en yüksek kademeden başla. Kırmızı probu + tarafa koyarsan değer pozitif çıkar; ters koyarsan eksi işaretli okursun. Bu, yönü anlamak için de kullanışlıdır.' },
  { box: 'note', title: 'Simülatörde', text: `Simülatördeki multimetrede yalnız ölçüm türünü seçersin; aralık seçimi yoktur. Gerçek ucuz aletlerde aralığı da elle seçmek gerekir (yukarıdaki ipucu onlar için). Gerilim kademesinde iç direnç ${VM_R / 1e6} MΩ, akım kademesinde VΩmA jakında ${fmt(AM_R, 1)} Ω, 10A jakında ${fmt(AM_R10, 2)} Ω’dur. Her kablo ${WIRE_MOHM} mΩ’dur. Gerçek aletlerin okuması bir doğruluk payı taşır (ör. ±%0,5); simülatördeki alet hesaplanan değeri gösterir.` },
  { fig: loopSketch([{ kind: 'resistor', label: 'R1 1 kΩ' }, { kind: 'resistor', label: 'R2 2,2 kΩ' }], '9 V'), caption: 'Dersin devresi: 9 V pile seri bağlı R1 ve R2.' },
  { recap: ['Gerilim **paralel**, akım **seri**, direnç **enerjisiz** devrede ölçülür.', 'Voltmetrenin iç direnci çok büyük (10 MΩ), ampermetreninki çok küçüktür; ikisi de böylece devreyi bozmaz.', 'Ohmmetre bilinen bir akım verip gerilimi ölçer: R = V / I.', 'A kademesinde alet neredeyse 0 Ω’dur; kaynağın uçlarına bağlamak kısa devredir.', 'Seri devrede akım her noktada aynıdır.'] },
  {
    check: [
      { q: 'Voltmetrenin iç direnci küçük olsaydı ne olurdu?', a: 'Ölçtüğü parçaya paralel ikinci bir yol açar, devreden belirgin akım çeker ve ölçtüğü gerilimi düşürürdü.' },
      { q: 'Kırmızı probu pilin − ucuna, siyahı + ucuna koyunca ekranda −9 V gördün. Alet bozuk mu?', a: 'Hayır. Alet kırmızı uç ile siyah uç arasındaki farkı gösterir; probları ters koyunca işaret eksi olur.' },
      { q: `Ohmmetre ${fmt(OHM_I * 1000, 0)} mA verirken bir parçanın uçlarında ${fmt(CHK_V, 2)} V oluşuyor. Ekranda ne yazar?`, a: `R = V / I = ${fmt(CHK_V, 2)} / ${fmt(OHM_I, 3)} = ${fmt(CHK_V / OHM_I, 0)} Ω.` },
      { q: 'Bir uzatma kablosunun içindeki tellerden birinin kopuk olup olmadığını nasıl anlarsın?', a: 'Kabloyu prizden çıkar, multimetreyi süreklilik kademesine al ve telin iki ucuna dokun. Bip sesi yoksa tel kopuktur.' },
    ],
  },
];

// ------------------------------------------------------------------ 1.4 sayıları
const RHO_CU = 1.7e-8;

 // Ω·m
const RHO_NI = 1.1e-6;

 // Ω·m (nikrom, yaklaşık)
const W_L = 10;

 // m
const W_A = 0.5e-6;

 // m² (0,5 mm²)
const W_RCU = (RHO_CU * W_L) / W_A;

const W_RNI = (RHO_NI * W_L) / W_A;

const W_EQ_CM = ((WIRE_MOHM / 1000) / (RHO_CU / W_A)) * 100;

 // 1 mΩ kaç cm tel
const BAND = [5, 6, 2];

 // yeşil, mavi, kırmızı
const B_R = (BAND[0] * 10 + BAND[1]) * 10 ** BAND[2];

const B_TOL = 5;

const OH_V = 0.33;

const OH_R = OH_V / 1e-3;

const OH_P = OH_V * 1e-3;

const PW_V = 6;

const PW_I = 0.06;

const PW_P = PW_V * PW_I;

const E12_STEP = 10 ** (1 / 12);

const CHK_TOL_R = 2200;

/** 4 bantlı direnç çizimi (renkler gerçek bant renkleri) */
function bandFig(colors, labels) {
  let s = sym.wire([[20, 60], [80, 60]]) + sym.wire([[300, 60], [360, 60]]);
  s += '<rect x="80" y="38" width="220" height="44" rx="18" style="fill:#d9c08f;stroke:currentColor;stroke-width:1.5"/>';
  const xs = [110, 145, 180, 260];
  colors.forEach((c, i) => {
    s += `<rect x="${xs[i]}" y="38" width="16" height="44" style="fill:${c}"/>`;
    s += sym.text(xs[i] + 8, 102, labels[i]);
  });
  s += sym.text(145, 24, '1. ve 2. rakam, çarpan');
  s += sym.text(268, 24, 'tolerans');
  return sketch(s, 380, 115);
}

const T14 = [
  { h: 'Neden önemli?' },
  { p: 'Elektrikli ısıtıcının teli kızarır, ama ona akım taşıyan kablo soğuk kalır. İkisinden de aynı akım geçer; fark dirençtedir. Direnç, devrede akımı ayarlamanın en ucuz yoludur; değerini üstündeki renkli bantlardan okumak da devre kurmanın ilk becerilerindendir.' },
  { h: 'Direnç nedir?' },
  { p: '**Direnç**, bir malzemenin akıma karşı gösterdiği zorluktur. Sembolü **R**, birimi **ohm (Ω)**’dur. Elektronlar ilerlerken atomlara çarpar; bu çarpışmalar akımı sınırlar ve enerjinin bir kısmını ısıya çevirir.' },
  { formula: 'R = ρ · L / A', where: 'ρ (rho): malzemenin özdirenci (Ω·m) · L: uzunluk (m) · A: kesit alanı (m²)' },
  { p: 'Formül neden böyle? Uzun tel, yüklerin çarpışa çarpışa geçmesi gereken yolu uzatır: iki kat uzunluk, iki kat engel. Kalın tel ise yan yana akan “şerit” sayısını artırır: kesit iki katına çıkınca aynı gerilimle iki kat akım geçer, yani direnç yarıya iner. **Özdirenç** (ρ) ise malzemenin kendi “zorluk” katsayısıdır: 1 m uzunluk ve 1 m² kesitli bir parçanın direnci.' },
  { list: ['Tel **uzadıkça** direnç artar (yol uzar).', 'Tel **kalınlaştıkça** direnç azalır (yol genişler).', 'Bakırın özdirenci çok düşüktür (1,7 × 10⁻⁸ Ω·m); bu yüzden kablolar bakırdır.', 'Isıtıcı telleri (nikrom) yüksek özdirençlidir: ısı üretmek için.'] },
  { p: 'Benzetme: dar ve uzun bir koridordan kalabalık zor geçer, kısa ve geniş bir holden kolay geçer. Sınırı: kalabalık yorulup yavaşlar, sabit sıcaklıktaki direncin değeri ise akımla değişmez.' },
  { fig: plot({ series: [{ fn: (l) => (RHO_CU * l) / 0.5e-6, label: 'bakır, 0,5 mm²' }, { fn: (l) => (RHO_CU * l) / 1e-6, label: 'bakır, 1 mm²', color: '#f59e0b' }], x0: 0, x1: 20, y0: 0, y1: 0.7, xlabel: 'Tel uzunluğu L (m)', ylabel: 'Direnç R (Ω)' }), caption: 'Direnç uzunlukla doğru orantılı artar. Kesiti iki kat olan telin doğrusu yarı eğimlidir.' },
  { example: { title: 'Örnek 1: uzatma kablosunun direnci', q: `${W_L} m uzunluğunda, ${fmt(W_A * 1e6, 1)} mm² kesitli bakır bir telin direnci nedir? Aynı ölçülerde nikrom tel olsaydı?`, given: [`ρ_bakır = 1,7 × 10⁻⁸ Ω·m`, `ρ_nikrom ≈ 1,1 × 10⁻⁶ Ω·m`, `L = ${W_L} m`, `A = ${fmt(W_A * 1e6, 1)} mm² = 5 × 10⁻⁷ m²`], steps: [`Kesiti metrekareye çevir: 1 mm² = 10⁻⁶ m², yani ${fmt(W_A * 1e6, 1)} mm² = 5 × 10⁻⁷ m².`, `Bakır: R = 1,7 × 10⁻⁸ × ${W_L} / (5 × 10⁻⁷) = ${fmt(W_RCU)} Ω.`, `Nikrom: R = 1,1 × 10⁻⁶ × ${W_L} / (5 × 10⁻⁷) = ${fmt(W_RNI, 0)} Ω.`], result: `Bakır tel ${fmt(W_RCU)} Ω, nikrom tel ${fmt(W_RNI, 0)} Ω: aynı boyutta ${fmt(W_RNI / W_RCU, 0)} kat fark. Uzatma kablosunda akım bir telden gidip öbüründen döndüğü için yol 2 × ${W_L} m’dir ve toplam direnç ≈ ${fmt(2 * W_RCU)} Ω olur. Simülatördeki ${WIRE_MOHM} mΩ’luk kablo, bu bakır telin yaklaşık ${fmt(W_EQ_CM, 0)} cm’sine denk gelir.`, verify: [W_RCU, 0.34, 0.001] } },
  { h: 'Renk kodu (4 bantlı)' },
  { p: 'Küçük dirençlerin üzerine sayı yazmak zordur; değer renkli bantlarla gösterilir. **1. ve 2. bant** rakamları, **3. bant** çarpanı (kaç sıfır), **4. bant** toleransı verir.' },
  { fig: bandFig(['#8b5a2b', '#111111', '#d42020', '#c9a227'], ['1', '0', '×100', '±%5']), caption: 'Kahverengi – siyah – kırmızı – altın: 1, 0, ×100 → 1000 Ω = 1 kΩ, ±%5. Altın bant ayrık durur ve sağa gelir.' },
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
  { p: 'Hangi uçtan okunur? Ayrık duran tolerans bandını sağa al, soldan oku. 5 bantlı hassas dirençlerde ilk üç bant rakam, dördüncüsü çarpan, beşincisi toleranstır.' },
  { box: 'example', text: '**Kırmızı – kırmızı – kahverengi – altın** → 2, 2, ×10 → **220 Ω ±%5**.\n**Kahverengi – siyah – turuncu – altın** → 1, 0, ×1000 → **10 kΩ ±%5**.' },
  { box: 'tip', text: 'Sırayı baş harflerle ezberle: **S**iyah **K**ahverengi **K**ırmızı **T**uruncu **S**arı **Y**eşil **M**avi **M**or **G**ri **B**eyaz → 0…9 (S-K-K-T-S-Y-M-M-G-B). İstersen bu harflerle kendi akılda kalıcı cümleni kur. Renkler gökkuşağı sırasını izler: kırmızıdan mora, önünde siyah ve kahverengi, sonunda gri ve beyaz.' },
  { box: 'tip', title: 'Üçüncü bant = kaç sıfır', text: 'Çarpan bandını “ilk iki rakamın arkasına kaç sıfır eklenecek” diye oku: siyah hiç sıfır, kahverengi bir sıfır, kırmızı iki sıfır, turuncu üç sıfır (kΩ’a geçiş), sarı dört sıfır. Örneğin 4, 7 ve turuncu: 47 000 Ω = 47 kΩ.' },
  { example: { title: 'Örnek 2: bantlardan değer ve aralık', q: `Bantları **yeşil – mavi – kırmızı – altın** olan direncin değeri nedir, gerçek değeri hangi aralıkta olabilir?`, steps: [`Yeşil = ${BAND[0]}, mavi = ${BAND[1]}: rakamlar ${BAND[0]}${BAND[1]}.`, `Kırmızı çarpan ×100: ${BAND[0]}${BAND[1]} × 100 = ${B_R} Ω = ${fmt(B_R / 1000, 1)} kΩ.`, `Altın ±%${B_TOL}: ${B_R} × ${B_TOL} / 100 = ${fmt((B_R * B_TOL) / 100, 0)} Ω sapma olabilir.`], result: `${fmt(B_R / 1000, 1)} kΩ ±%${B_TOL}; gerçek değer ${fmt((B_R * (1 - B_TOL / 100)) / 1000, 2)}–${fmt((B_R * (1 + B_TOL / 100)) / 1000, 2)} kΩ arasındadır.`, verify: [B_R, 5600, 0] } },
  { h: 'Tolerans ve standart değerler' },
  { p: 'Hiçbir direnç tam yazılı değerde üretilmez. ±%5 toleranslı bir 1 kΩ direnç 950–1050 Ω arasında olabilir. Bu yüzden üreticiler değerleri bu aralıkları kapsayacak şekilde seçer: **E12 serisi** 10, 12, 15, 18, 22, 27, 33, 39, 47, 56, 68, 82 (ve bunların 10’un katları).' },
  { p: `E12’deki her değer bir öncekinin yaklaşık ${fmt(E12_STEP)} katıdır (12 adımda tam 10 kat). ±%10 toleransla aralıklar birbirine neredeyse boşluksuz değer; hesabın 50 Ω çıksa bile rafta 47 Ω ya da 56 Ω bulursun.` },
  { h: 'Anma gücü' },
  { p: 'Direnç üzerinde harcanan güç ısıya dönüşür. Küçük breadboard dirençleri genelde **¼ W**’tır. Bunu aşarsan direnç ısınır, gerçekte gövdesi kararır ve sonunda yanar.' },
  { p: `Güç, gerilim ile akımın çarpımıdır: P = V · I. Uçlarında ${PW_V} V olan ve içinden ${fmt(PW_I * 1000, 0)} mA geçen bir direnç ${fmt(PW_V, 0)} × ${fmt(PW_I, 2)} = ${fmt(PW_P)} W harcar. Bu, ¼ W’lık (0,25 W) bir direnç için fazladır; ½ W’lık bir direnç seçmek gerekir.` },
  { calc: { title: 'Renk kodundan değer', inputs: [{ k: 'a', label: '1. rakam', v: 4 }, { k: 'b', label: '2. rakam', v: 7 }, { k: 'm', label: 'sıfır sayısı', v: 2 }], out: (v) => { const R = (v.a * 10 + v.b) * 10 ** v.m; return `R = ${R >= 1e6 ? `${R / 1e6} MΩ` : R >= 1e3 ? `${R / 1e3} kΩ` : `${R} Ω`}`.replace('.', ','); } } },
  { h: 'Uygulamaya hazırlık' },
  { example: { title: 'Örnek 3: ohmmetre ekranındaki sayı nereden geliyor?', q: `Uygulamada dirençleri Ω kademesindeki multimetreyle ölçeceksin. Alet dirence 1 mA verir. Bir direncin uçlarında ${fmt(OH_V, 2)} V oluşuyorsa ekranda ne yazar, bu direncin bantları ne olmalıdır? Ölçüm direnci ısıtır mı?`, given: ['I = 1 mA', `V = ${fmt(OH_V, 2)} V`], steps: [`R = V / I = ${fmt(OH_V, 2)} / 0,001 = ${fmt(OH_R, 0)} Ω.`, `${fmt(OH_R, 0)} = 33 × 10: turuncu (3) – turuncu (3) – kahverengi (×10), ±%5 ise altın.`, `Ölçüm sırasındaki güç: P = V · I = ${fmt(OH_V, 2)} × 0,001 = ${fmt(OH_P * 1000, 2)} mW. ¼ W = 250 mW ile karşılaştır: yaklaşık ${Math.round(0.25 / OH_P / 10) * 10} kat küçük.`], result: `Ekranda ${fmt(OH_R, 0)} Ω görünür; bantlar turuncu – turuncu – kahverengi – altın. Ölçüm direnci ısıtmaz.`, verify: [OH_R, 330, 0.001] } },
  { h: 'Sık yapılan hatalar ve gerçek dünya' },
  { box: 'mistake', text: 'Bantları ters yönden okumak. Altın ya da gümüş bant hiçbir zaman ilk bant değildir; altınla başlayan bir okuma yaptıysan direnci çevir.' },
  { box: 'mistake', text: 'Direncin iki ucunu parmaklarınla tutarak ölçmek. Vücudun dirence paralel ikinci bir yol olur; özellikle yüzlerce kiloohmluk dirençlerde okuma gerçek değerden düşük çıkar.' },
  { box: 'note', title: 'Simülatörde', text: 'Dirençler normalde tam yazılı değerdedir. Ayarlar’daki “Parça toleransları” kutusu açıkken her direnç, kendi tolerans aralığında rastgele ama sabit bir değer alır. Harcanan güç anma gücünü aşınca uyarı çıkar; aşırı yük sürerse önce duman yükselir, anma gücünün 3 katından fazlası birkaç saniye sürerse direnç yanar ve açık devre olur. Gerçek dirençlerin değeri sıcaklıkla biraz değişir; bu simülatörde **modellenmez**.' },
  { recap: ['Direnç akıma karşı zorluktur, birimi ohm (Ω): **R = ρ·L/A**; uzunlukla artar, kesitle azalır.', 'Özdirenç malzemeye bağlıdır: bakır kablo için düşük, nikrom ısıtıcı teli için yüksek.', '4 bantlı kodda: rakam – rakam – çarpan – tolerans; tolerans bandı sağda durur.', 'Değerler E12 gibi standart serilerden seçilir; tolerans gerçek değerin sapmasını verir.', 'Harcanan güç P = V · I anma gücünü (genelde ¼ W) aşmamalıdır.'] },
  {
    check: [
      { q: 'Turuncu – beyaz – kahverengi – altın bantlı direnç kaç ohmdur?', a: '3, 9, ×10 → 390 Ω ±%5.' },
      { q: 'Aynı uzunlukta ama kesiti iki kat olan bir telin direnci ne olur?', a: 'Yarıya iner; R = ρ·L/A’da A paydadadır.' },
      { q: `±%5 toleranslı ${fmt(CHK_TOL_R / 1000, 1)} kΩ direncin gerçek değeri hangi aralıkta olabilir?`, a: `${fmt(CHK_TOL_R * 0.95, 0)} Ω ile ${fmt(CHK_TOL_R * 1.05, 0)} Ω arasında (${CHK_TOL_R} Ω’un %5’i ${fmt(CHK_TOL_R * 0.05, 0)} Ω).` },
      { q: 'Ölçerken bir direnci ellerinle tutmak neden yanlış sonuç verir?', a: 'Vücudun dirence paralel bağlanır; akımın bir kısmı senin üzerinden geçer ve ohmmetre daha küçük bir direnç görür.' },
    ],
  },
];

// ------------------------------------------------------------------ 1.5 sayıları
const AA_E = 1.5;

const AA_R = 0.15;

const AA_C = 2500;

 // mAh
const V9_E = 9;

const V9_C = 500;

 // mAh
const S4_E = 4 * AA_E;

const S4_R = 4 * AA_R;

const P2_R = AA_R / 2;

const P2_C = 2 * AA_C;

const AA_WH = AA_E * (AA_C / 1000);

const AA_J = AA_WH * 3600;

const V9_WH = V9_E * (V9_C / 1000);

const LOAD_I = 0.1;

 // A
const AA_H = AA_C / 1000 / LOAD_I;

const V9_H = V9_C / 1000 / LOAD_I;

const AP_LAMP5 = 10;

const ONE_I = AA_E / (AP_LAMP5 + AA_R);

const ONE_V = ONE_I * AP_LAMP5;

const ONE_H = AA_C / (ONE_I * 1000);

const CHK_LI = 3.7;

const CHK_I = 2;

const CHK_R9 = 1.5;

const T15 = [
  { h: 'Neden önemli?' },
  { p: 'Uzaktan kumandaya iki kalem pil art arda takılır, el fenerine bazen dört. Oyuncak araba yeni pille hızlı, eski pille yavaş gider. Pilleri nasıl birleştirdiğin gerilimi ve süreyi belirler; pilin içindeki gizli direnç de büyük akımda gerilimi düşürür.' },
  { h: 'Pil nasıl çalışır?' },
  { p: 'Pil, iki farklı metal (elektrot) ve aralarındaki elektrolitten oluşur. Kimyasal tepkime bir elektrotta elektron fazlası, diğerinde eksiği yaratır; bu da uçlar arasında **gerilim** oluşturur. Bir alkalin AA hücre ~1,5 V, Li-ion hücre ~3,7 V üretir.' },
  { p: 'Pilin ne kadar dayanacağını **kapasite** söyler; birimi **mAh** (miliamper-saat). 2500 mAh, yaklaşık 250 mA’i 10 saat verebilmek demektir. Pildeki enerji gerilim ile kapasitenin çarpımıdır.' },
  { formula: 'W = V · Q', where: 'W: enerji (Wh, watt-saat) · V: gerilim (V) · Q: kapasite (Ah) · 1 Wh = 3600 J' },
  { box: 'tip', title: 'Depo benzetmesi', text: 'Kapasiteyi (mAh) bir depodaki su miktarı, çekilen akımı (mA) musluktan akan su gibi düşün: süre ≈ depo / akış. Gerilim ise suyun ne kadar yüksekten düştüğüdür. Enerji hem miktara hem yüksekliğe bağlıdır; bu yüzden gerilimleri farklı pilleri mAh ile değil, Wh ile karşılaştırırsın.' },
  {
    table: {
      head: ['Simülatördeki pil', 'Gerilim', 'İç direnç', 'Kapasite'],
      rows: [
        ['AA kalem pil', '1,5 V', '0,15 Ω', '2500 mAh'],
        ['AAA ince pil', '1,5 V', '0,25 Ω', '1000 mAh'],
        ['9 V kare pil', '9 V', '1,5 Ω', '500 mAh'],
        ['CR2032 düğme pil', '3 V', '15 Ω', '220 mAh'],
        ['Li-ion 18650', '3,7 V', '0,08 Ω', '3000 mAh'],
      ],
    },
  },
  { example: { title: 'Örnek 1: hangi pil daha çok enerji taşır?', q: `Bir AA pil (${fmt(AA_E, 1)} V, ${AA_C} mAh) ile bir 9 V pilin (${V9_C} mAh) enerjilerini karşılaştır. İkisinden de ${fmt(LOAD_I * 1000, 0)} mA çekilse kaçar saat dayanırlar?`, given: [`AA: ${fmt(AA_E, 1)} V, ${AA_C} mAh`, `9 V: ${V9_E} V, ${V9_C} mAh`, `I = ${fmt(LOAD_I * 1000, 0)} mA`], steps: [`mAh’i Ah’e çevir: ${AA_C} mAh = ${fmt(AA_C / 1000, 1)} Ah; ${V9_C} mAh = ${fmt(V9_C / 1000, 1)} Ah.`, `AA: W = ${fmt(AA_E, 1)} × ${fmt(AA_C / 1000, 1)} = ${fmt(AA_WH)} Wh = ${fmt(AA_J, 0)} J. 9 V: W = ${V9_E} × ${fmt(V9_C / 1000, 1)} = ${fmt(V9_WH)} Wh.`, `Süre = kapasite / akım: AA ${fmt(AA_C / 1000, 1)} / ${fmt(LOAD_I, 1)} = ${fmt(AA_H, 0)} saat; 9 V ${fmt(V9_C / 1000, 1)} / ${fmt(LOAD_I, 1)} = ${fmt(V9_H, 0)} saat.`], result: `Enerjiler yakın (${fmt(AA_WH)} Wh ile ${fmt(V9_WH)} Wh), ama aynı akımda AA ${fmt(AA_H / V9_H, 0)} kat uzun dayanır.`, verify: [AA_WH, 3.75, 0.001] } },
  { h: 'Seri bağlama' },
  { p: 'Bir pilin + ucu diğerinin − ucuna bağlanırsa gerilimler **toplanır**: iki AA → 3 V, dört AA → 6 V. 9 V’luk pilin içinde aslında altı küçük 1,5 V hücre seri bağlıdır.' },
  { formula: 'V_toplam = V₁ + V₂ + …', where: 'Seri bağlı pillerde kapasite (mAh) artmaz, aynı kalır. İç dirençler de toplanır.' },
  { p: 'Neden toplanır? Her pil yüke bir “basamak” daha enerji ekler; iki basamak çıkan iki basamak yükselir. Ama aynı yük iki pilin de içinden geçtiği için kapasite artmaz: ikisi birlikte aynı hızla boşalır.' },
  { fig: sketch(`${sym.battery(60, 55, '1,5 V')}${sym.battery(60, 115, '1,5 V')}${sym.wire([[60, 80], [60, 90]])}${sym.wire([[60, 30], [150, 30], [150, 73]])}${sym.lamp(150, 85)}${sym.wire([[150, 97], [150, 140], [60, 140]])}${sym.text(105, 162, 'seri: 3 V')}${sym.battery(240, 85, '1,5 V')}${sym.battery(300, 85, '')}${sym.wire([[240, 60], [240, 40], [360, 40], [360, 73]])}${sym.wire([[300, 60], [300, 40]])}${sym.lamp(360, 85)}${sym.wire([[360, 97], [360, 130], [240, 130], [240, 110]])}${sym.wire([[300, 110], [300, 130]])}${sym.dot(300, 40)}${sym.dot(300, 130)}${sym.text(300, 162, 'paralel: 1,5 V')}`, 380, 170), caption: 'Solda birinci pilin − ucu ikincinin + ucuna bağlı: gerilimler toplanır. Sağda + uçlar birlikte, − uçlar birlikte: gerilim aynı, kapasite iki kat.' },
  { h: 'Paralel bağlama' },
  { p: '+ uçlar birbirine, − uçlar birbirine bağlanırsa gerilim **aynı kalır** (1,5 V) ama pillerin toplam enerjisi ve verebileceği akım artar. Paralel bağlanan pillerin aynı tip ve aynı dolulukta olması gerekir; aksi halde biri diğerini şarj etmeye çalışır.' },
  { p: 'Neden iç direnç azalır? Yük akımı iki pilin arasında paylaşılır; her pilden akımın yalnızca yarısı geçer, dolayısıyla her birinin içinde kaybolan gerilim de yarıya iner. Bir kapıdan geçen kalabalığa ikinci bir kapı açmak gibi: aynı insan sayısı daha az sıkışarak geçer.' },
  { example: { title: 'Örnek 2: dört pil seri, iki pil paralel', q: `Elinde ${fmt(AA_E, 1)} V, ${fmt(AA_R, 2)} Ω iç dirençli, ${AA_C} mAh’lik AA piller var. (a) Dördü seri, (b) ikisi paralel bağlanırsa gerilim, toplam iç direnç ve kapasite ne olur?`, steps: [`(a) Seri: gerilimler toplanır, 4 × ${fmt(AA_E, 1)} = ${fmt(S4_E, 0)} V. İç dirençler de toplanır: 4 × ${fmt(AA_R, 2)} = ${fmt(S4_R, 1)} Ω. Kapasite ${AA_C} mAh kalır.`, `(b) Paralel: gerilim ${fmt(AA_E, 1)} V kalır. Akım iki pile bölündüğü için iç direnç yarıya iner: ${fmt(AA_R, 2)} / 2 ≈ ${fmt(P2_R, 3)} Ω. Kapasite toplanır: ${P2_C} mAh.`], result: `(a) ${fmt(S4_E, 0)} V, ${fmt(S4_R, 1)} Ω, ${AA_C} mAh; (b) ${fmt(AA_E, 1)} V, ≈ ${fmt(P2_R, 3)} Ω, ${P2_C} mAh. Simülatördeki “4×AA pil yuvası” modelinin değerleri de (a) ile aynıdır.`, verify: [S4_R, 0.6, 0.001] } },
  { h: 'İç direnç: gerçek pil' },
  { p: 'Gerçek bir pil, ideal bir gerilim kaynağı ile ona seri küçük bir **iç dirençten (r)** oluşur. Yük akım çektikçe bu iç dirençte gerilim düşer ve pilin uçlarındaki gerilim azalır.' },
  { formula: 'V_uç = E − I · r', where: 'E: pilin boştaki (açık devre) gerilimi · I: çekilen akım · r: iç direnç' },
  { p: 'Formül nereden geliyor? Pilin içindeki ideal kaynak E kadar gerilim üretir. Akım iç direnç r’den de geçmek zorundadır ve orada I · r kadar gerilim kaybolur; dışarıya kalan aradaki farktır. Akım sıfırsa kayıp da sıfırdır; bu yüzden voltmetre boştaki bir pilde tam E’yi gösterir. Yük bağlıyken akım hem R’den hem r’den geçer: I = E / (R + r).' },
  { fig: plot({ series: [{ fn: (i) => 3 - i * 0.3, label: 'iki AA (r = 0,3 Ω)' }, { fn: (i) => 9 - i * 1.5, label: '9 V pil (r = 1,5 Ω)', color: '#f59e0b' }], x0: 0, x1: 2, y0: 0, y1: 10, xlabel: 'Çekilen akım I (A)', ylabel: 'Uç gerilimi (V)' }), caption: 'İç direnç ne kadar büyükse akım arttıkça gerilim o kadar hızlı düşer.' },
  { example: { title: 'Örnek 3: uygulamadaki ampul tek pille', q: `Uygulamada iki AA pil ve ${AP_LAMP5} Ω’luk bir ampul kullanacaksın. Bir basamak geriden başla: ampulü tek bir AA pile (${fmt(AA_E, 1)} V, r = ${fmt(AA_R, 2)} Ω) bağlasan akım, ampulün gerilimi ve pilin ömrü ne olur?`, given: [`E = ${fmt(AA_E, 1)} V`, `r = ${fmt(AA_R, 2)} Ω`, `R = ${AP_LAMP5} Ω`, `Kapasite ${AA_C} mAh`], steps: [`I = E / (R + r) = ${fmt(AA_E, 1)} / ${fmt(AP_LAMP5 + AA_R, 2)} ≈ ${fmt(ONE_I * 1000, 1)} mA.`, `İç dirençteki kayıp: I · r ≈ ${fmt(ONE_I * AA_R, 3)} V. Ampulün gerilimi: ${fmt(AA_E, 1)} − ${fmt(ONE_I * AA_R, 3)} ≈ ${fmt(ONE_V, 3)} V.`, `Ömür ≈ ${AA_C} mAh / ${fmt(ONE_I * 1000, 1)} mA ≈ ${fmt(ONE_H, 1)} saat.`], result: `≈ ${fmt(ONE_I * 1000, 1)} mA, ampulde ≈ ${fmt(ONE_V, 2)} V, yaklaşık ${fmt(ONE_H, 0)} saat. Uygulamada iki pili seri bağlayınca aynı hesabı E ve r’yi ikiye katlayarak yapabilirsin.`, verify: [ONE_V, 1.478, 0.001] } },
  { box: 'life', text: 'Araba çalıştırılırken marş motoru yüzlerce amper çeker ve akünün gerilimi kısa süreliğine düşer; farların bir anlığına sönükleşmesi bundandır. 9 V pillerin iç direnci büyük olduğu için motor gibi büyük akım çeken yükler için uygun değildir.' },
  { h: 'Sık yapılan hatalar ve gerçek dünya' },
  { box: 'mistake', text: 'Yeni ve eski pili ya da farklı tip pilleri birlikte kullanmak. Seride zayıf pil önce biter ve zorlanır; paralelde dolu pil boş olanı şarj etmeye çalışır.' },
  { box: 'mistake', text: 'Boştaki gerilimine bakıp “pil dolu” demek. Yorgun pil boşta 1,5 V’a yakın görünebilir, ama iç direnci büyüdüğü için yük altında gerilimi çöker.' },
  { box: 'note', title: 'Simülatörde', text: `Simülatörde pil, ideal kaynak ile ona seri iç dirençtir; her kablo ${WIRE_MOHM} mΩ’dur. “Gerçekçi boşalma” kapalıyken pil hiç bitmez. Açıkken çekilen yük sayılır: doluluk düştükçe gerilim yavaşça azalır, iç direnç büyür, sona doğru gerilim hızla çöker. Gerçek pillerde kapasite büyük akımda ve soğukta azalır; bu etkiler simülatörde **modellenmez**.` },
  { recap: ['Kapasite mAh ile verilir; enerji W = V · Q.', 'Seri pillerde gerilimler ve iç dirençler **toplanır**, kapasite aynı kalır.', 'Paralelde gerilim aynı kalır, kapasite artar, iç direnç azalır.', 'Gerçek pil = ideal kaynak + **iç direnç**; uç gerilimi **V = E − I·r**.', 'Büyük akımda iç dirençteki kayıp artar; 9 V pil bu yüzden motor gibi yüklere uygun değildir.'] },
  {
    check: [
      { q: `Üç Li-ion hücre (${fmt(CHK_LI, 1)} V) seri bağlanırsa toplam gerilim kaç volt olur?`, a: `3 × ${fmt(CHK_LI, 1)} = ${fmt(3 * CHK_LI, 1)} V. Seride gerilimler toplanır.` },
      { q: 'Boştaki bir pile voltmetre bağlayınca neden tam E değerini okursun?', a: 'Voltmetre neredeyse akım çekmez; I ≈ 0 olunca iç dirençteki kayıp I·r de sıfıra yakındır.' },
      { q: `İç direnci ${fmt(CHK_R9, 1)} Ω olan 9 V’luk pilden ${CHK_I} A çekilirse uç gerilimi ne olur?`, a: `V = 9 − ${CHK_I} × ${fmt(CHK_R9, 1)} = ${fmt(9 - CHK_I * CHK_R9, 0)} V. Gerilimin üçte biri pilin içinde kaybolur.` },
      { q: '2500 mAh’lik bir pil 500 mA çeken bir cihazı yaklaşık kaç saat çalıştırır?', a: '2500 / 500 = 5 saat (ideal durumda; gerçekte büyük akımda biraz daha kısa).' },
    ],
  },
];

export const THEORY = {
  'l1-elektrik': T11,
  'l1-kisadevre': T12,
  'l1-multimetre': T13,
  'l1-direnc': T14,
  'l1-pil': T15,
};
