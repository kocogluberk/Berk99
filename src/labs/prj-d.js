// Föy partisi prj-d (biçim: index.js): Analog devreler, Arduino oyun ve otomasyon, ESP32 ve Pico, Yeni parçalarla.
// Kuram sütunu aşağıdaki formüllerden hesaplanır. Simülasyon sütunu ölçülmüş değerdir; tests/labs-prj-d.test.js
// her satırı devreyi yeniden çalıştırarak doğrular.

const { log, exp, sqrt, PI } = Math;
const num = (x, d = 1) => x.toFixed(d).replace('.', ',').replace('-', '−');
const V = (x, d = 2) => `${num(x, d)} V`;
const A = (x, d = 3) => `${num(x, d)} A`;
const mA = (x, d = 1) => `${num(x * 1e3, d)} mA`;
const uA = (x, d = 1) => `${num(x * 1e6, d)} µA`;
const sn = (x, d = 2) => `${num(x, d)} s`;
const ms = (x, d = 0) => `${num(x * 1e3, d)} ms`;
const Hz = (x, d = 1) => `${num(x, d)} Hz`;
const yuzde = (x, d = 1) => `%${num(x * 100, d)}`;
const par = (a, b) => (a * b) / (a + b);

const OLCUM = ['Ölçüm', 'Kuram', 'Simülasyon'];
const TASARIM = ['Büyüklük', 'Değer', 'Nasıl seçildi'];

// Parça eğrileri (uygulamadaki modellerle aynı)
const ldr = (lx) => 10e3 * (lx / 10) ** -0.8; // LDR direnci (Ω)
const ldrLux = (r) => 10 * (10e3 / r) ** 1.25; // aynı eğrinin tersi (lx)
const ntcSicaklik = (r) => 1 / (1 / 298.15 + log(r / 10e3) / 3950) - 273.15; // 10 kΩ, B = 3950 (°C)

// ================================================================ Analog devreler

/** Merdiven lambası */
const merdiven = (() => {
  const [R2, C, beta] = [47e3, 100e-6, 1000];
  const Iled = (9 - 2.05 - 0.8) / 470;
  return { Iled, tau: R2 * C, Vtau: 1 + (9 - 1) * exp(-1), tSon: R2 * C * log((9 - 1) / ((Iled / beta) * R2)) };
})();

/** İki transistörlü flaşör: kollektör 9 − 1,5 V'a kadar çıkar (sönük LED yine de ≈ 1,5 V düşürür) */
const flasor = (C) => 2 * 47e3 * C * log((9 + 6.8) / (9 - 0.7));

/** LDR + transistör: LED yarı akımdayken (6,2 mA) gereken ışık */
const karanlik = (() => {
  const Ib = 6.2e-3 / 250;
  const Vd = 0.7 + Ib * 4700;
  return ldrLux(Vd / ((9 - Vd) / 22e3 - Ib));
})();

/** 555 PWM: yüksek ve düşük süre, pot konumu p (0–1), diyot ≈ 0,4 V */
const pwm555 = (p) => {
  const k = 10e-6 * log((9 - 0.4 - 3) / (9 - 0.4 - 6));
  const k2 = 10e-6 * log((6 - 0.4) / (3 - 0.4));
  const tH = (1e3 + p * 100e3) * k;
  const tL = (1 - p) * 100e3 * k2;
  return { T: tH + tL, D: tH / (tH + tL) };
};

const lm317 = (R2) => 1.25 * (1 + R2 / 240) + 50e-6 * R2;

const ANALOG_1 = {
  'Gecikmeli kapanan merdiven lambası': {
    aim: 'Butona bir kez basınca yanan ve bırakınca on saniyeden uzun süre yanık kalıp yavaşça sönen lambayı kurmak; bekleme süresinin direnç ve kondansatörle nasıl belirlendiğini ölçmek.',
    theory: [
      'Kondansatör küçük bir elektrik deposudur. BTN1’e basınca C₁ (100 µF) yalnızca 100 Ω’luk R₁ üzerinden, saniyenin yüzde biri kadar sürede dolar.',
      'Buton bırakılınca depo boşalmaya başlar ama tek çıkış yolu 47 kΩ’luk R₂ ve transistörün bazıdır. Zaman sabiti τ = R₂·C₁ = 4,7 s’dir: her τ kadar sürede gerilim farkının yaklaşık üçte ikisi biter.',
      'Q₁ bir Darlington transistördür (tek kılıfta art arda iki transistör). Bazına giren akımı yaklaşık 1000 katına çıkarır; bu yüzden C₁’den çekilen mikroamperler LED’i yakmaya yeter.',
      'LED, baz akımı I_LED/1000’in (≈ 13 µA) altına inene kadar tam parlak kalır, sonra yavaşça söner. Sönmenin başlama anı t ≈ τ·ln((9 V − V_BE)/(I_B·R₂)) ile bulunur.',
      'Simülasyondaki süre hesaptan yaklaşık %8 uzun çıkar: hesapta V_BE sabit 1 V alınır, gerçekte akım azaldıkça V_BE de düşer ve kondansatör biraz daha geç boşalır.',
    ],
    design: [
      TASARIM,
      ['R₁', '100 Ω', 'Buton kapanınca dolma akımını sınırlar; dolma yine de çok hızlıdır (R₁·C₁ = 10 ms)'],
      ['C₁', '100 µF, 16 V', '9 V için bir üst standart dayanma gerilimi seçildi'],
      ['R₂', '47 kΩ', `τ = R₂·C₁ = ${sn(merdiven.tau, 1)}`],
      ['R₃', '470 Ω', `LED akımı (9 − 2,05 − 0,8)/470 = ${mA(merdiven.Iled)}`],
    ],
    procedure: [
      'Simüle Et kipine geç. LED1’e bak: butona basmadan sönük olmalı.',
      'BTN1’i basılı tut. LED1’i seçip Canlı Ölçümler kartındaki akımı kaydet.',
      'C1’i seç; dolduktan sonraki gerilimini oku.',
      'BTN1’i bırak ve alt çubuktaki t süresini not et. 4,7 s sonra C1’in gerilimini yeniden oku.',
      'LED akımının ilk değerinin %90’ına düştüğü anı bul: bu, sönmenin başladığı andır. Bırakma anından geçen süreyi yaz.',
      'C1’in kapasitesini 220 µF yap ve 5. adımı tekrarla. Süre kaç katına çıktı?',
      'C1’i 100 µF’a geri al, R2’yi 100 kΩ yap ve süreyi yine ölç.',
    ],
    expected: [
      OLCUM,
      ['LED1 akımı (buton basılı)', mA(merdiven.Iled), '13,5 mA'],
      ['C1 gerilimi (dolu)', V(9, 1), '8,96 V'],
      ['C1 gerilimi (bıraktıktan 4,7 s sonra)', V(merdiven.Vtau), '3,92 V'],
      ['Sönmenin başlaması (LED akımı %90)', sn(merdiven.tSon, 1), '13,1 s'],
    ],
    errors: [
      'C1 ters takıldı → sahnede kondansatör patlar, lamba hiç beklemez → + ucu R1 tarafına, − ucu eksi hatta bağla, parçayı yenisiyle değiştir.',
      'R2 unutulup baz doğrudan C1’e bağlandı → kondansatör bir anda boşalır, lamba hemen söner → C1 ile baz arasına 47 kΩ koy.',
      'LED ters takıldı → buton basılıyken bile yanmaz, C1 ise dolar → anot artı hatta, katot R3 tarafında olmalı.',
      'Darlington yerine sıradan BC547 kullanıldı → lamba çok daha erken kararır → kazanç 1000 değil 250 civarı olduğundan R2’yi küçültüp C1’i büyütmek gerekir.',
    ],
    questions: [
      'Buton ne kadar kısa basılırsa basılsın bekleme süresi neden hemen hemen aynıdır?',
      'Lambanın iki kat uzun yanması için hangi iki değişiklikten birini yapabilirsin?',
      'Lamba neden birden değil de yavaşça söner?',
      'C1’in 16 V’luk seçilmesi ne anlama gelir? 6,3 V’luk olsaydı ne olurdu?',
      'Lamba sönükken pil boşalır mı?',
    ],
    answers: [
      'C₁, R₁·C₁ = 10 ms’lik zaman sabitiyle dolar; birkaç onda bir saniyelik basış bile kondansatörü 9 V’a kadar doldurur. Süreyi başlangıç gerilimi belirler, o da her seferinde aynıdır.',
      'C₁’i 200–220 µF ya da R₂’yi yaklaşık 100 kΩ yap; ikisi de τ’yu iki katına çıkarır. Ancak R₂ büyüyünce baz akımı küçülür, bu yüzden süre tam iki kat olmaz.',
      'Kondansatör gerilimi azaldıkça baz akımı, dolayısıyla LED akımı da yavaşça azalır. Transistör ara bölgede (aktif bölge) çalışır, açık-kapalı anahtar gibi davranmaz.',
      'Üzerindeki gerilim 16 V’u geçmemelidir; devrede en çok 9 V vardır. 6,3 V’luk bir kondansatör aşırı gerilimle bozulur, elektrolitik tipler patlayabilir.',
      'Neredeyse hiç: buton açıkken C₁’in kaynağa yolu yoktur, transistör kesimdedir; yalnız nanoamper düzeyinde sızıntı akar.',
    ],
    extend: [
      'LED ve R3 yerine 5 V röle ve ters paralel diyot koyup daha güçlü bir lambayı aynı gecikmeyle söndür.',
      'C1’e paralel, 100 Ω ile seri ikinci bir buton ekle: bu “hemen söndür” düğmesi olsun.',
      'Aydınlıkta boşuna yanmaması için BTN1’e seri, LDR ile sürülen bir transistör ekle.',
    ],
    safety: ['Elektrolitik kondansatörün + ve − ucu karıştırılırsa ısınır ve patlayabilir; gerçek devrede enerji vermeden önce yönü iki kez denetle.'],
  },

  'İki transistörlü flaşör (astable multivibratör)': {
    aim: 'Birbirini sırayla kapatan iki transistörle hiç entegre kullanmadan osilatör kurmak; yanıp sönme süresini hesaplayıp osiloskopla ya da Canlı Ölçümler kartıyla ölçmek.',
    theory: [
      'Q₁ iletime geçince kollektörü 7,5 V’tan yaklaşık 0 V’a düşer. C₁’in + ucu bu noktaya bağlıdır; kondansatör gerilimi bir anda değişemeyeceği için − ucu da aynı kadar aşağı iner ve Q₂’nin bazını eksi gerilime çekip Q₂’yi kapatır.',
      'Q₂’nin bazı R₄ (47 kΩ) üzerinden 9 V’a doğru yavaşça yükselir. 0,7 V’a ulaşınca Q₂ iletir ve bu kez C₂ üzerinden Q₁’i kapatır. Roller böyle değişir.',
      'Ders kitaplarındaki formül T = 2·0,693·R·C = 1,43 s verir; bu, kollektörün tam 9 V’a çıktığını varsayar.',
      'Bu devrede kollektör yükü bir LED’dir. LED sönükken bile yaklaşık 1,5 V düşürdüğünden kollektör 7,5 V’ta kalır, bazlar −8,3 V’a değil −6,8 V’a iner: T = 2·R·C·ln((9 + 6,8)/(9 − 0,7)).',
    ],
    design: [
      TASARIM,
      ['R₁ = R₂', '470 Ω', `LED akımı (9 − 1,9 − 0,1)/470 = ${mA(7 / 470)}`],
      ['R₃ = R₄', '47 kΩ', 'Baz akımı (9 − 0,7)/47 kΩ ≈ 0,18 mA; BC547’nin 250 kat kazancı LED akımına fazlasıyla yeter'],
      ['C₁ = C₂', '22 µF', `T = ${sn(flasor(22e-6))}; gözle rahat izlenen bir hız`],
    ],
    procedure: [
      'Simüle Et kipinde devreyi 5 saniye çalıştır; iki LED’in sırayla yandığını gör.',
      'Parçalar’dan Osiloskop ekle: CH1’i Q1’in kollektörüne, CH2’yi Q1’in bazına, GND’yi eksi hatta bağla. Zaman / bölmeyi 0,2 s yap.',
      'CH2’de bazın en düşük gerilimini, CH1’de kollektörün en yüksek gerilimini oku.',
      'Kollektörün art arda iki düşüşü arasındaki süreyi ölç; bu, periyottur. Canlı Ölçümler’deki frekansla karşılaştır.',
      'LED1’i seçip yanık haldeki en büyük akımı kaydet.',
      'C1 ve C2’yi 47 µF yap, periyodu yeniden ölç.',
      'Yalnız C1’i 22 µF’a geri al. İki LED’in yanma süreleri artık neden farklı?',
    ],
    expected: [
      OLCUM,
      ['Periyot T', sn(flasor(22e-6)), '1,27 s'],
      ['LED1 en büyük akımı', mA(7 / 470), '15,0 mA'],
      ['Q1 bazının en düşük gerilimi', V(0.7 - 7.5, 1), '−6,49 V'],
      ['Periyot (C1 = C2 = 47 µF)', sn(flasor(47e-6)), '2,71 s'],
    ],
    errors: [
      'Kondansatörlerin + ucu baz tarafına takıldı → flaşör çalışmaz ya da kondansatör ters gerilimle bozulur → + uçlar kollektörlere, − uçlar karşıdaki transistörün bazına gider.',
      'C1 ve C2’nin baz uçları çaprazlanmadı → iki LED birlikte ve sürekli yanar → Q1’in kollektöründen Q2’nin bazına, Q2’nin kollektöründen Q1’in bazına git.',
      'R3 ya da R4 bağlanmadı → bir transistör hiç iletmez, tek LED yanık kalır → her bazdan artı hatta 47 kΩ olmalı.',
      'Transistör bacakları E ve C ters takıldı → LED’ler sönük ya da düzensiz yanar → BC547’nin düz yüzü sana bakarken sıra C, B, E’dir.',
    ],
    questions: [
      'T = 2·0,693·R·C formülü bu devrede neden yaklaşık %13 büyük bir periyot verir?',
      'C₁ = 47 µF, C₂ = 22 µF olursa hangi LED daha uzun süre yanık kalır?',
      'R₃ ve R₄’ü 470 kΩ yaparsan süre uzar; ama devre neden sorun çıkarabilir?',
      'BC547’nin baz-emiter ucu en çok 6 V ters gerilime dayanır. Ölçtüğün en düşük baz gerilimi bu sınıra göre ne söylüyor?',
      'Bu devrede “giriş sinyali” yoktur. Yanıp sönme nereden başlar?',
    ],
    answers: [
      `Formül bazların −(9 − 0,7) V’a indiğini varsayar. LED’in düşümü yüzünden baz yalnız −6,5…−6,8 V’a iner, 0,7 V’a daha çabuk döner: ölçülen 1,27 s, 1,43 s’nin yaklaşık %89’udur.`,
      'C₁ Q₂’nin bazını eksiye iter; C₁ büyüyünce Q₂ daha uzun süre kapalı kalır. Q₂ kapalıyken Q₁ iletimdedir, yani LED1 daha uzun yanar (0,61·47 kΩ·47 µF ≈ 1,35 s).',
      'Baz akımı 8,3 V/470 kΩ ≈ 18 µA’e düşer, 250 kat kazançla en çok 4,4 mA kollektör akımı çıkar. LED’in istediği 15 mA sağlanamaz, transistör doyuma giremez ve LED sönük yanar.',
      '−6,49 V, 6 V’luk sınırı biraz aşıyor: jonksiyon ters kırılmaya girebilir. Gerçek devrede bazlara seri birer 1N4148 koymak ya da 6 V besleme kullanmak doğru olur.',
      'Transistörler, dirençler ve kondansatörler hiçbir zaman tam eş değildir. Enerji verilince biri biraz daha çabuk iletir, geri besleme bu küçük farkı büyütür ve salınım başlar.',
    ],
    extend: [
      'R3’ün yerine 10 kΩ sabit direnç ile 100 kΩ potansiyometreyi seri bağla; bir LED’in yanma süresini ayarlanabilir yap.',
      'LED2’nin yerine buzzer bağlayıp kesik kesik öten bir uyarı devresi yap.',
      'Aynı hızda çalışan 555 yanıp sönen LED projesini aç; parça sayısını, periyodu ve pil akımını karşılaştır.',
    ],
    safety: ['Elektrolitik kondansatörlerin yönüne dikkat et: + uçlar kollektör tarafındadır. Ters takılırsa ısınıp patlayabilir.'],
  },

  'Karanlıkta yanan lamba (LDR + transistör)': {
    aim: 'Işığı dirence çeviren LDR ile bir gerilim bölücü kurup hava kararınca LED’i kendiliğinden yakmak; hangi ışıkta yandığını hesaplayıp ölçmek.',
    theory: [
      'LDR, üzerine düşen ışık arttıkça direnci azalan parçadır. Uygulamadaki LDR 10 lx’te 10 kΩ, 300 lx’te (aydınlık oda) yaklaşık 660 Ω’dur.',
      'R₁ (22 kΩ) ile LDR bir gerilim bölücüdür: orta nokta gerilimi 9·R_LDR/(R₁ + R_LDR). Karanlıkta R_LDR büyür, orta nokta yükselir.',
      'BC547’nin iletmesi için bazında yaklaşık 0,7 V gerekir. Aydınlıkta orta nokta 0,26 V’tur, transistör kapalıdır; karanlıkta 0,7 V aşılır ve LED yanar.',
      'Geçiş ani değildir: baz akımı ışıkla yavaşça değiştiğinden LED 100 lx ile 40 lx arasında kademeli olarak parlar.',
    ],
    design: [
      TASARIM,
      ['R₁', '22 kΩ', 'LED yaklaşık 60 lx’te (loş oda) yarı parlaklığa gelsin diye; büyütülürse devre daha karanlıkta yanar'],
      ['R₂', '4,7 kΩ', 'Tam karanlıkta baz akımını (9 − 0,7)/(22 + 4,7) kΩ ≈ 0,3 mA ile sınırlar'],
      ['R₃', '470 Ω', `Beyaz LED akımı (9 − 3,1 − 0,1)/470 = ${mA(5.8 / 470)}`],
    ],
    procedure: [
      'Simüle Et’e geç. LDR1’i seç: Ortam ışığı 300 lx iken LED sönük olmalı.',
      'Parçalar’dan Voltmetre ekle; + ucunu R1–LDR1 birleşimine, − ucunu eksi hatta bağla. 300 lx’teki gerilimi yaz.',
      'Ortam ışığını 100, 80, 60, 40, 20, 10 ve 0 lx yap. Her adımda voltmetreyi ve LED1 akımını tabloya yaz.',
      'LED akımının en büyük değerin yarısına geldiği ışığı bul.',
      'R1’i 47 kΩ yap ve 3. adımı tekrarla: lamba artık hangi ışıkta yanıyor?',
      'R1’i 22 kΩ’a geri al. Devre analizi tablosunda Q1’in yanındaki etiketin kesim → aktif → doyum diye değiştiğini izle.',
    ],
    expected: [
      OLCUM,
      ['Bölücü gerilimi (300 lx)', V((9 * ldr(300)) / (22e3 + ldr(300))), '0,261 V'],
      ['LED akımı (300 lx)', 'yok', 'LED sönük'],
      ['LED akımı (10 lx)', mA(5.8 / 470), '12,4 mA'],
      ['LED’in yarı parlaklıkta olduğu ışık', `${num(karanlik, 0)} lx`, '61 lx'],
    ],
    errors: [
      'LDR ile R1’in yeri değişti → lamba aydınlıkta yanar, karanlıkta söner → LDR orta nokta ile eksi hat arasında olmalı.',
      'R2 atlanıp baz doğrudan bölücüye bağlandı → lamba yine çalışır ama karanlıkta baz gereğinden çok akım çeker, eşik kayar → 4,7 kΩ’u geri koy.',
      'LED’in direnci R3 unutuldu → LED akımı 40 mA’i aşar ve LED yanar → LED ile kollektör arasına 470 Ω koy.',
      'Gerçek kurulumda LED’in ışığı LDR’ye vuruyor → lamba titrer ya da yarı parlak kalır → LDR’yi LED’den uzağa, siyah bir boru içine al.',
    ],
    questions: [
      'R₁ büyütülürse lamba daha aydınlıkta mı, daha karanlıkta mı yanar?',
      'Aydınlıkta LED sönükken pilden akım çekilir mi? Yaklaşık ne kadar?',
      'Lamba neden bir anda değil kademeli yanıyor? Bunu keskinleştirmek için ne gerekir?',
      'Sokak lambalarında bu iş için neden sensör lambanın üst tarafına konur?',
    ],
    answers: [
      'Daha karanlıkta. Orta noktanın 0,7 V’a çıkması için R_LDR’nin R₁ ile aynı oranda büyümesi gerekir; LDR direnci ise ancak ışık azalınca büyür.',
      `Evet: R₁ ve LDR üzerinden 9 V/(22 kΩ + 0,66 kΩ) ≈ ${mA(9 / (22e3 + ldr(300)), 2)}. 500 mAh’lik 9 V pili yalnız bu akım bile yaklaşık 50 günde bitirir.`,
      'Transistör aktif bölgede baz akımıyla orantılı iletir, baz akımı da ışıkla yavaş değişir. Bir karşılaştırıcı (LM358) ve pozitif geri besleme eklenirse geçiş keskin olur.',
      'Lambanın kendi ışığı sensöre gelirse lamba yanınca “gündüz” sanıp söner, sönünce yine yanar. Sensörü yukarı bakacak ve lamba ışığını görmeyecek biçimde koymak bu salınımı önler.',
    ],
    extend: [
      'R1’in yerine 100 kΩ potansiyometre koyup eşiği ayarlanabilir yap.',
      'LED yerine röle modülü sürerek daha güçlü bir lambayı aç.',
      'Histerezisli alacakaranlık anahtarı projesiyle karşılaştır: hangisi alacakaranlıkta daha kararlı?',
    ],
  },

  'Dokunmatik anahtar (Darlington)': {
    aim: 'Parmağın 1 MΩ’luk direncinden geçen birkaç mikroamperle bir LED yakmak ve Darlington transistörün akım kazancını ölçmek.',
    theory: [
      'Kuru parmak derisi kötü bir iletkendir; iki metal uç arasındaki direnci megaohm düzeyindedir. Devrede bu direnci R₁ = 1 MΩ temsil eder, BTN1 dokunma anıdır.',
      '9 V, 1 MΩ’dan yalnızca 8 µA kadar akım geçirir. Bu akım LED’i doğrudan yakamaz: LED yaklaşık bin kat fazlasını ister.',
      'Darlington transistör (TIP120) içinde art arda iki transistör barındırır: ilkinin çıkışı ikincinin bazını besler ve kazançlar çarpılır. Toplam kazanç β ≈ 1000’dir: I_C = β·I_B.',
      'R₁ küçülünce kollektör akımını artık β değil, LED’in seri direnci belirler: I = (9 − V_LED − V_CE)/R₂. Bu duruma doyum denir.',
    ],
    design: [
      TASARIM,
      ['R₁', '1 MΩ', 'Kuru parmağın tipik direnci; gerçek devrede yerini iki dokunma plakası alır'],
      ['β', '1000', 'TIP120’nin tipik kazancı'],
      ['R₂', '470 Ω', `Mavi LED için en çok (9 − 3,0 − 0,7)/470 = ${mA(5.3 / 470)}`],
    ],
    procedure: [
      'Simüle Et kipinde BTN1’i basılı tut ve mavi LED’in yandığını gör.',
      'R1’i seç, üzerinden geçen akımı oku: bu baz akımıdır (mikroamper).',
      'LED1’i seç, akımını oku. İki akımın oranını hesapla; bu, transistörün kazancıdır.',
      'BTN1 basılıyken R1’i 470 kΩ, sonra 100 kΩ yap; her birinde LED akımını yaz. BTN1’i basılı kilitlemek için çift tıkla.',
      'R1 = 100 kΩ iken LED akımının neden artık R1 ile büyümediğini Devre analizi tablosundaki Q1 gerilimine bakarak açıkla.',
      'R1’i 1 MΩ’a geri al; Q1’in yerine BC547 koyup (bacaklar C-B-E) LED’in ne kadar söneceğini dene.',
    ],
    expected: [
      OLCUM,
      ['R1 akımı (baz akımı)', uA(8 / 1e6), '8,24 µA'],
      ['LED akımı (R1 = 1 MΩ)', mA(1000 * (8 / 1e6)), '8,23 mA'],
      ['LED akımı (R1 = 100 kΩ, doyum)', mA(5.3 / 470), '11,4 mA'],
    ],
    errors: [
      'TIP120’nin bacak sırası BC547 gibi sanıldı → LED hiç yanmaz → TIP120’de sıra B, C, E’dir; metal sırt kollektördür.',
      'Baz boşta bırakıldı, buton takılmadı → gerçek devrede LED elini yaklaştırınca kendiliğinden titrer → baz ile emiter arasına 10 MΩ koyarak gürültü akımını toprağa akıt.',
      'R1 yerine kısa devre teli kullanıldı → baz akımı sınırsız kalır, transistör bozulur → dokunma plakalarına her zaman seri en az 100 kΩ bırak.',
    ],
    questions: [
      'Kazancı 250 olan tek bir BC547 kullanılsaydı LED akımı yaklaşık kaç mA olurdu?',
      'Darlington transistörün V_BE’si neden sıradan transistörün yaklaşık iki katıdır?',
      'Islak parmak direnci 100 kΩ’a kadar düşürebilir. LED akımı neden on katına çıkmaz?',
      'Bu devre dokunmatik telefon ekranıyla aynı ilkeyle mi çalışır?',
    ],
    answers: [
      '250 × 8,3 µA ≈ 2,1 mA. LED loş yanardı; Darlington aynı baz akımıyla dört kat akım geçirir.',
      'Baz ile emiter arasında art arda iki jonksiyon vardır, gerilimleri toplanır. Büyük akımda yaklaşık 1,4 V, bu devredeki mikroamperlerde 1 V’un altındadır.',
      `Transistör doyuma girer; üzerinde yalnız ≈ 0,6 V kalır ve akımı R₂ sınırlar: (9 − 3,0 − 0,7)/470 ≈ ${mA(5.3 / 470)}. Fazladan baz akımının yararı kalmaz.`,
      'Hayır. Bu devre deriden geçen gerçek akımı (dirençsel) kullanır; telefon ekranı ve TTP223 modülü parmağın oluşturduğu sığayı (kapasiteyi) ölçer, bu yüzden camın arkasından da çalışır.',
    ],
    extend: [
      'Baz ile emiter arasına 10 µF kondansatör ekle: parmağını çekince LED bir süre daha yansın.',
      'LED yerine röle ve ters paralel diyot bağla; dokununca bir motor çalışsın.',
      'Aynı işi TTP223 dokunmatik sensör ve tek transistörle kur, iki yöntemi karşılaştır.',
    ],
    safety: ['Dokunma devresini yalnız pille besle. Şebekeye bağlı bir kaynakta parmakla dokunulan uç çarpılma tehlikesi doğurur.'],
  },

  'Sıcaklık alarmı (NTC + LM358)': {
    aim: 'NTC’li gerilim bölücü ile potansiyometrenin verdiği eşiği op-amp karşılaştırıcıda yarıştırmak; alarmın kaç °C’de çaldığını hesaplayıp ölçmek.',
    theory: [
      'NTC, ısındıkça direnci düşen sensördür: R(T) = 10 kΩ·e^(3950·(1/T − 1/298,15)); T kelvin cinsindendir. 25 °C’de 10 kΩ, 35 °C’de yaklaşık 6,5 kΩ’dur.',
      'NTC üstte, R₁ = 10 kΩ altta olduğu için IN1+ gerilimi 9·R₁/(R₁ + R_NTC) sıcaklıkla yükselir: 25 °C’de tam 4,5 V.',
      'Potansiyometrenin orta ucu eşiği verir: %60 konumda IN1− = 0,6·9 = 5,4 V.',
      'LM358 burada geri beslemesiz, karşılaştırıcı olarak çalışır: IN1+ > IN1− olunca çıkış besleme geriliminin yaklaşık 1,5 V altına fırlar, buzzer ve LED çalışır.',
      'Alarm noktası: R_NTC = R₁·(9 − 5,4)/5,4 = 6,67 kΩ. Bu direnç NTC eğrisinde yaklaşık 34,4 °C’ye karşılık gelir.',
    ],
    design: [
      TASARIM,
      ['R₁', '10 kΩ', 'NTC’nin 25 °C direncine eşit: bölücü en çok bu noktada duyarlıdır'],
      ['POT1 konumu', '%60', 'Eşik 5,4 V → 34,4 °C'],
      ['R₂', '470 Ω', 'LED akımı (6,6 − 1,9)/470 = 10 mA'],
      ['Buzzer', '200 Ω', '6,6 V’ta 33 mA; LM358’in verebileceği akımın üst sınırına yakındır'],
    ],
    procedure: [
      'İki Voltmetre ekle: biri IN1+ (NTC–R1 birleşimi), öteki IN1− (POT1 orta ucu) ile eksi hat arasına.',
      '25 °C’de iki gerilimi oku. Hangisi büyük? Buzzer neden susuyor?',
      'TH1’in sıcaklığını birer derece artır. Her adımda IN1+’yı yaz ve buzzer’ın öttüğü ilk dereceyi bul.',
      'Alarm çalarken LED1 ve BZ1 akımlarını kaydet.',
      'POT1’i %70 yap. Yeni alarm sıcaklığını önce hesapla, sonra ölç.',
      'TH1’i alarm noktasının bir derece altında ve üstünde birkaç kez gezdir: çıkışın hemen değiştiğini gör.',
    ],
    expected: [
      OLCUM,
      ['IN1+ gerilimi (25 °C)', V(4.5), '4,50 V'],
      ['IN1− eşik gerilimi', V(5.4), '5,40 V'],
      ['Alarm sıcaklığı', `${num(ntcSicaklik((10e3 * 3.6) / 5.4))} °C`, '34,4 °C'],
      ['LED akımı (alarmda)', mA((6.6 - 1.9) / 470), '10,0 mA'],
      ['Buzzer akımı (alarmda)', mA(6.6 / 200), '32,9 mA'],
    ],
    errors: [
      'NTC ile R1 yer değiştirdi → alarm ısınınca susar, soğuyunca öter → NTC artı hat ile IN1+ arasında olmalı.',
      'IN1+ ile IN1− karıştırıldı → oda sıcaklığında alarm sürekli çalar → bölücü 3. bacağa, potansiyometre 2. bacağa gider.',
      'LM358’in 8. bacağına besleme verilmedi → çıkış hep 0 V kalır → 8. bacak artı hatta, 4. bacak eksi hatta.',
      'Eşik çevresinde alarm tıkır tıkır açılıp kapanıyor → sıcaklık eşikte dalgalanıyor → çıkıştan IN1+’ya 1 MΩ direnç koyarak histerezis ver.',
    ],
    questions: [
      'POT1 %50 konumda olsaydı alarm kaç °C’de çalardı?',
      'Pil zamanla 9 V’tan 7 V’a düşse alarm sıcaklığı değişir mi?',
      'Bölücüde R₁ neden NTC’nin 25 °C direncine eşit seçildi?',
      'Buzzer 33 mA çekiyor. Daha güçlü bir siren kullanmak istersen devreye ne eklersin?',
      'Alarmın soğuyunca çalmasını istiyorsan (donma uyarısı) en az hangi değişikliği yaparsın?',
    ],
    answers: [
      'Eşik 4,5 V olurdu; R_NTC = R₁ = 10 kΩ, yani tam 25 °C. Alarm oda sıcaklığında kararsızca çalardı.',
      'Hemen hemen değişmez. İki bölücü de aynı kaynaktan beslenir, ikisi de aynı oranda düşer; karşılaştırılan şey oranlardır.',
      'Bölücünün gerilim değişimi, iki direnç eşitken en büyüktür. Bir direnç ötekinden çok büyük olursa çıkış raylardan birine yapışır ve sıcaklığa az tepki verir.',
      'LM358 çıkışına baz direnciyle bir transistör ya da MOSFET ekler, sireni onunla sürersin. Op-amp yalnız birkaç miliamper verir ve ısınmaz.',
      'IN1+ ile IN1− bağlantılarını değiştirmek ya da NTC ile R₁’in yerini değiştirmek yeterlidir.',
    ],
    extend: [
      'Çıkıştan IN1+’ya 100 kΩ ekleyip alarmın açma ve kapama sıcaklıklarını ayrı ayrı ölç.',
      'LM358’in boştaki ikinci yarısını kullanıp ikinci, daha yüksek bir eşikte yanan kırmızı LED ekle.',
      'Buzzer yerine MOSFET ve 12 V fan bağla: aşırı ısınınca kendiliğinden soğutan devre.',
    ],
  },

  '555 ile motor hız kontrolü (PWM)': {
    aim: '555’in doluluk oranını frekansı bozmadan potansiyometreyle ayarlamak ve MOSFET üzerinden motorun ortalama akımını, yani hızını değiştirmek.',
    theory: [
      'PWM’de motora kısmadan tam gerilim verilir ama kısa aralıklarla kesilir. Motorun gördüğü ortalama gerilim, doluluk oranı D ile orantılıdır: V_ort = D·V.',
      '555 kararsız (astable) çalışır: C₁, besleme geriliminin 1/3’ü ile 2/3’ü arasında (3 V – 6 V) dolup boşalır. Dolarken çıkış yüksek, boşalırken düşüktür.',
      'D₁ ve D₂ yolları ayırır: C₁, R₁ + potansiyometrenin bir parçası üzerinden dolar, öteki parçası üzerinden boşalır. Orta uç kayınca biri uzar, öteki kısalır; toplam değişmez.',
      'Doluluk: D = (R₁ + p·100 kΩ)/(R₁ + 100 kΩ). Periyot: T ≈ (R₁ + 100 kΩ)·C₁·0,767; 0,767 çarpanı diyotların ≈ 0,4 V düşümünü içerir (diyotsuz 0,693 olurdu).',
      'Q₁ yalnızca açık ya da kapalıdır, bu yüzden az ısınır. D₃, motor sargısının kesilme anındaki akımına yol verir.',
    ],
    design: [
      TASARIM,
      ['R₁', '1 kΩ', 'Potansiyometre uçta iken bile 7. bacak akımını 9 mA ile sınırlar'],
      ['POT1, C₁', '100 kΩ, 10 µF', `T = ${sn(pwm555(0.5).T)}: darbeleri gözle görebilmek için bilerek yavaş`],
      ['Q₁', 'IRLZ44N', 'Kapısı 8,8 V ile sürülür; iç direnci miliohm düzeyindedir'],
      ['D₃', '1N4007', 'Motor akımı 0,44 A; 1 A’lik diyot yeterli'],
    ],
    procedure: [
      'Simüle Et’e geç; motorun kesik kesik döndüğünü gör. Hızı 0,25× yaparak darbeleri yavaş izle.',
      'Osiloskop ekle: CH1’i 555’in OUT bacağına, CH2’yi C1’in + ucuna, GND’yi eksi hatta bağla. Zaman / bölmeyi 0,2 s seç.',
      'CH2’de C1’in dolup boşaldığı iki gerilimi oku; besleme geriliminin üçte biri ve üçte ikisiyle karşılaştır.',
      'POT1 %50 iken periyodu ve çıkışın yüksek kaldığı süreyi ölç; doluluğu hesapla.',
      'POT1’i %20 ve %80 yap; doluluk ve periyodu yeniden ölç. Periyot değişti mi?',
      'M1’i seçip iletim anındaki akımı oku. Doluluk ile çarpıp ortalama akımı hesapla.',
      'C1’i 1 µF yap: motor artık daha düzgün mü dönüyor?',
    ],
    expected: [
      OLCUM,
      ['Periyot (POT1 %50)', sn(pwm555(0.5).T, 3), '0,756 s'],
      ['Doluluk (POT1 %20)', yuzde(pwm555(0.2).D), '%20,7'],
      ['Doluluk (POT1 %80)', yuzde(pwm555(0.8).D), '%80,3'],
      ['Motorun iletim akımı', A(9 / 20.5), '0,438 A'],
    ],
    errors: [
      'D1 ve D2 aynı yöne takıldı → kondansatör yalnız dolar ya da yalnız boşalır, çıkış takılıp kalır → bir diyotun anodu, ötekinin katodu C1’e bakmalı.',
      'D3 unutuldu → gerçek devrede MOSFET kesilirken motor uçlarında onlarca voltluk iğneler oluşur ve Q1 delinir → katodu artı hatta gelecek biçimde motora ters paralel bağla.',
      'Motor doğrudan 555’in 3. bacağına bağlandı → 555 ısınır, gerilimi düşer → motoru MOSFET ile sür; 555’e yalnız kapıyı bırak.',
      'RESET (4. bacak) boşta kaldı → çıkış rastgele kesilir → 4. bacağı artı hatta bağla.',
    ],
    questions: [
      'Motorun titremeden dönmesi için frekansı 1 kHz’e çıkarmak istersen C₁ kaç olmalı?',
      'Hızı motora seri direnç koyarak ayarlamak neden kötü bir yöntemdir?',
      'POT1 sıfıra getirildiğinde doluluk neden tam %0 olmaz?',
      'Diyotlar olmasaydı doluluk %50’nin altına inebilir miydi?',
      'Q₁’in ısı kaybı kaç mW’tır (0,44 A’de V_DS ≈ 6,5 mV)?',
    ],
    answers: [
      `T = 0,767·101 kΩ·C₁ = 1 ms olmalı; C₁ ≈ ${num(1e-3 / (0.767 * 101e3) / 1e-9, 0)} nF. Standart 10 nF ile yaklaşık 1,3 kHz elde edilir.`,
      'Direnç motordan kestiği gücü ısıya çevirir ve kalkışta motorun torkunu düşürür. PWM’de anahtar ya tam açıktır ya tam kapalı, kayıp çok küçüktür.',
      `Dolma yolunda R₁ = 1 kΩ hep kalır: D = 1/101 ≈ ${yuzde(1 / 101)}. Potansiyometre uçtayken bile çok kısa bir darbe vardır.`,
      'Hayır. Klasik bağlantıda C₁ R₁ + R₂ üzerinden dolar, yalnız R₂ üzerinden boşalır; dolma hep daha uzundur ve doluluk %50’nin üstünde kalır.',
      'P = 0,44 A × 6,5 mV ≈ 2,9 mW. Bu yüzden soğutucu gerekmez.',
    ],
    extend: [
      'Motor yerine 470 Ω ile bir LED bağla; aynı devre LED kısıcı (dimmer) olur.',
      '10 µF yerine 0,1 µF tak, frekansı ölç; motorun akımını osiloskopla izle.',
      'POT1 yerine 1 kΩ ile seri NTC koyarak ısındıkça hızlanan bir fan sürücüsü tasarla.',
    ],
  },

  'Koşan ışık (555 + CD4017)': {
    aim: '555’in ürettiği saat darbelerini CD4017 onluk sayıcıya verip beş LED’i sırayla yakmak; saat periyodunu ve tur süresini ölçmek.',
    theory: [
      '555 kararsız çalışarak düzenli darbe üretir: T = 0,693·(R₁ + 2·R₂)·C₁. Buradaki 1 kΩ, 47 kΩ ve 10 µF ile T ≈ 0,66 s olur.',
      'CD4017’nin on çıkışından her an yalnız biri yüksektir. CLK girişindeki her yükselen kenarda yüksek seviye bir sonraki çıkışa geçer: Q0 → Q1 → Q2…',
      'Q5 çıkışı RST ucuna bağlıdır. Sıra Q5’e gelince sayıcı kendini hemen sıfırlar; bu yüzden yalnız beş LED dolaşır. Bir tur 5·T sürer.',
      'Aynı anda tek LED yandığından beş LED tek bir R₃ direncini paylaşabilir.',
    ],
    design: [
      TASARIM,
      ['R₁, R₂, C₁', '1 kΩ, 47 kΩ, 10 µF', `T = 0,693·95 kΩ·10 µF = ${sn(0.693 * 95e3 * 10e-6)}`],
      ['R₃', '470 Ω', 'CD4017 çıkışının ≈ 250 Ω’luk iç direnciyle birlikte LED akımını 8–10 mA’e indirir'],
      ['Q5 → RST', 'tel', 'Sayıcıyı 5’te başa döndürür'],
    ],
    procedure: [
      'Simüle Et’e geç; ışığın kırmızıdan beyaza yürüdüğünü ve başa döndüğünü gör.',
      'Mantık analizörü ekle: D0’ı CLK’ya, D1–D5’i Q0–Q4’e, GND’yi eksi hatta bağla. Seçince zamanlama diyagramı açılır.',
      'CLK’nın iki yükselen kenarı arasını ölç: saat periyodu.',
      'Q0’ın iki kez yüksek olması arasını ölç: tur süresi. Saat periyodunun kaç katı?',
      'LED1 ve LED5’i sırayla seçip yandıkları andaki akımı yaz. Neden farklılar?',
      'C1’i 2,2 µF yap: ışık kaç kat hızlandı?',
      'Q5–RST telini Q3–RST yap: kaç LED dolaşıyor?',
    ],
    expected: [
      OLCUM,
      ['Saat periyodu', sn(0.693 * 95e3 * 10e-6, 3), '0,665 s'],
      ['Bir tur süresi', sn(5 * 0.693 * 95e3 * 10e-6), '3,32 s'],
      ['LED1 (kırmızı) akımı', mA((9 - 1.9) / 720), '9,89 mA'],
      ['LED5 (beyaz) akımı', mA((9 - 3.05) / 720), '8,24 mA'],
    ],
    errors: [
      'RST boşta bırakıldı → sayıcı rastgele sıfırlanır ya da hiç ilerlemez → RST’yi Q5’e (ya da eksi hatta) bağla.',
      'INH (13. bacak) artı hatta bağlandı → ışık tek LED’de donar → INH eksi hatta olmalı.',
      '555’in 2. ve 6. bacakları birleştirilmedi → saat darbesi oluşmaz → ikisini C1’in + ucunda birleştir.',
      'LED’ler çıkışlara sırasız takıldı → ışık zıplayarak ilerler → CD4017’nin çıkış bacakları sırayla dizilmez: Q0 = 3, Q1 = 2, Q2 = 4, Q3 = 7, Q4 = 10.',
    ],
    questions: [
      'On LED’in tamamını dolaştırmak için hangi bağlantıyı değiştirirsin?',
      'Neden her LED’e ayrı direnç gerekmez?',
      'Kırmızı LED’in akımı beyazdan neden büyüktür?',
      'Işığın saniyede 10 LED ilerlemesi için C₁ yaklaşık kaç olmalı?',
      'Sayıcının CO çıkışı ne işe yarar?',
    ],
    answers: [
      'Q5–RST telini söküp RST’yi eksi hatta bağlarsın; sayıcı Q9’dan sonra kendiliğinden Q0’a döner.',
      'CD4017’de aynı anda tek çıkış yüksektir, akım yalnız o LED’den geçer. Ortak dirençten hiçbir zaman iki LED akımı birden akmaz.',
      'Kırmızı LED yaklaşık 1,9 V, beyaz yaklaşık 3,05 V düşürür. Aynı 720 Ω üzerinde kalan gerilim kırmızıda daha büyüktür: 7,1 V’a karşı 5,95 V.',
      `T = 0,1 s için C₁ = 0,1/(0,693·95 kΩ) ≈ ${num((0.1 / (0.693 * 95e3)) * 1e6)} µF; standart 1,5 µF seçilir.`,
      'CO, on darbede bir kez yükselir. İkinci bir CD4017’nin CLK ucuna bağlanırsa onlar basamağı sayılır; böylece 0–99 sayaç kurulur.',
    ],
    extend: [
      'R2 yerine 100 kΩ potansiyometre koyup hızı elle ayarlanır yap.',
      'Diyotlarla iki çıkışı aynı LED’e bağlayarak “gidip gelen” Kara Şimşek ışığı oluştur.',
      'Q5–RST telini söküp RST’yi eksi hatta al, mantık analizörünün D6 kanalına CO çıkışını bağla; kaç darbede bir yükseldiğini gör.',
    ],
  },

  'Ayarlı güç kaynağı (LM317)': {
    aim: 'LM317 ile çıkışı bir düğmeyle ayarlanan laboratuvar kaynağı kurmak; V = 1,25·(1 + R₂/R₁) bağıntısını ve regülatörün üst sınırını ölçerek göstermek.',
    theory: [
      'LM317 tek bir şey yapar: OUT ile ADJ uçları arasında hep 1,25 V tutar. R₁ = 240 Ω bu iki uca bağlı olduğundan üzerinden sabit 1,25/240 = 5,2 mA geçer.',
      'Bu akım ADJ’den toprağa giden R₂’den (potansiyometre) de geçer ve üzerinde ek gerilim oluşturur. Toplam: V_out = 1,25·(1 + R₂/R₁) + I_ADJ·R₂; I_ADJ ≈ 50 µA’dir ve katkısı küçüktür.',
      'Potansiyometre %40 konumda R₂ = 2 kΩ’dur: çıkış yaklaşık 11,8 V.',
      'Regülatör, girişten her zaman 1,5–2 V düşük kalır (düşüm gerilimi). 15 V girişte çıkış yaklaşık 13,4 V’u geçemez; düğme %50’nin üstüne çevrilse de gerilim artmaz.',
      'LM317 fazla gerilimi ısıya çevirir: P = (V_giriş − V_çıkış)·I.',
    ],
    design: [
      TASARIM,
      ['R₁', '240 Ω', 'Yüksüz çalışmada da en küçük yük akımını (birkaç mA) sağlar'],
      ['R₂ (POT1)', '0 – 5 kΩ', '1,25 V’tan başlar; 2,3 kΩ’dan sonra giriş gerilimi sınırlar'],
      ['C₁, C₂', '0,1 µF ve 10 µF', 'Giriş ve çıkışta gürültü ile salınımı bastırır'],
    ],
    procedure: [
      'VM1 voltmetresini izleyerek POT1’i %0 yap. En küçük çıkış gerilimini yaz.',
      'POT1’i %10’luk adımlarla %100’e kadar artır; her adımda VM1’i kaydet ve gerilim–konum grafiği çiz.',
      'Grafiğin düzleştiği konumu bul. PS1 giriş gerilimini 18 V yapıp aynı ölçümü tekrarla: sınır nereye kaydı?',
      'POT1’i %20 yap. R1’i seçip üzerindeki gerilimi oku: çıkış değişse de 1,25 V kalıyor mu?',
      'Çıkışa 100 Ω’luk, 1 W’lık bir yük direnci ekle ve Devre analizi tablosundan U1’in gücünü oku. Isınma uyarısı çıkıyor mu?',
      'Yük bağlıyken ve değilken VM1’i karşılaştır; regülasyonun ne kadar iyi olduğunu yaz.',
    ],
    expected: [
      OLCUM,
      ['Çıkış (POT1 %0)', V(lm317(0)), '1,25 V'],
      ['Çıkış (POT1 %20)', V(lm317(1000)), '6,51 V'],
      ['Çıkış (POT1 %40)', V(lm317(2000)), '11,76 V'],
      ['Çıkış (POT1 %100, sınırda)', V(15 - 1.6), '13,40 V'],
    ],
    errors: [
      'LM317’nin bacak sırası 7805 gibi sanıldı → çıkış girişe eşit olur ya da hiç gelmez → soldan sağa ADJ, OUT, IN.',
      'R1 ile potansiyometre yer değiştirdi → düğme neredeyse hiç etki etmez → 240 Ω OUT–ADJ arasında, potansiyometre ADJ–toprak arasında olmalı.',
      'Giriş ile çıkış farkı 2 V’un altında → çıkış ayarlanan değere ulaşmaz, girişteki dalgalanma çıkışa geçer → giriş gerilimini yükselt.',
      'Soğutucusuz büyük akım çekildi → LM317 ısınıp ısıl korumayla kesilir, gerilim düşer → soğutucu tak ya da giriş gerilimini çıkışa yaklaştır.',
    ],
    questions: [
      'Çıkışın 5 V olması için R₂ kaç ohm olmalı? Potansiyometre yüzde kaçta olur?',
      'Aynı devreyle 9 V pilden 9 V elde edilebilir mi?',
      '5 V çıkışta 0,5 A çekilirse LM317 kaç watt ısınır (giriş 15 V)?',
      'R₁ kopsa çıkış ne olur?',
      'Çıkış neden hiçbir zaman 1,25 V’un altına inemez?',
    ],
    answers: [
      `1,25·(1 + R₂/240) = 5 → R₂ = 720 Ω (I_ADJ katkısıyla ≈ 713 Ω). 5 kΩ’luk potansiyometrede yaklaşık %14.`,
      'Hayır. En az 1,5–2 V’luk giriş-çıkış farkı gerekir; 9 V pilden en çok yaklaşık 7–7,5 V alınır.',
      'P = (15 − 5)·0,5 = 5 W. Soğutucusuz TO-220 kılıf için çok fazladır; soğutucu şarttır.',
      'ADJ ucundan geçen 5,2 mA kesilir, ADJ toprağa yakın kalır ve çıkış yaklaşık 1,25 V’a iner. R₂ (potansiyometre) koparsa tersi olur: çıkış en üst sınıra fırlar ve yükü yakabilir.',
      'R₂ = 0 iken bile OUT–ADJ arasında 1,25 V bulunur; bu, entegrenin iç referans gerilimidir.',
    ],
    extend: [
      'POT1’e seri 1 kΩ koyup ayar aralığını 6,5 V’tan başlat; düğmenin duyarlılığı nasıl değişir?',
      'Sabit akım kaynağı kur: OUT–ADJ arasına R = 1,25/I koyup yükü ADJ’den besle ve LED’e seri dirençsiz 20 mA ver.',
      'Voltmetre yerine INA219 modülü ve Arduino ile gerilim ve akımı ekranda göster.',
    ],
  },

  'Su seviyesi uyarıcı (şamandıra)': {
    aim: 'Su yükselince mıknatısı reed anahtara yaklaşan şamandırayla alarm kurmak; küçük bir baz akımının buzzer ve LED’i birlikte nasıl çalıştırdığını ölçmek.',
    theory: [
      'Reed anahtar, cam tüp içinde iki ince metal dildir. Yanına mıknatıs gelince diller birbirini çeker ve kapanır. Suya hiçbir elektrikli uç girmez.',
      'S₁ kapanınca R₁ (10 kΩ) üzerinden transistörün bazına yaklaşık 0,8 mA akar. Reed dilleri yalnız bu küçük akımı taşır, yıpranmaz.',
      'Q₁ (BC547) akımı yükseltir: kollektörden buzzer (≈ 44 mA) ve LED (≈ 12,5 mA) olmak üzere toplam ≈ 57 mA akar.',
      'R₂ (100 kΩ) reed açıkken bazı eksi hatta bağlar; böylece uzun kabloların topladığı gürültü alarmı çaldırmaz.',
    ],
    design: [
      TASARIM,
      ['Gereken kazanç', `${num(57 / 0.82, 0)}`, '57 mA/0,82 mA; BC547’nin kazancı ≈ 250 olduğu için transistör rahatça doyuma girer'],
      ['R₁', '10 kΩ', `Baz akımı (9 − 0,7)/10 kΩ = ${mA(8.3 / 10e3, 2)}`],
      ['Kollektör akımı', `${mA((9 - 0.1) / 200 + (9 - 3.0 - 0.1) / 470, 0)}`, 'BC547’nin 100 mA’lik sınırının altında'],
      ['R₃', '470 Ω', 'Mavi LED için ≈ 12,5 mA'],
    ],
    procedure: [
      'Simüle Et’e geç: S1 açıkken buzzer susmalı, LED sönük olmalı.',
      'S1’i seç ve mıknatısı yaklaştır (şamandıra yükseldi). Buzzer’ın öttüğünü, LED’in yandığını gör.',
      'R1, BZ1 ve LED1’i sırayla seçip akımlarını yaz.',
      'Buzzer ile LED akımını topla; bunu Devre analizi tablosundaki Q1 akımıyla karşılaştır.',
      'R1’i 100 kΩ, sonra 1 MΩ yap. Alarm hangi değerde zayıflıyor? Q1’in etiketi (doyum / aktif) nasıl değişiyor?',
      'R1’i 10 kΩ’a geri al ve mıknatısı uzaklaştır: alarm hemen susmalı.',
    ],
    expected: [
      OLCUM,
      ['R1 akımı', mA(8.3 / 10e3, 2), '0,815 mA'],
      ['Buzzer akımı', mA(8.9 / 200), '44,1 mA'],
      ['LED akımı', mA(5.9 / 470), '12,5 mA'],
      ['Q1 kollektör akımı', mA(8.9 / 200 + 5.9 / 470), '56,6 mA'],
    ],
    errors: [
      'Buzzer ters bağlandı → LED yanar ama ses çıkmaz → aktif buzzer kutupludur; + ucu artı hatta olmalı.',
      'R1 atlanıp reed doğrudan baza bağlandı → baz akımı sınırsız kalır, Q1 yanar → araya 10 kΩ koy.',
      'Mıknatıs şamandıranın yanlış yüzünde → su dolu olsa da alarm çalmaz → mıknatısı reed’in ortasına gelecek seviyeye taşı.',
      'R2 takılmadı, kablo birkaç metre → alarm arada bir kendiliğinden kısa kısa öter → baz–emiter arasına 100 kΩ ekle.',
    ],
    questions: [
      'Reed anahtar buzzer’ı doğrudan da çalıştırabilirdi. Transistör eklemenin yararı nedir?',
      'Bu devre ile depo boşalınca uyaran bir alarm nasıl yapılır?',
      'Alarm yüksek seviyeye geldiğinde pil ne kadar dayanır (500 mAh)?',
      'Suya iki tel daldırarak da seviye algılanabilir. Şamandıra ve reed neden daha uzun ömürlüdür?',
    ],
    answers: [
      'Reed yalnız 0,8 mA anahtarlar, 57 mA’i transistör taşır; kontakların ömrü uzar. Ayrıca devre daha güçlü bir röle ya da siren sürmek için kolayca genişletilir.',
      'Mıknatısı, su alçalınca reed’in hizasına inecek biçimde yerleştirirsin ya da baza ters mantıkla sürülen ikinci bir transistör eklersin.',
      '500 mAh/57 mA ≈ 8,8 saat. Bekleme sırasında akım sıfıra yakın olduğundan pil aylarca dayanır.',
      'Suya giren tellerden akım geçince elektroliz olur, uçlar aşınır ve kireçlenir. Reed cam tüpün içindedir, suya değmez.',
    ],
    extend: [
      'İkinci bir reed ve yeşil LED ile “dolu” ve “yarım” seviyelerini ayrı göster.',
      'Q1’in kollektörüne röle bağlayıp su yükselince pompayı durduran bir devre kur (bobine ters paralel diyot koy).',
      'Bir buton ve kondansatör ekleyip alarmı geçici olarak susturan bir sessize alma düğmesi tasarla.',
    ],
  },
};

