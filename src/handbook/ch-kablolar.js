// Elektrikçinin El Kitabı — Kablolar ve kesit seçimi
import { svg, wire, text, small, legend } from './draw.js';
import { plot } from '../lessons/kit.js';
const fmt = (v, d = 1) => v.toFixed(d).replace('.', ',');

// ---------------------------------------------------------------- veriler
// IEC 60364-5-52 (TS HD 60364-5-52) tabanlı yaygın değerler: bakır iletken, PVC yalıtım (70 °C), ortam 30 °C.
const SEC = [1.5, 2.5, 4, 6, 10, 16, 25, 35, 50];
const IZ = {
  A1: { 2: [14.5, 19.5, 26, 34, 46, 61, 80, 99, 119], 3: [13.5, 18, 24, 31, 42, 56, 73, 89, 108] },
  B2: { 2: [16.5, 23, 30, 38, 52, 69, 90, 111, 133], 3: [15, 20, 27, 34, 46, 62, 80, 99, 118] },
  C: { 2: [19.5, 27, 36, 46, 63, 85, 112, 138, 168], 3: [17.5, 24, 32, 41, 57, 76, 96, 119, 144] },
};
const izOf = (m, n, a) => IZ[m][n][SEC.indexOf(a)];
const sNum = (a) => String(a).replace('.', ',');
const KT = [[10, 1.22], [15, 1.17], [20, 1.12], [25, 1.06], [30, 1.0], [35, 0.94], [40, 0.87], [45, 0.79], [50, 0.71], [55, 0.61], [60, 0.5]];
const KG = [[1, 1.0, 1.0], [2, 0.8, 0.85], [3, 0.7, 0.79], [4, 0.65, 0.75], [5, 0.6, 0.73], [6, 0.57, 0.72], [7, 0.54, 0.72], [8, 0.52, 0.71], [9, 0.5, 0.7], [12, 0.45, 0.7], [16, 0.41, 0.7], [20, 0.38, 0.7]];
const KAPPA = 56;
const STD_MCB = [6, 10, 13, 16, 20, 25, 32, 40, 50, 63, 80, 100, 125];

// Gerilim düşümü (yüzde)
const du1 = (L, I, A, cos = 1, k = KAPPA, U = 230) => (200 * L * I * cos) / (k * A * U);
const du3 = (L, I, A, cos = 1, k = KAPPA, U = 400) => (100 * Math.sqrt(3) * L * I * cos) / (k * A * U);

// Örnek 1: kesit seçimi (düzeltme katsayılarıyla)
const e1 = { P: 3600, U: 230 };
e1.Ib = e1.P / e1.U;
e1.In = STD_MCB.find((x) => x >= e1.Ib);
e1.kt = 0.94;
e1.kg = 0.7;
e1.iz25 = izOf('B2', 2, 2.5);
e1.iz25d = e1.iz25 * e1.kt * e1.kg;
e1.iz4 = izOf('B2', 2, 4);
e1.iz4d = e1.iz4 * e1.kt * e1.kg;
e1.need = e1.In / (e1.kt * e1.kg);

// Örnek 2: gerilim düşümü tek faz
const e2 = { L: 40, I: 16, A: 2.5 };
e2.pct = du1(e2.L, e2.I, e2.A);
e2.V = (e2.pct / 100) * 230;
e2.pct4 = du1(e2.L, e2.I, 4);
e2.Amin3 = (200 * e2.L * e2.I) / (KAPPA * 3 * 230);

// Örnek 3: üç faz motor hattı
const e3 = { P: 15000, cos: 0.85, eta: 1, L: 60 };
e3.I = e3.P / (Math.sqrt(3) * 400 * e3.cos);
e3.In = 32;
e3.izC6 = izOf('C', 3, 6);
e3.pct6 = du3(e3.L, e3.I, 6, e3.cos);
e3.pct4 = du3(e3.L, e3.I, 4, e3.cos);
e3.izC4 = izOf('C', 3, 4);

// Örnek 4: kısa devre dayanımı
const e4 = { k: 115, S: 2.5, Ik: 1000 };
e4.t = ((e4.k * e4.S) / e4.Ik) ** 2;
e4.t15 = ((e4.k * 1.5) / 3000) ** 2;

// Şekil 4 eğimi: 16 A tek faz, cosφ = 1
const slope25 = du1(1, 16, 2.5);
const L3pct25 = 3 / slope25;

// ---------------------------------------------------------------- şekil yardımcıları
const circ = (cls, x, y, r) => `<circle class="${cls}" cx="${x}" cy="${y}" r="${r}"/>`;
const strands = (x, y, r, n, rr) => {
  let s = '';
  for (let i = 0; i < n; i++) s += `<circle class="sk-d" cx="${(x + r * Math.cos((2 * Math.PI * i) / n)).toFixed(1)}" cy="${(y + r * Math.sin((2 * Math.PI * i) / n)).toFixed(1)}" r="${rr}"/>`;
  return s;
};
const core = (kind, x, y, r = 9) => (kind === 'PE' ? `<circle class="w-PEy" cx="${x}" cy="${y}" r="${r}"/><circle class="w-PE" cx="${x}" cy="${y}" r="${r}"/>` : `<circle class="w-${kind}" cx="${x}" cy="${y}" r="${r}"/>`) + `<circle class="sk-d" cx="${x}" cy="${y}" r="${r - 4.5}"/>`;

// Şekil 1: iletken sınıfları ve kablo yapısı
const fig1 = svg(
  [
    // sınıf 1
    circ('sk-s', 60, 80, 30),
    `<circle class="sk-d" cx="60" cy="80" r="17"/>`,
    text(60, 135, 'Sınıf 1'),
    small(60, 149, 'som (tek tel)'),
    small(60, 161, '-U, NYA'),
    // sınıf 2
    circ('sk-s', 160, 80, 30),
    `<circle class="sk-d" cx="160" cy="80" r="6"/>`,
    strands(160, 80, 12, 6, 6),
    text(160, 135, 'Sınıf 2'),
    small(160, 149, 'çok telli (kalın)'),
    small(160, 161, '-R, kalın kesit'),
    // sınıf 5
    circ('sk-s', 260, 80, 30),
    strands(260, 80, 3, 5, 2.2),
    strands(260, 80, 8, 11, 2.2),
    strands(260, 80, 13, 17, 2.2),
    text(260, 135, 'Sınıf 5'),
    small(260, 149, 'ince çok telli'),
    small(260, 161, '-K, -F (NYAF)'),
    // çok damarlı kablo
    circ('sk-s', 420, 80, 42),
    circ('sk-s hb-dash', 420, 80, 34),
    core('L1', 406, 72),
    core('N', 434, 72),
    core('PE', 420, 96),
    text(420, 135, 'Çok damarlı kablo'),
    small(420, 149, 'damar + dolgu + kılıf'),
    small(420, 161, 'NYM (NVV), NYY, TTR'),
    small(60, 30, 'iletken: dolu'),
    small(160, 30, 'yalıtım: dış halka'),
    small(420, 30, 'dış kılıf / dolgu (kesik)'),
  ].join(''),
  500,
  175,
);

// Şekil 2: renk kodları
const fig2 = svg(
  [
    text(20, 22, 'TS HD 308 iletken renkleri', 'start'),
    wire('L1', [[20, 45], [170, 45]]), text(180, 49, 'L1 kahverengi (tek fazda L)', 'start'),
    wire('L2', [[20, 70], [170, 70]]), text(180, 74, 'L2 siyah', 'start'),
    wire('L3', [[20, 95], [170, 95]]), text(180, 99, 'L3 gri', 'start'),
    wire('N', [[20, 120], [170, 120]]), text(180, 124, 'N mavi (açık mavi)', 'start'),
    wire('PE', [[20, 145], [170, 145]]), text(180, 149, 'PE yeşil-sarı (yalnız koruma)', 'start'),
    // 3 damarlı
    circ('sk-s', 70, 205, 28),
    core('L1', 58, 198, 8), core('N', 82, 198, 8), core('PE', 70, 219, 8),
    small(70, 248, '3 damarlı: L, N, PE'),
    // 5 damarlı
    circ('sk-s', 210, 205, 32),
    core('L1', 196, 190, 8), core('L2', 224, 190, 8), core('L3', 233, 214, 8), core('N', 210, 228, 8), core('PE', 187, 214, 8),
    small(210, 252, '5 damarlı: L1 L2 L3 N PE'),
    small(390, 190, 'Eski tesislerde fazda siyah,', 'middle'),
    small(390, 203, 'kırmızı, kahverengi; nötrde gri', 'middle'),
    small(390, 216, 'ya da mavi görülebilir.', 'middle'),
    small(390, 235, 'Renge güvenme: ölç, işaretle.', 'middle'),
  ].join(''),
  500,
  262,
);

