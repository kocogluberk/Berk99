// Tamir Atölyesi — Kopuk güç kablosu ve fiş
import { svg, wire, line, text, small, tick, meter } from './draw.js';
import { plot } from '../lessons/kit.js';
const fmt = (v, d = 1) => v.toFixed(d).replace('.', ',');

// ---------------------------------------------------------------- hesaplanan değerler
const RHO = 0.0175; // bakır, Ω·mm²/m
const rCore = (L, A) => (RHO * L) / A; // tek damar direnci (Ω)
// Esnek kablo (H05VV-F tipi) yaklaşık taşıma akımları, A
const AMP = { 0.5: 3, 0.75: 6, 1: 10, 1.5: 16, 2.5: 25 };
// Örnek 1: 2000 W ısıtıcı
const P1 = 2000;
const U1 = 230;
const I1 = P1 / U1;
const L1 = 3;
const dV10 = 2 * rCore(L1, 1) * I1;
const dV15 = 2 * rCore(L1, 1.5) * I1;
const Pw075 = I1 * I1 * 2 * rCore(L1, 0.75); // 0,75 mm² kabloda ısı
const Pw15 = I1 * I1 * 2 * rCore(L1, 1.5);
// Örnek 2: koruma iletkeni (PE) sürekliliği ve yalıtım
const Lpe = 2;
const Rpe = rCore(Lpe, 0.75);
const Rpemeas = 0.35;
const Riso = 0.8e6;
const Ileak = (230 / Riso) * 1000; // mA
// Örnek 3: USB kablosu
const awg28 = 0.081; // mm²
const awg24 = 0.205;
const Lusb = 1;
const Iusb = 2;
const loop28 = 2 * rCore(Lusb, awg28);
const loop24 = 2 * rCore(Lusb, awg24);
const dv28 = loop28 * Iusb;
const dv24 = loop24 * Iusb;
// Kısmi kopukluk: 0,75 mm² damarın 24 telinden 20’si kopuk
const strands = 24;
const broken = 20;
const Aleft = (0.75 * (strands - broken)) / strands;

// ---------------------------------------------------------------- şekiller
const figAnatomy = svg(
  [
    // fiş gövdesi
    `<rect class="sk-s" x="20" y="60" width="70" height="60" rx="8"/>`,
    `<path class="sk-s" d="M20 78 H6 M20 102 H6"/>`,
    text(55, 94, 'fiş'),
    // gerilme önleyici (konik)
    `<path class="sk-s" d="M90 72 L150 82 V98 L90 108 Z"/>`,
    small(120, 128, 'gerilme önleyici'),
    // kablo dış kılıf
    `<path class="sk-s" d="M150 82 H330 M150 98 H330"/>`,
    `<path class="sk-s hb-dash" d="M330 82 H350 M330 98 H350"/>`,
    // kopma bölgesi
    `<rect class="hb-danger" x="150" y="78" width="60" height="24"/>`,
    small(180, 64, 'kopma bölgesi'),
    small(180, 52, '0 – 15 cm'),
    // kesit
    `<circle class="sk-s" cx="420" cy="90" r="46"/>`,
    `<circle class="hb-fill" cx="420" cy="90" r="46"/>`,
    `<circle class="w-L1" cx="420" cy="68" r="14"/>`,
    `<circle class="w-N" cx="401" cy="101" r="14"/>`,
    `<circle class="w-PEy" cx="439" cy="101" r="14"/>`,
    `<circle class="w-PE" cx="439" cy="101" r="14"/>`,
    small(420, 72, 'L'),
    small(401, 105, 'N'),
    small(439, 105, 'PE'),
    small(510, 152, 'kesit: 3 damar + dış kılıf', 'end'),
    small(510, 168, 'kahverengi L, mavi N, yeşil-sarı PE', 'end'),
    tick(350, 90, 372, 90),
  ].join(''),
  520,
  178,
);

const figFlex = svg(
  [
    // fiş
    `<rect class="sk-s" x="20" y="90" width="60" height="50" rx="6"/>`,
    `<path class="sk-s" d="M20 104 H4 M20 126 H4"/>`,
    small(42, 160, 'fiş'),
    `<path class="sk-s" d="M80 100 L120 108 V122 L80 130 Z"/>`,
    // kablo, eğilen bölge
    `<path class="sk-s" d="M120 108 Q160 104 180 80 M120 122 Q170 120 194 88"/>`,
    `<path class="sk-s" d="M180 80 Q200 50 260 52 H400 M194 88 Q214 66 260 66 H400"/>`,
    `<rect class="hb-danger" x="118" y="96" width="40" height="32"/>`,
    tick(150, 150, 150, 132),
    small(150, 164, 'buradan bük'),
    // ölçü aleti
    meter(250, 150, 'Ω'),
    line([[4, 104], [4, 190], [250, 190], [250, 163]]),
    line([[250, 137], [250, 120], [420, 120], [420, 59]]),
    `<path class="w-L1" d="M400 59 H420"/>`,
    small(444, 50, 'kahverengi', 'start'),
    small(444, 64, 'damar ucu', 'start'),
    small(300, 150, 'sağlam: 0,0x Ω sabit', 'start'),
    small(300, 168, 'arızalı: bükünce OL / dalgalı', 'start'),
    small(4, 206, 'L pimi', 'start'),
  ].join(''),
  520,
  214,
);

// Değiştirilebilir fiş içi (üstten görünüş)
const figPlug = svg(
  [
    `<rect class="sk-s" x="40" y="20" width="400" height="170" rx="18"/>`,
    small(240, 14, 'değiştirilebilir topraklı fiş (iç görünüş)'),
    // pimler
    `<circle class="sk-s" cx="120" cy="60" r="10"/>`,
    `<circle class="sk-s" cx="120" cy="150" r="10"/>`,
    small(92, 64, 'pim', 'end'),
    small(92, 154, 'pim', 'end'),
    // topraklama klipsi
    `<rect class="sk-s" x="60" y="98" width="20" height="24"/>`,
    small(70, 138, 'PE klips'),
    // kablo kelepçesi
    `<rect class="sk-s" x="360" y="80" width="40" height="60"/>`,
    small(380, 160, 'kelepçe'),
    small(380, 174, 'kılıfı sıkar'),
    `<path class="sk-s" d="M400 95 H470 M400 125 H470"/>`,
    small(472, 82, 'dış kılıf', 'end'),
    // damarlar
    wire('L', [[360, 102], [260, 102], [220, 60], [130, 60]]),
    wire('N', [[360, 118], [260, 118], [220, 150], [130, 150]]),
    wire('PE', [[360, 110], [300, 110], [290, 80], [200, 82], [170, 110], [80, 110]]),
    small(230, 50, 'L (kahverengi)'),
    small(230, 172, 'N (mavi)'),
    small(300, 70, 'PE uzun, gevşek'),
  ].join(''),
  500,
  198,
);

