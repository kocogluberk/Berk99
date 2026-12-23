// Föy partisi prj-b (biçim: index.js): Entegreler, Modüller, Ölçüm, Modüller 2.
// Kuram sütunu aşağıdaki formüllerden hesaplanır; Simülasyon sütunu tests/labs-prj-b.test.js'te yeniden ölçülür.

const PRE = [[1e6, 'M'], [1e3, 'k'], [1, ''], [1e-3, 'm'], [1e-6, 'µ'], [1e-9, 'n']];
const tr = (s) => String(s).replace('-', '−').replace('.', ',');
/** Belirli basamakla: fix(4.5, 2, 'V') → "4,50 V" */
const fix = (v, d, unit = '') => tr(v.toFixed(d)) + (unit ? ` ${unit}` : '');
/** Üç anlamlı basamak ve ön ekle: si(0.0215, 'A') → "21,5 mA" */
const si = (v, unit, n = 3) => {
  const [k, p] = PRE.find(([m]) => Math.abs(v) >= m * 0.9995) || [1, ''];
  return `${tr((v / k).toPrecision(n))} ${p}${unit}`;
};
const pct = (oran, d = 1) => `%${fix(100 * oran, d)}`;

const LN2 = Math.LN2; // 0,693
/** LED'lerin 20 mA dolayındaki tipik ileri gerilimi (V) */
const VF = { red: 1.9, orange: 2.0, yellow: 2.05, green: 2.2, blue: 3.0, white: 3.1 };
const RHC = 40; // 74HC çıkışının iç direnci (Ω, yaklaşık)
const RPIN = 25; // Uno pininin iç direnci (Ω, yaklaşık)
/** LDR'nin direnci: 10 lx'te 10 kΩ, eğim 0,8 */
const rLdr = (lx) => 10e3 * (lx / 10) ** -0.8;

const BAS = ['Ölçüm', 'Kuram', 'Simülasyon'];
const TAS = ['Büyüklük', 'Değer', 'Nasıl seçildi'];

// ------------------------------------------------------------------ Entegreler
const entegre1 = {
  '555 yanıp sönen LED': {
    aim: 'NE555 zamanlayıcıyı kararsız (astable) çalıştırıp LED’i kendi kendine yakıp söndürmek; yanıp sönme hızının R1, R2 ve C1’den nasıl hesaplandığını ölçerek görmek.',
    theory: [
      'NE555’in içinde iki karşılaştırıcı vardır. C1’in gerilimi beslemenin 2/3’üne (6 V) çıkınca boşaltma, 1/3’üne (3 V) inince yeniden doldurma başlar. Devre bu iki sınır arasında durmadan gidip gelir.',
      'C1 dolarken akım R1 + R2’den geçer ve OUT yüksektir; boşalırken yalnız R2’den DIS pinine akar ve OUT düşüktür.',
      'Yanık süre 0,693·(R1 + R2)·C1, sönük süre 0,693·R2·C1’dir. Toplamları periyodu verir: f ≈ 1,44 / ((R1 + 2·R2)·C1).',
      'R1 (1 kΩ), R2’nin (47 kΩ) yanında çok küçük olduğu için iki süre neredeyse eşittir: LED zamanın yaklaşık yarısında yanar.',
    ],
    design: [
      TAS,
      ['R2', '47 kΩ', 'C1 = 10 µF ile gözle sayılabilen, saniyede yaklaşık 1,5 yanıp sönme için'],
      ['R1', '1 kΩ', 'Boşaltma sırasında DIS pini toprağa çekilir ve R1’den 9 mA geçer; daha küçük R1 bu akımı büyütür'],
      ['C1', '10 µF / 16 V', 'Üzerindeki gerilim en çok 6 V; 16 V’luk parça iki kattan fazla pay bırakır'],
      ['R3', '330 Ω', '(9 V − 1,9 V) / 330 Ω ≈ 21 mA; LED parlak yanar ama sınıra yakındır'],
    ],
    procedure: [
      'Simüle Et kipine geç. LED1’in 10 yanışını kronometreyle say, süreyi 10’a bölerek periyodu bul ve yaz.',
      'Canlı Ölçümler kartında Kanal olarak LED1’i seç; Frekans kutucuğundaki değeri yaz ve 1. adımdaki periyodun tersiyle karşılaştır.',
      'Kanalı C1’e al. Testere dişine benzeyen eğrinin en üst ve en alt gerilimini oku; bunların 9 V’un 2/3’ü ve 1/3’ü olduğunu denetle.',
      'Simülasyon hızını 0,1× yap, LED1’e tıkla ve LED yanarken Özellikler’deki Akım değerini kaydet. Sonra hızı 1×’e geri al.',
      'C1’in kapasitesini 4,7 µF yap. Yeni frekansı önce formülle hesapla, sonra Canlı Ölçümler’den oku.',
      'C1’i 10 µF’a döndür, R1’i 47 kΩ yap. LED’in artık sönük kaldığının iki katı süre yandığını gözle.',
      'R1’i 1 kΩ’a döndür, ölçümlerini aşağıdaki tabloya geçir.',
    ],
    expected: [
      BAS,
      ['Yanıp sönme frekansı', fix(1 / (LN2 * 95e3 * 10e-6), 2, 'Hz'), '1,51 Hz'],
      ['LED’in bir yanışta yanık kaldığı süre', si(LN2 * 48e3 * 10e-6, 's'), '333 ms'],
      ['C1 geriliminin tepe değeri', fix((9 * 2) / 3, 2, 'V'), '6,00 V'],
      ['C1 geriliminin en alt değeri', fix(9 / 3, 2, 'V'), '3,00 V'],
      ['LED1 akımı (yanarken)', si((9 - VF.red) / 330, 'A'), '21,0 mA'],
    ],
    errors: [
      'C1 ters takılırsa → elektrolitik kondansatör ters gerilimde bozulur, zamanlama kayar ya da LED hiç yanıp sönmez → uzun bacağı (+) THR/TRIG tarafına, çizgili kenarı toprağa bağla.',
      'TRIG (2) ile THR (6) birleştirilmezse → C1 bir kez dolar ve LED takılı kalır → iki pini kısa bir kabloyla birbirine bağla; C1’in artı ucu ikisine de gitmelidir.',
      'RESET (4) boşta bırakılırsa → çıkış rastgele kesilir, gerçek devrede elini yaklaştırınca bile davranış değişir → RESET’i doğrudan beslemeye bağla.',
      'C1 için µF yerine nF değer girilirse → LED yanıp sönmez, sürekli ve biraz sönük yanıyor görünür → frekans yüzlerce hertze çıkmıştır; değeri 10 µF yap.',
    ],
    questions: [
      'LED’in tam saniyede bir (1 Hz) yanıp sönmesi için, C1 = 10 µF ve R1 = 1 kΩ kalırken R2 kaç kΩ olmalı?',
      'Pil 9 V’tan 6 V’a düşse yanıp sönme frekansı değişir mi?',
      'Bu bağlantıda LED’in yanık süresi neden sönük süresinden kısa yapılamaz?',
      'R1 sıfır ohm yapılırsa ne olur?',
    ],
    answers: [
      `R1 + 2·R2 = 1,44 / (1 Hz · 10 µF) ≈ 144 kΩ; buradan R2 ≈ ${fix((1.4427 / 1e-5 - 1000) / 2000, 1, 'kΩ')} bulunur. En yakın standart değer 68 kΩ’dur.`,
      'Değişmez. Karşılaştırma sınırları da beslemenin 1/3’ü ve 2/3’ü olduğundan pil düşünce onlar da aynı oranda düşer; doldurma hızı ile sınır birlikte küçülür, süre aynı kalır.',
      'Doldurma R1 + R2’den, boşaltma yalnız R2’den olur. R1 sıfırdan büyük olduğu için doldurma, yani LED’in yandığı süre her zaman biraz daha uzundur. Çözüm, iki yolu diyotlarla ayırmaktır.',
      'Boşaltma başladığında DIS transistörü beslemeyi doğrudan toprağa kısa devre eder; entegre ısınır ve bozulur. R1 bu akımı sınırladığı için en az 1 kΩ seçilir.',
    ],
    extend: [
      'OUT ile + arasına ikinci bir LED ve 330 Ω ekle: OUT düşükken o yanar, iki LED sırayla yanıp söner.',
      'R2’nin yerine 1 kΩ direnç ile 100 kΩ potansiyometreyi seri koy; yanıp sönme hızını elle ayarla.',
      'LED yerine buzzer bağlayıp C1’i küçült; devre ayarlanabilir bir uyarı sesi üretir.',
    ],
  },

  'Gece lambası (LDR + LM358)': {
    aim: 'Ortam kararınca kendiliğinden yakılan bir lamba yapmak; LM358’i karşılaştırıcı gibi kullanarak ışığı ölçen gerilimin ayarlı bir eşikle nasıl karşılaştırıldığını öğrenmek.',
    theory: [
      'LDR, ışık arttıkça direnci düşen bir dirençtir. Buradaki model 10 lx’te 10 kΩ, 300 lx’te (aydınlık oda) yaklaşık 660 Ω verir.',
      'R1 (10 kΩ) ile LDR1 bir gerilim bölücü kurar: IN1+ = 9 V · R_LDR / (R1 + R_LDR). Ortam kararınca LDR’nin direnci, dolayısıyla IN1+ gerilimi yükselir.',
      'POT1’in orta ucu IN1− girişine eşik gerilimini verir. Orta konumda eşik 4,5 V’tur; bu da LDR’nin tam 10 kΩ olduğu 10 lx’e karşılık gelir.',
      'Geri beslemesi olmayan işlemsel yükselteç iki girişin farkını binlerce kat büyütür; bu yüzden çıkış ya en yüksek ya en düşük değerdedir. IN1+ büyükse çıkış yükselir.',
      'LM358’in çıkışı beslemeye tam ulaşamaz, yaklaşık 1,5 V altında kalır. LED akımı bu yüzden 9 V’a göre değil yaklaşık 7,5 V’a göre hesaplanır.',
    ],
    design: [
      TAS,
      ['R1', '10 kΩ', 'LDR’nin istenen eşikteki (10 lx) direncine eşit seçildi; bölücü en duyarlı olduğu yerde çalışır'],
      ['POT1', '10 kΩ trimpot', 'Eşiği 0–9 V arasında her yere koyabilmek için'],
      ['R2', '470 Ω', '(9 − 1,5 − 3,1) V / 470 Ω ≈ 9 mA; beyaz LED rahat yanar, LM358 zorlanmaz'],
    ],
    procedure: [
      'Simüle Et kipinde LDR1’e tıkla; Ortam ışığı 300 lx iken LED1’in sönük olduğunu gör.',
      'Sol araç çubuğundaki Ölç aracını seç: kırmızı probu U1’in IN1−, siyah probu GND pinine koy ve eşik gerilimini yaz.',
      'Kırmızı probu IN1+ pinine taşı, 300 lx’teki gerilimi yaz.',
      'Ortam ışığını 20 lx’e indir ve IN1+ gerilimini yeniden yaz; lambanın hâlâ sönük kaldığını, çünkü 4,5 V’un aşılmadığını denetle.',
      'Ortam ışığını 0 lx yap: LED1 yanar. LED1’e tıklayıp akımını kaydet.',
      'POT1’in Konum değerini %80 yap, ışığı 60 lx’ten 50 lx’e indir. Lambanın bu kez alacakaranlıkta yandığını gör; IN1−’in yeni değerini yaz.',
    ],
    expected: [
      BAS,
      ['Eşik gerilimi IN1− (POT1 %50)', fix(9 / 2, 2, 'V'), '4,50 V'],
      ['IN1+ gerilimi (300 lx, aydınlık)', si((9 * rLdr(300)) / (10e3 + rLdr(300)), 'V'), '556 mV'],
      ['IN1+ gerilimi (20 lx, loş)', fix((9 * rLdr(20)) / (10e3 + rLdr(20)), 2, 'V'), '3,28 V'],
      ['LED1 akımı (0 lx, karanlık)', si((9 - 1.5 - VF.white) / (470 + 20), 'A'), '9,06 mA'],
      ['Eşik gerilimi (POT1 %80)', fix(9 * 0.2, 2, 'V'), '1,80 V'],
    ],
    errors: [
      'LDR1 ile R1 yer değiştirirse → lamba tersine çalışır, gündüz yanıp gece söner → LDR IN1+ ile toprak arasında, R1 ise + ile IN1+ arasında olmalı.',
      'IN1+ ve IN1− karıştırılırsa → devre yine ters çalışır → POT1’in orta ucunu 2 numaralı pine (IN1−), bölücünün ortasını 3 numaralı pine (IN1+) götür.',
      'LED lambanın içine, LDR’nin dibine konursa → lamba yanınca LDR aydınlanır, lamba söner ve hızla titrer → gerçek devrede LED’in ışığının LDR’ye gelmesini engelle.',
      'POT1 en uca çevrilirse → LED hep yanık ya da hep sönük kalır → eşik 0 V ya da 9 V’a gitmiştir; potu orta bölgeye getir.',
    ],
    questions: [
      'Lamba neden 20 lx’te yanmıyor da daha karanlıkta yanıyor?',
      'Lambanın daha aydınlıkta, örneğin 50 lx dolayında yanması için eşik kaç volt olmalı?',
      'LED akımı neden (9 − 3,1) / 470 = 12,6 mA değil de 9 mA dolayında?',
      'Işık tam eşik değerinde titreşirse lamba da titrer. Bunu önlemek için ne eklenir?',
    ],
    answers: [
      `20 lx’te LDR ${si(rLdr(20), 'Ω')} olur ve IN1+ ${fix((9 * rLdr(20)) / (10e3 + rLdr(20)), 2, 'V')}’ta kalır; eşik ise 4,50 V’tur. IN1+ eşiği ancak 10 lx’in altında aşar.`,
      `50 lx’te LDR ${si(rLdr(50), 'Ω')} olur, bölücü ${fix((9 * rLdr(50)) / (10e3 + rLdr(50)), 2, 'V')} verir. Eşik bunun hemen altına, örneğin 1,9 V’a ayarlanmalıdır (POT1 yaklaşık %79).`,
      'LM358’in yüksek çıkışı beslemenin yaklaşık 1,5 V altında kalır ve çıkışın küçük bir iç direnci vardır. Dirence kalan gerilim bu nedenle 5,9 V değil yaklaşık 4,4 V’tur.',
      'Çıkıştan IN1+ girişine büyük bir direnç (örneğin 100 kΩ–1 MΩ) bağlanır. Böylece yanma ve sönme eşikleri birbirinden ayrılır; buna histerezis denir.',
    ],
    extend: [
      'OUT1 ile IN1+ arasına 220 kΩ direnç ekle ve histerezisin yanma ile sönme ışıkları arasında açtığı farkı ölç.',
      'LED’in yerine 1 kΩ baz direnci, NPN transistör ve röle bağla; aynı devre daha büyük bir lambayı açıp kapatır.',
      'Boştaki ikinci yükselteci (IN2, OUT2) LDR sinyaline başka bir eşikle bağlayıp iki kademeli aydınlatma yap.',
    ],
  },

  'AND kapısı': {
    aim: '74HC08 entegresindeki bir AND (VE) kapısının doğruluk tablosunu iki butonla çıkarmak; çekme dirençlerinin girişleri neden kararlı tuttuğunu görmek.',
    theory: [
      'AND kapısının çıkışı yalnız iki girişi de 1 (yüksek gerilim) iken 1 olur. Bir girişin 0 olması çıkışı 0 yapmaya yeter.',
      '74HC ailesinde girişe beslemenin yaklaşık %70’inden yüksek gerilim gelirse 1, %30’undan düşük gelirse 0 sayılır. Aradaki bölge belirsizdir.',
      'Buton bırakılınca giriş havada kalmasın diye R1 ve R2 (10 kΩ) girişi toprağa çeker. Bunlara aşağı çekme (pull-down) direnci denir.',
      'Çıkışın yaklaşık 40 Ω iç direnci vardır. LED akımı hem R3’ten hem bu iç dirençten geçer: I = (6 − 2,2) / (330 + 40).',
    ],
    design: [
      TAS,
      ['Besleme', '6 V (4 × AA)', '74HC08 2–6 V arasında çalışır; 9 V pil doğrudan bağlanamaz'],
      ['R1, R2', '10 kΩ', 'Basılıyken 6 V / 10 kΩ = 0,6 mA boşa akar; giriş yine de sağlam biçimde 0’a çekilir'],
      ['R3', '330 Ω', 'Yeşil LED’e yaklaşık 10 mA verir; kapı çıkışı için güvenli bir akımdır'],
    ],
    procedure: [
      'Simüle Et kipinde hiçbir butona basmadan LED1’i ve LP1 mantık probunu gözle; tabloya 0 0 → çıkış satırını yaz.',
      'Yalnız BTN1’e basılı tut, sonucu yaz. Sonra yalnız BTN2’ye basılı tut, sonucu yaz.',
      'BTN1’e çift tıklayıp basılı kilitle, sonra BTN2’ye bas: LED1 yanar, mantık probu 1 gösterir. Dördüncü satırı da yaz.',
      'İki buton basılıyken LED1’e tıklayıp akımını, LP1’e tıklayıp 1Y çıkışının gerilimini kaydet.',
      'Butonlardan biri basılıyken R1’e (ya da R2’ye) tıkla ve çekme direncinden geçen akımı oku.',
      'Doğruluk tablonu Y = A·B bağıntısıyla karşılaştır.',
    ],
    expected: [
      BAS,
      ['LED1 akımı (iki buton basılı)', si((6 - VF.green) / (330 + RHC), 'A'), '10,3 mA'],
      ['1Y çıkış gerilimi (iki buton basılı)', fix(6 - (RHC * (6 - VF.green)) / (330 + RHC), 2, 'V'), '5,58 V'],
      ['Basılı butonun çekme direncindeki akım', si(6 / 10e3, 'A'), '599 µA'],
      ['Tek buton basılıyken LED1', 'sönük (1·0 = 0)', 'sönük'],
    ],
    errors: [
      'Çekme direnci takılmazsa → buton bırakıldığında giriş boşta kalır, LED kendi kendine yanıp sönebilir → R1 ve R2’yi girişlerden toprağa bağla.',
      'VCC (14) ya da GND (7) unutulursa → LED hiç yanmaz veya çok sönük yanar → entegre girişlerden beslenmeye çalışır; önce besleme pinlerini bağla.',
      'Kullanılmayan kapıların girişleri boşta bırakılırsa → gerçek entegre gereksiz akım çeker ve ısınabilir → hepsini toprağa bağla, çıkışlarını ise boş bırak.',
      '4 × AA yerine 9 V pil takılırsa → 74HC08 dayanma sınırı aşıldığı için bozulur → en çok 6 V ver ya da önce 7805 kullan.',
    ],
    questions: [
      'Doğruluk tablosunun dört satırını yaz. Çıkış hangi satırda 1’dir?',
      'Aynı işi entegre olmadan yapmak istesen iki butonu nasıl bağlardın?',
      'LED’in yalnız iki butona birlikte basınca sönmesini, öteki durumlarda yanmasını istesen hangi entegreyi kullanırdın?',
      'R3 330 Ω yerine 1 kΩ olsa LED akımı kaç mA olur?',
    ],
    answers: [
      '0·0 = 0, 0·1 = 0, 1·0 = 0, 1·1 = 1. Çıkış yalnız iki butona birlikte basılan son satırda 1’dir.',
      'İki butonu seri bağlardım: akım ancak ikisi de kapalıyken geçer. Paralel bağlansaydı VEYA işlemi olurdu.',
      '74HC04 içindeki bir NOT kapısını 1Y’nin ardına eklerdim. Doğrudan 74HC00 da olur: onun kapıları VE işleminin tersini (VE-DEĞİL) verir.',
      `(6 − 2,2) V / (1000 + 40) Ω ≈ ${si((6 - VF.green) / 1040, 'A')}; LED daha sönük ama yine görünür biçimde yanar.`,
    ],
    extend: [
      'Üçüncü bir buton ekle: 1Y’yi 2A’ya, yeni butonu 2B’ye bağlayarak üç girişli AND yap.',
      '74HC08’i sahneden silip aynı pin dizilişindeki 74HC32’yi (OR) tak ve doğruluk tablosunu yeniden çıkar.',
      'BTN2’nin yerine anahtar koy: anahtar sistemi “etkin” yapan izin girişi olur, buton ancak izin varken çalışır.',
    ],
  },

  '74HC595 ile 8 LED': {
    aim: 'Uno’nun yalnız üç pinini kullanarak 74HC595 kaydırmalı yazmaçla 8 LED sürmek ve 0–255 arası sayan bir ikili sayaç görmek.',
    theory: [
      '74HC595’e veri tek telden sırayla girer: SER hattındaki bit, SRCLK her yükseldiğinde içerideki 8 gözlü rafa kayar.',
      'Sekiz bit yerleşince RCLK’ye verilen darbe rafı çıkışlara kopyalar. Böylece bitler kayarken LED’ler titremez, hepsi aynı anda değişir.',
      'shiftOut(…, MSBFIRST, sayi) en büyük biti önce yollar; en küçük bit (1’ler) QA’da, en büyük bit (128’ler) QH’de kalır.',
      'QA her adımda, QB iki adımda bir değişir. n’inci çıkışın periyodu bir öncekinin iki katıdır; ikili saymanın kuralı budur.',
      'Her çıkışın yaklaşık 40 Ω iç direnci vardır: I = (5 − V_LED) / (220 + 40).',
    ],
    design: [
      TAS,
      ['SER / SRCLK / RCLK', 'D2 / D3 / D4', 'Programdaki pinMode ve shiftOut satırlarıyla aynı üç pin'],
      ['LED dirençleri', '220 Ω', 'Kırmızı LED’e yaklaşık 12 mA; 8 LED birden yansa bile entegrenin toplam akımı 80 mA dolayında kalır'],
      ['SRCLR, OE', '5 V, GND', 'SRCLR yüksek: silme kapalı. OE düşük: çıkışlar açık'],
      ['Adım süresi', '300 ms', 'Sayının LED’lerden rahat okunabilmesi için'],
    ],
    procedure: [
      'Simüle Et kipinde ilk 16 adımı gözle; LED1’in (QA) her adımda değiştiğini, LED2’nin iki adımda bir değiştiğini doğrula.',
      'Uno’ya tıkla, Seri port sekmesinde yazılan ikili sayıları LED’lerle karşılaştır. En sağdaki basamak LED1’dir.',
      'Canlı Ölçümler’de kanalı LED1 yap ve Frekans değerini yaz; sonra LED2’ye geç ve yarıya indiğini gör.',
      'Simülasyon hızını 0,1× yap; LED1 yanarken tıklayıp akımını oku. Aynısını yeşil LED4 yanarken yap ve farkın nedenini düşün.',
      'Kodu düzenle ile delay(300) değerini delay(100) yap; QA frekansının üç katına çıktığını ölç.',
      'shiftOut satırındaki MSBFIRST’ü LSBFIRST yap: sayma LED8’den başlar. Sonra geri al.',
    ],
    expected: [
      BAS,
      ['LED1 (QA) yanıp sönme frekansı', fix(1 / 0.6, 2, 'Hz'), '1,66 Hz'],
      ['Kırmızı LED1 akımı (yanarken)', si((5 - VF.red) / (220 + RHC), 'A'), '12,0 mA'],
      ['Turuncu LED2 akımı (yanarken)', si((5 - VF.orange) / (220 + RHC), 'A'), '11,6 mA'],
      ['sayi = 5 iken seri porta yazılan', (5).toString(2), '101'],
    ],
    errors: [
      'OE (13) boşta ya da 5 V’ta kalırsa → bütün LED’ler söner → OE’yi GND’ye bağla; bu pin düşükken çıkışlar açılır.',
      'SRCLR (10) toprağa giderse → yazmaç hep silinir, LED’ler hiç yanmaz → 10 numaralı pini 5 V’a bağla.',
      'RCLK ile SRCLK yer değiştirirse → LED’ler anlamsız sırayla, bir adım gecikmeli yanar → D3’ü 11 numaralı, D4’ü 12 numaralı pine götür.',
      'QH’ yanlışlıkla sekizinci LED’e bağlanırsa → LED8 kayma sırasında titrer → QH’ (9) zincirleme içindir; LED8’i QH (7) pinine bağla.',
    ],
    questions: [
      'sayi değişkeni byte türünde. 255’ten sonra ne olur?',
      'LED3’ün (QC) yanıp sönme periyodu kaç saniyedir?',
      'Üç Uno pini kullanmak doğrudan 8 pin kullanmaya göre ne kazandırır, ne kaybettirir?',
      'RCLK darbesi olmasaydı, yalnız SRCLK ile bit yollansaydı ne görürdün?',
    ],
    answers: [
      'byte 8 bittir, 255’ten sonra 0’a döner. Tam tur 256 adım × 300 ms ≈ 77 s sürer.',
      'QC dört adımda bir değişir, yani sekiz adımda bir turunu tamamlar: 8 × 0,3 s = 2,4 s.',
      '5 pin boşta kalır, üstelik QH’ ile ikinci entegre zincirlenince aynı üç pin 16 çıkış sürer. Karşılığında çıkışlar tek tek değil sırayla yüklenir, bu da biraz zaman alır.',
      'Çıkış yazmacı hiç güncellenmez, LED’ler açılıştaki durumda kalır. SRCLK yalnız içerideki rafı kaydırır.',
    ],
    extend: [
      'sayi++ yerine tek bitli bir değeri kaydırarak (1, 2, 4, …, 128, geri) yürüyen ışık programla.',
      'İkinci bir 74HC595’i QH’ çıkışından zincirle ve 16 LED sür.',
      'A0’a potansiyometre bağla; adım süresini analogRead ile 50–500 ms arasında ayarla.',
    ],
  },

  '7805 regülatör': {
    aim: '12 V’luk kaynaktan 7805 ile sabit 5 V elde etmek; giriş gerilimi değişirken çıkışın neden değişmediğini ve aradaki farkın nasıl ısıya dönüştüğünü ölçmek.',
    theory: [
      '7805 doğrusal bir gerilim düzenleyicidir: çıkışı 5 V’ta tutmak için giriş ile çıkış arasındaki direncini kendisi ayarlar.',
      'Düzgün çalışması için girişin çıkıştan yaklaşık 2 V yüksek olması gerekir (dropout). 7 V’un altında 5 V artık tutulamaz.',
      'Fazla gerilim ısıya dönüşür: P = (V_giriş − V_çıkış) · I_yük. Akım büyüdükçe soğutucu gerekir.',
      'Regülatörün kendi içi de yaklaşık 5 mA çeker; bu akım kaynaktan alınır ama yüke gitmez.',
    ],
    design: [
      TAS,
      ['Giriş gerilimi', '12 V', '5 V + 2 V sınırının epey üstünde; kaynak biraz düşse de çıkış bozulmaz'],
      ['C1', '100 µF / 25 V', 'Çıkıştaki ani akım isteklerini karşılar; 25 V dayanım 5 V için bol pay bırakır'],
      ['R1', '330 Ω', 'Mavi LED’in düşümü yaklaşık 3 V: (5 − 3) / 330 ≈ 6 mA'],
    ],
    procedure: [
      'Simüle Et kipinde MM1 multimetresine tıkla; V ⎓ kademesinde çıkış gerilimini yaz.',
      'LED1’e tıklayıp akımını, V1’e tıklayıp kaynaktan çekilen toplam akımı oku. Aradaki farkı regülatörün iç tüketimi olarak yaz.',
      'U1’e tıkla ve Güç değerini oku. (12 − 5) V × LED akımı ile karşılaştır.',
      'V1’in Gerilim değerini 9 V yap: çıkış 5 V’ta kalır, U1’in ısısı düşer. Yeni gücü yaz.',
      'V1’i 6,5 V’a, sonra 6 V’a indir; çıkışın girişi yaklaşık 2 V aşağıdan izlemeye başladığını kaydet.',
      'V1’i 12 V’a döndür, R1’i 100 Ω yap. LED akımının ve U1 ısısının birlikte arttığını gözle, sonra R1’i geri al.',
    ],
    expected: [
      BAS,
      ['Çıkış gerilimi (12 V girişte)', fix(5, 2, 'V'), '5,00 V'],
      ['LED1 akımı', si((5 - VF.blue) / 330, 'A'), '6,24 mA'],
      ['U1’de ısıya giden güç (12 V girişte)', si((12 - 5) * ((5 - VF.blue) / 330), 'W'), '43,7 mW'],
      ['Çıkış gerilimi (6,5 V girişte)', fix(6.5 - 2, 2, 'V'), '4,50 V'],
    ],
    errors: [
      'IN ile OUT ters bağlanırsa → çıkışta 5 V görünmez, gerçek 7805 bozulabilir → yazılı yüz sana bakarken soldan sağa IN, GND, OUT’tur.',
      'GND ortak yapılmazsa → çıkış neredeyse giriş gerilimine çıkar ve 5 V’luk parçalar yanar → 7805’in orta bacağını hem kaynağın hem yükün eksisine bağla.',
      'C1 ters takılırsa → elektrolitik ısınır, şişer ve patlayabilir → çizgili kenar (−) toprağa gelmeli.',
      'Giriş 5 V’luk bir adaptörden alınırsa → çıkış yaklaşık 3 V’ta kalır → regülatöre en az 7 V ver.',
    ],
    questions: [
      '7805’ten 500 mA çekilse 12 V girişte kaç watt ısı oluşur? Soğutucu gerekir mi?',
      'Aynı 500 mA için giriş 12 V yerine 8 V seçilirse ısı ne kadar azalır?',
      'Bu devrenin 12 V girişte verimi (yüke giden güç / kaynağın verdiği güç) yaklaşık yüzde kaçtır?',
      '9 V pil neden 7805 için uzun ömürlü bir kaynak değildir?',
    ],
    answers: [
      '(12 − 5) V × 0,5 A = 3,5 W. Soğutucusuz gövde bu ısıyı atamaz, entegre aşırı ısınıp kendini korumaya alır; soğutucu şarttır.',
      '(8 − 5) V × 0,5 A = 1,5 W olur; ısı 2 W azalır. Giriş 7 V sınırına yakın seçildikçe daha az enerji boşa gider.',
      `Yük gücü 5 V × 6,06 mA ≈ 30 mW, kaynak gücü 12 V × (6,06 + 5) mA ≈ 133 mW: verim yaklaşık ${pct((5 * 2 / 330) / (12 * (2 / 330 + 0.005)), 0)}.`,
      'Pil boşaldıkça 7 V’un altına iner ve çıkış düşmeye başlar. Üstelik kapasitesinin neredeyse yarısı regülatörde ısıya gider.',
    ],
    extend: [
      '7805 çıkışına Uno’yu ve bir servoyu bağlayıp hareket anında çıkış geriliminin sabit kalıp kalmadığını izle.',
      'Aynı işi bir LM2596 düşürücü modülle yap; kaynaktan çekilen akımı karşılaştırıp verim farkını hesapla.',
      'Girişe 1N4007 seri ekle: pil ters takılsa bile devre korunur. Çıkışın değişip değişmediğini ölç.',
    ],
  },
};

