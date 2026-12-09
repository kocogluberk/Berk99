// Ayrıntılı teknik bilgi kartı içerikleri (out). Biçim: ./index.js başındaki açıklama.

// ---------------------------------------------------------------- CD4000B ortak tablolar (TI CD40xxB)
const CD_ABSMAX = [
  ['Besleme (VDD − VSS)', '−0,5 … +20 V'],
  ['Giriş gerilimi', '−0,5 V … VDD + 0,5 V'],
  ['Giriş akımı (her giriş, DC)', '±10 mA'],
  ['Güç harcaması (DIP kılıf)', '500 mW'],
  ['Çıkış başına güç', '100 mW'],
  ['Depolama sıcaklığı', '−65 … +150 °C'],
];
const CD_ELEC = [
  ['Önerilen besleme', '—', '3', '—', '18', 'V'],
  ['Sükunet akımı IDD (tüm kılıf)', 'VDD = 5 V, 25 °C', '—', '0,01', '0,25', 'µA'],
  ['LOW giriş eşiği VIL', 'VDD = 5 / 10 / 15 V', '—', '—', '1,5 / 3 / 4', 'V'],
  ['HIGH giriş eşiği VIH', 'VDD = 5 / 10 / 15 V', '3,5 / 7 / 11', '—', '—', 'V'],
  ['Çıkış sink akımı IOL', 'VDD = 10 V, VO = 0,5 V', '1,3', '2,6', '—', 'mA'],
  ['Çıkış kaynak akımı IOH', 'VDD = 10 V, VO = 9,5 V', '−1,3', '−2,6', '—', 'mA'],
  ['Giriş akımı', 'VDD = 18 V', '—', '±10⁻⁵', '±0,1', 'µA'],
  ['Giriş kapasitansı', '—', '—', '5', '7,5', 'pF'],
];
const CD_PACKAGE = [
  ['Kılıf', 'PDIP-14 (N), ayrıca SOIC-14 (M/D) ve TSSOP-14 (PW)'],
  ['Gövde (PDIP-14)', '≈ 19,3 × 6,35 mm'],
  ['Bacak aralığı', '2,54 mm; sıralar arası 7,62 mm (breadboard ortası)'],
  ['Pin 1', 'Çentiğin / noktanın solu; sayım saat yönünün tersine'],
];
const CD_TEST = [
  'Entegreyi breadboard’a tak, pin 14’e +5 … +9 V, pin 7’ye GND ver; VDD–VSS arasına 100 nF koy.',
  'Kullanmadığın tüm girişleri GND’ye bağla. Test edilecek kapının iki girişini 10 kΩ ile GND’ye çek, birer telle VDD’ye dokundurarak dört giriş birleşimini dene.',
  'Çıkışı multimetreyle ölç: HIGH ≈ VDD, LOW ≈ 0 V olmalı (yüksüz CMOS çıkışı raylara 50 mV yaklaşır). Ara değer okunuyorsa çıkış başka bir çıkışla çakışıyor ya da kapı hasarlıdır.',
  'Boşta akımı ölç: ampermetreyi VDD hattına seri koy. Girişler sabitken birkaç µA’den fazla akım (mA mertebesi) iç hasar ya da boşta giriş işaretidir.',
];

