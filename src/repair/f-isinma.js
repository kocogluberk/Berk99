// Tamir Atölyesi — Aşırı ısınma: toz, kurumuş termal macun, fan
import { svg, line, res, text, small, tick } from './draw.js';
import { plot } from '../lessons/kit.js';
const fmt = (v, d = 1) => v.toFixed(d).replace('.', ',');

// ---------------------------------------------------------------- hesaplanan değerler
// Isıl direnç zinciri: Tj = Ta + P · (θjc + θcs + θsa)
const tj = (Ta, P, jc, cs, sa) => Ta + P * (jc + cs + sa);
const Ta = 30;
const P = 45;
const JC = 0.4;
const CSg = 0.1; // taze macun
const CSb = 0.6; // kurumuş macun
const SAg = 0.5; // temiz soğutucu + çalışan fan
const SAb = 1.1; // tozlu kanatlar, yavaş fan
const TJMAX = 100;
const Tgood = tj(Ta, P, JC, CSg, SAg);
const Tbad = tj(Ta, P, JC, CSb, SAb);
const Tcase = Ta + P * (CSg + SAg); // kılıf sıcaklığı (iyi durum)
const Tsink = Ta + P * SAg; // soğutucu sıcaklığı (iyi durum)
// Isıl ped: θ = t / (k · A)
const padA = 15e-3 * 15e-3; // m²
const padK = 3; // W/(m·K)
const thPad = (t) => t / (padK * padA);
const pad05 = thPad(0.5e-3);
const pad10 = thPad(1.0e-3);
const airK = 0.026;
const thAir = 0.2e-3 / (airK * padA);
const Pvrm = 6;
// Fan takometresi: devir başına 2 darbe
const fTach = 40;
const rpm = (fTach * 60) / 2;
const rpmNom = 2400;
// Isınma eğrisi (şekil): birinci dereceden yaklaşım, kısma ile tavan
const tauTh = 60; // s
const curveGood = (t) => Ta + (Tgood - Ta) * (1 - Math.exp(-t / tauTh));
const curveBad = (t) => {
  const raw = Ta + (Tbad - Ta) * (1 - Math.exp(-t / tauTh));
  if (raw < 95) return raw;
  // kısma: 95–100 °C arasında testere dişi
  const ph = (t % 20) / 20;
  return 95 + 5 * (ph < 0.5 ? ph * 2 : 2 - ph * 2);
};
const tHit = -tauTh * Math.log(1 - (95 - Ta) / (Tbad - Ta)); // 95 °C’ye ulaşma süresi

// ---------------------------------------------------------------- şekiller
const figChain = svg(
  [
    text(40, 30, 'Isı akışı P', 'start'),
    tick(40, 40, 420, 40),
    line([[30, 100], [60, 100]]),
    `<circle class="sk-d" cx="30" cy="100" r="3"/>`,
    small(30, 128, `Tj ${fmt(Tgood, 0)} °C`),
    res(60, 100, 'θjc', `${fmt(JC)} K/W`),
    line([[120, 100], [160, 100]]),
    `<circle class="sk-d" cx="140" cy="100" r="3"/>`,
    small(140, 140, `Tc ${fmt(Tcase, 1)} °C`),
    res(160, 100, 'θcs', `${fmt(CSg)} K/W`),
    line([[220, 100], [260, 100]]),
    `<circle class="sk-d" cx="240" cy="100" r="3"/>`,
    small(240, 140, `Ts ${fmt(Tsink, 1)} °C`),
    res(260, 100, 'θsa', `${fmt(SAg)} K/W`),
    line([[320, 100], [420, 100]]),
    `<circle class="sk-d" cx="420" cy="100" r="3"/>`,
    small(420, 128, `Ta ${fmt(Ta, 0)} °C`),
    small(90, 170, 'çip içi'),
    small(190, 170, 'macun/ped'),
    small(290, 170, 'soğutucu + fan'),
    small(370, 86, 'ortam havası'),
    small(240, 200, 'Kurumuş macun θcs’yi, toz ve yavaş fan θsa’yı büyütür.'),
  ].join(''),
  460,
  216,
);

const fins = Array.from({ length: 9 }, (_, i) => 110 + i * 32);
const figSection = svg(
  [
    // fan
    `<rect class="sk-s" x="150" y="12" width="220" height="26" rx="6"/>`,
    text(260, 30, 'fan'),
    tick(200, 40, 200, 56),
    tick(260, 40, 260, 56),
    tick(320, 40, 320, 56),
    // kanatlar
    ...fins.map((x) => `<rect class="sk-s" x="${x}" y="60" width="6" height="80"/>`),
    `<rect class="sk-s" x="100" y="140" width="290" height="18"/>`,
    small(400, 152, 'soğutucu tabanı', 'start'),
    small(400, 100, 'kanatlar', 'start'),
    // toz keçesi
    `<rect class="hb-zone" x="110" y="60" width="140" height="22"/>`,
    small(100, 72, 'toz keçesi', 'end'),
    small(100, 86, '(giriş yüzü)', 'end'),
    // macun
    `<rect class="hb-zone" x="200" y="158" width="90" height="6"/>`,
    small(300, 168, 'termal macun', 'start'),
    // çip
    `<rect class="sk-s" x="200" y="164" width="90" height="16"/>`,
    text(245, 177, 'çip'),
    // kart
    `<rect class="hb-fill" x="60" y="190" width="380" height="14"/>`,
    `<rect class="sk-s" x="60" y="190" width="380" height="14"/>`,
    `<path class="sk-s" d="M220 180 V190 M235 180 V190 M255 180 V190 M270 180 V190"/>`,
    small(70, 220, 'baskı devre kartı', 'start'),
  ].join(''),
  520,
  228,
);

const ptsGood = [];
const ptsBad = [];
for (let t = 0; t <= 300; t += 1) {
  ptsGood.push([t, curveGood(t)]);
  ptsBad.push([t, curveBad(t)]);
}
const figCurve = plot({
  series: [
    { pts: ptsBad, label: 'tozlu + kurumuş macun', color: '#ef4444' },
    { pts: ptsGood, label: 'temiz + taze macun', color: '#22c55e' },
  ],
  x0: 0,
  x1: 300,
  y0: 20,
  y1: 130,
  xlabel: 'süre (s), sabit yük',
  ylabel: 'çip sıcaklığı (°C)',
  hlines: [{ y: 95 }],
  w: 460,
  h: 220,
});

