// Föy partisi les-b: seviye 7–13 dersleri (biçim: index.js).
// Kuram sütunu buradaki formüllerden gelir; Simülasyon sütunu ölçülmüş değerdir, tests/labs-les-b.test.js yeniden ölçer.

// ------------------------------------------------------------------ yazım
const tr = (v, n = 2) => Number(v).toFixed(n).replace('.', ',').replace('-', '−');
const B = (v, n, birim) => `${tr(v, n)} ${birim}`;
const V = (v, n = 2) => B(v, n, 'V');
const mA = (i, n = 1) => B(i * 1000, n, 'mA');
const ms = (t, n = 0) => B(t * 1000, n, 'ms');
const yz = (x, n = 1) => `%${tr(x * 100, n)}`;

// ------------------------------------------------------------------ ortak formüller
const R_PIN = 25; // Ω — Uno çıkış pininin yaklaşık iç direnci
const VF = { red: 1.9, yellow: 2.05, orange: 2.0, green: 2.2, blue: 3.0, white: 3.1 }; // V, 20 mA’de tipik
/** Pin (ya da kaynak) → seri direnç → LED akımı (A) */
const led = (renk, v = 5, r = 220, rs = R_PIN) => (v - VF[renk]) / (r + rs);
/** 10 bit ADC okuması */
const adc = (v, vref = 5) => Math.round((v / vref) * 1023);
/** Arduino map(): tam sayı, aşağı kesilir */
const map = (x, a, b, c, d) => Math.trunc(((x - a) * (d - c)) / (b - a)) + c;
/** 16 bitlik int'e sığmayan değerin sardığı sayı */
const int16 = (x) => ((((x + 32768) % 65536) + 65536) % 65536) - 32768;
const topla = (n) => (n * (n + 1)) / 2;
const DEYIM = 4e-6; // s — simülatörün bir deyim için saydığı süre

const BASLIK = ['Ölçüm', 'Kuram', 'Simülasyon'];

// ================================================================== Seviye 7 — Arduino ile programlama

const L7 = {
  'l7-degisken': {
    lab: {
      aim: 'Arduino Uno’da int, long ve float türlerinin hangi sayıları doğru tuttuğunu seri monitörden okumak; sınırı aşan bir int’in nereye sardığını önce hesaplayıp sonra görmek.',
      theory: [
        'int 2 bayt, yani 16 bittir: 2¹⁶ = 65 536 farklı değer yazılabilir. Yarısı eksi sayılara ayrıldığı için aralık −32 768 ile 32 767 arasıdır.',
        'Sığmayan sonuç hata vermez, 65 536’lık bir çember üzerinde sarar: görünen sayı = gerçek sayı − 65 536.',
        'long 4 bayttır (yaklaşık ±2,1 milyar); aynı toplama long içinde bozulmadan kalır.',
        'İki tam sayının bölümünde ondalık kısım atılır, % işleci kalanı verir. Bölünen ya da bölen ondalıklı yazılırsa sonuç da ondalıklı olur.',
        'Global sayac her turda 1 artar ve tur delay(500) yüzünden 0,5 s sürer: saniyede 2 artış.',
      ],
      procedure: [
        'Kartı seç, seri monitörü aç. Sayac değerini oku, 10 saniye bekle, yeniden oku; farkı yaz.',
        'Kod düzenleyicide setup() içine int x = 32767; x = x + 100; Serial.println(x); satırlarını ekle. Çalıştırmadan önce çıkacak sayıyı kâğıtta hesapla.',
        '“Yükle ve çalıştır”a bas, ekrandaki sayıyı tahmininle karşılaştır.',
        'Aynı üç satırı long y ile yinele ve iki sonucu yan yana yaz.',
        'Serial.println(47 / 6);, Serial.println(47 % 6); ve Serial.println(47.0 / 6); satırlarını ekle; üç çıktıyı kaydet.',
        'float b = 47 / 6; yazıp yazdır. Sonucun neden 47.0 / 6 ile aynı çıkmadığını bir cümleyle açıkla.',
      ],
      expected: [
        BASLIK,
        ['Sayac’ın 10 saniyedeki artışı', tr(10 / 0.5, 0), '20'],
        ['int içinde 32767 + 100', tr(int16(32767 + 100), 0), '−32669'],
        ['long içinde 32767 + 100', tr(32767 + 100, 0), '32867'],
        ['47 / 6 (iki tam sayı)', tr(Math.trunc(47 / 6), 0), '7'],
        ['47 % 6', tr(47 % 6, 0), '5'],
        ['47.0 / 6', tr(47 / 6), '7,83'],
      ],
      errors: [
        'Oranı iki tam sayıyla bölmek (float oran = 1 / 3;) → seri portta 0.00 görünür → taraflardan birini ondalıklı yaz: 1.0 / 3.',
        'Süreyi ya da büyük bir sayacı int’te tutmak → değer büyürken birden eksiye döner → değişkeni long ya da unsigned long yap.',
        'sayac’ı loop() içinde tanımlamak → her satırda Sayac: 1 yazar → tanımı fonksiyonların dışına, en üste al.',
        'Değişken adını bir yerde sicaklik, başka yerde Sicaklik yazmak → simülatör “tanımlı değil” hatasını satır numarasıyla verir → adları birebir aynı yaz.',
      ],
      questions: [
        'int x = 32767; x = x + 100; işleminde ekranda görünen sayı nasıl hesaplanır?',
        'Uygulamadaki sayaç hiç durmazsa kaç saat sonra taşar? delay(100) olsaydı ne olurdu?',
        'float b = 47 / 6; satırı neden 7.83 vermez?',
        'ESP32’de aynı taşma deneyi neden farklı sonuç verir?',
        'Uno’nun 2048 bayt belleğine en çok kaç tane long sığabilir? Gerçekte neden daha azı kullanılabilir?',
      ],
      answers: [
        `Gerçek sonuç 32867, int sınırını aşar. Bir tur geri sarar: 32867 − 65 536 = ${tr(int16(32867), 0)}.`,
        `32 767 × 0,5 s ≈ 16 384 s, yani yaklaşık ${tr((32767 * 0.5) / 3600, 1)} saat. delay(100) ile beşte biri: yaklaşık ${tr((32767 * 0.1) / 3600, 1)} saat.`,
        'Sağ taraf önce hesaplanır ve iki tam sayı bölündüğü için 7 olur; float kutusuna 7 konur, 7.00 yazılır. Kutunun türü bölmeyi değiştirmez.',
        'ESP32’de int 4 bayttır; 32867 rahatça sığar ve taşma görülmez. Tür boyları karta göre değişir.',
        '2048 / 4 = 512 tane. Aynı bellekte kütüphanelerin değişkenleri, seri port tamponu ve fonksiyon çağrılarının yığını da durduğu için pratikte çok daha azı kalır.',
      ],
      extend: [
        'unsigned int ile 0’dan 1 çıkar ve çemberin öbür ucuna nasıl geçtiğini gör.',
        'char c = 65; ile char c = \'A\'; satırlarını yazdır; harflerin de bellekte sayı olarak durduğunu göster.',
        'float a = 0.1 + 0.2; değerini Serial.println(a, 8); ile sekiz ondalıkla yazdır ve sapmayı kaydet.',
      ],
    },
    uses: [
      'Elektrik ve su sayaçlarının yazılımı: yıllarca artan toplam, seçilen türün sınırını hiç aşmamalıdır.',
      'Araç kilometre sayacı ve motor çalışma saati kaydı: küçük bir tür seçilirse değer bir gün başa döner.',
      'Sensör okuyan her kart: ham ADC değeri int’te, hesaplanan sıcaklık ya da gerilim float’ta tutulur.',
    ],
    extend: [
      'Sayacı bilerek taşma sınırının yakınından başlat (int sayac = 32760;) ve taşma anını bir if ile yakalayıp seri porta uyarı yazdır.',
      'sizeof(int), sizeof(long), sizeof(float) değerlerini yazdırıp bir tür tablosu çıkar; aynı kodu ESP32’de çalıştırıp farkları işaretle.',
      'Saniye cinsinden tutulan bir süreyi / ve % ile saat:dakika:saniye biçimine çeviren küçük bir program yaz.',
    ],
  },

  'l7-kosul': {
    lab: {
      aim: 'Potansiyometrenin A0’da verdiği değere göre LED’i açıp kapatan if / else kodunun hangi pot konumunda karar değiştirdiğini ölçmek ve üç seviyeli koddaki orta parlaklığı sayıyla doğrulamak.',
      theory: [
        'Potansiyometre (döner ayarlı direnç) 5 V’u böler: orta ucun gerilimi V_A0 = 5 V · konum. A0 bu gerilimi 0–1023 arası sayıya çevirir: okuma ≈ konum · 1023.',
        'deger > 512 koşulu, okuma 512’yi geçtiği anda doğru olur. 512 / 1023 ≈ %50 olduğundan eşik sürgünün hemen ortasındadır; 512’nin kendisi koşulu sağlamaz.',
        'else if zincirinde ilk doğru dal çalışır, gerisine bakılmaz. Sıra küçükten büyüğe kurulursa her aralığın alt sınırını yazmaya gerek kalmaz.',
        'digitalWrite(9, HIGH) sürekli 5 V, analogWrite(9, 60) ise zamanın 60 / 255’i kadar 5 V verir (PWM). Göz bunu kısık ışık olarak görür.',
        'Beyaz LED’in akımı: I = (5 − V_F) / (220 Ω + pin iç direnci ≈ 25 Ω).',
      ],
      procedure: [
        'Başlangıç koduyla potu %25, %40 ve %80’e getir; her konumda seri portta görünen sayıyı ve A0 ile GND arasına bağladığın Voltmetre’nin okumasını yaz.',
        'Görev 1’in kodunu yükle. Potu %45’ten başlayıp birer birer artır; LED’in yandığı ilk konumu kaydet.',
        'O konumdayken potu bir adım geri al; LED’in söndüğünü gör. Eşiğin iki yanındaki okumaları yaz.',
        'Pot %80’deyken LED’i seç ve üzerinden geçen akımı oku.',
        'Üç seviyeli kodu yükle, potu %40’a al. LED’in kısık yandığını gör, akımını yeniden oku ve %80’deki değere oranını hesapla.',
        'else if satırlarının sırasını bilerek değiştir (önce < 700, sonra < 300) ve %25’te ne yazdığını kaydet.',
      ],
      expected: [
        BASLIK,
        ['Pot %80’de A0 gerilimi', V(5 * 0.8), '4,00 V'],
        ['Pot %40’ta analogRead', tr(adc(5 * 0.4), 0), '409'],
        ['LED’in yandığı ilk pot konumu', yz(513 / 1023, 1), '%51'],
        ['LED akımı (YUKSEK dalı)', mA(led('white')), '7,9 mA'],
        ['ORTA dalında PWM doluluk oranı', yz(60 / 255), '%23,5'],
        ['LED’in ortalama akımı (ORTA dalı)', mA((led('white') * 60) / 255, 2), '1,87 mA'],
      ],
      errors: [
        'if (deger = 512) yazmak → LED pot ne olursa olsun yanar, çünkü bu bir atamadır → karşılaştırma için == ya da > kullan.',
        'Koşulun sonuna noktalı virgül koymak: if (deger > 512); → blok her turda çalışır, LED hiç sönmez → noktalı virgülü sil.',
        'Geniş aralığı öne almak (önce < 700) → 300’ün altında bile ORTA yazar → küçük sınırı önce sor.',
        'LED’i söndüren else dalını unutmak → LED bir kez yanar, pot geri alınsa da yanık kalır → else içinde digitalWrite(9, LOW); yaz.',
      ],
      questions: [
        'Okuma tam 512 olduğunda LED ne yapar? >= yazılsaydı ne değişirdi?',
        'A0’da 3 V ölçüyorsun. analogRead yaklaşık kaç okur ve üç seviyeli kod hangi dalı seçer?',
        'Pot ortadayken gerçek bir devrede LED neden titreyebilir, simülatörde neden titremez?',
        'else if yerine üç ayrı if yazılsaydı (deger < 300, deger < 700, deger >= 700) okuma 150 iken ne olurdu?',
        'ORTA dalında LED akımı neden YUKSEK dalındakinin dörtte birine yakındır?',
      ],
      answers: [
        '512 > 512 yanlıştır, LED söner. >= ile 512 de “yüksek” sayılır; fark yalnız eşiğin kendisinde görünür.',
        `3 / 5 × 1023 ≈ ${tr(adc(3), 0)}. 300 ile 700 arasında olduğu için ORTA dalı çalışır.`,
        'Gerçek okuma gürültü yüzünden birkaç basamak oynar ve eşiğin iki yanına düşer; simülatörde gürültü modellenmez, okuma sabittir. Çözüm iki eşik kullanmaktır (histerezis).',
        'İlk iki koşul da doğrudur: önce DUSUK, hemen ardından ORTA yazılır ve LED son yazılan duruma, kısık ışığa geçer. Zincirde ise yalnız ilk dal çalışır.',
        `PWM akımı değiştirmez, süresini kısaltır: LED zamanın 60 / 255 = ${yz(60 / 255)} kadarında tam akımla yanar, ortalama da o oranda düşer.`,
      ],
      extend: [
        'Yalnız 400–600 arasında LED’i yakan bir “pencere” koşulu yaz (&& ile) ve iki sınırı pot konumu olarak ölç.',
        'Üç seviyeyi beşe çıkar; her dala farklı bir analogWrite değeri ver ve akımları tabloya ekle.',
      ],
    },
    uses: [
      'Sokak lambası ve bahçe aydınlatması: ışık okuması eşiğin altına düşünce lamba açılır.',
      'Akü ve pil göstergeleri: ölçülen gerilim aralıklara ayrılıp “dolu / orta / zayıf” diye gösterilir.',
      'Üretim bandında kalite kontrol: ölçülen boy alt ve üst sınırın dışındaysa ürün ayrılır.',
    ],
    extend: [
      'Potun yerine LDR ve 10 kΩ bölücü bağla; ortam karardığında LED’i yakan eşiği seri porttaki değerlere bakarak kendin seç.',
      'Durum değişmedikçe yazı yazmayan bir sürüm yap: son yazılan durumu bir değişkende sakla, yalnız değişince Serial.println çağır.',
      'İki pot kullan: biri ölçüm, diğeri eşik olsun. Eşiği kod değiştirmeden ayarlanabilir hale getir.',
    ],
  },

  'l7-dongu': {
    lab: {
      aim: 'for ve while döngülerinin kaç tur döndüğünü sonuçlarıyla doğrulamak ve kayan ışıkta bir tam turun süresini osiloskopla ölçüp gecikme × LED sayısı ile karşılaştırmak.',
      theory: [
        '1’den n’ye kadar sayıların toplamı n(n + 1) / 2’dir; for döngüsünün bulduğu sonuç bu formülle denetlenebilir.',
        'for döngüsünde tur sayısı baştan bellidir: p = 8’den 13’e kadar 6 tur, her tur bir LED.',
        'while yalnız koşula bakar. 1’den başlayıp ikiye katlayan döngü, koşulu bozan ilk 2ⁿ değerinde durur; tur sayısı n’dir.',
        'Gövdesinde delay olan döngünün süresi tur sayısı × gecikmedir: 6 LED × 120 ms. Bu süre boyunca kart başka bir işe bakmaz.',
        'Kayan ışıkta her an tek LED yanar; bir LED’in yanık kalma oranı 1/6’dır.',
      ],
      procedure: [
        'Görev 1’in kodunda üst sınırı 20 yap, toplamı seri porttan oku ve formülle denetle.',
        'setup() içine long k = 1; int tur = 0; while (k <= 5000) { k = k * 2; tur++; } yaz; k ve tur değerlerini yazdır.',
        'Kayan ışık kodunu yükle. Osiloskop ekle: CH1 pin 8’e, GND kartın GND’sine. Zaman / bölme 100 ms.',
        'Pin 8’in iki yükselen kenarı arasını (bir tam tur) ve yüksek kaldığı süreyi ölç.',
        'CH2’yi pin 9’a bağla; pin 9’un, pin 8 söndüğü anda yükseldiğini gör.',
        'delay(120) yerine delay(50) yaz; yeni tur süresini ölçmeden önce hesapla, sonra ölç.',
      ],
      expected: [
        BASLIK,
        ['1’den 20’ye toplam', tr(topla(20), 0), '210'],
        ['5000’i geçen ilk 2ⁿ', tr(2 ** Math.ceil(Math.log2(5000)), 0), '8192'],
        ['while döngüsünün tur sayısı', tr(Math.ceil(Math.log2(5000)), 0), '13'],
        ['Kayan ışıkta bir tam tur (delay 120)', ms(6 * 0.12), '720 ms'],
        ['Pin 8’in yanık kalma süresi (delay 120)', ms(0.12), '120 ms'],
        ['Kayan ışıkta bir tam tur (delay 50)', ms(6 * 0.05), '300 ms'],
      ],
      errors: [
        'Koşulu p < 13 yazmak → 13. pindeki son LED hiç yanmaz → p <= 13 ya da p < 14 kullan.',
        'while gövdesinde k’yi değiştirmeyi unutmak → program orada takılır, sonraki satırlar hiç yazılmaz → gövdeye k = k * 2; ekle.',
        'digitalWrite(p, LOW); satırını atlamak → ışık kaymaz, LED’ler sırayla yanıp hepsi yanık kalır → delay’den sonra pini söndür.',
        'toplam değişkenini döngünün içinde tanımlamak → sonuç yalnız son sayı olur → tanımı ve sıfırlamayı for’dan önce yap.',
      ],
      questions: [
        'for (int i = 0; i <= 6; i++) kaç tur döner? Altı LED için doğru koşul nedir?',
        'Işığın bir tam turu 1,5 s sürsün istiyorsun. delay değeri kaç olmalı?',
        'while (k <= 5000) yerine while (k < 4096) yazılsaydı k ve tur kaç olurdu?',
        'Kayan ışık çalışırken seri porttan komut göndersen kart ne zaman cevap verebilir?',
      ],
      answers: [
        '0’dan 6’ya 7 tur döner. Altı tur için i < 6 yazılır.',
        `Tur = 6 × gecikme olduğundan gecikme = 1500 / 6 = ${tr(1500 / 6, 0)} ms.`,
        'k 2048 iken koşul doğrudur, bir kez daha katlanır ve 4096 olur; 4096 < 4096 yanlıştır. k = 4096, tur = 12.',
        'En erken içinde bulunduğu delay ve for bitip loop() başa dönünce, yani en kötü durumda bir tam tur sonra. delay süresince program ilerlemez.',
      ],
      extend: [
        'İkinci bir for ile ışığı geri getir (12’den 9’a) ve tam gidiş-dönüş süresini ölç.',
        'Gecikmeyi döngü değişkenine bağla (delay(20 * (p - 7))) ve ışığın yavaşladığını osiloskopta göster.',
      ],
    },
    uses: [
      'Araçların kayan sinyal lambaları ve reklam tabelaları: LED’ler bir döngüyle sırayla sürülür.',
      'Tuş takımı ve LED matris taraması: satırlar bir for döngüsüyle tek tek etkinleştirilir.',
      'Üretim testleri: aynı ölçüm her kart, her kanal için döngüyle tekrarlanır.',
    ],
    extend: [
      'Gecikmeyi A0’a bağlayacağın bir potla ayarla: delay(map(analogRead(A0), 0, 1023, 30, 300)); hızın sınırlarını ölç.',
      'İç içe iki for ile çarpım tablosunu seri porta düzgün sütunlar halinde yazdır.',
      'Döngüyü 7.7’deki millis() kalıbına çevir: aynı kayan ışık, bu kez kart başka işlere de bakabilsin.',
    ],
  },

  'l7-fonksiyon': {
    lab: {
      aim: 'Değer döndüren ve döndürmeyen birer fonksiyon yazıp doğruluğunu bilinen sonuçlarla sınamak; yak() çağrılarının trafik ışığında oluşturduğu süreyi osiloskopla ölçmek.',
      theory: [
        'Fonksiyon bir işe ad verir: dönüş türü, ad ve parametreler bir kez yazılır, istenen yerden çağrılır. Çağrılmayan fonksiyon hiçbir şey yapmaz.',
        'return değeri çağrıldığı yere bırakır; kare(25) yazan yere 625 konmuş gibi olur. Değer döndürmeyen fonksiyonun türü void’dir.',
        'Sıcaklık dönüşümü °F = °C · 9 / 5 + 32. Kodda 9.0 yazılması bölmenin ondalıklı yapılmasını sağlar.',
        'yak(pin, sure) LED’i yakar, sure kadar bekler, söndürür. Üç çağrı art arda gelince çevrim süresi sürelerin toplamıdır.',
        'Parametreler kopyadır: fonksiyon içinde n’yi değiştirmek çağıran taraftaki değişkene dokunmaz.',
      ],
      procedure: [
        'Görev 1’in kodunda kare(12) yerine kare(25) yaz; çıkacak sonucu önce kâğıtta bul, sonra seri porttan oku.',
        'Görev 2’nin kodunu yükle. cToF’u vücut sıcaklığı (37) ve −40 ile çağır, iki sonucu yaz.',
        'Osiloskop ekle: CH1 pin 13 (kırmızı), CH2 pin 12 (sarı), GND kartın GND’si; zaman / bölme 100 ms.',
        'Kırmızının iki yükselen kenarı arasını ve yanık kaldığı süreyi ölç.',
        'loop() içinde yalnız kırmızının süresini 600 yap; yeni çevrim süresini hesapla ve osiloskopta doğrula.',
        'yak fonksiyonunun içindeki delay satırını sil ve ne gördüğünü yaz.',
      ],
      expected: [
        BASLIK,
        ['kare(25)', tr(25 * 25, 0), '625'],
        ['cToF(37)', tr((37 * 9) / 5 + 32), '98,60'],
        ['cToF(−40)', tr((-40 * 9) / 5 + 32), '−40,00'],
        ['Kırmızı LED’in yanık kalma süresi', ms(0.3), '300 ms'],
        ['Üç ışığın çevrim süresi', ms(3 * 0.3), '900 ms'],
      ],
      errors: [
        'Fonksiyonu tanımlayıp hiç çağırmamak → derlenir ama seri portta sonuç yoktur → setup() ya da loop() içinde adıyla çağır.',
        'return satırını unutmak → simülatörde 0 yazılır (gerçek kartta sonuç belirsizdir) → fonksiyonun sonunda değeri döndür.',
        'c * 9 / 5 ifadesini int parametreyle yazmak → 37 °C için 98 çıkar, ondalık kaybolur → 9.0 kullan ve parametreyi float yap.',
        'Fonksiyonu setup()’ın süslü parantezleri içinde tanımlamak → derleme hatası → tanımı bütün fonksiyonların dışına al.',
      ],
      questions: [
        'Neden −40 °C ile −40 °F aynı sıcaklıktır? Formülle göster.',
        'yak(13, 300) çağrısı sırasında kart buton okuyabilir mi?',
        'Ortalama alan bir fonksiyon float ortalama(int a, int b) biçiminde yazılsa ve içinde return (a + b) / 2; olsa 3 ve 4 için ne döner?',
        'Üç yak() çağrısı yerine dokuz satır digitalWrite / delay yazmanın sakıncası nedir?',
        'Aynı devrede yeşil 500 ms, sarı 200 ms, kırmızı 700 ms yanacak. Çevrim kaç saniye sürer, saniyede kaç çevrim olur?',
      ],
      answers: [
        '−40 · 9 / 5 + 32 = −72 + 32 = −40. İki ölçeğin doğruları yalnız bu noktada kesişir.',
        'Hayır. yak() içindeki delay bitene kadar program ilerlemez; buton ancak fonksiyon dönünce okunabilir.',
        '3.00 döner: (3 + 4) / 2 tam sayı bölmesidir, 3 bulunur, sonra float’a çevrilir. / 2.0 yazılmalıdır.',
        'Süre ya da davranış değişince her kopyayı ayrı ayrı düzeltmek gerekir ve biri unutulur; fonksiyonda tek yer düzeltilir.',
        `0,5 + 0,2 + 0,7 = 1,4 s; saniyede 1 / 1,4 ≈ ${tr(1 / 1.4)} çevrim.`,
      ],
      extend: [
        'float fToC(float f) yaz ve fToC(cToF(37)) sonucunun 37.00 verdiğini göster.',
        'yak fonksiyonuna üçüncü bir parametre (tekrar sayısı) ekle; kırmızıyı üç kez kırpıştır.',
      ],
    },
    uses: [
      'Hazır kütüphaneler: servo.write ya da lcd.print, başkasının yazdığı fonksiyonları çağırmaktan ibarettir.',
      'Endüstriyel kontrol yazılımı: bir motoru başlatma sırası tek fonksiyonda durur, otuz yerden çağrılır.',
      'Birim dönüşümü ve ölçekleme: ham sensör değerini bara, dereceye ya da metreküpe çeviren küçük fonksiyonlar.',
    ],
    extend: [
      'analogRead sonucunu volta çeviren float volt(int okuma) yaz ve 7.2’deki potla sına.',
      'int enBuyuk(int a, int b, int c) yaz; üç değeri farklı sıralarla verip altı durumun hepsini denetle.',
      'yak’ı bool döndüren, süre dolunca true veren bloklamayan bir sürüme çevir (7.7’deki millis kalıbı).',
    ],
  },

  'l7-dizi': {
    lab: {
      aim: 'Bir diziyi döngüyle dolaşıp toplam ve ortalamayı bulmak; altı LED’i pin dizisiyle birden yakıp kartın pinlerinden çekilen toplam akımı hesapla karşılaştırmak.',
      theory: [
        'Dizi aynı türden değerleri tek adla, numaralı gözlerde tutar. Numara (indeks) 0’dan başlar; n elemanlı dizinin son indeksi n − 1’dir.',
        'Dolaşma kalıbı for (int i = 0; i < n; i++) ve dizi[i]’dir. Toplam için değişken 0’dan, en büyük için dizinin ilk elemanından başlatılır.',
        'Ortalama toplam / n’dir. İki taraf int ise ondalık atılır; 6.0’a bölünürse kalır.',
        'Her LED’in akımı kendi ileri gerilimine bağlıdır: I = (5 − V_F) / (220 + 25). Kırmızıda V_F ≈ 1,9 V, mavi ve beyazda 3 V dolayındadır.',
        'Pinler paralel yüklerdir, akımları toplanır. ATmega328P’de bütün pinlerin toplamı için sınır 200 mA’dir.',
      ],
      procedure: [
        'notlar dizisine altıncı bir not ekle: {70, 85, 90, 65, 100, 55}. Döngü sınırını ve böleni 6 yap.',
        'Toplamı, toplam / 6’yı ve toplam / 6.0’ı ayrı satırlarda yazdır; üç sayıyı kaydet.',
        'Döngü sınırını bilerek i <= 6 yap; simülatörün verdiği hatayı satır numarasıyla yaz, sonra düzelt.',
        'Pin dizili kodu yükle, altı LED’in de yandığını gör.',
        'LED’leri tek tek seç, her birinin akımını yaz ve topla.',
        'Kartı seçip çektiği akımı oku; toplamınla karşılaştır ve 200 mA sınırının yüzde kaçı olduğunu bul.',
      ],
      expected: [
        BASLIK,
        ['Altı notun toplamı', tr(70 + 85 + 90 + 65 + 100 + 55, 0), '465'],
        ['Ortalama, toplam / 6', tr(Math.trunc(465 / 6), 0), '77'],
        ['Ortalama, toplam / 6.0', tr(465 / 6), '77,50'],
        ['Kırmızı LED akımı (pin 8)', mA(led('red')), '12,7 mA'],
        ['Beyaz LED akımı (pin 13)', mA(led('white')), '7,9 mA'],
        ['Altı LED’in toplam akımı', mA(['red', 'orange', 'yellow', 'green', 'blue', 'white'].reduce((s, r) => s + led(r), 0)), '65,1 mA'],
      ],
      errors: [
        'Döngü koşulunu i <= 6 yazmak → simülatör “Dizi sınırı aşıldı” der ve durur; gerçek kart sessizce yanlış belleği okur → i < 6 kullan.',
        'Diziye eleman ekleyip böleni eski sayıda bırakmak → ortalama gerçekten büyük çıkar → eleman sayısını tek bir const int içinde tut.',
        'enBuyuk değişkenini 0’dan başlatmak → bütün değerler eksiyken 0 çıkar → aday olarak notlar[0]’ı al.',
        'pinMode döngüsünü unutmak → pinler giriş kalır, LED’ler yanmaz ya da belli belirsiz parlar → setup() içinde her pini OUTPUT yap.',
      ],
      questions: [
        'Dizideki altı notun kaçı ortalamanın üstünde? Bunu bulan döngüyü kabaca yaz.',
        'Neden mavi ve beyaz LED’in akımı kırmızınınkinden küçük?',
        'Aynı dirençlerle kaç kırmızı LED 200 mA’lik toplam sınırı doldurur?',
        '500 elemanlı bir int dizisi Uno belleğinin yüzde kaçını kullanır?',
        'Pinler 3, 5, 6, 9 gibi aralıklı olsaydı kodun neresi değişirdi?',
      ],
      answers: [
        'Üçü: 85, 90 ve 100 > 77,5. for içinde if (notlar[i] > ort) sayac++; yeterlidir.',
        `V_F’leri büyüktür, dirence daha az gerilim kalır: beyazda (5 − 3,1) / 245 ≈ ${mA(led('white'))}, kırmızıda (5 − 1,9) / 245 ≈ ${mA(led('red'))}.`,
        `200 / ${tr(led('red') * 1000, 1)} ≈ ${tr(0.2 / led('red'), 1)}; yani 15 LED sınırın altında kalır, 16. LED aşar.`,
        `500 × 2 = 1000 bayt; 1000 / 2048 ≈ ${yz(1000 / 2048, 0)}.`,
        'Yalnız dizinin içi: int pinler[] = {3, 5, 6, 9}; ve eleman sayısı. Döngünün gövdesi aynı kalır.',
      ],
      extend: [
        'Diziyi küçükten büyüğe sıralayan iki iç içe döngü yaz ve ortadaki iki değerin ortalamasını (ortanca) bul.',
        'LED’leri dizideki notlara göre yak: not 70’in üstündeyse ilgili LED yansın.',
      ],
    },
    uses: [
      'Son N ölçümü saklayan tamponlar: termometreler ve tartılar değeri bu dizinin ortalamasıyla gösterir.',
      'LED ekran ve yazı karakterleri: her harfin nokta deseni bir dizide durur.',
      'Melodi çalan kapı zilleri: notalar bir dizide, süreler ikinci bir dizidedir.',
    ],
    extend: [
      'Son 10 analogRead değerini halka biçiminde saklayan kayan ortalama yaz (indeks = (indeks + 1) % 10).',
      'İki boyutlu bir dizide dört farklı ışık deseni tut ve bunları sırayla oynat.',
      'Buzzer ekleyip notaları ve süreleri iki paralel dizide tutarak kısa bir melodi çal.',
    ],
  },

  'l7-string': {
    lab: {
      aim: 'Metin birleştirme, uzunluk ve arama işlemlerini denemek; seri porttan gelen komutu temizleyip LED’i ona göre süren programı doğru ve hatalı komutlarla sınamak.',
      theory: [
        'String metin tutar; += sona ekler, length() karakter sayar (boşluk da sayılır), indexOf() bir parçanın başladığı yeri 0’dan sayarak verir.',
        'Rakamlardan oluşan metin sayı değildir: "128" + 1 metin olarak uzar. Hesap için toInt() ile sayıya çevrilmesi gerekir.',
        'Gelen karakterler alma tamponunda bekler. Serial.available() bekleyen karakter sayısını, readStringUntil(\'\\n\') satır sonuna kadar olan metni verir.',
        'trim() baştaki ve sondaki boşluk ile satır sonunu siler. Karşılaştırma büyük-küçük harfe duyarlıdır: ac ile AC farklı metindir.',
        'Gerçek hatta 9600 baud’da bir karakter 10 bit tutar ve yaklaşık 1 ms sürer.',
      ],
      procedure: [
        'setup() içinde String ad = "Merhaba"; ad += " Dunya"; yaz; ad’ı, uzunluğunu ve ad.indexOf("Dunya") değerini yazdır.',
        'String hiz = "128"; tanımla. Serial.println(hiz + 1); ile Serial.println(hiz.toInt() + 1); çıktılarını yan yana yaz.',
        'Görev 2’nin kodunu yükle; seri monitörün giriş kutusundan ac gönder, LED’in yandığını gör.',
        'LED yanıkken pin 13 ile GND arasına Voltmetre bağla, pin gerilimini ve LED akımını yaz.',
        'AC (büyük harfle) gönder; cevabı kaydet ve LED’in durumunun değişmediğini doğrula.',
        'komut.trim(); satırından sonra komut.toLowerCase(); ekle ve AC komutunu yeniden dene.',
      ],
      expected: [
        BASLIK,
        ['"Merhaba Dunya" uzunluğu', tr('Merhaba Dunya'.length, 0), '13'],
        ['indexOf("Dunya")', tr('Merhaba Dunya'.indexOf('Dunya'), 0), '8'],
        ['hiz + 1 (metin)', '128' + 1, '1281'],
        ['hiz.toInt() + 1 (sayı)', tr(128 + 1, 0), '129'],
        ['ac komutundan sonra pin 13 gerilimi', V(5 - led('red') * R_PIN), '4,68 V'],
        ['AC komutunun cevabı', 'tanınmaz', 'Bilinmeyen komut: AC'],
      ],
      errors: [
        'trim() çağırmamak → komutun sonunda boşluk ya da satır başı karakteri kalırsa “Bilinmeyen komut” gelir → okuduktan hemen sonra trim() uygula.',
        'if (komut = "ac") yazmak → derleyici hata verir ya da koşul anlamsızlaşır → karşılaştırma için == kullan.',
        '"Deger: " + 42 biçiminde metinle sayıyı toplamak → simülatörde doğru görünür, gerçek kartta anlamsız karakterler basar → String(42) ile çevir.',
        'Serial.begin(9600) satırını silmek → ne yazı gelir ne komut gider → setup()’ın ilk satırına geri koy.',
      ],
      questions: [
        '"Merhaba Dunya" için indexOf neden 7 değil de 8 verir?',
        'Pin 13 gerilimi LED yanarken neden tam 5 V değildir?',
        'Komut olarak "hiz 180" gelirse yalnız sayıyı nasıl ayırırsın?',
        'Gerçek hatta 9600 baud ile "kapat" ve satır sonu (6 karakter) kaç ms’de ulaşır?',
        'loop() içinde delay(2000) olsaydı kullanıcı ne fark ederdi?',
      ],
      answers: [
        '"Merhaba" 7 harftir (0–6), 7. indekste boşluk vardır, D harfi 8. indekste başlar.',
        `Pinin yaklaşık 25 Ω iç direnci vardır: ${mA(led('red'))} akım orada ${V(led('red') * R_PIN)} düşürür, geriye ${V(5 - led('red') * R_PIN)} kalır.`,
        'indexOf(\' \') boşluğun yerini verir; komut.substring(yer + 1).toInt() 180 sayısını üretir.',
        `6 karakter × 10 bit / 9600 ≈ ${tr((60 / 9600) * 1000, 1)} ms.`,
        'Komut tamponda bekler, LED en geç 2 s sonra tepki verir. Uzun komutlarda gerçek Uno’nun 64 baytlık tamponu da taşabilir.',
      ],
      extend: [
        '"pwm 120" gibi bir komutla LED parlaklığını ayarla (LED’i PWM’li bir pine, örneğin 9’a taşı).',
        'Kart her komuta “tamam: …” ya da “hata: …” diye cevap versin; iki tarafın anlaşma kuralını (protokol) bir kâğıda yaz.',
      ],
    },
    uses: [
      'Laboratuvar ölçü aletleri: güç kaynağı ve multimetreler seri porttan gelen metin komutlarıyla uzaktan ayarlanır.',
      'GPS ve GSM modülleri: konum ve mesajlar satır satır metin olarak gelir, kart bu satırları parçalar.',
      '3B yazıcı ve CNC: her hareket bir metin satırı olarak gelir, kart içindeki parametreleri ayırır (G-kod).',
    ],
    extend: [
      'Komut sayacı ekle; “durum” yazınca LED’in durumunu ve o ana kadar gelen komut sayısını bildir.',
      'Virgülle ayrılmış "120,45,200" satırını üç sayıya bölüp toplamını yazdıran bir ayrıştırıcı yaz.',
      'Aynı kodu HC-05 ile telefondan kullan (9.1’deki devre) ve satır sonu gelmeyince ne değiştiğini incele.',
    ],
  },

  'l7-millis': {
    lab: {
      aim: 'İki LED’i delay ile ve millis() ile yakıp söndüren iki programın periyotlarını osiloskopla ölçmek; delay’in işleri nasıl birbirine bağladığını sayıyla göstermek.',
      theory: [
        'Başlangıç kodunda bir loop turu 500 + 300 = 800 ms sürer ve her LED turda bir kez durum değiştirir. İki LED’in de periyodu 2 × 800 = 1600 ms olur.',
        'millis() açılıştan beri geçen milisaniyedir. if (simdi - onceki >= aralik) kalıbı beklemez, yalnız “zamanı geldi mi?” diye sorar.',
        'Her LED’in kendi onceki değişkeni olduğundan periyotlar bağımsızdır: kırmızı 2 × 500 ms, yeşil 2 × 300 ms.',
        'Yanıp sönmenin periyodu değiştirme aralığının iki katıdır: bir aralık yanık, bir aralık sönük.',
        `Simülatör her kod satırı (deyim) için 4 µs sayar. Tur sayan kod bir turda 3 deyim işler: saniyede 1 / (3 · 4 µs) tur. Gerçek Uno’da sayı farklıdır.`,
      ],
      procedure: [
        'Osiloskop ekle: CH1 pin 13 (kırmızı), CH2 pin 11 (yeşil), GND kartın GND’si; zaman / bölme 0,5 s.',
        'Başlangıç kodunu çalıştır, iki kanalın periyodunu ölç. Koddaki 500 ve 300 değerleriyle karşılaştır.',
        'Görev 1’in kodunu yükle ve iki periyodu yeniden ölç.',
        'Osiloskopta iki LED’in aynı anda değiştiği anları bul; aralarındaki süreyi yaz.',
        'Yeşilin aralığını 50 ms yap; kırmızının periyodunun değişmediğini doğrula.',
        'Tur/s kodunu yükle, saniyedeki tur sayısını kaydet. Sonra loop() içine delay(1); ekle ve yeni sayıyı yaz.',
      ],
      expected: [
        BASLIK,
        ['Kırmızının periyodu, delay’li kod', ms(2 * (0.5 + 0.3)), '1600 ms'],
        ['Yeşilin periyodu, delay’li kod', ms(2 * (0.5 + 0.3)), '1600 ms'],
        ['Kırmızının periyodu, millis’li kod', ms(2 * 0.5), '1000 ms'],
        ['Yeşilin periyodu, millis’li kod', ms(2 * 0.3), '600 ms'],
        ['Saniyedeki loop turu', tr(1 / (3 * DEYIM), 0), '83332'],
      ],
      errors: [
        'onceki değişkenini güncellemeyi unutmak → ilk aralıktan sonra LED her turda değişir, yarı parlak ve sürekli yanıyor görünür → if bloğunun ilk satırında onceki = simdi; yaz.',
        'onceki’yi int tanımlamak → yaklaşık 32 saniye sonra zamanlama bozulur → unsigned long kullan.',
        'millis kalıbının yanında bir delay bırakmak → iki LED yine birbirini bekler → bütün delay satırlarını kaldır.',
        'İki LED için tek onceki değişkeni kullanmak → kısa aralıklı LED çalışır, uzun aralıklı hiç değişmez → her işe ayrı değişken ver.',
      ],
      questions: [
        'delay’li kodda kırmızının periyodunu 1000 ms yapmak için yeşilin delay değerini 0 yapmak doğru çözüm mü?',
        '500 ve 300 ms aralıklarla değişen iki LED ilk kez kaç ms sonra aynı anda değişir?',
        '1 s’lik bir delay varken butona 200 ms basılırsa program bunu görür mü?',
        'loop() içine delay(1) eklemek saniyedeki tur sayısını neden bu kadar düşürür?',
        'onceki = simdi; yerine onceki += aralik; yazmanın yararı nedir?',
      ],
      answers: [
        'Hayır. Periyot 1000 ms olur ama yeşil de aynı 1000 ms ile değişir; iki iş hâlâ tek zamanlayıcıya bağlıdır.',
        '500 ile 300’ün en küçük ortak katı 1500’dür: ikisi de 1500 ms’de bir aynı anda değişir.',
        'Büyük olasılıkla hayır. delay bitene kadar pin okunmaz; basış delay’in içinde başlayıp biterse iz bırakmaz.',
        'Bir tur yaklaşık 12 µs iken 1000 µs’nin üstüne çıkar; saniyedeki tur 83 bin yerine bine yakın olur. Beklemek, işlemekten çok daha uzun sürer.',
        'Bir tur geç kalınırsa gecikme sonraki aralıklara eklenmez; uzun sürede ortalama periyot tam kalır.',
      ],
      extend: [
        'Sarı LED’i (pin 12) üçüncü bir zamanlayıcıyla 700 ms’de bir değiştir ve üç periyodu birlikte ölç.',
        'Bir zamanlayıcının aralığını yanık ve sönük için farklı yap (100 ms yanık, 900 ms sönük).',
      ],
    },
    uses: [
      'Ev aletleri: ocak bir yandan geri sayarken bir yandan tuşları dinler, ekranı tarar ve buzzer çalar.',
      'Robotlar: motor sürüşü, sensör okuma ve haberleşme her biri kendi aralığıyla aynı döngüde yürür.',
      'Veri kaydediciler: ölçüm 10 s’de bir, ekran 0,5 s’de bir yenilenir; biri ötekini bekletmez.',
    ],
    extend: [
      'Üç LED’in aralıklarını ve son zamanlarını dizilerde tut; tek bir for ile hepsini yöneten küçük bir görev zamanlayıcı yaz.',
      'Butona basılınca LED’i 3 s yakıp söndüren, ama bu sırada diğer LED’i yanıp söndürmeyi sürdüren bir program yaz.',
      'Tur süresini micros() ile ölç; en uzun turu saklayıp saniyede bir yazdır.',
    ],
  },

  'l7-buton': {
    lab: {
      aim: 'Butonun durumunu sayan kod ile basış olayını sayan kodu karşılaştırmak; dahili çekme direncinin pin gerilimini ve debounce süresinin gecikmesini ölçmek.',
      theory: [
        'INPUT_PULLUP pini içeride yaklaşık 35 kΩ ile 5 V’a bağlar: buton bırakılmışken HIGH, basılıyken GND’ye çekildiği için LOW okunur.',
        'Basılıyken dirençten I = 5 V / 35 kΩ akar; çok küçük olduğundan pili ve butonu yormaz.',
        'Durum (basılı) uzun sürer, olay (basılma anı) tek seferliktir. Olay, şimdiki okuma LOW iken önceki okumanın HIGH olmasıyla yakalanır.',
        `Başlangıç kodu her turda sayar. Simülatörde tur yaklaşık 5 deyim × 4 µs = 20 µs sürer; yarım saniyelik basışta on binlerce sayım olur ve int kısa sürede taşar.`,
        'Debounce kodu, okuma 50 ms boyunca aynı kalmadan değişimi kabul etmez; bu yüzden 50 ms’den kısa basışları saymaz.',
      ],
      procedure: [
        'Pin 2 ile GND arasına Voltmetre bağla; buton bırakılmışken ve basılıyken gerilimi yaz.',
        'Başlangıç kodunda butona kısa bir an bas. Seri porttaki sayıyı kaydet; biraz daha uzun basıp sayının eksiye döndüğünü gör.',
        'Görev 1’in kodunu yükle. Butona üç kez bas, sayıyı ve LED’in son durumunu yaz.',
        'Butonu 5 saniye basılı tut; sayının yalnız 1 arttığını doğrula.',
        'Görev 2’nin kodunu yükle. Osiloskopta CH1 pin 2, CH2 pin 13 olsun; basış anı ile LED’in değişmesi arasındaki süreyi ölç.',
        'BEKLE değerini 300 yap; hızlı çift basışların kaçının sayıldığını dene.',
      ],
      expected: [
        BASLIK,
        ['Pin 2 gerilimi, buton bırakılmış', V(5), '5,00 V'],
        ['Buton basılıyken çekme direnci akımı', mA(5 / 35000, 3), '0,143 mA'],
        ['Başlangıç kodunda yarım saniyelik basışın sayımı', tr(0.5 / (5 * DEYIM), 0), '25488'],
        ['Kenar algılayan kodda 3 basış', '3', '3'],
        ['Debounce kodunda basıştan sayıma kadar geçen süre', ms(0.05), '52 ms'],
        ['Debounce kodunda 30 ms’lik basış', 'sayılmaz', 'sayılmaz'],
      ],
      errors: [
        'pinMode(2, INPUT) yazıp dış direnç bağlamamak → pin yüzer, basılmadan sayımlar görülür → INPUT_PULLUP kullan.',
        'onceki = durum; satırını if bloğunun içine koymak → ilk basış sayılır, sonrakiler hiç sayılmaz → satırı if’in dışına, turun sonuna al.',
        'digitalRead(2) == HIGH koşulunu “basılı” sanmak → LED buton bırakılınca tepki verir → INPUT_PULLUP’ta basılı = LOW’dur.',
        'Debounce için delay(50) kullanmak → çalışır ama her basışta öteki işler 50 ms durur → millis() kalıbını kullan.',
      ],
      questions: [
        'Başlangıç kodunda sayının eksiye dönmesi hangi dersteki hatadır, ne zaman olur?',
        'Kenar algılayan kod simülatörde kusursuz çalışıyorsa debounce’a neden gerek var?',
        'BEKLE = 500 yapılsa kullanıcı ne fark eder?',
        'Buton 5 V’a, 10 kΩ direnç GND’ye bağlansaydı hangi kenar aranmalıydı?',
        'Üç basıştan sonra LED neden yanıktır, dört basıştan sonra ne olur?',
      ],
      answers: [
        `7.1’deki int taşması. 32 767 sayıma 32 767 × 20 µs ≈ ${tr(32767 * 5 * DEYIM)} s’de ulaşılır; butonu bundan uzun tutunca sayı −32 768’e sarar.`,
        'Simülatörde buton idealdir, her basış tek temiz geçiştir. Gerçek kontaklar birkaç milisaniye sıçrar ve tek basış iki üç kez sayılabilir.',
        'Basışa yarım saniye geç tepki verilir ve yarım saniyeden kısa basışlar hiç sayılmaz; alet “tuşa basmıyor” gibi görünür.',
        'LOW’dan HIGH’a geçiş, yani yükselen kenar; bu bağlantıda (pull-down) basılı = HIGH’tır.',
        'Her basış LED’i tersine çevirir: tek sayıda basışta yanık, çift sayıda sönüktür. Dördüncü basışta söner.',
      ],
      extend: [
        'Basılı kalma süresini ölç: 1 s’den kısa basışta LED’i çevir, uzun basışta sayacı sıfırla.',
        'Hem basma hem bırakma kenarını seri porta zaman damgasıyla yazdır; aralarındaki farkı oku.',
      ],
    },
    uses: [
      'Asansör ve otomat düğmeleri: kabin, tuşa ne kadar uzun basılırsa basılsın bir kez çağrılır.',
      'Klavyeler: her tuş için birkaç milisaniyelik sıçrama giderme süresi vardır.',
      'Üretim hattında parça sayma: ışık bariyerinin yalnız kesilme kenarı sayılır, parça önünde dursa da sayı artmaz.',
    ],
    extend: [
      'Çift tıklamayı algıla: iki basış arasında 300 ms’den az varsa LED’i yanıp söndürmeye başlat.',
      'İkinci bir buton ekle; biri artırsın, öteki azaltsın. Kenar algılamayı dizilerle tek fonksiyonda topla.',
      'attachInterrupt ile kesmeli bir sürüm yaz ve döngüde delay varken bile basışın kaçmadığını göster.',
    ],
  },

  'l7-durum': {
    lab: {
      aim: 'Trafik ışığını switch ve enum ile kurulmuş bir durum makinesi olarak çalıştırıp her ışığın süresini ölçmek ve tek bir geçiş koşulunu değiştirince çevrimin nasıl değiştiğini hesaplamak.',
      theory: [
        'Durum makinesi her an tek bir durumdadır (KIRMIZI, YESIL, SARI) ve yalnız o durumun geçiş koşuluna bakar.',
        'enum adları 0’dan başlayarak numaralar: KIRMIZI 0, YESIL 1, SARI 2. Amaç sayılar değil, okunur koddur.',
        'Süreli geçiş: duruma girilen an saklanır, millis() - giris istenen süreyi geçince yeni duruma geçilir.',
        'Çevrim süresi durum sürelerinin toplamıdır: 1000 + 1000 + 500 ms.',
        'Bir ışığın yanık kalma oranı kendi süresinin çevrime bölümüdür; sarı için 500 / 2500.',
      ],
      procedure: [
        'Görevin çözümünü yazıp yükle; seri porttaki durum sırasını bir kâğıda not et.',
        'Osiloskop ekle: CH1 pin 13 (kırmızı), CH2 pin 12 (sarı), GND kartın GND’si; zaman / bölme 0,5 s.',
        'Kırmızının yanık kalma süresini ve iki kırmızı başlangıcı arasını ölç.',
        'Sarının yanık kalma süresini ölç, çevrime oranını hesapla.',
        'YESIL durumundaki geçiş koşulunu 3000 yap. Yeni çevrimi önce hesapla, sonra ölç.',
        'KIRMIZI case’inin break satırını sil, seri porttaki sırayı ve ışıkları gözle; sonra geri koy.',
      ],
      expected: [
        BASLIK,
        ['Çevrim süresi (1000 / 1000 / 500)', ms(1 + 1 + 0.5), '2500 ms'],
        ['Kırmızının yanık kalma süresi', ms(1), '1000 ms'],
        ['Sarının yanık kalma süresi', ms(0.5), '500 ms'],
        ['Sarının çevrimdeki payı', yz(0.5 / 2.5, 0), '%20'],
        ['Çevrim süresi, YESIL 3000 ms iken', ms(1 + 3 + 0.5), '4500 ms'],
      ],
      errors: [
        'durum değişkenini loop() içinde tanımlamak → ışık hep kırmızıda kalır → değişkeni fonksiyonların dışına al.',
        'Geçişte giris = millis(); satırını unutmak → ilk geçişten sonra durumlar art arda atlanır, LED’ler titrer → geçişi gec() gibi tek fonksiyonda yap.',
        'break unutmak → seri portta iki durum adı art arda gelir, aradaki ışık hiç görünmez → her case’i break; ile bitir.',
        'Yeni duruma geçerken eski ışığı söndürmemek → kırmızı ve yeşil birlikte yanar → her durumda üç pinin de değerini yaz.',
      ],
      questions: [
        'Bu ışıkla dakikada kaç tam çevrim olur? YESIL 3000 ms iken kaç olur?',
        'delay ile yazılmış bir trafik ışığına yaya butonu eklemek neden zordur?',
        'switch (durum) içinde aynı turda iki case çalışabilir mi?',
        'Gerçek kavşaklarda iki yönün de kırmızı olduğu kısa süre bu makineye nasıl eklenir?',
        'Durumları 0, 1, 2 diye sayılarla yazmak çalışır mı, enum’un yararı nedir?',
      ],
      answers: [
        `60 / 2,5 = ${tr(60 / 2.5, 0)} çevrim. YESIL 3 s iken 60 / 4,5 ≈ ${tr(60 / 4.5, 1)} çevrim.`,
        'delay sırasında buton okunmaz; basış saniyelerce fark edilmez. Durum makinesinde loop() sürekli döndüğü için buton her turda okunabilir.',
        'Yalnız break unutulursa. Doğru yazılmış switch’te turda bir case çalışır; geçiş olsa bile yeni durumun kodu bir sonraki turda işler.',
        'SARI’dan sonra BEKLE adlı dördüncü bir durum tanımlanır; bütün yönler kırmızıdır ve 1–2 s sonra karşı yönün yeşiline geçilir.',
        'Çalışır, çünkü enum da arkada sayıdır. Ama durum == 2 satırını okuyan ne demek istendiğini bilmez; durum == SARI kendini açıklar.',
      ],
      extend: [
        'GECE durumu ekle: sarı 500 ms aralıkla yanıp sönsün; seri porttan gelen “gece” komutuyla girilsin.',
        'Sarının süresini 200 ms yap, sarının payını yeniden hesapla ve osiloskopta doğrula.',
      ],
    },
    uses: [
      'Çamaşır ve bulaşık makineleri: su al, yıka, durula, sık adımları ve kapak-seviye koşulları.',
      'Asansör kumandası: duruyor, yukarı, aşağı, kapı açık durumları ve aralarındaki güvenlik koşulları.',
      'Haberleşme protokolleri: bağlantı kuruluyor, bağlı, zaman aşımı gibi durumlar aynı kalıpla yazılır.',
    ],
    extend: [
      'Pin 2’ye buton ekle; YESIL’deyken basılırsa en geç 2 s içinde SARI’ya geçen bir yaya geçidi kur.',
      'Süreleri durum numarasıyla erişilen bir dizide tut (sure[durum]) ve switch’i kısalt.',
      'İki yönlü kavşak yap: altı LED, dört durum. Önce geçiş tablosunu çiz, sonra kodla.',
    ],
  },

  'l7-sensor': {
    lab: {
      aim: 'Potansiyometreden gelen ham okumayı ortalama, yüzde ve PWM değerine çevirmek; her basamağın sonucunu hesapla ve LED’in ortalama akımıyla karşılaştırmak.',
      theory: [
        'analogRead 0–5 V aralığını 0–1023’e çevirir; bir basamak 5 V / 1023 ≈ 4,9 mV’tur.',
        'N okumanın ortalaması rastgele gürültüyü yaklaşık √N kat azaltır: 10 okumada yaklaşık 3 kat. Bedeli, okumaların aldığı süredir.',
        'map(x, 0, 1023, 0, 100) doğru orantıyla yeni aralığa geçirir; tam sayı hesabı yaptığı için ondalığı atar.',
        'analogWrite(9, p) çıkışı p / 255 oranında yüksek tutar. LED’in ortalama akımı, sürekli yandığı akımın bu oranla çarpımıdır.',
        'Bir turun süresi 10 × 2 ms okuma + 150 ms bekleme = 170 ms’dir.',
      ],
      procedure: [
        'Görevin kodunu yükle, potu %60’a getir. Seri porttan Ort ve Yuzde değerlerini yaz.',
        'Kartı seçip pin 9’un doluluk oranını oku; parlaklik / 255 ile karşılaştır.',
        'LED’i seç, ortalama akımını yaz.',
        'Potu %100’e getir ve LED akımını yeniden oku; %60’taki akımın buna oranını bul.',
        'On saniyede gelen satırları say; bir turun süresini hesapla.',
        'N’yi 50 yap. Yeni tur süresini önce hesapla, sonra satır sayarak denetle.',
      ],
      expected: [
        BASLIK,
        ['Ort (pot %60)', tr(adc(5 * 0.6), 0), '614'],
        ['Yuzde (pot %60)', tr(map(adc(5 * 0.6), 0, 1023, 0, 100), 0), '60'],
        ['Pin 9 doluluk oranı (pot %60)', yz(map(adc(5 * 0.6), 0, 1023, 0, 255) / 255), '%60,0'],
        ['LED’in ortalama akımı (pot %60)', mA((led('white') * map(adc(5 * 0.6), 0, 1023, 0, 255)) / 255, 2), '4,77 mA'],
        ['Bir turun süresi', ms(10 * 0.002 + 0.15), '170 ms'],
      ],
      errors: [
        'toplam’ı int tanımlamak → N büyütülünce (ör. 50) sonuç eksiye döner → long kullan.',
        'toplam’ı loop() yerine global tanımlayıp sıfırlamamak → Ort her turda büyür → toplam’ı her turun başında 0 yap.',
        'analogWrite’a 0–1023 değerini doğrudan vermek → LED pot dönerken birkaç kez baştan parlar → önce map ile 0–255’e indir.',
        'LED’i PWM’siz bir pine (ör. 8) taşımak → yalnız yanık ya da sönük olur, kısılmaz → 3, 5, 6, 9, 10, 11 pinlerinden birini kullan.',
      ],
      questions: [
        'Simülatörde N = 1 ile N = 10 aynı sonucu veriyor. Bu, ortalamanın gereksiz olduğunu gösterir mi?',
        'Gürültüyü 5 kat azaltmak için kaç okuma gerekir, okumalar bu kodda kaç ms sürer?',
        'int toplam ile en çok kaç tam ölçekli (1023) okuma toplanabilir?',
        'Yüzdeyi iki ondalıkla görmek istersen map yerine ne yazarsın?',
        'Potu çevirince LED’in yarım saniyeden geç tepki vermesini istemiyorsun. N en çok kaç olabilir? (okuma arası 2 ms, bekleme 150 ms)',
      ],
      answers: [
        'Hayır. Simülatörde ADC gürültüsü modellenmez, her okuma aynıdır. Gerçek devrede tek okuma birkaç basamak oynar, ortalama durulur.',
        '5² = 25 okuma; okuma başına 2 ms bekleme ile 25 × 2 = 50 ms.',
        `32 767 / 1023 ≈ ${tr(32767 / 1023, 0)} okuma; 33. okumada int taşar.`,
        'float yuzde = ort * 100.0 / 1023; ve Serial.println(yuzde); — ondalıklı bölme küsuratı korur.',
        '(500 − 150) / 2 = 175 okuma.',
      ],
      extend: [
        'Çıkış aralığını ters çevir (map(ort, 0, 1023, 255, 0)) ve LED’in pot arttıkça kısıldığını ölç.',
        'On okumanın en büyüğünü ve en küçüğünü de bul; farkı “gürültü” diye yazdır.',
      ],
    },
    uses: [
      'Banyo tartısı ve mutfak terazisi: yük hücresinin titreyen okuması ortalanıp gösterilir.',
      'Telefon ekranının parlaklığı: ışık sensörü okuması yumuşatılır, sonra PWM ile arka ışığa uygulanır.',
      'Gaz pedalı ve joystick: konum potunun değeri 0–100’e çevrilip motor sürücüsüne verilir.',
    ],
    extend: [
      'Kayan (üstel) ortalama yaz: ort = 0,9 · ort + 0,1 · yeni. Bekleme yapmadan ne kadar yumuşattığını seri çizimle karşılaştır.',
      'Parlaklığı gözün algısına uydur: parlaklik yerine (oran²) · 255 yaz ve yarım konumda iki kodu kıyasla.',
      'LED’in yerine servo bağla; aynı zincirin son basamağını 0–180° açıya çevir.',
    ],
  },

  'l7-proje': {
    lab: {
      aim: 'Potla taklit edilen bir termostatın açma ve kapama noktalarını iki yönde tarayarak bulmak ve aradaki ölü bandın genişliğini derece cinsinden göstermek.',
      theory: [
        'Pot 0–1023 okuması map ile 0–40 °C’ye çevrilir: sıcaklık = okuma · 40 / 1023, ondalığı atılır. Bir derece yaklaşık 25,6 okuma basamağıdır.',
        'Tek eşikli termostat, ölçüm eşiğin çevresinde oynadıkça ısıtıcıyı durmadan açıp kapatır.',
        'Histerezis iki eşik kullanır: 20’nin altında aç, 22’nin üstünde kapat, arada önceki durumu koru. Aynı sıcaklıkta sonuç, oraya nereden gelindiğine bağlıdır.',
        'Sıcaklık tam sayı olduğundan “22’nin üstü” ilk kez 23 okununca sağlanır: okuma ≥ 23 · 1023 / 40.',
        '“20’nin altı” 19 okununca sağlanır: okuma < 20 · 1023 / 40.',
      ],
      procedure: [
        'Çözüm kodunu yükle. Potu %70’e getir, sıcaklığı ve ısıtıcının durumunu yaz.',
        'Potu %40’a indirip ısıtıcının açıldığını gör.',
        'Yükselerek tara: %45’ten başla, potu birer birer artır; ısıtıcının kapandığı ilk konumu kaydet.',
        'Alçalarak tara: aynı konumdan birer birer azalt; ısıtıcının açıldığı ilk konumu kaydet.',
        'İki konumun farkını dereceye çevir ve ölü bantla karşılaştır.',
        'else if (sicaklik > UST) satırını düz else yap (tek eşik) ve potu %49 ile %51 arasında gezdir; ısıtıcının kaç kez açılıp kapandığını say.',
      ],
      expected: [
        BASLIK,
        ['Pot %70’te yazılan sıcaklık', `${map(adc(5 * 0.7), 0, 1023, 0, 40)} °C`, '27 °C'],
        ['Isıtıcının kapandığı konum (yükselirken)', yz(23 / 40), '%58'],
        ['Isıtıcının açıldığı konum (alçalırken)', yz(20 / 40), '%50'],
        ['İki konum arasındaki fark', B(23 - 20, 1, '°C'), '3,2 °C'],
        ['Pot %54’te ısıtıcı', 'önceki duruma bağlı', 'önceki duruma bağlı'],
      ],
      errors: [
        'İkinci koşulu düz else yapmak → ölü bant kaybolur, eşikte LED titrer → else if (sicaklik > UST) yaz.',
        'isitici değişkenini loop() içinde tanımlamak → ölü banttayken ısıtıcı hep kapanır → durum değişkenini global yap.',
        'Eşikleri ters kullanmak (22’nin üstünde aç) → sıcakta çalışır, soğukta durur → iki uç konumu (%10 ve %90) elle dene.',
        'map aralıklarını 0–255 vermek → sıcaklık dört kat büyük okunur → analogRead aralığı 0–1023’tür.',
      ],
      questions: [
        'Eşikler 20 ve 22 iken iki konum arasındaki fark neden 2 değil, 3 °C’ye yakın çıkar?',
        'Pot %54’te iken ısıtıcının durumunu kesin söyleyebilir misin?',
        'Bandı 1 °C’den 5 °C’ye çıkarmanın bir yararını ve bir zararını söyle.',
        'Arduino pini gerçek bir ısıtıcıyı neden doğrudan süremez, araya ne konur?',
        'Sıcaklığı ondalıklı (float) hesaplasaydın kapanma konumu nereye kayardı?',
      ],
      answers: [
        'Koşul “22’den büyük” ve sıcaklık tam sayı: kapanma ancak 23 okununca olur. Açılma 20’nin hemen altındadır; aralık 23 − 20 = 3 °C’dir. Pot %1’lik adımla değiştiği için ölçüm 3,2 °C çıkar.',
        'Hayır. %54 yaklaşık 21 °C’dir ve ölü banttadır; soğuktan gelindiyse açık, sıcaktan gelindiyse kapalıdır.',
        'Yararı: röle seyrek anahtarlanır, ömrü uzar. Zararı: oda sıcaklığı 5 °C’lik bir aralıkta dalgalanır.',
        'Pin 5 V’ta en çok yaklaşık 20–40 mA verir; ısıtıcı amperler ister. Araya transistör, röle ya da SSR konur.',
        `22,0 °C’nin hemen üstüne: 22 / 40 = ${yz(22 / 40)} konumuna. Band da tam 2 °C olurdu.`,
      ],
      extend: [
        'Anahtarlama sayacı ekle; potu ileri geri gezdirip histerezisli ve tek eşikli kodun sayılarını karşılaştır.',
        'Isıtıcı durum değiştirdiğinde millis() ile birlikte yazdır; açık kalma sürelerini hesapla.',
      ],
    },
    uses: [
      'Buzdolabı ve kombi termostatı: kompresör ya da brülör dakikada onlarca kez değil, seyrek anahtarlanır.',
      'Su deposu pompası: alt seviyede açılır, üst seviyede kapanır; ikisi arasında durumunu korur.',
      'Akü koruma devreleri: yük belli gerilimin altında kesilir, akü biraz toparlanınca değil, yeterince dolunca yeniden açılır.',
    ],
    extend: [
      'Potun yerine LM35 bağla ve gerçek sıcaklıkla çalışan sürümü yap (okuma · 500.0 / 1023).',
      'İkinci bir potla hedef sıcaklığı ayarlanabilir yap; bandı hedefin ±1 °C’si olarak hesapla.',
      'Isıtıcı LED’inin yerine röle modülü ekle ve 12 V’luk bir lambayı sür; röle modülünün aktif-LOW olduğunu unutma.',
    ],
  },
};

