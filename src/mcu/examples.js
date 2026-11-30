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
];

const DEFAULT = { arduino: 'blink', esp32: 'esp-blink', rpi: 'pi-led', pico: 'pico-blink' };

/** Kart ailesi için varsayılan program. */
export function defaultExample(family) {
  return EXAMPLES.find((e) => e.id === DEFAULT[family]) || EXAMPLES.find((e) => e.boards.includes(family));
}

export function examplesFor(family) {
  return EXAMPLES.filter((e) => e.boards.includes(family));
}
