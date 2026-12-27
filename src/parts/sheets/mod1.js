// Ayrıntılı teknik bilgi kartı içerikleri (mod1). Biçim: ./index.js başındaki açıklama.
export const MORE = {
  laser: {
    overview: [
      'KY-008 lazer modülü, 650 nm dalga boyunda kırmızı ışık veren küçük bir lazer diyot, ışını toplayan pirinç gövdeli bir mercek ve akımı sınırlayan bir dirençten oluşur. Optik çıkış gücü 5 mW’ın altındadır; bu sınıf (IEC 60825-1’e göre 3R, ABD sınıflamasında IIIa) göz kırpma refleksinden daha uzun süre gözle karşılaşırsa retinada kalıcı hasar bırakabilir. Bu yüzden ışın hiçbir zaman göze, aynaya ya da parlak metal yüzeye doğrultulmaz.',
      'Lazer diyot, LED gibi bir PN eklemidir; farkı eklemin iki ucunun yansıtıcı yüzeyler olarak işlenmiş olması ve belirli bir eşik akımının üstünde uyarılmış emisyonun başlamasıdır. Eşiğin altında diyot sönük bir LED gibi davranır; eşik geçilince optik güç akımla dik biçimde artar. Bu dik eğri nedeniyle lazer diyotlar gerilimle değil akımla sürülür: birkaç miliamperlik fazla akım, ömrü saatlere indirebilir. Modüldeki seri direnç bu yüzden vardır ve beslemeyi 5 V ile sınırlı tutar.',
      'Modülün üç pini vardır: S (artı / sinyal), ortadaki pin ve − (toprak). Çoğu KY-008 kartında orta pin hiçbir yere bağlı değildir; lazer S ile − arasından beslenir. S ucu doğrudan bir Arduino pinine bağlanabilse de çekilen akım (≈ 30 – 40 mA) pinin önerilen sınırının üstündedir; sürekli kullanımda bir NPN transistör ya da MOSFET ile anahtarlamak daha doğrudur. Tipik projeler: LDR ile ışık bariyeri (lazer alarm), hedef işaretleme, mesafe ölçümünde nokta izdüşümü.',
    ],
    specsMore: [
      ['Işın çapı (çıkışta)', '≈ 3 – 5 mm, mercekle odaklı'],
      ['Işın renk sınıfı', 'Görünür kırmızı, tek dalga boyu'],
    ],
    absmax: [
      ['Optik çıkış gücü', '< 5 mW (Sınıf 3R / IIIa)'],
      ['Besleme gerilimi (S – GND)', '5 V (seri direnç bu değere göre seçilmiştir)'],
      ['Diyot ters gerilimi', '≈ 2 V (lazer diyotlar ters gerilime çok duyarlıdır)'],
      ['Çalışma sıcaklığı', '≈ −10 … +40 °C; sıcakta verim ve ömür hızla düşer'],
    ],
    elec: [
      ['Dalga boyu', '25 °C', '640', '650', '660', 'nm'],
      ['İleri gerilim (diyot)', 'I = 20 mA', '—', '2,2', '2,5', 'V'],
      ['Besleme akımı', 'S = 5 V', '—', '30', '40', 'mA'],
      ['Optik güç', 'S = 5 V', '—', '—', '5', 'mW'],
    ],
    package: [
      ['Kart', '≈ 18,5 × 15 mm, 3 pinli 2,54 mm header'],
      ['Lazer başlığı', 'Ø6 mm pirinç gövde, odaklı mercek'],
      ['Pin sırası', 'S – (orta, boş) – −'],
    ],
    formulas: [
      { name: 'Modül akımı', expr: 'I = (VS − Vf) / R', note: 'Vf ≈ 2,2 V, kart üstü seri direnç R ≈ 82 Ω (simülatördeki değer).' },
      { name: 'Transistör taban direnci', expr: 'RB = (Vpin − VBE) / (IC / 10)', note: 'Doyumda sürmek için zorlanmış β = 10 kabul edilir.' },
      { name: 'Işık bariyeri eşiği', expr: 'Veşik = (V_aydınlık + V_karanlık) / 2', note: 'LDR bölücüsünün lazerli ve lazersiz okumalarının ortası.' },
      { name: 'Işın çapı (uzakta)', expr: 'd(L) ≈ d0 + L · θ', note: 'θ ışın sapma açısı (rad); 10 m’de nokta birkaç mm büyür.' },
    ],
    example: {
      title: 'Lazeri Arduino pininden transistörle anahtarlamak',
      given: ['Besleme: 5 V', 'Diyot ileri gerilimi Vf ≈ 2,2 V, kart üstü direnç 82 Ω', 'Transistör: BC337 / 2N2222 (VBE ≈ 0,7 V)'],
      steps: [
        'Modül akımı: I = (5 − 2,2) / 82 ≈ 34,1 mA. Bu, Uno pininin önerilen 20 mA sınırının üstündedir.',
        'Transistörü doyumda sürmek için IB = IC / 10 = 3,4 mA seçilir.',
        'RB = (5 − 0,7) / 0,0034 ≈ 1265 Ω; standart değer olarak 1 kΩ seçilir (IB = 4,3 / 1000 = 4,3 mA, yeterli pay).',
        'Modülün S ucu 5 V’a, − ucu transistörün kollektörüne, emetör GND’ye bağlanır; pin yalnız ≈ 4,3 mA verir.',
      ],
      result: 'Pin akımı ≈ 4,3 mA’e iner; lazer ≈ 34 mA ile tam parlaklıkta yanar.',
    },
    code: {
      lang: 'cpp',
      title: 'Lazer bariyer alarmı (lazer + LDR bölücü + buzzer)',
      src: `const int LAZER = 7;     // transistör tabanına (1 kΩ)
const int LDR = A0;      // LDR + 10 kΩ bölücü
const int BUZZER = 8;
int esik = 500;

void setup() {
  pinMode(LAZER, OUTPUT);
  pinMode(BUZZER, OUTPUT);
  digitalWrite(LAZER, HIGH);   // ışını aç
  Serial.begin(9600);
}

void loop() {
  int isik = analogRead(LDR);
  Serial.println(isik);
  // ışın kesilince LDR kararır, okuma eşiğin altına düşer
  if (isik < esik) tone(BUZZER, 2000, 200);
  delay(50);
}`,
    },
    test: [
      'Modülü 5 V ve GND’ye bağla; ışını göze değil, 1 – 2 m uzaktaki mat bir duvara tut. Net, yuvarlak bir kırmızı nokta görülmeli.',
      'Ampermetreyi S ucuna seri bağla: 5 V’ta ≈ 30 – 40 mA okunmalı. 0 mA ise diyot ya da bağlantı kopmuş; 60 mA’i aşıyorsa kart üstü direnç kısa devre olmuştur.',
      'Akım normal ama ışık yoksa ya da çok sönükse diyot eskimiştir (lazer eşiği aşılmıyor, yalnız LED gibi parlıyor).',
      'Nokta bulanıksa mercek gevşemiştir: pirinç başlığı hafifçe çevirerek odağı ayarla.',
    ],
    trouble: [
      ['Lazer çok sönük', 'Besleme 5 V’un altında (3,3 V kartta S ucu yetersiz kalır) ya da pin akımı sınırlıyor. Transistörle 5 V’tan sür.'],
      ['Işık bariyeri sürekli alarm veriyor', 'Ortam ışığı LDR’yi aydınlatıyor ya da eşik yanlış. LDR’yi siyah boruyla gölgele, eşiği aydınlık/karanlık okumaların ortasına koy.'],
      ['Lazer bir süre sonra zayıflıyor', 'Diyot ısınıyor. Sürekli yakma yerine darbeli kullan, gövdeyi metal bir parçaya tuttur.'],
      ['Arduino kendini sıfırlıyor ya da pin bozuldu', 'Lazer doğrudan pinden uzun süre sürülmüş (≈ 34 mA). Transistör ya da MOSFET ekle.'],
      ['Nokta yerine çizgi ya da halka görünüyor', 'Mercek kirli ya da odak kaymış; alkolle temizle, başlığı çevirerek odakla.'],
    ],
    equiv: [
      ['5 mW lazer modülü (Ø6 mm, 3 – 5 V)', 'Aynı diyot, karta takılı olmayan başlık; dahili direnci vardır, doğrudan 3 – 5 V ile çalışır.'],
      ['532 nm yeşil lazer modülü', 'Göz yeşile daha duyarlıdır, aynı güçte çok daha parlak görünür; DPSS yapısı ısıya hassastır ve pahalıdır.'],
      ['Çizgi / artı lazer modülü', 'Mercek yerine silindirik optik: düz çizgi ya da artı izdüşümü (hizalama, 3B tarama).'],
      ['IR LED + fototransistör', 'Görünmez, göz için güvenli ışık bariyeri; menzil kısadır, modüle (38 kHz) edilirse güneşten etkilenmez.'],
    ],
    sim: 'Simülatör lazeri S ile − arasında bir diyot (Vf ≈ 2,2 V @ 20 mA) ve ona seri 82 Ω iç direnç olarak çözer; orta pin hiçbir yere bağlı değildir. Akım 30 mA’e göre normalize edilerek parlaklık hesaplanır ve 3B görünümde ışın çizilir. Işının LDR gibi sensörlere optik etkisi, göz güvenliği, diyot ısınması, eşik altı davranışı ve ters gerilim hasarı modellenmez; aşırı akım için ayrı bir uyarı yoktur.',
  },
  peltier: {
    overview: [
      'TEC1-12706, 40 × 40 mm boyutunda bir termoelektrik soğutucudur (Peltier elemanı). İki seramik plakanın arasında 127 çift P ve N tipi bizmut tellür (Bi₂Te₃) yarı iletken kübü elektriksel olarak seri, ısıl olarak paralel bağlanmıştır. Akım geçtiğinde yük taşıyıcılar ısıyı bir yüzden diğerine taşır: bir yüz soğurken diğeri ısınır. Akımın yönü ters çevrilirse soğuyan ve ısınan yüzler yer değiştirir; aynı eleman hem soğutucu hem ısıtıcı olarak kullanılabilir.',
      'Model adı bilgi taşır: TEC1 tek katlı, 127 çift, 06 en yüksek akımın ≈ 6 A olduğunu gösterir. Peltier bir ısı pompasıdır ve verimi düşüktür: soğuk yüzden çekilen ısı, harcanan elektrik gücünün genellikle yarısı kadardır ya da daha azdır. Sıcak yüzden atılması gereken ısı ise ikisinin toplamıdır (Qh = Qc + P). Bu yüzden sıcak yüz büyük bir soğutucu ve fanla soğutulmazsa birkaç saniyede 100 °C’yi geçer ve eleman kalıcı olarak bozulur.',
      'Elemanın ters yönde de bir kullanımı vardır: iki yüzü arasında sıcaklık farkı oluşturulursa Seebeck etkisiyle uçlarında gerilim oluşur (termoelektrik jeneratör). Bu gerilim düşük verimli olsa da sobanın üstünde fan çeviren ya da LED yakan küçük projelerde kullanılır. Pratik uygulamalar: mini buzdolabı, içecek soğutucu, CPU ya da kamera sensörü soğutma, nem yoğuşturma, sıcaklık kontrollü test kabinleri.',
    ],
    specsMore: [
      ['Termoelektrik çift sayısı', '127'],
      ['Isı pompalama (ΔT = 0, Th = 25 °C)', '≈ 50 W'],
      ['İç direnç (AC ile ölçülür)', '≈ 1,9 – 2,3 Ω'],
    ],
    absmax: [
      ['En yüksek akım Imax', '6,4 A'],
      ['En yüksek gerilim Vmax', '≈ 14,4 – 16,4 V (Th = 25 – 50 °C)'],
      ['Sıcak yüz sıcaklığı', '≈ 138 °C (lehim sınırı); pratikte 80 °C altında tut'],
      ['Montaj baskısı', 'Eşit dağıtılmış ≈ 1 MPa; tek noktadan sıkma seramiği kırar'],
    ],
    elec: [
      ['İç direnç', '25 °C', '1,98', '2,1', '2,30', 'Ω'],
      ['Çalışma akımı', 'V = 12 V', '—', '5,5', '6,4', 'A'],
      ['En büyük sıcaklık farkı ΔTmax', 'Th = 25 °C, Q = 0', '—', '66', '—', '°C'],
      ['En büyük ısı pompalama Qmax', 'Th = 25 °C, ΔT = 0', '—', '50', '—', 'W'],
      ['Elektrik gücü', 'V = 12 V', '—', '≈ 65', '—', 'W'],
    ],
    package: [
      ['Boyut', '40 × 40 × 3,8 mm'],
      ['Plakalar', 'Alümina (Al₂O₃) seramik'],
      ['Kablolar', '≈ 300 mm, kırmızı (+) ve siyah (−), 20 AWG'],
      ['Yön işareti', 'Yazılı yüz sıcak yüzdür (kırmızı +, siyah − bağlanınca)'],
    ],
    formulas: [
      { name: 'Elektrik gücü', expr: 'P = V · I = I² · R + α · ΔT · I', note: 'İkinci terim Seebeck geri gerilimi; soğuk başlangıçta akım biraz daha yüksektir.' },
      { name: 'Sıcak yüz ısısı', expr: 'Qh = Qc + P', note: 'Soğutucu, soğuk yüzden alınan ısı ile elektrik gücünün toplamını atmalı.' },
      { name: 'Soğutma katsayısı', expr: 'COP = Qc / P', note: 'Tipik değer 0,3 – 0,7; ΔT büyüdükçe düşer.' },
      { name: 'Soğutucu ısıl direnci', expr: 'Rth ≤ (Th − Tortam) / Qh', note: 'Rth: °C/W; fanlı alüminyum soğutucularda 0,1 – 0,5 °C/W.' },
      { name: 'Soğuk yüz ısı dengesi', expr: 'Qc = α·I·Tc − ½·I²·R − K·ΔT', note: 'Peltier soğutması − Joule ısısının yarısı − geri ısı iletimi.' },
    ],
    example: {
      title: '12 V’ta çalışan Peltier için soğutucu seçimi',
      given: ['Besleme: 12 V, eleman direnci ≈ 2,2 Ω', 'Soğuk yüzden çekilmek istenen ısı: Qc = 20 W', 'Ortam: 25 °C, sıcak yüzün en fazla 40 °C olması isteniyor'],
      steps: [
        'Akım: I = 12 / 2,2 ≈ 5,45 A; elektrik gücü P = 12² / 2,2 ≈ 65,5 W.',
        'Sıcak yüzden atılacak ısı: Qh = Qc + P = 20 + 65,5 ≈ 85,5 W.',
        'İzin verilen sıcaklık artışı: 40 − 25 = 15 °C.',
        'Soğutucu ısıl direnci: Rth ≤ 15 / 85,5 ≈ 0,175 °C/W. Bu ancak fanlı büyük bir CPU soğutucusuyla sağlanır.',
        'Kaynak en az 12 V / 6 A (≈ 75 W) olmalı; kablolar 5,5 A’e uygun kesitte seçilmeli.',
      ],
      result: 'Rth ≤ 0,175 °C/W fanlı soğutucu ve 12 V / 6 A kaynak; COP = 20 / 65,5 ≈ 0,31.',
    },
    code: {
      lang: 'cpp',
      title: 'MOSFET ile termostat (aç/kapa, histerezisli)',
      src: `// Peltier, mantık seviyeli MOSFET (IRLZ44N) ile 12 V’tan anahtarlanır.
const int MOSFET = 9;
const int SENSOR = A0;      // LM35: 10 mV/°C
const float HEDEF = 10.0;   // istenen soğuk yüz sıcaklığı
const float BANT = 1.0;     // histerezis

void setup() {
  pinMode(MOSFET, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  float t = analogRead(SENSOR) * 500.0 / 1023.0;
  if (t > HEDEF + BANT) digitalWrite(MOSFET, HIGH);   // soğut
  if (t < HEDEF - BANT) digitalWrite(MOSFET, LOW);    // dinlen
  Serial.println(t);
  delay(500);
}`,
    },
    test: [
      'Multimetrenin Ω kademesinde iç direnç ≈ 2 Ω okunmalı (DC ölçümde Seebeck gerilimi okumayı hafif saptırabilir). Sonsuz okunuyorsa iç bağlantı kopmuştur.',
      'Elemanı soğutucuya oturtmadan en fazla 1 – 2 s için 1,5 V’luk bir pile bağla: bir yüz serinler, diğeri ısınır. Daha uzun bekleme.',
      'Ters test: iki yüz arasında sıcaklık farkı yarat (avuç içi ile soğuk metal): mV kademesinde birkaç on mV Seebeck gerilimi görülür.',
      'Seramik plakada çatlak varsa ya da kablolar gövdeden kopmuşsa eleman değiştirilmeli.',
    ],
    trouble: [
      ['Soğuk yüz soğumuyor, eleman çok ısınıyor', 'Sıcak yüz yeterince soğutulmuyor: ısı geri akıyor. Daha büyük soğutucu, fan ve ince termal macun kullan.'],
      ['Soğuması gereken yüz ısınıyor', 'Kutuplar ters: kırmızıyı +, siyahı − yap ya da elemanı çevir.'],
      ['Kaynak gerilimi düşüyor, adaptör kapanıyor', 'Akım ≈ 5,5 A: 12 V / 6 A ya da daha güçlü kaynak gerekir. Kalın kablo kullan.'],
      ['PWM ile sürünce verim düşük', 'Hızlı aç/kapa Joule ısısını artırır. PWM’i LC süzgeçle düzelt ya da gerilimi doğrudan ayarla; aç/kapa termostat daha iyidir.'],
      ['Soğuk yüzde su birikiyor', 'Çiy noktasının altına inildi. Yoğuşma elektroniğe damlamamalı; yalıtım ve damla tavası ekle.'],
    ],
    equiv: [
      ['TEC1-12703 / 12705', 'Aynı boyut, daha düşük akım (3 / 5 A) ve ısı pompalama; küçük yüklerde daha verimli.'],
      ['TEC1-12710 / 12715', 'Daha yüksek akım ve ısı pompalama; çok daha güçlü kaynak ve soğutucu ister.'],
      ['TEC2 (iki katlı)', 'Üst üste iki kat: daha büyük ΔT (≈ 80 °C üstü), daha az ısı pompalama.'],
      ['SP1848 (termoelektrik jeneratör)', 'Seebeck etkisiyle elektrik üretmek için optimize edilmiş benzer eleman.'],
    ],
    sim: 'Simülatör Peltier’i yalnız sabit bir direnç (varsayılan 2,2 Ω) olarak çözer; akım ve güç gösterilir, güç anma değerini (varsayılan 70 W) aşarsa aşırı ısınma uyarısı verilir. Raporlanan sıcaklık farkı ΔT = 12 °C/A × |I| ile kaba olarak hesaplanır ve 68 °C’de sınırlanır; akım yönü ve soğutucu durumu bu değeri etkilemez. Seebeck geri gerilimi, ısıl kütle, soğutucu ve yoğuşma modellenmez.',
  },
  electromagnet: {
    overview: [
      'KK-P20/15 tipi tutucu elektromıknatıs, bir demir çekirdeğin etrafına sarılmış bobin ve bu bobini saran çelik bir kaptan oluşur. Çekirdek ile dış kap temas yüzeyinde iç içe iki kutup oluşturur; mıknatısa yapışan düz bir demir plaka manyetik devreyi kapatır. Hava aralığı neredeyse sıfır olduğu için küçük gövdeden büyük tutma kuvveti elde edilir: 12 V’ta ≈ 0,3 A çeken Ø20 mm’lik model 2,5 kg’a (≈ 25 N) kadar tutabilir.',
      'Tutma kuvveti, temas yüzeyindeki manyetik akı yoğunluğunun karesiyle artar ve hava aralığına çok duyarlıdır: boya, pas ya da 0,5 mm’lik bir boşluk kuvveti birkaç kat düşürür. Bu yüzden kataloglardaki değer, kalın ve düzgün yumuşak çelik plaka için verilir. Bobin akım kesildiğinde demirde az miktarda kalıcı mıknatıslık (remanans) kalabilir; çok hafif parçalar bir an yapışık kalabilir.',
      'Elektromıknatıs bir indüktanstır: akım aniden kesilirse bobin, akımı sürdürmek için yüzlerce voltluk ters gerilim üretir. Bu gerilim anahtarlayan transistörü ya da MOSFET’i bozar. Bu yüzden bobinin uçlarına ters yönde bir serbest geçiş diyodu (1N4007) bağlanır. Kullanım alanları: elektronik kapı kilidi, pick-and-place tutucu, robot kolunda demir parça taşıma, hurda ayırma, sergi düzenekleri.',
    ],
    specsMore: [
      ['Bobin direnci', '≈ 40 Ω'],
      ['Bağlantı', 'M3 dişli merkez delik ile montaj'],
    ],
    absmax: [
      ['Anma gerilimi', '12 V DC (±%10)'],
      ['Sürekli bobin gücü', '≈ 3,6 W; uzun çalışmada gövde ≈ 50 – 60 °C’ye ısınır'],
      ['Diyotsuz kapatma gerilimi', 'Yüzlerce volt tepe; serbest geçiş diyodu zorunlu'],
      ['Tutma yükü', '2,5 kg (düzgün, ≥ 3 mm yumuşak çelik plaka)'],
    ],
    elec: [
      ['Bobin direnci', '20 °C', '—', '40', '—', 'Ω'],
      ['Çalışma akımı', 'V = 12 V', '—', '0,30', '—', 'A'],
      ['Güç', 'V = 12 V', '—', '3,6', '—', 'W'],
      ['Tutma kuvveti', '12 V, plaka temasta', '—', '25', '—', 'N'],
      ['Simülatörde tutma eşiği', '—', '0,15', '—', '—', 'A'],
    ],
    package: [
      ['Gövde', 'Ø20 × 15 mm çelik kap'],
      ['Montaj', 'Üstte M3 dişli delik'],
      ['Kablo', 'İki uçlu, ≈ 200 mm (kutupsuz)'],
    ],
    formulas: [
      { name: 'Bobin akımı', expr: 'I = V / R', note: 'Sürekli hâlde yalnız sargı direnci sınırlar.' },
      { name: 'Bobin gücü', expr: 'P = V² / R', note: 'Isınma bu güçle orantılıdır; gerilim %10 artınca güç %21 artar.' },
      { name: 'Tutma kuvveti', expr: 'F ≈ B² · A / (2 · μ0)', note: 'B: temas yüzeyindeki akı yoğunluğu, A: kutup alanı, μ0 = 4π·10⁻⁷ H/m.' },
      { name: 'Akım yükselme süresi', expr: 'τ = L / R', note: 'Akım ≈ 5τ sonra son değerine ulaşır; kuvvet de gecikmeli oluşur.' },
      { name: 'Kapama gerilimi (diyotsuz)', expr: 'V = L · di/dt', note: 'Hızlı kesilen akım büyük ters gerilim doğurur; diyot bunu ≈ 0,7 V’ta sınırlar.' },
    ],
    example: {
      title: 'Arduino ile MOSFET üzerinden elektromıknatıs sürmek',
      given: ['Besleme: 12 V, bobin direnci 40 Ω', 'MOSFET: IRLZ44N (VGS = 5 V’ta RDS(on) ≈ 25 mΩ)', 'Serbest geçiş diyodu: 1N4007 (1 A)'],
      steps: [
        'Bobin akımı: I = 12 / 40 = 0,3 A; bobin gücü P = 12² / 40 = 3,6 W.',
        'MOSFET kaybı: P = I² · RDS(on) = 0,3² · 0,025 ≈ 2,3 mW; soğutucu gerekmez.',
        'Diyot, kapatma anında bobin akımını (0,3 A) kısa süre taşır; 1N4007’nin 1 A değeri yeterlidir.',
        'Kapı (gate) pine 220 Ω ile, GND’ye 10 kΩ ile bağlanır; açılışta MOSFET kapalı kalır.',
      ],
      result: '12 V / 0,3 A bobin, IRLZ44N + 1N4007 ile güvenle sürülür; MOSFET kaybı ≈ 2,3 mW.',
    },
    code: {
      lang: 'cpp',
      title: 'Butonla tutup bırakan elektromıknatıs (MOSFET ile)',
      src: `const int MOSFET = 9;    // IRLZ44N kapısı (220 Ω)
const int BUTON = 2;     // INPUT_PULLUP, GND'ye basar
bool tut = false;

void setup() {
  pinMode(MOSFET, OUTPUT);
  pinMode(BUTON, INPUT_PULLUP);
}

void loop() {
  if (digitalRead(BUTON) == LOW) {   // her basışta durumu değiştir
    tut = !tut;
    digitalWrite(MOSFET, tut ? HIGH : LOW);
    delay(300);                       // basitçe sıçrama önleme
  }
}`,
    },
    test: [
      'Multimetrenin Ω kademesinde bobin direnci ≈ 40 Ω okunmalı. Sonsuz: kopuk sargı; birkaç ohm: sarımlar arası kısa devre.',
      'Gövde ile kablolar arasında direnç sonsuz olmalı (yalıtım).',
      '12 V verip akımı ölç: ≈ 0,3 A. Bir demir plakayı yapıştır; elle çekince belirgin bir kuvvet hissedilmeli.',
      'Akımı kestiğinde plaka hemen düşmeli; yapışık kalıyorsa kalıcı mıknatıslık vardır, ince bir plastik ara pul ekle.',
    ],
    trouble: [
      ['Kapatınca transistör / MOSFET bozuluyor', 'Serbest geçiş diyodu yok ya da ters takılı. 1N4007’nin katodu (+) ucuna gelecek şekilde bobine paralel bağla.'],
      ['Tutma kuvveti çok zayıf', 'Plaka ince, boyalı ya da paslı; hava aralığı var. Temiz, kalın yumuşak çelik kullan. Besleme 12 V’u gerçekten veriyor mu ölç.'],
      ['Mıknatıs çok ısınıyor', 'Gerilim yüksek ya da sürekli tam güçte çalışıyor. Tuttuktan sonra PWM ile akımı ≈ %50’ye düşür (tutma akımı çekme akımından azdır).'],
      ['Arduino ile sürünce hiç çekmiyor', 'Pin 0,3 A veremez; mutlaka transistör/MOSFET ve ayrı 12 V kaynak kullan, GND’leri birleştir.'],
      ['Bırakması geç oluyor', 'Diyot akımı yavaş söndürür. Daha hızlı bırakma için diyoda seri bir zener ya da direnç ekle.'],
    ],
    equiv: [
      ['KK-P25/20 (5 kg) / KK-P34/18 (10 kg)', 'Daha büyük gövde, daha yüksek kuvvet ve akım; aynı sürme yöntemi.'],
      ['Solenoid (itme/çekme)', 'Doğrusal hareket üretir; tutma yerine kilit dili ya da piston iter.'],
      ['Elektro-kalıcı mıknatıs (EPM)', 'Kalıcı mıknatıs tutar, kısa bir darbe ile bırakır; sürekli güç harcamaz.'],
      ['Elektromanyetik kapı kilidi (180 – 280 kg)', 'Bina kapıları için büyük gövde; 12/24 V, ≈ 0,5 A.'],
    ],
    sim: 'Simülatör elektromıknatısı yalnız sabit bir direnç (varsayılan 40 Ω, düzenlenebilir) olarak çözer; |I| > 0,15 A olunca “tutuyor” durumu raporlanır, güç anma değerini (varsayılan 5 W) aşarsa aşırı ısınma uyarısı verilir. Bobinin indüktansı modellenmediği için akım anında oluşur ve kapatma anındaki ters gerilim tepesi görülmez; yani diyot eksikliği simülatörde zarar vermez ama gerçek devrede transistörü bozar. Kuvvetin hava aralığına bağlılığı ve kalıcı mıknatıslık modellenmez.',
  },
  bldc: {
    overview: [
      'Fırçasız DC motor (BLDC), drone ve RC uçaklarda kullanılan dış rotorlu (outrunner) yapıdadır: üç fazlı sargılar sabit statorun üstündedir, mıknatıslar ise pervaneyi taşıyan dönen dış çanın içindedir. Fırça ve komütatör olmadığı için aşınma, kıvılcım ve sürtünme kayıpları yoktur; verim %80 – 90’a çıkabilir. Bunun bedeli, sargıların doğru sırayla anahtarlanması gerektiğidir: motor tek başına bir DC kaynağa bağlanamaz, bir ESC (elektronik hız kontrolcüsü) ile sürülür.',
      'Motor adı boyutunu ve hızını söyler: “2207 2450KV”, stator çapının 22 mm, yüksekliğinin 7 mm olduğunu ve boşta volt başına 2450 dev/dk döndüğünü gösterir. Düşük KV’li motorlar büyük pervaneyi yavaş ve yüksek torkla, yüksek KV’liler küçük pervaneyi hızlı çevirir. Simülatördeki katalog 0802 19000KV’den 3510 700KV’ye kadar yedi motor ve 31 mm’den 10″’e kadar altı pervane içerir; seçilen çiftin çalışma noktası drone atölyesiyle aynı modelden hesaplanır.',
      'Yük altındaki devir, motorun ürettiği tork ile pervanenin istediği torkun eşit olduğu noktada oturur. Pervanenin torku devrin karesiyle, gücü küpüyle artar; bu yüzden büyük pervane ya da yüksek gerilim akımı hızla büyütür. Üç faz kablosundan herhangi ikisinin yeri değiştirilirse dönüş yönü tersine döner. Pervane, motor dönüş yönüne uygun (CW/CCW) seçilmeli ve ilk denemeler mutlaka pervanesiz yapılmalıdır.',
    ],
    specsMore: [
      ['Katalogdaki motorlar', '0802 19000KV, 1404 3800KV, 2207 2450KV, 2207 1750KV, 2806.5 1300KV, 2212 920KV, 3510 700KV'],
      ['Katalogdaki pervaneler', '31 mm 4 kanat, 3×3×3, 5×4,3×3, 6×3×3, 7×3,5×2, 10×4,5×2'],
    ],
    absmax: [
      ['Kısa süreli akım (2207 2450KV)', '48 A (≈ 10 s)'],
      ['Pil (2207 2450KV)', '4S LiPo (≈ 16,8 V dolu)'],
      ['Sargı sıcaklığı', '≈ 120 – 150 °C (emaye yalıtım sınıfına göre); mıknatıslar ≈ 80 – 150 °C’de zayıflar'],
      ['Pervane uç hızı', 'Ses hızının ≈ %60’ı (≈ 206 m/s) üstünde verim hızla düşer'],
    ],
    elec: [
      ['KV (2207)', 'boşta', '—', '2450', '—', 'dev/dk/V'],
      ['Faz direnci (2207 2450KV)', '25 °C', '—', '52', '—', 'mΩ'],
      ['Boşta akım (2207 2450KV)', '10 V', '—', '1,3', '—', 'A'],
      ['Faz akımı, 5,1″ pervane', '16 V pil, %50 gaz', '—', '18,8', '—', 'A'],
      ['İtki, 5,1″ pervane', '16 V pil, %50 gaz', '—', '552', '—', 'g'],
      ['Faz akımı, 5,1″ pervane', '16 V pil, %100 gaz', '—', '59,9', '—', 'A'],
    ],
    package: [
      ['Gövde (2207)', 'Ø ≈ 28 mm çan, ≈ 32 g'],
      ['Mil', 'M5 dişli, 5 mm'],
      ['Montaj', '16 × 16 mm, 4 × M3 vida'],
      ['Faz kabloları', '3 × 18 – 20 AWG silikon kablo'],
    ],
    formulas: [
      { name: 'Boşta devir', expr: 'n0 = KV · V', note: 'Gerilim, ESC’nin gaz oranıyla ölçeklenmiş pil gerilimidir.' },
      { name: 'Motor akımı', expr: 'I = (V − n / KV) / R', note: 'n / KV geri EMF’dir; yük artıp devir düşünce akım büyür.' },
      { name: 'Tork sabiti', expr: 'kt = 60 / (2π · KV)  [N·m/A]', note: 'Tork = kt · (I − I0); 2450KV için kt ≈ 3,9 mN·m/A.' },
      { name: 'Pervane yasaları', expr: 'T ∝ n² · D⁴   ·   P ∝ n³ · D⁵', note: 'Devir %10 artınca itki %21, güç %33 artar.' },
      { name: 'Pil akımı', expr: 'Ipil ≈ Imotor · gaz', note: 'ESC, PWM ile gerilimi düşürüp akımı yükseltir (buck dönüştürücü gibi).' },
    ],
    example: {
      title: '2207 2450KV + 5,1″ pervane, 4S pil, %50 gaz',
      given: ['Pil: 16,0 V, ESC kaybı %1,5 (simülatörde 0,985 çarpanı)', 'Motor: KV = 2450, R = 0,052 Ω', 'Simülatörün bulduğu yüklü devir: 16 917 dev/dk'],
      steps: [
        'Motora düşen etkin gerilim: 0,5 · 16,0 · 0,985 = 7,88 V; boşta devir 2450 · 7,88 ≈ 19 306 dev/dk.',
        'Geri EMF: 16 917 / 2450 ≈ 6,90 V; motor akımı I = (7,88 − 6,90) / 0,052 ≈ 18,8 A.',
        'Pilden çekilen akım ≈ 18,8 · 0,5 ≈ 9,4 A; giriş gücü ≈ 7,88 · 18,75 ≈ 148 W.',
        'İtki 552 g → verim ≈ 552 / 148 ≈ 3,7 g/W. Pervane uç hızı π · 5,1 · 0,0254 · 16 917 / 60 ≈ 115 m/s (ses hızının üçte biri).',
        'Tam gazda akım ≈ 59,9 A’e çıkar ve 48 A sınırını aşar: bu pervaneyle 4S’de uzun süre tam gaz verilmemeli.',
      ],
      result: '%50 gazda ≈ 16 900 dev/dk, 552 g itki, ≈ 9,4 A pil akımı; tam gaz kısa süreli olmalı.',
    },
    code: {
      lang: 'cpp',
      title: 'ESC üzerinden yavaşça gaz verme (Servo kütüphanesi)',
      src: `#include "Servo.h"
Servo esc;                      // ESC'nin SİN ucu pin 9'a

void setup() {
  esc.attach(9);
  esc.writeMicroseconds(1000);  // gaz en düşük: ESC silahlansın
  delay(3000);
}

void loop() {
  // %0 → %50 gaz, 5 saniyede (PERVANESİZ dene!)
  for (int us = 1000; us <= 1500; us += 10) {
    esc.writeMicroseconds(us);
    delay(100);
  }
  delay(2000);
  esc.writeMicroseconds(1000);  // dur
  delay(5000);
}`,
    },
    test: [
      'Motoru ESC’den ayır; multimetrenin Ω kademesinde her faz çifti (A-B, B-C, A-C) arasında aynı, çok küçük direnç (≈ 0,05 – 0,2 Ω) okunmalı. Biri sonsuzsa sargı kopuktur.',
      'Fazlarla motor gövdesi arasında direnç sonsuz olmalı; değilse sargı gövdeye kısa devredir.',
      'Çanı elle çevir: düzgün ve tıkırtısız dönmeli. Takılma rulman ya da mıknatısa yapışmış metal parçacık demektir.',
      'Mümkünse iki faz arasına osiloskop bağlayıp motoru elle hızlı çevir: düzgün bir AC dalga (geri EMF) görülür; üç çiftte genlik eşit olmalı.',
    ],
    trouble: [
      ['Motor titriyor ama dönmüyor', 'Bir faz kablosu temassız ya da kopuk; lehimleri kontrol et. ESC zamanlaması motor için uygun olmayabilir.'],
      ['Ters yöne dönüyor', 'Herhangi iki faz kablosunun yerini değiştir ya da ESC yazılımında yönü çevir.'],
      ['Motor aşırı ısınıyor, ESC kapanıyor', 'Pervane çok büyük ya da KV pile göre çok yüksek: akım sınırı aşılıyor. Daha küçük pervane ya da düşük KV motor seç.'],
      ['İtki beklenenden düşük', 'Pervane ters takılmış (kanat profili ters) ya da pil gerilimi yük altında çok sarkıyor.'],
      ['Yüksek gazda verim düşüyor', 'Pervane uç hızı ses hızına yaklaşıyor; daha küçük çaplı ya da daha düşük devirli kombinasyon seç.'],
    ],
    equiv: [
      ['Fırçalı coreless motor (8520, 0720)', 'Küçük drone’larda; ESC yerine tek MOSFET ile sürülür, ömrü kısadır.'],
      ['Gimbal motoru (düşük KV, yüksek sarım)', 'Yavaş ve hassas konumlama için; SimpleFOC gibi FOC sürücülerle.'],
      ['Inrunner BLDC', 'Rotor içeride: yüksek devir, düşük tork; RC araba ve EDF fanlarda redüktörle.'],
      ['Hall sensörlü BLDC', 'Sıfır hızdan yüksek torkla kalkış (e-bisiklet, robot); sensörlü sürücü ister.'],
    ],
    sim: 'Simülatörde motor üç fazlı bir elektrik devresi olarak çözülmez: faz uçları yalnız küçük bir iletkenlikle bağlanır, motor ESC’den gaz oranını ve pil gerilimini alır. Çalışma noktası drone atölyesindeki modelden (KV, sargı direnci, boşta akım ve pervanenin itki/tork katsayıları) ikiye bölme yöntemiyle bulunur; devir birinci dereceden bir gecikmeyle (büyük pervane daha yavaş) değişir. Akım, itki (HX711’e aktarılır), verim (g/W) ve sargı ısısı (I²·R) raporlanır; akım katalogdaki sınırı aşınca ve pervane ucu ses hızının %60’ına yaklaşınca uyarı verilir. Dönüş yönü, faz sırası, mıknatıs ısınması ve titreşim modellenmez.',
  },
  servo: {
    overview: [
      'SG90, hobi elektroniğinin en yaygın mikro servo motorudur. Plastik gövdenin içinde küçük bir DC motor, 1:300 civarında plastik dişli kutusu, çıkış miline bağlı bir potansiyometre ve bunları yöneten bir kontrol kartı bulunur. Kart, potansiyometreden okuduğu gerçek açıyı sinyal ucundan gelen istenen açıyla karşılaştırır ve fark sıfır olana kadar motoru ileri ya da geri çevirir (kapalı çevrim konum denetimi). Mil hedefe ulaşınca motor durur, ancak dışarıdan zorlanırsa konumu korumak için yeniden akım çeker.',
      'İstenen açı, her 20 ms’de (50 Hz) bir tekrarlanan darbenin genişliğiyle bildirilir: ≈ 0,5 – 1 ms bir uç, 1,5 ms orta (90°), ≈ 2 – 2,5 ms diğer uçtur. Tam değerler üreticiye ve servoya göre değişir; Arduino Servo kütüphanesi varsayılan olarak 544 – 2400 µs aralığını kullanır. Darbenin frekansı değil genişliği önemlidir; 40 – 60 Hz arasında herhangi bir tekrar hızı genellikle çalışır.',
      'Servo hareket ederken yüzlerce miliamper, zorlanınca (kilitlenme) ≈ 650 – 750 mA’e kadar akım çeker. Arduino’nun 5 V pini USB’den beslenirken bu akım darbeleri gerilimi çökertip kartı sıfırlayabilir; birden fazla servo için ayrı bir 5 – 6 V kaynak ve ortak GND gerekir. Kablo renkleri: kahverengi GND, kırmızı + (4,8 – 6 V), turuncu sinyal. Kullanım alanları: robot kolu, kamera yönlendirme, kapı kilidi, RC model dümenleri.',
    ],
    specsMore: [
      ['Hız', '0,1 s / 60° (4,8 V, yüksüz)'],
      ['Ölü bant', '≈ 10 µs'],
      ['Ağırlık', '9 g'],
    ],
    absmax: [
      ['Besleme gerilimi', '6 V (4,8 V anma)'],
      ['Çalışma sıcaklığı', '0 … +55 °C'],
      ['Kilitlenme torku', '≈ 1,8 kg·cm (4,8 V); aşılırsa plastik dişliler kırılır'],
      ['Mekanik sınırların dışı', 'Mili elle 180°’nin ötesine zorlamak dişliyi ve potansiyometreyi bozar'],
    ],
    elec: [
      ['Besleme gerilimi', '—', '4,8', '5,0', '6,0', 'V'],
      ['Darbe periyodu', '—', '—', '20', '—', 'ms'],
      ['Darbe genişliği', '0° … 180°', '≈ 0,5', '1,5', '≈ 2,4', 'ms'],
      ['Boştaki akım', 'hareketsiz', '—', '≈ 5 – 10', '—', 'mA'],
      ['Hareket akımı', 'yüksüz', '—', '≈ 100 – 250', '—', 'mA'],
      ['Kilitlenme akımı', '4,8 V', '—', '≈ 650', '≈ 750', 'mA'],
    ],
    package: [
      ['Gövde', '22,2 × 11,8 × 31 mm'],
      ['Kablo', '≈ 25 cm, 3 telli, 2,54 mm dişi konnektör'],
      ['Çıkış mili', 'Dişli mil; kollar (horn) merkez vidayla sabitlenir'],
    ],
    formulas: [
      { name: 'Açı → darbe (simülatör)', expr: 't = 500 µs + açı / 180 · 2000 µs', note: 'Simülatör 0° = 0,5 ms, 180° = 2,5 ms eşlemesini kullanır.' },
      { name: 'PWM doluluğu', expr: 'D = t / T = t · f', note: '50 Hz’de 1,5 ms darbe %7,5 doluluktur.' },
      { name: 'Tork ve kuvvet', expr: 'F = τ / r', note: '1,8 kg·cm tork, 3 cm kol ucunda 0,6 kg kuvvet verir.' },
      { name: 'Hareket süresi', expr: 't ≈ Δaçı / 60° · 0,1 s', note: '90° dönüş ≈ 0,15 s sürer (yüksüz).' },
    ],
    example: {
      title: 'ESP32 PWM ile 45° konumu',
      given: ['PWM frekansı: 50 Hz (T = 20 ms)', '16 bit çözünürlük (duty_u16: 0 – 65535)', 'Eşleme: 0° = 500 µs, 180° = 2500 µs'],
      steps: [
        'Darbe genişliği: t = 500 + 45 / 180 · 2000 = 1000 µs.',
        'Doluluk: D = 1000 / 20 000 = 0,05 (%5).',
        '16 bit değer: 0,05 · 65 535 ≈ 3277. Orta konum (1,5 ms, %7,5) için 0,075 · 65 535 ≈ 4915.',
        'Servonun gerçek uç değerleri farklıysa 0° ve 180° için darbeyi deneyerek bulup doğrusal eşlemeyi ona göre düzelt.',
      ],
      result: '45° için 1000 µs darbe, %5 doluluk, duty_u16 ≈ 3277.',
    },
    code: {
      lang: 'cpp',
      title: 'Potansiyometre ile servo açısı (Servo kütüphanesi)',
      src: `#include "Servo.h"
Servo servo;

void setup() {
  servo.attach(9);              // turuncu sinyal → pin 9
}

void loop() {
  int ham = analogRead(A0);     // 0 – 1023
  int aci = map(ham, 0, 1023, 0, 180);
  servo.write(aci);             // 0 – 180°
  delay(15);                    // servo yetişsin
}`,
    },
    test: [
      'Sinyal vermeden besle (5 V): akım birkaç mA olmalı, mil serbestçe elle çevrilmemeli ama zorlanırsa döner.',
      'Bir servo test cihazı ya da yukarıdaki kodla 0°, 90°, 180° konumlarına gönder; mil her seferinde aynı noktaya dönmeli.',
      'Konumda titreme (jitter) varsa besleme gerilimini osiloskop ya da multimetreyle izle; hareket anında 4,5 V’un altına düşmemeli.',
      'Mil konumda vızıldıyor ve sürekli akım çekiyorsa potansiyometre aşınmış ya da dişlide boşluk vardır.',
    ],
    trouble: [
      ['Servo hareket edince Arduino sıfırlanıyor', 'Akım darbesi 5 V hattını çökertiyor. Servoyu ayrı 5 – 6 V kaynaktan besle, GND’leri birleştir, beslemeye 470 – 1000 µF kondansatör koy.'],
      ['Servo titriyor (jitter)', 'Zayıf besleme, uzun kablo ya da yazılım PWM’i. Sinyali donanım zamanlayıcısıyla üret, kabloları kısalt.'],
      ['0° ya da 180°’de vızıldayıp zorlanıyor', 'Darbe aralığı servonun mekanik sınırını aşıyor. attach(pin, 600, 2300) gibi daha dar bir aralık ver.'],
      ['Servo sürekli dönüyor', 'Sürekli dönen (360°) servo alınmış: bu tipte darbe genişliği açıyı değil hızı belirler.'],
      ['Hiç tepki yok', 'Sinyal ve GND ortak değil ya da kablo sırası yanlış (kahverengi GND, kırmızı +, turuncu sinyal).'],
    ],
    equiv: [
      ['MG90S', 'Aynı boyut, metal dişli: ≈ 2,2 kg·cm, darbeye dayanıklı.'],
      ['MG996R', 'Standart boy, ≈ 9 – 11 kg·cm; robot kolu için. 1 – 2,5 A çekebilir, ayrı kaynak şart.'],
      ['FS90R / sürekli dönen servo', 'Konum yerine hız ve yön kontrolü; küçük tekerlekli robotlar için.'],
      ['Step motor + sürücü', 'Kapalı çevrim yok ama sınırsız dönüş ve tekrarlanabilir konum; daha karmaşık sürme.'],
    ],
    sim: 'Simülatör servoyu bağlı karttan gelen açı komutuyla (Servo kütüphanesi) ya da 40 – 60 Hz’lik PWM darbesinin genişliğinden (0,5 ms = 0°, 2,5 ms = 180°) hedef açıyı hesaplayarak çözer; mil 600 °/s hızla (0,1 s / 60°) hedefe gider. Besleme 4 V’un altındaysa servo hareket etmez ve 0,5 – 4 V aralığında uyarı verilir. Akım hareket sırasında 160 mA, dururken 8 mA kabul edilir. Tork, yük, kilitlenme akımı, ölü bant ve dişli boşluğu modellenmez.',
  },
  lcd: {
    overview: [
      'Bu modül, HD44780 uyumlu denetleyicili 16×2 (ya da 20×4) karakter LCD ile arkasına lehimlenmiş PCF8574 I2C genişletici kartından oluşur. Normalde bir HD44780 ekranı en az 6 veri/kontrol hattı ister; PCF8574 bu hatları 8 bitlik bir I2C port üzerinden sürer, böylece ekran yalnızca 4 kabloyla (VCC, GND, SDA, SCL) bağlanır. Ekran 4 bit kipte çalıştırılır: her karakter iki yarım bayt olarak gönderilir.',
      'Her karakter 5 × 8 noktalı bir hücreye çizilir. Denetleyicinin içinde ASCII harfler, rakamlar ve bazı Japonca karakterlerin bulunduğu bir karakter ROM’u ve kullanıcının tanımlayabileceği 8 özel karakter (CGRAM) vardır; Türkçe ç, ğ, ı, ö, ş, ü harfleri ROM’da yoktur, özel karakter olarak tanımlanmaları gerekir. Arka ışık genellikle beyaz ya da sarı-yeşil LED’dir ve I2C kartındaki bir transistör ve jumper üzerinden açılıp kapatılır; kontrast, karttaki mavi trimpotla ayarlanır.',
      'I2C adresi PCF8574’ün A0 – A2 adres uçlarıyla belirlenir. Kartta bu uçlar pull-up dirençleriyle 1’e çekilir, bu yüzden PCF8574 kullanan modüllerin varsayılan adresi 0x27, PCF8574A kullananlarınki 0x3F’tir. Adres pedleri lehimle köprülenerek aynı hatta 8 ekrana kadar bağlanabilir. Kullanım alanları: sensör değerlerini göstermek, menü arayüzleri, saat, termostat ve sayaç projeleri.',
    ],
    specsMore: [
      ['Karakter boyutu', '5 × 8 nokta'],
      ['Özel karakter', '8 adet (CGRAM)'],
      ['Satır başlangıç adresleri', '16×2: 0x00, 0x40 · 20×4: 0x00, 0x40, 0x14, 0x54'],
    ],
    absmax: [
      ['Besleme gerilimi', '−0,3 … +7,0 V (HD44780 ve PCF8574)'],
      ['Giriş gerilimi (SDA, SCL)', '−0,5 … VCC + 0,5 V'],
      ['Çalışma sıcaklığı', '0 … +50 °C (standart sıvı kristal)'],
      ['Arka ışık LED akımı', '≈ 30 – 60 mA (modele göre)'],
    ],
    elec: [
      ['Besleme gerilimi', '—', '4,5', '5,0', '5,5', 'V'],
      ['Mantık akımı', 'arka ışık kapalı', '—', '1,5', '3', 'mA'],
      ['Toplam akım', 'arka ışık açık', '—', '≈ 25', '≈ 40', 'mA'],
      ['I2C saat frekansı', 'PCF8574', '—', '—', '100', 'kHz'],
      ['Ekranı silme süresi (clear)', '—', '—', '1,52', '—', 'ms'],
      ['Karakter yazma süresi', '—', '—', '37', '—', 'µs'],
    ],
    package: [
      ['Modül (16×2)', '80 × 36 × ≈ 20 mm (I2C kartıyla)'],
      ['Görünür alan (16×2)', '64,5 × 16 mm'],
      ['Montaj delikleri', '4 × Ø2,5 mm, 75 × 31 mm aralık'],
      ['I2C konnektörü', '4 pin 2,54 mm: GND, VCC, SDA, SCL'],
    ],
    formulas: [
      { name: 'PCF8574 adresi', expr: 'adres = 0x20 + (A2·4 + A1·2 + A0)', note: 'PCF8574A’da taban 0x38’dir. Köprülenmemiş ped = 1.' },
      { name: 'DDRAM adresi', expr: 'adres = satır_başı + sütun', note: '16×2’de 2. satır 0x40’ta başlar; setCursor bunu hesaplar.' },
      { name: 'Arka ışık direnci', expr: 'R = (VCC − VLED) / ILED', note: 'Kartta genellikle hazır gelir; dışarıdan LED sürülürse gerekir.' },
      { name: 'Ekran kapasitesi', expr: 'karakter = sütun · satır', note: '16×2 = 32, 20×4 = 80 karakter.' },
    ],
    example: {
      title: 'A0 pedi köprülenmiş ekranın I2C adresi ve satır adresi',
      given: ['Genişletici: PCF8574 (taban 0x20)', 'A0 lehimle GND’ye köprülenmiş, A1 ve A2 açık', 'Ekran 20×4; imleç 3. satır, 5. sütuna gidecek'],
      steps: [
        'Açık pedler pull-up ile 1’dir: A2 = 1, A1 = 1, A0 = 0.',
        'Adres = 0x20 + (1·4 + 1·2 + 0) = 0x20 + 6 = 0x26.',
        '20×4 ekranda 3. satırın (satır 2) başlangıç adresi 0x14’tür; 5. sütun (sütun 4) için 0x14 + 4 = 0x18.',
        'Kodda LiquidCrystal_I2C lcd(0x26, 20, 4) ve lcd.setCursor(4, 2) yazılır; kütüphane DDRAM adresini kendisi hesaplar.',
      ],
      result: 'I2C adresi 0x26; imleç DDRAM adresi 0x18.',
    },
    code: {
      lang: 'cpp',
      title: 'Sıcaklığı LCD’ye yazdırmak (LiquidCrystal_I2C)',
      src: `#include "Wire.h"
#include "LiquidCrystal_I2C.h"
LiquidCrystal_I2C lcd(0x27, 16, 2);   // adres, sütun, satır

void setup() {
  lcd.init();
  lcd.backlight();
  lcd.setCursor(0, 0);
  lcd.print("Sicaklik:");
}

void loop() {
  float t = analogRead(A0) * 500.0 / 1023.0;   // LM35
  lcd.setCursor(0, 1);
  lcd.print(t, 1);
  lcd.print(" C   ");     // eski karakterleri sil
  delay(500);
}`,
    },
    test: [
      'Yalnız VCC ve GND’yi bağla: arka ışık yanmalı ve kontrast trimpotu çevrildiğinde üst satırda 16 dolu kutu görünmeli. Görünmüyorsa trimpotu iki yöne de sonuna kadar çevir.',
      'SDA/SCL’yi bağla ve bir I2C tarayıcı çalıştır; 0x27 ya da 0x3F (veya köprülenen adres) bulunmalı.',
      'Multimetreyle SDA ve SCL’nin boşta ≈ VCC’de olduğunu doğrula (kart üstü 4,7 – 10 kΩ pull-up).',
      'Ekran çalışıyor ama bazı noktalar yanmıyorsa ekran ile I2C kartı arasındaki 16 pinlik lehimleri kontrol et.',
    ],
    trouble: [
      ['Arka ışık yanıyor ama yazı yok', 'Kontrast ayarı yanlış (trimpotu çevir) ya da adres hatalı (0x27 yerine 0x3F dene; I2C tarayıcı kullan).'],
      ['Yalnız üst satırda dolu kutular var', 'Ekran başlatılmamış: lcd.init() / begin() çağrılmamış, SDA/SCL ters ya da bağlı değil.'],
      ['Anlamsız karakterler çıkıyor', 'Kablo uzun ya da temassız, I2C hızı yüksek. Kabloyu kısalt, 100 kHz kullan, beslemeyi kontrol et.'],
      ['Eski yazının parçaları kalıyor', 'Kısa sayı uzun sayının üstüne yazılıyor. Sonuna boşluk ekle ya da satırı önce boşluklarla sil (clear() yavaştır).'],
      ['Arka ışık yanmıyor', 'Karttaki LED jumper’ı takılı değil ya da kodda backlight() çağrılmamış.'],
    ],
    equiv: [
      ['Paralel bağlı 16×2 LCD (LiquidCrystal)', 'I2C kartı yok: 6 pin (RS, E, D4 – D7) gerekir ama genişletici gecikmesi yoktur.'],
      ['20×4 I2C LCD', '4 satır × 20 karakter; aynı kütüphane ve adresler.'],
      ['SSD1306 OLED 128×64', 'Grafik çizebilir, kontrast ayarı ve arka ışık yok, daha küçük ve az akım çeker.'],
      ['TM1637 4 haneli gösterge', 'Yalnız sayı ve birkaç harf; uzaktan çok daha iyi okunur.'],
    ],
    sim: 'Simülatör LCD’yi bağlı kartın I2C pinleriyle (SDA/SCL) eşleştirir; kart LiquidCrystal_I2C ile aynı adrese (0x27 ya da 0x3F) ve 16×2 / 20×4 boyutuna yazdığında karakterler ekranda gösterilir. Besleme 3 V’un altındaysa ekran boştur; SDA/SCL bir kartın I2C pinlerine bağlı değilse uyarı verilir ve kod içinde adres bulunamazsa seri monitöre bilgi yazılır. Akım arka ışık açıkken 25 mA, kapalıyken 2 mA kabul edilir. Kontrast trimpotu, özel karakterler (createChar), imleç ve yanıp sönme gösterimi, zamanlama gecikmeleri ve I2C protokolünün kendisi modellenmez.',
  },
  hcsr04: {
    overview: [
      'HC-SR04, iki ultrasonik dönüştürücüden (biri verici T, diğeri alıcı R) ve bunları süren küçük bir denetleyici devreden oluşan mesafe ölçme modülüdür. TRIG ucuna en az 10 µs’lik bir darbe verilince verici 40 kHz’lik 8 periyotluk bir ses paketi yayar; modül ECHO ucunu HIGH yapar ve yankı alıcıya dönene kadar HIGH tutar. ECHO darbesinin süresi, sesin cisme gidip gelme süresidir; mesafe bu sürenin yarısının ses hızıyla çarpımıdır.',
      'Ses havada 20 °C’de ≈ 343 m/s hızla yayılır; 1 cm’lik mesafe gidiş-dönüşte ≈ 58 µs’ye karşılık gelir, bu yüzden pratikte cm = µs / 58 kullanılır. Ses hızı sıcaklıkla değiştiği için (≈ 0,6 m/s/°C) hassas ölçümlerde sıcaklık düzeltmesi yapılır. Modülün ölçüm konisi ≈ 15°’dir; küçük, yumuşak (kumaş, sünger) ya da eğik yüzeyler yankıyı geri göndermeyebilir ve okunan değer sıçrar.',
      'Modül 5 V ile çalışır ve ECHO çıkışı 5 V seviyesindedir; 3,3 V’luk kartlarda (ESP32, Raspberry Pi, Pico) ECHO ucuna gerilim bölücü konmalıdır. Ardışık ölçümler arasında en az ≈ 60 ms beklenmelidir; yoksa önceki paketin geç gelen yankıları yeni ölçümü bozar. Tipik projeler: park sensörü, engelden kaçan robot, su deposu seviyesi, kapı önü algılama.',
    ],
    specsMore: [
      ['Ölçüm açısı', '≈ 15°'],
      ['Tetik darbesi', '≥ 10 µs TTL'],
      ['Ölçüm periyodu', '≥ 60 ms önerilir'],
    ],
    absmax: [
      ['Besleme gerilimi', '≈ 5,5 V (5 V anma)'],
      ['TRIG giriş gerilimi', '0 … VCC'],
      ['Çalışma sıcaklığı', '≈ −15 … +70 °C'],
      ['ECHO çıkışı', '5 V seviyesi: 3,3 V girişlere doğrudan bağlanmaz'],
    ],
    elec: [
      ['Besleme gerilimi', '—', '4,5', '5,0', '5,5', 'V'],
      ['Çalışma akımı', '5 V', '—', '15', '—', 'mA'],
      ['Ölçüm aralığı', 'düz, sert yüzey', '2', '—', '400', 'cm'],
      ['Ultrason frekansı', '—', '—', '40', '—', 'kHz'],
      ['ECHO darbe süresi', '2 – 400 cm', '≈ 116', '—', '≈ 23 200', 'µs'],
      ['Çözünürlük', '—', '—', '≈ 3', '—', 'mm'],
    ],
    package: [
      ['Kart', '45 × 20 mm, dönüştürücülerle ≈ 15 mm yükseklik'],
      ['Dönüştürücüler', '2 × Ø16 mm, merkezler arası ≈ 26 mm'],
      ['Pinler', '4 pin 2,54 mm: VCC, TRIG, ECHO, GND'],
      ['Montaj delikleri', '4 × Ø1,8 mm'],
    ],
    formulas: [
      { name: 'Mesafe', expr: 'd = c · t / 2', note: 't: ECHO darbe süresi, c: ses hızı; yarısı gidiş yoludur.' },
      { name: 'Pratik dönüşüm', expr: 'd [cm] ≈ t [µs] / 58', note: '20 °C civarı için; inç için t / 148.' },
      { name: 'Ses hızı', expr: 'c ≈ 331,3 + 0,606 · T  [m/s]', note: 'T: hava sıcaklığı (°C).' },
      { name: 'ECHO bölücüsü (3,3 V kart)', expr: 'Vçıkış = 5 · R2 / (R1 + R2)', note: 'R1 = 1 kΩ, R2 = 2 kΩ → 3,33 V.' },
    ],
    example: {
      title: 'ECHO süresinden mesafe ve sıcaklık hatası',
      given: ['Ölçülen ECHO darbesi: 2900 µs', 'Hava sıcaklığı: 20 °C, karşılaştırma için 0 °C', 'Pratik formül: cm = µs / 58'],
      steps: [
        '20 °C’de ses hızı: c = 331,3 + 0,606 · 20 ≈ 343,4 m/s.',
        'Mesafe: d = 343,4 · 0,0029 / 2 ≈ 0,498 m ≈ 49,8 cm. Pratik formül 2900 / 58 = 50,0 cm verir.',
        'Aynı darbe 0 °C’de: d = 331,3 · 0,0029 / 2 ≈ 48,0 cm. Sıcaklık düzeltmesi yapılmazsa ≈ 2 cm (%4) hata oluşur.',
        '400 cm’lik en uzak hedef için darbe ≈ 400 · 58 = 23 200 µs’dir; pulseIn zaman aşımı 30 000 µs seçilirse menzil dışı 0 döner.',
      ],
      result: '≈ 49,8 cm (20 °C); sıcaklık 20 °C saparsa ölçüm ≈ %4 kayar.',
    },
    code: {
      lang: 'cpp',
      title: 'pulseIn ile mesafe ölçümü',
      src: `const int TRIG = 9;
const int ECHO = 10;

void setup() {
  pinMode(TRIG, OUTPUT);
  pinMode(ECHO, INPUT);
  Serial.begin(9600);
}

void loop() {
  digitalWrite(TRIG, LOW);
  delayMicroseconds(2);
  digitalWrite(TRIG, HIGH);       // 10 µs tetik darbesi
  delayMicroseconds(10);
  digitalWrite(TRIG, LOW);
  long sure = pulseIn(ECHO, HIGH, 30000);   // µs, 30 ms zaman aşımı
  if (sure == 0) Serial.println("Menzil disi");
  else {
    Serial.print(sure / 58.0);
    Serial.println(" cm");
  }
  delay(100);                     // yankılar sönsün
}`,
    },
    test: [
      'Modülü 5 V ile besle: akım ≈ 15 mA olmalı. Telefon kamerasıyla bakmak işe yaramaz (ultrason görünmez); verici çalışırken kulağa yakın tutunca çok hafif bir tıkırtı duyulabilir.',
      'Modülü düz bir duvara dik olarak 50 cm uzağa koy; ölçüm 48 – 52 cm arasında ve kararlı olmalı.',
      'Osiloskobun bir kanalı TRIG’e, diğeri ECHO’ya: 10 µs tetikten ≈ 0,5 ms sonra ECHO HIGH olmalı ve süresi mesafeyle orantılı değişmeli.',
      'Önüne hiçbir şey koymadan ölç: ECHO ≈ 38 ms HIGH kalıp düşer (menzil dışı) ya da 0 okunur.',
    ],
    trouble: [
      ['Hep 0 okunuyor', 'TRIG/ECHO pinleri ters ya da besleme 5 V değil. 3,3 V’ta birçok HC-SR04 çalışmaz; 5 V ver, ECHO’ya bölücü koy.'],
      ['Değerler rastgele sıçrıyor', 'Ölçümler arası süre çok kısa (≥ 60 ms bekle), hedef küçük ya da eğik. Birkaç ölçümün ortancasını (medyan) al.'],
      ['Yakın mesafede yanlış ölçüm', '2 cm’den yakın cisimler ölçülemez; vericiden alıcıya doğrudan sızan ses yankı sanılır.'],
      ['ESP32 / Raspberry Pi girişi ısınıyor ya da bozuldu', 'ECHO 5 V verir. 1 kΩ / 2 kΩ gerilim bölücü ya da seviye dönüştürücü kullan.'],
      ['Birden fazla sensör birbirini bozuyor', 'Aynı anda tetiklenen sensörler birbirinin yankısını duyar; sırayla ve aralarında ≥ 60 ms bekleyerek tetikle.'],
    ],
    equiv: [
      ['HC-SR04P / RCWL-1601', '3 – 5,5 V ile çalışır, ECHO besleme seviyesindedir; 3,3 V kartlar için doğrudan uygun.'],
      ['JSN-SR04T', 'Su geçirmez tek dönüştürücülü kafa; en kısa mesafe ≈ 20 – 25 cm, araç park sensörü ve depo seviyesi.'],
      ['VL53L0X (ToF lazer)', 'Işıkla uçuş süresi ölçer: ≈ 2 m’ye kadar, dar ışın, I2C; yumuşak yüzeylerde daha güvenilir.'],
      ['Sharp GP2Y0A21 (IR)', '10 – 80 cm analog çıkış; hızlı ama doğrusal olmayan eğri.'],
    ],
    sim: 'Simülatör HC-SR04’ü VCC–GND arasında 15 mA’lik bir yük olarak çözer. pulseIn() (ya da gpiozero DistanceSensor) ECHO pinini okuduğunda, modül en az 4 V ile besleniyor ve TRIG bir kart pinine bağlıysa “Engel mesafesi” ayarından süre = mesafe · 58,2 µs döndürülür; 400 cm’nin ötesi ya da eksik bağlantı 0 verir. ECHO darbesi devrede besleme gerilimiyle (5 V) görünür: 3,3 V’luk karta doğrudan bağlanırsa güvenlik modu uyarır, 1 kΩ / 2 kΩ bölücü ya da seviye dönüştürücü üzerinden de okunur. TRIG darbesinin süresi, ses hızının sıcaklığa bağlılığı, ölçüm konisi, yankı kaybı ve ölçümler arası bekleme gereği modellenmez.',
  },
  dht11: {
    overview: [
      'DHT11, kapasitif (ya da dirençli) bir nem algılayıcı ile bir NTC termistörü ve bunları ölçüp sayısal veriye çeviren 8 bitlik bir denetleyiciyi tek mavi gövdede toplayan düşük maliyetli bir sensördür. Sonucu tek bir veri hattı üzerinden, Aosong’un kendine özgü tek telli protokolüyle gönderir (Dallas 1-Wire ile uyumlu değildir). Modül kartında veri hattı için 10 kΩ pull-up ve bir kondansatör hazır bulunur.',
      'Okuma şöyle olur: mikrodenetleyici hattı en az 18 ms LOW tutar ve bırakır; sensör 80 µs LOW ve 80 µs HIGH ile yanıt verir, ardından 40 bit gönderir. Her bit 50 µs’lik bir LOW ile başlar; ardından gelen HIGH ≈ 26 – 28 µs ise 0, ≈ 70 µs ise 1’dir. 40 bit sırasıyla nem tamsayı, nem ondalık, sıcaklık tamsayı, sıcaklık ondalık ve sağlama (ilk dört baytın toplamının düşük 8 biti) baytlarıdır. DHT11’in çözünürlüğü 1 °C ve %1 bağıl nemdir.',
      'Simülatörde model seçeneğiyle DHT22 (AM2302, beyaz gövde) de seçilebilir: −40 … +80 °C aralığı, ±0,5 °C doğruluk, 0,1 çözünürlük ve 0 – %100 nem ölçer; buna karşılık en az 2 saniyede bir okunabilir. İki sensör de yavaştır (nem tepki süresi saniyeler mertebesindedir) ve hızlı değişimleri izlemek için uygun değildir. Kullanım alanları: hava istasyonu, sera ve terrarium kontrolü, nem alıcı ve havalandırma otomasyonu.',
    ],
    specsMore: [
      ['Çözünürlük', 'DHT11: 1 °C, %1 · DHT22: 0,1 °C, %0,1'],
      ['Veri biçimi', '40 bit: nem (16) + sıcaklık (16) + sağlama (8)'],
    ],
    absmax: [
      ['Besleme gerilimi', 'DHT11: 5,5 V · DHT22: 6 V'],
      ['Çalışma sıcaklığı', 'DHT11: 0 … 50 °C · DHT22: −40 … +80 °C'],
      ['Yoğuşma', 'Sensör yüzeyinde su yoğuşması nem elemanını kalıcı olarak saptırır'],
      ['Kimyasal buhar', 'Çözücü, amonyak ve asit buharları nem filmini bozar'],
    ],
    elec: [
      ['Besleme gerilimi', '—', '3,0', '5,0', '5,5', 'V'],
      ['Ölçüm akımı', 'okuma sırasında', '0,5', '—', '2,5', 'mA'],
      ['Bekleme akımı', '—', '100', '—', '150', 'µA'],
      ['Nem aralığı (DHT11)', '25 °C', '20', '—', '90', '%RH'],
      ['Nem doğruluğu (DHT11)', '25 °C', '—', '±5', '—', '%RH'],
      ['Sıcaklık doğruluğu (DHT11)', '0 … 50 °C', '—', '±2', '—', '°C'],
      ['Örnekleme aralığı', 'DHT11 / DHT22', '1 / 2', '—', '—', 's'],
    ],
    package: [
      ['DHT11 gövdesi', '15,5 × 12 × 5,5 mm, mavi'],
      ['DHT22 gövdesi', '25 × 15 × 7,7 mm, beyaz'],
      ['Modül pinleri', '3 pin 2,54 mm: VCC, DATA, GND (çıplak sensörde 4 pin, 3. pin boş)'],
      ['Veri kablosu', '5 V ile 20 m’ye kadar (pull-up değeri kısaltılarak)'],
    ],
    formulas: [
      { name: 'DHT11 değeri', expr: 'RH = bayt0 · %1   ·   T = bayt2 + bayt3 · 0,1', note: 'DHT11’de ondalık baytlar çoğunlukla 0’dır.' },
      { name: 'DHT22 değeri', expr: 'RH = (b0·256 + b1) / 10   ·   T = ((b2 & 0x7F)·256 + b3) / 10', note: 'b2’nin en üst biti 1 ise sıcaklık negatiftir.' },
      { name: 'Sağlama', expr: 'b4 = (b0 + b1 + b2 + b3) & 0xFF', note: 'Eşleşmezse okuma atılır.' },
      { name: 'Çiy noktası (Magnus)', expr: 'γ = ln(RH/100) + a·T/(b+T)   ·   Td = b·γ / (a − γ)', note: 'a = 17,62, b = 243,12 °C.' },
    ],
    example: {
      title: 'DHT22 verisini çözmek ve çiy noktası',
      given: ['Gelen baytlar: 0x02 0x92 0x01 0x0A 0x9F', 'Magnus sabitleri: a = 17,62, b = 243,12 °C', 'Karşılaştırma: DHT11’den 24 °C, %45 okunmuş'],
      steps: [
        'Nem: 0x0292 = 658 → 65,8 %RH. Sıcaklık: 0x010A = 266 → 26,6 °C (üst bit 0, pozitif).',
        'Sağlama: 0x02 + 0x92 + 0x01 + 0x0A = 0x9F; gelen beşinci baytla aynı, okuma geçerli.',
        'DHT11 okuması için çiy noktası: γ = ln(0,45) + 17,62 · 24 / (243,12 + 24) ≈ 0,784.',
        'Td = 243,12 · 0,784 / (17,62 − 0,784) ≈ 11,3 °C. Yüzey sıcaklığı bunun altına inerse yoğuşma olur.',
      ],
      result: 'DHT22: 26,6 °C, %65,8 (sağlama doğru); 24 °C / %45 havanın çiy noktası ≈ 11,3 °C.',
    },
    code: {
      lang: 'python',
      title: 'Raspberry Pi Pico / ESP32 (MicroPython dht modülü)',
      src: `import dht
from machine import Pin
import time

sensor = dht.DHT11(Pin(15))     # DHT22 için dht.DHT22

while True:
    try:
        sensor.measure()
        t = sensor.temperature()
        h = sensor.humidity()
        print("Sicaklik:", t, "C  Nem:", h, "%")
    except OSError as e:
        print("Okuma hatasi:", e)
    time.sleep(2)               # DHT11: >= 1 s, DHT22: >= 2 s`,
    },
    test: [
      'VCC–GND arasına 3,3 – 5 V ver; modül LED’i (varsa) yanmalı, akım bekleme sırasında 1 mA’in altında olmalı.',
      'DATA hattı boşta pull-up ile VCC’de olmalı; 0 V okunuyorsa hat kısa devre ya da sensör bozuk.',
      'Örnek kodu çalıştır ve sensöre hafifçe nefes ver: nem birkaç saniyede belirgin yükselmeli, sonra yavaşça düşmeli.',
      'Sıcaklığı bilinen bir termometreyle karşılaştır: DHT11 ±2 °C, DHT22 ±0,5 °C içinde olmalı.',
    ],
    trouble: [
      ['Okuma hep başarısız (isnan() doğru / ETIMEDOUT)', 'DATA yanlış pine bağlı, pull-up yok (çıplak sensörde 10 kΩ ekle) ya da kodda yanlış model (DHT11/DHT22) seçili.'],
      ['Arada bir okuma hatası', 'Çok sık okunuyor (DHT11 ≥ 1 s, DHT22 ≥ 2 s bekle) ya da kesmeler zamanlamayı bozuyor. Hatalı okumayı atla, sonrakini bekle.'],
      ['Sıcaklık gerçek değerden yüksek', 'Sensör kartın ya da regülatörün ısısından etkileniyor. Kablo ile uzaklaştır, kutu içinde havalandır.'],
      ['Nem hep %95 ya da hiç değişmiyor', 'Sensör yoğuşmaya maruz kalmış ya da kirlenmiş. Kurut (≈ 50 °C’de birkaç saat), sonra yeniden nemlendirme gerekebilir.'],
      ['3,3 V’ta uzun kabloyla çalışmıyor', 'Gerilim düşümü ve kapasitans; kabloyu kısalt ya da 5 V ile besleyip veri hattını seviye dönüştür.'],
    ],
    equiv: [
      ['DHT22 / AM2302', 'Daha geniş aralık ve doğruluk, 0,1 çözünürlük; daha pahalı, 2 s örnekleme.'],
      ['SHT31 / SHT40 (Sensirion)', 'I2C, ±0,2 °C ve ±%2 RH, hızlı ve kararlı; ciddi ölçüm projeleri için.'],
      ['BME280 (Bosch)', 'Sıcaklık + nem + basınç tek çipte, I2C/SPI; hava istasyonu için ideal.'],
      ['AHT20 / AHT10', 'Ucuz I2C sensör; DHT11’den daha doğru, protokol zamanlama sorunu yok.'],
    ],
    sim: 'Simülatör DHT11’i VCC–GND arasında 1 mA’lik bir yük olarak çözer. Arduino DHT kütüphanesi ya da MicroPython dht / adafruit_dht modülü DATA pinine bağlı ve en az 3 V ile beslenen sensörü bulursa, ayarlanan sıcaklık ve nem doğrudan döndürülür: DHT11 modelinde tam sayıya, DHT22’de 0,1’e yuvarlanır; bulunamazsa sayı olmayan bir değer (isnan() ile yakalanır; MicroPython’da ETIMEDOUT hatası) döner. Tek telli protokolün zamanlaması, pull-up gereği, örnekleme aralığı sınırı, ölçüm hatası, tepki gecikmesi ve modele göre farklı ölçüm aralıkları (ayar her iki model için −10 … 50 °C) modellenmez; computeHeatIndex sıcaklığı aynen döndürür.',
  },
  pir: {
    overview: [
      'HC-SR501, insan ve hayvan vücudunun yaydığı kızılötesi ışınımdaki değişimi algılayan pasif bir hareket sensörüdür; kendisi ışık yaymaz. Kartın üstünde iki yarıdan oluşan piroelektrik bir algılayıcı (RE200B ya da benzeri), beyaz kubbe biçimli bir Fresnel merceği, BISS0001 sinyal işleme entegresi ve 3,3 V regülatör bulunur. Piroelektrik kristal yalnızca ısı ışınımı değiştiğinde gerilim üretir; sabit duran sıcak bir cisim algılanmaz.',
      'Fresnel merceği görüş alanını birçok küçük bölgeye ayırır. Bir kişi bu bölgeler arasında hareket edince algılayıcının iki yarısı sırayla farklı ışınım alır ve birbirine ters bağlı yarılar arasında küçük bir fark sinyali oluşur. BISS0001 bu sinyali yükseltir, eşikle karşılaştırır ve çıkışı belirli bir süre HIGH (≈ 3,3 V) tutar. Kart üstündeki iki trimpot algılama mesafesini (≈ 3 – 7 m) ve tutma süresini (≈ 3 s – 5 dk) ayarlar; bir jumper, tekrar tetiklenebilir (H) ya da tek tetik (L) kipini seçer.',
      'Çıkış LOW’a döndükten sonra ≈ 2,5 s boyunca yeni tetik kabul edilmez (bloke süresi). Açılışta sensörün ortam ısısına uyum sağlaması için ≈ 30 – 60 s beklemek gerekir; bu sürede sahte tetikler görülebilir. Güneş ışığı, sıcak hava akımı (kalorifer, klima) ve hızlı sıcaklık değişimleri yanlış alarm verebilir. Kullanım alanları: hırsız alarmı, merdiven ve koridor otomatik aydınlatması, enerji tasarrufu için oda doluluk algılama.',
    ],
    specsMore: [
      ['Tutma süresi (gerçek modül)', '≈ 3 s – 5 dk (Tx trimpotu)'],
      ['Bloke süresi', '≈ 2,5 s'],
      ['Tetik kipi', 'H: tekrar tetiklenebilir · L: tek tetik (jumper)'],
    ],
    absmax: [
      ['Besleme gerilimi', '20 V DC'],
      ['Çalışma sıcaklığı', '≈ −15 … +70 °C'],
      ['Çıkış yükü', 'Birkaç mA; röle ya da lamba için transistör kullan'],
      ['Ters besleme', 'Korumasız modellerde regülatörü bozar'],
    ],
    elec: [
      ['Besleme gerilimi', '—', '4,5', '5', '20', 'V'],
      ['Bekleme akımı', '—', '—', '≈ 50', '≈ 65', 'µA'],
      ['Çıkış HIGH gerilimi', 'hareket', '—', '3,3', '—', 'V'],
      ['Çıkış LOW gerilimi', 'hareket yok', '—', '0', '—', 'V'],
      ['Algılama mesafesi', 'Sx trimpotu', '3', '—', '7', 'm'],
      ['Görüş açısı', '—', '—', '≈ 110', '—', '°'],
    ],
    package: [
      ['Kart', '32 × 24 mm'],
      ['Mercek', 'Ø23 mm Fresnel kubbe (çıkarılabilir)'],
      ['Pinler', '3 pin 2,54 mm: VCC, OUT, GND (merceğin altında etiketli)'],
    ],
    formulas: [
      { name: 'Pil ömrü', expr: 't ≈ C / Iort', note: 'Bekleme akımı çok düşük olduğu için ömrü pilin kendi kendine boşalması belirler.' },
      { name: 'Ortalama akım', expr: 'Iort = Ibekleme + Iyük · (taktif / ttoplam)', note: 'Çıkışa bağlı LED/röle çoğu zaman bekleme akımından baskındır.' },
      { name: 'Algılama alanı', expr: 'genişlik ≈ 2 · d · tan(θ / 2)', note: 'θ ≈ 110°: 5 m uzakta ≈ 14 m genişlik.' },
      { name: 'Çıkış LED direnci', expr: 'R = (3,3 − Vf) / I', note: 'Çıkış zayıftır; 2 – 5 mA ile sınırla.' },
    ],
    example: {
      title: '3 × AA pil ile çalışan hareket algılayıcının bekleme ömrü',
      given: ['Pil: 3 × AA (4,5 V), kapasite ≈ 2000 mAh', 'HC-SR501 bekleme akımı: ≈ 50 µA', 'Çıkışta yük yok (yalnız bir mikrodenetleyiciyi uyandırıyor)'],
      steps: [
        'Teorik süre: t = 2000 mAh / 0,05 mA = 40 000 saat.',
        'Yıl olarak: 40 000 / (24 · 365) ≈ 4,6 yıl.',
        'Alkalin pillerin kendi kendine boşalması yılda ≈ %2 – 3 olduğundan pratik ömür ≈ 3 – 4 yıl beklenir.',
        'Not: 4,5 V, modülün 4,5 V alt sınırındadır; piller yorulunca sensör kararsızlaşır. Regülatör atlanıp 3,3 V ile beslemek bir çözümdür.',
      ],
      result: 'Yalnız sensör için ≈ 4,6 yıl teorik, ≈ 3 – 4 yıl pratik bekleme ömrü.',
    },
    code: {
      lang: 'cpp',
      title: 'Hareketle 30 saniye yanan lamba (millis ile)',
      src: `const int PIR = 2;
const int ROLE = 8;                 // lamba rölesi
const unsigned long SURE = 30000;   // 30 s
unsigned long son = 0;

void setup() {
  pinMode(PIR, INPUT);
  pinMode(ROLE, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  if (digitalRead(PIR) == HIGH) {
    son = millis();                  // her harekette süreyi yenile
    Serial.println("Hareket!");
  }
  digitalWrite(ROLE, millis() - son < SURE ? HIGH : LOW);
  delay(50);
}`,
    },
    test: [
      'Modülü 5 V ile besle ve 60 s bekle; bu sürede çıkış rastgele değişebilir.',
      'Multimetreyi OUT–GND arasına bağla; elini 1 – 2 m uzakta sallayınca ≈ 3,3 V, hareketsiz kalınca tutma süresi bitince 0 V okunmalı.',
      'Tutma süresi trimpotunu en aza al (saat yönünün tersi) ve süreyi kronometreyle ölç: ≈ 3 s olmalı.',
      'Çıkış hiç değişmiyorsa merceği çıkarıp algılayıcının kirli ya da çatlak olmadığını kontrol et; besleme 4,5 V’un altına düşmemeli.',
    ],
    trouble: [
      ['Sürekli tetikleniyor', 'Açılış ısınması bitmemiş, sensör ısı kaynağına (kalorifer, güneş) bakıyor ya da besleme gürültülü. Konumu değiştir, beslemeye 100 µF koy, Sx’i azalt.'],
      ['Hiç algılamıyor', 'Besleme 4,5 V’un altında (USB 5 V kabloda düşebilir), çıkış pini yanlış ya da hareket sensöre doğru (bölgeleri kesmeden) yapılıyor. Yanlamasına yürüyerek dene.'],
      ['Çıkış çok uzun süre HIGH kalıyor', 'Tx trimpotu yüksek ya da H kipinde sürekli yeniden tetikleniyor. Trimpotu azalt, L kipini dene.'],
      ['Wi-Fi modülü yanında sahte tetik', 'ESP8266/ESP32 radyo darbeleri BISS0001’i etkiler. Araya mesafe koy, besleme hattını süzgeçle.'],
      ['Röleyi doğrudan sürmüyor', 'Çıkış zayıf ve 3,3 V’tur; NPN transistör ya da röle modülü kullan.'],
    ],
    equiv: [
      ['AM312 (mini PIR)', 'Çok küçük, 2,7 – 12 V, ≈ 2 s sabit tutma, ayar yok; pilli projeler için.'],
      ['HC-SR505', 'Küçük gövdeli, ≈ 8 s sabit tutma, ≈ 3 m menzil.'],
      ['RCWL-0516 (mikrodalga radar)', 'Doppler radar: plastik/ince duvar arkasından görür, ısıdan etkilenmez; daha fazla yanlış tetik.'],
      ['LD2410 (24 GHz mmWave)', 'Hareketsiz oturan insanı bile (nefes) algılar; UART ile ayarlanır.'],
    ],
    sim: 'Simülatör PIR’ı VCC–GND arasında 50 µA’lik bir yük ve OUT ucunda 100 Ω iç dirençli 3,3 V’luk bir kaynak (Norton eşdeğeri) olarak çözer. “Hareket var” işaretliyken her adımda tutma süresi (ayar: 0,5 – 10 s) yeniden başlar; besleme 4,5 V’un altındaysa çıkış LOW kalır. Açılış ısınma süresi, bloke süresi, H/L tetik kipi, mesafe ve açı ayarı, sahte tetik kaynakları ve gerçek modülün dakikalara varan tutma süreleri modellenmez.',
  },
  neopixel: {
    overview: [
      'NeoPixel, Adafruit’in WS2812B (ve benzeri) adreslenebilir RGB LED’ler için kullandığı addır. Her 5050 boyutlu LED paketinin içinde kırmızı, yeşil ve mavi yongaların yanında küçük bir sürücü entegre bulunur: bu entegre veri hattından gelen 24 bitlik renk bilgisini alır, her renk için 8 bitlik (256 kademeli) PWM üretir ve sabit akımla (renk başına ≈ 12 – 20 mA) LED’leri sürer. LED’ler DIN → DOUT ile zincirlenir; tek bir pinle yüzlerce LED ayrı ayrı denetlenebilir.',
      'Veri, 800 kHz’lik tek telli bir protokolle gönderilir: her bit 1,25 µs sürer; 0 biti ≈ 0,4 µs HIGH + 0,85 µs LOW, 1 biti ≈ 0,8 µs HIGH + 0,45 µs LOW’dur. İlk LED ilk 24 biti (G, R, B sırasıyla) kendine alır, kalanı DOUT’tan sonrakine aktarır. Hat ≥ 50 µs (yeni sürümlerde ≥ 280 µs) LOW kalınca tüm LED’ler yeni rengi aynı anda gösterir. Bu zamanlama çok sıkı olduğu için kütüphaneler veri gönderirken kesmeleri kısa süre kapatır.',
      'En önemli tasarım konusu güçtür: tam beyazda her LED ≈ 60 mA çeker; 60 LED’lik 1 m’lik şerit 3,6 A’e ulaşır. Bu akım kart 5 V pininden ya da USB’den çekilemez; ayrı bir 5 V kaynak, kaynak çıkışına 1000 µF kondansatör ve veri hattına 300 – 500 Ω seri direnç önerilir. Simülatördeki parça 8, 12, 16 ya da 24 LED’li şerit veya halka olarak seçilebilir. Kullanım alanları: ışık efektleri, durum göstergeleri, saat halkaları, ambiyans aydınlatma, giyilebilir projeler.',
    ],
    specsMore: [
      ['Renk derinliği', '3 × 8 bit (16,7 milyon renk)'],
      ['Renk sırası', 'GRB (NEO_GRB)'],
      ['Veri süresi', '≈ 30 µs / LED'],
    ],
    absmax: [
      ['Besleme gerilimi VDD', '+3,5 … +5,3 V'],
      ['Veri girişi', '−0,5 … VDD + 0,5 V'],
      ['Çalışma sıcaklığı', '−25 … +80 °C'],
      ['ESD dayanımı', '4 kV (insan vücudu modeli)'],
    ],
    elec: [
      ['Besleme gerilimi', '—', '3,5', '5,0', '5,3', 'V'],
      ['Renk başına akım', 'tam parlaklık', '—', '≈ 20', '—', 'mA'],
      ['LED başına akım', 'tam beyaz', '—', '≈ 60', '—', 'mA'],
      ['Boştaki akım', 'LED’ler kapalı', '—', '≈ 0,5 – 1', '—', 'mA'],
      ['Veri girişi HIGH eşiği', 'VDD = 5 V', '0,7·VDD', '—', '—', 'V'],
      ['Veri hızı', '—', '—', '800', '—', 'kbit/s'],
      ['PWM frekansı', '—', '—', '≈ 400 – 2000', '—', 'Hz'],
    ],
    package: [
      ['LED kılıfı', '5050 (5,0 × 5,0 × 1,6 mm), 4 uçlu'],
      ['Şerit aralığı', '30 / 60 / 144 LED/m'],
      ['Halka', '8, 12, 16, 24 LED’li hazır kartlar'],
      ['Bağlantı', '5V, DIN, GND (zincir sonu DOUT)'],
    ],
    formulas: [
      { name: 'En büyük akım', expr: 'Imax = N · 60 mA', note: 'Tam beyaz; tek renkte N · 20 mA.' },
      { name: 'Parlaklık ölçeği', expr: 'I ≈ Imax · (setBrightness + 1) / 256', note: 'Adafruit kütüphanesinin ölçekleme formülü.' },
      { name: 'Yenileme süresi', expr: 't = N · 24 · 1,25 µs + 50 µs', note: '100 LED ≈ 3,05 ms → ≈ 330 kare/s.' },
      { name: 'Veri seri direnci', expr: 'R ≈ 300 – 500 Ω', note: 'İlk LED’e yakın konur; yansıma ve giriş hasarını önler.' },
    ],
    example: {
      title: '24 LED’li halkanın güç bütçesi',
      given: ['N = 24 LED, tam beyaz', 'Kodda setBrightness(50)', 'Boştaki akım ≈ 0,5 mA / LED'],
      steps: [
        'Tam parlaklıkta en büyük akım: 24 · 60 mA = 1,44 A. USB (0,5 A) bunu karşılayamaz.',
        'Parlaklık katsayısı: (50 + 1) / 256 ≈ 0,199. Tam beyaz akım: 1,44 · 0,199 ≈ 0,287 A.',
        'Boştaki akım: 24 · 0,5 mA = 12 mA; toplam ≈ 0,30 A.',
        'Veri süresi: 24 · 24 · 1,25 µs = 720 µs; kare hızı sorun değildir.',
      ],
      result: 'setBrightness(50) ile ≈ 0,3 A; tam parlaklık için en az 5 V / 2 A ayrı kaynak gerekir.',
    },
    code: {
      lang: 'cpp',
      title: 'Gökkuşağı efekti (Adafruit_NeoPixel)',
      src: `#include "Adafruit_NeoPixel.h"
#define PIN 6
#define N 8
Adafruit_NeoPixel serit(N, PIN, NEO_GRB + NEO_KHZ800);

void setup() {
  serit.begin();
  serit.setBrightness(50);        // akımı sınırla
}

void loop() {
  for (long ton = 0; ton < 65536; ton += 512) {
    for (int i = 0; i < N; i++) {
      long h = ton + i * 65536L / N;     // LED'lere kaydırılmış renk
      serit.setPixelColor(i, serit.ColorHSV(h));
    }
    serit.show();
    delay(20);
  }
}`,
    },
    test: [
      'Önce 5 V ve GND’yi bağla, DIN boşta: LED’ler kapalı kalmalı (bazı LED’ler rastgele yanabilir, bu normaldir).',
      'Tek renkli basit bir kod (ilk LED kırmızı) çalıştır: yalnız ilk LED kırmızı yanmalı. Yeşil yanıyorsa renk sırası (NEO_GRB / NEO_RGB) yanlıştır.',
      'Tüm LED’leri beyaza al ve akımı ölç: ≈ N · 60 mA · parlaklık katsayısı olmalı.',
      'Zincirin belli bir LED’inden sonrası yanmıyorsa o LED’in DOUT’u ya da sonraki DIN lehimi bozuktur; o LED’i atla ya da değiştir.',
    ],
    trouble: [
      ['Hiçbir LED yanmıyor', 'DIN yerine DOUT ucuna bağlanmış (şeritteki ok yönüne bak), GND ortak değil ya da pin numarası yanlış.'],
      ['Renkler yanlış', 'Renk sırası farklı: NEO_GRB yerine NEO_RGB ya da NEO_GRBW dene.'],
      ['Şeridin sonunda renkler sararıyor / kızarıyor', 'Uzun şeritte gerilim düşümü: 5 V’u şeridin birkaç noktasından besle, kalın kablo kullan.'],
      ['3,3 V kartta rastgele yanıp sönüyor', 'Veri HIGH seviyesi 0,7 · 5 V = 3,5 V eşiğinin altında. 74AHCT125 seviye dönüştürücü kullan ya da ilk LED’i ≈ 4,3 V ile (diyot düşümüyle) besle.'],
      ['Kart sıfırlanıyor', 'LED akımı kartın 5 V hattını çökertiyor; parlaklığı düşür ya da ayrı kaynak kullan.'],
    ],
    equiv: [
      ['SK6812 RGBW', 'Ek beyaz LED’li, aynı protokol (NEO_GRBW); daha doğal beyaz ışık.'],
      ['APA102 / SK9822 (DotStar)', 'Ayrı saat hattı (SPI): zamanlamadan bağımsız, çok hızlı, 3,3 V ile rahat sürülür.'],
      ['WS2811 12 V şerit', '3 LED’de bir sürücü; uzun şeritlerde daha az akım ve gerilim düşümü.'],
      ['Ortak anotlu RGB LED', 'Tek renk, üç PWM pini ister; birkaç LED için daha basit.'],
    ],
    sim: 'Simülatör NeoPixel’i kartın Adafruit_NeoPixel (ya da MicroPython neopixel) ile show() edilen renk dizisinden okur; besleme 3,5 V’un altındaysa LED’ler söner. Akım LED başına 0,5 mA boşta akım artı renk değerleriyle orantılı en çok 60 mA olarak hesaplanır ve 0,5 A’i aşınca harici kaynak uyarısı verilir; setBrightness ölçeklemesi uygulanır. 800 kHz protokol zamanlaması, renk sırası hatası, veri hattının 3,3 V eşiği, şerit boyunca gerilim düşümü ve seri direnç / kondansatör gereği modellenmez.',
  },
  joystick: {
    overview: [
      'Joystick modülü (KY-023 ve benzerleri), PlayStation kollarındakine benzeyen bir başparmak çubuğudur. İçinde birbirine dik iki adet 10 kΩ’luk potansiyometre ve çubuk aşağı bastırılınca kapanan bir mikro anahtar bulunur. Her potansiyometrenin uçları VCC ve GND’ye bağlıdır; orta ucu (VRx, VRy) çubuğun konumuyla orantılı bir gerilim verir. Çubuk yaylıdır ve bırakılınca ortaya döner: bu konumda çıkışlar ≈ VCC / 2’dir.',
      'Çıkışlar bir mikrodenetleyicinin iki analog girişiyle okunur; Uno’da 10 bitlik ADC ile 0 – 1023 arası, ortada ≈ 512 elde edilir. Ucuz potansiyometrelerin orta noktası tam ortada olmaz ve çubuk sona dayanmadan önce okuma 0 ya da 1023’e ulaşabilir; bu yüzden yazılımda bir ölü bölge (dead zone) ve açılışta orta nokta kalibrasyonu yapılır. Potansiyometrenin direnci yaşlandıkça ve toza maruz kaldıkça cızırtı (sıçrayan okumalar) görülebilir.',
      'SW anahtarı basılınca SW ucunu GND’ye bağlar; modülde pull-up direnci olmadığı için pin INPUT_PULLUP olarak ayarlanmalıdır. 3,3 V’luk kartlarda (ESP32, Pico) modül 3,3 V ile beslenmelidir; aksi hâlde çıkış ADC girişinin sınırını aşar. Kullanım alanları: robot araba ve kamera kaydırma-eğme (pan-tilt) kontrolü, oyun kumandası, menü gezinme, servo ile robot kolu yönetimi.',
    ],
    specsMore: [
      ['Mekanik açı', '≈ ±25 – 30° her eksende'],
      ['Ortalama ömür', '≈ 1 – 2 milyon hareket (potansiyometre)'],
    ],
    absmax: [
      ['Besleme gerilimi', 'Kartın ADC referansı: Uno 5 V, ESP32 / Pico 3,3 V'],
      ['Potansiyometre gücü', '≈ 0,1 W (10 kΩ’da 5 V ile 2,5 mW harcanır)'],
      ['Mekanik zorlama', 'Kolu sona dayalıyken bastırmak mili ve anahtarı kırar'],
    ],
    elec: [
      ['Potansiyometre direnci', 'her eksen', '—', '10', '—', 'kΩ'],
      ['Çıkış gerilimi', 'VCC = 5 V', '0', '2,5 (orta)', '5', 'V'],
      ['Besleme akımı', 'VCC = 5 V', '—', '1', '—', 'mA'],
      ['Çıkış direnci (Thévenin)', 'orta konumda', '—', '2,5', '—', 'kΩ'],
      ['Anahtar kontak direnci', 'basılı', '—', '< 0,1', '—', 'Ω'],
    ],
    package: [
      ['Pinler', '5 pin 2,54 mm açılı: GND, +5V, VRx, VRy, SW'],
      ['Kol', 'Yaylı, bırakınca ortaya döner; başlık çıkarılabilir'],
    ],
    formulas: [
      { name: 'Çıkış gerilimi', expr: 'V = VCC · p', note: 'p: çubuk konumu (0 … 1).' },
      { name: 'ADC değeri', expr: 'N = 1023 · V / VCC', note: 'Uno 10 bit; ESP32 12 bit (0 – 4095).' },
      { name: 'Yüzde (−100 … +100)', expr: 'x = (N − Norta) / 511 · 100', note: '|N − Norta| < ölü bölge ise x = 0 alınır.' },
      { name: 'Çıkış direnci', expr: 'Rth = R · p · (1 − p)', note: 'Ortada en büyük: 10 kΩ · 0,25 = 2,5 kΩ.' },
    ],
    example: {
      title: 'X ekseni okumasını hıza çevirmek',
      given: ['Uno, 5 V besleme, orta nokta kalibrasyonu: Norta = 512', 'Okunan değer: N = 800', 'Ölü bölge: ±40'],
      steps: [
        'Gerilim: V = 5 · 800 / 1023 ≈ 3,91 V.',
        'Sapma: 800 − 512 = 288, ölü bölgenin (40) dışında.',
        'Yüzde: x = 288 / 511 · 100 ≈ %56,4 ileri.',
        'Motor PWM’i için: 0,564 · 255 ≈ 144 değeri analogWrite ile verilir.',
      ],
      result: 'N = 800 → ≈ %56 ileri hız (PWM ≈ 144).',
    },
    code: {
      lang: 'cpp',
      title: 'İki eksen ve buton okuma, ölü bölgeyle',
      src: `const int VRX = A0, VRY = A1, SW = 2;
int ortaX, ortaY;
const int OLU = 40;

int yuzde(int n, int orta) {
  int d = n - orta;
  if (abs(d) < OLU) return 0;
  return constrain(d * 100L / 511, -100, 100);
}

void setup() {
  pinMode(SW, INPUT_PULLUP);       // modülde pull-up yok
  Serial.begin(9600);
  ortaX = analogRead(VRX);         // açılışta kola dokunma
  ortaY = analogRead(VRY);
}

void loop() {
  Serial.print(yuzde(analogRead(VRX), ortaX));
  Serial.print("  ");
  Serial.print(yuzde(analogRead(VRY), ortaY));
  Serial.println(digitalRead(SW) == LOW ? "  BASILI" : "");
  delay(100);
}`,
    },
    test: [
      'Beslemesiz modülde Ω kademesiyle +5V–GND arası iki paralel potansiyometre için ≈ 5 kΩ okunmalı.',
      '5 V ver; VRx–GND arasını ölçerken çubuğu sağa sola oynat: gerilim 0 – 5 V arasında düzgün, sıçramasız değişmeli; ortada ≈ 2,5 V.',
      'Aynı ölçümü VRy için yap.',
      'Ω kademesinde SW–GND arası: basılı değilken sonsuz, basılıyken ≈ 0 Ω.',
    ],
    trouble: [
      ['Buton hep basılı okunuyor ya da rastgele', 'Pin INPUT olarak ayarlanmış; INPUT_PULLUP kullan (modülde pull-up direnci yok).'],
      ['Ortada değer 512 değil, araç kendiliğinden kayıyor', 'Potansiyometre tam ortalanmamış; açılışta orta nokta kalibrasyonu ve ölü bölge kullan.'],
      ['Okumalar cızırtılı / sıçrıyor', 'Potansiyometre kirli ya da kablolar uzun. Birkaç okumanın ortalamasını al, analog girişe 100 nF kondansatör ekle.'],
      ['ESP32’de değerler tepeye yapışıyor', 'Modül 5 V ile beslenmiş; ESP32 ADC’si 3,3 V’u aşamaz. Modülü 3,3 V’tan besle.'],
      ['X ve Y karışık', 'Modül farklı yönde monte edilmiş; eksenleri yazılımda değiştir ya da işaretini çevir.'],
    ],
    equiv: [
      ['PS2 kablosuz kumanda + alıcı', 'İki joystick ve 12+ tuş; SPI benzeri protokol, robot projeleri için.'],
      ['Hall etkili joystick', 'Temassız manyetik algılama: aşınmaz, kayma yapmaz; daha pahalı.'],
      ['İki ayrı potansiyometre', 'Aynı elektriksel sonuç; doğrusal ya da döner sürgülerle masaüstü kontrol.'],
      ['Nunchuk (I2C)', 'Joystick + ivmeölçer + 2 buton, I2C ile tek seferde okunur.'],
    ],
    sim: 'Simülatör iki ekseni 10 kΩ’luk birer potansiyometre (VRx/VRy, GND ile 5V arasında konuma göre bölünmüş direnç) olarak çözer; X ve Y kaydırıcıları %0 – 100 konumu belirler, çıkış gerilimi ve besleme akımı devre çözümünden gelir. “Kola bas” eylemi SW ucunu çok küçük bir dirençle GND’ye bağlar; modülde pull-up yoktur, bu yüzden INPUT_PULLUP gerekir. Potansiyometre toleransı, orta nokta kayması, cızırtı ve mekanik ölü bölge modellenmez.',
  },
  stepper: {
    overview: [
      '28BYJ-48, içinde 1:64 civarında (tam oran ≈ 1:63,68) plastik dişli kutusu bulunan küçük bir tek kutuplu (unipolar) step motordur. Motorun kendisi yarım adımda 64 adımda bir tur atar (5,625°/adım); dişli kutusu ile çıkış milinde ≈ 4096 yarım adım ya da 2048 tam adım bir tura karşılık gelir. Bu yüksek oran motora düşük hız ama iyi bir tork ve hassasiyet kazandırır; çıkış milinde tipik en yüksek hız ≈ 10 – 15 dev/dk’dır.',
      'Motorun dört bobin ucu (mavi, pembe, sarı, turuncu) ve ortak bir artı ucu (kırmızı) vardır. ULN2003 sürücü kartı, içinde yedi Darlington transistör bulunan bir dizi entegre ile her bobinin GND tarafını anahtarlar; girişler (IN1 – IN4) mikrodenetleyiciye bağlanır ve her biri için kart üstünde bir LED yanar. Darlington’ların içindeki serbest geçiş diyotları bobinlerin kapama gerilimini ortak uç üzerinden sönümler.',
      'Dönmek için bobinler belirli bir sırayla enerjilendirilir: dalga sürme (tek bobin), tam adım (iki bobin, daha çok tork) ya da yarım adım (8 adımlık sıra, daha düzgün). Arduino Stepper kütüphanesi 4 adımlı tam adım sırası üretir; bobin sırası nedeniyle pinler kütüphaneye IN1, IN3, IN2, IN4 sırasıyla verilmelidir. Adım hızı çok yüksek olursa motor adım kaçırır ve yalnız titrer. Kullanım alanları: kamera kaydırıcı, saat, otomatik perde, küçük konumlama mekanizmaları, kedi maması verici.',
    ],
    specsMore: [
      ['Adım açısı (motor)', '5,625° / 64 (yarım adım)'],
      ['Bobin direnci', '≈ 50 Ω / faz'],
      ['Tutma torku', '> 34,3 mN·m (≈ 0,35 kg·cm)'],
    ],
    absmax: [
      ['Motor gerilimi', '5 V anma (12 V sürümü ayrıdır)'],
      ['ULN2003 çıkış gerilimi', '50 V'],
      ['ULN2003 kanal akımı', '500 mA (toplam paket gücüyle sınırlı)'],
      ['Bobin sıcaklığı', 'Yalıtım sınıfı A: ≈ 105 °C'],
    ],
    elec: [
      ['Besleme gerilimi', '—', '4,5', '5,0', '5,5', 'V'],
      ['Bobin direnci', '25 °C', '—', '50', '—', 'Ω'],
      ['Bobin akımı', '5 V, tek bobin', '—', '100', '—', 'mA'],
      ['Toplam akım', 'tam adım (2 bobin)', '—', '200', '—', 'mA'],
      ['ULN2003 giriş direnci', '—', '—', '2,7', '—', 'kΩ'],
      ['Çıkış milinde hız', 'yarım adım', '—', '≈ 10', '≈ 15', 'dev/dk'],
    ],
    package: [
      ['Motor', 'Ø28 mm gövde, 2 montaj kulağı (35 mm aralık)'],
      ['Mil', 'Ø5 mm, iki yanı düzleştirilmiş (3 mm)'],
      ['Konnektör', '5 pin JST-XH (kırmızı ortak)'],
      ['ULN2003 kartı', '≈ 35 × 32 mm, 4 LED, IN1 – IN4 + güç pinleri'],
    ],
    formulas: [
      { name: 'Adım açısı (çıkış)', expr: 'θ = 360° / 4096 ≈ 0,088° (yarım adım)', note: 'Tam adımda 360° / 2048 ≈ 0,176°.' },
      { name: 'Çıkış hızı', expr: 'n = f / adım_sayısı · 60  [dev/dk]', note: 'f: saniyedeki adım sayısı.' },
      { name: 'Adım aralığı (Stepper)', expr: 'Δt = 60 / (rpm · adım/tur)', note: 'setSpeed(10) ve 2048 adımda ≈ 2,93 ms.' },
      { name: 'Bobin akımı', expr: 'I = V / R = 5 / 50 = 100 mA', note: 'İki bobin açıkken 200 mA.' },
    ],
    example: {
      title: 'Stepper kütüphanesiyle hız ve süre',
      given: ['Stepper motor(2048, IN1, IN3, IN2, IN4)', 'motor.setSpeed(10) → 10 dev/dk', 'Karşılaştırma: yarım adımda saniyede 500 adım'],
      steps: [
        'Adım aralığı: Δt = 60 / (10 · 2048) ≈ 2,93 ms → saniyede ≈ 341 tam adım.',
        'Çeyrek tur (90°) için 2048 / 4 = 512 adım; süre 512 · 2,93 ms ≈ 1,5 s.',
        'Yarım adımda 500 adım/s: n = 500 / 4096 · 60 ≈ 7,3 dev/dk.',
        'Tam adımda akım: iki bobin · 100 mA = 200 mA; USB beslemesi yeter ama ayrı 5 V kaynak titreşimi azaltır.',
      ],
      result: 'setSpeed(10) ile 90° ≈ 1,5 s’de; adım aralığı ≈ 2,93 ms, akım ≈ 200 mA.',
    },
    code: {
      lang: 'cpp',
      title: 'Bir tur ileri, bir tur geri (Stepper kütüphanesi)',
      src: `#include "Stepper.h"
const int ADIM = 2048;            // tam adım / tur
// Dikkat: pin sırası IN1, IN3, IN2, IN4
Stepper motor(ADIM, 8, 10, 9, 11);

void setup() {
  motor.setSpeed(10);             // dev/dk (en fazla ≈ 15)
  Serial.begin(9600);
}

void loop() {
  Serial.println("Ileri");
  motor.step(ADIM);               // 360°
  delay(500);
  Serial.println("Geri");
  motor.step(-ADIM);
  delay(500);
}`,
    },
    test: [
      'Motoru karttan çıkar; Ω kademesinde kırmızı (ortak) ile her renkli uç arasında ≈ 50 Ω, iki renkli uç arasında ≈ 100 Ω okunmalı.',
      'Karta 5 V ver ve IN1 – IN4’ü sırayla 5 V’a dokundur: her girişte ilgili LED yanmalı ve motor küçük bir adım atmalı.',
      'Kodla yavaş (5 dev/dk) döndür: LED’ler sırayla yanmalı, mil düzgün dönmeli. Yalnız titriyorsa pin sırası yanlıştır.',
      'Akımı ölç: tam adımda ≈ 200 mA; motor ve ULN2003 elle tutulabilir ılıklıkta kalmalı.',
    ],
    trouble: [
      ['Motor titriyor ama dönmüyor', 'Pin sırası yanlış: Stepper(2048, IN1, IN3, IN2, IN4) kullan. Ya da hız çok yüksek: setSpeed’i 15’in altına indir.'],
      ['Yalnız tek yöne dönüyor', 'Bobin sırası kısmen yanlış (ör. IN2 ve IN3 yer değiştirmiş); bağlantıları kontrol et.'],
      ['Adım kaçırıyor, konum kayıyor', 'Yük ağır ya da hız fazla; hızı düşür, ivmelenme ekle (AccelStepper).'],
      ['Motor duruyorken ısınıyor', 'Durunca bobinler enerjili kalıyor; dururken dört girişi LOW yap (tutma torku gerekmiyorsa).'],
      ['Kart sıfırlanıyor', 'Motor akımı kart 5 V hattını yoruyor; ayrı 5 V kaynak ve ortak GND kullan.'],
    ],
    equiv: [
      ['NEMA 17 + A4988 / DRV8825', 'Çok daha güçlü bipolar motor (≈ 40 N·cm), STEP/DIR ile sürülür; 3B yazıcı ve CNC.'],
      ['28BYJ-48 12 V sürümü', 'Aynı mekanik, 12 V bobin; daha düşük akım.'],
      ['SG90 servo', 'Mutlak 0 – 180° konum, tek pinle; sınırsız dönüş yok.'],
      ['Redüktörlü DC motor + enkoder', 'Daha hızlı ve güçlü; konum için kapalı çevrim yazılım gerekir.'],
    ],
    sim: 'Simülatör IN1 – IN4 girişlerinin mantık seviyelerini her değişimde okur ve 8 adımlık yarım adım tablosuna göre yön ve adım sayısını izler; açı = adım / 4096 · 360°. Motor ancak +5V–GND arası en az 4 V iken döner. Her giriş GND’ye 2,7 kΩ (ULN2003 giriş direnci) yükler; besleme akımı her etkin giriş için 80 mA kabul edilir. Stepper kütüphanesi tam adım sırası üretir ve adım süresi kadar program zamanını ilerletir. Tork, yük, adım kaçırma, en yüksek hız sınırı, ısınma ve dişli boşluğu modellenmez.',
  },
  soil: {
    overview: [
      'Dirençli toprak nem sensörü, toprağa batırılan iki iletken çatallı bir prob ile ölçüm kartından oluşur. Kuru toprak elektriği zor iletir; su ve içindeki çözünmüş tuzlar iletkenliği artırır. Prob, kart üstündeki sabit bir dirençle gerilim bölücü kurar ve AO ucundaki gerilim toprağın iletkenliğine göre değişir. Ölçülen şey doğrudan su miktarı değil iletkenliktir; bu yüzden aynı nemde gübreli toprak kumlu topraktan farklı değer verir ve her saksı için kalibrasyon gerekir.',
      'Çıkışın yönü kart tasarımına bağlıdır. Yaygın YL-69 / FC-28 + LM393 modüllerinde prob bölücünün alt koluna bağlıdır: toprak ıslandıkça AO düşer. Simülatördeki üç uçlu parça da böyle davranır: kuru toprakta AO VCC’ye yakın, sırılsıklam toprakta GND’ye yakındır. Probu beslenen her iki çatal arasında akım dolaştığı için elektroliz oluşur; artı uçtaki bakır/nikel kaplama haftalar içinde aşınır ve okuma kayar.',
      'Elektroliz ve aşınmayı azaltmak için sensör sürekli beslenmez: VCC bir dijital pinden verilir, ölçümden hemen önce açılır, birkaç milisaniye sonra okunup kapatılır. Daha uzun ömür için yüzeyi lakla kaplı kapasitif sensörler tercih edilir. Kullanım alanları: otomatik saksı sulama, sera izleme, bahçe sulama vanası kontrolü, eğitim amaçlı veri kaydı.',
    ],
    specsMore: [
      ['Prob boyu', '≈ 60 mm çatal (YL-69 tipi)'],
      ['Bölücü direnci (simülatör)', '≈ 10 kΩ'],
    ],
    absmax: [
      ['Besleme gerilimi', '≈ 5,5 V (3,3 V kartlarda 3,3 V ile besle)'],
      ['AO çıkışı', '0 … VCC (ADC referansını aşmamalı)'],
      ['Sürekli besleme', 'Elektroliz probun kaplamasını haftalar içinde aşındırır'],
    ],
    elec: [
      ['Besleme gerilimi', '—', '3,3', '5,0', '5,5', 'V'],
      ['AO, kuru toprak', 'VCC = 5 V', '—', '≈ 4,95', '—', 'V'],
      ['AO, suya batık', 'VCC = 5 V', '—', '≈ 0,05', '—', 'V'],
      ['Çıkış direnci', 'orta nemde', '—', '≈ 2,2', '—', 'kΩ'],
      ['Okumaya hazır olma', 'besleme açıldıktan sonra', '—', '≈ 10', '—', 'ms'],
    ],
    package: [
      ['Prob', '≈ 60 × 20 mm, iki çatallı PCB, nikel kaplı'],
      ['Ölçüm kartı', '≈ 30 × 16 mm, 3 – 4 pin 2,54 mm'],
      ['Bağlantı', 'Prob ile kart arası 2 telli kablo'],
    ],
    formulas: [
      { name: 'Çıkış gerilimi (simülatör)', expr: 'AO = VCC · ((1 − p) · 10 kΩ + 100 Ω) / 10,2 kΩ', note: 'p: nem oranı (0 … 1); kuru → yüksek, ıslak → düşük.' },
      { name: 'Kalibre yüzde', expr: '% = (Nkuru − N) / (Nkuru − Nıslak) · 100', note: 'Nkuru ve Nıslak her toprakta ayrı ölçülür.' },
      { name: 'Görev oranı', expr: 'D = tölçüm / tperiyot', note: '10 ms / 10 dk ile elektroliz ≈ 60 000 kat azalır.' },
    ],
    example: {
      title: 'ADC okumasını nem yüzdesine çevirmek',
      given: ['Uno, 5 V, 10 bit ADC', 'Kalibrasyon: kuru (havada) Nkuru = 1013, suda Nıslak = 10', 'Ölçülen değer: N = 700'],
      steps: [
        'Kuru uçta AO = 5 · 10 100 / 10 200 ≈ 4,95 V → N ≈ 1013; suda 5 · 100 / 10 200 ≈ 0,05 V → N ≈ 10.',
        'Yüzde: (1013 − 700) / (1013 − 10) · 100 ≈ %31,2.',
        'Sulama eşiği %30 seçilmişse toprak henüz sulanmaz; histerezis için %25’te pompayı aç, %45’te kapat.',
      ],
      result: 'N = 700 → ≈ %31 nem.',
    },
    code: {
      lang: 'cpp',
      title: 'Yalnız ölçüm anında beslenen sensörle sulama',
      src: `const int BESLE = 7;      // sensör VCC'si bu pinden
const int AO = A0;
const int POMPA = 8;      // röle / MOSFET
const int KURU = 1013, ISLAK = 10;

void setup() {
  pinMode(BESLE, OUTPUT);
  pinMode(POMPA, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  digitalWrite(BESLE, HIGH);   // sensörü aç
  delay(10);
  int n = analogRead(AO);
  digitalWrite(BESLE, LOW);    // elektrolizi önle
  int nem = map(n, KURU, ISLAK, 0, 100);
  Serial.println(nem);
  if (nem < 25) digitalWrite(POMPA, HIGH);
  if (nem > 45) digitalWrite(POMPA, LOW);
  delay(2000);
}`,
    },
    test: [
      'Probu havada tutarken AO–GND gerilimini ölç: VCC’ye yakın (kuru) olmalı.',
      'Probu bir bardak musluk suyuna batır: AO GND’ye yakın bir değere inmeli. Değişim yoksa prob kablosu kopuk.',
      'Probun çatallarına bak: artı uçta kararma, kabarma ya da kaplamanın gitmesi elektroliz aşınmasıdır; prob değiştirilmeli.',
      'Kalibrasyon için sensörü kuru ve sulanmış aynı toprakta ölç; iki değeri koda yaz.',
    ],
    trouble: [
      ['Okumalar zamanla kayıyor', 'Prob elektrolizle aşınıyor. Yalnız ölçüm anında besle; uzun süreli kullanım için kapasitif sensöre geç.'],
      ['Islak toprakta bile değer az değişiyor', 'Prob toprağa yeterince batmamış ya da toprak çok sıkı / taşlı; probu tamamen ve dik göm.'],
      ['Nem yükselince değer düşüyor, kod ters çalışıyor', 'Bu sensörde ıslak → düşük AO. map() ile kuru ve ıslak değerleri ters sırada ver.'],
      ['ESP32’de değer hep en yüksekte', 'Sensör 5 V ile beslenmiş; ESP32 ADC’si 3,3 V’u aşamaz. 3,3 V ile besle.'],
      ['Gübre sonrası değerler değişti', 'Tuz iletkenliği artırır; yeniden kalibre et.'],
    ],
    equiv: [
      ['Kapasitif toprak nem sensörü v1.2 / v2.0', 'İletken yüzey toprağa değmez: elektroliz yok, uzun ömürlü; 3,3 – 5 V, analog çıkış.'],
      ['YL-69 + LM393 modülü', 'Aynı prob, ek olarak trimpotla ayarlı dijital (DO) çıkış.'],
      ['Tensiyometre', 'Toprağın su emme gerilimini doğrudan ölçer; tarımsal ve hassas.'],
      ['TDR / FDR toprak sensörleri', 'Dielektrik sabitinden hacimsel su içeriği; profesyonel ve pahalı.'],
    ],
    sim: 'Simülatör sensörü VCC ile GND arasında bir gerilim bölücü olarak çözer: AO ucu nem ayarına göre GND’ye (1 − p) · 10 kΩ + 100 Ω, VCC’ye p · 10 kΩ + 100 Ω üzerinden bağlanır. Bu yüzden kuru toprakta AO ≈ VCC, ıslak toprakta ≈ 0 V olur ve çıkış yüke göre gerçekçi biçimde düşer. Elektroliz aşınması, toprak türü ve tuzluluk etkisi, ısınma süresi ve sıcaklık bağımlılığı modellenmez; besleme bir pinden verilip kesilirse çıkış da kesilir.',
  },
  oled: {
    overview: [
      'Bu modül 0,96″ boyutunda, 128 × 64 pikselli tek renkli bir OLED ekrandır; SSD1306 sürücü yongası ekranın camına bağlıdır. OLED’de her piksel kendi ışığını üreten organik bir LED’dir: arka ışık gerekmez, siyah gerçekten siyahtır ve kontrast çok yüksektir. Ekran çok geniş açıdan okunur ve az akım çeker; ancak yalnız yanan pikseller akım harcadığı için tüketim ekrandaki içeriğe bağlıdır.',
      'SSD1306, OLED panelin ihtiyaç duyduğu ≈ 7 – 8 V’u dahili bir şarj pompasıyla üretir ve 128 × 64 bitlik (1024 bayt) ekran belleğini (GDDRAM) tutar. Bellek, her biri 8 piksel yüksekliğinde 8 sayfaya bölünmüştür; bir bayt dikey 8 pikseli temsil eder. Adafruit_SSD1306 kütüphanesi mikrodenetleyicide 1024 baytlık bir kopya tutar, tüm çizimleri orada yapar ve display() ile ekrana gönderir. Bu nedenle Arduino Uno’nun 2 KB RAM’inin yarısı ekran tamponuna gider.',
      'Modül I2C arayüzüyle 4 kablo kullanır; adres arkadaki bir direnç köprüsüyle 0x3C ya da 0x3D seçilir (bazı kartların üzerindeki “0x78 / 0x7A” yazısı adresin 1 bit sola kaydırılmış hâlidir). Kart üstündeki 3,3 V regülatör sayesinde 3,3 – 5 V ile beslenebilir. Uzun süre aynı görüntüyü tam parlaklıkta göstermek pikselleri eşit olmayan biçimde yaşlandırır (yanık iz); ekran koruyucu ya da düşük kontrast önerilir. Kullanım alanları: sensör göstergeleri, menüler, küçük grafikler, oyun ve saat projeleri.',
    ],
    specsMore: [
      ['Piksel aralığı', '0,17 mm (görünür alan ≈ 21,7 × 10,9 mm)'],
      ['Görüş açısı', '> 160°'],
      ['Ekran belleği', '1024 bayt (8 sayfa × 128 sütun)'],
    ],
    absmax: [
      ['Modül besleme gerilimi', '≈ 5,5 V (kart üstü regülatörle)'],
      ['SSD1306 mantık beslemesi VDD', '−0,3 … +4,0 V'],
      ['Çalışma sıcaklığı', '−40 … +85 °C (SSD1306); panel ömrü sıcakta kısalır'],
      ['Yanık iz', 'Aynı görüntü saatlerce tam parlaklıkta kalırsa kalıcı iz bırakır'],
    ],
    elec: [
      ['Besleme gerilimi (modül)', '—', '3,3', '5,0', '5,5', 'V'],
      ['Akım', 'ekran siyah', '—', '≈ 1 – 2', '—', 'mA'],
      ['Akım', 'tipik içerik', '—', '≈ 10 – 20', '—', 'mA'],
      ['Akım', 'tüm pikseller yanık', '—', '≈ 25', '≈ 35', 'mA'],
      ['I2C saat frekansı', '—', '—', '100', '400', 'kHz'],
      ['Tam ekran gönderme süresi', '400 kHz', '—', '≈ 23', '—', 'ms'],
    ],
    package: [
      ['Kart', '≈ 27 × 27 mm, 4 × Ø2 mm montaj deliği'],
      ['Aktif alan', '≈ 21,7 × 10,9 mm (0,96″ köşegen)'],
      ['Pinler', '4 pin 2,54 mm: GND, VCC, SCL, SDA (sıra karta göre değişebilir!)'],
      ['Renk seçenekleri', 'Beyaz, mavi, sarı-mavi (üst 16 satır sarı)'],
    ],
    formulas: [
      { name: 'Ekran belleği', expr: 'B = genişlik · yükseklik / 8', note: '128 × 64 → 1024 bayt; 128 × 32 → 512 bayt.' },
      { name: 'Gönderme süresi', expr: 't ≈ B · 9 bit / fSCL', note: 'Her bayt 8 bit + ACK; adres ve komut baytları küçük ek yük.' },
      { name: 'Piksel → sayfa', expr: 'sayfa = y / 8   ·   bit = y mod 8', note: 'GDDRAM’de bir bayt dikey 8 pikseldir.' },
      { name: 'Metin boyutu', expr: 'karakter = 6 · s × 8 · s piksel', note: 's: setTextSize; s = 1 ile 21 sütun × 8 satır.' },
    ],
    example: {
      title: 'Tam ekran yenileme hızı ve RAM payı',
      given: ['Ekran: 128 × 64, I2C', 'SCL: 400 kHz (karşılaştırma için 100 kHz)', 'Kart: Arduino Uno (2048 bayt RAM)'],
      steps: [
        'Ekran belleği: 128 · 64 / 8 = 1024 bayt.',
        'Gönderilen bit sayısı: 1024 · 9 = 9216 bit; 400 kHz’de ≈ 23 ms → en fazla ≈ 43 kare/s.',
        '100 kHz’de aynı aktarım ≈ 92 ms sürer (≈ 11 kare/s); animasyonlarda Wire.setClock(400000) fark yaratır.',
        'Uno’da tampon RAM’in 1024 / 2048 = %50’sini kaplar; kalan bellek için metinleri F() ile flash’ta tut.',
      ],
      result: '400 kHz’de ≈ 23 ms / kare (≈ 43 kare/s); tampon RAM’in yarısını kullanır.',
    },
    code: {
      lang: 'cpp',
      title: 'Metin ve çubuk grafik (Adafruit_SSD1306)',
      src: `#include "Wire.h"
#include "Adafruit_GFX.h"
#include "Adafruit_SSD1306.h"
Adafruit_SSD1306 ekran(128, 64, &Wire, -1);

void setup() {
  if (!ekran.begin(SSD1306_SWITCHCAPVCC, 0x3C)) {
    while (true);                 // ekran bulunamadı
  }
}

void loop() {
  int deger = analogRead(A0);
  ekran.clearDisplay();
  ekran.setTextSize(2);
  ekran.setTextColor(SSD1306_WHITE);
  ekran.setCursor(0, 0);
  ekran.println(deger);
  int w = map(deger, 0, 1023, 0, 128);
  ekran.drawRect(0, 40, 128, 16, SSD1306_WHITE);
  ekran.fillRect(0, 40, w, 16, SSD1306_WHITE);
  ekran.display();                // tamponu ekrana gönder
  delay(100);
}`,
    },
    test: [
      'Pin sırasını kartın üstündeki yazıdan kontrol et (bazı kartlarda VCC ile GND yer değiştirmiştir) ve 3,3 V ver: akım birkaç mA olmalı, ekran karanlık kalır.',
      'Bir I2C tarayıcı çalıştır: 0x3C ya da 0x3D bulunmalı. Bulunmuyorsa SDA/SCL ters ya da kart 0x3D’dir.',
      'Kütüphane örneğini (ya da yukarıdaki kodu) çalıştır: tüm ekranı beyaz doldur ve akımı ölç (≈ 25 mA); sönük ya da eksik satırlar panel arızasıdır.',
      'Ekran açılıyor ama karlı (rastgele noktalar) görünüyorsa ekran 128 × 32 olabilir ya da SH1106 sürücülüdür (1,3″ modeller).',
    ],
    trouble: [
      ['Ekran tamamen karanlık', 'Adres yanlış (0x3C / 0x3D), display() çağrılmamış ya da VCC/GND ters bağlı.'],
      ['Görüntü 2 piksel kaymış, kenarda karlı şerit', 'Ekran SH1106 sürücülü (genellikle 1,3″). SH1106 kütüphanesi kullan.'],
      ['Uno’da kod çalışmıyor, rastgele çöküyor', 'RAM yetmiyor: tampon 1024 bayt. Metinleri F("...") ile yaz, global dizileri küçült.'],
      ['Animasyon çok yavaş', 'I2C 100 kHz’de; Wire.setClock(400000) ekle, her karede yalnız gerekeni çiz.'],
      ['Ekranda gölge iz kalmış', 'Yanık iz: sabit içeriği periyodik kaydır, kullanılmadığında ekranı kapat (SSD1306_DISPLAYOFF).'],
    ],
    equiv: [
      ['SSD1306 128×32 (0,91″)', 'Yarım yükseklik, 512 bayt tampon; dar alanlar için.'],
      ['SH1106 1,3″ 128×64', 'Daha büyük ekran, farklı sürücü (132 sütun belleği); ayrı kütüphane ister.'],
      ['SSD1306 SPI sürümü', '7 pin, çok daha hızlı yenileme (≈ 8 – 10 MHz).'],
      ['ST7735 / ILI9341 TFT', 'Renkli, daha büyük; arka ışıklı, daha çok akım ve pin ister.'],
    ],
    sim: 'Simülatör OLED’i bağlı kartın I2C pinleriyle (SDA/SCL) eşleştirir; Adafruit_SSD1306 (ya da MicroPython ssd1306) ile çizilen yazı, çizgi, dikdörtgen, daire ve üçgen işlemleri display() çağrısında ekrana aktarılır, invertDisplay desteklenir. Adres (0x3C / 0x3D) eşleşmezse begin() 0 döner ve seri monitöre uyarı yazılır; besleme 3 V’un altındaysa ekran söner. Akım içerikten bağımsız olarak 20 mA kabul edilir. Piksel tabanlı akım, I2C hızı ve aktarım süresi, Uno RAM sınırı, yuvarlatılmış köşeler (düz dikdörtgen çizilir), döndürme, kaydırma ve yanık iz modellenmez.',
  },
  keypad: {
    overview: [
      '4×4 membran tuş takımı, ince ve esnek plastik katmanlardan oluşan bir anahtar matrisidir. Alt katmanda dört satır, üst katmanda dört sütun iletken yolu vardır; bir tuşa basılınca araya giren ayırıcı katmanın deliğinden iki yol birbirine değer ve o satırı o sütuna bağlar. 16 tuş, matris sayesinde 16 + 1 yerine yalnızca 8 kabloyla okunur. Arkasındaki yapışkan bant ile panele yapıştırılabilir; şerit kablo 2,54 mm’lik 8 pinli dişi konnektörle biter.',
      'Okuma tarama yöntemiyle yapılır: sütunlar giriş (dahili pull-up ile HIGH) olarak ayarlanır, satırlar sırayla birer birer LOW yapılır. LOW yapılan satırdaki basılı tuş, kendi sütununu da LOW’a çeker; mikrodenetleyici hangi satırın sürüldüğünü ve hangi sütunun düştüğünü bilerek tuşu bulur. Keypad kütüphanesi bu taramayı ve sıçrama (debounce) süzgecini otomatik yapar; tuş düzeni makeKeymap ile verilir.',
      'Matris yapısının bir sınırı vardır: üç tuş bir dikdörtgenin üç köşesini oluşturacak şekilde birlikte basılırsa dördüncü köşe de basılı görünür (hayalet tuş). Diyotsuz membran tuş takımlarında bu engellenemez; şifre girişinde tek tuş basılması varsayılır. Kontak direnci karbon baskılı yollar nedeniyle birkaç yüz ohma çıkabilir. Kullanım alanları: şifreli kilit, hesap makinesi, menü girişi, kasa ve erişim kontrolü.',
    ],
    specsMore: [
      ['Tuş düzeni', '1 2 3 A / 4 5 6 B / 7 8 9 C / * 0 # D'],
      ['Kontak sıçraması', '≤ 5 ms'],
      ['Ömür', '≈ 1 milyon basış'],
    ],
    absmax: [
      ['Anahtar gerilimi', '24 V DC'],
      ['Anahtar akımı', '30 mA'],
      ['Çalışma sıcaklığı', '≈ 0 … +50 °C'],
      ['Kablo bükülmesi', 'Şerit kablo konnektör dibinden keskin bükülürse yollar kopar'],
    ],
    elec: [
      ['Kontak direnci', 'basılı', '10', '—', '500', 'Ω'],
      ['Yalıtım direnci', '100 V DC', '100', '—', '—', 'MΩ'],
      ['Kontak sıçraması', '—', '—', '—', '5', 'ms'],
    ],
    package: [
      ['Boyut', '≈ 69 × 77 × 0,8 mm (kablo hariç)'],
      ['Kablo', '≈ 85 mm şerit, 8 pin 2,54 mm dişi konnektör'],
      ['Pin sırası', 'R1, R2, R3, R4, C1, C2, C3, C4 (soldan sağa)'],
      ['Montaj', 'Arka yüz yapışkan bantlı'],
    ],
    formulas: [
      { name: 'Pin sayısı', expr: 'pin = satır + sütun', note: '16 tuş için 8 pin; 64 tuşluk 8×8 matris için 16 pin.' },
      { name: 'Tarama süresi', expr: 'ttarama = satır · tsatır', note: 'tsatır birkaç µs – 1 ms; insan basışı ≥ 50 ms.' },
      { name: 'Koruma direnci akımı', expr: 'I = VCC / R', note: 'İki çıkış çatışırsa seri direnç akımı sınırlar.' },
      { name: 'Tuş indeksi', expr: 'i = satır · 4 + sütun', note: 'Tuş düzeni dizisinde konum.' },
    ],
    example: {
      title: 'Tarama hızı ve kısa devre koruması',
      given: ['4 satır, her satır 1 ms sürülüyor', 'Hata durumu: iki satır pini aynı anda zıt seviyede (yazılım hatası) ve aynı sütunda iki tuş basılı', 'Önlem: her satır pinine 330 Ω seri direnç, VCC = 5 V'],
      steps: [
        'Tam tarama süresi: 4 · 1 ms = 4 ms; saniyede 250 tarama, en hızlı insan basışından (≈ 50 ms) çok kısa.',
        'Koruma yokken iki çıkış birbirine kısa devre olur ve akım yalnız pinlerin iç direnciyle sınırlanır (onlarca mA).',
        '330 Ω seri dirençle akım: I = 5 / 330 ≈ 15,2 mA; pin sınırının (20 mA) altında.',
        'Aynı direnç, membranın 500 Ω’a varan kontak direnciyle seri olsa da pull-up (≈ 30 kΩ) karşısında LOW seviyesi bozulmaz.',
      ],
      result: '4 ms’lik tarama yeterli; 330 Ω seri dirençler çatışma akımını ≈ 15 mA ile sınırlar.',
    },
    code: {
      lang: 'cpp',
      title: '4 haneli şifre kontrolü (Keypad kütüphanesi)',
      src: `#include "Keypad.h"
const byte SATIR = 4, SUTUN = 4;
char tuslar[SATIR][SUTUN] = {
  {'1','2','3','A'}, {'4','5','6','B'},
  {'7','8','9','C'}, {'*','0','#','D'}
};
byte satirPin[SATIR] = {9, 8, 7, 6};
byte sutunPin[SUTUN] = {5, 4, 3, 2};
Keypad tt = Keypad(makeKeymap(tuslar), satirPin, sutunPin, SATIR, SUTUN);
String giris = "";

void setup() { Serial.begin(9600); }

void loop() {
  char k = tt.getKey();
  if (!k) return;
  if (k == '#') {                       // onay
    Serial.println(giris == "1234" ? "Acildi" : "Hatali");
    giris = "";
  } else if (k == '*') giris = "";      // sil
  else giris += k;
}`,
    },
    test: [
      'Multimetreyi Ω (ya da süreklilik) kademesine al; konnektörde R1 ile C1 arasını ölç ve “1” tuşuna bas: ≈ 10 – 500 Ω okunmalı, bırakınca sonsuz.',
      'Aynı yöntemle her satır-sütun çiftini kendi tuşuyla dene (ör. R4–C3 → “#”).',
      'Hiçbir tuş basılı değilken herhangi iki pin arasında direnç sonsuz olmalı; değilse yollar arasında kısa devre (nem, kırık) var.',
      'Kodla test et: seri monitörde basılan her tuş bir kez görünmeli.',
    ],
    trouble: [
      ['Tuşlar yanlış karakter veriyor', 'Satır ve sütun pinleri ters ya da sırası farklı. satirPin / sutunPin dizilerini konnektör sırasına göre düzelt.'],
      ['Bir satır ya da sütun hiç çalışmıyor', 'Şerit kablo kırılmış ya da konnektör pini temassız; süreklilik testiyle bul.'],
      ['Bir basışta iki kez okunuyor', 'Sıçrama süzgeci kısa; setDebounceTime(20) kullan.'],
      ['Üç tuşa basınca dördüncüsü de görünüyor', 'Hayalet tuş: diyotsuz matrisin doğal sınırı. Aynı anda tek tuş varsay.'],
      ['Pin yetmiyor', 'Satırları PCF8574 gibi I2C genişleticiye taşı ya da dirençli bölücüyle tek analog pinden oku.'],
    ],
    equiv: [
      ['3×4 membran tuş takımı', 'Harf sütunu yok (A – D), 7 pin; telefon tipi düzen.'],
      ['TTP229 kapasitif 16 tuş', 'Dokunmatik, 2 telli seri çıkış; mekanik aşınma yok.'],
      ['Mekanik 4×4 tuş modülü', 'Ayrı mikro butonlar; daha net his, PCB üzerine diyot eklenebilir.'],
      ['I2C tuş takımı (PCF8574 arka kartlı)', 'Aynı matris, yalnız 2 veri pini.'],
    ],
    sim: 'Simülatörde tuş takımının elektriksel bir modeli yoktur: satır ve sütunlar devreye yük bindirmez ve tarama sinyalleri çözülmez. Keypad kütüphanesi, verilen satır pinlerinden ilkinin modülün R1 ucuyla aynı ağda olup olmadığına bakar ve paneldeki basılı tuşu tuş düzeni dizisinden karşılığıyla döndürür; her basış bir kez raporlanır. Diğer pinlerin doğru bağlanıp bağlanmadığı denetlenmez; aynı anda birden çok tuş, basılı tutma (HOLD) durumu, sıçrama, hayalet tuş ve kontak direnci modellenmez.',
  },
  encoder: {
    overview: [
      'KY-040, EC11 tipi mekanik bir artımlı (incremental) döner enkoder ile birkaç pull-up direncini taşıyan küçük bir karttır. Potansiyometreden farklı olarak sonsuz döner ve mutlak konum bildirmez; her tık, iki çıkışta (CLK = A, DT = B) birer darbe oluşturur. Mil aşağı bastırılınca ayrıca bir buton (SW) kapanır. Bir turda 20 tık (detent) ve 20 darbe vardır, yani her tık 18°’dir.',
      'İçeride dönen bir disk üzerindeki kontak yolları iki sabit fırçayı sırayla GND’ye bağlar. Yollar 90° faz farkıyla yerleştirildiği için CLK ve DT kuadratür (dörtlü faz) dizisi oluşturur: saat yönünde dönerken CLK, ters yönde DT önce değişir. Yön, CLK’nın düşen kenarında DT’nin seviyesine bakılarak bulunur. Mekanik kontaklar her geçişte birkaç milisaniye sıçrar; sıçrama süzgeci ya da tablo tabanlı durum makinesi kullanılmazsa sayım kayar.',
      'Kartta CLK ve DT için 10 kΩ pull-up dirençleri vardır; SW için olan direnç bazı kartlarda takılı değildir, bu yüzden SW pini INPUT_PULLUP ile kullanılmalıdır. Hızlı dönüşleri kaçırmamak için CLK bir kesme (interrupt) pinine bağlanır (Uno: 2 veya 3). Kullanım alanları: menü gezinme, ses ve parlaklık ayarı, frekans/değer seçimi, 3B yazıcı ve osiloskop arayüzleri.',
    ],
    specsMore: [
      ['Tık başına açı', '18°'],
      ['Pull-up dirençleri', '10 kΩ (CLK, DT; SW bazı kartlarda yok)'],
      ['Mekanik ömür', '≈ 30 000 tur, buton ≈ 20 000 basış'],
    ],
    absmax: [
      ['Besleme gerilimi', '≈ 5,5 V (kartın mantık seviyesiyle aynı ver)'],
      ['Kontak akımı', '≈ 10 mA (5 V DC)'],
      ['Çalışma sıcaklığı', '≈ −30 … +70 °C'],
    ],
    elec: [
      ['Besleme gerilimi', '—', '3,3', '5,0', '5,5', 'V'],
      ['Darbe / tur', '—', '—', '20', '—', '—'],
      ['Kontak sıçraması', 'her geçiş', '—', '≈ 1 – 3', '≈ 5', 'ms'],
      ['Pull-up direnci', 'CLK, DT', '—', '10', '—', 'kΩ'],
      ['Kontak direnci', 'kapalı', '—', '—', '≈ 1', 'Ω'],
    ],
    package: [
      ['Kart', '≈ 32 × 19 mm'],
      ['Mil', 'Ø6 mm, D kesitli, ≈ 12 mm boy'],
      ['Pinler', '5 pin 2,54 mm: GND, +, SW, DT, CLK'],
      ['Montaj', 'M7 dişli gövde somunu (panel için)'],
    ],
    formulas: [
      { name: 'Açı', expr: 'θ = sayaç · 360° / 20', note: 'Her tık 18°.' },
      { name: 'Kenar sıklığı', expr: 'f = tur/s · 20 · 4', note: 'Her tıkta iki kanalda toplam 4 geçiş vardır.' },
      { name: 'RC sıçrama süzgeci', expr: 'τ = R · C', note: '10 kΩ · 10 nF = 0,1 ms; sıçramayı yumuşatır, hızlı dönüşü bozmaz.' },
      { name: 'Yön kuralı', expr: 'CLK düşerken DT = 1 → saat yönü, DT = 0 → ters', note: 'Kenar tetiklemeli okuma için.' },
    ],
    example: {
      title: 'Hızlı çevrilen düğmede kesme yükü',
      given: ['Kullanıcı düğmeyi saniyede 2 tur çeviriyor', 'Enkoder: 20 tık / tur, tık başına 4 kanal geçişi', 'Sıçrama süzgeci: 10 kΩ pull-up + 10 nF'],
      steps: [
        'Tık hızı: 2 · 20 = 40 tık/s.',
        'Kanal geçişleri: 40 · 4 = 160 kenar/s → kenarlar arası ≈ 6,25 ms.',
        'Yalnız CLK’nın düşen kenarı kesme olarak kullanılırsa saniyede 40 kesme; her birinin birkaç µs sürmesi işlemciyi yormaz.',
        'RC süzgecin zaman sabiti τ = 10 000 · 10 · 10⁻⁹ = 0,1 ms, kenarlar arasındaki 6,25 ms’nin çok altında: sayım kaybolmaz.',
      ],
      result: 'Kenarlar arası ≈ 6,25 ms; 0,1 ms’lik RC süzgeç ve FALLING kesmesi yeterli.',
    },
    code: {
      lang: 'cpp',
      title: 'Kesmeyle sayaç ve buton (KY-040)',
      src: `const int CLK = 2, DT = 3, SW = 4;
volatile long sayac = 0;

void donus() {                     // CLK düşen kenarında
  if (digitalRead(DT) == HIGH) sayac++;   // saat yönü
  else sayac--;
}

void setup() {
  pinMode(CLK, INPUT);
  pinMode(DT, INPUT);
  pinMode(SW, INPUT_PULLUP);
  attachInterrupt(digitalPinToInterrupt(CLK), donus, FALLING);
  Serial.begin(9600);
}

void loop() {
  if (digitalRead(SW) == LOW) sayac = 0;   // basınca sıfırla
  Serial.println(sayac);
  delay(100);
}`,
    },
    test: [
      'Beslemesiz kartta Ω kademesiyle CLK–GND ve DT–GND arasını ölç ve düğmeyi yavaşça çevir: her tıkta direnç sonsuz ile birkaç Ω arasında gidip gelmeli (pull-up dirençleri ölçümü ≈ 10 kΩ gösterebilir).',
      '5 V ver; CLK ve DT boşta ≈ 5 V okunmalı. Yavaş çevirirken iki kanalın sırayla 0’a düştüğünü gör.',
      'SW–GND arası: basılıyken ≈ 0 Ω, bırakınca sonsuz.',
      'Kodla test et: 20 tık saat yönünde +20, geri çevirince 0’a dönmeli. Fark varsa sıçrama var.',
    ],
    trouble: [
      ['Sayaç bazen geri gidiyor ya da çift sayıyor', 'Kontak sıçraması. CLK ve DT’ye 10 nF kondansatör ekle ya da durum makinesi tabanlı kütüphane (Encoder, RotaryEncoder) kullan.'],
      ['Yön ters', 'CLK ve DT bağlantılarını ya da koddaki ++ / −− satırlarını yer değiştir.'],
      ['Hızlı çevirince adım kaçıyor', 'loop() içinde yoklama (polling) yapılıyor; CLK’yı kesme pinine bağla, kesme fonksiyonunu kısa tut.'],
      ['Buton hep basılı okunuyor', 'SW pull-up’ı kartta yok: INPUT_PULLUP kullan.'],
      ['Her tıkta iki adım sayıyor', 'CHANGE kesmesi her iki kenarda tetikleniyor; FALLING kullan ya da sayacı 2’ye böl.'],
    ],
    equiv: [
      ['EC11 çıplak enkoder', 'Aynı parça kartsız; pull-up’lar mikrodenetleyiciden ya da dışarıdan verilir.'],
      ['Optik enkoder (600 darbe/tur)', 'Sıçrama yok, yüksek çözünürlük; motor konumu ve CNC için.'],
      ['AS5600 manyetik enkoder', 'Mutlak açı (12 bit), temassız, I2C ya da analog çıkış.'],
      ['Potansiyometre', 'Mutlak konum, sınırlı dönüş; tek analog pinle okunur.'],
    ],
    sim: 'Simülatör her “çevir” eyleminde 2 ms aralıklarla 4 adımlık temiz bir kuadratür dizisi üretir: saat yönünde CLK, ters yönde DT önce düşer; düğme açısı her tıkta 18° değişir. LOW seviyeler 50 Ω ile GND’ye, HIGH seviyeler 10 kΩ ile + ucuna bağlanarak çözülür; SW basılıyken GND’ye, değilken 10 kΩ ile + ucuna çekilir. Kontak sıçraması, gerçek dönüş hızı, mekanik tık hissi ve aşınma modellenmez.',
  },
  irrecv: {
    overview: [
      'Bu parça, VS1838B (ya da TSOP1838) tipi bir kızılötesi alıcı modül ile 21 tuşlu ince bir kumandadan oluşur. Alıcının siyah epoksi gövdesinin içinde bir fotodiyot, otomatik kazanç denetimli bir yükselteç, 38 kHz’e ayarlı bant geçiren bir süzgeç ve bir demodülatör bulunur. Çıkış doğrudan dijitaldir: 38 kHz’lik IR ışığı alındığı sürece LOW, alınmadığında HIGH’tır (aktif düşük).',
      'Kumandalar ışığı sürekli değil, 38 kHz ile açıp kapatarak (modüle ederek) gönderir; böylece alıcı güneş ve lambalardan gelen sabit IR ışığını görmezden gelir. Bu kumandanın kullandığı NEC protokolünde bir çerçeve 9 ms’lik başlangıç ışığı ve 4,5 ms boşlukla başlar, ardından 32 bit gelir: adres, adresin tersi, komut ve komutun tersi. Her bit 562,5 µs ışıkla başlar; ardından 562,5 µs boşluk 0’ı, 1687,5 µs boşluk 1’i gösterir. Tuş basılı tutulunca ≈ 108 ms’de bir kısa “tekrar” kodu gönderilir.',
      'Arduino IRremote kütüphanesi çıkış pinindeki darbe sürelerini ölçerek çerçeveyi çözer ve komut baytını decodedIRData.command alanına koyar. Alıcının çıkışında dahili bir pull-up vardır; çıkış doğrudan bir dijital pine bağlanabilir. Beslemeye 100 Ω + 4,7 µF RC süzgeç eklemek gürültüye karşı önerilir. Kullanım alanları: uzaktan kumandalı lamba, robot ve RGB şerit kontrolü, TV kumandasıyla bilgisayar kontrolü.',
    ],
    specsMore: [
      ['Protokol (kumanda)', 'NEC, adres 0x00'],
      ['Alma açısı', '≈ ±35°'],
      ['Kumanda pili', 'CR2025 (3 V)'],
    ],
    absmax: [
      ['Besleme gerilimi', '≈ 6 V'],
      ['Çıkış akımı', '≈ 5 mA'],
      ['Çalışma sıcaklığı', '≈ −20 … +85 °C'],
      ['Lehim sıcaklığı', '≈ 260 °C, 5 s (gövdeden ≥ 2 mm uzakta)'],
    ],
    elec: [
      ['Besleme gerilimi', '—', '2,7', '5,0', '5,5', 'V'],
      ['Besleme akımı', 'IR yok', '—', '≈ 1,5', '—', 'mA'],
      ['Taşıyıcı frekansı', '—', '—', '38', '—', 'kHz'],
      ['Tepe duyarlılık dalga boyu', '—', '—', '940', '—', 'nm'],
      ['Çıkış LOW gerilimi', 'IR alınırken', '—', '—', '0,4', 'V'],
      ['Alma mesafesi', 'kumanda ekseninde', '—', '≈ 8', '≈ 18', 'm'],
    ],
    package: [
      ['Alıcı', '3 bacaklı, ≈ 7 × 6 mm kubbeli epoksi gövde'],
      ['Modül kartı', '3 pin 2,54 mm: OUT, GND, VCC (+ durum LED’i)'],
      ['Kumanda', '≈ 86 × 40 × 7 mm, 21 tuş'],
    ],
    formulas: [
      { name: 'NEC çerçeve süresi', expr: 't = 9 + 4,5 + n1 · 2,25 + n0 · 1,125 + 0,5625  [ms]', note: 'n1, n0: 1 ve 0 bitlerinin sayısı; ters baytlar yüzünden n1 = n0 = 16.' },
      { name: 'Ham veri (IRremote, LSB önce)', expr: 'raw = (~cmd << 24) | (cmd << 16) | (~adr << 8) | adr', note: 'Sağlamada komut ile tersinin toplamı 0xFF olmalı.' },
      { name: 'Taşıyıcı periyodu', expr: 'T = 1 / 38 kHz ≈ 26,3 µs', note: 'Bir 562,5 µs’lik darbe ≈ 21 taşıyıcı periyodudur.' },
    ],
    example: {
      title: '“CH−” tuşunun NEC çerçevesi',
      given: ['Kumanda adresi: 0x00', 'CH− tuşunun komut kodu: 0x45', 'NEC zamanlaması: 0 biti 1,125 ms, 1 biti 2,25 ms'],
      steps: [
        'Baytlar: adres 0x00, ters adres 0xFF, komut 0x45, ters komut 0xBA.',
        'IRremote’un 32 bitlik ham değeri: 0xBA45FF00 (en anlamlı bayt ters komut).',
        'Bit sayımı: adres + tersi 8 adet 1, komut + tersi 8 adet 1 → 16 adet 1, 16 adet 0.',
        'Süre: 9 + 4,5 + 16 · 2,25 + 16 · 1,125 + 0,5625 ≈ 68,1 ms.',
      ],
      result: 'command = 0x45, decodedRawData = 0xBA45FF00, çerçeve ≈ 68 ms.',
    },
    code: {
      lang: 'cpp',
      title: 'Kumandayla LED açıp kapatmak (IRremote)',
      src: `#include "IRremote.hpp"
const int IR_PIN = 11;
const int LED = 13;

void setup() {
  IrReceiver.begin(IR_PIN, ENABLE_LED_FEEDBACK);
  pinMode(LED, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  if (IrReceiver.decode()) {
    int kod = IrReceiver.decodedIRData.command;
    Serial.println(kod, HEX);
    if (kod == 0x0C) digitalWrite(LED, HIGH);   // "1"
    if (kod == 0x18) digitalWrite(LED, LOW);    // "2"
    IrReceiver.resume();                        // sonrakini bekle
  }
}`,
    },
    test: [
      'Alıcıyı besle ve OUT–GND gerilimini ölç: IR yokken ≈ VCC olmalı.',
      'Kumandayı alıcıya doğrultup bir tuşa bas: multimetrede gerilim belirgin düşer (darbeler ortalaması); modüldeki LED yanıp söner.',
      'Kumandanın LED’ini telefon kamerasıyla izle (ön kamera bazen IR süzgeçlidir, arka kamerayı dene): basınca mor ışık görünmeli. Görünmüyorsa pil bitmiştir.',
      'IRremote örneğiyle seri monitörde her tuşun komutunu gör; aynı tuş hep aynı kodu vermeli.',
    ],
    trouble: [
      ['Hiç kod gelmiyor', 'Pin sırası modüle göre farklı (OUT, GND, VCC) – çıplak alıcıda yanlış bağlamak onu bozar. Kumanda pilini ve kütüphane sürümünü (IrReceiver API) kontrol et.'],
      ['Rastgele kodlar geliyor', 'Floresan / LED lamba ya da güneş ışığı. Alıcıyı gölgele, beslemeye RC süzgeç ekle.'],
      ['Basılı tutunca 0 ya da 0xFFFFFFFF geliyor', 'NEC tekrar kodu: decodedIRData.flags ile tekrarı ayırt et ya da son geçerli komutu kullan.'],
      ['Menzil çok kısa', 'Kumanda pili zayıf ya da alıcı başka frekans için (36 / 40 kHz). 38 kHz alıcı kullan.'],
      ['Servo ya da tone() ile birlikte bozuluyor', 'Aynı zamanlayıcı (timer) çakışması; kütüphanenin zamanlayıcı ayarını değiştir.'],
    ],
    equiv: [
      ['TSOP38238 (Vishay)', 'Daha iyi gürültü bağışıklığı, 2,5 – 5,5 V; aynı bacak sırası (OUT, GND, VCC).'],
      ['433 MHz RF alıcı + kumanda', 'Duvar arkasından çalışır, görüş hattı gerekmez; farklı kütüphane (RCSwitch).'],
      ['Bluetooth (HC-05) + telefon', 'Çift yönlü veri, daha fazla tuş/arayüz; daha karmaşık.'],
    ],
    sim: 'Simülatörde IR ışığı ve 38 kHz darbeleri modellenmez: kumanda panelinde basılan tuşun NEC komut kodu bir kuyruğa eklenir ve IrReceiver.decode(), OUT ucu begin() ile verilen pine bağlı ve modül en az 3 V ile beslenmişse bu kodu döndürür (adres 0, protokol NEC, decodedRawData NEC biçiminde); resume() kuyruktaki kodu siler. OUT ucu 20 kΩ ile VCC’ye çekilir, besleme akımı 1,5 mA kabul edilir. Tekrar kodları, mesafe, açı, ortam ışığı gürültüsü ve diğer protokoller modellenmez.',
  },
  tm1637: {
    overview: [
      'Bu modül, iki noktası (:) olan 4 haneli 7 segmentli bir LED gösterge ile onu süren TM1637 entegresinden oluşur. TM1637, haneleri çoklayarak (multiplexing) sırayla yakar, her segmenti sabit akımla sürer ve parlaklığı 8 kademede PWM ile ayarlar. Gösterge yalnız iki veri kablosu (CLK ve DIO) ile kontrol edildiği için pinleri kısıtlı kartlarda bile kolayca kullanılır; ortadaki iki nokta saat göstermek için idealdir.',
      'TM1637’nin iki telli arayüzü I2C’ye benzer ama I2C değildir: adres yoktur, veri LSB (en düşük bit) önce gönderilir ve aynı hatta yalnız bir gösterge bulunabilir. Bu nedenle Wire kütüphanesi değil, TM1637Display gibi bit-bang yapan bir kütüphane kullanılır ve CLK/DIO herhangi iki dijital pine bağlanabilir. Her hane bir baytla temsil edilir: 0 – 6. bitler a – g segmentleri, 7. bit ise nokta ya da (ikinci hanede) iki noktadır.',
      'Entegrenin ayrıca 16 tuşa kadar klavye tarama özelliği vardır ama bu modülde kullanılmaz. Simülatörde gösterge kırmızı, mavi, yeşil ya da beyaz seçilebilir. Kullanım alanları: dijital saat ve kronometre, geri sayım sayacı, sıcaklık göstergesi, skor tabelası, ölçü aletlerinin sayısal göstergeleri.',
    ],
    specsMore: [
      ['Parlaklık kademeleri', 'Doluluk 1/16, 2/16, 4/16, 10/16, 11/16, 12/16, 13/16, 14/16'],
      ['Hane bayt biçimi', 'bit 0 – 6: a – g, bit 7: nokta / iki nokta'],
      ['Hane yüksekliği', '0,36″ (≈ 9 mm), yaygın modül'],
    ],
    absmax: [
      ['Mantık besleme gerilimi', '−0,5 … +7,0 V'],
      ['Giriş gerilimi (CLK, DIO)', '−0,5 … VDD + 0,5 V'],
      ['Çalışma sıcaklığı', '−40 … +80 °C'],
      ['Toplam akım (tüm segmentler)', '≈ 80 mA tepe (en yüksek parlaklık)'],
    ],
    elec: [
      ['Besleme gerilimi', '—', '3,3', '5,0', '5,5', 'V'],
      ['Akım', 'ekran kapalı', '—', '≈ 2', '—', 'mA'],
      ['Akım', '"88:88", en yüksek parlaklık', '—', '≈ 60 – 80', '—', 'mA'],
      ['Segment sürme akımı', 'tepe', '—', '≈ 20', '—', 'mA'],
    ],
    package: [
      ['Kart', '≈ 42 × 24 × 12 mm'],
      ['Pinler', '4 pin 2,54 mm açılı: CLK, DIO, VCC, GND'],
    ],
    formulas: [
      { name: 'Segment baytı', expr: 'b = Σ 2^i  (yanan segmentler, a = 0 … g = 6)', note: '“H” = b + c + e + f + g = 0x76.' },
      { name: 'İki nokta', expr: 'showNumberDecEx(n, 0x40)', note: '0x40 maskesi ikinci hanenin 7. bitini (iki nokta) yakar.' },
      { name: 'Ortalama akım', expr: 'I ≈ Ibekleme + nsegment · Iseg · doluluk', note: 'Parlaklık kademesiyle doğrusal azalır.' },
      { name: 'Saat gösterimi', expr: 'n = saat · 100 + dakika', note: '12:34 için 1234 gönderilir.' },
    ],
    example: {
      title: '“12:34” göstermek ve akım tahmini',
      given: ['Gösterilecek: 12:34 (iki nokta açık)', 'Parlaklık 7 (14/16)', 'Simülatör yaklaşımı: 2 mA + yanan segment başına 2 mA'],
      steps: [
        'Kod: display.showNumberDecEx(1234, 0x40, true) → haneler 0x06, 0x5B|0x80, 0x4F, 0x66.',
        'Yanan segmentler: “1” = 2, “2” = 5, “3” = 5, “4” = 4, iki nokta = 1 → toplam 17.',
        'Simülatördeki akım: 2 + 17 · 2 = 36 mA.',
        'Örnek özel karakter: “H” = b, c, e, f, g → 2 + 4 + 16 + 32 + 64 = 118 = 0x76; setSegments ile gönderilir.',
      ],
      result: '“12:34” ≈ 36 mA; “H” harfi için segment baytı 0x76.',
    },
    code: {
      lang: 'cpp',
      title: 'Dakika:saniye kronometresi (TM1637Display)',
      src: `#include "TM1637Display.h"
const int CLK = 2, DIO = 3;
TM1637Display ekran(CLK, DIO);

void setup() {
  ekran.setBrightness(5);          // 0 – 7
  ekran.clear();
}

void loop() {
  unsigned long s = millis() / 1000;
  int dk = (s / 60) % 100;
  int sn = s % 60;
  // iki noktayı her saniye yakıp söndür
  uint8_t nokta = (s % 2) ? 0x40 : 0;
  ekran.showNumberDecEx(dk * 100 + sn, nokta, true);
  delay(100);
}`,
    },
    test: [
      'Modülü 5 V ile besle: kodsuz durumda ekran kapalıdır, akım ≈ 2 mA.',
      'Kütüphane örneğini çalıştır; “8888” ve iki nokta tüm segmentleri yakar: eksik segment varsa LED ya da lehim arızası.',
      'Parlaklığı 0’dan 7’ye çıkararak akımın kademeli arttığını ölç.',
      'CLK ve DIO boşta pull-up dirençleriyle VCC’de olmalı (kartta 10 kΩ).',
    ],
    trouble: [
      ['Ekran hiç yanmıyor', 'CLK ve DIO yer değiştirmiş ya da setBrightness çağrılmamış (bazı kütüphane sürümlerinde varsayılan kapalı).'],
      ['Rastgele segmentler yanıyor', 'Kablolar uzun, besleme zayıf; kartın VCC’sine 100 nF + 10 µF ekle, kabloları kısalt.'],
      ['Başta sıfırlar görünmüyor', 'showNumberDec(n, true) ile baştaki sıfırları göster (leading_zero).'],
      ['Wire ile bir I2C tarayıcı göstergeyi bulamıyor', 'Normal: TM1637 I2C değildir, adresi yoktur.'],
      ['Ondalık nokta yanmıyor', 'Çoğu TM1637 saat modülünde yalnız orta iki nokta bağlıdır; ondalık noktalı model gerekir.'],
    ],
    equiv: [
      ['MAX7219 8 haneli gösterge', 'SPI benzeri, 8 hane ve ondalık noktalar; zincirlenebilir.'],
      ['TM1638 modülü', '8 hane + 8 LED + 8 buton tek kartta.'],
      ['HT16K33 I2C gösterge', 'Gerçek I2C, adreslenebilir; aynı hatta birden çok gösterge.'],
      ['74HC595 ile çıplak 7 segment', 'Daha çok pin ve yazılımla çoklama gerekir; öğretici.'],
    ],
    sim: 'Simülatör göstergenin içeriğini kartın TM1637Display nesnesinden okur (CLK pini eşleştirilir); showNumberDec, showNumberDecEx (iki nokta maskesiyle), setSegments, encodeDigit ve setBrightness(0 – 7, açık/kapalı) desteklenir. Besleme 3 V’un altındaysa ekran söner. Akım 2 mA artı yanan segment başına 2 mA olarak hesaplanır; parlaklık akımı değiştirmez. İki telli protokolün zamanlaması, DIO bağlantısı, klavye tarama ve gerçek segment akımı modellenmez.',
  },
  max7219: {
    overview: [
      'Bu modül 8 × 8 = 64 kırmızı LED’li bir nokta matris (ortak katotlu 1088AS tipi) ile onu süren MAX7219 entegresinden oluşur. MAX7219 aslında 8 haneli 7 segment göstergeler için tasarlanmış bir sürücüdür: her “hane” matrisin bir satırına, her “segment” bir sütununa karşılık gelir. Entegre satırları ≈ 800 Hz’de sırayla tarar, her LED’i tek bir RSET direnciyle ayarlanan sabit akımla sürer ve yanan noktaları kendi 8 × 8 bitlik belleğinde tutar; mikrodenetleyici yalnız değişen satırları gönderir.',
      'Arayüz SPI benzeridir: DIN (veri), CLK (saat) ve CS / LOAD (yükle) hatları kullanılır. Her komut 16 bittir: üst 4 bit kullanılmaz, sonraki 4 bit kayıt adresini (1 – 8 satırlar, 0x9 kod çözme, 0xA parlaklık, 0xB tarama sınırı, 0xC kapatma, 0xF test), alt 8 bit veriyi taşır. CS yükselince veri yazmaçlara aktarılır. Modülün DOUT çıkışı bir sonrakinin DIN’ine bağlanarak 4, 8 ya da daha fazla matris zincirlenir; her CS darbesinden önce zincirdeki her modül için 16 bit gönderilir.',
      'Parlaklık 16 kademede (0 – 15) dahili PWM ile ayarlanır; açılışta entegre kapatma (shutdown) kipindedir ve ilk iş olarak uyandırılmalıdır. Tüm LED’ler en yüksek parlaklıkta yanınca modül ≈ 300 mA’e kadar akım çekebilir; birden çok matris için ayrı 5 V kaynak gerekir. Kullanım alanları: kayan yazı tabelası, basit animasyonlar ve oyunlar (yılan, tetris), VU metre, saat ve ikon gösterimi.',
    ],
    specsMore: [
      ['Parlaklık', '16 kademe (doluluk 1/32 … 31/32)'],
      ['Tarama frekansı', '≈ 800 Hz (8 satır)'],
      ['Kapatma akımı', '≈ 150 µA'],
    ],
    absmax: [
      ['Besleme gerilimi V+', '−0,3 … +6 V'],
      ['Giriş gerilimi (DIN, CLK, CS)', '−0,3 … V+ + 0,3 V'],
      ['DIG (satır) akımı', '500 mA'],
      ['SEG (sütun) akımı', '100 mA'],
      ['Çalışma sıcaklığı', '0 … +70 °C (MAX7219C)'],
    ],
    elec: [
      ['Besleme gerilimi', '—', '4,0', '5,0', '5,5', 'V'],
      ['Segment tepe akımı', 'RSET = 10 kΩ', '—', '≈ 40', '—', 'mA'],
      ['Besleme akımı', 'tümü yanık, parlaklık 15', '—', '≈ 330', '—', 'mA'],
      ['Saat frekansı', '—', '—', '—', '10', 'MHz'],
      ['Giriş HIGH eşiği', '—', '3,5', '—', '—', 'V'],
      ['Kapatma kipinde akım', '—', '—', '150', '—', 'µA'],
    ],
    package: [
      ['Kart', '≈ 32 × 32 mm (SMD sürüm) · ≈ 50 × 32 mm (DIP sürüm)'],
      ['Matris', '1088AS, Ø3 mm noktalar, 8 × 8'],
      ['Giriş / çıkış', '5 pin: VCC, GND, DIN, CS, CLK ve karşı tarafta DOUT ile aynı sıra'],
      ['Sürücü', 'MAX7219 DIP-24 ya da SOIC-24'],
    ],
    formulas: [
      { name: 'Ortalama doluluk', expr: 'D = (2 · n + 1) / 32', note: 'n: setIntensity değeri (0 – 15).' },
      { name: 'Segment akımı', expr: 'ISEG ≈ 100 · ISET (RSET’e bağlı)', note: 'Modüldeki 10 kΩ RSET ≈ 40 mA tepe verir.' },
      { name: 'Besleme akımı (tahmini)', expr: 'I ≈ ISEG · yanan_sütun_sayısı · D', note: 'Her an tek satır yanar; tüm sütunlar yanıksa 8 · ISEG.' },
      { name: 'Satır baytı', expr: 'b = Σ 2^(7 − sütun)', note: 'setRow(0, satır, b); sütun 0 en soldaki (en anlamlı bit).' },
    ],
    example: {
      title: 'Tam dolu matrisin akımı ve gönderme süresi',
      given: ['Tüm 64 LED yanık, setIntensity(0, 8)', 'Segment tepe akımı ≈ 40 mA', 'shiftOut ile ≈ 100 kHz’lik bit hızı'],
      steps: [
        'Doluluk: D = (2 · 8 + 1) / 32 = 17 / 32 ≈ 0,53.',
        'Her an bir satırın 8 LED’i yanar: tepe 8 · 40 = 320 mA; ortalama ≈ 320 · 0,53 = 170 mA.',
        'Tüm ekranı güncellemek için 8 satır · 16 bit = 128 bit; 100 kHz’de 128 / 100 000 ≈ 1,28 ms.',
        'Dört modül zincirlenirse süre 4 katına (≈ 5,1 ms), akım da yaklaşık 4 katına çıkar: ayrı 5 V / 2 A kaynak kullan.',
      ],
      result: 'Parlaklık 8’de ≈ 170 mA; tam ekran güncellemesi ≈ 1,3 ms.',
    },
    code: {
      lang: 'cpp',
      title: 'Kalp ikonu (LedControl)',
      src: `#include "LedControl.h"
// DIN, CLK, CS, modül sayısı
LedControl lc(12, 11, 10, 1);
byte kalp[8] = {0x00, 0x66, 0xFF, 0xFF, 0xFF, 0x7E, 0x3C, 0x18};

void setup() {
  lc.shutdown(0, false);     // açılışta kapalı: uyandır
  lc.setIntensity(0, 8);     // 0 – 15
  lc.clearDisplay(0);
}

void loop() {
  for (int r = 0; r < 8; r++) lc.setRow(0, r, kalp[r]);
  delay(500);
  lc.clearDisplay(0);
  delay(500);
}`,
    },
    test: [
      'Modülü 5 V ile besle: kodsuz durumda tüm LED’ler sönük olmalı (shutdown kipi); bazı modüller açılışta rastgele nokta gösterebilir.',
      'Bir kodla test kaydını aç (0x0F = 1) ya da tüm satırlara 0xFF yaz: 64 LED’in hepsi yanmalı. Sönük nokta, LED ya da matris soketi arızasıdır.',
      'Akımı parlaklık 0 ve 15’te ölç: belirgin, kademeli fark olmalı.',
      'Zincirde ikinci modül çalışmıyorsa birinci modülün DOUT çıkışını ve kablo sırasını kontrol et.',
    ],
    trouble: [
      ['Hiçbir LED yanmıyor', 'shutdown(0, false) çağrılmamış, CS/CLK/DIN pin sırası koddakinden farklı ya da DOUT tarafına bağlanmış.'],
      ['Görüntü ayna gibi ters ya da 90° dönük', 'Matris karta farklı yönde takılı; satır/sütun eşlemesini yazılımda çevir ya da matrisi 180° döndür.'],
      ['Rastgele titreme, bozuk noktalar', 'Uzun kablolar ve zayıf besleme; VCC’ye 10 µF + 100 nF koy, kabloları kısalt.'],
      ['Arduino sıfırlanıyor', 'Çok modül tam parlaklıkta: akımı düşür ya da ayrı kaynak kullan.'],
      ['3,3 V kartla güvenilmez çalışıyor', 'Giriş HIGH eşiği 3,5 V; seviye dönüştürücü kullan ya da modülü daha düşük VCC ile besle (parlaklık düşer).'],
    ],
    equiv: [
      ['FC-16 4’lü matris modülü', 'Dört MAX7219 + matris tek kartta; MD_Parola ile kayan yazı.'],
      ['MAX7219 8 haneli 7 segment', 'Aynı entegre, kod çözme kipiyle sayısal gösterge.'],
      ['HT16K33 matris arka kartı', 'I2C, adreslenebilir; daha az pin, daha yavaş.'],
      ['WS2812B 8 × 8 panel', 'Her nokta RGB; renkli ama çok daha fazla akım.'],
    ],
    sim: 'Simülatör matrisin içeriğini kartın LedControl nesnesinden (DIN pini eşleştirilerek) okur; shutdown, setIntensity (0 – 15), clearDisplay, setLed, setRow ve setColumn desteklenir, zincirdeki yalnız ilk modül gösterilir. Besleme 3 V’un altında ya da shutdown kipindeyken ekran söner. Akım 3 mA artı yanan LED başına 4 mA · (parlaklık / 15) olarak hesaplanır. SPI zamanlaması, CS/CLK bağlantısı, kod çözme ve tarama sınırı kayıtları, 3,3 V giriş eşiği ve tarama titreşimi modellenmez.',
  },
  mpu6050: {
    overview: [
      'MPU6050 (InvenSense / TDK), tek yongada 3 eksenli bir MEMS ivmeölçer ile 3 eksenli bir MEMS jiroskopu birleştiren 6 eksenli bir hareket sensörüdür. İvmeölçer, yaylara asılı mikroskobik bir kütlenin ivme altında kaymasını kapasite değişimiyle ölçer; durgun hâlde yalnız yerçekimini (1 g) gördüğü için kartın eğimi buradan hesaplanır. Jiroskop ise titreşen yapılara etki eden Coriolis kuvvetinden açısal hızı (°/s) ölçer. Her eksen 16 bitlik bir ADC ile sayısallaştırılır.',
      'Ölçüm aralıkları yazılımla seçilir: ivmede ±2, ±4, ±8, ±16 g (16384 … 2048 LSB/g), jiroskopta ±250 … ±2000 °/s (131 … 16,4 LSB/(°/s)). Yonga ayrıca bir sıcaklık sensörü, 1024 baytlık FIFO ve ölçümleri birleştirip yönelim hesaplayabilen bir dijital hareket işlemcisi (DMP) içerir. GY-521 kartında 3,3 V regülatör ve I2C pull-up’ları vardır; adres AD0 ucu GND’de iken 0x68, VCC’de iken 0x69’dur, böylece aynı hatta iki sensör kullanılabilir.',
      'İvmeölçer uzun vadede doğru ama titreşime çok duyarlıdır; jiroskop kısa vadede pürüzsüz ama zamanla kayar (integral hatası). Bu yüzden eğim açısı genellikle ikisini birleştiren bir tamamlayıcı (complementary) ya da Kalman süzgeciyle hesaplanır. Pusula (manyetometre) olmadığı için yatay düzlemdeki dönüş (yaw) zamanla kayar. Kullanım alanları: kendini dengeleyen robot, drone ve gimbal, hareket algılayan oyun kumandası, adım sayar, su terazisi.',
    ],
    specsMore: [
      ['Duyarlılık (ivme)', '16384 / 8192 / 4096 / 2048 LSB/g'],
      ['Duyarlılık (jiroskop)', '131 / 65,5 / 32,8 / 16,4 LSB/(°/s)'],
      ['Sıcaklık', 'T = ham / 340 + 36,53 °C'],
    ],
    absmax: [
      ['Yonga besleme VDD', '−0,5 … +6 V (çalışma 2,375 – 3,46 V)'],
      ['GY-521 modül beslemesi', '≈ 5,5 V (kart üstü regülatörle)'],
      ['Darbe ivmesi', '10 000 g, 0,2 ms'],
      ['Çalışma sıcaklığı', '−40 … +85 °C'],
    ],
    elec: [
      ['Modül besleme gerilimi', 'GY-521', '3,3', '5,0', '5,5', 'V'],
      ['Çalışma akımı', 'ivme + jiro', '—', '3,9', '—', 'mA'],
      ['I2C saat frekansı', '—', '—', '—', '400', 'kHz'],
      ['İvme sıfır kayması', '±2 g, 25 °C', '—', '±50', '—', 'mg'],
      ['Jiroskop sıfır kayması', '25 °C', '—', '±20', '—', '°/s'],
      ['Jiroskop çıkış hızı', '—', '—', '—', '8', 'kHz'],
    ],
    package: [
      ['Yonga', 'QFN-24, 4 × 4 × 0,9 mm'],
      ['GY-521 kartı', '≈ 21 × 16 mm, 2 × Ø3 mm delik'],
      ['Pinler', '8 pin: VCC, GND, SCL, SDA, XDA, XCL, AD0, INT'],
      ['Eksenler', 'Kart üstünde X ve Y okla işaretli; Z karta dik'],
    ],
    formulas: [
      { name: 'Ham → ivme', expr: 'a [g] = ham / 16384', note: '±2 g aralığında; diğer aralıklarda duyarlılığa böl.' },
      { name: 'Ham → açısal hız', expr: 'ω [°/s] = ham / 131', note: '±250 °/s aralığında.' },
      { name: 'Eğim açıları', expr: 'roll = atan2(ay, az)   ·   pitch = atan2(−ax, √(ay² + az²))', note: 'Yalnız durgun ya da yavaş hareket için doğru.' },
      { name: 'Tamamlayıcı süzgeç', expr: 'θ = 0,98 · (θ + ω · Δt) + 0,02 · θivme', note: 'Jiroskop kısa vadede, ivmeölçer uzun vadede baskın.' },
      { name: 'Sıcaklık', expr: 'T = ham / 340 + 36,53', note: 'Yonga sıcaklığıdır; ortamdan birkaç derece yüksek.' },
    ],
    example: {
      title: 'Ham ivme verisinden yan yatma (roll) açısı',
      given: ['Aralık: ±2 g (16384 LSB/g)', 'Ham değerler: ax = 0, ay = 8192, az = 14 189', 'Sıcaklık ham değeri: −1200'],
      steps: [
        'İvmeler: ay = 8192 / 16384 = 0,5 g; az = 14 189 / 16384 ≈ 0,866 g; toplam ≈ 1 g (kart durgun).',
        'roll = atan2(0,5; 0,866) ≈ 30,0°. pitch = atan2(0, 1) = 0°.',
        'Jiroskop ham değeri 655 ise: ω = 655 / 131 = 5 °/s.',
        'Sıcaklık: T = −1200 / 340 + 36,53 ≈ 33,0 °C.',
      ],
      result: 'Kart X ekseni etrafında ≈ 30° yatık, yonga sıcaklığı ≈ 33 °C.',
    },
    code: {
      lang: 'cpp',
      title: 'Eğim açılarını okumak (MPU6050_light)',
      src: `#include "Wire.h"
#include "MPU6050_light.h"
MPU6050 mpu(Wire);

void setup() {
  Serial.begin(9600);
  Wire.begin();
  byte durum = mpu.begin();       // 0 = bulundu
  if (durum != 0) Serial.println("MPU6050 yok!");
  delay(1000);
  mpu.calcOffsets();              // kart düz ve hareketsizken
}

void loop() {
  mpu.update();
  Serial.print("X: ");
  Serial.print(mpu.getAngleX());
  Serial.print("  Y: ");
  Serial.println(mpu.getAngleY());
  delay(100);
}`,
    },
    test: [
      'Modülü besle (3,3 – 5 V); kart üstündeki LED yanmalı. I2C tarayıcı 0x68 (AD0 = 1 ise 0x69) bulmalı.',
      'Kart masada düzken ham ivmeyi oku: ax ≈ 0, ay ≈ 0, az ≈ +16384 (1 g). Kartı ters çevir: az ≈ −16384.',
      'Kart hareketsizken jiroskop değerleri sıfıra yakın (birkaç °/s içinde) olmalı; büyük sabit değer kalibrasyon gerektirir.',
      'Kartı 90° yatırınca ilgili eksenin açısı ≈ 90° göstermeli.',
    ],
    trouble: [
      ['Sensör bulunamıyor', 'SDA/SCL ters (Uno: A4 SDA, A5 SCL), AD0 yüzdüğü için adres 0x69 olmuş ya da besleme eksik.'],
      ['Açı yavaş yavaş kayıyor', 'Jiroskop integral kayması. calcOffsets ile kalibre et, tamamlayıcı süzgeç kullan; yaw için manyetometre gerekir.'],
      ['Değerler titriyor', 'Mekanik titreşim (motor); sensörü yumuşak ara parça ile monte et, dijital alçak geçiren süzgeci (DLPF) aç.'],
      ['Okuma birden donuyor', 'I2C hattı kilitlenmiş (uzun kablo, gürültü); kabloyu kısalt, Wire.setWireTimeout kullan.'],
      ['Açılar ±90° civarında sapıtıyor', 'Euler açılarında gimbal kilidi; tam yönelim için kuaterniyon (DMP) kullan.'],
    ],
    equiv: [
      ['MPU9250 / ICM-20948', '9 eksen (manyetometre dahil): kaymasız yaw.'],
      ['ICM-42688-P / BMI270', 'Daha düşük gürültü ve kayma; yeni tasarımlar için.'],
      ['ADXL345', 'Yalnız 3 eksen ivme, düşük güç; eğim ve darbe algılama.'],
      ['BNO055', 'Kendi içinde füzyon yapıp doğrudan mutlak yönelim veren 9 eksen sensör.'],
    ],
    sim: 'Simülatör MPU6050’yi I2C hattına bağlı ve en az 3 V ile beslenen bir cihaz olarak bulur (tarayıcıda 0x68). MPU6050_light benzeri sınıf, X/Y eğim kaydırıcılarını doğrudan getAngleX/Y olarak döndürür; ivme değerleri bu açılardan (getAccX = −sin Y, getAccY = sin X, getAccZ = cos X · cos Y) hesaplanır, jiroskop değerleri yalnız robot dünyası (ör. denge robotu) yazarsa sıfırdan farklıdır, getAngleZ jiroskop Z’nin integralidir, sıcaklık ayardan gelir. Akım 4 mA kabul edilir. Gürültü, sıfır kayması, aralık seçimi, ham kayıt okuma (Wire ile), 0x69 adresi, FIFO, DMP ve kesme pini modellenmez.',
  },
  hc05: {
    overview: [
      'HC-05, CSR BC417 Bluetooth yongası, flash bellek ve anteni taşıyan küçük bir modülün, regülatör ve LED’li bir taşıyıcı karta lehimlenmiş hâlidir. Klasik Bluetooth 2.0 + EDR ve seri port profili (SPP) kullanır: mikrodenetleyicinin UART’ına bağlanır ve telefondan ya da bilgisayardan gelen veriyi seri port verisi gibi aktarır. Kod tarafında hiçbir Bluetooth kütüphanesi gerekmez; Serial ya da SoftwareSerial ile yazmak ve okumak yeterlidir.',
      'Modülün iki çalışma kipi vardır. Veri kipinde varsayılan ayarlar 9600 baud, 8N1, ad “HC-05”, eşleşme şifresi 1234 (ya da 0000) şeklindedir. EN (KEY) ucu HIGH iken açılırsa AT komut kipine girer ve 38400 baud ile AT+NAME, AT+PSWD, AT+UART, AT+ROLE gibi komutlarla adı, şifreyi, hızı ve rolü (bağımlı / yönetici) değiştirilebilir. HC-05 yönetici (master) olabildiği için iki modül birbirine bağlanabilir; benzeri HC-06 yalnız bağımlıdır.',
      'Taşıyıcı karttaki regülatör sayesinde VCC 3,6 – 6 V olabilir, ancak RXD girişi 3,3 V mantık seviyesindedir: 5 V’luk Arduino TX çıkışı ile RXD arasına 1 kΩ / 2 kΩ gerilim bölücü konmalıdır. TXD’nin 3,3 V çıkışı Arduino tarafından HIGH olarak okunur. Kart LED’i hızlı yanıp sönüyorsa bağlantı bekleniyor, iki kez kısa yanıp duruyorsa bağlıdır; STATE ucu bağlantı varken HIGH olur. iPhone klasik Bluetooth SPP desteklemediği için Android telefon gerekir.',
    ],
    specsMore: [
      ['Bluetooth', 'v2.0 + EDR, Sınıf 2'],
      ['Varsayılan şifre', '1234'],
      ['AT kipi hızı', '38400 baud (EN = HIGH ile açılış)'],
    ],
    absmax: [
      ['VCC (taşıyıcı kart)', '6 V'],
      ['Mantık pinleri (RXD, EN)', '3,6 V (BC417 3,3 V yonga)'],
      ['Çalışma sıcaklığı', '≈ −20 … +75 °C'],
      ['RF çıkış gücü', '≈ +4 dBm (Sınıf 2)'],
    ],
    elec: [
      ['VCC', 'taşıyıcı kart', '3,6', '5,0', '6,0', 'V'],
      ['Akım', 'eşleşme bekliyor', '—', '≈ 30 – 40', '—', 'mA'],
      ['Akım', 'bağlı, veri yok', '—', '≈ 8', '—', 'mA'],
      ['Mantık seviyesi', 'RXD, TXD', '—', '3,3', '—', 'V'],
      ['Seri hız', 'AT+UART ile', '9600', '9600', '1 382 400', 'baud'],
      ['Menzil', 'açık alan', '—', '≈ 10', '—', 'm'],
    ],
    package: [
      ['Kart', '≈ 37 × 16 mm (taşıyıcı ile)'],
      ['Pinler', '6 pin 2,54 mm: STATE, RXD, TXD, GND, VCC, EN'],
      ['AT butonu', 'Bazı kartlarda EN yerine buton'],
      ['Anten', 'Yonga üstü PCB anten (çevresinde metal olmamalı)'],
    ],
    formulas: [
      { name: 'RXD bölücüsü', expr: 'VRX = 5 · R2 / (R1 + R2)', note: 'R1 = 1 kΩ (TX tarafı), R2 = 2 kΩ (GND tarafı) → 3,33 V.' },
      { name: 'Bayt süresi', expr: 't = 10 / baud', note: '8N1’de 1 başlangıç + 8 veri + 1 dur biti.' },
      { name: 'Veri hızı', expr: 'bayt/s = baud / 10', note: '9600 baud → 960 bayt/s.' },
    ],
    example: {
      title: 'RXD gerilim bölücüsü ve mesaj süresi',
      given: ['Arduino TX: 5 V', 'Bölücü: R1 = 1 kΩ, R2 = 2 kΩ', 'Gönderilen mesaj: 20 karakter, 9600 baud'],
      steps: [
        'RXD gerilimi: 5 · 2 / (1 + 2) ≈ 3,33 V; 3,6 V sınırının altında.',
        'Bölücüden geçen akım (TX HIGH iken): 5 / 3000 ≈ 1,67 mA; pin için sorun değil.',
        'Mesaj süresi: 20 · 10 / 9600 ≈ 20,8 ms.',
        'TXD (3,3 V) doğrudan Arduino RX’e bağlanır: 3,3 V, Uno’nun HIGH eşiğinin (≈ 3 V) üstündedir.',
      ],
      result: 'RXD ≈ 3,33 V; 20 karakter ≈ 21 ms’de gönderilir.',
    },
    code: {
      lang: 'cpp',
      title: 'Telefondan LED kontrolü (SoftwareSerial)',
      src: `#include "SoftwareSerial.h"
SoftwareSerial bt(10, 11);   // RX = 10 (HC-05 TXD), TX = 11 (bölücü ile RXD)
const int LED = 13;

void setup() {
  pinMode(LED, OUTPUT);
  bt.begin(9600);
  Serial.begin(9600);
  bt.println("Hazir: 1 = ac, 0 = kapat");
}

void loop() {
  if (bt.available()) {
    char c = bt.read();
    if (c == '1') { digitalWrite(LED, HIGH); bt.println("LED acik"); }
    if (c == '0') { digitalWrite(LED, LOW);  bt.println("LED kapali"); }
    Serial.write(c);
  }
}`,
    },
    test: [
      'Modülü 5 V ile besle: kart LED’i hızlı yanıp sönmeli (≈ 2 Hz), akım ≈ 30 – 40 mA.',
      'Android telefonda Bluetooth taramasında “HC-05” görünmeli; 1234 ile eşleştir.',
      'Bir Bluetooth seri terminal uygulamasıyla bağlan: LED iki kısa yanıp duraklama düzenine geçmeli, STATE ucu HIGH olmalı.',
      'Arduino tarafında TXD → RX, RXD → TX (bölücü ile) çapraz bağla; telefondan yazılan karakter seri monitörde görünmeli.',
    ],
    trouble: [
      ['Telefon modülü bulamıyor', 'Besleme yetersiz ya da iPhone kullanılıyor (klasik SPP yok). Android cihaz dene; LED yanıp sönüyor mu kontrol et.'],
      ['Bağlanıyor ama veri gelmiyor', 'TX/RX düz bağlanmış (çapraz olmalı) ya da baud hızı farklı. Kod 9600, modül 9600 olmalı.'],
      ['Uno’ya kod yüklenmiyor', 'HC-05 pin 0/1’e (donanım seri) bağlı; yükleme sırasında modülü çıkar ya da SoftwareSerial ile başka pinler kullan.'],
      ['AT komutlarına yanıt yok', 'EN HIGH iken modüle güç verilmeli (ya da buton basılı) ve hız 38400 olmalı; satır sonu “\\r\\n” gönder.'],
      ['Rastgele karakterler geliyor', 'Ortak GND yok ya da RXD’ye 5 V doğrudan uygulanmış; bölücü ve GND bağlantısını kontrol et.'],
    ],
    equiv: [
      ['HC-06', 'Yalnız bağımlı (slave), 4 pin, daha az AT komutu; telefonla basit bağlantı için yeterli.'],
      ['HM-10 (BLE 4.0)', 'Düşük enerjili Bluetooth: iPhone ile çalışır, farklı uygulama ve protokol.'],
      ['ESP32 dahili Bluetooth', 'Klasik + BLE ve Wi-Fi tek yongada; BluetoothSerial ile HC-05’e gerek kalmaz.'],
      ['nRF24L01', '2,4 GHz özel protokol; kart-kart haberleşme için hızlı ve ucuz.'],
    ],
    sim: 'Simülatör HC-05’i VCC–GND arasında 30 mA’lik bir yük olarak çözer; modül en az 3,3 V ile beslenince “bağlı” kabul edilir. Telefon panelinden gönderilen mesaj TXD ucunun bağlı olduğu kart pinine (Uno’da pin 0 → Serial, diğer pinlerde SoftwareSerial) iletilir; kartın RXD’ye bağlı TX pininden yazdığı satırlar telefon panelinde görünür. Baud hızı, AT komut kipi, EN ve STATE uçları, eşleşme, menzil ve RXD’nin 3,3 V sınırı (gerilim bölücü gereği) modellenmez.',
  },
  mq2: {
    overview: [
      'MQ-2, ısıtılan bir kalay dioksit (SnO₂) yarı iletken tabakaya dayanan gaz sensörüdür. Temiz havada SnO₂ yüzeyine tutunan oksijen iletim elektronlarını yakalar ve direnç yüksektir. LPG, propan, metan, hidrojen, alkol ya da duman gibi indirgen gazlar bu oksijenle tepkimeye girince elektronlar serbest kalır ve sensör direnci (RS) düşer. Tepkimenin hızlı ve tekrarlanabilir olması için tabaka bir ısıtıcı bobinle ≈ 300 °C civarında tutulur; bu yüzden sensör ≈ 150 mA çeker ve gövdesi elle tutulamayacak kadar ısınır.',
      'Modül (FC-22 ve benzerleri), sensörü bir yük direnci (RL) ile gerilim bölücü olarak bağlar: AO = VCC · RL / (RS + RL); gaz arttıkça RS düşer ve AO yükselir. Bir LM393 karşılaştırıcı AO’yu trimpotla ayarlanan eşikle kıyaslar ve DO çıkışını eşik aşılınca LOW yapar. RS ile gaz yoğunluğu arasındaki ilişki log-log ölçekte yaklaşık doğrudur; datasheet eğrileri RS / R0 oranını (R0: 1000 ppm H₂’deki direnç) ppm’e çevirmek için kullanılır.',
      'MQ-2 seçici değildir: aynı direnç düşüşüne farklı gazlar yol açabilir ve okuma sıcaklık ile nemden etkilenir. İlk kullanımda kararlı hâle gelmesi için ≈ 24 – 48 saat, sonraki her açılışta birkaç dakika ısınma gerekir. Bu nedenle ölçüm sonuçları kaba bir göstergedir; can güvenliği için sertifikalı gaz dedektörleri kullanılmalıdır. Eğitim ve hobi uygulamaları: mutfak gaz kaçağı uyarısı, duman alarmı, alkol algılama denemeleri.',
    ],
    specsMore: [
      ['Isıtıcı direnci', '33 Ω ± %5'],
      ['Isıtıcı gücü', '≈ 750 – 800 mW'],
      ['Temiz havada RS / R0', '≈ 9,8'],
    ],
    absmax: [
      ['Isıtıcı gerilimi', '5,0 V ± 0,1 V (AC ya da DC)'],
      ['Devre gerilimi VC', '≤ 24 V DC (çıplak sensör); modül 5 V'],
      ['Çalışma ortamı', '−20 … +50 °C, < %95 bağıl nem'],
      ['Zararlı ortam', 'Silikon buharı, yüksek yoğunluklu gaz ve yoğuşma kalıcı kayma yapar'],
    ],
    elec: [
      ['Besleme gerilimi (modül)', '—', '4,9', '5,0', '5,1', 'V'],
      ['Isıtıcı akımı', '5 V', '—', '≈ 150', '—', 'mA'],
      ['Algılama aralığı', 'LPG, propan', '200', '—', '10 000', 'ppm'],
      ['Sensör direnci RS', '1000 ppm izobütan', '3', '—', '30', 'kΩ'],
      ['Duyarlılık RS(hava) / RS(1000 ppm)', '—', '5', '—', '—', '—'],
      ['Ön ısınma', 'ilk kullanım', '24', '—', '—', 'saat'],
    ],
    package: [
      ['Sensör', 'Ø ≈ 19 mm metal ağ kapaklı bakalit gövde, 6 bacak'],
      ['Modül', '≈ 32 × 22 mm, 4 pin: VCC, GND, DO, AO'],
      ['Göstergeler', 'Güç LED’i ve DO LED’i'],
    ],
    formulas: [
      { name: 'Modül çıkışı', expr: 'AO = VCC · RL / (RS + RL)', note: 'RL: kart üstündeki yük direnci (çoğunlukla 1 kΩ; kartına bak).' },
      { name: 'Sensör direnci', expr: 'RS = RL · (VCC − AO) / AO', note: 'Ölçülen AO’dan RS hesaplanır.' },
      { name: 'R0 kalibrasyonu', expr: 'R0 = RS(temiz hava) / 9,8', note: '9,8: datasheet eğrisinde temiz havanın RS/R0 oranı.' },
      { name: 'Yoğunluk (eğri uydurma)', expr: 'ppm ≈ a · (RS / R0)^b', note: 'LPG için yaygın uydurma: a ≈ 574,25, b ≈ −2,222 (yaklaşık).' },
    ],
    example: {
      title: 'AO geriliminden yaklaşık LPG yoğunluğu',
      given: ['VCC = 5 V, RL = 1 kΩ', 'Temiz havada (ısınmış) AO = 0,25 V', 'Ölçüm anında AO = 1,2 V'],
      steps: [
        'Temiz havada RS = 1000 · (5 − 0,25) / 0,25 = 19 000 Ω; R0 = 19 000 / 9,8 ≈ 1939 Ω.',
        'Ölçüm anında RS = 1000 · (5 − 1,2) / 1,2 ≈ 3167 Ω.',
        'Oran: RS / R0 = 3167 / 1939 ≈ 1,63.',
        'LPG eğrisi: ppm ≈ 574,25 · 1,63^−2,222 ≈ 193 ppm. Sonuç yalnız bir tahmindir; sıcaklık, nem ve başka gazlar sonucu birkaç kat değiştirebilir.',
      ],
      result: '≈ 190 – 200 ppm LPG eşdeğeri (kaba tahmin).',
    },
    code: {
      lang: 'cpp',
      title: 'Isınma süresi ve eşikli alarm',
      src: `const int AO = A0, DO = 7, BUZZER = 8;
const int ESIK = 400;            // ADC değeri, deneyle ayarla

void setup() {
  pinMode(DO, INPUT);
  pinMode(BUZZER, OUTPUT);
  Serial.begin(9600);
  Serial.println("Isiniyor (60 s)...");
  delay(60000);                  // ısıtıcı kararlı hâle gelsin
}

void loop() {
  int n = analogRead(AO);
  float v = n * 5.0 / 1023.0;
  float rs = 1000.0 * (5.0 - v) / v;    // RL = 1 kΩ
  Serial.print(v); Serial.print(" V  RS = "); Serial.println(rs);
  bool alarm = (n > ESIK) || (digitalRead(DO) == LOW);
  if (alarm) tone(BUZZER, 1500, 300);
  delay(1000);
}`,
    },
    test: [
      'Modülü 5 V ile besle: güç LED’i yanmalı, akım ≈ 150 mA olmalı ve birkaç dakikada sensör gövdesi belirgin ısınmalı. Isınmıyorsa ısıtıcı kopuktur.',
      'Beslemesiz sensörde ısıtıcı bacakları (H – H) arasında ≈ 33 Ω okunmalı.',
      'Isındıktan sonra AO temiz havada düşük ve kararlı olmalı. Bir çakmağın gazını (yakmadan) yaklaştır: AO birkaç saniyede belirgin yükselmeli, DO LED’i yanmalı.',
      'Gaz uzaklaşınca AO dakikalar içinde eski değerine dönmeli; dönmüyorsa sensör doymuş ya da kirlenmiştir.',
    ],
    trouble: [
      ['Okuma açılışta yüksek, yavaşça düşüyor', 'Normal ısınma süreci. Birkaç dakika bekle; ilk kullanımda 24 saat ön ısıtma yap.'],
      ['Kart sıfırlanıyor ya da USB kesiliyor', 'Isıtıcı ≈ 150 mA çekiyor; ayrı 5 V kaynak kullan ya da kart 5 V hattının gücünü kontrol et.'],
      ['Değerler gün içinde kayıyor', 'Sıcaklık ve nem etkisi. Kalibrasyonu aynı koşulda yap; DHT22 / BME280 ile düzeltme uygula.'],
      ['DO hiç tetiklenmiyor', 'Trimpot eşiği çok yüksek; AO’yu ölçerek eşiği gaz varken ölçülen değerin altına ayarla.'],
      ['Sensör tepki vermiyor', 'Isıtıcı kopuk ya da sensör silikon/yağ buharıyla zehirlenmiş; değiştir.'],
    ],
    equiv: [
      ['MQ-5 / MQ-6', 'LPG ve doğal gaza daha seçici; mutfak gaz kaçağı için daha uygun.'],
      ['MQ-135', 'Hava kalitesi (NH₃, alkol, benzen, duman) eğilimi.'],
      ['MQ-7', 'Karbon monoksit; ısıtıcı 5 V / 1,4 V döngüsüyle sürülür.'],
      ['Sertifikalı ev tipi gaz dedektörü', 'EN 50194 vb. standartlara uygun: can güvenliği için tek doğru seçim.'],
    ],
    sim: 'Simülatör MQ-2’yi VCC–GND arasında 150 mA’lik (ısıtıcı) bir yük ve AO ucunda 1 kΩ iç dirençli bir kaynak olarak çözer: AO / VCC = 0,08 + 0,85 · √((ppm − 200) / 9800). DO, gaz yüzdesi kart üstü eşik ayarını (%) aşınca LOW olur. Besleme 3 V’un altındaysa uyarı verilir. Isınma süresi, sıcaklık ve nem etkisi, gaz türü seçiciliği, RS/R0 eğrileri, tepki ve toparlanma gecikmesi modellenmez.',
  },
  soundsensor: {
    overview: [
      'KY-038 ses sensörü modülü bir elektret mikrofon kapsülü, mikrofon için bir besleme (bias) direnci, bir trimpot ve LM393 karşılaştırıcıdan oluşur. Elektret mikrofonun içinde kalıcı yüklü ince bir zar ve bir JFET bulunur; ses basıncı zarı titretince JFET’in akımı ve dolayısıyla mikrofon ucundaki gerilim birkaç milivolt dalgalanır. Modülde ayrı bir ses yükselteci yoktur; bu küçük dalgalanma doğrudan AO’ya ve karşılaştırıcıya gider.',
      'Trimpot, karşılaştırıcının eşik gerilimini mikrofonun DC seviyesine çok yakın ayarlamaya yarar. Yüksek bir ses (alkış, vuruş) mikrofon gerilimini eşiğin ötesine taşıdığında DO çıkışı kısa darbeler hâlinde durum değiştirir ve DO LED’i yanıp söner. Bu yapı alkışla lamba yakma gibi “ses var / yok” işleri için uygundur; ancak AO’da sinyal çok küçük olduğundan normal konuşma seviyeleri Arduino’nun 10 bitlik ADC’sinde (≈ 4,9 mV/adım) zor fark edilir.',
      'Ses seviyesini ölçmek için AO çok sayıda örneklenip tepe-tepe değeri alınır; gerçek ses kaydı ya da frekans analizi için ise kazançlı bir mikrofon yükselteci (MAX4466, MAX9814) ya da I2S dijital mikrofon (INMP441) gerekir. Modülün iki yaygın sürümü vardır: büyük mikrofonlu KY-038 ve daha duyarlı kabul edilen KY-037. Kullanım alanları: alkışla lamba, gürültü uyarısı, darbe/vuruş algılama, sesle tetiklenen kamera.',
    ],
    specsMore: [
      ['Mikrofon duyarlılığı', '≈ −44 dBV/Pa (tipik elektret kapsül)'],
      ['Yükselteç', 'Yok (yalnız karşılaştırıcı)'],
      ['Frekans aralığı', '≈ 50 Hz – 10 kHz (kapsüle göre)'],
    ],
    absmax: [
      ['Besleme gerilimi', '≈ 5,5 V (modül); LM393 36 V’a dayanır, mikrofon daha düşüktür'],
      ['DO çıkış akımı', '≈ 15 mA (LM393 sink, kart LED’i ile paylaşılır)'],
      ['Çalışma sıcaklığı', '≈ −20 … +70 °C'],
    ],
    elec: [
      ['Besleme gerilimi', '—', '3,3', '5,0', '5,5', 'V'],
      ['Akım', '5 V', '—', '≈ 4 – 5', '—', 'mA'],
      ['Mikrofon çıkışı', '94 dB SPL (1 Pa)', '—', '≈ 6,3', '—', 'mV rms'],
      ['LM393 giriş kayması', '25 °C', '—', '±2', '±5', 'mV'],
      ['LM393 tepki süresi', '—', '—', '≈ 1,3', '—', 'µs'],
    ],
    package: [
      ['Kart', '≈ 35 × 15 mm'],
      ['Mikrofon', 'Ø ≈ 9,7 mm elektret kapsül'],
      ['Pinler', '4 pin: AO, GND, VCC, DO (sıra karta göre değişir)'],
    ],
    formulas: [
      { name: 'Ses basınç seviyesi', expr: 'SPL = 20 · log10(p / 20 µPa)', note: '94 dB SPL = 1 Pa.' },
      { name: 'Mikrofon çıkışı', expr: 'V = S · p, S [V/Pa] = 10^(dBV / 20)', note: '−44 dBV/Pa → 6,3 mV/Pa.' },
      { name: 'ADC adımı', expr: 'q = VREF / 1023', note: '5 V referansla ≈ 4,9 mV.' },
      { name: 'Tepe-tepe seviye', expr: 'Vpp = max(AO) − min(AO)', note: '≈ 50 ms’lik pencerede örneklenir.' },
    ],
    example: {
      title: 'Konuşma ve alkışta AO’daki sinyal',
      given: ['Mikrofon duyarlılığı: −44 dBV/Pa', 'Konuşma: 74 dB SPL (0,1 Pa), alkış: 110 dB SPL', 'Uno ADC adımı: 5 / 1023 ≈ 4,9 mV'],
      steps: [
        'Duyarlılık: 10^(−44/20) ≈ 6,3 mV/Pa.',
        'Konuşma: 6,3 · 0,1 ≈ 0,63 mV rms; ADC adımının sekizde biri: AO’da neredeyse hiç fark görülmez.',
        'Alkış: 110 dB, 94 dB’den 16 dB fazla → 6,3 · 10^(16/20) ≈ 39,8 mV rms; tepe ≈ 56 mV ≈ ±11,5 ADC adımı.',
        'Sonuç: KY-038 yüksek sesleri yakalar; konuşma seviyesi için kazançlı yükselteç gerekir.',
      ],
      result: 'Konuşma ≈ 0,6 mV (algılanamaz), alkış ≈ ±11 ADC adımı.',
    },
    code: {
      lang: 'cpp',
      title: 'Alkışla lamba (DO) ve tepe-tepe seviye (AO)',
      src: `const int AO = A0, DO = 2, LAMBA = 8;
bool durum = false;

void setup() {
  pinMode(DO, INPUT);
  pinMode(LAMBA, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  int enk = 1023, enb = 0;
  unsigned long t0 = millis();
  while (millis() - t0 < 50) {     // 50 ms pencere
    int n = analogRead(AO);
    if (n < enk) enk = n;
    if (n > enb) enb = n;
  }
  Serial.println(enb - enk);        // tepe-tepe
  if (digitalRead(DO) == HIGH) {    // alkış
    durum = !durum;
    digitalWrite(LAMBA, durum);
    delay(300);
  }
}`,
    },
    test: [
      'Modülü 5 V ile besle; güç LED’i yanmalı.',
      'DO LED’i sürekli yanıyor ya da hiç yanmıyorsa trimpotu yavaşça çevirerek LED’in tam söndüğü noktayı bul.',
      'Bu ayarda modüle yakın alkışla: DO LED’i kısa süre yanıp sönmeli.',
      'AO–GND gerilimini ölç: sessizlikte sabit bir DC değer (trimpot ayarına bağlı); osiloskopla bakınca alkışta küçük bir dalgalanma görülür.',
    ],
    trouble: [
      ['DO sürekli tetikli', 'Eşik mikrofonun DC seviyesinin öbür tarafında; trimpotu LED sönene kadar geri çevir.'],
      ['Konuşmayı algılamıyor', 'Modülde yükselteç yok; yüksek ses ister. MAX4466 / MAX9814 gibi yükselteçli mikrofon kullan.'],
      ['Tek alkışta birden çok tetik', 'DO alkış boyunca çok kez değişir; ilk tetikten sonra 200 – 300 ms bekle.'],
      ['AO değerleri hiç değişmiyor', 'analogRead tek örnek alıyor; tepe-tepe yöntemiyle çok örnek al.'],
      ['Motor çalışınca sahte tetik', 'Besleme gürültüsü ve titreşim; modülü ayrı besle, 100 µF ekle, mekanik olarak yalıt.'],
    ],
    equiv: [
      ['KY-037', 'Aynı devre, daha duyarlı kabul edilen büyük kapsül.'],
      ['MAX4466 mikrofon yükselteci', 'Ayarlı kazanç (25 – 125×), ses dalgası VCC/2 etrafında; seviye ölçümü için uygun.'],
      ['MAX9814 (AGC)', 'Otomatik kazanç kontrollü: hem fısıltı hem yüksek ses.'],
      ['INMP441 (I2S MEMS)', 'Dijital mikrofon; ESP32 ile ses kaydı ve FFT.'],
    ],
    sim: 'Simülatör ses sensörünü 5 mA’lik bir yük ve AO ucunda 1 kΩ iç dirençli bir kaynak olarak çözer; AO ses dalgasını değil ses şiddetiyle orantılı bir DC seviyeyi verir: AO / VCC = 0,5 + 0,45 · (dB − 30) / 80. DO, şiddet yüzdesi kart üstü eşik ayarını aşınca HIGH olur. Besleme 3 V’un altındaysa uyarı verilir. Gerçek mikrofon sinyali, frekans, yükselteç eksikliği, alkıştaki darbe biçimi ve DO’nun titreşimli geçişleri modellenmez.',
  },
  rain: {
    overview: [
      'Yağmur sensörü, üzerinde birbirinin içine geçmiş (interdijital) iki iletken yol bulunan bir algılama plakası ile LM393 karşılaştırıcılı bir ölçüm kartından oluşur. Kuru plakada iki yol arasında direnç çok yüksektir. Su damlaları yolları birbirine köprüleyince direnç düşer; ıslak alan büyüdükçe direnç daha da azalır. Plaka, kart üstündeki bir dirençle gerilim bölücü kurar ve AO gerilimi plaka ıslandıkça düşer.',
      'LM393, AO’yu kart üstündeki trimpotla ayarlanan eşik gerilimiyle karşılaştırır: plaka eşikten daha ıslak olunca DO çıkışı LOW olur ve kart üstündeki LED yanar. Böylece yalnız dijital bir pinle “yağmur var / yok” bilgisi alınabilir; AO ise yağmurun şiddeti ya da plakanın ne kadar ıslandığı hakkında kabaca bilgi verir. Plaka su buharına değil sıvı suya tepki verir; çiğ ve kırağı da algılanabilir.',
      'Plakanın yolları nikel kaplı bakırdır ve sürekli beslenirse elektroliz nedeniyle oksitlenir; yalnız ölçüm sırasında beslemek ömrü uzatır. Plaka hafif eğik monte edilmeli ki yağmur bitince su akıp gitsin; aksi hâlde uzun süre ıslak gösterir. Kullanım alanları: otomatik cam / tente kapatma, sulama sisteminde yağmurda sulamayı durdurma, sızıntı ve taşma algılama, hava istasyonu.',
    ],
    specsMore: [
      ['Plaka boyutu', '≈ 54 × 40 mm (FC-37 / YL-83)'],
      ['Karşılaştırıcı', 'LM393, trimpot eşikli'],
    ],
    absmax: [
      ['Besleme gerilimi', '≈ 5,5 V (modül)'],
      ['DO çıkış akımı', '≈ 15 mA (LM393 sink, LED ile paylaşılır)'],
      ['Kart (ölçüm modülü)', 'Su geçirmez değildir; yalnız plaka dışarıda kalmalı'],
      ['Sürekli besleme', 'Plaka elektrolizle aşınır'],
    ],
    elec: [
      ['Besleme gerilimi', '—', '3,3', '5,0', '5,5', 'V'],
      ['Akım', 'kuru, LED sönük', '—', '≈ 3 – 5', '—', 'mA'],
      ['AO, kuru plaka', 'VCC = 5 V', '—', '≈ 4,85', '—', 'V'],
      ['AO, tamamen ıslak', 'VCC = 5 V', '—', '≈ 0,6', '—', 'V'],
      ['DO LOW gerilimi', 'ıslak', '—', '—', '0,4', 'V'],
    ],
    package: [
      ['Algılama plakası', '≈ 54 × 40 mm, iki uçlu'],
      ['Ölçüm kartı', '≈ 30 × 16 mm, 4 pin: VCC, GND, DO, AO'],
      ['Bağlantı', 'Plaka ile kart arası 2 telli dişi-dişi kablo'],
    ],
    formulas: [
      { name: 'Çıkış (simülatör)', expr: 'AO = VCC · (0,97 − 0,85 · ıslaklık)', note: 'Islaklık 0 … 1.' },
      { name: 'Eşik ayarı', expr: 'Veşik = AO(istenen ıslaklık)', note: 'Trimpot gerilimi bu değere getirilir; AO altına düşünce DO = LOW.' },
      { name: 'ADC değeri', expr: 'N = 1023 · AO / VCC', note: 'Islaklık arttıkça N azalır.' },
    ],
    example: {
      title: '%30 ıslaklıkta tetiklenecek eşik',
      given: ['VCC = 5 V', 'Simülatör eğrisi: AO = VCC · (0,97 − 0,85 · ıslaklık)', 'İstenen tetik: %30 ıslaklık'],
      steps: [
        'AO = 5 · (0,97 − 0,85 · 0,3) = 5 · 0,715 ≈ 3,58 V.',
        'Trimpot, karşılaştırıcının eşiği ≈ 3,58 V olacak şekilde ayarlanır (gerçek kartta ıslatma deneyiyle bulunur).',
        'Analog okumayla aynı karar: N = 1023 · 0,715 ≈ 731; N < 731 ise “yağmur var”.',
      ],
      result: 'Eşik ≈ 3,58 V (ADC ≈ 731); daha ıslak plakada DO = LOW.',
    },
    code: {
      lang: 'cpp',
      title: 'Yağmurda tenteyi kapatmak (DO + AO)',
      src: `const int BESLE = 7;      // modül VCC'si pinden: elektrolizi azalt
const int DO = 2, AO = A0, ROLE = 8;

void setup() {
  pinMode(BESLE, OUTPUT);
  pinMode(DO, INPUT);
  pinMode(ROLE, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  digitalWrite(BESLE, HIGH);
  delay(10);
  bool yagmur = digitalRead(DO) == LOW;
  int n = analogRead(AO);
  digitalWrite(BESLE, LOW);
  Serial.println(n);
  digitalWrite(ROLE, yagmur ? HIGH : LOW);   // tente motoru
  delay(5000);
}`,
    },
    test: [
      'Modülü besle: güç LED’i yanmalı; kuru plakada DO LED’i sönük ve DO ≈ VCC olmalı.',
      'Islak parmağını ya da birkaç damla suyu plakaya koy: DO LED’i yanmalı, DO ≈ 0 V, AO belirgin düşmeli.',
      'Beslemesiz plakada Ω kademesiyle iki uç arası kuruyken çok yüksek (MΩ), ıslakken birkaç kΩ olmalı.',
      'Plaka yollarında yeşil-siyah oksit varsa ölçüm kayar; plakayı temizle ya da değiştir.',
    ],
    trouble: [
      ['Yağmur bittiği hâlde hâlâ ıslak gösteriyor', 'Plaka düz duruyor, su birikiyor. Eğik monte et; gerekirse küçük bir ısıtıcı direnç ile kurut.'],
      ['DO hiç değişmiyor', 'Trimpot eşiği uçta; ıslak ve kuru durumda AO’yu ölçüp eşiği ortaya ayarla.'],
      ['Değerler haftalar içinde kayıyor', 'Elektroliz ve oksitlenme. Yalnız ölçüm anında besle, nikel/altın kaplı plaka kullan.'],
      ['Sis ya da yüksek nemde tetikleniyor', 'Plakada yoğuşma oluşuyor; eşiği daha ıslak değere ayarla.'],
      ['Kart bozuldu', 'Ölçüm kartı da yağmura maruz kalmış; kartı kapalı kutuya al, yalnız plakayı dışarıda bırak.'],
    ],
    equiv: [
      ['Optik yağmur sensörü (Hydreon RG-11 / RG-15)', 'Cam üzerindeki damlaları IR ile algılar: aşınmaz, yağış miktarı ölçebilir.'],
      ['Devrilen kova yağmur ölçer', 'Yağış miktarını (mm) darbe sayısıyla verir; hava istasyonları için.'],
      ['Su seviye sensörü (S, +, −)', 'Benzer iletken yol ilkesi; kap içindeki su derinliği için.'],
      ['Kapasitif sıvı sensörü', 'Plastik arkasından algılar; elektroliz yok.'],
    ],
    sim: 'Simülatör yağmur sensörünü 5 mA’lik bir yük ve AO ucunda 1 kΩ iç dirençli bir kaynak olarak çözer: AO / VCC = 0,97 − 0,85 · ıslaklık. DO, ıslaklık yüzdesi kart üstü eşik ayarını aşınca LOW olur. Besleme 3 V’un altındaysa uyarı verilir. Elektroliz aşınması, kuruma süresi, damla büyüklüğü, çiy ve yoğuşma ile suyun iletkenliği modellenmez.',
  },
  flame: {
    overview: [
      'Alev sensörü modülü, siyah (görünür ışığı süzen) epoksi gövdeli bir kızılötesi fotodiyot ya da fototransistör ile LM393 karşılaştırıcılı bir karttan oluşur. Alev, ısısından dolayı yakın kızılötesi bölgede (≈ 760 – 1100 nm) güçlü ışıma yapar; algılayıcı bu ışımayı alınca daha çok akım geçirir. Algılayıcı kart üstündeki bir dirençle gerilim bölücü kurar: alev yaklaştıkça ya da büyüdükçe AO gerilimi düşer.',
      'LM393, AO’yu trimpotla ayarlanan eşik gerilimiyle karşılaştırır ve alev eşikten daha güçlü olunca DO’yu LOW yapar; kart üstündeki LED yanar. Algılama açısı ≈ 60°’dir; bir çakmak alevi ≈ 80 cm – 1 m mesafeden fark edilebilir. Işınım şiddeti mesafenin karesiyle azaldığı için mesafe iki katına çıkınca sinyal dörtte bire iner. Mumun titreşen alevi AO’da birkaç Hz’lik dalgalanma oluşturur; bazı projeler bu titreşimi alevin ayırt edici işareti olarak kullanır.',
      'Algılayıcı yalnız alevi değil her güçlü IR kaynağını görür: güneş ışığı, akkor ve halojen lambalar, ısıtıcılar ve IR uzaktan kumandalar yanlış alarm verebilir. Bu yüzden modül gerçek bir yangın dedektörünün yerini tutmaz; eğitim, robot yarışmaları ve deney düzenekleri için uygundur. Kullanım alanları: yangın söndüren robot (alevi bulup fan çalıştırma), ocak başı alev izleme, mum söndürme deneyleri.',
    ],
    specsMore: [
      ['Tepe duyarlılık', '≈ 940 nm'],
      ['Karşılaştırıcı', 'LM393, trimpot eşikli'],
    ],
    absmax: [
      ['Besleme gerilimi', '≈ 5,5 V (modül)'],
      ['DO çıkış akımı', '≈ 15 mA (LM393 sink, LED ile paylaşılır)'],
      ['Alev mesafesi', 'Algılayıcıyı alevden en az 20 cm uzak tut: epoksi gövde ısıdan bozulur'],
      ['Çalışma sıcaklığı', '≈ −25 … +85 °C'],
    ],
    elec: [
      ['Besleme gerilimi', '—', '3,3', '5,0', '5,5', 'V'],
      ['Akım', 'alev yok', '—', '≈ 3 – 5', '—', 'mA'],
      ['Spektral aralık', '—', '760', '—', '1100', 'nm'],
      ['Algılama açısı', '—', '—', '≈ 60', '—', '°'],
      ['Algılama mesafesi', 'çakmak alevi', '—', '≈ 80', '≈ 100', 'cm'],
      ['DO LOW gerilimi', 'alev var', '—', '—', '0,4', 'V'],
    ],
    package: [
      ['Kart', '≈ 30 × 15 mm'],
      ['Algılayıcı', 'Ø5 mm siyah epoksi, bükülebilir bacaklarla'],
      ['Pinler', '4 pin: VCC, GND, DO, AO (3 pinli sürümde AO yok)'],
    ],
    formulas: [
      { name: 'Ters kare yasası', expr: 'E2 / E1 = (d1 / d2)²', note: 'Mesafe 4 katına çıkınca ışınım 16 kat azalır.' },
      { name: 'Çıkış (simülatör)', expr: 'AO = VCC · (0,97 − 0,9 · alev)', note: 'alev: 0 … 1 şiddet.' },
      { name: 'Yön bulma', expr: 'hata = AOsol − AOsağ', note: 'İki sensörlü robotta küçük AO olan taraf aleve daha yakındır.' },
    ],
    example: {
      title: 'Alevi takip eden robotta mesafe ve eşik',
      given: ['Sensör 80 cm’de alevi zar zor görüyor', 'Robot 20 cm’ye yaklaşınca fanı çalıştıracak', 'Simülatör eğrisi: AO = VCC · (0,97 − 0,9 · alev), VCC = 5 V'],
      steps: [
        'Işınım oranı: (80 / 20)² = 16; 20 cm’de sinyal 80 cm’dekinin 16 katıdır.',
        'Simülatörde alev şiddeti %50 iken AO = 5 · (0,97 − 0,45) = 2,6 V.',
        'Fan eşiği olarak AO < 2,6 V (ADC < 532) seçilirse robot yalnız güçlü alevde (yakında) fanı çalıştırır.',
        'Yanlış alarma karşı: eşik birkaç ardışık okumada (ör. 5 × 20 ms) aşılırsa karar ver.',
      ],
      result: '20 cm’de sinyal 16 kat güçlü; AO < 2,6 V eşiği yakın alevi seçer.',
    },
    code: {
      lang: 'cpp',
      title: 'Alev algılayınca fan ve alarm',
      src: `const int AO = A0, DO = 2, FAN = 9, BUZZER = 8;
int sayac = 0;

void setup() {
  pinMode(DO, INPUT);
  pinMode(FAN, OUTPUT);
  pinMode(BUZZER, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  int n = analogRead(AO);           // alev yaklaştıkça küçülür
  Serial.println(n);
  // DO LOW = alev; 5 ardışık okuma ile doğrula
  if (digitalRead(DO) == LOW) sayac++; else sayac = 0;
  bool alev = sayac >= 5;
  digitalWrite(FAN, alev ? HIGH : LOW);
  if (alev) tone(BUZZER, 2500, 100);
  delay(20);
}`,
    },
    test: [
      'Modülü besle: güç LED’i yanmalı, alevsiz ortamda DO LED’i sönük ve DO ≈ VCC olmalı.',
      'Bir çakmağı 30 – 50 cm uzakta yak: DO LED’i yanmalı, AO belirgin düşmeli. Yanmıyorsa trimpotu ayarla.',
      'IR kumandanın bir tuşuna basarak sensöre tut: AO kısa süre düşer; bu algılayıcının çalıştığını doğrular.',
      'Güneş alan bir pencere önünde AO’yu izle: düşüyorsa sensör ortam ışığından etkileniyor, gölgelik gerekir.',
    ],
    trouble: [
      ['Gün ışığında sürekli alarm', 'Güneşin IR’si algılayıcıyı doyuruyor. Sensörü gölgele, siyah boru ile görüş alanını daralt.'],
      ['Alev algılanmıyor', 'Mesafe fazla ya da algılayıcı alevi görmüyor (açı ≈ 60°). Eşiği ayarla, sensörü alevin yüksekliğine getir.'],
      ['LED lamba alevini görmüyor ama akkor lambayı görüyor', 'LED lambalar neredeyse hiç IR yaymaz; algılayıcı yalnız IR’ye duyarlıdır, bu normaldir.'],
      ['Okumalar titriyor', 'Mum alevi doğal olarak titrer; birkaç okumanın ortalamasını ya da ardışık doğrulamayı kullan.'],
      ['Algılayıcı gövdesi bozuldu', 'Alevle çok yakın temas; en az 20 cm mesafe bırak.'],
    ],
    equiv: [
      ['5 kanallı alev sensörü', '5 algılayıcı yay şeklinde: alevin yönünü tek modülle bulur.'],
      ['UV alev sensörü (Hamamatsu R2868)', 'Yalnız alevin UV ışınımını görür: güneş ve lambalardan etkilenmez, gerçek alarm sistemlerinde.'],
      ['MLX90614 IR termometre', 'Temassız sıcaklık ölçer; sıcak noktayı derece cinsinden verir.'],
      ['MQ-2 duman sensörü', 'Alevi değil yanma ürünlerini algılar; birlikte kullanılabilir.'],
    ],
    sim: 'Simülatör alev sensörünü 5 mA’lik bir yük ve AO ucunda 1 kΩ iç dirençli bir kaynak olarak çözer: AO / VCC = 0,97 − 0,9 · alev şiddeti. DO, şiddet yüzdesi kart üstü eşik ayarını aşınca LOW olur. Besleme 3 V’un altındaysa uyarı verilir. Mesafe ve açı, ters kare yasası, alev titreşimi, güneş ve lamba gibi yanlış alarm kaynakları modellenmez.',
  },
  acs712: {
    overview: [
      'ACS712 (Allegro), ölçülecek akımın yongadaki kalın bir bakır yoldan geçtiği ve bu akımın oluşturduğu manyetik alanın bir Hall sensörüyle ölçüldüğü bir akım sensörüdür. Akım yolunun direnci yalnızca 1,2 mΩ’dur; 5 A geçerken üzerinde yalnız 6 mV düşer ve 30 mW harcanır. Akım yolu ile sensörün elektronik kısmı arasında 2,1 kV RMS yalıtım vardır: ölçülen devre ile Arduino elektriksel olarak ayrıdır.',
      'Çıkış analogdur ve sıfır akımda besleme geriliminin yarısındadır (5 V’ta 2,5 V); akımın yönüne göre bu değerin üstüne ya da altına çıkar. Böylece hem doğru hem alternatif akım ölçülebilir. Duyarlılık modele göre değişir: ACS712ELCTR-05B ±5 A için 185 mV/A, -20A ±20 A için 100 mV/A, -30A ±30 A için 66 mV/A. Çıkış oransaldır (ratiometric): VCC değişirse sıfır noktası ve duyarlılık da orantılı değişir, bu yüzden ADC referansı ile aynı 5 V’tan beslenmesi hatayı azaltır.',
      'Yonganın iç bant genişliği ≈ 80 kHz’tir; modüldeki FILTER kondansatörü (genellikle 1 nF) bunu daraltarak gürültüyü azaltır. Çıkış gürültüsü 5 A’lik modelde birkaç on mV tepe-tepe olduğundan küçük akımlar (≈ 100 mA altı) ölçülürken çok sayıda örneğin ortalaması alınır. Uno’nun 10 bitlik ADC’si ile 5 A’lik modelde bir adım ≈ 26 mA’e karşılık gelir. Kullanım alanları: motor akımı ve aşırı yük koruması, akü şarj/deşarj izleme, güneş paneli izleme, güç ölçer.',
    ],
    specsMore: [
      ['Bant genişliği', '80 kHz (FILTER kondansatörüyle daraltılır)'],
      ['Çıkış yükselme süresi', '≈ 5 µs'],
      ['Toplam çıkış hatası', '≈ ±1,5 % (25 °C)'],
    ],
    absmax: [
      ['Besleme gerilimi VCC', '8 V'],
      ['Ters besleme', '−0,1 V'],
      ['Aşırı akım darbesi', '100 A (100 ms, tek darbe)'],
      ['Yalıtım gerilimi', '2,1 kV RMS (akım yolu – mantık)'],
      ['Çalışma sıcaklığı', '−40 … +85 °C'],
    ],
    elec: [
      ['Besleme gerilimi', '—', '4,5', '5,0', '5,5', 'V'],
      ['Besleme akımı', '5 V', '—', '10', '13', 'mA'],
      ['Sıfır akım çıkışı', 'VCC = 5 V', '—', '2,5', '—', 'V'],
      ['Duyarlılık (05B)', '25 °C', '180', '185', '190', 'mV/A'],
      ['Duyarlılık (20A / 30A)', '25 °C', '—', '100 / 66', '—', 'mV/A'],
      ['Akım yolu direnci', '25 °C', '—', '1,2', '—', 'mΩ'],
      ['Çıkış gürültüsü (05B)', 'tepe-tepe', '—', '21', '—', 'mV'],
    ],
    package: [
      ['Yonga', 'SOIC-8: IP+ (1, 2), IP− (3, 4), GND, FILTER, VIOUT, VCC'],
      ['Modül', '≈ 31 × 13 mm, 2 pinli vidalı klemens + 3 pin header'],
      ['Klemens', '5,0 mm aralık, ≈ 1,5 mm² kabloya kadar'],
    ],
    formulas: [
      { name: 'Çıkış gerilimi', expr: 'VOUT = VCC / 2 + S · I', note: 'S: 0,185 / 0,100 / 0,066 V/A.' },
      { name: 'Akım', expr: 'I = (VOUT − VCC / 2) / S', note: 'Sıfır noktası açılışta yük yokken ölçülüp kalibre edilir.' },
      { name: 'ADC çözünürlüğü', expr: 'ΔI = VREF / (1023 · S)', note: '05B ile ≈ 26,4 mA/adım.' },
      { name: 'Akım yolu kaybı', expr: 'P = I² · 1,2 mΩ', note: '5 A’de 30 mW; ölçülen devreyi pratikte etkilemez.' },
      { name: 'AC etkin değer', expr: 'Irms = √(Σ I² / N)', note: 'Tam periyotlarda çok örnek alınır (50 Hz → 20 ms).' },
    ],
    example: {
      title: 'ADC okumasından motor akımı (05B modeli)',
      given: ['Uno, VCC = VREF = 5 V, 10 bit ADC', 'Duyarlılık: 185 mV/A', 'Yükte okunan değer: N = 620; yüksüz okuma N0 = 512'],
      steps: [
        'Bir ADC adımı 5 / 1023 ≈ 4,89 mV → 4,89 / 185 ≈ 26,4 mA.',
        'Sıfır noktası: 512 · 5 / 1023 ≈ 2,502 V (ideal 2,5 V’a çok yakın).',
        'Ölçüm gerilimi: 620 · 5 / 1023 ≈ 3,030 V.',
        'Akım: (3,030 − 2,5) / 0,185 ≈ 2,87 A; akım yolu kaybı 2,87² · 0,0012 ≈ 10 mW.',
      ],
      result: '≈ 2,87 A (çözünürlük ≈ 26 mA/adım).',
    },
    code: {
      lang: 'cpp',
      title: 'Sıfır kalibrasyonlu ortalama akım ölçümü',
      src: `const int OUT = A0;
const float S = 0.185;          // V/A (05B); 20A: 0.100, 30A: 0.066
float sifir = 2.5;

float olc(int n) {
  long top = 0;
  for (int i = 0; i < n; i++) top += analogRead(OUT);
  return top * 5.0 / 1023.0 / n;   // ortalama gerilim
}

void setup() {
  Serial.begin(9600);
  sifir = olc(200);              // açılışta yük yokken
}

void loop() {
  float akim = (olc(100) - sifir) / S;
  Serial.print(akim, 2);
  Serial.println(" A");
  delay(500);
}`,
    },
    test: [
      'Modülü 5 V ile besle, IP+ / IP− boşta: OUT ≈ 2,50 V (VCC/2) okunmalı.',
      'Ω kademesinde IP+ – IP− arası ≈ 0 Ω (ölçülemeyecek kadar küçük), IP uçları ile VCC/GND/OUT arası sonsuz olmalı (yalıtım).',
      'Bilinen bir yük (ör. 12 V / 1 A lamba) bağla: OUT ≈ 2,5 + 0,185 = 2,685 V (05B) olmalı; akım yönü ters çevrilince ≈ 2,315 V.',
      'Sıfır noktası 2,5 V’tan belirgin sapıyorsa (±50 mV üstü) yonga zarar görmüş olabilir.',
    ],
    trouble: [
      ['Yük yokken sıfırdan farklı akım okunuyor', 'Sıfır kayması ve VCC’nin tam 5 V olmaması. Açılışta yüksüz ölçüp sıfırı yazılımla kalibre et.'],
      ['Okumalar çok gürültülü', 'Doğal çıkış gürültüsü; çok örnek ortalaması al, FILTER kondansatörünü büyüt (bant genişliği düşer).'],
      ['Akım ters işaretli', 'IP+ ve IP− kabloları ters; yerlerini değiştir ya da yazılımda işareti çevir.'],
      ['ESP32’de değerler tutarsız', 'Çıkış 0 – 5 V aralığında; 3,3 V ADC için bölücü kullan ve ESP32 ADC’sinin doğrusal olmayışını kalibre et.'],
      ['Klemens ısınıyor', 'Vidalar gevşek ya da kablo ince; 20/30 A modelde bile klemens ≈ 10 – 15 A’i uzun süre taşımaz.'],
    ],
    equiv: [
      ['INA219 (I2C)', 'Şönt dirençli, 12 bit, akım + gerilim + güç doğrudan; ≈ 26 V’a kadar, yalıtımsız.'],
      ['ACS723 / ACS724', 'ACS712’nin yeni sürümleri: daha düşük gürültü ve sıcaklık kayması.'],
      ['ACS758 (50 – 200 A)', 'Kalın akım yolu, yüksek akımlı uygulamalar.'],
      ['SCT-013 akım trafosu', 'Kabloyu açmadan (kıskaç) AC şebeke akımı ölçer; DC ölçmez.'],
    ],
    sim: 'Simülatör akım yolunu IP+ – IP− arasında 1,2 mΩ’luk bir direnç olarak devreye katar ve geçen akımı ölçer; OUT ucu 10 Ω iç dirençli bir kaynak olarak VCC/2 + duyarlılık × akım gerilimini verir (bir önceki adımın akımıyla). Model seçeneği (05B / 20A / 30A) duyarlılığı 185 / 100 / 66 mV/A yapar; akım seçilen aralığı aşınca uyarı verilir. Besleme akımı 10 mA kabul edilir. Gürültü, sıfır kayması, sıcaklık etkisi, bant genişliği ve FILTER kondansatörü, duyarlılığın VCC ile oransal değişimi ve yalıtım modellenmez.',
  },
  bmp280: {
    overview: [
      'BMP280 (Bosch Sensortec), mutlak hava basıncını ve sıcaklığı ölçen küçük bir dijital sensördür. Basınç, silisyum bir zarın üstüne yerleştirilmiş piezorezistif köprüyle ölçülür: hava basıncı zarı esnetir, köprünün direnç dengesi bozulur ve bu fark 20 bitlik bir ADC ile sayısallaştırılır. Yongada ayrıca bir sıcaklık sensörü vardır; çünkü basınç ölçümü sıcaklıkla sapar ve her yongaya fabrikada yazılan kalibrasyon katsayılarıyla düzeltilir.',
      'Deniz seviyesine yakın yerlerde basınç her metre yükselişte ≈ 12 Pa (0,12 hPa) azalır. BMP280’in bağıl doğruluğu ±0,12 hPa olduğu için yükseklik değişimi ≈ ±1 m hassasiyetle izlenebilir; bu, drone ve roketlerde irtifa tutmanın, akıllı saatlerde kat sayımının temelidir. Mutlak yükseklik ise o anki deniz seviyesi basıncına (hava durumuna) bağlıdır; doğru sonuç için yerel deniz seviyesi basıncı (QNH) girilmelidir. Yüksek ve alçak basınç sistemleri birkaç hPa değişim yaratır, bu yüzden aynı yerde ölçülen “yükseklik” gün içinde onlarca metre oynayabilir.',
      'Yonga 1,71 – 3,6 V ile çalışır. Mavi GY-BMP280 kartlarının çoğunda regülatör yoktur ve doğrudan 3,3 V ister; bazı mor/kırmızı kartlarda regülatör ve seviye dönüştürücü bulunur ve 5 V ile beslenebilir. I2C adresi SDO ucu GND’de iken 0x76, VDDIO’da iken 0x77’dir; Adafruit kütüphanesinin varsayılanı 0x77 olduğu için 0x76’lık kartta begin(0x76) yazılmalıdır. Not: BMP280 nem ölçmez; nem de gerekiyorsa BME280 kullanılır.',
    ],
    specsMore: [
      ['Çözünürlük', 'Basınç 0,18 Pa · sıcaklık 0,01 °C'],
      ['Bağıl doğruluk', '±0,12 hPa (≈ ±1 m)'],
      ['Arayüz hızı', 'I2C 3,4 MHz’e, SPI 10 MHz’e kadar'],
    ],
    absmax: [
      ['Besleme VDD / VDDIO', '−0,3 … +4,25 V'],
      ['Aşırı basınç', '20 000 hPa'],
      ['ESD', '±2 kV (insan vücudu modeli)'],
      ['Çalışma sıcaklığı', '−40 … +85 °C'],
    ],
    elec: [
      ['Besleme gerilimi VDD', 'yonga', '1,71', '1,8', '3,6', 'V'],
      ['Ortalama akım', '1 Hz, düşük güç kipi', '—', '2,7', '—', 'µA'],
      ['Uyku akımı', '—', '—', '0,1', '0,3', 'µA'],
      ['Basınç aralığı', '—', '300', '—', '1100', 'hPa'],
      ['Mutlak basınç doğruluğu', '950 – 1050 hPa, 0 – 40 °C', '—', '±1', '—', 'hPa'],
      ['Sıcaklık doğruluğu', '25 °C', '—', '±0,5', '—', '°C'],
      ['Basınç gürültüsü (RMS)', 'en yüksek çözünürlük', '—', '1,3', '—', 'Pa'],
    ],
    package: [
      ['Yonga', 'LGA-8, 2,0 × 2,5 × 0,95 mm, metal kapaklı'],
      ['GY-BMP280 kartı', '≈ 15 × 11 mm, 6 pin: VCC, GND, SCL, SDA, CSB, SDO'],
      ['Basınç deliği', 'Kapak üstünde: kapatma, lehim akısı ve tozdan koru'],
    ],
    formulas: [
      { name: 'Barometrik yükseklik', expr: 'h = 44330 · (1 − (p / p0)^(1 / 5,255))  [m]', note: 'p0: deniz seviyesi basıncı (varsayılan 1013,25 hPa).' },
      { name: 'Deniz seviyesi düzeltmesi', expr: 'p0 = p / (1 − h / 44330)^5,255', note: 'Bilinen yükseklikteki ölçümden QNH bulunur.' },
      { name: 'Yakın yüzey eğimi', expr: 'Δp ≈ −12 Pa / m', note: '1 hPa ≈ 8,3 m yükseklik farkı.' },
      { name: 'Birimler', expr: '1 hPa = 100 Pa = 1 mbar ≈ 0,75 mmHg', note: 'readPressure() Pa döndürür.' },
    ],
    example: {
      title: 'Basınçtan yükseklik ve hava durumu etkisi',
      given: ['Ölçülen basınç: 1000,00 hPa', 'Varsayılan deniz seviyesi basıncı: 1013,25 hPa', 'Bir saat sonra hava değişti, basınç 1 hPa düştü'],
      steps: [
        'h = 44330 · (1 − (1000 / 1013,25)^(1/5,255)) ≈ 110,9 m.',
        'Deniz seviyesine yakın 1 hPa’lik fark: 44330 · (1 − (1012,25 / 1013,25)^(1/5,255)) ≈ 8,3 m.',
        'Sensör hareket etmediği hâlde basınç 1 hPa düşünce hesaplanan yükseklik ≈ 8 m artar.',
        'Çözüm: göreli irtifa için açılıştaki basıncı p0 olarak al; mutlak yükseklik için yerel QNH’yi kullan.',
      ],
      result: '1000 hPa → ≈ 111 m; 1 hPa’lik hava değişimi ≈ 8,3 m hata yaratır.',
    },
    code: {
      lang: 'cpp',
      title: 'Sıcaklık, basınç ve göreli yükseklik (Adafruit_BMP280)',
      src: `#include "Wire.h"
#include "Adafruit_BMP280.h"
Adafruit_BMP280 bmp;
float p0;

void setup() {
  Serial.begin(9600);
  if (!bmp.begin(0x76)) {         // kütüphane varsayılanı 0x77!
    Serial.println("BMP280 bulunamadi");
    while (true);
  }
  p0 = bmp.readPressure() / 100.0;  // açılış basıncı (hPa)
}

void loop() {
  Serial.print(bmp.readTemperature()); Serial.print(" C  ");
  Serial.print(bmp.readPressure() / 100.0); Serial.print(" hPa  ");
  Serial.print(bmp.readAltitude(p0)); Serial.println(" m");
  delay(1000);
}`,
    },
    test: [
      'Kartın regülatörlü olup olmadığını kontrol et; regülatörsüzse 3,3 V ver. Akım µA mertebesinde olmalı.',
      'I2C tarayıcı 0x76 ya da 0x77 göstermeli (BME280 de aynı adreslerdedir; kimlik kaydı 0x58 BMP280, 0x60 BME280’dir).',
      'Okunan basıncı yakındaki bir meteoroloji istasyonunun yerel basıncıyla karşılaştır: deniz seviyesine göre düzeltilmemiş değer, yüksekliğe göre daha düşüktür.',
      'Sensörü 1 m yukarı kaldır: basınç ≈ 0,12 hPa azalmalı (birkaç ölçüm ortalaması ile).',
    ],
    trouble: [
      ['begin() başarısız', 'Adres 0x76 iken kod 0x77 arıyor; begin(0x76) yaz. Ya da kart aslında BME280 / farklı kimlikli.'],
      ['Sıcaklık ortamdan yüksek', 'Kart, mikrodenetleyici ya da regülatör ısısıyla ısınıyor; sensörü kabloyla uzaklaştır.'],
      ['Yükseklik sürekli oynuyor', 'Basınç gürültüsü ve hava değişimi. Aşırı örnekleme (oversampling) ve IIR süzgeci aç, p0’ı güncel tut.'],
      ['5 V verdikten sonra sensör yanıt vermiyor', 'Regülatörsüz kartta yonga 4,25 V sınırını aştı ve bozuldu; 3,3 V kullan.'],
      ['Kutunun içinde basınç tepki vermiyor', 'Kutu hava geçirmez; küçük bir delik aç (rüzgâr doğrudan vurmasın).'],
    ],
    equiv: [
      ['BME280', 'BMP280 + nem sensörü; aynı adresler ve pin düzeni.'],
      ['BMP388 / BMP390', 'Daha düşük gürültü (±0,08 hPa), drone ve irtifa uygulamaları için.'],
      ['MS5611', '24 bit, ≈ 10 cm çözünürlük; uçuş kontrol kartlarında yaygın.'],
      ['BMP180', 'Eski nesil; daha yüksek akım ve gürültü, yeni tasarımda önerilmez.'],
    ],
    sim: 'Simülatör BMP280’i I2C hattına bağlı ve en az 3 V ile beslenen bir cihaz olarak bulur; adres ayarı (0x76 / 0x77) begin() ile eşleşmelidir. readTemperature ayarlanan sıcaklığı (± 0,01 °C dalgalanmayla), readPressure ayarlanan basıncı Pa cinsinden (± 2 Pa) döndürür; readAltitude barometrik formülü (44330 · (1 − (p/p0)^(1/5,255))) kullanır. Besleme 3,8 V’u aşınca regülatörsüz kart uyarısı verilir; akım 1 mA kabul edilir. Gerçek gürültü ve doğruluk sınırları, aşırı örnekleme / IIR ayarları (setSampling etkisizdir), SPI arayüzü ve yonga hasarı modellenmez.',
  },
  bh1750: {
    overview: [
      'BH1750FVI (ROHM), ortam ışığını doğrudan lüks (lx) cinsinden veren dijital bir ışık sensörüdür. Yongada bir fotodiyot, akım-gerilim yükselteci, 16 bitlik bir ADC ve I2C arayüzü vardır. Fotodiyotun spektral duyarlılığı insan gözüne yakın biçimde ≈ 560 nm’de en yüksektir; bu yüzden LDR’den farklı olarak ışık kaynağının türünden (güneş, LED, floresan) az etkilenir ve kalibrasyon gerektirmeden lüks ölçer.',
      'Ölçüm kipleri yüksek çözünürlük (1 lx, ≈ 120 ms), yüksek çözünürlük 2 (0,5 lx, ≈ 120 ms) ve düşük çözünürlük (4 lx, ≈ 16 ms) şeklindedir; her biri sürekli ya da tek seferlik çalışabilir. Ham sayı 1,2’ye bölünerek lükse çevrilir. Ölçüm süresi (MTreg) yazılımla değiştirilerek duyarlılık artırılabilir: karanlık ortamlarda 0,11 lx’e kadar inilir, çok parlak ortamlarda aralık genişletilir.',
      'Yonga 2,4 – 3,6 V ile çalışır; GY-302 gibi modüllerde regülatör ve I2C seviye dirençleri bulunur, 3,3 – 5 V ile beslenebilir. ADDR ucu GND’de (ya da boşta) iken adres 0x23, VCC’de iken 0x5C’dir; böylece aynı hatta iki sensör kullanılabilir. Tipik değerler: ay ışığı ≈ 0,1 – 1 lx, oturma odası ≈ 100 – 300 lx, ofis ≈ 500 lx, bulutlu gün ≈ 10 000 lx, doğrudan güneş ≈ 100 000 lx (sensör sınırının üstü). Kullanım alanları: ekran parlaklığı ayarı, akıllı aydınlatma, bitki yetiştirme, fotoğraf ışık ölçümü.',
    ],
    specsMore: [
      ['Spektral tepe', '≈ 560 nm'],
      ['Ölçüm kipleri', 'H: 1 lx / 120 ms · H2: 0,5 lx / 120 ms · L: 4 lx / 16 ms'],
      ['Ölçüm doğruluğu', 'Ham / 1,2 = lx (±%20)'],
    ],
    absmax: [
      ['Besleme gerilimi VCC (yonga)', '4,5 V'],
      ['GY-302 modül beslemesi', '≈ 5,5 V (kart üstü regülatörle)'],
      ['Çalışma sıcaklığı', '−40 … +85 °C'],
      ['Ölçüm sınırı', '65 535 sayım ≈ 54 600 lx (varsayılan MTreg); doğrudan güneş bunu aşar'],
    ],
    elec: [
      ['Besleme gerilimi', 'yonga', '2,4', '3,0', '3,6', 'V'],
      ['Ölçüm akımı', '—', '—', '120', '190', 'µA'],
      ['Uyku (power down) akımı', '—', '—', '0,01', '1,0', 'µA'],
      ['Ölçüm aralığı', 'H kipi', '1', '—', '65 535', 'lx (sayım)'],
      ['Ölçüm süresi', 'H kipi', '—', '120', '180', 'ms'],
      ['I2C saat frekansı', '—', '—', '—', '400', 'kHz'],
    ],
    package: [
      ['Yonga', 'WSOF6I, 3,0 × 1,6 × 0,7 mm'],
      ['GY-302 kartı', '≈ 19 × 14 mm, 5 pin: VCC, GND, SCL, SDA, ADDR'],
      ['Algılama penceresi', 'Yonga üstünde; kart sensör tarafı ışığa bakmalı'],
    ],
    formulas: [
      { name: 'Lüks', expr: 'E = sayım / 1,2  [lx]', note: 'Varsayılan MTreg = 69 ve H kipinde.' },
      { name: 'MTreg ile ölçekleme', expr: 'E = sayım / 1,2 · (69 / MTreg)', note: 'MTreg büyüdükçe duyarlılık artar, aralık daralır.' },
      { name: 'Aydınlık', expr: 'E = Φ / A  [lm/m²]', note: '1 lx = 1 lümen / m².' },
      { name: 'Nokta kaynak', expr: 'E = I / d²', note: 'I: ışık şiddeti (cd); mesafe iki katına çıkınca E dörtte bire iner.' },
    ],
    example: {
      title: 'Ham ölçümden lüks ve MTreg etkisi',
      given: ['I2C’den okunan iki bayt: 0x12, 0x34', 'H kipi, varsayılan MTreg = 69', 'Karşılaştırma: MTreg = 138 ile aynı sayım'],
      steps: [
        'Sayım: 0x1234 = 4660.',
        'Lüks: 4660 / 1,2 ≈ 3883 lx (bulutlu gün ışığı, pencere önü).',
        'MTreg = 138 (ölçüm süresi 2 kat) olsaydı aynı sayım 3883 · 69 / 138 ≈ 1942 lx anlamına gelirdi.',
        'Okuma süresi H kipinde ≈ 120 ms; döngü 200 ms’den kısa olmamalı.',
      ],
      result: '4660 sayım → ≈ 3883 lx (MTreg 69).',
    },
    code: {
      lang: 'cpp',
      title: 'Ortam ışığına göre LED parlaklığı (BH1750)',
      src: `#include "Wire.h"
#include "BH1750.h"
BH1750 isik;
const int LED = 9;

void setup() {
  Serial.begin(9600);
  Wire.begin();
  if (!isik.begin()) Serial.println("BH1750 yok!");
  pinMode(LED, OUTPUT);
}

void loop() {
  float lux = isik.readLightLevel();
  Serial.print(lux); Serial.println(" lx");
  // karanlıkta parlak, aydınlıkta sönük
  int pwm = constrain(map((long)lux, 0, 500, 255, 0), 0, 255);
  analogWrite(LED, pwm);
  delay(200);
}`,
    },
    test: [
      'Modülü besle; I2C tarayıcı 0x23 (ADDR = VCC ise 0x5C) bulmalı.',
      'Normal oda ışığında 100 – 500 lx okunmalı; sensörü parmağınla kapatınca birkaç lx’e düşmeli.',
      'Bir telefon fenerini 30 cm ve 60 cm’den tut: okuma ≈ 4 kat değişmeli (ters kare yasası).',
      'Bir lüksmetre ya da kalibre telefon uygulamasıyla karşılaştır: fark ≈ %20 içinde olmalı.',
    ],
    trouble: [
      ['begin() başarısız ya da −2 / 65 535 dönüyor', 'SDA/SCL ters, ADDR ucu bağlantısız ve kararsız ya da adres 0x5C; ADDR’yi GND’ye bağla.'],
      ['Güneşte değer 54 612’de takılı', 'Sensör doydu; MTreg’i küçült (ör. 31) ya da önüne nötr filtre koy.'],
      ['Değerler tutarsız', 'Ölçüm bitmeden okunuyor; H kipinde en az 120 ms (en kötü 180 ms) bekle.'],
      ['Kutu içinde çok düşük okuma', 'Kapak ışığı kesiyor; şeffaf pencere ve difüzör kullan, düzeltme katsayısı uygula.'],
      ['5 V’ta yonga bozuldu', 'Regülatörsüz kartta VCC 4,5 V sınırını aştı; 3,3 V kullan.'],
    ],
    equiv: [
      ['LDR + direnç (KY-018)', 'Analog, ucuz; lüks vermez, kaynak türüne ve sıcaklığa duyarlı, yavaş.'],
      ['TSL2561 / TSL2591', 'Görünür + IR kanallı, çok geniş aralık (TSL2591: 188 µlx – 88 000 lx).'],
      ['VEML7700', '16 bit, 0 – 120 000 lx, düşük güç; doğrudan güneş ölçebilir.'],
      ['TEMT6000', 'Analog fototransistör; göz eğrisine yakın ama kalibrasyon ister.'],
    ],
    sim: 'Simülatör BH1750’yi I2C hattına bağlı ve en az 3 V ile beslenen bir cihaz olarak bulur; begin() 1 döner ve readLightLevel “Ortam ışığı” ayarını (0 – 20 000 lx) 0,1 lx’e yuvarlayarak döndürür; sensör bulunamazsa −2 döner. Tarayıcıda adres hep 0x23 görünür. Akım ≈ 0,2 mA kabul edilir. ADDR ucu ve 0x5C adresi, ölçüm kipleri ve süreleri (configure etkisizdir), MTreg, doyma, spektral duyarlılık ve ölçüm hatası modellenmez.',
  },
  hall: {
    overview: [
      'A3144, tek kutuplu (unipolar) dijital bir Hall etkisi anahtarıdır. Yonganın içinde manyetik alana dik yerleştirilmiş bir Hall elemanı, küçük Hall gerilimini yükselten bir yükselteç, histerezisli bir Schmitt tetikleyici ve açık kollektörlü bir NPN çıkış transistörü bulunur. Akım taşıyan yarı iletkene dik bir manyetik alan uygulandığında yük taşıyıcılar yana sapar ve kenarlar arasında alanla orantılı birkaç milivoltluk Hall gerilimi oluşur; yonga bunu eşikle karşılaştırarak dijital çıkış üretir.',
      'Yonga yalnız tek bir kutba tepki verir: yazılı (yazılı ön) yüzüne yeterince güçlü bir güney kutbu yaklaşınca (çalışma noktası BOP ≈ 7 – 35 mT) çıkış transistörü iletime geçer ve OUT LOW olur. Mıknatıs uzaklaşıp alan bırakma noktasının (BRP) altına düşünce çıkış yeniden HIGH olur. Aradaki histerezis (≥ 2 mT) titreşimli geçişleri engeller. Kuzey kutbu ya da arka yüz tetiklemez. Çıkış açık kollektör olduğundan bir pull-up direnci gerekir; modülde 10 kΩ pull-up ve bir durum LED’i vardır.',
      'A3144’ün üretimi durdurulmuştur; piyasadakiler çoğunlukla uyumlu eşdeğerlerdir (OH3144, SS441A vb.) ve eşik değerleri biraz farklıdır. Tepki süresi mikrosaniyeler mertebesinde olduğundan çok hızlı dönen milleri bile sayabilir; temassız olduğu için aşınmaz ve tozdan etkilenmez. Kullanım alanları: tekerlek ve fan devri ölçme, bisiklet hız göstergesi, kapı/pencere açık algılama, motor konum algılama, sınır anahtarı.',
    ],
    specsMore: [
      ['Çalışma noktası BOP', '≈ 7 – 35 mT (70 – 350 G), güney kutbu'],
      ['Bırakma noktası BRP', '≈ 5 – 33 mT (50 – 330 G)'],
      ['Histerezis', '≥ 2 mT (20 G)'],
    ],
    absmax: [
      ['Besleme gerilimi', '28 V'],
      ['Ters besleme', '−35 V'],
      ['Çıkış kapalı gerilimi', '28 V'],
      ['Çıkış akımı', '25 mA'],
      ['Çalışma sıcaklığı', '−40 … +85 °C (E sınıfı)'],
    ],
    elec: [
      ['Besleme gerilimi', '—', '4,5', '5,0', '24', 'V'],
      ['Besleme akımı', '—', '—', '4,4', '9', 'mA'],
      ['Çıkış doyma gerilimi', 'IOUT = 20 mA', '—', '175', '400', 'mV'],
      ['Çıkış kaçak akımı', 'kapalı, 24 V', '—', '< 0,1', '10', 'µA'],
      ['Çıkış düşme süresi', '—', '—', '0,18', '2', 'µs'],
      ['Modül pull-up direnci', '—', '—', '10', '—', 'kΩ'],
    ],
    package: [
      ['Kılıf', 'TO-92UA (SIP-3), ≈ 4,1 × 3,0 × 1,5 mm'],
      ['Bacaklar (yazılı yüz karşıda)', '1: VCC, 2: GND, 3: OUT'],
      ['Algılama yüzü', 'Yazılı (eğik kenarlı) ön yüz'],
      ['Modül', '≈ 18 × 15 mm, 3 pin: VCC, GND, OUT + LED'],
    ],
    formulas: [
      { name: 'Devir', expr: 'rpm = f · 60 / m', note: 'f: darbe frekansı (Hz), m: tekerdeki mıknatıs sayısı.' },
      { name: 'Doğrusal hız', expr: 'v = π · D · tur/s', note: 'D: tekerlek çapı.' },
      { name: 'Pull-up akımı', expr: 'I = VCC / Rpull-up', note: 'Çıkış LOW iken transistörden geçen akım.' },
      { name: 'Birim', expr: '1 mT = 10 G (gauss)', note: 'Datasheet’ler çoğunlukla G kullanır.' },
    ],
    example: {
      title: 'Tekerlek devri ve hızı',
      given: ['Tekere 1 mıknatıs takılı', 'Ölçülen darbe frekansı: 10 Hz', 'Tekerlek çapı: 65 mm; modül pull-up’ı 10 kΩ, VCC = 5 V'],
      steps: [
        'Devir: rpm = 10 · 60 / 1 = 600 dev/dk.',
        'Hız: v = π · 0,065 · 10 ≈ 2,04 m/s (≈ 7,4 km/h).',
        'Çıkış LOW iken akım: 5 / 10 000 = 0,5 mA; 25 mA sınırının çok altında.',
        'Daha yüksek çözünürlük için 4 mıknatıs kullanılırsa aynı hızda frekans 40 Hz olur.',
      ],
      result: '600 dev/dk, ≈ 2,04 m/s; çıkış akımı 0,5 mA.',
    },
    code: {
      lang: 'cpp',
      title: 'Kesmeyle devir sayacı',
      src: `const int HALL = 2;               // OUT (aktif LOW)
volatile unsigned long darbe = 0;

void say() { darbe++; }

void setup() {
  pinMode(HALL, INPUT_PULLUP);    // modülde pull-up var, ek güvenlik
  attachInterrupt(digitalPinToInterrupt(HALL), say, FALLING);
  Serial.begin(9600);
}

void loop() {
  noInterrupts();
  unsigned long n = darbe;
  darbe = 0;
  interrupts();
  Serial.print(n * 60);           // 1 s'lik pencere, 1 mıknatıs
  Serial.println(" dev/dk");
  delay(1000);
}`,
    },
    test: [
      'Modülü 5 V ile besle: OUT ≈ 5 V (pull-up), LED sönük olmalı.',
      'Bir mıknatısın güney kutbunu yazılı yüze yaklaştır: OUT ≈ 0,2 V’a düşmeli, LED yanmalı. Tepki yoksa mıknatısı çevir (kuzey kutbu tetiklemez).',
      'Mıknatısı yavaşça uzaklaştır: çıkış belirli bir mesafede HIGH’a dönmeli; geri yaklaştırınca biraz daha yakında LOW olmalı (histerezis).',
      'Besleme akımını ölç: ≈ 4 – 9 mA (LED hariç).',
    ],
    trouble: [
      ['Mıknatıs hiç algılanmıyor', 'Yanlış kutup ya da arka yüz kullanılıyor; mıknatısı çevir, yazılı yüze yaklaştır. Mıknatıs zayıf olabilir (neodimyum kullan).'],
      ['3,3 V kartta çalışmıyor', 'A3144 en az 4,5 V ister; 5 V ile besle, çıkış pull-up’ını 3,3 V’a bağla ya da 3 V’ta çalışan sensör (AH3364) kullan.'],
      ['Sayım fazla çıkıyor', 'Mıknatıs sınırda geçiyor ya da elektriksel gürültü; mıknatısı yaklaştır, OUT’a 1 – 10 nF kondansatör ekle.'],
      ['Çıkış sürekli LOW', 'Yakında güçlü bir manyetik alan (motor, hoparlör) var ya da yonga bozuk.'],
      ['Bacaklar karıştı, yonga ısındı', 'VCC ve GND ters bağlanmış olabilir; yazılı yüze bakarken soldan VCC, GND, OUT.'],
    ],
    equiv: [
      ['A3141 / A3142 / SS441A', 'Aynı ailede farklı eşik değerleri; birbirinin yerine kullanılabilir.'],
      ['US1881 / A3213 (kilitlemeli)', 'Güney kutbunda LOW olur, kuzeyde bırakır: dönen mıknatıslı halkalar ve BLDC konumu için.'],
      ['SS49E (doğrusal / analog)', 'Alan şiddetiyle orantılı analog çıkış; mesafe ve akım ölçümü için.'],
      ['Reed röle', 'Mekanik manyetik anahtar: besleme gerektirmez, ama yavaş ve titreşime hassas.'],
    ],
    sim: 'Simülatör Hall sensörünü VCC–GND arasında 4 mA’lik bir yük olarak çözer; OUT ucu 10 kΩ ile VCC’ye çekilir ve “Mıknatıs” açıkken 20 Ω ile GND’ye bağlanır (açık kollektör, aktif LOW). Mıknatıs durumu çift tıklamayla ya da panelden değiştirilir. Alan şiddeti ve mesafe, kutup yönü, histerezis, 4,5 V’luk en düşük besleme ve tepki süresi modellenmez; sensör her besleme geriliminde çalışır.',
  },
  irobstacle: {
    overview: [
      'Kızılötesi engel sensörü modülü (FC-51 ve benzerleri), yan yana duran bir IR LED (şeffaf) ve bir IR fotodiyot ya da fototransistörden (siyah) oluşan yansımalı bir algılayıcıdır. LED sürekli ≈ 940 nm kızılötesi ışık yayar; önünde bir cisim varsa ışık geri yansır ve alıcının akımı artar. Bir LM393 karşılaştırıcı bu sinyali trimpotla ayarlanan eşikle kıyaslar ve cisim yeterince yakındaysa OUT ucunu LOW yapar; kart üstündeki ikinci LED yanar.',
      'Algılama mesafesi trimpotla ≈ 2 – 30 cm arasında ayarlanır, ancak gerçek menzil cismin rengine ve yüzeyine çok bağlıdır: beyaz ve parlak yüzeyler uzaktan, siyah ve mat yüzeyler (IR’yi yutar) ancak çok yakından algılanır. Bu özellik aynı modülün siyah çizgi izleme işinde de kullanılmasını sağlar. Algılama açısı ≈ 35°’dir; mesafe ölçülmez, yalnız “engel var / yok” bilgisi verilir.',
      'IR LED modüle edilmediği için güneş ışığı ve akkor lambalar alıcıyı doyurarak yanlış algılamaya yol açabilir; modül iç mekânlar içindir. LED ile alıcı arasında doğrudan sızıntı olmaması için ikisi arasına siyah bir bölme (ısı daralan makaron) konması önerilir. Kullanım alanları: engelden kaçan robot, nesne sayma (bant üzerindeki ürünler), kapı önü algılama, temassız buton, çizgi izleme.',
    ],
    specsMore: [
      ['Algılama açısı', '≈ 35°'],
      ['IR dalga boyu', '≈ 940 nm'],
      ['Göstergeler', 'Güç LED’i + engel LED’i'],
    ],
    absmax: [
      ['Besleme gerilimi', '≈ 5,5 V'],
      ['OUT akımı', '≈ 15 mA (LM393 sink, LED ile paylaşılır)'],
      ['Ortam ışığı', 'Doğrudan güneş algılayıcıyı doyurur (yanlış algılama)'],
      ['Çalışma sıcaklığı', '≈ −10 … +60 °C'],
    ],
    elec: [
      ['Besleme gerilimi', '—', '3,3', '5,0', '5,5', 'V'],
      ['Akım', '5 V', '—', '≈ 20', '—', 'mA'],
      ['Algılama mesafesi', 'beyaz kâğıt, trimpotla', '2', '—', '30', 'cm'],
      ['OUT LOW gerilimi', 'engel var', '—', '—', '0,4', 'V'],
      ['Tepki süresi', '—', '—', '< 1', '—', 'ms'],
    ],
    package: [
      ['Kart', '≈ 32 × 14 mm, Ø3 mm montaj deliği'],
      ['Algılayıcılar', 'Ø5 mm IR LED (şeffaf) + Ø5 mm alıcı (siyah)'],
      ['Pinler', '3 pin: VCC, GND, OUT'],
    ],
    formulas: [
      { name: 'Tepki mesafesi', expr: 'Δs = v · Δt', note: 'Robotun okuma aralığı boyunca aldığı yol.' },
      { name: 'Fren payı', expr: 'smin = Δs + v² / (2 · a)', note: 'a: robotun yavaşlama ivmesi.' },
      { name: 'Sayma hızı', expr: 'fmax ≈ 1 / (2 · ttepki)', note: 'Bant üzerinde nesne sayarken üst sınır.' },
    ],
    example: {
      title: 'Engelden kaçan robotta okuma aralığı',
      given: ['Robot hızı: 0,5 m/s', 'loop() her 50 ms’de bir sensörü okuyor', 'Sensör eşiği 20 cm’ye ayarlı'],
      steps: [
        'İki okuma arasında alınan yol: 0,5 · 0,05 = 0,025 m = 2,5 cm.',
        'En kötü durumda engel 20 − 2,5 = 17,5 cm’de fark edilir.',
        'Robotun durması 10 cm sürüyorsa engele çarpmadan ≈ 7,5 cm pay kalır.',
        'Daha hızlı robot için okumayı kesmeyle (OUT düşen kenarı) yap ya da eşiği artır.',
      ],
      result: '50 ms’lik okuma 2,5 cm gecikme yaratır; 20 cm eşik yeterli.',
    },
    code: {
      lang: 'cpp',
      title: 'Engel görünce dur ve geri dön',
      src: `const int IR = 7;            // OUT: engel varsa LOW
const int SOL = 5, SAG = 6;   // motor sürücü PWM girişleri

void setup() {
  pinMode(IR, INPUT);
  pinMode(SOL, OUTPUT);
  pinMode(SAG, OUTPUT);
}

void loop() {
  if (digitalRead(IR) == LOW) {    // engel
    analogWrite(SOL, 0);
    analogWrite(SAG, 150);         // yerinde dön
    delay(400);
  } else {
    analogWrite(SOL, 180);
    analogWrite(SAG, 180);         // ileri
  }
}`,
    },
    test: [
      'Modülü besle: güç LED’i yanmalı, önünde bir şey yokken engel LED’i sönük ve OUT ≈ VCC olmalı.',
      'IR LED’i telefon kamerasıyla izle: hafif mor bir ışık görünmeli (görünmüyorsa LED bozuk).',
      'Beyaz bir kâğıdı yavaşça yaklaştır: ayarlı mesafede engel LED’i yanmalı ve OUT ≈ 0 V olmalı. Trimpotu çevirerek mesafeyi değiştir.',
      'Aynı denemeyi siyah mat bir yüzeyle yap: algılama mesafesi belirgin kısalmalı.',
    ],
    trouble: [
      ['Engel LED’i sürekli yanık', 'Trimpot aşırı duyarlı ya da LED ışığı alıcıya doğrudan sızıyor. Trimpotu geri çevir, araya siyah makaron koy.'],
      ['Siyah cisimleri görmüyor', 'Siyah yüzey IR’yi yutar; bu sensörün doğal sınırı. Ultrasonik sensörle birlikte kullan.'],
      ['Güneş alan yerde çalışmıyor', 'Ortam IR’si alıcıyı doyuruyor; gölgelik kullan ya da modüle edilen IR sensöre (38 kHz) geç.'],
      ['Mesafe ölçmek istiyorum', 'Modül yalnız eşik verir; VL53L0X ya da Sharp GP2Y0A21 kullan.'],
      ['Çizgi izlemede kararsız', 'Zemine mesafe fazla; 1 – 2 cm yükseklik ve TCRT5000 tipi sensör daha iyi sonuç verir.'],
    ],
    equiv: [
      ['TCRT5000 modülü', 'Aynı ilke, kısa mesafe (1 – 8 mm): çizgi izleme için optimize.'],
      ['Sharp GP2Y0A21YK0F', 'Üçgenlemeyle 10 – 80 cm analog mesafe; renkten az etkilenir.'],
      ['E18-D80NK', 'Modüleli IR, 3 – 80 cm ayarlı, gövdeli; güneşe daha dayanıklı.'],
      ['HC-SR04', 'Ultrasonik mesafe ölçer; renkten bağımsız, daha yavaş.'],
    ],
    sim: 'Simülatör IR engel sensörünü VCC–GND arasında 20 mA’lik bir yük olarak çözer; OUT, “Engel” açıkken 100 Ω ile GND’ye (LOW), kapalıyken 100 Ω ile VCC’ye (HIGH) bağlanır. Engel durumu çift tıklamayla ya da panelden değiştirilir. Mesafe, cisim rengi ve yüzeyi, trimpot eşiği, ortam ışığı etkisi ve en düşük besleme gerilimi modellenmez.',
  },
  touch: {
    overview: [
      'TTP223, tek tuşlu kapasitif dokunmatik algılama entegresidir. Modülde entegre, dokunma elektrodu olarak kullanılan bakır bir ped, bir duyarlılık kondansatörü yeri ve bir durum LED’i bulunur. Entegre elektrodun toprağa göre kapasitesini sürekli ölçer; parmak yaklaşınca vücut ek bir kapasite (birkaç pF) ekler ve ölçülen değer referansın üstüne çıkınca çıkış durum değiştirir. Elektrot plastik, cam ya da ahşap gibi yalıtkan bir yüzeyin arkasına yapıştırılabilir; böylece su geçirmez ve aşınmayan butonlar yapılır.',
      'Açılışta entegre ≈ 0,5 s içinde ortamın kapasitesini referans olarak kaydeder; bu sırada pede dokunulmamalıdır. Sonra çevre koşullarındaki yavaş değişimleri (nem, sıcaklık) otomatik olarak izler. Tuş en fazla ≈ 100 s basılı algılanır; daha uzun dokunma yeni referans kabul edilerek çıkış bırakılır. Hızlı kipte tepki süresi ≈ 60 ms, düşük güç kipinde ≈ 220 ms’dir.',
      'Kart üstündeki iki lehim köprüsü çalışma kipini seçer: A köprüsü çıkışı aktif LOW yapar, B köprüsü anlık (momentary) kip yerine aç/kapa (toggle) kipini seçer. Varsayılan kipte çıkış dokunurken HIGH’tır. Çıkış CMOS itme-çekme tipindedir ve doğrudan bir mikrodenetleyici girişine bağlanır; mekanik butonlar gibi sıçrama (bounce) yapmaz. Kullanım alanları: dokunmatik lamba, cam altında buton paneli, su geçirmez kontrol, sessiz kapı zili.',
    ],
    specsMore: [
      ['Kip seçimi', 'A köprüsü: aktif LOW · B köprüsü: aç/kapa (toggle)'],
      ['En uzun basılı süre', '≈ 100 s (sonra yeniden kalibre olur)'],
      ['Açılış kalibrasyonu', '≈ 0,5 s'],
    ],
    absmax: [
      ['Besleme gerilimi', '≈ 6 V (çalışma 2,0 – 5,5 V)'],
      ['Giriş/çıkış gerilimi', '−0,3 … VDD + 0,3 V'],
      ['Çalışma sıcaklığı', '≈ −20 … +70 °C'],
      ['Kaplama kalınlığı', 'Yalıtkan arkasından ≈ 3 – 5 mm’den fazlası duyarlılığı yok eder'],
    ],
    elec: [
      ['Besleme gerilimi', '—', '2,0', '3,3', '5,5', 'V'],
      ['Entegre akımı', 'düşük güç kipi, 3 V', '—', '1,5', '3,0', 'µA'],
      ['Entegre akımı', 'hızlı kip, 3 V', '—', '3,5', '7,0', 'µA'],
      ['Tepki süresi', 'hızlı kip', '—', '≈ 60', '—', 'ms'],
      ['Tepki süresi', 'düşük güç kipi', '—', '≈ 220', '—', 'ms'],
      ['Duyarlılık kondansatörü', 'Cs (isteğe bağlı)', '0', '—', '50', 'pF'],
    ],
    package: [
      ['Entegre', 'SOT-23-6'],
      ['Modül', '≈ 24 × 24 mm (dokunma pedi kartın arka yüzü)'],
      ['Pinler', '3 pin: VCC, GND, SIG (I/O)'],
    ],
    formulas: [
      { name: 'Pil ömrü', expr: 't ≈ C / Iort', note: 'Entegre µA çeker; kart LED’i dokunma süresince ≈ mA ekler.' },
      { name: 'Kapasite (paralel levha)', expr: 'C = ε0 · εr · A / d', note: 'Kaplama kalınlaştıkça (d) parmağın eklediği kapasite azalır.' },
      { name: 'Duyarlılık ayarı', expr: 'Cs ↑ → duyarlılık ↓', note: 'Cs büyütülürse daha güçlü dokunma gerekir.' },
    ],
    example: {
      title: 'CR2032 ile beslenen dokunmatik butonun bekleme ömrü',
      given: ['Pil: CR2032, ≈ 225 mAh, 3 V', 'TTP223 düşük güç kipinde: 1,5 µA', 'Kart LED’i sökülmüş (yalnız dokunmada yanıyordu)'],
      steps: [
        'Teorik süre: 225 / 0,0015 = 150 000 saat.',
        'Yıl olarak: 150 000 / (24 · 365) ≈ 17,1 yıl.',
        'Lityum düğme pilin kendi kendine boşalması (≈ %1/yıl) ve raf ömrü (≈ 10 yıl) sınırlayıcıdır: pratik ömür ≈ 10 yıl.',
        'LED takılı kalsaydı her dokunmada ≈ 1 – 2 mA harcar; günde birkaç saniyelik dokunma bunu önemli ölçüde değiştirmez.',
      ],
      result: 'Entegre için ≈ 17 yıl teorik; pratikte pilin raf ömrü (≈ 10 yıl) belirleyici.',
    },
    code: {
      lang: 'cpp',
      title: 'Dokunmatik aç/kapa lamba',
      src: `const int TOUCH = 2;      // SIG: dokununca HIGH
const int LAMBA = 8;
bool durum = false, onceki = false;

void setup() {
  pinMode(TOUCH, INPUT);
  pinMode(LAMBA, OUTPUT);
}

void loop() {
  bool simdi = digitalRead(TOUCH) == HIGH;
  if (simdi && !onceki) {         // yükselen kenar: yeni dokunma
    durum = !durum;
    digitalWrite(LAMBA, durum);
  }
  onceki = simdi;
  delay(10);                      // sıçrama yok, yalnız yoklama aralığı
}`,
    },
    test: [
      'Modülü 3,3 – 5 V ile besle ve 1 s boyunca pede dokunma (kalibrasyon).',
      'SIG–GND gerilimini ölç: dokunmadan ≈ 0 V, dokununca ≈ VCC; kart LED’i yanmalı.',
      'Pedin üstüne 2 – 3 mm plastik koyup dene: algılama sürmeli. Algılamıyorsa kaplama kalın ya da Cs büyük.',
      'Parmağı 100 s’den uzun tut: çıkışın kendiliğinden bıraktığını gör (zaman aşımı).',
    ],
    trouble: [
      ['Açılışta takılı kalıyor, dokunmayı algılamıyor', 'Açılışta pede dokunulmuş ya da metal yakındaydı; kalibrasyon yanlış referans aldı. Beslemeyi kes, dokunmadan yeniden aç.'],
      ['Kendiliğinden tetikleniyor', 'Uzun kablo, yakında metal ya da gürültülü besleme. Kabloyu kısalt, beslemeye 100 nF koy, Cs ekleyerek duyarlılığı düşür.'],
      ['Çıkış ters (dokununca LOW)', 'A köprüsü lehimli: aktif LOW kipi. Köprüyü aç ya da yazılımda tersle.'],
      ['Her dokunmada durum değişiyor ve kalıyor', 'B köprüsü lehimli: aç/kapa kipi. İstenmiyorsa köprüyü aç.'],
      ['Kalın camın arkasında çalışmıyor', 'Kaplama çok kalın; daha büyük elektrot pedi kullan ya da Cs’yi çıkar.'],
    ],
    equiv: [
      ['TTP224 / TTP226', '4 ya da 8 tuşlu sürümler, aynı ilke.'],
      ['MPR121 (I2C)', '12 elektrotlu kapasitif algılayıcı; meyveyle piyano gibi projeler.'],
      ['ESP32 dokunmatik pinleri', 'ESP32’de touchRead() ile ek entegre olmadan kapasitif algılama.'],
      ['Mekanik buton', 'Ucuz ve basit; sıçrama süzgeci gerekir, su geçirmez değildir.'],
    ],
    sim: 'Simülatör dokunmatik sensörü VCC–GND arasında 2 mA’lik bir yük olarak çözer; SIG ucu dokunma açıkken (ya da basılı tutulurken) 100 Ω ile VCC’ye, değilken 100 Ω ile GND’ye bağlanır, yani varsayılan aktif HIGH, anlık kip uygulanır. Açılış kalibrasyonu, tepki süresi, 100 s zaman aşımı, A/B kip köprüleri, duyarlılık ve kaplama kalınlığı, en düşük besleme gerilimi modellenmez.',
  },
  l298n: {
    overview: [
      'L298N modülü, ST’nin L298 çift tam köprü (H köprüsü) entegresini, büyük bir soğutucuyu, motor uçlarındaki koruma diyotlarını, bir 78M05 regülatörü ve vidalı klemensleri tek karta toplar. Her H köprüsü dört güç transistöründen oluşur: IN1 HIGH, IN2 LOW iken akım motordan bir yönde, IN1 LOW, IN2 HIGH iken ters yönde akar; iki giriş aynı seviyedeyse motor frenlenir. ENA (ENB) ucu köprüyü etkinleştirir; bu uca PWM verilerek motorun ortalama gerilimi, yani hızı ayarlanır. İki köprü iki DC motoru bağımsız ya da bir bipolar step motoru sürer.',
      'L298 bipolar (Darlington benzeri) transistörler kullandığı için çıkışta önemli bir gerilim kaybı vardır: 1 A’de üst ve alt transistörün toplam doyma gerilimi tipik 1,8 V, en kötü 3,2 V’tur. Bu hem motora daha az gerilim gitmesi hem de entegrenin ısınması demektir (1 A’de kanal başına ≈ 2 – 3 W). Kanal başına sürekli akım 2 A, tekrarlı tepe 2,5 A, tek darbe 3 A’dir; toplam kayıp gücü soğutucuyla 25 W’a kadar çıkabilir.',
      'Kart üstündeki 5 V jumper takılıyken 78M05 regülatörü motor beslemesinden (12V klemensi) 5 V üretir ve 5V klemensinden dışarı verir; bu çıkış bir Arduino’yu besleyebilir. Motor beslemesi 12 V’u aşıyorsa jumper çıkarılmalı ve 5V ucuna ayrıca 5 V verilmelidir. ENA/ENB jumper’ları takılıysa köprüler sürekli etkindir (tam hız). Arduino’nun GND’si ile modülün GND’si mutlaka birleştirilmelidir. Kullanım alanları: iki tekerlekli robot araba, konveyör, küçük step motorlar, pompa ve fan yönü kontrolü.',
    ],
    specsMore: [
      ['Doğruluk tablosu', 'IN1=1, IN2=0: ileri · 0,1: geri · eşit: fren · EN=0: serbest'],
      ['PWM frekansı', 'L298 en fazla ≈ 25 – 40 kHz; Arduino 490 / 980 Hz uygundur'],
      ['5 V jumper', 'Takılı: regülatör açık (VS ≤ 12 V) · Çıkarılmış: 5V ucuna dışarıdan 5 V'],
    ],
    absmax: [
      ['Motor besleme gerilimi VS', '50 V (L298); modülde regülatör nedeniyle ≤ 35 V'],
      ['Mantık besleme VSS', '7 V'],
      ['Giriş gerilimi (IN, EN)', '−0,3 … +7 V'],
      ['Çıkış tepe akımı (kanal başına)', '3 A (tek darbe, 100 µs) · 2,5 A tekrarlı · 2 A sürekli'],
      ['Toplam kayıp gücü', '25 W (kılıf 75 °C’de, soğutucuyla)'],
      ['Eklem ve depolama sıcaklığı', '−40 … +150 °C'],
    ],
    elec: [
      ['Motor besleme VS', '—', '≈ 7', '12', '35', 'V'],
      ['Mantık besleme VSS', '—', '4,5', '5', '7', 'V'],
      ['Toplam doyma gerilimi', 'IL = 1 A', '—', '1,8', '3,2', 'V'],
      ['Toplam doyma gerilimi', 'IL = 2 A', '—', '—', '4,9', 'V'],
      ['VS boşta akımı', 'EN = H, IL = 0', '—', '13', '22', 'mA'],
      ['Giriş LOW / HIGH eşiği', '—', '1,5', '—', '2,3', 'V'],
    ],
    package: [
      ['Entegre', 'Multiwatt-15 (dikey), soğutucuya vidalı'],
      ['Modül', '≈ 43 × 43 × 27 mm, ≈ 30 g'],
      ['Klemensler', 'OUT1/OUT2, OUT3/OUT4, 12V/GND/5V (vidalı)'],
      ['Kontrol pinleri', '6 pin 2,54 mm: ENA, IN1, IN2, IN3, IN4, ENB'],
    ],
    formulas: [
      { name: 'Motor gerilimi', expr: 'Vmotor = VS − Vdoyma', note: 'Vdoyma: 1 A’de ≈ 1,8 – 3,2 V.' },
      { name: 'Ortalama gerilim (PWM)', expr: 'Vort = D · (VS − Vdoyma)', note: 'D: ENA doluluğu (analogWrite / 255).' },
      { name: 'Entegre kaybı', expr: 'P = I · Vdoyma  (kanal başına)', note: 'İki kanal tam yükte 5 W’ı aşabilir: soğutucu şart.' },
      { name: 'Motor akımı (dirençli model)', expr: 'I = VS / (Rmotor + Rköprü)', note: 'Simülatörde Rköprü = 2 · 1,6 Ω = 3,2 Ω.' },
    ],
    example: {
      title: '12 V ile 8 Ω’luk motor: akım, kayıp ve PWM',
      given: ['VS = 12 V, motor sargı direnci 8 Ω (kilitli / kalkış anı)', 'Köprü direnci: simülatördeki gibi iki anahtar · 1,6 Ω = 3,2 Ω', 'ENA: analogWrite(ENA, 153) → D = 0,6'],
      steps: [
        'Akım: I = 12 / (8 + 3,2) ≈ 1,07 A.',
        'Motor gerilimi: 1,07 · 8 ≈ 8,57 V; köprüde 12 − 8,57 ≈ 3,43 V kaybolur.',
        'Entegre kaybı: 1,07² · 3,2 ≈ 3,67 W (bu kanal için); soğutucu ılık-sıcak olur.',
        'PWM ile ortalama motor gerilimi: 0,6 · 8,57 ≈ 5,14 V (köprü kaybı olmasaydı 0,6 · 12 = 7,2 V olurdu).',
      ],
      result: 'I ≈ 1,07 A, motor ≈ 8,6 V, L298 kaybı ≈ 3,7 W; %60 PWM’de ≈ 5,1 V ortalama.',
    },
    code: {
      lang: 'cpp',
      title: 'İki motorlu robot: ileri, geri, dönüş',
      src: `const int ENA = 5, IN1 = 7, IN2 = 8;    // sol motor
const int ENB = 6, IN3 = 9, IN4 = 10;   // sağ motor

void motor(int en, int a, int b, int hiz) {   // hiz: -255 … 255
  digitalWrite(a, hiz > 0 ? HIGH : LOW);
  digitalWrite(b, hiz < 0 ? HIGH : LOW);
  analogWrite(en, abs(hiz));
}

void setup() {
  int pinler[] = {ENA, IN1, IN2, ENB, IN3, IN4};
  for (int i = 0; i < 6; i++) pinMode(pinler[i], OUTPUT);
}

void loop() {
  motor(ENA, IN1, IN2, 200);  motor(ENB, IN3, IN4, 200);   // ileri
  delay(2000);
  motor(ENA, IN1, IN2, -150); motor(ENB, IN3, IN4, 150);   // yerinde dön
  delay(800);
  motor(ENA, IN1, IN2, 0);    motor(ENB, IN3, IN4, 0);     // dur
  delay(1000);
}`,
    },
    test: [
      'Motorsuz olarak 12V–GND’ye 12 V ver: güç LED’i yanmalı, 5V klemensinde (jumper takılı) ≈ 5 V okunmalı, boşta akım ≈ 30 – 40 mA.',
      'ENA jumper’ı takılıyken IN1’i 5 V’a, IN2’yi GND’ye bağla: OUT1–OUT2 arasında ≈ VS − 2 V; girişleri ters çevirince işaret değişmeli.',
      'OUT uçlarına 1 A çeken bir yük (motor ya da güç direnci) bağla ve OUT gerilimini ölç: VS’den 1,8 – 3,2 V düşük olmalı.',
      'Bir kanal hiç çıkış vermiyorsa L298’in o köprüsü bozulmuş olabilir; diğer kanalla karşılaştır.',
    ],
    trouble: [
      ['Motor dönmüyor, IN pinleri doğru', 'GND’ler ortak değil ya da ENA jumper’ı çıkarılmış ve ENA’ya PWM verilmiyor.'],
      ['Motor zayıf dönüyor', 'L298 ≈ 2 – 3 V yutar: 6 V’luk motoru 6 V ile beslemek yetmez. VS’yi motor gerilimi + 2 – 3 V yap ya da MOSFET’li sürücüye geç.'],
      ['Arduino sıfırlanıyor', 'Motor gürültüsü ve akım darbeleri; motor uçlarına 100 nF, beslemeye 470 µF koy, Arduino’yu ayrı ya da süzülmüş besle.'],
      ['5V çıkışı yok', 'VS 7 V’un altında (regülatör çalışmaz) ya da 5 V jumper’ı çıkarılmış.'],
      ['Soğutucu çok ısınıyor, motor duruyor', 'Akım 2 A’e yakın ya da motor kilitli: L298 ısıl korumaya giriyor. Daha düşük akım ya da daha verimli sürücü kullan.'],
    ],
    equiv: [
      ['TB6612FNG', 'MOSFET’li: ≈ 0,5 Ω, çok daha az kayıp; 1,2 A sürekli, 13,5 V’a kadar; küçük robotlar için ideal.'],
      ['DRV8833', '2 × 1,2 A, 2,7 – 10,8 V; pil ile çalışan küçük robotlar.'],
      ['L293D', 'Aynı mantık, 600 mA / kanal, dahili diyotlu; küçük motorlar.'],
      ['BTS7960 (43 A)', 'Tek kanallı yüksek akımlı MOSFET köprü; büyük motorlar.'],
    ],
    sim: 'Simülatör her yarım köprüyü IN girişine göre çıkışı 12V ya da GND ucuna 1,6 Ω ile bağlayan bir anahtar olarak çözer; motor akım yolu iki anahtardan geçtiği için toplam ≈ 3,2 Ω kayıp oluşur. ENA/ENB boşta bırakılırsa (jumper takılı) köprü etkin kabul edilir, LOW iken çıkışlar yüksek empedansa geçer; EN ya da IN’e verilen PWM, doluluk oranında anahtarlamayla yansıtılır. Kart üstü regülatör 5V ucunda en çok 5 V (VS − 2 V ile sınırlı) verir; boşta akım ≈ 36 mA. Motor beslemesi 6 V’un altındayken uyarı verilir. Isınma ve ısıl kapanma, akım sınırı ve algılama (SENSE) uçları, koruma diyotları ve doyma geriliminin akıma göre doğrusal olmayan değişimi modellenmez.',
  },
};
