// Seviye 9 — Haberleşme ve IoT
// UART (Bluetooth), I2C, SPI (RFID), veri kaydı (SD + RTC) ve kablosuz (nRF24) haberleşme.
import { withCode, first, comps, lastNum, lastLine, serialHas, high, hasCode, noError, stateOf, sketch, sym, ARROW_DEF } from './kit.js';
import { table } from '../presets-extra.js';
import { EXAMPLES } from '../mcu/examples.js';
import { parseUrl, topicMatch } from '../mcu/wifi.js';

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

// ------------------------------------------------------------------ Konu anlatımı: sayılar, şekiller, bloklar

const fmt = (v, d = 2) => v.toFixed(d).replace('.', ',');
const big = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
const hex = (n, w = 2) => n.toString(16).toUpperCase().padStart(w, '0');
const bin = (n, w = 8) => n.toString(2).padStart(w, '0');
/** Baytın bitleri, hatta çıkış sırasıyla (en düşük anlamlı bit önce) */
const lsbFirst = (n) => [...bin(n)].reverse().map(Number);

/** Dijital dalga: levels (1 = HIGH, 0 = LOW), her hücre bw genişliğinde; y = HIGH çizgisi, h = dalga yüksekliği */
function wave(levels, x0, y, bw, h = 16) {
  const Y = (v) => (v ? y : y + h);
  let d = `M${x0} ${Y(levels[0])}`;
  levels.forEach((v, i) => {
    if (i && levels[i - 1] !== v) d += ` V${Y(v)}`;
    d += ` H${x0 + (i + 1) * bw}`;
  });
  return `<path class="sk-w" d="${d}"/>`;
}
const tick = (x, y1, y2) => `<path class="sk-s" style="stroke-width:.7;stroke-dasharray:2 3;opacity:.55" d="M${x} ${y1} V${y2}"/>`;
const box2 = (x, y, w, h, l1, l2) => `${sym.box(x, y, w, h)}${sym.text(x, y - 2, l1)}${sym.text(x, y + 12, l2, 'sk-al')}`;

// --- 9.1 UART sayıları
const BAUD = 9600;
const FRAME_BITS = 10; // 1 start + 8 veri + 1 stop
const T_BIT_US = 1e6 / BAUD;
const T_FRAME_MS = (FRAME_BITS * T_BIT_US) / 1000;
const BAUD_ROWS = [2400, 9600, 57600];
const BT_MSG = 'LED acik';
const BT_MSG_CHARS = BT_MSG.length + 2; // println sonuna \r\n ekler
const BT_MSG_MS = BT_MSG_CHARS * T_FRAME_MS;
const CH_FIG = '1';
const CH_EX = '0';
const CODE_FIG = CH_FIG.charCodeAt(0);
const CODE_EX = CH_EX.charCodeAt(0);
const BAUD_TOL = (0.5 / 9.5) * 100; // son örnekleme 9,5 bit sonra; kayma yarım biti geçmemeli
const DIV_R1 = 1000;
const DIV_R2 = 2000;
const DIV_OUT = (5 * DIV_R2) / (DIV_R1 + DIV_R2);

function uartFig(ch) {
  const lv = [1, 1, 0, ...lsbFirst(ch.charCodeAt(0)), 1, 1, 1];
  const x0 = 12;
  const bw = 25.5;
  let s = wave(lv, x0, 36, bw, 22);
  for (let i = 2; i <= 12; i++) s += tick(x0 + i * bw, 24, 72);
  ['St', 'b0', 'b1', 'b2', 'b3', 'b4', 'b5', 'b6', 'b7', 'Sp'].forEach((n, i) => {
    const cx = x0 + (i + 2.5) * bw;
    s += sym.text(cx, 86, n) + sym.text(cx, 20, String(lv[i + 2]), 'sk-al');
  });
  s += sym.text(x0 + bw, 86, 'boşta') + sym.text(x0 + 13 * bw, 86, 'boşta');
  s += sym.text(190, 106, `1 bit = ${fmt(T_BIT_US, 0)} µs, çerçeve = 10 bit = ${fmt(T_FRAME_MS)} ms (${BAUD} baud)`, 'sk-al');
  return sketch(s, 380, 114);
}

// --- 9.2 I2C sayıları
const ADDR_BH = 0x23;
const ADDR_BMP = 0x76;
const ADDR_BMP_ALT = 0x77;
const I2C_VCC = 3.3;
const I2C_VOL = 0.4;
const I2C_IOL = 0.003;
const I2C_CB = 100e-12;
const I2C_TR_STD = 1000e-9;
const I2C_TR_FAST = 300e-9;
const RC_K = Math.log(0.7 / 0.3); // 0,3·VCC → 0,7·VCC yükselme süresi katsayısı
const R_PULL_MIN = (I2C_VCC - I2C_VOL) / I2C_IOL;
const R_PULL_MAX_STD = I2C_TR_STD / (RC_K * I2C_CB);
const R_PULL_MAX_FAST = I2C_TR_FAST / (RC_K * I2C_CB);
const P_SEA = 1013.25;
const P_EX = 950;
const altitude = (p) => 44330 * (1 - Math.pow(p / P_SEA, 1 / 5.255));
const ALT_EX = altitude(P_EX);
const ALT_RULE = (P_SEA - P_EX) * 8;
const I2C_TABLE = [
  ['BH1750 ışık sensörü', 0x23],
  ['LCD (I2C sırt kartı)', 0x27],
  ['OLED ekran (SSD1306)', 0x3c],
  ['DS3231 saat, MPU6050 ivmeölçer', 0x68],
  ['BMP280 basınç sensörü', 0x76],
];

function i2cFig(addr) {
  const bits = [...[...bin(addr, 7)].map(Number), 0, 0]; // 7 adres biti + R/W (0 = yaz) + ACK (0)
  const sub = 8;
  const x0 = 44;
  const scl = [1, 1, ...bits.flatMap(() => [0, 1, 1, 0]), 0, 1, 1];
  const sda = [1, 0, ...bits.flatMap((b) => [b, b, b, b]), 0, 0, 1];
  let s = wave(scl, x0, 24, sub, 18) + wave(sda, x0, 62, sub, 18);
  s += sym.text(x0 - 6, 38, 'SCL', 'sk-t', 'end') + sym.text(x0 - 6, 76, 'SDA', 'sk-t', 'end');
  const names = ['A6', 'A5', 'A4', 'A3', 'A2', 'A1', 'A0', 'R/W', 'ACK'];
  bits.forEach((b, i) => {
    const xl = x0 + 2 * sub + i * 4 * sub;
    s += tick(xl, 18, 88) + sym.text(xl + 2 * sub, 100, names[i]) + sym.text(xl + 2 * sub, 114, String(b), 'sk-al');
  });
  s += tick(x0 + 2 * sub + 9 * 4 * sub, 18, 88);
  s += sym.text(x0 + 6, 14, 'START', 'sk-al') + sym.text(x0 + 2 * sub + 36 * sub + 10, 14, 'STOP', 'sk-al');
  return sketch(s, 380, 120);
}

// --- 9.3 SPI sayıları
const SPI_HZ = 4e6;
const SPI_BYTE_US = (8 / SPI_HZ) * 1e6;
const I2C_HZ = 100e3;
const I2C_BYTE_US = (9 / I2C_HZ) * 1e6;
const SPI_N = 4;
const SPI_WIRES = 3 + SPI_N;
const UID_EX = [0x04, 0xb2, 0x9e, 0x61];
const UID_EX_GOOD = UID_EX.map((b) => hex(b)).join('');
const UID_EX_BAD = UID_EX.map((b) => b.toString(16).toUpperCase()).join('');
const UID_COUNT = 2 ** 32;
const SPI_MOSI = 0b10110010;
const SPI_MISO = 0b01001101;

function spiFig() {
  const sub = 17;
  const x0 = 52;
  const mo = [...bin(SPI_MOSI)].map(Number);
  const mi = [...bin(SPI_MISO)].map(Number);
  const rows = [
    ['CS', [1, ...Array(16).fill(0), 1]],
    ['SCK', [0, ...mo.flatMap(() => [0, 1]), 0]],
    ['MOSI', [0, ...mo.flatMap((b) => [b, b]), 0]],
    ['MISO', [0, ...mi.flatMap((b) => [b, b]), 0]],
  ];
  let s = '';
  rows.forEach(([name, lv], k) => {
    s += wave(lv, x0, 12 + k * 30, sub, 16) + sym.text(x0 - 6, 26 + k * 30, name, 'sk-t', 'end');
  });
  mo.forEach((b, i) => {
    const xr = x0 + sub + i * 2 * sub + sub; // yükselen kenar: örnekleme anı
    s += tick(xr, 38, 122) + sym.text(xr, 138, `b${7 - i}`);
  });
  return sketch(s, 380, 146);
}

function spiBusFig() {
  const ym = [32, 52, 72];
  const ya = [30, 45, 60];
  const yb = [112, 127, 142];
  const names = ['SCK', 'MOSI', 'MISO'];
  let s = sym.box(70, 92, 90, 156) + sym.text(48, 134, 'Ana') + sym.box(305, 52, 110, 72) + sym.text(330, 50, 'RC522') + sym.box(305, 134, 110, 72) + sym.text(330, 132, 'SD kart');
  names.forEach((n, k) => {
    const tx = 150 + k * 20;
    s += sym.wire([[115, ym[k]], [tx, ym[k]]]) + sym.wire([[tx, Math.min(ym[k], ya[k])], [tx, yb[k]]]) + sym.wire([[tx, ya[k]], [250, ya[k]]]) + sym.wire([[tx, yb[k]], [250, yb[k]]]);
    s += sym.dot(tx, ya[k]) + sym.dot(tx, ym[k]);
    s += sym.text(110, ym[k] + 4, n, 'sk-t', 'end') + sym.text(255, ya[k] + 4, n, 'sk-t', 'start') + sym.text(255, yb[k] + 4, n, 'sk-t', 'start');
  });
  s += `<path class="sk-a" d="M115 100 H225 V76 H250"/><path class="sk-a" d="M115 157 H250"/>`;
  s += sym.text(110, 104, 'CS1 (10)', 'sk-al', 'end') + sym.text(110, 161, 'CS2 (4)', 'sk-al', 'end') + sym.text(255, 80, 'CS', 'sk-al', 'start') + sym.text(255, 161, 'CS', 'sk-al', 'start');
  return sketch(s, 380, 176);
}

// --- 9.4 kayıt sayıları
const ROW_EX = '12000,512';
const ROW_EX_BYTES = ROW_EX.length + 2; // println: \r\n
const ADC_EX = 512;
const PCT_EX = Math.trunc((ADC_EX * 100) / 1023);
const INT_MAX = 32767;
const OVER_RAW = ADC_EX * 100;
const OVER_WRAP = ((OVER_RAW + 32768) % 65536) - 32768; // 16 bit işaretli taşma
const OVER_PCT = Math.trunc(OVER_WRAP / 1023);
const neg = (n) => (n < 0 ? `−${big(-n)}` : big(n));
const LOG_PERIOD = 10;
const LOG_BYTES = 20;
const LOG_DAYS = 30;
const LOG_ROWS = (LOG_DAYS * 86400) / LOG_PERIOD;
const LOG_MB = (LOG_ROWS * LOG_BYTES) / 1e6;
const SIM_FILE_LIMIT = 200000;
const SIM_ROWS = Math.floor(SIM_FILE_LIMIT / 12);
const SIM_HOURS = SIM_ROWS / 3600;
const MILLIS_DAYS = 2 ** 32 / 86400000;
const RTC_PPM = 2;
const RTC_DRIFT_S = RTC_PPM * 1e-6 * 365 * 86400;

function logFlowFig() {
  let s = ARROW_DEF;
  s += box2(65, 36, 104, 40, 'Ölç', 'analogRead(A0)') + box2(190, 36, 104, 40, 'Dosyayı aç', 'SD.open(…)') + box2(315, 36, 104, 40, 'Satırı yaz', 'print / println');
  s += box2(315, 112, 104, 40, 'Kapat', 'f.close()') + box2(190, 112, 104, 40, 'Bekle', 'delay(1000)');
  s += sym.arrow(117, 36, 138, 36) + sym.arrow(242, 36, 263, 36) + sym.arrow(315, 56, 315, 92) + sym.arrow(263, 112, 242, 112);
  s += `<path class="sk-a" d="M138 112 H65 V58" marker-end="url(#ar)"/>` + sym.text(72, 146, 'loop() yeniden başlar', 'sk-al', 'start');
  return sketch(s, 380, 154);
}

