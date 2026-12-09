// Tamir Atölyesi — Gevşek veya kırık şarj soketi ve konnektör
import { svg, line, res, text, small, box, arrow, tick, gnd, meter } from './draw.js';
import { plot } from '../lessons/kit.js';
const fmt = (v, d = 1) => v.toFixed(d).replace('.', ',');

// ---------------------------------------------------------------- hesaplar
const VBUS = 5;
const RD = 5.1; // kΩ, Type-C cihaz (sink) CC aşağı çekme direnci
const RP = [
  ['Varsayılan USB (500/900 mA)', 56],
  ['1,5 A', 22],
  ['3,0 A', 10],
];
const vcc = (rp) => (VBUS * RD) / (rp + RD);
const CC_ROWS = RP.map(([n, rp]) => [n, `${rp} kΩ`, `${fmt(vcc(rp), 2)} V`]);

// Örnek 1: aşınmış soket kontak direnci
const I1 = 2;
const RC_OK = 0.03; // Ω (iki kontak, gidiş-dönüş)
const RC_BAD = 0.4; // Ω
const RCAB = 0.25; // Ω kablo gidiş-dönüş
const V_OK = VBUS - I1 * (RC_OK + RCAB);
const V_BAD = VBUS - I1 * (RC_BAD + RCAB);
const P_BAD = I1 * I1 * RC_BAD;
const P_OK = I1 * I1 * RC_OK;

// Örnek 2: CC ölçümü
const RP_EX = 10;
const VCC_EX = vcc(RP_EX);

// Örnek 3 (DC jak): 12 V 2 A adaptör, jak direnci 0,15 Ω
const I3 = 2;
const RJ = 0.15;
const PJ = I3 * I3 * RJ;

// ---------------------------------------------------------------- şekiller
// Şekil 1: soketin kart üzerindeki kesiti (iyi / gevşek / kalkmış ped)
const FIG_CUT = svg(
  // kart
  `<rect class="hb-fill" x="20" y="130" width="480" height="16"/>` +
  `<path class="sk-s" d="M20 130 H500 M20 146 H500"/>` +
  small(30, 162, 'baskı devre kartı (FR4)', 'start') +
  // sol: sağlam
  text(95, 22, 'Sağlam') +
  `<rect class="sk-s" x="45" y="70" width="100" height="56" rx="6"/>` +
  small(95, 100, 'metal gövde') +
  `<path class="sk-s" d="M55 126 V150 M135 126 V150"/>` +
  `<path class="sk-s" d="M50 126 Q55 118 60 126 M130 126 Q135 118 140 126"/>` +
  `<rect class="sk-s" x="80" y="124" width="30" height="5"/>` +
  small(95, 50, 'tutturma tırnakları lehimli') +
  tick(62, 56, 54, 120) +
  // orta: çatlak tırnak
  text(260, 22, 'Gevşek (tırnak çatlak)') +
  `<rect class="sk-s" x="210" y="64" width="100" height="56" rx="6" transform="rotate(-6 260 92)"/>` +
  small(260, 94, 'oynuyor') +
  `<path class="sk-s" d="M222 124 V150 M298 118 V150"/>` +
  `<path class="hb-danger" d="M292 116 h12 v14 h-12 Z"/>` +
  `<path class="sk-s" d="M290 128 l5 -4 l3 5 l5 -4"/>` +
  small(350, 48, 'halka çatlağı') +
  tick(340, 52, 300, 112) +
  // sağ: kalkmış ped
  text(425, 22, 'Ped kalkmış') +
  `<rect class="sk-s" x="375" y="70" width="100" height="56" rx="6"/>` +
  `<path class="sk-s" d="M385 126 V150 M465 126 V150"/>` +
  `<rect class="sk-s" x="410" y="118" width="30" height="5" transform="rotate(-12 425 120)"/>` +
  `<path class="hb-danger" d="M405 124 h40 v6 h-40 Z"/>` +
  small(425, 60, 'yol pedle birlikte koptu') +
  tick(440, 64, 432, 114) +
  small(260, 190, 'Kuvvet soketin gövdesine gelir; gövde karta yalnız sinyal pinleriyle tutunuyorsa') +
  small(260, 204, 'her takıp çıkarmada küçük SMD pinler ve pedler yük taşır ve sonunda kopar.'),
  520,
  215,
);

// Şekil 2: USB güç ölçer ile ölçüm ve Type-C CC hattı
const FIG_METER =
  svg(
    box(20, 40, 90, 60, 'Şarj adaptörü') +
    small(65, 75, '5 V') +
    small(65, 88, 'Rp: 56k/22k/10k') +
    line([[110, 70], [150, 70]]) +
    box(150, 45, 90, 50, 'USB ölçer') +
    small(195, 80, 'V · A · mAh') +
    line([[240, 70], [290, 70]]) +
    small(265, 62, 'kablo') +
    box(290, 40, 90, 60, 'Soket') +
    small(335, 75, 'VBUS, GND,') +
    small(335, 88, 'CC1/CC2, D±') +
    line([[380, 70], [420, 70]]) +
    box(420, 40, 80, 60, 'Cihaz') +
    small(460, 75, 'şarj entegresi') +
    // alt: CC bölücü
    text(120, 135, 'Type-C CC hattı (bölücü)', 'start') +
    small(40, 160, '+5 V (kaynakta)', 'start') +
    line([[60, 165], [60, 175]]) +
    `<path class="sk-s" d="M60 175 V185"/>` +
    `<g transform="rotate(90 60 185)">${res(60, 185, '', '')}</g>` +
    small(50, 218, 'Rp', 'end') +
    line([[60, 245], [60, 255], [180, 255]]) +
    `<circle class="sk-d" cx="120" cy="255" r="2.6"/>` +
    small(100, 245, 'CC1', 'end') +
    `<g transform="rotate(90 180 255)">${res(180, 255, '', '')}</g>` +
    small(200, 288, 'Rd 5,1 kΩ', 'start') +
    gnd(180, 318) +
    line([[180, 315], [180, 318]]) +
    `<path class="w-dcp" d="M120 255 V287"/>` +
    meter(120, 300, 'V') +
    `<path class="w-dcm" d="M120 313 V326 H170"/>` +
    small(300, 230, 'Cihaz takılıyken CC–GND gerilimi:', 'start') +
    small(300, 246, `56k → ${fmt(vcc(56), 2)} V`, 'start') +
    small(300, 262, `22k → ${fmt(vcc(22), 2)} V`, 'start') +
    small(300, 278, `10k → ${fmt(vcc(10), 2)} V`, 'start') +
    small(300, 300, 'Rd yoksa: kaynak 5 V vermez (0 V).', 'start'),
    520,
    340,
  );

// Şekil 3: kontak direncine göre cihaza ulaşan gerilim
const FIG_DROP = plot({
  series: [
    { fn: (r) => VBUS - 1 * (r + RCAB), label: '1 A' },
    { fn: (r) => VBUS - 2 * (r + RCAB), label: '2 A' },
    { fn: (r) => VBUS - 3 * (r + RCAB), label: '3 A' },
  ],
  x0: 0,
  x1: 0.6,
  y0: 2.5,
  y1: 5.5,
  xlabel: 'soket kontak direnci, gidiş+dönüş (Ω)',
  ylabel: 'cihazdaki gerilim (V)',
  hlines: [{ y: 4.4, label: 'şarj alt sınırı 4,4 V' }],
  w: 460,
  h: 230,
});

