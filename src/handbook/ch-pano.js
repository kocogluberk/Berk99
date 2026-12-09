// Elektrikçinin El Kitabı — Dağıtım panosu
import { svg, wire, dot, text, small, lamp, box, mcb, rcd, earth } from './draw.js';
const fmt = (v, d = 1) => v.toFixed(d).replace('.', ',');

// ---------------------------------------------------------------- hesaplanan değerler
const U = 230;
const U3 = 400;
const MCB_STD = [6, 10, 16, 20, 25, 32, 40, 50, 63, 80, 100];
const nextStd = (i) => MCB_STD.find((s) => s >= i) ?? null;

// Eşzamanlılık: konut için yaygın proje kabulü (ilk 8 kW %60, aşan kısım %40)
const ez = (p) => Math.min(p, 8) * 0.6 + Math.max(p - 8, 0) * 0.4;
const kurulu = 15.7; // kW (Konut bölümündeki örnek daire)
const talep = ez(kurulu);
const iTek = (talep * 1000) / U;
const iUc = (talep * 1000) / (Math.sqrt(3) * U3);
const anaTek = nextStd(iTek);
const anaUc = nextStd(iUc);
// üç fazlı örnek: ocak eklenince
const ocak = 7.2;
const kurulu3 = kurulu + ocak;
const talep3 = ez(kurulu3);
const iUc3 = (talep3 * 1000) / (Math.sqrt(3) * U3);
const iTek3 = (talep3 * 1000) / U;
const anaUc3 = nextStd(iUc3);

// Modül sayısı örneği
const mods = [
  ['Ana şalter (2 kutup)', 1, 2],
  ['Parafudr (1+N)', 1, 2],
  ['Kaçak akım rölesi 2 kutup', 2, 2],
  ['Aydınlatma sigortası (1 kutup)', 2, 1],
  ['Priz ve cihaz sigortası (1 kutup)', 9, 1],
];
const modSum = mods.reduce((s, [, n, m]) => s + n * m, 0);
const modRes = Math.ceil(modSum * 1.25);
const SIZES = [12, 18, 24, 36, 48, 54, 72];
const modPick = SIZES.find((s) => s >= modRes);

// Faz dengeleme örneği (hesap güçleri W)
const loads = [
  ['P3a mutfak tezgâh 1', 2000],
  ['P3b mutfak tezgâh 2', 2000],
  ['Fırın', 2500],
  ['Bulaşık makinesi', 2000],
  ['Çamaşır makinesi', 2200],
  ['A1 aydınlatma', 300],
  ['A2 aydınlatma', 250],
  ['P1 salon prizleri', 1800],
  ['P2 oda prizleri', 1800],
  ['Kombi', 150],
  ['Kurutma makinesi', 2500],
  ['Banyo prizi', 1500],
  ['Klima salon', 1200],
  ['Klima yatak odası', 1200],
];
const before = [0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 2, 2, 2, 2]; // mutfağın tamamı L1'de
const greedy = (() => {
  const idx = loads.map((_, i) => i).sort((a, b) => loads[b][1] - loads[a][1]);
  const tot = [0, 0, 0];
  const asg = new Array(loads.length);
  for (const i of idx) {
    const ph = tot.indexOf(Math.min(...tot));
    asg[i] = ph;
    tot[ph] += loads[i][1];
  }
  return asg;
})();
const phaseP = (asg) => [0, 1, 2].map((ph) => loads.reduce((s, [, p], i) => s + (asg[i] === ph ? p : 0), 0));
const pB = phaseP(before);
const pA = phaseP(greedy);
const iB = pB.map((p) => p / U);
const iA = pA.map((p) => p / U);
const inN = ([a, b, c]) => Math.sqrt(Math.max(0, a * a + b * b + c * c - a * b - b * c - c * a));
const unb = (arr) => {
  const avg = (arr[0] + arr[1] + arr[2]) / 3;
  return ((Math.max(...arr) - avg) / avg) * 100;
};
const listPh = (asg, ph) => loads.filter((_, i) => asg[i] === ph).map(([n]) => n).join(', ');

// Gevşek bağlantı ısısı: P = I² · R
const looseR = [1, 10, 50, 100]; // mΩ
const looseI = [16, 32];

// ---------------------------------------------------------------- şekiller
// Tek hat şeması üreteci
function singleLine({ three }) {
  const busY = 104;
  const t = three ? '4 kutup' : '2 kutup';
  const g1 = three ? [['B10', 'A1', 'L1'], ['B16', 'P1', 'L2'], ['B16', 'P3', 'L3'], ['B16', 'F', 'L1']] : [['B10', 'A1'], ['B16', 'P1'], ['B16', 'P2'], ['B16', 'P3']];
  const g2 = three ? [['3×B16', 'ocak', 'L1–L3'], ['B16', 'BM', 'L2'], ['B16', 'ÇM', 'L3'], ['B16', 'K', 'L2']] : [['B16', 'F'], ['B16', 'BM'], ['B16', 'ÇM'], ['B16', 'K']];
  const xs1 = [120, 160, 200, 240];
  const xs2 = [310, 350, 390, 430];
  const branch = (rx, xs, items, name) =>
    `<path class="sk-s" d="M${rx} ${busY} V122 M${rx} 152 V172 M${xs[0]} 172 H${xs[3]}"/>${dot(rx, busY)}${dot(rx, 172)}${box(rx - 42, 122, 84, 30)}${small(rx, 134, name)}${small(rx, 146, three ? '4P 40 A 30 mA' : '2P 40 A 30 mA')}` +
    xs.map((x, i) => `${mcb(x, 172)}${dot(x, 172)}${small(x, 236, items[i][0])}${small(x, 247, items[i][1])}${items[i][2] ? small(x, 258, items[i][2]) : ''}`).join('');
  return svg(
    `${small(238, 16, three ? 'sayaçtan (L1, L2, L3, N, PE)' : 'sayaçtan (L, N, PE)', 'end')}
    <path class="sk-s" d="M250 8 V30 M250 80 V${busY} M70 ${busY} H${xs2[0] + 60}"/>${mcb(250, 30)}${small(264, 52, 'ana şalter', 'start')}${small(264, 63, t, 'start')}${three ? '<path class="sk-s" d="M244 20 L256 14 M244 24 L256 18 M244 28 L256 22"/>' : ''}
    <path class="sk-s" d="M70 ${busY} V122 M70 148 V156"/>${dot(70, busY)}${box(48, 122, 44, 26)}${small(70, 139, 'SPD')}${earth(70, 156)}${small(70, 186, 'parafudr')}
    ${branch(180, xs1, g1, 'RCD 1')}${branch(370, xs2, g2, 'RCD 2')}`,
    480,
    three ? 266 : 256,
  );
}
const figSL1 = singleLine({ three: false });
const figSL3 = singleLine({ three: true });