// Yüksük sıkma: iyi / kötü kesit
const ferr = (x, label, sub, good) =>
  `<rect class="sk-s" x="${x}" y="40" width="44" height="22"/>` +
  `<path class="sk-s" d="M${x + 44} 36 H${x + 66} V66 H${x + 44}"/>` +
  `<rect class="hb-fill" x="${x + 44}" y="36" width="22" height="30"/>` +
  (good
    ? `<path class="sk-s" d="M${x + 6} 46 H${x + 44} M${x + 6} 51 H${x + 44} M${x + 6} 56 H${x + 44}"/>`
    : `<path class="sk-s" d="M${x + 20} 46 H${x + 44} M${x + 14} 51 H${x + 34} M${x + 4} 56 Q${x - 6} 68 ${x - 12} 74"/>`) +
  `<path class="sk-s" d="M${x + 66} 51 H${x + 120}"/>` +
  `<rect class="${good ? 'hb-zone' : 'hb-danger'}" x="${x}" y="38" width="44" height="26"/>` +
  text(x + 50, 98, label) +
  small(x + 50, 116, sub);
const figFerrule = svg(
  [
    ferr(60, 'doğru', 'teller tam içeride, uç görünür', true),
    ferr(300, 'yanlış', 'dışarıda tel, boş yüksük', false),
    small(82, 30, 'yüksük'),
    small(150, 30, 'yalıtım yakası', 'start'),
    tick(148, 27, 120, 36),
    small(176, 66, 'damar', 'start'),
    small(416, 66, 'damar', 'start'),
    small(250, 140, 'Pense değil, dörtgen ya da altıgen sıkan yüksük pensesi kullan.'),
  ].join(''),
  500,
  150,
);

const ptsDv = (A) => {
  const out = [];
  for (let L = 0; L <= 3; L += 0.05) out.push([L, 2 * rCore(L, A) * Iusb]);
  return out;
};
const figUsb = plot({
  series: [
    { pts: ptsDv(awg28), label: '28 AWG güç damarı', color: '#ef4444' },
    { pts: ptsDv(awg24), label: '24 AWG güç damarı', color: '#22c55e' },
  ],
  x0: 0,
  x1: 3,
  y0: 0,
  y1: 3,
  xlabel: 'kablo uzunluğu (m), 2 A',
  ylabel: 'gerilim düşümü (V)',
  hlines: [{ y: 0.5 }],
  w: 460,
  h: 220,
});

