// Anahtarlamalı güç kaynağı entegrelerinin ayrıntılı teknik bilgi kartları. "≈" ile verilen değerler tipiktir;
// kesin sınırlar için kullanılan üreticinin güncel belgesine bakılmalıdır.

export const MORE = {
  lm2575: {
    overview: [
      'LM2575, anahtarlamalı düşürücü (buck) regülatörü beş bacaklı tek kılıfta toplar: güç transistörü, 52 kHz osilatör, 1,23 V referans, hata yükselteci, akım sınırı ve ısıl kapanma içeridedir. Dışarıya yalnız dört parça gerekir: giriş kondansatörü, bobin, yakalama diyodu ve çıkış kondansatörü.',
      'Lineer regülatörle farkı ısıdadır. 12 V’tan 5 V / 1 A üretirken 7805, (12 − 5) × 1 = 7 W ısıtır; LM2575 aynı işi yaklaşık 1,4 W kayıpla yapar ve girişten 1 A değil, yalnız 0,5 A çeker. Bedeli, çıkışta birkaç on milivoltluk 52 kHz dalgalanma ve etrafa yayılan anahtarlama gürültüsüdür.',
      'Sabit gerilimli türlerde bölücü direnç içeridedir; FB doğrudan çıkış kondansatörünün + ucuna bağlanır. Ayarlı türde (ADJ) dışarıdan iki direnç konur. ON/OFF ucu LOW iken çalışır, HIGH yapılınca giriş akımı ≈ 50 µA’e iner; pilli cihazlarda beslemeyi mikrodenetleyiciyle kapatmaya yarar.',
    ],
    absmax: [
      ['Giriş gerilimi', '45 V (LM2575HV: 63 V)'],
      ['ON/OFF ucu', '−0,3 V … VIN'],
      ['OUT ucu, toprağa göre negatif', '−1 V (sürekli)'],
      ['Eklem sıcaklığı', '150 °C (ısıl kapanma korur)'],
    ],
    elec: [
      ['Osilatör frekansı', '25 °C', '47', '52', '58', 'kHz'],
      ['Doyum gerilimi', 'I = 1 A', '—', '0,9', '1,2', 'V'],
      ['Akım sınırı (tepe)', '25 °C', '1,7', '2,2', '3,0', 'A'],
      ['Geri besleme gerilimi (ADJ)', '12 V giriş, 0,2 A', '1,217', '1,23', '1,243', 'V'],
      ['Sükunet akımı', 'FB = 12 V', '—', '5', '10', 'mA'],
      ['Bekleme akımı', 'ON/OFF = 5 V', '—', '50', '200', 'µA'],
    ],
    package: [
      ['Kılıf', 'TO-220-5 (dik, bacaklar iki sıraya bükülü)'],
      ['Gövde', '≈ 10,2 × 9 × 4,5 mm'],
      ['Bacak aralığı', '1,7 mm; bükülünce 2 sıra'],
      ['Diğer kılıflar', 'TO-263-5 (yüzey montaj), DIP-16'],
    ],
    formulas: [
      { name: 'Doluluk oranı', expr: 'D = (Vç + VD) / (Vg − Vsat + VD)', note: 'VD: diyot ≈ 0,4 V, Vsat ≈ 0,9 V.' },
      { name: 'Bobin akımı dalgalanması', expr: 'ΔI = (Vg − Vsat − Vç) · D / (f · L)', note: 'Yük akımının %20 – 40’ı hedeflenir.' },
      { name: 'Çıkış dalgalanması', expr: 'ΔV ≈ ΔI · ESR', note: 'Elektrolitikte kapasite değil ESR baskındır.' },
      { name: 'Ayarlı tür', expr: 'Vç = 1,23 V · (1 + R2 / R1)', note: 'R1 = 1 – 5 kΩ, FB ile GND arasında.' },
      { name: 'Entegredeki kayıp', expr: 'P ≈ Vg · Iq + D · Iyük · Vsat', note: 'Diyot ve bobin kaybı bunun dışında.' },
    ],
    example: {
      title: '12 V → 5 V, 1 A düşürücü için bobin ve ısı hesabı',
      given: ['Vg = 12 V, Vç = 5 V, Iyük = 1 A', 'f = 52 kHz, Vsat = 0,9 V, VD = 0,4 V', 'Bobin L = 330 µH'],
      steps: [
        'D = (5 + 0,4) / (12 − 0,9 + 0,4) = 5,4 / 11,5 ≈ 0,47.',
        'ΔI = (12 − 0,9 − 5) × 0,47 / (52 000 × 330 µ) ≈ 0,167 A; bobin tepe akımı 1 + 0,167/2 ≈ 1,08 A.',
        'P = 12 × 5 mA + 0,47 × 1 × 0,9 ≈ 0,06 + 0,42 = 0,48 W; diyot kaybı ≈ (1 − 0,47) × 0,4 = 0,21 W.',
      ],
      result: '330 µH, en az 1,2 A’lik bobin; entegre ≈ 0,5 W ısınır, küçük soğutucu yeter',
    },
    test: [
      'Beslemeyi akım sınırlı kaynaktan ver (0,3 A sınırla başla), çıkışa 47 Ω / 2 W yük bağla.',
      'Çıkışı ölç: sabit tür ±%4 içinde olmalı. OUT ucunda osiloskopla 52 kHz’lik, ≈ −0,4 V ile Vg − 0,9 V arasında kare dalga görülmeli.',
      'ON/OFF’u 5 V’a çek: çıkış sıfıra inmeli, giriş akımı µA düzeyine düşmeli.',
    ],
    trouble: [
      ['Çıkış 0 V', 'ON/OFF boşta ya da HIGH; GND’ye bağla. Giriş 4,75 V’un altında olabilir.'],
      ['Çıkış giriş gerilimine çıkıyor', 'FB kopuk: entegre “çıkış düşük” sanıp dolulukta en üste çıkar. FB’yi çıkış kondansatörünün + ucuna bağla.'],
      ['Entegre hemen bozuluyor ya da OUT çok negatif', 'Yakalama diyodu ters, kopuk ya da yavaş (1N4007). 1N5819 / 1N5822 tak, katot OUT’a.'],
      ['Yükte çıkış düşüyor, bobin ötüyor', 'Bobin doyuma giriyor: akım değeri yetersiz. Tepe akımı kaldıran bobin seç.'],
      ['Çıkışta büyük dalgalanma', 'Çıkış kondansatörünün ESR’si yüksek ya da eskimiş; düşük ESR’li tak, üstüne 100 nF ekle.'],
    ],
    equiv: [
      ['LM2576', 'Aynı bacaklar, 3 A.'],
      ['LM2596', 'Aynı bacaklar, 3 A ve 150 kHz: bobin daha küçük (hazır mavi modüldeki entegre).'],
      ['MP1584 / LM2675', 'Daha yüksek frekans, küçük kılıf, daha verimli.'],
      ['L7805', 'Lineer; dalgalanmasız ama farkı ısıya çevirir.'],
    ],
    sim: 'Simülatörde iki benzetim vardır. “Hızlı” kipte darbelerin ortalaması çözülür ve gerçek zamanlı akar; “Ayrıntılı” kipte 52 kHz’lik her darbe, açılıp kapandığı ana kilitli adımlarla hesaplanır, zaman yavaş akar. Doyum gerilimi 0,65 V + 0,25 Ω·I, akım sınırı 2,2 A, sükunet akımı 5 mA’dir; çıkış çok düşükken frekans 18 kHz’e iner. İç dengeleme gerçek entegredeki devrenin aynısı değil, benzer hızda bir denetleyicidir. Anahtarlama kayıpları, ısıl kapanma ve kondansatör ESR’si (ayrı direnç koymadıkça) modellenmez.',
  },

  uc3843: {
    overview: [
      'UC3843 ailesi, 1980’lerden beri şebeke adaptörlerinin en yaygın denetleyicisidir. Güç transistörü içinde değildir: dıştaki bir MOSFET’i 1 A tepe akımla sürer, bu yüzden aynı entegre 5 W’lık adaptörden 200 W’lık kaynağa kadar kullanılır.',
      'Çalışma biçimi akım kipidir. Gerilim kipinde hata yükselteci doğrudan darbe genişliğini ayarlar; burada ise her periyottaki TEPE AKIMI ayarlar. Bunun iki yararı vardır: giriş gerilimi değişince düzeltme aynı periyotta yapılır ve her darbede kendiliğinden akım sınırı (ISENSE = 1 V) bulunur.',
      'Dört kardeş iki özellikte ayrılır. 3842 ve 3844, 16 V’ta kalkar: yüksek gerilimden tek dirençle kalkış yapan şebeke kaynakları içindir. 3843 ve 3845, 8,4 V’ta kalkar: 12 V’luk düzenler içindir. 3844 ve 3845’te doluluk %50 ile sınırlıdır; tek anahtarlı ileri (forward) dönüştürücüde trafonun sıfırlanması için gerekir.',
      'Doluluk %50’yi aşınca akım kipinde bir sorun çıkar: bozucu etki her periyotta küçüleceğine büyür ve darbeler bir geniş bir dar olur (alt harmonik salınım). Çaresi, osilatör rampasının küçük bir bölümünü ISENSE’e eklemektir (eğim dengelemesi).',
    ],
    absmax: [
      ['VCC (düşük empedanslı kaynak)', '30 V (içte ≈ 34 V zener)'],
      ['Çıkış akımı', '±1 A (tepe)'],
      ['VFB ve ISENSE girişleri', '−0,3 … 6,3 V'],
      ['Hata yükselteci çıkışının yutma akımı', '10 mA'],
      ['Güç (DIP-8, 25 °C)', '≈ 1 W'],
    ],
    elec: [
      ['UVLO kalkış / kapanış (3843, 3845)', '—', '7,8 / 7,0', '8,4 / 7,6', '9,0 / 8,2', 'V'],
      ['UVLO kalkış / kapanış (3842, 3844)', '—', '14,5 / 8,5', '16 / 10', '17,5 / 11,5', 'V'],
      ['Hata yükselteci referansı', 'COMP = 2,5 V', '2,42', '2,50', '2,58', 'V'],
      ['ISENSE en büyük eşik', 'COMP = 5 V', '0,9', '1,0', '1,1', 'V'],
      ['Kalkış akımı', 'UVLO altında', '—', '0,5', '1', 'mA'],
      ['Çalışma akımı', 'çıkış yüksüz', '—', '11', '17', 'mA'],
    ],
    package: [
      ['Kılıf', 'DIP-8, 0,3" satır aralığı'],
      ['Gövde', '≈ 9,6 × 6,4 × 3,3 mm'],
      ['Bacak aralığı', '2,54 mm'],
      ['Diğer kılıflar', 'SOIC-8, SOIC-14'],
    ],
    formulas: [
      { name: 'Osilatör', expr: 'f ≈ 1,72 / (RT · CT)', note: 'RT > 5 kΩ; 3844/3845’te çıkış frekansı bunun yarısı.' },
      { name: 'Akım algılama direnci', expr: 'RS = 1 V / Itepe,max', note: 'Pratikte 0,8 V ile hesapla, pay kalsın.' },
      { name: 'ISENSE eşiği', expr: 'Vth = (V_COMP − 1,4 V) / 3', note: 'En çok 1 V’ta kırpılır.' },
      { name: 'Çıkış bölücüsü', expr: 'Vç = 2,5 V · (1 + R1 / R2)', note: 'R1 çıkıştan VFB’ye, R2 VFB’den GND’ye.' },
      { name: 'Kapı sürme akımı', expr: 'I = Qg · f', note: 'VCC’den çekilen ek akım.' },
    ],
    example: {
      title: '12 V → 18 V yükselticide frekans ve akım algılama direnci',
      given: ['RT = 10 kΩ, CT = 3,3 nF', 'Vç = 18 V, Iyük = 0,5 A, verim ≈ %93', 'L = 150 µH, D ≈ 0,35'],
      steps: [
        'f ≈ 1,72 / (10 000 × 3,3 n) ≈ 52 kHz.',
        'Giriş akımı ≈ 18 × 0,5 / (12 × 0,93) ≈ 0,81 A; ΔI = 12 × 0,35 / (52 000 × 150 µ) ≈ 0,54 A.',
        'Tepe akım ≈ 0,81 + 0,27 = 1,08 A. RS = 0,15 Ω seçilirse sınır 1 / 0,15 ≈ 6,7 A, çalışmada ISENSE ≈ 0,16 V.',
      ],
      result: 'f ≈ 52 kHz; daha sıkı koruma için RS 0,33 – 0,47 Ω yapılabilir (sınır ≈ 2 – 3 A)',
    },
    test: [
      'Yalnız entegreyi besle (VCC = 12 V, RT = 10 kΩ, CT = 3,3 nF, VFB ve ISENSE GND’de). VREF 5 V olmalı.',
      'RT/CT ucunda ≈ 1,1 – 2,8 V arasında testere, OUT’ta aynı frekansta geniş darbeler görülmeli.',
      'VFB’yi 3 V’a çek: OUT darbeleri kesilmeli. VCC’yi 7 V’a indir: entegre kapanmalı, VREF 0 V’a düşmeli.',
    ],
    trouble: [
      ['Kaynak “tık tık” edip duruyor (hıçkırma)', 'VCC, UVLO’nun altına düşüp yeniden kalkıyor: yardımcı sargı, diyotu ya da VCC kondansatörü bozuk. Önce kondansatörü değiştir.'],
      ['Hiç kalkmıyor, VCC 8 – 16 V’a varmıyor', 'Kalkış direnci açılmış ya da VCC kısa devre. VREF kısa devreyse de aynı belirti olur.'],
      ['Yük altında çıkış düşüyor', 'ISENSE 1 V’a varıyor: RS büyümüş (yanık) ya da çıkış diyodu / kondansatörü bozuk.'],
      ['Darbeler bir geniş bir dar, ötme sesi', 'Alt harmonik salınım: doluluk %50’nin üstünde. Eğim dengelemesi ekle ya da bobini büyüt.'],
      ['MOSFET sık yanıyor', 'Kapı direnci ya da sönümleyici (snubber) bozuk; entegre çıkışını da kontrol et, çoğu zaman birlikte değiştirilir.'],
    ],
    equiv: [
      ['UC3842 / 3844 / 3845', 'Aynı bacaklar; kalkış gerilimi ve en büyük doluluk farklı — birbirinin yerine rastgele takma.'],
      ['UC3843A / B', 'Kalkış akımı daha düşük, boşalma akımı ayarlı; doğrudan yerine geçer.'],
      ['UCC28C43', 'CMOS sürüm, daha az akım, 1 MHz’e kadar.'],
      ['TL494', 'Gerilim kipi, iki çıkışlı; farklı bacaklar.'],
    ],
    sim: 'Simülatör entegreyi gerçek yapısıyla çözer: RT/CT üzerindeki testere devredeki direnç ve kondansatörden oluşur (1,1 – 2,8 V, boşalma 8,3 mA), hata yükselteci 1 MHz’lik tek kutuplu, ISENSE eşiği (V_COMP − 1,4)/3 ile 1 V’ta kırpılıdır; çıkış ±1 A sınırlı ve ≈ VCC − 1,3 V’tur. Adımlar açılıp kapanma anlarına kilitlendiği için darbe genişliği yuvarlanmaz, buna karşılık zaman yavaş akar. MOSFET kapı kapasitesi, yayılma gecikmesi ve açılış sivrileri modellenmez; DC çalışma noktası ve AC analizi bu entegrede anlamlı değildir, geçici hal analizi kullanılmalıdır.',
  },

  tl494: {
    overview: [
      'TL494, bir anahtarlamalı güç kaynağının denetim bölümünde gereken her şeyi içerir: testere osilatör, 5 V referans, iki hata yükselteci, ölü zaman denetimi, PWM karşılaştırıcısı ve iki çıkış transistörü. On yıllarca ATX bilgisayar güç kaynaklarında kullanıldı; bugün de ayarlı laboratuvar kaynaklarının ve 12 V → 220 V eviricilerin gözdesidir.',
      'Denetim gerilim kipidir: CT’deki testere dalga, FEEDBACK ucundaki gerilimle karşılaştırılır. Testere FEEDBACK’ten yüksekken çıkış açıktır; yani FEEDBACK yükseldikçe darbeler DARALIR. Yaklaşık 0,5 V’ta doluluk en büyük, 3,5 V’ta sıfırdır.',
      'İki hata yükselteci FEEDBACK’e diyotlarla bağlıdır: hangisi daha yüksek çıkış verirse o kazanır. Böylece birine çıkış gerilimi, ötekine çıkış akımı verilerek sabit gerilim – sabit akım (CV/CC) kaynağı yapılır.',
      'Çıkış transistörlerinin kollektör ve emetörleri dışarıdadır. OUTPUT CTRL ucu GND’ye bağlanırsa ikisi birlikte (400 mA’e kadar), REF’e bağlanırsa sırayla açılır: push-pull ve yarım köprü için iki faz elde edilir ve her çıkışın frekansı osilatörün yarısı olur.',
    ],
    absmax: [
      ['Besleme VCC', '41 V'],
      ['Yükselteç girişleri', '−0,3 V … VCC + 0,3 V'],
      ['Kollektör gerilimi', '41 V'],
      ['Kollektör akımı', '250 mA (her çıkış)'],
      ['Güç (DIP-16, 25 °C)', '≈ 1 W'],
    ],
    elec: [
      ['Referans gerilimi', 'I = 1 mA', '4,75', '5,0', '5,25', 'V'],
      ['Doluluk (push-pull, çıkış başına)', 'DTC = 0 V', '—', '45', '—', '%'],
      ['Sıfır doluluk eşiği (FEEDBACK)', '—', '—', '4', '4,5', 'V'],
      ['Doyum gerilimi (ortak emetör)', 'IC = 200 mA', '—', '1,1', '1,3', 'V'],
      ['Doyum gerilimi (emetör izleyici)', 'IC = 200 mA', '—', '1,5', '2,5', 'V'],
      ['Bekleme akımı', 'VCC = 15 V', '—', '6', '10', 'mA'],
    ],
    package: [
      ['Kılıf', 'DIP-16, 0,3" satır aralığı'],
      ['Gövde', '≈ 19,3 × 6,4 × 3,3 mm'],
      ['Bacak aralığı', '2,54 mm'],
      ['Diğer kılıflar', 'SOIC-16, TSSOP-16'],
    ],
    formulas: [
      { name: 'Osilatör', expr: 'f ≈ 1,1 / (RT · CT)', note: 'RT 1,8 – 500 kΩ, CT 470 pF – 10 µF.' },
      { name: 'Push-pull çıkış frekansı', expr: 'fç = f / 2', note: 'OUTPUT CTRL = REF iken.' },
      { name: 'Yumuşak kalkış süresi', expr: 't ≈ RSS · CSS · ln(5 / 0,5)', note: 'DTC’ye REF’ten kondansatör, GND’ye direnç.' },
      { name: 'Çıkış gerilimi (bölücü)', expr: 'Vç = Vref,b · (1 + R1 / R2)', note: 'Vref,b: 1IN− ucuna verilen, REF’ten bölünmüş gerilim.' },
    ],
    example: {
      title: '24 V → 12 V düşürücü için osilatör ve bölücü',
      given: ['RT = 12 kΩ, CT = 2,2 nF', 'Referans bölücü: REF’ten 2 × 4,7 kΩ → 2,5 V', 'Bölücü alt direnci R2 = 10 kΩ'],
      steps: [
        'f ≈ 1,1 / (12 000 × 2,2 n) ≈ 41,7 kHz; periyot 24 µs.',
        'R1 = R2 · (Vç / 2,5 − 1) = 10 k × (4,8 − 1) = 38 kΩ (standart 39 kΩ → 12,25 V).',
        'Doluluk ≈ (12 + 0,4) / (24 + 0,4) ≈ 0,51; açık kalma süresi ≈ 12 µs.',
      ],
      result: 'RT = 12 kΩ, CT = 2,2 nF, R1 = 38 kΩ (33 kΩ + 5 kΩ ayarlı direnç)',
    },
    test: [
      'VCC = 12 V, RT = 12 kΩ, CT = 10 nF, DTC ve OUTPUT CTRL GND’de. REF 5 V olmalı, CT’de 0 – 3 V testere görülmeli (≈ 9 kHz).',
      'C1’i 1 kΩ ile VCC’ye, E1’i GND’ye bağla. 1IN+ GND’de, 1IN− REF’te: C1’de geniş darbeler olmalı.',
      'DTC’yi 0’dan 3 V’a yükselt: darbeler daralıp kaybolmalı. OUTPUT CTRL’yi REF’e al: C1 ve C2 sırayla çalışmalı.',
    ],
    trouble: [
      ['Çıkış darbesi yok, REF 5 V var', 'DTC boşta ya da yüksek, FEEDBACK yüksek ya da kullanılmayan yükselteç boşta: 2IN+ GND’ye, 2IN− REF’e bağla.'],
      ['CT’de testere yok', 'RT ya da CT kopuk; RT 1,8 kΩ’dan küçük olmamalı.'],
      ['Çıkış salınıyor, bobin ötüyor', 'Döngü dengelenmemiş: FEEDBACK ile 1IN− arasına R + C koy, kazancı düşür.'],
      ['ATX kaynak açılıp kapanıyor', 'Koruma devresi DTC’yi yükseltiyor: çıkış hatlarında kısa devre ya da şişmiş kondansatör ara.'],
      ['Sürdüğü MOSFET ısınıyor', '200 mA’lik çıkış kapıyı yavaş boşaltıyor; araya totem kutup ya da kapı sürücü ekle.'],
    ],
    equiv: [
      ['KA7500 / µPC494', 'Aynı bacaklar ve değerler; doğrudan yerine geçer.'],
      ['TL594', 'Aynı bacaklar, daha hassas referans ve düşük gerilim kilidi.'],
      ['SG3525', 'Push-pull/yarım köprü için, güçlü totem çıkış; farklı bacaklar.'],
      ['UC3843', 'Akım kipi, tek çıkış.'],
    ],
    sim: 'Simülatör osilatörü devredeki RT ve CT ile çözer (RT ucu 3,5 V, testere 0,05 – 3 V), iki hata yükseltecini 800 kHz’lik tek kutuplu ve diyot VEYA’lı kabul eder; FEEDBACK 0,7 mA ile aşağı çekilir. Çıkış transistörleri 0,7 V + 2 Ω·I ile iletir, OUTPUT CTRL’ye göre birlikte ya da sırayla çalışır. Adımlar testerenin denetim gerilimini kestiği ana kilitlenir, bu yüzden zaman yavaş akar. Transistörlerin yükselme/düşme süreleri ve sıcaklık etkisi modellenmez; DC çalışma noktası ve AC analizi yerine geçici hal analizi kullanılmalıdır.',
  },

  mc34063: {
    overview: [
      'MC34063A, birkaç yüz miliamperlik DC-DC dönüştürücülerin en ucuz yoludur. Tek entegreyle üç düzen kurulur: düşürücü (12 → 5 V), yükseltici (5 → 12 V) ve ters çeviren (5 → −12 V). İçinde 1,5 A’lik Darlington anahtar, 1,25 V referans, karşılaştırıcı ve akım sınırlı osilatör vardır.',
      'Denetimi PWM değildir. Osilatör sabit bir açık kalma süresi üretir; karşılaştırıcı yalnız “bu darbe verilsin mi, atlansın mı” kararını verir (kapılı osilatör). Hafif yükte darbelerin çoğu atlanır. Dengeleme devresi istemez ve salınıma girmez, ama çıkış dalgalanması PWM’li entegrelerden büyüktür ve frekansı yükle değişir.',
      'VCC ile IPK arasındaki küçük direnç anahtar akımını ölçer. 0,3 V’a ulaşınca osilatör kondansatörü hızla doldurulur ve darbe erken biter. Bu yüzden RSC yalnız koruma değil, tasarımın bir parçasıdır: kalkışta bobin akımını o sınırlar.',
    ],
    absmax: [
      ['Besleme VCC', '40 V'],
      ['Anahtar kollektör–emetör', '40 V'],
      ['Anahtar akımı', '1,5 A'],
      ['Sürücü kollektör akımı', '100 mA'],
      ['Güç (DIP-8, 25 °C)', '≈ 1,25 W'],
    ],
    elec: [
      ['Osilatör frekansı', 'CT = 1 nF, FB = 0 V', '24', '33', '42', 'kHz'],
      ['CT dolma akımı', 'VCC = 5 – 40 V', '24', '35', '42', 'µA'],
      ['Tepe akımı algılama gerilimi', '—', '250', '300', '350', 'mV'],
      ['Doyum gerilimi (Darlington)', 'I = 1 A', '—', '1,0', '1,3', 'V'],
      ['Karşılaştırıcı eşiği', '25 °C', '1,225', '1,25', '1,275', 'V'],
      ['Besleme akımı', 'VCC = 5 – 40 V', '—', '—', '4,0', 'mA'],
    ],
    package: [
      ['Kılıf', 'DIP-8, 0,3" satır aralığı'],
      ['Gövde', '≈ 9,6 × 6,4 × 3,3 mm'],
      ['Bacak aralığı', '2,54 mm'],
      ['Diğer kılıflar', 'SOIC-8, DFN-8'],
    ],
    formulas: [
      { name: 'Düşürücüde süre oranı', expr: 'ta / tk = (Vç + VF) / (Vg,min − Vsat − Vç)', note: 'ta: açık, tk: kapalı süre.' },
      { name: 'Yükselticide süre oranı', expr: 'ta / tk = (Vç + VF − Vg,min) / (Vg,min − Vsat)', note: 'En çok ≈ 6: CT’nin dolma/boşalma oranı.' },
      { name: 'Zamanlama kondansatörü', expr: 'CT = 4 · 10⁻⁵ · ta', note: 'ta saniye, CT farad.' },
      { name: 'Tepe akımı', expr: 'Ipk = 2 · Iç (düşürücü);  2 · Iç · (ta/tk + 1) (yükseltici)', note: '1,5 A’i aşmamalı.' },
      { name: 'Akım sınırı direnci', expr: 'RSC = 0,3 / Ipk', note: 'En az 0,2 Ω.' },
      { name: 'Çıkış gerilimi', expr: 'Vç = 1,25 V · (1 + R2 / R1)', note: 'R1 FB ile GND arasında.' },
    ],
    example: {
      title: '24 V → 5 V, 0,5 A düşürücü',
      given: ['f = 50 kHz seçildi', 'Vsat = 1 V, VF = 0,4 V', 'Iç = 0,5 A'],
      steps: [
        'ta/tk = (5 + 0,4) / (24 − 1 − 5) = 0,30; ta + tk = 20 µs → ta ≈ 4,6 µs. CT = 4·10⁻⁵ × 4,6 µ ≈ 185 pF → 470 pF seçilirse frekans düşer, dalgalanma biraz artar.',
        'Ipk = 2 × 0,5 = 1 A → RSC = 0,3 / 1 = 0,3 Ω (standart 0,33 Ω).',
        'Bölücü: R1 = 1,2 kΩ, R2 = 1,2 k × (5 / 1,25 − 1) = 3,6 kΩ.',
      ],
      result: 'CT = 470 pF, RSC = 0,33 Ω, L ≈ 220 µH, R1 = 1,2 kΩ, R2 = 3,6 kΩ',
    },
    test: [
      'Entegreyi 12 V ile besle, CT = 1 nF, FB GND’de. CT’de ≈ 0,5 V’luk, ≈ 33 kHz’lik üçgen–testere görülmeli.',
      'SWC’yi 1 kΩ ile beslemeye, SWE’yi GND’ye bağla (DRC, SWC’ye): kare dalga olmalı.',
      'FB’ye 1,5 V ver: anahtarlama durmalı.',
    ],
    trouble: [
      ['Çıkış düşük, entegre ısınıyor', 'RSC büyük (akım sınırına çabuk giriyor) ya da bobin doyuyor. RSC’yi hesapla, bobinin akım değerini kontrol et.'],
      ['Yükselticide çıkış ≈ giriş − 0,4 V', 'Anahtar çalışmıyor: DRC boşta ya da CT kısa devre. Bobin ve diyottan doğrudan geçen gerilimi görüyorsun.'],
      ['Çıkışta büyük, düzensiz dalgalanma', 'Darbe atlama doğaldır; çıkış kondansatörünü büyüt ya da LC süzgeç ekle.'],
      ['Verim çok düşük', 'Darlington ≈ 1 V kaybettiriyor: DRC’yi SWC’den ayırıp dirençle besle ya da dış MOSFET kullan.'],
    ],
    equiv: [
      ['MC33063A', 'Aynısı, −40 … 85 °C (endüstriyel).'],
      ['NCP3063', 'Aynı bacaklar, 150 kHz; bobin daha küçük.'],
      ['LM2575', 'Yalnız düşürücü, 1 A, sabit frekanslı PWM.'],
      ['XL6009 / MT3608', 'Yükseltici için daha verimli, MOSFET anahtarlı.'],
    ],
    sim: 'Simülatör CT’yi devredeki kondansatörle doldurup boşaltır (0,75 – 1,25 V; 20 µA dolma, 130 µA boşalma: tasarım bağıntısı CT = 4·10⁻⁵·ta ile aynı süreyi verir), geri besleme 1,25 V’un altındayken darbe verir, üstündeyken atlar. IPK 0,3 V’a varınca CT hızla doldurulur. Anahtar Darlington bağlantıda ≈ 0,62 V + 0,38 Ω·I, ayrı sürücü akımıyla ≈ 0,25 V + 0,38 Ω·I düşürür. Adımlar anahtarlama anlarına kilitlidir, zaman yavaş akar; ısınma etkisi ve anahtarlama kayıpları modellenmez.',
  },
};
