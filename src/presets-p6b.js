// Proje partisi p6b: Arduino, Raspberry Pi, ESP32 ve Pico, Arduino oyun ve otomasyon gruplarına
// beşer yeni kodlu kart projesi. Masa kurulumu (breadboard'suz): parçalar masaya konur, uçlar kabloyla bağlanır.
import { table } from './presets-extra.js';

// ---------------------------------------------------------------- kodlar

const CODE = {
  // ------------------------------------------------ Arduino
  barVolt: `// LED bar voltmetre: potansiyometre orta ucu A0'da, 5 LED pin 2-6'da.
// Her LED 1 V'luk bir dilimi gösterir; gerilim seri porta da yazılır.
const int LEDLER[5] = {2, 3, 4, 5, 6};

void setup() {
  Serial.begin(9600);
  for (int i = 0; i < 5; i++) pinMode(LEDLER[i], OUTPUT);
}

void loop() {
  int ham = analogRead(A0);
  float volt = ham * 5.0 / 1023.0;
  int adet = (int)(volt + 0.5);   // en yakın tam volta yuvarla: 0..5 LED
  for (int i = 0; i < 5; i++) digitalWrite(LEDLER[i], i < adet ? HIGH : LOW);
  Serial.print("Gerilim: ");
  Serial.print(volt, 2);
  Serial.print(" V  LED: ");
  Serial.println(adet);
  delay(200);
}
`,
  counter: `// Butonla sayaç: buton pin 2 ile GND arasında (INPUT_PULLUP), LED pin 13'te.
// Basış kenarı (HIGH -> LOW) yakalanır, 30 ms debounce; her 5 basışta LED durum değiştirir.
int sayac = 0;
int onceki = HIGH;
unsigned long sonDegisim = 0;
bool led = false;

void setup() {
  Serial.begin(9600);
  pinMode(2, INPUT_PULLUP);
  pinMode(13, OUTPUT);
  Serial.println("Sayac hazir: butona bas");
}

void loop() {
  int okuma = digitalRead(2);
  if (okuma != onceki && millis() - sonDegisim > 30) {
    sonDegisim = millis();
    if (okuma == LOW) {
      sayac++;
      Serial.print("Sayac: ");
      Serial.println(sayac);
      if (sayac % 5 == 0) {
        led = !led;
        digitalWrite(13, led);
        Serial.println("5'in kati!");
      }
    }
    onceki = okuma;
  }
}
`,
  ntc: `// NTC termometre: 5V - NTC (10 kOhm, B=3950) - A0 - 10 kOhm - GND.
// Bölücüden NTC direnci, Beta denkleminden sıcaklık hesaplanır. 30 C üstünde kırmızı LED (pin 8) yanar.
const float R_SABIT = 10000.0;
const float R25 = 10000.0;
const float BETA = 3950.0;

void setup() {
  Serial.begin(9600);
  pinMode(8, OUTPUT);
}

void loop() {
  int ham = analogRead(A0);
  float r = R_SABIT * (1023.0 / ham - 1.0);
  float tK = 1.0 / (1.0 / 298.15 + log(r / R25) / BETA);
  float tC = tK - 273.15;
  digitalWrite(8, tC > 30 ? HIGH : LOW);
  Serial.print("NTC: ");
  Serial.print(r, 0);
  Serial.print(" ohm  Sicaklik: ");
  Serial.print(tC, 1);
  Serial.println(" C");
  delay(500);
}
`,
  pirAlarm: `// PIR hareket alarmı: PIR OUT -> pin 2, kırmızı LED -> pin 12, buzzer -> pin 8.
// Hareket görülünce alarm 3 sn çalar; her olay sayılır.
int olay = 0;
unsigned long alarmBas = 0;
bool alarm = false;
int onceki = LOW;

void setup() {
  Serial.begin(9600);
  pinMode(2, INPUT);
  pinMode(12, OUTPUT);
  Serial.println("PIR isiniyor... alarm kuruldu");
}

void loop() {
  int h = digitalRead(2);
  if (h == HIGH && onceki == LOW) {
    olay++;
    alarm = true;
    alarmBas = millis();
    Serial.print("Hareket algilandi! Olay: ");
    Serial.println(olay);
  }
  onceki = h;
  if (alarm && millis() - alarmBas > 3000) {
    alarm = false;
    Serial.println("Alarm sustu");
  }
  if (alarm) {
    digitalWrite(12, (millis() / 200) % 2);
    tone(8, 1000);
  } else {
    digitalWrite(12, LOW);
    noTone(8);
  }
  delay(20);
}
`,
  nightLamp: `// Gece lambası: 5V - LDR - A0 - 10 kOhm - GND. Karanlıkta A0 düşer, LED (pin 9) yanar.
// İki eşik (histerezis): 350'nin altında yanar, 450'nin üstünde söner; alacakaranlıkta titremez.
bool yanik = false;

void setup() {
  Serial.begin(9600);
  pinMode(9, OUTPUT);
}

void loop() {
  int isik = analogRead(A0);
  if (!yanik && isik < 350) {
    yanik = true;
    Serial.println("Karanlik - lamba yandi");
  } else if (yanik && isik > 450) {
    yanik = false;
    Serial.println("Aydinlik - lamba sondu");
  }
  digitalWrite(9, yanik ? HIGH : LOW);
  Serial.print("Isik: ");
  Serial.println(isik);
  delay(300);
}
`,

  // ------------------------------------------------ Raspberry Pi / Pico
  piTraffic: `# Trafik ışığı: kırmızı GPIO17, sarı GPIO27, yeşil GPIO22 (her biri 220 ohm ile)
from gpiozero import LED
from time import sleep

kirmizi = LED(17)
sari = LED(27)
yesil = LED(22)

def yak(k, s, y, sure, ad):
    kirmizi.value = k
    sari.value = s
    yesil.value = y
    print(ad)
    sleep(sure)

while True:
    yak(1, 0, 0, 3, "KIRMIZI - dur")
    yak(1, 1, 0, 1, "KIRMIZI+SARI - hazirlan")
    yak(0, 0, 1, 3, "YESIL - gec")
    yak(0, 1, 0, 1, "SARI - yavasla")
`,
  piPir: `# Hareket alarmı: PIR OUT -> GPIO4, buzzer -> GPIO18, LED -> GPIO17
from gpiozero import MotionSensor, Buzzer, LED
from time import sleep

pir = MotionSensor(4)
zil = Buzzer(18)
led = LED(17)
sayac = 0
onceki = False

print("Alarm kuruldu")
while True:
    hareket = pir.motion_detected
    if hareket and not onceki:
        sayac += 1
        print(f"Hareket! Olay {sayac}")
    if hareket:
        zil.on()
        led.on()
    else:
        zil.off()
        led.off()
    onceki = hareket
    sleep(0.1)
`,
  piServoLock: `# Servo kilidi: buton GPIO27 ile GND arasında, servo sinyali GPIO17'de.
# Her basışta kilit 0° (açık) ile 90° (kilitli) arasında değişir.
from gpiozero import AngularServo, Button, LED
from time import sleep

servo = AngularServo(17, min_angle=0, max_angle=180)
buton = Button(27)
kirmizi = LED(22)
kilitli = False
servo.angle = 0
onceki = False
print("Kilit hazir: butona bas")

while True:
    basili = buton.is_pressed
    if basili and not onceki:
        kilitli = not kilitli
        if kilitli:
            servo.angle = 90
            kirmizi.on()
            print("Kilitlendi (90 derece)")
        else:
            servo.angle = 0
            kirmizi.off()
            print("Kilit acildi (0 derece)")
    onceki = basili
    sleep(0.05)
`,
  piLcdDht: `# DHT11 DATA -> GPIO4, LCD (I2C 0x27) SDA -> GPIO2, SCL -> GPIO3
import adafruit_dht
import board
from RPLCD.i2c import CharLCD
from time import sleep

sensor = adafruit_dht.DHT11(board.D4)
lcd = CharLCD('PCF8574', 0x27, cols=16, rows=2)

while True:
    t = sensor.temperature
    h = sensor.humidity
    lcd.clear()
    lcd.cursor_pos = (0, 0)
    lcd.write_string(f"Sicaklik: {t} C")
    lcd.cursor_pos = (1, 0)
    lcd.write_string(f"Nem: %{h}")
    print(f"T={t} C  H=%{h}")
    sleep(2)
`,
  picoNight: `# Pico gece lambası: 3V3 - LDR - GP26 (ADC0) - 10 kOhm - GND, LED GP15'te (PWM).
# Ortam karardıkça LED orantılı olarak parlar.
from machine import Pin, PWM, ADC
import time

ldr = ADC(26)
led = PWM(Pin(15))
led.freq(1000)

while True:
    isik = ldr.read_u16()
    parlaklik = 65535 - isik
    if parlaklik < 20000:
        parlaklik = 0
    led.duty_u16(parlaklik)
    print("Isik:", isik, "LED:", parlaklik * 100 // 65535, "%")
    time.sleep(0.2)
`,

  // ------------------------------------------------ ESP32 ve Pico
  espBme: `// ESP32 hava istasyonu: BME280 SDA -> GPIO21, SCL -> GPIO22, 3V3. SDO boşta: adres 0x76.
#include <Wire.h>
#include <Adafruit_BME280.h>
Adafruit_BME280 bme;

void setup() {
  Serial.begin(115200);
  Wire.begin(21, 22);
  if (!bme.begin(0x76)) {
    Serial.println("BME280 bulunamadi!");
    while (1) delay(10);
  }
  Serial.println("BME280 hazir");
}

void loop() {
  float t = bme.readTemperature();
  float h = bme.readHumidity();
  float p = bme.readPressure() / 100.0;
  Serial.print("Sicaklik: ");
  Serial.print(t, 1);
  Serial.print(" C  Nem: %");
  Serial.print(h, 0);
  Serial.print("  Basinc: ");
  Serial.print(p, 0);
  Serial.println(" hPa");
  delay(1000);
}
`,
  espDs18: `// ESP32 su sıcaklığı: DS18B20 DQ -> GPIO4 (4,7 kOhm ile 3V3'e çekili), uyarı LED'i GPIO2.
#include <OneWire.h>
#include <DallasTemperature.h>
OneWire hat(4);
DallasTemperature sensor(&hat);

void setup() {
  Serial.begin(115200);
  sensor.begin();
  pinMode(2, OUTPUT);
  Serial.print("Bulunan sensor: ");
  Serial.println(sensor.getDeviceCount());
}

void loop() {
  sensor.requestTemperatures();
  float t = sensor.getTempCByIndex(0);
  digitalWrite(2, t > 30 ? HIGH : LOW);
  Serial.print("Su: ");
  Serial.print(t, 2);
  Serial.println(t > 30 ? " C  SICAK!" : " C");
  delay(1000);
}
`,
  espServo: `// ESP32: potansiyometre orta ucu GPIO34 (12 bit ADC: 0-4095), servo sinyali GPIO13.
// Servo ayrı 5 V kaynaktan beslenir (GND'ler ortak); ESP32 pini yalnız sinyali verir.
#include <ESP32Servo.h>
Servo servo;

void setup() {
  Serial.begin(115200);
  servo.attach(13);
}

void loop() {
  int ham = analogRead(34);
  int aci = map(ham, 0, 4095, 0, 180);
  servo.write(aci);
  Serial.print("ADC: ");
  Serial.print(ham);
  Serial.print("  Aci: ");
  Serial.println(aci);
  delay(100);
}
`,
  picoIrq: `# Pico kesme sayacı: buton GP14 ile GND arasında (dahili pull-up), LED GP15'te.
# Kesme (IRQ) düşen kenarda çalışır; ana döngü yalnız sayaç değişince yazar.
from machine import Pin
import time

led = Pin(15, Pin.OUT)
buton = Pin(14, Pin.IN, Pin.PULL_UP)
sayac = 0
son = 0

def basildi(p):
    global sayac, son
    simdi = time.ticks_ms()
    if time.ticks_diff(simdi, son) > 50:
        sayac += 1
        led.toggle()
    son = simdi

buton.irq(trigger=Pin.IRQ_FALLING, handler=basildi)
gosterilen = -1
print("Kesme kuruldu")
while True:
    if sayac != gosterilen:
        gosterilen = sayac
        print("Basis:", sayac)
    time.sleep(0.05)
`,
  picoMelody: `# Pico melodi: buzzer GP16'da, PWM frekansı notayı belirler (görev oranı %50).
from machine import Pin, PWM
import time

zil = PWM(Pin(16))
NOTALAR = {"C": 262, "D": 294, "E": 330, "F": 349, "G": 392, "A": 440}
SARKI = "CCGGAAG FFEEDDC"

def cal(f, sure):
    zil.duty_u16(32768)   # %50 görev oranı: kare dalga
    zil.freq(f)           # frekans = nota
    time.sleep(sure)
    zil.duty_u16(0)
    time.sleep(0.05)

while True:
    for n in SARKI:
        if n == " ":
            time.sleep(0.3)
        else:
            print("Nota:", n, NOTALAR[n], "Hz")
            cal(NOTALAR[n], 0.25)
    time.sleep(1)
`,

  // ------------------------------------------------ Arduino oyun ve otomasyon
  barrier: `// Otopark bariyeri: HC-SR04 TRIG -> 7, ECHO -> 6; servo -> 9; yeşil LED 4, kırmızı LED 5.
// Araç 15 cm'den yakına gelince bariyer kalkar, araç gittikten 2 sn sonra iner.
#include <Servo.h>
Servo bariyer;
int arac = 0;
bool acik = false;
unsigned long sonGorulme = 0;

long mesafeOlc() {
  digitalWrite(7, LOW);
  delayMicroseconds(2);
  digitalWrite(7, HIGH);
  delayMicroseconds(10);
  digitalWrite(7, LOW);
  long sure = pulseIn(6, HIGH, 30000);
  return sure / 58;
}

void setup() {
  Serial.begin(9600);
  pinMode(7, OUTPUT);
  pinMode(6, INPUT);
  pinMode(4, OUTPUT);
  pinMode(5, OUTPUT);
  bariyer.attach(9);
  bariyer.write(0);
  digitalWrite(5, HIGH);
  Serial.println("Bariyer hazir");
}

void loop() {
  long cm = mesafeOlc();
  bool var = cm > 0 && cm < 15;
  if (var) sonGorulme = millis();
  if (var && !acik) {
    acik = true;
    arac++;
    bariyer.write(90);
    digitalWrite(4, HIGH);
    digitalWrite(5, LOW);
    Serial.print("Arac geldi, bariyer acildi. Toplam: ");
    Serial.println(arac);
  }
  if (acik && !var && millis() - sonGorulme > 2000) {
    acik = false;
    bariyer.write(0);
    digitalWrite(4, LOW);
    digitalWrite(5, HIGH);
    Serial.println("Bariyer kapandi");
  }
  delay(100);
}
`,
  guess: `// Sayı tahmin oyunu: kart 1-100 arası bir sayı tutar, seri porttan tahmin yaz.
int hedef;
int deneme = 0;

void yeniOyun() {
  hedef = random(1, 101);
  deneme = 0;
  Serial.println("1-100 arasi bir sayi tuttum. Tahmin et!");
}

void setup() {
  Serial.begin(9600);
  randomSeed(analogRead(A0));
  yeniOyun();
}

void loop() {
  if (Serial.available()) {
    String s = Serial.readStringUntil('\\n');
    s.trim();
    if (s.length() == 0) return;
    int t = s.toInt();
    deneme++;
    Serial.print(t);
    if (t < hedef) Serial.println(" -> daha BUYUK");
    else if (t > hedef) Serial.println(" -> daha KUCUK");
    else {
      Serial.print(" -> BILDIN! Deneme: ");
      Serial.println(deneme);
      delay(500);
      yeniOyun();
    }
  }
}
`,
  duel: `// İki oyunculu refleks yarışı: buton 1 -> pin 2, buton 2 -> pin 3 (INPUT_PULLUP), başla LED'i pin 13.
// Oyuncu LED'leri pin 10 ve 11. LED yanmadan basan faul yapar, rakip kazanır.
int skor1 = 0;
int skor2 = 0;

void kazandi(int o) {
  if (o == 1) skor1++; else skor2++;
  digitalWrite(o == 1 ? 10 : 11, HIGH);
  Serial.print("Oyuncu ");
  Serial.print(o);
  Serial.print(" kazandi!  Skor ");
  Serial.print(skor1);
  Serial.print(" - ");
  Serial.println(skor2);
  delay(1500);
  digitalWrite(10, LOW);
  digitalWrite(11, LOW);
}

void setup() {
  Serial.begin(9600);
  pinMode(2, INPUT_PULLUP);
  pinMode(3, INPUT_PULLUP);
  pinMode(13, OUTPUT);
  pinMode(10, OUTPUT);
  pinMode(11, OUTPUT);
  randomSeed(analogRead(A0));
  Serial.println("Hazir ol...");
}

void loop() {
  digitalWrite(13, LOW);
  unsigned long bekle = millis() + random(1500, 4000);
  while (millis() < bekle) {
    if (digitalRead(2) == LOW) { Serial.println("Oyuncu 1 faul!"); kazandi(2); return; }
    if (digitalRead(3) == LOW) { Serial.println("Oyuncu 2 faul!"); kazandi(1); return; }
  }
  digitalWrite(13, HIGH);
  Serial.println("BAS!");
  while (true) {
    if (digitalRead(2) == LOW) { kazandi(1); return; }
    if (digitalRead(3) == LOW) { kazandi(2); return; }
  }
}
`,
  theremin: `// Işıklı theremin: 5V - LDR - A0 - 10 kOhm - GND, buzzer pin 8'de.
// Elini LDR'ye yaklaştırdıkça ışık azalır, ses kalınlaşır (200-2000 Hz).
void setup() {
  Serial.begin(9600);
}

void loop() {
  int isik = analogRead(A0);
  int frekans = map(isik, 0, 1023, 200, 2000);
  if (isik < 50) {
    noTone(8);   // tamamen kapalıysa sus
  } else {
    tone(8, frekans);
  }
  Serial.print("Isik: ");
  Serial.print(isik);
  Serial.print("  Frekans: ");
  Serial.println(frekans);
  delay(50);
}
`,
  greenhouse: `// Akıllı sera: DHT11 -> 2; LDR bölücü -> A0; röle modülü IN -> 7 (LOW ile çeker) 12 V fanı sürer;
// büyütme LED'i pin 6. Sıcaklık 28 °C'yi geçince fan açılır, 26 °C'nin altında kapanır; karanlıkta LED yanar.
#include <DHT.h>
DHT dht(2, DHT11);
bool fan = false;

void setup() {
  Serial.begin(9600);
  dht.begin();
  pinMode(7, OUTPUT);
  digitalWrite(7, HIGH);   // röle kapalı
  pinMode(6, OUTPUT);
}

void loop() {
  float t = dht.readTemperature();
  int isik = analogRead(A0);
  if (!fan && t > 28) {
    fan = true;
    Serial.println("Sicak - fan acildi");
  } else if (fan && t < 26) {
    fan = false;
    Serial.println("Serin - fan kapandi");
  }
  digitalWrite(7, fan ? LOW : HIGH);
  digitalWrite(6, isik < 400 ? HIGH : LOW);
  Serial.print("T: ");
  Serial.print(t);
  Serial.print(" C  Isik: ");
  Serial.println(isik);
  delay(1000);
}
`,
};