// --- 9.5 nRF24 sayıları
const RF_CH = 76; // RF24 kütüphanesinin (ve simülatörün) varsayılan kanalı
const RF_MHZ = 2400 + RF_CH;
const RF_CH2 = 80;
const RF_MHZ2 = 2400 + RF_CH2;
const WIFI_TOP_MHZ = 2462 + 11; // Wi-Fi 11. kanalın üst kenarı
const RF_STRUCT_BYTES = 2 + 4 + 4; // int + float + float (Uno)
const RF_STRUCT_FIT = Math.floor(32 / RF_STRUCT_BYTES);
const RF_PKT_BITS = 8 + 5 * 8 + 9 + 32 * 8 + 16; // öntakı + adres + kontrol + veri + CRC
const RF_AIR_US_1M = RF_PKT_BITS / 1e6 / 1e-6;
const RF_AIR_US_250K = RF_PKT_BITS / 250e3 / 1e-6;
const RF_LAMBDA_CM = (3e8 / 2.4e9) * 100;

function packetFig() {
  const parts = [
    ['Öntakı', '1 bayt', 54],
    ['Adres', '3–5 bayt', 72],
    ['Kontrol', '9 bit', 60],
    ['Veri', '0–32 bayt', 116],
    ['CRC', '1–2 bayt', 62],
  ];
  let x = 8;
  let s = '';
  for (const [a, b, w] of parts) {
    s += box2(x + w / 2, 34, w, 44, a, b);
    x += w;
  }
  s += sym.text(190, 76, 'havadaki sıra: soldan sağa', 'sk-t');
  return sketch(s, 380, 84);
}

// --- 9.6 Wi-Fi / MQTT sayıları
const URL_EX = 'http://192.168.4.10/led?durum=1';
const URL_P = parseUrl(URL_EX);
const LOOP_DELAY = 0.5;
const REQ_N = 3;
const REQ_WAIT = REQ_N * LOOP_DELAY;
const LOOP_DELAY_BAD = 4;
const MQ_TOPICS = ['ev/salon/sicaklik', 'ev/mutfak/sicaklik', 'ev/salon/isik/durum', 'bahce/sicaklik'];
const MQ_FILTERS = ['ev/#', 'ev/+/sicaklik', 'ev/salon/+', '+/sicaklik'];
const mqMark = (f, t) => (topicMatch(f, t) ? 'eşleşir' : 'yok');
const MQ_TABLE = { head: ['Konu \\ Filtre', ...MQ_FILTERS.map((f) => `\`${f}\``)], rows: MQ_TOPICS.map((t) => [`\`${t}\``, ...MQ_FILTERS.map((f) => mqMark(f, t))]) };
const MQ_EX_FILTER = 'ev/+/sicaklik';
const MQ_EX_HITS = MQ_TOPICS.filter((t) => topicMatch(MQ_EX_FILTER, t));

function httpSeqFig() {
  const xs = [58, 192, 322];
  let s = ARROW_DEF;
  ['Tarayıcı', 'İstek kuyruğu', 'ac() işleyicisi'].forEach((n, i) => {
    s += sym.box(xs[i], 18, 104, 24, n) + tick(xs[i], 30, 168);
  });
  s += sym.arrow(xs[0], 58, xs[1], 58, '1. GET /ac');
  s += sym.arrow(xs[1], 90, xs[2], 90, '2. handleClient()');
  s += sym.arrow(xs[2], 122, xs[1], 122, '3. server.send(200, …)');
  s += sym.arrow(xs[1], 154, xs[0], 154, '4. 200 OK + sayfa');
  s += sym.text(257, 184, 'kartın içi (ESP32)', 'sk-t');
  return sketch(s, 380, 190);
}

function mqttFig() {
  let s = ARROW_DEF;
  s += box2(50, 80, 88, 44, 'Sensör kartı', 'yayıncı') + box2(200, 80, 84, 60, 'Aracı', 'broker');
  s += box2(322, 34, 104, 44, 'Telefon', 'abone: ev/#') + box2(322, 126, 104, 44, 'Lamba kartı', 'abone: ev/led');
  s += sym.arrow(94, 80, 158, 80) + sym.text(126, 44, 'ev/sicaklik', 'sk-al') + sym.text(126, 100, '"23.5"', 'sk-al');
  s += sym.arrow(242, 66, 270, 44) + sym.text(232, 34, 'iletilir', 'sk-al');
  s += `<path class="sk-s" style="stroke-dasharray:4 4;opacity:.6" d="M242 94 L270 118"/>` + sym.text(232, 134, 'eşleşmez', 'sk-t');
  return sketch(s, 380, 160);
}

const TH_UART = [
  { h: 'Neden önemli?' },
  { p: 'Seri Port ekranına `Serial.println` ile yazdığın her satır karttan bilgisayara **UART** ile gider. Aynı yöntemle kartına bir Bluetooth modülü takıp telefonla konuşabilirsin: telefon ile HC-05 arasında radyo, HC-05 ile Arduino arasında ise yalnızca iki tel vardır. Bu derste o iki telde tam olarak ne aktığını bit bit göreceksin; sonra telefondan komut alan bir program yazacaksın.' },
  { box: 'life', text: 'GPS modülleri, parmak izi okuyucular, ESP8266 Wi-Fi kartları ve bilgisayardaki Seri Port ekranı hep UART konuşur.' },
  { h: 'UART: saatsiz seri haberleşme' },
  { p: 'UART’ta veri **tek tel** üzerinden bit bit gönderilir (**seri** bu demek: bitler yan yana değil, art arda gider); ayrı bir saat hattı yoktur. Bu yüzden iki taraf **aynı hızda** konuşmak zorundadır. Bu hıza **baud** denir: saniyede gönderilen bit sayısı. Her karakter 1 başlangıç biti + 8 veri biti + 1 bitiş biti = **10 bit**lik bir **çerçeve** olarak gider.' },
  { steps: ['**Boşta:** kimse konuşmuyorken hat HIGH seviyesinde bekler.', '**Başlangıç (start) biti:** verici hattı bir bit süresi LOW yapar. Alıcı bu düşüşü görünce kendi kronometresini başlatır.', '**8 veri biti:** önce en düşük anlamlı bit (b0), en son b7 gelir. Alıcı her bitin tam ortasında hattı okur.', '**Bitiş (stop) biti:** hat bir bit süresi HIGH olur. Böylece sıradaki karakterin başlangıç düşüşü yeniden fark edilebilir.'] },
  { fig: uartFig(CH_FIG), caption: `Telefondan gönderdiğin \`${CH_FIG}\` karakteri (kodu ${CODE_FIG} = 0x${hex(CODE_FIG)} = ${bin(CODE_FIG)}) hatta böyle görünür. St: başlangıç biti, Sp: bitiş biti. Bitler ters sırayla, b0 önce çıkar.` },
  { formula: 'T_bit = 1 / baud', where: `Bir bitin hatta kaldığı süre. ${BAUD} baud → 1 / ${BAUD} s ≈ ${fmt(T_BIT_US, 1)} µs.` },
  { formula: 'karakter/s = baud / 10', where: '9600 baud → 960 karakter/saniye.' },
  { table: { head: ['Baud', 'Bit süresi', 'Çerçeve süresi (10 bit)', 'Karakter/s'], rows: BAUD_ROWS.map((b) => [String(b), `${fmt(1e6 / b, 1)} µs`, `${fmt(1e4 / b, 3)} ms`, String(b / 10)]) } },
  { p: `**Hız neden tam tutmalı?** Alıcı yalnızca başlangıç bitinde eşitlenir, sonra kendi saatine güvenir. Son okuma (bitiş biti) 9,5 bit sonra yapılır. İki tarafın saatleri arasındaki kayma o ana kadar yarım biti geçerse alıcı yanlış biti okur. Sınır: 0,5 / 9,5 ≈ **%${fmt(BAUD_TOL, 1)}**. Bu yüzden 9600 ile 115200 gibi farklı ayarlar tamamen anlamsız karakterler üretir.` },
  { h: 'Bağlantı: konuşan uç dinleyen uca' },
  { fig: sketch(`${ARROW_DEF}${sym.box(80, 70, 100, 70, 'Arduino')}${sym.box(290, 70, 100, 70, 'HC-05')}${sym.arrow(130, 55, 240, 55, 'TX → RXD')}${sym.arrow(240, 88, 130, 88, 'RX ← TXD')}`, 380, 140), caption: 'Birinin konuştuğu (TX) uç, diğerinin dinlediği (RX) uca gider: **çapraz** bağlantı.' },
  { p: 'Telefon ahizesi gibi düşün: senin ağzın karşıdakinin kulağına, onun ağzı senin kulağına bağlıdır. İki yön ayrı tel kullandığı için iki taraf aynı anda konuşabilir. Benzetme bir yerde bozulur: insanlar yavaş ya da hızlı konuşanı yine anlar, UART alıcısı hız farkını hiç tolere etmez. Ayrıca iki kartın **GND** uçları da birbirine bağlı olmalıdır; HIGH ve LOW, ortak bir sıfır noktasına göre ölçülür.' },
  { h: 'SoftwareSerial' },
  { p: 'Uno’nun tek donanım UART’ı (pin 0/1) USB ile paylaşılır. Bluetooth modülü için **SoftwareSerial** ile başka iki pin UART gibi kullanılır: `SoftwareSerial bt(RX, TX)`. Kütüphane bit sürelerini yazılımla sayar; gelen baytları küçük bir **tampon**da (bekleme kuyruğu) biriktirir.' },
  { code: `if (bt.available()) {          // tamponda bekleyen bayt var mı?
  char k = bt.read();          // en eski baytı al (tampondan silinir)
  if (k == '1') digitalWrite(13, HIGH);
}` },
  { p: `Dikkat: telefondan gelen \`1\` bir **karakterdir**, sayı değil. Hatta giden değer ${CODE_FIG} (ASCII kodu) olduğu için karşılaştırmayı tek tırnakla, \`k == '1'\` diye yazarsın.` },
  { h: 'Çözümlü örnekler' },
  { example: { title: 'Örnek 1: bir mesaj ne kadar sürer?', q: `Kart \`bt.println("${BT_MSG}");\` ile telefona cevap yazıyor. ${BAUD} baud’da bir bit ve bu mesajın tamamı hatta ne kadar yer tutar?`, given: [`baud = ${BAUD}`, 'çerçeve = 10 bit', `mesaj: ${BT_MSG.length} karakter + satır sonu (2 karakter)`], steps: [`Bit süresi: T_bit = 1 / ${BAUD} s ≈ ${fmt(T_BIT_US, 1)} µs.`, `Bir karakter 10 bit: 10 · ${fmt(T_BIT_US, 1)} µs ≈ ${fmt(T_FRAME_MS)} ms.`, `\`println\` yazının sonuna satır başı ve satır sonu (\\r\\n) ekler: ${BT_MSG.length} + 2 = ${BT_MSG_CHARS} karakter.`, `Toplam: ${BT_MSG_CHARS} · ${fmt(T_FRAME_MS)} ms ≈ ${fmt(BT_MSG_MS, 1)} ms.`], result: `Bir bit ≈ ${fmt(T_BIT_US, 1)} µs, mesajın tamamı ≈ ${fmt(BT_MSG_MS, 1)} ms sürer.`, verify: [BT_MSG_MS, 10.4167, 0.001] } },
  { example: { title: `Örnek 2: '${CH_EX}' karakteri hatta nasıl görünür?`, q: `Telefondan LED’i söndürmek için \`${CH_EX}\` gönderiyorsun. Başlangıç ve bitiş bitleriyle birlikte hatta hangi 10 seviye, hangi sırayla görülür?`, given: [`'${CH_EX}' karakterinin ASCII kodu ${CODE_EX}`], steps: [`${CODE_EX} sayısını ikiliye çevir: ${CODE_EX} = 32 + 16 = ${bin(CODE_EX)} (soldan sağa b7 … b0).`, `UART b0’dan başlar; bitleri ters çevir: ${lsbFirst(CODE_EX).join(' ')}.`, 'Başına başlangıç biti (0), sonuna bitiş biti (1) ekle.', `Hattaki sıra: 0 | ${lsbFirst(CODE_EX).join(' ')} | 1.`], result: `Hat sırasıyla 0 ${lsbFirst(CODE_EX).join(' ')} 1 seviyelerini alır. Şekildeki '${CH_FIG}' ile tek fark b0 bitidir (${CODE_FIG} = ${CODE_EX} + 1).`, verify: [parseInt(lsbFirst(CODE_EX).reverse().join(''), 2), 48, 0] } },
  { example: { title: 'Örnek 3: 5 V’u 3,3 V’a indiren bölücü', q: 'Gerçek bir HC-05’in RXD girişi 3,3 V seviyesindedir, Arduino’nun TX pini ise 5 V verir. TX ile RXD arasına 1 kΩ, RXD ile GND arasına 2 kΩ koyarsan RXD’de kaç volt görülür?', given: ['V_giriş = 5 V', 'R1 = 1 kΩ (üstte)', 'R2 = 2 kΩ (altta)'], steps: ['Gerilim bölücü: V_çıkış = V_giriş · R2 / (R1 + R2).', `V_çıkış = 5 · ${DIV_R2} / (${DIV_R1} + ${DIV_R2}) = ${fmt(DIV_OUT)} V.`, 'Ters yönde (HC-05 TXD → Arduino RX) bölücü gerekmez: 3,3 V, 5 V’luk kartın HIGH eşiğinin üstündedir.'], result: `RXD ucunda ≈ ${fmt(DIV_OUT, 1)} V görülür: modül için güvenli.`, verify: [DIV_OUT, 3.333, 0.001] } },
  { h: 'Sık yapılan hatalar' },
  { box: 'mistake', text: 'TX’i TX’e bağlamak en sık yapılan hatadır: iki taraf da konuşur, kimse dinlemez. Ayrıca HC-05’in RXD girişi 3,3 V’tur; gerçek devrede Arduino TX’inden gelen 5 V’u bölücüyle düşür.' },
  { box: 'mistake', text: 'Karakter ile sayıyı karıştırmak: `if (k == 1)` hiçbir zaman doğru olmaz, çünkü telefondan gelen `1` karakterinin değeri 49’dur. Doğrusu `if (k == \'1\')`. İkinci tuzak: `bt.begin(9600)` ile modülün hızı farklıysa gerçek devrede ekranda anlamsız işaretler görürsün.' },
  { h: 'Simülatörde ve gerçekte' },
  { list: ['Simülatör hattı bit bit üretmez: karakterler metin olarak ve gecikmesiz taşınır. Yukarıdaki süreler gerçek donanım içindir.', '`bt.begin(…)` içine yazdığın baud değeri simülatörde **modellenmez**; yanlış hız bozuk karakter üretmez. Gerçekte üretir.', 'Bağlantı ise denetlenir: HC-05 beslenmiyorsa (VCC en az 3,3 V) ya da TXD/RXD yanlış pinlere gidiyorsa mesaj ulaşmaz.', 'Telefon paneli yazdığını olduğu gibi yollar, sonuna satır sonu eklemez. Kartın yazdıkları ise satır tamamlanınca (`println`) panelde görünür.', 'Eşleştirme (gerçek HC-05’te genelde 1234 şifresi), menzil ve 5 V’un RXD girişine vereceği zarar modellenmez.', 'Gerçek Uno’da SoftwareSerial yüksek hızlarda (ör. 115200) bit kaçırır; 9600 güvenlidir.'] },
  { recap: ['UART saatsizdir: hat boşta HIGH bekler, her karakter start (0) + 8 veri biti (b0 önce) + stop (1) olarak gider.', 'T_bit = 1 / baud; çerçeve 10 bit olduğu için karakter/s = baud / 10.', 'İki tarafın baud değeri aynı olmalı; yaklaşık %5’ten büyük fark veriyi bozar.', 'Bağlantı çaprazdır (TX → RX) ve GND ortak olmalıdır.', 'SoftwareSerial başka pinleri UART yapar; `available()` tamponu sorar, `read()` bir bayt alır.', 'Gelen veri karakterdir: `\'1\'` ile 1 aynı şey değildir.'] },
  { check: [{ q: '19200 baud’da bir bit kaç mikrosaniye sürer?', a: `1 / 19200 s ≈ ${fmt(1e6 / 19200, 1)} µs. Baud iki katına çıkınca bit süresi yarıya iner.` }, { q: 'Hat boştayken HIGH’dır. Başlangıç biti neden LOW seçilmiştir?', a: 'Alıcının “karakter başlıyor” diyebilmesi için boştaki seviyeden farklı bir şey görmesi gerekir. HIGH’dan LOW’a düşüş bu işarettir ve alıcı saatini bu ana göre kurar.' }, { q: 'Arduino ile HC-05 arasında TX ve RX telleri doğru ama GND bağlı değil. Ne beklersin?', a: 'Haberleşme güvenilmez olur ya da hiç çalışmaz. Gerilim seviyeleri ortak bir referansa göre anlam kazanır; ortak GND yoksa alıcı HIGH ile LOW’u ayırt edemez.' }, { q: 'Bir sensör saniyede 2000 karakter üretiyor. 9600 baud yeter mi?', a: 'Hayır. 9600 baud en fazla 960 karakter/s taşır. En az 20000 baud gerekir; pratikte 38400 ya da 57600 seçilir.' }, { q: 'Telefondan `A` (kod 65 = 01000001) gönderirsen hatta veri bitleri hangi sırayla çıkar?', a: 'b0’dan başlayarak: 1 0 0 0 0 0 1 0. Öncesinde start (0), sonrasında stop (1) vardır.' }] },
];

