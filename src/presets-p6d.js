// Proje partisi p6d: 'Modüller', 'Modüller 2', 'IoT ve güç' ve 'Yeni parçalarla' gruplarına beşer yeni proje.
// Yeni r5 parçalarını (BME280, SHT31, MAX30102, AS5600, ST7735, SH1106, Nokia 5110, A4988 + NEMA17, DFPlayer,
// Ra-02 LoRa, MAX485, CN3791, BMS, XL6009, MCB / RCD / kontaktör / termik / zaman rölesi, 4N35, UJT) tanıtır.
import { table } from './presets-extra.js';

// ---------------------------------------------------------------- yardımcılar

/** Kart pini → 220 Ω → LED → GND */
function ledOn(add, W, b, pin, color, pos, gnd = 'GND') {
  const r = add('resistor', { resistance: 220 }, pos);
  const led = add('led', { color }, { x: pos.x + 3, z: pos.z });
  W(b, pin, r, 0, 'orange');
  W(r, 1, led, 'Anot', 'orange');
  W(led, 'Katot', b, gnd, 'black');
  return led;
}

/** I2C modülü: besleme pini + GND + SDA/SCL (Uno: A4/A5, ESP32: D21/D22) */
function i2cMod(W, b, m, vcc, mv = 'VCC', sda = 'A4', scl = 'A5') {
  W(b, vcc, m, mv, 'red');
  W(b, 'GND', m, 'GND', 'black');
  W(b, sda, m, 'SDA', 'blue');
  W(b, scl, m, 'SCL', 'yellow');
}

// ---------------------------------------------------------------- kodlar