// ---------------------------------------------------------------- yardımcılar

/** Kart pini → direnç → LED → GND */
function ledOn(ctx, pin, color, pos, gnd = 'GND') {
  const { b, add, W } = ctx;
  const r = add('resistor', { resistance: 220 }, { x: pos.x, z: pos.z + 3.5 }, 1);
  const led = add('led', { color }, pos, 1);
  W(b, pin, r, 1, 'orange');
  W(r, 0, led, 'Anot', 'orange');
  W(led, 'Katot', b, gnd, 'black');
  return led;
}

/** Kart pini ile GND arasına buton */
function btnOn(ctx, pin, pos) {
  const { b, add, W } = ctx;
  const btn = add('button', {}, pos);
  W(b, pin, btn, 0, 'yellow');
  W(btn, 1, b, 'GND', 'black');
  return btn;
}

/** Üstte LDR/NTC (vcc'ye), altta sabit direnç (GND'ye); orta nokta analog girişe */
function divider(ctx, type, props, vcc, ain, pos, rFix = 10000) {
  const { b, add, W } = ctx;
  const s = add(type, props, pos, 1);
  const r = add('resistor', { resistance: rFix }, { x: pos.x + 3, z: pos.z }, 1);
  W(b, vcc, s, 0, 'red');
  W(s, 1, b, ain, 'green');
  W(s, 1, r, 0, 'green');
  W(r, 1, b, 'GND', 'black');
  return s;
}