// Şekil 3: döşeme yöntemleri
const panel = (x, title, sub, inner) => `<rect class="sk-s hb-dash" x="${x}" y="22" width="96" height="120" rx="4"/>${text(x + 48, 160, title)}${small(x + 48, 174, sub)}${inner}`;
const fig3 = svg(
  [
    // A1: yalıtımlı duvar içinde boruda tek damarlar
    panel(8, 'A1', 'yalıtımlı duvarda', `<rect class="hb-zone" x="12" y="26" width="88" height="112"/><circle class="sk-s" cx="56" cy="82" r="16"/>${core('L1', 49, 78, 5)}${core('N', 63, 78, 5)}${core('PE', 56, 90, 5)}${small(56, 40, 'ısı yalıtımı')}`),
    // B1: duvarda boruda tek damarlar
    panel(112, 'B1', 'boruda tek damar', `<rect class="hb-fill" x="116" y="26" width="16" height="112"/><circle class="sk-s" cx="152" cy="82" r="16"/>${core('L1', 145, 78, 5)}${core('N', 159, 78, 5)}${core('PE', 152, 90, 5)}`),
    // B2: boruda çok damarlı kablo
    panel(216, 'B2', 'boruda kablo', `<rect class="hb-fill" x="220" y="26" width="16" height="112"/><circle class="sk-s" cx="264" cy="82" r="20"/><circle class="sk-s" cx="264" cy="82" r="14"/>${core('L1', 258, 78, 4.5)}${core('N', 270, 78, 4.5)}${core('PE', 264, 89, 4.5)}`),
    // C: duvar üstüne kelepçeli kablo
    panel(320, 'C', 'duvara kelepçeli', `<rect class="hb-fill" x="324" y="26" width="16" height="112"/><circle class="sk-s" cx="355" cy="82" r="14"/>${core('L1', 349, 78, 4.5)}${core('N', 361, 78, 4.5)}${core('PE', 355, 89, 4.5)}<path class="sk-s" d="M340 64 H352 M340 100 H352"/>`),
    // D: toprakta
    panel(424, 'D', 'toprakta / boruda', `<path class="sk-s" d="M428 44 H516"/><rect class="hb-zone" x="428" y="45" width="88" height="93"/><circle class="sk-s" cx="472" cy="106" r="14"/>${core('L1', 466, 102, 4.5)}${core('N', 478, 102, 4.5)}${core('PE', 472, 113, 4.5)}${small(472, 38, 'zemin')}`),
  ].join(''),
  528,
  184,
);

// Şekil 4: mesafe – gerilim düşümü
const fig4 = plot({
  series: [
    { fn: (L) => du1(L, 16, 1.5), label: '1,5 mm²' },
    { fn: (L) => du1(L, 16, 2.5), label: '2,5 mm²' },
    { fn: (L) => du1(L, 16, 4), label: '4 mm²' },
    { fn: (L) => du1(L, 16, 6), label: '6 mm²' },
  ],
  x0: 0,
  x1: 60,
  y0: 0,
  y1: 10,
  xlabel: 'Hat uzunluğu L (m) — tek faz, 16 A, cos φ = 1',
  ylabel: 'ΔU (%)',
  hlines: [{ y: 3, label: '%3' }, { y: 5, label: '%5' }],
  marks: [{ x: L3pct25, y: 3, label: `${fmt(L3pct25, 0)} m` }],
  w: 480,
  h: 230,
});

// Şekil 5: toprak altı kablo kanalı kesiti
const fig5 = svg(
  [
    `<path class="sk-s" d="M20 40 H140 M300 40 H440"/>`,
    `<path class="sk-s" d="M140 40 V210 H300 V40"/>`,
    `<rect class="hb-zone" x="141" y="150" width="158" height="59"/>`,
    `<path class="sk-s hb-dash" d="M300 190 H326"/>`,
    small(330, 186, 'elenmiş kum', 'start'),
    small(330, 198, '(altta ve üstte ~10 cm)', 'start'),
    circ('sk-s', 200, 178, 11), core('L1', 197, 176, 3.5), core('N', 203, 176, 3.5),
    circ('sk-s', 240, 178, 11), core('L2', 237, 176, 3.5), core('L3', 243, 176, 3.5),
    `<rect class="sk-s" x="160" y="140" width="120" height="8"/>`,
    small(330, 148, 'koruma (tuğla / plaka)', 'start'),
    `<path class="sk-s hb-dash" d="M282 144 H324"/>`,
    `<path class="w-ctl" d="M150 85 H290"/>`,
    small(330, 89, 'ikaz (uyarı) bandı', 'start'),
    `<path class="sk-s hb-dash" d="M292 85 H324"/>`,
    small(220, 115, 'sıkıştırılmış dolgu toprağı'),
    `<path class="sk-s" d="M110 40 V178 M104 40 H116 M104 178 H116"/>`,
    text(100, 112, 'derinlik', 'end'),
    small(100, 125, '(projeye göre)', 'end'),
    small(80, 32, 'zemin', 'middle'),
  ].join(''),
  460,
  222,
);

// Şekil 6: uç hazırlama — soyma ve yüksük
const fig6 = svg(
  [
    // çıplak soyulmuş damar
    `<rect class="sk-s" x="30" y="40" width="190" height="18" rx="3"/>`,
    small(125, 34, 'damar yalıtımı'),
    `<path class="w-L1" d="M30 49 H220"/>`,
    `<path class="sk-s" d="M220 45 H272 M220 53 H272 M272 45 V53"/>`,
    `<path class="sk-s" d="M220 70 V78 M272 70 V78 M220 74 H272"/>`,
    small(246, 90, 'soyma boyu'),
    small(246, 102, '(klemens üzerindeki ölçü)'),
    // yüksüklü uç
    `<rect class="sk-s" x="30" y="130" width="150" height="18" rx="3"/>`,
    `<path class="w-L1" d="M30 139 H180"/>`,
    `<path class="sk-s" d="M180 131 L196 133 V145 L180 147"/>`,
    `<rect class="sk-s" x="196" y="133" width="62" height="12"/>`,
    `<path class="sk-s hb-dash" d="M206 133 V145 M216 133 V145 M226 133 V145 M236 133 V145 M246 133 V145"/>`,
    small(110, 124, 'ince telli (sınıf 5) damar'),
    small(188, 164, 'yaka', 'end'),
    small(204, 164, 'sıkılmış yüksük', 'start'),
    text(330, 52, 'Çıplak bakır klemensin', 'start'),
    text(330, 66, 'dışına taşmamalı.', 'start'),
    text(330, 140, 'Yüksük boyu klemensin', 'start'),
    text(330, 154, 'derinliğine uygun seçilir.', 'start'),
  ].join(''),
  520,
  180,
);

// ---------------------------------------------------------------- tablolar
const izRows = SEC.map((a, i) => [sNum(a), sNum(IZ.A1[2][i]), sNum(IZ.A1[3][i]), sNum(IZ.B2[2][i]), sNum(IZ.B2[3][i]), sNum(IZ.C[2][i]), sNum(IZ.C[3][i])]);
const ktRows = KT.map(([t, k]) => [`${t} °C`, fmt(k, 2)]);
const kgRows = KG.map(([n, a, b]) => [String(n), fmt(a, 2), fmt(b, 2)]);

const duTable = [1.5, 2.5, 4, 6, 10].map((a) => [
  sNum(a),
  fmt(3 / du1(1, 10, a), 0),
  fmt(3 / du1(1, 16, a), 0),
  fmt(5 / du1(1, 16, a), 0),
  fmt(5 / du3(1, 16, a), 0),
]);