// ================================================================== Seviye 8 — Sensörler ve modüller

/** Simülatördeki LDR: R = 10 kΩ · (lüks / 10)^−0,8 */
const ldrOhm = (lx) => 10000 * (lx / 10) ** -0.8;
/** LDR üstte, 10 kΩ altta, 5 V */
const ldrV = (lx) => (5 * 10000) / (10000 + ldrOhm(lx));
/** Okumanın belli bir sayıya düştüğü aydınlık (lx) */
const ldrEsik = (okuma) => 10 * ((10000 * (1023 / okuma - 1)) / 10000) ** (-1 / 0.8);
/** Simülatördeki MQ-2 eğrisi: gerilim oranı 0,08 + 0,85·√((ppm − 200) / 9800) */
const mqOran = (ppm) => 0.08 + 0.85 * Math.sqrt((ppm - 200) / 9800);
const mqPpm = (okuma) => 200 + 9800 * ((okuma / 1023 - 0.08) / 0.85) ** 2;
const FAN = (v) => (v - 3.5 + 0.02 * v) / 80; // A — simülatördeki 12 V fan

const L8 = {
  'l8-mesafe': {
    lab: {
      aim: 'HC-SR04’ün yankı süresini 10 ve 40 cm’de seri porttan okuyup ses hızından hesaplanan süreyle karşılaştırmak; mesafe kısaldıkça bip aralığının nasıl kısaldığını ölçmek.',
      theory: [
        'Ses havada yaklaşık 343 m/s = 0,0343 cm/µs hızla gider. Ölçülen süre gidiş ve dönüşü kapsar: t = 2d / v ≈ 58,3 µs · d (cm). Koddaki 58 sayısı buradan gelir.',
        'pulseIn(ECHO, HIGH) darbenin kaç mikrosaniye sürdüğünü verir; süreyi 58’e bölmek santimetreyi verir. İki long bölündüğü için ondalık atılır.',
        'Bip aralığı map(cm, 0, 100, 40, 600) ile bulunur: 0 cm’de 40 ms, 100 cm’de 600 ms, arası doğru orantılı.',
        'Pin 13 (LED) ve buzzer her turda bir kez sürülür; bir turun süresi bekleme ile yankı süresinin toplamıdır.',
        'Simülatörde ECHO darbesi osiloskopta görünmez; süreyi pulseIn’in verdiği sayıdan okursun. Ses hızının sıcaklıkla değişmesi de modellenmez.',
      ],
      procedure: [
        'mesafeOlc() içinde return satırından önce Serial.print("Sure: "); Serial.println(sure); ekle ve kodu yükle.',
        'HC-SR04’ü seç, engel mesafesini 40 cm yap. Sure ve Mesafe değerlerini yaz.',
        'Osiloskop ekle: CH1 pin 13, GND kartın GND’si, zaman / bölme 100 ms. Pinin iki yükselişi arasındaki süreyi (bip aralığı) ölç.',
        'Mesafeyi 10 cm yapıp aynı üç ölçümü yinele.',
        'Mesafeyi 10 cm’lik adımlarla 100 cm’ye kadar değiştir; mesafe–bip aralığı grafiğini kâğıda çiz.',
        'Mesafeyi 120 cm yap; bipin neden kesildiğini koddan bul.',
      ],
      expected: [
        BASLIK,
        ['Yankı süresi, engel 40 cm', B((2 * 40) / 0.0343, 0, 'µs'), '2328 µs'],
        ['Yankı süresi, engel 10 cm', B((2 * 10) / 0.0343, 0, 'µs'), '582 µs'],
        ['Seri porttaki mesafe, engel 40 cm', B(Math.trunc((2 * 40) / 0.0343 / 58), 0, 'cm'), '40 cm'],
        ['Bip aralığı, engel 40 cm', ms(map(40, 0, 100, 40, 600) / 1000 + (2 * 40) / 34300, 1), '266 ms'],
        ['Bip aralığı, engel 10 cm', ms(map(10, 0, 100, 40, 600) / 1000 + (2 * 10) / 34300, 1), '96,5 ms'],
      ],
      errors: [
        'TRIG ile ECHO kablolarını yer değiştirmek → pulseIn 0 döner, ekranda Mesafe: 0 cm kalır → TRIG’i 9’a, ECHO’yu 10’a tak.',
        'Süreyi 58 yerine 29’a bölmek → bütün mesafeler iki kat büyük çıkar → gidiş ve dönüş birlikte ölçülür, 58 kullan.',
        'cm > 0 koşulunu kaldırmak → yankı gelmediğinde (0) alarm en hızlı bipine geçer → 0’ı “ölçüm yok” diye ayrı ele al.',
        'LED’i ters bağlamak → pin 13 yükseldiği halde LED yanmaz → anodu (uzun bacak) dirence çevir.',
        'Sensörün VCC ucunu 3,3 V’a bağlamak → okuma gelmez ya da kararsız olur → HC-SR04’ü 5 V’tan besle.',
      ],
      questions: [
        'Ölçülen süre neden ikiye bölünmeden mesafeye çevrilemez?',
        '0 °C’de ses hızı 331 m/s’dir. Program aynı 58 ile 40 cm’lik mesafeyi kaç cm gösterir?',
        '4 metreye kadar ölçen sensörde iki ölçüm arasında neden en az 25 ms, pratikte 60 ms bırakılır?',
        'Bip aralığı 320 ms ölçüldü. Engel yaklaşık kaç cm uzaktadır?',
        '1 mm’lik mesafe değişimi yankı süresini ne kadar değiştirir? pulseIn bunu ayırt edebilir mi?',
      ],
      answers: [
        'Ses engele gidip geri döner; süre, mesafenin iki katı yol içindir.',
        `Süre 80 / 0,0331 ≈ ${tr(80 / 0.0331, 0)} µs; ${tr(80 / 0.0331, 0)} / 58 ≈ ${tr(80 / 0.0331 / 58, 1)} cm. Soğukta ses yavaşladığı için hedef olduğundan uzak görünür.`,
        `4 m’lik yankı 800 / 0,0343 ≈ ${tr(800 / 34.3, 0)} ms sürer. Geç gelen yankı yeni ölçüme karışmasın diye pay bırakılır.`,
        `map tersine çevrilir: (320 − 40) / 5,6 = ${tr((320 - 40) / 5.6, 0)} cm.`,
        `2 mm’lik ek yol 0,2 / 0,0343 ≈ ${tr(0.2 / 0.0343, 1)} µs’dir. Uno’da pulseIn birkaç µs çözünürlüklüdür; sınırda ayırt edilir ama gürültü bundan büyüktür.`,
      ],
      extend: [
        'Süreyi float ile 58.0’a bölüp bir ondalıkla yazdır; tam sayı bölmenin ne kadar bilgi attığını gör.',
        'Beş ölçümün ortancasını alan bir fonksiyon yaz ve bip aralığını onunla hesapla.',
      ],
    },
    uses: [
      'Otomobil park sensörleri: tampondaki ultrasonik algılayıcılar yaklaşma uyarısını aynı yöntemle üretir.',
      'Depo ve silo seviye ölçümü: tepeye konan sensör sıvı ya da tahıl yüzeyine uzaklığı ölçer, içine değmez.',
      'Temizlik robotları ve otomatik kapılar: önlerindeki engeli ya da kişiyi dokunmadan fark eder.',
    ],
    extend: [
      'LM35 ekle ve ses hızını v = 331 + 0,6 · T ile düzelt; 0 °C ile 40 °C arasındaki farkı tabloya dök.',
      'Buzzer’ın sesini de mesafeye bağla: yaklaştıkça hem sık hem ince bip.',
      'Mesafeyi LCD’de göster ve son 10 ölçümün en küçüğünü alt satıra yaz.',
    ],
  },

  'l8-sicaklik': {
    lab: {
      aim: 'Aynı sıcaklığı bir analog (LM35) ve bir dijital (DHT11) sensörle okuyup ADC basamağından doğan farkı ölçmek ve hangi işte hangisinin uygun olduğuna sayıyla karar vermek.',
      theory: [
        'LM35’in çıkışı derece başına 10 mV’tur: V_out = 0,01 · T. Kart bu gerilimi ADC ile sayıya, program sayıyı dereceye çevirir.',
        'Uno’nun ADC’si 5 V’u 1023 basamağa böler: bir basamak 4,89 mV, yani LM35 için yaklaşık 0,49 °C. Okuma bu basamaklardan birine yuvarlanır.',
        'DHT11 içinde kendi ADC’si vardır; sonucu tek telden sayı olarak yollar. Bu yüzden Arduino’da yuvarlama olmaz ama sensörün kendi doğruluğu ±2 °C dolayındadır.',
        'DHT11 saniyede en çok bir ölçüm verir; LM35 her analogRead’de okunabilir.',
      ],
      procedure: [
        'LM35’i ve DHT11’i 40 °C yap; seri porttaki iki sıcaklığı yan yana yaz.',
        'LM35’in Vout ucu ile GND arasına Voltmetre bağla, gerilimi oku.',
        'loop() başına Serial.println(analogRead(A0)); ekle; ham okumayı kaydet ve gerilimden hesapladığınla karşılaştır.',
        'LM35’i 40’tan 45 °C’ye birer derece artır; her adımda yazılan değeri ve gerçek değerden farkını tabloya geç.',
        'DHT11’in nemini değiştir, LM35 satırının değişmediğini gör.',
        'DHT11’in DATA kablosunu çıkar ve seri portta ne yazdığını kaydet; sonra geri tak.',
      ],
      expected: [
        BASLIK,
        ['LM35 çıkışı, 40 °C', V(0.01 * 40, 3), '0,400 V'],
        ['analogRead(A0), 40 °C', tr(adc(0.4), 0), '82'],
        ['LM35 satırında yazılan sıcaklık', B((adc(0.4) * 500) / 1023, 2, '°C'), '40,08 °C'],
        ['DHT satırında yazılan sıcaklık', B(40, 2, '°C'), '40,00 °C'],
        ['Bir derecelik artışta LM35 okumasının artışı', tr(adc(0.41) - adc(0.4), 0), '2'],
      ],
      errors: [
        'Formülde 500.0 yerine 100 yazmak → sıcaklık beşte birine düşer → 5 V · 100 °C/V = 500 olduğunu hatırla.',
        'LM35’i dijital pine bağlamak → analogRead başka bir pini okur, saçma değerler gelir → Vout’u A0’a tak.',
        'DHT11’in DATA ucunu boşta bırakmak → ekranda nan (sayı değil) yazar → kabloyu pin 2’ye tak, kodda isnan(t) ile denetle.'.replace('nan (sayı değil)', '“sayı değil” işareti'),
        'DHT nesnesinde yanlış model seçmek (DHT22) → gerçek kartta anlamsız değer okunur → DHT dht(2, DHT11) ile parçanın modelini eşleştir.',
      ],
      questions: [
        'LM35 neden tam 40,00 °C yerine 40,08 °C gösteriyor?',
        'ADC’nin referans gerilimi 5 V yerine 1,1 V yapılırsa bir basamak kaç °C’ye karşılık gelir?',
        'Bu devreyle 150 °C’lik bir fırın ölçülebilir mi? Hangi sensörle?',
        'Uzun bir kabloda LM35’in sinyaline 10 mV gürültü karışırsa sıcaklık ne kadar kayar? DHT11’de aynı gürültü ne yapar?',
        'Gerçek bir Uno’da okuma * 500 / 1023 işlemini int ile yapmak 40 °C’de neden bozulur?',
      ],
      answers: [
        `0,40 V, ${tr((0.4 / 5) * 1023, 2)}’inci basamağa düşer ama ADC tam sayı verir: 82. 82 · 500 / 1023 = 40,08 °C.`,
        `1,1 V / 1023 ≈ 1,08 mV; 10 mV/°C ile ≈ ${tr(1.1 / 1023 / 0.01, 2)} °C. Buna karşılık en çok 110 °C ölçülebilir.`,
        'LM35 ile evet: çıkışı 1,5 V olur, 5 V’luk aralığa sığar ve parça 150 °C’ye kadar çalışır. DHT11 en çok 50 °C ölçer.',
        '10 mV tam 1 °C’lik kaymadır. DHT11’in verisi sayıdır; gürültü ya hiç etkilemez ya da paketi bozar ve denetim baytı bunu yakalar.',
        '82 · 500 = 41 000, 16 bitlik int’in 32 767 sınırını aşar ve sonuç eksiye döner. 500.0 yazmak hesabı float yapar.',
      ],
      extend: [
        'On LM35 okumasının ortalamasını al; gerçek kartta gürültünün nasıl azalacağını tartış.',
        'İki sensörün farkını hesaplayıp 3 °C’den büyükse “sensörleri kontrol et” yazdır.',
      ],
    },
    uses: [
      'Seralar ve kuluçka makineleri: sıcaklık ve nem birlikte izlenir, dijital sensör tek kabloyla yeter.',
      'Güç kaynağı ve yükselteç soğutucuları: LM35 metale temas ettirilir, fan sıcaklığa göre açılır.',
      'Soğuk zincir takibi: ilaç ve gıda taşımasında sıcaklık sürekli kaydedilir.',
    ],
    extend: [
      'Çiğ noktasını T ve nemden yaklaşık olarak hesapla (T − (100 − nem) / 5) ve cam buğulanma uyarısı ver.',
      'DHT11’i Özellikler’den DHT22 yap, kodu uyarla ve çözünürlük farkını karşılaştır.',
      'Son 60 saniyenin en yüksek ve en düşük sıcaklığını tutan bir “min–maks” termometresi yaz.',
    ],
  },

  'l8-hareket': {
    lab: {
      aim: 'LDR bölücünün A0 gerilimini iki aydınlıkta ölçmek, lambanın gece sayılmaya başladığı aydınlık eşiğini taramayla bulmak ve PIR’ın bekleme süresini kronometrelemek.',
      theory: [
        'LDR ışık arttıkça direnci düşen bir parçadır. Simülatörde R = 10 kΩ · (lüks / 10)^−0,8 bağıntısıyla değişir; gerçek LDR’lerde değer parçadan parçaya farklıdır.',
        'LDR üstte, 10 kΩ altta olduğundan A0 gerilimi 5 · 10 kΩ / (10 kΩ + R_LDR)’dir: aydınlıkta büyür, karanlıkta küçülür.',
        'Kodun eşiği 500’dür. 500 okunduğunda R_LDR = 10 kΩ · (1023 / 500 − 1) olur; formül ters çevrilince eşik aydınlığı bulunur.',
        'PIR ısı yayan bir cismin hareketini algılar. Hareket kesilince çıkışı tutma süresi kadar daha HIGH kalır, böylece lamba her adımda sönmez.',
        'PIR modülünün çıkışı 3,3 V’tur; Uno 3 V’un üstünü HIGH saydığı için doğrudan okuyabilir.',
      ],
      procedure: [
        'LDR’yi 100 lüks yap; A0 gerilimini Voltmetre ile, Isik değerini seri porttan oku. Aynısını 5 lükste yap.',
        'Kod görevinin çözümünü yükle, PIR’da hareketi oluştur ve ışığı 5 lüksten başlayıp yavaşça artır; lambanın söndüğü ilk aydınlığı kaydet.',
        'O sınırdaki okumanın 500’e yakın olduğunu doğrula.',
        'PIR’ın OUT ucunun gerilimini hareket varken ölç.',
        'Tutma süresini 5 s yap, ışığı 5 lükse al, hareketi durdur; lambanın sönmesine kadar geçen süreyi ölç.',
        'Hareket yokken ışığı 5 lükse indir ve lambanın yanmadığını doğrula; dört durumu bir tabloda topla.',
      ],
      expected: [
        BASLIK,
        ['A0 gerilimi, 100 lx', V(ldrV(100)), '4,32 V'],
        ['Isik okuması, 5 lx', tr(adc(ldrV(5)), 0), '373'],
        ['Lambanın söndüğü aydınlık', B(ldrEsik(500), 1, 'lx'), '9,5 lx'],
        ['PIR çıkışı, hareket varken', V(3.3), '3,30 V'],
        ['Hareket bitince lambanın yanık kaldığı süre', B(5, 1, 's'), '5,1 s'],
      ],
      errors: [
        'LDR ile 10 kΩ’u yer değiştirmek → okuma karanlıkta büyür, lamba gündüz yanar → LDR’nin bir ucu 5 V’a, 10 kΩ GND’ye gitmeli.',
        '&& yerine || yazmak → lamba gündüz hareketle de, gece hareketsiz de yanar → iki koşul birlikte istenir, && kullan.',
        'PIR’a hareket verip hemen ardından lambanın sönmesini beklemek → lamba yanık kalır, arıza sanılır → tutma süresinin dolmasını bekle.',
        'Gerçek modülde açılıştan hemen sonra denemek → ilk dakikada kendiliğinden tetiklenir → PIR’ın alışması için 30–60 s ver.',
      ],
      questions: [
        '10 kΩ yerine 47 kΩ kullanılsaydı eşik aydınlığı artar mıydı, azalır mıydı?',
        'Ölçülen bekleme neden 5 saniyeden biraz uzun?',
        'Lamba LDR’nin üstüne ışık tutuyorsa ne olur, nasıl önlenir?',
        'PIR 3,3 V verirken okuma neden HIGH çıkar? 2 V verseydi güvenle okunur muydu?',
        '300 lüks bir çalışma odası, 1 lüks altı dolunay ışığıdır. 500 eşiği gece lambası için uygun mu?',
      ],
      answers: [
        `Azalırdı. 500 için R_LDR = 47 kΩ · 1,046 ≈ 49 kΩ gerekir; LDR bu değere yaklaşık ${tr(10 * ((47000 * (1023 / 500 - 1)) / 10000) ** (-1 / 0.8), 1)} lükste ulaşır.`,
        'Program pini 200 ms’de bir okur; PIR LOW’a indikten sonra lambanın sönmesi bir tur kadar gecikebilir.',
        'Lamba yanınca ortam “aydınlık” olur ve lamba söner, sonra yeniden yanar: titreşim. LDR lambadan gizlenir ya da lamba yanarken ışık okunmaz.',
        'Uno’da HIGH eşiği beslemenin yaklaşık 0,6 katıdır, 3,3 V bunun üstündedir. 2 V belirsiz bölgededir, güvenilmez.',
        `Uygun: eşik yaklaşık ${tr(ldrEsik(500), 1)} lükstür. Çalışma odası çok üstünde, ay ışığı çok altındadır.`,
      ],
      extend: [
        'Eşiği 700 yap; yeni eşik aydınlığını formülle bul ve tarayarak doğrula.',
        'Lambayı açık tutma süresini PIR’dan bağımsız yap: son hareketten sonra millis() ile 10 s say.',
      ],
    },
    uses: [
      'Apartman merdiven aydınlatması: hareket ve karanlık birlikte aranır, gündüz boşuna yanmaz.',
      'Güvenlik kameraları ve alarm panelleri: PIR hareketi görünce kayıt başlar.',
      'Akıllı bina enerji tasarrufu: boş toplantı odasının ışığı ve kliması kapatılır.',
    ],
    extend: [
      'Parlaklığı karanlığa göre ayarla: LED’i PWM’li pine al, okuma küçüldükçe analogWrite değerini büyüt.',
      'Gece içindeki hareket sayısını tutup seri porttan rapor ver; her olaya zaman damgası ekle.',
      'LED yerine röle modülü ve 12 V lamba bağla (12.2’deki devre) ve aynı kodu ona uyarla.',
    ],
  },

  'l8-lcd': {
    lab: {
      aim: '16×2 I2C ekrana sıcaklık ve nem yazdıran devrede satır düzenini, ekranın çektiği akımı ve yanlış adresin belirtisini incelemek.',
      theory: [
        'Ekranın arkasındaki I2C kartı dört kabloyla çalışır: GND, VCC, SDA (A4), SCL (A5). Kart, konuşacağı aygıtı adresiyle çağırır; bu modülde adres 0x27 ya da 0x3F olur.',
        'setCursor(sütun, satır) imleci koyar; sayma 0’dan başlar. Her satır 16 karakterlik yer tutar, fazlası görünmez.',
        'lcd.clear() ekranı siler. Döngü saniyede bir yenilediği için yeni ölçüm en geç bir saniye sonra görünür.',
        '(int)t dönüşümü ondalığı atar ve satırı kısaltır: "Sicaklik: 35 C" 14 karakterdir.',
        'Arka ışık açıkken ekran yaklaşık 25 mA çeker; DHT11 ile birlikte kartın 5 V hattına yaklaşık 26 mA biner.',
      ],
      procedure: [
        'LCD’yi seç, çektiği akımı oku. Kartı seçip toplam akımı oku; farkı hangi parçanın çektiğini bul.',
        'DHT11’in sıcaklığını 35 °C yap; ekran yenilenince üst satırı aynen yaz ve karakterlerini say.',
        'Koddaki (int) dönüşümünü kaldırıp lcd.print(t); yaz. Satırın kaç karaktere uzadığını say, sonra geri al.',
        'Kod görevini yap; nemi 48’den 75’e çıkarıp alt satırın değişimini izle.',
        'LCD’nin I2C adresini Özellikler’den 0x3F yap, kodu değiştirme. Ekranda ne kaldığını ve akımın değişip değişmediğini kaydet.',
        'Kodda da adresi 0x3F yapıp ekranı geri getir.',
      ],
      expected: [
        BASLIK,
        ['LCD’nin çektiği akım (arka ışık açık)', B(25, 1, 'mA'), '25,0 mA'],
        ['Kartın verdiği toplam akım', B(25 + 1, 1, 'mA'), '26,0 mA'],
        ['Üst satır, 35 °C', 'Sicaklik: 35 C', 'Sicaklik: 35 C'],
        ['Üst satırdaki karakter sayısı', tr('Sicaklik: 35 C'.length, 0), '14'],
        ['Adres uyuşmazken ekran', 'boş', 'boş'],
      ],
      errors: [
        'setCursor(satır, sütun) sırasını karıştırmak → ikinci satıra gitmesi gereken yazı ilk satırın içine biner → önce sütun, sonra satır yaz.',
        'lcd.init() ya da lcd.backlight() satırını atlamak → ekran karanlık kalır → setup() içinde ikisini de çağır.',
        'SDA ile SCL’yi ters takmak → ışık yanar ama yazı gelmez → SDA A4’e, SCL A5’e gider.',
        'lcd.clear() yapmadan daha kısa metin yazmak → eski yazının sonu ekranda kalır (100 ardından 99 → 990) → satırı boşluklarla doldur ya da sil.',
      ],
      questions: [
        'Ekran ışığı yanıyor ama yazı yok. Bakacağın ilk üç şey nedir?',
        '"Sicaklik: -10.50 C" satırı 16 karaktere sığar mı?',
        'Arka ışık 25 mA çekiyor. 2000 mAh’lik bir pilden yalnız ekran kaç saat beslenir?',
        'LCD’yi A4/A5 yerine 2 ve 3 numaralı pinlere takmak neden çalışmaz?',
        'Ekranı saniyede 50 kez clear() ile yenilemek neden kötü görünür?',
      ],
      answers: [
        'Koddaki adres modülünkiyle aynı mı, SDA/SCL doğru pinlerde mi, gerçek modülde kontrast trimpotu ayarlı mı.',
        `Sığmaz: ${'Sicaklik: -10.50 C'.length} karakterdir, son iki karakter görünmez. (int) dönüşümü ya da "T:" gibi kısa bir etiket çözer.`,
        `2000 / 25 = ${tr(2000 / 25, 0)} saat. Arka ışığı gerekince yakmak bu yüzden pil ömrünü en çok uzatan önlemdir.`,
        'Uno’nun I2C birimi A4 ve A5’e bağlıdır; kütüphane bu pinleri sürer. Pinler elle seçilemez.',
        'Her clear() yazıyı bir anlığına siler; göz bunu titreme olarak görür. Yalnız değişen kısmı yeniden yazmak daha iyidir.',
      ],
      extend: [
        'Özel karakter tanımlayıp (lcd.createChar) derece işareti göster.',
        'İki sayfa yap: 3 s sıcaklık–nem, 3 s çalışma süresi göstersin; millis() ile geçiş ver.',
      ],
    },
    uses: [
      'Kombi, klima ve fırın kumanda panoları: ölçüm ve ayar aynı iki satırlık ekranda döner.',
      'Kahve ve bilet otomatları: kullanıcıya adım adım yönerge gösterir.',
      'Atölye ölçüm kutuları: bilgisayar bağlamadan gerilim, ağırlık ya da sayaç değeri okunur.',
    ],
    extend: [
      'Buton ekle; basıldıkça ekranda en yüksek, en düşük ve anlık sıcaklık arasında geç.',
      'Aynı I2C hattına BMP280 ekle; ekranla sensörün aynı iki teli nasıl paylaştığını dene.',
      'Nem sınırını potla ayarlanabilir yap ve ayar değerini ikinci satırda göster.',
    ],
  },

  'l8-servo': {
    lab: {
      aim: 'Pot konumu, açı ve servoya giden darbe arasındaki ilişkiyi ölçmek; constrain’in açıyı nerede kestiğini ve servonun dönerken kaç kat fazla akım çektiğini göstermek.',
      theory: [
        'Servoya 20 ms’de bir darbe gider; darbenin süresi açıyı söyler. Ders kitabında 0–180° için 1–2 ms verilir, Arduino’nun Servo kütüphanesi ise 0,544–2,4 ms üretir.',
        'Kütüphane formülüyle darbe = 0,544 + açı / 180 · 1,856 ms, doluluk oranı = darbe / 20 ms’dir. Simülatördeki servo 0,5–2,5 ms aralığını kullanır; bu yüzden doluluk birkaç yüzde büyük çıkar.',
        'map(okuma, 0, 1023, 0, 180) potu açıya çevirir; constrain(açı, 30, 150) sonucu bu iki sınırın dışına bırakmaz.',
        'Servonun hızı sınırlıdır: tipik SG90 60°’yi yaklaşık 0,1 s’de döner. Yeni açı bu sürede oluşur.',
        'Dururken birkaç mA, dönerken yüzlerce mA çeker. Bu ani çekiş, kartı sıfırlayan gerilim çökmelerinin başlıca nedenidir.',
      ],
      procedure: [
        'Potu %75’e getir. Seri porttaki açıyı, A0 gerilimini ve servonun açısını yaz.',
        'Servoyu seçip dururken çektiği akımı oku.',
        'Potu %0’a, sonra birden %100’e al; dönüş sırasında akımın ne kadar yükseldiğini izle.',
        'Kod görevinin çözümünü yükle, potu %100’e getir; açının hangi değerde durduğunu yaz.',
        'Bu durumda pin 9’un üzerine gel ve doluluk oranını oku; 20 ms ile çarpıp darbe süresini bul.',
        'constrain sınırlarını 60 ve 120 yap; potun hangi aralıkta etkisiz kaldığını ölç.',
      ],
      expected: [
        BASLIK,
        ['A0 gerilimi, pot %75', V(5 * 0.75), '3,75 V'],
        ['Yazılan açı, pot %75', B(map(adc(3.75), 0, 1023, 0, 180), 0, '°'), '134 °'],
        ['Pin 9 doluluk oranı, açı 150°', yz((0.544 + (150 / 180) * 1.856) / 20), '%10,8'],
        ['0°’den 180°’ye dönüş süresi', B(180 / 600, 2, 's'), '0,31 s'],
        ['Dönerken çekilen akım', mA(0.16, 0), '160 mA'],
        ['Dururken çekilen akım', mA(0.008, 1), '8,0 mA'],
      ],
      errors: [
        'servo.attach(9) satırını unutmak → servo hiç kıpırdamaz, açı yine yazılır → setup() içinde pini bağla.',
        'constrain’i servo.write’tan sonra yazmak → seri portta sınırlı değer görünür ama kol sınırı aşar → sıralama: oku, map, constrain, write.',
        'Birden çok servoyu kartın 5 V pininden beslemek → kart sıfırlanır, servolar titrer → ayrı 5 V kaynak kullan, GND’leri birleştir.',
        'map aralığını 0–255 vermek → pot dörtte birdeyken kol sona dayanır → analogRead aralığı 0–1023’tür.',
      ],
      questions: [
        'constrain 30–150 iken pot hangi yüzde aralığında kolu oynatır?',
        'Dört servo birden dönerse kaynak kaç mA vermelidir? USB (500 mA) yeter mi?',
        'Kolun 60° dönmesi 0,1 s sürüyor. Koddaki delay(30) kolun hedefe varmasını bekler mi?',
        'Ders kitabındaki 1–2 ms ile kütüphanenin 0,544–2,4 ms’si farklıyken servo.write(açı) neden yine doğru çalışır?',
        '28BYJ-48 ile 30° dönmek için kaç adım gerekir, sonuç neden tam çıkmaz?',
      ],
      answers: [
        `30 / 180 ≈ ${yz(30 / 180, 0)} ile 150 / 180 ≈ ${yz(150 / 180, 0)} arasında; bunun dışında açı sınırda bekler.`,
        '4 × 160 = 640 mA, üstüne kartın kendi tüketimi. USB sınırını aşar; ayrı kaynak gerekir.',
        'Hayır, beklemez; ama her turda aynı hedef yeniden yazıldığı için kol yolunda devam eder. Hedefe vardıktan sonra bir iş yapacaksan yeterince beklemelisin.',
        'Açıdan darbeye çeviri kütüphanenin işidir ve gerçek servolar bu geniş aralığa göre ayarlıdır. Darbeyi elle üretirsen (writeMicroseconds) sınırları kendin bilmelisin.',
        `30 / 360 · 2048 = ${tr((30 / 360) * 2048, 2)}; yarım adım atılamaz, 171 adım yazılır ve kol ${tr((171 / 2048) * 360, 2)}° döner.`,
      ],
      extend: [
        'servo.write yerine servo.writeMicroseconds(1200) dene ve kolun gittiği açıyı ölç.',
        'Kolu hedefe yavaş götür: açıyı her 20 ms’de 1° değiştir ve toplam dönüş süresini hesapla.',
      ],
    },
    uses: [
      'Model uçak ve araçlarda dümen, kanatçık ve direksiyon hareketi.',
      'Robot kolları ve kıskaçlar: her eklemde bir servo, açılar kayıtlı sırayla yazılır.',
      'Kamera takip ayakları, otomatik mama kapağı ve havalandırma damperleri.',
    ],
    extend: [
      'İki butonla açıyı 5°’lik adımlarla değiştir; konumu bir değişkende sakla ve sınırları koru.',
      'Güneş izleyici yap: iki LDR arasındaki farka göre servoyu ışığa doğru döndür.',
      '28BYJ-48 ve ULN2003 ekleyip aynı açıları step motorla ver; iki motorun tekrar doğruluğunu karşılaştır.',
    ],
  },

  'l8-role': {
    lab: {
      aim: 'MQ-2 okumasının eşiği geçtiği gaz yoğunluğunu ve alarmın temizlendiği yoğunluğu bulmak; röle kontağının 12 V’luk fanı küçük bir pin akımıyla nasıl anahtarladığını ölçmek.',
      safety: [
        'Bu devre 12 V ile çalışır. Aynı röle modülüyle şebeke gerilimi (230 V) anahtarlamak ölümcüldür: açık kontak ve lehim uçlarına dokunulmaz, bu iş yalnız yetkili kişi gözetiminde ve kapalı kutuda yapılır.',
        'MQ-2 deneyi için gerçek gaz ya da çakmak kullanma; simülatörde yoğunluğu kaydırıcıyla değiştir. Sensörün ısıtıcısı çalışırken sıcaktır.',
      ],
      theory: [
        'Modül aktif-LOW’dur: IN ucu LOW olunca röle çeker, COM ile NO birleşir ve fan 12 V’a bağlanır. Pin tarafı ile yük tarafı elektriksel olarak ayrıdır.',
        'Pin, IN ucundaki 1 kΩ’luk devreden yaklaşık 5 mA çeker; bobinin 70 mA’lik akımını 5 V hattı, fanın akımını 12 V’luk kaynak verir.',
        'Simülatörde MQ-2’nin çıkışı 5 V · (0,08 + 0,85 · √((ppm − 200) / 9800)) eğrisini izler. Gerçek sensör her gaz için ayrı kalibre edilir.',
        'Kodda iki eşik vardır: okuma 400’ü geçince alarm başlar, 350’nin altına inince biter. Aradaki 50 basamak rölenin titremesini önler (histerezis).',
        'Fanın etiketindeki 0,15 A anma (en büyük) değeridir; simülatördeki fan 12 V’ta bundan az, yaklaşık 0,11 A çeker.',
      ],
      procedure: [
        'MQ-2’yi 1000 ppm yap; seri porttaki Gaz değerini oku ve formülle karşılaştır. Pin 7’nin gerilimini yaz.',
        'Yoğunluğu 1300’den başlayıp 50’şer artır; fanın döndüğü ilk değeri kaydet.',
        'Fan dönerken fanı seç: gerilimini ve akımını oku. Pin 7’nin yeni gerilimini ölç.',
        'Yoğunluğu 50’şer azaltıp fanın durduğu ilk değeri bul; iki değerin farkını yorumla.',
        'Fanın NO ucundaki kablosunu NC’ye al; fanın ne zaman döndüğünü gözle, sonra geri al.',
        'Röle modülünün tetiklemesini Özellikler’den HIGH yap ve davranışın nasıl tersine döndüğünü kaydet.',
      ],
      expected: [
        BASLIK,
        ['Gaz okuması, 1000 ppm', tr(mqOran(1000) * 1023, 0), '330'],
        ['Fanın çalıştığı yoğunluk', B(mqPpm(400), 0, 'ppm'), '1550 ppm'],
        ['Fanın durduğu yoğunluk', B(mqPpm(350), 0, 'ppm'), '1100 ppm'],
        ['Röle çekiliyken pin 7 gerilimi', V((5 * R_PIN) / (1000 + R_PIN), 3), '0,122 V'],
        ['Fan akımı, 12 V (kuram: anma değeri)', mA(0.15, 0), '109 mA'],
      ],
      errors: [
        'Aktif-LOW modülü HIGH ile çektirmeye çalışmak → fan temiz havada döner, gazda durur → çektirmek için LOW yaz.',
        'Fanın eksi ucunu Arduino’nun GND’sine, artısını doğrudan NO’ya bağlayıp 12 V kaynağı unutmak → röle tıklar ama fan dönmez → kontak yalnız anahtardır, devrede kaynak da olmalı.',
        'setup() içinde pin 7’yi HIGH yapmayı atlamak → açılışta fan kısa süre kendiliğinden çalışır → pinMode’dan hemen sonra digitalWrite(7, HIGH) yaz.',
        'Fanı Arduino’nun 5 V pininden beslemek → fan dönmez ya da kart sıfırlanır → 12 V’luk ayrı kaynağı kullan.',
      ],
      questions: [
        'Fanın çalıştığı ve durduğu yoğunluklar neden farklıdır, tek eşik olsaydı ne olurdu?',
        'Röle bobini 70 mA çekiyor. Arduino pini bobini doğrudan sürebilir mi, modül bunu nasıl çözer?',
        'Ölçülen fan akımı neden 0,15 A değil?',
        'Ani bir elektrik kesintisinde bu devrede fan hangi durumda kalır? Fan sürekli çalışsın istenseydi hangi kontak seçilirdi?',
        'Röle saatte 6 kez açılıp kapanıyor ve ömrü 100 000 çevrim. Kaç yıl dayanır?',
      ],
      answers: [
        'İki eşik vardır (400 ve 350). Tek eşikte okuma eşiğin çevresinde oynadıkça röle durmadan tıklar, kontak kısa sürede aşınır.',
        'Süremez; bir pin en çok 20–40 mA verir. Modüldeki transistör bobin akımını taşır, pin yalnız birkaç mA’lik girişi sürer.',
        'Etiketteki değer en büyük akımdır. Fanın çektiği akım yüke ve hıza bağlıdır; simülatördeki model 12 V’ta yaklaşık 0,11 A verir.',
        'Bobin enerjisiz kalır, NO açılır ve fan durur. Güvenlik için enerjisizken çalışması istenirse yük NC–COM arasına bağlanır.',
        `100 000 / (6 · 24 · 365) ≈ ${tr(100000 / (6 * 24 * 365), 1)} yıl.`,
      ],
      extend: [
        'Alarm bandını 50’den 150 basamağa çıkar; fanın durduğu yeni yoğunluğu hesaplayıp ölç.',
        'Fan yerine aynı kontağa 12 V’luk lamba bağla ve kontağın taşıdığı akımı ölç.',
      ],
    },
    uses: [
      'Mutfak ve kazan dairesi gaz alarmları: eşik aşılınca aspiratör çalışır, selenoid vana gazı keser.',
      'Kombi, klima ve garaj kapısı kartları: motor ve pompalar kart üstündeki rölelerle anahtarlanır.',
      'Güneş enerjisi ve jeneratör panoları: kaynak değişimi (transfer) röle ve kontaktörlerle yapılır.',
    ],
    extend: [
      'Fan en az 10 s çalışsın: alarm bitse de süre dolmadan röleyi bırakma (millis ile).',
      'Röleyi MOSFET ile değiştirip (10.3) fanı PWM ile yoğunluğa göre hızlandır; rölenin bunu neden yapamadığını açıkla.',
      'LCD ekleyip gaz değerini, fanın durumunu ve son alarmın zamanını göster.',
    ],
  },
};