// ---------------------------------------------------------------- Arduino

function barVoltmeter() {
  const ctx = table('uno', CODE.barVolt);
  const { b, add, W } = ctx;
  [2, 3, 4, 5, 6].forEach((p, i) => ledOn(ctx, String(p), ['green', 'green', 'yellow', 'yellow', 'red'][i], { x: -2 + i * 3, z: -13 }));
  const pot = add('potentiometer', { resistance: 10000, position: 60 }, { x: 0, z: 10 });
  W(b, '5V', pot, 2, 'red');
  W(pot, 0, b, 'GND', 'black');
  W(pot, 'Orta', b, 'A0', 'green');
  return ctx.c;
}

function buttonCounter() {
  const ctx = table('uno', CODE.counter);
  ledOn(ctx, '13', 'yellow', { x: 4, z: -11 });
  btnOn(ctx, '2', { x: 11, z: -9 });
  return ctx.c;
}

function ntcThermo() {
  const ctx = table('uno', CODE.ntc);
  divider(ctx, 'ntc', { temperature: 25 }, '5V', 'A0', { x: -3, z: 10 });
  ledOn(ctx, '8', 'red', { x: 6, z: -11 });
  return ctx.c;
}

function pirAlarm() {
  const ctx = table('uno', CODE.pirAlarm);
  const { b, add, W } = ctx;
  const pir = add('pir', { motion: false, hold: 2 }, { x: -3, z: 10 });
  W(b, '5V', pir, 'VCC', 'red');
  W(pir, 'GND', b, 'GND', 'black');
  W(pir, 'OUT', b, '2', 'yellow');
  ledOn(ctx, '12', 'red', { x: 3, z: -11 });
  const bz = add('buzzer', {}, { x: 10, z: -9 });
  W(b, '8', bz, '+', 'orange');
  W(bz, '−', b, 'GND', 'black');
  return ctx.c;
}