// Şekil 4: karar ağacı
const FIG_TREE = svg(
  box(160, 10, 200, 30, 'Şarj gelmiyor / kesiliyor') +
  arrow(260, 40, 260, 66) +
  box(140, 66, 240, 30, 'Başka kablo + adaptör dene') +
  arrow(200, 96, 110, 136) +
  small(138, 122, 'düzeldi', 'end') +
  box(20, 136, 170, 30, 'Kablo/adaptör arızalı') +
  arrow(320, 96, 400, 136) +
  small(372, 122, 'aynı', 'start') +
  box(300, 136, 200, 30, 'Soketi büyüteçle incele') +
  arrow(360, 166, 270, 206) +
  small(300, 194, 'kir/tüy', 'end') +
  box(150, 206, 180, 30, 'Temizle, yeniden dene') +
  arrow(460, 166, 460, 206) +
  small(466, 190, 'oynuyor', 'start') +
  box(370, 206, 140, 30, 'Lehim/tırnak/ped') +
  arrow(240, 236, 240, 266) +
  small(246, 255, 'yine yok', 'start') +
  box(110, 266, 260, 30, 'USB ölçer: akım ve gerilim') +
  arrow(170, 296, 110, 336) +
  small(132, 322, '0 A, 5 V var', 'end') +
  box(10, 336, 210, 30, 'CC dirençleri / şarj devresi') +
  arrow(320, 296, 390, 336) +
  small(362, 322, 'düşük V', 'start') +
  box(290, 336, 220, 30, 'Kontak direnci / kısa devre'),
  520,
  376,
);

