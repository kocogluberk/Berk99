// Seviye 9 — Haberleşme ve IoT
// UART (Bluetooth), I2C, SPI (RFID), veri kaydı (SD + RTC) ve kablosuz (nRF24) haberleşme.
import { withCode, first, comps, lastNum, lastLine, serialHas, high, hasCode, noError, stateOf, sketch, sym, ARROW_DEF } from './kit.js';
import { table } from '../presets-extra.js';
import { EXAMPLES } from '../mcu/examples.js';

// ------------------------------------------------------------------ 9.6 Wi-Fi yardımcıları

const WIFI_SOL = EXAMPLES.find((e) => e.id === 'esp-web-led').code;
// başlangıç: /kapa işleyicisi ve bağlantısı yok
const WIFI_START = WIFI_SOL.replace(/void kapa\(\) \{[\s\S]*?\n\}\n\n/, '').replace('  server.on("/kapa", kapa);\n', '');

function wifiStart() {
  const { c, b, add, W } = table('esp32', WIFI_START);
  const r = add('resistor', { resistance: 220 }, { x: 6, z: -7 }, 1);
  const led = add('led', { color: 'green' }, { x: 6, z: -11 }, 1);
  W(b, 'D23', r, 1, 'orange');
  W(r, 0, led, 'Anot', 'orange');
  W(led, 'Katot', b, 'GND', 'black');
  return c;
}

/** Karttaki web sunucusuna kayıtlı yollar */
const routes = (x) => [...(x.sim.wifi?.hosts.values() || [])].flatMap((h) => [...h.servers.values()].flatMap((s) => s.routes.map((r) => r.path)));

// ------------------------------------------------------------------ 9.1 Bluetooth (UART)

const BT_CODE = `// HC-05 TXD -> 10, RXD -> 11. Telefondan "1" gönder: LED (13) yanar, "0": söner.
#include <SoftwareSerial.h>
SoftwareSerial bt(10, 11);   // RX, TX
bool acik = false;

void setup() {
  bt.begin(9600);
  pinMode(13, OUTPUT);
  bt.println("Hazir. 1 = ac, 0 = kapat");
}

void loop() {
  if (bt.available()) {
    char k = bt.read();
    if (k == '1') {
      acik = true;
      digitalWrite(13, HIGH);
      bt.println("LED acik");
    }
    if (k == '0') {
      acik = false;
      digitalWrite(13, LOW);
      bt.println("LED kapali");
    }
    // GÖREV: '?' gelirse telefona "Durum: acik" ya da "Durum: kapali" yaz.

  }
  delay(10);
}
`;
const BT_SOL = BT_CODE.replace('    // GÖREV: \'?\' gelirse telefona "Durum: acik" ya da "Durum: kapali" yaz.\n', '    if (k == \'?\') {\n      if (acik) bt.println("Durum: acik");\n      else bt.println("Durum: kapali");\n    }\n');

// ------------------------------------------------------------------ 9.2 I2C hava istasyonu

const WX_CODE = `// I2C: SDA→A4, SCL→A5 (iki sensör aynı hatta)
Adafruit_BMP280 bmp;   // adres 0x76
BH1750 isik;           // adres 0x23

void setup() {
  Serial.begin(9600);
  if (!bmp.begin(0x76)) Serial.println("BMP280 yok");
  isik.begin();
}

void loop() {
  float basinc = bmp.readPressure() / 100.0;
  Serial.print("Sicaklik: "); Serial.print(bmp.readTemperature()); Serial.print(" C  ");
  Serial.print("Basinc: "); Serial.print(basinc); Serial.print(" hPa  ");
  Serial.print("Yukseklik: "); Serial.print(bmp.readAltitude(1013.25)); Serial.print(" m  ");
  Serial.print("Isik: "); Serial.print(isik.readLightLevel()); Serial.println(" lx");
  // GÖREV: basınç 1000 hPa'nın altındaysa "Tahmin: yagmur olabilir" yazdır.

  delay(2000);
}
`;
const WX_SOL = WX_CODE.replace('  // GÖREV: basınç 1000 hPa\'nın altındaysa "Tahmin: yagmur olabilir" yazdır.\n', '  if (basinc < 1000) Serial.println("Tahmin: yagmur olabilir");\n');

// ------------------------------------------------------------------ 9.3 RFID (SPI)

const RFID_CODE = `// RC522: SDA→10, SCK→13, MOSI→11, MISO→12, RST→9, 3.3V→3V3, GND→GND
// Yeşil LED 7 (izin), kırmızı LED 6 (red). Okuyucunun özelliklerinden kart seç.
MFRC522 mfrc522(10, 9);
const String YETKILI = "DEADBEEF";

void setup() {
  Serial.begin(9600);
  SPI.begin();
  mfrc522.PCD_Init();
  pinMode(7, OUTPUT);
  pinMode(6, OUTPUT);
  Serial.println("Karti okutun...");
}

void loop() {
  if (!mfrc522.PICC_IsNewCardPresent()) return;
  if (!mfrc522.PICC_ReadCardSerial()) return;
  String id = "";
  for (byte i = 0; i < mfrc522.uid.size; i++) {
    if (mfrc522.uid.uidByte[i] < 0x10) id += "0";
    id += String(mfrc522.uid.uidByte[i], HEX);
  }
  id.toUpperCase();
  Serial.print("Kart: ");
  Serial.println(id);
  // GÖREV: mavi anahtarlık (A35F1C0B) da kapıyı açabilsin.
  if (id == YETKILI) {
    Serial.println("Kapi acildi");
    digitalWrite(7, HIGH);
    delay(1500);
    digitalWrite(7, LOW);
  } else {
    Serial.println("Yetkisiz kart!");
    digitalWrite(6, HIGH);
    delay(1500);
    digitalWrite(6, LOW);
  }
  mfrc522.PICC_HaltA();
}
`;
const RFID_SOL = RFID_CODE.replace('  // GÖREV: mavi anahtarlık (A35F1C0B) da kapıyı açabilsin.\n  if (id == YETKILI) {', '  if (id == YETKILI || id == "A35F1C0B") {');
const doorResult = (x) => lastLine(x, /Kapi acildi|Yetkisiz/);