const TH_I2C = [
  { h: 'Neden önemli?' },
  { p: 'Bir hava istasyonu düşün: basınç, sıcaklık, ışık, nem, saat, ekran. Her biri için ayrı pin ayırırsan Uno’nun pinleri çabucak biter. Telefonundaki onlarca sensör de işlemciye tek tek bağlanmaz; hepsi aynı iki tele asılıdır. Bu iki telli yola **I2C** (okunuşu: ay-skuer-si) denir. Bu derste iki sensörü aynı hattan okuyacak ve hattın nasıl paylaşıldığını öğreneceksin.' },
  { h: 'İki kablo, çok cihaz' },
  { p: 'I2C’de tüm cihazlar aynı iki hatta bağlanır: **SDA** (veri) ve **SCL** (saat). Konuşmayı her zaman Arduino (**ana/master**) başlatır ve önce **adres** söyler; yalnızca o adresteki cihaz (**yardımcı/slave**) cevap verir.' },
  { fig: sketch(`${sym.wire([[30, 40], [350, 40]])}${sym.wire([[30, 70], [350, 70]])}${sym.text(20, 44, 'SDA', 'sk-t', 'end')}${sym.text(20, 74, 'SCL', 'sk-t', 'end')}${sym.box(80, 120, 80, 36, 'Arduino')}${sym.box(190, 120, 80, 36, 'BMP280 0x76')}${sym.box(300, 120, 80, 36, 'BH1750 0x23')}${[80, 190, 300].map((x) => sym.wire([[x - 10, 102], [x - 10, 40]]) + sym.wire([[x + 10, 102], [x + 10, 70]])).join('')}`, 380, 150), caption: 'Her cihaz farklı bir adresle aynı iki hatta asılı.' },
  { list: ['Hatlar **açık-kollektör**dür (açık-drenaj da denir): cihazlar yalnızca LOW’a çeker; HIGH’ı **pull-up (çekme) dirençleri** (genelde 4,7 kΩ) sağlar. Modüllerin çoğunda hazırdır.', 'Uno: SDA = A4, SCL = A5. ESP32: 21/22.', 'Tipik hız 100 kHz (standart) ya da 400 kHz (hızlı).'] },
  { p: 'Sınıf benzetmesi işe yarar: öğretmen (ana cihaz) “Ayşe!” diye seslenir, yalnız Ayşe cevap verir, diğerleri susar. Benzetmenin bozulduğu yer: sınıfta öğrenci parmak kaldırıp söz isteyebilir, I2C’de yardımcı cihaz kendiliğinden konuşamaz; ana cihaz sormadıkça bekler.' },
  { p: '**Neden açık-kollektör?** Aynı tele iki cihaz bağlı. Biri HIGH, diğeri LOW sürmeye kalksa kısa devre olurdu. Kimse HIGH sürmediği, yalnız LOW’a çekebildiği için bu tehlike yoktur: herkes bırakınca direnç hattı HIGH yapar, bir kişi çekince hat LOW olur.' },
  { h: 'Bir I2C konuşması adım adım' },
  { steps: ['**START:** SCL HIGH iken ana cihaz SDA’yı LOW’a çeker. Hattaki herkes dinlemeye başlar.', '**Adres (7 bit) + yön biti:** yön biti 0 ise ana cihaz yazacak, 1 ise okuyacak demektir.', '**ACK:** adresi tanıyan cihaz 9. saat vuruşunda SDA’yı LOW’a çeker: “buradayım”. Kimse çekmezse hat HIGH kalır (**NACK**): o adreste cihaz yok.', '**Veri baytları:** her 8 bitten sonra alan taraf yine ACK verir.', '**STOP:** SCL HIGH iken SDA LOW’dan HIGH’a bırakılır; hat serbest kalır.'] },
  { fig: i2cFig(ADDR_BH), caption: `Arduino BH1750’ye sesleniyor: adres 0x${hex(ADDR_BH)} = ${bin(ADDR_BH, 7)}, yön biti 0 (yaz), ardından sensörün ACK’sı. SDA yalnız SCL LOW iken değişir; kesikli çizgiler bit sınırlarıdır.` },
  { p: 'START ve STOP’un özel olduğuna dikkat et: veri gönderilirken SDA yalnızca SCL LOW iken değişir. SCL HIGH iken SDA’nın değişmesi yalnız bu iki işarete ayrılmıştır; cihazlar konuşmanın başını ve sonunu böyle ayırt eder.' },
  { h: 'Adresler' },
  { p: 'Adres 7 bit olduğu için 2⁷ = 128 farklı değer vardır; bir kısmı ayrılmış olduğundan kullanılabilen aralık 0x08–0x77’dir. Adresler **onaltılık** (0x…) yazılır: 0x23, 2 · 16 + 3 = 35 demektir.' },
  { table: { head: ['Cihaz', 'Adres (onaltılık)', 'Onluk', 'İkilik (7 bit)'], rows: I2C_TABLE.map(([n, a]) => [n, `0x${hex(a)}`, String(a), bin(a, 7)]) } },
  { box: 'mistake', text: 'İki cihazın adresi aynıysa ikisi birden cevap verir ve veri bozulur. Çözüm: modüldeki adres seçme pinini (ADDR/SDO) kullan ya da bir I2C çoklayıcı (TCA9548A) ekle. Tablodaki DS3231 ile MPU6050 buna hazır bir örnektir: ikisi de 0x68’dir.' },
  { box: 'tip', text: 'Hattaki cihazları bulmak için “I2C tarayıcı” programı tüm adresleri (1–127) dener ve cevap verenleri (ACK) yazar.' },
  { h: 'Çekme direnci nasıl seçilir?' },
  { p: 'Direnç iki sınır arasında kalmalıdır. **Çok küçükse** LOW’a çeken cihazdan fazla akım geçer (I2C standardı 3 mA’e ve en çok 0,4 V’a izin verir). **Çok büyükse** hat yavaş yükselir: hattın ve bağlı pinlerin toplam kapasitesi C, direnç üzerinden dolar. Bir RC devresinde 0,3 · VCC’den 0,7 · VCC’ye çıkış süresi t = R · C · ln(0,7 / 0,3) ≈ 0,847 · R · C’dir; bu süre standardın izin verdiği yükselme süresini aşmamalıdır.' },
  { formula: 'R_min = (VCC − 0,4 V) / 3 mA        R_max = t_r / (0,847 · C)', where: 't_r: izin verilen yükselme süresi (100 kHz’te 1000 ns, 400 kHz’te 300 ns). C: hattın toplam kapasitesi.' },
  { h: 'Basınçtan yükseklik ve hava tahmini' },
  { p: 'Deniz seviyesinde hava basıncı ~**1013 hPa**’dır; yükseldikçe her ~8 m’de yaklaşık 1 hPa düşer. Aynı yerde basıncın düşmesi ise alçak basınç sisteminin (bulut, yağmur) yaklaştığını gösterebilir.' },
  { formula: 'h = 44330 · (1 − (P / P₀)^(1 / 5,255))', where: 'h: metre, P: ölçülen basınç, P₀: deniz seviyesi basıncı (hPa). `bmp.readAltitude(1013.25)` tam olarak bunu hesaplar.' },
  { h: 'Çözümlü örnekler' },
  { example: { title: 'Örnek 1: adresi çöz', q: `BH1750’nin adresi 0x${hex(ADDR_BH)}. Onluk ve ikilik karşılığı nedir? Arduino bu sensöre yazmak ve ondan okumak için hatta hangi ilk baytı gönderir?`, given: [`adres = 0x${hex(ADDR_BH)}`, 'ilk bayt = 7 adres biti + 1 yön biti'], steps: [`Onluk: 2 · 16 + 3 = ${ADDR_BH}.`, `İkilik (7 bit): ${bin(ADDR_BH, 7)}.`, `Yazma: adresi bir basamak sola kaydır, sona 0 ekle: ${bin(ADDR_BH, 7)}0 = 0x${hex(ADDR_BH << 1)}.`, `Okuma: sona 1 ekle: ${bin(ADDR_BH, 7)}1 = 0x${hex((ADDR_BH << 1) | 1)}.`], result: `0x${hex(ADDR_BH)} = ${ADDR_BH}. Hatta yazarken 0x${hex(ADDR_BH << 1)}, okurken 0x${hex((ADDR_BH << 1) | 1)} baytı görülür.`, verify: [(ADDR_BH << 1) | 1, 71, 0] } },
  { example: { title: 'Örnek 2: çekme direnci aralığı', q: `Dersteki sensörler 3,3 V ile besleniyor. Hattın toplam kapasitesi 100 pF ise 100 kHz’te çekme direnci hangi aralıkta olmalı? 4,7 kΩ uygun mu? Hızı 400 kHz’e çıkarırsan ne değişir?`, given: ['VCC = 3,3 V', 'V_LOW ≤ 0,4 V, I ≤ 3 mA', 'C = 100 pF', 't_r = 1000 ns (100 kHz), 300 ns (400 kHz)'], steps: [`Alt sınır: R_min = (3,3 − 0,4) / 0,003 ≈ ${fmt(R_PULL_MIN, 0)} Ω.`, `Üst sınır (100 kHz): R_max = 1000 ns / (0,847 · 100 pF) ≈ ${fmt(R_PULL_MAX_STD / 1000, 1)} kΩ.`, `4,7 kΩ bu aralığın içinde: uygun.`, `400 kHz’te: R_max = 300 ns / (0,847 · 100 pF) ≈ ${fmt(R_PULL_MAX_FAST / 1000, 1)} kΩ. 4,7 kΩ artık büyük kalır.`], result: `100 kHz’te yaklaşık ${fmt(R_PULL_MIN / 1000, 1)} kΩ – ${fmt(R_PULL_MAX_STD / 1000, 1)} kΩ arası olur; 4,7 kΩ iyidir. 400 kHz’te üst sınır ${fmt(R_PULL_MAX_FAST / 1000, 1)} kΩ’a indiği için 2,2 kΩ seçilir.`, verify: [R_PULL_MAX_STD, 11802, 0.01] } },
  { example: { title: 'Örnek 3: basınçtan yükseklik', q: `BMP280’in basıncını ${P_EX} hPa yaparsan seri portta yaklaşık kaç metre yükseklik görürsün? “Her 8 m’de 1 hPa” kuralı ne kadar yaklaşır?`, given: [`P = ${P_EX} hPa`, `P₀ = ${fmt(P_SEA)} hPa`], steps: [`Oran: P / P₀ = ${P_EX} / ${fmt(P_SEA)} ≈ ${fmt(P_EX / P_SEA, 4)}.`, `Üs: ${fmt(P_EX / P_SEA, 4)}^(1 / 5,255) ≈ ${fmt(Math.pow(P_EX / P_SEA, 1 / 5.255), 4)}.`, `h = 44330 · (1 − ${fmt(Math.pow(P_EX / P_SEA, 1 / 5.255), 4)}) ≈ ${fmt(ALT_EX, 0)} m.`, `Kaba kural: (${fmt(P_SEA)} − ${P_EX}) · 8 ≈ ${fmt(ALT_RULE, 0)} m.`], result: `Formül ≈ ${fmt(ALT_EX, 0)} m verir. Kaba kural ${fmt(ALT_RULE, 0)} m ile biraz düşük kalır, çünkü yükseldikçe hava seyrelir ve 1 hPa’lık düşüş için 8 m’den fazlası gerekir.`, verify: [ALT_EX, 540.42, 0.001] } },
  { h: 'Sık yapılan hatalar' },
  { box: 'mistake', text: `Yanlış adresle başlatmak: BMP280 modülleri 0x${hex(ADDR_BMP)} ya da 0x${hex(ADDR_BMP_ALT)} olabilir. \`bmp.begin(0x${hex(ADDR_BMP_ALT)})\` yazıp modül 0x${hex(ADDR_BMP)}’daysa \`begin\` yanlış (false) döner, program “BMP280 yok” yazar ve ölçümler sayı yerine \`nan\` (sayı değil) görünür. Aynı hattaki BH1750 ise çalışmaya devam eder.` },
  { box: 'mistake', text: 'SDA ile SCL’yi yer değiştirmek ya da sensörü beslemeyi unutmak: hiçbir cihaz ACK vermez. Gerçek devrede çekme dirençlerini unutmak da aynı sonucu verir; hat hiç HIGH’a çıkamaz.' },
  { h: 'Simülatörde ve gerçekte' },
  { list: ['Simülatör I2C’yi bit düzeyinde **modellemez**: START, ACK ve saat vuruşlarını osiloskopta göremezsin. Şekildeki dalga gerçek hat içindir.', 'Denetlenenler: sensörün SDA ve SCL uçları aynı kartın I2C pinlerine (Uno’da A4/A5) gidiyor mu, modül besleniyor mu, kodda yazdığın adres modülün adresiyle aynı mı.', 'Çekme dirençleri, hat kapasitesi ve hız (100/400 kHz) modellenmez; direnç koymasan da okuma çalışır. Gerçekte çalışmaz.', 'Adres çakışmasındaki veri bozulması modellenmez: aynı adresli iki modülden yalnızca biri okunur.', 'BH1750’nin adresi simülatörde 0x23’te sabittir (gerçek modülde ADDR ucu HIGH yapılırsa 0x5C olur). BMP280’in adresini parça özelliklerinden değiştirebilirsin.', 'Basınç okumasına çok küçük bir dalgalanma eklenir; bu yüzden 1013 yerine 1012,98 gibi değerler görebilirsin.'] },
  { recap: ['I2C iki hat kullanır: SDA (veri) ve SCL (saat); saati hep ana cihaz üretir.', 'Her konuşma START + 7 bit adres + yön biti ile başlar; adresi tanıyan cihaz ACK verir, STOP ile biter.', 'Hatlar açık-kollektördür: cihazlar yalnız LOW’a çeker, HIGH’ı çekme dirençleri sağlar.', 'Adresler benzersiz olmalıdır; 0x ile yazılan onaltılık sayıyı onluğa ve ikiliğe çevirebilmelisin.', 'Çekme direnci akım sınırı (alt) ile yükselme süresi (üst) arasında seçilir; 100 kHz’te 4,7 kΩ tipiktir.', 'Basınç yükseklikle azalır; aynı yerde düşen basınç kötüleşen havaya işaret edebilir.'] },
  { check: [{ q: 'OLED ekranın adresi 0x3C. Onluk karşılığı kaçtır?', a: '3 · 16 + 12 = 60. Onaltılıkta C harfi 12 demektir.' }, { q: 'Ana cihaz adresi gönderdi ama 9. saat vuruşunda SDA HIGH kaldı. Bu ne anlama gelir?', a: 'NACK: o adreste cevap veren cihaz yok. Adres yanlış, cihaz beslenmiyor ya da hatlar yanlış bağlı olabilir.' }, { q: 'I2C’de bir cihaz neden hattı HIGH sürmez de yalnızca bırakır?', a: 'Aynı tele bağlı başka bir cihaz o anda LOW’a çekiyor olabilir. Biri HIGH, diğeri LOW sürse kısa devre olurdu. Bırakınca HIGH’ı direnç sağlar, çakışma zararsız kalır.' }, { q: 'Hattına çok uzun kablo ekledin, kapasite 100 pF’tan 400 pF’a çıktı. Çekme direncinin üst sınırı nasıl değişir?', a: `Dörtte birine iner: R_max = t_r / (0,847 · C). 100 kHz’te ≈ ${fmt(R_PULL_MAX_STD / 4000, 1)} kΩ olur; 4,7 kΩ artık sınırın üstünde kalır, daha küçük direnç gerekir.` }, { q: 'Aynı hatta DS3231 ve MPU6050 kullanmak istiyorsun. Sorun ne, çözüm ne?', a: 'İkisi de 0x68 adresindedir, çakışırlar. MPU6050’nin AD0 ucunu HIGH yaparak adresini 0x69’a almak ya da bir I2C çoklayıcı kullanmak gerekir.' }] },
];