// ================================================================== Seviye 9 — Haberleşme ve IoT

/** Standart atmosferde basınçtan yükseklik (m), P₀ = 1013,25 hPa */
const yukseklik = (p) => 44330 * (1 - (p / 1013.25) ** 0.1903);
/** n saniye boyunca saniyede bir satır yazılan veri.csv’nin boyu (bayt); satır sonu 2 bayt */
const csvBoy = (n, deger) => {
  let b = 'zaman_ms,deger'.length + 2;
  for (let i = 0; i <= n; i++) b += `${i * 1000},${deger}`.length + 2;
  return b;
};
const R_ESP = 40; // Ω — ESP32 çıkış pininin yaklaşık iç direnci

const L9 = {
  'l9-uart': {
    lab: {
      aim: 'Telefondan HC-05 üzerinden gönderilen tek karakterlik komutlarla LED’i sürmek; modülün ve LED’in akımını ölçmek ve gerçek devrede RXD için gereken gerilim bölücüyü hesaplayıp denemek.',
      theory: [
        'UART’ta her karakter 1 başlangıç, 8 veri ve 1 bitiş biti olarak gider. Hat boştayken HIGH’dır; bu yüzden hiç veri gitmezken bile pin 11’de 5 V ölçülür.',
        'Konuşan uç dinleyen uca bağlanır: HC-05 TXD → pin 10 (RX), pin 11 (TX) → HC-05 RXD. GND ortaktır.',
        'Gerçek HC-05’in RXD girişi 3,3 V seviyelidir. 1 kΩ üstte, 2 kΩ altta bir bölücü 5 V’u 5 · 2 / (1 + 2) V’a indirir.',
        'Telefondan gelen veri karakterdir: ‘1’ karakterinin değeri 49’dur, 1 sayısı değildir.',
        'Simülatör karakterleri bit bit üretmez ve baud uyuşmazlığını modellemez; mesaj gecikmesiz ulaşır. RXD kablosunun pine doğrudan gitmesini ister, bu yüzden bölücü burada ayrı ölçülür.',
      ],
      design: [
        ['Büyüklük', 'Değer', 'Nasıl seçildi'],
        ['R₁ (üst)', '1 kΩ', 'Pin 11 ile bölücünün orta ucu arasında'],
        ['R₂ (alt)', '2 kΩ', 'Orta uç ile GND arasında; çıkış gerilimi R₂ üstünde'],
        ['Bölücü akımı', mA(5 / 3000, 2), 'Hat HIGH iken sürekli akar; pin için çok küçüktür'],
      ],
      procedure: [
        'Kartı seç, LED sönükken çektiği akımı yaz. HC-05’i seçip kendi akımını oku.',
        'HC-05’in Telefon panelinden 1 gönder; LED yanınca kart akımını yeniden oku ve farkı LED akımıyla karşılaştır.',
        'Kod görevini yap. Telefondan önce 1, sonra ?, sonra 0, sonra ? gönder; gelen dört cevabı sırasıyla yaz.',
        'Koddaki k == \'1\' yerine k == 1 yaz ve LED’in neden hiç yanmadığını açıkla; sonra geri al.',
        'Pin 11 ile GND arasına 1 kΩ + 2 kΩ’luk bölücüyü ekle (RXD kablosuna dokunma). Orta ucun gerilimini Voltmetre ile ölç.',
        'Bölücüde dirençleri yer değiştir, yeni gerilimi ölç ve bunun neden işe yaramayacağını yaz.',
      ],
      expected: [
        BASLIK,
        ['HC-05’in çektiği akım', B(30, 1, 'mA'), '30,0 mA'],
        ['Kart akımı, LED yanarken', mA(0.03 + led('blue')), '38,3 mA'],
        ['Mavi LED akımı', mA(led('blue')), '8,3 mA'],
        ['Bölücünün orta ucu, hat boşta', V((5 * 2000) / (1000 + 2000)), '3,31 V'],
        ['1 komutundan sonra ? cevabı', 'Durum: acik', 'Durum: acik'],
      ],
      errors: [
        'TXD’yi pin 11’e, RXD’yi pin 10’a bağlamak → telefonda hiçbir cevap görünmez, LED tepki vermez → uçları çapraz bağla.',
        'if (k == 1) yazmak → komut gelir ama LED yanmaz → karakteri tek tırnakla yaz: \'1\'.',
        'Cevabı print ile yazıp satırı bitirmemek → telefon panelinde yazı görünmez → satır sonunu ekleyen println kullan.',
        'Modülün GND’sini kartın GND’sine bağlamamak → modül beslenmez, telefon mesajı ulaşmaz → ortak GND kablosunu tak.',
      ],
      questions: [
        '38 400 baud’da bir karakter hatta ne kadar kalır?',
        'Bölücü 1 kΩ + 2 kΩ yerine 100 kΩ + 200 kΩ yapılsa orta uç yine 3,3 V olurdu. Neden yine de önerilmez?',
        'Ölçülen 3,31 V neden hesaptaki 3,33 V’tan biraz küçük?',
        'HC-05’in TXD ucundan Arduino’ya gelen 3,3 V için bölücü ya da yükseltici gerekir mi?',
        'Kart 9 V’luk bir pilden beslenseydi (600 mAh) yalnız HC-05 ve kart akımı 50 mA iken kaç saat çalışırdı?',
      ],
      answers: [
        `10 bit / 38 400 ≈ ${tr((10 / 38400) * 1000, 2)} ms.`,
        'Yüksek direnç, giriş kapasitesiyle birlikte kenarları yavaşlatır; hızlı bitlerin köşeleri yuvarlanır ve veri bozulabilir.',
        `Pinin kendi iç direnci (yaklaşık 25 Ω) üstteki dirence eklenir: 5 · 2000 / 3025 = ${V((5 * 2000) / 3025)}.`,
        'Gerekmez. 5 V’luk Uno yaklaşık 3 V’un üstünü HIGH sayar; 3,3 V sınıra yakındır ama kısa kabloda sorunsuz okunur.',
        `600 / 50 = ${tr(600 / 50, 0)} saat (pilin gerilimi düşünce regülatör erken bırakır, gerçekte daha kısadır).`,
      ],
      extend: [
        'İki basamaklı komut tasarla: L1, L0, B1 (buzzer). Karakterleri bir String’de biriktirip satır sonunda yorumla.',
        'Telefondan 0–9 arası gelen karakteri (k - \'0\') * 28 ile PWM’e çevir ve LED’i PWM’li bir pinde kıs.',
      ],
    },
    uses: [
      'Araç arıza tespit (OBD) okuyucuları: telefonla Bluetooth üzerinden, metin komut ve cevaplarıyla konuşur.',
      'Kablosuz termal yazıcı ve barkod okuyucular: kasa ile aralarında seri port gibi davranan Bluetooth vardır.',
      'GPS ve GSM modülleri, endüstriyel tartılar: kartla aralarındaki tek bağ bir çift UART telidir.',
    ],
    extend: [
      'Komutlara basit bir parola ekle: önce doğru dört haneli kod gelmeden LED komutları çalışmasın.',
      'Karta LM35 takıp telefondan “T” gelince sıcaklığı cevap olarak yolla.',
      'Aynı telefon komutlarıyla iki motorlu bir aracı sür (10.4’teki L298N devresi).',
    ],
  },

  'l9-i2c': {
    lab: {
      aim: 'Aynı iki tele bağlı BMP280 ve BH1750’yi ayrı ayrı okumak; basınçtan hesaplanan yüksekliği formülle denetlemek ve yanlış adresin nasıl fark edildiğini göstermek.',
      theory: [
        'I2C’de SDA veriyi, SCL saati taşır. Ana kart her konuşmaya aygıtın adresiyle başlar; yalnız o adresteki aygıt cevap verir.',
        'Hatlar yalnız LOW’a çekilir, HIGH seviyesini çekme dirençleri sağlar. Bu yüzden aynı tele onlarca aygıt zarar vermeden bağlanabilir.',
        'BMP280 basıncı paskal verir: 1 hPa = 100 Pa. Yükseklik h = 44 330 · (1 − (P / P₀)^0,1903) bağıntısıyla bulunur; P₀ deniz seviyesi basıncıdır.',
        'Formül hava durumundan etkilenir: aynı yerde basınç düşünce kart “yükseldik” sanır. Kesin yükseklik için P₀ o günkü değere ayarlanır.',
        'Sensörler 3,3 V ile beslenir; ölçüm sırasında çektikleri akım mikroamper düzeyindedir, simülatörde sıfır kabul edilir.',
      ],
      procedure: [
        'BMP280’in basıncını 950 hPa, BH1750’nin ışığını 750 lx yap; seri porttaki dört değeri yaz.',
        'Yüksekliği formülle hesapla ve yazılan değerle karşılaştır.',
        'Voltmetre’yi bir sensörün beslemesine bağla (VCC – GND) ve 3,3 V’u doğrula.',
        'Basıncı 950, 975, 1000 ve 1025 hPa yap; dört yüksekliği tabloya geç. Son değerin neden eksi olduğunu açıkla.',
        'Kod görevini yap; basıncı 1003 ve sonra 997 hPa yapıp uyarının hangi değerde çıktığını yaz.',
        'Kodda bmp.begin(0x76) yerine 0x77 yaz; seri porttaki mesajı kaydet, sonra geri al.',
      ],
      expected: [
        BASLIK,
        ['Yazılan yükseklik, 950 hPa', B(yukseklik(950), 1, 'm'), '540,4 m'],
        ['Yazılan yükseklik, 1003 hPa', B(yukseklik(1003), 1, 'm'), '85,7 m'],
        ['Yazılan aydınlık', B(750, 0, 'lx'), '750 lx'],
        ['Sensörlerin besleme gerilimi', V(3.3), '3,30 V'],
        ['Yağmur uyarısı, 1003 hPa', 'yazılmaz', 'yazılmaz'],
        ['Yanlış adresle açılış mesajı', 'BMP280 yok', 'BMP280 yok'],
      ],
      errors: [
        'SDA ile SCL’yi ters bağlamak → iki sensör birden okunmaz, “BMP280 yok” yazar → SDA A4, SCL A5.',
        'Sensörü 5 V’a bağlamak → gerçek BMP280 zarar görür (en çok 3,6 V) → modülün üstünde regülatör yoksa 3V3 ucunu kullan.',
        'readPressure() sonucunu 100’e bölmemek → 95 000 gibi değerler çıkar → paskalı hPa’ya çevir.',
        'Aynı hatta aynı adresli iki sensör kullanmak → ölçümler karışır → birinin adresini SDO ucuyla ya da özellikler panelinden değiştir.',
      ],
      questions: [
        'Deniz seviyesinde basınç bir günde 1013’ten 1000 hPa’ya düştü. Kart kaç metre “yükseldiğini” sanır?',
        'BH1750’nin adresi 0x23’tür. Onluk karşılığı nedir?',
        'I2C adresi 7 bittir. Kaç farklı adres yazılabilir?',
        '3. kat ile zemin arasındaki 9 m’lik farkı BMP280 ayırt edebilir mi? (Deniz seviyesi yakınında 1 hPa yaklaşık 8,4 m’dir.)',
        'Aynı hatta 20 aygıt varken kart her birine nasıl sırayla ulaşır?',
      ],
      answers: [
        `h(1000) ≈ ${tr(yukseklik(1000), 0)} m, h(1013) ≈ ${tr(yukseklik(1013), 0)} m: yaklaşık ${tr(yukseklik(1000) - yukseklik(1013), 0)} m yükselmiş gibi görünür.`,
        '2 × 16 + 3 = 35.',
        `2⁷ = ${2 ** 7}; bir kısmı ayrılmış olduğu için uygulamada 112’si kullanılır.`,
        `9 m yaklaşık ${tr(9 / 8.4, 1)} hPa’dır. BMP280’in kısa süreli gürültüsü bunun çok altındadır, fark rahat görünür.`,
        'Her okuma o aygıtın adresiyle başlar; diğerleri kendi adreslerini görmeyince susar. Sırayı program belirler.',
      ],
      extend: [
        'Aynı hatta LCD (0x27) ekle; ölçümleri ekranda göster ve hatta üç aygıt çalıştığını doğrula.',
        'P₀’ı koddaki 1013.25 yerine değiştirilebilir yap; seri porttan yazılan değerle düzelt.',
      ],
    },
    uses: [
      'Telefon ve akıllı saatler: ivmeölçer, basınç ve ışık sensörleri aynı kısa I2C hattını paylaşır.',
      'Dronlar: barometre yüksekliği tutmaya yarar; santimetreler düzeyindeki basınç farkları okunur.',
      'Amatör ve tarımsal hava istasyonları: basınç eğilimi izlenip fırtına uyarısı üretilir.',
    ],
    extend: [
      'Son üç saatin basıncını bir dizide tut (deneyde 3 dakika) ve düşüş hızına göre üç basamaklı tahmin yaz.',
      'I2C tarayıcı yaz: 1’den 126’ya her adresi Wire ile yokla, cevap verenleri onaltılık yazdır.',
      'Işık 200 lx’ün altına düşünce LED yakan ve değeri BH1750’den alan bir gece lambası ekle.',
    ],
  },

  'l9-spi': {
    lab: {
      aim: 'RC522 okuyucudan gelen kart kimliğini yetki listesiyle karşılaştıran kilidi denemek; kapının açık kalma süresini ve iki LED’in akımını ölçmek.',
      theory: [
        'SPI’de SCK saat, MOSI karttan modüle, MISO modülden karta veri taşır. Hangi modülle konuşulacağını, LOW’a çekilen CS hattı (burada SDA → 10) belirler.',
        'Kartın içindeki küçük bobin, okuyucunun 13,56 MHz’lik alanından enerji alır ve kimliğini (UID) yollar. Bu karttaki UID 4 bayttır.',
        'Kod her baytı iki haneli onaltılık yazar; 4 bayt 8 karakter eder. Baştaki 0 atlanırsa (0x0B → B) karşılaştırma hiçbir zaman tutmaz.',
        'Kapı LED’i digitalWrite + delay ile sürülür; delay süresince yeni kart okunmaz.',
        'LED akımı I = (5 − V_F) / (220 + 25): yeşilde V_F ≈ 2,2 V, kırmızıda ≈ 1,9 V.',
      ],
      procedure: [
        'Okuyucuya yetkili kartı yaklaştır; seri porttaki UID’yi yaz ve karakter sayısını say.',
        'Osiloskop ekle: CH1 pin 7, GND kartın GND’si; zaman / bölme 0,5 s. Kapının açık kaldığı süreyi ölç.',
        'Yeşil LED yanarken LED’i seç, akımını yaz.',
        'Kartı kaldır, mavi anahtarlığı yaklaştır; kırmızı LED’in akımını ve seri port mesajını kaydet.',
        'Yetkili kart için delay(1500) değerini 3000 yap ve süreyi yeniden ölç.',
        'id.toUpperCase(); satırını sil, yetkili kartı yeniden okut ve sonucu açıkla.',
      ],
      expected: [
        BASLIK,
        ['Kapının açık kalma süresi', ms(1.5), '1500 ms'],
        ['Yazılan UID’nin karakter sayısı', tr(4 * 2, 0), '8'],
        ['Yeşil LED akımı', mA(led('green')), '11,5 mA'],
        ['Kırmızı LED akımı', mA(led('red')), '12,7 mA'],
        ['RC522 besleme gerilimi', V(3.3), '3,30 V'],
        ['Yetkisiz kartta mesaj', 'Yetkisiz kart!', 'Yetkisiz kart!'],
      ],
      errors: [
        'RC522’yi 5 V’a bağlamak → gerçek modül bozulabilir → VCC ucunu 3V3’e tak.',
        'MOSI ile MISO’yu ters bağlamak → kart hiç algılanmaz, yalnız “Karti okutun...” kalır → MOSI 11, MISO 12.',
        'Yetkili UID’yi boşluklu yazmak ("DE AD BE EF") → doğru kart da reddedilir → kodun ürettiği biçimle aynı, boşluksuz ve büyük harf yaz.',
        'Kırmızı LED için pin 13’ü kullanmak → LED okuma sırasında titrer, SPI bozulur → 13 SCK’dir, 6 ve 7’yi kullan.',
      ],
      questions: [
        '4 baytlık UID ile kaç farklı kart ayırt edilebilir? Bu, güvenlik için yeterli mi?',
        'id == YETKILI karşılaştırması neden büyük–küçük harfe duyarlıdır?',
        'Kapı açıkken (delay süresince) başka bir kart okutulsa ne olur? Nasıl düzeltilir?',
        'Bu hatta bir de SD kart modülü takılırsa kaç yeni sinyal teli çekilir?',
        '20 yetkili kart için kodu nasıl düzenlersin?',
      ],
      answers: [
        `2³² ≈ ${tr(2 ** 32 / 1e9, 1)} milyar. Sayı yeter ama UID kopyalanabilir; önemli kapılarda şifreli doğrulama yapan kartlar gerekir.`,
        'Metin karşılaştırması karakter kodlarına bakar; a ile A’nın kodu farklıdır. toUpperCase() bu yüzden önce çağrılır.',
        'Okunmaz, program bekler. Açılış zamanını millis() ile saklayıp süre dolunca kapatmak, okumayı sürdürmeyi sağlar.',
        'Yalnız bir tane: SCK, MOSI ve MISO ortaktır, yeni modüle ayrı bir CS gerekir.',
        'UID’leri String dizisine koyup for ile gezerim; biri eşleşince açar, hiçbiri eşleşmezse reddederim.',
      ],
      extend: [
        'Üç yanlış karttan sonra 10 s boyunca okumayı durdur ve kırmızı LED’i yanıp söndür.',
        'LED’in yanına servo (9 numara dışında bir pin) ekleyip gerçek bir sürgüyü taklit et.',
      ],
    },
    uses: [
      'Ofis ve apartman kart geçiş sistemleri, otel odası kilitleri.',
      'Toplu taşıma kartları ve turnikeler: aynı 13,56 MHz ailesinin şifreli kartları kullanılır.',
      'Depo ve kütüphane takibi: ürünlere yapıştırılan etiketler okuyucudan geçerken kaydedilir.',
    ],
    extend: [
      'Buzzer ekle: kabulde bir uzun, retde üç kısa bip çalsın.',
      'Usta kart mantığı kur: usta kart okutulunca sıradaki kart listeye eklensin (dizide sakla).',
      'Her girişi UID ve zamanla SD karta yazan bir geçiş kaydı tut (9.4).',
    ],
  },

  'l9-kayit': {
    lab: {
      aim: 'Potansiyometrenin okumasını SD karttaki CSV dosyasına düzenli aralıkla yazmak; satır sayısını ve dosya boyunu hesaplayıp dosyanın kendisinden doğrulamak.',
      theory: [
        'CSV, her satırı bir kayıt olan düz metindir; sütunlar virgülle ayrılır ve hesap tablosu programlarında doğrudan açılır.',
        'println satırın sonuna 2 görünmez bayt (satır başı + satır sonu) ekler. "1000,409" satırı bu yüzden 8 değil 10 bayt tutar.',
        'delay(1000) ile kayıt aralığı yaklaşık 1 s’dir. İlk satır 0 anında yazıldığı için n saniye sonra n + 1 veri satırı olur.',
        'f.close() veriyi karta kesin yazar. Dosya açık bırakılırsa elektrik kesildiğinde son kayıtlar kaybolur.',
        'yuzde = deger · 100L / 1023 tam sayı bölmesidir, ondalığı atılır.',
      ],
      procedure: [
        'SD modülünü seç, panelde veri.csv’yi aç. Simülasyonu baştan başlatıp 10 saniye çalıştır, sonra durdur.',
        'Veri satırlarını say; başlıkla birlikte dosyanın kaç bayt tutması gerektiğini hesapla.',
        'Dosyayı panelden indir, bilgisayarda boyutunu oku ve hesabınla karşılaştır.',
        'Potu çalışırken %40’tan %90’a çevir; dosyada değişimin hangi zaman damgasında başladığını bul.',
        'Kod görevini yap, delay(1000) yerine delay(500) yaz; 10 saniyede kaç satır oluştuğunu say.',
        'SD kartı Özellikler’den çıkar, programı yeniden başlat ve seri port mesajını yaz.',
      ],
      expected: [
        BASLIK,
        ['Kaydedilen değer, pot %40', tr(adc(5 * 0.4), 0), '409'],
        ['10 saniyede veri satırı (aralık 1000 ms)', tr(10 / 1 + 1, 0), '11'],
        ['Bu dosyanın boyu', B(csvBoy(10, 409), 0, 'bayt'), '124 bayt'],
        ['yuzde sütunu, pot %40', tr(Math.trunc((409 * 100) / 1023), 0), '39'],
        ['10 saniyede veri satırı (aralık 500 ms)', tr(10 / 0.5 + 1, 0), '21'],
        ['Kart takılı değilken mesaj', 'SD kart baslatilamadi', 'SD kart baslatilamadi'],
      ],
      errors: [
        'CS pinini kodda 10, devrede 4 bırakmak → “SD kart baslatilamadi” yazar ve program durur → ikisini aynı yap.',
        'deger * 100 / 1023 işlemini int ile yapmak → pot %33’ün üstünde yüzde eksi çıkar → 100L yaz, hesap long olsun.',
        'Dosyayı loop’ta açıp kapatmamak → gerçek kartta son satırlar kaybolur → her kayıttan sonra f.close() çağır.',
        'print ile println’i karıştırmak → bütün değerler tek satıra dizilir → satırın yalnız son değerinde println kullan.',
      ],
      questions: [
        'Yüzde sütununda neden 40 değil 39 yazıyor?',
        '5 saniyede bir, satır başına 14 bayt yazan bir kaydedici bir haftada kaç MB üretir?',
        'Bir gün boyunca millis() değerleri kaç haneye çıkar ve satır boyunu nasıl etkiler?',
        'Pot %50’deyken int ile deger * 100 kaç verir, neden taşar?',
        'Uzun süreli kayıtlarda neden her satırda dosyayı açıp kapatmak yerine 10 satırda bir yazılabilir? Bedeli nedir?',
      ],
      answers: [
        '409 · 100 / 1023 = 39,98; tam sayı bölmesi ondalığı atar ve 39 kalır. Yuvarlamak için paya 511 eklenir.',
        `7 · 86 400 / 5 = ${tr((7 * 86400) / 5, 0)} satır; × 14 bayt ≈ ${tr((((7 * 86400) / 5) * 14) / 1e6, 2)} MB.`,
        'Bir gün 86 400 000 ms, yani 8 hanedir. Satırlar ilk saniyelere göre 4 bayt kadar uzar.',
        `512 · 100 = 51 200, int sınırı 32 767’yi aşar ve ${tr(int16(51200), 0)} olur.`,
        'Yazma süresi ve kart aşınması azalır, pil az harcanır. Bedeli: elektrik kesilirse en çok 10 satır kaybedilir.',
      ],
      extend: [
        'Yalnız değer 10’dan fazla değiştiğinde satır yaz; 1 dakikadaki satır sayısını eskisiyle karşılaştır.',
        'DS3231 ekleyip zaman_ms yerine gerçek tarih–saat yaz.',
      ],
    },
    uses: [
      'Soğuk zincir kaydediciler: aşı ve gıda taşımasında sıcaklık dosyası teslimde incelenir.',
      'Uçak ve araçların veri kayıt cihazları: son dakikaların ölçümleri kalıcı belleğe yazılır.',
      'Tarla ve hava istasyonları: internet olmayan yerde aylarca veri karta birikir.',
    ],
    extend: [
      'Dosyayı hesap tablosunda açıp zaman–değer grafiği çiz; potu elle çevirerek tanınabilir bir şekil üret.',
      'Her 100 satırda yeni dosyaya geç (veri1.csv, veri2.csv) ve dosya adını String ile üret.',
      'LM35 ve LDR ekleyip dört sütunlu kayıt tut; hangi saatte ne olduğunu dosyadan yorumla.',
    ],
  },

  'l9-kablosuz': {
    lab: {
      aim: 'İki nRF24 modülüyle bir karttan ötekine sayı göndermek; paket aralığını, LED’in tek–çift davranışını ve adres uyuşmazlığının vericide nasıl göründüğünü incelemek.',
      theory: [
        'nRF24 modülü 2,4 GHz’te yayın yapar: dalga boyu λ = c / f = 3·10⁸ / 2,4·10⁹ m. Çeyrek dalga antenin boyu bunun dörtte biridir.',
        'Paketin alınması için verici ile alıcının adresi ve kanalı aynı olmalıdır. Alıcı her paketi otomatik onaylar (ACK); onay gelmezse radio.write() yanlış döner.',
        'Verici saniyede bir paket yollar. Alıcı LED’i digitalWrite(13, gelen % 2) ile sürer: tek sayıda yanar, çift sayıda söner.',
        'Radyo türleri bilmez, bayt taşır. Verici int yolladıysa alıcı da int okumalıdır.',
        'Simülatörde menzil, parazit ve kayıp paket modellenmez; gerçek modülde beslemeye 10–100 µF kondansatör eklemek kayıpları belirgin azaltır.',
      ],
      procedure: [
        'İki kartın seri portunu sırayla aç; 10 saniyede alıcıya gelen paketleri say.',
        'Vericinin ilk satırının neden “alici yok” olduğunu, alıcının ne zaman hazır olduğuna bakarak açıkla.',
        'Voltmetre’yi alıcı modülün VCC–GND uçlarına bağla ve beslemeyi doğrula.',
        'Verici kodunda int veri = sayac * sayac; yaz. Beşinci pakette alıcının ne yazdığını önce tahmin et, sonra oku.',
        'LED yanarken akımını ölç; hangi paketlerde yandığını seri porttaki sayılarla eşleştir.',
        'Vericinin adresini "00002" yap; iki seri portta ne değiştiğini yaz ve geri al.',
      ],
      expected: [
        BASLIK,
        ['10 saniyede gelen paket', tr(10 / 1, 0), '10'],
        ['5. pakette gelen sayı (veri = sayac · sayac)', tr(5 * 5, 0), '25'],
        ['nRF24 besleme gerilimi', V(3.3), '3,30 V'],
        ['Mavi LED akımı (tek sayıda)', mA(led('blue')), '8,3 mA'],
        ['Adres farklıyken vericinin satırı', 'alici yok', 'alici yok'],
      ],
      errors: [
        'nRF24’ü 5 V’a bağlamak → gerçek modül yanar → yalnız VCC 3V3’e gider (sinyal pinleri 5 V’a dayanıklıdır).',
        'CE ile CSN’yi yer değiştirmek → begin() olur ama hiçbir paket gelmez → CE 9, CSN 10; RF24 radio(9, 10) sırası da böyledir.',
        'Vericide stopListening(), alıcıda startListening() çağırmamak → “alici yok” sürer → rolleri setup() içinde açıkça belirle.',
        'Vericide float, alıcıda int kullanmak → anlamsız sayılar okunur → iki tarafta aynı türü ve boyu kullan.',
      ],
      questions: [
        '2,4 GHz için çeyrek dalga anten kaç santimetredir?',
        'Veri = sayac · sayac gönderilirken int kaçıncı pakette taşar?',
        '32 baytlık pakete en çok kaç float sığar?',
        'LED her pakette değişiyorsa yanıp sönme periyodu kaç saniyedir?',
        'Bahçedeki sensör pille çalışacak. Saniyede bir yerine 10 dakikada bir göndermek neden pil ömrünü çok uzatır?',
      ],
      answers: [
        `λ = 3·10⁸ / 2,4·10⁹ = ${tr(12.5, 1)} cm; çeyreği ≈ ${tr(12.5 / 4, 1)} cm.`,
        `182² = ${tr(182 * 182, 0)}, 32 767’yi aşar: 182. pakette, yaklaşık 3 dakika sonra.`,
        '32 / 4 = 8.',
        'Bir saniye yanık, bir saniye sönük: 2 s.',
        'Radyo yalnız gönderirken çok akım çeker. Gönderim 600 kat seyrekleşir; arada kart ve modül uyku kipine alınabilir.',
      ],
      extend: [
        'Vericiye pot ekle, okumayı gönder; alıcıda LED’i PWM’li bir pine alıp uzaktan kıs.',
        'write() yanlış dönerse 200 ms sonra en çok üç kez yeniden deneyen bir döngü yaz.',
      ],
    },
    uses: [
      'Kablosuz fare, klavye ve oyuncak kumandaları: aynı 2,4 GHz bandını kullanır.',
      'Kablosuz ev alarmı ve hava istasyonunun dış ünitesi: ölçümü kısa paketlerle ana birime yollar.',
      'Fabrika ve sera izleme: çok sayıda ucuz sensör düğümü tek bir ağ geçidine veri gönderir.',
    ],
    extend: [
      'İki alıcılı bir ağ düşün: hangi adreslerin kullanılacağını ve verinin başına neden kimlik baytı gerektiğini yaz, sonra kodla.',
      'Pakete sıra numarası ekleyip alıcıda atlanan paketleri sayan bir bağlantı kalitesi ölçer yap.',
      'Alıcıyı röle modülüne bağlayıp kumandalı bir priz modeli kur (12 V lamba ile).',
    ],
  },

  'l9-wifi': {
    lab: {
      aim: 'ESP32’nin Wi-Fi’ye bağlanma sürecini seri porttan izlemek, web sunucusuna farklı yollar isteyip cevap kodlarını kaydetmek ve sayfadan yakılan LED’in akımını 3,3 V’a göre hesaplamak.',
      theory: [
        'WiFi.begin() bağlantıyı başlatır, sonucu beklemez. Kod WL_CONNECTED olana dek her 300 ms’de bir nokta yazar; nokta sayısı × 300 ms bağlanma süresini verir.',
        'Tarayıcı istemci, ESP32 sunucudur. İstek “GET /yol” biçimindedir; server.on ile kayıtlı yol varsa işleyicisi çalışır ve 200, yoksa 404 cevabı döner.',
        'İstekler yalnız server.handleClient() çağrıldığında işlenir; loop() içinde uzun delay bırakmak sayfayı ağırlaştırır.',
        'ESP32 çıkışı 3,3 V’tur: I = (3,3 − V_F) / (220 + pin direnci ≈ 40 Ω).',
        'Hesapta yeşil LED için 20 mA’deki V_F = 2,2 V alınır. Burada akım 5 mA’den küçük olduğu için gerçek V_F yaklaşık 2,1 V’a iner; ölçülen akım bu yüzden hesaptan yaklaşık %7 büyük çıkar.',
      ],
      procedure: [
        'Kartı yeniden başlat; seri portta yazılan noktaları say ve IP adresini not et.',
        'Tarayıcı sekmesinde sayfayı aç, AÇ bağlantısına tıkla; LED’i seçip akımını oku.',
        'GPIO 23 ile GND arasına Voltmetre bağla, LED yanarken gerilimi yaz.',
        'Adres satırına kayıtlı olmayan bir yol yaz (/yok) ve gelen cevap kodunu kaydet.',
        'Kod görevini yap; KAPA bağlantısının cevabını görev öncesi ve sonrası için karşılaştır.',
        'Kodda şifreyi bilerek yanlış yaz, seri porttaki uyarıyı kaydet ve düzelt.',
      ],
      expected: [
        BASLIK,
        ['Bağlanırken yazılan nokta sayısı', tr(Math.ceil(1.2 / 0.3), 0), '4'],
        ['Açılıştan sunucunun hazır olmasına kadar', B(4 * 0.3, 1, 's'), '1,2 s'],
        ['Yeşil LED akımı', mA(led('green', 3.3, 220, R_ESP)), '4,5 mA'],
        ['GPIO 23 gerilimi, LED yanarken', V(3.3 - led('green', 3.3, 220, R_ESP) * R_ESP), '3,12 V'],
        ['/ac isteğinin cevap kodu', '200', '200'],
        ['/yok isteğinin cevap kodu', '404', '404'],
      ],
      errors: [
        'Ağ adını ya da şifreyi yanlış yazmak → noktalar durmadan artar, IP hiç yazılmaz → AG ve SIFRE satırlarını denetle.',
        'server.begin() çağırmamak → IP yazılır ama sayfa açılmaz → server.on satırlarından sonra begin() ekle.',
        'Yolu "kapa" diye başında eğik çizgi olmadan kaydetmek → KAPA hâlâ 404 verir → "/kapa" yaz.',
        'Seri monitörü 9600 baud’da açmak → gerçek kartta anlamsız işaretler görünür → bu kod 115200 kullanır.',
      ],
      questions: [
        'LED akımı Uno’da aynı devrede yaklaşık 11,5 mA iken burada neden 4,5 mA?',
        'Aynı parlaklık için ESP32’de direnç kaç ohm olmalı (I = 10 mA, V_F = 2,2 V)?',
        'loop() içine delay(2000) eklenirse sayfa en kötü ne kadar geç cevap verir?',
        'Kartın IP adresi evdeki modemden değişebilir. Kalıcı bir adres nasıl sağlanır?',
        'Evin dışından bu sayfaya doğrudan neden ulaşılamaz?',
      ],
      answers: [
        'Çıkış 5 V değil 3,3 V’tur. LED 2,1–2,2 V’unu alınca dirence Uno’da yaklaşık 2,8 V, ESP32’de yalnız 1,1–1,2 V kalır.',
        `(3,3 − 2,2) / 0,010 = 110 Ω; 40 Ω pin direnci düşülünce ${tr(110 - 40, 0)} Ω, standart değer 68 Ω.`,
        'Yaklaşık 2 s: istek delay bitene kadar bekler, sonra handleClient() onu işler.',
        'Modemde karta sabit adres ayrılır (DHCP ayırma) ya da kodda WiFi.config() ile elle verilir.',
        '192.168.… adresleri yalnız ev ağında geçerlidir. Dışarıdan erişim için bir bulut hizmeti, MQTT aracısı ya da VPN kullanılır.',
      ],
      extend: [
        '/durum yolunu ekle; {"led":1} biçiminde JSON döndür ve tarayıcıda gör.',
        '/pwm?deger=120 isteğini server.arg("deger") ile okuyup LED’i kıs.',
      ],
    },
    uses: [
      'Akıllı priz ve ampuller: ilk kurulum sayfasını cihazın kendi içindeki küçük web sunucusu gösterir.',
      'Ağ yazıcısı, modem ve güvenlik kamerasının ayar sayfası: tarayıcıdan IP adresiyle açılır.',
      'Atölye panosu: makinenin durumu aynı ağdaki her telefondan okunur, ek uygulama gerekmez.',
    ],
    extend: [
      'Sayfaya DHT11 ölçümü ekle ve kendini 5 s’de bir yenilemesini sağla (meta refresh).',
      'Aynı LED’i MQTT ile de sür: bir konuya abone ol, “ac” ve “kapa” mesajlarına tepki ver.',
      'Son 10 isteği (yol ve zaman) bir dizide tutup /kayit yolunda listeleyen bir günlük yaz.',
    ],
  },
};