// ------------------------------------------------------------------ 9.4 SD kart

const SD_CODE = `// SD modülü: CS→4, SCK→13, MOSI→11, MISO→12. A0'daki sensörü her saniye karta yazar.
const int CS = 4;
unsigned long satir = 0;

void setup() {
  Serial.begin(9600);
  if (!SD.begin(CS)) {
    Serial.println("SD kart baslatilamadi");
    while (true) { }
  }
  File f = SD.open("veri.csv", FILE_WRITE);
  f.println("zaman_ms,deger");
  f.close();
  Serial.println("Kayit basladi");
}

void loop() {
  int deger = analogRead(A0);
  // GÖREV: başlığa ",yuzde" ekle ve her satıra deger * 100 / 1023 değerini de yaz.
  File f = SD.open("veri.csv", FILE_WRITE);
  if (f) {
    f.print(millis());
    f.print(",");
    f.println(deger);
    f.close();
    satir++;
    Serial.print("Satir ");
    Serial.print(satir);
    Serial.print(": ");
    Serial.println(deger);
  }
  delay(1000);
}
`;
const SD_SOL = SD_CODE.replace('f.println("zaman_ms,deger");', 'f.println("zaman_ms,deger,yuzde");')
  .replace('  // GÖREV: başlığa ",yuzde" ekle ve her satıra deger * 100 / 1023 değerini de yaz.\n', '')
  .replace('    f.println(deger);', '    f.print(deger);\n    f.print(",");\n    f.println(deger * 100L / 1023);');
const csvLines = (x) => String(first(x, 'sdcard')?.props.files?.['veri.csv'] ?? '').split('\n').map((s) => s.trim()).filter(Boolean);

// ------------------------------------------------------------------ 9.5 nRF24

const RF_TX = `// nRF24L01: CE→9, CSN→10, SCK→13, MOSI→11, MISO→12, VCC→3V3
RF24 radio(9, 10);
const byte adres[6] = "00001";
int sayac = 0;

void setup() {
  Serial.begin(9600);
  radio.begin();
  radio.openWritingPipe(adres);
  radio.setPALevel(RF24_PA_MIN);
  radio.stopListening();
}

void loop() {
  sayac++;
  int veri = sayac;   // GÖREV: alıcıya sayac * 10 gönder.
  bool ok = radio.write(&veri, sizeof(veri));
  Serial.print(sayac);
  Serial.println(ok ? " gonderildi" : " alici yok");
  delay(1000);
}
`;
const RF_SOL = RF_TX.replace('int veri = sayac;   // GÖREV: alıcıya sayac * 10 gönder.', 'int veri = sayac * 10;');