const CODE = {
  bmeLcd: `// BME280 (I2C 0x76, 3,3 V) + 16x2 I2C LCD (0x27): sıcaklık, nem, basınç ve yükseklik
#include <Wire.h>
#include <Adafruit_BME280.h>
#include <LiquidCrystal_I2C.h>
Adafruit_BME280 bme;
LiquidCrystal_I2C lcd(0x27, 16, 2);

void setup() {
  Serial.begin(9600);
  lcd.init();
  lcd.backlight();
  if (!bme.begin(0x76)) {  // SDO boşta: 0x76
    lcd.print("BME280 yok!");
    Serial.println("BME280 bulunamadi");
    while (1);
  }
}

void loop() {
  float t = bme.readTemperature();
  float h = bme.readHumidity();
  float p = bme.readPressure() / 100.0;   // Pa -> hPa
  float yuk = bme.readAltitude(1013.25);  // deniz seviyesi basıncına göre
  lcd.setCursor(0, 0);
  lcd.print(t, 1);
  lcd.print(" C  %");
  lcd.print((int)h);
  lcd.print("   ");
  lcd.setCursor(0, 1);
  lcd.print((int)(p + 0.5));
  lcd.print(" hPa ");
  lcd.print((int)(yuk + 0.5));
  lcd.print(" m   ");
  Serial.print("T=");
  Serial.print(t, 1);
  Serial.print(" H=");
  Serial.print((int)h);
  Serial.print(" P=");
  Serial.print(p, 1);
  Serial.print(" h=");
  Serial.println((int)(yuk + 0.5));
  delay(1000);
}
`,
  stepper: `// A4988 + NEMA17: AccelStepper ile ivmeli ileri-geri tam tur (200 tam adım = 360°)
// STEP -> 3, DIR -> 4; RST ile SLP köprülü; MS1-MS3 boşta = tam adım
#include <AccelStepper.h>
AccelStepper motor(AccelStepper::DRIVER, 3, 4);

void setup() {
  Serial.begin(9600);
  motor.setMaxSpeed(400);      // adım/s
  motor.setAcceleration(800);  // adım/s²
  motor.moveTo(200);
}

void loop() {
  if (motor.distanceToGo() == 0) {
    Serial.print("Konum: ");
    Serial.println(motor.currentPosition());
    motor.moveTo(motor.currentPosition() == 200 ? 0 : 200);
  }
  motor.run();
}
`,
  as5600Servo: `// AS5600 manyetik açı sensörü (I2C) mıknatısın açısını 12 bit okur; servo yarı açıyla izler
#include <Wire.h>
#include <AS5600.h>
#include <Servo.h>
AS5600 enc;
Servo servo;

void setup() {
  Serial.begin(9600);
  Wire.begin();
  enc.begin();
  servo.attach(9);
  if (!enc.isConnected()) Serial.println("AS5600 yok");
}

void loop() {
  int ham = enc.readAngle();                  // 0..4095
  float aci = ham * AS5600_RAW_TO_DEGREES;    // 0..360°
  int hedef = (int)(aci / 2 + 0.5);           // servo 0..180°
  servo.write(hedef);
  Serial.print("Aci: ");
  Serial.print(aci, 1);
  Serial.print("  Servo: ");
  Serial.println(hedef);
  if (enc.magnetTooWeak()) Serial.println("Miknatis zayif!");
  delay(200);
}
`,
  dfplayer: `// DFPlayer Mini MP3 çalar: buton (2) sonraki parça, BUSY (4) çalarken LOW -> LED (7)
// SD kartta 0001.mp3, 0002.mp3 ... dosyaları (gerçek devrede RX hattına 1 kΩ seri direnç takılır)
#include <SoftwareSerial.h>
#include <DFRobotDFPlayerMini.h>
SoftwareSerial ss(10, 11);  // RX, TX
DFRobotDFPlayerMini mp3;
int parca = 1;

void setup() {
  Serial.begin(9600);
  pinMode(2, INPUT_PULLUP);
  pinMode(4, INPUT);
  pinMode(7, OUTPUT);
  ss.begin(9600);
  if (!mp3.begin(ss)) {
    Serial.println("DFPlayer yok");
    while (1);
  }
  mp3.volume(20);  // 0..30
  mp3.play(parca);
  Serial.print("Caliyor: ");
  Serial.println(parca);
}

void loop() {
  digitalWrite(7, digitalRead(4) == LOW);  // çalarken LED yanar
  if (digitalRead(2) == LOW) {
    parca++;
    if (parca > 5) parca = 1;
    mp3.play(parca);
    Serial.print("Caliyor: ");
    Serial.println(parca);
    delay(300);
  }
}
`,
  tftSht: `// SHT31 (I2C 0x44) + 1,8" ST7735 TFT (SPI): renkli termometre
// TFT: CS 10, A0(DC) 9, RESET 8, SDA 11, SCK 13
#include <Wire.h>
#include <Adafruit_SHT31.h>
#include <Adafruit_GFX.h>
#include <Adafruit_ST7735.h>
Adafruit_SHT31 sht = Adafruit_SHT31();
Adafruit_ST7735 tft = Adafruit_ST7735(10, 9, 8);

void setup() {
  Serial.begin(9600);
  tft.initR(INITR_BLACKTAB);
  tft.setRotation(1);
  tft.fillScreen(ST77XX_BLACK);
  if (!sht.begin(0x44)) {
    tft.setTextColor(ST77XX_RED);
    tft.print("SHT31 yok");
    while (1);
  }
}

void loop() {
  float t = sht.readTemperature();
  float h = sht.readHumidity();
  uint16_t renk = t > 30 ? ST77XX_RED : (t < 18 ? ST77XX_BLUE : ST77XX_GREEN);
  tft.fillScreen(ST77XX_BLACK);
  tft.setTextSize(1);
  tft.setTextColor(ST77XX_WHITE);
  tft.setCursor(4, 4);
  tft.print("Sicaklik");
  tft.setTextSize(3);
  tft.setTextColor(renk);
  tft.setCursor(4, 20);
  tft.print(t, 1);
  tft.print(" C");
  tft.setTextSize(2);
  tft.setTextColor(ST77XX_CYAN);
  tft.setCursor(4, 70);
  tft.print("Nem %");
  tft.print((int)h);
  tft.fillRect(4, 100, (int)(h * 1.5), 12, ST77XX_CYAN);
  Serial.print(t, 1);
  Serial.print(" C  %");
  Serial.println((int)h);
  delay(1000);
}
`,
  pulseOx: `// MAX30102 nabız sensörü + SH1106 1,3" OLED (ikisi de I2C)
// Parmak varken IR > 50000; IR tepeleri arasındaki süreden nabız (BPM) hesaplanır
#include <Wire.h>
#include "MAX30105.h"
#include <Adafruit_SH110X.h>
MAX30105 sensor;
Adafruit_SH1106G oled = Adafruit_SH1106G(128, 64, &Wire, -1);
long onceki = 0;
bool artiyor = false;
long tepe = 0;
int bpm = 0;

void ekran(const char* satir) {
  oled.clearDisplay();
  oled.setTextSize(1);
  oled.setCursor(0, 0);
  oled.println("Nabiz olcer");
  oled.setTextSize(2);
  oled.setCursor(0, 24);
  oled.println(satir);
  oled.display();
}

void setup() {
  Serial.begin(115200);
  oled.begin(0x3C, true);
  oled.setTextColor(SH110X_WHITE);
  if (!sensor.begin(Wire, I2C_SPEED_FAST)) {
    ekran("Sensor yok");
    while (1);
  }
  sensor.setup();
  ekran("Parmak koy");
}

void loop() {
  long ir = sensor.getIR();
  if (ir < 50000) {
    tepe = 0;
  } else if (ir < onceki && artiyor) {  // tepe noktası geçildi
    long t = millis();
    if (tepe > 0 && t - tepe > 300) {
      bpm = 60000 / (t - tepe);
      Serial.print("BPM: ");
      Serial.println(bpm);
      String s = String(bpm) + " BPM";
      ekran(s.c_str());
    }
    if (tepe == 0 || t - tepe > 300) tepe = t;
  }
  artiyor = ir > onceki;
  onceki = ir;
}
`,
  nokiaAht: `// AHT20 (I2C) + Nokia 5110 (PCD8544, yazılım SPI): sıcaklık ve nem göstergesi
// Nokia: CLK 7, DIN 6, DC 5, CE 4, RST 3 — 3,3 V ile beslenir
#include <Wire.h>
#include <Adafruit_AHTX0.h>
#include <Adafruit_PCD8544.h>
Adafruit_AHTX0 aht;
Adafruit_PCD8544 lcd = Adafruit_PCD8544(7, 6, 5, 4, 3);

void setup() {
  Serial.begin(9600);
  lcd.begin();
  lcd.setContrast(55);
  lcd.clearDisplay();
  if (!aht.begin()) {
    lcd.print("AHT20 yok");
    lcd.display();
    while (1);
  }
}

void loop() {
  sensors_event_t nem, sicak;
  aht.getEvent(&nem, &sicak);
  float t = sicak.temperature;
  float h = nem.relative_humidity;
  lcd.clearDisplay();
  lcd.setTextColor(BLACK);
  lcd.setTextSize(1);
  lcd.setCursor(0, 0);
  lcd.print("Sicaklik");
  lcd.setCursor(0, 10);
  lcd.print(t, 1);
  lcd.print(" C");
  lcd.setCursor(0, 24);
  lcd.print("Nem %");
  lcd.print((int)h);
  lcd.drawRect(0, 36, 84, 10, BLACK);
  lcd.fillRect(0, 36, (int)(h * 0.84), 10, BLACK);
  lcd.display();
  Serial.print(t, 1);
  Serial.print(" C  %");
  Serial.println((int)h);
  delay(1000);
}
`,
  n20Rpm: `// DRV8833 + N20 enkoderli motor: AIN1 HIGH / AIN2 LOW ile ileri sür, enkoder darbelerinden devir hesapla
// Enkoder: 7 darbe/tur (motor mili) x 1:100 dişli = 700 darbe / çıkış turu
volatile long darbe = 0;
void sayac() { darbe++; }

void setup() {
  Serial.begin(9600);
  pinMode(5, OUTPUT);  // AIN1 (PWM)
  pinMode(6, OUTPUT);  // AIN2
  attachInterrupt(digitalPinToInterrupt(2), sayac, RISING);
  digitalWrite(5, HIGH);  // ileri
  digitalWrite(6, LOW);
}

void loop() {
  delay(500);
  noInterrupts();
  long n = darbe;
  darbe = 0;
  interrupts();
  long rpm = n * 120 / 700;  // 0,5 s'deki darbe -> dev/dk
  Serial.print("Devir: ");
  Serial.print(rpm);
  Serial.println(" dev/dk");
}
`,
  apdsGesture: `// APDS-9960 el hareketi: sola -> sol LED (5), sağa -> sağ LED (7), yukarı/aşağı -> orta LED (6)
#include <Wire.h>
#include "Adafruit_APDS9960.h"
Adafruit_APDS9960 apds;

void goster(int pin) {
  digitalWrite(5, pin == 5);
  digitalWrite(6, pin == 6);
  digitalWrite(7, pin == 7);
}

void setup() {
  Serial.begin(115200);
  pinMode(5, OUTPUT);
  pinMode(6, OUTPUT);
  pinMode(7, OUTPUT);
  if (!apds.begin()) {
    Serial.println("APDS-9960 yok");
    while (1);
  }
  apds.enableProximity(true);
  apds.enableGesture(true);
}

void loop() {
  uint8_t g = apds.readGesture();
  if (g == APDS9960_LEFT) { goster(5); Serial.println("Sol"); }
  if (g == APDS9960_RIGHT) { goster(7); Serial.println("Sag"); }
  if (g == APDS9960_UP || g == APDS9960_DOWN) { goster(6); Serial.println("Yukari/Asagi"); }
  delay(50);
}
`,
  mq3: `// MQ-3 alkol buharı göstergesi: AO -> A0; yeşil (5) temiz, sarı (6) az, kırmızı (7) + buzzer (8) çok
// Not: eğitim amaçlıdır, gerçek alkolmetre değildir.
void setup() {
  Serial.begin(9600);
  pinMode(5, OUTPUT);
  pinMode(6, OUTPUT);
  pinMode(7, OUTPUT);
  pinMode(8, OUTPUT);
}

void loop() {
  int v = analogRead(A0);
  bool cok = v > 450;
  bool az = v > 250 && !cok;
  digitalWrite(5, !az && !cok);
  digitalWrite(6, az);
  digitalWrite(7, cok);
  if (cok) tone(8, 1500); else noTone(8);
  Serial.print("MQ-3: ");
  Serial.print(v);
  Serial.println(cok ? "  COK" : (az ? "  AZ" : "  TEMIZ"));
  delay(250);
}
`,
  espMqtt: `// ESP32 + BME280: Wi-Fi'ye bağlan, ölçümleri 2 sn'de bir MQTT ile yayınla (ev/sicaklik, ev/nem)
// "ev/led" konusuna "ac"/"kapa" gelirse GPIO 2'deki LED değişir. BME280: SDA 21, SCL 22, 3,3 V
#include <WiFi.h>
#include <PubSubClient.h>
#include <Wire.h>
#include <Adafruit_BME280.h>
WiFiClient istemci;
PubSubClient mqtt(istemci);
Adafruit_BME280 bme;
unsigned long son = 0;

void geldi(char* konu, byte* yuk, unsigned int n) {
  String s = "";
  for (int i = 0; i < n; i++) s += (char)yuk[i];
  Serial.println(String(konu) + " <- " + s);
  if (s == "ac") digitalWrite(2, HIGH);
  if (s == "kapa") digitalWrite(2, LOW);
}

void setup() {
  pinMode(2, OUTPUT);
  Serial.begin(115200);
  if (!bme.begin(0x76)) Serial.println("BME280 yok");
  WiFi.begin("Arcyra-WiFi", "arcyra123");
  while (WiFi.status() != WL_CONNECTED) delay(200);
  Serial.print("IP: ");
  Serial.println(WiFi.localIP());
  mqtt.setServer("broker.arcyra.local", 1883);
  mqtt.setCallback(geldi);
  while (!mqtt.connect("hava-istasyonu")) delay(500);
  mqtt.subscribe("ev/led");
}

void loop() {
  mqtt.loop();
  if (millis() - son > 2000) {
    son = millis();
    String t = String(bme.readTemperature(), 1);
    String h = String((int)bme.readHumidity());
    mqtt.publish("ev/sicaklik", t);
    mqtt.publish("ev/nem", h);
    Serial.println("Yayin: " + t + " C, %" + h);
  }
}
`,
  loraTx: `// LoRa verici (Ra-02 / SX1278, 433 MHz): potansiyometre değerini 2 sn'de bir paket olarak gönder
// NSS 10, MOSI 11, MISO 12, SCK 13, RST 9, DIO0 2 — modül yalnızca 3,3 V!
#include <SPI.h>
#include <LoRa.h>
int n = 0;

void setup() {
  Serial.begin(9600);
  LoRa.setPins(10, 9, 2);
  if (!LoRa.begin(433E6)) {
    Serial.println("LoRa yok");
    while (1);
  }
  LoRa.setSpreadingFactor(9);  // menzil için SF9
  Serial.println("Verici hazir");
  delay(500);  // alıcı da hazır olsun
}

void loop() {
  int v = analogRead(A0);
  LoRa.beginPacket();
  LoRa.print("#");
  LoRa.print(n++);
  LoRa.print(" seviye=");
  LoRa.print(v);
  LoRa.endPacket();
  Serial.print("Gonderildi: ");
  Serial.println(v);
  delay(2000);
}
`,
  loraRx: `// LoRa alıcı: gelen paketi ve sinyal gücünü (RSSI) seri porta yaz, eşik aşılınca LED (7)
#include <SPI.h>
#include <LoRa.h>

void setup() {
  Serial.begin(9600);
  pinMode(7, OUTPUT);
  LoRa.setPins(10, 9, 2);
  if (!LoRa.begin(433E6)) {
    Serial.println("LoRa yok");
    while (1);
  }
  LoRa.setSpreadingFactor(9);
}

void loop() {
  int n = LoRa.parsePacket();
  if (n) {
    String s = "";
    while (LoRa.available()) s += (char)LoRa.read();
    Serial.print(s);
    Serial.print("  RSSI ");
    Serial.println(LoRa.packetRssi());
    int v = s.substring(s.indexOf('=') + 1).toInt();
    digitalWrite(7, v > 500);
  }
}
`,
  rsMaster: `// RS-485 ana kart: butona (5) her basışta uzak röleye AC / KAPA komutu gönder
// MAX485: RO -> 2, DI -> 3, DE+RE -> 4 (HIGH = gönder, LOW = dinle)
#include <SoftwareSerial.h>
SoftwareSerial rs(2, 3);
bool acik = false;

void setup() {
  Serial.begin(9600);
  pinMode(5, INPUT_PULLUP);
  pinMode(4, OUTPUT);
  digitalWrite(4, HIGH);  // yalnız gönderen
  rs.begin(9600);
}

void loop() {
  if (digitalRead(5) == LOW) {
    acik = !acik;
    rs.println(acik ? "ROLE AC" : "ROLE KAPA");
    Serial.println(acik ? "Gonderildi: AC" : "Gonderildi: KAPA");
    delay(400);
  }
}
`,
  rsSlave: `// RS-485 uzak kart: komutu dinle, röle modülünü (7, LOW tetikli) sür
#include <SoftwareSerial.h>
SoftwareSerial rs(2, 3);

void setup() {
  Serial.begin(9600);
  pinMode(4, OUTPUT);
  digitalWrite(4, LOW);  // yalnız dinleyen
  pinMode(7, OUTPUT);
  digitalWrite(7, HIGH);  // röle kapalı
  rs.begin(9600);
}

void loop() {
  if (rs.available()) {
    String s = rs.readStringUntil('\\n');
    s.trim();
    Serial.print("Komut: ");
    Serial.println(s);
    if (s == "ROLE AC") digitalWrite(7, LOW);
    if (s == "ROLE KAPA") digitalWrite(7, HIGH);
  }
}
`,
};