// ================================================================== Seviye 10 — Güç elektroniği

const VD = 0.7; // V — silisyum diyotun ders değeri
const R_L298 = 1.6; // Ω — simülatörde L298N'in bir anahtarı; yolda iki tanesi var
const motorI = (v, d = 1, r = 20, rs = 2 * R_L298) => (d * v) / (r + rs);

const L10 = {
  'l10-pil': {
    lab: {
      aim: 'TP4056 ile şarj edilen Li-ion pilin uç gerilimini ve modülde ısıya giden gücü iki farklı akım ayarında ölçmek; pil dolmaya yaklaşınca akımın kendiliğinden azaldığını göstermek.',
      safety: [
        'Gerçek Li-ion pil delinirse, ezilirse, ters bağlanırsa ya da 4,2 V’un üstüne çıkarılırsa alev alabilir. Yalnız korumalı pil ve uygun şarj modülü kullan, şarjı gözetimsiz bırakma, yanmaz bir zeminde yap.',
        'Şişmiş, ıslanmış ya da kılıfı yırtılmış pili kullanma; çöpe değil pil toplama kutusuna ver.',
      ],
      theory: [
        'Sabit akım (CC) evresinde modül pile ayarlı akımı basar. Pilin uçlarındaki gerilim iç direnç yüzünden biraz yükselir: V_uç = V_pil + I · R_iç.',
        'TP4056 doğrusal bir şarj entegresidir: giriş ile pil arasındaki farkı ısıya çevirir. P = (V_giriş − V_uç) · I. Pil boşken fark büyük olduğu için en çok ısındığı an şarjın başıdır.',
        'Pil 4,2 V’a yaklaşınca sabit gerilim (CV) evresi başlar ve akım azalır. İdeal modelde geçiş keskindir; simülatörde ve gerçek entegrede yumuşaktır, akım 4,2 V’tan biraz önce düşmeye başlar.',
        'Akımı modülün üstündeki R_prog direnci seçer: yaklaşık I = 1200 V / R_prog. 2,4 kΩ → 0,5 A, 10 kΩ → 0,12–0,13 A.',
        'Uygulamadaki pil şarj oldukça gerilimi kendiliğinden yükselmez; dolmayı pilin gerilimini elle artırarak taklit edersin.',
      ],
      procedure: [
        'Pilin gerilimini 3,4 V, TP4056’nın şarj akımını 0,5 A yap. Ampermetreyi ve pilin uç gerilimini oku.',
        'Voltmetre ile modülün IN+ – IN− gerilimini ölç; ısıya giden gücü P = (V_giriş − V_uç) · I ile hesapla.',
        'Akımı 0,13 A yap; uç gerilimini ve gücü yeniden bul. İki ayarı ısınma açısından karşılaştır.',
        'Akımı 0,5 A’e geri al. Pil gerilimini 3,6 – 3,8 – 4,0 – 4,1 – 4,15 V yap ve her adımda akımı yaz.',
        'Akım–gerilim grafiğini çiz; sabit akım ve sabit gerilim bölgelerini işaretle.',
        'Kaynağın gerilimini 4,5 V’a düşür (uzun ince USB kablosu gibi) ve akımın nasıl değiştiğini kaydet.',
      ],
      expected: [
        BASLIK,
        ['Pil uç gerilimi (3,4 V, 0,5 A)', V(3.4 + 0.5 * 0.08), '3,44 V'],
        ['Modülde ısıya giden güç (0,5 A)', B((5 - 0.5 * 0.05 - 3.44) * 0.5, 2, 'W'), '0,76 W'],
        ['Modülde ısıya giden güç (0,13 A)', B((5 - 0.13 * 0.05 - 3.4 - 0.13 * 0.08) * 0.13, 2, 'W'), '0,21 W'],
        ['Şarj akımı, pil 4,15 V iken (ayar 0,5 A)', 'ayarın altında, azalıyor', '122 mA'],
      ],
      errors: [
        'Pili OUT uçlarına, yükü B uçlarına bağlamak → koruma devresi devre dışı kalır, pil aşırı boşalabilir → pil B+/B−, yük OUT+/OUT−.',
        'Küçük pile (ör. 150 mAh) 1 A ayarla şarj vermek → gerçek pil ısınır ve şişer → akımı en çok kapasitenin 1 katı (1C) seç, 0,5C daha iyidir.',
        'Pili ters takmak → gerçek modül anında bozulur, pil tehlikeli ısınır → bağlamadan önce uçları Voltmetre ile kontrol et.',
        'Şarj sırasında yükü pile paralel çalıştırmak → akım hiç yeterince düşmez, modül “doldu” demez → yük paylaşımlı (power-path) bir modül kullan ya da şarjda yükü ayır.',
      ],
      questions: [
        'Şarj akımı 0,5 A iken modül boş pilde mi, dolmak üzere olan pilde mi daha çok ısınır?',
        '1000 mAh’lik bir pil 0,13 A ile kaç saatte dolar (kayıpsız)?',
        'İç direnci 0,08 Ω yerine 0,4 Ω olan yaşlı bir pilde uç gerilimi neden CV evresine erken girer?',
        '3,7 V, 2600 mAh’lik pilde kaç Wh enerji vardır? 5 V’luk çıkışta (%90 verimli yükseltici) kaç mAh eder?',
        'Pil 4,15 V’tayken akım azalmışsa şarjı burada kesmek ne kazandırır?',
      ],
      answers: [
        `Boş pilde: 3,4 V’ta (4,975 − 3,44) · 0,5 ≈ ${tr((4.975 - 3.44) * 0.5)} W. Dolarken hem gerilim farkı hem akım küçülür.`,
        `1 / 0,13 ≈ ${tr(1 / 0.13, 1)} saat.`,
        `Uç gerilimi I · R kadar yüksek görünür: 0,5 · 0,4 = 0,2 V. Pil 4,0 V’tayken uçlar 4,2 V’a ulaşır ve modül erkenden akımı kısar.`,
        `3,7 · 2,6 = ${tr(3.7 * 2.6, 1)} Wh; ${tr(3.7 * 2.6, 1)} · 0,9 / 5 ≈ ${tr(((3.7 * 2.6 * 0.9) / 5) * 1000, 0)} mAh. Taşınabilir şarj aletinin etiketi ile çıkışı bu yüzden farklıdır.`,
        'Kapasitenin son birkaç yüzdesinden vazgeçilir ama pil daha az gerilim zorlanması gördüğü için çevrim ömrü uzar.',
      ],
      extend: [
        'Pilin gerçekçi boşalma ayarını aç, OUT uçlarına 47 Ω bağla ve gerilimin zamanla düşüşünü izle.',
        'Kaynağı 6 V yapıp ısıya giden gücü yeniden hesapla; TP4056’nın neden 5 V ile kullanıldığını yaz.',
      ],
    },
    uses: [
      'Taşınabilir şarj aletleri, kulaklık kutuları ve el fenerleri: içlerinde aynı CC/CV mantığı vardır.',
      'Elektrikli araç ve bisiklet şarjı: akım son %20’de azaldığı için son dilim en uzun sürer.',
      'Pilli sensör düğümleri: kapasite, akım ve uyku süresinden çalışma ömrü aynı hesapla bulunur.',
    ],
    extend: [
      'Küçük bir güneş paneli için günlük enerji bütçesi yap: panel akımı, güneş saati ve yük akımından kaç günde dolacağını bul.',
      'Pil gerilimini Arduino ile ölç (iki dirençli bölücü) ve yüzde göstergesi yaz; eğrinin neden doğrusal olmadığını araştır.',
      'Sabit 12 saat çalışması gereken bir el feneri için pil kapasitesi ve LED akımını birlikte seç.',
    ],
  },

  'l10-regulator': {
    lab: {
      aim: '15 V girişte aynı 5 V’luk yükü besleyen 7805 ile LM2596’nın giriş akımını, ısısını ve verimini karşılaştırmak; giriş düştüğünde ikisinin de 5 V’u nerede bıraktığını bulmak.',
      theory: [
        '7805 seri bir direnç gibi davranır: yük akımı olduğu gibi girişten geçer. Isı P = (V_giriş − 5) · I_yük, verim yaklaşık 5 / V_giriş olur.',
        'LM2596 anahtarlayarak enerjiyi bobinde taşır. Korunan akım değil güçtür: I_giriş = P_çıkış / (η · V_giriş). Simülatörde η = %85 ve 5 mA kendi tüketimi alınır.',
        'İki regülatör de girişin çıkıştan biraz yüksek olmasını ister. 7805’te bu fark (düşme gerilimi) yaklaşık 2 V, LM2596 modelinde 1,5 V’tur. Giriş yetmezse çıkış = giriş − fark olur.',
        'Yük 20 Ω, 5 V’ta 0,25 A ve 1,25 W çeker. Dirençlerin 2 W seçilmesinin nedeni budur.',
        'Soğutucusuz 7805’in (TO-220) sıcaklığı watt başına yaklaşık 50–65 °C artar; 2,5 W’ta soğutucusuz çalıştırılamaz.',
      ],
      design: [
        ['Büyüklük', 'Değer', 'Nasıl seçildi'],
        ['Yük akımı', mA(5 / 20, 0), '5 V / 20 Ω'],
        ['7805 ısısı, 15 V girişte', B((15 - 5) * 0.25, 2, 'W'), '(15 − 5) · 0,25'],
        ['LM2596 ısısı, 15 V girişte', B((5 * 0.25) / 0.85 - 5 * 0.25, 2, 'W'), '1,25 / 0,85 − 1,25; kendi tüketimi hariç'],
      ],
      procedure: [
        'Kaynağı 15 V yap. A1 ve A2’yi oku, iki kolun giriş gücünü hesapla.',
        '7805’i seçip üzerindeki gücü oku; (V_giriş − 5) · I ile karşılaştır.',
        'İki kolun verimini P_çıkış / P_giriş ile bul ve yan yana yaz.',
        'Kaynağı 9 V yapıp aynı ölçümleri yinele; hangi kolun giriş akımının arttığını açıkla.',
        'Kaynağı 6 V’a düşür, iki yükün gerilimini Voltmetre ile ölç.',
        'Gerilimi 6 V’tan yarım volt adımlarla artır; her iki çıkışın 5 V’a oturduğu ilk girişi kaydet.',
      ],
      expected: [
        BASLIK,
        ['7805’in ısıya çevirdiği güç, 15 V', B((15 - 5) * 0.25, 2, 'W'), '2,49 W'],
        ['7805 kolunun verimi, 15 V', yz(5 / 15), '%32,6'],
        ['LM2596 kolunun giriş akımı, 15 V', mA((5 * 0.25) / 0.85 / 15 + 0.005, 0), '103 mA'],
        ['7805 çıkışı, giriş 6 V', V(6 - 2), '3,98 V'],
        ['LM2596 çıkışı, giriş 6 V', V(6 - 1.5), '4,48 V'],
      ],
      errors: [
        'Isı hesabında V_giriş · I kullanmak → olduğundan büyük çıkar → regülatörde kalan gerilim yalnız V_giriş − V_çıkış’tır.',
        '7805’i 6 V’luk pil yuvasından besleyip 5 V beklemek → çıkış 4 V dolayında kalır, kart kararsız çalışır → en az 7 V ver ya da düşük farklı (LDO) regülatör seç.',
        'LM2596’nın trimpotunu ayarlamadan karta bağlamak → çıkış 12 V olabilir ve kartı yakar → önce yüksüz ayarla, ölç, sonra bağla.',
        '7805’in giriş ve çıkışına kondansatör koymamak → gerçek devrede çıkış salınır → girişe 0,33 µF, çıkışa 0,1 µF’ı bacaklara yakın koy.',
      ],
      questions: [
        '15 V’ta 7805 kolunun verimi neden tam %33,3 değil %32,6 çıkıyor?',
        'Çıkış akımı 1 A olsaydı, 15 V girişte iki regülatör kaç watt ısınırdı?',
        'LM2596’nın giriş akımı giriş gerilimi yükselince neden azalır?',
        'Uykuda 0,1 mA çeken pilli bir sensör için 5 mA kendi tüketimi olan regülatör seçilir mi?',
        'Ses yükselteci gibi gürültüye duyarlı bir devrede neden hâlâ doğrusal regülatör tercih edilir?',
      ],
      answers: [
        '7805’in GND ucundan akan yaklaşık 5 mA da girişten çekilir: 5 · 0,249 / (15 · 0,254) = %32,6.',
        `7805: (15 − 5) · 1 = 10 W (büyük soğutucu ister). LM2596: 5 / 0,85 − 5 ≈ ${tr(5 / 0.85 - 5, 1)} W.`,
        'Çıkış gücü değişmez; aynı gücü daha yüksek gerilimden almak için daha az akım yeter: I = P / V.',
        'Hayır. Pil akımının neredeyse tamamı regülatöre gider; mikroamper düzeyinde kendi tüketimi olan bir LDO seçilir.',
        'Anahtarlama yoktur, çıkışta dalgalanma ve yüksek frekans gürültüsü çok azdır. Bazen önce buck, ardından LDO kullanılır.',
      ],
      extend: [
        'LM2596’nın çıkışını 7 V yap, ardına 7805 bağla; toplam verimi tek 7805 ile karşılaştır.',
        'Yükü 20 Ω’dan 10 Ω’a düşür (2,5 W’lık direnç kullan) ve 7805’in ısı uyarısını ne zaman verdiğini bul.',
      ],
    },
    uses: [
      'Araç USB şarj aletleri: 12–14 V’tan 5 V’a buck ile inilir; doğrusal regülatör burada kabı eritecek kadar ısınırdı.',
      'Arduino Uno’nun kendisi: VIN girişindeki doğrusal regülatör yüzünden 12 V beslemede akım sınırı düşer.',
      'Bilgisayar anakartları: işlemcinin yaklaşık 1 V’u, 12 V hattından çok fazlı buck dönüştürücülerle elde edilir.',
    ],
    extend: [
      'Giriş gerilimine karşı iki kolun verimini 7–24 V arasında 6 noktada ölçüp tek grafikte çiz.',
      'Aynı 5 V, 0,25 A yükü 9 V’luk pilden besle; iki regülatörle pil ömrünü hesaplayıp karşılaştır.',
      '7805’in çalışma sıcaklığını T = 25 + P · 65 ile tahmin et ve 125 °C sınırına hangi girişte ulaşıldığını bul.',
    ],
  },

  'l10-mosfet': {
    lab: {
      aim: 'Arduino pininin yarım miliamperle sürdüğü IRLZ44N’in 12 V’luk fanı nasıl anahtarladığını ölçmek; gate geriliminin bölücü etkisini ve PWM ile hız ayarını denemek.',
      theory: [
        'MOSFET gerilimle sürülür: gate ile source arasındaki gerilim eşiği yeterince aşınca drain–source arası küçük bir dirence dönüşür. IRLZ44N lojik seviyelidir, 5 V ile iletime geçer.',
        '220 Ω’luk gate direnci ile 10 kΩ’luk pull-down bir bölücü oluşturur: V_GS = 5 · 10 000 / (10 000 + 220 + 25). Pull-down büyük tutulduğu için kayıp küçüktür.',
        'Gate’e sürekli akım girmez; pinden çekilen akım yalnız bu iki dirençten geçer: 5 V / 10,2 kΩ.',
        'MOSFET kapalıyken fandan akım geçmez, fan üstünde gerilim düşmez ve 12 V’un tamamı drain–source arasında görünür.',
        'Simülatördeki fan 3,5 V’un altında dönmez ve akımı yaklaşık (V − 3,5 + 0,02·V) / 80 Ω’dur; bu yüzden 9 V’ta akım 12 V’takinin 9/12’sinden azdır.',
      ],
      procedure: [
        'Potu %80’e getir. Gate ile source arasına Voltmetre bağla, V_GS’yi yaz.',
        '220 Ω’u seçip üzerinden geçen akımı oku; bunun fan akımından kaç kat küçük olduğunu hesapla.',
        'Potu %20’ye indir; drain–source gerilimini ölç ve bu değerin neden beslemeye eşit olduğunu açıkla.',
        'Potu %80’e geri al, kaynağı 9 V yap ve fan akımını oku; sonra 12 V’a dön.',
        'loop() içine yalnız analogWrite(9, 128); yazıp yükle; fanın ortalama akımını tam açık akımla karşılaştır.',
        'Kodu geri yükle. Arduino GND ile kaynak eksisi arasındaki kabloyu çıkar ve fanın davranışını yaz; kabloyu geri tak.',
      ],
      expected: [
        BASLIK,
        ['V_GS, fan açıkken', V((5 * 10000) / (10000 + 220 + R_PIN)), '4,88 V'],
        ['Pinden gate devresine giden akım', mA(5 / (10000 + 220 + R_PIN), 2), '0,49 mA'],
        ['V_DS, fan kapalıyken', V(12, 1), '12,0 V'],
        ['Fan akımı, kaynak 9 V', mA(FAN(9), 0), '71 mA'],
        ['Fanın ortalama akımı, analogWrite(9, 128)', mA((FAN(12) * 128) / 255, 0), '55 mA'],
      ],
      errors: [
        'Fanı MOSFET ile GND arasına (source tarafına) koymak → fan zayıf döner, MOSFET ısınır → yük artı hat ile drain arasında olmalı.',
        'Arduino GND’sini 12 V kaynağın eksisine bağlamamak → fan açılmaz ya da kendi kendine çalışır → iki GND’yi birleştir.',
        'IRLZ44N yerine IRF540 gibi 10 V’luk bir MOSFET kullanmak → 5 V ile yarım açılır ve ısınır → adında L olan (lojik seviyeli) bir tip seç.',
        'Diyodu ters takmak → MOSFET açılınca diyot kaynağı kısa devre eder → katot (çizgili uç) artı hatta olacak.',
      ],
      questions: [
        'Pull-down 10 kΩ yerine 1 kΩ seçilse V_GS ve pin akımı ne olurdu?',
        '5 A çeken bir motor için R_DS(on) = 0,025 Ω olan MOSFET kaç watt ısınır?',
        'PWM ile sürülürken fan akımı neden ortalama %50’dir ama fan gerilimi anlık olarak hiç 6 V olmaz?',
        'Gate direnci tamamen kaldırılsa Arduino pini neden zorlanır?',
        'Bu devrede fan yerine 12 V, 2 A’lik LED şerit kullanılırsa ne değişir?',
      ],
      answers: [
        `V_GS = 5 · 1000 / 1245 = ${V(5000 / 1245)}, pin akımı ${mA(5 / 1245)}. Hâlâ çalışır ama gereksiz akım harcanır.`,
        `P = 5² · 0,025 = ${tr(25 * 0.025, 2)} W; soğutucusuz da taşınabilir.`,
        'MOSFET ya tam açık ya kapalıdır: fan anlık olarak 12 V ya da 0 V görür. Zamanın yarısında akım geçtiği için ortalama yarıya iner.',
        'Gate bir kondansatör gibidir; açılma anında kısa süre kısa devreye yakın akım çeker. 220 Ω bu darbeyi yaklaşık 5 / 220 = 23 mA ile sınırlar.',
        'MOSFET 2 A’i rahat taşır (0,1 W). Kaynağın en az 2 A vermesi gerekir; diyot artık şart değildir, çünkü LED şerit bobinli bir yük değildir.',
      ],
      extend: [
        'analogWrite değerini pota bağla ve fanın dönmeye başladığı en küçük doluluk oranını bul.',
        'Aynı devreyi ESP32 ile kur; 3,3 V gate geriliminde V_DS’nin nasıl değiştiğini ölç.',
      ],
    },
    uses: [
      '3B yazıcı kartları: ısıtıcı tabla, nozül ve fanlar kart üstündeki MOSFET’lerle sürülür.',
      'LED şerit kısıcıları ve bilgisayar fan kontrolü: PWM doğrudan gate’e uygulanır.',
      'Akü yönetim devreleri: pil ile yük arasındaki aç–kapa elemanı düşük dirençli MOSFET’tir.',
    ],
    extend: [
      'DHT11 ekleyip fan hızını sıcaklığa bağla: 25 °C’de dur, 35 °C’de tam hız, arada doğru orantı.',
      'Aynı yükü NPN transistörle (TIP120) sür; iletimdeki gerilim düşümünü ve ısıyı MOSFET ile karşılaştır.',
      'Fanı açık/kapalı yerine histerezisle yönet (7.11’deki termostat) ve anahtarlama sayısını say.',
    ],
  },

  'l10-hkopru': {
    lab: {
      aim: 'L298N ile sürülen iki motorun gerilim ve akımını tam hızda ve yarım doluluk oranında ölçmek; sürücüde kaybolan gücü hesaplamak ve yön değişiminde akımın işaretini gözlemek.',
      theory: [
        'H-köprüde motor akımı her zaman çaprazdaki iki anahtardan geçer. Çapraz değişince akımın yönü, dolayısıyla dönüş yönü değişir.',
        'Simülatörde her anahtar 1,6 Ω’dur; yolda iki tane olduğundan I = V / (R_motor + 3,2 Ω). Kayıp akımla büyür.',
        'ENA’ya uygulanan PWM köprüyü zamanın D = değer / 255 kadarı açar; motorun ortalama gerilimi D ile orantılıdır.',
        'Sürücünün ısısı P = I² · 3,2 Ω’dur (kanal başına). Gerçek L298N’de düşüm daha çok sabit, yaklaşık 2 V’tur; bu nedenle kayıp küçük akımlarda da büyüktür.',
        'Tezgâhtaki motor sabit 20 Ω’luk bir yük gibidir. Gerçek motor dönerken ters gerilim ürettiği için akımı boşta çok daha küçük, sıkışınca en büyüktür.',
      ],
      procedure: [
        'loop() içindeki satırı motorlar(255, 255); yap ve yükle. Bir motoru seç; gerilimini ve akımını yaz.',
        '12 V ile motor gerilimi arasındaki farkı bul; bunun sürücüde kaybolduğunu I · 3,2 Ω ile doğrula.',
        'Değerleri 128 yap; motorun ortalama gerilimini ve akımını yeniden oku.',
        'Osiloskopta CH1’i pin 5’e bağla (GND kart GND), doluluk oranını ölç.',
        'motorlar(128, -128); yaz; iki motorun akım işaretini ve dönüş yönünü karşılaştır.',
        'motorlar(128, 0); ile yalnız bir motoru çalıştır ve kaynak akımının yarıya inip inmediğine bak.',
      ],
      expected: [
        BASLIK,
        ['Motor gerilimi, 255', V(motorI(12) * 20, 1), '10,3 V'],
        ['Motor akımı, 255', mA(motorI(12), 0), '517 mA'],
        ['Doluluk oranı, 128', yz(128 / 255), '%50,2'],
        ['Ortalama motor gerilimi, 128', V(motorI(12, 128 / 255) * 20), '5,19 V'],
        ['Kaynaktan çekilen akım, iki motor 255', B(2 * motorI(12) + 0.036, 2, 'A'), '1,07 A'],
      ],
      errors: [
        'ENA’daki jumper’ı çıkarıp pine bağlamayı unutmak → motor hiç dönmez → ENA’yı PWM pinine tak ya da jumper’ı geri koy.',
        'IN pinlerini sürüp EN’i 0 bırakmak → kod doğru görünür ama motor durur → analogWrite(ENA, …) satırını denetle.',
        'Motor kaynağının eksisini Arduino GND’sine bağlamamak → motorlar rastgele kıpırdar → ortak GND.',
        'Motoru tam hızda ileri giderken birden geriye almak → gerçek devrede akım iki katına çıkar, sürücü korumaya girer → önce 0 yaz, 100–200 ms bekle.',
      ],
      questions: [
        'Tam hızda bir kanalda kaç watt ısıya gider?',
        '3,7 V’luk bir pille bu motor en çok kaç volt görür?',
        'motorlar(128, 128) ile motora 5,19 V düşüyor. Neden 6 V değil?',
        'Yarım dolulukta motor gücü tam hızdakinin yarısı mı olur?',
        'Aynı köprüyü 0,1 Ω’luk MOSFET’li bir sürücüyle değiştirince motor akımı ne kadar artar?',
      ],
      answers: [
        `P = ${tr(motorI(12), 3)}² · 3,2 ≈ ${tr(motorI(12) ** 2 * 3.2, 2)} W; iki kanalda ≈ ${tr(2 * motorI(12) ** 2 * 3.2, 1)} W.`,
        `3,7 · 20 / 23,2 = ${V((3.7 * 20) / 23.2)} (simülatör modeli). Gerçek L298N’de sabit 2 V düşümle yalnız 1,7 V kalır, motor kalkmayabilir.`,
        'Doluluk oranı %50,2’dir ama açık sürede bile motor 12 V değil 10,3 V görür; ortalama 0,502 · 10,34 = 5,19 V’tur.',
        'Anlık güç açık sürede aynıdır, ortalama güç yarıya iner. Sabit direnç gibi hesaplanan P = V_ort² / R burada yanlış sonuç (dörtte bir) verir.',
        `12 / 20,2 = ${mA(12 / 20.2, 0)}; ${mA(motorI(12), 0)} yerine yaklaşık %15 artar ve sürücü neredeyse ısınmaz.`,
      ],
      extend: [
        'Hızı 0’dan 255’e 20’şer artıran bir rampa yaz; ortalama gerilim–değer doğrusunu çiz.',
        'EN = 255 iken IN1 = IN2 yapıp fren durumunda motor uçlarındaki gerilimi ölç.',
      ],
    },
    uses: [
      'Robot süpürge ve çizgi izleyen robotlar: iki tekerlek iki H-köprüyle bağımsız döner.',
      'Araç camı ve koltuk motorları: tek düğmeyle iki yöne çalışan motorun arkasında H-köprü vardır.',
      'Elektrikli perde, kapı ve antenler: yön ve hız aynı köprüden ayarlanır.',
    ],
    extend: [
      'Seri porttan w, s, a, d harfleriyle aracı yönlendiren bir program yaz; her komutta 300 ms hareket etsin.',
      'Akımı 0,1 Ω’luk şöntle ölç ve motor sıkışmasını (akımın yükselmesini) algılayıp durduran bir koruma ekle.',
      'Yumuşak kalkış ve duruş yaz: hedef hıza her 20 ms’de 5 basamak yaklaş.',
    ],
  },

  'l10-koruma': {
    lab: {
      aim: '12 V’luk bir devrede sigortanın kısa devre anında gördüğü akımı okumak, atmış sigortanın uçlarındaki gerilimle arızayı teşhis etmek ve koruma diyotunun ters bağlantıda akımı kestiğini göstermek.',
      safety: [
        'Kısa devre denemesini yalnız simülatörde yap. Gerçek bir akü ya da Li-ion pil kısa devrede onlarca amper verir; kablo yalıtımı saniyeler içinde erir ve yangın çıkabilir.',
      ],
      theory: [
        'Sigorta seri bir direnç gibidir (simülatörde 0,05 Ω); anma akımı aşılınca erir ve devreyi açar. Normal çalışmada üzerinde neredeyse hiç gerilim düşmez.',
        'Kısa devre akımını yalnız küçük dirençler sınırlar: I = (V_pil − V_D) / (R_iç + R_sigorta + R_ampermetre). Diyodun gerilimi bu akımda yaklaşık 0,9 V’a çıkar.',
        'Atan sigorta açık devredir, akım sıfırlanınca pil geriliminin tamamı onun uçlarında görünür. Voltmetre ile sigorta aramanın yolu budur.',
        'Seri diyot akımı tek yönde geçirir. Pil ters takılırsa akım akmaz, devre korunur; bedeli normal çalışmada kaybolan yaklaşık 0,6–0,7 V’tur.',
        'Simülatörde sigorta anında atar. Gerçek sigorta akım ne kadar büyükse o kadar hızlı erir; anma akımının hemen üstünde dakikalarca dayanabilir.',
      ],
      procedure: [
        'Pilin gerilimini 12 V yap. Ampermetreyi oku; LED akımını (12 − 0,7 − 2,2) / 470 ile karşılaştır.',
        '470 Ω’luk direncin gücünü hesapla ve 0,25 W sınırının altında kaldığını doğrula.',
        'Kısa devre anahtarını kapat; ekrandaki “attı” iletisinde yazan akımı kaydet.',
        'Voltmetre’yi sigortanın iki ucuna bağla ve gerilimi oku. Aynı ölçümü sağlam sigortada da yap.',
        'Anahtarı aç, sigortayı yenile. Pilin iki kablosunu yer değiştir ve ampermetreyi oku.',
        'Pili düzelt, sigortanın atma akımını 0,01 A yap; kısa devre olmadan ne olduğunu gör ve nedenini açıkla.',
      ],
      expected: [
        BASLIK,
        ['Normal akım, 12 V', mA((12 - VD - VF.green) / 470), '19,5 mA'],
        ['Sigortanın gördüğü kısa devre akımı', B((12 - 0.9) / (0.3 + 0.05 + 0.01), 1, 'A'), '30,1 A'],
        ['Atmış sigortanın uçlarındaki gerilim', V(12, 1), '12,0 V'],
        ['Pil ters bağlıyken akım', mA(0), '0,0 mA'],
      ],
      errors: [
        'Sigortayı devrenin eksi hattına ya da yükün yanına koymak → arada kalan kablo korunmaz → artı hatta, pilin hemen çıkışına tak.',
        'Atan sigortayı arızayı gidermeden yenilemek → yeni sigorta da aynı anda atar → önce kısa devreyi (anahtarı) kaldır.',
        'Koruma diyotunu ters takmak → devre pil doğru bağlıyken bile çalışmaz → çizgili uç (katot) yüke bakmalı.',
        'Ampermetreyi pilin iki ucuna doğrudan bağlamak → ölçüm yerine kısa devre olur → ampermetre her zaman yüke seri girer.',
      ],
      questions: [
        'Pilin iç direnci 0,3 Ω yerine 2 Ω olsaydı kısa devre akımı ne olurdu? 0,5 A’lik sigorta yine atar mıydı?',
        'Bu devre için 0,5 A yerine hangi sigorta daha uygun olurdu?',
        'Koruma diyodu 1 A’lik bir yükte kaç watt ısınır? Schottky (0,3 V) olsaydı?',
        'Voltmetre sağlam sigortada neden 0 V’a yakın gösterir?',
        'Evdeki 16 A’lik otomatik sigorta neden insanı elektrik çarpmasından korumaz?',
      ],
      answers: [
        `(12 − 0,9) / (2 + 0,06) ≈ ${tr(11.1 / 2.06, 1)} A; 0,5 A’in çok üstünde olduğu için yine atar.`,
        'Normal akım 20 mA olduğuna göre 1,5–2 katı 30–40 mA eder; bulunabilen en küçük değerlerden 63 mA yeterlidir. 0,5 A yalnız kaba kısa devreyi yakalar.',
        'P = V · I: silisyum diyotta 0,7–0,9 W, Schottky’de 0,3 W.',
        `Direnci çok küçüktür: ${mA(0.0195)} · 0,05 Ω ≈ ${tr(0.0195 * 0.05 * 1000, 1)} mV.`,
        'İnsandan geçen birkaç on miliamper öldürücü olabilir ama 16 A’in çok altındadır. Bunu kaçak akım rölesi (30 mA) yakalar.',
      ],
      extend: [
        'Diyodun yerine P-kanal MOSFET ile ters bağlantı koruması kur ve düşen gerilimi karşılaştır.',
        'Sigortayı PTC ile değiştir; kısa devre kalkınca devrenin kendiliğinden toparlanışını izle.',
      ],
    },
    uses: [
      'Araç sigorta kutusu: her devre kendi kablosunun kaldırabileceği akıma göre ayrı sigortalıdır.',
      'Cep telefonu ve dizüstü pilleri: hücrenin üstünde kısa devre ve aşırı akım koruması bulunur.',
      'Elektrik panoları ve multimetreler: ölçü aletinin akım girişi de içindeki sigortayla korunur.',
    ],
    extend: [
      'Aşırı gerilim koruması ekle: 5,1 V’luk Zener ve sigortayla “crowbar” devresi kurup 12 V verince sigortanın attığını göster.',
      'Şönt direnç ve Arduino ile elektronik sigorta yap: akım sınırı aşınca MOSFET’i kapatsın ve LED ile haber versin.',
      'Kendi projelerinden birinin (ör. 8.6) akımlarını topla, uygun sigorta değerini ve yerini gerekçesiyle seç.',
    ],
  },
};

