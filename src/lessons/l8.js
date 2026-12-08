// Seviye 8 — Sensörler ve modüller
// Mesafe, sıcaklık/nem, hareket/ışık sensörleri; LCD ekran, servo/step motor ve röle modülü.
import { ldrR } from '../parts/basic.js';
import { lab, withCode, first, comps, lastNum, serialHas, high, low, hasCode, noError, stateOf, lcdText, I, sketch, sym, plot, ARROW_DEF } from './kit.js';

// ------------------------------------------------------------------ 8.1 mesafe: başlangıç ve çözüm kodu

const PARK_CODE = `// HC-SR04: TRIG -> 9, ECHO -> 10. Buzzer -> 8, LED -> 13.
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
  // GÖREV: cm 30'dan küçükse seri porta "YAKIN" yazdır.

  if (cm > 0 && cm < 100) {
    tone(BUZZER, 1500, 60);
    digitalWrite(LED, HIGH);
    delay(map(cm, 0, 100, 40, 600));
    digitalWrite(LED, LOW);
  } else {
    delay(200);
  }
}
`;
const PARK_SOL = PARK_CODE.replace('  // GÖREV: cm 30\'dan küçükse seri porta "YAKIN" yazdır.\n', '  if (cm < 30) Serial.println("YAKIN");\n');

// ------------------------------------------------------------------ 8.2 DHT11 + LM35

const TEMP2_CODE = `// DHT11 DATA -> 2 (dijital), LM35 Vout -> A0 (analog)
#include <DHT.h>
DHT dht(2, DHT11);

void setup() {
  Serial.begin(9600);
  dht.begin();
}

void loop() {
  float t1 = dht.readTemperature();
  float nem = dht.readHumidity();
  int okunan = analogRead(A0);
  float t2 = okunan * 500.0 / 1023;
  Serial.print("DHT: ");
  Serial.print(t1);
  Serial.print(" C  Nem: %");
  Serial.println(nem);
  Serial.print("LM35: ");
  Serial.println(t2);
  delay(1000);
}
`;

// ------------------------------------------------------------------ 8.3 PIR + LDR

const NIGHT_CODE = `// PIR OUT -> 2, LDR bölücü -> A0 (aydınlık = büyük sayı), lamba (LED) -> 13
void setup() {
  Serial.begin(9600);
  pinMode(2, INPUT);
  pinMode(13, OUTPUT);
}

void loop() {
  int isik = analogRead(A0);
  int hareket = digitalRead(2);
  Serial.print("Isik: ");
  Serial.print(isik);
  Serial.print("  Hareket: ");
  Serial.println(hareket);
  // GÖREV: lamba yalnızca KARANLIKTA (isik < 500) ve hareket varken yansın.
  if (hareket == HIGH) {
    digitalWrite(13, HIGH);
  } else {
    digitalWrite(13, LOW);
  }
  delay(200);
}
`;
const NIGHT_SOL = NIGHT_CODE.replace('if (hareket == HIGH) {', 'if (hareket == HIGH && isik < 500) {');

// ------------------------------------------------------------------ 8.4 LCD

const LCD_CODE = `// DHT11 DATA -> pin 2, LCD (I2C 0x27) SDA -> A4, SCL -> A5
#include <LiquidCrystal_I2C.h>
#include <DHT.h>
LiquidCrystal_I2C lcd(0x27, 16, 2);
DHT dht(2, DHT11);

void setup() {
  lcd.init();
  lcd.backlight();
  dht.begin();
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
  // GÖREV: nem 60'tan azsa satırın sonuna " OK", değilse " NEM!" yaz.

  delay(1000);
}
`;
const LCD_SOL = LCD_CODE.replace('  // GÖREV: nem 60\'tan azsa satırın sonuna " OK", değilse " NEM!" yaz.\n', '  if (h < 60) lcd.print(" OK");\n  else lcd.print(" NEM!");\n');