// ================================================================ Modüller

function bmeLcd() {
  const { c, b, add, W } = table('uno', CODE.bmeLcd);
  const bme = add('bme280', { temp: 21.5, hum: 55, pressure: 1005 }, { x: 9, z: 9 });
  const lcd = add('lcd', {}, { x: 0, z: 11 });
  i2cMod(W, b, bme, '3V3');
  i2cMod(W, b, lcd, '5V');
  return c;
}

function stepperA4988() {
  const { c, b, add, W } = table('uno', CODE.stepper, { x: -8, z: 0 });
  const d = add('a4988', {}, { x: 6, z: -9 });
  const mot = add('nema17', {}, { x: 15, z: -9 });
  const ps = add('dcsupply', { voltage: 12 }, { x: 8, z: 4 });
  W(b, '3', d, 'STEP', 'yellow');
  W(b, '4', d, 'DIR', 'green');
  W(b, '5V', d, 'VDD', 'red');
  W(b, 'GND', d, 'GND2', 'black');
  W(d, 'RST', d, 'SLP', 'white');
  W(ps, '+', d, 'VMOT', 'red');
  W(ps, '−', d, 'GND', 'black');
  W(ps, '−', b, 'GND', 'black');
  W(d, '1A', mot, 'A+', 'red');
  W(d, '1B', mot, 'A−', 'blue');
  W(d, '2A', mot, 'B+', 'green');
  W(d, '2B', mot, 'B−', 'black');
  return c;
}