/** UJT osilatörü: V1 = 12 V, R1 = 47 kΩ, R2 = 470 Ω; vadi gerilimi Vv ölçülerek alınır */
const ujt = (C, R3, Vv) => {
  const Vbb = (12 * 7000) / (7000 + 470 + R3);
  const Vp = 0.65 * Vbb + (12 * R3) / (7470 + R3) + 0.5;
  return { Vbb, Vp, T: 47e3 * C * log((12 - Vv) / (12 - Vp)), T0: 47e3 * C * log(12 / (12 - Vp)) };
};

/** Schmitt alacakaranlık anahtarı: op-amp çıkışı Vo iken IN1+ gerilimi */
const schmittEsik = (Vo) => (9 * par(10e3, 1e12)) / 1e12 + (9 / 10e3 + Vo / 100e3) / (1 / 10e3 + 1 / 10e3 + 1 / 100e3);
const schmittLux = (Vesik) => ldrLux(10e3 * (9 / Vesik - 1));

/** 10 kΩ / 100 nF eviren süzgecin kazancı */
const suzgec = (f) => 1 / sqrt(1 + (2 * PI * f * 10e3 * 100e-9) ** 2);

const ANALOG_2 = {
  'UJT ile testere dişi osilatör': {
    aim: 'Tek eklemli transistörle (UJT) yavaşça dolup birden boşalan bir kondansatör devresi kurmak; testere dişi dalganın tepe gerilimini ve periyodunu hesaplayıp osiloskopla ölçmek.',
    theory: [
      'UJT’nin B2–B1 uçları arasında yaklaşık 7 kΩ’luk bir çubuk vardır. Emiter bu çubuğun η ≈ 0,65 noktasına bir jonksiyonla bağlıdır.',
      'C₁, 47 kΩ üzerinden dolar. Emiter gerilimi tepe değerini V_P = η·V_BB + 0,5 V aşana kadar UJT’den akım geçmez.',
      'V_P aşılınca emiter–B1 yolu birden iletken olur; C₁, 47 Ω’luk R₃ üzerinden milisaniyeler içinde boşalır. Akım yetersiz kalınca (vadi noktası, burada 3,25 V) UJT kapanır ve dolma yeniden başlar.',
      'Periyot: T = R₁·C₁·ln((12 − V_V)/(12 − V_P)). Ölçülen değer yaklaşık %5 uzundur: tepeye yaklaşırken emiter azar azar akım çekmeye başlar ve boşalma da zaman alır.',
    ],
    design: [
      TASARIM,
      ['R₁, C₁', '47 kΩ, 10 µF', 'R₁·C₁ = 0,47 s; dalga gözle izlenecek kadar yavaş'],
      ['R₂', '470 Ω', 'B2 akımını sınırlar ve sıcaklıkla kaymayı azaltır'],
      ['R₃', '47 Ω', 'Boşalma akımını sınırlar; üzerinde kısa tetik darbesi oluşur'],
    ],
    procedure: [
      'Simüle Et’e geç, OSC1’i seç. Zaman / bölme 100 ms iken CH1’de testere dişini gör.',
      'CH1’de dalganın en yüksek (V_P) ve en düşük (V_V) gerilimini oku.',
      'Art arda iki tepe arasını ölçerek periyodu bul; tersini alıp frekansı yaz.',
      'CH2’de R3 üzerindeki iğne darbelerini gör: tam olarak hangi anda oluşuyorlar?',
      'C1’i 22 µF yap ve periyodu yeniden ölç. Oran kapasite oranına eşit mi?',
      'V1’i 9 V yap: tepe gerilimi düşer, periyot neredeyse aynı kalır. Nedenini formülden açıkla.',
      'R1’i 1 kΩ yap: salınım durur. UJT’nin neden kapanamadığını düşün.',
    ],
    expected: [
      OLCUM,
      ['Tepe gerilimi V_P', V(ujt(10e-6, 47, 3.25).Vp), '7,80 V'],
      ['B2–B1 gerilimi (dolarken)', V(ujt(10e-6, 47, 3.25).Vbb), '11,2 V'],
      ['Periyot (C1 = 10 µF)', sn(ujt(10e-6, 47, 3.25).T, 3), '0,367 s'],
      ['Periyot (C1 = 22 µF)', sn(ujt(22e-6, 47, 3.25).T, 3), '0,781 s'],
    ],
    errors: [
      'B1 ile B2 karıştırıldı → tepe gerilimi hesaptan sapar, salınım bozulur → B2 her zaman artı hatta (R2 üzerinden), B1 R3 üzerinden eksi hatta.',
      'R1 çok küçük seçildi → UJT bir kez ateşler ve açık kalır, dalga düz çizgi olur → R1 akımı vadi akımının (birkaç mA) altında kalmalı; en az birkaç kΩ kullan.',
      'R1 çok büyük seçildi (birkaç MΩ) → C1 tepeye ulaşamaz, hiç ateşlemez → akım tepe akımından (≈ 5 µA) ve kondansatörün kaçağından büyük olmalı.',
      'Osiloskop GND klipsi eksi hatta bağlanmadı → ekranda anlamsız düz çizgi görünür → GND’yi devrenin eksi hattına al.',
    ],
    questions: [
      'Periyot besleme gerilimine neden neredeyse hiç bağlı değildir?',
      'R₁ = 1 kΩ iken osilatör neden durur?',
      'Dalganın yükselen kısmı düz bir çizgi değil, hafif eğridir. Düzleştirmek için ne yapılır?',
      'R₃ üzerindeki kısa darbe eskiden hangi işte kullanılırdı?',
      'Saniyede 100 darbe istenirse C₁ yaklaşık kaç olmalı (R₁ aynı)?',
    ],
    answers: [
      'V_P ve V_V beslemeyle yaklaşık orantılı değişir; formüldeki (V − V_V)/(V − V_P) oranı sabit kalır. 9 V’ta ölçülen periyot 0,34 s’dir, 12 V’takinden yalnız %7 kısa.',
      'R₁ üzerinden (12 − 3,5)/1 kΩ ≈ 8,5 mA akar. Bu, vadi akımından büyüktür; UJT iletimde kalır ve kondansatör 3,5 V’ta takılır.',
      'C₁’i dirençle değil sabit akım kaynağıyla (ör. bir PNP transistör) doldurmak gerekir; sabit akımda gerilim doğrusal artar.',
      'Tristör ve triyakları tetiklemede: darbe kısa ama güçlüdür, kondansatör gerilimi yavaş değişse de tetikleme anı kesin olur.',
      `T, C₁ ile orantılıdır: 10 µF·(0,010/0,367) ≈ ${num((10 * 0.01) / 0.367, 2)} µF; standart 0,27 µF seçilir.`,
    ],
    extend: [
      'R1 yerine 10 kΩ sabit direnç ile 100 kΩ potansiyometreyi seri bağlayıp frekansı ayarlanabilir yap.',
      'R3’teki darbeyi bir tristörün (2N5060) kapısına vererek periyodik tetikleme dene.',
      'C1’i 0,1 µF yapıp R3’ün yanına hoparlör sürücü transistör ekleyerek bip sesi üret.',
    ],
  },

  'Transistörlü seri regülatör (zener + BD139)': {
    aim: 'Zener diyot ile emetör izleyici transistörü birleştirip 5,5 V’luk bir regülatör kurmak; yük akımı on katına çıksa da çıkışın ne kadar az değiştiğini ölçmek.',
    theory: [
      'DZ₁, R₁ üzerinden beslenir ve bazı 6,2 V’ta tutar. Q₁ emetör izleyicidir: çıkış, bazın yaklaşık 0,7 V altını izler. V_out = V_Z − V_BE.',
      'Yük akımını transistör taşır. Zenerden yalnız baz akımı I_B = I_yük/β eksilir; β ≈ 100 olduğundan 25 mA’lik yük için baz akımı 0,25 mA’dir.',
      'Zener akımı: I_Z = (12 − 6,2)/R₁ − I_B. Yük büyüdükçe I_Z azalır; sıfıra yaklaşırsa regülasyon biter.',
      'V_BE akımla logaritmik büyür: akım 10 kat artınca yaklaşık 60 mV. Çıkıştaki küçük düşüşün ana nedeni budur.',
      'Fazla gerilim Q₁’in üzerinde kalır ve ısıya dönüşür: P = (V₁ − V_out)·I_yük.',
    ],
    design: [
      TASARIM,
      ['DZ₁', '6,2 V', 'İstenen çıkış + V_BE; 5–6 V dolayındaki zenerler sıcaklığa en az duyarlıdır'],
      ['R₁', '1 kΩ', 'Yüksüz zener akımı 5,8 mA, anma test akımına (5 mA) yakın'],
      ['Q₁', 'BD139', '1,5 A ve soğutucusuz ≈ 1,25 W kayıp gücü'],
      ['C₁', '100 µF', 'Ani yük değişimlerinde çıkışı destekler'],
    ],
    procedure: [
      'Simüle Et’e geç, VM1’den çıkış gerilimini oku.',
      'DZ1’i seçip akımını yaz (ters yönde aktığı için eksi görünebilir; büyüklüğünü al).',
      'Devre analizi tablosundan Q1’in gücünü oku ve (12 − V_out)·I ile karşılaştır.',
      'R2’yi 1 kΩ, 100 Ω ve 47 Ω yap (47 Ω için gücünü 2 W seç). Her değerde VM1 ile zener akımını kaydet.',
      'R2’yi 220 Ω’a geri al; V1’i 9 V ve 15 V yaparak girişteki değişimin çıkışa ne kadar yansıdığını ölç.',
      'Q1’i söküp zenerin ucunu doğrudan R2’ye bağlayan bir tel koy: 220 Ω yükte gerilim kaça iniyor?',
    ],
    expected: [
      OLCUM,
      ['Çıkış gerilimi (220 Ω yük)', V(6.2 - 0.68), '5,52 V'],
      ['Zener akımı (220 Ω yük)', mA(5.8 / 1000 - 0.0251 / 100, 2), '5,53 mA'],
      ['Çıkış gerilimi (47 Ω yük)', V(6.2 - 0.72), '5,48 V'],
      ['Q1 kayıp gücü (220 Ω yük)', `${num((12 - 5.52) * 25.1, 0)} mW`, '161 mW'],
    ],
    errors: [
      'Zener ters takıldı → baz 0,7 V’ta kalır, çıkış ≈ 0 V olur → bant (katot) R1 ve baz tarafında olmalı.',
      'R1 çok büyük seçildi (10 kΩ) → yük artınca zener akımı biter, çıkış çöker → R1, en büyük baz akımından sonra zenerde en az 1–2 mA bırakmalı.',
      'Çıkış kısa devre edildi → devrede akım sınırı yoktur, Q1 birkaç saniyede yanar → seri sigorta ya da akım sınırlayan ikinci transistör ekle.',
      'BD139’un bacakları BC547 gibi sanıldı → çıkış yok ya da Q1 ısınır → BD139’da yazılı yüz sana bakarken sıra E, C, B’dir; uygulamadaki bacak adlarına bak.',
    ],
    questions: [
      'Yük 1 kΩ’dan 47 Ω’a inince çıkış kaç mV düştü? Yüzde kaç?',
      'Zener tek başına (transistörsüz) 220 Ω’luk yükü neden besleyemez?',
      'Q₁ yerine Darlington (TIP120) konursa ne kazanılır, ne kaybedilir?',
      'V₁ = 12 V ve 0,5 A yükte Q₁ ne kadar ısınır? BD139 soğutucusuz dayanır mı?',
      'Çıkışı tam 5 V yapmak istersen hangi parçayı değiştirirsin?',
    ],
    answers: [
      '5,56 V’tan 5,48 V’a, yaklaşık 85 mV; bu %1,5’tir. Aynı sırada yük akımı 5,6 mA’den 117 mA’e, 21 katına çıkmıştır.',
      'Yük 6,2/220 = 28 mA ister, R₁ ise en çok 12 V/(1 kΩ + 220 Ω) ≈ 9,8 mA verebilir. Gerilim ≈ 2,2 V’a düşer ve zener hiç iletmez.',
      'Kazanç 1000’e çıkar, baz akımı 10 kat küçülür; ama V_BE ≈ 1,4 V olduğundan çıkış yaklaşık 0,7 V daha düşük olur ve daha büyük giriş farkı gerekir.',
      'P = (12 − 5,5)·0,5 ≈ 3,3 W. Soğutucusuz BD139 yaklaşık 1,25 W taşır; soğutucu şarttır.',
      'V_Z = 5 + 0,68 ≈ 5,7 V gerekir; 5,6 V’luk zener kullanılır ve çıkış ≈ 4,9 V olur. Uygulamadaki 5,1 V’luk zenerle ise 4,4 V elde edilir.',
    ],
    extend: [
      'Çıkışa 1 Ω’luk direnç ve ikinci bir NPN ekleyerek yaklaşık 0,6 A’de devreye giren akım sınırlayıcı kur.',
      'Aynı yükü 7805 ile besle; çıkış kararlılığını ve ısınmayı karşılaştır.',
      'V1 yerine trafo ve doğrultucu bağlayıp girişteki dalgalanmanın çıkışta ne kadar kaldığını osiloskopla ölç.',
    ],
    safety: ['Çıkış kısa devre edilirse Q1 hızla ısınır; gerçek devrede parmakla dokunmadan önce enerjiyi kes. C1’in artı ucu çıkış tarafındadır.'],
  },

  'Histerezisli alacakaranlık anahtarı (Schmitt)': {
    aim: 'Op-amp karşılaştırıcıya pozitif geri besleme ekleyip açma ve kapama eşiklerini ayırmak; lambanın alacakaranlıkta titremesini önleyen bu bandı (histerezis) ölçmek.',
    theory: [
      'LDR üstte, R₁ altta olduğu için IN1− gerilimi ışıkla yükselir. Işık azalıp IN1−, IN1+’nın altına inince çıkış yükselir ve LED yanar.',
      'IN1+’yı üç direnç belirler: R₂ ve R₃ (10 kΩ) 4,5 V’luk orta noktayı kurar, R₄ (100 kΩ) çıkışın bir parçasını geri taşır.',
      'Çıkış düşükken eşik 9·R₃∥R₄/(R₂ + R₃∥R₄) = 4,29 V’tur. Çıkış yükselince (≈ 7,3 V) R₄ eşiği 4,63 V’a kaldırır.',
      'Böylece lamba yanınca sönmesi için ışığın biraz daha artması gerekir. İki eşik arasında devre son durumunu korur: buna histerezis denir.',
      'Eşiklere karşılık gelen ışıklar: yanma ≈ 8,9 lx, sönme ≈ 10,8 lx.',
    ],
    design: [
      TASARIM,
      ['R₁', '10 kΩ', 'LDR’nin 10 lx’teki direncine eşit; eşik alacakaranlık ışığına denk gelir'],
      ['R₂ = R₃', '10 kΩ', 'Orta nokta 4,5 V'],
      ['R₄', '100 kΩ', 'Histerezis ≈ 0,34 V; küçültülürse bant genişler'],
      ['R₅', '470 Ω', 'LED akımı (7,3 − 2,05)/470 ≈ 11 mA'],
    ],
    procedure: [
      'İki Voltmetre ekle: IN1− (LDR1–R1) ve IN1+ (R2–R3) ile eksi hat arasına.',
      'LDR1 = 300 lx iken iki gerilimi ve LED’in durumunu yaz.',
      'Işığı 20 lx, sonra 10 lx yap. 10 lx’te LED hâlâ sönük olmalı.',
      'Işığı 0 lx yap: LED yanar. IN1+ geriliminin yükseldiğini gör ve yaz.',
      'Işığı yeniden 10 lx yap. Aynı ışıkta bu kez LED yanıyor: histerezisi böyle gördün. 20 lx’te söndüğünü doğrula.',
      'R4’ü 47 kΩ yap ve iki eşiği yeniden ölç; sonra R4’ü sil, 10 lx civarında ne değiştiğini gör.',
    ],
    expected: [
      OLCUM,
      ['Eşik (LED sönükken)', V(schmittEsik(0)), '4,28 V'],
      ['Eşik (LED yanıkken)', V(schmittEsik(7.3)), '4,63 V'],
      ['LED’in yandığı ışık', `${num(schmittLux(schmittEsik(0)))} lx`, '8,8 lx'],
      ['LED’in söndüğü ışık', `${num(schmittLux(schmittEsik(7.3)))} lx`, '10,8 lx'],
      ['LED akımı', mA((7.3 - 2.05) / 470), '11,2 mA'],
    ],
    errors: [
      'R4 IN1− ucuna bağlandı → geri besleme negatif olur, LED yarı parlak kalır, eşik kaybolur → R4 çıkıştan IN1+’ya (3. bacak) gitmeli.',
      'LDR ile R1 yer değiştirdi → lamba gündüz yanar → LDR artı hat ile IN1− arasında olmalı.',
      'R4 çok küçük seçildi (10 kΩ) → bant çok genişler, lamba gün doğduktan uzun süre sonra söner → 100 kΩ dolayında başla.',
      'Boştaki ikinci op-amp’ın girişleri açık bırakıldı → gerçek devrede gürültüyle salınır, akım çeker → 5. bacağı eksi hatta, 6. bacağı 7. bacağa bağla.',
    ],
    questions: [
      'Histerezis olmasaydı akşamüstü bulutlar geçerken lamba ne yapardı?',
      'Bandı iki katına çıkarmak için R₄ yaklaşık kaç olmalı?',
      '10 lx’te LED’in yanık mı sönük mü olacağını yalnız ışığa bakarak söyleyebilir misin?',
      'Aynı ilke evdeki kombi termostatında nasıl karşına çıkar?',
      'Eşiklerin ikisini birden daha karanlığa kaydırmak için hangi direnci değiştirirsin?',
    ],
    answers: [
      'Işık eşiğin çevresinde azıcık oynadıkça lamba sürekli yanıp sönerdi. Histerezis, bandın içindeki küçük değişimleri yok sayar.',
      'Bant yaklaşık V_out·(5 kΩ/R₄) ile orantılıdır: R₄ ≈ 47–50 kΩ bandı yaklaşık iki katına, 0,66 V’a çıkarır.',
      'Hayır; 10 lx ölü bandın (8,9 – 10,8 lx) içindedir. Sonuç, ışığın oraya aydınlıktan mı karanlıktan mı geldiğine bağlıdır: devre geçmişini “hatırlar”.',
      'Kombi 20 °C’ye ayarlıysa 19,5 °C’de yanıp 20,5 °C’de söner. Böylece brülör dakikada onlarca kez açılıp kapanmaz.',
      'R₁’i büyütürsün. IN1− aynı ışıkta daha yüksek kalır, eşiğe inmesi için ışığın daha çok azalması gerekir.',
    ],
    extend: [
      'R3’ün yerine potansiyometre koyup akşam saatini (eşiği) ayarlanabilir yap.',
      'LED yerine röle modülü sürüp gerçek bir bahçe lambası denetimi tasarla.',
      'Çıkıştaki değişimi Arduino ile sayıp histerezissiz ve histerezisli devrenin geçiş sayılarını karşılaştır.',
    ],
  },

  'Pencere karşılaştırıcı (LM393)': {
    aim: 'İki karşılaştırıcıyla bir gerilimin alt ve üst sınır arasında kalıp kalmadığını denetlemek; açık kollektörlü çıkışların neden birbirine bağlanabildiğini göstermek.',
    theory: [
      'Üç eşit direnç (R₁, R₂, R₃) 9 V’u üçe böler: alt eşik 3 V, üst eşik 6 V.',
      'LM393’ün çıkışı açık kollektördür: yalnızca eksi hatta çekebilir, yukarı itemez. Yukarı çekmeyi R₄ yapar.',
      '1. karşılaştırıcı giriş 6 V’u aşınca, 2. karşılaştırıcı giriş 3 V’un altına inince çıkışı aşağı çeker. Giriş arada ise ikisi de bırakır.',
      'İki çıkış aynı tele bağlıdır: herhangi biri çekerse gerilim düşer. Bu bağlantıya “telli VE” denir. Yeşil LED yalnız ikisi de bıraktığında yanar.',
    ],
    design: [
      TASARIM,
      ['R₁ = R₂ = R₃', '10 kΩ', 'Eşikler 9/3 = 3 V ve 2·9/3 = 6 V'],
      ['R₄', '1 kΩ', `LED akımı (9 − 2,15)/1 kΩ = ${mA(6.85e-3)}`],
      ['POT1', '10 kΩ', 'Ölçülen gerilimin yerine geçer; %33 – %67 arası pencerenin içidir'],
    ],
    procedure: [
      'POT1 %50 iken VM1’i oku; yeşil LED yanmalı.',
      'İkinci bir Voltmetre ile R1–R2 ve R2–R3 birleşimlerini ölç: üst ve alt eşik.',
      'POT1’i %50’den birer birer azalt; LED’in söndüğü konumu ve VM1 değerini yaz.',
      'POT1’i %50’den birer birer artır; öteki sınırı bul.',
      'LED yanıkken LED1 akımını, sönükken ortak çıkışın gerilimini ölç.',
      'R2’yi 1 kΩ yap ve pencerenin ne kadar daraldığını hesaplayıp ölç.',
    ],
    expected: [
      OLCUM,
      ['Alt eşik', V(3), '3,00 V'],
      ['Üst eşik', V(6), '6,00 V'],
      ['LED akımı (pencere içinde)', mA((9 - 2.15) / 1000, 2), '6,85 mA'],
      ['Ortak çıkış gerilimi (pencere dışında)', V((9 * 30) / 1030), '0,262 V'],
    ],
    errors: [
      'R4 takılmadı → LED hiç yanmaz, çünkü LM393 çıkışı yukarı itemez → çıkıştan artı hatta 1 kΩ koy.',
      'LM393 yerine LM358 kullanılıp iki çıkış birleştirildi → biri yukarı, öteki aşağı iter; entegre ısınır → çıkışları birleştirmek yalnız açık kollektörlü (ya da açık drenli) entegrelerde güvenlidir.',
      'Bir karşılaştırıcının + ve − girişleri ters bağlandı → LED pencerenin dışında da yanar ya da hiç yanmaz → giriş, 1. karşılaştırıcıda IN1−’ye, 2.’de IN2+’ya gider.',
    ],
    questions: [
      'Bir 9 V pil “iyi” sayılsın diye 7,5–9,5 V aralığını denetlemek istersen neyi değiştirmen gerekir?',
      'Eşikler pilin kendi geriliminden elde ediliyor. Pil 8 V’a düşerse eşikler ne olur, bu iyi mi kötü mü?',
      'Pencere dışındayken R₄’ten kaç mA akar ve bu akım nereye gider?',
      'Bir üretim hattında pencere karşılaştırıcı ne işe yarayabilir?',
    ],
    answers: [
      'Eşikleri ölçülen pilden bağımsız bir referanstan (ör. TL431) üretmek ve ölçülen gerilimi bölmek gerekir. Bölücü dirençleri 7,5 V ve 9,5 V’a karşılık gelen oranlara göre seçilir.',
      'Eşikler 2,67 V ve 5,33 V’a iner. Potansiyometre de aynı pilden beslendiği için bu devrede sonuç değişmez; ama dış bir gerilim ölçülüyorsa hata olur.',
      `(9 − 0,26)/1 kΩ ≈ ${mA(9 / 1030)}. LED’den değil, çeken karşılaştırıcının çıkış transistöründen eksi hatta akar; LM393 en az birkaç mA çekebildiği için sorun yoktur.`,
      'Ürünün ölçüsü, ağırlığı ya da sıcaklığı gerilime çevrilip izin verilen alt ve üst sınırla karşılaştırılır; “geçti / kaldı” kararı mikrodenetleyici olmadan verilir.',
    ],
    extend: [
      'Pencerenin üstünde kırmızı, altında mavi LED yakan iki çıkış ekle.',
      'POT1 yerine LM35 bağlayıp “uygun sıcaklık” göstergesi yap; eşikleri 0,18 V ve 0,26 V’a ayarla.',
      'Sınırlarda titremeyi önlemek için her karşılaştırıcıya 1 MΩ ile histerezis ekle.',
    ],
  },

  'Aktif alçak geçiren süzgeç (TL072)': {
    aim: 'Eviren op-amp katına paralel kondansatör ekleyerek alçak geçiren süzgeç kurmak; kazancı 50 Hz, kesim frekansı ve 1 kHz’te ölçüp kuramla karşılaştırmak.',
    theory: [
      'Eviren kuvvetlendiricinin kazancı geri besleme empedansının giriş direncine oranıdır: H = −Z_f/R₁. Burada Z_f = R₂ ∥ C₁.',
      '|H(f)| = (R₂/R₁)/√(1 + (f/f_c)²), kesim frekansı f_c = 1/(2π·R₂·C₁) = 159 Hz.',
      'Düşük frekansta kondansatör açık devre gibidir, kazanç −R₂/R₁ = −1’dir. Yüksek frekansta C₁ geri beslemeyi kısa devreye yaklaştırır; kazanç her on katta 20 dB düşer.',
      'f_c’de kazanç 1/√2 = 0,707 (−3 dB), faz ise 180° − 45° = 135°’dir: eviren kat 180°, kondansatör −45° ekler.',
      'Pasif RC’ye göre üstünlüğü: çıkış empedansı düşüktür, sonraki kat kesim frekansını kaydırmaz ve istenirse aynı devre kazanç da verir.',
    ],
    design: [
      TASARIM,
      ['R₁ = R₂', '10 kΩ', 'Geçirme bandında kazanç −1'],
      ['C₁', '100 nF film', `f_c = 1/(2π·10 kΩ·100 nF) = ${Hz(1 / (2 * PI * 1e-3), 0)}`],
      ['Besleme', '±9 V', 'Çıkış iki yönde de salınabilir; TL072 raylara ≈ 1,5 V yaklaşır'],
    ],
    procedure: [
      'Simüle Et’e geç, OSC1’i seç. FG1 = 50 Hz, 1 V tepe iken CH1 (giriş) ve CH2 (çıkış) genliklerini oku.',
      'Çıkışın girişe göre ters (180° kaymış) olduğunu gör.',
      'FG1’i 159 Hz yap; zaman / bölmeyi 2 ms’ye indir. Genlik oranını ve iki dalga arasındaki zaman kaymasını ölç.',
      'FG1’i 500 Hz ve 1000 Hz yap; her birinde genlik oranını kaydet.',
      'OSC1’de “Frekans taraması (Bode)” düğmesine bas; −3 dB noktasını grafikten bul.',
      'FG1 genliğini 12 V, frekansı 50 Hz yap: çıkışın nerede kırpıldığını oku.',
      'Dalgayı Kare yap (1 V, 50 Hz): çıkışın köşelerinin yuvarlandığını gör ve nedenini yaz.',
    ],
    expected: [
      OLCUM,
      ['Kazanç (50 Hz)', num(suzgec(50), 3), '0,953'],
      ['Kazanç (159 Hz)', num(suzgec(159), 3), '0,704'],
      ['Kazanç (1000 Hz)', num(suzgec(1000), 3), '0,156'],
      ['En büyük çıkış tepe değeri', V(9 - 1.5, 1), '7,47 V'],
    ],
    errors: [
      'C1 girişe seri takıldı → devre alçak değil yüksek geçirir, 50 Hz bile zayıflar → C1, R2’ye paralel, 2. bacak ile çıkış arasında olmalı.',
      'Negatif besleme bağlanmadı → çıkışın alt yarısı kesilir → 4. bacağa −9 V gelmeli; iki kaynağın orta noktası topraktır.',
      'IN1+ boşta kaldı → çıkış raya yapışır → 3. bacağı toprağa bağla.',
      'Genlik çok büyük verildi → sinüsün tepesi düzleşir, kazanç ölçümü yanlış çıkar → çıkışı ±7 V’un altında tut.',
    ],
    questions: [
      '500 Hz’te kazancı hesapla ve dB olarak yaz.',
      'Kazancı −2 yapıp kesim frekansını 159 Hz’te tutmak için hangi parça ya da parçalar değişir?',
      '50 Hz’lik kare dalga verildiğinde çıkışın köşeleri neden yuvarlanır?',
      'Kesim frekansını 1,6 kHz’e çıkarmak için C₁ kaç olmalı?',
      'Bu süzgecin eğimi 20 dB/on kattır. 40 dB/on kat için ne yaparsın?',
    ],
    answers: [
      `|H| = 1/√(1 + (500/159)²) = ${num(suzgec(500), 3)}; dB olarak 20·log(0,303) ≈ ${num(20 * Math.log10(suzgec(500)), 1)} dB.`,
      'Yalnız R₁’i 5 kΩ yap (kazanç −R₂/R₁ = −2). f_c’yi R₂ ile C₁ belirler, onlar değişmediği için 159 Hz kalır.',
      'Kare dalga 150, 250, 350 Hz… harmoniklerin toplamıdır. Bunlar f_c’nin çevresinde ya da üstünde olduğu için zayıflar; keskin köşeleri oluşturan bileşenler kaybolur.',
      'f_c, C₁ ile ters orantılıdır; on kat yüksek kesim için on kat küçük kondansatör: 10 nF.',
      'İki katı art arda bağlarsın ya da tek op-amp’lı ikinci derece (Sallen-Key) süzgeç kurarsın. TL072’nin boştaki ikinci yarısı bu iş için yeter.',
    ],
    extend: [
      'İkinci op-amp’ı kullanıp aynı süzgeci art arda bağla ve 1 kHz’teki kazancı ölç.',
      'C1’i R1’e seri, ikinci bir kondansatörü R2’ye paralel koyup bant geçiren süzgeç yap.',
      'R2 yerine 100 kΩ potansiyometre koyarak ayarlanabilir bir ton kontrolü dene.',
    ],
  },

  'Bobinin geri tepmesi: anahtar açılınca çakan LED': {
    aim: 'Bobinin akımı kesmek istemediğini görmek: anahtar açıldığı anda pil devreden çıktığı halde LED’in bobinde depolanan enerjiyle çaktığını gözleyip süresini ölçmek.',
    theory: [
      'Bobin, içinden geçen akımın değişmesine karşı koyar. Anahtar kapalıyken akım 0’dan yavaşça I = 5 V/(R₁ + 1 Ω) = 22,6 mA’e çıkar; zaman sabiti τ = L/R ≈ 45 ms’dir.',
      'Bu sırada bobinde ½·L·I² = 2,6 mJ enerji birikir. LED ters yönde bağlı olduğu için sönüktür.',
      'Anahtar açılınca bobin aynı akımı sürdürmek için kendi gerilimini ters çevirir. Akım R₂ ve LED üzerinden dolaşır, LED çakar.',
      'Akım, R₂ + 1 Ω = 101 Ω ve LED gerilimi (≈ 1,9 V) tarafından söndürülür: t = (L/R)·ln(1 + I₀·R/V_LED) ≈ 78 ms.',
      'LED kolu olmasaydı gerilim akımı sürdürecek kadar, yüzlerce volta yükselirdi. Rölelere ve motorlara diyot takılmasının nedeni budur.',
    ],
    design: [
      TASARIM,
      ['L₁', '10 H', 'Çakmayı gözle görülür kılmak için çok büyük seçildi; gerçek bobinlerde sargı direnci 1 Ω değil yüzlerce ohm olur'],
      ['R₁', '220 Ω', 'Bobin akımını 22,6 mA’e sınırlar'],
      ['R₂', '100 Ω', 'Söndürme hızını ve ters gerilimi belirler'],
    ],
    procedure: [
      'Simüle Et’e geç; S1 kapalı iken A1’den bobin akımını oku.',
      'Hızı 0,1× yap ve S1’i aç: LED’in kısa bir an çaktığını gör.',
      'Osiloskop ekle: CH1’i L1’in A1 tarafındaki ucuna, GND’yi eksi hatta bağla. Zaman / bölmeyi 20 ms yap.',
      'S1’i yeniden aç-kapat. Açılma anında gerilimin eksi yöne ne kadar indiğini oku.',
      'LED’in yandığı süreyi ölç (Canlı Ölçümler’de LED1 akımı).',
      'S1’i kapatırken akımın son değerinin %63’üne çıkması için geçen süreyi ölç ve L/R ile karşılaştır.',
      'R2’yi 1 kΩ yap: çakma kısalır, ters gerilim büyür. İkisini de yaz.',
    ],
    expected: [
      OLCUM,
      ['Kararlı bobin akımı', mA(5 / 221), '22,6 mA'],
      ['Akımın kurulma zaman sabiti', ms(10 / 221), '45,5 ms'],
      ['LED’in yanma süresi', ms((10 / 101) * log(1 + ((5 / 221) * 101) / 1.9)), '79 ms'],
      ['Bobin ucundaki en düşük gerilim', V(-((5 / 221) * 100 + 1.9)), '−4,15 V'],
    ],
    errors: [
      'LED düz (bobinle aynı yönde) takıldı → anahtar kapalıyken sürekli yanar, açılınca çakmaz → LED’in anodu eksi hat tarafındaki R2’ye gelmeli.',
      'R2–LED kolu hiç takılmadı → gerçek devrede anahtar uçlarında kıvılcım çıkar, transistör varsa delinir → bobine her zaman serbest dönüş yolu bırak.',
      'Anahtar çok kısa süre kapatıldı → akım tam kurulmadan açılır, çakma zayıf kalır → en az 5·τ ≈ 0,25 s kapalı tut.',
    ],
    questions: [
      'Bobinde depolanan enerjiyi hesapla. LED’in bunun tamamını ışığa ve ısıya çevirdiği söylenebilir mi?',
      'R₂ = 1 kΩ olursa açılma anındaki ters gerilim kaç volt olur?',
      'Bir rölenin bobinine takılan diyot, LED + R₂ kolunun hangi görevini yapar?',
      'Arabalarda 12 V’luk aküden bujide binlerce volt elde edilmesi bu deneyle nasıl ilişkilidir?',
      'Anahtar açılınca LED’in akımı neden 22,6 mA’den başlar da daha büyük olmaz?',
    ],
    answers: [
      `½·10·(0,0226)² ≈ ${num(0.5 * 10 * (5 / 221) ** 2 * 1e3)} mJ. Hepsi değil: bir kısmı R₂ (100 Ω) ve sargı direncinde ısıya döner; LED’in payı yarıya yakındır.`,
      '22,6 mA·1000 Ω + 2 V ≈ 24,6 V, eksi yönde. Direnç büyüdükçe ters gerilim büyür, sönme ise hızlanır.',
      'Akıma dönüş yolu açar. Diyotta yalnız ≈ 0,7 V düştüğü için ters gerilim küçük kalır, transistör korunur; buna karşılık röle biraz daha geç bırakır.',
      'Ateşleme bobininde akım birden kesilir; akım değişimi ne kadar hızlıysa gerilim o kadar büyür (v = L·di/dt). İkinci sargı bunu on binlerce volta yükseltir.',
      'Bobin akımı bir anda değişemez. Kesilme anındaki akım 22,6 mA ise LED kolundan da tam olarak bu akım geçer, sonra azalır.',
    ],
    extend: [
      'LED + R2 yerine 1N4007 koyup sönme süresini ve ters gerilimi karşılaştır.',
      'L1 yerine röle bobini kullan; diyotlu ve diyotsuz bırakma sürelerini osiloskopla ölç.',
      'Anahtarı 555 ile süren bir devre kurup LED’i 1,5 V’luk pilden yakan yükseltici (joule thief) düşüncesini araştır.',
    ],
    safety: ['Büyük bobinler anahtar açılınca yüksek gerilim üretir. Gerçek deneyde bobin uçlarına, özellikle dönüş yolu takılı değilken, çıplak elle dokunma.'],
  },

  'Datasheet’e göre röle sürücü (BC547 + 1N4148)': {
    aim: 'Transistörü tahminle değil veri sayfasındaki sınırlara göre seçmek: röle bobin akımını, baz direncini ve diyotu hesaplayıp devrede doğrulamak.',
    theory: [
      'Röle bobini 70 Ω’dur: 5 V’ta I = 5/70 ≈ 71 mA. Arduino pini (en çok 40 mA, önerilen 20 mA) bunu veremez; araya transistör girer.',
      'BC547’nin veri sayfasındaki en büyük kollektör akımı 100 mA’dir. 71 mA bunun %71’idir: sınırın altında ama bol pay da yok.',
      'Doyum için baz akımı bolca verilir: I_B = (5 − 0,75)/4,7 kΩ ≈ 0,9 mA. Bu, 71 mA/0,9 mA ≈ 78’lik bir kazanç ister; BC547 çok daha fazlasını verebilir.',
      'Doyumda V_CE yaklaşık 0,1 V’tur: transistör soğuk kalır, bobine neredeyse 5 V’un tamamı düşer.',
      '1N4148, anahtar açılınca bobinin sürdürmek istediği 71 mA’e yol verir. Sürekli 200 mA taşıyabildiği için yeterlidir.',
    ],
    design: [
      TASARIM,
      ['Kollektör akımı', mA(4.9 / 70), 'Bobin direnci 70 Ω, V_CE ≈ 0,1 V'],
      ['R₁', '4,7 kΩ', 'Doyum için kollektör akımının yaklaşık 1/80’i kadar baz akımı verir'],
      ['Q₁ kayıp gücü', `${num((4.9 / 70) * 0.1 * 1e3, 0)} mW`, 'TO-92 kılıfın 500 mW sınırının çok altında'],
      ['D₁', '1N4148', '200 mA ≥ 71 mA'],
    ],
    procedure: [
      'S1 açıkken A1’in 0 gösterdiğini, lambanın sönük olduğunu gör.',
      'S1’i kapat: röle çeker (tık), L1 yanar. A1’den bobin akımını oku.',
      'R1’in akımını yaz ve I_C/I_B oranını (zorlanmış kazanç) hesapla.',
      'Devre analizi tablosunda Q1’in V, P değerlerini ve “doyum” etiketini not et.',
      'S1’i açıp R1’i 47 kΩ yap, S1’i yeniden kapat. Bobinden kaç mA geçiyor, röle çekiyor mu?',
      'R1’i 4,7 kΩ’a geri al. BC547’nin veri sayfasını aç (parçayı seçip veri sayfası) ve I_C, V_CEO, h_FE satırlarını bu devrenin değerleriyle yan yana yaz.',
    ],
    expected: [
      OLCUM,
      ['Bobin (kollektör) akımı', mA(4.9 / 70), '70,0 mA'],
      ['Baz akımı', mA((5 - 0.75) / 4700, 2), '0,900 mA'],
      ['Lamba akımı', mA(5 / 30, 0), '167 mA'],
      ['Bobin akımı (R1 = 47 kΩ)', mA((250 * (5 - 0.7)) / 47e3), '22,7 mA'],
      ['Röle (R1 = 47 kΩ)', 'çekmez', 'çekmez'],
    ],
    errors: [
      'D1 düz bağlandı (anot artı hatta) → S1 kapanınca kaynak diyot üzerinden kısa devre olur, D1 ya da Q1 yanar → bantlı uç (katot) artı hatta olmalı.',
      'D1 hiç takılmadı → röle birkaç kez çalışır, sonra transistör delinir ve röle hep çekili kalır → bobine ters paralel diyot şart.',
      'R1 çok büyük → röle vızıldar ya da hiç çekmez, Q1 ısınır → I_B’yi I_C/20 ile I_C/80 arasında seç.',
      'Lamba NC ucuna bağlandı → S1 açıkken yanar, kapanınca söner → “enerji gelince yansın” istiyorsan NO ucunu kullan.',
    ],
    questions: [
      'R₁ = 47 kΩ iken röle neden çekmedi? Q₁’in durumu neydi?',
      '12 V’luk, 400 Ω bobinli bir röle için kollektör akımı ve R₁ ne olur (kaynak 12 V, sürüş yine 5 V)?',
      '150 mA çeken bir röle için BC547 yerine hangi transistörü seçersin?',
      'Diyot rölenin bırakmasını neden geciktirir?',
      'Veri sayfasındaki 100 mA’e neden tam yaklaşılmaz?',
    ],
    answers: [
      'Baz akımı 91 µA’e düştü; 250 kat kazançla en çok 22,7 mA kollektör akımı çıkar. Röle çekmek için yaklaşık 45 mA ister. Q₁ aktif bölgede kaldı, üzerinde 3 V’tan fazla gerilim vardı.',
      'I_C = 12/400 = 30 mA. I_B ≈ 30/40 = 0,75 mA için R₁ = (5 − 0,7)/0,75 mA ≈ 5,7 kΩ; standart 4,7 kΩ seçilir.',
      '2N2222: 800 mA’e kadar taşır, kazancı yeterlidir. BC547’nin 100 mA sınırı aşılmış olur.',
      'Bobin akımı diyotta dolaşırken yavaş söner; çekirdek bir süre daha mıknatıslı kalır. Diyota seri direnç ya da zener eklemek bırakmayı hızlandırır.',
      'Sınır değer, parçanın bozulmadan dayanacağı en uç koşuldur; sıcaklık, üretim farkı ve açılıştaki sıçramalar paya ihtiyaç duyar. Tasarımda %70–80’i geçmemek alışkanlıktır.',
    ],
    extend: [
      'S1 yerine Arduino pini bağlayıp röleyi kodla aç-kapat (GND’leri birleştirmeyi unutma).',
      'BC547 yerine 2N7000 MOSFET kullan; kapı direncini ve gereken gerilimi veri sayfasından oku.',
      'Bobine paralel, 1 kΩ ile seri bir LED ekleyip rölenin çektiğini gösteren ışık yap.',
    ],
    safety: ['Uygulamadaki lamba 5 V’ta çalışır. Aynı röle gerçekte şebeke yükü anahtarlayacaksa kontak bağlantısını yalnız yetkili elektrikçi yapmalı, bobin tarafı ile şebeke tarafı arasında yalıtım mesafesi bırakılmalıdır.'],
  },
};

