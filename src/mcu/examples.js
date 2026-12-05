// Hazır örnek programlar. boards: hangi kart ailelerinde çalıştığı.

export const EXAMPLES = [
  {
    id: 'blink',
    name: 'Blink (yanıp sönen LED)',
    boards: ['arduino'],
    code: `// Kart üzerindeki LED'i ve 13. pine bağlı LED'i yakıp söndürür
void setup() {
  pinMode(LED_BUILTIN, OUTPUT);
  Serial.begin(9600);
  Serial.println("Blink basladi");
}

void loop() {
  digitalWrite(LED_BUILTIN, HIGH);  // LED yanar
  delay(500);                       // yarım saniye bekle
  digitalWrite(LED_BUILTIN, LOW);   // LED söner
  delay(500);
}
`,
  },
  {
    id: 'traffic',
    name: 'Trafik ışığı',
    boards: ['arduino'],
    code: `// Kırmızı: 13, Sarı: 12, Yeşil: 11 numaralı pinler (her LED'e 220 Ω direnç)
const int KIRMIZI = 13;
const int SARI = 12;
const int YESIL = 11;

void yak(int pin, int sure) {
  digitalWrite(pin, HIGH);
  delay(sure);
  digitalWrite(pin, LOW);
}

void setup() {
  pinMode(KIRMIZI, OUTPUT);
  pinMode(SARI, OUTPUT);
  pinMode(YESIL, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  Serial.println("DUR");
  yak(KIRMIZI, 2000);
  Serial.println("HAZIRLAN");
  yak(SARI, 700);
  Serial.println("GEC");
  yak(YESIL, 2000);
  yak(SARI, 700);
}
`,
  },
  {
    id: 'button',
    name: 'Butonla LED',
    boards: ['arduino', 'esp32'],
    code: `// 2 numaralı pine bağlı buton (diğer ucu GND), 13'e bağlı LED.
// INPUT_PULLUP: butona basılınca pin LOW okunur.
const int BUTON = 2;
const int LED = 13;
int sayac = 0;
int onceki = HIGH;

void setup() {
  pinMode(BUTON, INPUT_PULLUP);
  pinMode(LED, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  int durum = digitalRead(BUTON);
  digitalWrite(LED, durum == LOW ? HIGH : LOW);
  if (durum == LOW && onceki == HIGH) {
    sayac++;
    Serial.print("Basma sayisi: ");
    Serial.println(sayac);
  }
  onceki = durum;
  delay(10);
}
`,
  },
  {
    id: 'pot',
    name: 'Potansiyometre ile parlaklık',
    boards: ['arduino'],
    code: `// Potansiyometrenin orta ucu A0'a, LED (220 Ω ile) 9 numaralı PWM pinine bağlı
void setup() {
  pinMode(9, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  int deger = analogRead(A0);              // 0 - 1023
  int parlaklik = map(deger, 0, 1023, 0, 255);
  analogWrite(9, parlaklik);               // 0 - 255 (PWM)
  float volt = deger * 5.0 / 1023.0;
  Serial.print("A0 = ");
  Serial.print(deger);
  Serial.print("  (");
  Serial.print(volt);
  Serial.println(" V)");
  delay(200);
}
`,
  },
  {
    id: 'chaser',
    name: 'Kayan ışık',
    boards: ['arduino'],
    code: `// 8, 9, 10, 11, 12, 13 numaralı pinlerdeki LED'ler sırayla yanar
int ledler[] = {8, 9, 10, 11, 12, 13};
const int ADET = sizeof(ledler) / sizeof(ledler[0]);

void setup() {
  for (int i = 0; i < ADET; i++) {
    pinMode(ledler[i], OUTPUT);
  }
}

void loop() {
  for (int i = 0; i < ADET; i++) {
    digitalWrite(ledler[i], HIGH);
    delay(120);
    digitalWrite(ledler[i], LOW);
  }
  for (int i = ADET - 2; i > 0; i--) {
    digitalWrite(ledler[i], HIGH);
    delay(120);
    digitalWrite(ledler[i], LOW);
  }
}
`,
  },
  {
    id: 'sevenseg',
    name: '7 segment sayaç (0–9)',
    boards: ['arduino'],
    code: `// Ortak katotlu 7 segment: a-g segmentleri 2..8 pinlerine (her birine 220 Ω), COM -> GND
const int SEG[7] = {2, 3, 4, 5, 6, 7, 8};   // a b c d e f g
const byte RAKAM[10] = {
  0b0111111, 0b0000110, 0b1011011, 0b1001111, 0b1100110,
  0b1101101, 0b1111101, 0b0000111, 0b1111111, 0b1101111
};

void goster(int n) {
  for (int s = 0; s < 7; s++) {
    digitalWrite(SEG[s], bitRead(RAKAM[n], s));
  }
}

void setup() {
  for (int s = 0; s < 7; s++) pinMode(SEG[s], OUTPUT);
}

void loop() {
  for (int n = 0; n <= 9; n++) {
    goster(n);
    delay(800);
  }
}
`,
  },
  {
    id: 'melody',
    name: 'Buzzer melodisi',
    boards: ['arduino'],
    code: `// Buzzer (+) 8 numaralı pine, (−) GND'ye bağlı
int notalar[] = {262, 294, 330, 349, 392, 440, 494, 523};

void setup() {
  Serial.begin(9600);
}

void loop() {
  for (int i = 0; i < 8; i++) {
    Serial.print("Nota: ");
    Serial.println(notalar[i]);
    tone(8, notalar[i], 250);
    delay(300);
  }
  noTone(8);
  delay(1000);
}
`,
  },
  {
    id: 'esp-blink',
    name: 'ESP32 Blink',
    boards: ['esp32'],
    code: `// ESP32: kart üstü mavi LED GPIO 2'de
void setup() {
  pinMode(2, OUTPUT);
  Serial.begin(115200);
}

void loop() {
  digitalWrite(2, HIGH);
  Serial.printf("millis = %lu\\n", millis());
  delay(400);
  digitalWrite(2, LOW);
  delay(400);
}
`,
  },
  {
    id: 'esp-web-led',
    name: 'ESP32 web sunucuyla LED',
    boards: ['esp32'],
    code: `// ESP32 web sunucusu: telefondan/tarayıcıdan LED'i aç-kapat.
// Kartı seç → sağdaki "Wi-Fi → Tarayıcı" sekmesi kartın sayfasını açar.
#include <WiFi.h>
#include <WebServer.h>

const char* AG = "Arcyra-WiFi";   // simülasyondaki ağ
const char* SIFRE = "arcyra123";
const int LED = 23;

WebServer server(80);
bool acik = false;

const char SAYFA[] PROGMEM = R"html(<!DOCTYPE html>
<html><head><meta name="viewport" content="width=device-width">
<style>body{font-family:sans-serif;text-align:center;margin-top:24px}
a{display:inline-block;padding:12px 22px;margin:6px;border-radius:10px;color:#fff;text-decoration:none;font-weight:bold}
.ac{background:#16a34a}.kapa{background:#dc2626}</style></head>
<body><h2>ESP32 LED kontrolü</h2>
<p><a class="ac" href="/ac">AÇ</a><a class="kapa" href="/kapa">KAPA</a></p>
<p>Durum: <b>%DURUM%</b></p></body></html>)html";

void anaSayfa() {
  String s = SAYFA;
  s.replace("%DURUM%", acik ? "AÇIK" : "KAPALI");
  server.send(200, "text/html", s);
}

void ac() {
  acik = true;
  digitalWrite(LED, HIGH);
  anaSayfa();
}

void kapa() {
  acik = false;
  digitalWrite(LED, LOW);
  anaSayfa();
}

void setup() {
  pinMode(LED, OUTPUT);
  Serial.begin(115200);
  WiFi.begin(AG, SIFRE);
  Serial.print("Baglaniyor");
  while (WiFi.status() != WL_CONNECTED) {
    delay(300);
    Serial.print(".");
  }
  Serial.println();
  Serial.print("IP adresi: ");
  Serial.println(WiFi.localIP());
  server.on("/", anaSayfa);
  server.on("/ac", ac);
  server.on("/kapa", kapa);
  server.begin();
  Serial.println("Web sunucusu hazir");
}

void loop() {
  server.handleClient();   // gelen istekleri işle
}
`,
  },
  {
    id: 'esp-web-sensor',
    name: 'ESP32 web termometre (DHT11)',
    boards: ['esp32'],
    code: `// DHT11 ölçümünü web sayfasında göster. Sayfa /veri adresini 2 sn'de bir fetch() ile okur.
#include <WiFi.h>
#include <WebServer.h>
#include <DHT.h>

DHT dht(4, DHT11);
WebServer server(80);

const char SAYFA[] PROGMEM = R"html(<!DOCTYPE html>
<html><head><meta name="viewport" content="width=device-width">
<style>body{font-family:sans-serif;text-align:center;margin-top:20px}
.k{display:inline-block;margin:8px;padding:14px 20px;border-radius:12px;background:#eef2ff}
.d{font-size:34px;font-weight:bold;color:#4338ca}</style></head>
<body><h2>ESP32 hava durumu</h2>
<div class="k">Sıcaklık<div class="d" id="t">--</div></div>
<div class="k">Nem<div class="d" id="h">--</div></div>
<script>
function oku() {
  fetch('/veri').then(function (r) { return r.json(); }).then(function (v) {
    document.getElementById('t').textContent = v.t.toFixed(1) + ' °C';
    document.getElementById('h').textContent = v.h.toFixed(0) + ' %';
  });
}
oku();
setInterval(oku, 2000);
</script></body></html>)html";

void anaSayfa() {
  server.send(200, "text/html", SAYFA);
}

void veri() {
  float t = dht.readTemperature();
  float h = dht.readHumidity();
  String json = "{\\"t\\":" + String(t, 1) + ",\\"h\\":" + String(h, 0) + "}";
  server.send(200, "application/json", json);
}

void setup() {
  Serial.begin(115200);
  dht.begin();
  WiFi.begin("Arcyra-WiFi", "arcyra123");
  while (WiFi.status() != WL_CONNECTED) delay(250);
  Serial.print("Sayfa: http://");
  Serial.println(WiFi.localIP());
  server.on("/", anaSayfa);
  server.on("/veri", veri);
  server.begin();
}

void loop() {
  server.handleClient();
}
`,
  },
  {
    id: 'esp-mqtt',
    name: 'ESP32 MQTT ile uzaktan kontrol',
    boards: ['esp32'],
    code: `// MQTT: buton durumunu "ev/buton" konusuna yayınla, "ev/led" konusundan gelen
// "ac" / "kapa" mesajıyla LED'i sür. Sağdaki Wi-Fi → MQTT sekmesinden mesaj gönderebilirsin.
#include <WiFi.h>
#include <PubSubClient.h>

const int LED = 23;
const int BUTON = 4;

WiFiClient ag;
PubSubClient mqtt(ag);
int sonButon = -1;

void mesajGeldi(char* konu, byte* yuk, unsigned int uzunluk) {
  String mesaj = "";
  for (int i = 0; i < uzunluk; i++) mesaj += (char)yuk[i];
  Serial.println(String(konu) + " <- " + mesaj);
  if (mesaj == "ac") digitalWrite(LED, HIGH);
  if (mesaj == "kapa") digitalWrite(LED, LOW);
}

void baglan() {
  while (!mqtt.connected()) {
    Serial.print("MQTT baglaniyor... ");
    if (mqtt.connect("esp32-salon")) {
      Serial.println("tamam");
      mqtt.subscribe("ev/led");
    } else {
      Serial.println("olmadi, tekrar");
      delay(1000);
    }
  }
}

void setup() {
  pinMode(LED, OUTPUT);
  pinMode(BUTON, INPUT_PULLUP);
  Serial.begin(115200);
  WiFi.begin("Arcyra-WiFi", "arcyra123");
  while (WiFi.status() != WL_CONNECTED) delay(250);
  Serial.println(WiFi.localIP());
  mqtt.setServer("broker.arcyra.local", 1883);
  mqtt.setCallback(mesajGeldi);
}

void loop() {
  baglan();
  mqtt.loop();
  int b = digitalRead(BUTON) == LOW ? 1 : 0;
  if (b != sonButon) {
    sonButon = b;
    mqtt.publish("ev/buton", b ? "basildi" : "birakildi");
  }
  delay(20);
}
`,
  },
  {
    id: 'pi-led',
    name: 'Raspberry Pi LED yakma (RPi.GPIO)',
    boards: ['rpi'],
    code: `# LED (+) GPIO17'ye (fiziksel pin 11), 220 Ω direnç ile GND'ye
import RPi.GPIO as GPIO
import time

LED = 17
GPIO.setmode(GPIO.BCM)
GPIO.setup(LED, GPIO.OUT)

try:
    sayac = 0
    while True:
        GPIO.output(LED, GPIO.HIGH)
        time.sleep(0.5)
        GPIO.output(LED, GPIO.LOW)
        time.sleep(0.5)
        sayac += 1
        print(f"Yanıp sönme: {sayac}")
finally:
    GPIO.cleanup()
`,
  },
  {
    id: 'pi-button',
    name: 'Raspberry Pi buton + LED (gpiozero)',
    boards: ['rpi'],
    code: `# Buton GPIO2 ile GND arasında, LED GPIO17'de (220 Ω ile)
from gpiozero import LED, Button
from time import sleep

led = LED(17)
buton = Button(2)

while True:
    if buton.is_pressed:
        led.on()
    else:
        led.off()
    sleep(0.02)
`,
  },
  {
    id: 'pi-pwm',
    name: 'Raspberry Pi PWM ile yavaş yanma',
    boards: ['rpi'],
    code: `import RPi.GPIO as GPIO
import time

GPIO.setmode(GPIO.BCM)
GPIO.setup(18, GPIO.OUT)
pwm = GPIO.PWM(18, 1000)
pwm.start(0)

while True:
    for dc in range(0, 101, 5):
        pwm.ChangeDutyCycle(dc)
        time.sleep(0.05)
    for dc in range(100, -1, -5):
        pwm.ChangeDutyCycle(dc)
        time.sleep(0.05)
`,
  },
  {
    id: 'pico-blink',
    name: 'Pico Blink (MicroPython)',
    boards: ['pico'],
    code: `# Kart üstü LED ve GP15'e bağlı harici LED birlikte yanıp söner
from machine import Pin
import time

dahili = Pin("LED", Pin.OUT)
led = Pin(15, Pin.OUT)

while True:
    dahili.toggle()
    led.toggle()
    time.sleep(0.5)
`,
  },
  {
    id: 'pico-adc',
    name: 'Pico potansiyometre (ADC + PWM)',
    boards: ['pico'],
    code: `# Potansiyometre orta ucu GP26'ya (ADC0), LED GP15'e (PWM)
from machine import Pin, PWM, ADC
import time

pot = ADC(26)
led = PWM(Pin(15))
led.freq(1000)

while True:
    deger = pot.read_u16()
    led.duty_u16(deger)
    volt = deger * 3.3 / 65535
    print("ADC:", deger, "Gerilim:", round(volt, 2), "V")
    time.sleep(0.2)
`,
  },
  {
    id: 'shift595',
    name: '74HC595 ile 8 LED (sayaç)',
    boards: ['arduino'],
    code: `// 74HC595: SER -> 2, SRCLK -> 3, RCLK -> 4. Çıkışlardaki 8 LED ikili sayar.
const int VERI = 2;
const int SAAT = 3;
const int MANDAL = 4;
byte sayi = 0;

void setup() {
  pinMode(VERI, OUTPUT);
  pinMode(SAAT, OUTPUT);
  pinMode(MANDAL, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  digitalWrite(MANDAL, LOW);
  shiftOut(VERI, SAAT, MSBFIRST, sayi);
  digitalWrite(MANDAL, HIGH);
  Serial.println(sayi, BIN);
  sayi++;
  delay(300);
}
`,
  },
  {
    id: 'servo-pot',
    name: 'Servo + potansiyometre',
    boards: ['arduino'],
    code: `// Potansiyometre (A0) servoyu (pin 9) 0–180° arasında döndürür
#include <Servo.h>
Servo servo;

void setup() {
  servo.attach(9);
  Serial.begin(9600);
}

void loop() {
  int deger = analogRead(A0);
  int aci = map(deger, 0, 1023, 0, 180);
  servo.write(aci);
  Serial.println(aci);
  delay(30);
}
`,
  },
  {
    id: 'lcd-dht',
    name: 'LCD + DHT11 hava durumu',
    boards: ['arduino'],
    code: `// DHT11 DATA -> pin 2, LCD (I2C 0x27) SDA -> A4, SCL -> A5
#include <LiquidCrystal_I2C.h>
#include <DHT.h>
LiquidCrystal_I2C lcd(0x27, 16, 2);
DHT dht(2, DHT11);

void setup() {
  lcd.init();
  lcd.backlight();
  dht.begin();
  lcd.setCursor(0, 0);
  lcd.print("Hava durumu");
  delay(1000);
}

void loop() {
  float t = dht.readTemperature();
  float h = dht.readHumidity();
  lcd.clear();
  lcd.setCursor(0, 0);
  lcd.print("Sicaklik: ");
  lcd.print((int)t);
  lcd.print(" C");
  lcd.setCursor(0, 1);
  lcd.print("Nem: %");
  lcd.print((int)h);
  delay(1000);
}
`,
  },
  {
    id: 'parking',
    name: 'Park sensörü (HC-SR04 + buzzer)',
    boards: ['arduino'],
    code: `// HC-SR04: TRIG -> 9, ECHO -> 10. Buzzer -> 8, LED -> 13.
// Engel yaklaştıkça bip sesi hızlanır.
const int TRIG = 9, ECHO = 10, BUZZER = 8, LED = 13;

long mesafeOlc() {
  digitalWrite(TRIG, LOW);
  delayMicroseconds(2);
  digitalWrite(TRIG, HIGH);
  delayMicroseconds(10);
  digitalWrite(TRIG, LOW);
  long sure = pulseIn(ECHO, HIGH);
  return sure / 58;
}

void setup() {
  pinMode(TRIG, OUTPUT);
  pinMode(ECHO, INPUT);
  pinMode(LED, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  long cm = mesafeOlc();
  Serial.print("Mesafe: ");
  Serial.print(cm);
  Serial.println(" cm");
  if (cm > 0 && cm < 100) {
    tone(BUZZER, 1500, 60);
    digitalWrite(LED, HIGH);
    delay(map(cm, 0, 100, 40, 600));
    digitalWrite(LED, LOW);
  } else {
    delay(200);
  }
}
`,
  },
  {
    id: 'rainbow',
    name: 'NeoPixel gökkuşağı',
    boards: ['arduino'],
    code: `// 12 LED'lik NeoPixel halka, DIN -> pin 6
#include <Adafruit_NeoPixel.h>
Adafruit_NeoPixel halka(12, 6, NEO_GRB + NEO_KHZ800);
long renk = 0;

void setup() {
  halka.begin();
  halka.setBrightness(60);
}

void loop() {
  for (int i = 0; i < 12; i++) {
    long ton = renk + i * 65536L / 12;
    halka.setPixelColor(i, halka.ColorHSV(ton));
  }
  halka.show();
  renk += 1024;
  delay(30);
}
`,
  },
  {
    id: 'stepper',
    name: 'Step motor ileri-geri',
    boards: ['arduino'],
    code: `// ULN2003: IN1 -> 8, IN2 -> 9, IN3 -> 10, IN4 -> 11
#include <Stepper.h>
Stepper motor(2048, 8, 10, 9, 11);

void setup() {
  motor.setSpeed(12);
  Serial.begin(9600);
}

void loop() {
  Serial.println("Ileri ceyrek tur");
  motor.step(512);
  delay(800);
  Serial.println("Geri ceyrek tur");
  motor.step(-512);
  delay(800);
}
`,
  },
  {
    id: 'pico-servo',
    name: 'Pico servo (PWM)',
    boards: ['pico'],
    code: `# Servo sinyali GP15'e, servo 5V -> VBUS, GND -> GND
from machine import Pin, PWM
import time

servo = PWM(Pin(15))
servo.freq(50)

def aci_yaz(aci):
    # 0,5 ms (0°) ... 2,5 ms (180°) darbe
    darbe = 0.5 + aci / 180 * 2.0
    servo.duty_u16(int(darbe / 20 * 65535))

while True:
    for a in range(0, 181, 10):
        aci_yaz(a)
        time.sleep(0.05)
    for a in range(180, -1, -10):
        aci_yaz(a)
        time.sleep(0.05)
`,
  },
  {
    id: 'pi-distance',
    name: 'Raspberry Pi mesafe uyarısı (gpiozero)',
    boards: ['rpi'],
    code: `# HC-SR04: TRIG -> GPIO23, ECHO -> GPIO24 (gerçek devrede ECHO'ya gerilim bölücü koy!)
# LED -> GPIO17: engel 30 cm'den yakınsa yanar.
from gpiozero import DistanceSensor, LED
from time import sleep

sensor = DistanceSensor(echo=24, trigger=23, max_distance=2)
uyari = LED(17)

while True:
    cm = sensor.distance * 100
    print(f"Mesafe: {cm:.0f} cm")
    if cm < 30:
        uyari.on()
    else:
        uyari.off()
    sleep(0.3)
`,
  },
  {
    id: 'oled-dht',
    name: 'OLED sıcaklık göstergesi (DHT11)',
    boards: ['arduino'],
    code: `// DHT11 DATA -> pin 2, OLED (SSD1306, I2C 0x3C) SDA -> A4, SCL -> A5
#include <Adafruit_SSD1306.h>
#include <DHT.h>
Adafruit_SSD1306 ekran(128, 64, &Wire, -1);
DHT dht(2, DHT11);

void setup() {
  ekran.begin(SSD1306_SWITCHCAPVCC, 0x3C);
  dht.begin();
}

void loop() {
  float t = dht.readTemperature();
  float h = dht.readHumidity();
  ekran.clearDisplay();
  ekran.setTextSize(1);
  ekran.setTextColor(SSD1306_WHITE);
  ekran.setCursor(0, 0);
  ekran.println("Hava durumu");
  ekran.drawLine(0, 10, 127, 10, SSD1306_WHITE);
  ekran.setTextSize(2);
  ekran.setCursor(0, 18);
  ekran.print((int)t);
  ekran.println(" C");
  ekran.setCursor(0, 42);
  ekran.print("%");
  ekran.print((int)h);
  // sıcaklık çubuğu
  ekran.drawRect(80, 18, 40, 10, SSD1306_WHITE);
  ekran.fillRect(80, 18, constrain((int)t, 0, 40), 10, SSD1306_WHITE);
  ekran.display();
  delay(1000);
}
`,
  },
  {
    id: 'keypad-lock',
    name: 'Tuş takımı şifreli kilit',
    boards: ['arduino'],
    code: `// Şifreyi yaz ve # ile onayla (doğru şifre: 1234). * ile sil.
// Tuş takımı satırlar 9,8,7,6 — sütunlar 5,4,3,2. Servo -> 10, yeşil LED -> A0, kırmızı LED -> A1
#include <Keypad.h>
#include <Servo.h>
const byte S = 4, K = 4;
char tuslar[S][K] = { {'1','2','3','A'}, {'4','5','6','B'}, {'7','8','9','C'}, {'*','0','#','D'} };
byte satir[S] = {9, 8, 7, 6};
byte sutun[K] = {5, 4, 3, 2};
Keypad tk = Keypad(makeKeymap(tuslar), satir, sutun, S, K);
Servo kilit;
String giris = "";
const String SIFRE = "1234";

void setup() {
  Serial.begin(9600);
  kilit.attach(10);
  kilit.write(0);
  pinMode(A0, OUTPUT);
  pinMode(A1, OUTPUT);
  digitalWrite(A1, HIGH);
  Serial.println("Sifreyi girin, # ile onaylayin");
}

void loop() {
  char t = tk.getKey();
  if (t) {
    if (t == '#') {
      if (giris == SIFRE) {
        Serial.println("Kapi acildi!");
        digitalWrite(A1, LOW);
        digitalWrite(A0, HIGH);
        kilit.write(90);
        delay(3000);
        kilit.write(0);
        digitalWrite(A0, LOW);
        digitalWrite(A1, HIGH);
      } else {
        Serial.println("Yanlis sifre");
      }
      giris = "";
    } else if (t == '*') {
      giris = "";
      Serial.println("Silindi");
    } else {
      giris += t;
      Serial.print("*");
    }
  }
  delay(10);
}
`,
  },
  {
    id: 'encoder-led',
    name: 'Enkoderle LED parlaklığı (kesme)',
    boards: ['arduino'],
    code: `// Enkoder CLK -> 2 (kesme), DT -> 4, SW -> 5. LED (PWM) -> 9
// Düğmeyi çevir: parlaklık değişir. Düğmeye bas: sıfırlanır.
volatile int seviye = 5;

void donus() {
  if (digitalRead(4) != digitalRead(2)) seviye++;
  else seviye--;
  if (seviye > 10) seviye = 10;
  if (seviye < 0) seviye = 0;
}

void setup() {
  Serial.begin(9600);
  pinMode(2, INPUT);
  pinMode(4, INPUT);
  pinMode(5, INPUT_PULLUP);
  pinMode(9, OUTPUT);
  attachInterrupt(digitalPinToInterrupt(2), donus, FALLING);
}

void loop() {
  if (digitalRead(5) == LOW) seviye = 0;
  analogWrite(9, seviye * 25);
  Serial.println(seviye);
  delay(100);
}
`,
  },
  {
    id: 'ir-led',
    name: 'IR kumandayla LED',
    boards: ['arduino'],
    code: `// IR alıcı OUT -> 11. Kumandada 1/2/3 tuşları kırmızı/sarı/yeşil LED'i (5, 6, 7) aç/kapat yapar, 0 hepsini söndürür.
#include <IRremote.hpp>

void setup() {
  Serial.begin(9600);
  IrReceiver.begin(11, ENABLE_LED_FEEDBACK);
  pinMode(5, OUTPUT);
  pinMode(6, OUTPUT);
  pinMode(7, OUTPUT);
}

void loop() {
  if (IrReceiver.decode()) {
    int k = IrReceiver.decodedIRData.command;
    Serial.println(k, HEX);
    if (k == 0x0C) digitalWrite(5, !digitalRead(5));
    if (k == 0x18) digitalWrite(6, !digitalRead(6));
    if (k == 0x5E) digitalWrite(7, !digitalRead(7));
    if (k == 0x16) {
      digitalWrite(5, LOW);
      digitalWrite(6, LOW);
      digitalWrite(7, LOW);
    }
    IrReceiver.resume();
  }
  delay(20);
}
`,
  },
  {
    id: 'tm1637-clock',
    name: 'TM1637 saat / sayaç',
    boards: ['arduino'],
    code: `// TM1637 CLK -> 2, DIO -> 3. Dakika:saniye sayacı (iki nokta yanıp söner).
#include <TM1637Display.h>
TM1637Display ekran(2, 3);

void setup() {
  ekran.setBrightness(5);
  ekran.clear();
}

void loop() {
  unsigned long s = millis() / 1000;
  int dk = (s / 60) % 60;
  int sn = s % 60;
  int nokta = (millis() / 500) % 2 ? 0b01000000 : 0;
  ekran.showNumberDecEx(dk * 100 + sn, nokta, true);
  delay(100);
}
`,
  },
  {
    id: 'max7219-scroll',
    name: 'LED matris kayan kalp',
    boards: ['arduino'],
    code: `// MAX7219 DIN -> 12, CLK -> 11, CS -> 10. Kalp deseni sağdan sola kayar.
#include <LedControl.h>
LedControl lc = LedControl(12, 11, 10, 1);
byte kalp[8] = {
  0b00000000,
  0b01100110,
  0b11111111,
  0b11111111,
  0b01111110,
  0b00111100,
  0b00011000,
  0b00000000
};
int kayma = 0;

void setup() {
  lc.shutdown(0, false);
  lc.setIntensity(0, 8);
  lc.clearDisplay(0);
}

void loop() {
  for (int r = 0; r < 8; r++) {
    int satir = kalp[r];
    int k = kayma % 16 - 8;
    int v = k >= 0 ? (satir << k) : (satir >> -k);
    lc.setRow(0, r, v & 0xFF);
  }
  kayma++;
  delay(120);
}
`,
  },
  {
    id: 'mpu-level',
    name: 'MPU6050 su terazisi',
    boards: ['arduino'],
    code: `// MPU6050 SDA -> A4, SCL -> A5. LED'ler: sol 5, orta 6, sağ 7.
// Panelden X eğimini değiştir: ortadaki yeşil LED terazi düzken yanar.
#include <MPU6050_light.h>
MPU6050 mpu(Wire);

void setup() {
  Serial.begin(9600);
  Wire.begin();
  mpu.begin();
  pinMode(5, OUTPUT);
  pinMode(6, OUTPUT);
  pinMode(7, OUTPUT);
}

void loop() {
  mpu.update();
  float a = mpu.getAngleX();
  digitalWrite(5, a < -3);
  digitalWrite(6, a >= -3 && a <= 3);
  digitalWrite(7, a > 3);
  Serial.println((int)a);
  delay(100);
}
`,
  },
  {
    id: 'bt-led',
    name: 'Bluetooth ile LED (HC-05)',
    boards: ['arduino'],
    code: `// HC-05 TXD -> 10, RXD -> 11. Telefondan "1" gönder: LED (13) yanar, "0": söner.
#include <SoftwareSerial.h>
SoftwareSerial bt(10, 11);

void setup() {
  bt.begin(9600);
  pinMode(13, OUTPUT);
  bt.println("Hazir. 1 = ac, 0 = kapat");
}

void loop() {
  if (bt.available()) {
    char k = bt.read();
    if (k == '1') {
      digitalWrite(13, HIGH);
      bt.println("LED acik");
    }
    if (k == '0') {
      digitalWrite(13, LOW);
      bt.println("LED kapali");
    }
  }
  delay(10);
}
`,
  },
  {
    id: 'serial-cmd',
    name: 'Seri porttan komut',
    boards: ['arduino'],
    code: `// Seri port kutusuna komut yaz ve Gönder:
//   ac          -> LED (9) yanar
//   kapat       -> LED söner
//   parlak 0-255 -> PWM parlaklığı
void setup() {
  Serial.begin(9600);
  pinMode(9, OUTPUT);
  Serial.println("Komutlar: ac, kapat, parlak <0-255>");
}

void loop() {
  if (Serial.available()) {
    String komut = Serial.readStringUntil('\\n');
    komut.trim();
    if (komut == "ac") {
      digitalWrite(9, HIGH);
      Serial.println("LED acildi");
    } else if (komut == "kapat") {
      digitalWrite(9, LOW);
      Serial.println("LED kapandi");
    } else if (komut.startsWith("parlak")) {
      int p = komut.substring(7).toInt();
      analogWrite(9, constrain(p, 0, 255));
      Serial.print("Parlaklik: ");
      Serial.println(p);
    } else {
      Serial.print("Bilinmeyen komut: ");
      Serial.println(komut);
    }
  }
}
`,
  },
  {
    id: 'rfid-lock',
    name: 'RFID kapı kilidi (RC522)',
    boards: ['arduino'],
    code: `// RC522: SDA→10, SCK→13, MOSI→11, MISO→12, RST→9, 3.3V→3V3, GND→GND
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
`,
  },
  {
    id: 'nrf-tx',
    name: 'nRF24 verici (sayaç gönderir)',
    boards: ['arduino'],
    code: `// nRF24L01: CE→9, CSN→10, SCK→13, MOSI→11, MISO→12, VCC→3V3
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
  bool ok = radio.write(&sayac, sizeof(sayac));
  Serial.print(sayac);
  Serial.println(ok ? " gonderildi" : " alici yok");
  delay(1000);
}
`,
  },
  {
    id: 'nrf-rx',
    name: 'nRF24 alıcı',
    boards: ['arduino'],
    code: `// Verici ile aynı adres ve kanal
RF24 radio(9, 10);
const byte adres[6] = "00001";

void setup() {
  Serial.begin(9600);
  radio.begin();
  radio.openReadingPipe(0, adres);
  radio.setPALevel(RF24_PA_MIN);
  radio.startListening();
  pinMode(13, OUTPUT);
}

void loop() {
  if (radio.available()) {
    int gelen = 0;
    radio.read(&gelen, sizeof(gelen));
    Serial.print("Alindi: ");
    Serial.println(gelen);
    digitalWrite(13, gelen % 2);
  }
}
`,
  },
  {
    id: 'rtc-clock',
    name: 'Saat (DS3231)',
    boards: ['arduino'],
    code: `// DS3231: SDA→A4, SCL→A5, VCC→5V, GND→GND
RTC_DS3231 rtc;
const char* gunler[7] = {"Pazar", "Pazartesi", "Sali", "Carsamba", "Persembe", "Cuma", "Cumartesi"};

void iki(int v) {
  if (v < 10) Serial.print('0');
  Serial.print(v);
}

void setup() {
  Serial.begin(9600);
  if (!rtc.begin()) Serial.println("RTC bulunamadi!");
  // saati derleme anına ayarlamak için:  rtc.adjust(DateTime(F(__DATE__), F(__TIME__)));
}

void loop() {
  DateTime simdi = rtc.now();
  iki(simdi.day()); Serial.print('.'); iki(simdi.month()); Serial.print('.'); Serial.print(simdi.year());
  Serial.print("  "); iki(simdi.hour()); Serial.print(':'); iki(simdi.minute()); Serial.print(':'); iki(simdi.second());
  Serial.print("  "); Serial.print(gunler[simdi.dayOfTheWeek()]);
  Serial.print("  "); Serial.print(rtc.getTemperature()); Serial.println(" C");
  delay(1000);
}
`,
  },
  {
    id: 'sd-logger',
    name: 'SD kart veri kaydı',
    boards: ['arduino'],
    code: `// SD modülü: CS→4, SCK→13, MOSI→11, MISO→12. A0'daki sensörü her saniye karta yazar.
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
`,
  },
  {
    id: 'weather-bmp',
    name: 'Hava istasyonu (BMP280 + BH1750)',
    boards: ['arduino'],
    code: `// I2C: SDA→A4, SCL→A5 (iki sensör aynı hatta)
Adafruit_BMP280 bmp;
BH1750 isik;

void setup() {
  Serial.begin(9600);
  if (!bmp.begin(0x76)) Serial.println("BMP280 yok");
  isik.begin();
}

void loop() {
  Serial.print("Sicaklik: "); Serial.print(bmp.readTemperature()); Serial.print(" C  ");
  Serial.print("Basinc: "); Serial.print(bmp.readPressure() / 100.0); Serial.print(" hPa  ");
  Serial.print("Yukseklik: "); Serial.print(bmp.readAltitude(1013.25)); Serial.print(" m  ");
  Serial.print("Isik: "); Serial.print(isik.readLightLevel()); Serial.println(" lx");
  delay(2000);
}
`,
  },
  {
    id: 'l298n-car',
    name: 'L298N ile iki motor (ileri/geri/dön)',
    boards: ['arduino'],
    code: `// L298N: ENA→5, IN1→7, IN2→8, IN3→9, IN4→10, ENB→6 (ENA/ENB PWM)
const int ENA = 5, IN1 = 7, IN2 = 8, IN3 = 9, IN4 = 10, ENB = 6;

void motorlar(int sol, int sag) {      // -255 .. 255
  digitalWrite(IN1, sol > 0); digitalWrite(IN2, sol < 0); analogWrite(ENA, abs(sol));
  digitalWrite(IN3, sag > 0); digitalWrite(IN4, sag < 0); analogWrite(ENB, abs(sag));
}

void setup() {
  int p[] = {ENA, IN1, IN2, IN3, IN4, ENB};
  for (int i = 0; i < 6; i++) pinMode(p[i], OUTPUT);
  Serial.begin(9600);
}

void loop() {
  Serial.println("Ileri");   motorlar(200, 200);  delay(2000);
  Serial.println("Sola don"); motorlar(-150, 150); delay(1000);
  Serial.println("Geri");    motorlar(-200, -200); delay(2000);
  Serial.println("Dur");     motorlar(0, 0);      delay(1000);
}
`,
  },
  {
    id: 'sevseg4-count',
    name: '4 haneli gösterge (çoklama)',
    boards: ['arduino'],
    code: `// Segmentler a..g, dp → 2..9 (her birine 1 kΩ: hane pini 8 segmentin akımını taşır), haneler D1..D4 → 10..13 (ortak katot)
const int SEG[8] = {2, 3, 4, 5, 6, 7, 8, 9};
const int DIG[4] = {10, 11, 12, 13};
const byte RAKAM[10] = {0x3F, 0x06, 0x5B, 0x4F, 0x66, 0x6D, 0x7D, 0x07, 0x7F, 0x6F};
int sayi = 0;
unsigned long son = 0;

void hane(int d, int r) {
  for (int s = 0; s < 8; s++) digitalWrite(SEG[s], (RAKAM[r] >> s) & 1);
  digitalWrite(DIG[d], LOW);    // bu haneyi yak
  delay(4);
  digitalWrite(DIG[d], HIGH);   // söndür (göz kalıcılığı)
}

void setup() {
  for (int i = 0; i < 8; i++) pinMode(SEG[i], OUTPUT);
  for (int i = 0; i < 4; i++) { pinMode(DIG[i], OUTPUT); digitalWrite(DIG[i], HIGH); }
}

void loop() {
  if (millis() - son >= 100) { son = millis(); sayi = (sayi + 1) % 10000; }
  int v = sayi;
  for (int d = 3; d >= 0; d--) { hane(d, v % 10); v /= 10; }
}
`,
  },
  {
    id: 'gas-alarm',
    name: 'Gaz alarmı (MQ-2 + röle + buzzer)',
    boards: ['arduino'],
    code: `// MQ-2 AO→A0, buzzer→8, röle modülü IN→7 (LOW ile çeker) → havalandırma fanı
const int ESIK = 400;          // analog eşik (0-1023)
bool alarm = false;

void setup() {
  Serial.begin(9600);
  pinMode(8, OUTPUT);
  pinMode(7, OUTPUT);
  digitalWrite(7, HIGH);        // röle kapalı
  Serial.println("Sensor isiniyor...");
  delay(1000);
}

void loop() {
  int gaz = analogRead(A0);
  Serial.print("Gaz: ");
  Serial.println(gaz);
  if (gaz > ESIK && !alarm) {
    alarm = true;
    Serial.println("!!! GAZ ALGILANDI - fan acildi");
    digitalWrite(7, LOW);       // fan çalışsın
  } else if (gaz < ESIK - 50 && alarm) {
    alarm = false;
    Serial.println("Hava temiz - fan kapandi");
    digitalWrite(7, HIGH);
    noTone(8);
  }
  if (alarm) tone(8, millis() % 500 < 250 ? 2000 : 1500);
  delay(200);
}
`,
  },
  {
    id: 'clap-led',
    name: 'Alkışla LED (ses sensörü)',
    boards: ['arduino'],
    code: `// KY-038 ses sensörü: DO → 2, LED → 13. Her alkışta LED yanar/söner.
// Telefonda: sensörü seç → "Telefonun sensörünü kullan: mikrofon", sonra alkışla!
bool acik = false;
unsigned long son = 0;

void setup() {
  Serial.begin(9600);
  pinMode(2, INPUT);
  pinMode(13, OUTPUT);
  Serial.println("Alkisla...");
}

void loop() {
  if (digitalRead(2) == HIGH && millis() - son > 400) {
    son = millis();
    acik = !acik;
    digitalWrite(13, acik);
    Serial.println(acik ? "Isik acik" : "Isik kapali");
  }
}
`,
  },
  {
    id: 'tilt-servo',
    name: 'Eğimle servo (MPU6050)',
    boards: ['arduino'],
    code: `// MPU6050 (I2C A4/A5) eğimi servoyu (pin 9) döndürür.
// Telefonda: MPU6050'yi seç → "Telefonun sensörünü kullan: eğim", telefonu sağa-sola yatır.
MPU6050 mpu(Wire);
Servo servo;

void setup() {
  Serial.begin(9600);
  Wire.begin();
  mpu.begin();
  servo.attach(9);
}

void loop() {
  mpu.update();
  float aci = mpu.getAngleX();
  int hedef = constrain(map(aci, -60, 60, 0, 180), 0, 180);
  servo.write(hedef);
  Serial.print("Egim: ");
  Serial.print(aci);
  Serial.print("  Servo: ");
  Serial.println(hedef);
  delay(50);
}
`,
  },
  {
    id: 'compass-lcd',
    name: 'Dijital pusula (QMC5883L + LCD)',
    boards: ['arduino'],
    code: `// QMC5883L ve I2C LCD aynı hatta: SDA → A4, SCL → A5
QMC5883LCompass pusula;
LiquidCrystal_I2C lcd(0x27, 16, 2);
const char* yonler[8] = {"K", "KD", "D", "GD", "G", "GB", "B", "KB"};

void setup() {
  pusula.init();
  lcd.init();
  lcd.backlight();
}

void loop() {
  pusula.read();
  int a = pusula.getAzimuth();
  int y = ((a + 22) % 360) / 45;
  lcd.setCursor(0, 0);
  lcd.print("Yon: ");
  lcd.print(a);
  lcd.print((char)223);
  lcd.print("   ");
  lcd.setCursor(0, 1);
  lcd.print(yonler[y]);
  lcd.print("        ");
  delay(200);
}
`,
  },
  {
    id: 'gps-serial',
    name: 'GPS konum (NEO-6M + TinyGPS)',
    boards: ['arduino'],
    code: `// NEO-6M: TX → 4 (SoftwareSerial RX), RX → 3, VCC → 5V
SoftwareSerial gpsSeri(4, 3);
TinyGPSPlus gps;

void setup() {
  Serial.begin(9600);
  gpsSeri.begin(9600);
  Serial.println("Uydu araniyor...");
}

void loop() {
  while (gpsSeri.available() > 0) {
    if (gps.encode(gpsSeri.read())) {
      if (gps.location.isValid()) {
        Serial.print("Enlem: ");
        Serial.print(gps.location.lat(), 6);
        Serial.print("  Boylam: ");
        Serial.print(gps.location.lng(), 6);
        Serial.print("  Uydu: ");
        Serial.print(gps.satellites.value());
        Serial.print("  Hiz: ");
        Serial.print(gps.speed.kmph());
        Serial.println(" km/sa");
      } else {
        Serial.println("Konum yok (uydu bekleniyor)");
      }
    }
  }
}
`,
  },
  {
    id: 'shake-alarm',
    name: 'Sallayınca alarm (SW-420)',
    boards: ['arduino'],
    code: `// SW-420: DO → 2, buzzer → 8, kırmızı LED → 13
// Telefonda: sensörü seç → "Telefonun sensörünü kullan: sallama", telefonu salla.
int sayac = 0;

void setup() {
  Serial.begin(9600);
  pinMode(2, INPUT);
  pinMode(8, OUTPUT);
  pinMode(13, OUTPUT);
}

void loop() {
  if (digitalRead(2) == HIGH) {
    sayac++;
    Serial.print("Sarsinti! #");
    Serial.println(sayac);
    digitalWrite(13, HIGH);
    tone(8, 2500, 300);
    delay(400);
    digitalWrite(13, LOW);
  }
}
`,
  },
];

const DEFAULT = { arduino: 'blink', esp32: 'esp-blink', rpi: 'pi-led', pico: 'pico-blink' };

/** Kart ailesi için varsayılan program. */
export function defaultExample(family) {
  return EXAMPLES.find((e) => e.id === DEFAULT[family]) || EXAMPLES.find((e) => e.boards.includes(family));
}

export function examplesFor(family) {
  return EXAMPLES.filter((e) => e.boards.includes(family));
}