const entegre2 = {
  '555 tek atımlık zamanlayıcı': {
    aim: 'NE555’i tek atımlı (monostable) bağlayıp butona her basışta LED’i yaklaşık 1,1 saniye yakmak; süreyi R1 ve C1 ile hesaplayıp ölçmek.',
    theory: [
      'Bu bağlantıda 555 kendi kendine salınmaz. Boşta beklerken OUT düşüktür ve DIS pini C1’i boş tutar.',
      'BTN1 TRIG pinini 3 V’un (beslemenin 1/3’ü) altına çekince darbe başlar: OUT yükselir, DIS bırakılır ve C1, R1 üzerinden dolmaya koyulur.',
      'C1’in gerilimi 6 V’a (beslemenin 2/3’ü) ulaşınca darbe biter. Sıfırdan 2/3’e dolma süresi t = ln 3 · R1 · C1 ≈ 1,1·R1·C1’dir.',
      'R2 (10 kΩ), butona basılmadığında TRIG’i 9 V’ta tutar; bu yukarı çekme direnci olmasa gürültü bile darbe başlatırdı.',
    ],
    design: [
      TAS,
      ['R1', '100 kΩ', 'C1 = 10 µF ile 1,1 saniyelik darbe için'],
      ['C1', '10 µF / 16 V', 'Saniye düzeyinde süre için elektrolitik gerekir; gerilimi 6 V’u geçmez'],
      ['R2', '10 kΩ', 'Basılıyken yalnız 0,9 mA çeker, bırakınca TRIG’i hızla 9 V’a götürür'],
      ['R3', '330 Ω', '(9 − 2,2) V / 330 Ω ≈ 21 mA; yeşil LED parlak yanar'],
    ],
    procedure: [
      'Simüle Et kipinde BTN1’e kısa bir süre bas. LED1’in hemen yandığını ve kendi kendine söndüğünü gör.',
      'Canlı Ölçümler’de kanalı C1 yap, butona yeniden bas. Gerilimin sıfırdan 6 V’a tırmanıp birden sıfıra düştüğünü izle ve tepe değerini yaz.',
      'Kanalı LED1’e al; simülasyon hızını 0,25× yapıp grafikteki yanık bölümün süresini zaman ekseninden oku.',
      'Darbe bitmeden butona ikinci kez bas: sürenin uzamadığını doğrula.',
      'Butona 3 saniye basılı tut: LED bırakana kadar yanar. Nedenini kuram bölümünden bul.',
      'R1’i 220 kΩ yap, süreyi önce hesapla sonra ölç; ikisini tabloya yaz.',
      'LED1 yanarken tıklayıp akımını kaydet.',
    ],
    expected: [
      BAS,
      ['Darbe süresi (R1 = 100 kΩ)', fix(Math.log(3) * 100e3 * 10e-6, 2, 's'), '1,10 s'],
      ['LED1 akımı (darbe sırasında)', si((9 - VF.green) / 330, 'A'), '20,0 mA'],
      ['C1 geriliminin tepe değeri', fix((9 * 2) / 3, 2, 'V'), '5,98 V'],
      ['Darbe süresi (R1 = 220 kΩ)', fix(Math.log(3) * 220e3 * 10e-6, 2, 's'), '2,42 s'],
    ],
    errors: [
      'R2 takılmazsa → LED kendiliğinden, elini yaklaştırınca bile yanar → TRIG ile + arasına 10 kΩ bağla.',
      'Buton TRIG yerine THR’ye bağlanırsa → basınca LED yanmaz, tersine süren darbe kesilir → butonu 2 numaralı pin ile toprak arasına al.',
      'DIS (7) ile THR (6) birleştirilmezse → C1 boşalamaz, ikinci basışta süre çok kısalır → iki pini C1’in artı ucunda birleştir.',
      'C1 ters takılırsa → sızıntı akımı yüzünden 6 V’a ulaşılamaz, LED sönmez → çizgili (−) uç toprağa gelmeli.',
    ],
    questions: [
      'LED’in 5 saniye yanması için C1 = 10 µF kalırken R1 kaç kΩ olmalı?',
      'Süre neden 0,69·R·C değil de 1,1·R·C?',
      'Darbe sürerken butona yeniden basmak neden süreyi uzatmaz?',
      'Bu devre apartman merdiven otomatiği olsa hangi değişiklikler gerekirdi?',
    ],
    answers: [
      `R1 = 5 s / (1,1 · 10 µF) ≈ ${fix(5 / (Math.log(3) * 10e-6) / 1e3, 0, 'kΩ')}. En yakın standart değer 470 kΩ’dur ve yaklaşık ${fix(Math.log(3) * 4.7, 1, 's')} verir.`,
      'Burada C1 sıfırdan başlayıp 2/3’e dolar; bunun süresi ln 3 = 1,1 katsayısını verir. 0,69 (ln 2) katsayısı 1/3 ile 2/3 arasında gidip gelen kararsız devre içindir.',
      'Darbe başlamışken 555’in iç mandalı zaten kurulmuştur; ikinci tetik onu değiştirmez. C1 dolmaya kaldığı yerden devam eder.',
      'R1·C1 büyütülerek süre 1–3 dakikaya çıkarılır ve OUT, transistör üzerinden bir röleyi çeker. Lamba devresi röle kontağıyla 555’ten ayrılmış olur.',
    ],
    extend: [
      'R1 yerine 22 kΩ direnç ile 1 MΩ potansiyometreyi seri bağlayıp süresi elle değişen bir zamanlayıcı yap.',
      'OUT’a LED ile birlikte bir buzzer bağla; yumurta zamanlayıcısı gibi süre boyunca ötsün.',
      'Butonun yerine LDR ve sabit direnç koy: üzerine gölge düşünce LED belirli süre yansın.',
    ],
  },

  '555 ile PWM görev oranı': {
    aim: '555’in doldurma ve boşaltma yollarını iki diyotla ayırıp, frekansı değiştirmeden LED’in yanık kalma oranını (görev oranını) potansiyometreyle ayarlamak.',
    theory: [
      'Görev oranı, sinyalin yüksek kaldığı sürenin periyoda oranıdır. Ortalama güç bu oranla değişir; PWM (darbe genişlik modülasyonu) bu fikre dayanır.',
      'D1 yalnız doldurma akımını, D2 yalnız boşaltma akımını geçirir. POT1’in orta ucu DIS’e bağlı olduğundan potun bir yarısı doldurmayı, öteki yarısı boşaltmayı belirler.',
      'Konum p iken doldurma direnci R1 + p·10 kΩ, boşaltma direnci (1 − p)·10 kΩ’dur. Toplam hep 11 kΩ kaldığı için frekans neredeyse sabittir.',
      'Görev oranı = (1 + 10·p) / 11 olur; %9 ile %100 arasında ayarlanabilir.',
      'Diyotların üzerinde yaklaşık 0,5 V kalır ve kondansatörü süren gerilimi azaltır. Bu yüzden periyot 0,693·R·C’den uzundur: T = 11 kΩ · C1 · ln((6 − 0,5) / (3 − 0,5)).',
    ],
    design: [
      TAS,
      ['R1', '1 kΩ', 'Pot en uçtayken DIS pini beslemeye doğrudan bağlanmasın diye'],
      ['POT1', '10 kΩ', 'Oranın geniş aralıkta ayarlanması için R1’in 10 katı'],
      ['C1', '47 µF', 'Darbeler gözle izlenebilsin diye yaklaşık 2,4 Hz; gerçek karartmada çok daha küçük seçilir'],
      ['R2', '330 Ω', 'Beyaz LED’e (9 − 3,1) / 330 ≈ 18 mA'],
    ],
    procedure: [
      'Simüle Et kipinde POT1’in Konum değeri %50 iken LED1’in eşit sürelerle yanıp söndüğünü gözle.',
      'Canlı Ölçümler’de kanalı LED1 yap; Frekans değerini yaz.',
      'POT1’i %10’a getir. Yanık bölümün kısaldığını, frekansın aynı kaldığını gör; grafikten yanık süreyi ve periyodu okuyup oranı hesapla.',
      'Aynı ölçümü %90’da yinele.',
      'LED1 yanarken tıklayıp akımını oku: oran değişse de yanarkenki akımın değişmediğini doğrula.',
      'C1’i 1 µF yap. Yanıp sönme artık seçilemez; POT1’i gezdirince LED’in parlaklığı değişiyor gibi görünür.',
    ],
    expected: [
      BAS,
      ['Görev oranı (POT1 %10)', pct(2 / 11), '%18,2'],
      ['Görev oranı (POT1 %50)', pct(6 / 11), '%54,0'],
      ['Görev oranı (POT1 %90)', pct(10 / 11), '%90,4'],
      ['Periyot (POT1 %50)', si(11e3 * 47e-6 * Math.log(5.5 / 2.5), 's'), '409 ms'],
      ['LED1 akımı (yanarken)', si((9 - VF.white) / 330, 'A'), '17,4 mA'],
    ],
    errors: [
      'D1 ve D2 aynı yöne takılırsa → C1 ya hiç dolmaz ya hiç boşalmaz, LED tek durumda kalır → diyotların biri DIS’ten C1’e, öteki C1’den DIS’e akım geçirmeli.',
      'Potun orta ucu yerine kenar ucu DIS’e bağlanırsa → pot çevrilince oran değil frekans değişir → orta (sürgü) ucu DIS’e götür.',
      'R1 kısa devre edilirse → pot sona gelince DIS transistörü 9 V’u toprağa bağlar ve 555 ısınır → R1’i yerinden çıkarma.',
      'C1 1 µF iken yanıp sönme aranırsa → LED sürekli yanıyor sanılır → frekans 100 Hz’i aşmıştır; osiloskop ekleyip OUT’a bak.',
    ],
    questions: [
      'Frekans, pot çevrilirken neden hemen hemen sabit kalıyor?',
      'Diyot düşümü hesaba katılmasaydı periyot kaç milisaniye çıkardı, fark yüzde kaçtır?',
      '%25 görev oranı için POT1 hangi konumda olmalı?',
      'LED’i PWM ile karartmak, seri direnci büyüterek karartmaya göre neden tercih edilir?',
    ],
    answers: [
      'Doldurma direncine eklenen miktar boşaltma direncinden eksilir; toplam 11 kΩ kalır. Periyot da bu toplama bağlı olduğundan değişmez.',
      `0,693 · 11 kΩ · 47 µF = ${si(LN2 * 11e3 * 47e-6, 's')} çıkardı. Ölçülen 409 ms bundan yaklaşık ${pct(0.409 / (LN2 * 11e3 * 47e-6) - 1, 0)} uzundur; nedeni diyotların doldurma ve boşaltma gerilimini 0,5 V azaltmasıdır.`,
      `(1 + 10·p) / 11 = 0,25 denkleminden p = ${fix((0.25 * 11 - 1) / 10, 3)}, yani yaklaşık %18 konumu bulunur.`,
      'Transistör ya da OUT pini PWM’de ya tam açık ya tam kapalıdır, bu yüzden az ısınır. Ayrıca yanarkenki akım değişmediği için LED’in rengi kaymaz.',
    ],
    extend: [
      'C1’i 0,1 µF yap, OUT’a 1 kΩ ile bir NPN transistör ve motor bağla (motora ters paralel diyot unutma): elle ayarlı motor hız kontrolü.',
      'Osiloskop ekleyip CH1’i OUT’a, CH2’yi C1’e bağla; doldurma ve boşaltma eğimlerinin pot konumuyla değişimini çiz.',
      'OUT’a 1 kΩ + 470 µF süzgeci ekle ve ortalama gerilimin görev oranıyla orantılı olduğunu multimetreyle göster.',
    ],
  },

  'NAND ile SR mandal (74HC00)': {
    aim: '74HC00’ın iki kapısını birbirine çapraz bağlayıp bir bit saklayan SR mandal kurmak; SET ve RESET butonlarına dokununca durumun nasıl akılda kaldığını görmek.',
    theory: [
      '74HC00’daki VE-DEĞİL kapısının çıkışı yalnız iki girişi de 1 iken 0’dır; girişlerden biri 0 olunca çıkış mutlaka 1 olur.',
      'Birinci kapının çıkışı (Q) ikincinin girişine, ikincinin çıkışı (Q̅) birincinin girişine döner. Çıkışlar birbirini tuttuğu için buton bırakıldıktan sonra da durum korunur; bellek budur.',
      'Girişler etkin-düşüktür: R1 ve R2 onları 5 V’ta bekletir, buton 0’a çeker. BTN1 (SET) Q’yu 1, BTN2 (RESET) Q’yu 0 yapar.',
      'C1 (10 µF) güç verilince bir an R̅ girişini 0’da tutar; mandal her açılışta aynı durumdan, Q = 0’dan başlar. Bu süre R·C·ln(1/0,3) ile bulunur, çünkü 74HC girişi beslemenin %70’inde 1 sayılır.',
    ],
    design: [
      TAS,
      ['R1, R2', '10 kΩ', 'Butona basılınca yalnız 0,5 mA akar; bırakınca giriş kararlı 1’dir'],
      ['C1', '10 µF', '10 kΩ ile yaklaşık 0,12 s açılış sıfırlaması; 5 V beslemenin oturması için yeterli'],
      ['LED dirençleri', '330 Ω', 'Kırmızı LED’e yaklaşık 8 mA; 74HC çıkışı için rahat'],
    ],
    procedure: [
      'Simüle Et kipine geç. Açılışta mavi LED2’nin (Q̅) yandığını, kırmızı LED1’in (Q) sönük olduğunu gör.',
      'BTN1’e (SET) kısa bas ve bırak: LED1 yanar, LED2 söner. Birkaç saniye bekle; durumun değişmediğini yaz.',
      'BTN1’e yeniden bas; ikinci basışın hiçbir şeyi değiştirmediğini doğrula.',
      'BTN2’ye (RESET) bas: durum tersine döner. LED akımlarını sırayla yanarken oku.',
      'BTN1’e çift tıklayıp kilitle, sonra BTN2’ye bas: iki LED birden yanar. Bu yasak durumdur; sonucu not et.',
      'Üst çubuktaki Simülasyonu sıfırla düğmesine bas; mandalın yine Q = 0 ile başladığını doğrula.',
    ],
    expected: [
      BAS,
      ['Açılış sıfırlamasının süresi (R̅ 3,5 V olana dek)', si(10e3 * 10e-6 * Math.log(1 / 0.3), 's'), '121 ms'],
      ['LED2 (Q̅) akımı, açılışta', si((5 - VF.blue) / (330 + RHC), 'A'), '5,58 mA'],
      ['LED1 (Q) akımı, SET’ten sonra', si((5 - VF.red) / (330 + RHC), 'A'), '8,49 mA'],
      ['Q çıkışının gerilimi, SET’ten sonra', fix(5 - (RHC * (5 - VF.red)) / (330 + RHC), 2, 'V'), '4,66 V'],
      ['SET bırakıldıktan sonra LED1', 'yanık kalır', 'yanık kalır'],
    ],
    errors: [
      'Geri besleme tellerinden biri unutulursa → LED yalnız butona basılıyken yanar, bellek yoktur → 1Y’yi 2B’ye, 2Y’yi 1B’ye bağla.',
      'Yukarı çekme direnci takılmazsa → giriş boşta kalır, mandal elini yaklaştırınca bile durum değiştirir → R1 ve R2’yi 5 V’a bağla.',
      'Butonlar toprak yerine 5 V’a bağlanırsa → basmak hiçbir şey yapmaz → bu mandalın girişleri 0 ile etkinleşir; butonun öteki ucu GND olmalı.',
      'C1 kaldırılırsa → devre her açılışta rastgele bir durumdan başlar → C1’i R̅ girişi ile toprak arasına geri tak.',
    ],
    questions: [
      'S̅ = 0 ve R̅ = 0 iken iki çıkış neden aynı olur, bu durum neden istenmez?',
      'Mandal, bilgisayar belleğindeki hangi temel işi yapar?',
      'C1 47 µF yapılırsa açılış sıfırlaması kaç saniye sürer?',
      'Tek butonla aç-kapa yapmak istesen SR mandal yeter mi?',
    ],
    answers: [
      'Girişi 0 olan her kapının çıkışı 1’dir, bu yüzden Q = Q̅ = 1 olur; oysa biri ötekinin tersi olmalıdır. Butonlar aynı anda bırakılırsa hangi durumun kalacağı da belli değildir.',
      'Bir bit saklar. Statik RAM (SRAM) hücresi de çapraz bağlı iki tersleyiciden oluşur; bizim mandalımız aynı fikrin en basit halidir.',
      `10 kΩ · 47 µF · ln(1/0,3) ≈ ${fix(0.47 * Math.log(1 / 0.3), 2, 's')}. Süre kapasiteyle doğru orantılıdır.`,
      'Yetmez; SR mandal iki ayrı komut ister. Her basışta durum değiştiren bir D ya da JK flip-flop (74HC74) gerekir.',
    ],
    extend: [
      'Q’ya LED yerine 1 kΩ ile NPN transistör ve röle bağla: iki butonlu (başlat / durdur) motor kumandası.',
      'SET butonunun yerine PIR sensörünün çıkışını bir tersleyiciyle bağlayıp hırsız alarmının “alarmda kal” belleğini yap.',
      'Boş kalan iki kapıyla ikinci bir mandal kurup iki bitlik bellek oluştur.',
    ],
  },

  'Yarım toplayıcı (74HC86 + 74HC08)': {
    aim: 'İki tek bitlik sayıyı toplayan yarım toplayıcıyı XOR ve AND kapılarıyla kurmak; hesap makinesinin toplama işleminin en küçük parçasını LED’lerde görmek.',
    theory: [
      'İkili sayılarda 0+0 = 00, 0+1 = 01, 1+0 = 01, 1+1 = 10’dur. Sağdaki basamağa TOPLAM, soldakine ELDE denir.',
      'TOPLAM yalnız girişler farklıyken 1’dir; bu 74HC86 içindeki XOR (özel VEYA) kapısının işidir.',
      'ELDE yalnız iki giriş de 1 iken 1’dir; bunu 74HC08 içindeki AND kapısı verir.',
      'Aynı iki buton iki entegrenin girişlerine birden gider. 74HC girişleri neredeyse hiç akım çekmediği için buna engel yoktur.',
    ],
    design: [
      TAS,
      ['Besleme', '5 V (USB-C)', '74HC ailesinin anma gerilimi; iki entegre aynı hattı paylaşır'],
      ['R1, R2', '10 kΩ', 'Buton bırakılınca girişi 0’a çeker'],
      ['R3, R4', '330 Ω', 'Yeşil ve kırmızı LED’e yaklaşık 8 mA'],
    ],
    procedure: [
      'Simüle Et kipinde iki buton da boştayken iki LED’in sönük olduğunu gör (0 + 0 = 00).',
      'Yalnız BTN1’e bas: yeşil LED1 (TOPLAM) yanar. Akımını yaz. Aynı denemeyi yalnız BTN2 ile yinele.',
      'BTN1’e çift tıklayıp kilitle, BTN2’ye bas: yeşil söner, kırmızı LED2 (ELDE) yanar. Kırmızı LED’in akımını yaz.',
      'Dört durum için A, B, ELDE, TOPLAM sütunlu doğruluk tablosunu doldur.',
      'Ölç aracıyla U1’in 1Y ve U2’nin 1Y pinlerini iki buton basılıyken ölç; hangisinin 0 V, hangisinin yaklaşık 4,7 V olduğunu not et.',
    ],
    expected: [
      BAS,
      ['TOPLAM LED1 akımı (1 + 0)', si((5 - VF.green) / (330 + RHC), 'A'), '7,70 mA'],
      ['ELDE LED2 akımı (1 + 1)', si((5 - VF.red) / (330 + RHC), 'A'), '8,50 mA'],
      ['ELDE çıkışının gerilimi (1 + 1)', fix(5 - (RHC * (5 - VF.red)) / (330 + RHC), 2, 'V'), '4,66 V'],
      ['1 + 1 iken TOPLAM LED’i', 'sönük (0)', 'sönük'],
    ],
    errors: [
      'XOR yerine 74HC32 (OR) takılırsa → 1 + 1 durumunda iki LED birden yanar, sonuç 11 görünür → TOPLAM için 74HC86 kullan.',
      'Bir butonun teli yalnız bir entegreye giderse → TOPLAM doğru, ELDE hep 0 olur (ya da tersi) → 1A ve 1B pinlerini iki entegrede de paralel bağla.',
      'Entegrelerden birinin GND’si unutulursa → LED’i sönük yanar ya da hiç yanmaz → iki entegrenin 7 numaralı pinini de toprağa bağla.',
      'Kullanılmayan girişler boşta bırakılırsa → devre çalışır görünür ama gerçek entegre ısınabilir → boş girişleri GND’ye bağla.',
    ],
    questions: [
      'Bu devreye neden “yarım” toplayıcı denir?',
      'Tam toplayıcı kurmak için hangi kapılar eklenmelidir?',
      'XOR kapısı iki bitin eşit olup olmadığını anlamaya nasıl yarar?',
      '1 + 1 durumunda LED’lerin okunuşu “10”dur. Bu ondalık sayılarda kaç eder?',
    ],
    answers: [
      'Sağdaki basamaktan gelen eldeyi ekleyecek üçüncü bir girişi yoktur. Bu yüzden yalnız en sağdaki basamağı toplayabilir.',
      'İki yarım toplayıcı ve bir OR kapısı yeter: ilkinin TOPLAM’ı, gelen elde ile ikinci yarım toplayıcıda toplanır; iki ELDE çıkışı OR’lanır.',
      'Girişler aynıysa çıkış 0, farklıysa 1’dir. Bu yüzden bit karşılaştırmada ve eşlik (parity) denetiminde kullanılır.',
      'İkilik 10 sayısı 1·2 + 0·1 = 2 eder. Kırmızı LED 2’liği, yeşil LED 1’liği gösterir.',
    ],
    extend: [
      'İkinci XOR ve AND kapılarını bir 74HC32 ile birleştirip üç girişli tam toplayıcı kur.',
      'Butonların yerine Uno’nun iki pinini bağlayıp dört durumu programla sırayla dene ve seri porta yazdır.',
      'XOR’un bir girişini anahtara bağla: anahtar açıkken veri aynen, kapalıyken tersi çıkar (denetimli tersleyici).',
    ],
  },

  'NOT kapısı evirici (74HC04)': {
    aim: '74HC04’ün bir kapısıyla butonun verdiği mantık değerini tersine çevirmek; butona basılınca sönen bir LED yapmak.',
    theory: [
      'NOT (DEĞİL) kapısının tek girişi vardır; çıkış girişin tersidir: 0 verirsen 1, 1 verirsen 0 alırsın.',
      'BTN1 bırakılmışken R1 girişi 0’da tutar, çıkış 1 olur ve LED1 yanar. Butona basınca giriş 5 V’a çıkar, çıkış 0’a iner ve LED söner.',
      '74HC04 çıkışı LED’e akımı kendi beslemesinden verir; butondan yalnız R1’in akımı geçer. Küçük bir giriş akımıyla daha büyük bir akım yönetilir.',
      'Çıkışın yaklaşık 40 Ω iç direnci LED akımını R2 ile birlikte belirler: I = (5 − 2,05) / (330 + 40).',
    ],
    design: [
      TAS,
      ['R1', '10 kΩ', 'Basılıyken 5 V / 10 kΩ = 0,5 mA; bırakınca giriş kesin 0'],
      ['R2', '330 Ω', 'Sarı LED’e yaklaşık 8 mA'],
      ['Boş girişler (2A–6A)', 'GND', 'Boşta kalan CMOS girişi gürültü toplar, entegreyi boşuna çalıştırır'],
    ],
    procedure: [
      'Simüle Et kipinde butona dokunmadan LED1’in yandığını gör; tıklayıp akımını yaz.',
      'Ölç aracıyla U1’in 1Y pinini GND’ye göre ölç ve çıkış gerilimini kaydet.',
      'BTN1’e basılı tut: LED söner. R1’e tıklayıp basılıyken geçen akımı yaz.',
      'Canlı Ölçümler’de kanalı LED1 yap, butona birkaç kez bas; gerilimin basışların tersine değiştiğini izle.',
      '1Y’yi LED’den ayırıp 2A’ya, 2Y’yi R2’ye bağla (2A’nın toprak bağlantısını kaldırarak). İki tersleme birbirini götürür: LED artık butona basınca yanar.',
    ],
    expected: [
      BAS,
      ['LED1 akımı (buton bırakılmış)', si((5 - VF.yellow) / (330 + RHC), 'A'), '8,10 mA'],
      ['1Y çıkış gerilimi (buton bırakılmış)', fix(5 - (RHC * (5 - VF.yellow)) / (330 + RHC), 2, 'V'), '4,68 V'],
      ['R1 akımı (buton basılı)', si(5 / 10e3, 'A'), '500 µA'],
      ['Buton basılıyken LED1', 'sönük', 'sönük'],
    ],
    errors: [
      'R1 unutulursa → buton bırakıldığında LED’in durumu belirsizdir, titreyebilir → 1A ile GND arasına 10 kΩ bağla.',
      'LED’in direnci kapının girişine konursa → LED sınırsız akım çeker, kapı ve LED zorlanır → R2 çıkış ile LED arasında olmalı.',
      'Giriş ve çıkış pinleri karıştırılırsa (1A = 1, 1Y = 2) → LED butondan etkilenmez → pin numaralarını entegrenin çentiğinden başlayarak say.',
      'İki kapının çıkışı birbirine bağlanırsa → biri 1 öteki 0 iken kısa devre oluşur, entegre ısınır → çıkışları asla doğrudan birleştirme.',
    ],
    questions: [
      'NOT kapısı olmadan “basınca sönen” LED’i yalnız buton ve dirençle nasıl yapardın? Sakıncası nedir?',
      'Üç NOT kapısı arka arkaya bağlanırsa sonuç ne olur?',
      '1Y neden tam 5 V değil de 4,7 V dolayında ölçülür?',
      'Bir NOT kapısının çıkışını dirençle kendi girişine bağlayıp girişe kondansatör koyarsan ne elde edersin?',
    ],
    answers: [
      'Butonu LED’e paralel bağlardım; basınca LED’in uçları kısa devre olur ve söner. Ama basılıyken direnç üzerinden boşuna akım akmaya devam eder.',
      'Tek sayıda tersleme tek bir tersleme gibidir: çıkış yine girişin tersi olur, yalnız sinyal üç kapı gecikmesi kadar geç gelir.',
      `LED’in 8 mA’lik akımı çıkışın 40 Ω’luk iç direncinden geçer ve orada ${fix(40 * 0.00797, 2, 'V')} kaybolur.`,
      'Kare dalga üreten bir osilatör elde edilir (en iyisi Schmitt girişli 74HC14 ile olur): çıkış sürekli kondansatörü ters yönde doldurmaya çalışır.',
    ],
    extend: [
      'Boş kapılardan biriyle ikinci bir LED sür: biri yanarken öteki sönen iki LED’li gösterge.',
      '74HC04’ü sahneden silip yerine 2N2222, 10 kΩ ve 1 kΩ ile kurduğun transistörlü tersleyiciyi koy, çıkış gerilimlerini karşılaştır.',
      'Butonun yerine LDR koy; tersleyici sayesinde karanlıkta yakılan basit bir lamba elde et.',
    ],
  },
};

const entegre3 = {
  'D flip-flop ile frekans bölücü (74HC74)': {
    aim: '555’in ürettiği saat sinyalini 74HC74 D flip-flop ile ikiye bölmek; saat kenarının ve geri beslenen Q̅ çıkışının nasıl sayma işi yaptığını ölçmek.',
    theory: [
      'D flip-flop, saat (CLK) girişi 0’dan 1’e çıktığı anda D girişindeki değeri Q çıkışına kopyalar; öteki zamanlarda Q hiç değişmez. Buna yükselen kenar tetiklemesi denir.',
      'Bu devrede D girişi Q̅’ya bağlıdır. Her yükselen kenarda Q kendi tersini alır, yani her saat darbesinde bir kez durum değiştirir.',
      'Q’nun bir tam turu iki saat darbesi sürer; frekansı saatin tam yarısıdır.',
      '555’in görev oranı %50,5 olsa da Q’nunki tam %50’dir, çünkü iki kenar da saatin aynı tür kenarından doğar.',
    ],
    design: [
      TAS,
      ['555 saati', '1 kΩ, 47 kΩ, 10 µF', 'Gözle izlenebilsin diye yaklaşık 1,5 Hz'],
      ['1PRE, 1CLR', '5 V', 'Etkin-düşük zorlama girişleri; yüksek tutulunca flip-flop yalnız saate uyar'],
      ['LED dirençleri', '330 Ω', 'Sarı saat LED’i ve kırmızı Q LED’i için yaklaşık 8–9 mA'],
    ],
    procedure: [
      'Simüle Et kipinde LED1 (saat) ile LED2’yi (Q) birlikte izle; LED1’in iki yanışına karşılık LED2’nin bir kez yandığını say.',
      'Canlı Ölçümler’de kanalı LED1 yap ve Frekans değerini yaz.',
      'Kanalı LED2’ye al, frekansı yaz ve iki değerin oranını hesapla.',
      'Simülasyon hızını 0,1× yap: LED2’nin tam LED1’in yandığı anda durum değiştirdiğini, söndüğü anda değiştirmediğini gör.',
      'Osiloskop ekle; CH1’i 74HC74’ün 1CLK, CH2’yi 1Q pinine bağla, Zaman / bölme değerini 100 ms yap ve iki dalganın çizimini deftere aktar.',
      'R2’yi 22 kΩ yap; iki frekansın birlikte arttığını ama oranın 2 kaldığını ölç.',
    ],
    expected: [
      BAS,
      ['Saat frekansı (LED1)', fix(1 / (LN2 * 95e3 * 10e-6), 2, 'Hz'), '1,51 Hz'],
      ['Q çıkışının frekansı (LED2)', fix(1 / (LN2 * 95e3 * 10e-6) / 2, 3, 'Hz'), '0,753 Hz'],
      ['Q çıkışının görev oranı', pct(0.5), '%50,0'],
      ['LED2 akımı (yanarken)', si((5 - VF.red) / (330 + RHC), 'A'), '8,49 mA'],
    ],
    errors: [
      'D girişi Q̅ yerine Q’ya bağlanırsa → LED2 hiç değişmez, hangi durumdaysa öyle kalır → 1Q̅ (6) pinini 1D (2) pinine götür.',
      '1CLR (1) boşta ya da GND’de kalırsa → LED2 hep söner → 1 ve 4 numaralı pinleri 5 V’a bağla.',
      'Saat girişine buton doğrudan bağlanırsa → bir basışta birkaç kez sayar → mekanik kontak seker; araya 555 ya da RC süzgeçli Schmitt kapı koy.',
      '555’in C1’i küçük seçilirse → LED’ler sürekli yanıyor görünür → devre çalışıyordur ama göz izleyemez; osiloskopla bak.',
    ],
    questions: [
      'Dört D flip-flop arka arkaya bağlanırsa son çıkışın frekansı ne olur?',
      'Q’nun görev oranı neden saatinkinden bağımsız olarak %50’dir?',
      'Kol saatlerinde 32.768 Hz’lik kristalden 1 Hz elde etmek için kaç bölücü gerekir?',
      'D flip-flop ile SR mandalın temel farkı nedir?',
    ],
    answers: [
      `Her kat ikiye böler: 2⁴ = 16’ya bölünür. 1,52 Hz’lik saatle son çıkış yaklaşık ${si(1.519 / 16, 'Hz')} olur.`,
      'Q yalnız yükselen kenarlarda değişir. Ardışık iki yükselen kenar arasındaki süre hep bir saat periyodudur; yanık ve sönük süreler bu yüzden eşittir.',
      `log₂ 32.768 = ${fix(Math.log2(32768), 0)} bölücü gerekir. Kristal frekansının ikinin tam kuvveti seçilmesinin nedeni budur.`,
      'SR mandal girişine her an uyar; D flip-flop yalnız saat kenarında karar verir. Bu, büyük devrelerde her şeyin aynı anda ve düzenli değişmesini sağlar.',
    ],
    extend: [
      'Entegrenin ikinci flip-flop’unu Q’ya bağlayıp dörde böl; üç LED ile ikili geri sayımı gözle.',
      'Saat yerine IR engel sensörünün çıkışını bağla: her iki geçişte bir yakılıp söndürülen temassız lamba.',
      'Q ve Q̅ çıkışlarına birer LED bağla, demiryolu geçidi gibi sırayla yanıp sönsünler.',
    ],
  },

  'Elektronik zar (555 + CD4017)': {
    aim: '555 saatiyle CD4017 onlu sayıcıyı altıda sıfırlayıp altı LED’i sırayla yakmak; buton bırakılınca duran LED’i zarın sonucu olarak okumak.',
    theory: [
      'CD4017 her saat darbesinde bir sonraki çıkışını yüksek yapar; aynı anda yalnız bir çıkış yüksektir. On çıkışı vardır (Q0–Q9).',
      'Q6, RST girişine bağlıdır. Yedinci konuma gelindiği anda sayıcı sıfırlanır, böylece yalnız Q0–Q5, yani altı LED kullanılır.',
      'INH (durdurma) girişi yüksekken sayıcı saate bakmaz. R3 onu 9 V’ta tutar; BTN1’e basınca 0’a iner ve LED’ler dönmeye başlar.',
      'LED’ler sırayla yandığı için hepsine tek bir ortak direnç (R4) yeter.',
      'CD4017 çıkışının bu gerilimdeki iç direnci yaklaşık 250 Ω’dur: I = (9 − V_LED) / (470 + 250).',
    ],
    design: [
      TAS,
      ['555 saati', '1 kΩ, 10 kΩ, 4,7 µF', 'Yaklaşık 14,6 Hz: dönüş gözle görülür ama durduğu yeri kestirmek zordur'],
      ['R3', '10 kΩ', 'INH’yi beklemede 9 V’ta tutan yukarı çekme direnci'],
      ['R4', '470 Ω (ortak)', 'Aynı anda tek LED yandığı için paylaşılabilir'],
    ],
    procedure: [
      'Simüle Et kipinde butona basmadan yalnız bir LED’in yandığını gör.',
      'BTN1’e basılı tut; LED’lerin sırayla döndüğünü izle. Simülasyon hızını 0,1× yaparak sırayı (kırmızı, sarı, yeşil, mavi, beyaz, turuncu) yaz.',
      'Hızı 1×’e al, butona basılıyken Canlı Ölçümler’de kanalı LED1 yap ve Frekans değerini oku; saat frekansının altıda biri olmalıdır.',
      'Butonu bırak; yanık kalan LED’i zarın sonucu olarak yaz. LED1’i 1, LED6’yı 6 say.',
      'Zarı 30 kez at, her sonucun kaç kez geldiğini çetele ile tut; beklenen 5’er kezle karşılaştır.',
      'Kırmızı ve mavi LED yanık kaldıklarında akımlarını oku, farkı açıkla.',
    ],
    expected: [
      BAS,
      ['Saat frekansı (555 OUT)', si(1 / (LN2 * 21e3 * 4.7e-6), 'Hz'), '14,5 Hz'],
      ['Bir LED’in dönerken yanık kaldığı süre', si(LN2 * 21e3 * 4.7e-6, 's'), '69,3 ms'],
      ['LED1’in tekrar yanma süresi (bir tam tur)', si(6 * LN2 * 21e3 * 4.7e-6, 's'), '414 ms'],
      ['Kırmızı LED1 akımı', si((9 - VF.red) / (470 + 250), 'A'), '9,88 mA'],
      ['Mavi LED4 akımı', si((9 - VF.blue) / (470 + 250), 'A'), '8,37 mA'],
    ],
    errors: [
      'Q6 ile RST arasındaki tel unutulursa → dönüşte dört adımlık karanlık bölüm olur, zar bazen “boş” gelir → 5 numaralı pini (Q6) 15 numaralı pine bağla.',
      'RST boşta bırakılırsa → sayıcı rastgele sıfırlanır → RST her zaman ya Q6’ya ya GND’ye bağlı olmalı.',
      'INH için yukarı çekme direnci unutulursa → zar kendi kendine dönüp durur → R3’ü INH ile + arasına tak.',
      'Çıkışlar CD4017’nin pin sırasıyla dizilirse → LED’ler karışık sırayla yanar → Q0 = 3, Q1 = 2, Q2 = 4, Q3 = 7, Q4 = 10, Q5 = 1 numaralı pindir.',
    ],
    questions: [
      'Zarın adil olması için dönüş neden çok hızlı olmalıdır? 14,5 Hz yeterli mi?',
      'Yalnız dört seçenekli bir çekiliş için hangi tel nereye taşınır?',
      'Mavi LED’in akımı neden kırmızınınkinden küçük?',
      'Altı LED’e tek direnç neden yetiyor? Hepsi birden yansaydı ne olurdu?',
    ],
    answers: [
      'İnsanın basma süresi yüzde birkaç saniye oynar; dönüş bundan çok hızlıysa sonuç kestirilemez. 14,5 Hz’te bir LED 69 ms yandığı için dikkatli biri hile yapabilir; C1 = 0,1 µF seçilirse saat yaklaşık 690 Hz’e çıkar.',
      'RST, Q6 yerine Q4’e (10 numaralı pin) bağlanır. O zaman yalnız Q0–Q3 sırayla yanar.',
      `Mavi LED’in ileri gerilimi yaklaşık 3 V, kırmızınınki 1,9 V’tur. Dirençlere kalan gerilim ${fix(9 - 3, 1, 'V')} ve ${fix(9 - 1.9, 1, 'V')} olduğundan mavi daha az akım alır.`,
      'Her an yalnız bir LED yanar, direncin akımı değişmez. Hepsi birden yansaydı bir dirençten geçen akım LED’lere eşitsiz bölünür, en düşük gerilimli (kırmızı) LED ışığın çoğunu alırdı.',
    ],
    extend: [
      'C1’i 0,1 µF yap; zarı gerçekten kestirilemez hâle getir ve 30 atışlık sayımı yinele.',
      'BTN1’e paralel (INH ile GND arasına) 100 µF kondansatör bağla: buton bırakıldıktan sonra zar yaklaşık bir saniye daha döner.',
      'LED’leri zar noktaları biçiminde yerleştirip diyotlarla hangi sayıda hangi noktaların yanacağını kodla.',
    ],
  },

  '4 kademeli voltaj göstergesi (LM339)': {
    aim: 'LM339’daki dört karşılaştırıcı ve eşit dirençlerden oluşan bir merdivenle, gerilim yükseldikçe LED’leri sırayla yakan dört kademeli bir gösterge yapmak.',
    theory: [
      'Beş eşit direnç (R1–R5) 9 V’u beş eşit basamağa böler: ara noktalar 1,8 V, 3,6 V, 5,4 V ve 7,2 V’tur. Bunlar dört karşılaştırıcının eşikleridir.',
      'POT1’in orta ucundaki gerilim dört karşılaştırıcıya birden gider. Gerilim hangi eşikleri geçtiyse onların LED’leri yanar.',
      'LM339’un çıkışı açık kollektördür: ancak toprağa çekebilir, yukarı süremez. Bu yüzden LED’ler + ile çıkış arasına bağlanır ve çıkış düşükken yanar.',
      'Potansiyometre sinyali IN− girişlerine, eşikler IN+ girişlerine bağlıdır; sinyal eşiği geçince çıkış 0’a iner ve LED yanar.',
    ],
    design: [
      TAS,
      ['R1–R5', '5 × 10 kΩ', 'Eşit basamaklar için eşit değer; merdiven yalnız 0,18 mA çeker'],
      ['R6–R9', '1 kΩ', '(9 − 2,2 − 0,2) V / 1 kΩ ≈ 6,6 mA; çıkışın toprağa çekme sınırının çok altında'],
      ['LED renkleri', 'yeşil, yeşil, sarı, kırmızı', 'Düşükten yükseğe uyarı düzeni'],
    ],
    procedure: [
      'Simüle Et kipinde Ölç aracıyla merdivenin dört ara noktasını GND’ye göre ölç; dört eşiği tabloya yaz.',
      'POT1’i %0’a getir: LED’lerin hepsi söner. Konumu yavaşça artır ve her LED’in yandığı konumu yaz.',
      'Her LED’in yandığı anda POT1’in orta ucunun gerilimini ölç ve eşikle karşılaştır.',
      'POT1’i %90’a getir, dört LED de yanarken yeşil LED1 ile kırmızı LED4’ün akımlarını oku.',
      'V1’i 12 V yap. Eşikler ve LED’lerin yandığı pot konumları değişti mi? İkisini de yaz.',
      'V1’i 9 V’a döndür, R5’i 20 kΩ yap ve en alttaki eşiğin 3 V’a çıktığını ölç.',
    ],
    expected: [
      BAS,
      ['Birinci eşik (en alt nokta)', fix(9 / 5, 2, 'V'), '1,80 V'],
      ['İkinci eşik', fix((9 * 2) / 5, 2, 'V'), '3,59 V'],
      ['Üçüncü eşik', fix((9 * 3) / 5, 2, 'V'), '5,39 V'],
      ['Dördüncü eşik', fix((9 * 4) / 5, 2, 'V'), '7,19 V'],
      ['Yeşil LED1 akımı (POT1 %90)', si((9 - VF.green - 0.2) / 1000, 'A'), '6,64 mA'],
    ],
    errors: [
      'LED çıkış ile toprak arasına bağlanırsa → hiç yanmaz → LM339 yukarı akım veremez; LED’i + ile çıkış arasına, katodu çıkışa gelecek biçimde koy.',
      'IN+ ile IN− ters bağlanırsa → LED’ler gerilim azaldıkça yanar → pot sinyalini IN−, merdiveni IN+ girişlerine götür.',
      'Merdiven dirençlerinden biri yanlış değerde takılırsa → LED’ler eşit aralıklarla yanmaz → beşinin de kahverengi-siyah-turuncu (10 kΩ) olduğunu denetle.',
      'LM339 yerine LM324 takılırsa → LED’ler tam sönmeyebilir → LM324’ün pin dizilişi ve çıkış yapısı farklıdır, karşılaştırıcı değil yükselteçtir.',
    ],
    questions: [
      'Bir LED’in yandığı pot konumu neden pil geriliminden bağımsızdır?',
      '12 V’luk akünün doluluğunu gösterecek bir sürüm için merdivende neyi değiştirirdin?',
      'Bu dört karşılaştırıcı yapısı analog-sayısal çevirici olarak kaç farklı düzey ayırt eder?',
      'Merdiven dirençleri 10 kΩ yerine 10 Ω olsaydı ne olurdu?',
    ],
    answers: [
      'Hem eşikler hem potansiyometrenin verdiği gerilim aynı beslemeden bölünür; pil düşünce ikisi de aynı oranda düşer ve karşılaştırma sonucu değişmez.',
      'Merdiven sabit bir referanstan (örneğin 5,1 V zener) beslenmeli, akü gerilimi ise bölücüyle küçültülüp IN− girişlerine verilmeli. Besleme ile ölçülen aynı kaldığı sürece gösterge değişim görmez.',
      'Beş düzey: 0, 1, 2, 3 ya da 4 LED yanık. Hızlı (flash) analog-sayısal çeviriciler bunun yüzlerce karşılaştırıcılı biçimidir.',
      `Merdivenden 9 V / 50 Ω = ${si(9 / 50, 'A')} akar ve ${si(81 / 50, 'W')} ısı çıkar; pil hızla biter, dirençler ısınır.`,
    ],
    extend: [
      'POT1’in yerine LDR + 10 kΩ bölücü koy: dört kademeli ışık göstergesi elde edilir.',
      'Dördüncü karşılaştırıcının çıkışına LED ile birlikte buzzer ekle, en üst düzeyde sesli uyarı versin.',
      'İkinci bir LM339 ile basamak sayısını sekize çıkar; merdivene dört direnç daha ekle.',
    ],
  },

  'Optokuplör ile yalıtım (PC817)': {
    aim: 'İki ayrı beslemeli devreyi PC817 optokuplörle birbirine yalnız ışıkla bağlamak; giriş akımının çıkış akımını hangi oranda yönettiğini ölçmek.',
    theory: [
      'PC817’nin içinde bir kızılötesi LED ve ona bakan bir ışık transistörü vardır. Aralarında elektrik bağlantısı yoktur; bilgi ışıkla geçer. Buna yalıtım denir.',
      'Giriş tarafı 9 V pil, BTN1, R1, LED1 ve optonun iç LED’idir: I_F = (9 − 1,9 − 1,2) / 1 kΩ.',
      'Çıkış tarafı USB’den gelen 5 V, R2, LED2 ve ışık transistörüdür: I_C = (5 − 2,2 − 0,2) / 470 Ω.',
      'Akım aktarma oranı (CTR), I_C / I_F’dir. Bu modelde yaklaşık %100’dür; gereken çıkış akımı bunun altındaysa transistör doyar ve üzerinde az gerilim kalır.',
      'Giriş akımı küçülürse çıkış akımını artık R2 değil CTR sınırlar.',
    ],
    design: [
      TAS,
      ['R1', '1 kΩ', 'İç LED’e yaklaşık 6 mA; 5–10 mA tipik çalışma aralığıdır'],
      ['R2', '470 Ω', 'Yeşil LED2’ye yaklaşık 5,5 mA; giriş akımından küçük olduğu için transistör doyar'],
      ['İki ayrı GND', 'bağlı değil', 'Toprakları birleştirmek yalıtımı yok eder'],
    ],
    procedure: [
      'Simüle Et kipinde iki LED’in de sönük olduğunu gör, BTN1’e bas: LED1 ve LED2 birlikte yanar.',
      'BTN1’e çift tıklayıp kilitle. LED1’e tıklayıp giriş akımını, LED2’ye tıklayıp çıkış akımını yaz.',
      'Ölç aracıyla PC817’nin kollektörü ile emiteri arasındaki gerilimi ölç; doyumda 0,2 V dolayında olmalıdır.',
      'Kabloları izleyerek iki tarafın GND’lerinin hiçbir yerde birleşmediğini denetle.',
      'R1’i 4,7 kΩ yap. Giriş ve çıkış akımını yeniden oku; oranlarını (CTR) hesapla. Kollektör–emiter gerilimi yükseldi mi?',
      'R1’i 1 kΩ’a döndür, ölçümlerini tabloya geçir.',
    ],
    expected: [
      BAS,
      ['Giriş akımı (LED1, R1 = 1 kΩ)', si((9 - VF.red - 1.2) / 1000, 'A'), '6,01 mA'],
      ['Çıkış akımı (LED2, R1 = 1 kΩ)', si((5 - VF.green - 0.2) / 470, 'A'), '5,57 mA'],
      ['Çıkış akımı (LED2, R1 = 4,7 kΩ)', si((9 - VF.red - 1.2) / 4700, 'A'), '1,31 mA'],
      ['Buton bırakılmışken LED2', 'sönük', 'sönük'],
    ],
    errors: [
      'İki GND birbirine bağlanırsa → devre yine çalışır ama yalıtım kalmaz → arızada yüksek gerilim denetim tarafına geçebilir; toprakları ayrı tut.',
      'İç LED ters bağlanırsa → LED1 de LED2 de yanmaz → 1 numaralı pin anot, 2 numaralı pin katottur.',
      'Kollektör ile emiter ters bağlanırsa → LED2 çok sönük yanar ya da hiç yanmaz → 4 numaralı pin (kollektör) artı tarafa gelmeli.',
      'R1 unutulursa → iç LED’den aşırı akım geçer ve optokuplör yanar → girişe her zaman seri direnç koy.',
    ],
    questions: [
      'Optokuplör şebekeye bağlı devrelerde neden vazgeçilmezdir?',
      'R1 = 1 kΩ iken ölçülen I_C / I_F oranı neden CTR değildir?',
      'Girişe 5 V’luk Uno pini bağlansa (LED1 olmadan) 8 mA için R1 kaç ohm olmalı?',
      'Çıkışta 30 mA gereken bir röleyi bu optokuplör doğrudan sürebilir mi?',
    ],
    answers: [
      'Şebeke tarafındaki bir arıza ışık yolunu geçemez. Dokunduğun düşük gerilimli taraf, yüksek gerilimden elektriksel olarak ayrı kalır.',
      'Transistör doymuştur; çıkış akımını R2 sınırlar. Gerçek CTR ancak transistör doymamışken, örneğin R1 = 4,7 kΩ iken görülür: 1,31 mA / 1,31 mA ≈ %100.',
      `R1 = (5 − 1,2) V / 8 mA = ${fix(3.8 / 0.008, 0, 'Ω')}; standart 470 Ω kullanılır.`,
      'Hayır. CTR %100 iken 30 mA çıkış için 30 mA giriş gerekir, bu da hem optonun hem Uno pininin rahat sınırını aşar. Optonun ardına bir transistör eklenmelidir.',
    ],
    extend: [
      'BTN1 ve 9 V pilin yerine Uno’nun D8 pinini koy (R1 = 470 Ω); programla yalıtılmış LED’i yakıp söndür.',
      'LED2’nin yerine 1 kΩ ile NPN transistör ve röle bağlayıp yalıtılmış bir röle sürücüsü yap.',
      'İkinci bir PC817’yi ters yönde kullanarak iki devre arasında karşılıklı haberleşen bir çift yol kur.',
    ],
  },

  'L293D ile motor yön kontrolü': {
    aim: 'L293D’nin H köprüsüyle bir DC motoru iki anahtarla ileri, geri ve dur konumlarında çalıştırmak; sürücünün motordan çaldığı gerilimi hesaplayıp ölçmek.',
    theory: [
      'H köprüsü motorun iki ucunu ayrı ayrı artıya ya da eksiye bağlayabilen dört anahtardır. Uçların kutbu değişince motor ters döner.',
      '1A yüksekse 1Y, motor beslemesine (VCC2), düşükse toprağa bağlanır; 2A ile 2Y için de aynıdır. İki giriş aynıysa motorun uçları eşit gerilimdedir ve motor durur.',
      'EN1,2 pini bu iki kanalı açar; 5 V’a bağlı değilse girişler ne olursa olsun motor dönmez.',
      'L293D’nin çıkış transistörlerinde gerilim kaybolur: üst tarafta yaklaşık 1,2 V, alt tarafta 0,2 V ve her birinde yaklaşık 1,5 Ω.',
      'Motor akımı I = (9 − 1,4) / (20 + 3 + 1); son 1 Ω pilin iç direncidir.',
    ],
    design: [
      TAS,
      ['VCC1', '5 V (USB-C)', 'Mantık bölümünün beslemesi'],
      ['VCC2', '9 V pil', 'Motorun beslemesi; mantıktan ayrı tutulur, topraklar ortaktır'],
      ['R1, R2', '10 kΩ', 'Anahtar açıkken girişi 0’da tutar'],
      ['Motor', '20 Ω', 'L293D’nin kanal başına sınırı 600 mA; burada yaklaşık 0,32 A akar'],
    ],
    procedure: [
      'Simüle Et kipinde iki anahtar da açıkken motorun durduğunu gör.',
      'S1’e tıklayıp kapat: motor döner. M1’e tıklayıp gerilimini ve akımını yaz.',
      'S1’i aç, S2’yi kapat: motor ters yöne döner. Canlı Ölçümler’de kanalı M1 yaparak gerilimin işaretinin değiştiğini gör.',
      'İki anahtarı birden kapat: motor durur. Nedenini 1Y ve 2Y gerilimlerini Ölç aracıyla ölçerek açıkla.',
      'S1 kapalıyken V1’e tıkla; pilin uç geriliminin 9 V’un altına indiğini kaydet.',
      'Pil gerilimi ile motor gerilimi arasındaki farktan L293D’de kaybolan gerilimi bul, akımla çarparak ısıyı hesapla.',
    ],
    expected: [
      BAS,
      ['Motor akımı (S1 kapalı)', si((9 - 1.4) / 24, 'A'), '317 mA'],
      ['Motor gerilimi (ileri)', fix((20 * (9 - 1.4)) / 24, 2, 'V'), '6,33 V'],
      ['Motor gerilimi (geri, S2 kapalı)', fix((-20 * (9 - 1.4)) / 24, 2, 'V'), '−6,33 V'],
      ['Pilin uç gerilimi (motor dönerken)', fix(9 - (9 - 1.4) / 24, 2, 'V'), '8,68 V'],
      ['İki anahtar da kapalıyken motor', 'durur', 'durur'],
    ],
    errors: [
      'EN1,2 (1) bağlanmazsa → anahtarlar hiçbir şey yapmaz → 1 numaralı pini 5 V’a bağla.',
      '5 V ile 9 V’un toprakları ayrı bırakılırsa → girişler tanınmaz, motor dönmez ya da titrer → bütün GND’leri ortak noktada birleştir.',
      'VCC1 ile VCC2 karıştırılırsa → mantık bölümüne 9 V gider, motor 5 V’la zayıf döner → 16 numara 5 V, 8 numara motor beslemesidir.',
      'Motor çıkışlar yerine girişlere bağlanırsa → dönmez, girişler aşırı yüklenir → motor 3 (1Y) ve 6 (2Y) arasına gelmeli.',
    ],
    questions: [
      '9 V pil olmasına karşın motora neden yalnız 6,3 V ulaşıyor?',
      'L293D bu çalışmada yaklaşık kaç watt ısınır?',
      'Motorun hızını da ayarlamak istesen hangi pini nasıl kullanırdın?',
      'Motor dönerken anahtarı kapatmak neden gerilim sıçraması yapar, L293D bunu nasıl karşılar?',
    ],
    answers: [
      'Üst ve alt transistörlerde toplam 1,4 V sabit kayıp, 3 Ω’luk iç dirençte yaklaşık 0,95 V ve pilin iç direncinde 0,32 V kaybolur. Geriye 6,33 V kalır.',
      `(8,68 − 6,33) V × 0,317 A ≈ ${si((9 - 7.6 / 24 - (20 * 7.6) / 24) * (7.6 / 24), 'W')}. Entegre belirgin biçimde ısınır; bu yüzden orta bacakları geniş bakır alana lehimlenir.`,
      'EN1,2’ye 5 V yerine PWM sinyali veririm; sürücü o hızda açılıp kapanır ve motorun ortalama gerilimi görev oranıyla değişir.',
      'Motor sargısı bir bobindir, akımı aniden kesilince ters gerilim üretir. L293D’nin içindeki koruma diyotları (adındaki D) bu akıma dönüş yolu verir.',
    ],
    extend: [
      'Anahtarların yerine Uno’nun iki pinini, EN1,2’ye PWM’li D9’u bağla; potansiyometreyle yön ve hız ayarla.',
      'Boş kalan 3. ve 4. kanala ikinci bir motor bağlayıp iki tekerlekli araç sürücüsü yap.',
      'L293D’yi MOSFET köprülü DRV8833 modülüyle değiştir; aynı motorda kaybolan gerilimi karşılaştır.',
    ],
  },
};