function nightLamp() {
  const ctx = table('uno', CODE.nightLamp);
  divider(ctx, 'ldr', { lux: 300 }, '5V', 'A0', { x: -3, z: 10 });
  ledOn(ctx, '9', 'white', { x: 5, z: -11 });
  return ctx.c;
}

// ---------------------------------------------------------------- Raspberry Pi / Pico

function piTraffic() {
  const ctx = table('rpi4', CODE.piTraffic);
  [
    ['GPIO17', 'red'],
    ['GPIO27', 'yellow'],
    ['GPIO22', 'green'],
  ].forEach(([p, col], i) => ledOn(ctx, p, col, { x: -4 + i * 4, z: -12 }));
  return ctx.c;
}

function piPirAlarm() {
  const ctx = table('rpi4', CODE.piPir);
  const { b, add, W } = ctx;
  const pir = add('pir', { motion: false, hold: 2 }, { x: -4, z: -11 });
  W(b, '5V', pir, 'VCC', 'red');
  W(pir, 'GND', b, 'GND', 'black');
  W(pir, 'OUT', b, 'GPIO4', 'yellow');
  const bz = add('buzzer', {}, { x: 4, z: -11 });
  W(b, 'GPIO18', bz, '+', 'orange');
  W(bz, '−', b, 'GND', 'black');
  ledOn(ctx, 'GPIO17', 'red', { x: 10, z: -12 });
  return ctx.c;
}