// Ön görünüş: 2 sıra × 12 modül
const MW = 32;
const X0 = 40;
const modBox = (i, n, y, label, sub = '', blank = false) => {
  const x = X0 + i * MW;
  const w = n * MW;
  return blank
    ? `<rect class="sk-s hb-dash" x="${x + 1}" y="${y}" width="${w - 2}" height="56" rx="2"/>${n > 1 ? small(x + w / 2, y + 31, 'kör kapak') : ''}`
    : `<rect class="sk-s" x="${x + 1}" y="${y}" width="${w - 2}" height="56" rx="2"/><rect class="hb-fill" x="${x + w / 2 - 5}" y="${y + 20}" width="10" height="16" rx="2"/><rect class="sk-s" x="${x + w / 2 - 5}" y="${y + 20}" width="10" height="16" rx="2"/>${small(x + w / 2, y + 12, label)}${sub ? small(x + w / 2, y + 50, sub) : ''}`;
};
const row1 = [
  [0, 2, 'ANA', '40 A'],
  [2, 2, 'SPD', 'T2'],
  [4, 2, 'RCD 1', '30 mA'],
  [6, 1, 'A1', 'B10'],
  [7, 1, 'A2', 'B10'],
  [8, 1, 'P1', 'B16'],
  [9, 1, 'P2', 'B16'],
  [10, 1, 'P3', 'B16'],
];
const row2 = [
  [0, 2, 'RCD 2', '30 mA'],
  [2, 1, 'F', 'B16'],
  [3, 1, 'BM', 'B16'],
  [4, 1, 'ÇM', 'B16'],
  [5, 1, 'BP', 'B16'],
  [6, 1, 'K', 'B16'],
  [7, 1, 'KB', 'B10'],
];
const figFront = svg(
  `<rect class="sk-s" x="20" y="10" width="424" height="236" rx="8"/>
  ${row1.map(([i, n, l, s]) => modBox(i, n, 30, l, s)).join('')}${modBox(11, 1, 30, '', '', true)}
  ${row2.map(([i, n, l, s]) => modBox(i, n, 116, l, s)).join('')}${modBox(8, 4, 116, '', '', true)}
  ${wire('N', [[60, 196], [200, 196]])}${[70, 90, 110, 130, 150, 170, 190].map((x) => dot(x, 196)).join('')}${small(130, 214, 'N barası (RCD 1)')}
  ${wire('N', [[230, 196], [330, 196]])}${[240, 260, 280, 300, 320].map((x) => dot(x, 196)).join('')}${small(280, 214, 'N barası (RCD 2)')}
  ${wire('PE', [[60, 230], [420, 230]])}${[80, 120, 160, 200, 240, 280, 320, 360, 400].map((x) => dot(x, 230)).join('')}${small(392, 214, 'PE barası')}
  ${small(232, 24, '1. sıra (DIN rayı)')}${small(232, 110, '2. sıra (DIN rayı)')}`,
  464,
  252,
);

// RCD nötr ayrımı: doğru / yanlış
function rcdPair(ox, wrong) {
  return `${text(ox + 110, 14, wrong ? 'yanlış: nötr karışmış' : 'doğru: her RCD kendi nötrü')}
  ${wire('L1', [[ox + 8, 26], [ox + 130, 26]])}${wire('N', [[ox + 8, 34], [ox + 160, 34]])}
  ${wire('L1', [[ox + 30, 26], [ox + 30, 40]])}${wire('L1', [[ox + 130, 26], [ox + 130, 40]])}${dot(ox + 30, 26)}
  ${wire('N', [[ox + 60, 34], [ox + 60, 40]])}${wire('N', [[ox + 160, 34], [ox + 160, 40]])}${dot(ox + 60, 34)}
  ${rcd(ox + 30, 40)}${rcd(ox + 130, 40)}${small(ox + 72, 72, 'RCD A', 'start')}${small(ox + 172, 72, 'RCD B', 'start')}
  ${wire('L1', [[ox + 30, 90], [ox + 30, 114], [ox + 45, 114], [ox + 45, 129]])}${lamp(ox + 45, 140)}
  ${wire('L1', [[ox + 130, 90], [ox + 130, 114], [ox + 145, 114], [ox + 145, 129]])}${lamp(ox + 145, 140)}
  ${wire('N', [[ox + 60, 90], [ox + 60, 180]])}${wire('N', [[ox + 40, 180], [ox + 80, 180]])}${small(ox + 84, 183, 'N-A', 'start')}
  ${wire('N', [[ox + 160, 90], [ox + 160, 180]])}${wire('N', [[ox + 140, 180], [ox + 180, 180]])}${small(ox + 192, 183, 'N-B', 'start')}
  ${wire('N', [[ox + 45, 151], [ox + 45, 180]])}
  ${wrong ? `${wire('N', [[ox + 145, 151], [ox + 145, 166], [ox + 112, 166], [ox + 112, 200], [ox + 70, 200], [ox + 70, 180]])}${text(ox + 72, 88, 'atar', 'start', 'sk-al')}${text(ox + 172, 88, 'atar', 'start', 'sk-al')}` : wire('N', [[ox + 145, 151], [ox + 145, 180]])}`;
}
const figRcdN = svg(`${rcdPair(10, false)}<path class="sk-s hb-dash" d="M250 8 V212"/>${rcdPair(256, true)}`, 500, 216);

// Faz dengeleme: önce / sonra çubuk grafik
const barMax = 50;
const bh = (a) => (a / barMax) * 140;
const bars = (arr, x0, title) =>
  `${text(x0 + 70, 20, title)}${arr
    .map((a, k) => {
      const x = x0 + k * 46;
      return `<rect class="hb-fill" x="${x}" y="${170 - bh(a)}" width="34" height="${bh(a)}"/><rect class="sk-s" x="${x}" y="${170 - bh(a)}" width="34" height="${bh(a)}"/>${small(x + 17, 165 - bh(a), `${fmt(a, 1)} A`)}${small(x + 17, 184, `L${k + 1}`)}`;
    })
    .join('')}`;
const figBal = svg(
  `<path class="sk-s" d="M30 170 H440 M30 170 V24"/>${[10, 20, 30, 40, 50].map((a) => `<path class="sk-s" d="M26 ${170 - bh(a)} H30"/>${small(23, 173 - bh(a), `${a}`, 'end')}`).join('')}${small(34, 18, 'A', 'start')}
  ${bars(iB, 50, 'önce')}${bars(iA, 270, 'sonra')}
  ${small(140, 204, `nötr ≈ ${fmt(inN(iB), 1)} A`)}${small(360, 204, `nötr ≈ ${fmt(inN(iA), 1)} A`)}`,
  460,
  214,
);

