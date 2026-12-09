// Ayrıntılı teknik bilgi kartı içerikleri (basic). Biçim: ./index.js başındaki açıklama.
export const MORE = {
  resistor: {
    overview: [
      'Direnç, devredeki akımı sınırlamak ve gerilimi istenen oranda bölmek için kullanılan en temel pasif elemandır. Elektronik devrelerdeki parçaların yaklaşık üçte biri dirençtir: LED akımını ayarlamak, transistör tabanını sürmek, mikrodenetleyici girişini belirli bir seviyede tutmak (pull-up / pull-down) ve sensör çıkışlarını ölçülebilir gerilime çevirmek gibi görevleri vardır.',
      'Delikli (THT) dirençlerin gövdesi seramik bir çubuktur. Karbon film dirençlerde çubuğun üstüne ince bir karbon tabakası, metal film dirençlerde nikel-krom alaşımı kaplanır; değer, bu tabakaya açılan sarmal bir oluk ile ayarlanır. Tel sargılı dirençlerde ise direnç teli seramik gövdeye sarılır ve birkaç watt’a kadar güç taşıyabilir. Değer gövdedeki renk bantlarıyla (4 bant: 2 hane + çarpan + tolerans; 5 bant: 3 hane + çarpan + tolerans) belirtilir.',
      'Değerler E-serisi denilen standart dizilerden seçilir: ±%5 toleranslı dirençler E24 (10, 11, 12, 13, 15, 16, 18, 20, 22, 24, 27, 30, 33, 36, 39, 43, 47, 51, 56, 62, 68, 75, 82, 91), ±%1 toleranslılar E96 dizisindedir. Hesapla bulunan değer çoğu zaman bu dizide yoktur; bir üstteki standart değer seçilir.',
    ],
    absmax: [
      ['Anma gücü (70 °C ortamda)', '0,25 W (1/4 W kılıf); seçilen modelde gösterilen değer'],
      ['En yüksek çalışma gerilimi (1/4 W)', '250 V'],
      ['Çalışma sıcaklığı', '−55 … +155 °C'],
      ['Kısa süreli aşırı yük', '2,5 × anma gerilimi, 5 s'],
    ],
    elec: [
      ['Tolerans (karbon film)', '25 °C', '—', '±5', '—', '%'],
      ['Tolerans (metal film)', '25 °C', '—', '±1', '—', '%'],
      ['Sıcaklık katsayısı (karbon)', '−55 … 155 °C', '−450', '—', '0', 'ppm/°C'],
      ['Sıcaklık katsayısı (metal)', '−55 … 155 °C', '−50', '—', '+50', 'ppm/°C'],
      ['Güç düşürme başlangıcı', '—', '—', '70', '—', '°C'],
    ],
    package: [
      ['Kılıf (1/4 W)', 'Eksenel, gövde Ø2,3 × 6,3 mm'],
      ['Bacak', 'Ø0,6 mm kalaylı bakır, ~28 mm'],
      ['Breadboard aralığı', '10,16 mm (4 delik) yatık montaj'],
    ],
    formulas: [
      { name: 'Ohm yasası', expr: 'V = I · R', note: 'Direnç üzerindeki gerilim, içinden geçen akımla orantılıdır.' },
      { name: 'Harcanan güç', expr: 'P = V · I = I² · R = V² / R', note: 'Güç ısıya dönüşür; seçilen direncin anma gücü bunun en az 2 katı olmalı.' },
      { name: 'Seri / paralel', expr: 'Rs = R1 + R2   ·   Rp = R1·R2 / (R1 + R2)', note: 'Paralel bağlı iki eşit direnç, tek direncin yarısıdır.' },
      { name: 'Gerilim bölücü', expr: 'Vçıkış = Vgiriş · R2 / (R1 + R2)', note: 'Çıkışa bağlanan yükün direnci R2’den en az 10 kat büyük olmalı.' },
    ],
    example: {
      title: '5 V’tan kırmızı LED sürmek için seri direnç',
      given: ['Besleme: 5 V (Arduino pini)', 'Kırmızı LED ileri gerilimi: Vf ≈ 2,0 V', 'İstenen akım: 15 mA'],
      steps: [
        'Direnç üzerinde kalan gerilim: 5 − 2,0 = 3,0 V.',
        'R = V / I = 3,0 V / 0,015 A = 200 Ω. E24 dizisinde bir üst değer 220 Ω seçilir.',
        'Gerçek akım: I = 3,0 / 220 ≈ 13,6 mA (pin sınırı 20 mA’in altında).',
        'Direnç gücü: P = I²·R = 0,0136² · 220 ≈ 0,041 W; 1/4 W direnç 6 kat güvenlik payıyla yeterli.',
      ],
      result: '220 Ω, 1/4 W → LED akımı ≈ 13,6 mA, direnç gücü ≈ 41 mW',
    },
    test: [
      'Direnci devreden sök ya da en az bir bacağını ayır (paralel yollar ölçümü bozar).',
      'Multimetreyi Ω kademesine al; beklenen değerin bir üst kademesini seç (ör. 4,7 kΩ için 20 kΩ).',
      'Uçlara dokunurken parmaklarını bacaklara değdirme: vücut direnci (~100 kΩ … 1 MΩ) büyük dirençlerde ölçümü düşürür.',
      'Okunan değer renk kodundaki değerin tolerans aralığında olmalı (ör. 220 Ω ±%5 → 209 … 231 Ω). Sonsuz (OL) okunuyorsa direnç kopmuştur.',
    ],
    trouble: [
      ['Direnç çok ısınıyor, kokuyor ya da rengi kararmış', 'Harcanan güç anma gücünü aşıyor: P = V²/R ile hesapla, daha büyük değer ya da daha yüksek güçlü (1/2 W, 1 W) direnç kullan.'],
      ['LED hiç yanmıyor', 'Değer çok büyük seçilmiş olabilir (ör. 220 Ω yerine 220 kΩ: kırmızı-kırmızı-sarı). Renk kodunu ve multimetre ölçümünü kontrol et.'],
      ['Gerilim bölücü çıkışı yük bağlanınca düşüyor', 'Yük direnci R2’ye paralel girer. Bölücüyü daha küçük dirençlerle kur ya da çıkışa op-amp tamponu koy.'],
      ['Buton okumaları rastgele değişiyor', 'Giriş boşta kalıyor: 10 kΩ pull-up ya da pull-down direnci ekle (veya INPUT_PULLUP kullan).'],
    ],
    equiv: [
      ['Metal film (±%1)', 'Daha hassas, düşük gürültü ve sıcaklık kayması; ölçüm ve analog devrelerde tercih edilir.'],
      ['SMD 0805 / 0603', 'Aynı değerler, yüzey montaj; 0805 ≈ 0,125 W, 0603 ≈ 0,1 W.'],
      ['Tel sargılı / çimento direnç', '1–10 W ve üzeri güç; akım ölçme (şönt) ve yük direnci olarak.'],
      ['Direnç dizisi (SIP)', 'Ortak uçlu 8–10 direnç tek kılıfta; pull-up ve LED dizileri için yer kazandırır.'],
    ],
    sim: 'Simülatör direnci ideal doğrusal eleman olarak çözer (V = I·R) ve harcanan gücü her adımda hesaplar. Güç anma değerini aşarsa ısınma ve yanma (duman) gösterilir; arıza modunda kopma/kısa devre seçilebilir, tolerans ayarı değeri rastgele saptırır. Endüktans ve parazitik kapasitans, sıcaklık katsayısı ve ısıl gürültü modellenmez.',
  },
  battery: {
    overview: [
      'Pil, kimyasal tepkimeyle elde ettiği enerjiyi doğru akım olarak veren taşınabilir bir kaynaktır. Tek bir hücrenin gerilimi kimyasına göre sabittir: alkalin (Zn-MnO₂) 1,5 V, lityum düğme pil (Li-MnO₂) 3 V, Li-ion 3,6 – 3,7 V. Daha yüksek gerilim için hücreler seri bağlanır: 9 V pilin içinde altı küçük 1,5 V hücre, 4×AA yuvasında dört kalem pil seri durur.',
      'Bir pili tanımlayan üç değer vardır: anma gerilimi, kapasite (mAh: kaç saat boyunca kaç mA verebileceği) ve iç direnç. İç direnç pilin ne kadar akım verebileceğini belirler: AA alkalinde ~0,15 Ω, 9 V pilde ~1,5 Ω, CR2032’de ~15 Ω civarındadır. Bu yüzden CR2032 bir LED’i birkaç mA ile yakabilir ama bir motoru döndüremez; 9 V pil ise yüksek akımda hem gerilimini hem kapasitesini hızla kaybeder.',
      'Kapasite sabit bir sayı değildir: üreticiler onu düşük akımda ölçer. Alkalin pilden 500 mA çekildiğinde alınan enerji, 25 mA’de alınanın yarısına inebilir; soğukta da belirgin düşer. Simülatördeki pil modelleri (AA, AAA, 9 V, CR2032, Li-ion 18650, 4×AA) gerilim, iç direnç ve kapasite değerlerini birlikte ayarlar; “Özel” seçilirse değerler elle girilir.',
    ],
    absmax: [
      ['AA alkalin: önerilen en yüksek sürekli akım', '≈ 1 A (kapasite bu akımda yarıya iner)'],
      ['CR2032: önerilen en yüksek sürekli akım', '≈ 3 mA (darbe ≈ 15 mA)'],
      ['Li-ion 18650: şarj gerilimi', '4,20 V ± 0,05 V (aşılırsa ısınma, yangın riski)'],
      ['Li-ion 18650: boşalma kesim gerilimi', '2,5 – 3,0 V (hücreye göre)'],
      ['Çalışma sıcaklığı (alkalin)', '−18 … +55 °C'],
      ['Kısa devre', 'Hiçbir pil türünde izin verilmez'],
    ],
    elec: [
      ['AA alkalin açık devre gerilimi', 'yeni, 25 °C', '1,55', '1,6', '1,65', 'V'],
      ['AA alkalin kesim gerilimi', 'cihaza bağlı', '0,8', '0,9', '1,1', 'V'],
      ['AA alkalin kapasite', '25 mA, 0,8 V’a kadar', '—', '2500', '—', 'mAh'],
      ['9 V alkalin kapasite', '25 mA, 4,8 V’a kadar', '—', '500', '—', 'mAh'],
      ['CR2032 kapasite', '0,2 mA, 2 V’a kadar', '—', '220', '—', 'mAh'],
      ['Li-ion 18650 nominal gerilim', '0,2C boşalma', '—', '3,6 – 3,7', '—', 'V'],
      ['İç direnç (AA / 9 V / CR2032)', '25 °C, yeni', '—', '0,15 / 1,5 / 15', '—', 'Ω'],
    ],
    package: [
      ['AA (LR6)', 'Ø14,5 × 50,5 mm, ≈ 23 g'],
      ['AAA (LR03)', 'Ø10,5 × 44,5 mm, ≈ 11 g'],
      ['9 V (6LR61)', '26,5 × 17,5 × 48,5 mm, çıtçıt bağlantı'],
      ['CR2032', 'Ø20 × 3,2 mm düğme, + taraf geniş yüz'],
      ['18650', 'Ø18 × 65 mm, ≈ 45 g'],
    ],
    formulas: [
      { name: 'Uç gerilimi', expr: 'V = E − I · r', note: 'E: açık devre gerilimi, r: iç direnç. Akım arttıkça uçtaki gerilim düşer.' },
      { name: 'Yük akımı', expr: 'I = E / (R + r)', note: 'Yük direnci iç dirence yaklaştıkça pil kendi içinde de belirgin güç harcar.' },
      { name: 'Çalışma süresi (yaklaşık)', expr: 't [h] = Kapasite [mAh] / I [mA]', note: 'Yüksek akımda gerçek süre bundan kısadır (kapasite düşer).' },
      { name: 'Seri / paralel hücre', expr: 'Seri: V toplanır, mAh aynı · Paralel: mAh toplanır, V aynı', note: 'Paralel bağlanacak hücreler aynı tip ve aynı dolulukta olmalı.' },
      { name: 'Depolanan enerji', expr: 'E [Wh] ≈ V · Kapasite [Ah]', note: 'AA: 1,5 V × 2,5 Ah ≈ 3,75 Wh (düşük akımda).' },
    ],
    example: {
      title: '9 V pille 100 Ω yükü beslemek',
      given: ['9 V pil: E = 9 V, iç direnç r = 1,5 Ω, kapasite 500 mAh', 'Yük: R = 100 Ω'],
      steps: [
        'Akım: I = E / (R + r) = 9 / 101,5 ≈ 88,7 mA.',
        'Uç gerilimi: V = I · R = 0,0887 · 100 ≈ 8,87 V; iç dirençte 0,13 V kaybolur.',
        'Pilin içinde ısıya giden güç: I² · r = 0,0887² · 1,5 ≈ 12 mW.',
        'İdeal çalışma süresi: 500 mAh / 88,7 mA ≈ 5,6 saat. 9 V alkalin bu akımda etiket kapasitesinin altında kalır; gerçekte birkaç saat beklenmelidir.',
      ],
      result: 'I ≈ 88,7 mA, uç gerilimi ≈ 8,87 V, süre ≈ 5,6 h (ideal, gerçekte daha kısa)',
    },
    test: [
      'Multimetreyi DC V kademesine al; kırmızı probu +, siyahı − uca değdir. Yeni AA alkalin 1,55 – 1,65 V, yeni 9 V pil 9,3 – 9,6 V okumalı.',
      'Açık devre gerilimi tek başına yeterli değildir: biten pil yüksüz ölçümde normal görünebilir. Pile uygun bir yük (AA için ~10 Ω, 9 V için ~100 Ω) bağlayıp gerilimi yeniden ölç.',
      'Yükte gerilim belirgin düşüyorsa iç direnci hesapla: r = (Vboşta − Vyükte) / I. Değer yeni pildekinin birkaç katıysa pil bitmek üzeredir.',
      'Li-ion hücrede 3,0 V’un altı derin boşalma demektir; 2,5 V’un altındaki hücreyi koruma devresi olmadan şarj etme.',
    ],
    trouble: [
      ['Devre pille çalışıyor ama motor dönmeye başlayınca sıfırlanıyor', 'Yüksek iç direnç: akım darbesinde gerilim çöker. 9 V pil yerine AA yuvası ya da Li-ion kullan, beslemeye büyük elektrolitik kondansatör ekle.'],
      ['Yeni pil kısa sürede bitiyor', 'Çekilen akım kapasite için çok yüksek ya da devrede kaçak var (boşta açık kalan LED, regülatörün boşta akımı). Ampermetreyle bekleme akımını ölç.'],
      ['Pil ısınıyor', 'Kısa devre ya da çok küçük yük direnci. Bağlantıyı hemen kes, kabloları kontrol et.'],
      ['Seri pillerden biri ters takılmış', 'Toplam gerilim beklenenden iki hücre eksik çıkar (ör. 4×AA’da 6 V yerine ~3 V). Pillerin yönünü yuvadaki işaretlere göre düzelt.'],
      ['Alkalin pilde beyaz tozlu sızıntı', 'Uzun süre bitmiş halde cihazda bırakılmış. Yuvayı sirkeyle temizle, kontakları zımparala; kullanılmayan cihazdan pili çıkar.'],
    ],
    equiv: [
      ['NiMH şarj edilebilir AA (1,2 V)', 'İç direnci alkalinden düşük, yüksek akımda daha iyi; gerilimi 0,3 V düşük olduğundan 4×AA = 4,8 V verir.'],
      ['Li-ion 18650 + koruma kartı', 'Yüksek akım ve şarj edilebilirlik; 2 adet seri ≈ 7,4 V, 9 V pilin yerine motorlu projelerde.'],
      ['LiPo 1S (3,7 V)', 'İnce, hafif; küçük ESP32 projeleri için. TP4056 ile şarj edilir.'],
      ['Ayarlı güç kaynağı', 'Deneme aşamasında akım sınırı ayarlanabildiği için pilden güvenlidir.'],
    ],
    sim: 'Pil ideal gerilim kaynağı ile seri iç direnç olarak çözülür (V = E − I·r). “Gerçekçi boşalma” açılırsa çekilen yük her adımda kapasiteden düşülür (Coulomb sayımı); şarj durumu azaldıkça gerilim %100’den %86’ya doğru düşer, %8’in altında hızla sıfıra iner ve iç direnç dört katına kadar büyür. Şarj edilemeyen piller ters akımla dolmaz, %5’in altında “pil bitti” uyarısı verilir. Arıza bulma oyununda pil “bitmiş” yapılabilir. Sıcaklık, akıma bağlı kapasite kaybı (Peukert etkisi), kendiliğinden boşalma ve gerçek kısa devre ısınması modellenmez; devredeki ilk kaynaktan 20 A’den fazla çekilirse kısa devre uyarısı çıkar.',
  },
  dcsupply: {
    overview: [
      'Laboratuvar güç kaynağı, devre denerken pil yerine kullanılan, gerilimi bir düğmeyle 0 – 30 V arasında ayarlanabilen DC kaynaktır. Gerçek cihazların ön panelinde iki düğme vardır: gerilim (CV) ve akım sınırı (CC). Kaynak normalde ayarlı gerilimi sabit tutar; yük ayarlanan akımdan fazlasını isterse otomatik olarak sabit akım kipine geçer ve gerilimi düşürerek akımı sınırda tutar.',
      'Akım sınırı, deneme yapanın en iyi dostudur: yanlış bağlanmış bir entegre ya da ters takılmış bir kondansatör, sınır 50 – 100 mA’e ayarlanmışsa genellikle hasar görmeden kurtulur. Doğrusal (lineer) kaynaklar düşük gürültülüdür ama ağır ve verimsizdir; anahtarlamalı kaynaklar hafiftir fakat çıkışta birkaç on mV’luk yüksek frekanslı dalgacık bulunabilir.',
      'Kırmızı direk artı, siyah direk eksidir; çoğu cihazda ayrıca şasiye bağlı yeşil bir toprak direği bulunur. Çıkış şebekeden yalıtılmıştır: iki kanallı kaynaklar seri bağlanarak ±12 V gibi simetrik besleme elde edilebilir.',
    ],
    absmax: [
      ['Çıkış gerilimi / akımı (3005 sınıfı)', '0 – 30 V, 0 – 5 A'],
      ['Şebeke girişi', '220 – 240 V AC ±%10, 50/60 Hz'],
      ['Çıkışa dışarıdan uygulanan gerilim', 'Ayar geriliminden yüksek ya da ters gerilim uygulanmamalı'],
      ['Çalışma sıcaklığı', '0 … +40 °C'],
    ],
    elec: [
      ['Gerilim ayar aralığı', '—', '0', '—', '30', 'V'],
      ['Yük regülasyonu (CV)', '0 – %100 yük', '—', '≈ 0,01 % + 3', '—', 'mV'],
      ['Dalgacık ve gürültü (doğrusal)', '20 Hz – 20 MHz', '—', '≈ 1', '—', 'mV RMS'],
      ['Dalgacık ve gürültü (anahtarlamalı)', '20 Hz – 20 MHz', '—', '≈ 10 – 50', '—', 'mV tepe-tepe'],
      ['Gösterge doğruluğu (gerilim)', '25 °C', '—', '±(%0,5 + 2 hane)', '—', '—'],
      ['Simülatörde iç direnç', '—', '—', '0,01', '—', 'Ω'],
    ],
    package: [
      ['Gövde (tek kanal, 30 V 5 A)', '≈ 25 × 15 × 30 cm, doğrusal tipte 5 – 8 kg'],
      ['Çıkış direkleri', '4 mm muz fiş + vidalı kelepçe, 19 mm aralık'],
    ],
    formulas: [
      { name: 'CV / CC geçiş direnci', expr: 'Rgeçiş = Vayar / Iayar', note: 'Yük direnci bundan küçükse kaynak sabit akım kipine geçer.' },
      { name: 'Sabit akım kipinde çıkış', expr: 'Vçıkış = Iayar · Ryük', note: 'Gerilim ayardan düşük kalır; gösterge CC ışığını yakar.' },
      { name: 'Verilen güç', expr: 'P = V · I', note: 'Doğrusal kaynakta fark (Vdahili − Vçıkış)·I içeride ısıya döner.' },
    ],
    example: {
      title: 'Akım sınırıyla 10 Ω yük beslemek',
      given: ['Gerilim ayarı 12 V, akım sınırı 0,5 A', 'Yük: 10 Ω'],
      steps: [
        'Yükün sabit gerilimde isteyeceği akım: I = 12 / 10 = 1,2 A; sınır 0,5 A’in üstünde.',
        'Geçiş direnci: Rgeçiş = 12 / 0,5 = 24 Ω. Yük (10 Ω) bundan küçük, kaynak CC kipine geçer.',
        'Çıkış gerilimi: V = 0,5 · 10 = 5 V; yükte P = 5 · 0,5 = 2,5 W harcanır.',
      ],
      result: 'Kaynak CC kipinde: 0,5 A, 5 V (12 V değil)',
    },
    test: [
      'Çıkış boştayken gerilimi 5 V’a ayarla, multimetreyle direklerde ölç: gösterge ile ölçüm arasındaki fark ±0,05 V içinde olmalı.',
      'Akım sınırını en düşüğe al, çıkışı bir kabloyla kısa devre et, sınırı yavaşça artır: akım göstergesi ayara uymalı ve CC ışığı yanmalı.',
      'Bilinen bir güç direnci (ör. 10 Ω 10 W) bağlayıp 5 V’ta 0,5 A okunduğunu doğrula.',
    ],
    trouble: [
      ['Gerilim ayardan düşük, CC ışığı yanıyor', 'Akım sınırına ulaşılmış: yük beklenenden fazla çekiyor (kısa devre, ters bağlı parça) ya da sınır çok düşük ayarlı.'],
      ['Devre açılınca tepki vermiyor, gerilim sıfır', 'Çıkış (OUTPUT) düğmesi kapalı ya da kablo direkleri gevşek. Ölçümü doğrudan direklerden yap.'],
      ['Motor çalışırken kaynak gerilimi dalgalanıyor', 'Motorun kalkış akımı sınırı aşıyor; sınırı artır ya da motor uçlarına kondansatör ekle.'],
      ['Ölçümde 50 Hz uğultusu ya da parazit', 'Çıkışı şasi toprağına (yeşil direk) bağlamayı dene, kabloları kısa ve bükülü tut.'],
    ],
    equiv: [
      ['Pil', 'Taşınabilir ama akım sınırı yoktur; kısa devrede pil ve kablo ısınır.'],
      ['Priz adaptörü + DC jak', 'Sabit gerilim (5/9/12 V); kalıcı projeler için ucuz çözüm.'],
      ['USB güç (5 V)', 'Bilgisayar ya da şarj aletinden 5 V; USB portu ≈ 0,5 – 3 A ile sınırlıdır.'],
      ['Ayarlı buck modülü (LM2596)', 'Sabit bir kaynaktan ayarlı gerilim; akım sınırı genellikle yoktur.'],
    ],
    sim: 'Güç kaynağı 0,01 Ω iç dirençli ideal gerilim kaynağıdır; gerilim kaydırıcıyla 0 – 30 V arasında ayarlanır. Gerçek cihazlardaki akım sınırı (CC kipi) modellenmez: yük ne isterse verir. Devredeki ilk kaynaktan 20 A’den fazla çekilirse kısa devre uyarısı çıkar; kaynağın kendisi yanmaz. Dalgacık, gürültü ve gerilim ayarının gecikmesi yoktur.',
  },
  ground: {
    overview: [
      'Toprak (GND) simgesi, devrede gerilimlerin ölçüldüğü ortak referans noktasını tanımlar. Gerilim her zaman iki nokta arasındaki farktır; “LED’in anodu 3 V’ta” demek aslında “anot ile GND arasında 3 V var” demektir. Bu yüzden bir devrede GND seçmek ölçümleri ve şemayı okumayı kolaylaştırır, devrenin davranışını değiştirmez.',
      'Elektronikte “toprak” üç ayrı anlam taşır: devre toprağı (sinyal referansı, 0 V), şasi toprağı (metal kasa) ve koruma toprağı (prizdeki yeşil-sarı kablo, gerçekten yere çakılı elektrot). Pille çalışan bir Arduino devresinin GND’si yalnızca pilin eksi ucudur; yere bağlı değildir.',
      'Birden fazla kaynak ya da kart kullanılan devrelerde GND’lerin birleştirilmesi zorunludur: Arduino ile ayrı beslenen bir motor sürücü arasındaki sinyal ancak ortak GND üzerinden anlam taşır. Yüksek akımlı yolların dönüşünü hassas analog ölçüm yollarından ayırmak (yıldız toprak) gürültüyü azaltır.',
    ],
    test: [
      'Multimetreyi süreklilik (bip) kademesine al; devrenin bütün GND noktalarının (kart GND pinleri, kaynak eksisi, sensör GND’leri) birbirine bağlı olduğunu tek tek doğrula.',
      'Devre çalışırken siyah probu GND’ye sabitle ve gerilimleri bu noktaya göre ölç. Farklı GND noktaları arasında 0,1 V’tan fazla gerilim varsa GND yolunda direnç ya da kopukluk vardır.',
    ],
    trouble: [
      ['Sensör ya da motor sürücü Arduino’nun sinyaline tepki vermiyor', 'Ayrı beslenen modülün GND’si Arduino GND’sine bağlanmamış. Ortak GND kablosu ekle.'],
      ['Analog okumalar motor çalışınca kayıyor', 'Motor akımı sensörle aynı ince GND kablosunu paylaşıyor. Motor dönüşünü ayrı, kalın bir kabloyla doğrudan kaynağa götür (yıldız toprak).'],
      ['Ölçümler “anlamsız” ya da sıfır görünüyor', 'Devre ile ölçü aletinin referansı farklı. Voltmetrenin − ucunu devrenin GND’sine bağla.'],
      ],
    equiv: [
      ['Kaynağın − ucu', 'Devrede GND simgesi yoksa simülatör kaynağın eksi ucunu referans alır; tek kaynaklı devrelerde aynı sonucu verir.'],
      ['Kartın GND pini', 'Arduino/ESP32 kullanılan devrelerde kartın GND pini doğal referanstır.'],
      ['Toprak düzlemi (PCB)', 'Gerçek kartlarda GND’nin bütün bir bakır katman olarak yayılması; gürültüyü ve dönüş yolunun direncini azaltır.'],
    ],
    sim: 'GND simgesinin bağlı olduğu düğüm çözümde 0 V kabul edilir; simgenin kendisi akım taşımaz ve direnç içermez. Devredeki bütün GND simgeleri, şemalardaki gibi aralarında kablo olmasa da aynı düğüm sayılır. GND simgesi yoksa bir kartın GND pini ya da ilk kaynağın eksi ucu referans olur. Toprak döngüsü, toprak kablosunun direnci ve şasi/koruma toprağı ayrımı modellenmez.',
  },
  solar: {
    overview: [
      'Güneş paneli, seri bağlı silisyum hücrelerden oluşur. Her hücre ışıkta açık devrede ≈ 0,5 – 0,6 V üretir; 6 V’luk küçük panelde 10 – 12 hücre seri durur. Panelin verdiği akım ışık şiddetiyle (W/m²) doğru orantılıdır, gerilim ise ışıkla yalnızca logaritmik değişir: bulutlu havada akım beşte bire düşerken açık devre gerilimi birkaç yüzde azalır.',
      'Panel bir akım kaynağı gibi davranır: kısa devre edildiğinde zarar görmez, kısa devre akımını (Isc) verir. Akım–gerilim eğrisinin “dizi” bölgesinde neredeyse sabit akım, “diz”den sonra hızla düşen akım görülür. En yüksek güç noktası (MPP) dizdedir; küçük panellerde açık devre geriliminin ~%80’i civarındadır. MPPT şarj denetleyicileri paneli bu noktada tutar.',
      'Anma gücü standart test koşulunda (STC: 1000 W/m², 25 °C hücre sıcaklığı) verilir. Gerçekte panel güneşte ısınır ve her °C için gerilim ≈ %0,3 – 0,4 düşer; bu yüzden yazın öğle saatinde güç etiketin altında kalır. Pil şarjında panel ile pil arasına mutlaka seri bir (Schottky) diyot konur: karanlıkta pilin panel üzerinden boşalmasını engeller.',
    ],
    absmax: [
      ['Ters gerilim (panel uçlarına dışarıdan)', 'Seri diyotsuz pile bağlanmamalı; ters akım hücreleri ısıtır'],
      ['Çalışma sıcaklığı', '−40 … +85 °C'],
      ['Gölgelenme', 'Kısmi gölgede gölgelenen hücre ısınabilir (sıcak nokta); büyük panellerde bypass diyotu gerekir'],
    ],
    elec: [
      ['Açık devre gerilimi Voc (6 V panel)', '1000 W/m², 25 °C', '—', '6', '—', 'V'],
      ['Kısa devre akımı Isc (1 W, 6 V)', '1000 W/m²', '—', '≈ 208', '—', 'mA'],
      ['En yüksek güç noktası gerilimi', '1000 W/m²', '—', '≈ 0,8 · Voc', '—', 'V'],
      ['Doluluk çarpanı (FF)', '—', '0,7', '0,75', '0,8', '—'],
      ['Voc sıcaklık katsayısı', '—', '−0,4', '−0,33', '−0,3', '%/°C'],
      ['Hücre verimi (monokristal)', 'STC', '17', '20', '23', '%'],
    ],
    package: [
      ['1 W 6 V epoksi panel', '≈ 110 × 60 mm, 3 mm kalınlık'],
      ['Bağlantı', 'Arkada lehim pedleri ya da kırmızı/siyah kablo'],
    ],
    formulas: [
      { name: 'Işıkla akım', expr: 'I ≈ Isc · G / 1000', note: 'G: ışınım (W/m²). Akım ışıkla doğru orantılıdır.' },
      { name: 'Panel gücü', expr: 'P = η · A · G', note: 'η: verim, A: hücre alanı (m²). 1 W panel ≈ 0,005 m² etkin alan ve %20 verim.' },
      { name: 'Doluluk çarpanı', expr: 'FF = Pmpp / (Voc · Isc)', note: 'Eğrinin ne kadar “köşeli” olduğunu gösterir.' },
      { name: 'Şarj süresi (yaklaşık)', expr: 't = Kapasite / Işarj', note: 'Işarj ≈ ışığa göre panel akımı; pil gerilimi Vmpp’nin altındaysa panel akım kaynağı gibi davranır.' },
    ],
    example: {
      title: '1 W 6 V panelle Li-ion pil şarjı',
      given: ['Panel: 1 W, Voc = 6 V → Isc ≈ 208 mA (1000 W/m²)', 'Işık: 800 W/m²', 'Pil: 3,7 V, 1000 mAh; seri Schottky diyot (1N5819, ≈ 0,3 V)'],
      steps: [
        'Işıkla akım: I ≈ 208 · 800 / 1000 ≈ 167 mA.',
        'Pil 4 V civarındayken panel uçlarında ≈ 4,3 V olur; bu, en yüksek güç noktasının (≈ 5 V) altında, panel neredeyse sabit akım verir.',
        'İdeal şarj süresi: 1000 mAh / 167 mA ≈ 6 saat tam güneş. Gerçekte gün boyu ışık değiştiği için 1,5 – 2 güneşli gün sürer.',
        'Li-ion 4,2 V’u aşmamalı: panel doğrudan değil, TP4056 gibi bir şarj devresiyle bağlanmalı.',
      ],
      result: '≈ 167 mA şarj akımı, ≈ 6 tam güneş saati',
    },
    test: [
      'Paneli güneşe tut, multimetreyle DC V kademesinde açık devre gerilimini ölç: etiket değerine (ör. 6 V) yakın olmalı.',
      'Multimetreyi 10 A kademesine alıp panel uçlarına doğrudan bağla: kısa devre akımını ölçersin (panel buna dayanır). 1 W 6 V panel tam güneşte ≈ 0,2 A vermeli.',
      'Hücrelerin bir kısmını elinle gölgele: akımın en çok düşen hücre kadar azaldığını gör (seri hücreler).',
    ],
    trouble: [
      ['Gerilim var ama yük bağlanınca çöküyor', 'Işık yetersiz, panel akımı yükün istediğinden az. Yükü azalt ya da paneli büyüt; geceyi pil veya süperkapasitörle köprüle.'],
      ['Pil gece boşalıyor', 'Seri diyot yok: karanlıkta akım pilden panele akıyor. 1N5819 Schottky ekle.'],
      ['Güç etiketin çok altında', 'Panel güneşe dik değil, cam kirli ya da panel çok sıcak. Açıyı düzelt, temizle; anma gücü 25 °C hücre için verilir.'],
      ['Bir hücre gölgede kalınca bütün panel duruyor', 'Seri hücrelerde en zayıf hücre akımı belirler. Paneli gölgesiz yere koy; büyük panellerde bypass diyotlarını kontrol et.'],
    ],
    equiv: [
      ['Daha yüksek Voc’li panel (12 / 18 V)', '12 V kurşun asit pil ya da buck dönüştürücü ile kullanılır.'],
      ['MPPT şarj modülü (ör. CN3791)', 'Paneli en yüksek güç noktasında tutar; düz diyotlu şarja göre %10 – 30 daha fazla enerji.'],
      ['Fotodiyot / LDR', 'Işığı ölçmek için; enerji üretmek için değil.'],
    ],
    sim: 'Panel, ışıkla orantılı bir akım kaynağı ile paralel bir diyot ve 2 kΩ’luk paralel kaçak direnci olarak çözülür. Kısa devre akımı Isc = 1,25 · Panel gücü / Voc kabul edilir ve 0 – 1200 W/m² ışıkla doğrusal değişir; diyotun üstel eğrisi panelin “diz” biçimini ve açık devre gerilimini verir. Sıcaklıkla gerilim kaybı, seri direnç, kısmi gölgelenme ve hücre bazında davranış modellenmez; ters akım da yalnızca diyot denklemiyle sınırlanır, panel ısınmaz.',
  },
  barreljack: {
    overview: [
      'DC jak (barrel jack), priz adaptörlerinin silindirik fişinin takıldığı güç girişidir. En yaygın ölçü 5,5 × 2,1 mm’dir: dış çap 5,5 mm, ortadaki pimin çapı 2,1 mm. Arduino UNO, LED şerit denetleyicileri ve router’lar bu jakı kullanır. 5,5 × 2,5 mm fiş de dışarıdan aynı görünür ama 2,1 mm pime gevşek oturur ve temassızlık yapar.',
      'Kutup (polarite) adaptörün etiketindeki simgeyle gösterilir: ⊖–◖–⊕ “orta pim artı” demektir ve en yaygın olanıdır. Ters polariteli bir adaptör, koruma diyotu olmayan bir devreyi saniyeler içinde yakabilir; Arduino UNO’da jakın arkasında bu yüzden bir M7 (1N4007 eşdeğeri) seri diyot vardır.',
      'Simülatördeki adaptör seçenekleri 5 V 2 A, 9 V 1 A ve 12 V 2 A’dir. Düzenlenmemiş (ucuz trafolu) adaptörler boşta etiketinden yüksek gerilim verir; anahtarlamalı adaptörler ise yükten bağımsız olarak etiket gerilimine yakın kalır.',
    ],
    absmax: [
      ['Jak anma değeri (PJ-002A sınıfı)', '≈ 24 V DC, 2,5 A'],
      ['Arduino UNO jak girişi', 'önerilen 7 – 12 V, sınır 6 – 20 V'],
      ['Takma/çıkarma ömrü', '≈ 5000 çevrim'],
    ],
    elec: [
      ['Kontak direnci', 'yeni jak', '—', '≈ 30', '—', 'mΩ'],
      ['Adaptör çıkış toleransı (anahtarlamalı)', 'tam yük', '−5', '—', '+5', '%'],
      ['Düzenlenmemiş adaptör boşta gerilimi', 'yüksüz', '—', '≈ 1,2 – 1,5 · etiket', '—', 'V'],
      ['Simülatörde iç direnç', '—', '—', '0,3', '—', 'Ω'],
    ],
    package: [
      ['Jak', '5,5 × 2,1 mm, PCB tipi, 3 bacak (pim, kovan, anahtar)'],
      ['Fiş', 'Dış 5,5 mm, iç 2,1 mm, boy 9,5 – 12 mm'],
    ],
    formulas: [
      { name: 'Doğrusal regülatör kaybı', expr: 'P = (Vgiriş − Vdiyot − Vçıkış) · I', note: 'UNO’da jak gerilimi M7 diyot ve 5 V regülatörden geçer; fark ısıya döner.' },
      { name: 'Adaptör yeterliliği', expr: 'Iadaptör ≥ 1,2 · Itoplam', note: 'Motor kalkış akımlarını da hesaba kat.' },
    ],
    example: {
      title: 'Arduino UNO’yu jaktan beslerken regülatör ısınması',
      given: ['Devre akımı (5 V hattı): 150 mA', 'M7 diyot düşümü ≈ 0,7 V', 'Seçenek A: 12 V adaptör · Seçenek B: 9 V adaptör'],
      steps: [
        '12 V: P = (12 − 0,7 − 5) · 0,15 ≈ 0,95 W. SOT-223 kılıflı regülatör için bu çok fazla: ısınır, ısıl korumaya girebilir.',
        '9 V: P = (9 − 0,7 − 5) · 0,15 ≈ 0,50 W; ılık ama güvenli.',
        'Akım 300 mA’i aşacaksa jak yerine 5 V’u doğrudan (USB ya da 5V pini) vermek daha doğrudur.',
      ],
      result: '9 V adaptör ≈ 0,5 W kayıp (uygun), 12 V ≈ 0,95 W (aşırı ısınma riski)',
    },
    test: [
      'Adaptörü prize tak, multimetreyi DC V’a al: kırmızı probu fişin içine (orta pim), siyah probu dış kovana değdir. Okuma pozitifse orta pim artıdır.',
      'Yüksüz gerilimi etiketle karşılaştır; trafolu adaptör yüksek okunabilir. Uygun bir yük direnciyle (ör. 12 V 1 A için 15 Ω 10 W) yükte tekrar ölç.',
      'Jakı karta takılıyken süreklilik testiyle pim → devre +, kovan → GND bağlantısını doğrula.',
    ],
    trouble: [
      ['Fişe dokununca devre sıfırlanıyor', '5,5 × 2,5 mm fiş 2,1 mm jaka takılmış ya da jak yayı gevşek. Doğru ölçüde fiş kullan.'],
      ['Devre hiç çalışmıyor, adaptör sağlam', 'Polarite ters (merkez eksi adaptör). Etiket simgesini kontrol et; korumasız devrede parçalar zarar görmüş olabilir.'],
      ['UNO’nun regülatörü çok ısınıyor', 'Gerilim yüksek ya da akım fazla. 7 – 9 V adaptör kullan, yüksek akımlı yükleri ayrı besle.'],
      ['Motor çalışınca adaptör gerilimi düşüyor', 'Adaptör akımı yetersiz; daha yüksek akımlı adaptör seç.'],
    ],
    equiv: [
      ['USB-C güç girişi', '5 V (PD tetikleyici ile 9/12/20 V); telefon şarj aletleri kullanılabilir.'],
      ['Vidalı klemens', 'Adaptör kablosu kesilip doğrudan bağlanır; kalıcı, yüksek akımlı kurulumlar.'],
      ['5,5 × 2,5 mm jak', 'Bazı laptop ve LED adaptörleri; fiş ölçüsünü eşleştir.'],
    ],
    sim: 'Jak + adaptör, 0,3 Ω iç dirençli ideal bir DC gerilim kaynağıdır (5, 9 ya da 12 V seçilir). Adaptörün akım sınırı (1 – 2 A), aşırı yük koruması, düzenlenmemiş adaptörün boşta yüksek gerilimi ve polarite simgesi modellenmez: ters bağlanırsa ters gerilim verir. Devredeki ilk kaynaktan 20 A’den fazla çekilirse kısa devre uyarısı çıkar.',
  },
  usbc: {
    overview: [
      'USB-C güç girişi kartı, telefon şarj aletinden ya da powerbank’ten 5 V almak için kullanılan küçük bir devre kartıdır. Üzerinde USB Type-C dişi konnektör ve CC1/CC2 hatlarını GND’ye bağlayan iki adet 5,1 kΩ direnç (Rd) bulunur. Bu dirençler olmadan USB-C şarj aletleri güvenlik gereği VBUS’a gerilim vermez.',
      'Şarj aleti kendi tarafında CC hattına bir çekme direnci (Rp) bağlar; Rd ile Rp’nin oluşturduğu bölücüdeki gerilimden cihaz, kaynağın ne kadar akım verebileceğini anlar: varsayılan USB (500/900 mA), 1,5 A ya da 3 A. Bu basit kart bu bilgiyi okumaz; yalnızca 5 V’u açtırır.',
      '9, 12 ya da 20 V gerekiyorsa USB Power Delivery (PD) protokolüyle konuşan bir tetikleyici (ör. CH224K, IP2721 tabanlı kartlar) gerekir. Kablodaki gerilim düşümü de unutulmamalıdır: ince ve uzun kablolarda 2 A akımda 0,3 – 0,5 V kayıp olağandır.',
    ],
    absmax: [
      ['VBUS (yalnız Rd’li kart)', '5 V ±%5 (USB spesifikasyonu)'],
      ['Konnektör akımı', '3 A (5 A yalnızca e-işaretli kabloyla)'],
      ['Takma ömrü (Type-C)', '≈ 10 000 çevrim'],
    ],
    elec: [
      ['VBUS gerilimi', 'kaynak tarafı', '4,75', '5,0', '5,25', 'V'],
      ['Rd (CC–GND)', '—', '—', '5,1', '—', 'kΩ'],
      ['CC gerilimi: varsayılan USB', 'Rp = 56 kΩ (5 V’a)', '0,25', '0,42', '0,61', 'V'],
      ['CC gerilimi: 1,5 A', 'Rp = 22 kΩ', '0,70', '0,94', '1,16', 'V'],
      ['CC gerilimi: 3 A', 'Rp = 10 kΩ', '1,31', '1,69', '2,04', 'V'],
      ['Simülatörde iç direnç', '—', '—', '0,15', '—', 'Ω'],
    ],
    package: [
      ['Kart', '≈ 15 × 10 mm, 2 delikli pad (VBUS, GND)'],
      ['Konnektör', 'USB Type-C dişi, 16 ya da 6 pin (yalnız güç)'],
    ],
    formulas: [
      { name: 'CC bölücü', expr: 'VCC = 5 V · Rd / (Rp + Rd)', note: 'Rd = 5,1 kΩ; Rp kaynağın akım kapasitesini kodlar.' },
      { name: 'Kablo düşümü', expr: 'ΔV = I · (Rgidiş + Rdönüş)', note: '1 m ince kabloda gidiş-dönüş ≈ 0,1 – 0,2 Ω.' },
    ],
    example: {
      title: 'Şarj aletinin akım kapasitesini CC geriliminden okumak',
      given: ['Kartta Rd = 5,1 kΩ', 'Şarj aletinin Rp’si (5 V’a): 56 kΩ, 22 kΩ ya da 10 kΩ'],
      steps: [
        '56 kΩ: VCC = 5 · 5,1 / 61,1 ≈ 0,42 V → varsayılan USB akımı (500/900 mA).',
        '22 kΩ: VCC = 5 · 5,1 / 27,1 ≈ 0,94 V → 1,5 A.',
        '10 kΩ: VCC = 5 · 5,1 / 15,1 ≈ 1,69 V → 3 A.',
      ],
      result: 'CC gerilimi 0,42 / 0,94 / 1,69 V → kaynak 0,5–0,9 / 1,5 / 3 A verebilir',
    },
    test: [
      'Şarj aletini tak, VBUS ile GND arasını DC V’ta ölç: 4,75 – 5,25 V olmalı.',
      'Gerilim yoksa CC1 ve CC2 pedlerinin GND’ye 5,1 kΩ olduğunu ohmmetreyle (kablo takılı değilken) doğrula.',
      'Yük altında (ör. 10 Ω, 0,5 A) VBUS’u tekrar ölç; 4,5 V’un altına iniyorsa kablo ya da şarj aleti yetersizdir.',
    ],
    trouble: [
      ['USB-A → C kabloyla çalışıyor, C → C kabloyla çalışmıyor', 'Kartta 5,1 kΩ Rd dirençleri yok ya da yalnız biri var. Her iki CC hattına 5,1 kΩ ekle.'],
      ['Ters takınca çalışmıyor', 'Yalnız CC1 bağlı; fiş çevrilince CC2 kullanılır. İki CC’ye de ayrı Rd koy.'],
      ['Gerilim yükte 4,5 V’un altına iniyor', 'İnce/uzun kablo ya da zayıf powerbank. Kısa ve kalın kablo kullan.'],
      ['Powerbank birkaç saniye sonra kapanıyor', 'Çekilen akım powerbank’ın “yük yok” eşiğinin altında. Küçük bir sürekli yük ekle ya da “düşük akım” kipini aç.'],
    ],
    equiv: [
      ['USB PD tetikleyici (CH224K vb.)', '9 / 12 / 15 / 20 V seçilebilir; PD destekli şarj aleti gerekir.'],
      ['Micro-USB kart', 'CC hattı yok, her 5 V kaynakla çalışır; en çok ≈ 1,8 A.'],
      ['DC jak + adaptör', 'Daha yüksek gerilim ve akım; USB kaynağına bağlı değil.'],
    ],
    sim: 'USB-C girişi 5 V, 0,15 Ω iç dirençli ideal bir gerilim kaynağıdır. CC anlaşması, PD gerilimleri, şarj aletinin akım sınırı ve kablo direnci modellenmez; kaynak istenen her akımı verir. Devredeki ilk kaynaktan 20 A’den fazla çekilirse kısa devre uyarısı çıkar.',
  },
  lipo: {
    overview: [
      'Tek hücreli (1S) lityum polimer pil, Li-ion kimyasının ince alüminyum folyo torbaya paketlenmiş biçimidir. Kılıfı esnek olduğu için 3 – 10 mm kalınlıkta, istenen boyda üretilebilir; isimdeki rakamlar ölçüyü verir: 503035 = 5,0 mm kalınlık, 30 mm genişlik, 35 mm boy. Gerilim dolu iken 4,2 V, nominal 3,7 V, boşken 3,0 V’tur.',
      'Hobi tipi küçük LiPo’ların çoğunun ucunda, kabloların çıktığı yerde küçük bir koruma kartı vardır: DW01 denetleyici ve FS8205 çift MOSFET. Bu kart hücreyi aşırı şarja (≈ 4,3 V), derin boşalmaya (≈ 2,4 V) ve kısa devreye karşı keser. Koruma kartı son çaredir; normal kullanımda şarj TP4056 gibi bir CC/CV şarj entegresiyle yapılmalı, devre 3,3 V civarında kendini kapatmalıdır.',
      'LiPo’nun gerilimi doluluğa göre 4,2 V’tan 3,0 V’a iner; 3,3 V ile çalışan bir ESP32’yi doğrudan beslemek için gerilim fazla, ucuz AMS1117 regülatörüyle beslemek için ise düşüş payı (≈ 1,1 V) yetersizdir. Bu yüzden düşük düşüşlü (LDO: ör. MCP1700, HT7333) ya da buck-boost dönüştürücü tercih edilir.',
    ],
    absmax: [
      ['Şarj gerilimi', '4,20 V ± 0,05 V'],
      ['Şarj akımı', '1C (500 mAh hücre için 0,5 A)'],
      ['Sürekli boşalma akımı', '1C (0,5 A); koruma kartı ≈ 2 – 3 A’de keser'],
      ['Boşalma kesimi', '3,0 V (koruma ≈ 2,4 V)'],
      ['Şarj sıcaklığı', '0 … +45 °C'],
      ['Boşalma sıcaklığı', '−20 … +60 °C'],
    ],
    elec: [
      ['Hücre gerilimi', 'dolu → boş', '3,0', '3,7', '4,2', 'V'],
      ['Kapasite (503035)', '0,2C, 3,0 V’a kadar', '—', '500', '—', 'mAh'],
      ['İç direnç (koruma kartı dahil)', '1 kHz AC', '—', '≈ 0,1 – 0,2', '—', 'Ω'],
      ['Aşırı şarj kesimi (DW01)', '—', '4,25', '4,30', '4,35', 'V'],
      ['Derin boşalma kesimi (DW01)', '—', '2,3', '2,4', '2,5', 'V'],
      ['Kendiliğinden boşalma', '25 °C', '—', '≈ 2 – 3', '—', '%/ay'],
    ],
    package: [
      ['503035', '5,0 × 30 × 35 mm, ≈ 10 g'],
      ['Konnektör', 'JST-PH 2,0 mm, 2 pin (kırmızı +, siyah −)'],
    ],
    formulas: [
      { name: 'Çalışma süresi', expr: 't = 0,8 · Kapasite / Iort', note: 'Kapasitenin ~%80’i güvenle kullanılabilir.' },
      { name: 'C oranı', expr: 'I = C · Kapasite [Ah]', note: '500 mAh hücrede 1C = 0,5 A.' },
      { name: 'Yük altında gerilim', expr: 'V = Vhücre − I · Riç', note: 'WiFi açılışındaki akım darbesi gerilimi bir an düşürür.' },
    ],
    example: {
      title: 'ESP32 projesinin LiPo ile çalışma süresi',
      given: ['Pil: 500 mAh 1S LiPo', 'Ortalama akım: 80 mA (WiFi açık, uyku yok)', 'Kullanılabilir kapasite: %80'],
      steps: [
        'Kullanılabilir yük: 0,8 · 500 = 400 mAh.',
        'Süre: 400 / 80 = 5 saat.',
        'WiFi gönderiminde 0,5 A’lik darbede iç dirençte düşüm: 0,5 · 0,1 = 0,05 V; regülatör payı için hücre ≈ 3,5 V’un altına inince ESP32 resetlenebilir.',
      ],
      result: '≈ 5 saat; derin uyku kullanılırsa günlerce',
    },
    test: [
      'Multimetreyle uç gerilimini ölç: 3,7 – 4,2 V arası normal. 3,0 V’un altıysa hücre derin boşalmış, koruma kartı çıkışı kesmiş olabilir.',
      'Çıkışta 0 V okunuyorsa TP4056 gibi bir şarj cihazına bağla: koruma kartı şarj gelince çıkışı yeniden açar.',
      'Gövdeyi incele: şişmiş, yumuşamış ya da kokan pil kullanılmamalı; tuzlu suda boşaltıp geri dönüşüme ver.',
    ],
    trouble: [
      ['ESP32 WiFi’ye bağlanırken sürekli resetleniyor', 'Akım darbesinde gerilim düşüyor. Beslemeye 470 µF – 1000 µF kondansatör ekle, düşük düşüşlü regülatör kullan.'],
      ['Pil şarj olmuyor, uçlarda 0 V', 'Koruma kartı derin boşalmada kesmiş. Şarj cihazına bağlayıp bekle; düzelmezse hücre ölmüştür.'],
      ['Pil şişmiş', 'Aşırı şarj, derin boşalma ya da ısı nedeniyle gaz oluşmuş. Kullanma, delme; güvenli biçimde at.'],
      ['JST fişi ters', 'Bazı satıcıların kablo renkleri/kutupları farklı. Takmadan önce multimetreyle + ucu doğrula.'],
    ],
    equiv: [
      ['Li-ion 18650', 'Silindirik, 2500 – 3500 mAh, daha dayanıklı gövde; daha ağır ve büyük.'],
      ['LiFePO₄ hücre (3,2 V)', 'Daha güvenli kimya, 3,3 V sistemleri doğrudan besleyebilir; enerji yoğunluğu düşük.'],
      ['3×AA alkalin/NiMH', 'Şarj devresi gerekmez (alkalin); daha ağır.'],
    ],
    sim: 'LiPo pil, seçilen şarj durumuna göre 4,2 / 3,7 / 3,3 V veren ve 0,1 Ω iç dirençli ideal bir gerilim kaynağıdır. Boşalma (kapasite sayımı), koruma kartının aşırı akım/derin boşalma kesimi, şarj ve sıcaklık modellenmez; gerilim kullanıcı değiştirene kadar sabit kalır. Devredeki ilk kaynaktan 20 A’den fazla çekilirse kısa devre uyarısı çıkar.',
  },
  lipo4s: {
    overview: [
      '4S LiPo, dört lityum polimer hücrenin seri bağlandığı drone ve RC pilidir. Dolu iken 4 × 4,2 = 16,8 V, nominal 14,8 V, boşken 4 × 3,3 = 13,2 V verir. Kalın silikon kablolu XT60 güç konnektörünün yanında, her hücrenin ayrı ayrı izlenmesini ve dengelenmesini sağlayan 5 pinli JST-XH denge (balans) konnektörü bulunur.',
      'C değeri pilin kapasitesine göre verebileceği akımı gösterir: 1300 mAh ve 100C → 130 A. Bu değerler pazarlama amaçlı iyimserdir; gerçek ölçümlerde sürekli akım genellikle etiketin yarısı kadardır. Pratikte daha anlamlı ölçü iç dirençtir: iyi durumda bir 1300 mAh 4S paketin hücre başına iç direnci birkaç mΩ’dur ve paket yaşlandıkça büyür.',
      'Yüksek akımda iç dirençteki gerilim düşümüne “sarkma” (voltage sag) denir. Uçuş sırasında gaz açıldığında gerilim bir an birkaç volt düşer, gaz kesilince geri toparlanır. Bu yüzden pil gerilimi yük altında değil, dinlenmiş halde değerlendirilmelidir. LiPo pil daima denge şarj cihazıyla, gözetim altında ve ateşe dayanıklı torbada şarj edilmelidir.',
    ],
    absmax: [
      ['Hücre başına şarj gerilimi', '4,20 V (paket 16,8 V)'],
      ['Hücre başına en düşük gerilim (dinlenmiş)', '3,3 V; 3,0 V altı kalıcı hasar'],
      ['Boşalma akımı (etiket)', '100C sürekli = 130 A'],
      ['Şarj akımı', '1C = 1,3 A (bazı paketlerde 5C’ye kadar)'],
      ['Sıcaklık (çalışma)', '0 … +60 °C; 60 °C üstü şişme'],
    ],
    elec: [
      ['Paket gerilimi', 'boş → dolu', '13,2', '14,8', '16,8', 'V'],
      ['Depolama gerilimi', 'hücre başına 3,8 V', '—', '15,2', '—', 'V'],
      ['Kapasite', '1C, 13,2 V’a kadar', '—', '1300', '—', 'mAh'],
      ['İç direnç (hücre başına)', 'yeni paket', '—', '≈ 5,5', '—', 'mΩ'],
      ['Hücreler arası dengesizlik', 'dolu, dinlenmiş', '—', '—', '0,03', 'V'],
      ['Simülatörde paket iç direnci', '—', '—', '0,026', '—', 'Ω'],
    ],
    package: [
      ['Ölçüler', '≈ 75 × 35 × 35 mm'],
      ['Ağırlık', '≈ 168 g'],
      ['Güç kablosu', '12 AWG silikon, XT60 erkek'],
      ['Denge konnektörü', 'JST-XH 5 pin (2,5 mm)'],
    ],
    formulas: [
      { name: 'Sarkma', expr: 'ΔV = I · Riç', note: 'Riç: paket iç direnci (hücre başına değer × 4).' },
      { name: 'İç dirençte ısı', expr: 'P = I² · Riç', note: 'Yüksek akımda pil ısınır; sıcak pil daha hızlı yaşlanır.' },
      { name: 'En yüksek akım', expr: 'Imaks = C · Kapasite [Ah]', note: '100C × 1,3 Ah = 130 A (etiket değeri).' },
      { name: 'Uçuş süresi (yaklaşık)', expr: 't [dk] = 0,8 · Kapasite [Ah] / Iort · 60', note: 'Kapasitenin %80’i kullanılır.' },
    ],
    example: {
      title: '60 A çekişte sarkma ve uçuş süresi',
      given: ['Paket: 4S 1300 mAh, iç direnç 0,026 Ω (nominal 14,8 V)', 'Tam gaz: 60 A · ortalama uçuş akımı: 25 A'],
      steps: [
        'Sarkma: ΔV = 60 · 0,026 ≈ 1,56 V → uçtaki gerilim 14,8 − 1,56 ≈ 13,24 V.',
        'Pil içinde ısı: P = 60² · 0,026 ≈ 94 W (kısa süreli).',
        'Uçuş süresi: 0,8 · 1,3 / 25 · 60 ≈ 2,5 dakika.',
      ],
      result: 'Tam gazda ≈ 13,2 V, ≈ 94 W iç kayıp; ortalama 25 A’de ≈ 2,5 dk uçuş',
    },
    test: [
      'Denge konnektöründen her hücreyi ayrı ölç (pil kontrol cihazı ya da multimetre): hücreler arasındaki fark 0,03 V’u geçmemeli.',
      'Şarj cihazının iç direnç ölçümünü kullan: hücre başına değer yeniyken ≈ 5 mΩ, iki katına çıkmışsa paket yaşlanmıştır.',
      'Gövdeyi kontrol et: şişme, ezik ya da kablo yalıtımında erime varsa kullanma.',
    ],
    trouble: [
      ['Uçuşta düşük gerilim alarmı erken çalıyor', 'Sarkma: yüksek akımda gerilim anlık düşüyor ya da pil yaşlanmış. Alarm eşiğini yük altı için ayarla, iç direnci kontrol et.'],
      ['Bir hücre diğerlerinden düşük', 'Hücre dengesizliği; denge şarjı yap. Fark sürekli artıyorsa paketi emekliye ayır.'],
      ['Pil uçuş sonrası çok sıcak ve şişiyor', 'Akım pilin gerçek kapasitesini aşıyor. Daha yüksek kapasiteli ya da düşük iç dirençli paket kullan.'],
      ['XT60 konnektör ısınıyor', 'Lehim zayıf ya da konnektör aşınmış. Yeniden lehimle, gerekirse değiştir.'],
    ],
    equiv: [
      ['4S 1500 – 1800 mAh', 'Daha uzun uçuş, daha ağır; 5" drone için yaygın.'],
      ['6S LiPo (22,2 V)', 'Aynı güç için daha düşük akım ve sarkma; motor KV’si buna göre seçilir.'],
      ['Li-ion 4S (18650/21700)', 'Daha yüksek kapasite, düşük akım; uzun menzil uçuşları için.'],
    ],
    sim: 'Paket, seçilen şarj durumuna göre 16,8 / 16,0 / 14,8 / 14,0 / 13,2 V veren ve 0,026 Ω iç dirençli ideal bir gerilim kaynağıdır; iç direnç sayesinde sarkma doğru çıkar. 130 A’in üstünde “pil şişer”, 13,2 V seçildiğinde derin boşalma uyarısı verilir. Boşalma sayımı, hücre dengesizliği, ısınma ve sıcaklığa bağlı iç direnç modellenmez; gerilim seçilen değerde sabit kalır.',
  },
  acsource: {
    overview: [
      'AC kaynak, yönü saniyede f kez değişen sinüs biçimli bir gerilim üretir. Türkiye’de ve Avrupa’da şebeke 230 V, 50 Hz’dir; Kuzey Amerika’da 120 V, 60 Hz kullanılır. “230 V” etkin (RMS) değerdir: aynı direnci aynı güçle ısıtan DC gerilimin karşılığıdır. Sinüs dalgada tepe değer bunun √2 katıdır: 230 V RMS → ≈ 325 V tepe.',
      'Simülatördeki seçenekler 6, 12 ve 24 V RMS (trafo çıkışı gibi güvenli düşük gerilimler) ile 230 V şebekedir. Deneylerin çoğu, doğrultma ve filtreleme devrelerini güvenle görmek için 12 V seçeneğiyle yapılır. Gerçek hayatta 50 V AC’nin üstü tehlikeli kabul edilir; 230 V doğrudan temasta öldürücüdür.',
      'Şebeke gerilimi sabit değildir: yük durumuna göre 207 – 253 V (±%10) arasında dolaşabilir, dalga biçimi de bilgisayar ve LED sürücülerinin çektiği darbeli akımlar yüzünden tepeleri hafif basık bir sinüstür. Devre tasarlarken en yüksek tepe gerilimi (≈ 358 V) hesaba katılmalıdır.',
    ],
    absmax: [
      ['Şebeke gerilimi aralığı (EN 50160)', '230 V ±%10 → 207 – 253 V RMS'],
      ['En yüksek tepe gerilimi', '253 · √2 ≈ 358 V'],
      ['Frekans', '50 Hz ±%1'],
      ['Güvenli düşük gerilim sınırı (SELV)', '50 V AC RMS'],
    ],
    elec: [
      ['Tepe gerilimi (12 V seçeneği)', '—', '—', '16,97', '—', 'V'],
      ['Tepe gerilimi (230 V seçeneği)', '—', '—', '325', '—', 'V'],
      ['Periyot (50 Hz)', '—', '—', '20', '—', 'ms'],
      ['Toplam harmonik bozulma (şebeke)', 'EN 50160', '—', '≈ 2 – 4', '8', '%'],
      ['Simülatörde iç direnç', '—', '—', '0,2', '—', 'Ω'],
    ],
    formulas: [
      { name: 'Anlık gerilim', expr: 'v(t) = Vp · sin(2π · f · t)', note: 'Vp: tepe gerilimi.' },
      { name: 'RMS – tepe ilişkisi', expr: 'Vp = √2 · Vrms ≈ 1,414 · Vrms', note: 'Yalnızca saf sinüs için geçerlidir.' },
      { name: 'Tepe-tepe', expr: 'Vpp = 2 · Vp', note: 'Osiloskopta görülen toplam salınım.' },
      { name: 'Köprü doğrultma + filtre', expr: 'Vdc ≈ Vp − 2 · Vf · ΔV ≈ I / (2 · f · C)', note: 'Vf ≈ 0,7 V; ΔV tam dalga doğrultmada dalgacık.' },
    ],
    example: {
      title: '12 V AC’den köprü doğrultucu ile DC elde etmek',
      given: ['Kaynak: 12 V RMS, 50 Hz', 'Köprü diyot (Vf ≈ 0,7 V × 2)', 'Filtre kondansatörü 1000 µF, yük akımı 100 mA'],
      steps: [
        'Tepe gerilimi: Vp = 12 · 1,414 ≈ 16,97 V.',
        'Köprüden sonra tepe: 16,97 − 1,4 ≈ 15,57 V.',
        'Dalgacık (tam dalga, 100 Hz): ΔV = 0,1 / (2 · 50 · 0,001) = 1 V.',
        'DC çıkış ≈ 15,6 V tepe ile 14,6 V dip arasında; kondansatör en az 25 V’luk seçilmeli.',
      ],
      result: 'Vdc ≈ 15 V, dalgacık ≈ 1 V tepe-tepe',
    },
    test: [
      'Yalnız düşük gerilimli (trafo çıkışı) AC’yi ölç: multimetreyi V~ (AC) kademesine al, RMS değeri oku.',
      'Osiloskopla dalga biçimine bak: 50 Hz’de periyot 20 ms, tepe değer RMS’nin ≈ 1,41 katı olmalı.',
      'Şebekeyi ölçmek gerekiyorsa CAT III sınıfı alet ve sağlam problar kullan, tek elle çalış; öğrenci deneyleri için şebekeyi asla doğrudan ölçme.',
    ],
    trouble: [
      ['Multimetre AC gerilimi beklenenden düşük gösteriyor', 'Alet DC kademesinde ya da “gerçek RMS” değil ve dalga sinüs değil. V~ kademesini seç.'],
      ['Doğrultulmuş çıkışta büyük dalgacık', 'Filtre kondansatörü küçük ya da yük akımı fazla. C = I / (2 · f · ΔV) ile hesapla.'],
      ['Osiloskop toprağı bağlanınca sigorta atıyor', 'Osiloskop toprağı koruma toprağına bağlıdır; şebeke tarafına bağlamak kısa devre yapar. Yalıtım trafosu ya da diferansiyel prob kullan.'],
    ],
    equiv: [
      ['Trafo + şebeke', 'Gerçekte düşük gerilimli AC, şebekeden bir trafo ile elde edilir.'],
      ['Sinyal jeneratörü', 'Frekansı ve dalga biçimi ayarlanabilir; düşük güç (50 Ω çıkış).'],
      ['AC adaptör (ör. 9 V AC)', 'Bazı eski cihazlarda kullanılan, doğrultma devresi içermeyen trafo adaptörü.'],
    ],
    sim: 'AC kaynak, 0,2 Ω iç dirençli saf sinüs gerilim kaynağıdır: v(t) = Vrms·√2·sin(2πft), 50 ya da 60 Hz. 230 V seçilince “gerçek hayatta öldürücü” uyarısı verilir. Şebekenin gerilim dalgalanması, harmonik bozulma, kaynak empedansının frekansla değişimi ve sigorta/kaçak akım rölesi modellenmez; elektrik çarpması simüle edilmez.',
  },
  potentiometer: {
    overview: [
      'Potansiyometre, direnç izi (karbon ya da sermet) üzerinde kayan bir silici (wiper) bulunan üç uçlu ayarlı dirençtir. Dış iki uç arasında sabit toplam direnç vardır; orta uç izi iki parçaya böler. Dış uçlar besleme ile GND’ye bağlanırsa orta uç 0 V ile besleme arasında ayarlanabilen bir gerilim bölücü çıkışı verir; Arduino’nun analog girişi bu gerilimi okuyarak düğme konumunu bilir.',
      'İz eğrisi (taper) doğrusal (B) ya da logaritmik (A) olabilir. Doğrusal potta direnç milin dönüşüyle orantılıdır; ses ayarında kulak logaritmik duyduğu için A tipi kullanılır. Simülatördeki pot doğrusaldır ve iki biçimde gelir: milli döner potansiyometre (ses, parlaklık, servo ayarı) ve tornavidayla ayarlanan trimpot (bir kez ayarlanıp bırakılan eşik, kontrast ayarları).',
      'Orta uç ve tek bir dış uç kullanılırsa pot ayarlı direnç (reosta) olur. Bu bağlantıda silici uca döndürüldüğünde direnç sıfıra iner; LED ya da transistör tabanı gibi bir yükü korumak için seri sabit direnç eklenmelidir. Silici kontağı izin en zayıf noktasıdır: içinden ancak birkaç mA geçirilmelidir.',
    ],
    absmax: [
      ['Anma gücü (16 mm karbon pot, doğrusal)', '≈ 0,1 – 0,2 W (70 °C)'],
      ['Anma gücü (3296 çok turlu trimpot)', '0,5 W (70 °C)'],
      ['En yüksek gerilim (16 mm pot)', '≈ 200 V DC'],
      ['Silici akımı', 'birkaç mA; reosta kullanımında güç sınırı izin kısalan bölümüne düşer'],
      ['Çalışma sıcaklığı', '−10 … +70 °C (karbon), −55 … +125 °C (sermet trimpot)'],
    ],
    elec: [
      ['Toplam direnç toleransı (karbon)', '25 °C', '−20', '—', '+20', '%'],
      ['Toplam direnç toleransı (3296 trimpot)', '25 °C', '−10', '—', '+10', '%'],
      ['Uç direnci (silici en uçta)', '—', '—', '≈ 20', '—', 'Ω'],
      ['Dönme açısı (döner pot)', '—', '—', '300', '—', '°'],
      ['Mekanik ömür (döner pot)', '—', '10 000', '—', '—', 'çevrim'],
      ['Mekanik ömür (trimpot)', '—', '200', '—', '—', 'çevrim'],
    ],
    package: [
      ['Döner pot (16 mm)', 'Ø16 mm gövde, 6 mm mil, M7 somun; 3 bacak 5 mm aralık'],
      ['Döner pot (9 mm, breadboard)', '9,5 × 10 mm gövde, 2,5 mm aralık'],
      ['Trimpot (3296W)', '9,5 × 4,8 × 10 mm, 25 turlu, bacak aralığı 2,54 mm'],
    ],
    formulas: [
      { name: 'Boşta bölücü çıkışı', expr: 'Vorta = Vbesleme · x', note: 'x: silici konumu (0 – 1), doğrusal pot.' },
      { name: 'Yüklü bölücü', expr: 'Vorta = Vb · (Ralt ∥ Ryük) / (Rüst + Ralt ∥ Ryük)', note: 'Rüst = (1 − x) · R, Ralt = x · R.' },
      { name: 'Arduino ADC değeri', expr: 'ADC = Vorta / Vref · 1023', note: 'UNO: 10 bit, Vref = 5 V.' },
      { name: 'Reosta gücü', expr: 'P = I² · (x · R)', note: 'Güç izin kısa bölümünde toplanır; anma gücü yalnız tam iz için geçerlidir.' },
    ],
    example: {
      title: 'Orta konumdaki 10 kΩ pota 10 kΩ yük bağlamak',
      given: ['Pot 10 kΩ, silici ortada (x = 0,5)', 'Besleme 5 V', 'Çıkışa bağlı yük 10 kΩ'],
      steps: [
        'Boşta: Vorta = 5 · 0,5 = 2,5 V.',
        'Alt yarım: 5 kΩ ∥ 10 kΩ = 3,33 kΩ.',
        'Yüklü çıkış: V = 5 · 3,33 / (5 + 3,33) ≈ 2,0 V.',
        'Hata %20; yük direnci potun en az 10 katı olmalı ya da çıkışa op-amp tampon konmalı. Arduino’nun analog girişi (≈ 100 MΩ) bu sorunu yaşatmaz.',
      ],
      result: 'Yüksüz 2,5 V → 10 kΩ yükle 2,0 V',
    },
    code: {
      lang: 'cpp',
      title: 'Pot ile LED parlaklığı ayarlamak',
      src: `const int POT = A0;   // pot orta ucu
const int LED = 9;    // PWM pini, 220 Ω ile LED

void setup() {
  Serial.begin(9600);
  pinMode(LED, OUTPUT);
}

void loop() {
  int ham = analogRead(POT);              // 0 – 1023
  int pwm = map(ham, 0, 1023, 0, 255);    // 0 – 255
  analogWrite(LED, pwm);
  float volt = ham * 5.0 / 1023.0;
  Serial.print("Gerilim: ");
  Serial.println(volt);
  delay(100);
}`,
    },
    test: [
      'Ohmmetreyle iki dış uç arasını ölç: etiketteki toplam direnç ±%20 içinde olmalı ve mil döndükçe değişmemeli.',
      'Bir dış uç ile orta uç arasını ölçerken mili yavaşça çevir: direnç 0’a yakın değerden toplam dirence kadar sıçramasız, düzgün değişmeli.',
      'Okuma döndürürken anlık olarak sonsuza (OL) sıçrıyorsa iz aşınmış ya da kirli: kontak spreyi dene ya da değiştir.',
    ],
    trouble: [
      ['Analog okuma döndürürken rastgele sıçrıyor', 'Silici kontağı kirli/aşınmış ya da kablo gevşek. Kontak temizleyici kullan, okumaları birkaç örnekle ortala.'],
      ['Değer yalnız milin bir bölümünde değişiyor', 'Logaritmik (A) pot takılmış ya da orta uç yerine dış uç okunuyor. Bacak sırasını ve gövde kodunu (B10K = doğrusal) kontrol et.'],
      ['Reosta olarak kullanılan pot yandı', 'Silici uca gelince tüm akım iz parçasının çok kısa bölümünden geçti. Seri sabit direnç ekle.'],
      ['Döndürme yönü ters', 'Dış uçların bağlantısını değiştir (besleme ve GND yer değiştirsin).'],
    ],
    equiv: [
      ['Logaritmik pot (A10K)', 'Ses seviyesi ayarı; kulak algısına uygun.'],
      ['Çok turlu trimpot (3296)', '25 turla hassas ayar; regülatör ya da referans gerilim ayarı.'],
      ['Döner enkoder (KY-040)', 'Sonsuz dönüş, dijital çıktı; konumu yazılım tutar.'],
      ['Dijital pot (MCP41010)', 'SPI ile ayarlanan 256 kademeli direnç; mekanik aşınma yok.'],
    ],
    sim: 'Pot, silici konumuna göre bölünen iki ideal dirençtir: uç 1 – orta = x·R, orta – uç 3 = (1 − x)·R. Her bölüm en az 0,5 Ω kabul edilir (sıfır direnç olmasın diye). Eğri yalnız doğrusaldır; döner ve trimpot görünümü elektriksel olarak aynıdır. Anma gücü ve yanma, silici kontak direnci, gürültü ve aşınma modellenmez; harcanan güç raporlanır ama uyarı verilmez. Arıza bulma oyununda pot kopuk yapılabilir.',
  },
  ldr: {
    overview: [
      'LDR (ışığa bağımlı direnç ya da fotodirenç), kadmiyum sülfür (CdS) tabakasının ışık aldıkça iletkenleştiği iki uçlu bir sensördür. Gövdedeki yılan biçimli çizgi, iki elektrot arasındaki CdS yoludur. Karanlıkta direnç 1 MΩ’un üstündeyken, oda ışığında birkaç kΩ, güneşte birkaç yüz Ω’a iner. Yaygın tipler GL5516, GL5528 ve GL5539’dur; adlarındaki son haneler 10 lx’taki direnç aralığını gösterir.',
      'Direnç ile ışık arasındaki ilişki logaritmik bir doğrudur: R = R10 · (lux / 10)^(−γ). Gama (γ) çoğu LDR’de 0,6 – 0,8 arasındadır; ışık 10 kat artınca direnç ≈ 5 – 6 kat azalır. Bu yüzden LDR geniş bir ışık aralığını (1 – 10 000 lx) tek bir bölücüyle ölçebilir ama doğru bir lüksmetre değildir: parçadan parçaya %30 – 50 fark olağandır.',
      'LDR yavaştır: aydınlanmada ≈ 20 ms, kararmada ≈ 30 ms içinde tepki verir ve uzun karanlıktan sonra direnci saniyelerce değişmeye devam eder. Gece lambası, alacakaranlık anahtarı ve ışık izleyen robot için idealdir; ışık bariyeri veya kızılötesi haberleşme için fototransistör ya da fotodiyot gerekir. CdS içerdiği için AB’de (RoHS) birçok üründe kullanımı kısıtlanmıştır.',
    ],
    absmax: [
      ['En yüksek gerilim (GL55xx)', '150 V DC'],
      ['Güç kaybı', '100 mW (25 °C)'],
      ['Çalışma sıcaklığı', '−30 … +70 °C'],
    ],
    elec: [
      ['Aydınlık direnci GL5528', '10 lx', '8', '—', '20', 'kΩ'],
      ['Karanlık direnci GL5528', '10 s karanlık sonrası', '1', '—', '—', 'MΩ'],
      ['Gama (γ = log(R10/R100))', '10 – 100 lx', '0,6', '0,7', '0,8', '—'],
      ['Tepe spektral duyarlılık', '—', '—', '540', '—', 'nm'],
      ['Yükselme / düşme süresi', '—', '—', '20 / 30', '—', 'ms'],
    ],
    package: [
      ['Gövde (5 mm)', 'Ø5 × 2 mm epoksi kaplı seramik disk'],
      ['Bacak', '≈ 30 mm, aralık 3,4 – 4 mm'],
    ],
    formulas: [
      { name: 'Işık – direnç ilişkisi', expr: 'R = R10 · (E / 10)^(−γ)', note: 'E: aydınlık (lx), R10: 10 lx’taki direnç.' },
      { name: 'Bölücü çıkışı (LDR üstte)', expr: 'Vçıkış = Vb · Rsabit / (Rsabit + RLDR)', note: 'Işık arttıkça çıkış yükselir.' },
      { name: 'ADC’den direnç', expr: 'RLDR = Rsabit · (1023 / ADC − 1)', note: 'LDR üstte, sabit direnç GND tarafında.' },
      { name: 'En iyi sabit direnç', expr: 'Rsabit ≈ √(Rkaranlık · Raydınlık)', note: 'İlgilenilen ışık aralığının ortasında en yüksek duyarlılık.' },
    ],
    example: {
      title: 'LDR + 10 kΩ bölücüyle ışık seviyesi',
      given: ['Bağlantı: 5 V – LDR – A0 – 10 kΩ – GND', 'LDR: R10 = 10 kΩ, γ = 0,8'],
      steps: [
        '10 lx (loş oda): RLDR = 10 kΩ → V = 5 · 10 / 20 = 2,5 V.',
        '300 lx (aydınlık oda): RLDR = 10 · 30^(−0,8) ≈ 0,66 kΩ → V = 5 · 10 / 10,66 ≈ 4,69 V.',
        '1 lx (gece): RLDR = 10 · 0,1^(−0,8) ≈ 63 kΩ → V ≈ 0,68 V.',
        'Gece lambası eşiği olarak ≈ 2,5 V (10 lx) seçmek mantıklıdır.',
      ],
      result: '1 / 10 / 300 lx → ≈ 0,68 / 2,5 / 4,69 V',
    },
    code: {
      lang: 'cpp',
      title: 'LDR ile gece lambası',
      src: `const int LDR = A0;   // 5V - LDR - A0 - 10k - GND
const int LED = 13;
const int ESIK = 512; // ~2,5 V: yaklasik 10 lx

void setup() {
  Serial.begin(9600);
  pinMode(LED, OUTPUT);
}

void loop() {
  int ham = analogRead(LDR);
  // LDR direnci (ohm): 10k * (1023 / ham - 1)
  float r = 10000.0 * (1023.0 / max(ham, 1) - 1.0);
  Serial.print("LDR: ");
  Serial.println(r);
  digitalWrite(LED, ham < ESIK ? HIGH : LOW); // karanlikta yak
  delay(200);
}`,
    },
    test: [
      'Ohmmetreyi 2 MΩ kademesine al, LDR’nin üstünü parmağınla kapat: direnç yüzlerce kΩ – MΩ seviyesine çıkmalı.',
      'Üstüne fener tut: direnç birkaç yüz Ω’a inmeli. Okuma hiç değişmiyorsa LDR kırık ya da bacaklar kopuk.',
      'Ölçümü değiştirirken birkaç saniye bekle; karanlıkta direnç yavaşça yükselmeye devam eder (bellek etkisi).',
    ],
    trouble: [
      ['Lamba alacakaranlıkta yanıp sönüyor', 'Eşik etrafında gürültü. Histerezis ekle (ör. 450’de yak, 550’de söndür) ya da okumaları ortala.'],
      ['Lamba kendi ışığıyla sönüyor', 'LED’in ışığı LDR’ye düşüyor (geri besleme). LDR’yi lambadan uzaklaştır ya da gölgele.'],
      ['Okuma ışıkla neredeyse değişmiyor', 'Sabit direnç uygun değil (ör. 1 MΩ ya da 100 Ω). Aralığın ortasına uygun 4,7 – 47 kΩ seç.'],
      ['Floresan altında okuma titriyor', 'Lamba 100 Hz’de titrer; LDR yavaş olsa da bir kısmını görür. Birkaç örneğin ortalamasını al.'],
    ],
    equiv: [
      ['Fototransistör (PT333, TEPT5700)', 'Mikrosaniyeler mertebesinde hızlı; ışık bariyeri ve kızılötesi algılama.'],
      ['Fotodiyot (BPW34)', 'Doğrusal ve çok hızlı; hassas ölçüm için op-amp gerekir.'],
      ['BH1750 ışık sensörü', 'I²C ile doğrudan lüks verir; kalibreli ölçüm.'],
    ],
    sim: 'LDR, ışığa bağlı ideal bir dirençtir: R = 10 kΩ · (lux / 10)^(−0,8), 100 Ω – 1 MΩ arasında sınırlanır; 0,5 lx’un altında 1 MΩ kabul edilir. Işık kaydırıcıdan değiştirilir ve direnç anında değişir. Tepki gecikmesi, karanlık belleği, renk (dalga boyu) duyarlılığı, sıcaklık etkisi ve parçalar arası saçılma modellenmez; güç sınırı denetlenmez. Arıza bulma oyununda LDR kopuk yapılabilir.',
  },
  ntc: {
    overview: [
      'NTC termistör, sıcaklık arttıkça direnci düşen (negatif sıcaklık katsayılı) bir dirençtir. Mangan, nikel ve kobalt oksitlerinden sinterlenmiş bir seramik boncuktan yapılır. Simülatördeki tip, hobi projelerinde en yaygın olan 10 kΩ (25 °C’de), B = 3950 K değerli MF52 benzeri epoksi kaplı termistördür; 3D yazıcı tablalarında ve su geçirmez problarda aynı değerler kullanılır.',
      'Direnç sıcaklıkla üstel değişir: 0 °C’de ≈ 33,6 kΩ, 25 °C’de 10 kΩ, 50 °C’de ≈ 3,6 kΩ, 100 °C’de ≈ 0,7 kΩ. Bu güçlü değişim termistörü dar aralıkta (−20 … 120 °C) çok duyarlı yapar: 25 °C civarında her derece için direnç ≈ %4 değişir. Hassas uygulamalarda Steinhart–Hart denklemi, çoğu iş için tek katsayılı B (beta) denklemi kullanılır.',
      'Ölçüm için termistör sabit bir dirençle gerilim bölücü kurar; sabit direnç genellikle R25 ile aynı seçilir (10 kΩ). Ölçüm akımı termistörü ısıtır (kendinden ısınma): MF52’nin ısıl dağılım sabiti ≈ 2 mW/°C olduğundan 1 mW harcanan güç okumayı ≈ 0,5 °C yükseltir. Bu yüzden bölücü dirençleri küçük seçilmemelidir. NTC’nin büyük gövdeli güç tipleri ise (ör. 5D-11) açılıştaki akım darbesini sınırlamak için kullanılır.',
    ],
    absmax: [
      ['Anma gücü (MF52)', '50 mW (25 °C)'],
      ['Çalışma sıcaklığı', '−40 … +125 °C'],
      ['Isıl zaman sabiti (durgun hava)', '≤ 20 s'],
    ],
    elec: [
      ['R25 toleransı', '25 °C', '−1', '—', '+1', '%'],
      ['B değeri (25/50 °C)', '—', '3910', '3950', '3990', 'K'],
      ['Direnç', '0 °C', '—', '33,6', '—', 'kΩ'],
      ['Direnç', '50 °C', '—', '3,59', '—', 'kΩ'],
      ['Direnç', '100 °C', '—', '0,70', '—', 'kΩ'],
      ['Isıl dağılım sabiti', 'durgun hava', '—', '≈ 2', '—', 'mW/°C'],
    ],
    package: [
      ['MF52 boncuk', 'Ø ≈ 2,5 mm epoksi damla, emaye bacaklar'],
      ['Su geçirmez prob', 'Ø5 mm paslanmaz kılıf, 1 m kablo'],
    ],
    formulas: [
      { name: 'B (beta) denklemi', expr: 'R = R25 · e^(B · (1/T − 1/298,15))', note: 'T kelvin cinsinden (°C + 273,15).' },
      { name: 'Dirençten sıcaklık', expr: '1/T = 1/298,15 + ln(R / R25) / B', note: 'Sonuçtan 273,15 çıkarılarak °C bulunur.' },
      { name: 'Bölücü (NTC üstte)', expr: 'V = Vb · Rsabit / (Rsabit + RNTC)', note: 'Sıcaklık arttıkça V yükselir.' },
      { name: 'Kendinden ısınma hatası', expr: 'ΔT = P / δ', note: 'δ: ısıl dağılım sabiti (mW/°C).' },
    ],
    example: {
      title: 'ADC okumasından sıcaklık hesaplamak',
      given: ['Bağlantı: 5 V – NTC – A0 – 10 kΩ – GND', 'Arduino okuması: 700 (10 bit)', 'R25 = 10 kΩ, B = 3950 K'],
      steps: [
        'Gerilim: V = 700 · 5 / 1023 ≈ 3,42 V.',
        'NTC direnci: R = 10 kΩ · (5 − 3,42) / 3,42 ≈ 4,61 kΩ.',
        '1/T = 1/298,15 + ln(4,61 / 10) / 3950 → T ≈ 316,6 K.',
        'Sıcaklık: 316,6 − 273,15 ≈ 43,5 °C.',
      ],
      result: 'ADC 700 → ≈ 43,5 °C',
    },
    code: {
      lang: 'cpp',
      title: 'NTC ile sıcaklık ölçümü (B denklemi)',
      src: `const int NTC = A0;          // 5V - NTC - A0 - 10k - GND
const float R_SABIT = 10000.0;
const float R25 = 10000.0;
const float B = 3950.0;

void setup() {
  Serial.begin(9600);
}

void loop() {
  int ham = analogRead(NTC);
  float v = ham * 5.0 / 1023.0;
  float r = R_SABIT * (5.0 - v) / v;     // NTC direnci
  float tK = 1.0 / (1.0 / 298.15 + log(r / R25) / B);
  float tC = tK - 273.15;
  Serial.print("Sicaklik: ");
  Serial.print(tC);
  Serial.println(" C");
  delay(500);
}`,
    },
    test: [
      'Oda sıcaklığında (≈ 25 °C) ohmmetreyle ölç: ≈ 10 kΩ okunmalı.',
      'Termistörü parmaklarının arasında tut: birkaç saniyede direnç ≈ 6 kΩ’a (≈ 37 °C) doğru düşmeli.',
      'Kaynamış suya batır (yalıtımlı prob ise): ≈ 0,7 kΩ’a yaklaşmalı. Değer hiç değişmiyorsa NTC kopuk ya da bu bir PTC’dir.',
    ],
    trouble: [
      ['Sıcaklık okuması −273 °C ya da anlamsız', 'NTC kopuk (ADC ≈ 0) ya da bölücü ters bağlanmış. Bağlantıyı ve formüldeki üst/alt direnç sırasını kontrol et.'],
      ['Okuma birkaç derece yüksek', 'Kendinden ısınma ya da B değeri farklı (3435 / 3950). Bölücü direncini büyüt, datasheet’teki B ile hesapla.'],
      ['Değer çok yavaş değişiyor', 'Isıl zaman sabiti: kalın kılıflı problarda 10 – 30 s normaldir.'],
      ['Uzun kabloda okuma gürültülü', 'Analog girişe 100 nF kondansatör ekle, birkaç örneğin ortalamasını al.'],
    ],
    equiv: [
      ['NTC 10 kΩ B3435', 'Farklı B değeri; formülde B’yi değiştirmek yeterli.'],
      ['LM35 / TMP36', 'Doğrusal analog çıkış (10 mV/°C); hesap gerekmez.'],
      ['DS18B20', 'Dijital (1-Wire), ±0,5 °C kalibreli; su geçirmez problu tipleri var.'],
      ['PT100 / PT1000', 'Platin direnç: geniş aralık (−200 … 600 °C), özel ölçüm devresi gerekir.'],
    ],
    sim: 'NTC, sıcaklık kaydırıcısına (−20 … 120 °C) bağlı ideal bir dirençtir; direnç B denklemiyle hesaplanır: R = 10 kΩ · e^(3950 · (1/T − 1/298,15)). Kendinden ısınma, ısıl gecikme, tolerans ve güç sınırı modellenmez; sıcaklık değişince direnç anında değişir.',
  },
  capacitor: {
    overview: [
      'Kutupsuz kondansatör, iki iletken arasına konmuş ince bir yalıtkandan (dielektrik) oluşur ve gerilim uygulandığında yük depolar. Simülatörde iki tipi vardır: seramik disk ve polyester film (MKT). Seramikler pF’tan birkaç µF’a kadar, ucuz ve küçüktür; her entegrenin besleme bacağındaki 100 nF dekuplaj kondansatörü genellikle seramiktir. Film kondansatörler daha büyük ama çok daha kararlıdır: kapasiteleri gerilim ve sıcaklıkla neredeyse değişmez.',
      'Seramiklerde dielektrik sınıfı önemlidir. C0G (NP0) sınıfı kararlıdır (±30 ppm/°C) ama yalnızca küçük değerlerde bulunur; filtre ve osilatör için kullanılır. X7R orta kararlılıktadır (−55 … 125 °C arasında ±%15). Y5V/Z5U ucuzdur ama kapasitesi sıcaklıkla %80’e kadar düşebilir. X7R ve Y5V’de ayrıca DC öngerilim etkisi vardır: anma gerilimine yaklaştıkça kapasite belirgin azalır.',
      'Değer gövdede üç haneli kodla yazılır: ilk iki hane rakam, üçüncü hane pF cinsinden sıfır sayısıdır. 104 = 10 × 10⁴ pF = 100 nF, 103 = 10 nF, 222 = 2,2 nF. Ardından gelen harf toleransı (J = ±%5, K = ±%10, M = ±%20), sonraki sayı ise dayanma gerilimini gösterir (ör. 104K 50V).',
    ],
    absmax: [
      ['Dayanma gerilimi (seramik disk)', '50 V DC (seçilen model)'],
      ['Dayanma gerilimi (MKT film)', '63 – 100 V DC'],
      ['Çalışma sıcaklığı', 'X7R: −55 … +125 °C · Y5V: −30 … +85 °C · MKT: −55 … +100 °C'],
      ['Darbe gerilimi', '≈ 2,5 × anma gerilimi, 1 – 5 s (seramik)'],
    ],
    elec: [
      ['Sıcaklıkla kapasite değişimi (C0G)', '−55 … 125 °C', '−30', '—', '+30', 'ppm/°C'],
      ['Sıcaklıkla kapasite değişimi (X7R)', '−55 … 125 °C', '−15', '—', '+15', '%'],
      ['Sıcaklıkla kapasite değişimi (Y5V)', '−30 … 85 °C', '−82', '—', '+22', '%'],
      ['Kayıp faktörü tan δ (X7R)', '1 kHz', '—', '—', '2,5', '%'],
      ['Kayıp faktörü tan δ (MKT)', '1 kHz', '—', '—', '1', '%'],
      ['Yalıtım direnci', '25 °C, anma gerilimi', '10', '—', '—', 'GΩ'],
    ],
    package: [
      ['Seramik disk', 'Ø3 – 6 mm, bacak aralığı 2,54 / 5,08 mm'],
      ['MKT kutu', '7,2 × 2,5 × 6,5 mm (100 nF 63 V), aralık 5 mm'],
      ['SMD MLCC', '0805 / 0603 / 0402; değer gövdede yazmaz'],
    ],
    formulas: [
      { name: 'Yük', expr: 'Q = C · V', note: 'Coulomb cinsinden depolanan yük.' },
      { name: 'Kapasitif reaktans', expr: 'Xc = 1 / (2π · f · C)', note: 'Frekans arttıkça kondansatör daha kolay geçirir.' },
      { name: 'RC zaman sabiti', expr: 'τ = R · C', note: 'Bir τ’da kondansatör son değerin %63’üne dolar, 5τ’da tamamen.' },
      { name: 'RC alçak geçiren kesim frekansı', expr: 'fc = 1 / (2π · R · C)', note: 'Bu frekansta çıkış −3 dB (%70,7).' },
      { name: 'Depolanan enerji', expr: 'E = ½ · C · V²', note: 'Joule cinsinden.' },
    ],
    example: {
      title: '1 kΩ + 100 nF ile alçak geçiren filtre',
      given: ['R = 1 kΩ, C = 100 nF (104)', 'Giriş: PWM sinyali ya da gürültülü sensör çıkışı'],
      steps: [
        'Zaman sabiti: τ = 1000 · 100·10⁻⁹ = 0,1 ms.',
        'Kesim frekansı: fc = 1 / (2π · 1000 · 100·10⁻⁹) ≈ 1592 Hz.',
        '1 kHz’te kondansatörün reaktansı da ≈ 1592 Ω’dur; 100 MHz’te ise ≈ 0,016 Ω — bu yüzden 100 nF yüksek frekanslı gürültüyü GND’ye kısa devre eder.',
      ],
      result: 'fc ≈ 1,59 kHz; 490 Hz’lik Arduino PWM’ini ancak kısmen süzer (daha büyük C gerekir)',
    },
    test: [
      'Devreden sök. Kapasite ölçen multimetrede (F kademesi) değeri oku: kodun tolerans aralığında olmalı (104K → 90 – 110 nF).',
      'Ohmmetrede kondansatör uçları sonsuz (OL) göstermeli. Düşük direnç okunuyorsa dielektrik delinmiştir (kısa devre).',
      'Büyük film kondansatörlerde ölçmeden önce uçları bir dirençle boşalt.',
    ],
    trouble: [
      ['Entegre ara sıra resetleniyor ya da kararsız', 'Besleme bacağında 100 nF dekuplaj yok ya da bacaktan uzak. Kondansatörü VCC–GND pinlerine olabildiğince yakın koy.'],
      ['RC zamanlaması hesaptan çok farklı', 'Y5V seramik kullanılmış; kapasitesi sıcaklık ve gerilimle değişiyor. Film ya da C0G kullan.'],
      ['Kondansatör ısınıyor ya da çatladı', 'Dayanma gerilimi aşıldı ya da yüksek AC akım taşıyor. Daha yüksek gerilimli tip seç.'],
      ['Ses devresinde cızırtı/mikrofonik etki', 'X7R/Y5V seramikler titreşimde gerilim üretir (piezo etkisi). Sinyal yolunda film kondansatör kullan.'],
    ],
    equiv: [
      ['C0G/NP0 seramik', 'Kararlı, düşük kayıplı; osilatör, filtre, kristal yük kondansatörü (pF seviyesi).'],
      ['MKP polipropilen film', 'Çok düşük kayıp, yüksek darbe akımı; ses ve şebeke (X2) uygulamaları.'],
      ['Elektrolitik', 'µF – mF seviyesi; kutuplu, daha yüksek kaçak ve ESR.'],
      ['SMD MLCC (0805)', 'Aynı değerler yüzey montaj; çok düşük ESL, yüksek frekans dekuplajı için en iyi.'],
    ],
    sim: 'Kondansatör ideal kapasite olarak çözülür (i = C·dV/dt, ikinci derece Gear tümlemesi); DC çalışma noktasında açık devredir. ESR, ESL, kaçak direnci, DC öngerilim etkisi ve sıcaklık katsayısı modellenmez. Dayanma gerilimi yalnızca bilgi içindir: kutupsuz kondansatör aşırı gerilimde bozulmaz. Tolerans açıksa kapasite toleransa göre rastgele saptırılır; arıza bulma oyununda kısa devre yapılabilir.',
  },
  electrolytic: {
    overview: [
      'Alüminyum elektrolitik kondansatör, küçük hacimde büyük kapasite (1 µF – 10 000 µF ve üzeri) elde etmenin en ucuz yoludur. İçinde, yüzeyi aşındırılarak pürüzlendirilmiş bir alüminyum folyo (anot), onun üzerinde elektrokimyasal olarak büyütülmüş çok ince alüminyum oksit (dielektrik), elektrolit emdirilmiş kâğıt ve ikinci bir folyo (katot) sarılıdır. Oksit tabakası yalnızca bir yönde yalıtır: ters gerilimde çözülür, akım geçer, elektrolit kaynar ve gövde şişer ya da patlar.',
      'Gövdedeki açık renkli şerit ve “−” işaretleri eksi ucu gösterir; yeni kondansatörde artı bacak daha uzundur. Üstteki K ya da + biçimli çentik basınç tahliyesidir: aşırı basınçta oradan açılır. Üzerindeki 105 °C ibaresi en yüksek çalışma sıcaklığıdır; ömür bu sıcaklıkta 1000 – 2000 saat verilir ve her 10 °C düşüşte yaklaşık iki katına çıkar.',
      'Elektrolitik kondansatörün ideal olmayan yanları önemlidir: eşdeğer seri direnci (ESR) birkaç yüz mΩ – birkaç Ω’dur, dalgacık akımıyla ısınır; kaçak akımı seramiğe göre binlerce kat büyüktür; elektrolit yıllar içinde kurur. Bu yüzden güç kaynağı filtrelerinde, regülatör girişlerinde ve enerji tamponlarında kullanılır; zamanlama devrelerinde değer toleransı (±%20) hesaba katılmalıdır.',
    ],
    absmax: [
      ['Anma gerilimi', 'Gövdede yazan (6,3 – 100 V)'],
      ['Darbe (surge) gerilimi', '≈ 1,15 × anma gerilimi, kısa süreli'],
      ['Ters gerilim', 'İzin verilmez (anlık ≈ 1 V’a kadar tolere edilebilir)'],
      ['Çalışma sıcaklığı', '−40 … +105 °C (105 °C sınıfı)'],
      ['Dalgacık akımı', 'Serinin tablosundaki değer (ör. 100 µF 16 V ≈ 0,2 A, 120 Hz)'],
    ],
    elec: [
      ['Kapasite toleransı', '120 Hz, 20 °C', '−20', '—', '+20', '%'],
      ['Kaçak akım', '2 dk sonra, anma gerilimi', '—', '—', '0,01 · C · V veya 3', 'µA'],
      ['Kayıp faktörü tan δ (16 V)', '120 Hz', '—', '—', '0,16', '—'],
      ['ESR (100 µF 16 V, genel amaçlı)', '100 kHz', '—', '≈ 0,5 – 1', '—', 'Ω'],
      ['Ömür', '105 °C, anma gerilimi', '1000', '2000', '—', 'saat'],
    ],
    package: [
      ['Radyal 100 µF 16 V', 'Ø5 × 11 mm, bacak aralığı 2 mm'],
      ['Radyal 1000 µF 25 V', 'Ø10 × 20 mm, bacak aralığı 5 mm'],
      ['Kutup işareti', 'Açık renkli şerit = eksi; uzun bacak = artı'],
    ],
    formulas: [
      { name: 'Filtre dalgacığı (tam dalga)', expr: 'ΔV ≈ I / (2 · f · C)', note: 'Yarım dalga doğrultmada payda f · C olur.' },
      { name: 'Gerekli kapasite', expr: 'C ≈ I / (2 · f · ΔV)', note: 'İstenen dalgacıktan kondansatör değeri.' },
      { name: 'Kaçak akım sınırı', expr: 'Ikaçak ≤ 0,01 · C[µF] · V[V] µA', note: 'Ya da 3 µA; hangisi büyükse.' },
      { name: 'Ömür (Arrhenius yaklaşımı)', expr: 'L = L0 · 2^((Tmaks − T) / 10)', note: 'Her 10 °C serinlik ömrü iki katına çıkarır.' },
      { name: 'Enerji', expr: 'E = ½ · C · V²', note: '4700 µF 16 V’ta ≈ 0,6 J.' },
    ],
    example: {
      title: '12 V trafo + köprü doğrultucu için filtre kondansatörü',
      given: ['Trafo çıkışı 12 V RMS, 50 Hz, köprü doğrultucu', 'Yük akımı 0,5 A', 'İzin verilen dalgacık ≈ 1 V'],
      steps: [
        'Tepe gerilim: 12 · 1,414 − 1,4 ≈ 15,6 V.',
        'Gerekli kapasite: C = 0,5 / (2 · 50 · 1) = 5000 µF → standart 4700 µF seçilir.',
        '4700 µF ile dalgacık: ΔV = 0,5 / (2 · 50 · 0,0047) ≈ 1,06 V.',
        'Gerilim: 15,6 V’un en az 1,5 katı → 25 V’luk kondansatör. Dalgacık akımı ≥ 0,5 A olan seri seçilmeli.',
      ],
      result: '4700 µF 25 V, dalgacık ≈ 1,06 V',
    },
    test: [
      'Önce kondansatörü bir dirençle (ör. 1 kΩ) boşalt.',
      'Kapasite kademesinde ölç: değer etiketin ±%20’si içinde olmalı. Belirgin düşükse elektrolit kurumuştur.',
      'Ohmmetrede kırmızı prob + uca: direnç önce düşük başlayıp kondansatör doldukça yükselmeli. Sürekli düşük kalıyorsa kısa devredir.',
      'Gövdede şişme, üstte kabarma ya da tabanda sızıntı varsa ölçüm yapmadan değiştir. ESR ölçer varsa değeri serinin tablosuyla karşılaştır.',
    ],
    trouble: [
      ['Kondansatör patladı ya da üstü kabardı', 'Ters bağlandı ya da anma gerilimi aşıldı. Şeridin GND tarafında olduğunu kontrol et, gerilimin 1,5 – 2 katı dayanımlı olanı seç.'],
      ['Güç kaynağı çıkışında 100 Hz uğultu/dalgacık artmış', 'Filtre kondansatörünün kapasitesi düşmüş ya da ESR’si artmış (yaşlanma). Değiştir.'],
      ['RC zamanlayıcı süresi hesaptan uzun/kısa', 'Tolerans ±%20 ve kaçak akım. Kritik zamanlamada film ya da tantal kullan, yüksek dirençlerden kaçın.'],
      ['Cihaz yıllar sonra çalışmıyor', 'Elektrolit kurumuş; özellikle sıcak bölgedeki kondansatörler. ESR ölç, şüpheli olanları değiştir.'],
    ],
    equiv: [
      ['Düşük ESR serisi (ör. Panasonic FR, Nichicon HE)', 'Anahtarlamalı güç kaynaklarında; daha yüksek dalgacık akımı.'],
      ['Tantal', 'Daha küçük, kararlı, düşük kaçak; ters gerilime ve darbe akımına daha hassas.'],
      ['Polimer alüminyum', 'Çok düşük ESR, kurumaz; pahalı.'],
      ['Bipolar (NP) elektrolitik', 'İki yönlü; ses kuplajı ve hoparlör filtreleri.'],
    ],
    sim: 'İdeal kapasite olarak çözülür (Gear tümlemesi). Uç gerilimi −1 V’un altına inerse “ters kutuplanmış” uyarısı verilir; −1,5 V’un altına inerse ya da anma geriliminin 1,2 katını aşarsa kondansatör patlar ve açık devre olur (yenisiyle değiştirilene kadar). ESR, kaçak akım, dalgacık akımı ısınması ve yaşlanma modellenmez. Tolerans açıksa kapasite ±%20 içinde rastgele saptırılır; arıza bulma oyununda kısa devre yapılabilir.',
  },
  inductor: {
    overview: [
      'Bobin (endüktör), bir çekirdeğe ya da havaya sarılmış telden oluşur. İçinden akım geçince manyetik alanda enerji depolar ve akımdaki her değişime, değişimle orantılı bir gerilimle karşı koyar: V = L · dI/dt. Bu yüzden bobin DC’de yalnızca telinin direnci kadar direnç gösterirken, frekans arttıkça daha zor geçirir (XL = 2πfL). Kondansatörün tam tersi davranışıdır.',
      'Endüktans sarım sayısının karesiyle ve çekirdeğin geçirgenliğiyle artar. Ferrit çekirdekli radyal (davul tipi) bobinler µH – mH aralığındadır; güç kaynaklarında toroid ve korumalı SMD bobinler kullanılır. Bir bobinin iki kritik akım değeri vardır: doyma akımı (Isat, çekirdek doyunca endüktans hızla düşer) ve anma akımı (Irms, sargı ısınması genellikle 40 °C artışla sınırlanır).',
      'Bobinden geçen akım aniden kesilirse (anahtar açılırsa, transistör kapanırsa) depolanan enerji boşalacak yol arar ve uçlarda yüzlerce volta varan gerilim sıçraması oluşur. Röle bobinleri, motorlar ve selenoidler de birer bobindir; bu yüzden sürücü transistörlerinin yanına ters paralel bir “serbest geçiş” (flyback) diyotu konur.',
    ],
    absmax: [
      ['Anma akımı Irms', 'Modele bağlı (sargı ısınması ≈ +40 °C sınırı)'],
      ['Doyma akımı Isat', 'Modele bağlı (endüktans ≈ %10 – 30 düşer)'],
      ['Çalışma sıcaklığı (ferrit davul)', '≈ −40 … +125 °C'],
    ],
    elec: [
      ['Endüktans toleransı (radyal davul)', '1 kHz', '−10', '—', '+10', '%'],
      ['Sargı direnci DCR (10 mH radyal)', '25 °C', '—', '≈ 10 – 30', '—', 'Ω'],
      ['Sargı direnci DCR (100 µH güç bobini)', '25 °C', '—', '≈ 0,05 – 0,3', '—', 'Ω'],
      ['Öz rezonans frekansı (10 mH)', '—', '—', '≈ 100 – 300', '—', 'kHz'],
      ['Simülatör varsayılanı', '—', '—', '10 mH, 1 Ω', '—', '—'],
    ],
    package: [
      ['Radyal davul (8 × 10 mm)', 'Bacak aralığı 5 mm'],
      ['Eksenel (direnç görünümlü)', 'Renk koduyla µH cinsinden değer'],
      ['Toroid', 'Halka çekirdek, 10 – 30 mm; güç kaynakları'],
    ],
    formulas: [
      { name: 'Bobin gerilimi', expr: 'V = L · dI/dt', note: 'Akım ne kadar hızlı değişirse gerilim o kadar büyük.' },
      { name: 'Endüktif reaktans', expr: 'XL = 2π · f · L', note: 'DC’de (f = 0) yalnız sargı direnci kalır.' },
      { name: 'RL zaman sabiti', expr: 'τ = L / R', note: 'Akım bir τ’da son değerin %63’üne ulaşır.' },
      { name: 'Depolanan enerji', expr: 'E = ½ · L · I²', note: 'Anahtar açılınca bu enerji gerilim sıçraması olarak açığa çıkar.' },
      { name: 'Buck dönüştürücü dalgacık akımı', expr: 'ΔI = (Vgiriş − Vçıkış) · D / (f · L)', note: 'D = Vçıkış / Vgiriş görev oranı.' },
    ],
    example: {
      title: '10 mH bobinin 5 V’ta 100 Ω üzerinden dolması',
      given: ['L = 10 mH, sargı direnci 1 Ω', 'Seri direnç 100 Ω, besleme 5 V'],
      steps: [
        'Son akım: I = 5 / (100 + 1) ≈ 49,5 mA.',
        'Zaman sabiti: τ = 0,01 / 101 ≈ 99 µs; akım ≈ 0,5 ms’de (5τ) son değerine oturur.',
        'Depolanan enerji: E = ½ · 0,01 · 0,0495² ≈ 12,3 µJ.',
        'Anahtar açılırsa bu enerji yol bulamazsa yüksek gerilim sıçraması yapar; bobine ters paralel 1N4148/1N4007 konmalı.',
      ],
      result: 'I ≈ 49,5 mA, τ ≈ 99 µs, E ≈ 12,3 µJ',
    },
    test: [
      'Ohmmetreyle sargı direncini ölç: datasheet’teki DCR’ye yakın olmalı. Sonsuz (OL) okunursa tel kopmuştur.',
      'LCR ölçer ya da endüktans kademesi olan multimetreyle 1 kHz’te endüktansı ölç.',
      'Sargılar arası kısa devreyi DCR ile anlamak zordur; şüphede endüktansı aynı tip sağlam bobinle karşılaştır.',
    ],
    trouble: [
      ['Transistör ya da Arduino pini bobin/röle sürerken bozuluyor', 'Serbest geçiş diyotu yok; kesilme anındaki gerilim sıçraması transistörü deliyor. Bobine ters paralel diyot ekle.'],
      ['Buck dönüştürücüde bobin ısınıyor, verim düşük', 'Akım doyma akımını aşıyor ya da DCR yüksek. Daha yüksek Isat/düşük DCR’li bobin seç.'],
      ['Bobin vınlıyor (ses çıkarıyor)', 'Duyulabilir frekansta anahtarlama ya da gevşek sargı. Frekansı değiştir ya da vernikli/korumalı bobin kullan.'],
      ['LC filtre beklenenden kötü süzüyor', 'Bobinin öz rezonans frekansının üstünde çalışılıyor; yüksek frekansta kondansatör gibi davranır. Ferrit boncuk ya da daha küçük değerli bobin ekle.'],
    ],
    equiv: [
      ['Korumalı SMD güç bobini', 'Manyetik alanı dışarı yaymaz; anahtarlamalı kaynaklar için.'],
      ['Ferrit boncuk', 'Yüksek frekansta kayıplı; parazit bastırma için, enerji depolamaz.'],
      ['Toroid bobin', 'Kapalı manyetik devre, düşük kaçak alan; yüksek akım filtreleri.'],
      ['Ortak mod bobini (common-mode choke)', 'İki sargılı; şebeke ve veri hattı EMI filtrelerinde.'],
    ],
    sim: 'Bobin, seri sargı direnci ile ideal bir endüktans olarak çözülür (L·dI/dt = V, Gear tümlemesi); akım adımlar arasında süreklidir, bu yüzden anahtar açıldığında gerçekçi gerilim sıçraması görülür. DC çalışma noktasında yalnızca sargı direnci kalır. Doyma, çekirdek kayıpları, parazitik kapasite (öz rezonans), anma akımı ve ısınma modellenmez; bobin ne kadar akım taşırsa taşısın uyarı vermez.',
  },
  fuse: {
    overview: [
      'Sigorta, devreye seri bağlanan ve akım belirli bir sınırı belirli bir süre aştığında eriyerek devreyi kalıcı olarak açan koruma elemanıdır. Cam gövdeli 5 × 20 mm sigortada iki metal başlık arasına gerilmiş ince bir tel bulunur; tel, I² · R ısısı erime sıcaklığını aşınca kopar. Cam gövde sayesinde tel görülebilir: atmış sigortada tel kopuk ya da cam içi isli görünür.',
      'Sigortanın akım değeri “bu akımda atar” değil, “bu akımı sürekli taşır” demektir. IEC 60127’ye göre hızlı (F) bir sigorta anma akımının 1,5 katını en az bir saat taşır, 2,1 katında 30 dakika içinde, 10 katında ise birkaç ms içinde atar. Yavaş (T, gecikmeli) sigortalar motor ve trafo açılışındaki kısa süreli darbelere dayanır; hızlı sigortalar yarı iletkenleri korumak için seçilir.',
      'Sigorta seçiminde üç değer önemlidir: anma akımı, anma gerilimi (sigorta attığında ark sönmeli) ve kesme kapasitesi (kısa devrede güvenle kesebileceği en büyük akım). Atan sigorta, sorun bulunmadan daha büyük değerliyle ya da tel sarılarak “onarılmamalıdır”: sigorta devrenin değil, kabloların ve yangının koruyucusudur.',
    ],
    absmax: [
      ['Anma gerilimi (5 × 20 mm cam)', '250 V AC'],
      ['Kesme kapasitesi (düşük, cam gövde)', '35 A ya da 10 × In (hangisi büyükse), 250 V AC'],
      ['Sürekli akım', 'In’in ≈ %75’i (25 °C’de değer düşürme önerisi)'],
      ['Çalışma sıcaklığı', '−55 … +125 °C (sıcaklık arttıkça akım taşıma düşer)'],
    ],
    elec: [
      ['Atmama süresi (F, IEC 60127-2)', '1,5 × In', '60', '—', '—', 'dk'],
      ['Atma süresi', '2,1 × In', '—', '—', '30', 'dk'],
      ['Atma süresi', '2,75 × In', '0,01', '—', '2', 's'],
      ['Atma süresi', '4 × In', '0,003', '—', '0,3', 's'],
      ['Atma süresi', '10 × In', '—', '—', '0,02', 's'],
      ['Soğuk direnç (1 A F)', '25 °C', '—', '≈ 0,1', '—', 'Ω'],
    ],
    package: [
      ['Cam 5 × 20 mm', 'Ø5,2 × 20 mm, metal başlıklı; tutucu ya da klips ile'],
      ['Cam 6,3 × 32 mm', 'Daha yüksek akım/gerilim; eski cihazlar'],
      ['Bıçak (araç) sigortası', 'Renk kodlu: 5 A açık kahve, 10 A kırmızı, 15 A mavi'],
    ],
    formulas: [
      { name: 'Sigorta seçimi', expr: 'In ≥ Iyük / 0,75', note: 'Sürekli yük, sigorta anma akımının %75’ini geçmemeli.' },
      { name: 'Erime enerjisi', expr: 'I² · t (A²s)', note: 'Açılış darbesinin I²t değeri sigortanın erime I²t’sinden küçük olmalı.' },
      { name: 'Sigorta üzerindeki kayıp', expr: 'P = I² · Rsigorta', note: 'Küçük akımlı sigortaların direnci büyüktür (birkaç Ω olabilir).' },
    ],
    example: {
      title: '12 V 2 A yük için sigorta seçimi',
      given: ['Sürekli yük akımı 2 A, besleme 12 V DC', 'Açılışta kısa süreli darbe (motor) var'],
      steps: [
        'En küçük anma akımı: 2 / 0,75 ≈ 2,67 A → standart 3,15 A.',
        'Motor açılış darbesi için gecikmeli tip (T3,15A) seçilir; hızlı tip açılışta gereksiz atabilir.',
        'Gerilim: 250 V anma, 12 V DC için fazlasıyla yeterli; kesme kapasitesi kaynağın kısa devre akımından büyük olmalı.',
      ],
      result: 'T3,15A 250 V, 5 × 20 mm cam sigorta',
    },
    test: [
      'Sigortayı tutucudan çıkar, multimetreyi süreklilik (bip) ya da 200 Ω kademesine al.',
      'Uçlar arasında birkaç Ω’un altında (çoğunlukla < 1 Ω) okunmalı; OL okunuyorsa sigorta atmıştır.',
      'Cam gövdeyi ışığa tut: tel kopuk, erimiş ya da cam içi kararmışsa atmıştır. Kararmış cam, büyük kısa devre akımına işarettir; önce nedeni bul.',
    ],
    trouble: [
      ['Sigorta açılışta hemen atıyor', 'Kısa devre ya da açılış darbesi. Devreyi sigortasız ölçmek yerine akım sınırlı kaynakla dene; darbe ise gecikmeli (T) tip kullan.'],
      ['Sigorta saatler sonra rastgele atıyor', 'Sürekli akım anma değerine çok yakın ya da sigorta sıcak ortamda. Bir üst değere çık ya da yükü düşür.'],
      ['Sigorta sağlam ama devre çalışmıyor', 'Tutucu kontakları oksitlenmiş/gevşek. Tutucunun iki ucunda gerilim ölç.'],
      ['Sigorta yerine tel konmuş devre ısındı', 'Koruma ortadan kalkmış. Doğru değerde sigorta tak ve aşırı akımın nedenini bul.'],
    ],
    equiv: [
      ['Resetlenebilir sigorta (polyfuse)', 'Kendini sıfırlar; USB ve düşük güç hatları için. Daha yavaş ve tam kesmez.'],
      ['Gecikmeli (T) sigorta', 'Motor/trafo açılış darbelerine dayanır.'],
      ['Otomatik sigorta (MCB)', 'Şebeke tesisatında; mekanik olarak tekrar kurulur.'],
      ['Bıçak tip sigorta', 'Araç ve 12 V sistemlerde.'],
    ],
    sim: 'Sigorta 0,05 Ω’luk bir dirençtir. Akımın mutlak değeri anma akımını aştığı ilk adımda hemen atar, açık devre olur ve olay günlüğüne yazılır; “Sigortayı değiştir” ile yenilenir. Gerçek sigortanın zaman–akım eğrisi (1,5 × In’de saatlerce dayanması), hızlı/gecikmeli tip farkı, I²t, sıcaklık etkisi ve ark modellenmez: simülatördeki sigorta anma akımının hemen üstünde, anında atar.',
  },
  supercap: {
    overview: [
      'Süperkapasitör (elektrikli çift katman kondansatörü, EDLC) farad seviyesinde kapasiteye sahip bir enerji deposudur: 1 F, aynı boyuttaki bir elektrolitik kondansatörden binlerce kat fazladır. Klasik dielektrik yerine, gözenekli aktif karbon elektrotların yüzeyinde elektrolit iyonlarının oluşturduğu nanometre kalınlığında “çift katman” kullanılır. Gram başına yüzlerce m² yüzey alanı bu büyük kapasiteyi sağlar.',
      'Tek bir hücre ancak ≈ 2,7 V’a dayanır. 5,5 V’luk tipler (simülatördeki gibi) içeride seri bağlı iki hücredir. Hücreler arasında kaçak akım farkı olduğundan, kullanıcı birden fazla süperkapasitörü seri bağlarsa her birine paralel dengeleme direnci (ya da aktif dengeleyici) koymalıdır; aksi halde bir hücre aşırı gerilime maruz kalır.',
      'Süperkapasitör pilin yerini tam tutmaz: enerji yoğunluğu Li-ion’un ≈ %5’i kadardır ve gerilimi boşaldıkça doğrusal düşer. Buna karşılık saniyeler içinde dolar, yüz binlerce kez şarj edilebilir ve soğukta çalışır. RTC saat yedeklemesi, güneş enerjili sensörlerde gece tamponu ve kısa süreli güç kesintisinde veri kaydetmek için idealdir. Küçük düğme tiplerin iç direnci (ESR) onlarca Ω olduğundan yüksek akım veremez.',
    ],
    absmax: [
      ['Anma gerilimi', '5,5 V DC (iki hücre seri)'],
      ['Ters gerilim', 'İzin verilmez'],
      ['Çalışma sıcaklığı', '−25 … +70 °C (5,5 V düğme tipler)'],
      ['Darbe/kısa devre akımı', 'ESR ile sınırlı; düğme tiplerde ≈ 0,1 A’i aşma'],
    ],
    elec: [
      ['Kapasite toleransı', '25 °C', '−20', '—', '+80', '%'],
      ['ESR (0,1 – 1 F düğme tip)', '1 kHz', '—', '≈ 30 – 75', '—', 'Ω'],
      ['ESR (1 – 5 F silindirik)', '1 kHz', '—', '≈ 0,1 – 0,5', '—', 'Ω'],
      ['Kaçak akım (1 F)', '72 saat sonra, 5,5 V', '—', '≈ 2 – 10', '—', 'µA'],
      ['Çevrim ömrü', '25 °C', '100 000', '—', '—', 'çevrim'],
    ],
    package: [
      ['Düğme tip (0,1 – 1 F)', 'Ø11,5 – 21,5 mm, 2 bacak (yatay/dikey)'],
      ['Silindirik (1 – 5 F)', 'Ø8 – 12,5 mm, radyal bacak; çift hücre için iki silindir seri paket'],
    ],
    formulas: [
      { name: 'Enerji', expr: 'E = ½ · C · V²', note: '1 F 5,5 V → ≈ 15 J.' },
      { name: 'Kullanılabilir enerji', expr: 'E = ½ · C · (V1² − V2²)', note: 'V2: devrenin çalışabildiği en düşük gerilim.' },
      { name: 'Sabit akımla yedekleme süresi', expr: 't = C · (V1 − V2) / I', note: 'Kaçak akım da I’ye eklenmeli.' },
      { name: 'Şarj zaman sabiti', expr: 'τ = R · C', note: '100 Ω ve 1 F → τ = 100 s; 5τ’da dolar.' },
    ],
    example: {
      title: '1 F süperkapasitörle RTC yedeklemesi',
      given: ['C = 1 F, dolu 5 V', 'RTC en az 2 V’ta çalışıyor', 'RTC yedek akımı 5 µA'],
      steps: [
        'Kullanılabilir gerilim aralığı: 5 − 2 = 3 V.',
        'Süre: t = 1 · 3 / 5·10⁻⁶ = 600 000 s ≈ 6,9 gün (kaçak akım dahil değil).',
        'Kullanılabilir enerji: ½ · 1 · (5² − 2²) = 10,5 J.',
        'Şarj için 100 Ω seri direnç: τ = 100 s, ≈ 8 dakikada dolar; başlangıç akımı 50 mA ile sınırlanır.',
      ],
      result: '≈ 6,9 gün yedekleme (kaçak akım bunu kısaltır)',
    },
    test: [
      'Önce uçlarını 100 Ω ile tamamen boşalt.',
      'Seri 100 Ω üzerinden 5 V’a bağla, belirli aralıklarla gerilimi ölç: τ = R·C’den kapasiteyi hesapla (%63’e ulaşma süresi / R).',
      'Doldurduktan sonra kaynağı çıkar, bir gün bekle: gerilim çok hızlı düşüyorsa kaçak akım yüksektir.',
    ],
    trouble: [
      ['Süperkapasitör bağlanınca devre resetleniyor ya da sigorta atıyor', 'Boş süperkapasitör ilk anda kısa devre gibidir. Şarj yoluna seri direnç ya da akım sınırlı şarj devresi koy.'],
      ['Yedekleme süresi beklenenden çok kısa', 'ESR yüksek tipte yük akımı fazla ya da kaçak akım büyük. Kaçak akımı ve yükü ölç.'],
      ['Seri bağlı süperkapasitörlerden biri şişti', 'Dengesiz gerilim paylaşımı. Her hücreye paralel dengeleme direnci ekle.'],
      ['Gerilim yük bağlanınca hemen düşüyor', 'Düğme tipin ESR’si (onlarca Ω) yüksek akımda büyük düşüm yapar. Düşük ESR’li silindirik tip kullan.'],
    ],
    equiv: [
      ['CR2032 düğme pil', 'Daha fazla enerji, yıllarca RTC yedekleme; şarj edilemez.'],
      ['LiPo / Li-ion pil', 'Çok daha yüksek enerji; şarj devresi ve koruma gerekir.'],
      ['Büyük elektrolitik (ör. 10 000 µF)', 'Düşük ESR, yüksek akım; enerjisi süperkapasitörün yüzde biri kadar.'],
      ['Lityum iyon kapasitör (LIC)', 'Süperkapasitörden yüksek enerji, pil kadar uzun ömür; 2,2 – 3,8 V.'],
    ],
    sim: 'Süperkapasitör, elektrolitikle aynı modeli kullanır: ideal kapasite (0,1 / 0,47 / 1 / 5 F). Uç gerilimi −1 V’un altında ters kutuplama uyarısı verir; −1,5 V’un altına inerse ya da 6,6 V’u (5,5 V × 1,2) aşarsa patlar ve açık devre olur. ESR, kaçak akım ve kendi kendine boşalma modellenmez: ideal model gerçeğe göre çok daha yüksek akım verebilir ve dolu halde gerilimini sonsuza kadar korur.',
  },
  polyfuse: {
    overview: [
      'Resetlenebilir sigorta (PPTC, polyfuse), iletken karbon parçacıkları karıştırılmış bir polimerden yapılır. Normalde parçacıklar birbirine değer ve direnç düşüktür (≈ 1 Ω altı). Akım aşırı arttığında ısınan polimer genleşir, karbon zincirleri kopar ve direnç birkaç bin katına çıkar: akım küçük bir kaçak akıma iner. Güç kesilip parça soğuyunca polimer büzülür ve sigorta kendiliğinden eski haline döner.',
      'İki temel değeri vardır: tutma akımı (Ihold, 23 °C’de atmadan sürekli taşıdığı akım) ve atma akımı (Itrip, kesinlikle attığı akım; genellikle 2 × Ihold). Arada kalan bölgede atıp atmayacağı sıcaklığa ve parçaya bağlıdır. Atma süresi aşırı akımın büyüklüğüne göre milisaniyelerden saniyelere uzanır; cam sigortaya göre yavaştır.',
      'Arduino UNO’nun USB girişinde 500 mA’lik bir polyfuse vardır: kısa devrede bilgisayarın portunu korur. Atmış durumdaki polyfuse kendi ısısını korumak için küçük bir akım taşımaya devam eder; yani devreyi tam olarak ayırmaz. Her atma sonrası soğuk direnci bir miktar artar ve bir saat içinde ancak kısmen eski değerine döner.',
    ],
    absmax: [
      ['En yüksek gerilim (MF-R ailesi)', '30 V DC (bazı değerlerde 60 V)'],
      ['En yüksek kesme akımı', '40 A'],
      ['Çalışma sıcaklığı', '−40 … +85 °C'],
    ],
    elec: [
      ['Tutma akımı Ihold (MF-R050)', '23 °C', '—', '0,5', '—', 'A'],
      ['Atma akımı Itrip (MF-R050)', '23 °C', '—', '1,0', '—', 'A'],
      ['Direnç (atmamış, MF-R050)', '23 °C', '0,77', '—', '1,17', 'Ω'],
      ['Tutma akımının sıcaklıkla değişimi', '85 °C', '—', '≈ %60 – 65', '—', 'Ihold’un'],
      ['Simülatörde atmamış direnç', '—', '—', '0,3 / Ihold', '—', 'Ω'],
      ['Simülatörde atmış direnç', '—', '—', '200', '—', 'Ω'],
    ],
    package: [
      ['Radyal disk (MF-R)', '≈ 7 × 3 × 11 mm, bacak aralığı 5,1 mm'],
      ['SMD (1206 / 1812)', 'USB ve kart girişleri için'],
    ],
    formulas: [
      { name: 'Normal çalışmada gerilim düşümü', expr: 'ΔV = I · R', note: 'Polyfuse direnci düşük gerilimli hatlarda fark edilir (5 V’ta 0,2 – 0,5 V).' },
      { name: 'Atmış haldeki kaçak akım', expr: 'Ikaçak ≈ V / Ratmış', note: 'Polyfuse tam kesmez.' },
      { name: 'Seçim kuralı', expr: 'Ihold ≥ Iyük (Tmaks’ta)', note: 'Sıcak ortamda Ihold düşer; değer düşürme tablosunu uygula.' },
    ],
    example: {
      title: 'USB 5 V hattında 0,5 A polyfuse',
      given: ['Hat 5 V, normal yük 0,4 A', 'Polyfuse Ihold = 0,5 A (simülatör: R = 0,3 / 0,5 = 0,6 Ω, atınca 200 Ω)'],
      steps: [
        'Normal çalışmada düşüm: 0,4 · 0,6 = 0,24 V → devreye ≈ 4,76 V ulaşır (gerçek MF-R050 ile ≈ 0,3 – 0,47 V düşüm).',
        'Kısa devrede akım 1 A’i aşar, sigorta atar.',
        'Atmış halde kısa devreden geçen akım: 5 / 200 = 25 mA; port korunur.',
      ],
      result: 'Normalde ≈ 0,24 V düşüm, atınca ≈ 25 mA kaçak',
    },
    test: [
      'Soğuk haldeyken ohmmetreyle ölç: tutma akımına göre birkaç yüz mΩ – birkaç Ω arasında olmalı.',
      'Ayarlı güç kaynağıyla (akım sınırı 2 × Ihold) seri bağlayıp akımı artır: Itrip civarında akım birden düşmeli, parça ısınmalı.',
      'Gücü kes, bir dakika bekle, tekrar ölç: direnç yeniden düşük değere dönmeli.',
    ],
    trouble: [
      ['Devre bir süre çalışıp kesiliyor, sonra kendiliğinden düzeliyor', 'Yük akımı Ihold’a yakın; polyfuse ısınıp atıyor. Daha yüksek Ihold seç ya da parçayı ısı kaynaklarından uzaklaştır.'],
      ['USB cihazında gerilim 4,5 V’un altında', 'Polyfuse’un ve kablonun direnci yük altında düşüm yapıyor. Düşük dirençli tip seç.'],
      ['Kısa devre giderildi ama devre çalışmıyor', 'Polyfuse hâlâ atmış durumda: gerilimi tamamen kes, soğumasını bekle.'],
    ],
    equiv: [
      ['Cam sigorta (5 × 20 mm)', 'Kalıcı ve tam keser, daha hızlı; atınca değiştirilmesi gerekir.'],
      ['eFuse entegresi (TPS2595 vb.)', 'Hassas ayarlı akım sınırı, hızlı kesme; aktif devre.'],
      ['Akım sınırlı yük anahtarı', 'USB port güç anahtarları; sınırlar ve hata bayrağı verir.'],
    ],
    sim: 'Polyfuse, durumuna göre iki değerli bir dirençtir: atmamışken 0,3 Ω / Ihold (0,5 A için 0,6 Ω), atmışken 200 Ω. Akım 2 × Ihold’u aştığı ilk adımda hemen atar; uçlarındaki gerilim 0,3 V’un altına indiğinde (yük kalkınca ya da güç kesilince) “soğuyup” kendini sıfırlar. Isınma süresi, atma zamanının akıma bağlılığı, sıcaklığa göre Ihold değişimi ve atma sonrası artan direnç modellenmez.',
  },
  crystal: {
    overview: [
      'Kuvars kristal, ince bir kuvars diliminin iki yüzüne metal elektrot buharlaştırılarak yapılır. Kuvars piezoelektriktir: gerilim uygulanınca bükülür, bükülünce gerilim üretir. Dilimin boyutları ve kesim açısı ona çok keskin bir mekanik rezonans frekansı verir; elektriksel olarak bu, Q değeri on binlerce olan bir seri LC devresi gibi görünür. Bir yükselteç (mikrodenetleyicinin içindeki Pierce osilatörü) ile birlikte kararlı bir saat sinyali üretir.',
      'Arduino UNO’nun ATmega328P’si 16 MHz HC-49 kristalle çalışır: kristal XTAL1 ve XTAL2 pinlerine, her iki ucundan birer 22 pF kondansatörle GND’ye bağlanır. Bu iki kondansatör, kart üzerindeki kaçak kapasiteyle birlikte kristalin datasheet’te istediği yük kapasitesini (CL) oluşturur; yanlış seçilirse frekans birkaç on ppm kayar ya da osilatör hiç başlamaz.',
      '32,768 kHz’lik küçük silindir kristaller saat (RTC) içindir: 32 768 = 2¹⁵ olduğundan 15 bitlik bir sayıcı tam 1 saniye üretir. Bu kristaller ayar çatalı biçimindedir, çok düşük güç seviyesinde (≈ 1 µW) sürülmelidir ve frekansları sıcaklıkla paraboliktir: 25 °C’den uzaklaştıkça yavaşlarlar. ±20 ppm tolerans günde ≈ 1,7 s, ayda ≈ 52 s sapma demektir.',
    ],
    absmax: [
      ['Sürme seviyesi (HC-49, MHz)', '≈ 0,5 – 1 mW (en çok)'],
      ['Sürme seviyesi (32,768 kHz ayar çatalı)', '≈ 1 µW (en çok)'],
      ['Çalışma sıcaklığı', '−20 … +70 °C (ticari)'],
      ['Lehim', '260 °C, 10 s (gövdeye yakın ısıtma kristali bozabilir)'],
    ],
    elec: [
      ['Frekans toleransı', '25 °C', '−20', '—', '+20', 'ppm'],
      ['Sıcaklık kararlılığı (MHz)', '−20 … 70 °C', '−30', '—', '+30', 'ppm'],
      ['Yük kapasitesi CL', '—', '—', '18 – 20', '—', 'pF'],
      ['Eşdeğer seri direnç ESR (16 MHz)', '—', '—', '—', '≈ 40 – 60', 'Ω'],
      ['ESR (32,768 kHz)', '—', '—', '—', '≈ 35 – 50', 'kΩ'],
      ['Paralel kapasite C0', '—', '—', '—', '7', 'pF'],
      ['Yaşlanma', 'ilk yıl, 25 °C', '−5', '—', '+5', 'ppm'],
    ],
    package: [
      ['HC-49/US', '11 × 4,7 × 3,5 mm, bacak aralığı 4,88 mm'],
      ['Silindir (32,768 kHz)', 'Ø2 × 6 mm (ya da Ø3 × 8 mm)'],
      ['SMD 3225 / 2016', '3,2 × 2,5 mm, 4 ped'],
    ],
    formulas: [
      { name: 'Yük kapasitesi', expr: 'CL = C1 · C2 / (C1 + C2) + Ckaçak', note: 'Ckaçak ≈ 3 – 5 pF (pin ve iz kapasitesi).' },
      { name: 'Kondansatör seçimi (C1 = C2)', expr: 'C = 2 · (CL − Ckaçak)', note: 'Datasheet’teki CL’ye göre.' },
      { name: 'Frekans hatası', expr: 'Δf = f · ppm · 10⁻⁶', note: '16 MHz ±20 ppm → ±320 Hz.' },
      { name: 'Saat sapması', expr: 'Δt = t · ppm · 10⁻⁶', note: '20 ppm → günde ≈ 1,73 s.' },
    ],
    example: {
      title: '16 MHz kristal için yük kondansatörleri',
      given: ['Kristal CL = 18 pF', 'Kaçak kapasite ≈ 5 pF', 'Kartta 22 pF takılı'],
      steps: [
        '22 pF ile gerçek yük: 22 · 22 / 44 + 5 = 16 pF (biraz düşük → frekans birkaç ppm yüksek çalışır).',
        'İdeal değer: C = 2 · (18 − 5) = 26 pF → standart 27 pF.',
        'Tolerans etkisi: ±20 ppm, 16 MHz’te ±320 Hz demektir; UART ve millis() için önemsizdir.',
      ],
      result: '27 pF ideal; 22 pF de çalışır (birkaç ppm sapma)',
    },
    test: [
      'Kristali multimetreyle doğrudan test etmek mümkün değildir; ohmmetrede uçlar arası sonsuz (OL) olmalı. Düşük direnç okunuyorsa iç kısa devre vardır.',
      'Çalışan devrede osiloskopla XTAL2 pinine 10× prob ile bak: frekansta 1 – 3 V tepe-tepe sinüse yakın sinyal görülmeli (1× prob osilatörü durdurabilir).',
      'Mikrodenetleyiciyle test: 1 s’lik millis() döngüsünü uzun süre çalıştırıp bir saatle karşılaştır.',
    ],
    trouble: [
      ['Kendi yaptığın ATmega kartı programlanamıyor/çalışmıyor', 'Kristal osilatörü başlamıyor: 22 pF kondansatörler eksik, izler uzun ya da sigorta (fuse) ayarları yanlış. Kristali ve kondansatörleri pinlere yakın koy.'],
      ['Seri haberleşmede bozuk karakterler', 'Kristal frekansı yazılımdakiyle aynı değil (ör. 8 MHz kristal, 16 MHz tanımı). F_CPU ve fuse ayarını kontrol et.'],
      ['RTC saati günde saniyeler kaçırıyor', '32,768 kHz kristalin yük kapasitesi uyumsuz ya da sıcaklık 25 °C’den uzak. DS3231 gibi sıcaklık dengeli RTC kullan.'],
      ['Kristal lehimden sonra çalışmıyor', 'Aşırı ısı ya da düşme kuvarsı çatlatmış. Yenisiyle değiştir.'],
    ],
    equiv: [
      ['Seramik rezonatör (16 MHz)', 'Kondansatörleri içinde, 3 bacaklı; ±%0,5 tolerans, ucuz (Arduino Nano/UNO’nun USB çipi).'],
      ['Hazır kristal osilatör (XO)', 'Besleme verilince saat sinyali çıkarır; harici devre gerekmez.'],
      ['TCXO', 'Sıcaklık dengeli, ±2 ppm; GPS ve hassas saatler.'],
      ['Dahili RC osilatör', 'Kristal gerektirmez; ±%1 – 10 doğruluk.'],
    ],
    sim: 'Kristal simülasyonda yalnızca uçları arasında ≈ 5 pF’lık ideal bir kondansatördür. Rezonans, osilasyon, yük kapasitesi ve ppm toleransı modellenmez; frekans seçimi yalnızca bilgi kartına ve etikete yansır. Simülatördeki mikrodenetleyici kartları zamanlamayı kristalden bağımsız olarak kendi çekirdeğiyle üretir: kristali çıkarmak kartı durdurmaz.',
  },
  tantalum: {
    overview: [
      'Tantal kondansatör, sinterlenmiş tantal tozundan bir anot, üzerinde büyütülmüş tantal pentoksit (Ta₂O₅) dielektrik ve katot olarak mangan dioksit (MnO₂) ya da iletken polimerden oluşur. Ta₂O₅’in dielektrik sabiti yüksek ve tabakası çok ince olduğundan, aynı kapasite alüminyum elektrolitiğe göre çok daha küçük hacme sığar. Kapasitesi sıcaklık ve gerilimle seramiğe göre çok daha kararlıdır, kaçak akımı düşüktür ve kurumaz.',
      'Tantalın zayıf yanı arıza biçimidir: MnO₂ katotlu tantal aşırı gerilim, ters gerilim ya da yüksek açılış akımı darbesiyle kısa devre olur ve kısa devre akımı yeterince büyükse alev alır. Bu yüzden düşük empedanslı hatlarda anma geriliminin en fazla %50’sinde kullanılması önerilir: 5 V hattına 10 V, 12 V hattına 25 V’luk tantal. Polimer katotlu tiplerde bu kural %80’e kadar gevşer ve yanma riski düşer.',
      'Damla (dipped) tipte artı bacak gövdedeki “+” işaretiyle ve daha uzun bacakla gösterilir (elektrolitiğin tersine, işaret artıyı gösterir). SMD tantallarda gövdedeki çizgi artı uçtur. ESR’si 1 – 5 Ω civarındadır; bu değer, eski LDO regülatörlerin (ör. LM1117) çıkış kararlılığı için gereken “ESR penceresine” uyduğundan tantal uzun süre regülatör çıkış kondansatörü olarak tercih edilmiştir.',
    ],
    absmax: [
      ['Anma gerilimi', 'Seçilen model (6,3 – 35 V); önerilen çalışma ≤ %50’si'],
      ['Darbe (surge) gerilimi', '≈ 1,3 × anma gerilimi (85 °C)'],
      ['Ters gerilim', '≤ %10 · anma gerilimi, en çok 1 V (25 °C)'],
      ['Çalışma sıcaklığı', '−55 … +85 °C (125 °C’de gerilim düşürülerek)'],
      ['Açılış akımı', 'Düşük empedanslı hatta seri direnç ya da yavaş açılış önerilir'],
    ],
    elec: [
      ['Kapasite toleransı', '120 Hz', '−10', '—', '+10', '%'],
      ['Kaçak akım', 'anma gerilimi, 5 dk', '—', '—', '0,01 · C · V veya 0,5', 'µA'],
      ['Kayıp faktörü tan δ', '120 Hz', '—', '—', '0,06 – 0,08', '—'],
      ['ESR (10 µF 16 V, MnO₂)', '100 kHz', '—', '≈ 1 – 3', '—', 'Ω'],
      ['Sıcaklıkla kapasite değişimi', '−55 … 85 °C', '−10', '—', '+10', '%'],
    ],
    package: [
      ['Damla (dipped) radyal', 'Ø4 – 6 mm, bacak aralığı 2,54 mm'],
      ['SMD kılıf A / B / C / D', '3216 / 3528 / 6032 / 7343 (mm ×10)'],
      ['Kutup işareti', 'Gövdedeki “+” ya da çizgi = artı'],
    ],
    formulas: [
      { name: 'Gerilim seçimi (MnO₂)', expr: 'Vanma ≥ 2 · Vhat', note: 'Polimer tantalda Vanma ≥ 1,25 · Vhat.' },
      { name: 'Kaçak akım sınırı', expr: 'Ikaçak ≤ 0,01 · C[µF] · V[V] µA', note: 'Ya da 0,5 µA; hangisi büyükse.' },
      { name: 'Reaktans ve ESR', expr: 'Z ≈ √(ESR² + Xc²)', note: 'Yüksek frekansta empedans ESR’ye iner.' },
    ],
    example: {
      title: '5 V hattı için tantal seçimi',
      given: ['Hat: 5 V regülatör çıkışı (düşük empedans)', 'Gereken kapasite: 10 µF'],
      steps: [
        'Gerilim payı (MnO₂): 2 · 5 = 10 V → 10 V’luk tantal en düşük seçim; 16 V daha güvenli.',
        '10 µF 16 V’un en yüksek kaçak akımı: 0,01 · 10 · 16 = 1,6 µA.',
        'Ters takılırsa 5 V ters gerilim, izin verilen 1 V’un çok üstünde: kondansatör kısa devre olup yanabilir.',
      ],
      result: '10 µF 16 V tantal (kaçak ≤ 1,6 µA)',
    },
    test: [
      'Kapasite kademesinde ölç: ±%10 içinde olmalı.',
      'Ohmmetreyle (kırmızı prob +) ölç: birkaç saniyede MΩ seviyesine yükselmeli. Birkaç Ω ya da 0 okunuyorsa kısa devre olmuştur — tantalın en yaygın arızası.',
      'Gövdede yanık, çatlak ya da kararma varsa devrede başka bir arıza (aşırı gerilim, ters bağlantı) da aranmalı.',
    ],
    trouble: [
      ['Tantal açılışta “pat” edip duman çıkardı', 'Aşırı gerilim, ters bağlantı ya da yüksek açılış akımı. Gerilimi en az iki kat dayanımlı seç, yönü kontrol et.'],
      ['Besleme kısa devre gösteriyor', 'Kısa devre olmuş tantal; diğer kondansatörlerden tek tek ayırarak bul.'],
      ['Regülatör çıkışı salınıyor', 'Kondansatörün ESR’si regülatörün istediği aralığın dışında (ör. tantal yerine seramik). Regülatör datasheet’indeki öneriye uy.'],
    ],
    equiv: [
      ['Alüminyum elektrolitik', 'Ucuz, ters gerilim ve darbeye daha toleranslı; daha büyük ve kurur.'],
      ['Polimer tantal', 'Düşük ESR, daha güvenli arıza biçimi; pahalı.'],
      ['Seramik MLCC (X5R/X7R)', 'Çok düşük ESR, kutupsuz; DC öngerilimle kapasite düşer.'],
      ['Niyobyum oksit (OxiCap)', 'Tantala benzer, yanma riski düşük.'],
    ],
    sim: 'Tantal, elektrolitikle aynı kutuplu modeli kullanır: ideal kapasite (1 – 47 µF). Uç gerilimi −1 V’un altında ters kutuplama uyarısı verilir; −1,5 V’un altına inerse ya da anma geriliminin 1,2 katını aşarsa parça patlar ve açık devre olur. Gerçek tantalın kısa devre olarak bozulması, açılış akımı hassasiyeti, ESR ve kaçak akım modellenmez; tolerans açıksa kapasite ±%10 içinde saptırılır.',
  },
  resnet: {
    overview: [
      'Direnç dizisi (SIP direnç ağı), tek bir seramik alt taş üzerinde kalın film tekniğiyle basılmış birden fazla direnci tek sıra bacaklı (SIP) bir pakette toplar. Simülatördeki SIP-9 ortak uçlu (bussed) tiptir: 8 direncin birer ucu ayrı bacaklara, diğer uçları gövdedeki noktayla işaretli pin 1’e (COM) bağlıdır. Gövde kodu 4609X-101-103 gibidir; son üç hane değeri verir (103 = 10 kΩ).',
      'En yaygın kullanım pull-up/pull-down dizisidir: COM 5 V’a bağlanır, 8 bacak 8 butona ya da veri hattına gider; tek parça 8 ayrı direncin yerini tutar ve breadboard’da az yer kaplar. COM GND’ye bağlanırsa 8 LED’in katot dirençleri olarak kullanılabilir; ancak LED’ler ortak katot direnci paylaşmadığı için her LED kendi direncine sahip olur.',
      'Diğer yapılar da vardır: izole (her direnç kendi bacak çiftinde, SIP-8’de 4 direnç), gerilim bölücü (R-2R) ve DIP-16 paketler. Takarken pin 1 noktası mutlaka doğru uca gelmelidir; ters takılan ortak uçlu dizi devrede yanlış bağlantılar oluşturur.',
    ],
    absmax: [
      ['Direnç başına güç', '0,125 W (70 °C)'],
      ['Paket toplam güç (SIP-9)', '≈ 1 W (70 °C)'],
      ['En yüksek çalışma gerilimi', '≈ 100 V'],
      ['Çalışma sıcaklığı', '−55 … +125 °C'],
    ],
    elec: [
      ['Direnç toleransı', '25 °C', '−2', '—', '+2', '%'],
      ['Sıcaklık katsayısı', '−55 … 125 °C', '−100', '—', '+100', 'ppm/°C'],
      ['Direnç değer aralığı', '—', '10', '—', '1 000 000', 'Ω'],
      ['Elemanlar arası eşleşme', '—', '—', '≈ ±1', '—', '%'],
    ],
    package: [
      ['SIP-9', '9 bacak, 2,54 mm aralık, ≈ 22,6 × 2,5 × 5 mm'],
      ['Pin 1', 'Gövdedeki nokta: ortak uç'],
    ],
    formulas: [
      { name: 'LED dizisinde direnç akımı', expr: 'I = (Vpin − Vf) / R', note: 'Her LED kendi direncinden beslenir.' },
      { name: 'Toplam paket gücü', expr: 'Ptop = Σ Ii² · R', note: 'Direnç başına ve toplam sınırı ayrı ayrı denetle.' },
      { name: 'COM akımı', expr: 'ICOM = Σ Ii', note: 'Ortak bacaktan bütün akımların toplamı geçer.' },
      { name: 'Pull-up akımı (buton basılı)', expr: 'I = VCC / R', note: '10 kΩ ve 5 V → 0,5 mA.' },
    ],
    example: {
      title: '8 LED’lik bar için 330 Ω dizi',
      given: ['Dizi: 8 × 330 Ω, COM → GND', 'Arduino pinleri 5 V, LED Vf ≈ 2,0 V', 'Tüm LED’ler yanıyor'],
      steps: [
        'Her LED akımı: I = (5 − 2) / 330 ≈ 9,1 mA.',
        'Direnç başına güç: 0,0091² · 330 ≈ 27 mW (0,125 W sınırının altında).',
        'Toplam: 8 · 27 ≈ 218 mW; COM bacağı 8 · 9,1 ≈ 73 mA taşır.',
      ],
      result: 'LED başına ≈ 9,1 mA, paket ≈ 0,22 W (sınır ≈ 1 W)',
    },
    code: {
      lang: 'cpp',
      title: 'Direnç dizisiyle 8 buton okumak (COM → 5 V, pull-up)',
      src: `// Dizi COM -> 5V, R1..R8 -> D2..D9; butonlar D2..D9 ile GND arasinda
const int ILK = 2;

void setup() {
  Serial.begin(9600);
  for (int i = 0; i < 8; i++) pinMode(ILK + i, INPUT); // harici pull-up var
}

void loop() {
  for (int i = 0; i < 8; i++) {
    int basili = digitalRead(ILK + i) == LOW;  // basinca LOW olur
    Serial.print(basili);
  }
  Serial.println();
  delay(200);
}`,
    },
    test: [
      'Ohmmetreyle COM (pin 1) ile her bacak arasını ölç: hepsi etiket değerinde (±%2) olmalı.',
      'İki diğer bacak arası (ör. pin 2 – pin 3) iki direncin toplamı (2 × R) okunmalı; bu, ortak uçlu tip olduğunu doğrular.',
      'Değerlerden biri sonsuzsa o direnç kopmuştur; dizi bütün olarak değiştirilir.',
    ],
    trouble: [
      ['Butonlar okunmuyor, bütün girişler LOW', 'Dizi ters takılmış: COM yerine bir direnç bacağı 5 V’a bağlı. Noktalı ucu besleme tarafına getir.'],
      ['LED parlaklıkları farklı', 'LED’ler farklı renk/Vf’de; dizi değerleri eşittir. Renk başına farklı direnç gerekiyorsa ayrı dirençler kullan.'],
      ['Dizi ısınıyor', 'Toplam güç paket sınırını aşıyor ya da COM yanlış hatta. Akımları hesapla, daha büyük değer kullan.'],
    ],
    equiv: [
      ['8 ayrı direnç', 'Her değeri ayrı seçmek mümkün; daha çok yer kaplar.'],
      ['İzole dizi (SIP-8, 4 direnç)', 'Ortak uç yok; her direnç bağımsız.'],
      ['Mikrodenetleyicinin dahili pull-up’ı (INPUT_PULLUP)', '≈ 20 – 50 kΩ; harici dirence gerek bırakmaz.'],
      ['DIP-16 direnç dizisi', '8 izole direnç, entegre soketine uyar.'],
    ],
    sim: 'Dizi, COM ucu ile her bacak arasında 8 ideal dirençtir (220 Ω – 100 kΩ seçilebilir). Raporlanan güç 8 direncin toplamıdır; 1 W’ı aşarsa uyarı verilir ama parça yanmaz ve direnç başına 0,125 W ayrıca denetlenmez. Tolerans, sıcaklık katsayısı ve elemanlar arası farklar modellenmez.',
  },
  ferrite: {
    overview: [
      'Ferrit boncuk, bir telin ya da kablonun geçtiği küçük bir ferrit (demir oksit seramiği) silindirdir. Alçak frekansta ve DC’de neredeyse hiç etkisi yoktur: direnci birkaç on mΩ’dur. Frekans arttıkça ferritin manyetik kayıpları artar ve boncuk, belirli bir bantta (çoğunlukla 10 MHz – 1 GHz) yüzlerce Ω’luk dirençli bir empedans gibi davranır. Gürültü enerjisini yansıtmak yerine ısıya çevirdiği için bobinden farklıdır.',
      'Boncuklar “100 MHz’te empedans” ile tanımlanır (ör. 600 Ω @ 100 MHz). Empedans eğrisinin altında endüktif (yansıtan), tepesi civarında rezistif (soğuran) bölge bulunur. Yüksek DC akım ferriti doyuma sokar ve empedansı belirgin düşürür; datasheet’lerdeki empedans değerleri sıfır DC akımda verilir.',
      'Tipik kullanımlar: mikrodenetleyicinin analog beslemesini (AVCC) dijital gürültüden ayırmak, USB ve ses kablolarında radyo frekansı parazitini bastırmak, anahtarlamalı güç kaynağı çıkışına ikinci kademe filtre eklemek. Kablolardaki klipsli ferrit halkalar da aynı ilkeyle ortak mod gürültüsünü bastırır.',
    ],
    absmax: [
      ['Anma akımı (eksenel boncuk)', '3 A'],
      ['Çalışma sıcaklığı', '−55 … +125 °C'],
    ],
    elec: [
      ['Empedans', '100 MHz, 0 A DC', '—', '≈ 600', '—', 'Ω'],
      ['DC direnç', '25 °C', '—', '0,05', '—', 'Ω'],
      ['Empedans tepe frekansı', '—', '—', '≈ 100 – 300', '—', 'MHz'],
      ['Simülatörde endüktans', '—', '—', '1', '—', 'µH'],
    ],
    package: [
      ['Eksenel boncuk', '≈ Ø3,5 × 6 mm, direnç gibi bacaklı'],
      ['SMD (0603 / 0805)', 'Kart üzerindeki besleme hatları için'],
      ['Klipsli halka', 'Kablo üzerine takılır, Ø5 – 13 mm kablo'],
    ],
    formulas: [
      { name: 'Endüktif reaktans (basit model)', expr: 'XL = 2π · f · L', note: '1 µH: 1 MHz’te ≈ 6,3 Ω, 100 MHz’te ≈ 628 Ω.' },
      { name: 'DC gerilim düşümü', expr: 'ΔV = I · RDC', note: '1 A’de 0,05 Ω → 50 mV.' },
      { name: 'LC rezonansı', expr: 'f0 = 1 / (2π · √(L · C))', note: 'Boncuk + kondansatör filtresi bu frekansta tepe yapabilir.' },
    ],
    example: {
      title: 'Ferrit + 10 µF ile analog besleme filtresi',
      given: ['Boncuk: ≈ 1 µH, 0,05 Ω (≈ 600 Ω @ 100 MHz)', 'Ardından GND’ye 10 µF', 'Akım 1 A'],
      steps: [
        'DC düşüm: 1 · 0,05 = 50 mV; besleme neredeyse etkilenmez.',
        '100 MHz’te boncuğun empedansı ≈ 628 Ω (basit L modelinde), 10 µF’ınki miliohm seviyesinde: gürültü büyük oranda bastırılır.',
        'LC rezonansı: f0 = 1 / (2π · √(1·10⁻⁶ · 10·10⁻⁶)) ≈ 50 kHz. Bu frekansta filtre tepe yapabilir; gerçek boncuğun kayıpları bunu sönümler.',
      ],
      result: 'DC’de 50 mV kayıp; 100 MHz’te yüzlerce Ω empedans',
    },
    test: [
      'Ohmmetreyle uçlar arasını ölç: 0,1 Ω’un altında (pratikte kısa devre gibi) okunmalı.',
      'Etkisini görmek için spektrum analizörü ya da yakın alan probu gerekir; multimetreyle empedans ölçülemez.',
      'Kırık ya da çatlak ferrit gövde etkisini kaybeder; görsel kontrol yap.',
    ],
    trouble: [
      ['Filtre eklendikten sonra gürültü arttı', 'Boncuk ile kondansatör düşük frekansta rezonansa girdi. Kondansatöre seri küçük direnç ekle ya da daha kayıplı boncuk seç.'],
      ['Yüksek akımda filtre etkisiz', 'Boncuk DC akımla doyuma girmiş. Daha yüksek anma akımlı boncuk kullan.'],
      ['Boncuk ısınıyor', 'Akım anma değerini aşıyor ya da çok yüksek gürültü enerjisi soğuruluyor.'],
    ],
    equiv: [
      ['Bobin (µH)', 'Kayıpsız enerji depolar; düşük frekans filtreleri ve güç dönüştürücüleri.'],
      ['RC filtre (ör. 10 Ω + 10 µF)', 'Düşük akımlı analog beslemeler için basit, rezonanssız.'],
      ['Ortak mod bobini', 'İki iletkenli hatlarda ortak mod gürültüsü.'],
      ['Klipsli ferrit halka', 'Mevcut kabloya sonradan takılır.'],
    ],
    sim: 'Ferrit boncuk, bobin modelinin bir kopyasıdır: 1 µH ideal endüktans ile seri 0,05 Ω direnç. Gerçek boncuğun yüksek frekanstaki dirençli (kayıplı) davranışı, frekansa bağlı empedans eğrisi ve DC doyması modellenmez; bu yüzden kondansatörlerle sönümsüz rezonans yapabilir. Akım sınırı denetlenmez.',
  },
  transformer: {
    overview: [
      'Transformatör (trafo), ortak bir manyetik çekirdeğe sarılmış iki (ya da daha fazla) sargıdan oluşur. Primere uygulanan AC gerilim çekirdekte değişken bir manyetik akı oluşturur; bu akı sekonderde sarım sayılarıyla orantılı bir gerilim indükler: Vs / Vp = Ns / Np. Güç (kayıplar hariç) korunduğu için gerilim düşerken akım aynı oranda artar. Trafo yalnızca değişen akıyla çalışır: DC’yi geçirmez.',
      'Şebeke trafoları ince silisyumlu çelik saçların (EI ya da toroid) üst üste dizilmesiyle yapılır; saçların yalıtılması girdap akımı kayıplarını azaltır. Primer ile sekonder arasında elektriksel bağlantı yoktur (galvanik yalıtım): bu sayede şebekeden beslenen bir cihazın düşük gerilim tarafına güvenle dokunulabilir. Trafolar güç değeriyle (VA) anılır; küçük trafolarda boşta çıkış gerilimi, etiketin %10 – 25 üstündedir (regülasyon).',
      'Simülatördeki sarım oranları 230 V → 6 V, 230 V → 12 V, 10:1, 2:1, 1:1 (yalıtım) ve 1:2 (yükseltici) olarak seçilebilir. Eğitim deneylerinde gerçek şebeke trafosu kullanılırken primer tarafı mutlaka sigortalı ve kapalı kutuda olmalı, ölçüm yalnız sekonder tarafta yapılmalıdır.',
    ],
    absmax: [
      ['Primer gerilimi (230 V trafo)', '230 V AC ±%10, 50/60 Hz'],
      ['Sekonder akımı', 'VA değeri / sekonder gerilimi (ör. 12 V 10 VA → 0,83 A)'],
      ['Yalıtım deneme gerilimi (EN 61558, güvenlik trafosu)', '≈ 4 kV AC, 1 dk'],
      ['Ortam sıcaklığı', '≈ 40 °C (ta 40); sargı sınıfı ≈ 105 – 130 °C'],
    ],
    elec: [
      ['Sekonder gerilimi (230 V → 12 V)', 'anma yükünde', '—', '12', '—', 'V RMS'],
      ['Boşta sekonder gerilimi (10 VA)', 'yüksüz', '—', '≈ 14 – 15', '—', 'V RMS'],
      ['Verim (küçük EI trafo)', 'anma yükü', '70', '—', '85', '%'],
      ['Simülatörde primer sargı direnci', '—', '—', '0,5', '—', 'Ω'],
      ['Simülatörde sekonder sargı direnci', '—', '—', '0,2', '—', 'Ω'],
      ['Simülatörde mıknatıslanma endüktansı', 'primer', '—', '2', '—', 'H'],
    ],
    package: [
      ['EI trafo 10 VA', '≈ 48 × 40 × 40 mm, ≈ 300 g, PCB ya da lehim uçlu'],
      ['Toroid 30 VA', 'Ø70 × 30 mm, ortadan cıvatayla montaj'],
    ],
    formulas: [
      { name: 'Gerilim oranı', expr: 'Vs / Vp = Ns / Np', note: 'İdeal trafo.' },
      { name: 'Akım oranı', expr: 'Ip / Is = Ns / Np', note: 'Güç korunur: Vp · Ip ≈ Vs · Is.' },
      { name: 'Görünen güç', expr: 'S = Vs · Is (VA)', note: 'Doğrultucu ve kondansatör yükünde trafo VA’sı DC gücün ≈ 1,6 – 1,8 katı seçilir.' },
      { name: 'Empedans dönüşümü', expr: 'Zp = Zs · (Np / Ns)²', note: 'Ses çıkış trafolarında kullanılır.' },
      { name: 'Mıknatıslanma akımı', expr: 'Im = Vp / (2π · f · Lm)', note: 'Boşta primerden akan akım.' },
    ],
    example: {
      title: '230 V → 12 V trafo ile 1 A yük',
      given: ['Oran Ns/Np = 0,0522, primer 230 V 50 Hz', 'Sekonder yükü 1 A'],
      steps: [
        'Sekonder gerilimi: 230 · 0,0522 ≈ 12,0 V RMS.',
        'Yükten yansıyan primer akımı: 1 · 0,0522 ≈ 52 mA.',
        'Simülatördeki 2 H mıknatıslanma endüktansı ayrıca boşta Im = 230 / (2π · 50 · 2) ≈ 0,37 A çeker (gerçek 10 VA trafoda bu birkaç on mA’dir).',
        'Köprü doğrultma ve filtreden sonra: 12 · 1,414 − 1,4 ≈ 15,6 V DC tepe.',
      ],
      result: 'Vs ≈ 12 V, yüke bağlı primer akımı ≈ 52 mA; doğrultulmuş ≈ 15,6 V',
    },
    test: [
      'Trafo şebekeden ayrıyken ohmmetreyle sargı dirençlerini ölç: küçük trafoda primer yüzlerce Ω, sekonder birkaç Ω olmalı. Sonsuz okunursa sargı (genellikle primer ya da içindeki ısıl sigorta) kopmuştur.',
      'Primer ile sekonder arası ve sargılar ile çekirdek arası sonsuz (OL) olmalı; yalıtım hatası tehlikelidir.',
      'Sigortalı bir düzenekle primeri besle, sekonderi V~ ile boşta ve yükte ölç; boşta değer etiketin biraz üstünde çıkmalı.',
    ],
    trouble: [
      ['Sekonderde gerilim yok', 'Primer sargısı ya da içindeki ısıl sigorta açık. Primer direncini ölç.'],
      ['Trafo çok ısınıyor ve uğulduyor', 'Aşırı yük, sekonderde kısmi kısa devre ya da 60 Hz trafo 50 Hz’de çalıştırılıyor (çekirdek doyumu).'],
      ['Doğrultulmuş gerilim beklenenden yüksek', 'Trafo boşta ya da hafif yükte etiketinden yüksek verir; regülatör kullan.'],
      ['DC uygulanınca primer çok akım çekiyor', 'Trafo DC’de çalışmaz; primer yalnızca sargı direncine iner ve yanabilir.'],
    ],
    equiv: [
      ['Anahtarlamalı adaptör', 'Hafif, verimli, düzenli DC çıkış; yüksek frekanslı küçük trafo içerir.'],
      ['Toroid trafo', 'Daha az kaçak alan ve uğultu, daha yüksek verim.'],
      ['Yalıtım trafosu (1:1)', 'Şebekeyi topraktan ayırır; osiloskopla güvenli ölçüm için.'],
      ['Ototrafo (varyak)', 'Ayarlı AC gerilim; yalıtım sağlamaz.'],
    ],
    sim: 'Trafo ideal bir gerilim/akım dönüştürücüsü olarak çözülür: Vs = k·Vp, Ip = k·Is (k = Ns/Np). Primerde 0,5 Ω, sekonderde 0,2 Ω seri direnç, primere paralel 2 H mıknatıslanma endüktansı ve sargılar arasında 100 MΩ yalıtım direnci vardır; bu sayede DC verilince primer akımı zamanla yalnızca sargı direnciyle sınırlanır. Çekirdek doyumu, demir kayıpları, kaçak endüktans, VA/ısınma sınırı ve boştaki yüksek gerilim (regülasyon) modellenmez.',
  },
  note: {
    overview: [
      'Not kartı, devre üzerine açıklama yazmak için kullanılan elektriksel olmayan bir parçadır. Bir deneyin amacını, beklenen ölçüm değerlerini, bir parçanın neden seçildiğini ya da öğrenciye yönelik bir görevi devrenin hemen yanına yazmayı sağlar. Kayıtlı projelerle birlikte saklanır ve paylaşıldığında okuyan herkes aynı açıklamayı görür.',
      'Kartın görünümü ayarlanabilir: kâğıt rengi (sarı, pembe, mavi gibi yapışkan not renkleri), yazı rengi (otomatik ya da elle), yazı boyutu (otomatik sığdır, küçük, orta, büyük), kart boyu (küçük, orta, büyük, geniş), hizalama ve kalın yazı. Metin içinde Enter ile yeni satır açılır; “otomatik sığdır” seçiliyken uzun metin kartın içine sığacak biçimde küçültülür.',
      'İyi bir not kısa ve somut olur: “R1 = 220 Ω: LED akımı ≈ 14 mA” gibi bir değer ve gerekçe, uzun bir paragraftan daha yararlıdır. Birden fazla not kullanılarak devrenin bölümleri (besleme, sensör, çıkış) etiketlenebilir.',
    ],
    test: [
      'Notu seç ve metin alanına yazı yaz; kartın üzerinde hemen görünmeli.',
      'Kart boyunu ve yazı boyutunu değiştir; “otomatik sığdır” seçiliyken uzun metnin kartın dışına taşmadığını kontrol et.',
    ],
    trouble: [
      ['Yazı okunmuyor ya da çok küçük', 'Kart boyunu büyüt (geniş/büyük) ya da metni kısalt; otomatik sığdırma uzun metni küçültür.'],
      ['Yazı rengi kâğıtla karışıyor', 'Yazı rengini “otomatik” yap ya da koyu bir mürekkep seç.'],
      ['Not kablo bağlamayı engelliyor', 'Notu boş bir alana taşı; notun bağlantı ucu yoktur, devreyi etkilemez.'],
    ],
    equiv: [
      ['Parça etiketi', 'Her parçanın kendi adı (R1, C2…) şemada ve sahnede görünür.'],
      ['Ders/proje açıklaması', 'Uzun açıklamalar için projenin açıklama alanı daha uygundur.'],
    ],
    sim: 'Not kartının hiçbir bağlantı ucu yoktur ve devre çözümüne katılmaz; yalnızca sahnede ve kayıtlı projede metin olarak saklanır. Görünüm ayarları (renk, boyut, hizalama, kalınlık) elektriksel sonuçları etkilemez.',
  },
  term2: {
    overview: [
      'Vidalı klemens (terminal block), bir kabloyu lehim kullanmadan karta bağlamak için kullanılan konnektördür. Plastik gövdenin içinde her kutup için bir metal kafes (asansör kelepçe) ve bir vida bulunur; vida sıkıldıkça kafes yukarı çekilir ve kabloyu bakır yuvaya bastırır. Alttaki bacaklar karta lehimlenir. 2’li klemens en çok güç girişi (+ / −) ve DC motor kabloları için kullanılır.',
      'Simülatördeki klemens 5,08 mm (0,2 inç) bacak aralıklıdır; bu aralık breadboard’un 2,54 mm ızgarasının iki katı olduğundan perfboard ve stripboard’a doğrudan oturur. Aynı aralıklı klemensler yan yana kenetlenerek istenen kutup sayısı elde edilebilir. Yeşil, mavi ve siyah renkler yalnızca görünüştür; renk ile anma değeri arasında bir standart yoktur.',
      'Klemensin akım değeri kontak ve kafes için verilir; gerçek sınırı çoğu zaman kartın bakır izi ve kablonun kesitidir. Çok telli kablo uçları kalaylanmamalı, yüksükle (ferrule) sonlandırılmalıdır: kalay zamanla akar (soğuk akış), vida gevşer ve bağlantı ısınır.',
    ],
    absmax: [
      ['Anma akımı (KF301 / DG301 sınıfı)', '16 A'],
      ['Anma gerilimi', '300 V'],
      ['Kablo kesiti', '26 – 12 AWG (≈ 0,13 – 3,3 mm²)'],
      ['Vida sıkma momenti', '≈ 0,4 – 0,5 N·m'],
      ['Çalışma sıcaklığı', '≈ −40 … +105 °C'],
    ],
    elec: [
      ['Kontak direnci', 'yeni, doğru sıkılmış', '—', '≈ 5', '—', 'mΩ'],
      ['Yalıtım direnci', '500 V DC', '1000', '—', '—', 'MΩ'],
      ['Bacak aralığı', '—', '—', '5,08', '—', 'mm'],
      ['Soyma boyu', '—', '5', '6', '7', 'mm'],
    ],
    package: [
      ['Gövde (2’li)', '≈ 10,2 × 7,5 × 10 mm'],
      ['Bacak', '2 adet, Ø1 mm, 3,5 mm boy'],
      ['Kablo girişi', 'Yandan; vida üstten'],
    ],
    formulas: [
      { name: 'Bağlantıdaki gerilim düşümü', expr: 'ΔV = I · (Rkontak1 + Rkontak2 + Rkablo)', note: 'Gidiş ve dönüş klemensleri birlikte hesaplanır.' },
      { name: 'Kontakta ısı', expr: 'P = I² · Rkontak', note: 'Gevşek vida direnci on kat artırabilir.' },
      { name: 'Kablo direnci', expr: 'R = ρ · L / A', note: '22 AWG ≈ 53 mΩ/m, 18 AWG ≈ 21 mΩ/m.' },
    ],
    example: {
      title: '5 A motor kablosunda klemens kayıpları',
      given: ['Motor akımı 5 A, besleme 12 V', 'Gidiş ve dönüşte birer kontak, her biri ≈ 5 mΩ'],
      steps: [
        'Kontaklarda toplam düşüm: 5 · 2 · 0,005 = 0,05 V.',
        'Kontaklarda toplam ısı: 5² · 0,005 · 2 = 0,25 W.',
        'Vida gevşer ve kontak direnci 50 mΩ’a çıkarsa her kontakta 5² · 0,05 = 1,25 W: plastik ısınıp yumuşar.',
      ],
      result: 'Doğru sıkılmışsa ≈ 50 mV ve 0,25 W; gevşekse kontak başına ≈ 1,25 W',
    },
    test: [
      'Kabloyu sıktıktan sonra hafifçe çek: yerinden çıkmamalı.',
      'Ohmmetreyle kablo ucu ile klemensin lehim bacağı arasını ölç: ≈ 0 Ω (ölçü kablosu direnci kadar) olmalı.',
      'Yük altında klemensin iki yanındaki gerilim farkını ölç: birkaç on mV’u aşıyorsa kontak kötüdür.',
    ],
    trouble: [
      ['Klemens ısınıyor ya da plastik eridi', 'Vida gevşek, kablo kalaylı ya da akım kartın bakır izine fazla. Yüksük kullan, vidayı yeniden sık, izi kalınlaştır.'],
      ['Kablo vidanın altından kaydı', 'Kablo kafesin altına değil kafesle gövde arasına girmiş. Vidayı tamamen aç, kabloyu kafesin içine yerleştir.'],
      ['Bağlantı titreşimde kopuyor', 'Soyma boyu kısa ya da çok telli uçta teller dağılmış. Uygun soy, yüksük tak.'],
    ],
    equiv: [
      ['Yaylı (itmeli) klemens', 'Vidasız, hızlı bağlantı; titreşime dayanıklı.'],
      ['Takılır klemens (pluggable)', 'Fişli üst gövde; kablo sökmeden kart değiştirilebilir.'],
      ['JST / Molex konnektör', 'Kalıcı, polariteli; sıkma pensesi gerekir.'],
      ['Doğrudan lehim', 'En düşük direnç; sökme zor.'],
    ],
    sim: 'Klemensin her kutbu tek bir bağlantı noktasıdır: kablo ucu ile kart bacağı aynı düğümdür, kontak direnci ya da akım sınırı yoktur. Klemens yalnızca kabloları ve parça bacaklarını bir araya getirir; kutuplar birbirine bağlı değildir. Gevşek vida, ısınma ve kablo kesiti modellenmez.',
  },
  term3: {
    overview: [
      '3’lü vidalı klemens, yan yana üç bağımsız kutbu olan konnektördür. Her vida yalnızca kendi altındaki bacağa bağlıdır; kutuplar birbirine bağlı değildir. En yaygın kullanımları üç telli sensör kabloları (VCC, GND, SİNYAL), röle kontaklarının (COM, NO, NC) dışarı alınması ve servo ya da adım motoru gibi çok kablolu bağlantılardır.',
      'Gövde 2’li klemensle aynı 5,08 mm aralıklı ailedendir; iki ya da daha fazla gövde yan yana kenetlenerek 5, 6, 8 kutuplu sıralar oluşturulabilir. Kart tasarlarken bacak sırası ve kablonun hangi yöne çıkacağı (kart kenarına doğru) önceden düşünülmelidir.',
      'Şebeke gerilimi taşıyan röle kontaklarında klemens kullanılıyorsa kartta yüksek gerilim ve düşük gerilim bölümleri arasında yeterli yalıtım mesafesi (≥ 6 – 8 mm) bırakılmalı, klemens kapalı bir kutuya yerleştirilmelidir.',
    ],
    absmax: [
      ['Anma akımı (kutup başına)', '16 A'],
      ['Anma gerilimi', '300 V'],
      ['Kablo kesiti', '26 – 12 AWG'],
      ['Vida sıkma momenti', '≈ 0,4 – 0,5 N·m'],
    ],
    elec: [
      ['Kontak direnci', 'yeni, doğru sıkılmış', '—', '≈ 5', '—', 'mΩ'],
      ['Kutuplar arası yalıtım direnci', '500 V DC', '1000', '—', '—', 'MΩ'],
      ['Bacak aralığı', '—', '—', '5,08', '—', 'mm'],
    ],
    package: [
      ['Gövde (3’lü)', '≈ 15,2 × 7,5 × 10 mm'],
      ['Bacak', '3 adet, 5,08 mm aralık'],
    ],
    formulas: [
      { name: 'Kontakta ısı', expr: 'P = I² · Rkontak', note: 'Her kutup ayrı hesaplanır.' },
      { name: 'Sensör hattı düşümü', expr: 'ΔV = I · (2 · Rkablo + 2 · Rkontak)', note: 'VCC ve GND kabloları birlikte.' },
    ],
    example: {
      title: 'Röle kontağını 3’lü klemensle dışarı almak',
      given: ['Röle COM / NO / NC → klemens 1 / 2 / 3', 'Yük: 12 V 2 A lamba, NO üzerinden'],
      steps: [
        'Akım yalnız COM ve NO kutuplarından geçer: her kontakta 2² · 0,005 = 20 mW.',
        'Gerilim düşümü: 2 · 2 · 0,005 = 0,02 V; ihmal edilebilir.',
        '16 A anma değeri yeterli; asıl sınır rölenin kontak değeri ve kartın bakır izidir.',
      ],
      result: 'Kontak başına ≈ 20 mW, toplam düşüm ≈ 20 mV',
    },
    test: [
      'Her kutbu ayrı ayrı: kablo ucu ile ilgili bacak arasında ≈ 0 Ω olmalı.',
      'Komşu kutuplar arasında sonsuz (OL) okunmalı; kılçık teller kutuplar arasında köprü yapmamalı.',
    ],
    trouble: [
      ['Sensör değerleri bazen kayboluyor', 'İnce sinyal kablosu vida altında tam sıkışmamış. Ucu ikiye katla ya da yüksük kullan.'],
      ['Komşu kutuplar kısa devre', 'Çok telli kablonun dağılan telleri yandaki kutba değiyor. Yeniden soy, yüksük tak.'],
      ['Kablolar karışıyor', 'Kutup sırasını kart üzerine (V, G, S gibi) yaz; renk kodu kullan.'],
    ],
    equiv: [
      ['2’li + 1’li klemens', 'Kenetlenerek aynı işi görür.'],
      ['3 pinli JST-XH / Dupont', 'Sensör kabloları için daha küçük ve fişli.'],
      ['Yaylı klemens', 'Vidasız, hızlı.'],
    ],
    sim: 'Her kutup bağımsız tek bir bağlantı noktasıdır; kablo ve bacak aynı düğümde birleşir. Kontak direnci, akım sınırı ve kutuplar arası yalıtım modellenmez.',
  },
  breadboard: {
    overview: [
      'Breadboard (lehimsiz devre tahtası), parçaları lehim yapmadan, delikler içindeki yaylı metal kontaklara takarak devre kurmayı sağlar. Ortadaki her sütunda üstteki beş delik (a – e) ve alttaki beş delik (f – j) kendi içinde birbirine bağlıdır; iki grup arasındaki orta kanal, DIP entegrelerin iki sıra bacağını ayırmak içindir. Kenarlardaki uzun + ve − rayları besleme dağıtımı içindir.',
      'Delik aralığı 2,54 mm’dir (0,1 inç): DIP entegreler, pin başlıkları ve çoğu modül doğrudan oturur. Yarım boy breadboard 30, tam boy 63 sütunludur. Bazı tam boy breadboard’larda besleme rayları ortadan ikiye ayrılmıştır; rayın sürekli olduğunu ölçmeden varsaymamak gerekir. Kontaklar 0,3 – 0,8 mm çapındaki bacak ve tek damarlı (22 – 24 AWG) kabloları tutar.',
      'Breadboard hızlı deneme için idealdir ama kalıcı değildir: kontak direnci birkaç on mΩ’a çıkabilir, yanyana şeritler arasında birkaç pF kaçak kapasite vardır ve yaylar zamanla gevşer. Bu yüzden yüksek akım (≈ 1 A üstü), yüksek frekans (birkaç MHz üstü) ve titreşimli ortamlar için uygun değildir; çalışan devre sonra perfboard ya da PCB’ye aktarılır.',
    ],
    test: [
      'Multimetreyi süreklilik kademesine al; aynı sütundaki iki delik (ör. a5 ve e5) arasında bip duyulmalı, a5 ile f5 arasında duyulmamalı.',
      'Besleme rayının iki ucunu ölç: sürekli değilse ortasından bir köprü kablosuyla birleştir.',
      'Şüpheli bir kontak için yük altında (ör. 100 mA) iki delik arasındaki gerilim farkını ölç; birkaç mV’tan fazlaysa o bölgeyi kullanma.',
    ],
    trouble: [
      ['İki uçlu parça çalışmıyor', 'İki bacağı aynı sütuna takılmış: parça kısa devre. Bacakları farklı sütunlara tak.'],
      ['Devre dokununca çalışıp duruyor', 'Bacak kontağa tam oturmamış ya da yay gevşemiş. Parçayı başka sütuna taşı; kalın bacakları zorla sokma.'],
      ['Tam boy breadboard’un yarısında besleme yok', 'Ray ortadan ayrık. Rayın iki yarısını kısa kabloyla birleştir.'],
      ['Entegre çalışmıyor', 'Entegre orta kanalın üzerine değil, tek tarafa takılmış: karşılıklı bacaklar kısa devre. Orta kanalı ortalayacak biçimde tak.'],
      ['Yüksek frekanslı devre (osilatör) kararsız', 'Şeritlerin kaçak kapasitesi ve uzun kablolar. Kabloları kısalt, besleme bacaklarına dekuplaj koy ya da perfboard’a geç.'],
    ],
    equiv: [
      ['Delikli pertinaks (perfboard)', 'Lehimli, kalıcı; bağlantılar kabloyla yapılır.'],
      ['Şeritli pertinaks (stripboard)', 'Breadboard düzenine benzer şeritler; lehimli ve kalıcı.'],
      ['Mini breadboard (170 delik)', 'Küçük modül denemeleri için.'],
      ['Baskı devre (PCB)', 'Seri üretim ve güvenilirlik.'],
    ],
    sim: 'Breadboard’un her deliği bir bağlantı noktasıdır; aynı sütundaki 5 delik (a – e, f – j) ve her besleme rayı boydan boya ideal olarak birbirine bağlanır (raylar ortadan ayrılmaz). Bacak bir deliğe oturunca o şeride bağlanır. Kontak direnci, kontak akım sınırı, şeritler arası kaçak kapasite ve gevşeyen yaylar modellenmez.',
  },
  perfboard: {
    overview: [
      'Delikli pertinaks (perfboard), 2,54 mm aralıklı deliklerin her birinin çevresinde ayrı bir bakır ped bulunan, ön delinmiş devre kartıdır. Pedler birbirine bağlı değildir: parçalar yerleştirilip bacakları pede lehimlenir, bağlantılar ise kartın arkasında kesilmiş bacaklar, ince kablolar ya da komşu pedler arasında bilerek yapılmış lehim köprüleriyle kurulur. Breadboard’da çalışan bir devreyi kalıcı hale getirmenin en esnek yoludur.',
      'Ucuz kartlar FR2 (kâğıt-fenolik, kahverengi) malzemedendir; ısıya daha az dayanır ve uzun ısıtmada pedler kalkar. FR4 (cam-epoksi, yeşil) kartlar daha sağlamdır ve çift yüzlü, metalize delikli olarak da bulunur. Simülatördeki boyutlar 20 × 14 delik (≈ 5 × 3,5 cm) ve 30 × 20 delik (≈ 7,5 × 5 cm)’tir.',
      'İyi bir lehim eklemi parlak, içbükey (volkan biçimli) ve bacağı saran bir koni görünümündedir. Havya ucu pede ve bacağa birlikte 1 – 2 saniye dayanır, lehim teli eklem ile uç arasına verilir, önce tel sonra havya çekilir. Pedi 5 saniyeden uzun ısıtmak bakırı karttan ayırabilir.',
    ],
    test: [
      'Lehimlemeden sonra komşu pedler arasında süreklilik testi yap: istenmeyen köprü varsa bip duyulur.',
      'Her bağlantıyı şemaya göre uçtan uca ölç (parça bacağından parça bacağına).',
      'Eklemleri büyüteçle incele: mat, topak ya da bacağın etrafında halka biçimli boşluk soğuk eklem işaretidir.',
    ],
    trouble: [
      ['Bir parça bazen çalışıyor', 'Soğuk eklem: lehim pede ya da bacağa yapışmamış. Eklemi flux ile yeniden ısıt.'],
      ['İki ayrı hat birbirine kısa devre', 'Fazla lehim komşu pede taşmış (köprü). Lehim fitiliyle fazlayı al.'],
      ['Ped karttan kalktı', 'Uzun ya da çok sıcak ısıtma. Bacağı ince bir kabloyla gitmesi gereken noktaya bağla.'],
      ['Kart kirli ve yapışkan', 'Flux kalıntısı; izopropil alkol ve fırçayla temizle.'],
    ],
    equiv: [
      ['Şeritli pertinaks', 'Satır şeritleri hazır bağlı; daha az kablo, şerit kesme gerekir.'],
      ['Breadboard', 'Lehimsiz, deneme için; kalıcı değil.'],
      ['Baskı devre (PCB)', 'Bağlantılar bakır izlerle hazır; seri üretim.'],
    ],
    sim: 'Kartın her deliği ayrı bir bağlantı noktasıdır ve pedler birbirine bağlı değildir. Deliğe oturan bacak ya da kablo ucu, ancak o delikteki lehim eklemi iyi, az lehimli, fazla lehimli ya da köprülü ise pede bağlanır; lehimsiz, soğuk eklem ve kalkmış ped bağlantıyı açık bırakır. Lehim köprüsü iki komşu pedi birbirine bağlar. Eklem kalitesi Havya aracında ısı, lehim miktarı, flux ve süreye göre belirlenir; ped kalkması aşırı ısı dozundan oluşur. Eklem direnci ve ısıl stres sonrası çatlama modellenmez.',
  },
  stripboard: {
    overview: [
      'Şeritli pertinaks (stripboard, Veroboard), her satırdaki deliklerin bir bakır şeritle birbirine bağlı olduğu delikli karttır. Düzeni breadboard’a benzer: aynı şeritteki bacaklar otomatik olarak bağlanır, bu yüzden perfboard’a göre çok daha az kablo gerekir. Devrenin ayrılması gereken yerlerinde şerit, bir delikte matkap ucu ya da özel şerit kesiciyle kesilir.',
      'Tasarımın püf noktası şerit kesimidir: DIP entegre şeritlere dik yerleştirilirse, karşılıklı bacak çiftleri aynı şeride düşer; entegrenin altındaki şeritler kesilmezse bütün bacaklar karşısındakiyle kısa devre olur. Kesimi düzgün yapmak, delik çevresinde ince bir bakır kılçığı bile bırakmamak gerekir.',
      'Simülatörde şerit kesici araçla bir deliğe tıklanınca o noktada şerit ayrılır; kesilen delik iki yandaki şerit parçasından da kopar. Boyutlar 20 × 14 ve 30 × 20 deliktir. Önceden kağıt üzerinde (ya da şerit düzen yazılımında) yerleşim planı yapmak, kesik sayısını ve hatayı azaltır.',
    ],
    test: [
      'Her kesikten sonra iki yan arasında süreklilik testi yap: bip duyulmamalı.',
      'Komşu şeritler arasında süreklilik olmamalı; lehim taşması ya da bakır kılçığı varsa bip duyulur.',
      'Entegre altındaki karşılıklı bacak çiftleri arasında (ör. pin 1 – pin 8) kısa devre olmadığını ölç.',
    ],
    trouble: [
      ['Entegre ısınıyor ya da çalışmıyor', 'Altındaki şeritler kesilmemiş; karşılıklı bacaklar kısa devre. Şeritleri entegrenin ortasından kes.'],
      ['Kesik yapıldığı halde iki yan bağlı', 'Kesim tam değil, ince bakır kalmış. Büyüteçle bak, yeniden kes.'],
      ['Komşu şeritler kısa devre', 'Fazla lehim şeritler arasına taşmış. Fitille temizle, şeritler arasını bıçakla çiz.'],
      ['Şerit karttan kalktı', 'Aşırı ısı. Kalkan bölümü kablo köprüsüyle onar.'],
    ],
    equiv: [
      ['Delikli pertinaks', 'Bağımsız pedler; daha esnek yerleşim, daha çok kablo.'],
      ['Breadboard düzenli lehim kartı', 'Breadboard ile aynı şerit deseni; doğrudan aktarım kolay.'],
      ['Baskı devre (PCB)', 'Tasarım yazılımı ve üretim gerektirir; en düzgün sonuç.'],
    ],
    sim: 'Her satırın delikleri bir şerit grubu olarak birbirine bağlanır; şerit kesici ile işaretlenen delik şeritten ayrılır ve şerit o noktada ikiye bölünür. Bacakların pede bağlanması lehim eklem kalitesine bağlıdır (iyi / az / fazla / köprü bağlar; lehimsiz, soğuk ve kalkmış ped bağlamaz). Kalkmış pedin olduğu delik şeritten de kopar. Şerit direnci, kaçak kapasite ve kılçık kalıntıları modellenmez.',
  },
  pcbkit: {
    overview: [
      'Baskı devre kiti, bakır izleri önceden üretilmiş bir PCB ile o devreye ait parçalardan oluşur. Kartın üstündeki beyaz baskı (silkscreen) her parçanın yerini, yönünü ve adını (R1, C1, D1…) gösterir; yeşil lehim maskesi izleri korur ve lehimin yalnızca pedlere tutunmasını sağlar. Kullanıcının işi parçaları doğru yere ve doğru yönde takıp her bacağı lehimlemektir.',
      'Simülatörde üç kit vardır: LED + direnç (ilk lehim çalışması), 555 flaşör (yanıp sönen LED, entegre lehimleme) ve transistörlü anahtar. Kartın + ve − pedleri besleme bağlantısı içindir. Kitler FR4 malzemedendir; ısıya perfboard’dan daha dayanıklıdır ama ped yine de uzun ısıtmada kalkabilir.',
      'Kit lehimlemede sıra önemlidir: önce alçak parçalar (dirençler, diyotlar), sonra entegre soketi, kondansatörler ve en son yüksek parçalar. Kutuplu parçaların (LED, elektrolitik kondansatör, diyot, entegre) yönü beyaz baskıdaki işaretlerle karşılaştırılmalıdır; ters lehimlenen parçayı sökmek, doğru takmaktan çok daha zordur.',
    ],
    test: [
      'Lehimden önce parçaların yerini ve yönünü beyaz baskıyla karşılaştır.',
      'Lehimden sonra + ve − pedleri arasında direnç ölç: sıfıra yakın değer kısa devre (köprü) demektir.',
      'Besleme verirken akım sınırlı kaynak (ör. 100 mA) kullan; beklenmeyen yüksek akım varsa hemen kes.',
    ],
    trouble: [
      ['LED yanmıyor', 'LED ters takılmış (düz kenar = katot) ya da bir bacağı lehimsiz/soğuk eklem. Yönü ve eklemleri kontrol et.'],
      ['555 flaşör yanıp sönmüyor', 'Entegre ters (çentik yönü) ya da elektrolitik ters takılmış. Baskıdaki işaretlere göre düzelt.'],
      ['Kart besleme verilince ısınıyor', 'Komşu pedler arasında lehim köprüsü. Fitille temizle.'],
      ['Ped kalktı', 'Aşırı ısı. Bacağı aynı hatta bağlı başka bir pede kabloyla bağla.'],
    ],
    equiv: [
      ['Delikli pertinaks', 'Kendi yerleşimini tasarlarsın; bağlantılar kabloyla.'],
      ['Şeritli pertinaks', 'Yarı hazır bağlantılar; şerit kesme gerekir.'],
      ['Kendi tasarladığın PCB', 'KiCad gibi yazılımla tasarlanıp üretilir.'],
    ],
    sim: 'Kitin bakır izleri, seçilen kite göre önceden tanımlı bağlantı gruplarıdır; kalkmış pedler bu gruptan çıkar. Parça bacakları ancak iyi, az lehimli, fazla lehimli ya da köprülü bir eklemle pede bağlanır; lehimsiz, soğuk eklem ve kalkmış ped açık devre kalır. Lehim köprüsü komşu pedleri birbirine bağlar. İz direnci, akım taşıma sınırı ve kart üzerindeki kaçak kapasite modellenmez.',
  },
  ammeter: {
    overview: [
      'Ampermetre, devreden geçen akımı ölçer ve bu yüzden devreye seri bağlanır: ölçülecek kol açılır, ampermetre aradaki boşluğa konur. Akımın tamamı aletin içinden geçtiği için ampermetrenin iç direnci (şönt) çok küçük olmalıdır; aksi halde ölçülen akımı kendisi azaltır. Bu etki “yük gerilimi” (burden voltage) olarak bilinir: şönt üzerinde düşen gerilim kadar devreden gerilim çalınır.',
      'Gerçek multimetrelerde akım için ayrı girişler vardır: µA/mA girişi (küçük akım, şönt ≈ 1 – 10 Ω, 400 – 500 mA sigortalı) ve 10 A girişi (şönt ≈ 0,01 Ω, 10 A sigortalı). En sık yapılan hata, problar akım girişindeyken gerilim ölçmeye çalışmaktır: alet kaynağa paralel bağlanmış bir kısa devre olur ve sigortası atar (sigorta yoksa alet ya da kaynak zarar görür).',
      'Simülatördeki ampermetre 0,01 Ω iç dirençli ideal bir alettir. Kırmızı (+) uçtan girip siyah (−) uçtan çıkan akım pozitif okunur; ters bağlanırsa negatif değer görülür. Gerçekçi görünümde ibreli bir kadran kendiliğinden kademe seçer (1 mA – 10 A tam skala).',
    ],
    absmax: [
      ['Ölçüm kategorisi (tipik el multimetresi)', 'CAT III 600 V / CAT II 1000 V'],
      ['mA girişi', '≈ 400 mA; sigorta ≈ 440 – 500 mA / 1000 V'],
      ['A girişi', '10 A sürekli (bazı aletlerde 20 A, 30 s); sigorta ≈ 10 – 11 A / 1000 V'],
      ['Yüksek akımda ölçüm süresi', '≈ 10 A’de en çok 30 s, ardından ≈ 15 dk soğuma (alete göre)'],
    ],
    elec: [
      ['Şönt direnci (10 A girişi)', '—', '—', '≈ 0,01', '—', 'Ω'],
      ['Şönt direnci (mA girişi)', '—', '—', '≈ 1 – 10', '—', 'Ω'],
      ['Yük gerilimi (mA aralığı)', 'tam skala', '—', '≈ 1 – 2', '—', 'mV/mA'],
      ['DC akım doğruluğu (tipik)', '25 °C', '—', '±(%1 + 3 hane)', '—', '—'],
      ['Simülatörde iç direnç', '—', '—', '0,01', '—', 'Ω'],
    ],
    formulas: [
      { name: 'Yük gerilimi', expr: 'Vyük = I · Rşönt', note: 'Ampermetre devrede bu kadar gerilim düşürür.' },
      { name: 'Ölçüm hatası', expr: 'Iölçülen = V / (Rdevre + Rşönt)', note: 'Rşönt devre direncinin yanında küçük olmalı.' },
      { name: 'Şönt ile ölçüm', expr: 'I = Vşönt / Rşönt', note: 'Bilinen küçük bir direnç üzerindeki gerilimden akım (voltmetreyle).' },
    ],
    example: {
      title: 'LED akımını mA girişiyle ölçmek',
      given: ['9 V besleme, 470 Ω seri direnç, LED Vf ≈ 2 V', 'Gerçek multimetrenin mA şöntü 10 Ω (simülatördeki ampermetre: 0,01 Ω)'],
      steps: [
        'Ampermetresiz akım: (9 − 2) / 470 ≈ 14,9 mA.',
        '10 Ω şöntle: (9 − 2) / 480 ≈ 14,6 mA; şöntte 0,146 V düşer.',
        'Hata: ≈ −%2,1. Simülatörün 0,01 Ω ampermetresinde hata ≈ %0,002, ihmal edilebilir.',
      ],
      result: 'Gerçek ≈ 14,9 mA; 10 Ω şöntlü alet ≈ 14,6 mA gösterir',
    },
    test: [
      'Ampermetreyi bilinen bir devreye seri bağla (ör. 9 V ve 1 kΩ): ≈ 9 mA okunmalı.',
      'Uçları ters bağla: okuma işaret değiştirmeli (−9 mA).',
      'Gerçek multimetrede ampermetre kademesinde problar arasında direnç ölç: mA girişinde birkaç Ω, 10 A girişinde ≈ 0 Ω olmalı; sonsuz okunuyorsa sigorta atmıştır.',
    ],
    trouble: [
      ['Okuma çok yüksek (onlarca A) ve kısa devre uyarısı', 'Ampermetre kaynağa ya da bir yüke paralel bağlanmış. Devreyi aç, ampermetreyi seri bağla.'],
      ['Okuma sıfır', 'Ampermetre seri değil, açık bir kolda ya da gerçek alette sigorta atmış.'],
      ['Okuma negatif', 'Akım − uçtan giriyor; uçları değiştir.'],
      ['Ampermetre takılınca devre farklı davranıyor', 'Şönt direnci düşük dirençli devrede belirgin; 10 A girişini kullan ya da şönt yöntemiyle ölç.'],
    ],
    equiv: [
      ['Multimetre (akım kademesi)', 'Hem gerilim hem akım hem direnç; giriş seçimine dikkat.'],
      ['Pens ampermetre', 'Kabloyu kesmeden, manyetik alandan ölçer; büyük akımlar için.'],
      ['Şönt direnç + voltmetre', 'Bilinen küçük direnç üzerindeki gerilimden akım.'],
      ['INA219 akım sensörü', 'I²C ile mikrodenetleyiciye akım ve gerilim verir.'],
    ],
    sim: 'Ampermetre 0,01 Ω’luk ideal bir dirençtir ve üzerinden geçen anlık akımı gösterir (AC’de RMS değil, anlık değer). Akım 10 A’i aşarsa “paralel bağlanmış olabilir” uyarısı verilir; sigorta, kademe sınırı ve aletin yanması modellenmez. Ölçüm doğruluğu hatası, gürültü ve tepki süresi yoktur; ibreli görünümde kadran kendiliğinden kademe değiştirir ve negatif değerde sol dayanağa yaslanır.',
  },
  voltmeter: {
    overview: [
      'Voltmetre, iki nokta arasındaki gerilimi ölçer ve bu yüzden ölçülecek parçaya ya da noktalara paralel bağlanır. İyi bir voltmetre devreden neredeyse hiç akım çekmemelidir; dijital multimetrelerin giriş direnci tipik olarak 10 MΩ’dur. Bu, çoğu devrede ihmal edilebilir; ancak yüksek dirençli noktalarda (MΩ seviyesindeki bölücüler, CMOS girişleri, pH probları) voltmetre devreyi yükler ve olduğundan düşük okur.',
      'Gerilim her zaman iki nokta arasındadır: siyah (−) prob genellikle devrenin GND’sine sabitlenir, kırmızı (+) probla noktalar gezilir. Kırmızı uç siyahtan yüksek potansiyeldeyse okuma pozitiftir. Analog ibreli voltmetrelerin direnci “Ω/V” ile verilir (ör. 20 kΩ/V; 10 V kademesinde 200 kΩ), bu yüzden eski aletlerde yükleme etkisi çok daha belirgindir.',
      'AC ölçümde multimetre RMS değeri gösterir; ucuz aletler sinüs varsayar ve kare ya da bozuk dalgalarda hatalı okur, “gerçek RMS” (True RMS) aletler bu hatayı yapmaz. Ölçüm kategorisi (CAT) ise aletin hangi enerji seviyesindeki devrede güvenle kullanılabileceğini belirtir: şebeke prizi CAT II, dağıtım panosu CAT III’tür.',
    ],
    absmax: [
      ['Ölçüm kategorisi (tipik el multimetresi)', 'CAT III 600 V / CAT II 1000 V'],
      ['En yüksek giriş gerilimi', '1000 V DC / 750 V AC RMS'],
      ['Aşırı yük koruması (V girişi)', '≈ 1000 V RMS, sigorta gerektirmez (yüksek empedans)'],
    ],
    elec: [
      ['Giriş direnci (dijital multimetre)', 'DC V', '—', '10', '—', 'MΩ'],
      ['Giriş kapasitesi', '—', '—', '< 100', '—', 'pF'],
      ['DC gerilim doğruluğu (tipik)', '25 °C', '—', '±(%0,5 + 2 hane)', '—', '—'],
      ['AC bant genişliği (ucuz alet)', 'sinüs', '45', '—', '400', 'Hz'],
      ['Simülatörde iç direnç', '—', '—', '10', '—', 'MΩ'],
    ],
    formulas: [
      { name: 'Yükleme etkisi', expr: 'Völçülen = V · (R2 ∥ Rv) / (R1 + R2 ∥ Rv)', note: 'Rv: voltmetrenin giriş direnci.' },
      { name: 'Paralel direnç', expr: 'R2 ∥ Rv = R2 · Rv / (R2 + Rv)', note: 'Rv ≫ R2 ise etki ihmal edilir.' },
      { name: 'Analog alet direnci', expr: 'Rv = Duyarlılık [Ω/V] · Kademe [V]', note: '20 kΩ/V, 10 V kademesi → 200 kΩ.' },
    ],
    example: {
      title: '1 MΩ’luk bölücüde voltmetre yüklemesi',
      given: ['10 V besleme, R1 = R2 = 1 MΩ', 'Voltmetre Rv = 10 MΩ, R2 üzerinde ölçüm'],
      steps: [
        'Gerçek gerilim: 10 · 1 / 2 = 5 V.',
        'R2 ∥ Rv = 1 · 10 / 11 ≈ 0,909 MΩ.',
        'Ölçülen: 10 · 0,909 / (1 + 0,909) ≈ 4,76 V → hata ≈ −%4,8.',
        'Aynı ölçüm 10 kΩ’luk bölücüde yapılsaydı hata ≈ −%0,05 olurdu.',
      ],
      result: '5 V yerine ≈ 4,76 V okunur',
    },
    test: [
      'Bilinen bir kaynağı ölç (ör. yeni 1,5 V pil ya da güç kaynağı 5 V): değer aletin doğruluk sınırları içinde olmalı.',
      'Probları ters bağla: işaret değişmeli, büyüklük aynı kalmalı.',
      'Problar kısa devreyken 0,00 V okunmalı; okunmuyorsa sıfır kayması ya da prob hasarı vardır.',
    ],
    trouble: [
      ['Okuma beklenenden düşük', 'Yüksek dirençli noktada yükleme etkisi. Bölücü dirençlerini küçült ya da daha yüksek empedanslı alet kullan.'],
      ['Okuma rastgele dalgalanıyor', 'Bir uç boşta (bağlı değil) ya da − uç GND’ye bağlanmamış. Her iki probu da sağlam bağla.'],
      ['Gerçek multimetrede ölçüm sırasında sigorta attı', 'Problar akım (A/mA) girişindeydi. Kırmızı probu V girişine tak.'],
      ['AC gerilim yanlış okunuyor', 'Alet DC kademesinde ya da dalga sinüs değil. V~ ve True RMS alet kullan.'],
    ],
    equiv: [
      ['Multimetre (V kademesi)', 'Aynı ölçüm; ayrıca akım ve direnç.'],
      ['Osiloskop', 'Gerilimin zamana göre değişimini gösterir; 1 MΩ (×1) ya da 10 MΩ (×10 prob) giriş.'],
      ['Mikrodenetleyici ADC + bölücü', 'Gerilimi kaydetmek ve otomatik ölçmek için.'],
      ['Elektrometre', 'TΩ seviyesinde giriş direnci; çok yüksek empedanslı kaynaklar.'],
    ],
    sim: 'Voltmetre iki ucu arasında 10 MΩ’luk ideal bir dirençtir; bu nedenle yükleme etkisi gerçekçi biçimde görülür. Gösterilen değer anlık gerilimdir (AC’de RMS hesaplanmaz). Ölçüm kategorisi, aşırı gerilim, doğruluk hatası ve giriş kapasitesi modellenmez; ibreli görünümde kadran 0,1 – 300 V arasında kendiliğinden kademe seçer ve negatif değerde sol dayanağa yaslanır.',
  },
};