function piServoLock() {
  const ctx = table('rpi4', CODE.piServoLock);
  const { b, add, W } = ctx;
  const sv = add('servo', {}, { x: -3, z: -11 });
  W(b, '5V', sv, '5V', 'red');
  W(sv, 'GND', b, 'GND', 'black');
  W(b, 'GPIO17', sv, 'SİNYAL', 'orange');
  btnOn(ctx, 'GPIO27', { x: 5, z: -10 });
  ledOn(ctx, 'GPIO22', 'red', { x: 11, z: -12 });
  return ctx.c;
}

function piLcdDht() {
  const ctx = table('rpi4', CODE.piLcdDht);
  const { b, add, W } = ctx;
  const dht = add('dht11', { temperature: 23, humidity: 55 }, { x: 8, z: -10 });
  W(b, '3V3', dht, 'VCC', 'red');
  W(dht, 'GND', b, 'GND', 'black');
  W(dht, 'DATA', b, 'GPIO4', 'green');
  const lcd = add('lcd', {}, { x: -4, z: -11 });
  W(b, '5V', lcd, 'VCC', 'red');
  W(b, 'GND', lcd, 'GND', 'black');
  W(b, 'GPIO2', lcd, 'SDA', 'blue');
  W(b, 'GPIO3', lcd, 'SCL', 'yellow');
  return ctx.c;
}

function picoNightLight() {
  const ctx = table('pico', CODE.picoNight);
  divider(ctx, 'ldr', { lux: 300 }, '3V3', 'GP26', { x: -3, z: 9 });
  ledOn(ctx, 'GP15', 'yellow', { x: 6, z: -11 });
  return ctx.c;
}

// ---------------------------------------------------------------- ESP32 ve Pico

function espBme280() {
  const { c, b, add, W } = table('esp32', CODE.espBme);
  const s = add('bme280', { temp: 21, hum: 52, pressure: 1008 }, { x: 4, z: -9 });
  W(b, '3V3', s, 'VCC', 'red');
  W(s, 'GND', b, 'GND', 'black');
  W(b, 'D21', s, 'SDA', 'blue');
  W(b, 'D22', s, 'SCL', 'yellow');
  return c;
}

function espDs18b20() {
  const ctx = table('esp32', CODE.espDs18);
  const { b, add, W } = ctx;
  const s = add('ds18b20', { temp: 24 }, { x: -4, z: 9 });
  W(b, '3V3', s, 'VDD', 'red');
  W(s, 'GND', b, 'GND', 'black');
  W(s, 'DQ', b, 'D4', 'yellow');
  const pu = add('resistor', { resistance: 4700 }, { x: 2, z: 9 }, 1);
  W(b, '3V3', pu, 0, 'red');
  W(pu, 1, s, 'DQ', 'yellow');
  ledOn(ctx, 'D2', 'red', { x: 6, z: -11 });
  return ctx.c;
}

function espPotServo() {
  const { c, b, add, W } = table('esp32', CODE.espServo);
  const pot = add('potentiometer', { resistance: 10000, position: 50 }, { x: -3, z: 9 });
  W(b, '3V3', pot, 2, 'red');
  W(pot, 0, b, 'GND', 'black');
  W(pot, 'Orta', b, 'D34', 'green');
  // servo 5 V ister: ayrı 5 V kaynaktan beslenir, GND'ler ortak
  const ps = add('dcsupply', { voltage: 5 }, { x: 12, z: -6 });
  const sv = add('servo', {}, { x: 5, z: -10 });
  W(ps, '+', sv, '5V', 'red');
  W(sv, 'GND', ps, '−', 'black');
  W(ps, '−', b, 'GND', 'black');
  W(b, 'D13', sv, 'SİNYAL', 'orange');
  return c;
}

function picoIrqCounter() {
  const ctx = table('pico', CODE.picoIrq);
  btnOn(ctx, 'GP14', { x: -4, z: 9 });
  ledOn(ctx, 'GP15', 'red', { x: 6, z: -11 });
  return ctx.c;
}

function picoMelody() {
  const { c, b, add, W } = table('pico', CODE.picoMelody);
  const bz = add('buzzer', {}, { x: 5, z: -9 });
  W(b, 'GP16', bz, '+', 'orange');
  W(bz, '−', b, 'GND', 'black');
  return c;
}

// ---------------------------------------------------------------- Arduino oyun ve otomasyon

function parkingBarrier() {
  const ctx = table('uno', CODE.barrier);
  const { b, add, W } = ctx;
  const us = add('hcsr04', { distance: 60 }, { x: -3, z: 10 });
  W(b, '5V', us, 'VCC', 'red');
  W(us, 'GND', b, 'GND', 'black');
  W(b, '7', us, 'TRIG', 'yellow');
  W(us, 'ECHO', b, '6', 'green');
  const sv = add('servo', {}, { x: 11, z: -9 });
  W(b, '5V', sv, '5V', 'red');
  W(sv, 'GND', b, 'GND', 'black');
  W(b, '9', sv, 'SİNYAL', 'orange');
  ledOn(ctx, '4', 'green', { x: 1, z: -12 });
  ledOn(ctx, '5', 'red', { x: 5, z: -12 });
  return ctx.c;
}

function guessGame() {
  const ctx = table('uno', CODE.guess);
  return ctx.c;
}

function reflexDuel() {
  const ctx = table('uno', CODE.duel);
  ledOn(ctx, '13', 'white', { x: 4, z: -12 });
  ledOn(ctx, '10', 'red', { x: 0, z: -12 });
  ledOn(ctx, '11', 'blue', { x: 8, z: -12 });
  btnOn(ctx, '2', { x: -4, z: 10 });
  btnOn(ctx, '3', { x: 6, z: 10 });
  return ctx.c;
}