// Macun miktarı: üstten görünüm
const pasteView = (x, label, r, over) =>
  `<rect class="sk-s" x="${x}" y="40" width="80" height="80"/>` +
  `<rect class="sk-s" x="${x + 15}" y="55" width="50" height="50"/>` +
  `<circle class="${over ? 'hb-danger' : 'hb-zone'}" cx="${x + 40}" cy="80" r="${r}"/>` +
  text(x + 40, 140, label);
const figPaste = svg(
  [
    pasteView(20, 'az', 16, false),
    small(60, 158, 'kenarlar kuru'),
    pasteView(180, 'doğru', 37, false),
    small(220, 158, 'çipi tam örter'),
    pasteView(340, 'fazla', 46, true),
    small(380, 158, 'taşar, kalın tabaka'),
    small(220, 22, 'Soğutucu bastırıldıktan sonra macunun yayıldığı alan (üstten)'),
    small(230, 186, 'İç kare: çip yüzeyi; dış kare: soğutucu tabanının değdiği alan'),
  ].join(''),
  460,
  196,
);

// ---------------------------------------------------------------- anlatım
export default {
  sections: [
    {
      id: 'belirti',
      title: 'Belirtiler ve ilk gözlem',
      blocks: [
        { p: 'Aşırı ısınma, kendi başına bir parça arızası değil, **ısının dışarı atılamaması** sorunudur. Isıyı üreten çip sağlamdır; onu soğutan yol (macun, ped, soğutucu, fan, hava kanalı) tıkanmış ya da yaşlanmıştır. İşin iyi yanı: doğru teşhisle neredeyse her zaman ucuza ve kalıcı biçimde düzelir. Kötü yanı: uzun süre ihmal edilirse çipi, çevresindeki kondansatörleri ve lehimleri de yorar. Yukarıdaki **3B tezgâhta** soğutucunun sökülmesini, temizliğini ve macunun yenilenmesini adım adım izleyebilirsin.' },
        { h: 'Müşteri şikâyeti nasıl gelir?' },
        { list: [
          '"Oyun ya da ağır iş açınca birkaç dakika sonra kendiliğinden kapanıyor": çip kendini korumak için acil kapatmaya (thermal shutdown) gidiyordur.',
          '"Eskisi kadar hızlı değil, takılıyor": sıcaklık eşiğe dayanınca işlemci saat hızını düşürür (throttling, kısma); performans yarıya inebilir.',
          '"Fan sürekli bağırıyor" ya da tam tersi "fan sesi hiç gelmiyor ama cihaz çok sıcak".',
          '"Alt kasası eli yakıyor", "hava çıkışından sıcak hava gelmiyor" (ısı içeride kalıyor demektir).',
          'Oyun konsolunda, projeksiyonda, güç kaynağında, invertörde uyarı ışığı ya da hata kodu.',
          'Şarj ederken ısınan telefon ya da tablette şarjın yavaşlaması veya kesilmesi.',
        ] },
        { h: 'Gözle, sesle, elle ilk gözlem' },
        { p: 'Cihazı açmadan önce hava giriş ve çıkış ızgaralarına bak: üzerinde gri bir **toz keçesi** var mı? Cihazı çalıştırıp fan sesini dinle: düzenli bir uğultu normaldir; tıkırtı, hırıltı, dönüp duran ses ya da hiç ses olmaması fanın kendisine işaret eder. Hava çıkışına elini tut: yük altında belirgin ılık hava gelmeli. Çıkıştan zayıf ve serin hava gelirken kasa yanıyorsa ısı soğutucudan havaya geçemiyordur: toz ya da macun sorunu. Kasaya, kenarlara, ekran altına dokunarak sıcak bölgeyi hisset; bir **IR termometre** ya da termal kamera ile bu gözlemi sayıya çevir.' },
        { table: { head: ['Cihaz', 'Sık görülen neden', 'Tipik belirti'], rows: [
          ['Dizüstü bilgisayar', 'Kanat girişinde toz keçesi, kurumuş macun, yorgun fan', 'Kısma, oyunda kapanma, yüksek fan sesi'],
          ['Masaüstü / oyun konsolu', 'Toz, kurumuş macun, ekran kartı pedleri', 'Kapanma, görüntü bozulması'],
          ['Güç kaynağı, invertör, şarj cihazı', 'Toz, fan rulmanı, MOSFET ile soğutucu arası ped', 'Korumaya girme, kondansatör şişmesi'],
          ['Projeksiyon, amplifikatör', 'Filtre tıkanması, fan', 'Lamba/ışık kaynağı uyarısı, ses kesilmesi'],
          ['Akıllı telefon / tablet', 'Fan yok; kasa ve ped, şarj entegresi, pil', 'Şarj yavaşlar, ekran kararır'],
          ['Ağ cihazı (modem, anahtar)', 'Dolap içinde havasız kalma, kurumuş ped', 'Bağlantı kopmaları, yeniden başlama'],
        ] } },
        { box: 'note', text: 'Kısma (throttling) ve acil kapanma birer arıza değil, **korumadır**. Çip "çok sıcağım" dediği için hızını düşürür ya da kapanır. Bu korumayı yazılımla kapatmak ya da fanı sürekli tam devre zorlamak sorunu çözmez; ısının neden atılamadığını bulmak gerekir.' },
      ],
    },
    {
      id: 'neden',
      title: 'Neden olur?',
      blocks: [
        { p: 'Çalışan her çip harcadığı elektrik gücünün neredeyse tamamını ısıya çevirir. Bir dizüstü işlemcisi yük altında 15–45 W, bir masaüstü ekran kartı 150–300 W, bir güç kaynağındaki MOSFET birkaç watt ısı üretir. Bu ısı çipin içindeki **eklem (junction)** noktasından başlayıp sırayla çip kılıfına, termal macuna, soğutucu tabanına, kanatlara ve oradan fanın ittiği havaya geçer. Her geçişin bir **ısıl direnci** (θ, birimi K/W ya da °C/W) vardır: 1 W ısı geçerken sıcaklığın kaç derece arttığını söyler. Elektrikteki Ohm yasasının ısıl karşılığıdır: gerilim yerine sıcaklık farkı, akım yerine ısı gücü, direnç yerine ısıl direnç.' },
        { formula: 'T<sub>j</sub> = T<sub>a</sub> + P · (θ<sub>jc</sub> + θ<sub>cs</sub> + θ<sub>sa</sub>)', where: 'T<sub>j</sub>: eklem (çip içi) sıcaklığı (°C), T<sub>a</sub>: ortam sıcaklığı (°C), P: çipin ısı gücü (W), θ<sub>jc</sub>: eklemden kılıfa (çipin yapısı, değişmez), θ<sub>cs</sub>: kılıftan soğutucuya (macun ya da ped), θ<sub>sa</sub>: soğutucudan havaya (kanat yüzeyi, toz, fan hızı); hepsi K/W.' },
        { fig: figChain, caption: `Isıl direnç zinciri: ${P} W ısı, sırayla θjc, θcs ve θsa üzerinden ${Ta} °C ortama akar. Her dirençte sıcaklık P · θ kadar düşer; temiz bir sistemde eklem ${fmt(Tgood, 0)} °C’de kalır.` },
        { h: 'Bozulma mekanizmaları' },
        { list: [
          '**Toz:** Fan, havayı kanatlara iterken tozu da getirir. Toz en çok kanatların **giriş yüzünde** keçe gibi birikir; hava geçişini kısar ve θsa’yı iki, üç katına çıkarır. Evcil hayvan tüyü ve sigara dumanı süreci çok hızlandırır.',
          '**Kurumuş termal macun:** Macun, iki metal yüzey arasındaki mikroskobik boşlukları (hava ısıyı çok kötü iletir) doldurmak içindir. Yıllar içinde ısınma-soğuma döngüleriyle yağı ayrılır, macun kuruyup çatlar ve kenarlardan "pompalanıp" dışarı atılır (pump-out). θcs birkaç katına çıkar.',
          '**Yanlış ya da kaymış termal ped:** Bellek, güç MOSFET’i ve VRM gibi parçalarda macun yerine yumuşak ısıl pedler kullanılır. Söküp takarken ped yırtılır, yanlış kalınlıkta ped konur ya da hiç konmaz; parça ile soğutucu arasında hava kalır.',
          '**Fan arızası:** Kuruyan yatak (bearing) yağı yüzünden fan yavaşlar, ses yapar, sonunda kalkış yapamaz. Fan sürücüsü ya da takometre hattı bozulursa sistem fanı hiç çalıştırmayabilir (bkz. **Motor ve fan arızası**).',
          '**Hava yolu:** Cihaz yatak, yorgan ya da halı üstünde kullanılıyor, havalandırma delikleri kapalı, dolap içinde havasız kalıyor. Sıcak çıkış havası tekrar girişe dönüyor.',
          '**Ortam:** Yaz aylarında 35 °C’lik bir odada Ta 10 °C artar; zincirdeki bütün sıcaklıklar da aynı miktarda yükselir.',
          '**Montaj baskısı:** Soğutucu vidaları sırayla ve eşit sıkılmazsa soğutucu çipe yamuk oturur; tek köşeden temas eder.',
        ] },
        { example: { title: 'Örnek 1: Toz ve kurumuş macun neyi değiştirir?', q: `Dizüstü işlemcisi yük altında ${P} W üretiyor, ortam ${Ta} °C, θjc = ${fmt(JC)} K/W. Temiz durumda θcs = ${fmt(CSg)} K/W, θsa = ${fmt(SAg)} K/W. Yıllar sonra macun kurumuş (θcs = ${fmt(CSb)} K/W), kanatlar tozlanmış ve fan yavaşlamış (θsa = ${fmt(SAb)} K/W). İki durumda eklem sıcaklığı nedir? Çipin sınırı ${TJMAX} °C.`, given: [`P = ${P} W, Ta = ${Ta} °C`, `θjc = ${fmt(JC)} K/W`, `İyi: θcs = ${fmt(CSg)}, θsa = ${fmt(SAg)} K/W`, `Kötü: θcs = ${fmt(CSb)}, θsa = ${fmt(SAb)} K/W`], steps: [`İyi durum: Tj = ${Ta} + ${P} · (${fmt(JC)} + ${fmt(CSg)} + ${fmt(SAg)}) = ${Ta} + ${P} · ${fmt(JC + CSg + SAg)} = ${fmt(Tgood, 1)} °C.`, `Kötü durum: Tj = ${Ta} + ${P} · (${fmt(JC)} + ${fmt(CSb)} + ${fmt(SAb)}) = ${Ta} + ${P} · ${fmt(JC + CSb + SAb)} = ${fmt(Tbad, 1)} °C.`, `Kötü durumda hesaplanan değer sınırı ${fmt(Tbad - TJMAX, 1)} °C aşıyor. Gerçekte çip bu sıcaklığa çıkmaz: 95–100 °C’de gücünü kısar (P düşer) ya da kapanır.`], result: `Temiz: ${fmt(Tgood, 0)} °C, rahat. Tozlu ve kurumuş: hesapta ${fmt(Tbad, 0)} °C; pratikte sürekli kısma, performans kaybı ve kapanma. Fark yalnızca macun ve toz.` } },
        { fig: figCurve, caption: `Aynı yükte sıcaklık eğrisi: temiz sistem ${fmt(Tgood, 0)} °C’de dengeye gelir; tozlu ve kurumuş macunlu sistem yaklaşık ${fmt(tHit, 0)} saniyede 95 °C kısma eşiğine (kesik çizgi) ulaşır ve sonra 95–100 °C arasında testere dişi gibi gidip gelir (saat hızı inip çıkar).` },
        { h: 'Zincirleme arızalar' },
        { p: 'Sürekli sıcak çalışan bir kart sadece yavaşlamaz. **Elektrolitik kondansatörlerin** ömrü her 10 °C artışta yaklaşık yarıya iner (bkz. **Şişmiş veya kurumuş elektrolitik kondansatör**). Büyük BGA çiplerin altındaki lehim topları ısınma-soğuma döngüleriyle çatlar (bkz. **Soğuk ve çatlak lehim**). Pil yakınında ısı, lityum hücrenin kapasitesini hızla düşürür ve şişmeye yol açar (bkz. **Batarya arızası**). Ters yönde: fan sürücüsü ya da sıcaklık sensörü bozulursa, soğutma sağlam olduğu halde cihaz ısınma belirtisi gösterir. Kök nedeni bulmak için hem soğutma yolunu hem de onu yöneten elektroniği kontrol et.' },
      ],
    },
    {
      id: 'hazirlik',
      title: 'Aletler, malzeme ve güvenlik',
      blocks: [
        { table: { head: ['Alet / malzeme', 'Ne için', 'Not'], rows: [
          ['Uygun tornavida seti (yıldız, torx, ince düz)', 'Kasa ve soğutucu sökme', 'Vidaları sökme sırasına göre bir kâğıda diz'],
          ['Plastik açma aracı (spudger), pena', 'Klipsleri kırmadan kasa açma', 'Metal tornavidayla kasayı kanırtma'],
          ['Basınçlı hava (sprey ya da kompresör, düşük basınç)', 'Kanat ve fan tozunu üflemek', 'Fan kanadını tutarak üfle'],
          ['Yumuşak fırça, eski diş fırçası', 'Keçeleşmiş tozu sökmek', 'Antistatik fırça tercih et'],
          ['İzopropil alkol (≥ %99), tüy bırakmayan bez', 'Eski macunu temizlemek', 'Kolonya, ispirto, su kullanma'],
          ['Termal macun', 'Kılıf–soğutucu arası', 'Silikon esaslı, iletken olmayan, 4–8 W/(m·K)'],
          ['Isıl ped seti (0,5 / 1,0 / 1,5 / 2,0 mm)', 'Bellek, VRM, MOSFET', 'Kalınlığı kumpasla ölç'],
          ['IR termometre / termal kamera / ısıl çift', 'Sıcaklık ölçümü', 'Parlak metalde IR yanlış okur'],
          ['Multimetre (frekans ölçebilen)', 'Fan gerilimi, takometre frekansı', 'Osiloskop varsa daha iyi'],
          ['Kumpas', 'Ped kalınlığı', 'Eski pedin sıkışmamış kenarından ölç'],
          ['İnce makine yağı (fan yatağı için)', 'Kuru kovanlı yatak', 'WD-40 tipi çözücü sprey değil'],
        ] } },
        { h: 'İşe başlamadan güvenlik' },
        { steps: [
          'Cihazı şebekeden ayır. Dizüstü ve tablette kasayı açtıktan sonra ilk iş **batarya konnektörünü** sök.',
          'Güç kaynağı, invertör, amplifikatör gibi şebeke kartlarında soğutucu çoğu zaman yüksek gerilimli parçalara bağlıdır ve bulk kondansatör ≈ 325 V DC tutabilir. Kondansatörü ölçerek boşalt (bkz. **Tamirde güvenlik**). Bazı soğutucular şebeke potansiyelindedir; çalışırken dokunma.',
          'Basınçlı havayla temizlerken fanın kanadını bir kürdan ya da parmakla tut. Serbest dönen fan aşırı devire çıkar ve bir **jeneratör** gibi gerilim üretip anakarttaki fan sürücüsüne geri basabilir; ayrıca yatağı zarar görür.',
          'Tozu kapalı bir odada üfleme; maske tak, mümkünse dışarıda ya da aspiratörün önünde çalış.',
          'İzopropil alkol yanıcıdır. Kart tamamen kurumadan enerji verme, sıcak havya ve sıcak hava ile birlikte kullanma.',
          'ESD bilekliği tak; kasanın içindeki kart ve kablolar statik elektriğe duyarlıdır.',
        ] },
        { box: 'warn', text: 'Elektrik süpürgesini doğrudan karta ya da fana dayama: plastik hortum ucunda statik yük birikir ve fanı aşırı devirde döndürür. Ancak toz keçesini bir fırçayla gevşetip süpürgeyle **uzaktan** çekmek kabul edilebilir.' },
      ],
    },
    {
      id: 'teshis',
      title: 'Teşhis: adım adım ölçüm',
      blocks: [
        { p: 'Aşırı ısınmada amaç, zincirdeki **hangi halkanın** bozulduğunu bulmaktır: çip gereğinden fazla mı ısı üretiyor (yazılım, kısa devre), macun/ped mi kötü, soğutucu mu tıkalı, fan mı yavaş? Her halkanın kendine özgü bir sıcaklık imzası vardır.' },
        { h: '1. Sıcaklıkları sayıya çevir' },
        { steps: [
          'Cihazı soğukken aç, sistem sıcaklığını gösteren bir izleme programı ya da cihazın servis menüsünü aç. Boşta (idle) sıcaklığı ve fan devrini not et.',
          '10 dakika boyunca sabit yük ver (stres testi, video kodlama, oyun). Sıcaklık eğrisini, saat hızını ve fan devrini izle.',
          'Aynı anda soğutucu çıkışındaki havanın ve kanatların sıcaklığını IR termometreyle ölç. Parlak alüminyum IR’ı yansıttığı için üstüne bir parça siyah elektrik bandı yapıştırıp bandı ölç.',
          'Çip ile soğutucu arasındaki sıcaklık farkını (ΔT = Tçip − Tsoğutucu) ve soğutucu ile hava arasındaki farkı hesapla.',
        ] },
        { table: { head: ['Ölçülen durum', 'Normal', 'Arıza belirtisi', 'Sorunlu halka'], rows: [
          ['Dizüstü işlemci boşta', '35 – 55 °C', '> 65 °C', 'Macun, fan, arka planda yük'],
          ['Dizüstü işlemci yükte', '70 – 90 °C', '95 – 100 °C’de kısma', 'Toz, macun, fan'],
          ['Çip ile soğutucu farkı (yükte)', '< 25 – 30 °C', '> 40 °C', 'θcs: macun/ped, montaj baskısı'],
          ['Soğutucu ile çıkış havası farkı', '< 15 °C', 'Soğutucu sıcak, hava serin', 'θsa: toz keçesi, yavaş fan'],
          ['Fan devri yükte', 'Etiket değerinin %80–100’ü', '< %60 ya da 0', 'Fan yatağı, sürücü, PWM'],
          ['Güç kaynağı MOSFET soğutucusu', '< 70 °C', '> 90 °C', 'Ped, toz, fan, MOSFET kaybı'],
        ] } },
        { box: 'tip', title: 'İmzayı oku', text: 'Çip çok sıcak ama soğutucu ılık ise ısı çipten soğutucuya geçemiyor: **macun ya da ped** sorunu. Çip ve soğutucu ikisi de çok sıcak, çıkış havası zayıf ise ısı soğutucudan havaya atılamıyor: **toz ya da fan**. Çip boşta bile sıcak ve fan çalışıyorsa önce arka planda yük var mı bak, sonra çipin fazla akım çekip çekmediğini kontrol et (bkz. **Entegre (IC) arızası**).' },
        { h: '2. Fanı ölç' },
        { p: 'Fanlar bağlantı sayısına göre üç tiptir. 2 telli fan yalnızca besleme alır. 3 telli fanda üçüncü tel **takometre (TACH)** çıkışıdır: fan her devirde genellikle 2 darbe üretir. 4 telli fanda dördüncü tel **PWM** kontrol girişidir (tipik 25 kHz). Besleme genellikle 5 V (dizüstü) ya da 12 V (masaüstü, güç kaynağı) olur.' },
        { table: { head: ['Ölçüm', 'Nasıl', 'Sağlam', 'Arızalı'], rows: [
          ['Fan besleme gerilimi', 'DC V kipi, kırmızı + telde, siyah GND’de', '5 V ya da 12 V (PWM ile ortalaması değişir)', '0 V: sürücü/sigorta/konnektör'],
          ['Takometre frekansı', 'Hz kipi, TACH teli ile GND arası', 'devir/dk ÷ 30 (2 darbe/devir)', 'Sabit 0 ya da sabit yüksek gerilim'],
          ['Fan akımı', 'Seri ampermetre', 'Etiket akımına yakın (ör. 0,25 A)', 'Çok yüksek: yatak sıkışmış; 0: sargı kopuk'],
          ['Elle çevirme (enerjisiz)', 'Kanadı parmakla döndür', 'Serbest, birkaç tur döner, sessiz', 'Sıkı, takılıyor, eksenel boşluk, tıkırtı'],
          ['Kalkış', '%30 PWM ile çalıştır', 'Kendi kendine kalkar', 'Ancak elle itilince döner'],
        ] } },
        { example: { title: 'Örnek 2: Takometreden devir hesabı', q: `Dizüstü fanının TACH hattında multimetre ${fTach} Hz okuyor. Fan etiketinde/servis bilgisinde tam yükte ${rpmNom} devir/dk yazıyor ve sistem fanı tam devire zorluyor. Fan sağlam mı?`, given: [`f = ${fTach} Hz`, 'Devir başına 2 darbe', `Beklenen: ${rpmNom} devir/dk`], steps: [`Saniyedeki devir: ${fTach} / 2 = ${fTach / 2} devir/s.`, `Dakikadaki devir: ${fTach / 2} · 60 = ${rpm} devir/dk.`, `Beklenen değerin %${fmt((rpm / rpmNom) * 100, 0)}’i. Tam devir istenirken bu kadar düşük kalması yatak sürtünmesine işaret eder.`], result: `Fan ${rpm} devir/dk dönüyor, olması gerekenin yarısı: hava akışı da yaklaşık yarıya iner, θsa büyür. Önce temizle ve yatağı kontrol et; düzelmezse fanı değiştir.` } },
        { h: '3. Soğutucuyu söküp bak' },
        { p: 'Soğutucuyu söktüğünde gördüklerin teşhisi tamamlar. Macun izi **çipin tamamını** kaplamalı; kenarları kuru, ortası çatlak, toz gibi dağılan macun kurumuştur. Macunun yalnızca bir köşede iz bırakması soğutucunun yamuk oturduğunu gösterir. Isıl pedlerde parçanın izi pedin üzerine basılmış olmalı; iz yoksa ped hiç temas etmiyordu. Kanatların giriş yüzündeki toz keçesini fanın tarafından görmek için genellikle fanı sökmen gerekir.' },
        { fig: figSection, caption: 'Dizüstü soğutma kesiti: fan, havayı kanatlara iter; toz en çok kanatların giriş yüzünde keçe olur. Isı çipten macun üzerinden soğutucu tabanına, oradan ısı borusuyla kanatlara geçer.' },
      ],
    },
    {
      id: 'tamir',
      title: 'Tamir: adım adım',
      blocks: [
        { h: 'Sökme' },
        { steps: [
          'Cihazı şebekeden ve bataryadan ayır. Vidaları söktükçe yerlerine göre bir kâğıda ya da mıknatıslı tabloya diz; farklı uzunluktaki vidaları karıştırmak kartı delebilir.',
          'Fan kablosunu konnektöründen çek (kablodan değil, konnektörün gövdesinden tut).',
          'Soğutucunun vidalarını, üzerinde yazan **sıranın tersine** (genelde 4-3-2-1) yarımşar tur gevşeterek aç. Böylece soğutucu yamuk kalkmaz ve çipin köşesi zorlanmaz.',
          'Soğutucu yapışık kalıyorsa zorla kaldırma. Kurumuş macun çipi soketten koparabilir. Cihazı birkaç dakika çalıştırıp macunu ısıt ya da soğutucuyu hafifçe yana döndürerek (kaldırmadan) ayır.',
          'Isıl pedlerin hangi parçanın üstünde, hangi kalınlıkta olduğunu fotoğrafla.',
        ] },
        { h: 'Temizleme' },
        { steps: [
          'Fanı soğutucudan ayır. Kanatlarının arasındaki tozu fırçayla gevşet, kanadı tutarak basınçlı havayla üfle.',
          'Kanatların giriş yüzündeki keçeyi bir fırçayla ya da cımbızla tek parça halinde al; sonra kanat aralarını **egzoz yönünün tersinden** üfle ki toz içeri değil dışarı gitsin.',
          'Eski macunu önce kuru bir bezle sil, kalanını izopropil alkollü bezle temizle. Çipin üstü ve soğutucu tabanı parlak ve temiz olmalı. Çıplak kalıplı (die) çiplerde kalıbın kenarlarını kırmamaya dikkat et; plastik bir kartla kazı.',
          'Kartın yüzeyine taşmış macunu alkol ve fırçayla temizle. Bazı macunlar hafif iletken ya da kapasitiftir; çipin çevresindeki küçük kondansatörlerde kalmamalı.',
          'Fan yatağı kuruysa: kanadın altındaki etiketi kaldır, lastik tıpayı çıkar, eksene bir damla ince makine yağı damlat, tıpayı ve etiketi geri koy. Bu, kovanlı (sleeve) yataklarda işe yarar; bilyeli yataklı fanda ve eksenel boşluğu olan fanda değiştirme gerekir.',
        ] },
        { h: 'Termal macun ve ped seçimi' },
        { table: { head: ['Malzeme', 'Isıl iletkenlik', 'Kalınlık', 'Nerede', 'Dikkat'], rows: [
          ['Termal macun (silikon esaslı)', '4 – 8 W/(m·K)', '25 – 75 µm (sıkışmış)', 'İşlemci, ekran kartı çipi', 'İletken olmayanı seç'],
          ['Sıvı metal', '30 – 70 W/(m·K)', 'çok ince', 'Yalnız uzman işi', 'Elektriği iletir, alüminyumu aşındırır'],
          ['Isıl ped (silikon)', '1 – 12 W/(m·K)', '0,5 – 3 mm', 'Bellek, VRM, MOSFET, SSD', 'Orijinal kalınlığı koru'],
          ['Faz değiştiren ped', '≈ 6 – 8 W/(m·K)', '0,2 – 0,3 mm', 'İşlemci (macun yerine)', 'Isınınca akar; ilk çalışmada oturur'],
          ['Mika / silikon yalıtım pulu', '1 – 3 W/(m·K)', '0,1 – 0,3 mm', 'Güç kaynağında TO-220 MOSFET', 'Yalıtım şart: soğutucu ile metal sekme arasına'],
        ] } },
        { example: { title: 'Örnek 3: Pedin kalınlığı neden önemli?', q: `Bir VRM MOSFET’i ${Pvrm} W ısı üretiyor, 15 × 15 mm’lik bir alandan ${padK} W/(m·K) iletkenlikte pedle soğutucuya bağlı. Ped 0,5 mm ve 1,0 mm olursa ısıl direnci ve sıcaklık artışı ne olur? Yanlış (ince) ped konup arada 0,2 mm hava kalırsa?`, given: ['A = 15 × 15 mm = 2,25·10⁻⁴ m²', `k = ${padK} W/(m·K)`, `Hava: k = ${fmt(airK, 3)} W/(m·K)`, `P = ${Pvrm} W`], steps: [`θ = t / (k · A). 0,5 mm ped: θ = 0,0005 / (${padK} · 2,25·10⁻⁴) ≈ ${fmt(pad05, 2)} K/W; ΔT = ${Pvrm} · ${fmt(pad05, 2)} ≈ ${fmt(Pvrm * pad05, 1)} °C.`, `1,0 mm ped: θ ≈ ${fmt(pad10, 2)} K/W; ΔT ≈ ${fmt(Pvrm * pad10, 1)} °C.`, `0,2 mm hava boşluğu: θ = 0,0002 / (${fmt(airK, 3)} · 2,25·10⁻⁴) ≈ ${fmt(thAir, 0)} K/W; ΔT ≈ ${fmt(Pvrm * thAir, 0)} °C. Bu, parçanın bütün ısıyı başka yoldan atmaya çalışması demektir.`], result: `Pedin kalınlığını gereğinden büyük seçmek birkaç derece kaybettirir ve soğutucuyu çipten kaldırır; ince seçip hava bırakmak ise yüzlerce derecelik ısıl direnç yaratır. Kural: **orijinal kalınlıkta** ped, parçaya tam temas.` } },
        { box: 'mistake', title: 'Kalın ped, havada kalan çip', text: 'Bellek ya da VRM pedlerini "daha iyi soğusun" diye kalın seçmek, soğutucuyu birkaç milimetre kaldırır ve asıl işlemci ile temas bozulur. İşlemcide macun izi incelirse ya da hiç kalmazsa bunun nedeni budur. Pedi orijinal kalınlıkta seç; emin değilsen eski pedin sıkışmamış kenarını kumpasla ölç.' },
        { h: 'Macunu doğru miktarda sür' },
        { p: 'Macun bir **yalıtkan** kadar kötü olmasa da metale göre çok kötü iletir (metalin onda biri ile yüzde biri). Görevi yalnızca boşlukları doldurmaktır; ne kadar ince olursa o kadar iyi. Çok az macun kenarları kuru bırakır, çok fazla macun kalın bir tabaka oluşturur ve kenarlardan taşar.' },
        { fig: figPaste, caption: 'Soğutucu bastırıldıktan sonra macunun yayıldığı alan: az macun kenarları kuru bırakır; doğru miktar (küçük işlemcide pirinç tanesi, büyük kılıfta bezelye kadar ya da ince bir X) çipi tam örter; fazlası taşar ve tabakayı kalınlaştırır.' },
        { steps: [
          'Küçük kalıplı çipe (dizüstü işlemci, ekran kartı çipi) pirinç tanesi kadar macunu ortaya koy ya da çip boyunca ince bir çizgi çek.',
          'Büyük kılıflı çipe (masaüstü işlemci) bezelye kadar bir nokta ya da ince bir X yeterlidir. Yaymak istersen plastik bir kartla ince ve eşit bir kat yap.',
          'Isıl pedleri, koruyucu filmlerini **her iki yüzden** soyarak, fotoğraftaki yerlerine koy.',
          'Soğutucuyu dik indir, yana kaydırma. Vidaları üzerindeki sıraya göre (1-2-3-4) çaprazlama ve yarımşar tur sıkarak tamamla; aşırı sıkma.',
          'Fan kablosunu tak, kabloların fan kanadına değmediğinden emin ol.',
        ] },
        { h: 'Fanı değiştirme' },
        { p: 'Yatağı aşınmış, kanadı kırık ya da takometresi bozuk fanı değiştir. Yeni fanın **gerilimi, akımı, tel sayısı ve pin sırası, boyutu, kalınlığı ve hava yönü** aynı olmalıdır. 3 telli fan yerine 2 telli takarsan sistem takometre sinyali göremez ve "fan arızası" uyarısıyla cihazı kapatabilir. Akımı çok daha yüksek bir fan, anakarttaki fan sürücüsünü zorlar.' },
      ],
    },
    {
      id: 'test',
      title: 'Tamirden sonra test',
      blocks: [
        { steps: [
          'Kasayı kapatmadan önce bataryayı tak ve ilk açılışı yap. Fanın döndüğünü gözle ve sesle doğrula.',
          'Boşta 5 dakika bekle; çip sıcaklığını ve fan devrini not et. Boşta sıcaklık tamir öncesine göre belirgin biçimde düşmüş olmalı.',
          'Kasayı kapat, 15–20 dakika sabit yük ver. Sıcaklık eğrisini, saat hızını ve fan devrini izle: saat hızı düşmemeli (kısma yok), sıcaklık yükte 90 °C’nin altında dengeye gelmeli.',
          'Yük altında hava çıkışından sıcak ve güçlü hava geldiğini elle ya da IR termometreyle kontrol et.',
          'Yeni macunlu ilk günlerde sıcaklık 1–3 °C daha düşebilir (macunun oturması, faz değiştiren pedin akması).',
          'Pedli parçaların (VRM, bellek) sıcaklıklarını da termal kamerayla kontrol et: tamir öncesinden yüksekse ped temas etmiyordur.',
        ] },
        { table: { head: ['Ölçüm', 'Tamir öncesi (örnek)', 'Tamir sonrası (hedef)'], rows: [
          ['İşlemci boşta', '62 °C', '40 – 50 °C'],
          ['İşlemci 15 dk yükte', '98 °C, saat hızı düşüyor', '< 90 °C, saat hızı sabit'],
          ['Çip–soğutucu farkı', '45 °C', '< 25 °C'],
          ['Fan devri tam yükte', `${rpm} devir/dk`, `≈ ${rpmNom} devir/dk`],
          ['Çıkış havası', 'Ilık, zayıf', 'Sıcak, güçlü'],
        ] } },
        { calc: {
          title: 'Isıl hesap: eklem sıcaklığı ve pay',
          inputs: [
            { k: 'ta', label: 'Ortam sıcaklığı', v: Ta, unit: '°C' },
            { k: 'p', label: 'Çipin ısı gücü', v: P, unit: 'W' },
            { k: 'jc', label: 'θjc (datasheet)', v: JC, unit: 'K/W' },
            { k: 'cs', label: 'Arayüz malzemesi', v: 'taze', options: [['taze', 'Taze macun (0,1 K/W)'], ['kuru', 'Kurumuş macun (0,6 K/W)'], ['ped', 'Isıl ped 1 mm (0,5 K/W)'], ['yok', 'Macunsuz, kuru temas (2 K/W)']] },
            { k: 'sa', label: 'θsa (soğutucu + fan)', v: SAg, unit: 'K/W' },
            { k: 'tmax', label: 'Çipin sınırı Tj,max', v: TJMAX, unit: '°C' },
          ],
          out: ({ ta, p, jc, cs, sa, tmax }) => {
            const CS = { taze: 0.1, kuru: 0.6, ped: 0.5, yok: 2 }[cs];
            if (![ta, p, jc, sa, tmax].every((x) => Number.isFinite(x))) return 'Sayısal değer gir.';
            if (CS === undefined) return 'Arayüz malzemesini seç.';
            if (p < 0 || jc < 0 || sa <= 0) return 'Güç ve ısıl dirençler sıfır ya da pozitif olmalı (θsa > 0).';
            const t = tj(ta, p, jc, CS, sa);
            const tc = ta + p * (CS + sa);
            const margin = tmax - t;
            const pmax = (tmax - ta) / (jc + CS + sa);
            const verdict = margin >= 15 ? 'Rahat: payın yeterli.' : margin >= 0 ? 'Sınırda: sıcak bir günde ya da biraz tozla kısma başlar.' : 'Aşıyor: çip bu güçte çalışamaz; kısma ya da kapanma olur.';
            return `Tj ≈ ${fmt(t, 1)} °C, kılıf ≈ ${fmt(tc, 1)} °C. Pay: ${fmt(margin, 1)} °C. Bu soğutmayla en fazla ≈ ${fmt(Math.max(pmax, 0), 1)} W sürekli atılabilir. ${verdict}`;
          },
        } },
        { box: 'tip', text: 'Ölçümleri tamir fişine yaz: "öncesi 98 °C kısma, sonrası 78 °C". Hem müşteriye yapılan işi gösterir, hem de cihaz bir yıl sonra geri geldiğinde karşılaştırma yapmanı sağlar.' },
      ],
    },
    {
      id: 'onleme',
      title: 'Önleme, sık hatalar ve ne zaman tamir edilmez',
      blocks: [
        { box: 'mistake', title: 'Fazla macun', text: 'Macunu çipin üstüne tüp sıkar gibi dökmek: tabaka kalınlaşır, kenarlardan taşar, kart yüzeyindeki küçük parçaların arasına dolar. Sıcaklık iyileşmez, kötüleşir. Pirinç ya da bezelye tanesi yeterli.' },
        { box: 'mistake', title: 'Sadece dışarıdan üflemek', text: 'Havalandırma deliğinden basınçlı hava sıkmak, toz keçesini kanatların içine daha sıkı bastırabilir. Keçe giriş yüzündedir ve fanın tarafından alınmalıdır; çoğu zaman kasayı açmak gerekir.' },
        { box: 'mistake', title: 'Pedin filmini soymamak', text: 'Yeni ısıl pedin iki yüzünde ince koruyucu film vardır. Biri unutulursa ped plastik bir yalıtkan gibi davranır. Takmadan önce her iki yüzü de kontrol et.' },
        { box: 'mistake', title: 'Yalıtım pulunu unutmak', text: 'Güç kaynağındaki TO-220 MOSFET’in metal sekmesi çoğu zaman savak (D) potansiyelindedir ve şebeke gerilimi taşır. Yalıtım pulunu ve vida burcunu takmadan soğutucuya vidalarsan soğutucu canlı olur ya da kısa devre oluşur. Montajdan sonra sekme ile soğutucu arasının OL okuduğunu ölç.' },
        { h: 'Bakım önerileri' },
        { list: [
          'Dizüstü bilgisayarı yatak, yorgan, halı gibi yumuşak yüzeylerde kullanma; alttaki hava girişleri kapanır. Sert bir zemin ya da yükseltici altlık kullan.',
          'Evcil hayvanlı ve tozlu ortamlarda 12–18 ayda bir iç temizlik; diğerlerinde 2–3 yılda bir.',
          'Termal macun ortalama 3–5 yılda kurur; temizlikte soğutucuyu söktüysen macunu mutlaka yenile, eski macunu geri kullanma.',
          'Ağ cihazlarını, güç kaynaklarını kapalı dolap içine koyma; en az 10 cm hava boşluğu bırak.',
          'Fan sesindeki değişimi (tıkırtı, hırıltı) erken işaret say; fan tamamen durmadan değiştir.',
        ] },
        { h: 'Tamir mi, değişim mi?' },
        { table: { head: ['Durum', 'Karar', 'Neden'], rows: [
          ['Toz + kurumuş macun', 'Tamir (bakım)', 'Ucuz, kalıcı, hızlı'],
          ['Fan yatağı bitmiş', 'Fanı değiştir', 'Yağlama geçici çözüm; yedek fan ucuz'],
          ['Isı borusu (heat pipe) ezik ya da delik', 'Soğutucuyu komple değiştir', 'Isı borusu tamir edilemez'],
          ['Uzun süre sıcak çalışmış, BGA lehimleri çatlamış', 'Genelde kart değişimi', 'Yeniden toplama (reball) uzman işi, kalıcılığı belirsiz'],
          ['Çip boşta bile çok güç çekiyor (kısmi kısa)', 'Önce elektronik arıza teşhisi', 'Soğutma sorunu değil, çip/hat sorunu'],
        ] } },
        { box: 'life', text: 'Aynı cihaz kışın sorunsuz, yazın kapanıyorsa bu bir ipucudur: ortam sıcaklığındaki 10 °C artış, zincirin her yerine 10 °C ekler. Sınırda çalışan soğutma, ilk sıcak günde pes eder. Temizlikle bu payı geri kazanırsın.' },
      ],
    },
    {
      id: 'ozet',
      title: 'Özet ve kendini sına',
      blocks: [
        { p: 'Aşırı ısınma, ısının yolundaki bir tıkanıklıktır: macun, ped, soğutucu, toz, fan. Sıcaklıkları ölçerek hangi halkanın bozulduğunu bul, temizle, doğru miktarda macun ve doğru kalınlıkta ped kullan, fanın gerçekten döndüğünü devirle doğrula.' },
        { recap: [
          'Isı çipten havaya bir ısıl direnç zincirinden geçer: Tj = Ta + P · (θjc + θcs + θsa).',
          'Kurumuş macun θcs’yi, toz keçesi ve yavaş fan θsa’yı büyütür; sonuç kısma (throttling) ve acil kapanmadır.',
          'Çip sıcak, soğutucu ılık → macun/ped sorunu; ikisi de sıcak, hava zayıf → toz/fan sorunu.',
          'Fan devrini takometreden ölç: devir/dk = frekans · 60 / 2.',
          'Basınçlı havayla temizlerken fan kanadını tut; toz keçesini giriş yüzünden al.',
          'Eski macunu izopropil alkolle temizle; yeni macunu pirinç/bezelye kadar sür, soğutucuyu çaprazlama sık.',
          'Isıl pedi orijinal kalınlıkta seç, koruyucu filmlerini soy; hava boşluğu ısıl direnci yüzlerce kat artırır.',
          'Tamir öncesi ve sonrası sıcaklık, saat hızı ve fan devrini kaydet; kök neden olarak kullanım ortamını da düzelt.',
        ] },
        { check: [
          { q: `Bir çip ${P} W ısı üretiyor, θjc + θcs + θsa toplamı 1,5 K/W, ortam ${Ta} °C. Eklem sıcaklığı kaç olur?`, a: `Tj = ${Ta} + ${P} · 1,5 = ${fmt(Ta + P * 1.5, 1)} °C.` },
          { q: 'Yük altında çip 96 °C, soğutucu ise 50 °C. Sorun büyük olasılıkla hangi halkada?', a: 'Çip ile soğutucu arasındaki fark çok büyük (46 °C): ısı çipten soğutucuya geçemiyor. Termal macun kurumuş ya da soğutucu yamuk oturuyor (θcs).' },
          { q: 'TACH hattında 30 Hz ölçüyorsun. Fan kaç devir/dk dönüyor?', a: 'Devir başına 2 darbe: 30 / 2 = 15 devir/s, 15 · 60 = 900 devir/dk.' },
          { q: 'Basınçlı havayla fanı temizlerken neden kanadı tutarsın?', a: 'Serbest dönen fan aşırı devire çıkar, yatağı zarar görür ve jeneratör gibi gerilim üretip fan sürücüsüne geri basabilir.' },
          { q: 'Bellek pedini daha kalın bir pedle değiştirdin, işlemci sıcaklığı arttı. Neden?', a: 'Kalın ped soğutucuyu kaldırmış, işlemci ile soğutucu arasındaki temas bozulmuştur. Ped orijinal kalınlıkta olmalı.' },
          { q: 'Termal macunu neden ince sürersin?', a: 'Macun metale göre çok kötü iletir; görevi yalnızca mikroskobik boşlukları doldurmaktır. Kalın tabaka ısıl direnci artırır ve taşar.' },
          { q: 'Güç kaynağındaki MOSFET’i soğutucuya takarken neyi ölçersin?', a: 'MOSFET sekmesi (D) ile soğutucu arasının yalıtıldığını: diyot/direnç kipinde OL görmelisin. Yalıtım pulu ve vida burcu eksikse soğutucu canlı olur ya da kısa devre oluşur.' },
          { q: 'Hangi durumda soğutucuyu temizlemek yerine komple değiştirirsin?', a: 'Isı borusu ezilmiş, delinmiş ya da içindeki sıvı kaçmışsa; ısı borusu tamir edilemez.' },
        ] },
      ],
    },
  ],
};
