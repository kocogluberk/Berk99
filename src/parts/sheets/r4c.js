// Ayrıntılı teknik bilgi kartı içerikleri (r4c). Biçim: ./index.js başındaki açıklama.
export const MORE = {
  ds18b20: {
    overview: [
      'DS18B20, sıcaklığı doğrudan dijital sayı olarak veren bir termometre entegresidir. Bu parça, entegrenin paslanmaz çelik bir kılıfa reçineyle gömülüp uzun bir kabloya bağlandığı su geçirmez sondadır: akvaryuma, kaynayan suya, toprağa ya da bir borunun üstüne konabilir. Analog sensörlerden (LM35, NTC) farkı, kablo boyunca gerilim kaybı ve gürültünün ölçümü bozmamasıdır; sayı dijital olarak gelir.',
      'Haberleşme 1-Wire (tek tel) protokolüyle yapılır: veri hattı DQ açık-drenaj bir hattır ve boşta 4,7 kΩ pull-up direnciyle HIGH tutulur. Ana denetleyici hattı kısa süre LOW’a çekerek bit gönderir, sensör de hattı LOW’a çekerek cevap verir. Her DS18B20’nin fabrikada yazılmış 64 bit benzersiz kimliği (ROM kodu, aile kodu 0x28) olduğundan aynı pine onlarca sensör bağlanıp tek tek okunabilir.',
      'Çözünürlük 9 – 12 bit arasında seçilir: 12 bitte adım 0,0625 °C, dönüşüm süresi 750 ms; 9 bitte adım 0,5 °C, süre 93,75 ms. Sensör ayrıca VDD’yi bağlamadan, enerjisini veri hattından alarak (parazit besleme) çalışabilir; bu modda dönüşüm sırasında hattın güçlü bir pull-up ile beslenmesi gerekir. Uzun kablolarda normal (3 telli) besleme tercih edilir.',
    ],
    absmax: [
      ['Herhangi bir uç (GND’ye göre)', '−0,5 … +6,0 V'],
      ['Çalışma sıcaklığı', '−55 … +125 °C'],
      ['Depolama sıcaklığı', '−55 … +125 °C'],
      ['Sonda kablosu (PVC)', '≈ +105 °C’ye kadar; sıcak sıvıda yalnız çelik kısım batırılmalı'],
    ],
    elec: [
      ['Besleme gerilimi VDD', 'yerel besleme', '3,0', '—', '5,5', 'V'],
      ['Doğruluk', '−10 … +85 °C', '−0,5', '—', '+0,5', '°C'],
      ['Doğruluk', '−55 … +125 °C', '−2', '—', '+2', '°C'],
      ['Dönüşüm süresi', '12 bit', '—', '—', '750', 'ms'],
      ['Etkin akım', 'dönüşüm sırasında', '—', '1', '1,5', 'mA'],
      ['Bekleme akımı', 'dönüşüm yok', '—', '0,75', '1', 'µA'],
      ['DQ giriş eşiği (HIGH)', 'VDD = 5 V', '2,2', '—', '—', 'V'],
      ['DQ çekme akımı', 'VDQ = 0,4 V', '4', '—', '—', 'mA'],
    ],
    package: [
      ['Sonda kılıfı', 'Paslanmaz çelik, Ø6 × 50 mm'],
      ['Kablo', '~1 m PVC (2 – 3 m sürümleri var), 3 damar'],
      ['Tel renkleri', 'Kırmızı VDD · sarı (bazen beyaz) DQ · siyah GND'],
      ['Çıplak entegre', 'TO-92 (1 GND, 2 DQ, 3 VDD) ya da SO-8'],
    ],
    formulas: [
      { name: 'Ham değerden sıcaklık (12 bit)', expr: 'T = ham / 16  °C', note: 'Ham değer 16 bit ikiye tümleyen sayıdır; negatif sıcaklıklarda üst bitler 1’dir.' },
      { name: 'Çözünürlük adımı', expr: 'LSB = 0,0625 · 2^(12 − n)  °C', note: 'n = 9 … 12 bit: 0,5 / 0,25 / 0,125 / 0,0625 °C.' },
      { name: 'Dönüşüm süresi', expr: 'tconv = 750 ms / 2^(12 − n)', note: '9 bit 93,75 ms; hız gerekiyorsa çözünürlüğü düşür.' },
      { name: 'Fahrenhayt', expr: '°F = °C · 1,8 + 32', note: 'DallasTemperature getTempFByIndex() bunu yapar.' },
    ],
    example: {
      title: 'Sensörden okunan ham baytları sıcaklığa çevirmek',
      given: ['Çözünürlük: 12 bit', 'Birinci okuma (scratchpad bayt 1:0): 0x0191', 'İkinci okuma: 0xFF5E'],
      steps: [
        '0x0191 = 401 (pozitif, üst bit 0). T = 401 / 16 = 25,0625 °C.',
        '0xFF5E’nin üst biti 1: ikiye tümleyen değer 0xFF5E − 65536 = −162.',
        'T = −162 / 16 = −10,125 °C.',
        'Değerler 0,0625 °C’nin tam katlarıdır; bu, 12 bitlik çözünürlüğün göstergesidir.',
      ],
      result: '0x0191 → +25,0625 °C, 0xFF5E → −10,125 °C',
    },
    code: {
      lang: 'cpp',
      title: 'Arduino: DS18B20 okuma (OneWire + DallasTemperature)',
      src: `#include "OneWire.h"
#include "DallasTemperature.h"

// DQ → pin 2, DQ ile 5V arasına 4,7 kΩ pull-up
OneWire oneWire(2);
DallasTemperature sensors(&oneWire);

void setup() {
  Serial.begin(9600);
  sensors.begin();
  Serial.print("Sensor sayisi: ");
  Serial.println(sensors.getDeviceCount());
}

void loop() {
  sensors.requestTemperatures();          // 12 bitte ~750 ms sürer
  float t = sensors.getTempCByIndex(0);
  if (t == DEVICE_DISCONNECTED_C) {
    Serial.println("Sensor yok (pull-up?)");
  } else {
    Serial.print(t);
    Serial.println(" C");
  }
  delay(1000);
}`,
    },
    test: [
      'Kabloyu devreden ayır; multimetreyi diyot kademesine al: GND (siyah) ile DQ (sarı) ve VDD (kırmızı) arasında kısa devre (0 Ω) olmamalı.',
      'Beslemeyi ve 4,7 kΩ pull-up’ı bağla; DQ ile GND arası gerilim boşta VDD’ye yakın (≈ 5 V) olmalı. 0 V ise kablo kısa ya da teller yer değiştirmiş.',
      'Basit bir çizimle getDeviceCount() oku: 1 değilse bağlantı ya da pull-up hatalı.',
      'Sondayı buzlu suya batır: okuma birkaç saniyede 0 … +0,5 °C’ye inmeli; kaynayan suda ~100 °C’yi göstermeli.',
    ],
    trouble: [
      ['Okuma hep −127 °C', 'Sensör hiç cevap vermiyor: DQ–VDD arası 4,7 kΩ pull-up eksik, DQ yanlış pine bağlı ya da tel renkleri farklı (bazı sondalarda beyaz/mavi veri teli).'],
      ['Okuma hep 85 °C', 'Açılış değeri okunuyor: requestTemperatures() çağrılmadan ya da dönüşüm bitmeden okundu; parazit beslemede pull-up dönüşüm akımını karşılamıyor olabilir.'],
      ['Döngü çok yavaş', 'requestTemperatures() 12 bitte 750 ms bekletir. setWaitForConversion(false) ile bekleme kaldırılıp başka iş yapılabilir ya da çözünürlük düşürülür.'],
      ['Birden çok sensörde sıralar karışıyor', 'getTempCByIndex sırası ROM kodlarına bağlıdır, kablo sırasına değil. Her sensörü tek tek bağlayıp adresini kaydet, adresle oku.'],
      ['Uzun kabloda ara sıra hatalı değer', 'Kablo kapasitesi kenarları yavaşlatır: pull-up’ı 2,2 kΩ’a düşür, burgulu çift kablo kullan, yıldız yerine tek hat (daisy chain) topolojisi kur.'],
    ],
    equiv: [
      ['DS18B20 (TO-92)', 'Aynı entegre çıplak kılıfta; kart üstü ve hava sıcaklığı ölçümü için.'],
      ['LM35 / TMP36', 'Analog çıkışlı, kütüphane gerektirmez; uzun kabloda gürültü ve gerilim düşümü ölçümü bozar.'],
      ['DHT22 / SHT31', 'Nem de ölçer; su içine konamaz.'],
      ['PT100 + MAX31865', '−200 … +850 °C, daha yüksek doğruluk ve aralık; daha pahalı.'],
    ],
    sim: 'Simülatör sıcaklığı özellik panelindeki değerden alır ve seçilen çözünürlüğe (setResolution, varsayılan 12 bit) yuvarlar. 1-Wire bit zamanlaması yerine hattın elektriksel durumu denetlenir: kartın pini girişe alınır ve DQ ağı dış pull-up ile 0,6·VCC’nin üstünde değilse sensör yok sayılır (getDeviceCount 0, okuma −127). requestTemperatures dönüşüm süresi kadar bekletir; ilk istekten önce 85 °C döner. Aynı hattaki birden çok sensör devreye eklenme sırasıyla dizinlenir. ROM araması/adresle okuma, parazit besleme, alarm eşikleri ve kablo kapasitesi modellenmez.',
  },
  max6675: {
    overview: [
      'MAX6675, K tipi termokuplu doğrudan mikrodenetleyiciye bağlamak için yapılmış bir dönüştürücüdür. Termokupl iki farklı metalin (kromel ve alümel) birleşiminden oluşur ve sıcak uç ile soğuk uç arasındaki farkla orantılı, derece başına yalnızca ≈ 41 µV’luk bir gerilim üretir. Bu kadar küçük bir sinyali Arduino’nun ADC’siyle ölçmek mümkün değildir; MAX6675 sinyali yükseltir, sayısallaştırır ve sonucu 0,25 °C adımla verir.',
      'Termokupl gerilimi yalnız sıcaklık farkını gösterdiği için, entegre kendi sıcaklığını (soğuk uç, klemensin bulunduğu yer) dahili bir diyotla ölçer ve sonuca ekler; buna soğuk uç dengelemesi denir. Sonuç 16 bitlik bir kelimeyle okunur: D14 … D3 sıcaklık, D2 ise termokupl bağlı değilse 1 olan “açık devre” bitidir. Arayüz salt okunur SPI’dir: CS LOW yapılır, SCK ile 16 bit SO’dan okunur, CS HIGH’a dönünce yeni dönüşüm başlar.',
      'Ölçüm aralığı 0 … 1023,75 °C’dir; negatif sıcaklık ölçülemez. Dönüşüm ~0,17 – 0,22 s sürer, bu yüzden okumalar arasında en az 250 ms beklenmelidir. Fırın, ocak, 3B yazıcı tablası, egzoz ve reflow fırını gibi termistörlerin dayanamayacağı sıcaklıklarda kullanılır. Daha yeni MAX31855 negatif sıcaklık ve daha geniş aralık sunar.',
    ],
    absmax: [
      ['VCC (GND’ye göre)', '−0,3 … +6 V'],
      ['SO, SCK, CS, T+, T− uçları', '−0,3 V … VCC + 0,3 V'],
      ['SO çıkış akımı', '50 mA'],
      ['Çalışma sıcaklığı (entegre)', '−20 … +85 °C'],
      ['Depolama sıcaklığı', '−65 … +150 °C'],
    ],
    elec: [
      ['Besleme gerilimi', '—', '3,0', '3,3', '5,5', 'V'],
      ['Besleme akımı', '—', '—', '0,7', '1,5', 'mA'],
      ['Çözünürlük', '—', '—', '0,25', '—', '°C'],
      ['Ölçüm aralığı', 'termokupl ucu', '0', '—', '1023,75', '°C'],
      ['Dönüşüm süresi', '—', '—', '0,17', '0,22', 's'],
      ['SCK frekansı', '—', '—', '—', '4,3', 'MHz'],
      ['Toplam hata', '0 … 700 °C, VCC = 3,3 V', '≈ −3', '—', '≈ +3', '°C'],
    ],
    package: [
      ['Entegre kılıfı', 'SO-8 (150 mil)'],
      ['Modül', '≈ 25 × 15 mm, 5 pinli başlık + 2’li klemens (+ / −)'],
      ['Termokupl', 'K tipi; M6 vidalı ya da çubuk sonda, fiberglas yalıtımlı tel'],
      ['Tel renkleri (ANSI)', 'Sarı (+) kromel, kırmızı (−) alümel'],
    ],
    formulas: [
      { name: 'Ham kelimeden sıcaklık', expr: 'T = (ham >> 3) · 0,25  °C', note: 'D2 biti (ham & 0x4) 1 ise termokupl açıktır, sonuç geçersizdir (kütüphane NAN döndürür).' },
      { name: 'Termokupl gerilimi (yaklaşık)', expr: 'V ≈ 41 µV/°C · (Tsıcak − Tsoğuk)', note: 'K tipi doğrusal değildir; MAX6675 doğrusallaştırma yapmaz, ±birkaç °C hata buradan gelir.' },
      { name: 'Fahrenhayt', expr: '°F = °C · 1,8 + 32', note: 'readFahrenheit() karşılığı.' },
      { name: 'En yüksek okuma hızı', expr: 'f ≤ 1 / 0,22 s ≈ 4,5 Hz', note: 'Daha sık okumak devam eden dönüşümü yarıda keser.' },
    ],
    example: {
      title: 'SO hattından okunan 16 bitlik kelimeyi çözmek',
      given: ['Okunan kelime: 0x1A48', 'Termokupl takılı'],
      steps: [
        '0x1A48 = 6728. D2 biti: (6728 >> 2) & 1 = 0 → termokupl bağlı, sonuç geçerli.',
        'Sıcaklık alanı: 6728 >> 3 = 841.',
        'T = 841 · 0,25 = 210,25 °C.',
      ],
      result: '0x1A48 → 210,25 °C (açık devre biti 0)',
    },
    code: {
      lang: 'cpp',
      title: 'Arduino: MAX6675 ile fırın sıcaklığı',
      src: `#include "max6675.h"

// MAX6675 tc(SCK, CS, SO)
MAX6675 tc(6, 5, 4);

void setup() {
  Serial.begin(9600);
  delay(500);                 // ilk dönüşüm için bekle
}

void loop() {
  float t = tc.readCelsius();
  if (isnan(t)) {
    Serial.println("Termokupl bagli degil!");
  } else {
    Serial.print("Sicaklik: ");
    Serial.print(t);
    Serial.println(" C");
  }
  delay(300);                 // dönüşüm ~220 ms
}`,
    },
    test: [
      'Termokuplu klemensten sök; uçlar arası direnç birkaç ohm’dan küçük olmalı (uzun sonda ≈ 1 – 10 Ω). Sonsuz okunuyorsa termokupl kopuk.',
      'Modülü besle, termokuplsuz oku: kütüphane NAN (açık devre) döndürmeli. Döndürmüyorsa SO/CS/SCK bağlantılarını kontrol et.',
      'Termokuplu tak, oda sıcaklığında oku: değer oda sıcaklığına ±3 °C yakın olmalı.',
      'Sondayı avucunda ısıt: değer birkaç saniyede yükselmeli; düşüyorsa + ve − telleri ters bağlı.',
    ],
    trouble: [
      ['Hep NAN ya da “bağlı değil”', 'Termokupl klemenste gevşek veya kopuk; SO pini yanlış; CS hattı hiç LOW olmuyor.'],
      ['Isıtınca değer düşüyor', 'Termokuplun + (sarı) ve − (kırmızı) uçları ters bağlı.'],
      ['Değerler 0,25 °C değil çok daha kaba değişiyor / donuk', 'Okumalar 220 ms’den sık yapılıyor; her CS LOW dönüşümü yeniden başlatır. delay(250) ekle.'],
      ['Okuma birkaç derece kayık', 'Soğuk uç dengelemesi modülün sıcaklığını kullanır: modül ısınan bir yere (fırın kapağı) yakın olmamalı. K tipi doğrusal olmadığından yüksek sıcaklıkta birkaç derece hata normaldir.'],
      ['Metal yüzeye değince değer zıplıyor', 'Topraklı metal termokuplu kısa devre ediyor (topraklama döngüsü). Yalıtılmış uçlu sonda kullan.'],
    ],
    equiv: [
      ['MAX31855', '−270 … +1800 °C (termokupl tipine göre), 14 bit, negatif sıcaklık ve kısa devre algılama; yeni tasarımlar için önerilir.'],
      ['MAX31856', 'Her termokupl tipini (J, K, T, E…) destekler, 19 bit ve doğrusallaştırma yapar.'],
      ['PT100 + MAX31865', '−200 … +850 °C, daha doğru; ama sonda daha pahalı ve hassas.'],
      ['DS18B20', '125 °C’ye kadar; fırın için uygun değil ama su/akvaryum için daha doğru ve ucuz.'],
    ],
    sim: 'Simülatör termokupl ucunun sıcaklığını özellik panelinden alır, 0 … 1023,75 °C aralığına sıkıştırıp 0,25 °C adıma aşağı yuvarlar. Kütüphane (MAX6675 tc(SCK, CS, SO)) modülü CS pininden bulur; SO ve SCK de aynı modüle bağlı değilse ya da “termokupl çıkar” seçiliyse readCelsius() NAN döner. Kartın beslemesi 3 V’un altındaysa modül bulunmaz. Soğuk uç hatası, K tipinin doğrusal olmaması, dönüşüm süresi/CS ile kesilmesi, gürültü ve termokuplun ısıl gecikmesi modellenmez.',
  },
  ina219: {
    overview: [
      'INA219, bir devreden geçen akımı, devrenin gerilimini ve gücü aynı anda ölçen I2C çıkışlı bir ölçüm entegresidir. Bu modülde ölçülecek akım kart üstündeki 0,1 Ω’luk hassas şönt dirençten (R100) geçer; INA219 şönt üzerindeki milivoltluk gerilim farkını ve şöntün yük tarafındaki hat (bus) gerilimini 12 bit ADC ile ölçer. Böylece pil, güneş paneli ya da motor gibi bir yükün akımı, gerilimi ve gücü tek modülle izlenir.',
      'Ölçüm yüksek taraftadır (high-side): şönt, kaynağın + ucu ile yük arasına seri bağlanır ve devrenin toprağı kesilmez. Şönt gerilimi için programlanabilir kazanç (PGA) ±40, 80, 160 ya da 320 mV tam ölçek seçtirir; 0,1 Ω’la bu ±0,4 … ±3,2 A’e karşılık gelir. Hat gerilimi aralığı 16 ya da 32 V seçilir, fakat girişlere en çok 26 V uygulanabilir.',
      'Entegrenin içindeki kalibrasyon yazmacı, akım ve güç değerlerini doğrudan amper ve watt cinsinden hesaplar. Adafruit_INA219 kütüphanesi hazır kalibrasyonlar sunar: setCalibration_32V_2A (varsayılan, 0,1 mA çözünürlük), setCalibration_32V_1A ve setCalibration_16V_400mA (küçük akımlarda daha ince). Adres köprüleriyle (A0/A1) aynı I2C hattına dört modül bağlanabilir.',
    ],
    absmax: [
      ['Besleme VS', '6 V'],
      ['VIN+ / VIN− ortak mod', '−0,3 … +26 V'],
      ['Fark girişi (VIN+ − VIN−)', '−26 … +26 V'],
      ['SDA, SCL', '−0,3 … +6 V'],
      ['Uç başına giriş akımı', '±5 mA'],
      ['Jonksiyon sıcaklığı', '150 °C'],
    ],
    elec: [
      ['Besleme gerilimi', '—', '3,0', '—', '5,5', 'V'],
      ['Besleme akımı', 'sürekli ölçüm', '—', '0,7', '1', 'mA'],
      ['Şönt tam ölçek', 'PGA /1 … /8', '±40', '—', '±320', 'mV'],
      ['Şönt gerilimi adımı', '—', '—', '10', '—', 'µV'],
      ['Hat gerilimi ölçümü', 'BRNG = 32 V', '0', '—', '26', 'V'],
      ['Hat gerilimi adımı', '—', '—', '4', '—', 'mV'],
      ['Dönüşüm süresi', '12 bit', '—', '532', '586', 'µs'],
      ['Ölçüm hatası', '25 °C', '—', '±0,2', '±0,5', '%'],
    ],
    package: [
      ['Entegre kılıfı', 'SOT-23-8 ya da SOIC-8'],
      ['Şönt', '0,1 Ω ±%1, 2512 kılıf (R100)'],
      ['Modül', '≈ 25 × 23 mm, 6 pinli başlık + VIN± klemensi'],
      ['I2C adresi', '0x40 (köprüsüz), 0x41, 0x44, 0x45'],
    ],
    formulas: [
      { name: 'Akım', expr: 'I = Vşönt / Rşönt = Vşönt / 0,1 Ω', note: '10 mV şönt gerilimi 100 mA demektir.' },
      { name: 'Kalibrasyon yazmacı', expr: 'Cal = trunc(0,04096 / (Current_LSB · Rşönt))', note: 'Current_LSB ≥ Imax / 32768 seçilir; 0,1 mA ve 0,1 Ω için Cal = 4096.' },
      { name: 'Güç', expr: 'P = I · Vbus   (Power_LSB = 20 · Current_LSB)', note: 'Hat gerilimi şöntün yük tarafından (VIN−) ölçülür.' },
      { name: 'Hat gerilimi yazmacı', expr: 'Vbus = (yazmaç >> 3) · 4 mV', note: 'Alt 3 bit durum bayraklarıdır (CNVR, OVF).' },
      { name: 'Şöntte harcanan güç', expr: 'Pşönt = I² · 0,1 Ω', note: '3,2 A’de ≈ 1 W: şönt ısınır, kısa süreli ölçüm için uygundur.' },
    ],
    example: {
      title: '12 V’luk bir LED şeridin akım ve gücünü ölçmek',
      given: ['Kalibrasyon: 32 V / 2 A (Current_LSB = 0,1 mA, Rşönt = 0,1 Ω)', 'Okunan şönt gerilimi: 25,5 mV', 'Okunan hat gerilimi: 11,97 V'],
      steps: [
        'Kalibrasyon yazmacı: Cal = 0,04096 / (0,0001 · 0,1) = 4096.',
        'Akım: I = 25,5 mV / 0,1 Ω = 255 mA.',
        'Güç: P = 0,255 A · 11,97 V ≈ 3,05 W.',
        'Şöntte düşen gerilim yalnız 25,5 mV’tur; yük neredeyse tam 12 V görür.',
      ],
      result: 'Cal = 4096, I = 255 mA, P ≈ 3,05 W',
    },
    code: {
      lang: 'cpp',
      title: 'Arduino: INA219 ile akım, gerilim ve güç',
      src: `#include "Wire.h"
#include "Adafruit_INA219.h"

Adafruit_INA219 ina219;   // varsayılan adres 0x40

void setup() {
  Serial.begin(9600);
  if (!ina219.begin()) {
    Serial.println("INA219 bulunamadi");
    while (1) delay(10);
  }
  // küçük akımlar için: ina219.setCalibration_16V_400mA();
}

void loop() {
  float sont = ina219.getShuntVoltage_mV();
  float hat = ina219.getBusVoltage_V();
  float akim = ina219.getCurrent_mA();
  float guc = ina219.getPower_mW();
  Serial.print(hat); Serial.print(" V  ");
  Serial.print(akim); Serial.print(" mA  ");
  Serial.print(guc); Serial.print(" mW  sont ");
  Serial.print(sont); Serial.println(" mV");
  delay(500);
}`,
    },
    test: [
      'Beslemesiz modülde VIN+ ile VIN− arasını ölç: ≈ 0,1 Ω (multimetre uç direncini çıkar). Açık devre ise şönt kopmuş.',
      'Modülü 5 V ile besle, I2C tarayıcıyla adresi bul (köprüsüz 0x40).',
      'Kaynak + → VIN+, VIN− → yük, yük − → GND bağla. Seri bir ampermetreyle aynı anda ölç: değerler %1 içinde uyuşmalı.',
      'Yükü sök: akım 0 ± 0,2 mA, hat gerilimi kaynağın gerilimi olmalı.',
    ],
    trouble: [
      ['Akım hep 0 ya da gürültü kadar', 'Yük akımı şönt üzerinden geçmiyor: şönt devreye seri değil paralel bağlanmış ya da VIN+/VIN− boşta.'],
      ['Hat gerilimi 0 okunuyor', 'Ölçülen devrenin toprağı INA219 GND’ye bağlı değil. Ortak toprak şart.'],
      ['Akım negatif', 'VIN+ ve VIN− ters: akım VIN+’dan girip VIN−’den çıkmalı. (Çift yönlü ölçümde negatif değer doğaldır, ör. pil şarjı.)'],
      ['Okuma 3,2 A civarında takılıyor', 'Şönt gerilimi ±320 mV tam ölçeği aştı. Daha büyük akım için şöntü 0,01 Ω ile değiştir ve kalibrasyonu yeniden hesapla.'],
      ['begin() başarısız', 'SDA/SCL karışık, adres köprüsü değişmiş (0x41/0x44/0x45) ya da VCC bağlı değil.'],
    ],
    equiv: [
      ['INA226', '16 bit, 36 V hat gerilimi, daha doğru; aynı kullanım.'],
      ['INA3221', 'Üç kanallı akım/gerilim ölçer (26 V).'],
      ['ACS712', 'Hall etkili, analog çıkış, galvanik yalıtım; küçük akımlarda çok daha kaba.'],
      ['Multimetre (A kademesi)', 'Tek seferlik ölçüm için; sürekli kayıt ve güç hesabı yapmaz.'],
    ],
    sim: 'Şönt, VIN+ ile VIN− arasında gerçek 0,1 Ω’luk bir devre elemanıdır: okunan akım, simülasyonun çözdüğü gerçek akımdan gelir; VIN− ile GND arasına ≈ 320 kΩ hat girişi yükü konur. Kütüphane şönt gerilimini kalibrasyona göre ±320 / ±40 mV’ta doyurur, hat gerilimini 4 mV, şönt gerilimini 10 µV, akımı ve gücü seçilen LSB adımlarına yuvarlar. Adres özellik panelinden seçilir. 26 V üstü, ±320 mV aşımı ve şöntün aşırı ısınması için uyarı verilir. ADC ortalama/örnekleme ayarı, ofset ve kazanç hatası, ölçüm gecikmesi modellenmez.',
  },
  ads1115: {
    overview: [
      'ADS1115, Arduino’nun 10 bitlik dahili ADC’si yetmediğinde kullanılan 16 bitlik hassas bir analog-dijital çeviricidir. Dört analog girişi (A0 – A3) tek uçlu olarak ya da iki çift hâlinde fark ölçümü için kullanılabilir. Sonuç işaretli 16 bit sayıdır; ±4,096 V ölçekte bir adım yalnızca 125 µV’tur (Arduino Uno’da ≈ 4,9 mV).',
      'Entegrenin içinde bir çoğullayıcı (MUX), programlanabilir kazançlı yükselteç (PGA), dahili gerilim referansı ve delta-sigma ADC bulunur. Tam ölçek ±6,144 V’tan ±0,256 V’a kadar seçilir; küçük sinyaller (yük hücresi köprüsü, termokupl, pH sondası) yükselteçle büyütülüp ince adımla ölçülür. Örnekleme hızı 8 – 860 örnek/s arasındadır: yavaş hız daha az gürültü demektir.',
      'Referans dahili olduğundan ölçüm, Arduino’daki gibi besleme gerilimine bağlı değildir. Ancak hiçbir kazançta giriş VDD + 0,3 V’u aşamaz: ±6,144 V ölçek 5 V beslemede 5,3 V’tan büyük gerilim ölçmeyi sağlamaz. I2C adresi ADDR ucunun bağlandığı hatla seçilir (GND, VDD, SDA, SCL → 0x48 – 0x4B); aynı hatta dört ADS1115 ile 16 kanal elde edilir.',
    ],
    absmax: [
      ['VDD (GND’ye göre)', '−0,3 … +7 V'],
      ['Analog girişler', 'GND − 0,3 V … VDD + 0,3 V'],
      ['Analog giriş akımı (anlık)', '±100 mA; sürekli ±10 mA'],
      ['SDA, SCL, ADDR, ALRT', 'GND − 0,3 … +5,5 V'],
      ['Jonksiyon sıcaklığı', '150 °C'],
    ],
    elec: [
      ['Besleme gerilimi', '—', '2,0', '—', '5,5', 'V'],
      ['Besleme akımı', 'sürekli dönüşüm', '—', '150', '200', 'µA'],
      ['Kapalı modda akım', 'tek atım, bekleme', '—', '0,5', '2', 'µA'],
      ['Örnekleme hızı', 'programlanabilir', '8', '128', '860', 'SPS'],
      ['Örnekleme hızı sapması', '—', '−10', '—', '+10', '%'],
      ['Kazanç hatası', 'FSR ±2,048 V', '—', '0,01', '0,15', '%'],
      ['Ortak mod giriş empedansı', 'FSR ±4,096 V', '—', '≈ 6', '—', 'MΩ'],
      ['Fark giriş empedansı', 'FSR ±0,256 V', '—', '≈ 0,71', '—', 'MΩ'],
    ],
    package: [
      ['Entegre kılıfı', 'X2QFN-10 ya da VSSOP-10 (3 × 3 mm)'],
      ['Modül', '≈ 28 × 18 mm, 10 pinli tek sıra başlık'],
      ['Kart üstü', 'ADDR 10 kΩ ile GND’ye çekili (boşta 0x48), I2C pull-up’ları'],
    ],
    formulas: [
      { name: 'Ölçüm kodu', expr: 'kod = Vgiriş / FSR · 32768', note: '−32768 … +32767; tek uçlu ölçümde pratikte 0 … 32767.' },
      { name: 'Bir adım (LSB)', expr: 'LSB = FSR / 32768', note: '±6,144 V → 187,5 µV, ±4,096 V → 125 µV, ±0,256 V → 7,8125 µV.' },
      { name: 'Koddan gerilim', expr: 'V = kod · FSR / 32768', note: 'Adafruit kütüphanesinde computeVolts(kod).' },
      { name: 'Dönüşüm süresi', expr: 'tconv = 1 / SPS', note: '128 SPS (varsayılan) ≈ 7,8 ms; 860 SPS ≈ 1,2 ms.' },
      { name: 'Adres', expr: 'ADDR → GND 0x48 · VDD 0x49 · SDA 0x4A · SCL 0x4B', note: 'Aynı I2C hattına en çok dört ADS1115.' },
    ],
    example: {
      title: '0 – 5 V sensör çıkışını ±6,144 V ölçekte okumak',
      given: ['Kazanç: GAIN_TWOTHIRDS (FSR = ±6,144 V)', 'Sensör çıkışı: 3,3 V', 'Karşılaştırma: Arduino Uno 10 bit, 5 V referans'],
      steps: [
        'Bir adım: 6,144 V / 32768 = 187,5 µV.',
        'Kod: 3,3 / 6,144 · 32768 = 17600.',
        'Arduino Uno’da bir adım 5 V / 1023 ≈ 4,9 mV: ADS1115 bu ölçekte bile ≈ 26 kat ince.',
        'Kazanç GAIN_ONE (±4,096 V) seçilseydi adım 125 µV olurdu; 3,3 V hâlâ ölçek içinde.',
      ],
      result: '3,3 V → kod 17600, çözünürlük 187,5 µV (GAIN_ONE ile 125 µV)',
    },
    code: {
      lang: 'cpp',
      title: 'Arduino: ADS1115 ile dört kanal okuma',
      src: `#include "Adafruit_ADS1X15.h"

Adafruit_ADS1115 ads;          // ADDR → GND: 0x48

void setup() {
  Serial.begin(9600);
  if (!ads.begin(0x48)) {
    Serial.println("ADS1115 bulunamadi");
    while (1) delay(10);
  }
  ads.setGain(GAIN_ONE);        // ±4,096 V, 1 adım = 125 µV
}

void loop() {
  for (int k = 0; k < 4; k++) {
    int16_t kod = ads.readADC_SingleEnded(k);
    Serial.print("A"); Serial.print(k); Serial.print(": ");
    Serial.print(ads.computeVolts(kod), 4);
    Serial.print(" V   ");
  }
  Serial.println();
  delay(500);
}`,
    },
    test: [
      'Modülü 5 V ile besle, I2C tarayıcıyla 0x48 (ADDR boşta/GND) adresini gör.',
      'A0’ı GND’ye bağla: kod 0 ± birkaç adım olmalı.',
      'A0’ı bilinen bir gerilime (ör. iki eşit dirençli bölücüyle 2,5 V) bağla; multimetreyle karşılaştır: ±%0,2 içinde uyuşmalı.',
      'ADDR’ı VDD’ye bağlayıp yeniden tara: adres 0x49 olmalı.',
    ],
    trouble: [
      ['Okuma hep 32767 ya da −32768', 'Giriş seçilen tam ölçeği aşıyor: kazancı düşür (GAIN_TWOTHIRDS). Girişin VDD’yi aşmadığını da kontrol et.'],
      ['Değerler çok gürültülü', 'Örnekleme hızını düşür (RATE_ADS1115_8SPS), girişe 100 nF kondansatör koy, kaynak empedansını küçült.'],
      ['Boşta kanal rastgele değer okuyor', 'Bağlı olmayan giriş yüzer; kullanmadığın kanalları GND’ye bağla.'],
      ['Yüksek dirençli kaynakta değer düşük', 'Giriş empedansı (birkaç MΩ, yüksek kazançta 710 kΩ) bölücü gibi yüklenir. Op-amp tamponu ekle.'],
      ['begin() başarısız', 'Adres ADDR bağlantısına uymuyor ya da SDA/SCL ters.'],
    ],
    equiv: [
      ['ADS1015', 'Aynı kılıf ve pinler, 12 bit, 3300 SPS’e kadar hızlı.'],
      ['Arduino dahili ADC', '10 bit, 5 V referansa bağlı; hızlı ve ücretsiz ama kaba.'],
      ['HX711', '24 bit, yalnız yük hücresi köprüsü için (2 kanal, düşük hız).'],
      ['MCP3008', '10 bit, 8 kanal, SPI; hızlı ama düşük çözünürlük.'],
    ],
    sim: 'A0 – A3 uçları devredeki gerçek düğüm gerilimlerini (GND’ye göre) okur; girişler ideal yüksek empedanstır. Kütüphane seçilen kazançla kodu hesaplar, ±32767’de doyurur ve her okumada örnekleme süresi kadar bekletir. Adres ADDR ucunun bağlandığı hattan bulunur (GND/boşta 0x48, VDD 0x49, SDA 0x4A, SCL 0x4B). Girişler GND − 0,3 / VDD + 0,3 V dışına çıkınca uyarı verilir. Giriş empedansı, gürültü, ofset/kazanç hatası, karşılaştırıcı ve ALRT çıkışı modellenmez.',
  },
  mcp4725: {
    overview: [
      'MCP4725, sayıyı gerilime çeviren tek kanallı 12 bitlik bir DAC’tır (dijital-analog çevirici). Arduino’nun analogWrite() komutu gerçek bir analog gerilim değil, PWM kare dalgası üretir; MCP4725 ise OUT ucunda 0 ile VDD arasında 4096 adımlı, düzgün bir DC gerilim verir. Programlanabilir gerilim kaynağı, test sinyali, analog girişli sürücüler için ayar gerilimi gibi işlerde kullanılır.',
      'İçeride direnç dizili (string) bir DAC ve raydan raya çıkış tamponu (op-amp) bulunur; referans besleme gerilimidir. Bu yüzden çıkışın doğruluğu VDD’nin doğruluğuna bağlıdır: 5 V hat dalgalanırsa çıkış da aynı oranda dalgalanır. Yazılan değer istenirse dahili EEPROM’a kaydedilir ve entegre her açıldığında çıkışı bu değerle başlatır.',
      'I2C adresi 0b1100 A2 A1 A0’dır: A2 ve A1 fabrikada sabitlenir (MCP4725A0 → 0x60, A1 → 0x62 …), A0 ucu ise kullanıcıya açıktır ve +1 ekler. Adafruit modülü 0x62 / 0x63, yaygın kırmızı/mavi klon modüller 0x60 / 0x61 adresindedir. Çıkış birkaç mA’i rahat verir ama bir güç kaynağı değildir; yüke güç gerekiyorsa tampon/transistör eklenir.',
    ],
    absmax: [
      ['VDD (GND’ye göre)', '6,5 V'],
      ['Tüm giriş/çıkış uçları', 'VSS − 0,4 V … VDD + 0,4 V'],
      ['Giriş ucu akımı', '±2 mA'],
      ['Çıkış kısa devresi', 'Sürekli (akım sınırlı)'],
      ['Çalışma sıcaklığı', '−40 … +125 °C'],
    ],
    elec: [
      ['Besleme gerilimi', '—', '2,7', '—', '5,5', 'V'],
      ['Besleme akımı', 'normal mod', '—', '210', '400', 'µA'],
      ['Çözünürlük', '—', '—', '12', '—', 'bit'],
      ['INL', '—', '—', '±2', '±14,5', 'LSB'],
      ['DNL', '—', '—', '±0,2', '±0,75', 'LSB'],
      ['Oturma süresi', '1/4 → 3/4 ölçek', '—', '6', '—', 'µs'],
      ['Kısa devre akımı', 'VDD = 5 V', '—', '15', '24', 'mA'],
      ['EEPROM yazma süresi', '—', '—', '25', '50', 'ms'],
    ],
    package: [
      ['Entegre kılıfı', 'SOT-23-6'],
      ['Modül', '≈ 18 × 13 mm, 6 pin (VDD, GND, SCL, SDA, A0, OUT)'],
      ['I2C adresi', '0x60 – 0x67 (sürüme göre); Adafruit 0x62/0x63'],
      ['EEPROM ömrü', '≈ 1 milyon yazma'],
    ],
    formulas: [
      { name: 'Çıkış gerilimi', expr: 'Vout = VDD · D / 4096', note: 'D = 0 … 4095; en büyük çıkış VDD · 4095/4096.' },
      { name: 'Bir adım', expr: 'LSB = VDD / 4096', note: '5 V’ta ≈ 1,22 mV, 3,3 V’ta ≈ 0,81 mV.' },
      { name: 'İstenen gerilim için kod', expr: 'D = round(Vout · 4096 / VDD)', note: 'Sonuç 4095’i geçmemeli.' },
      { name: 'Adres', expr: 'adres = 0x60 + (A2·4 + A1·2 + A0)', note: 'A2/A1 sürüm kodudur (A0, A1, A2, A3 siparişte).' },
    ],
    example: {
      title: '5 V beslemede 1,8 V referans gerilimi üretmek',
      given: ['VDD = 5,000 V', 'İstenen çıkış: 1,8 V'],
      steps: [
        'Kod: D = 1,8 · 4096 / 5 = 1474,56 → 1475.',
        'Gerçek çıkış: 5 · 1475 / 4096 ≈ 1,8005 V.',
        'Bir adım 5 / 4096 ≈ 1,22 mV; hata yarım adımın altında.',
        'Kalıcı olsun istenirse setVoltage(1475, true) ile EEPROM’a yazılır (bir kez).',
      ],
      result: 'D = 1475 → Vout ≈ 1,8005 V',
    },
    code: {
      lang: 'cpp',
      title: 'Arduino: MCP4725 ile üçgen dalga',
      src: `#include "Adafruit_MCP4725.h"

Adafruit_MCP4725 dac;

void setup() {
  Serial.begin(9600);
  if (!dac.begin(0x62)) {        // klon modüller: 0x60
    Serial.println("MCP4725 bulunamadi");
    while (1) delay(10);
  }
}

void loop() {
  // 0 → 4095 → 0: OUT ucunda üçgen dalga (A0'dan analogRead ile izlenebilir)
  for (int d = 0; d < 4096; d += 64) { dac.setVoltage(d, false); delay(2); }
  for (int d = 4095; d >= 0; d -= 64) { dac.setVoltage(d, false); delay(2); }
  Serial.println(analogRead(A0));
}`,
    },
    test: [
      'Modülü 5 V ile besle, I2C tarayıcıyla adresi bul (0x60 – 0x63).',
      'setVoltage(2048, false) yaz: OUT–GND arası VDD/2 ± 10 mV olmalı.',
      'setVoltage(0) ve setVoltage(4095) ile uçları dene: ≈ 0 V ve ≈ VDD olmalı.',
      'Çıkışa 1 kΩ yük bağla: gerilim birkaç mV’tan fazla düşmemeli.',
    ],
    trouble: [
      ['begin() başarısız', 'Adres yanlış: Adafruit 0x62, klon modüller çoğunlukla 0x60. A0 VDD’ye bağlıysa +1.'],
      ['Çıkış besleme ile birlikte dalgalanıyor', 'Referans VDD’dir; temiz ve kararlı bir 5 V (ya da ayrı bir regülatör) kullan.'],
      ['Açılışta çıkış beklenmedik bir değerde', 'EEPROM’da daha önce kaydedilmiş değer yükleniyor: setVoltage(değer, true) ile istediğin açılış değerini yaz.'],
      ['Yük bağlayınca gerilim çöküyor', 'Çıkış birkaç mA için tasarlandı; kısa devre akımı ≤ 24 mA. Op-amp tampon ya da transistör ekle.'],
    ],
    equiv: [
      ['MCP4728', 'Dört kanallı 12 bit DAC, dahili 2,048 V referans seçeneği.'],
      ['ESP32 dahili DAC', '8 bit, iki kanal (GPIO25/26); ek parça gerekmez ama kaba.'],
      ['PWM + RC süzgeç', 'Ucuz; ama dalgalanma (ripple) ve yavaş oturma var.'],
      ['DAC8571 / AD5693', '16 bit hassas DAC’lar; daha pahalı.'],
    ],
    sim: 'OUT ucu, VDD’ye oranlı gerçek bir gerilim kaynağı gibi sürülür: Vout = kod/4096 · (VDD − GND), ≈ 1 Ω çıkış direnci ve kısa devrede ≈ 24 mA’e yumuşak akım sınırı. setVoltage() kodu hemen günceller ve devre yeniden çözülür; true ile çağrılınca değer EEPROM özelliğine yazılır (≈ 25 ms bekletir) ve açılışta bu değerden başlanır. Adres, seçilen taban adres + A0 ucu VDD’ye bağlıysa 1’dir. INL/DNL, oturma süresi, güç kesme modları ve çıkış gürültüsü modellenmez.',
  },
  vl53l0x: {
    overview: [
      'VL53L0X, ST’nin uçuş süresi (Time-of-Flight, ToF) prensibiyle çalışan lazer mesafe sensörüdür. 940 nm dalga boyunda göze zararsız (Sınıf 1) bir VCSEL lazerden kısa darbeler gönderir, hedeften yansıyıp dönen fotonları tek foton algılayıcı (SPAD) dizisiyle yakalar ve gidiş-dönüş süresini ölçer. Işık 1 m’yi gidip gelmek için yalnızca ≈ 6,7 ns harcadığından ölçüm, entegre içindeki özel zamanlama devreleriyle yapılır.',
      'Ultrasonik HC-SR04’e göre ışını çok dardır (25°), ölçüm hedefin rengine ve yüzey yapısına daha az bağlıdır, yumuşak kumaş ve eğik yüzeylerde ses kadar sorun çıkarmaz. Varsayılan ayarla 30 – 1200 mm, uzun menzil ayarıyla (düşük sinyal eşiği, uzun lazer darbesi) ≈ 2 m ölçer. Güneş ışığı ve camın arkası menzili kısaltır.',
      'Entegre 2,6 – 3,5 V ile çalışır; GY-530 gibi modüllerde 2,8 V regülatör ve seviye uyumlu pull-up’lar olduğundan 3,3 – 5 V kartlara doğrudan bağlanır. Adres her açılışta 0x29’dur; aynı hatta birden çok sensör kullanmak için XSHUT uçlarıyla sırayla açılıp setAddress() ile farklı adres verilir. Pololu VL53L0X kütüphanesi basit bir API sunar: init(), readRangeSingleMillimeters(), startContinuous().',
    ],
    absmax: [
      ['AVDD (entegre)', '−0,5 … +3,6 V'],
      ['SCL, SDA, XSHUT, GPIO1 (entegre)', '−0,5 … +3,6 V'],
      ['Modül VIN (GY-530)', '≈ 5,5 V (kart üstü regülatör)'],
      ['Çalışma sıcaklığı', '−20 … +70 °C'],
    ],
    elec: [
      ['Besleme (entegre AVDD)', '—', '2,6', '2,8', '3,5', 'V'],
      ['Ölçüm sırasında akım', 'ortalama, 2,8 V', '—', '19', '40', 'mA'],
      ['Donanım bekleme akımı', 'XSHUT LOW', '—', '5', '7', 'µA'],
      ['Ölçüm aralığı', 'varsayılan mod, iç ortam', '30', '—', '1200', 'mm'],
      ['Ölçüm aralığı', 'uzun menzil, karanlık', '—', '—', '2000', 'mm'],
      ['Ölçüm süresi', 'zaman bütçesi', '20', '33', '200', 'ms'],
      ['Doğruluk', '≤ 1,2 m, beyaz hedef', '—', '±3', '±4', '%'],
    ],
    package: [
      ['Entegre kılıfı', 'Optik LGA-12, 4,4 × 2,4 × 1,0 mm'],
      ['Modül (GY-530 / GY-VL53L0XV2)', '≈ 15 × 11 mm, 6 pin'],
      ['Görüş açısı', '25° (konik)'],
      ['Lazer', '940 nm VCSEL, Sınıf 1 (IEC 60825-1)'],
    ],
    formulas: [
      { name: 'Uçuş süresi', expr: 'd = c · t / 2', note: 'c ≈ 3·10⁸ m/s; 1 m için gidiş-dönüş t ≈ 6,7 ns.' },
      { name: 'Işık lekesi çapı', expr: 'D ≈ 2 · d · tan(12,5°)', note: 'Hedef bu daireden küçükse arka plan da ölçüme karışır.' },
      { name: 'Ölçüm hızı', expr: 'f ≈ 1 / zaman bütçesi', note: '33 ms → ≈ 30 ölçüm/s; 200 ms bütçe daha doğru ama yavaş.' },
      { name: 'Geçersiz okuma', expr: 'mesafe ≥ 8190 mm → hedef yok', note: 'Pololu kütüphanesi menzil dışında 8190/8191 döndürür; 65535 iletişim zaman aşımıdır.' },
    ],
    example: {
      title: '1 m uzaktaki bir kutuyu ölçmek: lazer lekesinin boyu',
      given: ['Hedef mesafesi: 1000 mm', 'Görüş açısı: 25° (yarım açı 12,5°)'],
      steps: [
        'Gidiş-dönüş süresi: t = 2 · 1 m / 3·10⁸ m/s ≈ 6,67 ns.',
        'Leke çapı: D = 2 · 1000 · tan(12,5°) ≈ 443 mm.',
        'Kutunun yüzü ~44 cm’den küçükse, arkadaki duvar da yansıtır ve okuma iki mesafenin arasında çıkar.',
      ],
      result: '1 m’de ışın ≈ 44 cm çapında bir alanı görür; küçük hedefler için yakın çalış',
    },
    code: {
      lang: 'cpp',
      title: 'Arduino: VL53L0X ile mesafe (Pololu kütüphanesi)',
      src: `#include "Wire.h"
#include "VL53L0X.h"

VL53L0X sensor;

void setup() {
  Serial.begin(9600);
  Wire.begin();
  sensor.setTimeout(500);
  if (!sensor.init()) {
    Serial.println("VL53L0X bulunamadi");
    while (1) {}
  }
  // uzun menzil (~2 m): sensor.setSignalRateLimit(0.1);
}

void loop() {
  int mm = sensor.readRangeSingleMillimeters();
  if (sensor.timeoutOccurred()) Serial.println("Zaman asimi");
  else if (mm >= 8190) Serial.println("Menzil disi");
  else { Serial.print(mm); Serial.println(" mm"); }
  delay(100);
}`,
    },
    test: [
      'Sensör penceresindeki koruyucu bandı (genellikle sarı) çıkar.',
      'Modülü besle, I2C tarayıcıyla 0x29 adresini gör. Görünmüyorsa XSHUT’un boşta ya da HIGH olduğunu kontrol et.',
      'Elini 10 – 20 cm önüne tut; okuma bir cetvelle ±1 cm içinde olmalı.',
      'Lazer görünmez; telefon kamerasıyla (IR filtresi zayıf ön kamera) bakınca pencerede soluk mor ışık görülebilir.',
    ],
    trouble: [
      ['Hep 8190 okunuyor', 'Hedef menzil dışında ya da çok koyu/eğik; koruyucu bant hâlâ üstünde. Uzun menzil için setSignalRateLimit(0.1) dene.'],
      ['init() başarısız ya da zaman aşımı (65535)', 'SDA/SCL ters, XSHUT LOW’da, besleme 2,6 V’un altında ya da adres daha önce değiştirildi.'],
      ['İki sensör aynı hatta çalışmıyor', 'İkisi de 0x29’da açılır. XSHUT’larla birini kapat, diğerine setAddress(0x30) ver, sonra ikinciyi aç.'],
      ['Değerler dalgalı', 'Zaman bütçesini artır (setMeasurementTimingBudget(200000)) ya da birkaç ölçümün ortalamasını al.'],
      ['Cam arkasında yanlış mesafe', 'Cam lazeri yansıtır (crosstalk); sensörü camın hemen arkasına yapıştır ya da kalibrasyon yap.'],
    ],
    equiv: [
      ['VL53L1X', '4 m’ye kadar, ayarlanabilir görüş alanı (ROI); biraz daha pahalı.'],
      ['HC-SR04 (ultrasonik)', '2 – 400 cm, ucuz; geniş ışın, yumuşak yüzeylerde ve eğik açıda zayıf.'],
      ['Sharp GP2Y0A21', 'Analog IR üçgenleme, 10 – 80 cm; doğrusal olmayan çıkış.'],
      ['TF-Luna / TFmini (LiDAR)', '8 – 12 m, UART; daha büyük ve pahalı.'],
    ],
    sim: 'Mesafe ve hedef varlığı özellik panelinden gelir; kütüphane değeri mm’ye yuvarlayıp verir, varsayılan ayarda 1200 mm, setSignalRateLimit(≤ 0,1) ile 2000 mm üstünde ya da hedef yokken 8190 döndürür. Her okuma zaman bütçesi kadar (varsayılan 33 ms) bekletir. XSHUT ucu kart üstü 10 kΩ ile VIN’e çekilidir; LOW’a çekilince ya da besleme 2,6 V altındaysa sensör bulunmaz (init false, okuma 65535 ve timeoutOccurred). setAddress() adresi değiştirir. Ölçüm gürültüsü, hedef rengi/ortam ışığı etkisi, ışın açısı ve cam yansıması modellenmez.',
  },
  mt3608: {
    overview: [
      'MT3608 modülü, girişindeki gerilimi daha yüksek bir gerilime çeviren anahtarlamalı bir yükseltici (boost) DC-DC dönüştürücüdür. Tek bir Li-ion hücrenin 3,0 – 4,2 V’undan 5 V, 9 V ya da 12 V elde etmek, USB’nin 5 V’undan 12 V’luk LED şerit veya röle beslemek için kullanılır. Çıkış, kart üstündeki çok turlu trimpotla 28 V’a kadar ayarlanır.',
      'Devre bir bobin, MT3608 içindeki güç MOSFET’i, bir Schottky diyot ve çıkış kondansatöründen oluşur. MOSFET 1,2 MHz’de iletime geçince bobin akım depolar; kesime geçince bobin akımı sürdürmek için gerilimini girişin üstüne çıkarır ve enerji diyottan çıkış kondansatörüne aktarılır. Geri besleme ucu (FB) çıkışı bir bölücüyle 0,6 V referansa göre ayarlar.',
      'Enerji korunduğu için yükseltici, çıkış gücünü girişten daha büyük bir akım çekerek sağlar: Iin ≈ Pout / (η · Vin). Bu yüzden zayıf bir pil ya da ince bir kablo, çıkış yüklenince çöker. Yükseltici gerilimi düşüremez: trimpot girişin altına ayarlanırsa çıkış yalnızca girişten diyot düşümü kadar (≈ 0,4 V) eksik olur. Modül ≈ 2 A anahtar akımına kadar kullanılmalıdır (entegrenin iç sınırı 4 A).',
    ],
    absmax: [
      ['Giriş gerilimi (önerilen en yüksek)', '24 V'],
      ['Çıkış gerilimi', '28 V (SW ucu ≈ 30 V)'],
      ['Anahtar akımı (iç sınır)', '4 A tepe; modülde ≈ 2 A sürekli'],
      ['Jonksiyon sıcaklığı', '≈ 150 °C (ısıl kapatma)'],
    ],
    elec: [
      ['Giriş gerilimi', '—', '2', '—', '24', 'V'],
      ['Geri besleme gerilimi', '—', '0,588', '0,6', '0,612', 'V'],
      ['Anahtarlama frekansı', '—', '—', '1,2', '—', 'MHz'],
      ['MOSFET açık direnci', '—', '—', '80', '—', 'mΩ'],
      ['Verim', 'Vin 5 V → 12 V, 200 mA', '—', '≈ 90', '93', '%'],
      ['Boşta akım (modül)', 'yüksüz', '—', '≈ 1 – 2', '—', 'mA'],
    ],
    package: [
      ['Entegre kılıfı', 'SOT-23-6'],
      ['Modül', '≈ 36 × 17 × 14 mm (trimpot dahil)'],
      ['Bobin', '22 µH güç bobini'],
      ['Diyot', 'SS34 Schottky (3 A, 40 V)'],
    ],
    formulas: [
      { name: 'Çıkış ayarı', expr: 'Vout = 0,6 V · (1 + R1 / R2)', note: 'R1 trimpot + sabit direnç; trimpot saat yönünde çoğu modülde çıkışı artırır.' },
      { name: 'Giriş akımı', expr: 'Iin = Vout · Iout / (η · Vin)', note: 'Yükseltme oranı arttıkça giriş akımı büyür.' },
      { name: 'Görev oranı (ideal)', expr: 'D = 1 − Vin / Vout', note: 'Kayıplarla gerçekte biraz daha büyüktür.' },
      { name: 'En büyük çıkış akımı (yaklaşık)', expr: 'Iout,max ≈ Isw · (1 − D) · η', note: 'Isw ≈ 2 A (modül); 3,7 V → 12 V için ≈ 0,5 A.' },
      { name: 'Yükseltmeme durumu', expr: 'Vout ≈ Vin − 0,4 V (Vayar < Vin)', note: 'Bobin + diyot üzerinden doğrudan geçiş.' },
    ],
    example: {
      title: 'Li-ion hücreden 12 V / 150 mA beslemek',
      given: ['Vin = 3,7 V (Li-ion)', 'Vout = 12 V, Iout = 150 mA', 'Verim η ≈ %93'],
      steps: [
        'Çıkış gücü: Pout = 12 · 0,15 = 1,8 W.',
        'Giriş akımı: Iin = 1,8 / (0,93 · 3,7) ≈ 0,52 A.',
        'İdeal görev oranı: D = 1 − 3,7 / 12 ≈ 0,69.',
        'Geri besleme: R2 = 2,2 kΩ ise R1 = (12 / 0,6 − 1) · 2,2 kΩ = 41,8 kΩ (trimpotla ayarlanır).',
      ],
      result: 'Pilden ≈ 0,52 A çekilir; 2 A anahtar sınırının altında, devre güvenle çalışır',
    },
    code: {
      lang: 'cpp',
      title: 'Arduino: MT3608 çıkışını bölücüyle izlemek',
      src: `// VOUT+ → 30 kΩ → A0 → 10 kΩ → GND  (bölme oranı 4)
// 12 V çıkış A0'da 3 V olur; ortak toprak şart
const float ORAN = (30.0 + 10.0) / 10.0;

void setup() {
  Serial.begin(9600);
}

void loop() {
  float vA0 = analogRead(A0) * 5.0 / 1023.0;
  float vout = vA0 * ORAN;
  Serial.print("Cikis: ");
  Serial.print(vout);
  Serial.println(" V");
  if (vout < 11.0) Serial.println("Uyari: cikis dustu (pil zayif / asiri yuk)");
  delay(500);
}`,
    },
    test: [
      'Yük bağlamadan girişe 5 V ver, çıkışı multimetreyle ölç.',
      'Trimpot vidasını yavaşça çevir: çıkış girişin ≈ 0,4 V altından (en düşük) 28 V’a kadar değişmeli. Ters yönde birkaç tur boşta dönebilir (çok turlu trimpot).',
      'İstenen gerilime ayarla, sonra yükü bağla ve çıkışın birkaç yüz mV’tan fazla düşmediğini kontrol et.',
      'Giriş akımını ölç: Iin ≈ Pout / (0,9 · Vin) civarında olmalı; çok büyükse bobin ya da diyot arızalı.',
    ],
    trouble: [
      ['Çıkış girişten 0,4 V düşük ve ayar değişmiyor', 'Trimpot en alt uçta ya da entegre bozuk (çıkış diyot üzerinden geliyor). Trimpotu çıkışı artıran yöne birkaç tur çevir.'],
      ['Yük bağlanınca çıkış çöküyor', 'Giriş kaynağı Iin’i veremiyor ya da 2 A anahtar akımı aşılıyor: daha güçlü pil/kaynak, daha kalın kablo veya daha düşük yük.'],
      ['Modül ısınıyor, ses yapıyor', 'Aşırı yük ya da çok yüksek yükseltme oranı (ör. 3 V → 24 V). Verim oranla düşer.'],
      ['Çıkış ayarlanan değerden yüksek ve kararsız', 'Yüksüz çıkış kondansatörü fazla dalgalanıyor; küçük bir ön yük (10 kΩ) ya da ek elektrolitik kondansatör ekle.'],
    ],
    equiv: [
      ['XL6009', 'Aynı görev, 4 A anahtar, 400 kHz; daha büyük modül, daha yüksek akım.'],
      ['LM2596 (düşürücü)', 'Ters iş: gerilimi düşürür. Çıkış girişten düşükse bu seçilir.'],
      ['XL6019 / SEPIC modül', 'Hem yükseltir hem düşürür (buck-boost); pil 12 V’un hem altına hem üstüne çıkıyorsa.'],
      ['5 V USB yükseltici (FP6291 vb.)', 'Sabit 5 V çıkış, daha az ayar; powerbank devreleri.'],
    ],
    sim: 'Modül, giriş ve çıkış arasında güç dengesiyle çözülür: çıkış hedefi max(ayar, Vin − 0,4 V), ≈ 0,05 Ω iç direnç, giriş akımı = Pout / (0,93 · Vin) + ≈ 1,5 mA boşta akım (doğrudan geçişte en az çıkış akımı kadar). 2 V altında anahtarlama durur, çıkış diyot üzerinden girişi izler. VIN− ve VOUT− içte birleşiktir. Uyarılar: giriş > 24 V, giriş akımı > 2 A, giriş < 2 V ve ayarın girişten düşük olması. Anahtarlama dalgalanması, akım sınırında çıkışın çökmesi, ısınma ve verimin yükle değişmesi modellenmez.',
  },
  tb6612: {
    overview: [
      'TB6612FNG, Toshiba’nın iki DC motoru bağımsız olarak yön ve hız kontrolüyle süren çift H köprülü sürücü entegresidir. Popüler L298N’nin yerine küçük robot arabalarında sıkça kullanılır: transistör yerine MOSFET anahtarlar kullandığı için üzerinde çok daha az gerilim düşer (1 A’de ≈ 0,5 V; L298N’de ≈ 2 V), ısınması az olduğundan soğutucu gerektirmez ve kart çok küçüktür.',
      'Her kanal dört MOSFET’ten oluşan bir H köprüsüdür. IN1 ve IN2 girişleri yönü seçer: IN1 = H, IN2 = L ileri; IN1 = L, IN2 = H geri; ikisi H ise kısa fren (iki motor ucu toprağa), ikisi L ise çıkışlar serbest (motor boşta döner). PWM girişi HIGH iken motor sürülür, LOW iken kısa fren uygulanır; hız bu PWM’in doluluğuyla ayarlanır. STBY ucu LOW iken iki kanal birden kapanır.',
      'Motor beslemesi (VM) 2,5 – 13,5 V, mantık beslemesi (VCC) 2,7 – 5,5 V’tur; mantık girişleri dahili 200 kΩ ile toprağa çekilidir, bu yüzden boşta bırakılan STBY ve PWM LOW sayılır. Kanal başına sürekli 1,2 A (kısa darbelerle 3,2 A) verebilir; ısıl kapatma ve düşük gerilim kesmesi vardır. N20 ve TT gibi küçük motorlar ve küçük bipolar step motorlar için idealdir.',
    ],
    absmax: [
      ['Motor beslemesi VM', '15 V'],
      ['Mantık beslemesi VCC', '6 V'],
      ['Giriş gerilimi (IN, PWM, STBY)', '−0,2 … +6 V'],
      ['Çıkış akımı (kanal başına)', '1,2 A sürekli · 2 A (≤20 ms) · 3,2 A (≤10 ms tek darbe)'],
      ['Güç harcaması', '≈ 0,78 W (kart üstü daha fazla)'],
      ['Çalışma sıcaklığı', '−20 … +85 °C'],
    ],
    elec: [
      ['Motor beslemesi VM', '—', '2,5', '—', '13,5', 'V'],
      ['Mantık beslemesi VCC', '—', '2,7', '—', '5,5', 'V'],
      ['Çalışma akımı (VCC)', 'STBY = H', '—', '1,1', '1,8', 'mA'],
      ['Giriş HIGH eşiği', '—', '0,7·VCC', '—', '—', 'V'],
      ['Giriş LOW eşiği', '—', '—', '—', '0,3·VCC', 'V'],
      ['Dahili çekme direnci', 'IN, PWM, STBY', '—', '200', '—', 'kΩ'],
      ['Doyum gerilimi (üst + alt)', 'Io = 1 A', '—', '0,5', '0,7', 'V'],
      ['PWM frekansı', '—', '—', '—', '100', 'kHz'],
    ],
    package: [
      ['Entegre kılıfı', 'SSOP-24 (0,65 mm aralık)'],
      ['Modül', '≈ 20 × 20 mm, 2 × 8 pin (2,54 mm)'],
      ['Kart üstü', 'VM ve VCC için dekuplaj kondansatörleri'],
    ],
    formulas: [
      { name: 'Ortalama motor gerilimi', expr: 'Vmotor ≈ (VM − I · 0,5 Ω) · doluluk', note: 'PWM LOW iken kısa fren olduğundan hız doluluğa yaklaşık doğrusal.' },
      { name: 'Sürücü kaybı', expr: 'Pkayıp ≈ I² · 0,5 Ω', note: '1 A’de ≈ 0,5 W; L298N’de aynı akımda ≈ 2 W.' },
      { name: 'Kilitlenme (stall) akımı', expr: 'Istall ≈ VM / (Rmotor + 0,5 Ω)', note: '1,2 A’yi aşıyorsa yalnız kısa süre çalıştır.' },
      { name: 'Doğruluk tablosu', expr: 'IN1 IN2 PWM → H L H: ileri · L H H: geri · H H x: fren · L L x: serbest · x x L: fren', note: 'STBY = L iken her durumda çıkışlar kapalı.' },
    ],
    example: {
      title: '7,4 V pakette 0,6 A çeken TT motor: TB6612 ile L298N karşılaştırması',
      given: ['VM = 7,4 V (2S Li-ion)', 'Motor akımı: 0,6 A', 'TB6612: ≈ 0,5 Ω toplam; L298N: ≈ 2 V düşüm'],
      steps: [
        'TB6612 düşümü: 0,6 · 0,5 = 0,3 V → motora 7,1 V kalır.',
        'TB6612 kaybı: 0,6² · 0,5 = 0,18 W (soğutucusuz rahat).',
        'L298N düşümü ≈ 2 V → motora ≈ 5,4 V kalır; kayıp ≈ 2 · 0,6 = 1,2 W.',
      ],
      result: 'TB6612 motora 1,7 V daha fazla gerilim verir ve ≈ 6,7 kat daha az ısınır',
    },
    code: {
      lang: 'cpp',
      title: 'Arduino: TB6612 ile A motoru ileri/geri ve hız',
      src: `const int PWMA = 3, AIN1 = 7, AIN2 = 8, STBY = 9;

void motor(int hiz) {               // −255 … 255
  digitalWrite(AIN1, hiz > 0);
  digitalWrite(AIN2, hiz < 0);
  analogWrite(PWMA, abs(hiz));
}

void setup() {
  pinMode(PWMA, OUTPUT); pinMode(AIN1, OUTPUT);
  pinMode(AIN2, OUTPUT); pinMode(STBY, OUTPUT);
  digitalWrite(STBY, HIGH);         // sürücüyü uyandır
}

void loop() {
  motor(200);  delay(2000);         // ileri
  motor(0);    delay(500);          // serbest
  motor(-120); delay(2000);         // geri, yavaş
}`,
    },
    test: [
      'Beslemeden önce VM–GND ve VCC–GND arasında kısa devre olmadığını ölç.',
      'VCC = 5 V, VM = 6 – 12 V, STBY = HIGH, PWMA = HIGH, AIN1 = HIGH, AIN2 = LOW yap: AO1–AO2 arası ≈ VM olmalı.',
      'AIN1/AIN2’yi ters çevir: gerilim işaret değiştirmeli. İkisini de HIGH yap: ≈ 0 V (fren).',
      'STBY’yi LOW’a çek: çıkışlar yüksek empedansa geçmeli (motor serbest).',
    ],
    trouble: [
      ['Motor hiç dönmüyor', 'STBY boşta ya da LOW (dahili çekme LOW yapar), PWMA boşta (LOW = fren) ya da VCC bağlı değil.'],
      ['Motor tek yönde dönüyor', 'AIN1/AIN2’den biri karttan sürülmüyor; boşta kalan giriş LOW sayılır.'],
      ['Sürücü kesip açılıyor (motor kesik kesik)', 'Isıl kapatma ya da VM çöküyor: motor akımı 1,2 A’i aşıyor veya pil zayıf. VM’e 100 µF kondansatör ekle.'],
      ['Arduino resetleniyor', 'Motor gürültüsü mantık beslemesine karışıyor: motor ve kart beslemesini ayır, ortak toprağı tek noktadan bağla.'],
    ],
    equiv: [
      ['L298N', '2 A’e kadar, 46 V’a kadar; ama ≈ 2 V düşüm ve büyük soğutucu.'],
      ['DRV8833', '2,7 – 10,8 V, 1,5 A; STBY yerine nSLEEP, PWM doğrudan IN uçlarına.'],
      ['L9110S', 'Çok ucuz, 800 mA; koruma özellikleri zayıf.'],
      ['BTS7960', '43 A’lık yüksek akım köprüsü; büyük motorlar için.'],
    ],
    sim: 'Her kanal anahtar başına 0,25 Ω’luk (üst + alt ≈ 0,5 Ω) iletkenliklerle çözülür; IN1/IN2/PWM/STBY seviyeleri karttan ya da düğüm geriliminden (0,6/0,3·VCC eşikleri) okunur, boşta girişler dahili 200 kΩ çekme nedeniyle LOW’dur. PWM doluluğu, PWM fazına göre sürme / kısa fren arasında bölünür. VCC 2,7 V’un altındayken çıkışlar kapalıdır. Uyarılar: VM > 13,5 V, VCC > 5,5 V, çıkış akımı > 1,2 A ve > 3,2 A. Isıl kapatma, ölü zaman, geri EMK’nin gövde diyotlarından akışı ve düşük gerilim kesmesinin histerezisi modellenmez.',
  },
  rcwl0516: {
    overview: [
      'RCWL-0516, ≈ 3,2 GHz’lik bir mikrodalga sinyali yayıp yansımayı dinleyen küçük bir Doppler radar hareket sensörüdür. Hareket eden bir cisimden yansıyan dalganın frekansı, cismin hızıyla orantılı olarak biraz kayar (Doppler etkisi); kart, yayılan ve alınan sinyali karıştırarak bu küçük fark frekansını (birkaç – birkaç on Hz) çıkarır, yükseltir ve eşikler. Hareket algılanınca OUT ucu ≈ 2 s boyunca 3,3 V olur; hareket sürdükçe süre yenilenir.',
      'PIR sensörlerinden farkı, ısıya değil harekete bakmasıdır: sıcak ortamda da çalışır, ince plastik, cam ve ahşap bir kapağın arkasından görebilir. Menzil ≈ 5 – 7 m’dir ve kartın arkası dahil her yöne yayılır; bileşen tarafı en duyarlı yöndür. Bu yüzden duvarın arkasındaki hareket ve titreşen nesneler (fan, perde) yanlış tetiklemeye yol açabilir.',
      'Kart 4 – 28 V ile beslenir; 3V3 ucu kart üstündeki regülatörün çıkışıdır ve küçük devreleri (≤ 100 mA) besleyebilir — besleme girişi değildir. CDS ucuna bir LDR bağlanırsa aydınlıkta algılama kapanır (gece lambası). Kart üstünde boş bırakılmış lehim yerleri vardır: C-TM tutma süresini uzatır, R-GN menzili kısaltır, R-CDS ışık eşiğini ayarlar.',
    ],
    absmax: [
      ['VIN', '≈ 28 V'],
      ['3V3 çıkışından çekilen akım', '≈ 100 mA'],
      ['OUT çıkış akımı', '≈ 100 mA'],
      ['Çalışma sıcaklığı', '≈ −20 … +80 °C'],
    ],
    elec: [
      ['Besleme gerilimi VIN', '—', '4', '5', '28', 'V'],
      ['Boşta akım', 'VIN = 5 V', '—', '≈ 2,8', '—', 'mA'],
      ['Çıkış HIGH', 'hareket var', '—', '3,3', '—', 'V'],
      ['Tutma süresi', 'C-TM boş', '—', '≈ 2', '—', 's'],
      ['Algılama mesafesi', 'insan, açık alan', '5', '—', '7', 'm'],
      ['Yayın frekansı', '—', '—', '≈ 3,18', '—', 'GHz'],
    ],
    package: [
      ['Kart', '≈ 36 × 17 mm, tek yüz bileşen'],
      ['Pinler', '5 pin: 3V3, GND, OUT, VIN, CDS'],
      ['Ana entegre', 'RCWL-9196 (SOP-16), osilatör transistörü MMBR941'],
    ],
    formulas: [
      { name: 'Doppler frekansı', expr: 'fd = 2 · v · f0 / c', note: 'f0 ≈ 3,18 GHz; 1 m/s hareket ≈ 21 Hz.' },
      { name: 'Çıkış', expr: 'OUT = 3,3 V, son hareketten sonra ≈ 2 s', note: 'Yeniden tetiklenebilir: hareket sürdükçe HIGH kalır.' },
      { name: 'CDS kapatma', expr: 'VCDS ≈ LOW → algılama kapalı', note: 'LDR, CDS ile GND arasına: aydınlıkta direnci düşer, CDS LOW olur.' },
    ],
    example: {
      title: 'Yürüyen bir insanın oluşturduğu Doppler frekansı',
      given: ['Yürüme hızı: 1,2 m/s (sensöre doğru)', 'f0 = 3,18 GHz', 'c = 3·10⁸ m/s'],
      steps: [
        'fd = 2 · 1,2 · 3,18·10⁹ / 3·10⁸.',
        'fd ≈ 25,4 Hz: kartın düşük frekanslı yükselteci bu bandı geçirir, eşik aşılır.',
        'Yavaş el hareketi (0,1 m/s) ≈ 2 Hz verir ve genellikle yine algılanır.',
      ],
      result: 'fd ≈ 25 Hz → OUT ≈ 2 s HIGH (hareket sürdükçe uzar)',
    },
    code: {
      lang: 'cpp',
      title: 'Arduino: hareket olunca LED yakma ve sayma',
      src: `const int SENSOR = 7;   // RCWL-0516 OUT (3,3 V HIGH, Uno'da HIGH okunur)
const int LED = 13;
int onceki = LOW;
int sayac = 0;

void setup() {
  Serial.begin(9600);
  pinMode(SENSOR, INPUT);
  pinMode(LED, OUTPUT);
}

void loop() {
  int h = digitalRead(SENSOR);
  digitalWrite(LED, h);
  if (h == HIGH && onceki == LOW) {
    sayac++;
    Serial.print("Hareket! Toplam: ");
    Serial.println(sayac);
  }
  onceki = h;
  delay(50);
}`,
    },
    test: [
      'VIN’e 5 V, GND’ye toprak ver; 3V3 ile GND arası ≈ 3,3 V olmalı (regülatör çalışıyor).',
      'OUT’u multimetreyle izle: sensörün önünde elini salla, OUT ≈ 3,3 V’a çıkmalı.',
      'Hareketsiz bekle: ≈ 2 s sonra OUT 0 V’a dönmeli. Sürekli HIGH ise yakındaki fan/titreşim tetikliyor.',
      'CDS’yi GND’ye bağla: el sallansa bile OUT LOW kalmalı.',
    ],
    trouble: [
      ['Sürekli tetikleniyor', 'Yakında hareketli nesne (fan, perde), kablolar sensörün önünden geçiyor ya da besleme gürültülü. Kabloyu arkadan götür, R-GN ile menzili kısalt.'],
      ['Hiç tetiklenmiyor', 'VIN yerine 3V3 ucuna besleme verilmiş; CDS LOW’a çekilmiş; sensör metal kutunun içinde.'],
      ['Duvarın arkasındaki hareketi görüyor', 'Mikrodalga ince duvar ve kapılardan geçer: sensörü yönlendir ya da arkasına metal folyo koy.'],
      ['ESP32 ile kararsız', 'Wi-Fi yayını yakın frekanslarda gürültü yaratabilir; sensörü antenden birkaç cm uzağa yerleştir.'],
    ],
    equiv: [
      ['HC-SR501 (PIR)', 'Isı yayan canlıları algılar, ayarlı süre/hassasiyet; plastik arkasından görmez.'],
      ['HB100 + yükselteç', '10,5 GHz Doppler; daha yönlü, hız ölçümüne uygun.'],
      ['LD2410 (24 GHz mmWave)', 'Hareketsiz duran insanı da algılar (nefes), UART ile mesafe verir.'],
      ['VL53L0X / HC-SR04', 'Hareket değil mesafe ölçer; dar alan.'],
    ],
    sim: 'Hareket özellik panelinden (çift tık) gelir: hareket varken ve CDS LOW değilken çıkış tetiklenir, son hareketten 2 s sonra LOW’a döner. VIN’den kart üstü 3,3 V regülatör (≈ 0,3 V düşüm, 0,5 Ω) çözülür; OUT bu 3,3 V hattan 100 Ω ile sürülür, CDS 1 MΩ ile 3V3’e çekilidir. Uyarılar: VIN > 28 V ve VIN < 4 V. Gerçek Doppler işlemesi, menzil, yön duyarlılığı, yanlış tetiklemeler ve C-TM/R-GN değişiklikleri modellenmez.',
  },
  yfs201: {
    overview: [
      'YF-S201, su ya da başka düşük viskoziteli sıvıların debisini (L/dk) ve geçen toplam hacmini ölçmek için yapılmış bir akış sensörüdür. Plastik gövdesinde, su akışıyla dönen küçük bir çark (türbin) bulunur; çarkın içine gömülü mıknatıs her turda gövdeye yerleştirilmiş Hall sensörünün önünden geçer ve çıkışta bir kare dalga darbesi oluşur.',
      'Darbe frekansı debiyle orantılıdır: F (Hz) = 7,5 · Q (L/dk). Böylece bir litre su ≈ 450 darbe üretir. Debi, belirli bir sürede (ör. 1 s) sayılan darbelerden; toplam hacim ise bütün darbelerin toplamından hesaplanır. Darbeler hızlı ve kısa olduğundan Arduino’da attachInterrupt ile kesmeyle sayılır; delay’li bir döngüde digitalRead ile sayım darbe kaçırır.',
      'Sensör 1/2" (G1/2) dişli boruya bağlanır; 1 – 30 L/dk aralığında, ±%10 doğrulukla çalışır. Çok düşük debide çark dönmez, çok yüksek debide doğrusal olmayan bölgeye girer. Hassas işler için bilinen bir hacim (ör. 1 L’lik kap) geçirilerek darbe/litre sabiti kalibre edilmelidir. Akıllı su sayacı, sulama, kahve makinesi ve sıvı soğutma devrelerinde kullanılır.',
    ],
    absmax: [
      ['Besleme gerilimi', '≈ 24 V'],
      ['Su basıncı', '≤ 1,75 MPa'],
      ['Sıvı sıcaklığı', '≤ 80 °C'],
      ['Ortam sıcaklığı', '≈ −25 … +80 °C'],
    ],
    elec: [
      ['Besleme gerilimi', '—', '5', '—', '18', 'V'],
      ['Besleme akımı', 'VCC = 5 V', '—', '—', '15', 'mA'],
      ['Çıkış HIGH', 'VCC = 5 V', '4,5', '—', '—', 'V'],
      ['Çıkış LOW', '—', '—', '—', '0,5', 'V'],
      ['Darbe doluluğu', '—', '40', '50', '60', '%'],
      ['Debi aralığı', '—', '1', '—', '30', 'L/dk'],
      ['Darbe frekansı', 'Q = 1 … 30 L/dk', '7,5', '—', '225', 'Hz'],
    ],
    package: [
      ['Gövde', 'Siyah naylon, ≈ 63 × 36 × 35 mm'],
      ['Bağlantı', 'G1/2" dış diş, iki uç'],
      ['Kablo', '3 damar: kırmızı VCC, siyah GND, sarı sinyal'],
      ['Ağırlık', '≈ 43 g'],
    ],
    formulas: [
      { name: 'Debi', expr: 'Q (L/dk) = F (Hz) / 7,5', note: 'F, bir saniyede sayılan darbe sayısıdır.' },
      { name: 'Toplam hacim', expr: 'V (L) = darbe / 450', note: '450 = 7,5 · 60; kalibrasyonla düzeltilir.' },
      { name: 'Kalibrasyon sabiti', expr: 'K = sayılan darbe / gerçek litre', note: 'Bilinen hacim geçirilerek ölçülür; formüllerde 450 yerine K kullanılır.' },
      { name: 'Ölçüm penceresi', expr: 'Q = n · 60 / (450 · T)', note: 'n darbe, T saniyelik pencere; düşük debide pencereyi uzat.' },
    ],
    example: {
      title: 'Sayılan darbelerden debi ve hacim',
      given: ['2 s’lik pencerede sayılan darbe: 150', 'Gün boyu toplam darbe: 3600'],
      steps: [
        'Frekans: F = 150 / 2 = 75 Hz.',
        'Debi: Q = 75 / 7,5 = 10 L/dk.',
        'Toplam hacim: 3600 / 450 = 8 L.',
      ],
      result: 'Q = 10 L/dk, toplam 8 L',
    },
    code: {
      lang: 'cpp',
      title: 'Arduino: kesmeyle debi ve toplam hacim',
      src: `const int SENSOR = 2;            // sarı kablo → pin 2 (INT0)
volatile long darbe = 0;
float toplamL = 0;

void say() { darbe++; }

void setup() {
  Serial.begin(9600);
  pinMode(SENSOR, INPUT);
  attachInterrupt(digitalPinToInterrupt(SENSOR), say, FALLING);
}

void loop() {
  delay(1000);
  noInterrupts(); long n = darbe; darbe = 0; interrupts();
  float debi = n / 7.5;            // L/dk
  toplamL += n / 450.0;
  Serial.print("Debi: "); Serial.print(debi);
  Serial.print(" L/dk  Toplam: "); Serial.print(toplamL, 3);
  Serial.println(" L");
}`,
    },
    test: [
      'Kabloyu bağla (kırmızı 5 V, siyah GND, sarı → multimetre/osiloskop).',
      'Sensörün içine üfle ya da çarkı parmakla döndür: sarı uçta 0 – 5 V arasında değişen darbeler görülmeli.',
      'Bilinen bir hacmi (1 L) geçir ve darbeleri say: ≈ 450 ± %10 olmalı; farkı kalibrasyon sabiti olarak kullan.',
      'Gövdeyi akış okuna göre bağla; ters bağlanınca çark verimsiz döner ve sayım düşer.',
    ],
    trouble: [
      ['Hiç darbe yok', 'Sinyal kesme pini dışında bir pine bağlı (Uno’da yalnız 2 ve 3), besleme yok, akış 1 L/dk’nın altında ya da çark tıkalı.'],
      ['Debi gerçeğin yarısı/iki katı', 'Kesme CHANGE modunda (her darbe iki kez sayılır) ya da formülde 7,5 yerine yanlış sabit; kalibrasyon yap.'],
      ['Sayım zıplıyor', 'Uzun kablo gürültüsü: 10 kΩ pull-up ve 100 nF filtre ekle, kabloyu motor hatlarından uzak tut.'],
      ['ESP32’de pin zarar gördü', 'Sensör 5 V darbe verir: 3,3 V kartlarda gerilim bölücü (10 kΩ / 20 kΩ) kullan.'],
    ],
    equiv: [
      ['YF-S401', 'Küçük boru (≈ 6 mm hortum), 0,3 – 6 L/dk, ≈ 5880 darbe/L.'],
      ['YF-B6 / YF-DN50', 'Pirinç gövde ya da büyük çap; daha yüksek basınç ve debi.'],
      ['Ultrasonik debimetre', 'Hareketli parça yok, daha doğru; çok daha pahalı.'],
      ['FS300A (3/4")', 'Daha büyük boru, 1 – 60 L/dk.'],
    ],
    sim: 'Debi özellik panelinden gelir; çark 1 L/dk’nın altında durur, üstünde F = 7,5·Q Hz’lik %50 doluluklu darbe üretilir (her 0,5 ms’lik adımda faz biriktirilir, darbe sayısı raporda). Çıkış açık kollektör + 10 kΩ iç çekme gibi modellenir: LOW’da 50 Ω ile toprağa çekilir, besleme 3 V altındayken darbe üretilmez. Darbeler attachInterrupt ile sayılabilir. Uyarılar: besleme > 24 V ve < 4,5 V. Basınç düşümü, çarkın ataleti, düşük/yüksek debide doğrusal olmama ve ±%10 üretim sapması modellenmez.',
  },
  pulsesensor: {
    overview: [
      'PulseSensor, parmak ucuna ya da kulak memesine konan, kalp atışlarını ışıkla algılayan küçük bir nabız sensörüdür. Ön yüzdeki yeşil LED dokuyu aydınlatır, hemen yanındaki ışık sensörü (APDS-9008) geri saçılan ışığı ölçer. Kalp her attığında kılcal damarlara dolan kan hacmi artar ve daha çok ışık soğurulur; bu küçük değişime fotopletismografi (PPG) denir.',
      'Arka yüzdeki devre, ışık sensörünün sinyalini süzer ve bir op-amp (MCP6001) ile yükseltir. Çıkış, besleme geriliminin yarısı (VCC/2) çevresinde salınan analog bir dalgadır: her atımda keskin bir yükselme (sistolik tepe), ardından küçük bir çentik ve ikinci küçük tepe (dikrotik çentik, aort kapağının kapanması) görülür. Arduino analog girişle örnekler, dalganın eşik geçişleri arasındaki süreden (IBI) nabız hesaplanır.',
      'Sensör tıbbi cihaz değildir: hareket, ortam ışığı ve parmağın bastırma kuvveti sinyali kolayca bozar. Gerçek projelerde dalga genliği ve taban seviyesi kişiye göre değiştiği için sabit eşik yerine son tepe ve çukurların ortası eşik olarak kullanılır (PulseSensor Playground kütüphanesi bunu yapar). Biyogeri bildirim, egzersiz göstergesi ve seri çizici ile kalp dalgası gösterimi için idealdir.',
    ],
    absmax: [
      ['Besleme gerilimi', '≈ 6 V (APDS-9008 / MCP6001 sınırı)'],
      ['Çıkış ucu', '−0,3 V … VCC + 0,3 V'],
      ['Çalışma sıcaklığı', '≈ −20 … +70 °C'],
    ],
    elec: [
      ['Besleme gerilimi', '—', '3', '—', '5,5', 'V'],
      ['Besleme akımı', 'LED dahil', '—', '≈ 4', '—', 'mA'],
      ['Çıkış taban seviyesi', 'parmak yok/sakin', '—', 'VCC/2', '—', 'V'],
      ['Çıkış genliği', 'parmak ucunda', '—', '≈ 0,3 – 1', '—', 'Vpp'],
      ['Örnekleme önerisi', '—', '—', '500', '—', 'Hz'],
      ['Nabız aralığı', '—', '≈ 40', '—', '≈ 200', 'BPM'],
    ],
    package: [
      ['Kart', 'Ø 16 mm, ≈ 3 mm kalınlık'],
      ['Kablo', '≈ 60 cm, 3 damar: mor S, kırmızı +, siyah −'],
      ['Ön yüz', 'Yeşil LED + ışık sensörü (kalp logolu)'],
    ],
    formulas: [
      { name: 'Nabız', expr: 'BPM = 60000 / IBI (ms)', note: 'IBI: iki atım arası süre; birkaç IBI’nin ortalaması alınır.' },
      { name: 'Dinamik eşik', expr: 'eşik = (tepe + çukur) / 2', note: 'Kişiye ve parmak basıncına uyum sağlar.' },
      { name: 'Analog okuma', expr: 'ADC = V / VCC · 1023', note: 'Taban VCC/2 → ≈ 512.' },
      { name: 'Örnekleme aralığı', expr: 'Ts ≤ 1 / (10 · fnabız)', note: '180 BPM (3 Hz) için en az ≈ 30 Hz; pratikte 2 ms (500 Hz).' },
    ],
    example: {
      title: 'Ardışık tepeler arasındaki süreden nabız',
      given: ['İki atım arası süre (IBI): 800 ms', 'Analog okuma: taban 512, tepe 690'],
      steps: [
        'BPM = 60000 / 800 = 75.',
        'Dinamik eşik = (690 + 512) / 2 = 601: tepeler bu eşiği aşınca atım sayılır.',
        'Gürültüye karşı histerezis: eşiğin ~50 altına inmeden yeni atım sayma.',
      ],
      result: 'Nabız 75 BPM; eşik ≈ 600',
    },
    code: {
      lang: 'cpp',
      title: 'Arduino: eşik geçişleriyle BPM',
      src: `const int SENSOR = A0;
unsigned long sonAtim = 0;
bool ustte = false;

void setup() {
  Serial.begin(9600);
}

void loop() {
  int v = analogRead(SENSOR);          // taban ≈ 512
  if (!ustte && v > 600) {             // yükselen kenar: atım
    ustte = true;
    unsigned long t = millis();
    if (sonAtim > 0) {
      Serial.print("BPM: ");
      Serial.println(60000 / (t - sonAtim));
    }
    sonAtim = t;
  }
  if (ustte && v < 540) ustte = false; // histerezis
  delay(5);
}`,
    },
    test: [
      '+ ucuna 5 V, − ucuna GND ver: ön yüzdeki yeşil LED yanmalı.',
      'Parmak yokken S ucu ≈ VCC/2 (≈ 2,5 V) olmalı.',
      'Parmak ucunu hafifçe sensöre koy; seri çizicide nabızla eş zamanlı tepeler görülmeli.',
      'Ölçülen BPM’i bilekten sayılan nabızla karşılaştır (15 s × 4).',
    ],
    trouble: [
      ['Dalga düz çizgi', 'Parmak çok bastırıyor (kan akışı kesilir) ya da hiç değmiyor; + ve − ters bağlı.'],
      ['BPM iki katı çıkıyor', 'Dikrotik çentik ikinci atım sayılıyor: eşiği yükselt ve histerezis ekle, ya da 250 ms’den kısa IBI’leri at.'],
      ['Okumalar ışıkla değişiyor', 'Ortam ışığı (lamba titreşimi) sensöre giriyor: sensörü parmakla tamamen kapat ya da bant/klips kullan.'],
      ['Sinyal hareketle bozuluyor', 'Kablo ve el hareketi büyük gürültü yapar; ölçüm sırasında hareketsiz kal.'],
    ],
    equiv: [
      ['MAX30102', 'Kırmızı + IR LED, I2C; nabız ve kan oksijeni (SpO2) ölçer.'],
      ['AD8232 (EKG)', 'Elektrotla kalbin elektrik sinyalini ölçer; daha keskin atım zamanı.'],
      ['KY-039', 'IR LED + fototransistör, çok ucuz; sinyali çok zayıf ve gürültülü.'],
    ],
    sim: 'Çıkış, VCC/2 çevresinde sistolik tepe, dikrotik çentik ve ikinci küçük tepeden oluşan sentetik bir PPG dalgasıdır (tepe ≈ 0,67·VCC, ≈ 470 Ω çıkış direnci); nabız (BPM) özellik panelinden gelir ve faz her adımda biriktirilir. Parmak çekilince çıkış VCC/2’de düz kalır. LED besleme varken yanar. Uyarılar: besleme 3 V altı ve 5,5 V üstü. Gerçek kan akışı, hareket ve ortam ışığı gürültüsü, kişiye göre genlik farkı ve nabız değişkenliği modellenmez.',
  },
  mlx90614: {
    overview: [
      'MLX90614, Melexis’in temassız (kızılötesi) termometresidir: cismin yaydığı ısıl ışınımı ölçerek yüzey sıcaklığını ona dokunmadan verir. Alın termometreleri, motor ve rulman sıcaklığı izleme, yemek ve kahve sıcaklığı gibi uygulamalarda kullanılır. GY-906 modülü, TO-39 metal kılıflı sensörü, 3,3 V regülatörü ve I2C pull-up dirençlerini küçük bir kartta toplar.',
      'Kılıfın içinde bir termopil (seri bağlı çok sayıda termokupl), sensörün kendi sıcaklığını ölçen bir termistör, düşük gürültülü yükselteç, 17 bit ADC ve bir DSP bulunur. Termopil, cisimden gelen 5,5 – 14 µm dalga boyundaki ışınımı küçük bir gerilime çevirir; DSP bu gerilimi ve ortam sıcaklığını Stefan–Boltzmann bağıntısıyla birleştirip cisim sıcaklığını hesaplar. Sonuçlar 0,02 K adımla yazmaçlarda tutulur ve SMBus (I2C uyumlu) ile 0x5A adresinden okunur.',
      'Hesap, yayınırlık (emisivite) 1,0 varsayımıyla yapılır: deri, mat boya, plastik ve su gibi yüzeylerde (ε ≈ 0,95) doğru sonuç verir, parlak metallerde (ε < 0,3) gerçek sıcaklıktan çok düşük okur. BAA sürümünün görüş açısı 35°’dir: ölçülen alan mesafeyle büyür, bu yüzden küçük cisimler yakından ölçülmelidir. Cam ve şeffaf plastik bu dalga boylarını geçirmediğinden pencere arkasından ölçüm yapılamaz.',
    ],
    absmax: [
      ['Besleme (A sürümü / B sürümü)', '7 V / 5 V'],
      ['Ters besleme gerilimi', '0,4 V'],
      ['Çalışma sıcaklığı', '−40 … +125 °C'],
      ['Depolama sıcaklığı', '−40 … +125 °C'],
      ['GY-906 kartı VIN', '≈ 5,5 V (kart üstü regülatör)'],
    ],
    elec: [
      ['Besleme (MLX90614Bxx, 3 V)', '—', '2,6', '3', '3,6', 'V'],
      ['Besleme (MLX90614Axx, 5 V)', '—', '4,5', '5', '5,5', 'V'],
      ['Besleme akımı', '—', '—', '1,3', '2', 'mA'],
      ['Cisim sıcaklığı aralığı', '—', '−70', '—', '+382,2', '°C'],
      ['Ortam sıcaklığı aralığı', '—', '−40', '—', '+125', '°C'],
      ['Doğruluk', 'Ta, To = 0 … 50 °C', '−0,5', '—', '+0,5', '°C'],
      ['Çözünürlük', '—', '—', '0,02', '—', '°C'],
      ['SMBus saat frekansı', '—', '10', '—', '100', 'kHz'],
    ],
    package: [
      ['Sensör kılıfı', 'TO-39 metal kutu, Ø 9,2 × 4,1 mm, silikon filtre pencereli'],
      ['Görüş açısı', '35° (BAA), 90° (AAA), 5° (BCI, mercekli)'],
      ['Modül (GY-906)', '≈ 11,5 × 17 mm, 4 pin (VIN, GND, SCL, SDA)'],
      ['I2C adresi', '0x5A (EEPROM’da değiştirilebilir)'],
    ],
    formulas: [
      { name: 'Ham değerden sıcaklık', expr: 'T (°C) = ham · 0,02 − 273,15', note: 'Yazmaç 0x06 ortam, 0x07 cisim sıcaklığı (kelvin · 50).' },
      { name: 'Ölçülen leke çapı', expr: 'D ≈ 2 · d · tan(FOV / 2)', note: '35° için D ≈ 0,63 · d: 10 cm’de ≈ 6,3 cm.' },
      { name: 'Işınım (Stefan–Boltzmann)', expr: 'P ∝ ε · σ · (Tcisim⁴ − Tortam⁴)', note: 'Termopil net ışınımı görür; ε düşükse okuma düşer.' },
      { name: 'Fahrenhayt', expr: '°F = °C · 1,8 + 32', note: 'readObjectTempF() karşılığı.' },
    ],
    example: {
      title: 'Cisim sıcaklığı yazmacını çözmek',
      given: ['Yazmaç 0x07 (cisim): 0x3AF7', 'Ölçüm mesafesi: 10 cm, FOV 35°'],
      steps: [
        '0x3AF7 = 15095.',
        'T = 15095 · 0,02 = 301,90 K → 301,90 − 273,15 = 28,75 °C.',
        'Leke çapı: 2 · 10 · tan(17,5°) ≈ 6,3 cm; ölçülen yüzey bu daireyi doldurmalı.',
      ],
      result: 'Cisim sıcaklığı 28,75 °C (≈ 6,3 cm çapındaki alanın ortalaması)',
    },
    code: {
      lang: 'cpp',
      title: 'Arduino: MLX90614 ile temassız sıcaklık',
      src: `#include "Adafruit_MLX90614.h"

Adafruit_MLX90614 mlx = Adafruit_MLX90614();

void setup() {
  Serial.begin(9600);
  if (!mlx.begin()) {
    Serial.println("MLX90614 bulunamadi");
    while (1) delay(10);
  }
}

void loop() {
  Serial.print("Ortam: ");
  Serial.print(mlx.readAmbientTempC());
  Serial.print(" C  Cisim: ");
  Serial.print(mlx.readObjectTempC());
  Serial.println(" C");
  delay(500);
}`,
    },
    test: [
      'Modülü 3,3 – 5 V ile besle, I2C tarayıcıyla 0x5A adresini gör.',
      'Sensörü boş odaya tut: cisim ve ortam sıcaklıkları birbirine ve oda sıcaklığına yakın olmalı.',
      'Elini 2 – 3 cm uzağa getir: cisim sıcaklığı ≈ 32 – 35 °C’ye çıkmalı.',
      'Buzlu bardağı ölç: değer belirgin biçimde düşmeli; parlak bir metal kaşık ise gerçek sıcaklığından farklı (ortama yakın) okunur.',
    ],
    trouble: [
      ['begin() başarısız', 'SDA/SCL ters, adres EEPROM’da değiştirilmiş ya da 3 V’luk çıplak sensöre (Bxx) 5 V verilmiş.'],
      ['Okuma beklenenden düşük', 'Hedef görüş konisini doldurmuyor (çok uzak) ya da yüzey parlak (düşük yayınırlık). Yaklaş, mat bant yapıştır.'],
      ['Okumalar yavaşça kayıyor', 'Sensör kılıfı ısınıyor (elle tutma, yakın ısı kaynağı); termal dengeye gelmesini bekle.'],
      ['Cam arkasında oda sıcaklığı okunuyor', 'Cam uzun dalga IR’yi geçirmez; sensör camın sıcaklığını ölçer.'],
    ],
    equiv: [
      ['MLX90632', 'Küçük SMD kılıf, tıbbi doğruluk sürümü (±0,2 °C).'],
      ['MLX90640', '32 × 24 piksel termal kamera; görüntü verir.'],
      ['AMG8833', '8 × 8 piksel termal dizi, I2C.'],
      ['DS18B20 / NTC', 'Temaslı ölçüm; yüzeye değmek gerekir ama ε’dan etkilenmez.'],
    ],
    sim: 'Cisim ve ortam sıcaklıkları özellik panelinden gelir; kütüphane değerleri −70 … 380 °C ve −40 … 125 °C aralığına sıkıştırıp 0,02 °C adıma yuvarlar. Modül I2C hattı (SDA/SCL) karta bağlı ve beslemesi ≥ 2,6 V ise 0x5A adresinde bulunur; bulunamazsa okumalar NAN döner. Uyarılar: besleme 2,6 V altı ve 5,5 V üstü. Yayınırlık (her zaman 1,0), görüş açısı/mesafe etkisi, ısıl kayma ve SMBus PWM çıkışı modellenmez.',
  },
};
