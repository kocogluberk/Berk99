// Elektrikçinin El Kitabı — Anahtar, priz ve aydınlatma bağlantıları
import { svg, wire, dot, text, small, lamp, term, box, jbox, swContact, swChange, swInter, push, coil, contactNO, arrow } from './draw.js';
const fmt = (v, d = 1) => v.toFixed(d).replace('.', ',');
// test sorusu: doğru şık istenen sıraya yerleştirilir
const soru = (a, q, dogru, yanlis, why) => ({ q, o: [...yanlis.slice(0, a), dogru, ...yanlis.slice(a)], a, why });

// ---------------------------------------------------------------- yardımcılar
/** Özel renk açıklaması: [[tür, yazı], ...] */
const leg = (x, y, items) => items.map(([k, s], i) => `${wire(k, [[x, y + i * 13], [x + 18, y + i * 13]])}${small(x + 22, y + i * 13 + 3, s, 'start')}`).join('');
/** Sembolü (x,y) çevresinde döndürür (vavien ve ara anahtarı yatay çizmek için). */
const rot = (deg, x, y, inner) => `<g transform="rotate(${deg} ${x} ${y})">${inner}</g>`;
/** Soldan gelen besleme etiketleri */
const feedLbl = (items) => items.map(([y, s]) => small(14, y + 3, s)).join('');
/** Kutu biçiminde cihaz (sensör, otomat, priz): uç noktaları çağıran çizer */
const dev = (x, y, w, h, label) => `<rect class="sk-s" x="${x}" y="${y}" width="${w}" height="${h}" rx="3"/>${label ? small(x + w / 2, y + h / 2 + 3, label) : ''}`;

// ---------------------------------------------------------------- hesaplanan değerler
const U = 230;
// Işıklı anahtar: LED + ön direnç kolundan akan akım
const Rled = 220e3;
const Iled = (U / Rled) * 1000; // mA
const Pled = (U * U) / Rled; // W (direnç üzerindeki ısı)
// Dimmer örneği
const ledN = 6;
const ledW = 7;
const ledTot = ledN * ledW;
const dimMin = 10;
const dimMaxLed = 100;
const ledFewN = 1;
// Priz zinciri: ilk prizin klemensinden geçen akım
const przLoads = [2000, 1200, 300, 150];
const przTot = przLoads.reduce((a, b) => a + b, 0);
const przI = przTot / U;
// Çok noktadan kumanda
const nPoints = 5;
const nInter = nPoints - 2;
const kumanda = (n) => ({ vav: 2, ara: n - 2, damar: 3 + (n - 2) * 4 + 3, impuls: n * 2 });

// ---------------------------------------------------------------- şekiller
const LEG3 = [['L1', 'faz (kahverengi)'], ['N', 'nötr (mavi)'], ['PE', 'koruma (yeşil-sarı)']];

// 1) Adi anahtar, bir lamba (buat üzerinden)
const figAdi = svg(
  `${small(40, 96, 'sigortadan', 'start')}${feedLbl([[110, 'N'], [126, 'PE'], [142, 'L']])}
  <rect class="sk-s hb-dash" x="150" y="96" width="130" height="62" rx="5"/>${small(286, 108, 'buat', 'start')}
  ${wire('N', [[26, 110], [170, 110], [170, 40], [204, 40]])}
  ${wire('PE', [[26, 126], [200, 126], [200, 64]])}${term(200, 64)}${small(209, 67, 'gövde', 'start')}
  ${wire('L1', [[26, 142], [230, 142], [230, 175]])}
  ${wire('L1', [[230, 215], [230, 228], [260, 228], [260, 40], [226, 40]])}
  ${lamp(215, 40, 'lamba')}${swContact(230, 175, 'S')}${small(212, 198, 'anahtar', 'end')}
  ${small(266, 80, 'anahtar dönüşü', 'start')}
  ${term(170, 110)}${term(200, 126)}${term(230, 142)}${term(260, 142)}
  ${leg(320, 186, LEG3)}`,
  450,
  240,
);

// 2) Adi anahtar, iki lamba birlikte
const figIki = svg(
  `${small(40, 96, 'sigortadan', 'start')}${feedLbl([[110, 'N'], [126, 'PE'], [142, 'L']])}
  <rect class="sk-s hb-dash" x="150" y="96" width="130" height="62" rx="5"/>${small(286, 150, 'buat', 'start')}
  ${wire('N', [[26, 110], [170, 110], [170, 40], [204, 40]])}
  ${wire('N', [[170, 40], [170, 14], [380, 14], [380, 40], [361, 40]])}${dot(170, 40)}
  ${wire('PE', [[26, 126], [200, 126], [200, 74]])}${term(200, 74)}${small(209, 77, 'gövde', 'start')}
  ${wire('L1', [[26, 142], [230, 142], [230, 175]])}
  ${wire('L1', [[230, 215], [230, 228], [260, 228], [260, 40], [226, 40]])}
  ${wire('L1', [[260, 40], [339, 40]])}${dot(260, 40)}
  ${lamp(215, 40)}${lamp(350, 40)}${small(215, 64, 'lamba 1')}${small(350, 64, 'lamba 2')}
  ${swContact(230, 175, 'S')}${small(212, 198, 'anahtar', 'end')}
  ${term(170, 110)}${term(200, 126)}${term(230, 142)}${term(260, 142)}
  ${leg(320, 186, LEG3)}`,
  450,
  240,
);

// 3) Komütatör: iki lamba grubu
const figKom = svg(
  `${small(40, 96, 'sigortadan', 'start')}${feedLbl([[110, 'N'], [126, 'PE'], [142, 'L']])}
  <rect class="sk-s hb-dash" x="150" y="96" width="160" height="62" rx="5"/>${small(316, 108, 'buat', 'start')}
  ${wire('N', [[26, 110], [170, 110], [170, 40], [204, 40]])}
  ${wire('N', [[170, 40], [170, 14], [380, 14], [380, 40], [361, 40]])}${dot(170, 40)}
  ${wire('PE', [[26, 126], [200, 126], [200, 74]])}${term(200, 74)}${small(209, 77, 'gövde', 'start')}
  ${wire('L1', [[26, 142], [235, 142], [235, 170]])}
  ${wire('L1', [[225, 170], [245, 170]])}${dot(235, 170)}
  ${wire('L1', [[245, 210], [245, 225], [265, 225], [265, 40], [226, 40]])}
  ${wire('L1', [[225, 210], [225, 236], [290, 236], [290, 40], [339, 40]])}
  ${swContact(225, 170)}${swContact(245, 170)}
  ${lamp(215, 40)}${lamp(350, 40)}${small(215, 64, 'grup 1')}${small(350, 64, 'grup 2')}
  ${small(214, 195, 'komütatör', 'end')}${small(260, 91, 'dönüş 1', 'end')}${small(296, 84, 'dönüş 2', 'start')}
  ${term(170, 110)}${term(200, 126)}${term(235, 142)}${term(265, 142)}${term(290, 142)}
  ${leg(330, 186, LEG3)}`,
  460,
  246,
);

// 4) Vavien: iki yerden kumanda (yatay ilke şeması)
const Y = 100;
const figVav = svg(
  `${feedLbl([[40, 'PE'], [Y, 'L'], [170, 'N']])}
  ${wire('L1', [[24, Y], [110, Y]])}
  ${wire('L2', [[146, Y - 14], [294, Y - 14]])}${wire('L2', [[146, Y + 14], [294, Y + 14]])}
  ${wire('L1', [[330, Y], [389, Y]])}
  ${wire('N', [[411, Y], [436, Y], [436, 170], [24, 170]])}
  ${wire('PE', [[24, 40], [400, 40], [400, 66]])}${term(400, 66)}${small(408, 62, 'gövde', 'start')}
  ${rot(-90, 110, Y, swChange(110, Y, '', 0))}${rot(90, 330, Y, swChange(330, Y, '', 1))}
  ${lamp(400, Y)}${small(400, Y + 26, 'lamba')}
  ${small(128, Y - 24, 'S1 vavien')}${small(312, Y - 24, 'S2 vavien')}
  ${small(108, Y + 20, 'ortak')}${small(334, Y + 20, 'ortak')}
  ${small(220, Y - 19, 'gezgin 1')}${small(220, Y + 28, 'gezgin 2')}
  ${small(360, Y - 6, 'dönüş')}
  ${leg(24, 194, [['L1', 'faz / dönüş (kahverengi)'], ['L2', 'gezgin (siyah)']])}${leg(250, 194, [['N', 'nötr (mavi)'], ['PE', 'koruma (yeşil-sarı)']])}`,
  460,
  220,
);

// 5) Vavien + iki ara (kronik) anahtar: dört yerden kumanda
const figAra = svg(
  `${feedLbl([[40, 'PE'], [Y, 'L'], [170, 'N']])}
  ${wire('L1', [[24, Y], [80, Y]])}
  ${wire('L2', [[116, Y - 14], [160, Y - 14]])}${wire('L2', [[116, Y + 14], [160, Y + 14]])}
  ${wire('L2', [[200, Y - 14], [250, Y - 14]])}${wire('L2', [[200, Y + 14], [250, Y + 14]])}
  ${wire('L2', [[290, Y - 14], [334, Y - 14]])}${wire('L2', [[290, Y + 14], [334, Y + 14]])}
  ${wire('L1', [[370, Y], [429, Y]])}
  ${wire('N', [[451, Y], [476, Y], [476, 170], [24, 170]])}
  ${wire('PE', [[24, 40], [440, 40], [440, 66]])}${term(440, 66)}${small(448, 62, 'gövde', 'start')}
  ${rot(-90, 80, Y, swChange(80, Y, '', 0))}${rot(-90, 160, Y, swInter(160, Y, '', false))}${rot(-90, 250, Y, swInter(250, Y, '', true))}${rot(90, 370, Y, swChange(370, Y, '', 0))}
  ${lamp(440, Y)}${small(440, Y + 26, 'lamba')}
  ${small(98, Y - 24, 'S1 vavien')}${small(180, Y - 28, 'ara 1')}${small(270, Y - 28, 'ara 2')}${small(352, Y - 24, 'S2 vavien')}
  ${small(78, Y + 20, 'ortak')}${small(374, Y + 20, 'ortak')}
  ${small(180, Y + 36, 'düz')}${small(270, Y + 36, 'çapraz')}
  ${leg(24, 194, [['L1', 'faz / dönüş (kahverengi)'], ['L2', 'gezgin (siyah)']])}${leg(270, 194, [['N', 'nötr (mavi)'], ['PE', 'koruma (yeşil-sarı)']])}`,
  500,
  220,
);

// 6) Kablo planı: vavien + ara tesisatında her hatta kaç damar gider
const figPlan = svg(
  `${box(20, 72, 70, 36, 'sigorta')}${small(55, 100, 'linye')}
  ${jbox(240, 90, 22)}${small(268, 94, 'buat', 'start')}
  ${lamp(240, 24)}${small(214, 28, 'lamba', 'end')}
  <path class="sk-s" d="M90 90 H218 M240 68 V35 M228 108 V140 H100 V168 M240 112 V168 M252 108 V140 H380 V168"/>
  ${small(154, 84, '2 + PE (L, N)')}${small(248, 54, '2 + PE (dönüş, N)', 'start')}
  ${small(160, 134, '3 + PE (L, g1, g2)')}${small(320, 134, '3 + PE (g3, g4, dönüş)')}${small(246, 156, '4 + PE', 'start')}
  ${box(72, 168, 56, 24, 'S1')}${small(100, 205, 'vavien')}${box(212, 168, 56, 24, 'A')}${small(240, 205, 'ara')}${box(352, 168, 56, 24, 'S2')}${small(380, 205, 'vavien')}`,
  440,
  214,
);

// 7) İmpuls (darbe) röle: butonlar paralel, röle kontağı lambayı yakar
const figImp = svg(
  `${small(14, 33, 'L')}${small(14, 203, 'N')}
  ${wire('L1', [[24, 30], [420, 30]])}${wire('N', [[24, 200], [420, 200]])}
  ${wire('L1', [[80, 30], [80, 60]])}${wire('L1', [[140, 30], [140, 60]])}${wire('L1', [[200, 30], [200, 60]])}
  ${dot(80, 30)}${dot(140, 30)}${dot(200, 30)}
  ${wire('ctl', [[80, 100], [80, 118], [200, 118], [200, 100]])}${wire('ctl', [[140, 100], [140, 130]])}${dot(140, 118)}
  ${wire('N', [[140, 170], [140, 200]])}${dot(140, 200)}
  ${push(80, 60, 'B1')}${push(140, 60, 'B2')}${push(200, 60, 'B3')}
  ${coil(140, 130, 'K1')}${small(128, 141, 'A1', 'end')}${small(128, 167, 'A2', 'end')}
  ${wire('L1', [[310, 30], [310, 60]])}${dot(310, 30)}
  ${wire('L1', [[310, 100], [310, 124]])}${wire('L1', [[310, 110], [370, 110], [370, 124]])}${dot(310, 110)}
  ${wire('N', [[310, 146], [310, 200]])}${wire('N', [[370, 146], [370, 200]])}${dot(310, 200)}${dot(370, 200)}
  ${contactNO(310, 60, 'K1')}${lamp(310, 135)}${lamp(370, 135)}
  ${small(250, 160, 'kontak', 'middle')}${small(250, 171, 'her darbede', 'middle')}${small(250, 182, 'konum değiştirir', 'middle')}
  ${leg(24, 222, [['L1', 'faz'], ['ctl', 'buton hattı']])}${leg(200, 222, [['N', 'nötr']])}`,
  440,
  250,
);