const entegre4 = {
  'CD4060 ile dört hızlı flaşör': {
    aim: 'İçinde hem osilatörü hem 14 katlı ikili sayacı olan CD4060 ile, tek entegreden birbirinin iki katı yavaş dört ayrı yanıp sönme hızı elde etmek.',
    theory: [
      'CD4060’ın 9, 10 ve 11 numaralı pinlerindeki R1, R2 ve C1 iç osilatörü çalıştırır: f ≈ 1 / (2,2 · R1 · C1).',
      'R2 (1 MΩ), R1’den büyük seçilen koruma direncidir; frekansı besleme geriliminden bağımsızlaştırır, süreye pek karışmaz.',
      'Osilatörün darbeleri art arda gelen flip-floplardan geçer. Q4 çıkışı 2⁴ = 16’ya, Q5 32’ye, Q6 64’e, Q7 128’e böler.',
      'MR (sıfırlama) pini toprağa bağlı olduğu sürece sayaç çalışır; yüksek yapılırsa bütün çıkışlar 0 olur.',
      'CMOS 4000 ailesinin çıkışı güçlü değildir; 9 V’ta iç direnci yaklaşık 440 Ω’dur ve LED akımını dış dirençle birlikte belirler.',
    ],
    design: [
      TAS,
      ['R1, C1', '220 kΩ, 0,22 µF', 'Osilatör yaklaşık 9,4 Hz; Q4’te rahat izlenen 1,7 saniyelik periyot çıkar'],
      ['R2', '1 MΩ', 'R1’in 4–5 katı: doğru frekans için önerilen oran'],
      ['LED dirençleri', '1 kΩ', 'Çıkışın iç direnciyle birlikte yaklaşık 5 mA; entegreyi zorlamaz'],
    ],
    procedure: [
      'Simüle Et kipinde dört LED’i 30 saniye izle; soldan sağa her LED’in bir öncekinin iki katı yavaş yanıp söndüğünü doğrula.',
      'Kırmızı LED1’in 10 yanışını kronometreyle ölç, 10’a bölüp Q4 periyodunu bul.',
      'Q4 periyodunu 16’ya bölerek osilatör frekansını hesapla ve formülle karşılaştır.',
      'Simülasyon hızını 3× yap; mavi LED4’ün bir tam turunu ölç (ekrandaki süreyi 3 ile çarpmayı unutma).',
      'LED’ler yanarken tıklayıp kırmızı ve mavi LED akımlarını yaz.',
      'C1’i 0,1 µF yap; bütün LED’lerin aynı oranda hızlandığını, aralarındaki 2 kat ilişkisinin bozulmadığını gör.',
    ],
    expected: [
      BAS,
      ['LED1 (Q4) periyodu', fix(16 * 2.2 * 220e3 * 0.22e-6, 2, 's'), '1,74 s'],
      ['LED2 (Q5) periyodu', fix(32 * 2.2 * 220e3 * 0.22e-6, 2, 's'), '3,49 s'],
      ['LED4 (Q7) periyodu', fix(128 * 2.2 * 220e3 * 0.22e-6, 1, 's'), '14,0 s'],
      ['Kırmızı LED1 akımı', si((9 - VF.red) / (1000 + 4000 / 9), 'A'), '4,96 mA'],
      ['Mavi LED4 akımı', si((9 - VF.blue) / (1000 + 4000 / 9), 'A'), '4,21 mA'],
    ],
    errors: [
      'MR (12) boşta kalırsa → LED’ler hiç yanmaz ya da rastgele söner → 12 numaralı pini toprağa bağla.',
      'C1 yerine elektrolitik takılırsa → osilatör düzgün çalışmaz, çünkü bu pinlerde kondansatörün kutbu her yarım turda değişir → kutupsuz (seramik ya da film) kondansatör kullan.',
      'Q1–Q3 ya da Q11 çıkışı aranırsa → bulunamaz → bu dört kat dışarı çıkarılmamıştır; en hızlı kullanılabilir çıkış Q4’tür.',
      'LED dirençsiz bağlanırsa → çok parlamaz ama entegre ısınır → her çıkışa ayrı seri direnç koy.',
    ],
    questions: [
      'Aynı R1 ve C1 ile son çıkışın (Q14) periyodu yaklaşık kaç dakikadır?',
      'Q4’ün tam 1 saniyelik periyotla çalışması için R1 ne olmalı (C1 = 0,22 µF)?',
      'Uzun süreleri büyük kondansatörle değil bölücüyle elde etmek neden daha iyidir?',
      'Dört LED’in aynı anda yandığı ve söndüğü an ne anlama gelir?',
    ],
    answers: [
      `Q14 her 2¹⁴ = 16.384 osilatör darbesinde bir tur atar: 16.384 / 9,4 Hz ≈ ${fix((16384 * 2.2 * 220e3 * 0.22e-6) / 60, 0, 'dakika')}. Küçük bir kondansatörle yarım saate yakın süre elde edilir.`,
      `R1 = 1 / (2,2 · 16 · 0,22 µF) ≈ ${si(1 / (2.2 * 16 * 0.22e-6), 'Ω')}; standart 130 kΩ ya da 120 kΩ + 10 kΩ seçilir.`,
      'Büyük elektrolitikler sızıntılı ve ±%20 toleranslıdır, süre kayar. Bölücüde osilatör hızlı ve küçük, kararlı bir kondansatörle çalışır; bölme oranı ise kesindir.',
      'Sayaç bu dört bitte 0000’a dönmüştür; en yavaş LED’in bir turu tamamlanmıştır. Buradan ikili saymanın başına dönülür.',
    ],
    extend: [
      'MR’ye buton ve 10 kΩ aşağı çekme direnci ekle; basınca bütün LED’ler sıfırdan başlasın.',
      'Q10’u bir transistör ve röleye bağlayıp yaklaşık bir dakikada bir değişen zamanlayıcı kur.',
      'R1’in yerine 100 kΩ direnç ile 500 kΩ potansiyometreyi seri koy; dört hızı birlikte ayarla.',
    ],
  },

  'İkili sayıcı (74HC161 + ULN2803)': {
    aim: '555 saatini 74HC161 ile 0’dan 15’e saydırmak, sonucu ULN2803 sürücü üzerinden 9 V’luk LED’lerde ikili olarak okumak; mantık ile güç bölümünün nasıl ayrıldığını görmek.',
    theory: [
      '74HC161 her saat kenarında sayısını bir artıran 4 bitlik sayaçtır; 15’ten (1111) sonra 0’a (0000) döner.',
      'QA bitinin ağırlığı 1, QB’nin 2, QC’nin 4, QD’nin 8’dir. Yanık LED’lerin ağırlıkları toplanınca sayı okunur.',
      'Sayaç 7805’ten gelen 5 V ile çalışır; LED’ler ise doğrudan 9 V’tan beslenir. ULN2803 aradaki sürücüdür: girişi 5 V’la açılır, çıkışı LED’i toprağa çeker.',
      'ULN2803’ün Darlington transistöründe yaklaşık 0,7 V kalır: I = (9 − V_LED − 0,7) / 1 kΩ.',
      'QA her darbede, QB iki, QC dört, QD sekiz darbede bir değişir; her bitin periyodu bir öncekinin iki katıdır.',
    ],
    design: [
      TAS,
      ['555', '10 kΩ, 68 kΩ, 4,7 µF', 'Yaklaşık 2,1 Hz: sayıyı okumaya yetecek kadar yavaş'],
      ['7805 + C1, C2', '0,33 µF / 0,1 µF', 'Mantık bölümüne 5 V; kondansatörler regülatörün kararlılığı için'],
      ['LED dirençleri', '1 kΩ', '9 V’tan yaklaşık 5–6 mA'],
      ['ENP, ENT, CLR̅, LOAD̅', '5 V', 'Sayma açık, sıfırlama ve yükleme kapalı'],
    ],
    procedure: [
      'Simüle Et kipinde LED’leri izle; 0000’dan başlayıp en az 16 adımın her birini ikili ve ondalık olarak yaz.',
      'Canlı Ölçümler’de kanalı LED1 yapıp Frekans değerini oku; saat frekansının yarısı olmalıdır.',
      'Ölç aracıyla U1’in (7805) çıkışını, ardından bir LED yanarken U4’ün o çıkışını GND’ye göre ölç.',
      'LED1 ve LED4 yanarken akımlarını yaz.',
      'V1’e tıklayıp pil akımının sayıya göre değiştiğini gözle; en büyük değeri hangi sayıda okudun?',
      '555’in C3 kondansatörünü 1 µF yap; sayının ne kadar hızlandığını hesapla ve ölç.',
    ],
    expected: [
      BAS,
      ['Saat frekansı (555 OUT)', fix(1 / (LN2 * 146e3 * 4.7e-6), 2, 'Hz'), '2,10 Hz'],
      ['LED1 (QA) periyodu', fix(2 * LN2 * 146e3 * 4.7e-6, 3, 's'), '0,952 s'],
      ['7805 çıkış gerilimi', fix(5, 2, 'V'), '5,00 V'],
      ['Kırmızı LED1 akımı', si((9 - VF.red - 0.7) / 1000, 'A'), '6,44 mA'],
      ['Mavi LED4 akımı', si((9 - VF.blue - 0.7) / 1000, 'A'), '5,36 mA'],
    ],
    errors: [
      'LED’ler ULN2803 çıkışı ile toprak arasına bağlanırsa → hiç yanmaz → ULN yalnız toprağa çeker; LED’in anodu direnç üzerinden 9 V’a, katodu ULN çıkışına gider.',
      'ENT (10) ya da ENP (7) boşta kalırsa → sayaç durur → ikisi de 5 V’a bağlı olmalı.',
      'CLR̅ (1) toprağa giderse → LED’ler hep sönük kalır → bu giriş 0 iken siler; 5 V’a bağla.',
      'Sayacı doğrudan 9 V’la besleme → 74HC161 bozulur → mantık bölümünün hepsi 7805 çıkışından beslenmeli.',
    ],
    questions: [
      'LED4 ve LED1 yanık, öteki ikisi sönükken sayı kaçtır?',
      'Sayacın 0’dan 15’e çıkıp yeniden 0’a dönmesi kaç saniye sürer?',
      'Sayacın 9’dan sonra 0’a dönmesi (onlu sayma) için ne eklenir?',
      '74HC161 LED’leri doğrudan sürebilecekken neden ULN2803 kullanıldı?',
    ],
    answers: [
      'QD = 8 ve QA = 1 olduğundan 1001 = 9’dur.',
      `16 darbe × ${fix(LN2 * 146e3 * 4.7e-6, 3, 's')} ≈ ${fix(16 * LN2 * 146e3 * 4.7e-6, 1, 's')}.`,
      'QB ve QD aynı anda 1 olduğunda (1010 = 10) CLR̅ girişini 0 yapacak bir VE-DEĞİL kapısı eklenir; 10 sayısı göründüğü an sayaç sıfırlanır.',
      'Burada LED’ler 9 V’tan besleniyor; 5 V’luk çıkış bu gerilimi anahtarlayamaz. ULN2803 ayrıca kanal başına yüzlerce miliamper sürebildiğinden aynı devre röle ya da LED şerit de çalıştırır.',
    ],
    extend: [
      'RCO çıkışını ikinci bir 74HC161’in ENT girişine bağlayıp 0–255 arası sayan 8 bitlik sayaç yap.',
      '555’in yerine buton ve Schmitt tetikleyicili kapı koy; her basışta bir artan sayaç elde et.',
      'ULN2803’ün boş çıkışlarından birine röle bağla; sayı 8’e gelince (QD) röle çeksin.',
    ],
  },

  'CD4026 ile 0–9 sayaç (7 segment)': {
    aim: 'Tek entegreyle hem sayan hem 7 segmentli göstergeyi süren CD4026’yı butonla çalıştırmak; hangi rakamın hangi segmentleri yaktığını ve bunun toplam akımı nasıl değiştirdiğini ölçmek.',
    theory: [
      'CD4026’nın içinde onlu sayaç ve 7 segment kod çözücü bir aradadır: CLK girişindeki her yükselen kenarda sayı bir artar ve a–g çıkışları doğru rakamı çizer.',
      '9’dan sonra 0’a döner. CO (elde) çıkışı 0–4 arasında yüksek, 5–9 arasında düşüktür; tam bir onluk bittiğinde yükselen kenar verir ve bir sonraki basamağı ilerletir.',
      'Her segment bir LED’dir. CD4026 çıkışının iç direnci (6 V’ta yaklaşık 670 Ω) akımı kendisi sınırlar: I_seg = (6 − 1,9) / 667 ≈ 6 mA.',
      'Toplam akım yanık segment sayısıyla orantılıdır: 1 rakamı iki, 8 rakamı yedi segment yakar.',
    ],
    design: [
      TAS,
      ['Besleme', '6 V (4 × AA)', 'CD4026 3–15 V arasında çalışır; 6 V’ta segmentler kendiliğinden uygun akımda yanar'],
      ['R1, R2', '10 kΩ', 'Butonlar bırakıkken CLK ve RESET 0’da kalsın diye aşağı çekme'],
      ['DEI', '6 V', 'Gösterge sürekli açık; 0 yapılırsa sayma sürer ama rakam söner'],
      ['Gösterge', 'ortak katot', 'CD4026 segmentlere artı verir; ortak uç toprağa gider'],
    ],
    procedure: [
      'Simüle Et kipinde göstergenin 0 yazdığını gör. V1’e tıklayıp toplam akımı yaz.',
      'BTN1’e (SAY) bir kez bas: 1 yazar. Toplam akımı yeniden oku; yalnız iki segment yandığı için belirgin biçimde azalmıştır.',
      '9’a kadar say; her rakam için yanık segment sayısını ve toplam akımı tabloya yaz.',
      'Toplam akımı segment sayısına bölerek bir segmentin akımını bul.',
      'Ölç aracıyla CO çıkışını GND’ye göre 3 ve 7 rakamlarında ölç.',
      'Onuncu basışta göstergenin 0’a döndüğünü, BTN2 (SIFIRLA) ile her an 0’a dönülebildiğini doğrula.',
    ],
    expected: [
      BAS,
      ['Toplam akım, 0 rakamı (6 segment)', si((6 * (6 - VF.red)) / (4000 / 6), 'A'), '37,3 mA'],
      ['Toplam akım, 1 rakamı (2 segment)', si((2 * (6 - VF.red)) / (4000 / 6), 'A'), '12,4 mA'],
      ['Toplam akım, 8 rakamı (7 segment)', si((7 * (6 - VF.red)) / (4000 / 6), 'A'), '43,3 mA'],
      ['CO çıkışı, 3 rakamında', fix(6, 2, 'V'), '5,98 V'],
      ['Onuncu basıştan sonra göstergedeki rakam', '0', '0'],
    ],
    errors: [
      'Ortak anotlu gösterge takılırsa → hiçbir segment yanmaz → CD4026 için ortak katotlu gösterge gerekir.',
      'INH (2) boşta ya da yüksek kalırsa → buton işe yaramaz → sayma izni için INH’yi toprağa bağla.',
      'Gerçek devrede butona bir kez basınca sayı 2–3 birden artarsa → kontak sekmesidir → butona paralel 0,1–1 µF kondansatör ekle ya da 555 ile tek atımlık darbe üret.',
      'Besleme 9–12 V yapılıp dirençsiz bırakılırsa → segmentler fazla parlar, entegre ısınır → 6 V’un üzerinde her segmente 330 Ω–1 kΩ seri direnç koy.',
    ],
    questions: [
      '4 rakamında kaç segment yanar, toplam akım yaklaşık kaç mA olur?',
      'Segment dirençleri neden bu devrede yok? Bu her zaman uygun mudur?',
      '00–99 arası saymak için ikinci CD4026’nın CLK girişi nereye bağlanır?',
      '4 × AA pilin (yaklaşık 2000 mAh) bu göstergeyi sürekli 8 yazarken kaç saat besleyeceğini hesapla.',
    ],
    answers: [
      `4 rakamı b, c, f, g olmak üzere 4 segment yakar: 4 × ${fix((4.1 / 667) * 1000, 2, 'mA')} ≈ ${si((4 * 4.1) / 667, 'A')}.`,
      'CD4026’nın kendi çıkış direnci 6 V’ta akımı güvenli düzeyde tutar. Daha yüksek beslemede bu direnç küçülür ve gerilim artar; o zaman dış direnç şarttır.',
      'İlk entegrenin CO çıkışına bağlanır. CO her on sayımda bir yükselen kenar verir, böylece onlar basamağı bir artar.',
      `2000 mAh / 43,3 mA ≈ ${fix(2000 / 43.3, 0, 'saat')}. Gerçekte pil gerilimi düştükçe akım azalır, süre biraz uzar.`,
    ],
    extend: [
      'İkinci CD4026 ve gösterge ekleyip 00–99 sayan iki basamaklı sayaç kur.',
      'BTN1’in yerine 555’in 1 Hz’lik çıkışını bağla: saniye sayacı elde edilir.',
      'BTN1’in yerine IR engel sensörü koyarak önünden geçen nesneleri say.',
    ],
  },

  'Düşük akü uyarıcı (LM311)': {
    aim: '12 V’luk kurşun akünün gerilimi yaklaşık 11,2 V’un altına inince uyarı LED’ini yakan bir karşılaştırıcı kurmak; sabit referansın neden gerekli olduğunu görmek.',
    theory: [
      'DZ1 zener diyodu, akü gerilimi değişse de üzerinde yaklaşık 5,1 V tutar. Bu, devrenin karşılaştırma ölçüsü yani referansıdır ve IN− girişine gider.',
      'R1 ve R2 akü gerilimini küçültür: IN+ = V_akü · 10 / (12 + 10). Akü 12,6 V iken bu 5,73 V eder ve referanstan büyüktür.',
      'Akü zayıflayınca IN+ düşer. Referansa eşit olduğu gerilim eşiktir: V_eşik = 5,1 · (12 + 10) / 10 ≈ 11,2 V.',
      'LM311’in çıkışı açık kollektördür. IN+, IN−’den küçük olduğunda çıkış toprağa çekilir ve LED1 yanar; büyük olduğunda çıkış boşta kalır, LED söner.',
    ],
    design: [
      TAS,
      ['DZ1, R3', '5,1 V zener, 2,2 kΩ', '(12,6 − 5,1) / 2,2 kΩ ≈ 3,4 mA; zener sağlam biçimde kırılma bölgesinde çalışır'],
      ['R1, R2', '12 kΩ, 10 kΩ', 'Eşik 11,2 V olsun diye oran 5,1 / 11,2 ≈ 0,455 seçildi'],
      ['R4', '1 kΩ', 'LED’e yaklaşık 9–10 mA; uyarı uzaktan görülür'],
    ],
    procedure: [
      'Simüle Et kipinde akü (ayarlı kaynak) 12,6 V iken LED1’in sönük olduğunu gör. VM1’in gösterdiği gerilimi yaz.',
      'Ölç aracıyla LM311’in IN+ ve IN− pinlerini GND’ye göre ölç; iki değeri karşılaştır.',
      'Akü kaynağına tıkla, Gerilim değerini 0,1 V’luk adımlarla düşür. LED’in yandığı ilk gerilimi eşik olarak yaz.',
      'Gerilimi 11,0 V yap, LED1’e tıklayıp akımını kaydet.',
      'Gerilimi eşiğin çevresinde 0,1 V aşağı yukarı oynat; LED’in hemen yanıp söndüğünü gör. Bunun gerçek araçta neden rahatsız edici olacağını not et.',
      'R1’i 15 kΩ yap ve eşiği yeniden bul; formülle karşılaştır.',
    ],
    expected: [
      BAS,
      ['IN+ gerilimi (akü 12,6 V)', fix((12.6 * 10) / 22, 2, 'V'), '5,73 V'],
      ['Referans gerilimi IN−', fix(5.1, 2, 'V'), '5,09 V'],
      ['LED’in yandığı akü gerilimi', fix((5.1 * 22) / 10, 1, 'V'), '11,2 V'],
      ['LED1 akımı (akü 11,0 V)', si((11 - VF.red) / (1000 + 15), 'A'), '9,00 mA'],
      ['Eşik (R1 = 15 kΩ)', fix((5.1 * 25) / 10, 1, 'V'), '12,7 V'],
    ],
    errors: [
      'Zener ters takılırsa → üzerinde 0,7 V dolayında gerilim kalır, LED hiç yanmaz → çizgili uç (katot) IN− tarafına, öteki uç toprağa gelmeli.',
      'IN+ ile IN− ters bağlanırsa → LED akü doluyken yanar, boşalınca söner → bölücü IN+ (2), zener IN− (3) pinine gitmeli.',
      'LM311’in çıkış emiteri (EMIT, 1) toprağa bağlanmazsa → LED hiç yanmaz → 1 ve 4 numaralı pinleri GND’ye bağla.',
      'R3 unutulup zener doğrudan aküye bağlanırsa → aşırı akımla yanar → zenerin önünde her zaman seri direnç olmalı.',
    ],
    questions: [
      'IN− girişine zener yerine ikinci bir direnç bölücü konsaydı devre ne yapardı?',
      'Kurşun akünün 11,2 V altına inmesine neden izin verilmemelidir?',
      'R1’in %5 toleransı eşiği yaklaşık kaç volt kaydırır?',
      'LED’in eşikte titremesini önlemek için hangi direnç nereye eklenir?',
    ],
    answers: [
      'İki giriş de akü gerilimiyle aynı oranda değişirdi ve karşılaştırma sonucu hiç değişmezdi. Ölçüm için akü ile birlikte değişmeyen bir referans gerekir.',
      '12 V’luk kurşun akü yüksüzken 11,2 V’a indiyse neredeyse tamamen boşalmıştır. Bu durumda bırakılırsa plakalarda kalıcı sülfatlaşma olur ve kapasitesi düşer.',
      `R1 = 12,6 kΩ olursa eşik 5,1 · 22,6 / 10 = ${fix((5.1 * 22.6) / 10, 2, 'V')} olur; kayma yaklaşık ${fix(5.1 * 0.06, 1, 'V')}’tur. Bu yüzden bölücüde %1’lik metal film direnç yeğlenir.`,
      'Çıkış ile IN+ arasına birkaç yüz kilo-ohm’luk pozitif geri besleme direnci eklenir. Yanma ve sönme gerilimleri birbirinden ayrılır (histerezis).',
    ],
    extend: [
      'LED’e paralel (kendi direnciyle) bir buzzer ekle; akü düşünce sesli uyarı da versin.',
      'Çıkışı PNP transistör ve röleye bağlayıp gerilim düşünce yükü aküden ayıran koruma devresi yap.',
      'Aynı eşiği LM339 ile kur ve üç eşik daha ekleyerek dört kademeli akü göstergesine çevir.',
    ],
  },

  'Hoparlör yükselteci (TDA2030A)': {
    aim: '50 mV’luk zayıf bir ses sinyalini TDA2030A güç yükselteciyle 33 kat büyütüp 8 Ω hoparlörü sürmek; kazancı, çıkış gücünü ve kırpılmayı osiloskopla ölçmek.',
    theory: [
      'TDA2030A, çıkışı amper düzeyinde akım verebilen bir işlemsel yükselteçtir. Kazancı iki direnç belirler: A = 1 + R1 / R2 = 1 + 22.000 / 680 ≈ 33.',
      '±12 V simetrik besleme sayesinde çıkış 0 V’un hem üstüne hem altına salınır; hoparlöre doğru gerilim binmediği için araya büyük kondansatör gerekmez.',
      'Sinüste hoparlöre giden ortalama güç P = V_tepe² / (2 · R_hoparlör)’dür.',
      'Çıkış besleme gerilimine tam ulaşamaz; yaklaşık 1,6 V aşağıda, yani ±10,4 V’ta düzleşir. Buna kırpılma denir ve ses cızırtılı çıkar.',
    ],
    design: [
      TAS,
      ['R1 (geri besleme), R2', '22 kΩ, 680 Ω', 'Telefon ya da mikrofon ön yükselteci düzeyindeki sinyali hoparlöre yetecek düzeye çıkaran 33 kat kazanç'],
      ['Besleme', '±12 V', '8 Ω’a kırpılmadan birkaç watt verebilmek için'],
      ['Jeneratör', '200 Hz, 50 mV tepe', 'Kulakla kolay duyulan, kırpılmaya uzak bir deneme sesi'],
    ],
    procedure: [
      'Simüle Et kipinde OSC1’e tıkla: CH1 giriş, CH2 çıkıştır. CH1’i 0,1 V, CH2’yi 1 V / bölme yap ve iki sinüsün aynı anda yükseldiğini (evirmeyen yükselteç) gör.',
      'Osiloskop ekranındaki Vpp değerlerini yaz, CH2 / CH1 oranından kazancı hesapla.',
      'Çıkışın tepe değerinden hoparlör gücünü hesapla.',
      'Jeneratörün Genlik değerini 0,1 V, sonra 0,3 V yap; çıkışın aynı oranda büyüdüğünü doğrula.',
      'Genliği 0,35 V yap. Sinüsün tepelerinin düzleştiğini gör ve tepe değerini yaz.',
      'Genliği 50 mV’a döndür, R2’yi 1 kΩ yap; yeni kazancı hesapla ve ölç.',
    ],
    expected: [
      BAS,
      ['Gerilim kazancı (CH2 / CH1)', fix(1 + 22000 / 680, 1), '33,1'],
      ['Çıkışın tepe gerilimi (50 mV girişte)', fix(0.05 * (1 + 22000 / 680), 2, 'V'), '1,66 V'],
      ['Hoparlöre giden ortalama güç', si((0.05 * (1 + 22000 / 680)) ** 2 / 16, 'W'), '171 mW'],
      ['Kırpılan çıkışın tepesi (0,35 V girişte)', fix(12 - 1.6, 1, 'V'), '10,4 V'],
      ['Gerilim kazancı (R2 = 1 kΩ)', fix(1 + 22, 1), '22,9'],
    ],
    errors: [
      'İki kaynağın orta noktası toprağa bağlanmazsa → hoparlörde sürekli doğru gerilim olur, bobini ısınır → +12 V kaynağının eksisi ile −12 V kaynağının artısı GND’de birleşmeli.',
      'R1 ile R2 yer değiştirirse → kazanç yaklaşık 1 olur, ses çok kısık çıkar → 22 kΩ çıkıştan IN−’ye, 680 Ω IN−’den toprağa gitmeli.',
      'Soğutucu takılmazsa (gerçek devrede) → entegre birkaç dakikada ısınıp kendini kapatır → TDA2030A’yı soğutucuya, −V’a bağlı metal sırtını yalıtarak vidala.',
      'Besleme kondansatörleri unutulursa (gerçek devrede) → uğultu ya da duyulmayan yüksek frekanslı salınım olur → her beslemeye 100 nF ve 100 µF ekle.',
    ],
    questions: [
      'Kırpılmadan en çok kaç voltluk (tepe) giriş verilebilir?',
      'Kırpılmanın hemen altında 8 Ω hoparlöre kaç watt gider?',
      '4 Ω’luk hoparlör takılırsa aynı girişte güç nasıl değişir?',
      'Tek bir 12 V kaynakla çalıştırmak istesen devrede neler değişmeliydi?',
    ],
    answers: [
      `10,4 V / 33,4 ≈ ${si(10.4 / (1 + 22000 / 680), 'V')}. Bu yüzden 0,3 V’ta sinüs temiz, 0,35 V’ta tepesi düzdür.`,
      `P = 10,4² / (2 · 8) ≈ ${fix(10.4 ** 2 / 16, 1, 'W')}. Bu güçte entegre de birkaç watt ısı üretir, soğutucu gerekir.`,
      'Çıkış gerilimi aynı kaldığı için akım ve güç iki katına çıkar. Kaynağın ve entegrenin akım sınırı da buna yetmelidir.',
      'Giriş iki dirençle 6 V’a kaldırılır, hoparlöre büyük (1000–2200 µF) bir kondansatör seri bağlanır ve R2’nin altına da kondansatör konur; yoksa hoparlöre 6 V doğru gerilim biner.',
    ],
    extend: [
      'Jeneratör ile giriş arasına 10 kΩ potansiyometre koyup ses ayarı yap.',
      'Jeneratörün dalgasını kare yap; aynı tepe değerinde gücün iki katına çıktığını osiloskoptan hesapla.',
      'Jeneratörle IN+ arasına 0,1 µF, IN+ ile GND arasına 22 kΩ koy; frekansı 1 kHz’ten 50 Hz’e indirip baslardaki zayıflamayı ölç.',
    ],
  },
};

