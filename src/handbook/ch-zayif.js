// Elektrikçinin El Kitabı — Zayıf akım tesisatı
import { svg, wire, dot, text, small, arrow, box, contactNC } from './draw.js';

const fmt = (v, d = 1) => v.toFixed(d).replace('.', ',');

// ---------------------------------------------------------------- hesaplar
// Karasal TV dağıtım bütçesi
const ter = { ant: 60, amp: 20, split: 8, len: 25, lossPerM: 0.15, conn: 1, outlet: 1.5 };
ter.cable = ter.len * ter.lossPerM;
ter.out = ter.ant + ter.amp - ter.split - ter.cable - ter.conn - ter.outlet;
// Uydu dağıtım bütçesi (2150 MHz)
const sat = { lnb: 75, len1: 15, len2: 35, lossPerM: 0.25, ms: 0, outlet: 2, conn: 1 };
sat.cable1 = sat.len1 * sat.lossPerM;
sat.cable2 = sat.len2 * sat.lossPerM;
sat.out = sat.lnb - sat.cable1 - sat.ms - sat.cable2 - sat.outlet - sat.conn;
const satMaxLen = (sat.lnb - sat.cable1 - sat.outlet - sat.conn - 50) / sat.lossPerM; // 50 dBµV alt hedefe göre

// dB ↔ oran
const ratio = (db) => 10 ** (-db / 10);

// Kamera kaydı depolama
const cam = { n: 4, mbps: 4, days: 30 };
cam.perCamTB = (cam.mbps * 1e6 / 8) * 86400 * cam.days / 1e12;
cam.totalTB = cam.perCamTB * cam.n;

// PoE bütçesi
const poe = { n: 8, w: 7.5, budget: 90 };
poe.total = poe.n * poe.w;
poe.pct = (poe.total / poe.budget) * 100;
poe.reserve = poe.n * 15.4; // sınıfa göre ayıran switch: 802.3af portuna 15,4 W

// Çok düşük gerilimli hatlarda düşüm (kapı otomatiği, dedektör, kamera beslemesi)
const RHO20 = 0.0178;
const lvDrop = (L, I, sec) => (2 * L * I * RHO20) / sec;
const lock = { U: 12, I: 1, L: 35, s1: 0.5, s2: 1.5 };
lock.d1 = lvDrop(lock.L, lock.I, lock.s1);
lock.d2 = lvDrop(lock.L, lock.I, lock.s2);

// Alarm EOL (çift direnç)
const R_EOL = 4.7;
const R_AL = 4.7;

// ---------------------------------------------------------------- şekiller
function figSeparation() {
  let s = text(125, 16, 'Paralel gidiş') + text(375, 16, 'Kesişme');
  s += `<rect class="sk-s" x="20" y="44" width="210" height="22" rx="11"/>` + wire('L', [[30, 51], [220, 51]]) + wire('N', [[30, 55], [220, 55]]) + wire('PE', [[30, 59], [220, 59]]);
  s += small(125, 38, 'güç borusu (230 V)');
  s += `<rect class="sk-s" x="20" y="134" width="210" height="22" rx="11"/>` + wire('any', [[30, 142], [220, 142]]) + wire('any', [[30, 148], [220, 148]]);
  s += small(125, 172, 'zayıf akım borusu (data, TV, alarm)');
  s += arrow(125, 96, 125, 69) + arrow(125, 104, 125, 131) + small(132, 103, 'ayrı boru + aralık', 'start');
  s += wire('L', [[270, 100], [480, 100]]) + wire('N', [[270, 105], [480, 105]]);
  s += wire('any', [[372, 30], [372, 180]]) + wire('any', [[378, 30], [378, 180]]);
  s += `<path class="sk-s" d="M384 88 H396 V76"/>` + small(400, 72, '90°', 'start');
  s += small(430, 122, 'güç', 'start') + small(384, 172, 'data', 'start');
  s += small(375, 198, 'kesişmeyi dik açıyla, kısa tut');
  s += small(125, 198, 'paralel gidişi mümkün olduğunca kısa tut');
  return svg(s, 500, 210);
}

function figStar() {
  let s = `<rect class="sk-s" x="16" y="30" width="44" height="180" rx="4"/>` + small(38, 24, 'kolon');
  s += small(38, 224, 'bina girişi');
  [60, 120, 180].forEach((y, i) => {
    s += wire('any', [[60, y], [92, y]]) + box(92, y - 14, 70, 28) + small(127, y + 3, `Daire ${3 - i}`);
  });
  s += `<rect class="hb-fill" x="210" y="88" width="94" height="64" rx="5"/>` + box(210, 88, 94, 64);
  s += small(257, 104, 'medya kutusu') + small(257, 118, 'ONT / modem') + small(257, 132, 'anahtar (switch)') + small(257, 146, 'TV dağıtıcı');
  s += `<path class="sk-s hb-dash" d="M162 120 H210"/>`;
  const outs = [
    [40, 'Salon RJ45 ×2'],
    [80, 'Salon TV (koaks)'],
    [120, 'Yatak odası RJ45'],
    [160, 'Çalışma RJ45 ×2'],
    [200, 'Erişim noktası, PoE'],
  ];
  outs.forEach(([y, l], i) => {
    s += wire('any', [[304, 98 + i * 11], [370, y]]) + `<rect class="sk-s" x="370" y="${y - 8}" width="16" height="16" rx="2"/>` + small(392, y + 3, l, 'start');
  });
  s += small(257, 180, 'her prize ayrı kablo') + small(257, 192, '(yıldız topoloji)');
  return svg(s, 510, 232);
}

function figRJ45() {
  const A = ['B-Ye', 'Ye', 'B-Tu', 'Ma', 'B-Ma', 'Tu', 'B-Kh', 'Kh'];
  const B = ['B-Tu', 'Tu', 'B-Ye', 'Ma', 'B-Ma', 'Ye', 'B-Kh', 'Kh'];
  const sig = ['TX+', 'TX−', 'RX+', '', '', 'RX−', '', ''];
  let s = `<rect class="sk-s" x="96" y="20" width="388" height="60" rx="6"/>` + small(290, 14, 'fiş, kontaklar üstte, klips arkada; soldan sağa pin 1 → 8');
  s += `<rect class="sk-s hb-dash" x="240" y="80" width="100" height="16" rx="3"/>` + small(290, 92, 'klips (arka)');
  let lines = '';
  for (let i = 0; i < 8; i++) {
    const x = 120 + i * 48;
    s += `<rect class="hb-term" x="${x - 6}" y="28" width="12" height="26" rx="1.5"/>` + text(x, 70, String(i + 1));
    lines += small(x, 120, A[i]) + small(x, 140, B[i]) + small(x, 160, sig[i] || '–');
  }
  s += lines;
  s += small(16, 120, 'T568A', 'start') + small(16, 140, 'T568B', 'start') + small(16, 160, '10/100 sinyal', 'start');
  s += `<path class="sk-s hb-dash" d="M16 106 H484 M16 128 H484 M16 148 H484"/>`;
  s += small(250, 184, 'B: beyaz, Tu: turuncu, Ye: yeşil, Ma: mavi, Kh: kahverengi');
  s += small(250, 198, 'Çiftler: 1–2, 3–6, 4–5, 7–8 (3–6 çifti ortadaki 4–5\'i kucaklar)');
  return svg(s, 500, 208);
}

function figAlarm() {
  let s = `<rect class="sk-s" x="16" y="30" width="80" height="170" rx="5"/>` + text(56, 24, 'Alarm paneli');
  s += small(90, 54, 'Z1', 'end') + small(90, 194, 'COM', 'end');
  s += `<rect class="hb-term" x="92" y="46" width="8" height="8" rx="1.5"/><rect class="hb-term" x="92" y="186" width="8" height="8" rx="1.5"/>`;
  s += wire('any', [[100, 50], [170, 50]]) + contactNC(170, 50) + small(190, 64, 'kapı', 'start') + small(190, 76, 'manyetik (NC)', 'start');
  s += wire('any', [[170, 90], [170, 100], [290, 100]]) + contactNC(290, 100) + small(310, 114, 'pencere', 'start') + small(310, 126, 'manyetik (NC)', 'start');
  s += wire('any', [[290, 140], [290, 146], [410, 146], [410, 152]]);
  s += `<rect class="sk-s" x="402" y="152" width="16" height="28"/>` + small(426, 164, 'EOL', 'start') + small(426, 176, `${fmt(R_EOL, 1)} kΩ`, 'start');
  s += wire('any', [[410, 180], [410, 190], [100, 190]]);
  s += small(410, 140, 'son cihazda', 'middle');
  s += small(250, 214, `Normal: döngü ≈ ${fmt(R_EOL, 1)} kΩ · kontak açık / kablo kesik: ∞ → alarm · kısa devre: 0 → sabotaj`);
  return svg(s, 500, 224);
}

function figSat() {
  let s = `<path class="sk-s" d="M24 70 A60 60 0 0 0 84 130"/><path class="sk-s" d="M54 100 L110 54"/>` + `<rect class="sk-s" x="108" y="38" width="30" height="22" rx="3"/>` + small(123, 32, 'LNB (quattro)');
  s += small(46, 150, 'çanak');
  const ys = [76, 90, 104, 118];
  const pol = ['V/düşük', 'H/düşük', 'V/yüksek', 'H/yüksek'];
  ys.forEach((y, i) => {
    s += wire('any', [[133 - i * 5, 60], [133 - i * 5, y], [220, y]]) + small(178, y - 4, pol[i]);
  });
  s += `<path class="sk-s" d="M170 160 V180 M158 160 L170 170 L182 160"/>` + small(160, 196, 'karasal anten');
  s += wire('any', [[170, 180], [170, 134], [220, 134]]) + small(196, 146, 'karasal', 'middle');
  s += `<rect class="hb-fill" x="220" y="66" width="100" height="80" rx="5"/>` + box(220, 66, 100, 80) + small(270, 100, 'multiswitch') + small(270, 114, '5 giriş / 8 çıkış');
  for (let i = 0; i < 8; i++) {
    const y = 30 + i * 22;
    s += wire('any', [[320, 71 + i * 10], [380, y]]) + `<rect class="sk-s" x="380" y="${y - 7}" width="14" height="14" rx="2"/>` + small(400, y + 3, `uydu prizi ${i + 1}`, 'start');
  }
  s += small(260, 214, 'Her alıcıya ayrı kablo; alıcı hangi bandı isterse multiswitch onu bağlar.');
  return svg(s, 500, 222);
}

// Medya kutusu iç yerleşimi
function figMediaBox() {
  let s = `<rect class="sk-s" x="96" y="34" width="308" height="206" rx="6"/>` + text(250, 24, 'Medya kutusu (kapaklar açık)');
  const b = (x, y, w, h, t, sub, cls = 'hb-fill') => `<rect class="${cls}" x="${x}" y="${y}" width="${w}" height="${h}" rx="4"/><rect class="sk-s" x="${x}" y="${y}" width="${w}" height="${h}" rx="4"/>${small(x + w / 2, y + h / 2 + (sub ? -2 : 3), t)}${sub ? small(x + w / 2, y + h / 2 + 10, sub) : ''}`;
  s += b(108, 48, 84, 34, 'fiber priz') + b(208, 48, 84, 34, 'ONT / modem') + b(308, 48, 84, 34, 'TV dağıtıcı', 'multiswitch');
  s += b(108, 100, 184, 30, 'patch panel (oda numaraları)') + b(108, 140, 184, 30, 'switch (PoE)') + b(308, 100, 84, 70, 'havalandırma', 'ızgarası boş', 'hb-zone');
  s += b(108, 190, 116, 36, '2–3 topraklı priz', 'ayrı linye') + b(240, 190, 84, 36, 'küçük UPS') + b(338, 190, 54, 36, 'PE bara');
  s += wire('any', [[192, 65], [208, 65]]) + wire('any', [[250, 82], [250, 91], [200, 91], [200, 100]]) + wire('any', [[200, 130], [200, 140]]);
  s += wire('any', [[20, 60], [108, 60]]) + small(20, 52, 'dış fiber', 'start');
  s += wire('any', [[108, 115], [20, 115]]) + small(20, 107, 'odalara Cat6', 'start') + small(20, 128, 'boru ile', 'start');
  s += wire('any', [[392, 60], [484, 60]]) + small(484, 52, 'koaksiyel', 'end');
  s += wire('L', [[20, 204], [108, 204]]) + wire('N', [[20, 209], [108, 209]]) + wire('PE', [[20, 214], [108, 214]]) + small(20, 196, '230 V', 'start') + small(20, 230, 'ayrı boru', 'start');
  s += wire('PE', [[392, 208], [484, 208]]) + small(484, 200, 'ana bara', 'end');
  return svg(s, 504, 252);
}