// 8) Merdiven otomatı, 4 telli bağlantı
const floors = [220, 320, 420];
const figOto = svg(
  `${small(14, 53, 'L')}${small(14, 173, 'N')}
  ${dev(40, 40, 80, 140, '')}${text(80, 100, 'merdiven')}${text(80, 114, 'otomatı')}
  ${small(114, 53, 'L', 'end')}${small(114, 103, '3', 'end')}${small(114, 133, '↓', 'end')}${small(114, 173, 'N', 'end')}
  ${wire('L1', [[24, 50], [40, 50]])}${wire('N', [[24, 170], [40, 170]])}
  ${wire('L1', [[120, 50], [460, 50]])}${wire('ctl', [[120, 100], [460, 100]])}${wire('L2', [[120, 130], [484, 130]])}${wire('N', [[120, 170], [484, 170]])}
  ${wire('PE', [[24, 192], [484, 192]])}${small(14, 195, 'PE')}
  ${floors
    .map(
      (f) =>
        `${wire('L1', [[f, 50], [f, 55]])}${wire('ctl', [[f, 95], [f, 100]])}${push(f, 55)}${dot(f, 50)}${dot(f, 100)}` +
        `${wire('L2', [[f + 30, 130], [f + 30, 139]])}${wire('N', [[f + 30, 161], [f + 30, 170]])}${lamp(f + 30, 150)}${dot(f + 30, 130)}${dot(f + 30, 170)}` +
        `${wire('PE', [[f + 50, 192], [f + 50, 156]])}${term(f + 50, 156)}${dot(f + 50, 192)}${small(f, 30, `kat ${(f - 120) / 100}`)}`,
    )
    .join('')}
  ${small(128, 45, 'buton beslemesi', 'start')}${small(128, 95, 'buton hattı', 'start')}${small(128, 125, 'lamba hattı', 'start')}${small(128, 165, 'nötr', 'start')}
  ${leg(24, 214, [['L1', 'faz (kahverengi)'], ['ctl', 'buton hattı']])}${leg(250, 214, [['L2', 'lamba hattı (siyah)'], ['N', 'nötr (mavi)']])}`,
  500,
  244,
);

// 9) Hareket sensörü (PIR): L, N, L-out
const figPir = svg(
  `${feedLbl([[110, 'L'], [126, 'N'], [142, 'PE']])}${small(40, 96, 'sigortadan', 'start')}
  <rect class="sk-s hb-dash" x="150" y="96" width="100" height="58" rx="5"/>${small(256, 160, 'buat', 'start')}
  ${dev(148, 22, 84, 40, '')}${small(190, 36, 'PIR sensör')}${small(165, 57, 'L')}${small(190, 57, 'N')}${small(215, 57, '↓')}
  ${wire('L1', [[26, 110], [165, 110], [165, 62]])}
  ${wire('N', [[26, 126], [190, 126], [190, 62]])}${wire('N', [[190, 126], [345, 126], [345, 46], [331, 46]])}${dot(190, 126)}
  ${wire('L1', [[215, 62], [215, 80], [290, 80], [290, 46], [309, 46]])}
  ${wire('PE', [[26, 142], [370, 142], [370, 72]])}${term(370, 72)}${small(379, 75, 'gövde', 'start')}
  ${lamp(320, 46, 'lamba')}${small(252, 75, 'çıkış', 'middle')}
  ${term(165, 110)}${term(190, 126)}${term(230, 142)}
  ${leg(40, 180, LEG3)}`,
  420,
  226,
);

// 10) Işıklı anahtar: kontak açıkken LED kolundan küçük akım lambaya akar
const figIsik = svg(
  `${small(100, 18, 'L')}${wire('L1', [[100, 22], [100, 50]])}
  ${swContact(100, 50)}${small(82, 75, 'kontak açık', 'end')}
  ${wire('L1', [[100, 36], [160, 36], [160, 48]])}${dot(100, 36)}
  <rect class="sk-s" x="153" y="48" width="14" height="22"/>${small(173, 62, `R ≈ ${fmt(Rled / 1000, 0)} kΩ`, 'start')}
  ${wire('L1', [[160, 70], [160, 80]])}<path class="sk-s" d="M152 80 H168 L160 94 Z M152 94 H168"/>${small(173, 92, 'sinyal LED', 'start')}
  ${wire('L1', [[160, 94], [160, 104], [100, 104]])}${dot(100, 104)}
  ${wire('L1', [[100, 90], [100, 130]])}
  ${dev(70, 130, 60, 40, 'LED lamba')}
  ${wire('N', [[100, 170], [100, 200]])}${small(100, 212, 'N')}
  ${arrow(256, 36, 256, 160, '')}${small(264, 100, `≈ ${fmt(Iled, 1)} mA`, 'start')}${small(264, 112, 'sürekli akar', 'start')}
  ${small(340, 150, 'sürücü kondansatörü', 'middle')}${small(340, 162, 'yavaşça dolar →', 'middle')}${small(340, 174, 'sönük yanma / kırpışma', 'middle')}`,
  420,
  222,
);

// 10b) Banyo aspiratörü (gecikmeli): sürekli faz + lambadan anahtarlı faz
const figAsp = svg(
  `${small(40, 96, 'sigortadan', 'start')}${feedLbl([[110, 'N'], [126, 'PE'], [142, 'L']])}
  <rect class="sk-s hb-dash" x="150" y="96" width="190" height="62" rx="5"/>${small(346, 154, 'buat', 'start')}
  ${dev(296, 18, 112, 44, '')}${small(352, 34, 'aspiratör')}${small(320, 56, 'L')}${small(352, 56, 'LS')}${small(384, 56, 'N')}
  ${wire('N', [[26, 110], [170, 110], [170, 46], [189, 46]])}${wire('N', [[170, 110], [384, 110], [384, 62]])}
  ${wire('PE', [[26, 126], [200, 126], [200, 78]])}${term(200, 78)}${small(209, 88, 'gövde', 'start')}
  ${wire('L1', [[26, 142], [230, 142], [230, 175]])}${wire('L1', [[230, 142], [230, 132], [320, 132], [320, 62]])}
  ${wire('L2', [[230, 215], [230, 228], [262, 228], [262, 46], [211, 46]])}${wire('L2', [[262, 82], [352, 82], [352, 62]])}${dot(262, 82)}
  ${lamp(200, 46)}${small(200, 26, 'banyo lambası')}${swContact(230, 175, 'S')}${small(212, 198, 'anahtar', 'end')}
  ${term(170, 110)}${term(200, 126)}${term(230, 142)}${term(262, 142)}
  ${leg(300, 184, [['L1', 'sürekli faz'], ['L2', 'anahtarlı faz (dönüş)'], ['N', 'nötr'], ['PE', 'koruma']])}`,
  460,
  240,
);

// 11) Paralel priz: (a) buattan dallanma, (b) prizden prize atlama
const sk = (x, y, label) =>
  `${dev(x, y, 46, 58, '')}${small(x + 23, y + 72, label)}<path class="sk-s" d="M${x + 4} ${y + 12} H${x + 42} M${x + 4} ${y + 29} H${x + 42} M${x + 4} ${y + 46} H${x + 42}"/>${term(x, y + 12)}${term(x + 46, y + 12)}${term(x, y + 29)}${term(x + 46, y + 29)}${term(x, y + 46)}${term(x + 46, y + 46)}`;
const figPriz = svg(
  `${text(130, 16, '(a) buattan dallanma')}${text(380, 16, '(b) prizden prize atlama')}
  ${feedLbl([[52, 'L'], [69, 'N'], [86, 'PE']])}
  <rect class="sk-s hb-dash" x="40" y="36" width="70" height="66" rx="5"/>${small(75, 31, 'buat')}
  ${wire('L1', [[24, 52], [150, 52]])}${wire('N', [[24, 69], [150, 69]])}${wire('PE', [[24, 86], [150, 86]])}
  ${term(60, 52)}${term(75, 69)}${term(90, 86)}
  ${wire('L1', [[60, 52], [60, 140], [150, 140]])}${wire('N', [[75, 69], [75, 157], [150, 157]])}${wire('PE', [[90, 86], [90, 174], [150, 174]])}
  ${sk(150, 40, 'priz 1')}${sk(150, 128, 'priz 2')}
  <path class="hb-dash sk-s" d="M246 20 V210"/>
  ${small(268, 55, 'L', 'end')}${small(268, 72, 'N', 'end')}${small(268, 89, 'PE', 'end')}
  ${wire('L1', [[272, 52], [300, 52]])}${wire('N', [[272, 69], [300, 69]])}${wire('PE', [[272, 86], [300, 86]])}
  ${wire('L1', [[346, 52], [400, 52]])}${wire('N', [[346, 69], [400, 69]])}${wire('PE', [[346, 86], [400, 86]])}
  ${sk(300, 40, 'priz 1')}${sk(400, 40, 'priz 2')}
  ${small(374, 150, 'priz 1 klemensinden', 'middle')}${small(374, 162, 'arkadaki tüm prizlerin', 'middle')}${small(374, 174, 'akımı geçer', 'middle')}`,
  480,
  216,
);

