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
];

const DEFAULT = { arduino: 'blink', esp32: 'esp-blink', rpi: 'pi-led', pico: 'pico-blink' };

/** Kart ailesi için varsayılan program. */
export function defaultExample(family) {
  return EXAMPLES.find((e) => e.id === DEFAULT[family]) || EXAMPLES.find((e) => e.boards.includes(family));
}

export function examplesFor(family) {
  return EXAMPLES.filter((e) => e.boards.includes(family));
}