const TH_SPI = [
  { h: 'Neden önemli?' },
  { p: 'Bir ekranı saniyede onlarca kez yenilemek ya da SD karta dosya yazmak için saniyede milyonlarca bit taşımak gerekir; I2C buna yetişemez. İş yerindeki kartlı kapı, otobüsteki kart okuyucu ve elindeki SD kart bu yüzden **SPI** kullanır. Bu derste SPI’nin neden hızlı olduğunu görecek, sonra bir RFID okuyucuyla kartlı kilit yapacaksın.' },
  { box: 'life', text: 'Toplu taşıma kartları, iş yeri giriş kartları, kütüphane kitap etiketleri ve evcil hayvan çipleri RFID/NFC’dir.' },
  { h: 'SPI: dört tel, yüksek hız' },
  { table: { head: ['Hat', 'Görevi', 'Uno pini'], rows: [['SCK', 'Saat (ana cihaz üretir)', '13'], ['MOSI', 'Ana → yardımcı veri', '11'], ['MISO', 'Yardımcı → ana veri', '12'], ['SS / CS', 'Hangi cihazla konuşulacağını seçer (LOW = seçili)', '10 (herhangi bir pin)']] } },
  { p: 'SPI aynı anda iki yönlü (**full-duplex**) ve I2C’den çok daha hızlıdır (MHz’ler). Adres yoktur: her cihazın kendi **CS** teli vardır. SD kart, ekranlar ve RFID okuyucular SPI kullanır.' },
  { p: 'İşleyiş bir **takas** gibidir. Ana cihaz önce konuşacağı cihazın CS hattını LOW yapar. Sonra SCK’de 8 vuruş üretir; her vuruşta MOSI’den bir bit gönderir ve aynı anda MISO’dan bir bit alır. 8 vuruş sonunda iki taraf birer bayt değiş tokuş etmiş olur. İş bitince CS yeniden HIGH yapılır.' },
  { fig: spiFig(), caption: `Bir baytlık SPI takası: ana cihaz MOSI’den ${bin(SPI_MOSI)} (0x${hex(SPI_MOSI)}) gönderirken MISO’dan ${bin(SPI_MISO)} (0x${hex(SPI_MISO)}) alıyor. En yüksek bit (b7) önce gider. Kesikli çizgiler SCK’nin yükselen kenarları: bitler o anda okunur.` },
  { p: '**Neden hızlı?** Üç nedeni var. Saat ayrı telde taşınır, bu yüzden UART’taki gibi hız anlaşması ve kayma sorunu yoktur. Çıkışlar hattı hem HIGH’a hem LOW’a kendisi sürer; I2C’deki gibi direncin hattı yavaş yavaş doldurmasını beklemez. Adres ve ACK bitleri yoktur, 8 vuruşun 8’i de veridir. Bedeli: daha çok tel ve her cihaz için ayrı bir CS pini.' },
  { fig: spiBusFig(), caption: 'İki cihazlı SPI: SCK, MOSI ve MISO ortaktır; her cihazın ayrı bir CS teli vardır. Aynı anda yalnız birinin CS’i LOW olmalıdır.' },
  { h: 'Üç yolu karşılaştır' },
  { table: { head: ['Özellik', 'UART', 'I2C', 'SPI'], rows: [['Sinyal teli', '2 (TX, RX)', '2 (SDA, SCL)', '3 + cihaz başına 1 CS'], ['Saat hattı', 'Yok (baud anlaşması)', 'Var', 'Var'], ['Cihaz seçimi', 'Yok (iki cihaz)', 'Adres', 'CS teli'], ['Tipik hız', '9600 – 115200 bit/s', '100 – 400 kbit/s', '1 – 10 Mbit/s ve üstü'], ['Nerede?', 'GPS, Bluetooth, seri ekran', 'Sensörler, saat, küçük ekran', 'SD kart, ekran, RFID, radyo']] } },
  { h: 'RFID nasıl çalışır?' },
  { p: 'Okuyucunun anteni 13,56 MHz’lik bir manyetik alan üretir. Karttaki bobin bu alandan **enerji alır** (pilsiz!) ve içindeki çip benzersiz kimliğini (**UID**, ör. DE AD BE EF) geri yollar.' },
  { p: `Dersteki kartların UID’si 4 bayttır. 4 bayt = 32 bit, yani 2³² = ${big(UID_COUNT)} farklı kimlik demektir. RC522 kartla radyo üzerinden, Arduino ile SPI üzerinden konuşur: kütüphane SPI’den “kart var mı?” diye sorar, okuyucu UID baytlarını MISO’dan geri verir.` },
  { h: 'Programın okuma mantığı' },
  { steps: ['`PICC_IsNewCardPresent()`: alanda yeni bir kart var mı? Yoksa `loop()` baştan başlar.', '`PICC_ReadCardSerial()`: kartın UID’sini `mfrc522.uid.uidByte[]` dizisine alır.', 'Döngü her baytı onaltılık yazıya çevirip `id` dizgisine ekler. 0x10’dan küçük baytların başına `"0"` konur.', '`id == YETKILI` karşılaştırması kapıyı açar ya da reddeder.', '`PICC_HaltA()`: karta “sus” der; aynı kart okuyucudan çekilip yeniden yaklaştırılana kadar tekrar okunmaz.'] },
  { h: 'Çözümlü örnekler' },
  { example: { title: 'Örnek 1: kaç tel, kaç pin?', q: `Bir projede ${SPI_N} SPI cihazı var: RFID okuyucu, SD kart, ekran ve radyo. Ana karttan kaç sinyal teli çıkar? Aynı ${SPI_N} cihaz I2C olsaydı kaç tel gerekirdi?`, given: ['SCK, MOSI, MISO ortak', 'her cihaza ayrı CS'], steps: ['Ortak hatlar: SCK + MOSI + MISO = 3 tel.', `Her cihaza bir CS: ${SPI_N} tel.`, `Toplam: 3 + ${SPI_N} = ${SPI_WIRES} tel.`, 'I2C’de cihaz sayısı fark etmez: SDA + SCL = 2 tel.'], result: `SPI ${SPI_WIRES} tel ister, I2C 2 tel. SPI hız kazandırır ama pin harcar.`, verify: [SPI_WIRES, 7, 0] } },
  { example: { title: 'Örnek 2: UID yazıya nasıl çevrilir?', q: `Beyaz kartın UID’si ${UID_EX.map((b) => hex(b)).join(' ')}. Dersteki döngü bu kart için hangi dizgiyi üretir? \`if (… < 0x10) id += "0";\` satırı silinseydi ne olurdu?`, given: [`uidByte = { 0x${UID_EX.map((b) => hex(b)).join(', 0x')} }`, '`String(sayi, HEX)` baştaki sıfırı yazmaz'], steps: [`İlk bayt 0x${hex(UID_EX[0])} = ${UID_EX[0]}. 0x10’dan (16) küçük olduğu için önce "0" eklenir, sonra "${UID_EX[0].toString(16).toUpperCase()}": "${hex(UID_EX[0])}".`, `Diğer baytlar 16’dan büyük, doğrudan iki haneli yazılır: "${hex(UID_EX[1])}", "${hex(UID_EX[2])}", "${hex(UID_EX[3])}".`, `Birleşince ve \`toUpperCase()\` sonrası: "${UID_EX_GOOD}" (8 karakter).`, `Satır silinirse ilk bayt tek hane kalır: "${UID_EX_BAD}" (${UID_EX_BAD.length} karakter).`], result: `Doğru dizgi "${UID_EX_GOOD}". Sıfır eklenmezse "${UID_EX_BAD}" çıkar ve listedeki "${UID_EX_GOOD}" ile asla eşleşmez. Karşılaştırdığın sabitte boşluk olmamasına da dikkat et.`, verify: [UID_EX_GOOD.length, 8, 0] } },
  { example: { title: 'Örnek 3: SPI I2C’den kaç kat hızlı?', q: 'Uno’da SPI’nin varsayılan saat hızı 4 MHz, I2C’ninki 100 kHz’tir. Bir bayt her birinde ne kadar sürede taşınır?', given: ['SPI: 4 MHz, bayt başına 8 vuruş', 'I2C: 100 kHz, bayt başına 9 vuruş (8 veri + ACK)'], steps: [`SPI: 8 / 4 000 000 s = ${fmt(SPI_BYTE_US, 0)} µs.`, `I2C: 9 / 100 000 s = ${fmt(I2C_BYTE_US, 0)} µs.`, `Oran: ${fmt(I2C_BYTE_US, 0)} / ${fmt(SPI_BYTE_US, 0)} = ${fmt(I2C_BYTE_US / SPI_BYTE_US, 0)}.`], result: `SPI bir baytı ${fmt(SPI_BYTE_US, 0)} µs’de, I2C ${fmt(I2C_BYTE_US, 0)} µs’de taşır: bu ayarlarda SPI ${fmt(I2C_BYTE_US / SPI_BYTE_US, 0)} kat hızlıdır.`, verify: [I2C_BYTE_US / SPI_BYTE_US, 45, 0.001] } },
  { h: 'Sık yapılan hatalar' },
  { box: 'warn', text: 'RC522 **3,3 V** ile beslenir; 5 V’a bağlamak modülü bozar. Ayrıca UID kopyalanabilir: tek başına güvenli kimlik doğrulama değildir (otel kartları şifreli sektör kullanır).' },
  { box: 'mistake', text: 'MOSI’yi MISO’ya bağlamak: UART’taki çapraz bağlantı alışkanlığı burada yanlıştır. SPI’de adlar ana cihaza göre verilmiştir; MOSI MOSI’ye, MISO MISO’ya, SCK SCK’ye gider. İkinci hata: iki cihazın CS’ini aynı anda LOW bırakmak; ikisi birden MISO’yu sürer ve veri bozulur.' },
  { h: 'Simülatörde ve gerçekte' },
  { list: ['Simülatör SPI’yi bit düzeyinde **modellemez**: saat vuruşlarını ve MOSI/MISO dalgalarını göremezsin, hız ayarı da etkisizdir.', 'Okuyucu, SDA (SS) ucunun koddaki pine bağlı olmasına ve beslemeye (en az 2,5 V) bakılarak bulunur. SCK, MOSI ve MISO tellerinin doğruluğu denetlenmez; gerçek devrede biri yanlışsa okuyucu hiç cevap vermez.', 'RC522’yi 5 V’a bağlarsan simülatör yalnızca uyarı verir; gerçek modül kalıcı zarar görebilir.', 'Kartı yaklaştırmak, okuyucunun özelliklerinden kart seçmek demektir. Okuma mesafesi (gerçekte birkaç santimetre), anten ve kartın şifreli bellek bölümleri modellenmez.', '`PICC_HaltA()` davranışı modellenir: aynı kartı yeniden okutmak için önce “Kart yok” seç, sonra kartı tekrar seç.'] },
  { recap: ['SPI dört hat kullanır: SCK (saat), MOSI (ana → yardımcı), MISO (yardımcı → ana) ve cihaz başına bir CS.', 'CS LOW iken 8 saat vuruşunda iki taraf birer bayt takas eder; en yüksek bit önce gider.', 'Adres, ACK ve çekme direnci yoktur; bu yüzden SPI, I2C’den onlarca kat hızlıdır ama daha çok pin ister.', 'N cihaz için 3 + N sinyal teli gerekir.', 'Pasif RFID kartı enerjisini okuyucunun alanından alır ve UID’sini yollar.', 'UID baytları onaltılık yazıya çevrilirken tek haneli baytların başına 0 eklenmelidir.'] },
  { check: [{ q: 'SPI hattında CS teli HIGH olan bir cihaz ne yapar?', a: 'Hiçbir şey: saat vuruşlarını yok sayar ve MISO hattını bırakır. Böylece ortak hatları seçili olan cihaz kullanabilir.' }, { q: 'Ana cihaz bir sensörden yalnızca veri okumak istiyor. Yine de MOSI’den bir şey gönderir mi?', a: 'Evet. SPI her vuruşta iki yönlü takas yapar; okumak için de 8 vuruş üretmek gerekir. Bu sırada MOSI’den anlamsız (boş) bir bayt gider.' }, { q: 'UID’si 0A 1B 2C 3D olan kart için döngü hangi dizgiyi üretir?', a: '"0A1B2C3D". İlk bayt 0x0A = 10, 16’dan küçük olduğu için başına 0 eklenir.' }, { q: 'SPI’de neden çekme direnci gerekmez?', a: 'Çıkışlar hattı hem HIGH’a hem LOW’a kendisi sürer. Aynı anda yalnız bir cihaz (CS’i LOW olan) MISO’yu sürdüğü için çakışma olmaz.' }, { q: 'UID tek başına neden güvenli bir anahtar sayılmaz?', a: 'UID şifresiz yayınlanır; uygun bir cihazla okunup boş bir karta kopyalanabilir. Güvenli sistemler kartla şifreli bir soru-cevap yapar.' }] },
];