// ------------------------------------------------------------------ 8.5 servo

const SERVO_CODE = `// Potansiyometre (A0) servoyu (pin 9) döndürür
#include <Servo.h>
Servo servo;

void setup() {
  servo.attach(9);
  Serial.begin(9600);
}

void loop() {
  int deger = analogRead(A0);
  int aci = map(deger, 0, 1023, 0, 180);
  // GÖREV: açıyı 30..150 arasında sınırla (mekanik dayanak koruması).

  servo.write(aci);
  Serial.print("Aci: ");
  Serial.println(aci);
  delay(30);
}
`;
const SERVO_SOL = SERVO_CODE.replace('  // GÖREV: açıyı 30..150 arasında sınırla (mekanik dayanak koruması).\n', '  aci = constrain(aci, 30, 150);\n');

// ------------------------------------------------------------------ yardımcılar

const lit13 = (x) => high(x, 13);
const servoAngle = (x) => stateOf(x, 'servo')?.angle;

// ------------------------------------------------------------------ konu anlatımı: sayılar ve şekiller

 // simülatördeki dönüş hızı, °/s

// ------------------------------------------------------------------ konu anlatımları

export const L8 = [
  // ------------------------------------------------------------------ 8.1
  {
    id: 'l8-mesafe',
    level: 8,
    title: '8.1 Ultrasonik mesafe sensörü (HC-SR04)',
    tagline: 'Sesin yankısıyla ölçmek',
    duration: '25 dk',
    parts: ['Arduino Uno', 'HC-SR04', 'Buzzer', 'LED'],
    goals: ['Yankı süresinden mesafe hesaplamak', '`pulseIn` ile darbe süresi ölçmek', 'Mesafeye göre karar veren program yazmak'],
    setup: () => withCode('Park sensörü', PARK_CODE),
    setupText: 'HC-SR04 (TRIG 9, ECHO 10), buzzer (8) ve LED (13) hazır. Engel **60 cm** uzakta. Kart mesafeyi seri porta yazıyor.',
    steps: [
      { kind: 'measure', text: 'Kartı seç ve seri portta okunan **mesafeyi** yaz.', unit: 'cm', answer: (x) => lastNum(x, /Mesafe: (\d+)/), tol: 0.05, abs: 2, why: 'Sensör 60 cm’deki engeli görüyor; tam sayı bölme yüzünden ±1 cm fark olabilir.' },
      { kind: 'calc', text: 'Engel 60 cm uzaktayken ECHO pini kaç **µs** HIGH kalır?', unit: 'µs', answer: 60 * 58, tol: 0.03, why: '60 × 58 = 3480 µs ≈ 3,5 ms. Ses bu sürede 2 × 60 cm yol alır.' },
      { text: 'Sensörü seç ve **mesafeyi 25 cm** yap. Seri portta yaklaşık 25 cm görünmeli.', hint: 'HC-SR04’e tıkla → sağ panelde “Mesafe” kaydırıcısı.', check: (x) => { const d = lastNum(x, /Mesafe: (\d+)/); return first(x, 'hcsr04').props.distance <= 30 && d != null && d >= 22 && d <= 28; }, why: 'Engel yaklaştı, yankı daha çabuk döndü: 25 × 58 ≈ 1450 µs.' },
      { kind: 'predict', text: 'Engel yaklaştıkça bip sesleri arasındaki süre ne olur? (`delay(map(cm, 0, 100, 40, 600))`)', options: ['Uzar', 'Kısalır', 'Değişmez'], answer: 1, why: 'map küçük mesafeyi küçük gecikmeye çevirir: 25 cm → 180 ms, 80 cm → 488 ms. Bip hızlanır.' },
      { text: '**Kod görevi:** mesafe **30 cm’den küçükse** seri porta `YAKIN` yazdır. Mesafeyi 25 cm’de bırak.', code: true, solution: PARK_SOL, check: (x) => first(x, 'hcsr04').props.distance < 30 && hasCode(x, /YAKIN/) && serialHas(x, 'YAKIN') && noError(x), why: 'Ölçüm → karar zinciri: gerçek park sensörleri de mesafe eşiklerine göre farklı uyarılar verir.' },
    ],
    quiz: [
      { q: 'ECHO pini 1160 µs HIGH kaldı. Mesafe?', options: ['10 cm', '20 cm', '40 cm', '58 cm'], answer: 1, explain: '1160 / 58 = 20 cm.' },
      { q: 'Süre neden ikiye bölünür (58 sayısının kaynağı)?', options: ['Sensör iki darbe gönderir', 'Ses engele gidip geri döner', 'Arduino yavaştır', 'Ses hızı yarıya iner'], answer: 1, explain: 'Ölçülen süre gidiş + dönüş süresidir.' },
      { q: 'HC-SR04’ün ECHO çıkışını 3,3 V’luk bir karta bağlarken ne yapılmalı?', options: ['Hiçbir şey', 'Gerilim bölücü kullanılmalı', 'Pil eklenmeli', 'Kondansatör seri bağlanmalı'], answer: 1, explain: '5 V’u 3,3 V’a indirmek için iki dirençli bölücü yeterlidir.' },
    ],
    summary: ['HC-SR04 sesin yankı süresini ölçer.', '**cm = µs / 58** (gidiş + dönüş).', '`pulseIn(ECHO, HIGH)` darbe süresini verir.', 'ECHO 5 V’tur; 3,3 V kartlarda bölücü gerekir.'],
    further: 'Ses hızı sıcaklıkla değişir (≈ 331 + 0,6·T m/s). Bir LM35 ekleyip mesafe hesabını sıcaklığa göre düzelt.',
  },

  // ------------------------------------------------------------------ 8.2
  {
    id: 'l8-sicaklik',
    level: 8,
    title: '8.2 Sıcaklık ve nem: DHT11 ile LM35',
    tagline: 'Dijital ve analog sensör karşılaştırması',
    duration: '25 dk',
    parts: ['Arduino Uno', 'DHT11', 'LM35'],
    goals: ['Dijital (tek telli protokol) ve analog sensör farkını görmek', 'Kütüphane ile sensör okumak', 'Sensör seçerken doğruluk ve hızı değerlendirmek'],
    setup() {
      const L = lab();
      const uno = L.add('uno', { code: TEMP2_CODE }, -5, 0);
      const d = L.add('dht11', { temperature: 24, humidity: 45 }, 6, -6);
      L.wire(L.T(d, 'VCC'), L.T(uno, '5V'), 'red');
      L.wire(L.T(d, 'GND'), L.T(uno, 'GND'), 'black');
      L.wire(L.T(d, 'DATA'), L.T(uno, '2'), 'yellow');
      const s = L.add('lm35', { temperature: 24 }, 6, 5);
      L.wire(L.T(s, '+Vs'), L.T(uno, '5V'), 'red');
      L.wire(L.T(s, 'GND'), L.T(uno, 'GND'), 'black');
      L.wire(L.T(s, 'Vout'), L.T(uno, 'A0'), 'green');
      return L.c;
    },
    setupText: 'DHT11 dijital pin **2**’de, LM35 analog **A0**’da. Program ikisini de saniyede bir seri porta yazıyor.',
    steps: [
      { kind: 'measure', text: 'Seri porttaki **nem** değerini yaz.', unit: '%', answer: (x) => lastNum(x, /Nem: %([\d.]+)/), tol: 0.05, abs: 1, why: 'DHT11 nemi de ölçer; LM35 yalnızca sıcaklık ölçebilir.' },
      { text: 'DHT11’in sıcaklığını **30 °C** yap; seri portta `DHT: 30` görünsün.', hint: 'DHT11’e tıkla → Sıcaklık kaydırıcısı. Değer en geç 1 saniyede yenilenir.', check: (x) => { const t = lastNum(x, /DHT: ([\d.]+)/); return t != null && Math.abs(t - 30) < 1; }, why: 'Dijital sensör sonucu sayı olarak gönderdi; ADC yuvarlaması yok.' },
      { kind: 'calc', text: 'LM35 30 °C’tayken `analogRead(A0)` kaç okur?', unit: '', answer: (0.3 / 5) * 1023, tol: 0.03, why: '30 °C × 10 mV = 0,30 V → 0,30 / 5 × 1023 ≈ 61.' },
      { text: 'LM35’i de **30 °C** yap ve iki sensörün aynı sıcaklığı gösterdiğini gör.', check: (x) => { const t = lastNum(x, /LM35: ([\d.]+)/); return first(x, 'lm35').props.temperature >= 29 && t != null && Math.abs(t - 30) < 1; }, why: 'LM35 okuması 61 × 500 / 1023 ≈ 29,8 °C: ADC basamağı (~0,5 °C) kadar küçük bir fark kalabilir.' },
      { kind: 'predict', text: 'Hem sıcaklık hem nem ölçen, 10 m kabloyla bağlanacak bir sera sensörü için hangisi daha uygun?', options: ['LM35', 'DHT11 / DHT22', 'İkisi de aynı'], answer: 1, why: 'Dijital veri uzun kabloda gürültüden az etkilenir ve DHT nemi de ölçer.' },
    ],
    quiz: [
      { q: 'DHT11 hangi bilgiyi verir?', options: ['Yalnızca sıcaklık', 'Sıcaklık ve bağıl nem', 'Basınç', 'Işık'], answer: 1, explain: 'DHT11/22 sıcaklık + nem sensörüdür.' },
      { q: 'DHT11’i en sık ne kadar aralıkla okumalısın?', options: ['1 ms', '10 ms', '1 s', '1 dakika'], answer: 2, explain: 'Sensör ölçümü yenilemek için ~1 s ister.' },
      { q: 'LM35 neden analog bir sensördür?', options: ['Kütüphane gerektirir', 'Sıcaklıkla orantılı gerilim verir', 'Nem ölçer', 'I2C kullanır'], answer: 1, explain: 'Çıkışı 10 mV/°C gerilimdir; ADC ile okunur.' },
    ],
    summary: ['Analog sensör: gerilim → ADC → hesap.', 'Dijital sensör: sonucu protokolle sayı olarak yollar (kütüphane okur).', 'DHT11: sıcaklık + nem, ±2 °C, en fazla 1 Hz.', 'Seçim: aralık, doğruluk, hız, kablo boyu, fiyat.'],
  },

  // ------------------------------------------------------------------ 8.3
  {
    id: 'l8-hareket',
    level: 8,
    title: '8.3 Hareket ve ışık: PIR + LDR ile akıllı lamba',
    tagline: 'İki sensörü birlikte kullanmak',
    duration: '25 dk',
    parts: ['Arduino Uno', 'PIR (HC-SR501)', 'LDR', 'LED'],
    goals: ['PIR sensörünün çıkışını ve bekleme süresini anlamak', 'LDR ile karanlığı algılamak', 'İki koşulu `&&` ile birleştirmek'],
    setup() {
      const L = lab();
      const uno = L.add('uno', { code: NIGHT_CODE }, -5, 0);
      const pir = L.add('pir', { motion: false, hold: 2 }, 6, -7);
      L.wire(L.T(pir, 'VCC'), L.T(uno, '5V'), 'red');
      L.wire(L.T(pir, 'GND'), L.T(uno, 'GND'), 'black');
      L.wire(L.T(pir, 'OUT'), L.T(uno, '2'), 'yellow');
      const ldr = L.add('ldr', { lux: 300 }, 6, 0, 1);
      const rb = L.add('resistor', { resistance: 10000 }, 9, 2, 1);
      L.wire(L.T(ldr, 0), L.T(uno, '5V'), 'red');
      L.wire(L.T(ldr, 1), L.T(uno, 'A0'), 'green');
      L.wire(L.T(rb, 0), L.T(uno, 'A0'), 'green');
      L.wire(L.T(rb, 1), L.T(uno, 'GND'), 'black');
      const r = L.add('resistor', { resistance: 220 }, 6, 7);
      const led = L.add('led', { color: 'white' }, 10, 8, 1);
      L.wire(L.T(uno, '13'), L.T(r, 0), 'orange');
      L.wire(L.T(r, 1), L.T(led, 'Anot'), 'orange');
      L.wire(L.T(led, 'Katot'), L.T(uno, 'GND'), 'black');
      return L.c;
    },
    setupText: 'PIR çıkışı pin **2**’de, LDR + 10 kΩ bölücü **A0**’da, lamba (beyaz LED) pin **13**’te. Şimdilik lamba yalnızca harekete bakıyor.',
    steps: [
      { text: 'PIR sensörünü seç ve **hareketi aç**: lamba yansın.', hint: 'PIR’e tıkla → “Hareket” anahtarı.', check: (x) => first(x, 'pir').props.motion && lit13(x), why: 'PIR çıkışı HIGH oldu, program lambayı yaktı.' },
      { kind: 'measure', text: 'Seri porttaki **Isik** değerini yaz (300 lüks).', unit: '', answer: (x) => lastNum(x, /Isik: (\d+)/), tol: 0.03, abs: 4, why: 'LDR’nin direnci ile 10 kΩ’un oranı A0 gerilimini belirliyor.' },
      { text: '**Kod görevi:** lamba yalnızca **karanlıkta** (`isik < 500`) ve hareket varken yansın. Sonra LDR’yi **5 lükse** (gece) indir; hareket açıkken lamba yanmalı.', code: true, solution: NIGHT_SOL, check: (x) => first(x, 'ldr').props.lux <= 20 && first(x, 'pir').props.motion && lit13(x) && hasCode(x, /&&/) && noError(x), why: 'İki koşul da sağlandı: karanlık VE hareket.' },
      { text: 'LDR’yi **1000 lükse** (gündüz) çıkar; hareket açık kalsa da lamba **sönsün**.', check: (x) => first(x, 'ldr').props.lux >= 500 && first(x, 'pir').props.motion && low(x, 13) && hasCode(x, /&&/), why: '`&&` iki koşulun birlikte doğru olmasını ister: gündüz lamba boşuna yanmaz.' },
      { kind: 'predict', text: 'Hareket biter bitmez PIR çıkışı ne yapar? (bekleme süresi 2 s)', options: ['Hemen LOW olur', 'Yaklaşık 2 s daha HIGH kalır', 'Sonsuza kadar HIGH kalır'], answer: 1, why: 'Bekleme (hold) süresi boyunca çıkış HIGH kalır; böylece lamba titreşmez.' },
    ],
    quiz: [
      { q: 'PIR sensörü neyi algılar?', options: ['Sesi', 'Kızılötesi ısı değişimini', 'Mesafeyi', 'Titreşimi'], answer: 1, explain: 'Canlıların ısısındaki hareket kaynaklı değişimi algılar.' },
      { q: 'LDR üstte, 10 kΩ altta. Ortam karardı; A0 okuması?', options: ['Artar', 'Azalır', 'Değişmez'], answer: 1, explain: 'Karanlıkta LDR direnci büyür, A0 gerilimi düşer.' },
      { q: '`if (a && b)` ne zaman çalışır?', options: ['a ya da b doğruysa', 'Yalnızca ikisi de doğruysa', 'İkisi de yanlışsa', 'Her zaman'], answer: 1, explain: '&& mantıksal VE’dir.' },
    ],
    summary: ['PIR: hareket varken çıkış HIGH, bekleme süresi kadar sürer.', 'LDR + direnç bölücü ışığı analog gerilime çevirir.', 'Koşullar `&&` (VE) ve `||` (VEYA) ile birleştirilir.'],
    further: 'Lamba yandıktan sonra 10 saniye açık kalsın (millis ile), her yeni harekette süre baştan başlasın.',
  },

  // ------------------------------------------------------------------ 8.4
  {
    id: 'l8-lcd',
    level: 8,
    title: '8.4 LCD ekran (16×2, I2C)',
    tagline: 'Ölçümü ekranda göstermek',
    duration: '25 dk',
    parts: ['Arduino Uno', 'LCD 16×2 I2C', 'DHT11'],
    goals: ['I2C LCD’yi iki kabloyla bağlamak', '`setCursor` ve `print` ile ekrana yazmak', 'Koşula göre ekrana farklı mesaj yazdırmak'],
    setup: () => withCode('LCD hava durumu (DHT11)', LCD_CODE),
    setupText: 'DHT11 (pin 2) ölçüyor, LCD (I2C 0x27, A4/A5) sıcaklığı ve nemi gösteriyor.',
    steps: [
      { kind: 'observe', text: 'LCD’ye bak: üst satırda sıcaklık, alt satırda nem var.', why: 'setCursor(0,0) üst satıra, setCursor(0,1) alt satıra yazdırdı.' },
      { text: 'DHT11’in sıcaklığını **30 °C** yap; LCD’de `Sicaklik: 30` görünsün.', check: (x) => /Sicaklik: 30/.test(lcdText(x)), why: 'Program her saniye yeni ölçümü ekrana yazıyor.' },
      { kind: 'calc', text: '0x27 adresinin onluk karşılığı kaçtır?', unit: '', answer: 39, tol: 0, why: '0x27 = 2 × 16 + 7 = 39.' },
      { text: '**Kod görevi:** nem 60’tan azsa alt satırın sonuna ` OK`, değilse ` NEM!` yaz. (Nem şu an %48 → OK)', code: true, solution: LCD_SOL, check: (x) => first(x, 'dht11').props.humidity < 60 && /OK/.test(lcdText(x)) && noError(x), why: 'if/else ile ekrana duruma göre farklı mesaj yazdın.' },
      { text: 'Nemi **%75** yap: ekranda `NEM!` uyarısı çıksın.', check: (x) => first(x, 'dht11').props.humidity >= 60 && /NEM!/.test(lcdText(x)), why: 'Koşul değişti, else kolu çalıştı.' },
      { kind: 'predict', text: 'Koddaki adresi 0x3F yaparsan ne olur?', options: ['Ekran daha parlak olur', 'Ekran boş kalır', 'Yazılar alt satıra kayar'], answer: 1, why: 'Bu adreste cihaz yok; komutlar kimseye ulaşmaz.' },
    ],
    quiz: [
      { q: 'Uno’da I2C pinleri hangileridir?', options: ['D0/D1', 'A4 (SDA) / A5 (SCL)', 'D10–D13', 'A0/A1'], answer: 1, explain: 'Uno’da SDA = A4, SCL = A5.' },
      { q: '`lcd.setCursor(5, 1)` imleci nereye götürür?', options: ['1. satır 5. sütun', '2. satır 6. sütun', '5. satır', '6. satır 2. sütun'], answer: 1, explain: 'Sayma 0’dan başlar: sütun 5 = 6. kutu, satır 1 = 2. satır.' },
      { q: '16×2 LCD’de toplam kaç karakter gösterilir?', options: ['16', '18', '32', '162'], answer: 2, explain: '16 × 2 = 32.' },
    ],
    summary: ['I2C LCD: 4 kablo (VCC, GND, SDA, SCL).', 'setCursor(sütun, satır) ile konum, print ile yazı.', 'Adres yanlışsa ekran boş kalır (0x27 / 0x3F).'],
  },

  // ------------------------------------------------------------------ 8.5
  {
    id: 'l8-servo',
    level: 8,
    title: '8.5 Servo ve step motor',
    tagline: 'Açıyla ve adımla hareket',
    duration: '25 dk',
    parts: ['Arduino Uno', 'Servo (SG90)', 'Potansiyometre'],
    goals: ['Servonun darbe genişliğiyle açı tuttuğunu anlamak', 'map ve constrain ile açı sınırlamak', 'Step motorun adım hesabını yapmak'],
    setup: () => withCode('Servo + potansiyometre', SERVO_CODE),
    setupText: 'Potansiyometre (A0) servoyu (pin 9) 0–180° arasında döndürüyor. Seri portta açı yazıyor.',
    steps: [
      { text: 'Potansiyometreyi **%50**’ye getir: servo yaklaşık **90°** olsun.', hint: 'Potansiyometreyi seç → Konum.', check: (x) => { const a = servoAngle(x); return a != null && a >= 85 && a <= 95; }, why: '512 / 1023 × 180 ≈ 90°.' },
      { kind: 'calc', text: '90° için servoya giden darbe kaç **ms** sürer?', unit: 'ms', answer: 1.5, tol: 0.03, why: '1 ms + 90/180 × 1 ms = 1,5 ms.' },
      { text: '**Kod görevi:** açıyı **30–150°** arasında sınırla (`constrain`). Sonra potansiyometreyi **%0**’a çek: servo 30°’de durmalı.', code: true, solution: SERVO_SOL, check: (x) => { const a = servoAngle(x); return first(x, 'potentiometer').props.position <= 5 && a != null && a >= 28 && a <= 32 && noError(x); }, why: 'constrain(değer, alt, üst) değeri aralıkta tutar: mekanik dayanağa çarpmayı önler.' },
      { kind: 'calc', text: '28BYJ-48 step motoru **45°** döndürmek için kaç adım gerekir?', unit: 'adım', answer: 256, tol: 0.01, why: '45 / 360 × 2048 = 256 adım.' },
      { kind: 'predict', text: 'Servo, kolunu elle çevirmeye çalışınca ne yapar?', options: ['Serbestçe döner', 'Açısını korumak için karşı koyar', 'Hemen durur ve kapanır'], answer: 1, why: 'Kapalı döngü: konumunu ölçer ve hatayı düzeltir.' },
    ],
    quiz: [
      { q: 'Servo darbe periyodu kaç ms’dir?', options: ['1', '2', '20', '1000'], answer: 2, explain: '50 Hz → 20 ms; açıyı darbe genişliği (1–2 ms) belirler.' },
      { q: '`constrain(200, 30, 150)` kaç döndürür?', options: ['30', '150', '200', '120'], answer: 1, explain: 'Üst sınırın üstündeki değer sınıra çekilir.' },
      { q: 'Step motoru servodan ayıran özellik?', options: ['Konumu adımları sayarak bilinir', 'Sadece 180° döner', 'Darbe genişliğiyle çalışır', 'Fırçalıdır'], answer: 0, explain: 'Step motor açık döngüdür; konum adım sayısından bilinir ve sınırsız döner.' },
    ],
    summary: ['Servo: 20 ms’de bir 1–2 ms darbe → 0–180°.', '`constrain` değeri aralıkta tutar.', 'Step motor: 2048 adım/tur (28BYJ-48), ULN2003 ile sürülür.', 'Motorları ayrı bir kaynaktan besle, GND’leri birleştir.'],
  },

  // ------------------------------------------------------------------ 8.6
  {
    id: 'l8-role',
    level: 8,
    title: '8.6 Röle modülü ile yük anahtarlama',
    tagline: 'Küçük pin, büyük yük',
    duration: '25 dk',
    parts: ['Arduino Uno', 'MQ-2 gaz sensörü', 'Röle modülü', 'Fan (12 V)', 'Güç kaynağı'],
    goals: ['Rölenin bobin ve kontak tarafını ayırt etmek', 'Aktif-LOW tetiklemeyi anlamak', 'Röle ile ayrı bir kaynaktaki yükü sürmek'],
    setup: () => withCode('Gaz alarmı (MQ-2 + röle + fan)'),
    setupText: 'MQ-2 gaz sensörü A0’da, röle modülü (aktif-LOW) pin 7’de, buzzer pin 8’de. Röle, ayrı **12 V** kaynaktaki fanı anahtarlıyor. Eşik: analog **400**.',
    steps: [
      { kind: 'observe', text: 'Hava temizken röle bırakılmış, fan duruyor. Seri porttaki `Gaz:` değerine bak.', why: 'Okuma 400’ün altında; program röleyi HIGH (bırakık) tutuyor.' },
      { text: 'MQ-2’yi seç ve gaz yoğunluğunu **3000 ppm**’e çıkar: röle çeksin, fan dönsün.', hint: 'MQ-2 → Gaz (ppm) kaydırıcısı.', check: (x) => first(x, 'mq2').props.ppm >= 1500 && I(x, first(x, 'fan')) > 0.05, why: 'Okuma eşiği aştı → pin 7 LOW → röle çekti → NO kontağı fanın devresini kapattı.' },
      { kind: 'calc', text: 'Fan 12 V’ta 0,15 A çekiyor. Rölenin kontakları kaç **W**’lık güç anahtarlıyor?', unit: 'W', answer: 1.8, tol: 0.03, why: 'P = 12 × 0,15 = 1,8 W. Arduino pininin verebileceğinin çok üstünde.' },
      { kind: 'predict', text: 'Modül aktif-LOW. `setup()` içindeki `digitalWrite(7, HIGH)` satırını silersek açılışta ne olabilir?', options: ['Hiçbir şey', 'Fan bir an kendiliğinden çalışabilir', 'Arduino bozulur'], answer: 1, why: 'Pin başlangıçta LOW yazılırsa aktif-LOW röle çeker. Önce HIGH yazmak güvenli başlangıçtır.' },
      { text: 'Gazı **200 ppm**’e düşür: fan dursun (alarm temizlenir).', check: (x) => first(x, 'mq2').props.ppm <= 400 && I(x, first(x, 'fan')) < 0.01 && serialHas(x, 'Hava temiz'), why: 'Okuma `ESIK − 50` altına indi: program histerezisle röleyi bıraktı.' },
    ],
    quiz: [
      { q: 'Yük rölenin hangi uçlarına bağlanır ki normalde kapalı, röle çekince çalışsın?', options: ['NC–COM', 'NO–COM', 'IN–GND', 'VCC–GND'], answer: 1, explain: 'NO (normalde açık) röle çekince COM’a bağlanır.' },
      { q: 'Röle modülündeki diyotun görevi?', options: ['LED’i yakmak', 'Bobin kapanırken oluşan gerilim darbesini söndürmek', 'Akımı artırmak', 'Gerilimi düşürmek'], answer: 1, explain: 'Serbest geçiş (flyback) diyotu transistörü korur.' },
      { q: 'Aktif-LOW röle hangi komutla çeker?', options: ['digitalWrite(IN, HIGH)', 'digitalWrite(IN, LOW)', 'analogWrite(IN, 255)', 'tone(IN, 50)'], answer: 1, explain: 'Aktif-LOW: LOW = çalış.' },
    ],
    summary: ['Röle: bobin (kontrol) + kontak (yük), elektriksel yalıtımlı.', 'Yük NO–COM arasına; röle çekince çalışır.', 'Modülde transistör, flyback diyotu (ve optokuplör) hazırdır.', 'Aktif-LOW modülde setup’ta önce HIGH yaz.'],
  },
];

void comps;
