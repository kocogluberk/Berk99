// Ayrıntılı teknik bilgi kartı içerikleri (r5d: ekranlar, motorlar ve sürücüler). Biçim: ./index.js başındaki açıklama.
export const MORE = {
  st7735: {
    overview: [
      '1,8 inçlik ST7735 kartı, 128 × 160 piksel çözünürlüklü renkli bir TFT LCD ekrandır. Her piksel 16 bit renk (RGB565: 5 bit kırmızı, 6 bit yeşil, 5 bit mavi) taşır; yani 65 536 renk gösterir. Ekranın arkasında beyaz LED’li bir arka ışık vardır, sıvı kristal katman yalnız bu ışığı süzer. Arka ışık söndüğünde görüntü de görünmez olur; LED ucu PWM ile sürülerek parlaklık ayarlanır.',
      'Ekran sürücüsü ST7735S, görüntüyü kendi içindeki 128 × 160 × 18 bit belleğinde (GRAM) tutar. Arduino yalnız değişen bölgeyi SPI üzerinden yazar: önce bir pencere (sütun ve satır aralığı) seçilir, ardından o pencerenin piksel renkleri art arda gönderilir. A0 (DC) ucu gönderilen baytın komut mu veri mi olduğunu belirtir, CS LOW iken entegre dinler, RESET açılışta sürücüyü sıfırlar.',
      'Adafruit_ST7735 ve Adafruit_GFX kütüphaneleri çizgi, dikdörtgen, daire, üçgen ve metin çizer. Uno’nun 2 KB RAM’i tam bir görüntü tamponu için yetmez (40 KB gerekir); bu yüzden her çizim doğrudan ekrana gider ve silmek için üstüne zemin rengiyle yeniden çizilir. Kartlardaki 3,3 V regülatör sayesinde VCC’ye 5 V verilebilir; ama sinyal uçları 3,3 V içindir, uzun süreli kullanımda 5 V’luk Arduino ile seviye dönüştürücü ya da seri direnç önerilir.',
    ],
    absmax: [
      ['VCC (kart regülatörlü)', '−0,3 … +5,5 V'],
      ['Mantık girişleri (ST7735S, IOVCC = 3,3 V)', '−0,3 … +3,6 V (dirençsiz 5 V sınırı aşar)'],
      ['Arka ışık LED akımı', '≈ 60 mA (4 LED paralel, kartta seri direnç)'],
      ['Çalışma sıcaklığı', '−20 … +70 °C'],
    ],
    elec: [
      ['Besleme (VCC)', 'kart regülatörlü', '3,3', '5', '5,5', 'V'],
      ['Mantık akımı', 'çizim sürerken', '—', '6', '10', 'mA'],
      ['Arka ışık akımı', 'LED = 3,3 V', '—', '25', '40', 'mA'],
      ['SPI saati', 'yazma', '—', '8', '15', 'MHz'],
      ['Giriş HIGH eşiği', 'IOVCC = 3,3 V', '2,3', '—', '3,3', 'V'],
      ['Çözünürlük', '—', '—', '128 × 160', '—', 'piksel'],
    ],
    package: [
      ['Kart', '≈ 34,5 × 58,5 mm, 4 × M3 delik, kırmızı lehim maskesi'],
      ['Cam modül', '34 × 45,8 × 2,45 mm, etkin alan 28,0 × 35,0 mm'],
      ['Bağlantı', '8 pin 2,54 mm başlık (VCC GND CS RESET A0 SDA SCK LED)'],
      ['Kartın arkasında', 'microSD yuvası (çoğu kartta, ayrı SPI CS ucu)'],
    ],
    formulas: [
      { name: 'RGB565 renk kodu', expr: 'renk = (R >> 3) << 11 | (G >> 2) << 5 | (B >> 3)', note: 'tft.color565(R, G, B) bunu yapar; R, G, B 0 – 255.' },
      { name: 'Tam ekran yazma süresi', expr: 't = 128 · 160 · 16 bit / fSPI', note: '8 MHz’te ≈ 41 ms → en çok ≈ 24 kare/s.' },
    ],
    example: {
      title: 'Turuncu renk kodu ve tam ekran boyama süresi',
      given: ['Renk: R = 255, G = 165, B = 0', 'SPI saati 8 MHz (Uno, SPI_CLOCK_DIV2)'],
      steps: [
        'R >> 3 = 31, G >> 2 = 41, B >> 3 = 0.',
        'renk = 31 · 2048 + 41 · 32 + 0 = 63 488 + 1 312 = 64 800 = 0xFD20.',
        'Tam ekran = 128 · 160 · 16 = 327 680 bit; 327 680 / 8 000 000 = 0,041 s.',
      ],
      result: 'color565(255, 165, 0) = 0xFD20; fillScreen ≈ 41 ms sürer (komut yükü hariç).',
    },
    code: {
      lang: 'cpp',
      title: 'Arduino: ST7735’e metin ve şekil (Adafruit_GFX)',
      src: `#include "Adafruit_GFX.h"
#include "Adafruit_ST7735.h"

// CS → 10, A0 (DC) → 9, RESET → 8, SDA → 11, SCK → 13, LED → 3,3 V
Adafruit_ST7735 tft = Adafruit_ST7735(10, 9, 8);

void setup() {
  tft.initR(INITR_BLACKTAB);
  tft.setRotation(1);               // yatay: 160 × 128
  tft.fillScreen(ST77XX_BLACK);
  tft.setTextColor(ST77XX_YELLOW);
  tft.setTextSize(2);
  tft.setCursor(6, 6);
  tft.print("Merhaba");
  tft.drawRect(4, 30, 152, 90, ST77XX_WHITE);
  tft.fillCircle(80, 75, 30, tft.color565(255, 165, 0));
}

void loop() {
  tft.fillRect(6, 100, 60, 10, ST77XX_BLACK);   // eski sayıyı sil
  tft.setTextSize(1);
  tft.setCursor(6, 100);
  tft.print(millis() / 1000);
  delay(500);
}`,
    },
    test: [
      'Yalnız VCC, GND ve LED’i bağla: arka ışık yanmalı ve ekran düz beyaz görünmeli (sürücü başlatılmadan cam ışığı geçirir).',
      'Multimetreyle kart üstü regülatörün çıkışını (VCC 5 V iken) ölç: ≈ 3,3 V olmalı.',
      'Adafruit graphicstest örneğini yükle: renkler doğru ama görüntü kenarda kaymışsa initR türünü (BLACKTAB / GREENTAB) değiştir.',
    ],
    trouble: [
      ['Ekran bembeyaz, hiçbir şey çizilmiyor', 'initR çağrılmadı ya da CS / A0 / RESET / SDA / SCK uçlarından biri yanlış pinde. Donanım SPI’da SDA mutlaka D11, SCK D13 olmalı.'],
      ['Kenarlarda renkli karlı şerit', 'Yanlış sekme türü: INITR_BLACKTAB yerine INITR_GREENTAB / INITR_REDTAB dene.'],
      ['Kırmızı ile mavi yer değiştirmiş', 'Kartın renk sırası BGR: farklı initR türü seç ya da color565 argümanlarını değiştir.'],
      ['Metin üst üste biniyor', 'TFT’de silme yoktur: eski yazının üstüne zemin rengiyle fillRect çiz ya da setTextColor(ön, arka) kullan.'],
    ],
    equiv: [
      ['ILI9341 2,2" / 2,8"', '240 × 320, daha büyük; dokunmatik sürümü var. Uno’da daha yavaş yenilenir.'],
      ['ST7789 1,3" / 1,54"', 'IPS (geniş görüş açısı), 240 × 240; aynı Adafruit kütüphane ailesi.'],
      ['SSD1306 / SH1106 OLED', 'Tek renk, arka ışıksız, I2C; az pinle metin göstermek için yeterli.'],
    ],
    sim: 'Simülatör SPI baytlarını değil, Adafruit_GFX çağrılarını izler: her çizim (doldurma, çizgi, dikdörtgen, daire, üçgen, metin) bir listeye eklenir ve 3B ekranda aynı sırayla çizilir; yaklaşık 900 komuttan sonra eskiler atılır, fillScreen listeyi baştan başlatır. initR / begin anında VCC ≥ 3 V, CS, A0, RESET, SDA (D11) ve SCK (D13) bağlantıları denetlenir; eksikse Seri’ye ⚠ uyarısı yazılır ve ekran beyaz kalır. Arka ışık LED ucundaki gerilim ya da PWM oranıyla parlaklık değişir. setRotation, invertDisplay, color565 desteklenir. Yazı tipi 6 × 8 piksellik sabit genişlikli yaklaşık bir yazı tipidir; bitmap görüntüler, okuma ve microSD modellenmez.',
  },
  ili9341: {
    overview: [
      'ILI9341, 240 × 320 piksel çözünürlüklü 2,2 inçlik renkli bir TFT LCD ekran kartıdır. Her piksel RGB565 biçiminde 16 bit renk taşır. Kart üstünde ekran camı, beyaz LED arka ışık ve 3,3 V regülatör bulunur. ST7735’e göre dört kat fazla piksel vardır; aynı Adafruit_GFX çizim komutlarıyla daha büyük ve daha ayrıntılı arayüzler, grafikler ve göstergeler çizilir.',
      'ILI9341 sürücüsünün içinde tüm görüntüyü saklayan 172 800 baytlık bir bellek vardır. Arduino SPI ile bir pencere seçer ve piksel verisini gönderir; DC ucu komut ile veriyi ayırır, CS seçme, RESET sıfırlama içindir. SDO (MISO) ucu yalnız ekran belleğini ya da kimliği okumak için gerekir; sadece çizim yapılacaksa bağlanmayabilir. Dokunmatik sürümlerde ayrıca XPT2046 denetleyicisinin uçları bulunur.',
      'Piksel sayısı arttıkça yenileme yavaşlar: Uno’da tam ekranı boyamak yaklaşık 150 ms sürer, bu yüzden hareketli arayüzlerde yalnız değişen küçük bölgeler yeniden çizilir. ESP32 gibi hızlı kartlar 40 MHz SPI ile çok daha akıcı görüntü verir. Sinyal uçları 3,3 V’tur; 5 V’luk Uno ile seviye dönüştürücü ya da seri direnç kullanılması önerilir.',
    ],
    absmax: [
      ['VCC (kart regülatörlü)', '−0,3 … +5,5 V'],
      ['Mantık girişleri (IOVCC = 3,3 V)', '−0,3 … +3,6 V'],
      ['Arka ışık akımı', '≈ 80 mA'],
      ['Çalışma sıcaklığı', '−20 … +70 °C'],
    ],
    elec: [
      ['Besleme (VCC)', 'kart regülatörlü', '3,3', '5', '5,5', 'V'],
      ['Toplam akım', 'arka ışık açık', '—', '≈ 60', '≈ 90', 'mA'],
      ['SPI saati (yazma)', '—', '—', '10', '40', 'MHz'],
      ['SPI saati (okuma)', '—', '—', '—', '6,7', 'MHz'],
      ['Çözünürlük', '—', '—', '240 × 320', '—', 'piksel'],
      ['Renk derinliği', 'SPI 16 bit mod', '—', '65 536', '—', 'renk'],
    ],
    package: [
      ['Kart', '≈ 44 × 67 mm, 4 × M3 delik'],
      ['Cam modül', '40,4 × 55,6 × 2,4 mm, etkin alan 33,8 × 45,1 mm'],
      ['Bağlantı', '9 pin 2,54 mm başlık (VCC GND CS RESET DC SDI SCK LED SDO)'],
    ],
    formulas: [
      { name: 'Görüntü belleği', expr: 'bayt = 240 · 320 · 2', note: '153 600 bayt; Uno’nun 2 KB RAM’inde tutulamaz, çizimler doğrudan ekrana gider.' },
      { name: 'Tam ekran süresi', expr: 't = 240 · 320 · 16 / fSPI', note: 'fSPI = 8 MHz → ≈ 154 ms.' },
    ],
    example: {
      title: 'Uno ile tam ekran boyama hızı',
      given: ['Çözünürlük 240 × 320, 16 bit/piksel', 'SPI 8 MHz'],
      steps: ['Bit sayısı = 240 · 320 · 16 = 1 228 800 bit.', 't = 1 228 800 / 8 000 000 = 0,154 s.', 'Saniyede en çok 1 / 0,154 ≈ 6,5 tam ekran.'],
      result: 'fillScreen ≈ 154 ms; akıcı arayüz için yalnız değişen alanı yeniden çiz.',
    },
    code: {
      lang: 'cpp',
      title: 'Arduino: ILI9341 çubuk göstergesi',
      src: `#include "Adafruit_GFX.h"
#include "Adafruit_ILI9341.h"

// CS → 10, DC → 9, RESET → 8, SDI → 11, SCK → 13, LED → 3,3 V
Adafruit_ILI9341 tft = Adafruit_ILI9341(10, 9, 8);

void setup() {
  tft.begin();
  tft.fillScreen(ILI9341_NAVY);
  tft.setTextColor(ILI9341_WHITE);
  tft.setTextSize(3);
  tft.setCursor(20, 20);
  tft.println("A0 olcumu");
  tft.drawRect(18, 100, 204, 40, ILI9341_WHITE);
}

void loop() {
  int w = map(analogRead(A0), 0, 1023, 0, 200);
  tft.fillRect(20, 102, w, 36, ILI9341_GREEN);
  tft.fillRect(20 + w, 102, 200 - w, 36, ILI9341_NAVY);
  delay(200);
}`,
    },
    test: [
      'Yalnız VCC, GND ve LED bağlıyken arka ışık yanmalı, ekran beyaz görünmeli.',
      'Kartın J1 köprüsünü kontrol et: kapalıysa regülatör atlanır ve VCC’ye yalnız 3,3 V verilmelidir.',
      'graphicstest örneği çalışınca Seri’de ekran kimliği (readcommand8) 0x9C civarında görünmeli.',
    ],
    trouble: [
      ['Beyaz ekran', 'begin çağrılmadı ya da CS / DC / RESET / SDI / SCK yanlış. Uno’da SDI D11, SCK D13 olmalı.'],
      ['Görüntü ayna gibi ya da ters', 'setRotation(0 … 3) ile yönü düzelt.'],
      ['Ekran titreyerek siliniyor', 'Her döngüde fillScreen çağırma; yalnız değişen bölgeyi yeniden çiz.'],
      ['Dokunmatik okunmuyor', 'Dokunmatik ayrı bir denetleyicidir (XPT2046); kendi CS ve IRQ uçlarını ve kütüphanesini ister.'],
    ],
    equiv: [
      ['ST7735 1,8"', '128 × 160, daha küçük ve hızlı yenilenir.'],
      ['ILI9488 3,5"', '320 × 480; 18 bit SPI renk, Uno için ağır.'],
      ['Nextion akıllı ekran', 'Arayüzü kendisi çizer, Arduino seri porttan komut yollar.'],
    ],
    sim: 'Adafruit_ILI9341 çizim çağrıları listeye eklenir ve 3B ekranda 240 × 320 çözünürlükte aynı sırayla çizilir (≈ 900 komut sınırı, fillScreen listeyi sıfırlar). begin anında besleme ve CS, DC, RESET, SDI (D11), SCK (D13) bağlantıları denetlenir; eksikte Seri’ye ⚠ yazılır ve ekran beyaz kalır. Arka ışık LED ucunun gerilimi ya da PWM oranı parlaklığı belirler. SDO okuma, dokunmatik ve bit düzeyinde SPI zamanlaması modellenmez; readcommand8 sabit 0x9C döner.',
  },
  nokia5110: {
    overview: [
      'Nokia 5110 ekranı, eski Nokia cep telefonlarında kullanılan 84 × 48 piksellik tek renk grafik LCD’dir. Pikseller koyu, zemin açık gri-yeşildir; ekranın kenarındaki dört mavi ya da beyaz LED arka ışık sağlar. Yansıtıcı bir LCD olduğu için gün ışığında arka ışık olmadan da okunur ve çok az akım çeker; pille çalışan termometre, saat ve küçük oyunlar için idealdir.',
      'Ekran sürücüsü PCD8544’tür. 84 × 48 bitlik görüntüyü 6 sıra × 84 sütun baytlık (504 bayt) bir bellekte tutar ve seri bir arayüzle yazılır: CLK saat, DIN veri, DC komut/veri seçimi, CE çip seçme, RST reset ucudur. Okuma ucu yoktur. Kontrast yazılımla ayarlanır (setContrast); fazla kontrast tüm ekranı karartır, az kontrast pikselleri soldurur.',
      'Adafruit_PCD8544 kütüphanesi görüntüyü Arduino’nun RAM’indeki 504 baytlık bir tamponda hazırlar ve display() çağrılınca ekrana gönderir; bu yüzden çizimlerden sonra display() çağırmayı unutmamak gerekir. PCD8544 3,3 V’luk bir entegredir: VCC 2,7 – 3,3 V arasında olmalı, 5 V’luk Uno ile sinyal uçlarına seri dirençler (CLK, DIN, DC, CE, RST için 10 kΩ, CE için 1 kΩ) ya da seviye dönüştürücü konmalıdır.',
    ],
    absmax: [
      ['VCC', '−0,5 … +7 V (PCD8544), kart için önerilen ≤ 3,6 V'],
      ['Mantık girişleri', '−0,5 V … VCC + 0,5 V'],
      ['Arka ışık akımı', '≈ 80 mA (seri dirençli 4 LED)'],
      ['Çalışma sıcaklığı', '−25 … +70 °C'],
    ],
    elec: [
      ['Besleme (VCC)', '—', '2,7', '3,3', '3,6', 'V'],
      ['Besleme akımı', 'arka ışık kapalı', '—', '0,24', '0,5', 'mA'],
      ['Arka ışık akımı', 'BL = 3,3 V', '—', '≈ 20', '≈ 80', 'mA'],
      ['Seri saat', '—', '—', '—', '4', 'MHz'],
      ['Çözünürlük', '—', '—', '84 × 48', '—', 'piksel'],
      ['Kontrast (Vop)', 'setContrast 0 … 127', '3', '≈ 6,5', '10,7', 'V'],
    ],
    package: [
      ['Kart', '≈ 43,6 × 43,1 mm, 4 delik, kırmızı ya da mavi'],
      ['Ekran', '≈ 38 × 33 mm, etkin alan ≈ 30 × 22 mm, metal çerçeveli'],
      ['Bağlantı', '8 pin 2,54 mm (RST CE DC DIN CLK VCC BL GND); diğer kenarda ikinci sıra'],
    ],
    formulas: [
      { name: 'Görüntü tamponu', expr: 'bayt = 84 · 48 / 8 = 504', note: 'Uno’nun 2048 baytlık RAM’inin ≈ % 25’i.' },
      { name: 'Piksel adresi', expr: 'bayt = x + (y / 8) · 84,  bit = y mod 8', note: 'Her bayt dikey 8 pikseldir.' },
    ],
    example: {
      title: 'Görüntü tamponunun Uno RAM’indeki payı',
      given: ['Ekran 84 × 48 piksel, piksel başına 1 bit', 'Uno RAM: 2048 bayt'],
      steps: ['84 · 48 = 4 032 piksel → 4 032 / 8 = 504 bayt.', '504 / 2 048 = 0,246.'],
      result: 'Tampon RAM’in ≈ % 24,6’sını kaplar; geri kalan ≈ 1 544 bayt programa kalır.',
    },
    code: {
      lang: 'cpp',
      title: 'Arduino: Nokia 5110 sayaç (yazılım SPI)',
      src: `#include "Adafruit_GFX.h"
#include "Adafruit_PCD8544.h"

// CLK → 7, DIN → 6, DC → 5, CE → 4, RST → 3 (5 V Arduino'da seri dirençlerle)
Adafruit_PCD8544 lcd = Adafruit_PCD8544(7, 6, 5, 4, 3);

void setup() {
  lcd.begin();
  lcd.setContrast(50);
  lcd.clearDisplay();
  lcd.setTextColor(BLACK);
  lcd.setCursor(0, 0);
  lcd.println("Nokia 5110");
  lcd.drawLine(0, 10, 83, 10, BLACK);
  lcd.display();
}

void loop() {
  lcd.fillRect(0, 20, 84, 16, WHITE);
  lcd.setTextSize(2);
  lcd.setCursor(0, 20);
  lcd.print(millis() / 1000);
  lcd.display();
  delay(1000);
}`,
    },
    test: [
      'VCC’ye 3,3 V ve BL’ye 3,3 V ver: kenar LED’leri yanmalı.',
      'Yalnız begin ve display çalışırken kontrastı 30’dan 70’e adım adım artır: yazının koyulaştığı aralığı bul ve kaydet.',
      'CE ile GND arası, RST ile GND arası multimetrede kısa devre göstermemeli.',
    ],
    trouble: [
      ['Ekran boş', 'display() çağrılmadı ya da kontrast çok düşük; setContrast(50) ile dene.'],
      ['Ekran tamamen siyah', 'Kontrast çok yüksek ya da VCC 5 V verilmiş; VCC’yi 3,3 V’a al.'],
      ['Görüntü bozuk, rastgele noktalar', 'Pin sırası kart üreticisine göre değişir; baskıyı oku ve kütüphane sırasıyla (CLK, DIN, DC, CE, RST) eşleştir.'],
      ['Bir süre sonra soluyor', '5 V sinyaller entegreyi zorluyor; seri dirençler ya da seviye dönüştürücü ekle.'],
    ],
    equiv: [
      ['SSD1306 0,96" OLED', '128 × 64, kendinden ışıklı, I2C; daha keskin ama daha çok akım.'],
      ['LCD 16x2 (HD44780)', 'Yalnız karakter; grafik çizemez.'],
      ['ST7735 TFT', 'Renkli, daha büyük; arka ışık sürekli açık olmalı.'],
    ],
    sim: 'Adafruit_PCD8544 çizimleri RAM tamponuna yazılır ve yalnız display() çağrılınca 3B ekrana aktarılır; clearDisplay tamponu boşaltır. BLACK koyu piksel, WHITE silme olarak çizilir. setContrast değeri ekrandaki zemin/piksel tonunu değiştirir (çok yüksekte ekran kararır), BL ucundaki gerilim arka ışığı yakar. begin anında VCC (2,7 – 3,6 V aralığı uyarısıyla) ve CLK, DIN, DC, CE, RST bağlantıları denetlenir. Seri bit zamanlaması ve 5 V sinyallerin entegreye verdiği zarar modellenmez.',
  },
  sh1106: {
    overview: [
      '1,3 inçlik SH1106 kartı 128 × 64 piksellik tek renk (beyaz ya da mavi) bir OLED ekrandır. OLED’de her piksel kendi ışığını üretir; arka ışık yoktur, bu yüzden siyah gerçekten siyahtır ve karşıtlık çok yüksektir. 0,96 inçlik SSD1306 kartlarıyla aynı çözünürlüktedir ama pikselleri daha büyük olduğu için uzaktan daha rahat okunur.',
      'Ekran SH1106 sürücüsüyle I2C üzerinden haberleşir (adres 0x3C, bazı kartlarda 0x3D). SH1106’nın belleği 132 sütun genişliğindedir ve görünür alan 2. sütundan başlar; ayrıca yalnız sayfa adresleme destekler. SSD1306 kütüphanesi bunları bilmediği için görüntü kayar ya da bozulur, bu nedenle Adafruit_SH110X (Adafruit_SH1106G sınıfı) ya da U8g2 kullanılır.',
      'Kütüphane 1024 baytlık bir tamponda çizer ve display() ile ekrana gönderir; Uno’nun RAM’inin yarısı bu tampona gider. OLED’ler aynı görüntüyü uzun süre gösterirse pikseller eşit olmayan biçimde yaşlanır ve iz kalır; saatlerce sabit kalacak bilgiyi ara ara kaydırmak ya da ekranı karartmak gerekir. Kart üstündeki 662K regülatörü sayesinde VCC 3,3 – 5 V olabilir.',
    ],
    absmax: [
      ['VCC (kart)', '−0,3 … +5,5 V'],
      ['SDA, SCL', '−0,3 … +5,5 V (kart üstü 4,7 kΩ çekme dirençleri VCC’ye)'],
      ['Çalışma sıcaklığı', '−40 … +70 °C'],
    ],
    elec: [
      ['Besleme (VCC)', 'kart regülatörlü', '3,3', '5', '5,5', 'V'],
      ['Akım', 'tüm pikseller kapalı', '—', '≈ 4', '—', 'mA'],
      ['Akım', 'piksellerin yarısı açık', '—', '≈ 15', '≈ 30', 'mA'],
      ['I2C saati', '—', '—', '100', '400', 'kHz'],
      ['I2C adresi', 'kart köprüsü', '0x3C', '—', '0x3D', '—'],
      ['Çözünürlük', '—', '—', '128 × 64', '—', 'piksel'],
    ],
    package: [
      ['Kart', '≈ 35,4 × 33,5 mm, 4 × Ø2 mm delik'],
      ['Cam', '34,5 × 23 mm, etkin alan 29,4 × 14,7 mm'],
      ['Bağlantı', '4 pin 2,54 mm: VCC GND SCL SDA (bazı kartlarda GND VCC)'],
    ],
    formulas: [
      { name: 'Görüntü tamponu', expr: 'bayt = 128 · 64 / 8 = 1 024', note: 'Uno RAM’inin yarısı.' },
      { name: 'Tam ekran aktarımı', expr: 't ≈ 1 024 · 9 bit / fI2C', note: '400 kHz’te ≈ 23 ms; 100 kHz’te ≈ 92 ms.' },
    ],
    example: {
      title: 'I2C hızının yenileme süresine etkisi',
      given: ['Tampon 1 024 bayt', 'Her bayt I2C’de 9 bit (8 veri + ACK)', 'Saat 400 kHz'],
      steps: ['1 024 · 9 = 9 216 bit.', '9 216 / 400 000 = 0,023 s.', '100 kHz’te 9 216 / 100 000 = 0,092 s.'],
      result: 'display() 400 kHz’te ≈ 23 ms, 100 kHz’te ≈ 92 ms sürer; Wire.setClock(400000) ile hızlanır.',
    },
    code: {
      lang: 'cpp',
      title: 'Arduino: SH1106 OLED (Adafruit_SH110X)',
      src: `#include "Wire.h"
#include "Adafruit_GFX.h"
#include "Adafruit_SH110X.h"

// SDA → A4, SCL → A5
Adafruit_SH1106G oled = Adafruit_SH1106G(128, 64, &Wire, -1);

void setup() {
  Serial.begin(9600);
  if (!oled.begin(0x3C, true)) Serial.println("OLED yok");
  oled.clearDisplay();
  oled.setTextColor(SH110X_WHITE);
  oled.setTextSize(2);
  oled.setCursor(0, 0);
  oled.println("SH1106");
  oled.drawRect(0, 24, 128, 40, SH110X_WHITE);
  oled.display();
}

void loop() {
  oled.fillRect(4, 36, 120, 20, SH110X_BLACK);
  oled.setCursor(8, 38);
  oled.print(analogRead(A0));
  oled.display();
  delay(250);
}`,
    },
    test: [
      'I2C tarayıcı çizimiyle adresi bul: 0x3C ya da 0x3D görünmeli.',
      'VCC ile GND arasında kısa devre yok mu ölç; bazı kartlarda bu iki uç ters sıradadır.',
      'Tüm ekranı beyaz doldur (fillScreen(1)): ölü piksel ya da sönük şerit olmamalı.',
    ],
    trouble: [
      ['Görüntü 2 piksel kayık, sağda çöp şerit', 'SSD1306 kütüphanesi kullanılmış; Adafruit_SH1106G ya da U8G2_SH1106 kullan.'],
      ['begin false dönüyor', 'Adres yanlış (0x3D?), SDA/SCL ters ya da VCC/GND sırası farklı.'],
      ['Program açılışta çöküyor', '1 KB tampon için RAM yetmiyor; Serial ve dizi kullanımını azalt ya da U8g2’nin sayfa modunu kullan.'],
    ],
    equiv: [
      ['SSD1306 0,96"', 'Aynı çözünürlük, daha küçük; Adafruit_SSD1306 ile çalışır.'],
      ['SSD1309 2,42"', 'Çok daha büyük OLED, SPI/I2C.'],
      ['Nokia 5110', 'Daha az akım, gün ışığında okunur; çözünürlük düşük.'],
    ],
    sim: 'Kütüphane I2C hattında (Uno’da A4/A5) adresi eşleşen ve beslenmiş SH1106 kartını bulur; bulamazsa begin false döner. Çizimler 1 KB’lık tampona yazılır, display() çağrılınca 3B ekranda beyaz piksel olarak görünür; clearDisplay, invertDisplay ve setContrast desteklenir. Bayt düzeyinde I2C trafiği, 2 sütun kayması ve OLED yaşlanması modellenmez.',
  },
  matrix1088: {
    overview: [
      '1088AS, 32 × 32 mm’lik bir kasada 8 satır × 8 sütun dizilmiş 64 kırmızı LED’den oluşan nokta matris göstergedir. Her LED’in iki ucu ayrı ayrı dışarı çıkmaz; aynı satırdaki LED’lerin katotları ortak bir satır ucuna, aynı sütundakilerin anotları ortak bir sütun ucuna bağlıdır. Böylece 64 LED yalnız 16 bacakla sürülür. Kayan yazı, simge ve basit animasyonlar için kullanılır.',
      'Bu bağlantı yüzünden aynı anda yalnız bir satır yakılabilir: bir satır LOW yapılır, o satırda yanması gereken sütunlar HIGH yapılır, sonra bir sonraki satıra geçilir. Bu işlem saniyede 60 kereden hızlı tekrarlanınca göz tüm görüntüyü sabit görür (çoğullama, multiplexing). Her LED zamanın yalnız 1/8’inde yandığı için ortalama parlaklık düşer; bu yüzden anlık akım biraz yüksek tutulur.',
      'Sütun uçlarına seri akım sınırlama dirençleri (örneğin 220 – 330 Ω) konmalıdır. Bir satır ucu, o satırdaki sekiz LED’in akımını toplar; sekiz LED × 15 mA = 120 mA eder ve bir Arduino pininin 40 mA sınırını aşar. Pratikte satırlar transistörle sürülür ya da MAX7219 gibi hazır bir sürücü entegresi kullanılır. Bacak numaraları kasanın altındaki çentikten sayılır ve satır/sütun sırası bacak sırasıyla aynı değildir.',
    ],
    absmax: [
      ['LED sürekli akımı', '20 mA (her nokta)'],
      ['Darbe akımı', '100 mA (1/10 doluluk, 0,1 ms)'],
      ['Ters gerilim', '5 V'],
      ['Güç kaybı', '≈ 60 mW (her nokta)'],
    ],
    elec: [
      ['İleri gerilim', 'IF = 20 mA', '1,8', '2,0', '2,5', 'V'],
      ['Işık şiddeti', 'IF = 10 mA', '—', '≈ 3', '—', 'mcd'],
      ['Dalga boyu', '—', '—', '625', '—', 'nm'],
      ['Ters akım', 'VR = 5 V', '—', '—', '100', 'µA'],
      ['Nokta çapı', '—', '—', '3', '—', 'mm'],
      ['Nokta aralığı', '—', '—', '4', '—', 'mm'],
    ],
    package: [
      ['Kasa', '32 × 32 × 7,8 mm, siyah yüz, beyaz yan duvarlar'],
      ['Bacaklar', '2 sıra × 8, sıra arası ≈ 25,4 mm, adım 2,54 mm'],
      ['Ortak uç', '1088AS: satırlar katot (ortak katot satır)'],
    ],
    formulas: [
      { name: 'Sütun direnci', expr: 'R = (VCC − VF − Vsat) / IF', note: 'Vsat satır sürücüsünün düşümü (Arduino pini ≈ 0,2 V).' },
      { name: 'Ortalama akım', expr: 'Iort = IF / 8', note: '8 satır sırayla taranınca her LED zamanın 1/8’inde yanar.' },
      { name: 'Satır akımı', expr: 'Isatır = n · IF', note: 'n: o satırda aynı anda yanan LED sayısı (en çok 8).' },
    ],
    example: {
      title: 'Doğrudan Arduino ile sürmede direnç ve satır akımı',
      given: ['VCC = 5 V, VF = 2,0 V, satır pini düşümü 0,2 V', 'Hedef IF = 15 mA'],
      steps: [
        'R = (5 − 2,0 − 0,2) / 0,015 = 186,7 Ω → standart 220 Ω seçilir.',
        'Gerçek akım = 2,8 / 220 = 12,7 mA.',
        'Sekiz nokta yanarsa satır akımı = 8 · 12,7 = 101,8 mA (40 mA sınırının çok üstünde).',
        'Ortalama nokta akımı = 12,7 / 8 = 1,6 mA.',
      ],
      result: '220 Ω sütun dirençleri; satırlar NPN transistör ya da ULN2803 üzerinden sürülmeli.',
    },
    code: {
      lang: 'cpp',
      title: 'Arduino: çoğullayarak gülen yüz (satırlar 2 – 9, sütunlar 10 – 13, A0 – A3)',
      src: `const int ROW[8] = {2, 3, 4, 5, 6, 7, 8, 9};        // katotlar (transistörle önerilir)
const int COL[8] = {10, 11, 12, 13, A0, A1, A2, A3}; // anotlar, her birine 220 Ω
const byte YUZ[8] = {0x3C, 0x42, 0xA5, 0x81, 0xA5, 0x99, 0x42, 0x3C};

void setup() {
  for (int i = 0; i < 8; i++) {
    pinMode(ROW[i], OUTPUT);
    pinMode(COL[i], OUTPUT);
    digitalWrite(ROW[i], HIGH);   // satır kapalı
  }
}

void loop() {
  for (int r = 0; r < 8; r++) {
    for (int c = 0; c < 8; c++) digitalWrite(COL[c], (YUZ[r] >> (7 - c)) & 1);
    digitalWrite(ROW[r], LOW);    // satırı yak
    delay(2);
    digitalWrite(ROW[r], HIGH);
  }
}`,
    },
    test: [
      'Multimetreyi diyot kademesine al; kırmızı probu bir sütun ucuna, siyahı bir satır ucuna koy: o kesişimdeki nokta sönükçe yanmalı.',
      'Probları ters çevir: hiçbir nokta yanmamalı (ters yön).',
      'Her satır–sütun çiftini sırayla deneyerek bacak haritasını çıkar ve not et.',
    ],
    trouble: [
      ['Görüntü titriyor', 'Tarama çok yavaş: satır başına bekleme 2 ms’nin altında olsun (tam tur ≤ 16 ms).'],
      ['Görüntü ayna gibi ya da 90° dönük', 'Satır/sütun dizileri yanlış eşlenmiş; bacak haritasını kontrol et.'],
      ['Bazı satırlar sönük', 'Satır akımı pini zorluyor; transistör kullan ya da dirençleri büyüt.'],
      ['Gölge (hayalet) noktalar', 'Satır değiştirmeden önce tüm sütunları kapat.'],
    ],
    equiv: [
      ['MAX7219 8x8 modülü', 'Aynı matris + tarayan sürücü: yalnız 3 pin (DIN, CS, CLK).'],
      ['1088BS', 'Aynı kasa, satırlar anot (ters kutup).'],
      ['WS2812 8x8 matris', 'Renkli, adreslenebilir, tek veri ucu.'],
    ],
    sim: 'Her nokta, anodu sütun, katodu satır ucuna bağlı gerçek bir kırmızı LED (diyot) olarak çözülür. Parlaklık, son 20 ms içindeki ortalama akımdan hesaplanır; bu sayede çoğullama ile yakılan noktalar gerçekteki gibi ortalama akımla orantılı parlaklıkta görünür. Bir noktadan 30 mA’den fazla geçerse ya da bir satır ucu 40 mA’den fazla toplarsa uyarı verilir. Kasa içi ısınma ve ışık şiddeti dağılımı modellenmez.',
  },
  fs90r: {
    overview: [
      'FS90R, SG90 boyutunda ama 360° sürekli dönebilen bir mikro servodur. Normal servoda potansiyometre milin açısını ölçer ve denetleyici mili istenen açıya götürür; sürekli dönen servoda bu geri besleme yoktur. Bunun yerine darbe genişliği hız ve yön komutu olur: 1,5 ms darbe motoru durdurur, 1,5 ms’den uzun darbe bir yöne, kısa darbe öbür yöne döndürür ve sapma büyüdükçe hız artar.',
      'Kasanın içinde küçük bir DC motor, plastik dişli kutusu ve H köprülü bir denetleyici kartı vardır. Kasanın yanındaki küçük delikten ulaşılan trimpot, durma noktasını ayarlamak içindir: Servo.write(90) gönderildiğinde servo yavaşça dönüyorsa trimpot çevrilerek tam durma sağlanır. Darbe 50 Hz’te (20 ms’de bir) tekrarlanır; sinyal kesilirse motor durur.',
      'Tekerlekli küçük robotlarda, motor + sürücü + redüktör yerine tek parça çözüm olarak kullanılır: Arduino’nun Servo kütüphanesiyle doğrudan sürülür, ek sürücü gerekmez. Konum geri beslemesi olmadığı için dönüş açısı tam bilinemez; belirli bir mesafe gitmek için süre ölçülür ya da tekerleğe ayrı bir enkoder takılır.',
    ],
    absmax: [
      ['Besleme', '≈ 7 V (anma 4,8 – 6 V)'],
      ['Sinyal girişi', '−0,3 … +5,5 V'],
      ['Kilitli akım', '≈ 800 mA (6 V)'],
      ['Çalışma sıcaklığı', '−10 … +60 °C'],
    ],
    elec: [
      ['Besleme', '—', '4,8', '5', '6', 'V'],
      ['Boşta akım', 'durur', '—', '6', '10', 'mA'],
      ['Dönerken akım', 'yüksüz', '—', '≈ 100', '≈ 200', 'mA'],
      ['Hız', '4,8 V, yüksüz', '—', '110', '—', 'dev/dk'],
      ['Darbe genişliği', '—', '700', '1500', '2300', 'µs'],
      ['Ölü bant', '1500 µs çevresi', '—', '±8', '—', 'µs'],
    ],
    package: [
      ['Kasa', '23,2 × 12,5 × 22 mm (kulaklar dahil 32 mm), ≈ 9 g'],
      ['Kablo', '≈ 15 cm, 3 damar: kahverengi GND, kırmızı +, turuncu sinyal'],
      ['Mil', '20 dişli spline, SG90 kolları uyar'],
    ],
    formulas: [
      { name: 'Hız (yaklaşık doğrusal)', expr: 'n ≈ nmaks · (|t − 1500 µs| − 8 µs) / 400 µs', note: '≈ 400 µs sapmada tam hıza ulaşır.' },
      { name: 'Tekerlek hızı', expr: 'v = n / 60 · π · D', note: 'n dev/dk, D tekerlek çapı.' },
    ],
    example: {
      title: '1700 µs darbede robot hızı',
      given: ['Besleme 5 V → nmaks ≈ 113 dev/dk', 'Darbe 1700 µs (sapma 200 µs)', 'Tekerlek çapı 60 mm'],
      steps: ['Etkin sapma = 200 − 8 = 192 µs → 192 / 400 = 0,48.', 'n = 0,48 · 113,3 = 54,4 dev/dk.', 'v = 54,4 / 60 · π · 60 mm = 170,9 mm/s.'],
      result: 'Robot ≈ 0,17 m/s hızla ilerler.',
    },
    code: {
      lang: 'cpp',
      title: 'Arduino: FS90R ileri, dur, geri',
      src: `#include "Servo.h"

Servo teker;   // turuncu → 9, kırmızı → 5V, kahverengi → GND

void setup() {
  teker.attach(9);
}

void loop() {
  teker.writeMicroseconds(1300);   // bir yöne orta hız
  delay(2000);
  teker.writeMicroseconds(1500);   // dur
  delay(1000);
  teker.writeMicroseconds(1700);   // öbür yöne
  delay(2000);
}`,
    },
    test: [
      'Servo.write(90) gönder: servo durmalı; yavaşça dönüyorsa yandaki trimpotu küçük tornavidayla dur ana kadar çevir.',
      'write(0) ve write(180) ile iki yönde tam hızda dönmeli.',
      'Dönerken besleme akımını ölç: yüksüz 100 – 200 mA arası olmalı.',
    ],
    trouble: [
      ['write(90)’da yavaşça dönüyor', 'Durma noktası kaymış: trimpotu ayarla ya da 1500 yerine 1490 – 1510 µs dene.'],
      ['Arduino resetleniyor', 'Servo akımı 5 V hattını çökertiyor; servoyu ayrı 5 – 6 V kaynaktan besle, GND’leri birleştir.'],
      ['Hiç dönmüyor', 'Sinyal ucu yanlış pin ya da attach çağrılmadı; besleme 4,8 V’un altında.'],
    ],
    equiv: [
      ['SG90', 'Aynı kasa ama 0 – 180° konum servosu.'],
      ['FS5103R', 'Daha büyük, daha güçlü sürekli dönen servo.'],
      ['N20 + DRV8833', 'Enkoderle tam hız/konum denetimi, daha çok parça.'],
    ],
    sim: 'Sinyal ucundaki kart pininin Servo darbe genişliği (ya da 40 – 400 Hz’lik PWM’in darbe süresi) okunur. 1500 µs çevresinde ±8 µs ölü bant vardır; sapma büyüdükçe hız doğrusal artar ve ≈ 400 µs sapmada besleme gerilimine bağlı en yüksek hıza (4,8 V’ta ≈ 110, 6 V’ta ≈ 130 dev/dk) ulaşır. Durma noktası özellik panelindeki trim değeriyle kaydırılabilir. Akım hızla artar; 4 V altında motor dönmez. Yük torku ve dişli boşluğu modellenmez.',
  },
  n20enc: {
    overview: [
      'N20, 12 mm genişliğinde, 10 mm kalınlığında küçük bir fırçalı DC motorun metal dişli kutusuyla birleştiği mikro redüktörlü motordur. Bu sürümde 1:100 dişli oranı vardır: motor 6 V’ta ≈ 15 000 dev/dk dönerken çıkış mili ≈ 150 dev/dk döner ve tork yüz kat artar. Motorun arka milinde küçük bir mıknatıs disk ve iki Hall sensörlü bir enkoder kartı bulunur.',
      'Enkoder, motor milinin her turunda her kanalda 7 darbe üretir; dişli oranıyla çıkış milinde kanal başına 700 darbe/tur eder. İki kanal (C1 ve C2) 90° kaymalıdır: ileri dönüşte C1 önce yükselir, geri dönüşte C2 önce yükselir. Bir kanalın yükselen kenarında öbür kanalın seviyesine bakarak hem hız hem yön ölçülür; her iki kanalın tüm kenarları sayılırsa çözünürlük dört katına (2 800 sayım/tur) çıkar.',
      'Motor uçları M1 ve M2 doğrudan Arduino pinine bağlanamaz; DRV8833, TB6612 ya da L9110S gibi bir H köprüsü sürücüyle sürülür. Enkoder VCC’si 3,3 – 5 V’tur ve çıkışları açık kollektörlüdür (kartta çekme dirençleri vardır). Darbeler hızlı geldiği için attachInterrupt ile sayılır. Hız ve konum ölçülebildiği için PID ile hız denetimi yapan robotlar ve çizgi izleyenler için uygundur.',
    ],
    absmax: [
      ['Motor gerilimi', '≈ 9 V (anma 6 V)'],
      ['Kilitli akım', '≈ 0,7 A (6 V)'],
      ['Enkoder VCC', '5,5 V'],
      ['Çıkış milindeki tork', '≈ 1,5 kg·cm (dişliler zarar görür)'],
    ],
    elec: [
      ['Motor gerilimi', '—', '3', '6', '7,5', 'V'],
      ['Yüksüz akım', '6 V', '—', '40', '60', 'mA'],
      ['Yüksüz hız', '6 V, çıkış mili', '—', '150', '—', 'dev/dk'],
      ['Sargı direnci', '—', '—', '≈ 8', '—', 'Ω'],
      ['Enkoder besleme', '—', '3,3', '5', '5,5', 'V'],
      ['Enkoder çözünürlüğü', 'çıkış mili, tek kanal', '—', '700', '—', 'darbe/tur'],
    ],
    package: [
      ['Motor + dişli', '12 × 10 × 24 mm, enkoderle ≈ 34 mm'],
      ['Mil', 'Ø3 mm D profil, ≈ 10 mm'],
      ['Kablo', '6 damar: M1, GND, C1, C2, VCC, M2 (renkler üreticiye göre değişir)'],
    ],
    formulas: [
      { name: 'Çıkış hızı', expr: 'n = (sayım / 700) / Δt · 60', note: 'Tek kanalın yükselen kenarları, Δt saniye.' },
      { name: 'Teker hızı', expr: 'v = n / 60 · π · D', note: 'D tekerlek çapı.' },
      { name: 'Motor modeli', expr: 'V = I · R + Ke · ω', note: 'Hız gerilimle doğrusal artar; yük akımı artırır.' },
    ],
    example: {
      title: 'Kesmeyle sayılan darbelerden hız',
      given: ['0,2 s içinde C1’in 350 yükselen kenarı sayıldı', 'Tekerlek çapı 43 mm'],
      steps: ['Tur = 350 / 700 = 0,5 tur.', 'n = 0,5 / 0,2 · 60 = 150 dev/dk.', 'v = 150 / 60 · π · 43 = 337,7 mm/s.'],
      result: 'Çıkış mili 150 dev/dk; robot ≈ 0,34 m/s ile ilerler.',
    },
    code: {
      lang: 'cpp',
      title: 'Arduino: enkoderle hız ve yön ölçümü',
      src: `volatile long sayim = 0;

void enkoder() {               // C1 yükselen kenar
  if (digitalRead(3)) sayim--; // C2 HIGH → geri
  else sayim++;
}

void setup() {
  Serial.begin(9600);
  pinMode(2, INPUT_PULLUP);    // C1
  pinMode(3, INPUT_PULLUP);    // C2
  attachInterrupt(digitalPinToInterrupt(2), enkoder, RISING);
}

void loop() {
  noInterrupts();
  long n = sayim;
  sayim = 0;
  interrupts();
  Serial.print("dev/dk: ");
  Serial.println(n * 60.0 / 700.0 / 0.2);
  delay(200);
}`,
    },
    test: [
      'Motor uçlarına 3 – 6 V uygula: mil dönmeli, akım yüksüzken 40 – 60 mA civarında olmalı.',
      'Enkodere 5 V ver, mili elle yavaşça çevirirken C1 ve C2’yi multimetreyle izle: 0 V ile 5 V arasında sırayla değişmeli.',
      'Motor uçları arasındaki direnç ≈ 8 Ω olmalı; açık devre fırça arızasıdır.',
    ],
    trouble: [
      ['Sayım hep 0', 'Enkoder VCC/GND bağlı değil ya da C1 kesme pinine (Uno’da 2 veya 3) bağlanmamış.'],
      ['Yön ters', 'M1/M2 ya da C1/C2 yer değiştirmiş; yazılımda işareti çevir.'],
      ['Hız okuması zıplıyor', 'Ölçüm penceresi kısa: 100 – 200 ms kullan ya da her iki kanalı say.'],
      ['Sürücü ısınıyor, motor dönmüyor', 'Mil kilitli; stall akımı ≈ 0,7 A.'],
    ],
    equiv: [
      ['TT sarı motor', 'Ucuz, plastik dişli, enkodersiz.'],
      ['JGA25-370 enkoderli', 'Daha büyük ve güçlü, 12 V.'],
      ['FS90R', 'Sürücüsüz, enkodersiz, Servo kütüphanesiyle.'],
    ],
    sim: 'Motor, sargı direnci (8 Ω) ve hızla orantılı karşı EMK’dan oluşan bir DC motor olarak çözülür; yük ayarı sürtünme akımını artırır ve hız 40 ms’lik zaman sabitiyle değişir. Enkoder motor milinde 7 darbe/tur (çıkışta 700 darbe/tur) üretir; ileride C1 önde, geride C2 önde olur. Çıkışlar VCC’ye 10 kΩ çekmeli açık kollektördür ve hızlı darbeler kaçmasın diye simülasyon ince adımla ilerler. Dişli boşluğu ve fırça gürültüsü modellenmez.',
  },
  nema17: {
    overview: [
      'NEMA17, ön yüzü 42,3 × 42,3 mm olan adım (step) motorların standart adıdır; bu parça 3B yazıcılarda en çok kullanılan 17HS4401 modelidir. İki fazlı (bipolar) bir motordur: içinde A ve B adında iki sargı ve 50 kutuplu bir mıknatıslı rotor vardır. Sargılara sırayla akım verildikçe rotor her seferinde 1,8° döner; bir tam tur 200 adımdır.',
      'Adım motoru konum geri beslemesi olmadan da tam konuma gider: verilen adım sayısı kadar döner, yük gücünü aşmadığı sürece adım kaçırmaz. Durduğunda sargılarda akım bulunduğu için mili yerinde tutar (tutma torku ≈ 0,4 N·m). Sargı direnci düşüktür (1,5 Ω); 12 V doğrudan verilirse 8 A çeker ve yanar. Bu yüzden akımı ayarlanabilir A4988 ya da DRV8825 gibi bir sürücüyle kullanılır.',
      'Sürücüler mikro adım yaparak iki sargının akımını sinüs ve kosinüs biçiminde paylaştırır; 1/16 mikro adımda tur başına 3 200 adım elde edilir, motor daha sessiz ve titreşimsiz döner. Kablo renkleri üreticiye göre değişir: aynı sargının iki ucu arasında ≈ 1,5 Ω ölçülür. Milin üstündeki GT2 kasnak 20 dişli olduğundan bir turda kayış 40 mm ilerler.',
    ],
    absmax: [
      ['Faz akımı', '1,7 A (anma)'],
      ['Sargı sıcaklığı', '≈ 130 °C (B sınıfı yalıtım)'],
      ['Yalıtım direnci', '100 MΩ (500 V DC)'],
      ['Gövde sıcaklığı', '≈ 80 °C’ye kadar normal'],
    ],
    elec: [
      ['Adım açısı', 'tam adım', '—', '1,8', '—', '°'],
      ['Faz akımı', '—', '—', '1,7', '—', 'A'],
      ['Faz direnci', '20 °C', '—', '1,5', '—', 'Ω'],
      ['Faz endüktansı', '1 kHz', '—', '2,8', '—', 'mH'],
      ['Tutma torku', 'iki faz anma akımı', '—', '0,42', '—', 'N·m'],
      ['Sürücü gerilimi', 'akım ayarlı sürücüyle', '12', '24', '36', 'V'],
    ],
    package: [
      ['Gövde', '42,3 × 42,3 × 40 mm, ≈ 280 g'],
      ['Mil', 'Ø5 mm D kesitli, 24 mm'],
      ['Bağlama', '4 × M3, 31 mm aralık; Ø22 mm merkezleme göbeği'],
      ['Bağlantı', '6 pin JST-PH konnektör + 4 damarlı kablo'],
    ],
    formulas: [
      { name: 'Tur başına adım', expr: 'N = 360° / 1,8° · mikro adım', note: '1/16’da 3 200 adım/tur.' },
      { name: 'Kayışlı eksen', expr: 'adım/mm = N / (diş · adım)', note: 'GT2 20 diş → 40 mm/tur.' },
      { name: 'Adım hızı', expr: 'f = v · adım/mm', note: 'v mm/s.' },
    ],
    example: {
      title: '3B yazıcı ekseninde adım/mm ve gereken darbe frekansı',
      given: ['1/16 mikro adım', 'GT2 kayış, 20 dişli kasnak (40 mm/tur)', 'Hedef hız 100 mm/s'],
      steps: ['N = 200 · 16 = 3 200 adım/tur.', 'adım/mm = 3 200 / 40 = 80.', 'f = 100 · 80 = 8 000 adım/s.'],
      result: '80 adım/mm; 100 mm/s için 8 kHz STEP darbesi gerekir.',
    },
    code: {
      lang: 'cpp',
      title: 'Arduino: AccelStepper ile ileri–geri (A4988 / DRV8825 üzerinden)',
      src: `#include "AccelStepper.h"

// STEP → 3, DIR → 4 (sürücüde RST–SLP köprülü, VMOT 12 V)
AccelStepper motor(AccelStepper::DRIVER, 3, 4);

void setup() {
  motor.setMaxSpeed(800);       // adım/s
  motor.setAcceleration(1600);  // adım/s²
  motor.moveTo(200);            // tam adımda 1 tur
}

void loop() {
  if (motor.distanceToGo() == 0) motor.moveTo(-motor.currentPosition());
  motor.run();
}`,
    },
    test: [
      'Multimetreyle uçlar arası direnci ölç: iki çift ≈ 1,5 Ω gösterir (aynı sargı), çiftler arası açık devredir.',
      'Uçlar boştayken mili çevir: rahat döner. Bir sargının iki ucunu kısa devre yapıp çevir: belirgin direnç hissedilir.',
      'Sürücüye bağlayıp yavaş hızda (100 adım/s) döndür: tıklamadan, düzgün dönmeli.',
    ],
    trouble: [
      ['Motor titriyor ama dönmüyor', 'Sargı çiftleri karışmış: bir sargının uçları 1A/1B’ye, öbürü 2A/2B’ye bağlanmalı.'],
      ['Yüksek hızda duruyor', 'İvme çok yüksek ya da besleme düşük; setAcceleration’ı azalt, VMOT’u 24 V’a çıkar.'],
      ['Motor çok ısınıyor', 'Vref yüksek: akımı anmanın % 70 – 80’ine ayarla.'],
      ['Ters dönüyor', 'Bir sargının uçlarını ters bağla ya da DIR mantığını çevir.'],
    ],
    equiv: [
      ['28BYJ-48 + ULN2003', 'Küçük, 5 V, dişli; çok yavaş ve zayıf.'],
      ['NEMA17 48 mm (17HS8401)', 'Daha uzun gövde, ≈ 0,52 N·m.'],
      ['NEMA23', '57 mm, 1 – 3 N·m; CNC için.'],
    ],
    sim: 'İki sargı 1,5 Ω direnç olarak çözülür. A4988 ya da DRV8825’e bağlıysa mil açısı sürücünün mikro adım sayacından hesaplanır (sargı bağlantısı ters ise yön de ters döner); sürücü yoksa sargı akımlarının işaretinden yarım adım (0,9°) izlenir. 3B modelde kasnak açıyı izleyerek döner. Faz akımı 2,2 A’i aşarsa ya da 12 V’tan yüksek gerilim doğrudan sargıya verilirse uyarı çıkar. Endüktans, tork, adım kaçırma ve rezonans modellenmez.',
  },
  a4988: {
    overview: [
      'A4988, bipolar adım motorlarını sürmek için yapılmış, akım ayarlı bir mikro adım sürücü entegresidir; bu parça, 3B yazıcılarda kullanılan 15 × 20 mm’lik Pololu uyumlu (StepStick) kartıdır. Arduino’dan yalnız iki sinyal gerekir: STEP ucundaki her yükselen kenar bir (mikro) adım ilerletir, DIR ucu yönü belirler. Motor akımı kart üstündeki küçük trimpotla ayarlanır.',
      'Entegrenin içinde iki tam H köprüsü ve bir akım kıyıcı (chopper) vardır. Sargı akımı küçük algılama dirençleri (genelde 0,1 Ω, R100) üzerinden ölçülür ve ayarlanan sınıra ulaşınca köprü kısa süre kapatılır; böylece 12 – 35 V gibi yüksek bir besleme, 1,5 Ω’luk sargıyı yakmadan hızlı akım yükselişi sağlar. MS1 – MS3 uçlarıyla tam, 1/2, 1/4, 1/8 ve 1/16 adım seçilir.',
      'Kart iki besleme ister: VMOT (8 – 35 V) motor için, VDD (3 – 5,5 V) mantık için. RST ve SLP uçları boşta bırakılırsa sürücü çalışmaz; ikisi birbirine köprülenir (SLP kartta çekmeli). EN LOW iken çıkışlar açıktır. VMOT’a sürücünün hemen yanına 100 µF kondansatör konmalı, motor sürücü beslenirken takılıp çıkarılmamalıdır; aksi halde gerilim sıçraması entegreyi yakar.',
    ],
    absmax: [
      ['VMOT', '35 V'],
      ['Mantık besleme VDD', '−0,3 … +7 V'],
      ['Çıkış akımı', '±2 A (soğutmalı)'],
      ['Mantık girişleri', '−0,3 … +7 V'],
      ['Eklem sıcaklığı', '150 °C (termal kapanma ≈ 165 °C)'],
    ],
    elec: [
      ['VMOT', '—', '8', '12', '35', 'V'],
      ['VDD', '—', '3', '5', '5,5', 'V'],
      ['Faz akımı', 'soğutucusuz', '—', '1', '≈ 1,2', 'A'],
      ['Kıyıcı eşiği', 'Rs = 0,1 Ω', '—', 'Vref / 0,8', '—', 'A'],
      ['STEP darbe genişliği', 'HIGH ve LOW', '1', '—', '—', 'µs'],
      ['Köprü direnci (RDS(on))', 'üst + alt, 25 °C', '—', '0,67', '—', 'Ω'],
    ],
    package: [
      ['Kart', '15,2 × 20,3 mm, 2 × 8 pin, 12,7 mm sıra aralığı'],
      ['Entegre', 'A4988SETTR, QFN-28 5 × 5 mm'],
      ['Algılama dirençleri', '2 × R100 (0,1 Ω) — bazı klonlarda R050 / R200'],
    ],
    formulas: [
      { name: 'Akım sınırı', expr: 'Imaks = Vref / (8 · Rs)', note: 'Rs = 0,1 Ω → Imaks = 1,25 · Vref.' },
      { name: 'Tam adımda sargı akımı', expr: 'I = 0,707 · Imaks', note: 'Tam adım tablosunda iki faz da % 70,7 akımla sürülür.' },
    ],
    example: {
      title: '17HS4401 için Vref ayarı',
      given: ['Motor anma akımı 1,7 A', 'Hedef: anmanın % 70’i', 'Rs = 0,1 Ω'],
      steps: ['Imaks = 1,7 · 0,7 = 1,19 A.', 'Vref = 1,19 · 8 · 0,1 = 0,952 V.', 'Trimpot ortasıyla GND arasını ölçerek 0,95 V’a ayarla.'],
      result: 'Vref ≈ 0,95 V → faz akımı ≈ 1,19 A.',
    },
    code: {
      lang: 'cpp',
      title: 'Arduino: A4988 ile AccelStepper',
      src: `#include "AccelStepper.h"

// STEP → 3, DIR → 4, RST–SLP köprülü, VDD → 5V, VMOT → 12 V
AccelStepper motor(AccelStepper::DRIVER, 3, 4);

void setup() {
  Serial.begin(9600);
  motor.setMaxSpeed(1000);
  motor.setAcceleration(2000);
  motor.moveTo(400);          // tam adımda 2 tur
}

void loop() {
  motor.run();
  if (motor.distanceToGo() == 0) {
    Serial.println(motor.currentPosition());
    motor.moveTo(-motor.currentPosition());
  }
}`,
    },
    test: [
      'VDD ve VMOT verilip motor bağlıyken, trimpotun ortası ile GND arasını ölç: Vref 0,3 – 1,2 V aralığında olmalı.',
      'RST–SLP köprüsünü kontrol et; EN boşta (LOW) olmalı.',
      'STEP’e yavaş darbe ver: motor her darbede tık sesiyle adım atmalı.',
    ],
    trouble: [
      ['Motor hiç tutmuyor', 'RST ya da SLP boşta; ikisini köprüle. VMOT bağlı değil.'],
      ['Sürücü aşırı ısınıyor', 'Vref yüksek: düşür ve küçük soğutucu tak.'],
      ['Yanlış mesafe gidiyor', 'MS1 – MS3 ayarı yazılımdakiyle farklı.'],
      ['Sürücü yandı', 'Motor beslenirken çıkarıldı ya da VMOT’ta kondansatör yok.'],
    ],
    equiv: [
      ['DRV8825', 'Pin uyumlu; 45 V, 1/32 adım, daha çok akım.'],
      ['TMC2208 / TMC2209', 'Çok sessiz, UART ayarlı.'],
      ['ULN2003', 'Yalnız unipolar 28BYJ-48 için.'],
    ],
    sim: 'STEP ucundaki her yükselen kenar (sürücü uyanıkken) mikro adım sayacını DIR yönünde ilerletir; MS1 – MS3 seviyeleri adım bölünmesini belirler. RST ya da SLP LOW/boştaysa, VMOT 8 V’un ya da VDD 3 V’un altındaysa sürücü çalışmaz ve neden raporlanır (boşta RST uyarı verir). Çıkışlar, Vref’ten hesaplanan sınırla sinüs/kosinüs biçiminde paylaştırılan akımı veren akım kaynakları olarak çözülür; NEMA17 açısı buradan izlenir. Isınma, termal kapanma ve kıyıcı dalgalanması modellenmez.',
  },
  drv8825: {
    overview: [
      'DRV8825, Texas Instruments’ın bipolar adım motoru sürücü entegresidir; bu parça A4988 ile pin uyumlu, mor renkli StepStick kartıdır. Aynı STEP/DIR arayüzünü kullanır ama 45 V’a kadar besleme, 2,2 A’e kadar faz akımı ve 1/32 mikro adım destekler. Bu yüzden 3B yazıcılarda ve CNC makinelerinde A4988’in daha güçlü yedeği olarak kullanılır.',
      'Entegrenin ısı çıkarma pedi kartın altındadır; kartın üstündeki küçük alüminyum soğutucu yüksek akımda gereklidir. Akım, trimpotla ayarlanan Vref gerilimine göre sınırlanır: Imaks = 2 · Vref. M0 – M2 uçlarıyla adım bölünmesi seçilir. FAULT ucu, aşırı akım ya da aşırı sıcaklıkta LOW olur ve sürücüyü korumaya alır.',
      'A4988’den farklı olarak mantık beslemesi kartın içinden üretilir; VDD ucu yoktur, o konumda FAULT bulunur. Uyandırmak için RST ve SLP’nin HIGH’a (5 V ya da 3,3 V’a) bağlanması gerekir. STEP darbesi en az 1,9 µs olmalıdır; AccelStepper’da setMinPulseWidth(2) önerilir. VMOT’a 100 µF kondansatör ve 8,2 V’un üstünde besleme şarttır.',
    ],
    absmax: [
      ['VMOT', '47 V'],
      ['Faz akımı', '2,5 A (tepe)'],
      ['Mantık girişleri', '−0,5 … +7 V'],
      ['Eklem sıcaklığı', '150 °C'],
    ],
    elec: [
      ['VMOT', '—', '8,2', '24', '45', 'V'],
      ['Faz akımı', 'soğutuculu', '—', '1,5', '2,2', 'A'],
      ['Akım sınırı', 'Rs = 0,1 Ω', '—', '2 · Vref', '—', 'A'],
      ['STEP darbe genişliği', 'HIGH ve LOW', '1,9', '—', '—', 'µs'],
      ['Giriş HIGH eşiği', '—', '2,2', '—', '5,25', 'V'],
      ['Köprü direnci (RDS(on))', 'üst + alt, 25 °C', '—', '0,4', '—', 'Ω'],
    ],
    package: [
      ['Kart', '15,2 × 20,3 mm, 2 × 8 pin, mor lehim maskesi'],
      ['Entegre', 'HTSSOP-28, 9,7 × 4,4 mm, alt ısı pedi'],
      ['Soğutucu', '≈ 9 × 9 mm alüminyum, yapışkan bantlı'],
    ],
    formulas: [
      { name: 'Akım sınırı', expr: 'Imaks = 2 · Vref', note: 'Rs = 0,1 Ω olan kartlarda.' },
      { name: 'Tam adımda sargı akımı', expr: 'I = 0,707 · Imaks', note: 'Tam adım konumlarında.' },
    ],
    example: {
      title: '1,2 A için Vref ayarı',
      given: ['İstenen akım sınırı 1,2 A'],
      steps: ['Vref = 1,2 / 2 = 0,6 V.', 'Tam adım konumunda sargı akımı = 0,707 · 1,2 = 0,85 A.'],
      result: 'Vref 0,6 V’a ayarlanır; tam adımda sargılar ≈ 0,85 A çeker.',
    },
    code: {
      lang: 'cpp',
      title: 'Arduino: DRV8825 ile hız artırma',
      src: `#include "AccelStepper.h"

// STEP → 3, DIR → 4, RST ve SLP → 5V, VMOT → 12 – 24 V
AccelStepper motor(AccelStepper::DRIVER, 3, 4);

void setup() {
  motor.setMinPulseWidth(2);    // DRV8825 ≥ 1,9 µs ister
  motor.setMaxSpeed(1500);
  motor.setAcceleration(3000);
}

void loop() {
  motor.moveTo(3200);
  motor.runToPosition();        // engelleyerek git
  delay(500);
  motor.moveTo(0);
  motor.runToPosition();
  delay(500);
}`,
    },
    test: [
      'Trimpot üstüyle GND arasında Vref’i ölç: 0,5 V → 1 A sınır.',
      'FAULT ucunu ölç: normalde HIGH (≈ 5 V) olmalı.',
      'Motoru bağlamadan VMOT verip akım çekişine bak: yalnız birkaç mA olmalı.',
    ],
    trouble: [
      ['Hiç adım atmıyor', 'RST/SLP LOW ya da boşta; 5 V’a bağla. VMOT 8,2 V’un altında.'],
      ['Adım kaçırıyor', 'STEP darbesi çok kısa (setMinPulseWidth) ya da akım düşük.'],
      ['Ara ara duruyor', 'Termal koruma: soğutucu ve fan ekle, Vref’i düşür.'],
    ],
    equiv: [
      ['A4988', 'Daha ucuz, 35 V, 1/16 adım.'],
      ['TMC2209', 'Sessiz ve akıllı; daha pahalı.'],
      ['TB6600', 'Kutulu, 4 A; NEMA23 için.'],
    ],
    sim: 'STEP yükselen kenarları (RST ve SLP HIGH, VMOT ≥ 8,2 V iken) mikro adım sayacını DIR yönünde ilerletir; M0 – M2 seviyeleri tam adımdan 1/32’ye kadar bölünmeyi seçer, uçlardaki iç 100 kΩ çekme dirençleri boşta LOW verir. Sargılar Imaks = 2 · Vref sınırlı sinüs/kosinüs akım kaynaklarıyla sürülür, NEMA17 açısı sayaçtan izlenir. FAULT çıkışı ve termal koruma modellenmez.',
  },
  bts7960: {
    overview: [
      'IBT-2 kartı, iki adet BTS7960 yarım köprü entegresinden oluşan yüksek akımlı bir H köprüsü motor sürücüsüdür. Her BTS7960 içinde bir P kanallı üst ve bir N kanallı alt MOSFET, sürücü devresi ve koruma bulunur. İki yarım köprü birlikte motorun iki ucunu sürer; 43 A’e kadar tepe akım ve 5,5 – 27 V besleme ile scooter, akülü araba ve güçlü robot motorları için kullanılır.',
      'Kontrol 5 V mantıkla yapılır: R_EN ve L_EN yarım köprüleri etkinleştirir, RPWM motoru bir yöne, LPWM öbür yöne sürer. Hız için bu uçlardan birine PWM verilir, öbürü LOW tutulur. Kart üzerindeki 74HC244 tampon entegresi girişleri korur. R_IS ve L_IS uçları motor akımıyla orantılı (yaklaşık 1/8 500) küçük bir akım verir; bu akım kartın 1 kΩ direncinde gerilime dönüşür ve analogRead ile okunarak motor akımı ölçülür.',
      'Motor gücü B+ ve B− vidalı klemenslerinden gelir, motor M+ ve M− klemenslerine bağlanır; bu kalın hatlar mümkün olduğunca kısa ve kalın kabloyla yapılmalıdır. Büyük alüminyum soğutucu yüksek akımda ısıyı dağıtır. Aşırı sıcaklık, aşırı akım ve düşük gerilim korumaları vardır.',
    ],
    absmax: [
      ['B+ besleme', '−0,3 … +40 V (çalışma ≤ 27 V)'],
      ['Motor akımı', '43 A tepe (soğutuculu, kısa süre)'],
      ['Mantık girişleri', '−0,3 … +5,3 V'],
      ['Eklem sıcaklığı', '−40 … +150 °C'],
    ],
    elec: [
      ['B+ besleme', '—', '5,5', '12', '27', 'V'],
      ['VCC (mantık)', '—', '4,5', '5', '5,5', 'V'],
      ['Köprü direnci', 'üst + alt, 25 °C', '—', '16', '—', 'mΩ'],
      ['PWM frekansı', '—', '—', '≈ 1', '25', 'kHz'],
      ['IS akım oranı kILIS', 'IL = 10 A', '—', '8 500', '—', '—'],
      ['Sürekli akım', 'soğutuculu', '—', '≈ 15', '≈ 30', 'A'],
    ],
    package: [
      ['Kart', '≈ 50 × 50 × 43 mm (soğutucu dahil)'],
      ['Kontrol', '8 pin başlık: RPWM LPWM R_EN L_EN R_IS L_IS VCC GND'],
      ['Güç', '2 × 2 vidalı klemens: M+ M− / B+ B−'],
    ],
    formulas: [
      { name: 'Akım ölçümü', expr: 'I = (ADC · 5 / 1023) / 1 kΩ · 8 500', note: 'IS gerilimi = I / 8 500 · 1 kΩ.' },
      { name: 'Köprü kaybı', expr: 'P = I² · RDS(on)', note: '≈ 16 mΩ toplam.' },
    ],
    example: {
      title: 'R_IS ucundan motor akımını okumak',
      given: ['Motor akımı 10 A', 'kILIS = 8 500, IS direnci 1 kΩ', 'Uno ADC 10 bit, 5 V'],
      steps: [
        'IS akımı = 10 / 8 500 = 1,176 mA → gerilim = 1,176 V.',
        'ADC = 1,176 / 5 · 1023 = 240,7 → 241.',
        'Geri dönüş: 241 · 5 / 1023 / 1 000 · 8 500 = 10,01 A.',
      ],
      result: 'analogRead ≈ 241 okur; bu ≈ 10 A motor akımına karşılık gelir.',
    },
    code: {
      lang: 'cpp',
      title: 'Arduino: IBT-2 ile hız/yön ve akım ölçümü',
      src: `const int RPWM = 5, LPWM = 6, R_EN = 7, L_EN = 8;

void setup() {
  Serial.begin(9600);
  pinMode(R_EN, OUTPUT);
  pinMode(L_EN, OUTPUT);
  digitalWrite(R_EN, HIGH);
  digitalWrite(L_EN, HIGH);
}

void loop() {
  analogWrite(LPWM, 0);
  analogWrite(RPWM, 180);                       // ileri, % 70
  delay(1000);
  float amper = analogRead(A0) * 5.0 / 1023.0 / 1000.0 * 8500.0;  // R_IS → A0
  Serial.println(amper);
  analogWrite(RPWM, 0);
  delay(500);
}`,
    },
    test: [
      'VCC 5 V, B+ 12 V verip motorsuz çıkışları ölç: R_EN/L_EN LOW iken M+ ile M− boşta olmalı.',
      'R_EN ve L_EN HIGH, RPWM HIGH yapınca M+ ≈ B+, M− ≈ 0 V olmalı.',
      'B+ ile B− arasında kısa devre olmadığını multimetreyle kontrol et (ters bağlama koruması yoktur).',
    ],
    trouble: [
      ['Motor dönmüyor', 'R_EN ve L_EN HIGH değil ya da VCC 5 V bağlı değil.'],
      ['Kart ısınıyor, motor yavaş', 'PWM frekansı çok yüksek ya da hem RPWM hem LPWM aynı anda HIGH.'],
      ['IS okuması hep 0', 'IS ucu analog pine bağlı değil ya da motor akımı çok düşük (ölçüm < 1 A’de kaba).'],
    ],
    equiv: [
      ['L298N', 'Çok daha küçük akım (2 A), büyük kayıp.'],
      ['TB6612FNG', '1,2 A’e kadar, küçük motorlar için.'],
      ['Cytron MD10C', '13 A, tek PWM + DIR arayüzü.'],
    ],
    sim: 'İki yarım köprü, etkinleştirildiğinde (R_EN/L_EN HIGH ve VCC > 4 V) 8 mΩ’luk anahtarlarla motor ucunu B+ ya da B−’ye bağlar; PWM verilen girişin doluluk oranı ortalama gerilimi belirler, iki giriş de HIGH ya da LOW ise motor frenlenir, etkin değilse uçlar boşta kalır. R_IS ve L_IS, motor akımının 1/8 500’i kadar akımı 1 kΩ’a vererek gerilim üretir. Aşırı akım/ısı koruması uyarı olarak raporlanır, kesme modellenmez.',
  },
  drv8833: {
    overview: [
      'DRV8833, iki küçük DC motoru (ya da bir bipolar adım motorunu) sürebilen çift H köprüsü entegresidir; bu parça onun küçük kırmızı kartıdır. Düşük gerilimde çalışabilmesi (2,7 – 10,8 V) ve MOSFET çıkışları sayesinde L298N’e göre çok daha az ısınır ve pille çalışan küçük robotlarda, N20 ve TT motorlarında tercih edilir. Kanal başına 1,2 A sürekli, 2 A tepe akım verir.',
      'Her kanal iki girişle denetlenir: AIN1/AIN2 ve BIN1/BIN2. 1-0 ileri, 0-1 geri, 1-1 fren (iki uç kısa devre), 0-0 boşta (coast) anlamına gelir. Hız için girişlerden birine PWM verilir. Entegrede aşırı akım koruması vardır; kısa devrede çıkışlar kapanır ve hata ucu (ULT / nFAULT) LOW olur. EEP (nSLEEP) LOW yapılırsa entegre uyku moduna girer ve neredeyse hiç akım çekmez.',
      'Kartta besleme ve mantık için tek bir VCC ucu vardır; giriş eşikleri 3,3 V ve 5 V mantıkla uyumludur. Motor gürültüsünün Arduino’yu resetlememesi için motor beslemesi ayrı bir pilden alınabilir, GND’ler birleştirilir. Motor uçlarına 100 nF seramik kondansatör lehimlemek fırça gürültüsünü azaltır.',
    ],
    absmax: [
      ['VCC (VM)', '−0,3 … +11,8 V'],
      ['Mantık girişleri', '−0,5 … +7 V'],
      ['Çıkış tepe akımı', '2 A (kanal)'],
      ['Eklem sıcaklığı', '150 °C'],
    ],
    elec: [
      ['Besleme', '—', '2,7', '5', '10,8', 'V'],
      ['Sürekli akım', 'kanal başına', '—', '1,2', '1,5', 'A'],
      ['Köprü direnci', 'üst + alt', '—', '0,36', '—', 'Ω'],
      ['Aşırı akım eşiği', '—', '2', '—', '3,3', 'A'],
      ['Uyku akımı', 'nSLEEP LOW', '—', '1,6', '2,5', 'µA'],
      ['Giriş HIGH eşiği', '—', '2', '—', '5,5', 'V'],
    ],
    package: [
      ['Kart', '≈ 18,5 × 20,5 mm, 2 × 6 pin'],
      ['Entegre', 'HTSSOP-16, 5 × 4,4 mm'],
    ],
    formulas: [
      { name: 'Köprü gerilim düşümü', expr: 'Vdüşüm = I · RDS(on)', note: '≈ 0,36 Ω (üst + alt).' },
      { name: 'Kayıp güç', expr: 'P = I² · RDS(on)', note: 'Kanal başına.' },
      { name: 'Ortalama motor gerilimi', expr: 'Vort = D · VCC', note: 'D: PWM doluluk oranı.' },
    ],
    example: {
      title: '0,8 A’lik motorda kayıp',
      given: ['Motor akımı 0,8 A', 'RDS(on) toplam 0,36 Ω'],
      steps: ['Düşüm = 0,8 · 0,36 = 0,288 V.', 'Kayıp = 0,8² · 0,36 = 0,23 W.'],
      result: 'Motor besleme geriliminden ≈ 0,29 V eksik alır; entegre ≈ 0,23 W ısı yayar (soğutucu gerekmez).',
    },
    code: {
      lang: 'cpp',
      title: 'Arduino: DRV8833 ile iki motor',
      src: `const int AIN1 = 5, AIN2 = 6, BIN1 = 9, BIN2 = 10;

void motorA(int hiz) {          // −255 … 255
  if (hiz >= 0) { analogWrite(AIN1, hiz); digitalWrite(AIN2, LOW); }
  else { digitalWrite(AIN1, LOW); analogWrite(AIN2, -hiz); }
}

void setup() {
  pinMode(AIN2, OUTPUT);
  pinMode(BIN1, OUTPUT);
  pinMode(BIN2, OUTPUT);
}

void loop() {
  motorA(200);
  delay(1500);
  motorA(-120);
  delay(1500);
}`,
    },
    test: [
      'VCC 5 V verip AIN1 HIGH, AIN2 LOW yap: AO1–AO2 arasında ≈ +5 V ölçülmeli.',
      'Girişleri değiştirince polarite tersine dönmeli; ikisi LOW iken çıkışlar boşta.',
      'EEP (nSLEEP) ucunun HIGH olduğunu kontrol et.',
    ],
    trouble: [
      ['Motor kısa süre dönüp duruyor', 'Aşırı akım koruması: motor kilitli ya da 2 A’den çok çekiyor.'],
      ['Hiç çıkış yok', 'EEP LOW ya da VCC 2,7 V’un altında.'],
      ['Arduino resetleniyor', 'Motor gürültüsü: ayrı besleme ve kondansatör kullan.'],
    ],
    equiv: [
      ['TB6612FNG', '15 V’a kadar, ayrı PWM girişli.'],
      ['L9110S', 'Daha ucuz, korumasız.'],
      ['L298N', 'Daha yüksek gerilim; çok ısınır, 2 V düşüm.'],
    ],
    sim: 'Her kanal, girişlerin mantık seviyesine (PWM ise doluluk oranına) göre 0,18 Ω’luk anahtarlarla çıkışları VCC’ye ya da GND’ye bağlayan bir H köprüsü olarak çözülür; 1-1 fren, 0-0 boşta. EEP boşta HIGH çekilidir, LOW iken çıkışlar kapanır. Kanal akımı 2,2 A’i aşarsa aşırı akım koruması çıkışı kapatır ve ULT LOW olur. Isınma ve PWM dalgalanması modellenmez.',
  },
  l9110s: {
    overview: [
      'L9110S kartı, iki küçük DC motoru sürmek için iki adet L9110S H köprüsü entegresi taşıyan, çok ucuz bir motor sürücüsüdür. Her entegre bir motoru sürer ve 2,5 – 12 V beslemede 800 mA sürekli akım verir. Oyuncak motorlar, TT sarı motorlar ve küçük fanlar için yeterlidir; vidalı klemensleri sayesinde motorlar lehimsiz bağlanır.',
      'Her motorun iki girişi vardır: A-IA/A-IB ve B-IA/B-IB. Bir giriş HIGH, öbürü LOW ise motor bir yöne döner; ikisi aynı seviyedeyse motor durur (fren). Hız için bir girişe PWM verilir, öbürü LOW tutulur; ters yönde PWM HIGH yerine LOW tarafa uygulanır. Kartta ayrı bir mantık beslemesi yoktur, girişler doğrudan 3,3 V ve 5 V mantıkla sürülebilir.',
      'L9110S’in koruma devreleri sınırlıdır: kısa devre ya da kilitli motor entegreyi çabuk ısıtır ve bozabilir. Çıkış transistörlerinde toplam ≈ 0,8 V gerilim düşer. Kart üzerindeki kırmızı LED beslemeyi gösterir. Daha güçlü ve korumalı bir çözüm için DRV8833 ya da TB6612 tercih edilir.',
    ],
    absmax: [
      ['VCC', '12 V'],
      ['Çıkış sürekli akımı', '800 mA (kanal)'],
      ['Çıkış tepe akımı', '1,5 – 2 A'],
      ['Çalışma sıcaklığı', '0 … +80 °C'],
    ],
    elec: [
      ['Besleme', '—', '2,5', '5', '12', 'V'],
      ['Sürekli akım', 'kanal başına', '—', '—', '0,8', 'A'],
      ['Çıkış doyma gerilimi', 'I = 750 mA, toplam', '—', '≈ 0,85', '—', 'V'],
      ['Giriş HIGH eşiği', '—', '2,5', '—', '9', 'V'],
      ['Boşta akım', '—', '—', '≈ 0,5', '2', 'mA'],
      ['PWM frekansı', '—', '—', '≈ 1', '≈ 20', 'kHz'],
    ],
    package: [
      ['Kart', '≈ 29 × 25 mm, 6 pin başlık + 2 × 2 vidalı klemens'],
      ['Entegre', '2 × L9110S, SOP-8'],
    ],
    formulas: [
      { name: 'Motora düşen gerilim', expr: 'Vmotor = VCC − I · Reş', note: 'Reş ≈ 1 Ω (iki çıkış transistörü).' },
      { name: 'Entegre kaybı', expr: 'P ≈ I² · Reş', note: '' },
    ],
    example: {
      title: '5 V’ta 750 mA çeken motor',
      given: ['VCC = 5 V', 'Motor akımı 0,75 A', 'Reş ≈ 1 Ω'],
      steps: ['Düşüm = 0,75 · 1 = 0,75 V.', 'Motor gerilimi = 5 − 0,75 = 4,25 V.', 'Kayıp = 0,75² · 1 = 0,56 W.'],
      result: 'Motor ≈ 4,25 V alır; entegre ≈ 0,56 W ile belirgin ısınır, sürekli sınırda çalışılmamalı.',
    },
    code: {
      lang: 'cpp',
      title: 'Arduino: L9110S ile iki tekerlek',
      src: `const int A_IA = 5, A_IB = 4, B_IA = 6, B_IB = 7;

void setup() {
  pinMode(A_IB, OUTPUT);
  pinMode(B_IB, OUTPUT);
}

void loop() {
  digitalWrite(A_IB, LOW);  analogWrite(A_IA, 200);  // A ileri
  digitalWrite(B_IB, LOW);  analogWrite(B_IA, 200);  // B ileri
  delay(2000);
  analogWrite(A_IA, 0);     analogWrite(B_IA, 0);    // dur
  delay(1000);
}`,
    },
    test: [
      'VCC ve GND verince kart üstü LED yanmalı.',
      'A-IA HIGH, A-IB LOW yapıp motor klemensinde ≈ VCC − 0,8 V ölç.',
      'Girişleri ters çevir, polarite değişmeli.',
    ],
    trouble: [
      ['Motor zayıf dönüyor', 'Çıkış düşümü ≈ 0,8 V; besleme gerilimini artır ya da daha düşük dirençli sürücü kullan.'],
      ['Entegre aşırı ısınıyor', 'Motor 800 mA’den çok çekiyor; DRV8833 / TB6612 kullan.'],
      ['Ters yönde PWM çalışmıyor', 'Ters yönde PWM’i A-IB’ye ver, A-IA’yı LOW tut.'],
    ],
    equiv: [
      ['DRV8833', 'Aynı boyut, aşırı akım korumalı, daha az kayıp.'],
      ['L298N', 'Daha büyük gerilim; daha çok ısı ve düşüm.'],
      ['TB6612FNG', '1,2 A, ayrı PWM girişleri.'],
    ],
    sim: 'Her kanal, girişlerin mantık seviyesine ya da PWM oranına göre motor uçlarını 0,5 Ω’luk anahtarlarla VCC’ye veya GND’ye bağlayan bir H köprüsü olarak çözülür; iki giriş aynı seviyedeyse çıkışlar GND’ye çekilip motor frenlenir. Kanal akımı 0,8 A’i aşarsa ısınma, 1,5 A’i aşarsa bozulma uyarısı verilir; termal kapanma modellenmez. Kart LED’i VCC varken yanar.',
  },
  dfplayer: {
    overview: [
      'DFPlayer Mini, microSD karttaki MP3 ve WAV dosyalarını çalan, 20 × 20 mm’lik küçük bir ses modülüdür. İçinde MP3 kod çözücü, DAC ve 3 W’a kadar küçük bir hoparlörü doğrudan sürebilen 8002 sınıfı bir yükselteç bulunur. Arduino modüle seri port (UART, 9600 baud) üzerinden komut gönderir: şu parçayı çal, sesi ayarla, durdur, sonraki gibi; sesin kendisi Arduino’dan geçmez.',
      'Dosyalar kartın kökünde mp3 klasöründe 0001.mp3, 0002.mp3 gibi dört haneli numarayla ya da 01, 02 klasörlerinde 001.mp3 biçiminde adlandırılır. Kart FAT16/FAT32 biçimli olmalı, en çok 32 GB desteklenir. BUSY ucu çalarken LOW olur; Arduino bunu okuyarak parçanın bitip bitmediğini anlayabilir. IO_1 ve IO_2 uçlarına bağlanan düğmelerle Arduino olmadan da önceki/sonraki parça seçilebilir.',
      'Modül 3,2 – 5 V ile beslenir ama seri giriş ucu 3,3 V mantıktadır; 5 V’luk Uno’nun TX’i modülün RX’ine 1 kΩ seri direnç üzerinden bağlanmalıdır, yoksa hoparlörden cızırtı duyulur. Hoparlör SPK_1 ve SPK_2 uçlarına bağlanır (bu uçlar GND’ye bağlanmamalıdır); kulaklık ya da harici yükselteç için DAC_R ve DAC_L uçları kullanılır.',
    ],
    absmax: [
      ['VCC', '5,5 V'],
      ['RX/TX', '3,3 V mantık (5 V için 1 kΩ seri direnç)'],
      ['Hoparlör çıkışı', '3 W, ≥ 4 Ω'],
      ['Çalışma sıcaklığı', '−40 … +70 °C'],
    ],
    elec: [
      ['Besleme', '—', '3,2', '4,2', '5,0', 'V'],
      ['Bekleme akımı', 'çalmıyor', '—', '15', '20', 'mA'],
      ['Seri hız', '—', '—', '9600', '—', 'baud'],
      ['Ses seviyesi', 'volume()', '0', '—', '30', 'kademe'],
      ['DAC çıkışı SNR', '—', '—', '85', '—', 'dB'],
      ['Hoparlör gücü', '8 Ω, 5 V', '—', '≈ 1,3', '3', 'W'],
    ],
    package: [
      ['Kart', '20,8 × 20,8 mm, 2 × 8 pin, 2,54 mm'],
      ['Yuva', 'microSD push-push'],
      ['Yükselteç', '8002A, SOP-8'],
    ],
    formulas: [
      { name: 'Hoparlör gücü (köprü çıkış)', expr: 'P = Vtepe² / (2 · R)', note: 'Vtepe ≈ VCC − 0,5 V.' },
      { name: 'Ses kademesi', expr: 'kazanç ≈ volume / 30', note: '0 sessiz, 30 en yüksek.' },
    ],
    example: {
      title: '5 V beslemede 8 Ω hoparlöre gücü',
      given: ['VCC = 5 V, tepe salınım ≈ 4,5 V', 'Hoparlör 8 Ω'],
      steps: ['P = 4,5² / (2 · 8) = 20,25 / 16.', 'P = 1,27 W.'],
      result: 'En yüksek seste ≈ 1,3 W; 3 W etiketi düşük empedanslı hoparlör ve kırpılmış ses içindir.',
    },
    code: {
      lang: 'cpp',
      title: 'Arduino: DFPlayer Mini ile parça çalma',
      src: `#include "SoftwareSerial.h"
#include "DFRobotDFPlayerMini.h"

SoftwareSerial ses(10, 11);   // modül TX → 10, modül RX ← 11 (1 kΩ seri)
DFRobotDFPlayerMini mp3;

void setup() {
  Serial.begin(9600);
  ses.begin(9600);
  if (!mp3.begin(ses)) {
    Serial.println("DFPlayer yok ya da kart takili degil");
    return;
  }
  mp3.volume(20);             // 0 … 30
  mp3.play(1);                // 0001.mp3
}

void loop() {
  if (mp3.available() && mp3.readType() == DFPlayerPlayFinished) {
    Serial.print("Bitti: ");
    Serial.println(mp3.read());
    mp3.next();
  }
}`,
    },
    test: [
      'Karta 0001.mp3 koy, VCC ve GND ver, IO_2’yi kısa süre GND’ye değdir: hoparlörden ilk parça çalmalı ve BUSY LOW olmalı.',
      'Hoparlör uçları arasında (SPK_1–SPK_2) direnç hoparlörün empedansını (4 – 8 Ω) göstermeli.',
      'Seri komutla readFileCounts çağırıp karttaki dosya sayısını oku.',
    ],
    trouble: [
      ['begin false dönüyor', 'RX/TX çapraz değil, 1 kΩ seri direnç yok ya da kart takılı değil.'],
      ['Yanlış parça çalıyor', 'Dosyalar kopyalanma sırasına göre numaralanır; 0001.mp3 adlandırmasıyla mp3 klasörüne koy ve playMp3Folder kullan.'],
      ['Hoparlörde cızırtı', 'RX’e 5 V doğrudan bağlı; seri direnç ekle. Besleme yetersiz.'],
    ],
    equiv: [
      ['YX5300 seri MP3 modülü', 'Kulaklık çıkışlı, hoparlör yükselteci yok.'],
      ['ISD1820', 'Kayıt + çalma, 10 s; kart gerekmez.'],
      ['ESP32 + I2S DAC', 'Yazılımla çözülen ses, daha esnek.'],
    ],
    sim: 'DFRobotDFPlayerMini komutları (play, volume, next, previous, pause, start, stop, loop, readState, readFileCounts…) modülün durumunu değiştirir; komut başına ≈ 12 ms, sorgu başına ≈ 30 ms geçer. begin, RX ucu bu karta bağlı ve VCC ≥ 3,2 V olan modülü arar. Parça uzunluğu ve kart dosya sayısı özellik panelinden gelir; parça bitince DFPlayerPlayFinished olayı üretilir, BUSY çalarken LOW olur, IO_1 / IO_2 GND’ye çekilince önceki / sonraki parça seçilir. Hoparlör uçları ses seviyesiyle orantılı değişken bir sinyal verir; gerçek ses çözülmez.',
  },
};