function as5600Servo() {
  const { c, b, add, W } = table('uno', CODE.as5600Servo);
  const enc = add('as5600', { angle: 120 }, { x: 9, z: 9 });
  const sv = add('servo', {}, { x: 9, z: -9 });
  i2cMod(W, b, enc, '5V');
  W(b, '5V', sv, '5V', 'red');
  W(b, 'GND', sv, 'GND', 'black');
  W(b, '9', sv, 'SİNYAL', 'orange');
  return c;
}

function dfPlayer() {
  const { c, b, add, W } = table('uno', CODE.dfplayer);
  const mp = add('dfplayer', { tracks: 5, length: 20 }, { x: 8, z: -9 });
  const sp = add('speaker', {}, { x: 16, z: -9 });
  const btn = add('button', {}, { x: -6, z: 10 });
  W(b, '5V', mp, 'VCC', 'red');
  W(b, 'GND', mp, 'GND', 'black');
  W(b, '11', mp, 'RX', 'yellow');
  W(b, '10', mp, 'TX', 'green');
  W(b, '4', mp, 'BUSY', 'purple');
  W(mp, 'SPK_1', sp, '+', 'red');
  W(mp, 'SPK_2', sp, '−', 'black');
  W(b, '2', btn, 0, 'blue');
  W(btn, 1, b, 'GND', 'black');
  ledOn(add, W, b, '7', 'green', { x: 2, z: 10 });
  return c;
}

function tftSht() {
  const { c, b, add, W } = table('uno', CODE.tftSht);
  const tft = add('st7735', {}, { x: 9, z: -10 });
  const sht = add('sht31', { temp: 23.4, hum: 48 }, { x: 9, z: 10 });
  for (const [pin, n, col] of [
    ['5V', 'VCC', 'red'],
    ['GND', 'GND', 'black'],
    ['10', 'CS', 'yellow'],
    ['8', 'RESET', 'white'],
    ['9', 'A0', 'green'],
    ['11', 'SDA', 'blue'],
    ['13', 'SCK', 'orange'],
    ['3V3', 'LED', 'purple'],
  ])
    W(b, pin, tft, n, col);
  i2cMod(W, b, sht, '5V', 'VIN');
  return c;
}

// ================================================================ Modüller 2

function pulseOx() {
  const { c, b, add, W } = table('uno', CODE.pulseOx);
  const ps = add('max30102', { finger: true, bpm: 72, spo2: 98 }, { x: 9, z: 10 });
  const o = add('sh1106', {}, { x: 0, z: 11 });
  i2cMod(W, b, ps, '5V', 'VIN');
  i2cMod(W, b, o, '5V');
  return c;
}

function nokiaAht() {
  const { c, b, add, W } = table('uno', CODE.nokiaAht);
  const lcd = add('nokia5110', {}, { x: 6, z: -11 });
  const aht = add('aht20', { temp: 26.2, hum: 41 }, { x: 9, z: 10 });
  for (const [pin, n, col] of [
    ['3V3', 'VCC', 'red'],
    ['GND', 'GND', 'black'],
    ['7', 'CLK', 'orange'],
    ['6', 'DIN', 'blue'],
    ['5', 'DC', 'green'],
    ['4', 'CE', 'yellow'],
    ['3', 'RST', 'white'],
  ])
    W(b, pin, lcd, n, col);
  i2cMod(W, b, aht, '5V', 'VIN');
  return c;
}

function n20Rpm() {
  const { c, b, add, W } = table('uno', CODE.n20Rpm);
  const d = add('drv8833', {}, { x: 7, z: -9 });
  const m = add('n20enc', {}, { x: 16, z: -4 });
  const bat = add('battery', { voltage: 6, internalR: 0.05 }, { x: 16, z: 8 }, 1);
  W(bat, '+', d, 'VCC', 'red');
  W(bat, '−', d, 'GND', 'black');
  W(bat, '−', b, 'GND', 'black');
  W(b, '5', d, 'AIN1', 'yellow');
  W(b, '6', d, 'AIN2', 'green');
  W(d, 'AO1', m, 'M1', 'red');
  W(d, 'AO2', m, 'M2', 'black');
  W(b, '5V', m, 'VCC', 'red');
  W(b, 'GND', m, 'GND', 'black');
  W(b, '2', m, 'C1', 'blue');
  W(b, '3', m, 'C2', 'purple');
  return c;
}

function apdsGesture() {
  const { c, b, add, W } = table('uno', CODE.apdsGesture);
  const s = add('apds9960', { proximity: 120, gesture: 'left', color: 'white' }, { x: 9, z: 10 });
  i2cMod(W, b, s, '3V3');
  ledOn(add, W, b, '5', 'red', { x: -10, z: -10 });
  ledOn(add, W, b, '6', 'yellow', { x: -4, z: -10 });
  ledOn(add, W, b, '7', 'green', { x: 2, z: -10 });
  return c;
}

function mq3Alarm() {
  const { c, b, add, W } = table('uno', CODE.mq3);
  const mq = add('mq3', { alcohol: 0.1 }, { x: -6, z: 10 });
  W(b, '5V', mq, 'VCC', 'red');
  W(b, 'GND', mq, 'GND', 'black');
  W(b, 'A0', mq, 'AO', 'green');
  ledOn(add, W, b, '5', 'green', { x: -10, z: -10 });
  ledOn(add, W, b, '6', 'yellow', { x: -4, z: -10 });
  ledOn(add, W, b, '7', 'red', { x: 2, z: -10 });
  const bz = add('buzzer', {}, { x: 6, z: 10 });
  W(b, '8', bz, '+', 'orange');
  W(bz, '−', b, 'GND', 'black');
  return c;
}

// ================================================================ IoT ve güç