// ================================================================ Arduino oyun ve otomasyon

/** Renk → LED gerilimi (20 mA’de) */
const VF = { kirmizi: 1.9, turuncu: 2.0, sari: 2.05, yesil: 2.2, mavi: 3.0, beyaz: 3.1 };
/** Seri dirençli LED akımı; r pin iç direnci (Uno 25 Ω). LED gerilimi akımla biraz değiştiği için birkaç kez yinelenir. */
const ledI = (Vs, R, renk, r = 25) => {
  let I = 0.01;
  for (let k = 0; k < 30; k++) I = (Vs - VF[renk] - 0.0517 * log(I / 0.02)) / (R + r);
  return I;
};
const adc10 = (v) => Math.round((v / 5) * 1023);
/** Mors: harflerin birim sayısı (her işaretten sonra 1, harften sonra 2 birim daha boşluk) */
const morsBirim = (...kod) => kod.reduce((s, h) => s + [...h].reduce((t, x) => t + (x === '.' ? 2 : 4), 0) + 2, 0);

const ARDUINO_1 = {
  'RGB renk karıştırıcı': {
    aim: 'Üç düğmeyle kırmızı, yeşil ve mavi ışığı karıştırıp istediğin rengi elde etmek; düğmenin geriliminin ekrandaki 0–255 sayısına nasıl dönüştüğünü görmek.',
    theory: [
      'RGB LED’in içinde üç küçük LED vardır: kırmızı, yeşil ve mavi. Gözümüz üçünü birlikte tek bir renk olarak görür.',
      'Potansiyometre, çevirdikçe 0 V ile 5 V arasında gerilim veren bir düğmedir. Arduino bu gerilimi 0–1023 arası bir sayıya çevirir (analogRead).',
      'Program sayıyı 4’e böler: 0–255. analogWrite bu sayıyı PWM’e çevirir: pin çok hızlı açılıp kapanır, 255 “hep açık”, 128 “yarı süre açık” demektir.',
      'LED ne kadar uzun süre açık kalırsa o kadar parlak görünür. Ortalama akım = açık kalma oranı × tam akım.',
    ],
    design: [
      TASARIM,
      ['R₁, R₂, R₃', '220 Ω', 'Her renk için en çok 8–13 mA; LED ve pin için güvenli'],
      ['PWM pinleri', '9, 10, 11', 'Uno’da analogWrite yalnız “~” işaretli pinlerde çalışır'],
      ['Üç ayrı direnç', '3 adet', 'Renklerin gerilimleri farklıdır; tek ortak dirençle renkler birbirini etkilerdi'],
    ],
    procedure: [
      'Simüle Et’e geç ve seri monitörü aç. R, G ve B sayılarını oku.',
      'POT1’i %100, ötekileri %0 yap: yalnız kırmızı yanmalı. Seri monitörde R kaç?',
      'POT1 ve POT2 %100, POT3 %0 iken çıkan rengin adını yaz. Sonra üçünü de %100 yap.',
      'Turuncu elde etmeye çalış: kırmızıyı %100’de tut, yeşili yavaşça artır. Bulduğun R, G, B sayılarını yaz.',
      'POT1’i %80 yap, POT1’in orta ucuna voltmetre bağla ve gerilimi oku. Sayıyla ilişkisini bul.',
      'R1’i seçip ortalama akımı oku; POT1’i %40 yapınca akım yarıya iniyor mu?',
    ],
    expected: [
      OLCUM,
      ['POT1 orta ucu (%80)', V(4), '4,00 V'],
      ['Seri monitörde R (POT1 %80)', `${Math.floor(adc10(4) / 4)}`, '204'],
      ['Kırmızı ortalama akımı (%80)', mA((204 / 255) * ledI(5, 220, 'kirmizi')), '10,2 mA'],
      ['Mavi ortalama akımı (POT3 %20)', mA((51 / 255) * ledI(5, 220, 'mavi'), 2), '1,67 mA'],
    ],
    errors: [
      'RGB LED’in en uzun bacağı 5 V’a takıldı → hiçbir renk yanmaz → bu LED ortak eksilidir (ortak katot), uzun bacak GND’ye gider.',
      'Potansiyometrenin orta ucu yerine kenar ucu A0’a takıldı → sayı hep 0 ya da hep 255 kalır → orta ucu analog pine bağla.',
      'Renkler karıştı (kırmızı düğme maviyi açıyor) → 9, 10, 11 numaralı kabloların sırası yanlış → kabloları ya da koddaki pin numaralarını değiştir.',
      'Dirençler unutuldu → LED çok parlak yanar ve bozulur → her renk ucuna ayrı 220 Ω koy.',
    ],
    questions: [
      'Kırmızı ve yeşil birlikte yanınca hangi renk çıkar? Bu, sulu boyayla karıştırmaktan neden farklıdır?',
      'Program analogRead değerini neden 4’e bölüyor?',
      'R = 128 iken LED gerçekte yarı akımla mı yanar, yoksa yarı süre mi yanar?',
      'Üç rengi de 255 yaptığında tam beyaz yerine hafif renkli görebilirsin. Neden?',
    ],
    answers: [
      'Sarı çıkar. Işıkta renkler toplanır (kırmızı + yeşil + mavi = beyaz); boyada ise renkler ışığı yutar, karıştıkça koyulaşır.',
      'analogRead 0–1023, analogWrite ise 0–255 arası sayı kullanır. 1024/4 = 256 olduğundan 4’e bölmek iki ölçeği eşler.',
      'Yarı süre yanar; açık olduğu anda akım hep tamdır. Açılıp kapanma çok hızlı olduğu için göz yarı parlaklık görür.',
      'Aynı dirençle kırmızıdan 12,7 mA, maviden 8,3 mA geçer ve gözün renklere duyarlılığı farklıdır. Parlak rengin sayısını azaltarak dengelersin.',
    ],
    extend: [
      'Butona basınca hazır renkler arasında (kırmızı, turuncu, mor…) geçen bir kod yaz.',
      'POT yerine for döngüsüyle renkleri yavaşça değiştirip gökkuşağı etkisi yap.',
      'Seri porttan “255,80,0” yazınca o rengi yakan bir program dene.',
    ],
  },

  'Reaksiyon süresi oyunu': {
    aim: 'LED yandığı anda butona basıp ne kadar hızlı olduğunu saniyenin binde biri (milisaniye) olarak ölçmek; millis() saatinin nasıl kullanıldığını öğrenmek.',
    theory: [
      'Arduino açıldığı andan beri geçen süreyi sayar. millis() bu süreyi milisaniye olarak verir: 1000 ms = 1 saniye.',
      'Program LED’i yakınca saati t0 diye saklar. Butona basılınca “şimdiki saat − t0” işlemini yapar; çıkan sayı senin tepki süren.',
      'LED’in ne zaman yanacağını önceden bilmemen için bekleme süresi random() ile 1–3 saniye arasında seçilir.',
      'Buton INPUT_PULLUP ile bağlıdır: basılmamışken HIGH, basılıyken LOW okunur. Bu yüzden kod “LOW mu?” diye bakar.',
      'İnsanların tepki süresi genellikle 200–300 ms’dir; 100 ms’nin altı çoğunlukla önceden basmaktır.',
    ],
    procedure: [
      'Simüle Et’e geç, seri monitörü aç ve hızın 1× olduğunu denetle.',
      'LED yanınca BTN1’e olabildiğince hızlı bas. Seri monitördeki süreyi yaz.',
      'Aynı ölçümü 5 kez yap ve ortalamasını hesapla.',
      'LED yanmadan butonu basılı tut: program ne diyor?',
      'LED yandıktan sonra 3 saniye hiç basma: hangi yazı çıkıyor?',
      'Bir arkadaşınla sırayla 5’er deneme yap; ortalamaları karşılaştır.',
      'LED1’i seçip yanarken akımını oku.',
    ],
    expected: [
      OLCUM,
      ['LED akımı', mA(ledI(5, 220, 'yesil')), '11,5 mA'],
      ['Tepki süresi (LED’den 250 ms sonra basınca)', '250 ms', '251 ms'],
      ['“Cok yavas!” yazısına kadar geçen süre', '3,00 s', '3,00 s'],
      ['LED yanmadan basınca', 'erken basma uyarısı', '“Erken bastin!” yazar'],
    ],
    errors: [
      'Buton GND yerine 5 V’a bağlandı → basmak hiçbir şey değiştirmez, hep “Cok yavas!” çıkar → butonun öteki ucu GND’ye gitmeli.',
      'INPUT_PULLUP yerine INPUT yazıldı → süreler rastgele, çoğu 0 ms çıkar → pin boşta kalmasın diye INPUT_PULLUP kullan.',
      'Simülasyon hızı 0,25× ya da 3× bırakıldı → süren gerçekte olduğundan kısa ya da uzun çıkar → ölçerken hızı 1× yap.',
      'Süre int değişkende saklandı → kart 32 saniyeden uzun açık kalınca saçma sonuç çıkar → millis() değerini unsigned long içinde tut.',
    ],
    questions: [
      'Bekleme süresi hep 2 saniye olsaydı oyun neden bozulurdu?',
      'Programda “Erken bastın” denetimi olmasa nasıl hile yapılabilirdi?',
      'randomSeed(analogRead(A0)) satırını silersen her sıfırlamada ilk bekleme süresi aynı çıkar. Neden?',
      '90 km/h hızla giden bir sürücünün tepki süresi 0,25 s ise frene basana kadar kaç metre yol alır?',
    ],
    answers: [
      'Oyuncu ritmi ezberler ve LED’i görmeden tam zamanında basar. Rastgele bekleme gerçekten görüp tepki vermeyi gerektirir.',
      'Butonu baştan basılı tutmak yeterdi: LED yanar yanmaz program 0 ms ölçerdi.',
      'random() aslında sabit bir listeden sırayla sayı okur; başlangıç yerini randomSeed belirler. Tohum verilmezse liste hep aynı yerden başlar. Boştaki A0’ın gürültüsü her açılışta farklı bir tohum verir.',
      '90 km/h = 25 m/s; 25 × 0,25 ≈ 6 metre. Araba bu sırada hiç yavaşlamaz.',
    ],
    extend: [
      'En iyi süreyi saklayıp yeni rekor kırılınca yazdıran birkaç satır ekle.',
      'Buzzer ekleyip aynı ölçümü sesle yap: sese mi ışığa mı daha hızlı tepki veriyorsun?',
      'Beş denemenin ortalamasını programın kendisi hesaplasın.',
    ],
  },

  'Elektronik zar': {
    aim: 'Butona basınca 1–6 arası rastgele sayı üreten ve bunu yedi LED’le zar yüzü gibi gösteren devreyi kurmak; bir bayttaki bitlerin LED’lere nasıl dağıldığını anlamak.',
    theory: [
      'Yedi LED, zarın noktalarıyla aynı yere dizilir: iki sütunda üç ve iki, ortada bir. D2–D8 pinlerinin her biri bir LED’i yakar.',
      'Her zar yüzü bir bayt olarak saklanır. 0b1001001 sayısında 1 olan bitler yanan LED’leri gösterir: 0., 3. ve 6. bit → D2, D5 ve D8 → zarda 3.',
      '(YUZ[n] >> i) & 1 ifadesi baytı i basamak sağa kaydırıp son bite bakar; sonuç 1 ise LED yanar.',
      'Butona basınca önce 8 kez rastgele yüz gösterilir (60 ms arayla), sonra asıl sayı seçilir. Bu, zarın yuvarlanma etkisidir.',
      'random(1, 7) 1’den 6’ya kadar sayı verir; üst sınır olan 7 dahil değildir.',
    ],
    design: [
      TASARIM,
      ['R₁ – R₇', '220 Ω', `LED başına (5 − 1,9)/245 ≈ ${mA(3.1 / 245)}`],
      ['En büyük toplam akım', mA(6 * ledI(5, 220, 'kirmizi'), 0), '6 atıldığında altı LED; Uno’nun toplam 200 mA sınırının altında'],
    ],
    procedure: [
      'Simüle Et’e geç: açılışta yalnız ortadaki LED yanar (1).',
      'BTN1’e kısa bas; LED’lerin yuvarlanıp durduğunu gör. Yanan LED’leri say, seri monitördeki sayıyla karşılaştır.',
      '30 kez at ve her sayının kaç kez geldiğini çetele tut.',
      'Çetelenden sütun grafiği çiz. Her sayıdan yaklaşık kaç tane beklerdin?',
      '6 geldiğinde UNO1’i seçip D2–D8 pinlerinin akımlarını topla.',
      'Kodda YUZ dizisinin 2. yüzünü öteki köşegene çevir (bit 1 ve bit 5) ve dene.',
    ],
    expected: [
      OLCUM,
      ['Yuvarlanma süresi', sn(8 * 0.06), '0,48 s'],
      ['Bir LED’in akımı', mA(ledI(5, 220, 'kirmizi')), '12,7 mA'],
      ['6 atılınca LED’lerin toplam akımı', mA(6 * ledI(5, 220, 'kirmizi')), '76,5 mA'],
      ['5 atılınca yanan LED', '5 adet', '5 adet'],
    ],
    errors: [
      'LED’ler masaya yanlış sırayla dizildi → sayı doğru ama nokta deseni zara benzemez → D2 sol üst, D3 sağ üst, D4–D6 orta sıra, D7 sol alt, D8 sağ alt.',
      'random(1, 6) yazıldı → 6 hiç gelmez → üst sınır dahil değildir, random(1, 7) yaz.',
      'Bir LED ters takıldı → o nokta hiç yanmaz, 4 yerine 3 nokta görünür → uzun bacak (anot) direnç tarafında olmalı.',
      'Buton uzun basılı tutuldu → zar durmadan yeniden atılır → kısa bas ya da koda “buton bırakılana kadar bekle” döngüsü ekle.',
    ],
    questions: [
      '4 yüzünün bit deseni 0b1100011’dir. Hangi pinler yanar?',
      '30 atışta her sayının tam 5 kez gelmemesi zarın hileli olduğunu gösterir mi?',
      'Zar yüzleri için aslında yedi ayrı pin gerekmez. Kaç bağımsız LED grubu yeterdi?',
      'Yuvarlanma sırasında 60 ms yerine giderek artan bekleme kullanılsa ne hissedilirdi?',
      'Kart her yeniden başlatıldığında ilk atış hep aynı. Gerçek bir oyunda bunu nasıl düzeltirsin?',
    ],
    answers: [
      '0., 1., 5. ve 6. bitler 1’dir: D2, D3, D7 ve D8. Bunlar dört köşedir.',
      'Hayır. Az sayıda denemede dalgalanma doğaldır; 30 atışta bir sayının 2 ile 9 arasında gelmesi olağandır. Yüzlerce atışta oranlar 1/6’ya yaklaşır.',
      'Dört: orta nokta, bir köşegen çifti, öteki köşegen çifti ve yan orta çift. Bu çiftler zarda her zaman birlikte yanar.',
      'Zar gerçekten yavaşlayıp duruyormuş gibi görünür; ör. delay(40 + k * 25) ile yapılır.',
      'Butona basıldığı andaki micros() değerini randomSeed’e verirsin. İnsanın bastığı an her seferinde farklıdır.',
    ],
    extend: [
      'İkinci bir buton ekle: bu, zarı 1–4 arası atsın (dört yüzlü zar).',
      'Zar dururken buzzer’dan kısa bir “tık” sesi ver.',
      '100 atışı kendiliğinden yapıp her sayının kaç kez geldiğini seri porta yazan bir sınama programı yaz.',
    ],
  },

  'Termometre (LM35 + LCD)': {
    aim: 'LM35 sıcaklık sensörünün gerilimini okuyup dereceye çevirmek ve LCD ekranda gösteren bir termometre yapmak.',
    theory: [
      'LM35 her derece için 10 mV (0,01 V) verir: 24 °C’de 0,24 V, 30 °C’de 0,30 V.',
      'Arduino 0–5 V aralığını 1023 basamağa böler. Bir basamak yaklaşık 4,9 mV, yani yaklaşık yarım derecedir.',
      'Koddaki ham × 500 / 1023 işlemi iki adımı birleştirir: sayıyı volta çevirir (× 5/1023), voltu dereceye çevirir (× 100).',
      'LCD ekran I2C ile bağlıdır: yalnız iki veri kablosu (SDA → A4, SCL → A5) yeter. Ekranın adresi 0x27’dir.',
    ],
    procedure: [
      'Simüle Et’e geç; LCD’de “Termometre” ve sıcaklığı gör.',
      'Voltmetre ekle: + ucunu LM35’in Vout ucuna, − ucunu GND’ye bağla. Gerilimi yaz; 100 ile çarp, dereceyi bul.',
      'LM35’in sıcaklığını 25, 30, 37 ve 100 °C yap. Her birinde ekrandaki değeri ve voltmetreyi tabloya yaz.',
      'Gerçek sıcaklık ile ekrandaki değerin farkını hesapla. En büyük fark kaç derece?',
      'Kodu değiştirip ikinci satırın sonuna Fahrenheit değerini de yazdır: F = C × 1,8 + 32.',
      'Kodda 0x27 adresini 0x3F yap. Ekrana ne oldu? Sonra geri al.',
    ],
    expected: [
      OLCUM,
      ['Vout gerilimi (24 °C)', V(0.24, 3), '0,240 V'],
      ['Seri monitördeki sıcaklık (24 °C)', `${num((adc10(0.24) * 500) / 1023, 2)} °C`, '23,95 °C'],
      ['Seri monitördeki sıcaklık (100 °C)', `${num((adc10(1.0) * 500) / 1023, 2)} °C`, '100,20 °C'],
      ['Okumanın en küçük adımı', `${num(500 / 1023, 2)} °C`, '0,49 °C'],
    ],
    errors: [
      'LM35 ters takıldı → sensör ısınır, okuma saçma çıkar → düz yüzü sana bakarken soldan sağa +Vs, Vout, GND.',
      'Ekran aydınlık ama boş → adres yanlış ya da kontrast kısık → I2C tarayıcı örneğiyle adresi bul, gerçek modülde arkadaki mavi ayarı çevir.',
      'SDA ile SCL yer değiştirdi → ekran hiç yazmaz → SDA A4’e, SCL A5’e.',
      'Bölmede 500 / 1023 önce hesaplandı (tam sayı) → sonuç hep 0 çıkar → 500.0 yazarak ondalıklı hesaplat.',
    ],
    questions: [
      'Vout 0,37 V ise sıcaklık kaç derecedir?',
      'Ekran 24 °C yerine 23,9 gösteriyor. Sensör mü bozuk?',
      'Termometrenin daha ince basamaklarla ölçmesi için ne yapılabilir?',
      'LM35 sıfırın altını bu bağlantıyla ölçebilir mi?',
    ],
    answers: [
      '0,37 / 0,01 = 37 °C; insan vücut sıcaklığı.',
      'Hayır. Arduino gerilimi 4,9 mV’luk basamaklarla okur: 0,240 V, 49. basamağa düşer ve bu 23,95 °C demektir. Hata yarım basamaktan küçüktür.',
      'analogReference(INTERNAL) ile üst sınırı 1,1 V’a indirmek basamağı yaklaşık 0,1 °C yapar. Sensör en çok 1 V verdiği için bu yeterlidir.',
      'Hayır, çıkış 0 V’un altına inemez. Sıfırın altı için eksi besleme ya da DS18B20 gibi dijital sensör gerekir.',
    ],
    extend: [
      'En yüksek ve en düşük sıcaklığı da saklayıp gösteren satır ekle.',
      '30 °C’yi geçince ekrana “SICAK!” yazan ve LED yakan bir uyarı ekle.',
      'Son 10 ölçümün ortalamasını alıp ekrandaki sayının oynamasını azalt.',
    ],
  },

  'Otomatik bitki sulama': {
    aim: 'Toprak nemini ölçüp kuruyunca pompayı kendiliğinden çalıştıran sistemi kurmak; iki ayrı eşiğin (histerezis) pompayı sık aç-kapadan nasıl koruduğunu ölçmek.',
    theory: [
      'Toprak nemi sensörü kuru toprakta yüksek, ıslak toprakta düşük gerilim verir. map(ham, 1023, 0, 0, 100) bu ters ilişkiyi yüzde neme çevirir.',
      'Nem %40’ın altına inince pompa açılır, %55’i geçince kapanır. Aradaki bölgede son durum korunur.',
      'Tek eşik (ör. %40) olsaydı, su gelir gelmez nem 41 olur pompa durur, az sonra 39 olur yeniden çalışırdı. Röle ve pompa birkaç günde yıpranırdı.',
      'Röle modülü LOW ile çeker. setup() içinde pine HIGH yazılmasının nedeni, kart açılırken pompanın bir an çalışmasını önlemektir.',
      'Pompa 12 V’luk ayrı kaynaktan beslenir. Arduino yalnız rölenin bobinini yönetir; pompanın 0,5 A’lik akımı karttan geçmez.',
    ],
    design: [
      TASARIM,
      ['Açma eşiği', '%40', 'Saksı bitkilerinin çoğu için “kuru” sayılabilecek başlangıç değeri; toprağına göre ayarla'],
      ['Kapama eşiği', '%55', '15 puanlık ara, dakikalarca süren çalışma aralığı verir'],
      ['Pompa', '12 V, 24 Ω', '0,5 A ve 6 W; röle kontağının 10 A sınırının çok altında'],
    ],
    procedure: [
      'Simüle Et’e geç: nem %30 iken röle çekili, pompa dönüyor olmalı. Seri monitörü aç.',
      'SM1’in AO ucuna voltmetre bağla. Nemi %0, %30, %60 ve %100 yapıp gerilimleri yaz.',
      'M1’i seçip pompa akımını oku.',
      'Nemi %30’dan birer birer artır; her değerde 1 saniye bekle. Pompanın durduğu nemi yaz.',
      'Şimdi nemi birer birer azalt; pompanın yeniden çalıştığı nemi yaz.',
      'İki değer arasındaki farkı (ölü bandı) hesapla. Koddaki 55’i 41 yap ve deneyi tekrarla: ne değişti?',
    ],
    expected: [
      OLCUM,
      ['AO gerilimi (nem %30)', V(5 * 0.7), '3,48 V'],
      ['Seri monitördeki nem (%30)', '%30', '%30'],
      ['Pompa akımı', A(12 / 24), '0,499 A'],
      ['Pompanın durduğu nem', '%56', '%57'],
      ['Pompanın yeniden çalıştığı nem', '%39', '%39'],
    ],
    errors: [
      'Röle modülünün COM ve NC uçları kullanıldı → pompa toprak ıslakken çalışır, kuruyken durur → pompayı NO ucuna bağla.',
      'setup() içinde digitalWrite(7, HIGH) unutuldu → kart açılırken pompa bir an çalışır → röle LOW ile çektiği için önce HIGH yaz.',
      'Pompa Arduino’nun 5 V ucundan beslendi → kart sürekli yeniden başlar → pompaya ayrı 12 V kaynak ver.',
      'Sensör uzun süre toprakta sürekli beslendi → gerçekte metal uçlar paslanır, okuma kayar → sensörü bir pinden yalnız ölçüm anında besle ya da kapasitif sensör kullan.',
    ],
    questions: [
      'Pompanın %55 yerine %57’de durmasının iki nedeni nedir?',
      'Nem %48 iken pompa çalışıyor mu? Yalnız bu bilgiyle söyleyebilir misin?',
      'Su deposu boşalırsa bu program ne yapar? Nasıl koruma eklersin?',
      'delay(500) yerine delay(60000) yazılsa gerçek bir saksıda ne kazanılır, ne kaybedilir?',
      'Sensör kablosu koparsa (A0 ≈ 5 V okunursa) sistem ne yapar? Bu güvenli mi?',
    ],
    answers: [
      'Koşul “> 55” olduğu için en az 56 gerekir; ayrıca analogRead ve map() tam sayıya yuvarlar, %56’lık toprak 55 okunabilir.',
      'Hayır. %48 ölü bandın içindedir: nem yükseliyorsa pompa çalışıyordur, düşüyorsa durmuştur.',
      'Nem hiç artmadığı için pompa sonsuza kadar kuru çalışır ve bozulur. millis() ile “en çok 30 saniye çalış, sonra hata ver” sınırı ya da depoya şamandıra eklenir.',
      'Suyun toprağa yayılmasına zaman tanınır ve sensör daha az yıpranır; ama pompa en az bir dakika çalışır, küçük saksı taşabilir.',
      'Program %0 nem okur ve pompayı sürekli çalıştırır; güvenli değildir. Olağan dışı (ör. %2’nin altındaki) değerlerde pompayı kapatan bir denetim gerekir.',
    ],
    extend: [
      'Depoya şamandıra anahtarı ekle; su bittiyse pompayı durdur ve kırmızı LED yak.',
      'LCD ekrana nemi ve pompanın durumunu yazdır.',
      'Pompayı en çok 5 saniye çalıştırıp 30 saniye bekleten “ver ve bekle” sulaması yaz.',
    ],
    safety: ['Suyu elektronik parçalardan uzak tut; pompa ve kaynak kablolarını saksının altına değil yanına al. Pompayı yalnız 12 V’luk yalıtılmış adaptörle besle.'],
  },

  'Akıllı fan (DHT11 + MOSFET)': {
    aim: 'Sıcaklık yükseldikçe fanı kademeli olarak hızlandırmak; map() ile sıcaklıktan PWM değerine geçişi ve MOSFET modülünün rolünü ölçümle göstermek.',
    theory: [
      'DHT11 sıcaklığı ve nemi sayı olarak tek kablodan gönderir; analog okuma gerekmez. Sıcaklığı 1 °C’lik adımlarla verir.',
      'map(t, 25, 35, 80, 255) sıcaklığı PWM değerine çevirir: her derece 17,5 birim ekler. 30 °C → 80 + 5·17,5 = 167.',
      'Alt sınır 0 değil 80’dir: çok düşük doluluk oranlarında fanın motoru sürtünmeyi yenip dönemez, yalnız vızıldar.',
      'MOSFET modülü 12 V’luk fanın eksi hattını açıp kapatır. Pin yalnız SIG ucunu sürer; fanın akımı karttan geçmez.',
      'Fan akımı yaklaşık olarak doluluk ile orantılıdır: tam hızda 109 mA × (167/255) ≈ 71 mA.',
    ],
    design: [
      TASARIM,
      ['Başlama sıcaklığı', '25 °C', 'Oda sıcaklığında fan sussun'],
      ['Tam hız sıcaklığı', '35 °C', 'map() bu değerin üstünde 255’i aşar; constrain sınırlar'],
      ['PWM pini', '9', 'Uno’da PWM verebilen pinlerden biri'],
    ],
    procedure: [
      'Simüle Et’e geç, seri monitörden sıcaklığı ve fan değerini oku.',
      'DHT1’in sıcaklığını 24, 25, 26, 28, 30, 35 ve 40 °C yap. Her adımda en az 1 saniye bekle; PWM değerini ve FAN1 akımını tabloya yaz.',
      'PWM–sıcaklık grafiği çiz: hangi noktada sıçrama var, hangi noktada düzleşiyor?',
      'Seri portun Grafik sekmesini aç; sıcaklığı değiştirirken iki eğriyi birlikte izle.',
      'Osiloskop ekle: CH1’i 9 numaralı pine bağla ve 30 °C’deki doluluğu ölç.',
      '25 °C ile 26 °C arasında gidip gel. Fan nasıl davranıyor? Buraya histerezis eklemeyi dene.',
    ],
    expected: [
      OLCUM,
      ['PWM değeri (30 °C)', `${Math.trunc(80 + (5 * 175) / 10)}`, '167'],
      ['Fanın ortalama gerilimi (30 °C)', V((167 / 255) * 12), '7,84 V'],
      ['Fanın ortalama akımı (30 °C)', mA((167 / 255) * ((12 - 3.5 + 0.24) / 80)), '71,3 mA'],
      ['Fan akımı (35 °C, tam hız)', mA((12 - 3.5 + 0.24) / 80, 0), '109 mA'],
    ],
    errors: [
      'Modülün SIG ucu PWM olmayan bir pine (ör. 7) bağlandı → fan ya hiç dönmez ya tam hızda döner → 3, 5, 6, 9, 10 ya da 11 kullan.',
      '12 V kaynağın eksisi ile Arduino GND’si ayrı kaldı → bazı modüllerde fan hiç dönmez → modülün GND ucunu karta bağla.',
      'DHT kitaplığı yüklenmedi ya da tür DHT22 yazıldı → okuma “nan” ya da saçma çıkar → DHT dht(2, DHT11) yaz.',
      'map() sonucuna constrain uygulanmadı → 40 °C’de 342 çıkar, analogWrite bunu yanlış yorumlar ve fan yavaşlar → constrain(…, 0, 255) kullan.',
    ],
    questions: [
      '28 °C’de PWM değeri kaç olur? map() sonucu neden tam sayıdır?',
      'Fan 25 °C’de dururken 26 °C’de birden 97 değeriyle başlıyor. Bu bir hata mı?',
      'Fan hızını MOSFET yerine röleyle ayarlayabilir miydin?',
      'Fan 12 V’ta 109 mA, PWM 167’de 71 mA çekiyor. Çekilen güç yüzde kaça iner?',
      'DHT11’in 1 °C’lik adımı bu proje için yeterli mi?',
    ],
    answers: [
      '80 + 3·17,5 = 132,5; map() tam sayı bölmesi yaptığı için küsuratı atar ve 132 verir.',
      'Hayır, bilerek yapılmıştır. 80’in altındaki değerlerde fan dönmeye başlayamaz; bu yüzden eğri 0’dan 80’in üstüne sıçrar.',
      'Hayır. Röle saniyede en çok birkaç kez açılıp kapanabilir ve kontakları yıpranır. PWM saniyede yüzlerce anahtarlama ister, bunu yarı iletken yapar.',
      '12 V × 71 mA = 0,86 W; tam hızda 1,31 W. Güç yaklaşık %65’e iner, doluluk oranıyla aynı.',
      'Evet: her derece hızı yalnız %7 değiştirir. Daha yumuşak geçiş istenirse 0,1 °C çözünürlüklü DHT22 kullanılır.',
    ],
    extend: [
      'Nem %70’i geçince sıcaklık düşük olsa da fanı en az yarım hızda çalıştır.',
      'OLED ekrana sıcaklığı ve fan yüzdesini çubukla çiz.',
      'Fanı kapatma eşiğini 24 °C’ye çekip histerezis ekle; 25–26 °C arasında aç-kapa kalkıyor mu?',
    ],
  },

  'Kronometre (TM1637)': {
    aim: 'İki butonlu, saniye ve salise gösteren bir kronometre yapmak; delay() ile saymak yerine millis() farkı almanın neden doğru sonuç verdiğini ve buton kenarının nasıl yakalandığını görmek.',
    theory: [
      'Süreyi döngü sayarak ölçmek hatalıdır: döngünün kendi süresi sayıma karışır. Burada başlangıç anı saklanır ve gecen = millis() − baslangic hesaplanır; döngü yavaşlasa da süre doğru kalır.',
      'Durdurup yeniden başlatınca kaldığı yerden sürmesi için baslangic = millis() − gecen yazılır: başlangıç, geçen süre kadar geriye alınır.',
      'Buton kenarı: program butonun önceki durumunu saklar ve yalnız HIGH’tan LOW’a geçişte işlem yapar. Basılı tutmak tek basış sayılır.',
      'TM1637, dört haneyi kendi sürer ve yalnız iki kablo ister (CLK, DIO). İlk iki hane saniye, son iki hane salisedir (saniyenin yüzde biri).',
      'Döngü 20 ms’de bir döner: ekran saniyede 50 kez yenilenir, buton da en çok bu kadar gecikmeyle fark edilir.',
    ],
    procedure: [
      'Simüle Et’e geç: ekranda 00:00 görmelisin. Seri monitörü aç.',
      'BTN1’e bas: sayım başlar. Alt çubuktaki simülasyon süresini yaz.',
      'Yaklaşık 10 saniye sonra BTN1’e yeniden bas ve ekranı oku. Simülasyon süresindeki farkla karşılaştır.',
      'BTN1’e bir daha bas: süre sıfırdan mı, kaldığı yerden mi devam ediyor?',
      'BTN1’i basılı tut: kronometre neden bir kez tepki veriyor?',
      'BTN2’ye basıp sıfırla. Sayım sürerken de dene.',
      'Koddaki delay(20) değerini 200 yap: ölçülen süre bozuluyor mu, yoksa yalnız görüntü mü takılıyor?',
    ],
    expected: [
      OLCUM,
      ['Ekrandaki süre (10,00 s sonra durdurunca)', '10,00 s', '9,98 s'],
      ['Ekranın bir saniyede yenilenmesi', `${num(1 / 0.02, 0)} kez`, '50 kez'],
      ['BTN2’den sonra ekran', '00:00', '00:00'],
    ],
    errors: [
      'CLK ile DIO yer değiştirdi → ekran boş kalır → koddaki TM1637Display ekran(2, 3) sırası CLK, DIO’dur; kabloları buna göre tak.',
      'Kenar algılama yerine yalnız “buton LOW mu” yazıldı → basılı tutarken kronometre başla-dur-başla diye titrer → önceki durumu sakla.',
      'Gerçek butonda sekme nedeniyle bir basış iki kez sayılıyor → kronometre başlar başlamaz durur → 20–50 ms’lik bekleme ya da kondansatör ekle; bu programda delay(20) bunu kısmen yapar.',
      'gecen değişkeni int yapıldı → 32,7 saniyeden sonra eksi değer görünür → unsigned long kullan.',
    ],
    questions: [
      'Kronometre 100 saniyeyi geçince ekranda ne görünür? Neden?',
      'millis() ile ölçüm neden döngü ne kadar sürerse sürsün doğrudur?',
      'Ölçülen süre gerçek süreden en çok ne kadar sapabilir?',
      'İki noktanın yanması kodda hangi sayıyla sağlanıyor?',
      'Uno’nun kristali yerine seramik rezonatör bulunur; %0,5’e varan sapma olabilir. Bir saatte bu kaç saniye eder?',
    ],
    answers: [
      'Saniye 100’e göre kalanı alındığı için ekran 00’dan yeniden başlar: 105 s, 05 olarak görünür. gecen değişkeni doğru süreyi tutmaya devam eder.',
      'Çünkü iki anın farkı alınır. Döngü 5 ms de sürse 200 ms de sürse başlangıç ve bitiş saatleri aynı kalır; yalnız ekranın yenilenme sıklığı değişir.',
      'Başlatma en çok bir döngü (≈ 20 ms) geç fark edilir; durdurunca ekranda bir önceki döngüde hesaplanan süre kalır. Sonuç en çok yaklaşık 0,04 s eksik çıkar.',
      'showNumberDecEx’in ikinci parametresi 0b01000000. Bu bit ikinci hanenin noktasını, yani iki nokta üst üsteyi açar.',
      '3600 × 0,005 = 18 s. Uzun süreli saatlerde bu yüzden DS3231 gibi gerçek zaman entegresi kullanılır.',
    ],
    extend: [
      '60 saniyeden sonra dakika:saniye biçimine geçen bir gösterim yaz.',
      'Üçüncü bir butonla tur süresi (lap) kaydedip seri porta yazdır.',
      'Geri sayım sayacı yap: 00:00’a gelince buzzer çalsın.',
    ],
  },

  'Işık takip eden servo': {
    aim: 'İki LDR’nin gerilim farkına bakarak servoyu daha aydınlık yöne çevirmek; güneş panellerini döndüren sistemin küçük bir modelini kurup dönüş hızını ölçmek.',
    theory: [
      'Her LDR bir 10 kΩ dirençle gerilim bölücü kurar. Işık arttıkça LDR’nin direnci düşer, A0 ya da A1 gerilimi yükselir: V = 5·10k/(10k + R_LDR).',
      'Program iki okumanın farkına bakar. Fark 20’den büyükse servo o tarafa 2° döner; −20’den küçükse ters yöne.',
      '±20’lik ölü bant küçük farklarda servonun titremesini önler. İki taraf eşit aydınlanınca servo durur.',
      'Her döngü 50 ms sürer ve en çok 2° döner: hız 40°/s’dir. 90°’den 180°’ye 45 adım, yani 2,25 s gerekir.',
      'Gerçek izleyicide LDR’ler servonun üstünde döner; kol ışığa dönünce iki okuma eşitlenir ve hareket kendiliğinden durur. Buna kapalı çevrim denir.',
    ],
    design: [
      TASARIM,
      ['R₁ = R₂', '10 kΩ', 'LDR’nin 10 lx direncine eşit; loş ışıkta duyarlılık en yüksek'],
      ['Ölü bant', '±20', '1023 basamağın %2’si; yaklaşık 0,1 V'],
      ['Adım', '2° / 50 ms', 'Ani sıçrama yok, hareket yumuşak'],
    ],
    procedure: [
      'Simüle Et’e geç, seri monitörü aç: Sol, Sag ve Aci değerlerini izle.',
      'LDR1 400 lx, LDR2 20 lx iken servonun hangi yöne döndüğünü ve 180°’ye kaç saniyede ulaştığını ölç (gerekirse sıfırla düğmesiyle yeniden başlat).',
      'İki LDR’nin değerlerini değiştir (LDR1 20 lx, LDR2 400 lx): servo ters yöne dönmeli.',
      'Servo ortadayken iki LDR’yi de 300 lx yap: durduğunu gör.',
      'LDR2’yi 10 lx’lik adımlarla azalt; servonun yeniden hareket ettiği ışık farkını bul.',
      'Koddaki 20 eşiğini 5 yap ve aynı deneyi tekrarla.',
    ],
    expected: [
      OLCUM,
      ['A0 gerilimi (400 lx)', V((5 * 10e3) / (10e3 + ldr(400))), '4,74 V'],
      ['A1 gerilimi (20 lx)', V((5 * 10e3) / (10e3 + ldr(20))), '3,17 V'],
      ['Seri monitörde Sol', `${adc10((5 * 10e3) / (10e3 + ldr(400)))}`, '972'],
      ['90°’den 180°’ye dönüş süresi', sn(45 * 0.05), '2,20 s'],
    ],
    errors: [
      'LDR ile 10 kΩ yer değiştirdi → servo ışıktan kaçar → LDR 5 V ile analog pin arasında olmalı (ya da koddaki işaretleri çevir).',
      'Servo USB’den beslendi, yük takılı → kart sürekli yeniden başlar → servoya ayrı 5 V kaynak ver, GND’leri birleştir.',
      'Ölü bant kaldırıldı (0 yapıldı) → servo sürekli ileri geri titrer, ısınır → en az 10–20’lik band bırak.',
      'İki LDR arasına gölgelik konmadı → iki okuma hep yakın çıkar, servo tepkisiz kalır → aralarına dik bir karton yerleştir.',
    ],
    questions: [
      'LDR1 300 lx, LDR2 290 lx iken servo neden kıpırdamaz?',
      'Bu deneyde servo 180°’ye dayanana kadar neden hiç durmuyor? Gerçek düzenekte ne farklı olurdu?',
      'Servonun iki kat hızlı dönmesi için iki farklı değişiklik öner. Hangisi daha yumuşak hareket verir?',
      'Çok parlak ışıkta (1000 lx üstü) sistemin duyarlılığı neden azalır?',
      'Güneş paneli için gün boyu bu kadar hızlı izleme gerekir mi?',
    ],
    answers: [
      'Okumalar 960 ve 958’dir; fark 2, ölü bandın (20) içindedir.',
      'Simülasyonda LDR’lere düşen ışık elle verilir, servo dönse de değişmez. Gerçekte sensörler kolla birlikte döner, ışığa bakınca fark sıfırlanır ve servo durur.',
      'Adımı 4° yapmak ya da delay’i 25 ms’ye indirmek. İkincisi daha yumuşaktır, çünkü adımlar küçük kalır.',
      'LDR’nin direnci 10 kΩ’un yanında çok küçülür, iki gerilim de 5 V’a yapışır. Parlak ortam için bölücü direnci 1 kΩ’a düşürülür.',
      'Hayır. Güneş saatte 15° ilerler; birkaç dakikada bir küçük adım yeter ve motor daha az enerji harcar.',
    ],
    extend: [
      'Gece olunca (iki okuma da düşükse) servoyu sabah konumuna döndüren bir satır ekle.',
      'İkinci bir servo ve iki LDR daha ekleyip yukarı-aşağı da izleyen iki eksenli sistem tasarla.',
      'Küçük bir güneş pili bağla; izlemeli ve sabit durumdaki gerilimleri karşılaştır.',
    ],
  },

  'Simon hafıza oyunu': {
    aim: 'Her turda bir öğe uzayan ışık ve ses dizisini saklayıp oyuncunun yanıtıyla karşılaştıran hafıza oyununu kurmak; dizi, fonksiyon ve zaman aşımı kavramlarını bir arada kullanmak.',
    theory: [
      'dizi[] adlı bellek bölümü oyunun şifresini tutar. Her turda sonuna 0–3 arası rastgele bir sayı eklenir ve uzunluk bir artar.',
      'calYak(i, sure) fonksiyonu i numaralı LED’i yakar, aynı anda o renge ait notayı çalar. Aynı iş hem gösterimde hem oyuncu yanıtında kullanıldığı için kod kısalır.',
      'tone(6, frekans, süre) kare dalga üretir. Kırmızı 262 Hz (do), yeşil 330 Hz (mi), mavi 392 Hz (sol), sarı 523 Hz (ince do).',
      'bekleButon() 4 saniye içinde basılan butonun numarasını döndürür; süre dolarsa −1 döner ve bu “yanlış” sayılır.',
      'Gösterimde her öğe 350 ms yanar, 120 ms söner. n öğelik dizinin gösterimi n × 0,47 s sürer.',
    ],
    design: [
      TASARIM,
      ['R₁ – R₄', '220 Ω', 'LED başına 8–13 mA'],
      ['Dizi uzunluğu', '32 öğe', 'int başına 2 bayt: 64 bayt SRAM; insan hafızası bu uzunluğa zor ulaşır'],
      ['Yanıt süresi', '4 s', 'Düşünmeye yeter, oyunu bekletmez'],
    ],
    procedure: [
      'Simüle Et’e geç, seri monitörü aç: “Tur 1” yazınca bir LED yanar ve notası çalar.',
      'Yanan LED’e karşılık gelen butona bas (BTN1 kırmızı, BTN2 yeşil, BTN3 mavi, BTN4 sarı).',
      'Diziyi 4. tura kadar doğru tekrarla; her turda gösterilen sırayı deftere yaz.',
      'Bilerek yanlış butona bas: çıkan yazıyı ve skoru kaydet.',
      'Yeni oyunda hiçbir butona basma ve “Oyun bitti” yazısına kadar geçen süreyi ölç.',
      'Koddaki 350 değerini tur ilerledikçe kısalan bir ifadeyle değiştir, ör. max(120, 350 - uzunluk * 20). Zorluk nasıl değişiyor?',
    ],
    expected: [
      OLCUM,
      ['Bir öğenin yanma süresi', ms(0.35), '346 ms'],
      ['Kırmızı LED’in notası', '262 Hz', '262 Hz'],
      ['Kırmızı LED akımı', mA(ledI(5, 220, 'kirmizi')), '12,7 mA'],
      ['Hiç basılmayınca oyunun bitmesi (LED söndükten sonra)', sn(0.12 + 4), '4,12 s'],
    ],
    errors: [
      'LED ve buton sıraları uyuşmuyor → doğru bastığın halde oyun biter → BUTONLAR ve LEDLER dizilerinde aynı sıradaki pinler aynı renge ait olmalı.',
      'Butonlar 5 V’a bağlandı → hiçbir basış algılanmaz, her oyun 4 saniyede biter → butonların öteki ucu GND’ye.',
      '“while (digitalRead(…) == LOW)” satırı silindi → tek basış iki yanıt sayılır → buton bırakılana kadar bekle.',
      'uzunluk 32’yi geçince denetlenmedi → dizi taşar, program anlamsız davranır → sınıra gelince sıfırla.',
    ],
    questions: [
      'Üçüncü turun gösterimi kaç saniye sürer?',
      'Skor neden uzunluk − 1 olarak yazdırılıyor?',
      'Her öğe dört olasılıklıdır. Beş öğelik diziyi rastgele basarak tutturma olasılığı nedir?',
      'bekleButon() içinde delay(4000) kullanılsaydı ne olurdu?',
      'Dizi elemanları int yerine byte olsaydı kaç bayt SRAM kazanılırdı?',
    ],
    answers: [
      '3 × (0,35 + 0,12) = 1,41 s. Son LED’in söndüğü ana kadar 1,29 s.',
      'uzunluk o an oynanan turdur ve oyuncu onu tamamlayamamıştır; tamamladığı son tur bir eksiğidir.',
      '(1/4)⁵ = 1/1024, yaklaşık binde bir. Şansla ilerlemek neredeyse olanaksızdır.',
      'Program 4 saniye boyunca butonlara hiç bakamazdı. millis() ile süre tutmak, beklerken butonları okumayı sağlar.',
      '32 × (2 − 1) = 32 bayt. Uno’da toplam 2048 bayt SRAM olduğundan büyük projelerde bu tür tasarruf önemlidir.',
    ],
    extend: [
      'En yüksek skoru EEPROM’a yaz; kart kapanınca silinmesin.',
      'OLED ekrana tur numarasını ve skoru göster.',
      'İki kişilik kip: birinci oyuncu diziye bir öğe ekler, ikincisi hepsini tekrarlar.',
    ],
  },

  'Mors kodu çalıcı': {
    aim: 'Seri porttan yazılan metni mors koduna çevirip LED ve buzzer’la çalmak; mors zamanlamasının birim süreye nasıl dayandığını ölçmek.',
    theory: [
      'Mors kodunda her harf kısa (nokta) ve uzun (çizgi) işaretlerden oluşur. Çizgi, noktanın üç katı sürer. Bu programda nokta (birim) 120 ms’dir.',
      'Aynı harfin işaretleri arasında 1 birim, harfler arasında 3 birim boşluk vardır. Program her işaretten sonra 1, harf sonunda 2 birim daha bekler: toplam 3.',
      'HARF[] dizisinde A–Z harflerinin kodları metin olarak durur. ch − ‘A’ işlemi harfi sıra numarasına çevirir: A → 0, B → 1.',
      'SOS: üç nokta, üç çizgi, üç nokta. Süre = (8 + 14 + 8) birim = 30 × 0,12 s = 3,6 s.',
      'Program yalnız İngilizce harfleri bilir; Ş, Ç, Ğ gibi harfler ve rakamlar atlanır.',
    ],
    design: [
      TASARIM,
      ['BIRIM', '120 ms', 'Yaklaşık dakikada 10 kelime; yeni başlayan için izlenebilir hız'],
      ['Ton', '700 Hz', 'Telsizcilerin alışık olduğu, kulağı yormayan frekans aralığı'],
    ],
    procedure: [
      'Simüle Et’e geç, seri monitörün gönderme kutusuna SOS yaz ve gönder.',
      'LED ile buzzer’ı izle; seri monitörde her harfin kodunu oku.',
      'Mantık analizörü ekle: D0’ı 13 numaralı pine, GND’yi GND’ye bağla. SOS’u yeniden gönder.',
      'Diyagramda bir noktanın, bir çizginin ve harf arası boşluğun süresini ölç; birimin kaç katı olduklarını yaz.',
      '“Caliniyor” ile “Bitti” yazıları arasındaki süreyi ölç ve hesapla karşılaştır.',
      'Adını (Türkçe harfsiz) gönder; toplam süreyi önce hesapla, sonra ölç.',
      'BIRIM’i 60 yap: hâlâ kulakla ayırt edebiliyor musun?',
    ],
    expected: [
      OLCUM,
      ['Nokta süresi', ms(0.12), '120 ms'],
      ['Çizgi süresi', ms(0.36), '360 ms'],
      ['SOS’un toplam süresi', sn(morsBirim('...', '---', '...') * 0.12), '3,60 s'],
      ['Ton frekansı', '700 Hz', '700 Hz'],
      ['LED akımı', mA(ledI(5, 220, 'sari')), '12,1 mA'],
    ],
    errors: [
      'Arduino IDE’nin seri monitöründe satır sonu kapalı → metin bir saniye gecikmeyle çalar → “Yeni satır” seçeneğini aç.',
      'Hız uyuşmuyor (9600 yerine 115200) → harfler yerine garip simgeler görünür → iki tarafı da 9600 yap.',
      'Türkçe karakterle yazıldı (ör. “ŞEKER”) → bazı harfler hiç çalınmaz → A–Z arası harf kullan.',
      'Buzzer’ın iki ucu da GND’de → LED çalışır, ses çıkmaz → + ucu 8 numaralı pine.',
    ],
    questions: [
      'E harfi neden tek noktadır da Q dört işaretlidir?',
      '“AB” metninin süresini hesapla (A = .- , B = -...).',
      'Program çalarken yeni metin gönderirsen ne olur?',
      'Uluslararası morsta kelimeler arası boşluk 7 birimdir. Programda boşluk için neden delay(BIRIM * 7) değil de delay(BIRIM * 4) yazılmıştır?',
      'LED’in söndüğü 1 birim olmasaydı S ile bir uzun işaret nasıl ayırt edilirdi?',
    ],
    answers: [
      'Kodlar İngilizcede harflerin sıklığına göre dağıtılmıştır. En sık geçen E en kısa, seyrek geçen Q uzun koddur; mesaj toplamda kısalır.',
      `A: 2 + 4 + 2 = 8 birim; B: 4 + 2 + 2 + 2 + 2 = 12 birim. Toplam ${morsBirim('.-', '-...')} birim = ${sn(morsBirim('.-', '-...') * 0.12, 1)}.`,
      'Metin alım belleğinde (64 bayt) bekler; program çalmayı bitirince okur ve sırayla çalar. delay() sırasında kaybolmaz.',
      'Bir önceki harfin sonunda zaten 3 birim beklenmiştir; 3 + 4 = 7 birim eder. 7 yazılsaydı toplam 10 birim olurdu.',
      'Ayırt edilemezdi: üç nokta birleşip üç birimlik tek işaret, yani çizgi olurdu. Boşluk da kodun bir parçasıdır.',
    ],
    extend: [
      'Rakamların kodlarını da ekle (1 = .---- , 0 = -----).',
      'Tersini yap: butona kısa ve uzun basışları okuyup harfe çeviren bir program yaz.',
      'Birim süreyi potansiyometreyle ayarlanır yap.',
    ],
  },
};

