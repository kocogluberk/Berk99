// Tamir Atölyesi — Sıvı teması ve korozyon
import { svg, text, small, tick } from './draw.js';
import { plot } from '../lessons/kit.js';
const fmt = (v, d = 1) => v.toFixed(d).replace('.', ',');

// ---------------------------------------------------------------- hesaplanan değerler
const F = 96485; // C/mol
const M_CU = 63.55; // g/mol
const RHO_CU = 8.96; // g/cm³
// 1 mm uzunluğundaki bakır yolun kütlesi (g): w (mm), t (µm)
const traceMass = (wmm, tum, lmm = 1) => wmm * 0.1 * (tum * 1e-4) * (lmm * 0.1) * RHO_CU;
// Faraday: t = m · n · F / (I · M)
const dissolveTime = (I, wmm, tum, lmm = 1) => (traceMass(wmm, tum, lmm) * 2 * F) / (I * M_CU); // s
const I_LEAK = 100e-6;
const W_TR = 0.1;
const T_TR = 35;
const t_ex = dissolveTime(I_LEAK, W_TR, T_TR); // s
const m_ex = traceMass(W_TR, T_TR) * 1e6; // µg
// 24 saatte 1 mA ile çözülen bakır
const m_day = (1e-3 * 86400 * M_CU) / (2 * F) * 1000; // mg

// Batarya boşalması: 2 × AA, 2500 mAh
const CAP = 2500; // mAh
const I_SB = 0.005; // mA normal bekleme
const I_BAD = 1; // mA kalıntı kaçağı
const days_ok = CAP / I_SB / 24;
const days_bad = CAP / I_BAD / 24;
// Kaçak direnci: 3 V hat ile toprak arasında 10 kΩ kalıntı
const V_R = 3;
const R_RES = 10e3;
const I_RES = (V_R / R_RES) * 1000; // mA

// ---------------------------------------------------------------- şekiller
// Elektrokimyasal göç: anot (+) ve katot (−) ped arasında su filmi
const figMig = svg(
  text(250, 16, 'İki ped arasında su filmi ve gerilim: elektrokimyasal göç') +
    `<rect class="hb-fill" x="20" y="120" width="460" height="40"/><rect class="sk-s" x="20" y="120" width="460" height="40"/>` +
    small(250, 145, 'FR4') +
    `<rect class="sk-d" x="60" y="112" width="110" height="8"/><rect class="sk-d" x="330" y="112" width="110" height="8"/>` +
    small(115, 180, 'Anot: +3,7 V hattı') + small(115, 192, 'bakır çözülür (yenir)') +
    small(385, 180, 'Katot: toprak') + small(385, 192, 'dendrit büyür') +
    `<path class="hb-zone" d="M50 112 Q250 62 450 112 Z"/><path class="sk-s hb-dash" d="M50 112 Q250 62 450 112"/>` +
    small(250, 58, 'su + iyonlar (tuz, şeker, asit)') +
    `<path class="w-dcp" d="M150 112 L156 104 L162 112 L168 106"/>` +
    // iyon hareketi
    tick(185, 98, 225, 98) + tick(250, 98, 290, 98) + small(205, 109, 'Cu²⁺') + small(270, 109, 'Cu²⁺') +
    // dendrit
    `<path class="sk-s" d="M330 112 L318 104 L306 108 M318 104 L310 96 L298 98 M310 96 L304 88 M306 108 L294 106"/>` +
    small(350, 76, 'dendrit') +
    text(250, 214, 'Gerilim > 1,23 V: su ayrışır, anot bakırı iyon olarak gider'),
  500,
  222,
);

// İlk müdahale akışı
const step = (y, n, a, b, hot = false) =>
  `<rect class="${hot ? 'hb-danger' : 'hb-fill'}" x="60" y="${y}" width="380" height="34" rx="4"/><rect class="sk-s" x="60" y="${y}" width="380" height="34" rx="4"/>` +
  text(80, y + 21, String(n)) + small(100, y + 14, a, 'start') + small(100, y + 27, b, 'start');
const figFirst = svg(
  step(8, 1, 'Fişi çek / şarjdan ayır, cihazı KAPAT', 'Açık değilse açmayı deneme', true) + tick(250, 42, 250, 54) +
    step(56, 2, 'Bataryayı ayır (mümkünse hemen)', 'Kapalı cihazda da hatlar enerjili kalır', true) + tick(250, 90, 250, 102) +
    step(104, 3, 'Dışını kurula, suyu akıt, sallama', 'Pirince GÖMME: korozyon içeride sürer') + tick(250, 138, 250, 150) +
    step(152, 4, 'Sök: kapak, kalkan, konnektörler', 'Batarya, ekran, kamera ayrı') + tick(250, 186, 250, 198) +
    step(200, 5, 'IPA %99 + yumuşak fırça (gerekirse ultrason)', 'Kalkan altı ve entegre çevresi dahil') + tick(250, 234, 250, 246) +
    step(248, 6, 'Kurut: 50–60 °C, hava akışı, 4–24 saat', 'Sonra ölç, sonra akım sınırlı enerji'),
  500,
  290,
);