function espMqttBme() {
  const { c, b, add, W } = table('esp32', CODE.espMqtt);
  const bme = add('bme280', { temp: 24.3, hum: 52, pressure: 1011 }, { x: 10, z: 9 });
  i2cMod(W, b, bme, '3V3', 'VCC', 'D21', 'D22');
  ledOn(add, W, b, 'D2', 'red', { x: -10, z: 9 });
  return c;
}

function loraLink() {
  const { c, b, add, W } = table('uno', CODE.loraTx, { x: -14, z: 0 });
  const rx = add('uno', { code: CODE.loraRx }, { x: 14, z: 0 });
  const m1 = add('sx1278', { dist: 1500 }, { x: -12, z: -11 });
  const m2 = add('sx1278', { dist: 1500 }, { x: 12, z: -11 });
  for (const [u, m] of [
    [b, m1],
    [rx, m2],
  ]) {
    W(u, '10', m, 'NSS', 'yellow');
    W(u, '11', m, 'MOSI', 'blue');
    W(u, '12', m, 'MISO', 'green');
    W(u, '13', m, 'SCK', 'orange');
    W(u, '9', m, 'RST', 'white');
    W(u, '2', m, 'DIO0', 'purple');
    W(u, '3V3', m, '3.3V', 'red');
    W(u, 'GND', m, 'GND', 'black');
  }
  const pot = add('potentiometer', { resistance: 10000, position: 70 }, { x: -12, z: 11 });
  W(b, 'GND', pot, 0, 'black');
  W(b, '5V', pot, 2, 'red');
  W(b, 'A0', pot, 1, 'green');
  ledOn(add, W, rx, '7', 'red', { x: 10, z: 11 });
  return c;
}

function rs485Relay() {
  const { c, b, add, W } = table('uno', CODE.rsMaster, { x: -15, z: 0 });
  const sl = add('uno', { code: CODE.rsSlave }, { x: 15, z: 0 });
  const m1 = add('max485', {}, { x: -5, z: -10 });
  const m2 = add('max485', {}, { x: 5, z: -10 });
  for (const [u, m] of [
    [b, m1],
    [sl, m2],
  ]) {
    W(u, '2', m, 'RO', 'green');
    W(u, '3', m, 'DI', 'yellow');
    W(u, '4', m, 'DE', 'orange');
    W(u, '4', m, 'RE', 'orange');
    W(u, '5V', m, 'VCC', 'red');
    W(u, 'GND', m, 'GND', 'black');
  }
  W(m1, 'A', m2, 'A', 'green');
  W(m1, 'B', m2, 'B', 'blue');
  const btn = add('button', {}, { x: -15, z: 11 });
  W(b, '5', btn, 0, 'blue');
  W(btn, 1, b, 'GND', 'black');
  const rl = add('relaymod', { trigger: 'low' }, { x: 15, z: 11 });
  W(sl, '7', rl, 'IN', 'yellow');
  W(sl, '5V', rl, 'VCC', 'red');
  W(sl, 'GND', rl, 'GND', 'black');
  const ps = add('dcsupply', { voltage: 12 }, { x: 24, z: 4 });
  const lamp = add('lamp', { resistance: 48, ratedPower: 3 }, { x: 24, z: 12 });
  W(ps, '+', rl, 'COM', 'red');
  W(rl, 'NO', lamp, 0, 'red');
  W(lamp, 1, ps, '−', 'black');
  return c;
}

function solarMppt() {
  const { c, add, W } = table();
  const pv = add('solar', { voc: 12, watts: 5, irradiance: 1000 }, { x: -12, z: 0 }, 1);
  const ch = add('cn3791', { vmppt: 9, icc: 2 }, { x: -2, z: 0 });
  const am = add('ammeter', {}, { x: 6, z: -5 });
  const bat = add('battery', { voltage: 3.7, internalR: 0.05, model: 'custom' }, { x: 12, z: 0 }, 1);
  const vm = add('voltmeter', {}, { x: -8, z: 7 });
  W(pv, '+', ch, 'PV+', 'red');
  W(pv, '−', ch, 'PV−', 'black');
  W(ch, 'BAT+', am, '+', 'red');
  W(am, '−', bat, '+', 'red');
  W(bat, '−', ch, 'BAT−', 'black');
  W(pv, '+', vm, '+', 'orange');
  W(vm, '−', pv, '−', 'black');
  return c;
}

function bmsBoost() {
  const { c, add, W } = table();
  const c1 = add('battery', { voltage: 3.7, internalR: 0.05 }, { x: -14, z: -4 }, 1);
  const c2 = add('battery', { voltage: 3.7, internalR: 0.05 }, { x: -14, z: 4 }, 1);
  const bms = add('bms', { cells: 2, iocp: 10 }, { x: -6, z: 0 });
  const boost = add('xl6009', { vout: 12 }, { x: 3, z: 0 });
  const pv = add('panelvolt', {}, { x: 10, z: -7 });
  const fan = add('fan', {}, { x: 13, z: 3 });
  W(c1, '−', bms, 'B−', 'black');
  W(c1, '+', bms, 'BM', 'blue');
  W(c2, '−', bms, 'BM', 'blue');
  W(c2, '+', bms, 'B+', 'red');
  W(bms, 'P+', boost, 'IN+', 'red');
  W(bms, 'P−', boost, 'IN−', 'black');
  W(boost, 'OUT+', fan, '+', 'red');
  W(fan, '−', boost, 'OUT−', 'black');
  W(boost, 'OUT+', pv, 'V+', 'red');
  W(boost, 'OUT+', pv, 'ÖLÇ', 'yellow');
  W(pv, 'GND', boost, 'OUT−', 'black');
  return c;
}

// ================================================================ Yeni parçalarla

/** Start/stop + mühürleme: start (NO) basılınca bobin çeker, 13–14 yardımcı kontağı start’ı köprüler; acil stop ya da termik (95–96) bırakır. */
function motorStarter() {
  const { c, add, W } = table();
  const src = add('acsource', { vrms: 230, freq: 50 }, { x: -16, z: 0 }, 1);
  const mcb = add('mcb', { curve: 'C', rating: 6 }, { x: -10, z: -8 });
  const stop = add('estop', {}, { x: -4, z: 8 });
  const start = add('button', {}, { x: 3, z: 10 });
  const k = add('contactor', { coil: 'ac230' }, { x: 3, z: -2 });
  const ol = add('overload', { range: 'lo', setting: 0.5 }, { x: 11, z: -2 });
  const load = add('e27bulb', { watt: 100 }, { x: 17, z: 4 });
  W(src, 'L', mcb, '1', 'red');
  // kumanda: L → termik 95–96 → stop 11–12 → start ‖ 13–14 → A1, A2 → N
  W(mcb, '2', ol, '95', 'red');
  W(ol, '96', stop, '11', 'red');
  W(stop, '12', start, 0, 'red');
  W(start, 1, k, 'A1', 'red');
  W(stop, '12', k, '13', 'orange');
  W(k, '14', k, 'A1', 'orange');
  W(k, 'A2', src, 'N', 'blue');
  // güç: L → kontaktör L1–T1 → termik L1–T1 → yük → N
  W(mcb, '2', k, 'L1', 'red');
  W(k, 'T1', ol, 'L1', 'red');
  W(ol, 'T1', load, 'L', 'red');
  W(load, 'N', src, 'N', 'blue');
  return c;
}