// ---------------------------------------------------------------- içerik
export default {
  sections: [
    {
      id: 'belirti',
      title: 'Belirtiler ve ilk gözlem',
      blocks: [
        {
          p: 'Şarj soketi, bir cihazın en çok mekanik zorlanan elektrik parçasıdır. Her gün bir ya da birkaç kez takılır, çıkarılır, kablo takılıyken cihaz kullanılır, kablo yana bükülür, cep içinde tüy ve toz birikir. Bu yüzden telefon, tablet, kablosuz kulaklık kutusu, bluetooth hoparlör, oyun kolu, elektrikli diş fırçası, el feneri, akıllı saat şarj tabanı ve dizüstü bilgisayarlarda en sık gelen arızalardan biri soket arızasıdır. Şikâyet genellikle şöyle gelir: “Şarj kablosunu belli bir açıda tutunca şarj oluyor, bırakınca kesiliyor.” ya da “Kablo takılı ama şarj simgesi bir gelip bir gidiyor.”',
        },
        { h: 'Müşteriden gelen tipik şikâyetler' },
        {
          list: [
            '**Kıpırdatınca kesilen şarj:** Kablo hafifçe yukarı ya da aşağı itilince şarj başlayıp duruyor. En sık neden soket içindeki tüy/kir ya da soket pinlerinin karttaki lehiminin çatlamasıdır.',
            '**Kablo oturmuyor, “tık” sesi gelmiyor:** Fiş eskisi kadar derine girmiyor. Çoğu zaman cebin dibine sıkışmış tüy topağıdır; fiş her takılışta onu daha da sıkıştırır.',
            '**Çok yavaş şarj:** Eskiden 1,5 saatte dolan cihaz 5 saatte doluyor ya da hızlı şarj simgesi çıkmıyor. Kontak direnci arttığı için gerilim düşüyor veya Type-C CC hattı bozulduğu için adaptör düşük akım kipinde kalıyor.',
            '**Hiç şarj yok ama veri var (ya da tersi):** VBUS/GND pinleri ile veri pinleri (D+/D−) farklı yerlerden bozulabilir.',
            '**Soket ısınıyor, plastik kokuyor, kararmış:** Yüksek kontak direnci ya da VBUS ile CC/SBU arasında kısmi kısa devre. Bu tehlikeli belirtidir, ciddiye al.',
            '**Soket karttan tamamen kopmuş, içeri gömülmüş:** Cihaz düşmüş ya da kablo takılıyken çekilmiş. Çoğu zaman pedler de kopmuştur.',
            '**DC jaklı cihazlarda (modem, dizüstü, hoparlör):** Fiş takılınca ışık yanıp sönüyor, cihaz yeniden başlıyor; jakın orta pimi gevşemiş ya da jak bacakları çatlamıştır.',
          ],
        },
        { h: 'İlk gözlem: kartı açmadan önce' },
        {
          steps: [
            'Önce **başka bir sağlam kablo ve adaptörle** dene. Şikâyetlerin önemli bir kısmı aslında kablonun uç kısmındaki kopukluktur (bkz. **Kopuk güç kablosu ve fiş**). Kendi tezgâh kablonu her zaman sağlam ve kısa tut.',
            'Feneri ve büyüteci al (10× lup ya da telefon kamerasının makro kipi). Soketin içine bak: cebin dibinde gri-siyah keçe gibi tüy tabakası, yeşil-beyaz oksit, kırık plastik dil (Type-C’nin ortasındaki pinli dil), eğrilmiş pin var mı?',
            'Fişi tak ve **çok hafif** sağa-sola, yukarı-aşağı oynat. Fişin oynaması normaldir; **soket gövdesinin kasaya göre oynaması** normal değildir. Gövde oynuyorsa tırnak lehimleri kopmuştur.',
            'Kokla ve dokun: soket bölgesinde yanık plastik kokusu, şarj sırasında elinle tutamayacağın sıcaklık (60 °C üzeri) varsa cihazı şarja takmayı bırak.',
            'Sıvı teması izi ara: soketin çevresinde beyaz tuz izi, yeşil pas. Varsa önce **Sıvı teması ve korozyon** anlatımındaki temizliği yap.',
          ],
        },
        {
          box: 'tip',
          title: 'Usta notu',
          text: 'Gelen “soket arızalı” cihazların aşağı yukarı üçte birinde soket sağlamdır, yalnız içi tüyle doludur. Söküme geçmeden önce mutlaka temizlik dene; hem müşteriye boşuna parça değiştirmezsin hem de kendine iş çıkarmazsın.',
        },
        {
          p: 'Yukarıdaki **3B tezgâhta** adımları izle: önce soketin içine ışık tutulur, sonra plastik kürdanla temizlenir, en son da gövde tırnakları kontrol edilir. Bu sıra gerçek tezgâhta da aynıdır.',
        },
      ],
    },
    {
      id: 'neden',
      title: 'Neden olur?',
      blocks: [
        { h: 'Soket nasıl çalışır?' },
        {
          p: 'Bir soketin görevi iki şeyi aynı anda yapmaktır: **elektriksel temas** ve **mekanik tutunma**. Elektriksel temas için soketin içinde yaylı metal pinler vardır; fiş girince bu pinler fişin kontak yüzeyine belli bir kuvvetle bastırır. Yay kuvveti ve kaplama (genellikle nikel üzerine altın) sayesinde kontak direnci yeni bir sokette her pin için 20–40 mΩ civarındadır. Mekanik tutunma ise soketin metal gövdesindeki **tırnaklar** (shell tab) ile sağlanır: bu tırnaklar karttaki deliklere geçer ve lehimlenir. İyi tasarımda bütün mekanik yükü tırnaklar taşır, ince sinyal pinleri yalnız elektrik taşır.',
        },
        {
          table: {
            head: ['Soket tipi', 'Güç pinleri', 'Tipik akım', 'Zayıf noktası'],
            rows: [
              ['USB micro-B', 'VBUS (1), GND (5)', '1–2 A', 'Yalnız 2 küçük tırnak, ince SMD pinler; dil içeri eğilir'],
              ['USB Type-C (cihaz)', '4× VBUS, 4× GND', '3 A (5 A özel kablo)', 'Orta dil kırılır; CC hattı; 24 pin çok sıkı aralıklı'],
              ['DC jak (5,5/2,1 mm)', 'Orta pim +, gövde −', '2–5 A', 'Orta pim gevşer, bacak lehimleri çatlar'],
              ['Kart-kart (board-to-board) konnektör', 'Çok sayıda ince pin', 'pin başına 0,3–0,5 A', 'Düşmede kalkar, pin ezilir, yuvası kırılır'],
              ['Yassı kablo (FFC/FPC) yuvası', 'İnce bakır şeritler', 'pin başına 0,5 A', 'Kilit kapağı kırılır, kablo tam oturmaz'],
            ],
          },
        },
        { fig: FIG_CUT, caption: 'Şekil 1 — Soketin kart üzerindeki kesiti. Solda tırnakları sağlam lehimli soket; ortada tırnak lehiminde halka çatlağı, gövde oynuyor; sağda pin pedle birlikte karttan kalkmış.' },
        { h: 'Bozulma mekanizmaları' },
        {
          list: [
            '**Mekanik yorulma (en sık):** Kablo takılıyken cihazı kullanmak fişi kaldıraç gibi çalıştırır. 1 cm’lik fişe uygulanan küçük bir kuvvet bile soket pinlerine büyük moment getirir. Lehim zamanla yorulur, önce kılcal bir halka çatlağı, sonra tam kopma olur. Belirtisi “açıya göre çalışma”dır.',
            '**Tüy ve kir birikmesi:** Cepteki tüy, fiş her takılışta cebin dibine bastırılır ve keçeleşir. Fiş son 0,5–1 mm’yi giremez, kontaklar fişin kontak yüzeyinin ucuna zar zor değer. Kontak direnci yükselir, tutma yayı fişi kavrayamaz.',
            '**Kontak aşınması ve oksit:** Altın kaplama binlerce takıp çıkarmada aşınır, alttaki nikel ve bakır oksitlenir. Nem ve ter tuzu bu süreci hızlandırır. Kontak direnci 30 mΩ’dan yüzlerce mΩ’a çıkar; bu, akım altında ısınma demektir.',
            '**Ark ve yanma:** Akım akarken fişi çekmek ya da gevşek temas, kontaklar arasında küçük kıvılcımlar oluşturur. Her kıvılcım kontak yüzeyini biraz daha karartır; karbonlaşmış plastik zamanla iletken bir yol oluşturabilir.',
            '**Nem ve korozyon:** VBUS pini (5–20 V) ile yakındaki CC veya D± pinleri arasında nem varsa elektrokimyasal korozyon olur. Yeşil-beyaz tuz, pinleri birbirine köprüler. Bazı cihazlar bunu algılayıp “sokette sıvı var” uyarısı verir.',
            '**Düşme ve darbe:** Kablo takılıyken cihaz düşerse kuvvet doğrudan sokete gelir. Pedler karttan kalkar (Şekil 1, sağ), hatta çok katmanlı kartta iç katman yolları kopar.',
            '**Üretim hatası:** Tırnaklarda yetersiz lehim, tırnak deliklerinde boşluk, soketin kartın kenarından fazla taşması. Bu tür cihazlar ilk bir yılda soket arızasıyla gelir.',
          ],
        },
        { h: 'Zincirleme arızalar: kök neden' },
        {
          p: '**Kök neden** düşüncesi burada da geçerli: soketi değiştirmek tek başına yetmeyebilir, onu neyin bozduğunu ve onun neyi bozduğunu bulman gerekir.',
        },
        {
          list: [
            '**Soket → şarj entegresi / koruma diyodu:** Gevşek temas, kablo takılırken sürekli açma-kapama ve gerilim sıçramaları demektir. VBUS hattındaki TVS diyot ya da aşırı gerilim koruma entegresi kısa devreye gidebilir. Soketi değiştirdikten sonra hâlâ şarj yoksa VBUS’un GND’ye direncini mutlaka ölç.',
            '**Soket → batarya:** Kesik kesik şarj, bataryanın sürekli şarj başlangıç kipinde kalmasına neden olur; asıl zarar ısınmadadır. Isınan soket bataryaya yakınsa bataryayı da kontrol et (bkz. **Batarya arızası: ölü hücre, şişme, BMS**).',
            '**Kablo/adaptör → soket:** Ucu ezilmiş, metal kılıfı açılmış ucuz bir kablo soketin yaylarını gevşetir ya da Type-C’nin orta dilini kırar. Müşterinin kablosunu da incele, aynı kabloyla yeni soketi de bozar.',
            '**Kullanım alışkanlığı → soket:** Kabloyu takıp yatakta telefon kullanmak, kulaklığı kablosundan çekerek çıkarmak. Bunu müşteriye söylemek tamirin parçasıdır.',
            '**Sıvı → soket + çevresi:** Sıvı teması soketin yanında yollara ve küçük dirençlere de ilerler; soketi değiştirip çevresine bakmazsan arıza kısa sürede geri gelir.',
          ],
        },
      ],
    },
    {
      id: 'hazirlik',
      title: 'Aletler, malzeme ve güvenlik',
      blocks: [
        {
          table: {
            head: ['Alet / malzeme', 'Ne için', 'Not'],
            rows: [
              ['10× lup, mikroskop ya da makro kamera', 'Cebin dibini, pin uçlarını, çatlak halkaları görmek', 'Işık yandan gelsin, çatlak gölgede belli olur'],
              ['Plastik kürdan, ahşap kürdan, antistatik fırça', 'Tüy temizliği', 'Metal iğne kullanma: pin kaplamasını çizer, kısa devre yapar'],
              ['İzopropil alkol (%99), kulak çubuğu yerine ince köpük uçlu çubuk', 'Oksit ve yağ temizliği', 'Pamuk tüyü bırakır, köpük uç bırakmaz'],
              ['USB güç ölçer (V/A/mAh)', 'Şarj akımını ve gerilimini görmek', 'Type-C olanlar CC gerilimini ve PD kipini de gösterir'],
              ['Multimetre (süreklilik, diyot, direnç kipleri)', 'Pin–ped sürekliliği, VBUS–GND kısa devre, CC direnci', 'İnce prob uçları ya da iğne uç şart'],
              ['Sıcak hava istasyonu (hot air)', 'SMD soketi sökmek', '330–380 °C, orta hava akışı; dar uç'],
              ['Düşük erime noktalı lehim (≈ 138 °C, Bi-Sn)', 'Kurşunsuz lehimi “sulandırıp” düşük sıcaklıkta sökmek', 'İş bitince tamamen temizlenmeli'],
              ['İnce uçlu havya (0,2–0,5 mm), 300–350 °C', 'Pinleri ve tırnakları lehimlemek', 'Tırnaklar için daha geniş uç ve 370 °C'],
              ['Flux (jel), lehim fitili, lehim pompası', 'Temiz ve parlak ekleme; artık lehimi almak', 'Jel flux pinlerin arasına köprü olmasını önler'],
              ['Kapton bant, alüminyum folyo', 'Çevredeki plastik parçaları ve küçük kondansatörleri sıcak havadan korumak', 'Folyo ısı kalkanıdır, kısa devre yapmasın'],
              ['0,1–0,2 mm emaye (vernikli) tel, UV kürlenen lak', 'Kalkmış ped onarımı ve sabitleme', 'Bkz. **Kopmuş yol ve kalkmış ped**'],
              ['Ayarlı güç kaynağı (akım sınırlı)', 'Tamirden sonra ilk deneme', 'Type-C test için 5 V, 0,5 A sınır'],
            ],
          },
        },
        { h: 'Güvenlik adımları' },
        {
          steps: [
            '**Bataryayı ayır.** Telefon ve tablette batarya konnektörünü plastik spatulayla kaldır; vidalı kapaklı cihazlarda pilleri çıkar. Batarya bağlıyken sıcak hava kullanmak hem kartı hem bataryayı tehlikeye atar.',
            '**Lityum bataryaya ısı ve metal uç değdirme.** Kasayı açarken spatula bataryaya batarsa hücre yanabilir. Şişmiş batarya görürsen önce onu güvenli yere al (bkz. **Batarya arızası**).',
            '**Şebeke tarafı olan cihazlarda** (ör. DC jak arkasında dahili adaptör olan hoparlör) fişi çek, büyük kondansatörün boşaldığını ölç. Bkz. **Tamirde güvenlik**.',
            '**ESD:** USB hatları doğrudan mikrodenetleyiciye gider. Topraklı bileklik ve antistatik mat kullan.',
            '**Sıcak hava ve lehim dumanı:** Duman emiciyi aç; düşük erime noktalı lehim içinde bizmut olur, dumanını soluma, iş bitince ellerini yıka.',
            '**Plastik parçaları koru:** Soketin yanındaki mikrofon, kamera, ekran kablosu yuvası plastiktir ve 250 °C üzerinde erir. Kapton bant ve folyo ile kapat.',
          ],
        },
        {
          box: 'warn',
          text: 'Soketi bozuk cihazı “kabloyu açılı tutarak” ya da soketi bantlayarak şarj etmeye devam etme ve müşteriye de önerme. Gevşek temas her kopmada kıvılcım ve ısı üretir; yanmış soket plastiği ve yakında duran lityum batarya kötü bir ikilidir.',
        },
      ],
    },
    {
      id: 'teshis',
      title: 'Teşhis: adım adım ölçüm',
      blocks: [
        {
          p: 'Teşhisin amacı üç soruyu cevaplamaktır: Arıza kablo/adaptörde mi, sokette mi, yoksa soketin arkasındaki devrede mi? Soket arızalıysa sorun kir mi, lehim mi, ped mi, pin mi? Soketin arkasında bir kısa devre veya bozuk direnç var mı?',
        },
        { h: '1. Kir ve tüy temizliği (teşhisin parçası)' },
        {
          steps: [
            'Cihazı kapat, bataryası ayrılabiliyorsa ayır.',
            'Plastik ya da ahşap kürdanın ucunu hafifçe yassılt. Micro-B’de dil üsttedir, cebin altını; Type-C’de dil ortadadır, dilin **üstünü ve altını** ayrı ayrı sıyır. Dili zorlama, kırılırsa soket değişir.',
            'Kürdanı cebin dibine kadar sok ve dışarı doğru “kaşıkla”. Genellikle sıkışmış gri bir keçe çıkar.',
            'Köpük uçlu çubuğu izopropil alkolle ıslat, cebin içini sil, 5 dakika kurumaya bırak.',
            'Kabloyu tak: “tık” sesiyle tam oturuyor mu? Oturuyorsa şarjı yeniden dene. Çoğu arıza burada biter.',
          ],
        },
        { h: '2. USB güç ölçerle ölçüm' },
        { fig: FIG_METER, caption: 'Şekil 2 — Üstte USB ölçerin bağlanışı: adaptör → ölçer → kablo → cihaz. Altta Type-C CC hattı: adaptördeki Rp yukarı çekme direnci ile cihazdaki 5,1 kΩ Rd bir bölücü oluşturur; CC gerilimi adaptörün ne kadar akım verebileceğini bildirir.' },
        {
          p: 'Ölçeri adaptörle kablo arasına tak. Cihaz boşken (batarya %20–50) şarj akımı belirgin olur. Fişe dokunmadan bekle, sonra fişi çok hafif oynat ve ekrandaki akımı izle. Sağlam sokette akım fiş oynasa da sabit kalır; arızalı sokette sıfıra düşüp geri gelir. Ölçerin gösterdiği gerilim **adaptör tarafındaki** gerilimdir; cihaz içindeki gerilimi görmek için şarj entegresinin giriş kondansatöründe multimetreyle ölçmen gerekir.',
        },
        {
          table: {
            head: ['Ölçüm', 'Sağlam', 'Arızalı ve anlamı'],
            rows: [
              ['Şarj akımı (boş cihaz, 5 V adaptör)', '0,8–2,5 A, sabit', '0,00 A: VBUS/GND teması yok ya da CC sorunu; 0,1–0,3 A: yalnız varsayılan akım kipinde'],
              ['Fiş oynatılınca akım', 'Değişmez', 'Sıfıra düşüp geri gelir: lehim çatlağı, gevşek pin, kir'],
              ['Ölçer gerilimi yük altında', '4,9–5,1 V', '4,5 V altı: adaptör ya da kablo zayıf; ölçer–cihaz arası değil'],
              ['Cihaz içi VBUS (giriş kondansatöründe)', 'Ölçerden en fazla 0,2–0,3 V düşük', '0,5 V’tan fazla düşük: soket kontak direnci yüksek'],
              ['Type-C CC gerilimi (ölçer gösteriyorsa)', '0,4 / 0,9 / 1,7 V (adaptöre göre)', '0 V: Rd yok/kopuk; 5 V’a yakın: CC açık ya da Rd kopuk'],
              ['Soket sıcaklığı (10 dk şarj)', 'Elle ılık, < 45 °C', '> 60 °C: kontak direnci ya da kısmi kısa devre'],
            ],
          },
        },
        { h: '3. Multimetreyle ölçüm (cihaz kapalı, batarya ayrık)' },
        {
          steps: [
            '**VBUS–GND kısa devre kontrolü:** Multimetreyi direnç kipine al. Kırmızı probu VBUS’a (micro-B’de 1 numaralı pin; Type-C’de A4/A9/B4/B9 — pratikte giriş kondansatörünün + ucu), siyahı GND’ye (soket gövdesi) koy. Sağlam bir cihazda birkaç kΩ ile yüzlerce kΩ arası, zamanla yükselen bir değer görürsün (kondansatör şarj oluyor). 0–5 Ω ve bip → VBUS hattında kısa devre: TVS diyot, koruma entegresi ya da kondansatör kısa devresi. Önce onu bul, sonra soketi değiştir.',
            '**Diyot kipinde VBUS:** Kırmızı probu GND’ye, siyahı VBUS’a koy (ters yön). Birçok kartta 0,4–0,7 V görürsün; bu, koruma diyotlarının ve entegrenin iç diyodunun ileri gerilimidir. 0,00–0,05 V → kısa devre.',
            '**Pin–ped sürekliliği:** Süreklilik kipinde bir probu soketin pin ucuna (fişin değdiği yer, ince iğne prob şart), diğerini o pinin bağlı olduğu ilk parçaya (kondansatör, direnç, entegre bacağı) koy. Bip ve 0,1–0,5 Ω normal. OL ya da fişi zorlarken değişen değer → pin–ped ya da ped–yol kopuk.',
            '**Type-C CC dirençleri:** Direnç kipinde CC1–GND ve CC2–GND ölç. Basit (PD’siz) cihazlarda her ikisi **5,1 kΩ** (±%10) çıkar. PD destekli cihazlarda CC hatları bir PD entegresine gider ve direnç kipinde 5,1 kΩ yerine daha karışık değerler görebilirsin; bu durumda üreticinin ölçüm referansına ya da sağlam bir karta bakarak karşılaştır.',
            '**Gövde (shell) – GND:** Soket gövdesi ile kartın GND’si arası 0–1 Ω olmalı. Daha yüksekse tırnak lehimleri kopmuştur; bu hem mekanik gevşeklik hem de gürültü demektir.',
            '**D+/D− kontrolü (veri sorunu):** Diyot kipinde, kırmızı GND’de, siyah D+ ve D−’de: sağlam hatta 0,5–0,7 V benzer değerler. Biri OL, diğeri 0,6 V ise o hat kopuktur.',
          ],
        },
        {
          table: {
            head: ['Kaynak Rp (5 V’a)', 'Değer', 'Cihaz takılıyken CC gerilimi'],
            rows: CC_ROWS.concat([['Rd yok (cihaz tanınmıyor)', '—', 'Kaynak VBUS vermez: 0 V']]),
          },
        },
        {
          box: 'note',
          title: 'Type-C’de 5,1 kΩ neden önemli?',
          text: 'Type-C adaptörler ve C-C kablolar, karşı tarafta bir “alıcı” (sink) olduğunu CC hattındaki 5,1 kΩ Rd direncinden anlar. Rd yoksa veya kopuksa güvenli adaptör VBUS’a 5 V **vermez**. Bu yüzden ucuz cihazlar A-C kabloyla şarj olur (A ucunda 5 V hep vardır) ama C-C kabloyla hiç şarj olmaz. Tamirde bu belirtiyi görürsen ilk bakacağın yer CC dirençleridir.',
        },
        { h: '4. Karar ağacı' },
        { fig: FIG_TREE, caption: 'Şekil 3 — Şarj soketi arızasında karar ağacı: önce kablo/adaptör, sonra temizlik, sonra mekanik kontrol ve en son ölçerle akım/gerilim.' },
        { fig: FIG_DROP, caption: `Şekil 4 — Soket kontak direncine göre cihaza ulaşan gerilim (kablo direnci ${fmt(RCAB, 2)} Ω kabul edildi). 2 A’de yalnız 0,4 Ω’luk bir kontak direnci, gerilimi şarj entegresinin alt sınırının altına çeker.` },
        {
          example: {
            title: 'Örnek 1 — Aşınmış soketin ısınması',
            q: `Bir tablet 5 V, ${I1} A ile şarj oluyor. Kablonun gidiş-dönüş direnci ${fmt(RCAB, 2)} Ω. Yeni bir sokette VBUS ve GND kontaklarının toplam direnci ${fmt(RC_OK * 1000, 0)} mΩ, aşınmış sokette ise ${fmt(RC_BAD, 1)} Ω. Cihaza ulaşan gerilimi ve sokette ısıya dönüşen gücü bul.`,
            given: [`I = ${I1} A`, `R<sub>kablo</sub> = ${fmt(RCAB, 2)} Ω`, `R<sub>yeni</sub> = ${fmt(RC_OK, 2)} Ω`, `R<sub>aşınmış</sub> = ${fmt(RC_BAD, 1)} Ω`],
            steps: [
              `Yeni soket: V = 5 − ${I1} · (${fmt(RC_OK, 2)} + ${fmt(RCAB, 2)}) = **${fmt(V_OK, 2)} V**. Sokette ısı: P = I² · R = ${I1}² · ${fmt(RC_OK, 2)} = ${fmt(P_OK, 2)} W — fark edilmez.`,
              `Aşınmış soket: V = 5 − ${I1} · (${fmt(RC_BAD, 1)} + ${fmt(RCAB, 2)}) = **${fmt(V_BAD, 2)} V**. Bu değer şarj entegresinin çoğu için alt sınırın (≈ 4,4 V) altındadır; entegre akımı kısar ya da şarjı keser.`,
              `Aşınmış sokette ısı: P = ${I1}² · ${fmt(RC_BAD, 1)} = **${fmt(P_BAD, 1)} W**. Bu güç birkaç milimetreküplük kontak bölgesinde açığa çıkar; plastik yumuşar, kararır.`,
            ],
            result: `Kontak direncindeki ${fmt(RC_BAD / RC_OK, 0)} katlık artış, sokette ${fmt(P_BAD / P_OK, 0)} kat fazla ısı demektir. “Isınan ve yavaş şarj eden soket” aynı arızanın iki yüzüdür.`,
          },
        },
        {
          example: {
            title: 'Örnek 2 — CC geriliminden adaptörü anlamak',
            q: `Type-C bir cihaz ${RP_EX} kΩ Rp’li bir adaptöre bağlı. CC1–GND arasında ne ölçmelisin? Ölçtüğün değer 0,02 V ise ne düşünürsün?`,
            given: [`V = 5 V, Rp = ${RP_EX} kΩ, Rd = ${fmt(RD, 1)} kΩ`],
            steps: [
              `Bölücü: V<sub>CC</sub> = 5 · Rd / (Rp + Rd) = 5 · ${fmt(RD, 1)} / (${RP_EX} + ${fmt(RD, 1)}) = **${fmt(VCC_EX, 2)} V**. Bu, “3 A verebilirim” anlamına gelir.`,
              'Kablo ters takılınca aynı ölçüm CC2’de görülür; CC1 o zaman ≈ 0 V çıkar. Bu yüzden iki yönde de ölç.',
              'İki yönde de 0,02 V ise CC hattı GND’ye kısa devredir (oksit köprüsü, ezilmiş pin) ya da Rd yerine çok küçük bir direnç vardır. Adaptör böyle bir hatta da VBUS’u açmayabilir.',
            ],
            result: `Beklenen değer ${fmt(VCC_EX, 2)} V. ≈ 0 V her iki yönde → CC kısa devresi ya da adaptör beslemesi yok; önce soket içini ve CC pinlerinin GND’ye direncini kontrol et.`,
          },
        },
      ],
    },
    {
      id: 'tamir',
      title: 'Tamir: adım adım',
      blocks: [
        {
          p: 'Temizlik işe yaramadıysa üç tamir düzeyi vardır: **(1)** soketi yerinde yeniden lehimlemek (tırnaklar ve pinler çatlaksa), **(2)** soketi değiştirmek (pinler eğik, dil kırık, kontaklar aşınmışsa), **(3)** kalkmış pedleri onarıp soketi değiştirmek. Birçok telefonda soket ayrı bir küçük kart (şarj kartı, alt kart) üzerindedir; böyle cihazlarda soketi sökmek yerine bütün alt kartı değiştirmek daha hızlı ve güvenilirdir.',
        },
        { h: 'Düzey 1: yeniden lehimleme' },
        {
          steps: [
            'Kartı tut, lupla tırnakların ve pinlerin lehim halkalarına bak. Halka çatlağı genellikle tırnak ile lehim arasında ince siyah bir çizgi olarak görünür (bkz. **Soğuk ve çatlak lehim**).',
            'Eski lehime jel flux sür. Tırnakları **370 °C**, daha geniş uçla, her biri 3–4 saniye ısıt ve az miktar taze lehim ekle. Tırnak delikleri büyük bakır alanlara bağlıdır, soğuk ucu sevmez.',
            'Pinleri ince uçla, **320–340 °C**, flux üzerinde uçu pinler boyunca sürükleyerek tazele. Lehim telini doğrudan pinlerin üstüne değdirme; köprü oluşur.',
            'Köprü olduysa fitili flux’la ıslat, köprünün üstüne koy, havyayı üstten bastır, 2 saniye sonra fitili kaldır.',
            'Flux artığını izopropil alkol ve fırçayla temizle; flux artığı nemi tutar ve CC/VBUS arasında sızıntı yolu açar.',
          ],
        },
        { h: 'Düzey 2: soketi değiştirme' },
        { h: 'Doğru yedek parçayı seç' },
        {
          table: {
            head: ['Özellik', 'Neye bakılır', 'Neden önemli'],
            rows: [
              ['Pin sayısı', 'Micro-B 5 pin; Type-C 6, 16 ya da 24 pin', '6 pinli Type-C yalnız şarj içindir (veri yok); 16 pin USB 2.0 veri; 24 pin USB 3.x'],
              ['Montaj', 'SMD, THT tırnaklı, yarı gömülü (mid-mount), dikey', 'Kart kalınlığı ve kasa deliğinin yüksekliği tutmalı'],
              ['Tırnak düzeni', 'Tırnak sayısı ve aralığı (mm)', 'Tırnaklar delik ayak izine birebir uymalı; uymazsa mekanik dayanım biter'],
              ['Dış ölçüler', 'Genişlik, derinlik, kart yüzeyinden yükseklik', 'Kasadaki açıklığa hizalanmazsa fiş zorlanır'],
              ['Akım sınıfı', 'Type-C genellikle 3 A ya da 5 A', 'Hızlı şarjlı cihazlarda düşük akım sınıflı soket ısınır'],
              ['Kaplama', 'Altın kaplamalı kontak (µm)', 'İnce kaplama hızlı aşınır'],
              ['DC jak', 'İç pim çapı (2,0 / 2,1 / 2,5 mm), dış çap (5,5 mm), akım', 'Yanlış pim çapı gevşek temas ya da hiç oturmama demektir'],
            ],
          },
        },
        {
          steps: [
            '**Hazırlık:** Bataryayı ayır, kartı tutucuya al. Soketin yakınındaki plastik konnektörleri, mikrofon ve titreşim motorunu kapton bant ve folyo ile koru.',
            '**Düşük erime noktalı lehimle sulandır:** Her pinin ve tırnağın üzerine bol flux sür, düşük erime noktalı lehimi havyayla eski lehimin üstüne ekle. Karışım ≈ 140–180 °C’de eriyen bir alaşım olur; sökme sıcaklığı ve süresi büyük ölçüde düşer, pedler daha az zorlanır.',
            '**THT tırnaklar:** Kartın arkasından her tırnağı havyayla ısıtıp lehim pompasıyla ya da fitille boşalt. Tırnağın deliğe hâlâ yapışık olup olmadığını cımbızla hafif oynatarak kontrol et.',
            '**Sıcak hava:** 340–360 °C, orta-düşük hava akışı (küçük parçaları uçurmasın), dar uç, soketten 1–2 cm yukarıda dairesel hareket. 20–40 saniyede lehim erir. Cımbızla **dik yukarı** kaldır; asla yana zorlama. Zorluyorsan lehim henüz erimemiştir, ped kopar.',
            '**Pedleri temizle:** Flux ve fitille pedleri düzleştir, sonra lehim karışımının tamamını al ve pedlere az miktarda taze kurşunsuz (ya da kurşunlu tamir) lehim ver. Düşük erime noktalı lehimin kalıntısı bırakılırsa yeni eklem zayıf ve kırılgan olur.',
            '**Ped kontrolü:** Lupla bak, her pedin yerinde olduğunu ve yoluna bağlı olduğunu süreklilikle doğrula. Kalkmış ped varsa düzey 3’e geç.',
            '**Yeni soketi yerleştir:** Pedlere ince flux tabakası sür. Soketi tırnakları deliklere girecek şekilde oturt; kartın kenarı ile soket ağzının hizasını kasaya göre kontrol et.',
            '**Önce tırnakları lehimle:** Soketi parmağınla ya da cımbızla bastırarak en az iki tırnağı lehimle. Böylece soket kaymaz ve pinlere yük binmez.',
            '**Sonra pinleri lehimle:** Sürükleme (drag) lehimleme ya da sıcak havayla yeniden akıtma (reflow). Lupla köprü ve eksik pin kontrolü yap.',
            '**Tırnakları ankrajla:** Kart arkasından çıkan tırnak uçlarını bol ve iç bükey lehimle doldur. SMD tırnaklı soketlerde tırnağın yanına bir damla ek lehim, ince bir tel parçasıyla tırnağı yakındaki GND alanına bağlamak ya da tırnak çevresine az miktarda epoksi/UV lak sürmek mekanik dayanımı artırır (epoksiyi pinlere bulaştırma).',
            '**Temizlik:** Bütün flux artığını izopropil alkolle temizle, kurumaya bırak.',
          ],
        },
        {
          box: 'tip',
          title: 'Mekanik yükü kim taşıyor?',
          text: 'İyi bir soket tamirinin ölçüsü, fişi takıp hafifçe yukarı-aşağı bükerken soket gövdesinin **hiç** oynamamasıdır. Gövde oynuyorsa yükü pinler taşıyordur ve birkaç hafta içinde arıza geri gelir. Tırnak lehimine cimri davranma.',
        },
        { h: 'Düzey 3: kalkmış ped onarımı' },
        {
          steps: [
            'Kopan pedin gittiği yolu kart üzerinde izle; yeşil lakı (solder mask) neşter ya da cam elyaf kalemle 1–2 mm kazı, bakır parlasın.',
            'Bakırı kalayla, 0,1–0,2 mm emaye telin ucunu da kalayla (vernik havya ısısında yanar).',
            'Teli yoldan sokete pinin geleceği yere kadar uzat; pinle tel ucunu lehimle. VBUS ve GND için tek tel yetmez; 2–3 paralel tel ya da kalın tel kullan.',
            'Teli ve kazınmış bölgeyi UV lakla kapla, UV lambayla kürle. Böylece tel titreşimle kopmaz ve kısa devre yapmaz.',
            'Ayrıntı için bkz. **Kopmuş yol ve kalkmış ped**.',
          ],
        },
        { h: 'DC jak ve kart-kart konnektörler' },
        {
          list: [
            '**DC jak:** Çoğunlukla THT’dir. Bacak lehimlerinde halka çatlağı sık olur; çözüm kartın arkasından lehim pompasıyla boşaltıp yeniden bol lehimlemektir. Orta pim gevşemişse jak değişir. Jakın kasaya vidalı ya da tırnaklı bir tutucusu varsa onu mutlaka yerine tak; kart tek başına fişin kaldıraç kuvvetini taşıyamaz.',
            '**Kart-kart (board-to-board) konnektör:** Telefon ve tabletlerde batarya, ekran ve şarj kartı bu ince konnektörlerle bağlanır. Düşmeden sonra konnektör yarı yarıya çıkabilir: spatulayla sök, lupla pinlere bak, izopropil alkolle temizle, dik bastırarak “tık” sesiyle oturt. Pin ezilmişse konnektör sıcak havayla değiştirilir; çok ince adımlı olduğu için deneyim ve mikroskop ister.',
            '**FFC/FPC yassı kablo yuvası:** Kilidi (kapak) aç, kabloyu tam derinliğe sür, kilidi kapat. Kablo ucunda çizik ya da kırık iz varsa kablo değişir; kilit kırıksa yuva değişir.',
          ],
        },
        {
          box: 'mistake',
          title: 'Bacaklara sıcak hava tutup yana çekmek',
          text: 'Lehim tam erimeden cımbızla yana çekilen soket, en az bir pedi beraberinde götürür. Sabırlı ol, düşük erime noktalı lehim kullan ve soketi yalnız **dik yukarı** kaldır.',
        },
      ],
    },
    {
      id: 'test',
      title: 'Tamirden sonra test',
      blocks: [
        {
          steps: [
            '**Enerji vermeden önce:** VBUS–GND direncini yeniden ölç. Lehim köprüsü varsa burada yakalarsın; 0 Ω çıkarsa adaptör takma.',
            '**CC dirençleri:** Type-C’de CC1–GND ve CC2–GND, PD’siz cihazda 5,1 kΩ civarında olmalı. Komşu pinler (CC–VBUS, SBU–VBUS) arasında OL görmelisin; burada bir köprü, 20 V PD gerilimini veri hattına taşıyıp entegreyi yakar.',
            '**Akım sınırlı ilk deneme:** Batarya ayrıkken ya da bağlıyken ayarlı güç kaynağını 5,0 V, **0,5 A** sınıra ayarla ve bir USB test kablosuyla soketten ver. Kaynak hemen akım sınırına (CC kipi) düşüyorsa kısa devre var demektir, dur.',
            '**USB ölçerle normal şarj:** Kendi adaptörünle şarj et. Akım, tamirden önceki sağlam değerine (0,8–2,5 A) ulaşmalı. Fişi yukarı-aşağı, sağa-sola hafifçe oynat: akım **sabit** kalmalı.',
            '**Her iki yön (Type-C):** Fişi ters çevirip tak; iki yönde de aynı akımı görmelisin. Bir yönde çalışıp diğerinde çalışmıyorsa CC1 ya da CC2 pinlerinden biri lehimsiz kalmıştır.',
            '**Veri:** Bilgisayara bağla; cihaz tanınıyor mu, dosya aktarımı kesiliyor mu?',
            '**Isınma:** 15–20 dakika tam akımda şarj et, soketi ve çevresini parmakla ya da termometreyle kontrol et. 45 °C üzeri ısınma, kontaklarda ya da lehimde hâlâ bir direnç olduğunu gösterir.',
            '**Mekanik kontrol:** Fişi 10–20 kez tak-çıkar; her seferinde tok bir “tık” sesi gelmeli, gövde oynamamalı.',
          ],
        },
        {
          table: {
            head: ['Test', 'Geçer', 'Kalır'],
            rows: [
              ['VBUS–GND direnci', 'kΩ düzeyinde, yükselen', '< 10 Ω'],
              ['Akım sınırlı 5 V, 0,5 A', 'Akım 0,1–0,5 A, gerilim 5 V’ta kalıyor', 'Gerilim çöküyor, kaynak sınırda'],
              ['Şarj akımı', 'Önceki sağlam değerde, sabit', 'Oynatınca değişiyor'],
              ['Type-C iki yön', 'İki yönde aynı', 'Bir yönde yok'],
              ['20 dk şarj sonrası sıcaklık', '< 45 °C', '> 60 °C ya da koku'],
            ],
          },
        },
        {
          calc: {
            title: 'Soket ve kablodaki gerilim düşümü',
            inputs: [
              { k: 'v', label: 'Adaptör gerilimi', v: 5, unit: 'V' },
              { k: 'i', label: 'Şarj akımı', v: 2, unit: 'A' },
              { k: 'rc', label: 'Soket kontak direnci (gidiş+dönüş)', v: 60, unit: 'mΩ' },
              { k: 'rk', label: 'Kablo direnci (gidiş+dönüş)', v: 250, unit: 'mΩ' },
            ],
            out: (v) => {
              const V = Number(v.v);
              const I = Number(v.i);
              const rc = Number(v.rc) / 1000;
              const rk = Number(v.rk) / 1000;
              if (!(V > 0) || !(I > 0) || !(rc >= 0) || !(rk >= 0)) return 'Gerilim ve akım sıfırdan büyük, dirençler sıfır ya da pozitif olmalı.';
              const vd = V - I * (rc + rk);
              const pc = I * I * rc;
              if (vd <= 0) return `Bu dirençlerle ${fmt(I, 1)} A akamaz: düşüm adaptör gerilimini aşıyor. Kontak ya da kablo direnci çok yüksek.`;
              let note = '';
              if (pc > 1) note = ' **Sokette 1 W üzeri ısı: plastik yumuşar, soket değişmeli.**';
              else if (pc > 0.3) note = ' Sokette belirgin ısınma olur; kontakları temizle ya da soketi değiştir.';
              else note = ' Soketteki ısı kabul edilebilir.';
              const ok = V <= 5.5 ? (vd >= 4.4 ? 'Şarj entegresi için yeterli (≥ 4,4 V).' : 'Şarj entegresi akımı kısar ya da şarjı keser (< 4,4 V).') : 'Yüksek gerilimli (PD/QC) şarjda düşüm oranı daha önemsiz kalır.';
              return `Cihaza ulaşan gerilim: **${fmt(vd, 2)} V** (düşüm ${fmt(V - vd, 2)} V). Sokette ısı: **${fmt(pc, 2)} W**, kabloda ${fmt(I * I * rk, 2)} W. ${ok}${note}`;
            },
          },
        },
      ],
    },
    {
      id: 'onleme',
      title: 'Önleme, sık hatalar ve ne zaman tamir edilmez',
      blocks: [
        {
          box: 'mistake',
          title: 'Metal iğneyle soket temizlemek',
          text: 'Toplu iğne ya da SIM iğnesi soket pinlerinin altın kaplamasını çizer, dili eğer ve cihaz bataryalıysa VBUS–GND arasında anlık kısa devre yapabilir. Plastik ya da ahşap kürdan kullan.',
        },
        {
          box: 'mistake',
          title: 'Soketi değiştirip VBUS kısa devresini atlamak',
          text: 'Kısa devre bir TVS diyot ya da koruma entegresi yüzünden şarj gelmiyorsa yeni soket hiçbir şey çözmez; üstelik müşteriye “soketi değiştirdim” dedikten sonra arıza sürer. Sökmeden önce VBUS–GND direncini ölç.',
        },
        {
          box: 'mistake',
          title: 'Yalnız pinleri lehimleyip tırnakları boş bırakmak',
          text: 'Pinler mekanik yük taşımak için tasarlanmadı. Tırnaksız lehimlenen soket ilk düşmede ya da ilk yana çekişte pedleriyle birlikte kopar.',
        },
        {
          box: 'mistake',
          title: 'Fazla sıcak hava ve uzun süre',
          text: '420 °C ve tam hava akışıyla 2 dakika ısıtılan kartta pedler kalkar, kart katmanları ayrılır (kabarma), yandaki plastik konnektörler erir. Düşük erime noktalı lehim ve sabır, yüksek sıcaklıktan daha etkilidir.',
        },
        {
          box: 'mistake',
          title: 'Type-C’de CC hattını unutmak',
          text: 'Soketi değiştirip yalnız VBUS ve GND’yi lehimleyen (ya da 6 pinli “yalnız şarj” soket takan) tamirci, C-C kabloyla şarjın neden olmadığını anlayamaz. CC1/CC2 lehimleri ve 5,1 kΩ dirençler şarjın parçasıdır.',
        },
        { h: 'Tamir mi, değişim mi?' },
        {
          table: {
            head: ['Durum', 'Karar', 'Gerekçe'],
            rows: [
              ['Soket içinde tüy/kir', 'Temizle', 'Parça değişmeden çözülür, 5 dakikalık iş'],
              ['Ayrı şarj kartı (alt kart) olan telefon', 'Alt kartı değiştir', 'Hızlı, mikrofon ve titreşim motoru da yenilenir, ana kart riske girmez'],
              ['Soket ana kartta, pedler sağlam', 'Soketi değiştir', 'Doğru araçla 20–40 dakikalık iş'],
              ['Birden çok ped ve iç katman yolu kopuk', 'Genellikle ekonomik değil', 'Köprü tellerle yapılabilir ama dayanım ve güvenilirlik düşer'],
              ['Soket bölgesi sıvıdan ağır korozyonlu', 'Önce korozyon tamiri', 'Soket değişse bile çevre yollar çürümüşse arıza döner'],
              ['DC jak, kasada tutucusu kırık', 'Jak + tutucu (gerekirse yapıştırma) onarımı', 'Tutucu olmadan yeni jak da kısa sürede gevşer'],
            ],
          },
        },
        { h: 'Bakım ve kullanım önerileri' },
        {
          list: [
            'Müşteriye cebe koymadan önce soketi aşağı bakacak şekilde tutmasını ve 2–3 ayda bir plastik kürdanla temizlemesini öner.',
            'Kablo takılıyken cihazı yatakta, kucakta kullanmak fişe kaldıraç kuvveti uygular. Dirsekli (90°) kablo bu yükü azaltır.',
            'Fişi kablosundan değil, başlığından tutarak çek.',
            'Metal kılıfı ezilmiş, ucu oynayan ucuz kabloları at; yeni soketi bozan çoğunlukla bunlardır.',
            'Manyetik uçlu adaptörler soketi korur ama kalitesiz olanları CC hattını yanlış sonlandırabilir; tanınan, doğru 5,1 kΩ sonlandırması olan ürünleri öner.',
            'Islak sokete asla şarj kablosu takma; cihaz “sıvı algılandı” diyorsa kurumasını bekle.',
          ],
        },
        {
          box: 'life',
          text: 'Kablosuz şarjlı telefonlarda soket arızası olan müşteriye geçici çözüm olarak kablosuz şarjı hatırlatabilirsin; ama veri aktarımı ve hızlı şarj için soket yine de onarılmalıdır.',
        },
      ],
    },
    {
      id: 'ozet',
      title: 'Özet ve kendini sına',
      blocks: [
        {
          recap: [
            'Soket arızasının en sık nedeni tüy/kir ve mekanik yorulmadır; sökmeden önce plastik kürdan ve izopropil alkolle temizlik dene.',
            'USB güç ölçerle akımı izle: fiş oynatılınca akım değişiyorsa temas ya da lehim sorunu vardır.',
            'Sökmeden önce VBUS–GND kısa devresini ölç; kök neden TVS diyot, koruma entegresi ya da kondansatör olabilir.',
            'Type-C cihazda CC1 ve CC2 hatlarında 5,1 kΩ Rd dirençleri olmalıdır; yoksa C-C kabloda adaptör 5 V vermez.',
            'Kontak direncindeki küçük artış büyük akımda ciddi ısı ve gerilim düşümü doğurur (P = I² · R).',
            'Sökmede düşük erime noktalı lehim ve dik kaldırma, takmada önce tırnaklar, sonra pinler.',
            'Kalkmış pedi emaye tel ve UV lakla onar; güç pinleri için birden çok tel kullan.',
            'Tamirden sonra akım sınırlı besleme, iki yön testi, ısınma ve tak-çıkar dayanımı kontrolü yap.',
          ],
        },
        {
          check: [
            { q: 'Kablo belli bir açıda tutulunca şarj oluyor. Söküme geçmeden önce ilk iki adımın ne olmalı?', a: 'Sağlam bir kablo ve adaptörle denemek, sonra soketin içini lup ve ışıkla inceleyip plastik kürdan ve izopropil alkolle temizlemek.' },
            { q: 'Type-C bir cihaz A-C kabloyla şarj oluyor ama C-C kabloyla hiç olmuyor. En olası neden nedir?', a: 'CC hatlarındaki 5,1 kΩ Rd dirençlerinden biri ya da ikisi eksik, kopuk veya lehimsiz; C ucu olan adaptör alıcıyı algılamadığı için VBUS vermez.' },
            { q: 'Cihaz takılıyken CC–GND arası 1,69 V ölçüyorsun. Bu neyi gösterir?', a: '10 kΩ Rp’li, 3 A verebilen bir Type-C kaynağa bağlı olunduğunu ve cihazın 5,1 kΩ Rd’sinin sağlam olduğunu.' },
            { q: 'Sökmeye başlamadan önce VBUS–GND arasında 0,3 Ω ölçüyorsun. Ne yaparsın?', a: 'Soketi değiştirmeden önce VBUS hattındaki kısa devreyi (TVS diyot, koruma entegresi, kondansatör) bulurum; aksi hâlde yeni soket şarj sorununu çözmez.' },
            { q: '2 A şarjda soketin kontak direnci 0,4 Ω olursa sokette ne kadar ısı açığa çıkar?', a: 'P = I² · R = 2² · 0,4 = 1,6 W; küçük bir hacimde bu ciddi ısınma demektir.' },
            { q: 'Yeni soketi takarken neden önce tırnakları lehimlemelisin?', a: 'Soket yerine sabitlenir, kaymaz; mekanik yükü tırnaklar taşır ve ince pinler ile pedler zorlanmaz.' },
            { q: 'Düşük erime noktalı lehim neden kullanılır ve iş bitince ne yapılmalıdır?', a: 'Eski lehimi düşük sıcaklıkta eritip pedleri az ısıtarak sökmek için; iş bitince kalıntısı tamamen temizlenip pedlere normal lehim verilmelidir, aksi hâlde eklem zayıf olur.' },
            { q: 'Tamirden sonra Type-C fiş bir yönde çalışıyor, ters çevrilince çalışmıyor. Neye bakarsın?', a: 'CC1 ya da CC2 pinlerinden birinin lehimine ve o hattaki 5,1 kΩ direncin sürekliliğine; ayrıca o yöndeki VBUS/GND pinlerinin lehimine.' },
          ],
        },
      ],
    },
  ],
};