// Kalkan altı ve entegre altı kesit
const figUnder = svg(
  text(250, 16, 'Kalkan (shield) ve QFN altında kalan sıvı') +
    `<rect class="hb-fill" x="20" y="130" width="460" height="30"/><rect class="sk-s" x="20" y="130" width="460" height="30"/>` +
    small(450, 150, 'kart', 'end') +
    // kalkan
    `<path class="sk-s" d="M40 130 V56 H300 V130"/>` + small(170, 50, 'metal kalkan (kapak)') +
    // QFN
    `<rect class="sk-s" x="80" y="104" width="90" height="20" rx="2"/>` + small(125, 118, 'QFN') +
    `<rect class="sk-d" x="84" y="124" width="10" height="6"/><rect class="sk-d" x="156" y="124" width="10" height="6"/><rect class="sk-d" x="112" y="124" width="26" height="6"/>` +
    // küçük pasifler
    `<rect class="sk-s" x="200" y="116" width="22" height="14" rx="1"/><rect class="sk-s" x="240" y="116" width="22" height="14" rx="1"/>` +
    // sıvı
    `<path class="hb-zone" d="M60 130 Q60 120 75 122 H180 Q195 120 195 130 Z"/>` +
    `<path class="hb-zone" d="M226 130 Q233 122 240 130 Z"/>` +
    `<path class="hb-danger" d="M94 124 h18 v6 h-18 Z"/>` +
    tick(103, 176, 103, 131) + small(103, 188, 'pedler arası korozyon') +
    tick(233, 176, 233, 128) + small(240, 188, 'pasifler arası tuz köprüsü') +
    // açık bölge
    `<rect class="sk-s" x="340" y="110" width="60" height="20" rx="2"/>` + small(370, 124, 'IC') +
    small(380, 84, 'açıkta: çabuk kurur') + small(380, 96, 've kolay temizlenir') +
    small(170, 76, 'kalkan altı yavaş kurur,') + small(170, 88, 'korozyon gizli ilerler'),
  500,
  198,
);

const figRH = plot({
  series: [
    { fn: (rh) => 0.05 * Math.exp((rh - 30) / 18), label: 'temiz kart' },
    { fn: (rh) => 4 * Math.exp((rh - 30) / 11), label: 'kalıntılı kart' },
  ],
  x0: 30,
  x1: 95,
  y0: 0,
  y1: 2000,
  ticksY: [0, 500, 1000, 1500, 2000],
  xlabel: 'Bağıl nem (%)',
  ylabel: 'Kaçak akım (µA)',
  hlines: [{ y: I_BAD * 1000 }],
  w: 440,
  h: 210,
});

