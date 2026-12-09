// Ayrıntılı teknik bilgi kartı içerikleri (r4a). Biçim: ./index.js başındaki açıklama.
export const MORE = {
  trimpot: {
    overview: [
      'Trimpot (ayarlı direnç, trimmer), devre bir kez kurulduktan sonra kalibrasyon için ayarlanıp öylece bırakılan küçük potansiyometredir. Ucuz sensör modüllerinde karşılaştırıcı eşiğini, 16×2 LCD’lerde kontrastı, regülatör ve op-amp devrelerinde çıkış gerilimini ya da kazancı ince ayarlamak için kullanılır. Milli potansiyometrenin aksine kullanıcının sık sık çevirmesi için değil, tornavidayla birkaç kez ayarlanmak için tasarlanır.',
      'Bourns 3362P tipi gövde 6,6 mm’lik kare, üstten ayarlı ve tek turludur: silici ~260°’lik bir yay boyunca, seramik alt tabana basılmış sermet (seramik + metal tozu) direnç izi üzerinde kayar. Üç bacağı üçgen dizilidir: 1 ve 3 izin uçları, 2 silicidir. Gövdedeki üç haneli kod toplam direnci verir (103 = 10 × 10³ = 10 kΩ, 502 = 5 kΩ). Simülatörde 100 Ω – 1 MΩ arası standart değerler seçilebilir.',
      'Çok turlu trimpotlar (3296W gibi, 25 tur) daha hassas ayar sağlar; tek turlu 3362P ise küçük ve ucuzdur, kaba ayar için yeterlidir. Silici kontağı yük akımı taşımak için yapılmamıştır: trimpot gerilim bölücü olarak kullanılır ve silici çıkışı yüksek dirençli bir girişe (ADC, karşılaştırıcı, op-amp) bağlanır.',
    ],
    absmax: [
      ['Anma gücü (70 °C)', '0,5 W (tüm iz boyunca)'],
      ['En yüksek gerilim', '200 V DC (güç sınırı içinde)'],
      ['Çalışma sıcaklığı', '−55 … +125 °C'],
      ['Ayar ömrü', '≈ 200 tur (tam dönüş)'],
    ],
    elec: [
      ['Toplam direnç toleransı', '25 °C', '—', '±10', '—', '%'],
      ['Uç direnci', 'silici uçta', '—', '—', '2', 'Ω (ya da %1)'],
      ['Sıcaklık katsayısı', '−55 … 125 °C', '—', '±100', '—', 'ppm/°C'],
      ['Etkin ayar açısı', '—', '—', '260', '—', '°'],
      ['Kontak direnci değişimi (CRV)', '—', '—', '—', '3', '% veya 3 Ω'],
    ],
    package: [
      ['Gövde', '6,6 × 7,0 mm, yükseklik ≈ 4,8 mm'],
      ['Bacaklar', '3 adet, üçgen: 1–3 arası 5,08 mm, silici 2,54 mm geride'],
      ['Ayar', 'Üstten, artı/düz yarıklı rotor'],
    ],
    formulas: [
      { name: 'Silici gerilimi', expr: 'Vw = Vgiriş · R(W–GND) / Rtoplam', note: 'Uçlar besleme ve toprağa bağlıyken; konum yüzdesiyle doğrusal.' },
      { name: 'Bölüm dirençleri', expr: 'R1W = k · R,  RW3 = (1 − k) · R', note: 'k: silici konumu (0 … 1).' },
      { name: 'Akım ve güç', expr: 'I = V / R,  P = V² / R', note: '5 V’ta 10 kΩ: 0,5 mA, 2,5 mW — sınırın çok altında.' },
      { name: 'Yüklü bölücü', expr: 'Vw ≈ Vw0 · RL / (RL + Rth),  Rth = R·k·(1 − k)', note: 'Yük direnci RL, Thevenin direncinden (en çok R/4) en az 10 kat büyük olmalı.' },
    ],
    example: {
      title: 'LM393 sensör modülünde 2,2 V eşik ayarı',
      given: ['Besleme: 5 V', 'Trimpot: 10 kΩ (103), uçlar 5 V ve GND’de', 'İstenen eşik: 2,2 V'],
      steps: [
        'Gereken konum: k = 2,2 / 5 = 0,44 → silici ile GND arası R = 0,44 · 10 kΩ = 4,4 kΩ.',
        'Bölücü akımı: I = 5 V / 10 kΩ = 0,5 mA; güç P = 5 · 0,0005 = 2,5 mW (0,5 W sınırının çok altında).',
        'Thevenin direnci: 10 kΩ · 0,44 · 0,56 ≈ 2,5 kΩ; karşılaştırıcı girişi MΩ seviyesinde olduğu için yük etkisi yok.',
      ],
      result: 'Rotoru silici–GND arası 4,4 kΩ olacak konuma (≈ %44) getir; multimetreyle silici 2,2 V okunana kadar ince ayar yap.',
    },
    code: {
      lang: 'cpp',
      title: 'Trimpot ile eşik ayarı (analogRead)',
      src: `// Trimpot uçları 5V ve GND'ye, silici A0'a
const int ESIK_PIN = A0;
const int SENSOR_PIN = A1;
void setup() {
  Serial.begin(9600);
  pinMode(13, OUTPUT);
}
void loop() {
  int esik = analogRead(ESIK_PIN);   // 0..1023, trimpotla ayarlanır
  int deger = analogRead(SENSOR_PIN);
  digitalWrite(13, deger > esik ? HIGH : LOW);
  Serial.println(esik);
  delay(100);
}`,
    },
    test: [
      'Trimpotu devreden ayır; multimetre Ω kademesinde 1–3 arası koda yakın değeri (±%10) göstermeli.',
      '1–2 (silici) arasını ölçerken rotoru yavaşça çevir: değer sıçramadan, düzgün değişmeli (0 → R).',
      'R(1–2) + R(2–3) toplamı her konumda toplam dirence eşit olmalı.',
      'Okuma çevirirken sıfıra ya da sonsuza zıplıyorsa silici izi aşınmış/kirlenmiştir: değiştir.',
    ],
    trouble: [
      ['Ayar çevrilince çıkış hiç değişmiyor', 'Silici (orta bacak) yerine uç bacak ölçülüyor ya da 1 ve 3 aynı noktaya bağlı. Bacak dizilimini kartla karşılaştır.'],
      ['Çıkış titreşiyor, gürültülü', 'Silici kontağı kirli ya da aşınmış; silici çıkışına 100 nF kondansatör koy veya trimpotu değiştir.'],
      ['Trimpot ısındı / yandı', 'Silici üzerinden yük akımı çekiliyor ya da silici bir uca dayalıyken bacak doğrudan beslemeye bağlı (sıfır direnç). Seri direnç ekle, yükü tamponla.'],
      ['Ayar yönü ters', '1 ve 3 numaralı uçların bağlantısını değiştir.'],
      ['Ayar çok hassas, tam değeri tutturmak zor', 'Çok turlu (3296W) trimpot kullan ya da trimpotun iki yanına sabit dirençler koyarak ayar aralığını daralt.'],
    ],
    equiv: [
      ['3296W (çok turlu, 25 tur)', 'Hassas kalibrasyon için; daha büyük ve pahalı.'],
      ['RM065 / RM063 (açık karbon)', 'En ucuz trimpot; daha gürültülü ve kısa ömürlü.'],
      ['Milli potansiyometre (RV09, 16 mm)', 'Kullanıcının sık ayarladığı kontroller (ses, hız) için.'],
      ['Dijital potansiyometre (MCP4131)', 'Mikrodenetleyiciden SPI ile ayarlanır, mekanik aşınma yok.'],
    ],
    sim: 'Simülatör trimpotu iki seri direnç olarak çözer: 1–W arası k·R, W–3 arası (1 − k)·R (k = ayar yüzdesi); her bölüm en az 2 Ω uç direnci kabul edilir. Tolerans açıksa toplam direnç ±%10 içinde sapar. Toplam güç 0,5 W’ı geçerse ya da silici 100 mA’den fazla akım taşırsa uyarı verilir; ısıl model aşırı güçte parçayı yakabilir. Kontak gürültüsü, sıcaklık katsayısı ve mekanik ayar ömrü modellenmez; 3B modelde rotor ayara göre döner.',
  },
  ptc: {
    overview: [
      'KTY81-110, NXP’nin silisyum yayılma dirençli (spreading resistance) PTC sıcaklık sensörüdür: 25 °C’de 1000 Ω’dur ve sıcaklık her 1 °C arttığında direnci yaklaşık %0,79 artar. Isınınca direnci düşen NTC termistörün aksine pozitif katsayılıdır (PTC) ve eğrisi neredeyse doğrusaldır; bu yüzden basit bir gerilim bölücü ve ADC ile −55 … +150 °C aralığında birkaç derece doğrulukla ölçüm yapılabilir.',
      'Bu parça, aşırı akım koruması ya da ısıtıcı olarak kullanılan seramik (baryum titanat) anahtarlamalı PTC’lerden farklıdır: onlar belirli bir sıcaklıkta direncini binlerce kat artırır. KTY81 ise ölçüm amaçlıdır; karakteristiği R(T) = R25·(1 + A·ΔT + B·ΔT²) denklemiyle verilir (A = 7,88·10⁻³ /K, B = 1,937·10⁻⁵ /K², ΔT = T − 25 °C). Seri içinde -110 (±%1), -120 (±%2) gibi tolerans sınıfları ve 2 kΩ’luk KTY81-210 vardır.',
      'Sensör iki bacaklı SOD70 (TO-92’ye benzer) kılıftadır. Ölçüm akımı datasheet’te 1 mA olarak tanımlanır; daha büyük akım sensörü kendi kendine ısıtır ve okunan sıcaklık yükselir. Motor sargısı ve güç elektroniği sıcaklık izleme, otomotiv uygulamaları ve şarj cihazlarında sıcaklık dengelemesi tipik kullanım alanlarıdır.',
    ],
    absmax: [
      ['Sürekli akım (25 °C)', '10 mA'],
      ['Sürekli akım (150 °C)', '≈ 2 mA'],
      ['Çalışma sıcaklığı', '−55 … +150 °C'],
      ['Lehimleme', '260 °C, 10 s (gövdeden 2 mm ötede)'],
    ],
    elec: [
      ['R25 (KTY81-110)', '25 °C, 1 mA', '990', '1000', '1010', 'Ω'],
      ['R (0 °C)', '1 mA', '—', '815', '—', 'Ω'],
      ['R (100 °C)', '1 mA', '—', '1696', '—', 'Ω'],
      ['R (−55 °C)', '1 mA', '—', '490', '—', 'Ω'],
      ['Sıcaklık katsayısı', '25 °C', '—', '0,79', '—', '%/K'],
      ['Isıl zaman sabiti', 'durgun hava', '—', '30', '—', 's'],
    ],
    package: [
      ['Kılıf', 'SOD70 (2 bacaklı, TO-92 benzeri)'],
      ['Bacak aralığı', '2,54 mm'],
      ['İşaret', 'Düz yüzde KTY81 / 110 baskısı'],
    ],
    formulas: [
      { name: 'Direnç–sıcaklık', expr: 'R(T) = R25 · (1 + A·ΔT + B·ΔT²),  ΔT = T − 25 °C', note: 'A = 7,88·10⁻³ /K, B = 1,937·10⁻⁵ /K² (KTY81-1 serisi).' },
      { name: 'Dirençten sıcaklık', expr: 'ΔT = (−A + √(A² − 4B·(1 − R/R25))) / (2B)', note: 'İkinci derece denklemin pozitif kökü.' },
      { name: 'Gerilim bölücü', expr: 'Vçıkış = Vcc · R(T) / (Rseri + R(T))', note: 'Rseri ≈ 2,7 kΩ seçilirse 5 V’ta akım ~1 mA civarında kalır.' },
      { name: 'Öz ısınma', expr: 'ΔTöz = P · Rth = I² · R · Rth', note: 'Durgun havada Rth ≈ 0,4 – 0,5 K/mW mertebesindedir: 1 mA’de ~0,5 °C.' },
    ],
    example: {
      title: '2,7 kΩ bölücüyle Arduino’da sıcaklık okuma',
      given: ['Besleme: 5 V, ADC 10 bit (0 – 1023)', 'Üst direnç: 2,7 kΩ, alt kol: KTY81-110'],
      steps: [
        '25 °C: R = 1000 Ω → Vçıkış = 5 · 1000 / 3700 = 1,351 V → ADC ≈ 277; akım 5 / 3700 = 1,35 mA.',
        '100 °C: R = 1000 · (1 + 0,591 + 0,109) = 1700 Ω → Vçıkış = 5 · 1700 / 4400 = 1,932 V → ADC ≈ 395; akım 1,14 mA.',
        '25 → 100 °C arası ADC farkı ≈ 119 adım: çözünürlük ~0,63 °C/adım. Okunan gerilimden R = 2700 · V / (5 − V) bulunur, sonra ikinci derece formülle T hesaplanır.',
      ],
      result: '25 °C’de A0 ≈ 1,35 V (277), 100 °C’de ≈ 1,93 V (395); ölçüm akımı ~1 – 1,4 mA.',
    },
    code: {
      lang: 'cpp',
      title: 'KTY81-110 ile sıcaklık (2,7 kΩ bölücü, A0)',
      src: `// 5V -- 2,7 kOhm -- A0 -- KTY81-110 -- GND
const float RSERI = 2700.0;
const float A = 7.88e-3, B = 1.937e-5;
void setup() { Serial.begin(9600); }
void loop() {
  float v = analogRead(A0) * 5.0 / 1023.0;
  float r = RSERI * v / (5.0 - v);              // sensör direnci
  float k = 1.0 - r / 1000.0;                   // R25 = 1000 ohm
  float dT = (-A + sqrt(A * A - 4 * B * k)) / (2 * B);
  Serial.print("Sicaklik: ");
  Serial.println(25.0 + dT);
  delay(500);
}`,
    },
    test: [
      'Multimetreyle oda sıcaklığında (~20 – 25 °C) ölç: 960 – 1000 Ω arası okunmalı.',
      'Sensörü parmaklarınla tut: direnç birkaç saniyede ~1080 – 1100 Ω’a (≈ 33 °C) yükselmeli.',
      'Ölçüm iki yönde de yaklaşık aynı olmalı; açık devre (OL) ya da birkaç Ω okunursa sensör bozuktur.',
    ],
    trouble: [
      ['Okunan sıcaklık gerçekten birkaç derece yüksek', 'Ölçüm akımı büyük (öz ısınma): seri direnci büyüt ya da yalnız ölçerken besle.'],
      ['Sıcaklık arttıkça değer azalıyor', 'Sensör bölücünün üst koluna bağlanmış ya da kodda NTC formülü kullanılıyor: KTY81 PTC’dir, bağlantıyı/formülü düzelt.'],
      ['Okuma ±1 – 2 °C oynuyor', 'ADC gürültüsü: birkaç ölçümün ortalamasını al, A0–GND arasına 100 nF koy, AREF olarak daha düşük referans kullan.'],
      ['Uzun kabloda sabit hata', 'Kablo direnci sensöre eklenir (ör. 10 m × 2 × 0,08 Ω = 1,6 Ω ≈ 0,2 °C); gerekirse yazılımda düzelt.'],
    ],
    equiv: [
      ['KTY81-210 (2 kΩ)', 'Aynı eğri, iki kat direnç; aynı akımda iki kat sinyal.'],
      ['PT1000 (platin)', 'Daha doğru ve kararlı (IEC 60751), daha pahalı; katsayısı %0,385/K.'],
      ['NTC 10 kΩ (B = 3950)', 'Daha ucuz ve hassas ama çok doğrusal değil; Steinhart–Hart denklemi gerekir.'],
      ['LM35 / DS18B20', 'Hazır kalibre çıkış (10 mV/°C ya da dijital); bölücü ve formül gerekmez.'],
    ],
    sim: 'Simülatör KTY81-110’u sıcaklık kaydırıcısına bağlı bir direnç olarak çözer: R(T) = 1000·(1 + 7,88·10⁻³·ΔT + 1,937·10⁻⁵·ΔT²), −55 … +150 °C. 100 °C üstünde gerçek eğri hafifçe düzleşir; formül 150 °C’de tablodan ≈ %3 yüksek değer verir. Tolerans açıksa R25 ±%1 sapar. Akım 3 mA’i aşarsa öz ısınma, 10 mA’i aşarsa sınır uyarısı verilir; öz ısınmanın okumaya etkisi ve ısıl zaman sabiti modellenmez.',
  },
  filmcap: {
    overview: [
      'MKT (metalize polyester) film kondansatör, iki ince polyetilen tereftalat (PET) film şeridinin üzerine buharla çöktürülmüş alüminyum tabakalarla sarılıp dikdörtgen bir epoksi kutuya yerleştirilmesiyle yapılır. Kutupsuzdur, kapasitesi gerilim ve sıcaklıkla çok az değişir ve seramik kondansatörlere göre çok daha düşük kayıp ve mikrofonik etki gösterir. Bu yüzden ses devrelerinde kuplaj, aktif filtre, RC zamanlama ve osilatör devrelerinde tercih edilir.',
      'Metalize yapının önemli bir özelliği kendi kendini onarmasıdır: dielektrikte küçük bir delinme olduğunda o noktadaki ince metal tabaka anlık akımla buharlaşır ve kısa devre kalmaz; kondansatör çok az kapasite kaybıyla çalışmaya devam eder. Simülatördeki model 100 nF, 220 nF, 470 nF ve 1 µF değerlerini, 63 V ve 100 V DC dayanma gerilimlerini içerir; bacak aralığı 5 mm’dir (breadboard’da iki delik).',
      'Gövdedeki kod kapasiteyi pikofarad cinsinden üç haneyle verir: 104 = 10 × 10⁴ pF = 100 nF, 474 = 470 nF, 105 = 1 µF. Ardından gelen harf toleransı (J = ±%5, K = ±%10), sayı gerilimi gösterir (104J63). MKT kondansatörler şebeke hattına doğrudan bağlanmaz: bunun için güvenlik onaylı X2/Y2 sınıfı kondansatörler kullanılır.',
    ],
    absmax: [
      ['Anma gerilimi (DC)', '63 V ya da 100 V (seçilen model)'],
      ['AC gerilim (50 Hz)', '≈ 40 V RMS (63 V tip) · 63 V RMS (100 V tip)'],
      ['Çalışma sıcaklığı', '−55 … +100 °C'],
      ['Gerilim yükselme hızı (dV/dt)', '≈ 20 – 30 V/µs (5 mm aralık)'],
    ],
    elec: [
      ['Kapasite toleransı', '1 kHz, 20 °C', '—', '±5 / ±10', '—', '%'],
      ['Kayıp faktörü tan δ', '1 kHz', '—', '0,5', '0,8', '%'],
      ['Yalıtım direnci', 'C ≤ 0,33 µF, 100 V', '30 000', '—', '—', 'MΩ'],
      ['Zaman sabiti (R·C)', 'C > 0,33 µF', '10 000', '—', '—', 's'],
      ['Sıcaklık katsayısı', '—', '—', '+400', '—', 'ppm/°C'],
    ],
    package: [
      ['Kılıf', 'Dikdörtgen epoksi kutu, uzunluk 7,2 mm'],
      ['Kalınlık × yükseklik', '2,5 × 6,5 mm (100 nF/63 V) … 5,5 × 11,5 mm (1 µF/100 V)'],
      ['Bacak aralığı', '5 mm (breadboard’da 5,08 mm)'],
    ],
    formulas: [
      { name: 'Reaktans', expr: 'Xc = 1 / (2π · f · C)', note: '100 nF, 1 kHz’de ≈ 1,59 kΩ.' },
      { name: 'Zaman sabiti', expr: 'τ = R · C;  V(t) = V0 · (1 − e^(−t/τ))', note: 't = τ’da son değerin %63’ü.' },
      { name: 'RC kesim frekansı', expr: 'fc = 1 / (2π · R · C)', note: 'Kuplaj (yüksek geçiren) ve alçak geçiren filtrelerde −3 dB noktası.' },
      { name: 'Depolanan enerji', expr: 'E = ½ · C · V²', note: '1 µF, 50 V → 1,25 mJ.' },
    ],
    example: {
      title: 'Ses girişine kuplaj kondansatörü seçmek',
      given: ['Yükseltecin giriş direnci: 10 kΩ', 'En düşük geçmesi gereken frekans: 20 Hz', 'Sinyal: ±5 V, DC kayma 12 V’a kadar'],
      steps: [
        '1 µF ile: fc = 1 / (2π · 10 kΩ · 1 µF) ≈ 15,9 Hz (20 Hz’in altında, uygun).',
        '470 nF ile: fc ≈ 33,9 Hz — bas sesler zayıflar, yetersiz.',
        'Gerilim: 12 V DC + 5 V tepe = 17 V; 63 V’luk MKT yeterli pay bırakır.',
      ],
      result: '1 µF / 63 V MKT (105J63) → kesim ≈ 16 Hz.',
    },
    test: [
      'Kapasite ölçer ya da multimetrenin kapasite kademesiyle ölç: okunan değer tolerans içinde olmalı (104J: 95 – 105 nF).',
      'Ω kademesinde: ilk anda kısa bir şarj görülür, sonra sonsuz (OL) okunmalı. Sabit bir direnç değeri kaçağı gösterir.',
      'Kutunun çatlak, şişkin ya da yanık olmadığını gözle kontrol et.',
    ],
    trouble: [
      ['Filtre kesim frekansı hesaptan farklı', 'Seçilen değer ±%5 – 10 saptı ya da devre direnci beklenenden farklı; kapasiteyi ölç, hesabı gerçek değerle yenile.'],
      ['Ses devresinde bas sesler zayıf', 'Kuplaj kondansatörü küçük: fc = 1/(2πRC) giriş direncine göre 20 Hz’in altında olmalı.'],
      ['Kondansatör ısınıyor', 'Yüksek frekanslı büyük AC akım (anahtarlamalı devre) ya da şebeke gerilimi: MKP (polipropilen) veya X2 sınıfı kullan.'],
      ['Gerilim zamanla değişen RC zamanlayıcı', 'Seramik (X7R/Y5V) yerine MKT kullanılmalı; MKT kapasitesi gerilimle değişmez.'],
    ],
    equiv: [
      ['MKP (polipropilen)', 'Daha düşük kayıp, yüksek akım ve dV/dt; snubber ve hassas filtreler için. Daha büyük gövde.'],
      ['Seramik X7R / C0G', 'Çok küçük ve ucuz; X7R gerilim ve sıcaklıkla kapasite kaybeder, C0G kararlıdır ama küçük değerlerde.'],
      ['X2 güvenlik kondansatörü', '230 V AC hattına bağlanabilen onaylı film kondansatör.'],
    ],
    sim: 'Simülatör film kondansatörü ideal kapasite olarak çözer (i = C·dV/dt, Gear-2 ayrıklaştırma); DC anlık çözümde açık devredir. Tolerans açıksa değer ±%5/±%10 içinde sapar. Uçlardaki gerilim dayanma gerilimini aşarsa uyarı verilir ama parça patlamaz (metalize film kendini onarır). Eşdeğer seri direnç (ESR), kaçak akım, endüktans ve kendi kendini onarma kaybı modellenmez.',
  },
  shunt: {
    overview: [
      'Akım ölçme direnci (şönt), ölçülecek akımın yoluna seri konan çok küçük değerli ve hassas bir dirençtir. Üzerinde düşen gerilim Ohm yasasıyla akıma çevrilir: 0,1 Ω’luk şöntten 1 A geçerse 100 mV, 0,01 Ω’luk şöntten 10 A geçerse yine 100 mV düşer. Bu küçük gerilim bir op-amp, INA219/INA226 gibi akım izleme entegresi ya da doğrudan ADC ile okunur.',
      'Şönt seçiminde iki hedef çatışır: direnç büyükse sinyal büyük ve kolay ölçülür, ama devreden daha çok gerilim ve güç çalınır (I²·R). Direnç küçükse kayıp azdır, sinyal küçüldüğü için yükselteç ve ofset hataları önem kazanır. Şöntler bu yüzden ±%1 ya da daha iyi toleranslı, düşük sıcaklık katsayılı malzemelerden (metal film, manganin, metal şerit) yapılır ve gücü 1 – 3 W gibi değerlerdedir.',
      'Miliohm seviyesinde breadboard teması, kablo ve lehim dirençleri şöntün kendisiyle aynı büyüklüktedir. Doğru ölçüm için gerilim, direnç gövdesine en yakın noktadan ayrı iki uçla alınır (Kelvin ya da dört telli bağlantı). Ölçüm genellikle GND tarafında (düşük taraf) yapılır; yüksek tarafta ölçüm için ortak mod gerilimine dayanıklı akım yükselteci gerekir.',
    ],
    absmax: [
      ['Anma gücü (70 °C)', '1 W / 2 W / 3 W (seçilen model)'],
      ['En büyük sürekli akım', '√(P / R): 0,1 Ω 2 W → 4,5 A'],
      ['Kısa süreli aşırı yük', '5 × anma gücü, 5 s'],
      ['Çalışma sıcaklığı', '−55 … +155 °C'],
    ],
    elec: [
      ['Direnç toleransı', '25 °C', '—', '±1', '—', '%'],
      ['Sıcaklık katsayısı (metal film)', '20 … 70 °C', '−300', '—', '+300', 'ppm/°C'],
      ['Sıcaklık katsayısı (manganin şerit)', '20 … 60 °C', '−50', '—', '+50', 'ppm/°C'],
      ['Isıl EMK (bakıra karşı)', '—', '—', '< 3', '—', 'µV/°C'],
      ['Güç düşürme başlangıcı', '—', '—', '70', '—', '°C'],
    ],
    package: [
      ['Gövde (1 W / 2 W / 3 W)', 'Ø4,5 × 11 mm / Ø5 × 15,5 mm / Ø6,5 × 17,5 mm (yaklaşık)'],
      ['Bacak', 'Ø0,8 mm kalaylı bakır'],
      ['Breadboard aralığı', '20,3 mm (8 delik) yatık montaj'],
      ['Baskı', 'R100 F = 0,1 Ω ±%1; R010 = 0,01 Ω'],
    ],
    formulas: [
      { name: 'Akım', expr: 'I = Vşönt / R', note: '0,1 Ω’da 1 mV = 10 mA.' },
      { name: 'Kayıp güç', expr: 'P = I² · R', note: 'Anma gücünün en çok yarısında çalıştır.' },
      { name: 'Yükselteç kazancı', expr: 'G = Vadc,max / (Imax · R);  eviren olmayan: G = 1 + Rf / Rg', note: 'Op-amp çıkışı ADC aralığını doldursun.' },
      { name: 'Çözünürlük', expr: 'ΔI = (Vref / 2ⁿ) / (G · R)', note: '10 bit, 5 V, G = 18,4, R = 0,1 Ω → ≈ 2,65 mA/adım.' },
    ],
    example: {
      title: '0 – 2,5 A motor akımını Arduino ile ölçmek',
      given: ['Şönt: 0,1 Ω ±%1, 1 W, düşük tarafta (motor ile GND arasında)', 'En büyük akım: 2,5 A', 'ADC: 10 bit, 5 V referans'],
      steps: [
        'Şönt gerilimi: 2,5 A · 0,1 Ω = 250 mV; güç P = 2,5² · 0,1 = 0,625 W (1 W yeterli, 2 W daha serin çalışır).',
        'Kazanç: 4,6 V hedef / 0,25 V ≈ 18,4 → eviren olmayan yükselteçte Rf = 82 kΩ, Rg = 4,7 kΩ: G = 1 + 82 / 4,7 ≈ 18,45 → 2,5 A’de 4,61 V.',
        'Çözünürlük: (5 / 1023) / (18,45 · 0,1) ≈ 2,65 mA/adım. Raydan raya op-amp (MCP6002) kullan ki 0 A’de çıkış 0 V’a inebilsin.',
      ],
      result: '0,1 Ω şönt + ×18,45 yükselteç → 0 – 2,5 A için 0 – 4,61 V, ~2,7 mA çözünürlük.',
    },
    code: {
      lang: 'cpp',
      title: 'Şönt + yükselteç ile akım okuma',
      src: `// Şönt (0,1 ohm) gerilimi x18,45 yükseltilip A0'a
const float RSONT = 0.1;
const float KAZANC = 18.45;
void setup() { Serial.begin(9600); }
void loop() {
  long top = 0;
  for (int i = 0; i < 16; i++) top += analogRead(A0);   // 16 ölçüm ortalaması
  float v = (top / 16.0) * 5.0 / 1023.0;
  float akim = v / KAZANC / RSONT;                        // amper
  Serial.print("Akim (A): ");
  Serial.println(akim, 3);
  delay(200);
}`,
    },
    test: [
      'Multimetrenin Ω kademesi 0,1 Ω’u doğru ölçemez (prob direnci ~0,2 Ω). Bilinen bir akım geçirip (ör. 1 A) mV kademesinde gerilimi ölç: 0,1 Ω’da 99 – 101 mV beklenir.',
      'Probları bacakların gövdeye en yakın noktasına değdir; kablo uçlarından ölçmek sonucu büyütür.',
      'Yük altında birkaç dakika çalıştırıp gövde sıcaklığını kontrol et: elle tutulamayacak kadar ısınıyorsa güç payı yetersiz.',
    ],
    trouble: [
      ['Ölçülen akım beklenenden %10 – 50 büyük', 'Gerilim şönt bacaklarından değil kablolardan/breadboard’dan alınıyor; Kelvin bağlantısı yap (ölçüm tellerini doğrudan bacaklara lehimle).'],
      ['Sıfır akımda ölçüm 0 değil', 'Op-amp ofset gerilimi ya da tek beslemeli op-amp çıkışı 0 V’a inemiyor: raydan raya op-amp kullan, yazılımda sıfır ayarı yap.'],
      ['Okuma ısındıkça kayıyor', 'Şönt anma gücüne yakın çalışıyor; daha yüksek güçlü ya da düşük sıcaklık katsayılı (manganin) şönt seç.'],
      ['Motor tam güç alamıyor', 'Şönt üzerinde çok gerilim düşüyor: 0,01 Ω’a geç ve kazancı 10 kat artır.'],
    ],
    equiv: [
      ['SMD metal şerit (2512, WSL)', 'mΩ değerleri, Kelvin pedleri, 1 – 3 W; PCB tasarımlarında standart.'],
      ['INA219 / INA226 modülü', 'Şönt + programlanabilir yükselteç + ADC + I²C tek kartta; doğrudan akım/güç verir.'],
      ['ACS712 (Hall etkili)', 'Yalıtımlı ölçüm, şönt kaybı neredeyse yok; daha gürültülü ve ofsetli.'],
      ['Panel ampermetre şöntü (75 mV)', 'Büyük akımlar (10 – 500 A) için cıvatalı manganin bloklar.'],
    ],
    sim: 'Simülatör şöntü ideal doğrusal direnç olarak çözer; raporda üzerindeki gerilim mV cinsinden de verilir. Tolerans açıksa değer ±%1 içinde sapar. Harcanan güç anma gücünü aşınca uyarı verilir ve ısıl model sürekli aşırı yükte parçayı yakabilir. Sıcaklık katsayısı (ısınınca direncin kayması), ısıl EMK, bacak/temas dirençleri ve endüktans modellenmez; simülatörde kablolar neredeyse sıfır dirençli olduğu için Kelvin bağlantısı hatası görülmez.',
  },
  jfet: {
    overview: [
      'JFET (eklem alan etkili transistör), akımı bir yarı iletken kanaldan geçiren ve bu kanalın genişliğini kapı gerilimiyle denetleyen transistördür. N kanallı JFET’te N tipi kanalın iki yanında P tipi kapı bölgeleri bulunur; kapı–kanal eklemi ters kutuplandıkça tükenim bölgeleri genişler ve kanal daralır. Vgs = 0 V’ta kanal tam açıktır ve en büyük akım (Idss) akar; Vgs, kısılma gerilimi Vp’ye (Vgs(off)) indiğinde kanal tamamen kapanır. Bu yüzden JFET normalde iletendir (tükenim tipi).',
      'Doyum bölgesinde akaç akımı Shockley kare yasasına uyar: Id = Idss·(1 − Vgs/Vp)². Kapı ters kutuplu bir diyot olduğundan kapı akımı pikoamper seviyesindedir; bu da JFET’i mikrofon, gitar manyetiği ve pH elektrodu gibi yüksek empedanslı kaynakların ön yükselteci için ideal yapar. Kapı kaynağa bağlanırsa (Vgs = 0) iki bacaklı bir sabit akım kaynağı (≈ Idss) elde edilir; küçük Vds’de ise gerilim kontrollü bir direnç gibi davranır.',
      'Aynı tip numarası içinde bile Idss ve Vp çok değişir (2N5457: Idss 1 – 5 mA, Vp −0,5 … −6 V); tasarımlar bu yayılmaya dayanıklı yapılır ya da parçalar ölçülerek seçilir. Simülatörde üç model vardır: J201 (Idss ≈ 0,6 mA, Vp ≈ −0,8 V, düşük gürültülü ses ön yükselteci), 2N5457 (≈ 3 mA, −1,8 V, genel amaçlı) ve BF245B (≈ 10 mA, −2,5 V, VHF). Bacak sırası üreticiye göre değişebilir; kullanmadan önce datasheet’e bak.',
    ],
    absmax: [
      ['Akaç–kaynak gerilimi Vds', 'J201: 40 V · 2N5457: 25 V · BF245B: 30 V'],
      ['Kapı–kaynak ters gerilimi Vgs', '−40 V (J201) · −25 V (2N5457) · −30 V (BF245B)'],
      ['İleri kapı akımı', '10 mA'],
      ['Güç kaybı (25 °C)', '≈ 300 – 350 mW'],
      ['Eklem sıcaklığı', '150 °C'],
    ],
    elec: [
      ['Idss (J201)', 'Vds = 20 V, Vgs = 0', '0,2', '0,6', '1,0', 'mA'],
      ['Vgs(off) (J201)', 'Vds = 20 V, Id = 10 nA', '−0,3', '−0,8', '−1,5', 'V'],
      ['Idss (2N5457)', 'Vds = 15 V, Vgs = 0', '1', '3', '5', 'mA'],
      ['Vgs(off) (2N5457)', 'Vds = 15 V, Id = 10 nA', '−0,5', '—', '−6', 'V'],
      ['Idss (BF245B)', 'Vds = 15 V, Vgs = 0', '6', '10', '15', 'mA'],
      ['Kapı kaçak akımı Igss', 'Vgs = −15 V', '—', '—', '1', 'nA'],
      ['İleri geçiş iletkenliği gfs (2N5457)', 'Vgs = 0, 1 kHz', '1', '—', '5', 'mS'],
    ],
    package: [
      ['Kılıf', 'TO-92'],
      ['Bacaklar (düz yüz önde)', 'J201 / 2N5457: D – S – G (BF245 gibi bazı tiplerde farklı)'],
      ['Bacak aralığı', '1,27 mm (gövdede), breadboard’a 2,54 mm açılarak'],
    ],
    formulas: [
      { name: 'Shockley (doyum)', expr: 'Id = Idss · (1 − Vgs / Vp)²', note: '|Vds| > Vgs − Vp olduğunda geçerli.' },
      { name: 'Omik bölge', expr: 'Id = (2·Idss / Vp²) · ((Vgs − Vp)·Vds − Vds² / 2)', note: 'Küçük Vds’de gerilim kontrollü direnç: Rds ≈ Vp² / (2·Idss·(Vgs − Vp)).' },
      { name: 'Geçiş iletkenliği', expr: 'gm = (2·Idss / |Vp|) · (1 − Vgs / Vp)', note: 'Vgs = 0’da gm0 = 2·Idss / |Vp|.' },
      { name: 'Kendinden kutuplama', expr: 'Vgs = −Id · Rs  →  Rs = |Vp| · (1 − √(Id / Idss)) / Id', note: 'Kapı direnciyle GND’ye, kaynak direnci Rs.' },
      { name: 'Ortak kaynak kazancı', expr: 'Av ≈ −gm · Rd', note: 'Rs kondansatörle köprülendiğinde.' },
    ],
    example: {
      title: '2N5457 ile 1 mA’de kendinden kutuplamalı ortak kaynak yükselteci',
      given: ['Besleme: 12 V', 'Idss = 3 mA, Vp = −1,8 V (tipik)', 'İstenen Id = 1 mA, Rd = 4,7 kΩ'],
      steps: [
        'Vgs = Vp · (1 − √(Id/Idss)) = −1,8 · (1 − √(1/3)) = −0,761 V.',
        'Rs = 0,761 V / 1 mA ≈ 761 Ω → standart 750 Ω seçilir; kapı 1 MΩ ile GND’ye.',
        'gm = (2 · 3 mA / 1,8 V) · (1 − 0,761/1,8) ≈ 1,92 mS; Rs 47 µF ile köprülenirse Av ≈ −gm · Rd = −1,92 mS · 4,7 kΩ ≈ −9,0.',
        'Akaç gerilimi: VD = 12 − 1 mA · 4,7 kΩ = 7,3 V; Vds = 7,3 − 0,76 ≈ 6,5 V > Vgs − Vp → doyumda.',
      ],
      result: 'Rs = 750 Ω, Rd = 4,7 kΩ → Id ≈ 1 mA, kazanç ≈ −9, giriş direnci ≈ 1 MΩ.',
    },
    test: [
      'Diyot kademesinde G → S ve G → D (kırmızı prob G’de) ~0,6 – 0,7 V okunmalı; ters yönde OL.',
      'D – S arası Ω kademesinde, kapı boştayken iki yönde de düşük direnç (yüzlerce Ω) okunur: JFET normalde iletendir.',
      'Kapıya parmakla dokunup çekince D–S direnci değişebilir (kapı yükü). Kapı S’ye kısa, D’ye 9 V + 1 kΩ: akım ≈ Idss olmalı.',
    ],
    trouble: [
      ['Akım hiç kesilmiyor', 'Kapı GND’ye göre yeterince eksi değil: N kanallı JFET’i kesmek için Vgs ≤ Vp gerekir (ör. −2 V). Pozitif kapı ile kesilmez.'],
      ['Kapıdan akım çekiliyor, giriş direnci düşük', 'Kapı–kaynak eklemi ileri kutuplanmış (Vgs > +0,5 V). Kutuplamayı düzelt, kapıya seri direnç koy.'],
      ['Aynı devre farklı JFET’lerle farklı çalışıyor', 'Idss ve Vp yayılımı büyük: Rs’i trimpotla ayarla ya da parçaları ölçüp seç.'],
      ['Bacak sırası tutmuyor', 'TO-92 JFET’lerde D–S–G sırası üreticiye göre değişir; datasheet’e bak, diyot testiyle G’yi bul (G’den iki yöne de diyot görülür).'],
    ],
    equiv: [
      ['2N3819 / MPF102', 'Klasik genel amaçlı N kanallı JFET’ler, Idss 2 – 20 mA.'],
      ['J310', 'VHF/UHF ve düşük gürültülü RF yükselteç.'],
      ['LSK170 / 2SK170', 'Çok düşük gürültülü ses ön yükselteci (MC/mikrofon).'],
      ['N-MOSFET (2N7000)', 'Normalde kesik, kapı yalıtımlı; anahtarlamada JFET yerine daha uygundur.'],
    ],
    sim: 'Simülatör JFET’i kare yasası (Shockley) modeliyle çözer: Vgs ≤ Vp’de kesim, |Vds| < Vgs − Vp’de omik bölge, üstünde doyum; kanal uzunluk modülasyonu λ = 0,01 /V. Model simetriktir (D ve S yer değiştirince akım yön değiştirir). Kapı–kaynak ve kapı–akaç eklemleri diyot olarak eklenmiştir; kapı ileri kutuplanırsa, Vds sınırı ya da güç aşılırsa uyarı verilir, ısıl model aşırı güçte parçayı yakabilir. Modeller tipik Idss/Vp değerlerini kullanır; parça yayılımı, kapı sızıntısı, kapasiteler ve gürültü modellenmez.',
  },
  diac: {
    overview: [
      'Diyak (DIAC, diode for alternating current), kapısı olmayan, iki yönde de aynı biçimde davranan bir tetikleme elemanıdır. Uçlarındaki gerilim kırılma gerilimi VBO’nun (DB3’te 32 V) altındayken yalnızca birkaç mikroamper sızdırır; gerilim VBO’ya ulaşınca çığ çoğalmasıyla aniden iletime geçer ve üzerindeki gerilim en az 5 V geri düşer. Bu negatif direnç davranışı, bir kondansatörde biriken enerjinin kısa ve keskin bir akım darbesi olarak boşaltılmasını sağlar.',
      'En bilinen kullanımı triyaklı faz kontrollü lamba dimmerleridir: bir RC devresi her yarım periyotta kondansatörü şarj eder; kondansatör gerilimi 32 V’a ulaşınca DB3 iletime geçip triyağın kapısına tetik darbesi gönderir. Potansiyometreyle RC süresi değiştirilerek tetikleme açısı, dolayısıyla lambanın parlaklığı ayarlanır. Simetrik yapısı sayesinde pozitif ve negatif yarım periyotlarda aynı açıda tetikler; ayrıca ucuz elektronik balastlarda ve basit gevşemeli osilatörlerde de kullanılır.',
      'DB3 cam DO-35 kılıftadır ve kutupsuzdur (bant işareti önemsizdir). Daha yüksek tetik gerilimi gereken uygulamalar için DB4 (≈ 40 V) bulunur. Diyak sürekli akım taşımak için yapılmamıştır; yalnızca kısa darbelerde 2 A’e dayanır, ortalama gücü ~150 mW mertebesindedir.',
    ],
    absmax: [
      ['Tekrarlayan tepe akımı ITRM', '2 A (tp = 20 µs, f = 120 Hz)'],
      ['Güç kaybı', '≈ 150 mW'],
      ['Eklem sıcaklığı', '−40 … +125 °C'],
      ['Depolama sıcaklığı', '−40 … +125 °C'],
    ],
    elec: [
      ['Kırılma gerilimi VBO (DB3)', 'C = 22 nF', '28', '32', '36', 'V'],
      ['Kırılma simetrisi |+VBO| − |−VBO|', 'C = 22 nF', '—', '—', '3', 'V'],
      ['Dinamik geri dönüş ΔV', 'IBO → IF = 10 mA', '5', '—', '—', 'V'],
      ['Kırılma akımı IBO', 'V = VBO', '—', '—', '50', 'µA'],
      ['Kaçak akım IB', 'V = 0,5 · VBO', '—', '—', '10', 'µA'],
      ['Çıkış darbe tepe akımı', 'C = 0,1 µF, R = 20 Ω', '0,3', '—', '—', 'A'],
    ],
    package: [
      ['Kılıf', 'DO-35 cam, Ø1,9 × 4 mm'],
      ['Bacak', 'Ø0,5 mm eksenel'],
      ['Yön', 'Kutupsuz (bant anlamsız)'],
    ],
    formulas: [
      { name: 'Kondansatör şarj süresi', expr: 't = R·C · ln((Vs − V0) / (Vs − VBO))', note: 'V0: başlangıç gerilimi; Vs: besleme.' },
      { name: 'Gevşemeli osilatör frekansı', expr: 'f ≈ 1 / (R·C · ln((Vs − Von) / (Vs − VBO)))', note: 'Von ≈ VBO − ΔV: boşalmanın bittiği gerilim (boşalma süresi ihmal).' },
      { name: 'Osilasyon koşulu', expr: '(Vs − Von) / R < IH', note: 'Şarj direncinden gelen akım iletimi sürdüremeyecek kadar küçük olmalı.' },
      { name: 'Darbe enerjisi', expr: 'E = ½ · C · (VBO² − Von²)', note: 'Her ateşlemede kapıya aktarılan enerji.' },
    ],
    example: {
      title: 'DB3 ile 50 V gevşemeli osilatör',
      given: ['Besleme: 50 V DC', 'Şarj direnci: 100 kΩ, kondansatör: 1 µF', 'DB3: VBO = 32 V, iletimde gerilim ≈ 26 V’a iner'],
      steps: [
        'Zaman sabiti: τ = 100 kΩ · 1 µF = 0,1 s.',
        'Şarj (26 → 32 V): t = 0,1 · ln((50 − 26) / (50 − 32)) = 0,1 · ln(24/18) ≈ 28,8 ms.',
        'Boşalma 100 Ω üzerinden mikrosaniyeler sürer: f ≈ 1 / 28,8 ms ≈ 35 Hz.',
        'Kontrol: iletimdeki tutma akımı (50 − 26) / 100 kΩ = 0,24 mA; diyağı açık tutmaya yetmez, devre salınır.',
      ],
      result: 'Kondansatör gerilimi 26 – 32 V arasında testere dişi, ≈ 35 Hz.',
    },
    test: [
      'Multimetre diyot ve Ω kademesinde iki yönde de OL göstermeli (kırılma 32 V, ölçü gerilimi yetmez).',
      '40 – 50 V DC kaynaktan 100 kΩ üzerinden besle, uçlarını ölç: 28 – 36 V arası sabit/titreşen değer okunur.',
      'Kaynağın kutbunu ters çevir: aynı mutlak değer (±3 V içinde) okunmalı.',
    ],
    trouble: [
      ['Diyak hiç tetiklenmiyor', 'Kondansatör gerilimi VBO’ya ulaşmıyor: besleme 32 V’tan yüksek olmalı, RC sabiti yarım periyottan kısa olmalı (dimmerde potu küçült).'],
      ['Sürekli iletimde kalıyor ve ısınıyor', 'Şarj direnci çok küçük: iletim akımı tutma akımının üstünde kalıyor. Seri direnci büyüt.'],
      ['Dimmer bir yarım periyotta farklı yanıyor (titreme)', 'VBO simetrisi bozuk ya da ikinci RC (çift RC) yok; histerezisi azaltmak için çift RC kullan.'],
      ['Triyak tetiklenmiyor', 'Diyak darbesi kapıya yetmiyor: tetik kondansatörünü 47 – 100 nF yap, kapı yolunu kısalt.'],
    ],
    equiv: [
      ['DB4 (40 V) / DB6 (≈ 60 V)', 'Daha yüksek tetik gerilimi.'],
      ['SIDAC (K1050)', 'Yüksek akımlı, 100 V üstü kırılmalı tek parça tetik/anahtar.'],
      ['Optotriyak (MOC3021)', 'Mikrodenetleyiciden yalıtımlı triyak tetikleme; dijital kontrolde diyak yerine.'],
      ['İki seri zener + SCR', 'Ayarlanabilir eşikli ayrık tetikleme devresi.'],
    ],
    sim: 'Simülatör diyağı iki durumlu bir eleman olarak çözer: kapalıyken 10 nS’lik sızıntı; |V| kırılma gerilimini (DB3: 32 V, DB4: 40 V) aşınca iletime geçer ve iki yönde, kırılmanın 6 V altında dirsek yapan 10 Ω’luk yumuşak bir eğriyle akım taşır; akım 1 mA’in altına düşünce söner. Böylece RC gevşemeli osilatör ve dimmer tetiklemesi gerçekçi görünür. VBO yayılımı (28 – 36 V), simetri farkı, anahtarlama süresi ve sıcaklık etkisi modellenmez; 2 A darbe ve sürekli güç için uyarı verilir.',
  },
  bicolorled: {
    overview: [
      'İki renkli LED, aynı 5 mm’lik süt beyazı (difüz) gövdede iki LED çipi taşır: bir kırmızı (~625 nm) ve bir yeşil (~570 nm). İki bacaklı türde çipler ters paralel bağlıdır: A ucu B’ye göre pozitifken akım kırmızı çipten, B ucu pozitifken yeşil çipten geçer. Böylece tek bir parça ve tek bir seri dirençle iki ayrı durum (hazır/hata, şarj oluyor/doldu, açık/kapalı) gösterilebilir.',
      'Bir mikrodenetleyicide LED iki pin arasına (seri dirençle) bağlanır: pinlerden biri HIGH, öbürü LOW yapılarak renk seçilir, ikisi aynı seviyedeyse LED söner. İki yön saniyede yüzlerce kez değiştirilirse göz iki rengi karıştırır ve turuncu/sarı görür; doluluk oranı değiştirilerek tonu kırmızıdan yeşile kaydırmak mümkündür. AC ile beslendiğinde her iki çip sırayla yanar; bu yüzden AC varlık göstergesi olarak da kullanılır.',
      'Üç bacaklı ortak katotlu/ortak anotlu iki renkli LED’ler de vardır; onlarda her renk ayrı pinle sürülür ve iki renk aynı anda tam parlaklıkta yanabilir. Bu parça iki bacaklı ters paralel türdür. Kırmızı ve yeşil çiplerin ileri gerilimleri farklı olduğundan (≈ 1,9 V ve ≈ 2,2 V) aynı dirençle yeşil biraz daha az akım çeker.',
    ],
    absmax: [
      ['İleri akım (her çip, sürekli)', '30 mA'],
      ['Tepe ileri akım (1/10 doluluk, 0,1 ms)', '100 mA'],
      ['Ters gerilim', 'Ters paralel yapıda karşı çipin ileri gerilimiyle sınırlı (~2 V)'],
      ['Güç kaybı (her çip)', '≈ 75 mW'],
      ['Çalışma sıcaklığı', '−40 … +85 °C'],
    ],
    elec: [
      ['İleri gerilim (kırmızı)', 'IF = 20 mA', '1,8', '1,9', '2,5', 'V'],
      ['İleri gerilim (yeşil)', 'IF = 20 mA', '1,9', '2,2', '2,6', 'V'],
      ['Tepe dalga boyu (kırmızı)', 'IF = 20 mA', '—', '625', '—', 'nm'],
      ['Tepe dalga boyu (yeşil)', 'IF = 20 mA', '—', '570', '—', 'nm'],
      ['Işık şiddeti (difüz)', 'IF = 20 mA', '20', '40', '—', 'mcd'],
      ['Görüş açısı (2θ½)', '—', '—', '60', '—', '°'],
    ],
    package: [
      ['Kılıf', 'T-1¾ (5 mm), süt beyazı difüz epoksi'],
      ['Bacaklar', '2 adet, 2,54 mm; uzun bacak çoğunlukla kırmızı anodu (A)'],
      ['Flanş', 'Düz kenar yeşil anodu (B) tarafını gösterir (üreticiye göre değişir)'],
    ],
    formulas: [
      { name: 'Seri direnç', expr: 'R = (Vbesleme − Vf) / IF', note: 'İki renk için ortak direnç: büyük Vf’li (yeşil) renge göre değil, akımı fazla olan kırmızıya göre seç.' },
      { name: 'Renk akımları', expr: 'Ikırmızı = (V − 1,9) / R,  Iyeşil = (V − 2,2) / R', note: 'Aynı dirençte yeşil biraz daha sönük kalır.' },
      { name: 'Karışık renk (PWM)', expr: 'Iort,kırmızı = D · Ik,  Iort,yeşil = (1 − D) · Iy', note: 'D: kırmızı yönündeki süre oranı; D ≈ 0,5 turuncu/sarı.' },
    ],
    example: {
      title: 'Arduino D8–D9 arasına iki renkli LED',
      given: ['Pin gerilimi: 5 V (HIGH), 0 V (LOW)', 'Hedef akım: ~15 mA', 'Vf: kırmızı 1,9 V, yeşil 2,2 V'],
      steps: [
        'Direnç: R = (5 − 1,9) / 0,015 ≈ 207 Ω → standart 220 Ω.',
        'Kırmızı (D8 = HIGH, D9 = LOW): I = (5 − 1,9) / 220 ≈ 14,1 mA.',
        'Yeşil (D8 = LOW, D9 = HIGH): I = (5 − 2,2) / 220 ≈ 12,7 mA; ikisi de pin sınırının (20 mA) altında.',
      ],
      result: '220 Ω ile kırmızı ≈ 14 mA, yeşil ≈ 13 mA; iki pin aynı seviyedeyken LED söner.',
    },
    code: {
      lang: 'cpp',
      title: 'Kırmızı – yeşil – turuncu (hızlı yön değiştirme)',
      src: `// LED (220 ohm ile) D8 ve D9 arasında: A ucu D8 tarafında
void renk(int a, int b) { digitalWrite(8, a); digitalWrite(9, b); }
void setup() { pinMode(8, OUTPUT); pinMode(9, OUTPUT); }
void loop() {
  renk(HIGH, LOW); delay(1000);          // kırmızı
  renk(LOW, HIGH); delay(1000);          // yeşil
  for (int i = 0; i < 250; i++) {        // turuncu: yön hızla değişir
    renk(HIGH, LOW); delay(2);
    renk(LOW, HIGH); delay(2);
  }
  renk(LOW, LOW); delay(500);            // sönük
}`,
    },
    test: [
      'Multimetre diyot kademesinde: kırmızı prob A’da ~1,8 V ve kırmızı ışıma; problar ters çevrilince ~2,0 V ve yeşil ışıma görülmeli.',
      '5 V + 220 Ω ile iki yönde de dene: biri kırmızı, biri yeşil yanmalı.',
      'Tek yönde hiç ışık yoksa o renkteki çip kopmuştur; iki yön de iletiyor ama ışık yoksa yanmıştır.',
    ],
    trouble: [
      ['Yalnız bir renk yanıyor', 'Pinlerden biri hep aynı seviyede ya da yön değişmiyor; iki pini de OUTPUT yap, karşıt seviyeler ver.'],
      ['Turuncu yerine titreyen kırmızı/yeşil görülüyor', 'Yön değiştirme çok yavaş: periyodu 10 ms’nin altına indir.'],
      ['LED yandı', 'Seri direnç yok ya da çok küçük; her yönde akım 20 mA civarında olmalı.'],
      ['Yeşil kırmızıdan sönük', 'Normal: Vf farkı ve göz duyarlılığı farkı. Yeşil süresini PWM ile uzatarak dengele.'],
    ],
    equiv: [
      ['3 bacaklı iki renkli LED (ortak katot)', 'Her renk ayrı pinle, iki renk aynı anda tam parlaklıkta yanabilir.'],
      ['RGB LED', 'Üç renk, her rengin karışımı; 4 bacak ve 3 direnç gerekir.'],
      ['İki ayrı LED (ters paralel)', 'Aynı devre, iki gövde; renk konumları ayrı görünür.'],
    ],
    sim: 'Simülatör iki renkli LED’i A→B kırmızı (Vf ≈ 1,9 V) ve B→A yeşil (Vf ≈ 2,2 V) olmak üzere ters paralel iki LED diyodu olarak çözer. Her çipin akımı ayrı raporlanır ve 3B modelde renk ile parlaklığı belirler; PWM fazları ortalandığı için hızlı yön değişiminde iki renk karışıp turuncu/sarı görünür. Bir çipten 25 mA üstü uyarı, 40 mA üstü yanma olayı üretilir (Değiştir ile yenilenir). Dalga boyu sıcaklık kayması ve ışık şiddeti doğrusal olmayışı modellenmez.',
  },
  flashled: {
    overview: [
      'Flaşör LED (kendiliğinden yanıp sönen LED), normal bir 5 mm LED gövdesinin içinde, LED çipinin yanında küçük bir CMOS osilatör ve anahtar entegresi barındırır. Besleme verildiği anda entegre LED akımını yaklaşık %50 doluluklu bir kare dalgayla açıp kapatmaya başlar; yanıp sönme frekansı tipik olarak 1,5 – 3 Hz’dir. Böylece mikrodenetleyici, 555 ya da RC osilatör kullanmadan yalnızca bir direnç ve pille uyarı ışığı yapılabilir.',
      'Şeffaf lensli olanlarda içerideki ikinci küçük siyah çip (osilatör) gözle görülebilir. Entegre çok az akım çeker ve LED’in ileri gerilimine birkaç yüz milivolt ekler; bu yüzden yanarken LED uçlarında normal LED’den biraz yüksek (kırmızıda ≈ 2,5 V) gerilim ölçülür. Akımı sınırlamak için seri direnç yine gereklidir; bazı türlerin içinde direnç bulunur ve doğrudan 5 V ya da 9 – 12 V ile çalışır.',
      'Flaşör LED, normal bir LED ile seri bağlanırsa onun akımını da kestiği için ikisini birlikte yakıp söndürür. Paralel bağlanan bir direnç ya da buzzer üzerinde de LED’in ritmiyle değişen bir akım oluşur; bu basit hile maket ve oyuncaklarda sık kullanılır. Hassas zamanlama için uygun değildir: frekans besleme gerilimi ve sıcaklıkla birkaç on yüzde değişebilir.',
    ],
    absmax: [
      ['İleri akım (sürekli, yanarken)', '30 mA'],
      ['Uçlardaki en yüksek gerilim (dirençsiz tip)', '≈ 5 – 6 V'],
      ['Ters gerilim', '5 V'],
      ['Çalışma sıcaklığı', '−20 … +70 °C'],
    ],
    elec: [
      ['Yanıp sönme frekansı', 'V = 3 – 5 V', '1,3', '2', '3', 'Hz'],
      ['Doluluk oranı', '—', '—', '50', '—', '%'],
      ['İleri gerilim (yanarken, kırmızı)', 'IF = 20 mA', '—', '2,5', '3', 'V'],
      ['Sönükken akım', 'V = 3 V', '—', '0,2', '—', 'mA'],
      ['Işık şiddeti (şeffaf lens)', 'IF = 20 mA', '—', '1000', '—', 'mcd'],
    ],
    package: [
      ['Kılıf', 'T-1¾ (5 mm), şeffaf renksiz ya da renkli lens'],
      ['Bacaklar', 'Uzun: anot (+), kısa: katot (−), 2,54 mm'],
      ['İç yapı', 'LED çipi + CMOS osilatör çipi, ortak çerçeve'],
    ],
    formulas: [
      { name: 'Seri direnç', expr: 'R = (Vbesleme − Vf,flaşör) / IF', note: 'Vf,flaşör ≈ Vf,LED + 0,6 V (kırmızıda ≈ 2,5 V).' },
      { name: 'Ortalama akım', expr: 'Iort ≈ D · IF + (1 − D) · Iq', note: 'D ≈ 0,5; Iq sönükken çekilen ~0,2 mA.' },
      { name: 'Pil ömrü', expr: 't ≈ Kapasite / Iort', note: '9 V pil ≈ 500 mAh.' },
    ],
    example: {
      title: '9 V pille uyarı ışığı',
      given: ['Besleme: 9 V pil (≈ 500 mAh)', 'Kırmızı flaşör LED, yanarken Vf ≈ 2,5 V', 'Hedef akım: 15 mA'],
      steps: [
        'R = (9 − 2,5) / 0,015 ≈ 433 Ω → standart 470 Ω.',
        'Yanarken akım: (9 − 2,5) / 470 ≈ 13,8 mA; %50 dolulukla ortalama ≈ 6,9 mA.',
        'Pil ömrü: 500 mAh / 6,9 mA ≈ 72 saat (yaklaşık 3 gün).',
      ],
      result: '470 Ω seri dirençle ~14 mA tepe, ~7 mA ortalama; 9 V pil yaklaşık 3 gün yeter.',
    },
    test: [
      '5 V ve 220 Ω ile besle: 1,5 – 3 Hz’de yanıp sönmeli.',
      'Multimetre diyot kademesi entegre yüzünden yanıltıcı olabilir (LED sönük ya da tek tük yanıp söner); güvenilir test besleyerek yapılır.',
      'Seri bağlı ampermetre ile bak: akım yanarken ~15 mA, sönükken birkaç yüz µA arasında gidip gelmeli.',
    ],
    trouble: [
      ['Sürekli yanıyor, yanıp sönmüyor', 'Çoğu zaman normal LED takılmıştır (lens içinde ikinci çip var mı bak) ya da besleme çok düşük/aşırı dalgalı.'],
      ['Hiç yanmıyor', 'Ters takılmış ya da besleme 3 V’un altında; uzun bacak + tarafına.'],
      ['Frekans beklenenden farklı', 'Normal: frekans besleme ve sıcaklıkla değişir. Kesin zaman için 555 ya da mikrodenetleyici kullan.'],
      ['Seri bağlı ikinci LED sönük yanıyor', 'Flaşör sönükken bile ~0,2 mA akıtır; ikinci LED’e paralel 10 kΩ koy.'],
    ],
    equiv: [
      ['Normal LED + NE555', 'Frekans ve doluluk ayarlanabilir; daha çok parça.'],
      ['RGB yavaş renk değiştiren LED', 'Aynı fikir, içinde renk geçiş entegresi var.'],
      ['Arduino + LED (Blink)', 'Yazılımla istenen desen; mikrodenetleyici gerekir.'],
    ],
    sim: 'Simülatör flaşör LED’i zamana bağlı iki durumlu bir eleman olarak çözer: yanık yarı periyotta ileri gerilimi seçilen rengin Vf’sinden 0,6 V yüksek bir LED diyodu, sönük yarı periyotta ~0,2 mA çeken osilatör yükü. Faz simülasyon saatinden hesaplanır (%50 doluluk, 1,5 / 2 / 3 Hz); 3B modelde parlaklık ve ışıma LED akımıyla değişir. 25 mA üstü uyarı, 40 mA üstü yanma olayı üretilir. Frekansın gerilim/sıcaklıkla kayması, en düşük çalışma gerilimi ve dahili dirençli türler modellenmez.',
  },
  ssr: {
    overview: [
      'Katı hal rölesi (SSR, solid state relay), mekanik kontak yerine yarı iletken anahtar kullanan bir röledir. Fotek SSR-25DA tipinde giriş tarafında bir IR LED ve sabit akım devresi, çıkış tarafında optotriyak ve güç triyakı bulunur: girişe 3 – 32 V DC uygulanınca LED yanar, ışık yalıtım bariyerini geçip optotriyağı, o da güç triyakını tetikler. Giriş ile çıkış arasında birkaç kilovoltluk optik yalıtım vardır; bir Arduino pini yaklaşık 7,5 mA giriş akımıyla 230 V AC yükü doğrudan anahtarlayabilir.',
      'DA harfleri “DC giriş, AC çıkış” anlamına gelir. Çıkış bir triyak olduğundan yalnızca AC yük anahtarlanır: triyak bir kez tetiklendikten sonra akım sıfırdan geçene kadar iletimde kalır. Giriş sinyali kesilince yük en geç bir sonraki sıfır geçişinde (50 Hz’de ≤ 10 ms) söner; DC yükte ise akım hiç sıfırlanmadığı için röle açık kalır. Sıfır geçişli tipler açılmayı da şebeke gerilimi sıfıra yakınken yapar; böylece akım ani sıçramaz, ark ve elektromanyetik parazit oluşmaz.',
      'Mekanik röleye göre sessizdir, kontak aşınması olmadığı için milyonlarca kez anahtarlanabilir ve PID sıcaklık denetimi gibi sık açma-kapama uygulamalarına uygundur. Bedeli ısıdır: iletimde triyak üzerinde ~1,2 – 1,6 V düşer ve her amper yaklaşık 1,2 W ısı demektir; 25 A anma değeri yalnızca uygun soğutucuyla geçerlidir. Kapalıyken çıkıştaki RC söndürücüden mA seviyesinde kaçak akım geçer.',
    ],
    absmax: [
      ['Giriş gerilimi', '3 – 32 V DC'],
      ['Yük gerilimi', '24 – 380 V AC (47 – 63 Hz)'],
      ['Yük akımı', '25 A (uygun soğutucuyla)'],
      ['Ani akım (tek darbe, 10 ms)', '≈ 250 A'],
      ['Yalıtım gerilimi (giriş–çıkış)', '≈ 2,5 kV AC'],
      ['Çalışma sıcaklığı', '−30 … +80 °C'],
    ],
    elec: [
      ['Giriş akımı', 'Vgiriş = 12 V', '—', '7,5', '—', 'mA'],
      ['Çekme gerilimi', '—', '—', '—', '3', 'V DC'],
      ['Bırakma gerilimi', '—', '1', '—', '—', 'V DC'],
      ['İletim gerilim düşümü', 'yük akımında', '—', '1,2', '1,6', 'V'],
      ['Kapalı durum kaçağı', '380 V AC', '—', '—', '2', 'mA'],
      ['Açılma / kapanma süresi', '50 Hz', '—', '—', '10', 'ms'],
      ['Sıfır geçiş penceresi', '—', '—', '±15', '—', 'V'],
    ],
    package: [
      ['Gövde', '≈ 62,5 × 45 × 23 mm, alüminyum taban'],
      ['Montaj', '2 × Ø4,5 mm delik, 47,6 mm aralık'],
      ['Uçlar', 'M3,5 vida: 1–2 yük (AC), 3 (+) ve 4 (−) giriş'],
      ['Gösterge', 'Giriş LED’i (kırmızı)'],
    ],
    formulas: [
      { name: 'Yük akımı', expr: 'I = P / V', note: '1000 W, 230 V → 4,35 A.' },
      { name: 'SSR ısı kaybı', expr: 'Pkayıp ≈ Vdüşüm · I ≈ 1,2 V · I', note: 'Isıyı soğutucuya iletmek için termal macun kullan.' },
      { name: 'Soğutucu ısıl direnci', expr: 'Rth ≤ (Tkasa,maks − Tortam) / Pkayıp − Rth(kasa–soğutucu)', note: 'Tkasa,maks ≈ 80 °C.' },
      { name: 'Tepe gerilim', expr: 'Vtepe = √2 · VRMS', note: '230 V → 325 V; söndürücü/varistör ≥ 400 V seçilir.' },
    ],
    example: {
      title: '1000 W ısıtıcıyı Arduino ile SSR-25DA üzerinden sürmek',
      given: ['Yük: 1000 W rezistans, 230 V AC', 'Ortam 40 °C, kasa en çok 80 °C', 'Kontrol: Arduino D7 (5 V, 20 mA’e kadar)'],
      steps: [
        'Yük akımı: I = 1000 / 230 ≈ 4,35 A (25 A anma değerinin çok altında).',
        'SSR kaybı: P ≈ 1,2 V · 4,35 A ≈ 5,2 W — soğutucusuz gövde bunu atamaz.',
        'Toplam ısıl direnç: (80 − 40) / 5,2 ≈ 7,7 °C/W; kasa–soğutucu ~0,3 °C/W düşülünce ≤ 7 °C/W’lık soğutucu gerekir.',
        'Giriş: D7 → 3 (+), GND → 4 (−); giriş akımı ~7,5 mA, pin için güvenli. Yavaş PWM (1 s periyot) ile güç oransal ayarlanabilir.',
      ],
      result: '≤ 7 °C/W soğutucu + termal macun; Arduino pini doğrudan sürer, ısıtıcı ~4,35 A çeker.',
    },
    code: {
      lang: 'cpp',
      title: 'Yavaş PWM ile ısıtıcı gücü (SSR, sıfır geçişli)',
      src: `// SSR girişi: D7 -> 3 (+), GND -> 4 (-)
const int SSR_PIN = 7;
const unsigned long PERIYOT = 1000;   // ms; sıfır geçişli SSR için yavaş PWM
int guc = 30;                          // yüzde
void setup() { pinMode(SSR_PIN, OUTPUT); }
void loop() {
  unsigned long t = millis() % PERIYOT;
  digitalWrite(SSR_PIN, t < PERIYOT * guc / 100 ? HIGH : LOW);
}`,
    },
    test: [
      'Girişe 5 – 12 V ver: üstteki LED yanmalı; giriş akımını ölç (≈ 5 – 10 mA).',
      'Çıkışı multimetreyle (Ω) ölçmek yanıltıcıdır: triyak DC ile test edilemez. Bunun yerine küçük bir akkor lamba ve 24 V AC trafo ile dene.',
      'Giriş yokken lamba sönük olmalı; giriş verilince en geç 10 ms’de tam yanmalı, giriş kesilince sönmeli.',
    ],
    trouble: [
      ['Giriş kesildiği halde yük çalışmaya devam ediyor', 'Yük DC (triyak sönmez) ya da SSR çıkışı kısa devre arızası yapmış. DC için SSR-DD (MOSFET çıkışlı) kullan.'],
      ['Kapalıyken LED lamba sönük yanıyor / titriyor', 'RC söndürücü kaçağı (~1 – 2 mA): lambaya paralel 47 – 100 kΩ, 1 W direnç ya da küçük bir kondansatör ekle.'],
      ['SSR çok ısınıyor, bir süre sonra bozuluyor', 'Soğutucu yok ya da yetersiz: her amper ~1,2 W. Termal macun ve uygun soğutucu kullan, akımı %50 pay bırakacak şekilde seç.'],
      ['Arduino ile tetiklenmiyor', '3 (+) ve 4 (−) ters bağlanmış ya da GND ortak değil; girişte en az 3 V olmalı.'],
      ['Motor/trafo yükünde açılmada sorun', 'Endüktif yükte sıfır geçişli SSR akımın gecikmesi yüzünden sorun çıkarabilir: varistör ekle, rastgele açılmalı (random) SSR düşün.'],
    ],
    equiv: [
      ['Mekanik röle modülü (SRD-05VDC)', 'AC ve DC yük, ısınmaz; gürültülü, kontak ömrü ~100 000 çevrim.'],
      ['SSR-25DD / MOSFET modülü', 'DC yükler için katı hal anahtar.'],
      ['MOC3041 + BT136 (ayrık)', 'Aynı devre kendi kartında; düşük akımlarda ucuz ve küçük.'],
      ['SSR-25AA', 'AC kontrol girişli (90 – 250 V AC) tür.'],
    ],
    sim: 'Simülatör SSR girişini ~1,8 V üstünde artan, 7,5 mA’e doyan sabit akım devresi olarak çözer; 2,4 V’ta çeker, 1 V’ta bırakır. Çıkış, kapalıyken 5 µS’lik söndürücü kaçağı, açıkken iki yönlü ~1,2 V düşümlü triyaktır. Sıfır geçiş: komut varken çıkış gerilimi ±15 V içindeyken ya da işaret değiştirdiğinde açılır; komut kalkınca akım 20 mA’in altına düşünce (sıfır geçişte) söner. DC yükte söndürülemeyip açık kalınca, girişte 32 V aşılınca ve 25 A tepe aşılınca uyarı verilir. Isınma, soğutucu, açılma gecikmesi ve ani akım dayanımı modellenmez.',
  },
  keyswitch: {
    overview: [
      'Mekanik klavye anahtarı, her tuşun altında bağımsız bir yay ve kontak mekanizması bulunan, Cherry MX standardıyla yaygınlaşmış anahtardır. Gövdenin ortasındaki artı (+) kesitli sap (stem) aşağı basıldığında, onun yan tarafındaki plastik kol iki altın kaplı kontak yaprağını serbest bırakır ve yapraklar birleşir; anahtar yaklaşık 2 mm’de (basma noktası) kapanır, toplam yol 4 mm’dir. Bırakıldığında yay sapı geri iter ve kontak açılır. Tuş kapağı (keycap) sapın üstündeki artı yuvaya geçer.',
      'Anahtarlar hissiyatlarına göre renk koduyla ayrılır: kırmızı (doğrusal, yaklaşık 45 cN, tümseksiz), kahverengi (hissedilir tümsekli, ~45 cN basma kuvveti) ve mavi (tümsek + duyulur tık sesi, ~50 cN). Elektriksel olarak hepsi aynıdır: tek kutup, normalde açık (SPST-NO) bir kontak. PCB’ye iki metal bacakla lehimlenir; ortadaki plastik direk ve iki yan pim yalnızca hizalama içindir.',
      'Klavyelerde tuşlar satır–sütun matrisine bağlanır ve mikrodenetleyici satırları sırayla tarar; birden çok tuşa aynı anda basıldığında hayalet tuş oluşmaması için her anahtara seri bir diyot (1N4148) konur. Mekanik kontaklar birkaç milisaniye sıçrar (bounce), bu yüzden yazılımda 5 ms civarında sıçrama giderme gerekir. Kontaklar sinyal düzeyi için tasarlanmıştır: en çok 12 V ve 10 mA.',
    ],
    absmax: [
      ['Anahtarlama gerilimi', '12 V AC/DC'],
      ['Anahtarlama akımı', '10 mA'],
      ['Yalıtım direnci', '≥ 100 MΩ (100 V DC)'],
      ['Çalışma sıcaklığı', '−40 … +85 °C'],
    ],
    elec: [
      ['Kontak direnci', 'yeni', '—', '—', '200', 'mΩ'],
      ['Sıçrama süresi', 'basma/bırakma', '—', '—', '5', 'ms'],
      ['Basma noktası', '—', '1,6', '2', '2,4', 'mm'],
      ['Toplam yol', '—', '—', '4', '—', 'mm'],
      ['Basma kuvveti (kırmızı)', 'basma noktasında', '—', '45', '—', 'cN'],
      ['Mekanik ömür', '—', '50', '100', '—', 'milyon basış'],
    ],
    package: [
      ['Gövde', '15,6 × 15,6 mm flanş, 14 × 14 mm plaka deliği'],
      ['Yükseklik', '≈ 11,6 mm (PCB üstü, sap dahil)'],
      ['Bacaklar', '2 metal pin: (−3,81; −2,54) ve (+2,54; −5,08) mm, gövde merkezine göre'],
      ['Tuş aralığı', '19,05 mm (1 u)'],
    ],
    formulas: [
      { name: 'Pull-up akımı', expr: 'I = Vcc / Rpullup', note: 'INPUT_PULLUP (≈ 20 – 50 kΩ) ile 5 V’ta ~0,1 – 0,25 mA.' },
      { name: 'Matris pin sayısı', expr: 'Pin = satır + sütun;  tuş = satır · sütun', note: '8 × 8 = 64 tuş için 16 pin.' },
      { name: 'Tarama süresi', expr: 'ttarama = satır · (tyerleşme + tokuma)', note: '1 ms altında tutulursa gecikme hissedilmez.' },
    ],
    example: {
      title: '4 × 4 makro tuş takımı',
      given: ['16 anahtar, Arduino Uno', 'Satırlar: D2 – D5 (OUTPUT), sütunlar: D6 – D9 (INPUT_PULLUP)', 'Her anahtara seri 1N4148'],
      steps: [
        'Pin sayısı: 4 + 4 = 8 pin ile 16 tuş okunur.',
        'Kontak akımı: 5 V / ~35 kΩ (dahili pull-up) ≈ 0,14 mA — 10 mA sınırının çok altında.',
        'Tarama: her satır sırayla LOW yapılır, LOW okunan sütun basılı tuşu verir; 5 ms içinde iki kez aynı okunursa basış kabul edilir (sıçrama giderme).',
      ],
      result: '8 pin, 16 tuş; tuş başına ~0,14 mA ve 5 ms debounce.',
    },
    code: {
      lang: 'cpp',
      title: 'Tek tuş, INPUT_PULLUP ve sıçrama giderme',
      src: `// Anahtar D2 ile GND arasında
const int TUS = 2;
int sonOkuma = HIGH, durum = HIGH;
unsigned long sonDegisim = 0;
void setup() { pinMode(TUS, INPUT_PULLUP); pinMode(13, OUTPUT); Serial.begin(9600); }
void loop() {
  int okuma = digitalRead(TUS);
  if (okuma != sonOkuma) sonDegisim = millis();
  if (millis() - sonDegisim > 5 && okuma != durum) {
    durum = okuma;
    if (durum == LOW) Serial.println("Tusa basildi");
  }
  sonOkuma = okuma;
  digitalWrite(13, durum == LOW ? HIGH : LOW);
}`,
    },
    test: [
      'Multimetreyi süreklilik (bip) kademesine al, probları iki bacağa değdir: basınca bip, bırakınca sessiz olmalı.',
      'Basılıyken direnç < 0,2 Ω olmalı; yüksek ya da dalgalı okuma kirli/oksitlenmiş kontak demektir.',
      'Tuşa yavaşça bas: kapanma yolun yaklaşık yarısında (≈ 2 mm) olmalı.',
    ],
    trouble: [
      ['Bir basışta birden çok karakter geliyor', 'Kontak sıçraması: 5 ms debounce ekle.'],
      ['Matriste olmayan tuşlar da basılı görünüyor (hayalet)', 'Seri diyotlar eksik; her anahtara 1N4148 koy (katot satır tarafına).'],
      ['Tuş hiç algılanmıyor', 'Pin INPUT_PULLUP değil (boşta) ya da bacaklardan biri lehimsiz; sürekliliği ölç.'],
      ['Tuş kapağı sallanıyor ya da takılıyor', 'Kapak sapı tam oturmamış ya da plaka deliği 14 mm’den büyük; kapağı düz bastırarak tak.'],
    ],
    equiv: [
      ['Gateron / Kailh MX uyumlu', 'Aynı bacak ve kapak yapısı; fiyat ve his farkı.'],
      ['Kailh Choc (alçak profil)', 'Daha ince klavyeler; farklı kapak ve bacak düzeni.'],
      ['6 × 6 mm tact buton', 'Çok ucuz, kısa yol; klavye hissi yok.'],
      ['Hot-swap soket (Kailh)', 'Anahtarı lehimsiz takıp çıkarmak için PCB soketi.'],
    ],
    sim: 'Simülatör klavye anahtarını basılıyken 1 mΩ’luk kapalı kontak, bırakılıyken açık devre olarak çözer (normal buton gibi; sahnede basılı tutarak kullanılır). 10 mA üstü kontak akımında uyarı verilir. Anahtar tipi (kırmızı/kahverengi/mavi) ve tuş kapağı yalnız 3B görünümü değiştirir; kuvvet, basma noktası, tık sesi ve kontak sıçraması modellenmez — yazılımdaki debounce gerçek devrede yine gereklidir.',
  },
  rotswitch: {
    overview: [
      'Döner seçici anahtar, bir mile bağlı hareketli kontağın, çevresine dizilmiş sabit kontaklardan birini ortak uca bağladığı çok konumlu bir anahtardır. Bu parça 1 kutup 4 konumludur (1K4P, İngilizcesi 1P4T): ortak uç C, milin konumuna göre 1, 2, 3 ya da 4 numaralı uca bağlanır. Mil, içteki yaylı bilye ve yuvalar sayesinde 30°’lik net kademelerle döner; her kademede “tık” hissedilir.',
      'Kontak yapısı genellikle “kopmadan önce açılır” (break-before-make) türüdür: mil döndürülürken eski bağlantı kesilir, kısa bir an hiçbir uç bağlı değildir, sonra yenisi kapanır. Bu, iki kaynağın birbirine kısa devre olmasını önler ama o kısa anda girişin boşta kalmasına yol açar; mikrodenetleyici girişlerinde pull-up ya da pull-down ile tanımlı seviye sağlanmalıdır. Çok kutuplu türler (2K6P, 4K3P) aynı milde birden çok bağımsız seçici taşır.',
      'Ölçü aletlerinin kademe anahtarı, ses cihazlarında kaynak ve ton seçimi, dirençleri sırayla seçerek LED parlaklığı ya da yükselteç kazancı ayarı tipik kullanımlardır. Mikrodenetleyiciyle her konum ayrı bir dijital pine bağlanabilir ya da konumlar bir direnç merdiveninin farklı noktalarına bağlanıp ortak uç tek bir analog girişten okunabilir. Mil üzerindeki durdurma halkasıyla kullanılabilir konum sayısı azaltılabilir.',
    ],
    absmax: [
      ['Kontak akımı', '≈ 0,15 – 0,3 A (125 V AC)'],
      ['Anahtarlama gerilimi', '≈ 125 V AC / 30 V DC'],
      ['Yalıtım direnci', '≥ 100 MΩ (500 V DC)'],
      ['Çalışma sıcaklığı', '−20 … +70 °C'],
    ],
    elec: [
      ['Kontak direnci', 'yeni', '—', '—', '50', 'mΩ'],
      ['Kademe açısı', '—', '—', '30', '—', '°'],
      ['Döndürme momenti', '—', '—', '≈ 1,5', '—', 'kgf·cm'],
      ['Mekanik ömür', '—', '10 000', '—', '—', 'kademe'],
      ['Geçişte açık kalma süresi', 'elle çevirme', '—', '≈ 5 – 20', '—', 'ms'],
    ],
    package: [
      ['Gövde', '≈ Ø20 mm, 9 mm yükseklik'],
      ['Burç ve mil', 'M9 dişli burç + somun, Ø6 mm mil'],
      ['Bacaklar', 'C arka sırada; 1 – 4 ön sırada 5,08 mm aralıkla'],
    ],
    formulas: [
      { name: 'Direnç merdiveni gerilimi', expr: 'Vk = Vcc · (n − k + 1) / n', note: 'n eşit dirençli merdivende k. konum (k = 1 en üst).' },
      { name: 'ADC karar eşiği', expr: 'Eşik = (ADCk + ADCk+1) / 2', note: 'Komşu konumların ortası; toleranslara karşı güvenli.' },
      { name: 'LED akımı seçimi', expr: 'Ik = (V − Vf) / Rk', note: 'Her konuma farklı direnç bağlanırsa kademeli parlaklık.' },
    ],
    example: {
      title: '4 konumu tek analog pinle okumak',
      given: ['4 × 1 kΩ seri direnç 5 V ile GND arasında; düğümler 5 V, 3,75 V, 2,5 V, 1,25 V', 'Konum 1 – 4 bu düğümlere, C ucu A0’a', 'A0’dan GND’ye 100 kΩ (geçişte boşta kalmasın)'],
      steps: [
        'Beklenen ADC: 5 V → 1023, 3,75 V → 767, 2,5 V → 512, 1,25 V → 256.',
        'Karar eşikleri: (1023 + 767)/2 = 895, (767 + 512)/2 ≈ 640, (512 + 256)/2 = 384.',
        '100 kΩ pull-down, merdivenin en büyük Thevenin direnci (~1 kΩ) yanında ihmal edilebilir (< %1 hata); geçiş anında A0 ≈ 0 V okunur ve yok sayılır.',
      ],
      result: 'ADC > 895 → 1, > 640 → 2, > 384 → 3, > 128 → 4; altında geçiş (yok say).',
    },
    code: {
      lang: 'cpp',
      title: 'Döner anahtar konumu (direnç merdiveni, A0)',
      src: `// Konumlar 5V / 3,75V / 2,5V / 1,25V düğümlerine, C ucu A0'a
int konum() {
  int a = analogRead(A0);
  if (a > 895) return 1;
  if (a > 640) return 2;
  if (a > 384) return 3;
  if (a > 128) return 4;
  return 0;                 // geçiş anı (kopmadan önce açılır)
}
void setup() { Serial.begin(9600); }
void loop() {
  int k = konum();
  if (k) { Serial.print("Konum: "); Serial.println(k); }
  delay(200);
}`,
    },
    test: [
      'Süreklilik kademesinde C ile her numaralı ucu ölç: yalnız seçili konumda bip olmalı.',
      'Mili bir tur çevirirken C–1, C–2… sırasının doğru olduğunu ve iki ucun aynı anda bağlanmadığını kontrol et.',
      'Kapalı kontak direnci < 0,1 Ω olmalı; kademede sallayınca kopma oluyorsa kontak aşınmıştır.',
    ],
    trouble: [
      ['Geçişte rastgele okuma ya da yanlış konum', 'Kopmadan önce açılma anında giriş boşta: pull-up/pull-down ekle, 0 okumasını yok say.'],
      ['Konum numaraları kaymış', 'Durdurma halkası (stop ring) yanlış konumda ya da uçlar karışmış; süreklilikle eşleştir.'],
      ['Kontak cızırtılı (ses devresinde)', 'Oksitlenme: kontak temizleyici sprey kullan, çevirerek dağıt.'],
      ['Analog okuma konumlar arasında kararsız', 'Merdiven dirençleri toleranslı; eşikleri komşu değerlerin ortasına koy, birkaç ölçümün ortalamasını al.'],
    ],
    equiv: [
      ['Döner enkoder (KY-040)', 'Sonsuz döner, konum yazılımda sayılır; mutlak konum vermez.'],
      ['DIP anahtar (4’lü)', 'Konum bitlerle ayarlanır, panel dışı ayarlar için.'],
      ['2K6P / 4K3P döner anahtar', 'Aynı milde birden çok kutup: hem LED hem giriş seçimi gibi.'],
      ['Kollu anahtar (SPDT)', 'Yalnız 2 konum gerekiyorsa daha basit.'],
    ],
    sim: 'Simülatör döner anahtarı ortak uç C ile seçili konumdaki uç arasında 1 mΩ’luk kapalı kontak olarak çözer; diğer uçlar açıktır. Konum özellikler panelinden ya da “Bir kademe çevir” eylemiyle (4’ten sonra 1’e döner) değiştirilir ve 3B modelde düğme 30° adımlarla döner. 0,3 A üstü kontak akımında uyarı verilir. Kopmadan önce açılma anı, kontak sıçraması, kontak direnci değişimi ve mekanik ömür modellenmez.',
  },
  slotopto: {
    overview: [
      'Yarıklı optik algılayıcı (slotted optical switch, photo interrupter), U biçimli siyah bir gövdenin bir kolunda kızılötesi LED, karşı kolunda fototransistör taşıyan iletimli (transmisif) bir sensördür. H21A1 (onsemi/Everlight) ve ITR9608 tipik örneklerdir. Aradaki yaklaşık 3 mm’lik yarık boşken LED’in ışığı fototransistöre ulaşır ve transistör iletir; yarığa opak bir cisim (enkoder diskinin dişi, kâğıt, bir kanat) girince ışık kesilir ve transistör kapanır.',
      'Dört bacaklıdır: LED’in anodu (A) ve katodu (K), fototransistörün kollektörü (C) ve emiteri (E). LED’e seri direnç (5 V’ta 150 – 220 Ω, IF ≈ 15 – 20 mA) bağlanır; transistör genellikle ortak emiterli kullanılır: kollektör bir pull-up dirençle beslemeye, emiter GND’ye bağlanır. Böylece yarık boşken çıkış LOW, cisim varken HIGH olur. Akım aktarım oranı tipik olarak yüzde birkaç ile birkaç on arasındadır (H21A1: IF = 20 mA’de Ic ≥ 1 mA).',
      'Temassız ve hızlı (mikrosaniye mertebesinde) olduğu için motor devri ve hız ölçümü (delikli/dişli enkoder diski), yazıcı ve fotokopide kâğıt algılama, 3D yazıcı ve CNC’lerde sınır (endstop) anahtarı, damla sayacı gibi işlerde kullanılır. Kenarları keskin bir sinyal için çıkış Schmitt tetikli bir girişe (74HC14) ya da mikrodenetleyicinin kesme (interrupt) pinine verilir. Gövdedeki IR penceresi tozlanırsa sinyal zayıflar.',
    ],
    absmax: [
      ['LED ileri akımı (sürekli)', '≈ 50 – 60 mA'],
      ['LED ters gerilimi', '5 V'],
      ['Kollektör–emiter gerilimi VCEO', '30 V'],
      ['Kollektör akımı', '20 mA'],
      ['Toplam güç kaybı', '≈ 150 mW'],
      ['Çalışma sıcaklığı', '−40 … +85 °C'],
    ],
    elec: [
      ['LED ileri gerilimi', 'IF = 20 mA', '—', '1,2', '1,6', 'V'],
      ['Açık yarık kollektör akımı Ic(on)', 'IF = 20 mA, VCE = 5 V', '1', '—', '—', 'mA'],
      ['Karanlık akım ICEO', 'VCE = 10 V, IF = 0', '—', '—', '100', 'nA'],
      ['Doyum gerilimi VCE(sat)', 'IF = 30 mA, Ic = 1,8 mA', '—', '—', '0,4', 'V'],
      ['Yükselme / düşme süresi', 'Ic = 2 mA, RL = 100 Ω', '—', '8', '—', 'µs'],
      ['Yarık genişliği', '—', '—', '3,15', '—', 'mm'],
    ],
    package: [
      ['Gövde (H21A1)', '24,5 × 6,3 mm, yükseklik 10,8 mm, siyah plastik'],
      ['Yarık', '3,15 mm genişlik, optik eksen tabandan ~7,5 mm yukarıda'],
      ['Bacaklar', '4 adet; LED kolu: A, K · dedektör kolu: C, E'],
    ],
    formulas: [
      { name: 'LED direnci', expr: 'R = (Vcc − Vf) / IF', note: '5 V, 1,2 V, ~17 mA → 220 Ω.' },
      { name: 'Doyum koşulu', expr: 'Ic(on) > Vcc / Rpullup', note: 'Pull-up akımı, transistörün sağlayabileceği akımdan küçük olmalı.' },
      { name: 'Akım aktarım oranı', expr: 'CTR = Ic / IF', note: 'Yaşlanma ve tozla düşer; tasarımda en az değeri kullan.' },
      { name: 'Darbe frekansı', expr: 'f = n · devir/dk / 60', note: 'n: enkoder diskindeki yarık sayısı.' },
    ],
    example: {
      title: '20 yarıklı diskle motor devri ölçmek',
      given: ['Besleme: 5 V', 'LED direnci: 220 Ω, pull-up: 10 kΩ', 'Motor: ~300 dev/dk, disk 20 yarık'],
      steps: [
        'LED akımı: (5 − 1,2) / 220 ≈ 17,3 mA (sınırın altında, iyi ışık).',
        'Pull-up akımı: 5 V / 10 kΩ = 0,5 mA; CTR’nin en kötü %5’inde bile Ic ≈ 0,05 · 17,3 ≈ 0,86 mA > 0,5 mA → yarık boşken çıkış tam LOW.',
        'Darbe frekansı: f = 20 · 300 / 60 = 100 Hz; Arduino kesmesiyle 1 saniyedeki darbe sayısı 20’ye bölünüp 60 ile çarpılarak dev/dk bulunur.',
      ],
      result: '220 Ω + 10 kΩ ile temiz dijital çıkış; 300 dev/dk’da 100 Hz darbe.',
    },
    code: {
      lang: 'cpp',
      title: 'Enkoder diskiyle devir sayma (kesme)',
      src: `// C -> D2 (10 kOhm pull-up 5V'a), E -> GND; A -> 220 ohm -> 5V, K -> GND
volatile unsigned long darbe = 0;
void say() { darbe++; }
void setup() {
  Serial.begin(9600);
  pinMode(2, INPUT);
  attachInterrupt(digitalPinToInterrupt(2), say, RISING);  // dişin girişi
}
void loop() {
  darbe = 0;
  delay(1000);
  Serial.print("Devir/dk: ");
  Serial.println(darbe * 60 / 20);   // 20 yarıklı disk
}`,
    },
    test: [
      'Diyot kademesinde A → K ~1,1 V okunmalı (IR LED); ters yönde OL.',
      'Devreyi kur ve kollektörü ölç: yarık boşken < 0,4 V, araya kâğıt/plastik koyunca ~5 V olmalı.',
      'Telefon kamerasıyla LED penceresine bak: IR ışık mor/beyaz bir nokta olarak görünür.',
    ],
    trouble: [
      ['Çıkış hep HIGH', 'LED yanmıyor (A/K ters, seri direnç yok/çok büyük) ya da C/E ters bağlanmış.'],
      ['Çıkış hep LOW', 'Cisim IR’ı geçiriyor (ince kâğıt, şeffaf ya da koyu ama IR geçiren plastik) ya da pull-up çok büyük ve karanlık akım/ortam ışığı yetiyor.'],
      ['Yüksek devirde darbe kaçırılıyor', 'Pull-up çok büyük, yükselme süresi uzuyor: 4,7 kΩ’a düşür, Schmitt tetikli giriş kullan.'],
      ['Tek dişte birden çok darbe sayılıyor', 'Yavaş kenar ve gürültü: 74HC14 ile temizle ya da yazılımda kısa bir kilit süresi ekle.'],
    ],
    equiv: [
      ['ITR9608 / TCST2103', 'Aynı ilke, farklı gövde ve yarık ölçüsü.'],
      ['Hazır modül (LM393 karşılaştırıcılı)', 'Eşik ayarlı dijital çıkış ve LED gösterge tek kartta.'],
      ['TCRT5000 (yansımalı)', 'Cisim yarıkta değil yüzeyde: yansıyan ışıkla algılar.'],
      ['Hall sensörü + mıknatıs', 'Toz ve kire karşı daha dayanıklı devir ölçümü.'],
    ],
    sim: 'Simülatör IR LED’i Vf ≈ 1,2 V (20 mA) diyot, fototransistörü LED akımıyla orantılı (CTR = %10) ve VCE ≈ 0,2 V altında doyan bir akım kaynağı olarak çözer; yarıkta cisim varken yalnızca 100 nA karanlık akım akar. Yarık durumu çift tıklamayla ya da özellikler panelinden değiştirilir ve 3B modelde yarıkta gri bir cisim görünür. LED akımı 50 mA’i aşarsa ya da LED ters bağlanıp akım almıyorsa uyarı verilir. Yükselme/düşme süreleri, ortam ışığı, sıcaklık ve CTR yayılımı modellenmez.',
  },
};