// ------------------------------------------------------------------ Modüller
/** Arduino map(): tam sayıya kesilir */
const harita = (x, a, b, c, d) => Math.trunc(((x - a) * (d - c)) / (b - a) + c);
/** Yüzde konumdaki potansiyometrenin analogRead değeri */
const adc = (yuzde) => Math.min(1023, Math.floor((1024 * yuzde) / 100));
/** Barometrik yükseklik (m), deniz seviyesi 1013,25 hPa */
const rakim = (hPa) => 44330 * (1 - (hPa / 1013.25) ** 0.1903);

const modul1 = {
  'Servo + potansiyometre': {
    aim: 'Potansiyometreyi çevirdikçe servo motorun kolunu aynı oranda döndürmek; analog okumanın açıya, açının da darbe süresine nasıl çevrildiğini izlemek.',
    theory: [
      'Potansiyometrenin orta ucu 0–5 V arasında bir gerilim verir. Uno’nun A0 girişi bunu 0–1023 arasında bir sayıya çevirir: sayı ≈ V / 5 · 1024.',
      'map(deger, 0, 1023, 0, 180) bu sayıyı 0–180 derecelik açıya oranlar. %30 konum yaklaşık 307, o da 54° demektir.',
      'Servo açıyı gerilimden değil darbe süresinden anlar. Servo kütüphanesi D9’dan her 20 ms’de bir darbe yollar; 0° için 0,544 ms, 180° için 2,4 ms.',
      'SG90 türü küçük servo 60 dereceyi yaklaşık 0,1 saniyede döner. Dönerken yüzlerce miliampere varan akım çekebilir, dururken çok az çeker.',
    ],
    design: [
      TAS,
      ['POT1', '10 kΩ', '5 V’tan yalnız 0,5 mA çeker ve A0’a yeterince düşük kaynak direnci sunar'],
      ['Servo sinyali', 'D9', 'Programdaki servo.attach(9) ile aynı pin'],
      ['Döngü beklemesi', '30 ms', 'Servo her 20 ms’de bir komut alır; daha sık yazmanın yararı yoktur'],
    ],
    procedure: [
      'Simüle Et kipinde POT1’in Konum değeri %30 iken seri porttaki açıyı ve servonun kolunu gözle.',
      'Ölç aracıyla POT1’in orta ucunu GND’ye göre ölç; gerilimi yaz ve 5 V’a oranını bul.',
      'Konumu %0, %50, %75 ve %100 yap; her birinde açıyı ve gerilimi tabloya yaz, açı–konum grafiğini çiz.',
      'Simülasyon hızını 0,25× yap, potu %0’dan %100’e bir anda getir. Kolun hedefe ulaşma süresini izle.',
      'SV1’e tıkla; kol hareket ederken ve dururken Akım değerini oku.',
      'Kodu düzenle ile map satırını 180, 0 yaparak yönü tersine çevir; sonra geri al.',
    ],
    expected: [
      BAS,
      ['A0 gerilimi (POT1 %30)', fix(5 * 0.3, 2, 'V'), '1,50 V'],
      ['Servo açısı (POT1 %30)', `${harita(adc(30), 0, 1023, 0, 180)}°`, '54°'],
      ['Servo açısı (POT1 %75)', `${harita(adc(75), 0, 1023, 0, 180)}°`, '134°'],
      ['D9 görev oranı (54°)', pct((544 + (54 / 180) * (2400 - 544)) / 20000), '%5,5'],
      ['0°’den 180°’ye dönme süresi', fix((180 / 60) * 0.1, 2, 's'), '0,30 s'],
    ],
    errors: [
      'Servonun kahverengi (GND) teli Uno’nun GND’sine bağlanmazsa → servo titrer ya da hiç dönmez → ayrı kaynak kullansan bile GND’ler ortak olmalı.',
      'POT1’in orta ucu yerine kenar ucu A0’a bağlanırsa → açı hep 0 ya da 180 kalır → A0’a mutlaka orta (sürgü) ucu bağla.',
      'Gerçek devrede servo zorlanınca Uno yeniden başlarsa → USB’nin akımı yetmiyordur → servoyu ayrı 5 V kaynaktan besle.',
      'Servo.h varken D10’da analogWrite denenirse → PWM çalışmaz → kütüphane Timer1’i kullanır; PWM için D3, D5, D6 ya da D11’i seç.',
    ],
    questions: [
      'Potansiyometre %50’deyken darbe süresi yaklaşık kaç milisaniyedir?',
      'Potun en küçük adımı (1 sayı) servoda kaç derecelik değişime karşılık gelir?',
      'Servonun yalnız 45°–135° arasında gezmesi için map satırı nasıl yazılır?',
      'Servo elle zorlandığında neden daha çok akım çeker?',
    ],
    answers: [
      `Açı yaklaşık 90°’dir: 0,544 + 0,5 · (2,4 − 0,544) = ${fix(0.544 + 0.5 * 1.856, 2, 'ms')}.`,
      `180° / 1023 ≈ ${fix(180 / 1023, 2)}°. Yazılan açı tam sayı olduğundan servo ancak 1°’lik adımlarla hareket eder.`,
      'map(deger, 0, 1023, 45, 135) yazılır. Potun tüm yolu bu dar aralığa yayılır, ayar da daha hassas olur.',
      'İçindeki denetim devresi kolu istenen açıya getirmek için motoru sürekli çalıştırır. Motor dönemeyince ters gerilimi oluşmaz ve akımı yalnız sargı direnci sınırlar.',
    ],
    extend: [
      'POT1 yerine LDR ve 10 kΩ koyup ışığa yönelen bir güneş takipçisi yap.',
      'İkinci bir servo ve potansiyometre ekleyerek iki eksenli bir kol kur.',
      'Son 10 okumanın ortalamasını alan kod ekle; küçük titremelerin kaybolduğunu seri çizicide göster.',
    ],
  },

  'LCD hava durumu (DHT11)': {
    aim: 'DHT11’in ölçtüğü sıcaklık ve nemi iki satırlı I2C LCD ekranda göstermek; bir sensörü ve bir ekranı aynı karta bağlayıp birlikte çalıştırmak.',
    theory: [
      'DHT11 ölçümünü tek bir veri telinden (D2) sayısal olarak yollar; Uno yalnız ne zaman sorduğunu bildirir. Tipik doğruluğu ±2 °C ve ±%5 nemdir.',
      'LCD’nin arkasındaki I2C adaptörü sayesinde 16 karakterlik iki satır yalnız iki telle sürülür: SDA (A4) ve SCL (A5).',
      'I2C’de her aygıtın bir adresi vardır. Program 0x27 adresine yazar; ekranın adresi farklıysa hiçbir şey görünmez ama program hata vermez.',
      'DHT11 saniyede en çok bir kez okunabilir; programdaki delay(1000) bunu sağlar.',
    ],
    design: [
      TAS,
      ['DHT11 veri pini', 'D2', 'DHT dht(2, DHT11) satırıyla aynı'],
      ['LCD adresi', '0x27', 'PCF8574 adaptörlü ekranların en yaygın adresi; bazılarında 0x3F’tir'],
      ['Yenileme', '1 s', 'Sensörün en kısa ölçüm aralığı'],
    ],
    procedure: [
      'Simüle Et kipinde ekranda önce “Hava durumu”, bir saniye sonra sıcaklık ve nem yazdığını gör.',
      'DHT1’e tıkla; Sıcaklık değerini 31 °C yap ve ekranın en geç bir saniye içinde değiştiğini doğrula.',
      'Nem değerini %70 yap, ekrandaki ikinci satırı yaz.',
      'LCD1’e ve DHT1’e tıklayıp akımlarını oku; topla ve Uno’nun 5 V pininden çekilen akım olarak yaz.',
      'LCD1’in I2C adresi ayarını 0x3F yapıp üst çubuktaki Simülasyonu sıfırla düğmesine bas: ekran boş kalır. Koddaki adresi de 0x3F yaparak düzelt.',
      'Koddaki (int)t yerine t yaz; ekranda kaç ondalık basamak göründüğünü not et.',
    ],
    expected: [
      BAS,
      ['Ekrandaki sıcaklık (DHT1 23 °C)', fix(23, 0, '°C'), '23 °C'],
      ['Ekrandaki nem (DHT1 %48)', pct(0.48, 0), '%48'],
      ['Ekrandaki sıcaklık (DHT1 31 °C)', fix(31, 0, '°C'), '31 °C'],
      ['Ekran ve sensörün toplam akımı', si(25e-3 + 1e-3, 'A'), '26,0 mA'],
      ['I2C adresi uyuşmazsa', 'ekran boş kalır', 'ekran boş kalır'],
    ],
    errors: [
      'SDA ile SCL ters bağlanırsa → ekran aydınlanır ama yazı gelmez → SDA A4’e, SCL A5’e.',
      'Ekranda soluk dikdörtgenler görünür, yazı seçilmezse (gerçek devrede) → kontrast ayarı kaymıştır → I2C adaptörünün arkasındaki trimpotu tornavidayla çevir.',
      'DHT11’in veri teli başka bir pine takılırsa → ekranda 0 °C ve %0 görünür → pini koddaki numarayla eşleştir.',
      'delay(1000) kaldırılırsa → değerler donar ya da hatalı gelir → DHT11’i saniyede birden sık okuma.',
    ],
    questions: [
      'Ekrana aynı anda bir de I2C basınç sensörü eklemek için kaç yeni sinyal teli gerekir?',
      'lcd.clear() her döngüde çağrılınca gerçek ekranda ne görülür, nasıl azaltılır?',
      'DHT11 ekranda 23 °C gösteriyor. Gerçek sıcaklık hangi aralıkta olabilir?',
      'Bu devre 4 × AA (2000 mAh) pille yalnız ekran ve sensör akımıyla kaç saat çalışırdı?',
    ],
    answers: [
      'Hiç yeni pin gerekmez; sensörün SDA ve SCL uçları aynı A4 ve A5 hattına paralel bağlanır. Yeter ki adresi 0x27’den farklı olsun.',
      'Ekran her saniye bir an kararır, göz kırpar gibi görünür. Silmek yerine imleci başa alıp eski yazının üstüne boşlukla doldurarak yazmak bunu önler.',
      'Tipik ±2 °C hata payıyla 21–25 °C arasında. Daha doğru ölçüm için DHT22 ya da SHT31 kullanılır.',
      `2000 mAh / 26 mA ≈ ${fix(2000 / 26, 0, 'saat')}. Uno’nun kendi akımı da eklenince gerçek süre bunun yarısının altına iner; ekranın arka ışığını kapatmak süreyi uzatır.`,
    ],
    extend: [
      'Sıcaklık 28 °C’u geçince D8’deki buzzer’ı öttüren bir koşul ekle.',
      'İkinci satıra en yüksek ve en düşük sıcaklığı dönüşümlü yaz.',
      'DHT11’in modelini DHT22 yapıp koddaki DHT11 yazısını da değiştir; ondalıklı ölçümü ekranda göster.',
    ],
  },

  'Park sensörü': {
    aim: 'HC-SR04 ile engelin uzaklığını ses hızından ölçmek ve yaklaştıkça sıklaşan bip sesiyle otomobillerdeki park sensörünü taklit etmek.',
    theory: [
      'Sensör duyulmayan bir ses (40 kHz) yollar ve yankıyı bekler. ECHO pini, sesin gidip geldiği süre boyunca yüksek kalır.',
      'Ses havada yaklaşık 343 m/s hızla gider; gidiş-dönüş olduğu için her santimetre yaklaşık 58 mikrosaniye eder. Program bu yüzden süreyi 58’e böler.',
      'Uzaklık 100 cm’nin altındaysa 60 ms süren 1500 Hz’lik bip çalınır, sonra map(cm, 0, 100, 40, 600) milisaniye beklenir.',
      'Bekleme süresi 60 ms’nin altına inince bipler birbirine değer ve ses kesintisiz olur; “dur” uyarısı budur.',
    ],
    design: [
      TAS,
      ['TRIG / ECHO', 'D9 / D10', 'Koddaki sabitlerle aynı pinler'],
      ['Uyarı sınırı', '100 cm', 'Park ederken anlamlı yavaşlama uzaklığı'],
      ['Bip aralığı', '40–600 ms', 'Uzakta seyrek, yakında kesintisiz'],
      ['R1', '220 Ω', 'D13’ten kırmızı LED’e yaklaşık 13 mA'],
    ],
    procedure: [
      'Simüle Et kipinde US1’e tıkla; Engel mesafesi 60 cm iken seri porttaki uzaklığı ve bip sıklığını gözle.',
      'Mesafeyi 99, 60, 30, 10 ve 2 cm yap. Her birinde 10 bipin süresini ölçüp bir aralığı bul.',
      '100 cm ve üzerinde sesin kesildiğini doğrula.',
      'LED1’in her bip ile birlikte yanıp söndüğünü gör. Sonra iki ucunun kablolarını değiştir: LED hiç yanmaz ve üzerinde ters 5 V okunur. Kabloları geri al.',
      'Canlı Ölçümler’de kanalı D13 yap ve 30 cm’de Frekans değerini yaz; bip aralığının tersi olduğunu göster.',
      'Koddaki 100 sınırını 50 yap; uyarının daha yakında başladığını gör.',
    ],
    expected: [
      BAS,
      ['Seri porttaki uzaklık (engel 60 cm)', fix(60, 0, 'cm'), '60 cm'],
      ['Bip aralığı (60 cm)', si((harita(60, 0, 100, 40, 600) + 60 * 0.058) / 1000, 's'), '380 ms'],
      ['Bip aralığı (30 cm)', si((harita(30, 0, 100, 40, 600) + 30 * 0.058) / 1000, 's'), '210 ms'],
      ['Bip aralığı (10 cm)', si((harita(10, 0, 100, 40, 600) + 10 * 0.058) / 1000, 's'), '96,7 ms'],
      ['Engel 100 cm’deyken', 'ses yok', 'ses yok'],
    ],
    errors: [
      'TRIG ile ECHO ters bağlanırsa → uzaklık hep 0 okunur, ses çıkmaz → TRIG D9’a, ECHO D10’a.',
      'LED’in yönü tersse → buzzer öter ama LED hiç yanmaz → anot direnç tarafına, katot GND’ye gelmeli.',
      'ECHO teli koparsa → pulseIn bir saniyeye kadar bekler, program çok yavaşlar → ECHO bağlantısını denetle; pulseIn’e üçüncü değer olarak zaman aşımı ver.',
      'Sensör yumuşak kumaşa ya da eğik yüzeye bakarsa (gerçek devrede) → yankı dönmez, uzaklık 0 ya da çok büyük okunur → sert ve dik bir yüzeyle dene.',
    ],
    questions: [
      '1 metre uzaktaki duvardan yankı kaç milisaniyede döner?',
      'Hava 0 °C iken ses yaklaşık 331 m/s hızla gider. 343 m/s için ayarlı program 100 cm’yi kaç okur?',
      '2 cm’de bip aralığı neden 40 ms’ye değil 51 ms dolayına çıkar?',
      'Koşuldaki cm > 0 denetimi neden konmuştur?',
    ],
    answers: [
      `100 cm × 58 µs = ${fix(5.8, 1, 'ms')}. Gözle fark edilmeyecek kadar kısadır.`,
      `Ses yavaşladığı için yankı uzar ve uzaklık fazla görünür: 100 · 343 / 331 ≈ ${fix((100 * 343) / 331, 0, 'cm')}.`,
      `map(2, 0, 100, 40, 600) = ${harita(2, 0, 100, 40, 600)} ms verir; bekleme 2 cm’de 40’ın üzerindedir. Üstüne ölçüm süresi de eklenir.`,
      'Yankı hiç dönmezse pulseIn 0 verir. Bu denetim olmasaydı boşluğa bakan sensör “engel dibimde” deyip sürekli öterdi.',
    ],
    extend: [
      'Uzaklığa göre yakılan yeşil, sarı ve kırmızı üç LED ekle.',
      'Uzaklığı OLED ekranda çubuk biçiminde göster.',
      'Arka arkaya beş ölçümün ortancasını (medyan) alarak ani hatalı okumaları ele.',
    ],
  },

  'NeoPixel gökkuşağı': {
    aim: 'Tek veri telinden 12 ayrı renkli LED’e farklı renkler yollayıp halkada dönen bir gökkuşağı oluşturmak; parlaklık ayarının akımı nasıl belirlediğini ölçmek.',
    theory: [
      'NeoPixel’in (WS2812) her LED’inde kırmızı, yeşil, mavi üç ışık ve küçük bir sürücü yonga vardır. Veri bir LED’den ötekine zincirleme geçer; her LED kendi payını alıp kalanı iletir.',
      'ColorHSV renk tonunu 0–65535 arasında bir sayıyla alır. 12 LED’in tonları 65536 / 12 aralıkla dizilir, halka tam bir renk çemberi olur.',
      'renk her turda 1024 artar. 65536 / 1024 = 64 adım sonra başa dönülür; adım 30 ms olduğundan bir tur yaklaşık 1,9 s sürer.',
      'Bir renk tam açıkken yaklaşık 20 mA çeker. Gökkuşağında LED başına ortalama bir buçuk renk yanar; setBrightness(60) akımı 60/255 oranında küçültür.',
    ],
    design: [
      TAS,
      ['Parlaklık', '60 / 255', 'Halka yaklaşık 90 mA çeksin, Uno’nun 5 V çıkışı rahat beslesin'],
      ['Veri pini', 'D6', 'Koddaki nesnenin ikinci değeriyle aynı'],
      ['Adım', '1024 / 30 ms', 'Yaklaşık iki saniyede bir tur: göze akıcı gelir'],
    ],
    procedure: [
      'Simüle Et kipinde halkanın dönüşünü izle; seçtiğin bir LED’in aynı renge dönmesi için geçen süreyi 10 tur üzerinden ölç.',
      'NP1’e tıkla, Akım değerini yaz.',
      'Kodu düzenle ile setBrightness(60) değerini 255 yap; akımı yeniden oku ve oranı hesapla.',
      'Parlaklığı 60’a döndür, renk += 1024 yerine 256 yaz; dönüşün dört kat yavaşladığını ölç.',
      'for döngüsündeki 65536L / 12 yerine 0 yaz: bütün LED’ler aynı anda aynı rengi alır. Sonra geri al.',
      'NP1’in LED sayısını 24 yapıp kodu değiştirme: yalnız ilk 12 LED’in yandığını gör ve nedenini yaz.',
    ],
    expected: [
      BAS,
      ['Halkanın akımı (parlaklık 60)', si(12 * (0.5e-3 + 60e-3 * 0.5 * (60 / 255)), 'A'), '92,1 mA'],
      ['Halkanın akımı (parlaklık 255)', si(12 * (0.5e-3 + 60e-3 * 0.5), 'A'), '366 mA'],
      ['Bir renk turunun süresi', fix((65536 / 1024) * 0.03, 2, 's'), '1,93 s'],
    ],
    errors: [
      'Veri teli DOUT ucuna bağlanırsa → hiçbir LED yanmaz → D6’yı halkanın DIN ucuna götür.',
      'halka.show() unutulursa → LED’ler değişmez → setPixelColor yalnız bellekteki rengi değiştirir, show() yollar.',
      'Renk sırası NEO_GRB yerine NEO_RGB yazılırsa → kırmızı ile yeşil yer değiştirir → modülün sırasına uygun değeri kullan.',
      'Çok sayıda LED tam parlaklıkta Uno’nun 5 V pininden beslenirse → renkler sararır, kart yeniden başlar → ayrı 5 V kaynak kullan ve GND’leri birleştir.',
    ],
    questions: [
      '144 LED’lik bir şerit tam beyazda en çok kaç amper çekebilir?',
      'Neden 12 LED için 12 ayrı pin gerekmiyor?',
      'Gökkuşağının ters yöne dönmesi için kodda ne değişir?',
      'delay(30) yerine delay(5) yazılırsa akım değişir mi, görüntü nasıl olur?',
    ],
    answers: [
      `LED başına üç renk × 20 mA = 60 mA; 144 × 60 mA ≈ ${fix(144 * 0.06, 1, 'A')}. Bu yüzden uzun şeritlere kalın kablolarla ayrı kaynak gerekir.`,
      'Her LED’in yongası gelen verinin ilk 24 bitini kendine ayırır, kalanını bir sonrakine iletir. Sıralama zincirdeki yerden gelir.',
      'renk += 1024 yerine renk −= 1024 yazılır; ya da LED sırası 11 − i ile ters çevrilir.',
      'Ortalama akım değişmez, çünkü yanık renklerin toplamı aynı kalır. Tur süresi yaklaşık 0,3 saniyeye iner ve halka hızla döner.',
    ],
    extend: [
      'A0’a potansiyometre bağlayıp parlaklığı ya da dönüş hızını elle ayarla.',
      'Dakikayı mavi, saati kırmızı LED’le gösteren basit bir halka saat yaz.',
      'HC-SR04 ekle; engel yaklaştıkça yakılan LED sayısı artsın.',
    ],
  },

  'Step motor': {
    aim: '28BYJ-48 step motoru ULN2003 sürücüyle çeyrek tur ileri, çeyrek tur geri döndürmek; adım sayısının açıyı, adım hızının süreyi belirlediğini ölçmek.',
    theory: [
      'Step motor sürekli dönmez, bobinleri sırayla enerjilendikçe küçük adımlarla ilerler. Kaç adım attırdığını sayarsan açıyı sensörsüz bilirsin.',
      'Bu motorun içindeki dişli kutusuyla birlikte bir turu 2048 adımdır; 512 adım 90° eder.',
      'setSpeed(12) dakikada 12 tur demektir: 2048 · 12 / 60 ≈ 410 adım/s. 512 adım bu hızda 1,25 s sürer.',
      'Uno pini bobini süremez; ULN2003’teki transistörler bobin akımını taşır. Her an iki bobin açıktır, her biri yaklaşık 80 mA çeker.',
      'step() bitince bobinler kapatılmaz. Motor durduğu yeri tutar ama akım çekmeyi sürdürür.',
    ],
    design: [
      TAS,
      ['Pin sırası', '8, 10, 9, 11', 'Stepper kütüphanesi bobinleri karşılıklı çiftler hâlinde ister; IN2 ve IN3’ün yeri koda ters yazılır'],
      ['Hız', '12 dev/dk', '28BYJ-48’in 5 V’ta adım kaçırmadan dönebildiği bölge (tipik üst sınır 15 dev/dk dolayında)'],
      ['Bekleme', '800 ms', 'İki hareketin birbirinden ayrı görülmesi için'],
    ],
    procedure: [
      'Simüle Et kipinde motor milinin çeyrek tur gidip geldiğini gör; seri port mesajlarını izle.',
      'İki “Ileri ceyrek tur” mesajı arasındaki süreyi ölç, ikiye böl.',
      'STP1’e tıkla; dönerken ve 800 ms’lik bekleme sırasında Akım değerini oku. Dururken de akım çektiğini not et.',
      'setSpeed(12) değerini 6 yap; çeyrek turun kaç saniyeye çıktığını hesapla ve ölç.',
      'step(512) değerini 2048 yapıp tam tur attır; süreyi yaz.',
      'Stepper satırındaki sırayı 8, 9, 10, 11 yap ve “ileri” komutunda milin artık doğru dönmediğini gör. Sonra sırayı düzelt.',
    ],
    expected: [
      BAS,
      ['Çeyrek turun süresi (512 adım)', fix(512 / ((2048 * 12) / 60), 2, 's'), '1,25 s'],
      ['Çeyrek turda dönülen açı', `${fix((512 / 2048) * 360, 1)}°`, '89,7°'],
      ['İki seri port mesajı arasındaki süre', fix(512 / ((2048 * 12) / 60) + 0.8, 2, 's'), '2,05 s'],
      ['Motorun akımı (iki bobin açık)', si(2 * 0.08, 'A'), '160 mA'],
    ],
    errors: [
      'Stepper satırında pinler 8, 9, 10, 11 yazılırsa → uygulamada motor ters yöne döner, gerçek motor ise yerinde titrer → sırayı 8, 10, 9, 11 yap.',
      'ULN2003’ün + ve − uçları beslenmezse → karttaki LED’ler bile yanmaz → sürücüye 5 V ve GND bağla.',
      'setSpeed(30) yazılırsa → gerçek motor yalnız uğuldar → bu motor o hızda adım kaçırır; 15 dev/dk’nın altında kal.',
      'Bobinler Uno pinlerine doğrudan bağlanırsa → pinler aşırı yüklenir ve bozulur → araya mutlaka ULN2003 koy.',
    ],
    questions: [
      'Bir adım kaç derecedir?',
      'Perdeyi açmak için milin 7,5 tur atması gerekiyor. Kaç adım verilir ve 12 dev/dk’da kaç saniye sürer?',
      'Motor beklerken ısınmasın diye programda ne yapılır, neyden vazgeçilir?',
      'Step motorla servo arasında açı bilgisi bakımından fark nedir?',
    ],
    answers: [
      `360° / 2048 ≈ ${fix(360 / 2048, 3)}°. Bu incelik motordan değil, içindeki dişli kutusundan gelir.`,
      `7,5 × 2048 = 15.360 adım; ${fix(7.5 / 12, 3)} dakika, yani ${fix((7.5 / 12) * 60, 1, 's')} sürer.`,
      'Hareket bitince dört pin de LOW yapılır; akım kesilir. Karşılığında motor tutma torkunu kaybeder ve yük onu geri çevirebilir.',
      'Servo açısını içindeki potansiyometreyle ölçer. Step motor ise ölçmez, yalnız atılan adımı sayar; zorlanıp adım kaçırırsa program bunun farkına varmaz.',
    ],
    extend: [
      'A0’a potansiyometre bağla ve motoru potun konumuna götüren bir döner anten yap.',
      'İki buton ekle: biri basılı tutulduğu sürece ileri, öteki geri döndürsün.',
      'Gün boyunca bir tur atan saat kadranı için gereken adım aralığını hesapla ve programla.',
    ],
  },
};