const theremin = (lux) => 200 + Math.trunc((adc10((5 * 10e3) / (10e3 + ldr(lux))) * 1800) / 1023);

const ARDUINO_2 = {
  'Otopark bariyeri (HC-SR04 + servo)': {
    aim: 'Ultrasonik sensörle yaklaşan aracı algılayıp servo bariyeri açmak, araç gidince gecikmeyle kapatmak ve geçen araçları saymak.',
    theory: [
      'HC-SR04 kısa bir ses darbesi gönderir ve yankının dönüş süresini ECHO pininde verir. Ses 1 cm’yi gidip gelmek için yaklaşık 58 µs harcar: mesafe = süre / 58.',
      '14 cm’deki araç için ECHO yaklaşık 812 µs yüksek kalır; program bunu pulseIn() ile ölçer.',
      'Bariyerin iki durumu vardır: kapalı ve açık (acik değişkeni). Araç sayacı yalnız kapalıdan açığa geçişte bir artar; araç sensörün önünde dursa bile bir kez sayılır.',
      'Kapanma koşulu “son görülmeden beri 2 saniye geçti”dir. Böylece araç uzaklaşırken ya da sensör bir ölçümü kaçırınca bariyer aracın üstüne inmez.',
      'pulseIn’in 30000 µs’lik sınırı yankı gelmezse programın takılmasını önler; bu durumda 0 döner ve “araç yok” sayılır.',
    ],
    design: [
      TASARIM,
      ['Algılama mesafesi', '15 cm', 'Model araba için; gerçek otoparkta 1–2 m seçilir'],
      ['Kapanma gecikmesi', '2 s', 'Aracın tamamen geçmesi için pay'],
      ['Ölçüm aralığı', '100 ms', 'Önceki yankının sönmesini bekler; saniyede 10 ölçüm yeterlidir'],
    ],
    procedure: [
      'Simüle Et’e geç: bariyer 0°, kırmızı LED yanıyor olmalı. Seri monitörü aç.',
      'US1’in mesafesini 60 cm’den 20 cm’ye indir: hiçbir şey olmamalı.',
      'Birer santimetre yaklaştır; bariyerin kalktığı ilk mesafeyi yaz.',
      'Aracı önde 10 saniye beklet. Sayaç artıyor mu?',
      'Mesafeyi yeniden 60 cm yap ve “Bariyer kapandi” yazısına kadar geçen süreyi ölç.',
      'Arka arkaya üç araç geçir; bir seferinde ikinci aracı 1 saniye sonra gönder. Sayaç kaç gösteriyor, neden?',
      'Yanan LED’leri seçip akımlarını oku.',
    ],
    expected: [
      OLCUM,
      ['Bariyerin açıldığı ilk mesafe', '14 cm', '14 cm'],
      ['Bariyerin açık açısı', '90°', '90°'],
      ['Araç gidince kapanma süresi', '2,00 s', '1,98 s'],
      ['Yeşil LED akımı', mA(ledI(5, 220, 'yesil')), '11,5 mA'],
      ['Kırmızı LED akımı', mA(ledI(5, 220, 'kirmizi')), '12,7 mA'],
    ],
    errors: [
      'TRIG ile ECHO yer değiştirdi → mesafe hep 0 okunur, bariyer hiç açılmaz → TRIG 7. pine, ECHO 6. pine.',
      'cm > 0 koşulu silindi → yankı gelmeyince 0 okunur ve “araç var” sanılır, bariyer boşken açılır → sıfırı geçersiz ölçüm say.',
      'sonGorulme int yapıldı → kart 33 saniye çalıştıktan sonra bariyer hemen kapanır ya da hiç kapanmaz → unsigned long kullan.',
      'Servo zorlanıyor, kart yeniden başlıyor → servo USB’den 5 V alıyor → ayrı 5 V kaynak kullan ve GND’leri birleştir.',
    ],
    questions: [
      'ECHO 1160 µs yüksek kaldıysa araç kaç cm uzaktadır?',
      'İki araç 1 saniye arayla geçerse neden tek araç sayılır?',
      'Koşul “< 15” iken bariyer neden 15 cm’de açılmadı?',
      'Bariyer inerken önüne yeni araç gelirse bu program ne yapar?',
      'Sıcak bir günde ses daha hızlı yayılır. Ölçülen mesafe gerçekten büyük mü, küçük mü çıkar?',
    ],
    answers: [
      '1160/58 = 20 cm. Sesin toplam yolu 40 cm’dir; 58 sayısı gidiş-dönüşü hesaba katar.',
      'Bariyer 2 saniye açık kalır; ikinci araç geldiğinde acik hâlâ true olduğu için yeni bir açılma, dolayısıyla yeni bir sayım olmaz.',
      '15 sayısı 15’ten küçük değildir. Program santimetreyi tam sayı tuttuğu için ilk uygun değer 14’tür.',
      'Bir sonraki ölçümde (en çok 0,1 s sonra) araç görülür ve bariyer yeniden 90°’ye kalkar. Servo emri anında değiştirilebilir.',
      'Yankı daha erken döner, süre kısalır; program sabit 58 kullandığı için mesafeyi gerçekten biraz küçük bulur (her 10 °C artış için yaklaşık %2).',
    ],
    extend: [
      'Park yeri sayısını 5 ile sınırla; dolunca bariyer açılmasın ve LCD’de “DOLU” yazsın.',
      'Çıkış için ikinci bir sensör ekleyip içerideki araç sayısını azalt.',
      'Bariyer hareket ederken sarı LED’i yakıp söndür.',
    ],
  },

  'Sayı tahmin oyunu (seri port)': {
    aim: 'Bilgisayardan Arduino’ya yazı göndermeyi ve yanıt almayı öğrenmek; aralığı her seferinde ikiye bölerek 1–100 arasındaki sayıyı en çok 7 denemede bulmak.',
    theory: [
      'Seri port, kart ile bilgisayarın harf harf konuştuğu hattır. Program Serial.available() ile “yeni bir şey geldi mi?” diye bakar.',
      'Gelen yazı metindir; “42” iki harftir. toInt() bu metni sayıya çevirir.',
      'Kart her tahmine “daha BUYUK” ya da “daha KUCUK” der. Ortadaki sayıyı söylersen her yanıt seçeneklerin yarısını eler. Buna ikili arama denir.',
      '100 seçenek: 50 → 25 → 12 → 6 → 3 → 1. En çok 7 soruda biter, çünkü 7 soru 127 seçeneği ayırt etmeye yeter (2⁷ − 1).',
    ],
    procedure: [
      'Simüle Et’e geç ve seri monitörü aç: “Tahmin et!” yazısını gör.',
      'Aklına gelen sayıları rastgele yaz ve kaç denemede bulduğunu not et.',
      'İkinci oyunda hep ortadaki sayıyı söyle: önce 50, yanıta göre 25 ya da 75…',
      'Aynı yöntemle 5 oyun daha oyna; deneme sayılarını tabloya yaz ve ortalamasını hesapla.',
      'Sayı yerine “merhaba” yaz: kart ne yapıyor? toInt() bu metni hangi sayıya çeviriyor?',
      'Kodda 101 sayısını 1001 yap (1–1000 arası). En çok kaç deneme gerekir? Önce tahmin et, sonra dene.',
    ],
    expected: [
      OLCUM,
      ['En çok deneme (ikili arama)', `${Math.ceil(Math.log2(101))} deneme`, '7 deneme'],
      ['Ortalama deneme (40 oyun)', '5,80 deneme', '5,75 deneme'],
      ['Tutulan sayı 1 iken deneme', '6 deneme', '6 deneme'],
    ],
    errors: [
      'Seri monitör hızı 9600 değil → ekranda anlamsız işaretler görünür → hızı 9600 seç.',
      'trim() satırı silindi → bazen yazının sonundaki görünmez karakter yüzünden boş tahmin sayılır → gelen metni önce trim() ile temizle.',
      '“==” yerine “=” yazıldı → her tahmin doğru sayılır → karşılaştırma için iki eşittir kullan.',
      'deneme sayacı yeni oyunda sıfırlanmadı → deneme sayısı oyundan oyuna büyür → yeniOyun() içinde deneme = 0 yaz.',
    ],
    questions: [
      '1–1000 arasındaki bir sayı ikili aramayla en çok kaç denemede bulunur?',
      'Tahmin 50, yanıt “daha BUYUK”. Sıradaki en iyi tahmin nedir?',
      'randomSeed satırı silinirse kart her sıfırlandığında tutulan ilk sayı aynı olur. Neden? A0’a bir sensör bağlıysa tohum nereden alınabilir?',
      'Telefon rehberinde ya da sözlükte bir kelime ararken aynı yöntemi nasıl kullanırsın?',
    ],
    answers: [
      '10 deneme: 2¹⁰ − 1 = 1023 ≥ 1000. Aralık on kat büyüdü ama yalnız 3 soru daha gerekti.',
      '75. 51–100 arasının ortasıdır; yanıt ne olursa olsun kalan seçenekler yarıya iner.',
      'random() sabit bir sayı listesi kullanır; tohum verilmezse liste hep aynı yerden başlar. Boş analog pin yoksa ilk tahminin yazıldığı andaki micros() değeri randomSeed’e verilir.',
      'Ortadan açar, aradığın harf önde mi arkada mı diye bakar, yarısını elersin. Sıralı her listede bu yöntem tek tek bakmaktan çok daha hızlıdır.',
    ],
    extend: [
      'Oyunu ters çevir: sen sayı tut, Arduino ikili aramayla bulsun.',
      'En az denemeyle bulunan oyunu “rekor” olarak sakla ve yazdır.',
      'Doğru bilince buzzer’dan kısa bir melodi çal.',
    ],
  },

  'İki oyunculu refleks yarışı': {
    aim: 'İki butonu aynı döngüde izleyip ilk basanı bulan, erken basana faul veren yarış oyununu kurmak; beklerken de giriş okumanın (bloklamayan bekleme) nasıl yapıldığını görmek.',
    theory: [
      'Başlama LED’i 1,5–4 saniye arasında rastgele bir sürede yanar. Bekleme delay() ile değil, “millis() < bekle” döngüsüyle yapılır; bu döngüde butonlar sürekli okunur, faul yakalanır.',
      'LED yandıktan sonra program iki pini sırayla okur. Hangisi önce LOW ise o kazanır.',
      'İki okuma arasında yalnız birkaç mikrosaniye vardır; insan için eşzamanlıdır. Yine de tam aynı anda basılırsa kodda önce sorulan oyuncu 1 kazanır.',
      'kazandi(o) fonksiyonu skoru artırır, kazananın LED’ini 1,5 saniye yakar ve sonucu yazar. Aynı işi iki oyuncu için tek fonksiyon görür.',
    ],
    design: [
      TASARIM,
      ['R₁', '220 Ω', `Beyaz LED: (5 − 3,05)/245 ≈ ${mA(ledI(5, 220, 'beyaz'))}`],
      ['Bekleme aralığı', '1,5 – 4 s', 'Ritmi ezberlemeyi önler'],
      ['Butonlar', 'INPUT_PULLUP', 'Dış direnç gerekmez; basılınca LOW'],
    ],
    procedure: [
      'Simüle Et’e geç, seri monitörü aç. “BAS!” yazısını ve beyaz LED’i bekle.',
      'BTN1’e bas: kırmızı LED yanmalı, skor 1 – 0 olmalı. LED’in kaç saniye yandığını ölç.',
      'Sıradaki turda beyaz LED yanmadan BTN2’ye bas: faul kime puan kazandırıyor?',
      'BTN1’i çift tıklayarak basılı kilitle ve birkaç tur bekle. Program ne yapıyor?',
      'Kodda kazandi(2) ile kazandi(1) kontrollerinin sırasını değiştir; iki buton birlikte basılıyken kim kazanıyor?',
      'Bir arkadaşınla 10 tur oyna; skoru ve faul sayılarını tabloya yaz.',
    ],
    expected: [
      OLCUM,
      ['Beyaz LED akımı', mA(ledI(5, 220, 'beyaz'), 2), '7,96 mA'],
      ['Kazananın LED akımı (oyuncu 1, kırmızı)', mA(ledI(5, 220, 'kirmizi')), '12,7 mA'],
      ['Kazanan LED’in yanma süresi', '1,50 s', '1,50 s'],
      ['Erken basan oyuncu 2 olunca', 'oyuncu 1 kazanır', '“Oyuncu 2 faul!” yazar, puan 1’e gider'],
    ],
    errors: [
      'Bekleme delay(random(…)) ile yapıldı → erken basış görülmez, faul çalışmaz → millis() ile bekleyip butonları döngüde oku.',
      'İki buton aynı pine takıldı → hep oyuncu 1 kazanır → BTN1 2. pine, BTN2 3. pine.',
      'Bir oyuncunun LED’i ters takıldı → kazandığı halde ışık yanmaz, skor artar → anot direnç tarafında olmalı.',
      'Buton basılı kalırsa her tur faul yazılır → tur başında iki butonun da bırakılmasını bekleyen bir while ekle.',
    ],
    questions: [
      'İki oyuncu tam aynı anda basarsa kim kazanır? Bunu adil yapmanın bir yolunu öner.',
      'Beklemede delay(2000) kullanılsaydı erken basan oyuncu nasıl davranırdı?',
      'skor1 ve skor2 neden fonksiyonların dışında (küresel) tanımlanmıştır?',
      'Aynı işi kesmelerle (attachInterrupt) yapmak ne kazandırırdı?',
      'Beyaz LED’in akımı neden kırmızıdan azdır?',
    ],
    answers: [
      'Oyuncu 1, çünkü pin 2 önce okunur. İki pini tek seferde okuyup ikisi de LOW ise beraberlik ilan etmek ya da tur başına okuma sırasını değiştirmek adil olur.',
      'Bekleme sırasında butona bakılmazdı. Oyuncu butonu basılı tutup LED yanar yanmaz kazanırdı.',
      'Değerleri turlar arasında korunmalıdır. loop() ya da kazandi() içinde tanımlansalar her çağrıda sıfırdan başlarlardı.',
      'Basış anı donanımda yakalanır; program başka iş yaparken bile kaçmaz. Uno’da bunun için tam olarak 2. ve 3. pinler uygundur.',
      'Beyaz LED yaklaşık 3,05 V, kırmızı 1,9 V düşürür. Aynı dirençte beyaza kalan gerilim daha azdır.',
    ],
    extend: [
      'Kazananın tepki süresini de milisaniye olarak yazdır.',
      '5 puana ulaşınca oyunu bitirip kazananın LED’ini hızlı hızlı yak söndür.',
      'Üçüncü oyuncu ekle; kodu dizilerle yazarak tekrarları azalt.',
    ],
  },

  'Işıklı theremin (LDR + buzzer)': {
    aim: 'Elini ışık sensörüne yaklaştırıp uzaklaştırarak ses perdesini değiştirmek; sensör değerinin map() ile frekansa nasıl çevrildiğini hesaplamak.',
    theory: [
      'Theremin, dokunmadan çalınan bir müzik aletidir. Burada elinin gölgesi LDR’ye düşen ışığı azaltır, ses kalınlaşır.',
      'LDR ile 10 kΩ direnç A0’a bir gerilim verir. Işık çoksa gerilim 5 V’a yaklaşır, karanlıkta 0 V’a iner.',
      'map(isik, 0, 1023, 200, 2000) okunan sayıyı 200–2000 Hz arasına yayar. Örnek: 511 → yaklaşık 1100 Hz.',
      'tone(8, frekans) o frekansta kare dalga üretir. Frekans saniyedeki titreşim sayısıdır: büyüdükçe ses incelir.',
      'Sayı 50’nin altındaysa (tam karanlık) noTone() ile ses kesilir.',
    ],
    procedure: [
      'Simüle Et’e geç, seri monitörü aç. Ortam ışığı 300 lx iken frekansı yaz.',
      'LDR1’in ışığını 1000, 100, 50, 20 ve 10 lx yap; her birinde Isik ve Frekans değerlerini tabloya yaz.',
      'Işığı 0 lx yap: ses kesiliyor mu?',
      'Seri portun Grafik sekmesini aç; ışığı değiştirirken eğriyi izle.',
      'Tablondaki her Isik değeri için frekansı elinle hesapla: 200 + Isik × 1800 / 1023.',
      'Koddaki 200 ve 2000’i 262 ve 523 yap: şimdi yalnız bir oktav içinde çalıyorsun.',
    ],
    expected: [
      OLCUM,
      ['A0 gerilimi (300 lx)', V((5 * 10e3) / (10e3 + ldr(300))), '4,69 V'],
      ['Frekans (300 lx)', Hz(theremin(300), 0), '1889 Hz'],
      ['Frekans (50 lx)', Hz(theremin(50), 0), '1611 Hz'],
      ['Frekans (10 lx)', Hz(theremin(10), 0), '1099 Hz'],
      ['Tam karanlıkta (0 lx)', 'ses yok', 'susar'],
    ],
    errors: [
      'Aktif buzzer kullanıldı → frekans değişse de hep aynı ses çıkar → tone() için pasif buzzer gerekir.',
      'LDR ile direnç yer değiştirdi → el yaklaşınca ses kalınlaşmak yerine incelir → LDR 5 V tarafında olmalı.',
      'A0 yerine A1’e takıldı → sayı gelişigüzel oynar, ses titrer → kabloyu A0’a al.',
      'Aydınlık odada ses hep ince ve değişmiyor → LDR’nin direnci çok küçülmüş → 10 kΩ yerine 1 kΩ dene.',
    ],
    questions: [
      '20 lx’te Isik 650 ise frekans kaç Hz olur?',
      'Işık 300’den 1000 lx’e çıkınca frekans neden az değişiyor?',
      'Bir üst oktavdaki nota, frekansın kaç katıdır?',
      'delay(50) silinirse ne değişir?',
    ],
    answers: [
      '200 + 650 × 1800 / 1023 ≈ 1343 Hz.',
      'LDR’nin direnci 660 Ω’dan 250 Ω’a düşer ama ikisi de 10 kΩ’un yanında küçüktür; gerilim zaten 5 V’a yakındır. Duyarlılık loş ışıkta yüksektir.',
      'İki katı. 440 Hz la notasıdır, 880 Hz bir üst oktavın la’sıdır.',
      'Ses değişime daha çabuk tepki verir; ama seri monitöre saniyede yüzlerce satır yazılır ve port yavaşladığı için program yine beklemek zorunda kalır.',
    ],
    extend: [
      'İkinci bir LDR ekleyip onunla sesin uzunluğunu (kesik ya da sürekli) ayarla.',
      'Frekansı en yakın notaya yuvarlayan bir dizi ekle; artık yanlış nota çalamazsın.',
      'LDR yerine HC-SR04 kullan: elinin uzaklığı frekansı belirlesin.',
    ],
  },

  'Akıllı sera (DHT11 + LDR + röle)': {
    aim: 'Sıcaklığa göre fanı, ışığa göre büyütme LED’ini yöneten iki bağımsız denetimi tek programda birleştirmek; açma ve kapama noktalarını ölçerek histerezisi doğrulamak.',
    theory: [
      'Fan denetimi histerezislidir: sıcaklık 28 °C’yi geçince açılır, 26 °C’nin altına inince kapanır. 26–28 °C arasında son durum korunur.',
      'Işık denetimi tek eşiklidir: A0 okuması 400’ün altına inince LED yanar. 400 sayısı 1,96 V’a karşılık gelir.',
      'LDR üstte olduğundan bu gerilim R_LDR = 10 kΩ·(5/1,96 − 1) ≈ 15,6 kΩ demektir; LDR eğrisinde yaklaşık 5,7 lx’tir, yani hava neredeyse kararmıştır.',
      'Röle modülü LOW ile çeker ve 12 V’luk fanı anahtarlar. Kart yalnız modülün küçük giriş akımını verir.',
      'DHT11 saniyede bir ölçüm yapabilir; döngünün 1 saniye beklemesi bu yüzden uygundur.',
    ],
    design: [
      TASARIM,
      ['Fan açma / kapama', '28 / 26 °C', '2 °C’lik ara fanın dakikada birkaç kez açılıp kapanmasını önler'],
      ['Işık eşiği', '400', 'Alacakaranlık sonu, ≈ 6 lx; büyütülürse LED daha erken yanar'],
      ['R₁', '10 kΩ', 'LDR’nin loş ışıktaki direncine yakın'],
    ],
    procedure: [
      'Simüle Et’e geç: 30 °C’de fan dönmeli, LED sönük olmalı. FAN1 akımını oku.',
      'DHT1 sıcaklığını birer derece düşür (her adımda 2 saniye bekle); fanın durduğu dereceyi yaz.',
      'Şimdi birer derece artır; fanın yeniden çalıştığı dereceyi yaz.',
      'Tabloda 26, 27 ve 28 °C satırlarına hem inişte hem çıkışta fanın durumunu yaz; farkı açıkla.',
      'LDR1’i 10 lx, sonra 0 lx yap: LED hangisinde yanıyor? Isik sayısını not et.',
      'Koddaki 400’ü 600 yapıp LED’in artık hangi ışıkta yandığını bul.',
    ],
    expected: [
      OLCUM,
      ['Fanın açıldığı sıcaklık', '29 °C', '29 °C'],
      ['Fanın kapandığı sıcaklık', '25 °C', '25 °C'],
      ['Fan akımı', mA((12 - 3.5 + 0.24) / 80, 0), '109 mA'],
      ['LED’in yandığı ışık', `${num(ldrLux(10e3 * (1023 / 400 - 1)))} lx`, '5,7 lx'],
    ],
    errors: [
      'DHT11’in veri ucuna yukarı çekme direnci konmadı (çıplak sensör) → okuma “nan” gelir, fan hiç çalışmaz → modül kullan ya da 10 kΩ ekle.',
      'nan denetimi yapılmadı → sensör koparsa bütün karşılaştırmalar yanlış çıkar, fan son durumunda kalır → isnan(t) ise fanı güvenli duruma (açık) al.',
      'Fan rölenin NC ucuna bağlandı → sıcakta durur, serinde çalışır → NO ucunu kullan.',
      'Büyütme LED’inin ışığı LDR’ye düşüyor → LED saniyede bir yanıp söner → LDR’yi LED’i görmeyecek yere koy.',
    ],
    questions: [
      'Fan 28 °C’de neden henüz çalışmadı?',
      'Işık denetiminde histerezis yok. Akşam üstü ne olur, kodu nasıl düzeltirsin?',
      'Elektrik kesilip geldiğinde sıcaklık 27 °C ise fan çalışır mı?',
      'LED’i pin 6’ya bağlamak ileride hangi iyileştirmeyi kolaylaştırır?',
      'Fan günde 6 saat çalışırsa kaç watt-saat harcar?',
    ],
    answers: [
      'Koşul “28’den büyük”tür ve DHT11 tam derece verir; ilk uygun değer 29 °C’dir.',
      'Işık eşiğin çevresinde oynadıkça LED saniyede bir yanıp sönebilir. Örneğin 380’in altında yak, 450’nin üstünde söndür diyerek iki eşik kullanılır.',
      'Hayır. fan değişkeni false başlar, 27 °C ölü bandın içindedir; sıcaklık 29 °C olana kadar fan durur.',
      'Pin 6 PWM verir; LED karanlıkta birden değil, ışık azaldıkça yavaş yavaş parlatılabilir.',
      '12 V × 0,109 A = 1,31 W; 6 saatte yaklaşık 7,9 Wh.',
    ],
    extend: [
      'Nem %80’i geçince de fanı çalıştıran bir koşul ekle.',
      'Toprak nemi sensörü ve pompa ekleyip sulamayı da aynı programa kat.',
      'OLED ekranda sıcaklık, nem ve ışığı üç satırda göster.',
    ],
  },

  'Histerezisli akvaryum ısıtıcısı (LM35 + röle)': {
    aim: 'Su sıcaklığını 24–26 °C arasında tutan termostatı kurmak; ölü bandın içinde sistemin son durumu koruduğunu, dışında karar verdiğini ölçerek göstermek.',
    theory: [
      'Termostat iki eşik kullanır: ALT = 24 °C’nin altında ısıtıcı açılır, UST = 26 °C’nin üstünde kapanır.',
      'Programda iki koşul da sağlanmazsa isitici değişkenine dokunulmaz. Ölü bandı oluşturan şey budur; ayrı bir “bekle” komutu yoktur.',
      'LM35 her derece için 10 mV verir. Arduino bir basamakta 0,49 °C okur; bu yüzden 26 °C’lik su 25,9 olarak görünür ve ısıtıcı ancak 27 °C’lik ayarda kapanır.',
      'Isıtıcı 28,8 Ω’dur: 12 V’ta I = 0,417 A, P = V²/R = 5 W.',
      'Su ağır ısınır: kapatma anından sonra ısıtıcı gövdesindeki ısı suya geçmeye devam eder, sıcaklık eşiği biraz aşar. Gerçek sistemlerde bu aşım da hesaba katılır.',
    ],
    design: [
      TASARIM,
      ['Eşikler', '24 / 26 °C', 'Tropikal balıkların çoğu için uygun aralık'],
      ['Isıtıcı', '28,8 Ω, 6 W', `P = 12²/28,8 = ${num(144 / 28.8)} W; anma gücünün altında`],
      ['Röle modülü', 'LOW ile çeker', 'Kart kapalıyken ya da açılırken röle bırakıktır: güvenli taraf'],
    ],
    procedure: [
      'Simüle Et’e geç: 22 °C’de röle çekili, ısıtıcı yanıyor olmalı. Seri monitörü aç.',
      'Isıtıcıyı seçip akımını ve gücünü oku; V²/R ile karşılaştır.',
      'U1’in sıcaklığını 22’den 28 °C’ye birer derece artır, her adımda durumu yaz.',
      'Şimdi 28’den 22 °C’ye birer derece azalt ve durumları yanına yaz.',
      'İki sütunun farklı olduğu dereceleri işaretle: bunlar ölü banttır.',
      'Kodda UST’yi 24,5 yap ve sıcaklığı 24 ile 25 arasında gezdir: röle ne sıklıkla tıklıyor?',
    ],
    expected: [
      OLCUM,
      ['Isıtıcı akımı', A(12 / 28.8), '0,416 A'],
      ['Isıtıcı gücü', `${num(144 / 28.8, 2)} W`, '4,98 W'],
      ['Isıtıcının kapandığı sıcaklık', '26 °C', '27 °C'],
      ['Isıtıcının yeniden açıldığı sıcaklık', '24 °C', '24 °C'],
      ['25 °C’de (soğurken / ısınırken)', 'son durum korunur', 'kapalı / açık'],
    ],
    errors: [
      'Isıtıcı NC ucuna bağlandı → su sıcakken ısıtır, soğukken durur → NO ucunu kullan.',
      'Tek eşik yazıldı (24’te aç, 24’te kapat) → röle sürekli tıklar → iki eşik arasında en az 1–2 °C bırak.',
      'LM35 suya çıplak daldırıldı → okuma birden sıçrar, sensör bozulur → su geçirmez kılıflı sensör (ör. DS18B20) kullan.',
      '500.0 yerine 500 yazıldı → sonuç tam sayıya yuvarlanır, eşikler bir derece kayar → ondalıklı hesapla.',
    ],
    questions: [
      '24 °C’lik su neden “24’ün altında” sayılıp ısıtıcıyı açtı?',
      '5 W’lık ısıtıcı 5 litre suyu 1 °C ısıtmak için en az ne kadar çalışmalı? (Suyun öz ısısı 4,18 J/g·°C)',
      'Sensör sudan çıkıp havada 20 °C ölçerse ne olur? Bu tehlikeyi nasıl azaltırsın?',
      'Rölenin mekanik ömrü 100.000 çekme ise günde 200 çekmeyle kaç yıl dayanır?',
      'Isıtıcı hep açık kalırsa suyun sıcaklığı sonsuza kadar artar mı?',
    ],
    answers: [
      'Arduino 0,24 V’u 49. basamak olarak okur; bu 23,95 °C’dir ve 24’ten küçüktür. Ölçüm basamağı kararı etkiler.',
      '5000 g × 4,18 × 1 = 20,9 kJ; 20900/5 = 4180 s ≈ 70 dakika. Kayıplarla daha uzun sürer.',
      'Program ısıtıcıyı sürekli açık tutar ve su aşırı ısınır. En uzun çalışma süresi sınırı ve bağımsız bir ısıl sigorta koymak gerekir.',
      '100000/200 = 500 gün, yaklaşık 1,4 yıl. Ölü bant genişletilirse çekme sayısı azalır, ömür uzar.',
      'Hayır. Su ısındıkça çevreye verdiği ısı da artar; kayıp 5 W’a eşitlenince sıcaklık dengede kalır.',
    ],
    extend: [
      'Sıcaklık 30 °C’yi geçerse buzzer çalan ve ısıtıcıyı kilitleyen bir güvenlik koşulu ekle.',
      'Isıtıcının açık kaldığı toplam süreyi millis() ile sayıp harcanan enerjiyi yazdır.',
      'LM35 yerine DS18B20 kullanıp basamağın 0,0625 °C’ye inmesinin kapanma noktasına etkisini gör.',
    ],
    safety: ['Uygulamadaki ısıtıcı 12 V’tur. Gerçek akvaryumda şebeke gerilimli ısıtıcıyı bu devreyle anahtarlama; suya giren her şey düşük gerilimli ve yalıtılmış olmalı, akvaryum hattında 30 mA kaçak akım rölesi bulunmalıdır.'],
  },
};