// ---------------------------------------------------------------- içerik
export default {
  sections: [
    {
      id: 'belirti',
      title: 'Belirtiler ve ilk gözlem',
      blocks: [
        { p: `Sıvı teması, tamir tezgâhına gelen cihazların büyük bir kısmının gerçek hikâyesidir; ama kullanıcı bunu her zaman söylemez. "Birden kapandı", "Şarj olmuyor", "Ses gitti", "Pili çabuk bitiyor" diye gelen cihazın içini açtığında beyaz-yeşil tuzlar, kararmış pinler ve su lekeleri görürsün. Sıvı hasarında asıl düşman su değil, **suyun taşıdığı iyonlar ve devrede kalan gerilimin başlattığı korozyondur**. Bu yüzden zaman çok önemlidir: ilk saatlerde doğru müdahale edilen cihaz çoğu zaman kurtulur, günlerce bekleyen cihazda yollar ve vialar yenmiş olur.` },
        { h: 'Kullanıcı şikâyeti ve gözlem' },
        { list: [
          `**Hemen sonra:** Cihaz kendiliğinden kapanır, yeniden başlar, ekranda çizgiler çıkar, tuşlar kendiliğinden basar, ısınır. Islak devrede kaçak akımlar sinyalleri bozar.`,
          `**Günler sonra:** "Kuruttum, çalıştı, sonra bozuldu" en tipik hikâyedir. Kuruyan su tuz bırakır; tuz nem çektikçe yeniden iletken olur, korozyon sessizce ilerler.`,
          `**Pil çabuk bitiyor:** Kart üstündeki kalıntı, besleme ile toprak arasında küçük bir kaçak direnç oluşturur; cihaz kapalıyken bile pil boşalır.`,
          `**Gözle:** Beyaz kristal (tuz, kalay oksit), yeşil-mavi pas (bakır hidroksit/karbonat), kararmış ya da donuklaşmış pinler, su lekesi halkaları, kalkan kenarlarında birikinti.`,
          `**Sıvı temas göstergesi:** Birçok cihazda içeride beyazken suyla kırmızıya dönen küçük etiketler bulunur; bunlar temasın olduğunu gösterir, nerede hasar olduğunu göstermez.`,
          `**Kokuyla:** Şekerli içecek ya da kahve kalıntısı belirgin kokar; deniz suyunda tuz izi kalır.`,
        ] },
        { table: { head: ['Sıvı türü', 'Tehlike', 'Not'], rows: [
          ['Musluk suyu', 'Orta: mineral ve klor iyonları', 'Hızlı temizlikle çoğu zaman kurtulur'],
          ['Deniz suyu', 'Çok yüksek: yoğun tuz (NaCl)', 'Saatler içinde ağır korozyon'],
          ['Kahve, çay, meşrubat', 'Yüksek: şeker + asit + yapışkan kalıntı', 'Kalıntı nem çeker, tuşları yapıştırır'],
          ['Kola, meyve suyu', 'Yüksek: fosforik/sitrik asit', 'Metali doğrudan aşındırır'],
          ['Saf (deiyonize) su', 'Düşük', 'Kendi başına zayıf iletken'],
          ['Alkali pil akıntısı (KOH)', 'Yüksek: kuvvetli baz', 'Önce zayıf asitle nötrle (aşağıya bak)'],
          ['Yoğuşma (nemli ortam)', 'Yavaş ama sürekli', 'Banyo, mutfak, dış ortam cihazları'],
        ] } },
        { p: `Yukarıdaki **3B tezgâhta** ilk müdahaleyi, sökmeyi, IPA ve fırça ile temizliği ve kalkan altını incelemeyi adım adım izleyebilirsin.` },
      ],
    },
    {
      id: 'neden',
      title: 'Neden olur?',
      blocks: [
        { p: `Saf su kötü bir iletkendir; ama gerçek hayattaki su tuz, mineral, asit ve şeker taşır. Bu iyonlar suyu iletken bir **elektrolite** çevirir. Kart üstünde iki ped arasında bir su filmi ve aralarında gerilim olduğunda küçük bir **elektroliz hücresi** kurulmuş olur.` },
        { fig: figMig, caption: 'Şekil 1 — Elektrokimyasal göç: pozitif hattaki (anot) bakır iyonlaşıp çözülür, toprak tarafında (katot) metal dendrit olarak birikir; sonunda ya yol kopar ya iki ped kısa devre olur.' },
        { h: 'Kısa korozyon kimyası' },
        { list: [
          `**Elektroliz:** İki ped arasındaki gerilim yaklaşık **1,23 V**'u geçince su ayrışmaya başlar (pratikte 1,5–2 V üstünde belirgin). 3,3 V, 3,7 V, 5 V hatların hepsi bu eşiğin üstündedir.`,
          `**Anot (pozitif ped):** Bakır elektron verip Cu²⁺ iyonu olarak çözünür: Cu → Cu²⁺ + 2e⁻. Pozitif hattaki yollar ve via kaplamaları bu yüzden "yenir".`,
          `**Katot (negatif ped):** İyonlar elektron alıp metal olarak geri çöker; ağaç dalına benzeyen **dendritler** büyür. Bu dendritler komşu pede ulaşınca kısa devre yapar.`,
          `**Kalıntılar:** Bakır hidroksit ve karbonat yeşil-mavi, kalay oksit beyaz renklidir. Klor iyonu (tuz) koruyucu oksit tabakasını deler ve korozyonu hızlandırır.`,
          `**Galvanik korozyon:** Gerilim olmasa bile farklı metaller (bakır, kalay, nikel, altın kaplama) elektrolit içinde pil oluşturur; daha aktif metal yavaşça çözülür.`,
        ] },
        { formula: 'm = I · t · M / (n · F)', where: 'm: çözünen metal (g), I: akım (A), t: süre (s), M: bakır için 63,55 g/mol, n: 2 (Cu²⁺), F: 96485 C/mol (Faraday sabiti)' },
        { p: `Bu yasa neden **enerjili ıslak cihazın** çok hızlı öldüğünü açıklar. 1 mA'lik bir kaçak akım 24 saatte yaklaşık **${fmt(m_day, 1)} mg** bakırı çözebilir. 0,1 mm genişliğinde, 35 µm kalınlığında 1 mm'lik bir yolun kütlesi ise yalnızca ≈ ${fmt(m_ex, 0)} µg'dır. Gerçek verim düşüktür ama büyüklük sırası açıktır: ince yollar ve via kaplamaları saatler-günler içinde yok olabilir.` },
        { h: 'Neden "kapalı cihaz" da güvende değil?' },
        { p: `Kapalı bir telefonda ya da dizüstünde batarya hâlâ bağlıdır: güç yönetim entegresi, gerçek zaman saati, şarj devresi ve batarya koruma hattı sürekli enerjilidir. Bu yüzden ilk iş **bataryanın ayrılmasıdır**. Şebekeli cihazda fiş takılıyken bekleme (standby) devresi çalışır; fiş çekilmelidir.` },
        { h: 'Zincirleme arızalar' },
        { list: [
          `Islak haldeyken enerji verilirse kısa devreler regülatörleri, güç yönetim entegresini ve şarj devresini yakabilir.`,
          `Korozyonun yediği geri besleme ya da toprak yolu, kuruduktan sonra besleme gerilimini kontrolsüz yükseltebilir.`,
          `Kalıntı kaçağı, mikrodenetleyicinin uyumasını engeller ya da sahte buton basmaları üretir.`,
          `Batarya konnektöründeki korozyon, şarj sırasında ısınmaya ve konnektörün erimesine yol açabilir.`,
        ] },
        { box: 'note', title: 'Kök neden', text: `Sıvı hasarında kök neden çoğu zaman bellidir ama tek bir olay olmayabilir: banyoda kullanılan cihaz, kapağı kapanmayan dış ortam sensörü, contası yıpranmış saat ya da yoğuşan bir dolap. Kullanıcıya ortamı sor; conta, kapak ve havalandırmayı düzelt. Ayrıca kartı temizledikten sonra "çalışıyor" diye bırakma: kalkan altında temizlenmemiş tuz, haftalar sonra arızayı geri getirir.` },
      ],
    },
    {
      id: 'hazirlik',
      title: 'Aletler, malzeme ve güvenlik',
      blocks: [
        { table: { head: ['Alet / malzeme', 'Ne için', 'Not'], rows: [
          ['İzopropil alkol (IPA) %99', 'Suyu ve kalıntıyı çözmek, kurutmak', '%70\'lik alkol %30 su içerir, kullanma'],
          ['Yumuşak antistatik fırça (diş fırçası boyu)', 'Kalıntıyı fırçalamak', 'Sert tel fırça pedleri kaldırır'],
          ['Köpük uçlu çubuk (foam swab)', 'Dar yerler', 'Pamuk çubuk tüy bırakır'],
          ['Deiyonize (saf) su', 'Şekerli/tuzlu kalıntıyı ilk yıkama', 'Ardından mutlaka IPA'],
          ['Ultrasonik temizleyici', 'Entegre altı ve dar boşluklar', 'Hassas parçaları önce sök (aşağıya bak)'],
          ['Kart temizleme sıvısı (flux remover)', 'Yapışkan kalıntı', 'Plastiklere uyumluluğu kontrol et'],
          ['Sıcak hava istasyonu, kalkan sökme aleti', 'Kalkan kapaklarını açmak', 'Bazı kalkanlar klipslidir'],
          ['USB mikroskop / büyüteç', 'Yenmiş yol ve via aramak', 'Eğik ışık'],
          ['Isıtma dolabı ya da ılık hava akışı', 'Kurutma (50–60 °C)', 'Batarya ayrı'],
          ['Multimetre, ayarlı güç kaynağı (akım sınırlı)', 'Ölçüm ve ilk enerji', 'mA ve µA kademeleri'],
          ['Nitril eldiven, gözlük, havalandırma', 'Kişisel koruma', 'IPA buharı yanıcıdır'],
        ] } },
        { h: 'İşe başlamadan güvenlik' },
        { steps: [
          `**Islak cihaza enerji verme.** Şarja takma, "çalışıyor mu" diye açmayı deneme. Her enerji verme denemesi korozyonu hızlandırır ve kısa devre riski taşır.`,
          `Şebekeli cihazda fişi çek; ıslak cihazda priz ve fişe dokunmadan önce ellerinin ve zeminin kuru olduğundan emin ol. Islak bir şebeke cihazı kaçak akım rölesini attırabilir; atıyorsa bu bir uyarıdır, rölenin üstünden geçmeye çalışma.`,
          `Lityum batarya sıvıyla temas ettiyse ve **şişmiş, ısınmış ya da tıslıyorsa** hemen yanmaz bir kaba (metal kova, kum) al ve açık havada izle. Şişmiş bataryayı şarj etmek ya da delmek yangına yol açar (bkz. **Batarya arızası**).`,
          `IPA yanıcıdır: açık alevden, kıvılcımdan ve sıcak havyadan uzak tut; buharını havalandır. IPA ile ıslak kartı sıcak havayla kurutmaya çalışma.`,
          `Ultrasonik temizleyicide yanıcı çözücü kullanacaksan cihazın buna uygun olduğundan emin ol; çoğu ev tipi cihaz yalnız su bazlı çözeltiler içindir.`,
          `Pil akıntısı (KOH) cildi tahriş eder: eldiven ve gözlük kullan.`,
          `ESD: kartı topraklı altlıkta işle, özellikle kurutmadan sonra kuru havada statik yük artar.`,
        ] },
        { box: 'mistake', title: 'Pirince gömmek', text: `Islak cihazı pirince gömmek en yaygın ama en zararlı "çözümdür". Pirinç cihazın içindeki suyu çekmez (kart kalkanın ve ekranın altındaki su yerinde kalır), yalnızca dış yüzeyi kurutur. Üstelik pirinç tozu ve nişasta portlara dolar. Asıl zarar ise **zaman kaybıdır**: cihaz pirinçte beklerken iç korozyon ilerler. Doğru yol: bataryayı ayır, sök, temizle, kurut.` },
      ],
    },
    {
      id: 'ilk-mudahale',
      title: 'İlk müdahale: ilk saatte ne yapılır?',
      blocks: [
        { fig: figFirst, caption: 'Şekil 2 — Sıvı temasından sonra ilk müdahale sırası. Kırmızı adımlar ilk dakikalarda yapılır.' },
        { steps: [
          `**Enerjiyi kes:** Cihaz açıksa hemen kapat; şarjdaysa önce şarj kablosunu prizden çek (ıslak elle kabloyu tutma), sonra cihazdan ayır. Şebekeli cihazda fişi çek.`,
          `**Bataryayı ayır:** Çıkarılabilir pilse hemen çıkar. Telefon ve tablet gibi yapışık bataryalı cihazlarda kullanıcı açamıyorsa en kısa sürede servise getirmesini söyle; açabiliyorsan ilk iş batarya konnektörünü ayırmak.`,
          `**Dışını kurula, suyu akıt:** Cihazı portları aşağı bakacak şekilde tut, emici bir bezle sil. Sallama: su daha derine yayılır. Saç kurutma makinesiyle sıcak hava üfleme: suyu içeri iter, plastikleri ve ekranı ısıtır.`,
          `**Sıvıyı not et:** Ne döküldü (su, deniz suyu, kahve, kola)? Ne kadar süre önce? Cihaz o sırada açık mıydı, şarjda mıydı? Bu bilgiler hasarın büyüklüğünü ve temizlik yöntemini belirler.`,
          `**Bekletmeden sök:** Saatler önemlidir. Arka kapak, vidalar, batarya, ekran ve kamera konnektörleri, kalkanlar. Sökerken her parçayı ayrı kaba koy ve fotoğrafla.`,
        ] },
        { box: 'tip', title: 'Şekerli ve tuzlu sıvıda önce su', text: `Kahve, meşrubat ya da deniz suyunda kalıntı IPA'da iyi çözünmez; şeker ve tuz suda çözünür. Önce kartı deiyonize (saf) suyla nazikçe çalkala ya da fırçala, kalıntıyı çöz; hemen ardından IPA %99 ile suyu uzaklaştır. Musluk suyunu kullanma: yeni mineral bırakır.` },
      ],
    },
    {
      id: 'teshis',
      title: 'Teşhis: adım adım ölçüm',
      blocks: [
        { p: `Sıvı hasarında teşhis, temizlikle iç içedir: önce görülebilen kalıntıyı temizler, sonra ölçer, ölçüm bir bölgeyi işaret edince o bölgeyi daha derin incelersin. Ölçümlerin hepsi **önce enerjisiz** yapılır.` },
        { fig: figUnder, caption: 'Şekil 3 — Kalkan ve entegre altındaki sıvı: açık bölgeler çabuk kurur, ama kalkan altında ve QFN/BGA altında kalan sıvı gizli korozyon yaratır.' },
        { h: 'İnceleme ve ölçüm sırası' },
        { steps: [
          `**Göz:** Mikroskopla tüm kartı tara; özellikle batarya konnektörü, şarj soketi, güç yönetim entegresi çevresi, bobinler ve kalkan kenarları. Yeşil-beyaz birikinti, kararmış via, kabarmış maske ara.`,
          `**Kalkanları aç:** Klipsli kalkanlar cımbız ya da ince bir spudger ile kaldırılır. Lehimli kalkanı sıcak havayla, çevredeki parçaları kapton bantla koruyarak sök. Sıvı hasarında kalkan altını **görmeden** iş bitmiş sayılmaz.`,
          `**Besleme hatlarında kısa devre:** Multimetreyi direnç kipine al, siyah probu toprağa (batarya eksi ucu, kalkan, USB kılıfı), kırmızıyı her besleme hattına (VBAT, VSYS, 5 V, 3,3 V, 1,8 V; bobin ya da büyük kondansatör uçlarından) koy. Değeri bilinen sağlam kartla ya da aynı kartın önceki ölçümüyle karşılaştır.`,
          `**Diyot kipi ile hat karşılaştırma:** Kırmızı probu toprağa, siyahı hattın üstüne koy (ters diyot ölçümü). Sağlam hatlarda tipik 0,3–0,7 V görürsün; korozyonlu ya da kaçaklı hat belirgin düşük (0,0–0,2 V) okur. Simetrik hatları (ör. iki USB veri hattı, ses kanalları) birbirleriyle karşılaştır.`,
          `**Süreklilik:** Şüpheli via ve yollarda iki uç arasında bip ara (bkz. **Kopmuş yol ve kalkmış ped**). Korozyon önce viaları yer.`,
          `**Akım sınırlı ilk enerji:** Batarya yerine ayarlı güç kaynağını bağla (ör. 3,8 V, sınır 100–200 mA). Kapalıyken çekilen akım birkaç µA–birkaç mA olmalı; yüzlerce mA ve gerilimin düşmesi kısa devre demektir.`,
          `**Isınan noktayı bul:** Kısa devre varsa sınırı kontrollü artır (ör. 1 A), termal kamerayla ya da IPA damlatıp hangi noktada önce buharlaştığını izleyerek ısınan parçayı bul. Islak hasarlı kartta genellikle küçük seramik kondansatörler ya da güç entegresi kısa devre olur.`,
          `**Bekleme akımı:** Cihaz çalışıyorsa kapalı haldeki akımı µA kademesinde ölç. Normalden fazlası, temizlenmemiş kalıntı kaçağıdır.`,
        ] },
        { table: { head: ['Ölçüm', 'Sağlam', 'Sıvı hasarı belirtisi'], rows: [
          ['VBAT ↔ GND direnci', 'Yüz kΩ\'lar, kondansatör dolarken yükselen', '1–50 kΩ sabit (kaçak) ya da 0–2 Ω (kısa)'],
          ['3,3 V hattı ↔ GND (diyot kipi, ters)', '0,3–0,6 V', '0,00–0,05 V bip (kısa), 0,1–0,2 V (kaçak)'],
          ['Veri hatları (D+ / D−), diyot kipi', 'İkisi aynı, 0,5–0,7 V', 'Biri farklı ya da OL'],
          ['Via üst ↔ alt yüz', 'Bip', 'OL ya da birkaç Ω'],
          ['Kapalıyken akım (akım sınırlı besleme)', 'µA – birkaç mA', 'Yüzlerce mA, gerilim düşüyor'],
          ['Uzaktan kumanda bekleme akımı (2×AA)', `≈ ${fmt(I_SB * 1000, 0)} µA`, `≈ ${fmt(I_BAD * 1000, 0)} µA ve üstü`],
        ] } },
        { fig: figRH, caption: `Şekil 4 — Bağıl neme göre yüzey kaçak akımı (temsilî): kalıntılı kartta nem arttıkça kaçak üstel olarak büyür. Kesikli çizgi ${fmt(I_BAD * 1000, 0)} µA: 2×AA pili yaklaşık ${fmt(days_bad, 0)} günde bitiren kaçak düzeyi. Bu yüzden "kuruttum çalıştı" denen cihaz nemli bir günde yeniden bozulur.` },
        { example: {
          title: 'Kumandanın pili neden birkaç ayda bitiyor?',
          q: `Çay dökülmüş bir uzaktan kumanda kurutulmuş ve çalışıyor, ama 2×AA (${CAP} mAh) piller çok çabuk bitiyor. Bekleme akımı ${fmt(I_BAD * 1000, 0)} µA ölçülüyor; sağlam kumandada ${fmt(I_SB * 1000, 0)} µA. Pil ömrü ne olur?`,
          given: [`C = ${CAP} mAh`, `I(sağlam) = ${fmt(I_SB, 3)} mA`, `I(arızalı) = ${fmt(I_BAD, 1)} mA`],
          steps: [
            `Sağlam: t = C / I = ${CAP} / ${fmt(I_SB, 3)} = ${fmt(CAP / I_SB, 0)} saat ≈ ${fmt(days_ok / 365, 0)} yıl (pratikte pilin kendi kendine boşalması sınırlar).`,
            `Arızalı: t = ${CAP} / ${fmt(I_BAD, 1)} ≈ ${fmt(CAP / I_BAD, 0)} saat ≈ ${fmt(days_bad, 0)} gün; tuşlara basmanın akımı da eklenince çok daha kısa.`,
            `Kaçak direnci: R = V / I = 3 V / ${fmt(I_BAD, 1)} mA = ${fmt(3 / I_BAD, 0)} kΩ: kartta birkaç kΩ'luk bir kalıntı köprüsü var.`,
          ],
          result: 'Kart deiyonize su + IPA ile tuş matrisinin altı dahil temizlenince bekleme akımı normale döner. Kök neden kalıntıdır, pil değil.',
        } },
      ],
    },
    {
      id: 'tamir',
      title: 'Tamir: adım adım',
      blocks: [
        { h: 'A) Sökme ve temizlik' },
        { steps: [
          `Bataryayı, ekranı, kamera modüllerini, hoparlör ve mikrofonları, titreşim motorunu karttan ayır. Bu parçalar ayrı ayrı değerlendirilir.`,
          `Kalkanları sök ya da kapaklarını kaldır. Etiketleri, köpükleri ve yapışkan bantları kaldır; altlarında su ve tuz birikir.`,
          `Şekerli/tuzlu sıvıysa önce deiyonize suyla yıka. Ardından kartı IPA %99'a batırarak ya da bol IPA dökerek fırçala. Fırçayı tek yönde, kalıntıyı kart kenarına doğru sürükle.`,
          `Entegre çevresinde ve altında: fırçayı entegrenin kenarına paralel tut, IPA'yı kenardan içeri akıt, karttı eğip akıtarak dışarı al. Gerekirse ultrasonik temizleyiciye geç.`,
          `Yeşil korozyon ürünlerini yumuşak fırça ile kaldır; inatçı birikintide fiber kalem ya da kürdan kullan. Bakırı ve pedleri kazıyıp inceltme.`,
          `Konnektör pinlerinin aralarını köpük çubuk ve IPA ile temizle; konnektörün dişi tarafına kontak temizleyici sıkabilirsin.`,
          `Son durulamayı temiz IPA ile yap ki çözülmüş kalıntı kartta kurumasın.`,
        ] },
        { h: 'B) Ultrasonik temizleyici: ne zaman, nasıl?' },
        { p: `Ultrasonik temizleyici, sıvı içinde mikro kabarcıklar oluşturup patlatarak (kavitasyon) entegre ve kalkan altı gibi fırçanın ulaşamadığı yerleri temizler. Etkilidir ama her parçaya uygun değildir.` },
        { table: { head: ['Parça', 'Ultrason?', 'Neden'], rows: [
          ['MEMS mikrofon', 'Hayır, önce sök', 'İnce zar titreşimle yırtılır; ses deliğinden sıvı girer'],
          ['Buzzer, hoparlör, kulaklık hoparlörü', 'Hayır', 'Zar ve bobin hasar görür'],
          ['Ekran ve dokunmatik', 'Asla', 'Katmanlar arasına sıvı girer, lekeler kalıcı olur'],
          ['Kamera modülü', 'Hayır', 'Lens arkasına sıvı ve kir girer'],
          ['Basınç ve nem sensörü', 'Hayır', 'Açık sensör yüzeyi bozulur'],
          ['Kristal osilatör (özellikle büyük, kılıflı)', 'Riskli', 'Kristal rezonans frekansında çatlayabilir'],
          ['Titreşim motoru, MEMS ivmeölçer/jiroskop', 'Riskli', 'Mekanik iç yapı zarar görebilir'],
          ['Batarya', 'Asla', 'Kısa devre, yangın'],
          ['Çıplak kart, entegre ve pasifler', 'Evet', 'Kısa süre (2–5 dk), uygun çözeltide'],
        ] } },
        { list: [
          `Uygun çözelti: ultrasonik cihazın izin verdiği kart temizleme sıvısı ya da deiyonize su + az kart temizleyici; ardından IPA durulaması.`,
          `Kartı tankın dibine değdirmeden sepette ya da askıda tut; 2–5 dakikalık kısa çevrimler kullan, arada kontrol et.`,
          `Sıcaklığı 40–50 °C'yi geçirme; etiketler ve plastik konnektörler zarar görebilir.`,
          `Ultrason sonrası kartı mutlaka tamamen kurut; entegre altında kalan sıvı yine korozyon yapar.`,
        ] },
        { h: 'C) Kurutma' },
        { steps: [
          `Kartı temiz IPA ile son kez durula; IPA suyu kendine alır ve çabuk buharlaşır.`,
          `Basınçlı hava (yağsız, düşük basınç) ile konnektör ve entegre altındaki sıvıyı üfle; kartı farklı açılarla tut.`,
          `Ilık hava akışı ya da ısıtma dolabında **50–60 °C**'de kurut: IPA ile durulanmış kart için 2–4 saat, ağır ıslanmış ve kalkanlı kart için 12–24 saat. 70 °C'nin üstüne çıkma; plastik konnektörler, etiketler ve bazı parçalar zarar görür. Bataryayı asla ısıtma.`,
          `Kurutmadan sonra mikroskopla yeniden bak: beyaz iz kalmışsa temizlik eksiktir, tekrarla.`,
        ] },
        { h: 'D) Yenmiş yol ve via onarımı' },
        { p: `Temizlikten sonra ölçümler bir hattı işaret ediyorsa o hattı uçtan uca takip et. Korozyon genellikle **pozitif besleme taşıyan** pedleri ve viaları yer. Entegre altındaki pedler yenmişse entegreyi sıcak hava ile sök, altını temizle, pedleri kontrol et; kopmuş ped ve yollar için **Kopmuş yol ve kalkmış ped** anlatımındaki köprü teli yöntemini uygula. Kısa devre olan küçük seramik kondansatörü sök: kondansatör kısa devresi gerçekten kalkıyor mu, ölç; çoğu zaman tek bir kondansatör tüm hattı çökertir.` },
        { box: 'warn', title: 'Pil akıntısında farklı işlem', text: `Alkali pil akıntısı (potasyum hidroksit, beyaz-mavi kristal) bazdır. Önce eldivenle kristalleri kuru fırçayla al, sonra seyreltik sirke ya da limon tuzu (sitrik asit) çözeltisine batırılmış çubukla nötrle, ardından deiyonize su ve IPA ile durula. Pil yaylarındaki yenmiş nikel kaplama zımparalanıp kalaylanabilir ya da yay değiştirilir.` },
        { calc: {
          title: 'Enerjili ıslak kartta yol ne kadar sürede yenir? (Faraday)',
          inputs: [
            { k: 'i', label: 'Kaçak akım', v: 100, unit: 'µA' },
            { k: 'w', label: 'Yol genişliği', v: 0.1, unit: 'mm' },
            { k: 't', label: 'Bakır kalınlığı', v: 35, unit: 'µm' },
            { k: 'eff', label: 'Verim (gerçekte düşük)', v: 'b', options: [['a', '%100 (teorik üst sınır)'], ['b', '%10 (tipik)'], ['c', '%1 (iyimser)']] },
          ],
          out: (v) => {
            const i = Number(v.i) * 1e-6;
            const w = Number(v.w);
            const t = Number(v.t);
            const eff = { a: 1, b: 0.1, c: 0.01 }[v.eff];
            if (!(i > 0) || i > 1) return 'Akımı 0,1 µA – 1 A (1 000 000 µA) arasında gir.';
            if (!(w > 0) || w > 10) return 'Yol genişliğini 0,01–10 mm arasında gir.';
            if (!(t > 0) || t > 210) return 'Bakır kalınlığını 1–210 µm arasında gir.';
            if (!eff) return 'Verimi seç.';
            const s = dissolveTime(i * eff, w, t);
            const pretty = s < 3600 ? `${fmt(s / 60, 0)} dakika` : s < 172800 ? `${fmt(s / 3600, 1)} saat` : `${fmt(s / 86400, 1)} gün`;
            return `1 mm yol (${fmt(traceMass(w, t) * 1e6, 0)} µg bakır) yaklaşık ${pretty} içinde tamamen çözülebilir. Islak kartta enerji = hızlı ölüm: bataryayı hemen ayır.`;
          },
        } },
        { example: {
          title: 'Islakken şarja takılan cihaz',
          q: `Bir cihaz ıslakken şarja takılmış; 0,1 mm × 35 µm'lik bir sinyal yolundan su filmi üzerinden ≈ ${fmt(I_LEAK * 1e6, 0)} µA kaçak akıyor. %100 verimde 1 mm yol ne kadar sürede çözülür?`,
          given: [`I = ${fmt(I_LEAK * 1e6, 0)} µA`, `1 mm yolun kütlesi ≈ ${fmt(m_ex, 0)} µg`, 'n = 2, M = 63,55 g/mol'],
          steps: [
            `Hacim: 1 mm × 0,1 mm × 0,035 mm = ${fmt(W_TR * T_TR * 1e-3, 4)} mm³ → kütle ${fmt(m_ex, 0)} µg (8,96 g/cm³).`,
            `t = m · n · F / (I · M) = ${fmt(m_ex * 1e-6, 7)} · 2 · 96485 / (${fmt(I_LEAK, 4)} · 63,55) ≈ ${fmt(t_ex, 0)} s.`,
            `Yani ≈ ${fmt(t_ex / 60, 0)} dakika; verim %10 olsa bile birkaç saat.`,
          ],
          result: 'Islak ve enerjili kartta ince yollar saatler içinde kopabilir. Bu yüzden ilk iş her zaman enerjiyi ve bataryayı ayırmaktır.',
        } },
      ],
    },
    {
      id: 'test',
      title: 'Tamirden sonra test',
      blocks: [
        { steps: [
          `**Tam kuruluk kontrolü:** Kartta, konnektörlerde ve kalkan altında sıvı ya da beyaz iz kalmadığını mikroskopla doğrula.`,
          `**Enerjisiz ölçümler:** Besleme hatlarının toprağa direncini ve diyot kipi değerlerini tamir öncesiyle ve sağlam referansla karşılaştır.`,
          `**İlk enerji:** Batarya yerine ayarlı güç kaynağı (ör. 3,8 V, 200 mA sınır) ya da şebekeli cihazda seri lamba. Kapalı akımı ölç: normal değerde olmalı.`,
          `**Açılış:** Akım sınırını kademeli artırıp cihazı aç; açılış akımının normal profilde olduğunu (yükselip sonra oturduğunu) gözle.`,
          `**Fonksiyon testi:** Her alt sistemi tek tek dene: şarj, ses (mikrofon/hoparlör), kamera, dokunmatik, tuşlar, kablosuz bağlantı, sensörler.`,
          `**Isınma:** 30 dakika çalıştır, termal kamera ya da elle (enerjisiz tarafta) belirgin sıcak nokta ara.`,
          `**Nem testi ve izleme:** Mümkünse cihazı bir-iki gün gözlem altında tut; kalıntı kaçağı nemli havada ortaya çıkar. Bekleme akımını yeniden ölç.`,
          `**Batarya:** Sıvıya maruz kalmış bataryayı gerilim, iç direnç ve şişme açısından değerlendir; şüphe varsa değiştir.`,
        ] },
        { table: { head: ['Kontrol', 'Geçer', 'Kalır'], rows: [
          ['Mikroskop: kalkan altı, konnektörler', 'Temiz, iz yok', 'Beyaz/yeşil kalıntı'],
          ['Kapalıyken akım', 'Referansla aynı', 'Fazla ve zamanla değişen'],
          [`3 V hat ↔ GND`, 'Yüksek ve kararlı', `${fmt(R_RES / 1000, 0)} kΩ gibi sabit düşük değer (≈ ${fmt(I_RES, 1)} mA kaçak)`],
          ['24–48 saat gözlem', 'Arıza yok', 'Aralıklı kapanma, sahte tuş'],
        ] } },
      ],
    },
    {
      id: 'onleme',
      title: 'Önleme, sık hatalar ve ne zaman tamir edilmez',
      blocks: [
        { box: 'mistake', title: '"Çalışıyor mu" diye açmak', text: `Islak cihazı açmayı denemek ya da şarja takmak, hem kısa devreyle anında hasar hem de hızlandırılmış korozyon demektir. Kullanıcıya ilk iş olarak cihazı **kapatmasını ve açmayı denememesini** söyle.` },
        { box: 'mistake', title: 'Sıcak havayla ya da fırında kurutmak', text: `Saç kurutma makinesi suyu içeri iter; fırın ya da kalorifer peteği üstü plastikleri büker, ekranı ve bataryayı bozar. 50–60 °C'lik kontrollü ılık ortam ve IPA durulaması yeterlidir.` },
        { box: 'mistake', title: 'Yalnız görünen yeri temizlemek', text: `Kalkan altını açmadan, konnektörleri sökmeden yapılan temizlik eksiktir. Gizli kalıntı haftalar sonra arızayı geri getirir; müşteri "tamir edildi, yine bozuldu" der.` },
        { box: 'mistake', title: '%70 alkol ya da kolonya kullanmak', text: `%70'lik alkol %30 su içerir; kolonya parfüm ve yağ bırakır. Kart temizliğinde IPA %99 ya da kart temizleme sıvısı kullan.` },
        { box: 'mistake', title: 'Ekranı ve mikrofonu ultrasona atmak', text: `MEMS mikrofon, hoparlör, ekran, kamera ve batarya ultrasonik temizleyiciye girmez; önce sökülür. Kartta sökülemeyen MEMS mikrofonun ses deliğini kapton bantla kapat ve ultrason yerine fırça kullan.` },
        { h: 'Tamir mi, değişim mi?' },
        { list: [
          `**Hızlı müdahale edilmiş, enerjisiz kalmış cihaz:** Temizlik ve kurutmayla çoğu zaman tamamen kurtulur; ekonomik.`,
          `**Islakken uzun süre enerjili kalmış, yaygın yeşil korozyon:** Çok sayıda yenmiş via ve yol; iş saatleri sürer, garanti zor. Cihaz değeri düşükse veri kurtarma yapılıp kart değiştirilir.`,
          `**Deniz suyu ile uzun temas:** Kart çoğu zaman ekonomik olarak kurtarılamaz; önce veri kurtarma hedeflenir.`,
          `**BGA altı korozyon:** Reballing ya da kart değişimi gerektirir; uzmanlık ve ekipman ister.`,
          `**Şebekeli cihazda yanık ve karbonlaşma:** Yalıtım güvenilmez hâle gelmiştir; kartı değiştir.`,
        ] },
        { h: 'Bakım ve önleme' },
        { list: [
          `Banyo, mutfak, dış ortam gibi nemli yerlerdeki cihazların contalarını ve kapaklarını kontrol et; yıpranmış contayı değiştir.`,
          `Uzun süre kullanılmayacak pilli cihazlardan pilleri çıkar; pil akıntısı en sık korozyon nedenlerinden biridir.`,
          `Dış ortam elektroniğinde (sensör, aydınlatma sürücüsü) kartı **koruyucu vernik (conformal coating)** ile kaplamak nemden ve yoğuşmadan korur.`,
          `Kullanıcıya ilk müdahale kuralını öğret: kapat, bataryayı ayır, pirince gömme, hemen servise getir.`,
        ] },
      ],
    },
    {
      id: 'ozet',
      title: 'Özet ve kendini sına',
      blocks: [
        { recap: [
          'Sıvı hasarında asıl düşman iyonlar ve devrede kalan gerilimdir: 1,23 V üstünde elektroliz başlar, anot tarafındaki bakır çözülür.',
          'İlk müdahale: enerjiyi kes, bataryayı ayır, açmayı deneme, pirince gömme, hemen sök.',
          'Şekerli ve tuzlu sıvıda önce deiyonize su, ardından IPA %99; fırça yumuşak ve antistatik olmalı.',
          'Ultrasonik temizleyici etkilidir ama MEMS mikrofon, hoparlör, buzzer, ekran, kamera ve batarya önce sökülür.',
          'Kurutma 50–60 °C ılık ortamda yapılır; 70 °C üstü ve sıcak hava tabancası zararlıdır.',
          'Kalkan altı ve entegre altı mutlaka incelenir; korozyon önce viaları ve pozitif hattaki yolları yer.',
          'Teşhiste besleme hatlarının toprağa direnci, diyot kipi karşılaştırması ve akım sınırlı ilk enerji kullanılır.',
          'Kalıntı kaçağı nemle büyür; test 24–48 saat izleme ve bekleme akımı ölçümüyle tamamlanır.',
        ] },
        { check: [
          { q: 'Islak cihaz için ilk üç adım nedir?', a: 'Enerjiyi kes (kapat, şarjdan ve prizden ayır), bataryayı ayır, açmayı ya da şarj etmeyi deneme; sonra en kısa sürede sök ve temizle.' },
          { q: 'Pirince gömmek neden önerilmez?', a: 'Pirinç cihazın içindeki suyu çekmez, yalnız dış yüzeyi kurutur; nişasta ve toz portlara dolar; en önemlisi beklerken iç korozyon ilerler ve zaman kaybedilir.' },
          { q: 'Neden %70 alkol yerine IPA %99 kullanılır?', a: '%70 alkol %30 su içerir; amaç suyu uzaklaştırmak olduğu için neredeyse susuz IPA gerekir. IPA hızla buharlaşır ve kalıntı bırakmaz.' },
          { q: 'Ultrasonik temizleyiciye hangi parçalar girmez?', a: 'MEMS mikrofon, hoparlör/buzzer, ekran ve dokunmatik, kamera modülü, basınç/nem sensörü ve batarya; kristal ve MEMS hareket sensörleri de risklidir.' },
          { q: 'Korozyon neden en çok pozitif hattaki yolları ve viaları yer?', a: 'Elektrolizde pozitif ped anot olur; bakır elektron verip Cu²⁺ iyonu olarak çözünür. Negatif tarafta ise metal geri çöker ve dendrit büyür.' },
          { q: `Kumandada bekleme akımı ${fmt(I_BAD * 1000, 0)} µA, pil ${CAP} mAh. Pil yaklaşık kaç gün dayanır ve bu ne anlatır?`, a: `${CAP} / ${fmt(I_BAD, 1)} ≈ ${fmt(CAP / I_BAD, 0)} saat ≈ ${fmt(days_bad, 0)} gün. Sağlam kumanda birkaç µA ile beklediği için bu, kartta yaklaşık ${fmt(3 / I_BAD, 0)} kΩ'luk bir kalıntı kaçağı olduğunu gösterir.` },
          { q: 'Temizlik sonrası VBAT ile toprak arasında 2 Ω ölçüyorsun. Nasıl ilerlersin?', a: 'Ayarlı güç kaynağında akım sınırlı (ör. 1 A) gerilim verir, termal kamera ya da IPA buharlaşmasıyla ısınan parçayı bulurum; genellikle kısa devre olmuş küçük bir seramik kondansatör ya da güç entegresidir. Parçayı söküp kısa devrenin kalktığını ölçerim.' },
          { q: 'Kalkan altını açmadan temizlik neden eksiktir?', a: 'Kalkan altındaki sıvı yavaş kurur ve gizli tuz bırakır; korozyon orada sürer, arıza haftalar sonra geri gelir.' },
        ] },
      ],
    },
  ],
};