const modul2 = {
  'BME280 hava istasyonu (LCD)': {
    aim: 'BME280 ile sıcaklık, nem ve hava basıncını ölçüp LCD’de göstermek; basınçtan deniz seviyesine göre yüksekliğin nasıl hesaplandığını sınamak.',
    theory: [
      'BME280 tek yongada üç ölçüm yapar ve sonucu I2C hattından sayı olarak verir. SDO ucu boştayken adresi 0x76’dır.',
      'Hava basıncı yukarı çıktıkça azalır; deniz seviyesine yakın yerlerde her 8–9 metrede yaklaşık 1 hPa düşer.',
      'readAltitude(1013.25) şu bağıntıyı kullanır: h = 44330 · (1 − (p / 1013,25)^0,1903). p ölçülen basınç, 1013,25 hPa ortalama deniz seviyesi basıncıdır.',
      'Hava durumu değişince basınç da değişir. Bu yüzden ekrandaki yükseklik, o günkü gerçek deniz seviyesi basıncı girilmedikçe onlarca metre kayabilir.',
      'Sensör ve LCD aynı iki teli (A4, A5) paylaşır; adresleri farklı olduğu için (0x76 ve 0x27) karışmazlar.',
    ],
    design: [
      TAS,
      ['BME280 beslemesi', '3,3 V', 'Bu kartta regülatör yoktur; 5 V verilirse sensör bozulur'],
      ['LCD beslemesi', '5 V', 'Ekranın kontrastı ve arka ışığı 5 V’a göre tasarlanmıştır'],
      ['Yenileme', '1 s', 'Hava yavaş değişir; daha sık okumak ekranı titretir'],
    ],
    procedure: [
      'Simüle Et kipinde ekranın iki satırını ve seri port satırını yaz: sıcaklık, nem, basınç, yükseklik.',
      'BME1’e tıkla; Basınç değerini 1013 hPa yap. Yüksekliğin neredeyse sıfıra indiğini gör.',
      'Basıncı 900 hPa yap; ekrandaki yüksekliği formülle hesapladığınla karşılaştır.',
      'Basıncı 1005 hPa’dan 1004 hPa’ya düşür ve yüksekliğin kaç metre arttığını yaz.',
      'Koddaki readAltitude(1013.25) değerini 1005 yap; 1005 hPa’da yüksekliğin 0 m göründüğünü, yani ölçümün o günkü basınca göre ayarlandığını gör.',
      'Seri port sekmesini Grafik’e al, Sıcaklık kaydırıcısını oynatarak eğriyi izle.',
    ],
    expected: [
      BAS,
      ['Yükseklik (1005 hPa)', fix(rakim(1005), 0, 'm'), '69 m'],
      ['Yükseklik (1013 hPa)', fix(rakim(1013), 0, 'm'), '2 m'],
      ['Yükseklik (900 hPa)', fix(rakim(900), 0, 'm'), '989 m'],
      ['Ekrandaki basınç (1005 hPa)', fix(1005, 0, 'hPa'), '1005 hPa'],
    ],
    errors: [
      'begin(0x76) yerine begin() yazılırsa → ekranda “BME280 yok!” kalır → kütüphane kendiliğinden 0x77’yi arar; bu kartın adresi 0x76’dır.',
      'Sensör 5 V’a bağlanırsa → kısa süre çalışsa da kalıcı bozulabilir → yalnız 3,3 V pinini kullan.',
      'readPressure() doğrudan yazılırsa → ekranda 100500 görünür → değer paskal birimindedir; hPa için 100’e böl.',
      'BMP280 kartı BME280 sanılırsa → nem okunmaz → BMP280’de nem sensörü yoktur; kartın üzerindeki yonga yazısını denetle.',
    ],
    questions: [
      '10 katlı, 30 m yüksek bir apartmanın çatısında basınç yerdekine göre kaç hPa düşük okunur?',
      'Yükseklik neden eksi çıkabilir?',
      'Hava raporlarında basıncın hızla düşmesi neyi haber verir?',
      'Aynı hatta iki BME280 kullanmak istersen ne yaparsın?',
    ],
    answers: [
      `Deniz seviyesi yakınında 1 hPa yaklaşık ${fix(rakim(1012.25), 1, 'm')} eder; 30 m için 30 / ${fix(rakim(1012.25), 1)} ≈ ${fix(30 / rakim(1012.25), 1, 'hPa')} düşer.`,
      'Ölçülen basınç 1013,25 hPa’dan büyükse formül eksi sonuç verir. Bu, denizin altında olduğunu değil, o gün yüksek basınç bulunduğunu gösterir.',
      'Alçak basınç yaklaşıyordur; genellikle bulut, rüzgâr ve yağış beklenir. Basıncın son üç saatteki değişimi basit bir tahmin göstergesidir.',
      'Birinin SDO ucunu 3,3 V’a bağlarım; adresi 0x77 olur. Programda iki ayrı nesneyle begin(0x76) ve begin(0x77) çağrılır.',
    ],
    extend: [
      'Basıncın bir saat önceki değerini sakla; düşüyorsa ikinci satıra “yagmur olasi” yaz.',
      'Buton ekle: basıldığı andaki basıncı sıfır noktası al, kat farkını metre olarak göster.',
      'LCD’yi OLED ile değiştirip basınç eğrisini grafik olarak çiz.',
    ],
  },

  'NEMA17 step motor (A4988 + AccelStepper)': {
    aim: 'A4988 sürücüsüyle NEMA17 step motoru ivmeli olarak bir tur ileri, bir tur geri döndürmek; akım sınırının nasıl ayarlandığını ve ivmeli hareketin süresini hesaplamak.',
    theory: [
      'A4988’e yalnız iki sinyal gider: STEP’teki her yükselen kenarda motor bir adım atar, DIR yönü seçer. Bobinlerin sırasını sürücü kendisi kurar.',
      'NEMA17’nin adım açısı 1,8°’dir; MS1–MS3 boşta (tam adım) iken 200 adım bir turdur.',
      'Motor bir anda yüksek hıza çıkamaz. AccelStepper hızı 800 adım/s² ile artırıp aynı ivmeyle azaltır; 200 adımlık yolun ilk yarısında hızlanır, ikinci yarısında yavaşlar.',
      'Ulaşılan en yüksek hız v = √(ivme · yol) = √(800 · 200) = 400 adım/s, süre 2 · v / ivme = 1 s’dir.',
      'Gerçek kütüphane durağan hâldeki ilk adımı, formülden çıkan 50 ms yerine yaklaşık 34 ms’de attırır; bu yüzden ölçülen süre kuramdan yaklaşık %5 kısadır.',
      'Bobin akımı sınırı trimpotun orta ucundaki Vref ile ayarlanır: I_max = Vref / (8 · Rs), Rs = 0,1 Ω. Tam adımda her bobinden bunun %70,7’si geçer.',
    ],
    design: [
      TAS,
      ['VMOT', '12 V', 'Bobin direncinin gerektirdiğinden yüksek; akımı sürücü kıyarak sınırlar, motor hızlı adımda da tork verir'],
      ['Vref', '0,8 V', 'I_max = 0,8 / (8 · 0,1) = 1 A: soğutucusuz A4988 için üst sınıra yakın'],
      ['RST–SLP köprüsü', 'kısa tel', 'RST boşta kalırsa sürücü rastgele sıfırlanır'],
      ['Hız / ivme', '400 adım/s / 800 adım/s²', 'Dakikada 120 tur; yüksüz motorun adım kaçırmayacağı değerler'],
    ],
    procedure: [
      'Simüle Et kipinde motorun bir tur ileri, bir tur geri gittiğini gör; başta ve sonda yavaş, ortada hızlı olduğuna dikkat et.',
      'Seri porttaki “Konum: 200” ve “Konum: 0” mesajları arasındaki süreyi ölç.',
      'DRV1’e tıkla; Vref değerini oku, akım sınırını formülle hesapla.',
      'setAcceleration(800) değerini 200 yap. En yüksek hızı ve hareketin süresini yeniden hesapla (200 adım/s, 2 s), sonra ölç.',
      'Vref’i 0,2 V’a indir: motorun torku azalır. Gerçekte yük altındaki motorun adım kaçıracağını not et.',
      'Koddaki 200’leri 100 yap; milin yarım tur döndüğünü doğrula.',
    ],
    expected: [
      BAS,
      ['Bir turun süresi (200 adım, 800 adım/s²)', fix((2 * Math.sqrt(800 * 200)) / 800, 2, 's'), '0,949 s'],
      ['Milin döndüğü açı', `${fix(200 * 1.8, 0)}°`, '360°'],
      ['En yüksek adım hızı', fix(Math.sqrt(800 * 200), 0, 'adım/s'), '392 adım/s'],
      ['Bobin akımı sınırı (Vref 0,8 V)', fix(0.8 / (8 * 0.1), 2, 'A'), '1,00 A'],
      ['Tam adımda bobin akımı', fix((0.8 / (8 * 0.1)) * Math.SQRT1_2, 3, 'A'), '0,707 A'],
    ],
    errors: [
      'RST ile SLP birleştirilmezse → motor hiç dönmez ya da arada bir titrer → iki pini kısa telle birbirine bağla.',
      'Bobin çiftleri karıştırılırsa → motor titrer ama dönmez → multimetrenin Ω kademesiyle birbirine bağlı iki teli bul; biri 1A–1B’ye, öteki 2A–2B’ye.',
      'Motor çalışırken teli çıkarılırsa → sürücü yanar → bobin kablosunu yalnız güç kapalıyken sök.',
      'VMOT yanına 100 µF konmazsa (gerçek devrede) → açılışta gerilim sıçrar ve A4988 bozulabilir → VMOT ile GND arasına elektrolitik ekle.',
      'motor.run() döngüde uzun bir delay ile birlikte kullanılırsa → motor çok yavaş ve düzensiz döner → run() olabildiğince sık çağrılmalı.',
    ],
    questions: [
      '1/16 mikroadımda bir tur kaç STEP darbesi ister?',
      'Vidalı mili 8 mm adımlı bir 3B yazıcı ekseninde tam adımla en küçük hareket kaç milimetredir?',
      'Bobin direnci 1,5 Ω olan motora 12 V vermek neden onu yakmaz?',
      'İvme olmadan doğrudan 400 adım/s ile başlansa ne olur?',
    ],
    answers: [
      '200 × 16 = 3200 darbe. Hareket daha sessiz ve düzgün olur, ama aynı hız için 16 kat sık darbe gerekir.',
      `8 mm / 200 = ${fix(8 / 200, 2, 'mm')}. 1/16 mikroadımda kuramsal çözünürlük 0,0025 mm’ye iner.`,
      'A4988 bobin akımını ölçer ve sınıra gelince akımı keser; saniyede binlerce kez açıp kapayarak ortalama akımı 1 A’da tutar. 12 V yalnız akımın hızlı yükselmesini sağlar.',
      'Rotorun eylemsizliği ilk adımlara yetişmesine izin vermez, motor uğuldayıp adım kaçırır. Program konumu doğru sanır, mil ise geride kalır.',
    ],
    extend: [
      'MS1, MS2, MS3’ü 5 V’a bağlayıp 1/16 adıma geç; koddaki hedefi 3200 yaparak aynı turu attır.',
      'Limit anahtarı ekle; açılışta motoru anahtara değene kadar geri götürüp sıfır noktası bulan kod yaz.',
      'A0’daki potansiyometrenin gösterdiği açıya giden bir konumlandırıcı yap.',
    ],
  },

  'Manyetik düğmeyle servo (AS5600)': {
    aim: 'Milindeki mıknatısın açısını temassız ölçen AS5600 ile servoyu yönetmek; 12 bitlik açı okumasının dereceye ve servo açısına çevrilişini izlemek.',
    theory: [
      'AS5600, üzerindeki çapsal (kutupları yan yana) mıknatısın alan yönünü ölçer. Aşınacak bir teması olmadığı için potansiyometreden çok daha uzun ömürlüdür.',
      'Açı 12 bitlik bir sayıdır: tam tur 4096 adıma bölünür, bir adım 360 / 4096 ≈ 0,088°’dir.',
      'Program ham sayıyı 360 / 4096 ile çarpıp dereceye çevirir. Servo yalnız 180° dönebildiği için hedef, açının yarısıdır.',
      'Mıknatıs 0,5–3 mm yakında olmalıdır. Uzaklaşınca alan zayıflar; sensör bunu magnetTooWeak() ile bildirir.',
      '359,9°’den sonra açı 0’a döner. Servo bu noktada 180°’den 0°’ye bir anda geri gider.',
    ],
    design: [
      TAS,
      ['Oran', '1 : 2', 'Mıknatısın 0–360°’si servonun 0–180° aralığına tam sığsın'],
      ['+ 0,5', 'yuvarlama', '(int) kesirli kısmı attığı için eklenir; 22,65 → 23 olur'],
      ['delay(200)', '200 ms', 'Seri port okunabilsin ve servonun dönmeye vakti olsun'],
    ],
    procedure: [
      'Simüle Et kipinde seri porttaki açıyı ve servo hedefini oku; ENC1’in başlangıç açısı 120°’dir.',
      'ENC1’e tıklayıp Mıknatıs açısı kaydırıcısını 0°, 90°, 180°, 270° ve 300° yap; servo açılarını tabloya yaz.',
      'Açıyı 45,3° yap; servonun 22 mi 23 mü olduğunu gör ve yuvarlamayı açıkla.',
      'Kaydırıcıyı 350°’den 359,9°’ye, oradan 0°’ye getir; servonun ani dönüşünü izle.',
      'Mıknatıs ayarını “Çok uzak” yap; seri porttaki uyarıyı yaz, sonra “Uygun mesafede”ye döndür.',
      'Koddaki aci / 2 yerine 180 − aci / 2 yazıp servoyu ters yönde izlet.',
    ],
    expected: [
      BAS,
      ['Servo açısı (mıknatıs 120°)', `${Math.floor(120 / 2 + 0.5)}°`, '60°'],
      ['Servo açısı (mıknatıs 300°)', `${Math.floor(300 / 2 + 0.5)}°`, '150°'],
      ['Servo açısı (mıknatıs 45,3°)', `${Math.floor(45.3 / 2 + 0.5)}°`, '23°'],
      ['Seri porttaki açı (mıknatıs 45,3°)', `${fix((Math.round((45.3 / 360) * 4096) * 360) / 4096, 1)}°`, '45,3°'],
      ['Mıknatıs çok uzaktayken seri port', 'Miknatis zayif!', 'Miknatis zayif!'],
    ],
    errors: [
      'Sıradan (eksenel) yuvarlak mıknatıs takılırsa → açı hiç değişmez → kutupları çap boyunca olan, sensörle birlikte verilen mıknatısı kullan.',
      'Mıknatıs merkezden kaçık yapıştırılırsa → açı bazı yerlerde hızlı, bazı yerlerde yavaş değişir → mıknatısı yonganın tam ortasına getir.',
      'DIR ucu boşta bırakılırsa → yön zaman zaman tersine dönebilir → DIR’i GND’ye bağla.',
      'I2C bağlantısı yanlışsa → seri portta “AS5600 yok” görünür → SDA A4’te, SCL A5’te mi bak; adres sabittir (0x36), değiştirilemez.',
    ],
    questions: [
      'analogRead ile okuduğun 10 bitlik potansiyometreye göre AS5600 kaç kat ince ölçer?',
      'Adresi değiştirilemeyen iki AS5600 aynı Uno’ya nasıl bağlanır?',
      'Servonun 359,9° → 0° geçişinde geri sarmaması için program ne yapabilir?',
      'Bu sensör bir elektrikli bisikletin gaz kolunda neden tercih edilir?',
    ],
    answers: [
      'Potansiyometre 1024, AS5600 4096 basamak verir: 4 kat incedir. Üstelik potansiyometre genellikle 270° döner, AS5600 tam turu ölçer.',
      'I2C çoklayıcı (TCA9548A) kullanılır ya da ikinci sensörün açıyla orantılı OUT gerilimi bir analog pinden okunur.',
      'Açının bir önceki değerden farkına bakar; fark −180°’den küçükse 360 ekler, böylece turları sayar. Servo hedefini de sınırda tutar.',
      'Temas olmadığı için toz, nem ve milyonlarca hareket okumayı bozmaz. Mıknatıs koparsa durum biti bunu bildirir ve motor durdurulabilir.',
    ],
    extend: [
      'Servo yerine NeoPixel halka bağla: mıknatıs hangi yöne bakıyorsa o LED yansın.',
      'Açıyı OLED ekranda pusula ibresi gibi çiz.',
      'İki okuma arasındaki farktan dakikadaki devir sayısını hesaplayan kod yaz.',
    ],
  },

  'MP3 çalar (DFPlayer Mini)': {
    aim: 'DFPlayer Mini’ye seri porttan komut vererek SD karttaki parçaları çalmak; butonla sonraki parçaya geçmek ve BUSY çıkışıyla çalma durumunu LED’de göstermek.',
    theory: [
      'DFPlayer MP3 dosyasını kendisi çözer; Uno yalnız “şu parçayı çal”, “sesi şu yap” gibi kısa komutlar yollar. Haberleşme 9600 baud seri porttur.',
      'Uno’nun kendi seri portu bilgisayara ayrıldığı için SoftwareSerial ile 10 (RX) ve 11 (TX) pinlerinde ikinci bir seri port açılır. RX, karşı tarafın TX’ine bağlanır.',
      'BUSY pini parça çalarken 0 V, dururken yüksektir. Program digitalRead(4) == LOW ise LED’i yakar.',
      'Buton INPUT_PULLUP ile okunur: bırakıkken HIGH, basılıyken LOW’dur; dış direnç gerekmez.',
      'LED akımı pinin yaklaşık 25 Ω iç direncinden de geçer: I = (5 − 2,2) / (220 + 25).',
    ],
    design: [
      TAS,
      ['Ses düzeyi', '20 / 30', 'Hoparlörü zorlamadan duyulur ses'],
      ['R1', '220 Ω', 'Yeşil LED’e yaklaşık 11 mA'],
      ['Buton beklemesi', '300 ms', 'Kontak sekmesini ve tek basışta birkaç parça atlamayı önler'],
      ['Hoparlör', 'SPK_1–SPK_2', 'Köprü çıkıştır; iki uç da GND’ye bağlanmaz'],
    ],
    procedure: [
      'Simüle Et kipinde seri portta “Caliyor: 1” yazdığını ve LED1’in yandığını gör.',
      'LED1’e tıklayıp akımını, Ölç aracıyla BUSY pininin GND’ye göre gerilimini yaz.',
      'BTN1’e kısa bas; parça numarasının arttığını doğrula. Beşinci parçadan sonra ne olduğunu yaz.',
      'Hiç basmadan parçanın bitmesini bekle: LED söner. BUSY gerilimini yeniden ölç.',
      'MP31’e tıklayıp Parça süresi değerini 5 s yap ve bir parça çal; LED’in yanık kaldığı süreyi ölç.',
      'Butona iki saniye basılı tut; kaç parça atlandığını say ve nedenini koddan bul.',
    ],
    expected: [
      BAS,
      ['LED1 akımı (parça çalarken)', si((5 - VF.green) / (220 + RPIN), 'A'), '11,5 mA'],
      ['Bir parçanın çalma süresi', fix(20, 1, 's'), '20,0 s'],
      ['BUSY gerilimi (çalarken)', fix(0, 1, 'V'), '0,0 V'],
      ['Beşinci parçada butona basınca', 'Caliyor: 1', 'Caliyor: 1'],
    ],
    errors: [
      'RX–RX, TX–TX bağlanırsa → seri portta “DFPlayer yok” yazar → modülün TX’i D10’a, RX’i D11’e gitmeli (çapraz).',
      'RX hattına 1 kΩ konmazsa (gerçek devrede) → hoparlörden cızırtı gelir → D11 ile modülün RX’i arasına 1 kΩ tak.',
      'Dosyalar 1.mp3, 2.mp3 diye adlandırılırsa → yanlış parça çalar ya da hiç çalmaz → 0001.mp3, 0002.mp3 biçimini kullan, kartı FAT32 biçimlendir.',
      'Hoparlörün bir ucu GND’ye bağlanırsa → ses bozulur, modül ısınır → iki teli yalnız SPK_1 ve SPK_2’ye bağla.',
    ],
    questions: [
      'BUSY pini olmasaydı parçanın bittiği nasıl anlaşılırdı?',
      'Butona iki saniye basılı tutunca neden birkaç parça atlanır?',
      'Parça kendiliğinden bitince sıradaki parçaya geçmek için hangi satırlar eklenir?',
      'Uno’nun kendi D0–D1 pinleri DFPlayer için neden kullanılmadı?',
    ],
    answers: [
      'Parça süresini millis() ile saymak ya da modülün seri porttan yolladığı “bitti” mesajını okumak gerekirdi. BUSY tek bir digitalRead ile aynı bilgiyi verir.',
      'loop() her dönüşte butonu basılı görür ve 300 ms bekleyip yeniden sayar; iki saniyede yaklaşık 6–7 parça ilerler. Basışın yalnız başlangıcını algılamak bunu çözer.',
      'BUSY’nin LOW’dan HIGH’a geçtiği an izlenir: önceki değer LOW, yeni değer HIGH ise parca++ yapılıp mp3.play(parca) çağrılır.',
      'Bu iki pin USB–seri dönüştürücüye bağlıdır; hem program yükleme hem Seri port mesajları karışırdı. SoftwareSerial bu yüzden başka pinlerde açılır.',
    ],
    extend: [
      'PIR sensörü ekle: biri yaklaşınca karşılama sesi çalsın.',
      'A0’a potansiyometre bağlayıp mp3.volume(map(…, 0, 30)) ile ses ayarı yap.',
      'Tuş takımı ekleyip parça numarasını doğrudan tuşla seçtir.',
    ],
  },

  'Renkli TFT termometre (ST7735 + SHT31)': {
    aim: 'SHT31’in hassas ölçümünü renkli TFT ekranda göstermek; yazı rengini sıcaklığa göre değiştirip nemi çubuk olarak çizmek.',
    theory: [
      'TFT ekran SPI ile sürülür: SCK saat, SDA (MOSI) veri, CS seçme hattıdır. A0 (DC) pini gönderilenin komut mu, görüntü verisi mi olduğunu söyler.',
      'SHT31 aynı anda I2C (A4, A5) kullanır. İki haberleşme farklı pinlerde olduğundan birbirini etkilemez.',
      'Renk koşullu seçilir: 30 °C’un üstü kırmızı, 18 °C’un altı mavi, arası yeşil. Tam 18,0 ve 30,0 °C yeşil sayılır, çünkü karşılaştırmalar “büyüktür” ve “küçüktür” dür.',
      'Nem çubuğunun uzunluğu h · 1,5 pikseldir; %100 nem 150 piksel eder ve 160 piksel genişliğindeki yatay ekrana sığar.',
    ],
    design: [
      TAS,
      ['CS / A0 / RESET', 'D10 / D9 / D8', 'Kodda Adafruit_ST7735(10, 9, 8) sırasıyla aynı'],
      ['SDA / SCK', 'D11 / D13', 'Uno’nun yerleşik SPI pinleri; çizim, bitleri kodla tek tek yollamaktan çok daha hızlıdır'],
      ['LED ucu', '3,3 V', 'Arka ışık için; bağlanmazsa ekran karanlık kalır'],
      ['Çubuk ölçeği', '1,5 piksel / %', '100 · 1,5 = 150 piksel, ekran genişliği 160'],
    ],
    procedure: [
      'Simüle Et kipinde ekranı oku: sıcaklık yeşil, altında nem yazısı ve mavi-yeşil çubuk görünür.',
      'SHT1’e tıkla; Sıcaklık değerini 30,0, 30,1, 18,0 ve 17,9 °C yap. Her birinde yazının rengini tabloya yaz.',
      'Bağıl nem değerini %48’den %80’e çıkar; çubuğun uzadığını gör ve iki uzunluğun oranını hesapla.',
      'Seri port satırını ekrandaki değerlerle karşılaştır.',
      'Koddaki 30 sınırını 26 yap; hangi sıcaklıkta kırmızıya döndüğünü doğrula.',
      'tft.setRotation(1) değerini 0 yap; ekranın dikey döndüğünü ve uzun çubuğun kenarda kesildiğini gör.',
    ],
    expected: [
      BAS,
      ['Ekrandaki sıcaklık', fix(23.4, 1, '°C'), '23,4 °C'],
      ['Nem çubuğunun uzunluğu (%48)', fix(48 * 1.5, 0, 'piksel'), '72 piksel'],
      ['Nem çubuğunun uzunluğu (%80)', fix(80 * 1.5, 0, 'piksel'), '120 piksel'],
      ['30,1 °C’de yazının rengi', 'kırmızı', 'kırmızı'],
      ['17,9 °C’de yazının rengi', 'mavi', 'mavi'],
    ],
    errors: [
      'LED ucu bağlanmazsa → program çalışır ama ekran kapkaradır → LED’i 3,3 V’a bağla.',
      'A0 ile RESET yer değiştirirse → ekran beyaz kalır → A0 (DC) D9’a, RESET D8’e gitmeli.',
      'initR’a yanlış sekme rengi (INITR_GREENTAB) yazılırsa (gerçek ekranda) → kenarda birkaç piksel bozuk çizgi olur → ekranın koruyucu bandının rengini dene.',
      'SHT31 adresi 0x45 olan kart takılırsa → ekranda “SHT31 yok” yazar → begin(0x45) yap ya da ADDR ucunu GND’ye bağla.',
    ],
    questions: [
      'Ekranın bir karesi (128 × 160 piksel, 16 bit renk) kaç bayttır? Uno’nun 2 KB belleğine sığar mı?',
      'fillScreen her saniye çağrılınca gerçek ekranda neden göz kırpma olur?',
      'SPI ile I2C arasında bu ekran için neden SPI seçilir?',
      'Sıcaklık 30 °C sınırında oynarken rengin sürekli değişmesi nasıl önlenir?',
    ],
    answers: [
      '128 × 160 × 2 = 40.960 bayt. Sığmaz; bu yüzden kütüphane görüntüyü bellekte tutmaz, her şekli doğrudan ekrana yollar.',
      'Önce bütün ekran siyaha boyanır, sonra yazılar çizilir; aradaki boş an gözle görülür. Yalnız değişen yazının altını silmek ya da yazıyı arka plan rengiyle yazmak titremeyi kaldırır.',
      'SPI saniyede milyonlarca bit taşır, I2C tipik olarak 100–400 bin bit. 40 KB’lık bir ekran I2C ile bir saniyeye yakın sürerdi.',
      'Histerezis eklenir: kırmızıya 30,5 °C’da geçilir, yeşile ancak 29,5 °C’un altında dönülür.',
    ],
    extend: [
      'Son 100 ölçümü dizide sakla ve ekranın alt yarısına sıcaklık eğrisi çiz.',
      'Buton ekleyip °C ile °F arasında geçiş yaptır.',
      'Nem %60’ı geçince çubuğu kırmızıya boya ve D7’deki buzzer’dan kısa bir uyarı ver.',
    ],
  },
};

// ------------------------------------------------------------------ Ölçüm
const VS = 230 * 0.0522 * Math.SQRT2; // sekonderin tepe gerilimi
const VK = VS - 2 * 0.7; // köprüden sonra: aynı anda iki diyot iletir
/** Kare dalganın RC çıkışındaki tepeden tepeye salınım: x = T / (2·τ) */
const rcSalinim = (V, f, R, C) => V * Math.tanh(1 / (4 * f * R * C));
const fc = (R, C) => 1 / (2 * Math.PI * R * C);
const db = (f, f0) => -10 * Math.log10(1 + (f / f0) ** 2);
/** LED gerilimi: 20 mA'deki değerden küçük akıma (üstel diyot bağıntısı, n·Vt ≈ 52 mV) */
const vLed = (vf, I) => vf + 0.0517 * Math.log(I / 0.02);
/** 9 V, 220 Ω ve reosta olarak bağlı 10 kΩ pot ile kırmızı LED akımı */
const iLed = (konum) => (9 - VF.red) / (220 + 10e3 * konum);
/** Güneş panelinin kısa devre akımı: 1 W / 6 V panel, 1000 W/m²'de 208 mA */
const iPanel = (G) => ((1 / 6) * 1.25 * G) / 1000;

const olcum1 = {
  'Trafo + doğrultucu (osiloskop)': {
    aim: 'Şebeke gerilimini trafoyla düşürüp köprü diyotla doğrultmak ve kondansatörle düzleştirmek; tepe gerilimini ve dalgalanmayı osiloskopla ölçmek.',
    safety: [
      'Bu devrenin primer tarafı 230 V şebekedir ve öldürücüdür. Deneyi yalnız simülasyonda yap; gerçeğini ancak yetkili bir kişinin gözetiminde, kapalı kutulu ve sigortalı bir adaptörün düşük gerilimli çıkışında dene.',
      'Gerçek osiloskobun toprak ucu şebeke toprağına bağlıdır; primer tarafına asla prob takılmaz.',
      'Besleme kesilse bile C1 bir süre yüklü kalır. Dokunmadan önce yük direnciyle boşalmasını bekle ve gerilimi ölç.',
      'C1 ters takılırsa ya da dayanma gerilimi aşılırsa patlayabilir; kutbunu ve 25 V sınırını denetle.',
    ],
    theory: [
      'Trafonun sarım oranı 0,0522’dir: 230 V · 0,0522 ≈ 12 V. Bu etkin (RMS) değerdir; tepe değeri √2 katı, yaklaşık 17 V’tur.',
      'Köprüde her yarım dalgada karşılıklı iki diyot iletir ve ikisinde toplam yaklaşık 1,4 V kaybolur. Kondansatör 17 − 1,4 ≈ 15,6 V’a dolar.',
      'İki yarım dalga da kullanıldığı için dalgalanma 50 Hz değil 100 Hz’tir.',
      'Dalgalanma için kaba bağıntı ΔV = I / (2 · f · C)’dir. Kondansatörün bütün yarım periyot boyunca boşaldığını varsaydığı için üst sınır verir; gerçekte diyotlar iletirken boşalma durur ve ölçülen değer yaklaşık %20 küçüktür.',
      'Osiloskobun GND ucu köprünün eksi çıkışındadır. Bu yüzden CH2 sekonderin yalnız bir ucunu görür: tam sinüs değil, tabanı −0,7 V’ta düzleşmiş tümsekler çizer.',
    ],
    design: [
      TAS,
      ['Trafo oranı', '0,0522 (230 → 12 V)', 'Yaklaşık 15 V doğru gerilim elde etmek için'],
      ['C1', '470 µF / 25 V', 'Dalgalanma yarım voltun altında kalsın; dayanma gerilimi 15,6 V’un epey üstünde'],
      ['R1 (yük)', '1 kΩ, 1 W', '15 V’ta 0,24 W ısı üretir; dört kat pay vardır'],
      ['R2', '1 kΩ', 'Yeşil gösterge LED’ine yaklaşık 13 mA'],
    ],
    procedure: [
      'Simüle Et kipinde OSC1’e tıkla: CH1 çıkış gerilimi, CH2 sekonder ucudur. İki dalganın şeklini deftere çiz.',
      'Osiloskop ekranındaki CH1 “Vpp / Vmaks” değerlerini yaz; Vpp dalgalanma, Vmaks tepe gerilimidir.',
      'CH1’in frekans göstergesini oku ve şebeke frekansıyla karşılaştır.',
      'LED1’e tıklayıp akımını oku; ortalama çıkış gerilimini LED ve R2’den geri hesapla.',
      'C1’i 100 µF yap: dalgalanmanın yaklaşık dört katına çıktığını ölç. Sonra 1000 µF ile yinele.',
      'C1’i 470 µF’a döndür, R1’i 500 Ω yap; yük arttıkça dalgalanmanın büyüdüğünü yaz.',
    ],
    expected: [
      BAS,
      ['Çıkışın tepe gerilimi (CH1 Vmaks)', fix(VK, 1, 'V'), '15,6 V'],
      ['Çıkıştaki dalgalanma (CH1 Vpp)', si((VK / 1000 + (VK - VF.green) / 1000) / (100 * 470e-6), 'V'), '492 mV'],
      ['Dalgalanmanın frekansı', fix(2 * 50, 0, 'Hz'), '100 Hz'],
      ['LED1 akımı', si((VK - 0.25 - VF.green) / 1000, 'A'), '13,1 mA'],
    ],
    errors: [
      'Köprünün ~ ile + uçları karıştırılırsa → sekonder kısa devre olur, trafo ve diyotlar aşırı ısınır → iki ~ ucu sekondere, + ve − uçları kondansatöre gitmeli.',
      'C1 ters takılırsa → kondansatör ısınıp patlar → + ucu köprünün + çıkışına gelmeli.',
      'Diyotlardan biri yanık ya da kopuksa → dalgalanma 50 Hz olur ve yaklaşık iki katına çıkar → osiloskopta frekansı oku, köprüyü değiştir.',
      'C1’in dayanma gerilimi 16 V seçilirse → yüksüz çalışmada ya da şebeke 240 V’a çıkınca sınır aşılır → 25 V’luk kondansatör kullan.',
    ],
    questions: [
      '“12 V’luk” trafodan neden yaklaşık 15,6 V doğru gerilim çıkıyor?',
      'Dalgalanmayı onda bire indirmek için kondansatörü büyütmek dışında ne yapılabilir?',
      'Yük akımı 0,5 A olsaydı 470 µF yeter miydi?',
      'Köprü yerine tek diyot kullanılsaydı dalgalanma nasıl değişirdi?',
    ],
    answers: [
      `12 V etkin değerdir; tepe 12 · √2 ≈ ${fix(VS, 1, 'V')} olur. Köprüde 1,4 V kaybolur, kondansatör tepe değerine dolup orada tutunur.`,
      'Kondansatörün ardına 7812 gibi bir gerilim düzenleyici konur. Girişteki dalgalanma çıkışta binde birine kadar düşer.',
      `ΔV = 0,5 / (100 · 470 µF) ≈ ${fix(0.5 / (100 * 470e-6), 1, 'V')} çıkar, yani yetmez. 1 V dalgalanma için yaklaşık 5000 µF gerekir.`,
      'Yalnız bir yarım dalga geçer, kondansatör 10 ms yerine yaklaşık 20 ms boyunca tek başına kalır. Dalgalanma iki katına çıkar ve frekansı 50 Hz olur.',
    ],
    extend: [
      'Çıkışa 7812 ekle (giriş ve çıkışına 0,33 µF ve 0,1 µF); dalgalanmanın ne kadar azaldığını CH2’yi çıkışa alarak ölç.',
      'Trafonun oranını 230 V → 6 V yapıp 7805 ile 5 V’luk bir güç kaynağı tasarla.',
      'Primere 230 V için uygun bir sigorta ekle ve sekonder kısa devre olduğunda akımın nasıl yükseldiğini simülasyonda incele.',
    ],
  },

  'RC filtre (jeneratör + osiloskop)': {
    aim: 'Kare dalganın RC alçak geçiren süzgeçten geçince nasıl yuvarlandığını osiloskopta görmek; zaman sabitini hem eğriden hem hesapla bulmak.',
    theory: [
      'Kondansatörün gerilimi bir anda değişemez. R1 üzerinden dolduğu için kare dalganın dik kenarları üstel eğrilere dönüşür.',
      'Zaman sabiti τ = R · C1’dir. Burada R1’e jeneratörün 50 Ω iç direnci de eklenir: τ = 1050 Ω · 10 µF ≈ 10,5 ms. Bir τ sonunda farkın %63’ü kapanır.',
      'Yarım periyot 25 ms, yani yaklaşık 2,4 τ’dur. Kondansatör tam 8 V’a ulaşamadan boşalmaya, tam 0 V’a inemeden dolmaya başlar.',
      'Kesim frekansı f_c = 1 / (2π · R1 · C1) ≈ 15,9 Hz’tir. Bu frekanstaki sinüsün çıkışı girişin %70,7’sine iner.',
    ],
    design: [
      TAS,
      ['Jeneratör', 'kare, 20 Hz, 4 V tepe + 4 V kayma', '0–8 V arası dalga: elektrolitik kondansatör hiç ters gerilim görmez'],
      ['R1', '1 kΩ', 'Jeneratörü zorlamayan (en çok 8 mA) bir değer'],
      ['C1', '10 µF / 16 V', 'R1 ile gözle ayırt edilebilen 10 ms’lik zaman sabiti; 8 V’un iki katı dayanım'],
    ],
    procedure: [
      'Simüle Et kipinde OSC1’e tıkla: CH1 giriş (kare), CH2 kondansatör gerilimidir. İki dalganın şeklini çiz.',
      'CH2’nin Vmaks ve Vpp değerlerini yaz; en alt değeri Vmaks − Vpp ile bul.',
      'CH2’nin yükselen kenarında, toplam değişimin %63’üne ulaşılan süreyi bölmelerden oku; bu τ’dur.',
      'Jeneratörün frekansını 5 Hz yap: eğriler artık 0 ve 8 V’a tam ulaşır. 100 Hz’te ise çıkış üçgene benzer; Vpp değerini yaz.',
      'Dalga biçimini Sinüs, frekansı 15,9 Hz yap; CH2 Vpp / CH1 Vpp oranını hesapla.',
      'Kare dalgaya ve 20 Hz’e dön, R1’i 2,2 kΩ yap; eğrinin nasıl yavaşladığını gör.',
    ],
    expected: [
      BAS,
      ['CH2 tepeden tepeye (20 Hz kare)', fix(rcSalinim(8, 20, 1050, 10e-6), 2, 'V'), '6,61 V'],
      ['CH2 en yüksek değer (20 Hz kare)', fix(4 + rcSalinim(8, 20, 1050, 10e-6) / 2, 2, 'V'), '7,30 V'],
      ['CH2 tepeden tepeye (100 Hz kare)', fix(rcSalinim(8, 100, 1050, 10e-6), 2, 'V'), '1,79 V'],
      ['Çıkış / giriş oranı (15,9 Hz sinüs)', fix(1 / Math.SQRT2, 3), '0,707'],
    ],
    errors: [
      'R1 ile C1 yer değiştirirse → çıkışta yuvarlak değil sivri dikenler görünür → bu yüksek geçiren süzgeçtir; CH2 kondansatörün üzerinden ölçmeli.',
      'DC kayma 0 yapılırsa → kondansatöre eksi gerilim gelir, elektrolitik zarar görür → kaymayı en az genlik kadar tut ya da kutupsuz kondansatör kullan.',
      'Osiloskobun GND ucu devreye bağlanmazsa → ekranda anlamsız çizgi görünür → GND’yi jeneratörün eksi ucuyla birleştir.',
      'Zaman / bölme çok küçük seçilirse → eğri düz çizgi gibi görünür → 20 Hz için 10 ms / bölme uygundur.',
    ],
    questions: [
      'Kondansatör kare dalganın her yarısında değişimin yüzde kaçını tamamlıyor?',
      'Çıkışın ortalama gerilimi neden frekanstan bağımsız olarak 4 V’tur?',
      'Bu süzgeçle PWM sinyalinden düz gerilim elde etmek için PWM frekansı nasıl seçilir?',
      'C1 1 µF olursa kesim frekansı kaç Hz olur, 20 Hz kare dalga nasıl görünür?',
    ],
    answers: [
      `25 ms / 10,5 ms = 2,38 τ geçer; 1 − e^(−2,38) = ${pct(1 - Math.exp(-0.025 / 0.0105), 0)} tamamlanır.`,
      'Süzgeç doğru gerilimi aynen geçirir. Kare dalganın ortalaması DC kayma olan 4 V’tur; kondansatör bu değerin çevresinde dolup boşalır.',
      `Kesim frekansının çok üstünde seçilir. Örneğin 490 Hz’te 5 V’luk PWM’in dalgalanması yaklaşık ${si(rcSalinim(5, 490, 1000, 10e-6), 'V')} kalır; frekans artırıldıkça azalır.`,
      `f_c = ${fix(fc(1000, 1e-6), 0, 'Hz')} olur. τ yalnız 1 ms’dir; 25 ms’lik yarım periyotta kondansatör hemen dolar ve çıkış köşeleri hafif yuvarlanmış kare görünür.`,
    ],
    extend: [
      'İkinci bir R–C çifti ekleyip iki katlı süzgeç yap; 100 Hz’te çıkışın ne kadar daha küçüldüğünü ölç.',
      'R1 ile C1’in yerini değiştir (kutupsuz 1 µF kullanarak) ve yüksek geçiren süzgecin dikenlerini incele.',
      'Uno’nun D9 PWM çıkışını bu süzgece bağlayıp potansiyometreyle ayarlı düz gerilim üret.',
    ],
  },

  'Bode: RC alçak geçiren filtre': {
    aim: 'RC süzgecin kazancını ve faz kaymasını geniş bir frekans aralığında çizdirmek; kesim frekansını grafikten bulup 1 / (2πRC) ile karşılaştırmak.',
    theory: [
      'Bode grafiği, bir devrenin her frekansı ne kadar geçirdiğini gösterir. Yatay eksen logaritmik frekans, düşey eksen desibel (dB) cinsinden kazançtır: kazanç = 20 · log₁₀(V_çıkış / V_giriş).',
      'RC alçak geçiren süzgeçte kesim frekansı f_c = 1 / (2π · 1 kΩ · 0,1 µF) ≈ 1,59 kHz’tir. Burada kazanç −3 dB, yani çıkış girişin %70,7’sidir.',
      'Kesimin üstünde frekans 10 katına çıkınca kazanç 20 dB düşer; eğim −20 dB / dekattır.',
      'Çıkış girişten geride kalır. Faz kayması düşük frekansta 0°, kesimde −45°, çok yüksek frekansta −90°’ye yaklaşır.',
    ],
    design: [
      TAS,
      ['R1', '1 kΩ', 'Jeneratörün 50 Ω iç direncinden yeterince büyük'],
      ['C1', '0,1 µF seramik', 'Kesimi jeneratörün 5 kHz’lik üst sınırının içinde tutar; kutupsuz olduğu için sinüsle çalışır'],
      ['Giriş', '1 V tepe sinüs', 'Kazanç doğrudan okunabilsin'],
    ],
    procedure: [
      'Simüle Et kipinde OSC1’e tıkla; 1 kHz’te CH1 ve CH2 Vpp değerlerini oku, oranı dB’ye çevir.',
      'Jeneratörün frekansını 100 Hz, sonra 5000 Hz yap ve aynı hesabı yinele; üç noktayı yarı logaritmik kâğıda işaretle.',
      'OSC1’in panelindeki “Frekans taraması (Bode)” düğmesine bas; çizilen eğriyi kendi noktalarınla karşılaştır.',
      'Grafikten kazancın −3 dB’ye düştüğü frekansı ve o noktadaki fazı oku.',
      'C1’i 0,22 µF yap, taramayı yinele: kesim frekansının yaklaşık yarıya indiğini gör.',
      'Eğrinin 2 kHz ile 5 kHz arasındaki eğimini hesapla; dekat başına kaç dB’ye karşılık geldiğini yaz.',
    ],
    expected: [
      BAS,
      ['Kesim frekansı (−3 dB)', `${fix(fc(1000, 0.1e-6) / 1000, 2)} kHz`, '1,58 kHz'],
      ['Kazanç (1 kHz)', fix(db(1000, fc(1000, 0.1e-6)), 2, 'dB'), '−1,45 dB'],
      ['Kazanç (5 kHz)', fix(db(5000, fc(1000, 0.1e-6)), 1, 'dB'), '−10,3 dB'],
      ['Faz kayması (1 kHz)', `${fix((-Math.atan(1000 / fc(1000, 0.1e-6)) * 180) / Math.PI, 1)}°`, '−32,4°'],
    ],
    errors: [
      'CH1 ile CH2 ters bağlanırsa → kazanç artı dB çıkar, eğri yukarı döner → CH1 jeneratör, CH2 kondansatör tarafında olmalı.',
      'Jeneratör kare dalgada bırakılıp elle ölçüm yapılırsa → oranlar tutmaz → kare dalga birçok frekansın toplamıdır; tek frekans için sinüs seç.',
      'CH2 direncin üzerinden ölçülürse → eğri düşük frekansta küçük, yüksekte büyük çıkar → o, yüksek geçiren süzgecin yanıtıdır.',
      'C1 için 0,1 µF yerine 100 µF girilirse → her frekansta çıkış neredeyse sıfır görünür → birimi denetle; 0,1 µF = 100 nF.',
    ],
    questions: [
      '−3 dB neden “yarı güç noktası” diye anılır?',
      'Kesim frekansını 1 kHz yapmak için R1 ne olmalı (C1 = 0,1 µF)?',
      '16 kHz’te kazanç yaklaşık kaç dB olur?',
      'Telefon kulaklığındaki cızırtıyı (tiz) azaltmak için böyle bir süzgecin kesimi nereye konur?',
    ],
    answers: [
      '−3 dB’de gerilim %70,7’ye iner. Güç gerilimin karesiyle orantılı olduğundan 0,707² ≈ 0,5, yani güç yarıya düşer.',
      `R = 1 / (2π · 1 kHz · 0,1 µF) ≈ ${si(1 / (2 * Math.PI * 1000 * 0.1e-6), 'Ω')}; standart 1,6 kΩ kullanılır.`,
      `Kesimin 10 katıdır; −20 · log₁₀(10) ≈ ${fix(db(16000, fc(1000, 0.1e-6)), 0, 'dB')}. Çıkış girişin yaklaşık onda biridir.`,
      'Konuşma ve müziğin ana bölümü 5–8 kHz’in altındadır; kesim 8–10 kHz dolayına konursa cızırtı azalır, ses fazla boğuklaşmaz.',
    ],
    extend: [
      'R1 ile C1’i yer değiştirip yüksek geçiren süzgecin Bode eğrisini çizdir; iki eğrinin kesiştiği noktayı bul.',
      'Bobin (10 mH) ve kondansatörle LC süzgeç kur; eğimin −40 dB / dekat olduğunu gör.',
      'CH2’nin ardına 1 kΩ yük bağla ve kesim frekansı ile düşük frekans kazancının neden değiştiğini açıkla.',
    ],
  },

  'Güneş paneli ile pil şarjı': {
    aim: '1 W’lık güneş paneliyle 3,7 V Li-ion pili Schottky diyot üzerinden doldurmak; ışık şiddetinin şarj akımını nasıl belirlediğini ve diyodun geceleri ne işe yaradığını ölçmek.',
    safety: [
      'Li-ion pil 4,2 V’un üzerine doldurulursa ısınır, şişer ve tutuşabilir. Bu devrede gerilimi kesen bir koruma yoktur; gerçekte mutlaka TP4056 gibi bir şarj modülü kullan.',
      'Pili kısa devre etme, delme, ısıtma ve gözetimsiz şarj etme.',
    ],
    theory: [
      'Güneş paneli bir akım kaynağı gibi davranır: verdiği akım ışık şiddetiyle neredeyse doğru orantılıdır. Bu panel tam güneşte (1000 W/m²) yaklaşık 208 mA verebilir.',
      'Panelin gerilimini bağlı olduğu pil belirler. Pil 3,4 V iken panel, diyot düşümüyle birlikte yaklaşık 3,8 V’ta çalışır; 6 V’luk etiketine ulaşmaz.',
      'D1 (1N5819) Schottky diyottur: üzerinde sıradan diyodun 0,7 V’u yerine yaklaşık 0,35 V kalır, daha az güç boşa gider.',
      'Hava kararınca panel gerilimi pilin altına iner. D1 olmasaydı pil panel üzerinden boşalırdı; diyot bu geri akımı keser.',
    ],
    design: [
      TAS,
      ['Panel', '6 V, 1 W', 'Pil geriliminin ve diyot düşümünün üstünde kalan en yakın standart panel'],
      ['D1', '1N5819 Schottky', 'Düşük gerilim kaybı ve 1 A akım taşıma'],
      ['Pil', '3,7 V, 3000 mAh, %40 dolu', '164 mA’lik akım kapasitenin yaklaşık yirmide biridir; pil için çok yumuşak bir şarj'],
    ],
    procedure: [
      'Simüle Et kipinde A1’in gösterdiği şarj akımını ve MM1’deki pil gerilimini yaz (ışık 800 W/m²).',
      'PV1’e tıkla; Güneş ışığını 1000, 400, 200 ve 100 W/m² yap. Her birinde akımı yaz ve akım–ışık grafiğini çiz.',
      'D1’e tıklayıp üzerindeki gerilimi 800 ve 100 W/m²’de karşılaştır.',
      'Panelin gerilimiyle akımını çarpıp verdiği gücü bul; 1 W’lık etiketle karşılaştır.',
      'Işığı 0 yap: A1’in neredeyse sıfır gösterdiğini doğrula. Diyodun görevini bu ölçümle açıkla.',
      'V1’e tıklayıp pilin doluluk yüzdesini oku; simülasyon hızını 1000× yaparak arttığını izle, sonra 1×’e dön.',
    ],
    expected: [
      BAS,
      ['Şarj akımı (800 W/m²)', si(iPanel(800), 'A'), '164 mA'],
      ['Şarj akımı (400 W/m²)', si(iPanel(400), 'A'), '81,1 mA'],
      ['Pil gerilimi (800 W/m²)', fix(3.7 * (0.86 + 0.14 * 0.4) + iPanel(800) * 0.09 * (1 + 3 * 0.6), 2, 'V'), '3,43 V'],
      ['Panelin verdiği güç (800 W/m²)', si((3.43 + 0.37) * iPanel(800), 'W'), '625 mW'],
      ['Gece (0 W/m²) akım', 'yok denecek kadar az', 'yok denecek kadar az'],
    ],
    errors: [
      'D1 ters takılırsa → güneşte bile A1 sıfır gösterir → çizgili ucu (katot) pile bakmalı.',
      'D1 yerine düz tel kullanılırsa → gündüz çalışır, gece pil panelden boşalır → diyodu geri koy.',
      'Ampermetre panele paralel bağlanırsa → panel kısa devre olur, pil dolmaz → ampermetre akım yolunun içine, seri girmelidir.',
      'Panel camın arkasına ya da gölgeye konursa (gerçek devrede) → akım birkaç kat düşer → tek hücrenin gölgelenmesi bile bütün paneli kısar; açıyı güneşe dik ayarla.',
    ],
    questions: [
      'Pil %40’tan %100’e bu akımla yaklaşık kaç saatte dolar?',
      'Panel neden etiketindeki 1 W’ı vermiyor?',
      'Sıradan 1N4007 kullanılsaydı şarj akımı mı, panel gerilimi mi değişirdi?',
      'Güneş yarıya inince pil gerilimi neden yarıya inmez?',
    ],
    answers: [
      `Eksik kapasite 3000 · 0,6 = 1800 mAh; 1800 / 164 ≈ ${fix(1800 / 164, 0, 'saat')}. Gerçekte ışık gün boyu değişir ve kayıplar vardır, süre uzar.`,
      'Güç gerilim × akımdır. Pil paneli 3,8 V’a çektiği için panel en verimli noktasında (yaklaşık 5 V) çalışamaz; bunu MPPT’li şarj devreleri düzeltir.',
      'Akım neredeyse aynı kalırdı, çünkü panel akım kaynağıdır. Panel gerilimi ise yaklaşık 0,3–0,4 V yükselir ve fazlası diyotta ısıya dönüşürdü.',
      'Pil gerilimini doluluğu belirler; şarj akımı yalnız iç direncindeki küçük düşümü değiştirir. Akım yarıya inerken gerilim birkaç yüzde volt oynar.',
    ],
    extend: [
      'TP4056 şarj modülü ekle; pil dolduğunda akımın kendiliğinden kesildiğini gör.',
      'Panelin yanına LDR koyup Uno ile ışığı ve INA219 ile akımı kaydeden bir güneş günlüğü yap.',
      'İki paneli önce seri, sonra paralel bağla; hangisinde şarj akımının iki katına çıktığını ölç ve açıkla.',
    ],
  },

  'Pilin iç direncini ölç': {
    aim: 'Pilin gerilimini önce boşta sonra yük altında ölçüp iç direncini hesaplamak; “dolu görünen” pilin neden zayıf kalabildiğini anlamak.',
    theory: [
      'Gerçek pil, sabit bir gerilim kaynağı ile ona seri görünmez bir dirençten oluşuyor gibi davranır. Bu dirence iç direnç (r) denir.',
      'Anahtar açıkken akım yoktur, multimetre pilin elektromotor kuvvetini (E, boştaki gerilim) gösterir.',
      'Anahtar kapanınca akım iç dirençten de geçer ve içeride I · r kadar gerilim kaybolur: V = E − I · r.',
      'İki ölçüm yeter: r = (E − V) / I.',
      'Pil yaşlandıkça ya da soğudukça iç direnci büyür; boşta 9 V gösterse bile yük bağlanınca gerilimi çöker.',
    ],
    design: [
      TAS,
      ['Yük direnci R1', '47 Ω, 2 W', 'Yaklaşık 0,19 A çeker: gerilim düşümü rahat ölçülür. Isısı 1,6 W olduğundan 2 W’lık direnç seçildi'],
      ['Ampermetre', 'seri', 'Yük akımını doğrudan okumak için; kendi direnci çok küçüktür'],
      ['Multimetre', 'pile paralel, V ⎓', 'Pilin uç gerilimini yüklü ve yüksüz ölçmek için'],
    ],
    procedure: [
      'Simüle Et kipinde S1 açıkken MM1’in gösterdiği gerilimi E olarak yaz.',
      'S1’e tıklayıp kapat; MM1’deki gerilimi V, A1’deki akımı I olarak yaz.',
      'r = (E − V) / I hesabını yap ve V1’in Özellikler’deki İç direnç değeriyle karşılaştır.',
      'R1’e tıklayıp gücünü oku; 2 W’lık direncin yeterli olduğunu doğrula. Ölçümden sonra S1’i aç.',
      'R1’i 100 Ω yapıp ölçümü yinele. Akım değişse de bulduğun r’nin aynı kaldığını göster.',
      'V1’in İç direnç değerini 10 Ω yap (yaşlı pil) ve 47 Ω yükte gerilimin nereye indiğini yaz.',
    ],
    expected: [
      BAS,
      ['Boştaki gerilim E', fix(9, 2, 'V'), '9,00 V'],
      ['Yüklü gerilim V (47 Ω)', fix((9 * 47) / 48.5, 2, 'V'), '8,72 V'],
      ['Yük akımı I (47 Ω)', si(9 / 48.5, 'A'), '186 mA'],
      ['Ölçümden çıkan iç direnç r', fix((9 - (9 * 47) / 48.5) / (9 / 48.5), 2, 'Ω'), '1,50 Ω'],
    ],
    errors: [
      'Multimetre A kademesinde pile paralel bağlanırsa → pil kısa devre olur, multimetrenin sigortası atar → gerilim ölçerken V ⎓ kademesini seç.',
      'Yük olarak ¼ W’lık direnç kullanılırsa → 1,6 W ile saniyeler içinde yanar → en az 2 W’lık direnç al.',
      'S1 uzun süre kapalı bırakılırsa → pil boşalır ve ısınır, ölçüm kayar → ölçümü birkaç saniyede bitir.',
      'Boştaki gerilim yük bağlıyken yazılırsa → r sıfır çıkar → E için anahtarın açık olduğundan emin ol.',
    ],
    questions: [
      'Bu pil kısa devre edilirse kaç amper akar?',
      'İç direnci 10 Ω’a çıkmış aynı pil 47 Ω yükte kaç volt verir?',
      'Yük direnci iç dirence eşit olsaydı pil gücünün yüzde kaçı yüke giderdi?',
      'Araç aküsünün iç direnci neden miliohm düzeyinde olmak zorundadır?',
    ],
    answers: [
      `I = 9 / 1,5 = ${fix(9 / 1.5, 0, 'A')} (kuramsal). Pilin içinde ${fix(81 / 1.5, 0, 'W')} ısı çıkar; bu yüzden pil asla kısa devre edilmez.`,
      `9 · 47 / 57 = ${fix((9 * 47) / 57, 2, 'V')}. Boşta hâlâ 9 V gösterdiği için ancak yük altında ölçünce zayıf olduğu anlaşılır.`,
      'Yarısı. Yük en büyük gücü bu durumda alır ama gücün öteki yarısı pilin içinde ısıya gider; verim %50’dir.',
      'Marş motoru yüzlerce amper çeker. 200 A’de 10 mΩ’luk iç direnç bile 2 V düşürür; daha büyüğü motoru çeviremez.',
    ],
    extend: [
      'V1’de Gerçekçi boşalma’yı aç; simülasyonu hızlandırıp pil boşaldıkça iç direncin nasıl büyüdüğünü ölç.',
      'İki pili paralel bağlayıp eşdeğer iç direncin yarıya indiğini göster.',
      'Aynı ölçümü Li-ion 18650 ve CR2032 modelleriyle yap, sonuçları tabloda karşılaştır.',
    ],
  },
};