/** MCB → RCD → lamba; “kaçak” butonu fazı 6,8 kΩ ile toprağa (kaynağın nötrüne) akıtır: ≈ 34 mA kaçak RCD’yi açtırır. */
function rcdTest() {
  const { c, add, W } = table();
  const src = add('acsource', { vrms: 230, freq: 50 }, { x: -16, z: 0 }, 1);
  const mcb = add('mcb', { curve: 'B', rating: 16 }, { x: -9, z: -6 });
  const q = add('rcd', { sens: 0.03, rating: 40 }, { x: -1, z: 0 });
  const lamp = add('e27bulb', { watt: 60 }, { x: 10, z: -4 });
  const btn = add('button', {}, { x: 7, z: 8 });
  const rl = add('resistor', { resistance: 6800, ratedPower: 10 }, { x: 13, z: 8 });
  W(src, 'L', mcb, '1', 'red');
  W(mcb, '2', q, 'L giriş', 'red');
  W(src, 'N', q, 'N giriş', 'blue');
  W(q, 'L çıkış', lamp, 'L', 'red');
  W(lamp, 'N', q, 'N çıkış', 'blue');
  W(q, 'L çıkış', btn, 0, 'red');
  W(btn, 1, rl, 0, 'yellow');
  W(rl, 1, src, 'N', 'green');
  return c;
}

/** Çekmede gecikmeli zaman rölesi: anahtar kapanınca 3 s sonra 15–18 kontağı kapanır ve lamba yanar. */
function timerLamp() {
  const { c, add, W } = table();
  const src = add('acsource', { vrms: 230, freq: 50 }, { x: -14, z: 0 }, 1);
  const sw = add('switch', { closed: true }, { x: -7, z: -6 });
  const tr = add('timerelay', { mode: 'on', delay: 3 }, { x: 1, z: 0 });
  const lamp = add('e27bulb', { watt: 60 }, { x: 10, z: 4 });
  W(src, 'L', sw, 0, 'red');
  W(sw, 1, tr, 'A1', 'red');
  W(tr, 'A2', src, 'N', 'blue');
  W(src, 'L', tr, '15', 'red');
  W(tr, '18', lamp, 'L', 'red');
  W(lamp, 'N', src, 'N', 'blue');
  return c;
}

/** 4N35 optokuplör: 5 V taraftaki buton giriş LED’ini yakar, ışık 12 V taraftaki fototransistörü iletime sokar; iki toprak ayrıdır. */
function optoIsolator() {
  const { c, add, W } = table();
  const b5 = add('battery', { voltage: 5, internalR: 0.1 }, { x: -14, z: 0 }, 1);
  const btn = add('button', {}, { x: -8, z: -6 });
  const rin = add('resistor', { resistance: 330 }, { x: -3, z: -6 });
  const u = add('opto4n35', {}, { x: 2, z: 0 });
  const b12 = add('battery', { voltage: 12, internalR: 0.1 }, { x: 16, z: 0 }, 1);
  const rl = add('resistor', { resistance: 2200 }, { x: 9, z: -6 });
  const led = add('led', { color: 'green' }, { x: 13, z: -6 }, 1);
  W(b5, '+', btn, 0, 'red');
  W(btn, 1, rin, 0, 'red');
  W(rin, 1, u, 'Anot', 'orange');
  W(u, 'Katot', b5, '−', 'black');
  W(b12, '+', led, 'Anot', 'red');
  W(led, 'Katot', rl, 1, 'green');
  W(rl, 0, u, 'Kollektör', 'green');
  W(u, 'Emiter', b12, '−', 'black');
  return c;
}

/** UJT gevşemeli osilatör: C, R üzerinden η·VBB’ye dolunca UJT ateşler ve C’yi B1 direncine vadi gerilimine kadar boşaltır. */
function ujtOsc() {
  const { c, add, W } = table();
  const bat = add('battery', { voltage: 12, internalR: 0.5 }, { x: -14, z: 0 }, 1);
  const r = add('resistor', { resistance: 47000 }, { x: -6, z: -6 });
  const cap = add('electrolytic', { capacitance: 10, ratedVoltage: 25 }, { x: -2, z: 6 }, 1);
  const q = add('ujt', {}, { x: 4, z: 0 });
  const r2 = add('resistor', { resistance: 470 }, { x: 8, z: -6 }, 1);
  const r1 = add('resistor', { resistance: 100 }, { x: 8, z: 6 }, 1);
  const sc = add('scope', { timeDiv: 0.2, vDiv1: 2, vDiv2: 2 }, { x: 15, z: 0 });
  W(bat, '+', r, 0, 'red');
  W(r, 1, q, 'E', 'yellow');
  W(q, 'E', cap, '+', 'yellow');
  W(cap, '−', bat, '−', 'black');
  W(bat, '+', r2, 0, 'red');
  W(r2, 1, q, 'B2', 'orange');
  W(q, 'B1', r1, 0, 'green');
  W(r1, 1, bat, '−', 'black');
  W(cap, '+', sc, 'CH1', 'yellow');
  W(q, 'B1', sc, 'CH2', 'green');
  W(sc, 'GND', bat, '−', 'black');
  return c;
}

// ================================================================ katalog

export const PROJECTS = [
  { group: 'Modüller', name: 'BME280 hava istasyonu (LCD)', build: bmeLcd },
  { group: 'Modüller', name: 'NEMA17 step motor (A4988 + AccelStepper)', build: stepperA4988 },
  { group: 'Modüller', name: 'Manyetik düğmeyle servo (AS5600)', build: as5600Servo },
  { group: 'Modüller', name: 'MP3 çalar (DFPlayer Mini)', build: dfPlayer },
  { group: 'Modüller', name: 'Renkli TFT termometre (ST7735 + SHT31)', build: tftSht },
  { group: 'Modüller 2', name: 'Nabız ölçer (MAX30102 + SH1106)', build: pulseOx },
  { group: 'Modüller 2', name: 'Nokia 5110 nem göstergesi (AHT20)', build: nokiaAht },
  { group: 'Modüller 2', name: 'Enkoderli motor devir ölçer (N20 + DRV8833)', build: n20Rpm },
  { group: 'Modüller 2', name: 'El hareketiyle LED (APDS-9960)', build: apdsGesture },
  { group: 'Modüller 2', name: 'Alkol buharı göstergesi (MQ-3)', build: mq3Alarm },
  { group: 'IoT ve güç', name: 'ESP32 MQTT hava istasyonu (BME280)', build: espMqttBme },
  { group: 'IoT ve güç', name: 'LoRa ile uzak sensör (Ra-02)', build: loraLink },
  { group: 'IoT ve güç', name: 'RS-485 ile uzak röle (MAX485)', build: rs485Relay },
  { group: 'IoT ve güç', name: 'Güneş paneliyle MPPT şarj (CN3791)', build: solarMppt },
  { group: 'IoT ve güç', name: '2S Li-ion paket + BMS + 12 V yükseltici', build: bmsBoost },
  { group: 'Yeni parçalarla', name: 'Kontaktörle motor yol verme (start/stop + termik)', build: motorStarter },
  { group: 'Yeni parçalarla', name: 'Kaçak akım rölesi testi (MCB + RCD)', build: rcdTest },
  { group: 'Yeni parçalarla', name: 'Gecikmeli lamba (zaman rölesi)', build: timerLamp },
  { group: 'Yeni parçalarla', name: 'Optokuplörle yalıtılmış anahtarlama (4N35)', build: optoIsolator },
  { group: 'Yeni parçalarla', name: 'UJT gevşemeli osilatör (2N2646)', build: ujtOsc },
];