export const MORE = {
  // ================================================================ CMOS kapılar
  cd4070: {
    overview: [
      'CD4070B, tek kılıfta dört bağımsız 2 girişli özel VEYA (XOR) kapısı içeren CMOS 4000 serisi entegredir. Çıkış, iki giriş birbirinden farklı olduğunda HIGH, aynı olduğunda LOW’dur. Bu özellik onu iki işe çok uygun kılar: girişlerden biri “kontrol” yapılırsa kapı, kontrol LOW iken sinyali olduğu gibi geçiren, HIGH iken ters çeviren bir kontrollü evirici olur; birden çok XOR art arda bağlanırsa bir bit dizisinin eşlik (parite) biti üretilir.',
      'CMOS yapısı sayesinde 3 – 18 V arasında herhangi bir beslemeyle çalışır ve girişler sabitken neredeyse hiç akım çekmez (µA’in altında); 9 V pille çalışan devrelerde aylarca beslenebilir. Bedeli hızdır: yayılım gecikmesi 5 V’ta ≈ 140 ns, 10 V’ta ≈ 65 ns’dir ve çıkış ancak birkaç mA verebilir. Besleme yükseldikçe hem hız hem çıkış akımı artar.',
      'Bacak düzeni CD4001/CD4011/CD4071/CD4081 ile aynıdır (pin 14 VDD, pin 7 VSS); bu yüzden aynı breadboard yerleşiminde kapı türü kolayca değiştirilebilir. Tipik kullanımları: iki bitlik eşitlik denetleyicisi (XOR çıkışı 0 ise bitler eşit), yarım toplayıcının toplam çıkışı, faz karşılaştırıcı (iki kare dalga arasındaki faz farkıyla orantılı darbe genişliği) ve frekans ikileyici (bir girişe sinyal, diğerine onun RC ile geciktirilmiş hâli).',
    ],
    absmax: CD_ABSMAX,
    elec: [
      ...CD_ELEC,
      ['Yayılım gecikmesi tPLH / tPHL', 'VDD = 5 V, CL = 50 pF', '—', '140', '280', 'ns'],
      ['Yayılım gecikmesi tPLH / tPHL', 'VDD = 10 V, CL = 50 pF', '—', '65', '130', 'ns'],
    ],
    package: CD_PACKAGE,
    formulas: [
      { name: 'XOR işlevi', expr: 'Y = A ⊕ B = A·¬B + ¬A·B', note: 'Girişler farklıysa 1. Bir giriş sabit 1 ise Y = ¬A (evirici), sabit 0 ise Y = A (tampon).' },
      { name: 'Eşlik (parite) biti', expr: 'P = D0 ⊕ D1 ⊕ D2 ⊕ … ⊕ Dn', note: '4 bit için 3 XOR kapısı yeter; P = 1 ise 1’lerin sayısı tektir.' },
      { name: 'Çıkıştan LED akımı', expr: 'I ≈ (VDD − Vf) / (R + Rçıkış)', note: 'Rçıkış, CD4000B çıkış katının iç direncidir: 10 V’ta ≈ 200 – 400 Ω, 5 V’ta daha büyük.' },
      { name: 'Faz karşılaştırıcı çıkışı', expr: 'Vort = VDD · Δφ / 180°', note: 'Aynı frekanslı iki kare dalgada XOR çıkışının ortalaması faz farkıyla orantılıdır (0 – 180°).' },
    ],
    example: {
      title: '9 V pille XOR çıkışından LED sürmek',
      given: ['VDD = 9 V', 'Kırmızı LED, Vf ≈ 1,9 V', 'Çıkış iç direnci ≈ 400 Ω (CD4000B, 9 – 10 V)', 'Seri direnç: 2,2 kΩ'],
      steps: [
        'Toplam devre direnci: 2200 + 400 = 2600 Ω.',
        'LED akımı: I = (9 − 1,9) / 2600 ≈ 2,73 mA.',
        'Bu akım IOH’nin tipik değeri (≈ 2,6 mA, 10 V’ta) mertebesindedir; çıkış gerilimi HIGH seviyeden ≈ 1,1 V düşer. Aynı çıkış başka bir CMOS girişini de sürüyorsa bu düşüş eşiği tehlikeye atmaz (VIH = %70 VDD ≈ 6,3 V, çıkış ≈ 7,9 V).',
        'Daha parlak LED gerekiyorsa çıkışa bir NPN transistör (ör. BC547 + 10 kΩ taban direnci) ekle.',
      ],
      result: '2,2 kΩ ile LED ≈ 2,7 mA çeker: gösterge için yeterli, kapı çıkışı zorlanmaz.',
    },
    test: CD_TEST,
    trouble: [
      ['Çıkış kendiliğinden titriyor ya da elle yaklaşınca değişiyor', 'Bir giriş boşta. CMOS girişi çok yüksek empedanslıdır; kullanılmayan tüm girişleri VDD ya da VSS’ye bağla.'],
      ['Kontrollü evirici olarak sinyal ters çevrilmiyor', 'Kontrol girişi %30 – %70 VDD arası belirsiz bölgede kalıyor olabilir; kontrol ucunu tam VDD ya da GND’ye çek.'],
      ['Entegre ısınıyor, besleme akımı mA mertebesinde', 'Çıkışlar birbirine bağlanmış (çakışan çıkışlar) ya da giriş besleme dışına (VDD üstü / GND altı) sürülüyor: giriş koruma diyotları iletime geçmiştir. Seri 10 kΩ ekle.'],
      ['5 V’ta Arduino ile ilk çalışmada hatalı mantık', 'Arduino HIGH çıkışı 5 V’ta yeterli, ama CD4070 9 V ile beslenip Arduino girişi CD4070 çıkışına bağlanırsa pin 9 V alır. Kapıyı da 5 V ile besle ya da seviye dönüştür.'],
    ],
    equiv: [
      ['74HC86', 'Aynı işlev, 2 – 6 V; ≈ 10 ns, ±25 mA çıkış. Bacak düzeni farklıdır (çıkışlar pin 3, 6, 8, 11).'],
      ['CD4030', 'Eski CMOS XOR; CD4070 ile bacak uyumlu, daha yavaş. Yeni tasarımda CD4070B tercih edilir.'],
      ['CD4077', 'Dörtlü XNOR (eşitlik kapısı); aynı bacak düzeni, çıkış ters.'],
      ['74HC00 ile kurulum', '4 NAND kapısıyla bir XOR yapılabilir; elde CD4070 yoksa geçici çözüm.'],
    ],
    sim: 'Simülatör CD4070’i dört davranışsal XOR kapısı olarak çözer: her giriş VDD’nin %70’inin üstündeyse 1, %30’unun altındaysa 0 sayılır; ara bölge 0 kabul edilir. Çıkış, mantık değerine göre VDD’ye ya da VSS’ye ≈ 400 Ω iç dirençle bağlanır; besleme 3 V’un altındaysa çıkışlar sürülmez, VDD–VSS arasında 50 kΩ’luk küçük bir besleme akımı yolu vardır. Besleme 18 V’u aşarsa ya da beslenen kapının girişi boşta kalırsa uyarı verir. Yayılım gecikmesi, yük kapasitansı, sıcaklık ve giriş koruma diyotları modellenmez.',
  },

  cd4071: {
    overview: [
      'CD4071B, dört bağımsız 2 girişli VEYA (OR) kapısı içeren CMOS entegredir: girişlerden herhangi biri HIGH olduğunda çıkış HIGH olur. İçeride her OR kapısı bir NOR ve onu izleyen bir evirici katından oluşur (tamponlu “B” serisi); bu nedenle çıkış kenarları keskin ve çıkış akımı simetriktir.',
      'En sık kullanımı “herhangi biri” mantığıdır: birden çok sensörün ya da butonun her biri bir alarmı tetikleyebilir. İki girişli kapılar zincirlenerek daha çok girişli VEYA kurulabilir: (A + B) + (C + D) ifadesi üç kapıyla dört girişli bir OR yapar. Diyot–direnç OR devresine göre avantajı, çıkışın tam VDD/VSS seviyesine ulaşması ve girişlerin birbirini yüklememesidir.',
      'CD4000 ailesinin tüm üyeleri gibi 3 – 18 V aralığında çalışır ve statik durumda µA altında akım çeker; bu yüzden pille çalışan alarm devrelerinde ve 12 V’luk otomotiv / röle devrelerinde doğrudan kullanılabilir. Bacak düzeni CD4001, CD4011, CD4070 ve CD4081 ile aynıdır.',
    ],
    absmax: CD_ABSMAX,
    elec: [
      ...CD_ELEC,
      ['Yayılım gecikmesi tPLH / tPHL', 'VDD = 5 V, CL = 50 pF', '—', '≈ 125', '≈ 250', 'ns'],
      ['Yayılım gecikmesi tPLH / tPHL', 'VDD = 10 V, CL = 50 pF', '—', '≈ 60', '≈ 120', 'ns'],
    ],
    package: CD_PACKAGE,
    formulas: [
      { name: 'VEYA işlevi', expr: 'Y = A + B', note: 'De Morgan: A + B = ¬(¬A · ¬B); NAND ve eviricilerle de kurulabilir.' },
      { name: 'Çok girişli VEYA', expr: 'Y = (A + B) + (C + D)', note: 'n girişli bir OR için n − 1 adet 2 girişli kapı gerekir.' },
      { name: 'Dinamik güç', expr: 'P ≈ (CL + Cpd) · VDD² · f', note: 'CMOS’un akımı yalnızca geçişlerde çekilir; frekans ve gerilimin karesiyle artar.' },
      { name: 'Statik güç', expr: 'Pstatik = VDD · IDD', note: 'IDD 25 °C’de birkaç nA; pil ömrünü pratikte geçiş sayısı belirler.' },
    ],
    example: {
      title: '12 V alarm devresinde güç tüketimi',
      given: ['VDD = 12 V', 'Dört kapı da 10 kHz’de sürekli anahtarlanıyor', 'Her çıkışta yük + iç kapasitans ≈ 50 pF', 'Pil kapasitesi: 500 mAh'],
      steps: [
        'Dinamik güç: P = 4 · 50 pF · 12² V² · 10 kHz = 0,288 mW.',
        'Besleme akımı: I = P / VDD = 0,288 mW / 12 V = 24 µA.',
        'Sükunet akımıyla birlikte ≈ 25 µA. Pil ömrü: 500 mAh / 0,025 mA = 20 000 saat ≈ 833 gün.',
        'Kapılar yalnızca alarm anında geçiş yapıyorsa tüketim sükunet akımına (nA – µA) iner ve ömrü pilin kendi kendine boşalması belirler.',
      ],
      result: 'Sürekli 10 kHz’de bile ≈ 24 µA; CD4071 ile kurulan alarm mantığı pil ömrünü pratikte etkilemez.',
    },
    test: CD_TEST,
    trouble: [
      ['Çıkış hep HIGH', 'Girişlerden biri boşta ve kapasitif olarak HIGH’a kaymış ya da pull-down yok. Her buton girişine 10 – 100 kΩ pull-down koy.'],
      ['Buton bırakılınca çıkış geç düşüyor', 'Pull-down çok büyük ve giriş kapasitansı/kablo kapasitansı yavaş boşalıyor; 10 kΩ’a indir.'],
      ['Diyot-OR yerine kullanınca röle çekmiyor', 'CD4071 çıkışı yalnızca birkaç mA verir; röleyi bir NPN/MOSFET ve serbest geçiş diyotuyla sür.'],
      ['Mantık doğru ama çıkış seviyesi VDD’nin çok altında', 'Çıkış aşırı yüklü (LED doğrudan bağlı vb.). Seri direnci büyüt ya da tampon ekle.'],
    ],
    equiv: [
      ['74HC32', 'Aynı işlev, 2 – 6 V ve çok daha hızlı; bacak düzeni farklıdır (74HC00 düzeni).'],
      ['CD4075', 'Üç adet 3 girişli OR; çok girişli VEYA için daha az kapı.'],
      ['CD4001 + evirici', 'NOR çıkışını ters çevirerek OR elde edilir; elde yalnız CD4001 varsa.'],
      ['Diyot-direnç OR', '1N4148 + pull-down; ucuz ama çıkış Vf kadar düşük ve girişler yüklenir.'],
    ],
    sim: 'Simülatör CD4071’i dört davranışsal OR kapısı olarak çözer: girişler VDD’nin %70’inin üstünde 1, %30’unun altında 0, arada 0 sayılır. Çıkışlar VDD ya da VSS’ye ≈ 400 Ω ile bağlanır; besleme 3 V’un altında çıkış sürülmez. 18 V üstü besleme ve beslenen kapıda boşta giriş için uyarı verilir. Geçiş gecikmesi, dinamik güç (CV²f) ve sıcaklık etkisi modellenmez.',
  },

  cd4081: {
    overview: [
      'CD4081B, dört bağımsız 2 girişli VE (AND) kapısı içeren CMOS entegredir: çıkış yalnızca iki giriş birden HIGH iken HIGH olur. İçeride her kapı bir NAND ve tampon evirici katından oluşur; tamponlu çıkış sayesinde giriş durumundan bağımsız olarak simetrik çıkış akımı ve keskin kenarlar sağlar.',
      'Tipik kullanımı “koşullu etkinleştirme”dir: bir sinyal ancak izin (enable) girişi HIGH iken çıkışa geçer. Örneğin bir osilatör çıkışını bir girişe, buton ya da zamanlayıcı çıkışını diğer girişe bağlamak, sesin yalnızca buton basılıyken duyulmasını sağlar. Bir girişe RC gecikmesi koyarak “açılıştan bir süre sonra etkinleş” davranışı da kurulabilir.',
      'Besleme aralığı 3 – 18 V, statik akım nA mertebesindedir. Bacak düzeni CD4001/CD4011/CD4070/CD4071 ile aynıdır (pin 14 VDD, pin 7 VSS; kapı çıkışları pin 3, 4, 10, 11). İki girişi birleştirilen bir AND kapısı tampon gibi davranır; böylece kullanılmayan bir kapı sinyal tamponu olarak değerlendirilebilir.',
    ],
    absmax: CD_ABSMAX,
    elec: [
      ...CD_ELEC,
      ['Yayılım gecikmesi tPLH / tPHL', 'VDD = 5 V, CL = 50 pF', '—', '≈ 125', '≈ 250', 'ns'],
      ['Yayılım gecikmesi tPLH / tPHL', 'VDD = 10 V, CL = 50 pF', '—', '≈ 60', '≈ 120', 'ns'],
    ],
    package: CD_PACKAGE,
    formulas: [
      { name: 'VE işlevi', expr: 'Y = A · B', note: 'Bir giriş izin (enable) gibi düşünülebilir: B = 1 iken Y = A, B = 0 iken Y = 0.' },
      { name: 'RC gecikmesi', expr: 't = R·C · ln(VDD / (VDD − Veşik))', note: 'Kondansatör R üzerinden dolarken girişin eşiği geçme süresi.' },
      { name: 'Eşik belirsizliği', expr: 't(%30) = 0,357·RC   ·   t(%50) = 0,693·RC   ·   t(%70) = 1,204·RC', note: 'CD4000B girişinin gerçek eşiği %30 – %70 VDD arasında bir yerdedir (tipik ≈ %50).' },
    ],
    example: {
      title: 'Açılıştan ≈ 0,7 s sonra etkinleşen izin girişi',
      given: ['VDD = 9 V', 'İzin girişi: VDD’den 100 kΩ, girişten GND’ye 10 µF', 'Tipik eşik ≈ VDD / 2, garanti aralık %30 – %70 VDD'],
      steps: [
        'Zaman sabiti: RC = 100 kΩ · 10 µF = 1 s.',
        'Tipik eşikte (%50): t = 1 s · ln 2 ≈ 0,69 s.',
        'Garanti sınırlarında: %30 → t = 1 s · ln(1/0,7) ≈ 0,36 s; %70 → t = 1 s · ln(1/0,3) ≈ 1,20 s.',
        'Yavaş yükselen girişte CD4081 çıkışı geçiş anında kısa süre titreyebilir; kesin tek geçiş gerekiyorsa girişe CD4093 (Schmitt) koy.',
      ],
      result: 'Gecikme tipik olarak ≈ 0,7 s; örnekler arası 0,36 – 1,2 s arasında değişebilir.',
    },
    test: CD_TEST,
    trouble: [
      ['Çıkış hiç HIGH olmuyor', 'Girişlerden biri LOW ya da boşta kalıp LOW’a kaymış; her iki girişi ayrı ayrı ölç. Buton girişlerinde pull-down olduğundan emin ol.'],
      ['RC gecikmeli girişte çıkış titreşiyor', 'Yavaş eğimli giriş belirsiz bölgede uzun süre kalıyor. Schmitt tetikli CD4093 ya da 74HC14 kullan.'],
      ['Kapı ilk kez çalışıyor, sonra bozuluyor', 'Statik elektrik ya da girişin besleme dışına çıkması (ör. sensör kablosundan gelen sıçrama). Girişe seri 10 kΩ ekle, antistatik taşı.'],
      ['Uno’ya bağlanınca okumalar yanlış', 'Entegre 9 – 12 V ile beslenip çıkışı Arduino pinine gidiyorsa pin aşırı gerilim alır. Aynı 5 V beslemeyi kullan.'],
    ],
    equiv: [
      ['74HC08', 'Aynı işlev, 2 – 6 V, ≈ 10 ns, ±25 mA; bacak düzeni 74HC00 düzenidir.'],
      ['CD4073', 'Üç adet 3 girişli AND.'],
      ['CD4011 + evirici', 'NAND çıkışı ters çevrilerek AND elde edilir.'],
    ],
    sim: 'Simülatör CD4081’i dört davranışsal AND kapısı olarak çözer: girişler VDD’nin %70’i üstünde 1, %30’u altında 0, arada 0 sayılır; RC gecikmeli bir giriş bu nedenle simülatörde gerilim %70 VDD’yi geçince (≈ 1,2·RC) etkinleşir. Çıkış ≈ 400 Ω iç dirençle VDD ya da VSS’ye bağlanır; besleme 3 V altında çıkış sürülmez. 18 V üstü besleme ve boşta giriş için uyarı verilir. Yayılım gecikmesi ve geçiş anı titreşimi modellenmez.',
  },

  cd4093: {
    overview: [
      'CD4093B, dört adet 2 girişli NAND kapısıdır ve her girişi Schmitt tetiklidir: giriş yükselirken bir eşikte (VP), düşerken daha düşük bir eşikte (VN) değişir. Aradaki fark, histerezis (VH = VP − VN), yavaş değişen ya da gürültülü girişlerin tek ve temiz bir çıkış geçişine dönüşmesini sağlar. 5 V’ta tipik eşikler VP ≈ 2,9 V, VN ≈ 1,9 V; 10 V’ta VP ≈ 5,9 V, VN ≈ 3,9 V’tur.',
      'Histerezisin en bilinen kullanımı tek kapılı RC osilatördür: kapının iki girişi birleştirilip GND’ye bir kondansatör, çıkıştan girişe bir direnç bağlanır. Kondansatör VP’ye kadar dolar, çıkış LOW olur; VN’ye kadar boşalır, çıkış HIGH olur ve döngü sürer. Bir giriş ayrı bırakılırsa bu uç osilatörü başlatan/durduran izin girişi olur. Kalan kapılarla buton titreşim (debounce) giderme, dokunmatik anahtar, ışık/karanlık algılayıcı gibi devreler kurulur.',
      'CD4000 ailesinin diğer üyeleri gibi 3 – 18 V aralığında çalışır ve bacak düzeni CD4011 ile birebir aynıdır; CD4011 kullanılan bir devrede CD4093 doğrudan yerine takılabilir ve gürültüye daha dayanıklı hâle gelir. Eşik gerilimleri örnekten örneğe geniş aralıkta değiştiği için RC osilatörün frekansı ±%30 mertebesinde dağılabilir; hassas zamanlama için NE555 ya da kristal tercih edilir.',
    ],
    absmax: CD_ABSMAX,
    elec: [
      ['Önerilen besleme', '—', '3', '—', '18', 'V'],
      ['Pozitif eşik VP', 'VDD = 5 V', '2,2', '2,9', '3,6', 'V'],
      ['Negatif eşik VN', 'VDD = 5 V', '0,9', '1,9', '2,8', 'V'],
      ['Histerezis VH', 'VDD = 5 V', '0,3', '0,9', '1,6', 'V'],
      ['Pozitif eşik VP', 'VDD = 10 V', '4,6', '5,9', '7,1', 'V'],
      ['Negatif eşik VN', 'VDD = 10 V', '2,5', '3,9', '5,2', 'V'],
      ['Histerezis VH', 'VDD = 10 V', '1,2', '2,3', '3,4', 'V'],
      ['Yayılım gecikmesi', 'VDD = 5 V, CL = 50 pF', '—', '≈ 190', '≈ 380', 'ns'],
      ['Çıkış sink akımı IOL', 'VDD = 10 V, VO = 0,5 V', '1,3', '2,6', '—', 'mA'],
    ],
    package: CD_PACKAGE,
    formulas: [
      { name: 'NAND işlevi', expr: 'Y = ¬(A · B)', note: 'İki giriş birleştirilirse Schmitt tetikli evirici olur.' },
      { name: 'Histerezis', expr: 'VH = VP − VN', note: 'Girişteki gürültü VH’den küçükse çıkışta çoklu geçiş olmaz.' },
      { name: 'RC osilatör periyodu', expr: 'T = R·C · [ ln((VDD − VN)/(VDD − VP)) + ln(VP/VN) ]', note: 'İlk terim dolma (çıkış HIGH), ikinci terim boşalma (çıkış LOW) süresidir.' },
      { name: 'Tipik eşiklerle kısa yol', expr: 'T ≈ 0,8 · R·C   →   f ≈ 1,2 / (R·C)', note: '5 V ve 10 V tipik eşiklerinde parantez ≈ 0,81 çıkar; örnekler arası dağılım büyüktür.' },
    ],
    example: {
      title: 'Tek kapıyla ≈ 2,6 kHz ses osilatörü',
      given: ['VDD = 5 V, tipik eşikler VP = 2,9 V, VN = 1,9 V', 'Geri besleme direnci R = 47 kΩ (çıkış → girişler)', 'Zamanlama kondansatörü C = 10 nF (girişler → GND)'],
      steps: [
        'Dolma terimi: ln((5 − 1,9)/(5 − 2,9)) = ln(3,1 / 2,1) ≈ 0,389.',
        'Boşalma terimi: ln(2,9 / 1,9) ≈ 0,423. Toplam ≈ 0,812.',
        'RC = 47 kΩ · 10 nF = 0,47 ms → T ≈ 0,812 · 0,47 ms ≈ 0,382 ms.',
        'f = 1 / T ≈ 2,62 kHz. Görev oranı ≈ 0,389 / 0,812 ≈ %48 (HIGH süresi).',
      ],
      result: 'f ≈ 2,6 kHz (eşik dağılımı nedeniyle gerçek devrede ±%30 sapabilir); çıkış bir transistörle piezo ya da hoparlör sürebilir.',
    },
    test: [
      ...CD_TEST.slice(0, 2),
      'Histerezisi ölç: iki girişi birleştir, bir potansiyometreyle 0 V’tan yavaşça yükselt; çıkışın LOW’a düştüğü gerilimi (VP) not et. Sonra azalt; çıkışın HIGH’a döndüğü gerilim (VN) VP’den belirgin biçimde (5 V’ta ≈ 1 V) düşük olmalı.',
      'Osilatör testi: 47 kΩ ve 10 nF ile yukarıdaki devreyi kur; multimetrenin frekans kademesi ya da osiloskopla 2 – 3 kHz kare dalga gör.',
    ],
    trouble: [
      ['Osilatör çalışmıyor, çıkış sabit', 'İzin girişi (ikinci giriş) LOW’da ya da kondansatör kısa devre. Girişleri birleştirdiğinden ya da izin ucunu VDD’ye bağladığından emin ol.'],
      ['Frekans hesaptan çok farklı', 'Eşikler örnekten örneğe değişir (VP 2,2 – 3,6 V, 5 V’ta). R’yi trimpotla ayarla; elektrolitik C’nin toleransı da −%20 / +%80 olabilir.'],
      ['Buton debounce sonrası hâlâ çift sayım', 'RC zaman sabiti titreşim süresinden kısa: 10 kΩ / 1 µF (≈ 10 ms) gibi değerler kullan.'],
      ['Çıkış dalgası kenarlarda bozuk, yük bağlanınca frekans kayıyor', 'Çıkış doğrudan ağır yük sürüyor; aynı entegrenin başka bir kapısını tampon yap ya da transistör kullan.'],
    ],
    equiv: [
      ['CD4011', 'Aynı bacak düzeni, histerezissiz NAND. Osilatör için iki kapı gerekir; CD4093 gürültüye daha dayanıklıdır.'],
      ['74HC132', 'Schmitt NAND, 2 – 6 V, çok daha hızlı; bacak düzeni 74HC00 düzenidir.'],
      ['74HC14 / CD40106', 'Altı Schmitt evirici; yalnızca osilatör / debounce için daha çok kanal.'],
      ['NE555', 'Daha kararlı ve hassas zamanlama, daha yüksek çıkış akımı; ama daha fazla parça ve besleme akımı.'],
    ],
    sim: 'Simülatör CD4093’ü dört davranışsal NAND kapısı olarak çözer: giriş VDD’nin %70’i üstüne çıkınca 1, %30’unun altına inince 0 olur; arada önceki seviyesini korur (histerezis). Bu sayede tek kapılı RC osilatör ve debounce devresi çalışır; eşikler gerçek CD4093’ün VP / VN değerlerinden biraz geniş olduğundan frekans hesaplanandan biraz düşük çıkabilir. Çıkış ≈ 400 Ω iç dirençle VDD ya da VSS’ye bağlanır; 18 V üstü besleme ve boşta giriş için uyarı verilir. Yayılım gecikmesi modellenmez.',
  },

  // ================================================================ op-amp ve karşılaştırıcılar
  lm741: {
    overview: [
      'µA741 (LM741), 1968’de Fairchild tarafından çıkarılan ve elektronik eğitiminin simgesi hâline gelen tek kanallı işlemsel yükselteçtir. İçinde bipolar transistörlü bir fark yükselteci giriş katı, yüksek kazançlı bir ara kat ve AB sınıfı itme-çekme çıkış katı bulunur; ara kattaki 30 pF’lık iç kompanzasyon kondansatörü yükseltecin her kazançta kararlı olmasını sağlar, ama hızını da sınırlar (kazanç-bant genişliği ≈ 1 MHz, yükselme hızı ≈ 0,5 V/µs).',
      'Simetrik (±) besleme için tasarlanmıştır: giriş ortak mod aralığı ve çıkış salınımı raylardan ≈ 2 V içeride kalır, bu yüzden ±15 V’ta çıkış yaklaşık ±13 V’a kadar gidebilir ama tek 5 V beslemede pratikte kullanılamaz. Pin 1 ve 5 arasına bağlanan 10 kΩ’luk bir trimpotun orta ucu V−’ye verilerek giriş ofset gerilimi sıfırlanabilir; pin 8 bağlantısızdır.',
      'Bugün yeni tasarımlarda yerini TL07x, LM358/LM324 ya da raydan raya CMOS op-amp’lere bırakmıştır; buna karşın evirmeyen/eviren yükselteç, toplayıcı, entegre alıcı, türev alıcı ve aktif filtre gibi temel op-amp devrelerinin öğretiminde hâlâ standart parçadır. Kılıf başına tek op-amp olması ve ofset ayar uçları en belirgin farkıdır; çift sürümü LM1458 / MC1458’dir.',
    ],
    absmax: [
      ['Besleme gerilimi', '±18 V (LM741C), ±22 V (LM741, LM741A)'],
      ['Fark giriş gerilimi', '±30 V'],
      ['Giriş gerilimi', '±15 V (besleme ±15 V’tan küçükse besleme kadar)'],
      ['Çıkış kısa devre süresi', 'Sürekli'],
      ['Güç harcaması (DIP-8)', '500 mW'],
      ['Çalışma sıcaklığı (LM741C)', '0 … +70 °C'],
    ],
    elec: [
      ['Giriş ofset gerilimi', 'RS ≤ 10 kΩ', '—', '2', '6', 'mV'],
      ['Giriş kutuplama akımı', '—', '—', '80', '500', 'nA'],
      ['Giriş ofset akımı', '—', '—', '20', '200', 'nA'],
      ['Giriş direnci', '—', '0,3', '2', '—', 'MΩ'],
      ['Büyük sinyal gerilim kazancı', 'RL ≥ 2 kΩ, VO = ±10 V', '20', '200', '—', 'V/mV'],
      ['Çıkış salınımı', 'RL ≥ 10 kΩ', '±12', '±14', '—', 'V'],
      ['Çıkış kısa devre akımı', '—', '—', '25', '—', 'mA'],
      ['CMRR', 'RS ≤ 10 kΩ', '70', '90', '—', 'dB'],
      ['Besleme akımı', '—', '—', '1,7', '2,8', 'mA'],
    ],
    package: [
      ['Kılıf', 'PDIP-8 (P/N), SOIC-8; eski TO-99 metal kılıf'],
      ['Bacak sırası', '1 NULL · 2 IN− · 3 IN+ · 4 V− · 5 NULL · 6 OUT · 7 V+ · 8 NC'],
      ['Bacak aralığı', '2,54 mm; sıralar arası 7,62 mm'],
    ],
    formulas: [
      { name: 'Evirmeyen yükselteç', expr: 'G = 1 + Rf / Rg', note: 'Giriş empedansı çok yüksek; kazanç en az 1.' },
      { name: 'Eviren yükselteç', expr: 'G = −Rf / Rin', note: 'Giriş empedansı Rin’e eşittir; IN+ GND’ye (ya da sanal toprağa) bağlanır.' },
      { name: 'Bant genişliği', expr: 'f−3dB ≈ GBW / (1 + Rf/Rg)', note: 'Gürültü kazancı büyüdükçe bant daralır (GBW ≈ 1 MHz).' },
      { name: 'Tam güç bant genişliği', expr: 'fp = SR / (2π · Vtepe)', note: 'Büyük genlikli sinyallerde sınır yükselme hızıdır (SR ≈ 0,5 V/µs).' },
      { name: 'Ofset kaynaklı çıkış hatası', expr: 'ΔVo ≈ Vos · (1 + Rf/Rg) + Ib · Rf', note: 'Ib etkisini azaltmak için IN+’ya Rf ∥ Rg değerinde direnç koy.' },
    ],
    example: {
      title: '±15 V eviren yükselteç: kazanç ve bant genişliği',
      given: ['Besleme ±15 V', 'Rin = 10 kΩ, Rf = 47 kΩ', 'Giriş: 0,8 V tepe değerli sinüs', 'GBW ≈ 1 MHz, SR ≈ 0,5 V/µs'],
      steps: [
        'Kazanç: G = −47 / 10 = −4,7 → çıkış tepe değeri 0,8 · 4,7 = 3,76 V (±13 V salınım sınırının içinde).',
        'Gürültü kazancı 1 + 4,7 = 5,7 → küçük sinyal bant genişliği ≈ 1 MHz / 5,7 ≈ 175 kHz.',
        'Yükselme hızı sınırı: fp = 0,5 V/µs / (2π · 3,76 V) ≈ 21 kHz.',
        'Büyük sinyalde dar olan sınır geçerlidir: 3,76 V tepe genlikte ≈ 21 kHz’in üstünde sinüs üçgene dönmeye başlar.',
      ],
      result: 'Çıkış −4,7 × giriş; 3,76 V tepe genlik için kullanılabilir üst frekans ≈ 21 kHz (yükselme hızıyla sınırlı).',
    },
    test: [
      '±9 V (iki 9 V pil) ya da ±12 V besle; pin 7 +V, pin 4 −V, ortak nokta GND.',
      'İzleyici (gerilim tamponu) kur: pin 6’yı pin 2’ye bağla, pin 3’e potansiyometreyle −5 … +5 V ver.',
      'Çıkış girişi birkaç mV farkla izlemeli; ±(Vbesleme − 2 V) civarında doymaya girmeli.',
      'Ofset testi: pin 3’ü GND’ye bağla, çıkışı ölç (birkaç mV olmalı); pin 1–5 arası 10 kΩ trimpot, orta uç V−’ye bağlıyken çıkışı 0 V’a ayarlayabilmelisin.',
    ],
    trouble: [
      ['5 V tek beslemede çıkış hep ≈ 3 V’ta ya da ≈ 2 V’ta takılı', '741 tek 5 V’ta çalışacak şekilde tasarlanmamıştır (giriş ve çıkış raylardan ≈ 2 V uzak). En az ±5 V ver ya da LM358 / MCP6002 kullan.'],
      ['Çıkış doymada (≈ +13 V ya da −13 V) kalıyor', 'Geri besleme bağlantısı yok ya da yanlış girişe gidiyor (pozitif geri besleme). Rf’nin çıkıştan IN−’ye (pin 2) gittiğini kontrol et.'],
      ['Yüksek frekansta sinüs üçgene dönüşüyor', 'Yükselme hızı sınırı (0,5 V/µs). Genliği düşür ya da TL072 (13 V/µs) gibi hızlı bir op-amp seç.'],
      ['Çıkışta küçük sabit DC kayma', 'Giriş ofset gerilimi kazançla çarpılıyor. Ofset ayar trimpotu kullan ya da kuplaj kondansatörü ekle.'],
      ['Devre salınıyor (osilasyon)', 'Besleme uçlarına 100 nF dekuplaj ekle, büyük kapasitif yükü (uzun kablo) 100 Ω seri dirençle ayır.'],
    ],
    equiv: [
      ['LM1458 / MC1458', 'İki adet 741 tek DIP-8’de; LM358 bacak düzeninde, ofset ayar ucu yok.'],
      ['TL071', 'Aynı bacak düzeni (ofset uçları dahil), JFET giriş, 3 MHz, 13 V/µs; doğrudan yükseltme için en kolay geçiş.'],
      ['OP07', 'Aynı bacak düzeni, ofset ≈ 30 µV; hassas DC ölçüm yükselteçleri için.'],
      ['LM358', 'Tek beslemede çalışan çift op-amp; giriş aralığı GND’yi içerir.'],
    ],
    sim: 'Simülatör LM741’i davranışsal op-amp olarak çözer: açık çevrim kazancı 200 000, çıkış direnci 75 Ω; çıkış V+ − 2 V ile V− + 2 V arasında yumuşak (tanh) biçimde doyar. Girişler ideal kabul edilir (sonsuz empedans, ofset ve kutuplama akımı yok), çıkış anında tepki verir: kazanç-bant genişliği, yükselme hızı, ortak mod aralığı ve 25 mA kısa devre akım sınırı modellenmez. Besleme akımı ≈ 1,7 mA’dir; NULL uçları devreye etki etmez. Toplam besleme (V+ − V−) 36 V’u aşarsa uyarı verir.',
  },

  tl072: {
    overview: [
      'TL072, Texas Instruments’ın JFET girişli çift op-amp’ıdır. Giriş katındaki JFET’ler sayesinde giriş kutuplama akımı pikoamper mertebesindedir (≈ 65 pA); bu da 1 MΩ gibi yüksek empedanslı kaynakların (gitar manyetiği, piezo sensör, kondansatörlü entegre alıcılar) yüklenmeden yükseltilmesini sağlar. Kazanç-bant genişliği ≈ 3 MHz, yükselme hızı ≈ 13 V/µs ile 741’den yaklaşık 25 kat hızlıdır.',
      'Düşük gürültü (≈ 18 nV/√Hz, 1 kHz) ve düşük harmonik bozulma onu ses devrelerinin klasik op-amp’ı yapmıştır: mikser, ön yükselteç, ton kontrolü, aktif filtre ve gitar efekt pedallarında yaygındır. Bacak düzeni LM358 ile aynıdır (DIP-8, iki op-amp), tek kanallı sürümü TL071, dört kanallısı TL074’tür.',
      'Sınırlamaları da bilinmelidir: çıkış raylara ≈ 1,5 V’tan fazla yaklaşamaz, giriş ortak mod aralığı negatif rayı içermez ve eski TL072 sürümlerinde girişler negatif sınırın altına sürülürse çıkış ani olarak ters yöne sıçrar (faz terslenmesi). Bu nedenle TL072 ±12 – ±15 V simetrik beslemede rahat çalışır; 5 V’luk tek beslemeli mikrodenetleyici devreleri için raydan raya bir op-amp daha uygundur.',
    ],
    absmax: [
      ['Besleme gerilimi', '±18 V (36 V toplam)'],
      ['Fark giriş gerilimi', '±30 V'],
      ['Giriş gerilimi', '±15 V (besleme daha küçükse besleme kadar)'],
      ['Çıkış kısa devre süresi', 'Sınırsız (tek kanal)'],
      ['Eklem sıcaklığı', '150 °C'],
    ],
    elec: [
      ['Giriş ofset gerilimi', '±15 V, 25 °C', '—', '3', '10', 'mV'],
      ['Giriş kutuplama akımı', '25 °C', '—', '65', '200', 'pA'],
      ['Giriş ortak mod aralığı', '±15 V', '—', '−12 … +15', '—', 'V'],
      ['Çıkış salınımı', 'RL = 10 kΩ', '±12', '±13,5', '—', 'V'],
      ['Gerilim kazancı', 'RL ≥ 2 kΩ', '—', '200', '—', 'V/mV'],
      ['Kazanç-bant genişliği', '—', '—', '3', '—', 'MHz'],
      ['Yükselme hızı', 'G = 1', '—', '13', '—', 'V/µs'],
      ['Gürültü yoğunluğu', 'f = 1 kHz', '—', '18', '—', 'nV/√Hz'],
      ['Besleme akımı (kanal başına)', 'yüksüz', '—', '1,4', '2,5', 'mA'],
    ],
    package: [
      ['Kılıf', 'PDIP-8 (P), SOIC-8 (D), TSSOP-8'],
      ['Bacak sırası', '1 OUT1 · 2 IN1− · 3 IN1+ · 4 V− · 5 IN2+ · 6 IN2− · 7 OUT2 · 8 V+'],
      ['Bacak aralığı', '2,54 mm; sıralar arası 7,62 mm'],
    ],
    formulas: [
      { name: 'Evirmeyen kazanç', expr: 'G = 1 + Rf / Rg', note: 'Ses ön yükseltecinde tipik G = 2 – 100.' },
      { name: 'Giriş kuplaj kesim frekansı', expr: 'fc = 1 / (2π · Rb · Cin)', note: 'Rb: IN+’yı referansa bağlayan kutuplama direnci; JFET giriş 1 MΩ’a izin verir.' },
      { name: 'Bant genişliği', expr: 'f−3dB ≈ 3 MHz / (1 + Rf/Rg)', note: 'Kazanç-bant genişliği çarpımı sabittir.' },
      { name: 'Direnç ısıl gürültüsü', expr: 'en = √(4·k·T·R)', note: '1 MΩ ≈ 129 nV/√Hz, 10 kΩ ≈ 13 nV/√Hz: düşük gürültü için çevre dirençleri küçük tut.' },
    ],
    example: {
      title: 'Gitar / piezo için ×11 ön yükselteç',
      given: ['Besleme ±12 V', 'Rf = 100 kΩ, Rg = 10 kΩ', 'Giriş: Cin = 10 nF, Rb = 1 MΩ (IN+ → GND)', 'Çıkış en fazla 5 V tepe'],
      steps: [
        'Kazanç: G = 1 + 100/10 = 11 (≈ 20,8 dB).',
        'Alt kesim: fc = 1 / (2π · 1 MΩ · 10 nF) ≈ 15,9 Hz — tüm ses bandı geçer.',
        'Üst kesim: 3 MHz / 11 ≈ 273 kHz; 5 V tepe için yükselme hızı sınırı 13 V/µs / (2π · 5 V) ≈ 414 kHz. İkisi de 20 kHz’in çok üstünde.',
        'Kutuplama akımı 65 pA · 1 MΩ = 65 µV; ofset olarak ihmal edilebilir (741’in 80 nA’i aynı dirençte 80 mV yapardı).',
      ],
      result: 'G = 11, bant ≈ 16 Hz – 270 kHz; JFET giriş 1 MΩ kaynağı yüklemez.',
    },
    test: [
      '±9 … ±12 V besle (pin 8 +, pin 4 −); iki kanalı da izleyici yap (OUT → IN−).',
      'IN+ uçlarına potansiyometreyle −5 … +5 V ver; çıkışlar girişi birkaç mV farkla izlemeli.',
      'Giriş empedansını sına: IN+’ya 10 MΩ seri direnç ekle; çıkış gerilimi değişmemeli (kutuplama akımı pA mertebesinde).',
      'Çıkışın pozitif raya ≈ 1,5 V, negatif raya ≈ 1,5 V’tan fazla yaklaşmadığını doğrula.',
    ],
    trouble: [
      ['Tek 5 V’ta çıkış hiç değişmiyor', 'Ortak mod aralığı ve çıkış salınımı raylardan ≈ 1,5 – 3 V içeride; 5 V’ta neredeyse hiç kullanılabilir aralık kalmaz. En az 9 V (tercihen ±12 V) ya da MCP6002 kullan.'],
      ['Giriş negatif raya yaklaşınca çıkış birden pozitif raya fırlıyor', 'Faz terslenmesi. Girişi sınırla (seri direnç + diyot) ya da faz terslenmesi olmayan TL072H / OPA1678 seç.'],
      ['Ses devresinde uğultu', 'Yüksek empedanslı giriş kablosu ekransız ya da toprak döngüsü var. Ekranlı kablo, kısa giriş hattı, yıldız toprak kullan.'],
      ['Çıkışta DC kayma büyük', 'Giriş kutuplama direnci (Rb) yok: JFET kapısı boşta kalırsa giriş sürüklenir. IN+’yı mutlaka bir dirençle referansa bağla.'],
    ],
    equiv: [
      ['TL082', 'Aynı yapı, biraz daha yüksek gürültü (≈ 25 nV/√Hz); genel amaçlı JFET op-amp.'],
      ['NE5532', 'Bipolar, ≈ 5 nV/√Hz, düşük empedanslı ses hatlarında daha sessiz; giriş akımı büyük.'],
      ['LM358', 'Tek beslemede çalışır, giriş GND’yi içerir ama yavaş (≈ 1 MHz, 0,3 – 0,5 V/µs) ve ses için bozulması yüksek.'],
      ['MCP6002', '3,3 – 5 V raydan raya; düşük gerilim mikrodenetleyici devreleri için.'],
    ],
    sim: 'Simülatör TL072’nin iki kanalını davranışsal op-amp olarak çözer: açık çevrim kazancı 200 000, çıkış direnci 50 Ω, çıkış her iki raya 1,5 V kalana kadar yumuşak biçimde doyar. Girişler ideal (sonsuz empedans, ofset yok), tepki anlıktır; kazanç-bant genişliği, yükselme hızı, gürültü ve faz terslenmesi modellenmez. Kullanılan her kanal ≈ 1,4 mA besleme akımı çeker; hiçbir yere bağlanmamış kanal hesaba katılmaz. Toplam besleme 36 V’u aşarsa uyarı verir.',
  },

  lm324: {
    overview: [
      'LM324, tek kılıfta dört bağımsız op-amp içerir ve LM358’in dörtlü sürümüdür. Asıl özelliği tek beslemede çalışmasıdır: 3 – 32 V arasında herhangi bir pil ya da adaptörle beslenebilir, giriş ortak mod aralığı ve çıkış GND’ye kadar iner. Bu sayede 0 V’tan başlayan sensör sinyallerini (LM35, fotodirenç bölücüsü, akım ölçme şöntü) doğrudan yükseltebilir.',
      'Bedeli hız ve çıkış katıdır: kazanç-bant genişliği ≈ 1 MHz, yükselme hızı ≈ 0,5 V/µs’dir; çıkış pozitif raya ancak ≈ 1,5 V yaklaşır (5 V’ta en fazla ≈ 3,5 V). B sınıfı çıkış katı nedeniyle sıfır geçişlerinde küçük bir geçiş bozulması (crossover) görülür; ses yükseltmekten çok DC ve düşük frekanslı sinyaller için uygundur. Toplam besleme akımı dört kanal için ≈ 0,7 mA’dir.',
      'Bacak düzeni: pin 4 VCC, pin 11 GND; kanallar köşelerdedir (OUT1 pin 1, OUT4 pin 14). Dört kanal tek kılıfta olduğu için çok kanallı sensör yükselteci, pencere karşılaştırıcı, pil seviye göstergesi, aktif filtre zinciri ya da osilatör + tampon devreleri tek entegreyle kurulabilir. Kullanılmayan kanallar izleyici olarak bağlanıp girişi sabit bir gerilime verilmelidir.',
    ],
    absmax: [
      ['Besleme gerilimi', '32 V (ya da ±16 V)'],
      ['Fark giriş gerilimi', '±32 V'],
      ['Giriş gerilimi', '−0,3 … +32 V'],
      ['Çıkış kısa devresi (GND’ye, tek kanal)', 'Sürekli (VCC ≤ 15 V)'],
      ['Çalışma sıcaklığı (LM324)', '0 … +70 °C'],
    ],
    elec: [
      ['Giriş ofset gerilimi', 'VCC = 5 V, 25 °C', '—', '3', '7', 'mV'],
      ['Giriş kutuplama akımı', '—', '—', '20', '250', 'nA'],
      ['Ortak mod giriş aralığı', 'VCC = 5 … 30 V', '0', '—', 'VCC − 1,5', 'V'],
      ['Gerilim kazancı', 'VCC = 15 V, RL ≥ 2 kΩ', '25', '100', '—', 'V/mV'],
      ['Çıkış LOW seviyesi', 'RL = 10 kΩ', '—', '5', '20', 'mV'],
      ['Çıkış sink akımı', 'VO = 2 V, VCC = 15 V', '10', '20', '—', 'mA'],
      ['Besleme akımı (dört kanal)', 'VCC = 5 V, yüksüz', '—', '0,7', '1,2', 'mA'],
      ['Kazanç-bant genişliği', '—', '—', '≈ 1', '—', 'MHz'],
    ],
    package: [
      ['Kılıf', 'PDIP-14 (N), SOIC-14 (D), TSSOP-14'],
      ['Gövde (PDIP-14)', '≈ 19,3 × 6,35 mm'],
      ['Besleme bacakları', 'Pin 4 VCC, pin 11 GND (74 serisinden farklı!)'],
    ],
    formulas: [
      { name: 'Evirmeyen kazanç', expr: 'G = 1 + Rf / Rg', note: 'Tek beslemede sinyal GND’den başlıyorsa en uygun yapı.' },
      { name: 'Çıkış tavanı', expr: 'Vo,maks ≈ VCC − 1,5 V', note: '5 V’ta ≈ 3,5 V; ADC tam ölçeğine ulaşmak için yetmeyebilir.' },
      { name: 'ADC çözünürlük kazancı', expr: 'Δ = (Vref / 2ⁿ) / G', note: 'Sinyal G kat yükseltilince bir ADC adımının karşılığı G kat küçülür.' },
      { name: 'Fark yükselteci', expr: 'Vo = (V2 − V1) · R2 / R1', note: 'Dört eşit oranlı dirençle; şönt üzerindeki gerilimi ölçmek için.' },
    ],
    example: {
      title: 'LM35 sinyalini Arduino ADC’si için 6,6 kat yükseltmek',
      given: ['VCC = 5 V, Arduino ADC referansı 5 V, 10 bit', 'LM35: 10 mV/°C, ölçüm aralığı 0 – 50 °C → 0 – 0,5 V', 'Çıkış tavanı ≈ 3,5 V'],
      steps: [
        'İzin verilen en büyük kazanç ≈ 3,5 / 0,5 = 7. Standart değerlerle Rg = 10 kΩ, Rf = 56 kΩ → G = 1 + 56/10 = 6,6.',
        '50 °C’de çıkış: 0,5 V · 6,6 = 3,3 V (tavanın altında).',
        'Bir ADC adımı 5 V / 1024 ≈ 4,88 mV. Yükseltmeden: 4,88 mV / 10 mV/°C ≈ 0,49 °C/adım.',
        'Yükseltmeyle: 0,49 / 6,6 ≈ 0,074 °C/adım; çözünürlük ≈ 6,6 kat iyileşir.',
      ],
      result: 'Rf = 56 kΩ, Rg = 10 kΩ → 0 – 50 °C, 0 – 3,3 V olur; çözünürlük ≈ 0,07 °C/adım.',
    },
    test: [
      'Pin 4’e +5 … +12 V, pin 11’e GND ver; VCC–GND arasına 100 nF koy.',
      'Her kanalı sırayla izleyici yap (OUT → IN−) ve IN+’ya potansiyometreyle 0 … VCC ver.',
      'Çıkış 0 V’tan ≈ VCC − 1,5 V’a kadar girişi izlemeli; üstünde sabit kalmalı.',
      'Dört kanalın her biri aynı davranışı göstermeli; biri farklıysa o kanal hasarlıdır, kalan kanallar kullanılabilir.',
    ],
    trouble: [
      ['Çıkış ≈ VCC − 1,5 V’ta takılıyor', 'Çıkış tavanına ulaşıldı. Kazancı düşür, beslemeyi yükselt ya da raydan raya (MCP6004) op-amp kullan.'],
      ['Küçük AC sinyalde sıfır geçişinde bozulma', 'B sınıfı çıkışın geçiş bozulması. Çıkıştan GND’ye 4,7 – 10 kΩ yük direnci koyarak çıkış katını hep iletimde tut.'],
      ['Entegre ısınıyor', 'Kullanılmayan kanallar boşta salınıyor olabilir: izleyici yap, IN+’yı VCC/2’ye ya da GND’ye bağla.'],
      ['Okuma birkaç mV kaymış', 'Giriş ofseti (≈ 3 mV) kazançla çarpılır: G = 6,6 için ≈ 20 mV. Yazılımda sıfır kalibrasyonu yap.'],
    ],
    equiv: [
      ['LM358', 'Aynı çekirdek, iki kanal, DIP-8.'],
      ['LM2902', 'Otomotiv sıcaklık sınıfı (−40 … +125 °C) LM324; bacak uyumlu.'],
      ['MCP6004', 'Dört kanallı raydan raya CMOS, 1,8 – 6 V; aynı bacak düzeni.'],
      ['TL074', 'JFET dörtlü, hızlı ve düşük gürültülü; simetrik besleme ister, bacak düzeni aynı.'],
    ],
    sim: 'Simülatör LM324’ün dört kanalını davranışsal op-amp olarak çözer: açık çevrim kazancı 20 000 (gerçek tipik değerin altında, en düşük garanti değerine yakın), çıkış direnci 20 Ω; çıkış GND’nin 20 mV üstü ile VCC − 1,5 V arasında doyar. Girişler ideal, tepki anlıktır; ofset, kutuplama akımı, bant genişliği, geçiş bozulması ve kısa devre akım sınırı modellenmez. Bağlı her kanal ≈ 0,7 mA besleme akımı ekler. Besleme 32 V’u aşarsa uyarı verir.',
  },

  lm393: {
    overview: [
      'LM393, iki bağımsız gerilim karşılaştırıcı içeren entegredir. Op-amp’a benzer iki girişi vardır ama geri beslemesiz çalışmak için tasarlanmıştır: IN+ gerilimi IN−’den büyükse çıkış transistörü kapalıdır, küçükse çıkış GND’ye çekilir. Böylece analog bir sinyal tek bir dijital karara dönüşür: “sıcaklık eşiği aştı mı”, “ışık azaldı mı”, “pil zayıfladı mı”.',
      'Çıkış açık kollektördür: entegre yalnızca akım çekebilir (sink), HIGH seviyeyi dışarıdan bağlanan pull-up direnci oluşturur. Bunun iki avantajı vardır: pull-up farklı bir beslemeye bağlanarak seviye dönüştürme yapılabilir (ör. karşılaştırıcı 12 V’la beslenirken çıkış 3,3 V’a çekilir), ve birden çok çıkış birbirine bağlanarak kablolu-VE (wired-AND) kurulabilir. Giriş ortak mod aralığı GND’yi içerir; tek beslemede 0 V yakınındaki sinyaller karşılaştırılabilir.',
      'Piyasadaki hazır sensör modüllerinin (ışık, ses, toprak nemi, alev, eğim) üzerindeki mavi trimpotlu eşik devresi neredeyse her zaman bir LM393’tür. Tepki süresi ≈ 1,3 µs’dir; yavaş değişen ya da gürültülü sinyallerde eşik geçişi sırasında çıkış titreyebileceği için çıkıştan IN+’ya büyük değerli bir dirençle küçük bir histerezis eklenmesi önerilir. Pin düzeni LM358 ile aynıdır.',
    ],
    absmax: [
      ['Besleme gerilimi', '36 V (ya da ±18 V)'],
      ['Fark giriş gerilimi', '±36 V'],
      ['Giriş gerilimi', '−0,3 … +36 V'],
      ['Çıkış gerilimi (kapalıyken)', '36 V'],
      ['Çıkış akımı', '20 mA'],
    ],
    elec: [
      ['Giriş ofset gerilimi', 'VCC = 5 V, 25 °C', '—', '2', '5', 'mV'],
      ['Giriş kutuplama akımı', '—', '—', '25', '250', 'nA'],
      ['Ortak mod giriş aralığı', '—', '0', '—', 'VCC − 1,5', 'V'],
      ['Gerilim kazancı', 'RL ≥ 15 kΩ', '50', '200', '—', 'V/mV'],
      ['Çıkış sink akımı', 'VO ≤ 1,5 V', '6', '16', '—', 'mA'],
      ['Çıkış LOW gerilimi', 'Isink = 4 mA', '—', '150', '400', 'mV'],
      ['Çıkış kaçak akımı', 'VO = 5 V', '—', '0,1', '—', 'nA'],
      ['Tepki süresi', '100 mV basamak, 5 mV aşma', '—', '1,3', '—', 'µs'],
      ['Besleme akımı (iki kanal)', 'VCC = 5 V', '—', '0,4', '1', 'mA'],
    ],
    package: [
      ['Kılıf', 'PDIP-8, SOIC-8, VSSOP-8'],
      ['Bacak sırası', '1 OUT1 · 2 IN1− · 3 IN1+ · 4 GND · 5 IN2+ · 6 IN2− · 7 OUT2 · 8 VCC'],
      ['Bacak aralığı', '2,54 mm; sıralar arası 7,62 mm'],
    ],
    formulas: [
      { name: 'Karar', expr: 'IN+ > IN− → çıkış kapalı (pull-up ile HIGH)   ·   IN+ < IN− → çıkış LOW', note: 'Açık kollektör: HIGH seviyeyi pull-up direnci belirler.' },
      { name: 'Pull-up direnci', expr: 'Rp ≥ (Vpull − VOL) / Isink', note: 'Isink 4 mA civarında tutulursa VOL ≈ 0,15 V; 5 V için 4,7 – 10 kΩ tipik.' },
      { name: 'Histerezisli eşikler (çıkış → IN+ geri beslemesi)', expr: 'VH = Vth + (Vpull − Vth)·Rth/(Rth + Rp + Rh)   ·   VL = Vth · Rh/(Rth + Rh)', note: 'Vth, Rth: IN+ bölücüsünün Thévenin eşdeğeri; Rh geri besleme direnci.' },
      { name: 'Histerezis genişliği', expr: 'ΔV = VH − VL', note: 'Girişteki gürültüden büyük seçilmeli.' },
    ],
    example: {
      title: 'Sensör eşiğine ≈ 0,23 V histerezis eklemek',
      given: ['VCC = 5 V, pull-up Rp = 10 kΩ (OUT → 5 V)', 'IN+ bölücüsü: 10 kΩ / 10 kΩ → Vth = 2,5 V, Rth = 5 kΩ', 'Geri besleme Rh = 100 kΩ (OUT → IN+)', 'Sensör gerilimi IN−’ye'],
      steps: [
        'Çıkış HIGH iken akım 5 V → Rp → Rh → Rth → 2,5 V yolundan akar: I = 2,5 V / (10 + 100 + 5) kΩ ≈ 21,7 µA.',
        'Üst eşik: VH = 2,5 + 21,7 µA · 5 kΩ ≈ 2,609 V.',
        'Çıkış LOW (≈ 0 V) iken: VL = 2,5 · 100 / (100 + 5) ≈ 2,381 V.',
        'Histerezis: 2,609 − 2,381 ≈ 0,228 V. Sensör 2,61 V’u geçince çıkış LOW olur, ancak 2,38 V’un altına inince tekrar HIGH olur.',
      ],
      result: 'Eşikler ≈ 2,61 V / 2,38 V; ≈ 0,23 V’tan küçük gürültüler çıkışı titretmez.',
    },
    test: [
      'Pin 8’e 5 V, pin 4’e GND ver; OUT1 (pin 1) ile 5 V arasına 10 kΩ pull-up bağla.',
      'IN1− (pin 2) ucunu 10 kΩ / 10 kΩ bölücüyle 2,5 V’a sabitle, IN1+ (pin 3) ucuna potansiyometre bağla.',
      'Potansiyometre 2,5 V’un altındayken çıkış ≈ 0,1 – 0,2 V, üstündeyken ≈ 5 V olmalı.',
      'Pull-up direncini sök: çıkış “HIGH” durumunda boşta kalmalı (multimetre kararsız ya da 0 okur) — açık kollektör çıkışın kanıtı.',
    ],
    trouble: [
      ['Çıkış hep 0 V ya da hep belirsiz', 'Pull-up direnci yok. OUT ile besleme arasına 4,7 – 10 kΩ bağla.'],
      ['Eşik civarında LED titriyor, röle tıkırdıyor', 'Histerezis yok ve giriş gürültülü / yavaş. Çıkıştan IN+’ya 100 kΩ – 1 MΩ geri besleme direnci ekle.'],
      ['Giriş VCC’ye yakınken yanlış karar', 'Ortak mod aralığı VCC − 1,5 V’ta bitiyor. Girişleri bölücüyle aşağı çek.'],
      ['Çıkış LOW iken bağlı LED çok sönük ya da entegre ısınıyor', 'Çekilen akım 6 – 16 mA sınırını aşıyor. LED direncini büyüt ya da transistör ekle.'],
    ],
    equiv: [
      ['LM339', 'Aynı karşılaştırıcıdan dört adet (DIP-14).'],
      ['LM2903', 'Otomotiv sıcaklık sınıfı LM393; bacak uyumlu.'],
      ['TLV3702 / MCP6542', 'İtme-çekme çıkışlı, µA tüketimli CMOS karşılaştırıcılar; pull-up gerektirmez.'],
      ['LM358 (karşılaştırıcı olarak)', 'Çalışır ama çok yavaştır ve çıkışı itme-çekmedir; kablolu-VE yapılamaz.'],
    ],
    sim: 'Simülatör LM393’ün iki kanalını açık kollektör karşılaştırıcı olarak çözer: IN+ − IN− farkı 200 000 kazançla yumuşak bir anahtara dönüşür; çıkış iletimdeyken GND’ye ≈ 30 Ω dirençle bağlanır, kapalıyken yalnızca ≈ 10 nA/V kaçak akım akar (pull-up olmadan HIGH oluşmaz). Ofset, ortak mod aralığı, tepki süresi ve 16 mA sink akım sınırı modellenmez; aşırı yüklenmiş çıkış simülatörde hâlâ 0 V’a iner. Her kanal ≈ 0,4 mA besleme akımı çeker. Besleme 36 V’u aşarsa uyarı verir.',
  },

  lm339: {
    overview: [
      'LM339, LM393’teki karşılaştırıcıdan dört adet içeren DIP-14 entegredir. Her kanal bağımsızdır, çıkışları açık kollektördür ve giriş ortak mod aralığı GND’yi içerir; 2 – 36 V arası tek beslemeyle çalışır. Toplam besleme akımı dört kanal için ≈ 0,8 mA’dir.',
      'Dört kanalın tipik kullanımı seviye göstergesidir: bir direnç merdiveni dört farklı eşik gerilimi üretir, ölçülen sinyal dört karşılaştırıcının ortak girişine verilir ve sinyal yükseldikçe çıkışlar sırayla LOW’a geçip LED’leri yakar (pil seviyesi, su seviyesi, ses seviyesi). İki kanal ve tek pull-up ile pencere karşılaştırıcı kurulur: çıkışlar birbirine bağlanır (kablolu-VE), sinyal alt ve üst eşik arasındayken çıkış HIGH, dışındayken LOW olur.',
      'Bacak düzeni alışılmadıktır: besleme pin 3 (VCC) ve pin 12 (GND), çıkışlar pin 1, 2, 13 ve 14’tedir; OUT2 pin 1’de, OUT1 pin 2’dedir. Kartı kurarken bu sıraya dikkat edilmelidir. Kullanılmayan kanalların girişleri GND’ye bağlanmalı, çıkışları boşta bırakılabilir.',
    ],
    absmax: [
      ['Besleme gerilimi', '36 V (ya da ±18 V)'],
      ['Fark giriş gerilimi', '±36 V'],
      ['Giriş gerilimi', '−0,3 … +36 V'],
      ['Çıkış gerilimi (kapalıyken)', '36 V'],
      ['Çıkış akımı (kanal başına)', '20 mA'],
    ],
    elec: [
      ['Giriş ofset gerilimi', 'VCC = 5 V, 25 °C', '—', '2', '5', 'mV'],
      ['Giriş kutuplama akımı', '—', '—', '25', '250', 'nA'],
      ['Ortak mod giriş aralığı', '—', '0', '—', 'VCC − 1,5', 'V'],
      ['Çıkış sink akımı', 'VO ≤ 1,5 V', '6', '16', '—', 'mA'],
      ['Çıkış LOW gerilimi', 'Isink = 4 mA', '—', '150', '400', 'mV'],
      ['Tepki süresi', '100 mV basamak, 5 mV aşma', '—', '1,3', '—', 'µs'],
      ['Besleme akımı (dört kanal)', 'VCC = 5 V', '—', '0,8', '2', 'mA'],
    ],
    package: [
      ['Kılıf', 'PDIP-14, SOIC-14, TSSOP-14'],
      ['Bacak sırası', '1 OUT2 · 2 OUT1 · 3 VCC · 4 IN1− · 5 IN1+ · 6 IN2− · 7 IN2+ · 8 IN3− · 9 IN3+ · 10 IN4− · 11 IN4+ · 12 GND · 13 OUT4 · 14 OUT3'],
      ['Gövde (PDIP-14)', '≈ 19,3 × 6,35 mm, 2,54 mm aralık'],
    ],
    formulas: [
      { name: 'Direnç merdiveni eşikleri', expr: 'Vk = Vref · (R1 + … + Rk) / Rtoplam', note: 'Alttan k. düğümün gerilimi; eşit dirençlerle eşit aralıklı eşikler.' },
      { name: 'Pencere karşılaştırıcı', expr: 'VL < Vgiriş < VH → OUT = HIGH', note: 'Alt kanal: IN+ = giriş, IN− = VL; üst kanal: IN− = giriş, IN+ = VH; çıkışlar birleşik.' },
      { name: 'LED akımı (çıkış LOW iken)', expr: 'I = (VCC − Vf − VOL) / R', note: 'Kanal başına 6 mA’in altında tutmak güvenlidir.' },
    ],
    example: {
      title: '2 – 3 V pencere karşılaştırıcı',
      given: ['VCC = 5 V', 'Merdiven: 20 kΩ (üst) – 10 kΩ – 20 kΩ (alt)', 'İki kanalın çıkışı birleşik, 10 kΩ pull-up', 'Giriş: 0 – 5 V sensör'],
      steps: [
        'Merdiven akımı: 5 V / 50 kΩ = 100 µA.',
        'Alt eşik: VL = 5 · 20 / 50 = 2 V; üst eşik: VH = 5 · 30 / 50 = 3 V.',
        'Giriş 2 V’un altında: alt kanal (IN+ = giriş < IN− = 2 V) çıkışı LOW’a çeker. Giriş 3 V’un üstünde: üst kanal (IN+ = 3 V < IN− = giriş) LOW’a çeker.',
        'Yalnızca 2 V < giriş < 3 V iken iki transistör de kapalıdır; pull-up çıkışı 5 V’a çeker. LOW iken pull-up akımı 5 V / 10 kΩ = 0,5 mA.',
      ],
      result: 'Çıkış yalnızca giriş 2 – 3 V arasındayken HIGH; tek pull-up ile iki kanal kablolu-VE çalışır.',
    },
    test: [
      'Pin 3’e 5 V, pin 12’ye GND ver; dört çıkışın her birine 10 kΩ pull-up ve LED + 1 kΩ (VCC’den çıkışa) bağla.',
      'Tüm IN− uçlarını 2,5 V’a, tüm IN+ uçlarını bir potansiyometreye bağla.',
      'Potansiyometre 2,5 V’un altındayken dört LED birden yanmalı (çıkışlar LOW), üstündeyken sönmeli.',
      'Bir kanal diğerlerinden farklı davranıyorsa o kanal hasarlıdır; pin sırasını (OUT1 pin 2, OUT2 pin 1) bir kez daha kontrol et.',
    ],
    trouble: [
      ['Yanlış LED yanıyor', 'Çıkış sırası şaşırtıcıdır: OUT2 pin 1, OUT1 pin 2, OUT4 pin 13, OUT3 pin 14.'],
      ['Seviye göstergesinde iki LED arası titreşim', 'Eşik civarında histerezis yok. Her kanala çıkıştan IN+’ya 1 MΩ geri besleme ekle ya da girişi RC ile filtrele.'],
      ['Hiçbir çıkış HIGH olmuyor', 'Pull-up dirençleri eksik ya da besleme pinleri (3 ve 12) yanlış bağlı.'],
      ['Giriş VCC’ye yaklaşınca sonuç ters', 'Ortak mod sınırı (VCC − 1,5 V) aşıldı; girişleri bölücüyle aşağı çek.'],
    ],
    equiv: [
      ['LM393', 'İki kanal, DIP-8.'],
      ['LM2901', 'Otomotiv sıcaklık sınıfı LM339; bacak uyumlu.'],
      ['LM3914', 'Hazır 10 kademeli LED çubuk sürücü; merdiven, karşılaştırıcılar ve akım kaynakları içinde.'],
      ['TLV1704', 'Dörtlü düşük güçlü karşılaştırıcı (µA), raydan raya giriş.'],
    ],
    sim: 'Simülatör LM339’un dört kanalını açık kollektör karşılaştırıcı olarak çözer: fark gerilimi 200 000 kazançla yumuşak anahtara dönüşür, iletimdeki çıkış GND’ye ≈ 30 Ω ile bağlanır, kapalı çıkıştan ≈ 10 nA/V kaçak akım geçer. Ofset, ortak mod aralığı, tepki süresi ve sink akım sınırı modellenmez. Bağlı her kanal ≈ 0,8 mA besleme akımı ekler. Besleme 36 V’u aşarsa uyarı verir.',
  },

  mcp6002: {
    overview: [
      'MCP6002, Microchip’in çift kanallı CMOS op-amp’ıdır ve en belirgin özelliği raydan raya (rail-to-rail) giriş ve çıkıştır: giriş ortak mod aralığı besleme raylarının 0,3 V dışına kadar uzanır, çıkış ise yüksüzken her iki raya ≈ 25 mV yaklaşır. 1,8 – 6 V arasında çalıştığı için tek Li-ion hücre, iki AA pil ya da 3,3 V mikrodenetleyici beslemesiyle doğrudan kullanılabilir.',
      'Kanal başına yalnızca ≈ 100 µA çeker; kazanç-bant genişliği 1 MHz, yükselme hızı 0,6 V/µs’dir. CMOS giriş sayesinde kutuplama akımı ≈ 1 pA’dir, yani yüksek değerli bölücüler ve sensörler yüklenmez. Bu özellikler onu ADC tamponu, sensör yükselteci, pil ölçümü, alçak geçiren filtre ve düşük güçlü taşınabilir cihazlar için uygun kılar.',
      'Sınırlamaları: 6 V’un üstünde kullanılamaz (mutlak sınır 7 V), çıkış akımı küçüktür (5 V’ta kısa devre ≈ ±23 mA, yük altında raylara yaklaşma bozulur) ve giriş ofseti ±4,5 mV’a kadar çıkabilir. Bacak düzeni LM358 ile aynıdır; tek kanallısı MCP6001 (SOT-23-5), dört kanallısı MCP6004’tür.',
    ],
    absmax: [
      ['Besleme gerilimi (VDD − VSS)', '7,0 V'],
      ['Giriş uçları', 'VSS − 0,3 V … VDD + 0,3 V'],
      ['Giriş / çıkış uçlarına akım', '±2 mA (giriş), çıkış kısa devresi sürekli'],
      ['Eklem sıcaklığı', '+150 °C'],
      ['Depolama sıcaklığı', '−65 … +150 °C'],
    ],
    elec: [
      ['Besleme aralığı', '—', '1,8', '—', '6,0', 'V'],
      ['Sükunet akımı (kanal başına)', 'IO = 0', '50', '100', '170', 'µA'],
      ['Giriş ofset gerilimi', '25 °C', '−4,5', '—', '+4,5', 'mV'],
      ['Giriş kutuplama akımı', '25 °C', '—', '1', '—', 'pA'],
      ['Ortak mod giriş aralığı', '—', 'VSS − 0,3', '—', 'VDD + 0,3', 'V'],
      ['Açık çevrim kazancı', 'RL = 5 kΩ', '88', '112', '—', 'dB'],
      ['Çıkışın raya yaklaşması', 'RL = 10 kΩ, VDD/2’ye', '—', '—', '25', 'mV'],
      ['Kısa devre akımı', 'VDD = 5,5 V', '—', '±23', '—', 'mA'],
      ['Kazanç-bant genişliği / yükselme hızı', '—', '—', '1 / 0,6', '—', 'MHz / V/µs'],
    ],
    package: [
      ['Kılıf', 'PDIP-8, SOIC-8, MSOP-8, 2 × 3 DFN-8'],
      ['Bacak sırası', '1 OUT1 · 2 IN1− · 3 IN1+ · 4 VSS · 5 IN2+ · 6 IN2− · 7 OUT2 · 8 VDD'],
      ['Bacak aralığı (PDIP)', '2,54 mm; sıralar arası 7,62 mm'],
    ],
    formulas: [
      { name: 'Gerilim izleyici (tampon)', expr: 'Vo = Vin', note: 'Kaynak empedansını ADC’den ayırır; çıkış empedansı Ω mertebesine iner.' },
      { name: 'Bölücü ölçümü', expr: 'Vbat = Vadc · (R1 + R2) / R2', note: 'R1 üst, R2 alt direnç.' },
      { name: 'Ölçülebilir en yüksek gerilim', expr: 'Vmaks = (VDD − 25 mV) · (R1 + R2) / R2', note: 'Raydan raya çıkış sayesinde ölçek tam VDD’ye kadar kullanılabilir.' },
      { name: 'Bölücü akımı', expr: 'I = Vbat / (R1 + R2)', note: 'Pilden sürekli çekilen akım; CMOS giriş büyük dirençlere izin verir.' },
    ],
    example: {
      title: 'ESP32 ile 12 V akü ölçümü için tampon',
      given: ['VDD = 3,3 V (MCP6002 ESP32 ile aynı beslemeden)', 'Bölücü: R1 = 100 kΩ, R2 = 27 kΩ', 'Akü en fazla 12,6 V'],
      steps: [
        'Bölücü çıkışı: 12,6 · 27 / 127 ≈ 2,68 V (3,3 V’un altında).',
        'Bölücünün Thévenin direnci: 100 · 27 / 127 ≈ 21,3 kΩ. ESP32 ADC’sinin örnekleme kondansatörü bu dirençle yeterince hızlı dolamaz; izleyici bu empedansı ≈ 0 Ω’a indirir.',
        'Aküden çekilen akım: 12,6 V / 127 kΩ ≈ 99 µA; MCP6002 kanalı ≈ 100 µA daha çeker.',
        'Ölçek sınırı: (3,3 − 0,025) · 127 / 27 ≈ 15,4 V; akü şarj gerilimi (≈ 14,4 V) de ölçülebilir.',
      ],
      result: 'Bölücü + MCP6002 izleyici ile 0 – 15,4 V ölçülür; toplam tüketim ≈ 0,2 mA.',
    },
    test: [
      '3,3 V ya da 5 V besle (pin 8 VDD, pin 4 VSS); iki kanalı izleyici yap (OUT → IN−).',
      'IN+ uçlarını potansiyometreyle 0 V’tan VDD’ye kadar sür; çıkış raylara birkaç on mV kalana kadar girişi izlemeli.',
      'Pin 3’ü 1 MΩ dirençle 1,65 V’a bağla; çıkış da 1,65 V olmalı (giriş akımı yok sayılacak kadar küçük).',
      'Besleme akımını ölç: iki kanal için ≈ 0,2 mA beklenir.',
    ],
    trouble: [
      ['Entegre ısınıp bozuldu', '6 V üstü besleme (ör. 9 V pil ya da 12 V) verilmiş. Mutlak sınır 7 V’tur; 5 V ya da 3,3 V kullan.'],
      ['Çıkış yük altında raya ulaşmıyor', 'Raydan raya özelliği hafif yükte geçerlidir. Yük direncini ≥ 10 kΩ tut ya da araya transistör koy.'],
      ['Kapasitif yükte (uzun kablo, büyük C) salınım', 'Çıkışa seri 100 – 470 Ω izolasyon direnci ekle.'],
      ['Ölçüm birkaç mV hatalı', 'Ofset ±4,5 mV’a kadar olabilir; yazılımda kalibrasyon yap ya da düşük ofsetli MCP6V01 seç.'],
    ],
    equiv: [
      ['MCP6001 / MCP6004', 'Tek kanal (SOT-23-5) / dört kanal (DIP-14) sürümleri.'],
      ['TLV2372', 'Raydan raya, 2,7 – 16 V; daha yüksek besleme gereken yerlerde.'],
      ['LM358', '5 V’ta çalışır ama çıkış ≈ 3,5 V’ta kalır ve giriş pozitif raya ulaşmaz.'],
      ['MCP6022', 'Aynı aile, 10 MHz kazanç-bant genişliği, düşük ofset; daha hızlı sinyaller için.'],
    ],
    sim: 'Simülatör MCP6002’nin iki kanalını davranışsal op-amp olarak çözer: açık çevrim kazancı 100 000 (100 dB), çıkış direnci 100 Ω, çıkış her iki raya 25 mV kalana kadar yumuşak biçimde doyar; çıkış direnci nedeniyle yük altında raya yaklaşma bozulur. Girişler ideal (ofset ve kutuplama akımı yok), tepki anlıktır; bant genişliği, yükselme hızı ve kısa devre akım sınırı modellenmez. Her bağlı kanal ≈ 100 µA çeker. Besleme 6 V’u 0,5 V’tan fazla aşarsa uyarı verir.',
  },

  lm386: {
    overview: [
      'LM386, küçük hoparlörleri sürmek için tasarlanmış düşük gerilimli bir ses güç yükseltecidir. Tek beslemeyle (4 – 12 V) çalışır ve çıkışını kendiliğinden besleme geriliminin yarısında kutuplar; böylece sinyal bu orta nokta etrafında iki yöne salınabilir. Hoparlör, DC’yi engellemek için çıkışa seri bağlı 100 – 470 µF bir kuplaj kondansatörüyle bağlanır. İçerideki dirençler kazancı 20 (26 dB) olarak sabitler; dışarıdan hiçbir eleman gerekmez.',
      'Pin 1 ile pin 8 (GAIN) arasına 10 µF bağlanınca iç 1,35 kΩ’luk direnç köprülenir ve kazanç 200’e (46 dB) çıkar; araya seri bir direnç eklenerek 20 – 200 arası herhangi bir kazanç seçilebilir. Pin 7 (BYPASS) ile GND arasındaki 10 µF, giriş katının besleme dalgalanmasından etkilenmesini azaltır. Çıkıştan GND’ye 10 Ω + 47 nF seri “Zobel” ağı yüksek frekanslı salınımı önler.',
      'Çıkış gücü besleme gerilimi ve hoparlör empedansıyla sınırlıdır: 6 V ve 8 Ω’da ≈ 0,325 W, 9 V ve 8 Ω’da (LM386N-3) ≈ 0,7 W. Sükunet akımı ≈ 4 mA olduğu için pille çalışan interkom, radyo, oyuncak ve Arduino ses çıkışlarında yaygındır. Sürümler: LM386N-1 (4 – 12 V), N-3 (daha yüksek güç), N-4 (5 – 18 V, 32 Ω yük).',
    ],
    absmax: [
      ['Besleme gerilimi', '15 V (LM386N-1, -3), 22 V (LM386N-4)'],
      ['Giriş gerilimi', '±0,4 V'],
      ['Güç harcaması (PDIP-8)', '1,25 W'],
      ['Eklem sıcaklığı', '+150 °C'],
      ['Depolama sıcaklığı', '−65 … +150 °C'],
    ],
    elec: [
      ['Besleme aralığı (N-1, N-3)', '—', '4', '—', '12', 'V'],
      ['Sükunet akımı', 'VS = 6 V, giriş 0', '—', '4', '8', 'mA'],
      ['Çıkış gücü (N-1)', 'VS = 6 V, RL = 8 Ω, THD %10', '250', '325', '—', 'mW'],
      ['Çıkış gücü (N-3)', 'VS = 9 V, RL = 8 Ω, THD %10', '500', '700', '—', 'mW'],
      ['Gerilim kazancı', 'pin 1–8 açık / 10 µF', '—', '26 / 46', '—', 'dB'],
      ['Bant genişliği', 'VS = 6 V, pin 1–8 açık', '—', '300', '—', 'kHz'],
      ['Toplam harmonik bozulma', '6 V, 8 Ω, 125 mW, 1 kHz', '—', '0,2', '—', '%'],
      ['Giriş direnci', '—', '—', '50', '—', 'kΩ'],
    ],
    package: [
      ['Kılıf', 'PDIP-8, SOIC-8, VSSOP-8'],
      ['Bacak sırası', '1 GAIN · 2 IN− · 3 IN+ · 4 GND · 5 OUT · 6 VS · 7 BYPASS · 8 GAIN'],
      ['Bacak aralığı', '2,54 mm; sıralar arası 7,62 mm'],
    ],
    formulas: [
      { name: 'Kazanç', expr: 'Av = 2 · 15 kΩ / (150 Ω + 1,35 kΩ ∥ Zdış)', note: 'Pin 1–8 açık: Av ≈ 20; 10 µF ile kısa devre: Av ≈ 200.' },
      { name: 'Çıkış gücü', expr: 'P = Vrms² / RL = Vtt² / (8 · RL)', note: 'Vtt: tepeden tepeye çıkış gerilimi.' },
      { name: 'Kuplaj kondansatörü alt kesimi', expr: 'fc = 1 / (2π · RL · Cout)', note: '8 Ω ile 220 µF → ≈ 90 Hz.' },
      { name: 'En kötü durum entegre ısısı', expr: 'Pmaks = VS² / (2π² · RL) + VS · IQ', note: 'Sinüs çıkışta entegrede açığa çıkan en büyük güç.' },
    ],
    example: {
      title: '9 V pil ile 8 Ω hoparlör',
      given: ['VS = 9 V, RL = 8 Ω, kazanç 20 (pin 1–8 açık)', 'Giriş: 50 mV rms (telefon kulaklık çıkışı, potansiyometre kısık)', 'Çıkış kuplajı 220 µF', 'IQ ≈ 4 mA'],
      steps: [
        'Çıkış: 50 mV · 20 = 1 V rms → P = 1² / 8 = 125 mW.',
        'Alt kesim: fc = 1 / (2π · 8 Ω · 220 µF) ≈ 90 Hz.',
        'Entegrede en kötü ısı: 9² / (2π² · 8) ≈ 0,513 W + 9 V · 4 mA = 0,036 W → ≈ 0,55 W (1,25 W sınırının altında).',
        'Daha fazla ses gerekirse kazancı 200’e çıkarmak yerine girişi yükselt; kazanç arttıkça gürültü ve salınım eğilimi de artar.',
      ],
      result: '1 V rms çıkışla ≈ 125 mW; entegre en kötü durumda ≈ 0,55 W ısınır, soğutucu gerekmez.',
    },
    test: [
      'Pin 6’ya 9 V, pin 4’e GND ver; pin 2’yi GND’ye bağla, pin 3’ü 10 kΩ ile GND’ye çek.',
      'Girişte sinyal yokken pin 5’i ölç: ≈ VS/2 (4,5 V) olmalı. Çok farklıysa entegre hasarlıdır.',
      'Besleme akımını ölç: sessizken ≈ 4 – 8 mA.',
      'Pin 5’ten 220 µF üzerinden hoparlör bağla, pin 3’e 10 µF üzerinden telefon çıkışı ya da 1 kHz sinyal ver; temiz ses duyulmalı.',
    ],
    trouble: [
      ['Sürekli uğultu, motor sesi gibi “pır pır” (motorboating)', 'Besleme dalgalanıyor. VS–GND arasına 100 µF + 100 nF, pin 7’ye 10 µF koy; pil zayıfsa değiştir.'],
      ['Yüksek frekanslı ıslık, entegre ısınıyor', 'Yüksek frekans salınımı. Çıkışa 10 Ω + 47 nF Zobel ağı ekle, giriş kablosunu kısalt.'],
      ['Ses bozuk ve kesik', 'Giriş çok büyük (±0,4 V sınırı) ya da kazanç 200’de. Girişe potansiyometre koy, kazancı 20’ye indir.'],
      ['Hoparlör ısınıyor, ses yok', 'Hoparlör kondansatörsüz bağlanmış: VS/2 DC gerilimi hoparlörden sürekli akım geçirir. 220 µF seri kondansatör ekle.'],
      ['Bas sesler zayıf', 'Kuplaj kondansatörü küçük: 8 Ω ile 100 µF’ın alt kesimi ≈ 200 Hz. 470 µF’a çıkar.'],
    ],
    equiv: [
      ['PAM8403', 'D sınıfı, 2 × 3 W, 5 V; çok daha verimli ama çıkış köprü bağlıdır (hoparlör uçları GND’ye gitmez).'],
      ['TDA2822', 'Çift kanallı (stereo ya da köprü) 1 W’lık yükselteç, 3 – 15 V.'],
      ['TDA7052', 'Köprü çıkışlı 1 W, kuplaj kondansatörü gerektirmez.'],
      ['LM380', 'Aynı fikrin 2,5 W’lık, daha yüksek gerilimli öncülü.'],
    ],
    sim: 'Simülatör LM386’yı kazancı ≈ 20 olan davranışsal bir yükselteç olarak çözer: IN+ ve IN− girişlerinin her biri GND’ye 50 kΩ’dur, çıkış girişler eşitken VS/2’de durur ve raylara 0,6 V kalana kadar yumuşak biçimde doyar; çıkış direnci 1 Ω’dur. GAIN (pin 1, 8) ve BYPASS uçları modellenmez: araya 10 µF bağlamak kazancı 200’e çıkarmaz. Bant genişliği, bozulma ve ısınma da modellenmez. Sükunet akımı ≈ 4 mA’dir; besleme 12 V’u 0,5 V’tan fazla aşarsa uyarı verir.',
  },

  // ================================================================ regülatörler ve referans
  lm7809: {
    overview: [
      'L7809 (LM7809, MC7809), 78xx ailesinin 9 V’luk sabit pozitif doğrusal regülatörüdür. İçinde bir bant aralığı (bandgap) referansı, hata yükselteci ve seri geçiş transistörü bulunur: hata yükselteci çıkışı sürekli referansla karşılaştırır, geçiş transistörünü fazla gerilimi üzerine alacak şekilde sürer ve çıkışı yükten bağımsız olarak 9 V’ta tutar. Aradaki fark, (Vgiriş − 9 V) · I kadar ısıya dönüşür.',
      'Çıkış en fazla ≈ 1,5 A verir; içerideki akım sınırlama, güvenli çalışma alanı (SOA) koruması ve ısıl kapatma sayesinde kısa devreye ve aşırı ısınmaya karşı kendini korur. Düzgün çalışması için giriş geriliminin çıkıştan en az ≈ 2 V yüksek (≥ 11 V) olması gerekir; girişte doğrultulmuş ve dalgalı bir besleme varsa, dalgalanmanın en alt noktası da bu sınırın üstünde kalmalıdır.',
      'TO-220 kılıfta metal sırt (tab) GND ucuna bağlıdır; soğutucuya yalıtkansız takılabilir. Tipik kullanımı 12 V adaptörden ya da transformatörlü kaynaktan 9 V elde etmektir: gitar pedalları, 9 V’luk pil yerine besleme, röle ve analog devreler. Kararlılık için girişe 0,33 µF, çıkışa 0,1 µF kondansatör regülatörün bacaklarına yakın bağlanır.',
    ],
    absmax: [
      ['Giriş gerilimi (DC)', '35 V'],
      ['Güç harcaması', 'İçeriden sınırlı (ısıl kapatma)'],
      ['Eklem sıcaklığı (çalışma, C sınıfı)', '0 … +125 °C'],
      ['Depolama sıcaklığı', '−65 … +150 °C'],
    ],
    elec: [
      ['Çıkış gerilimi', 'Tj = 25 °C', '8,82', '9', '9,18', 'V'],
      ['Çıkış gerilimi (hat, yük, sıcaklık)', 'Vi = 11,5 … 24 V, Io = 5 mA … 1 A', '8,64', '—', '9,36', 'V'],
      ['Düşüm gerilimi', 'Io = 1 A', '—', '2', '—', 'V'],
      ['Sükunet akımı', 'Tj = 25 °C', '—', '≈ 5', '8', 'mA'],
      ['Kısa devre akımı', 'Vi = 35 V', '—', '≈ 0,4', '—', 'A'],
      ['Tepe çıkış akımı', 'Tj = 25 °C', '—', '≈ 2,2', '—', 'A'],
      ['Dalgalanma bastırma', 'f = 120 Hz', '≈ 56', '≈ 71', '—', 'dB'],
      ['Isıl direnç (eklem–kılıf / eklem–ortam)', 'TO-220', '—', '5 / 50', '—', '°C/W'],
    ],
    package: [
      ['Kılıf', 'TO-220 (ayrıca D²PAK, DPAK)'],
      ['Bacak sırası (yazılı yüz önde)', '1 GİRİŞ · 2 GND · 3 ÇIKIŞ; metal sırt GND’ye bağlı'],
      ['Ölçüler (TO-220)', '≈ 10 × 15 × 4,5 mm (sırt dahil), bacak aralığı 2,54 mm'],
    ],
    formulas: [
      { name: 'En düşük giriş gerilimi', expr: 'Vgiriş,min = Vçıkış + Vdüşüm = 9 + 2 = 11 V', note: 'Dalgalı girişte dalganın en alt noktası için geçerlidir.' },
      { name: 'Regülatör ısısı', expr: 'P = (Vgiriş − Vçıkış) · Iyük + Vgiriş · IQ', note: 'IQ ≈ 5 mA; çoğu durumda ikinci terim küçüktür.' },
      { name: 'Eklem sıcaklığı', expr: 'Tj = Tortam + P · (θJC + θCS + θSA)', note: 'Soğutucusuz θJA ≈ 50 °C/W; θCS (macun) ≈ 0,5 °C/W.' },
      { name: 'Doğrultucu dalgalanması', expr: 'ΔV ≈ I / (2 · f · C)', note: 'Tam dalga doğrultmada f = şebeke frekansı (50 Hz).' },
    ],
    example: {
      title: '12 V AC transformatörden 9 V / 0,5 A',
      given: ['Transformatör 12 V AC, köprü doğrultucu (2 × 0,7 V düşüm)', 'Filtre kondansatörü 2200 µF, yük 0,5 A', 'Ortam 40 °C, Tj en fazla 100 °C hedefleniyor'],
      steps: [
        'Tepe gerilim: 12 · √2 − 1,4 ≈ 15,57 V. Dalgalanma: 0,5 / (2 · 50 · 2200 µF) ≈ 2,27 V → en alt nokta ≈ 13,3 V (11 V’un üstünde, regülasyon sürer).',
        'Ortalama giriş ≈ 15,57 − 2,27/2 ≈ 14,4 V → P ≈ (14,4 − 9) · 0,5 ≈ 2,72 W.',
        'Soğutucusuz: Tj ≈ 40 + 2,72 · 50 ≈ 176 °C — ısıl kapatma devreye girer.',
        'Gereken soğutucu: θSA ≤ (100 − 40) / 2,72 − 5 − 0,5 ≈ 16,6 °C/W.',
      ],
      result: 'Regülasyon sağlanır ama ≈ 2,7 W ısı çıkar; θSA ≤ 16 °C/W’lık bir soğutucu gerekir.',
    },
    test: [
      'Girişe 12 V, GND’ye toprak ver; çıkışta yüksüzken 8,8 – 9,2 V ölçülmeli.',
      'Çıkışa 47 Ω / 2 W yük bağla (≈ 190 mA); gerilim birkaç on mV’tan fazla düşmemeli.',
      'Giriş gerilimini yavaşça azalt: ≈ 11 V’un altında çıkış girişi ≈ 2 V geriden izlemeye başlar (düşüm bölgesi).',
      'Regülatör yüksüzken ısınıyorsa ya da çıkış 9 V’tan büyükse (girişe yakın) iç geçiş transistörü kısa devre olmuştur; değiştir.',
    ],
    trouble: [
      ['Çıkış 9 V yerine 7 – 8 V', 'Giriş 11 V’un altına düşüyor (çoğu zaman dalgalanmanın dip noktası). Filtre kondansatörünü büyüt ya da daha yüksek gerilimli kaynak kullan.'],
      ['Regülatör bir süre çalışıp kesiliyor, sonra tekrar açılıyor', 'Isıl kapatma. P = (Vgiriş − 9)·I hesapla; soğutucu ekle ya da girişi düşür.'],
      ['Çıkışta yüksek frekanslı salınım', 'Giriş/çıkış kondansatörleri eksik ya da uzak. 0,33 µF ve 0,1 µF seramik kondansatörleri bacaklara yakın bağla.'],
      ['Giriş kapatılınca regülatör bozuldu', 'Çıkışta büyük kondansatör varken giriş kısa devre olursa akım ters yönde regülatörden akar. ÇIKIŞ → GİRİŞ yönünde koruma diyotu (1N4001) ekle.'],
    ],
    equiv: [
      ['L7809CV / MC7809 / LM340-9', 'Farklı üreticilerin aynı yapıdaki ürünleri; bacak uyumlu.'],
      ['LM317', 'Ayarlı sürüm: iki dirençle 1,25 – 37 V; aynı TO-220 kılıf ama bacak sırası farklı (ADJ – ÇIKIŞ – GİRİŞ).'],
      ['78L09', '100 mA’lik TO-92 sürüm (bacak sırası ters).'],
      ['Anahtarlamalı modül (MP1584, LM2596)', 'Verim %85 – 95; büyük gerilim farkı ve yüksek akımda soğutucu gerektirmez.'],
    ],
    sim: 'Simülatör L7809’u davranışsal regülatör olarak çözer: çıkış, 9 V ile (Vgiriş − 2 V)’un küçüğüne yumuşak geçişle eşitlenir, çıkış direnci 0,05 Ω’dur ve girişten GND’ye ≈ 5 mA sükunet akımı akar. Akım sınırı, ısıl kapatma, dalgalanma bastırma sınırı ve kondansatör kararlılığı modellenmez; çıkış yükseltilmeye çalışılırsa gerçekteki gibi kapanmak yerine akım çeker. Regülatör ısısı 1,5 W’ı aşarsa “çok ısınıyor”, giriş 11 V’un altındaysa “giriş yetersiz” uyarısı verilir.',
  },

  lm7812: {
    overview: [
      'L7812 (LM7812), 78xx ailesinin 12 V’luk sabit pozitif doğrusal regülatörüdür. Yapısı L7809 ile aynıdır: bant aralığı referansı, hata yükselteci ve seri geçiş transistörü; iç akım sınırlama, SOA koruması ve ısıl kapatma içerir. Çıkış ≈ 1,5 A’e kadar yüklenebilir, girişin çıkıştan en az ≈ 2 V yüksek olması (≥ 14 V) gerekir.',
      'En yaygın kullanımı 15 – 24 V’luk bir kaynaktan temiz 12 V elde etmektir: röle bobinleri, fanlar, LED şeritler, op-amp devreleri ve 12 V’luk analog sistemler. Araç aküsü (≈ 12,6 – 14,4 V) gibi kaynaklarda düşüm gerilimi sağlanamadığı için 7812 regülasyon yapamaz; o durumda düşük düşümlü (LDO) ya da anahtarlamalı bir regülatör gerekir.',
      'TO-220 kılıfın metal sırtı GND’ye bağlıdır. 78xx ailesinin tüm üyeleri gibi doğrusal çalıştığı için verimi Vçıkış/Vgiriş kadardır: 24 V’tan 12 V üretirken enerjinin yarısı ısıya dönüşür. Bu nedenle 200 – 300 mA’in üstündeki akımlarda soğutucu hesabı yapılmalıdır. Girişe 0,33 µF, çıkışa 0,1 µF kondansatör önerilir.',
    ],
    absmax: [
      ['Giriş gerilimi (DC)', '35 V'],
      ['Güç harcaması', 'İçeriden sınırlı (ısıl kapatma)'],
      ['Eklem sıcaklığı (çalışma, C sınıfı)', '0 … +125 °C'],
      ['Depolama sıcaklığı', '−65 … +150 °C'],
    ],
    elec: [
      ['Çıkış gerilimi', 'Tj = 25 °C', '11,75', '12', '12,25', 'V'],
      ['Çıkış gerilimi (hat, yük, sıcaklık)', 'Vi = 14,5 … 27 V, Io = 5 mA … 1 A', '11,5', '—', '12,5', 'V'],
      ['Düşüm gerilimi', 'Io = 1 A', '—', '2', '—', 'V'],
      ['Sükunet akımı', 'Tj = 25 °C', '—', '≈ 5', '8', 'mA'],
      ['Kısa devre akımı', 'Vi = 35 V', '—', '≈ 0,35', '—', 'A'],
      ['Dalgalanma bastırma', 'f = 120 Hz', '≈ 55', '≈ 71', '—', 'dB'],
      ['Isıl direnç (eklem–kılıf / eklem–ortam)', 'TO-220', '—', '5 / 50', '—', '°C/W'],
    ],
    package: [
      ['Kılıf', 'TO-220 (ayrıca D²PAK, DPAK)'],
      ['Bacak sırası (yazılı yüz önde)', '1 GİRİŞ · 2 GND · 3 ÇIKIŞ; metal sırt GND’ye bağlı'],
      ['Ölçüler (TO-220)', '≈ 10 × 15 × 4,5 mm (sırt dahil), bacak aralığı 2,54 mm'],
    ],
    formulas: [
      { name: 'En düşük giriş gerilimi', expr: 'Vgiriş,min = 12 + 2 = 14 V', note: 'Dalgalanmanın en alt noktası bunun üstünde kalmalı.' },
      { name: 'Regülatör ısısı', expr: 'P = (Vgiriş − 12) · I + Vgiriş · IQ', note: 'Doğrusal regülatörde fazla gerilim tümüyle ısıya dönüşür.' },
      { name: 'Verim', expr: 'η ≈ Vçıkış / Vgiriş', note: '18 V’tan 12 V: ≈ %67; 24 V’tan: %50.' },
      { name: 'Soğutucu ısıl direnci', expr: 'θSA ≤ (Tj,hedef − Tortam) / P − θJC − θCS', note: 'Sonuç negatif ya da çok küçükse daha büyük soğutucu ya da anahtarlamalı regülatör gerekir.' },
    ],
    example: {
      title: '18 V adaptörden 12 V / 0,3 A fan ve röle beslemesi',
      given: ['Vgiriş = 18 V (regüleli adaptör), Iyük = 0,3 A', 'θJC = 5 °C/W, θJA = 50 °C/W, macun θCS ≈ 0,5 °C/W', 'Ortam 40 °C, hedef Tj ≤ 100 °C'],
      steps: [
        'Isı: P = (18 − 12) · 0,3 = 1,8 W (sükunet akımı: 18 V · 5 mA = 0,09 W, ihmal edilebilir).',
        'Soğutucusuz: Tj = 40 + 1,8 · 50 = 130 °C — hedefin ve C sınıfı 125 °C sınırının üstünde.',
        'Gereken soğutucu: θSA ≤ (100 − 40) / 1,8 − 5 − 0,5 ≈ 27,8 °C/W.',
        'Küçük bir TO-220 kanatlı soğutucu (≈ 20 – 25 °C/W) yeterlidir.',
      ],
      result: 'P = 1,8 W; θSA ≤ 27 °C/W’lık küçük bir soğutucuyla Tj ≈ 100 °C’nin altında kalır.',
    },
    test: [
      'Girişe 15 – 20 V ver; çıkış yüksüzken 11,75 – 12,25 V olmalı.',
      'Çıkışa 100 Ω / 2 W yük bağla (120 mA); çıkış birkaç on mV’tan fazla düşmemeli.',
      'Girişi 14 V’un altına indir: çıkış girişin ≈ 2 V gerisinde kalmaya başlar.',
      'Sırtın GND ile aynı potansiyelde olduğunu multimetrenin süreklilik kademesiyle doğrula.',
    ],
    trouble: [
      ['Araç aküsünden çalışırken çıkış 10 – 11 V', 'Akü 12,6 – 14,4 V; 2 V düşüm sağlanamıyor. LDO (LM2940-12) ya da yükseltici-düşürücü (buck-boost) modül kullan.'],
      ['Regülatör çok sıcak, çıkış zaman zaman kesiliyor', 'Isıl kapatma. P’yi hesapla, soğutucu ekle ya da girişi düşür.'],
      ['Soğutucu şaseye takılınca kısa devre', 'Sırt GND’dir; şase de GND ise sorun yoktur, değilse mika/silikon yalıtkan ve plastik burç kullan.'],
      ['Röle bırakırken çıkışta sıçrama', 'Röle bobinine serbest geçiş diyotu ekle, çıkışa 10 – 100 µF elektrolitik koy.'],
    ],
    equiv: [
      ['L7812CV / MC7812 / LM340-12', 'Aynı yapı, bacak uyumlu.'],
      ['LM2940-12', '0,5 V düşümlü 12 V LDO; akü beslemelerinde.'],
      ['LM317', 'Ayarlı sürüm (1,25 – 37 V); bacak sırası farklı.'],
      ['LM2596 modülü', 'Anahtarlamalı, %85+ verim; 24 V’tan 12 V / 2 A’de soğutucusuz.'],
    ],
    sim: 'Simülatör L7812’yi davranışsal regülatör olarak çözer: çıkış 12 V ile (Vgiriş − 2 V)’un küçüğüne yumuşak geçişle eşitlenir, çıkış direnci 0,05 Ω, sükunet akımı ≈ 5 mA’dir. Akım sınırı, ısıl kapatma ve dalgalanma bastırma sınırı modellenmez; çıkış dışarıdan 12 V’un üstüne çekilirse gerçekteki gibi kapanmak yerine akım çeker. Regülatör ısısı 1,5 W’ı aşarsa “çok ısınıyor”, giriş 14 V’un altındaysa “giriş yetersiz” uyarısı verilir.',
  },

  l78l05: {
    overview: [
      '78L05, 7805’in TO-92 (küçük transistör) kılıflı, 100 mA’lik sürümüdür. İç yapısı aynıdır: bant aralığı referansı, hata yükselteci, geçiş transistörü, akım sınırlama ve ısıl kapatma. Küçük kılıfı sayesinde sensör kartlarında, mikrodenetleyici yanındaki yerel 5 V beslemesinde, op-amp ve referans devrelerinde az yer kaplar.',
      'En önemli farkı bacak sırasıdır: düz (yazılı) yüz öne bakarken soldan ÇIKIŞ – GND – GİRİŞ sıralanır; 7805’teki GİRİŞ – GND – ÇIKIŞ sırasının tam tersidir. Ters takılan bir 78L05 genellikle hemen bozulur. Giriş çıkıştan en az ≈ 1,7 V yüksek olmalıdır (≥ 6,7 V).',
      'Asıl sınır ısıdır: TO-92 kılıfın eklem–ortam ısıl direnci ≈ 200 °C/W olduğundan entegre yalnızca ≈ 0,5 W ısı dağıtabilir. Örneğin 12 V’tan 5 V üretirken 7 V düşüm ve 60 mA akımda bu sınıra ulaşılır. Yüksek giriş gerilimlerinde regülatörün önüne seri bir direnç ya da zener konularak ısının bir kısmı ona aktarılabilir. Girişe 0,33 µF, çıkışa 0,1 µF önerilir.',
    ],
    absmax: [
      ['Giriş gerilimi', '30 V'],
      ['Çıkış akımı', '100 mA (içeride ≈ 140 mA’de sınırlanır)'],
      ['Güç harcaması', 'İçeriden sınırlı; pratikte ≈ 0,5 W (TO-92, 25 °C)'],
      ['Eklem sıcaklığı (çalışma)', '0 … +125 °C'],
    ],
    elec: [
      ['Çıkış gerilimi (A sınıfı)', 'Vi = 10 V, Io = 40 mA, 25 °C', '4,8', '5', '5,2', 'V'],
      ['Düşüm gerilimi', 'Io = 40 mA', '—', '1,7', '—', 'V'],
      ['Sükunet akımı', '25 °C', '—', '≈ 3,8', '6', 'mA'],
      ['Hat regülasyonu', 'Vi = 7 … 20 V', '—', '≈ 32', '150', 'mV'],
      ['Yük regülasyonu', 'Io = 1 … 100 mA', '—', '≈ 15', '60', 'mV'],
      ['Dalgalanma bastırma', 'f = 120 Hz', '≈ 41', '≈ 49', '—', 'dB'],
      ['Isıl direnç eklem–ortam', 'TO-92', '—', '≈ 200', '—', '°C/W'],
    ],
    package: [
      ['Kılıf', 'TO-92 (ayrıca SOT-89, SOIC-8)'],
      ['Bacak sırası (düz yüz önde)', '1 ÇIKIŞ · 2 GND · 3 GİRİŞ — 7805’in tersi'],
      ['Ölçüler', 'Gövde ≈ 4,5 × 3,5 × 4,5 mm, bacak aralığı 1,27 mm (bükülmüş 2,54 mm)'],
    ],
    formulas: [
      { name: 'Regülatör ısısı', expr: 'P = (Vgiriş − 5) · I + Vgiriş · IQ', note: '≈ 0,5 W’ın altında tutulmalı.' },
      { name: 'Eklem sıcaklığı', expr: 'Tj = Tortam + P · θJA', note: 'TO-92’de θJA ≈ 200 °C/W; bakır alan biraz düşürür.' },
      { name: 'Ön düşürme direnci', expr: 'Rs = (Vkaynak − Vgiriş,hedef) / (Iyük + IQ)', note: 'Direncin gücü I² · Rs; en düşük giriş (≥ 6,7 V) yine sağlanmalı.' },
    ],
    example: {
      title: '12 V’tan 60 mA’lik sensör kartı beslemesi',
      given: ['Vkaynak = 12 V, Iyük = 60 mA, IQ ≈ 3,8 mA', 'θJA ≈ 200 °C/W, ortam 25 °C', 'Tj sınırı 125 °C'],
      steps: [
        'Doğrudan bağlantıda ısı: (12 − 5) · 0,06 + 12 · 0,0038 ≈ 0,466 W → Tj ≈ 25 + 0,466 · 200 ≈ 118 °C (sınıra çok yakın).',
        'Seri ön direnç: regülatör girişini ≈ 8 V’a indirmek için Rs = (12 − 8) / 0,0638 ≈ 63 Ω → standart 62 Ω.',
        'Yeni giriş: 12 − 0,0638 · 62 ≈ 8,04 V (6,7 V sınırının üstünde). Regülatör ısısı ≈ 3,04 · 0,06 + 8,04 · 0,0038 ≈ 0,21 W → Tj ≈ 68 °C.',
        'Direnç gücü: 0,0638² · 62 ≈ 0,25 W → 0,5 W direnç kullan.',
      ],
      result: '62 Ω / 0,5 W ön dirençle regülatör ısısı 0,47 W’tan 0,21 W’a, eklem sıcaklığı ≈ 118 °C’den ≈ 68 °C’ye iner.',
    },
    test: [
      'Bacak sırasını doğrula: düz yüz önde, soldan ÇIKIŞ – GND – GİRİŞ.',
      'GİRİŞ’e 9 V, GND’ye toprak ver; ÇIKIŞ’ta 4,8 – 5,2 V ölçülmeli.',
      'Çıkışa 100 Ω yük (50 mA) bağla; gerilim 0,1 V’tan fazla düşmemeli, kılıf ılık olmalı.',
      'Yüksüzken giriş akımı ≈ 3 – 6 mA olmalı; çok daha büyükse entegre hasarlıdır.',
    ],
    trouble: [
      ['Takar takmaz ısındı, çıkış girişe eşit', '7805 bacak sırasıyla (ters) takılmış; entegre büyük olasılıkla bozuldu. Yenisini ÇIKIŞ – GND – GİRİŞ sırasıyla tak.'],
      ['Yük bağlanınca çıkış 5 V’tan düşüyor', '100 mA sınırı ya da ısıl kapatma. Akımı ölç; daha büyük akım için 7805 / LDO kullan.'],
      ['Mikrodenetleyici zaman zaman resetleniyor', 'Çıkış kondansatörü yok ya da giriş 6,7 V’un altına iniyor. Çıkışa 10 µF + 100 nF ekle, girişi kontrol et.'],
      ['Entegre parmakla tutulamayacak kadar sıcak', 'P > 0,4 – 0,5 W. Ön direnç ekle ya da girişi düşür.'],
    ],
    equiv: [
      ['L7805 (TO-220)', '1,5 A, soğutucu takılabilir; bacak sırası ters.'],
      ['MCP1700-5002 / HT7350', 'LDO, µA sükunet akımı, ≈ 0,2 V düşüm; pil devrelerinde çok daha uzun ömür.'],
      ['LP2950-5.0', 'Aynı TO-92 bacak sırası, 0,4 V düşüm, 75 µA sükunet akımı.'],
      ['Zener + direnç', 'Birkaç mA’lik yüklerde en basit çözüm; regülasyonu zayıf.'],
    ],
    sim: 'Simülatör 78L05’i davranışsal regülatör olarak çözer: bacak sırası ÇIKIŞ – GND – GİRİŞ’tir; çıkış 5 V ile (Vgiriş − 1,7 V)’un küçüğüne yumuşak geçişle eşitlenir, çıkış direnci 0,05 Ω, sükunet akımı ≈ 3 mA’dir. 100 mA akım sınırı ve ısıl kapatma modellenmez; bunun yerine regülatör ısısı 0,5 W’ı aşınca “çok ısınıyor”, giriş 6,7 V’un altındayken “giriş yetersiz” uyarısı verilir. Ters takma hasarı ve kondansatör kararlılığı modellenmez.',
  },

  lp2950: {
    overview: [
      'LP2950-3.3, Texas Instruments’ın (eski National) 100 mA’lik, 3,3 V sabit çıkışlı düşük düşümlü (LDO) regülatörüdür. 78xx ailesinde geçiş elemanı NPN Darlington olduğu için giriş çıkıştan ≈ 2 V yüksek olmak zorundadır; LP2950’de ise geçiş elemanı dikey bir PNP transistördür ve doyuma kadar sürülebildiği için 100 mA’de bile yalnızca ≈ 0,38 V düşüm yeterlidir. Böylece 3,7 V’luk bir Li-ion hücreden ya da 5 V USB’den kararlı 3,3 V elde edilir.',
      'Sükunet (toprak) akımı hafif yükte yalnızca ≈ 75 µA’dir; bu da onu pille çalışan sensör düğümleri için uygun kılar. Toprak akımı yükle birlikte artar (100 mA’de ≈ 8 mA), çünkü PNP’nin taban akımı GND’ye akar. Çıkış hassasiyeti ±%1 (A sınıfı ±%0,5), akım sınırlama ve ısıl kapatma koruması vardır.',
      'LDO’ların ortak özelliği olarak kararlılık için çıkış kondansatörü zorunludur: en az 1 µF (tantal ya da alüminyum elektrolitik; çok düşük ESR’li seramik tek başına salınıma yol açabilir). TO-92 kılıfta bacak sırası 78L05 ile aynıdır: düz yüz önde ÇIKIŞ – GND – GİRİŞ. 8 bacaklı kardeşi LP2951’de ayarlanabilir çıkış, kapatma (shutdown) ve hata bayrağı ucu bulunur.',
    ],
    absmax: [
      ['Giriş gerilimi', '−0,3 … +30 V'],
      ['Güç harcaması', 'İçeriden sınırlı (ısıl kapatma)'],
      ['Eklem sıcaklığı (çalışma)', '−40 … +125 °C'],
      ['Depolama sıcaklığı', '−65 … +150 °C'],
    ],
    elec: [
      ['Çıkış gerilimi (standart sınıf)', 'Vi = 4,3 V, IL = 100 µA, 25 °C', '3,267', '3,3', '3,333', 'V'],
      ['Düşüm gerilimi', 'IL = 100 µA', '—', '50', '80', 'mV'],
      ['Düşüm gerilimi', 'IL = 100 mA', '—', '380', '450', 'mV'],
      ['Toprak akımı', 'IL = 100 µA', '—', '75', '120', 'µA'],
      ['Toprak akımı', 'IL = 100 mA', '—', '8', '12', 'mA'],
      ['Akım sınırı', 'Vçıkış = 0 V', '—', '≈ 160', '≈ 200', 'mA'],
      ['Isıl direnç eklem–ortam', 'TO-92', '—', '≈ 180', '—', '°C/W'],
    ],
    package: [
      ['Kılıf', 'TO-92 (LP), SOT-223, TO-252'],
      ['Bacak sırası (TO-92, düz yüz önde)', '1 ÇIKIŞ · 2 GND · 3 GİRİŞ'],
      ['Çıkış kondansatörü', '≥ 1 µF, ESR ≈ 0,1 – 5 Ω (tantal / elektrolitik) önerilir'],
    ],
    formulas: [
      { name: 'En düşük giriş gerilimi', expr: 'Vgiriş,min = 3,3 V + Vdüşüm(I)', note: '100 mA’de ≈ 3,68 V; hafif yükte ≈ 3,35 V.' },
      { name: 'Regülatör ısısı', expr: 'P = (Vgiriş − 3,3) · I + Vgiriş · IGND', note: 'IGND yükle artar (100 mA’de ≈ 8 mA).' },
      { name: 'Eklem sıcaklığı', expr: 'Tj = Tortam + P · θJA', note: 'TO-92 için θJA ≈ 180 °C/W.' },
      { name: 'Hafif yükte pil ömrü', expr: 't ≈ Kapasite / (Iyük + IGND)', note: 'LDO’nun 75 µA’i, 78L05’in 3,8 mA’ine göre çok küçük.' },
    ],
    example: {
      title: '5 V USB’den 80 mA’lik sensör kartı ve Li-ion sınırı',
      given: ['Vgiriş = 5 V, Iyük = 80 mA', 'θJA ≈ 180 °C/W, ortam 25 °C', 'Alternatif besleme: 3,7 V Li-ion hücre'],
      steps: [
        'Isı: (5 − 3,3) · 0,08 ≈ 0,136 W (toprak akımı katkısı birkaç on mW daha ekler).',
        'Eklem sıcaklığı: 25 + 0,136 · 180 ≈ 49 °C — rahat.',
        'Li-ion ile: 100 mA’de en düşük giriş 3,3 + 0,38 = 3,68 V. Hücre 3,7 V’ta bu sınırdadır; daha aşağı inince çıkış ≈ Vgiriş − 0,38 V olur.',
        'Sonuç: USB’den sorunsuz; Li-ion ile hücre boşalmaya yaklaştıkça 3,3 V korunamaz (3,0 – 3,2 V’a düşer).',
      ],
      result: 'USB’den 80 mA’de ≈ 0,14 W ısı, Tj ≈ 49 °C; Li-ion beslemede hücre ≈ 3,7 V’un altına inince regülasyon biter.',
    },
    test: [
      'Bacak sırasını doğrula (düz yüz önde ÇIKIŞ – GND – GİRİŞ), çıkışa 2,2 µF elektrolitik bağla.',
      'Girişe 5 V ver; çıkışta 3,27 – 3,33 V ölçülmeli.',
      'Giriş gerilimini 3,6 V’a indir (hafif yükte): çıkış hâlâ ≈ 3,3 V kalmalı — LDO özelliği.',
      'Yüksüzken giriş akımını ölç: ≈ 0,1 mA mertebesinde olmalı.',
    ],
    trouble: [
      ['Çıkışta salınım, multimetre kararsız', 'Çıkış kondansatörü yok ya da yalnızca çok düşük ESR’li seramik. En az 1 µF tantal/elektrolitik ekle.'],
      ['ESP32 Wi-Fi açılınca resetleniyor', 'ESP32 tepe akımı 300 – 500 mA; LP2950’nin 100 mA sınırını çok aşar. AMS1117-3.3, AP2112 (600 mA) ya da daha büyük LDO kullan.'],
      ['Pil boşaldıkça cihaz kararsız', 'Giriş 3,3 V + düşüm geriliminin altına iniyor. Düşük gerilim kesmesi ekle ya da yükseltici-düşürücü modül kullan.'],
      ['Ters takınca ısındı', 'TO-92 bacak sırası 7805’ten farklıdır; düz yüz önde ÇIKIŞ – GND – GİRİŞ.'],
    ],
    equiv: [
      ['LP2950-5.0 / LP2951', '5 V sürüm / ayarlı ve kapatma girişli 8 bacaklı sürüm.'],
      ['MCP1700-3302', '250 mA, 1,6 µA sükunet akımı, ≈ 178 mV düşüm; pil ömrü açısından daha iyi.'],
      ['AMS1117-3.3', '1 A, SOT-223; ≈ 1,1 V düşüm (5 V’tan 3,3 V için yeterli, Li-ion için değil).'],
      ['78L05 + bölücü', 'Uygun değil: 3,3 V için doğrudan LDO kullan.'],
    ],
    sim: 'Simülatör LP2950’yi davranışsal regülatör olarak çözer: bacak sırası ÇIKIŞ – GND – GİRİŞ’tir; çıkış 3,3 V ile (Vgiriş − 0,4 V)’un küçüğüne yumuşak geçişle eşitlenir, çıkış direnci 0,05 Ω’dur. Toprak akımı yükten bağımsız sabit ≈ 0,1 mA alınır (gerçekte 100 mA’de ≈ 8 mA’e çıkar); düşüm gerilimi de akımdan bağımsızdır. 100 mA akım sınırı, ısıl kapatma ve çıkış kondansatörü kararlılığı modellenmez; regülatör ısısı 0,5 W’ı aşarsa ya da giriş 3,7 V’un altındaysa uyarı verilir.',
  },

  lm2940: {
    overview: [
      'LM2940, 1 A çıkış akımlı, 5 V sabit çıkışlı düşük düşümlü (LDO) regülatördür ve özellikle otomotiv ortamı için tasarlanmıştır. Geçiş elemanı PNP olduğundan 1 A’de bile ≈ 0,5 V düşüm yeterlidir: 6 V’luk bir kurşun-asit akü ya da 4 × AA pil, neredeyse boşalana kadar kararlı 5 V’a çevrilebilir.',
      'Araç elektriğindeki tehlikelere karşı korumalıdır: akü ters bağlanırsa −15 V’a, motor yük atması (load dump) gibi sıçramalarda kısa süreli +60 V’a dayanır; giriş 26 V’u aşınca çıkışı kapatarak yükü korur. İç akım sınırlama (≈ 1,9 A) ve ısıl kapatma da vardır. Bedeli sükunet akımıdır: hafif yükte ≈ 10 mA, tam yükte ≈ 30 mA’e kadar çıkar.',
      'LDO olduğu için çıkış kondansatörü zorunludur ve seçimi önemlidir: en az 22 µF, eşdeğer seri direnci (ESR) belirli bir aralıkta (≈ 0,1 – 1 Ω) olan alüminyum elektrolitik ya da tantal önerilir. TO-220 kılıfta bacak sırası 7805 ile aynıdır (GİRİŞ – GND – ÇIKIŞ), sırt GND’dir; 7805 yerine takılabilir, ancak çıkış kondansatörü de uygun seçilmelidir. 8 V, 9 V, 10 V, 12 V ve 15 V sürümleri de vardır.',
    ],
    absmax: [
      ['Giriş gerilimi (sürekli çalışma)', '26 V'],
      ['Giriş geçici gerilimi (≤ 100 ms)', '+60 V'],
      ['Ters giriş gerilimi', '−15 V'],
      ['Güç harcaması', 'İçeriden sınırlı (ısıl kapatma)'],
      ['Eklem sıcaklığı (çalışma)', '−40 … +125 °C'],
    ],
    elec: [
      ['Çıkış gerilimi', '6,25 V ≤ Vi ≤ 26 V, 5 mA ≤ Io ≤ 1 A, 25 °C', '4,85', '5', '5,15', 'V'],
      ['Düşüm gerilimi', 'Io = 1 A', '—', '0,5', '0,8', 'V'],
      ['Düşüm gerilimi', 'Io = 100 mA', '—', '110', '150', 'mV'],
      ['Sükunet akımı', 'Io = 5 mA', '—', '10', '15', 'mA'],
      ['Sükunet akımı', 'Io = 1 A', '—', '30', '45', 'mA'],
      ['Kısa devre akımı', '—', '—', '≈ 1,9', '—', 'A'],
      ['Dalgalanma bastırma', 'f = 120 Hz', '—', '≈ 72', '—', 'dB'],
      ['Isıl direnç (eklem–kılıf / eklem–ortam)', 'TO-220', '—', '≈ 3 / ≈ 50', '—', '°C/W'],
    ],
    package: [
      ['Kılıf', 'TO-220, TO-263 (D²PAK), SOT-223'],
      ['Bacak sırası (yazılı yüz önde)', '1 GİRİŞ · 2 GND · 3 ÇIKIŞ; sırt GND’ye bağlı (7805 ile aynı)'],
      ['Çıkış kondansatörü', '≥ 22 µF, ESR ≈ 0,1 – 1 Ω'],
    ],
    formulas: [
      { name: 'En düşük giriş gerilimi', expr: 'Vgiriş,min ≈ 5 V + Vdüşüm(I)', note: '1 A’de ≈ 5,5 V, 100 mA’de ≈ 5,1 V.' },
      { name: 'Regülatör ısısı', expr: 'P = (Vgiriş − 5) · I + Vgiriş · IQ', note: 'IQ tam yükte 30 mA’e çıktığı için ikinci terim ihmal edilmemeli.' },
      { name: 'Eklem sıcaklığı', expr: 'Tj = Tortam + P · θJA', note: 'TO-220 soğutucusuz θJA ≈ 50 °C/W.' },
      { name: 'Düşüm bölgesinde çıkış', expr: 'Vçıkış ≈ Vgiriş − Vdüşüm(I)', note: 'Giriş en düşük değerin altına inince çıkış girişi izler.' },
    ],
    example: {
      title: '6 V pil paketinden 5 V / 0,8 A',
      given: ['Vgiriş = 6 V (4 × AA alkalin, taze)', 'Iyük = 0,8 A, IQ ≈ 20 mA (bu akımda)', 'Ortam 40 °C, θJA ≈ 50 °C/W'],
      steps: [
        'Düşüm ısısı: (6 − 5) · 0,8 = 0,8 W; sükunet: 6 · 0,02 = 0,12 W → P ≈ 0,92 W.',
        'Soğutucusuz: Tj ≈ 40 + 0,92 · 50 ≈ 86 °C (125 °C sınırının altında).',
        'Piller 1,2 V/hücreye inince Vgiriş = 4,8 V olur; bu 5 V + ≈ 0,45 V’un altındadır.',
        'Bu noktada çıkış ≈ 4,8 − 0,45 ≈ 4,35 V’a düşer: mikrodenetleyicinin düşük gerilim kesmesi (brown-out) devreye girebilir.',
      ],
      result: 'Taze pillerle ≈ 0,9 W ısı, soğutucu gerekmez; paket ≈ 5,4 – 5,5 V’un altına inince 5 V korunamaz.',
    },
    test: [
      'Çıkışa 22 µF elektrolitik bağla; girişe 9 V ver, çıkışta 4,85 – 5,15 V ölç.',
      'Girişi 6 V’a, sonra 5,5 V’a indir; hafif yükte çıkış hâlâ ≈ 5 V kalmalı.',
      'Yüksüz giriş akımını ölç: ≈ 10 mA (78xx’ten büyük olması normaldir).',
      'Ters bağlantı koruması: girişe kısa süre −9 V ver; çıkışta ters gerilim görülmemeli, entegre hasar görmemeli (yalnızca bilinçli test için).',
    ],
    trouble: [
      ['Çıkışta salınım ya da gürültü', 'Çıkış kondansatörü küçük ya da ESR’si uygun değil (yalnızca seramik). 22 – 47 µF elektrolitik ekle.'],
      ['Pil devresinde beklenenden hızlı boşalma', 'Sükunet akımı ≈ 10 mA; uyku modundaki devreler için büyük. MCP1700 gibi µA’lik LDO düşün.'],
      ['Araçta kontak açılınca çıkış kısa süre kesiliyor', 'Marş anında akü 6 V’un altına iner; regülasyon kaybolur. Girişe büyük kondansatör ve diyot (tutma devresi) ekle.'],
      ['1 A’de entegre kapanıyor', 'Isıl kapatma: P = (Vgiriş − 5) · I + Vgiriş · IQ hesapla, soğutucu ekle.'],
    ],
    equiv: [
      ['L4940V5', 'ST’nin benzer 1,5 A’lik 5 V LDO’su, 0,5 V düşüm, bacak uyumlu.'],
      ['LM2937-5.0', '500 mA, benzer koruma özellikleri, daha düşük sükunet akımı.'],
      ['L7805', 'Aynı bacak sırası ama 2 V düşüm; 6 V pilden 5 V üretemez.'],
      ['LM1117-5.0 / AMS1117-5.0', '0,8 – 1 A, ≈ 1,1 V düşüm; ters bağlantı koruması yok.'],
    ],
    sim: 'Simülatör LM2940’ı davranışsal regülatör olarak çözer: çıkış 5 V ile (Vgiriş − 0,5 V)’un küçüğüne yumuşak geçişle eşitlenir, çıkış direnci 0,05 Ω, sükunet akımı yükten bağımsız ≈ 10 mA’dir. Ters bağlantı ve +60 V geçici koruması, 26 V üstü kapanma, akım sınırı, ısıl kapatma ve çıkış kondansatörü ESR kararlılığı modellenmez. Regülatör ısısı 1,5 W’ı aşarsa ya da giriş 5,5 V’un altındaysa uyarı verilir.',
  },

  tl431: {
    overview: [
      'TL431, “ayarlanabilir şönt regülatör” ya da “programlanabilir zener” olarak bilinen üç uçlu bir entegredir. İçinde 2,495 V’luk sıcaklık kompanzeli bir bant aralığı referansı, bir hata yükselteci ve katottan anoda akım çeken bir çıkış transistörü vardır. REF ucu 2,495 V’un üstüne çıkınca transistör iletir ve katot geriliminin yükselmesini engeller; böylece REF ucu kendiliğinden 2,495 V’ta tutulur.',
      'Katottan REF’e ve REF’ten anoda bağlanan iki dirençle katot gerilimi 2,495 V ile 36 V arasında istenen değere ayarlanır: Vka = 2,495 · (1 + R1/R2). Zener diyotla karşılaştırıldığında çok daha keskin bir “diz”e, ≈ 0,2 Ω dinamik empedansa ve iyi sıcaklık kararlılığına sahiptir. Çalışabilmesi için katottan en az ≈ 1 mA akmalıdır; bu akım genellikle beslemeden gelen bir seri dirençle sağlanır.',
      'Kullanım alanları geniştir: hassas gerilim referansı, ADC referansı, aşırı gerilim / düşük gerilim algılayıcı (REF eşiği olarak), Li-ion şarj gerilimi sınırlayıcı ve özellikle anahtarlamalı güç kaynaklarında optokuplörün LED’ini sürerek çıkış gerilimini primere geri bildirme. Bir transistörle birleştirilince 100 mA’i aşan seri regülatör kurulur. Sınıflar: TL431 (±%2), TL431A (±%1), TL431B (±%0,5).',
    ],
    absmax: [
      ['Katot gerilimi VKA', '37 V'],
      ['Sürekli katot akımı', '−100 … +150 mA'],
      ['Referans giriş akımı', '−0,05 … +10 mA'],
      ['Eklem sıcaklığı', '+150 °C'],
      ['Isıl direnç eklem–ortam (TO-92)', '≈ 140 °C/W'],
    ],
    elec: [
      ['Referans gerilimi (TL431A)', 'VKA = Vref, IK = 10 mA, 25 °C', '2,470', '2,495', '2,520', 'V'],
      ['Vref’in VKA ile değişimi', 'VKA = 10 V → Vref', '—', '−1,4', '−2,7', 'mV/V'],
      ['Referans giriş akımı', 'IK = 10 mA, R1 = 10 kΩ', '—', '2', '4', 'µA'],
      ['En küçük katot akımı', 'VKA = Vref', '—', '0,4', '1', 'mA'],
      ['Kapalı durum akımı', 'VKA = 36 V, Vref = 0', '—', '0,1', '1', 'µA'],
      ['Dinamik empedans |zKA|', 'IK = 1 … 100 mA, f ≤ 1 kHz', '—', '0,2', '0,5', 'Ω'],
    ],
    package: [
      ['Kılıf', 'TO-92 (LP), SOT-23-3, SOIC-8'],
      ['Bacak sırası (TO-92, düz yüz önde)', '1 REF · 2 ANOT · 3 KATOT'],
      ['Bacak aralığı', '1,27 mm (bükülmüş 2,54 mm)'],
    ],
    formulas: [
      { name: 'Çıkış gerilimi', expr: 'Vka = Vref · (1 + R1/R2) + Iref · R1', note: 'R1: katot → REF, R2: REF → anot. Iref ≈ 2 µA; R1 ≤ 10 kΩ ise etkisi ≈ 20 mV’un altında.' },
      { name: 'Seri direnç', expr: 'Rs ≤ (Vbesleme − Vka) / (Iyük,maks + Ibölücü + IK,min)', note: 'IK,min = 1 mA garanti için.' },
      { name: 'TL431 ısısı', expr: 'P = Vka · IK,maks', note: 'En büyük IK, yük bağlı değilken oluşur.' },
      { name: 'Eşik algılayıcı', expr: 'Vtetik = 2,495 · (Ra + Rb) / Rb', note: 'İzlenen gerilim Ra–Rb bölücüsüyle REF’e verilir; eşik aşılınca katot ≈ 2 V’a düşer.' },
    ],
    example: {
      title: '12 V’tan 5 mA’lik 5,0 V referans',
      given: ['Vbesleme = 12 V, yük 0 – 5 mA', 'R1 = R2 = 10 kΩ (katot → REF → anot)', 'Iref ≈ 2 µA, IK,min = 1 mA'],
      steps: [
        'Çıkış: 2,495 · (1 + 10/10) + 2 µA · 10 kΩ = 4,99 + 0,02 = 5,01 V.',
        'Bölücü akımı: 5,01 V / 20 kΩ ≈ 0,25 mA. Gereken toplam: 5 + 0,25 + 1 = 6,25 mA → Rs ≤ (12 − 5,01) / 6,25 mA ≈ 1118 Ω → 1 kΩ seç.',
        'Rs akımı: 6,99 V / 1 kΩ = 6,99 mA. Tam yükte IK = 6,99 − 5 − 0,25 ≈ 1,74 mA (> 1 mA); yüksüzken IK ≈ 6,74 mA.',
        'TL431 en büyük ısısı: 5,01 V · 6,74 mA ≈ 34 mW; Rs ısısı: 6,99² / 1000 ≈ 49 mW → 1/4 W direnç yeterli.',
      ],
      result: 'Rs = 1 kΩ, R1 = R2 = 10 kΩ → Vka ≈ 5,01 V; katot akımı 1,7 – 6,7 mA arasında, ısı ihmal edilebilir.',
    },
    test: [
      'Bacak sırasını doğrula: düz yüz önde REF – ANOT – KATOT.',
      'En basit test: REF’i KATOT’a bağla (VKA = Vref), ANOT’u GND’ye; 5 V’tan 1 kΩ üzerinden katodu besle.',
      'Katot–anot arası 2,47 – 2,52 V (A sınıfı) ölçülmeli; besleme 5 V’tan 12 V’a çıkınca bu değer birkaç mV’tan fazla değişmemeli.',
      'R1/R2 bölücüsü ekleyerek 5 V çıkış kur; hesaplanan değeri ±%2 içinde ölçmelisin.',
    ],
    trouble: [
      ['Çıkış gerilimi besleme ile birlikte değişiyor', 'Katot akımı 1 mA’in altında: Rs çok büyük ya da yük fazla. Rs’yi küçült.'],
      ['Çıkışta salınım (osilasyon)', 'Katoda bağlanan kondansatör TL431’in kararsız bölgesinde (≈ 10 nF – 1 µF). Ya kondansatörü kaldır ya da ≥ 10 µF yap; datasheet’teki kararlılık sınırı grafiğine bak.'],
      ['Çıkış ≈ 2 V’ta takılı kalıyor', 'REF ucu 2,495 V’un üstünde tutuluyor: R1 ve R2 yer değiştirmiş olabilir (R1 katot–REF, R2 REF–anot olmalı).'],
      ['Entegre ısınıyor', 'Seri direnç çok küçük, IK 100 mA’e yaklaşıyor. Rs’yi büyüt ya da yük akımı için transistör ekle.'],
    ],
    equiv: [
      ['TLV431', '1,24 V referanslı düşük gerilim sürüm; 1,24 – 6 V, 100 µA’den çalışır (3,3 V devreler).'],
      ['AZ431 / KA431 / LM431', 'Farklı üreticilerin bacak uyumlu eşdeğerleri.'],
      ['LM4040-2.5 / LM385-2.5', 'Sabit şönt referanslar; bölücü gerektirmez, µA mertebesinde akımla çalışır.'],
      ['Zener diyot', 'Ucuz ama diz yumuşak, sıcaklık katsayısı ve dinamik direnci çok daha büyük.'],
    ],
    sim: 'Simülatör TL431’i davranışsal şönt regülatör olarak çözer: REF − ANOT gerilimi 2,495 V’u ≈ 4 mV’luk yumuşak geçişle aşınca katottan anoda akım akar (açıkken katot gerilimine göre ≈ 0,4 A/V eğimle). Katot yaklaşık 1,2 V’a kadar akım çekebilir (gerçekte en düşük VKA = Vref). REF girişi ≈ 1 nA/V çeker; 2 µA referans akımı, 1 mA en küçük katot akımı koşulu, sıcaklık kayması ve kondansatörlü yükte salınım modellenmez. Katot akımı 100 mA’i aşarsa uyarı verir.',
  },

  // ================================================================ çıkış elemanları
  lamp: {
    overview: [
      'Akkor ampul, içinden akım geçen ince bir tungsten telin (flaman) ≈ 2500 – 3000 K’e ısınıp ışık yaymasıyla çalışır. Flaman, oksitlenmesin diye vakumlu ya da argon/azot gibi soy gazla dolu bir cam balonun içindedir. Elektriksel olarak bir dirençtir; ancak tungstenin direnci sıcaklıkla güçlü biçimde arttığı için soğuk flamanın direnci, çalışma anındaki direncin ≈ 1/10 – 1/15’i kadardır.',
      'Bu doğrusal olmayan davranışın iki sonucu vardır. Birincisi, ampul açıldığı anda anma akımının 10 katını aşan bir ani akım (inrush) çeker; flamanların çoğu bu anda kopar ve ampulü süren transistör/röle bu tepe akıma göre seçilmelidir. İkincisi, ampul kendi akımını sınırlayan bir eleman gibi davranır: gerilim artınca direnç de artar. Bu özellik eski osilatörlerde genlik dengeleyici ve basit akım sınırlayıcı olarak kullanılmıştır.',
      'Elektrik enerjisinin yalnızca ≈ %2 – 5’i görünür ışığa dönüşür, geri kalanı ısıdır; verimi ≈ 10 – 15 lm/W’tır (LED’de 100 lm/W’ın üstü). Bugün aydınlatmada yerini LED’e bırakmış olsa da devre deneylerinde bir yükün gücünü gözle görmek için hâlâ kullanışlıdır. Simülatörde ampulün direnci (varsayılan 30 Ω) ve anma gücü (varsayılan 3 W) ayarlanabilir; anma gerilimi bu ikisinden √(P·R) olarak çıkar (varsayılan ≈ 9,5 V).',
    ],
    absmax: [
      ['Anma gerilimi', 'Ampulün üzerinde yazan değer; %5 aşırı gerilim ömrü ≈ yarıya indirir'],
      ['Anma gücü', 'Seçilen modelde ayarlanan değer (varsayılan 3 W); simülatörde 2 katı aşılırsa flaman kopar'],
      ['Ani açılış akımı', 'Anma akımının ≈ 10 – 15 katı, birkaç on ms'],
      ['Cam yüzey sıcaklığı', '≈ 100 – 250 °C (güce ve balon boyutuna göre)'],
    ],
    elec: [
      ['Sıcak / soğuk direnç oranı', 'anma geriliminde', '10', '≈ 12', '15', 'kat'],
      ['Flaman sıcaklığı', 'anma geriliminde', '≈ 2400', '≈ 2700', '≈ 3000', 'K'],
      ['Işık verimi', 'küçük gösterge ampulleri', '≈ 5', '—', '≈ 15', 'lm/W'],
      ['Direnç sıcaklık katsayısı (tungsten)', '20 °C', '—', '0,0045', '—', '1/K'],
      ['Isınma süresi (akımın oturması)', 'küçük ampul', '—', '≈ 50 – 100', '—', 'ms'],
      ['Ortalama ömür', 'anma geriliminde', '—', '≈ 1000', '—', 'saat'],
    ],
    package: [
      ['Yaygın duylar', 'E10 (vida, el feneri), E14, BA9s (bayonet), wedge T10 (araç gösterge)'],
      ['Örnek değerler', '6 V 0,3 A (1,8 W), 12 V 0,25 A (3 W), 2,5 V 0,3 A (el feneri)'],
      ['Montaj', 'Duy ile; breadboard deneyinde krokodil kablo ya da duy kartı'],
    ],
    formulas: [
      { name: 'Anma (sıcak) direnci', expr: 'Rsıcak = Vanma² / Panma', note: '12 V 3 W → 48 Ω.' },
      { name: 'Ani açılış akımı', expr: 'Iani ≈ V / Rsoğuk ≈ (10 … 15) · Ianma', note: 'Multimetreyle ölçülen direnç soğuk dirençtir.' },
      { name: 'Ömrün gerilimle değişimi', expr: 'Ömür ∝ (Vanma / V)^13', note: 'Yaklaşık kural: %5 fazla gerilim ömrü ≈ yarıya indirir, %10 eksik gerilim ≈ 4 katına çıkarır.' },
      { name: 'Işığın gerilimle değişimi', expr: 'Φ ∝ (V / Vanma)^3,4', note: 'Gerilimi %10 düşürmek ışığı ≈ %30 azaltır.' },
    ],
    example: {
      title: '12 V 3 W ampulün akımı, ani akımı ve kısık çalıştırma',
      given: ['Ampul: 12 V, 3 W', 'Soğuk direnç ölçümü ≈ 4 Ω', 'Alternatif: 10,8 V ile (%90) kısık çalıştırma'],
      steps: [
        'Sıcak direnç: 12² / 3 = 48 Ω; anma akımı 3 / 12 = 0,25 A.',
        'Ani akım: 12 V / 4 Ω = 3 A → anma akımının 12 katı. Süren MOSFET/röle en az 3 A tepe akıma dayanmalı.',
        '%90 gerilimde ışık: 0,9^3,4 ≈ 0,70 → ışık ≈ %30 azalır.',
        '%90 gerilimde ömür: 0,9^−13 ≈ 3,9 → ömür ≈ 4 kat uzar (≈ 1000 saatten ≈ 3900 saate).',
      ],
      result: '0,25 A çalışma, ≈ 3 A ani akım; %10 kısık çalıştırma ışığı %30 azaltıp ömrü ≈ 4 katına çıkarır.',
    },
    test: [
      'Multimetreyi Ω kademesine al ve ampulün iki ucunu ölç: birkaç Ω (soğuk direnç) okunmalı.',
      'Sonsuz (OL) okunuyorsa flaman kopmuştur; camın içinde kopuk tel genellikle gözle de görülür.',
      'Ölçülen soğuk direnç, anma değerinden hesaplanan sıcak direncin (V²/P) ≈ 1/10’u kadar olmalı.',
      'Ayarlı güç kaynağında akım sınırını anma akımının biraz üstüne kurup gerilimi yavaşça artır; anma geriliminde akım etikettekine yakın olmalı.',
    ],
    trouble: [
      ['Ampul açılış anında patlıyor', 'Ani akım + aşırı gerilim. Anma gerilimini kontrol et; seri NTC termistör ya da yumuşak açılış (PWM rampası) kullan.'],
      ['Transistörle sürünce transistör ısınıyor ya da bozuluyor', 'Soğuk flamanın ani akımı transistörün sınırını aşıyor ya da transistör doyuma girmiyor. Akım kapasitesi yüksek bir mantık seviyeli MOSFET kullan.'],
      ['Ampul çok sönük', 'Gerilim anma değerinin çok altında (ışık V^3,4 ile düşer) ya da kablo/bağlantı direnci yüksek.'],
      ['Seri bağlı iki farklı ampulden biri hiç yanmıyor', 'Seri devrede akım ortaktır; düşük güçlü (büyük dirençli) ampul gerilimin çoğunu alır ve parlar, yüksek güçlü olan sönük kalır.'],
    ],
    equiv: [
      ['LED + direnç', 'Aynı ışık için ≈ 10 kat az güç, ani akım yok, ömür 25 000 saat+; kutupludur.'],
      ['LED ampul (E10 / BA9s)', 'Akkor ampulün yerine doğrudan takılan, içinde sürücü olan LED.'],
      ['Halojen ampul', 'Daha yüksek flaman sıcaklığı, ≈ 20 lm/W, daha uzun ömür; çok daha sıcak.'],
      ['Neon lamba', 'Şebeke gerilimi göstergesi; ≈ 70 – 90 V’ta tutuşur, seri direnç ister.'],
    ],
    sim: 'Simülatör ampulü sabit dirençli doğrusal bir eleman olarak çözer: direnç, ayarlanan değerdir (varsayılan 30 Ω) ve sıcaklıkla değişmez; bu nedenle soğuk flamanın ani açılış akımı ve kendi kendini sınırlama davranışı modellenmez. Harcanan güç anma gücünün 2 katını aşarsa ampul yanar (açık devre olur) ve “Ampulü değiştir” ile yenilenebilir. Isınma süresi, ışık çıkışının V^3,4 bağımlılığı ve ömür modellenmez.',
  },

  motor: {
    overview: [
      'Fırçalı DC motor, kalıcı mıknatısların oluşturduğu manyetik alanın içinde dönen bir sargı (rotor) ve rotorun dönmesiyle akım yönünü değiştiren fırça–kolektör düzeneğinden oluşur. Akım taşıyan sargıya Lorentz kuvveti etki eder ve bir tork oluşur; kolektör, rotor döndükçe akımı uygun sargıya aktararak torkun hep aynı yönde kalmasını sağlar. Uçların kutbu ters çevrilince motor ters yönde döner.',
      'Dönen sargı, bir jeneratör gibi hızıyla orantılı bir geri EMF (E = Ke · ω) üretir. Bu yüzden motorun akımı I = (V − E) / R’dir: kalkış anında (ω = 0) akım yalnızca sargı direnciyle sınırlanır ve anma akımının birkaç katına çıkar; motor hızlandıkça geri EMF artar ve akım boşta akıma kadar düşer. Tork akımla, hız gerilimle orantılıdır: yük bindikçe motor yavaşlar ve daha çok akım çeker.',
      'Hobi elektroniğinde en yaygın motorlar 130 / 280 / 300 boyutlu, 3 – 12 V’luk oyuncak motorlarıdır. Bir mikrodenetleyici pini motoru doğrudan süremez: tek yönlü kontrol için transistör/MOSFET + serbest geçiş diyotu, iki yönlü kontrol için H-köprüsü (L293D, L298N, TB6612) kullanılır; hız PWM ile ayarlanır. Simülatörde sargı direnci (varsayılan 20 Ω) ve anma gücü (varsayılan 5 W) ayarlanabilir.',
    ],
    absmax: [
      ['Anma gerilimi', 'Motor etiketindeki değer; aşırı gerilim fırça ve kolektörü hızla aşındırır'],
      ['Anma gücü', 'Seçilen modelde ayarlanan değer (varsayılan 5 W); aşılınca sargı ısınır'],
      ['Kilitli rotor süresi', 'Birkaç saniye; kilitli motor tüm gücü ısıya çevirir'],
      ['Çalışma sıcaklığı (oyuncak motor)', '≈ −10 … +60 °C'],
    ],
    elec: [
      ['Anma gerilimi', '130 boy oyuncak motor (≈)', '1,5', '3', '6', 'V'],
      ['Boşta akım', '3 V (≈)', '—', '≈ 0,15', '—', 'A'],
      ['Boşta hız', '3 V (≈)', '—', '≈ 9000', '—', 'dev/dk'],
      ['Kilitli rotor akımı', '3 V (≈)', '—', '≈ 1 – 2', '—', 'A'],
      ['Sargı direnci', '20 °C (≈)', '1', '—', '5', 'Ω'],
      ['Verim (en iyi noktada)', '(≈)', '—', '≈ 50 – 60', '—', '%'],
    ],
    package: [
      ['130 boy gövde', '≈ Ø20 × 25 mm (düz yüzlü), mil Ø2 mm'],
      ['280 / 300 boy', '≈ Ø24 × 30 mm; daha yüksek tork'],
      ['Uçlar', 'Lehim tırnağı; kırmızı nokta işaretli uç + olduğunda saat yönünde döner (üreticiye göre)'],
    ],
    formulas: [
      { name: 'Motor akımı', expr: 'I = (V − Ke · ω) / R', note: 'Kalkışta ω = 0 → I = V / R (kilitli akım).' },
      { name: 'Tork', expr: 'τ = Kt · I   (SI birimlerinde Kt = Ke)', note: 'Kilitli tork τs = Kt · V / R.' },
      { name: 'Boşta hız', expr: 'ω0 ≈ (V − I0 · R) / Ke', note: 'I0: boşta (sürtünme) akımı.' },
      { name: 'En büyük mekanik güç', expr: 'Pmaks ≈ V² / (4 · R)', note: 'Boşta hızın yarısında elde edilir; bu noktada verim %50’nin altındadır.' },
      { name: 'PWM ile ortalama gerilim', expr: 'Vort = D · V', note: 'D: görev oranı (0 – 1).' },
    ],
    example: {
      title: 'Ölçümlerden motor sabitini ve kilitli torku bulmak',
      given: ['Besleme 6 V', 'Sargı direnci (multimetre) R = 2,5 Ω', 'Boşta: 9000 dev/dk, I0 = 0,1 A'],
      steps: [
        'Boşta açısal hız: ω0 = 9000 · 2π / 60 ≈ 942,5 rad/s.',
        'Ke = (6 − 0,1 · 2,5) / 942,5 ≈ 0,0061 V·s/rad (= Kt, N·m/A).',
        'Kilitli akım: 6 / 2,5 = 2,4 A → kilitli tork ≈ 0,0061 · 2,4 ≈ 14,6 mN·m (≈ 0,15 kg·cm).',
        'En büyük mekanik güç ≈ 6² / (4 · 2,5) = 3,6 W (≈ 4500 dev/dk civarında). Sürücü en az 2,4 A tepe akıma dayanmalı.',
      ],
      result: 'Ke ≈ 6,1 mV·s/rad, kilitli akım 2,4 A, kilitli tork ≈ 14,6 mN·m; sürücü ≥ 2,4 A seçilmeli.',
    },
    code: {
      lang: 'cpp',
      title: 'Potansiyometreyle PWM hız kontrolü (MOSFET + diyot)',
      src: `// Motor: + uç 6 V’a, − uç IRLZ44N drain’ine; motor uçlarına ters 1N5819 diyot.
// Kapı (gate) pin 9’a 220 Ω ile, ayrıca 10 kΩ ile GND’ye.
const int MOTOR = 9;
const int POT = A0;

void setup() {
  pinMode(MOTOR, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  int deger = analogRead(POT);        // 0 … 1023
  int hiz = map(deger, 0, 1023, 0, 255);
  if (hiz < 40) hiz = 0;               // çok düşük görev oranında motor kalkamaz, uğuldar
  analogWrite(MOTOR, hiz);
  Serial.println(hiz);
  delay(50);
}`,
    },
    test: [
      'Motoru devreden ayır, uçlar arasını Ω kademesinde ölç; birkaç Ω okunmalı. Mili elle yavaşça çevirirken değer biraz dalgalanabilir (kolektör dilimleri).',
      'Sonsuz (OL) okunuyorsa sargı kopuk ya da fırça temas etmiyor; 0 Ω ise sargı kısa devre.',
      'Anma gerilimini (ör. 3 V) kısa süre ver: motor dönmeli, akım boşta ≈ 0,1 – 0,3 A olmalı.',
      'Mili parmakla hafifçe frenle: akım artmalı, hız düşmeli. Ters kutupta yön değişmeli.',
    ],
    trouble: [
      ['Motor çalışınca Arduino resetleniyor', 'Kalkış akımı besleme gerilimini düşürüyor ve fırça gürültüsü hatta karışıyor. Motoru ayrı beslemeden sür, motor uçlarına 100 nF, beslemeye 100 – 470 µF koy.'],
      ['Transistör anahtarlarken bozuluyor', 'Serbest geçiş diyotu yok: motor endüktansı kapanışta yüksek gerilim üretir. Motor uçlarına ters diyot (1N4007 / 1N5819) ekle.'],
      ['Düşük PWM’de motor uğulduyor ama dönmüyor', 'Kalkış için gereken tork sağlanamıyor (statik sürtünme). En küçük görev oranını sınırla ya da kısa bir tam güç darbesiyle başlat.'],
      ['Motor çok ısınıyor', 'Sürekli aşırı yük ya da kilitli. Akımı ölç; dişli kutusuyla hızı düşürüp torku artır.'],
      ['Yön değişmiyor', 'Tek transistörle yalnız tek yön sürülebilir; H-köprüsü (L298N, TB6612FNG) kullan.'],
    ],
    equiv: [
      ['TT redüktörlü motor', 'Aynı tip motor + 1:48 dişli: düşük hız, yüksek tork; robot tekerleği.'],
      ['N20 mikro redüktörlü motor', 'Küçük metal dişli kutusu, 3 – 12 V; enkoderli sürümleri var.'],
      ['Fırçasız DC (BLDC)', 'Fırça aşınması yok, verimli; ESC sürücü gerektirir.'],
      ['Step motor', 'Hassas konum kontrolü; sürücü (A4988, ULN2003) gerekir.'],
    ],
    sim: 'Simülatör DC motoru sargı direnci (varsayılan 20 Ω) olarak çözer. Robot dünyasında motorun dönüş hızına göre geri EMF eklenir (I = (V − E)/R) ve hız, tork, dişli ve sürtünme fizik modeliyle hesaplanır; devre tahtasında ise motor dönmüyormuş gibi davranır ve akım kilitli akıma (V/R) eşittir. Harcanan güç anma gücünü aşarsa “aşırı ısınıyor” uyarısı verilir. Sargı endüktansı (anahtarlama sıçraması), fırça gürültüsü ve yanma modellenmez.',
  },

  buzzer: {
    overview: [
      'Aktif buzzer, içinde kendi osilatörü bulunan bir ses çıkış elemanıdır: uçlarına doğru kutupta DC gerilim verildiğinde, iç devre sabit bir frekansta (tipik ≈ 2,3 kHz) titreşim üretir ve buzzer öter. Programdan yalnızca açılıp kapatılması (digitalWrite) yeterlidir; bu yüzden alarm, uyarı bipi, buton onay sesi gibi tek tonlu işlerde en kolay çözümdür.',
      'İçinde iki farklı yapı olabilir. Manyetik tipte bir bobin, mıknatısla birlikte ince bir metal diyaframı titreştirir; piezo tipte ise seramik bir disk gerilimle bükülür. Her iki tipte de ses, gövdenin üstündeki delikten çıkan ve rezonansa ayarlanmış bir hava odacığıyla yükseltilir; 10 cm’de ≈ 85 dB ses basıncı tipiktir. Aktif buzzer kutupludur: uzun bacak (+) ve gövdedeki “+” işareti pozitif uçtur, alt yüzü genellikle kapalıdır (pasif buzzerın alt yüzünde devre kartı görünür).',
      'Aktif buzzer tone() ile sürülürse iç osilatörün sesiyle karışan bozuk bir ses çıkar; melodi için pasif buzzer ya da piezo disk kullanılmalıdır. 5 V’luk bir buzzer ≈ 25 – 30 mA çektiği için Arduino pininden doğrudan çalışabilir; ancak 3,3 V’luk kartlarda (ESP32, Pico) ya da 12 V’luk buzzerlarda bir NPN transistörle sürmek gerekir.',
    ],
    absmax: [
      ['En yüksek gerilim', 'Modele göre: 5 V’luk tiplerde ≈ 7 – 8 V, geniş aralıklı tiplerde 12 – 24 V'],
      ['Ters gerilim', 'Kutupludur; ters bağlanınca ötmez, yüksek ters gerilim iç devreyi bozabilir'],
      ['Çalışma sıcaklığı', '≈ −20 … +70 °C'],
      ['Lehim', '≈ 260 °C, en fazla 5 s (plastik gövde erir)'],
    ],
    elec: [
      ['Anma gerilimi', '5 V’luk model', '—', '5', '—', 'V'],
      ['Akım', 'anma geriliminde', '—', '≈ 25', '30', 'mA'],
      ['Ses frekansı', '—', '2000', '2300', '2600', 'Hz'],
      ['Ses basıncı', '10 cm, anma geriliminde', '85', '—', '—', 'dB'],
      ['Ötmeye başlama gerilimi', '5 V’luk model (≈)', '—', '≈ 2 – 3', '—', 'V'],
    ],
    package: [
      ['Gövde', 'Ø12 × 9,5 mm silindir (yaygın 12 mm tip)'],
      ['Bacak aralığı', '7,6 mm (0,3"): breadboard’da 3 delik atlayarak'],
      ['Kutup işareti', 'Uzun bacak ve gövdedeki “+”; üstte koruyucu etiket (yıkamadan sonra çıkarılır)'],
    ],
    formulas: [
      { name: 'Akım', expr: 'I ≈ Ianma (gerilimle yaklaşık doğrusal değişir)', note: 'İç osilatör nedeniyle sabit dirençli eleman değildir.' },
      { name: 'Transistör taban direnci', expr: 'Rb = (Vpin − 0,7 V) / (Ibuzzer / βzorlanmış)', note: 'Doyum için βzorlanmış ≈ 10 – 20 seçilir.' },
      { name: 'Ses basıncı ile uzaklık', expr: 'L(d) = L(d0) − 20 · log10(d / d0)', note: 'Uzaklık iki katına çıkınca ses ≈ 6 dB azalır.' },
    ],
    example: {
      title: 'ESP32 (3,3 V) ile 5 V’luk buzzerı NPN transistörle sürmek',
      given: ['Buzzer 5 V, ≈ 30 mA', 'NPN: S8050 / 2N2222, βzorlanmış = 10', 'ESP32 pin HIGH = 3,3 V, VBE ≈ 0,7 V'],
      steps: [
        'Gereken taban akımı: 30 mA / 10 = 3 mA.',
        'Rb = (3,3 − 0,7) / 3 mA ≈ 867 Ω → standart 1 kΩ.',
        '1 kΩ ile taban akımı ≈ (3,3 − 0,75) / 1 kΩ ≈ 2,55 mA; zorlanmış β ≈ 30 / 2,55 ≈ 11,8 — transistör doyumda kalır.',
        'Buzzer + ucu 5 V’a, − ucu kollektöre, emiter GND’ye; pin akımı 2,55 mA (ESP32 sınırının çok altında).',
      ],
      result: '1 kΩ taban direnciyle buzzer tam 5 V alır; ESP32 pininden yalnızca ≈ 2,6 mA çekilir.',
    },
    code: {
      lang: 'cpp',
      title: 'Alarm bipi (aktif buzzer, pin 8)',
      src: `// Aktif buzzer: + uç pin 8’e, − uç GND’ye (5 V kartlarda doğrudan).
const int BUZZER = 8;

void setup() {
  pinMode(BUZZER, OUTPUT);
}

void bip(int sure) {
  digitalWrite(BUZZER, HIGH);   // iç osilatör kendi frekansında öter
  delay(sure);
  digitalWrite(BUZZER, LOW);
  delay(sure);
}

void loop() {
  for (int i = 0; i < 3; i++) bip(120);   // üç kısa bip
  delay(1000);
}`,
    },
    test: [
      'Kutbu belirle: uzun bacak ya da “+” işaretli uç pozitiftir.',
      '5 V kaynağı + ucu artıya gelecek şekilde bağla: sürekli, tiz bir ses duyulmalı.',
      'Akımı ölç: 5 V’ta ≈ 20 – 30 mA beklenir.',
      'Ters kutupta ses yoksa normaldir; doğru kutupta da ses yoksa buzzer bozuktur ya da pasif tiptir (DC ile yalnızca “tık” sesi verir).',
    ],
    trouble: [
      ['Gerilim verince yalnızca “tık” sesi geliyor', 'Pasif buzzer kullanılıyor; içinde osilatör yok. tone() ile kare dalga ver ya da aktif buzzer kullan.'],
      ['tone() ile çalınan melodi bozuk ve cızırtılı', 'Aktif buzzer iç osilatörle birlikte çalıyor. Melodi için pasif buzzer / piezo kullan.'],
      ['Ses çok kısık', 'Gerilim düşük (3,3 V pin) ya da üstteki koruyucu etiket sökülmemiş. Transistörle 5 V’tan sür, etiketi çıkar.'],
      ['Buzzer çalarken mikrodenetleyici kararsız', 'Manyetik buzzerın bobin sıçraması. Buzzera ters paralel 1N4148 diyot ve beslemeye 100 nF ekle.'],
    ],
    equiv: [
      ['Pasif buzzer', 'Osilatörsüz; tone() ile istenen frekansı çalar, melodi için.'],
      ['Piezo disk (27 mm)', 'Pasif; kasası yoksa daha kısık, ama vurma sensörü olarak da kullanılabilir.'],
      ['Hoparlör + LM386', 'Ses kalitesi ve ses düzeyi ayarı için; daha fazla parça ve güç.'],
      ['KY-012 aktif buzzer modülü', 'Aynı buzzer, pin başlıklı kartta.'],
    ],
    sim: 'Simülatör aktif buzzerı uçları arasında 200 Ω’luk doğrusal bir direnç olarak çözer; + ucu − ucundan 1,5 V’tan fazla yüksekse buzzer “ötüyor” sayılır ve ses çalınır (ters kutupta ötmez). Pin tone() ile sürülüyorsa o frekans, değilse ≈ 2,3 kHz çalınır. İç osilatör ile tone() karışımının bozuk sesi, ses düzeyinin gerilimle değişimi, bobin sıçraması ve aşırı gerilim hasarı modellenmez.',
  },

  sevenseg: {
    overview: [
      '7 segment gösterge, rakamları çizmek için “8” biçiminde dizilmiş yedi çubuk LED (a – g) ve bir ondalık noktadan (dp) oluşur. Her segment bağımsız bir LED’dir; hangi segmentlerin yandığına göre 0 – 9 rakamları ve A, b, C, d, E, F gibi bazı harfler gösterilir. Segmentler saat yönünde a (üst), b (sağ üst), c (sağ alt), d (alt), e (sol alt), f (sol üst) ve ortadaki g olarak adlandırılır.',
      'Bu parça ortak katotludur: sekiz LED’in katotları içeride birleştirilip iki COM bacağına (pin 3 ve 8) çıkarılmıştır. COM GND’ye bağlanır, bir segmenti yakmak için o segmentin anoduna seri dirençle HIGH verilir. Ortak anotlu türlerde mantık terstir (COM’a +V, segment LOW’a çekilir); iki tip dışarıdan aynı görünür, parça numarasının sonundaki harf (ör. 5161AS = katot, 5161BS = anot) farkı belirtir.',
      'Tek haneyi doğrudan sürmek 8 pin ister. Birden çok hane için segmentleri ortak sürüp haneleri sırayla yakan çoklama (multiplex) ya da 74HC595 kaydırma yazmacı, CD4511 BCD kod çözücü, MAX7219 ve TM1637 gibi hazır sürücüler kullanılır. Simülatörde segment rengi kırmızı, yeşil, mavi ya da beyaz seçilebilir; mavi ve beyazın ileri gerilimi ≈ 3 V olduğundan 3,3 V kartlarda direnç değeri yeniden hesaplanmalıdır.',
    ],
    absmax: [
      ['Segment başına sürekli ileri akım', '≈ 25 – 30 mA (kırmızı)'],
      ['Tepe ileri akım', '≈ 100 – 150 mA (1/10 görev, 0,1 ms darbe)'],
      ['Ters gerilim', '5 V'],
      ['Segment başına güç', '≈ 75 mW'],
      ['Çalışma sıcaklığı', '−40 … +85 °C'],
    ],
    elec: [
      ['İleri gerilim (kırmızı)', 'IF = 20 mA', '—', '2,0', '2,5', 'V'],
      ['İleri gerilim (yeşil)', 'IF = 20 mA', '—', '2,2', '2,5', 'V'],
      ['İleri gerilim (mavi / beyaz)', 'IF = 20 mA', '—', '3,0 – 3,2', '3,6', 'V'],
      ['Ters akım', 'VR = 5 V', '—', '—', '10', 'µA'],
      ['Önerilen segment akımı', 'sürekli', '5', '10', '20', 'mA'],
      ['Tepe dalga boyu (kırmızı)', 'IF = 20 mA', '—', '≈ 625 – 640', '—', 'nm'],
    ],
    package: [
      ['Hane yüksekliği', '0,56" (14,2 mm), yaygın tip 5161AS'],
      ['Gövde', '≈ 12,5 × 19 × 8 mm, 10 bacak'],
      ['Bacak düzeni', 'Üst: g · f · COM · a · b — Alt: e · d · COM · c · dp (iki sıra arası 15,24 mm)'],
    ],
    formulas: [
      { name: 'Segment direnci', expr: 'R = (Vbesleme − Vf) / Isegment', note: 'Her segmente ayrı direnç; COM ucuna tek direnç koyma (parlaklık yanan segment sayısına göre değişir).' },
      { name: 'COM ucundan geçen akım', expr: 'ICOM = n · Isegment', note: '“8.” gösterilirken 8 segment birden yanar.' },
      { name: 'Çoklamada ortalama akım', expr: 'Iort = Itepe / N', note: 'N hane sırayla yakılırsa her segment zamanın 1/N’inde yanar.' },
    ],
    example: {
      title: 'Arduino ile tek hane: direnç ve toplam akım',
      given: ['Besleme (pin HIGH) 5 V, kırmızı segment Vf ≈ 1,9 V', 'Hedef segment akımı ≈ 10 mA', 'COM doğrudan GND’ye'],
      steps: [
        'R = (5 − 1,9) / 10 mA = 310 Ω → standart 330 Ω.',
        'Gerçek akım: (5 − 1,9) / 330 ≈ 9,4 mA (segment parlak, pin sınırının çok altında).',
        '“8.” gösterilirken toplam: 8 · 9,4 ≈ 75 mA; bu akım COM’dan GND’ye akar, pinlere değil — sorun yok.',
        'COM bir Arduino pinine bağlansaydı (çoklama için) 75 mA o pinin 40 mA mutlak sınırını aşardı: COM’u bir NPN transistörle GND’ye anahtarla.',
      ],
      result: '330 Ω ile segment ≈ 9,4 mA; tüm hane ≈ 75 mA çeker, COM doğrudan GND’ye bağlıyken güvenlidir.',
    },
    code: {
      lang: 'cpp',
      title: '0 – 9 sayacı (a–g, dp → pin 2–9, her birine 330 Ω; COM → GND)',
      src: `// Bit sırası: dp g f e d c b a  (1 = segment yanar, ortak katot)
const byte RAKAM[10] = {
  0b00111111, 0b00000110, 0b01011011, 0b01001111, 0b01100110,
  0b01101101, 0b01111101, 0b00000111, 0b01111111, 0b01101111
};

void setup() {
  for (int p = 2; p <= 9; p++) pinMode(p, OUTPUT);
}

void goster(int n) {
  for (int s = 0; s < 8; s++) {
    digitalWrite(2 + s, bitRead(RAKAM[n], s));   // pin 2 = a … pin 8 = g, pin 9 = dp
  }
}

void loop() {
  for (int n = 0; n < 10; n++) {
    goster(n);
    delay(1000);
  }
}`,
    },
    test: [
      'Multimetreyi diyot kademesine al; siyah probu COM’a (pin 3 ya da 8), kırmızı probu sırayla her segment bacağına değdir.',
      'Her segment sönük de olsa yanmalı ve ekranda ≈ 1,6 – 2,0 V (kırmızı) okunmalı.',
      'Hiçbir segment yanmıyorsa probları ters çevir: yanıyorsa gösterge ortak anotludur.',
      '5 V’tan 330 Ω üzerinden her segmenti tek tek yak; parlaklıklar eşit olmalı.',
    ],
    trouble: [
      ['Hiçbir segment yanmıyor', 'Ortak anotlu gösterge ortak katot gibi bağlanmış (ya da tersi). COM’u +5 V’a bağlayıp segmentleri LOW’a çekerek dene.'],
      ['Rakamlar bozuk görünüyor (yanlış segmentler)', 'Segment–pin eşleşmesi yanlış. Bacak düzenini (üst: g f COM a b, alt: e d COM c dp) ve koddaki bit sırasını kontrol et.'],
      ['“1” parlak, “8” sönük', 'COM ucuna tek direnç konmuş; akım yanan segmentler arasında paylaşılıyor. Her segmente ayrı direnç koy.'],
      ['Bir segment hiç yanmıyor', 'O segmentin LED’i kopmuş ya da bacağı breadboard’a oturmamış. Diyot testiyle segmenti tek başına sına.'],
    ],
    equiv: [
      ['5161BS (ortak anot)', 'Aynı görünüm, ters mantık: COM +V’a, segment LOW’da yanar.'],
      ['4 haneli gösterge (5641AS)', 'Çoklamalı dört hane; 12 bacak ile 4 rakam.'],
      ['TM1637 modülü', '4 hane + sürücü; yalnız 2 pin (CLK, DIO), TM1637Display kütüphanesi.'],
      ['MAX7219 modülü', '8 haneye kadar SPI ile; LedControl kütüphanesi, segment başına sabit akım.'],
    ],
    sim: 'Simülatör her segmenti, seçilen renge göre ileri gerilimi ayarlanmış (kırmızı ≈ 1,9 V, yeşil ≈ 2,2 V, mavi ≈ 3,0 V, beyaz ≈ 3,1 V; 20 mA’de) bir diyot olarak çözer; iki COM bacağı içeriden birbirine bağlıdır. Segment parlaklığı akımla orantılı gösterilir (10 mA’de tam parlak). Aşırı akımda yanma, ters gerilim kırılması ve görüş açısı modellenmez; seri direnç unutulursa simülatör uyarmaz, akımı ölçerek kontrol et.',
  },

  speaker: {
    overview: [
      'Dinamik hoparlör, kalıcı bir mıknatısın hava aralığına yerleştirilmiş bir ses bobininden ve bu bobine bağlı kâğıt/plastik bir koniden (diyafram) oluşur. Bobinden geçen akım yön değiştirdikçe bobin mıknatıs alanında ileri geri itilir, koni havayı titreştirerek ses üretir. Sesin frekansı akımın frekansına, ses şiddeti akımın genliğine bağlıdır.',
      'Bu parça 8 Ω empedanslı, 0,5 W anma güçlü küçük bir hoparlördür (≈ 40 – 57 mm). 8 Ω değeri bir AC empedanstır; bobinin DC direnci biraz daha düşüktür (≈ 6 – 7 Ω). Bu kadar küçük bir direnç bir mikrodenetleyici pinine doğrudan bağlanırsa pin 5 V / 8 Ω ≈ 625 mA vermeye zorlanır; bu hem pini hem hoparlörü bozar. Doğru bağlantı, seri direnç + transistör ya da LM386 / PAM8403 gibi bir ses yükselteciyle yapılır.',
      'Hoparlörler DC’den hoşlanmaz: bobinden sürekli DC akarsa koni bir yöne itilip kalır, ses vermez ve bobin ısınır. Bu yüzden yükselteç çıkışı ile hoparlör arasına kuplaj kondansatörü konur ya da sürücü yalnızca kare dalga darbeleri verir. Küçük hoparlörler 300 Hz’in altındaki bas sesleri zayıf üretir; rezonans frekansının (≈ 300 – 600 Hz) altında verim hızla düşer.',
    ],
    absmax: [
      ['Anma gücü (sürekli)', '0,5 W'],
      ['Kısa süreli tepe güç', '≈ 1 W'],
      ['Simülatörde yanma sınırı', '2 W (bobin yanar)'],
      ['Bobin sıcaklığı', '≈ 100 – 150 °C’de yapıştırıcı ve vernik bozulur'],
    ],
    elec: [
      ['Anma empedansı', '1 kHz', '6,8', '8', '9,2', 'Ω'],
      ['Bobin DC direnci', '20 °C (≈)', '—', '≈ 6 – 7', '—', 'Ω'],
      ['Rezonans frekansı fs', 'serbest havada (≈)', '≈ 300', '—', '≈ 600', 'Hz'],
      ['Kullanışlı frekans aralığı', '(≈)', '≈ 300', '—', '≈ 10 000', 'Hz'],
      ['Hassasiyet', '1 W, 1 m (≈)', '—', '≈ 85 – 88', '—', 'dB'],
    ],
    package: [
      ['Çap', '≈ 40 – 57 mm (yaygın 50 mm), derinlik ≈ 15 – 20 mm'],
      ['Uçlar', 'Lehim tırnakları veya kablolar; + işaretli uç (kırmızı) faz uyumu içindir'],
      ['Montaj', 'Kutuya ya da bölmeye takılınca bas yanıtı belirgin iyileşir'],
    ],
    formulas: [
      { name: 'Güç', expr: 'P = Vrms² / Z = Irms² · Z', note: 'Kare dalgada %50 görev oranıyla ortalama güç, açık durumdaki gücün yarısıdır.' },
      { name: 'Seri dirençle akım', expr: 'I = (V − Vce,doyum) / (Z + Rseri)', note: 'Transistörle sürerken akımı ve gücü sınırlamak için.' },
      { name: 'Ses basıncı', expr: 'SPL ≈ Hassasiyet + 10·log10(P / 1 W) − 20·log10(d / 1 m)', note: 'Güç 10 kat artınca ses 10 dB yükselir.' },
      { name: 'Kuplaj kondansatörü alt kesimi', expr: 'fc = 1 / (2π · Z · C)', note: '8 Ω ve 220 µF → ≈ 90 Hz.' },
    ],
    example: {
      title: 'Arduino tone() ile NPN transistör üzerinden hoparlör sürmek',
      given: ['Besleme 5 V, hoparlör 8 Ω, seri direnç 10 Ω', 'NPN (2N2222) doyumda Vce ≈ 0,2 V, VBE ≈ 0,8 V', 'tone() kare dalgası: %50 görev oranı'],
      steps: [
        'Transistör iletimdeyken akım: (5 − 0,2) / (8 + 10) ≈ 0,267 A.',
        'Hoparlör gücü iletimdeyken 0,267² · 8 ≈ 0,57 W; %50 görevle ortalama ≈ 0,28 W (0,5 W sınırının altında). 10 Ω direnç ortalama ≈ 0,36 W harcar → 1/2 W direnç seç.',
        'Taban akımı (βzorlanmış = 20): 0,267 / 20 ≈ 13,3 mA → Rb = (5 − 0,8) / 13,3 mA ≈ 315 Ω → 330 Ω.',
        'Hoparlöre ters paralel 1N4148 diyot koy; bobin endüktansının kapanış sıçramasını transistörden uzak tutar.',
      ],
      result: '10 Ω seri direnç + 330 Ω taban direnciyle hoparlör ortalama ≈ 0,28 W alır; pin akımı ≈ 13 mA.',
    },
    code: {
      lang: 'cpp',
      title: 'Basit melodi (pin 8 → 330 Ω → NPN tabanı; hoparlör + 10 Ω kollektörde)',
      src: `const int SES = 8;
// Do4 Re4 Mi4 Fa4 Sol4 La4 Si4 Do5 (Hz)
const int NOTA[8] = {262, 294, 330, 349, 392, 440, 494, 523};

void setup() {
  pinMode(SES, OUTPUT);
}

void loop() {
  for (int i = 0; i < 8; i++) {
    tone(SES, NOTA[i], 250);   // 250 ms nota
    delay(300);                // notalar arası kısa sessizlik
  }
  noTone(SES);
  delay(1500);
}`,
    },
    test: [
      'Multimetreyi Ω kademesine al ve hoparlör uçlarını ölç: 8 Ω’luk bir hoparlörde ≈ 6 – 7 Ω okunmalı.',
      'Ölçüm sırasında hafif bir “çıt” sesi duyulur ve koni oynar; bu bobinin sağlam olduğunu gösterir.',
      'OL (sonsuz) okunursa bobin teli kopmuştur; 0 Ω’a yakınsa sarım kısa devredir.',
      '1,5 V’luk bir pili uçlara kısa süre değdir: koni öne ya da arkaya itilmeli, çıt sesi gelmeli (+ işaretli uç pilin + kutbundayken koni öne çıkar).',
    ],
    trouble: [
      ['Arduino pinine bağlanınca pin bozuldu', 'Hoparlör ≈ 8 Ω: pin 600 mA’e zorlanır. Daima seri direnç + transistör ya da ses yükselteci kullan.'],
      ['Ses çok kısık ve tiz', 'Pinden 1 kΩ seri dirençle sürülüyor (akım birkaç mA). Transistör sürücüye geç; bas için hoparlörü kutuya yerleştir.'],
      ['Hoparlör ısınıyor, ses yok', 'Bobinden sürekli DC akıyor (ör. tone() bitince pin HIGH’ta kalmış ya da yükselteç çıkışı kondansatörsüz). Kuplaj kondansatörü ekle.'],
      ['Ses cızırtılı ve bozuk', 'Koni yırtık ya da aşırı güç verilmiş; sürücü kırpma yapıyor. Hoparlörü kontrol et, genliği düşür.'],
    ],
    equiv: [
      ['Piezo disk / pasif buzzer', 'Pinden doğrudan sürülebilir (yüksek empedans), ama yalnız tiz sesler ve düşük kalite.'],
      ['4 Ω hoparlör', 'Aynı gerilimde iki kat güç; yükselteç 4 Ω yükü desteklemeli.'],
      ['32 Ω kulaklık hoparlörü', 'Düşük güçlü, pinden 100 Ω seri dirençle sürülebilir.'],
      ['Hoparlör + PAM8403 modülü', '3 W D sınıfı yükselteçli hazır çözüm; 5 V USB ile.'],
    ],
    sim: 'Simülatör hoparlörü uçları arasında 8 Ω’luk doğrusal bir direnç olarak çözer ve gerilimin mutlak değeri 0,2 V’u aşınca “ses çıkıyor” sayar; pin tone() ile sürülüyorsa o frekans, değilse 440 Hz çalınır (DC de ses olarak kabul edilir). Harcanan güç 0,5 W’ı aşınca uyarı verir, 2 W’ı aşınca bobin yanar ve parça açık devre olur. Bobin endüktansı, rezonans, frekans yanıtı ve DC altında koninin takılı kalması modellenmez.',
  },

  bargraph: {
    overview: [
      'LED bar (çubuk gösterge), tek bir DIP kılıfa yan yana dizilmiş 10 bağımsız dikdörtgen LED’dir. Her LED’in hem anodu hem katodu ayrı bacağa çıkarılmıştır (20 bacak): alt sıradaki bacaklar anot, karşılarındaki üst sıra bacaklar katottur. Ortak uç olmadığı için LED’ler istenen biçimde ortak anot, ortak katot ya da matris olarak bağlanabilir.',
      'En yaygın kullanımı seviye göstergesidir: pil doluluğu, ses şiddeti (VU metre), sıcaklık, potansiyometre konumu ya da sensör değeri ölçülüp yanan LED sayısıyla gösterilir. Yürüyen ışık, Knight Rider efekti ve ilerleme çubuğu da tipik uygulamalardır. Mikrodenetleyiciyle sürmek için 10 pin gerekir; pin tasarrufu için iki adet 74HC595 kaydırma yazmacı ya da analog girişi doğrudan çubuğa çeviren LM3914 (doğrusal) / LM3915 (logaritmik) sürücüler kullanılır.',
      'Her LED ayrı bir LED gibi değerlendirilir: her birine seri direnç gerekir (ya da 10’lu direnç dizisi). Simülatörde LED rengi seçilebilir (kırmızı, turuncu, sarı, yeşil, mavi, beyaz); ileri gerilim renge göre değişir, mavi ve beyazda ≈ 3 V’tur. Bir LED’den 40 mA’den fazla akım geçerse simülatörde çubuk yanar.',
    ],
    absmax: [
      ['LED başına sürekli ileri akım', '≈ 25 – 30 mA'],
      ['Tepe ileri akım', '≈ 100 – 150 mA (1/10 görev, 0,1 ms)'],
      ['Ters gerilim', '5 V'],
      ['LED başına güç', '≈ 75 mW'],
      ['Simülatörde yanma sınırı', '40 mA (herhangi bir LED)'],
    ],
    elec: [
      ['İleri gerilim (kırmızı)', 'IF = 20 mA', '—', '2,0', '2,5', 'V'],
      ['İleri gerilim (yeşil / sarı)', 'IF = 20 mA', '—', '2,1 – 2,2', '2,5', 'V'],
      ['İleri gerilim (mavi / beyaz)', 'IF = 20 mA', '—', '3,0 – 3,2', '3,6', 'V'],
      ['Ters akım', 'VR = 5 V', '—', '—', '10', 'µA'],
      ['Önerilen LED akımı', 'sürekli', '2', '10', '20', 'mA'],
    ],
    package: [
      ['Kılıf', 'DIP-20, ≈ 25,4 × 10,2 × 8 mm'],
      ['Bacak aralığı', '2,54 mm; sıralar arası 7,62 mm (breadboard ortasına oturur)'],
      ['Bacak düzeni', 'Pin 1 – 10: A1 – A10 (anot), pin 20 – 11: K1 – K10 (katot); her A karşısındaki K ile eşleşir'],
    ],
    formulas: [
      { name: 'Seri direnç', expr: 'R = (Vbesleme − Vf) / ILED', note: 'Her LED’e bir direnç.' },
      { name: 'Toplam akım', expr: 'Itoplam = n · ILED', note: 'Uno’da toplam pin akımı ≈ 200 mA’i, port başına sınırı aşmamalı.' },
      { name: 'Seviye → LED sayısı', expr: 'n = round(10 · (x − xmin) / (xmaks − xmin))', note: 'Arduino’da map(x, xmin, xmaks, 0, 10).' },
    ],
    example: {
      title: 'Yeşil LED bar için direnç ve toplam akım',
      given: ['Besleme (pin HIGH) 5 V', 'Yeşil LED Vf ≈ 2,2 V', 'Hedef ≈ 10 mA / LED, 10 LED birden yanabilir'],
      steps: [
        'R = (5 − 2,2) / 10 mA = 280 Ω → standart 270 Ω.',
        'Gerçek akım: (5 − 2,2) / 270 ≈ 10,4 mA.',
        'Tüm LED’ler yanarken: 10 · 10,4 ≈ 104 mA; Uno’nun toplam ≈ 200 mA sınırının altında, pin başına 20 mA’in altında.',
        'Daha düşük tüketim için 1 kΩ kullan: (5 − 2,2) / 1 kΩ ≈ 2,8 mA / LED; bar göstergede çoğu zaman yeterince parlaktır.',
      ],
      result: '270 Ω ile LED başına ≈ 10,4 mA, tam dolu çubukta ≈ 104 mA.',
    },
    code: {
      lang: 'cpp',
      title: 'Potansiyometre seviye göstergesi (A1–A10 → pin 2–11, her biri 270 Ω ile; K → GND)',
      src: `const int POT = A0;

void setup() {
  for (int p = 2; p <= 11; p++) pinMode(p, OUTPUT);
}

void loop() {
  int deger = analogRead(POT);              // 0 … 1023
  int n = map(deger, 0, 1023, 0, 10);       // yanacak LED sayısı
  for (int i = 0; i < 10; i++) {
    digitalWrite(2 + i, i < n ? HIGH : LOW);
  }
  delay(30);
}`,
    },
    test: [
      'Multimetreyi diyot kademesine al; kırmızı probu A1’e (pin 1), siyah probu K1’e (pin 20) değdir: 1. LED sönük yanmalı, ≈ 1,7 – 2,0 V okunmalı.',
      'Aynı ölçümü 10 LED için tekrarla (A_n ↔ K_n karşılıklı bacaklar).',
      'Ters yönde (siyah anot, kırmızı katot) LED yanmamalı, OL okunmalı.',
      '5 V’tan 1 kΩ dirençle tüm LED’leri sırayla yak; parlaklıklar eşit olmalı.',
    ],
    trouble: [
      ['Hiçbir LED yanmıyor', 'Çubuk ters takılmış (anot sırası üstte kalmış). Gövdedeki çentiği ya da pahlı köşeyi pin 1 tarafına çevir.'],
      ['Bazı LED’ler diğerlerinden parlak', 'Farklı değerli dirençler ya da ortak tek direnç kullanılmış. Her LED’e eşit değerli ayrı direnç koy.'],
      ['Bir LED yandı', 'Dirençsiz bağlanmış (Arduino pininden doğrudan). Simülatörde 40 mA’i aşınca çubuk yanar; “Yenisiyle değiştir” ile yenile ve direnç ekle.'],
      ['Seviye değişirken uç LED titriyor', 'Analog okuma iki seviye sınırında gidip geliyor. Okumaları ortalama ya da küçük bir histerezis ekle.'],
    ],
    equiv: [
      ['10 adet 3 mm LED', 'Aynı işlev, daha fazla yer kaplar ve hizalama zordur.'],
      ['LM3914 + LED bar', 'Mikrodenetleyicisiz analog seviye göstergesi; sabit akımlı çıkışlar, direnç gerekmez.'],
      ['WS2812 LED şerit (10 LED)', 'Tek pinle renkli çubuk; Adafruit_NeoPixel kütüphanesi.'],
      ['74HC595 × 2', 'Bar göstergeyi 3 pinle sürmek için kaydırma yazmacı.'],
    ],
    sim: 'Simülatör 10 LED’in her birini, seçilen renge göre ileri gerilimi ayarlanmış (20 mA’de kırmızı ≈ 1,9 V … beyaz ≈ 3,1 V) bağımsız bir diyot olarak çözer; A_n ile K_n arasındaki akım o LED’in parlaklığını belirler (20 mA’de tam parlak). Herhangi bir LED’in akımı 40 mA’i aşarsa çubuk yanar ve bir olay mesajı yazılır; “Yenisiyle değiştir” ile onarılır. Ters gerilim kırılması, sıcaklık ve görüş açısı modellenmez.',
  },

  vibmotor: {
    overview: [
      'Titreşim motoru, cep telefonları, akıllı saatler ve oyun kollarındaki dokunsal geri bildirimi sağlayan küçük bir DC motordur. Bu parça “para tipi” (coin, ERM — eksantrik dönen kütle) yapıdadır: Ø10 mm’lik yassı gövdenin içinde, fırçalı küçük bir motorun miline bağlı dengesiz bir ağırlık döner. Ağırlığın merkezkaç kuvveti gövdeyi dönme frekansında (≈ 12 000 dev/dk → ≈ 200 Hz) sarsar; titreşimin hem frekansı hem şiddeti gerilimle artar.',
      'Elektriksel olarak küçük bir DC motordur: anma gerilimi ≈ 3 V, çalışma akımı ≈ 70 – 85 mA, kalkış anında ise ≈ 100 mA’in üstünde akım çeker. Kalkış için ≈ 2,3 V civarında bir eşik vardır; bunun altında ağırlık kalkamaz. Fırçalı motor olduğu için kutuplar ters çevrilince ters yönde döner, ancak titreşim yönü fark etmez.',
      'Mikrodenetleyici pininden doğrudan sürülmemelidir: akım pin sınırına yakındır, motorun fırça gürültüsü ve kapanış gerilim sıçraması pini zorlar. Doğru bağlantı NPN transistör (ya da küçük MOSFET), motor uçlarına ters paralel diyot ve gerekirse 3 V’u aşmamak için seri dirençtir. PWM ile titreşim şiddeti ayarlanabilir; kısa darbe dizileriyle “bip-bip” benzeri dokunsal desenler üretilir.',
    ],
    absmax: [
      ['En yüksek gerilim', '≈ 3,6 V (3 V’luk tip)'],
      ['Kalkış (kilitli) akımı', '≈ 100 – 120 mA'],
      ['Sürekli çalışma', 'Uzun süreli çalıştırmada ısınır; kısa darbeler önerilir'],
      ['Çalışma sıcaklığı', '≈ −20 … +60 °C'],
    ],
    elec: [
      ['Anma gerilimi', '—', '2,5', '3', '3,5', 'V'],
      ['Çalışma akımı', '3 V', '—', '≈ 75', '≈ 85', 'mA'],
      ['Kalkış gerilimi', '—', '—', '≈ 2,3', '—', 'V'],
      ['Hız', '3 V', '—', '≈ 12 000', '—', 'dev/dk'],
      ['Titreşim frekansı', '3 V', '—', '≈ 200', '—', 'Hz'],
    ],
    package: [
      ['Gövde', 'Ø10 × 2,7 mm (yaygın 1027 tipi), yapışkanlı alt yüz'],
      ['Uçlar', 'İnce kırmızı (+) ve mavi/siyah (−) kablo, ≈ 3 – 5 cm'],
      ['Ağırlık', '≈ 1 g'],
    ],
    formulas: [
      { name: 'Seri direnç (5 V’tan 3 V’a)', expr: 'Rs = (Vbesleme − Vce − Vmotor) / Imotor', note: 'Transistör doyum gerilimi Vce ≈ 0,2 V.' },
      { name: 'Titreşim frekansı', expr: 'f = n / 60', note: 'n: dev/dk; 12 000 dev/dk → 200 Hz.' },
      { name: 'Merkezkaç kuvveti', expr: 'F = m · r · ω²', note: 'Hız iki katına çıkınca kuvvet dört katına çıkar.' },
      { name: 'PWM ile ortalama gerilim', expr: 'Vort = D · V', note: 'D küçükken motor kalkamayabilir (≈ 2,3 V eşik).' },
    ],
    example: {
      title: 'Arduino 5 V ile NPN üzerinden 3 V titreşim motoru',
      given: ['Besleme 5 V, motor ≈ 3 V / 75 mA (eşdeğer ≈ 40 Ω)', 'NPN (2N2222 / BC337) doyumda Vce ≈ 0,2 V', 'Seri direnç Rs = 22 Ω'],
      steps: [
        'Akım: I = (5 − 0,2) / (40 + 22) ≈ 77 mA.',
        'Motor gerilimi: 40 Ω · 77 mA ≈ 3,1 V (anma değerine uygun).',
        'Taban akımı (βzorlanmış = 20): 77 / 20 ≈ 3,9 mA → Rb = (5 − 0,75) / 3,9 mA ≈ 1,1 kΩ → 1 kΩ.',
        'Motor uçlarına ters paralel 1N4148 diyot, uçlar arasına 100 nF koy.',
      ],
      result: '22 Ω seri direnç + 1 kΩ taban direnciyle motor ≈ 3,1 V / 77 mA alır; pin yalnızca ≈ 4 mA verir.',
    },
    code: {
      lang: 'cpp',
      title: 'Dokunsal desen (pin 6 → 1 kΩ → NPN tabanı)',
      src: `const int TITRESIM = 6;

void setup() {
  pinMode(TITRESIM, OUTPUT);
}

void darbe(int guc, int sure) {
  analogWrite(TITRESIM, guc);   // 0 … 255: titreşim şiddeti
  delay(sure);
  analogWrite(TITRESIM, 0);
  delay(sure);
}

void loop() {
  darbe(255, 150);   // güçlü kısa
  darbe(255, 150);
  darbe(160, 400);   // daha zayıf uzun
  delay(2000);
}`,
    },
    test: [
      'Multimetreyle uçlar arası direnci ölç: birkaç on Ω (≈ 20 – 40 Ω) okunmalı; OL ise sargı ya da kablo kopuk.',
      'İki AA pil (≈ 3 V) bağla: motor hemen titreşmeli, el ile hissedilmeli.',
      'Akımı ölç: 3 V’ta ≈ 60 – 90 mA.',
      'Gerilimi 2 V’a düşür: motor durmalı ya da zor kalkmalı (kalkış eşiği).',
    ],
    trouble: [
      ['Motor titremiyor, sadece hafif vızıltı', 'Gerilim kalkış eşiğinin altında ya da PWM görev oranı çok düşük. Kısa bir tam güç darbesiyle başlat.'],
      ['Arduino resetleniyor ya da seri port bozuluyor', 'Motor doğrudan pine bağlı ya da diyot yok. Transistör + diyot + 100 nF kullan.'],
      ['Motor ısınıyor, titreşim zayıfladı', 'Gerilim 3,5 V’un üstünde ya da çok uzun süre çalıştırılıyor. Seri direnç ekle, darbe süresini kısalt.'],
      ['Titreşim cihazda hissedilmiyor', 'Motor yumuşak bir yüzeye yapışık; sert gövde parçasına sıkıca sabitle.'],
    ],
    equiv: [
      ['LRA (doğrusal rezonans) aktüatör', 'Daha hızlı tepki ve keskin titreşim; AC sürücü (DRV2605) gerekir.'],
      ['Silindirik ERM motor (Ø4 – 7 mm)', 'Daha güçlü titreşim, mil üstünde açık ağırlık.'],
      ['Titreşim motoru modülü', 'Transistör ve diyot kartta; doğrudan pine bağlanır.'],
      ['Buzzer', 'Sesli uyarı; titreşim istenmediğinde.'],
    ],
    sim: 'Simülatör titreşim motorunu uçları arasında 40 Ω’luk doğrusal bir direnç olarak çözer (3 V’ta ≈ 75 mA). Kalkış eşiği, hızın gerilimle değişimi, kalkış akımı, endüktans ve kapanış sıçraması modellenmez; aşırı gerilim ya da aşırı ısınma için uyarı yoktur. Kutup fark etmez.',
  },

  fan: {
    overview: [
      'Bu parça 12 V’luk fırçasız DC (BLDC) soğutma fanıdır. Bilgisayar fanlarında olduğu gibi göbekte sabit bobinler (stator), kanatlı pervanenin içinde ise halka biçiminde kalıcı bir mıknatıs (rotor) bulunur. Fanın içindeki küçük sürücü devre, bir Hall sensörüyle rotorun konumunu algılar ve bobinleri sırayla enerjilendirerek pervaneyi döndürür. Fırça olmadığı için ömrü uzundur (≈ 30 000 – 50 000 saat) ve elektriksel gürültüsü azdır.',
      'İki kablolu tipte kırmızı uç +12 V, siyah uç GND’dir. Fan, içindeki sürücü çalışabildiği sürece döner: ≈ 4 – 7 V’un altında kalkamaz, üstünde ise hız gerilimle yaklaşık doğrusal artar. Üç kablolu tiplerde sarı kablo devir bilgisi (takometre, tur başına 2 darbe, açık kollektör) verir; dört kablolu tiplerde ek bir PWM giriş ucu bulunur (25 kHz).',
      'Hava debisi, basınç ve gürültü hızla birlikte “fan yasalarına” göre değişir: debi hızla, basınç hızın karesiyle, harcanan aerodinamik güç hızın küpüyle orantılıdır. Bu yüzden fanı biraz yavaşlatmak gürültüyü belirgin biçimde azaltır. İki kablolu fanın hızı, gerilimi düşürerek ya da MOSFET ile düşük frekanslı PWM vererek ayarlanır; Arduino pininden doğrudan beslenemez.',
    ],
    absmax: [
      ['Besleme gerilimi', '≈ 13,8 V (12 V’luk fanlarda tipik üst sınır)'],
      ['Ters kutup', 'Çoğu fanda koruma diyotu vardır, fan dönmez; korumasız tiplerde sürücü bozulur'],
      ['Çalışma sıcaklığı', '≈ −10 … +70 °C'],
      ['Takometre ucu (3 kablolu)', 'Açık kollektör; pull-up gerilimi ≤ 12 V'],
    ],
    elec: [
      ['Anma gerilimi', '—', '≈ 7', '12', '≈ 13,8', 'V'],
      ['Kalkış gerilimi', '(≈)', '—', '≈ 4 – 7', '—', 'V'],
      ['Akım', '12 V (40 – 80 mm fan)', '—', '≈ 0,1 – 0,2', '—', 'A'],
      ['Hız', '12 V, 80 mm (≈)', '—', '≈ 2000 – 3000', '—', 'dev/dk'],
      ['Hava debisi', '12 V, 80 mm (≈)', '—', '≈ 30 – 40', '—', 'CFM'],
      ['Takometre', '3 kablolu tip', '—', '2', '—', 'darbe/tur'],
    ],
    package: [
      ['Yaygın boyutlar', '40 × 40 × 10 mm, 60 × 60 × 25 mm, 80 × 80 × 25 mm'],
      ['Montaj delikleri', '40 mm fanda 32 mm, 80 mm fanda 71,5 mm aralık'],
      ['Kablolar', 'Kırmızı +12 V, siyah GND (sarı: takometre, mavi: PWM)'],
    ],
    formulas: [
      { name: 'Fan yasası — debi', expr: 'Q2 / Q1 = n2 / n1', note: 'Hava debisi hızla doğru orantılı.' },
      { name: 'Fan yasası — basınç', expr: 'p2 / p1 = (n2 / n1)²', note: 'Statik basınç hızın karesiyle.' },
      { name: 'Fan yasası — güç', expr: 'P2 / P1 = (n2 / n1)³', note: 'Aerodinamik güç hızın küpüyle.' },
      { name: 'Gürültü değişimi', expr: 'ΔL ≈ 50 · log10(n2 / n1) dB', note: 'Yaklaşık kural; hız %20 azalınca ≈ 5 dB sessizleşir.' },
      { name: 'Takometreden hız', expr: 'n = (f_darbe / 2) · 60 dev/dk', note: 'Tur başına 2 darbe.' },
    ],
    example: {
      title: 'Fanı 12 V yerine 9 V ile çalıştırmak',
      given: ['Fan 12 V, kalkış ≈ 3,5 V; hız, kalkış eşiğinin üstünde gerilimle doğrusal kabul ediliyor', 'Yeni gerilim 9 V'],
      steps: [
        'Hız oranı: (9 − 3,5) / (12 − 3,5) ≈ 0,647 → hız ≈ %65.',
        'Debi ≈ %65, basınç ≈ 0,647² ≈ %42, aerodinamik güç ≈ 0,647³ ≈ %27.',
        'Gürültü: 50 · log10(0,647) ≈ −9,5 dB — belirgin biçimde daha sessiz.',
        'Bir 12 V kaynaktan 9 V elde etmek için 7809 regülatör ya da MOSFET ile PWM kullanılabilir.',
      ],
      result: '9 V’ta fan ≈ %65 hızda döner; debi ≈ %65’e inerken gürültü ≈ 9,5 dB azalır.',
    },
    code: {
      lang: 'cpp',
      title: 'LM35 sıcaklığına göre fan hızı (IRLZ44N, pin 9; fana ters paralel diyot)',
      src: `const int FAN = 9;
const int LM35 = A0;

void setup() {
  pinMode(FAN, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  float sicaklik = analogRead(LM35) * 500.0 / 1023.0;   // 10 mV/°C, 5 V referans
  int pwm = 0;
  if (sicaklik > 25) pwm = map((int)sicaklik, 25, 40, 90, 255);   // 90 altı: fan kalkmaz
  if (pwm > 255) pwm = 255;
  analogWrite(FAN, pwm);
  Serial.print(sicaklik);
  Serial.print(" C  PWM=");
  Serial.println(pwm);
  delay(500);
}`,
    },
    test: [
      'Kırmızı kabloyu +12 V’a, siyahı GND’ye bağla: fan hemen dönmeli.',
      'Akımı ölç: etikette yazan değere (ör. 0,15 A) yakın olmalı.',
      'Gerilimi yavaşça azalt; fanın durduğu gerilimi (≈ 4 – 7 V) not et. Tekrar artırırken kalkış gerilimi biraz daha yüksek olabilir.',
      'Üç kablolu fanda sarı kabloyu 10 kΩ ile 5 V’a çek, osiloskop ya da frekans ölçerle darbeleri gör.',
    ],
    trouble: [
      ['Fan dönmüyor', 'Ters bağlanmış (kırmızı +) ya da gerilim kalkış eşiğinin altında. Pervaneyi elle çevirince kalkıyorsa gerilimi yükselt.'],
      ['PWM ile tıkırtı ve vızıltı', 'İki kablolu fan düşük frekanslı PWM’de iç sürücü beslemesini kaybediyor. Gerilimle kontrol et ya da 4 kablolu PWM fan kullan.'],
      ['Takometre okuması iki katı / yarısı', 'Tur başına 2 darbe olduğu hesaba katılmamış.'],
      ['Arduino pininden besleyince çalışmıyor', 'Pin 40 mA ve 5 V verir; fan 12 V ve ≈ 150 mA ister. MOSFET ve ayrı 12 V kaynak kullan.'],
    ],
    equiv: [
      ['5 V fan (40 mm)', 'USB ya da Arduino 5 V hattından (transistörle) beslenebilir.'],
      ['4 kablolu PWM fan', '25 kHz PWM girişi ve takometre; hız kontrolü sessiz ve geniş aralıklı.'],
      ['Blower (salyangoz) fan', 'Yüksek statik basınç, dar kanallar için.'],
      ['DC motor + pervane', 'Basit ama fırçalı, gürültülü ve kısa ömürlü.'],
    ],
    sim: 'Simülatör fanı doğrusal olmayan bir yük olarak çözer: ≈ 3,5 V’un altında çok az akım çeker, üstünde yaklaşık 80 Ω’luk bir dirençten biraz fazla akım geçirir (12 V’ta ≈ 0,11 A); ters gerilimde 5 kΩ gibi davranır ve dönmez. Gösterilen hız (V − 3,5) / 8,5 oranındadır (12 V’ta %100). Takometre, PWM girişi, fan yasaları, endüktans ve kalkış histerezisi modellenmez; aşırı gerilim uyarısı yoktur.',
  },

  solenoid: {
    overview: [
      'Solenoid, bir bobin ve bobinin içinde serbestçe kayabilen yumuşak demir bir pistondan (plunger) oluşan doğrusal bir eyleyicidir. Bobinden akım geçince oluşan manyetik alan pistonu bobinin içine çeker; akım kesilince bir yay pistonu geri iter. Bu parça 12 V’luk, ≈ 0,4 A çeken kapı kilidi tipindedir: piston ucu eğik bir dil gibidir, enerjilendirilince içeri çekilip kilidi açar.',
      'Çekme kuvveti, pistonun bobine ne kadar girdiğine bağlıdır: hava aralığı büyükken (strok başında) kuvvet küçüktür, piston içeri girdikçe hızla artar. Bu yüzden solenoidi tam strokta ilk anda çekmek için tam akım gerekir, ama piston içerideyken konumu korumak için çok daha az akım yeter. Bunu kullanan “çek ve tut” (hit-and-hold) sürüşünde, ilk ≈ 100 ms tam gerilim, sonra PWM ile düşük akım verilerek ısınma ve tüketim azaltılır.',
      'Bobin büyük bir endüktanstır: akım kesildiği anda manyetik alanda depolanan enerji, sürücü transistörün üzerinde yüzlerce voltluk bir gerilim sıçraması oluşturur. Bobine ters paralel bir diyot (1N4007 ya da hızlı kapanış için zener + diyot) mutlaka konmalıdır. Kilit tipi solenoidler kısa süreli çalışma için tasarlanmıştır; sürekli enerjilendirilirlerse 10 – 20 dakikada çok ısınırlar.',
    ],
    absmax: [
      ['Anma gerilimi', '12 V (≈ %10 tolerans)'],
      ['Görev oranı', 'Kilit tipinde kısa süreli; sürekli çalıştırmada aşırı ısınır (≈ 10 s açık önerilir)'],
      ['Kapanış gerilim sıçraması', 'Diyotsuz yüzlerce volt: sürücü transistörü bozar'],
      ['Çalışma sıcaklığı', '≈ −10 … +50 °C'],
    ],
    elec: [
      ['Anma gerilimi', '—', '—', '12', '—', 'V'],
      ['Akım', '12 V', '—', '≈ 0,4', '—', 'A'],
      ['Bobin direnci', '20 °C', '—', '≈ 30', '—', 'Ω'],
      ['Güç', '12 V', '—', '≈ 4,8', '—', 'W'],
      ['Strok', '—', '—', '≈ 10', '—', 'mm'],
      ['Çekme süresi', '12 V (≈)', '—', '≈ 20 – 50', '—', 'ms'],
    ],
    package: [
      ['Gövde', 'Metal çerçeve + bobin; yaygın kilit tipi ≈ 55 × 40 × 27 mm (≈)'],
      ['Montaj', 'Alt yüzde M3/M4 vida delikleri ya da flanş'],
      ['Uçlar', 'İki kablo (kırmızı / siyah); bobin kutupsuzdur'],
    ],
    formulas: [
      { name: 'Bobin akımı', expr: 'I = V / R', note: '12 V / 30 Ω = 0,4 A (ısınınca direnç artar, akım azalır).' },
      { name: 'Akım yükselme süresi', expr: 'τ = L / R', note: 'Akım ≈ 3τ’da son değerine ulaşır.' },
      { name: 'Depolanan enerji', expr: 'E = ½ · L · I²', note: 'Kapanışta bu enerji diyot ve bobin direncinde harcanır.' },
      { name: 'Tutma (PWM) akımı', expr: 'Itut ≈ D · V / R   ·   Ptut = Itut² · R', note: 'Hızlı PWM’de (> 1 kHz) akım ortalamaya oturur.' },
    ],
    example: {
      title: 'Çek ve tut sürüşüyle ısıyı azaltmak',
      given: ['Solenoid 12 V, 30 Ω, endüktans L ≈ 20 mH (örnek değer)', 'Çekme: 100 ms tam gerilim; tutma: %40 PWM', 'Sürücü: mantık seviyeli MOSFET + 1N4007'],
      steps: [
        'Tam güç: P = 12² / 30 = 4,8 W, I = 0,4 A. Zaman sabiti τ = 20 mH / 30 Ω ≈ 0,67 ms → akım ≈ 2 ms’de oturur.',
        'Tutma akımı: I ≈ 0,4 · 12 / 30 = 0,16 A → P = 0,16² · 30 ≈ 0,77 W.',
        'Tasarruf: 1 − 0,77 / 4,8 ≈ %84 daha az ısı.',
        'Kapanışta depolanan enerji: ½ · 0,02 · 0,4² ≈ 1,6 mJ; diyot bu enerjiyi bobin içinde dolaştırarak harcar.',
      ],
      result: 'Çek ve tut ile sürekli güç 4,8 W’tan ≈ 0,77 W’a iner; kilit uzun süre açık tutulabilir.',
    },
    code: {
      lang: 'cpp',
      title: 'Butonla kilit açma: çek ve tut (MOSFET kapısı pin 9, buton pin 2)',
      src: `const int SOLENOID = 9;
const int BUTON = 2;

void setup() {
  pinMode(SOLENOID, OUTPUT);
  pinMode(BUTON, INPUT_PULLUP);
}

void loop() {
  if (digitalRead(BUTON) == LOW) {
    analogWrite(SOLENOID, 255);   // çek: tam güç
    delay(100);
    analogWrite(SOLENOID, 100);   // tut: ≈ %40 görev oranı
    delay(3000);                  // kilit 3 s açık
    analogWrite(SOLENOID, 0);     // bırak (diyot sıçramayı söndürür)
  }
}`,
    },
    test: [
      'Bobin direncini ölç: ≈ 30 Ω beklenir; OL ise bobin kopuk, birkaç Ω ise sarımlar kısa devre.',
      '12 V kaynağı kısa süre bağla: piston “tak” sesiyle içeri çekilmeli, gerilim kesilince yay geri itmeli.',
      'Akımı ölç: ≈ 0,4 A; birkaç saniye sonra hafifçe düşebilir (bobin ısınıyor).',
      'Gerilimi azaltarak pistonun hâlâ içeride kaldığı en düşük gerilimi bul (tutma gerilimi, genellikle 4 – 6 V).',
    ],
    trouble: [
      ['MOSFET / transistör birkaç çalışmadan sonra bozuldu', 'Serbest geçiş diyotu yok; kapanış sıçraması sürücüyü deldi. Bobine ters paralel 1N4007 koy (katot + uca).'],
      ['Piston çekmiyor, sadece titriyor', 'Gerilim ya da akım yetersiz: kaynak 0,4 A veremiyor ya da sürücü doyuma girmiyor (5 V’ta tam açılmayan IRF520 gibi). Mantık seviyeli MOSFET kullan.'],
      ['Solenoid çok ısınıyor', 'Sürekli tam güçte tutuluyor. Çek ve tut PWM sürüşü kullan ya da açık kalma süresini kısalt.'],
      ['Diyot varken bırakma yavaş', 'Diyot akımı uzun süre dolaştırır. Diyota seri 12 – 24 V zener ekleyerek daha hızlı söndür.'],
    ],
    equiv: [
      ['Röle', 'Aynı elektromıknatıs ilkesi, ama mekanik iş yerine kontak anahtarlar.'],
      ['Servo motor ile kilit', 'Konumu korumak için akım gerekmez; daha yavaş.'],
      ['Mandallı (latching) solenoid', 'Kalıcı mıknatıslı; kısa darbeyle konum değiştirir, tutmak için akım harcamaz.'],
      ['Elektromıknatıslı kapı tutucu', 'Sürekli çalışma için tasarlanmış, düşük güçlü.'],
    ],
    sim: 'Simülatör solenoidi uçları arasında 30 Ω’luk doğrusal bir direnç olarak çözer (12 V’ta 0,4 A). Bobin endüktansı modellenmez: kapanış gerilim sıçraması oluşmaz, bu yüzden diyot unutulduğunda simülatör uyarı vermez. Pistonun hareketi, çekme kuvveti, tutma akımı ve ısınma da modellenmez.',
  },

  trafficmod: {
    overview: [
      'Trafik ışığı modülü, kırmızı, sarı ve yeşil olmak üzere üç adet 5 mm (bazı kartlarda 8 – 10 mm) LED’i ve her birinin seri akım sınırlama direncini küçük bir karta yerleştirir. Dört pinli bir başlığı vardır: R, Y, G uçları LED’lerin anotlarına (direnç üzerinden), GND ucu ise ortak katoda gider. Böylece her uç direnç eklemeden doğrudan bir mikrodenetleyici pinine bağlanabilir.',
      'Bu modül trafik ışığı, yaya geçidi, kavşak ve durum göstergesi (hazır / meşgul / hata) projelerinde yaygındır; zamanlama, durum makinesi (state machine) ve millis() ile bloklamayan programlama öğretiminde klasik bir örnektir. Bir pine HIGH yazınca o renk yanar, LOW yazınca söner.',
      'Kart üstündeki direnç değeri 5 V’a göre seçildiği için 3,3 V’luk kartlarda (ESP32, Pico) LED’ler daha sönük yanar; yeşil LED’in ileri gerilimi daha yüksek olduğundan en çok o etkilenir. Kartın GND ucu mutlaka mikrodenetleyicinin GND’sine bağlanmalıdır: GND bağlantısı olmadan akımın dönüş yolu yoktur ve hiçbir LED yanmaz.',
    ],
    absmax: [
      ['Giriş gerilimi (R, Y, G)', '≈ 5,5 V (kartta 220 Ω ile LED başına ≈ 15 mA)'],
      ['LED başına ileri akım', '≈ 20 – 30 mA'],
      ['Ters gerilim', '5 V (GND’ye göre negatif gerilim verme)'],
      ['Çalışma sıcaklığı', '≈ −20 … +70 °C'],
    ],
    elec: [
      ['Kart üstü seri direnç', '—', '—', '220', '—', 'Ω'],
      ['Kırmızı LED Vf', '≈ 14 mA', '—', '≈ 1,9', '2,5', 'V'],
      ['Sarı LED Vf', '≈ 14 mA', '—', '≈ 2,0', '2,5', 'V'],
      ['Yeşil LED Vf', '≈ 13 mA', '—', '≈ 2,2', '2,6', 'V'],
      ['LED akımı', 'giriş 5 V', '—', '≈ 13 – 14', '—', 'mA'],
      ['LED akımı', 'giriş 3,3 V', '—', '≈ 5 – 7', '—', 'mA'],
    ],
    package: [
      ['Kart', 'Küçük tek yüzlü kart, ≈ 5 – 6 cm uzunluk'],
      ['Bağlantı', '4 pinli 2,54 mm başlık: R · Y · G · GND'],
      ['LED’ler', '3 × 5 mm (kırmızı, sarı, yeşil), dirençler kart üstünde'],
    ],
    formulas: [
      { name: 'LED akımı', expr: 'I = (Vpin − Vf) / 220 Ω', note: 'Kart üstündeki direnç sabit; akım pin gerilimiyle belirlenir.' },
      { name: 'Toplam pin akımı', expr: 'Itoplam = Ikırmızı + Isarı + Iyeşil', note: 'Üçü birden yansa bile ≈ 40 mA.' },
      { name: 'Döngü süresi', expr: 'T = tkırmızı + tkırmızı-sarı + tyeşil + tsarı', note: 'Durum makinesinde her durum bir süre tutulur.' },
    ],
    example: {
      title: '5 V ve 3,3 V kartta LED akımları',
      given: ['Kart üstü direnç 220 Ω', 'Vf ≈ kırmızı 1,9 V, sarı 2,0 V, yeşil 2,2 V (ölçülen akımda)'],
      steps: [
        '5 V: kırmızı (5 − 1,88) / 220 ≈ 14,2 mA; sarı (5 − 2,03) / 220 ≈ 13,5 mA; yeşil (5 − 2,18) / 220 ≈ 12,8 mA.',
        '3,3 V: kırmızı (3,3 − 1,84) / 220 ≈ 6,6 mA; sarı (3,3 − 1,99) / 220 ≈ 6,0 mA; yeşil (3,3 − 2,13) / 220 ≈ 5,3 mA.',
        '3,3 V’ta akımlar yarıdan aza iner; yeşil en sönük olandır.',
        'ESP32’de daha parlak görüntü için kart dirençlerini 100 Ω’a değiştirmek ya da LED’leri 5 V’tan transistörle sürmek gerekir.',
      ],
      result: '5 V’ta ≈ 13 – 14 mA, 3,3 V’ta ≈ 5 – 7 mA; pin sınırları her iki durumda da aşılmaz.',
    },
    code: {
      lang: 'cpp',
      title: 'Trafik ışığı döngüsü (R → pin 10, Y → pin 9, G → pin 8, GND → GND)',
      src: `const int KIRMIZI = 10;
const int SARI = 9;
const int YESIL = 8;

void yak(int k, int s, int y, int sure) {
  digitalWrite(KIRMIZI, k);
  digitalWrite(SARI, s);
  digitalWrite(YESIL, y);
  delay(sure);
}

void setup() {
  pinMode(KIRMIZI, OUTPUT);
  pinMode(SARI, OUTPUT);
  pinMode(YESIL, OUTPUT);
}

void loop() {
  yak(HIGH, LOW, LOW, 5000);    // kırmızı
  yak(HIGH, HIGH, LOW, 1500);   // kırmızı + sarı (hazırlan)
  yak(LOW, LOW, HIGH, 5000);    // yeşil
  yak(LOW, HIGH, LOW, 2000);    // sarı
}`,
    },
    test: [
      'GND ucunu toprağa bağla, R ucuna 5 V ver: kırmızı LED yanmalı. Aynısını Y ve G için tekrarla.',
      'Ampermetreyi R ucuyla 5 V arasına seri koy: ≈ 12 – 15 mA okunmalı.',
      'Multimetrenin diyot kademesinde kırmızı prob R/Y/G’ye, siyah GND’ye: LED sönük yanmalı, okunan değer LED + direnç nedeniyle yüksek ya da OL olabilir; bu normaldir.',
      'Bir LED yanmıyorsa kart üstündeki direnci ve LED’i ayrı ayrı ölç.',
    ],
    trouble: [
      ['Hiçbir LED yanmıyor', 'GND ucu bağlı değil ya da modül ters takılmış (GND ucuna sinyal verilmiş).'],
      ['ESP32 / Pico ile LED’ler çok sönük', '3,3 V’ta akım ≈ 5 – 7 mA’e düşer. Karanlık ortamda yeterlidir; parlaklık için transistörle 5 V’tan sür.'],
      ['Yanlış renk yanıyor', 'Pin tanımları ile kablolar uyuşmuyor; R/Y/G etiketlerini koddaki sabitlerle karşılaştır.'],
      ['Program butonlara geç tepki veriyor', 'delay() döngüyü bloke ediyor. millis() tabanlı durum makinesine geç.'],
    ],
    equiv: [
      ['3 LED + 3 × 220 Ω', 'Aynı devre breadboard’da; renk ve boyut serbest.'],
      ['RGB LED', 'Tek LED’le kırmızı / sarı (R+G) / yeşil; daha az yer, ama renk karışımı ayarı gerekir.'],
      ['WS2812 LED (3’lü)', 'Tek pinle, istenen renkte; kütüphane gerekir (Adafruit_NeoPixel).'],
    ],
    sim: 'Simülatör modülün her kanalını 220 Ω direnç + LED (kırmızı ≈ 1,9 V, sarı ≈ 2,05 V, yeşil ≈ 2,2 V; 20 mA’de) seri devresi olarak çözer; üç LED’in katodu GND ucunda birleşir. Parlaklık akımla orantılıdır (≈ 12 mA’de tam parlak). Aşırı akımda yanma ve ters gerilim kırılması modellenmez (direnç kart üstünde olduğu için normal kullanımda gerekmez).',
  },

  rgbstrip: {
    overview: [
      'Analog RGB LED şerit, esnek bir baskı devre şeridi üzerine dizilmiş 5050 boy (5,0 × 5,0 mm) SMD LED’lerden oluşur. Her 5050 kılıfın içinde kırmızı, yeşil ve mavi üç ayrı LED çipi vardır. Şerit, üç LED ve her renk için bir akım sınırlama direncinden oluşan 5 cm’lik bölümlerin paralel bağlanmasıyla kurulur; bölüm sınırlarındaki bakır pedlerden makasla kesilebilir.',
      'Bu şerit ortak anotludur: +12V ucu tüm LED’lerin anot tarafını besler, R, G ve B uçları ise ilgili renklerin katot tarafıdır. Bir kanal GND’ye çekilince o renk yanar. Her kanal, bir MOSFET (ör. IRLZ44N) ya da NPN Darlington (TIP120) ile toprağa anahtarlanır ve mikrodenetleyicinin PWM çıkışıyla parlaklığı ayarlanır; üç rengin oranları değiştirilerek milyonlarca ara renk elde edilir. Tüm LED’ler aynı anda aynı rengi gösterir; LED başına ayrı renk için adreslenebilir (WS2812) şerit gerekir.',
      'Her bölüm tam beyazda ≈ 60 mA (renk başına ≈ 20 mA) çeker; 60 LED/m’lik bir şerit metre başına ≈ 1,2 A ve ≈ 14,4 W demektir. Bu nedenle besleme kaynağı ve MOSFET’ler şerit uzunluğuna göre seçilir; 5 m’yi aşan şeritlerde gerilim düşümünü önlemek için iki uçtan besleme yapılır. Simülatörde uzunluk 3, 5 ya da 10 bölüm (15, 25, 50 cm) seçilebilir.',
    ],
    absmax: [
      ['Besleme gerilimi', '≈ 12,6 V (12 V’luk şerit); fazlası dirençleri ve LED’leri aşırı ısıtır'],
      ['Bölüm başına akım', '≈ 60 mA (tam beyaz)'],
      ['Ters kutup', 'LED’ler ters gerilimde iletmez; yüksek ters gerilim (> 5 V/LED) çipleri bozabilir'],
      ['Çalışma sıcaklığı', '≈ −20 … +50 °C (bant yapışkanı ısıyla gevşer)'],
    ],
    elec: [
      ['Besleme', '—', '≈ 11', '12', '≈ 12,6', 'V'],
      ['Renk başına akım (bölüm)', '12 V', '—', '≈ 20', '—', 'mA'],
      ['Güç (60 LED/m, tam beyaz)', '12 V', '—', '≈ 14,4', '—', 'W/m'],
      ['LED ileri gerilimi (kırmızı)', '20 mA', '≈ 1,8', '—', '≈ 2,2', 'V'],
      ['LED ileri gerilimi (yeşil / mavi)', '20 mA', '≈ 3,0', '—', '≈ 3,4', 'V'],
      ['Dalga boyu (R / G / B)', '—', '—', '≈ 625 / 525 / 465', '—', 'nm'],
    ],
    package: [
      ['Şerit genişliği', '10 mm (5050, 60 LED/m)'],
      ['Kesme aralığı', '50 mm (3 LED), bakır pedlerin ortasından'],
      ['Bağlantı', '4 pedli: +12V · G · R · B (sıra üreticiye göre değişir, etiketi oku)'],
      ['Arka yüz', '3M yapışkan bant; silikon kılıflı (IP65) sürümleri var'],
    ],
    formulas: [
      { name: 'Şerit akımı', expr: 'I ≈ Nbölüm · (IR + IG + IB)', note: 'Tam beyazda Nbölüm · 60 mA.' },
      { name: 'Şerit gücü', expr: 'P = V · I', note: '1 m (20 bölüm) tam beyaz: 12 V · 1,2 A = 14,4 W.' },
      { name: 'Bölüm direnci', expr: 'R = (12 V − 3 · Vf) / I', note: 'Üç LED seri; kırmızıda Vf küçük olduğu için direnç daha büyük seçilir.' },
      { name: 'PWM ile renk', expr: 'Irenk,ort = D · Irenk', note: 'Her kanalın görev oranı (0 – 255) o rengin parlaklığı.' },
    ],
    example: {
      title: '1 m şerit için güç kaynağı ve MOSFET seçimi',
      given: ['60 LED/m → 20 bölüm', 'Bölüm başına ≈ 20 mA/renk, tam beyaz 60 mA', 'Her renk kanalı bir IRLZ44N ile'],
      steps: [
        'Toplam akım: 20 · 60 mA = 1,2 A; güç: 12 V · 1,2 A = 14,4 W.',
        'Kanal başına akım: 20 · 20 mA = 0,4 A — IRLZ44N için çok küçük, soğutucu gerekmez.',
        '%20 pay ile kaynak: 1,2 · 1,2 = 1,44 A → 12 V / 2 A adaptör.',
        'Kanal kapılarını Arduino PWM pinlerine 220 Ω ile, her kapıyı 10 kΩ ile GND’ye bağla; kaynak GND’si ile Arduino GND’si ortak olmalı.',
      ],
      result: '1 m şerit en fazla ≈ 1,2 A / 14,4 W çeker; 12 V 2 A adaptör ve kanal başına bir mantık seviyeli MOSFET yeterlidir.',
    },
    code: {
      lang: 'cpp',
      title: 'Renk geçişi (R → pin 9, G → pin 10, B → pin 11; her biri MOSFET kapısına)',
      src: `const int R = 9, G = 10, B = 11;

void renk(int r, int g, int b) {
  analogWrite(R, r);   // MOSFET açılınca kanal GND’ye çekilir ve renk yanar
  analogWrite(G, g);
  analogWrite(B, b);
}

void setup() {
  pinMode(R, OUTPUT);
  pinMode(G, OUTPUT);
  pinMode(B, OUTPUT);
}

void loop() {
  for (int i = 0; i < 256; i++) { renk(255 - i, i, 0); delay(8); }   // kırmızı → yeşil
  for (int i = 0; i < 256; i++) { renk(0, 255 - i, i); delay(8); }   // yeşil → mavi
  for (int i = 0; i < 256; i++) { renk(i, 0, 255 - i); delay(8); }   // mavi → kırmızı
}`,
    },
    test: [
      '+12V pedine 12 V, R pedine GND ver: tüm bölümlerde kırmızı LED’ler yanmalı. Aynısını G ve B için tekrarla.',
      'Bir bölüm yanmıyorsa o bölümün lehim pedlerini ve önceki bölümle bağlantısını kontrol et (şerit kıvrılınca çatlayabilir).',
      'Akımı ölç: bölüm başına renk başına ≈ 20 mA.',
      'Pedler arası sıra şeritten şeride değişir (RGB, GRB, BRG); her pedin etiketini oku.',
    ],
    trouble: [
      ['Renkler karışık (kırmızı yerine yeşil yanıyor)', 'Ped sırası beklenenden farklı (ör. +12V · G · R · B). Kodu ya da kabloları gerçek sıraya göre değiştir.'],
      ['Şeridin sonu sönük ve renk kaymış', 'Uzun şeritte bakır yol direnci gerilim düşürüyor. Şeridi iki uçtan besle ya da kalın kablo kullan.'],
      ['Arduino pininden doğrudan bağlanınca yanmıyor', 'Şerit 12 V ister ve kanal akımı pin sınırını aşar. Her kanal için MOSFET kullan.'],
      ['MOSFET ısınıyor', 'Mantık seviyeli olmayan MOSFET (IRF540, IRF520) 5 V kapıda tam açılmıyor. IRLZ44N, IRLB8721 gibi “L” serisini seç.'],
    ],
    equiv: [
      ['WS2812B (NeoPixel) şerit', 'Her LED ayrı renk, tek veri pini, 5 V; Adafruit_NeoPixel kütüphanesi.'],
      ['Tek renkli 12 V şerit (3528 / 5050)', 'Tek kanal, tek MOSFET.'],
      ['RGBW şerit', 'Ek beyaz LED ile daha doğal beyaz; dört kanal.'],
      ['24 V şerit', 'Aynı güçte yarı akım, uzun şeritlerde daha az gerilim düşümü.'],
    ],
    sim: 'Simülatör her renk kanalını, seçilen bölüm sayısı kadar paralel “150 Ω direnç + 3 seri LED” bölümünün eşdeğeri olarak çözer (LED gerilimleri: kırmızı 3 × 1,9 V, yeşil 3 × 2,2 V, mavi 3 × 3,0 V). Üç renk için aynı direnç kullanıldığından 12 V’ta bölüm başına akım kırmızıda ≈ 41 mA, yeşilde ≈ 35 mA, mavide ≈ 20 mA çıkar (gerçek şeritte her renk ≈ 20 mA’e ayarlanır). Parlaklık renk başına bölüm × 20 mA’e göre gösterilir. Bakır yol gerilim düşümü, ısınma ve aşırı akımda yanma modellenmez.',
  },

  sevseg4: {
    overview: [
      '4 haneli 7 segment gösterge, dört adet 7 segment haneyi (ve her birinin ondalık noktasını) tek bir 12 bacaklı kılıfta birleştirir. Bacak sayısını azaltmak için aynı isimli segmentler (dört hanenin tüm “a” segmentleri, tüm “b” segmentleri…) içeride birbirine bağlanmıştır; her hanenin ise kendi ortak katot ucu vardır (D1 – D4). Böylece 32 LED, 8 segment + 4 hane = 12 bacakla sürülür.',
      'Bu yapı yalnızca çoklama (multiplex) ile kullanılabilir: aynı anda yalnızca bir hane etkinleştirilir (o hanenin D ucu LOW’a çekilir), segment uçlarına o hanenin rakamı yazılır, birkaç milisaniye beklenir ve sıradaki haneye geçilir. Dört hane saniyede 50 kereden fazla taranırsa göz kalıcılığı sayesinde hepsi aynı anda yanıyormuş gibi görünür. Her hane zamanın ancak 1/4’ünde yandığı için ortalama parlaklık da 1/4’e iner.',
      'Bir hane ucu, o hanede yanan tüm segmentlerin akımını birden taşır. 220 Ω ile segment başına ≈ 13 mA, “8.” için hane ucundan ≈ 100 mA akar ve bu bir Arduino pininin 40 mA mutlak sınırını aşar. Bu yüzden ya segment dirençleri büyütülür (1 kΩ ile hane başına ≈ 26 mA), ya da hane uçları NPN transistörlerle sürülür. Programla uğraşmak istemeyenler için TM1637 ya da MAX7219 sürücülü hazır modüller vardır. Simülatörde renk kırmızı, yeşil ya da mavi seçilebilir.',
    ],
    absmax: [
      ['Segment başına sürekli akım', '≈ 25 mA'],
      ['Segment tepe akımı', '≈ 100 mA (1/10 görev, 0,1 ms)'],
      ['Ters gerilim', '5 V'],
      ['Segment başına güç', '≈ 70 mW'],
      ['Arduino pini (hane ucu) mutlak sınır', '40 mA — hane akımı bunu aşmamalı'],
    ],
    elec: [
      ['İleri gerilim (kırmızı)', 'IF = 20 mA', '—', '≈ 1,9', '2,5', 'V'],
      ['İleri gerilim (mavi)', 'IF = 20 mA', '—', '≈ 3,0', '3,6', 'V'],
      ['Ters akım', 'VR = 5 V', '—', '—', '10', 'µA'],
      ['Önerilen tarama hızı', 'tüm haneler', '50', '≈ 100 – 250', '—', 'Hz'],
      ['Hane başına yanma süresi', '4 hane', '—', '≈ 2 – 5', '—', 'ms'],
    ],
    package: [
      ['Tip', '0,56" 4 hane, ortak katot (yaygın 5641AS); ortak anodu 5641BS'],
      ['Gövde', '≈ 50,4 × 19 × 8 mm, 12 bacak, 2,54 mm aralık, iki sıra arası 15,24 mm'],
      ['Bacak sırası', 'Alt (1 – 6): e · d · dp · c · g · D4 — Üst (7 – 12): b · D3 · D2 · f · a · D1'],
    ],
    formulas: [
      { name: 'Segment akımı', expr: 'Iseg = (Vpin − Vf) / R', note: 'Her segment hattına bir direnç (8 direnç).' },
      { name: 'Hane ucu akımı', expr: 'Ihane = n · Iseg', note: '“8.” için n = 8.' },
      { name: 'Ortalama segment akımı', expr: 'Iort = Iseg / Nhane', note: '4 hanede parlaklık 1/4’e iner; tepe akımı artırarak telafi edilir.' },
      { name: 'Tarama frekansı', expr: 'f = 1 / (Nhane · thane)', note: 'thane = 4 ms → f ≈ 62 Hz (titreme görünmez).' },
    ],
    example: {
      title: 'Uno ile transistörsüz sürüş için segment direnci',
      given: ['Besleme 5 V, kırmızı Vf ≈ 1,8 V (düşük akımda)', 'Hane uçları doğrudan Arduino pinlerinde (sınır 40 mA, önerilen ≤ 20 – 25 mA)', '4 hane çoklama'],
      steps: [
        '1 kΩ ile: Iseg ≈ (5 − 1,8) / 1000 ≈ 3,2 mA; “8.” için hane ucu 8 · 3,2 ≈ 26 mA (40 mA’in altında).',
        'Ortalama segment akımı 3,2 / 4 ≈ 0,8 mA: iç mekânda okunabilir ama sönük.',
        '470 Ω ile: Iseg ≈ (5 − 1,84) / 470 ≈ 6,7 mA; hane ucu 8 · 6,7 ≈ 54 mA — pin sınırını aşar.',
        'Daha parlak görüntü gerekiyorsa her hane ucunu bir NPN (BC547) ile GND’ye anahtarla; o zaman 220 – 330 Ω kullanılabilir.',
      ],
      result: 'Transistörsüz sürüşte 1 kΩ (hane ucu ≈ 26 mA) güvenli üst sınırdır; daha parlak görüntü için hane transistörleri gerekir.',
    },
    code: {
      lang: 'cpp',
      title: 'Çoklamalı sayaç (a–g, dp → pin 2–9, 1 kΩ ile; D1–D4 → pin 10–13)',
      src: `const int SEG[8] = {2, 3, 4, 5, 6, 7, 8, 9};   // a b c d e f g dp
const int HANE[4] = {10, 11, 12, 13};          // D1 … D4 (LOW = hane açık)
const byte RAKAM[10] = {
  0b00111111, 0b00000110, 0b01011011, 0b01001111, 0b01100110,
  0b01101101, 0b01111101, 0b00000111, 0b01111111, 0b01101111
};

void setup() {
  for (int i = 0; i < 8; i++) pinMode(SEG[i], OUTPUT);
  for (int i = 0; i < 4; i++) { pinMode(HANE[i], OUTPUT); digitalWrite(HANE[i], HIGH); }
}

void hane(int h, int n) {
  for (int i = 0; i < 4; i++) digitalWrite(HANE[i], HIGH);       // önce hepsini kapat (gölge olmasın)
  for (int s = 0; s < 8; s++) digitalWrite(SEG[s], bitRead(RAKAM[n], s));
  digitalWrite(HANE[h], LOW);                                     // yalnız bu hane yanar
  delay(4);
}

void loop() {
  int sayi = (millis() / 100) % 10000;   // saniyede 10 artan sayaç
  hane(0, sayi / 1000);
  hane(1, (sayi / 100) % 10);
  hane(2, (sayi / 10) % 10);
  hane(3, sayi % 10);
}`,
    },
    test: [
      'Multimetreyi diyot kademesine al; siyah probu D1’e (pin 12), kırmızı probu sırayla segment bacaklarına değdir: 1. hanede ilgili segment sönük yanmalı.',
      'Aynısını D2 (pin 9), D3 (pin 8), D4 (pin 6) için tekrarla.',
      'Hiçbir şey yanmıyorsa probları ters çevir; yanıyorsa gösterge ortak anotludur (5641BS).',
      'Çoklama kodunda delay’i 4 ms’den 200 ms’ye çıkar: hanelerin sırayla yandığını gözle görebilmelisin.',
    ],
    trouble: [
      ['Haneler titriyor', 'Tarama çok yavaş (Serial.print ya da uzun delay döngüyü yavaşlatıyor). Hane başına 2 – 5 ms tut, döngüde bekleme yapan başka kod olmasın.'],
      ['Sönük bir “gölge” rakam görünüyor', 'Segmentler yeni haneye geçmeden önce yazılıyor. Önce tüm haneleri kapat, sonra segmentleri yaz, en son haneyi aç.'],
      ['“8” sönük, “1” parlak', 'Hane ucu (ya da onu süren pin) akımı karşılayamıyor. Segment direncini büyüt ya da hane transistörü kullan.'],
      ['Rakamlar bozuk', 'Bacak düzeni (alt: e d dp c g D4, üst: b D3 D2 f a D1) ile pin tablosu uyuşmuyor.'],
    ],
    equiv: [
      ['TM1637 4 haneli modül', 'Sürücü dahili, 2 pin (CLK, DIO); TM1637Display kütüphanesi, iki nokta (saat) segmenti.'],
      ['MAX7219 8 haneli modül', 'SPI ile 8 hane, sabit akım; LedControl kütüphanesi.'],
      ['Tek haneli 7 segment × 4', 'Daha fazla bacak ve kablo, ama hane aralığı serbest.'],
      ['16 × 2 LCD (I²C)', 'Harf ve sayı; LiquidCrystal_I2C kütüphanesi.'],
    ],
    sim: 'Simülatör 32 segmentin her birini, seçilen renge göre ileri gerilimi ayarlı bir diyot olarak çözer; segment uçları (a – dp) tüm hanelerde ortak, D1 – D4 hanelerin ortak katotlarıdır. Görüntü kalıcılığı için her segmentin akımı 20 ms’lik pencerelerde ortalanır; ortalama 2,5 mA’de segment tam parlak görünür, böylece çoklama simülatörde de gerçekteki gibi izlenir. Aşırı akımda yanma ve hane pinlerinin akım sınırı gösterge tarafında modellenmez.',
  },

  piezo: {
    overview: [
      'Pasif piezo, ince bir pirinç diskin üzerine yapıştırılmış piezoelektrik seramik bir katmandan oluşur. Seramiğe gerilim uygulanınca boyutu değişir; pirinç diskle birlikte bir “bimetal” gibi bükülür. Kare dalga uygulanınca disk o frekansta titreşir ve ses çıkar. İçinde osilatör olmadığı için DC gerilim yalnızca tek bir “tık” sesi üretir; sesi frekansı programdan belirlenen bir sinyal (Arduino tone()) oluşturur. Bu sayede her notayı çalabilir.',
      'Disk en yüksek sesi kendi mekanik rezonans frekansında (27 mm disk için ≈ 4,6 kHz) verir; bunun çok altındaki frekanslarda ses belirgin biçimde kısılır. Kasasız bir disk kasalı bir buzzer kadar yüksek ses vermez; plastik bir kapağa ya da kutuya yapıştırılması sesi yükseltir. Elektriksel olarak ≈ 20 nF’lık bir kondansatör gibi davranır: DC akım çekmez, yalnızca her geçişte kısa bir şarj akımı çeker.',
      'Piezo etki iki yönlüdür: disk bükülürse uçlarında gerilim oluşur. Bu yüzden aynı parça vurma (knock), titreşim ve basınç sensörü olarak da kullanılır; diske vurulunca birkaç on volta varan kısa tepeler oluşabilir. Sensör olarak kullanırken uçlarına paralel 1 MΩ direnç konur ve analog girişe yüksek gerilimden korumak için seri direnç ile zener/diyot eklenir.',
    ],
    absmax: [
      ['Sürme gerilimi', '≈ 30 Vtt (tepeden tepeye) — üreticiye göre'],
      ['Sensör modunda çıkış', 'Sert vuruşta birkaç on V tepe; pine doğrudan bağlama'],
      ['Çalışma sıcaklığı', '≈ −20 … +70 °C'],
      ['Mekanik', 'Seramik katman kırılgandır; bükülme ve lehim ısısı (≤ 3 s) çatlatabilir'],
    ],
    elec: [
      ['Rezonans frekansı', '27 mm disk', '≈ 4,2', '≈ 4,6', '≈ 5,0', 'kHz'],
      ['Kapasitans', '1 kHz', '—', '≈ 20', '—', 'nF'],
      ['Rezonans empedansı', '(≈)', '—', '≈ 200 – 500', '—', 'Ω'],
      ['Ses basıncı', 'rezonansta, 10 cm, kasalı (≈)', '—', '≈ 80', '—', 'dB'],
      ['DC direnç', '—', '—', '> 10', '—', 'MΩ'],
    ],
    package: [
      ['Disk', 'Pirinç Ø27 mm × ≈ 0,5 mm; seramik Ø ≈ 20 mm'],
      ['Uçlar', 'Kırmızı kablo seramik yüzde (+), siyah kablo pirinç diskte (−)'],
      ['Montaj', 'Kenarından (düğüm çemberinden) tutturulur; merkezden yapıştırmak sesi kısar'],
    ],
    formulas: [
      { name: 'Kapasitif reaktans', expr: 'Xc = 1 / (2π · f · C)', note: '4,6 kHz’de 20 nF → ≈ 1,73 kΩ.' },
      { name: 'Ortalama besleme akımı', expr: 'Iort ≈ C · V · f', note: 'Her periyotta C bir kez V’ye dolar, bir kez boşalır.' },
      { name: 'Seri direnç zaman sabiti', expr: 'τ = Rs · C', note: 'Kenar akımını sınırlar; τ periyodun çok altında kalmalı.' },
      { name: 'Nota frekansı', expr: 'f = 440 · 2^((n − 49) / 12)', note: 'n: piyano tuşu numarası (La4 = 49).' },
    ],
    example: {
      title: 'Piezoyu Arduino pininden güvenle sürmek',
      given: ['5 V kare dalga, f = 4,6 kHz (rezonans)', 'Disk kapasitansı ≈ 20 nF', 'Seri direnç Rs = 100 Ω'],
      steps: [
        'Ortalama akım: 20 nF · 5 V · 4600 Hz ≈ 0,46 mA — çok küçük.',
        'Kenar anındaki tepe akım: 5 V / 100 Ω = 50 mA, ama yalnızca τ = 100 Ω · 20 nF = 2 µs mertebesinde sürer.',
        'Yarım periyot 1 / (2 · 4600) ≈ 109 µs ≫ 2 µs: disk her kenarda tam dolup boşalır, ses kısılmaz.',
        'Rezonansta disk empedansı ≈ 1,73 kΩ (kapasitif) mertebesinde; pin rahatça sürer.',
      ],
      result: '100 Ω seri dirençle ortalama akım ≈ 0,46 mA; kenar akımı kısa ve sınırlı, pin korunur.',
    },
    code: {
      lang: 'cpp',
      title: 'Melodi (piezo + → 100 Ω → pin 8, − → GND)',
      src: `const int PIEZO = 8;
// "Ali Baba’nın Çiftliği" başlangıcı (Hz) ve süreleri (ms)
const int NOTA[8] = {392, 392, 392, 294, 330, 330, 294, 0};
const int SURE[8] = {300, 300, 300, 300, 300, 300, 600, 300};

void setup() {
  pinMode(PIEZO, OUTPUT);
}

void loop() {
  for (int i = 0; i < 8; i++) {
    if (NOTA[i] > 0) tone(PIEZO, NOTA[i], SURE[i] - 30);
    delay(SURE[i]);
  }
  delay(1000);
}`,
    },
    test: [
      'Multimetreyi Ω kademesine al: uçlar arası çok yüksek (MΩ ya da OL) okunmalı — piezo bir kondansatördür.',
      'Kapasitans kademesi varsa ≈ 15 – 25 nF okunmalı.',
      'Multimetreyi V (DC) kademesine al, diske parmakla hafifçe bastır: kısa bir gerilim sıçraması görülür (sensör testi).',
      'tone(pin, 4600) ile sür: rezonans civarında en yüksek ses duyulmalı; 1 kHz’de belirgin biçimde kısık olmalı.',
    ],
    trouble: [
      ['DC verince ses yok, sadece tık', 'Normal: pasif piezoda osilatör yoktur. tone() ile kare dalga ver.'],
      ['Ses çok kısık', 'Disk kasasız ve serbest; düşük frekansta çalınıyor. Kenarından bir kutuya tuttur, notaları 1 – 5 kHz’e taşı.'],
      ['Vurma sensöründe Arduino girişi bozuldu', 'Sert vuruşta onlarca volt tepe oluştu. 1 MΩ paralel, 10 kΩ seri direnç ve 5,1 V zener ekle.'],
      ['Ses cızırtılı', 'Seramik çatlak ya da kablo lehimi kopuk. Diski gözle kontrol et, gerekirse değiştir.'],
    ],
    equiv: [
      ['Kasalı pasif buzzer (12 mm)', 'Aynı ilke, rezonans odacığıyla daha yüksek ses, daha küçük boyut.'],
      ['Aktif buzzer', 'İç osilatörlü, tek ton; yalnız aç/kapa ile çalışır.'],
      ['Hoparlör (8 Ω)', 'Geniş frekans aralığı ve bas; sürücü gerektirir.'],
      ['Piezo vurma sensörü modülü', 'Direnç ve koruma elemanları kartta.'],
    ],
    sim: 'Simülatör piezoyu uçları arasında 1 kΩ’luk doğrusal bir direnç olarak çözer; + ucu 1,5 V’tan fazla pozitifken “ötüyor” sayılır. Pin tone() ile sürülüyorsa o frekans çalınır; ancak gerçek pasif piezonun aksine sabit DC gerilimde de ≈ 2,3 kHz ses çalınır (gerçekte yalnızca “tık”). Kapasitif davranış, rezonans ve sesin frekansla değişimi, vurma ile gerilim üretme (sensör modu) modellenmez.',
  },

  pump: {
    overview: [
      'Mini dalgıç pompa, su içine tamamen batırılarak çalışan küçük bir santrifüj pompadır. İçinde fırçalı bir DC motor, motor miline bağlı küçük bir çark (impeller) ve su geçirmez bir gövde bulunur. Çark dönünce su merkezdeki emiş deliğinden alınır, merkezkaç etkisiyle dışarı fırlatılır ve yandaki çıkış borusundan basılır. 3 – 6 V ile çalışır, ≈ 130 – 220 mA çeker ve en fazla ≈ 80 – 120 L/saat debi verir.',
      'Santrifüj pompanın debisi basma yüksekliğine bağlıdır: hortum ucu ne kadar yüksekteyse debi o kadar düşer; en yüksek basma yüksekliğinde (≈ 40 – 110 cm) debi sıfıra iner. Bu nedenle etikette yazan debi, hortumsuz ve yükseklik farkı olmadan ölçülen en büyük değerdir. Pompa kendinden emişli değildir: çalıştırılmadan önce suyun içinde olmalı, gövdesi suyla dolu olmalıdır.',
      'En sık kullanımı otomatik bitki sulamadır: bir toprak nem sensörü kuruluğu algılayınca mikrodenetleyici pompayı bir MOSFET ya da röle ile birkaç saniye çalıştırır. Pompa kuru çalıştırılırsa su ile soğuyan ve yağlanan mil ve conta kısa sürede ısınıp bozulur. Elektriksel olarak bir DC motor olduğu için sürücüde serbest geçiş diyotu gerekir. Simülatörde sargı direnci 22 Ω, anma gücü 1,5 W olarak alınır.',
    ],
    absmax: [
      ['En yüksek gerilim', '≈ 6 V (3 – 6 V tipi); fazlası motoru ve contayı hızla bozar'],
      ['Kuru çalışma', 'Kesinlikle önerilmez; birkaç dakikada hasar'],
      ['Su sıcaklığı', '≈ 0 … +40 °C (≈ 50 °C’ye kadar kısa süre)'],
      ['Sıvı', 'Yalnızca temiz su; yağ, yakıt ve aşındırıcı sıvılar contayı bozar'],
    ],
    elec: [
      ['Çalışma gerilimi', '—', '3', '5', '6', 'V'],
      ['Akım', '3 – 6 V', '130', '—', '220', 'mA'],
      ['En büyük debi', '0 cm basma, 5 V (≈)', '80', '≈ 100', '120', 'L/saat'],
      ['En büyük basma yüksekliği', '(≈)', '40', '—', '110', 'cm'],
      ['Güç', '5 V (≈)', '—', '≈ 1', '—', 'W'],
    ],
    package: [
      ['Gövde', '≈ 45 × 30 × 25 mm, plastik, dalgıç tip'],
      ['Çıkış borusu', '≈ Ø7,5 mm dış çap (≈ Ø5 mm iç çaplı silikon hortum)'],
      ['Kablo', 'Kırmızı (+) ve siyah (−), ≈ 20 cm; suya girmeyen uçta bağlantı'],
    ],
    formulas: [
      { name: 'Sulama süresi', expr: 't = Hacim / Q', note: 'Q: o basma yüksekliğindeki gerçek debi.' },
      { name: 'Hidrolik güç', expr: 'Ph = ρ · g · Q · H', note: 'ρ = 1000 kg/m³, Q m³/s, H m.' },
      { name: 'Verim', expr: 'η = Ph / (V · I)', note: 'Mini pompalarda yalnızca birkaç yüzde ile ≈ %15 arasında.' },
      { name: 'Debi birimi', expr: '1 L/saat = 1 / 3600 L/s ≈ 0,278 mL/s', note: '100 L/saat ≈ 27,8 mL/s.' },
    ],
    example: {
      title: 'Bir saksıya 250 mL su vermek',
      given: ['Pompa 5 V, ≈ 0,2 A', 'Gerçek debi (hortum ve 0,5 m yükseklikle) ≈ 100 L/saat kabul edelim', 'İstenen su: 250 mL'],
      steps: [
        'Debi: 100 L/saat = 100 / 3600 ≈ 0,0278 L/s.',
        'Süre: t = 0,25 L / 0,0278 L/s = 9 s.',
        'Hidrolik güç: 1000 · 9,81 · 2,78·10⁻⁵ m³/s · 0,5 m ≈ 0,136 W; elektriksel güç 5 V · 0,2 A = 1 W.',
        'Verim ≈ 0,136 / 1 ≈ %14 — gücün çoğu motor ve çarkta ısıya dönüşür.',
      ],
      result: 'Pompa ≈ 9 s çalıştırılınca ≈ 250 mL su verilir; ilk kurulumda süreyi bir ölçü kabıyla doğrula.',
    },
    code: {
      lang: 'cpp',
      title: 'Toprak nemine göre sulama (sensör A0, MOSFET kapısı pin 7)',
      src: `const int SENSOR = A0;
const int POMPA = 7;
const int KURU_ESIK = 600;   // sensöre göre ayarla: kuru toprak = büyük değer

void setup() {
  pinMode(POMPA, OUTPUT);
  digitalWrite(POMPA, LOW);
  Serial.begin(9600);
}

void loop() {
  int nem = analogRead(SENSOR);
  Serial.println(nem);
  if (nem > KURU_ESIK) {
    digitalWrite(POMPA, HIGH);   // ≈ 250 mL
    delay(9000);
    digitalWrite(POMPA, LOW);
    delay(60000);                // suyun toprağa yayılmasını bekle
  }
  delay(1000);
}`,
    },
    test: [
      'Pompayı su dolu bir kaba tamamen batır (gövde suyla dolsun).',
      'Uçlara 5 V ver: birkaç saniye içinde çıkıştan su akmalı.',
      'Akımı ölç: ≈ 130 – 220 mA beklenir; 0 ise motor/kablo kopuk, çok büyükse çark sıkışmış.',
      'Debiyi ölç: 30 s boyunca ölçü kabına bas, mL / 30 s · 120 = L/saat.',
    ],
    trouble: [
      ['Motor dönüyor ama su gelmiyor', 'Pompa kuru ya da gövdede hava kaldı; tamamen suya batır. Hortum çok yüksekte olabilir (basma sınırı).'],
      ['Pompa hiç çalışmıyor, uğulduyor', 'Çark kireç ya da toprak parçasıyla sıkışmış. Kapağı aç, temizle; girişe süzgeç koy.'],
      ['Pompa çalışınca mikrodenetleyici resetleniyor', 'Kalkış akımı ve motor gürültüsü besleme hattını bozuyor. Ayrı besleme, 100 µF + 100 nF ve serbest geçiş diyotu kullan.'],
      ['Sulama bittikten sonra su akmaya devam ediyor', 'Hortum ucu su seviyesinin altında: sifon etkisi. Hortum ucunu kaptaki su seviyesinin üstünde tut ya da hortumda hava deliği aç.'],
    ],
    equiv: [
      ['Peristaltik pompa (12 V)', 'Hassas dozlama, kendinden emişli, kuru çalışabilir; düşük debi.'],
      ['Diyafram pompa (12 V)', 'Kendinden emişli, yüksek basınç; gürültülü.'],
      ['Solenoid valf + şebeke suyu', 'Pompa gerekmez; basınçlı hat varsa en basit çözüm.'],
      ['Fırçasız mini pompa', 'Daha sessiz ve uzun ömürlü; daha pahalı.'],
    ],
    sim: 'Simülatör pompayı DC motor olarak, 22 Ω sargı direnci ile çözer (5 V’ta ≈ 0,23 A, 1,14 W). Harcanan güç 1,5 W anma değerini aşarsa (≈ 5,7 V üstü) “aşırı ısınıyor” uyarısı verilir. Su akışı, debi–basma yüksekliği ilişkisi, kuru çalışma hasarı, geri EMF ve endüktans modellenmez.',
  },

  ttmotor: {
    overview: [
      'TT redüktörlü motor, robot araba kitlerinin sarı plastik gövdeli standart tekerlek motorudur. İçinde 130 boy küçük bir fırçalı DC motor ve plastik dişlilerden oluşan bir redüktör (dişli kutusu) bulunur. Dişli oranı 1:48’dir: motorun ≈ 10 000 dev/dk’lık hızı çıkış milinde ≈ 200 dev/dk’ya düşer, tork ise (dişli kayıpları dışında) aynı oranda artar. Böylece küçük bir motor 65 mm’lik bir tekerleği yüklü bir arabayla birlikte döndürebilir.',
      'Çift taraflı çıkış mili (iki yandan “D” kesitli) sayesinde tekerlek ya da enkoder diski iki taraftan da takılabilir. 3 – 6 V ile çalışır; boşta ≈ 120 – 150 mA, zorlanınca ve kalkışta ≈ 0,8 – 1 A çeker. Hız gerilimle, tork akımla orantılıdır: robot rampa çıkarken ya da bir engele dayandığında yavaşlar ve akımı artar. İki motorun hızı aynı gerilimde bile birkaç yüzde farklı olabilir; düz gitmek için yazılımla dengeleme ya da enkoder geri beslemesi gerekir.',
      'Yönü değiştirmek için akımın yönü ters çevrilmelidir; bu yüzden TT motor bir H-köprüsü sürücüyle (L298N, L293D, TB6612FNG) kullanılır ve hız PWM ile ayarlanır. L298N gibi bipolar sürücülerde ≈ 1,5 – 2 V düşüm olduğundan motora gelen gerilim besleme geriliminden belirgin biçimde azdır. Simülatörün robot dünyasında TT motorunun geri EMF’si, dişli oranı ve sürtünmesi fizik modeliyle hesaplanır.',
    ],
    absmax: [
      ['En yüksek gerilim', '≈ 6 V (kısa süreli 7 – 9 V dişlileri ve fırçaları hızla aşındırır)'],
      ['Kilitli akım', '≈ 0,8 – 1 A (6 V); kilitli bırakılırsa sargı ısınır'],
      ['Çıkış torku', 'Plastik dişliler ≈ 1 – 1,5 kg·cm üstünde dişli atlayabilir'],
      ['Çalışma sıcaklığı', '≈ −10 … +60 °C'],
    ],
    elec: [
      ['Çalışma gerilimi', '—', '3', '—', '6', 'V'],
      ['Boşta hız (çıkış)', '6 V', '—', '≈ 200 – 230', '—', 'dev/dk'],
      ['Boşta akım', '6 V', '—', '≈ 0,12 – 0,15', '—', 'A'],
      ['Kilitli akım', '6 V', '—', '≈ 0,8', '≈ 1', 'A'],
      ['Kilitli tork (çıkış)', '6 V (≈)', '—', '≈ 0,8 – 1,2', '—', 'kg·cm'],
      ['Dişli oranı', '—', '—', '1:48', '—', '—'],
    ],
    package: [
      ['Gövde', '≈ 70 × 22 × 18 mm, sarı plastik, iki M3 montaj deliği'],
      ['Çıkış mili', 'Çift taraflı, “D” kesitli ≈ 5,4 × 3,7 mm (≈); 65 mm tekerlek doğrudan takılır'],
      ['Uçlar', 'Motor üzerinde iki lehim tırnağı; kablolar çoğu kitte lehimsizdir'],
    ],
    formulas: [
      { name: 'Çıkış hızı', expr: 'nçıkış = nmotor / 48', note: 'Boşta ≈ 10 000 dev/dk → ≈ 200 dev/dk.' },
      { name: 'Çıkış torku', expr: 'τçıkış = τmotor · 48 · ηdişli', note: 'Plastik dişlide η ≈ %60 – 70.' },
      { name: 'Araba hızı', expr: 'v = π · D · n / 60', note: 'D: tekerlek çapı (m), n: dev/dk.' },
      { name: 'Tekerlek itme kuvveti', expr: 'F = τ / r', note: 'τ N·m (1 kg·cm ≈ 0,0981 N·m), r tekerlek yarıçapı (m).' },
    ],
    example: {
      title: 'TT motorlu robot arabanın hızı ve itme kuvveti',
      given: ['Tekerlek Ø66 mm (r = 0,033 m), çıkış hızı 200 dev/dk', 'Çıkış torku ≈ 0,8 kg·cm', 'Besleme 2 × 18650 (7,4 V), L298N düşümü ≈ 1,8 V', 'Sargı direnci ≈ 7,5 Ω'],
      steps: [
        'Araba hızı: v = π · 0,066 · 200 / 60 ≈ 0,69 m/s.',
        'Tekerlek başına itme: 0,8 · 0,0981 / 0,033 ≈ 2,38 N.',
        'Motora gelen gerilim: 7,4 − 1,8 ≈ 5,6 V (6 V sınırının altında).',
        'Kalkış/kilitli akım: 5,6 / 7,5 ≈ 0,75 A motor başına; L298N’in kanal başına 2 A sınırının altında.',
      ],
      result: 'Araba ≈ 0,7 m/s hızla gider, her tekerlek ≈ 2,4 N iter; L298N ile motor başına kalkışta ≈ 0,75 A çekilir.',
    },
    code: {
      lang: 'cpp',
      title: 'L298N ile ileri, dur, geri (ENA → pin 5, IN1 → pin 7, IN2 → pin 8)',
      src: `const int ENA = 5, IN1 = 7, IN2 = 8;

void motor(int hiz) {             // −255 … +255
  digitalWrite(IN1, hiz > 0 ? HIGH : LOW);
  digitalWrite(IN2, hiz < 0 ? HIGH : LOW);
  analogWrite(ENA, abs(hiz));
}

void setup() {
  pinMode(ENA, OUTPUT);
  pinMode(IN1, OUTPUT);
  pinMode(IN2, OUTPUT);
}

void loop() {
  motor(200);  delay(2000);   // ileri
  motor(0);    delay(500);    // dur
  motor(-200); delay(2000);   // geri
  motor(0);    delay(500);
}`,
    },
    test: [
      'Motor uçları arası direnci ölç: ≈ 5 – 10 Ω okunmalı.',
      '2 × AA (3 V) ver: çıkış mili yavaşça dönmeli, akım ≈ 0,1 – 0,15 A olmalı.',
      'Mili parmakla tut: akım ≈ 0,5 A’e yükselmeli; dişlilerden tıkırtı geliyorsa dişli atlıyor ya da kırık.',
      'Kutupları ters çevir: yön değişmeli.',
    ],
    trouble: [
      ['Robot düz gitmiyor, bir yana çekiyor', 'İki motorun hızı aynı PWM’de farklı. Yazılımda yavaş tarafın PWM’ini artır ya da enkoderle hız kontrolü yap.'],
      ['Düşük PWM’de tekerlek dönmüyor', 'Dişli sürtünmesini yenmek için ≈ %30 – 40 görev oranı gerekir. En düşük PWM’i sınırla.'],
      ['L298N ile hız beklenenden düşük', 'Sürücü ≈ 1,5 – 2 V düşürüyor. Beslemeyi yükselt (7 – 8 V) ya da MOSFET’li TB6612FNG kullan.'],
      ['Motor çalışınca Arduino resetleniyor', 'Kalkış akımı besleme hattını çöktürüyor. Motorları ayrı kaynaktan besle, motor uçlarına 100 nF, beslemeye 470 µF koy.'],
    ],
    equiv: [
      ['TT motor 1:120', 'Daha yavaş (≈ 100 dev/dk), daha yüksek tork; ağır robotlar için.'],
      ['N20 metal redüktörlü motor', 'Küçük, metal dişli, çok çeşitli oranlar; enkoderli sürümleri var.'],
      ['JGA25-370 motor', 'Metal dişli kutusu, 6 – 12 V, enkoderli; daha güçlü robotlar için.'],
      ['Sürekli dönen servo (FS90R)', 'Sürücü gerektirmez, tek pinle hız ve yön; daha az tork.'],
    ],
    sim: 'Simülatör TT motorunu 7,5 Ω sargı direnciyle çözer. Robot dünyasında geri EMF (Ke ≈ 5,07 mV·s/rad), 1:48 dişli oranı, ≈ %65 dişli verimi, sürtünme ve tekerlek kayması fizik modeliyle hesaplanır (6 V’ta boşta ≈ 235 dev/dk, kilitli tork ≈ 1,3 kg·cm). Devre tahtasında ise motor dönmüyor kabul edilir ve akım V / 7,5 Ω’dur; harcanan güç 2 W’ı aşınca (≈ 3,9 V üstü) “aşırı ısınıyor” uyarısı verilir. Endüktans, fırça gürültüsü ve dişli atlaması modellenmez.',
  },
};