const olcum2 = {
  'LED akım–gerilim ölçümü': {
    aim: 'LED’in akımını ve gerilimini birlikte ölçüp karakteristik eğrisini çizmek; LED’in neden dirençten farklı davrandığını ve neden seri dirençsiz bağlanamadığını görmek.',
    theory: [
      'Bir dirençte gerilim iki katına çıkınca akım da iki katına çıkar. LED böyle davranmaz: belirli bir gerilime kadar neredeyse hiç akım geçirmez, sonra akım çok hızlı büyür.',
      'Eğri üsteldir: bu kırmızı LED’de akım 10 katına çıkınca gerilim yalnız yaklaşık 0,12 V artar. Bu yüzden LED gerilimi 1,7–1,9 V arasında neredeyse sabit görünür.',
      'POT1’in yalnız iki ucu (uç ve orta) kullanıldığı için ayarlı seri direnç gibi çalışır. Akım: I = (9 − V_LED) / (220 Ω + pot direnci).',
      'R1 (220 Ω) pot sıfıra getirildiğinde bile akımı yaklaşık 32 mA ile sınırlar; LED’i yanmaktan korur.',
      'Ampermetre akım yoluna seri, voltmetre LED’in iki ucuna paralel bağlıdır.',
    ],
    design: [
      TAS,
      ['R1', '220 Ω', 'Pot 0’dayken akım LED’in kısa süre dayanabileceği düzeyde kalsın'],
      ['POT1', '10 kΩ', 'Akımı 0,7 mA ile 32 mA arasında gezdirebilmek için'],
      ['Kaynak', '9 V', 'LED geriliminin çok üstünde; akım dirençlerle rahat ayarlanır'],
    ],
    procedure: [
      'Simüle Et kipinde POT1 Konum değeri %10 iken A1’deki akımı ve VM1’deki gerilimi yaz.',
      'POT1’i %100, %50, %20, %5 ve %2 yap; her birinde akım–gerilim çiftini tabloya ekle.',
      'Gerilimi yatay, akımı düşey eksene koyarak eğriyi çiz. 1,7 V’tan önce ve sonra eğimi karşılaştır.',
      'POT1’i kısa süre %0 yap: akım 20 mA’lik sürekli sınırı aşar. Değeri yaz ve hemen %10’a dön.',
      'LED1’in rengini mavi yap, %10 konumunda ölçümü yinele; gerilimin yaklaşık 3 V’a çıktığını gör.',
      'Her noktada V / I oranını hesapla. Sonucun sabit çıkmaması, LED’in Ohm yasasına uymadığını gösterir.',
    ],
    expected: [
      BAS,
      ['LED akımı (POT1 %10)', si(iLed(0.1), 'A'), '5,87 mA'],
      ['LED gerilimi (POT1 %10)', fix(vLed(VF.red, iLed(0.1)), 2, 'V'), '1,84 V'],
      ['LED akımı (POT1 %50)', si(iLed(0.5), 'A'), '1,39 mA'],
      ['LED gerilimi (POT1 %50)', fix(vLed(VF.red, iLed(0.5)), 2, 'V'), '1,76 V'],
      ['LED akımı (POT1 %0)', si(iLed(0), 'A'), '32,1 mA'],
    ],
    errors: [
      'Ampermetre LED’e paralel bağlanırsa → LED söner, bütün akım ampermetreden geçer → ampermetreyi devreyi açıp araya, seri koy.',
      'Voltmetre seri bağlanırsa → LED yanmaz, voltmetre 9 V’a yakın gösterir → voltmetre LED’in iki ucuna paralel olmalı.',
      'R1 çıkarılıp pot 0’a getirilirse → LED anında yanar (Özellikler’de “yandı”) → R1’i yerinden çıkarma; yandıysa “LED’i değiştir” düğmesini kullan.',
      'LED ters takılırsa → A1 sıfır, VM1 yaklaşık −9 V gösterir → uzun bacak (anot) artı tarafa gelmeli.',
    ],
    questions: [
      'Akım 1,39 mA’den 5,87 mA’e, yani dört katına çıkınca gerilim ne kadar arttı?',
      'LED neden doğrudan 1,9 V’luk bir kaynağa bağlanarak güvenle çalıştırılmaz?',
      '9 V’ta kırmızı LED’i 10 mA ile yakmak için toplam seri direnç kaç ohm olmalı?',
      'Bu ölçümde pot neden ucuna bağlı iki telle, üç telle değil kullanıldı?',
    ],
    answers: [
      'Yalnız 1,84 − 1,76 = 0,08 V. Dirençte olsaydı gerilim de dört katına çıkardı.',
      'Eğri çok dik olduğu için gerilimdeki 0,1 V’luk oynama ya da ısınma akımı birkaç katına çıkarır. Akımı seri dirençle belirlemek hem kararlı hem güvenlidir.',
      `(9 − ${fix(vLed(VF.red, 0.01), 2)}) / 10 mA ≈ ${fix((9 - vLed(VF.red, 0.01)) / 0.01, 0, 'Ω')}; standart 680 ya da 750 Ω seçilir.`,
      'Burada amaç gerilim bölmek değil akımı ayarlamaktır; iki uç kullanılınca pot değişken bir seri direnç (reosta) olur. Üç uçlu bölücü bağlantıda akım pot konumuna daha karmaşık bağlı olurdu.',
    ],
    extend: [
      'Ölçümü yeşil, sarı ve beyaz LED’le yinele, dört eğriyi aynı grafikte çiz.',
      'LED’in yerine 1N4007 koyup sıradan diyodun eğrisiyle karşılaştır.',
      'Uno ile PWM + RC süzgeç kullanıp gerilimi kendi kendine artıran, sonucu seri porta yazan otomatik bir eğri çizici yap.',
    ],
  },

  'AC gerilim: tepe, tepe-tepe ve RMS': {
    aim: 'Aynı sinüs gerilimini osiloskopla ve multimetreyle ölçüp tepe, tepeden tepeye ve etkin (RMS) değer arasındaki farkı öğrenmek.',
    safety: [
      'Bu föyde kaynak 5 V’luk sinyal jeneratörüdür. Multimetreyi prize sokarak ölçüm yapma; şebeke ölçümü yetkili kişinin, CAT sınıfı uygun aletle yapacağı iştir.',
    ],
    theory: [
      'Alternatif gerilim sürekli değişir. Osiloskop dalganın tamamını gösterir: tepe değer sıfırdan en yükseğe, tepeden tepeye değer en alttan en üste ölçülür ve sinüste tepenin iki katıdır.',
      'Etkin (RMS) değer, aynı dirençte aynı ısıyı üreten doğru gerilimdir. Sinüste V_RMS = V_tepe / √2’dir.',
      'Multimetrenin V ∿ kademesi RMS değeri gösterir. Prizdeki “230 V” da etkin değerdir; tepesi yaklaşık 325 V’tur.',
      'RMS ile tepe arasındaki oran dalga biçimine bağlıdır: karede tepe değerin kendisi, üçgende tepe / √3.',
      'Jeneratörün 50 Ω iç direnci 10 kΩ’luk yükle bölünür; bu yüzden 5 V yerine 4,98 V ölçülür.',
    ],
    design: [
      TAS,
      ['Jeneratör', 'sinüs, 50 Hz, 5 V tepe', 'Şebeke frekansında ama güvenli gerilimde'],
      ['R1', '10 kΩ', 'Kaynağı yüklemeyecek kadar büyük; iç direnç kaybı yalnız %0,5'],
      ['Zaman / bölme', '5 ms', 'Ekrana 50 ms, yani iki buçuk tam dalga sığar'],
    ],
    procedure: [
      'Simüle Et kipinde OSC1’e tıkla; “Vpp / Vmaks” göstergesinden iki değeri yaz.',
      'MM1’in V ∿ kademesinde gösterdiği değeri yaz.',
      'Vmaks / √2 hesabını yap; multimetreyle karşılaştır.',
      'Jeneratörün dalgasını Kare, sonra Üçgen yap. Tepe değer değişmezken multimetrenin gösterdiği RMS değerlerini yaz.',
      'Sinüse dön; MM1’i V ⎓ kademesine al ve neden sıfıra yakın gösterdiğini açıkla.',
      'DC kaymayı 2 V yap; V ⎓ ve V ∿ kademelerinin ayrı ayrı ne gösterdiğini kaydet.',
    ],
    expected: [
      BAS,
      ['Tepe değer (sinüs)', fix((5 * 10000) / 10050, 2, 'V'), '4,97 V'],
      ['Tepeden tepeye değer (sinüs)', fix((10 * 10000) / 10050, 2, 'V'), '9,95 V'],
      ['RMS değer (sinüs)', fix((5 * 10000) / 10050 / Math.SQRT2, 2, 'V'), '3,53 V'],
      ['RMS değer (kare)', fix((5 * 10000) / 10050, 2, 'V'), '4,97 V'],
      ['RMS değer (üçgen)', fix((5 * 10000) / 10050 / Math.sqrt(3), 2, 'V'), '2,87 V'],
    ],
    errors: [
      'Multimetre V ⎓ kademesinde bırakılırsa → sinüste 0 V’a yakın gösterir → bu kademe ortalamayı ölçer; V ∿’ye geç.',
      'Vpp tepe değer sanılırsa → bulduğun RMS gerçeğin iki katı çıkar → önce Vpp’yi 2’ye böl.',
      'Osiloskop probu ×10, ekran ×1 ayarlıysa (gerçek ölçümde) → değerler 10 kat küçük okunur → prob ve kanal ayarını eşleştir.',
      'Ucuz multimetreyle kare ya da üçgen dalga ölçülürse (gerçek ölçümde) → sonuç yanlış çıkar → böyle aletler yalnız sinüs varsayar; “True RMS” yazan alet kullan.',
    ],
    questions: [
      'Prizdeki 230 V’un tepeden tepeye değeri kaç volttur?',
      'Kare dalganın RMS değeri neden tepe değerine eşit?',
      '3,53 V RMS’lik sinüs 10 kΩ dirençte kaç miliwatt ısı üretir? Tepe değer kullanılırsa sonuç kaç kat yanlış olur?',
      '2 V DC kayma eklenince toplam RMS neden 5,5 V değil de yaklaşık 4,05 V olur?',
    ],
    answers: [
      `230 · √2 = ${fix(230 * Math.SQRT2, 0, 'V')} tepe, bunun iki katı ${fix(460 * Math.SQRT2, 0, 'V')} tepeden tepeyedir. Yalıtım bu tepe değere göre seçilir.`,
      'Kare dalga her an ya +5 V ya −5 V’tur; karesi hep 25’tir. Isı bakımından 5 V’luk pilden farkı yoktur.',
      `P = 3,53² / 10.000 ≈ ${si(3.518 ** 2 / 1e4, 'W')}. Tepe değerle hesaplanırsa iki kat büyük çıkar, çünkü (√2)² = 2’dir.`,
      `RMS değerler doğrudan toplanmaz, kareleri toplanır: √(3,52² + 1,99²) = ${fix(Math.hypot(3.518, 1.99), 2, 'V')}.`,
    ],
    extend: [
      'Jeneratörü 2,5 V genlik, 2,5 V DC kayma ve %25 görev oranlı kareye al (0–5 V PWM). RMS değerini 5 · √0,25 ile hesapla, V ∿ kademesinde doğrula.',
      'Jeneratörün ardına köprü doğrultucu ekle; doğrultulmuş dalganın RMS değerinin değişip değişmediğini incele.',
      'Uno’nun A0 girişiyle (1–2 kΩ bölücü ve 2,5 V kaydırma) örnek alıp RMS hesaplayan bir voltmetre yaz.',
    ],
  },

  'Yarım dalga doğrultma (osiloskop)': {
    aim: 'Tek diyotla alternatif gerilimin yalnız artı yarısını geçirmek; giriş ve çıkış dalgalarını osiloskopta üst üste görüp diyot kaybını ölçmek.',
    theory: [
      'Diyot akımı tek yönde geçirir. Girişin artı yarısında iletir, eksi yarısında keser; çıkışta yalnız tümsekler kalır.',
      'İletirken diyodun üzerinde birkaç miliamperde yaklaşık 0,6 V kalır. Çıkışın tepesi bu yüzden girişinkinden alçaktır.',
      'Jeneratörün 50 Ω iç direnci akım geçerken gerilim düşürür. Artı yarıda giriş tepesi 6 V’tan 5,74 V’a iner, akım geçmeyen eksi yarıda tam −6 V kalır.',
      'Çıkışın frekansı girişle aynıdır (50 Hz); köprü doğrultucuda ise iki katı olur.',
      'Süzülmemiş yarım dalganın ortalaması yaklaşık V_tepe / π’dir; tepe değerin üçte birinden azdır.',
    ],
    design: [
      TAS,
      ['Jeneratör', 'sinüs, 50 Hz, 6 V tepe', 'Şebeke frekansında ama güvenli; 0,6 V’luk diyot kaybı rahat görülür'],
      ['D1', '1N4007', '1 A ve 1000 V dayanımlı yaygın doğrultucu diyot'],
      ['R1', '1 kΩ', 'Yaklaşık 5 mA’lik yük: diyot iletimde kalır, jeneratör zorlanmaz'],
    ],
    procedure: [
      'Simüle Et kipinde OSC1’e tıkla: CH1 giriş, CH2 çıkıştır. İki dalgayı aynı eksende çiz.',
      'CH1 ve CH2’nin Vmaks değerlerini yaz; farkları diyodun iletim gerilimidir.',
      'CH1’in en alt değerini Vmaks − Vpp ile bul ve üst tepeyle neden eşit olmadığını açıkla.',
      'Jeneratörün genliğini 1 V yap: çıkışta ancak küçük bir tümsek kaldığını gör. Diyot kaybının küçük sinyallerde neden önemli olduğunu yaz.',
      'Genliği 6 V’a döndür, D1’in iki ucundaki kabloları yer değiştir; çıkışın eksi yarıları gösterdiğini gör.',
      'D1’i düzelt, R1’e paralel 100 µF’lık elektrolitik (+ ucu diyot tarafında) ekle ve çıkışın düzleştiğini izle.',
    ],
    expected: [
      BAS,
      ['Çıkışın tepe değeri (CH2)', fix(((6 - 0.6) * 1000) / 1050, 2, 'V'), '5,17 V'],
      ['Girişin artı tepesi (CH1)', fix(6 - ((6 - 0.6) / 1050) * 50, 2, 'V'), '5,74 V'],
      ['Girişin eksi tepesi (CH1)', fix(-6, 2, 'V'), '−6,00 V'],
      ['Tepede diyodun gerilimi', si(0.6, 'V'), '575 mV'],
      ['Çıkışın frekansı', fix(50, 0, 'Hz'), '50 Hz'],
    ],
    errors: [
      'Diyot ters takılırsa → çıkışta artı yerine eksi tümsekler görünür → çizgili uç (katot) yük tarafına gelmeli.',
      'Eklenen elektrolitik ters bağlanırsa → kondansatör ısınır ve patlayabilir → + ucunu diyodun katoduna, − ucunu GND’ye koy.',
      'CH2, diyodun giriş tarafına bağlanırsa → iki kanal aynı görünür → CH2’yi diyot ile R1’in birleştiği noktaya al.',
      'Yük direnci hiç bağlanmazsa → çıkış düzgün sıfıra inmez, gerilim asılı kalır → R1’i çıkış ile GND arasına tak.',
    ],
    questions: [
      '6 V’luk girişte diyot kaybı tepenin yüzde kaçıdır? 1 V’luk girişte?',
      'Kondansatörsüz çıkışın ortalama değeri yaklaşık kaç volttur?',
      'D1 eksi yarıda en çok kaç voltluk ters gerilime dayanmalıdır? Kondansatör eklenince bu neden iki katına yaklaşır?',
      'Telefon şarj cihazlarında neden yarım dalga değil köprü doğrultucu kullanılır?',
    ],
    answers: [
      `0,57 / 6 ≈ ${pct(0.57 / 6, 0)}. 1 V’ta kayıp yarıyı aşar; küçük sinyallerde Schottky diyot ya da işlemsel yükselteçli doğrultucu gerekir.`,
      `5,17 / π ≈ ${fix(5.17 / Math.PI, 2, 'V')}. Diyot ancak giriş 0,5 V’u geçince ilettiği için ölçülen değer bundan biraz düşüktür.`,
      'Kondansatörsüz 6 V. Kondansatör çıkışı artı tepede (yaklaşık 5,2 V) tutarken giriş −6 V’a iner; diyodun uçlarında yaklaşık 11 V toplanır.',
      'Köprü iki yarıyı da kullanır: aynı kondansatörle dalgalanma yarıya iner ve trafo daha verimli çalışır. Yarım dalga yalnız çok küçük yüklerde yeterlidir.',
    ],
    extend: [
      'D1’i 1N5819 Schottky ile değiştirip tepe kaybını karşılaştır.',
      'Köprü modülü ekle ve aynı kondansatörle dalgalanmayı ölç.',
      'İki diyot ve iki kondansatörle gerilim katlayıcı kur; 6 V tepeden yaklaşık 11 V doğru gerilim elde et.',
    ],
  },

  'Multimetreyle eşdeğer direnç': {
    aim: 'Seri ve paralel bağlı üç direncin eşdeğerini önce hesaplayıp sonra multimetrenin Ω kademesiyle ölçerek doğrulamak.',
    theory: [
      'Seri bağlı dirençlerin üzerinden aynı akım geçer ve dirençler doğrudan toplanır: R = R₁ + R₂.',
      'Paralel bağlı dirençlerde akım kollara ayrılır. Eşdeğer her zaman en küçük dirençten küçüktür: R = R₂ · R₃ / (R₂ + R₃).',
      'Eşit iki direnç paralel bağlanınca eşdeğer yarıya iner: 2,2 kΩ ∥ 2,2 kΩ = 1,1 kΩ.',
      'Multimetre Ω kademesinde kendi küçük pilinden bilinen bir akım geçirir ve gerilimi ölçer. Bu yüzden devrede başka kaynak bulunmamalıdır.',
    ],
    design: [
      TAS,
      ['R1', '1 kΩ', 'Seri kol'],
      ['R2, R3', '2,2 kΩ + 2,2 kΩ', 'Eşit seçildi: paralel eşdeğeri akıldan 1,1 kΩ bulunur'],
      ['Kaynak', 'yok', 'Direnç, enerjisiz devrede ölçülür'],
    ],
    procedure: [
      'Önce R2 ile R3’ün paralel eşdeğerini, sonra R1 eklenince toplamı hesapla ve yaz.',
      'Simüle Et kipinde MM1’e tıkla; Ω kademesinde gösterdiği değeri oku ve hesabınla karşılaştır.',
      'R3’e tıkla ve Sil ile kaldır: yalnız R1 + R2 kalır. Yeni değeri yaz, sonra Ctrl+Z ile geri al.',
      'MM1’in bir ucunu R1’in öteki yanına taşıyarak yalnız paralel çifti ölç.',
      'R3’ü 10 kΩ yap; eşdeğerin R2’den küçük ama ona yakın çıktığını hesapla ve ölç.',
      'MM1’i Süreklilik kademesine al; bu dirençlerde neden ötmediğini, bir telde neden öteceğini açıkla.',
    ],
    expected: [
      BAS,
      ['Eşdeğer direnç (R1 + R2 ∥ R3)', si(1000 + (2200 * 2200) / 4400, 'Ω'), '2,10 kΩ'],
      ['Eşdeğer direnç (R3 sökülmüş)', si(1000 + 2200, 'Ω'), '3,20 kΩ'],
      ['Eşdeğer direnç (R3 = 10 kΩ)', si(1000 + (2200 * 10000) / 12200, 'Ω'), '2,80 kΩ'],
    ],
    errors: [
      'Direnç, enerjili devrede ölçülürse → multimetre saçma değer gösterir ya da sigortası atar → önce pili sök, kondansatörleri boşalt.',
      'Gerçek ölçümde dirence iki elle dokunulursa → büyük dirençler küçük okunur → parmaklar arası direnç paralel eklenir; tek elle tut ya da timsah klips kullan.',
      'Devredeki tek direnç sökülmeden ölçülürse → değer etiketten küçük çıkar → öteki parçalar paralel kalır; bir bacağını kaldırıp ölç.',
      'Multimetre A kademesinde bırakılırsa → direnç okunmaz → kademe düğmesini Ω’a getir, uçları birbirine değdirip 0 Ω’u denetle.',
    ],
    questions: [
      'R1, R2 ve R3 üçü de paralel bağlansa eşdeğer kaç ohm olurdu?',
      'Elinde yalnız 1 kΩ dirençler var. 1,5 kΩ’u en az kaç dirençle elde edersin?',
      'Paralel kola yeni bir direnç eklenince eşdeğer neden hep azalır?',
      '%5 toleranslı dirençlerle 2,1 kΩ’luk eşdeğer hangi aralıkta okunabilir?',
    ],
    answers: [
      `1 / (1/1000 + 1/2200 + 1/2200) ≈ ${fix(1 / (1 / 1000 + 2 / 2200), 0, 'Ω')}; en küçük direnç olan 1 kΩ’dan küçüktür.`,
      'Üç dirençle: ikisi paralel 500 Ω eder, biri seri eklenince 1,5 kΩ olur.',
      'Yeni kol akıma ek bir yol açar. Aynı gerilimde toplam akım arttığı için oran olarak direnç düşer.',
      `Hepsi aynı yönde saparsa ±%5: ${si(2100 * 0.95, 'Ω', 4)} ile ${si(2100 * 1.05, 'Ω', 4)} arasında.`,
    ],
    extend: [
      'Ayarlar’daki Parça toleransları seçeneğini açıp ölçümü yinele; hesapla ölçüm arasındaki farkı yüzde olarak bul.',
      'Beş dirençle bir merdiven kur, eşdeğerini adım adım hesapla ve multimetreyle doğrula.',
      'Üçgen bağlı üç direncin iki ucu arasını ölç; yıldız eşdeğerine dönüştürerek doğrula.',
    ],
  },

  'Ohm yasasıyla etiketsiz direnci bulma': {
    aim: 'Renk bantları okunmayan bir direncin değerini, üzerindeki gerilimi ve içinden geçen akımı ölçüp Ohm yasasıyla hesaplamak.',
    theory: [
      'Ohm yasası: R = V / I. Bir dirençte gerilimin akıma oranı, gerilim ne olursa olsun aynıdır.',
      'Ampermetre dirence seri bağlıdır ve akımı ölçer; voltmetre dirence paralel bağlıdır ve yalnız onun gerilimini ölçer.',
      'Birkaç farklı gerilimde ölçüp ortalama almak, tek ölçümdeki okuma hatasını küçültür.',
      'Direnç ısınır: P = V · I. Gerilim iki katına çıkınca güç dört katına çıkar; bu yüzden 12 V ölçümünde ½ W’lık direnç kullanılır.',
    ],
    design: [
      TAS,
      ['Kaynak', '6 V (0–30 V ayarlı)', 'Akım milliamper düzeyinde kalsın, direnç ısınmasın'],
      ['Rx', '½ W', '12 V’a kadar 0,31 W ile güvenle ölçülebilsin'],
      ['S1', 'anahtar', 'Bağlantı kurarken devreyi enerjisiz tutmak için'],
    ],
    procedure: [
      'Rx’e tıklamadan (değeri Özellikler’de yazar) Simüle Et kipine geç; VM1’deki gerilimi ve A1’deki akımı yaz.',
      'R = V / I hesabını yap.',
      'PS1’in gerilimini 3 V, 9 V ve 12 V yap; her birinde V ve I değerlerini tabloya ekle.',
      'Dört noktayı V–I grafiğine işaretle. Noktaların başlangıçtan geçen bir doğru oluşturduğunu gör; eğimi dirençtir.',
      'Dört sonucun ortalamasını alıp en yakın standart dirençle (E24 dizisi) eşleştir.',
      'Şimdi Rx’e tıklayıp gerçek değeri ve 12 V’taki gücü oku; hatanı yüzde olarak hesapla.',
    ],
    expected: [
      BAS,
      ['Akım (6 V)', si(6 / 470, 'A'), '12,8 mA'],
      ['Akım (12 V)', si(12 / 470, 'A'), '25,5 mA'],
      ['Ölçümden çıkan direnç V / I', si(470, 'Ω'), '470 Ω'],
      ['Rx’te ısıya giden güç (12 V)', si(144 / 470, 'W'), '306 mW'],
    ],
    errors: [
      'Ampermetre dirence paralel bağlanırsa → kaynak kısa devre olur, çok büyük akım akar → ampermetreyi her zaman seri bağla.',
      'Voltmetre kaynağın uçlarına değil anahtarın arkasına bağlanırsa → S1 açıkken bile gerilim okunur ve karışıklık olur → voltmetreyi doğrudan Rx’in uçlarına koy.',
      'mA değeri amper sanılıp hesap yapılırsa → direnç 1000 kat küçük (0,47 Ω) çıkar → akımı önce ampere çevir: 12,8 mA = 0,0128 A.',
      '¼ W’lık direnç 12 V’ta uzun süre bırakılırsa → kararır ve değeri kayar → 0,31 W, ¼ W’ı aşar; ½ W kullan ya da gerilimi düşür.',
    ],
    questions: [
      'Rx’in renk bantları (4 bantlı, %5) nasıl olmalıydı?',
      'Voltmetrenin iç direnci 10 MΩ. 470 Ω’luk dirence paralel gelmesi ölçümü ne kadar bozar?',
      'Bu yöntem bir ampulün direncini ölçmek için kullanılırsa neden her gerilimde farklı sonuç çıkar?',
      '¼ W’lık 470 Ω dirence en çok kaç volt verilebilir?',
    ],
    answers: [
      'Sarı (4), mor (7), kahverengi (×10), altın (±%5): 47 × 10 = 470 Ω.',
      'Paralel eşdeğer 469,98 Ω olur; hata on binde birin altındadır. Megaohm düzeyindeki dirençlerde ise aynı voltmetre belirgin hata yapar.',
      'Ampulün teli ısındıkça direnci artar; soğukken ölçülen değer çalışırkenkinin onda biri kadar olabilir. Ohm yasası her an geçerlidir ama R sabit değildir.',
      `V = √(P · R) = √(0,25 · 470) ≈ ${fix(Math.sqrt(0.25 * 470), 1, 'V')}. Pratikte bunun yarısı güçte, yani 7–8 V’ta kalınır.`,
    ],
    extend: [
      'Rx’in değerini bir arkadaşın gizlice değiştirsin; sen ölçerek bul ve en yakın E24 değerini söyle.',
      'Rx yerine LED + 470 Ω koyup V–I grafiğinin neden doğru olmadığını göster.',
      'Uno, bilinen 1 kΩ direnç ve A0 ile gerilim bölücüden direnç hesaplayan bir ohmmetre yaz.',
    ],
  },

  '555 frekansını osiloskopla ölçme': {
    aim: '555’li kararsız devrenin çıkışını ve kondansatör gerilimini osiloskopta birlikte görmek; ekrandaki bölmeleri sayarak frekansı ve görev oranını ölçmek.',
    theory: [
      'Osiloskop ekranında yatay eksen zamandır. Bir tam dalganın kapladığı bölme sayısını “Zaman / bölme” ile çarpınca periyot bulunur; f = 1 / T.',
      'CH1 OUT pinindeki kare dalgayı, CH2 C1’in gerilimini gösterir. OUT yüksekken C1 dolar, düşükken boşalır; iki eğrinin köşeleri aynı anda oluşur.',
      'C1’in gerilimi beslemenin 1/3’ü (3 V) ile 2/3’ü (6 V) arasında gidip gelir.',
      'Hesap: f = 1,44 / ((R1 + 2·R2) · C1) = 1,44 / (21 kΩ · 1 µF) ≈ 69 Hz; görev oranı = (R1 + R2) / (R1 + 2·R2) ≈ %52.',
    ],
    design: [
      TAS,
      ['R1, R2, C1', '1 kΩ, 10 kΩ, 1 µF', 'Göze sürekli görünür, osiloskopta rahat okunur: 70 Hz dolayı'],
      ['Yük R3', '1 kΩ', 'Çıkıştan 9 mA çeker; 555’in yük altında da düzgün anahtarladığını gösterir'],
      ['Zaman / bölme', '5 ms', '10 bölme 50 ms eder, ekranda üçten fazla dalga görünür'],
    ],
    procedure: [
      'Simüle Et kipinde OSC1’e tıkla. CH1’de kare dalgayı, CH2’de üstel yükselip alçalan eğriyi gör.',
      'CH1’de bir tam dalganın kaç yatay bölme tuttuğunu say; 5 ms ile çarpıp periyodu, tersini alıp frekansı bul.',
      'Sonucu panelin “CH1 frekans” göstergesiyle ve formülle karşılaştır.',
      'Yüksek kalan bölümün bölme sayısını periyodunkine bölerek görev oranını bul.',
      'CH2’nin Vmaks değerini ve Vmaks − Vpp farkını yaz; 6 V ve 3 V’a yakınlığını denetle.',
      'R2’yi 22 kΩ yap; önce yeni frekansı hesapla, sonra Zaman / bölme değerini 10 ms yapıp ölç.',
    ],
    expected: [
      BAS,
      ['Frekans (CH1)', fix(1 / (LN2 * 21e3 * 1e-6), 1, 'Hz'), '67,8 Hz'],
      ['Periyot', si(LN2 * 21e3 * 1e-6, 's'), '14,7 ms'],
      ['Görev oranı', pct(11 / 21), '%52,5'],
      ['C1 geriliminin tepe değeri (CH2)', fix(6, 2, 'V'), '5,99 V'],
      ['C1 geriliminin en alt değeri (CH2)', fix(3, 2, 'V'), '3,05 V'],
    ],
    errors: [
      'Zaman / bölme çok büyük seçilirse → dalgalar birbirine girer, tek kalın şerit görünür → bölme değerini ekranda 2–4 dalga kalana dek küçült.',
      'Osiloskobun GND ucu devrenin eksisine bağlanmazsa → iki kanalda da anlamsız çizgi görünür → GND’yi pilin − ucuna götür.',
      'Yalnız yüksek bölüm ölçülüp periyot sanılırsa → frekans yaklaşık iki katı bulunur → bir yükselen kenardan sonraki yükselen kenara kadar say.',
      'CH2 için V / bölme değeri 10 V seçilirse → eğri düz görünür → 3 V’luk salınım için 1 ya da 2 V / bölme kullan.',
    ],
    questions: [
      'Bir dalga ekranda 3,6 bölme tutuyor, Zaman / bölme 5 ms. Frekans kaç hertzdir?',
      'C1 yerine 0,1 µF konursa frekans kaç Hz olur ve hangi Zaman / bölme uygun düşer?',
      'CH2’deki doldurma eğrisi neden düz çizgi değil de gittikçe yatıklaşan bir eğridir?',
      'Ölçülen frekans hesaptan %1–2 farklı çıkıyor. Gerçek bir devrede fark neden %10’u bulabilir?',
    ],
    answers: [
      `T = 3,6 × 5 ms = 18 ms; f = 1 / 0,018 ≈ ${fix(1 / 0.018, 1, 'Hz')}.`,
      `On katına, yaklaşık ${fix(1 / (LN2 * 21e3 * 1e-7), 0, 'Hz')}’e çıkar; periyot 1,5 ms’ye indiği için 0,5 ms / bölme uygundur.`,
      'Doldurma akımını R1 + R2 üzerinde kalan gerilim (9 V − V_C1) belirler. C1 doldukça bu fark azalır, akım küçülür ve gerilim daha yavaş yükselir.',
      'Dirençler ±%5, elektrolitik kondansatörler tipik ±%20 toleranslıdır. Frekans bu üç değerin çarpımına bağlı olduğundan sapmalar doğrudan sonuca yansır.',
    ],
    extend: [
      'R2 yerine 1 kΩ + 50 kΩ potansiyometre koy ve frekansın değiştiği aralığı osiloskoptan çıkar.',
      'Ayarlar’dan Parça toleransları seçeneğini aç, sapmış frekansı ölç ve C1’in gerçek değerini geri hesapla.',
      'OUT’a 10 kΩ + 10 µF süzgeç ekleyip CH2’yi oraya al; ortalama gerilimin görev oranı × 9 V olduğunu göster.',
    ],
  },
};