// ---------------------------------------------------------------- bölüm
export default {
  sections: [
    {
      id: 'turler',
      title: 'Pano türleri ve standartlar',
      blocks: [
        { p: 'Dağıtım panosu (sigorta kutusu, tali pano) dairenin kalbidir: sayaçtan gelen enerji burada linyelere bölünür ve her linye kendi korumasıyla çıkar. Bir panoyu düzgün kurmak, yalnız sigortaları raya dizmek değildir; doğru kutuyu seçmek, cihazları doğru sırada dizmek, iletkenleri temiz ve sıkı bağlamak, fazları dengelemek ve her şeyi etiketlemek gerekir. Kötü kurulmuş bir pano yıllar sonra gevşek bir klemensle yangına, karışmış bir nötrle sebepsiz atan kaçak akım rölesine dönüşür.' },
        { h: 'Pano türleri' },
        {
          table: {
            head: ['Tür', 'Nerede', 'Artı', 'Dikkat'],
            rows: [
              ['Sıva altı, plastik', 'Konut, yeni yapı', 'Duvarla düz, şık; yalıtkan gövde', 'Kutu kaba tesisatta terazili konmalı; arkası nemli duvara gelmesin'],
              ['Sıva üstü, plastik', 'Yenileme, depo, garaj', 'Duvar kırmadan montaj', 'Kablo girişleri rakorlu ya da kauçuk tıpalı'],
              ['Sıva üstü, metal (sac)', 'İş yeri, sanayi, kazan dairesi', 'Darbeye dayanıklı', 'Gövde ve kapak PE’ye bağlanır (kapak örgülü bağlantıyla)'],
              ['Etanj (IP65 plastik)', 'Dış mekân, otopark, nemli yer', 'Toz ve su jetine dayanıklı', 'Kablo girişlerinde IP sınıfını koruyan rakor'],
              ['Sayaç panosu', 'Bina girişi / kat holü', '—', 'Dağıtım şirketinin kurallarına tabi; bkz. son kısımlar'],
            ],
          },
        },
        { p: 'Pano büyüklüğü **modül** sayısıyla anılır. Bir modül, tek kutuplu bir otomatik sigortanın genişliğidir: yaklaşık **17,5 mm** (bazı üreticilerde 18 mm). Konut panoları genellikle sıra başına 12 ya da 18 modüllü 1–4 sıralı yapılır: 12, 18, 24, 36, 48, 54 modül gibi. Cihazlar 35 mm genişliğindeki standart **DIN rayına** takılır.' },
        { h: 'IP sınıfı ve dokunma koruması' },
        { p: 'IP kodu, panonun yabancı cisim ve suya karşı korumasını gösterir. İlk rakam katı cisim (2: parmak, 4: 1 mm tel, 5: toz korumalı, 6: toz geçirmez), ikinci rakam su (0: koruma yok, 1: damlayan su, 4: sıçrayan su, 5: su jeti) korumasıdır. Kuru bir antrede IP30–IP40 yeterlidir; balkon, garaj ve dış mekânda IP44 ve üstü, yağmura açık yerde IP65 seç. Kapağı açıkken bile canlı kısımlara parmakla dokunulamamalıdır (IP2X / IPXXB): bu yüzden boş modül yerleri **kör kapakla** kapatılır.' },
        { h: 'Standart: TS EN 61439' },
        { p: 'Alçak gerilim panoları **TS EN 61439** serisine göre tasarlanır ve doğrulanır. Seri genel kuralları (bölüm 1) ve pano türlerine göre özel bölümleri içerir; konut ve benzeri yerlerde **vasıfsız kişilerce kullanılan dağıtım panoları** için ayrı bir bölüm (TS EN 61439-3) vardır. Standart, panoyu bir bütün olarak ele alır: ısınma, kısa devre dayanımı, yalıtım mesafeleri ve dokunma koruması üreticinin doğruladığı sınırlar içinde kalmalıdır. Pratik anlamı şudur: **üreticinin panosunu, üreticinin izin verdiği cihaz ve düzenle kullan**; kutunun anma akımını, ısı kaybı sınırını ve aksesuarlarını (bara, kapak, rakor) belgesinden kontrol et. Otomatik sigortalar TS EN 60898-1, kaçak akım röleleri TS EN 61008-1 (RCCB) ve TS EN 61009-1 (RCBO) kapsamındadır.' },
        { box: 'note', text: 'Panonun kim tarafından kurulacağı, test edileceği ve belgeleneceği yönetmeliklerle düzenlenir (Elektrik İç Tesisleri Yönetmeliği ve ilgili mevzuat). Yetki ve belge şartları için yürürlükteki yönetmeliğin güncel sürümünü kontrol et; bkz. **Mevzuat, meslek ve iş yönetimi**.' },
        { box: 'tip', title: 'Büyük pano al', text: 'Pano kutusu, tesisatın en ucuz büyütme fırsatıdır. Bugün 20 modül yetiyorsa 36’lık kutu koy: klima, elektrikli araç şarjı, parafudr ya da ikinci bir kaçak akım rölesi eklenince yer aramazsın. Sıkışık pano hem ısınır hem bakımı zorlaşır.' },
      ],
    },
    {
      id: 'yerlesim',
      title: 'Panonun yeri ve iç yerleşim sırası',
      blocks: [
        { h: 'Yer ve yükseklik' },
        {
          list: [
            'Giriş kapısına yakın, kolay erişilen, kuru bir yerde: antre ya da koridor. Arıza anında karanlıkta el yordamıyla bulunabilmeli.',
            'Kapı arkasında, dolap içinde, mutfakta ocak ve eviye yakınında, banyoda ya da ıslak hacimde **olmaz**. Gömme dolap içine konacaksa dolabın kapağı kilitlenmemeli ve havalandırma olmalı.',
            'Doğal gaz sayacı, gaz boruları ve su tesisatı yakınına koyma; gaz tesisatıyla ilgili mesafe kurallarına uy.',
            'Yaygın montaj: panonun orta noktası bitmiş döşemeden yaklaşık 150–160 cm; en üst sıradaki şalter kolları erişilebilir yükseklikte kalmalı, en alt sıra eğilmeden okunabilmeli.',
            'Önünde çalışma alanı bırak: kapak tamamen açılabilmeli, önüne mobilya konmamalı.',
          ],
        },
        { h: 'İç yerleşim sırası' },
        { p: 'Enerji panoya girdikten sonra **büyükten küçüğe, genelden özele** doğru akar. Yaygın sıra şudur:' },
        {
          steps: [
            '**Ana şalter / ana sigorta:** dairenin tamamını kesen ve koruyan cihaz. Tek fazda 2 kutuplu (L+N), üç fazda 4 kutuplu (3L+N) olması tercih edilir; böylece bakımda nötr de ayrılır.',
            '**Parafudr (aşırı gerilim koruyucu, SPD):** ana şalterden hemen sonra, kendi önündeki koruma (sigorta ya da üreticinin istediği koruma) ile. Toprak bağlantısı **kısa ve düz** olmalı; uzun ve kıvrılmış iletken korumayı etkisizleştirir. Ayrıntılar için bkz. **Sigortalar, kaçak akım ve aşırı gerilim**.',
            '**Kaçak akım röleleri (RCD):** linyeler gruplara ayrılır, her grup bir 30 mA RCD altında. Tek bir RCD bütün daireyi beslerse bir arızada ev tamamen karanlıkta kalır; en az iki grup kullan.',
            '**Linye sigortaları (MCB):** her RCD grubunun altında, o gruba ait linyelerin sigortaları. Alternatif olarak her linye için RCBO (sigortalı kaçak akım rölesi) kullanılır: bir arızada yalnız o linye kesilir.',
          ],
        },
        { fig: figSL1, caption: 'Tek fazlı bir dairenin tek hat şeması. Sayaçtan gelen hat ana şaltere, oradan bara üzerinden parafudra ve iki kaçak akım rölesi grubuna dağılır. Her RCD’nin altında kendi linye sigortaları vardır (A1 aydınlatma, P priz, F fırın, BM bulaşık, ÇM çamaşır, K klima). Tek hat şemasında bir çizgi, o hattaki bütün iletkenleri temsil eder.' },
        { fig: figSL3, caption: 'Üç fazlı bir dairenin tek hat şeması. Ana şalter ve kaçak akım röleleri 4 kutupludur; ocak üç kutuplu sigortayla üç fazdan beslenir, tek fazlı linyeler ise fazlara dengeli dağıtılır (her linyenin altında bağlandığı faz yazılı). Ana şalterin üstündeki üç eğik çizgi, hattın üç fazlı olduğunu gösterir.' },
        { p: 'Üç fazlı panoda 4 kutuplu RCD’nin altına tek fazlı linyeler bağlanabilir; RCD her fazın ve nötrün toplam akımına bakar. Ancak üç fazlı bir RCD altında çok sayıda tek fazlı linye toplamak, bir arızada geniş bir alanın kesilmesi demektir; büyük dairelerde tek fazlı gruplar için 2 kutuplu RCD’ler ya da RCBO’lar daha seçicidir.' },
        { fig: figFront, caption: 'Tek fazlı, iki sıralı (24 modül) bir panonun ön görünüşü. 1. sırada ana şalter, parafudr, RCD 1 ve onun linyeleri; 2. sırada RCD 2 ve onun linyeleri. Boş yerler kör kapakla kapatılmış. Altta her RCD grubunun ayrı nötr barası ve ortak PE barası.' },
        {
          example: {
            title: 'Örnek: modül sayısı hesabı',
            q: 'Tek fazlı bir dairenin panosuna aşağıdaki cihazlar girecek. Kaç modüllük pano seçersin? Yaklaşık %25 yedek bırak.',
            given: mods.map(([n, c, m]) => `${c} × ${n} (${m} modül)`),
            steps: [
              `Toplam: ${mods.map(([, c, m]) => `${c} × ${m}`).join(' + ')} = ${modSum} modül.`,
              `%25 yedekle: ${modSum} × 1,25 = ${fmt(modSum * 1.25, 2)} → ${modRes} modül.`,
              `Standart boylardan ${modRes} modülü karşılayan en küçük: ${modPick} modül.`,
            ],
            result: `${modPick} modüllük pano. Cihazları sığdırırken RCD gruplarını ayrı sıralara koy, boş kalan yerleri kör kapakla kapat.`,
          },
        },
        { box: 'mistake', title: 'Parafudrun toprak iletkenini dolaştırmak', text: 'Parafudrun PE bağlantısı panonun bir ucundan öbür ucuna kıvrılarak giderse, yıldırım darbesindeki çok hızlı akım bu iletkenin endüktansında yüksek bir gerilim düşümü yaratır ve koruma seviyesi bozulur. Parafudrun bağlantı iletkenlerini mümkün olduğunca kısa (toplamda yaygın öneri 0,5 m civarı ya da daha az) ve düz tut.' },
      ],
    },
    {
      id: 'bara-klemens',
      title: 'Taraklı bara, nötr ve toprak baraları, klemensler',
      blocks: [
        { h: 'Taraklı bara' },
        { p: 'Yan yana duran sigortaları tek tek köprü kablolarla beslemek yerine **taraklı bara** kullanılır: yalıtılmış bir bakır şeridin üzerindeki dişler (pim ya da çatal tipi) sigortaların giriş klemenslerine girer. Daha temiz, daha az ısınan ve daha hızlı bir bağlantıdır. Tek fazlı (1P), iki kutuplu (1P+N) ve üç fazlı (3P, 3P+N) tipleri vardır; üç fazlı barada dişler sırayla L1-L2-L3 fazlarına bağlıdır, bu da linyeleri fazlara dağıtmayı kolaylaştırır.' },
        {
          list: [
            'Bara kesiti ve akım sınırı üreticinin belgesindedir (konut tipi baralarda yaygın olarak 10 mm² ya da 16 mm² kesit). Baranın beslendiği noktadan geçen toplam akım bu sınırı aşmamalı; uzun barayı ortadan beslemek, uçlara doğru akımı ikiye böler.',
            'Pim tipi bara pim girişli sigortalara, çatal tipi bara çatal (vidalı) girişlere uyar. Üreticinin uygun gördüğü eşleşmeyi kullan; uymayan bir barayı zorla sokma.',
            'Barayı boyuna kesersen kesik ucuna **uç kapağı** tak; çıplak bakır kalmasın. Kullanılmayan dişleri dişli kapakla kapat.',
            'Bara, sigortanın giriş klemensine tam oturmalı ve sigortanın vidası barayı sıkmalı. Aynı klemense bara ile birlikte ayrıca kablo sıkılacaksa klemensin buna uygun olduğunu (iki ayrı kafes) kontrol et.',
          ],
        },
        { h: 'Nötr ve toprak baraları' },
        { p: 'Panoda **N barası** ve **PE barası** ayrı ayrı bulunur. N barası mavi, PE barası yeşil-sarı işaretlidir. Her kaçak akım rölesi grubunun **kendi N barası** olmalıdır; RCD’nin çıkışındaki nötr yalnız o grubun linyelerine gider (bkz. RCD ve nötr ayrımı kısmı). PE barası ortaktır; giriş PE’si (sayaçtan gelen koruma iletkeni ya da topraklama iletkeni) ve bütün linyelerin PE’leri buraya bağlanır. Metal panoda gövde ve kapak da PE barasına bağlanır.' },
        {
          list: [
            'Bir bara vidasının altına bir iletken bağla; üreticinin iki iletkene izin verdiği klemenslerde de aynı kesitte ve aynı türde iki iletken kullan.',
            'Bara üzerindeki sırayı linye sırasıyla aynı tut: soldan birinci MCB’nin nötrü birinci vidaya. Arıza ararken hangi nötrün hangi linyeye ait olduğunu bu sıra ve etiket söyler.',
            'TN-C-S sistemlerde PEN iletkeninin nerede N ve PE olarak ayrıldığı ve ayrımdan sonra birbirine bir daha bağlanmadığı çok önemlidir. Dairenin panosunda N ve PE baraları birbirine köprülenmez. Bkz. **Topraklama ve eşpotansiyel**.',
          ],
        },
        { h: 'Klemensler' },
        { p: 'Panoya giren ve çıkan kabloların sigortaya doğrudan değil, **ray klemenslerine** bağlanması iyi bir uygulamadır: dışarıdan gelen kablo klemense, klemensten sigortaya kısa ve esnek bir iletken gider. Böylece sigorta değiştirirken duvardaki som kabloyu bükmezsin. Ray klemensleri faz (gri/bej), nötr (mavi) ve toprak (yeşil-sarı, rayla temas eden) tipleriyle gelir; uç kapağı ve numaralandırma etiketleriyle düzenli bir sıra oluşturur.' },
        { box: 'warn', title: 'Toprakla nötrü köprüleme', text: 'Daire panosunda N barasını PE barasına bağlamak "toprak yoksa nötr toprak yerine geçer" yanılgısının ürünüdür. **Yapma:** kaçak akım rölesi işlevini kaybeder (kaçak akım PE üzerinden RCD’nin içinden geri döner), nötr akımı PE’ye ve metal gövdelere taşınır. Toprak sorunu varsa çözüm, uygun bir topraklama düzeni kurmaktır.' },
      ],
    },
    {
      id: 'kablo-duzeni',
      title: 'Kablo düzeni, uçlandırma ve sıkma torku',
      blocks: [
        { p: 'Bir panonun iç düzeni, ustanın imzasıdır. Düzgün bir pano kapağı açan herkese "burada dikkatli biri çalışmış" der; daha önemlisi, ısınmayı azaltır ve arıza aramayı kolaylaştırır.' },
        { h: 'Kablo girişi ve güzergâh' },
        {
          list: [
            'Sıva altı panoda kablolar genellikle üstten ve alttan, borularla girer. Borunun ucu panonun içine 1–2 cm taşsın, kablo pano kenarına sürtmesin.',
            'Sıva üstü panoda giriş deliklerini kablo çapına uygun **rakor** ya da kauçuk tıpa ile yap; delik kabloya göre çok büyükse IP sınıfı ve dokunma koruması bozulur.',
            'Kabloları raylar arasında yatay ve dikey güzergâhla taşı; varsa pano içi kablo kanalı kullan. Kablolar sigortaların ön yüzünü ve kollarını kapatmasın.',
            'Bükümlerde yarıçapı kablo çapının birkaç katı tut; som iletkeni keskin bükme, bakırda çatlak ve yalıtımda ezilme yapar.',
            'Aynı linyenin L ve N’sini birlikte götür, sonra ayrıl. Linye kablolarını demetle (kablo bağı) ama çok sıkı ve çok kalın demet yapma: demetin ortasındaki iletkenler ısınır.',
            'Her iletkene, gittiği sigortaya rahat ulaşacak ve bir kez daha kesilip soyulabilecek kadar pay bırak; fazlası panoyu doldurur.',
          ],
        },
        { h: 'Uçlandırma' },
        {
          table: {
            head: ['İletken', 'Uç hazırlığı', 'Neden'],
            rows: [
              ['Som (tek telli, H07V-U)', 'Soy ve doğrudan klemense; yüksük gerekmez', 'Tek tel vida altında düzgün sıkışır'],
              ['Çok telli (H07V-K)', '**Yüksük** (kovan) tak, uygun penseyle sık', 'Teller vida altında dağılır, bazıları dışarıda kalır, bağlantı gevşer'],
              ['Çok telli, bara cıvatasına', 'Halka (yuvarlak) pabuç', 'Cıvata etrafında tam temas'],
              ['Çok telli, çatallı klemense', 'Çatal pabuç (klemens uygunsa)', 'Cıvatayı tamamen sökmeden takılır'],
              ['Herhangi bir iletken', 'Uç **kalaylanmaz** (vidalı klemens için)', 'Kalay basınç altında akar, bağlantı zamanla gevşer'],
            ],
          },
        },
        {
          list: [
            'Yüksük boyunu soyma boyuna göre seç: bakır yüksüğün ucundan taşmamalı, yalıtım yüksüğün plastik yakasına dayanmalı.',
            'Soyma boyu klemensin derinliği kadardır (cihazın üzerinde çoğu zaman bir ölçü işareti vardır). Fazla soyulan iletkenin çıplak kısmı klemensin dışında kalır.',
            'Yalıtım klemensin içine girmemeli: vida yalıtımı sıkarsa temas kötü olur ve ısınır.',
          ],
        },
        { h: 'Sıkma torku' },
        { p: 'Vidalı bir bağlantının güvenilirliği, doğru torkla sıkılmasına bağlıdır. Az sıkılan vida temas direnci yüksek, zamanla gevşeyen bir bağlantı verir; çok sıkılan vida iletkeni ezer, klemensi çatlatır ya da vidanın dişini sıyırır. Elle "iyice sıktım" hissi güvenilir değildir; **tork tornavida** kullan. Aşağıdaki aralıklar konut panolarında rastlanan tipik değerlerdir; **esas olan her zaman cihazın üzerindeki ya da belgesindeki üretici değeridir.**' },
        {
          table: {
            head: ['Bağlantı', 'Tipik tork aralığı', 'Not'],
            rows: [
              ['Priz / anahtar vidası (M3 civarı)', '0,4–0,8 Nm', 'Plastik gövde; aşırı sıkma çatlatır'],
              ['Ray klemens 2,5–4 mm²', '0,5–0,8 Nm', 'Klemens üzerindeki değer'],
              ['Ray klemens 6–16 mm²', '1,2–2,5 Nm', 'Kesit büyüdükçe artar'],
              ['Otomatik sigorta (MCB) klemensi', '2–3 Nm', 'Çoğu üreticide 2–2,8 Nm civarı'],
              ['Kaçak akım rölesi, ana şalter klemensi', '2,5–3,5 Nm', 'Büyük kesitli girişlerde daha yüksek olabilir'],
              ['N / PE bara vidası', '1,2–2,5 Nm', 'Vida boyutuna göre'],
            ],
          },
        },
        { h: 'Gevşek bağlantının sonucu' },
        { p: 'Gevşek bir bağlantının direnci, sağlam bir bağlantınınkinden on hatta yüz kat büyük olabilir. Harcanan güç akımın karesiyle artar ve bu ısı, küçük bir klemensin içinde yoğunlaşır:' },
        { formula: 'P = I² · R', where: 'P: bağlantıda ısıya dönüşen güç (W), I: akım (A), R: temas direnci (Ω).' },
        {
          table: {
            head: ['Temas direnci', ...looseI.map((i) => `${i} A’de ısı`), 'Yorum'],
            rows: looseR.map((r) => [`${r} mΩ`, ...looseI.map((i) => `${fmt(i * i * r * 1e-3, 2)} W`), r <= 1 ? 'Sağlam bağlantı' : r <= 10 ? 'Ilık; izlenmeli' : r <= 50 ? 'Sıcak; plastik yumuşar' : 'Tehlikeli; yanık, kararma, yangın riski']),
          },
        },
        {
          example: {
            title: 'Örnek: gevşek nötr klemensi',
            q: 'Fırın linyesinin nötrü N barasına gevşek bağlanmış; temas direnci 50 mΩ’a çıkmış. Fırın 2500 W çekerken bu klemenste ne kadar ısı açığa çıkar?',
            given: ['P_fırın = 2500 W', 'U = 230 V', 'R = 50 mΩ'],
            steps: [`Akım: I = 2500 / 230 ≈ ${fmt(2500 / 230, 1)} A.`, `Isı: P = I² · R = ${fmt(2500 / 230, 1)}² × 0,05 ≈ ${fmt((2500 / 230) ** 2 * 0.05, 1)} W.`, 'Bu ısı birkaç milimetrelik bir temas noktasında yoğunlaşır; havya ucuna benzer. Saatlerce süren pişirmede klemens kararır, plastik erir.'],
            result: `≈ ${fmt((2500 / 230) ** 2 * 0.05, 1)} W. Sigorta bunu göremez, çünkü akım normaldir. Gevşek bağlantıyı yalnız doğru tork, kontrol ve termal kamera önler.`,
          },
        },
        { box: 'mistake', title: 'Sigortanın arkasından kablo kaçırmak', text: 'Sigortanın klemensine vida sıkılmadan önce iletkenin klemensin kafesine değil, kafesin arkasına (vida ile gövde arasına) girmesi sık görülen bir montaj hatasıdır: vida sıkılır, iletken yalnız noktasal temas eder. Her bağlantıdan sonra iletkeni hafifçe çekerek tuttuğunu kontrol et.' },
        { box: 'tip', text: 'Sıkma işinden birkaç hafta sonra (bakır ve klemens yerine oturduktan sonra) panoyu enerjisiz hâle getirip ana bağlantıları yeniden kontrol etmek, büyük yük taşıyan panolarda iyi bir alışkanlıktır.' },
      ],
    },
    {
      id: 'rcd-notr',
      title: 'Kaçak akım rölesi grupları ve nötr ayrımı',
      blocks: [
        { p: 'Kaçak akım rölesi (RCD), içinden geçen faz ve nötr akımlarını karşılaştırır. Normalde giden ve dönen akımlar eşittir; fark (kaçak) belirli bir değeri aştığında röle açar. Konutta priz ve aydınlatma linyeleri için anma kaçak akımı **30 mA** olan röleler kullanılır. Bunun anlamı şudur: RCD’nin bilmesi gereken bütün akım, o röleden çıkıp **yine o röleye dönmelidir.** Bir linyenin nötrü başka bir RCD’nin nötr barasına bağlanırsa iki röle de dengesizlik görür.' },
        { fig: figRcdN, caption: 'Solda doğru: her RCD’nin çıkış nötrü yalnız kendi grubunun N barasına gider; lamba B’nin nötrü N-B’ye döner. Sağda yanlış: lamba B’nin nötrü N-A barasına bağlanmış. Lamba B yandığında akım RCD B’den çıkıp RCD A üzerinden döner; RCD B giden ama dönmeyen, RCD A dönen ama gitmeyen akım görür ve ikisi de atar.' },
        { h: 'Karışık nötrün belirtileri' },
        {
          list: [
            'Belirli bir lamba ya da cihaz açılınca **başka bir gruptaki** RCD atar, ya da iki RCD birlikte atar.',
            'Bir RCD’yi test butonuyla attırdığında, o gruba ait olmayan bir linyede ışık sönmez ama cihaz tuhaf davranır.',
            'Bir linyenin sigortasını indirdiğinde başka bir linyedeki lamba söner (o lambanın nötrü ya da fazı karışmıştır).',
            'Küçük yüklerde sorun görünmez; örneğin birkaç watlık LED lamba 30 mA sınırına ulaşmaz. Hata, büyük bir yük (fırın, ısıtıcı) açılınca ortaya çıkar. Bu yüzden karışık nötr yıllarca saklı kalabilir.',
          ],
        },
        { h: 'Karışık nötrü bulmak' },
        {
          steps: [
            'Panonun enerjisini kes, kilitle/etiketle, gerilim yokluğunu ölç.',
            'Bütün linye nötrlerini N baralarından ayır (her birinin hangi linyeye ait olduğunu etiketle).',
            'Her linye için faz ve nötr arasında yalıtım/süreklilik ölçümü yap: bir linyenin nötrü başka bir linyenin nötrüyle süreklilik gösteriyorsa (direnç çok düşük), bu iki nötr sahada birleştirilmiştir.',
            'Süreklilik gösteren nötrlerin linyelerinde buatları sırayla aç; ortak klemensi bul ve nötrleri ayır.',
            'Nötrleri doğru N baralarına yeniden bağla, RCD testini her grup için tekrarla.',
          ],
        },
        { box: 'warn', title: 'RCD’yi devreden çıkarma', text: 'Sık atan bir kaçak akım rölesini köprülemek ya da çıkarmak, onun koruduğu her prizde insan hayatını korumasız bırakmaktır. Röle bir sebeple atıyordur: kaçak, karışık nötr ya da arızalı cihaz. Sebebi bul. Bkz. **Arıza bulma ve onarım**.' },
        { h: 'RCD grubu planlama' },
        {
          list: [
            'Aydınlatma linyelerini iki farklı RCD grubuna böl: bir grup atınca evin tamamı karanlıkta kalmasın.',
            'Buzdolabı/dondurucu linyesini, kaçak yapma ihtimali yüksek linyelerden (banyo, dış mekân, çamaşır makinesi) farklı gruba koy.',
            'Bir RCD altına çok sayıda linye koymak, cihazların normal küçük kaçak akımlarının toplanmasına yol açar (her elektronik cihaz filtre kondansatörü üzerinden biraz akım kaçırır). Bu toplam, 30 mA’lik rölenin açma eşiğine yaklaşırsa sebepsiz atmalar başlar. Yaygın bir tasarım alışkanlığı, sürekli kaçak toplamını röle anma değerinin yaklaşık üçte birinin altında tutmaktır.',
            'Elektronik sürücülü cihazlar (inverter klima, çamaşır makinesi, elektrikli araç şarjı) için RCD tipini (AC, A, F, B) cihaz belgesine göre seç; bkz. **Sigortalar, kaçak akım ve aşırı gerilim**.',
          ],
        },
      ],
    },
    {
      id: 'faz-dengeleme',
      title: 'Faz dengeleme ve ana sigorta seçimi',
      blocks: [
        { p: 'Üç fazlı bir dairede ya da iş yerinde tek fazlı linyeler üç faza dağıtılır. Amaç, fazların yaklaşık eşit yüklenmesidir. Dengesiz yük; bir fazın sigortasını erken attırır, nötr iletkenden fazla akım geçirir, gerilimi en yüklü fazda düşürüp diğerlerinde yükseltir ve sayaç/abone gücü açısından da kapasiteyi verimsiz kullanır. Dengeleme, en büyük yüklerden başlanarak ve aynı anda çalışabilecek yükler farklı fazlara konarak yapılır.' },
        { formula: 'I<sub>N</sub> ≈ √(I<sub>1</sub>² + I<sub>2</sub>² + I<sub>3</sub>² − I<sub>1</sub>I<sub>2</sub> − I<sub>2</sub>I<sub>3</sub> − I<sub>3</sub>I<sub>1</sub>)', where: 'Omik (cos φ ≈ 1) yükler için nötr akımı. Fazlar eşit yüklüyse I<sub>N</sub> ≈ 0 olur. Elektronik yüklerin harmonikleri nötr akımını bu değerin üstüne çıkarabilir.' },
        {
          example: {
            title: 'Örnek: linyeleri fazlara dağıtmak',
            q: 'Üç fazlı bir dairede tek fazlı linyelerin hesap güçleri aşağıda (ocak üç fazlı ve dengeli, hesaba katılmadı). İlk tesisatta mutfak linyelerinin hepsi L1’e bağlanmış. Faz akımlarını, dengesizliği ve nötr akımını hesapla; daha dengeli bir dağılım öner.',
            given: loads.map(([n, p]) => `${n} ${p} W`),
            steps: [
              `Önce: L1 = ${listPh(before, 0)} → ${pB[0]} W (${fmt(iB[0], 1)} A); L2 = ${listPh(before, 1)} → ${pB[1]} W (${fmt(iB[1], 1)} A); L3 = ${listPh(before, 2)} → ${pB[2]} W (${fmt(iB[2], 1)} A).`,
              `Dengesizlik (en yüklü fazın ortalamadan sapması): %${fmt(unb(iB), 0)}. Nötr akımı ≈ ${fmt(inN(iB), 1)} A.`,
              'Yöntem: linyeleri büyükten küçüğe sırala; her birini o anda en az yüklü faza koy. Aynı anda çalışan mutfak yüklerinin farklı fazlara düştüğünü kontrol et.',
              `Sonra: L1 = ${listPh(greedy, 0)} → ${pA[0]} W (${fmt(iA[0], 1)} A); L2 = ${listPh(greedy, 1)} → ${pA[1]} W (${fmt(iA[1], 1)} A); L3 = ${listPh(greedy, 2)} → ${pA[2]} W (${fmt(iA[2], 1)} A).`,
              `Dengesizlik %${fmt(unb(iA), 0)}’e, nötr akımı ≈ ${fmt(inN(iA), 1)} A’e iner.`,
            ],
            result: `Dengeli dağılımla en yüklü faz ${fmt(Math.max(...iB), 1)} A’den ${fmt(Math.max(...iA), 1)} A’e, nötr akımı ${fmt(inN(iB), 1)} A’den ${fmt(inN(iA), 1)} A’e düşer. Bu hesap güçleri üzerinden yapılır; gerçek kullanımı ölçmek için devreye almadan sonra pens ampermetreyle yoğun saatte faz akımlarını ölç.`,
          },
        },
        { fig: figBal, caption: 'Faz akımları: mutfağın tamamı L1’deyken (önce) ve linyeler büyükten küçüğe en az yüklü faza dağıtıldıktan sonra (sonra). Dengeli dağılım, en yüklü fazın akımını ve nötr akımını belirgin biçimde düşürür.' },
        { box: 'tip', title: 'Taraklı barayla dengeleme', text: 'Üç fazlı taraklı barada dişler sırayla L1-L2-L3’e bağlıdır; bir sigortayı bir modül kaydırmak, linyesini başka faza taşır. Pano şemasına her linyenin fazını yaz ki sonradan gelen bilsin.' },
        { h: 'Ana sigorta seçimi ve eşzamanlılık katsayısı' },
        { p: 'Ana sigorta, bütün linyelerin kurulu güçlerinin toplamına göre seçilmez; çünkü bütün cihazlar aynı anda tam güçte çalışmaz. Kurulu güç bir **eşzamanlılık (talep) katsayısı** ile çarpılarak **talep gücü** bulunur: g, aynı anda çalışması beklenen gücün kurulu güce oranıdır. Konutlar için Türkiye’de proje uygulamasında yaygın kullanılan kabul, **ilk 8 kW için %60, 8 kW’ı aşan kısım için %40**’tır. Bina ve çok daireli hesaplarda farklı katsayılar kullanılır; güncel değerleri yürürlükteki yönetmelik ve dağıtım şirketinin şartlarından kontrol et.' },
        { formula: 'P<sub>talep</sub> = 0,6 · min(P<sub>k</sub>, 8 kW) + 0,4 · max(P<sub>k</sub> − 8 kW, 0)', where: 'P<sub>k</sub>: kurulu güç (kW). Sonra tek fazda I = P / U, üç fazda I = P / (√3 · 400 V) (cos φ ≈ 1 alınarak).' },
        {
          example: {
            title: 'Örnek: tek fazlı dairede ana sigorta',
            q: `Kurulu gücü ${fmt(kurulu, 1)} kW olan bir dairenin (bkz. **Konut iç tesisatı** bölümündeki örnek) talep gücünü ve ana sigortasını bul. Tek faz ve üç faz bağlantıyı karşılaştır.`,
            given: [`P_k = ${fmt(kurulu, 1)} kW`, 'Eşzamanlılık: ilk 8 kW %60, kalan %40', 'cos φ ≈ 1'],
            steps: [
              `Talep: 0,6 × 8 + 0,4 × (${fmt(kurulu, 1)} − 8) = ${fmt(0.6 * 8, 1)} + ${fmt(0.4 * (kurulu - 8), 2)} = ${fmt(talep, 2)} kW.`,
              `Tek faz: I = ${fmt(talep * 1000, 0)} / 230 ≈ ${fmt(iTek, 1)} A → bir üst standart değer ${anaTek} A.`,
              `Üç faz: I = ${fmt(talep * 1000, 0)} / (1,732 × 400) ≈ ${fmt(iUc, 1)} A → ${anaUc} A (üç kutuplu). Bu, fazlar dengeli dağıtılırsa geçerlidir.`,
              `Seçicilik: ana sigorta, en büyük linye sigortasından (16 A) belirgin büyük olmalı ki linyedeki bir arızada önce linye sigortası açsın. Sayaç öncesi koruma ve abone gücü dağıtım şirketinin bağlantı şartlarıyla uyumlu olmalı.`,
            ],
            result: `Talep gücü ≈ ${fmt(talep, 2)} kW; tek fazda ${anaTek} A, üç fazda ${anaUc} A ana sigorta. Abone kablosu kesiti ana sigortaya uygun seçilir.`,
          },
        },
        {
          example: {
            title: 'Örnek: elektrikli ocak eklenince',
            q: `Aynı daireye ${fmt(ocak, 1)} kW elektrikli ocak ekleniyor. Talep gücü ve ana sigorta nasıl değişir?`,
            given: [`P_k = ${fmt(kurulu, 1)} + ${fmt(ocak, 1)} = ${fmt(kurulu3, 1)} kW`],
            steps: [
              `Talep: 0,6 × 8 + 0,4 × (${fmt(kurulu3, 1)} − 8) = ${fmt(talep3, 2)} kW.`,
              `Tek faz: I ≈ ${fmt(iTek3, 1)} A; üç faz: I ≈ ${fmt(iUc3, 1)} A → ${anaUc3} A.`,
              `Tek fazda ${fmt(iTek3, 1)} A, konut bağlantılarında genellikle üç faza geçmeyi gerektirecek bir değerdir; ocak da üç fazlı bağlanınca yükü fazlara kendiliğinden dağılır.`,
            ],
            result: `Talep ≈ ${fmt(talep3, 2)} kW; üç fazlı bağlantıda ${anaUc3} A ana sigorta yeterli. Büyük yük eklemeden önce dairenin bağlantı gücünü ve kolon hattını kontrol et.`,
          },
        },
        {
          calc: {
            title: 'Ana sigorta tahmini (konut, eşzamanlılıkla)',
            inputs: [
              { k: 'pk', label: 'Kurulu güç', v: 15.7, unit: 'kW' },
              { k: 'f', label: 'Bağlantı', v: 1, options: [[1, 'Tek faz 230 V'], [3, 'Üç faz 400 V']] },
            ],
            out: (v) => {
              const pk = Number(v.pk);
              if (!(pk > 0) || pk > 200) return 'Kurulu gücü 0 ile 200 kW arasında gir.';
              const pt = ez(pk);
              const i = Number(v.f) === 3 ? (pt * 1000) / (Math.sqrt(3) * U3) : (pt * 1000) / U;
              const s = nextStd(i);
              return `Talep gücü ≈ **${fmt(pt, 2)} kW**, akım ≈ **${fmt(i, 1)} A** → ${s ? `bir üst standart değer **${s} A**` : 'standart konut sigortalarının üstünde; proje hesabı gerekli'}. Katsayılar yaygın konut kabulüdür; güncel yönetmeliği ve dağıtım şirketinin şartlarını kontrol et.`;
            },
          },
        },
      ],
    },
    {
      id: 'montaj-test',
      title: 'Montaj adımları, etiketleme ve devreye alma',
      blocks: [
        { h: 'Montaj adımları' },
        {
          steps: [
            'Kaba tesisatta pano kutusunu terazili ve doğru yükseklikte yerleştir; sıva kalınlığını hesaba kat. Kablo girişleri için yeterli boru bırak (yedek dahil).',
            'Kablolar çekildikten sonra her kablonun ucunu linye adıyla etiketle; panoya girişte uzunluk payını bırak.',
            'Boya bittikten sonra iç takımı (ray, bara tutucuları) tak; cihazları tek hat şemasındaki sırayla raya diz.',
            'Taraklı barayı tak, sigortaların giriş vidalarını üreticinin torkuyla sık.',
            'N ve PE baralarını yerleştir: her RCD grubu için ayrı N barası, ortak PE barası.',
            'Giriş kablosunu (sayaçtan gelen hat) ana şaltere bağla; PE’yi PE barasına. Giriş kablosu bağlanırken **sayaç sonrası hat enerjisiz** olmalıdır; enerjiyi kesme ve verme işini yetkili kişi yapar.',
            'Linye kablolarını sırayla bağla: faz MCB çıkışına, nötr kendi RCD grubunun N barasına, PE PE barasına. Her bağlantıdan sonra çekme kontrolü.',
            'Kabloları demetle, kanal kapaklarını tak, boş modüllere kör kapak tak.',
            'Etiketleri yapıştır, pano şemasını kapağın içine koy.',
            'Devreye alma testlerini yap (aşağıda), sonra kapağı kapat.',
          ],
        },
        { h: 'Etiketleme ve pano şeması' },
        { p: 'Her sigortanın altında ya da üstünde ne beslediği **açık bir dille** yazmalı: "Priz 1" değil, "Salon prizleri (TV duvarı hariç)". Kapağın iç yüzüne tek hat şeması ya da en azından bir tablo yapıştırılır: linye adı, sigorta değeri ve eğrisi, kesit, bağlı olduğu RCD ve faz. Etiket makinesi ya da baskılı etiket kullan; elle yazılan kâğıt yıllar içinde solar.' },
        {
          table: {
            head: ['No', 'Linye', 'Koruma', 'Kesit', 'RCD / faz'],
            rows: [
              ['1', 'Aydınlatma: salon, antre, mutfak', 'B10', '1,5 mm²', 'RCD 1 / L1'],
              ['2', 'Aydınlatma: odalar, banyo, koridor', 'B10', '1,5 mm²', 'RCD 2 / L2'],
              ['3', 'Prizler: salon', 'B16', '2,5 mm²', 'RCD 1 / L3'],
              ['4', 'Prizler: mutfak tezgâhı (sol)', 'B16', '2,5 mm²', 'RCD 1 / L2'],
              ['5', 'Fırın', 'B16', '2,5 mm²', 'RCD 2 / L1'],
              ['6', 'Ocak (üç faz)', '3 × B16', '5 × 2,5 mm²', 'RCD 2 / L1-L2-L3'],
            ],
          },
        },
        { h: 'Devreye alma testleri' },
        { p: 'Ölçümlerin nasıl yapılacağı **Ölçüm, test ve devreye alma** bölümünde ayrıntılı anlatılıyor. Pano açısından yapılacakların sırası şöyledir:' },
        {
          steps: [
            '**Gözle kontrol:** etiketler, tork, çekme kontrolü, kör kapaklar, nötr ayrımı, PE bağlantıları, cihaz değerlerinin şemaya uygunluğu.',
            '**Koruma iletkeni sürekliliği:** PE barasından her linyenin uç noktasına kadar.',
            '**Yalıtım direnci** (enerjisiz, elektronik cihazlar ayrılmış): her linyede L-N, L-PE, N-PE; 230/400 V devrelerde 500 V DC test gerilimiyle en az 1 MΩ beklenir.',
            '**Enerji verme:** önce ana şalter, sonra RCD’ler, sonra linye sigortaları tek tek. Her adımda bir şey atarsa geri dön ve o adımı incele.',
            '**Polarite ve faz sırası:** prizlerde polarite, üç fazda faz sırası (motor ve ocak için).',
            '**Çevrim empedansı / kısa devre akımı:** her linyenin en uç noktasında; sigortanın gereken sürede açabileceği doğrulanır.',
            '**Kaçak akım rölesi testi:** her RCD için test cihazıyla açma süresi ve açma akımı; 30 mA genel tip bir RCD, anma kaçak akımında yaygın kabul gören sınır olan 300 ms içinde açmalı (5 × IΔn’de çok daha hızlı, 40 ms civarı). Test butonuyla da dene.',
            '**Kayıt:** bütün değerleri test raporuna yaz, imzala, teslim dosyasına koy.',
          ],
        },
        { box: 'warn', text: 'Enerji altındaki panoda ölçüm yaparken uygun kategoride (CAT III/IV) ölçü aleti, yalıtkan eldiven ve yüz koruması kullan; kapak açıkken bara ve klemenslerin önünde elini serbest dolaştırma. Ark tehlikesi ve kişisel koruyucu donanım için bkz. **İş güvenliği ve ilk yardım**.' },
      ],
    },
    {
      id: 'sayac-bakim',
      title: 'Sayaç panosu ve bakım',
      blocks: [
        { h: 'Sayaç ve sayaç panosu' },
        { p: 'Sayaç ve sayaç öncesindeki her şey (bina bağlantı hattı, kolon, sayaç girişi ve mühürlü kapaklar) **dağıtım şirketinin** sorumluluğundadır. Sayaç panosu mühürlüdür; mühür kırmak, sayaç bağlantısını değiştirmek ya da sayaç öncesinden hat almak hem çok tehlikeli hem de yasal olarak yasaktır. Senin işin sayaç **sonrasından** başlar: sayaç çıkışından daire panosuna giden hat ve daire panosu.' },
        {
          list: [
            'Sayaç öncesinde gerilim her zaman vardır; daire ana şalterini kapatmak bu kısmı gerilimsiz yapmaz.',
            'Sayaç sonrası hattı değiştirmek, kesitini büyütmek ya da bağlantı gücünü artırmak gerekiyorsa dağıtım şirketine başvurulur; enerji kesme ve verme işini yetkili kişiler yapar.',
            'Sayaç panosunda bir arıza (yanık kokusu, kararma, sayaç ekranında hata) görürsen dokunma; dağıtım şirketinin arıza hattına haber ver.',
            'Daire panosunda ana şalteri sayaç çıkışına bağlama işi de sayaç sonrası hattın enerjisi kesilerek yapılır; bunun için sayaç mührüne dokunmadan nasıl enerji kesileceğini (bina ana kesicisi, sayaç sonrası kesici) önceden yetkiliyle planla.',
          ],
        },
        { box: 'warn', title: 'Sayaç öncesine müdahale etme', text: 'Sayaç öncesi kısımda enerjiyi sen kesemezsin ve çoğu zaman yüksek kısa devre akımı vardır: bir hata, ağır yanıklara yol açan bir ark patlaması demektir. Bu kısımda yalnız yetkili dağıtım şirketi personeli çalışır.' },
        { h: 'Bakım' },
        { p: 'Bir pano, kurulduktan sonra unutulacak bir kutu değildir. Konutta bile ara sıra kontrol, iş yerlerinde ise planlı bakım gerekir. Bakımın amacı, sorunları arızaya dönüşmeden yakalamaktır: gevşek bağlantı, aşırı yüklenmiş linye, yaşlanmış cihaz, toz ve nem.' },
        {
          table: {
            head: ['İş', 'Ne zaman', 'Nasıl'],
            rows: [
              ['RCD test butonu', 'Üretici önerisine göre (yaygın: birkaç ayda bir)', 'Butona bas, attığını gör, geri kaldır'],
              ['Gözle kontrol', 'Yılda bir', 'Kararma, erime, koku, toz, nem izi, gevşek kapak, eksik kör kapak'],
              ['Termal kamera taraması', 'İş yerlerinde yılda bir ya da daha sık; konutta şüphede', 'Yük altındayken, kapak açık, benzer bağlantılar karşılaştırılır'],
              ['Sıkma kontrolü', 'Termal taramada sıcak nokta görülünce; büyük panolarda planlı', '**Enerji kesilip** tork tornavidayla'],
              ['Yalıtım ölçümü', 'Periyodik muayenede ya da arıza şüphesinde', 'Enerjisiz, elektronik ayrılmış'],
              ['Faz akımı ölçümü', 'Yük değiştiğinde (yeni cihaz, klima)', 'Pens ampermetre, yoğun saatte'],
            ],
          },
        },
        { h: 'Termal kamera ile tarama' },
        {
          list: [
            'Tarama **yük altındayken** yapılır; boş bir panoda gevşek bağlantı ısınmaz. Mümkünse yoğun saatte ya da büyük yükleri çalıştırarak tara.',
            'Benzer bağlantıları karşılaştır: aynı akımı taşıyan iki MCB’den birinin klemensi diğerinden belirgin sıcaksa o bağlantıya bak.',
            'Parlak bakır ve metal yüzeyler kamerayı yanıltır (yansıma ve düşük yayınım); plastik gövde, yalıtım ve etiket üzerinden okuma daha güvenilirdir.',
            'Bulduğun sıcak noktayı fotoğrafla ve rapora yaz; düzelttikten sonra yeniden tara ve farkı kaydet.',
          ],
        },
        { box: 'mistake', title: 'Enerji altında "bir tur sıkmak"', text: 'Gevşek bağlantıyı enerji altındayken tornavidayla sıkmaya çalışmak, ark ve çarpılma riski taşır; ayrıca ısınmış ve oksitlenmiş bir bağlantıyı yalnız sıkmak çoğu zaman yetmez. Enerjiyi kes, iletkeni çıkar, kararmış ucu kes ve yeniden soy, klemens hasarlıysa cihazı değiştir, sonra doğru torkla sık.' },
        { box: 'life', text: 'Eski apartmanlarda en sık görülen pano arızası, yıllardır sıkılmamış ana şalter ve nötr bağlantılarıdır. Kışın elektrikli ısıtıcıların yükü bindiğinde bağlantı ısınır, kararır ve sonunda nötr kopar. Nötr kopması, prizlerde gerilimin dengesizleşmesi ve cihazların yanması demektir (bkz. **Arıza bulma ve onarım**).' },
      ],
    },
    {
      id: 'ozet',
      title: 'Özet ve kendini sına',
      blocks: [
        {
          recap: [
            'Pano modülle ölçülür (1 modül ≈ 17,5 mm); bugünkü ihtiyacın üstünde, %20–30 yedekli kutu seç. Alçak gerilim panoları TS EN 61439 serisine göre yapılır.',
            'Yer: girişe yakın, kuru, erişilebilir; orta noktası yaklaşık 150–160 cm. Kapı arkası, ıslak hacim, gaz tesisatı yakını olmaz.',
            'Yerleşim sırası: ana şalter → parafudr → RCD grupları → linye sigortaları. En az iki RCD grubu kullan.',
            'Her RCD grubunun kendi N barası vardır; bir linyenin nötrü başka grubun barasına bağlanırsa iki RCD de atar.',
            'Çok telli iletkene yüksük, bara cıvatasına pabuç; uç kalaylanmaz. Tork her zaman üretici değeriyle, tork tornavidayla.',
            'Gevşek bağlantıda ısı P = I² · R ile artar; sigorta bunu görmez. Termal kamera ve doğru tork önler.',
            'Üç fazda linyeleri büyükten küçüğe en az yüklü faza dağıt; dengeleme nötr akımını ve en yüklü fazın akımını düşürür.',
            'Ana sigorta talep gücüne göre seçilir: konutta yaygın kabul ilk 8 kW %60, aşan kısım %40; güncel yönetmeliği kontrol et.',
            'Sayaç ve sayaç öncesi dağıtım şirketinindir; mühüre ve sayaç öncesine müdahale edilmez.',
          ],
        },
        {
          check: [
            { q: 'Tek fazlı bir daire panosunda ana şalterin neden 2 kutuplu olması tercih edilir?', a: 'Ana şalter açıldığında nötr de ayrılır; bakımda nötr üzerinden gelebilecek gerilime (ör. karışık nötr ya da komşu tesisattan) karşı güvenlik sağlar.' },
            { q: 'Bir lamba yakılınca, lambanın bağlı olmadığı gruptaki RCD de atıyor. İlk aklına gelen nedir?', a: 'Karışık nötr: lambanın nötrü başka RCD grubunun N barasına ya da o grubun bir linyesinin nötrüne bağlanmış.' },
            { q: 'Çok telli bir iletkeni MCB klemensine yüksüksüz bağlarsan ne olur?', a: 'Teller vida altında dağılır, bazıları dışarıda kalır; temas yüzeyi azalır ve bağlantı zamanla gevşeyip ısınır.' },
            { q: `32 A taşıyan bir bağlantının temas direnci 50 mΩ ise ne kadar ısı açığa çıkar?`, a: `P = 32² × 0,05 = ${fmt(32 * 32 * 0.05, 1)} W. Küçük bir klemens için çok yüksek bir değer; plastik erir, yangın riski oluşur.` },
            { q: 'Kurulu gücü 12 kW olan bir dairenin talep gücü, %60/%40 kabulüyle kaçtır?', a: `0,6 × 8 + 0,4 × 4 = ${fmt(ez(12), 1)} kW.` },
            { q: 'Taraklı barayı kestikten sonra ne yapmalısın?', a: 'Kesik ucuna uç kapağı takmalı, çıplak bakır bırakmamalısın; kullanılmayan dişleri de dişli kapakla kapatmalısın.' },
            { q: 'Termal kamera taramasını neden yük altında yaparsın?', a: 'Gevşek bağlantı ancak akım geçerken ısınır (P = I² · R); yük yokken her bağlantı soğuk görünür.' },
            { q: 'Sayaç panosunda yanık kokusu aldın. Ne yaparsın?', a: 'Dokunmaz, mühürlü kısma müdahale etmezsin; dağıtım şirketinin arıza hattına haber verir, gerekirse çevreyi güvenli hâle getirip daire ana şalterini kapatırsın.' },
          ],
        },
      ],
    },
  ],
};