export default {
  sections: [
    {
      id: 'iletken-yapi',
      title: 'İletken malzeme ve kablo yapısı',
      blocks: [
        { p: 'Kablo, elektrik tesisatının damarıdır. Sigortayı, anahtarı, prizi ne kadar iyi seçersen seç, kablo yanlışsa tesisat ya ısınır ya gerilim düşer ya da ilk kısa devrede yalıtım erir. Bu bölümde kablonun neden yapıldığını, kodlarını nasıl okuyacağını, hangi akımı taşıyabileceğini, uzun hatta ne kadar gerilim kaybettireceğini ve sahada nasıl döşenip uçlandırılacağını adım adım göreceğiz. Hesapların hepsi 230/400 V, 50 Hz şebekeye göredir.' },
        { h: 'Bakır mı, alüminyum mu?' },
        { p: 'İç tesisatta iletken neredeyse her zaman **bakırdır**. Bakırın özgül iletkenliği yaklaşık κ = 56 m/(Ω·mm²) (20 °C), alüminyumunki yaklaşık 35 m/(Ω·mm²) civarındadır. Yani aynı direnci elde etmek için alüminyumda kesiti yaklaşık 1,6 kat büyütmen gerekir. Alüminyum hafif ve ucuzdur; bu yüzden şebeke havai hatlarında, büyük kesitli besleme kablolarında ve bazı kolon hatlarında kullanılır. Ama alüminyum yüzeyi hızla oksitlenir, oksit tabakası yalıtkandır; ayrıca vida altında zamanla "akar" (soğuk akma), sıkılığı kaybolur. Bu nedenle küçük kesitli alüminyum, konut iç tesisatında artık tercih edilmez.' },
        { table: { head: ['Özellik', 'Bakır (Cu)', 'Alüminyum (Al)'], rows: [
          ['İletkenlik κ (20 °C)', '≈ 56 m/(Ω·mm²)', '≈ 35 m/(Ω·mm²)'],
          ['Aynı direnç için kesit', '1 kat', '≈ 1,6 kat'],
          ['Ağırlık (aynı kesit)', 'ağır', '≈ üçte biri'],
          ['Bağlantı', 'kolay, vida altında kararlı', 'oksit ve soğuk akma: özel pabuç, gres, tork kontrolü'],
          ['Tipik yer', 'iç tesisat, pano, motor hatları', 'büyük kesitli besleme, şebeke, havai hat'],
          ['Kısa devre katsayısı k (PVC)', '115', '76'],
        ] } },
        { h: 'Som, çok telli, ince çok telli: iletken sınıfları' },
        { p: 'İletkenin kaç telden oluştuğu esnekliğini belirler. Standart (TS EN 60228) iletkenleri **sınıflara** ayırır. Sahada en çok üçünü görürsün:' },
        { list: [
          '**Sınıf 1 – som (tek telli):** tek, dolu bakır tel. Ucuz, klemense iyi oturur, borudan rahat itilir. Ama sık bükülürse kırılır. Sabit tesisatta, boru içinde ve buat arasında kullanılır. Kod sonu çoğunlukla `-U` (yuvarlak som).',
          '**Sınıf 2 – çok telli:** 7 ya da daha fazla kalınca tel. 10 mm² ve üzeri kesitlerde, besleme ve kolon hatlarında yaygındır. Kod sonu `-R`.',
          '**Sınıf 5 – ince çok telli (esnek):** çok sayıda ince tel. Pano içi bağlantı, makine, cihaz kordonu, titreşimli yerler. Kod sonu `-K` (sabit tesis için esnek) ya da `-F` (kordon). Ucuna **mutlaka yüksük** takılır.',
          '**Sınıf 6:** daha da ince telli, kaynak kabloları gibi çok esnek uygulamalar.',
        ] },
        { fig: fig1, caption: 'İletken sınıfları ve çok damarlı bir kablonun kesiti. Tel sayısı arttıkça esneklik artar, ama ucun hazırlanması (yüksük) önem kazanır.' },
        { p: 'Bir kablo üç ana katmandan oluşur: **iletken** (akımı taşır), **damar yalıtımı** (iletkeni diğer damarlardan ayırır, rengini taşır) ve **dış kılıf** (mekanik koruma ve nem bariyeri). Çok damarlı kablolarda damarlar arasında bir **dolgu** bulunur; NYM tipi kablolarda bu dolgu kolayca sıyrılan bir kauçuk karışımıdır. Tek damarlı iletkenlerde (NYA, NYAF) dış kılıf yoktur; bu yüzden **mutlaka boru, kanal ya da pano içinde** kullanılırlar.' },
        { h: 'Yalıtım malzemesi ve sıcaklık' },
        { p: 'Kablonun taşıyabileceği akımı aslında iletken değil, **yalıtım** belirler. Akım iletkeni ısıtır; yalıtım bu sıcaklığa dayanabildiği sürece sorun yoktur. PVC yalıtımlı kablolar sürekli **70 °C** iletken sıcaklığına, çapraz bağlı polietilen (XLPE, kodda `2X`) yalıtımlılar **90 °C**’ye göre tasarlanır. Bu yüzden aynı kesitteki XLPE kablo daha fazla akım taşır ve kısa devrede daha dayanıklıdır. Kauçuk (EPR, `R`) esnek ve soğuğa dayanıklıdır; şantiye ve seyyar kablolarda tercih edilir.' },
        { table: { head: ['Yalıtım', 'Kod harfi', 'Sürekli iletken sıcaklığı', 'Kısa devrede izin verilen', 'Not'], rows: [
          ['PVC', 'Y (VDE), V (HD)', '70 °C', '160 °C', 'en yaygın, ucuz; yanınca halojenli duman'],
          ['XLPE', '2X', '90 °C', '250 °C', 'daha yüksek akım, yeraltı ve besleme'],
          ['Kauçuk (EPR)', 'R', '60–90 °C (tipe göre)', '200–250 °C', 'esnek, soğuğa dayanıklı'],
          ['Halojensiz poliolefin', 'H, Z1', '70–90 °C', 'tipe göre', 'az duman, korozif gaz yok'],
        ] } },
        { box: 'note', text: 'Tablodaki sıcaklıklar kablo standartlarındaki yaygın değerlerdir. Belirli bir ürünün değerini her zaman üreticinin veri sayfasından doğrula.' },
        { box: 'mistake', text: 'Esnek (sınıf 5) iletkeni yüksüksüz vidalı klemense sıkmak. Teller vida altında dağılır, bir kısmı kesilir, temas yüzeyi küçülür; zamanla gevşer ve ısınır. Pano yangınlarının önemli bir kısmı böyle başlar.' },
      ],
    },
    {
      id: 'tip-kodlari',
      title: 'Kablo tipleri ve kodların okunması',
      blocks: [
        { p: 'Sahada aynı kabloya üç farklı ad verildiğini duyarsın: eski Alman (VDE) kodu, uyumlaştırılmış Avrupa (HD 361) kodu ve Türkiye’de alışılmış ad. Örneğin "NYA", "H07V-U" ve sahadaki adıyla "tek damarlı som kablo" aynı şeydir. Malzeme listesi yazarken ve proje okurken bu kodları ayırt edebilmen gerekir.' },
        { h: 'Uyumlaştırılmış (HD 361) kodu nasıl okunur?' },
        { p: 'Örnek: **H07V-K 1×2,5**. Soldan sağa: `H` uyumlaştırılmış tip; `07` anma gerilimi 450/750 V (`05` olsaydı 300/500 V); `V` PVC yalıtım; tire sonrası `K` sabit tesis için ince çok telli iletken; `1×2,5` bir damar, 2,5 mm². Kordonlarda damar sayısının yanında `G` (yeşil-sarı damar var) ya da `X` (yok) harfi görülür: **H05VV-F 3G1,5** = 300/500 V, PVC yalıtım, PVC kılıf, esnek, 3 damarlı ve biri yeşil-sarı, 1,5 mm².' },
        { table: { head: ['Harf / grup', 'Anlamı'], rows: [
          ['H', 'uyumlaştırılmış Avrupa tipi'],
          ['03 / 05 / 07', '300/300 V / 300/500 V / 450/750 V'],
          ['V', 'PVC (yalıtım ya da kılıf)'],
          ['R', 'kauçuk yalıtım'],
          ['N', 'polikloropren (neopren) kılıf'],
          ['Z1', 'halojensiz termoplastik'],
          ['-U / -R', 'som yuvarlak / çok telli yuvarlak iletken'],
          ['-K / -F', 'sabit tesis için esnek / kordon tipi esnek'],
          ['G / X', 'yeşil-sarı damar var / yok'],
        ] } },
        { h: 'VDE tipi kodlar' },
        { p: 'Türkiye’de en çok bilinen kodlar Alman kökenlidir: `N` normlara uygun tip; `Y` PVC; `A` tek damarlı (iletken); `F` ince telli; `M` hafif kılıflı (sıva altı/üstü); `YY` PVC yalıtım + PVC kılıf; `2X` XLPE; `H` halojensiz; `C` konsantrik iletken (ekran). Böylece **NYY** "PVC yalıtımlı, PVC kılıflı, 0,6/1 kV, yeraltına uygun kablo", **N2XH** "XLPE yalıtımlı, halojensiz kılıflı, 0,6/1 kV kablo" anlamına gelir. Türkçe TS kodlarında PVC için `V` kullanılır; bu yüzden NYM kablonun karşılığı **NVV** olarak geçer.' },
        { table: { head: ['Tip (sahada denen)', 'Eşdeğer / açıklama', 'Gerilim', 'Nerede kullanılır', 'Nerede kullanılmaz'], rows: [
          ['NYA', 'H07V-U (som) / H07V-R (çok telli)', '450/750 V', 'boru ve kanal içinde sabit tesisat, pano içi', 'boru dışında açıkta, toprakta'],
          ['NYAF', 'H07V-K (ince çok telli)', '450/750 V', 'pano içi, boruda esnek bağlantı, titreşimli yerler', 'korumasız açıkta'],
          ['NYM (NVV)', 'PVC yalıtım, PVC kılıf, çok damarlı', '300/500 V', 'sıva altı/üstü, kuru ve nemli iç mekân', 'doğrudan toprak altı, sürekli hareketli yer'],
          ['NYY', 'PVC/PVC, sağlam kılıf', '0,6/1 kV', 'toprak altı, dış mekân, besleme, kablo tavası', 'esneklik isteyen bağlantılar'],
          ['N2XH', 'XLPE yalıtım, halojensiz kılıf', '0,6/1 kV', 'kaçış yolları, kamu binaları, tünel, kalabalık yerler', '—'],
          ['NHXMH', 'halojensiz yalıtım ve kılıf, NYM benzeri', '300/500 V', 'hastane, okul, AVM gibi binaların iç tesisatı', 'toprak altı'],
          ['H05VV-F (TTR)', 'PVC kordon, ince telli', '300/500 V', 'ev aletleri, uzatma kabloları, seyyar bağlantılar', 'sabit sıva altı tesisat, dış mekân sürekli'],
          ['H07RN-F', 'kauçuk yalıtım, neopren kılıf', '450/750 V', 'şantiye, dış mekân seyyar, motor ve pompa bağlantısı', '—'],
          ['Yangına dayanıklı (ör. FE180, E30/E90)', 'yanarken belirli süre işlev gören', 'tipe göre', 'acil aydınlatma, yangın pompası, duman tahliyesi, alarm', 'sıradan devreler (gereksiz maliyet)'],
        ] } },
        { box: 'tip', title: 'Malzeme listesinde kod yaz', text: 'Müşteriye "3×2,5 kablo" demek yetmez. "NYM 3×2,5 mm²" ya da "H07V-U 2,5 mm² kahverengi" yaz. Böylece aynı fiyata daha ince kılıflı ya da kesiti eksik kablo gelmesini önlersin. Ruloyu teslim alırken kılıf üzerindeki baskıyı oku: tip, kesit, gerilim ve standart yazmalıdır.' },
        { h: 'Halojensiz ve yangına dayanıklı kablolar arasındaki fark' },
        { p: 'Bu ikisi sık karıştırılır. **Halojensiz** (kodda `H` ya da `Z1`) kablo yandığında az ve klor içermeyen duman çıkarır; insanların kaçışını kolaylaştırır, elektronik cihazları korozif gazdan korur. Ama yangında yalıtım yine yanar, devre kesilir. **Yangına dayanıklı** kablo ise yangın sırasında belirli bir süre (örneğin 90 ya da 180 dakika) devreyi çalışır durumda tutar; acil aydınlatma, yangın pompası, duman egzozu, yangın asansörü gibi yangın anında çalışması gereken sistemler için kullanılır. Yangına dayanıklılık yalnız kabloyla değil, **kelepçe ve taşıyıcı sistemle birlikte** sağlanır; plastik kelepçeyle tutturulmuş yangına dayanıklı kablo yangında düşer ve işe yaramaz.' },
        { box: 'note', text: 'Binalarda kullanılacak kabloların yangın tepki sınıfları (ör. Eca, Dca, Cca, B2ca ve duman, damlama, asitlik ekleri) yapı malzemeleri ve yangından korunma mevzuatıyla belirlenir. Hangi binada hangi sınıfın zorunlu olduğunu projeden ve yürürlükteki yönetmeliğin güncel sürümünden kontrol et.' },
        { box: 'mistake', text: 'TTR (H05VV-F) kordonunu sıva altına gömmek ya da duvardan duvara sabit tesisat olarak kullanmak. Kordon esnek kullanım içindir; sabit tesisatta NYM ya da boru içinde NYA kullanılır. Ayrıca uzatma kablosunu makaraya sarılı haliyle yüksek akımda kullanma: sarılı kablo ısısını atamaz ve erir.' },
      ],
    },
    {
      id: 'renkler',
      title: 'Renk kodları ve damar tanıma',
      blocks: [
        { p: 'Renk kodu, bir sonraki elektrikçiyle konuşmanın yoludur. Tesisatı sen yapmış olsan bile yıllar sonra o panoyu açan kişi renge bakarak karar verir. **TS HD 308** standardına göre renkler şöyledir:' },
        { fig: fig2, caption: 'TS HD 308 renkleri ve tipik kablo damar düzenleri. Yeşil-sarı damar yalnız koruma iletkeni (PE) için kullanılır.' },
        { table: { head: ['İletken', 'Renk', 'Kısaltma', 'Açıklama'], rows: [
          ['Faz 1 (tek fazda faz)', 'kahverengi', 'L1 / L', 'tek fazlı devrelerde faz damarı'],
          ['Faz 2', 'siyah', 'L2', 'üç fazlı devrelerde'],
          ['Faz 3', 'gri', 'L3', 'üç fazlı devrelerde'],
          ['Nötr', 'mavi', 'N', 'başka iş için kullanılmaz'],
          ['Koruma iletkeni', 'yeşil-sarı', 'PE', 'yalnız koruma; asla faz ya da nötr olmaz'],
          ['PEN (birleşik)', 'yeşil-sarı + uçlarda mavi işaret (ya da tersi)', 'PEN', 'TN-C kısımlarında, yeterli kesitte'],
        ] } },
        { h: 'Kurallar' },
        { list: [
          '**Yeşil-sarı damar yalnız koruma iletkenidir.** Hiçbir koşulda faz, nötr ya da anahtar dönüşü olarak kullanılmaz.',
          '**Mavi damar nötr içindir.** Devrede nötr yoksa (örneğin üç fazlı motor) mavi damar faz olarak kullanılabilir; ama bu durumda uçları kahverengi/siyah makaron ya da bantla kalıcı şekilde işaretlenir. Mümkünse bundan kaçın.',
          '**Anahtar dönüşü** (anahtardan lambaya giden anahtarlı faz) faz rengi ister. Vavien arası gezgin damarlar için siyah ve gri de kullanılabilir; önemli olan tutarlı ve belgelenmiş olmasıdır.',
          '**Tek damarlı iletkenlerle çalışırken** her renkten yeterli rulo al. "Mavi bitti, siyahla devam" demek, ileride birini çarpacak bir tuzak kurmaktır.',
        ] },
        { h: 'Eski tesislerde renkler' },
        { p: 'Renklerin uyumlaştırılmasından önceki tesislerde faz için siyah, kırmızı ya da kahverengi; nötr için gri ya da açık mavi kullanıldığına rastlarsın. Çok eski binalarda koruma iletkeni hiç yoktur ya da prizdeki toprak ucu nötre köprülenmiştir (bu tehlikeli uygulamanın nedenini **Topraklama** bölümünde göreceksin). Bu yüzden eski tesiste renge bakarak karar verme:' },
        { steps: [
          'Devreyi kapat, kilitle, etiketle; gerilim olmadığını iki kutuplu test cihazıyla doğrula (bkz. **İş güvenliği** bölümü).',
          'Damarları buat ve pano tarafında birbirine göre ölç; süreklilikle hangi ucun hangi uca gittiğini bul.',
          'Gerekirse devreyi enerjilendirip yetkili ve korunmuş olarak faz-nötr-toprak arası gerilimleri ölç (L-N ≈ 230 V, L-PE ≈ 230 V, N-PE ≈ birkaç volt).',
          'Bulduğun her ucu renkli makaron ya da etiketle işaretle; değişikliği tesisat şemasına yaz.',
        ] },
        { box: 'warn', text: 'Kontrol kalemi (tornavida tipi faz kalemi) tek başına güvenilir değildir: kopuk nötr fazla aynı potansiyelde olabilir, kalem nötrde de yanar; tersine, kalem yanmadığı halde gerilim olabilir. Gerilim yokluğunu her zaman iki kutuplu gerilim test cihazıyla, önce bilinen bir kaynakta deneyerek doğrula.' },
        { box: 'tip', text: 'Üç fazlı panolarda faz sırasını (L1-L2-L3) renk sırasıyla aynı tut: kahverengi-siyah-gri. Motor dönüş yönü ve faz dengelemesi kontrolünde büyük kolaylık sağlar.' },
      ],
    },
    {
      id: 'akim-kapasitesi',
      title: 'Akım taşıma kapasitesi ve düzeltme katsayıları',
      blocks: [
        { p: 'Bir kablonun taşıyabileceği akım (**Iz**) yalnız kesitine bağlı değildir. Aynı 2,5 mm² kablo, duvara açıkta kelepçelenmişken rahatça soğur; ısı yalıtımlı bir duvarın içinde, beş başka kabloyla aynı boruda ise çok daha az akım taşıyabilir. Bu yüzden standartlar akım değerlerini **döşeme yöntemine** göre verir. Aşağıdaki değerler IEC 60364-5-52 (TS HD 60364-5-52) tablolarındaki yaygın değerlerdir: bakır iletken, PVC yalıtım (70 °C), ortam sıcaklığı 30 °C, tek devre.' },
        { h: 'Döşeme yöntemleri' },
        { fig: fig3, caption: 'Başlıca döşeme yöntemleri (koyu şerit: duvar yüzeyi): A1 ısı yalıtımlı duvarda boru içinde, B1 duvarda boruda tek damarlar, B2 boruda çok damarlı kablo, C duvara doğrudan tutturulmuş kablo, D toprak altı.' },
        { list: [
          '**A1:** Isı yalıtımlı duvar içinde boru içindeki tek damarlı iletkenler. En kötü soğuma; en düşük akım. Mantolama yapılmış dış duvarda, alçıpan bölmede taş yünü içinde bu yöntemi düşün.',
          '**B1:** Duvar üzerinde ya da sıva altında boru veya kanal içinde **tek damarlı** iletkenler (NYA boruda). Konut tesisatında çok yaygındır.',
          '**B2:** Boru veya kanal içinde **çok damarlı** kablo (NYM boruda). B1’den biraz düşük değer.',
          '**C:** Kablonun duvara, tavana doğrudan (kelepçeyle) tutturulması ya da doğrudan sıva altına gömülmesi. İyi soğur.',
          '**D:** Toprak altında boru içinde ya da doğrudan gömülü kablo. Değerler toprak sıcaklığı (genellikle 20 °C) ve toprak ısıl direncine göre verilir; ayrı tablodan okunur.',
          '**E/F:** Delikli kablo tavası ya da merdivende havada. En iyi soğuma; endüstriyel tesislerde.',
        ] },
        { h: 'Bakır, PVC kablolarda akım taşıma kapasitesi Iz (A)' },
        { table: { head: ['Kesit (mm²)', 'A1 2 yüklü', 'A1 3 yüklü', 'B2 2 yüklü', 'B2 3 yüklü', 'C 2 yüklü', 'C 3 yüklü'], rows: izRows } },
        { p: '**"Yüklü iletken"** akım taşıyan damar demektir. Tek fazlı devrede faz ve nötr yüklüdür: **2 yüklü**. Dengeli üç fazlı devrede üç faz yüklü sayılır, nötrden (dengeliyse) akım geçmez: **3 yüklü**. Koruma iletkeni hiçbir zaman yüklü sayılmaz. Üç fazlı devrede ciddi harmonik akım varsa (çok sayıda LED sürücüsü, bilgisayar, inverter) nötr de yüklenir; bu durumda ek azaltma gerekir.' },
        { box: 'note', text: 'Bu tablo, akım taşıma kapasitesini anlamak ve hızlı kontrol yapmak içindir. Proje hesabında yöntemi, yalıtım türünü ve ortamı projede tanımlandığı gibi al ve standardın ilgili tablosunu kullan; XLPE kabloların değerleri daha yüksektir.' },
        { h: 'Düzeltme katsayıları' },
        { p: 'Tablo değeri 30 °C ortam ve **tek devre** içindir. Gerçek koşul farklıysa tablo değerini katsayılarla çarparsın:' },
        { formula: 'I<sub>z</sub> = I<sub>z,tablo</sub> · k<sub>t</sub> · k<sub>g</sub> (· diğer katsayılar)', where: 'kt: ortam sıcaklığı katsayısı, kg: gruplama (yan yana devre) katsayısı. Toprak altında toprak ısıl direnci ve derinlik katsayıları da eklenir.' },
        { table: { head: ['Ortam sıcaklığı', 'k<sub>t</sub> (PVC, havada)'], rows: ktRows } },
        { table: { head: ['Devre / çok damarlı kablo sayısı', 'k<sub>g</sub> demet halinde, boruda, gömülü', 'k<sub>g</sub> duvarda tek sıra, yan yana'], rows: kgRows } },
        { p: 'Gruplama katsayısı neden bu kadar sert? Çünkü bir boruda iki ayrı devre varsa her biri komşusunu ısıtır. Dört devrenin aynı borudan geçtiği bir koridor tesisatında 2,5 mm²’nin taşıyabileceği akım yaklaşık üçte bir azalır. Konut tesisatında linyeleri ayrı borulardan geçirmenin bir nedeni de budur.' },
        { box: 'tip', text: 'Gruplamada yalnız **yüklü** devreleri say. Aynı boruda bir aydınlatma devresi ile seyrek kullanılan bir priz devresi varsa ve tasarım akımının %30’undan azıyla çalışıyorlarsa, standart bunları grup sayısına katmamaya izin verebilir. Emin değilsen kat; ihtiyatlı taraf her zaman kalın kablodur.' },
        { box: 'mistake', text: 'Çatı arasından, kazan dairesinden ya da güneşe maruz duvar yüzeyinden geçen hatta 30 °C değeriyle hesap yapmak. Yazın çatı arasında 50 °C kolayca görülür; katsayı 0,71’e düşer.' },
      ],
    },
    {
      id: 'kesit-secimi',
      title: 'Kesit seçimi: adım adım',
      blocks: [
        { p: 'Kesit seçimi tek bir hesap değil, birkaç koşulun aynı anda sağlanmasıdır. Bir kablo hem akımı taşıyabilmeli (ısınma), hem koruma elemanıyla uyumlu olmalı, hem gerilim düşümü sınırında kalmalı, hem de kısa devrede yalıtımı bozulmadan koruma açana kadar dayanmalıdır. Sıra şöyledir:' },
        { steps: [
          '**Tasarım akımını (Ib) bul.** Tek faz: Ib = P / (230 · cos φ). Üç faz: Ib = P / (√3 · 400 · cos φ). Motorlarda verim ve kalkış akımını da düşün (bkz. **Üç faz, motorlar** bölümü).',
          '**Koruma anma akımını (In) seç:** Ib ≤ In. Standart değerlerden (6, 10, 13, 16, 20, 25, 32, 40, 50, 63 A …) bir üst değer.',
          '**Döşeme yöntemini ve yüklü iletken sayısını belirle;** tablodan Iz,tablo oku.',
          '**Düzeltme katsayılarını uygula:** Iz = Iz,tablo · kt · kg.',
          '**Koşulu kontrol et:** In ≤ Iz. Sağlanmıyorsa bir üst kesite geç.',
          '**Aşırı yük koşulu:** I2 ≤ 1,45 · Iz. I2, koruma elemanının belirlenen sürede kesin açtığı akımdır. MCB’lerde I2 = 1,45 · In olduğundan, In ≤ Iz ise bu koşul kendiliğinden sağlanır. gG eriyen sigortalarda I2 ≈ 1,6 · In alınır; bu yüzden In ≤ 0,9 · Iz olmalıdır.',
          '**Gerilim düşümünü hesapla;** sınırı aşıyorsa kesiti büyüt.',
          '**Kısa devre ve çevrim empedansını kontrol et:** koruma elemanı hat sonundaki arızada da yeterince hızlı açmalı (bkz. **Sigortalar** ve **Topraklama** bölümleri).',
        ] },
        { formula: 'I<sub>b</sub> ≤ I<sub>n</sub> ≤ I<sub>z</sub> ve I<sub>2</sub> ≤ 1,45 · I<sub>z</sub>', where: 'Ib: tasarım (yük) akımı, In: koruma anma akımı, Iz: düzeltilmiş akım taşıma kapasitesi, I2: korumanın kesin açma akımı.' },
        { example: {
          title: 'Mutfak fırını hattı: düzeltme katsayılarıyla kesit',
          q: `${e1.P} W gücünde, cos φ = 1 kabul edilen bir ankastre fırın için ayrı hat çekilecek. Hat NYM kablo olarak boru içinde (B2) gidiyor; aynı boru güzergâhında toplam 3 yüklü devre var ve mutfak tavanındaki boru boyunca ortam 35 °C kabul ediliyor. Kesit ve sigortayı seç.`,
          given: [`P = ${e1.P} W`, 'U = 230 V', 'B2, 2 yüklü iletken', 'kt = 0,94 (35 °C)', 'kg = 0,70 (3 devre)'],
          steps: [
            `Ib = P / U = ${e1.P} / 230 = ${fmt(e1.Ib, 2)} A.`,
            `Standart değerlerden In = ${e1.In} A seçilir (Ib ≤ In).`,
            `2,5 mm² için tablo: Iz,tablo = ${sNum(e1.iz25)} A. Düzeltilmiş: ${sNum(e1.iz25)} · 0,94 · 0,70 = ${fmt(e1.iz25d, 1)} A.`,
            `${fmt(e1.iz25d, 1)} A < ${e1.In} A: koşul sağlanmıyor. Gerekli tablo değeri en az ${e1.In} / (0,94 · 0,70) = ${fmt(e1.need, 1)} A.`,
            `4 mm²: Iz,tablo = ${e1.iz4} A → ${e1.iz4} · 0,94 · 0,70 = ${fmt(e1.iz4d, 1)} A ≥ ${e1.In} A. Koşul sağlanır; MCB olduğundan I2 koşulu da sağlanır.`,
          ],
          result: `NYM 3×4 mm² kablo ve B${e1.In} otomatik sigorta. Ayrı boru kullanılabilseydi (gruplama yok) 2,5 mm² yeterli olurdu: ${sNum(e1.iz25)} · 0,94 = ${fmt(e1.iz25 * 0.94, 1)} A ≥ ${e1.In} A.`,
        } },
        { h: 'Konut için yaygın başlangıç değerleri' },
        { p: 'Her devre için hesap yapmalısın; ama konutlarda sık karşılaşılan tipik eşleşmeleri bilmek işini hızlandırır. Aşağıdaki tablo B tipi otomatik sigorta, kısa hatlar (gerilim düşümü sorunu olmayan) ve az gruplama varsayımıyla yaygın uygulamayı gösterir. Uzun hat, sıcak ortam ya da çok sayıda devre aynı borudaysa yukarıdaki adımlarla yeniden kontrol et.' },
        { table: { head: ['Devre', 'Tipik kesit (Cu)', 'Tipik koruma', 'Not'], rows: [
          ['Aydınlatma linyesi', '1,5 mm²', 'B10', '1,5 mm² ile 16 A, kısa ve gruplanmamış hatta tablo olarak mümkün olsa da 10 A yaygın ve güvenli tercihtir'],
          ['Priz linyesi', '2,5 mm²', 'B16', 'çok uzun hatta gerilim düşümünü kontrol et'],
          ['Çamaşır / bulaşık makinesi, fırın', '2,5 mm² (gruplamada 4 mm²)', 'B16', 'her biri ayrı hat önerilir'],
          ['Klima (tek faz, küçük/orta)', '2,5 mm²', 'B16 ya da C16', 'üretici talimatı esastır'],
          ['Ankastre ocak (tek faz)', '4–6 mm²', 'B25–B32', 'ocağın gücüne ve bağlantı şekline bakılır'],
          ['Elektrikli ani su ısıtıcısı', '6–10 mm²', '32–40 A', 'çok yüksek güç; ana besleme yeterli mi kontrol et'],
          ['Daire besleme (kolon) tek faz', '10 mm² ve üzeri', 'projeye göre', 'uzunluk ve ana sigortaya göre hesaplanır'],
        ] } },
        { box: 'warn', text: 'Sigorta sürekli atıyor diye sigortayı büyütme. Sigorta kabloyu korur; 2,5 mm² hatta 25 A sigorta takarsan kablo yalıtımı erirken sigorta açmayabilir. Sorunun nedenini bul: aşırı yük mü, arıza mı?' },
        { h: 'Kısa devre dayanımı' },
        { p: 'Kısa devrede akım yüzlerce hatta binlerce ampere çıkar; iletken çok kısa sürede ısınır. Koruma elemanı, iletken yalıtımının dayanabileceği sıcaklığa ulaşmadan devreyi açmalıdır. Kısa süreli (5 s’den kısa) arızalar için adyabatik denklem kullanılır:' },
        { formula: 'k² · S² ≥ I² · t → t<sub>izin</sub> = (k · S / I)²', where: 'S: kesit (mm²), I: kısa devre akımı (A), t: izin verilen süre (s), k: malzeme katsayısı (Cu-PVC 115, Cu-XLPE 143, Al-PVC 76).' },
        { example: {
          title: 'İnce kablo kısa devreye ne kadar dayanır?',
          q: `${sNum(e4.S)} mm² bakır PVC kabloda ${e4.Ik} A kısa devre akımı geçiyor. Kablo yalıtımı zarar görmeden en çok ne kadar süre dayanır? Otomatik sigorta bu süreyi karşılar mı?`,
          given: ['k = 115', `S = ${sNum(e4.S)} mm²`, `I = ${e4.Ik} A`],
          steps: [
            `t = (k · S / I)² = (115 · ${sNum(e4.S)} / ${e4.Ik})² = ${fmt(e4.t, 3)} s ≈ ${fmt(e4.t * 1000, 0)} ms.`,
            'B16 otomatik sigortanın manyetik bölgesinde (5 · In = 80 A üstü) açma süresi tipik olarak 10 ms’nin altındadır.',
            `Aynı işlem 1,5 mm² ve 3000 A için: t = (115 · 1,5 / 3000)² = ${fmt(e4.t15 * 1000, 1)} ms. Süre kısalır; bu yüzden yüksek kısa devre akımlı noktalarda (trafo yakını) ince kablolar için koruma elemanının enerji sınırlama (I²t) değerine bakılır.`,
          ],
          result: `${sNum(e4.S)} mm² kablo ${e4.Ik} A’e yaklaşık ${fmt(e4.t * 1000, 0)} ms dayanır; manyetik bölgede açan MCB bu süreyi rahatça karşılar.`,
        } },
      ],
    },
    {
      id: 'gerilim-dusumu',
      title: 'Gerilim düşümü hesabı',
      blocks: [
        { p: 'Kablo da bir dirençtir. Akım geçtikçe kablo üzerinde gerilim düşer ve yükün ucuna 230 V yerine daha az gerilim ulaşır. Çok düşük gerilimde motorlar zor kalkar ve ısınır, LED sürücüler titreşebilir, elektronik cihazlar kararsız çalışır. Uzun hatlarda (bahçe aydınlatması, müstakil evin garajı, depo, şantiye) kesiti çoğu zaman akım değil **gerilim düşümü** belirler.' },
        { h: 'Formüller' },
        { formula: 'Tek faz: ΔU% = 200 · L · I · cos φ / (κ · A · U)', where: 'L: tek yön hat uzunluğu (m), I: akım (A), κ: iletkenlik (Cu ≈ 56, Al ≈ 35 m/(Ω·mm²)), A: kesit (mm²), U: 230 V. 200 katsayısı gidiş-dönüş (2 · L) ve yüzdeye çevirmeden (100) gelir.' },
        { formula: 'Üç faz: ΔU% = 100 · √3 · L · I · cos φ / (κ · A · U)', where: 'U: fazlar arası 400 V. Güçle yazılırsa: tek faz ΔU% = 200 · L · P / (κ · A · U²); üç faz ΔU% = 100 · L · P / (κ · A · U²).' },
        { p: 'Formüller kablonun yalnız direncini hesaba katar; 16 mm²’ye kadar olan kesitlerde reaktans ihmal edilebilecek kadar küçüktür. Kablo ısındıkça direnci artar (70 °C’de bakır için κ yaklaşık 48’e düşer); bu yüzden sınıra çok yakın sonuçlarda bir üst kesiti tercih etmek akıllıcadır.' },
        { h: 'Sınır değerler' },
        { p: 'Yaygın uygulamada, sayaçtan (bağlantı noktasından) en uzak tüketiciye kadar toplam gerilim düşümü **aydınlatma devrelerinde yaklaşık %3, diğer (priz, motor) devrelerde yaklaşık %5** ile sınırlanır. Bu toplamın içinde kolon hattının payı da vardır; kolon hattında %1 harcadıysan linyeye kalan daha azdır. **Yürürlükteki Elektrik İç Tesisleri Yönetmeliği’ndeki ve projedeki güncel sınır değeri kontrol et.**' },
        { fig: fig4, caption: `16 A yükte tek fazlı hatta gerilim düşümünün uzunlukla değişimi (cos φ = 1, κ = 56). 2,5 mm² kesitte %3 sınırına yaklaşık ${fmt(L3pct25, 0)} m’de ulaşılır.` },
        { table: { head: ['Kesit (mm²)', '%3 için azami L (tek faz, 10 A)', '%3 için azami L (tek faz, 16 A)', '%5 için azami L (tek faz, 16 A)', '%5 için azami L (üç faz, 16 A)'], rows: duTable.map((r) => [r[0], `${r[1]} m`, `${r[2]} m`, `${r[3]} m`, `${r[4]} m`]) } },
        { example: {
          title: 'Bahçedeki garaja priz hattı',
          q: `Panodan ${e2.L} m uzaktaki garaja ${e2.I} A’lik priz hattı 2,5 mm² bakır kabloyla çekilecek (tek faz, cos φ = 1). Gerilim düşümü ne olur? %3 sınırına uymak için hangi kesit gerekir?`,
          given: [`L = ${e2.L} m`, `I = ${e2.I} A`, 'A = 2,5 mm²', 'κ = 56', 'U = 230 V'],
          steps: [
            `ΔU% = 200 · ${e2.L} · ${e2.I} · 1 / (56 · 2,5 · 230) = ${fmt(e2.pct, 2)} %.`,
            `Volt olarak: ${fmt(e2.pct, 2)} / 100 · 230 = ${fmt(e2.V, 1)} V. Yük ucunda yaklaşık ${fmt(230 - e2.V, 0)} V kalır.`,
            `%3 için gereken kesit: A = 200 · L · I / (κ · 3 · U) = ${fmt(e2.Amin3, 2)} mm² → standart değer 4 mm².`,
            `4 mm² ile: ΔU% = ${fmt(e2.pct4, 2)} %.`,
          ],
          result: `2,5 mm² ile %${fmt(e2.pct, 1)} düşüm olur; priz devresi için %5 civarı sınırın altında kalır ama kolon payı da düşünülürse sınırda sayılır. 4 mm² seçersen %${fmt(e2.pct4, 1)} ile rahat edersin.`,
        } },
        { example: {
          title: 'Üç fazlı motor hattı',
          q: `${e3.P / 1000} kW, cos φ = ${fmt(e3.cos, 2)} üç fazlı bir yük (verimi ihmal ediyoruz) panodan ${e3.L} m uzakta. Kablo duvara kelepçeli (C yöntemi), tek devre, 30 °C. Koruma ${e3.In} A. Kesiti seç.`,
          given: [`P = ${e3.P} W`, `cos φ = ${fmt(e3.cos, 2)}`, `L = ${e3.L} m`, 'U = 400 V', 'C, 3 yüklü'],
          steps: [
            `I = P / (√3 · 400 · cos φ) = ${e3.P} / (1,732 · 400 · ${fmt(e3.cos, 2)}) = ${fmt(e3.I, 1)} A.`,
            `In = ${e3.In} A. C yönteminde 3 yüklü: 4 mm² için Iz = ${e3.izC4} A (yeterli), 6 mm² için ${e3.izC6} A.`,
            `Gerilim düşümü 4 mm²: ΔU% = 100 · √3 · ${e3.L} · ${fmt(e3.I, 1)} · ${fmt(e3.cos, 2)} / (56 · 4 · 400) = ${fmt(e3.pct4, 2)} %.`,
            `6 mm² ile: ${fmt(e3.pct6, 2)} %.`,
          ],
          result: `Akım bakımından 4 mm² yeterli ve gerilim düşümü %${fmt(e3.pct4, 1)} ile %5 sınırının altında. Motor kalkışında akım birkaç kat arttığından, uzun hatlarda ya da ağır kalkışta 6 mm² (%${fmt(e3.pct6, 1)}) daha güvenli tercihtir.`,
        } },
        { calc: {
          title: 'Gerilim düşümü hesabı',
          inputs: [
            { k: 'L', label: 'Hat uzunluğu (tek yön)', v: 30, unit: 'm' },
            { k: 'I', label: 'Akım', v: 16, unit: 'A' },
            { k: 'A', label: 'Kesit', v: 2.5, unit: 'mm²' },
            { k: 'cos', label: 'Güç katsayısı cos φ', v: 1, unit: '' },
            { k: 'faz', label: 'Sistem', v: 1, options: [[1, 'Tek faz 230 V'], [3, 'Üç faz 400 V']] },
            { k: 'mat', label: 'İletken', v: 56, options: [[56, 'Bakır (κ = 56)'], [35, 'Alüminyum (κ = 35)']] },
          ],
          out: (v) => {
            const { L, I, A, cos, faz, mat } = v;
            if (![L, I, A, cos].every((x) => Number.isFinite(x)) || L <= 0 || I <= 0 || A <= 0) return 'Uzunluk, akım ve kesit sıfırdan büyük sayılar olmalı.';
            if (cos <= 0 || cos > 1) return 'cos φ 0 ile 1 arasında olmalı (rezistif yükte 1).';
            const k = mat === 35 ? 35 : 56;
            const three = faz === 3;
            const U = three ? 400 : 230;
            const pct = three ? du3(L, I, A, cos, k) : du1(L, I, A, cos, k);
            const volt = (pct / 100) * U;
            const need = (lim) => {
              const a = three ? (100 * Math.sqrt(3) * L * I * cos) / (k * lim * U) : (200 * L * I * cos) / (k * lim * U);
              const s = [1.5, 2.5, 4, 6, 10, 16, 25, 35, 50, 70, 95, 120].find((x) => x >= a);
              return s ? `${sNum(s)} mm²` : '120 mm² üstü (hesapla ve proje yap)';
            };
            const yorum = pct <= 3 ? 'aydınlatma için de uygun (%3 altında)' : pct <= 5 ? 'priz/motor için uygun, aydınlatma için %3’ü aşıyor' : 'yaygın %5 sınırını aşıyor: kesiti büyüt ya da hattı kısalt';
            return `**ΔU = %${fmt(pct, 2)}** (${fmt(volt, 1)} V); yük ucunda yaklaşık ${fmt(U - volt, 0)} V.\nDeğerlendirme: ${yorum}.\n%3 için en az: ${need(3)} · %5 için en az: ${need(5)}.\nAkım taşıma kapasitesini (Iz) ve sigorta uyumunu ayrıca kontrol et; sınır değerini yürürlükteki yönetmelikten doğrula.`;
          },
        } },
        { box: 'mistake', text: 'Tek fazlı hatta L yerine 2·L’yi formüle koyup sonra bir de 200 katsayısı kullanmak (çift sayma). Formüldeki 200, gidiş-dönüşü zaten içerir; L tek yön uzunluktur.' },
        { box: 'tip', text: 'Uzun hatta kesiti büyütmek yerine yükü üç faza dağıtmak da çözümdür: aynı güçte üç fazlı beslemede akım küçülür ve dönüş iletkeni ortak olmadığından gerilim düşümü tek faza göre kabaca altıda birine iner.' },
      ],
    },
    {
      id: 'doseme',
      title: 'Kablo döşeme: boru, kanal, tava, toprak altı',
      blocks: [
        { p: 'Doğru kesit, yanlış döşemeyle boşa gider. Kablo yalıtımı çizilir, boru içinde sıkışır, keskin bükümde çatlar ya da toprakta taşa basıp delinirse arıza yıllar sonra, en kötü anda çıkar. Döşemede amaç kabloyu **mekanik hasara, ısıya, neme ve kemirgenlere** karşı korumak, ileride değiştirilebilir bırakmaktır.' },
        { h: 'Sıva altı boru (spiral ve sert PVC)' },
        { list: [
          '**Spiral (koruge) boru:** esnek, duvar kanalında ve döşemede kolay döşenir. Sıva altında ve beton içinde, ezilmeye dayanıklı (ağır tip) olanını kullan.',
          '**Sert PVC boru:** sıva üstünde, düz güzergâhlarda, mekanik dayanım istenen yerlerde. Dirsek ve muflarla birleştirilir.',
          '**Boru çapı:** iletkenlerin toplam kesit alanı boru iç kesitinin yaklaşık üçte birini geçmemeli. Konutta linyeler için tipik olarak 16–20 mm, kolonlarda 25–32 mm boru kullanılır.',
          '**Güzergâh:** duvarda yalnız yatay ve dikey git; çapraz gitme. Yatay geçişler tavandan yaklaşık 30 cm aşağıda ya da projede belirtilen kotta yapılır ki duvara çivi çakan kişi hattı tahmin edebilsin.',
          '**Buatlar:** her dönüşte ve kolay çekim için belirli aralıklarla buat koy; iki buat arasında çok fazla dirsek varsa kablo çekilemez.',
        ] },
        { h: 'Kablo çekme iş sırası' },
        { steps: [
          'Boruların tamamlandığını, ağızlarının kapalı ve içinin temiz olduğunu kontrol et (sıva ve beton artığı kabloyu keser).',
          'Çekme teli (fiber ya da çelik yay) borunun bir ucundan itilir; öbür uçtan çıktığını gör.',
          'Kablo uçlarını kademeli soy, çekme teline sıkıca bağla ve bantla sivri olmayan bir uç yap; birden fazla damar varsa uçları kademeli bırak ki ağız kalınlaşmasın.',
          'Bir kişi çekerken diğeri makaradan kabloyu düz verir; kabloyu ruloda burarak (spiral) çekme, damar kıvrılır.',
          'Gerekirse kablo kaydırıcı jel kullan; yağ, deterjan gibi yalıtıma zarar verebilecek maddeler kullanma.',
          'Her buatta yeterli pay bırak (tipik 15–20 cm); damarları etiketle.',
          'Çekimden sonra yalıtım direnci ölçümüyle hasar olmadığını doğrula (bkz. **Ölçüm, test** bölümü).',
        ] },
        { h: 'Kablo kanalı ve kablo tavası' },
        { p: 'Sıva üstü kanallarda kanal doluluk oranına dikkat et; kapağı zorla kapatılan kanalda kablo ezilir ve gruplama nedeniyle ısınır. Kablo tavalarında güç kabloları ile zayıf akım (data, alarm) kabloları ayrı tavada ya da araya bölme konarak taşınır. Tavaları **koruma iletkenine bağla** ve ek yerlerinde süreklilik köprüsü kullan. Tavada kablolar düzgün, tek sıra ya da düzenli demetler halinde ve kablo bağıyla belirli aralıklarla sabitlenir; düşey güzergâhlarda kablo kendi ağırlığıyla kaymamalıdır.' },
        { h: 'Bükme yarıçapı' },
        { p: 'Kabloyu keskin bükmek yalıtımı çatlatır, iletkeni zorlar. Genel kural olarak sabit döşenmiş PVC kablolarda en küçük bükme yarıçapı **kablo dış çapının yaklaşık 4–6 katı**, büyük kesitli ve zırhlı kablolarda daha fazladır (8–12 kat ve üzeri). Kesin değer için üretici verisine bak.' },
        { h: 'Toprak altı kablo döşeme' },
        { fig: fig5, caption: 'Toprak altı kablo kanalının tipik kesiti: kum yatak, kablo, üst kum, koruma tuğlası/plakası, ikaz bandı ve dolgu. Derinlik ve ölçüler projeye ve yerel koşullara göre belirlenir.' },
        { steps: [
          'Yalnız toprak altına uygun kablo (NYY, N2XH vb.) kullan; NYM ya da TTR toprağa gömülmez.',
          'Kanalı projede belirtilen derinlikte kaz; konut bahçelerinde yaygın uygulama en az 70–80 cm civarıdır, araç geçen yerlerde daha derindir. Projeye ve dağıtım şirketinin koşuluna uy.',
          'Taş, cüruf ve keskin cisimleri temizle; tabana yaklaşık 10 cm elenmiş kum ser.',
          'Kabloyu dalgalı (hafif boşluklu) yatır ki toprak oturduğunda gerilmesin.',
          'Üstüne yine yaklaşık 10 cm kum ser, mekanik koruma için tuğla ya da plastik koruma plakası koy.',
          'Toprağı sıkıştırarak doldur; kablonun yaklaşık 30–40 cm üstüne **ikaz bandını** (uyarı şeridi) ser.',
          'Yol geçişleri, duvar ve bina girişleri **boru içinden** yapılır; boru ağızları su almasın diye tıkanır. Kablo güzergâhını rölöve çizimine işle.',
        ] },
        { box: 'warn', text: 'Toprak altında kazı yapmadan önce mevcut altyapıyı (doğalgaz, su, elektrik, telekom) mutlaka araştır. Bir doğalgaz borusunu ya da orta gerilim kablosunu kazma ile delmek ölümcül sonuç doğurabilir.' },
        { box: 'mistake', text: 'Bahçe aydınlatmasına NYM kabloyu spiral boru içinde toprağa gömmek. Boru zamanla su alır, NYM kılıfı sürekli nemde bozulur. Toprak altında boru olsa bile toprak altına uygun kablo kullan.' },
      ],
    },
    {
      id: 'uclandirma',
      title: 'Uç hazırlama, ek ve bağlantı',
      blocks: [
        { p: 'Tesisattaki arızaların büyük bölümü kablonun ortasında değil, **uçlarında** olur: gevşek klemens, çok soyulmuş damar, eksik sıkılmış pabuç, buatta bantla yapılmış ek. Bir bağlantının direnci yalnızca birkaç miliohm artsa bile 16 A’de bu nokta sürekli ısınır; ısı vidayı gevşetir, direnç daha da artar ve kısır döngü yangınla biter.' },
        { h: 'Soyma' },
        { steps: [
          'Dış kılıfı damar yalıtımını çizmeden soy. Kılıf soyma bıçağını yalnız kılıf kalınlığı kadar ayarla; bıçağı damara doğru çekme.',
          'Damar yalıtımını **klemens üzerinde yazan soyma boyu** kadar soy (çoğu ray klemensinde ve cihazda 8–12 mm arası). Kablo soyucu pense kullan; yan keskiyle soyarken iletkene çentik açma.',
          'Çıplak iletken klemensin dışına taşmamalı; yalıtım da klemensin içine girmemeli (vida yalıtımı sıkarsa temas zayıf olur).',
          'İnce telli iletkende telleri bükerek toparla ve yüksük tak.',
        ] },
        { fig: fig6, caption: 'Doğru soyma boyu ve yüksüklü uç. Yüksük, ince telli iletkenin vida altında dağılmasını önler.' },
        { h: 'Yüksük ve pabuç' },
        { list: [
          '**Yüksük:** ince telli iletkenin ucuna takılan metal kovan. Kesite uygun boyu seç (renk kodları üreticiye göre değişir; ambalajdaki kesite bak), **yüksük pensesiyle** sık; kargaburun ya da yan keskiyle ezme.',
          '**Kablo pabucu:** büyük kesitlerde vida ya da cıvata bağlantısı için. Kesite ve cıvata çapına uygun pabuç seç, **pabuç sıkma pensesi** (ya da hidrolik pres) ile üreticinin belirttiği kalıpla sık. Sıkıştırılmış pabuç, tel tek tek çekildiğinde çıkmamalıdır.',
          '**Sıkma torku:** klemens ve sigorta vidalarını cihaz üzerinde yazan torkla sık; tork tornavidası kullan. Fazla sıkmak da vidayı ve iletkeni bozar.',
          '**İki iletken tek klemense:** yalnız klemens buna izin veriyorsa ve aynı kesitteyse. Farklı kesitteki iki iletken aynı vida altında ince olanı gevşek bırakır; çift girişli yüksük ya da ayrı klemens kullan.',
        ] },
        { h: 'Buat içinde ek' },
        { p: 'Ek yapmak gerekiyorsa, ek **her zaman erişilebilir bir buat ya da kutu içinde** ve uygun bir bağlantı elemanıyla yapılır: yaylı (itmeli ya da kollu) bağlantı klemensi, vidalı klemens ya da kesite uygun ek parçası. Damarları bükerek birleştirip izole bantla sarmak kalıcı bir bağlantı değildir; bant zamanla kurur, açılır ve ek ısınır. Ek yerini sıva içine gömme; sonradan bulunamaz, bakımı yapılamaz.' },
        { steps: [
          'Buatta damarları aynı devreye göre grupla; her grubu ayrı klemense al.',
          'Yaylı klemensin üzerinde yazan soyma boyu kadar soy ve iletkeni sonuna kadar it; hafifçe çekerek yerine oturduğunu kontrol et.',
          'Koruma iletkenlerini (yeşil-sarı) de klemensle birleştir; buata gelen her PE bağlantısı kesintisiz devam etmeli.',
          'Damarları buata sığacak şekilde düzgünce katla; klemensler birbirinin üstüne baskı yapmasın, kapak zorlanmadan kapanmalı.',
        ] },
        { h: 'Alüminyum ile bakırı birleştirmek' },
        { p: 'Alüminyum ve bakır doğrudan birbirine değdirilirse, nem varlığında **galvanik korozyon** oluşur: alüminyum aşınır, temas direnci artar, bağlantı ısınır. Ayrıca alüminyumun oksit tabakası ve soğuk akma sorunu vardır. Bu yüzden:' },
        { list: [
          'Bakır-alüminyum geçişlerinde **bimetal pabuç** ya da Al/Cu için onaylı klemens kullan.',
          'Alüminyum iletkenin yüzeyini temizleyip oksit önleyici gres uygula (üreticinin önerdiği şekilde).',
          'Bağlantıyı belirtilen torkla sık; belirli bir süre sonra (ilk bakımda) sıkılığı kontrol et.',
          'Küçük kesitli eski alüminyum tesisatlarda priz ve anahtar bağlantıları özellikle risklidir; yenileme öner.',
        ] },
        { h: 'Kablo neden ısınır, neden yanar?' },
        { table: { head: ['Neden', 'Belirti', 'Çözüm'], rows: [
          ['Aşırı yük (kesit yetersiz ya da sigorta büyük)', 'kablo boyunca ılıklık, kılıfta renk değişimi', 'yükü azalt, kesiti büyüt, sigortayı kabloya uygun seç'],
          ['Gevşek bağlantı', 'klemens çevresinde kararma, erime, koku, titreyen ışık', 'kesip temiz uç hazırla, torkla sık, hasarlı klemensi değiştir'],
          ['Yüksüksüz ince telli iletken', 'tel kopukları, ısınmış vida', 'yüksük tak, yeniden sık'],
          ['Gruplama ve kötü soğuma', 'demet halinde ısınma, ısı yalıtımı içinde hat', 'devreleri ayır, katsayıyla yeniden hesapla'],
          ['Makaraya sarılı uzatma kablosu', 'makarada erime', 'kabloyu tamamen aç ya da daha kalın kablo kullan'],
          ['Mekanik hasar (çivi, vida, kemirgen)', 'kaçak akım rölesi atması, yalıtım direnci düşük', 'hasarlı parçayı değiştir, güzergâhı belgeleyerek koru'],
          ['Harmonikler (nötrde aşırı akım)', 'nötr damarı ve klemensi ısınıyor', 'nötr kesitini büyüt, yükleri dağıt'],
        ] } },
        { box: 'tip', text: 'Teslimden birkaç hafta sonra yük altındayken panoyu termal kamerayla ya da temassız termometreyle kontrol et. Aynı tipteki diğer bağlantılardan belirgin şekilde sıcak olan klemens, gevşek bağlantının en erken habercisidir.' },
        { box: 'warn', text: 'Bağlantıyı yeniden sıkmak ya da klemens değiştirmek için devreyi mutlaka enerjisiz bırak, kilitle ve gerilim yokluğunu doğrula. Pano ana girişinde ve sayaç öncesinde çalışma yalnız yetkili kişilerce, dağıtım şirketinin kurallarına göre yapılır.' },
      ],
    },
    {
      id: 'ozet',
      title: 'Özet ve kendini sına',
      blocks: [
        { recap: [
          'İç tesisatta bakır kullanılır; alüminyum 1,6 kat kesit ister ve bağlantısı özel önlem (bimetal pabuç, gres, tork) gerektirir.',
          'Sınıf 1 som (-U), sınıf 2 çok telli (-R), sınıf 5 ince çok telli (-K, -F); ince telli iletkene her zaman yüksük.',
          'NYA/NYAF boruda, NYM (NVV) sıva altı/üstü, NYY ve N2XH toprak altı ve besleme, TTR (H05VV-F) seyyar, H07RN-F şantiye ve dış mekân seyyar.',
          'Renkler: L1 kahverengi, L2 siyah, L3 gri, N mavi, PE yeşil-sarı. Eski tesiste renge değil ölçüme güven.',
          'Akım taşıma kapasitesi döşeme yöntemine, yüklü iletken sayısına, ortam sıcaklığına ve gruplamaya bağlıdır: Iz = Iz,tablo · kt · kg.',
          'Seçim koşulu: Ib ≤ In ≤ Iz ve I2 ≤ 1,45 · Iz; gG sigortada In ≤ 0,9 · Iz.',
          'Gerilim düşümü: tek faz 200·L·I·cos φ/(κ·A·U), üç faz 100·√3·L·I·cos φ/(κ·A·U); yaygın sınırlar aydınlatmada %3, diğerlerinde %5 civarı (güncel yönetmeliği kontrol et).',
          'Kısa devre dayanımı: t = (k·S/I)²; Cu-PVC için k = 115.',
          'Toprak altı: uygun kablo, kum yatak, koruma, ikaz bandı, yeterli derinlik ve geçişlerde boru.',
          'Arızaların çoğu uçlarda olur: doğru soyma boyu, doğru pense, doğru tork, buat içinde klemensle ek.',
        ] },
        { check: [
          { q: 'H07V-K kodundaki "07" ve "K" ne anlama gelir?', a: '07: 450/750 V anma gerilimi. K: sabit tesis için ince çok telli (esnek) iletken. V ise PVC yalıtımdır.' },
          { q: 'Tek fazlı bir devrede kaç yüklü iletken vardır, neden?', a: 'İki: faz ve nötr aynı akımı taşır. Koruma iletkeni normal çalışmada akım taşımadığı için sayılmaz.' },
          { q: 'B2 yönteminde 2,5 mm² kablonun tablo değeri 23 A. Aynı boruda 4 devre varsa ve ortam 30 °C ise Iz kaç olur?', a: `23 · 0,65 = ${fmt(23 * 0.65, 1)} A. 16 A sigortayla korunabilir ama 20 A ile korunamaz.` },
          { q: 'Bir kablonun üzerinde "NYY" yazıyor. Bu kabloyu nerede kullanabilirsin?', a: 'PVC yalıtımlı, PVC kılıflı 0,6/1 kV kablodur; toprak altı, dış mekân, besleme hatları ve kablo tavası için uygundur.' },
          { q: `30 m uzunluğunda, 16 A taşıyan 2,5 mm² tek fazlı hatta gerilim düşümü yüzde kaç olur?`, a: `ΔU% = 200·30·16/(56·2,5·230) = ${fmt(du1(30, 16, 2.5), 2)} %.` },
          { q: 'Mavi damarı faz olarak kullanabilir misin?', a: 'Nötr gerektirmeyen bir devrede (ör. üç fazlı motor) kullanılabilir; ama uçları faz rengiyle kalıcı olarak işaretlenmelidir. Yeşil-sarı damar ise hiçbir koşulda faz ya da nötr olamaz.' },
          { q: 'Halojensiz kablo ile yangına dayanıklı kablo arasındaki fark nedir?', a: 'Halojensiz kablo yanınca az ve korozif olmayan duman çıkarır ama devre kesilir. Yangına dayanıklı kablo belirli süre (ör. 90–180 dk) devreyi çalışır tutar; taşıyıcı sistemiyle birlikte kullanılmalıdır.' },
          { q: 'Bakır ve alüminyum iletkeni neden doğrudan birleştirmemelisin?', a: 'Nemde galvanik korozyon oluşur, alüminyum oksitlenir ve soğuk akar; temas direnci artar, bağlantı ısınır. Bimetal pabuç ya da Al/Cu onaylı klemens kullanılır.' },
          { q: 'Toprak altı kablonun üstüne ikaz bandı neden serilir?', a: 'Sonradan kazı yapan kişi kabloya ulaşmadan bandı görür ve durur; kablonun yeri hakkında uyarı verir.' },
        ] },
      ],
    },
  ],
};