const TH_SD = [
  { h: 'Neden önemli?' },
  { p: 'Seri port ekranı yalnızca bilgisayar bağlıyken işe yarar. Balkondaki bir sıcaklık ölçeri, bir hafta boyunca tarlada kalan nem sensörünü ya da model roketin uçuş verisini düşün: başında kimse yoktur. Ölçümün kaybolmaması için kartın kendi **belleğine** yazması gerekir.' },
  { box: 'life', text: 'Hava istasyonları, araçlardaki kara kutular, tarla nem ölçerleri ve enerji sayaçları aynı “ölç–zaman damgası–kaydet” düzenini kullanır.' },
  { h: 'Neden kayıt?' },
  { p: 'Bir sensörü saatlerce ya da günlerce izlemek için ölçümleri bir yere yazmak gerekir. SD kart SPI ile bağlanır ve **FAT** dosya sistemi sayesinde dosyalar bilgisayarda doğrudan açılır.' },
  { p: 'Arduino’nun kendi kalıcı belleği (EEPROM) Uno’da yalnızca 1024 bayttır; SD kart ise gigabaytlarca yer sunar. Önceki dersten tanıdığın SPI hatları aynen kullanılır: SCK 13, MOSI 11, MISO 12; yalnız CS pini bu devrede 4’tür.' },
  { h: 'Kayıt döngüsü' },
  { fig: logFlowFig(), caption: 'Her turda: ölç, dosyayı aç, bir satır ekle, kapat, bekle. Dosya her seferinde kapatıldığı için o ana kadarki satırlar güvendedir.' },
  { list: ['`SD.begin(CS)`: kartı başlatır; kart yoksa ya da bağlantı yanlışsa yanlış (false) döner.', '`SD.open("veri.csv", FILE_WRITE)`: dosya yoksa oluşturur, varsa **sonuna ekler**; eski satırlar silinmez.', '`f.print(…)` aynı satıra yazar, `f.println(…)` yazıp satırı bitirir.', '`f.close()`: bekleyen veriyi karta işler ve dosyayı kapatır.'] },
  { p: 'Dosyayı bir kere açıp hiç kapatmamak daha hızlıdır ama risklidir: yazılanlar önce küçük bir ara bellekte bekler, `close()` (ya da `flush()`) çağrılmadan karta tam işlenmez. Güç o anda giderse son satırlar kaybolur.' },
  { h: 'CSV biçimi' },
  { code: 'zaman_ms,deger\n1000,412\n2000,415\n3000,409' },
  { p: 'Virgülle ayrılmış değerler (CSV) Excel’de ya da Google E-Tablolar’da doğrudan grafiğe dönüştürülebilir. İlk satır **başlık**tır.' },
  { table: { head: ['Parça', 'Örnek', 'Bayt'], rows: [['Zaman (ms)', ROW_EX.split(',')[0], String(ROW_EX.split(',')[0].length)], ['Ayırıcı', ',', '1'], ['Değer', ROW_EX.split(',')[1], String(ROW_EX.split(',')[1].length)], ['Satır sonu (println)', '\\r\\n', '2'], ['Toplam', `${ROW_EX}\\r\\n`, String(ROW_EX_BYTES)]] } },
  { p: 'Dosya düz yazıdır: her karakter bir bayt tutar. Sayı büyüdükçe satır da uzar. Bir ipucu: Türkçe ayarlı Excel ondalık ayırıcı olarak virgül kullandığı için sütunları noktalı virgülle bekleyebilir; dosyayı açarken “virgülle ayrılmış” seçeneğini işaretlemen gerekebilir.' },
  { h: 'Zaman damgası: millis() ve gerçek zaman saati (RTC)' },
  { p: `\`millis()\` yalnızca kart açıldığından beri geçen süreyi verir ve elektrik gidince sıfırlanır. **DS3231** gibi bir RTC kendi pili ve kristaliyle tarih-saati tutar (yılda yaklaşık bir dakika sapma); kayıtlara “14.03.2026 10:15:00” gibi gerçek zaman damgası eklenir.` },
  { p: `\`millis()\` 32 bitlik bir sayaçtır: en çok 2³² − 1 milisaniyeyi sayabilir, yani yaklaşık **${fmt(MILLIS_DAYS, 1)} gün** sonra sıfıra döner. DS3231 ise I2C ile bağlanır (adres 0x68) ve saati şöyle okunur:` },
  { code: `RTC_DS3231 rtc;                  // SDA→A4, SCL→A5

void setup() {
  Serial.begin(9600);
  if (!rtc.begin()) Serial.println("RTC bulunamadi!");
}

void loop() {
  DateTime simdi = rtc.now();    // o anki tarih ve saat
  Serial.print(simdi.hour());
  Serial.print(':');
  Serial.println(simdi.minute());
  delay(1000);
}` },
  { h: 'Çözümlü örnekler' },
  { example: { title: 'Örnek 1: bir satır kaç bayt?', q: `Kart 12. saniyede sensörden ${ADC_EX} okudu ve \`${ROW_EX}\` satırını \`println\` ile bitirdi. Bu satır dosyada kaç bayt yer tutar?`, given: [`satır: ${ROW_EX}`, 'println sonuna \\r\\n (2 bayt) ekler'], steps: [`Zaman: "${ROW_EX.split(',')[0]}" → ${ROW_EX.split(',')[0].length} karakter.`, 'Virgül: 1 karakter.', `Değer: "${ROW_EX.split(',')[1]}" → ${ROW_EX.split(',')[1].length} karakter.`, `Satır sonu: 2 karakter. Toplam: ${ROW_EX.split(',')[0].length} + 1 + ${ROW_EX.split(',')[1].length} + 2 = ${ROW_EX_BYTES}.`], result: `Satır ${ROW_EX_BYTES} bayt tutar. Kayıt uzadıkça zaman sütunu basamak kazanır ve satırlar büyür.`, verify: [ROW_EX_BYTES, 11, 0] } },
  { example: { title: 'Örnek 2: yüzdeye çevir, taşmaya dikkat et', q: `Sensör değeri ${ADC_EX}. \`deger * 100 / 1023\` kaç eder? Gerçek bir Uno’da bu işlem neden yanlış sonuç verebilir ve nasıl düzeltilir?`, given: [`deger = ${ADC_EX}`, `Uno’da int 16 bittir: en büyük değer ${big(INT_MAX)}`], steps: [`Beklenen: ${ADC_EX} · 100 = ${big(OVER_RAW)}; ${big(OVER_RAW)} / 1023 = ${fmt((ADC_EX * 100) / 1023, 2)} → tam sayı bölmesi kesirli kısmı atar: ${PCT_EX}.`, `Ama ara sonuç ${big(OVER_RAW)}, ${big(INT_MAX)} sınırını aşıyor. 16 bitlik int taşar ve ${big(OVER_RAW)} − 65 536 = ${neg(OVER_WRAP)} olur.`, `${neg(OVER_WRAP)} / 1023 = ${neg(OVER_PCT)}: anlamsız bir yüzde.`, 'Çözüm: sabiti `100L` yaz. L eki sayıyı 32 bitlik `long` yapar, çarpım da long olarak hesaplanır ve taşmaz.'], result: `Doğru sonuç %${PCT_EX}. Gerçek Uno’da \`deger * 100\` taşıp ${neg(OVER_PCT)} verebilir; \`deger * 100L / 1023\` güvenlidir.`, verify: [PCT_EX, 50, 0] } },
  { example: { title: 'Örnek 3: kayıt ne kadar yer tutar?', q: `Bir sera kaydedicisi ${LOG_PERIOD} saniyede bir, ortalama ${LOG_BYTES} baytlık satır yazıyor. ${LOG_DAYS} günde dosya kaç MB olur? (1 MB = 10⁶ bayt)`, given: [`aralık = ${LOG_PERIOD} s`, `satır = ${LOG_BYTES} bayt`, `süre = ${LOG_DAYS} gün`], steps: [`Bir günde 86 400 saniye var: 86 400 / ${LOG_PERIOD} = ${big(86400 / LOG_PERIOD)} satır/gün.`, `${LOG_DAYS} günde: ${big(86400 / LOG_PERIOD)} · ${LOG_DAYS} = ${big(LOG_ROWS)} satır.`, `Boyut: ${big(LOG_ROWS)} · ${LOG_BYTES} = ${big(LOG_ROWS * LOG_BYTES)} bayt ≈ ${fmt(LOG_MB, 2)} MB.`], result: `Yaklaşık ${fmt(LOG_MB, 1)} MB. En küçük SD kart bile bu kaydı yıllarca taşır; asıl sınır çoğu zaman pil ömrüdür.`, verify: [LOG_MB, 5.184, 0.001] } },
  { h: 'Sık yapılan hatalar' },
  { box: 'warn', text: 'Yazma sırasında kartı çıkarmak ya da gücü kesmek dosyayı bozabilir. Her yazmadan sonra `close()` (ya da `flush()`) çağırmak bu riski azaltır.' },
  { box: 'mistake', text: 'Başlığı her açılışta yeniden yazmak: `FILE_WRITE` dosyanın sonuna eklediği için kart her yeniden başladığında `setup()` dosyaya bir başlık satırı daha ekler. Grafikte araya giren bu satırlar sorun çıkarır. Çözüm: başlığı yalnız dosya yokken yaz (`SD.exists("veri.csv")` ile sor).' },
  { box: 'mistake', text: 'Uzun dosya adı: gerçek SD kütüphanesi yalnız 8 karakter + 3 karakter uzantılı adları (ör. `veri.csv`) açar. `sicaklik_kaydi.csv` gibi bir ad gerçek kartta açılmaz; simülatör bu sınırı denetlemez.' },
  { h: 'Simülatörde ve gerçekte' },
  { list: ['Dosyalar SD kart modülünün içinde tutulur: modülü seçince panelde görür ve indirebilirsin. Simülasyonu yeniden başlatsan da silinmezler; yeni satırlar eskilerin sonuna eklenir.', `Simülatörde bir dosya en çok ${big(SIM_FILE_LIMIT)} bayt olabilir. Satır başına 12 bayt ve saniyede bir satırla bu sınır yaklaşık ${fmt(SIM_HOURS, 1)} saatte dolar.`, 'Modülün özelliklerinden kartı çıkarırsan `SD.begin` başarısız olur; bunu deneyebilirsin.', 'Güç kesilince dosyanın bozulması, FAT dosya sistemi, yazma gecikmesi ve kartın yıpranması **modellenmez**.', 'Simülatör ara sonuçlarda 16 bit taşmasını uygulamaz: `deger * 100 / 1023` burada doğru çıkar, gerçek Uno’da çıkmaz. `100L` yazma alışkanlığını şimdiden edin.', 'Simülatördeki DS3231 saatini bilgisayarından ya da seçtiğin başlangıç anından alır; yıllık sapma modellenmez.'] },
  { recap: ['Veri kaydı düzeni: ölç, zaman damgası ekle, dosyaya yaz, kapat.', '`FILE_WRITE` dosyanın sonuna ekler; `close()` çağrılana kadar veri güvende sayılmaz.', 'CSV düz yazıdır: sütunlar virgülle, satırlar satır sonuyla ayrılır; her karakter bir bayttır.', `\`millis()\` açılıştan beri geçen süredir, güç kesilince sıfırlanır ve yaklaşık ${fmt(MILLIS_DAYS, 1)} günde başa döner; gerçek tarih için RTC gerekir.`, 'Kayıt boyutu = satır sayısı · satır başına bayt; SD kartlar için küçük bir sayıdır.', 'Uno’da int 16 bittir; büyük çarpımlarda `L` eki ile long kullan.'] },
  { check: [{ q: 'Dakikada bir satır yazan bir kaydedici bir yılda kaç satır üretir?', a: `60 · 24 · 365 = ${big(60 * 24 * 365)} satır. Satır başına 20 bayt ile yaklaşık ${fmt((60 * 24 * 365 * 20) / 1e6, 1)} MB eder.` }, { q: '`f.print(deger);` ile `f.println(deger);` arasındaki fark dosyada nasıl görünür?', a: '`print` yalnız değeri yazar, sonraki yazı aynı satırda devam eder. `println` değerden sonra satır sonu ekler; sonraki yazı yeni satıra geçer.' }, { q: 'Kayıtta zaman sütunu 3 000 000’dan birden 2000’e düşmüş. Ne olmuş olabilir?', a: 'Kart yeniden başlamış (güç kesintisi ya da reset). `millis()` sıfırdan saymaya başlar. Gerçek zamanı korumak için RTC gerekir.' }, { q: `DS3231 ${RTC_PPM} ppm (milyonda ${RTC_PPM}) hassasiyetle çalışıyor. Bir yılda en çok kaç saniye sapar?`, a: `Bir yıl ${big(365 * 86400)} saniyedir. ${big(365 * 86400)} · ${RTC_PPM} / 1 000 000 ≈ ${fmt(RTC_DRIFT_S, 0)} s, yani yaklaşık bir dakika.` }, { q: 'Neden her satırdan sonra dosyayı kapatıyoruz da açık bırakmıyoruz?', a: 'Kapatmak, bekleyen veriyi karta işler. Güç aniden kesilirse o ana kadar kapatılmış satırlar kurtulur; açık bırakılan dosyada son yazılanlar kaybolabilir.' }] },
];