// ------------------------------------------------------------------ Modüller 2
/** Uno pininden 220 Ω ile sürülen LED'in akımı */
const iPin = (renk) => (5 - VF[renk]) / (220 + RPIN);
/** N20 motorun çıkış mili devri: 1:100 dişli, Ke 3,6 mV·s, sargı 8 Ω, sürücü 0,36 Ω */
const n20 = (V, I) => (((V - I * 8.36) / 0.0036) * 60) / (2 * Math.PI) / 100;
/** MQ-3 kartının analogRead değeri (c: mg/L); direnç oranı duyarlılık eğrisinden */
const mq3 = (c) => Math.floor(1023 / (1 + 2.37 * (c / 0.4) ** -0.641));

const modul3 = {
  'OLED sıcaklık göstergesi': {
    aim: 'DHT11’in ölçtüğü sıcaklık ve nemi 128 × 64 piksellik OLED ekranda yazı ve çubukla göstermek; piksel koordinatlarıyla çizim yapmayı öğrenmek.',
    theory: [
      'OLED ekranda her piksel kendi ışığını üretir, arka ışık yoktur. Siyah bölgeler hiç akım çekmez, bu yüzden az yazılı ekran az enerji harcar.',
      'Sol üst köşe (0, 0) noktasıdır; x sağa, y aşağı doğru artar. Yazı boyutu 1 iken bir harf 6 × 8, boyut 2 iken 12 × 16 pikseldir.',
      'Çizim komutları önce Uno’nun belleğindeki görüntüyü değiştirir. Ekran ancak display() çağrılınca güncellenir.',
      'Sıcaklık çubuğunun uzunluğu derece başına 1 pikseldir. constrain(t, 0, 40), değerin çerçevenin dışına taşmasını önler.',
    ],
    design: [
      TAS,
      ['OLED adresi', '0x3C', 'Dört pinli SSD1306 kartların yaygın adresi'],
      ['Çubuk çerçevesi', '40 × 10 piksel', '0–40 °C oda sıcaklıkları için derece başına bir piksel'],
      ['DHT11 verisi', 'D2', 'Koddaki DHT dht(2, DHT11) ile aynı pin'],
    ],
    procedure: [
      'Simüle Et kipinde OLED’deki yazıları, yatay çizgiyi ve çubuğu gör; ekranın krokisini koordinatlarla çiz.',
      'DHT1’e tıkla; Sıcaklık değerini 10, 24 ve 40 °C yap, çubuğun dolan bölümünü her seferinde yaz.',
      'Sıcaklığı 45 °C yap: yazı 45 olur ama çubuk 40 pikselde kalır. Nedenini koddan bul.',
      'Sıcaklığı −5 °C yap; çubuğun boşaldığını gör.',
      'OLED1’e ve DHT1’e tıklayıp akımlarını oku ve topla.',
      'ekran.display() satırını başına // koyarak kapat: ekran hiç değişmez. Sonra geri aç.',
    ],
    expected: [
      BAS,
      ['Ekrandaki sıcaklık (DHT1 24 °C)', fix(24, 0, '°C'), '24 °C'],
      ['Çubuğun dolu bölümü (24 °C)', fix(Math.min(40, 24), 0, 'piksel'), '24 piksel'],
      ['Çubuğun dolu bölümü (45 °C)', fix(Math.min(40, 45), 0, 'piksel'), '40 piksel'],
      ['Ekran ve sensörün toplam akımı', si(20e-3 + 1e-3, 'A'), '21,0 mA'],
    ],
    errors: [
      'Ekranın adresi 0x3D ise → ekran boş kalır, program hata yazmaz → I2C adresi ayarını ve ekran.begin içindeki adresi aynı yap.',
      'display() unutulursa → hiçbir şey görünmez → çizim komutlarının sonunda bir kez çağır.',
      'clearDisplay() unutulursa → yeni sayılar eskilerin üstüne biner, okunmaz → her çizimden önce belleği temizle.',
      'Ekran tampon belleği 1 KB’dır; büyük diziler eklenirse → program başlamaz ya da donar → Uno’nun 2 KB belleğini hesaba kat, metinleri F("…") ile yaz.',
    ],
    questions: [
      'Çubuğun aynı 40 piksellik çerçevede 0–80 °C’u göstermesi için kod nasıl değişir?',
      'Ekran görüntüsü bellekte neden tam 1024 bayt yer tutar?',
      'I2C hattında OLED’in yanına BME280 eklenirse adres çakışması olur mu?',
      'LCD yerine OLED seçmenin bir üstünlüğünü ve bir sakıncasını yaz.',
    ],
    answers: [
      'Uzunluk constrain(t / 2, 0, 40) yapılır; her piksel 2 °C’a karşılık gelir. Çözünürlük yarıya iner ama aralık iki katına çıkar.',
      '128 × 64 = 8192 piksel vardır ve her piksel 1 bittir; 8192 / 8 = 1024 bayt eder. Uno’nun belleğinin yarısıdır.',
      'Olmaz; OLED 0x3C, BME280 0x76 adresindedir. İkisi de A4 ve A5’e paralel bağlanabilir.',
      'OLED karanlıkta ve yandan çok iyi okunur, grafik çizebilir. Karşılığında sürekli aynı görüntüyü gösterirse pikseller zamanla solar, güneş altında da zor okunur.',
    ],
    extend: [
      'Son 60 sıcaklığı dizide saklayıp ekranın alt yarısına çizgi grafik çiz.',
      'Sıcaklık 28 °C’u geçince yazıyı yanıp söndür (tek turda çiz, sonraki turda çizme).',
      'Buton ekleyerek sıcaklık, nem ve en yüksek değer sayfaları arasında geçiş yaptır.',
    ],
  },

  'Tuş takımı şifreli kilit': {
    aim: '16 tuşlu takımdan girilen şifreyi denetleyip doğruysa servoyla kapı kilidini 3 saniye açmak; satır–sütun taramasının 8 pinle 16 tuşu nasıl okuduğunu anlamak.',
    theory: [
      'Tuşlar 4 satır ve 4 sütunun kesişimindedir. Program satırları sırayla etkinleştirip sütunlara bakar; hangi kesişim kapanmışsa o tuş basılıdır. Böylece 16 tuş için 16 değil 8 pin yeter.',
      'Basılan rakamlar giris adlı metne eklenir. # basılınca giris ile SIFRE karşılaştırılır, * basılınca giris boşaltılır.',
      'Doğru şifrede servo 90°’ye döner, yeşil LED yanar ve delay(3000) kapıyı 3 saniye açık tutar.',
      'A0 ve A1 burada sayısal çıkış olarak kullanılır; Uno’nun analog pinleri gerektiğinde böyle çalışabilir.',
      'LED akımı: I = (5 − V_LED) / (220 + 25). 25 Ω, Uno pininin yaklaşık iç direncidir.',
    ],
    design: [
      TAS,
      ['Satırlar / sütunlar', '9, 8, 7, 6 / 5, 4, 3, 2', 'Koddaki dizilerle aynı sırada, kablolar çaprazlanmaz'],
      ['Servo', 'D10', 'D9 tuş takımına ayrıldığı için'],
      ['LED dirençleri', '220 Ω', 'Kırmızı LED’e yaklaşık 13 mA'],
      ['Açık kalma süresi', '3 s', 'Kapıyı itmeye yetecek, açık unutulmayacak kadar'],
    ],
    procedure: [
      'Simüle Et kipinde kırmızı LED2’nin (kilitli) yandığını gör, akımını yaz.',
      'KP1’e tıkla; panelindeki tuşlarla 1, 2, 3, 4 ve # gir. Seri portta “Kapi acildi!” yazdığını, servonun döndüğünü ve yeşil LED1’in yandığını gör.',
      'Yeşil LED’in yanık kaldığı süreyi ölç, akımını yaz.',
      '1, 2, 3, 5, # gir: kapı açılmaz. Seri port mesajını yaz.',
      '1, 2, *, 1, 2, 3, 4, # gir ve * tuşunun baştaki iki rakamı sildiğini doğrula.',
      'Koddaki SIFRE değerini kendi seçtiğin 6 haneli bir sayıyla değiştirip dene.',
    ],
    expected: [
      BAS,
      ['Kırmızı LED2 akımı (kilitliyken)', si(iPin('red'), 'A'), '12,7 mA'],
      ['Yeşil LED1 akımı (açıkken)', si(iPin('green'), 'A'), '11,5 mA'],
      ['Kapının açık kalma süresi', fix(3, 2, 's'), '3,00 s'],
      ['Servo açısı (kapı açıkken)', `${fix(90, 0)}°`, '90°'],
      ['1235# girilince seri port', 'Yanlis sifre', 'Yanlis sifre'],
    ],
    errors: [
      'Satır ve sütun kabloları kaydırılırsa → 1’e basınca başka bir harf ya da rakam yazılır → kabloları soldan sağa 9, 8, 7, 6, 5, 4, 3, 2 sırasıyla bağla.',
      'Şifre int olarak saklanırsa → 0123 gibi başında sıfır olan şifreler çalışmaz → rakamları metin (String ya da char dizisi) olarak karşılaştır.',
      'giris = "" unutulursa → bir kez yanlış girilince doğru şifre de kabul edilmez → # sonrasında giris mutlaka boşaltılmalı.',
      'Servo Uno’nun 5 V pininden zor bir sürgüyü iterse (gerçek devrede) → kart yeniden başlar → servoyu ayrı 5 V kaynaktan besle.',
    ],
    questions: [
      '4 haneli, yalnız rakamlı bir şifrenin kaç olasılığı vardır? Her deneme 3 saniye sürse hepsini denemek ne kadar zaman alır?',
      'Kapı açıkken neden tuşlara basmak işe yaramaz?',
      'Şifrenin güvenliğini kod tarafında artırmak için ne eklersin?',
      '16 tuş 4 × 4 değil 2 × 8 düzeninde olsaydı kaç pin gerekirdi?',
    ],
    answers: [
      `10⁴ = 10.000 olasılık; 10.000 × 3 s = 30.000 s ≈ ${fix(30000 / 3600, 1, 'saat')}. Ortalama olarak bunun yarısında bulunur.`,
      'Program delay(3000) içinde bekler ve getKey() çağrılmaz. millis() ile süre tutulursa bekleme sırasında da tuş okunabilir.',
      'Üç yanlış denemeden sonra bir dakika bekletir, denemeleri sayar ve uyarı sesi veririm. Böylece bütün olasılıkları denemek pratikte olanaksızlaşır.',
      '2 + 8 = 10 pin. Kare düzene yaklaştıkça satır + sütun toplamı küçülür; bu yüzden 4 × 4 en tutumlu düzendir.',
    ],
    extend: [
      'Buzzer ekle: her tuşta kısa bip, yanlış şifrede uzun ve kalın ses versin.',
      'LCD ekran ekleyip girilen hane sayısı kadar yıldız göster.',
      'RFID kart okuyucu ekleyerek kapıyı kart ya da şifre ile açılır yap.',
    ],
  },

  'Enkoderle LED parlaklığı': {
    aim: 'Döner enkoderi çevirerek LED’in parlaklığını 11 basamakta ayarlamak; yönün iki sinyalin sırasından nasıl anlaşıldığını ve kesmenin neden kullanıldığını görmek.',
    theory: [
      'Enkoder potansiyometre gibi gerilim vermez; her tıkta CLK ve DT pinlerinden birbirine göre kaymış iki darbe üretir. Sonu yoktur, istediğin kadar döner.',
      'CLK düşerken DT hâlâ yüksekse bir yöne, çoktan düşmüşse öteki yöne dönülmüştür. Program bunu digitalRead(4) != digitalRead(2) ile sınar.',
      'attachInterrupt, CLK düştüğü anda programı kesip donus() işlevini çalıştırır; böylece loop beklerken bile hiçbir tık kaçmaz.',
      'analogWrite(9, seviye · 25) D9’u çok hızlı açıp kapatır (PWM). Görev oranı seviye · 25 / 255’tir; LED’in ortalama akımı bu oranla değişir.',
    ],
    design: [
      TAS,
      ['CLK', 'D2', 'Uno’da kesme girişi olan iki pinden biri (D2, D3)'],
      ['LED', 'D9', 'PWM çıkışı olan bir pin'],
      ['Basamak', '25 / 255', '0–10 arası 11 düzey; 10 · 25 = 250, tam parlaklığın %98’i'],
      ['R1', '220 Ω', 'Beyaz LED sürekli açıkken yaklaşık 8 mA'],
    ],
    procedure: [
      'Simüle Et kipinde seri porttaki seviyeyi (5) ve LED1’in parlaklığını gözle; LED1’e tıklayıp akımını yaz.',
      'ENC1’e tıkla; “Sağa çevir” düğmesine üç kez bas. Seviyenin 8’e çıktığını gör ve akımı yaz.',
      'Sağa çevirmeyi sürdür: seviye 10’da durur. Akımı yaz ve seviye 5’teki akımın iki katı olduğunu doğrula.',
      'Sola çevirip seviyeyi sıfıra kadar indir; 0’ın altına inmediğini gör.',
      'Seviyeyi yükselt, “Düğmeye bas (SW)” ile sıfırla.',
      'Koddaki FALLING sözcüğünü CHANGE yap; bir tıkta seviyenin 1 değil 2 değiştiğini gör ve nedenini açıkla.',
    ],
    expected: [
      BAS,
      ['PWM görev oranı (seviye 5)', pct((5 * 25) / 255), '%49,0'],
      ['LED1 ortalama akımı (seviye 5)', si(((5 * 25) / 255) * iPin('white'), 'A'), '3,90 mA'],
      ['PWM görev oranı (seviye 10)', pct((10 * 25) / 255), '%98,0'],
      ['LED1 ortalama akımı (seviye 10)', si(((10 * 25) / 255) * iPin('white'), 'A'), '7,80 mA'],
    ],
    errors: [
      'CLK, D4 gibi kesmesi olmayan bir pine bağlanırsa → çevirince hiçbir şey olmaz → Uno’da CLK’yi D2 ya da D3’e bağla.',
      'CLK ile DT yer değiştirirse → sağa çevirince parlaklık azalır → iki teli değiştir ya da koddaki ++ ve −− işaretlerini yer değiştir.',
      'seviye değişkeni volatile yazılmazsa → kesmede değişen değeri loop bazen görmez → kesmeyle paylaşılan değişkenlere volatile ekle.',
      'Gerçek enkoderde bir tıkta 2–3 basamak atlanırsa → kontak sekmesidir → CLK ve DT’den GND’ye 100 nF kondansatör bağla.',
    ],
    questions: [
      'Seviye 3’te görev oranı ve ortalama LED akımı nedir?',
      'Enkoderin potansiyometreye göre iki üstünlüğünü yaz.',
      'Kesme yerine loop içinde digitalRead ile bakılsaydı ne olurdu?',
      'Seviye 5 ile 10 arasındaki parlaklık farkı göze neden iki kat gibi görünmez?',
    ],
    answers: [
      `75 / 255 = ${pct(75 / 255)}; ortalama akım ${pct(75 / 255, 0)} × 7,8 mA ≈ ${si((75 / 255) * iPin('white'), 'A')}.`,
      'Sonsuz döner ve açılışta her zaman kodun verdiği değerden başlar. Ayrıca sayısal olduğu için gürültüden etkilenmez, aşınmayla değeri kaymaz.',
      'loop her turda 100 ms bekliyor; hızlı çevirmede bu sırada geçen tıklar hiç görülmezdi. Kesme beklemeyi böler ve her tıkı sayar.',
      'Göz ışığı logaritmik algılar: düşük parlaklıkta küçük artışlar çok, yüksek parlaklıkta büyük artışlar az fark edilir. Eşit görünen basamaklar için seviyenin karesi kullanılabilir.',
    ],
    extend: [
      'seviye · 25 yerine seviye · seviye · 5 / 2 yaz; basamaklar göze daha eşit gelir.',
      'LED yerine servo bağla ve her tıkta 10° döndür.',
      'OLED ekleyip enkoderle dolaşılan üç satırlık bir menü yap; düğmeye basınca seçilsin.',
    ],
  },

  'IR kumandayla LED': {
    aim: 'Televizyon kumandasına benzer bir kumandanın kızılötesi kodlarını okuyup üç LED’i ayrı ayrı açıp kapatmak.',
    theory: [
      'Kumanda gözle görülmeyen kızılötesi ışık yollar. Işık 38 kHz’te açılıp kapanır; alıcı yalnız bu hızdaki ışığı seçtiği için güneş ve lambadan az etkilenir.',
      'Her tuşun kendi kodu vardır. NEC adlı düzende adres ve komut, her biri tersiyle birlikte, toplam 32 bit olarak gönderilir; böylece bozuk mesajlar ayıklanır.',
      'Alıcının içindeki yonga sinyali çözüp temiz darbeler verir. IRremote kütüphanesi bu darbelerden komut sayısını (örneğin 0x0C) çıkarır.',
      'digitalWrite(5, !digitalRead(5)) pinin şimdiki durumunu okuyup tersini yazar. Bu yüzden aynı tuş bir kez açar, bir kez kapatır.',
    ],
    design: [
      TAS,
      ['IR1 çıkışı', 'D11', 'IrReceiver.begin(11, …) ile aynı pin'],
      ['LED’ler', 'D5, D6, D7', 'Kırmızı, sarı, yeşil; kumandada 1, 2, 3'],
      ['Dirençler', '220 Ω', 'LED’lere yaklaşık 11–13 mA'],
    ],
    procedure: [
      'Simüle Et kipinde IR1’e tıkla; panelde 21 tuşlu kumanda açılır.',
      '1 tuşuna bas: kırmızı LED yanar. Seri portta görünen onaltılık kodu yaz.',
      '2 ve 3 tuşlarıyla sarı ve yeşil LED’i yak; üç LED’in akımlarını oku.',
      '1’e yeniden basıp kırmızının söndüğünü, 0 ile hepsinin söndüğünü gör.',
      'Kumandadaki öteki tuşlara basıp kodlarını bir tabloya yaz.',
      'Koda yeni bir satır ekle: seçtiğin tuşun koduyla üç LED’i birden yak.',
    ],
    expected: [
      BAS,
      ['Kırmızı LED1 akımı (1 tuşundan sonra)', si(iPin('red'), 'A'), '12,7 mA'],
      ['Sarı LED2 akımı (2 tuşundan sonra)', si(iPin('yellow'), 'A'), '12,1 mA'],
      ['Yeşil LED3 akımı (3 tuşundan sonra)', si(iPin('green'), 'A'), '11,5 mA'],
      ['1 tuşunda seri porta yazılan', (0x0c).toString(16).toUpperCase(), 'C'],
      ['0 tuşundan sonra', 'üç LED de söner', 'üç LED de söner'],
    ],
    errors: [
      'IrReceiver.resume() unutulursa → yalnız ilk tuş çalışır → her okumadan sonra alıcıyı yeniden hazırla.',
      'Alıcının OUT ile VCC pinleri karıştırılırsa → alıcı ısınır, kod gelmez → modülün üzerindeki yazıya göre bağla; pin sırası markaya göre değişir.',
      'Başka bir kumanda kullanılırsa → LED’ler tepki vermez ama seri portta farklı kod görünür → o kodları koda yaz.',
      'Tuşa uzun basılınca LED hızla yanıp sönerse (gerçek kumandada) → tekrar kodları da işleniyordur → tekrar bayrağını denetleyip bu kodları atla.',
    ],
    questions: [
      '0x5E onluk sayı düzeninde kaçtır?',
      'Kumanda ışığı neden sürekli yanmak yerine 38 kHz’te titreştirilir?',
      'Bir tuşla üç LED’i sırayla yakmak (bir basış = bir sonraki LED) için ne gerekir?',
      'Kızılötesi kumanda neden yan odadan çalışmaz da Wi-Fi çalışır?',
    ],
    answers: [
      '5 × 16 + 14 = 94. Onaltılık sayıda E, 14 demektir.',
      'Güneş ve lambalar da kızılötesi yayar ama 38 kHz’te titreşmez. Alıcı yalnız bu hızı seçerek kumandanın ışığını ortam ışığından ayırır; LED de kesik çalıştığı için daha az pil harcar.',
      'Hangi LED’in sırada olduğunu tutan bir değişken gerekir. Her kodda değişken bir artar, 3’ten sonra başa döner ve yalnız o LED yakılır.',
      'Kızılötesi ışık gibi davranır, duvardan geçemez. Wi-Fi radyo dalgası kullanır; duvarda zayıflar ama geçer.',
    ],
    extend: [
      'Ses + ve ses − tuşlarıyla bir LED’in PWM parlaklığını artırıp azalt.',
      'LED’lerden birinin yerine röle bağlayıp düşük gerilimli bir lambayı kumandayla aç.',
      'Kumandadan rakam girilen şifreli bir kilit yaz; doğru şifrede servo dönsün.',
    ],
  },

  'TM1637 saat / sayaç': {
    aim: 'Dört haneli TM1637 göstergede açılıştan bu yana geçen süreyi dakika:saniye olarak göstermek; millis() ile zaman tutmayı ve haneleri birleştirmeyi öğrenmek.',
    theory: [
      'Dört hanede 28 segment ve iki nokta vardır; TM1637 yongası bunları kendi başına tarar. Uno yalnız iki tel (CLK, DIO) kullanır.',
      'millis() kart açıldığından beri geçen milisaniyeyi verir. 1000’e bölünce saniye, 60’a bölünce dakika bulunur; % 60 işlemi kalanı alıp sayacı 59’dan 0’a döndürür.',
      'dk · 100 + sn, dört haneyi tek sayıda birleştirir: 1 dakika 5 saniye 105 olur; baştaki sıfır true değeriyle doldurulur ve 0105 görünür.',
      'İki nokta her 500 ms’de bir durum değiştirir; tam yanıp sönme periyodu 1 saniyedir.',
    ],
    design: [
      TAS,
      ['CLK / DIO', 'D2 / D3', 'TM1637Display ekran(2, 3) ile aynı'],
      ['Parlaklık', '5 (0–7)', 'Oda ışığında rahat okunur'],
      ['Yenileme', '100 ms', 'Noktanın geçiş anı en çok onda bir saniye kayar'],
    ],
    procedure: [
      'Simüle Et kipinde göstergenin 00:00’dan saymaya başladığını gör; kronometreyle 30 saniyeyi karşılaştır.',
      'İki noktanın 10 yanıp sönmesini ölçüp periyodunu bul.',
      '60. saniyede göstergenin 00:59’dan 01:00’a geçtiğini izle (simülasyon hızını 3× yapabilirsin).',
      'Üst çubuktaki Simülasyonu sıfırla düğmesine bas; sayacın neden baştan başladığını açıkla.',
      'Koddaki 500 değerini 250 yap; noktanın iki kat hızlandığını gör.',
      'setBrightness(5) yerine 0 ve 7 yazıp gösterge parlaklığını karşılaştır.',
    ],
    expected: [
      BAS,
      ['İki noktanın periyodu', fix(2 * 0.5, 2, 's'), '1,00 s'],
      ['İki noktanın yanık kalma oranı', pct(0.5, 0), '%50'],
      ['65. saniyede gösterge', '01:05', '01:05'],
    ],
    errors: [
      'CLK ile DIO ters bağlanırsa → gösterge karanlık kalır → D2’yi CLK’ye, D3’ü DIO’ya bağla.',
      'sn = millis() / 1000 % 60 yerine yalnız millis() / 1000 yazılırsa → 60’tan sonra dakika hanelerine taşar → % 60 işlemini unutma.',
      's değişkeni int yapılırsa → yaklaşık 9 saat sonra eksi sayılar görünür → süreleri unsigned long ile tut.',
      'Baştaki sıfırlar görünmezse → showNumberDecEx’in üçüncü değeri false kalmıştır → true yaz.',
    ],
    questions: [
      '1 saat 5 dakika geçince gösterge ne yazar? Neden?',
      'millis() yaklaşık kaç günde sıfırlanır?',
      'Bu devre neden gerçek saati bilemez? Saat yapmak için ne eklenir?',
      'Noktayı delay(500) ile yakıp söndürmek yerine millis() kullanmanın yararı nedir?',
    ],
    answers: [
      '05:00 yazar. dk = (s / 60) % 60 işlemi dakikayı 59’dan sonra sıfırlar; saat hanesi programda yoktur.',
      `unsigned long 2³² − 1’e kadar sayar: 4.294.967.296 ms ≈ ${fix(2 ** 32 / 864e5, 1, 'gün')}.`,
      'Uno’nun saati yoktur, yalnız açılıştan beri geçen süreyi bilir; enerji kesilince unutur. DS3231 gibi pilli bir saat modülü eklenir.',
      'Program beklerken başka iş yapamaz. millis() ile zamanı karşılaştırınca gösterge yenilenirken butonlar da okunabilir.',
    ],
    extend: [
      'İki buton ekle: biri başlat/durdur, öteki sıfırla; kronometre yap.',
      'Geri sayan bir mutfak zamanlayıcısı yaz; 00:00’da buzzer ötsün.',
      'DS3231 modülü ekleyip gerçek saat ve dakikayı göster.',
    ],
  },

  'LED matris kayan kalp': {
    aim: 'MAX7219 sürücülü 8 × 8 LED matriste ikili sayılarla çizilmiş kalbi kaydırarak canlandırmak; bit kaydırmanın görüntüyü nasıl hareket ettirdiğini görmek.',
    theory: [
      '64 LED’in her biri bir satır ve bir sütunun kesişimindedir. MAX7219 satırları hızla sırayla yakar; göz hepsini birden yanıyor görür. Uno yalnız üç pin kullanır.',
      'Resim 8 bayttan oluşur, her bayt bir satırdır. 0b01100110 yazınca 1 olan yerlerdeki LED’ler yanar.',
      'satir << k bitleri sola, satir >> k sağa kaydırır; matrisin dışına çıkan bitler & 0xFF ile atılır.',
      'kayma % 16 − 8 değeri −8’den 7’ye gider: kalp sağdan girer, ortada tam görünür, soldan çıkar. 16 adım × 120 ms ≈ 1,9 saniyede bir tur tamamlanır.',
    ],
    design: [
      TAS,
      ['DIN / CLK / CS', 'D12 / D11 / D10', 'LedControl(12, 11, 10, 1) ile aynı sıra'],
      ['Parlaklık', '8 (0–15)', 'Yarı güç: hem görünür hem USB beslemesini zorlamaz'],
      ['Adım süresi', '120 ms', 'Saniyede yaklaşık 8 kare; kayma akıcı görünür'],
    ],
    procedure: [
      'Simüle Et kipinde kalbin sağdan sola kaydığını gör; 10 turun süresini ölçüp bir turu bul.',
      'Simülasyon hızını 0,1× yap; kalp tam ortadayken yanık LED’leri say.',
      'Koddaki kalp dizisini kareli kâğıda çiz; 1’leri boyayınca aynı şekli elde ettiğini gör.',
      'delay(120) değerini 60 yap ve tur süresinin yarıya indiğini ölç.',
      'Diziyi değiştirip kendi 8 × 8 resmini çiz (ok, gülen yüz, harf).',
      'İki kaydırma işaretini (<< ile >>) yer değiştirip kalbi ters yönde kaydır.',
    ],
    expected: [
      BAS,
      ['Kalbin bir tam turu', fix(16 * 0.12, 2, 's'), '1,92 s'],
      ['Kalp ortadayken yanık LED sayısı', String([0x66, 0xff, 0xff, 0x7e, 0x3c, 0x18].reduce((n, b) => n + b.toString(2).replaceAll('0', '').length, 0)), '32'],
      ['Turun başında (kayma = −8)', 'matris boş', 'matris boş'],
    ],
    errors: [
      'lc.shutdown(0, false) unutulursa → matris hiç yanmaz → MAX7219 açılışta uyku kipindedir, uyandırılmalı.',
      'Modülün DOUT ucu DIN sanılıp bağlanırsa → görüntü gelmez → okların modülün içine baktığı taraf giriştir.',
      'Kalp yan yatık görünürse → modülün satır ve sütun düzeni farklıdır → setRow yerine setColumn dene ya da modülü 90° çevir.',
      'Parlaklık 15’te birden çok modül Uno’dan beslenirse (gerçek devrede) → görüntü titrer, kart yeniden başlar → ayrı 5 V kaynak kullan.',
    ],
    questions: [
      '0b00111100 onluk düzende kaçtır ve hangi LED’leri yakar?',
      'k = 1 iken 0b11111111 satırı ne olur, kaç LED yanar?',
      'MAX7219 olmadan 64 LED’i satır–sütun taramasıyla sürmek için kaç pin gerekirdi?',
      'Kalbi kaydırmak yerine “attırmak” için ne yapardın?',
    ],
    answers: [
      '32 + 16 + 8 + 4 = 60. Ortadaki dört LED yanar, iki kenardaki ikişer LED sönük kalır.',
      'Bir sola kayınca 0b111111110 olur; & 0xFF en soldaki biti atar, geriye 0b11111110 kalır ve 7 LED yanar.',
      '8 satır + 8 sütun = 16 pin. Üstelik Uno taramayı kendisi yapmak zorunda kalır, başka işe zamanı azalırdı.',
      'Büyük ve küçük iki kalp dizisi hazırlar, sırayla gösterirdim. setIntensity ile parlaklığı artırıp azaltmak da atıyormuş izlenimi verir.',
    ],
    extend: [
      'Bir harf dizisi hazırlayıp kısa bir kelimeyi kayan yazı olarak göster.',
      'Joystick ekleyip matriste bir noktayı gezdir.',
      'Mikrofon ya da potansiyometre okumasını 8 sütunluk çubuk grafiğe çevir.',
    ],
  },

  'MPU6050 su terazisi': {
    aim: 'MPU6050’nin ölçtüğü eğim açısına göre üç LED’den birini yakıp elektronik su terazisi yapmak; yerçekiminden açının nasıl bulunduğunu öğrenmek.',
    theory: [
      'İvmeölçer hareketsizken bile yerçekimini ölçer. Kart eğildikçe yerçekiminin eksenlere düşen payı değişir ve açı bu paylardan hesaplanır.',
      'Jiroskop dönme hızını ölçer; hızlı tepki verir ama zamanla kayar. Kütüphane iki ölçümü birleştirerek hem hızlı hem kararlı bir açı üretir.',
      'Program açıyı ±3°’lik bir bölgeyle karşılaştırır: içindeyse yeşil, solundaysa D5’teki, sağındaysa D7’deki kırmızı LED yanar.',
      'Sensör I2C hattını (A4, A5) kullanır; AD0 ucu boştayken adresi 0x68’dir.',
    ],
    design: [
      TAS,
      ['Düz sayılan bölge', '±3°', 'Gerçek sensörün küçük titremelerinde LED’ler kararsız kalmasın'],
      ['LED’ler', 'D5, D6, D7', 'Sol, orta, sağ: gerçek terazideki kabarcık gibi okunur'],
      ['Dirençler', '220 Ω', 'LED’lere yaklaşık 12 mA'],
    ],
    procedure: [
      'Simüle Et kipinde IMU1’e tıkla; X eğimi başlangıçta 8°’dir. Hangi LED’in yandığını yaz.',
      'X eğimini 4, 3, 0, −3 ve −4° yap; her birinde yanık LED’i tabloya yaz. ±3°’nin düz sayıldığını doğrula.',
      'Yeşil ve kırmızı LED yanarken akımlarını oku.',
      'Seri port sekmesini Grafik’e al, X eğimini kaydırarak açı eğrisini izle.',
      'Koddaki 3 ve −3 değerlerini 1 ve −1 yap; terazinin duyarlılığının arttığını gör.',
      'getAngleX yerine getAngleY yaz ve Y eğimini değiştirerek dene.',
    ],
    expected: [
      BAS,
      ['Seri porttaki açı (X eğimi 8°)', `${fix(8, 0)}°`, '8°'],
      ['Yeşil LED2 akımı (düzken)', si(iPin('green'), 'A'), '11,5 mA'],
      ['Kırmızı LED3 akımı (8° eğimde)', si(iPin('red'), 'A'), '12,7 mA'],
      ['X eğimi 3° iken yanık LED', 'yeşil', 'yeşil'],
      ['X eğimi −4° iken yanık LED', 'D5’teki kırmızı', 'D5’teki kırmızı'],
    ],
    errors: [
      'SDA ile SCL ters bağlanırsa → açı hep 0 kalır, kart eğilse de yeşil LED yanar → SDA’yı A4’e, SCL’yi A5’e tak.',
      'mpu.update() unutulursa (gerçek kartta) → açı hiç değişmez → her döngünün başında çağır.',
      'Gerçek kartta açılışta sensör eğik tutulursa → sıfır noktası kayar → açılışta kartı düz tut ve mpu.calcOffsets() ile ayarla.',
      'Kart hızla sallanırken ölçüm yapılırsa → LED’ler gelişigüzel yanar → ivmeölçer hareketi yerçekiminden ayıramaz; sabitken oku.',
    ],
    questions: [
      '3°’lik eğim 1 metre uzunluktaki rafta uçlar arasında kaç santimetre fark yapar?',
      'Yalnız ivmeölçerle dikey eksen çevresindeki dönüş (pusula yönü) neden bulunamaz?',
      'Koşullar a < −3, −3 ≤ a ≤ 3 ve a > 3. Aynı anda iki LED yanabilir mi?',
      'Bu devreyi tek LED ve buzzer ile yapsaydın ses nasıl kullanılırdı?',
    ],
    answers: [
      `100 cm · sin 3° ≈ ${fix(100 * Math.sin((3 * Math.PI) / 180), 1, 'cm')}. Gözle rahat fark edilir; iyi bir terazi 0,1° düzeyini ayırt etmelidir.`,
      'Kart dikey eksen çevresinde dönünce yerçekiminin eksenlere düşen payı değişmez. Yön için manyetometre (pusula sensörü) gerekir.',
      'Yanamaz. Üç koşul birbirini dışlar ve bütün sayıları kapsar; her açıda tam olarak bir LED yanar.',
      'Düzlükten uzaklaştıkça bip sıklığını azaltır, tam düzde sürekli ses verirdim. Böylece ekrana bakmadan raf ayarlanabilir.',
    ],
    extend: [
      'OLED ekleyip kabarcığı eğime göre kayan bir daire olarak çiz.',
      'Servo bağla: kart eğilse de üzerindeki platformu yatay tutan bir dengeleyici yap.',
      'Eğim 45°’yi geçince buzzer çalan bir devrilme alarmı yaz.',
    ],
  },
};