// ---------------------------------------------------------------- bölüm
export default {
  sections: [
    // ============================================================ 1
    {
      id: 'nedir',
      title: 'Zayıf akım nedir, güç tesisatından nasıl ayrılır?',
      blocks: [
        { p: '**Zayıf akım tesisatı**, enerji taşımak için değil bilgi taşımak için döşenen tesisattır: bilgisayar ağı (data), telefon, televizyon ve uydu dağıtımı, diyafon ve görüntülü interkom, zil, yangın algılama, hırsız alarmı, kamera (CCTV), erişim kontrolü, akıllı ev ve bina otomasyonu. Gerilimler genellikle düşüktür (ör. 5–48 V DC), akımlar miliamperler ile birkaç amper arasındadır. Ama "zayıf" sözcüğü önemsiz anlamına gelmez: bir binanın internet hızı, yangında alarmın çalıp çalmaması, kapı açma sisteminin güvenilirliği bu tesisatın kalitesine bağlıdır.' },
        { p: 'Zayıf akım tesisatı güç tesisatından **fiziksel olarak ayrı** döşenir. Bunun üç nedeni vardır: **(1) Parazit:** güç kablolarındaki 50 Hz akım ve özellikle anahtarlama yapan yüklerin (LED sürücü, evirici, motor sürücüsü) yüksek frekanslı gürültüsü, yanından paralel geçen data ve koaksiyel kablolara indüklenir; ağ hızı düşer, görüntüde karlanma olur. **(2) Güvenlik:** bir arızada 230 V\'un zayıf akım tesisatına geçmesi, düşük gerilim için tasarlanmış cihazları ve bu cihazlara dokunan kişiyi tehlikeye atar. **(3) Bakım:** ayrı borudaki kablo, güç tesisatına dokunmadan değiştirilebilir.' },
        { fig: figSeparation(), caption: 'Güç ve zayıf akım kabloları ayrı borulardan gider; paralel gidişte aralık bırakılır, kesişmeler dik açıyla yapılır.' },
        { h: 'Ayırma kuralları' },
        { list: [
          '**Ayrı boru, ayrı buat, ayrı kanal bölmesi.** Data kablosunu güç kablosuyla aynı boruya koyma. Kablo kanalında bölmeli kanal kullan.',
          '**Paralel gidişte aralık.** Gereken aralık, kablonun ekranlı olup olmamasına, güç kablosunun yüküne ve aradaki ayırıcıya (metal bölme) göre değişir; TS EN 50174-2 bu değerleri tablo olarak verir. Sahada yaygın pratik, ayrı borularla en az birkaç on santimetre (ör. 20–30 cm) aralık bırakmak ve uzun paralel gidişlerden kaçınmaktır.',
          '**Kesişme dik açıyla.** Güç ve data hatları kesişmek zorundaysa 90° ile ve kısa mesafede kesişsin.',
          '**Ortak priz kutusu.** Data ve güç prizi yan yana konacaksa çift bölmeli kutu ya da ayrı kutular kullan; aynı kutuda kablolar birbirine değmesin.',
          '**Pano ve trafo yakınlığı.** Floresan balast, dimmer, motor, frekans çevirici ve büyük trafoların yanından data kablosu geçirme.',
        ] },
        { box: 'mistake', title: 'Aynı boruya "bir kablo daha"', text: 'Sıva altı borular dolunca data kablosunu güç borusuna sıkıştırmak sık yapılır. Sonuç: gigabit yerine 100 Mbit/s bağlantı, akşamları çamaşır makinesi çalışınca kopan internet, görüntüde çizgiler. Projeyi hazırlarken her odaya ayrı zayıf akım borusu planla (bkz. **Konut iç tesisatı: projeden teslime**).' },
        { box: 'note', title: 'Yönetmelik ve proje', text: 'Zayıf akım tesisatı da projelendirilir; yeni binalarda zayıf akım projesi, iç tesisat projesinin bir parçasıdır. Hangi tesisatın zorunlu olduğunu ve yetki durumunu **Elektrik İç Tesisleri Proje Hazırlama Yönetmeliği**\'nin ve ilgili mevzuatın güncel sürümünden kontrol et. Bina içi elektronik haberleşme altyapısı için ayrıca ilgili kurum düzenlemeleri bulunur.' },
        { h: 'Konut için tipik zayıf akım planı' },
        {
          table: {
            head: ['Mahal', 'Data (RJ45)', 'TV / uydu', 'Diğer'],
            rows: [
              ['Salon', '2 (TV ünitesi arkası) + 1', '1–2 (karasal + uydu)', 'Görüntülü interkom iç ünite (girişte)'],
              ['Yatak odası', '1–2', '1', 'Hareket dedektörü (alarm varsa)'],
              ['Çalışma odası', '2–4', 'İsteğe bağlı', '—'],
              ['Mutfak', '1 (akıllı cihazlar için isteğe bağlı)', 'İsteğe bağlı', 'Duman/ısı dedektörü (sistem varsa ısı)'],
              ['Antre / koridor', 'Tavanda 1 (kablosuz erişim noktası)', '—', 'Alarm paneli, tuş takımı, medya kutusu'],
              ['Balkon / dış', 'Kamera için 1 (dış mekân kablosu)', '—', 'Dış ünite, zil butonu'],
            ],
          },
        },
        { checklist: { id: 'zayif-kaba', title: 'Sıva kapanmadan önce zayıf akım', items: [
          'Güç ve zayıf akım boruları ayrı; paralel gittikleri yerde aralık bırakıldı.',
          'Her odadan medya kutusuna en az bir zayıf akım borusu geliyor.',
          'Her boruda kılavuz tel var ve elle çekilince oynuyor.',
          'Boru dönüşleri geniş; iki kutu arasında en çok iki-üç dirsek var.',
          'Kapı girişi (fiber noktası) ile medya kutusu arasında boş boru var.',
          'Tavanda erişim noktası, dışarıda kamera ve zil için boru bırakıldı.',
          'Medya kutusuna ayrı linyeden priz ve PE hattı getirildi.',
          'Kutular ve borular numaralandı, fotoğrafı çekildi.',
        ] } },
        { box: 'tip', title: 'Fazladan boru, boş boru', text: 'Zayıf akım teknolojisi elektrik tesisatından hızlı değişir. Her odaya bir boş boru (kılavuz teliyle) bırakmak, on yıl sonra fiber ya da yeni bir kablo çekmek gerektiğinde duvarı kırmaktan kurtarır.' },
      ],
    },
    // ============================================================ 2
    {
      id: 'data',
      title: 'Data kablolama: Cat6, RJ45, patch panel ve test',
      blocks: [
        { p: 'Bilgisayar ağları bükümlü çift (twisted pair) kablo ile kurulur: dört çift, toplam sekiz iletken. Her çiftin kendi içinde bükülmesi, dışarıdan gelen parazitin iki iletkene eşit etki etmesini ve alıcının bu ortak gürültüyü yok saymasını sağlar. Bu yüzden sonlandırmada **bükümü olabildiğince uca kadar korumak** performansın yarısıdır.' },
        {
          table: {
            head: ['Kategori', 'Bant genişliği', 'Tipik hız', 'Mesafe', 'Not'],
            rows: [
              ['Cat5e', '100 MHz', '1 Gbit/s', '100 m (90 + 10)', 'Eski ama hâlâ yaygın; yeni işte önerilmez'],
              ['Cat6', '250 MHz', '1 Gbit/s; 10 Gbit/s kısa mesafede (yaklaşık 37–55 m)', '100 m (90 + 10)', 'Konut ve küçük ofis için yaygın seçim'],
              ['Cat6A', '500 MHz', '10 Gbit/s', '100 m (90 + 10)', 'Daha kalın; genellikle ekranlı (F/UTP, U/FTP); PoE için daha iyi ısı dağılımı'],
              ['Cat7 / Cat7A (ISO sınıf F/FA)', '600 / 1000 MHz', '10 Gbit/s', '100 m', 'RJ45 dışı konnektörlerle tam performans; sahada az kullanılır'],
            ],
          },
        },
        { p: '"90 + 10" kuralı: bir kanalın toplam uzunluğu 100 m\'yi geçmemeli; bunun en çok **90 m\'si sabit tesisat** (patch panelden duvar prizine kadar, tek parça "kalıcı bağlantı"), kalan **10 m patch kablolardır** (kabinette ve masada). Ara ek yapılmaz: bir data kablosu bir uçtan öbür uca tek parça gider.' },
        { h: 'T568A ve T568B renk sıralaması' },
        { p: 'Sekiz iletkenin konnektöre hangi sırayla dizileceği iki standartla tanımlanır: **T568A** ve **T568B**. Elektriksel olarak ikisi de aynı performansı verir; fark, turuncu ve yeşil çiftlerin yer değiştirmesidir. Önemli olan **tesisatın her iki ucunda aynı standardı kullanmaktır**. Türkiye\'de sahada çoğunlukla T568B kullanılır; ama yapının mevcut düzenine uy ve projeye yaz.' },
        { fig: figRJ45(), caption: 'RJ45 fişte pin sırası ve iki standarda göre renkler. 10/100 Mbit/s yalnız 1-2 ve 3-6 çiftlerini kullanır; gigabit ve PoE dört çiftin hepsini kullanır.' },
        {
          table: {
            head: ['Pin', 'T568A', 'T568B', 'Çift (T568B)'],
            rows: [
              ['1', 'Beyaz-yeşil', 'Beyaz-turuncu', '2'],
              ['2', 'Yeşil', 'Turuncu', '2'],
              ['3', 'Beyaz-turuncu', 'Beyaz-yeşil', '3'],
              ['4', 'Mavi', 'Mavi', '1'],
              ['5', 'Beyaz-mavi', 'Beyaz-mavi', '1'],
              ['6', 'Turuncu', 'Yeşil', '3'],
              ['7', 'Beyaz-kahverengi', 'Beyaz-kahverengi', '4'],
              ['8', 'Kahverengi', 'Kahverengi', '4'],
            ],
          },
        },
        { box: 'note', title: 'Düz ve çapraz kablo', text: 'İki ucu aynı standartta (B–B) olan kablo **düz** kablodur ve bugün her yerde kullanılır. Bir ucu A, öbür ucu B olan kablo **çapraz** (crossover) kablodur; eskiden iki bilgisayarı doğrudan bağlamak için gerekirdi. Günümüz cihazları çoğunlukla bunu kendileri algılar (Auto-MDI/MDIX). Sabit tesisatta çapraz bağlantı yapma.' },
        { h: 'RJ45 sonlandırma: keystone (priz) tarafı' },
        { steps: [
          'Kabloyu priz kutusunda 20–30 cm pay bırakarak kes. Pay, ileride yeniden sonlandırmaya yetecek kadar olsun ama kutuya sığsın; kabloyu keskin katlama (en küçük bükülme yarıçapı genellikle kablo çapının 4 katı civarıdır).',
          'Dış kılıfı yaklaşık 3–4 cm soy. Kablo soyucunun bıçağını iletken yalıtımlarını çizmeyecek şekilde ayarla. Cat6\'da ortadaki plastik ayırıcıyı (haç) dipten kes.',
          'Çiftleri keystone üzerindeki renk etiketine göre (A ya da B) yerleştir. **Bükümü klemensten en fazla yaklaşık 13 mm (½ inç) önce aç**; çiftlerin bükümlü kısmı klemens dişine kadar gitsin.',
          'İletkenleri IDC (yalıtım delen) klemenslere bastırma aletiyle (punch-down) ya da aletsiz keystone\'un kapağını kapatarak oturt. Fazla uçları kes.',
          'Ekranlı kabloda ekranı (folyo ve drenaj teli) keystone\'un metal gövdesine tüm çevre boyunca bağla; ekranı yarım bırakmak hiç bağlamamaktan kötü olabilir.',
          'Keystone\'u priz çerçevesine tak, etiketle (ör. "A-12": kabinet A, port 12). Aynı numarayı patch panelde de kullan.',
        ] },
        { h: 'Patch panel ve kabinet' },
        { p: 'Tüm data kabloları bir merkezde toplanır: konutta medya kutusu ya da küçük duvar tipi kabinet, ofiste 19" rack kabinet. Kablolar kabinette **patch panele** sonlandırılır (aynı IDC mantığı, arkadan); panelin önündeki portlar kısa patch kablolarla ağ anahtarına (switch) bağlanır. Böylece sabit kablolar bir kez sonlandırılır ve hiç oynamaz; değişiklikler patch kablolarla yapılır.' },
        { list: [
          'Kabinette güç prizi (topraklı, ayrı sigortalı ve tercihen RCD\'li hat), havalandırma ve kablo düzenleyici (organizer) olsun.',
          'Modem/ONT, switch, kayıt cihazı (NVR), alarm paneli ve UPS aynı yerde toplanırsa bakım kolaylaşır; ama ısıya dikkat et.',
          'Kabinetin ve patch panelin metal gövdesini topraklama barasına bağla (ekranlı sistemde zorunlu).',
          'Patch kabloları renk koduyla ayırabilirsin (ör. kamera, bilgisayar, erişim noktası).',
        ] },
        { h: 'Test: wiremap hataları' },
        { p: 'Her kablo sonlandırıldıktan sonra test edilir. Basit **kablo test cihazı** (ana ve uzak birim) her pinin karşı uçtaki doğru pine gidip gitmediğini (wiremap) gösterir. Profesyonel **sertifikasyon test cihazı** ayrıca uzunluk, zayıflama, karışma (NEXT) gibi parametreleri ölçer ve kategori uygunluğunu belgeler.' },
        {
          table: {
            head: ['Wiremap hatası', 'Ne olmuş', 'Belirti'],
            rows: [
              ['Açık devre (open)', 'Bir iletken klemense oturmamış ya da kopuk', 'Bağlantı yok ya da 100 Mbit/s\'e düşüyor'],
              ['Kısa devre (short)', 'İki iletken birbirine değiyor', 'Bağlantı yok'],
              ['Ters çift (reversed)', 'Bir çiftin iki iletkeni yer değiştirmiş (1↔2)', 'Çoğu zaman bağlantı yok'],
              ['Çapraz çift (crossed)', 'Bir uç A, öbür uç B standardında', 'Eski cihazlarda sorun; sabit tesisatta hata'],
              ['Bölünmüş çift (split pair)', 'Pin sırası doğru ama renkler farklı çiftlerden alınmış (ör. 3 ve 6 aynı çiftte değil)', 'Basit test cihazı "doğru" gösterir; karışma testinde (NEXT) kalır; hız düşer, hata artar'],
            ],
          },
        },
        { box: 'mistake', title: 'Bölünmüş çift', text: 'Renk sırasını ezberlemeyip "1-2-3-4-5-6-7-8 sırayla renkleri dizelim" demek bölünmüş çift üretir: süreklilik testi geçer, ama 3 ve 6 aynı bükümlü çiftte olmadığı için gürültü bastırması çalışmaz. Belirti: kısa kabloda çalışıp uzun kabloda kopan bağlantı. Mutlaka T568A ya da T568B sırasına uy.' },
        { h: 'PoE: kablodan güç' },
        { p: 'Power over Ethernet (PoE), data kablosunun çiftleri üzerinden cihazlara DC güç verir: IP kamera, kablosuz erişim noktası, IP telefon, görüntülü interkom. Böylece cihazın yanına priz gerekmez. Gücü PoE destekli switch ya da enjektör verir; gerilim yaklaşık 44–57 V DC aralığındadır.' },
        {
          table: {
            head: ['Standart', 'Kaynakta güç (PSE)', 'Cihazda kullanılabilir (PD)', 'Kullanılan çift'],
            rows: [
              ['IEEE 802.3af (PoE)', '15,4 W', '≈ 12,95 W', '2 çift'],
              ['IEEE 802.3at (PoE+)', '30 W', '≈ 25,5 W', '2 çift'],
              ['IEEE 802.3bt Tip 3', '60 W', '≈ 51 W', '4 çift'],
              ['IEEE 802.3bt Tip 4', '90 W', '≈ 71 W', '4 çift'],
            ],
          },
        },
        {
          example: {
            title: 'PoE switch güç bütçesi',
            q: `${poe.n} adet IP kamera her biri en çok ${fmt(poe.w, 1)} W (gece kızılötesi açıkken) çekiyor. PoE switch\'in toplam PoE bütçesi ${poe.budget} W. Yeterli mi?`,
            given: [`n = ${poe.n}`, `P(kamera) = ${fmt(poe.w, 1)} W`, `Bütçe = ${poe.budget} W`],
            steps: [
              `Toplam = ${poe.n} · ${fmt(poe.w, 1)} = ${fmt(poe.total, 0)} W.`,
              `Bütçenin %${fmt(poe.pct, 0)}\'i kullanılıyor. Kablo kayıpları ve sonradan eklenecek bir cihaz için genellikle %20–25 pay bırakılır.`,
              'Port başına sınır: her kamera 802.3af sınırı (≈12,95 W) altında; standart PoE portu yeterli.',
              `Tuzak: bazı switch\'ler gerçek tüketime değil cihazın **sınıfına** göre güç ayırır. Sınıfı bildirilmeyen bir kameraya 15,4 W ayıran switch ${poe.n} port için ${fmt(poe.reserve, 0)} W ister ve ${poe.budget} W\'lık bütçede son kameraları açmaz. Kılavuzdaki "güç ayırma" ayarına bak.`,
            ],
            result: `${fmt(poe.total, 0)} W / ${poe.budget} W: yeterli, %${fmt(100 - poe.pct, 0)} pay var. Kamera eklenecekse ya da switch sınıfa göre ayırıyorsa daha büyük bütçeli switch seç.`,
          },
        },
        { box: 'warn', title: 'Ucuz kablo ve PoE', text: 'Bakır kaplı alüminyum (CCA) iletkenli "Cat6" kablolar ucuzdur ama direnci yüksektir; PoE akımıyla ısınır, gerilim düşer, kamera gece kızılötesi açılınca yeniden başlar. Data tesisatında **tam bakır** iletkenli kablo kullan.' },
      ],
    },
    // ============================================================ 3
    {
      id: 'fiber',
      title: 'Fiber optik ve bina girişi',
      blocks: [
        { p: 'Fiber optik kablo bilgiyi ışıkla taşır; elektromanyetik parazitten etkilenmez, çok uzun mesafede çok yüksek hız verir. Konutlara fiber genellikle **FTTH** (eve kadar fiber) olarak gelir: operatörün hattı binanın girişindeki dağıtım kutusuna, oradan kolondan geçerek dairedeki **fiber sonlandırma kutusuna** (duvar tipi optik priz) ulaşır; bu kutudan kısa bir patch kabloyla **ONT** (optik ağ terminali) ya da fiber modeme bağlanılır.' },
        {
          table: {
            head: ['Tür', 'Çekirdek / kılıf', 'Kılıf rengi (yaygın)', 'Kullanım'],
            rows: [
              ['Tek mod (SM, OS2)', '9/125 µm', 'Sarı', 'Operatör hatları, FTTH, uzun mesafe'],
              ['Çok mod OM3', '50/125 µm', 'Turkuaz (aqua)', 'Bina içi, veri merkezi, kısa mesafe 10 Gbit/s'],
              ['Çok mod OM4', '50/125 µm', 'Turkuaz ya da mor', 'OM3\'ten daha uzun mesafe'],
              ['Çok mod OM1/OM2 (eski)', '62,5/125 ve 50/125 µm', 'Turuncu', 'Eski tesisler'],
            ],
          },
        },
        {
          table: {
            head: ['Konnektör', 'Görünüm', 'Not'],
            rows: [
              ['SC/APC', 'Kare gövde, yeşil', 'Açılı (8°) cilalı uç; FTTH\'ta en yaygın. Yeşil yalnız yeşille eşleşir'],
              ['SC/UPC', 'Kare gövde, mavi', 'Düz cilalı uç; APC ile karıştırılırsa kayıp ve hasar'],
              ['LC', 'Küçük, mandallı; çoğunlukla çift (duplex)', 'Switch ve SFP modüllerinde yaygın'],
              ['FC, ST', 'Vidalı / bayonet', 'Eski ya da özel uygulamalar'],
            ],
          },
        },
        { h: 'Sahada fiber ile çalışırken' },
        { list: [
          '**Bükülme yarıçapı:** fiber kabloyu keskin katlama; kayıp artar ya da fiber kırılır. Konut tipi fiberler bükülmeye dayanıklı olsa da kutu içinde geniş halka yap.',
          '**Konnektör temizliği:** fiber ucundaki toz, kaybın bir numaralı nedenidir. Kapağı kullanana kadar çıkarma; takmadan önce uygun temizleyiciyle temizle.',
          '**APC ile UPC karıştırma:** yeşil ve mavi konnektörler fiziksel olarak takılabilir ama uçlar zarar görür. Renge bak.',
          '**Gözünü koru:** aktif bir fiberin ucuna asla bakma; kızılötesi lazer görünmez ama gözü yakar.',
          '**Sonlandırma ve ek:** fiber ek (füzyon) ve konnektör takma özel alet ve eğitim ister; konutta bu iş genellikle operatörün ya da yetkili firmanın ekibine aittir. Senin işin boruyu, kutuyu ve ONT/modem yerini doğru hazırlamaktır.',
        ] },
        { h: 'Modem/ONT yeri' },
        { p: 'Modem ya da ONT\'yi evin **ortasına yakın**, medya kutusunun içine ya da yanına koy; her odaya giden data kabloları ve TV hatları da buradan çıksın. Modem dış kapı yanındaki bir dolabın içinde kalırsa kablosuz kapsama kötü olur; bu yüzden ayrı kablolu erişim noktaları (tavanda, PoE ile) planla. Medya kutusunda topraklı ve sigortalı bir priz bulunsun; mümkünse küçük bir UPS ile elektrik kesintisinde internet ve interkom çalışmaya devam etsin.' },
        { h: 'Medya kutusunu kurmak' },
        { fig: figMediaBox(), caption: 'Medya kutusu yerleşimi: 230 V kendi borusundan, kutunun altındaki prize girer; bilgi kabloları üst bölgede ve ayrı borularda kalır. Isı üreten cihazların üstü boş kalır, metal gövdeler PE barasına bağlanır.' },
        { steps: [
          'Yerini seç: antre ya da koridor, dış duvar ve banyo duvarı değil, kapağı eşya arkasında kalmayacak yükseklikte.',
          'Boyutu cihazlara göre belirle: modem + switch + patch panel + adaptörler. Sığ ve kapalı kutu modemi pişirir; havalandırmalı kapak seç, Wi-Fi yayacak modemi metal kutunun **içine** koyma.',
          'Panodan ayrı bir priz linyesi getir (RCD\'li). Kutuya en az iki, tercihen üç topraklı priz koy; çoklayıcıya mecbur kalma.',
          'Kabloları kutuya sokmadan önce iki ucuna aynı numarayı yapıştır; her kabloda 40–50 cm pay bırak.',
          'Önce patch panel ya da keystone sonlandırması, sonra test, en son aktif cihazlar.',
          'Oda numara listesini kapağın iç yüzüne yapıştır: "1 Salon TV, 2 Salon masa, 3 Yatak…".',
          'Kutunun metal gövdesini, patch paneli ve koaksiyel topraklama bloğunu PE barasına bağla.',
        ] },
        { box: 'tip', title: 'Fiber kutusu ile medya kutusu arasında boru', text: 'Operatör fiberi genellikle kapı girişine yakın bir noktaya getirir. Bu noktadan medya kutusuna en az bir boş boru (ör. 20–25 mm, kılavuz telli) bırak; fiber patch kablo ya da ikinci bir data hattı sonradan kolayca çekilir.' },
      ],
    },
    // ============================================================ 4
    {
      id: 'tv-uydu',
      title: 'TV ve uydu dağıtımı',
      blocks: [
        { p: 'Televizyon ve uydu sinyali **75 Ω koaksiyel kabloyla** dağıtılır. Koaksiyel kablonun ortasında bakır iç iletken, çevresinde dielektrik yalıtkan, onun üzerinde folyo ve örgü ekran, en dışta kılıf vardır. Sinyal iç iletken ile ekran arasında taşınır; ekran hem dönüş yolu hem de dışarıdan gelen paraziti engelleyen kalkandır. Kablo seçerken frekans arttıkça kaybın arttığını unutma: uydu ara frekansı (950–2150 MHz) karasal yayından (yaklaşık 470–790 MHz) çok daha fazla kayba uğrar.' },
        { h: 'F konnektör takma' },
        { steps: [
          'Kılıfı yaklaşık 8–10 mm soy; örgüyü geriye kıvır, folyoyu yerinde bırak.',
          'Dielektriği iç iletkenden yaklaşık 7–8 mm soy; iç iletkeni çizme ya da çentikleme.',
          'Örgü tellerinin hiçbirinin iç iletkene değmediğinden emin ol: tek bir tel kısa devre yapar ve LNB beslemesini keser.',
          'Konnektörü (tercihen sıkma/kompresyon tipi) kabloya oturt ve aletiyle sık. Vidalı (çevirmeli) konnektörler zamanla gevşer ve su alır.',
          'İç iletken konnektörden 1–2 mm taşsın; uzunsa kes.',
          'Dış mekândaki bağlantıları su geçirmez yap (kauçuk kılıf ya da self-vulkanize bant), kabloyu konnektöre aşağıdan gelecek şekilde damla döngüsüyle bağla.',
        ] },
        { h: 'Uydu dağıtımı: LNB ve multiswitch' },
        { p: 'Çanağın odağındaki **LNB**, uydudan gelen sinyali yükseltip düşük frekansa çevirir ve koaksiyel kabloya verir. Uydu yayını iki polarizasyon (dikey/yatay) ve iki bant (düşük/yüksek) olmak üzere dört parçaya ayrılır. Alıcı hangi parçayı istediğini LNB\'ye gerilimle (13/18 V) ve 22 kHz tonla bildirir. Tek kullanıcı için **single** LNB, birkaç bağımsız alıcı için **twin/quad** LNB, çok daireli binalar için **quattro LNB + multiswitch** kullanılır: quattro LNB dört parçayı dört ayrı kablodan verir, multiswitch her alıcının isteğine göre o parçayı ilgili çıkışa bağlar.' },
        { fig: figSat(), caption: 'Quattro LNB ve multiswitch ile uydu dağıtımı. Karasal anten de multiswitch\'in beşinci girişinden aynı kablolara karıştırılır; her daire/oda prizine yıldız biçiminde ayrı kablo gider.' },
        { list: [
          '**Karasal anten:** bölgedeki vericiye yönlendirilir; gerekiyorsa anten yükselteci (anten direği üzerinde ya da dağıtım noktasında) kullanılır. Bazı binalarda kablo TV ya da IPTV olduğundan karasal anten gerekmeyebilir.',
          '**Tek kablo sistemleri (Unicable/dCSS):** tek kablo üzerinden birden çok alıcıyı besleyen sistemler vardır; mevcut binalarda kablo eklemeden çözüm sağlar ama alıcı uyumu gerekir.',
          '**Uç prizi:** TV/SAT priz; sonlandırma (son priz) ya da geçiş tipi olabilir. Yıldız dağıtımda her priz son prizdir.',
          '**Topraklama:** çanak, anten direği ve multiswitch topraklanır, dağıtım kabloları eşpotansiyel bağlantıya alınır (bkz. bu bölümün son kısmı ve **Topraklama ve eşpotansiyel**).',
        ] },
        { h: 'Sinyal seviyesi ve dB hesabı' },
        { p: 'TV sinyali **dBµV** (1 µV\'a göre desibel) ile ölçülür; kayıplar ve kazançlar **dB** ile toplanır. Desibelin işi kolaylaştıran yanı şudur: çarpma ve bölme yerine toplama ve çıkarma yaparsın. 3 dB kayıp gücün yarıya düşmesi, 10 dB kayıp onda birine düşmesi demektir.' },
        { formula: 'Seviye<sub>çıkış</sub> = Seviye<sub>giriş</sub> + Σ kazanç − Σ kayıp   ·   oran = 10<sup>−dB/10</sup>', where: `Örn. ${fmt(3, 0)} dB → güç ×${fmt(ratio(3), 2)}, ${fmt(10, 0)} dB → ×${fmt(ratio(10), 2)}, ${fmt(20, 0)} dB → ×${fmt(ratio(20), 2)}.` },
        {
          table: {
            head: ['Eleman', 'Tipik kayıp / kazanç', 'Not'],
            rows: [
              ['Koaksiyel kablo, ~800 MHz', '≈ 0,15–0,2 dB/m', 'Kalite ve çapa göre değişir; üretici tablosuna bak'],
              ['Koaksiyel kablo, ~2150 MHz', '≈ 0,25–0,3 dB/m', 'Uyduda en kötü durum bu frekanstır'],
              ['2\'li bölücü (splitter)', '≈ 3,5–4 dB', 'Her çıkışa'],
              ['4\'lü bölücü', '≈ 7–8 dB', 'Her çıkışa'],
              ['F konnektör / ek', '≈ 0,3–0,5 dB', 'Kötü takılmışsa çok daha fazla'],
              ['TV/SAT priz (son priz)', '≈ 1–2 dB', 'Geçiş prizi çıkış kaybı daha yüksek'],
              ['Anten yükselteci', '+15 … +30 dB', 'Fazla kazanç da bozar (aşırı sinyal)'],
            ],
          },
        },
        {
          example: {
            title: 'Karasal TV dağıtımında seviye hesabı',
            q: `Çatıdaki antenin çıkışında ${ter.ant} dBµV ölçtün. ${ter.amp} dB\'lik bir yükselteç, ardından 4\'lü bölücü (${ter.split} dB) var. En uzak priz ${ter.len} m kabloyla (${fmt(ter.lossPerM, 2)} dB/m) bağlı; konnektörler toplam ${ter.conn} dB, priz ${fmt(ter.outlet, 1)} dB kayıp. Prizdeki seviye ne olur?`,
            given: [`Anten ${ter.ant} dBµV`, `Yükselteç +${ter.amp} dB`, `Bölücü −${ter.split} dB`, `Kablo ${ter.len} m × ${fmt(ter.lossPerM, 2)} dB/m`],
            steps: [
              `Kablo kaybı = ${ter.len} · ${fmt(ter.lossPerM, 2)} = ${fmt(ter.cable, 2)} dB.`,
              `Toplam kayıp = ${ter.split} + ${fmt(ter.cable, 2)} + ${ter.conn} + ${fmt(ter.outlet, 1)} = ${fmt(ter.split + ter.cable + ter.conn + ter.outlet, 2)} dB.`,
              `Prizde seviye = ${ter.ant} + ${ter.amp} − ${fmt(ter.split + ter.cable + ter.conn + ter.outlet, 2)} = ${fmt(ter.out, 1)} dBµV.`,
              'Sayısal karasal alıcılar için yaygın önerilen aralık yaklaşık 45–70 dBµV civarındadır (alıcının verisine bak). Sonuç bu aralıkta.',
            ],
            result: `≈ ${fmt(ter.out, 1)} dBµV — uygun. Seviye yeterli olsa bile ölçü aletinde sinyal kalitesine (MER, BER) bak: yüksek seviye ama kötü kalite, parazit ya da aşırı yükseltme işaretidir.`,
          },
        },
        {
          example: {
            title: 'Uydu hattında en uzak priz',
            q: `Quattro LNB çıkışında ${sat.lnb} dBµV var (2150 MHz). LNB\'den multiswitch\'e ${sat.len1} m, multiswitch\'ten en uzak prize ${sat.len2} m kablo (${fmt(sat.lossPerM, 2)} dB/m). Multiswitch aktif ve kazancı kaybını karşılıyor (net 0 dB). Priz ${sat.outlet} dB, konnektörler ${sat.conn} dB. Prizdeki seviye ve 50 dBµV hedefi için multiswitch\'ten sonra en çok kaç metre kablo çekebilirsin?`,
            given: [`LNB ${sat.lnb} dBµV`, `Kablo ${fmt(sat.lossPerM, 2)} dB/m`, `${sat.len1} m + ${sat.len2} m`, 'Hedef ≥ 50 dBµV'],
            steps: [
              `LNB–multiswitch kablo kaybı = ${sat.len1} · ${fmt(sat.lossPerM, 2)} = ${fmt(sat.cable1, 2)} dB; multiswitch–priz = ${sat.len2} · ${fmt(sat.lossPerM, 2)} = ${fmt(sat.cable2, 2)} dB.`,
              `Prizde = ${sat.lnb} − ${fmt(sat.cable1, 2)} − ${fmt(sat.cable2, 2)} − ${sat.outlet} − ${sat.conn} = ${fmt(sat.out, 1)} dBµV.`,
              `50 dBµV hedefi için multiswitch sonrası izin verilen kablo kaybı = ${sat.lnb} − ${fmt(sat.cable1, 2)} − ${sat.outlet} − ${sat.conn} − 50 = ${fmt(satMaxLen * sat.lossPerM, 2)} dB.`,
              `En çok kablo boyu = ${fmt(satMaxLen * sat.lossPerM, 2)} / ${fmt(sat.lossPerM, 2)} ≈ ${fmt(satMaxLen, 0)} m.`,
            ],
            result: `Prizde ≈ ${fmt(sat.out, 1)} dBµV (uygun). Multiswitch\'ten sonra yaklaşık ${fmt(satMaxLen, 0)} m\'ye kadar bu kabloyla hedef korunur; daha uzun hatlarda düşük kayıplı kablo ya da hat yükselteci gerekir.`,
          },
        },
        { box: 'mistake', title: 'Bölücüyle uydu dağıtmak', text: 'Karasal TV için kullanılan pasif bölücüyle uydu sinyalini iki alıcıya bölmek çalışmaz: alıcılar LNB\'ye farklı komutlar (13/18 V, 22 kHz) gönderir ve birbirini bozar; ayrıca bölücü DC geçirmeyebilir. Her bağımsız alıcı için LNB\'nin ayrı çıkışı ya da multiswitch çıkışı gerekir.' },
      ],
    },
    // ============================================================ 5
    {
      id: 'diyafon',
      title: 'Diyafon, görüntülü interkom ve zil',
      blocks: [
        { p: 'Diyafon (kapı telefonu) ve görüntülü interkom, bina girişindeki **dış ünite** (zil paneli, kamera, mikrofon, hoparlör) ile dairelerdeki **iç üniteleri** bağlar ve kapıyı açan **kapı otomatiğini** (elektrikli kilit dili) sürer. Sistemi bir besleme ünitesi (adaptör/santral) besler. Türkiye\'de mevcut binalarda iki ana yaklaşım görürsün.' },
        {
          table: {
            head: ['Sistem', 'Kablo', 'Artı', 'Eksi'],
            rows: [
              ['Çok telli (klasik "4+n")', 'Ortak hatlar (ses, besleme, kapı açma) + her daire için ayrı çağrı teli', 'Basit, onarımı kolay', 'Daire sayısı arttıkça kablo kalınlaşır; görüntü için ek koaks/çift'],
              ['2 telli dijital (bus)', 'Tüm sistem iki iletken üzerinde (ses, görüntü, besleme, veri)', 'Az kablo, kolay genişleme; çoğu kutupsuz', 'Üreticiye özgü; kablo tipi ve mesafe sınırına uyulmalı'],
              ['IP tabanlı', 'Data kablosu (Cat6), PoE', 'Telefona aktarma, yüksek görüntü kalitesi', 'Ağ altyapısı ve yapılandırma gerektirir'],
            ],
          },
        },
        { h: 'Montaj ve bağlantı ipuçları' },
        { list: [
          '**Kablo tipini üretici belirler:** 2 telli sistemlerde genellikle bükümlü çift önerilir; rastgele bir kablo görüntüde gölgelenme, seste uğultu yapar. Mesafe sınırına (besleme ünitesinden en uzak iç üniteye) uy.',
          '**Dış ünite yüksekliği:** kamera merkezi yaklaşık yetişkin yüz hizasında (yaklaşık 1,5–1,6 m) olsun; kamerayı doğrudan güneşe ya da sokak lambasına bakmayacak şekilde yerleştir. Yağmur siperi kullan.',
          '**İç ünite:** antrede, yaklaşık göz hizasında (yaklaşık 1,5 m), priz ve data hattına yakın. Görüntülü ünitenin arkasına derin kutu (buat) planla.',
          '**Kapı otomatiği:** genellikle 12 V AC ya da DC çalışır ve çekme anında yüksek akım ister. Uzun kabloda gerilim düşer ve kilit "tıkırdar ama açmaz". Kesiti ve besleme ünitesinin kapasitesini kontrol et.',
          '**Ayrı boru:** diyafon kablosu güç kablosuyla aynı boruda giderse uğultu yapar.',
        ] },
        { h: 'Kapı açmıyor: hesapla' },
        {
          example: {
            title: 'Tıkırdayan ama açmayan kapı otomatiği',
            q: `Kapı otomatiği ${lock.U} V DC, çekerken ${lock.I} A istiyor. Besleme ünitesi kapıdan ${lock.L} m uzakta ve hat 2 × ${fmt(lock.s1, 1)} mm². Kilit tıkırdıyor, açmıyor. Neden? ${fmt(lock.s2, 1)} mm² ile ne olur?`,
            given: [`U = ${lock.U} V`, `I = ${lock.I} A`, `ℓ = ${lock.L} m`, 'ρ(Cu) = 0,0178 Ω·mm²/m'],
            steps: [
              `ΔU = 2 · ℓ · I · ρ / S = 2 · ${lock.L} · ${lock.I} · 0,0178 / ${fmt(lock.s1, 1)} = ${fmt(lock.d1, 1)} V.`,
              `Kilide kalan gerilim ${lock.U} − ${fmt(lock.d1, 1)} = ${fmt(lock.U - lock.d1, 1)} V: anmanın %${fmt((lock.d1 / lock.U) * 100, 0)} altında. 230 V\'luk hatta 2,5 V önemsizdir, 12 V\'ta mıknatısı çektirmez.`,
              `${fmt(lock.s2, 1)} mm² ile ΔU = ${fmt(lock.d2, 1)} V, kilitte ${fmt(lock.U - lock.d2, 1)} V: %${fmt((lock.d2 / lock.U) * 100, 0)} düşüm, kabul edilebilir.`,
            ],
            result: 'Sorun kilitte değil, ince ve uzun kabloda. Kesiti büyüt, damarları paralelle ya da küçük bir besleme ünitesini kapıya yakın koy ve kilidi röleyle sür.',
          },
        },
        {
          calc: {
            title: '12/24 V hatta gerilim düşümü',
            inputs: [
              { k: 'u', label: 'Besleme gerilimi', v: 12, unit: 'V' },
              { k: 'i', label: 'Yük akımı', v: 1, unit: 'A' },
              { k: 'l', label: 'Hat boyu (tek yön)', v: 35, unit: 'm' },
              { k: 's', label: 'Damar kesiti', v: 0.5, options: [[0.22, '0,22 mm² (alarm)'], [0.5, '0,5 mm²'], [0.75, '0,75 mm²'], [1, '1 mm²'], [1.5, '1,5 mm²'], [2.5, '2,5 mm²']] },
            ],
            out: (v) => {
              if (!(v.u > 0) || !(v.i > 0) || !(v.l > 0) || !(v.s > 0)) return 'Gerilim, akım ve hat boyunu pozitif gir.';
              const d = lvDrop(v.l, v.i, v.s);
              const p = (d / v.u) * 100;
              const need = [0.22, 0.5, 0.75, 1, 1.5, 2.5, 4].find((x) => lvDrop(v.l, v.i, x) / v.u <= 0.1);
              if (d >= v.u) return `Bu hatta ${fmt(v.i, 1)} A akamaz: hesaplanan düşüm (${fmt(d, 1)} V) beslemeden büyük. Kesiti büyüt ya da gerilimi yükselt.`;
              return `Düşüm **${fmt(d, 1)} V** (%${fmt(p, 0)}), cihaza kalan **${fmt(v.u - d, 1)} V**.\n${p <= 10 ? 'Yaygın %10 hedefi içinde.' : need ? `%10 hedefi için en az **${String(need).replace('.', ',')} mm²** gerekir.` : '4 mm² bile yetmiyor: beslemeyi yüke yaklaştır ya da 24/48 V seç.'}`;
            },
          },
        },
        { box: 'tip', title: 'Eski binada çok telli sistem arızası', text: 'Bir dairenin zili çalmıyorsa önce o daireye ait çağrı telini dış ünite ile iç ünite arasında süreklilik testiyle kontrol et; tüm daireler etkileniyorsa ortak hatta (besleme, ses) ya da besleme ünitesinde ara. Kolon buatlarındaki eklerin oksitlenmesi en sık nedendir.' },
        { h: 'Zil' },
        { p: 'Basit kapı zili iki türdür: doğrudan **230 V** ile çalışan zil (buton fazı keser; butonda 230 V vardır, dış mekânda IP uygun buton ve RCD gerekir) ya da **zil transformatörüyle** 8–12 V gibi çok düşük gerilimle çalışan zil. Yeni işte güvenlik transformatörüyle (SELV) beslenen düşük gerilimli zil tercih et; dış mekândaki butonda şebeke gerilimi bulunmaz. Kablosuz ziller de yaygındır; pil ömrüne ve menzile dikkat.' },
        { box: 'warn', title: 'Zil trafosu pano içinde', text: 'Zil transformatörü panoya ray tipi olarak takılır; primer tarafı 230 V\'tur ve sigortalı bir hattan beslenir. Sekonder (çok düşük gerilim) kablolarını pano içinde güç kablolarından ayrı götür; yan yana gelmeleri kaçınılmazsa yalıtımı 230 V\'a dayanıklı iletken kullan. Klemensleri etiketle ki kimse zil hattına yanlışlıkla 230 V bağlamasın.' },
      ],
    },
    // ============================================================ 6
    {
      id: 'guvenlik-sistemleri',
      title: 'Yangın algılama, hırsız alarmı ve kamera',
      blocks: [
        { h: 'Yangın algılama' },
        { p: 'Yangın algılama sistemi dedektörler, yangın ihbar butonları, sirenler/flaşörler ve bunları izleyen yangın alarm panelinden oluşur. Bileşenler TS EN 54 serisine uygun olmalıdır. Hangi binada sistem zorunlu olduğu, dedektör yerleşimi ve kablo türü **Binaların Yangından Korunması Hakkında Yönetmelik** (2007) ve ilgili standartlarla belirlenir. Bu metnin yerini alacak yeni **Bina Yangın Yönetmeliği** 27.11.2026\'da yayımlandı ve 1 Ocak 2028\'de yürürlüğe girecek; o tarihten sonra bitecek işlerde iki metni karşılaştır. Her durumda projeyi bu konuda yetkili kişi hazırlar, sistemi yetkili firma kurar ve devreye alır. Elektrikçi olarak senden çoğunlukla boru ve kablo altyapısı istenir; bu kısmı doğru yapmak hayati önemdedir.' },
        {
          table: {
            head: ['Dedektör türü', 'Algıladığı', 'Nerede', 'Nerede değil'],
            rows: [
              ['Optik duman', 'Duman parçacıkları (ışık saçılması)', 'Odalar, koridorlar, kaçış yolları', 'Mutfak, banyo (buhar), tozlu ortam'],
              ['Isı (sabit sıcaklık / artış hızı)', 'Belirli sıcaklık ya da hızlı sıcaklık artışı', 'Mutfak, kazan dairesi, otopark', 'Erken uyarı gereken yerler (geç algılar)'],
              ['Çoklu sensör (optik + ısı)', 'Duman ve ısıyı birlikte değerlendirir', 'Yanlış alarmın sorun olduğu genel alanlar', '—'],
              ['Işın (beam)', 'Geniş alanda dumanın ışını zayıflatması', 'Depo, atrium, yüksek tavan', 'Küçük odalar'],
              ['Alev', 'Alevin UV/IR ışıması', 'Yakıt depoları, özel riskler', 'Genel konut'],
              ['Yangın ihbar butonu', 'İnsan tarafından elle', 'Kaçış yolları, çıkışlar', '—'],
            ],
          },
        },
        { list: [
          '**Konvansiyonel sistem:** dedektörler bölgelere (zon) ayrılır; panel yalnız hangi zonda alarm olduğunu bilir. Küçük yapılar için.',
          '**Adresli sistem:** her dedektörün kendi adresi vardır; panel tam olarak hangi dedektörün alarm verdiğini gösterir. Döngü (loop) şeklinde kablolanır: bir noktada kablo kopsa bile döngünün iki ucundan beslenerek çalışmaya devam eder.',
          '**Kablo:** yangın alarm kablosu genellikle ekranlı, halojensiz ve **yangına dayanıklı** (yangın sırasında belirli süre çalışmayı sürdüren) tipte olur; siren hatları ve kritik hatlar için yangına dayanım sınıfı projede belirtilir. Sıradan data ya da alarm kablosu kullanma.',
          '**Döşeme:** kablo yangına dayanıklı kroşe/kelepçelerle sabitlenir; plastik kelepçe yangında erir ve kablo düşer.',
        ] },
        { box: 'warn', title: 'Yetkili firma ve proje', text: 'Yangın algılama sisteminde proje, kurulum, devreye alma ve periyodik bakım yetkili kişi ve firmalarca yapılmalıdır. Bu kitap sana altyapıyı doğru hazırlamayı ve sistemi tanımayı öğretir; yönetmelik ve standardın gerektirdiği tasarımın yerine geçmez. Bağımsız (pilli) duman dedektörleri konutlarda ek güvenlik olarak her zaman önerilebilir.' },
        { h: 'Hırsız alarmı: zonlar ve NC mantığı' },
        { p: 'Hırsız alarm sistemi panel, tuş takımı, dedektörler (manyetik kapı/pencere kontağı, hareket dedektörü — PIR, cam kırılma, titreşim), siren ve iletişim modülünden oluşur. Dedektörler **zonlara** bağlanır. Zon kablolaması **normalde kapalı (NC)** mantıkla yapılır: kapı kapalıyken kontak kapalıdır ve döngüden akım geçer; kapı açılınca ya da kablo kesilince döngü açılır ve panel alarm verir. Böylece kabloyu kesmek alarmı susturmaz, tersine tetikler.' },
        { p: 'Ama yalnız NC döngü kısa devreyi ayırt edemez: hırsız iki iletkeni birbirine bağlarsa (köprülerse) kontak açılsa bile döngü kapalı kalır. Bunu önlemek için döngünün **sonuna (son cihaza)** bir **EOL (hat sonu) direnci** konur. Panel döngü direncini ölçer: normalde EOL değerini görür; açık devre (∞) alarm, kısa devre (0) sabotaj demektir.' },
        { fig: figAlarm(), caption: `Seri bağlı NC kontaklar ve son cihazda EOL direnci (${fmt(R_EOL, 1)} kΩ). Direnç panelde değil, döngünün en uzak ucunda olmalı; yoksa kablo köprülenmesini algılayamaz.` },
        {
          table: {
            head: ['Döngü durumu', 'Tek EOL (EOL = ' + fmt(R_EOL, 1) + ' kΩ)', 'Çift direnç (alarm ' + fmt(R_AL, 1) + ' kΩ + EOL ' + fmt(R_EOL, 1) + ' kΩ)', 'Panel yorumu'],
            rows: [
              ['Normal (kontak kapalı)', `${fmt(R_EOL, 1)} kΩ`, `${fmt(R_EOL, 1)} kΩ (alarm direnci kontakla köprülü)`, 'Hazır'],
              ['Kontak açık (kapı açıldı)', '∞', `${fmt(R_EOL + R_AL, 1)} kΩ`, 'Alarm'],
              ['Kablo kesildi', '∞', '∞', 'Tek EOL: alarm · Çift: sabotaj/kesik'],
              ['Kablo kısa devre (köprü)', '0', '0', 'Sabotaj'],
            ],
          },
        },
        { box: 'mistake', title: 'EOL direncini panele takmak', text: 'Kolaylık olsun diye EOL direncini panel klemensine takmak, direncin amacını yok eder: kablo panelin hemen dışında köprülenirse panel yine normal direnci görür. Direnci döngünün en uzak cihazının içine koy. Direnç değeri panele göre değişir (ör. 2,2 / 4,7 / 5,6 kΩ); panel kılavuzundaki değeri kullan.' },
        { list: [
          '**Sabotaj (tamper) hattı:** dedektör ve siren kutularının kapağı açılınca devreye giren ayrı NC kontaktır; ayrı çiftle ya da çift dirençli zonla panele bağlanır.',
          '**Kablo:** genellikle ekranlı çok damarlı alarm kablosu (ör. 4–6 damar): iki damar besleme (12 V DC), iki damar zon, iki damar sabotaj.',
          '**Besleme ve akü:** panel akü ile yedeklenir; uzun hatlarda dedektör beslemesinin gerilim düşümünü kontrol et.',
          '**PIR yerleşimi:** dedektörü ısı kaynağına, pencereye ve klima çıkışına doğrudan bakmayacak şekilde, köşeye ve üreticinin önerdiği yüksekliğe (genellikle 2–2,5 m) tak.',
        ] },
        { h: 'Kamera (CCTV) ve IP kamera' },
        { p: 'Yeni kurulumlarda çoğunlukla **IP kamera + NVR** (ağ kayıt cihazı) kullanılır: kamera tek bir Cat6 kabloyla hem data hem PoE ile güç alır. Eski ya da ekonomik sistemlerde **analog HD kamera + DVR** koaksiyel kabloyla çalışır (güç ayrı ya da aynı kablo içinde ek çiftle). Kablo seçimi: dış mekânda **UV dayanımlı dış mekân Cat6** ya da boru içinde iç mekân kablosu; nemli yerde jel dolgulu kablo. Kameraya giden data kablosunun 100 m sınırına dikkat et; daha uzun mesafede ara switch ya da fiber gerekir.' },
        {
          example: {
            title: 'Kayıt için disk kapasitesi',
            q: `${cam.n} IP kamera, her biri ortalama ${cam.mbps} Mbit/s akışla 7/24 kayıt yapıyor. ${cam.days} günlük kayıt için ne kadar disk gerekir?`,
            given: [`${cam.n} kamera`, `${cam.mbps} Mbit/s`, `${cam.days} gün`],
            steps: [
              `Bir kamera saniyede ${cam.mbps} / 8 = ${fmt(cam.mbps / 8, 1)} MB yazar.`,
              `Günde ${fmt(cam.mbps / 8, 1)} MB · 86 400 s ≈ ${fmt((cam.mbps / 8) * 86400 / 1000, 1)} GB.`,
              `${cam.days} günde ≈ ${fmt(cam.perCamTB, 2)} TB; ${cam.n} kamera için ≈ ${fmt(cam.totalTB, 2)} TB.`,
              'Hareket algılamalı kayıt ve H.265 sıkıştırma bu değeri belirgin biçimde düşürür; gece kızılötesi görüntüde akış artabilir.',
            ],
            result: `≈ ${fmt(cam.totalTB, 1)} TB. NVR\'a en az bu kapasitede (tercihen gözetim tipi) disk tak ve %10–20 pay bırak.`,
          },
        },
        { box: 'note', title: 'Kişisel veriler', text: 'Kamera yerleşiminde komşu dairelerin, ortak alanların ve kamuya açık alanların kaydı kişisel verilerin korunması mevzuatına tabidir. Kameranın neyi gördüğünü kullanıcıyla birlikte belirle ve gerekirse maskeleme kullan.' },
      ],
    },
    // ============================================================ 7
    {
      id: 'akilli-ev',
      title: 'Akıllı ev temelleri',
      blocks: [
        { p: 'Akıllı ev, aydınlatma, perde, ısıtma, priz ve güvenlik cihazlarının uygulama, sesli asistan ya da senaryolarla kumanda edilmesidir. Elektrikçi açısından iki yol vardır: **kablosuz modüllerle** mevcut tesisatı akıllı hâle getirmek ya da tesisatı baştan **kablolu bir bina otomasyonu** sistemiyle kurmak. Hangisi olursa olsun, temel elektrik kuralları değişmez.' },
        { h: 'Röle modülleri ve nötr ihtiyacı' },
        { p: 'Akıllı anahtar ya da buat arkasına konan röle modülü, kendi elektroniğini (radyo alıcısı, mikrodenetleyici) sürekli besler. Bunun için genellikle **faz ve nötr** ister. Klasik tesisatta ise anahtar kutusuna yalnız faz ve lambaya giden dönüş iletkeni gelir, nötr gelmez. Bu yüzden:' },
        { list: [
          '**Yeni tesisatta her anahtar kutusuna nötr getir.** Bugün akıllı anahtar takılmayacak olsa bile ileride gerekecek; maliyeti çok düşük.',
          '**Nötrsüz modüller** besleme akımını lamba üzerinden çeker. Akkor lambada sorun olmaz ama düşük güçlü LED lambalarda titreme ya da kapalıyken sönük yanma yapar (bkz. **Arıza bulma ve onarım**, hayalet ışık). Üreticinin önerdiği "bypass" yük elemanı gerekebilir.',
          '**Modülü tavandaki buata ya da armatüre koymak** da bir seçenektir: orada faz ve nötr vardır; anahtar kutusundaki mevcut anahtar modülün giriş ucuna bağlanır ve "sinyal" anahtarı olarak çalışır.',
          '**Akım sınırı:** modülün röle akımını ve yük tipini (LED, motor, rezistif) kontrol et. LED sürücülerin ilk kalkış akımı röleyi yapıştırabilir.',
        ] },
        { h: 'Buat arkasına modül sığdırmak' },
        { steps: [
          'Yeni tesisatta anahtar ve priz yerlerine **derin buat** (ör. 60 mm derinlikte) kullan; standart sığ kutuya anahtar + modül + klemensler sığmaz.',
          'Kabloları kısa ve düzenli tut; ekleri kompakt yaylı klemenslerle yap. Sıkışmış kablo yalıtımı zamanla zarar görür.',
          'Modülü anahtarın arkasına, kablolar ezilmeyecek şekilde yerleştir; modülün anteni (kablosuz) metal kutu ya da metal kapak altında kalmasın.',
          'Modülün korunduğu sigortayı ve RCD\'yi kontrol et; modülü elle sıkıştırarak çalıştırma, enerji kesikken bağla.',
          'Kapatmadan önce çalıştır, test et; sonra anahtarı ve çerçeveyi tak.',
        ] },
        { h: 'Kablosuz ve kablolu sistemler' },
        {
          table: {
            head: ['Yaklaşım', 'Nasıl', 'Artı', 'Eksi'],
            rows: [
              ['Wi-Fi modüller', 'Ev ağına doğrudan bağlanır', 'Ek merkez gerekmez, ucuz', 'Çok cihazda ağ yükü; buluta bağımlılık olabilir'],
              ['Düşük güçlü örgü ağlar (ör. Zigbee, Thread, Z-Wave)', 'Bir merkez (hub) üzerinden', 'Düşük güç, pilli sensörler, örgü ağ', 'Merkez cihaz ve uyumluluk gerekir'],
              ['KNX (kablolu)', 'Ayrı bir bus kablosu (yaklaşık 30 V DC, SELV) tüm cihazları bağlar', 'Üreticiden bağımsız standart, uzun ömür, güvenilirlik', 'Pahalı; programlama ve eğitim gerekir'],
              ['Merkezi röle panosu', 'Tüm aydınlatma hatları panoya gelir, rölelerle kumanda edilir; anahtarlar giriş sinyali olur', 'Güvenilir, bakım kolay', 'Çok kablo; yeni tesisatta planlanmalı'],
            ],
          },
        },
        { p: '**KNX** hakkında kısaca: cihazlar (anahtar butonları, aktüatörler, sensörler) iki damarlı bus kablosuyla birbirine bağlanır; bus hem besleme hem iletişim taşır. Güç devreleri panodaki aktüatörlerden çıkar. Bus kablosu çok düşük gerilimdir ve güç kablolarından ayrılmalıdır; aynı kutuda bulunacaksa uygun ayırıcı kullanılır. Sistemin yapılandırması özel bir yazılımla yapılır; bu iş için KNX eğitimi alınması önerilir.' },
        { box: 'tip', title: 'Akıllı olsa da elle çalışsın', text: 'Ağ, internet ya da merkez cihaz arızalandığında ışıklar yine anahtardan yanabilmeli. Kullanıcıya bunu teslimde göster; yaşlı kullanıcılar ve misafirler için temel işlevler her zaman fiziksel anahtarla erişilebilir kalsın.' },
        { box: 'mistake', title: 'Modülün nötrünü başka devreden almak', text: 'Anahtar kutusunda nötr yok diye yakındaki prizin nötrünü modüle bağlamak, iki farklı devrenin (çoğu zaman iki farklı RCD\'nin) nötrünü karıştırır; RCD sebepsiz atar ve modülün sigortası inikken bile nötrde öteki devrenin akımı dolaşır. Nötr, modülün fazıyla aynı devreden gelmeli.' },
      ],
    },
    // ============================================================ 8
    {
      id: 'topraklama-spd',
      title: 'Zayıf akımda topraklama ve aşırı gerilim koruması',
      blocks: [
        { p: 'Zayıf akım cihazları (modem, switch, uydu alıcısı, kamera, interkom) aşırı gerilimlere güç cihazlarından çok daha duyarlıdır. Yıldırım düşmesi ya da şebekede anahtarlama, yalnız enerji hattından değil **data ve koaksiyel kablolardan da** cihaza girer. Çatıdaki anten, dış mekândaki kamera, binalar arası data kablosu bu yolların en tehlikelileridir.' },
        { fig: figStar(), caption: 'Konutta zayıf akım altyapısı: binanın zayıf akım kolonundan her daireye bir hat; dairede medya kutusundan odalara yıldız topoloji. Bina girişinde ve medya kutusunda topraklama ve gerekiyorsa aşırı gerilim koruması yapılır.' },
        { h: 'Topraklama ve eşpotansiyel' },
        { list: [
          'Çanak anten, anten direği, dış kamera direği ve metal kutular **eşpotansiyel bağlantıya** alınır; yıldırımdan korunma tesisatı varsa uygun ayırma mesafesi ya da bağlantı TS EN 62305\'e göre projelendirilir (bkz. **Topraklama ve eşpotansiyel**).',
          'Koaksiyel dağıtımda kablo ekranları, binaya giriş noktasında bir **topraklama bloğu** üzerinden ana eşpotansiyel baraya bağlanır.',
          'Ekranlı data kablolamada ekran her iki uçta da topraklanır; bu nedenle binalar arası ya da farklı topraklama sistemleri arasında ekranlı bakır kablo yerine **fiber** tercih edilir (potansiyel farkı yoktur).',
          'Kabinet, patch panel ve switch gövdeleri kabinet topraklama barasından binanın topraklamasına bağlanır.',
        ] },
        { h: 'Data ve koaksiyel aşırı gerilim koruma cihazları (SPD)' },
        { p: 'Enerji tarafındaki parafudrun (bkz. **Sigortalar, kaçak akım ve aşırı gerilim**) yanında, dışarıdan gelen zayıf akım hatlarına da uygun SPD konur: Ethernet (PoE destekli) SPD, koaksiyel (F konnektörlü, DC geçirgen uydu tipi) SPD, telefon hattı SPD. Kural: SPD **korunan cihaza yakın** ya da hattın binaya girdiği noktada olur ve topraklama iletkeni **kısa ve düz** çekilir; uzun bir topraklama iletkeninin endüktansı, darbe akımında korumayı etkisiz kılar.' },
        {
          table: {
            head: ['Hat', 'SPD türü', 'Nereye', 'Dikkat'],
            rows: [
              ['Dış kamera data kablosu', 'Ethernet SPD (PoE uyumlu)', 'Kameranın binaya girdiği nokta ve/veya switch tarafı', 'Veri hızı ve PoE sınıfı SPD\'ye uygun olsun'],
              ['Uydu/anten koaksiyeli', 'Koaksiyel SPD (uydu için DC geçiren)', 'Multiswitch girişi, bina girişi', 'Ek kayıp yaklaşık 0,5–1 dB; seviye hesabına kat'],
              ['Telefon / xDSL hattı', 'Telefon hattı SPD', 'Bina giriş kutusu ya da modem öncesi', 'Hat tipine uygun gerilim sınıfı'],
              ['Binalar arası data', 'Fiber tercih; bakır ise her iki uçta SPD', 'Her bina girişinde', 'Farklı topraklama potansiyelleri'],
            ],
          },
        },
        { box: 'tip', title: 'Fırtınadan sonra yanan modemler', text: 'Bir binada fırtınadan sonra modemler, uydu alıcıları ve interkomlar topluca arızalanıyorsa darbe büyük olasılıkla zayıf akım hatlarından (çatı anteni, dış hattan gelen telefon/data) girmiştir. Enerji parafudrunun yanında anten ve data girişlerine de SPD ve düzgün eşpotansiyel bağlantı öner.' },
        { box: 'mistake', title: 'SPD\'yi topraklamadan takmak', text: 'Topraklama ucu bağlanmamış ya da birkaç metrelik kıvrımlı bir kabloyla bağlanmış SPD süs eşyasıdır. SPD darbeyi toprağa akıtarak korur; toprak yolu kısa ve düşük empedanslı olmalı.' },
        { h: 'Teslimden önce zayıf akım kontrol listesi' },
        { p: 'Zayıf akımda "kabloyu çektim" teslim değildir; her hattı ölçüp kullanıcıya göstererek bitir.' },
        { checklist: { id: 'zayif-teslim', title: 'Zayıf akım: teslimden önce', items: [
          'Her data hattı test edildi (wiremap; mümkünse sertifikasyon) ve iki ucu aynı numarayla etiketlendi.',
          'TV/uydu prizlerinde seviye ve kalite ölçüldü, değerler kayda geçti.',
          'Diyafon/interkom: her daireden çağrı, ses, görüntü ve kapı açma denendi.',
          'Alarm: her zon açılıp kapatıldı, sabotaj kontakları ve EOL değerleri doğrulandı.',
          'Alarm paneli ve UPS şebeke kesikken denendi; akü süresi not edildi.',
          'Kamera açıları kullanıcıyla onaylandı; kayıt ve uzaktan erişim çalışıyor.',
          'Bütün fabrika parolaları değiştirildi, yeni parolalar kapalı zarfta kullanıcıya verildi.',
          'Medya kutusu: priz, havalandırma, topraklama ve etiketler tamam; zayıf akım şeması kapağın içinde.',
        ] } },
      ],
    },
    // ============================================================ 9
    {
      id: 'zayif-ariza',
      title: 'Zayıf akım arızaları: gördüğünden nedene',
      blocks: [
        { p: 'Zayıf akım arızalarında cihaz suçlanır, çoğu zaman suçlu kablo ya da ektir. Kural: **önce değiştirerek değil, bölerek ara.** Cihazı kısa ve sağlam bir kabloyla doğrudan kaynağa bağla; orada çalışıyorsa cihaz sağlamdır, sıra duvardaki kablodadır.' },
        {
          table: {
            head: ['Gördüğün', 'En olası neden', 'Şunu yap'],
            rows: [
              ['Bilgisayar 100 Mbit/s bağlanıyor, 1 Gbit/s olması gerek', '4–5 ya da 7–8 çiftinden biri kopuk; gigabit dört çift ister', 'Wiremap testi; keystone\'u yeniden bas'],
              ['Kısa kabloda iyi, uzun hatta kopuyor', 'Bölünmüş çift, CCA kablo ya da 90 m\'yi aşan hat', 'Renk sırasını iki uçta kontrol et; boyu ölç'],
              ['Kamera gece kararıp yeniden başlıyor', 'Kızılötesi açılınca akım artıyor; ince ya da uzun hatta gerilim düşüyor', 'PoE bütçesine ve kablo cinsine bak; 12 V besleniyorsa kesiti büyüt'],
              ['Uydu yalnız yağmurda kesiliyor', 'Çanak ayarı kaymış, konnektöre su girmiş', 'Kaliteyi (MER) ölç, çanağı ince ayarla, F konnektörü yenile'],
              ['Bazı uydu kanalları yok, ötekiler var', 'LNB\'den gelen dört kablodan biri kopuk ya da yanlış girişte', 'Multiswitch girişlerini etiketle karşılaştır; kabloyu yer değiştirip dene'],
              ['İnterkomda uğultu', 'Hat 230 V ile aynı boruda ya da kablo ekransız', 'Kabloyu ayrı borudan geçir; bükümlü çift kullan'],
              ['Alarm gece kendiliğinden çalıyor', 'Oynayan pencere kontağı, PIR\'in önünde ısı kaynağı, zayıf akü', 'Panel olay kaydına bak, zon numarasını bul, o zonun kontağını ölç'],
              ['Alarmda zon hep "açık"', 'Kopuk kablo, yanlış EOL değeri', `Zonu panelden söküp ölç: ${fmt(R_EOL, 1)} kΩ civarı beklenir, ∞ ise kopuk`],
              ['Bütün cihazlar fırtınadan sonra gitti', 'Darbe dış hattan girdi', 'Dış hatlara SPD, girişte eşpotansiyel; cihazları değiştirmeden önce bunu yap'],
            ],
          },
        },
        { h: 'Hangi oda hangi kablo? (etiketsiz kabinet)' },
        { steps: [
          'Kablo test cihazının uzak birimini odadaki prize tak, kabinette kablo uçlarını tek tek ana birimle dene. Bulduğunu **hemen** etiketle.',
          'Uç sonlandırılmamışsa ton üreteci ve prob kullan: üreteci odadaki uca bağla, kabinette en güçlü sesi veren kabloyu seç, sonra süreklilikle doğrula.',
          'Ton üretecini çalışan bir switch portuna ya da PoE verilen hatta bağlama; önce hattı aktif cihazdan ayır.',
          'Liste bitince eski etiketleri sök. İki farklı numara taşıyan kablo, etiketsiz kablodan daha kötüdür.',
        ] },
        { box: 'mistake', title: 'Data kablosuna ek yapmak', text: 'Kısa kalan Cat6 kabloyu büküp bantlayarak uzatmak süreklilik testini geçer ama çiftin düzeni orada bozulur; hız düşer, bağlantı ara sıra kopar. Kabloyu yenile. Mecbursan ekleme kutusunda (aynı kategoride, IDC klemensli) ek yap ve bunu şemaya yaz.' },
        { box: 'tip', title: 'Yedek çift hazinedir', text: 'Eski binada yeni boru açmadan önce boş çiftlere bak: interkom kolonunda ya da telefon kablosunda kullanılmayan çift çoğu zaman bir zili ya da kapı otomatiğini kurtarır. 230 V hattını asla bu çiftlerden geçirme.' },
      ],
    },
    // ============================================================ 10
    {
      id: 'ozet',
      title: 'Özet ve kendini sına',
      blocks: [
        { recap: [
          'Zayıf akım kabloları güç kablolarından ayrı boru ve kutudan gider; paralel gidişte aralık bırakılır, kesişmeler dik açıyla yapılır.',
          'Data kanalı en çok 100 m: 90 m sabit tesisat + 10 m patch. Cat6 konutta yaygın seçim; 10 Gbit/s ve uzun mesafe için Cat6A.',
          'T568B: B-turuncu, turuncu, B-yeşil, mavi, B-mavi, yeşil, B-kahverengi, kahverengi. İki uçta aynı standart; bükümü klemense kadar koru.',
          'Basit test cihazı bölünmüş çifti göstermez; renk sırasına uy, mümkünse sertifikasyon testi yap.',
          'PoE: af 15,4 W, at 30 W, bt 60/90 W (kaynakta); switch güç bütçesini hesapla, tam bakır kablo kullan.',
          'Fiberde konnektörü temiz tut, APC (yeşil) ile UPC (mavi) karıştırma, aktif fibere bakma.',
          `TV dağıtımı 75 Ω koaksiyelle; seviye dBµV ile, kayıplar dB ile toplanır. Örnekte karasal prizde ≈ ${fmt(ter.out, 1)} dBµV.`,
          'Alarm zonları NC mantığıyla ve son cihazda EOL direnciyle kurulur: açık → alarm, kısa → sabotaj.',
          'Yangın algılamada proje, kurulum ve bakım yetkili kişi/firmanın işidir; kablo yangına dayanıklı tipte olur.',
          'Akıllı ev için her anahtar kutusuna nötr getir ve derin buat kullan; dış hatlara uygun SPD ve kısa topraklama.',
          `12 V hatta düşüm çabuk büyür: ${lock.L} m, ${lock.I} A, ${fmt(lock.s1, 1)} mm² → ${fmt(lock.d1, 1)} V. Uzun hatta kesiti büyüt.`,
        ] },
        { check: [
          { q: 'Data kablosunu güç kablosuyla aynı boruya koymanın sakıncaları nelerdir?', a: 'Parazit (hız düşmesi, bağlantı kopmaları, görüntü bozulması), arızada 230 V\'un zayıf akım tesisatına geçme riski ve bakım güçlüğü.' },
          { q: 'Bir data hattında patch panelden prize 95 m kablo çektin. Sorun var mı?', a: 'Evet. Kalıcı bağlantı en çok 90 m olmalı; kalan 10 m patch kablolar içindir. 95 m sabit hat + patch kablolar 100 m\'yi aşar ve standart performans garanti edilmez.' },
          { q: 'T568B\'de 3. ve 6. pinler hangi renkler, neden aynı çifttendir?', a: '3 beyaz-yeşil, 6 yeşil. 10/100 Mbit/s\'te alma (RX) sinyali bu iki pinden fark sinyali olarak taşınır; aynı bükümlü çiftte olmaları gürültü bastırması için şarttır.' },
          { q: 'Uyduda 2150 MHz\'te 0,25 dB/m kayıplı kabloyla 40 m hat kaç dB kayıp getirir?', a: `40 · 0,25 = ${fmt(40 * 0.25, 0)} dB. Bu, gücün onda birine (×${fmt(ratio(10), 2)}) düşmesi demektir.` },
          { q: 'Alarm döngüsünde EOL direnci neden panelde değil, son cihazda olmalı?', a: 'Panel döngü direncine bakarak kısa devreyi (köprülemeyi) algılar. Direnç paneldeyse kablo panelin dışında köprülendiğinde panel yine normal direnci görür ve hiçbir kontak açılmasını fark etmez.' },
          { q: 'Konvansiyonel ve adresli yangın algılama sistemi arasındaki fark nedir?', a: 'Konvansiyonelde panel yalnız alarmın hangi zonda olduğunu bilir; adresli sistemde her dedektörün adresi vardır ve panel tam yeri gösterir; adresli sistem döngü olarak kablolanır.' },
          { q: 'Nötrsüz akıllı anahtar modülü takılan bir odada LED lamba kapalıyken titreşiyor. Neden?', a: 'Modül kendi beslemesini lamba üzerinden küçük bir akımla çeker; düşük güçlü LED sürücüsü bu akımla kısmen çalışır. Çözüm: anahtar kutusuna nötr getirip nötrlü modül kullanmak ya da üreticinin önerdiği bypass yük elemanını takmak.' },
          { q: 'Dış kameraya giden data kablosu için hangi koruma önlemlerini alırsın?', a: 'UV dayanımlı dış mekân kablosu ya da boru, kamera direğinin eşpotansiyel bağlantısı, binaya giriş noktasında PoE uyumlu Ethernet SPD ve kısa, düz topraklama iletkeni.' },
        ] },
      ],
    },
  ],
  quiz: [
    { q: 'Patch panelden duvar prizine 94 m Cat6 çektin. Durum nedir?', o: ['Uygun, toplam sınır 100 m', 'Uygun, Cat6 sınırı 250 m', 'Uygun değil, sabit hat en çok 90 m', 'Uygun değil, sabit hat en çok 55 m'], a: 2, why: '100 m’lik kanalın 10 m’si patch kablolarına ayrılır, sabit hatta 90 m kalır. 250 sayısı MHz’dir; 55 m ise yalnız 10 Gbit/s çalışması için verilen mesafedir.' },
    { q: 'T568B’de 1. ve 2. pinlerin renkleri?', o: ['Beyaz-turuncu, turuncu', 'Beyaz-yeşil, yeşil', 'Turuncu, beyaz-turuncu', 'Mavi, beyaz-mavi'], a: 0, why: 'T568B turuncu çiftle başlar, beyaz çizgili damar önce gelir. Yeşil çiftle başlayan T568A’dır. İki uçta aynı sıra kullanılmazsa çapraz kablo olur.' },
    { q: 'Kablo test cihazı "1-2-3-4-5-6-7-8 doğru" diyor ama uzun hatta hız düşük, hata çok. Ne ararsın?', o: ['Açık devre', 'Kısa devre', 'Ters çift', 'Bölünmüş çift'], a: 3, why: 'Bölünmüş çiftte süreklilik tamdır ama 3 ve 6 ayrı bükümlü çiftlerden alınmıştır. Basit test cihazı bunu göremez; öteki üçü wiremap ekranında görünür.' },
    { q: '802.3at (PoE+) portu kaynakta en çok kaç watt verir?', o: ['15,4 W', '30 W', '60 W', '90 W'], a: 1, why: '802.3af 15,4 W, 802.3at 30 W, 802.3bt Tip 3 60 W, Tip 4 90 W verir. Kablo kaybı düşünce PoE+ cihazına yaklaşık 25,5 W kalır.' },
    { q: '65 W PoE bütçeli switch’e her biri 9 W çeken 8 kamera takıldı. Ne olur?', o: ['Sorun olmaz, port başına 15,4 W var', 'Bütçe 7 W aşılır, bazı kameralar açılmaz', 'Kablo kısaysa bütçe kendiliğinden artar', 'Switch hepsine eşit ama düşük gerilim verir'], a: 1, why: '8 · 9 = 72 W, bütçe 65 W. Port sınırı ile toplam bütçe ayrı şeylerdir. Switch düşük öncelikli portları kapatır, gerilimi paylaştırmaz.' },
    { q: 'Yeşil gövdeli fiber konnektörü mavi adaptöre takmak neden sakıncalıdır?', o: ['Yeşil çok mod, mavi tek mod içindir', 'Yeşil dış mekân, mavi iç mekân içindir', 'Yeşil yalnız alıcı ucunda kullanılır', 'Yeşil uç açılı, mavi uç düz cilalıdır'], a: 3, why: 'APC (yeşil) uç 8° eğimli, UPC (mavi) uç düzdür. Yüzeyler oturmaz: kayıp artar, cam uçlar çizilir. Renk burada kablo türünü değil, uç cilasını anlatır.' },
    { q: `Anten 62 dBµV, yükselteç +15 dB, 4'lü bölücü −8 dB, kablo 30 m × 0,2 dB/m, priz −2 dB. Prizde seviye?`, o: [`${fmt(62 + 15 - 8 - 6 - 2, 0)} dBµV`, `${fmt(62 + 15 - 8 - 2, 0)} dBµV`, `${fmt(62 - 15 - 8 - 6 - 2, 0)} dBµV`, `${fmt(62 + 15 + 8 + 6 + 2, 0)} dBµV`], a: 0, why: 'Kazançlar toplanır, kayıplar çıkarılır: 62 + 15 − 8 − 6 − 2 = 61. 67 bulan kablo kaybını (30 · 0,2 = 6 dB) unutmuştur.' },
    { q: 'İki odadaki iki uydu alıcısını tek LNB çıkışından pasif bölücüyle beslemek neden çalışmaz?', o: ['Bölücü yalnız dijital yayını geçirir', 'Bölücünün kaybı uydu için sıfıra iner', 'Alıcılar LNB’ye farklı gerilim ve ton komutu yollar', 'İkinci alıcının topraklaması eksik kalır'], a: 2, why: 'Her alıcı polarizasyonu 13/18 V ile, bandı 22 kHz ile seçer. Tek çıkışta komutlar çakışır. Ayrı LNB çıkışı ya da multiswitch gerekir.' },
    { q: `Kapı otomatiği 12 V, 1 A. Hat 40 m, 0,5 mm². Kilide yaklaşık kaç volt kalır? (ρ = 0,0178)`, o: [`${fmt(12 - lvDrop(40, 1, 0.5) / 2, 1)} V`, '12,0 V', `${fmt(12 - lvDrop(40, 1, 1.5), 1)} V`, `${fmt(12 - lvDrop(40, 1, 0.5), 1)} V`], a: 3, why: `ΔU = 2 · 40 · 1 · 0,0178 / 0,5 = ${fmt(lvDrop(40, 1, 0.5), 1)} V. Tek yön hesaplayan ${fmt(12 - lvDrop(40, 1, 0.5) / 2, 1)} V bulur. Kilit bu gerilimde tıkırdar ama açmaz.` },
    { q: 'Hırsız alarmında EOL direnci nereye takılır?', o: ['Panelin zon klemensine', 'Döngünün en uzak cihazına', 'Sirenin besleme ucuna', 'Akünün artı kutbuna'], a: 1, why: 'Panel, direnci kablonun sonunda gördüğü sürece aradaki hattın tamamını izler. Panele takılan direnç, kablo hemen dışarıda köprülense de "normal" okutur.' },
    { q: `Çift dirençli zonda (${fmt(R_AL, 1)} kΩ + ${fmt(R_EOL, 1)} kΩ) panel ${fmt(R_AL + R_EOL, 1)} kΩ okuyor. Durum?`, o: ['Hazır, her şey normal', 'Kablo kesilmiş', 'Kontak açık: alarm', 'Kablo köprülenmiş'], a: 2, why: `Kontak açılınca alarm direnci devreye girer ve iki direnç toplanır. Normalde ${fmt(R_EOL, 1)} kΩ, kesik kabloda ∞, köprüde 0 okunur.` },
    { q: 'Yangın algılamada mutfağa hangi dedektör uygundur?', o: ['Isı dedektörü', 'Optik duman dedektörü', 'Işın (beam) dedektörü', 'Hareket (PIR) dedektörü'], a: 0, why: 'Duman dedektörü yemek dumanı ve buharda yanlış alarm verir. Işın tipi yüksek ve geniş hacimler içindir; PIR yangın değil, hareket algılar.' },
    { q: 'Yeni evde akıllı anahtar isteyen müşteri için kaba tesisatta en önemli hazırlık?', o: ['Her anahtar kutusuna ikinci bir faz', 'Her anahtar kutusuna nötr ve derin kutu', 'Her lambaya ayrı RCD', 'Her odaya ayrı modem'], a: 1, why: 'Modüllerin çoğu sürekli beslenmek için nötr ister ve kutuda yer kaplar. Nötrsüz modül LED’de titreme yapabilir.' },
    { q: 'İki bina arasına ağ bağlantısı çekilecek. En güvenli seçenek?', o: ['Ekranlı Cat6A, ekran iki uçta topraklı', 'Dış mekân Cat6, tek uçta SPD', 'Koaksiyel kablo, ortak ekran', 'Fiber optik kablo'], a: 3, why: 'İki binanın toprak potansiyeli farklı olabilir; bakır ekrandan akım dolaşır, yıldırım darbesi iki tarafa taşınır. Fiber elektrik iletmediği için bu yolu keser.' },
    { q: '4 kamera, her biri 4 Mbit/s, 7/24, 15 gün kayıt. Yaklaşık disk gereksinimi?', o: [`${fmt((4 * 4e6 / 8) * 86400 * 15 / 1e12, 1)} TB`, `${fmt((4 * 4e6) * 86400 * 15 / 1e12, 1)} TB`, `${fmt((4e6 / 8) * 86400 * 15 / 1e12, 2)} TB`, `${fmt((4 * 4e6 / 8) * 3600 * 15 / 1e12, 2)} TB`], a: 0, why: `Bit 8’e bölünüp bayta çevrilir: 4 · 0,5 MB/s · 86 400 s · 15 gün ≈ ${fmt((4 * 4e6 / 8) * 86400 * 15 / 1e12, 1)} TB. Bölmeyi unutan 8 kat, kamera sayısını unutan 4 kat yanılır.` },
    { q: 'Data ve güç kabloları kesişmek zorunda. Nasıl geçirirsin?', o: ['Yan yana, birlikte bağlayarak', 'Aynı boruya, kısa süreliğine', '90° açıyla, kısa mesafede', '45° açıyla, birbirine sararak'], a: 2, why: 'Dik kesişmede manyetik etkileşim en az, ortak yol en kısadır. Yan yana ya da sarılarak gitmek paraziti en çok aktaran düzendir.' },
  ],
};