// ---------------------------------------------------------------- bölüm
export default {
  sections: [
    {
      id: 'temel',
      title: 'Temel kurallar, uç adları ve damar sayıları',
      blocks: [
        { p: 'Bu bölüm, bir dairede ya da iş yerinde en sık bağladığın şeyleri anlatır: anahtarlar, prizler, lambalar ve onları kumanda eden küçük cihazlar. Her bağlantıyı **renkli iletkenli şemayla**, **adım adım** ve **neden öyle yapıldığıyla** birlikte göreceksin. Şemalarda kahverengi faz (L), mavi nötr (N), yeşil-sarı koruma iletkeni (PE), siyah ise vavien gezgin uçları ya da ikinci bir anahtarlı hat için kullanıldı. Bu renkler TS HD 308 renk kurallarına uyar; ayrıntısı için bkz. **Kablolar ve kesit seçimi** bölümü.' },
        { h: 'Değişmez kural: anahtar fazı keser' },
        { p: 'Bir lambayı ister adi anahtarla, ister vavienle, ister sensörle kumanda et; kesilen iletken **her zaman faz** olmalı. Nötr lambaya doğrudan gider; ışıklı, akıllı ya da sensörlü tiplerde anahtar **kutusuna** gelebilir ama **hiçbir zaman kontaktan geçmez**. Nedeni basit: anahtar nötrü keserse lamba yine söner, ama duy, armatür içindeki klemens ve LED sürücüsü gerilim altında kalır. Ampul değiştiren biri, ışık kapalı diye duya dokunur ve çarpılır. Ayrıca nötrü kesilen LED armatürlerde, kablolar arasındaki kapasitif kuplaj yüzünden hafif ışıma ve kırpışma görülür.' },
        { p: 'İkinci kural: **nötr her zaman kendi devresinin nötrüdür.** Bir lambanın fazını A linyesinden, nötrünü B linyesinden alırsan devre çalışır gibi görünür; ama kaçak akım rölesi (RCD) varsa iki devrenin akımları dengesizleşir ve röle sebepsiz atar, sigortayı indirdiğinde de bir iletken hâlâ başka devreden gerilim taşıyabilir. Buat içinde nötrleri "hepsi mavi, birleştireyim" diye tek klemense toplamak, sahada en çok baş ağrıtan hatalardan biridir.' },
        { box: 'warn', title: 'Bağlantıya başlamadan', text: 'Devrenin sigortasını indir, kolunu kilitle ya da üzerine "çalışma var, açma" etiketi as, sonra **gerilim yokluğunu ölç**: önce bildiğin canlı bir prizde test cihazını dene, sonra çalışacağın uçlarda L-N, L-PE ve N-PE arasında ölç, sonra cihazı yine canlı bir kaynakta dene. Kontrol kalemine (tornavida kalem) güvenme; nötr ya da toprak hatalarında yanıltır. Ayrıntılar için bkz. **İş güvenliği ve ilk yardım** bölümü.' },
        { h: 'Anahtar ve kumanda cihazlarının uçları' },
        { p: 'Bir uyarı: günlük dilde "anahtar kapalı" ışığın sönük olması, elektrikte ise "kontak kapalı" akımın geçmesi demektir. Karışmasın diye bu bölümde **ışık yanıyor / ışık sönük** ya da **kontak kapalı / kontak açık** diyoruz. Sen de ekip arkadaşına "kapat" derken neyi kastettiğini söyle.' },
        { p: 'Anahtarların arkasındaki uçlar üreticiye göre farklı işaretlenir ama mantık aynıdır. Adi anahtarda bir giriş (L) ve bir çıkış (↓ ya da L1) vardır; anahtar iki uç arasında köprü kurar, hangisine faz verdiğin elektriksel olarak fark etmez, ama düzen için girişi L ucuna bağla. Vavien anahtarda üç uç vardır: **ortak uç** (çoğu zaman L, P ya da COM yazar, bazen farklı renkli vidadır) ve iki **gezgin uç** (L1 ve L2 ya da oklarla gösterilir; bu uçlara giden iki damara sahada **korespondan** da denir). Ara (kronik) anahtarda dört uç vardır: iki giriş, iki çıkış.' },
        {
          table: {
            head: ['Cihaz', 'Uç sayısı', 'Anahtar kutusuna gelen iletken', 'Ne işe yarar'],
            rows: [
              ['Adi anahtar', '2 (L, ↓)', '2: faz + dönüş (gerekirse PE)', 'Bir lambayı ya da grubu tek yerden yakar'],
              ['Komütatör', '3 (L, ↓1, ↓2)', '3: faz + 2 dönüş', 'İki lamba grubunu ayrı ayrı yakar (avize)'],
              ['Vavien', '3 (ortak, 2 gezgin)', '3: ortak + 2 gezgin', 'Bir lambayı iki yerden yakar'],
              ['Ara (kronik)', '4 (2 giriş, 2 çıkış)', '4: 2 gelen gezgin + 2 giden gezgin', 'İki vavien arasına girer; 3. ve sonraki yerler'],
              ['Buton (impuls için)', '2', '2: faz + buton hattı', 'Darbe verir, kendi konumu yoktur'],
              ['Işıklı adi anahtar', '2 veya 3 (N ucu olan var)', '2 (nötrsüz) ya da 3 (nötrlü)', 'Karanlıkta yeri bulunur; kaçak akım yaratabilir'],
              ['Dimmer (2 telli)', '2 (L, ↓)', '2: faz + dönüş', 'Işık şiddetini ayarlar'],
              ['PIR sensör (3 telli)', '3 (L, N, ↓)', '3: faz + nötr + çıkış', 'Hareket varken lambayı yakar'],
              ['Panjur anahtarı', '3 (L, ↑, ↓)', '3: faz + yukarı + aşağı', 'Mekanik ya da elektriksel kilitlidir: iki yön aynı anda verilemez. Yerine komütatör takılmaz'],
            ],
          },
        },
        { p: 'Aşağıdaki resimlerde bu bölümde adı geçen anahtar, priz ve kumanda cihazlarını görebilirsin. Malzemeyi rafta tanımak, bağlantıyı bilmek kadar önemlidir: vavien isteyip komütatör almak en sık yapılan alışveriş hatasıdır.' },
        { gallery: 'anahtar-priz' },
        { h: 'Hatlarda kaç damar gerekir?' },
        { p: 'Kablo çekmeden önce her hat parçasında kaç iletken gideceğini bil, yoksa sıva kapandıktan sonra bir damar eksik kalır. **Kesit:** Elektrik İç Tesisleri Yönetmeliği’ne göre bakırda aydınlatma linyesi en az 2,5 mm², anahtar ve lamba sortileri en az 1,5 mm², priz hatlarının tamamı en az 2,5 mm²’dir. Buattan anahtara ve lambaya inen damarlar 1,5 mm² olduğu için aydınlatmanın sigortası 10 A seçilir. Aşağıdaki tablo, en yaygın bağlantılar için **buat ile cihaz arasında** gereken iletken sayısını verir. Metal kasalı armatür ve metal kutulu cihazlar için PE her zaman eklenir; plastik anahtar için PE gerekmez gibi görünse de birçok usta, ileride metal kapaklı bir anahtar takılabileceği için PE’yi yine de kutuya kadar getirir.' },
        {
          table: {
            head: ['Bağlantı', 'Hat parçası', 'Gereken iletken', 'Not'],
            rows: [
              ['Adi anahtar', 'buat → anahtar', '2 (L, dönüş)', 'Nötr anahtara gitmez'],
              ['Adi anahtar', 'buat → lamba', '2 + PE (dönüş, N)', 'Armatür gövdesine PE'],
              ['Komütatör', 'buat → anahtar', '3 (L, dönüş 1, dönüş 2)', ''],
              ['Komütatör', 'buat → avize', '3 + PE (dönüş 1, dönüş 2, N)', 'Avizede iki grup'],
              ['Vavien', 'buat → S1', '3 (L, g1, g2)', 'L ortak uca'],
              ['Vavien', 'buat → S2', '3 (g1, g2, dönüş)', 'Ortak uç dönüş verir'],
              ['Vavien + ara', 'buat → ara anahtar', '4 (g1, g2, g3, g4)', 'Her ara anahtar için ayrı 4 damar'],
              ['İmpuls röle', 'buat → her buton', '2 (L, buton hattı)', 'Butonlar paralel'],
              ['Merdiven otomatı (4 telli)', 'kolon boyunca', '4 + PE (L, buton, lamba, N)', 'Otomat panoda'],
              ['PIR sensör', 'buat → sensör', '3 (L, N, çıkış)', 'Sensör nötrsüz çalışmaz (çoğu model)'],
            ],
          },
        },
        { box: 'tip', title: 'Renk disiplini', text: 'Faz için kahverengi, nötr için mavi, toprak için yeşil-sarı kesin kuraldır. Anahtar dönüşü ve vavien gezginleri için ayrı bir renk (siyah ya da gri) seçmek zorunlu değildir ama sökülen bir anahtarın arkasında hangi damarın ne olduğunu bir bakışta görmeni sağlar. Tek renk kablo varsa uçlara numaralı halka ya da renkli makaron geçir. **Mavi damarı faz olarak, yeşil-sarıyı başka bir şey olarak asla kullanma.**' },
        { box: 'tip', title: 'Akıllı anahtara hazırlık', text: 'Akıllı anahtar, sensörlü anahtar ve nötrlü ışıklı anahtar, kutuda **nötr** ister. Yeni tesisatta anahtar inişine bir de mavi damar çek ve ucunu klemensle kapatıp kutuda bırak; kasayı da derin seç. Bugün bir damar fazladan gider, yıllar sonra duvar kırılmaz.' },
        { box: 'mistake', title: 'Nötrü anahtardan geçirmek', text: 'Eski binalarda sık görülür: anahtara mavi ve kahverengi gelir, biri lambaya gider. Lamba "çalışır" ama ışık sönükken duy fazlıdır. Ölçerek bul: ışık sönükken lambanın faz ucu ile PE arasında hâlâ 230 V varsa anahtar fazı değil nötrü kesiyordur. Çözüm, buatta faz ile nötrün yerini değiştirmek ve anahtara fazın gitmesini sağlamaktır; mavi damar fazda kalıyorsa ucuna kahverengi makaron geçir ya da kabloyu yenile.' },
      ],
    },
    {
      id: 'adi-anahtar',
      title: 'Adi anahtar: bir ve birden çok lamba',
      blocks: [
        { p: 'Adi anahtar, tek kontaklı en basit anahtardır: kontak kapanınca faz lambaya geçer, açılınca kesilir. Bütün diğer bağlantılar bunun üzerine kurulduğu için önce bunu ezbere bilmelisin. Konutta tesisat **buat üzerinden** yapılır: linye buata gelir, buattan anahtara ve lambaya ayrı kablolar gider. Böylece anahtar kutusuna yalnız iki damar iner, ek yerleri buatta toplanır ve arıza ararken tek noktada ölçüm yaparsın.' },
        { fig: figAdi, caption: 'Adi anahtar ile tek lamba. Faz (L) buatta klemense girer ve anahtara iner; anahtardan dönen faz (anahtar dönüşü) buattaki ikinci klemenste lambaya gider. Nötr ve PE anahtara uğramadan doğrudan armatüre gider. Kareler klemensleri, noktalar iletken birleşimlerini gösterir.' },
        { p: 'Aşağıdaki canlı şemada anahtara bas, fazın lambaya nasıl ulaştığını izle; sonra multimetreyle ışık yanarken ve sönükken lambanın uçlarını ölç.' },
        { live: 'adi-anahtar' },
        { h: 'Adım adım bağlantı' },
        {
          steps: [
            'Sigortayı indir, kilitle/etiketle, gerilim yokluğunu ölç.',
            'Buattaki kabloları ayır: linyeden gelen (L, N, PE), anahtara giden (2 damar), lambaya giden (2 damar + PE). Her kablonun ucuna kısa bir etiket ya da kalemle işaret koy.',
            'Damarları buat kenarından 10–15 cm kalacak şekilde kes, ucundan 10–12 mm yalıtım soy (klemensin üzerindeki soyma ölçüsüne uy).',
            '**Faz klemensi:** linyeden gelen kahverengi + anahtara giden kahverengi (anahtarın L girişi).',
            '**Dönüş klemensi:** anahtardan dönen damar + lambaya giden kahverengi.',
            '**Nötr klemensi:** linyeden gelen mavi + lambaya giden mavi (linye devam ediyorsa sonraki buata giden mavi de buraya).',
            '**PE klemensi:** bütün yeşil-sarılar.',
            'Anahtarda gelen fazı L ucuna, dönüşü ↓ ucuna bağla; vidalıysa vidayı sık, yaylıysa damarı sonuna kadar it ve hafifçe çekerek tuttuğunu kontrol et.',
            'Lambada (duy ya da armatür klemensi) dönüşü L’ye, maviyi N’ye, yeşil-sarıyı armatür gövdesindeki toprak vidasına bağla. E27 duyda faz **orta kontağa**, nötr diş (gövde) kısmına gelmelidir.',
            'Kapakları kapatmadan önce süreklilik ve yalıtım ölçümünü yap (bkz. son kısım), sonra enerji ver ve dene.',
          ],
        },
        { box: 'tip', title: 'E27 duyda orta kontak', text: 'Duyun dişli kovanı, ampul takılırken parmağın değebileceği kısımdır. Faz orta kontağa bağlanırsa dişli kovan, nötr tarafında kalır ve parmağının değebileceği yer fazlı olmaz. Bu bir **ek** önlemdir: ampulü yine enerjiyi keserek değiştir, çünkü nötrün kopuk ya da fazla nötrün yer değiştirmiş olması kovanı gerilimli yapabilir. Duyda "faz ortaya" kuralını alışkanlık hâline getir.' },
        { h: 'Bir anahtarla iki ya da daha çok lambayı birlikte yakmak' },
        { p: 'Koridorda iki aplik, salonda birkaç spot gibi aynı anda yanacak lambalar için anahtar sayısı değişmez; yalnız **anahtar dönüşü ve nötr her lambaya paralel** dağıtılır. Lambalar seri bağlanmaz: seri bağlanırsa her birine gerilimin bir kısmı düşer, LED sürücüler hiç çalışmaz ya da kırpışır.' },
        { fig: figIki, caption: 'Tek anahtarla iki lamba. Dönüş ve nötr, buattan çıktıktan sonra iki lambaya paralel dallanır. Gerçek tesisatta dallanma bir buatta ya da birinci armatürün çift girişli klemensinde yapılır; ikinci lambanın PE’si de aynı yoldan gelir (şemada sade tutmak için yalnız birinci lambanın PE’si çizildi).' },
        {
          list: [
            'Lamba sayısı arttıkça dönüş iletkeninden geçen akım toplanır; yine de konutta aydınlatma akımları küçüktür. 10 adet 10 W LED spot yaklaşık 0,5 A çeker.',
            'Spotları prizden prize atlar gibi zincirleyeceksen her spotun klemensi iki giriş kabul etmeli; tek girişli klemense iki damar sıkıştırma.',
            'Çok sayıda LED spot aynı anda yandığında sürücülerin **ilk çekiş (inrush) akımı** kısa süreli çok yükselir. Çok kalabalık gruplarda B tipi sigorta atıyorsa grubu bölmek ya da üreticinin "bir sigortaya en çok kaç sürücü" tablosuna bakmak gerekir.',
          ],
        },
        { box: 'mistake', title: 'Lambaları seri bağlamak', text: 'İki aplikten birincisinin nötr ucunu ikincisinin faz ucuna bağlamak "tek kabloyla iki lamba" kestirmesidir: iki lamba sönük yanar ya da hiç yanmaz, biri bozulunca diğeri de söner. Her lamba L ve N arasına doğrudan, paralel bağlanır.' },
        { box: 'warn', text: 'Anahtar kutusu metal ise ya da metal kapaklı anahtar takılıyorsa kutuya PE getir ve bağla. Plastik kutuda boşta kalan yeşil-sarıyı kısaltıp yalıt, kutuda başka hiçbir yere değmesin.' },
      ],
    },
    {
      id: 'komutator',
      title: 'Komütatör: iki lamba grubunu ayrı yakmak',
      blocks: [
        { p: 'Komütatör (seri anahtar), tek kasa içinde iki adi anahtar gibidir: bir ortak faz girişi ve iki ayrı çıkışı vardır. Çok kollu avizede bir grup ampulü ya da salonda avize ile gizli aydınlatmayı ayrı ayrı yakmak için kullanılır. Kasanın üzerinde iki tuş görürsün; her tuş kendi çıkışını açıp kapatır.' },
        { fig: figKom, caption: 'Komütatör ile iki lamba grubu. Faz, komütatörün ortak girişine iner ve iki kontağa birden dağılır. Her kontağın çıkışı ayrı bir dönüş iletkeniyle buata çıkar ve kendi lamba grubuna gider. Nötr iki gruba ortaktır. Nokta olmayan kesişmelerde iletkenler birbirine bağlı değildir.' },
        { p: 'Canlı şemada iki tuşa ayrı ayrı ve birlikte bas; ortak fazın iki dönüşe nasıl bölündüğünü izle.' },
        { live: 'komutator' },
        { h: 'Bağlantı sırası' },
        {
          steps: [
            'Buattan komütatöre 3 damar indir: faz (kahverengi), dönüş 1, dönüş 2 (siyah/gri ya da numaralı).',
            'Komütatörde faz ortak uca (L ya da P), dönüşler ↓1 ve ↓2 uçlarına gider. Hangi tuşun hangi çıkışı kumanda ettiğini kasadaki işaretten ya da süreklilik ölçüsüyle bul.',
            'Avizeye 3 damar + PE çık: dönüş 1, dönüş 2, nötr ve PE. Avizenin içinde iki grubun ortak nötrü ve ayrı faz uçları vardır (çoğu zaman kahverengi ve siyah çıkış, mavi ortak).',
            'Buatta: linye fazı ile komütatöre giden fazı birleştir; dönüş 1’i avizenin 1. grubuna, dönüş 2’yi 2. grubuna bağla; nötrleri ve PE’leri kendi klemenslerinde topla.',
            'Deneme: tuş 1 yalnız 1. grubu, tuş 2 yalnız 2. grubu yakmalı. İkisi birlikte basılınca hepsi yanar.',
          ],
        },
        { box: 'tip', title: 'Avize hazırlığı', text: 'Kaba tesisatta tavana 3 damar + PE çıkmak, avize sonradan komütatörlü olsa da olmasa da seni kurtarır. Tek gruplu avize takılırsa fazla damarın ucunu yalıtıp buatta boşta bırakırsın; sonradan iki grup istenirse sıva kırmadan bağlarsın.' },
        { box: 'mistake', title: 'Komütatörü vavien sanmak', text: 'Komütatör ile vavienin ikisi de üç uçludur ve kasaları benzer. Komütatörün iki tuşu, vavienin tek tuşu vardır; ama tek tuşlu komütatör de, çift tuşlu çift vavien de bulunur. Kasanın arkasındaki şemaya bak ya da ölç: vavien bir tuşla iki gezgin arasında geçiş yapar (ortak uç her zaman birine bağlıdır); komütatörde iki çıkış aynı anda açık ya da kapalı olabilir.' },
        { p: '**Çift adi anahtar** (iki tuşlu, dört uçlu) komütatörden farklıdır: iki tamamen bağımsız anahtardır, girişleri ayrıdır. Banyoda lamba ve aspiratörü ayrı sigortalardan besliyorsan çift anahtar kullanırsın; aynı sigortadan besleniyorsa girişleri kasada köprüleyip komütatör gibi de kullanabilirsin. Köprüyü kasanın kendi köprü klemensiyle ya da kısa bir damarla yap, iki farklı linyenin fazını aynı kasaya bağlıyorsan köprü kurma ve kapağın iç yüzüne "iki ayrı devre" yaz.' },
      ],
    },
    {
      id: 'vavien',
      title: 'Vavien ve ara (kronik) anahtar: çok yerden kumanda',
      blocks: [
        { p: 'Bir lambayı iki farklı yerden yakıp söndürmek için **iki vavien anahtar** kullanılır: merdivenin altı ve üstü, uzun koridorun iki ucu, yatak odasının kapısı ve yatak başı. Vavien bir değiştirici kontaktır: ortak uç, tuşun konumuna göre iki gezgin uçtan birine bağlanır. İki vavienin gezgin uçları birbirine iki iletkenle (gezginler) bağlanır. İki anahtar aynı gezgine bakıyorsa devre kapanır ve lamba yanar; farklı gezginlere bakıyorsa devre açıktır. Hangi anahtara basarsan bas, durum değişir.' },
        { fig: figVav, caption: 'Vavien ile iki yerden kumanda (ilke şeması, anahtarlar yatay çizildi). Faz S1’in ortak ucuna girer, iki gezgin iletken S1 ile S2’yi bağlar, S2’nin ortak ucu lambaya dönüş verir. Şekildeki konumda iki anahtar da alt gezgine baktığı için lamba yanar; hangisine basılsa söner.' },
        { p: 'Canlı şemada S1 ve S2’ye sırayla bas: hangi korespondan telin fazı taşıdığı değişir, lamba her basışta durum değiştirir. Dört konumun hepsini dene.' },
        { live: 'vavien' },
        { h: 'Vavien bağlantısı adım adım' },
        {
          steps: [
            'Önce **ortak ucu bul**. Kasada "L", "P", "COM" yazısı, farklı renk vida ya da şema vardır. Yoksa multimetreyi süreklilik konumuna al: bir ucu sabit tut, tuşu iki konuma getir; her iki konumda da iki farklı uçtan biriyle bağlantı veren uç ortak uçtur.',
            'Buattan S1’e 3 damar indir: faz (kahverengi) + iki gezgin (siyah ve gri ya da numaralı).',
            'Buattan S2’ye 3 damar indir: iki gezgin + dönüş (kahverengi).',
            'S1’de faz ortak uca; gezgin 1 ve gezgin 2 gezgin uçlara gider.',
            'S2’de dönüş ortak uca; gezginler gezgin uçlara gider. Gezginlerin hangisinin hangi uca geldiği fark etmez; çaprazlarsan yalnız "açık" ve "kapalı" konumlar yer değiştirir.',
            'Buatta: S1’den gelen gezgin 1 ile S2’ye giden gezgin 1’i, gezgin 2’leri de kendi aralarında birleştir. S2’den gelen dönüşü lambaya giden kahverengiye bağla. Nötr ve PE doğrudan lambaya.',
            'Deneme: dört konum kombinasyonunu da dene (S1 aşağı/yukarı × S2 aşağı/yukarı). İki kombinasyonda yanmalı, ikisinde sönmeli; her iki anahtar da tek başına lambanın durumunu değiştirmeli.',
          ],
        },
        { box: 'mistake', title: 'Ortak ucu karıştırmak', text: 'En yaygın vavien hatası, fazı ya da dönüşü bir gezgin uca bağlamaktır. Belirtisi tipiktir: lamba yalnız bir anahtarın belirli konumunda çalışır ya da bir anahtar "ölü" kalır. Ölçmeden ve kasaya bakmadan "ortadaki vida ortaktır" diye varsayma; birçok modelde ortak uç kenardadır.' },
        { h: 'Üç ve daha çok yerden kumanda: ara (kronik) anahtar' },
        { p: 'İkiden fazla yerden kumanda gerekiyorsa uçlara yine iki vavien konur, aradaki her ek nokta için bir **ara anahtar** (kronik, çapraz anahtar) eklenir. Ara anahtar, iki gezgin iletkeni ya düz geçirir ya da çaprazlar. Tuşa her basışta gezginler yer değiştirdiği için lambanın durumu değişir. Dört yerden kumanda için 2 vavien + 2 ara, beş yerden kumanda için 2 vavien + 3 ara gerekir; genel kural: **n yer için 2 vavien ve n − 2 ara anahtar.**' },
        { fig: figAra, caption: 'Vavien + iki ara anahtar ile dört yerden kumanda. Ara 1 düz konumda, ara 2 çapraz konumda. Her ara anahtarın iki girişi önceki anahtarın gezginlerine, iki çıkışı sonrakinin gezginlerine bağlanır. Şekildeki konumda faz S1’in alt gezgininden girer, ara 1’den düz geçer, ara 2’de üst gezgine geçer; S2 de üst gezgine baktığı için lamba yanar. Herhangi bir anahtara basılırsa söner.' },
        { p: 'Canlı şemada üç yerden kumandayı dene: ara anahtara basınca korespondan tellerin çaprazlandığını gör.' },
        { live: 'vavien-ara' },
        {
          list: [
            'Ara anahtarın dört ucunu karıştırma: **giriş çifti** önceki anahtardan gelen iki gezgini, **çıkış çifti** sonraki anahtara giden iki gezgini alır. Kasada çoğu zaman oklarla ya da 1-2 / 3-4 diye işaretlidir. Bir giriş ile bir çıkışı karıştırırsan (ör. g1 ile g3 aynı çifte gelirse) ara anahtar bir konumda önceki anahtarın iki gezginini birbirine köprüler, sonrakine faz geçmez: o konumda lambayı **hiçbir anahtar yakamaz**, öbür konumda her şey normal görünür.',
            'Gezgin çiftleri karışmasın diye her çift için farklı renk ya da numara kullan: S1-ara arası g1/g2, ara-S2 arası g3/g4.',
            'Beş, altı yerden kumanda gerekiyorsa vavien-ara zinciri çok damar ve çok ek yeri ister; bu durumda **impuls röle** (sonraki kısım) çok daha sade ve güvenilirdir.',
          ],
        },
        { box: 'mistake', title: 'Merdiven vavieninde ödünç nötr', text: 'Dubleks evde klasik tuzak: faz alt katın aydınlatma linyesinden, lambanın nötrü üst katın buatından alınır; "en yakın mavi" oradadır. Işık yanar, ama akım bir linyeden gidip öbüründen döner: iki linye ayrı RCD’deyse ikisi de atar, üst katın sigortası inikken nötr hâlâ akım taşır. Vavienin fazı, dönüşü ve lambanın nötrü **aynı linyeden** gelmelidir.' },
        { fig: figPlan, caption: 'Vavien + ara tesisatında kablo planı: buat ile her cihaz arasında kaç damar gider. g1-g2 birinci gezgin çifti (S1 ↔ ara), g3-g4 ikinci gezgin çifti (ara ↔ S2). Metal kasalı ya da sonradan metal kapak takılabilecek kutular için PE de eklenir.' },
        { h: 'Hangi çözümü seçersin?' },
        {
          table: {
            head: ['İstek', 'Çözüm', 'Neden'],
            rows: [
              ['Tek yerden bir lamba', 'Adi anahtar', 'En ucuz, arızası en az'],
              ['Tek yerden iki grup', 'Komütatör', 'Tek kutu, üç damar'],
              ['İki yerden bir lamba', 'İki vavien', 'Röle ve elektronik yok, onlarca yıl dayanır'],
              ['Üç yerden bir lamba', 'Vavien + ara ya da impuls röle', 'Kısa hatta vavien-ara, dağınık kutularda impuls'],
              ['Dört ve daha çok yer', 'İmpuls röle', 'Her noktaya iki damar yeter; ekler azalır'],
              ['Basınca yansın, unutulunca sönsün', 'Merdiven otomatı', 'Süreyi sen ayarlarsın'],
              ['Eller dolu, geçiş alanı', 'PIR sensör', 'Kiler, antre, garaj; oturulan odada rahatsız eder'],
              ['Hazır tesisatta ikinci kumanda, duvar kırılmayacak', 'Kablosuz alıcı-verici ya da akıllı anahtar', 'Alıcı buata sığmalı, nötr istiyorsa orada nötr olmalı'],
            ],
          },
        },
        {
          calc: {
            title: 'Kaç anahtar, kaç damar?',
            inputs: [{ k: 'n', label: 'Kumanda noktası', v: 4, options: [2, 3, 4, 5, 6, 7, 8, 10, 12].map((n) => [n, `${n} yer`]) }],
            out: (v) => {
              const n = Number(v.n);
              if (!(n >= 2)) return 'En az iki nokta seç.';
              const s = kumanda(n);
              return `Vavien çözümü: 2 vavien${s.ara ? ` + ${s.ara} ara anahtar` : ''}, kutulara inen toplam **${s.damar} damar**. İmpuls röle: ${n} buton, toplam **${s.impuls} damar** + röle. ${n <= 2 ? 'İki yerde vavien daha basit.' : n === 3 ? 'İkisi de olur; kutular birbirine yakınsa vavien-ara, uzaksa impuls.' : 'Bu sayıda impuls röle daha sade.'}`;
            },
          },
        },
        {
          example: {
            title: 'Örnek: beş noktadan kumanda edilen koridor',
            q: `Uzun bir otel koridorunda lambalar ${nPoints} ayrı noktadan kumanda edilecek. Vavien-ara çözümünde kaç anahtar ve hangi hatlarda kaç damar gerekir? Aynı iş impuls röleyle nasıl yapılır?`,
            given: [`Kumanda noktası: ${nPoints}`, 'Tüm anahtarlar ortak bir buat hattı üzerinde'],
            steps: [
              `Vavien-ara: uçlarda 2 vavien, arada ${nPoints} − 2 = ${nInter} ara anahtar.`,
              `Buat → S1: 3 damar (L + 2 gezgin); buat → her ara: 4 damar (2 gelen + 2 giden gezgin) → ${nInter} × 4 = ${nInter * 4} damar; buat → S2: 3 damar (2 gezgin + dönüş). Lambaya: dönüş + N + PE.`,
              `Toplam anahtar kutusuna inen damar: 3 + ${nInter * 4} + 3 = ${3 + nInter * 4 + 3}; buatlarda ${(nPoints - 1) * 2} gezgin eki yapılır.`,
              `İmpuls röle çözümü: ${nPoints} buton paralel bağlanır; her butona yalnız 2 damar (faz + buton hattı) iner → ${nPoints * 2} damar. Röle panoda ya da buatta durur.`,
            ],
            result: `Vavien-ara ile ${2 + nInter} anahtar ve ${3 + nInter * 4 + 3} damar; impuls röleyle ${nPoints} buton ve ${nPoints * 2} damar. ${nPoints} noktada impuls röle hem daha az kablo hem daha kolay arıza arama demektir.`,
          },
        },
      ],
    },
    {
      id: 'impuls-otomat',
      title: 'İmpuls röle ve merdiven otomatı',
      blocks: [
        { h: 'İmpuls (darbe) röle' },
        { p: 'İmpuls röle, her darbede kontağının konumunu değiştiren bir röledir: butona bir kez bas, lamba yanar; bir daha bas, söner. Butonlar **paralel** bağlanır, sayısı sınırsıza yakındır ve her butona yalnız iki damar gider. Röle genellikle panoda DIN rayına takılan modüler tiptir; buat içine giren küçük tipleri de vardır. Bobin gerilimi çoğu zaman 230 V AC’dir; 12/24 V bobinli tiplerde butonlar düşük gerilimle çalışır, bu da ıslak hacim yakınındaki butonlar için avantajdır.' },
        { fig: figImp, caption: 'İmpuls röle ile çok noktadan kumanda. B1, B2, B3 butonları paralel bağlıdır; hangisine basılırsa basılsın röle bobinine (A1-A2) kısa bir darbe gider. Röle kontağı K1 her darbede açılır ya da kapanır ve lambaları besler. Sadelik için PE gösterilmedi; armatür gövdelerine PE yine bağlanır.' },
        { p: 'Canlı şemada butonlara bas: her darbede bobin bir an çeker, kontak konum değiştirir ve öyle kalır.' },
        { live: 'impuls-role' },
        {
          steps: [
            'Röleyi panoda aydınlatma sigortasının altına yerleştir. Sigortanın çıkışından röle kontağının girişine (çoğu zaman 1 ya da L) ve butonların ortak faz hattına faz ver.',
            'Butonları paralel bağla: her butonun bir ucu faz, diğer ucu ortak buton hattı (turuncu/siyah ya da numaralı damar).',
            'Buton hattını bobinin A1 ucuna, A2 ucunu nötre bağla.',
            'Kontağın çıkışını (2 ya da ↓) lamba hattına, lambaların nötrünü aynı devrenin nötrüne bağla.',
            'Deneme: her butonla ayrı ayrı yak-söndür. Bazı rölelerin önünde elle kumanda kolu vardır; buton hattında arıza aradığında röleyi elle çalıştırarak kontak tarafını ayrıca dene.',
          ],
        },
        { box: 'warn', title: 'Butona anahtar takma', text: 'İmpuls rölede **buton** (geri yaylı, bırakınca açılan) kullanılır. Yanlışlıkla adi anahtar takılırsa bobin sürekli enerjili kalır, ısınır ve yanar. Işıklı buton kullanacaksan rölenin ışıklı butona uygun olduğunu (kaçak akımla tetiklenmediğini) üretici belgesinden kontrol et; değilse butonun lambasını nötr klemensi olan tiple besle.' },
        { h: 'Merdiven otomatı (zaman rölesi)' },
        { p: 'Apartman merdiveninde ışık, herhangi bir kattaki butona basılınca yanar, ayarlanan süre (genellikle 1–7 dakika, tipe göre daha uzun) dolunca kendiliğinden söner. Bunu **merdiven otomatı** yapar: butondan gelen darbeyle kontağını kapatan ve zaman dolunca açan bir zaman rölesidir. Panoda DIN rayına takılır; üzerinde süre ayar düğmesi ve çoğu zaman "sürekli açık" konumu bulunur (temizlik ya da taşınma günleri için).' },
        { fig: figOto, caption: 'Merdiven otomatının 4 telli bağlantısı. Kolon (merdiven boşluğu) boyunca dört iletken + PE gider: buton beslemesi (L), buton hattı (otomatın 3 numaralı girişi), lamba hattı (otomatın ↓ çıkışı) ve nötr. Her kattaki buton L ile buton hattı arasına, her lamba lamba hattı ile nötr arasına bağlanır. Uç adları modele göre değişir.' },
        { p: 'Canlı şemada bir katın butonuna bas, bütün lambaların yandığını ve süre dolunca söndüğünü izle.' },
        { live: 'merdiven-otomati' },
        {
          steps: [
            'Otomatı ortak alan aydınlatma sigortasının altına yerleştir; L ve N uçlarına besleme ver.',
            '**4 telli bağlantı:** kolon boyunca L (buton beslemesi), buton hattı, lamba hattı ve N çek. Butonları L ile buton hattı arasına, lambaları lamba hattı ile N arasına bağla.',
            'Buton hattını otomatın buton girişine (çoğu modelde 3), lamba hattını çıkışa (↓) bağla.',
            'Süreyi ayarla: merdivenin en alt katından en üst kata yavaş yürüyen biri için yeterli olmalı; yaşlıların oturduğu binalarda süreyi kısa tutma.',
            'Deneme: her kattaki butonla dene, süre sonunda sönmeyi bekle. Varsa "uyarı" (sönmeden önce kısa kırpma) işlevini yönetimle konuş.',
          ],
        },
        { p: '**3 telli bağlantı:** bazı otomatlar, kolonda bir iletkeni azaltan 3 telli bağlantıya izin verir; bu bağlantıda butonlar ayrı bir faz beslemesi almaz, buton ve lamba hatları otomatın şemasındaki özel düzene göre bağlanır. Hangi ucun neyle paylaşıldığı **modele göre değişir**; birçok modelde 3 telli bağlantıda ışıklı buton kullanılamaz. Bu yüzden 3 telli bağlantıyı her zaman otomatın üzerindeki ya da belgesindeki şemaya birebir uyarak yap; şema yoksa 4 telli bağlantıyı tercih et. Eski binalarda 3 telli tesisata yeni otomat takarken yeni otomatın 3 telli bağlantıyı desteklediğinden emin ol.' },
        { box: 'mistake', title: 'Lambayı buton hattına bağlamak', text: 'Bir katta lamba yanlışlıkla buton hattına bağlanırsa, otomatın buton girişi sürekli lamba üzerinden nötre çekilir: ışık hiç sönmez ya da otomat düzensiz çalışır. Bir katta "ışık sönmüyor" şikâyeti varsa önce o kattaki son eklenen armatürün bağlantısına bak.' },
        { box: 'tip', text: 'Merdiven otomatı ve impuls rölenin kontak akımı sınırlıdır (çoğu modelde 10–16 A omik yük, LED yükte çok daha az). Çok sayıda LED armatür bağlanacaksa üreticinin LED yük tablosuna bak; aşırı ilk çekiş akımı kontakları yapıştırabilir. Gerekirse otomatın çıkışıyla bir kontaktörü sür.' },
      ],
    },
    {
      id: 'sensor-dimmer',
      title: 'Hareket sensörü, dimmer ve ışıklı anahtar',
      blocks: [
        { h: 'Hareket sensörü (PIR)' },
        { p: 'Pasif kızılötesi (PIR) sensör, görüş alanında ısı yayan bir cismin hareketini algılar ve çıkışını ayarlanan süre kadar açık tutar. Konutta antre, kiler, balkon, garaj ve apartman girişinde kullanılır. Çoğu sensör **üç uçludur**: L (faz girişi), N (nötr, sensörün kendi elektroniği için) ve ↓ ya da L-out (lambaya giden anahtarlı faz). Sensörün elektroniği sürekli besleme istediği için nötr şarttır; nötrsüz (2 telli) sensörler de vardır ama yük üzerinden küçük bir akım çekerek beslendikleri için LED lambalarla sorun çıkarabilir.' },
        { fig: figPir, caption: 'Tavan tipi PIR sensörün bağlantısı. Sensöre faz ve nötr gelir; sensörün çıkışı (↓) lambaya anahtarlı faz verir. Nötr klemensi hem sensörü hem lambayı besler. Sensör çıkışından lamba girişine giden iletken kahverengi (anahtarlı faz) olmalıdır.' },
        { p: 'Canlı şemada hareketi başlat; L ve N’nin sensörü sürekli beslediğini, lambaya giden fazın (L’) yalnız algılama süresince geldiğini multimetreyle gör.' },
        { live: 'pir-sensor' },
        {
          steps: [
            'Sensörü, algılama alanı insanların geçtiği yöne **dik** (yan yana geçecekleri biçimde) bakacak şekilde konumla; doğrudan sensöre doğru yürüyen birini PIR geç algılar.',
            'Isı kaynaklarına (kombi bacası, klima dış ünitesi, güneş alan cam) bakmasını engelle; yanlış tetiklenme olur.',
            'L ucuna faz, N ucuna nötr, ↓ ucuna lambanın fazını bağla. Lamba nötrünü buattaki nötr klemensinden al.',
            'Ayarlar: süre (TIME), ışık eşiği (LUX; gündüz çalışmasın diye), hassasiyet (SENS). İlk denemede süreyi en kısaya, ışık eşiğini "her zaman" konumuna al; çalıştığını gördükten sonra ayarla.',
            'Dış mekânda IP sınıfı en az IP44 olsun, kablo girişi alttan yapılsın.',
          ],
        },
        { box: 'tip', title: 'Elle açma', text: 'Sensörün önüne bir adi anahtar koyarsan sensörü tamamen kapatabilirsin. Sensörün çıkışına paralel bir anahtar koyarsan "sürekli yak" işlevi elde edersin (temizlikte, uzun işlerde). İkisini birden istiyorsan sensörün kendi elle kumanda girişi olup olmadığına bak.' },
        { h: 'Dimmer (ışık ayarlayıcı)' },
        { p: 'Dimmer, lambaya giden gerilimin dalga şeklini keserek gücü azaltır. Akkor ve halojen lambalarda sorunsuz çalışır, LED lambalarda ise **hem lamba "kısılabilir" (dimmable) olmalı hem dimmer LED’e uygun olmalı.** İki temel tip vardır: **önden kesim** (leading edge, triyak tabanlı; manyetik trafolu halojen için) ve **arkadan kesim** (trailing edge, MOSFET tabanlı; elektronik trafo ve çoğu LED sürücü için). Uyumsuz eşleşme vızıldama, kırpışma, dar ayar aralığı ya da sürücü arızası yapar.' },
        {
          table: {
            head: ['Yük', 'Uygun dimmer', 'Dikkat'],
            rows: [
              ['Akkor, 230 V halojen', 'Önden ya da arkadan kesim', 'Sorun çıkmaz; dimmerin maksimum gücünü aşma'],
              ['Manyetik (sargılı) trafolu 12 V halojen', 'Önden kesim (endüktif yüke uygun)', 'Trafo boşta çalışmasın; vızıldama olabilir'],
              ['Elektronik trafolu 12 V halojen', 'Arkadan kesim', 'Trafonun kısılabilir olduğundan emin ol'],
              ['Kısılabilir LED lamba (230 V)', 'LED uyumlu, çoğunlukla arkadan kesim', 'Minimum yükü ve LED için maksimum gücü kontrol et'],
              ['Kısılamaz LED', 'Hiçbiri', 'Kırpışır, ömrü kısalır; normal anahtar kullan'],
              ['LED şerit (sürücülü)', 'Sürücünün desteklediği yöntem (faz kesim, 0/1–10 V, DALI)', 'Dimmeri sürücüye göre seç, lambaya göre değil'],
            ],
          },
        },
        { p: 'Dimmerlerin bir **minimum yükü** vardır: elektroniğin düzgün çalışması için devreden belirli bir akım geçmelidir. Akkor lambalar için yapılmış eski dimmerlerde bu 40–60 W olabilir; tek bir 7 W LED ile bu dimmer kırpışır. LED uyumlu dimmerlerde minimum yük birkaç watta iner, ama belgesinde yazanı esas al. Ayrıca dimmerin etiketindeki maksimum güç akkor lamba içindir; LED için çoğu zaman çok daha düşük ayrı bir değer verilir.' },
        {
          example: {
            title: 'Örnek: dimmer seçimi',
            q: `Salonda ${ledN} adet ${ledW} W kısılabilir LED spot tek dimmerle kumanda edilecek. Elindeki dimmerin LED için minimum yükü ${dimMin} W, LED için maksimum yükü ${dimMaxLed} W. Uygun mu? Sonradan spot sayısı ${ledFewN}’e inerse ne olur?`,
            given: [`${ledN} × ${ledW} W LED`, `Dimmer: LED min ${dimMin} W, max ${dimMaxLed} W`],
            steps: [
              `Toplam yük: ${ledN} × ${ledW} = ${ledTot} W.`,
              `${dimMin} W ≤ ${ledTot} W ≤ ${dimMaxLed} W → aralığın içinde, uygun.`,
              `${ledFewN} spot kalırsa yük ${ledFewN * ledW} W olur; ${ledFewN * ledW} W < ${dimMin} W → minimum yükün altında, kırpışma ve sönmeme beklenir.`,
            ],
            result: `${ledTot} W ile dimmer uygundur. Yük ${dimMin} W’ın altına inerse ya dimmeri değiştir ya da üreticinin önerdiği yük tamamlayıcı (bypass) elemanı kullan.`,
          },
        },
        { h: 'Banyo aspiratörü: sürekli faz ve anahtarlı faz' },
        { p: 'Basit aspiratör lambayla birlikte çalışır: L ucuna anahtar dönüşü, N ucuna nötr gider. **Gecikmeli** (zamanlayıcılı) aspiratörün ise üç ucu vardır: L (sürekli faz, zamanlayıcıyı besler), LS ya da T (lambadan gelen anahtarlı faz, "çalış" emri) ve N. Işığı söndürünce LS kesilir, aspiratör ayarlı süre daha döner ve buharı atar. Sürekli fazı buattan almayı unutursan fan ışıkla birlikte durur; L ile LS’yi karıştırırsan zamanlama çalışmaz.' },
        { fig: figAsp, caption: 'Gecikmeli aspiratör. Kahverengi sürekli faz hem anahtara hem aspiratörün L ucuna gider; anahtardan dönen siyah iletken lambayı ve aspiratörün LS ucunu birlikte besler. Nötr ikisine ortaktır. Uç adları modele göre değişir; cihazın kapağındaki şemaya uy.' },
        {
          list: [
            'Anahtardan aspiratöre üç damar (L, LS, N) gerekir; kaba tesisatta buattan aspiratöre üç damarlı boru bırak. Aspiratör sınıf I (toprak işaretli) ise PE’yi de çek.',
            'Aspiratör banyo bölgesinin içindeyse IP sınıfı ve gerilimi o bölgeye uygun olmalı; devre 30 mA RCD altındadır (bkz. **Özel yerler ve sistemler**).',
            'Kombi, şofben gibi bacalı cihaz olan yerde güçlü aspiratör baca gazını geri çekebilir. Böyle bir evde aspiratör takmadan önce yetkili gaz tesisatçısına sorulur.',
          ],
        },
        { h: 'Işıklı anahtar ve LED’in sönük yanması' },
        { p: 'Işıklı (sinyal lambalı) anahtarlarda, karanlıkta anahtarın yerini gösteren küçük bir LED ya da neon lamba vardır. Nötr ucu olmayan tiplerde bu LED, **anahtarın kontağına paralel**, yüksek değerli bir dirençle bağlanır. Kontak açıkken bile LED’in akımı lamba üzerinden nötre akar. Akkor lambada bu akım ihmal edilir; ama LED lambanın sürücüsündeki kondansatör bu küçük akımla yavaşça dolar, eşik gerilimine gelince kısa bir an çalışır ve boşalır. Sonuç: **ışık kapatıldığı hâlde LED lambanın sönük yanması ya da birkaç saniyede bir kırpışması.**' },
        { fig: figIsik, caption: `Nötrsüz ışıklı anahtarda kaçak akım yolu. Kontak açıkken R ≈ ${fmt(Rled / 1000, 0)} kΩ ve sinyal LED’i üzerinden yaklaşık ${fmt(Iled, 1)} mA akım lambaya akar. Bu akım akkor lambayı yakmaz ama LED sürücüsünün kondansatörünü doldurur.` },
        {
          list: [
            `Kaçak akım: I ≈ 230 V / ${fmt(Rled / 1000, 0)} kΩ ≈ ${fmt(Iled, 2)} mA. Dirençte harcanan güç ≈ ${fmt(Pled, 2)} W; küçük ama sürekli, anahtar kasasında hafif ısı.`,
            'Çözüm 1: **nötr uçlu ışıklı anahtar** kullan ve anahtar kutusuna nötr getir; sinyal LED’i L-N arasından beslenir, lamba üzerinden akım geçmez.',
            'Çözüm 2: ışıksız anahtar kullan ya da sinyal LED’ini iptal edilebilen model seç.',
            'Çözüm 3: lambaya paralel, üreticinin önerdiği bir yük tamamlayıcı (kondansatör-direnç) eleman takmak; son çare olarak düşün.',
            'Aynı belirti, nötrü kesen anahtarlarda ve uzun paralel giden kablolar arasındaki kapasitif kuplajda da görülür. Işıklı anahtar yoksa önce anahtarın fazı mı kestiğini kontrol et.',
          ],
        },
        { box: 'mistake', title: 'Sönük yanmayı "lamba bozuk" sanmak', text: 'Müşteri "lambayı değiştirdim, kapatınca yine hafif yanıyor" der. Lambayı değiştirmeden önce anahtara bak: ışıklı mı, nötrsüz mü, nötrü mü kesiyor? Bu üç sorunun cevabı arızanın çoğunu açıklar.' },
      ],
    },
    {
      id: 'prizler',
      title: 'Priz bağlantıları',
      blocks: [
        { p: 'Konutta prizlerin neredeyse hepsi topraklı (Schuko tipi, iki yuvalı, yan toprak kontaklı) prizdir. Prizin arkasında üç uç vardır: iki yuva ucu (L ve N) ve toprak ucu (PE, çoğu zaman ⏚ işaretli ya da yeşil vida). Schuko fiş iki yönlü takılabildiği için **prizde L’nin sağda ya da solda olması cihaz açısından güvenlik farkı yaratmaz**; yine de tesisatta tek bir alışkanlık seç (yaygın uygulama: önden bakınca faz sağ yuvada) ve bütün işte ona uy. Bu düzen ölçüm yaparken ve arıza ararken zaman kazandırır.' },
        { h: 'Topraklı priz bağlantısı' },
        {
          steps: [
            'Kutuya gelen damarları (L, N, PE) kutu kenarından 10–15 cm uzunlukta bırak; prizi kutuya oturtunca damarlar kıvrılarak sığmalı, gergin kalmamalı.',
            'PE’yi her zaman **ilk bağla, en uzun bırak**: priz kutudan çekilip koparsa en son PE kopmalıdır.',
            'L ve N’yi yuva uçlarına bağla (seçtiğin düzene göre). Vidalı uçta damar vidanın altında tam oturmalı, yalıtım vidanın altına girmemeli, çıplak bakır dışarıda kalmamalı.',
            'Yaylı uçta damarı sonuna kadar it, hafifçe çekerek kontrol et. Çok telli damar kullanıyorsan uca yüksük tak (yaylı uç çok telli damara izin vermiyorsa yüksüksüz takma).',
            'Prizi kutuya düz ve sağlam vidala; tırnaklı tutturma kullanıyorsan tırnakların kutu kenarını gerçekten kavradığını kontrol et. Gevşek priz, fiş her takılıp çıkarıldığında kablolarını zorlar.',
            'Polarite ve toprak sürekliliğini ölç (son kısım).',
          ],
        },
        { h: 'Paralel prizler: buattan dallanma mı, prizden prize atlama mı?' },
        { p: 'Bir odadaki prizler aynı linyeden paralel beslenir. Bunun iki yolu vardır. **Buattan dallanma**da her priz buattaki klemenslerden ayrı bir kabloyla beslenir; bir prizin bağlantısı gevşerse yalnız o priz etkilenir. **Prizden prize atlama**da (zincirleme) linye birinci prize girer, prizin çift girişli uçlarından ikinciye geçer; daha az kablo ve buat gerekir, ama birinci prizin klemensi, arkasındaki bütün prizlerin akımını taşır.' },
        { fig: figPriz, caption: 'Paralel prizler. (a) Buattan dallanma: linye buattaki klemenslerde birleşir, prizler ayrı kablolarla beslenir (nokta olmayan kesişmelerde iletkenler birbirine bağlı değildir). (b) Prizden prize atlama: priz uçları çift girişlidir; linye bir prizin klemensinden girip diğerine çıkar. Atlamada her ek noktası bütün arka devrenin akımını taşır.' },
        {
          example: {
            title: 'Örnek: atlamalı prizde birinci klemensin yükü',
            q: `Bir odada prizler atlamalı bağlanmış. Birinci prizin arkasındaki prizlerde aynı anda ${przLoads.join(' W, ')} W yük çalışıyor. Birinci prizin klemensinden ne kadar akım geçer?`,
            given: przLoads.map((p, i) => `Yük ${i + 1}: ${p} W`).concat(['U = 230 V, cos φ ≈ 1']),
            steps: [`Toplam: ${przLoads.join(' + ')} = ${przTot} W.`, `I = P / U = ${przTot} / 230 ≈ ${fmt(przI, 1)} A.`, `Bu akım birinci prizin L ve N klemenslerinden, oradan çıkan atlama damarlarından geçer.`],
            result: `≈ ${fmt(przI, 1)} A. 16 A’lik linyede bu normaldir, ama klemens biraz gevşekse ısınma birinci prizde başlar. Atlamalı tesisatta her klemensi özenle sık; ağır yük (fırın, ısıtıcı) bekleyen yerlerde buattan dallanmayı tercih et.`,
          },
        },
        {
          list: [
            'Atlamada priz uçlarının iki damar kabul ettiğini kontrol et. Tek bir vidanın altına iki damar sıkıştırmak, biri gevşek kalınca ısınmaya yol açar.',
            'Damarları birinci prizde kesmeden "halka yaparak" geçirmek (soyulmuş damarı kesmeden vidanın altına almak) de bir yöntemdir; priz değiştirilirken arkadaki prizlerin bağlantısı bozulmaz.',
            'PE asla kesintiye uğramamalı: atlamada birinci prizin PE ucu sökülünce arkadaki prizlerin toprağı da kopar. Bu yüzden PE’yi buattan ya da ek klemensinden dallandırmak daha güvenlidir.',
          ],
        },
        { h: 'Anahtarlı priz' },
        { p: 'Anahtarlı priz, üzerindeki iki kutuplu anahtarla prizin enerjisini kesen prizdir; mutfak tezgâhında, çamaşır makinesi ve bulaşık makinesi gibi cihazlarda cihazın fişini çekmeden enerjiyi kesmek için kullanılır. Kasadaki anahtar çoğu zaman hem L’yi hem N’yi keser; bağlantısı normal priz gibidir. Bir başka kullanım da **odadaki bir anahtarla kumanda edilen priz**dir (ör. ayaklı lambalar için): bu durumda anahtar dönüşü prizin L ucuna gider, nötr ve PE buattan doğrudan gelir. Böyle bir prizi işaretle, yoksa biri buzdolabını takıp anahtarı kapatabilir.' },
        { h: 'USB’li priz' },
        { p: 'USB çıkışlı prizlerde, priz kasasının içinde küçük bir anahtarlamalı güç kaynağı vardır. Bu kaynak sürekli enerjilidir, bu yüzden kutu içinde ısınır; derin kutu kullan ve kutuyu kablo fazlalığıyla tıka basa doldurma. Bağlantısı normal priz gibidir (L, N, PE). İzolasyon testi yaparken USB’li priz ve elektronik içeren diğer cihazlar devreden ayrılmalı ya da L-N birlikte kısa devre edilerek PE’ye karşı ölçülmelidir; yoksa test gerilimi elektroniğe zarar verebilir. Ayrıntılar için bkz. **Ölçüm, test ve devreye alma** bölümü.' },
        { box: 'warn', title: 'Islak hacim', text: 'Banyoda priz ve anahtar yerleri, bölgelere göre sınırlanır ve bütün devreler 30 mA kaçak akım rölesiyle korunur. Banyo ve ıslak hacimdeki özel kurallar için bkz. **Özel yerler ve sistemler** bölümü.' },
        { box: 'mistake', title: 'Toprak ucunu nötre köprülemek', text: 'Toprak hattı olmayan eski bir binada prizin toprak ucunu nötr ucuna köprülemek "toprak yerine geçer" sanılır. **Yapma.** Nötr koparsa ya da L ile N ters bağlıysa cihazın metal gövdesi doğrudan faza bağlanır. Üstelik gövdeye kaçan akım nötrden geri döndüğü için kaçak akım rölesi cihazdaki arızayı görmez. Toprak hattı yoksa doğru çözüm, toprak hattı çekmek ve kaçak akım rölesi takmaktır; bkz. **Topraklama ve eşpotansiyel** bölümü.' },
      ],
    },
    {
      id: 'degistirme',
      title: 'Eski anahtarı ve prizi değiştirmek',
      blocks: [
        { p: 'Sahada en çok yapılan iş yeni bağlantı değil, eskisini **değiştirmektir**: kırılan priz, tutmayan tuş, eskiyen kapak. Zorluğu şudur: şema yoktur, renkler güvenilmezdir, damarlar kısadır. Kural basit: sökmeden önce **anla**, sökerken **işaretle**, takınca **ölç**.' },
        { h: 'Kutuyu açtın: kaç damar var?' },
        {
          table: {
            head: ['Gördüğün', 'Büyük ihtimalle', 'Nasıl emin olursun (enerjisiz)'],
            rows: [
              ['Tek tuş, 2 damar', 'Adi anahtar: faz + dönüş', 'Damarları ayır; biri panodaki sigorta çıkışıyla, öbürü lambayla süreklilik verir'],
              ['Tek tuş, 3 damar', 'Vavien: ortak + 2 gezgin', 'Eski anahtarda ortak ucu süreklilikle bul, o damara **ORTAK** etiketi tak'],
              ['Tek tuş, 4 damar', 'Ara (kronik) anahtar', 'Eski anahtarın iki konumunu ölç: hangi uç hangisiyle birleşiyor, çiz'],
              ['İki tuş, 3 damar', 'Komütatör: faz + 2 dönüş', 'Faz ortak uçtadır; iki dönüş ayrı lambalara gider'],
              ['İki tuş, 6 damar', 'Çift vavien', 'Her tuşun üç ucunu ayrı ayrı işaretle; iki ortağı karıştırma'],
              ['Bir ucun altında iki damar', 'Kutu ek kutusu gibi kullanılmış; faz buradan başka yere atlıyor', 'Sökünce başka lamba ya da priz de ölür. İki damarı bir klemenste topla, anahtara tek damar indir'],
              ['Mavi damar anahtarda', 'Nötrlü tip ya da mavinin dönüş diye kullanılması', 'Pano nötr barasıyla süreklilik varsa nötrdür; yoksa uca kahverengi/siyah makaron tak'],
              ['Prizde 2 damar, toprak ucu boş', 'Topraksız eski hat', 'PE yoksa topraklı priz takıp "oldu" deme; müşteriye yaz, hattı yenilemeyi öner'],
            ],
          },
        },
        { h: 'Değiştirme adımları' },
        {
          steps: [
            'Enerjiyi kesmeden önce **eski hâli dene**: hangi tuş neyi yakıyor, hangi priz çalışıyor? Sonradan "önceden çalışıyordu" tartışması olmaz.',
            'Sigortayı indir, kilitle/etiketle. Ölçü aletini canlı yerde dene, kutuda bütün uçlar arasında ve PE’ye karşı ölç, aleti yeniden canlı yerde dene. Kutuda **ikinci bir devre** olabilir: her damarı ölç.',
            'Kapağı ve mekanizmayı öne çek, sökmeden fotoğrafla. Damarlara uç adını yazan etiket tak.',
            'Eski mekanizmayı sök. Damar ucu kararmış, sertleşmiş ya da çentikliyse kes, yeniden soy. Damar kısaldıysa kasaya sığan kollu yaylı klemensle kısa bir uç ekle; germe.',
            'Yeni mekanizmayı **tek tek** bağla: önce PE, sonra ORTAK/L, sonra diğerleri. Yeni anahtarın uç yerleri eskisinden farklı olabilir; "soldaki soldaydı" deme, uç adına bak.',
            'Her damarı çekerek kontrol et, mekanizmayı ezmeden yerine it. Kasa kulakları kırıksa tırnaklı tutturmaya güvenme: kasayı onar ya da değiştir.',
            'Kapağı takmadan süreklilik ve yalıtımı ölç, sonra enerji ver; polariteyi ve işlevi dene. RCD test butonuna bas.',
          ],
        },
        { h: 'Kutuda şunu görürsen' },
        {
          table: {
            head: ['Bulgu', 'Anlamı', 'Ne yap'],
            rows: [
              ['Priz yuvası sarı-kahverengi, plastik gevrek', 'Uzun süre ısınmış: gevşek yuva ya da vida', 'Prizi at; damarı sağlam bakıra kadar kes. Hangi cihazın ısıttığını bul (çoğu zaman ısıtıcı)'],
              ['Fiş kolay çıkıyor, ark sesi', 'Yuva yayı gevşemiş', 'Prizi hemen değiştir, "idare eder" deme'],
              ['Kasanın içi ıslak ya da paslı', 'Duvarda su var', 'Devreyi kapalı bırak; önce su kesilir, kurutulur, yalıtım ölçülür'],
              ['Yalıtım soyarken toz gibi dökülüyor', 'Hat ömrünü doldurmuş', 'Ucu makaronla kurtarmak geçicidir; hattı yenile (bkz. **Konut iç tesisatı**)'],
              ['Sigorta inik ama bir damarda hâlâ gerilim var', 'Kutuda başka linye ya da karışık nötr', '**Dur.** O devreyi de bul ve kes; iki devreli kutuyu etiketle'],
              ['Vida sıkılıyor ama damar oynuyor', 'Damar kafesin arkasına girmiş ya da diş sıyrılmış', 'Çıkarıp yeniden tak; diş sıyrıksa mekanizmayı değiştir'],
            ],
          },
        },
        { box: 'warn', title: 'Enerjili kutuda iz sürme', text: 'Hangi damarın faz olduğunu bulmak için damarları açıkta bırakıp enerji vermek zorunda kalırsan önce **her ucu ayrı klemensle kapat**, damarları birbirinden ayır, odada kimse olmasın, enerjiyi ver, iki kutuplu test cihazıyla ölç, enerjiyi kes ve yokluğunu yeniden doğrula. Bağlantıya ancak ondan sonra dokun. Çoğu durumda enerjisiz süreklilik ölçümü bu işi zaten görür.' },
        { box: 'mistake', title: 'Kötü işçilik ve doğrusu', text: 'Prizi kasaya tek tırnakla asmak (priz fişle birlikte gelir) → iki vidayla kasaya bağla. Yaylı klemense yüksüksüz çok telli damar itmek (teller geri döner) → yüksük tak ya da kollu klemens kullan. Yalıtımı 2 cm soyup açıkta bakır bırakmak → klemensin üzerindeki ölçü kadar soy. PE’yi "nasılsa uzanmıyor" diye bağlamamak → klemensle uzat, asla boş bırakma.' },
        {
          checklist: {
            id: 'baglanti-degistirme',
            title: 'Değiştirme işinden sonra',
            items: [
              'Eskiden çalışan her lamba ve priz yine çalışıyor.',
              'Vavien/ara: bütün konum kombinasyonları denendi.',
              'Prizde L-N ve L-PE yaklaşık 230 V, N-PE sıfıra yakın.',
              'PE sürekliliği ölçüldü; topraksız prizler yazılı bildirildi.',
              'RCD test butonuyla attı ve yeniden kuruldu.',
              'Kapak duvara oturuyor, oynamıyor; fiş sıkı giriyor.',
              'Kararmış ya da ısınmış bulunan noktanın fotoğrafı müşteriye verildi.',
            ],
          },
        },
      ],
    },
    {
      id: 'kontrol-test',
      title: 'Kontrol listesi, sık hatalar ve bağlantı sonrası test',
      blocks: [
        { p: 'Bağlantıyı bitirdin, kapakları takmak üzeresin. Şimdi durup kontrol et: sahada en pahalı hata, kapak kapandıktan ve boya yapıldıktan sonra ortaya çıkan hatadır. Aşağıdaki liste, her anahtar ve priz kutusunda bir dakikalık bir kontroldür.' },
        { h: 'Kapak kapatmadan önce kontrol listesi' },
        {
          checklist: {
            id: 'baglanti-kapak',
            title: 'Kapağı kapatmadan önce',
            items: [
              'Her kutuda yalnız bir devrenin iletkenleri var; iki farklı linye aynı kutudaysa kapağın içine yazıldı.',
              'Anahtar fazı kesiyor; kutuda nötr varsa kontaktan geçmiyor, klemensle kapalı.',
              'Vavienlerde ortak uçlar doğru; dört konum kombinasyonu denendi.',
              'Klemenslerde çıplak bakır dışarıda değil; yalıtım klemensin içine girmiyor; damarlar hafif çekmeye dayanıyor.',
              'Çok telli damarların ucunda yüksük var; kalaylanmış uç vidalı klemense sıkılmamış (kalay zamanla akar, bağlantı gevşer).',
              'PE iletkenleri birbirine ve metal kutulara/armatür gövdelerine bağlı; hiçbir PE boşta değil.',
              'Kablolar kutuya sıkıştırılırken ezilmedi; kutu kenarı kabloyu kesmiyor.',
              'Etiket: buat kapağına hangi linyeden beslendiği yazıldı.',
              'Aydınlatma sortisi 1,5 mm², linyesi ve priz hattı 2,5 mm²; sigortası aydınlatmada 10 A, prizde 16 A.',
            ],
          },
        },
        { h: 'Sık hatalar ve belirtileri' },
        {
          table: {
            head: ['Belirti', 'Olası neden', 'Ne yapmalı'],
            rows: [
              ['Vavien yalnız bir konumda çalışıyor', 'Ortak uç ile gezgin uç karışmış', 'Ortak ucu ölçerek bul, yeniden bağla'],
              ['Işık kapatılınca lamba sönük yanıyor', 'Işıklı anahtar (nötrsüz), nötrün kesilmesi, uzun paralel kablo', 'Fazın kesildiğini doğrula; nötrlü ışıklı anahtar ya da ışıksız anahtar'],
              ['Işık açılınca RCD atıyor', 'Lambanın nötrü başka devreden alınmış; armatürde N-PE teması', 'Nötrü kendi devresine bağla; armatürü yalıtım testiyle kontrol et'],
              ['Ara anahtarın bir konumunda lamba hiçbir yerden yanmıyor', 'Bir giriş ile bir çıkış ucu karışmış', 'Giriş çiftini önceki, çıkış çiftini sonraki anahtara bağla'],
              ['Gecikmeli aspiratör ışıkla birlikte duruyor', 'Sürekli faz (L) bağlanmamış ya da L ile LS birlikte anahtarlı faza bağlanmış', 'Buattan sürekli faz getir, köprüyü kaldır'],
              ['Merdiven ışığı hiç sönmüyor', 'Lamba buton hattına bağlanmış; buton takılı kalmış; otomat "sürekli" konumda', 'Katları tek tek ayır, butonları kontrol et'],
              ['İmpuls röle bobini ısınıyor', 'Butonun yerine anahtar takılmış; buton takılı', 'Buton kullan; takılı butonu değiştir'],
              ['Prizde cihaz çalışıyor ama gövde çarpıyor', 'PE kopuk ya da hiç bağlanmamış', 'Sürekliliği ölç, PE’yi tamamla; bu arada prizi kullanıma kapat'],
              ['Priz klemensi kararmış', 'Gevşek bağlantı, tek vidaya iki damar, aşırı yük', 'Prizi değiştir, damar uçlarını kesip yeniden soy, yükü kontrol et'],
            ],
          },
        },
        { box: 'mistake', title: 'İki damarı birbirine sarıp bantlamak', text: 'Buat içinde damarları büküp izole bantla sarmak hızlıdır ama zamanla bant kurur, bağlantı gevşer ve ısınır. Her ek, kesitine uygun bir klemensle yapılır. Bkz. **Konut iç tesisatı** bölümündeki klemens tablosu.' },
        { h: 'Bağlantı sonrası test' },
        { p: 'Tesisat test cihazıyla yapılacak tam ölçümler **Ölçüm, test ve devreye alma** bölümünde anlatılıyor. Burada, bir anahtar ya da priz bağladıktan sonra her seferinde yapman gereken kısa testleri sıralıyoruz.' },
        {
          steps: [
            '**Enerjisizken süreklilik:** PE’nin prizin toprak ucundan panodaki PE barasına kadar sürekli olduğunu ölç (düşük direnç). Anahtarın kontağı kapalıyken lamba hattının sürekliliğini, açıkken kesildiğini kontrol et.',
            '**Enerjisizken yalıtım:** elektronik cihazları (dimmer, sensör, USB’li priz, LED sürücü) ayır ya da L ile N’yi kısa devre ederek PE’ye karşı ölç. 230/400 V devrelerde 500 V DC test gerilimiyle en az 1 MΩ beklenir; yeni tesisatta değer çok daha yüksek çıkar.',
            '**Enerji verdikten sonra polarite:** prizde L-N, L-PE yaklaşık 230 V; N-PE yaklaşık 0 V (birkaç volt olabilir) olmalı. Işık sönükken lambanın iki ucunda da gerilim olmamalı.',
            '**İşlev:** her anahtarı, her vavien kombinasyonunu, her butonu dene. Sensörün süresini ve ışık eşiğini müşteriyle birlikte ayarla.',
            '**Kaçak akım rölesi:** devreyi besleyen RCD’nin test butonuna bas, attığını gör; test cihazın varsa açma süresini ve akımını ölç.',
            '**Isınma kontrolü:** yüklü priz devrelerinde birkaç dakika çalıştırdıktan sonra fişi çekip prizin yüzüne elinin tersiyle dokun; belirgin sıcaklık gevşek temasın işaretidir. Termal kameran varsa onunla bak.',
          ],
        },
        { box: 'tip', title: 'Etiketle ve fotoğrafla', text: 'Kapağı kapatmadan önce her buatın içini telefonla fotoğrafla ve fotoğrafı daire adına bir klasörde sakla. Yıllar sonra arıza ararken (ya da başka bir usta çağrıldığında) buat açmadan hangi damarın nereye gittiğini görürsün. Bu, teslim dosyasının değerli bir parçasıdır.' },
      ],
    },
    {
      id: 'ozet',
      title: 'Özet ve kendini sına',
      blocks: [
        {
          recap: [
            'Anahtar her zaman **fazı** keser; nötr lambaya doğrudan gider. Nötr her zaman kendi devresinin nötrüdür.',
            'Adi anahtara 2 damar (L, dönüş) iner; birden çok lamba dönüş ve nötre **paralel** bağlanır.',
            'Komütatör: ortak faz girişi, iki ayrı çıkış; avizede iki grubu ayrı yakar. Tavana 3 damar + PE çıkmak ileriye yatırımdır.',
            'Vavien: ortak uç + iki gezgin. S1 ortak ucuna faz, S2 ortak ucundan dönüş. n yerden kumanda için 2 vavien ve n − 2 ara anahtar.',
            'Çok noktadan kumandada impuls röle daha az kabloyla çalışır; butonlar paralel, bobin A1-A2, kontak lambayı besler.',
            'Merdiven otomatı 4 telli bağlantıda kolon boyunca L, buton hattı, lamba hattı ve N taşır; 3 telli bağlantıyı yalnız otomatın şemasına göre yap.',
            'PIR sensöre L, N ve çıkış (↓) gider; nötrsüz sensör ve nötrsüz ışıklı anahtar LED lambalarda sönük yanma yaratabilir.',
            'Kesit: aydınlatma linyesi 2,5 mm², anahtar ve lamba sortisi 1,5 mm²; priz hatlarının tamamı 2,5 mm².',
            'Gecikmeli aspiratöre üç uç gider: sürekli faz, anahtarlı faz ve nötr.',
            'Eski mekanizmayı değiştirirken damar say, ortak ucu işaretle, uç adına göre bağla; kutuda ikinci devre olabilir.',
            'Dimmer seçiminde lamba kısılabilir olmalı, dimmer LED uyumlu olmalı; minimum ve maksimum yük kontrol edilir.',
            'Prizde PE ilk bağlanır, en uzun bırakılır; atlamalı prizde birinci klemens bütün arka devrenin akımını taşır.',
          ],
        },
        {
          check: [
            { q: 'Anahtar nötrü keserse lamba yine söner. Bu neden yanlış bir bağlantıdır?', a: 'Lamba sönse de duy, armatür klemensi ve sürücü faz potansiyelinde kalır. Ampul değiştiren kişi çarpılabilir; LED lambalar da kapasitif kuplajla hafifçe yanabilir.' },
            { q: 'Bir vavienin ortak ucunu multimetreyle nasıl bulursun?', a: 'Süreklilik konumunda bir ucu sabit tutup tuşu iki konuma getirirsin. İki konumda da (farklı uçlarla) bağlantı gösteren uç ortak uçtur. Gezgin uçlar arasında hiçbir konumda süreklilik olmaz.' },
            { q: 'Altı yerden kumanda edilecek bir lamba için vavien-ara çözümünde kaç anahtar gerekir?', a: '2 vavien + (6 − 2) = 4 ara anahtar, toplam 6 anahtar. Bu kadar noktada impuls röle genellikle daha iyi bir çözümdür.' },
            { q: 'Merdiven otomatının 4 telli bağlantısında kolon boyunca hangi iletkenler gider?', a: 'Buton beslemesi (L), buton hattı (otomatın buton girişine), lamba hattı (otomatın çıkışından) ve nötr; ayrıca armatürler için PE.' },
            { q: 'Nötrsüz ışıklı anahtar takılınca LED lamba ışık kapatıldığı hâlde neden sönük yanar?', a: 'Sinyal LED’i ve direnci kontağa paraleldir; kontak açıkken bile yaklaşık 1 mA akım lamba üzerinden nötre akar. Bu akım LED sürücüsünün kondansatörünü doldurur, sürücü kısa aralıklarla çalışır.' },
            { q: 'Eski bir dimmer akkor lambada sorunsuzken tek LED spotla kırpışıyor. İlk bakacağın şey nedir?', a: 'Dimmerin minimum yükü ve LED uyumluluğu. Tek LED spotun gücü dimmerin minimum yükünün altında kalmış olabilir; ayrıca lambanın kısılabilir olduğunu kontrol et.' },
            { q: 'Atlamalı priz tesisatında PE’yi neden prizden prize atlatmak yerine buattan dallandırmak daha güvenlidir?', a: 'Birinci priz sökülünce ya da PE ucu gevşeyince arkadaki bütün prizlerin toprağı kopar. Buattan dallanmada her prizin PE’si bağımsızdır.' },
            { q: 'İmpuls rölede butonun yerine adi anahtar takılırsa ne olur?', a: 'Bobin sürekli enerjili kalır; röle bir kez konum değiştirir, sonra butona benzer işlev kalmaz ve bobin ısınıp yanabilir.' },
          ],
        },
      ],
    },
  ],
  quiz: [
    soru(2, 'Işık sönükken lambanın faz ucu ile PE arasında 230 V ölçtün. Bu ne anlatır?', 'Anahtar faz yerine nötrü kesiyor', ['Lambanın sürücüsü bozuk', 'Kaçak akım rölesi bozuk', 'Anahtar doğru bağlanmış'], 'Faz anahtardan geçseydi ışık sönükken lambaya faz gelmezdi. Nötr kesildiğinde lamba söner ama uçları fazlı kalır; ampul değiştiren çarpılır.'),
    soru(0, 'Tek tuşlu bir anahtarın arkasından üç damar çıktı. En olası tip ve ilk işin nedir?', 'Vavien; sökmeden ortak ucu bulup işaretlerim', ['Komütatör; iki dönüşü birleştiririm', 'Ara anahtar; dördüncü damarı ararım', 'Adi anahtar; fazla damarı keserim'], 'Tek tuş + üç uç vaviendir. Ortak uç karışırsa lamba yalnız bazı konumlarda çalışır. Komütatörün iki tuşu vardır, ara anahtarın dört ucu.'),
    soru(3, `Bir koridorda lamba ${nPoints} ayrı yerden vavien-ara düzeniyle kumanda edilecek. Kaç vavien ve kaç ara anahtar gerekir?`, `2 vavien + ${nInter} ara`, [`${nPoints} vavien`, `1 vavien + ${nPoints - 1} ara`, `2 vavien + ${nPoints - 1} ara`], 'Uçlara iki vavien, aradaki her noktaya bir ara anahtar gelir: n − 2 ara. Vavienleri hesaba katmayı unutmak tipik hatadır.'),
    soru(1, `Aynı ${nPoints} noktalı iş impuls röleyle yapılırsa butonlara toplam kaç damar iner?`, `${nPoints * 2}`, [`${kumanda(nPoints).damar}`, `${nPoints * 3}`, `${nPoints}`], `Her butona faz ve buton hattı olmak üzere iki damar gider: ${nPoints} × 2. Vavien-ara çözümünde ise ${kumanda(nPoints).damar} damar inerdi.`),
    soru(2, 'Üç yerden kumandada ara anahtarın bir konumunda lamba hiçbir anahtarla yanmıyor, öbür konumunda her şey normal. Sebep nedir?', 'Ara anahtarda bir giriş ucu ile bir çıkış ucu karışmış', ['Ara anahtarın iki girişi yer değiştirmiş', 'S1 vavieninin iki gezgini yer değiştirmiş', 'Lambanın faz ve nötr ucu yer değiştirmiş'], 'Karışan uçlar bir konumda önceki gezginleri birbirine köprüler ve faz ileri geçmez. Aynı çift içindeki yer değişimi ise işleyişi bozmaz.'),
    soru(0, 'Dubleks evin merdiven lambasında faz alt kat linyesinden, nötr üst kat buatından alınmış. Işık yanınca ne olur?', 'İki linye ayrı kaçak akım rölesindeyse ikisi de atabilir', ['Lamba yarım parlaklıkta yanar', 'Alt katın sigortası kısa devreden atar', 'Vavienlerden biri çalışmaz olur'], 'Akım bir röleden çıkıp öbüründen döner; iki röle de dengesizlik görür. Fazı ve nötrü aynı linyeden almak şarttır.'),
    soru(3, 'Nötrsüz ışıklı anahtar takılan LED lamba, ışık kapatılınca birkaç saniyede bir kırpışıyor. En doğru çözüm hangisi?', 'Kutuya nötr getirip nötr uçlu ışıklı anahtar takmak', ['Sigortayı 16 A yapmak', 'Lambayı daha düşük watt’lı LED ile değiştirmek', 'Anahtarın fazı ile dönüşünü yer değiştirmek'], 'Sinyal LED’inin akımı lamba üzerinden akıp sürücü kondansatörünü doldurur. Nötr uçlu tipte bu akım lambadan geçmez. Daha küçük LED sorunu artırabilir.'),
    soru(1, `Dimmerin LED için en az yükü ${dimMin} W, en çok ${dimMaxLed} W. Hangi yük uygundur?`, `${ledN} adet ${ledW} W kısılabilir LED`, [`1 adet ${ledW} W kısılabilir LED`, `${ledN} adet ${ledW} W kısılamaz LED`, `20 adet ${ledW} W kısılabilir LED`], `${ledN} × ${ledW} = ${ledTot} W aralıktadır. Tek lamba alt sınırın altında kalır, 20 lamba ${20 * ledW} W ile üst sınırı aşar, kısılamaz LED ise hiçbir dimmerde düzgün çalışmaz.`),
    soru(2, 'Merdiven otomatının 4 telli bağlantısında butonlar hangi iki hat arasına bağlanır?', 'Faz (buton beslemesi) ile buton hattı', ['Buton hattı ile lamba hattı', 'Lamba hattı ile nötr', 'Nötr ile koruma iletkeni'], 'Buton, otomatın girişine kısa süre faz verir. Lambalar lamba hattı ile nötr arasındadır; PE hiçbir kumandada kullanılmaz.'),
    soru(0, 'İmpuls röleli tesisatta usta yanlışlıkla bir noktaya buton yerine adi anahtar taktı. Ne beklersin?', 'Anahtar kapalı kontakta kalınca bobin sürekli çeker, ısınır ve yanabilir', ['Lamba her basışta normal yanıp söner', 'Röle süre dolunca kendini bırakır', 'Kaçak akım rölesi hemen atar'], 'Bobin kısa darbe için yapılmıştır. Süre sayma işi merdiven otomatınındır; impuls rölede zamanlayıcı yoktur.'),
    soru(3, 'Gecikmeli banyo aspiratörü ışıkla birlikte hemen duruyor. İlk neye bakarsın?', 'L ucuna sürekli faz gelip gelmediğine', ['Lambanın gücüne', 'Panodaki sigortanın eğrisine', 'Aspiratörün kanat yönüne'], 'Zamanlayıcı sürekli fazla beslenir. L ve LS birlikte anahtar dönüşüne bağlanmışsa ışık sönünce fanın beslemesi de kesilir.'),
    soru(1, `Atlamalı bağlı prizlerde birinci prizin arkasında ${przLoads.join(', ')} W yük çalışıyor. Birinci klemensten geçen akım yaklaşık kaç amperdir?`, `${fmt(przI, 1)} A`, [`${fmt(przLoads[0] / U, 1)} A`, `${fmt(przTot / (Math.sqrt(3) * 400), 1)} A`, `${fmt(przTot / U / przLoads.length, 1)} A`], `Birinci klemens arkadaki bütün yükleri taşır: ${przTot} / 230. Yalnız en büyük yükü almak ya da akımı priz sayısına bölmek yanıltır.`),
    soru(2, 'Priz bağlarken koruma iletkenini neden en uzun bırakırsın?', 'Priz yerinden koparsa en son PE ayrılsın diye', ['PE’den daha çok akım geçtiği için', 'PE’nin direnci artsın diye', 'Prizi kasaya PE taşıdığı için'], 'Kopma anında faz hâlâ bağlıyken toprağın önce ayrılması en tehlikeli durumdur. Uzun PE bunu önler.'),
    soru(3, 'Buattan adi anahtara ve lambaya inen bakır damarlar ile buattan buata giden aydınlatma hattı için en küçük kesitler hangisidir?', 'Anahtar ve lamba 1,5 mm², buattan buata 2,5 mm²', ['Anahtar ve lamba 2,5 mm², buattan buata 1,5 mm²', 'Hepsi 1 mm²', 'Anahtar 0,75 mm², lamba 1,5 mm²'], 'Buattan buata giden hat linyedir (en az 2,5 mm²); kullanma noktasına inen kısım sortidir (en az 1,5 mm²).'),
    soru(1, 'Sigortasını indirdiğin anahtar kutusunda bir damarda hâlâ gerilim ölçtün. Ne yaparsın?', 'Durur, kutuya giren ikinci devreyi bulup onu da keserim', ['O damara dokunmadan ötekilerle işe devam ederim', 'Damarı bantlayıp anahtarı takarım', 'Kontrol kalemiyle bakar, yanmıyorsa devam ederim'], 'Aynı kutuda iki linye ya da karışık nötr olabilir. Bütün damarlar gerilimsiz olmadan çalışılmaz; kontrol kalemi tek başına güvenilir değildir.'),
    soru(0, 'Toprak hattı olmayan bir odada müşteri topraklı priz istiyor. Doğru yol hangisi?', 'PE’li yeni hat çekmek ve devreyi 30 mA RCD altına almak', ['Toprak ucunu nötre köprülemek', 'Toprak ucunu kalorifer borusuna bağlamak', 'Topraklı prizi takıp ucunu boş bırakmak'], 'Köprü, nötr koptuğunda gövdeyi fazlı yapar; tesisat borusu güvenli toprak değildir; boş uç ise kullanıcıyı kandırır.'),
  ],
};