const TH_RF = [
  { h: 'Neden önemli?' },
  { p: 'Bahçenin öbür ucundaki toprak nemi sensörüne, hareket eden bir robota ya da uzaktan kumandaya kablo çekemezsin. İki kartın birbiriyle **telsiz** konuşması gerekir. nRF24L01 bunun en ucuz yollarından biridir: kablosuz fareler ve oyuncak kumandaları benzer radyolar kullanır. Bu derste bir karttan diğerine sayı gönderecek, sonra bu parçanın “nesnelerin interneti” içindeki yerini göreceksin.' },
  { h: '2,4 GHz radyo' },
  { p: 'nRF24L01, Wi-Fi ile aynı **2,4 GHz** bandında çalışan ucuz bir radyo modülüdür. SPI ile bağlanır; bir paket en fazla **32 bayt** taşır. Verici ve alıcı aynı **kanal** ve **adres** (pipe) üzerinde konuşur; alıcı her paketi otomatik onaylar (ACK).' },
  { fig: sketch(`${ARROW_DEF}${sym.box(70, 70, 100, 60, 'Verici')}${sym.box(310, 70, 100, 60, 'Alıcı')}${sym.arrow(125, 70, 255, 70, 'adres "00001"')}${sym.text(190, 110, 'ACK ←', 'sk-t')}`, 380, 130), caption: 'Aynı adresi dinleyen alıcı paketi alır ve onay gönderir.' },
  { p: `İki ayar birlikte tutmalıdır. **Kanal** radyonun frekansıdır: 0–125 arası bir sayı seçersin ve modül 2400 + kanal MHz’te yayın yapar. **Adres** ise paketin başına yazılan 5 baytlık bir addır; dersteki \`"00001"\` beş karakterdir. Telsiz benzetmesi uygundur: önce aynı kanala geçersin, sonra “Ali, duyuyor musun?” diye adıyla seslenirsin. Benzetmenin bozulduğu yer: telsizde kanaldaki herkes seni duyar, nRF24 ise adresi tutmayan paketi hiç programına ulaştırmaz.` },
  { formula: 'f = 2400 MHz + kanal', where: `Kanal 0–125. Ayarlamazsan RF24 kütüphanesi ${RF_CH}. kanalı kullanır.` },
  { h: 'Paketin içi ve onay' },
  { fig: packetFig(), caption: 'Havadaki bir nRF24 paketi. Öntakı alıcının eşitlenmesini sağlar; adres paketin kime gittiğini, CRC ise yolda bozulup bozulmadığını gösterir.' },
  { p: '**CRC**, verinin bitlerinden hesaplanan bir denetim sayısıdır. Alıcı aynı hesabı yapar; sonuç tutmazsa paketi sessizce atar. Paket sağlamsa alıcı kısa bir **ACK** (onay) paketi yollar. Verici ACK’yı bekler; gelmezse paketi birkaç kez yeniden gönderir. Hâlâ gelmezse `radio.write(…)` yanlış (false) döner ve programın “alici yok” yazar. Yani `write` sonucu, mesajın karşıya ulaşıp ulaşmadığını söyler.' },
  { table: { head: ['Rol', 'Kurulum', 'Döngüde'], rows: [['Verici', '`openWritingPipe(adres)`, `stopListening()`', '`radio.write(&veri, sizeof(veri))`'], ['Alıcı', '`openReadingPipe(0, adres)`, `startListening()`', '`radio.available()` doğruysa `radio.read(&veri, sizeof(veri))`']] } },
  { p: '`&veri` “verinin bellekteki yeri”, `sizeof(veri)` ise kaç bayt tuttuğu demektir. Radyo türleri bilmez, yalnızca bayt taşır; bu yüzden alıcı da aynı türde bir değişkene okumalıdır.' },
  { h: 'IoT: her şeyin interneti' },
  { steps: ['**Algıla:** sensörler ölçer.', '**İlet:** radyo (nRF24, LoRa), Wi-Fi (ESP32) ya da Bluetooth.', '**Topla:** bir ağ geçidi verileri internete taşır.', '**Göster/karar ver:** telefon uygulaması, panel, otomasyon.'] },
  { table: { head: ['Teknoloji', 'Tipik menzil', 'Hız', 'Güç tüketimi', 'Uygun olduğu iş'], rows: [['nRF24', '≈ 100 m (açık alan)', '250 kbit/s – 2 Mbit/s', 'Düşük', 'Kartlar arası kısa mesafe'], ['Bluetooth (BLE)', '10 – 50 m', '≈ 1 Mbit/s', 'Çok düşük', 'Telefonla eşleşen cihazlar'], ['Wi-Fi (ESP32)', 'Ev içi', 'Mbit/s’ler', 'Yüksek', 'Doğrudan internet'], ['LoRa', 'Kilometreler', 'Çok düşük (kbit/s)', 'Çok düşük', 'Tarla, şehir geneli sensörler']] } },
  { box: 'tip', text: 'Uzun menzil (km’ler) ve az enerji için **LoRa**, doğrudan internet için Wi-Fi’li **ESP32** tercih edilir. nRF24 kısa menzilli (≈ 100 m), çok ucuz ve hızlıdır.' },
  { h: 'Çözümlü örnekler' },
  { example: { title: 'Örnek 1: hangi frekanstayız?', q: `Dersteki program kanal ayarlamıyor, yani varsayılan ${RF_CH}. kanal kullanılıyor. Modül kaç MHz’te yayın yapar? Evdeki Wi-Fi (11. kanal, üst kenarı ${WIFI_TOP_MHZ} MHz) ile çakışır mı?`, given: [`kanal = ${RF_CH}`, 'f = 2400 + kanal (MHz)'], steps: [`f = 2400 + ${RF_CH} = ${RF_MHZ} MHz = ${fmt(RF_MHZ / 1000, 3)} GHz.`, `Wi-Fi’nin 11. kanalı ${WIFI_TOP_MHZ} MHz’te biter.`, `${RF_MHZ} > ${WIFI_TOP_MHZ}: yayın Wi-Fi’nin hemen üstünde kalır.`], result: `Modül ${RF_MHZ} MHz’te çalışır ve 1–11. Wi-Fi kanallarının dışındadır. Parazit görürsen \`radio.setChannel(${RF_CH2})\` ile ${RF_MHZ2} MHz’e geçebilirsin; iki kartta da aynı sayı yazılmalıdır.`, verify: [RF_MHZ, 2476, 0] } },
  { example: { title: 'Örnek 2: bir pakete ne sığar?', q: 'Bir sensör kartı her pakette bir kimlik numarası (`int`), sıcaklık (`float`) ve nem (`float`) göndermek istiyor. Uno’da bu veri kaç bayt tutar? 32 baytlık pakete bu ölçümlerden kaç tane sığar?', given: ['Uno’da int = 2 bayt, float = 4 bayt', 'paket en çok 32 bayt'], steps: [`Bir ölçüm: 2 + 4 + 4 = ${RF_STRUCT_BYTES} bayt.`, `32 / ${RF_STRUCT_BYTES} = ${fmt(32 / RF_STRUCT_BYTES, 1)}: tam sayı kısmı ${RF_STRUCT_FIT}.`, `${RF_STRUCT_FIT} ölçüm ${RF_STRUCT_FIT * RF_STRUCT_BYTES} bayt eder; kalan ${32 - RF_STRUCT_FIT * RF_STRUCT_BYTES} bayt bir ölçüme yetmez.`], result: `Bir ölçüm ${RF_STRUCT_BYTES} bayttır; bir pakete ${RF_STRUCT_FIT} ölçüm sığar.`, verify: [RF_STRUCT_FIT, 3, 0] } },
  { example: { title: 'Örnek 3: paket havada ne kadar kalır?', q: 'RF24 kütüphanesinin varsayılan ayarlarında (1 Mbit/s, 5 bayt adres, 32 baytlık sabit veri alanı, 2 bayt CRC) bir paket kaç bit eder ve havada ne kadar kalır? Hız 250 kbit/s’ye düşürülürse?', given: ['öntakı 1 bayt, adres 5 bayt, kontrol 9 bit, veri 32 bayt, CRC 2 bayt', 'hız = 1 Mbit/s'], steps: [`Bit sayısı: 8 + 40 + 9 + 256 + 16 = ${RF_PKT_BITS} bit.`, `1 Mbit/s’de bir bit 1 µs sürer: ${RF_PKT_BITS} · 1 µs = ${fmt(RF_AIR_US_1M, 0)} µs.`, `250 kbit/s’de bir bit 4 µs: ${RF_PKT_BITS} · 4 µs = ${fmt(RF_AIR_US_250K, 0)} µs ≈ ${fmt(RF_AIR_US_250K / 1000, 1)} ms.`], result: `Paket ${RF_PKT_BITS} bittir; 1 Mbit/s’de ≈ ${fmt(RF_AIR_US_1M / 1000, 2)} ms, 250 kbit/s’de ≈ ${fmt(RF_AIR_US_250K / 1000, 1)} ms havada kalır. Yavaş hız menzili artırır ama paketi dört kat uzatır.`, verify: [RF_AIR_US_250K, 1316, 0.001] } },
  { h: 'Sık yapılan hatalar' },
  { box: 'warn', text: 'nRF24 3,3 V ile çalışır ve gönderirken anlık akım çeker: VCC–GND arasına 10–100 µF kondansatör koymak “paket kaybı” sorunlarının çoğunu çözer.' },
  { box: 'mistake', text: 'İki tarafta farklı veri türü kullanmak: Uno’da `int` 2 bayt, ESP32’de 4 bayttır. Biri 2 bayt gönderip diğeri 4 bayt beklerse sayı bozuk okunur. Kartlar farklıysa `int16_t` gibi boyutu belli türler kullan. İkinci hata: alıcıda `startListening()` çağırmayı unutmak; modül dinlemez ve verici sürekli “alici yok” yazar.' },
  { h: 'Simülatörde ve gerçekte' },
  { list: ['Simülatörde paket şu üç koşul tutarsa ulaşır: iki modül aynı kanalda, alıcının okuma adresi vericinin yazma adresiyle aynı ve alıcı dinliyor (`startListening`). Biri tutmazsa `write` yanlış döner.', 'Mesafe, duvarlar, anten yönü, parazit ve Wi-Fi çakışması **modellenmez**: simülatörde paket kaybolmaz, gerçekte kaybolur.', '`setPALevel` (verici gücü) ve `setDataRate` (hız) çağrıları kabul edilir ama bir etkisi yoktur.', 'Alıcının tamponu gerçek modüldeki gibi 3 paket tutar; programın okumazsa sonraki paketler kaybolur.', 'Modül beslenmezse ya da CE ucu koddaki pine bağlı değilse `radio.begin()` başarısız olur ve seri portta bir uyarı görürsün. 5 V’a bağlarsan simülatör uyarı verir; gerçek modül bozulabilir.'] },
  { recap: ['nRF24L01 2,4 GHz’te çalışır, karta SPI ile bağlanır ve en çok 32 baytlık paketler taşır.', 'Verici ile alıcı aynı kanalda (f = 2400 + kanal MHz) ve aynı adreste olmalıdır.', 'Alıcı sağlam paketi ACK ile onaylar; `radio.write` sonucu teslim edilip edilmediğini söyler.', 'Radyo yalnız bayt taşır: iki tarafta veri türü ve boyutu aynı olmalıdır.', 'IoT zinciri: algıla → ilet → topla → göster/karar ver.', 'Menzil, hız ve güç birbirine karşı tartılır: kısa mesafe için nRF24, internet için Wi-Fi, kilometreler için LoRa.'] },
  { check: [{ q: '`radio.setChannel(40)` yazarsan modül hangi frekansta çalışır?', a: '2400 + 40 = 2440 MHz. Bu, Wi-Fi kanallarının ortasına denk gelir; parazit olasılığı yüksektir.' }, { q: 'Verici “alici yok” yazıyor ama alıcı kartı çalışıyor. İlk bakacağın üç şey?', a: 'Adresler aynı mı, kanallar aynı mı, alıcı `startListening()` çağırmış mı. Gerçek devrede ayrıca besleme (3,3 V ve kondansatör) ve mesafe.' }, { q: `Paket en çok 32 bayt taşıyor. 4 baytlık \`float\` ölçümlerden bir pakete kaç tane sığar?`, a: '32 / 4 = 8 tane.' }, { q: 'CRC ne işe yarar?', a: 'Paketin yolda bozulup bozulmadığını anlamaya. Alıcı aynı denetim sayısını hesaplar; tutmazsa paketi atar ve ACK göndermez, verici yeniden dener.' }, { q: 'Pille çalışan ve günde birkaç ölçümü 3 km uzağa gönderecek bir sensör için hangi teknolojiyi seçerdin, neden?', a: 'LoRa. Kilometrelerce menzil ve çok düşük güç sunar; hızı düşüktür ama birkaç baytlık ölçüm için yeterlidir.' }] },
];