// ================================================================== Seviye 11 — Devre tasarımı

/** Pil → direnç → LED akımı (pinsiz, iç direnç yok) */
const seri = (v, renk, r) => (v - VF[renk]) / r;
/** Simülatörün ısı modeli: yük oranı k = P / P_anma, zaman sabiti 2 s; ısı 3'ü geçince parça yanar */
const yanma = (k) => 2 * Math.log(k / (k - 3));

const L11 = {
  'l11-surec': {
    lab: {
      aim: 'Yazılı gereksinimlere (8–12 mA, 9 V pil, en az 40 saat) göre üç farklı direnç adayını hesaplamak, prototipte ölçmek ve hangisinin kabul edileceğine ölçüm tablosuyla karar vermek.',
      theory: [
        'Ölçülebilir gereksinim, sınırı sayıyla yazılmış gereksinimdir: “parlak olsun” değil, “8–12 mA”. Test ancak böyle yapılabilir.',
        'LED akımı I = (V_pil − V_F) / R’dir. Kırmızı LED’de V_F ≈ 1,9 V alınır.',
        'Pil ömrü = kapasite / akım. İki gereksinim birbirine karşı çalışır: akım arttıkça parlaklık artar, ömür kısalır.',
        'Hesaptan çıkan direnç çoğu zaman satılmaz; E12 serisinin en yakın değeri (… 680, 820, 1000 …) seçilir ve sonuç yeniden denetlenir.',
        'Gerçek 9 V’luk pil boşaldıkça 7 V’un altına iner. Tasarım yalnız dolu pille değil, bitmeye yakın pille de sınanmalıdır.',
      ],
      design: [
        ['Büyüklük', 'Değer', 'Nasıl seçildi'],
        ['Akım', '8–12 mA', 'Alt sınır parlaklık, üst sınır pil ömrü için'],
        ['Ömür', 'en az 40 saat', '500 mAh pil: akım en çok 500 / 40 = 12,5 mA'],
        ['Direnç gücü', B(seri(9, 'red', 820) ** 2 * 820 * 1000, 0, 'mW'), '820 Ω için; 0,25 W’lık direnç yeterli'],
      ],
      procedure: [
        'Aday olarak 560 Ω, 820 Ω ve 1 kΩ al. Her biri için akımı ve pil ömrünü önce kâğıtta hesapla.',
        'Direnci sırayla bu değerlere getir; ampermetreyi oku ve gereksinim sınırlarıyla karşılaştırıp “geçti / kaldı” yaz.',
        '820 Ω’da direnci seç, üzerindeki gücü oku ve anma gücünün yüzdesini bul.',
        'Pili 7 V yap (zayıflamış pil) ve 820 Ω ile akımı yeniden ölç; gereksinim hâlâ sağlanıyor mu?',
        'LED rengini maviye çevir; aynı dirençle akımın neden azaldığını açıkla, 9 V için uygun yeni direnci seç.',
        'Ölçümlerinden bir karar satırı yaz: seçilen değer, ölçülen akım, hesaplanan ömür ve gerekçe.',
      ],
      expected: [
        BASLIK,
        ['Akım, 560 Ω', mA(seri(9, 'red', 560)), '12,7 mA'],
        ['Akım, 820 Ω', mA(seri(9, 'red', 820)), '8,7 mA'],
        ['Akım, 1 kΩ', mA(seri(9, 'red', 1000)), '7,2 mA'],
        ['Pil ömrü, 820 Ω (500 mAh)', B(0.5 / seri(9, 'red', 820), 1, 'saat'), '57,4 saat'],
        ['Akım, 820 Ω ve 7 V pil', mA(seri(7, 'red', 820)), '6,3 mA'],
      ],
      errors: [
        'Gereksinimi ölçülemez yazmak (“pil uzun gitsin”) → prototip bitince geçti mi kaldı mı tartışılır → her maddeye sayı ve birim ekle.',
        'Hesaplanan değeri standart seriye yuvarlayıp yeniden ölçmemek → akım fark edilmeden sınırı aşar → seçimden sonra testi yinele.',
        'Aynı anda iki şeyi (direnç ve LED rengi) değiştirmek → farkın nedeni anlaşılmaz → her turda tek değişiklik yap.',
        'Yalnız dolu pille denemek → ürün ilk hafta sonra sönük kalır → en düşük pil gerilimini de test listesine yaz.',
      ],
      questions: [
        '560 Ω iki gereksinimden hangisini karşılar?',
        '7 V’ta da en az 8 mA isteniyorsa direnç en çok kaç ohm olabilir?',
        'Bu direnç takılırsa dolu pilde akım kaç mA olur? Sonuç neyi gösteriyor?',
        'Akımı pil geriliminden bağımsız tutmak için devreye ne eklenebilir?',
        'Mavi LED (V_F ≈ 3 V) ile 9 V’ta 10 mA için hesap direnci ve seçeceğin standart değer nedir?',
      ],
      answers: [
        `Hiçbirini: akım ${mA(seri(9, 'red', 560))} (en çok 12 mA istenir), ömür 500 / 12,7 ≈ ${tr(500 / 12.7, 0)} saat (en az 40 istenir). İkisi de az farkla kaçar.`,
        `(7 − 1,9) / 0,008 ≈ ${tr(5.1 / 0.008, 0)} Ω.`,
        `(9 − 1,9) / 637 ≈ ${tr((7.1 / 637.5) * 1000, 1)} mA: aralıkta kalır ama üst sınıra pay azdır. Pil gerilimi geniş bir aralıkta değişince tek dirençle iki sınırı birden tutturmak zorlaşır.`,
        'Sabit akım kaynağı: iki transistörlü devre ya da LM317 ile akım regülatörü. Pil düşerken akım değişmez.',
        `(9 − 3) / 0,010 = ${tr(600, 0)} Ω; 560 Ω (10,7 mA) ya da 680 Ω (8,8 mA) seçilir.`,
      ],
      extend: [
        '9 V yerine iki AA pil (3 V) kullan; aynı gereksinimleri sağlayan direnci ve ömrü (2000 mAh) bul.',
        'Gereksinime “kutu içinde 50 °C’ye kadar çalışır” maddesini ekle ve hangi parçaların etkileneceğini yaz.',
      ],
    },
    uses: [
      'Ürün geliştirme ekipleri: her tasarım, sayısal gereksinim listesi ve test raporuyla ilerler.',
      'Okul projeleri ve yarışma robotları: puanlama kuralları gereksinim olarak yazılınca tasarım tartışması kısalır.',
      'Acil çıkış lambaları: yönetmelik en az parlaklığı ve en az çalışma süresini sayıyla ister.',
    ],
    extend: [
      '6.1–8.6 arası bir projeni seç; ona geriye dönük beş maddelik gereksinim listesi yazıp prototipi sına.',
      'Sabit akım kaynaklı LED devresini kur ve 7–9 V arasında akımın değişmediğini ölçümle göster.',
      'Üç direnç adayı için parlaklık, ömür ve maliyeti puanlayan bir karar tablosu hazırla.',
    ],
  },

  'l11-datasheet': {
    lab: {
      aim: '9 V’a bağlı dirençlerin harcadığı gücü ölçüp anma gücünün yüzde kaçında çalıştıklarını bulmak; anma gücü çok aşılınca parçanın kaç saniyede yandığını gözlemek.',
      safety: [
        'Gerçekte 0,8 W harcayan 0,25 W’lık direnç birkaç saniyede 200 °C’nin üstüne çıkar ve duman çıkarır. Yakma denemesini yalnız simülatörde yap; ısınmış parçaya dokunma.',
      ],
      theory: [
        'Datasheet’teki “mutlak en büyük” değerler hasar sınırıdır, çalışma noktası değildir. Tasarım “önerilen çalışma” değerlerine göre yapılır.',
        'Dirençte güç P = V² / R’dir. Gerilim sabitken direnci yarıya indirmek gücü iki katına çıkarır.',
        '%50 kuralı: sürekli çalışan bir direncin harcadığı güç, anma gücünün yarısını geçmemelidir. Kapalı ve sıcak kutuda pay daha da büyütülür.',
        'Simülatörün ısı modelinde parça yaklaşık 2 s’lik bir zaman sabitiyle ısınır; harcanan güç anma gücünün 3 katını geçerse kısa süre sonra yanar.',
        'Gerçek direncin yanma süresi hava akımına, bacak boyuna ve markaya göre değişir; simülatördeki saniye değeri yalnız örnektir.',
      ],
      procedure: [
        'Direnci 470 Ω yap (0,25 W). Gücü hesapla, sonra direnci seçip oku; anma gücünün yüzdesini yaz.',
        'Değeri 1 kΩ ve 330 Ω yaparak yinele; %50 kuralını sağlayanı işaretle.',
        '330 Ω’un anma gücünü 0,5 W yap ve yüzdeyi yeniden bul.',
        'Direnci 100 Ω, 0,25 W yap; yanma iletisi gelene kadar geçen süreyi kronometreyle ölç.',
        'Yanan direncin yerine yenisini koy; 100 Ω için gereken en küçük standart anma gücünü seç ve 30 s çalıştırıp denetle.',
        'Direncin datasheet’ini Özellikler’den aç; anma gücünün hangi ortam sıcaklığı için verildiğini bul.',
      ],
      expected: [
        BASLIK,
        ['Güç, 470 Ω', B(81 / 470 * 1000, 0, 'mW'), '172 mW'],
        ['Güç, 1 kΩ', B(81 / 1000 * 1000, 0, 'mW'), '81 mW'],
        ['Güç, 330 Ω', B(81 / 330 * 1000, 0, 'mW'), '245 mW'],
        ['Yük oranı, 470 Ω ve 0,25 W', yz(81 / 470 / 0.25, 0), '%69'],
        ['Yanma süresi, 100 Ω ve 0,25 W', B(yanma(0.81 / 0.25), 1, 's'), '5,0 s'],
      ],
      errors: [
        'Gücü yalnız akımla tahmin etmek (“27 mA azdır”) → 330 Ω, 0,25 W’ın sınırında çalışır ve çok ısınır → her zaman P = V · I ya da V² / R hesapla.',
        'Mutlak en büyük değeri tasarım değeri sanmak → parça bir süre çalışır, sonra beklenmedik anda bozulur → “recommended operating” satırını kullan.',
        'Yanan direnci aynısıyla değiştirmek → yenisi de aynı sürede yanar → önce gücü ya da değeri düzelt.',
        'Anma gücünü artırınca direncin daha az ısı üreteceğini sanmak → watt aynıdır, yalnız sıcaklık düşer → üretilen ısıyı azaltmak için direnci büyüt.',
      ],
      questions: [
        '470 Ω, 0,25 W bu devrede çalışır mı, %50 kuralına uyar mı?',
        '9 V’ta %50 kuralıyla 0,25 W’lık bir dirençten en az kaç ohm seçilmelidir?',
        '100 Ω yanınca akım neden sıfır olur? Her parça böyle mi bozulur?',
        'Direnç 70 °C’lik bir kutuda çalışacaksa anma gücü neden azaltılır?',
        '330 Ω’u iki adet 165 Ω’luk seri dirençle değiştirirsen her biri kaç mW harcar?',
      ],
      answers: [
        `Çalışır, yanmaz; ama yük oranı ${yz(81 / 470 / 0.25, 0)} olduğu için %50 kuralına uymaz. 0,5 W’lık seçilir.`,
        `R = V² / P = 81 / 0,125 = ${tr(81 / 0.125, 0)} Ω; en yakın büyük standart değer 680 Ω.`,
        'Direnç gövdesi koparak açık devre olur. Bazı parçalar (diyot, transistör, seramik kondansatör) ise çoğu zaman kısa devre olarak bozulur ve arızayı büyütür.',
        'Direncin ulaşabileceği en yüksek sıcaklık sabittir. Ortam sıcaksa ısınmaya kalan pay küçülür; datasheet’teki eğri 70 °C’nin üstünde doğrusal düşer.',
        `Toplam güç aynıdır (${B((81 / 330) * 1000, 0, 'mW')}); eşit paylaşırlar, her biri yaklaşık ${tr((81 / 330) * 500, 0)} mW harcar.`,
      ],
      extend: [
        '120 Ω, 0,25 W’ı 20 s çalıştır: neden kızarır ama simülatörde yanmaz? Yük oranını hesapla.',
        'Pili 12 V yap ve %50 kuralına uyan en küçük standart direnci (0,5 W) bul.',
      ],
    },
    uses: [
      'Saç kurutma makinesi ve ısıtıcıların direnç telleri: tam da ısınsın diye, gücü hesaplanarak seçilir.',
      'Güç kaynağı tasarımı: her parçanın gerilim, akım ve sıcaklık payı bir tabloda izlenir.',
      'Arıza onarımı: kararmış bir direnç, çoğu zaman kendisi değil arkasındaki parçanın kısa devre olduğunu gösterir.',
    ],
    extend: [
      'Bir LED, bir 1N4007 ve bir 2N2222’nin datasheet’inden üçer sınır değer çıkar ve kendi devrendeki değerlerle oranla.',
      'Direncin sıcaklığını ısıl dirençle tahmin et: 0,25 W’lık tipik direnç için yaklaşık 200–250 °C/W al ve üç güç için sıcaklık hesapla.',
      'Yük oranını renklerle gösteren (yeşil, sarı, kırmızı) bir “stres tablosu” hazırlayıp 8.6 devresine uygula.',
    ],
  },

  'l11-butce': {
    lab: {
      aim: 'MCU’su düşük güçlü bir modelle değiştirilen sistemin blok akımlarını tek tek ölçüp toplamla karşılaştırmak; regülatör ısısını, verimi ve pil ömrünü yeni bütçeyle hesaplamak.',
      theory: [
        'Güç bütçesi bir toplama tablosudur: aynı 5 V hattındaki blokların akımları toplanır, üstüne regülatörün kendi tüketimi (yaklaşık 5 mA) eklenir.',
        'Bloklar burada dirençle temsil edilir: I = 5 V / R. MCU 200 Ω yapılınca 25 mA çeker.',
        'Doğrusal regülatörde pilden çekilen akım yük akımına eşittir; aradaki (V_pil − 5) · I ısıya gider.',
        'Verim η = P_yük / P_pil. Kaynak gerilimi 5 V’a yaklaştıkça verim artar, ama 7805 en az 7 V ister.',
        'Pil ömrü hesabında kapasitenin tamamı değil, yaklaşık %80’i kullanılabilir sayılır.',
      ],
      design: [
        ['Büyüklük', 'Değer', 'Nasıl seçildi'],
        ['MCU (200 Ω)', mA(5 / 200, 0), 'Uyku kipi olmayan, düşük frekanslı çalışma'],
        ['SENSOR (500 Ω)', mA(5 / 500, 0), 'Sürekli açık'],
        ['EKRAN (250 Ω)', mA(5 / 250, 0), 'Anahtarla kapatılabilir'],
        ['7805 kendi tüketimi', mA(0.005, 0), 'Tipik değer; yükten bağımsız'],
      ],
      procedure: [
        'MCU direncini 200 Ω yap. Üç bloğu tek tek seçip akımlarını yaz ve topla.',
        'Ampermetredeki pil akımını oku; toplamla arasındaki farkın nereden geldiğini açıkla.',
        '7805’i seç, üzerindeki gücü oku ve (V_pil − 5) · I_yük ile karşılaştır.',
        'Verimi hesapla: bloklara giden güç / pilden çekilen güç.',
        'Ekran anahtarını aç; yeni akımı ölç ve 400 mAh kullanılabilir kapasiteyle ömrü iki durum için bul.',
        'Pili 7,4 V yap (iki Li-ion hücre); akımın değişmediğini, ısının ise azaldığını göster.',
      ],
      expected: [
        BASLIK,
        ['Pil akımı, ekran açık', mA(5 / 200 + 5 / 500 + 5 / 250 + 0.005), '60,0 mA'],
        ['Pil akımı, ekran kapalı', mA(5 / 200 + 5 / 500 + 0.005), '40,0 mA'],
        ['7805 ısısı, ekran açık, 9 V', B(4 * 0.055 * 1000, 0, 'mW'), '218 mW'],
        ['7805 ısısı, ekran açık, 7,4 V', B(2.4 * 0.055 * 1000, 0, 'mW'), '130 mW'],
        ['Verim, ekran açık, 9 V', yz((5 * 0.055) / (9 * 0.06), 0), '%51'],
      ],
      errors: [
        'Regülatörün kendi tüketimini unutmak → ölçülen akım hesaptan hep birkaç mA fazla çıkar → tabloya ayrı satır olarak ekle.',
        'Akımları farklı gerilim hatlarında doğrudan toplamak → buck kullanılan devrede sonuç yanlış olur → farklı hatlarda gücü (watt) topla.',
        'Tepe akımı yerine yalnız ortalamayı yazmak → radyo gönderirken kart sıfırlanır → bütçeye “en çok” sütunu ekle.',
        'Anahtarı eksi hatta değil, sinyal hattında aramak → ekran kapalıyken bile akım çeker → bloğun beslemesini kesen anahtar kullan.',
      ],
      questions: [
        'Bu sistem 400 mAh ile ekran açıkken ve kapalıyken kaç saat çalışır?',
        'Ekran her dakikanın yalnız 6 saniyesinde açılsa ortalama akım ve ömür ne olur?',
        '7,4 V’luk pile geçmek pil akımını değiştirmediyse ne kazandırdı?',
        '7805 yerine %90 verimli bir buck kullanılırsa 9 V’luk pilden ortalama kaç mA çekilir (ekran açık)?',
        'Hangi bloğu iyileştirmek ömrü en çok uzatır? Nasıl anlarsın?',
      ],
      answers: [
        `Açık: 400 / 60 ≈ ${tr(400 / 60, 1)} saat. Kapalı: 400 / 40 = ${tr(400 / 40, 0)} saat.`,
        `40 + 20 · 0,1 = 42 mA; 400 / 42 ≈ ${tr(400 / 42, 1)} saat. Ekranı kapatmaya çok yakın bir kazanç.`,
        `Isı ${B(220, 0, 'mW')} yerine ${B(132, 0, 'mW')} olur ve verim %51’den ${yz((5 * 0.055) / (7.4 * 0.06), 0)}’ye çıkar: aynı işi daha az enerjiyle yapar.`,
        `P = 5 · 0,055 / 0,9 ≈ ${tr((0.275 / 0.9) * 1000, 0)} mW; / 9 V ≈ ${tr((0.275 / 0.9 / 9) * 1000, 0)} mA.`,
        'En çok çeken bloğu: burada MCU (25 mA). Tablodaki yüzde sütunu hangi satırın baskın olduğunu gösterir; 5 mA’lik satırı yarılamak pek bir şey değiştirmez.',
      ],
      extend: [
        'LM2596’yı 7805’in yerine tak; giriş akımını ölç ve %85 verimle hesapladığınla karşılaştır.',
        'MCU’ya uyku kipi ekle: 100 ms çalışma, 900 ms uyku (0,1 mA). Ortalama akımı hesapla.',
      ],
    },
    uses: [
      'Akıllı saat ve kulaklıklar: her bloğun mikroamper düzeyinde bütçesi tutulur.',
      'Uydu ve hava istasyonları: gündüz üretilen enerji ile gece harcanan enerji satır satır dengelenir.',
      'Otomobil elektroniği: park halindeki araçta toplam çekişin birkaç on miliamperi geçmemesi istenir.',
    ],
    extend: [
      '8.4’teki LCD’li termometre için parça parça güç bütçesi yap ve 4 AA pille ömrünü hesapla.',
      'Arduino’nun uyku kütüphanesiyle ortalama akımı düşüren bir program planla; hangi olayın onu uyandıracağını seç.',
      'Bütçeni bir hesap tablosuna çevir: her blok için akım, çalışma oranı, ortalama ve yüzde sütunları olsun.',
    ],
  },

  'l11-guvenilir': {
    lab: {
      aim: 'Yüzen giriş ile çekme dirençli girişi aynı devrede karşılaştırmak; dahili ve dış pull-up direncinin buton basılıyken çektiği akımı ölçmek ve en kötü durumu hesaplamak.',
      theory: [
        'Giriş pini neredeyse hiç akım çekmez. Hiçbir yere bağlı değilse gerilimi belirsizdir; gerçek devrede çevredeki elektrik alanlarıyla değişir, simülatörde 0 V okunur.',
        'Pull-up direnci bırakılmış butonda pini 5 V’a çeker, basılınca GND kazanır. Basılı durumda dirençten I = 5 V / R akar.',
        'Dahili pull-up yaklaşık 35 kΩ’dur (datasheet 20–50 kΩ verir). Uzun kabloda ya da gürültülü ortamda daha güçlü bir dış direnç (ör. 10 kΩ) kullanılır.',
        'Pull-up küçüldükçe gürültüye dayanım artar, basılı akım da artar: seçim bir dengedir.',
        'En kötü durum hesabı, toleransların hepsini aynı anda zorlayan uca götürür: büyük gerilim, küçük direnç, küçük V_F.',
      ],
      procedure: [
        'Başlangıç koduyla (INPUT) buton bırakılmışken pin 2’nin gerilimini ve seri porttaki yazıyı oku; bunun neden güvenilmez olduğunu yaz.',
        'Kod görevini yap (INPUT_PULLUP). Buton bırakılmışken pin 2’nin gerilimini yeniden ölç.',
        'Butonu basılı tut; butondan geçen akımı, LED akımını ve pin 13 gerilimini yaz.',
        'Kodu INPUT’a geri al, pin 2 ile 5V arasına 10 kΩ ekle. Basılı akımı yeniden ölç.',
        'Dış direnci 1 kΩ ve 100 kΩ yap; akımı her değer için ölçüp dahili dirençle aynı tabloya geçir.',
        'VCC–GND arasına 100 nF seramik kondansatör ekle; gerçek kartta nereye konulacağını şemada işaretle.',
      ],
      expected: [
        BASLIK,
        ['Pin 2, bırakılmış, INPUT_PULLUP', V(5), '5,00 V'],
        ['Buton akımı, dahili pull-up', mA(5 / 35000, 3), '0,143 mA'],
        ['Buton akımı, 10 kΩ dış pull-up', mA(5 / 10000, 2), '0,50 mA'],
        ['LED akımı, basılıyken', mA(led('red')), '12,7 mA'],
        ['Pin 13 gerilimi, basılıyken', V(5 - led('red') * R_PIN), '4,68 V'],
      ],
      errors: [
        'Butonu pin ile 5V arasına bağlayıp INPUT_PULLUP kullanmak → basılı da bırakılmış da HIGH okunur → pull-up ile buton GND’ye gider.',
        'if (digitalRead(2) == HIGH) koşulunu “basıldı” sanmak → LED ters çalışır → pull-up’ta basılı = LOW.',
        'Dekuplaj kondansatörünü kartın öbür ucuna koymak → yük değişince entegre rastgele sıfırlanır → VCC–GND bacaklarının dibine tak.',
        'Yalnız tipik değerlerle hesap yapmak → on karttan biri sınır dışında kalır → en kötü durum satırını da yaz.',
      ],
      questions: [
        'Simülatörde yüzen pin hep 0 V okuyor. Gerçek kartta aynı kod neden kendi kendine “BASILDI” yazabilir?',
        'Dahili pull-up 20–50 kΩ arasında değişebiliyorsa basılı akım hangi aralıktadır?',
        '1 kΩ pull-up seçilse basılı akım ne olur, pille çalışan bir kumandada neden istenmez?',
        '5 V ± %5 besleme, 220 Ω ± %5 direnç ve en küçük V_F = 1,8 V ile LED akımı en çok kaç mA olur (pin direnci dahil)?',
        '100 nF’lık bir kondansatör 50 mA’lik ani çekişi 1 µs taşırsa gerilimi ne kadar düşer?',
      ],
      answers: [
        'Boştaki pin anten gibi davranır; elin yaklaşması bile gerilimi eşiğin iki yanına oynatır. Simülatör bu gürültüyü modellemez.',
        `5 / 50 kΩ = ${mA(5 / 50000, 2)} ile 5 / 20 kΩ = ${mA(5 / 20000, 2)} arasında.`,
        `${mA(5 / 1000, 0)}. Tuş uzun basılı kalırsa ya da bir eşyanın altında sıkışırsa pil gereksiz yere biter.`,
        `(5,25 − 1,8) / (209 + 25) = ${mA(3.45 / 234)}; tipik ${mA(led('red'))} değerinden yaklaşık ${yz(3.45 / 234 / led('red') - 1, 0)} fazla.`,
        `ΔV = I · t / C = 0,05 · 1·10⁻⁶ / 100·10⁻⁹ = ${V((0.05 * 1e-6) / 100e-9, 1)}. Daha uzun çekişler için yanına 10 µF eklenir.`,
      ],
      extend: [
        'Butona paralel 100 nF ekle; pull-up ile zaman sabitini (R · C) hesapla ve sıçramayı nasıl süzdüğünü açıkla.',
        'Parça toleranslarını açıp devreyi beş kez yeniden başlat; LED akımının dağılımını kaydet.',
      ],
    },
    uses: [
      'Asansör ve makine acil durdurma düğmeleri: kablo kopunca da güvenli tarafa düşecek biçimde direnç yönü seçilir.',
      'Bilgisayar anakartları: yüzlerce küçük seramik kondansatör entegrelerin dibinde dekuplaj yapar.',
      'Otomotiv elektroniği: −40 ile +125 °C arasında en kötü durum hesabı olmadan parça onaylanmaz.',
    ],
    extend: [
      'Butona seri 1 kΩ koruma direnci ekle; pin yanlışlıkla OUTPUT HIGH yapılırsa akımın nasıl sınırlandığını hesapla.',
      'LED devresi için rastgele toleranslarla 20 deneme hesaplayan bir program yaz; en büyük ve en küçük akımı bul (Monte Carlo).',
      'Watchdog zamanlayıcısını araştır; programın takıldığında kendini nasıl yeniden başlatabileceğini küçük bir örnekle göster.',
    ],
  },

  'l11-uretim': {
    lab: {
      aim: 'Gösterge devresinin ölçülen çalışma noktasını, malzeme listesini ve SPICE dosyasını birbirleriyle tutarlı biçimde belgelemek; başkasının aynı devreyi yalnız belgelerden kurabildiğini göstermek.',
      theory: [
        'Malzeme listesi (BOM) her parçanın adını, tam değerini, adedini ve fiyatını içerir. “Direnç, 1 adet” yetmez; “680 Ω, 0,25 W, %5” gerekir.',
        'Belgeye yazılan güç değerleri ölçümle desteklenir: P_direnç = I² · R, P_LED = V_F · I. Toplamları pilin verdiği güce eşittir.',
        'SPICE dosyasında her satır bir parçadır; harf türü, ardından düğüm numaraları ve değer gelir. Düğüm 0 her zaman GND’dir.',
        'Birim maliyet = değişken maliyet + sabit maliyet / adet. Kart çizimi ve kutu kalıbı gibi sabit giderler adet arttıkça bölünür.',
        'İz direnci R = ρ · L / (w · t)’dir. 10 mA’lik gösterge devresinde önemsizdir, amper taşıyan izlerde genişlik hesapla seçilir.',
      ],
      design: [
        ['Büyüklük', 'Değer', 'Nasıl seçildi'],
        ['R1', '680 Ω, 0,25 W, %5', 'Güç payı: 69 mW / 250 mW'],
        ['LED1', 'Yeşil, 5 mm', 'V_F ≈ 2,2 V'],
        ['V1', '9 V pil + klips', 'Klips BOM’a ayrı satır olarak yazılır'],
      ],
      procedure: [
        'LED akımını, dirençteki gerilimi ve LED’in gerilimini ölç; üç değeri belgeye yaz.',
        'Direncin ve LED’in gücünü hesapla; toplamı pilin verdiği güçle karşılaştır.',
        'Malzeme listesini aç; her satırda değer, güç ve adet bilgisinin tam olup olmadığını denetle, eksikleri not et.',
        '⚙ Ayarlar → Dışa aktar menüsünden SPICE dosyasını indir, metin düzenleyicide aç ve R1 satırını oku: iki düğümü ve değeri yaz.',
        'Direnci 1 kΩ yap, projeyi “v2” adıyla yeniden dışa aktar; iki sürüm arasındaki farkı bir satırlık değişiklik notuna dök.',
        'Belgelerini bir arkadaşına ver; devreyi yalnız onlara bakarak kurmasını iste ve sorduğu her soruyu belgeye ekle.',
      ],
      expected: [
        BASLIK,
        ['LED akımı', mA(seri(9, 'green', 680)), '10,1 mA'],
        ['Dirençte harcanan güç', B(seri(9, 'green', 680) ** 2 * 680 * 1000, 1, 'mW'), '68,7 mW'],
        ['LED’de harcanan güç', B(seri(9, 'green', 680) * VF.green * 1000, 1, 'mW'), '21,8 mW'],
        ['Pilin verdiği güç', B(9 * seri(9, 'green', 680) * 1000, 1, 'mW'), '90,5 mW'],
        ['SPICE dosyasında R1’in değeri', '680', '680'],
      ],
      errors: [
        'BOM’da yalnız elektronik parçaları yazmak → sipariş gelince pil klipsi ve kutu eksik kalır → mekanik parçaları ve kabloyu da ekle.',
        'Şemayı değiştirip BOM’u güncellememek → 1 kΩ yerine 680 Ω sipariş edilir → her değişiklikte sürüm numarasını artır, belgeleri birlikte üret.',
        'LED’in ayak izini ters çizmek → bütün kartlarda LED yanmaz → anot–katot işaretini kartın üstüne (serigrafi) bas ve ilk örneği dene.',
        'Sınırda kalan değerleri not etmemek → sonraki sürümde biri 220 Ω takar → belgede izin verilen aralığı yaz.',
      ],
      questions: [
        'Pilden çekilen gücün yüzde kaçı ışık veren parçaya gidiyor? Kalan ne oluyor?',
        'Değişken maliyet 12 TL, sabit gider 900 TL. 60 adette birim maliyet nedir?',
        'SPICE listesinde “R1 N001 N002 680” satırı neyi anlatır?',
        '0,3 mm genişlikte, 100 mm uzunlukta ve 35 µm kalınlıkta bir bakır izin direnci kaç ohm’dur?',
        'Aynı direnci 0402 kılıfla (1 × 0,5 mm) seçmek elle montajda neden sorun çıkarır?',
      ],
      answers: [
        `V_F / V_pil = 2,16 / 9 ≈ ${yz(2.1644 / 9, 0)}. Kalanı dirençte ısıya dönüşür; pil gerilimi LED’e yaklaştıkça oran artar.`,
        `12 + 900 / 60 = ${tr(12 + 900 / 60, 0)} TL.`,
        'R1 adlı 680 Ω’luk direnç N001 ve N002 düğümleri arasındadır: bir ucu pilin artısında, öbür ucu LED’in anodunda.',
        `1,72·10⁻⁸ · 0,1 / (0,3·10⁻³ · 35·10⁻⁶) ≈ ${tr((1.72e-8 * 0.1) / (0.3e-3 * 35e-6), 2)} Ω.`,
        'Havya ucu parçadan büyüktür, parça cımbızla zor tutulur ve kolayca ters döner ya da kaybolur. Elle montajda 0805 ya da delikli parça seçilir.',
      ],
      extend: [
        'Aynı devreyi 100 adet için fiyatlandır: kart, işçilik ve %3 hatalı ürün payını da hesaba kat.',
        'Dışa aktar → PCB tasarla ile kartı yerleştir, tasarım kuralı denetimini çalıştır ve sonucu belgeye ekle.',
      ],
    },
    uses: [
      'Elektronik üretim firmaları: müşteriden Gerber, BOM ve yerleşim dosyası olmadan kart dizgisi başlamaz.',
      'Açık kaynak donanım projeleri: şema ve BOM paylaşıldığı için dünyanın her yerinde aynı kart yapılabilir.',
      'Bakım ve onarım: yıllar sonra bozulan bir kart ancak belgesi varsa doğru parçayla onarılır.',
    ],
    extend: [
      'Devrene bir anahtar ve pil göstergesi ekleyip v2’yi çıkar; değişiklik geçmişini tabloda tut.',
      'Ürettiğin SPICE dosyasını ngspice ya da LTspice’ta açıp LED akımını buradaki ölçümle karşılaştır.',
      'Kutusunu da tasarla: kart boyu, vida yerleri ve LED deliği için ölçülü bir çizim hazırla.',
    ],
  },
};

