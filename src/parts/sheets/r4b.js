// Ayrıntılı teknik bilgi kartı içerikleri (r4b). Biçim: ./index.js başındaki açıklama.
export const MORE = {
  hc138: {
    overview: [
      '74HC138, üç bitlik ikili sayıyı sekiz ayrı çizgiden birine çeviren bir kod çözücüdür (decoder / demultiplexer). A, B ve C girişleri 0 – 7 arası bir adres oluşturur; bu adrese karşılık gelen Yn çıkışı LOW olur, diğer yedisi HIGH kalır. Çıkışların aktif düşük olması, bellek ve çevre birimlerindeki “çip seçme” (CS̅) girişlerinin de aktif düşük olmasından gelir: entegre doğrudan sekiz SPI cihazının CS̅ ucunu sürebilir.',
      'Üç etkinleştirme girişi vardır: G1 HIGH, G2A̅ ve G2B̅ LOW olmadıkça tüm çıkışlar HIGH’tır. Bu girişler sayesinde iki 74HC138 ile 4 → 16, dört tanesi ve bir ek kapı ile 5 → 32 kod çözücü kurulur; en üst adres biti birinin G1’ine, diğerinin G2A̅’sına verilir. Etkinleştirme girişi bir veri sinyaline bağlanırsa entegre 1’den 8’e veri dağıtıcı (demux) olur.',
      'HC ailesi 2 – 6 V ile çalışır, girişleri CMOS eşiklidir (VCC’nin %30 / %70’i), çıkışları ±25 mA’e kadar akım verebilir. TTL uyumlu eşik gereken 5 V sistemlerde 74HCT138, eski tasarımlarda 74LS138 bulunur; bacak dizilimi hepsinde aynıdır.',
    ],
    absmax: [
      ['Besleme gerilimi VCC', '−0,5 … +7 V'],
      ['Giriş / çıkış gerilimi', '−0,5 … VCC + 0,5 V'],
      ['Çıkış akımı (her çıkış)', '±25 mA'],
      ['VCC ya da GND akımı', '±50 mA'],
      ['Depolama sıcaklığı', '−65 … +150 °C'],
    ],
    elec: [
      ['Besleme gerilimi', 'önerilen', '2', '5', '6', 'V'],
      ['Giriş HIGH eşiği VIH', 'VCC = 4,5 V', '3,15', '—', '—', 'V'],
      ['Giriş LOW eşiği VIL', 'VCC = 4,5 V', '—', '—', '1,35', 'V'],
      ['Çıkış LOW VOL', 'VCC = 4,5 V, IOL = 4 mA', '—', '0,17', '0,26', 'V'],
      ['Çıkış HIGH VOH', 'VCC = 4,5 V, IOH = −4 mA', '3,98', '4,3', '—', 'V'],
      ['Yayılma gecikmesi A → Y', 'VCC = 4,5 V, CL = 50 pF', '—', '15', '35', 'ns'],
      ['Durgun akım ICC', 'VCC = 6 V, girişler raylarda', '—', '—', '8', 'µA'],
    ],
    package: [
      ['Kılıf', 'DIP-16 (PDIP), 0,3" satır aralığı'],
      ['Gövde', '≈ 19,3 × 6,35 × 3,3 mm'],
      ['Bacak aralığı', '2,54 mm'],
      ['Diğer kılıflar', 'SOIC-16, TSSOP-16'],
    ],
    formulas: [
      { name: 'Seçilen çıkış', expr: 'n = 4·C + 2·B + A  →  Yn = LOW', note: 'Yalnız G1 = H, G2A̅ = G2B̅ = L iken; aksi hâlde tüm çıkışlar HIGH.' },
      { name: 'Genişletme', expr: '2 × 74HC138 → 4 → 16 (D adres biti: birinde G1, diğerinde G2A̅)', note: 'Adres biti başına çözücü sayısı ikiye katlanır.' },
      { name: 'LED direnci (aktif düşük)', expr: 'R = (VCC − Vf − VOL) / I', note: 'LED anodu VCC’ye, katodu direnç üzerinden Yn’ye.' },
    ],
    example: {
      title: 'Arduino’nun 3 pininden 8 LED’den birini yakmak',
      given: ['VCC = 5 V', 'Kırmızı LED Vf ≈ 2,0 V, istenen akım 10 mA', 'Çıkış LOW gerilimi ≈ 0,2 V'],
      steps: [
        'Çıkışlar aktif düşük: LED anodu 5 V’a, katodu dirençle Y0…Y7’ye bağlanır.',
        'R = (5 − 2,0 − 0,2) / 0,010 = 280 Ω; E24’te bir üst yakın değer 270 Ω seçilirse I = 2,8 / 270 ≈ 10,4 mA.',
        'Aynı anda yalnız bir çıkış LOW olduğundan entegre akımı ≈ 10 mA’dir; 25 mA sınırının altında.',
      ],
      result: '270 Ω seri dirençle her LED ≈ 10,4 mA; 3 Arduino pini ile 8 LED sırayla seçilir',
    },
    code: {
      lang: 'cpp',
      title: '3 adres pini ile sırayla 8 çıkış seçmek',
      src: `const int A_PIN = 2, B_PIN = 3, C_PIN = 4;  // 74HC138 A, B, C
// G1 → 5 V, G2A ve G2B → GND (sürekli etkin)

void setup() {
  pinMode(A_PIN, OUTPUT);
  pinMode(B_PIN, OUTPUT);
  pinMode(C_PIN, OUTPUT);
}

void sec(int n) {               // n = 0..7 → Yn LOW olur
  digitalWrite(A_PIN, n & 1);
  digitalWrite(B_PIN, (n >> 1) & 1);
  digitalWrite(C_PIN, (n >> 2) & 1);
}

void loop() {
  for (int n = 0; n < 8; n++) { sec(n); delay(200); }
}`,
    },
    test: [
      'Entegreyi 5 V ile besle; G1’i VCC’ye, G2A̅ ve G2B̅’yi GND’ye bağla.',
      'A, B, C’yi sırayla GND/VCC’ye bağlayarak 8 durumu dene; her durumda multimetre ile yalnız seçilen Yn’nin ≈ 0 V, diğerlerinin ≈ 5 V olduğunu gör.',
      'G1’i GND’ye çek: tüm çıkışlar 5 V olmalı. Biri LOW kalıyorsa o çıkış katı hasarlıdır.',
    ],
    trouble: [
      ['Hiçbir çıkış LOW olmuyor', 'Etkinleştirme girişleri yanlış: G1 HIGH, G2A̅ ve G2B̅ LOW olmalı. Pin 4–5–6 sırasını kontrol et.'],
      ['Yanlış çıkış seçiliyor', 'A ile C ters bağlanmış olabilir (A en düşük bittir, pin 1). Pin 15 = Y0, pin 7 = Y7 olduğunu unutma.'],
      ['LED’ler ters çalışıyor (biri sönük, diğerleri yanık)', 'LED’ler GND’ye bağlanmış: çıkışlar aktif düşük olduğundan LED’leri VCC tarafına bağla.'],
      ['Çıkışlar rastgele değişiyor', 'Adres ya da etkinleştirme girişi boşta kalmış; her girişi bir seviyeye bağla, VCC–GND arasına 100 nF koy.'],
    ],
    equiv: [
      ['74HCT138', 'Aynı bacaklar, TTL giriş eşikleri (2 V / 0,8 V); 5 V sistemde 3,3 V mantıkla sürmek için.'],
      ['74HC238', 'Aynı işlev, çıkışlar aktif yüksek (seçilen çıkış HIGH).'],
      ['74HC139', 'Tek kılıfta iki adet 2 → 4 kod çözücü.'],
      ['CD4028', 'CMOS BCD → onlu kod çözücü (3 – 18 V), aktif yüksek çıkışlar.'],
    ],
    sim: 'Simülatör entegreyi davranışsal mantık bloğu olarak çözer: girişler VCC’nin %30 / %70 eşikleriyle okunur, seçilen çıkış ≈ 50 Ω üzerinden GND’ye, diğerleri ≈ 50 Ω üzerinden VCC’ye bağlanır. Etkinleştirme mantığı (G1, G2A̅, G2B̅) tam modellenir. Yayılma gecikmesi, geçiş sırasındaki kısa sıçramalar (glitch) ve sıcaklık etkisi modellenmez; hiçbir yere bağlanmamış giriş LOW okunur ve uyarı verilir, 6 V üstü besleme uyarılır.',
  },

  hc165: {
    overview: [
      '74HC165, sekiz paralel girişi tek bir seri çıkışa dönüştüren kaydırmalı yazmaçtır (PISO: parallel-in serial-out). 74HC595’in tersi gibi çalışır: 595 üç pinle sekiz çıkış verirken 165 üç pinle sekiz giriş okur. Buton, DIP anahtar, limit anahtarı ya da herhangi bir dijital sinyal girişi az pinli mikrodenetleyicilere bu yolla eklenir.',
      'Çalışma iki adımdır. SH/LD̅ (shift/load) LOW yapılınca A…H girişlerinin o anki değerleri saatten bağımsız olarak iç flip-floplara yüklenir. SH/LD̅ HIGH’a döndükten sonra her CLK yükselen kenarında bitler bir basamak QH yönüne kayar: önce H görünür, sonra G … A; boşalan ilk basamağa SER girişindeki bit girer. CLK ile CLK INH içeride VEYA’lanır, bu yüzden CLK INH HIGH iken saat etkisizdir ve iki uç yer değiştirebilir.',
      'Birden fazla 165, birinin QH çıkışı diğerinin SER girişine bağlanarak zincirlenir; aynı LOAD ve CLK hatlarıyla 16, 24, 32 … giriş okunur. QH̅ çıkışı QH’nin tümleyenidir. HC ailesi 2 – 6 V ile çalışır ve 3,3 V kartlarda doğrudan kullanılabilir.',
    ],
    absmax: [
      ['Besleme gerilimi VCC', '−0,5 … +7 V'],
      ['Giriş gerilimi', '−0,5 … VCC + 0,5 V'],
      ['Çıkış akımı', '±25 mA'],
      ['VCC ya da GND akımı', '±50 mA'],
    ],
    elec: [
      ['Besleme gerilimi', 'önerilen', '2', '5', '6', 'V'],
      ['Giriş HIGH eşiği VIH', 'VCC = 4,5 V', '3,15', '—', '—', 'V'],
      ['Giriş LOW eşiği VIL', 'VCC = 4,5 V', '—', '—', '1,35', 'V'],
      ['Giriş kaçak akımı', 'VCC = 6 V', '—', '±0,1', '±1', 'µA'],
      ['Saat frekansı', 'VCC = 4,5 V', '—', '—', '≈ 25', 'MHz'],
      ['SH/LD̅ darbe genişliği', 'VCC = 4,5 V', '≈ 20', '—', '—', 'ns'],
    ],
    package: [
      ['Kılıf', 'DIP-16, 0,3" satır aralığı'],
      ['Gövde', '≈ 19,3 × 6,35 × 3,3 mm'],
      ['Bacak aralığı', '2,54 mm'],
      ['Diğer kılıflar', 'SOIC-16, TSSOP-16'],
    ],
    formulas: [
      { name: 'Okunan bayt (MSBFIRST)', expr: 'b7 … b0 = H G F E D C B A', note: 'shiftIn(…, MSBFIRST) ilk okunan biti (H) en anlamlı bite yazar.' },
      { name: 'Zincir uzunluğu', expr: 'giriş sayısı = 8 · N  ·  okuma = N × shiftIn()', note: 'İlk okunan bayt, MCU’ya en yakın (QH’si MCU’ya bağlı) entegreye aittir.' },
      { name: 'Pull-down akımı', expr: 'I = VCC / Rpd  (anahtar kapalıyken)', note: 'Rpd tipik 10 kΩ; giriş kaçağı ±1 µA, hata = Ikaçak · Rpd.' },
    ],
    example: {
      title: '8 butonun pull-down dirençlerini seçmek',
      given: ['VCC = 5 V, butonlar girişi VCC’ye bağlar', 'Pull-down direnci 10 kΩ', 'Giriş kaçağı en çok ±1 µA'],
      steps: [
        'Kapalı butonda direnç akımı: I = 5 / 10 000 = 0,5 mA; sekizi birden basılıysa toplam 4 mA, güç 5 V · 4 mA = 20 mW.',
        'Açık butonda girişteki en kötü gerilim: 1 µA · 10 kΩ = 10 mV — LOW eşiği (1,35 V) yanında ihmal edilebilir.',
        'Daha düşük tüketim için 100 kΩ seçilebilir (açık durumda 0,1 V), ama uzun kablolarda gürültüye karşı 10 kΩ daha güvenlidir.',
      ],
      result: '10 kΩ pull-down: buton başına 0,5 mA, açık durumda ≈ 10 mV, güvenli LOW seviyesi',
    },
    code: {
      lang: 'cpp',
      title: 'shiftIn() ile 8 anahtarı okumak',
      src: `const int LOAD = 8;    // SH/LD (pin 1)
const int CLKEN = 9;   // CLK INH (pin 15)
const int DATA = 11;   // QH (pin 9)
const int CLK = 12;    // CLK (pin 2)

void setup() {
  Serial.begin(9600);
  pinMode(LOAD, OUTPUT); pinMode(CLKEN, OUTPUT); pinMode(CLK, OUTPUT);
  pinMode(DATA, INPUT);
  digitalWrite(LOAD, HIGH); digitalWrite(CLKEN, HIGH);
}

void loop() {
  digitalWrite(LOAD, LOW);  delayMicroseconds(5);   // A..H yazmaca yüklenir
  digitalWrite(LOAD, HIGH); delayMicroseconds(5);
  digitalWrite(CLK, HIGH);                          // saat HIGH'ta beklesin: ilk bit (H) kaybolmaz
  digitalWrite(CLKEN, LOW);
  byte v = shiftIn(DATA, CLK, MSBFIRST);            // H ilk, A son
  digitalWrite(CLKEN, HIGH);
  Serial.println(v, BIN);
  delay(100);
}`,
    },
    test: [
      'VCC 5 V, GND, CLK INH → GND, CLK → GND, SER → GND bağla; SH/LD̅’yi GND’ye tut (sürekli yükleme).',
      'H girişini VCC’ye, GND’ye bağlayarak QH’yi ölç: QH = H, QH̅ = H’nin tersi olmalı.',
      'SH/LD̅’yi VCC’ye al, CLK’ye tek tek temiz darbe ver (buton yerine 74HC14 ile ya da Arduino’dan): QH sırasıyla G, F, … A değerlerini göstermeli.',
    ],
    trouble: [
      ['Okunan bayt bir bit kaymış, H biti hiç görünmüyor', 'shiftIn() saati önce HIGH yapıp sonra okur: okuma öncesi CLK HIGH’ta değilse ilk yükselen kenar H’yi kaydırır. CLK’yi HIGH yapıp sonra CLK INH’yi LOW’a çek.'],
      ['Değerler rastgele değişiyor', 'Anahtar girişleri boşta kalıyor: her girişe 10 kΩ pull-down (ya da pull-up) koy; kullanılmayan girişleri ve SER’i bir seviyeye bağla.'],
      ['Her okumada aynı (eski) değer geliyor', 'SH/LD̅ hiç LOW yapılmıyor ya da LOAD pini yanlış: her okumadan önce kısa bir LOW darbesi ver.'],
      ['İkinci entegrenin bitleri hep 0', 'Zincirde ilk entegrenin SER’i ikincinin QH’sine bağlanmalı (tersi değil); ikinci bayt için shiftIn() iki kez çağrılır.'],
      ['Ters (aktif düşük) okuma', 'Butonlar pull-up ile GND’ye çekiliyorsa basılı = 0 okunur; yazılımda ~v ile ters çevir.'],
    ],
    equiv: [
      ['CD4021', 'CMOS 8 bit paralel giriş yazmacı (3 – 18 V), farklı bacak dizilimi; eski NES kumandalarında bulunur.'],
      ['74HC597', 'Giriş mandallı 165: girişler önce mandala alınır, okuma sırasında değişmez.'],
      ['MCP23017 / PCF8574', 'I²C port genişletici: 2 pinle 16 / 8 giriş-çıkış, kesme çıkışlı; daha esnek ama daha yavaş.'],
    ],
    sim: 'Simülatör 8 bitlik kaydırma yazmacını davranışsal olarak çözer: SH/LD̅ LOW iken A…H %30 / %70 VCC eşikleriyle yüklenir, CLK ile CLK INH VEYA’lanarak oluşan iç saatin yükselen kenarında bitler QH’ye kayar ve SER içeri alınır. Arduino’nun pin yazdığı anda kenar hemen işlenir ve QH ağının gerilimi aynı satırda güncellenir; bu yüzden shiftIn() gerçek kartla aynı bit sırasını okur. QH ve QH̅ çıkışları ≈ 50 Ω iç dirençlidir. Kurulum/tutma süreleri, en yüksek saat frekansı ve yayılma gecikmesi modellenmez; bağlanmamış giriş LOW okunur ve uyarı verilir.',
  },

  hc4051: {
    overview: [
      '74HC4051 sekiz kanallı analog çoklayıcıdır (multiplexer): S0, S1, S2 seçim girişlerinin gösterdiği Yn ucunu ortak Z ucuna bağlar. Bağlantı bir CMOS iletim kapısıyla (paralel N ve P kanallı MOSFET) yapıldığı için sinyal her iki yönde ve analog olarak geçer; aynı entegre hem 8 → 1 seçici hem 1 → 8 dağıtıcıdır. En yaygın kullanımı, tek bir ADC girişiyle sekiz sensörü sırayla okumaktır.',
      'Açık kanal, sinyal yoluna seri bir direnç (Ron) ekler; 4,5 V beslemede ≈ 100 Ω, ±4,5 V’ta ≈ 70 Ω’dur ve sinyal gerilimiyle biraz değişir. Kapalı kanallar pikoamper düzeyinde kaçak akıtır. E̅ (enable) HIGH yapılınca tüm kanallar açılır; birden çok 4051 bu uçla aynı ADC hattını paylaşabilir.',
      'Entegrenin üç besleme ucu vardır: VCC ve GND mantık seviyelerini, VEE ise analog sinyalin alt sınırını belirler. Tek beslemede VEE GND’ye bağlanır ve sinyal 0 – VCC aralığında kalır; VEE’ye −5 V verilirse ±5 V’luk AC sinyaller (ör. ses) anahtarlanabilir, seçim girişleri yine 0 – 5 V mantıkla sürülür. VCC − VEE en fazla 10 V olabilir.',
    ],
    absmax: [
      ['VCC (GND’ye göre)', '−0,5 … +7 V'],
      ['VEE (GND’ye göre)', '+0,5 … −7 V; VCC − VEE ≤ 10 V (önerilen)'],
      ['Anahtar gerilimi', 'VEE − 0,5 … VCC + 0,5 V'],
      ['Anahtar akımı', '±25 mA'],
      ['Depolama sıcaklığı', '−65 … +150 °C'],
    ],
    elec: [
      ['Açık direnç Ron', 'VCC = 4,5 V, VEE = 0 V', '—', '≈ 100', '≈ 180', 'Ω'],
      ['Açık direnç Ron', 'VCC = 4,5 V, VEE = −4,5 V', '—', '≈ 70', '≈ 130', 'Ω'],
      ['Kanallar arası Ron farkı', 'VCC = 4,5 V', '—', '≈ 5', '—', 'Ω'],
      ['Kapalı kanal kaçağı', 'VCC = 6 V', '—', '—', '±0,1', 'µA'],
      ['Seçim → çıkış gecikmesi', 'VCC = 4,5 V', '—', '≈ 25', '—', 'ns'],
      ['−3 dB bant genişliği', 'RL = 50 Ω', '—', '≈ 80', '—', 'MHz'],
    ],
    package: [
      ['Kılıf', 'DIP-16, 0,3" satır aralığı'],
      ['Gövde', '≈ 19,3 × 6,35 × 3,3 mm'],
      ['Bacak aralığı', '2,54 mm'],
      ['Diğer kılıflar', 'SOIC-16, TSSOP-16'],
    ],
    formulas: [
      { name: 'Seçilen kanal', expr: 'n = 4·S2 + 2·S1 + S0  (E̅ = LOW)', note: 'E̅ = HIGH iken hiçbir kanal bağlı değildir.' },
      { name: 'Ron yükleme hatası', expr: 'Vçıkış = Vkaynak · RL / (RL + Ron + Rkaynak)', note: 'ADC gibi yüksek empedanslı yüklerde Ron etkisi ihmal edilir.' },
      { name: 'Yerleşme süresi', expr: 't ≈ 5 · (Ron + Rkaynak) · CADC', note: 'Kanal değiştirdikten sonra analogRead öncesi kısa bir bekleme.' },
    ],
    example: {
      title: 'Ron’un düşük ve yüksek empedanslı yükteki etkisi',
      given: ['Kaynak: 2,0 V (iç direnç ihmal)', 'Ron ≈ 100 Ω (VCC = 5 V, VEE = 0 V)', 'Yük: 1 kΩ ya da 100 kΩ'],
      steps: [
        '1 kΩ yükte: Vz = 2,0 · 1000 / (1000 + 100) ≈ 1,818 V; kayıp ≈ %9,1.',
        '100 kΩ yükte: Vz = 2,0 · 100 000 / 100 100 ≈ 1,998 V; kayıp ≈ %0,1.',
        'Arduino ADC girişi (~100 MΩ eşdeğer, örnekleme kondansatörü 14 pF) Ron’u fark etmez; düşük empedanslı yükleri ise op-amp tamponuyla sür.',
      ],
      result: '1 kΩ yükte ≈ 1,818 V (−%9), 100 kΩ yükte ≈ 1,998 V — ADC okumasında Ron ihmal edilebilir',
    },
    code: {
      lang: 'cpp',
      title: 'Tek analog pinle 8 potansiyometre okumak',
      src: `const int S0 = 2, S1 = 3, S2 = 4;   // seçim pinleri
const int Z = A0;                    // 74HC4051 Z → A0 (E → GND, VEE → GND)

void setup() {
  Serial.begin(9600);
  pinMode(S0, OUTPUT); pinMode(S1, OUTPUT); pinMode(S2, OUTPUT);
}

void loop() {
  for (int k = 0; k < 8; k++) {
    digitalWrite(S0, k & 1);
    digitalWrite(S1, (k >> 1) & 1);
    digitalWrite(S2, (k >> 2) & 1);
    delayMicroseconds(10);            // kanal yerleşsin
    Serial.print(analogRead(Z));
    Serial.print(" ");
  }
  Serial.println();
  delay(200);
}`,
    },
    test: [
      'VCC 5 V, GND ve VEE → GND, E̅ → GND bağla. S0–S2’yi GND’ye bağlayıp Y0 ile Z arasını ohmmetreyle değil, akım geçirerek ölç (enerjili devrede ohmmetre yanlış okur).',
      'Y0’a 1 kΩ üzerinden 5 V ver, Z’den GND’ye 1 kΩ bağla: Z’de ≈ 2,4 V görmelisin (Ron ≈ 100 Ω).',
      'S0’ı VCC’ye al: Y0 bağlantısı kopmalı, Z ≈ 0 V olmalı. E̅’yi VCC’ye çekince hiçbir kanal geçirmemeli.',
    ],
    trouble: [
      ['Okumalar komşu kanaldan etkileniyor', 'Kanal değiştikten hemen sonra okunuyor: birkaç µs bekle; yüksek empedanslı kaynaklarda Z’ye küçük bir kondansatör ya da tampon koy.'],
      ['Negatif sinyal kırpılıyor', 'VEE GND’ye bağlı: ±sinyal için VEE’ye −5 V ver (VCC − VEE ≤ 10 V) ya da sinyali VCC/2’ye kaydır.'],
      ['Hiçbir kanal geçirmiyor', 'E̅ boşta ya da HIGH; GND’ye bağla. VCC ve GND bacaklarını (16 ve 8) kontrol et.'],
      ['Okunan değer beklenenden düşük', 'Yük empedansı düşük: Ron ile gerilim bölücü oluşuyor. Yükü büyüt ya da tampon kullan.'],
    ],
    equiv: [
      ['CD4051B', 'Aynı bacak dizilimi, 3 – 20 V besleme, Ron ≈ 125 – 470 Ω; daha yüksek gerilimli analog sinyaller için.'],
      ['74HC4052 / 4053', 'İkili 4 kanallı / üçlü 2 kanallı versiyonlar (stereo seçici, ayrı anahtarlar).'],
      ['CD74HC4067', '16 kanallı çoklayıcı (4 seçim pini), yaygın kart modülü.'],
      ['ADG708', 'Düşük Ron (≈ 3 Ω) hassas çoklayıcı, ölçüm sistemleri için.'],
    ],
    sim: 'Simülatör seçilen kanalı Z’ye gerçek bir iletkenlikle bağlar: Ron, VCC − VEE’ye göre tipik değerlerden hesaplanır (4,5 V ≈ 100 Ω, 6 V ≈ 90 Ω, 9 V ≈ 70 Ω; 4,5 V altında hızla artar), sinyal iki yönde geçer. Seçim ve E̅ girişleri GND – VCC mantık eşikleriyle okunur; kapalı kanallar tamamen açıktır (kaçak yok). Sinyal VEE … VCC dışına çıkarsa, kanal akımı 25 mA’i aşarsa ya da VCC − VEE 10 V’u geçerse uyarı verilir. Ron’un sinyal gerilimiyle değişimi, kanal kapasitesi, yük enjeksiyonu ve anahtarlama gecikmesi modellenmez.',
  },

  cd4066: {
    overview: [
      'CD4066, tek kılıfta dört bağımsız çift yönlü analog anahtar içerir. Her anahtarın iki sinyal ucu ve bir kontrol girişi vardır: kontrol HIGH iken iki uç birbirine düşük bir dirençle bağlanır, LOW iken bağlantı kopar. İçeride her anahtar bir CMOS iletim kapısıdır; sinyal iki yönde geçer, AC ya da DC olabilir — röle gibi düşünülebilir, ama mekanik parça yoktur, sessizdir ve mikrosaniyede anahtarlar.',
      'Açık direnç besleme gerilimine güçlü biçimde bağlıdır: 5 V’ta ≈ 470 Ω, 10 V’ta ≈ 180 Ω, 15 V’ta ≈ 125 Ω (tipik). Bu yüzden ses ve hassas analog işlerde 9 – 15 V besleme tercih edilir. Kapalı anahtarın kaçağı nanoamperin altındadır. Anahtar ucu gerilimleri VSS ile VDD arasında kalmalıdır; simetrik sinyal için VSS negatif beslemeye bağlanır.',
      'Klasik kullanımlar: ses kaynağı seçici, programlanabilir kazanç (geri besleme direncini anahtarlamak), örnekle-tut devresi ve başka bir cihazın düğmesine paralel bağlanıp onu mikrodenetleyiciyle “basmak”. Anahtarlar düşük akım içindir (≈ 10 mA); motor ya da lamba gibi yükleri anahtarlamaz.',
    ],
    absmax: [
      ['Besleme VDD − VSS', '−0,5 … +20 V'],
      ['Giriş ve anahtar gerilimi', 'VSS − 0,5 … VDD + 0,5 V'],
      ['Giriş akımı (her uç)', '±10 mA'],
      ['Güç kaybı (DIP)', '500 mW'],
      ['Depolama sıcaklığı', '−65 … +150 °C'],
    ],
    elec: [
      ['Açık direnç Ron', 'VDD = 5 V', '—', '≈ 470', '≈ 1050', 'Ω'],
      ['Açık direnç Ron', 'VDD = 10 V', '—', '≈ 180', '≈ 400', 'Ω'],
      ['Açık direnç Ron', 'VDD = 15 V', '—', '≈ 125', '≈ 240', 'Ω'],
      ['Kapalı kaçak akımı', 'VDD = 18 V', '—', '±0,01', '±0,1', 'µA'],
      ['Kontrol eşikleri', 'VDD = 5 V', '1,5 (L)', '—', '3,5 (H)', 'V'],
      ['Kontrol → açılma gecikmesi', 'VDD = 10 V', '—', '≈ 20', '≈ 40', 'ns'],
    ],
    package: [
      ['Kılıf', 'DIP-14, 0,3" satır aralığı'],
      ['Gövde', '≈ 19,3 × 6,35 × 3,3 mm'],
      ['Bacak aralığı', '2,54 mm'],
      ['Diğer kılıflar', 'SOIC-14, TSSOP-14'],
    ],
    formulas: [
      { name: 'Ron ile bölücü', expr: 'Vçıkış = Vgiriş · RL / (RL + Ron)', note: 'Yük direnci Ron’un en az 100 katı seçilirse hata %1’in altında kalır.' },
      { name: 'Zayıflama (dB)', expr: 'A = 20 · log10(RL / (RL + Ron))', note: 'Ses yolunda anahtarın kaybı.' },
      { name: 'Anahtar ısısı', expr: 'P = I² · Ron', note: '10 mA ve 470 Ω’da 47 mW.' },
    ],
    example: {
      title: '9 V beslemede ses sinyalini 10 kΩ girişe anahtarlamak',
      given: ['VDD = 9 V, VSS = 0 V, sinyal 4,5 V orta noktalı', 'Ron ≈ 238 Ω (5 V ile 10 V değerleri arasında ara değer)', 'Yük: 10 kΩ yükselteç girişi'],
      steps: [
        'Gerilim oranı: 10 000 / (10 000 + 238) ≈ 0,977.',
        'Zayıflama: 20 · log10(0,977) ≈ −0,20 dB — kulakla fark edilmez.',
        'Sinyalin tepe değerleri 0 … 9 V aralığında kalmalı; 4,5 V kayma ile ±4 V’a kadar AC sinyal geçer.',
      ],
      result: 'Ron ≈ 238 Ω, 10 kΩ yükte ≈ −0,2 dB kayıp',
    },
    code: {
      lang: 'cpp',
      title: 'Başka bir cihazın tuşunu “elektronik buton” ile basmak',
      src: `// CD4066 anahtar A: A1 ve A2 uçları cihazdaki tuşun iki ucuna paralel
// CTRL A → Arduino pin 7; CD4066 VDD/VSS cihazla ortak toprak
const int BAS = 7;

void setup() {
  pinMode(BAS, OUTPUT);
  digitalWrite(BAS, LOW);   // anahtar açık
}

void loop() {
  digitalWrite(BAS, HIGH);  // tuş basılı
  delay(150);
  digitalWrite(BAS, LOW);   // bırak
  delay(5000);
}`,
    },
    test: [
      'VDD’yi 5 V’a, VSS’yi GND’ye bağla; kullanılmayan tüm CTRL uçlarını VSS’ye çek.',
      'A1’e 5 V, A2’den GND’ye 1 kΩ bağla. CTRL A = HIGH iken A2’de ≈ 3,4 V (Ron ≈ 470 Ω) ölçülmeli; LOW iken ≈ 0 V.',
      'VDD’yi 12 V’a çıkarıp aynı ölçümü tekrarla: Ron küçüldüğü için A2 gerilimi bağıl olarak artmalı.',
    ],
    trouble: [
      ['Sinyal bozuluyor, tepeleri kırpılıyor', 'Sinyal VSS … VDD dışına çıkıyor. AC sinyali VDD/2’ye kaydır ya da VSS’ye negatif besleme ver.'],
      ['Anahtar kapalıyken bile sinyal sızıyor', 'Yüksek frekansta kanal kapasitesi (≈ 5 pF) geçirir; yük empedansını düşür ya da seri iki anahtar kullan.'],
      ['Ses kısık, kazanç düşük', '5 V’ta Ron yüksek (≈ 470 Ω): beslemeyi 9 – 15 V’a çıkar ya da yük empedansını büyüt.'],
      ['Elektronik buton çalışmıyor', 'Cihaz ile CD4066 arasında ortak toprak yok ya da tuş uçları VDD aralığının dışında; gerilimleri ölç.'],
    ],
    equiv: [
      ['CD4016', 'Önceki nesil, daha yüksek ve gerilime bağlı Ron; yeni tasarımda 4066 tercih edilir.'],
      ['74HC4066', 'Aynı bacaklar, 2 – 6 V, Ron ≈ 50 – 100 Ω; 5 V mantık sistemlerinde daha düşük direnç.'],
      ['DG403 / ADG41x', 'Hassas analog anahtarlar, Ron < 50 Ω, ±15 V.'],
      ['PC817 optokuplör', 'Galvanik yalıtım gerekiyorsa (farklı toprak) elektronik buton için.'],
    ],
    sim: 'Simülatör her anahtarı kontrol girişi %70 VDD üstündeyken iki uç arasında doğrusal bir direnç olarak çözer; Ron besleme gerilimine göre TI tipik değerlerinden ara değerle bulunur (5 V ≈ 470 Ω, 10 V ≈ 180 Ω, 15 V ≈ 125 Ω). Kapalı anahtar tamamen açık devredir. Uçlardaki gerilim VSS … VDD dışına çıkarsa, anahtar akımı 10 mA’i, besleme 18 V’u aşarsa ya da kontrol girişi bağlı değilse uyarı verilir. Ron’un sinyal seviyesiyle değişimi, kanal kapasitesi, yük enjeksiyonu ve anahtarlar arası karışma modellenmez.',
  },

  cd4511: {
    overview: [
      'CD4511, dört bitlik BCD (ikili kodlu onluk) sayıyı ortak katotlu bir 7 segment göstergenin a … g segmentlerine çeviren kod çözücü, mandal ve sürücüdür. Tek entegrede üç iş birleşir: giriş mandalı sayıyı tutar, kod çözücü hangi segmentlerin yanacağını belirler, çıkış katı segmentlere doğrudan akım verir. Sayıcılarla (CD4510, CD4518) ya da bir mikrodenetleyicinin dört pininden tek hane göstermek için kullanılır.',
      'Çıkışlar NPN emetör izleyicidir: VDD’den segmente akım kaynaklar (segment başına ≈ 25 mA’e kadar), bu yüzden yalnız ortak katotlu göstergeyle çalışır ve her segmente seri direnç gerekir. Çıkış HIGH gerilimi VDD’nin yaklaşık 0,6 – 1,5 V altındadır ve yük akımı arttıkça düşer. 6 ve 9 rakamları “kuyruksuz” gösterilir (6’da a, 9’da d segmenti yanmaz); 10 – 15 kodları boş ekran verir.',
      'Üç kontrol girişi vardır: LT̅ (lamba testi) LOW olunca bütün segmentler yanar; BL̅ (karartma) LOW olunca hepsi söner — PWM ile parlaklık ayarı ya da baştaki sıfırları gizlemek için kullanılır; LE (mandal etkin) HIGH olunca girişteki değişiklikler yok sayılır ve son sayı ekranda kalır. Böylece birden çok 4511 aynı dört veri hattını paylaşıp ayrı LE uçlarıyla güncellenebilir.',
    ],
    absmax: [
      ['Besleme VDD − VSS', '−0,5 … +20 V'],
      ['Giriş gerilimi', 'VSS − 0,5 … VDD + 0,5 V'],
      ['Çıkış akımı (segment başına)', '25 mA (kaynak)'],
      ['Güç kaybı (DIP)', '500 mW'],
    ],
    elec: [
      ['Besleme gerilimi', 'önerilen', '3', '—', '18', 'V'],
      ['Çıkış HIGH gerilimi', 'VDD = 5 V, IOH = 0', '4,1', '≈ 4,4', '—', 'V'],
      ['Çıkış HIGH gerilimi', 'VDD = 5 V, IOH = 10 mA', '—', '≈ 3,9', '—', 'V'],
      ['Giriş eşikleri', 'VDD = 5 V', '1,5 (L)', '—', '3,5 (H)', 'V'],
      ['Yayılma gecikmesi (veri → çıkış)', 'VDD = 10 V', '—', '≈ 250', '—', 'ns'],
      ['Durgun akım', 'VDD = 15 V, çıkışlar yüksüz', '—', '—', '≈ 20', 'µA'],
    ],
    package: [
      ['Kılıf', 'DIP-16, 0,3" satır aralığı'],
      ['Gövde', '≈ 19,3 × 6,35 × 3,3 mm'],
      ['Bacak aralığı', '2,54 mm'],
      ['Diğer kılıflar', 'SOIC-16'],
    ],
    formulas: [
      { name: 'BCD değeri', expr: 'n = 8·D + 4·C + 2·B + A', note: '0 – 9 gösterilir, 10 – 15 boş.' },
      { name: 'Segment direnci', expr: 'R ≈ (VDD − 0,6 V − Vf) / I − 50 Ω', note: 'Emetör izleyici düşümü ve iç direnç yaklaşık değerdir; ölçerek ince ayar yap.' },
      { name: 'Toplam akım', expr: 'Itoplam = I · yanan segment sayısı (8 → 7 segment)', note: 'Besleme ve entegre ısısı için en kötü durum 8 rakamıdır.' },
    ],
    example: {
      title: '5 V’ta kırmızı göstergenin segment direnci',
      given: ['VDD = 5 V, kırmızı segment Vf ≈ 2,0 V', 'Hedef segment akımı 10 mA', 'Çıkış: ≈ VDD − 0,6 V, iç direnç ≈ 50 Ω'],
      steps: [
        'R = (5 − 0,6 − 2,0) / 0,010 − 50 = 190 Ω; güvenli tarafta kalmak için 220 Ω seçilir.',
        'Gerçek akım: I = 2,4 / (220 + 50) ≈ 8,9 mA.',
        '8 rakamında 7 segment yanar: toplam ≈ 62 mA, entegre ısısı ≈ 7 · 8,9 mA · (0,6 V + 8,9 mA · 50 Ω) ≈ 65 mW.',
      ],
      result: '220 Ω ile segment başına ≈ 8,9 mA; 8 rakamında toplam ≈ 62 mA',
    },
    code: {
      lang: 'cpp',
      title: 'Dört pinle 0 – 9 saymak',
      src: `const int BCD[4] = {2, 3, 4, 5};   // A, B, C, D
// LT ve BL → 5 V, LE → GND; segmentler 220 Ω ile ortak katotlu göstergeye

void setup() {
  for (int i = 0; i < 4; i++) pinMode(BCD[i], OUTPUT);
}

void goster(int n) {
  for (int i = 0; i < 4; i++) digitalWrite(BCD[i], (n >> i) & 1);
}

void loop() {
  for (int n = 0; n < 10; n++) { goster(n); delay(500); }
}`,
    },
    test: [
      'VDD 5 V, VSS GND; LT̅ ve BL̅’yi VDD’ye, LE’yi VSS’ye bağla. Göstergeyi segment başına 220 Ω ile bağla.',
      'LT̅’yi kısa süre GND’ye çek: tüm segmentler yanmalı (8). Yanmayan segment gösterge ya da kablo hatasıdır.',
      'A…D’yi 0101 (5) yap: a, c, d, f, g yanmalı. Ardından LE’yi VDD’ye alıp girişleri değiştir: ekran 5’te kalmalı.',
    ],
    trouble: [
      ['Hiçbir segment yanmıyor', 'BL̅ LOW ya da boşta; VDD’ye bağla. Gösterge ortak anotlu olabilir — 4511 yalnız ortak katotla çalışır.'],
      ['Ekranda hep 8 var', 'LT̅ boşta ya da GND’de: VDD’ye bağla.'],
      ['Sayı değişmiyor', 'LE HIGH kalmış; çalışırken VSS’ye bağla.'],
      ['6 ve 9 farklı görünüyor', 'Normal: CD4511 bu rakamları kuyruksuz gösterir. Kuyruklu gösterim için 74HC4511’in bazı sürümleri ya da yazılımla segment sürme gerekir.'],
      ['Entegre ısınıyor', 'Seri direnç yok ya da çok küçük; segment başına 25 mA’i aşma.'],
    ],
    equiv: [
      ['74HC4511', 'Aynı bacaklar, 2 – 6 V; 5 V mantıkla daha hızlı.'],
      ['74LS47', 'TTL, açık kollektör çıkışlı, ortak anotlu göstergeler için (aktif düşük).'],
      ['CD4543', 'LCD ve LED’i sürebilen BCD → 7 segment sürücü (faz girişi).'],
      ['MAX7219', 'SPI ile 8 haneye kadar çoğullanmış sürücü; tek direnç ile akım ayarı.'],
    ],
    sim: 'Simülatör girişleri %30 / %70 VDD eşikleriyle okur, LE LOW iken değeri mandala alır ve CD4511 doğruluk tablosunu uygular (6 ve 9 kuyruksuz, 10 – 15 boş, LT̅ öncelikli, sonra BL̅). Yanan segment çıkışı “VDD − 0,6 V arkasında 50 Ω” olarak, sönük çıkış ≈ 600 Ω ile VSS’ye çekilmiş olarak çözülür; segment akımı gerçek LED modeliyle hesaplanır. Bir segmentten 25 mA’den fazla çekilirse ya da giriş bağlı değilse uyarı verilir. Yayılma gecikmesi, sıcaklıkla değişen VOH ve gösterge çoğullama zamanlaması modellenmez; bağlanmamış LT̅ girişi LOW okunur (tüm segmentler yanar).',
  },

  cd4040: {
    overview: [
      'CD4040, on iki T flip-flopun zincirlenmesiyle kurulmuş asenkron (dalgalı) ikili sayıcıdır. CLK girişindeki her düşen kenar sayıyı bir artırır; Q1 çıkışı giriş frekansının yarısında, Q2 dörtte birinde … Q12 ise 4096’da birinde kare dalga verir. Bu yüzden bir “frekans bölücü” olarak da düşünülür: tek entegre 2’den 4096’ya kadar 2’nin kuvvetleri oranında bölme yapar.',
      'RESET girişi HIGH olunca tüm çıkışlar asenkron olarak sıfırlanır ve sayma durur; çalışırken VSS’ye bağlı tutulur. Saat girişi Schmitt tetiklidir, yavaş kenarlar da temiz sayılır. Çıkışlar arası geçişler dalgalı olduğundan (her basamak bir öncekini bekler) çıkışlar kısa süre ara değerler gösterebilir; bu yüzden hızlı senkron kod çözme yerine bölme ve zamanlama işlerinde kullanılır.',
      'Tipik uygulamalar: 32 768 Hz saat kristalinden 8 Hz elde etmek, 555 osilatörünün 1 Hz çıkışını bölerek dakikalar ya da saatler süren zamanlayıcı kurmak, EPROM adres sayıcı ve LED ile ikili sayma gösterimi. Ailenin diğer üyeleri CD4020 (14 kademe) ve CD4060 (dahili osilatörlü 14 kademe) aynı mantıkla çalışır.',
    ],
    absmax: [
      ['Besleme VDD − VSS', '−0,5 … +20 V'],
      ['Giriş gerilimi', 'VSS − 0,5 … VDD + 0,5 V'],
      ['Giriş akımı', '±10 mA'],
      ['Güç kaybı (DIP)', '500 mW'],
    ],
    elec: [
      ['Besleme gerilimi', 'önerilen', '3', '—', '18', 'V'],
      ['En yüksek saat frekansı', 'VDD = 5 V', '≈ 3,5', '≈ 8', '—', 'MHz'],
      ['En yüksek saat frekansı', 'VDD = 10 V', '≈ 8', '≈ 20', '—', 'MHz'],
      ['Çıkış kaynak akımı', 'VDD = 5 V, VOH = 4,6 V', '≈ 0,5', '≈ 1', '—', 'mA'],
      ['Çıkış yutma akımı', 'VDD = 5 V, VOL = 0,4 V', '≈ 0,5', '≈ 1', '—', 'mA'],
      ['RESET darbe genişliği', 'VDD = 5 V', '≈ 250', '—', '—', 'ns'],
    ],
    package: [
      ['Kılıf', 'DIP-16, 0,3" satır aralığı'],
      ['Gövde', '≈ 19,3 × 6,35 × 3,3 mm'],
      ['Bacak aralığı', '2,54 mm'],
      ['Diğer kılıflar', 'SOIC-16, TSSOP-16'],
    ],
    formulas: [
      { name: 'Çıkış frekansı', expr: 'fQn = fCLK / 2ⁿ', note: 'Q1 = /2, Q12 = /4096.' },
      { name: 'İlk yükselme süresi', expr: 'tQn = 2ⁿ⁻¹ / fCLK', note: 'RESET sonrası Qn’nin ilk kez HIGH olduğu an.' },
      { name: 'Sayı', expr: 'N = Σ Qk · 2^(k−1)', note: 'Q1 en düşük anlamlı bittir.' },
    ],
    example: {
      title: '555 + CD4040 ile yarım saatlik zamanlayıcı',
      given: ['555 astable: 1 Hz (periyot 1 s)', 'Çıkış Q12 (÷4096)', 'Sayma RESET ile başlatılır'],
      steps: [
        'Q12, 2¹¹ = 2048 düşen kenardan sonra HIGH olur: 2048 s / 60 ≈ 34,1 dakika.',
        'Q12 periyodu 4096 s ≈ 68,3 dakika; yani çıkış ≈ 34 dakika LOW, ≈ 34 dakika HIGH kalır.',
        'Q12 bir transistörle röle sürer; aynı çıkış bir diyotla 555’in RESET’ine bağlanırsa süre dolunca osilatör durur.',
      ],
      result: 'RESET’ten ≈ 34,1 dakika sonra Q12 HIGH olur',
    },
    test: [
      'VDD 5 V, VSS GND, RESET → GND bağla; Q1’e 1 kΩ + LED takın.',
      'CLK’ye temiz kenarlı yavaş darbeler ver (555 ya da Arduino): LED her iki darbede bir yanıp sönmeli (düşen kenarda değişir).',
      'RESET’i kısa süre VDD’ye çek: tüm çıkışlar 0 olmalı; RESET HIGH kaldıkça sayma durmalı.',
    ],
    trouble: [
      ['Sayıcı fazladan sayıyor', 'Saat kaynağı mekanik buton: sıçrama (bounce) birden çok kenar üretir. RC + 74HC14 ya da yazılımla temizle.'],
      ['Hiç saymıyor', 'RESET boşta ya da HIGH; VSS’ye bağla. Saatin VDD’nin %70’ine çıktığını ölç.'],
      ['Çıkış LED’i sönük', 'CMOS çıkışlar ≈ 1 mA verir: LED için transistör ya da 74HC tampon kullan.'],
      ['Yükselen kenarda sayması bekleniyordu', 'CD4040 düşen kenarda sayar; yükselen kenar gerekiyorsa saati bir eviriciden geçir.'],
    ],
    equiv: [
      ['74HC4040', 'Aynı bacaklar, 2 – 6 V, daha hızlı (≈ 90 MHz), çıkışlar ±4 mA.'],
      ['CD4020', '14 kademe (Q1, Q4 … Q14; Q2–Q3 dışarıda değil), 16 bacak.'],
      ['CD4060', '14 kademe + dahili osilatör (RC ya da kristal); saat kaynağı gerekmez.'],
    ],
    sim: 'Simülatör 12 bitlik sayıcıyı davranışsal çözer: CLK %30 / %70 VDD eşikleriyle okunur ve her düşen kenarda (Arduino pin yazdığında anında da) sayı bir artar; RESET HIGH iken sayı sıfırda tutulur. Çıkışlar VDD’ye bağlı bir iç dirençle (≈ 4000 / VDD Ω: 5 V’ta 800 Ω, 10 V’ta 400 Ω) sürülür. Dalgalı sayıcının kademe gecikmeleri ve ara değerleri, en yüksek saat frekansı ve Schmitt histerezisi modellenmez; RESET ya da CLK bağlı değilse uyarı verilir.',
  },

  uln2003: {
    overview: [
      'ULN2003A, yedi adet Darlington transistör çiftini tek kılıfta toplayan bir sürücü dizisidir. Her kanalın girişinde 2,7 kΩ seri direnç bulunduğundan 5 V TTL/CMOS çıkışlarına (Arduino pinine) doğrudan bağlanır; giriş HIGH olunca kanalın çıkışı yükü GND’ye çeker. Çıkışlar açık kollektördür: akım yalnızca yükten entegreye doğru akar, yük besleme ile çıkış arasına bağlanır.',
      'Darlington yapısı yüksek akım kazancı sağlar (≥ 1000), ama doyum gerilimi tek transistörden büyüktür: 100 mA’de ≈ 0,9 V, 350 mA’de ≈ 1,2 V. Bu gerilim × akım entegrede ısıya dönüşür; kanal başına 500 mA tepe akıma izin verilse de DIP kılıfta toplam güç ≈ 1 W ile sınırlıdır, aynı anda çok kanal açıkken kanal akımlarını düşürmek gerekir.',
      'Her çıkıştan COM ucuna bir koruma diyodu vardır. Röle, solenoid ya da step motor bobini gibi endüktif yükler kapatılırken ters EMK üretir; COM yük beslemesine bağlanınca bu enerji diyot üzerinden söner ve çıkış gerilimi besleme + ≈ 1 V ile sınırlanır. 28BYJ-48 step motor sürücü kartlarındaki entegre budur: dört kanal motorun dört bobinini, ortak kırmızı uç +5 V’u alır.',
    ],
    absmax: [
      ['Çıkış gerilimi VCE', '50 V'],
      ['Giriş gerilimi', '30 V'],
      ['Çıkış akımı (kanal başına, tepe)', '500 mA'],
      ['Toplam emetör akımı', '2,5 A'],
      ['Koruma diyodu ters gerilimi', '50 V'],
      ['Güç kaybı (DIP-16, 25 °C)', '≈ 1 W'],
    ],
    elec: [
      ['VCE(sat)', 'IC = 100 mA, II = 250 µA', '—', '0,9', '1,1', 'V'],
      ['VCE(sat)', 'IC = 350 mA, II = 500 µA', '—', '1,2', '1,6', 'V'],
      ['Giriş akımı II(on)', 'VI = 3,85 V', '—', '0,93', '1,35', 'mA'],
      ['Açılma gerilimi VI(on)', 'VCE = 2 V, IC = 200 mA', '—', '—', '2,4', 'V'],
      ['Çıkış kaçak akımı', 'VCE = 50 V', '—', '—', '50', 'µA'],
      ['Diyot ileri gerilimi', 'IF = 350 mA', '—', '1,7', '2', 'V'],
    ],
    package: [
      ['Kılıf', 'DIP-16, 0,3" satır aralığı'],
      ['Gövde', '≈ 19,3 × 6,35 × 3,3 mm'],
      ['Bacak aralığı', '2,54 mm'],
      ['Diğer kılıflar', 'SOIC-16 (ULN2003AD)'],
    ],
    formulas: [
      { name: 'Yük akımı', expr: 'I = (Vbesleme − VCE(sat)) / Ryük', note: 'VCE(sat) ≈ 0,9 V (100 mA).' },
      { name: 'Entegre ısısı', expr: 'P = Σ Ik · VCE(sat),k', note: 'Açık tüm kanallar toplanır; ≈ 1 W’ı aşmamalı.' },
      { name: 'Giriş akımı', expr: 'II ≈ (VI − 1,35 V) / 2,7 kΩ', note: '5 V girişte ≈ 1,35 mA — Arduino pini için çok küçük.' },
    ],
    example: {
      title: '28BYJ-48 (5 V) bobinlerini yarım adımda sürmek',
      given: ['Besleme 5 V, faz bobini ≈ 50 Ω', 'Yarım adımda aynı anda en çok 2 bobin açık', 'VCE(sat) ≈ 0,85 V (≈ 80 mA)'],
      steps: [
        'Bobin akımı: I = (5 − 0,85) / 50 ≈ 83 mA.',
        'Entegre ısısı (2 bobin): P = 2 · 0,083 · 0,85 ≈ 0,14 W — sınırın çok altında.',
        'Motor beslemesinden çekilen akım ≈ 166 mA; Arduino 5 V pini yerine ayrı 5 V besleme tercih edilir, GND’ler ortak bağlanır.',
      ],
      result: 'Bobin başına ≈ 83 mA, entegre ≈ 0,14 W',
    },
    code: {
      lang: 'cpp',
      title: 'Stepper kütüphanesiyle 28BYJ-48 döndürmek',
      src: `#include "Stepper.h"
// ULN2003 girişleri: 1B → 8, 2B → 9, 3B → 10, 4B → 11; COM → +5 V
// 28BYJ-48: 2048 adım/tur; kütüphane sırası IN1, IN3, IN2, IN4
Stepper motor(2048, 8, 10, 9, 11);

void setup() {
  motor.setSpeed(10);       // dakikada 10 tur
}

void loop() {
  motor.step(2048);         // bir tur ileri
  delay(500);
  motor.step(-2048);        // bir tur geri
  delay(500);
}`,
    },
    test: [
      'E (pin 8) → GND, COM → yük beslemesi. Bir çıkışa 12 V + 1 kΩ + LED bağla.',
      'Kanal girişine 5 V ver: LED yanmalı, çıkışta ≈ 0,7 – 0,9 V ölçülmeli. Giriş GND’de iken çıkış ≈ besleme gerilimi.',
      'Diyot testi: multimetreyi diyot kademesine al, kırmızı prob çıkışta, siyah COM’da ≈ 0,6 – 0,8 V okunmalı; ters yönde OL.',
    ],
    trouble: [
      ['Motor titriyor ama dönmüyor', 'Bobin sırası yanlış: Stepper(2048, IN1, IN3, IN2, IN4) sırasını kullan; ya da hız çok yüksek (28BYJ-48 için ≤ 15 tur/dk).'],
      ['Yük hiç çalışmıyor', 'Yük çıkış ile GND arasına bağlanmış: açık kollektör çıkış akım vermez, yükü besleme ile çıkış arasına bağla. Ortak GND’yi kontrol et.'],
      ['Entegre çok ısınıyor', 'Çok kanal aynı anda yüksek akımla açık: P = Σ I · VCE(sat) hesapla, akımı ya da eş zamanlı kanal sayısını azalt.'],
      ['Röle kapanırken entegre bozuldu', 'COM bağlı değildi: endüktif yüklerde COM’u yük beslemesine bağla.'],
      ['3,3 V kartla tam açılmıyor', 'Giriş ≈ 0,7 mA alır, çoğu yükte yeter; 500 mA’e yakın akımlarda VCE(sat) artar — ULN2803 ya da MOSFET düşün.'],
    ],
    equiv: [
      ['ULN2803A', '8 kanal, DIP-18; aynı karakteristik.'],
      ['ULN2004A', 'Girişte 10,5 kΩ: 6 – 15 V CMOS/PMOS girişleri için.'],
      ['TPL7407L', 'MOSFET tabanlı 7 kanal: düşük VDS (≈ 0,1 V @ 100 mA), daha az ısı, aynı bacaklar.'],
      ['L293D / DRV8833', 'Bipolar step motor ve DC motor için H-köprüsü (akım iki yönde).'],
    ],
    sim: 'Simülatör her kanalı doğrusal olmayan bir Darlington modeliyle çözer: giriş akımı ≈ (VI − 1,35 V) / 2,7 kΩ, kolektör akımı hFE = 1000 ile sınırlanır ve doyumda VCE ≈ 0,75 V + 1,15 Ω · I olur (100 mA’de ≈ 0,87 V). Çıkıştan COM’a gerçek diyot modeli bağlıdır; endüktif yük kapatıldığında geri tepme bu diyotla sınırlanır. Kanal akımı 500 mA’i ya da entegre ısısı 1 W’ı aşarsa uyarı verilir. Kaçak akım, anahtarlama süreleri, sıcaklıkla değişen VCE(sat) ve toplam emetör akımı sınırı modellenmez.',
  },

  ne556: {
    overview: [
      'NE556, iki bağımsız 555 zamanlayıcıyı 14 bacaklı tek kılıfta toplar. Her yarıda 555’in tamamı bulunur: ⅔ VCC eşik ve ⅓ VCC tetik karşılaştırıcıları, bir SR flip-flop, deşarj transistörü ve ±200 mA’e kadar akım verebilen çıkış katı. Yalnız VCC (pin 14) ve GND (pin 7) ortaktır; iki yarı istenen herhangi bir modda (astable, monostable, bistable) ayrı ayrı kurulabilir.',
      'İki zamanlayıcının aynı kılıfta olması, birbirini süren devreleri kolaylaştırır: birinci yarı yavaş bir kare dalga üretirken ikincisi onunla modüle edilerek iki tonlu siren; birinci yarının çıkışı ikincinin tetik girişine verilerek gecikmeli darbe; iki astable ile bağımsız iki LED flaşörü kurulur. Bacak dizilimi 555’ten farklıdır ve iki yarı simetrik yerleştirilmiştir (1–6 birinci, 8–13 ikinci zamanlayıcı).',
      'Bipolar NE556 4,5 – 16 V ile çalışır ve her çıkış geçişinde beslemeden kısa akım sıçramaları çeker; bu yüzden VCC–GND arasına 100 nF + 10 µF dekuplaj önemlidir. Düşük güç ve 2 V’a kadar besleme gerekiyorsa CMOS sürüm (TLC556, ICM7556) seçilir.',
    ],
    absmax: [
      ['Besleme gerilimi', '18 V'],
      ['Giriş gerilimi (TRIG, THR, CV, RESET)', '−0,5 … VCC'],
      ['Çıkış akımı', '±225 mA'],
      ['Güç kaybı (DIP-14)', '≈ 1 W'],
    ],
    elec: [
      ['Besleme gerilimi', 'önerilen', '4,5', '—', '16', 'V'],
      ['Besleme akımı (iki yarı)', 'VCC = 5 V, çıkış LOW', '—', '≈ 6', '≈ 12', 'mA'],
      ['Eşik gerilimi', 'VCC = 15 V', '—', '10', '—', 'V'],
      ['Tetik gerilimi', 'VCC = 15 V', '—', '5', '—', 'V'],
      ['Zamanlama hatası (monostable)', 'RA = 2 kΩ … 100 kΩ, C = 0,1 µF', '—', '≈ 0,75', '—', '%'],
      ['Çıkış HIGH gerilimi', 'VCC = 15 V, IOH = 100 mA', '12,75', '13,3', '—', 'V'],
    ],
    package: [
      ['Kılıf', 'DIP-14, 0,3" satır aralığı'],
      ['Gövde', '≈ 19,3 × 6,35 × 3,3 mm'],
      ['Bacak aralığı', '2,54 mm'],
      ['Diğer kılıflar', 'SOIC-14'],
    ],
    formulas: [
      { name: 'Astable frekansı', expr: 'f ≈ 1,44 / ((R1 + 2·R2) · C)', note: 'Her yarı için ayrı R1, R2, C.' },
      { name: 'HIGH / LOW süreleri', expr: 'tH = 0,693·(R1 + R2)·C   ·   tL = 0,693·R2·C', note: 'Görev oranı her zaman %50’nin üstündedir.' },
      { name: 'Monostable darbe', expr: 'T = 1,1 · R · C', note: 'TRIG ⅓ VCC altına inince başlar.' },
    ],
    example: {
      title: 'Birinci yarı astable, ikinci yarı monostable',
      given: ['1. yarı: R1 = 1 kΩ, R2 = 10 kΩ, C = 10 µF', '2. yarı: R = 100 kΩ, C = 10 µF', 'VCC = 9 V'],
      steps: [
        'Astable frekansı: f = 1,44 / ((1 000 + 20 000) · 10 µF) ≈ 6,86 Hz.',
        'HIGH süresi: 0,693 · 11 kΩ · 10 µF ≈ 76,2 ms; LOW süresi: 0,693 · 10 kΩ · 10 µF ≈ 69,3 ms.',
        'OUT1, 10 nF kuplaj kondansatörüyle TRIG2’ye verilirse her düşen kenar 2. yarıda T = 1,1 · 100 kΩ · 10 µF ≈ 1,1 s darbe başlatır (darbe sürerken gelen tetikler yok sayılır).',
      ],
      result: '1. yarı ≈ 6,86 Hz; 2. yarı ≈ 1,1 s’lik darbeler',
    },
    test: [
      'VCC 9 V, GND; iki RESET’i VCC’ye, iki CV’yi 10 nF ile GND’ye bağla.',
      'Her yarıyı ayrı ayrı 1 kΩ / 10 kΩ / 10 µF ile astable kur, çıkışlara 1 kΩ + LED tak: iki LED birbirinden bağımsız ≈ 7 Hz’de yanıp sönmeli.',
      'RESET1’i GND’ye çek: yalnız 1. LED durmalı, 2. yarı çalışmaya devam etmeli.',
    ],
    trouble: [
      ['Yalnız bir yarı çalışıyor', 'Pin numaraları 555 gibi bağlanmış: 556’da 1. yarı pin 1–6, 2. yarı pin 8–13. Tabloyu kontrol et.'],
      ['Frekans hesaptan farklı', 'Elektrolitik kondansatör toleransı (±%20) ve kaçağı; zamanlama için film kondansatör kullan.'],
      ['Devre rastgele sıfırlanıyor', 'RESET boşta ya da besleme sıçraması: RESET’i VCC’ye bağla, 100 nF + 10 µF dekuplaj ekle.'],
      ['Bir yarı diğerini etkiliyor', 'Ortak beslemedeki akım sıçramaları: dekuplajı bacaklara yakın koy, CV uçlarına 10 nF.'],
    ],
    equiv: [
      ['2 × NE555', 'Aynı işlev, iki DIP-8; yerleşim esnekliği.'],
      ['TLC556 / ICM7556', 'CMOS çift 555: 2 – 15 V, µA düzeyinde akım, çıkış akımı daha düşük.'],
      ['NE558', 'Dörtlü zamanlayıcı (yalnız monostable).'],
    ],
    sim: 'Simülatör her yarıyı mevcut NE555 modeliyle çözer: CV ucunda 3 × 5 kΩ iç bölücü (⅔ ve ⅓ VCC eşikleri), SR flip-flop, ≈ 8 Ω çıkış ve deşarj direnci ile her yarı için ≈ 3 mA iç tüketim. İki yarı yalnız VCC ve GND’yi paylaşır; durumları ayrı tutulur. Karşılaştırıcı gecikmeleri, çıkış geçişlerindeki besleme akımı sıçramaları, sıcaklık kayması ve 16 V üstü dışında sınır aşımları modellenmez; besleme 16 V’u aşarsa uyarı verilir.',
  },

  lm7905: {
    overview: [
      'LM7905 (ST L7905, onsemi MC7905), GND’ye göre sabit −5 V üreten negatif doğrusal regülatördür. 7805’in ayna görüntüsü gibi çalışır: negatif regülesiz girişi (−7 … −35 V) alır, fazla gerilimi seri geçiş transistöründe ısıya çevirerek çıkışı −5 V’ta tutar. Op-amp, ADC ve ses devreleri için ±5 V simetrik besleme kurarken 7805 ile birlikte kullanılır.',
      'En sık hata bacak sırasıdır: 79xx serisinde önden bakışta GND – GİRİŞ – ÇIKIŞ dizilimi vardır ve metal sekme GİRİŞ’e bağlıdır (78xx’te sekme GND’dir). 7805 ile aynı soğutucuya takılacaksa sekmeler arasına yalıtkan pul ve burç konmalıdır; aksi hâlde negatif giriş GND’ye kısa devre olur.',
      'Düşüm gerilimi 1 A’de ≈ 1,1 V’tur, ama tam regülasyon için giriş en az −7 V olmalıdır. Kararlılık için girişe 2,2 µF, çıkışa 1 µF (tantal ya da düşük ESR’li) kondansatör önerilir; elektrolitik kullanılacaksa kutup yönüne dikkat: negatif beslemede + uç GND tarafındadır.',
    ],
    absmax: [
      ['Giriş gerilimi (GND’ye göre)', '−35 V'],
      ['Güç kaybı', 'iç sınırlı (aşırı ısı korumalı)'],
      ['Eklem sıcaklığı', '150 °C'],
      ['Isıl direnç, eklem–ortam (TO-220)', '≈ 50 °C/W'],
    ],
    elec: [
      ['Çıkış gerilimi', 'Vin = −10 V, Io = 500 mA', '−5,2', '−5,0', '−4,8', 'V'],
      ['Hat regülasyonu', 'Vin = −7 … −25 V', '—', '≈ 3', '≈ 50', 'mV'],
      ['Yük regülasyonu', 'Io = 5 mA … 1,5 A', '—', '≈ 15', '≈ 100', 'mV'],
      ['Düşüm gerilimi', 'Io = 1 A', '—', '1,1', '—', 'V'],
      ['Durgun akım', 'Vin = −10 V', '—', '≈ 3', '≈ 8', 'mA'],
      ['Kısa devre akımı', 'Vin = −35 V', '—', '≈ 0,3', '—', 'A'],
    ],
    package: [
      ['Kılıf', 'TO-220 (3 bacak)'],
      ['Gövde', '≈ 10 × 15 × 4,5 mm, sekme Ø3,6 mm delikli'],
      ['Bacak aralığı', '2,54 mm'],
      ['Sekme', 'GİRİŞ’e bağlı (pin 2)'],
    ],
    formulas: [
      { name: 'Kayıp güç', expr: 'P = (|Vgiriş| − 5 V) · Iyük', note: 'Isıya dönüşen güç.' },
      { name: 'Eklem sıcaklığı', expr: 'Tj = Tortam + P · θJA', note: 'Soğutucusuz TO-220 için θJA ≈ 50 °C/W.' },
      { name: 'En küçük giriş', expr: '|Vgiriş| ≥ 5 V + Vdüşüm (≈ 6,1 V); önerilen ≥ 7 V', note: 'Dalgalanmanın dip değeri de bu sınırın üstünde kalmalı.' },
    ],
    example: {
      title: '−12 V’tan −5 V / 100 mA',
      given: ['Giriş −12 V', 'Yük 50 Ω (≈ 100 mA)', 'Ortam 25 °C, soğutucusuz'],
      steps: [
        'Kayıp: P = (12 − 5) · 0,1 = 0,7 W.',
        'Eklem sıcaklığı: Tj = 25 + 0,7 · 50 = 60 °C — soğutucusuz güvenli.',
        '300 mA’de kayıp 2,1 W ve Tj ≈ 130 °C olur; o akımda soğutucu gerekir.',
      ],
      result: '100 mA’de 0,7 W, Tj ≈ 60 °C — soğutucu gerekmez',
    },
    test: [
      'Girişe −12 V (pilin + ucu GND’ye) ver, çıkışa 1 kΩ yük bağla.',
      'Multimetrenin COM probunu GND’ye, kırmızıyı ÇIKIŞ’a koy: ≈ −5,0 V (±0,2 V) okunmalı.',
      'Girişi −7 V’a indir: çıkış hâlâ ≈ −5 V olmalı. Okuma −5 V’tan çok saparsa regülatör ya da kondansatörler hatalıdır.',
    ],
    trouble: [
      ['Çıkış 0 V ya da giriş gerilimine eşit', 'Bacaklar 7805 sırasıyla bağlanmış: 79xx’te GND – GİRİŞ – ÇIKIŞ.'],
      ['Soğutucuya takınca besleme kısa devre oldu', 'Sekme GİRİŞ’e bağlıdır; ortak soğutucuda yalıtkan pul ve burç kullan.'],
      ['Çıkışta salınım / gürültü', 'Çıkış kondansatörü eksik: 1 µF tantal ya da 10 µF elektrolitik ekle, bacaklara yakın yerleştir.'],
      ['Elektrolitik kondansatör şişti', 'Negatif beslemede ters takılmış: + uç GND tarafına gelmeli.'],
    ],
    equiv: [
      ['L7905CV / MC7905', 'Farklı üreticilerin aynı parçası.'],
      ['LM79L05', 'TO-92, 100 mA; düşük akımlı negatif besleme.'],
      ['LM337', 'Ayarlı negatif regülatör (−1,25 … −37 V), iki dirençle.'],
      ['ICL7660 + LM79L05', 'Tek pozitif beslemeden düşük akımlı −5 V.'],
    ],
    sim: 'Simülatör regülatörü 7805 modelinin işaret çevrilmiş hâliyle çözer: çıkış, girişte yeterli gerilim varken −5 V’ta tutulur, giriş yetersizse çıkış giriş + 1,1 V düşüme yumuşakça yaklaşır; ≈ 3 mA durgun akım GND’den akar. Kayıp güç (|Vgiriş| − |Vçıkış|) · I olarak hesaplanır; 1,5 W üstü ısınma, yetersiz giriş, −35 V aşımı ve girişe pozitif gerilim verilmesi uyarılır. Hat/yük regülasyonu hataları, dalgalanma bastırma, akım sınırlama ve ısıl kapanma modellenmez.',
  },

  icl7660: {
    overview: [
      'ICL7660 (ve eşdeğeri MAX1044), tek pozitif beslemeden negatif gerilim üreten anahtarlı kondansatörlü (yük pompalı) bir çeviricidir. Bobin gerektirmez: dışarıdan yalnız iki kondansatör bağlanır. İçerideki osilatör dört CMOS anahtarı sürer; önce pompa kondansatörü (C1) V+ ile GND arasında dolar, sonra artı ucu GND’ye, eksi ucu çıkışa bağlanır ve yükünü depo kondansatörüne (C2) aktarır. Sonuçta çıkış yaklaşık −V+ olur.',
      'Çıkış ideal bir kaynak değildir: anahtar dirençleri ve kondansatör empedansı birlikte ≈ 55 Ω’luk bir çıkış direnci oluşturur (5 V’ta, 10 µF ile). Yük akımı arttıkça çıkış sıfıra yaklaşır: 5 mA’de ≈ −4,73 V, 20 mA’de ≈ −3,9 V. Hafif yükte verim %98’in üstündedir ve entegre yalnızca ≈ 80 µA çeker. Bu yüzden op-amp negatif beslemesi, LCD kontrast gerilimi ve RS-232 gibi düşük akımlı işler için idealdir.',
      'V+ 1,5 – 10 V arasında olabilir; 3,5 V’un altında LV ucu GND’ye bağlanmalıdır. OSC ucuna kondansatör bağlanarak osilatör (≈ 10 kHz) yavaşlatılabilir ya da dış saatle sürülebilir; MAX1044’te pin 1 (BOOST) V+’ya bağlanınca frekans yükselir. Aynı entegre gerilim ikileyici olarak da bağlanabilir.',
    ],
    absmax: [
      ['Besleme gerilimi V+', '10,5 V (MAX1044: 11 V)'],
      ['LV ve OSC giriş gerilimi', '−0,3 … V+ + 0,3 V'],
      ['Çıkış kısa devre süresi', 'V+ ≤ 5,5 V’ta sürekli'],
      ['Güç kaybı (DIP-8)', '≈ 300 mW'],
    ],
    elec: [
      ['Besleme gerilimi', 'LV açık', '3', '—', '10', 'V'],
      ['Besleme gerilimi', 'LV = GND', '1,5', '—', '3,5', 'V'],
      ['Durgun akım', 'V+ = 5 V, yüksüz', '—', '80', '180', 'µA'],
      ['Çıkış direnci', 'V+ = 5 V, Io = 20 mA, C = 10 µF', '—', '55', '100', 'Ω'],
      ['Osilatör frekansı', 'V+ = 5 V', '—', '10', '—', 'kHz'],
      ['Gerilim çevirme verimi', 'yüksüz', '99', '99,9', '—', '%'],
    ],
    package: [
      ['Kılıf', 'DIP-8 (PDIP), 0,3" satır aralığı'],
      ['Gövde', '≈ 9,8 × 6,35 × 3,3 mm'],
      ['Bacak aralığı', '2,54 mm'],
      ['Diğer kılıflar', 'SOIC-8'],
    ],
    formulas: [
      { name: 'Çıkış gerilimi', expr: 'Vçıkış ≈ −(V+ − Iyük · Rçıkış)', note: 'Rçıkış ≈ 55 Ω (5 V, 10 µF).' },
      { name: 'Dalgalanma', expr: 'ΔV ≈ Iyük / (2 · fpompa · C2)', note: 'fpompa = fosc / 2 ≈ 5 kHz; C2 depo kondansatörü.' },
      { name: 'Verim', expr: 'η = Pçıkış / Pgiriş ≈ |Vçıkış| / V+', note: 'Kayıp çoğunlukla Iyük² · Rçıkış ısısıdır.' },
    ],
    example: {
      title: 'Op-amp negatif beslemesi: 5 V → −5 V, 5 mA',
      given: ['V+ = 5 V, C1 = C2 = 10 µF', 'Yük akımı 5 mA', 'Rçıkış ≈ 55 Ω, fpompa ≈ 5 kHz'],
      steps: [
        'Çıkış: Vçıkış ≈ −(5 − 0,005 · 55) = −4,725 V.',
        'Dalgalanma: ΔV ≈ 0,005 / (2 · 5000 · 10 µF) = 0,05 V tepe-tepe.',
        'Çıkış gücü 4,725 · 5 mA ≈ 23,6 mW; Rçıkış kaybı 0,005² · 55 ≈ 1,4 mW.',
      ],
      result: 'Çıkış ≈ −4,73 V, ≈ 50 mV dalgalanma',
    },
    test: [
      'V+ 5 V, GND; CAP+ ile CAP− arasına 10 µF (+ uç CAP+), VOUT ile GND arasına 10 µF (+ uç GND) bağla.',
      'Yüksüz VOUT’u ölç: ≈ −4,99 V olmalı.',
      'VOUT’tan GND’ye 1 kΩ bağla: ≈ −4,74 V; 220 Ω ile ≈ −4,0 V. Değer çok daha düşükse kondansatörlerin yönünü ve değerini kontrol et.',
    ],
    trouble: [
      ['Çıkış 0 V', 'Pompa kondansatörü bağlı değil ya da yanlış bacaklarda (pin 2 ve 4).'],
      ['Çıkış yük bağlanınca çok düşüyor', 'Yük akımı fazla: ≈ 20 mA üstünde çıkış belirgin düşer. İki entegreyi paralel bağla ya da düşük akımlı devre kullan.'],
      ['Çıkış dalgalı, op-amp gürültülü', 'Depo kondansatörü küçük ya da ESR’si yüksek; düşük ESR’li 10 – 47 µF ve ardından RC/LDO filtresi ekle.'],
      ['3 V’ta çalışmıyor', 'LV ucu açık: V+ < 3,5 V’ta LV’yi GND’ye bağla.'],
    ],
    equiv: [
      ['MAX1044', 'Aynı bacaklar; BOOST ucu ile yüksek frekans, 11 V’a kadar.'],
      ['TC7660 / LMC7660', 'Pin uyumlu CMOS eşdeğerler.'],
      ['LM2664 / TPS60400', 'SOT-23 kılıf, daha yüksek frekans (≈ 160 kHz) ve küçük kondansatörler.'],
      ['LT1054', '100 mA’e kadar çıkış, daha yüksek akımlı negatif besleme.'],
    ],
    sim: 'Simülatör entegreyi davranışsal bir kaynak olarak çözer: pompa kondansatörü CAP+ ile CAP− arasına bağlıysa VOUT, ≈ 55 Ω iç direnç arkasında −V+ hedefine çekilir (5 V altında iç direnç 55 · 5/V+ Ω’a büyür, 400 Ω ile sınırlı); çıkışa verilen akım V+’dan da çekilir ve GND’den döner, ≈ 80 µA durgun akım eklenir. Anahtarlama ve dalgalanma, kondansatör değerinin etkisi, LV/OSC/BOOST uçları ve gerilim ikileyici bağlantısı modellenmez. Pompa kondansatörü yoksa çıkış üretilmez ve uyarı verilir; V+ 10,5 V’u, yük 45 mA’i aşarsa ya da 3,5 V altında LV boştaysa uyarı verilir.',
  },

  moc3021: {
    overview: [
      'MOC3021, mikrodenetleyici gibi düşük gerilimli bir devreyi 220 V şebeke tarafından ışıkla yalıtarak triyak sürmek için tasarlanmış bir opto-triyaktır (optotriyak sürücü). Kılıfın bir tarafında kızılötesi bir LED, diğer tarafında ışığa duyarlı küçük bir triyak bulunur; ikisi arasında yalnız ışık geçer, yalıtım gerilimi 7500 V tepe değerindedir.',
      'LED’den tetikleme akımı (IFT, MOC3021 için en çok 15 mA; MOC3022 10 mA, MOC3023 5 mA) geçince çıkış triyakı iletime geçer ve iki yönde akım taşır. Triyak, içinden geçen akım tutma akımının (≈ 100 µA) altına inene kadar iletimde kalır; AC’de bu her sıfır geçişinde olur, LED yanık kaldıkça bir sonraki yarım dalgada yeniden tetiklenir. MOC3021 “rastgele faz” tipidir: sıfır geçişi beklemeden anında tetikler, bu yüzden faz açısı ile dimmer yapmaya uygundur (sıfır geçişli tip MOC3041’dir).',
      'Çıkış triyakı yalnızca 100 mA RMS taşıyabilir; lamba, ısıtıcı ya da motor gibi yükleri doğrudan değil, bir güç triyakının (BT136, BTA16) kapısını sürerek anahtarlar. Tipik devrede MT2 bir direnç (220 V için ≈ 360 Ω) üzerinden güç triyakının MT2’sine, MT1 güç triyakının kapısına bağlanır; endüktif yüklerde RC söndürücü (snubber) eklenir.',
    ],
    absmax: [
      ['LED ileri akımı (sürekli)', '60 mA'],
      ['LED ters gerilimi', '3 V'],
      ['Çıkış tepe gerilimi VDRM', '400 V'],
      ['Çıkış tepe tekrarlanan dalga akımı', '1 A (100 µs)'],
      ['Yalıtım gerilimi', '7500 V tepe (1 s)'],
      ['Toplam güç kaybı', '330 mW'],
    ],
    elec: [
      ['LED ileri gerilimi VF', 'IF = 10 mA', '—', '1,15', '1,5', 'V'],
      ['Tetikleme akımı IFT', 'VTM = 3 V', '—', '≈ 8', '15', 'mA'],
      ['Tutma akımı IH', '—', '—', '100', '—', 'µA'],
      ['İletim gerilimi VTM', 'ITM = 100 mA tepe', '—', '1,8', '3', 'V'],
      ['Kapalı kaçak IDRM', 'VDRM = 400 V', '—', '10', '100', 'nA'],
      ['Kritik dv/dt (kapalı)', '—', '—', '≈ 10', '—', 'V/µs'],
    ],
    package: [
      ['Kılıf', 'DIP-6, 0,3" satır aralığı (beyaz gövde)'],
      ['Gövde', '≈ 8,9 × 6,35 × 3,4 mm'],
      ['Bacak aralığı', '2,54 mm'],
      ['Pin 5', 'Triyak alt tabanı — bağlanmaz'],
    ],
    formulas: [
      { name: 'LED direnci', expr: 'R = (Vsürücü − VF) / IF   (IF ≥ IFT)', note: 'Sıcaklık ve yaşlanma payı için IFT’nin üstünde bir akım seç.' },
      { name: 'Kapı direnci (güç triyakı)', expr: 'R ≥ Vtepe / ITSM = Vtepe / 1 A', note: '230 V’ta Vtepe ≈ 325 V → R ≥ 325 Ω; 360 Ω tipik.' },
      { name: 'Tetik açısı (dimmer)', expr: 'α = 360° · f · tgecikme', note: 'Sıfır geçişinden sonraki gecikme; 50 Hz’te 10 ms = 180°.' },
    ],
    example: {
      title: 'Arduino pininden LED direnci ve şebeke tarafı kapı direnci',
      given: ['Arduino çıkışı 5 V, LED VF ≈ 1,2 V (15 mA civarında)', 'Garantili tetik için IF ≥ 15 mA', 'Şebeke 230 V (tepe ≈ 325 V)'],
      steps: [
        'R = (5 − 1,2) / 0,015 ≈ 253 Ω; daha fazla akım için bir alt değer 220 Ω seçilir: IF = 3,8 / 220 ≈ 17,3 mA (pin sınırı 20 mA’in altında).',
        'Kapı direnci: R ≥ 325 V / 1 A = 325 Ω → standart 360 Ω (en az 0,5 W).',
        'Güç triyakı (BT136) kapısını ≈ 10 – 35 mA ile tetikler; seri direnç bu akımı sıfır geçişine yakın gerilimlerde de sağlar.',
      ],
      result: 'LED için 220 Ω (≈ 17 mA), kapı yolunda 360 Ω',
    },
    code: {
      lang: 'cpp',
      title: 'Katı hal rölesi gibi aç/kapa',
      src: `// MOC3021: pin 1 (anot) ← 220 Ω ← Arduino pin 7, pin 2 (katot) → GND
// Çıkış: MT2 → 360 Ω → BT136 MT2 (şebeke), MT1 → BT136 kapısı
const int TRIAK = 7;

void setup() {
  pinMode(TRIAK, OUTPUT);
}

void loop() {
  digitalWrite(TRIAK, HIGH);   // lamba yanar (her yarım dalgada tetiklenir)
  delay(2000);
  digitalWrite(TRIAK, LOW);    // bir sonraki sıfır geçişinde söner
  delay(2000);
}`,
    },
    test: [
      'Şebekeye bağlamadan test et: LED tarafına 5 V + 220 Ω bağla (pin 1 +, pin 2 −).',
      'Çıkışa 12 V DC + 1 kΩ + LED bağla (MT2 → +, MT1 → −). LED akımı verilince çıkış LED’i yanmalı ve LED akımı kesilince de yanık kalmalı (DC’de tutma akımı üstünde mandallama).',
      '12 V’u kısa süre kes: çıkış sönmeli ve LED akımı verilmeden yeniden yanmamalı. Multimetre diyot kademesinde LED ≈ 1,1 V göstermeli.',
    ],
    trouble: [
      ['Yük hiç yanmıyor', 'LED akımı 15 mA’in altında (ör. 470 Ω ile ≈ 8 mA): direnci küçült. LED yönünü (pin 1 anot) kontrol et.'],
      ['Yük kapanmıyor (DC devrede)', 'Triyak DC’de akım sıfıra inmediği için mandallı kalır; MOC3021 yalnız AC yükler içindir.'],
      ['Endüktif yük kendi kendine açılıyor', 'dv/dt tetiklemesi: güç triyakına RC söndürücü (ör. 39 Ω + 10 nF) ekle.'],
      ['MOC3021 yandı', 'Yük doğrudan çıkışa bağlanmış (100 mA sınırı) ya da kapı direnci yok; güç triyakı kullan ve ≥ 360 Ω koy.'],
      ['Dimmer titriyor', 'Sıfır geçiş algılaması yok ya da tetik darbesi kısa; darbeyi ≥ 100 µs tut ve sıfır geçişine göre zamanla.'],
    ],
    equiv: [
      ['MOC3022 / MOC3023', 'Aynı kılıf, IFT en çok 10 mA / 5 mA; daha düşük LED akımı.'],
      ['MOC3041 / MOC3063', 'Sıfır geçişli tip: yükü yalnız sıfır geçişinde açar (dimmer olmaz, EMI düşük).'],
      ['MOC3052', '600 V sürümü; 230 V şebekede daha fazla pay.'],
      ['Hazır SSR modülü', 'Opto-triyak + güç triyakı + söndürücü tek kutuda.'],
    ],
    sim: 'Simülatör LED’i gerçek diyot modeliyle (VF ≈ 1,15 V @ 10 mA), çıkışı bir triyak olarak çözer: LED akımı en az 15 mA (garanti edilen IFT) ve çıkış gerilimi 1 V’u aşınca triyak iletime geçer; iletimde iki yönlü diyot çiftiyle ≈ 1,8 V düşüm (100 mA) verir, akım 100 µA’in altına inince ve LED akımı kesikse söner. Kapalı durumda kaçak ≈ 1 nS’dir. LED 60 mA’i, çıkış 100 mA’i ya da 400 V’u aşarsa ve LED akımı tetik için yetersizse uyarı verilir. Tipik (daha düşük) tetik akımları, dv/dt tetiklemesi, ısıl etkiler ve yalıtım kırılması modellenmez.',
  },

  tl074: {
    overview: [
      'TL074, dört düşük gürültülü JFET girişli işlemsel yükselteci tek kılıfta toplar; TL072’nin dörtlü sürümüdür. Giriş katındaki JFET’ler sayesinde giriş kutuplama akımı pikoamper düzeyindedir (≈ 30 pA): yüksek empedanslı kaynaklar (piezo mikrofon, gitar manyetiği, büyük dirençli filtreler) yüklenmez ve büyük geri besleme dirençleri gerilim kayması üretmez.',
      '3 MHz kazanç-bant genişliği çarpımı ve 13 V/µs eğim hızı, ses bandında düşük bozulmayla çalışmayı sağlar; gürültü yoğunluğu ≈ 18 nV/√Hz’dir. Dört kanal ortak besleme ile çalışır: simetrik besleme ±4 … ±18 V (tek besleme 8 – 36 V). Bacak dizilimi LM324 ile aynıdır: pin 4 pozitif, pin 11 negatif besleme.',
      'Raydan raya değildir: çıkış her iki beslemeye ≈ 1,5 V’tan fazla yaklaşamaz ve girişlerin ortak mod aralığı negatif beslemeyi içermez. Girişler negatif raya fazla yaklaşırsa çıkış ters yöne sıçrayabilir (faz terslenmesi). Bu yüzden tek 5 V beslemeli mikrodenetleyici devrelerinde değil, ±12 V ya da ±15 V’lu ses ve sinyal işleme devrelerinde kullanılır.',
    ],
    absmax: [
      ['Besleme VCC+ − VCC−', '36 V (±18 V)'],
      ['Diferansiyel giriş gerilimi', '±30 V'],
      ['Giriş gerilimi', 'VCC− … VCC+ (±15 V)'],
      ['Çıkış kısa devre süresi', 'sınırsız (bir kanal)'],
      ['Güç kaybı (DIP-14)', '≈ 680 mW'],
    ],
    elec: [
      ['Giriş kayma gerilimi', 'VS = ±15 V', '—', '3', '10', 'mV'],
      ['Giriş kutuplama akımı', 'VS = ±15 V, 25 °C', '—', '30', '200', 'pA'],
      ['Açık çevrim kazancı', 'RL ≥ 2 kΩ', '25', '200', '—', 'V/mV'],
      ['Kazanç-bant genişliği', 'VS = ±15 V', '—', '3', '—', 'MHz'],
      ['Eğim hızı', 'VS = ±15 V', '—', '13', '—', 'V/µs'],
      ['Çıkış salınımı', 'VS = ±15 V, RL = 10 kΩ', '±12', '±13,5', '—', 'V'],
      ['Besleme akımı (kanal başına)', 'VS = ±15 V', '—', '1,4', '2,5', 'mA'],
    ],
    package: [
      ['Kılıf', 'DIP-14, 0,3" satır aralığı'],
      ['Gövde', '≈ 19,3 × 6,35 × 3,3 mm'],
      ['Bacak aralığı', '2,54 mm'],
      ['Diğer kılıflar', 'SOIC-14, TSSOP-14'],
    ],
    formulas: [
      { name: 'Eviren kazanç', expr: 'Vçıkış = −(Rf / Rg) · Vgiriş', note: 'Giriş empedansı Rg’dir.' },
      { name: 'Kapalı çevrim bant genişliği', expr: 'f−3dB ≈ GBW / (1 + Rf / Rg)', note: 'Gürültü kazancı (1 + Rf/Rg) kullanılır.' },
      { name: 'Tam güç bant genişliği', expr: 'fmaks = SR / (2π · Vtepe)', note: '13 V/µs ve 10 V tepe ile ≈ 207 kHz.' },
    ],
    example: {
      title: '±12 V’ta ×−10 eviren ses yükselteci',
      given: ['Rg = 10 kΩ, Rf = 100 kΩ', 'Besleme ±12 V (çıkış ≈ ±10,5 V’a kadar)', 'GBW = 3 MHz'],
      steps: [
        'Kazanç: −100 k / 10 k = −10; 1 V tepe girişte çıkış −10 V tepe — ±10,5 V sınırının içinde.',
        'Bant genişliği: 3 MHz / (1 + 10) ≈ 273 kHz — ses bandının çok üstünde.',
        'Eğim sınırı: 10 V tepe sinüste fmaks = 13 V/µs / (2π · 10 V) ≈ 207 kHz.',
      ],
      result: 'Kazanç −10, ≈ 273 kHz bant genişliği; ±1 V’a kadar girişte kırpılma yok',
    },
    test: [
      '±12 V simetrik besleme ver (pin 4 +12 V, pin 11 −12 V, ortak nokta GND).',
      'Her op-amp’ı izleyici bağla (OUT → IN−) ve IN+’ya 1 V ver: dört çıkışta da ≈ 1 V ölçülmeli.',
      'IN+’yı +12 V’a yaklaştır: çıkış ≈ +10,5 V’ta doymalı. Bir kanal farklı davranıyorsa o kanal hasarlıdır.',
    ],
    trouble: [
      ['Tek 5 V beslemede çalışmıyor', 'TL074 raydan raya değildir ve ≥ 8 V ister; 5 V için MCP6004 ya da LM324 kullan.'],
      ['Çıkış birden ters rayda kilitleniyor', 'Giriş negatif raya fazla yaklaştı (faz terslenmesi): giriş ortak modunu besleme ortasına kaydır.'],
      ['Çıkışta yüksek frekanslı salınım', 'Uzun kablo ya da büyük kapasitif yük: çıkışa 47 – 100 Ω seri direnç, beslemelere 100 nF.'],
      ['Kullanılmayan kanal ısınıyor', 'Boşta bırakılan op-amp salınıyor: izleyici bağla, IN+’yı GND’ye (simetrik beslemede) bağla.'],
    ],
    equiv: [
      ['TL084', 'Aynı yapı, biraz daha yüksek gürültü; aynı bacaklar.'],
      ['LM324', 'Aynı bacaklar, tek beslemeye uygun (girişler GND’yi içerir), ama yavaş (1 MHz) ve kutuplama akımı ≈ 45 nA.'],
      ['TL072 × 2', 'İki çift op-amp; yerleşim esnekliği.'],
      ['OPA4134 / NE5534', 'Daha düşük gürültülü ses op-amp’ları.'],
    ],
    sim: 'Simülatör TL074’ü iki TL072 yarısı olarak çözer: her op-amp için açık çevrim kazancı 2·10⁵, ≈ 50 Ω çıkış direnci ve her iki raya ≈ 1,5 V yaklaşan yumuşak doyum vardır; kanal başına ≈ 1,4 mA besleme akımı eklenir, girişler akım çekmez. Hiçbir ucu bağlanmamış kanallar atlanır. Rapor gerilimleri VCC− ucuna göredir. Bant genişliği, eğim hızı, giriş kayması, gürültü ve faz terslenmesi modellenmez; besleme 36 V’u aşarsa uyarı verilir.',
  },
};
