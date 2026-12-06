// Seviye 12 — Mini projeler
// Öğrenilenleri birleştiren uzun projeler: park sensörü, akıllı ev ışığı, hava istasyonu, hırsız alarmı.
import { robotCircuit, ROBOT_CODE } from '../presets-robot.js';
import { lab, withCode, first, lastLine, serialHas, high, low, hasCode, noError, I, oledText, pinAt, sketch, sym, ARROW_DEF } from './kit.js';

/** Robot dünyası açıksa son durum (ders adımları okur). */
const robotStats = () => {
  const w = globalThis.__robotWorld;
  return w ? { ...w.stats, track: w.track.id } : null;
};
const ROBOT_LINE_STUB = ROBOT_CODE.line.replace(/void loop\(\) \{[\s\S]*$/, `void loop() {
  // TODO: SOL ve SAG sensörlerini oku (digitalRead), çizgiye göre dön
  motorlar(HIZ, HIZ);
}
`);

// ------------------------------------------------------------------ 12.1 park sensörü

const PARK3 = `// Park sensörü v2: üç bölgeli uyarı
// HC-SR04: TRIG 9, ECHO 10. Buzzer 8, LED 13.
const int TRIG = 9, ECHO = 10, BUZZER = 8, LED = 13;

long mesafeOlc() {
  digitalWrite(TRIG, LOW);
  delayMicroseconds(2);
  digitalWrite(TRIG, HIGH);
  delayMicroseconds(10);
  digitalWrite(TRIG, LOW);
  return pulseIn(ECHO, HIGH) / 58;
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
  Serial.println(cm);
  // GÖREV: üç bölge
  //   cm < 20        -> "Durum: DUR"   (sürekli bip: tone(BUZZER, 2000), LED yanık)
  //   20 <= cm < 60  -> "Durum: YAVAS" (kısa bip)
  //   cm >= 60       -> "Durum: OK"    (sessiz, noTone)
  noTone(BUZZER);
  delay(150);
}
`;
const PARK3_SOL = PARK3.replace(/  \/\/ GÖREV: üç bölge[\s\S]*?  noTone\(BUZZER\);\n/, `  if (cm < 20) {
    Serial.println("Durum: DUR");
    tone(BUZZER, 2000);
    digitalWrite(LED, HIGH);
  } else if (cm < 60) {
    Serial.println("Durum: YAVAS");
    tone(BUZZER, 1500, 60);
    digitalWrite(LED, LOW);
  } else {
    Serial.println("Durum: OK");
    noTone(BUZZER);
    digitalWrite(LED, LOW);
  }
`);
const durum = (x) => lastLine(x, /Durum: /) || '';

// ------------------------------------------------------------------ 12.2 akıllı ev ışığı

const HOME_CODE = `// Akıllı ev ışığı: PIR 2, LDR bölücü A0, röle modülü IN 7 (aktif LOW) -> 12 V lamba
const int PIR = 2, ROLE = 7;
const int KARANLIK = 500;

void setup() {
  Serial.begin(9600);
  pinMode(PIR, INPUT);
  pinMode(ROLE, OUTPUT);
  digitalWrite(ROLE, HIGH);   // röle bırakık: lamba kapalı
}

void loop() {
  int isik = analogRead(A0);
  bool hareket = digitalRead(PIR) == HIGH;
  Serial.print("Isik: ");
  Serial.print(isik);
  Serial.print("  Hareket: ");
  Serial.println(hareket);
  // GÖREV: karanlıkta (isik < KARANLIK) VE hareket varken lambayı yak
  //        (röle aktif LOW: yakmak için LOW yaz), aksi hâlde söndür.

  delay(200);
}
`;
const HOME_SOL = HOME_CODE.replace(/  \/\/ GÖREV: karanlıkta[\s\S]*?söndür\.\n/, `  if (isik < KARANLIK && hareket) {
    digitalWrite(ROLE, LOW);
    Serial.println("Lamba: ACIK");
  } else {
    digitalWrite(ROLE, HIGH);
  }
`);
const lampOn = (x) => I(x, first(x, 'lamp')) > 0.1;

// ------------------------------------------------------------------ 12.3 hava istasyonu

const WX_CODE = `// Hava istasyonu: DHT11 (pin 2), BMP280 + OLED aynı I2C hattında (A4/A5)
#include <Adafruit_SSD1306.h>
#include <DHT.h>
Adafruit_SSD1306 ekran(128, 64, &Wire, -1);
DHT dht(2, DHT11);
Adafruit_BMP280 bmp;

void setup() {
  ekran.begin(SSD1306_SWITCHCAPVCC, 0x3C);
  dht.begin();
  bmp.begin(0x76);
  Serial.begin(9600);
}

void loop() {
  float t = dht.readTemperature();
  float h = dht.readHumidity();
  float p = bmp.readPressure() / 100.0;
  ekran.clearDisplay();
  ekran.setTextSize(1);
  ekran.setTextColor(SSD1306_WHITE);
  ekran.setCursor(0, 0);
  ekran.println("Hava istasyonu");
  ekran.setCursor(0, 16);
  ekran.print("Sicaklik: ");
  ekran.print((int)t);
  ekran.println(" C");
  ekran.setCursor(0, 28);
  ekran.print("Nem: %");
  ekran.println((int)h);
  // GÖREV 1: 40. satıra basıncı "Basinc: 1013 hPa" biçiminde yaz.
  // GÖREV 2: basınç 1000 hPa'nın altındaysa 52. satıra "YAGMUR?" yaz.
  ekran.display();
  Serial.print("Basinc: ");
  Serial.println(p);
  delay(1000);
}
`;
const WX_SOL = WX_CODE.replace(/  \/\/ GÖREV 1:[\s\S]*?yaz\.\n  \/\/ GÖREV 2:[\s\S]*?yaz\.\n/, `  ekran.setCursor(0, 40);
  ekran.print("Basinc: ");
  ekran.print((int)p);
  ekran.println(" hPa");
  if (p < 1000) {
    ekran.setCursor(0, 52);
    ekran.println("YAGMUR?");
  }
`);

// ------------------------------------------------------------------ 12.4 hırsız alarmı

const ALARM_CODE = `// Hırsız alarmı: SW-420 titreşim (2), buzzer (8), LED (13)
// Seri porttan komut: "kur" alarmı kurar, şifre (1234) susturur.
enum Durum { KAPALI, KURULU, ALARM };
Durum durum = KURULU;
const String SIFRE = "1234";

void setup() {
  Serial.begin(9600);
  pinMode(2, INPUT);
  pinMode(8, OUTPUT);
  pinMode(13, OUTPUT);
  Serial.println("Durum: KURULU");
}

void loop() {
  // komutlar
  if (Serial.available()) {
    String k = Serial.readStringUntil('\\n');
    k.trim();
    if (k == "kur") {
      durum = KURULU;
      Serial.println("Durum: KURULU");
    } else if (k == SIFRE) {
      durum = KAPALI;
      noTone(8);
      digitalWrite(13, LOW);
      Serial.println("Durum: KAPALI");
    }
    // GÖREV: başka bir şey yazılırsa "HATALI SIFRE" yazdır.
  }
  // durum makinesi
  switch (durum) {
    case KURULU:
      if (digitalRead(2) == HIGH) {
        durum = ALARM;
        Serial.println("Durum: ALARM");
      }
      break;
    case ALARM:
      tone(8, millis() % 400 < 200 ? 2500 : 1800);
      digitalWrite(13, HIGH);
      break;
    case KAPALI:
      break;
  }
  delay(20);
}
`;
const ALARM_SOL = ALARM_CODE.replace('    // GÖREV: başka bir şey yazılırsa "HATALI SIFRE" yazdır.\n', '').replace('      Serial.println("Durum: KAPALI");\n    }', '      Serial.println("Durum: KAPALI");\n    } else {\n      Serial.println("HATALI SIFRE");\n    }');
const alarmState = (x) => lastLine(x, /Durum: /) || '';
const buzzing = (x) => (pinAt(x, 8)?.tone ?? 0) > 0;

export const L12 = [
  // ------------------------------------------------------------------ 12.1
  {
    id: 'l12-park',
    level: 12,
    title: '12.1 Proje: üç bölgeli park sensörü',
    tagline: 'Ölç → sınıflandır → uyar',
    duration: '35 dk',
    parts: ['Arduino Uno', 'HC-SR04', 'Buzzer', 'LED'],
    goals: ['Bir projeyi gereksinimden başlayarak kurmak', 'Ölçümü bölgelere ayıran if / else if zinciri yazmak', 'Her bölgeyi test ederek doğrulamak'],
    theory: [
      { h: 'Gereksinim' },
      { list: ['Engel **20 cm’den yakın**: “DUR” — sürekli ses, kırmızı LED yanık.', '**20–60 cm**: “YAVAŞ” — kısa bipler.', '**60 cm ve üstü**: “OK” — sessiz.'] },
      { h: 'Blok şema' },
      { fig: sketch(`${ARROW_DEF}${sym.box(60, 60, 90, 36, 'HC-SR04')}${sym.box(190, 60, 100, 36, 'Arduino')}${sym.box(320, 40, 80, 28, 'Buzzer')}${sym.box(320, 84, 80, 28, 'LED')}${sym.arrow(105, 60, 140, 60, 'cm')}${sym.arrow(240, 52, 280, 42, '')}${sym.arrow(240, 68, 280, 82, '')}`, 380, 120) },
      { h: 'Bölgeleri kodlamak' },
      { code: 'if (cm < 20) {\n  // DUR\n} else if (cm < 60) {\n  // YAVAŞ (20 ≤ cm < 60)\n} else {\n  // OK\n}' },
      { p: '`else if` sırası önemlidir: ilk doğru koşul çalışır, gerisine bakılmaz. Bu yüzden ikinci koşulda “20’den büyük mü” diye tekrar sormaya gerek yoktur.' },
      { box: 'tip', text: 'Sınır değerleri (19, 20, 59, 60 cm) ayrıca test et: hatalar çoğunlukla `<` ile `<=` karışıklığından çıkar.' },
    ],
    setup: () => withCode('Park sensörü', PARK3),
    setupText: 'Park sensörü devresi hazır (TRIG 9, ECHO 10, buzzer 8, LED 13). Başlangıç kodu yalnızca mesafeyi ölçüyor; uyarı mantığını sen yazacaksın.',
    steps: [
      { text: '**Kod görevi:** üç bölgeli uyarıyı yaz (`Durum: DUR / YAVAS / OK`). Engel şu an 60 cm’de → `Durum: OK`.', code: true, solution: PARK3_SOL, check: (x) => /OK/.test(durum(x)) && first(x, 'hcsr04').props.distance >= 60 && noError(x), why: '60 cm → else kolu.' },
      { text: 'Test 1: mesafeyi **35 cm** yap → `Durum: YAVAS`.', check: (x) => first(x, 'hcsr04').props.distance >= 20 && first(x, 'hcsr04').props.distance < 60 && /YAVAS/.test(durum(x)), why: 'İlk koşul yanlış, ikincisi doğru.' },
      { text: 'Test 2: mesafeyi **10 cm** yap → `Durum: DUR`, LED yansın, buzzer ötsün.', check: (x) => first(x, 'hcsr04').props.distance < 20 && /DUR/.test(durum(x)) && high(x, 13) && (pinAt(x, 8)?.tone ?? 0) > 0, why: 'En öncelikli bölge: tehlike.' },
      { kind: 'predict', text: 'Mesafe tam **20 cm** olursa hangi durum yazılır?', options: ['DUR', 'YAVAS', 'OK'], answer: 1, why: '`cm < 20` yanlış (20 < 20 değil), `cm < 60` doğru → YAVAS.' },
      { kind: 'calc', text: '10 cm’de ECHO darbesi kaç µs?', unit: 'µs', answer: 580, tol: 0.02, why: '10 × 58 = 580 µs.' },
    ],
    quiz: [
      { q: '`else if` zincirinde birden çok koşul doğruysa?', options: ['Hepsi çalışır', 'Yalnızca ilk doğru olan çalışır', 'Sonuncusu çalışır', 'Hata verir'], answer: 1, explain: 'Zincir ilk doğru koşulda durur.' },
      { q: 'Sınır değer testi neden önemlidir?', options: ['Gereksiz', '< ve <= hataları sınırda ortaya çıkar', 'Sensörü kalibre eder', 'Hızlandırır'], answer: 1, explain: 'Off-by-one hataları sınırda görünür.' },
    ],
    summary: ['Gereksinim → blok şema → kod → test.', 'if / else if ile bölgeler.', 'Her bölgeyi ve sınırları ayrı test et.'],
    further: 'Bir LED çubuk (bargraph) ekle: mesafe azaldıkça daha çok LED yansın.',
  },

  // ------------------------------------------------------------------ 12.2
  {
    id: 'l12-ev',
    level: 12,
    title: '12.2 Proje: akıllı ev ışığı (PIR + LDR + röle)',
    tagline: 'Sensörler + güç anahtarlama',
    duration: '35 dk',
    parts: ['Arduino Uno', 'PIR', 'LDR', 'Röle modülü', 'Lamba (12 V)', 'Güç kaynağı'],
    goals: ['İki sensörü bir kararda birleştirmek', 'Aktif-LOW röleyle ayrı kaynaktaki lambayı sürmek', 'Sistemi tüm koşullarda test etmek'],
    theory: [
      { h: 'Gereksinim' },
      { p: 'Koridor lambası: **karanlıkta biri geçince** yansın, gündüz ya da kimse yokken yanmasın. Lamba 12 V; Arduino’dan **elektriksel olarak ayrı** sürülmeli.' },
      { table: { head: ['Işık', 'Hareket', 'Lamba'], rows: [['Karanlık', 'Var', '**AÇIK**'], ['Karanlık', 'Yok', 'Kapalı'], ['Aydınlık', 'Var', 'Kapalı'], ['Aydınlık', 'Yok', 'Kapalı']] } },
      { p: 'Bu bir **doğruluk tablosu**dur: lamba = karanlık VE hareket. Kodda `&&`.' },
      { fig: sketch(`${ARROW_DEF}${sym.box(55, 40, 80, 28, 'PIR')}${sym.box(55, 90, 80, 28, 'LDR')}${sym.box(185, 65, 90, 40, 'Arduino')}${sym.box(305, 65, 70, 32, 'Röle')}${sym.arrow(95, 40, 140, 58, '')}${sym.arrow(95, 90, 140, 72, '')}${sym.arrow(230, 65, 270, 65, 'IN')}${sym.text(305, 105, '12 V lamba', 'sk-t')}`, 380, 125) },
      { box: 'warn', text: 'Gerçek evde lamba 230 V ise röle tarafı yalıtımlı kutuda olmalı, sigorta konmalı ve tesisatı bir elektrikçi yapmalı. Burada güvenli 12 V ile çalışıyoruz.' },
    ],
    setup() {
      const L = lab();
      const uno = L.add('uno', { code: HOME_CODE }, -6, 0);
      const pir = L.add('pir', { motion: false, hold: 2 }, 5, -9);
      L.wire(L.T(pir, 'VCC'), L.T(uno, '5V'), 'red');
      L.wire(L.T(pir, 'GND'), L.T(uno, 'GND'), 'black');
      L.wire(L.T(pir, 'OUT'), L.T(uno, '2'), 'yellow');
      const ldr = L.add('ldr', { lux: 300 }, 5, -2, 1);
      const rb = L.add('resistor', { resistance: 10000 }, 8, 0, 1);
      L.wire(L.T(ldr, 0), L.T(uno, '5V'), 'red');
      L.wire(L.T(ldr, 1), L.T(uno, 'A0'), 'green');
      L.wire(L.T(rb, 0), L.T(uno, 'A0'), 'green');
      L.wire(L.T(rb, 1), L.T(uno, 'GND'), 'black');
      const rl = L.add('relaymod', { trigger: 'low' }, 5, 7);
      L.wire(L.T(rl, 'IN'), L.T(uno, '7'), 'orange');
      L.wire(L.T(rl, 'VCC'), L.T(uno, '5V'), 'red');
      L.wire(L.T(rl, 'GND'), L.T(uno, 'GND'), 'black');
      const ps = L.add('dcsupply', { voltage: 12, internalR: 0.01 }, 15, 4, 1);
      const lamp = L.add('lamp', { resistance: 30, ratedPower: 6 }, 13, 10, 1);
      L.wire(L.T(ps, '+'), L.T(rl, 'COM'), 'red');
      L.wire(L.T(rl, 'NO'), L.T(lamp, 0), 'red');
      L.wire(L.T(lamp, 1), L.T(ps, '−'), 'black');
      return L.c;
    },
    setupText: 'PIR (2), LDR bölücü (A0), röle modülü (7, aktif-LOW). Röle **COM–NO** kontağı 12 V kaynaktaki lambayı anahtarlıyor. Başlangıç kodu yalnızca ölçüyor.',
    steps: [
      { text: '**Kod görevi:** lamba = karanlık (`isik < KARANLIK`) VE hareket. LDR’yi **5 lükse** indir, PIR’de **hareketi aç**: lamba yansın.', code: true, solution: HOME_SOL, check: (x) => first(x, 'ldr').props.lux <= 20 && first(x, 'pir').props.motion && lampOn(x) && low(x, 7) && noError(x), why: 'Karanlık + hareket → pin 7 LOW → röle çekti → lamba 12 V aldı.' },
      { kind: 'measure', text: 'Lambayı seç: kaç **W** harcıyor?', unit: 'W', answer: (x) => Math.abs(first(x, 'lamp') && x.sim.result?.comp.get(first(x, 'lamp').id)?.P || 0), tol: 0.06, abs: 0.1, why: '12² / 30 ≈ 4,8 W — Arduino pininin binlerce katı; röle bu yüzden var.' },
      { text: 'Gündüz testi: LDR’yi **1000 lükse** çıkar (hareket açık kalsın): lamba sönsün.', check: (x) => first(x, 'ldr').props.lux >= 500 && first(x, 'pir').props.motion && !lampOn(x), why: 'Doğruluk tablosunun 3. satırı: aydınlık + hareket → kapalı.' },
      { text: 'Gece, boş koridor: LDR’yi yine **5 lüks** yap, **hareketi kapat** ve bekleme süresi dolana kadar bekle: lamba sönsün.', check: (x) => first(x, 'ldr').props.lux <= 20 && !first(x, 'pir').props.motion && !lampOn(x) && hasCode(x, /&&/), why: 'PIR’in 2 s bekleme süresi bitti → hareket yok → kapalı. Dört durumun hepsi test edildi.' },
      { kind: 'predict', text: 'Röle modülü aktif-LOW. Arduino’nun USB kablosu çıkarsa (kart kapanırsa) lamba ne olur?', options: ['Yanar', 'Söner (bobin enerjisiz → NO açık)', 'Yanıp söner'], answer: 1, why: 'Bobin enerjisi kesilince kontak NO’dan ayrılır: güvenli varsayılan.' },
    ],
    quiz: [
      { q: 'Lambanın yanması için gereken koşul?', options: ['karanlık || hareket', 'karanlık && hareket', '!karanlık && hareket', 'hareket'], answer: 1, explain: 'Doğruluk tablosundaki tek AÇIK satırı.' },
      { q: 'Lamba neden doğrudan Arduino pinine bağlanmaz?', options: ['Renk uyumsuz', 'Pin 12 V ve ~0,4 A veremez', 'Kod çalışmaz', 'Röle daha ucuz'], answer: 1, explain: 'Pin ~20 mA ve 5 V ile sınırlı.' },
    ],
    summary: ['Doğruluk tablosu → mantıksal ifade (`&&`).', 'Röle ile ayrı kaynaktaki yükü sür.', 'Tüm giriş kombinasyonlarını test et.'],
    further: 'Lamba yandıktan sonra 30 saniye açık kalsın (millis); her yeni harekette süre yenilensin.',
  },

  // ------------------------------------------------------------------ 12.3
  {
    id: 'l12-hava',
    level: 12,
    title: '12.3 Proje: OLED ekranlı hava istasyonu',
    tagline: 'Üç sensör, bir ekran, bir veri yolu',
    duration: '35 dk',
    parts: ['Arduino Uno', 'DHT11', 'BMP280', 'OLED 128×64'],
    goals: ['Aynı I2C hattında ekran ve sensörü birlikte kullanmak', 'Grafik ekranda konumlu metin yazmak', 'Ölçüme göre ekranda uyarı göstermek'],
    theory: [
      { h: 'Sistem' },
      { list: ['**DHT11** (pin 2): sıcaklık ve nem.', '**BMP280** (I2C 0x76): basınç.', '**OLED SSD1306** (I2C 0x3C): 128 × 64 piksel ekran.', 'BMP280 ve OLED aynı SDA/SCL hattında; adresleri farklı.'] },
      { h: 'OLED’e yazmak' },
      { code: 'ekran.clearDisplay();         // tamponu temizle\nekran.setCursor(0, 40);       // x = 0, y = 40 piksel\nekran.print("Basinc: ");\nekran.display();              // tamponu ekrana gönder' },
      { p: 'OLED kütüphanesi önce bellekteki bir **tampona** çizer; `display()` çağrılınca hepsi birden ekrana gider. `display()` unutulursa ekran değişmez.' },
      { fig: sketch(`<rect x="70" y="15" width="240" height="120" rx="6" class="sk-s"/>${sym.text(80, 32, 'Hava istasyonu', 'sk-t', 'start')}${sym.text(80, 58, 'Sicaklik: 24 C', 'sk-t', 'start')}${sym.text(80, 78, 'Nem: %52', 'sk-t', 'start')}${sym.text(80, 98, 'Basinc: 1013 hPa', 'sk-t', 'start')}${sym.text(80, 120, 'YAGMUR?', 'sk-t', 'start')}${sym.text(320, 58, 'y=16', 'sk-t', 'start')}${sym.text(320, 98, 'y=40', 'sk-t', 'start')}${sym.text(320, 120, 'y=52', 'sk-t', 'start')}`, 380, 145), caption: 'Hedef ekran düzeni: her satır 12 piksel aralıklı.' },
      { box: 'tip', text: 'Basınç tek başına hava tahmini için kabadır; asıl ipucu **değişim hızıdır**: 3 saatte 3 hPa’dan fazla düşüş fırtına habercisi sayılır.' },
    ],
    setup() {
      const L = lab();
      const uno = L.add('uno', { code: WX_CODE }, -6, 0);
      const d = L.add('dht11', { temperature: 24, humidity: 52 }, 6, -8);
      L.wire(L.T(d, 'VCC'), L.T(uno, '5V'), 'red');
      L.wire(L.T(d, 'GND'), L.T(uno, 'GND'), 'black');
      L.wire(L.T(d, 'DATA'), L.T(uno, '2'), 'yellow');
      const oled = L.add('oled', { addr: 60 }, 7, 0);
      const bmp = L.add('bmp280', { temp: 22, pressure: 1013, addr: 118 }, 7, 8);
      for (const m of [oled, bmp]) {
        L.wire(L.T(m, 'VCC'), L.T(uno, m === bmp ? '3V3' : '5V'), 'red');
        L.wire(L.T(m, 'GND'), L.T(uno, 'GND'), 'black');
        L.wire(L.T(m, 'SDA'), L.T(uno, 'A4'), 'blue');
        L.wire(L.T(m, 'SCL'), L.T(uno, 'A5'), 'green');
      }
      return L.c;
    },
    setupText: 'DHT11 (2) ölçüyor; OLED (0x3C) ve BMP280 (0x76) aynı I2C hattında (A4/A5). Ekranda sıcaklık ve nem var; basınç henüz gösterilmiyor.',
    steps: [
      { kind: 'observe', text: 'OLED’e bak: başlık, sıcaklık ve nem görünüyor. Seri portta basınç yazıyor ama ekranda yok.', why: 'Ölçüm yapılıyor, ama gösterim kısmı eksik.' },
      { text: '**Kod görevi 1 ve 2:** ekrana `Basinc: … hPa` satırını ekle; basınç 1000 hPa’nın altındaysa `YAGMUR?` yaz. (Şu an 1013 hPa → yalnız basınç satırı.)', code: true, solution: WX_SOL, check: (x) => /Basinc: \d+ hPa/.test(oledText(x)) && !/YAGMUR/.test(oledText(x)) && noError(x), why: 'Konumlu yazı: setCursor(0, 40) → 4. satır.' },
      { text: 'BMP280’i seç ve basıncı **990 hPa** yap: ekranda `YAGMUR?` görünsün.', check: (x) => first(x, 'bmp280').props.pressure < 1000 && /YAGMUR/.test(oledText(x)), why: 'Ölçüm → karar → gösterim: tam bir gömülü sistem.' },
      { kind: 'calc', text: 'OLED 128 × 64 piksel. Toplam kaç piksel? (her biri 1 bit)', unit: 'piksel', answer: 128 * 64, tol: 0, why: '8192 piksel = 1024 bayt tampon: Uno’nun 2 KB RAM’inin yarısı!' },
      { kind: 'predict', text: '`ekran.display()` satırını silersek ne olur?', options: ['Ekran normal çalışır', 'Ekran güncellenmez', 'Ekran ters döner'], answer: 1, why: 'Çizimler tamponda kalır, ekrana gönderilmez.' },
    ],
    quiz: [
      { q: 'OLED ve BMP280 aynı I2C hattında nasıl ayırt edilir?', options: ['Kablo renginden', 'Farklı adreslerinden (0x3C, 0x76)', 'Farklı baud', 'CS pini'], answer: 1, explain: 'I2C adresleri.' },
      { q: 'SSD1306 tamponu Uno’da kaç bayt RAM kullanır?', options: ['128', '512', '1024', '8192'], answer: 2, explain: '128 × 64 / 8 = 1024 bayt.' },
    ],
    summary: ['Bir I2C hattında ekran + sensör.', 'OLED: tampona çiz → display().', 'Ölçüm → karar → gösterim zinciri.'],
    further: 'Basıncı her 10 dakikada bir sakla ve son 3 saatteki değişime göre tahmin yap; verileri SD karta da kaydet.',
  },

  // ------------------------------------------------------------------ 12.4
  {
    id: 'l12-alarm',
    level: 12,
    title: '12.4 Proje: hırsız alarmı (durum makinesi)',
    tagline: 'Kur, algıla, sustur',
    duration: '35 dk',
    parts: ['Arduino Uno', 'SW-420 titreşim sensörü', 'Buzzer', 'LED'],
    goals: ['Alarmın davranışını durum makinesiyle modellemek', 'Seri porttan komut ve şifre almak', 'Tüm geçişleri test etmek'],
    theory: [
      { h: 'Durumlar ve geçişler' },
      { fig: sketch(`${ARROW_DEF}${sym.box(70, 60, 90, 36, 'KAPALI')}${sym.box(200, 60, 90, 36, 'KURULU')}${sym.box(330, 60, 80, 36, 'ALARM')}${sym.arrow(115, 52, 155, 52, '"kur"')}${sym.arrow(245, 52, 290, 52, 'titreşim')}<path class="sk-a" d="M330 82 C 330 130, 70 130, 70 82" marker-end="url(#ar)"/>${sym.text(200, 128, 'şifre (1234)', 'sk-t')}`, 400, 140), caption: 'Her durumda yalnızca belirli olaylar dikkate alınır.' },
      { p: 'Alarmı `if`’lerle doldurmak yerine **durum makinesi** kullanmak hataları önler: ALARM durumundayken titreşim artık önemsizdir; KAPALI iken sensör tamamen yok sayılır.' },
      { code: 'enum Durum { KAPALI, KURULU, ALARM };\nDurum durum = KURULU;\nswitch (durum) {\n  case KURULU: if (titresim) durum = ALARM; break;\n  case ALARM:  tone(8, 2500);               break;\n  case KAPALI:                               break;\n}' },
      { h: 'Güvenlik düşüncesi' },
      { list: ['Yanlış şifre girişini **kaydet** ve kullanıcıya bildir.', 'Belli sayıda yanlış denemeden sonra kilitle.', 'Şifreyi koda gömmek yerine EEPROM’da sakla ve değiştirilebilir yap.'] },
      { box: 'tip', text: 'Seri port kutusuna komutu yazıp Gönder’e bas. Satır sonu olarak “Yeni satır” seçili olmalı (`readStringUntil(\'\\n\')`).' },
    ],
    setup: () => withCode('Sallayınca alarm', ALARM_CODE),
    setupText: 'SW-420 titreşim sensörü (2), buzzer (8), LED (13). Alarm **KURULU** başlıyor. Seri porttan `kur` ve şifre (`1234`) gönderebilirsin.',
    steps: [
      { text: 'Titreşim sensörünü seç ve **titreşimi aç**: alarm çalsın (buzzer + LED).', check: (x) => /ALARM/.test(alarmState(x)) && buzzing(x) && high(x, 13), why: 'KURULU → (titreşim) → ALARM.' },
      { text: 'Titreşimi kapat; alarm yine de **çalmaya devam** etmeli. Seri porttan **1234** gönder: sussun.', hint: 'Seri port kutusuna 1234 yaz → Gönder.', check: (x) => !first(x, 'sw420').props.vibrating && /KAPALI/.test(alarmState(x)) && !buzzing(x), why: 'Alarm kendi kendine susmaz (hırsız durursa bile); yalnızca şifre kapatır. ALARM → (şifre) → KAPALI.' },
      { kind: 'predict', text: 'KAPALI durumdayken sensör titrerse ne olur?', options: ['Alarm çalar', 'Hiçbir şey (KAPALI durumunda sensöre bakılmaz)', 'LED yanıp söner'], answer: 1, why: 'switch’te KAPALI dalı boş.' },
      { text: '**Kod görevi:** şifre ve `kur` dışında bir şey yazılırsa `HATALI SIFRE` yazdır. Yükle ve **0000** gönder.', code: true, solution: ALARM_SOL, check: (x) => serialHas(x, 'HATALI SIFRE') && hasCode(x, /HATALI SIFRE/) && noError(x), why: 'Her girişe bir geri bildirim: kullanıcı neyin yanlış gittiğini bilir.' },
      { text: 'Alarmı yeniden kur: seri porttan **kur** gönder.', check: (x) => /KURULU/.test(alarmState(x)) && serialHas(x, 'HATALI SIFRE'), why: 'KAPALI → (kur) → KURULU. Döngü tamamlandı: tüm geçişler test edildi.' },
    ],
    quiz: [
      { q: 'Durum makinesinin if yığınına üstünlüğü?', options: ['Daha hızlı derlenir', 'Her durumda yalnız ilgili olaylar işlenir; davranış öngörülebilir', 'Daha az bellek', 'Fark yok'], answer: 1, explain: 'Durum + olay → net geçiş.' },
      { q: 'ALARM durumunda titreşim durursa alarm susmalı mı?', options: ['Evet', 'Hayır, yalnızca şifreyle', 'Rastgele'], answer: 1, explain: 'Güvenlik: alarm ancak yetkili kişi tarafından kapatılır.' },
    ],
    summary: ['enum + switch ile durum makinesi.', 'Seri porttan komut: readStringUntil + trim.', 'Her geçişi ve yanlış girişi test et.'],
    further: '3 yanlış şifreden sonra 30 saniye kilitlen (millis) ve buzzer’ı farklı bir sesle çal; şifreyi EEPROM’da sakla.',
  },

  // ------------------------------------------------------------------ 12.5 robot
  {
    id: 'l12-robot',
    level: 12,
    title: '12.5 Proje: çizgi izleyen robot',
    tagline: 'Algıla → karar ver → sür (kapalı çevrim)',
    duration: '40 dk',
    parts: ['Arduino Uno', 'L298N', '2 × TT motor', '2 × TCRT5000', '7,4 V pil'],
    goals: ['Diferansiyel sürüşle (iki tekerlek) yön değiştirmek', 'Çizgi sensörünü okuyup motorlara karar vermek', 'Robot dünyasında kodu pist üzerinde denemek'],
    theory: [
      { h: 'Diferansiyel sürüş' },
      { p: 'Robotun direksiyonu yoktur: iki tekerleğin **hız farkı** onu döndürür. İkisi aynı hızda → düz; sol yavaş → sola; biri ileri biri geri → **yerinde** döner. Arkadaki serbest (sarhoş) teker yalnızca dengeyi sağlar.' },
      { fig: sketch(`${ARROW_DEF}${sym.box(190, 70, 120, 70, 'Robot')}${sym.arrow(130, 95, 130, 25, 'sol hız')}${sym.arrow(250, 95, 250, 45, 'sağ hız')}${sym.text(190, 140, 'sol > sağ → sağa döner')}`, 380, 160) },
      { h: 'Çizgi sensörü (TCRT5000)' },
      { p: 'Kızılötesi LED zemine ışık yollar, fototransistör yansımayı ölçer. **Beyaz** zemin yansıtır → OUT **LOW**; **siyah** bant ışığı yutar → OUT **HIGH**. İki sensör bandın iki yanına yerleştirilir: normalde ikisi de beyaz görür.' },
      { table: { head: ['Sol', 'Sağ', 'Anlamı', 'Hareket'], rows: [['beyaz', 'beyaz', 'çizgi ortada', 'düz git'], ['siyah', 'beyaz', 'çizgi sola kaydı', 'sola dön'], ['beyaz', 'siyah', 'çizgi sağa kaydı', 'sağa dön'], ['siyah', 'siyah', 'kesişim / dik dönüş', 'düz geç (ya da dur)']] } },
      { h: 'Kapalı çevrim kontrol' },
      { p: 'Robot her döngüde sensörü okur, hatayı düzeltecek yönde sürer ve hemen tekrar okur. Bu **açma-kapama (bang-bang)** kontrolüdür; hız arttıkça döngü hızlı olmazsa robot virajda çizgiyi kaçırır.' },
      { box: 'tip', text: 'Robot dünyasını **Araçlar → 🤖 Robot dünyası** ya da komut paletinden (Ctrl+K) açabilirsin. Sensör LED’leri kırmızıysa altında siyah bant var.' },
    ],
    setup: () => robotCircuit('line', ROBOT_LINE_STUB),
    setupText: 'Robot devresi hazır: L298N (ENA 5, IN1 7, IN2 8, IN3 9, IN4 10, ENB 6), sol sensör pin 2, sağ sensör pin 3. Başlangıç kodu yalnızca düz gidiyor.',
    steps: [
      { text: '**Araçlar → 🤖 Robot dünyası**’nı aç, **Oval çizgi pisti**ni seç ve simülasyonu başlat. Robot düz gidip pisti terk edecek.', check: (x) => (robotStats()?.distance ?? 0) > 50, why: 'Kod sensörlere bakmıyor: çizgi döndüğünde robot dönmüyor.' },
      { kind: 'predict', text: 'Sol sensör **siyah**, sağ sensör **beyaz** görüyor. Robot ne yapmalı?', options: ['Sağa dönmeli', 'Sola dönmeli', 'Durmalı', 'Geri gitmeli'], answer: 1, why: 'Çizgi soldaki sensörün altına kaydı: robotun burnunu sola çevirmek gerekir (sol tekerleği yavaşlat).' },
      { text: '**Kod görevi:** iki sensörü oku ve tabloya göre motorları sür. Robot oval pistte **bir tur** atsın (robot dünyasında “🔁 1”).', code: true, solution: ROBOT_CODE.line, check: (x) => (robotStats()?.laps ?? 0) >= 1 && noError(x), why: 'Sensör → karar → motor döngüsü saniyede yüzlerce kez döner; robot çizginin iki yanında zikzak yaparak ilerler.' },
      { kind: 'calc', text: 'TT motor çıkışı **200 dev/dk**, tekerlek çapı **6,6 cm**. Robotun en yüksek hızı kaç cm/s?', unit: 'cm/s', answer: 69.1, tol: 0.04, why: 'v = (200 / 60) × π × 6,6 ≈ 69 cm/s. Gerçekte yük ve PWM yüzünden daha yavaş gider.' },
      { text: 'Pisti **Sekiz pisti** yap ve aynı kodla bir tur daha at. Kesişimde ne oluyor?', check: () => robotStats()?.track === 'eight' && (robotStats()?.laps ?? 0) >= 1, why: 'Kesişimde iki sensör aynı anda siyah görür; kod bu durumda düz gittiği için robot doğru kola devam eder.' },
    ],
    quiz: [
      { q: 'Diferansiyel sürüşlü bir robot nasıl sola döner?', options: ['Ön tekerleği çevirerek', 'Sol tekerleği sağdan yavaş döndürerek', 'Sağ tekerleği durdurarak', 'Sarhoş tekerle'], answer: 1, explain: 'Sol yavaş, sağ hızlı → burun sola döner.' },
      { q: 'TCRT5000 siyah bant üzerinde ne verir?', options: ['LOW', 'HIGH', 'Analog 2,5 V', 'Hiçbir şey'], answer: 1, explain: 'Siyah ışığı yutar, yansıma olmaz → çıkış HIGH.' },
      { q: 'Robot virajda çizgiyi kaçırıyorsa ilk ne denenir?', options: ['Pili büyüt', 'Hızı düşür ya da dönüşü sertleştir', 'Sensörü kaldır', 'delay() ekle'], answer: 1, explain: 'Daha yavaş robotun döngü başına aldığı yol azalır; sert dönüş çizgiye daha çabuk döner. delay() tepkiyi geciktirir.' },
    ],
    summary: ['İki tekerleğin hız farkı = dönüş.', 'TCRT5000: beyaz → LOW, siyah → HIGH.', 'Algıla → karar ver → sür döngüsü (kapalı çevrim).'],
    further: 'Üçüncü bir orta sensör ekle ve hata = (sol − sağ) ile oransal (P) kontrol yaz: robot zikzak yapmadan daha hızlı gider.',
  },
];