// ================================================================== Seviye 12 — Mini projeler

const R_BUZ = 200; // Ω — simülatördeki buzzer
const R_TT = 7.5; // Ω — TT motorun sargı direnci
/** tone(): kare dalganın yarısında akım akar */
const buzOrt = 5 / (R_BUZ + R_PIN) / 2;
/** Oval pist: iki düzlük (140 cm) ve iki yarım daire (yarıçap 55 cm) */
const OVAL = 2 * 140 + 2 * Math.PI * 55;

const L12 = {
  'l12-park': {
    lab: {
      aim: 'Üç bölgeli park sensörünü sınır değerleriyle birlikte sınamak; YAVAS bölgesindeki bip süresini ve aralığını, DUR bölgesindeki sesi ölçüp koddaki sayılarla karşılaştırmak.',
      theory: [
        'Program her turda ölçer, sınıflandırır, uyarır. Sınıflandırma if / else if zinciridir; en dar bölge (DUR) en önce sorulur.',
        'Yankı süresi t = 2d / v’dir; 58’e bölününce santimetre çıkar. Tam sayı bölmesi yüzünden sonuç bir alt sayıya kesilir.',
        'tone(8, 1500, 60) 60 ms’lik tek bip verir ve beklemeden döner. Bipler arası süre bu yüzden tur süresidir: delay(150) + yankı süresi.',
        'tone(8, 2000) süresizdir: noTone() gelene kadar çalar. DUR bölgesinden çıkınca ses, başka bir tone ya da noTone çağrısıyla değişir.',
        'Buzzer’a kare dalga gider; akım yalnız HIGH yarısında akar: ortalama I = 5 / (200 + 25) / 2.',
      ],
      design: [
        ['Büyüklük', 'Değer', 'Nasıl seçildi'],
        ['DUR', '20 cm’den yakın', 'Sürekli 2000 Hz, pin 13 HIGH'],
        ['YAVAS', '20 cm ile 60 cm arası (20 dahil)', '60 ms’lik 1500 Hz bip, her turda bir'],
        ['OK', '60 cm ve ötesi', 'Sessiz, pin 13 LOW'],
      ],
      procedure: [
        'Kod görevini bitir, ardından mesafeOlc() içine süreyi yazdıran bir satır ekle. Engeli 45 cm yapıp süreyi ve durumu kaydet.',
        'Osiloskop ekle: CH1 pin 8, GND kartın GND’si, zaman / bölme 20 ms. Bipin süresini ve iki bip arasını ölç.',
        'Zaman / bölmeyi 0,2 ms yap; bipin içindeki kare dalganın frekansını 45 cm’de ve 15 cm’de ölç.',
        '15 cm’de pin 13’ün gerilimini Voltmetre ile ölç ve LED’in yandığını gör. Gerilim yüksek olduğu hâlde LED yanmasaydı ilk bakılacak yer LED’in yönüdür: anot (uzun bacak) dirence bakmalı.',
        'Sınır testi yap: mesafeyi 19, 20, 59 ve 60 cm’ye getir; beklediğin ve okuduğun durumu bir tabloda yan yana yaz.',
        'delay(150) yerine delay(400) yaz; bip aralığını yeniden ölç ve sürücünün ne kadar geç uyarılacağını yorumla.',
      ],
      expected: [
        BASLIK,
        ['Yankı süresi, 45 cm', B((2 * 45) / 0.0343, 0, 'µs'), '2619 µs'],
        ['Bip süresi, YAVAS', ms(0.06), '60 ms'],
        ['İki bip arası, 45 cm', ms(0.15 + (2 * 45) / 34300, 1), '152,5 ms'],
        ['Ses frekansı, YAVAS', B(1500, 0, 'Hz'), '1500 Hz'],
        ['Ses frekansı, DUR', B(2000, 0, 'Hz'), '2000 Hz'],
        ['Buzzer’ın ortalama akımı, DUR', mA(buzOrt), '11,1 mA'],
      ],
      errors: [
        'Zinciri cm < 60 ile başlatmak → 10 cm’de bile YAVAS yazar, DUR hiç gelmez → en küçük sınırı en üste koy.',
        'OK dalında noTone() yazmamak → engel uzaklaşınca da ses sürer → her dalda üç çıkışın da durumunu belirle.',
        'LED’i ters bağlamak → pin 13 yükselir ama LED yanmaz → anodu dirence, katodu GND’ye çevir.',
        'pulseIn’in 0 döndürdüğü durumu DUR saymak → gerçekte önü boşken alarm çalar → cm == 0 için ayrı bir “ölçüm yok” dalı ekle.',
      ],
      questions: [
        '45 cm’de bipin aralığı neden tam 150 ms değil?',
        '2 km/h ile yaklaşan araç, bir ölçüm turunda (≈150 ms) kaç cm yol alır?',
        '19,6 cm’deki bir engel için hangi durum yazılır?',
        'Sınırın hemen üstünde ölçüm 59 ile 60 arasında gidip gelirse ne duyulur? Nasıl önlenir?',
        'Bip ile sürekli ses arasında LED’den başka bir görsel uyarı eklemek neden yararlıdır?',
      ],
      answers: [
        `Tura yankının beklenme süresi de eklenir: 2 · 45 / 34 300 ≈ ${tr((90 / 34300) * 1000, 1)} ms.`,
        `2 km/h ≈ 55,6 cm/s; 0,15 s’de ≈ ${tr(55.56 * 0.15, 1)} cm.`,
        `Süre yaklaşık ${tr((2 * 19.6) / 0.0343, 0)} µs’dir; 58’e tam sayı bölümü 19 verir ve 19 < 20 olduğu için DUR yazılır.`,
        'Ses kesik kesik gelir, durum yazısı sürekli değişir. Geri dönüş sınırını birkaç cm öteye koymak (histerezis) ya da ölçümleri ortalamak çözer.',
        'Gürültülü ortamda ya da işitme engelli kullanıcıda ses tek başına yetmez; önemli uyarı iki ayrı yolla verilir.',
      ],
      extend: [
        'Bölge değişmedikçe seri porta yazmayan bir sürüm yap.',
        'Histerezis ekle: DUR’a 20 cm’de gir, 25 cm’de çık. Sınır testini yinele.',
      ],
    },
    uses: [
      'Araç park asistanları: dört ya da altı sensörün en küçük okuması aynı bölge mantığıyla sese çevrilir.',
      'Forklift ve iş makinesi yaklaşma uyarıları: insan yaklaşınca önce ses, sonra hız sınırlaması gelir.',
      'Garaj ve otopark dolu–boş göstergeleri: her yerin üstündeki sensör mesafeden aracın varlığını anlar.',
    ],
    extend: [
      'Ölçümü üç kez alıp ortancasını kullan; simülatörde fark görülmese de gerçek sensörde neden gerektiğini açıkla.',
      'Sekiz LED’lik çubuk gösterge ekle; mesafeyi map() ile yanan LED sayısına çevir.',
      'İki sensörlü sürüm yaz: sol ve sağ için ayrı mesafe, uyarıda yakın olan taraf belirtilsin.',
    ],
  },

  'l12-ev': {
    lab: {
      aim: 'PIR ve LDR’den gelen iki bilgiyi birleştiren ev ışığını dört durumda sınamak; karanlık eşiğini lüks olarak bulmak, röle çekiliyken kartın akımını ve lambanın çalışmasını ölçmek.',
      safety: [
        'Bu devrede yük 12 V’tur. Gerçek ev aydınlatması 230 V’tur; röle modülünün şebeke tarafına yalnız elektrikçi bağlantı yapmalı, modül kapalı ve yalıtılmış kutuda durmalıdır.',
      ],
      theory: [
        'Karar tek satırdır: karanlık VE hareket. İki girişin dört birleşimi vardır; yalnız birinde lamba yanar.',
        'LDR bölücüsünde aydınlık artınca A0 büyür. 500 eşiği, R_LDR = 10 kΩ · (1023 / 500 − 1) olan aydınlığa karşılık gelir.',
        'Röle modülü aktif-LOW’dur. Çekiliyken bobin yaklaşık 70 mA, giriş devresi yaklaşık 5 mA ister; ikisi de kartın 5 V hattından gelir.',
        'Lamba akımı röle kontağından geçer, karttan geçmez. Kontak küçük bir dirençtir (yaklaşık 0,05 Ω); kaynağın geriliminin neredeyse tamamı lambaya düşer.',
        'PIR hareket bittikten sonra ayarlı süre kadar HIGH kalır; lambanın sönmesi buna bir döngü turu (200 ms) kadar daha ekleyebilir.',
      ],
      procedure: [
        'Kod görevini bitir. 2 lüks ve 50 lüks için Isik okumalarını yaz; hangisinin karanlık sayıldığını belirle.',
        'Doğruluk tablosunu doldur: karanlık/aydınlık ve hareket var/yok için lambanın durumunu dört denemeyle kaydet.',
        'Kaynağın gerilimini 9 V yap; lamba yanarken akımını oku ve 9 V / 30 Ω ile karşılaştır, sonra 12 V’a dön.',
        'Röle çekiliyken kartı seç ve verdiği akımı yaz; bobin ve giriş akımının toplamıyla karşılaştır.',
        'Hareket açıkken ışığı 5 lüksten başlayarak yavaşça artır; lambanın söndüğü aydınlığı bul.',
        'PIR’ın tutma süresini 3 s yap, hareketi kapat ve lambanın kaç saniye sonra söndüğünü ölç.',
      ],
      expected: [
        BASLIK,
        ['Isik okuması, 50 lx', tr(adc(ldrV(50)), 0), '802'],
        ['Lambanın söndüğü aydınlık', B(ldrEsik(500), 1, 'lx'), '9,5 lx'],
        ['Lamba akımı, kaynak 9 V', mA(9 / 30, 0), '299 mA'],
        ['Kartın 5 V hattından çekilen akım, röle çekili', mA(0.07 + 5 / (1000 + R_PIN) + 5 / (10000 + ldrOhm(2)), 1), '75,0 mA'],
        ['Hareket bitince sönme süresi (tutma 3 s)', B(3, 1, 's'), '3,1 s'],
      ],
      errors: [
        'else dalını yazmamak → lamba ilk geçişten sonra hiç sönmez → aksi durumda digitalWrite(ROLE, HIGH) çağır.',
        'isik > KARANLIK yazmak → lamba gündüz yanar → LDR’yi karartıp seri porttaki sayının küçüldüğünü gör, koşulu ona göre kur.',
        'Lambayı NC kontağına bağlamak → her şey ters çalışır → kablo NO ucunda olmalı.',
        'Röleyi ve birkaç modülü USB’den birlikte beslemek → röle çekerken kart sıfırlanır → bobin için ayrı 5 V kaynak kullan, GND’leri birleştir.',
      ],
      questions: [
        'Röle modülü yerine lambayı doğrudan pin 7’ye bağlamak neden olmaz? Akımları karşılaştır.',
        'Lambanın ışığı LDR’ye düşerse gerçek evde ne olur?',
        'Sabaha kadar 10 kez geçilen bir koridorda her seferinde 30 s yanan 5 W’lık lamba, sürekli yanana göre (10 saat) ne kadar enerji tüketir?',
        'Kart kilitlenirse (program takılırsa) lamba hangi durumda kalır?',
        'Eşiği gündüz–akşam geçişinde titremeye karşı nasıl güçlendirirsin?',
      ],
      answers: [
        `Pin en çok 20–40 mA verir ve 5 V’tur; lamba 12 V’ta yüzlerce miliamper ister. Röle, pindeki birkaç miliamperi bu akımı anahtarlayan bir kontağa çevirir.`,
        'Lamba yanınca okuma eşiği aşar, lamba söner, ortam kararır, yeniden yanar. LDR lambayı görmeyecek yere konur ya da lamba yanarken ışık değerlendirilmez.',
        `10 · 30 s = 300 s; 5 W · 300 / 3600 ≈ ${tr((5 * 300) / 3600, 2)} Wh. Sürekli yanarsa 50 Wh: 120 kat fazla.`,
        'Pin son yazılan değeri korur, lamba o anki durumunda takılı kalır. Watchdog zamanlayıcısı kartı yeniden başlatarak bunu önler.',
        'İki eşik kullanırım: 450’nin altında karanlık, 550’nin üstünde aydınlık; arada önceki karar korunur.',
      ],
      extend: [
        'Kaç kez ve toplam kaç saniye yandığını say; her saat başı seri porttan enerji raporu ver.',
        'Işık düzeyine göre üç eşik tanımla ve seri porttan “esik 400” komutuyla değiştirilebilir yap.',
      ],
    },
    uses: [
      'Apartman koridoru, otopark ve tuvalet aydınlatması: hareket sensörlü armatürlerin içindeki mantık budur.',
      'Bahçe ve güvenlik projektörleri: gündüz kör, gece hareketle yanar.',
      'Otel odaları: kart takılıyken ve oda karanlıkken belli lambalar otomatik açılır.',
    ],
    extend: [
      'Lambayı MOSFET ve PWM ile sür; yavaşça açılıp yavaşça sönen bir gece ışığı yap.',
      'nRF24 ile ikinci bir PIR ekle: merdivenin iki ucundaki hareket aynı lambayı açsın.',
      'ESP32 sürümünü yap; lambanın durumunu telefondan gör ve elle açma seçeneği ekle.',
    ],
  },

  'l12-hava': {
    lab: {
      aim: 'DHT11, BMP280 ve OLED’den oluşan hava istasyonunda yazıların ekrandaki yerini piksel olarak hesaplamak, yenileme gecikmesini ölçmek ve yağmur uyarısının eşiğini denemek.',
      theory: [
        'OLED kütüphanesi önce karttaki tampona çizer; ekran.display() tamponu I2C ile ekrana yollar. clearDisplay() yalnız tamponu siler.',
        'Boyut 1’de her karakter 6 piksel genişliğinde ve 8 piksel yüksekliğinde yer tutar. setCursor(x, y) sol üst köşeyi piksel olarak verir.',
        'Aynı I2C hattında iki aygıt vardır: OLED 0x3C, BMP280 0x76. Kart her birini adresiyle çağırır.',
        'Program saniyede bir döner; ölçümde olan bir değişiklik en geç bir tur sonra ekranda görünür.',
        'BMP280 okuması simülatörde de yaklaşık ±0,02 hPa oynar. Eşik tam ölçülen değerin üstüne denk gelirse uyarı yanıp söner.',
      ],
      procedure: [
        'Kod görevini bitir. BMP280’i 1006 hPa, DHT11’i 31 °C ve %70 yap; ekrandaki dört satırı aynen yaz.',
        'Sıcaklık satırında ölçülen sayının kaçıncı pikselde başladığını hesapla (“Sicaklik: ” 10 karakter).',
        'OLED’i seçip çektiği akımı oku; DHT11’inkiyle karşılaştır.',
        'Sıcaklığı değiştirdiğin an kronometreyi başlat, ekranda yeni değer görünene kadar geçen süreyi ölç; üç kez yinele.',
        'Basıncı 1001, 1000 ve 999 hPa yap; uyarının hangi değerde kararlı göründüğünü yaz.',
        'OLED’in adresini Özellikler’den 0x3D yap; ekranın ve seri portun ne yaptığını kaydet, sonra düzelt.',
      ],
      expected: [
        BASLIK,
        ['Sıcaklık sayısının başladığı sütun', B('Sicaklik: '.length * 6, 0, 'piksel'), '60 piksel'],
        ['Basınç satırı, 1006 hPa', 'Basinc: 1006 hPa', 'Basinc: 1006 hPa'],
        ['En uzun yenileme gecikmesi', ms(1), '1000 ms'],
        ['OLED akımı', 'tipik 20 mA', '20,0 mA'],
        ['Yağmur uyarısı, 999 hPa', 'görünür', 'görünür'],
        ['Yanlış adresle ekran', 'boş', 'boş'],
      ],
      errors: [
        'ekran.display() satırını unutmak → kod çalışır, seri port yazar ama ekran boş kalır → çizimlerin sonunda bir kez çağır.',
        'clearDisplay() yapmamak → değişen rakamlar üst üste biner → her turun başında tamponu sil.',
        'setCursor’a satır numarası (0–3) vermek → yazılar birbirinin üstüne düşer → piksel ver: 0, 16, 28, 40, 52.',
        'BMP280’i 5 V’a bağlamak → gerçek sensör bozulur → 3V3 ucunu kullan; OLED modülü 5 V’a uygundur.',
      ],
      questions: [
        'DHT11 24 °C, BMP280 22 °C gösteriyor. Hangisi doğru?',
        '“Basinc: 1006 hPa” satırı kaç piksel genişliktedir, ekrana sığar mı?',
        'Yazı boyutu 2 yapılırsa bir satıra kaç karakter sığar?',
        'Uyarı 1000 hPa’da neden yanıp söner, nasıl durdurulur?',
        'Tek basınç eşiği gerçek hava tahmini için neden zayıf bir ölçüttür?',
      ],
      answers: [
        'Tek ölçümle söylenemez. DHT11’in doğruluğu ±2 °C’dir ve sensörler farklı yerlerde ısınır; bilinen bir termometreyle karşılaştırıp düzeltme sayısı eklenir.',
        `16 karakter · 6 = ${16 * 6} piksel; 128’den küçük olduğu için sığar.`,
        `Karakter 12 piksel olur: 128 / 12 → ${Math.floor(128 / 12)} karakter.`,
        'Okuma 999,98 ile 1000,02 arasında oynar ve eşiği iki yönde geçer. 999’un altında yak, 1001’in üstünde söndür demek (histerezis) titremeyi bitirir.',
        'Basınç yüksekliğe de bağlıdır: 850 m’deki Ankara’da hava açıkken bile yaklaşık 915 hPa okunur. Doğrusu, aynı yerde basıncın saatler içindeki değişimine bakmaktır.',
      ],
      extend: [
        'Basıncı yüksekliğe göre deniz seviyesine indirge ve ekrana onu yaz.',
        'Son 60 ölçümü küçük bir çizgi grafik olarak çiz (drawPixel ya da drawLine).',
      ],
    },
    uses: [
      'Ev tipi hava istasyonları: ok simgesi basıncın son üç saatteki eğiliminden üretilir.',
      'Akıllı saat ve bisiklet bilgisayarları: küçük OLED ekranda aynı yerleşim hesabı yapılır.',
      'Seralar ve müzeler: sıcaklık, nem ve basınç duvardaki küçük ekranda izlenir, sınır aşılınca uyarı verir.',
    ],
    extend: [
      'Butonla sayfa değiştir: 1. sayfa anlık değerler, 2. sayfa günün en yüksek ve en düşükleri.',
      'SD kart ekleyip her dakikayı kaydet; bir gün sonunda basınç grafiğini hesap tablosunda çiz.',
      'ESP32 ile aynı istasyonu kurup değerleri web sayfasında göster.',
    ],
  },

  'l12-alarm': {
    lab: {
      aim: 'Hırsız alarmının üç durumunu ve aralarındaki geçişleri tek tek sınamak; siren tonlarının sırasını, tepki süresini ve alarm sırasında çekilen akımı ölçmek.',
      theory: [
        'Alarm bir durum makinesidir: KAPALI, KURULU, ALARM. Her girişin (titreşim, şifre, “kur”) hangi durumda ne yaptığı bir tabloyla yazılır.',
        'KURULU’da titreşim görülünce durum ALARM olur; siren ve LED bir sonraki turda başlar. Tur 20 ms olduğu için tepki 20–40 ms sürer.',
        'Siren, millis() % 400 ile iki ses arasında geçer: ilk 200 ms 2500 Hz, sonraki 200 ms 1800 Hz. Bekleme olmadığından şifre her an okunabilir.',
        'Alarm titreşim bitince susmaz; yalnız doğru şifre KAPALI durumuna geçirir. Aksi halde hırsızın durması yeterli olurdu.',
        'Siren sırasında LED yaklaşık 12,7 mA, buzzer ortalama 11 mA çeker; akü seçerken bu değer kullanılır.',
      ],
      procedure: [
        'Kod görevini bitir. Kâğıda 3 durum × 4 giriş (titreşim, 1234, kur, yanlış yazı) tablosu çiz ve beklenen sonucu her göze yaz.',
        'Tabloyu tek tek sına; beklentiyle uyuşmayan gözleri işaretle.',
        'Osiloskop ekle: CH1 pin 8, CH2 pin 13. Titreşimi açtığın an ile LED’in yükselmesi arasını ölç.',
        'Zaman / bölmeyi 0,1 s yapıp iki tonun süresini, sonra 0,2 ms yapıp iki tonun frekansını ölç.',
        'Alarm çalarken LED’i ve buzzer’ı seçip akımlarını yaz.',
        'Alarm çalarken titreşimi kapatıp “kur” gönder; seri porttaki durumla sesin uyuşmadığını gör ve kodda düzelt.',
      ],
      expected: [
        BASLIK,
        ['Siren döngüsünün periyodu', ms(0.4), '400 ms'],
        ['Birinci siren sesi', B(2500, 0, 'Hz'), '2500 Hz'],
        ['İkinci siren sesi', B(1800, 0, 'Hz'), '1800 Hz'],
        ['Titreşimden LED’e geçen süre', '20–40 ms arası', '21 ms'],
        ['LED akımı, alarmda', mA(led('red')), '12,7 mA'],
        ['Buzzer’ın ortalama akımı', mA(buzOrt), '11,1 mA'],
      ],
      errors: [
        'case KURULU sonunda break unutmak → titreşim yokken siren başlar → her case’i break; ile kapat.',
        'if (durum = ALARM) yazmak → alarm durmadan çalar → karşılaştırma için == kullan.',
        '“kur” komutunda sesi kapatmamak → seri port KURULU yazar ama siren sürer → durum değişen her yerde noTone(8) ve LED’i LOW yap.',
        'Sensörü yumuşak bir yüzeye yapıştırmak → gerçek SW-420 sarsıntıyı duymaz → kapıya ya da cama sert biçimde tuttur, duyarlılığı trimpotla ayarla.',
      ],
      questions: [
        '4 basamaklı şifreyi saniyede bir deneyen biri en kötü durumda kaç saatte bulur? 3 yanlışta 30 s kilit bunu nasıl değiştirir?',
        'Tepki süresi neden 20 ms’den kısa olamıyor?',
        'Alarm KAPALI durumundayken titreşim gelip geçerse, sonra “kur” gönderilirse ne olur?',
        'Gerçek SW-420’nin 1 ms’lik darbesini bu kod kaçırabilir mi? Çözümü nedir?',
        '9 V, 500 mAh pil ile beklemede 30 mA, alarmda 60 mA çeken cihaz kaç saat bekler, kaç saat çalar?',
      ],
      answers: [
        `10 000 deneme ≈ ${tr(10000 / 3600, 1)} saat. Kilitle her 3 denemeye 30 s eklenir: yaklaşık ${tr((10000 + (10000 / 3) * 30) / 3600, 0)} saat.`,
        'Durum bir turda değişir, ses ve LED ancak sonraki turda sürülür; turlar arasında delay(20) vardır. LED’i geçiş anında yakmak gecikmeyi yarıya indirir.',
        'Hiçbir şey: KAPALI’da sensöre bakılmaz ve geçmiş titreşim saklanmaz. Alarm kurulduktan sonraki ilk titreşimde çalar.',
        'Evet; döngü 20 ms’de bir bakar. Sensör kesme pinine bağlanır ve attachInterrupt ile her darbe yakalanır.',
        `Beklemede 500 / 30 ≈ ${tr(500 / 30, 0)} saat, alarmda 500 / 60 ≈ ${tr(500 / 60, 0)} saat. Gerçek ürün beklemede uyur ve mikroamper çeker.`,
      ],
      extend: [
        '10 saniyelik çıkış gecikmesi ekle: “kur” dedikten sonra BEKLIYOR durumunda LED yanıp sönsün.',
        'Yanlış şifre sayacını ve kilit süresini millis() ile ekle; tabloya yeni durumu yaz.',
      ],
    },
    uses: [
      'Ev ve iş yeri alarm panelleri: kurma gecikmesi, giriş gecikmesi ve şifre aynı durum tablosuyla yazılır.',
      'Motosiklet ve bisiklet alarmları: titreşim sensörü ilk sarsıntıda uyarır, sürerse tam alarma geçer.',
      'Kasa ve vitrin koruması: cama yapıştırılan titreşim algılayıcıları merkezi panele bağlanır.',
    ],
    extend: [
      '4×4 tuş takımı ekle; şifreyi ekranda yıldızla gösteren bir panel yap.',
      'Alarm olayını HC-05 ile telefona bildir ve telefondan susturmayı ekle.',
      'Şifreyi EEPROM’da sakla ve “sifre 5678” komutuyla değiştirilebilir yap; eski şifreyi sormayı unutma.',
    ],
  },

  'l12-robot': {
    lab: {
      aim: 'Çizgi izleyen robotun motorlarına düşen gerilimi ölçmek, oval pistteki tur süresini ve yolunu kaydetmek; hız ayarının tur süresine etkisini deneyle bulmak.',
      theory: [
        'Kapalı çevrim: sensör çizgiyi görür, kod karar verir, motor robotu çevirir, yeni konum yeniden okunur. delay(2) ile bu döngü saniyede yüzlerce kez döner.',
        'Ortalama motor gerilimi doluluk oranı ve sürücü kaybıyla belirlenir: V = D · V_pil · R_m / (R_m + 3,2 Ω). Bu bağıntı duran motor içindir; dönen motor ters gerilim üretir ve daha az akım çeker.',
        'Oval pist iki 140 cm’lik düzlük ve yarıçapı 55 cm olan iki yarım daireden oluşur: 2 · 140 + 2π · 55 cm.',
        'Robot çizginin iki yanında zikzak yapar ve dönüşlerde yavaşlar. Bu yüzden tur süresi, yolun en yüksek hıza bölünmesinden hep uzundur.',
        'HIZ küçülünce tur uzar ama dönüşte savrulma azalır. Çok küçük değerde motor sürtünmeyi yenemez ve hiç dönmez.',
      ],
      procedure: [
        'Kod görevini bitir (HIZ = 150). Robot dünyasını açmadan, masada bir motoru seçip gerilimini ve akımını yaz.',
        'Pin 5’in doluluk oranını oku; 150 / 255 ile karşılaştır.',
        'Robot dünyasında Oval çizgi pistini seç, simülasyonu başlat; ilk turun süresini ve gidilen yolu kaydet.',
        'Ortalama hızı yol / süre ile hesapla.',
        'HIZ değerini 110 yap, turu yinele; tur süresini ve robotun virajdaki davranışını karşılaştır.',
        'HIZ’ı 130, 170 ve 200 yaparak dene; tur atabildiği en yüksek değeri bul ve hız–süre tablosunu çıkar.',
      ],
      expected: [
        BASLIK,
        ['Doluluk oranı, HIZ = 150', yz(150 / 255), '%58,8'],
        ['Masada motor gerilimi, HIZ = 150', V(motorI(7.4, 150 / 255, R_TT) * R_TT), '3,05 V'],
        ['Masada motor akımı, HIZ = 150', mA(motorI(7.4, 150 / 255, R_TT), 0), '407 mA'],
        ['Bir turda gidilen yol', B(OVAL, 0, 'cm'), '625 cm'],
        ['İlk turun süresi, HIZ = 150', `en az ${tr(OVAL / 51.6, 0)} s (hep 52 cm/s ile düz gitse)`, '18,1 s'],
        ['İlk turun süresi, HIZ = 110', 'daha uzun', '24,2 s'],
      ],
      errors: [
        'Dönüş yönlerini karıştırmak → robot çizgiden hemen uzaklaşır → sol sensör siyah görünce sol tekeri yavaşlat ya da geri çevir.',
        'Döngüye Serial.println ve delay(100) eklemek → düzlükte sorun yok, virajda çizgiyi kaçırır → yazdırmayı seyrelt, döngüyü birkaç ms’de tut.',
        'İç tekeri küçük bir pozitif değerle döndürmeye çalışmak → teker ölü bölgede kalır, dönüş geniş olur → iç tekeri geri çevir (eksi değer).',
        'Bir motorun kablolarını ters takmak → robot kendi çevresinde döner → o motorun iki ucunu ya da koddaki IN pinlerini değiştir.',
      ],
      questions: [
        'Ölçülen tur süresinden robotun ortalama hızı kaç cm/s’dir?',
        'Pil 6,4 V’a düşünce masadaki motor gerilimi kaç volt olur, tur süresi nasıl değişir?',
        'Tur süresi HIZ ile tam ters orantılı mı? Ölçümlerinle denetle.',
        'Sekiz pistinde iki sensör birden siyah gördüğünde düz gitmek neden doğru karardır?',
        'Üçüncü (orta) bir sensör zikzağı nasıl azaltır?',
      ],
      answers: [
        `${tr(625, 0)} / 18,1 ≈ ${tr(625 / 18.13, 1)} cm/s.`,
        `D · V · R / (R + 3,2) = 0,588 · 6,4 · 7,5 / 10,7 ≈ ${V(motorI(6.4, 150 / 255, R_TT) * R_TT)}; robot yavaşlar, tur uzar.`,
        'Yaklaşık olarak: 24,2 / 18,1 ≈ 1,34, 150 / 110 ≈ 1,36. Tam orantı beklenmez; sürtünme gerilimden sabit bir pay alır ve virajdaki kayıp hıza göre değişir.',
        'İki kol dik kesişir; robot dönerse yanlış kola girer. Düz geçince birkaç santimetre sonra kendi çizgisini yeniden bulur.',
        'Çizgi tam ortadayken bunu “doğru yoldayım” diye bildirir; kod küçük sapmada küçük, büyük sapmada büyük düzeltme yapabilir.',
      ],
      extend: [
        'Dönüşteki −70 değerini 0 ve −120 yap; her birinde tur süresini ölçüp en iyi değeri bul.',
        'Tur sayısını say ve üç turun ortalama süresini hesapla.',
      ],
    },
    uses: [
      'Fabrika ve hastane taşıma araçları (AGV): zemindeki şeridi izleyerek malzeme ve yemek taşır.',
      'Depo robotları: ızgara çizgilerini ve kesişimleri sayarak rafı bulur.',
      'Şerit takip sistemleri: otomobil kamerayla aynı kapalı çevrimi, çizgi yerine şerit üzerinde çalıştırır.',
    ],
    extend: [
      'Oransal (P) kontrol yaz: beş sensörlü dizide hatayı ağırlıklı ortalamayla bul, motor farkını onunla orantılı ver.',
      'HC-SR04 ekleyip çizgide engel görünce dur, engel kalkınca devam et.',
      'Turun en hızlı olduğu HIZ ve dönüş değerlerini sistemli bir deney tablosuyla ara; sonucu sekiz pistinde sına.',
    ],
  },
};