// ================================================================ ESP32 ve Pico

const espLed = (renk, R = 220) => ledI(3.3, R, renk, 40); // ESP32 pini: 3,3 V, ≈ 40 Ω
const picoSeviye = (p) => Math.floor((Math.round(p * 65535) * 9) / 65536);

const ESP_1 = {
  'ESP32 dokunmatik lamba': {
    aim: 'Dokunmatik sensöre her dokunuşta lambayı yakıp söndürmek; “basılı mı?” ile “yeni basıldı mı?” soruları arasındaki farkı görmek.',
    theory: [
      'TTP223 modülü parmağının yaklaştığını elektriksel olarak algılar; bastırmak gerekmez. Dokununca SIG ucu 3,3 V, bırakınca 0 V olur.',
      'Program lambanın durumunu lamba adlı değişkende saklar. “lamba = !lamba” satırı açıksa kapatır, kapalıysa açar.',
      'onceki değişkeni bir önceki turda dokunulup dokunulmadığını hatırlar. Yalnız “önce yoktu, şimdi var” anında lamba değişir; parmağın kalması onu tekrar değiştirmez.',
      'ESP32 5 V değil 3,3 V ile çalışır. Aynı 220 Ω dirençle LED Uno’dakinin yarısından az akım çeker ama yine rahatça görünür.',
    ],
    procedure: [
      'Simüle Et’e geç, seri monitörü aç: “Dokunmatik lamba hazir” yazısını gör.',
      'TCH1’e dokun (Dokun düğmesi) ve parmağını çek: lamba yanmalı. Bir daha dokun: sönmeli.',
      'Dokunup parmağını çekmeden 3 saniye bekle: lamba yanıp sönüyor mu?',
      'Dokunurken SIG ucunun gerilimini voltmetreyle ölç.',
      'LED1’i seçip yanarken akımını oku.',
      'Kodda “&& !onceki” kısmını sil ve parmağını basılı tut: ne oldu? Seri monitöre bak, sonra geri al.',
    ],
    expected: [
      OLCUM,
      ['SIG gerilimi (dokunurken)', V(3.3), '3,30 V'],
      ['LED akımı', mA(espLed('sari'), 2), '5,08 mA'],
      ['Tepki gecikmesi (en çok)', '20 ms', '20,5 ms'],
      ['İki kez dokununca', 'yanar, sonra söner', 'yanar, sonra söner'],
    ],
    errors: [
      'Sensör 5 V’tan beslendi → SIG ucu 5 V verir, ESP32’nin pini zarar görebilir → sensörü 3V3 ucundan besle.',
      'onceki = dokunma satırı unutuldu → lamba yalnız bir kez çalışır ya da titrer → her turun sonunda eski durumu güncelle.',
      'LED ters takıldı → seri monitörde “Lamba acik” yazar ama ışık yoktur → uzun bacak direnç tarafında olmalı.',
      'Sensör yatağın demirine değiyor → kendi kendine açılıp kapanır → modülü metalden uzak, plastik ya da tahta arkasına yerleştir.',
    ],
    questions: [
      '“lamba = !lamba” satırındaki ünlem işareti ne iş yapar?',
      'delay(20) yerine delay(1000) yazılırsa lamba nasıl davranır?',
      'Aynı LED Uno’da 12 mA, ESP32’de 5 mA akım çekiyor. Neden?',
      'Dokunmatik sensör ince bir tahtanın arkasından da çalışır. Normal buton neden çalışmaz?',
    ],
    answers: [
      '“Tersi” demektir: true ise false, false ise true yapar. Böylece tek satırla aç-kapa olur.',
      'Kısa dokunuşlar kaçar, çünkü program saniyede yalnız bir kez bakar. Lamba bazen hiç tepki vermez, bazen bir saniye geç yanar.',
      'Sarı LED yaklaşık 2 V tüketir. Uno’da dirence 3 V, ESP32’de 1,3 V kalır; daha az gerilim daha az akım demektir.',
      'Sensör parmağın elektriksel etkisini (sığasını) algılar ve bu etki yalıtkandan geçer. Buton ise metalin metale değmesini ister.',
    ],
    extend: [
      'Üç kademeli lamba yap: her dokunuşta kısık, orta, parlak, kapalı.',
      'Lamba açıldıktan 10 saniye sonra kendiliğinden sönsün.',
      'Karanlıkta otomatik yanması için LDR ekle.',
    ],
  },

  'ESP32 nefes alan LED': {
    aim: 'LED’i yavaşça parlatıp yavaşça söndürerek “nefes alan” ışık yapmak; for döngüsünün ve PWM’in birlikte nasıl çalıştığını görmek.',
    theory: [
      'PWM, LED’i saniyede yüzlerce kez açıp kapatmaktır. Açık kalan süre arttıkça göz daha parlak görür.',
      'analogWrite(18, p) komutunda p 0 ile 255 arasındadır: 0 kapalı, 255 hep açık.',
      'İlk for döngüsü p’yi 0’dan 255’e beşer beşer artırır: 52 adım. İkinci döngü aynı yolu geri gelir.',
      'Her adımda 15 ms beklenir. Bir nefes = 2 × 52 × 15 ms = 1,56 saniye.',
    ],
    procedure: [
      'Simüle Et’e geç; LED’in parlayıp söndüğünü izle.',
      'Seri monitörde “nefes” yazılarını say: 30 saniyede kaç tane? 30’u bu sayıya böl.',
      'LED1’i seç ve Canlı Ölçümler’de en büyük akımı yaz.',
      'delay(15) değerini 30 yap: nefes süresi kaç saniye oldu? Önce hesapla.',
      'p += 5 yerine p += 1 yaz (iki döngüde de): ışık daha mı yumuşak, nefes daha mı uzun?',
      'Renk seçimini değiştirip mavi LED dene: parlaklık neden azaldı?',
    ],
    expected: [
      OLCUM,
      ['Bir nefesin süresi', sn(2 * 52 * 0.015), '1,56 s'],
      ['En büyük LED akımı', mA(espLed('kirmizi', 100), 2), '10,2 mA'],
      ['Ortalama LED akımı', mA(espLed('kirmizi', 100) / 2, 2), '5,13 mA'],
    ],
    errors: [
      'İkinci döngüde p-- yerine p++ yazıldı → program ikinci döngüde takılır, LED parlak kalır → azalan döngüde p -= 5 ve p >= 0 kullan.',
      'delay satırı silindi → LED hep yarı parlak görünür → her adımda birkaç milisaniye bekle.',
      'Direnç unutuldu → LED ve pin fazla akım çeker → 100–220 Ω koy.',
      'LED yanlış pine takıldı → seri monitörde “nefes” yazar ama LED yanmaz → kablonun GPIO 18’de olduğunu denetle.',
    ],
    questions: [
      '0’dan 255’e beşer artan döngü neden 51 değil 52 adımdır?',
      'Nefes süresini 4 saniye yapmak için delay kaç ms olmalı?',
      'Ortalama akım neden en büyük akımın yarısıdır?',
      'Işığın kısık bölümde daha hızlı değişiyormuş gibi görünmesinin nedeni ne olabilir?',
    ],
    answers: [
      'Baştaki 0 da bir adımdır: 0, 5, 10, …, 255 dizisinde 255/5 + 1 = 52 sayı vardır.',
      `4 s / 104 adım ≈ ${num(4000 / 104, 0)} ms.`,
      'Açık kalma oranı 0’dan 1’e, sonra yine 0’a düzgün değişir; ortalaması yarımdır.',
      'Göz az ışıktaki değişime daha duyarlıdır. 5’ten 10’a geçiş iki kat ışık demektir, 250’den 255’e geçiş ise fark edilmez.',
    ],
    extend: [
      'Farklı renkte üç LED’i farklı hızlarda nefes aldır.',
      'Parlaklığı p yerine p × p / 255 ile ver; gözün gördüğü geçiş daha düzgün mü?',
      'Butona basınca nefes hızını değiştiren bir kod yaz.',
    ],
  },

  'ESP32 RFID yoklama': {
    aim: 'RC522 ile kart kimliğini SPI üzerinden okuyup kayıtlı öğrenciyi tanıyan yoklama sistemi kurmak; kimlik karşılaştırma ve zaman damgası mantığını incelemek.',
    theory: [
      'RC522, 13,56 MHz’lik alan yayar. Kartın içindeki yonga bu alandan enerji alır, pil gerekmez; kimliğini (UID) geri gönderir. Okuma mesafesi birkaç santimetredir.',
      'Modül kartla SPI üzerinden konuşur: SCK saat, MOSI karttan modüle, MISO modülden karta veri, SDA (SS) seçme ucudur.',
      'UID 4 bayttır. Program her baytı iki haneli onaltılık metne çevirip birleştirir: DE AD BE EF → “DEADBEEF”. 0x10’dan küçük baytların önüne 0 eklenmezse kimlikler karışır.',
      'PICC_IsNewCardPresent() yeni kart yoksa false döner; loop() hemen biter ve yeniden dener. Kart okununca PICC_HaltA() aynı kartın art arda sayılmasını önler.',
      'UID gizli bilgi değildir ve kopyalanabilir. Yoklama için yeterlidir, kapı güvenliği için şifreli doğrulama gerekir.',
    ],
    design: [
      TASARIM,
      ['Besleme', '3,3 V', 'RC522 5 V’a dayanmaz'],
      ['SPI pinleri', '18, 19, 23', 'ESP32’nin varsayılan donanım SPI pinleri'],
      ['LED süresi', '800 ms', 'Öğrencinin okumayı görmesi için; toplam bekleme 1,3 s'],
      ['R₁', '220 Ω', `Yeşil LED akımı ${mA(espLed('yesil'))}`],
    ],
    procedure: [
      'Simüle Et’e geç, seri monitörde “karti okutun” yazısını gör.',
      'RFID1’i seçip DE AD BE EF kartını okut: ad ve süre yazılmalı, yeşil LED yanmalı.',
      'LED’in kaç saniye yandığını ve akımını ölç.',
      'Kartı okuyucuda tut: ikinci kez sayılıyor mu? Kartı çekip yeniden okut.',
      '11 22 33 44 kartını okut; kayıtsız kartta ne yazıyor, LED yanıyor mu?',
      'Kodda isim() fonksiyonuna bu kart için kendi adını ekle ve yeniden dene.',
      'Aynı kart ikinci kez okutulunca “Zaten geldi” yazan bir dizi ekle.',
    ],
    expected: [
      OLCUM,
      ['Yeşil LED’in yanma süresi', '0,80 s', '0,80 s'],
      ['Yeşil LED akımı', mA(espLed('yesil'), 2), '4,53 mA'],
      ['Kayıtlı kart (DE AD BE EF)', 'adı yazar', '“Burada: Ayse” yazar'],
      ['Kayıtsız kart (11 22 33 44)', 'LED yanmaz', '“Kayitsiz kart: 11223344” yazar'],
    ],
    errors: [
      'MISO ile MOSI yer değiştirdi → hiçbir kart okunmaz, hata da yazmaz → MISO 19’a, MOSI 23’e.',
      'Modül 5 V’a bağlandı → RC522 kalıcı bozulur → yalnız 3V3 ucunu kullan.',
      'toUpperCase() unutuldu → “deadbeef” ile “DEADBEEF” eşleşmez, bütün kartlar kayıtsız çıkar → iki tarafı da büyük harfe çevir.',
      'LED GPIO 2’de olduğu için gerçek kartta yükleme sırasında sorun çıkarabilir → yükleme başlamazsa LED’i geçici olarak sök ya da başka pin kullan.',
    ],
    questions: [
      '4 baytlık UID ile kaç farklı kimlik yazılabilir?',
      '0x0A baytının önüne 0 eklenmezse hangi iki kart karışabilir? Örnek ver.',
      'Yoklamada saat ve tarih gerekir. millis() neden yeterli değildir?',
      'Bu sistem dakikada en çok kaç kart okuyabilir? Programdaki beklemelerden hesapla.',
      'Kart UID’si kopyalanabildiğine göre kapı kilidinde hangi ek önlem alınır?',
    ],
    answers: [
      '2³² ≈ 4,3 milyar.',
      '0A 1B ile A1 0B: ikisi de “A1B” diye yazılır. İki hane kuralı her baytın yerini sabitler.',
      'millis() yalnız kartın açıldığı andan beri geçen süreyi bilir; elektrik kesilince sıfırlanır. NTP ile internetten ya da DS3231 gibi pilli saatten gerçek zaman alınır.',
      'Her okutma 0,8 + 0,5 = 1,3 s sürer; dakikada en çok yaklaşık 46 kart. Sınıfın 30 kişilik girişi için yeterlidir.',
      'MIFARE sektöründe şifreli anahtar doğrulaması ya da daha güvenli kartlar (ör. DESFire), ek olarak PIN girişi kullanılır.',
    ],
    extend: [
      'Kayıtları web sayfasında tablo olarak göster (ESP32 web sunucusu).',
      'Kapı kilidi için röle ya da servo ekle; yalnız kayıtlı kartta 3 saniye açılsın.',
      'Yoklamayı MQTT ile “okul/yoklama” konusuna yayınla.',
    ],
  },

  'ESP32 web sunucuyla LED': {
    aim: 'ESP32’yi Wi-Fi ağına bağlayıp üzerinde küçük bir web sunucusu çalıştırmak; tarayıcıdaki düğmelerle LED’i açıp kapatmak ve istek-yanıt akışını anlamak.',
    theory: [
      'WiFi.begin() bağlantıyı başlatır ama beklemez. while döngüsü durum WL_CONNECTED olana kadar bekler; simülasyonda bağlantı 1,2 s sürer.',
      'Bağlanınca yönlendirici karta bir IP adresi verir. Tarayıcıya bu adres yazılınca kart isteği alır.',
      'server.on(“/ac”, ac) satırı “/ac adresi istenirse ac() fonksiyonunu çalıştır” demektir. Düğmeler aslında birer bağlantıdır: tıklayınca tarayıcı /ac adresini ister.',
      'Sayfadaki %DURUM% yazısı gönderilmeden önce AÇIK ya da KAPALI ile değiştirilir; yanıtın 200 kodu “başarılı” demektir.',
      'loop() içindeki server.handleClient() sürekli çalışmalıdır. Uzun delay() konursa sayfa geç açılır.',
    ],
    design: [
      TASARIM,
      ['R₁', '220 Ω', `(3,3 − 2,1)/260 ≈ ${mA(espLed('yesil'))}; ESP32 pini için rahat`],
      ['Port', '80', 'Tarayıcının adres yazılınca kendiliğinden kullandığı HTTP portu'],
    ],
    procedure: [
      'Simüle Et’e geç; seri monitörde noktaları ve IP adresini gör. IP’yi yaz.',
      'ESP1’i seç, Wi-Fi panelinde Tarayıcı sekmesini aç: sayfa yüklenmeli.',
      'AÇ düğmesine bas: LED yanmalı, sayfada “AÇIK” yazmalı. Adres çubuğunda ne değişti?',
      'Adres çubuğuna elle /kapa yaz ve gönder. LED sönüyor mu?',
      'LED1’i seçip akımını oku.',
      'Kodda /degistir adresi ekle: her istekte LED’in durumunu tersine çevirsin.',
      'loop() içine delay(5000) koyup AÇ’a bas: tarayıcı neden hata veriyor? Sonra sil.',
    ],
    expected: [
      OLCUM,
      ['Bağlantı süresi', '1,20 s', '1,20 s'],
      ['HTTP yanıt kodu (/ac)', '200', '200'],
      ['LED akımı (/ac sonrası)', mA(espLed('yesil'), 2), '4,53 mA'],
      ['Kartın adresi', 'yönlendirici verir', '192.168.4.10 yazar'],
    ],
    errors: [
      'Ağ adı ya da şifre yanlış → seri monitörde noktalar sonsuza kadar sürer → büyük-küçük harfe dikkat ederek düzelt.',
      'Telefon başka ağda → sayfa açılmaz, “ulaşılamıyor” yazar → telefon ile kart aynı Wi-Fi’de olmalı.',
      'Ağ 5 GHz → ESP32 ağı hiç bulamaz → ESP32 yalnız 2,4 GHz ağlara bağlanır.',
      'loop() içine uzun delay kondu → düğme saniyeler sonra tepki verir → handleClient() sık çağrılmalı; bekleme için millis() kullan.',
    ],
    questions: [
      'Bu sayfaya aynı evdeki başka biri de girebilir. LED’i yalnız sen yönet diye ne eklersin?',
      'Tarayıcıda sayfayı yenileyince neden LED komutu yeniden gönderiliyor?',
      'IP adresi yarın değişebilir. Hep aynı adresle ulaşmanın iki yolu nedir?',
      'LED yerine 230 V lamba yönetilecekse devrede ne değişir?',
      'İki telefon aynı anda AÇ ve KAPA’ya basarsa ne olur?',
    ],
    answers: [
      'server.authenticate() ile kullanıcı adı ve şifre sormak ya da adrese gizli bir anahtar parametresi eklemek. Şifre düz metin gider; asıl koruma ağın kendisinde olmalıdır.',
      'Adres çubuğunda /ac kaldığı için yenileme aynı isteği tekrarlar. Komutları POST ile alıp ana sayfaya yönlendirmek bunu önler.',
      'Yönlendiricide karta sabit IP ayırmak ya da mDNS kullanıp kartı esp32.local adıyla açmak.',
      'Pin röle modülünü ya da SSR’yi sürer; şebeke tarafının kablolaması ve yalıtımı yetkili kişi tarafından yapılır.',
      'Kart istekleri sırayla işler; sonra gelen kazanır. İlk telefonun sayfası yenilenene kadar eski durumu gösterir.',
    ],
    extend: [
      'Sayfaya kaydırma çubuğu ekleyip LED parlaklığını PWM ile ayarla.',
      'İkinci LED ve buton ekle; elle değişen durum sayfada da görünsün.',
      'Ağ yoksa kartı kendi ağını kuran erişim noktası (softAP) kipine geçir.',
    ],
  },

  'ESP32 web termometre (DHT11)': {
    aim: 'Sensör ölçümünü JSON olarak sunan bir adres ve onu iki saniyede bir okuyan web sayfası yapmak; sayfa ile verinin ayrılmasının yararını görmek.',
    theory: [
      'Kart iki adres sunar: “/” sayfanın kendisini, “/veri” yalnız ölçümü verir. Ölçüm JSON biçimindedir: {"t":24.0,"h":45}.',
      'Sayfa bir kez yüklenir. İçindeki JavaScript, setInterval ile 2 saniyede bir fetch(‘/veri’) çağırır ve yalnız iki sayıyı değiştirir; sayfa titremez.',
      'Her istekte yaklaşık 20 karakterlik veri taşınır; bütün sayfayı yeniden göndermek bunun onlarca katı olurdu.',
      'DHT11 saniyede en çok bir ölçüm yapar. 2 saniyelik yenileme sensörün sınırına uygundur; daha sık istenirse eski değer döner.',
      'PROGMEM ve R"html(…)html" yazımı, sayfanın program belleğinde ve tırnak işaretleri bozulmadan durmasını sağlar.',
    ],
    design: [
      TASARIM,
      ['Yenileme aralığı', '2 s', 'DHT11 en çok 1 Hz; ağ yükü de düşük kalır'],
      ['Besleme', '3,3 V', 'DATA ucu ESP32’nin 3,3 V’luk pinine doğrudan bağlanabilir'],
      ['Veri biçimi', 'JSON', 'Tarayıcı, telefon uygulaması ya da Node-RED aynı adresi kullanabilir'],
    ],
    procedure: [
      'Simüle Et’e geç; seri monitörden sayfa adresini oku.',
      'Wi-Fi panelindeki Tarayıcı sekmesinde sayfayı aç; sıcaklık ve nemi gör.',
      'DHT1’i 31 °C ve %60 yap; sayfadaki değerlerin kaç saniye içinde değiştiğini gözle.',
      'Adres çubuğuna /veri yaz: tarayıcı çıplak JSON metnini gösterir. Metni deftere geçir.',
      'Kodda setInterval değerini 10000 yap ve 3. adımı tekrarla.',
      'veri() fonksiyonuna Fahrenheit değerini ("f": t * 1.8 + 32) ekleyip /veri çıktısını yeniden oku.',
    ],
    expected: [
      OLCUM,
      ['Sayfanın hazır olması', '1,25 s', '1,25 s'],
      ['/veri yanıtındaki sıcaklık', '24,0 °C', '24,0 °C'],
      ['/veri yanıtındaki nem', '%45', '%45'],
      ['Sıcaklık 31 °C yapılınca /veri', '31,0 °C', '31,0 °C'],
    ],
    errors: [
      'JSON’da tırnaklar kaçırılmadı → derleme hatası çıkar ya da sayfada “--” kalır → C++ metninde \\" yaz.',
      'DHT okuması nan döndü → JSON bozulur, sayfa güncellenmez → isnan() denetle, hata varsa son geçerli değeri gönder.',
      'setInterval(oku(), 2000) yazıldı → veri yalnız bir kez okunur → fonksiyonun adı parantezsiz verilmeli: setInterval(oku, 2000).',
      'Türkçe karakterler bozuk görünüyor → sayfada karakter kümesi yok → head içine meta charset="utf-8" ekle.',
    ],
    questions: [
      'Bağlantı 1,2 s sürdüğü halde sayfa neden 1,25 s’de hazır oluyor?',
      'Sayfayı 5 kişi açarsa kart saniyede kaç /veri isteği alır?',
      'Ölçümü her istekte değil de loop() içinde 2 saniyede bir yapıp saklamak neden daha iyi olur?',
      'Son 24 saatin grafiğini çizmek için verileri nerede saklarsın?',
      'JSON yerine “24.0;45” metni gönderilseydi ne kaybedilirdi?',
    ],
    answers: [
      'Bekleme döngüsü durumu 250 ms’de bir denetler: 1,2 s’den sonraki ilk denetim 1,25 s’dedir.',
      '5 kişi / 2 s = 2,5 istek. ESP32 bunu rahatça karşılar, ama her istek sensörü yeniden okutmamalıdır.',
      'Sensör okuması istek sayısından bağımsız olur, yanıt anında döner ve DHT11’in saniyede bir ölçüm sınırı aşılmaz.',
      'Kısa süre için RAM’de dizi (ör. 5 dakikada bir, 288 nokta); kalıcı olsun istenirse SD kart, LittleFS ya da uzak sunucu.',
      'Alanların adı olmazdı; sıra değişince ya da yeni ölçüm eklenince okuyan her program bozulurdu.',
    ],
    extend: [
      'Sayfada son 50 ölçümü çizen küçük bir grafik (canvas) ekle.',
      'Sıcaklık 30 °C’yi geçince sayfanın arka planı kırmızı olsun.',
      'Basınç için BME280 ekleyip JSON’a üçüncü alan koy.',
    ],
  },

  'ESP32 MQTT ile uzaktan kontrol': {
    aim: 'MQTT’nin yayınla/abone ol düzenini uygulamak: buton durumunu bir konuya yayınlamak, başka bir konudan gelen mesajla LED’i sürmek ve mesaj sayılarını doğrulamak.',
    theory: [
      'MQTT’de cihazlar birbirini tanımaz; hepsi ortadaki aracıya (broker) bağlanır. Yayıncı bir konuya (topic) mesaj yazar, o konuya abone olan herkes alır.',
      'Bu kart ev/buton konusuna yayın yapar, ev/led konusuna abonedir. LED’i telefon, başka bir ESP32 ya da bir otomasyon programı aynı biçimde yönetebilir.',
      'mqtt.loop() gelen mesajları işler ve bağlantıyı canlı tutar. Mesaj gelince mesajGeldi() fonksiyonu kendiliğinden çağrılır (callback).',
      'Program yalnız durum değişince yayın yapar (b != sonButon). Bir basış iki mesajdır: “basildi” ve “birakildi”.',
      'Mavi LED yaklaşık 2,9 V ister; 3,3 V’tan dirence yalnız 0,4 V kalır ve akım 1,6 mA olur. Kırmızı LED aynı dirençle üç kattan fazla akım çeker.',
    ],
    design: [
      TASARIM,
      ['Konu adları', 'ev/buton, ev/led', 'Eğik çizgiyle ağaç yapısı: “ev/#” yazınca hepsine abone olunur'],
      ['Döngü beklemesi', '20 ms', 'Buton sekmesini süzer, LED gecikmesi fark edilmez'],
      ['LED', 'mavi, 220 Ω', `${mA(espLed('mavi'))}: sönük; parlak isteniyorsa kırmızı seç ya da R₁’i küçült`],
    ],
    procedure: [
      'Simüle Et’e geç; seri monitörde IP adresi ve “MQTT baglaniyor... tamam” yazısını gör.',
      'Wi-Fi panelinde MQTT sekmesini aç. Konu: ev/led, mesaj: ac yazıp Yayınla’ya bas. LED yanmalı.',
      'LED1’in akımını oku; sonra rengini kırmızı yapıp yeniden oku.',
      'kapa mesajını gönder. Ardından “AC” yaz (büyük harf): neden tepki yok?',
      'BTN1’e üç kez bas; MQTT sekmesindeki listede ev/buton mesajlarını say.',
      'BTN1’i 3 saniye basılı tut: kaç mesaj çıkıyor?',
      'Kodda LED durumunu ev/led/durum konusuna geri yayınlayan satırı ekle (geri bildirim).',
    ],
    expected: [
      OLCUM,
      ['Mavi LED akımı', mA(espLed('mavi'), 2), '1,65 mA'],
      ['Kırmızı LED akımı (renk değişince)', mA(espLed('kirmizi'), 2), '5,64 mA'],
      ['Üç basışta ev/buton mesajı', `${3 * 2} mesaj`, '6 mesaj'],
      ['Aracıya bağlanma anı', '1,25 s', '1,30 s'],
    ],
    errors: [
      'loop() içinde mqtt.loop() yok → yayın gider ama gelen mesajlar hiç işlenmez, bir süre sonra bağlantı kopar → her turda çağır.',
      'İki kart aynı istemci adıyla (esp32-salon) bağlandı → ikisi sırayla birbirini düşürür → her karta ayrı ad ver.',
      'Yayın her turda yapıldı (değişim denetimi yok) → aracı saniyede 50 mesajla dolar → yalnız değişince yayınla.',
      'Konu adında büyük-küçük harf farkı var (Ev/Led) → mesaj görünür ama LED tepki vermez → konu adları birebir aynı olmalı.',
    ],
    questions: [
      'Aynı işi web sunucusuyla da yapabilirdik. MQTT’nin üstünlüğü nedir?',
      'LED’in durumunu yeni açılan bir telefonun hemen öğrenmesi için hangi MQTT özelliği kullanılır?',
      'Kart açılışında buton basılı değilken neden bir “birakildi” mesajı yayınlanıyor?',
      'Mavi LED’i 5 mA ile yakmak için R₁ yaklaşık kaç olmalı? Sonuç neyi gösteriyor?',
      'Bağlantı kopunca aracının diğer cihazlara haber vermesi nasıl sağlanır?',
    ],
    answers: [
      'Cihazlar birbirinin IP adresini bilmek zorunda değildir ve bağlantıyı kart açtığı için yönlendiricide port açmak gerekmez. Bir mesajı onlarca cihaz aynı anda alabilir.',
      'Retain (saklanan) bayrağı: aracı konudaki son mesajı saklar ve yeni aboneye hemen iletir.',
      'sonButon −1 ile başlar; ilk okuma (0) ondan farklıdır ve değişim sayılır. Böylece aracı açılıştaki gerçek durumu da öğrenir.',
      '5 mA’de V_LED ≈ 2,93 V; toplam direnç 0,37/5 mA ≈ 74 Ω, pinin 40 Ω’u çıkınca R₁ ≈ 34 Ω. Pay çok küçük olduğu için akım LED’den LED’e çok değişir; mavi ve beyaz LED’i 5 V’tan transistörle sürmek daha sağlamdır.',
      'Last Will (vasiyet) mesajı: kart bağlanırken aracıya bırakır; bağlantı beklenmedik biçimde koparsa aracı bunu yayınlar.',
    ],
    extend: [
      'İkinci bir ESP32 ekle; birinin butonu ötekinin LED’ini yönetsin.',
      'DHT11 ölçümünü 10 saniyede bir ev/sicaklik konusuna yayınla.',
      'ev/led konusuna 0–255 sayısı gönderip parlaklığı ayarla.',
    ],
  },

  'Pico hava istasyonu (OLED)': {
    aim: 'MicroPython ile DHT11’i okuyup OLED ekranda yazı ve çubuk olarak göstermek; ekranın önce bellekte çizilip sonra tek seferde gönderildiğini anlamak.',
    theory: [
      'OLED 128 × 64 noktadır ve I2C ile iki kablodan (SDA → GP4, SCL → GP5) yönetilir. Her nokta kendi ışığını verir, arka ışık yoktur.',
      'fill, text, rect gibi komutlar yalnız Pico’nun belleğindeki resme çizer. Görüntü ancak show() çağrılınca ekrana gider; bu yüzden titreme olmaz.',
      'Çubuğun uzunluğu sıcaklığın iki katı pikseldir: 22 °C → 44 piksel. min(100, …) çubuğun çerçeveden taşmasını önler.',
      'dht kitaplığında önce measure() ölçüm yaptırır, temperature() ve humidity() son ölçümü okur.',
      '128 × 64 nokta, nokta başına 1 bit ile 1024 bayt eder; I2C ile bütün ekranın gönderilmesi birkaç on milisaniye sürer.',
    ],
    procedure: [
      'Simüle Et’e geç; ekranda başlık, sıcaklık, nem ve çubuğu gör.',
      'DHT1’i 10, 22, 35 ve 50 °C yap; çubuğun boyunu piksel olarak hesapla ve ekranda karşılaştır.',
      'OLED1’i seçip akımını oku.',
      'Kodda ekran.show() satırını sil: ne görüyorsun? Seri monitör çalışmaya devam ediyor mu?',
      'ekran.fill(0) satırını sil ve sıcaklığı değiştir: yazılar neden üst üste biniyor?',
      'Çubuğu 0–50 °C aralığını 100 piksele değil, −10…40 °C aralığını 100 piksele yayacak biçimde değiştir.',
    ],
    expected: [
      OLCUM,
      ['Çubuğun boyu (22 °C)', `${2 * 22} piksel`, '44 piksel'],
      ['Çubuğun boyu (35 °C)', `${2 * 35} piksel`, '70 piksel'],
      ['Ekrandaki sıcaklık satırı', 'ölçülen değer', '“Sicaklik: 22 C” yazar'],
      ['OLED akımı', 'tipik 20 mA', '20 mA'],
    ],
    errors: [
      'SDA ve SCL yer değiştirdi → program açılışta “EIO” hatasıyla durur → SDA GP4, SCL GP5.',
      'Ekran adresi 0x3D olan modül kullanıldı → yine EIO hatası çıkar → i2c.scan() ile adresi bul, SSD1306_I2C’ye addr olarak ver.',
      'show() unutuldu → ekran boş kalır, seri çıktı normaldir → çizimlerin sonuna ekran.show() ekle.',
      'DHT11 saniyede birden sık okundu → OSError: [Errno 110] ETIMEDOUT → iki ölçüm arasında en az 1 saniye bekle.',
    ],
    questions: [
      'Sıcaklık 60 °C olsa çubuk kaç piksel olur? Neden?',
      'Çubuk −5 °C’de nasıl görünür? Kod nasıl düzeltilir?',
      'Ekranın bellek görüntüsü kaç bayttır?',
      'Pilli çalışmada en büyük tüketici hangi parçadır, nasıl azaltılır?',
      'text() fonksiyonunda bir satıra en çok kaç harf sığar? (Harf genişliği 8 piksel)',
    ],
    answers: [
      '100 piksel. 60 × 2 = 120 olurdu; min(100, …) sınırlar.',
      't × 2 = −10 eksi genişlik olur ve çubuk çizilmez. max(0, min(100, …)) yazmak ya da ölçeği −10 °C’den başlatmak gerekir.',
      '128 × 64 / 8 = 1024 bayt.',
      'OLED (≈ 20 mA) ve Pico’nun kendisi. Ekranı yalnız butona basınca açmak, aralarda machine.lightsleep() kullanmak süreyi çok uzatır.',
      '128 / 8 = 16 harf. Daha uzun yazı sağdan kesilir.',
    ],
    extend: [
      'Son 60 ölçümü nokta nokta çizen bir sıcaklık grafiği ekle.',
      'Bir butonla sıcaklık ve nem sayfaları arasında geç.',
      'Sıcaklık 30 °C’yi geçince ekranı ters renk (invert) yap.',
    ],
  },

  'Pico NeoPixel seviye göstergesi': {
    aim: 'Potansiyometre konumunu tek veri kablosuyla sürülen 8 LED’li halkada seviye çubuğu olarak göstermek; NeoPixel’in akımını renge göre hesaplayıp ölçmek.',
    theory: [
      'NeoPixel’de her LED’in içinde küçük bir sürücü yonga vardır. Veri ilk LED’e girer, kendi 24 bitini alır, kalanını sonrakine iletir; bu yüzden tek kablo yeter.',
      'read_u16() 0–65535 arası sayı verir. deger × 9 // 65536 bu aralığı 9 eşit parçaya böler: 0 ile 8 LED arası.',
      'Her LED’de kırmızı ile yeşilin toplamı hep 255’tir: kirmizi = i·32, yeşil = 255 − kirmizi. Bu yüzden renk değişse de LED’in akımı aynı kalır.',
      'Üç rengi de 255 olan bir LED yaklaşık 60 mA çeker. Burada toplam 255 olduğundan LED başına 20 mA, sönük LED’ler 0,5 mA çeker: I = 8·0,5 + n·20 mA.',
      'Halka 5 V’luk VBUS ucundan beslenir; Pico’nun 3,3 V regülatörü bu akım için tasarlanmamıştır.',
    ],
    design: [
      TASARIM,
      ['LED sayısı', '8', `En çok 8·0,5 + 8·20 = ${num(8 * 0.5 + 8 * 20, 0)} mA; USB portu (500 mA) rahatça verir`],
      ['Besleme', 'VBUS (5 V)', '8 LED’e kadar uygun; 30’dan çok LED’de ayrı kaynak gerekir'],
      ['POT1', '10 kΩ, 3,3 V’a bağlı', 'Pico’nun analog girişi en çok 3,3 V kabul eder'],
    ],
    procedure: [
      'Simüle Et’e geç; POT1 %60 iken kaç LED’in yandığını say, seri monitörle karşılaştır.',
      'POT1’in orta ucunun gerilimini ölç.',
      'POT1’i %0’dan başlayıp ilk LED’in yandığı konumu birer birer ara. Hesapla: 1/9 kaç eder?',
      '%0, %50 ve %100 konumlarında NP1’in akımını oku; LED sayısına karşı grafiğini çiz. Eğim kaç mA/LED?',
      'Kodda renkleri dörde bölerek (kirmizi // 4 gibi) parlaklığı azalt; akım nasıl değişti?',
      'Bütün LED’leri beyaz (255, 255, 255) yakıp akımı ölç ve USB sınırıyla karşılaştır.',
    ],
    expected: [
      OLCUM,
      ['Orta uç gerilimi (%60)', V(0.6 * 3.3), '1,98 V'],
      ['Yanan LED (%60)', `${picoSeviye(0.6)} LED`, '5 LED'],
      ['Halka akımı (%60)', mA((8 * 0.5 + picoSeviye(0.6) * 20) / 1e3, 0), '104 mA'],
      ['Halka akımı (%100)', mA((8 * 0.5 + picoSeviye(1) * 20) / 1e3, 0), '164 mA'],
      ['İlk LED’in yandığı konum', `%${Math.ceil(100 / 9)}`, '%12'],
    ],
    errors: [
      'Veri DOUT ucuna bağlandı → hiçbir LED yanmaz → okların başladığı uç DIN’dir.',
      'halka.write() unutuldu → renkler değişmez → LED’ler ancak write() ile güncellenir.',
      'Halka 3V3 ucundan beslendi, hepsi beyaz yakıldı → Pico yeniden başlar ya da renkler sararır → VBUS ya da ayrı 5 V kaynak kullan.',
      'GND ortak değil (ayrı kaynakla beslenen şerit) → renkler rastgele titrer → kaynağın eksisini Pico GND’ye bağla.',
    ],
    questions: [
      '144 LED’lik bir şeridin tamamı beyaz yanarsa kaç amper gerekir?',
      'Neden 8 değil 9 ile çarpılıyor?',
      'Yeşilden kırmızıya geçerken akım neden değişmiyor?',
      '3,3 V’luk veri sinyali 5 V’luk NeoPixel için sınırda kalır. Uzun kabloda ne yapılır?',
      'Bir LED bozulursa arkasındakiler neden de söner?',
    ],
    answers: [
      '144 × 60 mA = 8,6 A. Şerit bu akım için iki ucundan ayrı 5 V kaynakla beslenir; genellikle parlaklık sınırlanır.',
      '0 ile 8 arasında 9 farklı sonuç vardır. 8 ile çarpılsaydı son LED yalnız en uçta bile yanmazdı.',
      'Her renk 0–255 değeriyle orantılı akım çeker ve kırmızı + yeşil toplamı hep 255’tir.',
      '74AHCT125 gibi bir seviye dönüştürücü ve veri hattına 330 Ω seri direnç konur; ilk LED karta yakın tutulur.',
      'Veri LED’den LED’e aktarılır. Bozuk LED veriyi iletmezse arkasındakilere hiç komut ulaşmaz.',
    ],
    extend: [
      'Mikrofon modülü bağlayıp halkayı ses seviye göstergesi yap.',
      'Seviye 7’yi geçince bütün halkayı kırmızı yakıp söndüren bir alarm ekle.',
      'Potansiyometreyi HC-SR04 ile değiştir: park sensörü ışığı.',
    ],
  },

  'Pico step motor': {
    aim: 'Step motorun bobinlerine yarım adım dizisi göndererek motoru istenen açıda döndürmek; adım sayısı, açı, hız ve akım arasındaki ilişkiyi ölçmek.',
    theory: [
      '28BYJ-48 motorunda dört bobin vardır. Bobinler sırayla enerjilenince rotor her seferinde küçük bir adım döner; konum adım sayısından bilinir, sensör gerekmez.',
      'DIZI sekiz satırlık yarım adım tablosudur: bir, iki, bir, iki bobin… Yarım adımda hareket tam adıma göre daha yumuşaktır.',
      'Dişli kutusuyla bir tam tur 4096 yarım adımdır: 512 adım = 45°.',
      'Adım başına 2 ms beklenir: 512 adım yaklaşık 1,02 s sürer. Hız = 45°/1,02 s ≈ 44°/s, yani dakikada yaklaşık 7 tur.',
      'Pico pinleri bobini doğrudan süremez; ULN2003 sürücüsü bobin başına yaklaşık 80 mA akıtır. Yarım adımda bir ya da iki bobin açıktır: 80–160 mA.',
    ],
    design: [
      TASARIM,
      ['Adım süresi', '2 ms', 'Bu motor yaklaşık 1–1,5 ms’den kısa adımlarda adım kaçırmaya başlar'],
      ['Besleme', 'VBUS (5 V)', 'En çok 160 mA; USB portu için uygun'],
      ['Dizi yönü', '(k · yon) % 8', 'yon = −1 tabloyu tersten okutur, motor geri döner'],
    ],
    procedure: [
      'Simüle Et’e geç; motorun 45° ileri, 45° geri gittiğini gör. Seri monitörde Ileri/Geri yazılarını izle.',
      'STP1’i seçip açıyı ve akımı oku. Akım neden iki değer arasında gidip geliyor?',
      '“Ileri” ile “Geri” yazıları arasındaki süreyi ölç; 1,02 s hareket + 0,5 s bekleme ile karşılaştır.',
      'Mantık analizörünü GP2–GP5’e bağla; yarım adım desenini tabloyla karşılaştır.',
      '512’yi 1024 yap: açı kaç derece oldu?',
      'Bekleme sırasında motorun akımını oku. Bobinleri kapatan bir satır ekle ve yeniden ölç.',
    ],
    expected: [
      OLCUM,
      ['Dönüş açısı (512 yarım adım)', `${(512 / 4096) * 360}°`, '45°'],
      ['Ileri ile Geri arasındaki süre', sn(512 * 0.002 + 0.5), '1,55 s'],
      ['En büyük akım (iki bobin)', mA(0.16, 0), '160 mA'],
      ['En küçük akım (tek bobin)', mA(0.08, 0), '80 mA'],
    ],
    errors: [
      'IN2 ile IN3 yer değiştirdi → motor dönmez, yerinde titrer ve vızıldar → IN1–IN4 sırasını GP2–GP5 ile eşleştir.',
      'Bekleme 0,5 ms’ye indirildi → motor ses çıkarır ama dönmez (adım kaçırır) → 2 ms’den başla, gerekirse hızlanma rampası ekle.',
      'Motor Pico pinlerine doğrudan bağlandı → pinler 80 mA veremez, kart zarar görür → ULN2003 kartı şarttır.',
      'Hareket sonunda bobinler açık bırakıldı → motor durduğu halde ısınır → iş bitince dört pini de 0 yap.',
    ],
    questions: [
      'Bir tam tur için kaç yarım adım ve kaç saniye gerekir?',
      'Motor beklerken de akım çekiyor. Bunun yararı ve zararı nedir?',
      'Saatin yelkovanını bu motorla sürmek istersen saniyede kaç adım atmalısın?',
      'Ölçülen süre neden hesaplanandan yaklaşık %2 uzun?',
      'Elektrik kesilip gelirse program motorun açısını bilir mi?',
    ],
    answers: [
      '4096 yarım adım; 4096 × 2 ms ≈ 8,2 s.',
      'Yararı: mil kilitli kalır, yük onu döndüremez. Zararı: 0,16 A × 5 V = 0,8 W sürekli ısı ve pil tüketimi.',
      'Yelkovan 3600 saniyede bir tur atar: 4096/3600 ≈ 1,14 yarım adım/s.',
      'sleep(0.002) dışında döngünün, dört pin yazımının ve hesapların da süresi vardır; adım başına yaklaşık 0,04 ms eklenir.',
      'Bilmez; konum yalnız bellekte sayılır. Açılışta motoru bir sınır anahtarına kadar döndürüp sıfırlamak gerekir.',
    ],
    extend: [
      'Potansiyometreyle hedef açı seç; motor en kısa yoldan oraya gitsin.',
      'Sınır anahtarı ekleyip açılışta sıfır konumunu bul (homing).',
      'Tam adım (iki bobin açık) dizisi yazıp açı, akım ve titreşimi yarım adımla karşılaştır.',
    ],
  },
};