function lightTheremin() {
  const ctx = table('uno', CODE.theremin);
  const { b, add, W } = ctx;
  divider(ctx, 'ldr', { lux: 300 }, '5V', 'A0', { x: -3, z: 10 });
  const bz = add('buzzer', {}, { x: 8, z: -9 });
  W(b, '8', bz, '+', 'orange');
  W(bz, '−', b, 'GND', 'black');
  return ctx.c;
}

function smartGreenhouse() {
  const ctx = table('uno', CODE.greenhouse);
  const { b, add, W } = ctx;
  const dht = add('dht11', { temperature: 30, humidity: 60 }, { x: 10, z: 9 });
  W(b, '5V', dht, 'VCC', 'red');
  W(dht, 'GND', b, 'GND', 'black');
  W(dht, 'DATA', b, '2', 'green');
  divider(ctx, 'ldr', { lux: 300 }, '5V', 'A0', { x: -5, z: 10 });
  const rl = add('relaymod', { trigger: 'low' }, { x: 3, z: -11 });
  W(b, '7', rl, 'IN', 'yellow');
  W(b, '5V', rl, 'VCC', 'red');
  W(b, 'GND', rl, 'GND', 'black');
  const ps = add('dcsupply', { voltage: 12 }, { x: 13, z: -8 });
  const fan = add('fan', {}, { x: 13, z: -14 });
  W(ps, '+', rl, 'COM', 'red');
  W(rl, 'NO', fan, '+', 'red');
  W(fan, '−', ps, '−', 'black');
  ledOn(ctx, '6', 'purple', { x: -4, z: -12 });
  return ctx.c;
}

// ---------------------------------------------------------------- katalog

const A = 'Arduino';
const R = 'Raspberry Pi';
const E = 'ESP32 ve Pico';
const G = 'Arduino oyun ve otomasyon';

export const PROJECTS = [
  { group: A, name: 'LED bar voltmetre (5 LED)', build: barVoltmeter },
  { group: A, name: 'Butonla sayaç (debounce)', build: buttonCounter },
  { group: A, name: 'NTC ile dijital termometre', build: ntcThermo },
  { group: A, name: 'PIR hareket alarmı (LED + buzzer)', build: pirAlarm },
  { group: A, name: 'Arduino gece lambası (LDR + histerezis)', build: nightLamp },
  { group: R, name: 'Pi trafik ışığı (gpiozero)', build: piTraffic },
  { group: R, name: 'Pi hareket alarmı (PIR + buzzer)', build: piPirAlarm },
  { group: R, name: 'Pi butonlu servo kilit (AngularServo)', build: piServoLock },
  { group: R, name: 'Pi LCD termometre (DHT11 + RPLCD)', build: piLcdDht },
  { group: R, name: 'Pico gece lambası (LDR + PWM)', build: picoNightLight },
  { group: E, name: 'ESP32 hava istasyonu (BME280)', build: espBme280 },
  { group: E, name: 'ESP32 su sıcaklığı (DS18B20)', build: espDs18b20 },
  { group: E, name: 'ESP32 potansiyometreyle servo', build: espPotServo },
  { group: E, name: 'Pico kesmeyle buton sayacı (IRQ)', build: picoIrqCounter },
  { group: E, name: 'Pico PWM ile melodi', build: picoMelody },
  { group: G, name: 'Otopark bariyeri (HC-SR04 + servo)', build: parkingBarrier },
  { group: G, name: 'Sayı tahmin oyunu (seri port)', build: guessGame },
  { group: G, name: 'İki oyunculu refleks yarışı', build: reflexDuel },
  { group: G, name: 'Işıklı theremin (LDR + buzzer)', build: lightTheremin },
  { group: G, name: 'Akıllı sera (DHT11 + LDR + röle)', build: smartGreenhouse },
];