// ================================================================== Seviye 13 — Lehim

const ODA = 25; // °C
const ERIME = { kursunlu: 183, sac305: 217 }; // °C — Sn63Pb37 ve SAC305
const TAU = { pertinaks: 2.2, serit: 2.6, pcb: 2.4, bacak: 1.7 }; // s — simülatördeki ısınma zaman sabitleri
const INCE = 1.35; // ince uç daha az ısı taşır: zaman sabiti büyür
const TEL = 1.1; // birim/s — tel verme hızı (ideal eklem 1 birim)
/** Üstel ısınma: T(t) = T_uç − (T_uç − T_oda)·e^(−t/τ) → hedefe varış süresi */
const varis = (tau, uc, hedef) => tau * Math.log((uc - ODA) / (uc - hedef));
/** t saniye ısıtılan noktanın sıcaklığı (°C) */
const sicaklik = (tau, uc, t) => uc - (uc - ODA) * Math.exp(-t / tau);
/** Lehimsiz pedin kalkma süresi: 320 °C üstünde (T − 320)/40 hızıyla biriken doz sınırı geçince */
const kalkma = (tau, uc, sinir = 3) => {
  const t0 = varis(tau, uc, 320);
  const doz = (t) => ((uc - 320) * (t - t0) + tau * (uc - ODA) * (Math.exp(-t / tau) - Math.exp(-t0 / tau))) / 40;
  let a = t0;
  let b = 200;
  while (b - a > 1e-6) {
    const m = (a + b) / 2;
    if (doz(m) < sinir) a = m;
    else b = m;
  }
  return a;
};
// 555 flaşör: R1 = 1 kΩ, R2 = 47 kΩ, C1 = 10 µF, R3 = 330 Ω
const T_YANIK = Math.LN2 * (1000 + 47000) * 10e-6;
const T_SONUK = Math.LN2 * 47000 * 10e-6;