const ESP_2 = {
  'ESP32 hava istasyonu (BME280)': {
    aim: 'BME280’den I2C ile sıcaklık, nem ve basıncı okuyup seri porta yazmak; I2C adresinin ne işe yaradığını görmek ve basınçtan yüksekliği hesaplamak.',
    theory: [
      'I2C’de bütün modüller aynı iki kabloyu paylaşır: SDA (veri, GPIO21) ve SCL (saat, GPIO22). Kart konuşmak istediği modülü adresiyle çağırır.',
      'BME280’in adresi SDO ucuna göre 0x76 ya da 0x77’dir. begin(0x76) false dönerse o adreste kimse yanıt vermemiş demektir.',
      'readPressure() paskal verir. 100’e bölününce hektopaskal (hPa) olur; hava durumlarında milibar ile aynı sayıdır. Deniz seviyesinde ortalama 1013 hPa’dır.',
      'Yükseldikçe basınç azalır: deniz seviyesine yakın yerlerde her 8,3 metrede yaklaşık 1 hPa. h = 44330·(1 − (P/1013,25)^0,1903) formülü yüksekliği verir.',
    ],
    design: [
      TASARIM,
      ['Besleme', '3,3 V', 'Çıplak BME280 en çok 3,6 V’a dayanır'],
      ['Adres', '0x76', 'SDO boşta ya da GND’de; iki sensör gerekirse biri 0x77 yapılır'],
      ['Ölçüm aralığı', '1 s', 'Hava yavaş değişir; daha sık ölçüm sensörü kendi ısısıyla ısıtır'],
    ],
    procedure: [
      'Simüle Et’e geç, seri monitörde “BME280 hazir” ve ilk ölçümü gör; üç değeri yaz.',
      'BME1’in sıcaklığını −5, 21 ve 40 °C yap; her birini seri monitörden doğrula.',
      'Basıncı 1013 hPa’dan 900 hPa’a indir ve formülle yüksekliği hesapla.',
      'Kodda adresi 0x77 yap: hangi mesaj çıkıyor? Geri al.',
      'Koda yüksekliği yazdıran satırı ekle: bme.readAltitude(1013.25). Elle bulduğun değerle karşılaştır.',
      'Seri portun Grafik sekmesinde üç değeri izle. Basınç neden öteki ikisini görünmez yapıyor?',
    ],
    expected: [
      OLCUM,
      ['Seri monitördeki sıcaklık', '21,0 °C', '21,0 °C'],
      ['Seri monitördeki nem', '%52', '%52'],
      ['Seri monitördeki basınç', '1008 hPa', '1008 hPa'],
      ['İki ölçüm arasındaki süre', '1,00 s', '1,00 s'],
    ],
    errors: [
      'SDA ile SCL yer değiştirdi → “BME280 bulunamadi!” yazar → SDA GPIO21, SCL GPIO22.',
      'Modül 0x77 adresli → yine “bulunamadi” yazar → I2C tarayıcıyla adresi bul, begin(0x77) dene.',
      'Satıcıdan BMP280 geldi → sıcaklık ve basınç doğru, nem 0 çıkar ya da begin() başarısız olur → BMP280’de nem sensörü yoktur, kitaplığını değiştir.',
      'Sensör ESP32’nin hemen yanında → sıcaklık odadan 2–3 °C yüksek okunur → kabloyla karttan uzaklaştır.',
    ],
    questions: [
      '1008 hPa ölçüyorsun, deniz seviyesi basıncı 1013,25 hPa. Yüksekliğin yaklaşık kaç metredir?',
      'Aynı gün aynı yerde ölçülen basınç 1008’den 995’e düşerse ne beklersin?',
      'Aynı iki kabloya OLED ekran da bağlanabilir mi?',
      'Kitaplık “while (1) delay(10)” ile neden sonsuza kadar bekliyor?',
      'Pille çalışan istasyonda ölçüm aralığını 10 dakikaya çıkarmanın yararını nasıl en üst düzeye taşırsın?',
    ],
    answers: [
      `h = 44330·(1 − (1008/1013,25)^0,1903) ≈ ${num(44330 * (1 - (1008 / 1013.25) ** 0.1903), 0)} m.`,
      'Alçak basınç yaklaşıyordur: genellikle bulut, rüzgâr ve yağış getirir. Hızlı düşüş (3 saatte 3 hPa’dan fazla) fırtına işareti sayılır.',
      'Evet, adresleri farklıdır (OLED 0x3C, BME280 0x76). I2C’nin yararı tam olarak budur.',
      'Sensör yokken okumaya devam etmek anlamsız sayılar yazardı. Program durup hatayı açıkça gösterir; daha iyi bir sürüm birkaç saniyede bir yeniden dener.',
      'Ölçümden sonra ESP32’yi derin uykuya (deep sleep) alırsın: akım onlarca mA’den mikroamperlere iner ve pil haftalarca dayanır.',
    ],
    extend: [
      'Aynı I2C hattına OLED ekleyip üç değeri ekranda göster.',
      'Değerleri web sayfasında JSON olarak sun.',
      'Son üç saatin basıncını saklayıp “yükseliyor / düşüyor” yazan basit bir hava tahmini yap.',
    ],
  },

  'ESP32 su sıcaklığı (DS18B20)': {
    aim: 'Tek veri kablosuyla çalışan DS18B20’yi okuyup 30 °C’nin üstünde uyarı LED’i yakmak; çekme direncinin ve ölçüm süresinin etkisini görmek.',
    theory: [
      'DS18B20 sıcaklığı kendi içinde sayıya çevirir ve tek kablodan (1-Wire) gönderir. Kablo uzasa da değer bozulmaz.',
      'Hat açık drenlidir: sensör ve kart hattı yalnız 0’a çekebilir. Boştayken 3,3 V’a çıkaran R₁ = 4,7 kΩ’dur; olmazsa haberleşme kurulmaz.',
      'Çözünürlük 12 bittir: 0,0625 °C. Bu çözünürlükte bir ölçüm 750 ms sürer; requestTemperatures() bu süre boyunca bekler.',
      'Bir tur bu yüzden 0,75 s ölçüm + 1 s bekleme = 1,75 s’dir.',
      'Sensör bulunamazsa kitaplık −127 °C döndürür. Bu bir sıcaklık değil, hata işaretidir.',
    ],
    design: [
      TASARIM,
      ['R₁', '4,7 kΩ', 'Veri sayfasının önerdiği değer; birkaç metre kabloya kadar uygundur'],
      ['R₂', '220 Ω', `Kırmızı LED akımı ${mA(espLed('kirmizi'))}`],
      ['Uyarı eşiği', '30 °C', 'Tropikal akvaryum için yüksek sınır'],
    ],
    procedure: [
      'Simüle Et’e geç; seri monitörde bulunan sensör sayısını ve sıcaklığı oku.',
      'TS1’in sıcaklığını 29,5, 30, 30,5 ve 31 °C yap; LED’in hangi değerde yandığını yaz.',
      'Art arda iki “Su:” satırı arasındaki süreyi simülasyon saatinden ölç.',
      'LED yanarken akımını oku.',
      'R1’i sil: seri monitörde ne görünüyor? LED’in durumu doğru mu? Sonra geri tak.',
      'Kodda sensor.begin()’den sonra sensor.setResolution(9) yaz ve 3. adımı tekrarla.',
    ],
    expected: [
      OLCUM,
      ['Okunan sıcaklık', '24,00 °C', '24,00 °C'],
      ['İki ölçüm arasındaki süre', sn(0.75 + 1), '1,75 s'],
      ['LED’in yandığı ilk sıcaklık (0,5 °C adımla)', '30,5 °C', '30,5 °C'],
      ['LED akımı', mA(espLed('kirmizi'), 2), '5,64 mA'],
      ['Çekme direnci sökülünce okunan', '−127 °C', '−127 °C'],
    ],
    errors: [
      '4,7 kΩ unutuldu → hep −127.00 okunur → DQ ile 3V3 arasına takılmalı (GND’ye değil).',
      'Sensör ters takıldı → dokunulamayacak kadar ısınır → düz yüzü sana bakarken GND, DQ, VDD.',
      '−127 denetlenmedi → sensör kopunca program “soğuk” sanır, uyarı hiç çalmaz → değer −100’den küçükse hata LED’i yak.',
      'Aynı pine iki sensör bağlandı, ikisi de indeks 0’dan okundu → hep aynı sıcaklık görünür → getTempCByIndex(1) kullan.',
    ],
    questions: [
      '12 bit yerine 9 bit çözünürlükte (0,5 °C, 94 ms) tur süresi kaç saniye olur?',
      'LM35’e göre DS18B20’nin 5 metrelik kabloda üstünlüğü nedir?',
      'Sıcaklık 30 °C’nin çevresinde oynarken LED titreşiyor. Nasıl önlersin?',
      'Aynı hatta 10 sensör nasıl birbirinden ayrılır?',
      'Ölçüm sırasında programın 750 ms durması istenmiyorsa ne yapılır?',
    ],
    answers: [
      '0,094 + 1 ≈ 1,09 s. Akvaryum için 0,5 °C yeterli olabilir, ama eşik civarında kaba kalır.',
      'LM35 milivolt düzeyinde analog gerilim gönderir; kablonun topladığı gürültü ölçümü bozar. DS18B20 sayı gönderir ve hata denetimi (CRC) yapar.',
      'İki eşik kullanırsın: 30 °C’de yak, 29 °C’de söndür (histerezis).',
      'Her DS18B20’nin fabrikada yazılmış 64 bitlik benzersiz numarası vardır; kart numarayı söyleyerek yalnız o sensörü okur.',
      'setWaitForConversion(false) ile ölçüm başlatılır, 750 ms sonra millis() ile kontrol edilip okunur; arada başka işler yapılır.',
    ],
    extend: [
      'İkinci bir DS18B20 ekleyip su ve oda sıcaklığını birlikte yazdır.',
      'Uyarıyı MQTT ile “akvaryum/uyari” konusuna gönder.',
      'LED yerine röle modülü bağlayıp 30 °C’de soğutma fanı çalıştır.',
    ],
    safety: ['Suya yalnız paslanmaz kılıflı, kablo girişi yalıtılmış sensörü daldır. Kart ve kaynak suyun sıçramayacağı bir yerde dursun.'],
  },

  'ESP32 potansiyometreyle servo': {
    aim: 'Düğmeyi çevirdikçe aynı açıyla dönen bir servo kurmak; ESP32’nin 0–4095 arası okumasını map() ile 0–180 dereceye çevirmek.',
    theory: [
      'Potansiyometre düğmesi 0 V ile 3,3 V arasında gerilim verir. ESP32 bunu 4096 basamaklı bir sayıya çevirir: 0 V → 0, 3,3 V → 4095.',
      'Uno’da bu aralık 0–1023’tü. Basamak sayısı dört kat arttığı için düğmenin küçük hareketleri de görülür.',
      'map(ham, 0, 4095, 0, 180) sayıyı dereceye çevirir. Ortadaki 2047 yaklaşık 90 derecedir.',
      'Servo kendi 5 V kaynağından beslenir. ESP32 yalnız “hangi açı” bilgisini taşıyan ince sinyal kablosunu sürer. İki tarafın GND’si birleşiktir.',
    ],
    procedure: [
      'Simüle Et’e geç, seri monitörde ADC ve Aci değerlerini gör.',
      'POT1’i %0, %25, %50, %75 ve %100 yap; her birinde ADC ve açıyı tabloya yaz.',
      'POT1’in orta ucuna voltmetre bağla; gerilimi ADC × 3,3 / 4095 işlemiyle karşılaştır.',
      'Tablodan ADC–açı grafiği çiz. Doğru çizgi mi?',
      'Kodda 0, 180 yerine 180, 0 yaz: servo hangi yöne dönüyor?',
      'Aralığı 45–135 yap: düğmenin aynı hareketi artık servoyu ne kadar döndürüyor?',
    ],
    expected: [
      OLCUM,
      ['Orta uç gerilimi (%50)', V(1.65), '1,65 V'],
      ['ADC (POT1 %50)', `${Math.floor(0.5 * 4095)}`, '2047'],
      ['Servo açısı (POT1 %50)', `${Math.floor((2047 * 180) / 4095)}°`, '89°'],
      ['Servo açısı (POT1 %25)', `${Math.floor((1024 * 180) / 4095)}°`, '45°'],
      ['Servo açısı (POT1 %100)', '180°', '180°'],
    ],
    errors: [
      'Potansiyometre 5 V’a bağlandı → GPIO34’e 3,3 V’tan fazla gelir, pin bozulabilir → 3V3 ucunu kullan.',
      'GND’ler birleştirilmedi → servo titrer ya da hiç dönmez → servo kaynağının eksisini ESP32 GND’ye bağla.',
      'map() içinde 1023 bırakıldı → servo düğmenin ilk çeyreğinde 180°’ye ulaşır, sonrası çalışmaz → ESP32 için 4095 yaz.',
      'Servo ESP32’nin 3V3 ucundan beslendi → kart yeniden başlar → ayrı 5 V kaynak kullan.',
    ],
    questions: [
      '%50 konumda açı neden 90 değil 89 çıkıyor?',
      'ADC 3000 ise açı yaklaşık kaç derecedir?',
      'Servo, düğme sabitken bile bir derece oynayıp titreyebilir. Nedeni ve çözümü nedir?',
      'Bir robot kolunda bu devreden kaç tane gerekir?',
    ],
    answers: [
      '2047 × 180 / 4095 = 89,98’dir. map() küsuratı atar, yuvarlamaz; sonuç 89 olur.',
      `3000 × 180 / 4095 ≈ ${Math.floor((3000 * 180) / 4095)}°.`,
      'Okuma gürültü yüzünden bir iki basamak oynar. Birkaç ölçümün ortalamasını almak ya da açı en az 2° değişince yazmak titremeyi keser.',
      'Kolun her eklemi için bir servo ve bir düğme: dört eklemli kolda dört tane. ESP32’nin analog girişleri buna yeter.',
    ],
    extend: [
      'İkinci düğme ve servo ekleyip iki eksenli bir kamera başlığı yap.',
      'Düğme yerine web sayfasındaki kaydırma çubuğundan açı gönder.',
      'Butona basınca açıyı hafızaya alan, sonra hareketi tekrarlayan bir “öğret ve oynat” programı yaz.',
    ],
  },

  'Pico kesmeyle buton sayacı (IRQ)': {
    aim: 'Butonu sürekli yoklamak yerine kesmeyle (interrupt) yakalamak; 50 ms’lik yazılım süzgecinin buton sekmesini nasıl elediğini denemek.',
    theory: [
      'Kesme, donanımın programa “dur, bir şey oldu” demesidir. Pin 1’den 0’a düştüğü anda ana döngü nerede olursa olsun basildi() çağrılır.',
      'Buton dahili çekme direnciyle 1’de durur, basılınca 0’a düşer; bu yüzden IRQ_FALLING (düşen kenar) seçilmiştir.',
      'Gerçek butonun metal uçları kapanırken birkaç milisaniye sıçrar ve tek basış onlarca kenar üretir. Kod, önceki kenardan 50 ms geçmeden gelenleri saymaz.',
      'son değişkeni her kenarda yenilenir. Sıçrama sürdükçe süre baştan başlar; sayım ancak hat 50 ms sakin kaldıktan sonraki ilk kenarda olur.',
      'Kesme işlevi kısa tutulur: yalnız sayacı artırır ve LED’i değiştirir. Yavaş olan print() ana döngüde yapılır.',
    ],
    design: [
      TASARIM,
      ['Debounce süresi', '50 ms', 'Sekmeler tipik 1–20 ms sürer; insan saniyede 10’dan fazla basamaz'],
      ['Çekme direnci', 'dahili (PULL_UP)', 'Dış direnç gerekmez'],
      ['R₁', '220 Ω', `Kırmızı LED akımı ${mA(ledI(3.3, 220, 'kirmizi', 50))}; Pico pini için uygun`],
    ],
    procedure: [
      'Simüle Et’e geç; seri monitörde “Kesme kuruldu” ve “Basis: 0” yazılarını gör.',
      'BTN1’e yedi kez bas; sayacı ve LED’in son durumunu yaz. Tek sayıda basışta LED yanık mı?',
      'BTN1’i 3 saniye basılı tut: sayaç neden bir kez artıyor?',
      'LED yanarken akımını oku.',
      'Kodda 50 yerine 1000 yaz ve hızlı hızlı bas: kaç basış kayboluyor?',
      'Sinyal jeneratörü ekle: Kare, genlik 1,65 V, DC kayma 1,65 V. Çıkışını BTN1’in GP14 ucuna, GND’sini öteki ucuna bağla. 5 Hz ve 50 Hz’te 4 saniyede sayaç kaç artıyor?',
      'Ana döngüdeki time.sleep(0.05) değerini 2 yap: sayaç geç yazılsa da basış kaçıyor mu?',
    ],
    expected: [
      OLCUM,
      ['Yedi basıştan sonra sayaç', '7 basış', '7 basış'],
      ['5 Hz kare dalgada 4 saniyedeki artış', `${5 * 4} basış`, '20 basış'],
      ['50 Hz kare dalgada 4 saniyedeki artış', 'sayılmaz (ara 50 ms’den kısa)', 'artmaz'],
      ['LED akımı', mA(ledI(3.3, 220, 'kirmizi', 50), 2), '5,43 mA'],
      ['Tek sayıda basıştan sonra LED', 'yanık', 'yanık'],
    ],
    errors: [
      'PULL_UP yazılmadı → pin boşta kalır, dokunmadan bile sayaç artar → Pin.PULL_UP ekle ya da dışarıdan 10 kΩ koy.',
      'handler=basildi() yazıldı (parantezli) → işlev bir kez çağrılır, kesme çalışmaz → yalnız adını ver: handler=basildi.',
      'Kesme içinde print() ve sleep() kullanıldı → program kilitlenir ya da kenar kaçar → kesmede yalnız değişken güncelle.',
      'global satırı unutuldu → “local variable referenced before assignment” hatası çıkar → global sayac, son yaz.',
    ],
    questions: [
      'Ana döngü 2 saniye uyurken basılan buton neden yine de sayılıyor?',
      'time.ticks_diff(a, b) yerine a − b yazmak ne zaman hataya yol açar?',
      'Yoklama (polling) yöntemi 50 ms’de bir baksaydı 10 ms’lik bir darbeyi yakalar mıydı?',
      'Kesme işlevi içinde neden uzun iş yapılmaz?',
      'Aynı süzgeç donanımla nasıl yapılır?',
    ],
    answers: [
      'Kesme uykuyu da böler: donanım kenarı görür görmez işlev çalışır. Ana döngü yalnız ekrana yazmayı geciktirir.',
      'Milisaniye sayacı belli bir değerden sonra sıfırdan başlar (yaklaşık 12 günde bir). Düz çıkarma o anda dev bir eksi sayı verir; ticks_diff taşmayı hesaba katar.',
      'Çoğunlukla hayır: darbe iki bakışın arasına düşerse hiç görülmez. Kesme ise kenarın kendisini yakalar.',
      'O sırada başka kesmeler ve ana program bekler. Uzun kesme, zamanlaması önemli işleri (haberleşme, motor adımı) bozar.',
      'Butona 10 kΩ ve 1 µF ile bir RC süzgeç (τ = 10 ms) ve ardından Schmitt tetikleyici eklenir.',
    ],
    extend: [
      'İkinci butonla sayacı azalt, sayıyı OLED’de göster.',
      'Butonu kızılötesi sensörle değiştir: önünden geçen cisimleri sayan bir bant sayacı olur.',
      'Basılı tutma süresini de ölçüp uzun basışta sayacı sıfırla.',
    ],
  },

  'Pico PWM ile melodi': {
    aim: 'Pico’dan buzzer’a farklı frekanslar göndererek “Daha Dün Annemizin” ezgisinin başını çalmak; nota, frekans ve süre kavramlarını kodda tanımak.',
    theory: [
      'Ses bir titreşimdir. Saniyedeki titreşim sayısına frekans denir, birimi hertzdir (Hz). Frekans büyüdükçe ses incelir.',
      'Her notanın bir frekansı vardır: Do (C) 262 Hz, Sol (G) 392 Hz, La (A) 440 Hz.',
      'PWM pini çok hızlı açılıp kapanır. Yarı süre açık, yarı süre kapalı (%50) tutulunca buzzer en gür sesi verir.',
      'Şarkı bir yazıda saklanır: “CCGGAAG FFEEDDC”. Program her harfe sözlükten bakar ve o notayı 0,25 saniye çalar; aradaki 0,05 saniyelik sessizlik notaları ayırır.',
    ],
    procedure: [
      'Simüle Et’e geç ve ezgiyi dinle; seri monitörde notaların adını izle.',
      'Bir turun kaç saniye sürdüğünü ölç (ilk “Nota: C” satırından sonraki turun ilk “Nota: C” satırına kadar).',
      'SARKI yazısına üçüncü ve dördüncü dizeyi ekle: “GGFFEED GGFFEED”.',
      'cal() fonksiyonundaki 0.25 değerini 0.15 yap: şarkı hızlanıyor mu, incelir mi?',
      'NOTALAR’daki bütün frekansları iki katına çıkar: ne değişti?',
      'duty_u16(32768) değerini 3000 yap: ses nasıl değişti? Geri al.',
    ],
    expected: [
      OLCUM,
      ['İlk notanın frekansı (Do)', '262 Hz', '262 Hz'],
      ['İki nota arasındaki süre', sn(0.25 + 0.05), '0,30 s'],
      ['Bir turun süresi', sn(14 * 0.3 + 0.3 + 1), '5,50 s'],
      ['Buzzer ortalama akımı (nota çalarken)', mA((0.5 * 3.3) / 250), '6,60 mA'],
    ],
    errors: [
      'Aktif buzzer takıldı → hep aynı “bip” duyulur, ezgi çıkmaz → pasif buzzer kullan.',
      'Buzzer GP15’e takıldı → seri monitörde notalar yazar ama ses yok → kodda Pin(16) yazıyor, kabloyu oraya al.',
      'Şarkıya sözlükte olmayan bir harf (B) yazıldı → KeyError hatası çıkar → NOTALAR’a "B": 494 ekle.',
      'Notalar arasındaki 0,05 s silindi → art arda gelen iki Do tek uzun nota gibi duyulur → küçük sessizliği koru.',
    ],
    questions: [
      'Bir notanın bir üst oktavı için frekansı ne yaparsın?',
      'Şarkıyı iki kat hızlı çalmak için hangi sayıyı değiştirirsin? Frekansı değiştirsen ne olurdu?',
      'Boşluk karakteri şarkıda ne işe yarıyor?',
      'Görev oranı %50’den %5’e inince ses neden kısılır?',
    ],
    answers: [
      'İki ile çarparsın: Do 262 Hz ise ince Do 523 Hz’dir.',
      'Süreyi (0.25) yarıya indirirsin. Frekansı değiştirmek hızı değil, sesin inceliğini değiştirir.',
      'Dizeler arasındaki 0,3 saniyelik duraklamadır; şarkıya nefes aldırır.',
      'Buzzer’a her titreşimde çok kısa süre enerji gider, zar daha az hareket eder.',
    ],
    extend: [
      'Her notaya ayrı süre verebilmek için şarkıyı (nota, süre) çiftleriyle yaz.',
      'Her notada farklı renk yanan bir NeoPixel ekle.',
      'Dört butona dört nota bağlayıp küçük bir piyano yap.',
    ],
  },
};