export const META = {
  'LED bar voltmetre (5 LED)': { lvl: 1, desc: 'Potansiyometre gerilimini A0’dan oku, 0–5 V’u en yakın tam volta yuvarlayıp 5 LED’lik çubukta göster; gerilimi seri porta yaz.', lesson: 'l6-adc' },
  'Butonla sayaç (debounce)': { lvl: 1, desc: 'INPUT_PULLUP butonun basış kenarını 30 ms debounce ile yakala, basışları say; her 5 basışta LED durum değiştirir.', lesson: 'l7-buton' },
  'NTC ile dijital termometre': { lvl: 2, desc: '10 kΩ NTC ve 10 kΩ dirençli bölücüden direnci, Beta denkleminden (B = 3950) sıcaklığı hesapla; 30 °C üstünde kırmızı LED yanar.', lesson: 'l8-sicaklik' },
  'PIR hareket alarmı (LED + buzzer)': { lvl: 1, desc: 'PIR hareket görünce 3 sn boyunca LED yanıp söner ve buzzer 1 kHz öter; her olay sayılıp seri porta yazılır.', lesson: 'l8-hareket' },
  'Arduino gece lambası (LDR + histerezis)': { lvl: 1, desc: 'LDR bölücüyle ortam ışığını oku; 350’nin altında lamba yanar, 450’nin üstünde söner. İki eşik alacakaranlıkta titremeyi önler.', lesson: 'l6-sensor' },
  'Pi trafik ışığı (gpiozero)': { lvl: 1, desc: 'gpiozero LED nesneleriyle kırmızı (3 sn) → kırmızı+sarı (1 sn) → yeşil (3 sn) → sarı (1 sn) döngüsü; 8 sn’lik bir fonksiyonla kurulur.', lesson: 'l6-rpi' },
  'Pi hareket alarmı (PIR + buzzer)': { lvl: 1, desc: 'gpiozero MotionSensor ile PIR’i oku; hareket sürdükçe buzzer ve LED açık, her yeni hareket olayı sayılır.', lesson: 'l8-hareket' },
  'Pi butonlu servo kilit (AngularServo)': { lvl: 2, desc: 'Her buton basışında AngularServo 0° (açık) ile 90° (kilitli) arasında değişir; kilitliyken kırmızı LED yanar.', lesson: 'l8-servo' },
  'Pi LCD termometre (DHT11 + RPLCD)': { lvl: 2, desc: 'adafruit_dht ile DHT11’i oku, RPLCD ile I2C LCD’nin iki satırına sıcaklığı ve nemi yaz (2 sn’de bir).', lesson: 'l8-lcd' },
  'Pico gece lambası (LDR + PWM)': { lvl: 1, desc: 'Pico ADC’si (GP26) ile LDR bölücüyü oku; ortam karardıkça LED’in PWM görev oranı artar, aydınlıkta söner.', lesson: 'l6-pwm' },
  'ESP32 hava istasyonu (BME280)': { lvl: 2, desc: 'BME280’i I2C (GPIO21/22, adres 0x76) üzerinden oku; sıcaklık, nem ve basıncı (hPa) saniyede bir seri porta yaz.', lesson: 'l9-i2c' },
  'ESP32 su sıcaklığı (DS18B20)': { lvl: 2, desc: 'Tek telli (OneWire) DS18B20’yi 4,7 kΩ çekme direnciyle GPIO4’ten oku; 30 °C’yi aşınca uyarı LED’i yanar.', lesson: 'l8-sicaklik' },
  'ESP32 potansiyometreyle servo': { lvl: 1, desc: 'ESP32’nin 12 bit ADC’si (0–4095) potansiyometreyi okur, map() ile 0–180°’ye çevrilip servoya yazılır.', lesson: 'l8-servo' },
  'Pico kesmeyle buton sayacı (IRQ)': { lvl: 2, desc: 'Butona düşen kenar kesmesi (Pin.irq) bağla; 50 ms yazılım debounce ile basışları say, her basışta LED durum değiştirir.', lesson: 'l6-kesme' },
  'Pico PWM ile melodi': { lvl: 1, desc: 'machine.PWM frekansını notaya (Do 262 Hz … La 440 Hz) ayarla, %50 görev oranıyla buzzer’dan “Daha Dün Annemizin” ezgisinin ilk iki dizesini çal.', lesson: 'l6-pwm' },
  'Otopark bariyeri (HC-SR04 + servo)': { lvl: 2, desc: 'Araç 15 cm’den yakına gelince servo bariyeri 90° kaldırır, yeşil LED yanar; araç gittikten 2 sn sonra bariyer iner ve araçlar sayılır.', lesson: 'l8-mesafe' },
  'Sayı tahmin oyunu (seri port)': { lvl: 1, desc: 'Kart 1–100 arası bir sayı tutar; seri porttan yazılan tahmine “daha büyük / daha küçük” der. İkili aramayla en çok 7 denemede bulunur.', lesson: 'l6-seri' },
  'İki oyunculu refleks yarışı': { lvl: 2, desc: 'Başla LED’i rastgele 1,5–4 sn sonra yanar; ilk basan oyuncu puan alır, LED’den önce basan faul yapar. Skor seri porta yazılır.', lesson: 'l7-millis' },
  'Işıklı theremin (LDR + buzzer)': { lvl: 1, desc: 'LDR’ye düşen ışık map() ile 200–2000 Hz’e çevrilir, buzzer tone() ile çalar; elini yaklaştırdıkça ses kalınlaşır.', lesson: 'l6-adc' },
  'Akıllı sera (DHT11 + LDR + röle)': { lvl: 2, desc: 'Sıcaklık 28 °C’yi geçince röle 12 V fanı açar, 26 °C’nin altında kapatır (histerezis); karanlıkta büyütme LED’i yanar.', lesson: 'l8-role' },
};