export const L9 = [
  // ------------------------------------------------------------------ 9.1
  {
    id: 'l9-uart',
    level: 9,
    title: '9.1 Seri haberleşme (UART) ve Bluetooth',
    tagline: 'İki tel, bir sohbet',
    duration: '25 dk',
    parts: ['Arduino Uno', 'HC-05 Bluetooth', 'LED'],
    goals: ['UART’ın TX/RX ve baud hızı kavramlarını anlamak', 'TX–RX çapraz bağlantısını yapmak', 'Telefondan gelen komutlara cevap veren program yazmak'],
    theory: [
      { h: 'UART: saatsiz seri haberleşme' },
      { p: 'UART’ta veri **tek tel** üzerinden bit bit gönderilir; ayrı bir saat hattı yoktur. Bu yüzden iki taraf **aynı hızda** (baud) konuşmak zorundadır. Her karakter 1 başlangıç biti + 8 veri biti + 1 bitiş biti = **10 bit** olarak gider.' },
      { fig: sketch(`${ARROW_DEF}${sym.box(80, 70, 100, 70, 'Arduino')}${sym.box(290, 70, 100, 70, 'HC-05')}${sym.arrow(130, 55, 240, 55, 'TX → RXD')}${sym.arrow(240, 88, 130, 88, 'RX ← TXD')}`, 380, 140), caption: 'Birinin konuştuğu (TX) uç, diğerinin dinlediği (RX) uca gider: **çapraz** bağlantı.' },
      { formula: 'karakter/s = baud / 10', where: '9600 baud → 960 karakter/saniye.' },
      { h: 'SoftwareSerial' },
      { p: 'Uno’nun tek donanım UART’ı (pin 0/1) USB ile paylaşılır. Bluetooth modülü için **SoftwareSerial** ile başka iki pin UART gibi kullanılır: `SoftwareSerial bt(RX, TX)`.' },
      { box: 'mistake', text: 'TX’i TX’e bağlamak en sık yapılan hatadır: iki taraf da konuşur, kimse dinlemez. Ayrıca HC-05’in RXD girişi 3,3 V’tur; gerçek devrede Arduino TX’inden gelen 5 V’u bölücüyle düşür.' },
      { box: 'life', text: 'GPS modülleri, parmak izi okuyucular, ESP8266 Wi-Fi kartları ve bilgisayardaki Seri Port ekranı hep UART konuşur.' },
    ],
    setup: () => withCode('Bluetooth ile LED (HC-05)', BT_CODE),
    setupText: 'HC-05: TXD → pin 10 (RX), RXD → pin 11 (TX). Modülü seçince açılan **Telefon** panelinden mesaj gönderebilirsin.',
    steps: [
      { text: 'HC-05’i seç, Telefon panelinden **1** gönder: LED yansın.', hint: 'Modüle tıkla → sağdaki telefon kutusuna 1 yazıp Gönder.', check: (x) => high(x, 13) && (stateOf(x, 'hc05')?.log || []).some((m) => /LED acik/.test(m.text)), why: 'Telefon → HC-05 → SoftwareSerial → `bt.read()` → `digitalWrite(13, HIGH)`.' },
      { kind: 'calc', text: '9600 baud’da saniyede en fazla kaç karakter gönderilir?', unit: 'karakter', answer: 960, tol: 0.01, why: 'Her karakter 10 bit: 9600 / 10 = 960.' },
      { kind: 'predict', text: 'HC-05’in TXD ucunu Arduino’nun TX pinine (11) bağlasaydık?', options: ['Daha hızlı çalışırdı', 'Mesajlar karta ulaşmazdı', 'Hiç fark etmezdi'], answer: 1, why: 'İki verici karşı karşıya: kimse dinlemiyor.' },
      { text: '**Kod görevi:** telefondan `?` gelince karta `Durum: acik` ya da `Durum: kapali` cevabı yazdır. Sonra telefondan **?** gönder.', code: true, solution: BT_SOL, check: (x) => (stateOf(x, 'hc05')?.log || []).some((m) => /Durum: (acik|kapali)/.test(m.text)) && hasCode(x, /'\?'/) && noError(x), why: 'Komut → cevap protokolü: akıllı ev cihazları telefona böyle durum bildirir.' },
    ],
    quiz: [
      { q: 'UART’ta iki tarafın aynı ayarlaması gereken şey?', options: ['Saat pini', 'Baud hızı', 'Adres', 'Kanal'], answer: 1, explain: 'Saat hattı olmadığından hız önceden anlaşılır.' },
      { q: 'Arduino TX pini HC-05’in hangi ucuna bağlanır?', options: ['TXD', 'RXD', 'STATE', 'EN'], answer: 1, explain: 'Çapraz: TX → RX.' },
      { q: '115200 baud’da saniyede yaklaşık kaç karakter?', options: ['1152', '11520', '115200', '960'], answer: 1, explain: '115200 / 10 = 11520.' },
    ],
    summary: ['UART: TX/RX, saatsiz; iki taraf aynı baud’da.', 'Karakter = 10 bit → baud / 10 karakter/s.', 'TX ↔ RX çapraz bağlanır.', 'SoftwareSerial başka pinlerde UART sağlar.'],
  },

  // ------------------------------------------------------------------ 9.2
  {
    id: 'l9-i2c',
    level: 9,
    title: '9.2 I2C veri yolu: bir hatta çok sensör',
    tagline: 'Adreslerle konuşmak',
    duration: '25 dk',
    parts: ['Arduino Uno', 'BMP280', 'BH1750'],
    goals: ['SDA/SCL hatlarını ve adres kavramını anlamak', 'Aynı hatta iki sensörü okumak', 'Ölçümden basit bir tahmin üretmek'],
    theory: [
      { h: 'İki kablo, çok cihaz' },
      { p: 'I2C’de tüm cihazlar aynı iki hatta bağlanır: **SDA** (veri) ve **SCL** (saat). Konuşmayı her zaman Arduino (**ana/master**) başlatır ve önce **adres** söyler; yalnızca o adresteki cihaz cevap verir.' },
      { fig: sketch(`${sym.wire([[30, 40], [350, 40]])}${sym.wire([[30, 70], [350, 70]])}${sym.text(20, 44, 'SDA', 'sk-t', 'end')}${sym.text(20, 74, 'SCL', 'sk-t', 'end')}${sym.box(80, 120, 80, 36, 'Arduino')}${sym.box(190, 120, 80, 36, 'BMP280 0x76')}${sym.box(300, 120, 80, 36, 'BH1750 0x23')}${[80, 190, 300].map((x) => sym.wire([[x - 10, 102], [x - 10, 40]]) + sym.wire([[x + 10, 102], [x + 10, 70]])).join('')}`, 380, 150), caption: 'Her cihaz farklı bir adresle aynı iki hatta asılı.' },
      { list: ['Hatlar **açık-kollektör**dür: cihazlar yalnızca LOW’a çeker; HIGH’ı **pull-up dirençleri** (genelde 4,7 kΩ) sağlar. Modüllerin çoğunda hazırdır.', 'Uno: SDA = A4, SCL = A5. ESP32: 21/22.', 'Tipik hız 100 kHz (standart) ya da 400 kHz (hızlı).'] },
      { h: 'Basınçtan yükseklik ve hava tahmini' },
      { p: 'Deniz seviyesinde hava basıncı ~**1013 hPa**’dır; yükseldikçe her ~8 m’de yaklaşık 1 hPa düşer. Aynı yerde basıncın düşmesi ise alçak basınç sisteminin (bulut, yağmur) yaklaştığını gösterebilir.' },
      { box: 'mistake', text: 'İki cihazın adresi aynıysa ikisi birden cevap verir ve veri bozulur. Çözüm: modüldeki adres seçme pinini (ADDR/SDO) kullan ya da bir I2C çoklayıcı (TCA9548A) ekle.' },
      { box: 'tip', text: 'Hattaki cihazları bulmak için “I2C tarayıcı” programı tüm adresleri (1–127) dener ve cevap verenleri yazar.' },
    ],
    setup: () => withCode('Hava istasyonu (BMP280 + BH1750)', WX_CODE),
    setupText: 'BMP280 (0x76) ve BH1750 (0x23) aynı I2C hattında (A4/A5). Program 2 saniyede bir sıcaklık, basınç, yükseklik ve ışığı yazıyor.',
    steps: [
      { kind: 'measure', text: 'Seri porttaki **basınç** değerini yaz.', unit: 'hPa', answer: (x) => lastNum(x, /Basinc: ([\d.]+)/), tol: 0.01, abs: 2, why: 'BMP280 basıncı Pa olarak verir; 100’e bölünce hPa olur.' },
      { kind: 'calc', text: 'BMP280’in adresi 0x76. Onluk karşılığı?', unit: '', answer: 118, tol: 0, why: '7 × 16 + 6 = 118.' },
      { text: 'BH1750’nin ışığını **1000 lx** yap; seri portta görünsün.', check: (x) => { const v = lastNum(x, /Isik: ([\d.]+)/); return v != null && Math.abs(v - 1000) < 30; }, why: 'Arduino 0x23 adresine sorunca yalnız BH1750 cevap verdi; aynı hattaki BMP280 karışmadı.' },
      { kind: 'predict', text: 'İki sensörün adresi aynı olsaydı ne olurdu?', options: ['Daha hızlı okunurdu', 'Cevaplar çakışır, veri bozulurdu', 'Biri otomatik adres değiştirirdi'], answer: 1, why: 'I2C’de adres benzersiz olmalı.' },
      { text: '**Kod görevi:** basınç **1000 hPa’nın altındaysa** `Tahmin: yagmur olabilir` yazdır. Sonra BMP280’in basıncını **990 hPa** yap.', code: true, solution: WX_SOL, check: (x) => first(x, 'bmp280').props.pressure < 1000 && serialHas(x, 'yagmur') && noError(x), why: 'Basit bir barometre tahmini: düşen basınç kötü havanın habercisi olabilir.' },
    ],
    quiz: [
      { q: 'I2C’de hangi iki hat kullanılır?', options: ['TX/RX', 'SDA/SCL', 'MOSI/MISO', 'D+/D−'], answer: 1, explain: 'Veri ve saat.' },
      { q: 'I2C hatlarında pull-up direnci neden gerekir?', options: ['Akımı artırmak için', 'Cihazlar yalnızca LOW’a çeker; HIGH’ı direnç sağlar', 'Gürültü üretmek için', 'Gerek yoktur'], answer: 1, explain: 'Açık-kollektör çıkış.' },
      { q: 'Basınç 1013 hPa’dan 1001 hPa’ya düştü (aynı yerde). Olası anlamı?', options: ['Güneşli hava', 'Alçak basınç: bulut/yağmur olasılığı', 'Deprem', 'Sensör bozuk'], answer: 1, explain: 'Düşen basınç kötüleşen havayı işaret edebilir.' },
    ],
    summary: ['I2C: SDA + SCL, her cihazın benzersiz adresi var.', 'Uno: A4/A5; pull-up dirençleri gerekir.', 'Bir hatta onlarca sensör bağlanabilir.'],
  },

  // ------------------------------------------------------------------ 9.3
  {
    id: 'l9-spi',
    level: 9,
    title: '9.3 SPI ve RFID kapı kilidi',
    tagline: 'Hızlı veri yolu, temassız kart',
    duration: '25 dk',
    parts: ['Arduino Uno', 'RC522 RFID', 'LED'],
    goals: ['SPI hatlarını (MOSI, MISO, SCK, SS) tanımak', 'RFID kartın UID’sini okumak', 'Yetki listesine göre karar veren kilit yazmak'],
    theory: [
      { h: 'SPI: dört tel, yüksek hız' },
      { table: { head: ['Hat', 'Görevi', 'Uno pini'], rows: [['SCK', 'Saat (ana cihaz üretir)', '13'], ['MOSI', 'Ana → yardımcı veri', '11'], ['MISO', 'Yardımcı → ana veri', '12'], ['SS / CS', 'Hangi cihazla konuşulacağını seçer (LOW = seçili)', '10 (herhangi bir pin)']] } },
      { p: 'SPI aynı anda iki yönlü (**full-duplex**) ve I2C’den çok daha hızlıdır (MHz’ler). Adres yoktur: her cihazın kendi **CS** teli vardır. SD kart, ekranlar ve RFID okuyucular SPI kullanır.' },
      { h: 'RFID nasıl çalışır?' },
      { p: 'Okuyucunun anteni 13,56 MHz’lik bir manyetik alan üretir. Karttaki bobin bu alandan **enerji alır** (pilsiz!) ve içindeki çip benzersiz kimliğini (**UID**, ör. DE AD BE EF) geri yollar.' },
      { box: 'warn', text: 'RC522 **3,3 V** ile beslenir; 5 V’a bağlamak modülü bozar. Ayrıca UID kopyalanabilir: tek başına güvenli kimlik doğrulama değildir (otel kartları şifreli sektör kullanır).' },
      { box: 'life', text: 'Toplu taşıma kartları, iş yeri giriş kartları, kütüphane kitap etiketleri ve evcil hayvan çipleri RFID/NFC’dir.' },
    ],
    setup: () => withCode('RFID kapı kilidi', RFID_CODE),
    setupText: 'RC522 SPI hattında (10–13). Yeşil LED (7) kapı açık, kırmızı LED (6) red. Yetkili kart: **DE AD BE EF**.',
    steps: [
      { text: 'Okuyucuyu seç ve **Öğrenci kartı (DE AD BE EF)**’nı yaklaştır: kapı açılsın.', hint: 'RC522’ye tıkla → “Okuyucuya yaklaştırılan kart”.', check: (x) => first(x, 'rc522').props.card === 'DE AD BE EF' && /Kapi acildi/.test(doorResult(x) || ''), why: 'UID okundu, `YETKILI` ile aynı → yeşil LED.' },
      { text: 'Şimdi **Mavi anahtarlık (A3 5F 1C 0B)**’ı yaklaştır: yetkisiz uyarısı çıksın.', check: (x) => first(x, 'rc522').props.card === 'A3 5F 1C 0B' && /Yetkisiz/.test(doorResult(x) || ''), why: 'Farklı UID → else kolu: kırmızı LED.' },
      { kind: 'calc', text: 'SPI’de iki cihaz kullanıyorsan toplam kaç sinyal teli gerekir? (SCK, MOSI, MISO ortak)', unit: 'tel', answer: 5, tol: 0, why: '3 ortak hat + her cihaza bir CS = 3 + 2 = 5.' },
      { text: '**Kod görevi:** mavi anahtarlık da (`A35F1C0B`) kapıyı açabilsin. Kodu yükle, anahtarlık okuyucudayken kapı açılsın.', code: true, solution: RFID_SOL, check: (x) => first(x, 'rc522').props.card === 'A3 5F 1C 0B' && /Kapi acildi/.test(doorResult(x) || '') && hasCode(x, /A35F1C0B/) && noError(x), why: '`||` (VEYA) ile birden çok yetkili kart. Gerçek sistemlerde liste bir dizide ya da EEPROM’da tutulur.' },
      { kind: 'predict', text: 'Kart pilsiz olduğu hâlde nasıl çalışır?', options: ['İçinde gizli pil var', 'Okuyucunun manyetik alanından enerji alır', 'Güneş enerjisiyle'], answer: 1, why: 'Pasif RFID: indüksiyonla enerji.' },
    ],
    quiz: [
      { q: 'SPI’de hangi cihazla konuşulacağını ne belirler?', options: ['Adres', 'CS (SS) hattı', 'Baud hızı', 'MISO'], answer: 1, explain: 'CS LOW olan cihaz dinler.' },
      { q: 'MOSI ne anlama gelir?', options: ['Master Out Slave In', 'Main Output Signal Input', 'Modül Seçimi', 'Saat'], answer: 0, explain: 'Ana → yardımcı veri hattı.' },
      { q: 'RC522 hangi gerilimle beslenmeli?', options: ['3,3 V', '5 V', '9 V', '12 V'], answer: 0, explain: '3,3 V; 5 V zarar verir.' },
    ],
    summary: ['SPI: SCK, MOSI, MISO + her cihaza CS.', 'Hızlı ve full-duplex; adres yok.', 'RFID: kart alandan enerji alır, UID gönderir.', 'Yetki kontrolü: UID karşılaştırma.'],
  },

  // ------------------------------------------------------------------ 9.4
  {
    id: 'l9-kayit',
    level: 9,
    title: '9.4 Veri kaydı: SD kart ve gerçek zaman saati',
    tagline: 'Ölçümü dosyaya yazmak',
    duration: '25 dk',
    parts: ['Arduino Uno', 'SD kart modülü', 'Potansiyometre'],
    goals: ['SD karta CSV dosyası yazmak', 'Kayıt boyutunu ve süresini hesaplamak', 'Zaman damgası için RTC’nin rolünü anlamak'],
    theory: [
      { h: 'Neden kayıt?' },
      { p: 'Bir sensörü saatlerce ya da günlerce izlemek için ölçümleri bir yere yazmak gerekir. SD kart SPI ile bağlanır ve **FAT** dosya sistemi sayesinde dosyalar bilgisayarda doğrudan açılır.' },
      { h: 'CSV biçimi' },
      { code: 'zaman_ms,deger\n1000,412\n2000,415\n3000,409' },
      { p: 'Virgülle ayrılmış değerler (CSV) Excel’de ya da Google E-Tablolar’da doğrudan grafiğe dönüştürülebilir. İlk satır **başlık**tır.' },
      { h: 'Gerçek zaman saati (RTC)' },
      { p: '`millis()` yalnızca kart açıldığından beri geçen süreyi verir ve elektrik gidince sıfırlanır. **DS3231** gibi bir RTC kendi pili ve kristaliyle tarih-saati tutar (yılda birkaç dakika sapma); kayıtlara “14.03.2026 10:15:00” gibi gerçek zaman damgası eklenir.' },
      { box: 'warn', text: 'Yazma sırasında kartı çıkarmak ya da gücü kesmek dosyayı bozabilir. Her yazmadan sonra `close()` (ya da `flush()`) çağırmak bu riski azaltır.' },
      { box: 'life', text: 'Hava istasyonları, araçlardaki kara kutular, tarla nem ölçerleri ve enerji sayaçları aynı “ölç–zaman damgası–kaydet” düzenini kullanır.' },
    ],
    setup: () => withCode('SD karta veri kaydı', SD_CODE),
    setupText: 'SD modülü SPI’de (CS = 4). A0’daki potansiyometre saniyede bir `veri.csv` dosyasına yazılıyor.',
    steps: [
      { text: 'Simülasyonu en az 3 saniye çalıştır: dosyada başlık + en az **3 satır** olsun.', hint: 'SD modülünü seçince dosyaları görebilirsin.', check: (x) => csvLines(x).length >= 4, why: 'Her döngüde dosya açıldı, satır eklendi, kapatıldı.' },
      { kind: 'calc', text: 'Saniyede bir satır yazılırsa **1 günde** kaç satır olur?', unit: 'satır', answer: 86400, tol: 0.001, why: '24 × 60 × 60 = 86 400.' },
      { kind: 'calc', text: 'Her satır ortalama 12 bayt ise 1 günlük kayıt kaç **MB** tutar? (1 MB = 10⁶ bayt)', unit: 'MB', answer: 1.0368, tol: 0.03, why: '86 400 × 12 ≈ 1,04 MB: 8 GB’lık kart yıllarca yeter.' },
      { text: '**Kod görevi:** başlığı `zaman_ms,deger,yuzde` yap ve her satıra yüzde değerini (`deger * 100 / 1023`) de ekle.', code: true, solution: SD_SOL, check: (x) => { const L = csvLines(x); const last = L.at(-1)?.split(',') || []; return L.some((s) => /yuzde/.test(s)) && last.length === 3 && Number(last[2]) >= 0 && Number(last[2]) <= 100 && noError(x); }, why: 'Ham değer + işlenmiş değer birlikte kaydedilir; sonradan hesap tekrarına gerek kalmaz.' },
      { kind: 'predict', text: 'Kart kapanıp açılırsa `millis()` zaman damgaları ne olur?', options: ['Kaldığı yerden devam eder', 'Sıfırdan başlar', 'Gerçek saati gösterir'], answer: 1, why: 'millis yeniden başlar; gerçek zaman için RTC gerekir.' },
    ],
    quiz: [
      { q: 'CSV dosyasında değerler neyle ayrılır?', options: ['Noktalı virgül zorunlu', 'Virgül', 'Boşluk', 'Sekme zorunlu'], answer: 1, explain: 'Comma Separated Values.' },
      { q: 'DS3231’in millis()’ten farkı?', options: ['Daha hızlıdır', 'Pil ile gerçek tarih-saati korur', 'Mikrosaniye verir', 'Fark yok'], answer: 1, explain: 'RTC enerji kesilse de zamanı tutar.' },
      { q: 'SD kart hangi veri yolunu kullanır?', options: ['I2C', 'SPI', 'UART', 'Analog'], answer: 1, explain: 'SPI (CS, SCK, MOSI, MISO).' },
    ],
    summary: ['SD kart SPI ile bağlanır; CSV kolayca analiz edilir.', 'Her yazmadan sonra dosyayı kapat.', 'Gerçek zaman damgası için RTC (DS3231) kullan.'],
  },

  // ------------------------------------------------------------------ 9.5
  {
    id: 'l9-kablosuz',
    level: 9,
    title: '9.5 Kablosuz haberleşme (nRF24) ve IoT',
    tagline: 'Kartlar arası radyo',
    duration: '25 dk',
    parts: ['2 × Arduino Uno', '2 × nRF24L01', 'LED'],
    goals: ['Verici ve alıcı rollerini anlamak', 'Adres (pipe) eşleşmesini görmek', 'IoT sisteminin katmanlarını tanımak'],
    theory: [
      { h: '2,4 GHz radyo' },
      { p: 'nRF24L01, Wi-Fi ile aynı **2,4 GHz** bandında çalışan ucuz bir radyo modülüdür. SPI ile bağlanır; bir paket en fazla **32 bayt** taşır. Verici ve alıcı aynı **kanal** ve **adres** (pipe) üzerinde konuşur; alıcı her paketi otomatik onaylar (ACK).' },
      { fig: sketch(`${ARROW_DEF}${sym.box(70, 70, 100, 60, 'Verici')}${sym.box(310, 70, 100, 60, 'Alıcı')}${sym.arrow(125, 70, 255, 70, 'adres "00001"')}${sym.text(190, 110, 'ACK ←', 'sk-t')}`, 380, 130), caption: 'Aynı adresi dinleyen alıcı paketi alır ve onay gönderir.' },
      { h: 'IoT: her şeyin interneti' },
      { steps: ['**Algıla:** sensörler ölçer.', '**İlet:** radyo (nRF24, LoRa), Wi-Fi (ESP32) ya da Bluetooth.', '**Topla:** bir ağ geçidi verileri internete taşır.', '**Göster/karar ver:** telefon uygulaması, panel, otomasyon.'] },
      { box: 'tip', text: 'Uzun menzil (km’ler) ve az enerji için **LoRa**, doğrudan internet için Wi-Fi’li **ESP32** tercih edilir. nRF24 kısa menzilli (≈ 100 m), çok ucuz ve hızlıdır.' },
      { box: 'warn', text: 'nRF24 3,3 V ile çalışır ve gönderirken anlık akım çeker: VCC–GND arasına 10–100 µF kondansatör koymak “paket kaybı” sorunlarının çoğunu çözer.' },
    ],
    setup: () => withCode('nRF24 kablosuz iki kart', RF_TX),
    setupText: 'Soldaki kart **verici**, sağdaki **alıcı**. Verici saniyede bir sayı gönderiyor; alıcı seri porta yazıyor ve LED’i tek/çift sayıya göre yakıp söndürüyor.',
    steps: [
      { text: 'Birkaç saniye bekle: alıcının seri portunda `Alindi:` satırları görünsün.', check: (x) => serialHas(x, 'Alindi:'), why: 'Aynı adres ("00001") → paket alındı.' },
      { kind: 'predict', text: 'Alıcının adresi "00002" olsaydı?', options: ['Yine alırdı', 'Hiç paket almazdı, verici "alici yok" yazardı', 'Paketler iki kat hızlı gelirdi'], answer: 1, why: 'Adres eşleşmezse paket alınmaz ve ACK gelmez.' },
      { kind: 'calc', text: 'Bir `int` (2 bayt) gönderiyoruz. 32 baytlık pakete en fazla kaç `int` sığar?', unit: '', answer: 16, tol: 0, why: '32 / 2 = 16.' },
      { text: '**Kod görevi (verici):** alıcıya `sayac * 10` gönder. Alıcıda `Alindi: 10, 20, 30…` görünsün.', code: true, solution: RF_SOL, check: (x) => { const v = lastNum(x, /Alindi: (\d+)/); return v != null && v >= 10 && v % 10 === 0 && hasCode(x, /sayac\s*\*\s*10/) && noError(x); }, why: 'Veri ne olursa olsun bayt olarak taşınır; alıcı aynı türde (int) okur.' },
      { kind: 'predict', text: 'Bir bahçe sulama sistemi tarladaki sensörlerden 2 km uzaktaki eve veri gönderecek. Hangisi daha uygun?', options: ['nRF24', 'LoRa', 'I2C kablo'], answer: 1, why: 'LoRa km’lerce menzil ve düşük güç için tasarlandı.' },
    ],
    quiz: [
      { q: 'nRF24 hangi frekans bandında çalışır?', options: ['433 MHz', '868 MHz', '2,4 GHz', '5 GHz'], answer: 2, explain: '2,4 GHz ISM bandı.' },
      { q: 'Alıcının paket aldığını vericiye bildiren mesaj?', options: ['ACK', 'CS', 'SDA', 'RTS'], answer: 0, explain: 'Otomatik onay (acknowledgement).' },
      { q: 'IoT sisteminin ilk katmanı?', options: ['Bulut', 'Algılama (sensör)', 'Uygulama', 'Fatura'], answer: 1, explain: 'Algıla → ilet → topla → göster.' },
    ],
    summary: ['nRF24: 2,4 GHz, SPI, 32 baytlık paketler, otomatik ACK.', 'Verici ve alıcı aynı adres ve kanalda olmalı.', 'IoT: algıla → ilet → topla → göster/karar ver.'],
  },
  // ------------------------------------------------------------------ 9.6
  {
    id: 'l9-wifi',
    level: 9,
    title: '9.6 Wi-Fi ve web sunucu (ESP32)',
    tagline: 'Kartın kendi web sayfası',
    duration: '30 dk',
    parts: ['ESP32', 'LED', '220 Ω direnç'],
    goals: ['Wi-Fi ağına bağlanıp IP adresi almak', 'İstemci–sunucu ve HTTP GET mantığını anlamak', 'WebServer ile adres (yol) işleyicileri yazmak', 'MQTT yayınla/abone ol modelini tanımak'],
    theory: [
      { h: 'Ağa bağlanmak' },
      { p: 'ESP32 içinde 2,4 GHz **Wi-Fi** radyosu vardır. `WiFi.begin(ağ, şifre)` ile bir erişim noktasına (modem) bağlanır; bağlantı birkaç yüz milisaniye–birkaç saniye sürer. Bağlanınca modem karta bir **IP adresi** verir (ör. `192.168.4.10`). Aynı ağdaki telefon ya da bilgisayar karta bu adresle ulaşır.' },
      { box: 'tip', text: 'Simülasyondaki ağın adı **Arcyra-WiFi**, şifresi **arcyra123**. Kart bağlanınca sağdaki **Wi-Fi → Tarayıcı** sekmesi kartın sayfasını otomatik açar.' },
      { h: 'İstemci ve sunucu' },
      { fig: sketch(`${ARROW_DEF}${sym.box(70, 70, 110, 60, 'Tarayıcı')}${sym.box(310, 70, 110, 60, 'ESP32')}${sym.arrow(130, 58, 250, 58, 'GET /ac')}${sym.arrow(250, 86, 130, 86, '200 OK + sayfa')}`, 380, 130), caption: 'Tarayıcı (istemci) istek gönderir, kart (sunucu) yanıt verir.' },
      { p: 'Tarayıcıya `http://192.168.4.10/ac` yazmak karta **HTTP GET** isteği gönderir. `/ac` kısmı **yol**dur (path). Kartta `server.on("/ac", ac)` yazarsan bu yola gelen her istekte `ac()` fonksiyonun çalışır; içinde LED’i yakıp `server.send(200, "text/html", sayfa)` ile yanıtı gönderirsin.' },
      { steps: ['`WebServer server(80);` — 80 numaralı portta (HTTP) sunucu.', '`server.on("/yol", fonksiyon);` — yola işleyici bağla.', '`server.begin();` — dinlemeye başla.', '`loop()` içinde `server.handleClient();` — gelen istekleri işle.'] },
      { box: 'warn', text: '`loop()` içinde `server.handleClient()` çağırmayı unutursan istekler kuyrukta bekler ve tarayıcı **zaman aşımı** verir. `loop()` içinde uzun `delay()` kullanmak da sayfayı yavaşlatır.' },
      { h: 'Yük: HTML, metin, JSON' },
      { p: 'Yanıtın türü ikinci argümandır: `text/html` sayfa, `text/plain` düz metin, `application/json` veri. Uzun sayfalar `R"html( … )html"` ham metniyle kodun içine gömülür. Sayfadaki JavaScript `fetch("/veri")` ile kartan JSON alıp ekranı yenileyebilir.' },
      { h: 'MQTT: yayınla / abone ol' },
      { p: 'Çok sayıda cihaz için kartlar birbirine doğrudan bağlanmak yerine bir **aracıya (broker)** mesaj yollar. Bir cihaz `ev/sicaklik` **konusuna** yayınlar; o konuya **abone** olan herkes mesajı alır. `ev/#` gibi filtreler bir konunun bütün alt konularını yakalar.' },
    ],
    setup: () => wifiStart(),
    setupText: 'ESP32 Wi-Fi’ye bağlanıp web sunucusu başlatıyor. Sayfada **AÇ** ve **KAPA** bağlantıları var ama kartta yalnızca `/` ve `/ac` işleyicileri yazılı. Kartı seçip sağdaki **Wi-Fi → Tarayıcı** sekmesine bak.',
    steps: [
      { text: 'Simülasyonu çalıştır ve seri portta kartın **IP adresini** gör (`192.168.4.…`).', check: (x) => serialHas(x, '192.168.4.'), why: 'Modem (erişim noktası) karta aynı ağda benzersiz bir adres verdi.' },
      { kind: 'predict', text: 'Telefonun aynı Wi-Fi ağında. LED’i yakmak için tarayıcıya ne yazarsın?', options: ['http://arcyra-wifi/ac', 'http://192.168.4.10/ac (kartın IP adresi + yol)', 'Kartın seri port hızı: 115200'], answer: 1, why: 'Sunucuya IP adresiyle ulaşılır; /ac yolu kartta ac() işleyicisini çalıştırır.' },
      { text: '**Tarayıcı** sekmesinde **AÇ** bağlantısına tıkla: LED (GPIO 23) yansın.', check: (x) => high(x, 23), why: 'Tarayıcı GET /ac isteği gönderdi; handleClient() bunu ac() fonksiyonuna yönlendirdi.' },
      { text: '**Kod görevi:** `/kapa` yolu için LED’i söndüren bir işleyici yaz ve `server.on("/kapa", kapa);` ile bağla. Sonra sayfadaki **KAPA**’ya tıkla.', code: true, solution: WIFI_SOL, check: (x) => routes(x).includes('/kapa') && noError(x), why: 'Her yol ayrı bir fonksiyona bağlanır; bilinmeyen yollar için onNotFound kullanılır.' },
      { kind: 'predict', text: 'loop() içinden `server.handleClient();` satırını silersen ne olur?', options: ['Sayfa yine açılır', 'İstekler işlenmez, tarayıcı zaman aşımı verir', 'Kart Wi-Fi’den kopar'], answer: 1, why: 'Sunucu istekleri yalnızca handleClient() çağrıldığında işler.' },
      { kind: 'predict', text: 'Salon lambası `ev/salon/lamba`, mutfak lambası `ev/mutfak/lamba` konusunu dinliyor. İkisine birden ulaşan abonelik filtresi hangisi?', options: ['ev/salon', 'ev/+/lamba', 'lamba/#'], answer: 1, why: '+ tek seviyeyi joker olarak eşler: ev/<herhangi>/lamba.' },
    ],
    quiz: [
      { q: 'WebServer’da gelen istekleri işleyen çağrı hangisi?', options: ['server.begin()', 'server.handleClient()', 'WiFi.status()', 'server.send()'], answer: 1, explain: 'handleClient() loop() içinde sürekli çağrılmalıdır.' },
      { q: 'HTTP yanıt kodu 404 ne demektir?', options: ['Başarılı', 'Yol (sayfa) bulunamadı', 'Sunucu kapalı', 'Şifre yanlış'], answer: 1, explain: '200 başarılı, 404 bulunamadı, 500 sunucu hatası.' },
      { q: 'MQTT’de mesajları dağıtan merkezi sunucuya ne denir?', options: ['Router', 'Broker (aracı)', 'Gateway pin', 'DNS'], answer: 1, explain: 'Yayıncılar ve aboneler birbirini değil, aracıyı tanır.' },
    ],
    summary: ['WiFi.begin(ağ, şifre) → WL_CONNECTED → WiFi.localIP().', 'server.on("/yol", fonksiyon) + server.begin() + loop()’ta server.handleClient().', 'server.send(kod, tür, içerik): 200/404, text/html, application/json.', 'MQTT: konuya yayınla, konuya abone ol; aracı dağıtır; + ve # jokerleri.'],
  },
];

void comps;