// ================================================================ Yeni parçalarla

/** CD4093 osilatörü: eşikler 0,3 ve 0,7 × 9 V, çıkışın yüksek seviyesi LED yükü altında 7,03 V */
const nandFlasor = (C) => {
  const [tH, tL] = [220e3 * C * log((7.03 - 2.7) / (7.03 - 6.3)), 220e3 * C * log(6.3 / 2.7)];
  return { T: tH + tL, D: tH / (tH + tL) };
};
/** LM386: 20 kat kazanç, ≈ 1 Ω çıkış, 220 µF + 8 Ω yük. Çıkış ve hoparlör genliği (tepe) */
const lm386 = (f, vin) => {
  const Xc = 1 / (2 * PI * f * 220e-6);
  return { out: (20 * vin * sqrt(64 + Xc ** 2)) / sqrt(81 + Xc ** 2), sp: (20 * vin * 8) / sqrt(81 + Xc ** 2) };
};
const ldrMod = (lx) => { // modülün S çıkışı (5 V)
  const R = 10e3 * (lx / 10) ** -0.7;
  return (5 * R) / (R + 10e3);
};
const ldrModLux = (v) => 10 * (v / (5 - v)) ** (-1 / 0.7);
const LAMBA = (w) => w / 230; // ampul akımı (A, etkin)
const termikSure = (I, Ir) => 240 * log(1 / (1 - (1.12 * Ir) ** 2 / I ** 2));