/** Proje adları ve açıklamalarının İngilizcesi (i18n-extra.js'e bağlı) */
export const EN = {
  'LED bar voltmetre (5 LED)': 'LED bar voltmeter (5 LEDs)',
  'Potansiyometre gerilimini A0’dan oku, 0–5 V’u en yakın tam volta yuvarlayıp 5 LED’lik çubukta göster; gerilimi seri porta yaz.':
    'Read the potentiometer voltage on A0, round 0–5 V to the nearest whole volt and show it on a 5-LED bar; print the voltage to the serial port.',
  'Butonla sayaç (debounce)': 'Button counter (debounce)',
  'INPUT_PULLUP butonun basış kenarını 30 ms debounce ile yakala, basışları say; her 5 basışta LED durum değiştirir.':
    'Catch the press edge of an INPUT_PULLUP button with a 30 ms debounce and count presses; the LED toggles every 5 presses.',
  'NTC ile dijital termometre': 'Digital thermometer with an NTC',
  '10 kΩ NTC ve 10 kΩ dirençli bölücüden direnci, Beta denkleminden (B = 3950) sıcaklığı hesapla; 30 °C üstünde kırmızı LED yanar.':
    'Compute the resistance from a 10 kΩ NTC / 10 kΩ divider and the temperature from the Beta equation (B = 3950); a red LED lights above 30 °C.',
  'PIR hareket alarmı (LED + buzzer)': 'PIR motion alarm (LED + buzzer)',
  'PIR hareket görünce 3 sn boyunca LED yanıp söner ve buzzer 1 kHz öter; her olay sayılıp seri porta yazılır.':
    'When the PIR sees motion the LED flashes and the buzzer sounds at 1 kHz for 3 s; each event is counted and printed to the serial port.',
  'Arduino gece lambası (LDR + histerezis)': 'Arduino night light (LDR + hysteresis)',
  'LDR bölücüyle ortam ışığını oku; 350’nin altında lamba yanar, 450’nin üstünde söner. İki eşik alacakaranlıkta titremeyi önler.':
    'Read ambient light with an LDR divider; the lamp turns on below 350 and off above 450. Two thresholds stop flicker at dusk.',
  'Pi trafik ışığı (gpiozero)': 'Pi traffic light (gpiozero)',
  'gpiozero LED nesneleriyle kırmızı (3 sn) → kırmızı+sarı (1 sn) → yeşil (3 sn) → sarı (1 sn) döngüsü; 8 sn’lik bir fonksiyonla kurulur.':
    'A red (3 s) → red+amber (1 s) → green (3 s) → amber (1 s) cycle with gpiozero LED objects, built around one helper function; 8 s per cycle.',
  'Pi hareket alarmı (PIR + buzzer)': 'Pi motion alarm (PIR + buzzer)',
  'gpiozero MotionSensor ile PIR’i oku; hareket sürdükçe buzzer ve LED açık, her yeni hareket olayı sayılır.':
    'Read the PIR with gpiozero MotionSensor; the buzzer and LED stay on while there is motion and each new motion event is counted.',
  'Pi butonlu servo kilit (AngularServo)': 'Pi push-button servo lock (AngularServo)',
  'Her buton basışında AngularServo 0° (açık) ile 90° (kilitli) arasında değişir; kilitliyken kırmızı LED yanar.':
    'Each button press toggles the AngularServo between 0° (open) and 90° (locked); a red LED is on while locked.',
  'Pi LCD termometre (DHT11 + RPLCD)': 'Pi LCD thermometer (DHT11 + RPLCD)',
  'adafruit_dht ile DHT11’i oku, RPLCD ile I2C LCD’nin iki satırına sıcaklığı ve nemi yaz (2 sn’de bir).':
    'Read the DHT11 with adafruit_dht and write temperature and humidity to the two lines of an I2C LCD with RPLCD (every 2 s).',
  'Pico gece lambası (LDR + PWM)': 'Pico night light (LDR + PWM)',
  'Pico ADC’si (GP26) ile LDR bölücüyü oku; ortam karardıkça LED’in PWM görev oranı artar, aydınlıkta söner.':
    'Read an LDR divider with the Pico ADC (GP26); the LED PWM duty rises as it gets darker and the LED goes off in bright light.',
  'ESP32 hava istasyonu (BME280)': 'ESP32 weather station (BME280)',
  'BME280’i I2C (GPIO21/22, adres 0x76) üzerinden oku; sıcaklık, nem ve basıncı (hPa) saniyede bir seri porta yaz.':
    'Read the BME280 over I2C (GPIO21/22, address 0x76) and print temperature, humidity and pressure (hPa) to the serial port once a second.',
  'ESP32 su sıcaklığı (DS18B20)': 'ESP32 water temperature (DS18B20)',
  'Tek telli (OneWire) DS18B20’yi 4,7 kΩ çekme direnciyle GPIO4’ten oku; 30 °C’yi aşınca uyarı LED’i yanar.':
    'Read the 1-Wire DS18B20 on GPIO4 with a 4.7 kΩ pull-up; a warning LED lights above 30 °C.',
  'ESP32 potansiyometreyle servo': 'ESP32 servo with a potentiometer',
  'ESP32’nin 12 bit ADC’si (0–4095) potansiyometreyi okur, map() ile 0–180°’ye çevrilip servoya yazılır.':
    'The ESP32’s 12-bit ADC (0–4095) reads the potentiometer; map() turns it into 0–180° for the servo.',
  'Pico kesmeyle buton sayacı (IRQ)': 'Pico interrupt button counter (IRQ)',
  'Butona düşen kenar kesmesi (Pin.irq) bağla; 50 ms yazılım debounce ile basışları say, her basışta LED durum değiştirir.':
    'Attach a falling-edge interrupt (Pin.irq) to the button; count presses with a 50 ms software debounce, toggling the LED on each press.',
  'Pico PWM ile melodi': 'Pico melody with PWM',
  'machine.PWM frekansını notaya (Do 262 Hz … La 440 Hz) ayarla, %50 görev oranıyla buzzer’dan “Daha Dün Annemizin” ezgisinin ilk iki dizesini çal.':
    'Set the machine.PWM frequency to each note (C 262 Hz … A 440 Hz) and play the first two lines of “Twinkle Twinkle Little Star” on a buzzer at 50 % duty.',
  'Otopark bariyeri (HC-SR04 + servo)': 'Car park barrier (HC-SR04 + servo)',
  'Araç 15 cm’den yakına gelince servo bariyeri 90° kaldırır, yeşil LED yanar; araç gittikten 2 sn sonra bariyer iner ve araçlar sayılır.':
    'When a car comes closer than 15 cm the servo lifts the barrier 90° and the green LED lights; 2 s after the car leaves the barrier drops, and cars are counted.',
  'Sayı tahmin oyunu (seri port)': 'Number guessing game (serial port)',
  'Kart 1–100 arası bir sayı tutar; seri porttan yazılan tahmine “daha büyük / daha küçük” der. İkili aramayla en çok 7 denemede bulunur.':
    'The board picks a number from 1–100 and answers each guess typed on the serial port with “higher / lower”. Binary search finds it in at most 7 tries.',
  'İki oyunculu refleks yarışı': 'Two-player reflex duel',
  'Başla LED’i rastgele 1,5–4 sn sonra yanar; ilk basan oyuncu puan alır, LED’den önce basan faul yapar. Skor seri porta yazılır.':
    'The start LED lights after a random 1.5–4 s; the first player to press scores, pressing before the LED is a foul. The score is printed to the serial port.',
  'Işıklı theremin (LDR + buzzer)': 'Light theremin (LDR + buzzer)',
  'LDR’ye düşen ışık map() ile 200–2000 Hz’e çevrilir, buzzer tone() ile çalar; elini yaklaştırdıkça ses kalınlaşır.':
    'The light on the LDR is mapped to 200–2000 Hz and played on a buzzer with tone(); bring your hand closer and the pitch drops.',
  'Akıllı sera (DHT11 + LDR + röle)': 'Smart greenhouse (DHT11 + LDR + relay)',
  'Sıcaklık 28 °C’yi geçince röle 12 V fanı açar, 26 °C’nin altında kapatır (histerezis); karanlıkta büyütme LED’i yanar.':
    'Above 28 °C the relay switches a 12 V fan on and below 26 °C off again (hysteresis); a grow LED lights in the dark.',
};