export const META = {
  'BME280 hava istasyonu (LCD)': { lvl: 2, lesson: 'l9-i2c', desc: 'BME280 tek I2C hattında LCD ile birlikte sıcaklık, nem ve basıncı ölçer; basınçtan yükseklik hesaplanır (1005 hPa ≈ 69 m).' },
  'NEMA17 step motor (A4988 + AccelStepper)': { lvl: 2, lesson: 'l8-servo', desc: 'A4988 sürücü STEP/DIR ile NEMA17’yi ivmeli sürer: 200 tam adım = 360° (1,8°/adım); motor ileri-geri birer tam tur döner.' },
  'Manyetik düğmeyle servo (AS5600)': { lvl: 2, lesson: 'l9-i2c', desc: 'AS5600 mıknatısın açısını 12 bit (4096 adım) okur; servo açının yarısına döner: 120° → 60°.' },
  'MP3 çalar (DFPlayer Mini)': { lvl: 2, lesson: 'l9-uart', desc: 'DFPlayer Mini seri port komutlarıyla SD karttaki MP3’ü çalıp hoparlörü doğrudan sürer; buton sonraki parçaya geçer, BUSY çalarken LOW olup LED’i yakar.' },
  'Renkli TFT termometre (ST7735 + SHT31)': { lvl: 3, lesson: 'l9-i2c', desc: 'SHT31 sıcaklık ve nemi I2C ile okunur, 1,8" ST7735 TFT’de SPI ile renkli gösterilir: 18 °C altı mavi, 30 °C üstü kırmızı.' },
  'Nabız ölçer (MAX30102 + SH1106)': { lvl: 3, lesson: 'l9-i2c', desc: 'MAX30102’nin IR sinyalindeki tepeler arası süreden nabız hesaplanır (60000 / ms) ve 1,3" SH1106 OLED’de gösterilir.' },
  'Nokia 5110 nem göstergesi (AHT20)': { lvl: 2, lesson: 'l9-i2c', desc: 'AHT20 sıcaklık ve nemi I2C ile verir; 84×48 Nokia 5110 ekranda yazı ve nem çubuğu çizilir (3,3 V besleme).' },
  'Enkoderli motor devir ölçer (N20 + DRV8833)': { lvl: 3, lesson: 'l10-hkopru', desc: 'DRV8833 H köprüsü N20 motoru 6 V ile ileri sürer (≈ 150 dev/dk); enkoder darbeleri kesmeyle sayılır: 700 darbe/tur ile devir = darbe × 120 / 700 (0,5 s’de).' },
  'El hareketiyle LED (APDS-9960)': { lvl: 2, lesson: 'l9-i2c', desc: 'APDS-9960 elin sola, sağa, yukarı ya da aşağı hareketini algılar; her harekete ayrı bir LED yanar.' },
  'Alkol buharı göstergesi (MQ-3)': { lvl: 1, lesson: 'l7-sensor', desc: 'MQ-3’ün analog çıkışı alkol buharıyla yükselir; 250 ve 450 ADC eşikleriyle yeşil, sarı, kırmızı LED ve buzzer uyarısı (eğitim amaçlı, alkolmetre değildir).' },
  'ESP32 MQTT hava istasyonu (BME280)': { lvl: 3, lesson: 'l9-wifi', desc: 'ESP32 Wi-Fi’ye bağlanır, BME280 ölçümlerini 2 s’de bir MQTT ile ev/sicaklik ve ev/nem konularına yayınlar; ev/led konusundan gelen “ac/kapa” LED’i sürer.' },
  'LoRa ile uzak sensör (Ra-02)': { lvl: 3, lesson: 'l9-kablosuz', desc: 'İki Ra-02 (SX1278, 433 MHz) modülü 1,5 km’den SF9 ile potansiyometre değerini taşır; alıcı paketi ve RSSI’yi yazar, değer 500’ü aşınca LED yanar.' },
  'RS-485 ile uzak röle (MAX485)': { lvl: 3, lesson: 'l9-uart', desc: 'İki MAX485 diferansiyel A/B hattıyla haberleşir: ana karttaki butona her basış uzak karttaki röleyi açıp kapatır, röle 12 V lambayı yakar.' },
  'Güneş paneliyle MPPT şarj (CN3791)': { lvl: 2, lesson: 'l10-pil', desc: 'CN3791 panel gerilimini en yüksek güç noktasında (9 V) tutarak 1S Li-ion hücreyi şarj eder; ampermetre şarj akımını (≈ 1,1 A) gösterir.' },
  '2S Li-ion paket + BMS + 12 V yükseltici': { lvl: 2, lesson: 'l19-boost', desc: 'İki seri hücre (7,4 V) BMS koruma kartından geçer, XL6009 yükseltici çıkışı 12 V’a çıkarır; panel voltmetre çıkışı, fan yükü gösterir.' },
  'Kontaktörle motor yol verme (start/stop + termik)': { lvl: 3, desc: 'Start butonu 230 V kontaktör bobinini çeker, 13–14 yardımcı kontağı kendini mühürler; acil stop ya da termik röle (95–96) bobini bırakır. Yük olarak 100 W lamba.' },
  'Kaçak akım rölesi testi (MCB + RCD)': { lvl: 2, lesson: 'l10-koruma', desc: '30 mA RCD faz ve nötr akımlarını karşılaştırır: butonla 6,8 kΩ üzerinden ≈ 34 mA kaçak oluşunca 300 ms içinde iki kutbu da keser.' },
  'Gecikmeli lamba (zaman rölesi)': { lvl: 1, desc: 'Çekmede gecikmeli zaman rölesi beslenince 3 s sayar, sonra 15–18 kontağını kapatıp 60 W lambayı yakar; anahtar açılınca sıfırlanır.' },
  'Optokuplörle yalıtılmış anahtarlama (4N35)': { lvl: 2, desc: '4N35’in içindeki LED ışığıyla fototransistörü sürer: 5 V taraftaki buton, toprağı ayrı 12 V devredeki LED’i elektriksel bağlantı olmadan yakar.' },
  'UJT gevşemeli osilatör (2N2646)': { lvl: 3, desc: '47 kΩ üzerinden dolan 10 µF kondansatör η·VBB + 0,6 V ≈ 7,8 V’a ulaşınca UJT ateşleyip vadi gerilimine (≈ 4 V) boşalır; ilk dolma R·C·ln(1/(1−η)) ≈ 0,5 s, sonraki periyotlar ≈ 0,3 s; osiloskopta testere dişi.' },
};