const YENI = {
  'Tristörlü kapı alarmı (mandallı)': {
    aim: 'Tristörün bir kez tetiklenince iletimde kalma (mandallama) özelliğiyle, tetik kaybolsa da susmayan bir alarm kurmak; tutma akımının ve sıfırlamanın rolünü ölçmek.',
    theory: [
      'Tristör (SCR), kapısına kısa bir akım verilince anottan katoda iletime geçen anahtardır. İletime geçtikten sonra kapı akımı kesilse de açık kalır.',
      'Kapanması için anot akımının tutma akımının (burada ≈ 5 mA) altına inmesi gerekir. Doğru akımda bu ancak devreyi kesmekle olur; S₁ rocker anahtar bunu yapar.',
      'Mikro switch S₂ basılınca R₁ (1 kΩ) kapıya yaklaşık 8 mA verir. Hassas bir tristör için 0,2 mA bile yeterlidir; 40 katlık pay güvenilir tetikleme sağlar.',
      'R₂ (10 kΩ) kapıyı katoda bağlar; boştaki kapının topladığı gürültünün alarmı çaldırmasını önler.',
      'Alarm beklemedeyken tristör kapalıdır ve pilden neredeyse hiç akım çekilmez.',
    ],
    design: [
      TASARIM,
      ['R₁', '1 kΩ', `Kapı akımı (9 − 0,8)/1 kΩ = ${mA(8.2e-3)}`],
      ['Yük', 'buzzer, 200 Ω', '40 mA; tutma akımının 8 katı, tristör kararlı açık kalır'],
      ['S₂ bağlantısı', 'COM–NO', 'Basılınca tetikler. Kapı kapalıyken basılı duracak bir switch için COM–NC kullanılmalıdır'],
    ],
    procedure: [
      'Simüle Et’e geç: S1 açık (iletimde), buzzer susuyor olmalı. V1’in akımını oku.',
      'S2’yi kısa süre bas ve bırak. Buzzer’ın bıraktıktan sonra da çaldığını gör.',
      'Alarm çalarken BZ1 akımını ve Q1 üzerindeki gerilimi yaz.',
      'S2 basılıyken R1’in akımını oku; bıraktıktan sonra yeniden oku.',
      'S1’i kapatıp aç: alarm susmalı ve sessiz kalmalı.',
      'S2 kablosunu NO’dan NC’ye al: switch “kapı kapalıyken basılı” kabul edilirse alarm artık hangi hareketle çalıyor?',
      'BZ1’e seri 2,2 kΩ ekle: S2’yi bırakınca alarm neden susuyor?',
    ],
    expected: [
      OLCUM,
      ['Beklemede pil akımı', 'yok (< 1 µA)', 'ölçülemeyecek kadar küçük'],
      ['Buzzer akımı (alarmda)', mA((9 - 0.82) / 200), '40,6 mA'],
      ['R1 akımı (S2 basılı)', mA((9 - 0.8) / 1000, 2), '8,18 mA'],
      ['Tristörün üzerindeki gerilim', '0,8 V', '0,82 V'],
      ['S2 bırakılınca', 'çalmaya devam eder', 'çalmaya devam eder'],
    ],
    errors: [
      'Tristörün A ve K uçları ters bağlandı → alarm hiç çalmaz → anot buzzer tarafında, katot eksi hatta olmalı.',
      'R1 yerine kısa tel kullanıldı → kapıdan amperlere varan akım geçer, tristör bozulur → 1 kΩ’u koy.',
      'Yük çok hafif (ör. yalnız 1 mA’lik LED) → S2 bırakılınca alarm susar → yük akımı tutma akımından büyük olmalı; gerekirse yüke paralel direnç ekle.',
      'R2 konmadı → uzun kapı kablosu antene döner, yıldırımda ya da motor çalışırken alarm kendiliğinden çalar → kapı ile katot arasına 1–10 kΩ koy.',
    ],
    questions: [
      'Tristör yerine transistör kullanılsaydı kapı kapanınca ne olurdu?',
      'Alarm sesi çalarken pil 2 saat dayanıyorsa kapasitesi yaklaşık kaç mAh’tir?',
      'Devredeki S₂ bağlantısı kapının “açılmasını” mı yoksa switch’in “basılmasını” mı algılıyor?',
      'Aynı tristör 230 V’luk alternatif akımda neden kendiliğinden kapanır?',
      'Hırsız kabloyu keserse bu alarm çalar mı? Nasıl geliştirirsin?',
    ],
    answers: [
      'Transistör yalnız baz akımı varken iletir; kapı kapanınca ses kesilirdi. Mandallama için ek devre (röle ya da flip-flop) gerekirdi.',
      '40,6 mA × 2 h ≈ 81 mAh.',
      'Basılmasını: tetik yolu COM–NO üzerindendir. Kapı kapalıyken switch’i basılı tutuyorsa açılmayı algılamak için NC ucu kullanılmalıdır.',
      'Alternatif akım saniyede 100 kez sıfırdan geçer. Her sıfır geçişinde akım tutma değerinin altına iner ve tristör kapanır.',
      'Çalmaz, çünkü tetik için kablonun kapanması gerekir. NC kontakla, kablo kopunca kapıya akım veren “kapalı çevrim” düzeni kurulur.',
    ],
    extend: [
      'Alarmı 555 ile kesik kesik öttür: tristör 555’in beslemesini açsın.',
      'Birden çok kapı için mikro switch’leri paralel bağla ve her birine ayrı LED koy.',
      'Tristörün işini Arduino ile yap; hangi çözüm pil açısından daha uygundur?',
    ],
  },

  'TL431 hassas 5 V referans': {
    aim: 'TL431’i iki dirençle ayarlayıp giriş gerilimi değişse de sabit kalan bir referans kurmak; ayar bağıntısını ve regülasyonun bittiği noktayı ölçmek.',
    theory: [
      'TL431, REF ucunu 2,495 V’ta tutmaya çalışan ayarlı bir şönt regülatördür. REF bu değeri aşarsa katottan daha çok akım çeker ve çıkışı aşağı indirir.',
      'R₂ ve R₃ çıkışı REF’e böler: V_çıkış = 2,495·(1 + R₂/R₃). İki eşit dirençle 4,99 V elde edilir.',
      'Fazla gerilim R₁ üzerinde kalır: I_R1 = (V_giriş − V_çıkış)/R₁. Bu akımın yük ve bölücüden kalanı TL431’den geçer.',
      'Referansın çalışması için katot akımı en az yaklaşık 1 mA olmalıdır. Giriş 5 V’a yaklaşınca bu akım kalmaz ve çıkış girişi izler.',
      'Sıradan bir zenerin gerilimi akımla ve sıcaklıkla yüzde birkaç oynar; TL431’inki tipik olarak binde birkaç mertebesindedir.',
    ],
    design: [
      TASARIM,
      ['R₂ = R₃', '10 kΩ', 'Bölücüden 0,25 mA akar; REF ucunun çektiği birkaç µA bunun yanında önemsizdir'],
      ['R₁', '1 kΩ', `12 V’ta ${mA((12 - 4.99) / 1000)}; yük en çok yaklaşık 5 mA çekebilir`],
      ['R₁ gücü', `${num(((12 - 4.99) ** 2 / 1000) * 1e3, 0)} mW`, '0,25 W’lık direnç yeterli'],
    ],
    procedure: [
      'Simüle Et’e geç ve VM1’i oku.',
      'J1’i 15 V, 9 V, 6 V ve 5 V yap; her birinde VM1’i ve U1 akımını tabloya yaz.',
      'Tablodan hat regülasyonunu hesapla: çıkıştaki değişim / girişteki değişim (9–15 V arası).',
      'R2’yi 20 kΩ yap: çıkışı önce hesapla, sonra ölç.',
      'R2’yi geri al; çıkışa 1 kΩ yük bağla ve gerilimin korunup korunmadığına bak. Sonra 470 Ω dene.',
      'R1’i 330 Ω yapıp 470 Ω yükle yeniden ölç.',
    ],
    expected: [
      OLCUM,
      ['Çıkış gerilimi (12 V giriş)', V(2.495 * 2), '4,97 V'],
      ['TL431 akımı (12 V giriş)', mA((12 - 4.99) / 1000 - 4.99 / 20e3, 2), '6,78 mA'],
      ['TL431 akımı (9 V giriş)', mA((9 - 4.99) / 1000 - 4.99 / 20e3, 2), '3,82 mA'],
      ['Çıkış gerilimi (R2 = 20 kΩ)', V(2.495 * 3), '7,45 V'],
      ['Çıkış gerilimi (5 V giriş)', V((5 * 20) / 21), '4,76 V'],
    ],
    errors: [
      'Anot ile katot ters bağlandı → çıkış yaklaşık 0,7 V’ta kalır → anot eksi hatta, katot R1 tarafında olmalı.',
      'REF ucu katoda bağlandı → çıkış 2,5 V olur → REF, R2 ile R3’ün ortasına gitmeli.',
      'R1 çok büyük (10 kΩ) → yük bağlanınca çıkış çöker → R1’i yük akımı + 1 mA’e göre seç.',
      'Çıkışa 1 µF dolayında kondansatör eklendi → bazı değerlerde çıkış salınım yapar → veri sayfasındaki kararlılık grafiğine bak; ya çok küçük ya da 10 µF üstü kullan.',
    ],
    questions: [
      '12 V çıkış için R₃ = 10 kΩ iken R₂ kaç olmalı?',
      '5 V girişte çıkış neden 4,76 V?',
      'Yük 10 mA çekerse 12 V girişte çıkış 5 V’ta kalır mı?',
      'Bu devre neden bir güç kaynağı değil, “referans”tır?',
      'Referansı Arduino’nun AREF ucuna bağlamak ne kazandırır?',
    ],
    answers: [
      'R₂ = R₃·(12/2,495 − 1) = 38,1 kΩ; standart 39 kΩ ile 12,2 V olur. Giriş de 12 V’un epeyce üstünde olmalıdır.',
      'REF 2,38 V’ta kalır, 2,495 V’a ulaşamaz ve TL431 iletmez. Geriye yalnız R₁ ile R₂ + R₃’ün bölücüsü kalır: 5·20/21 = 4,76 V.',
      'Hayır. R₁ en çok 7 mA verebilir; 10 mA’lik yükle çıkış yaklaşık 2 V’a kadar düşer. R₁’i 470 Ω’a indirmek gerekir.',
      'Akımın tamamı R₁’den geçer ve yük çekmese bile harcanır; verebildiği akım birkaç mA’dir. Değeri çok kararlı olduğu için ölçmede karşılaştırma ölçüsü olarak kullanılır.',
      'analogRead sonucu USB’nin 4,8–5,2 V arasında oynayan gerilimine değil, sabit bir değere göre hesaplanır; ölçüm hatası %4’lerden binde birkaça iner.',
    ],
    extend: [
      'R2 yerine 10 kΩ potansiyometre ile 4,7 kΩ’u seri bağlayıp ayarlı referans yap.',
      'TL431’i bir NPN transistörle birleştirip 500 mA verebilen seri regülatör kur.',
      'LM393’ün eşiğini bu referanstan alarak pil gerilimi izleyici tasarla.',
    ],
  },

  'Karanlık algılayıcı (LM393 + LDR modülü)': {
    aim: 'LDR modülünün gerilimini potansiyometre eşiğiyle karşılaştırıp karanlıkta LED yakan devreyi kurmak; açık kollektör çıkışının LED’i eksi hattan nasıl sürdüğünü görmek.',
    theory: [
      'Modülde 10 kΩ direnç besleme tarafında, LDR eksi hat tarafındadır: ışık azaldıkça LDR’nin direnci büyür ve S gerilimi yükselir.',
      'IN1− = S, IN1+ = potansiyometre. S eşiği geçince (karanlık) çıkış transistörü iletir ve OUT1’i eksi hatta çeker; LED yanar.',
      'LM393’ün çıkışı yukarı itemez. LED artı hat ile çıkış arasına bağlandığı için buna gerek de kalmaz: çıkış yalnız akımı çeker.',
      'Eşik 2,5 V iken S = 2,5 V için LDR 10 kΩ olmalıdır: bu, yaklaşık 10 lx’tir (loş bir koridor).',
    ],
    design: [
      TASARIM,
      ['POT1', '%50', 'Eşik 2,5 V ≈ 10 lx; azaltmak eşiği yükseltir, daha karanlık ister'],
      ['R₂', '330 Ω', `LED akımı ${mA(ledI(5, 330, 'sari', 30))}; LM393 çıkışı en az 6 mA, tipik 16 mA çekebilir`],
      ['R₁', '10 kΩ', 'LED sönükken çıkışı belirli bir seviyede (5 V) tutar; çıkışı bir pine bağlamak için gereklidir'],
    ],
    procedure: [
      'Simüle Et’e geç: ışık 2 lx iken LED yanmalı. S ve potansiyometre orta uç gerilimlerini voltmetreyle ölç.',
      'LED1 akımını ve OUT1 gerilimini yaz.',
      'LDR1’i 0, 20, 100 ve 300 lx yap; S gerilimini ve LED’in durumunu tabloya geçir.',
      'Işığı 0 ile 20 lx arasında değiştir; LED’in hangi yönde yandığını doğrula.',
      'POT1’i %30 yap ve eşik gerilimini oku. 10 lx’te LED artık yanıyor mu?',
      'IN1+ ile IN1− kablolarını değiştir: devre şimdi ne yapıyor?',
    ],
    expected: [
      OLCUM,
      ['S gerilimi (2 lx)', V(ldrMod(2)), '3,77 V'],
      ['Eşik gerilimi (POT1 %50)', V(2.5), '2,50 V'],
      ['LED akımı', mA(ledI(5, 330, 'sari', 30), 2), '8,28 mA'],
      ['LED’in yandığı ışık (POT1 %50)', `${num(ldrModLux(2.5))} lx`, '10,0 lx'],
      ['LED’in yandığı ışık (POT1 %30)', `${num(ldrModLux(3.5), 2)} lx`, '2,98 lx'],
    ],
    errors: [
      'LED çıkış ile GND arasına bağlandı → karanlıkta söner, aydınlıkta R1 üzerinden çok sönük yanar → LED’i artı hat ile çıkış arasına al.',
      'IN1+ ile IN1− ters → LED aydınlıkta yanar → S ucunu IN1−’ye bağla.',
      'Kullanılmayan ikinci karşılaştırıcının girişleri boşta → çıkışı gürültüyle anahtarlanır, birinci kanala parazit yapar → boş girişleri eksi hatta bağla.',
      'Akşam LED titriyor → S eşik çevresinde oynuyor → OUT1 ile IN1+ arasına 100 kΩ koyup histerezis ver.',
    ],
    questions: [
      'Bu modülde ışık artınca S düşüyor. LDR ile direnç yer değiştirseydi ne olurdu?',
      'LED sönükken OUT1 kaç volttur ve neden?',
      'Çıkışı ESP32’nin 3,3 V’luk pinine bağlamak istersen R₁’i nereye bağlarsın?',
      'POT1 %30 iken eşik neden 3,5 V olur, 1,5 V değil?',
      'Aynı işi mikrodenetleyicinin analog girişiyle de yapabilirdin. LM393’ün üstünlüğü nedir?',
    ],
    answers: [
      'S ışıkla yükselirdi. Aynı davranış için ya girişleri değiştirmek ya da sonucu ters yorumlamak gerekirdi.',
      '5 V’a yakın: çıkış transistörü kapalıdır, R₁ (ve sönük LED kolu) çıkışı artı hatta çeker.',
      '3,3 V hattına. Açık kollektör çıkış hangi gerilime çekilirse o seviyeyi verir; böylece seviye dönüştürücüye gerek kalmaz.',
      'Potansiyometrenin 1 numaralı ucu artı hatta bağlıdır; konum artı uçtan başlar. %30 dönünce gerilim 5·0,7 = 3,5 V olur.',
      'Program gerekmez, mikrosaniyede tepki verir ve 1 mA’in altında akım çeker. Mikrodenetleyiciyi uykudan uyandırmak için de kullanılır.',
    ],
    extend: [
      'OUT1–IN1+ arasına 100 kΩ koyup açma ve kapama ışıklarını ayrı ayrı ölç.',
      'İkinci karşılaştırıcıyla “çok aydınlık” uyarısı veren ikinci bir LED ekle.',
      'LED yerine LOW ile çeken röle modülü bağlayıp masa lambasını aç.',
    ],
  },

  'Schmitt NAND flaşör (CD4093)': {
    aim: 'Tek bir Schmitt tetikleyicili NAND kapısı, bir direnç ve bir kondansatörle osilatör kurmak; iki eşik geriliminden periyodu ve doluluğu hesaplayıp ölçmek.',
    theory: [
      'Schmitt girişinin iki eşiği vardır: yükselirken 0,7·V_DD = 6,3 V, düşerken 0,3·V_DD = 2,7 V. Aradaki fark histerezistir.',
      'Kapının A girişi hep yüksektir; NAND bu durumda B’yi terslemekle yetinir. B düşükse çıkış yüksek olur ve C₁’i R₁ üzerinden doldurur.',
      'C₁ 6,3 V’a ulaşınca çıkış düşer, C₁ boşalmaya başlar; 2,7 V’a inince çıkış yeniden yükselir. Kondansatör iki eşik arasında gidip gelir.',
      'LED çıkıştan yaklaşık 5 mA çektiği için çıkışın yüksek seviyesi 9 V değil 7,03 V’tur. Bu yüzden dolma, boşalmadan uzun sürer: t_H = RC·ln(4,33/0,73), t_L = RC·ln(6,3/2,7).',
      'Sonuç T ≈ 2,7 s ve %68 doluluktur. LED yükü olmasaydı doluluk %50, periyot ≈ 1,75 s olurdu.',
    ],
    design: [
      TASARIM,
      ['R₁, C₁', '220 kΩ, 4,7 µF', 'R·C = 1,03 s; göz kırpma hızında'],
      ['R₂', '1 kΩ', `LED akımı (9 − 2,1)/(1 kΩ + 400 Ω) = ${mA(6.87 / 1400)}`],
      ['A girişi', 'V_DD', 'Buraya bir anahtar bağlanırsa flaşör açılıp kapatılabilir'],
    ],
    procedure: [
      'Osiloskop ekle: CH1’i C1’in + ucuna, CH2’yi U1’in J çıkışına, GND’yi eksi hatta bağla. Zaman / bölmeyi 0,5 s yap.',
      'CH1’de iki dönüş gerilimini oku; 0,3 ve 0,7 × 9 V ile karşılaştır.',
      'Periyodu ve çıkışın yüksek kaldığı süreyi ölçüp doluluğu hesapla.',
      'Çıkışın yüksek seviyesini ve LED1 akımını yaz.',
      'LED1’i devreden ayır ve periyodu yeniden ölç. Doluluk %50’ye yaklaştı mı?',
      'C1’i 2,2 µF yap; periyodun kapasiteyle orantılı değiştiğini doğrula.',
      'A girişinin telini artı hattan söküp eksi hatta bağla: çıkış hangi seviyede donuyor?',
    ],
    expected: [
      OLCUM,
      ['Periyot', sn(nandFlasor(4.7e-6).T), '2,71 s'],
      ['Doluluk', yuzde(nandFlasor(4.7e-6).D), '%67,7'],
      ['C1’in en yüksek gerilimi', V(0.7 * 9), '6,29 V'],
      ['C1’in en düşük gerilimi', V(0.3 * 9), '2,70 V'],
      ['LED akımı', mA(6.87 / 1400, 2), '4,90 mA'],
    ],
    errors: [
      'CD4093 yerine CD4011 takıldı → kapıda histerezis olmadığından osilatör çalışmaz ya da çok yüksek frekansta titrer → Schmitt girişli CD4093 kullan.',
      'Boş kapıların girişleri havada bırakıldı → entegre ısınır, akımı artar → kullanılmayan bütün CMOS girişlerini eksi ya da artı hatta bağla.',
      'C1 ters takıldı → periyot kararsızlaşır, kondansatör zamanla bozulur → + ucu B girişinde olmalı.',
      'R2 çok küçük seçildi → CMOS çıkışı akımı veremez, seviye düşer ve LED parlak yanmaz → 4000 serisi çıkışından en çok birkaç mA çek.',
    ],
    questions: [
      'LED bağlıyken çıkış neden 9 V’a çıkamıyor?',
      'LED’siz devrenin periyodunu hesapla.',
      'Besleme 9 V’tan 12 V’a çıkarsa periyot (LED’siz) değişir mi?',
      'Aynı entegrenin kalan üç kapısıyla neler yapabilirsin?',
      'Bu osilatörün 555’e göre bir üstün, bir zayıf yanını söyle.',
    ],
    answers: [
      'Kapının çıkış direnci yaklaşık 400 Ω’dur. 4,9 mA bu dirençte 1,96 V düşürür: 9 − 1,96 ≈ 7,03 V.',
      `Çıkış 9 V’a çıkarsa t_H = t_L = RC·ln(6,3/2,7) = 0,876 s; T ≈ ${num(2 * 220e3 * 4.7e-6 * log(6.3 / 2.7))} s.`,
      'Değişmez. Eşikler beslemeyle aynı oranda büyür, logaritmanın içindeki oran sabit kalır.',
      'Üç bağımsız osilatör daha ya da bu osilatörün çıkışıyla başka bir ses osilatörünü açıp kapatan kesik bip devresi kurulur.',
      'Üstün: bir direnç ve bir kondansatör yeter, durgun akımı mikroamper düzeyindedir. Zayıf: eşikler entegreden entegreye belirgin biçimde değişir, süre 555 kadar öngörülebilir değildir.',
    ],
    extend: [
      'İkinci kapıyı 10 nF ve 100 kΩ ile ses osilatörü yapıp A girişine bu flaşörün çıkışını ver: kesik bip.',
      'R1’e paralel, diyotlu ikinci bir direnç koyup yanma süresini kısalt.',
      'LED’i bir transistörle sür; çıkış 9 V’a çıkınca doluluğun %50’ye geldiğini göster.',
    ],
  },

  'Ses yükselteci (LM386)': {
    aim: 'LM386 ile 20 mV’luk sinyali hoparlöre yeterli düzeye çıkarmak; kazancı, kuplaj kondansatörünün alt kesim frekansını ve kırpılma sınırını ölçmek.',
    theory: [
      'LM386’nın kazancı GAIN uçları boşken içeriden 20’ye ayarlıdır: 20 mV tepe giriş, yüksüz 0,4 V tepe çıkış verir.',
      'Tek kaynakla çalışabilmek için çıkış V_S/2 = 4,5 V çevresinde salınır. Hoparlöre bu doğru gerilim gitmemelidir; C₁ yalnız değişen kısmı geçirir.',
      'C₁, hoparlör (8 Ω) ve ≈ 1 Ω’luk çıkış direnciyle yüksek geçiren süzgeç kurar: f_c = 1/(2π·9 Ω·220 µF) ≈ 80 Hz.',
      'Hoparlör genliği: V_SP = 20·V_g·8/√(9² + X_C²). 200 Hz’te X_C = 3,6 Ω’dur.',
      'Çıkış besleme hatlarına tam yaklaşamaz: 9 V’ta en çok yaklaşık 3 V tepe verir. Giriş 0,1 V’u geçince çıkış artık girişle orantılı büyümez, dalganın tepesi düzleşir (kırpılma) ve ses cızırdar.',
      'Açılışta C₁ boştur ve 4,5 V’luk doğru gerilim bir an hoparlöre biner. Duyulan “pat” sesi budur; büyük giriş sinyaliyle aynı ana denk gelirse bobine zarar verebilir.',
    ],
    design: [
      TASARIM,
      ['C₁', '220 µF', 'Alt kesim ≈ 80 Hz; konuşma ve küçük hoparlör için yeterli'],
      ['Kazanç', '20', 'GAIN uçları arasına 10 µF konursa 200 olur'],
      ['Giriş sınırı', '≈ 100 mV', '20 × 0,1 V = 2 V tepe: 3 V’luk sınırın altında, bozulma az'],
    ],
    procedure: [
      'Osiloskop ekle: CH1’i IN+ ucuna, CH2’yi OUT ucuna, GND’yi eksi hatta bağla. Zaman / bölmeyi 2 ms yap; CH1 için V / bölmeyi küçült.',
      'OUT’un ortalama gerilimini ve tepe genliğini oku; kazancı hesapla.',
      'CH2’yi hoparlörün + ucuna al: doğru gerilim kayboldu mu? Genliği yaz.',
      'FG1’i 50 Hz ve 1000 Hz yap; hoparlör genliğini tabloya ekle.',
      'Simülasyon çalışırken FG1 genliğini 0,1 V, sonra 0,3 V yap; OUT’ta tepelerin düzleştiğini gör ve en büyük genliği oku. Bitince genliği 20 mV’a geri al.',
      'C1’i 47 µF yap: 200 Hz’teki ses ne kadar azaldı? Yeni f_c’yi hesapla.',
    ],
    expected: [
      OLCUM,
      ['OUT tepe genliği (200 Hz)', V(lm386(200, 0.02).out, 3), '0,347 V'],
      ['Hoparlör tepe genliği (200 Hz)', V(lm386(200, 0.02).sp, 3), '0,317 V'],
      ['Hoparlör tepe genliği (50 Hz)', V(lm386(50, 0.02).sp, 3), '0,186 V'],
      ['OUT doğru gerilimi', V(4.5), '4,49 V'],
      ['Kırpılma sınırı (0,3 V girişte OUT tepe)', V(3, 1), '3,06 V'],
    ],
    errors: [
      'C1 atlandı → hoparlörden sürekli 0,5 A geçer, bobini yanar ve entegre ısınır → çıkış ile hoparlör arasına kondansatörü koy.',
      'C1 ters takıldı → kondansatör ısınıp şişer → + ucu OUT tarafındadır (orada 4,5 V vardır).',
      'Besleme ayaklarına kondansatör konmadı → gerçek devrede vınlama ya da “motor sesi” duyulur → VS ile GND arasına 100 nF ve 100 µF ekle.',
      'Girişe cep telefonu tam sesle bağlandı → ses bozuk ve cızırtılı → 10 kΩ potansiyometreyle girişi 100 mV’un altına indir.',
      'Genlik 0,3 V iken simülasyon baştan başlatıldı → açılış darbesiyle birleşen sinyal 2 W’ı aşar, hoparlör bobini yanar → genliği 20 mV’a al, “Hoparlörü değiştir”e bas, sonra sesi yavaşça artır.',
    ],
    questions: [
      '0,317 V tepe hoparlör geriliminde çıkış gücü kaç mW’tır?',
      '50 Hz’teki ses neden zayıf? Düzeltmek için ne yaparsın?',
      'Çıkışın 3 V tepe sınırında hoparlöre giden güç yaklaşık kaç mW’tır?',
      'OUT’taki kazanç neden 20 değil yaklaşık 17,4 çıkıyor?',
      'IN− toprağa bağlı. Fark girişi olmasının yararı nedir?',
    ],
    answers: [
      'P = V_tepe²/(2R) = 0,317²/16 ≈ 6,3 mW. Sessiz bir odada duyulur, ama yüksek değildir.',
      'C₁’in 50 Hz’teki empedansı 14,5 Ω’dur, hoparlörün 8 Ω’unu geçer; gerilimin çoğu kondansatörde kalır. C₁’i 1000 µF yapmak f_c’yi 18 Hz’e indirir.',
      '3²/16 ≈ 560 mW; bu, hoparlörün 0,5 W’lık anma gücünü de aşar. Üstünde ses artmaz, yalnız bozulma artar.',
      '8 Ω’luk yük akım çeker ve çıkışın ≈ 1 Ω’luk iç direncinde gerilim düşer; hesapta 18,1 kalır. Geri kalan ≈ %4’lük fark entegrenin kendi kazanç kaybıdır.',
      'Sinyal kablosunun iki teline birden binen gürültü fark alınca silinir. Tek uçlu kullanımda bile gürültülü toprağı ayrı telle IN−’ye bağlamak vınlamayı azaltır.',
    ],
    extend: [
      'GAIN uçları arasına 10 µF ekleyip kazancın 200’e çıktığını doğrula.',
      'Girişe potansiyometre ve mikrofon modülü bağlayıp megafon yap.',
      'Pico’nun PWM çıkışını RC süzgeçten geçirip bu yükselteçle çal.',
    ],
  },

  'Kontaktörle motor yol verme (start/stop + termik)': {
    aim: 'Sanayideki start-stop devresini kurmak: kontaktörün yardımcı kontağıyla kendini tutmasını (mühürleme), acil stop ve termik rölenin bobini nasıl düşürdüğünü ölçerek göstermek.',
    safety: [
      'Bu devre 230 V şebekeyle çalışır ve yalnız simülasyonda denenir. Gerçek pano bağlantısını yetkili elektrikçi yapar.',
      'Gerçek panoda çalışmadan önce enerji kesilir, kilitlenir, etiketlenir ve gerilim olmadığı ölçü aletiyle doğrulanır.',
      'Acil stop ve termik röle kontakları her zaman NC (normalde kapalı) bağlanır: kablo koparsa motor çalışmaya devam etmez, durur.',
      'Motorun metal gövdesi koruma iletkenine (PE) bağlanır ve hatta kaçak akım rölesi bulunur.',
    ],
    theory: [
      'Kontaktör büyük bir röledir. Bobini (A1–A2) enerjilenince ana kontakları (L–T) ve yardımcı kontağı (13–14) birlikte kapatır.',
      'Start butonu bobine ilk enerjiyi verir. 13–14 kontağı butona paralel bağlıdır; bobin çekince kendi yolunu kapatır ve buton bırakılsa da çekili kalır. Buna mühürleme denir.',
      'Kumanda akımının yolu seridir: sigorta → termik 95–96 → acil stop 11–12 → start ya da 13–14 → bobin. Zincirin herhangi bir halkası açılırsa bobin düşer.',
      'Elektrik kesilip gelince motor kendiliğinden çalışmaz, çünkü mühür de açılmıştır. Bu, iş güvenliği için istenen davranıştır.',
      'Termik röle akımın ısıtma etkisini taklit eder. Ayar akımının 1,12 katı aşılınca süre t = τ·ln(1/(1 − (1,12·I_r/I)²)) ile bulunur; modelde τ = 240 s’dir. Aşım büyüdükçe süre kısalır.',
    ],
    design: [
      TASARIM,
      ['Yük', '100 W lamba', `Motorun yerine geçer: ${A(LAMBA(100))} (etkin)`],
      ['Termik ayarı', '0,5 A', 'Devrede hazır ayarlıdır; yük akımının biraz üstü. Gerçekte motor etiketindeki akıma ayarlanır'],
      ['F1', 'C6', 'C eğrisi, motor kalkışındaki kısa süreli yüksek akımda açmaz'],
      ['Bobin', '230 V AC', 'Kumanda devresi ana devreyle aynı gerilimde; panolarda 24 V da yaygındır'],
    ],
    procedure: [
      'Simüle Et’e geç: kontaktör bırakık, lamba sönük olmalı.',
      'BTN1’e kısa bas ve bırak. Lambanın yanık kaldığını gör; K1 bobin akımını ve LA1 akımını oku.',
      'S1 acil stopa bas: lamba sönmeli. S1’i çevirip bırak; lamba kendiliğinden yanıyor mu?',
      'Yeniden start ver. F1’i kapatıp aç (elektrik kesintisi): lamba durumunu yaz.',
      '13–14 kontağına giden kabloyu sil ve start’a bas: lamba yalnız ne zaman yanıyor? Kabloyu geri tak.',
      'LA1’e paralel ikinci bir 100 W E27 ampul bağla, start ver ve hızı 10× yap. Termiğin kaç saniyede attığını simülasyon saatinden oku.',
      'Termik attıktan sonra start’a bas; sonra ikinci lambayı çıkar, bir süre bekle, mavi RESET’e bas ve yeniden dene.',
    ],
    expected: [
      OLCUM,
      ['Yük akımı (etkin)', A(LAMBA(100)), '0,434 A'],
      ['Bobin akımı (etkin)', mA(230 / 7050), '32,6 mA'],
      ['İki lambayla yük akımı (etkin)', A(LAMBA(200)), '0,868 A'],
      ['İki lambayla termiğin atma süresi', sn(termikSure(LAMBA(200), 0.5), 0), '127 s'],
      ['Acil stop bırakılınca', 'yük çalışmaz', 'yük çalışmaz'],
    ],
    errors: [
      '13–14 kontağı start butonuna seri bağlandı → motor hiç çalışmaz → yardımcı kontak butona paralel olmalı.',
      'Stop butonu NO (normalde açık) kullanıldı → motor hiç kalkmaz ya da kablo kopunca durdurulamaz → stop ve acil stop her zaman NC.',
      'Termik rölenin 97–98 (NO) kontağı kumandaya bağlandı → devre hiç çalışmaz, termik atınca çalışır → 95–96 (NC) kullan.',
      'Termik, motor akımının çok üstüne ayarlandı → motor yanar ama termik atmaz → etiketteki anma akımına ayarla.',
    ],
    questions: [
      'Mühürleme kontağı olmasaydı operatör ne yapmak zorunda kalırdı? Bu bazı makinelerde neden istenir?',
      'Termik röle ana akımı kendisi neden kesmez?',
      'Sigorta (F1) varken termik röle neden ayrıca gerekir?',
      'Termik attıktan hemen sonra RESET’e basılırsa neden kısa sürede yeniden atabilir?',
      'Motoru iki ayrı yerden çalıştırıp durdurmak için butonlar nasıl bağlanır?',
    ],
    answers: [
      'Start butonuna sürekli basması gerekirdi. Vinç, pres ve matkaplarda “bas-çalış” özellikle istenir: operatör elini çekince makine durur.',
      'Yalnız küçük kumanda kontağı taşır; büyük akımı kesmek için ark söndürme hücreleri olan kontaktör vardır. Termik “dur” der, kontaktör keser.',
      'Sigorta kısa devreye karşıdır; %20–50’lik aşırı yükü çok geç fark eder. Termik tam bu bölgede, motor sargısı ısınmadan devreyi durdurur.',
      'Bimetal hâlâ sıcaktır; ısı birikimi eşiğin hemen altındadır. Soğuması birkaç dakika sürer ve önce aşırı yükün nedeni bulunmalıdır.',
      'Start butonları birbirine paralel, stop butonları birbirine seri bağlanır.',
    ],
    extend: [
      'Termiğin 97–98 kontağına kırmızı arıza lambası, kontaktöre yeşil çalışıyor lambası ekle.',
      'İkinci kontaktör ve karşılıklı kilitleme ile motoru iki yönde döndüren devreyi çiz.',
      'Zaman rölesi ekleyip start’tan 5 saniye sonra ikinci bir yükü devreye al.',
    ],
  },

  'Kaçak akım rölesi testi (MCB + RCD)': {
    aim: 'Kaçak akım rölesinin (RCD) faz ve nötr akımlarını karşılaştırarak 30 mA düzeyindeki kaçağı fark edip devreyi kestiğini, sigortanın ise bunu göremediğini ölçmek.',
    safety: [
      'Bu deney 230 V şebekeyledir ve yalnız simülasyonda yapılır. Gerçek tesisatta faz ile toprak arasına direnç bağlayarak kaçak oluşturma; ölüm tehlikesi vardır.',
      'Gerçek RCD yalnız üzerindeki T (test) butonuyla ya da yetkili kişinin RCD test cihazıyla denenir. T butonuna üretici önerisine göre düzenli aralıklarla basılır.',
      'RCD fazdan nötre çarpılmayı algılayamaz; “RCD var” diye enerjili hatta çalışılmaz.',
    ],
    theory: [
      'Sağlam devrede fazdan giden akım nötrden eksiksiz döner. RCD iki teli aynı manyetik halkadan geçirir; akımlar eşitken toplam alan sıfırdır.',
      'Akımın bir kısmı insan ya da nemli gövde üzerinden toprağa kaçarsa dönen akım eksik kalır. Fark anma değerini (I_Δn = 30 mA) bulunca röle iki kutbu birden açar.',
      'Burada BTN1 faz ile toprak arasına R₁ = 6,8 kΩ bağlar: I = 230/6800 ≈ 34 mA.',
      '34 mA, B16 sigorta için önemsizdir; sigorta 16 A’in üstünde ve kısa devrede açar. Bu iki koruma birbirinin yerine geçmez.',
      '30 mA’lik RCD’nin anma kaçağında en geç 300 ms’de açması gerekir; pratikte 20–60 ms’de açar. Genellikle I_Δn’nin yarısından sonra açabilir; simülasyonda sınır 24 mA’dir.',
    ],
    design: [
      TASARIM,
      ['R₁', '6,8 kΩ, 10 W', `${mA(230 / 6800)} kaçak; gücü 230²/6800 = ${num(230 ** 2 / 6800)} W, 10 W’lık direnç gerekir`],
      ['I_Δn', '30 mA', 'İnsan hayatını koruma sınırı; 300 mA yalnız yangına karşıdır'],
      ['F1', 'B16', '2,5 mm² priz hattının aşırı akım koruması'],
    ],
    procedure: [
      'Simüle Et’e geç: lamba yanıyor, RCD kapalı (iletimde) olmalı. LA1 akımını oku.',
      'BTN1’e bas: lamba sönmeli, Q1’in kolu düşmeli. F1’in durumuna bak: attı mı?',
      'Q1’in kolunu kaldırıp lambayı yeniden yak. Bu kez T test butonunu dene.',
      'R1’i 22 kΩ yap, BTN1’e bas ve basılı tut: R1 akımını oku. RCD açıyor mu?',
      'R1’i 10 kΩ ve 8,2 kΩ yap; açan en küçük kaçağı bul.',
      'R1’i 6,8 kΩ’a geri al, Q1’in duyarlılığını 300 mA yap ve BTN1’e bas. Sonucu can güvenliği açısından yorumla.',
    ],
    expected: [
      OLCUM,
      ['Lamba akımı (etkin)', A(LAMBA(60)), '0,261 A'],
      ['Kaçak akım (6,8 kΩ, 300 mA RCD ile sürekli)', mA(230 / 6800), '33,8 mA'],
      ['Açma süresi (34 mA)', 'en çok 300 ms', '51 ms'],
      ['Kaçak akım (22 kΩ)', mA(230 / 22e3), '10,4 mA'],
      ['22 kΩ kaçakta RCD', 'açmaz', 'açmaz'],
    ],
    errors: [
      'Yükün nötrü RCD’nin giriş tarafındaki nötre bağlandı → lamba yanınca RCD hemen açar → faz da nötr de çıkış uçlarından alınmalı.',
      'İki RCD’nin çıkış nötrleri birleştirildi → ikisi de nedensiz açar → her RCD’nin nötr barası ayrı olmalı.',
      'RCD sigorta yerine kullanıldı → kısa devrede açmaz, kablo yanar → her zaman MCB ile birlikte (ya da birleşik RCBO) kullan.',
      'T butonuna basılınca açmıyor → röle mekanik olarak takılmış ya da çıkışta gerilim yok → RCD’yi değiştir, kullanmaya devam etme.',
    ],
    questions: [
      '34 mA kaçakta sigorta neden atmaz?',
      '30 mA insan için neden sınır kabul edilir?',
      'Bir kişi aynı anda faz ve nötre dokunursa RCD onu korur mu?',
      'Eski bir buzdolabı takılınca RCD arada bir açıyor. Bu ne anlatır?',
      'Kaçak 15 mA iken RCD’nin açıp açmayacağı neden kesin söylenemez?',
    ],
    answers: [
      'B16 sigortanın ısıl açması 16 A’in, manyetik açması 48 A’in üstündedir. 0,034 A bunun binde ikisi kadardır.',
      'Yaklaşık 10 mA’den sonra kaslar kasılır ve tel bırakılamaz, 30 mA’in üstünde birkaç yüz milisaniye kalmak kalp ritmini bozabilir. 30 mA’lik RCD bu süre dolmadan keser.',
      'Hayır. Akım bir elden girip ötekinden döner, faz ve nötr eşit kalır. RCD bunu normal bir yük sanır.',
      'Yalıtımı zayıflamış, gövdeye kaçak yapan bir parça (ısıtıcı, kompresör) vardır. RCD’yi iptal etmek değil, cihazı onarmak gerekir.',
      'Üretim payı vardır: 30 mA’lik RCD 15 mA’in altında açmamalı, 30 mA’de mutlaka açmalıdır; arada açabilir de açmayabilir de.',
    ],
    extend: [
      'Duyarlılığı 10 mA yapıp hangi dirençlerde açtığını ölç; banyo devrelerinde neden düşünülür?',
      'Lamba yerine priz ve metal gövdeli bir cihaz modeli kurup koruma iletkeninin (PE) etkisini göster.',
      'Her odaya ayrı RCBO kullanmanın, tek RCD’ye göre üstünlüklerini bir tabloyla karşılaştır.',
    ],
  },

  'Gecikmeli lamba (zaman rölesi)': {
    aim: 'Hazır bir zaman rölesiyle, anahtar kapandıktan birkaç saniye sonra yanan lamba kurmak; rölenin hangi ucunun ne işe yaradığını ve sayacın ne zaman sıfırlandığını görmek.',
    safety: [
      'Bu devrede 230 V vardır ve yalnız uygulamada denenir. Evdeki tesisata, prize ya da lambaya kendi başına dokunma.',
      'Gerçek bağlantıyı elektrikçi yapar: önce sigorta kapatılır, telde gerilim kalmadığı ölçülür.',
    ],
    theory: [
      'Zaman rölesinin içinde bir sayaç ve bir anahtar vardır. A1 ile A2 uçlarına elektrik gelince sayaç çalışmaya başlar.',
      'Süre dolunca anahtar yer değiştirir: 15 numaralı uç artık 16’ya değil 18’e bağlıdır. Lamba 18’e bağlı olduğu için yanar.',
      'S1 açılınca röle beslemesiz kalır, anahtar eski yerine döner ve sayaç sıfırlanır. Yeniden kapatınca baştan sayar.',
      '60 W’lık lambanın akımı güç ÷ gerilim ile bulunur: 60 / 230 ≈ 0,26 A.',
    ],
    procedure: [
      'Simüle Et’e geç ve sıfırla düğmesine bas. Lambanın kaç saniye sonra yandığını simülasyon saatinden oku.',
      'LA1’i seçip akımını yaz.',
      'S1’i aç: lamba hemen mi, gecikmeyle mi sönüyor?',
      'S1’i kapat, 2 saniye sonra aç, hemen yeniden kapat. Sayaç kaldığı yerden mi, baştan mı sayıyor?',
      'KT1’i seçip süreyi 5 s yap ve yeniden ölç.',
      'Lambanın telini 18’den 16’ya al: davranış nasıl değişti?',
      'KT1’in çalışma modunu Aralık yap (tel yine 18’de): lamba şimdi ne zaman yanıp ne zaman sönüyor?',
    ],
    expected: [
      OLCUM,
      ['Lambanın yanma anı (hazır ayar)', '3,00 s', '3,00 s'],
      ['Lambanın yanma anı (5 s ayarı)', '5,00 s', '5,00 s'],
      ['Lamba akımı (etkin)', A(LAMBA(60)), '0,261 A'],
      ['S1 açılınca lamba', 'hemen söner', 'hemen söner'],
    ],
    errors: [
      'Lamba 16 numaralı uca bağlandı → lamba hemen yanar, 3 saniye sonra söner → gecikmeli yanma için 18’i kullan.',
      '15 numaralı uca faz verilmedi → röle “tık” der ama lamba yanmaz → 15 ortak uçtur, faz buraya gelir.',
      'A2 nötre bağlanmadı → rölenin ışığı yanmaz, sayaç hiç başlamaz → A2’yi nötr hattına bağla.',
      'S1 lambayla seri bağlandı, röle sürekli beslendi → anahtarı kapatınca gecikme olmaz → S1, A1 ucundan önce olmalı.',
    ],
    questions: [
      'Lamba 18 yerine 16’ya bağlanırsa ne olur? Bu nerede işe yarar?',
      'Bekleme bitmeden anahtarı kapatıp açarsan süre baştan mı başlar?',
      'Aynı gecikmeyi kondansatörlü merdiven lambasında da yapmıştık. Zaman rölesinin üstünlüğü nedir?',
      'Gecikmeli çalıştırma evde ya da fabrikada nerede kullanılır? Bir örnek ver.',
    ],
    answers: [
      'Lamba elektrik gelir gelmez yanar, süre sonunda söner. Merdiven aydınlatması buna benzer.',
      'Evet. Röle beslemesiz kalınca sayaç sıfırlanır; yeni kapatmada 3 saniyeyi baştan sayar.',
      'Süresi doğrudur ve ayar düğmesinden seçilir; şebeke gerilimindeki büyük lambayı doğrudan açar. Kondansatörlü devre ucuzdur ama süresi kabacadır.',
      'Banyo fanının ışıktan biraz sonra çalışması, fabrikada motorların sırayla kalkıp şebekeyi zorlamaması gibi.',
    ],
    extend: [
      'İkinci bir zaman rölesiyle iki lambayı sırayla yak.',
      'Lamba yerine 230 V kontaktör bobini bağlayıp gecikmeyle motor çalıştır.',
      'Lambayı 16’ya, ikinci lambayı 18’e bağla: biri sönerken öteki yansın.',
    ],
  },

  'Optokuplörle yalıtılmış anahtarlama (4N35)': {
    aim: 'İki devre arasında hiçbir iletken bağlantı olmadan yalnız ışıkla komut aktarmak; akım aktarım oranını (CTR) ölçüp doyum ile aktif çalışma arasındaki farkı görmek.',
    theory: [
      '4N35’in içinde kızılötesi bir LED ile bir fototransistör karşılıklı durur. LED yanınca transistör iletir; aralarında yalnız saydam yalıtkan vardır.',
      'V₁ (5 V) ve V₂ (12 V) devrelerinin toprakları ayrıdır. Bir taraftaki arıza ya da gürültü ötekine geçemez; veri sayfasında yalıtım kilovoltlar düzeyinde verilir.',
      'Giriş akımı: I_F = (5 − 1,24)/330 = 11,4 mA. Fototransistör en çok CTR·I_F akıtabilir; bu parçada CTR ≈ %135.',
      'Yükün istediği akım (12 − 2,1 − 0,1)/2,2 kΩ ≈ 4,5 mA’dir. CTR·I_F bundan çok büyük olduğu için transistör doyuma girer ve V_CE ≈ 0,1 V olur.',
      'R₁ büyütülüp I_F 1 mA’in altına inerse transistör aktif bölgede kalır; yük akımını artık CTR belirler.',
    ],
    design: [
      TASARIM,
      ['R₁', '330 Ω', '11,4 mA; 4N35’in LED’i 60 mA’e dayanır, az akım ömrü uzatır'],
      ['R₂', '2,2 kΩ', `LED akımı ${mA((12 - 2.12 - 0.09) / 2200)}`],
      ['Doyum payı', `${num((1.35 * 11.4) / 4.45)} kat`, 'CTR zamanla düşer; en az 2 kat pay bırakılır'],
    ],
    procedure: [
      'Simüle Et’e geç ve BTN1’e bas: 12 V tarafındaki LED yanmalı.',
      'R1 ve LED1 akımlarını oku; oranını hesapla. Bu, CTR’den neden küçük?',
      'Voltmetreyi U1’in kollektörü ile emiteri arasına bağla, V_CE’yi yaz.',
      'Voltmetreyi V1’in eksisi ile V2’nin eksisi arasına bağla: iki toprak arasında ortak bir nokta var mı?',
      'R1’i 1 kΩ, 4,7 kΩ ve 10 kΩ yap; her birinde I_F ve LED akımını yaz.',
      'Tablodan I_LED/I_F oranını hesapla: hangi satırda gerçek CTR’yi ölçüyorsun?',
    ],
    expected: [
      OLCUM,
      ['Giriş akımı I_F', mA((5 - 1.24) / 330), '11,4 mA'],
      ['LED akımı', mA((12 - 2.12 - 0.09) / 2200, 2), '4,45 mA'],
      ['V_CE (doyum)', '0,3 V’un altında', '0,089 V'],
      ['Giriş akımı (R1 = 4,7 kΩ)', mA((5 - 1.1) / 4700, 2), '0,828 mA'],
      ['LED akımı (R1 = 4,7 kΩ)', mA(1.35 * ((5 - 1.1) / 4700), 2), '1,12 mA'],
    ],
    errors: [
      'İki tarafın eksileri birbirine bağlandı → devre çalışır ama yalıtım ortadan kalkar → toprakları kesinlikle ayrı tut.',
      'Giriş LED’i ters bağlandı → çıkış hiç iletmez; 6 V’tan büyük ters gerilim LED’i bozar → anot R1 tarafında, katot eksi hatta.',
      'R1 çok büyük seçildi → çıkış LED’i sönük yanar, V_CE birkaç volta çıkar → I_F’yi en az 5 mA yap.',
      'Çıkış tarafında kollektör ile emiter yer değiştirdi → akım çok küçük kalır → kollektör R2 tarafına, emiter V2’nin eksisine.',
    ],
    questions: [
      'Butonla LED arasında tel yok. Bilgi nasıl geçiyor?',
      'Baz ucu (6. bacak) neden boş bırakılmış?',
      'CTR 10 yıl sonra yarıya inerse (%67) devre yine çalışır mı?',
      'Mikrodenetleyiciyle 230 V’luk bir devreyi denetlerken optokuplör neden zorunlu gibidir?',
      'Saniyede 1 milyon darbe aktarmak için 4N35 uygun mudur?',
    ],
    answers: [
      'Elektrik sinyali LED’de kızılötesi ışığa, ışık fototransistörde yeniden akıma dönüşür. Aradaki yalıtkan yalnız ışığı geçirir.',
      'Transistörü ışık sürer, baz akımına gerek yoktur. Baz ile emiter arasına büyük bir direnç konursa kapanma hızlanır ama CTR düşer.',
      'Evet: 0,67 × 11,4 = 7,6 mA, gereken 4,5 mA’den hâlâ büyüktür. Pay bırakmanın nedeni budur.',
      'Yarı iletken bozulursa şebeke gerilimi karta ve USB üzerinden bilgisayara, oradan insana ulaşabilir. Optokuplör bu yolu fiziksel olarak keser.',
      'Hayır; fototransistörün açılıp kapanması mikrosaniyeler sürer, güvenle on kHz düzeyine kadar kullanılır. Hızlı veri için 6N137 gibi dijital optokuplörler vardır.',
    ],
    extend: [
      'Arduino pininden giriş LED’ini sür, çıkışta 12 V röle anahtarla.',
      'Çıkışı 5 V’a çekip ikinci bir Arduino’ya yalıtılmış seri veri gönder.',
      'Emiter tarafına direnç koyup (emiter çıkışı) sinyalin ters dönmediğini göster.',
    ],
  },

  'UJT gevşemeli osilatör (2N2646)': {
    aim: 'UJT’li gevşemeli osilatörde tepe ve vadi gerilimlerini belirleyip ilk ateşleme ile sonraki periyotların neden farklı olduğunu göstermek; B1 darbesini tetikleme sinyali olarak değerlendirmek.',
    theory: [
      'Ateşleme gerilimi: V_P = η·V_BB + V_D. V_BB, B2–B1 arasındaki gerilimdir; R₂ ve R₃’teki düşüm yüzünden 12 V değil yaklaşık 11,1 V’tur.',
      'V_P’ye ulaşınca emiter–B1 direnci birden düşer (negatif direnç bölgesi). C₁, R₃ = 100 Ω üzerinden boşalır ve B1’de kısa bir darbe oluşur.',
      'Boşalma, emiter akımı vadi akımına inince biter. R₃ büyüdükçe akım erken azalır ve vadi gerilimi yükselir: 47 Ω’da 3,25 V, 100 Ω’da 3,86 V, 220 Ω’da 4,66 V.',
      'İlk dolma sıfırdan başlar: t₀ = R₁C₁·ln(12/(12 − V_P)). Sonrakiler V_V’den başlar: T = R₁C₁·ln((12 − V_V)/(12 − V_P)). Bu yüzden ilk ateşleme daha geç olur.',
      'Ölçülen periyot hesaptan yaklaşık %5 uzundur: tepeye yakın emiter akımı dolmayı yavaşlatır ve boşalmanın kendisi de birkaç milisaniye sürer.',
    ],
    design: [
      TASARIM,
      ['R₁', '47 kΩ', 'Tepe akımından (µA) büyük, vadi akımından (mA) küçük akım verir: salınım koşulu sağlanır'],
      ['C₁', '10 µF', 'Darbe enerjisi ½·C·(V_P² − V_V²) ≈ 0,23 mJ'],
      ['R₃', '100 Ω', 'B1 darbesini ≈ 3,6 V tepeye çıkarır; tristör kapısı için yeterli'],
    ],
    procedure: [
      'Simüle Et’e geçip hemen sıfırla; OSC1’de ilk ateşlemenin anını oku.',
      'Sonraki beş tepeyi işaretle, ortalama periyodu bul. İlk ateşlemeyle oranını hesapla.',
      'CH1’de V_P ve V_V’yi, CH2’de B1 darbesinin tepe değerini oku.',
      'R3’ü 47 Ω ve 220 Ω yap; her birinde V_V, darbe tepesi ve periyodu tabloya yaz.',
      'R3’ü geri al; R1’i 22 kΩ ve 100 kΩ yapıp periyodun R₁ ile orantısını denetle.',
      'Ölçülen V_P’den η’yi geri hesapla: η = (V_P − 0,5 − V_B1)/V_BB. Veri sayfasındaki aralıkla karşılaştır.',
    ],
    expected: [
      OLCUM,
      ['İlk ateşleme anı', sn(ujt(10e-6, 100, 3.86).T0, 3), '0,517 s'],
      ['Tepe gerilimi V_P', V(ujt(10e-6, 100, 3.86).Vp), '7,83 V'],
      ['Sonraki periyotlar', sn(ujt(10e-6, 100, 3.86).T, 3), '0,336 s'],
      ['Vadi gerilimi (R3 = 100 Ω)', '3–4,5 V arası', '3,86 V'],
      ['B1 darbesinin tepesi', 'V_P’nin altında', '3,57 V'],
    ],
    errors: [
      'R1 birkaç kΩ seçildi → UJT ilk ateşlemeden sonra açık kalır, dalga düzleşir → R1 akımını vadi akımının altında tut.',
      'R3 atlanıp B1 doğrudan eksi hatta bağlandı → darbe görülmez, boşalma akımı UJT’yi zorlar → en az 22–47 Ω koy.',
      'Osiloskop zaman / bölmesi çok büyük → B1 darbesi görünmez → tek darbeye yakınlaşmak için 1–5 ms’ye indir ve hızı düşür.',
      'C1 elektrolitiği büyük toleranslı (±%20) → periyot hesapla uyuşmaz → kesin zamanlama için film kondansatör ve daha büyük R1 kullan.',
    ],
    questions: [
      'İlk ateşleme neden sonraki periyotlardan yaklaşık 1,5 kat uzundur?',
      'R₃ büyüyünce periyot neden kısalıyor?',
      'Frekansı 1 kHz yapmak için R₁ aynı kalırsa C₁ yaklaşık kaç olmalı?',
      'Bu devre bir tristörü şebekeyle eşzamanlı tetiklemekte kullanılırdı. Eşzamanlılık nasıl sağlanırdı?',
      'Aynı işi bugün neden çoğunlukla 555 ya da mikrodenetleyici yapıyor?',
    ],
    answers: [
      'İlkinde kondansatör 0 V’tan, sonrakilerde 3,86 V’tan başlar. Oran: ln(12/4,17)/ln(8,14/4,17) = 1,06/0,67 ≈ 1,6.',
      'Vadi gerilimi yükselir; kondansatör daha az boşalır, yeniden tepeye çıkması daha az zaman alır.',
      `T, C₁ ile orantılıdır: 10 µF·(1 ms/336 ms) ≈ ${num((10 / 336) * 1e3, 0)} nF; standart 33 nF ile yaklaşık 0,9 kHz.`,
      'UJT, doğrultulmuş ama süzülmemiş şebekeden zenerle beslenir. Her sıfır geçişinde besleme de sıfırlandığı için kondansatör her yarım dalgada baştan dolar.',
      'UJT üretimi azalmıştır, η parçadan parçaya değişir (yaklaşık 0,56–0,75). 555’in eşikleri dirençlerle sabitlenmiştir ve bulunması kolaydır.',
    ],
    extend: [
      'R1’e seri 100 kΩ potansiyometre koyup frekans aralığını ölç.',
      'B1 darbesiyle bir tristör tetikleyip DC yükü mandalla.',
      'C1’i sabit akımla (PNP transistör) doldurup testere dişinin doğrusallığını karşılaştır.',
    ],
  },

  'Ürünleşmiş USB-C gösterge modülü': {
    aim: 'Basit bir “LED + direnç” devresini satılabilir bir ürüne dönüştüren parçaların (USB-C girişi, sıfırlanabilir sigorta, anahtar, Schottky diyot) elektriksel bedelini gerilim bütçesiyle hesaplayıp ölçmek.',
    theory: [
      'Seri devrede akım her yerde aynıdır; 5 V’luk giriş parçalar arasında paylaşılır: V = V_sigorta + V_anahtar + V_D + V_R + V_LED.',
      'Polyfuse, soğukken küçük (≈ 0,6 Ω) bir dirençtir. Akım 0,5 A’lik tutma değerini belirgin aşarsa ısınır, direnci binlerce kat artar ve devreyi korur; arıza gidince soğuyup kendini toparlar.',
      'Schottky diyot ters gerilimde akımı keser. Bu akımda yalnız 0,27 V düşürür; sıradan 1N4007 yaklaşık 0,6 V düşürür ve LED akımını 9,5 mA’e indirir.',
      'Mavi LED’e ≈ 3 V gidince dirence 1,75 V kalır: I = 1,75/150 ≈ 11,7 mA. Pay küçük olduğu için LED’in gerilimindeki değişiklik akımı kolayca oynatır.',
    ],
    design: [
      TASARIM,
      ['R₁', '150 Ω', `(5 − 0,27 − 2,97 − 0,01)/150 ≈ ${mA((5 - 0.272 - 2.972 - 0.009) / 150)}`],
      ['D₁', 'Schottky', 'Düşük düşüm; 5 V’luk dar bütçede LED’e yer bırakır'],
      ['F₁', '0,5 A', 'USB portunun en az 500 mA verebildiği düşünülerek; normal akımın 40 katı'],
      ['S₁', 'rocker', 'Kullanıcı fişi çekmeden kapatabilsin'],
    ],
    procedure: [
      'Simüle Et’e geç; LED1 akımını oku.',
      'F1, S1, D1, R1 ve LED1’i sırayla seçip üzerlerindeki gerilimi yaz. Toplam 5 V ediyor mu?',
      'R1’in gücünü oku; 0,25 W’lık sınırın yüzde kaçı?',
      'LED’i kırmızı yap: akım ne oldu? Aynı parlaklık için R1’i kaça çıkarmalısın?',
      'D1’i silip yerine 1N4007 tak: LED akımı ne kadar düştü?',
      'LED1’in iki ucunu geçici olarak telle birleştir: akım kaç mA? F1 açar mı? Teli sil.',
      'Malzeme listesini (BOM) aç; prototipe göre eklenen parçaların maliyetini topla.',
    ],
    expected: [
      OLCUM,
      ['LED akımı', mA((5 - 0.272 - 2.972 - 0.009) / 150), '11,6 mA'],
      ['Schottky gerilimi', V(0.35 + 1.4 * 0.02585 * log(0.01165 / 0.1), 3), '0,272 V'],
      ['R1 gerilimi', V(5 - 0.272 - 2.972 - 0.009, 2), '1,75 V'],
      ['R1 gücü', `${num(150 * 11.65e-3 ** 2 * 1e3)} mW`, '20,3 mW'],
      ['LED akımı (kırmızı LED)', mA((5 - 0.284 - 1.897 - 0.014) / 150), '18,7 mA'],
    ],
    errors: [
      'Schottky ters takıldı → modül hiç çalışmaz → bant (katot) LED tarafına bakmalı.',
      'LED rengi değiştirildi ama direnç aynı bırakıldı → kırmızı LED’de akım 11,6’dan 18,7 mA’e çıkar, parlaklık seriden seriye tutmaz → her renk için R1’i yeniden hesapla.',
      'USB-C girişinde CC dirençleri (5,1 kΩ) unutuldu → C’den C’ye kabloda modül hiç enerji almaz, A’dan C’ye kabloda çalışır → CC1 ve CC2’yi ayrı 5,1 kΩ ile GND’ye bağla.',
      'Sigorta tutma akımı normal akıma çok yakın seçildi → sıcak havada kendiliğinden açar → en az 2 kat pay bırak.',
    ],
    questions: [
      'LED uçları kısa devre olursa sigorta açar mı? Akımı hesapla.',
      'Sigorta o zaman hangi arızaya karşı konmuştur?',
      'Ürünün verimi yüzde kaçtır (LED gücü / giriş gücü)?',
      'Ters akım koruması bu modülde neden Schottky ile yapılıyor? MOSFET’le yapmanın yararı ne olurdu?',
      '1000 adet üretimde R₁’in %5 toleransı LED akımını ne kadar değiştirir?',
    ],
    answers: [
      'Açmaz: I = (5 − 0,3)/150 ≈ 31 mA, 0,5 A’in çok altındadır. Direnç bu arızayı zaten sınırlar.',
      'R₁’den önceki kısa devrelere: konnektör, anahtar ya da kart yolu eksiye değerse amperler akar ve polyfuse portu korur.',
      `P_LED = 2,97 V × 11,65 mA = 34,6 mW, giriş 5 × 11,65 = 58,3 mW; verim ≈ ${yuzde(2.97 / 5, 0)}. Kalanı direnç ve diyotta ısıya döner.`,
      'Ucuz ve tek parçadır, 0,27 V’luk kayıp bu akımda önemsizdir. MOSFET’li çözümde düşüm milivolta iner; akımın amper düzeyinde olduğu ürünlerde ısıyı ve kaybı azaltır.',
      'Akım yaklaşık aynı oranda değişir: 11,1–12,3 mA. Gözle fark edilmez; LED’lerin kendi gerilim farkları bundan daha etkilidir.',
    ],
    extend: [
      'Gösterge LED’ine ek olarak bir de şarjlı Li-ion pil ve TP4056 modülü ekleyip taşınabilir sürümü tasarla.',
      'Kart tasarımı bölümünde modülün PCB’sini çiz; USB-C’yi kenara, LED’i görünür yüze yerleştir.',
      'R1 yerine sabit akım kaynağı kullanıp 4,5–5,5 V aralığında parlaklığın değişmediğini göster.',
    ],
  },
};

export default {
  ...ANALOG_1,
  ...ANALOG_2,
  ...ARDUINO_1,
  ...ARDUINO_2,
  ...ESP_1,
  ...ESP_2,
  ...YENI,
};