const TH_WIFI = [
  { h: 'Neden önemli?' },
  { p: 'Akıllı priz, internetten izlenen hava istasyonu, telefondan açılan kombi: hepsinde küçük bir kart evdeki Wi-Fi’ye bağlanır ve ağ üzerinden komut alır. Önceki derslerde iki cihazı tellerle ya da özel bir radyoyla konuşturdun; şimdi kartın, telefonların ve bilgisayarların kullandığı **aynı ağa** girecek. Böylece özel uygulama gerekmeden, herhangi bir tarayıcıdan kontrol edilebilecek.' },
  { h: 'Ağa bağlanmak' },
  { p: 'ESP32 içinde 2,4 GHz **Wi-Fi** radyosu vardır. `WiFi.begin(ağ, şifre)` ile bir erişim noktasına (modem) bağlanır; bağlantı birkaç yüz milisaniye–birkaç saniye sürer. Bağlanınca modem karta bir **IP adresi** verir (ör. `192.168.4.10`). Aynı ağdaki telefon ya da bilgisayar karta bu adresle ulaşır.' },
  { p: 'IP adresi ağdaki cihazın “kapı numarası”dır: noktalarla ayrılmış dört sayı. İlk üçü (192.168.4) aynı ağdaki herkeste ortaktır, sonuncusu cihazı ayırır. `WiFi.begin` hemen sonuç vermez; bu yüzden program `WiFi.status()` değeri `WL_CONNECTED` olana kadar bir döngüde bekler ve seri porta nokta yazar.' },
  { box: 'tip', text: 'Simülasyondaki ağın adı **Arcyra-WiFi**, şifresi **arcyra123**. Kart bağlanınca sağdaki **Wi-Fi → Tarayıcı** sekmesi kartın sayfasını otomatik açar.' },
  { h: 'İstemci ve sunucu' },
  { fig: sketch(`${ARROW_DEF}${sym.box(70, 70, 110, 60, 'Tarayıcı')}${sym.box(310, 70, 110, 60, 'ESP32')}${sym.arrow(130, 58, 250, 58, 'GET /ac')}${sym.arrow(250, 86, 130, 86, '200 OK + sayfa')}`, 380, 130), caption: 'Tarayıcı (istemci) istek gönderir, kart (sunucu) yanıt verir.' },
  { p: 'Tarayıcıya `http://192.168.4.10/ac` yazmak karta **HTTP GET** isteği gönderir. `/ac` kısmı **yol**dur (path). Kartta `server.on("/ac", ac)` yazarsan bu yola gelen her istekte `ac()` fonksiyonun çalışır; içinde LED’i yakıp `server.send(200, "text/html", sayfa)` ile yanıtı gönderirsin.' },
  { p: 'Lokanta benzetmesi: müşteri (istemci) sipariş verir, mutfak (sunucu) hazırlayıp getirir. Sunucu kendiliğinden kimseye bir şey göndermez, hep sorulmasını bekler. Benzetmenin bozulduğu yer: garson siparişleri kendisi toplar, ESP32’de ise gelen istekler bir kuyrukta bekler ve ancak programın `handleClient()` çağırdığında sırayla işlenir.' },
  { steps: ['`WebServer server(80);`: 80 numaralı portta (HTTP) sunucu.', '`server.on("/yol", fonksiyon);`: yola işleyici bağla.', '`server.begin();`: dinlemeye başla.', '`loop()` içinde `server.handleClient();`: gelen istekleri işle.'] },
  { fig: httpSeqFig(), caption: 'Bir isteğin yolculuğu. İstek kuyruğa girer (1), `loop()` içindeki `handleClient()` onu alıp yola bağlı işleyiciyi çalıştırır (2), işleyici `server.send` ile yanıtı hazırlar (3), yanıt tarayıcıya döner (4).' },
  { box: 'warn', text: '`loop()` içinde `server.handleClient()` çağırmayı unutursan istekler kuyrukta bekler ve tarayıcı **zaman aşımı** verir. `loop()` içinde uzun `delay()` kullanmak da sayfayı yavaşlatır.' },
  { h: 'Adresin parçaları ve yanıt kodları' },
  { table: { head: ['Parça', `Örnek: \`${URL_EX}\``, 'Kartta nasıl okunur?'], rows: [['Protokol', 'http://', 'Web sunucusu'], ['Sunucu (IP)', URL_P.ip, '`WiFi.localIP()`'], ['Port', `${URL_P.port} (yazılmazsa)`, '`WebServer server(80)`'], ['Yol', URL_P.path, `\`server.on("${URL_P.path}", …)\``], ['Sorgu', URL_P.query, `\`server.arg("${URL_P.query.split('=')[0]}")\` → "${URL_P.query.split('=')[1]}"`]] } },
  { table: { head: ['Kod', 'Anlamı', 'Ne zaman?'], rows: [['200', 'Tamam', 'İşleyici `server.send(200, …)` çağırdı'], ['404', 'Bulunamadı', 'İstenen yola bağlı işleyici yok'], ['500', 'Sunucu hatası', 'Sunucudaki program isteği işlerken hata verdi']] } },
  { h: 'Yük: HTML, metin, JSON' },
  { p: 'Yanıtın türü ikinci argümandır: `text/html` sayfa, `text/plain` düz metin, `application/json` veri. Uzun sayfalar `R"html( … )html"` ham metniyle kodun içine gömülür. Sayfadaki JavaScript `fetch("/veri")` ile karttan JSON alıp ekranı yenileyebilir.' },
  { h: 'MQTT: yayınla / abone ol' },
  { p: 'Çok sayıda cihaz için kartlar birbirine doğrudan bağlanmak yerine bir **aracıya (broker)** mesaj yollar. Bir cihaz `ev/sicaklik` **konusuna** yayınlar; o konuya **abone** olan herkes mesajı alır. `ev/#` gibi filtreler bir konunun bütün alt konularını yakalar.' },
  { fig: mqttFig(), caption: 'Yayıncı ile aboneler birbirini tanımaz; hepsi yalnız aracıya bağlanır. Aracı her mesajı, filtresi konuyla eşleşen abonelere dağıtır.' },
  { p: 'HTTP’den farkı şudur: HTTP’de bilgi almak için her seferinde sorman gerekir. MQTT’de bir kere abone olursun, yeni mesaj geldikçe aracı sana iletir. Konular `/` ile ayrılan seviyelerden oluşur. Abonelikte iki joker vardır: `+` tam olarak **bir** seviyenin yerini tutar, `#` ise bulunduğu yerden sonraki **her şeyi** kapsar ve yalnız sonda kullanılır.' },
  { table: MQ_TABLE },
  { code: `WiFiClient ag;
PubSubClient mqtt(ag);

void mesajGeldi(char* konu, byte* yuk, unsigned int uzunluk) {
  String mesaj = "";
  for (int i = 0; i < uzunluk; i++) mesaj += (char)yuk[i];
  if (mesaj == "ac") digitalWrite(LED, HIGH);
}

// setup() içinde, Wi-Fi bağlandıktan sonra:
mqtt.setServer("broker.arcyra.local", 1883);
mqtt.setCallback(mesajGeldi);        // mesaj gelince çağrılacak fonksiyon

// loop() içinde:
if (!mqtt.connected()) {
  if (mqtt.connect("esp32-salon")) mqtt.subscribe("ev/led");
}
mqtt.loop();                         // gelen mesajları dağıt
mqtt.publish("ev/buton", "basildi"); // konuya mesaj yayınla` },
  { p: '`mqtt.loop()` burada `handleClient()` ile aynı görevi görür: çağrılmazsa gelen mesajlar bekler ve `mesajGeldi` hiç çalışmaz.' },
  { h: 'Çözümlü örnekler' },
  { example: { title: 'Örnek 1: adresi parçala', q: `Bir sayfadaki bağlantı \`${URL_EX}\` adresine gidiyor. Bu istek hangi karta, hangi porta, hangi yola gider? Kart “durum” değerini nasıl okur?`, given: [`adres: ${URL_EX}`], steps: [`\`http://\` ile ilk \`/\` arası sunucudur: ${URL_P.ip}. Bu, kartın seri porta yazdığı IP adresidir.`, `Port yazılmamış: HTTP’nin varsayılanı ${URL_P.port} kullanılır.`, `Soru işaretine kadar olan kısım yoldur: \`${URL_P.path}\`. Kartta \`server.on("${URL_P.path}", …)\` ile bağlanan işleyici çalışır.`, `Soru işaretinden sonrası sorgudur: \`${URL_P.query}\`. İşleyici içinde \`server.arg("durum")\` "${URL_P.query.split('=')[1]}" dizgisini verir.`], result: `İstek ${URL_P.ip} adresli kartın ${URL_P.port}. portuna, \`${URL_P.path}\` yoluna gider; \`server.arg("durum")\` "${URL_P.query.split('=')[1]}" döndürür. Tek bir işleyici, sorgu değerine göre LED’i açıp kapatabilir.`, verify: [URL_P.port, 80, 0] } },
  { example: { title: 'Örnek 2: hangi konular eşleşir?', q: `Bir ekran \`${MQ_EX_FILTER}\` filtresine abone. Şu konulara yayınlanan mesajlardan hangilerini alır: ${MQ_TOPICS.map((t) => `\`${t}\``).join(', ')}?`, given: ['+ tam bir seviyeyi tutar', 'seviye sayısı eşit olmalı (# yoksa)'], steps: MQ_TOPICS.map((t) => { const n = t.split('/').length; const ok = topicMatch(MQ_EX_FILTER, t); return `\`${t}\`: ${n} seviye. ${ok ? 'İlk seviye ev, ortadaki + ile karşılanır, son seviye sicaklik: eşleşir.' : n !== 3 ? 'Filtre 3 seviyeli, sayı tutmuyor: eşleşmez.' : 'Seviyeler filtreyle aynı sırada tutmuyor: eşleşmez.'}`; }), result: `Ekran ${MQ_EX_HITS.length} konuyu alır: ${MQ_EX_HITS.map((t) => `\`${t}\``).join(' ve ')}. \`bahce/sicaklik\` 2 seviyeli olduğu için bu filtreye takılmaz; onu da görmek için ayrı bir abonelik (\`+/sicaklik\`) gerekir.`, verify: [MQ_EX_HITS.length, 2, 0] } },
  { example: { title: 'Örnek 3: delay sayfayı ne kadar yavaşlatır?', q: `Bir programın \`loop()\` içinde \`server.handleClient();\` ve ardından \`delay(${LOOP_DELAY * 1000});\` var. Sayfa açılırken tarayıcı art arda ${REQ_N} istek gönderiyor. Son yanıt en geç ne zaman gelir? Bekleme \`delay(${LOOP_DELAY_BAD * 1000})\` olsaydı?`, given: ['her `handleClient()` çağrısı kuyruktan bir istek işler', `döngü süresi ≈ ${fmt(LOOP_DELAY, 1)} s`, 'simülatörde zaman aşımı: 3 s'], steps: [`Her turda bir istek işlenir; ${REQ_N} istek ${REQ_N} tur ister.`, `En kötü durumda bekleme: ${REQ_N} · ${fmt(LOOP_DELAY, 1)} s = ${fmt(REQ_WAIT, 1)} s. Zaman aşımının altında: sayfa açılır ama hantaldır.`, `\`delay(${LOOP_DELAY_BAD * 1000})\` ile ilk istek bile ${LOOP_DELAY_BAD} s’ye kadar bekleyebilir; ${LOOP_DELAY_BAD} s > 3 s olduğu için zaman aşımına düşer.`], result: `${fmt(LOOP_DELAY, 1)} s’lik beklemede son yanıt en geç ≈ ${fmt(REQ_WAIT, 1)} s’de gelir. ${LOOP_DELAY_BAD} s’lik beklemede istekler zaman aşımına uğrar. Sunucu programlarında \`loop()\` kısa tutulur.`, verify: [REQ_WAIT, 1.5, 0.001] } },
  { h: 'Sık yapılan hatalar' },
  { box: 'mistake', text: 'Ağ adını ya da şifreyi yanlış yazmak: `WiFi.status()` hiçbir zaman `WL_CONNECTED` olmaz, bekleme döngüsü sonsuza kadar nokta yazar ve program `server.begin()` satırına hiç ulaşmaz. Büyük-küçük harf de önemlidir.' },
  { box: 'mistake', text: 'İşleyicide `server.send(…)` çağırmayı unutmak: fonksiyon çalışır, LED yanar ama tarayıcı yanıt alamaz. Her işleyici mutlaka bir yanıt göndermelidir. Benzer biçimde `server.on(…)` ile bağlamadığın bir yola gidilirse kart 404 döndürür.' },
  { h: 'Simülatörde ve gerçekte' },
  { list: ['Ağ tamamen sanaldır: kart gerçek internete çıkmaz, sayfayı yalnız uygulamadaki **Tarayıcı** sekmesi açabilir. Kendi telefonundan bu adrese ulaşamazsın.', 'Bağlantı simülatörde yaklaşık 1,2 saniye sürer ve ilk kart 192.168.4.10 adresini alır. Gerçek modemde süre ve adres değişir.', 'Yanlış ağ adı ya da şifre yazarsan simülatör seri portta doğru bilgiyi hatırlatan bir uyarı gösterir; gerçek kart yalnızca bağlanamaz.', 'Bir istek 3 saniye (simülasyon zamanı) içinde işlenmezse zaman aşımına düşer. Her `handleClient()` çağrısı kuyruktan bir istek alır.', 'MQTT aracısı uygulamanın içindedir: `setServer` çağrılmalıdır ama hangi sunucu adını yazarsan yaz aynı aracıya bağlanırsın. **Wi-Fi → MQTT** sekmesinden mesaj yayınlayabilir ve geçen mesajları izleyebilirsin.', 'Simülatörde bir kart kendi yayınladığı mesajı geri almaz. Gerçek bir aracı, aynı konuya aboneysen kendi mesajını da sana iletir.', 'Sinyal zayıflığı, kopmalar, şifreli bağlantı (HTTPS/TLS), MQTT kullanıcı adı-şifresi ve teslim güvencesi seviyeleri (QoS) **modellenmez**.'] },
  { recap: ['`WiFi.begin(ağ, şifre)` bağlantıyı başlatır; `WL_CONNECTED` olunca kartın bir IP adresi vardır.', 'Tarayıcı istemci, kart sunucudur: istek gelir, işleyici çalışır, `server.send` yanıtı gönderir.', 'Adres = sunucu (IP) + port + yol + sorgu; her yol `server.on` ile bir fonksiyona bağlanır.', '`loop()` içinde `server.handleClient()` çağrılmazsa hiçbir istek işlenmez; uzun `delay` sunucuyu kilitler.', 'Yanıt kodları: 200 tamam, 404 yol yok, 500 sunucu hatası.', 'MQTT’de cihazlar aracıya bağlanır; konuya yayınlanır, filtreyle abone olunur (+ bir seviye, # geri kalan her şey).'] },
  { check: [{ q: 'Tarayıcıya `http://192.168.4.10/durum` yazdın ama kartta yalnız `/` ve `/ac` yolları bağlı. Ne görürsün?', a: '404 (bulunamadı) yanıtı. `server.on("/durum", …)` ile bir işleyici bağlaman ya da `onNotFound` ile genel bir yanıt tanımlaman gerekir.' }, { q: 'Seri portta noktalar hiç durmuyor, IP adresi yazılmıyor. En olası neden?', a: 'Ağ adı ya da şifre yanlış; `WiFi.status()` hiç `WL_CONNECTED` olmuyor ve bekleme döngüsü bitmiyor.' }, { q: `\`ev/#\` filtresi \`bahce/sicaklik\` konusunu yakalar mı?`, a: `Hayır. \`#\` yalnız kendinden önceki seviyeler tutuyorsa geri kalanı kapsar; burada ilk seviye ev değil bahce. Her şeyi yakalamak için tek başına \`#\` kullanılır.` }, { q: 'Sıcaklığı 20 farklı ekranda göstermek istiyorsun. HTTP yerine MQTT kullanmanın üstünlüğü ne?', a: 'HTTP’de 20 ekranın her biri kartı sürekli yoklamalıdır; kart 20 isteğe cevap verir. MQTT’de kart tek bir yayın yapar, aracı mesajı 20 aboneye dağıtır ve ekranlar yalnız yeni değer geldiğinde uyanır.' }, { q: 'İşleyicin LED’i yakıyor ama tarayıcı “yanıt gelmedi” diyor. Neyi unutmuşsundur?', a: '`server.send(…)` çağrısını. İşleyici çalışmış (LED yanmış) ama tarayıcıya gönderilecek bir yanıt hazırlamamış.' }] },
];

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
    theory: TH_UART,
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
    theory: TH_I2C,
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
    theory: TH_SPI,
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
    theory: TH_SD,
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
    theory: TH_RF,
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
    theory: TH_WIFI,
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