const modul4 = {
  'Bluetooth ile LED (HC-05)': {
    aim: 'HC-05 modülüyle telefondan gönderilen tek harflik komutlarla LED’i yakıp söndürmek; iki aygıtın kablosuz bir seri bağlantı üzerinden nasıl konuştuğunu görmek.',
    theory: [
      'HC-05, seri portun kablosunu Bluetooth’a çevirir. Telefon “1” yazınca modülün TXD ucundan aynı karakter çıkar; Uno için kablolu bir seri porttan farkı yoktur.',
      'TXD karşı tarafın RX’ine, RXD karşı tarafın TX’ine bağlanır (çapraz). Koddaki SoftwareSerial bt(10, 11): RX = 10, TX = 11.',
      'Program gelen karakteri okuyup karşılaştırır: ‘1’ LED’i yakar, ‘0’ söndürür ve telefona yanıt yollar. Tanımadığı karakterlere tepki vermez.',
      'Karakter ‘1’ ile sayı 1 aynı şey değildir; ‘1’ karakterinin bellekteki değeri 49’dur.',
      'Mavi LED’in akımı I = (5 − 3) / (220 + 25) ≈ 8 mA’dir.',
    ],
    design: [
      TAS,
      ['TXD / RXD', 'D10 / D11', 'D0–D1 USB’ye ayrıldığı için yazılımsal seri port'],
      ['Hız', '9600 baud', 'HC-05’in fabrika çıkışı veri hızı; SoftwareSerial için de güvenlidir'],
      ['R1', '220 Ω', 'Mavi LED’e yaklaşık 8 mA'],
    ],
    procedure: [
      'Simüle Et kipinde BT1’e tıkla; “Telefon (Bluetooth terminal)” paneli açılır. İlk mesajı yaz.',
      'Panele 1 yazıp Gönder’e bas: LED1 yanar ve yanıt gelir. LED akımını oku.',
      '0 gönder; LED’in söndüğünü ve yanıtı yaz.',
      '10 gönder: LED’in çok kısa yanıp söndüğünü, iki ayrı yanıt geldiğini gör ve nedenini açıkla.',
      'a harfini gönder; hiçbir şey olmadığını doğrula.',
      'Koda t komutu ekle: LED’in durumunu tersine çevirsin.',
    ],
    expected: [
      BAS,
      ['LED1 akımı (1 gönderilince)', si(iPin('blue'), 'A'), '8,35 mA'],
      ['LED1 gerilimi (yanarken)', fix(vLed(VF.blue, iPin('blue')), 2, 'V'), '2,95 V'],
      ['1’e gelen yanıt', 'LED acik', 'LED acik'],
      ['0’a gelen yanıt', 'LED kapali', 'LED kapali'],
    ],
    errors: [
      'TXD–TX, RXD–RX düz bağlanırsa → telefon bağlanır ama hiçbir komut işlemez → uçları çapraz bağla: TXD → D10, RXD → D11.',
      'Gerçek devrede Uno’nun 5 V’luk D11 pini RXD’ye doğrudan bağlanırsa → modülün 3,3 V’luk girişi zamanla bozulabilir → araya 1 kΩ–2 kΩ gerilim bölücü koy.',
      'Koşulda tırnak unutulup k == 1 yazılırsa → 1 gönderilse de LED yanmaz → gelen karakterdir; ‘1’ biçiminde tırnakla yaz.',
      'iPhone ile denenirse (gerçek modülde) → modül listede görünmez → HC-05 klasik Bluetooth kullanır; iPhone için BLE modülü (HM-10) gerekir.',
    ],
    questions: [
      '10 gönderilince neden iki yanıt gelir?',
      'RXD için gerilim bölücüde 1 kΩ ve 2 kΩ kullanılırsa modüle kaç volt gider?',
      '9600 baud’da “LED acik” mesajı (8 karakter + 2 satır sonu) yaklaşık kaç milisaniyede gider?',
      'Komşunun telefonunun LED’ini yakmasını nasıl engellersin?',
    ],
    answers: [
      'Program karakterleri tek tek okur: önce ‘1’ gelir ve LED yanar, 10 ms sonra ‘0’ gelir ve söner. Çok haneli komutlar için satır sonuna kadar okumak gerekir.',
      `5 · 2 / (1 + 2) = ${fix(10 / 3, 2, 'V')}. Modülün 3,3 V’luk girişi için uygundur.`,
      `Her karakter 10 bit eder (başlama ve bitiş bitleriyle): 10 × 10 / 9600 ≈ ${si(100 / 9600, 's')}.`,
      'Modülün eşleştirme şifresini AT komutlarıyla değiştiririm. Programda da komuttan önce gizli bir sözcük beklenebilir.',
    ],
    extend: [
      'Üç LED bağla; r, g, b harfleriyle ayrı ayrı yönet.',
      'DHT11 ekle: telefon ‘s’ gönderince sıcaklığı yanıt olarak yolla.',
      'L293D ve iki motorla, telefondan i, g, l, r komutlarıyla sürülen araç yap.',
    ],
  },

  'Seri porttan komut': {
    aim: 'Bilgisayardan yazılan sözcük komutlarını Uno’da çözümleyip LED’i yakmak, söndürmek ve PWM ile istenen parlaklığa ayarlamak.',
    theory: [
      'Serial.readStringUntil(‘\\n’) satır sonuna kadar gelen karakterleri tek metinde toplar; trim() baştaki ve sondaki boşlukları atar.',
      'Metin == ile bilinen komutlarla karşılaştırılır. startsWith("parlak") yalnız başlangıca bakar, substring(7).toInt() yedinci karakterden sonrasını sayıya çevirir.',
      'analogWrite(9, p) pini saniyede yaklaşık 490 kez açıp kapatır. Yanık kalma oranı p / 255’tir; göz bunu ara parlaklık olarak görür.',
      'constrain(p, 0, 255) sınır dışı sayıları kırpar: 300 yazılırsa 255, −5 yazılırsa 0 uygulanır.',
      'Sürekli açıkken LED akımı I = (5 − 2,05) / (220 + 25) ≈ 12 mA; PWM’de ortalama akım bunun p / 255 katıdır.',
    ],
    design: [
      TAS,
      ['LED pini', 'D9', 'PWM çıkışı olan bir pin; “parlak” komutu bunu gerektirir'],
      ['R1', '220 Ω', 'Sarı LED’e yaklaşık 12 mA'],
      ['Satır sonu', 'Yeni satır', 'readStringUntil bunu bekler; gerçek kartta gelmezse 1 saniye sonra devam eder'],
    ],
    procedure: [
      'Uno’ya tıkla, Seri port sekmesinde satır sonu seçiminin “Yeni satır” olduğunu denetle.',
      'ac yazıp Gönder’e bas; LED1’in akımını oku. Sonra kapat gönder.',
      'parlak 128 ve parlak 64 gönder; her birinde ortalama LED akımını yaz ve oranlarını karşılaştır.',
      'Ölç aracıyla D9’un ortalama gerilimini parlak 128’de ölç.',
      'parlak 300 ve parlak -5 gönder; LED’in nasıl davrandığını ve seri porta ne yazıldığını kaydet.',
      'PARLAK 10 (büyük harf) gönder: “Bilinmeyen komut” yanıtını gör. Koda komut.toLowerCase(); ekleyip düzelt.',
    ],
    expected: [
      BAS,
      ['LED1 akımı (ac)', si(iPin('yellow'), 'A'), '12,1 mA'],
      ['LED1 ortalama akımı (parlak 128)', si((128 / 255) * iPin('yellow'), 'A'), '6,10 mA'],
      ['LED1 ortalama akımı (parlak 64)', si((64 / 255) * iPin('yellow'), 'A'), '3,05 mA'],
      ['D9’un ortalama gerilimi (parlak 128)', fix((128 / 255) * (5 - RPIN * iPin('yellow')), 2, 'V'), '2,36 V'],
      ['PARLAK 10 gönderilince', 'Bilinmeyen komut: PARLAK 10', 'Bilinmeyen komut: PARLAK 10'],
    ],
    errors: [
      'Satır sonu “Yok” seçilirse (gerçek kartta) → yanıt bir saniye gecikmeli gelir → readStringUntil bekleme süresinin dolmasını bekler; “Yeni satır” seç.',
      'trim() silinip satır sonu CR+LF seçilirse → ac yazılınca “Bilinmeyen komut: ac” görünür → metnin sonunda görünmeyen \\r karakteri kalmıştır; trim() onu atar.',
      'Seri port hızı koddakinden farklı seçilirse (gerçek kartta) → anlamsız karakterler görünür → iki tarafı da 9600 yap.',
      'LED D9 yerine D8’e bağlanırsa → ac ve kapat çalışır, parlak komutu yalnız tam açık ya da kapalı yapar → D8’de PWM yoktur.',
    ],
    questions: [
      'Yalnız “parlak” gönderilirse LED neden söner?',
      'LED’in ortalama akımının 4 mA olması için hangi komut gönderilir?',
      'parlak 300 gönderilince seri portta 300 yazıyor, LED ise 255’teymiş gibi yanıyor. Neden?',
      'Üç LED’i ayrı ayrı yönetmek için komut biçimini nasıl tasarlardın?',
    ],
    answers: [
      'substring(7) boş metin verir, boş metnin toInt() karşılığı 0’dır. Böylece analogWrite(9, 0) çalışır.',
      `p = 255 · 4 / 12,04 ≈ ${fix((255 * 0.004) / iPin('yellow'), 0)}; parlak ${fix((255 * 0.004) / iPin('yellow'), 0)} gönderilir.`,
      'constrain yalnız analogWrite’a giden değeri kırpar, p değişkenini değiştirmez; ekrana p’nin kendisi yazılır. p = constrain(p, 0, 255) yazılırsa ikisi de 255 olur.',
      'LED numarası ve değeri ayıran bir biçim kullanırdım: “2 128” gibi. İlk boşluğun yeri indexOf ile bulunur, iki yanındaki sayılar ayrı ayrı çevrilir.',
    ],
    extend: [
      '“yanson 3” komutu ekle: LED üç kez yanıp sönsün.',
      '“durum” komutuna LED’in açık olup olmadığını ve parlaklığını yanıtla.',
      'Servo ekleyip “aci 90” komutuyla döndür.',
    ],
  },

  'Nabız ölçer (MAX30102 + SH1106)': {
    aim: 'Parmaktan yansıyan kızılötesi ışığın dalgalanmasından nabzı hesaplayıp OLED’de göstermek; bir sinyalin tepeleri arasındaki süreden frekans bulmayı öğrenmek.',
    safety: [
      'Bu devre öğrenme amaçlıdır, tıbbi aygıt değildir. Çıkan sayıyla sağlık kararı verme; rahatsızlık hissedersen sağlık kuruluşuna başvur.',
    ],
    theory: [
      'MAX30102 parmağa kırmızı ve kızılötesi ışık yollar, geri yansıyanı ölçer. Kalp her attığında parmaktaki kan artar, yansıyan ışık biraz değişir.',
      'Parmak yokken yansıma çok azdır. Program IR değeri 50.000’in altındaysa “parmak yok” sayar ve hesap yapmaz.',
      'IR değeri artarken azalmaya başladığı an bir tepedir. İki tepe arasındaki süre t (ms) ise nabız = 60.000 / t olur.',
      '300 ms’den kısa aralıklar dikkate alınmaz; bu, 200’ün üstündeki sahte nabızları eler.',
      'Ölçüm anları kesikli olduğu için süre birkaç milisaniye kayar. Yüksek nabızda aynı kayma sonucu daha çok oynatır.',
    ],
    design: [
      TAS,
      ['Eşik', '50.000', 'Parmaklı okuma (yüz bin dolayı) ile boş okumayı ayırır'],
      ['En kısa aralık', '300 ms', '60.000 / 300 = 200 atım/dakika üst sınırı'],
      ['Seri hız', '115200', 'Sensör sık okunduğu için yavaş seri port döngüyü tutmasın'],
      ['I2C', 'A4, A5', 'Sensör 0x57, ekran 0x3C: aynı iki telde çakışmaz'],
    ],
    procedure: [
      'Simüle Et kipinde birkaç saniye bekle; ekrandaki BPM değerini ve seri port satırlarını yaz.',
      'HR1’e tıkla; Nabız değerini 60, 120 ve 180 yap. Her birinde 5 satırlık okumanın ortalamasını al.',
      'Okumanın ayardaki değerden sapmasını hesapla; hangi nabızda sapmanın büyüdüğünü yaz.',
      '“Parmağı çek” düğmesine bas; seri porta yeni satır gelmediğini doğrula, sonra parmağı geri koy.',
      'Koddaki 300 değerini 700 yap ve 120 nabızda ne okunduğunu gör: her ikinci atım atlanır.',
      'loop’un sonuna Serial.println(ir) ekleyip Seri port sekmesinde Grafik’i aç; nabız dalgasını izle, sonra satırı sil.',
    ],
    expected: [
      BAS,
      ['Ekrandaki nabız (ayar 72)', fix(60000 / (60000 / 72), 0), '72'],
      ['Ekrandaki nabız (ayar 120)', fix(60000 / (60000 / 120), 0), '119'],
      ['Ekrandaki nabız (ayar 60)', fix(60000 / (60000 / 60), 0), '59'],
      ['Parmak çekilince seri port', 'yeni satır gelmez', 'yeni satır gelmez'],
    ],
    errors: [
      'Parmak çok bastırılırsa (gerçek sensörde) → kan akışı kesilir, nabız bulunamaz → parmağı hafifçe değdir.',
      'Ekran için SH1106 yerine SSD1306 kütüphanesi kullanılırsa → görüntü 2 piksel kayar, kenarda karlı çizgi olur → SH1106G sınıfını kullan.',
      'Döngüye delay(200) eklenirse → tepeler kaçırılır, nabız yarıya iner ya da zıplar → sensörü olabildiğince sık oku.',
      'Eşik 50.000 yerine 5000 yapılırsa → parmak yokken de sayı görünebilir → boş okumadan büyük, parmaklı okumadan küçük bir değer seç.',
    ],
    questions: [
      'İki tepe arasında 750 ms ölçülürse nabız kaçtır?',
      '72 atımda süre 10 ms yanlış ölçülürse sonuç kaç atım kayar? 180 atımda?',
      'Tek bir aralık yerine son dört aralığın ortalamasını almak neden daha iyidir?',
      'Aynı sensör kandaki oksijeni (SpO₂) nasıl kestirir?',
    ],
    answers: [
      `60.000 / 750 = ${fix(60000 / 750, 0)} atım/dakika.`,
      `72’de aralık 833 ms’dir: 60.000 / 843 = ${fix(60000 / 843.3, 1)}, yani 1 atımdan az kayar. 180’de aralık 333 ms’dir: 60.000 / 343 = ${fix(60000 / 343.3, 0)}, yaklaşık 5 atım kayar.`,
      'Tek aralıktaki zamanlama hatası ve parmak kıpırtısı sonuca aynen yansır. Ortalama alınınca hatalar birbirini kısmen götürür, sayı daha az zıplar.',
      'Kırmızı ve kızılötesi ışığı ayrı ayrı ölçer. Oksijenli ve oksijensiz kan bu iki rengi farklı oranda soğurur; dalgalanmaların oranından doygunluk kestirilir.',
    ],
    extend: [
      'Her atımda 220 Ω’lu bir LED’i 50 ms yakıp buzzer’dan kısa bip ver.',
      'Son sekiz aralığın ortalamasını kullan; ham ve ortalama değeri aynı grafikte çizdir.',
      'OLED’in alt yarısına IR dalgasını kayan çizgi olarak çiz.',
    ],
  },

  'Nokia 5110 nem göstergesi (AHT20)': {
    aim: 'AHT20’nin ölçtüğü sıcaklık ve nemi Nokia 5110 ekranda yazı ve çubukla göstermek; çubuk uzunluğunu ekran genişliğine göre ölçeklemek.',
    theory: [
      'Nokia 5110 ekranı 84 × 48 pikseldir. Arka ışığı kapalıyken yalnız birkaç yüz mikroamper çektiği için pilli aygıtlara uygundur.',
      'Ekran beş hatla sürülür: CLK saat, DIN veri, DC komut/veri ayrımı, CE seçme, RST sıfırlama. Bu örnekte bitleri Uno yazılımla yollar, bu yüzden istenen pinler kullanılabilir.',
      'AHT20 aynı anda I2C hattındadır (A4, A5; adres 0x38). Sıcaklığı ve nemi 20 bitlik sayılarla verir; tipik doğruluğu ±0,3 °C ve ±%2’dir.',
      'Çubuğun uzunluğu (int)(h · 0,84) pikseldir: %100 nem 84 piksele, yani ekranın tamamına karşılık gelir.',
    ],
    design: [
      TAS,
      ['CLK, DIN, DC, CE, RST', 'D7, D6, D5, D4, D3', 'Adafruit_PCD8544(7, 6, 5, 4, 3) sırasıyla aynı'],
      ['Ekran beslemesi', '3,3 V', 'PCD8544 5 V’a dayanmaz'],
      ['Çubuk ölçeği', '0,84 piksel / %', '84 piksel genişlik / 100'],
      ['Kontrast', '55', 'Yazı koyu, zemin açık kalsın; her ekranda biraz farklıdır'],
    ],
    procedure: [
      'Simüle Et kipinde ekrandaki sıcaklık, nem yazısı ve çubuğu gör; seri port satırıyla karşılaştır.',
      'AHT1’e tıkla; Bağıl nem değerini %80 yap, çubuğun yeni uzunluğunu hesapla ve gör.',
      'Nemi %0 ve %100 yapıp çubuğun iki uç durumunu çiz.',
      'Sıcaklığı −5,5 °C yap; eksi işaretinin ve ondalığın ekranda doğru göründüğünü denetle.',
      'Koddaki (int)h yerine h, 1 yaz; nemin ondalıklı göründüğünü gör.',
      'Çubuğun üstüne 60. yüzdeye denk gelen piksele dikey bir çizgi ekle (drawFastVLine) ve konumunu hesapla.',
    ],
    expected: [
      BAS,
      ['Ekrandaki sıcaklık', fix(26.2, 1, '°C'), '26,2 °C'],
      ['Nem çubuğunun uzunluğu (%41)', fix(Math.trunc(41 * 0.84), 0, 'piksel'), '34 piksel'],
      ['Nem çubuğunun uzunluğu (%80)', fix(Math.trunc(80 * 0.84), 0, 'piksel'), '67 piksel'],
    ],
    errors: [
      'Ekran 5 V’a bağlanırsa → kararır ya da kalıcı bozulur → VCC’yi 3,3 V’a al; gerçek devrede sinyal hatlarına da 1–10 kΩ seri direnç ya da seviye dönüştürücü koy.',
      'lcd.display() unutulursa → ekran değişmez → çizim önce bellekte yapılır, display() ekrana yollar.',
      'setContrast değeri çok büyük seçilirse (gerçek ekranda) → bütün ekran siyah görünür; çok küçükse yazı kaybolur → 40–60 arasında dene.',
      'DC ile CE yer değiştirirse → ekranda rastgele noktalar çıkar ya da boş kalır → pin sırasını kart üzerindeki yazıdan izle.',
    ],
    questions: [
      '%65 nemde çubuk kaç pikseldir?',
      'Ekranın bütün görüntüsü bellekte kaç bayt yer tutar?',
      'AHT20’yi DHT11’e göre üstün kılan iki özellik nedir?',
      'Bir evde bağıl nemin hangi aralıkta olması istenir, dışına çıkınca ne olur?',
    ],
    answers: [
      `65 · 0,84 = ${fix(65 * 0.84, 1)}; (int) kesirli kısmı attığı için ${Math.trunc(65 * 0.84)} piksel.`,
      '84 × 48 = 4032 piksel; 8 piksel 1 bayt olduğundan 504 bayt. 128 × 64 OLED’in yarısı kadardır.',
      'Doğruluğu çok daha iyidir (±0,3 °C’a karşı ±2 °C) ve ondalıklı ölçer. Ayrıca I2C kullandığı için başka sensörlerle aynı hattı paylaşır.',
      'Genellikle %40–60 önerilir. Uzun süre %60’ın üstünde küf oluşur; %30’un altında boğaz ve göz kurur, statik elektrik artar.',
    ],
    extend: [
      'Nem %60’ı geçince ekrana “HAVALANDIR” yazdır ve D8’deki buzzer’ı kısa öttür.',
      'Son 84 ölçümü saklayıp her sütunu bir ölçüm olan nem grafiği çiz.',
      'Sıcaklık ve nemden çiy noktasını hesaplayıp üçüncü satıra yaz.',
    ],
  },

  'Enkoderli motor devir ölçer (N20 + DRV8833)': {
    aim: 'Redüktörlü motorun milindeki enkoderin darbelerini kesmeyle sayıp devrini hesaplamak; yük arttıkça devrin düştüğünü, akımın arttığını ölçmek.',
    theory: [
      'Enkoder motor milinin her turunda 7 darbe verir. Dişli kutusu 1:100 olduğundan çıkış milinin bir turu 700 darbe eder.',
      'Program 0,5 saniyede gelen darbeyi sayar. Dakikaya çevirmek için 120 ile çarpıp 700’e böler: devir = n · 120 / 700.',
      'attachInterrupt her yükselen kenarda sayaç işlevini çağırır. Sayı okunup sıfırlanırken kesmeler kapatılır, yoksa araya giren darbe kaybolur.',
      'Motor dönerken besleme gerilimine karşı ters gerilim üretir ve bu devirle orantılıdır. Yük devri düşürünce ters gerilim azalır, akım artar.',
      'Yaklaşık bağıntı: devir ∝ (6 V − I · 8,4 Ω). 8,4 Ω, sargının ve sürücünün toplam direncidir.',
    ],
    design: [
      TAS,
      ['AIN1 / AIN2', 'D5 / D6', 'İkisi de PWM pini; hız ve yön programla ayarlanabilir'],
      ['C1', 'D2', 'Kesme girişi; C2 (D3) yön bulmak için ayrıldı'],
      ['Sayma süresi', '0,5 s', '150 dev/dk’da yaklaşık 875 darbe: hem hızlı hem ince ölçüm'],
      ['Motor beslemesi', '6 V, ayrı pil', 'Uno’nun 5 V çıkışı motorun kalkış akımını veremez; GND’ler ortak'],
    ],
    procedure: [
      'Simüle Et kipinde seri porttaki devri oku; M1’e tıklayıp motor akımını yaz.',
      'M1’in Mildeki yük değerini %20, %50 ve %100 yap; her birinde devir ve akımı tabloya ekle.',
      'Devir–akım grafiğini çiz; noktaların azalan bir doğru üzerinde olduğunu gör.',
      'Yükü sıfırla, V1’i 3 V yap; devrin yarısından biraz aza indiğini ölç ve nedenini düşün.',
      'Kodda 5 LOW, 6 HIGH yaparak motoru ters döndür. Devrin yine artı yazıldığını, çünkü tek kanalın yönü bilemediğini gör.',
      'digitalWrite(5, HIGH) yerine analogWrite(5, 128) yaz; devri yüksüz ve %50 yükte ölç. Yarım PWM’in devri neden tam yarıya indirmediğini tartış.',
    ],
    expected: [
      BAS,
      ['Devir (yüksüz, 6 V)', fix(n20(6, 0.04), 0, 'dev/dk'), '151 dev/dk'],
      ['Devir (yük %50)', fix(n20(6, 0.29), 0, 'dev/dk'), '94 dev/dk'],
      ['Motor akımı (yük %50)', si(0.04 + 0.5 * 0.5, 'A'), '290 mA'],
      ['Devir (yüksüz, 3 V)', fix(n20(3, 0.04), 0, 'dev/dk'), '70 dev/dk'],
    ],
    errors: [
      'Pilin eksisi Uno’nun GND’sine bağlanmazsa → motor dönmez ya da devir 0 okunur → bütün GND’leri birleştir.',
      'Enkoderin C1 ucu kesmesi olmayan bir pine takılırsa → devir hep 0 yazar → D2 ya da D3’ü kullan.',
      'Sayaç değişkeni volatile ya da long değilse → değer değişmez ya da taşar → volatile long darbe yaz.',
      'DRV8833’ün EEP (nSLEEP) ucu GND’ye çekilirse → sürücü uyur, motor hiç dönmez → ucu boş bırak; kart üzerindeki direnç onu yüksekte tutar.',
      'n · 120 / 700 yerine n / 700 · 120 yazılırsa → tam sayı bölmesi yüzünden devir 0 ya da 120 çıkar → önce çarp, sonra böl.',
    ],
    questions: [
      '0,5 saniyelik sayımda bir darbe kaç dev/dk’ya karşılık gelir?',
      'Çıkış miline 32 mm çaplı tekerlek takılırsa 151 dev/dk’da araç saniyede kaç santimetre gider?',
      'Gerilim yarıya inince devir neden tam yarıya değil biraz daha aza iniyor?',
      'Yönü de ölçmek için C2 nasıl kullanılır?',
    ],
    answers: [
      `120 / 700 ≈ ${fix(120 / 700, 2)} dev/dk. Program tam sayı kullandığı için ekrandaki en küçük değişim 1 dev/dk’dır.`,
      `Çevre π · 3,2 cm = ${fix(Math.PI * 3.2, 1, 'cm')}; 151 / 60 · ${fix(Math.PI * 3.2, 1)} ≈ ${fix((151 / 60) * Math.PI * 3.2, 0, 'cm/s')}.`,
      'Motor yüksüzken bile sürtünmeyi yenmek için yaklaşık 40 mA çeker. Bunun dirençte düşürdüğü 0,33 V iki durumda da aynıdır; 3 V’un içindeki payı daha büyüktür.',
      'C1 yükselirken C2’nin durumuna bakılır: C2 düşükse bir yön, yüksekse öteki yöndür. Kesme işlevinde buna göre darbe artırılır ya da azaltılır.',
    ],
    extend: [
      'Potansiyometreyle hedef devir belirle, PWM’i ölçülen devre göre artırıp azaltan basit bir hız denetleyicisi yaz.',
      'Darbeleri sayıp mili tam 10 tur döndürdükten sonra durdur.',
      'DRV8833’ün ikinci kanalına bir N20 daha bağla ve iki motorun devrini eşitleyen kod yaz.',
    ],
  },

  'El hareketiyle LED (APDS-9960)': {
    aim: 'Elin sensör üzerindeki hareket yönünü APDS-9960 ile algılayıp ilgili LED’i yakmak; dokunmadan çalışan bir kumanda mantığı kurmak.',
    theory: [
      'Sensör kızılötesi ışık yayar ve elden yansıyanı dört ayrı yöne bakan ışık algılayıcıyla ölçer.',
      'El soldan sağa geçerken önce bir yandaki, sonra öteki yandaki algılayıcı parlak görür. Hangisinin önce değiştiği yönü verir.',
      'Kütüphane bu dört eğriyi değerlendirip tek sonuç döndürür: YUKARI, AŞAĞI, SOLA, SAĞA ya da hareket yok.',
      'goster(pin) işlevi üç pine de yazar: yalnız istenen pin 1, ötekiler 0 olur. Böylece aynı anda tek LED yanar ve yeni hareket gelene kadar yanık kalır.',
    ],
    design: [
      TAS,
      ['Besleme', '3,3 V', 'APDS-9960 5 V’a dayanmaz; kart üzerindeki yazıya bak'],
      ['LED’ler', 'D5, D6, D7', 'Sol, orta (yukarı/aşağı), sağ'],
      ['R1–R3', '220 Ω', 'LED’lere yaklaşık 11–13 mA'],
      ['Okuma aralığı', '50 ms', 'El hareketi saniyenin onda birkaçı sürdüğü için yeterince sık'],
    ],
    procedure: [
      'Simüle Et kipinde GST1’e tıkla; El hareketi seçimini sırayla Sola, Sağa, Yukarı ve Aşağı yap.',
      'Her seçimde yanık LED’i ve seri port mesajını tabloya yaz.',
      '“Hareket yok” seç; son LED’in yanık kaldığını gör ve nedenini koddan bul.',
      'Üç LED’in akımlarını sırayla yanarken oku; renklere göre farkı açıkla.',
      'Yukarı ve Aşağı aynı LED’i yakıyor. Koda ayrı koşul ekleyerek Yukarı’da LED2’yi sürekli yak, Aşağı’da üç LED’i de söndür.',
      'goster işlevinden sonra delay(300) ve goster(0) ekleyip LED’in kısa süre yanmasını sağla.',
    ],
    expected: [
      BAS,
      ['Kırmızı LED1 akımı (sola)', si(iPin('red'), 'A'), '12,7 mA'],
      ['Yeşil LED3 akımı (sağa)', si(iPin('green'), 'A'), '11,5 mA'],
      ['Sarı LED2 akımı (yukarı)', si(iPin('yellow'), 'A'), '12,1 mA'],
      ['Aşağı harekette seri port', 'Yukari/Asagi', 'Yukari/Asagi'],
    ],
    errors: [
      'enableProximity(true) çağrılmazsa (gerçek sensörde) → hiçbir hareket algılanmaz → el hareketi ölçümü yakınlık algısıyla başlar; ikisini de aç.',
      'Sensör 5 V’a bağlanırsa → bozulur → 3,3 V pinini kullan.',
      'El çok uzakta (20 cm’den fazla) sallanırsa (gerçek sensörde) → algılanmaz → 5–15 cm arasında, düz ve hızlı geçir.',
      'Kart ters monte edilirse → sola sallayınca sağ LED yanar → kartı çevir ya da koddaki LEFT ve RIGHT adlarını değiştir.',
    ],
    questions: [
      'Yalnız iki algılayıcıyla (sol ve sağ) hangi hareketler ayırt edilirdi, hangileri edilemezdi?',
      'Bu sensör neden güneş altında zorlanır?',
      'LED’in yanık kalması istenmiyorsa program nasıl değişir?',
      'Ameliyathane ya da mutfakta temassız kumandanın yararı nedir?',
    ],
    answers: [
      'Sola ve sağa ayırt edilirdi. Yukarı ve aşağı harekette iki algılayıcı aynı anda değişeceği için yön bulunamazdı.',
      'Güneş ışığında da güçlü kızılötesi vardır; algılayıcılar doyuma yaklaşır ve elden yansıyan küçük değişim seçilemez.',
      'goster(pin) çağrısının ardından millis() ile zaman tutulur, 300 ms sonra goster(0) çağrılır. delay da olur ama o sırada yeni hareket okunmaz.',
      'Düğmeye dokunulmadığı için mikrop, su ya da yağ bulaşmaz; eldiven çıkarmadan komut verilebilir.',
    ],
    extend: [
      'Sola/sağa hareketle DFPlayer’da önceki/sonraki parçaya geç.',
      'Yukarı/aşağı hareketle NeoPixel halkanın parlaklığını değiştir.',
      'Sensörün renk okuma kipini kullanıp önündeki yüzeyin rengini seri porta yazdır.',
    ],
  },

  'Alkol buharı göstergesi (MQ-3)': {
    aim: 'MQ-3 gaz sensörünün analog çıkışını okuyup alkol buharını yeşil, sarı ve kırmızı LED’lerle üç düzeyde göstermek; gaz sensörünün derişimle nasıl değiştiğini ölçmek.',
    safety: [
      'Bu devre alkolmetre değildir; sonucuna güvenerek araç kullanma kararı verme.',
      'Gerçek sensörün gövdesi ısıtıcı yüzünden elle tutulamayacak kadar ısınır. Alkolü yakınında dökme, ateşten uzak ve havalandırılan yerde çalış.',
    ],
    theory: [
      'MQ-3’ün içinde ısıtılmış kalay oksit bir yüzey vardır. Alkol buharı bu yüzeyin elektrik direncini düşürür.',
      'Sensörün direnci (Rs), karttaki yük direnciyle gerilim bölücü oluşturur. Alkol arttıkça Rs düşer, AO çıkışının gerilimi yükselir.',
      'İlişki doğrusal değildir: Rs yaklaşık olarak derişimin 0,64’üncü kuvvetiyle ters orantılı azalır. Derişim 10 katına çıkınca okuma 10 kat artmaz.',
      'Program okumayı iki eşikle üç bölgeye ayırır: 250’ye kadar TEMİZ, 250–450 AZ, 450’nin üstü ÇOK. Son bölgede 1500 Hz’lik ses de çalar.',
      'Isıtıcı sürekli yaklaşık 150 mA çeker; bu, Uno ve LED’lerin toplamından büyüktür.',
    ],
    design: [
      TAS,
      ['Alt eşik', '250', 'Yaklaşık 0,26 mg/L; temiz havadaki 150’nin belirgin üstünde'],
      ['Üst eşik', '450', 'Yaklaşık 1,05 mg/L'],
      ['LED’ler', 'D5, D6, D7', 'Trafik ışığı düzeni: yeşil, sarı, kırmızı'],
      ['Buzzer', 'D8', 'tone() ile ses; kırmızı bölgede LED’e bakmadan fark edilir'],
    ],
    procedure: [
      'Simüle Et kipinde MQ1’e tıkla; Alkol buharı 0,1 mg/L iken seri porttaki okumayı ve yanık LED’i yaz.',
      'Alkol buharını 0,3, 0,6, 1, 1,5 ve 5 mg/L yap; okumaları tabloya ekle ve okuma–derişim grafiğini çiz.',
      'Kaydırıcıyı 0,05’lik adımlarla artırıp kırmızı LED’in ve sesin hangi derişimde başladığını bul.',
      'MQ1’e tıklayıp ısıtıcı akımını, yeşil ve kırmızı LED yanarken LED akımlarını oku.',
      'Koddaki 250 ve 450 eşiklerini 300 ve 500 yap; geçiş derişimlerinin nasıl kaydığını yaz.',
      'Seri port sekmesini Grafik’e alıp kaydırıcıyı oynatarak eğriyi izle.',
    ],
    expected: [
      BAS,
      ['analogRead (0,1 mg/L)', String(mq3(0.1)), '151'],
      ['analogRead (0,6 mg/L)', String(mq3(0.6)), '361'],
      ['analogRead (1,5 mg/L)', String(mq3(1.5)), '507'],
      ['Kırmızı LED’in yandığı derişim', fix(0.4 * (2.37 / (1023 / 450 - 1)) ** (1 / 0.641), 2, 'mg/L'), '1,07 mg/L'],
      ['Yeşil LED1 akımı (0,1 mg/L)', si(iPin('green'), 'A'), '11,5 mA'],
    ],
    errors: [
      'Sensör ilk açıldığında hemen okunursa (gerçek sensörde) → değer yüksek başlar ve dakikalarca düşer → en az birkaç dakika, ilk kullanımda bir gün ısıt.',
      'AO yerine DO pini A0’a bağlanırsa → yalnız iki uç değer okunur → DO karttaki trimpotun eşiğini verir; ölçüm için AO’yu kullan.',
      'MQ-3 3,3 V’tan beslenirse → ısıtıcı yeterince ısınmaz, okuma çok düşük kalır → VCC’yi 5 V’a bağla.',
      'Birkaç MQ sensörü aynı anda Uno’nun 5 V pininden beslenirse → kart yeniden başlar → her biri 150 mA çeker; ayrı 5 V kaynak kullan.',
    ],
    questions: [
      'Derişim 0,1’den 1 mg/L’ye 10 kat artınca okuma kaç kat artar?',
      'Sensör yalnız alkole mi tepki verir?',
      'Isıtıcı 9 V, 500 mAh pille kaç saat çalışırdı (5 V’a kayıpsız çevrilirse)?',
      'Okuma eşik çevresinde oynarken LED’lerin sürekli değişmesi nasıl önlenir?',
    ],
    answers: [
      `151’den ${mq3(1)}’e çıkar: yaklaşık ${fix(mq3(1) / mq3(0.1), 1)} kat. Hem kuvvet 1’den küçük (0,64) hem de gerilim bölücü üst değerde sıkışır.`,
      'Hayır; benzin, kolonya, duman ve başka gazlar da direncini değiştirir. Bu yüzden tek MQ sensöründen “alkol var” diye kesin sonuç çıkarılamaz.',
      `Güç 5 V × 0,15 A = 0,75 W; pilin enerjisi 9 V × 0,5 Ah = 4,5 Wh: yaklaşık ${fix(4.5 / 0.75, 0, 'saat')}. Gerçekte 9 V pil bu akımda çok daha çabuk tükenir.`,
      'Yükselirken 450, düşerken 420 gibi iki ayrı eşik kullanılır (histerezis) ya da son 10 okumanın ortalaması alınır.',
    ],
    extend: [
      'OLED ekleyip okumayı çubuk grafikle ve üç düzeyin adıyla göster.',
      'Isınma süresini say: ilk 60 saniye boyunca sarı LED yanıp sönsün, ölçüm yapılmasın.',
      'Kırmızı bölgede röle ile küçük bir vantilatörü çalıştıran havalandırma denetleyicisi yap.',
    ],
  },
};

export default {
  ...entegre1,
  ...entegre2,
  ...entegre3,
  ...entegre4,
  ...modul1,
  ...modul2,
  ...olcum1,
  ...olcum2,
  ...modul3,
  ...modul4,
};