/** İngilizce ad ve açıklama: [Türkçe ad, İngilizce ad, İngilizce açıklama] */
const EN_LIST = [
  ['BME280 hava istasyonu (LCD)', 'BME280 weather station (LCD)', 'The BME280 measures temperature, humidity and pressure on the same I2C bus as the LCD; altitude is calculated from pressure (1005 hPa ≈ 69 m).'],
  ['NEMA17 step motor (A4988 + AccelStepper)', 'NEMA17 stepper motor (A4988 + AccelStepper)', 'The A4988 driver moves the NEMA17 with acceleration via STEP/DIR: 200 full steps = 360° (1.8°/step); the motor turns one full revolution forward and back.'],
  ['Manyetik düğmeyle servo (AS5600)', 'Magnetic knob servo (AS5600)', 'The AS5600 reads the magnet angle with 12 bits (4096 steps); the servo turns to half that angle: 120° → 60°.'],
  ['MP3 çalar (DFPlayer Mini)', 'MP3 player (DFPlayer Mini)', 'The DFPlayer Mini plays MP3s from the SD card on serial commands and drives the speaker directly; the button skips to the next track, BUSY goes LOW while playing and lights the LED.'],
  ['Renkli TFT termometre (ST7735 + SHT31)', 'Colour TFT thermometer (ST7735 + SHT31)', 'Temperature and humidity are read from the SHT31 over I2C and shown in colour on a 1.8" ST7735 TFT over SPI: blue below 18 °C, red above 30 °C.'],
  ['Nabız ölçer (MAX30102 + SH1106)', 'Pulse meter (MAX30102 + SH1106)', 'Heart rate is calculated from the time between peaks of the MAX30102 IR signal (60000 / ms) and shown on a 1.3" SH1106 OLED.'],
  ['Nokia 5110 nem göstergesi (AHT20)', 'Nokia 5110 humidity display (AHT20)', 'The AHT20 provides temperature and humidity over I2C; text and a humidity bar are drawn on the 84×48 Nokia 5110 screen (3.3 V supply).'],
  ['Enkoderli motor devir ölçer (N20 + DRV8833)', 'Encoder motor tachometer (N20 + DRV8833)', 'The DRV8833 H-bridge drives the N20 motor forward from 6 V (≈ 150 rpm); encoder pulses are counted with an interrupt: with 700 pulses/rev, rpm = pulses × 120 / 700 (per 0.5 s).'],
  ['El hareketiyle LED (APDS-9960)', 'Gesture-controlled LEDs (APDS-9960)', 'The APDS-9960 detects a hand moving left, right, up or down; each gesture lights a different LED.'],
  ['Alkol buharı göstergesi (MQ-3)', 'Alcohol vapour indicator (MQ-3)', 'The MQ-3 analog output rises with alcohol vapour; ADC thresholds of 250 and 450 drive green, yellow and red LEDs and a buzzer warning (educational, not a breathalyser).'],
  ['ESP32 MQTT hava istasyonu (BME280)', 'ESP32 MQTT weather station (BME280)', 'The ESP32 joins Wi-Fi and publishes BME280 readings every 2 s over MQTT to ev/sicaklik and ev/nem; “ac/kapa” messages on ev/led drive the LED.'],
  ['LoRa ile uzak sensör (Ra-02)', 'Remote sensor over LoRa (Ra-02)', 'Two Ra-02 (SX1278, 433 MHz) modules carry a potentiometer value 1.5 km with SF9; the receiver prints the packet and RSSI and lights an LED when the value exceeds 500.'],
  ['RS-485 ile uzak röle (MAX485)', 'Remote relay over RS-485 (MAX485)', 'Two MAX485 modules talk over the differential A/B line: each press of the button on the master toggles the relay on the remote board, which switches a 12 V lamp.'],
  ['Güneş paneliyle MPPT şarj (CN3791)', 'Solar MPPT charging (CN3791)', 'The CN3791 holds the panel at its maximum power point (9 V) while charging a 1S Li-ion cell; the ammeter shows the charge current (≈ 1.1 A).'],
  ['2S Li-ion paket + BMS + 12 V yükseltici', '2S Li-ion pack + BMS + 12 V boost', 'Two cells in series (7.4 V) pass through the BMS protection board and the XL6009 boosts the output to 12 V; a panel voltmeter shows the output and a fan is the load.'],
  ['Kontaktörle motor yol verme (start/stop + termik)', 'Contactor motor starter (start/stop + overload)', 'The start button energises the 230 V contactor coil and the 13–14 auxiliary contact latches it; the emergency stop or the overload relay (95–96) releases the coil. A 100 W lamp is the load.'],
  ['Kaçak akım rölesi testi (MCB + RCD)', 'Residual current device test (MCB + RCD)', 'The 30 mA RCD compares line and neutral currents: when the button creates a ≈ 34 mA leak through 6.8 kΩ, it cuts both poles within 300 ms.'],
  ['Gecikmeli lamba (zaman rölesi)', 'Delayed lamp (timer relay)', 'When powered, the on-delay timer relay counts 3 s, then closes its 15–18 contact and lights the 60 W lamp; opening the switch resets it.'],
  ['Optokuplörle yalıtılmış anahtarlama (4N35)', 'Isolated switching with an optocoupler (4N35)', 'The LED inside the 4N35 drives the phototransistor with light: a button on the 5 V side lights an LED in the 12 V circuit, which has a separate ground, without any electrical connection.'],
  ['UJT gevşemeli osilatör (2N2646)', 'UJT relaxation oscillator (2N2646)', 'A 10 µF capacitor charging through 47 kΩ fires the UJT at η·VBB + 0.6 V ≈ 7.8 V and discharges to the valley voltage (≈ 4 V); the first charge takes R·C·ln(1/(1−η)) ≈ 0.5 s, later periods ≈ 0.3 s; a sawtooth on the oscilloscope.'],
];

/** Proje adları ve açıklamalarının İngilizcesi (i18n-extra.js'e bağlı) */
export const EN = {};
for (const [tr, name, desc] of EN_LIST) {
  EN[tr] = name;
  EN[META[tr].desc] = desc;
}