const L13 = {
  'l13-guvenlik': {
    lab: {
      aim: 'Uç sıcaklığının ve lehim alaşımının, pedin erime noktasına ulaşma süresini nasıl değiştirdiğini ölçmek; güvenli bir çalışma sıcaklığını bu ölçümlere dayanarak seçmek.',
      safety: [
        'Havya ucu 300 °C’nin üstündedir: yalnız sapından tut, kullanmadığında standına koy, kablosunu masanın kenarından sarkıtma.',
        'Dumanı soluma: pencere açık, fan dumanı yüzünden uzağa çeksin. Gözlük tak; lehim ve kesilen bacak sıçrayabilir.',
        'Kurşunlu lehimden sonra ellerini sabunla yıka, çalışma masasında yemek yeme. Yanıkta bölgeyi en az 10 dakika akan serin suya tut.',
      ],
      theory: [
        'Ped uca değince üstel ısınır: T(t) = T_uç − (T_uç − 25) · e^(−t/τ). Simülatörde delikli pertinaksın pedi için τ = 2,2 s, direncin bacağı için 1,7 s alınır.',
        'Hedef sıcaklığa varış süresi t = τ · ln((T_uç − 25) / (T_uç − T_erime))’dir. Uç erime noktasına yaklaştıkça bu süre hızla uzar.',
        'SAC305 217 °C’de erir; kurşunlu alaşım daha düşük sıcaklıkta erir. Aynı uçla kurşunsuz eklem bu yüzden daha geç oluşur.',
        'Teldeki flux ısınınca oksidi çözer ve yanıp tükenir. Uç çok sıcaksa flux lehim akmadan biter.',
        'Yanık, duman ve kurşun riski simülatörde yoktur; güvenlik kurallarını burada alışkanlık yapıp gerçek masaya öyle geç.',
      ],
      procedure: [
        'Simülasyon hızını düşür. Havyayı seç, uç 330 °C’ye ulaşınca direncin bir pedine dokun ve kronometreyi başlat; ped çubuğu erime çizgisini geçince durdur.',
        'Ayarı 250 °C yap. Ucun soğumasını bekle, ikinci bacakta (soğuk ped) aynı ölçümü yap.',
        'Ayarı 400 °C yap, temiz bir devrede yinele. Üç süreyi tek tabloya yaz.',
        'Lehim alaşımını SAC305 yap, 330 °C ile süreyi yeniden ölç.',
        'SAC305 seçiliyken ucu 200 °C’ye indir ve tel ver; ne olduğunu kaydet.',
        'Ölçümlerinden kendi çalışma ayarını seç; “çok soğuk” ve “çok sıcak” seçeneklerin sakıncasını birer cümleyle yaz.',
      ],
      expected: [
        BASLIK,
        ['Pedin erime süresi, 330 °C, kurşunlu', B(varis(TAU.pertinaks, 330, ERIME.kursunlu), 1, 's'), '1,6 s'],
        ['Pedin erime süresi, 250 °C, kurşunlu', B(varis(TAU.pertinaks, 250, ERIME.kursunlu), 1, 's'), '2,7 s'],
        ['Pedin erime süresi, 400 °C, kurşunlu', B(varis(TAU.pertinaks, 400, ERIME.kursunlu), 1, 's'), '1,2 s'],
        ['Pedin erime süresi, 330 °C, SAC305', B(varis(TAU.pertinaks, 330, ERIME.sac305), 1, 's'), '2,2 s'],
        ['Tel, uç 200 °C ve SAC305', 'erimez', 'erimez'],
      ],
      errors: [
        'Uç ısınmadan lehime başlamak → tel uca yapışmaz, bekledikçe flux kurur → istasyondaki sıcaklığın ayara ulaşmasını bekle.',
        'İşi hızlandırmak için 450 °C’ye çıkmak → flux anında yanar, eklem mat olur, ped kalkmaya başlar → 320–350 °C’de kal, ucu kalaylı ve temiz tut.',
        'Kurşunlu ayarla kurşunsuz lehim kullanmak → eklem geç oluşur, sabırsızlıkla soğuk eklem bırakılır → SAC305 için ucu 20–30 °C artır ve süreyi uzat.',
        'Havyayı standa koymadan bırakmak → masa ya da kablo yanar → stand, elinin doğal olarak gittiği yerde olsun.',
      ],
      questions: [
        'Uç sıcaklığını 330’dan 400 °C’ye çıkarmak ped süresini ne kadar kısalttı? Buna değer mi?',
        '250 °C’lik uç SAC305 ile lehim yapabilir mi? Süre kaç saniye olur?',
        'Uç sıcaklığı erime noktasına eşit olsaydı ped o sıcaklığa ne zaman ulaşırdı?',
        'Fan dumanı yüzüne doğru üflerse neden hiç olmamasından daha kötüdür?',
        '60 W’lık istasyon ile 25 W’lık basit havya aynı 330 °C’yi gösterse de neden farklı davranır?',
      ],
      answers: [
        `${tr(varis(TAU.pertinaks, 330, 183), 2)} s’den ${tr(varis(TAU.pertinaks, 400, 183), 2)} s’ye: yalnız ${tr(varis(TAU.pertinaks, 330, 183) - varis(TAU.pertinaks, 400, 183), 1)} s. Karşılığında, havya biraz uzun kalırsa ped 320 °C’lik hasar eşiğini çok aşar; gerçekte flux da daha çabuk yanar. Değmez.`,
        `Erir ama geç: 2,2 · ln(225 / 33) ≈ ${tr(varis(TAU.pertinaks, 250, 217), 1)} s. Bu sürede flux büyük ölçüde tükenir, soğuk eklem riski artar.`,
        'Hiçbir zaman: üstel yaklaşımda fark sıfıra iner ama kapanmaz. Uç bu yüzden erime noktasından en az 100 °C sıcak seçilir.',
        'Duman solunum bölgesine toplanır. Fan dumanı yandan ya da arkadan çekmeli, dışarıya ya da filtreye vermelidir.',
        'Büyük ped ucu soğutur; güçlü istasyon ısıyı hemen geri koyar, zayıf havyanın ucu eklem sırasında onlarca derece düşer.',
      ],
      extend: [
        'Süre–sıcaklık eğrisini 230’dan 430 °C’ye 6 noktada çiz ve eğrinin nerede düzleştiğini göster.',
        'Şeritli pertinaksta (τ = 2,6 s) aynı ölçümü yap; bakır şeridin neden daha çok ısı kaçırdığını açıkla.',
      ],
    },
    uses: [
      'Elektronik onarım servisleri: her iş için sıcaklık ve uç kaydı tutulur, havyalar düzenli ölçülür.',
      'Kurşunsuz üretim (RoHS): tüketici ürünlerinin çoğu SAC305 ile lehimlenir, fırın sıcaklıkları buna göre seçilir.',
      'Kuyumculuk ve tesisat lehimi: farklı erime noktalı alaşımlar aynı “önce parçayı ısıt” kuralıyla kullanılır.',
    ],
    extend: [
      'Çalıştığın ortam için bir sayfalık lehim güvenlik listesi hazırla: havalandırma, gözlük, stand, ilk yardım, atık.',
      'Bizmutlu düşük sıcaklık lehimini (yaklaşık 138 °C) araştır; hangi parçalarda yararlı, nerede sakıncalı olduğunu yaz.',
      'Uç kalaylama ve temizleme adımlarını sırala; kararmış bir uçla ısınma süresinin neden uzadığını ısı iletimiyle açıkla.',
    ],
  },

  'l13-eklem': {
    lab: {
      aim: 'Isıtma ve tel verme sürelerini değiştirerek iyi, az lehimli, fazla lehimli ve soğuk eklem üretmek; eklem kalitesini lehim miktarı ve ıslatmayla açıklamak.',
      theory: [
        'Eklemin sıcaklığı ped ile bacaktan soğuk olanınkidir. Bacak (τ = 1,7 s) çabuk, ped (τ = 2,2 s) geç ısınır; tel ancak ikisi de erime çizgisini geçince verilir.',
        'Simülatörde tel saniyede 1,1 birim lehim verir ve ideal eklem 1 birimdir. İstasyon miktarı yüzde olarak yazar: miktar = 1,1 · süre.',
        '0,45 birimin altı “az lehim”, 1,7 birimin üstü “fazla lehim” sayılır. İyi eklem için tel süresi bu iki sınır arasında kalmalıdır.',
        'Islatma, erimiş lehimin metale yapışmasıdır; sıcaklık ve flux ister. Islatmayan lehim top gibi durur ve akım geçirmez.',
        'İnce (konik) uç daha az ısı taşır: simülatörde ısınma zaman sabiti 1,35 katına çıkar.',
      ],
      design: [
        ['Büyüklük', 'Değer', 'Nasıl seçildi'],
        ['Isıtma', '2 s', 'Ped 1,6 s’de çizgiyi geçer; pay bırakılır'],
        ['Tel verme', '0,9 s', `Miktar ${yz(TEL * 0.9, 0)}`],
        ['Tel sonrası ısıtma', '0,5 s', 'Lehim yayılır; sonra havya çekilir'],
      ],
      procedure: [
        'Keski uç ve 330 °C ile birinci bacağı lehimle: 2 s ısıt, 0,9 s tel ver, 0,5 s daha tut. Miktarı ve incelemeyi yaz.',
        'İkinci bacakta teli 0,3 s ver; inceleme sonucunu kaydet.',
        'Üçüncü bacakta teli 1,8 s ver; miktarı ve sonucu kaydet.',
        'Dördüncü bacakta ısıtmadan tel ver ve hemen çek; sonucu yaz, sonra yeniden ısıtıp düzelt.',
        'Uç tipini Konik yap; beşinci bacakta ped çubuğunun erime çizgisini geçme süresini ölç ve keski uçla karşılaştır.',
        'Kötü eklemleri düzelt ve kart özetinde altı iyi eklem görünene kadar sürdür.',
      ],
      expected: [
        BASLIK,
        ['Lehim miktarı, 0,9 s tel', yz(TEL * 0.9, 0), '%99'],
        ['Lehim miktarı, 1,8 s tel', yz(TEL * 1.8, 0), '%198'],
        ['0,3 s tel verilen eklem', TEL * 0.3 < 0.45 ? 'Az lehim' : 'İyi eklem', 'Az lehim'],
        ['1,8 s tel verilen eklem', TEL * 1.8 > 1.7 ? 'Fazla lehim' : 'İyi eklem', 'Fazla lehim'],
        ['Pedin erime süresi, keski uç', B(varis(TAU.pertinaks, 330, ERIME.kursunlu), 2, 's'), '1,61 s'],
        ['Pedin erime süresi, konik uç', B(varis(TAU.pertinaks * INCE, 330, ERIME.kursunlu), 2, 's'), '2,17 s'],
      ],
      errors: [
        'Teli havyanın ucuna eritmek → lehim top olur, pede akmaz → teli ısınmış ped ile bacağın birleştiği yere ver.',
        'Yalnız bacağa dokunmak → bacak ısınır, ped soğuk kalır → ucu ikisine birden yasla.',
        'Havyayı telden önce çekmek → tel ekleme yapışıp kalır → sıra: önce tel, sonra havya.',
        'Eklem donmadan parçayı oynatmak → gerçekte eklem çatlak ve mat olur → 2–3 s kıpırdatma.',
      ],
      questions: [
        'İyi eklem için telin en az ve en çok kaç saniye verilebileceğini hesapla.',
        'Isıtma süresini neden bacak değil ped belirler?',
        'Fazla lehimli eklem akım geçirir; neden yine de düzeltilir?',
        'Bir eklemi 3,5 s’de yapıyorsun. 40 eklemli bir kart ne kadar sürer?',
        'Büyük bir toprak alanına (GND) bağlı ped neden çok daha geç ısınır? Ne yapılır?',
      ],
      answers: [
        `En az 0,45 / 1,1 ≈ ${tr(0.45 / TEL, 1)} s, en çok 1,7 / 1,1 ≈ ${tr(1.7 / TEL, 1)} s.`,
        'Ped karta yapışık bakırdır, ısıyı karta kaçırır ve geç ısınır. Eklemin sıcaklığı soğuk olanınkidir.',
        'Topak, altındaki soğuk bölgeyi gizler ve komşu pede taşıp köprü olabilir. Muayenede ıslatma açısı görünmez.',
        `40 · 3,5 = ${40 * 3.5} s, yaklaşık ${tr((40 * 3.5) / 60, 1)} dakika; parçaları takma ve bacak kesme bunun birkaç katını alır.`,
        'Geniş bakır ısıyı dağıtır. Kalın keski uç kullanılır, süre uzatılır; tasarımda pedi ince köprülerle bağlayan ısıl yalıtım (thermal relief) bırakılır.',
      ],
      extend: [
        '300 °C ve 360 °C ile aynı reçeteyi uygula; hangi sıcaklıkta sürenin ayarlanması gerektiğini bul.',
        'Flux kalemi kullanıp soğuk eklemi tel eklemeden kurtarmayı dene.',
      ],
    },
    uses: [
      'Elle montaj yapılan prototip ve küçük seri üretim: operatör her eklemi aynı süre ve miktarla yapar.',
      'Havacılık ve tıbbi cihaz üretimi: eklemler büyüteç altında, yazılı kabul ölçütlerine göre denetlenir.',
      'Ev onarımı: kulaklık fişi, oyuncak ve pil yuvası kablolarının çoğu tek bir iyi eklemle kurtulur.',
    ],
    extend: [
      'Dalga lehimleme ve reflow fırınını araştır; burada elle yaptığın “ısıt, lehim ver, soğut” adımlarını makinede eşleştir.',
      'On eklem yapıp her birinin miktarını kaydet; ortalama ve sapmayı bularak kendi tutarlılığını ölç.',
      'İyi, az, fazla ve soğuk eklem için çizimli bir muayene kartı hazırla.',
    ],
  },

  'l13-hatalar': {
    lab: {
      aim: 'Lehim köprüsünün ve soğuk eklemin devre üzerindeki elektriksel izini ölçmek; arızayı önce ölçümle teşhis edip sonra onarmak ve onarımı yeniden ölçerek kanıtlamak.',
      theory: [
        'Köprü iki noktayı neredeyse sıfır dirençle birleştirir. Yüke paralel oluşursa yükün gerilimi sıfıra iner, akım yalnız seri dirençle sınırlanır: I = 5 V / 470 Ω.',
        'Soğuk eklemde lehim vardır ama metale yapışmamıştır; devre o noktada açıktır, akım sıfırdır.',
        'Bu iki arıza Voltmetre ile ayırt edilir: köprüde yükün iki ucu 0 V, açık devrede kopuğun iki ucu arasında kaynak gerilimi görülür.',
        'Köprü, komşu deliklerin ikisinde de lehim varken ve biri aşırı lehim aldığında oluşur.',
        'Sağlam devrede LED akımı (5 − 1,9) / 470’tir; onarımın ölçütü bu değerdir.',
      ],
      procedure: [
        'Karta dokunmadan pil akımını ve LED gerilimini ölç. Akım var, LED gerilimi 0 ise nasıl bir arıza olduğunu yaz.',
        'İstasyonda kart özetini oku ve şüphelendiğin delikleri işaretle.',
        'Önce yalnız köprüyü fitille temizle; pil akımını yeniden ölç. LED neden hâlâ yanmıyor?',
        'Voltmetre’nin eksi ucunu pilin eksisine bağla. Artı ucu önce LED anodunun bacağına, sonra R1’in E3’teki bacağına bağla. İki bacak aynı şeritte durduğu halde okumalar neden farklı?',
        'Soğuk eklemi (E8) 2 s ısıtıp kısa tel vererek düzelt. LED akımını ölç ve hesapla karşılaştır.',
        'Arıza raporu yaz: belirti, ölçüm, neden, onarım, son ölçüm.',
      ],
      expected: [
        BASLIK,
        ['Pil akımı, köprü varken', mA(5 / 470), '10,6 mA'],
        ['LED gerilimi, köprü varken', V(0), '0,00 V'],
        ['Pil akımı, köprü temiz, E8 soğukken', mA(0), '0,0 mA'],
        ['LED akımı, onarımdan sonra', mA(seri(5, 'red', 470)), '6,7 mA'],
      ],
      errors: [
        'LED yanmayınca hemen LED’i değiştirmek → arıza sürer, ped yıpranır → önce gerilim ve akımı ölç.',
        'Soğuk eklemin üstüne ısıtmadan lehim eklemek → topak büyür, akım yine yok → önce ısıt, flux ekle, sonra gerekiyorsa tel ver.',
        'Köprüyü havya ucuyla sıyırmak → lehim başka komşuya taşınır → fitil ya da pompayla karttan uzaklaştır.',
        'Kart enerjiliyken lehim yapmak → topraklı uç kısa devre yapabilir → havyadan önce pili ayır.',
      ],
      questions: [
        'Köprü varken direnç ne kadar güç harcar? Tehlikeli mi?',
        'Köprü LED’e değil dirence paralel olsaydı ne olurdu?',
        'Yalnız ampermetreyle köprüyü soğuk eklemden nasıl ayırırsın?',
        'Gerçek soğuk eklem neden bazen çalışıp bazen çalışmaz? Bunu nasıl bulursun?',
        'Onarımdan sonraki akım neden tam 6,60 mA değil de 6,7 mA çıktı?',
      ],
      answers: [
        `5² / 470 ≈ ${tr((25 / 470) * 1000, 0)} mW; 0,25 W’lık direnç için zararsızdır. Ama LED görev yapmaz ve pil boşa harcanır.`,
        'Direnç devreden çıkar, LED doğrudan 5 V’a bağlanır ve aşırı akımla yanar. Aynı arıza türü, yerine göre çok daha ağır sonuç verir.',
        'Köprüde akım hesaptan büyük (10,6 mA), soğuk eklemde sıfırdır.',
        'Yüzeyler birbirine değip ayrılır; ısı ve titreşim teması değiştirir. Kart çalışırken eklemlere yalıtkan bir çubukla hafifçe dokunmak kopan yeri gösterir.',
        'V_F = 1,9 V değeri 20 mA içindir. 6–7 mA’de LED yaklaşık 1,84 V düşürür, dirence biraz daha çok gerilim kalır.',
      ],
      extend: [
        'Bilerek A şeridi ile E şeridi arasına köprü yap; ölçümden arızanın yerini arkadaşına buldur.',
        'Pili 9 V yapıp köprülü durumda direncin gücünü yeniden hesapla; anma gücüne göre yorumla.',
      ],
    },
    uses: [
      'Televizyon ve beyaz eşya servisi: aralıklı arızaların önemli bölümü çatlamış ya da soğuk eklemdir.',
      'Üretim hattı testi: kart enerjilenmeden önce besleme ile GND arasında kısa devre (köprü) ölçülür.',
      'Otomobil elektroniği: titreşim ve sıcaklık değişimi eklemleri yorar; arıza çoğu zaman yalnız motor sıcakken görülür.',
    ],
    extend: [
      'Arıza ağacı çiz: “LED yanmıyor” başlığından başlayıp ölçüm sonuçlarına göre dallanan en az altı kutu.',
      '555 flaşör kitinde bir arkadaşının gizlediği iki hatayı yalnız Multimetre ile bul.',
      'Termal kamera ve röntgenle eklem muayenesini araştır; hangi hatayı hangisinin gösterdiğini tabloya yaz.',
    ],
  },

  'l13-kit': {
    lab: {
      aim: 'LED + direnç kitini baskı devreye lehimleyip çalıştırmak; lehimsiz ve lehimli durumda akımı ölçmek ve farklı pil ile direnç için akımı önceden hesaplamak.',
      theory: [
        'Baskı devrede bağlantıyı bakır yollar yapar; beyaz baskı (silkscreen) parçanın yerini, değerini ve yönünü gösterir. LED’de düz kenar katottur.',
        'Deliğe takılı ama lehimlenmemiş bacak simülatörde kopuk sayılır. Devre yalnız bütün eklemler yapıldığında kapanır.',
        'FR4 kartın pedi pertinakstan biraz geç ısınır: τ = 2,4 s. Buna karşılık daha sağlamdır, ped daha zor kalkar.',
        'LED akımı I = (V_pil − 1,9) / R’dir. Aynı kart farklı pille kullanılacaksa direnç yeniden seçilir.',
        'Lehimlenecek nokta sayısı, kablo pedleri ile parça bacaklarının toplamıdır; işe başlamadan sayılır, bitince kart özetiyle karşılaştırılır.',
      ],
      procedure: [
        'Kart özetinden lehimlenecek eklem sayısını oku. LED akımını ölç ve neden sıfır olduğunu yaz.',
        'Beyaz baskıya bakıp D1’in yönünü ve R1’in değerini doğrula; ancak ondan sonra havyayı al.',
        'Bir pedin erime çizgisini geçme süresini ölç; pertinakstaki 1,6 s ile karşılaştır.',
        'Kablo pedlerini ve parçaları lehimle; her eklemden sonra incelemeyi oku.',
        'Pilin gerilimini 6 V yap; akımı önce hesapla, sonra ölç.',
        'Pili 9 V’a al, direnci 1 kΩ yap; akımı ve direncin gücünü ölç.',
      ],
      expected: [
        BASLIK,
        ['Lehimlenecek eklem sayısı', tr(2 + 2 * 2, 0), '6'],
        ['LED akımı, lehimden önce', mA(0), '0,0 mA'],
        ['LED akımı, 6 V pil', mA(seri(6, 'red', 470)), '8,8 mA'],
        ['LED akımı, 9 V ve 1 kΩ', mA(seri(9, 'red', 1000)), '7,2 mA'],
        ['FR4 pedinin erime süresi, 330 °C', B(varis(TAU.pcb, 330, ERIME.kursunlu), 2, 's'), '1,75 s'],
      ],
      errors: [
        'LED’i baskıya bakmadan takmak → lehim bitince LED yanmaz, sökmek gerekir → düz kenarı (katot) baskıdaki düz kenarla eşle.',
        'Kablonun yalıtımını pedin içine kadar sokmak → lehim yalıtıma değer, bağlantı zayıf kalır → 3–4 mm soyup ucu önceden kalayla.',
        'Direnç değerini renk yerine yalnız kutudaki yazıdan okumak → yanlış değer lehimlenir → takmadan önce Multimetre ile ölç.',
        'Pil bağlıyken lehim yapmak → köprü olursa parça zarar görür → pili en son bağla.',
      ],
      questions: [
        'R1’in iki bacağını da lehimledin, D1’in yalnız birini. Akım kaç olur?',
        'Bu kartı 12 V’luk bir adaptörle 10 mA’de çalıştırmak için hangi standart direnci seçersin?',
        'D1 ile R1 yolda yer değiştirse (önce LED, sonra direnç) akım değişir mi?',
        'FR4 pedi daha geç ısındığı halde neden pertinakstan daha dayanıklı sayılır?',
        'Kit 100 adet yapılacaksa hangi adımı bir makineye bırakırdın?',
      ],
      answers: [
        'Sıfır: seri devrede tek bir kopuk eklem bütün akımı keser.',
        `(12 − 1,9) / 0,010 = ${tr(10.1 / 0.01, 0)} Ω; standart 1 kΩ ile ${mA(10.1 / 1000)} akar.`,
        'Hayır. Seri devrede akım her noktada aynıdır; sıra yalnız ölçülen gerilimlerin GND’ye göre değerini değiştirir.',
        'Cam elyaflı epoksi bakırı daha sıkı tutar; simülatörde ped kalkma sınırı 4,5, pertinaksta 3 ısı dozudur.',
        'Lehimlemeyi (dalga ya da seçici lehim) ve muayeneyi. Parça dizme de makineyle yapılırsa süre dakikalardan saniyelere iner.',
      ],
      extend: [
        'Kite seri bir anahtar eklemek için kablonun birini kesip uçlarını lehimle; şemayı güncelle.',
        'LED’i yeşil yap ve 9 V’ta aynı akım için gereken direnci seç.',
      ],
    },
    uses: [
      'Okul ve atölye kitleri: radyo, saat ve robot kitleri aynı baskı okuma ve lehim sırasıyla kurulur.',
      'Yedek parça kartları: küçük gösterge ve anahtar kartları elle dizilip onarılır.',
      'Girişim prototipleri: ilk on kart çoğu zaman elle lehimlenir, sorunlar seri üretimden önce ortaya çıkar.',
    ],
    extend: [
      '555 flaşör kitini lehimle; önce kaç eklem olduğunu say, süreyi tahmin et ve gerçekleşenle karşılaştır.',
      'Kitin için bir montaj kılavuzu yaz: parça listesi, sıra, kontrol noktaları ve ilk çalıştırma ölçümü.',
      'Aynı devreyi PCB editöründe kendin çiz (13.6) ve hazır kitle yerleşimini karşılaştır.',
    ],
  },

  'l13-sokme': {
    lab: {
      aim: 'Kalkmış pedi jumper kabloyla, yanlış direnci söküp takarak onarmak; pompa ve fitilin ne kadar lehim aldığını ve pedin ne kadar ısıya dayandığını ölçmek.',
      theory: [
        'Kalkmış ped, bakırın karttan ayrılmasıdır; lehim yeniden tutmaz. Akım yolu, aynı ağdaki sağlam bir noktaya çekilen kabloyla (jumper) geri kurulur.',
        'Pompa bir basışta eriyik lehimin yaklaşık %85’ini alır; geriye 0,15 katı kalır. Fitil saniyede yaklaşık 0,9 birim emer, bu yüzden ince kalıntı için uygundur.',
        'Ped hasarı ısı dozuyla birikir: 320 °C’nin üstünde her saniye (T − 320) / 40 eklenir, şeritli pertinaksta toplam 3 olunca ped kalkar. Soğuyunca sıfırlanmaz.',
        'Yanlış 4,7 kΩ direnç LED’i bozmaz, yalnız akımı küçültür: (5 − 1,9) / 4700. Bu kadar küçük akımda LED’in gerilimi 1,7 V’a iner; ölçülen akım hesaptan biraz büyük çıkar.',
        'Parça ancak bütün bacaklarının lehimi alınınca serbest kalır; zorlamak sağlam pedi de koparır.',
      ],
      procedure: [
        'LED akımını ölç. Voltmetre’yi LED katodunun bacağı ile pilin eksisi arasına bağla; sağlam devrede 0 V olması gereken bu iki nokta arasındaki gerilimle kopuk yeri doğrula.',
        'LED katodundan G5’e jumper kablo çek ve G5’i lehimle. LED akımını yeniden ölç.',
        'R1’in bir ekleminde pompayı, ötekinde fitili kullan; istasyondaki lehim yüzdesini önce ve sonra yaz.',
        'Direnci 470 Ω yap, iki eklemi yeniden lehimle ve akımı ölç.',
        'Kartın boş bir köşesinde uç ayarını 400 °C yap, tek bir boş pedi kalkana kadar ısıt ve süreyi ölç. 330 °C ile karşılaştır.',
        'Onarım kaydı yaz: arızalar, kullanılan araç, ısıtma süreleri, son ölçüm.',
      ],
      expected: [
        BASLIK,
        ['LED akımı, jumper takılı, 4,7 kΩ', mA(seri(5, 'red', 4700), 2), '0,70 mA'],
        ['LED akımı, 470 Ω takılınca', mA(seri(5, 'red', 470)), '6,7 mA'],
        ['%198’lik eklemde bir pompa basışından kalan', yz(TEL * 1.8 * 0.15, 0), '%30'],
        ['%99’luk eklemi fitille temizleme süresi', B((TEL * 0.9 - 0.05) / 0.9, 2, 's'), '1,05 s'],
        ['Boş pedin kalkma süresi, 400 °C', B(kalkma(TAU.serit, 400), 1, 's'), '7,4 s'],
        ['Boş pedin kalkma süresi, 330 °C', B(kalkma(TAU.serit, 330), 1, 's'), '23,5 s'],
      ],
      errors: [
        'Pompaya lehim donmuşken basmak → hiçbir şey çekilmez → havyayı çekmeden önce pompayı yaklaştır, erirken bas.',
        'Parçayı lehim erimeden penseyle çekmek → sağlam ped de kopar → iki eklemi de temizle, bacağın serbest oynadığını gör.',
        'Aynı pedi üst üste uzun süre ısıtmak → doz birikir ve ped kalkar → her denemeyi 3–4 s ile sınırla, arada dinlendir, sıcaklığı düşür.',
        'Jumper’ı yanlış şeride lehimlemek → LED yanmaz ya da kısa devre olur → önce şemada hedef ağı (G, pil eksisi) işaretle.',
      ],
      questions: [
        'Jumper takılınca ölçülen akım hesaptaki 0,66 mA’den neden yaklaşık %6 büyük?',
        'Erimiş lehim ısı geçişini yaklaşık 2,2 kat hızlandırır (τ ≈ 1,2 s). Lehimli ped 4 s sonunda 330 °C ve 400 °C uçla kaç dereceye çıkar, hangisi pedi yıpratır?',
        '%99’luk bir eklemde pompa neden bir basışta “tamamen temiz” sonucunu verebilir?',
        '16 bacaklı bir entegre sökülecek. Bacak bacak pompalamaktan başka hangi yol var?',
        'Jumper kablonun onarımı kalıcı sayılır mı?',
      ],
      answers: [
        `V_F = 1,9 V, 20 mA içindir; 0,7 mA’de LED yalnız 1,73 V düşürür. (5 − 1,73) / 4700 = ${mA((5 - 1.73) / 4700, 2)}.`,
        `T = T_uç − (T_uç − 25) · e^(−4/1,18): 330 °C uçla ≈ ${tr(sicaklik(TAU.serit / 2.2, 330, 4), 0)} °C, 400 °C uçla ≈ ${tr(sicaklik(TAU.serit / 2.2, 400, 4), 0)} °C. İlki 320 °C eşiğinde kalır, ikincisi eşiği çok aşar ve her denemede doz biriktirir.`,
        `Kalan ${yz(TEL * 0.9 * 0.15, 0)} olur; bu kadar az lehim bacağı tutamaz ve simülatör eklemi temiz sayar.`,
        'Sıcak hava istasyonu, bütün bacakları birden ısıtan özel uç ya da entegre feda edilecekse bacakları kesip tek tek sökmek.',
        'Doğru lehimlenip karta sabitlenirse evet; havacılıkta bile tanımlı bir onarım yöntemidir. Akımı taşıyacak kesit ve yalıtım seçilmelidir.',
      ],
      extend: [
        'Kalkmış pedi iki farklı noktadan onar ve hangisinin daha kısa akım yolu verdiğini tartış.',
        '360 °C için kalkma süresini hesapla, sonra ölç; üç noktayla süre–sıcaklık eğrisini çiz.',
      ],
    },
    uses: [
      'Telefon ve oyun kolu onarımı: kopan şarj soketi pedleri ince jumper telleriyle geri bağlanır.',
      'Ar-Ge laboratuvarı: ilk kartlardaki tasarım hataları, yeni kart gelene kadar jumper ile düzeltilir.',
      'Yeniden kullanım: bozuk kartlardan motor, soket ve entegre sökülüp başka projede değerlendirilir.',
    ],
    extend: [
      'Projelerdeki “Arızalı kart: tamir et” görevini yap; her onarımdan sonra akımı ölçüp kayıt tut.',
      'Bir onarımın parça, süre ve enerji maliyetini yeni ürünle karşılaştıran bir hesap yap.',
      'Sıcak hava ile yüzey montaj parçası sökme adımlarını araştırıp kısa bir yönerge yaz.',
    ],
  },

  'l13-pcb': {
    lab: {
      aim: '555 flaşörün çalışmasını ölçüp şemayı doğruladıktan sonra kartını tasarlamak; kural denetiminden geçen tasarımı üretim dosyalarıyla birlikte teslim etmek.',
      theory: [
        'Kart çizilmeden önce şema doğrulanır; yanlış şemanın kusursuz kartı da yanlıştır. 555’in yanık süresi 0,693 · (R1 + R2) · C, sönük süresi 0,693 · R2 · C’dir.',
        'Netlist, hangi bacağın hangisine bağlanacağının listesidir. Editör parçaları yerleştirir, yönlendirici her ağı bakır yola çevirir.',
        'DRC (tasarım kuralı denetimi) kısa devreyi, yetersiz açıklığı ve bağlanmamış ağı arar. Sıfır ihlal, üretilebilirliğin ilk şartıdır; devrenin doğru çalıştığını göstermez.',
        'Gerber paketi her katman için ayrı bir dosya içerir: iki bakır, iki lehim maskesi, ipek baskı, kart kenarı ve delik listesi.',
        'Yol direnci R = ρ · L / (w · t)’dir. 21 mA’lik LED yolunda düşüm mikrovolt–milivolt düzeyindedir; besleme yolu yine de kalın çizilir.',
      ],
      design: [
        ['Büyüklük', 'Değer', 'Nasıl seçildi'],
        ['Yanık süresi', B(T_YANIK * 1000, 0, 'ms'), '0,693 · 48 kΩ · 10 µF'],
        ['Sönük süresi', B(T_SONUK * 1000, 0, 'ms'), '0,693 · 47 kΩ · 10 µF'],
        ['LED direnci', '330 Ω', 'Yaklaşık 21 mA; gerçek NE555 çıkışında 1,5 V kadar düşüm olduğundan akım daha küçük olur'],
      ],
      procedure: [
        'Osiloskop ekle: CH1 555’in ÇIKIŞ bacağına, GND devrenin eksisine; zaman / bölme 0,2 s. Yanık ve sönük süreyi ölç, frekansı hesapla.',
        'LED yanarken akımını oku.',
        'Dışa aktar → PCB tasarla ile editörü aç. Önce parçaları elle yer değiştirerek bağlantı çizgilerini kısalt.',
        'Otomatik yönlendir düğmesine bas; yol sayısını ve via olup olmadığını not et.',
        'DRC listesini oku. Bir parçayı bilerek öbürünün üstüne sürükle, çıkan ihlalleri gör, sonra düzelt.',
        'Gerber indir (.zip) ile paketi al; içindeki dosyaları say ve her birinin hangi katman olduğunu yaz.',
      ],
      expected: [
        BASLIK,
        ['LED’in yanık kalma süresi', ms(T_YANIK), '332 ms'],
        ['LED’in sönük kalma süresi', ms(T_SONUK), '332 ms'],
        ['Yanıp sönme frekansı', B(1 / (T_YANIK + T_SONUK), 2, 'Hz'), '1,51 Hz'],
        ['LED akımı, yanarken', mA(seri(9, 'red', 330)), '21,0 mA'],
        ['DRC ihlali, yönlendirmeden sonra', '0', '0'],
        ['Gerber paketindeki dosya', tr(2 + 2 + 1 + 1 + 1, 0), '7'],
      ],
      errors: [
        'Şemayı değiştirip kartı yeniden yönlendirmemek → editör tasarımı eski sayar, üretilen kart şemaya uymaz → her değişiklikten sonra yönlendir ve DRC çalıştır.',
        'DRC’de “bağlanmamış ağ” kalmışken Gerber almak → kart gelir, bir bacak boşta kalır → liste boşalmadan dosya indirme.',
        'Elektrolitik kondansatörün artı ucunu baskıda göstermemek → yarısı ters takılır → ipek baskıda + işaretini denetle.',
        'Pil konnektörünü kartın ortasına koymak → kablo parçaların üstünden geçer → bağlantıları kenara yerleştir, sonra kalan parçaları diz.',
      ],
      questions: [
        'Yanık ve sönük süre neredeyse eşit. R1 büyütülürse ne değişir?',
        'DRC temiz ama kart çalışmıyor. Bu nasıl olabilir?',
        'Bir yolun direnci için L = 60 mm, w = 0,4 mm, t = 35 µm verildi. 21 mA’de kaç mV düşer?',
        'Neden üretici tek bir resim değil, katman katman dosya ister?',
        'Yanıp sönmeyi 0,5 Hz’e indirmek için kartı değiştirmeden ne yaparsın?',
      ],
      answers: [
        'Yanık süre (R1 + R2) ile uzar, sönük süre değişmez; doluluk oranı %50’den yukarı çıkar ve frekans düşer.',
        'DRC yalnız geometriyi şemayla karşılaştırır. Şema yanlışsa ya da parça değeri, yönü hatalıysa kart kurallara uygun biçimde yanlış olur.',
        `R = 1,72·10⁻⁸ · 0,06 / (0,4·10⁻³ · 35·10⁻⁶) ≈ ${tr(((1.72e-8 * 0.06) / (0.4e-3 * 35e-6)) * 1000, 0)} mΩ; düşüm ≈ ${tr(((1.72e-8 * 0.06) / (0.4e-3 * 35e-6)) * 0.021 * 1000, 1)} mV.`,
        'Bakır aşındırma, maske, baskı ve delme ayrı makinelerde yapılan ayrı işlemlerdir; her biri yalnız kendi katmanını okur.',
        `C1’i yaklaşık 3 katına çıkarırım: 10 · 1,52 / 0,5 ≈ ${tr((10 * (1 / (T_YANIK + T_SONUK))) / 0.5, 0)} µF; standart 33 µF. Kılıf aynıysa kart değişmez.`,
      ],
      extend: [
        'Kartı elle yerleştirip otomatik yerleşimle karşılaştır: kart alanı, toplam yol boyu ve via sayısı.',
        'Yol genişliğini artırıp yeniden yönlendir; DRC’nin hangi noktada ihlal vermeye başladığını bul.',
      ],
    },
    uses: [
      'Kart üretim siparişi: üreticiler Gerber ve delik dosyasını yükletip birkaç gün içinde kart gönderir.',
      'Ürün geliştirme: her sürümün şeması, yerleşimi ve DRC raporu birlikte arşivlenir.',
      'Hobi elektroniği: breadboard’da denenen devre kendi baskılı kartına taşınıp kutuya konur.',
    ],
    extend: [
      'Kartın 3B önizlemesine bakıp montaj delikleri ve kutu için ölçülü bir çizim hazırla.',
      'Parçaları yüzey montaj (0805, SOIC) düşünerek kart alanının ne kadar küçüleceğini tahmin et.',
      'Koşan ışık (555 + CD4017) devresinin kartını tasarla; yönlendirme tıkanınca hangi parçayı neden oynattığını not et.',
    ],
  },
};

export default { ...L7, ...L8, ...L9, ...L10, ...L11, ...L12, ...L13 };