// ---------------------------------------------------------------- anlatım
export default {
  sections: [
    {
      id: 'belirti',
      title: 'Belirtiler ve ilk gözlem',
      blocks: [
        { p: 'Güç kablosu, cihazın en çok hırpalanan parçasıdır: çekilir, bükülür, sandalye ayağının altında ezilir, kapı arasında kalır, fişten değil kablodan tutularak prizden çıkarılır. Bütün bu zorlanma, kablonun **sert bir parçaya girdiği yerde** toplanır: fişin arkasında ve cihaz gövdesindeki gerilme önleyicinin (strain relief, kablo bilezik) hemen dibinde. Burada iletkenin ince telleri her bükülmede biraz daha yorulur ve sonunda kopar. Yukarıdaki **3B tezgâhta** kablonun büküm testiyle ölçülmesini, kısaltılmasını ve fişe doğru bağlanmasını adım adım izleyebilirsin. **🔬 Simülatörde dene** düğmesiyle de kopuk bir iletkeni devrede ölçerek bulabilirsin.' },
        { h: 'Müşteri şikâyeti nasıl gelir?' },
        { list: [
          '"Kabloyu bir yöne çevirince çalışıyor, bırakınca duruyor": iletkenin bir damarı kısmen ya da tamamen kopuk; büküldüğünde uçlar birbirine değiyor.',
          '"Fişin orası ısınıyor", "fişten çıtırtı geliyor", "fişin arkası kararmış": telleri kısmen kopmuş damar, akımın küçük bir kesitten geçmesine ve ısınmaya yol açıyor; ya da fişin içinde gevşek vida.',
          '"Takınca sigorta/kaçak akım rölesi atıyor": kopan tel ucu diğer damara ya da topraklı gövdeye değiyor.',
          '"Dizüstü adaptörünün kablosu adaptörün dibinden soyuldu, şarj gelip gidiyor": alçak gerilim DC kablosunda aynı sorun.',
          '"Telefonu şarj kablosuna takınca yavaş şarj ediyor, kabloyu tutunca hızlanıyor": USB kablosunda güç damarı ya da veri/CC damarı kısmen kopuk.',
        ] },
        { h: 'Gözle ve elle ilk gözlem' },
        { p: 'Cihazı **prizden çek** ve kabloyu baştan sona elinde kaydırarak incele. Dış kılıfta ezik, kesik, erime, sertleşme ve çatlama ara; özellikle fişin ve cihazın girişindeki ilk 15 cm’ye bak. Kopuk bir damar orada çoğu zaman **yumuşak, ince bir nokta** olarak hissedilir: kablo o noktada aşırı kolay bükülür ya da bükülünce keskin bir köşe yapar. Fişin pimlerinde kararma, erime, plastikte kahverengi iz varsa fişin içinde gevşek bağlantı ya da kısmi kopukluk ısı üretmiştir. Kılıfın içinden renkli damar görünüyorsa kablo tamir için değil değişim için adaydır.' },
        { fig: figAnatomy, caption: 'Şebeke kablosunun yapısı: fiş, gerilme önleyici ve kopmanın en sık görüldüğü bölge (fiş ya da cihaz girişinden sonraki ilk 15 cm). Sağda kesit: kahverengi L (faz), mavi N (nötr), yeşil-sarı PE (koruma iletkeni) ve dış kılıf.' },
        { box: 'warn', text: 'Bir kablonun kopuk olduğunu anlamak için onu **prize takılıyken** kıpırdatma. Kopuk uçlar arasında ark oluşur, kablo içten yanar; kısa devrede ısınan tel ve eriyen yalıtım elini yakabilir. Bütün testler enerjisiz ve multimetreyle yapılır.' },
      ],
    },
    {
      id: 'neden',
      title: 'Neden olur?',
      blocks: [
        { p: 'Cihaz kabloları esnek olsun diye tek bir kalın telden değil, onlarca ince telden (örgülü iletken, ör. 0,75 mm² damarda 24 × 0,2 mm) yapılır. İnce teller bükülmeye dayanır ama her büküm, telin yüzeyinde mikro çatlaklar bırakır (yorulma). Esnek kılıf kablonun her yerinde bükülmeyi geniş bir yaya yayar; ama kablo sert bir parçaya (fiş gövdesi, cihaz kasası) girdiği noktada bükülme **tek bir çizgiye** sıkışır. Gerilme önleyicinin görevi, bu geçişi yumuşatıp bükülmeyi birkaç santimetreye yaymaktır. Önleyici yırtılmış, sertleşmiş ya da hiç yoksa teller birkaç ay içinde kopar.' },
        { h: 'Bozulma mekanizmaları' },
        { list: [
          '**Yorulma:** Sürekli aynı noktadan bükülme. Elektrikli süpürge, ütü, saç kurutma makinesi, dizüstü adaptörü, şarj kablosu en sık örneklerdir.',
          '**Çekme:** Fişi kablodan çekmek, kabloyu gergin kullanmak. Gerilme önleyici zayıfsa damarlar vida altından ya da lehimden sökülür.',
          '**Ezilme ve kesilme:** Kapı, sandalye ayağı, mobilya altı. İç yalıtım ezilirse damarlar birbirine yaklaşır; ağır durumda L ile N ya da PE arasında kısa devre.',
          '**Isı:** Kabloyu sıcak bir yüzeye (ocak, ütü tabanı) değdirmek ya da sarılı (makara) kabloyu yüksek akımda kullanmak. PVC yalıtım 70 °C üzerinde yumuşar, uzun sürede sertleşip çatlar.',
          '**Yetersiz kesit:** Isıtıcı gibi yüksek akımlı cihazda ince kablo ya da ince uzatma kablosu. Kablo boyunca ısınır, fiş ve priz kararır.',
          '**Kötü fiş bağlantısı:** Gevşek vida, lehimli tel ucu (aşağıya bak), yetersiz soyulmuş ya da teli dışarıda kalan damar. Temas direnci artar, ısı birikir, plastik kararır.',
          '**UV ve yaşlanma:** Güneşte kalan kablolar sertleşir, kılıf çatlar.',
        ] },
        { h: 'Kısmi kopukluk neden tehlikelidir?' },
        { p: `Tamamen kopuk bir damar sadece cihazı durdurur. Asıl tehlike **kısmi kopukluktur**: 0,75 mm²’lik bir damarın ${strands} telinden ${broken}’si kopmuşsa akım geriye kalan ≈ ${fmt(Aleft, 3)} mm²’den geçer. Isı P = I² · R ile arttığı ve R kesitle ters orantılı olduğu için, o birkaç milimetrelik bölgede birim uzunluk başına ısı ${fmt(0.75 / Aleft, 0)} kat artar. Kopuk tel uçları da birbirine değip ayrıldıkça küçük arklar yapar. Bu yüzden kısmen kopuk kablo ısınır, kararır, kılıfı erir ve yangın başlatabilir. "Çalışıyor ama biraz ısınıyor" bir kablo, tamir edilmesi en acil olandır.` },
        { h: 'Zincirleme arızalar ve kök neden' },
        { table: { head: ['Görülen', 'Olası kök neden', 'Birlikte bak'], rows: [
          ['Fiş arkasında kopma', 'Fişten değil kablodan çekme, sertleşmiş önleyici', 'Prizdeki temas yayları gevşek mi'],
          ['Cihaz girişinde kopma', 'Cihazın kablo etrafına sarılarak saklanması, dar açıyla kullanım', 'Cihaz içi klemens, gerilme kelepçesi'],
          ['Kararmış fiş pimi', 'Gevşek priz, yüksek akım, ince kablo', 'Priz kontakları, kablo kesiti'],
          ['Kablo boyunca ısınma', 'Kesit yetersiz, makarada sarılı kullanım', 'Cihazın akımı, uzatma kablosu'],
          ['Kopma sonrası sigorta atıyor', 'Kopuk tel komşu damara değiyor', 'Cihaz içi sigorta, giriş filtresi'],
        ] } },
        { box: 'note', text: 'Kopan bir kablo cihazın içindeki parçaları da zorlayabilir: kopma anında çıkan ark gerilim sıçraması yaratabilir; gidip gelen enerji, anahtarlamalı güç kaynağının yumuşak kalkış devresini ve sigortasını yorar. Kabloyu değiştirdikten sonra cihazın iç sigortasını ve girişini de kontrol et (bkz. **Sigorta atmış**).' },
      ],
    },
    {
      id: 'hazirlik',
      title: 'Aletler, malzeme ve güvenlik',
      blocks: [
        { table: { head: ['Alet / malzeme', 'Ne için', 'Not'], rows: [
          ['Multimetre (süreklilik, Ω)', 'Damar sürekliliği, kısa devre', 'Bip eşiği genelde 30–50 Ω; düşük Ω değerini de oku'],
          ['Yalıtım ölçer (megger), 500 V DC', 'Yalıtım direnci', 'Yoksa yüksek MΩ kademesi yalnızca kaba fikir verir'],
          ['Kablo sıyırıcı (otomatik ya da ayarlı)', 'Dış kılıf ve damar yalıtımı', 'Teli çentiklemeyen'],
          ['Yan keski', 'Kablo kesme', 'Temiz, dik kesim'],
          ['Yüksük (ferrule) ve yüksük pensesi', 'Örgülü damar ucunu toplamak', 'Kesite uygun yüksük'],
          ['Yedek fiş (değiştirilebilir) / yedek kablo', 'Değişim', 'Akım sınıfı ve toprak durumu aynı olmalı'],
          ['Daralan makaron (ısıyla daralan boru)', 'DC/USB kablo eki', 'Şebekede ek için değil'],
          ['Havya, lehim, flux', 'DC ve USB kablo eki', 'Şebeke vida klemensine lehimli uç takma'],
          ['Tornavida seti (yalıtımlı)', 'Fiş ve klemens vidaları', 'Doğru ucu kullan; vida başını yalama'],
          ['Sıcak hava tabancası / çakmak değil', 'Makaron daraltma', 'Açık alevle makaron eritme'],
        ] } },
        { h: 'İşe başlamadan güvenlik' },
        { steps: [
          'Cihazı **prizden çek**; fişi gözünün önünde, masada tut. Kablo tamirinde en sık kaza, birinin fişi farkında olmadan prize takmasıdır.',
          'Cihazın içinde anahtarlamalı güç kaynağı ya da motor kondansatörü varsa giriş kondansatörleri birkaç saniye gerilim tutabilir. Kablo uçlarında (fiş pimlerinde) gerilim olmadığını multimetreyle doğrula.',
          'Cihazın **koruma sınıfını** öğren: etikette ⏚ toprak işareti ya da iç içe iki kare (□ içinde □, Sınıf II, çift yalıtım) bulunur. Sınıf I cihazlarda PE damarı zorunludur ve hayati önemdedir.',
          'Kablonun kesitini kılıfın üzerindeki yazıdan oku (ör. "3G0,75" = 3 damar, biri yeşil-sarı, 0,75 mm²; "2X1,0" = 2 damar, topraksız, 1,0 mm²).',
          'Tamir boyunca kullanılan yedek parçalar en az orijinal kadar akım ve gerilim sınıfında olmalı.',
        ] },
        { box: 'warn', title: 'Asla yapma', text: 'Kopuk şebeke kablosunu bükerek birleştirip **bantla sarma**: bant zamanla gevşer, ek noktası ısınır ve korumasız iletken açığa çıkar. Toprak damarını (yeşil-sarı) kesip iptal etme ya da L veya N’ye bağlama: cihazın metal gövdesi gerilim altına girer ve kaçak akım rölesi yoksa ölümcül olur. Topraklı cihazın kablosunu topraksız iki damarlı kabloyla değiştirme.' },
      ],
    },
    {
      id: 'teshis',
      title: 'Teşhis: adım adım ölçüm',
      blocks: [
        { p: 'Kablo teşhisi basit görünür ama yanlış yapıldığında hem kopukluğu kaçırırsın hem de tehlikeli bir kabloyu "sağlam" diye geri verirsin. Üç şey ölçeceksin: her damarın **sürekliliği** (kopuk mu), damarlar arası **kısa devre** ve **yalıtım direnci** (kaçak var mı).' },
        { h: '1. Süreklilik ve büküm testi' },
        { steps: [
          'Cihaz prizden çekili. Mümkünse kablonun cihaz tarafını cihazın içindeki klemensten ayır; ayıramıyorsan cihazın anahtarını kapalı konuma getir.',
          'Multimetreyi **direnç (Ω)** kipine al (süreklilik bip kipi de olur, ama sayıyı okuyabilmek için Ω daha iyidir). Probları birbirine değdirip prob direncini not et.',
          'Siyah probu fişin bir pimine, kırmızı probu kablonun diğer ucundaki aynı damara (ör. kahverengi) bağla. Timsah ağızlı prob kullanırsan ellerin büküm için serbest kalır.',
          'Değeri oku: sağlam 2 m’lik 0,75 mm² damar yaklaşık 0,05 Ω okur (prob direnci düşüldükten sonra).',
          'Şimdi kabloyu fişin arkasından başlayarak santim santim **bük ve çevir**; aynı işi cihaz girişinde de yap. Değer sabit kalmalı. Bükünce OL’ye fırlıyor ya da dalgalanıyorsa kopukluğu buldun; o noktayı işaretle.',
          'Aynı işlemi her damar için (L, N, PE) ayrı ayrı yap. Fişte hangi pimin hangi damara gittiğini sürekliliği ölçerek bul; Schuko tipi fişlerde L ve N pimleri yön belirtmez.',
        ] },
        { fig: figFlex, caption: 'Büküm testi: ohmmetre fiş pimi ile aynı damarın diğer ucu arasında; kablo gerilme önleyicinin dibinden bükülürken değer izlenir. Sağlam damar sabit 0,0x Ω, kopuk damar büküldükçe OL’ye fırlar.' },
        { h: '2. Damarlar arası kısa devre' },
        { p: 'Multimetre Ω kipindeyken fişin iki pimi arasını ve her pim ile topraklama klipsi arasını ölç. Kablo cihazdan ayrıksa her ikili **OL** göstermeli. Cihaz bağlı ve anahtarı açıkken L–N arasında cihazın iç direncini görürsün (ısıtıcıda onlarca Ω, motorda birkaç Ω ile birkaç yüz Ω, anahtarlamalı kaynakta başta düşük sonra yükselen değer); bu kısa devre değildir. L ya da N ile PE arası her durumda OL olmalı.' },
        { h: '3. Yalıtım direnci (Sınıf I cihaz)' },
        { steps: [
          'Fişte L ve N pimlerini bir kıskaçla birbirine bağla (kısa devre et). Cihazın anahtarını **açık** konuma getir ki içerideki devre de ölçüme girsin.',
          'Yalıtım ölçerin bir ucunu L+N’ye, diğerini PE klipsine bağla. 500 V DC test gerilimini 5–10 saniye uygula.',
          'Okunan değer en az **1 MΩ** olmalı (yaygın periyodik test sınırı; yeni ve sağlam bir kablo genellikle yüzlerce MΩ okur).',
          'Sınıf II cihazda PE yoktur; ölçümü L+N ile cihazın dokunulabilen metal parçaları arasında yaparsın, sınır genelde 2 MΩ’dur.',
          'Ölçümden sonra kıskacı kaldırmayı unutma.',
        ] },
        { table: { head: ['Ölçüm', 'Sağlam', 'Arızalı', 'Anlamı'], rows: [
          ['Damar sürekliliği (2 m, 0,75 mm²)', `≈ ${fmt(rCore(2, 0.75), 2)} Ω, sabit`, 'OL ya da büküldükçe dalgalı', 'Kopuk / kısmen kopuk damar'],
          ['PE sürekliliği (fiş klipsi → cihaz gövdesi)', '< 0,1 Ω (+ uzun kabloda biraz fazla)', '0,3 Ω ve üzeri, OL', 'Gevşek vida, kopuk toprak: tehlikeli'],
          ['L–N (kablo ayrık)', 'OL', 'Birkaç Ω ya da 0', 'Ezilme, erime, kopuk tel uçları değiyor'],
          ['L/N–PE (kablo ayrık)', 'OL', 'Herhangi bir değer', 'Yalıtım hasarı'],
          ['Yalıtım direnci, 500 V DC', '> 1 MΩ (genelde > 100 MΩ)', '< 1 MΩ', 'Nem, yanmış yalıtım, kaçak'],
          ['Fiş gövdesi sıcaklığı (yükte, 15 dk)', 'Ilık, ≤ ortam + 20 °C', 'Sıcak, kararma', 'Gevşek bağlantı, kısmi kopukluk'],
        ] } },
        { example: { title: 'Örnek 1: Koruma iletkeni ölçümü', q: `Bir elektrikli fırının ${Lpe} m’lik, 3G0,75 kablosunda fişin topraklama klipsi ile fırının metal kasası arasını ölçüyorsun: ${fmt(Rpemeas, 2)} Ω (prob direnci düşülmüş). Ayrıca yalıtım ölçerle L+N ile PE arası ${fmt(Riso / 1e6, 1)} MΩ okunuyor. Cihaz güvenli mi?`, given: [`L = ${Lpe} m, A = 0,75 mm²`, 'ρ(bakır) = 0,0175 Ω·mm²/m', `Ölçülen PE: ${fmt(Rpemeas, 2)} Ω`, `Ölçülen yalıtım: ${fmt(Riso / 1e6, 1)} MΩ`], steps: [`Beklenen PE damar direnci: R = ρ · L / A = 0,0175 · ${Lpe} / 0,75 ≈ ${fmt(Rpe, 3)} Ω.`, `Ölçülen ${fmt(Rpemeas, 2)} Ω, beklenenin yaklaşık ${fmt(Rpemeas / Rpe, 0)} katı ve 0,1 Ω sınırının üstünde: PE yolunda gevşek vida, oksitli bağlantı ya da kısmen kopuk damar var.`, `Yalıtım: 230 V / ${fmt(Riso / 1e6, 1)} MΩ ≈ ${fmt(Ileak, 2)} mA kaçak akım. Değer 1 MΩ sınırının altında; ısıtıcı elemanlarda nem ya da yanmış yalıtım olabilir.`], result: 'Cihaz güvenli değil. Önce PE bağlantısını fişte ve cihaz içinde sıkıp tekrar ölç; düzelmezse kabloyu değiştir. Yalıtım düşüklüğü kablodan mı cihazdan mı geliyor, kabloyu cihazdan ayırıp ayrı ayrı ölçerek bul.' } },
        { box: 'tip', title: 'Hangi uçta kopuk?', text: 'Kopukluğun yerini bulmak için büküm testinde kabloyu fişe yakın bölgede ve cihaza yakın bölgede ayrı ayrı bük. Değer hangi bölgede oynuyorsa kopuk orada. Bazen iki uç birden kopuktur; kısalttıktan sonra testi tekrarla.' },
      ],
    },
    {
      id: 'tamir',
      title: 'Tamir: adım adım',
      blocks: [
        { p: 'Kopukluğu buldun. Karar şu: kabloyu **kısaltıp** yeniden mi bağlayacaksın, **fişi mi** değiştireceksin, yoksa **kablonun tamamını** mı? Kopukluk ucun 10–20 cm yakınındaysa, kablonun geri kalanı sağlam ve kısalmış hali kullanım için yeterliyse kısaltmak doğru yoldur. Kopukluk kablonun ortasındaysa ya da kılıf yaşlanmış, sertleşmiş, çatlamışsa kablonun tamamı değişir. Şebeke kablosunun ortasına ek yapılmaz.' },
        { h: 'Kesit ve akım: doğru kabloyu seç' },
        { table: { head: ['Kesit (mm²)', 'Esnek kabloda yaklaşık akım', 'Tipik cihaz', 'Not'], rows: [
          ['0,5', `${AMP[0.5]} A`, 'Lamba, küçük adaptör', 'Yalnız hafif cihaz, kısa kablo'],
          ['0,75', `${AMP[0.75]} A`, 'TV, bilgisayar, küçük ev aleti', 'En yaygın cihaz kablosu'],
          ['1,0', `${AMP[1]} A`, 'Ütü, süpürge, ≤ 2000 W ısıtıcı', 'Isıtıcılarda alt sınır'],
          ['1,5', `${AMP[1.5]} A`, 'Fırın, büyük ısıtıcı, çamaşır makinesi', '16 A priz ile uyumlu'],
          ['2,5', `${AMP[2.5]} A`, 'Uzatma makarası, atölye', 'Fişe sığmayabilir; fişin kesit sınırına bak'],
        ] } },
        { p: 'Tablodaki değerler, ortam sıcaklığında, düz serilmiş esnek PVC kablo için yaklaşık değerlerdir. Makarada sarılı kablo, kalabalık kablo demeti ya da sıcak ortam bu değerleri düşürür. Kablonun anma akımı cihazın akımından, fişin anma akımı (ör. 10 A ya da 16 A) da kablonunkinden düşük olmamalıdır.' },
        { example: { title: 'Örnek 2: Isıtıcı için kablo kesiti', q: `${P1} W, ${U1} V’luk bir ısıtıcının kopan kablosunu ${L1} m’lik yenisiyle değiştireceksin. Elinde 0,75, 1,0 ve 1,5 mm² kablo var. Hangisini seçersin?`, given: [`P = ${P1} W, U = ${U1} V`, `L = ${L1} m`, 'ρ = 0,0175 Ω·mm²/m'], steps: [`Akım: I = P / U = ${P1} / ${U1} ≈ ${fmt(I1, 2)} A.`, `0,75 mm² yaklaşık ${AMP[0.75]} A taşır: yetersiz. Kabloda harcanan ısı ≈ ${fmt(Pw075, 1)} W ve kablo sürekli ılık-sıcak olur.`, `1,0 mm² (${AMP[1]} A) sınırda yeterli; ${L1} m’de gerilim düşümü ΔV = 2 · L · I · ρ / A ≈ ${fmt(dV10, 2)} V.`, `1,5 mm² (${AMP[1.5]} A) rahat: ΔV ≈ ${fmt(dV15, 2)} V, kablodaki ısı ≈ ${fmt(Pw15, 1)} W.`], result: `En az 1,0 mm², tercihen 1,5 mm² (3G1,5) kablo. Isıtıcı sürekli tam güçte çalıştığı için pay bırakmak kablonun ve fişin ömrünü uzatır.` } },
        { h: 'Kısaltma ve hazırlama' },
        { steps: [
          'Kopuk noktanın **en az 5–10 cm ötesinden** dik olarak kes. Kopukluğun yanındaki tellerde de yorulma vardır; az kesmek, sorunu birkaç hafta sonra geri getirir.',
          'Dış kılıfı, fiş ya da cihaz klemensinin istediği uzunlukta sıyır (fişlerde genellikle 30–45 mm; fişin üzerindeki sıyırma şablonuna bak). İç damarların yalıtımını çizmemek için kılıfı çevresinden hafifçe çentikle, kırarak ayır.',
          'Damarları istenen boylarda kes: L ve N aynı boy, **PE 10–15 mm daha uzun** bırakılır. Kablo çekilip kelepçe kayarsa önce L ve N kopsun, PE en son kopsun diye.',
          'Damar yalıtımlarını 8–10 mm sıyır; yüksük kullanacaksan yüksüğün metal boyu kadar. Telleri kesme ya da çentikleme: kopuk her tel, kesiti azaltır.',
          'Örgülü telleri hafifçe bük ve **yüksük** geçir; yüksük pensesiyle sık. Yüksük, vida altında tellerin dağılmasını ve kesilmesini önler.',
        ] },
        { fig: figFerrule, caption: 'Yüksük (ferrule) sıkma: doğru sıkmada bütün teller yüksüğün içinde, ucu biraz görünür, yalıtım yakaya dayanır; yanlışta teller dışarıda kalır ya da yüksük boş sıkılır ve tutmaz.' },
        { box: 'mistake', title: 'Lehimli tel ucunu vidaya sıkmak', text: 'Örgülü teli lehimle kalaylayıp vida altına sıkmak masum görünür, ama lehim zamanla vida basıncı altında **akar (soğuk akma)**. Bağlantı gevşer, temas direnci artar, ısınır ve fiş kararır. Vida klemensinde yüksük kullan; lehim yalnızca lehim ile bağlanan uçlar için.' },
        { h: 'Fişe ya da cihaz klemensine bağlama' },
        { steps: [
          'Kalıplı (dökme) fiş sökülemez. Kesip yerine aynı akım sınıfında ve topraklı ise topraklı **değiştirilebilir fiş** tak ya da kablonun tamamını değiştir.',
          'Değiştirilebilir fişi aç; kabloyu kelepçenin altından geçir. **Kelepçe dış kılıfı sıkmalı**, damarları değil.',
          'Yeşil-sarı PE damarını topraklama klipsinin (ya da ⏚ işaretli) vidasına, kahverengi L ile mavi N’yi pim vidalarına bağla. Schuko tipi fişte L ve N yön belirtmez; cihaz içindeki klemenste ise L ve N işaretlidir, renklere uy.',
          'Vidaları sıkı ama yalama yapmadan sık; her damarı hafifçe çekerek tuttuğunu dene. Damar yalıtımı vidanın hemen dibine kadar gelmeli; açıkta bakır kalmamalı.',
          'PE damarının L ve N’den daha gevşek ve uzun durduğunu gözle kontrol et.',
          'Fiş kapağını kapatmadan önce hiçbir telin dışarıda kalmadığını, kapağın damar sıkıştırmadığını gör.',
        ] },
        { fig: figPlug, caption: 'Değiştirilebilir topraklı fişin içi: kelepçe dış kılıfı sıkar; kahverengi L ve mavi N pimlere, yeşil-sarı PE topraklama klipsine gider. PE damarı daha uzun ve gevşek bırakılır ki çekilmede en son kopsun.' },
        { table: { head: ['Damar rengi', 'Görevi', 'Bağlandığı yer'], rows: [
          ['Kahverengi', 'L (faz)', 'Pim; cihaz içinde L klemensi, sigorta ve anahtar bu hatta'],
          ['Mavi', 'N (nötr)', 'Diğer pim; cihaz içinde N klemensi'],
          ['Yeşil-sarı', 'PE (koruma iletkeni)', 'Fişte topraklama klipsi; cihazda metal gövde (⏚)'],
          ['Siyah / gri', 'İkinci/üçüncü faz ya da anahtarlı hat', 'Cihaza özgü; şemaya göre'],
          ['Eski cihazlarda farklı renk', 'Belirsiz', 'Renge değil sürekliliği ölçerek bulduğun yere'],
        ] } },
        { h: 'Cihaz tarafındaki gerilme önleyici' },
        { p: 'Cihaz girişindeki önleyiciyi atma. Kabloyu kısalttıysan önleyiciyi yeni kablonun üzerine aynı yerden geçir ve cihazın içindeki **kablo kelepçesini** (gerilme önleyici bileziği, çoğu zaman iki vidalı plastik ya da metal köprü) dış kılıfın üzerine sık. Kelepçe yoksa ya da kırıksa kabloyu içeride düğüm atarak tutturma; yedek kelepçe ya da cihazın orijinal kablo bileziğini bul. Kablo çekildiğinde zorlanma kelepçeye gelmeli, klemenslere değil.' },
        { h: 'Alçak gerilim DC ve USB kabloları' },
        { p: 'Dizüstü adaptörünün DC kablosu genellikle adaptör gövdesinin ya da jakın dibinden kopar. Bu kablolar çoğunlukla iç iletken + dış örgü (koaksiyel benzeri) ya da iki-üç damarlıdır; bazı dizüstü adaptörlerinde üçüncü ince damar bir **tanıma (ID)** hattıdır ve kopuksa adaptör "uyumsuz" görünür. Onarım: kopuk bölgeyi kes, damarları ayrı ayrı lehimle, her birine ince makaron, hepsinin üstüne kalın makaron geçir. Lehimlemeden önce **kutbu** ölç ve not et: jak üzerindeki sembol çoğunlukla merkezin + olduğunu gösterir, ama her zaman değil.' },
        { table: { head: ['USB damarı', 'Yaygın renk', 'Görev', 'Kopuksa'], rows: [
          ['VBUS', 'Kırmızı', '+5 V (hızlı şarjda 9–20 V)', 'Hiç şarj yok'],
          ['GND', 'Siyah', 'Toprak', 'Şarj yok ya da kararsız'],
          ['D+ / D−', 'Yeşil / beyaz', 'Veri ve şarj tanıma', 'Yavaş şarj, veri yok'],
          ['CC (yalnız USB-C)', 'Kablo içinde ince damar', 'Yön ve güç anlaşması', 'Hızlı şarj yok ya da hiç şarj yok'],
        ] } },
        { example: { title: 'Örnek 3: İnce USB kablosunda gerilim düşümü', q: `Telefon ${Iusb} A ile şarj olmak istiyor. ${Lusb} m’lik ucuz kablonun güç damarları 28 AWG (≈ ${fmt(awg28, 3)} mm²), kaliteli kablonunki 24 AWG (≈ ${fmt(awg24, 3)} mm²). Telefona kaç volt ulaşır?`, given: [`I = ${Iusb} A, L = ${Lusb} m`, '28 AWG ≈ 0,081 mm², 24 AWG ≈ 0,205 mm²', 'Adaptör 5,0 V'], steps: [`28 AWG gidiş-dönüş direnci: 2 · 0,0175 · ${Lusb} / ${fmt(awg28, 3)} ≈ ${fmt(loop28, 3)} Ω; düşüm ${fmt(dv28, 2)} V; telefona ≈ ${fmt(5 - dv28, 2)} V.`, `24 AWG: ≈ ${fmt(loop24, 3)} Ω; düşüm ${fmt(dv24, 2)} V; telefona ≈ ${fmt(5 - dv24, 2)} V.`, `Konnektör temas dirençleri ve kısmi kopukluk bu düşüme eklenir. Telefon gerilim ≈ 4,5 V’un altına düştüğünü görünce akımı azaltır.`], result: `İnce kabloda telefon ≈ ${fmt(5 - dv28, 1)} V görür ve yavaş şarja geçer; kaliteli kabloda ≈ ${fmt(5 - dv24, 1)} V. "Kabloyu tutunca hızlanıyor" şikâyeti, bu düşüme bir de kısmen kopuk damar eklenmiş demektir.` } },
        { fig: figUsb, caption: `${Iusb} A şarj akımında kablo uzunluğuna göre gerilim düşümü: 28 AWG güç damarlı ucuz kabloda 1 m’de bile ≈ ${fmt(dv28, 1)} V kaybolur; kesik çizgi ≈ 0,5 V’luk kabul edilebilir sınırı gösterir.` },
        { box: 'tip', text: 'USB-C kablolarının içinde CC hattı ve hızlı şarj için kimlik çipi (e-marker) bulunabilir; damarlar çok incedir. Kopuk bir USB-C kabloyu eklemek pratikte güvenilir sonuç vermez ve 20 V’luk hızlı şarjda tehlikeli olabilir: yenisini al. Basit USB-A/mikro-USB kablolarında bile ek, yalnız acil çözümdür.' },
      ],
    },
    {
      id: 'test',
      title: 'Tamirden sonra test',
      blocks: [
        { p: 'Kablo tamiri, test edilmeden teslim edilen en tehlikeli tamirdir. Ters bağlanan bir PE ya da açıkta kalan bir tel, cihazın metal kasasını gerilim altına sokar ve kullanıcı bunu ancak dokunduğunda öğrenir.' },
        { steps: [
          'Enerjisiz süreklilik: fişin her pimi ile cihaz klemensindeki doğru damar arası < 0,1 Ω; yanlış damarla OL.',
          'PE sürekliliği: fişin topraklama klipsi ile cihazın dokunulabilen metal kasası arası < 0,1 Ω (uzun kablolarda biraz fazla olabilir). Kabloyu bu ölçüm sırasında bük ve çek; değer oynamamalı.',
          'Kısa devre: kablo cihaza bağlıyken anahtar kapalı L–N ve her durumda L/N–PE arası OL.',
          'Yalıtım direnci: L+N ile PE arası, 500 V DC’de > 1 MΩ (Sınıf II’de L+N ile metal parçalar arası > 2 MΩ).',
          'Çekme testi: kabloyu fişten ve cihazdan elle sertçe çek. Kelepçe kılıfı tutmalı, damarlar klemensten kaymamalı.',
          'İlk enerji: mümkünse cihazı kaçak akım rölesi (30 mA) olan bir prizden, ilk kez **seri lamba** ya da akım sınırlı bir ayırma trafosu üzerinden çalıştır.',
          'Yük testi: cihazı tam güçte 15–30 dakika çalıştır. Fiş gövdesini, kablo boyunu ve cihaz girişini elle yokla: ılık olabilir, sıcak olmamalı. Isınan bir nokta gevşek bağlantı ya da kısa kalmış kopukluktur.',
        ] },
        { calc: {
          title: 'Kablo kesiti, akım ve gerilim düşümü',
          inputs: [
            { k: 'p', label: 'Cihaz gücü', v: P1, unit: 'W' },
            { k: 'u', label: 'Gerilim', v: 230, unit: 'V' },
            { k: 'l', label: 'Kablo uzunluğu', v: L1, unit: 'm' },
            { k: 'a', label: 'Kesit', v: 1.5, options: [[0.5, '0,5 mm²'], [0.75, '0,75 mm²'], [1, '1,0 mm²'], [1.5, '1,5 mm²'], [2.5, '2,5 mm²']] },
          ],
          out: ({ p, u, l, a }) => {
            const A = Number(a);
            if (!(p > 0) || !(u > 0) || !(l > 0)) return 'Güç, gerilim ve uzunluk sıfırdan büyük olmalı.';
            const amp = AMP[A];
            if (!amp) return 'Listeden bir kesit seç.';
            const I = p / u;
            const R = 2 * rCore(l, A);
            const dv = I * R;
            const pc = (dv / u) * 100;
            const heat = I * I * R;
            const ok = I <= amp * 0.8 ? 'Uygun: payın var.' : I <= amp ? 'Sınırda: sürekli tam yükte ve sıcak ortamda kalın kablo seç.' : `Yetersiz: bu kesit ≈ ${amp} A taşır; daha kalın kablo seç.`;
            const drop = pc > 3 ? ' Gerilim düşümü %3’ü aşıyor; kabloyu kısalt ya da kesiti büyüt.' : '';
            return `Akım ≈ ${fmt(I, 2)} A (kesit sınırı ≈ ${amp} A). Gidiş-dönüş direnci ≈ ${fmt(R * 1000, 0)} mΩ, gerilim düşümü ≈ ${fmt(dv, 2)} V (%${fmt(pc, 2)}), kabloda ısı ≈ ${fmt(heat, 1)} W. ${ok}${drop}`;
          },
        } },
        { table: { head: ['Test', 'Geçer', 'Kalır'], rows: [
          ['Damar sürekliliği', '< 0,1 Ω, bükünce sabit', 'Dalgalı, OL'],
          ['PE sürekliliği', '< 0,1 Ω (kısa kablo)', '> 0,3 Ω ya da OL'],
          ['Yalıtım direnci 500 V', '> 1 MΩ (Sınıf I)', '< 1 MΩ'],
          ['Çekme testi', 'Kelepçe kılıfı tutar', 'Damarlar gerilir/kayar'],
          ['15 dk yük, fiş sıcaklığı', 'Ilık', 'Sıcak, koku, kararma'],
        ] } },
      ],
    },
    {
      id: 'onleme',
      title: 'Önleme, sık hatalar ve ne zaman tamir edilmez',
      blocks: [
        { box: 'mistake', title: 'Az kesmek', text: 'Kopuk noktanın hemen yanından kesmek: yanındaki teller de yorulmuştur ve birkaç hafta sonra yine koparlar. Kopukluğun ötesinden en az 5–10 cm kes ve kısalttıktan sonra büküm testini tekrarla.' },
        { box: 'mistake', title: 'Kelepçeyi damarlara sıkmak', text: 'Fişin kelepçesini dış kılıf yerine sıyrılmış damarların üzerine sıkmak: damar yalıtımı ezilir, çekme kuvveti doğrudan vidalara biner. Kılıf, kelepçenin altında en az 5 mm devam etmeli.' },
        { box: 'mistake', title: 'Toprağı kısa bırakmak', text: 'PE damarını L ve N ile aynı boyda ya da kısa bırakmak: kablo çekildiğinde önce toprak kopar, cihaz topraksız çalışmaya devam eder ve kimse fark etmez. PE her zaman en uzun ve en gevşek damardır.' },
        { box: 'mistake', title: 'Bantlı ek ve ince uzatma', text: 'Şebeke kablosunu ortadan birleştirip bantla sarmak ya da ısıtıcıyı ince bir uzatma kablosuyla çalıştırmak. Birincisi açıkta iletken, ikincisi kablo boyunca ısınma demektir. Ek yerine kablonun tamamını değiştir, uzatmanın kesitini cihazın akımına göre seç ve makarayı tamamen aç.' },
        { h: 'Ne zaman tamir edilmez, kablo komple değişir?' },
        { table: { head: ['Durum', 'Karar', 'Neden'], rows: [
          ['Kopukluk uca yakın, kalan kablo sağlam ve yeterince uzun', 'Kısalt ve yeniden bağla', 'Ucuz, hızlı, güvenli'],
          ['Kalıplı fişin hemen arkasında kopuk', 'Değiştirilebilir fiş tak ya da kablo değiştir', 'Kalıplı fiş açılmaz'],
          ['Kopukluk kablonun ortasında', 'Kablonun tamamını değiştir', 'Şebeke kablosuna ek yapılmaz'],
          ['Kılıf sertleşmiş, çatlamış, erimiş', 'Kablonun tamamını değiştir', 'Yalıtım her yerde yaşlanmıştır'],
          ['Kesit cihaz için yetersiz', 'Daha kalın kabloyla değiştir', 'Isınma sürecek'],
          ['Ayrılabilir (IEC C13/C7 tipi) kablo', 'Yenisini al', 'Standart parça, tamir zahmetine değmez'],
          ['USB-C ya da hızlı şarj kablosu', 'Yenisini al', 'İnce damarlar, kimlik çipi, yüksek gerilim'],
        ] } },
        { h: 'Bakım ve kullanım önerileri' },
        { list: [
          'Fişi prizden **fişin gövdesinden** tutarak çek; kablodan çekme.',
          'Kabloyu cihazın etrafına sıkıca sarıp saklama (saç kurutma makinesi, ütü); gevşek halkalar halinde topla.',
          'Kabloyu kapı arasından, halı altından, mobilya ayağının altından geçirme.',
          'Isıtıcı, su ısıtıcı ve fırın gibi yüksek güçlü cihazları uzatma kablosuyla değil, doğrudan duvar prizinden çalıştır.',
          'Şarj kablolarında açılı (L tipi) uçlar ya da kablo koruyucu yay kullan; telefonu şarjdayken kabloyu bükerek kullanma.',
          'Fişte ya da prizde kararma, erime, koku gördüğünde kabloyu ve prizi birlikte kontrol ettir.',
        ] },
        { box: 'life', text: 'Atölyede kendine bir "kablo test fişi" hazırla: fiş pimlerine ve topraklama klipsine timsah kıskaçlı uçlar bağlanmış kısa bir aparat. Böylece süreklilik ve yalıtım ölçümünü elin serbest kalarak, kabloyu rahatça bükerek yapabilirsin.' },
      ],
    },
    {
      id: 'ozet',
      title: 'Özet ve kendini sına',
      blocks: [
        { p: 'Kablo arızası basit görünür ama güvenliği doğrudan ilgilendirir: doğru noktadan kes, doğru renkleri doğru yere bağla, PE’yi uzun bırak, kelepçeyi kılıfa sık, kesiti akıma göre seç ve teslimden önce süreklilik, PE ve yalıtım testlerini yap.' },
        { recap: [
          'Kablolar çoğunlukla fişin ve cihaz girişinin ilk 15 cm’sinde, gerilme önleyicinin dibinde yorularak kopar.',
          'Kopukluğu enerjisiz, Ω kipinde damar damar ölçerek ve kabloyu bükerek bul; sağlam damar sabit 0,0x Ω okur.',
          'Kısmi kopukluk en tehlikelisidir: kalan ince kesit ısınır, ark yapar, yangın başlatabilir.',
          'Renkler: kahverengi L, mavi N, yeşil-sarı PE; eski cihazlarda renge değil ölçüme güven.',
          'Kopuk noktanın 5–10 cm ötesinden kes; örgülü damara yüksük tak, lehimli ucu vidaya sıkma.',
          'PE damarını en uzun bırak, kelepçeyi dış kılıfa sık; şebeke kablosuna ek yapılmaz.',
          'Kesiti akıma göre seç: 0,75 mm² ≈ 6 A, 1,0 mm² ≈ 10 A, 1,5 mm² ≈ 16 A.',
          'Teslimden önce: süreklilik, PE < 0,1 Ω, yalıtım > 1 MΩ, çekme testi ve yük altında ısınma kontrolü.',
        ] },
        { check: [
          { q: 'Kablonun hangi bölgesi en sık kopar ve neden?', a: 'Fişin ve cihaz girişinin hemen arkası, gerilme önleyicinin dibi. Bükülme orada tek bir çizgiye sıkışır ve ince teller yorularak kopar.' },
          { q: 'Büküm testinde L damarı sabit 0,05 Ω, N damarı büküldükçe 0,05 Ω ile OL arasında gidip geliyor. Sonuç?', a: 'N damarı o bükülen bölgede kısmen kopuk. Kopuk noktanın 5–10 cm ötesinden kesip yeniden bağlamak ya da kabloyu değiştirmek gerekir.' },
          { q: 'Değiştirilebilir fişte PE damarı neden daha uzun bırakılır?', a: 'Kablo çekilip kelepçe kayarsa önce L ve N kopsun, koruma iletkeni en son kopsun diye; böylece cihaz enerjiliyken topraksız kalmaz.' },
          { q: `${P1} W’lık bir ısıtıcı için 0,75 mm² kablo uygun mu?`, a: `Hayır. Akım ≈ ${fmt(I1, 1)} A; 0,75 mm² yaklaşık ${AMP[0.75]} A taşır. En az 1,0 mm², tercihen 1,5 mm² kullanılmalı.` },
          { q: 'Örgülü teli neden lehimleyip vida klemensine sıkmazsın?', a: 'Lehim vida basıncı altında zamanla akar (soğuk akma), bağlantı gevşer, temas direnci artar ve ısınır. Doğrusu yüksük kullanmaktır.' },
          { q: 'Sınıf I bir cihazda tamir sonrası hangi iki güvenlik ölçümünü mutlaka yaparsın ve sınırlar nedir?', a: 'PE sürekliliği (fiş klipsi ile metal kasa arası, kısa kabloda < 0,1 Ω) ve yalıtım direnci (L+N ile PE arası, 500 V DC’de > 1 MΩ).' },
          { q: 'Telefon ucuz kabloyla yavaş, kaliteli kabloyla hızlı şarj oluyor. Neden?', a: 'İnce güç damarlarının direnci yüksektir; 2 A’de yaklaşık 0,8–0,9 V düşer, telefon 4,2 V civarında gerilim görüp akımı azaltır. Kaliteli kabloda düşüm 0,3–0,4 V civarındadır.' },
          { q: 'Hangi durumda kablo kısaltılmaz, komple değiştirilir?', a: 'Kopukluk ortadaysa, kılıf sertleşmiş/çatlamış/erimişse, kesit cihaz için yetersizse ya da kablo ayrılabilir standart (IEC) veya USB-C kablosuysa.' },
        ] },
      ],
    },
  ],
};
