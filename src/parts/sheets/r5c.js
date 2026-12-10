// Ayrıntılı teknik bilgi kartı içerikleri (r5c). Biçim: ./index.js başındaki açıklama.
export const MORE = {
  bme280: {
    overview: [
      'BME280, Bosch’un çevre sensörüdür: sıcaklık, bağıl nem ve hava basıncını 2,5 × 2,5 mm’lik tek bir LGA kılıfta ölçer. Hava istasyonları, akıllı termostatlar, drone’larda irtifa ölçümü ve iç ortam iklim izleme için en yaygın seçimdir. Mor GY-BME280 kartı yongayı, I2C/SPI çekme dirençlerini ve dekuplaj kondansatörünü taşır; regülatörü olmadığından 3,3 V ile beslenir.',
      'Yongada üç ayrı algılayıcı vardır: piezo dirençli bir basınç zarı, polimer dielektrikli kapasitif nem algılayıcısı ve bant aralığı sıcaklık sensörü. Her ölçüm aşırı örnekleme (×1 … ×16) ve IIR süzgeciyle gürültüden arındırılır, ardından fabrikada yazılan kalibrasyon katsayılarıyla sıcaklık dengelenmiş değerlere çevrilir. Basınç ve nem hesabı önce ölçülen sıcaklığa (t_fine) dayanır; bu yüzden kütüphane her okumada önce sıcaklığı okur.',
      'I2C adresi SDO ucuyla seçilir: GND’de 0x76, VCC’de 0x77. Klon kartların çoğu 0x76’dadır, ama Adafruit kütüphanesinin begin() çağrısı varsayılan olarak 0x77’yi arar — “sensör bulunamadı” hatasının en sık nedeni budur. CSB ucu açılışta LOW olursa yonga SPI kipine geçer ve I2C’den görünmez. Kardeş yonga BMP280 nemi ölçmez; kartlar aynı göründüğünden sensorID() (BME280: 0x60, BMP280: 0x58) ile ayırt edilir.',
    ],
    absmax: [
      ['Besleme (VDD, VDDIO)', '−0,3 … 4,25 V'],
      ['Arayüz uçları', '−0,3 … VDDIO + 0,3 V'],
      ['ESD (HBM)', '±2 kV'],
      ['Depolama sıcaklığı', '−45 … +85 °C'],
      ['Aşırı basınç', '20 000 hPa'],
    ],
    elec: [
      ['Besleme (VDD)', '—', '1,71', '1,8', '3,6', 'V'],
      ['Ortalama akım', '1 Hz, sıcaklık + nem + basınç', '—', '3,6', '—', 'µA'],
      ['Uyku akımı', '—', '—', '0,1', '0,3', 'µA'],
      ['Basınç mutlak doğruluğu', '300 – 1100 hPa, 0 … 65 °C', '−1', '—', '+1', 'hPa'],
      ['Basınç göreli doğruluğu', '700 – 900 hPa, 25 … 40 °C', '−0,12', '—', '+0,12', 'hPa'],
      ['Nem doğruluğu', '%20 – 80 RH, 25 °C', '−3', '—', '+3', '%RH'],
      ['Nem tepki süresi', 'τ63%', '—', '1', '—', 's'],
      ['Sıcaklık doğruluğu', '25 °C', '−0,5', '—', '+0,5', '°C'],
    ],
    package: [
      ['Kılıf', 'LGA-8, 2,5 × 2,5 × 0,93 mm metal kapak, havalandırma delikli'],
      ['Modül (GY-BME280)', '≈ 15,5 × 11,5 mm, 6 pin 2,54 mm, Ø 3 mm montaj deliği'],
      ['I2C adresi', '0x76 (SDO GND) / 0x77 (SDO VCC)'],
      ['Yonga kimliği', '0x60 (BMP280: 0x58)'],
    ],
    formulas: [
      { name: 'Barometrik yükseklik', expr: 'h = 44330 · (1 − (p / p₀)^(1/5,255)) m', note: 'p₀: deniz seviyesi basıncı (hPa); readAltitude(p₀).' },
      { name: 'Yaklaşık kural', expr: 'Δh ≈ −8,3 m · Δp (hPa)', note: 'Deniz seviyesine yakın; 1 hPa ≈ 8,3 m.' },
      { name: 'Çiğ noktası (Magnus)', expr: 'γ = ln(RH/100) + 17,62·T/(243,12 + T); Td = 243,12·γ/(17,62 − γ)', note: 'T °C; yoğuşma riski için.' },
      { name: 'Pa → hPa', expr: 'hPa = Pa / 100', note: 'readPressure() Pa döndürür.' },
    ],
    example: {
      title: 'Basınçtan yükseklik ve çiğ noktası',
      given: ['Okunan basınç 1001,3 hPa, p₀ = 1013,25 hPa', 'Sıcaklık 24 °C, bağıl nem %55'],
      steps: [
        'h = 44330 · (1 − (1001,3 / 1013,25)^0,1903) ≈ 99,97 m.',
        'γ = ln(0,55) + 17,62 · 24 / 267,12 ≈ 0,9853.',
        'Td = 243,12 · 0,9853 / (17,62 − 0,9853) ≈ 14,40 °C.',
      ],
      result: 'Yükseklik ≈ 100 m; yüzeyler 14,4 °C’nin altına inerse yoğuşma olur',
    },
    code: {
      lang: 'cpp',
      title: 'Arduino: BME280 ile hava istasyonu (Adafruit_BME280)',
      src: `#include <Wire.h>
#include <Adafruit_BME280.h>

Adafruit_BME280 bme;

void setup() {
  Serial.begin(9600);
  // Klon kartlar çoğunlukla 0x76; begin() tek başına 0x77 arar
  if (!bme.begin(0x76)) {
    Serial.println("BME280 bulunamadi (adresi ve kablolari kontrol et)");
    while (1) delay(10);
  }
}

void loop() {
  Serial.print("Sicaklik: ");
  Serial.print(bme.readTemperature());
  Serial.print(" C  Nem: %");
  Serial.print(bme.readHumidity());
  Serial.print("  Basinc: ");
  Serial.print(bme.readPressure() / 100.0);
  Serial.print(" hPa  Yukseklik: ");
  Serial.print(bme.readAltitude(1013.25));
  Serial.println(" m");
  delay(2000);
}`,
    },
    test: [
      'Kartı 3,3 V ile besle, I2C tarayıcıyla 0x76 ya da 0x77 adresini gör.',
      'sensorID() 0x60 dönmeli; 0x58 ise kart aslında BMP280’dir (nem okumaz).',
      'Sensöre üfle: nem birkaç saniyede belirgin artmalı, sonra yavaşça geri dönmeli.',
      'Kartı bir kat yukarı taşı: basınç ≈ 0,35 hPa düşmeli (≈ 3 m).',
    ],
    trouble: [
      ['“Could not find a valid BME280” hatası', 'Adres uyuşmuyor: bme.begin(0x76) dene; SDA/SCL ters ya da CSB LOW (SPI kipi) olabilir.'],
      ['Nem hep 0 ya da NAN', 'Kart BMP280 (nem algılayıcısı yok); sensorID() ile kontrol et.'],
      ['Sıcaklık 2 – 3 °C yüksek', 'Kendi ısınması ve yakındaki regülatör/MCU; kartı uzağa taşı, forced kipte seyrek ölç.'],
      ['Yükseklik gün içinde 20 – 30 m kayıyor', 'Hava basıncı değişiyor; p₀’ı güncel deniz seviyesi basıncıyla düzelt.'],
      ['5 V’ta çalıştıktan sonra bozuldu', 'Mor 6 pinli kart regülatörsüzdür; 4,25 V üstü yongayı kalıcı bozar.'],
    ],
    equiv: [
      ['BMP280', 'Aynı kılıf, nem yok; daha ucuz.'],
      ['BME680 / BME688', 'Ek olarak gaz (VOC) algılayıcısı; daha pahalı.'],
      ['SHT31 / AHT20', 'Yalnız sıcaklık-nem, daha doğru nem; basınç yok.'],
      ['BMP390', 'Daha düşük gürültülü basınç (±0,03 hPa göreli).'],
    ],
    sim: 'Sıcaklık, nem ve basınç özellik panelinden gelir; Adafruit_BME280 begin(adres) modül I2C hattına bağlı ve beslemesi ≥ 3 V ise, adres SDO ucunun bağlantısına (GND/boşta 0x76, VCC 0x77) uyuyorsa başarılıdır. CSB açılışta LOW ise yonga I2C’den görünmez. Okumalar sıcaklığa ±0,01 °C, basınca ±1,5 Pa küçük dalgalanma ekler; readAltitude barometrik formülü kullanır. Uyarılar: 3,6 V üstü besleme, CSB LOW. Aşırı örnekleme, IIR süzgeci, kendi ısınma ve tepki süresi modellenmez.',
  },

  sht31: {
    overview: [
      'SHT31-DIS, Sensirion’un üçüncü nesil dijital sıcaklık-nem sensörüdür: ±0,3 °C ve ±%2 RH tipik doğrulukla DHT22 ve AHT20’den daha kararlı ve hızlıdır. Sera, inkübatör, müze vitrini, HVAC ve veri kaydedici uygulamalarında kullanılır. GY-SHT31-D kartı yongaya ek olarak 3,3 V regülatör, I2C çekme dirençleri, ADR ve ALERT uçlarını taşır; 2,4 – 5,5 V ile beslenir.',
      'Yongada kapasitif nem algılayıcısı, bant aralığı sıcaklık sensörü, 16 bit ADC, doğrusallaştırma ve kalibrasyon belleği vardır. Her ölçüm iki bayt veri ve bir CRC-8 baytı olarak döner; RH = 100·S/65535, T = −45 + 175·S/65535 ile hesaplanır. Tekrarlanabilirlik (düşük, orta, yüksek) ölçüm süresini 2,5 – 15,5 ms arasında belirler; periyodik kipte saniyede 0,5 – 10 ölçüm alınabilir.',
      'Dahili ısıtıcı açılabilir: yoğuşmuş algılayıcıyı kurutmak ya da sensörün çalıştığını sınamak için kullanılır, açıkken sıcaklık okuması yükselir. ALERT ucu, ayarlanan sıcaklık/nem sınırları aşılınca HIGH olur. ADR ucu adresi seçer (0x44 / 0x45): aynı hatta iki sensör kullanılabilir.',
    ],
    absmax: [
      ['Besleme (VDD, çıplak yonga)', '−0,3 … 6 V'],
      ['Giriş uçları', '−0,5 … VDD + 0,5 V'],
      ['Çalışma sıcaklığı', '−40 … +125 °C'],
      ['ESD (HBM)', '±4 kV'],
      ['GY-SHT31-D kartı VIN', '≈ 5,5 V (regülatör)'],
    ],
    elec: [
      ['Besleme (VDD)', '—', '2,15', '3,3', '5,5', 'V'],
      ['Ölçüm akımı', 'ölçüm sırasında', '—', '600', '1500', 'µA'],
      ['Bekleme akımı', '—', '—', '0,2', '2', 'µA'],
      ['Isıtıcı gücü', 'VDD = 3,3 V', '3,6', '—', '33', 'mW'],
      ['Ölçüm süresi', 'yüksek tekrarlanabilirlik', '—', '12,5', '15,5', 'ms'],
      ['Sıcaklık doğruluğu', '0 … 90 °C', '−0,3', '—', '+0,3', '°C'],
      ['Nem doğruluğu', '%10 – 90 RH', '−2', '—', '+2', '%RH'],
      ['I2C saat frekansı', '—', '0', '—', '1000', 'kHz'],
    ],
    package: [
      ['Kılıf', 'DFN-8, 2,5 × 2,5 × 0,9 mm, üstte açık algılama penceresi'],
      ['Modül (GY-SHT31-D)', '≈ 16,5 × 12,5 mm, 6 pin, 2 montaj deliği'],
      ['I2C adresi', '0x44 (ADR GND) / 0x45 (ADR VIN)'],
    ],
    formulas: [
      { name: 'Ham değerden sıcaklık', expr: 'T = −45 + 175 · S_T / 65535 °C', note: 'S_T: 16 bit ham değer.' },
      { name: 'Ham değerden nem', expr: 'RH = 100 · S_RH / 65535 %', note: 'Sıcaklık dengelemesi yongada yapılır.' },
      { name: 'Mutlak nem', expr: 'AH = 216,7 · (RH/100 · 6,112 · e^(17,62·T/(243,12+T))) / (273,15 + T) g/m³', note: 'Kurutma/havalandırma kararları için.' },
    ],
    example: {
      title: 'Ham bayttan sıcaklık ve nem',
      given: ['Sıcaklık baytları 0x66 0x66 (S_T = 26214)', 'Nem baytları 0x80 0x00 (S_RH = 32768)'],
      steps: ['T = −45 + 175 · 26214 / 65535 = 25,000 °C.', 'RH = 100 · 32768 / 65535 ≈ %50,00.', 'Her iki değerden sonra gelen CRC baytı doğrulanır (polinom 0x31, başlangıç 0xFF).'],
      result: 'T = 25,00 °C, RH = %50,0',
    },
    code: {
      lang: 'cpp',
      title: 'Arduino: SHT31 okuma ve ısıtıcı (Adafruit_SHT31)',
      src: `#include <Wire.h>
#include "Adafruit_SHT31.h"

Adafruit_SHT31 sht31 = Adafruit_SHT31();

void setup() {
  Serial.begin(9600);
  if (!sht31.begin(0x44)) {   // ADR VIN'e bağlıysa 0x45
    Serial.println("SHT31 bulunamadi");
    while (1) delay(10);
  }
}

void loop() {
  float t = sht31.readTemperature();
  float h = sht31.readHumidity();
  if (!isnan(t)) { Serial.print("Sicaklik: "); Serial.print(t); Serial.print(" C  "); }
  if (!isnan(h)) { Serial.print("Nem: %"); Serial.println(h); }
  delay(1000);
}`,
    },
    test: [
      'I2C tarayıcıyla 0x44 adresini gör; ADR’yi VIN’e bağlayınca 0x45’e geçmeli.',
      'Oda koşullarında değerleri kalibre bir termometre-higrometreyle karşılaştır (±0,3 °C, ±%2).',
      'heater(true) ile 30 s bekle: sıcaklık birkaç derece yükselmeli, nem düşmeli; kapatınca geri dönmeli.',
    ],
    trouble: [
      ['begin() başarısız', 'Adres yanlış (ADR durumu), SDA/SCL ters ya da çekme dirençleri yok.'],
      ['Nem %100’e takılı', 'Algılayıcı yoğuşmuş; ısıtıcıyı birkaç dakika aç ve kurut.'],
      ['Sıcaklık sürekli yüksek', 'Isıtıcı açık bırakılmış ya da kart MCU/regülatöre çok yakın.'],
      ['Okumalar ara sıra NAN', 'CRC hatası: uzun kablo/gürültü; kabloyu kısalt, I2C hızını düşür.'],
    ],
    equiv: [
      ['SHT40 / SHT45', 'Daha küçük, daha az akım, ±%1,8 (SHT45: ±%1).'],
      ['AHT20', 'Ucuz, sabit adres, ısıtıcısız; doğruluk benzer.'],
      ['HTU21D / Si7021', 'Benzer sınıf, eski tasarımlar.'],
      ['DHT22', 'Tek tel, yavaş (0,5 Hz), daha az kararlı.'],
    ],
    sim: 'Sıcaklık ve nem özellik panelinden gelir; Adafruit_SHT31 begin(adres) modül I2C’ye bağlı, beslemesi ≥ 3 V ve adres ADR ucuna uyuyorsa (boşta/GND 0x44, VIN 0x45) başarılıdır. Her okuma 15,5 ms sürer. heater() yalnız durumu tutar; ısıtıcının sıcaklığa etkisi, ALERT sınırları, CRC ve periyodik kip modellenmez. Uyarı: besleme 2,4 V altı ya da 5,5 V üstü.',
  },

  aht20: {
    overview: [
      'AHT20, Aosong’un (ASAIR) kalibre edilmiş dijital sıcaklık-nem sensörüdür ve DHT11/DHT22’nin I2C’li modern karşılığı olarak yaygınlaşmıştır: ±0,3 °C ve ±%2 RH tipik doğruluk, 20 bit çözünürlük, 3 × 3 mm DFN kılıf. Oda termostatı, nem göstergesi ve pille çalışan veri kaydediciler için ucuz ve yeterince doğrudur.',
      'Sensörde kapasitif nem algılayıcısı ve CMOS sıcaklık sensörü bir ASIC’e bağlıdır. Ölçüm 0xAC 0x33 0x00 komutuyla başlatılır, ≈ 80 ms sonra durum baytı ve 5 bayt veri (20 bit nem + 20 bit sıcaklık) ile isteğe bağlı CRC okunur. Durum baytının 3. biti (CAL) kalibrasyonun yüklendiğini, 7. biti (BUSY) ölçümün sürdüğünü gösterir.',
      'Adres 0x38’de sabittir; aynı hatta ikinci AHT20 için TCA9548A gibi bir I2C çoklayıcı gerekir. Kartların çoğunda 3,3 V regülatör ve MOSFET’li seviye dönüştürücü vardır; 5 V Arduino ile doğrudan çalışır. Adafruit_AHTX0 kütüphanesi Adafruit Unified Sensor yapısıyla getEvent(&nem, &sicaklik) biçiminde, SparkFun AHT20 kütüphanesi getTemperature()/getHumidity() ile okur.',
    ],
    absmax: [
      ['Besleme (çıplak yonga)', '−0,3 … 5,5 V'],
      ['Çalışma sıcaklığı', '−40 … +85 °C'],
      ['Nem', '%0 – 100 RH (yoğuşmasız)'],
      ['ESD (HBM)', '±2 kV'],
    ],
    elec: [
      ['Besleme', '—', '2,0', '3,3', '5,5', 'V'],
      ['Ölçüm akımı', '—', '—', '980', '—', 'µA'],
      ['Uyku akımı', '—', '—', '0,25', '—', 'µA'],
      ['Ölçüm süresi', '—', '—', '80', '—', 'ms'],
      ['Sıcaklık doğruluğu', '—', '−0,3', '—', '+0,3', '°C'],
      ['Nem doğruluğu', '25 °C, %20 – 80', '−2', '—', '+2', '%RH'],
    ],
    package: [
      ['Kılıf', 'DFN-6, 3 × 3 × 1,0 mm'],
      ['Modül', '≈ 12 × 14 mm, 4 pin (VIN, GND, SCL, SDA)'],
      ['I2C adresi', '0x38 (sabit)'],
    ],
    formulas: [
      { name: 'Nem', expr: 'RH = S_RH / 2²⁰ · 100 %', note: 'S_RH: 20 bit ham değer.' },
      { name: 'Sıcaklık', expr: 'T = S_T / 2²⁰ · 200 − 50 °C', note: 'S_T: 20 bit ham değer.' },
      { name: 'Çözünürlük', expr: '200 °C / 2²⁰ ≈ 0,0002 °C', note: 'Gerçek gürültü ≈ 0,01 °C.' },
    ],
    example: {
      title: 'Ham veriden değer hesabı',
      given: ['S_RH = 0x80000 (524288)', 'S_T = 0x66666 (419430)'],
      steps: ['RH = 524288 / 1048576 · 100 = %50,00.', 'T = 419430 / 1048576 · 200 − 50 ≈ 30,00 °C.'],
      result: 'RH = %50,0; T = 30,0 °C',
    },
    code: {
      lang: 'cpp',
      title: 'Arduino: AHT20 (Adafruit_AHTX0, getEvent)',
      src: `#include <Adafruit_AHTX0.h>

Adafruit_AHTX0 aht;

void setup() {
  Serial.begin(9600);
  if (!aht.begin()) {
    Serial.println("AHT20 bulunamadi");
    while (1) delay(10);
  }
}

void loop() {
  sensors_event_t nem, sicaklik;
  aht.getEvent(&nem, &sicaklik);   // iki yapıyı birden doldurur
  float t = sicaklik.temperature;
  float h = nem.relative_humidity;
  Serial.print("Sicaklik: "); Serial.print(t);
  Serial.print(" C  Nem: %"); Serial.println(h);
  delay(2000);
}`,
    },
    test: [
      'I2C tarayıcıyla yalnız 0x38 adresinin göründüğünü doğrula.',
      'Sensörün üstüne hafifçe nefes ver: nem 10 s içinde yükselmeli.',
      'Yanına bir DHT22 ya da SHT31 koy; birkaç dakika sonra farklar ±0,5 °C ve ±%3 içinde olmalı.',
    ],
    trouble: [
      ['begin() başarısız', 'I2C kabloları ters ya da başka bir 0x38 cihazı (ör. bazı dokunmatik denetleyiciler) çakışıyor.'],
      ['Değerler donuk, hiç değişmiyor', 'Ölçüm tetiklenmeden eski veri okunuyor; kütüphaneyi güncelle, okuma aralığını ≥ 80 ms tut.'],
      ['Sıcaklık 1 – 2 °C yüksek', 'Çok sık ölçüm ya da kart üstü regülatörün ısısı; 2 s’de bir oku.'],
      ['İki sensör aynı hatta çalışmıyor', 'Adres sabit (0x38); TCA9548A çoklayıcı kullan.'],
    ],
    equiv: [
      ['AHT10', 'Eski sürüm, kalibrasyon komutu farklı; aynı kütüphane.'],
      ['SHT31', 'Isıtıcı ve iki adres seçeneği; daha pahalı.'],
      ['DHT22', 'Tek tel protokolü, yavaş; I2C gerekmez.'],
      ['AHT20 + BMP280 kartı', 'Basınç da ölçer (iki yonga tek kartta).'],
    ],
    sim: 'Sıcaklık ve nem özellik panelinden gelir; modül I2C’ye bağlı ve beslemesi ≥ 3 V ise Adafruit_AHTX0 begin() başarılıdır ve getEvent iki sensors_event_t yapısının temperature / relative_humidity alanlarını 0,01 adımla doldurur (her okuma 80 ms). SparkFun AHT20 sınıfı da desteklenir. Durum baytı ayrıntıları, CRC, kendi ısınma ve tepki süresi modellenmez. Uyarı: besleme 2 V altı ya da 5,5 V üstü.',
  },

  bmp180: {
    overview: [
      'BMP180, Bosch’un BMP085’in yerine çıkardığı dijital barometrik basınç sensörüdür: 300 – 1100 hPa aralığında ±0,12 hPa göreli doğrulukla (≈ ±1 m yükseklik) basınç ve sıcaklık ölçer. Basit altimetreler, hava basıncı eğilimiyle hava tahmini ve eğitim projelerinde yıllarca standart olmuştur. GY-68 kartı yongaya 3,3 V regülatör ve I2C çekme dirençleri ekler.',
      'Yonga piezo dirençli basınç algılayıcısının ham değerini (UP) ve sıcaklığı (UT) ADC ile ölçer; EEPROM’daki 11 kalibrasyon katsayısı (AC1…MD) ile kütüphane tam sayı aritmetiğinde gerçek değerleri hesaplar. Aşırı örnekleme ayarı (oss 0 – 3) dönüşüm süresini 4,5 ms’den 25,5 ms’ye, gürültüyü 0,06 hPa’dan 0,03 hPa’ya taşır.',
      'Adres 0x77’de sabittir ve yazılım BMP085 ile birebir uyumludur: Adafruit_BMP085 kütüphanesi readPressure() ile Pa (tam sayı), readAltitude(p₀) ile metre döndürür; burada p₀ Pa cinsindendir (varsayılan 101325). BMP180 üretimden kalkmıştır; yeni tasarımlarda BMP280 ya da BMP390 tercih edilir.',
    ],
    absmax: [
      ['Besleme (VDD, çıplak yonga)', '−0,3 … 4,25 V'],
      ['Aşırı basınç', '10 000 hPa'],
      ['Depolama sıcaklığı', '−40 … +85 °C'],
      ['ESD (HBM)', '±2 kV'],
      ['GY-68 kartı VIN', '≈ 6 V (regülatör sınırı)'],
    ],
    elec: [
      ['Besleme (VDD)', '—', '1,8', '2,5', '3,6', 'V'],
      ['Ortalama akım', '1 Hz, standart kip', '—', '5', '—', 'µA'],
      ['Dönüşüm süresi', 'oss = 0 … 3', '4,5', '—', '25,5', 'ms'],
      ['Mutlak basınç doğruluğu', '700 – 1100 hPa, 0 … 65 °C', '−4', '−1', '+2', 'hPa'],
      ['Göreli basınç doğruluğu', '950 – 1050 hPa, 25 °C', '—', '±0,12', '—', 'hPa'],
      ['Sıcaklık doğruluğu', '0 … 65 °C', '−2', '±0,5', '+2', '°C'],
    ],
    package: [
      ['Kılıf', 'LGA-7, 3,6 × 3,8 × 0,93 mm metal kapak'],
      ['Modül (GY-68)', '≈ 13 × 13 mm, 4 pin, Ø 3 mm montaj deliği'],
      ['I2C adresi', '0x77 (sabit)'],
    ],
    formulas: [
      { name: 'Barometrik yükseklik', expr: 'h = 44330 · (1 − (p / p₀)^(1/5,255)) m', note: 'p ve p₀ aynı birimde.' },
      { name: 'Deniz seviyesi basıncı', expr: 'p₀ = p / (1 − h/44330)^5,255', note: 'readSealevelPressure(h).' },
      { name: 'Kat yüksekliği', expr: 'Δh = h(p₂) − h(p₁)', note: 'Aynı p₀ ile; mutlak hata büyük, fark doğru.' },
    ],
    example: {
      title: 'İki kat arasındaki yüksekliği bulmak',
      given: ['Zemin katta p₁ = 1008,40 hPa', 'Üst katta p₂ = 1007,95 hPa', 'p₀ = 1013,25 hPa'],
      steps: ['h₁ = 44330 · (1 − (1008,40 / 1013,25)^0,1903) ≈ 40,46 m.', 'h₂ = 44330 · (1 − (1007,95 / 1013,25)^0,1903) ≈ 44,22 m.', 'Δh = 44,22 − 40,46 ≈ 3,76 m.'],
      result: 'Kat yüksekliği ≈ 3,8 m (Δp = 0,45 hPa)',
    },
    code: {
      lang: 'cpp',
      title: 'Arduino: BMP180 (Adafruit_BMP085 kütüphanesi)',
      src: `#include <Wire.h>
#include <Adafruit_BMP085.h>

Adafruit_BMP085 bmp;

void setup() {
  Serial.begin(9600);
  if (!bmp.begin()) {
    Serial.println("BMP180 bulunamadi");
    while (1) delay(10);
  }
}

void loop() {
  Serial.print("Sicaklik = "); Serial.print(bmp.readTemperature()); Serial.println(" C");
  long p = bmp.readPressure();          // Pa
  Serial.print("Basinc = "); Serial.print(p); Serial.println(" Pa");
  Serial.print("Yukseklik = "); Serial.print(bmp.readAltitude(101325)); Serial.println(" m");
  delay(1000);
}`,
    },
    test: [
      'I2C tarayıcıyla 0x77 adresini gör.',
      'Okunan basıncı yerel meteoroloji istasyonunun istasyon basıncıyla karşılaştır (±2 hPa).',
      'Kartı 1 m yükselt ve indir: ortalama yükseklik okuması ≈ 1 m değişmeli.',
    ],
    trouble: [
      ['begin() başarısız', 'SDA/SCL ters, VIN bağlı değil ya da hatta başka bir 0x77 cihazı var.'],
      ['Yükseklik yüzlerce metre yanlış', 'p₀ Pa yerine hPa verilmiş (1013 ≠ 101325) ya da yanlış deniz seviyesi basıncı.'],
      ['Okumalar zıplıyor', 'Rüzgâr, güneş ya da el sıcaklığı; sensörü delikli kutuya koy, ortalama al.'],
    ],
    equiv: [
      ['BMP085', 'Önceki sürüm, aynı yazılım; daha büyük kılıf.'],
      ['BMP280', 'Daha hızlı ve düşük güçlü, SPI de var; farklı kütüphane.'],
      ['BME280', 'Ek olarak nem ölçer.'],
      ['MS5611', 'Çok düşük gürültü (≈ 10 cm), drone uçuş kartlarında.'],
    ],
    sim: 'Sıcaklık ve basınç özellik panelinden gelir; modül I2C’ye bağlı ve beslemesi ≥ 3 V ise Adafruit_BMP085 begin() başarılıdır. readTemperature 0,1 °C adımla, readPressure tam sayı Pa döndürür; seçilen aşırı örnekleme kipine göre okuma 10 – 31 ms sürer. readAltitude(p₀ Pa) ve readSealevelPressure(h) barometrik formülü kullanır. Kalibrasyon katsayıları, gürültü ve sıcaklık kayması modellenmez. Uyarı: VIN 3 V altı ya da 5,5 V üstü.',
  },

  max30102: {
    overview: [
      'MAX30102, Maxim’in (Analog Devices) nabız oksimetresi ve kalp atım hızı sensörüdür: kırmızı (660 nm) ve kızılötesi (880 nm) LED’leri, fotodiyodu, ortam ışığı bastırmalı 18 bit ADC’yi ve 32 örnekli FIFO belleği tek optik modülde toplar. Parmak ucu ya da bilekten alınan ışık sinyaliyle nabız ve kandaki oksijen doygunluğu (SpO₂) hesaplanır; giyilebilir cihaz ve sağlık projelerinde çok kullanılır.',
      'LED’ler sırayla kısa darbelerle yakılır; dokudan geri saçılan ışık fotodiyotta ölçülür. Kan hacmi her kalp atımında arttığı için sinyalin büyük sabit kısmının (DC) üstünde ≈ %1’lik bir dalgalanma (AC) görülür: tepeler arası süre nabzı verir. Oksijen bağlı hemoglobin kırmızıyı az, kızılötesini çok soğurur; R = (ACkırmızı/DCkırmızı)/(ACIR/DCIR) oranı bir kalibrasyon eğrisiyle SpO₂’ye çevrilir.',
      'Mor MH-ET LIVE kartında 1,8 V ve 3,3 V regülatörler ile I2C çekme dirençleri vardır; adres 0x57’dir. SparkFun MAX3010x kütüphanesi (MAX30105.h) bu yongayı da sürer: getIR(), getRed() ham değerleri, heartRate.h içindeki checkForBeat() ise atımları verir. Sonuçlar hareket, ortam ışığı ve parmak baskısına çok duyarlıdır; ürün tıbbi cihaz değildir.',
    ],
    absmax: [
      ['VDD (çıplak yonga)', '−0,3 … 2,2 V'],
      ['VLED+ (LED beslemesi)', '−0,3 … 6 V'],
      ['Mantık uçları (SDA, SCL, INT)', '−0,3 … 6 V'],
      ['Çalışma sıcaklığı', '−40 … +85 °C'],
      ['Kart VIN', '≈ 5,5 V (regülatörler)'],
    ],
    elec: [
      ['VDD', '—', '1,7', '1,8', '2,0', 'V'],
      ['VLED+', '—', '3,1', '3,3', '5,0', 'V'],
      ['Besleme akımı (VDD)', 'SpO₂ kipi, 100 örnek/s', '—', '600', '1200', 'µA'],
      ['LED akımı', 'programlanabilir', '0', '—', '50', 'mA'],
      ['ADC çözünürlüğü', '—', '—', '18', '—', 'bit'],
      ['Örnekleme hızı', '—', '50', '—', '3200', 'örnek/s'],
      ['Kırmızı LED dalga boyu', '—', '650', '660', '670', 'nm'],
      ['IR LED dalga boyu', '—', '870', '880', '900', 'nm'],
    ],
    package: [
      ['Kılıf', 'OESIP-14, 5,6 × 3,3 × 1,55 mm, cam pencereli optik modül'],
      ['Modül (MH-ET LIVE)', '≈ 20,3 × 15,2 mm, 7 pin, 2 montaj deliği'],
      ['I2C adresi', '0x57 (yazma 0xAE, okuma 0xAF)'],
    ],
    formulas: [
      { name: 'Nabız', expr: 'BPM = 60 / Δt (s)', note: 'Δt: ardışık atımlar arası süre; birkaç atımın ortalaması alınır.' },
      { name: 'Oran (R)', expr: 'R = (ACkırmızı / DCkırmızı) / (ACIR / DCIR)', note: 'AC: tepe-dip genliği, DC: ortalama.' },
      { name: 'SpO₂ (Maxim referans eğrisi)', expr: 'SpO₂ ≈ −45,06·R² + 30,354·R + 94,845 %', note: 'Kalibrasyonsuz kartta yaklaşık; tıbbi değildir.' },
      { name: 'Parmak algılama', expr: 'IR > ≈ 50 000 → parmak var', note: 'SparkFun örneklerindeki eşik.' },
    ],
    example: {
      title: 'Ham değerlerden nabız ve SpO₂',
      given: ['Atımlar arası süre 0,8 s', 'Kırmızı: AC 650, DC 92 000', 'IR: AC 1400, DC 118 000'],
      steps: ['BPM = 60 / 0,8 = 75.', 'R = (650 / 92000) / (1400 / 118000) ≈ 0,5955.', 'SpO₂ ≈ −45,06 · 0,5955² + 30,354 · 0,5955 + 94,845 ≈ %96,94.'],
      result: 'Nabız 75 BPM, SpO₂ ≈ %97',
    },
    code: {
      lang: 'cpp',
      title: 'Arduino: MAX30102 ham IR/kırmızı okuma (SparkFun MAX30105.h)',
      src: `#include <Wire.h>
#include "MAX30105.h"

MAX30105 sensor;

void setup() {
  Serial.begin(115200);
  if (!sensor.begin(Wire, I2C_SPEED_FAST)) {
    Serial.println("MAX30102 bulunamadi");
    while (1) delay(10);
  }
  sensor.setup();   // varsayılan: 0x1F LED akımı, 400 örnek/s
}

void loop() {
  long ir = sensor.getIR();
  long kirmizi = sensor.getRed();
  if (ir < 50000) Serial.println("Parmak yok");
  else { Serial.print(ir); Serial.print(","); Serial.println(kirmizi); }
  delay(20);
}`,
    },
    test: [
      'I2C tarayıcıyla 0x57 adresini gör; readPartID() 0x15 dönmeli.',
      'Parmak yokken IR birkaç bin, parmak koyunca ≈ 100 000 üstü olmalı.',
      'Seri çiziciyle IR sinyalini izle: parmak sabitken düzenli nabız dalgası görülmeli.',
      'Nabzı bilek nabzı ya da bir akıllı saatle karşılaştır (±5 BPM).',
    ],
    trouble: [
      ['begin() başarısız', 'SDA/SCL ters ya da kartın I2C pull-up’ları 1,8 V’a bağlı (bazı klonlar): 4,7 kΩ ile 3,3 V’a çek.'],
      ['IR değeri hep düşük', 'Parmak tam üstte değil, koruyucu film çıkarılmamış ya da LED akımı çok düşük.'],
      ['Sinyal düz, nabız yok', 'Çok bastırılıyor (kan akışı kesiliyor) ya da ADC doymuş (IR ≈ 262 143): LED akımını azalt.'],
      ['Nabız zıplıyor', 'Hareket ve ortam ışığı; parmağı sabitle, sensörü kapat, ortalama al.'],
      ['SpO₂ %100’ü aşıyor ya da anlamsız', 'Kalibrasyonsuz eğri; R’yi birkaç atım boyunca ortalama ve yalnız göreli izle.'],
    ],
    equiv: [
      ['MAX30100', 'Önceki sürüm: 16 bit, daha gürültülü; farklı kütüphane.'],
      ['MAX30105', 'Ek yeşil LED; duman algılama da yapılabilir.'],
      ['MAX30101', 'Yeşil LED’li, bilekten ölçüme daha uygun.'],
      ['PulseSensor', 'Analog yeşil LED’li sensör; yalnız nabız, SpO₂ yok.'],
    ],
    sim: 'Parmak, nabız ve SpO₂ özellik panelinden gelir. MAX30105 sınıfı begin() modül I2C’ye bağlı ve beslemesi ≥ 3 V ise başarılıdır; setup() sonrası getIR/getRed zamanla değişen bir PPG dalgası (sistolik tepe + dikrotik çentik) döndürür: parmakta IR DC ≈ 118 000, AC ≈ %1,2; kırmızının AC/DC oranı seçilen SpO₂’yi veren R ile ayarlanır. Parmak yokken ≈ 2000 civarı ortam değeri döner. Her okuma 10 ms ilerletir. heartRate.h checkForBeat() ve spo2_algorithm.h işlevleri desteklenmez (tepe bulma koda bırakılır); FIFO, kesme, LED akım ayarlarının ayrıntısı ve hareket gürültüsü modellenmez.',
  },

  mpu9250: {
    overview: [
      'MPU-9250, InvenSense’in (TDK) 9 eksenli hareket izleme modülüdür: aynı kılıfta MPU-6500 (3 eksen ivmeölçer + 3 eksen jiroskop) ve AK8963 (3 eksen manyetometre) bulunur. Füzyon algoritmalarıyla yalpa (roll), yunuslama (pitch) ve manyetik kuzeye göre yön (yaw) bulunur; drone uçuş kartları, dengeleyici robotlar, AHRS ve hareket yakalama uygulamalarında kullanılır. GY-9250 kartı 3,3 V regülatör ve çekme dirençleri içerir.',
      'İvmeölçer yerçekimi vektörünü ölçerek eğimi verir ama titreşimde gürültülüdür; jiroskop dönüş hızını (°/s) ölçer, integrali kısa sürede çok doğru ama zamanla kayar. Manyetometre dünya manyetik alanını ölçerek yaw kaymasını düzeltir. Madgwick ya da Mahony süzgeci üç kaynağı birleştirir. AK8963’e ana I2C hattından “bypass” kipiyle 0x0C adresinden erişilir.',
      'AD0 ucu MPU’nun adresini seçer (0x68 / 0x69). Manyetometre çevredeki demir, motor ve hoparlörden etkilenir: kullanmadan önce sensör her yöne döndürülerek kalibre edilir (sert ve yumuşak demir düzeltmesi), yerel manyetik sapma açısı (Türkiye’de ≈ +5 … +7°) eklenir. MPU-9250 üretimden kalkmıştır; yerini ICM-20948 almıştır.',
    ],
    absmax: [
      ['Besleme (VDD, çıplak yonga)', '−0,5 … 4 V'],
      ['Mekanik şok', '10 000 g (0,2 ms)'],
      ['Mantık uçları', '−0,5 … VDDIO + 0,5 V'],
      ['Çalışma sıcaklığı', '−40 … +85 °C'],
      ['GY-9250 kartı VCC', '≈ 6 V (regülatör)'],
    ],
    elec: [
      ['Besleme (VDD)', '—', '2,4', '2,5', '3,6', 'V'],
      ['Akım (9 eksen)', 'ivme + jiro + manyeto', '—', '3,7', '—', 'mA'],
      ['İvme ölçek aralığı', 'seçilebilir', '±2', '—', '±16', 'g'],
      ['Jiroskop ölçek aralığı', 'seçilebilir', '±250', '—', '±2000', '°/s'],
      ['Manyetometre aralığı', '—', '—', '±4800', '—', 'µT'],
      ['Manyetometre duyarlılığı', '16 bit', '—', '0,15', '—', 'µT/LSB'],
      ['Jiroskop sıfır kayması', '25 °C', '—', '±5', '—', '°/s'],
      ['I2C saat frekansı', '—', '—', '—', '400', 'kHz'],
    ],
    package: [
      ['Kılıf', 'QFN-24, 3 × 3 × 1 mm'],
      ['Modül (GY-9250)', '≈ 25,5 × 15,4 mm, 10 pin, 2 montaj deliği'],
      ['I2C adresi', '0x68 (AD0 GND) / 0x69 (AD0 VCC); AK8963 0x0C'],
      ['WHO_AM_I', '0x71 (MPU-9250), 0x70 (MPU-6500), 0x48 (AK8963)'],
    ],
    formulas: [
      { name: 'İvmeden yunuslama', expr: 'pitch = atan2(−ax, √(ay² + az²))', note: 'Durağanken geçerli.' },
      { name: 'İvmeden yalpa', expr: 'roll = atan2(ay, az)', note: 'Titreşimde gürültülü.' },
      { name: 'Eğim dengelemeli yön', expr: 'yaw = atan2(−my′, mx′) + sapma', note: 'mx′, my′: roll/pitch ile yatay düzleme döndürülmüş alan.' },
      { name: 'Tamamlayıcı süzgeç', expr: 'θ = α·(θ + ω·Δt) + (1 − α)·θ_ivme', note: 'α ≈ 0,98.' },
    ],
    example: {
      title: 'İvme verisinden eğim',
      given: ['ax = 0,5 g, ay = 0, az = 0,866 g (durağan)'],
      steps: ['pitch = atan2(0,5, 0,866) ≈ 30,00° (işaret eksen yönüne göre).', 'roll = atan2(0, 0,866) = 0°.', 'Kontrol: √(0,5² + 0,866²) ≈ 1,00 g — yalnız yerçekimi var.'],
      result: 'Kart 30° yunuslama açısında, yalpa yok',
    },
    code: {
      lang: 'cpp',
      title: 'Arduino: MPU-9250 yalpa / yunuslama / yön (hideakitai MPU9250)',
      src: `#include <Wire.h>
#include "MPU9250.h"

MPU9250 mpu;

void setup() {
  Serial.begin(115200);
  Wire.begin();
  if (!mpu.setup(0x68)) {          // AD0 VCC'ye bağlıysa 0x69
    Serial.println("MPU9250 bulunamadi");
    while (1) delay(10);
  }
  mpu.setMagneticDeclination(6.0); // Türkiye'de ≈ +5 ... +7 derece
}

void loop() {
  if (mpu.update()) {
    Serial.print("Yalpa: "); Serial.print(mpu.getRoll(), 1);
    Serial.print("  Yunuslama: "); Serial.print(mpu.getPitch(), 1);
    Serial.print("  Yon: "); Serial.println(mpu.getYaw(), 1);
  }
  delay(50);
}`,
    },
    test: [
      'I2C tarayıcıyla 0x68 (ya da 0x69) adresini gör; WHO_AM_I 0x71 olmalı (0x70 ise kart MPU-6500’dür, manyetometre yok).',
      'Kart düz dururken az ≈ 1 g, roll ve pitch ≈ 0° olmalı.',
      'Kartı 90° yatır: ilgili açı ≈ 90°’ye gitmeli.',
      'Pusulayla karşılaştır: kalibrasyon sonrası yön farkı birkaç derece içinde olmalı.',
    ],
    trouble: [
      ['setup() başarısız ya da WHO_AM_I 0x70', 'Kart aslında MPU-6500 (manyetometresiz klon); 9 eksen için gerçek MPU-9250/ICM-20948 gerekir.'],
      ['Yön (yaw) sürekli kayıyor', 'Manyetometre kalibre edilmemiş ya da yakında demir/motor var; calibrateMag() ile sekiz çiz.'],
      ['Açılar titriyor', 'Titreşim; sensörü sönümleyici üstüne koy, süzgeç katsayısını artır.'],
      ['Açılışta açılar birkaç derece sapık', 'Jiroskop/ivme ofseti; kart düz ve hareketsizken calibrateAccelGyro() çalıştır.'],
    ],
    equiv: [
      ['MPU-6050', '6 eksen (manyetometre yok), 5 V toleranslı kartlar yaygın.'],
      ['ICM-20948', 'MPU-9250’nin halefi, daha düşük güç.'],
      ['BNO055', 'Yerleşik füzyon işlemcisi; doğrudan Euler açısı/kuaternion verir.'],
      ['LSM9DS1', 'ST’nin 9 eksenli alternatifi.'],
    ],
    sim: 'Yalpa, yunuslama, yön ve sıcaklık özellik panelinden gelir. MPU9250 sınıfı setup(adres) modül I2C’ye bağlı, beslemesi ≥ 3 V ve adres AD0 ucuna uyuyorsa (boşta/GND 0x68, VCC 0x69) başarılıdır; getRoll/getPitch doğrudan panel değerlerini, getYaw sapma açısı eklenmiş −180 … 180° değeri döndürür. İvme bileşenleri açılardan (1 g), manyetik alan yönden (yatay 260 mG, düşey 420 mG) hesaplanır; jiroskop ve doğrusal ivme 0’dır. Füzyon süzgeci, gürültü, kayma, kalibrasyonun etkisi ve SPI kipi modellenmez.',
  },

  as5600: {
    overview: [
      'AS5600, ams OSRAM’ın temassız manyetik döner kodlayıcısıdır: yongadan 0,5 – 3 mm yukarıda dönen çapsal (diametrik) mıknatısın açısını 12 bit (4096 adım, ≈ 0,088°) çözünürlükle ölçer. Sürtünmesi ve aşınması olmadığından temassız potansiyometre, robot eklemi, gimbal motoru ve step motor kapalı çevrim konum geri beslemesinde kullanılır.',
      'Yongadaki dört Hall elemanı mıknatıs alanının düzlemdeki yönünü ölçer; CORDIC hesaplayıcı X ve Y bileşenlerinden açıyı bulur. Otomatik kazanç denetimi (AGC) mesafe ve sıcaklık değişimini dengeler; alan zayıfsa (MH biti) ya da çok güçlüyse (ML biti) durum yazmacı uyarır. Sonuç I2C’den (0x36) RAW ANGLE ve ANGLE yazmaçlarından, aynı anda OUT ucundan analog gerilim ya da PWM olarak alınır.',
      'DIR ucu dönüş yönünü belirler: GND’de saat yönünde dönüş açıyı artırır, VDD’de azaltır. ZPOS/MPOS yazmaçlarıyla daha dar bir açı aralığı tam çıkış ölçeğine yayılabilir ve bu ayar OTP belleğe en çok 3 kez yakılabilir. Mor modül 3,3 V ya da 5 V ile çalışır; mıknatısın tam eksende ve doğru mesafede olması doğruluk için en önemli koşuldur.',
    ],
    absmax: [
      ['Besleme (VDD5V)', '−0,3 … 6,1 V'],
      ['Besleme (VDD3V3)', '−0,3 … 3,6 V'],
      ['Giriş uçları', '−0,3 … VDD + 0,3 V'],
      ['Çalışma sıcaklığı', '−40 … +125 °C'],
    ],
    elec: [
      ['Besleme (5 V kipi)', '—', '4,5', '5', '5,5', 'V'],
      ['Besleme (3,3 V kipi)', '—', '3,0', '3,3', '3,6', 'V'],
      ['Besleme akımı', 'NOM kipi', '—', '6,5', '—', 'mA'],
      ['Çözünürlük', '—', '—', '12', '—', 'bit'],
      ['Mıknatıs alanı (dikey)', '—', '30', '—', '90', 'mT'],
      ['Analog çıkış aralığı', 'tam ölçek', '0', '—', '100', '% VDD'],
      ['Örnekleme hızı', '—', '—', '150', '—', 'µs'],
    ],
    package: [
      ['Kılıf', 'SOIC-8, 4,9 × 3,9 mm'],
      ['Modül', '≈ 23 × 23 mm, 7 pin, 2 montaj deliği'],
      ['Önerilen mıknatıs', 'Çapsal NdFeB Ø 6 × 2,5 mm'],
      ['I2C adresi', '0x36 (sabit; AS5600L: 0x40, değiştirilebilir)'],
    ],
    formulas: [
      { name: 'Ham değerden açı', expr: 'θ = ham · 360 / 4096 °', note: 'AS5600_RAW_TO_DEGREES = 0,0879.' },
      { name: 'Analog çıkış', expr: 'V_OUT = θ / 360 · VDD', note: 'Tam ölçek %0 – 100 kipinde.' },
      { name: 'Açısal hız', expr: 'ω = Δθ / Δt', note: '4095 → 0 geçişinde ±4096 düzeltmesi.' },
    ],
    example: {
      title: 'I2C ham değeri ve analog çıkış',
      given: ['readAngle() = 1365', 'VDD = 5 V, Arduino 10 bit ADC'],
      steps: ['θ = 1365 · 360 / 4096 ≈ 119,97°.', 'V_OUT = 1365 / 4096 · 5 ≈ 1,666 V.', 'ADC ≈ 1,666 / 5 · 1024 ≈ 341.'],
      result: 'Açı ≈ 120°, OUT ≈ 1,67 V (analogRead ≈ 341)',
    },
    code: {
      lang: 'cpp',
      title: 'Arduino: AS5600 açı okuma (Rob Tillaart AS5600)',
      src: `#include <Wire.h>
#include "AS5600.h"

AS5600 as5600;

void setup() {
  Serial.begin(115200);
  Wire.begin();
  as5600.begin();                    // DIR ucu donanımla bağlıysa argümansız
  as5600.setDirection(AS5600_CLOCK_WISE);
  Serial.print("Bagli: ");
  Serial.println(as5600.isConnected());
}

void loop() {
  if (as5600.magnetTooWeak()) Serial.println("Miknatis uzak");
  int ham = as5600.readAngle();
  Serial.print(ham);
  Serial.print("  ");
  Serial.print(ham * AS5600_RAW_TO_DEGREES, 1);
  Serial.println(" derece");
  delay(100);
}`,
    },
    test: [
      'I2C tarayıcıyla 0x36 adresini gör.',
      'Mıknatısı yavaşça bir tur döndür: okuma 0 → 4095 düzgünce artmalı, sıçrama olmamalı.',
      'OUT ucunu multimetreyle ölç: açı ile doğrusal 0 – VDD arasında değişmeli.',
      'DIR’ı VDD’ye bağla: aynı dönüşte okuma azalmalı.',
    ],
    trouble: [
      ['Açı rastgele zıplıyor', 'Mıknatıs yok/uzak ya da eksenel mıknatıs kullanılmış; çapsal mıknatıs ve 1 – 2 mm mesafe kullan.'],
      ['magnetTooStrong() 1', 'Mıknatıs çok yakın: aralığı artır.'],
      ['Doğrusallık kötü, açı sarkıyor', 'Mıknatıs merkezi yonga merkeziyle hizalı değil; eksen kaçıklığını azalt.'],
      ['Yön ters', 'DIR ucu durumu; GND’ye bağla ya da setDirection ile çevir.'],
    ],
    equiv: [
      ['AS5048A / AS5047P', '14 bit, SPI; daha yüksek doğruluk ve hız.'],
      ['MT6701', 'Ucuz alternatif, I2C/SSI/ABZ çıkışları.'],
      ['Optik kodlayıcı', 'Artımlı; mutlak konum için referans gerekir.'],
      ['Potansiyometre', 'Temaslı, aşınır; 300° ile sınırlı.'],
    ],
    sim: 'Mıknatıs açısı ve mıknatıs durumu (uygun/uzak/yakın/yok) özellik panelinden gelir. OUT ucu açı/360 × VCC gerilimini ≈ 100 Ω çıkışla sürer; DIR ucu VCC’ye bağlıysa açı tersine çevrilir (kart üstü çekmeyle boşta GND sayılır). AS5600 sınıfı modül I2C’ye bağlı ve beslemesi ≥ 3 V ise bulunur; readAngle 12 bit değer, getCumulativePosition tur sayımı, magnetTooWeak/TooStrong/detectMagnet durumu verir. Mıknatıs yoksa açı 0 döner ve uyarı verilir. ZPOS/MPOS, OTP, PWM çıkışı, histerezis ve gürültü modellenmez.',
  },

  apds9960: {
    overview: [
      'APDS-9960, Broadcom’un (Avago) dört işlevli optik sensörüdür: el hareketi (yukarı, aşağı, sola, sağa), yakınlık, RGBC renk ve ortam ışığını tek 3,94 × 2,36 mm modülde ölçer. Samsung Galaxy S5’te kullanılan bu sensör, dokunmadan menü ya da ışık kontrolü, telefon ekranı gibi yakınlık algılama ve renk tanıma projelerinde yaygındır.',
      'Modülde 950 nm IR LED, yönlü dört fotodiyot (yukarı, aşağı, sol, sağ), RGBC süzgeçli fotodiyotlar ve 32 kümelik FIFO bulunur. Hareket kipinde IR LED hızla darbelenir; elin geçişi sırasında hangi yön diyotunun önce aydınlandığı kütüphanede çözülerek hareket bulunur. Yakınlık, toplam yansımanın 8 bit (0 – 255) ölçüsüdür. Renk kanalları UV ve IR süzgeçlidir; 16 bit değerlerden lüks ve renk sıcaklığı hesaplanır.',
      'Mor GY-9960-3.3 kartı yalnız 3,3 V ile çalışır (VCC en çok 3,8 V); VL ucu IR LED beslemesidir ve kart üstü PS köprüsüyle VCC’ye bağlıdır. INT açık drenaj kesme çıkışıdır. Adres 0x39’da sabittir. Sensör güneş ışığında ve cam kapak arkasında zorlanır; hareket algısı ≈ 10 – 20 cm mesafede güvenilirdir.',
    ],
    absmax: [
      ['Besleme (VDD)', '3,8 V'],
      ['LED beslemesi (VL)', '4,5 V'],
      ['Mantık uçları', '−0,5 … 3,8 V'],
      ['Çalışma sıcaklığı', '−30 … +85 °C'],
    ],
    elec: [
      ['Besleme (VDD)', '—', '2,4', '3,0', '3,6', 'V'],
      ['Etkin akım', 'ALS + yakınlık', '—', '0,79', '—', 'mA'],
      ['Bekleme akımı', '—', '—', '38', '—', 'µA'],
      ['IR LED darbe akımı', 'programlanabilir', '12,5', '—', '100', 'mA'],
      ['Yakınlık çözünürlüğü', '—', '—', '8', '—', 'bit'],
      ['Renk çözünürlüğü', '—', '—', '16', '—', 'bit'],
      ['I2C saat frekansı', '—', '—', '—', '400', 'kHz'],
    ],
    package: [
      ['Kılıf', '8 uçlu optik modül, 3,94 × 2,36 × 1,35 mm'],
      ['Modül (GY-9960-3.3)', '≈ 20 × 15,3 mm, 6 pin, 2 montaj deliği'],
      ['I2C adresi', '0x39 (sabit)'],
    ],
    formulas: [
      { name: 'Normalleştirilmiş renk', expr: 'r = R / C, g = G / C, b = B / C', note: 'Işık şiddetinden bağımsız renk oranı.' },
      { name: 'Lüks (yaklaşık)', expr: 'lx ≈ −0,32466·R + 1,57837·G − 0,73191·B', note: 'calculateLux(); kalibrasyon katsayısı gerekir.' },
      { name: 'Renk sıcaklığı (McCamy)', expr: 'CCT = 449n³ + 3525n² + 6823,3n + 5520,33', note: 'n = (x − 0,332)/(0,1858 − y).' },
    ],
    example: {
      title: 'Ham RGBC’den renk oranı',
      given: ['R = 1380, G = 260, B = 230, C = 1820'],
      steps: ['r = 1380 / 1820 ≈ 0,758; g = 260 / 1820 ≈ 0,143; b = 230 / 1820 ≈ 0,126.', 'Kırmızı oranı diğerlerinin ≈ 5 katı.', '255 ölçeğinde ≈ (193, 36, 32).'],
      result: 'Yüzey kırmızı olarak sınıflandırılır',
    },
    code: {
      lang: 'cpp',
      title: 'Arduino: APDS-9960 el hareketi (Adafruit_APDS9960)',
      src: `#include "Adafruit_APDS9960.h"

Adafruit_APDS9960 apds;

void setup() {
  Serial.begin(115200);
  if (!apds.begin()) {
    Serial.println("APDS9960 bulunamadi");
    while (1) delay(10);
  }
  apds.enableProximity(true);
  apds.enableGesture(true);
}

void loop() {
  uint8_t g = apds.readGesture();
  if (g == APDS9960_UP) Serial.println("YUKARI");
  if (g == APDS9960_DOWN) Serial.println("ASAGI");
  if (g == APDS9960_LEFT) Serial.println("SOL");
  if (g == APDS9960_RIGHT) Serial.println("SAG");
  delay(50);
}`,
    },
    test: [
      'Kartı 3,3 V ile besle, I2C tarayıcıyla 0x39 adresini gör.',
      'Elini 5 cm’den 20 cm’ye uzaklaştır: yakınlık 255’ten ≈ 0’a düşmeli.',
      'Sensörün üstünden 10 cm yükseklikte elini soldan sağa geçir: “SAG” okunmalı.',
      'Kırmızı ve mavi kâğıt göster: ilgili kanal belirgin biçimde yükselmeli.',
    ],
    trouble: [
      ['begin() başarısız', '5 V verilmiş (yonga bozulmuş olabilir) ya da SDA/SCL ters.'],
      ['Hareket hiç algılanmıyor', 'enableProximity ve enableGesture çağrılmamış, el çok hızlı/uzak ya da VL (PS köprüsü) açık.'],
      ['Yakınlık hep yüksek', 'Üstte cam/plastik kapak IR’yi geri yansıtıyor; arada siyah bölme gerekir.'],
      ['Güneşte çalışmıyor', 'Ortam IR’si fotodiyotları doyuruyor; gölgelik kullan.'],
    ],
    equiv: [
      ['PAJ7620U2', '9 hareket tanır (daire dahil), renk yok.'],
      ['TCS34725', 'Yalnız renk, daha iyi doğruluk ve beyaz LED’li kartlar.'],
      ['VL53L0X', 'Lazer ile mm cinsinden gerçek mesafe.'],
      ['APDS-9930', 'Yalnız yakınlık ve ortam ışığı.'],
    ],
    sim: 'Yakınlık (0 – 255), el hareketi ve önündeki renk özellik panelinden gelir. Adafruit_APDS9960 begin() modül I2C’ye bağlı ve beslemesi ≥ 3 V ise başarılıdır; readProximity yalnız enableProximity sonrası, readGesture yalnız enableGesture sonrası çalışır ve seçilen hareketi bir kez döndürür (hareket “yok”a çekilip yeniden seçilince tekrar okunur, okuma 0,25 s sürer). getColorData seçilen yüzeyin sabit RGBC tablosunu döndürür. Uyarı: VCC 3,6 V üstü. Kazanç/tümleme ayarları, kesmeler, FIFO, ortam ışığının etkisi ve gerçek fotodiyot dinamiği modellenmez.',
  },

  gp2y1010: {
    overview: [
      'Sharp GP2Y1010AU0F, havadaki toz yoğunluğunu ölçen ucuz bir optik sensördür: gövdenin ortasındaki delikten geçen havaya eğik açıyla IR LED ışığı tutulur, toz parçacıkları ışığı saçar ve bir fototransistör bu saçılmayı algılar. Hava temizleyici, klima ve sigara dumanı göstergelerinde kullanılır; 0,8 µm’den büyük parçacıklara duyarlıdır.',
      'Sensör doğrudan ölçüm vermez, zamanlama ister: LED ucu LOW yapılarak LED 0,32 ms süreyle yakılır, çıkış darbe başlangıcından ≈ 0,28 ms sonra en büyük değerine ulaşır ve o an ADC ile örneklenir; darbe 10 ms’de bir tekrarlanır. V-LED ucu 150 Ω seri direnç ve 220 µF kondansatörle beslenir; kondansatör darbe akımını yerel olarak karşılar.',
      'Çıkış temiz havada ≈ 0,9 V’tur (0 – 1,5 V arası örnekten örneğe değişir) ve tipik 0,5 V / (0,1 mg/m³) eğimle artar, ≈ 0,5 mg/m³ civarında doyar. Mutlak doğruluğu düşüktür: her sensörün temiz hava gerilimi (Voc) ayrı ölçülmeli ve kalibre edilmiş bir PM2.5 sensörüyle karşılaştırılmalıdır. Sensör dikey konumda, delik serbestçe hava alacak biçimde monte edilir.',
    ],
    absmax: [
      ['Besleme (VCC)', '−0,3 … 7 V'],
      ['LED ucu giriş gerilimi', '−0,3 … VCC'],
      ['Çalışma sıcaklığı', '−10 … +65 °C'],
      ['Lehimleme sıcaklığı', '260 °C (≤ 10 s)'],
    ],
    elec: [
      ['Besleme (VCC)', '—', '4,5', '5', '5,5', 'V'],
      ['Besleme akımı', 'LED darbe sırasında', '—', '11', '20', 'mA'],
      ['Duyarlılık', '—', '0,35', '0,5', '0,65', 'V/(0,1 mg/m³)'],
      ['Temiz hava çıkışı (Voc)', 'toz yok', '0', '0,9', '1,5', 'V'],
      ['Çıkış (yoğun toz)', '0,5 mg/m³', '3,0', '3,4', '—', 'V'],
      ['LED darbe süresi', 'T = 10 ms', '—', '0,32', '—', 'ms'],
    ],
    package: [
      ['Gövde', '46 × 30 × 17,6 mm, siyah plastik, Ø ≈ 9 mm hava deliği'],
      ['Montaj', 'İki kulak, Ø 4,5 mm delik, 59 mm aralık'],
      ['Konnektör', '6 uçlu JST (1,5 mm adım) + kablo'],
      ['Ağırlık', '≈ 15 g'],
    ],
    formulas: [
      { name: 'Toz yoğunluğu', expr: 'D = (Vo − Voc) / 5 mg/m³', note: '0,5 V / 0,1 mg/m³ eğim; Voc temiz havada ölçülür.' },
      { name: 'ADC → gerilim', expr: 'Vo = ADC · 5 / 1024', note: 'Örneklemeyi darbe içinde 0,28 ms’de yap.' },
      { name: 'Sharp uygulama notu', expr: 'D ≈ 0,17 · Vo − 0,1 mg/m³', note: 'Voc ≈ 0,6 V varsayan yaygın yaklaşım.' },
    ],
    example: {
      title: 'Okunan gerilimden toz yoğunluğu',
      given: ['analogRead = 389 (5 V referans)', 'Ölçülmüş Voc = 0,9 V'],
      steps: ['Vo = 389 · 5 / 1024 ≈ 1,90 V.', 'D = (1,90 − 0,9) / 5 = 0,2 mg/m³ = 200 µg/m³.'],
      result: 'Toz yoğunluğu ≈ 200 µg/m³ (yoğun toz/duman)',
    },
    code: {
      lang: 'cpp',
      title: 'Arduino: GP2Y1010 darbeli ölçüm',
      src: `// V-LED: 150 ohm ile 5V'a, 220 uF ile LED-GND'ye; LED -> D2, VO -> A0
const int ledPin = 2;
const float voc = 0.9;   // temiz havada kendi sensöründe ölçülen değer

void setup() {
  Serial.begin(9600);
  pinMode(ledPin, OUTPUT);
}

void loop() {
  digitalWrite(ledPin, LOW);        // LED yanar
  delayMicroseconds(280);
  int ham = analogRead(A0);         // tepe değeri burada
  delayMicroseconds(40);
  digitalWrite(ledPin, HIGH);       // LED söner
  delayMicroseconds(9680);
  float vo = ham * 5.0 / 1024.0;
  float toz = (vo - voc) / 5.0;     // mg/m3
  if (toz < 0) toz = 0;
  Serial.print(vo, 2); Serial.print(" V  ");
  Serial.print(toz * 1000, 0); Serial.println(" ug/m3");
}`,
    },
    test: [
      'Temiz havada birkaç yüz ölçüm al ve ortalamayı Voc olarak kaydet (0 – 1,5 V arasında olmalı).',
      'Deliğe yakın bir kibrit söndür ya da toz üfle: çıkış belirgin yükselmeli, sonra yavaşça düşmeli.',
      'LED ucunu bağlamadan ölç: çıkış ≈ 0 kalmalı (LED yanmıyor).',
    ],
    trouble: [
      ['Çıkış hep ≈ 0 V', 'LED sürülmüyor (LED ucu boşta HIGH) ya da örnekleme darbe dışında yapılıyor.'],
      ['Okumalar çok gürültülü', '220 µF kondansatör yok/uzak; darbeler beslemeyi çöktürüyor. Birkaç ölçümün ortalamasını al.'],
      ['Temiz havada bile yüksek değer', 'Voc farklı: kendi sensörünü kalibre et; delik içi kirlenmişse temizle.'],
      ['Değerler doyuyor (≈ 3,5 V)', 'Ölçüm aralığı aşıldı (> 0,5 mg/m³).'],
    ],
    equiv: [
      ['Plantower PMS5003', 'Lazerli, fanlı; PM1/PM2.5/PM10 sayımı, seri çıkış.'],
      ['Nova SDS011', 'Lazerli, fanlı; PM2.5/PM10, daha büyük.'],
      ['Sharp GP2Y1014AU0F', 'Aynı ailenin daha duyarlı sürümü.'],
      ['Sensirion SPS30', 'Uzun ömürlü, kalibre PM sensörü (I2C/UART).'],
    ],
    sim: 'Toz yoğunluğu özellik panelinden gelir. LED ucu bir kart pinine bağlıysa ya da LOW’a çekiliyse LED’in darbeli sürüldüğü varsayılır ve VO = (0,9 V + 5 V·D) × VCC/5 (en çok 3,6 V) ≈ 1 kΩ çıkışla verilir; LED sürülmüyorsa VO ≈ 0,1 V. LED kolu darbe doluluğuna (≈ %3,2) karşılık gelen eşdeğer dirençle (≈ 6 kΩ) temsil edilir. Uyarılar: V-LED doğrudan VCC’ye bağlı, LED sürülmüyor, besleme 4,5 – 5,5 V dışında. 0,28 ms örnekleme zamanlaması, darbe dalga biçimi, kondansatörün rolü ve parçacık boyu etkisi modellenmez.',
  },

  mq3: {
    overview: [
      'MQ-3, Winsen’in (Hanwei) ısıtmalı yarı iletken alkol sensörüdür: etanol buharına yüksek, benzine düşük duyarlıdır ve 0,05 – 10 mg/L aralığında kullanılır. Nefes alkol testi deneyleri, fermantasyon izleme ve etanol sızıntı algılama projelerinde yaygındır. Mavi modül kartında sensöre ek olarak yük direnci, LM393 karşılaştırıcı, eşik trimpotu, güç ve algılama LED’leri bulunur.',
      'Sensörün seramik tüpü üzerindeki kalay dioksit (SnO₂) katman, içindeki ısıtıcıyla ≈ 5 V / 150 mA’de ısıtılır. Temiz havada yüzeye tutunan oksijen iletkenliği düşürür; alkol molekülleri bu oksijenle tepkimeye girince direnç (Rs) düşer. Rs ile kart üstü yük direnci (RL) bir gerilim bölücü kurar: AO = VCC · RL / (Rs + RL), alkol arttıkça yükselir. Datasheet eğrisinde Rs/R0 oranı derişimin kuvvet fonksiyonudur (R0: 0,4 mg/L’deki direnç).',
      'DO çıkışı, AO’nun trimpotla ayarlanan eşiği aşmasıyla LOW olur. Sensör ilk kullanımda 24 – 48 saat, her açılışta birkaç dakika ısınmalıdır; okuma sıcaklık ve nemden etkilenir. Bu modül alkolmetre değildir: sonuçlar yalnız göreli karşılaştırma ve eğitim içindir.',
    ],
    absmax: [
      ['Isıtıcı gerilimi', '5 V ± 0,1 V (AC/DC)'],
      ['Devre gerilimi (VC)', '≤ 24 V DC'],
      ['Isıtıcı gücü', '≤ 750 mW'],
      ['Çalışma sıcaklığı', '−10 … +50 °C'],
    ],
    elec: [
      ['Isıtıcı direnci', 'oda sıcaklığı', '—', '31', '—', 'Ω'],
      ['Isıtıcı akımı', 'VH = 5 V', '—', '150', '—', 'mA'],
      ['Algılama direnci (Rs)', '0,4 mg/L alkol', '1', '—', '8', 'MΩ'],
      ['Duyarlılık (Rs oranı)', 'R(0,4 mg/L) / R(1 mg/L)', '—', '≥ 5', '—', '—'],
      ['Önerilen yük direnci', '—', '—', '200', '—', 'kΩ'],
      ['Ön ısınma (ilk)', '—', '24', '—', '48', 'saat'],
    ],
    package: [
      ['Sensör', 'Ø 19,5 mm bakalit taban, çift kat paslanmaz örgü başlık, 6 pin'],
      ['Modül', '≈ 32 × 22 mm, 4 pin (VCC, GND, DO, AO)'],
      ['Ağırlık', '≈ 8 g'],
    ],
    formulas: [
      { name: 'Sensör direnci', expr: 'Rs = RL · (VCC − AO) / AO', note: 'AO ölçülür, RL kart üstü değerdir.' },
      { name: 'Derişim (yaklaşık)', expr: 'C ≈ 0,4 · (Rs / R0)^(−1/0,641) mg/L', note: 'Datasheet eğrisine uyan kuvvet fonksiyonu.' },
      { name: 'Bölücü çıkışı', expr: 'AO = VCC · RL / (Rs + RL)', note: 'Rs düştükçe AO artar.' },
    ],
    example: {
      title: 'AO geriliminden alkol derişimi',
      given: ['VCC = 5 V, RL = 200 kΩ', 'AO = 1,5 V', 'R0 (0,4 mg/L’de, kalibrasyonla) = 1 MΩ'],
      steps: ['Rs = 200 kΩ · (5 − 1,5) / 1,5 ≈ 466,7 kΩ.', 'Rs / R0 ≈ 0,4667.', 'C ≈ 0,4 · 0,4667^(−1,56) ≈ 1,31 mg/L.'],
      result: 'Alkol buharı ≈ 1,3 mg/L (yalnız göreli değerlendirme)',
    },
    code: {
      lang: 'cpp',
      title: 'Arduino: MQ-3 analog ve dijital okuma',
      src: `// AO -> A0, DO -> D7
void setup() {
  Serial.begin(9600);
  pinMode(7, INPUT);
  Serial.println("Isiniyor...");
  delay(2000);   // gerçek sensörde 1 - 3 dakika bekle
}

void loop() {
  int ham = analogRead(A0);
  float ao = ham * 5.0 / 1023.0;
  Serial.print("AO: ");
  Serial.print(ao, 2);
  Serial.print(" V  ");
  if (digitalRead(7) == LOW) Serial.println("ALKOL ALGILANDI");
  else Serial.println("temiz");
  delay(500);
}`,
    },
    test: [
      'Modülü 5 V ile besle; güç LED’i yanmalı, sensör başlığı birkaç dakikada ılınmalı.',
      'Isınınca temiz havadaki AO değerini kaydet.',
      'Kolonyalı pamuğu 2 – 3 cm’ye yaklaştır: AO hızla yükselmeli, eşik aşılınca DO LED’i yanmalı.',
      'Pamuğu uzaklaştır: AO 1 – 2 dakikada temiz hava değerine dönmeli.',
    ],
    trouble: [
      ['AO hiç değişmiyor', 'Sensör ısınmamış ya da ısıtıcı kopuk; ısıtıcı uçları arası ≈ 31 Ω ölçülmeli.'],
      ['Değerler kayıyor', 'Ön ısınma tamamlanmamış, ortam sıcaklığı/nemi değişiyor; R0’ı yeniden belirle.'],
      ['USB bağlantısı kopuyor', 'Isıtıcının 150 mA’i bilgisayar portunu zorluyor; ayrı 5 V kaynak kullan.'],
      ['DO hep LOW', 'Eşik trimpotu çok düşük; temiz havada LED sönene kadar çevir.'],
    ],
    equiv: [
      ['MQ-2', 'LPG/metan/duman; alkole de duyarlı ama seçiciliği düşük.'],
      ['MQ-135', 'Genel hava kalitesi (NH₃, benzen, CO₂ eşdeğeri).'],
      ['TGS2620', 'Figaro’nun alkol/çözücü buharı sensörü; daha kararlı.'],
      ['Elektrokimyasal alkol hücresi', 'Gerçek alkolmetrelerde; çok daha seçici ve doğru.'],
    ],
    sim: 'Alkol derişimi ve eşik trimpotu özellik panelinden gelir. AO, datasheet eğrisine uyan Rs/R0 ≈ (C / 0,4)^(−0,641) bağıntısından kurulan bölücüyle VCC’ye oranlı (1 kΩ çıkış) sürülür; DO, AO yüzdesi eşiği aşınca LOW olur. Isıtıcı 150 mA sabit yük olarak modellenir. Ön ısınma süresi, sıcaklık/nem etkisi, tepki ve toparlanma zamanı, diğer gazlara çapraz duyarlılık modellenmez. Uyarı: besleme 3 V altı.',
  },

  jsnsr04t: {
    overview: [
      'JSN-SR04T, su geçirmez başlıklı ultrasonik mesafe sensörüdür: kart ile dönüştürücü 2,5 m kabloyla ayrılmıştır, böylece başlık su deposuna, kuyuya, araç tamponuna ya da dış ortama yerleştirilebilir. Ölçüm aralığı ≈ 25 – 450 cm’dir; HC-SR04 ile aynı TRIG/ECHO zamanlamasını kullandığından aynı kod ve kütüphanelerle çalışır.',
      'HC-SR04’ten farklı olarak verici ve alıcı aynı dönüştürücüdür. TRIG ucuna ≥ 10 µs (v2.0’da ≈ 20 µs önerilir) HIGH darbe verilince kart 40 kHz’lik bir ses patlaması gönderir, sonra aynı dönüştürücüyle yankıyı dinler; ECHO ucu bu süre boyunca HIGH kalır. Gönderimden sonra dönüştürücü bir süre çınladığından yakın yankılar ayırt edilemez: ≈ 25 cm’lik kör bölge bundan kaynaklanır.',
      'Mesafe, yankı süresinin ses hızıyla çarpılıp ikiye bölünmesiyle bulunur: 20 °C’de cm ≈ µs / 58. Ses hızı sıcaklıkla değiştiğinden (≈ 0,6 m/s/°C) dış ortamda sıcaklık düzeltmesi doğruluğu artırır. Geniş ışın açısı (≈ 75°) dar tank ve borularda duvar yankılarına yol açabilir. Kartın v3.0 sürümünde seri (UART) çıkış kipleri de vardır.',
    ],
    absmax: [
      ['Besleme', '≈ 5,5 V'],
      ['Çalışma sıcaklığı', '−20 … +70 °C'],
      ['Başlık koruma sınıfı', 'Su geçirmez (yalnız dönüştürücü başlığı)'],
      ['TRIG giriş gerilimi', '≤ VCC'],
    ],
    elec: [
      ['Besleme', '—', '3,0', '5', '5,5', 'V'],
      ['Çalışma akımı', 'ölçüm sırasında', '—', '8', '30', 'mA'],
      ['Bekleme akımı', '—', '—', '5', '—', 'mA'],
      ['Ölçüm aralığı', 'düz hedef', '25', '—', '450', 'cm'],
      ['Çözünürlük', '—', '—', '≈ 0,5', '—', 'cm'],
      ['TRIG darbesi', '—', '10', '20', '—', 'µs'],
      ['Ölçüm periyodu', '—', '50', '—', '—', 'ms'],
    ],
    package: [
      ['Kart', '≈ 41 × 28,5 mm, 4 pin (5V, Trig, Echo, GND)'],
      ['Dönüştürücü', 'Ø ≈ 22 mm, 40 kHz, kapalı tip'],
      ['Kablo', '2,5 m, XH-2.54 2 pin konnektör'],
      ['Montaj deliği', 'Ø ≈ 18 mm panel deliği'],
    ],
    formulas: [
      { name: 'Mesafe', expr: 'd = t · c / 2', note: 't: ECHO HIGH süresi, c: ses hızı.' },
      { name: 'Ses hızı', expr: 'c ≈ 331,3 + 0,606 · T m/s', note: 'T °C.' },
      { name: 'Pratik dönüşüm', expr: 'd (cm) ≈ t (µs) / 58', note: '20 °C’de.' },
    ],
    example: {
      title: 'Sıcaklık düzeltmeli mesafe',
      given: ['ECHO süresi 5820 µs', 'Hava sıcaklığı 30 °C (yaz, dış ortam)'],
      steps: ['20 °C varsayımıyla: 5820 / 58 ≈ 100 cm (c = 343,4 m/s ile 99,9 cm).', '30 °C’de c = 331,3 + 0,606 · 30 = 349,48 m/s.', 'd = 0,005820 · 349,48 / 2 ≈ 1,017 m = 101,7 cm.'],
      result: 'Gerçek mesafe ≈ 101,7 cm; düzeltme yapılmasa ≈ 1,8 cm hata',
    },
    code: {
      lang: 'cpp',
      title: 'Arduino: JSN-SR04T ile su deposu seviyesi (NewPing)',
      src: `#include <NewPing.h>

const int TRIG = 9;
const int ECHO = 10;
const int DEPO_DERINLIK = 200;   // cm, sensörden taban

NewPing sonar(TRIG, ECHO, 450);

void setup() {
  Serial.begin(9600);
}

void loop() {
  int d = sonar.ping_cm();       // 0: yankı yok ya da kör bölge
  if (d == 0) Serial.println("Olcum yok");
  else {
    Serial.print("Mesafe: "); Serial.print(d);
    Serial.print(" cm  Su yuksekligi: "); Serial.print(DEPO_DERINLIK - d);
    Serial.println(" cm");
  }
  delay(100);
}`,
    },
    test: [
      'Kartı 5 V ile besle; sensörü 1 m uzaktaki düz bir duvara tut: ≈ 100 cm okunmalı.',
      'Duvara 20 cm’den yaklaş: okuma 0 ya da kararsız olmalı (kör bölge).',
      'Başlığı suya batırmadan su yüzeyine dik tut: yüzey mesafesi düzgün okunmalı.',
    ],
    trouble: [
      ['Hep 0 okunuyor', 'TRIG/ECHO ters, hedef 25 cm’den yakın ya da çok uzakta/eğik; ölçümler arası ≥ 50 ms bekle.'],
      ['Okumalar zıplıyor', 'Dar tank/boru duvarlarından yankı; başlığı ortala ya da yankı borusu kullan.'],
      ['Yakın hedefte sabit ≈ 20 – 25 cm', 'Çınlama (kör bölge); sensörü hedeften uzağa monte et.'],
      ['Kablo uzatınca çalışmıyor', 'Dönüştürücü kablosu uzatmaya duyarlı; kart ile MCU arasındaki kabloyu uzat.'],
    ],
    equiv: [
      ['HC-SR04', 'Ayrı verici/alıcı, 2 cm’ye kadar ölçer; su geçirmez değil.'],
      ['AJ-SR04M', 'Aynı sınıf, düşük güç ve UART kipleri.'],
      ['A02YYUW (DFRobot)', 'Su geçirmez, UART çıkışlı, kör bölge 3 cm.'],
      ['VL53L0X', 'Lazer ToF; kısa menzil, dar ışın, iç ortam.'],
    ],
    sim: 'Hedef mesafesi özellik panelinden gelir. NewPing sınıfı ECHO ucu bu modüle (ya da HC-SR04’e) bağlı, TRIG kart pinine bağlı ve besleme ≥ 3 V ise ping() süresini mesafe × 58,2 µs olarak verir; ping_cm/ping_in kütüphanenin 57 / 146 µs dönüşümüyle yuvarlar. 25 cm’nin altı (kör bölge) ve 450 cm’nin üstü yankısız (0) döner; her ping süre kadar zaman ilerletir. Uyarılar: kör bölge, besleme dışı. Arduino pulseIn() şimdilik yalnız HC-SR04’te çalışır. Işın açısı, yankı gücü, sıcaklık etkisi ve çoklu yankı modellenmez.',
  },

  sen0189: {
    overview: [
      'DFRobot SEN0189, sıvının bulanıklığını (askıda katı madde miktarını) ölçen bir sensördür: bulaşık ve çamaşır makinelerinin durulama kontrolünde kullanılan sondaların aynısıdır. Akvaryum, havuz, su arıtma ve atık su deneylerinde suyun ne kadar berrak olduğunu izlemek için kullanılır. Set, sonda ile analog/dijital seçmeli dönüştürücü karttan oluşur.',
      'Sondanın iki kolu arasında karşılıklı bir IR LED ve fototransistör bulunur. Sıvıdaki parçacıklar ışığı saçar ve soğurur; bulanıklık arttıkça alıcıya ulaşan ışık, dolayısıyla çıkış gerilimi azalır. DFRobot’un 5 V için verdiği eğri: NTU = −1120,4·V² + 5742,3·V − 4352,9 (≈ 2,5 – 4,2 V arası). Temiz suda çıkış ≈ 4,1 – 4,2 V’tur.',
      'Karttaki sürgülü anahtar analog (A) ve dijital (D) çıkış arasında seçim yapar; dijital kipte trimpotla ayarlanan eşiğe göre çıkış HIGH ya da LOW olur. Sondanın üst kısmı su geçirmez değildir, yalnız alt kolları sıvıya daldırılmalıdır. Ortam ışığı ve hava kabarcıkları okumayı bozar; ölçüm koyu bir kapta yapılmalı, eğri her sonda için kendi temiz su değeriyle düzeltilmelidir.',
    ],
    absmax: [
      ['Besleme', '≈ 5,5 V'],
      ['Çalışma sıcaklığı', '5 … 90 °C'],
      ['Saklama sıcaklığı', '−10 … 90 °C'],
      ['Daldırma', 'Yalnız sonda kolları (üst kısım su geçirmez değil)'],
    ],
    elec: [
      ['Besleme', '—', '—', '5', '—', 'V'],
      ['Akım', '—', '—', '—', '40', 'mA'],
      ['Analog çıkış', '0 NTU (temiz su)', '4,1', '4,2', '—', 'V'],
      ['Analog çıkış', '3000 NTU', '—', '2,5', '—', 'V'],
      ['Tepki süresi', '—', '—', '—', '500', 'ms'],
      ['Yalıtım direnci', '—', '100', '—', '—', 'MΩ'],
    ],
    package: [
      ['Dönüştürücü kart', '38 × 28 mm, 3 pin (A, +, −), A/D anahtarı, trimpot'],
      ['Sonda', 'Kollu optik sonda, XH-3 konnektörlü kablo'],
      ['Ağırlık', '≈ 30 g'],
    ],
    formulas: [
      { name: 'Bulanıklık (DFRobot)', expr: 'NTU = −1120,4·V² + 5742,3·V − 4352,9', note: '5 V besleme, 2,5 – 4,2 V aralığı; altında 3000 NTU’ya sınırla.' },
      { name: 'ADC → gerilim', expr: 'V = ADC · 5 / 1023', note: '10 bit Arduino.' },
      { name: 'Sıfır düzeltmesi', expr: 'V′ = V + (4,2 − V_temiz)', note: 'Kendi sondanın temiz sudaki değeriyle kaydırma.' },
    ],
    example: {
      title: 'Ölçülen gerilimden NTU',
      given: ['Çıkış gerilimi 3,5 V (5 V besleme)'],
      steps: ['V² = 12,25.', 'NTU = −1120,4 · 12,25 + 5742,3 · 3,5 − 4352,9 ≈ 2020,2.'],
      result: 'Bulanıklık ≈ 2020 NTU (çok bulanık su)',
    },
    code: {
      lang: 'cpp',
      title: 'Arduino: SEN0189 bulanıklık ölçümü',
      src: `// A -> A0, + -> 5V, - -> GND; karttaki anahtar A konumunda
void setup() {
  Serial.begin(9600);
}

void loop() {
  int ham = analogRead(A0);
  float v = ham * 5.0 / 1023.0;
  float ntu = -1120.4 * v * v + 5742.3 * v - 4352.9;
  if (v < 2.5) ntu = 3000;
  if (ntu < 0) ntu = 0;
  Serial.print(v, 2); Serial.print(" V  ");
  Serial.print(ntu, 0); Serial.println(" NTU");
  delay(500);
}`,
    },
    test: [
      'Sondayı temiz musluk suyuna daldır: ≈ 4,1 – 4,2 V okunmalı.',
      'Suya birkaç damla süt ekleyip karıştır: gerilim belirgin biçimde düşmeli.',
      'Anahtarı D’ye al, trimpotu çevir: belirli bir bulanıklıkta çıkış HIGH ↔ LOW değişmeli.',
    ],
    trouble: [
      ['Temiz suda 4,2 V’tan düşük', 'Sonda kirli ya da ortam ışığı giriyor; temizle, koyu kapta ölç, sıfır düzeltmesi yap.'],
      ['Okuma dalgalanıyor', 'Hava kabarcıkları ya da akıntı; sondayı sabitle, birkaç ölçümün ortalamasını al.'],
      ['Çıkış hep 0 ya da 5 V', 'Anahtar D konumunda; analog ölçüm için A’ya al.'],
      ['Sonda arızalandı', 'Üst kısım suya batırılmış; yalnız kolları daldır.'],
    ],
    equiv: [
      ['TSD-10 (Amphenol)', 'Aynı tip çamaşır makinesi sondası.'],
      ['TSW-30', 'Daha geniş aralıklı ticari bulanıklık sondası.'],
      ['Laboratuvar türbidimetresi', 'Kalibre, ISO 7027 uyumlu ölçüm.'],
    ],
    sim: 'Bulanıklık, kart anahtarı ve dijital eşik özellik panelinden gelir. Analog kipte A ucu, DFRobot eğrisinin tersinden hesaplanan gerilimi (0 NTU ≈ 4,2 V, 3000 NTU ≈ 2,63 V) 5 V’a oranlı ve ≈ 1 kΩ çıkışla verir; dijital kipte bulanıklık eşiğin altındaysa HIGH, üstündeyse LOW. Sonda yaklaşık 40 mA çeker. Uyarı: besleme 4,5 – 5,5 V dışında. Ortam ışığı, kabarcık, sıcaklık etkisi ve sondalar arası fark modellenmez.',
  },

  ph4502c: {
    overview: [
      'PH-4502C, cam elektrotlu bir pH sondası (BNC konnektörlü, E-201-C tipi) ile yükselteç kartından oluşan ucuz bir pH ölçüm setidir. Akvaryum, hidroponik tarım, havuz suyu ve okul laboratuvarı deneylerinde çözeltinin asitliğini ölçmek için kullanılır. Kartta TLC4502 ve LM358 op-amp’ları, iki trimpot (pH ofseti ve sınır eşiği), güç ve sınır LED’leri bulunur.',
      'Cam elektrotun ince zarı, içindeki tampon çözelti ile ölçülen çözelti arasındaki hidrojen iyonu farkına göre bir gerilim üretir: Nernst denklemine göre 25 °C’de ≈ −59,16 mV/pH, pH 7’de ≈ 0 mV. Elektrotun iç direnci ≈ 100 MΩ olduğundan sinyal çok yüksek empedanslı bir op-amp ile tamponlanır, ≈ 3 kat yükseltilir ve 2,5 V ofsete bindirilir: PO ≈ 2,5 V @ pH 7, ≈ −0,18 V/pH.',
      'Kullanmadan önce iki nokta kalibrasyonu yapılır: sonda pH 7 tampon çözeltisindeyken ofset trimpotu PO = 2,5 V olacak biçimde ayarlanır, ardından pH 4 (ya da 10) çözeltisiyle eğim ölçülür. Eğim sıcaklıkla değişir (mutlak sıcaklıkla orantılı); TO çıkışı kart üstü termistörden sıcaklık bilgisi verir. DO çıkışı, sınır trimpotuyla ayarlanan pH eşiği aşılınca durum değiştirir.',
    ],
    absmax: [
      ['Besleme', '5 V ± 0,2 V (≈ 5,5 V)'],
      ['Sonda sıcaklığı', '0 … 60 °C'],
      ['Sonda basıncı', '≈ 0,6 MPa'],
      ['Çıkış akımı (PO)', '≈ 5 mA'],
    ],
    elec: [
      ['Besleme', '—', '4,8', '5', '5,2', 'V'],
      ['Akım', '—', '—', '5', '10', 'mA'],
      ['Ölçüm aralığı', '—', '0', '—', '14', 'pH'],
      ['Sonda eğimi', '25 °C', '−54', '−59,16', '—', 'mV/pH'],
      ['PO çıkışı', 'pH 7, kalibre', '—', '2,5', '—', 'V'],
      ['PO eğimi', '25 °C', '—', '−0,18', '—', 'V/pH'],
      ['Tepki süresi', '%95', '—', '—', '60', 's'],
    ],
    package: [
      ['Kart', '≈ 42 × 32 mm, 6 pin (To, Do, Po, G, G, V+), BNC dişi'],
      ['Sonda', 'E-201-C, Ø 12 mm, cam ucu, ≈ 1 m kablo, BNC fiş'],
      ['Trimpotlar', 'İki çok turlu: pH ofseti ve sınır eşiği'],
    ],
    formulas: [
      { name: 'Nernst eğimi', expr: 'S = −2,303·R·T / F ≈ −0,1984·T(K) mV/pH', note: '25 °C’de −59,16 mV/pH.' },
      { name: 'Kart çıkışından pH', expr: 'pH = 7 + (V7 − PO) / |eğim|', note: 'V7 ≈ 2,5 V, |eğim| ≈ 0,1775 V/pH.' },
      { name: 'İki nokta kalibrasyonu', expr: 'eğim = (V4 − V7) / (4 − 7)', note: 'V4, V7: tampon çözeltilerde okunan PO.' },
      { name: 'Sıcaklık dengelemesi', expr: 'eğim(T) = eğim(25 °C) · (T + 273,15) / 298,15', note: 'Mutlak sıcaklıkla orantılı.' },
    ],
    example: {
      title: 'İki nokta kalibrasyonu ve ölçüm',
      given: ['pH 7 tamponunda PO = 2,52 V', 'pH 4 tamponunda PO = 3,05 V', 'Ölçülen çözeltide PO = 1,80 V'],
      steps: ['Eğim = (3,05 − 2,52) / (4 − 7) ≈ −0,1767 V/pH.', 'pH = 7 + (1,80 − 2,52) / (−0,1767) ≈ 11,08.', 'Kalibrasyonsuz varsayımla (2,5 V, 0,1775 V/pH) 1,96 V ≈ pH 10,04 olurdu; kalibrasyon şarttır.'],
      result: 'Çözelti pH ≈ 11,1 (bazik)',
    },
    code: {
      lang: 'cpp',
      title: 'Arduino: PH-4502C ortalamalı pH ölçümü',
      src: `// Po -> A0, V+ -> 5V, G -> GND
const float V7 = 2.50;     // pH 7 tamponunda okunan gerilim
const float EGIM = 0.1775; // V/pH (pH 4 ile kalibre et)

void setup() {
  Serial.begin(9600);
}

void loop() {
  long toplam = 0;
  for (int i = 0; i < 10; i++) { toplam += analogRead(A0); delay(10); }
  float v = toplam / 10.0 * 5.0 / 1024.0;
  float ph = 7 + (V7 - v) / EGIM;
  Serial.print("PO: "); Serial.print(v, 3);
  Serial.print(" V  pH: "); Serial.println(ph, 2);
  delay(1000);
}`,
    },
    test: [
      'BNC’ye sonda takmadan iç ucu dış gövdeye kısa devre et: PO pH 7’ye karşılık gelen ≈ 2,5 V olmalı (ofset trimpotuyla ayarla).',
      'Sondayı pH 7 tamponuna daldır, 1 dk bekle; ≈ 2,5 V okunmalı.',
      'Saf suyla durula, pH 4 tamponuna daldır: ≈ 3,0 V okunmalı; eğim 0,16 – 0,18 V/pH arasında olmalı.',
    ],
    trouble: [
      ['Değer hiç değişmiyor', 'Sonda kurumuş ya da cam ucu kırık; KCl saklama çözeltisinde birkaç saat beklet.'],
      ['Okuma yavaşça kayıyor', 'Elektrot dengeye gelmemiş ya da kablo/el teması gürültü yapıyor; 1 – 2 dk bekle, ortalama al.'],
      ['Eğim çok düşük (< 0,15 V/pH)', 'Elektrot yaşlanmış; yenisiyle değiştir.'],
      ['Okumalar pompa/ısıtıcı çalışınca bozuluyor', 'Toprak döngüsü; ölçüm sırasında cihazları kapat ya da yalıtımlı ölçüm modülü kullan.'],
    ],
    equiv: [
      ['DFRobot SEN0161 (Gravity pH)', 'Benzer kart, hazır kalibrasyon kodu.'],
      ['Atlas Scientific EZO-pH', 'I2C/UART, yalıtımlı, laboratuvar sınıfı.'],
      ['pH kalem metre', 'El tipi, kalibrasyonlu bağımsız ölçüm.'],
    ],
    sim: 'pH, sıcaklık ve DO sınırı özellik panelinden gelir. PO ucu VCC/2 − 0,1775·(pH − 7)·(T + 273,15)/298,15 gerilimini (LM358 salınımıyla 0,02 V … VCC − 1,4 V arasında) ≈ 1 kΩ çıkışla verir; TO, 10 kΩ NTC (B 3950) + 10 kΩ bölücüsüyle yaklaşık gösterilir; DO, pH sınırın üstündeyken LOW, altındayken HIGH’tır (modelin seçimi). İki GND kart üstünde ortaktır. Uyarı: besleme 4,5 – 5,5 V dışında. Elektrot yaşlanması, tepki süresi, ofset trimpotu ve yüksek empedans gürültüsü modellenmez.',
  },

  zmpt101b: {
    overview: [
      'ZMPT101B modülü şebeke (AC) gerilimini yalıtarak ölçmek için kullanılır: mikro gerilim transformatörü ZMPT101B, op-amp yükselteci ve ofset devresi tek karttadır. Ev enerji ölçerleri, gerilim düşüklüğü/yüksekliği alarmları ve SCT-013 akım trafosuyla birlikte güç ve güç faktörü ölçümünde kullanılır.',
      'L–N gerilimi kart üstündeki seri dirençlerle primerde ≈ 2 mA’lik bir akıma çevrilir; ZMPT101B 1:1 (2 mA : 2 mA) akım transformatörüdür ve bu akımı 4 kV yalıtımla sekondere aktarır. LM358, sekonder akımını gerilime çevirip yükseltir ve VCC/2 ofsete bindirir: OUT = VCC/2 + kazanç × v(t). Çok turlu trimpot kazancı ayarlar.',
      'Arduino, OUT’u periyot boyunca hızlıca örnekler; ofset çıkarılıp kareler ortalaması alınarak RMS değer bulunur ve bilinen bir gerilimle bulunan kalibrasyon katsayısıyla volta çevrilir. Kazanç, sinüsün tepeleri 0 V ile LM358’in çıkabildiği VCC − 1,5 V arasında kalacak biçimde ayarlanmalıdır. Klemens tarafı şebeke gerilimindedir: modül kutu içinde kullanılmalı, enerji varken dokunulmamalıdır.',
    ],
    absmax: [
      ['Giriş gerilimi', '≈ 250 V RMS (modül)'],
      ['Transformatör yalıtımı', '4000 V AC (1 dk)'],
      ['Primer akımı', '≈ 2 mA anma, 10 mA kısa süreli'],
      ['Besleme', '≈ 5,5 V'],
    ],
    elec: [
      ['Besleme', '—', '—', '5', '5,5', 'V'],
      ['Akım', '—', '—', '4', '—', 'mA'],
      ['Transformatör oranı', '—', '—', '1000:1000', '—', 'sarım'],
      ['Anma primer akımı', '—', '—', '2', '—', 'mA'],
      ['Doğrusallık', '%20 – 120 anma', '—', '0,2', '—', '%'],
      ['Faz kayması', '2 mA, 100 Ω yük', '—', '≤ 20', '—', 'dk (açı)'],
      ['Çıkış ofseti', '—', '—', 'VCC/2', '—', 'V'],
    ],
    package: [
      ['Modül', '≈ 49 × 19 mm, 2 pin klemens (5,08 mm) + 4 pin başlık'],
      ['Transformatör', 'ZMPT101B, ≈ 18 × 15 × 11 mm, PCB montaj'],
      ['Trimpot', '3296W çok turlu, 10 kΩ'],
    ],
    formulas: [
      { name: 'Çıkış', expr: 'OUT(t) = VCC/2 + k · v(t)', note: 'k: kazanç (V/V), trimpotla ayarlı.' },
      { name: 'RMS (örnekli)', expr: 'V_RMS = √(Σ(xᵢ − ofset)² / N)', note: 'Tam periyotlar boyunca.' },
      { name: 'Kalibrasyon katsayısı', expr: 'K = V_şebeke / V_RMS,ADC', note: 'Multimetreyle bilinen gerilimde bulunur.' },
      { name: 'Kırpılmama koşulu', expr: 'k · V_tepe < VCC/2 − 1,5 V', note: 'LM358 üst sınırı (5 V’ta ±1 V).' },
    ],
    example: {
      title: 'Kalibrasyon katsayısı',
      given: ['Şebeke 230 V RMS (multimetre)', 'Kazanç 3 mV/V (k = 0,003)', 'Arduino 10 bit ADC, 5 V referans'],
      steps: ['Çıkış RMS = 230 · 0,003 = 0,69 V; tepe ≈ 0,976 V (kırpılmaz).', 'ADC RMS sayımı ≈ 0,69 / 5 · 1024 ≈ 141,3.', 'K = 230 / 141,3 ≈ 1,628 V/sayım.'],
      result: 'Gerilim = 1,628 × (ADC RMS sayımı)',
    },
    code: {
      lang: 'cpp',
      title: 'Arduino: ZMPT101B ile şebeke RMS gerilimi',
      src: `// OUT -> A0. K: bilinen gerilimle bulunan kalibrasyon katsayısı
const float K = 1.628;

void setup() {
  Serial.begin(9600);
}

void loop() {
  long toplam = 0;
  int n = 0;
  unsigned long t0 = millis();
  while (millis() - t0 < 100) {          // 5 tam periyot (50 Hz)
    int a = analogRead(A0) - 512;        // VCC/2 ofsetini çıkar
    toplam += (long)a * a;
    n++;
  }
  float rms = sqrt((float)toplam / n);
  Serial.print("Sebeke: ");
  Serial.print(rms * K, 1);
  Serial.println(" V");
  delay(500);
}`,
    },
    test: [
      'Klemens boşken OUT’u multimetreyle ölç: ≈ VCC/2 (2,5 V) olmalı.',
      'Osiloskopla OUT’u izle (izole prob ya da yalnız çıkış tarafı): şebekede temiz bir sinüs görülmeli, tepeler kırpılmamalı.',
      'Bilinen şebeke gerilimiyle K katsayısını bul; başka bir anda multimetre ile ±%1 içinde uyumu kontrol et.',
    ],
    trouble: [
      ['Okuma hep sıfıra yakın', 'Ofset çıkarılmamış ya da örnekleme periyodu kısa; tam periyotlar boyunca örnekle.'],
      ['Sinüs tepeleri düz', 'Kazanç çok yüksek, LM358 kırpıyor; trimpotu azalt.'],
      ['Değer gürültülü, zıplıyor', 'Besleme gürültüsü; VCC’ye kondansatör ekle, daha uzun pencere ve ortalama kullan.'],
      ['Güç faktörü hesabı yanlış', 'Transformatör ve örnekleme gecikmesi faz kaydırıyor; faz düzeltmesi uygula.'],
    ],
    equiv: [
      ['Gerilim trafosu + bölücü', 'Klasik yöntem (OpenEnergyMonitor 9 V AC adaptör).'],
      ['HLW8012 / BL0937', 'Tümleşik enerji ölçüm yongası (akım + gerilim + güç).'],
      ['PZEM-004T', 'Hazır yalıtımlı enerji ölçer modülü (UART).'],
    ],
    sim: 'L–N gerilimi devreden okunur; giriş ≈ 115 kΩ yük olarak bağlanır. OUT = VCC/2 + kazanç × (vL − vN), LM358 sınırlarıyla 0,02 V … VCC − 1,5 V arasında, ≈ 100 Ω çıkışla verilir (anlık, transformatör ideal). Uyarılar: tepe kazançla VCC/2’yi aşıyorsa “çıkış kırpılıyor”, giriş 250 V RMS üstü, besleme 4,5 – 5,5 V dışı. Transformatörün faz kayması, doğrusalsızlığı, gürültü ve sıcaklık etkisi modellenmez.',
  },

  sct013: {
    overview: [
      'YHDC SCT-013, ayrık çekirdekli (kıskaç) akım transformatörüdür: kablo kesilmeden, ölçülecek tek iletkenin etrafına takılır ve AC akımı yalıtılmış olarak ölçer. Ev enerji izleme (OpenEnergyMonitor), makine çalışma algılama, güneş inverteri ve şarj istasyonu akım ölçümünde en yaygın sensördür. Çıktı 3,5 mm stereo jaklı kablodan alınır.',
      'Kıskacın ferrit çekirdeği iletkeni tek sarımlı primer olarak çevreler; sekonder sarımda primer akımın 1/N’i kadar akım indüklenir (SCT-013-000’da N = 2000: 100 A → 50 mA). -005, -030 gibi gerilim çıkışlı sürümlerde içeride bir yük (burden) direnci vardır ve tam ölçekte 1 V verir. -000 sürümü akım çıkışlıdır; dışına uygun yük direnci bağlanmalıdır. Yalnız değişen akımda çalışır; DC akımda çıkış sıfırdır.',
      'Mikrodenetleyici ADC’si negatif gerilim ölçemediğinden çıkış iki eşit dirençle (ör. 2 × 10 kΩ) ve bir kondansatörle VCC/2 ofsetine oturtulur; örneklenen değerlerden RMS hesaplanır (EmonLib bunu yapar). Kıskaç yalnız faz ya da yalnız nötr iletkenine takılmalıdır: ikisi birden geçerse alanlar birbirini götürür. Sekonderi açık bırakılan akım transformatörü tehlikeli gerilim üretebilir.',
    ],
    absmax: [
      ['Primer akımı', '-005: 5 A, -030: 30 A, -000: 100 A (RMS, sürekli)'],
      ['Yalıtım (dielektrik dayanım)', '6 kV AC, 1 dk'],
      ['Çalışma sıcaklığı', '−25 … +70 °C'],
      ['Primer iletken çapı', '≤ 13 mm'],
    ],
    elec: [
      ['Çıkış (-030)', '30 A RMS', '—', '1', '—', 'V'],
      ['Çıkış (-005)', '5 A RMS', '—', '1', '—', 'V'],
      ['Çıkış (-000)', '100 A RMS', '—', '50', '—', 'mA'],
      ['Doğrusallık', '%10 – 120 anma', '−3', '—', '+3', '%'],
      ['Frekans', '—', '50', '—', '1000', 'Hz'],
      ['İç yük direnci (-030)', '—', '—', '≈ 62', '—', 'Ω'],
    ],
    package: [
      ['Gövde', '≈ 31 × 49 × 23 mm, siyah ABS, menteşeli kıskaç'],
      ['Açıklık', '13 × 13 mm'],
      ['Kablo', '1 m, 3,5 mm stereo jak (uç: çıkış, gövde: ortak)'],
      ['Ağırlık', '≈ 50 g'],
    ],
    formulas: [
      { name: 'Akım (-030)', expr: 'I_RMS = V_RMS · 30 A/V', note: '1 V ↔ 30 A.' },
      { name: 'Sekonder akımı (-000)', expr: 'Is = Ip / 2000', note: '100 A → 50 mA.' },
      { name: 'Yük direnci seçimi', expr: 'R = (Vref/2) / (Ip,tepe / N)', note: 'Tepe ADC aralığının yarısını aşmasın.' },
      { name: 'Görünür güç', expr: 'S = V_RMS · I_RMS (VA)', note: 'Gerçek güç için gerilim de örneklenir.' },
    ],
    example: {
      title: 'SCT-013-000 için yük direnci ve -030 ölçümü',
      given: ['-000: en çok 100 A RMS, Arduino 5 V (ofset 2,5 V)', '-030 ile ölçülen çıkış 0,25 V RMS, şebeke 230 V'],
      steps: ['Tepe primer akımı 100 · √2 ≈ 141,4 A → sekonder tepe 141,4 / 2000 ≈ 70,7 mA.', 'R = 2,5 V / 0,0707 A ≈ 35,4 Ω → bir alt standart değer 33 Ω.', '-030: I = 0,25 · 30 = 7,5 A → S ≈ 230 · 7,5 = 1725 VA.'],
      result: 'Yük direnci 33 Ω; -030 ölçümünde ≈ 7,5 A (≈ 1,7 kVA)',
    },
    code: {
      lang: 'cpp',
      title: 'Arduino: SCT-013-030 RMS akım (ofset devreli, EmonLib’siz)',
      src: `// Jak ucu -> A0 (2 x 10k bölücü + 10 uF ile 2,5 V ofset), gövde -> ofset noktası
const float AMPER_PER_VOLT = 30.0;   // SCT-013-030: 30 A / 1 V

void setup() {
  Serial.begin(9600);
}

void loop() {
  long toplam = 0;
  int n = 0;
  unsigned long t0 = millis();
  while (millis() - t0 < 200) {        // 10 periyot
    int a = analogRead(A0) - 512;
    toplam += (long)a * a;
    n++;
  }
  float vrms = sqrt((float)toplam / n) * 5.0 / 1024.0;
  float irms = vrms * AMPER_PER_VOLT;
  Serial.print("Akim: "); Serial.print(irms, 2);
  Serial.print(" A  Guc: "); Serial.print(irms * 230.0, 0);
  Serial.println(" VA");
  delay(1000);
}`,
    },
    test: [
      '-030’un jak uçları arasını ölç: ≈ 60 Ω civarı iç yük direnci görülmeli (-000’da sargı direnci ≈ 100 Ω civarı, yük yok).',
      'Kıskacı bilinen bir yükün (ör. 2000 W ısıtıcı) tek iletkenine tak: AC mV kademesinde ≈ 0,29 V (≈ 8,7 A) okunmalı.',
      'İletkeni kıskaçtan iki kez geçir: okuma iki katına çıkmalı.',
    ],
    trouble: [
      ['Okuma sıfır', 'Kıskaç faz ve nötrü birlikte saran kabloya takılmış; tek iletkene tak.'],
      ['Eksi yarım dalga kayıp', 'ADC için ofset devresi yok; çıkışı VCC/2’ye oturt.'],
      ['Düşük akımda gürültülü okuma', 'Çözünürlük yetersiz; iletkeni birkaç tur geçir ya da daha küçük ölçekli model (-005) kullan.'],
      ['-000 ile yüksek, tehlikeli gerilim', 'Yük direnci takılmamış; sekonderi asla açık bırakma.'],
    ],
    equiv: [
      ['ACS712', 'Hall etkili, devreye seri bağlanır; DC de ölçer, yalıtım daha az.'],
      ['SCT-013-100 / -050', 'Farklı ölçekli sürümler.'],
      ['Rogowski bobini', 'Çok yüksek akım, doymaz; entegratör gerekir.'],
      ['PZEM-004T', 'Akım trafosu ile hazır enerji ölçer.'],
    ],
    sim: 'Kıskaçtan geçen iletken I+ → I− arasında 1 mΩ’luk yol olarak modellenir; sekonder, primer akımın 1/N’i kadar (N = 1800, -000’da 2000) ideal bir akım kaynağıdır. -005 ve -030 sürümlerinde iç yük direnci tam ölçekte 1 V verecek değerdedir (360 Ω, 60 Ω); -000’da yük dışarıdan bağlanır, yoksa ≈ 22 V korumaya kadar yükselir ve uyarı verilir. DC akım da (ideal transformatör olarak) aktarılır; çekirdek doyması, faz kayması ve doğrusalsızlık modellenmez — yalnız aralık aşımı uyarısı vardır.',
  },

  ccs811: {
    overview: [
      'CCS811, ScioSense’in (eski ams) dijital iç ortam hava kalitesi sensörüdür: ısıtmalı metal oksit (MOX) gaz algılayıcısını ve onu süren bir mikrodenetleyiciyi tek LGA kılıfta toplar. Uçucu organik bileşiklerin toplamını (TVOC, ppb) ölçer ve bundan eşdeğer CO₂ (eCO₂, ppm) tahmin eder. Ofis ve sınıf havalandırma uyarıları, akıllı ev ve hava temizleyici projelerinde kullanılır.',
      'Algılayıcı yüzeyi ısıtıcıyla ≈ 300 °C’ye ısıtılır; VOC molekülleri yüzeydeki oksijenle tepkimeye girerek direnci düşürür. Yonga içi algoritma bu değişimi TVOC ve eCO₂ değerine çevirir; ölçüm kipleri 1 s, 10 s, 60 s ve ham 250 ms’dir. Doğruluk için ortamın sıcaklık ve nemi ENV_DATA yazmacıyla bildirilmeli ve öğrenilen taban çizgisi (baseline) zaman zaman kaydedilmelidir.',
      'eCO₂ gerçek CO₂ ölçümü değildir: insan kaynaklı VOC ile CO₂’nin birlikte arttığı varsayımına dayanır; boya, alkol ya da parfüm buharı da eCO₂’yi yükseltir. Gerçek CO₂ için NDIR ya da fotoakustik sensör gerekir. CJMCU-811 kartında WAK (uyandırma) ucu LOW olmadan yonga I2C’ye cevap vermez; ADD ucu adresi (0x5A / 0x5B) seçer. Sensör her açılışta ≈ 20 dk ısınır, ilk kullanımda 48 saat alıştırma ister.',
    ],
    absmax: [
      ['Besleme (VDD)', '−0,3 … 5,5 V (mutlak); çalışma ≤ 3,6 V'],
      ['Mantık uçları', '−0,3 … VDD + 0,3 V'],
      ['Çalışma sıcaklığı', '−40 … +85 °C'],
      ['ESD (HBM)', '±2 kV'],
    ],
    elec: [
      ['Besleme (VDD)', '—', '1,8', '3,3', '3,6', 'V'],
      ['Akım (kip 1, 1 s)', 'ısıtıcı açık', '—', '30', '—', 'mA'],
      ['Ortalama güç (kip 3, 60 s)', '—', '—', '1,2', '—', 'mW'],
      ['Uyku akımı', 'WAK HIGH', '—', '19', '—', 'µA'],
      ['eCO₂ aralığı', '—', '400', '—', '8192', 'ppm'],
      ['TVOC aralığı', '—', '0', '—', '1187', 'ppb'],
      ['I2C saat frekansı', 'saat uzatmalı', '—', '—', '400', 'kHz'],
    ],
    package: [
      ['Kılıf', 'LGA-10, 2,7 × 4,0 × 1,1 mm, üstte gaz açıklığı'],
      ['Modül (CJMCU-811)', '≈ 21 × 15,5 mm, 8 pin, 2 montaj deliği'],
      ['I2C adresi', '0x5A (ADD GND) / 0x5B (ADD VCC)'],
      ['HW_ID', '0x81'],
    ],
    formulas: [
      { name: 'Nem kodlaması (ENV_DATA)', expr: 'H = RH · 512', note: '%50 → 25600 (0x6400).' },
      { name: 'Sıcaklık kodlaması', expr: 'T_kod = (T + 25) · 512', note: '25 °C → 25600 (0x6400).' },
      { name: 'Havalandırma kuralı', expr: 'eCO₂ > 1000 ppm → havalandır', note: 'İç ortam için yaygın eşik.' },
    ],
    example: {
      title: 'Ortam verisini sensöre bildirmek',
      given: ['Ortam: 25 °C, %50 bağıl nem (SHT31/BME280 ile ölçülmüş)'],
      steps: ['Nem: 50 · 512 = 25600 → 0x6400.', 'Sıcaklık: (25 + 25) · 512 = 25600 → 0x6400.', 'ENV_DATA’ya 0x64 0x00 0x64 0x00 yazılır (setEnvironmentalData(50, 25)).'],
      result: 'Sensör algoritması 25 °C / %50 RH’a göre düzeltme yapar',
    },
    code: {
      lang: 'cpp',
      title: 'Arduino: CCS811 eCO₂ / TVOC (Adafruit_CCS811)',
      src: `#include "Adafruit_CCS811.h"

Adafruit_CCS811 ccs;   // WAK ucunu GND'ye bağlamayı unutma!

void setup() {
  Serial.begin(9600);
  if (!ccs.begin()) {
    Serial.println("CCS811 bulunamadi (WAK LOW mu?)");
    while (1) delay(10);
  }
  while (!ccs.available());
}

void loop() {
  if (ccs.available()) {
    if (!ccs.readData()) {
      Serial.print("eCO2: "); Serial.print(ccs.geteCO2());
      Serial.print(" ppm  TVOC: "); Serial.print(ccs.getTVOC());
      Serial.println(" ppb");
    } else {
      Serial.println("Okuma hatasi");
    }
  }
  delay(500);
}`,
    },
    test: [
      'WAK’ı GND’ye bağla, I2C tarayıcıyla 0x5A (ADD → VCC ise 0x5B) adresini gör.',
      '20 dk ısındıktan sonra temiz odada eCO₂ ≈ 400 – 600 ppm, TVOC birkaç ppb olmalı.',
      'Yanına bir kolonya ya da tahta kalemi tut: TVOC ve eCO₂ hızla yükselmeli, sonra dakikalar içinde düşmeli.',
    ],
    trouble: [
      ['begin() başarısız', 'WAK boşta/HIGH (yonga uyuyor), ADD durumu adresle uyuşmuyor ya da 5 V verilmiş.'],
      ['Değerler hep 400 / 0', 'Isınma tamamlanmadı ya da taban çizgisi yanlış öğrenildi; birkaç saat çalıştır, baseline’ı kaydet.'],
      ['ESP8266’da okuma hataları', 'Yonga I2C saat uzatması kullanır; Wire.setClockStretchLimit ile süreyi artır.'],
      ['eCO₂ gerçek CO₂ ölçerle uyuşmuyor', 'Beklenen: eCO₂ VOC’tan tahmindir; gerçek CO₂ için NDIR sensör kullan.'],
    ],
    equiv: [
      ['ENS160', 'ScioSense’in halefi; daha iyi algoritma, AQI çıkışı.'],
      ['SGP30 / SGP40', 'Sensirion MOX sensörleri (SGP40: VOC indeksi).'],
      ['SCD40', 'Fotoakustik gerçek CO₂ ölçümü.'],
      ['MH-Z19B', 'NDIR gerçek CO₂, UART/PWM.'],
    ],
    sim: 'eCO₂ ve TVOC özellik panelinden gelir. Adafruit_CCS811 begin() modül I2C’ye bağlı, beslemesi ≥ 3 V, WAK ucu LOW (bağlı ve < 0,3·VCC), RST LOW değil ve adres ADD ucuna uyuyorsa (boşta/GND 0x5A, VCC 0x5B) başarılıdır. Kip 1’deki gibi available() en erken 1 s’de bir veri hazır der; readData ilk 60 s’de değerleri taban (400 ppm / 0 ppb) ile panel değeri arasında yarı yarıya gösterir (ısınma benzetimi), sonra panel değerini verir. Isıtıcı 30 mA yük olarak modellenir. Uyarılar: 3,6 V üstü, WAK LOW değil. Gerçek algoritma, setEnvironmentalData’nın etkisi, baseline ve kesme eşikleri modellenmez.',
  },
};
