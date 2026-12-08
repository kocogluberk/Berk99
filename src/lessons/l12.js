// Seviye 12 — Mini projeler
// Öğrenilenleri birleştiren uzun projeler: park sensörü, akıllı ev ışığı, hava istasyonu, hırsız alarmı.
import { robotCircuit, ROBOT_CODE } from '../presets-robot.js';
import { ldrR } from '../parts/basic.js';
import { lab, withCode, first, lastLine, serialHas, high, low, hasCode, noError, I, oledText, pinAt, sketch, sym, plot, ARROW_DEF } from './kit.js';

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

// ------------------------------------------------------------------ konu anlatımı: sayılar ve şekiller
const fmt = (v, d = 2) => v.toFixed(d).replace('.', ',');

// 12.1 park sensörü
const PK = (() => {
  const ses = 343; // m/s (20 °C)
  const usCm = 2 / ((ses * 100) / 1e6); // gidiş-dönüş, µs / cm
  const k = 58;
  const tNear = 20 * k;
  const tFar = 60 * k;
  const tMax = 400 * k;
  const loopMs = 150;
  const v = 30; // cm/s yaklaşma hızı
  const t35 = (35 * k) / 1000; // ms
  const period = loopMs + t35; // ms
  const adim = (v * period) / 1000; // cm / ölçüm
  const trace = [1150, 1160, 3479, 3480].map((us) => [us, Math.floor(us / k)]);
  return { ses, usCm, k, tNear, tFar, tMax, loopMs, v, t35, period, adim, trace, gec: 20 - adim, hz: 1000 / period };
})();
const zoneX = (cm) => 30 + cm * 3.2;
const PARK_ZONES = sketch(
  `${sym.wire([[zoneX(0), 60], [zoneX(100), 60]])}${[0, 20, 60, 100].map((cm) => `${sym.wire([[zoneX(cm), 54], [zoneX(cm), 66]])}${sym.text(zoneX(cm), 82, cm === 100 ? '100 cm' : String(cm))}`).join('')}${sym.dot(zoneX(20), 60)}${sym.dot(zoneX(60), 60)}${sym.text(zoneX(10), 40, 'DUR')}${sym.text(zoneX(40), 40, 'YAVAS')}${sym.text(zoneX(80), 40, 'OK')}${sym.text(zoneX(10), 22, 'sürekli ses', 'sk-al')}${sym.text(zoneX(40), 22, 'kısa bip', 'sk-al')}${sym.text(zoneX(80), 22, 'sessiz', 'sk-al')}${sym.text(zoneX(40), 104, 'dolu nokta: sınır değer sağdaki bölgeye aittir', 'sk-al')}`,
  380,
  112,
);

// 12.2 akıllı ev ışığı
const EV = (() => {
  const Rb = 10000;
  const adc = (lux) => (1023 * Rb) / (Rb + ldrR(lux));
  const volt = (lux) => (5 * Rb) / (Rb + ldrR(lux));
  const esik = 500;
  const rEsik = Rb * (1023 / esik - 1);
  const luxEsik = 10 * Math.pow(rEsik / 10000, -1 / 0.8);
  const Rlamp = 30;
  const iLamp = 12 / Rlamp;
  const pLamp = 12 * iLamp;
  const rYol = 0.05 + 0.01 + 3 * 0.001; // kontak + kaynak iç direnci + üç kablo
  const vLamp = (12 * Rlamp) / (Rlamp + rYol);
  const iIn = 5 / 1000; // optokuplör girişi: 1 kΩ üzerinden
  const iCoil = 0.07;
  return { Rb, adc, volt, esik, rEsik, luxEsik, Rlamp, iLamp, pLamp, rYol, vLamp, dusum: 12 - vLamp, iIn, iCoil, kat: iLamp / 0.02, r5: ldrR(5), r300: ldrR(300), r1000: ldrR(1000) };
})();
const EV_LOOPS = sketch(
  `${ARROW_DEF}${sym.box(45, 70, 70, 40, 'Arduino')}${sym.arrow(80, 70, 110, 70, 'pin 7')}${sym.box(150, 70, 80, 44, 'Röle bobini')}<path class="sk-a" stroke-dasharray="4 3" d="M190 58 L272 36"/>${sym.text(228, 36, 'çeker', 'sk-al')}${sym.battery(250, 85, '12 V')}${sym.wire([[250, 60], [250, 40], [265, 40]])}${sym.switch(290, 40, 'COM–NO')}${sym.wire([[315, 40], [360, 40], [360, 73]])}${sym.lamp(360, 85)}${sym.wire([[360, 97], [360, 130], [250, 130], [250, 110]])}${sym.text(100, 122, '5 V kontrol tarafı', 'sk-al')}${sym.text(305, 150, '12 V güç tarafı', 'sk-al')}`,
  380,
  160,
);
const EV_PIR = plot({
  series: [
    { pts: [[0, 2], [1, 2], [1, 3], [2, 3], [2, 2], [6, 2]], label: 'hareket' },
    { pts: [[0, 0.3], [1, 0.3], [1, 1.3], [4, 1.3], [4, 0.3], [6, 0.3]], label: 'PIR OUT' },
  ],
  x0: 0,
  x1: 6,
  y0: 0,
  y1: 3.6,
  xlabel: 'zaman (s)',
  ylabel: '',
  ticksY: [],
  vlines: [{ x: 2, label: 'hareket bitti' }, { x: 4, label: '2 s sonra' }],
  h: 170,
});

// 12.3 hava istasyonu
const WX = (() => {
  const cw = 6; // 1 boyutlu yazıda karakter genişliği (piksel)
  const ch = 8;
  const p0 = 1013.25;
  const pAt = (h) => p0 * Math.pow(1 - h / 44330, 5.255);
  const h = 890;
  return { cw, ch, cols: Math.floor(128 / cw), rows: 64 / ch, xNum: 'Basinc: '.length * cw, wLine: 'Basinc: 1013 hPa'.length * cw, wBig: 'Basinc: 1013 hPa'.length * cw * 2, p0, h, pH: pAt(h), p100: p0 - pAt(100), hexOled: 3 * 16 + 12, hexBmp: 7 * 16 + 6, dalga: 0.02 };
})();
const WX_BUS = sketch(
  `${sym.box(60, 70, 90, 60, 'Arduino')}${sym.wire([[105, 55], [360, 55]])}${sym.wire([[105, 85], [360, 85]])}${sym.text(366, 50, 'SDA (A4)', 'sk-al', 'end')}${sym.text(366, 80, 'SCL (A5)', 'sk-al', 'end')}${sym.dot(170, 55)}${sym.dot(190, 85)}${sym.wire([[170, 55], [170, 132]])}${sym.wire([[190, 85], [190, 132]])}${sym.box(180, 148, 96, 30, 'OLED 0x3C')}${sym.dot(280, 55)}${sym.dot(300, 85)}${sym.wire([[280, 55], [280, 132]])}${sym.wire([[300, 85], [300, 132]])}${sym.box(290, 148, 104, 30, 'BMP280 0x76')}${sym.wire([[60, 100], [60, 134]])}${sym.box(60, 148, 80, 28, 'DHT11')}${sym.text(66, 122, 'pin 2', 'sk-al', 'start')}`,
  380,
  172,
);

// 12.4 hırsız alarmı
const AL = (() => {
  const period = 400;
  const tone = (ms) => (ms % period < period / 2 ? 2500 : 1800);
  const kombi = 10 ** 4;
  const hizli = kombi / 3600; // saniyede 1 deneme, saat
  const kilitli = ((kombi / 3) * 30) / 3600; // 3 denemede bir 30 s kilit, saat
  return { period, tone, m1: 1730, m2: 2250, kombi, hizli, kilitli, loopHz: 1000 / 20 };
})();
const AL_SIREN = plot({
  series: [{ pts: [0, 1, 2, 3, 4, 5].flatMap((i) => [[i * 200, AL.tone(i * 200)], [(i + 1) * 200, AL.tone(i * 200)]]), label: 'tone frekansı' }],
  x0: 0,
  x1: 1200,
  y0: 1500,
  y1: 2800,
  xlabel: 'millis() (ms)',
  ylabel: 'Hz',
  ticksX: [0, 200, 400, 600, 800, 1000, 1200],
  ticksY: [1800, 2500],
  h: 170,
});

// 12.5 çizgi izleyen robot
const RB = (() => {
  const b = 13; // tekerlek açıklığı (cm)
  const cap = 6.6;
  const cevre = Math.PI * cap;
  const rpm = 120;
  const v120 = (rpm / 60) * cevre;
  const duty = 150 / 255;
  const vL = 10;
  const vR = 30;
  const w = (vR - vL) / b; // rad/s
  const R = ((b / 2) * (vR + vL)) / (vR - vL);
  const t90 = Math.PI / 2 / w;
  const wSpin = (20 - -20) / b;
  const vHiz = 40;
  return { b, cap, cevre, rpm, v120, duty, vIdeal: 7.4 * duty, vL, vR, w, wDeg: (w * 180) / Math.PI, R, t90, wSpin, t90Spin: Math.PI / 2 / wSpin, vHiz, d2: vHiz * 0.002, d100: vHiz * 0.1 };
})();
const lineCase = (cx, off, label) => {
  const sL = cx - 16 + off;
  const sR = cx + 16 + off;
  const sens = (x) => (Math.abs(x - cx) < 9 ? `<circle class="sk-d" cx="${x}" cy="62" r="5"/>` : `<circle class="sk-s" cx="${x}" cy="62" r="5"/>`);
  return `<rect x="${cx - 8}" y="14" width="16" height="118" style="fill:currentColor;opacity:.28"/><rect class="sk-s" x="${cx + off - 30}" y="50" width="60" height="62" rx="5"/>${sens(sL)}${sens(sR)}${sym.text(cx, 150, label)}`;
};
const ROBOT_CASES = sketch(`${lineCase(70, 0, 'düz git')}${lineCase(190, 16, 'sola dön')}${lineCase(310, -16, 'sağa dön')}${sym.text(190, 168, 'dolu nokta: sensör siyah bandın üstünde (HIGH)', 'sk-al')}`, 380, 176);

const TH_PARK = [
  { h: 'Neden önemli?' },
  { box: 'life', text: 'Geri manevra yapan bir otomobilin tamponundaki sensörler duvara yaklaştıkça önce seyrek, sonra sık öter; en sonda ses kesintisiz olur. Sürücü ekrana bakmadan, yalnız sesin ritminden ne kadar yeri kaldığını anlar. Bu derste aynı davranışın küçüğünü kuracaksın.' },
  { p: 'Parçaların hepsini önceki seviyelerden tanıyorsun. Yeni olan şey **yöntem**: işe koddan değil gereksinimden başlamak, sonra blok şema çizmek, kodu yazmak ve her bölgeyi ayrı ayrı test etmek. Büyük projeler de aynı dört adımla yürür.' },
  { h: 'Gereksinim' },
  { list: ['Engel **20 cm’den yakın**: “DUR”, sürekli ses, kırmızı LED yanık.', '**20–60 cm**: “YAVAŞ”, kısa bipler.', '**60 cm ve üstü**: “OK”, sessiz.'] },
  { p: 'Gereksinim sayılarla yazılır. “Engel yakınsa uyar” cümlesi test edilemez, çünkü “yakın” herkese göre değişir. “20 cm’den yakınsa sürekli ses” cümlesini ise cetvelle sınayabilirsin. Sınırın hangi bölgeye ait olduğu da baştan bellidir: tam 20 cm “20–60” bölgesindedir.' },
  { fig: PARK_ZONES, caption: 'Mesafe ekseni üç bölgeye ayrılır. Sınırlar 20 ve 60 cm.' },
  { h: 'Blok şema ve bağlantılar' },
  { fig: sketch(`${ARROW_DEF}${sym.box(60, 60, 90, 36, 'HC-SR04')}${sym.box(190, 60, 100, 36, 'Arduino')}${sym.box(320, 40, 80, 28, 'Buzzer')}${sym.box(320, 84, 80, 28, 'LED')}${sym.arrow(105, 60, 140, 60, 'cm')}${sym.arrow(240, 52, 280, 42, '')}${sym.arrow(240, 68, 280, 82, '')}`, 380, 120), caption: 'Bir giriş (mesafe), iki çıkış (ses ve ışık). Oklar bilginin yönünü gösterir.' },
  { p: 'Blok şema, “hangi parça kime ne söylüyor” sorusunun cevabıdır; kablo ayrıntısı içermez. Kablo ayrıntısı bağlantı tablosunda durur:' },
  { table: { head: ['Parça ucu', 'Arduino pini', 'Yön', 'Görevi'], rows: [['HC-SR04 TRIG', '9', 'çıkış', '10 µs’lik başlatma darbesi'], ['HC-SR04 ECHO', '10', 'giriş', 'süresi mesafeyle orantılı darbe'], ['Buzzer', '8', 'çıkış', '`tone()` ile ses'], ['LED (220 Ω seri dirençle)', '13', 'çıkış', 'DUR bölgesinde yanar'], ['HC-SR04 VCC / GND', '5V / GND', 'besleme', 'sensörün enerjisi']] } },
  { h: 'Ölçüm: 58 sayısı nereden geliyor?' },
  { p: `Ses havada (20 °C) saniyede yaklaşık ${PK.ses} m, yani mikrosaniyede ${fmt(PK.ses / 1e4, 4)} cm yol alır. Sensörün gönderdiği ses engele **gider ve geri döner**: engel 1 cm uzaktaysa ses 2 cm yol yapar. Bunun süresi 2 / ${fmt(PK.ses / 1e4, 4)} ≈ ${fmt(PK.usCm, 1)} µs eder. Kod bu sayıyı ${PK.k}’e yuvarlar.` },
  { formula: 'cm = t / 58', where: 't: ECHO darbesinin mikrosaniye cinsinden süresi (`pulseIn` bu süreyi ölçer).' },
  { p: '`mesafeOlc()` fonksiyonu üç iş yapar: TRIG’i önce 2 µs LOW tutup hattı temizler, 10 µs HIGH yaparak sensöre “ölç” der, sonra `pulseIn(ECHO, HIGH)` ile dönen darbenin süresini okur. Bölme iki tam sayı arasında yapıldığı için **kesir atılır**: 19,8 cm, 19 olarak görünür. Bu ayrıntı aşağıdaki ikinci örnekte işine yarayacak.' },
  { h: 'Bölgeleri kodlamak' },
  { code: 'if (cm < 20) {\n  // DUR\n} else if (cm < 60) {\n  // YAVAŞ (20 ≤ cm < 60)\n} else {\n  // OK\n}' },
  { p: '`else if` sırası önemlidir: ilk doğru koşul çalışır, gerisine bakılmaz. Bu yüzden ikinci koşulda “20’den büyük mü” diye tekrar sormaya gerek yoktur.' },
  { p: 'Çıkışlar **hafızalıdır**. `digitalWrite(LED, HIGH)` yazdığın pin, sen LOW yazana kadar HIGH kalır; süre verilmeden çağrılan `tone()` de `noTone()` gelene kadar çalar. Bu nedenle her dalda üç çıkışın üçüne de karar verirsin: seri yazı, ses ve LED. Kısa bip için `tone(pin, frekans, süre)` biçimi kullanılır: ses, süre dolunca kendiliğinden susar ve döngü her döndüğünde yeni bir bip başlar.' },
  { box: 'tip', text: 'Sınır değerleri (19, 20, 59, 60 cm) ayrıca test et: hatalar çoğunlukla `<` ile `<=` karışıklığından çıkar.' },
  { h: 'Çözümlü örnekler' },
  { example: { title: 'Örnek 1: eşikleri süreye çevir', q: 'Bölge sınırları 20 cm ve 60 cm. Bu mesafelerde ECHO darbesi kaç mikrosaniye sürer? Sensörün ölçebildiği en uzak mesafe olan 400 cm için süre kaç milisaniyedir?', given: ['t = cm × 58', 'sınırlar: 20 cm, 60 cm', 'en uzak: 400 cm'], steps: [`20 cm için: 20 × ${PK.k} = ${PK.tNear} µs.`, `60 cm için: 60 × ${PK.k} = ${PK.tFar} µs.`, `400 cm için: 400 × ${PK.k} = ${PK.tMax} µs = ${fmt(PK.tMax / 1000, 1)} ms.`, 'Yorum: en uzun ölçüm bile döngüdeki 150 ms’lik beklemenin yanında kısadır. Döngü hızını ölçüm değil, bekleme belirler.'], result: `Sınırlar ${PK.tNear} µs ve ${PK.tFar} µs’ye denk gelir; en uzun ölçüm ${fmt(PK.tMax / 1000, 1)} ms sürer.`, verify: [PK.tNear + PK.tFar, 4640, 0] } },
  { example: { title: 'Örnek 2: kodda iz sürme', q: `ECHO süresi sırasıyla ${PK.trace.map(([us]) => us).join(', ')} µs ölçülüyor. Her biri için \`cm\` değişkeni kaç olur ve zincirin hangi kolu çalışır?`, given: ['cm = pulseIn(...) / 58 (tam sayı bölmesi)', 'kollar: cm < 20, cm < 60, else'], steps: [...PK.trace.map(([us, cm]) => `${us} / 58 = ${fmt(us / PK.k, 2)}; kesir atılır, cm = ${cm}. ${cm < 20 ? 'İlk koşul doğru: DUR kolu.' : cm < 60 ? 'İlk koşul yanlış, ikinci doğru: YAVAŞ kolu.' : 'İki koşul da yanlış: else, yani OK kolu.'}`), 'Dikkat: 10 µs’lik fark (yaklaşık 2 mm) bölgeyi değiştirdi. Sınırın tam üstünde duran bir engelde durum yazısı iki değer arasında gidip gelebilir.'], result: `Sonuçlar: ${PK.trace.map(([, cm]) => `${cm} cm → ${cm < 20 ? 'DUR' : cm < 60 ? 'YAVAS' : 'OK'}`).join(', ')}.`, verify: [PK.trace[0][1], 19, 0] } },
  { example: { title: 'Örnek 3: bekleme süresi neden önemli?', q: `Araç duvara ${PK.v} cm/s hızla geri geri yaklaşıyor. Döngü her ölçümden sonra \`delay(${PK.loopMs})\` bekliyor. İki ölçüm arasında araç kaç cm ilerler? “DUR” uyarısı en kötü durumda kaç cm kala verilir?`, given: [`hız = ${PK.v} cm/s`, `bekleme = ${PK.loopMs} ms`, 'DUR sınırı = 20 cm'], steps: [`Bir tur: ölçüm (35 cm civarında ${fmt(PK.t35, 1)} ms) + bekleme (${PK.loopMs} ms) ≈ ${fmt(PK.period, 0)} ms. Saniyede yaklaşık ${fmt(PK.hz, 1)} ölçüm yapılır.`, `Bir turda alınan yol: ${PK.v} × ${fmt(PK.period / 1000, 3)} ≈ ${fmt(PK.adim, 1)} cm.`, `En kötü durum: bir ölçüm 20 cm’nin hemen üstünde yapılır (YAVAŞ). Sıradaki ölçüme kadar araç ${fmt(PK.adim, 1)} cm daha gelir.`, `Uyarı 20 − ${fmt(PK.adim, 1)} ≈ ${fmt(PK.gec, 1)} cm kala verilir.`], result: `Araç ölçümler arasında ${fmt(PK.adim, 1)} cm ilerler; DUR uyarısı ${fmt(PK.gec, 1)} cm’ye kadar gecikebilir. Daha hızlı yaklaşan bir araç için bekleme kısaltılmalı ya da sınır büyütülmelidir.`, verify: [PK.adim, 4.56, 0.01] } },
  { h: 'Sık yapılan hatalar' },
  { box: 'mistake', title: 'Koşulları geniş olandan başlatmak', text: 'Zinciri `if (cm < 60) ... else if (cm < 20) ...` diye yazarsan 10 cm’de de ilk koşul doğru olur ve “YAVAS” çalışır; “DUR” koluna hiç ulaşılmaz. `<` zincirinde en dar (en küçük) sınır en üstte durur.' },
  { box: 'mistake', title: 'Bir çıkışı yalnız tek dalda yönetmek', text: 'LED’i DUR dalında yakıp öbür dallarda söndürmezsen, engel uzaklaşsa bile LED yanık kalır. Belirti: seri port “Durum: OK” yazarken LED hâlâ yanıyor. Aynı hata buzzer’da “susmayan ses” olarak görünür.' },
  { h: 'Gerçek dünyayla fark' },
  { list: ['Simülatörde ECHO süresi doğrudan ayarladığın mesafeden üretilir (mesafe × 58,2 µs) ve okuma sıçramaz. Gerçek sensörde ölçüm birkaç milimetre ile birkaç santimetre arasında oynar.', 'Gerçekte ses hızı sıcaklıkla değişir (her °C için yaklaşık 0,6 m/s). 58 sabiti oda sıcaklığı içindir.', 'Kumaş gibi yumuşak ya da eğik yüzeyler sesi sensöre geri yansıtmaz. Yankı gelmezse gerçek `pulseIn` zaman aşımına uğrar ve 0 döndürür; kod bunu 0 cm sanıp “DUR” der. Gerçek cihazda `cm == 0` durumunu ayrı ele alman gerekir.', 'Sınırda titreyen durumu önlemek için gerçek ürünlerde **histerezis** kullanılır: DUR’a 20 cm’de girilir, ancak 23 cm’de çıkılır.'] },
  { recap: ['Proje sırası: sayılarla yazılmış gereksinim, blok şema, bağlantı tablosu, kod, test.', 'cm = t / 58: ses engele gidip döndüğü için 1 cm yaklaşık 58 µs eder.', '`else if` zinciri ilk doğru koşulda durur; `<` zincirinde en küçük sınır en üste yazılır.', 'Çıkışlar hafızalıdır: her dalda yazı, ses ve LED’in üçüne de karar ver.', 'Her bölgeyi ve sınır değerleri (19, 20, 59, 60) ayrı ayrı test et.', 'Döngüdeki bekleme, sistemin tepki süresini ve uyarının ne kadar gecikebileceğini belirler.'] },
  { check: [{ q: 'ECHO darbesi 2900 µs sürdü. Engel kaç cm uzakta ve hangi bölgede?', a: '2900 / 58 = 50 cm. 20 ≤ 50 < 60 olduğu için YAVAŞ bölgesi.' }, { q: 'Koşulları `cm <= 20` ve `cm <= 60` diye yazsaydın gereksinimden hangi noktalarda saparsın?', a: 'Tam 20 cm’de DUR, tam 60 cm’de YAVAŞ çalışırdı. Gereksinim 20’yi YAVAŞ, 60’ı OK bölgesine koyuyor; hata yalnız sınır değerlerde görünür.' }, { q: 'Engel 80 cm’ye çekildi, seri port “Durum: OK” yazıyor ama buzzer hâlâ ötüyor. İlk nereye bakarsın?', a: 'else dalına: `noTone(BUZZER)` eksiktir. Süresiz `tone()` kendiliğinden susmaz.' }, { q: 'Neden mesafe 58’e bölünüyor da 29’a bölünmüyor?', a: 'Ses 1 cm’yi yaklaşık 29 µs’de alır, ama engele gidip döndüğü için yol iki katıdır: 2 × 29 = 58 µs.' }, { q: 'Bekleme 150 ms yerine 500 ms olsaydı ne değişirdi?', a: 'Saniyede yaklaşık 2 ölçüm yapılırdı. Araç iki ölçüm arasında üç kattan fazla yol alır, uyarı daha geç gelir ve kısa bipler seyrekleşirdi.' }] },
];

const TH_EV = [
  { h: 'Neden önemli?' },
  { box: 'life', text: 'Apartman girişindeki lamba sen yaklaşınca yanar, ama öğlen güneşinde aynı yerden geçtiğinde yanmaz. İçinde iki sensör ve bir anahtar vardır: biri “karanlık mı?”, öbürü “biri var mı?” sorusunu cevaplar, anahtar da asıl lambayı açar. Bu proje o kutunun içidir.' },
  { p: 'Bu derste iki yeni fikir bir araya gelir: **iki sensörü tek karara bağlamak** ve Arduino’nun kendi gücüyle süremeyeceği bir yükü **röleyle anahtarlamak**.' },
  { h: 'Gereksinim' },
  { p: 'Koridor lambası: **karanlıkta biri geçince** yansın, gündüz ya da kimse yokken yanmasın. Lamba 12 V; Arduino’dan **elektriksel olarak ayrı** sürülmeli.' },
  { table: { head: ['Işık', 'Hareket', 'Lamba'], rows: [['Karanlık', 'Var', '**AÇIK**'], ['Karanlık', 'Yok', 'Kapalı'], ['Aydınlık', 'Var', 'Kapalı'], ['Aydınlık', 'Yok', 'Kapalı']] } },
  { p: 'Bu bir **doğruluk tablosu**dur: lamba = karanlık VE hareket. Kodda `&&`.' },
  { p: 'Doğruluk tablosu, girişlerin bütün birleşimlerini alt alta yazıp her biri için çıkışı belirlemektir. İki giriş varsa 2 × 2 = 4 satır olur. Tabloda yalnız bir satır AÇIK ise ifade “VE”dir. “VEYA” (`||`) yazsaydın üç satır AÇIK olurdu: lamba gündüz her geçenle, gece de hiç kimse yokken yanardı.' },
  { h: 'Blok şema ve bağlantılar' },
  { fig: sketch(`${ARROW_DEF}${sym.box(55, 40, 80, 28, 'PIR')}${sym.box(55, 90, 80, 28, 'LDR')}${sym.box(185, 65, 90, 40, 'Arduino')}${sym.box(305, 65, 70, 32, 'Röle')}${sym.arrow(95, 40, 140, 58, '')}${sym.arrow(95, 90, 140, 72, '')}${sym.arrow(230, 65, 270, 65, 'IN')}${sym.text(305, 105, '12 V lamba', 'sk-t')}`, 380, 125), caption: 'İki giriş, bir karar, bir güç çıkışı.' },
  { table: { head: ['Parça ucu', 'Nereye', 'Açıklama'], rows: [['PIR OUT', 'pin 2 (giriş)', 'hareket varken HIGH'], ['LDR ile 10 kΩ’un birleştiği nokta', 'A0 (analog giriş)', 'LDR’nin öbür ucu 5V’ta, direncin öbür ucu GND’de'], ['Röle modülü IN', 'pin 7 (çıkış)', 'LOW yazılınca röle çeker'], ['Röle modülü VCC / GND', '5V / GND', 'bobin ve giriş devresinin beslemesi'], ['Röle COM', '12 V kaynağın + ucu', 'ortak kontak'], ['Röle NO', 'lamba', 'lambanın öbür ucu kaynağın − ucuna gider']] } },
  { h: 'Işığı ölçmek: gerilim bölücü' },
  { p: 'LDR, ışık arttıkça direnci düşen bir dirençtir. Arduino direnç ölçemez, gerilim ölçer. Bu yüzden LDR sabit bir 10 kΩ dirençle seri bağlanır ve ikisinin ortasındaki gerilim okunur. LDR üstte (5 V tarafında), sabit direnç altta durur.' },
  { formula: 'V(A0) = 5 V · R / (R + R_LDR)      sayı = 1023 · V(A0) / 5', where: 'R = 10 kΩ sabit direnç, R_LDR ışığa göre değişir.' },
  { p: 'Işık artınca R_LDR küçülür, 5 V’un daha büyük payı alttaki dirence kalır ve A0 **yükselir**. Yani bu bağlantıda küçük sayı karanlık demektir; kodda “karanlık” koşulu bu yüzden `isik < KARANLIK` biçimindedir. LDR ile direncin yerini değiştirseydin yön de tersine dönerdi.' },
  { table: { head: ['Ortam', 'R_LDR', 'V(A0)', 'analogRead'], rows: [[5, 'gece, loş koridor'], [300, 'aydınlık oda'], [1000, 'pencere önü, gündüz']].map(([lx, ad]) => [`${lx} lx (${ad})`, ldrR(lx) >= 1000 ? `${fmt(ldrR(lx) / 1000, 1)} kΩ` : `${fmt(ldrR(lx), 0)} Ω`, `${fmt(EV.volt(lx), 2)} V`, `≈ ${fmt(EV.adc(lx), 0)}`]) } },
  { h: 'Gücü anahtarlamak: röle' },
  { fig: EV_LOOPS, caption: 'İki ayrı devre: solda 5 V’luk kontrol, sağda 12 V’luk güç. Aralarında elektriksel bağlantı yok, yalnız bobinin manyetik çekimi var.' },
  { p: 'Röle, elektrikle çalışan bir anahtardır. İçindeki **bobin** enerjilenince mıknatıs olur ve metal bir kontağı çeker. Bobin tarafı Arduino’ya, kontak tarafı lamba devresine aittir; iki taraf birbirine dokunmaz. Arduino pini yalnız birkaç miliamperlik bir “çek” işareti verir, lambanın akımı ise 12 V kaynaktan kontak üzerinden akar.' },
  { list: ['**COM**: ortak uç. **NO** (normalde açık): bobin enerjisizken COM’a bağlı değildir. **NC** (normalde kapalı): bobin enerjisizken COM’a bağlıdır.', '**Aktif-LOW**: bu modülün girişi pin LOW olunca röleyi çektirir. Mantık terstir: yakmak için LOW, söndürmek için HIGH yazılır.', '`setup()` içinde pinin hemen HIGH yapılması bundan: yoksa kart açılır açılmaz lamba yanardı.'] },
  { h: 'PIR’in tutma süresi' },
  { fig: EV_PIR, caption: 'Hareket 1. saniyede başlıyor, 2. saniyede bitiyor. PIR çıkışı hareket bittikten sonra tutma süresi (bu derste 2 s) kadar daha HIGH kalır.' },
  { p: 'PIR sensörü hareketi algılayınca çıkışını hemen bırakmaz; ayarlı bir **tutma süresi** boyunca HIGH tutar. Bu sayede kodda hiç zamanlayıcı yazmadan lamba, son hareketten sonra bir süre daha yanar. Uygulamada “hareketi kapattım ama lamba sönmedi” diye şaşırma: 2 saniye beklemen gerekir.' },
  { h: 'Kodun bölümleri' },
  { steps: ['**Hazırlık (`setup`)**: seri port açılır, PIR pini giriş, röle pini çıkış yapılır ve röle bırakık konuma (HIGH) alınır.', '**Oku**: `analogRead(A0)` ışığı (0–1023), `digitalRead(PIR) == HIGH` hareketi (`bool`) verir.', '**Yazdır**: iki değer seri porta gider. Eşik değerini (KARANLIK = 500) bu sayılara bakarak seçersin; sayıları görmeden eşik seçilmez.', '**Karar ver ve sür**: doğruluk tablosundaki tek AÇIK satırı `if` koşuluna, kalan her şeyi `else` dalına yazarsın. Bu bölüm senin görevin.', '**Bekle**: `delay(200)` ile saniyede 5 kez karar verilir. Lamba için fazlasıyla hızlıdır.'] },
  { h: 'Çözümlü örnekler' },
  { example: { title: 'Örnek 1: loş koridorda A0 kaç okur?', q: `Gece koridorda 5 lx ışık var; LDR’nin direnci ${fmt(EV.r5 / 1000, 1)} kΩ. Alttaki direnç 10 kΩ. A0’daki gerilimi ve \`analogRead\` sayısını bul. KARANLIK = 500 eşiğine göre ortam karanlık sayılır mı?`, given: [`R_LDR = ${fmt(EV.r5 / 1000, 1)} kΩ`, 'R = 10 kΩ', 'besleme 5 V'], steps: [`Toplam direnç: 10 + ${fmt(EV.r5 / 1000, 1)} = ${fmt(10 + EV.r5 / 1000, 1)} kΩ.`, `A0 gerilimi: 5 × 10 / ${fmt(10 + EV.r5 / 1000, 1)} = ${fmt(EV.volt(5), 2)} V.`, `Sayı: 1023 × ${fmt(EV.volt(5), 2)} / 5 ≈ ${fmt(EV.adc(5), 0)}.`, `${fmt(EV.adc(5), 0)} < 500 olduğundan \`isik < KARANLIK\` doğrudur.`], result: `A0 yaklaşık ${fmt(EV.volt(5), 2)} V, okuma yaklaşık ${fmt(EV.adc(5), 0)}: ortam karanlık sayılır.`, verify: [EV.adc(5), 373, 0.01] } },
  { example: { title: 'Örnek 2: 500 eşiği hangi ışığa denk?', q: 'Kodda KARANLIK = 500. Okuma tam 500 olduğunda LDR’nin direnci kaçtır? Simülatördeki LDR modeline göre bu kaç lükstür?', given: ['sayı = 1023 · R / (R + R_LDR)', 'R = 10 kΩ', 'simülatör modeli: R_LDR = 10 kΩ · (lx / 10)^−0,8'], steps: [`Bölücü formülünü R_LDR için çöz: R_LDR = R · (1023 / 500 − 1) = 10 kΩ × ${fmt(1023 / 500 - 1, 3)} = ${fmt(EV.rEsik / 1000, 2)} kΩ.`, 'Yorum: eşik, LDR direncinin sabit dirence neredeyse eşit olduğu noktadır. Bölücünün en duyarlı olduğu yer de burasıdır; 10 kΩ bu yüzden seçilmiştir.', `Modeli lx için çöz: lx = 10 × (${fmt(EV.rEsik / 10000, 3)})^(−1 / 0,8) ≈ ${fmt(EV.luxEsik, 1)} lx.`, 'Kontrol: tablodaki 5 lx eşiğin altında (karanlık), 300 lx çok üstünde (aydınlık).'], result: `Eşik yaklaşık ${fmt(EV.rEsik / 1000, 2)} kΩ’a, yani ${fmt(EV.luxEsik, 1)} lx’e denk gelir: alacakaranlık düzeyi.`, verify: [EV.rEsik, 10460, 0.001] } },
  { example: { title: 'Örnek 3: lamba neden pine bağlanmaz?', q: `Lambanın direnci ${EV.Rlamp} Ω, kaynağı 12 V. Lambanın akımını bul ve bir Arduino pininin güvenle verebildiği 20 mA ile karşılaştır. Röle kontağı 50 mΩ, kaynağın iç direnci 10 mΩ ve üç kablonun her biri 1 mΩ ise lambanın uçlarında kaç volt kalır?`, given: [`R_lamba = ${EV.Rlamp} Ω`, 'V = 12 V', 'pin sınırı ≈ 20 mA', 'yol direnci = 50 + 10 + 3 × 1 mΩ'], steps: [`Akım: I = 12 / ${EV.Rlamp} = ${fmt(EV.iLamp, 1)} A = ${fmt(EV.iLamp * 1000, 0)} mA.`, `Pin sınırına oranı: ${fmt(EV.iLamp * 1000, 0)} / 20 = ${fmt(EV.kat, 0)} kat. Üstelik pin 12 V değil, en çok 5 V verebilir.`, `Rölenin Arduino’dan istediği: giriş için yaklaşık ${fmt(EV.iIn * 1000, 0)} mA (pin 7 üzerinden), bobin için yaklaşık ${fmt(EV.iCoil * 1000, 0)} mA (5V hattından). Pin yalnız küçük olanı taşır.`, `Yol direnci: ${fmt(EV.rYol * 1000, 0)} mΩ. Lamba gerilimi: 12 × ${EV.Rlamp} / (${EV.Rlamp} + ${fmt(EV.rYol, 3)}) = ${fmt(EV.vLamp, 3)} V.`, `Kayıp ${fmt(EV.dusum * 1000, 0)} mV: simülatörde lambayı seçtiğinde tam 12 V değil, bu değeri görürsün.`], result: `Lamba ${fmt(EV.iLamp * 1000, 0)} mA çeker; bu, pin sınırının ${fmt(EV.kat, 0)} katıdır. Röle sayesinde pin yalnız ${fmt(EV.iIn * 1000, 0)} mA’lik işaret akımını taşır. Lambanın harcadığı gücü uygulamada kendin ölçeceksin.`, verify: [EV.vLamp, 11.975, 0.0005] } },
  { example: { title: 'Örnek 4: arıza teşhisi, ters çalışan lamba', q: 'Kod yüklendi. Lamba gündüz ve koridor boşken yanıyor; karanlıkta biri geçince sönüyor. Seri porttaki Isik ve Hareket değerleri doğru görünüyor. Hata nerede?', steps: ['Girişleri ele: seri porttaki sayılar ortamla uyumlu, demek ki sensörler ve bağlantıları sağlam. Sorun karar ya da çıkış tarafında.', 'Belirtiyi doğruluk tablosuyla karşılaştır: lamba tam da yanmaması gereken üç satırda yanıyor, yanması gereken tek satırda sönüyor. Çıkış bire bir **tersine** dönmüş.', 'Tersine dönmüş çıkış, aktif-LOW’un unutulduğunu gösterir: kod “yak” için HIGH, “söndür” için LOW yazıyor.', 'Düzeltme: koşula dokunma, yalnız iki `digitalWrite` satırındaki HIGH ile LOW’un yerini değiştir.'], result: 'Koşul doğru, çıkış düzeyi ters. Aktif-LOW bir modülde “yak” LOW demektir.' } },
  { h: 'Sık yapılan hatalar' },
  { box: 'mistake', title: 'Eşiğin yönünü ters yazmak', text: '`isik > KARANLIK` yazarsan lamba aydınlıkta hareketle yanar, karanlıkta hiç yanmaz. Yönü ezberleme: seri porttan bak, LDR’yi karartınca sayı küçülüyor mu, büyüyor mu?' },
  { box: 'mistake', title: 'Yalnız “yak” dalını yazmak', text: '`else` dalını yazmazsan röle bir kez çektikten sonra hiç bırakmaz, çünkü pin son yazılan değeri korur. Lamba ilk geçişten sonra sabaha kadar yanar.' },
  { box: 'warn', text: 'Gerçek evde lamba 230 V ise röle tarafı yalıtımlı kutuda olmalı, sigorta konmalı ve tesisatı bir elektrikçi yapmalı. Burada güvenli 12 V ile çalışıyoruz.' },
  { h: 'Gerçek dünyayla fark' },
  { list: ['Simülatörde lambanın ışığı LDR’yi **etkilemez**. Gerçekte LDR lambayı görürse lamba yanınca ortam “aydınlık” olur, lamba söner, ortam yine kararır: lamba yanıp sönmeye başlar. LDR lambanın ışığını görmeyecek yere konur.', 'Gerçek PIR (HC-SR501) enerji verildikten sonra 30–60 saniye ısınır ve bu sırada yanlış tetikleyebilir. Simülatörde ısınma süresi modellenmez.', 'Simülatörde lamba sabit 30 Ω’luk bir dirençtir. Gerçek akkor flamanın soğukken direnci çok daha düşüktür; ilk anda birkaç kat fazla akım çeker.', 'Röle kontağı simülatörde sabit 50 mΩ’luk bir dirençtir; kontak sıçraması ve ark modellenmez. Gerçekte röle çekerken “tık” sesi duyarsın ve kontaklar zamanla aşınır.', 'Gerçek bir Uno’da `pinMode(ROLE, OUTPUT)` satırı ile `digitalWrite(ROLE, HIGH)` satırı arasında pin çok kısa bir an LOW kalır. Sırayı ters çevirmek (önce HIGH yaz, sonra çıkış yap) bu anlık tetiklemeyi önler.'] },
  { recap: ['Doğruluk tablosu bütün giriş birleşimlerini listeler; tek AÇIK satır `&&` demektir.', 'LDR üstte, 10 kΩ altta: ışık artınca A0 yükselir, bu yüzden karanlık koşulu `isik < KARANLIK` olur.', 'Eşik, LDR direncinin sabit dirence yaklaştığı noktadadır; değeri seri porttaki sayılara bakarak seçilir.', 'Röle iki devreyi elektriksel olarak ayırır: pin birkaç mA’lik işaret verir, yük akımı ayrı kaynaktan kontak üzerinden akar.', 'Aktif-LOW modülde yakmak için LOW, söndürmek için HIGH yazılır; `setup()` içinde pin HIGH yapılır.', 'PIR çıkışı son hareketten sonra tutma süresi kadar HIGH kalır.'] },
  { check: [{ q: 'Üç girişli bir karar için doğruluk tablosu kaç satır olur?', a: '2 × 2 × 2 = 8 satır. Her yeni giriş satır sayısını ikiye katlar.' }, { q: 'LDR ile 10 kΩ direncin yerini değiştirirsen (direnç üstte, LDR altta) kodda neyi değiştirmen gerekir?', a: 'Işık artınca A0 artık düşer; karanlık büyük sayı olur. Koşul `isik > KARANLIK` biçimine çevrilir ve eşik yeniden seçilir.' }, { q: 'Röle çekiyor (modülün LED’i yanıyor) ama lamba yanmıyor. Hangi tarafta arıza ararsın?', a: 'Güç tarafında: 12 V kaynak, COM ve NO bağlantıları, lambanın kendisi. Kontrol tarafı görevini yapmış. Sık görülen neden lambanın NO yerine NC’ye bağlanmasıdır.' }, { q: 'PIR’in tutma süresi 2 s yerine 10 s olsa hangi test adımı daha uzun sürer?', a: 'Hareketi kapattıktan sonra lambanın sönmesini beklediğin adım: çıkış 10 saniye daha HIGH kalır.' }, { q: 'Sabit direnç 10 kΩ yerine 1 kΩ olsaydı 5 lx’te okuma nasıl değişirdi?', a: `Alt direnç küçüldüğü için A0 düşer: 1023 × 1 / (1 + ${fmt(EV.r5 / 1000, 1)}) ≈ ${fmt((1023 * 1000) / (1000 + EV.r5), 0)}. Karanlık bölgedeki sayılar birbirine sıkışır, eşik seçmek zorlaşır.` }] },
];

const TH_HAVA = [
  { h: 'Neden önemli?' },
  { box: 'life', text: 'Balkona asılan küçük hava istasyonları, akıllı termostatlar, sera kontrol kutuları: hepsi aynı üç işi yapar. Birkaç sensörden **ölçer**, basit bir kuralla **karar verir** ve sonucu bir ekranda **gösterir**. Bu zincir neredeyse bütün gömülü cihazların iskeletidir.' },
  { p: 'Bu projenin zorluğu tek tek parçalarda değil, birlikte çalışmalarındadır: iki cihaz aynı iki teli paylaşır, üç ölçüm 128 × 64 piksellik küçük bir ekrana sığdırılır.' },
  { h: 'Sistem' },
  { list: ['**DHT11** (pin 2): sıcaklık ve nem.', '**BMP280** (I2C 0x76): basınç.', '**OLED SSD1306** (I2C 0x3C): 128 × 64 piksel ekran.', 'BMP280 ve OLED aynı SDA/SCL hattında; adresleri farklı.'] },
  { fig: WX_BUS, caption: 'OLED ve BMP280 aynı iki tele (SDA, SCL) paralel bağlanır. DHT11’in kendine ait ayrı bir veri pini vardır.' },
  { table: { head: ['Modül', 'Uç', 'Arduino', 'Not'], rows: [['DHT11', 'DATA', 'pin 2', 'besleme 5V'], ['OLED', 'SDA / SCL', 'A4 / A5', 'besleme 5V, adres 0x3C'], ['BMP280', 'SDA / SCL', 'A4 / A5', 'besleme 3V3, adres 0x76'], ['hepsi', 'GND', 'GND', 'ortak toprak']] } },
  { h: 'Bir hat, iki cihaz: I2C adresleri' },
  { p: 'I2C iki telli bir veri yoludur: **SDA** veriyi, **SCL** saat vuruşlarını taşır. Hatta birden çok cihaz paralel durur. Arduino konuşmaya her seferinde bir **adres** söyleyerek başlar; yalnız o adresin sahibi cevap verir, ötekiler susar. Adresler çoğunlukla 16’lık tabanda yazılır (`0x` öneki).' },
  { p: 'Benzetme: öğretmen sınıfta yoklama numarası okur, yalnız o numaralı öğrenci cevap verir. Benzetmenin bozulduğu yer: aynı numarada iki öğrenci olsa öğretmen fark eder, I2C’de ise iki cihaz aynı anda cevap verir ve veri bozulur. Aynı adresli iki cihaz aynı hatta kullanılamaz.' },
  { p: 'DHT11 I2C konuşmaz; kendine özgü tek telli bir protokolü vardır. Bu yüzden A4/A5’e değil, ayrı bir dijital pine (2) bağlanır ve ayrı bir kütüphaneyle (`DHT.h`) okunur.' },
  { h: 'Ölçümleri okumak' },
  { list: ['`dht.readTemperature()`: sıcaklık, °C.', '`dht.readHumidity()`: bağıl nem, %.', '`bmp.readPressure()`: basınç, **pascal (Pa)**. Hava durumunda kullanılan birim hektopaskaldır: 1 hPa = 100 Pa. Kod bu yüzden sonucu `100.0`’a böler.', '`(int)t`: ondalıklı sayının kesrini atar. 24,7 °C ekranda 24 görünür (yuvarlamaz, keser).'] },
  { h: 'OLED’e yazmak' },
  { code: 'ekran.clearDisplay();         // tamponu temizle\nekran.setCursor(0, 40);       // x = 0, y = 40 piksel\nekran.print("Basinc: ");\nekran.display();              // tamponu ekrana gönder' },
  { p: 'OLED kütüphanesi önce bellekteki bir **tampona** çizer; `display()` çağrılınca hepsi birden ekrana gider. `display()` unutulursa ekran değişmez.' },
  { p: `Koordinatların başlangıcı sol üst köşedir: x sağa, y **aşağıya** doğru artar. \`setTextSize(1)\` ile her karakter ${WX.cw} piksel genişliğinde, ${WX.ch} piksel yüksekliğinde bir kutu kaplar; bir satıra ${WX.cols} karakter sığar. \`print\` yazdıktan sonra imleci yazının sonunda bırakır, \`println\` ise alt satırın başına geçer. Etiket, sayı ve birim bu yüzden arka arkaya üç çağrıyla yazılır: imleç her birinin bittiği yerden devam eder.` },
  { fig: sketch(`<rect x="70" y="15" width="240" height="120" rx="6" class="sk-s"/>${sym.text(80, 32, 'Hava istasyonu', 'sk-t', 'start')}${sym.text(80, 58, 'Sicaklik: 24 C', 'sk-t', 'start')}${sym.text(80, 78, 'Nem: %52', 'sk-t', 'start')}${sym.text(80, 98, 'Basinc: 1013 hPa', 'sk-t', 'start')}${sym.text(80, 120, 'YAGMUR?', 'sk-t', 'start')}${sym.text(320, 58, 'y=16', 'sk-t', 'start')}${sym.text(320, 98, 'y=40', 'sk-t', 'start')}${sym.text(320, 120, 'y=52', 'sk-t', 'start')}`, 380, 145), caption: 'Hedef ekran düzeni: her satır 12 piksel aralıklı.' },
  { p: `Satırlar 12 piksel arayla dizilmiştir: ${WX.ch} piksel yazı, 4 piksel boşluk. Aralığı ${WX.ch} yapsaydın satırlar birbirine değerdi.` },
  { h: 'Kodun akışı' },
  { steps: ['**Hazırlık**: ekran, DHT11 ve BMP280 kendi adresleri ve pinleriyle başlatılır.', '**Ölç**: üç değer `t`, `h`, `p` değişkenlerine okunur.', '**Çiz**: tampon temizlenir, her satır için önce `setCursor`, sonra `print` çağrılır.', '**Karar ver**: basınç eşiğin altındaysa uyarı satırı da tampona yazılır.', '**Göster ve bekle**: `display()` tamponu ekrana yollar, `delay(1000)` bir saniye bekler. DHT11 zaten saniyede bir kereden sık okunamaz; daha kısa beklemenin yararı olmaz.'] },
  { box: 'tip', text: 'Basınç tek başına hava tahmini için kabadır; asıl ipucu **değişim hızıdır**: 3 saatte 3 hPa’dan fazla düşüş fırtına habercisi sayılır.' },
  { h: 'Çözümlü örnekler' },
  { example: { title: 'Örnek 1: yazı ekrana sığar mı?', q: `Boyut 1’de her karakter ${WX.cw} piksel genişliğindedir. \`setCursor(0, 40)\` sonrası "Basinc: " yazılırsa sayı hangi x konumundan başlar? "Basinc: 1013 hPa" satırının tamamı 128 piksele sığar mı? \`setTextSize(2)\` ile sığar mı?`, given: [`karakter genişliği = ${WX.cw} piksel (boyut 1)`, 'ekran genişliği = 128 piksel'], steps: [`"Basinc: " 8 karakterdir (sondaki boşluk dâhil): 8 × ${WX.cw} = ${WX.xNum}. Sayı x = ${WX.xNum}’den başlar.`, `Tam satır 16 karakter: 16 × ${WX.cw} = ${WX.wLine} piksel. ${WX.wLine} ≤ 128, sığar.`, `Boyut 2’de her karakter ${WX.cw * 2} piksel olur: 16 × ${WX.cw * 2} = ${WX.wBig} piksel. ${WX.wBig} > 128, sığmaz.`], result: `Sayı x = ${WX.xNum}’de başlar; satır boyut 1’de ${WX.wLine} pikselle sığar, boyut 2’de sığmaz.`, verify: [WX.wLine, 96, 0] } },
  { example: { title: 'Örnek 2: pascal, hektopaskal ve (int)', q: '`bmp.readPressure()` 99870 değerini döndürdü. `p` değişkeni kaç olur? Ekranda hangi sayı görünür ve `p < 1000` koşulu doğru mudur?', given: ['p = readPressure() / 100.0', 'ekrana (int)p yazılır'], steps: [`p = 99870 / 100,0 = ${fmt(99870 / 100, 1)} hPa. Bölen ondalıklı yazıldığı için sonuç da ondalıklıdır.`, `Ekran: (int)${fmt(99870 / 100, 1)} = ${Math.trunc(99870 / 100)}. Kesir atılır, yukarı yuvarlanmaz.`, `Koşul \`p\` ile, yani ${fmt(99870 / 100, 1)} ile sınanır: 1000’den küçük, doğru.`, 'Birim hatası olsaydı: bölmeyi unutsan p = 99870 olur, koşul hiçbir zaman doğru çıkmazdı.'], result: `p = ${fmt(99870 / 100, 1)} hPa; ekranda ${Math.trunc(99870 / 100)} yazar ve uyarı satırı görünür.`, verify: [Math.trunc(99870 / 100), 998, 0] } },
  { example: { title: 'Örnek 3: eşik her şehirde işe yarar mı?', q: `Basınç yükseldikçe düşer: deniz seviyesinde ortalama ${fmt(WX.p0, 2)} hPa’dır. İstasyonu ${WX.h} m rakımlı bir şehre kurarsan güzel bir günde yaklaşık kaç hPa okursun? “1000 hPa’nın altı yağmur” kuralı orada çalışır mı?`, given: [`deniz seviyesi: p₀ = ${fmt(WX.p0, 2)} hPa`, 'p = p₀ · (1 − h / 44330)^5,255', `h = ${WX.h} m`], steps: [`Parantez içi: 1 − ${WX.h} / 44330 = ${fmt(1 - WX.h / 44330, 4)}.`, `Üssü al: ${fmt(1 - WX.h / 44330, 4)}^5,255 = ${fmt(Math.pow(1 - WX.h / 44330, 5.255), 4)}.`, `p = ${fmt(WX.p0, 2)} × ${fmt(Math.pow(1 - WX.h / 44330, 5.255), 4)} ≈ ${fmt(WX.pH, 0)} hPa.`, `Pratik kural: deniz seviyesine yakın yerlerde ilk 100 metrede basınç yaklaşık ${fmt(WX.p100, 0)} hPa düşer.`, `${fmt(WX.pH, 0)} < 1000 olduğundan uyarı, hava ne olursa olsun sürekli yanar.`], result: `${WX.h} m’de normal basınç yaklaşık ${fmt(WX.pH, 0)} hPa’dır. Sabit 1000 hPa eşiği yalnız deniz seviyesine yakın yerlerde anlamlıdır; eşik kurulum yerinin normal basıncına göre seçilmeli ya da karar basıncın değişimine bağlanmalıdır.`, verify: [WX.pH, 910.9, 0.002] } },
  { example: { title: 'Örnek 4: arıza teşhisi, yanıp sönen uyarı', q: 'Basıncı tam 1000 hPa’ya ayarladın. “YAGMUR?” yazısı birkaç saniyede bir görünüp kayboluyor. Kod doğru yazılmış. Neden?', steps: ['Seri porta bak: basınç 999,98 ile 1000,02 arasında gidip geliyor. Simülatördeki BMP280 okuması, gerçek sensördeki gibi çok küçük bir dalgalanma içerir (yaklaşık ±0,02 hPa).', 'Eşik tam bu dalgalanmanın ortasında: değer 1000’in bir altına bir üstüne geçtikçe koşul bir doğru bir yanlış oluyor.', 'Ekrandaki `(int)p` bu sırada 999 ile 1000 arasında değişir; ipucu oradadır.', 'Çözüm: **histerezis**. Uyarıyı 999’un altında aç, 1001’in üstüne çıkmadan kapatma. Bunun için uyarının açık olup olmadığını bir `bool` değişkende tutarsın.'], result: 'Eşiğin tam üstünde duran her ölçüm titrer. Açma ve kapama için iki ayrı eşik kullanmak titremeyi yok eder.' } },
  { h: 'Sık yapılan hatalar' },
  { box: 'mistake', title: '`clearDisplay()` çağrısını atlamak', text: 'Tampon silinmezse önceki turun pikselleri yerinde kalır ve yeni yazı eskisinin üstüne biner. Belirti: değişen rakamlar okunmaz bir lekeye dönüşür, bir kez yazılan “YAGMUR?” basınç yükselse de silinmez.' },
  { box: 'mistake', title: 'Yanlış adres ya da yanlış hat', text: 'Ekran boş kalıyorsa önce adrese bak: bazı SSD1306 modülleri 0x3C yerine 0x3D’dedir, BMP280 modülleri de 0x76 ya da 0x77 olabilir. Sonra SDA ile SCL’nin yer değiştirip değiştirmediğini kontrol et.' },
  { h: 'Gerçek dünyayla fark' },
  { list: ['Gerçek DHT11 kaba bir sensördür: sıcaklıkta yaklaşık ±2 °C, nemde ±%5 hata yapar. BMP280’in sıcaklık ölçümü çok daha hassastır.', 'BMP280 3,3 V’luk bir çiptir; bu yüzden beslemesi 3V3 pinine bağlıdır. Üzerinde regülatör olmayan çıplak bir modüle 5 V vermek gerçekte çipi bozabilir.', 'Gerçek I2C hattında SDA ve SCL’yi yukarı çeken dirençler (pull-up) gerekir. Hazır modüllerin çoğunda bu dirençler kart üstündedir.', 'Ekran tamponu Uno’nun küçük belleğinde ciddi yer tutar; kaç bayt ettiğini uygulamada hesaplayacaksın. Gerçek kartta bellek yetmezse `ekran.begin()` başarısız olur ve ekran hiç açılmaz.'] },
  { recap: ['Ölç, karar ver, göster: gömülü cihazların ortak iskeleti.', 'I2C’de birçok cihaz aynı SDA/SCL tellerini paylaşır; her biri kendi adresine cevap verir (OLED 0x3C, BMP280 0x76).', '`readPressure()` pascal döndürür; hPa için 100,0’a bölünür.', 'OLED’de önce tampona çizilir: `clearDisplay()`, `setCursor`, `print`, en sonda `display()`.', `Boyut 1’de karakter ${WX.cw} × ${WX.ch} pikseldir; bir satıra ${WX.cols} karakter sığar.`, 'Sabit eşik yere (rakıma) bağlıdır; eşiğin tam üstündeki ölçüm titrer, çaresi histerezistir.'] },
  { check: [{ q: 'I2C adresi 0x3C onluk tabanda kaçtır? 0x76?', a: `0x3C = 3 × 16 + 12 = ${WX.hexOled}; 0x76 = 7 × 16 + 6 = ${WX.hexBmp}. Simülatörde parçanın adres ayarında bu onluk değerleri görürsün.` }, { q: 'Sıcaklık 24,9 °C iken ekranda ne yazar? Neden?', a: '24. `(int)` dönüşümü yuvarlamaz, kesri atar.' }, { q: `Boyut 1’de bir satıra en çok kaç karakter sığar ve ekranda en çok kaç satır olur (satırlar bitişik yazılırsa)?`, a: `128 / ${WX.cw} = ${WX.cols} karakter (kalan 2 piksel boş kalır) ve 64 / ${WX.ch} = ${WX.rows} satır.` }, { q: 'Aynı hatta iki BMP280 kullanmak istiyorsun. Neye dikkat edersin?', a: 'İkisi de 0x76’da kalırsa aynı anda cevap verirler ve veri bozulur. Birinin adresi (modül üzerindeki ayarla) 0x77 yapılır.' }, { q: 'Basınç satırını yazdın ama `setCursor(0, 40)` satırını unuttun. Yazı nerede çıkar?', a: 'İmlecin kaldığı yerde: nem satırı `println` ile bittiği için hemen altındaki satırın başında (y = 36). Yazı görünür ama 12 piksellik düzen bozulur, nem satırına yapışır.' }] },
];

const TH_ALARM = [
  { h: 'Neden önemli?' },
  { box: 'life', text: 'Araba alarmı çalmaya başladıktan sonra arabayı sarsan kişi uzaklaşsa da susmaz; yalnız anahtar sahibi kapatabilir. Kapatılmış bir alarm ise arabayı ne kadar sallarsan salla ses çıkarmaz. Yani cihazın aynı olaya (sarsıntı) verdiği tepki, o an hangi **durumda** olduğuna bağlıdır.' },
  { p: 'Asansör, otomat, çamaşır makinesi, trafik ışığı: “şu an hangi aşamadayım?” sorusuna göre davranan her cihaz aynı yöntemle programlanır. Bu yöntemin adı **durum makinesi**dir.' },
  { h: 'Gereksinim' },
  { list: ['Alarm kuruluyken titreşim algılanırsa siren çalar ve LED yanar.', 'Çalan alarm kendiliğinden susmaz; yalnız doğru şifre (1234) susturur.', 'Kapalı alarm, seri porttan `kur` yazılınca yeniden kurulur.', 'Tanınmayan her girişe bir cevap verilir (bu, senin kod görevin).'] },
  { h: 'Durumlar ve geçişler' },
  { fig: sketch(`${ARROW_DEF}${sym.box(70, 60, 90, 36, 'KAPALI')}${sym.box(200, 60, 90, 36, 'KURULU')}${sym.box(330, 60, 80, 36, 'ALARM')}${sym.arrow(115, 52, 155, 52, '"kur"')}${sym.arrow(245, 52, 290, 52, 'titreşim')}<path class="sk-a" d="M330 82 C 330 130, 70 130, 70 82" marker-end="url(#ar)"/>${sym.text(200, 128, 'şifre (1234)', 'sk-t')}`, 400, 140), caption: 'Her durumda yalnızca belirli olaylar dikkate alınır.' },
  { p: 'Üç kavram yeter. **Durum**: sistemin o anki modu (KAPALI, KURULU, ALARM); aynı anda yalnız birinde bulunur. **Olay**: dışarıdan gelen şey (titreşim, bir komut). **Geçiş**: belli bir durumda belli bir olay gelince başka bir duruma atlamak. Şekildeki kutular durum, oklar geçiş, okların üstündeki yazılar olaydır.' },
  { p: 'Alarmı `if`’lerle doldurmak yerine **durum makinesi** kullanmak hataları önler: ALARM durumundayken titreşim artık önemsizdir; KAPALI iken sensör tamamen yok sayılır.' },
  { p: 'Şekil ana yolu gösterir. Kodun her durumda her olaya ne yaptığını eksiksiz görmek için **geçiş tablosu** kullanılır. Boş kalan bir hücre, düşünülmemiş bir durum demektir:' },
  { table: { head: ['Durum', 'titreşim', '`kur`', '`1234`'], rows: [['KAPALI', 'yok sayılır', '→ KURULU', 'KAPALI kalır'], ['KURULU', '→ ALARM', 'KURULU kalır', '→ KAPALI'], ['ALARM', 'ALARM kalır', '→ KURULU (dikkat: Örnek 4)', '→ KAPALI, siren susar']] } },
  { h: 'Kodda durum makinesi' },
  { code: 'enum Durum { KAPALI, KURULU, ALARM };\nDurum durum = KURULU;\nswitch (durum) {\n  case KURULU: if (titresim) durum = ALARM; break;\n  case ALARM:  tone(8, 2500);               break;\n  case KAPALI:                               break;\n}' },
  { list: ['`enum`, sayılara ad verir: KAPALI 0, KURULU 1, ALARM 2 olur. Kodda 0, 1, 2 yerine adları okursun; yanlış sayı yazma ihtimali kalmaz.', '`switch (durum)`, değişkenin değerine göre tek bir `case` dalına atlar. Her dal `break` ile biter; yoksa çalışma alttaki dala da akar.', '`loop()` iki bölümdür. Üstteki **komutlar** bölümü seri porttan gelen olayları işler. Alttaki **durum makinesi** bölümü, o anki duruma göre sensöre bakar ya da sireni çalar.'] },
  { h: 'Seri porttan komut almak' },
  { list: ['`Serial.available()`: bekleyen karakter var mı? Yoksa bölüm atlanır, döngü oyalanmaz.', '`Serial.readStringUntil(\'\\n\')`: satır sonuna kadar olan metni okur.', '`k.trim()`: baştaki ve sondaki boşlukları, satır sonu artıklarını temizler. Bu yapılmazsa "1234" ile sonunda görünmez bir karakter taşıyan "1234" eşit çıkmaz.', '`k == SIFRE`: `String` türünde `==` iki metnin içeriğini karşılaştırır.'] },
  { box: 'tip', text: 'Seri port kutusuna komutu yazıp Gönder’e bas. Satır sonu olarak “Yeni satır” seçili olmalı (`readStringUntil(\'\\n\')`).' },
  { h: 'Bekletmeyen siren' },
  { fig: AL_SIREN, caption: 'ALARM durumunda siren frekansı 200 ms’de bir değişir; bir tam tekrar 400 ms sürer.' },
  { p: 'Siren satırı `millis() % 400 < 200 ? 2500 : 1800` ifadesini kullanır. `millis()` kart açıldığından beri geçen milisaniyedir; `% 400` bunu 0–399 arasında dönen bir sayaca çevirir. Sayaç ilk yarıdaysa 2500 Hz, ikinci yarıdaysa 1800 Hz seçilir. Hiç `delay(200)` yoktur: döngü 20 ms’de bir döner ve her turda hem sirenin tonunu günceller hem seri porta bakar. Siren `delay` ile yazılsaydı, şifreyi yazan kişi cevap için bekleme bitene kadar oyalanırdı.' },
  { h: 'Güvenlik düşüncesi' },
  { list: ['Yanlış şifre girişini **kaydet** ve kullanıcıya bildir.', 'Belli sayıda yanlış denemeden sonra kilitle.', 'Şifreyi koda gömmek yerine EEPROM’da sakla ve değiştirilebilir yap.'] },
  { h: 'Çözümlü örnekler' },
  { example: { title: 'Örnek 1: siren o an hangi tonda?', q: `ALARM durumundasın. \`millis()\` değeri ${AL.m1} iken ve ${AL.m2} iken buzzer hangi frekansta çalar?`, given: ['frekans = millis() % 400 < 200 ? 2500 : 1800'], steps: [`${AL.m1} % 400: ${AL.m1} = ${Math.floor(AL.m1 / 400)} × 400 + ${AL.m1 % 400}, kalan ${AL.m1 % 400}. ${AL.m1 % 400} < 200 olduğundan ${AL.tone(AL.m1)} Hz.`, `${AL.m2} % 400: ${AL.m2} = ${Math.floor(AL.m2 / 400)} × 400 + ${AL.m2 % 400}, kalan ${AL.m2 % 400}. ${AL.m2 % 400} < 200 değil, ${AL.tone(AL.m2)} Hz.`, `Döngü 20 ms’de bir döndüğü için (saniyede ${fmt(AL.loopHz, 0)} tur) ton değişimi en çok 20 ms gecikir; kulak bunu fark etmez.`], result: `${AL.m1} ms’de ${AL.tone(AL.m1)} Hz, ${AL.m2} ms’de ${AL.tone(AL.m2)} Hz.`, verify: [AL.tone(AL.m1) + AL.tone(AL.m2), 4300, 0] } },
  { example: { title: 'Örnek 2: olay dizisini tabloyla izle', q: 'Sistem KURULU başlıyor. Sırayla şu olaylar geliyor: titreşim, titreşimin durması, `1234`, titreşim, `kur`, titreşim. Her olaydan sonra durum nedir?', given: ['Geçiş tablosu (yukarıda)'], steps: ['KURULU + titreşim → **ALARM**. Siren başlar, LED yanar.', 'ALARM + titreşimin durması → **ALARM**. Bu durumda sensöre bakılmaz; siren sürer.', 'ALARM + `1234` → **KAPALI**. `noTone` ve LED LOW bu geçişte çağrılır.', 'KAPALI + titreşim → **KAPALI**. `case KAPALI` dalı boştur.', 'KAPALI + `kur` → **KURULU**.', 'KURULU + titreşim → **ALARM**.'], result: 'Durumlar sırasıyla: ALARM, ALARM, KAPALI, KAPALI, KURULU, ALARM. Aynı olay (titreşim) üç farklı durumda üç farklı sonuç verdi.' } },
  { example: { title: 'Örnek 3: 4 haneli şifre ne kadar dayanır?', q: 'Şifre 4 rakamdan oluşuyor. Bütün olasılıkları sırayla deneyen biri saniyede 1 deneme yaparsa en kötü durumda ne kadar sürede bulur? Her 3 yanlış denemeden sonra 30 saniye kilitlenme eklersen süre ne olur?', given: ['4 hane, her biri 0–9', 'hız: 1 deneme/s', 'kilit: 3 yanlışta 30 s'], steps: [`Olasılık sayısı: 10 × 10 × 10 × 10 = ${AL.kombi}.`, `Kilitsiz: ${AL.kombi} s = ${fmt(AL.hizli, 1)} saat.`, `Kilitli: her 3 deneme 30 saniyeye mal olur. ${AL.kombi} / 3 × 30 ≈ ${fmt((AL.kombi / 3) * 30, 0)} s = ${fmt(AL.kilitli, 1)} saat (deneme süreleri hariç).`, `Kazanç: yaklaşık ${fmt(AL.kilitli / AL.hizli, 0)} kat. Bir hane eklemek (5 hane) süreyi ayrıca 10 kat uzatır.`], result: `Kilitsiz ${fmt(AL.hizli, 1)} saat, kilitli yaklaşık ${fmt(AL.kilitli, 1)} saat. Kilitleme, birkaç satır kodla denemeyi pahalı hâle getirir.`, verify: [AL.kilitli, 27.78, 0.01] } },
  { example: { title: 'Örnek 4: arıza teşhisi, “KURULU” yazıyor ama siren çalıyor', q: 'Alarm çalarken seri porttan şifre yerine `kur` gönderdin. Seri port “Durum: KURULU” yazdı, ama buzzer ötmeye ve LED yanmaya devam ediyor. Bu hata dersin kodunda gerçekten var; simülatörde deneyebilirsin. Neden oluyor, nasıl düzelir?', steps: ['Komutlar bölümüne bak: `kur` hangi durumda gelirse gelsin `durum = KURULU` yapıyor. ALARM’dan KURULU’ya, şekilde olmayan bir geçiş var.', 'Çıkışlara bak: süresiz `tone()` ve `digitalWrite(13, HIGH)` hafızalıdır. `noTone` ile LED’i söndüren satırlar yalnız şifre dalındadır; `kur` dalında yoktur.', 'Sonuç: değişken KURULU diyor, çıkışlar ALARM’da kalmış. Durum ile çıkışlar birbirinden kopmuş.', 'Düzeltme 1 (güvenli olan): `kur` komutunu yalnız KAPALI durumunda kabul et: `if (k == "kur" && durum == KAPALI)`. Böylece çalan alarm şifresiz susturulamaz.', 'Genel kural: çıkışları geçiş anında ayarla. Bir durumdan çıkarken o durumun açtığı her şeyi kapat.'], result: 'Geçiş tablosundaki ALARM + `kur` hücresi düşünülmemişti. Tabloyu eksiksiz doldurmak bu tür açıkları kod yazmadan önce gösterir.' } },
  { h: 'Sık yapılan hatalar' },
  { box: 'mistake', title: '`break` yazmayı unutmak', text: '`case KURULU` dalının sonunda `break` olmazsa çalışma `case ALARM` dalına akar ve alarm kurulu olduğu sürece siren çalar. Belirti: titreşim yokken, durum yazısı değişmeden ses gelir.' },
  { box: 'mistake', title: 'Durumu `=` ile sınamak', text: '`if (durum = ALARM)` karşılaştırmaz, **atar**: durum her turda ALARM olur. Karşılaştırma `==` ile yapılır.' },
  { h: 'Gerçek dünyayla fark' },
  { list: ['Simülatörde “Salla” açık kaldığı sürece sensörün DO çıkışı sürekli HIGH kalır. Gerçek SW-420 sarsıldığında çok kısa ve düzensiz darbeler verir; 20 ms’de bir bakan döngü bunları kaçırabilir. Gerçek alarmda sensör bir **kesme** pinine bağlanır (`attachInterrupt`).', 'Gerçek Arduino’da `readStringUntil`, satır sonu gelmezse 1 saniyeye kadar bekler ve bu sırada siren tonu takılır. Simülatörde bu bekleme yoktur; satır sonu ayarının doğru seçilmesi gerçek kartta daha da önemlidir.', 'Şifre kaynak kodda açık yazılıdır: kodu gören herkes okur. Gerçek üründe şifrenin kendisi değil, özeti saklanır.', 'Durum değişkeni RAM’de tutulur. Elektrik gidip gelince kart baştan başlar ve alarm yeniden KURULU olur; bu, burada güvenli taraftaki varsayılandır.'] },
  { recap: ['Durum makinesi üç şeyden oluşur: durumlar, olaylar ve geçişler.', '`enum` durumlara ad verir, `switch` o anki duruma ait dalı çalıştırır; her dal `break` ile biter.', 'Geçiş tablosunun her hücresini doldur: boş hücre, düşünülmemiş bir davranıştır.', 'Çıkışlar hafızalıdır; bir durumdan çıkarken açtıklarını kapat (`noTone`, LED LOW).', '`millis() % periyot` ile `delay` kullanmadan zamanlama yapılır; döngü komutlara açık kalır.', 'Seri komut: `available`, `readStringUntil`, `trim`, sonra `==` ile karşılaştır.'] },
  { check: [{ q: '`enum Durum { KAPALI, KURULU, ALARM };` satırında KURULU hangi sayıya karşılık gelir?', a: '1. Sayma 0’dan başlar: KAPALI 0, KURULU 1, ALARM 2.' }, { q: 'Siren periyodunu 400 ms yerine 1 saniye yapmak ve tonları eşit sürede çalmak için ifadeyi nasıl değiştirirsin?', a: '`millis() % 1000 < 500 ? 2500 : 1800`. Periyot 1000, yarısı 500.' }, { q: 'Alarma “SAYIM” adında dördüncü bir durum eklersen (kurulduktan sonra 10 s çıkış süresi), geçiş tablosuna en az ne eklenir?', a: 'Bir satır (SAYIM durumunda her olaya ne olacağı) ve bir olay sütunu (süre doldu). Ayrıca KAPALI + `kur` hücresi artık KURULU’ya değil SAYIM’a gider.' }, { q: 'Kullanıcı “1234 ” (sonunda boşlukla) gönderdi. Alarm susar mı?', a: 'Evet. `trim()` sondaki boşluğu siler, geriye "1234" kalır ve şifreyle eşleşir.' }, { q: 'Siren `tone(8, 2500); delay(200); tone(8, 1800); delay(200);` diye yazılsaydı şifre girişinde ne fark ederdin?', a: 'Döngü turu 20 ms yerine 400 ms’yi aşardı; gönderdiğin şifre en kötü durumda yaklaşık yarım saniye sonra işlenirdi. Daha uzun beklemelerde gecikme iyice belirginleşir.' }] },
];

const TH_ROBOT = [
  { h: 'Neden önemli?' },
  { box: 'life', text: 'Büyük depolarda raflar arasında yük taşıyan robot arabalar, zemine çekilmiş bantları ya da çizgileri izler. Fabrikalardaki otomatik taşıyıcılar da öyle. Çizgi izleme, bir robotun “çevresine bakıp hareketini düzeltmesinin” en yalın örneğidir ve robot yarışmalarının ilk kategorisidir.' },
  { p: 'Önceki projelerde çıkış (ses, lamba, ekran) girişleri etkilemiyordu. Burada etkiliyor: motorlar robotu hareket ettirir, robot hareket edince sensörlerin gördüğü zemin değişir. Giriş ile çıkış arasındaki bu halka, **kapalı çevrim**in ta kendisidir.' },
  { h: 'Sistem ve bağlantılar' },
  { fig: sketch(`${ARROW_DEF}${sym.box(55, 45, 90, 32, '2 × sensör')}${sym.box(165, 45, 80, 32, 'Arduino')}${sym.box(265, 45, 70, 32, 'L298N')}${sym.box(345, 45, 54, 32, 'motor')}${sym.arrow(100, 45, 125, 45, '')}${sym.arrow(205, 45, 230, 45, '')}${sym.arrow(300, 45, 318, 45, '')}<path class="sk-a" d="M345 61 C 345 110, 55 110, 55 61" marker-end="url(#ar)"/>${sym.text(200, 108, 'robot hareket eder, sensörün gördüğü zemin değişir', 'sk-al')}`, 380, 120), caption: 'Algıla, karar ver, sür. Alttaki ok geri beslemedir: çıkış, girişi değiştirir.' },
  { table: { head: ['Uç', 'Arduino pini', 'Görevi'], rows: [['Sol sensör OUT', '2', 'siyah bantta HIGH'], ['Sağ sensör OUT', '3', 'siyah bantta HIGH'], ['L298N ENA', '5 (PWM)', 'sol motorun hızı'], ['L298N IN1 / IN2', '7 / 8', 'sol motorun yönü'], ['L298N IN3 / IN4', '9 / 10', 'sağ motorun yönü'], ['L298N ENB', '6 (PWM)', 'sağ motorun hızı'], ['Pil (7,4 V)', 'L298N güç girişi', 'motor akımı pilden gelir, Arduino pininden değil'], ['GND', 'ortak', 'Arduino, sürücü ve pil eksisi birleşir']] } },
  { h: 'Diferansiyel sürüş' },
  { p: 'Robotun direksiyonu yoktur: iki tekerleğin **hız farkı** onu döndürür. İkisi aynı hızda → düz; sol yavaş → sola; biri ileri biri geri → **yerinde** döner. Arkadaki serbest (sarhoş) teker yalnızca dengeyi sağlar.' },
  { fig: sketch(`${ARROW_DEF}${sym.box(190, 70, 120, 70, 'Robot')}${sym.arrow(130, 95, 130, 25, 'sol hız')}${sym.arrow(250, 95, 250, 45, 'sağ hız')}${sym.text(190, 140, 'sol > sağ → sağa döner')}`, 380, 160), caption: 'Hızlı dönen teker dışta kalır; robot yavaş tekerin tarafına döner.' },
  { p: 'Neden böyle? Bir saniyede sol teker daha uzun, sağ teker daha kısa yol alırsa gövde düz kalamaz; kısa yol alan tekerin etrafında kıvrılır. Fark ne kadar büyükse dönüş o kadar keskindir:' },
  { formula: 'ω = (v_sağ − v_sol) / b        R = (b / 2) · (v_sağ + v_sol) / (v_sağ − v_sol)', where: `ω: dönme hızı (rad/s), R: robotun ortasının çizdiği dairenin yarıçapı, b: iki teker arası açıklık (simülatördeki robotta ${RB.b} cm).` },
  { h: 'Motor sürücü ve `motorlar()` fonksiyonu' },
  { p: 'L298N her motor için üç uç ister: iki yön girişi (IN) ve bir hız girişi (EN). Yön girişlerinden biri HIGH öbürü LOW ise motor döner; yerlerini değiştirirsen ters döner. EN ucuna verilen PWM (`analogWrite`, 0–255) motorun gördüğü ortalama gerilimi, dolayısıyla hızı ayarlar.' },
  { table: { head: ['IN1', 'IN2', 'ENA', 'Sol motor'], rows: [['HIGH', 'LOW', 'PWM > 0', 'ileri'], ['LOW', 'HIGH', 'PWM > 0', 'geri'], ['LOW', 'LOW', 'herhangi', 'durur'], ['herhangi', 'herhangi', '0', 'serbest kalır']] } },
  { code: 'void motorlar(int sol, int sag) {      // -255 .. 255 (+ ileri)\n  digitalWrite(IN1, sol > 0); digitalWrite(IN2, sol < 0); analogWrite(ENA, abs(sol));\n  digitalWrite(IN3, sag > 0); digitalWrite(IN4, sag < 0); analogWrite(ENB, abs(sag));\n}' },
  { p: 'Başlangıç kodundaki bu fonksiyon üç ucu tek sayıya indirger: işaret yönü, büyüklük hızı verir. `sol > 0` karşılaştırması doğruysa 1 (HIGH), yanlışsa 0 (LOW) üretir; `abs(sol)` eksi işaretini atıp PWM değerini bırakır. `motorlar(150, 150)` düz ileri, `motorlar(-60, 160)` sol tekeri geri, sağı ileri çevirerek keskin sola dönüş demektir.' },
  { h: 'Çizgi sensörü (TCRT5000)' },
  { p: 'Kızılötesi LED zemine ışık yollar, fototransistör yansımayı ölçer. **Beyaz** zemin yansıtır → OUT **LOW**; **siyah** bant ışığı yutar → OUT **HIGH**. İki sensör bandın iki yanına yerleştirilir: normalde ikisi de beyaz görür.' },
  { fig: ROBOT_CASES, caption: 'Üstten görünüş: gri şerit bant, dikdörtgen robotun önü, noktalar sensörler. Robot sağa kayınca bant sol sensörün altına girer.' },
  { table: { head: ['Sol', 'Sağ', 'Anlamı', 'Hareket'], rows: [['beyaz', 'beyaz', 'çizgi ortada', 'düz git'], ['siyah', 'beyaz', 'çizgi sola kaydı', 'sola dön'], ['beyaz', 'siyah', 'çizgi sağa kaydı', 'sağa dön'], ['siyah', 'siyah', 'kesişim / dik dönüş', 'düz geç (ya da dur)']] } },
  { h: 'Kapalı çevrim kontrol' },
  { p: 'Robot her döngüde sensörü okur, hatayı düzeltecek yönde sürer ve hemen tekrar okur. Bu **açma-kapama (bang-bang)** kontrolüdür; hız arttıkça döngü hızlı olmazsa robot virajda çizgiyi kaçırır.' },
  { p: 'Karşıtı **açık çevrim**dir: “2 saniye düz git, 0,5 saniye sola dön” gibi yalnız süreye güvenen kod. Pil biraz zayıflasa ya da zemin biraz kaygan olsa robot başka yere varır ve bunu fark etmez. Kapalı çevrimde hata her turda ölçülür, bu yüzden küçük sapmalar birikmez. Açma-kapama kontrolün bedeli zikzaktır: robot çizginin bir yanından öbür yanına sürekli düzeltme yapar.' },
  { h: 'Kodun iskeleti' },
  { steps: ['**Oku**: iki sensörü `digitalRead` ile `bool` değişkenlere al (siyah = doğru).', '**Karar ver**: yukarıdaki tablonun dört satırını `if / else if / else` zincirine çevir. İki satırın hareketi aynı olduğu için üç dal yeter.', '**Sür**: her dalda `motorlar(sol, sag)` çağır. Dönüşlerde iç tekeri yavaşlatmak ya da geri çevirmek, dış tekeri biraz hızlandırmak dönüşü keskinleştirir.', '**Kısa bekle**: `delay(2)` gibi çok kısa bir bekleme yeter. Uzun bekleme robotu kör eder.'] },
  { box: 'tip', text: 'Robot dünyasını **Araçlar → Robot dünyası** ya da komut paletinden (Ctrl+K) açabilirsin. Sensör LED’leri kırmızıysa altında siyah bant var.' },
  { h: 'Çözümlü örnekler' },
  { example: { title: 'Örnek 1: PWM 150 motora ne verir?', q: 'Kod `analogWrite(ENA, 150)` çağırıyor. Görev oranı yüzde kaçtır? Pil 7,4 V ise motorun gördüğü ortalama gerilim ideal olarak kaç volttur?', given: ['PWM aralığı 0–255', 'pil 7,4 V'], steps: [`Görev oranı: 150 / 255 = %${fmt(RB.duty * 100, 1)}.`, `İdeal ortalama gerilim: 7,4 × ${fmt(RB.duty, 3)} = ${fmt(RB.vIdeal, 2)} V.`, 'Gerçek değer daha düşüktür: L298N’in içindeki transistörlerde gerilim kaybolur (yük altında 2 V’a kadar). Motorun hızı ayrıca yüke bağlıdır; PWM değeri hızı doğrudan vermez, yalnız “ne kadar itileceğini” belirler.'], result: `Görev oranı %${fmt(RB.duty * 100, 1)}; ideal ortalama gerilim ${fmt(RB.vIdeal, 2)} V, sürücü kaybıyla bunun altında.`, verify: [RB.vIdeal, 4.35, 0.005] } },
  { example: { title: 'Örnek 2: hız farkından dönüş', q: `Sol teker ${RB.vL} cm/s, sağ teker ${RB.vR} cm/s hızla ileri dönüyor; teker açıklığı ${RB.b} cm. Robot hangi yöne, hangi yarıçapla döner ve 90° dönmesi ne kadar sürer? Tekerler ±20 cm/s ile ters yönlere dönseydi ne olurdu?`, given: [`v_sol = ${RB.vL} cm/s`, `v_sağ = ${RB.vR} cm/s`, `b = ${RB.b} cm`], steps: ['Sağ teker hızlı: robot **sola** döner.', `Dönme hızı: ω = (${RB.vR} − ${RB.vL}) / ${RB.b} = ${fmt(RB.w, 2)} rad/s (saniyede yaklaşık ${fmt(RB.wDeg, 0)}°).`, `Yarıçap: R = (${RB.b} / 2) × (${RB.vR} + ${RB.vL}) / (${RB.vR} − ${RB.vL}) = ${fmt(RB.R, 0)} cm.`, `90° = π / 2 rad. Süre: ${fmt(Math.PI / 2, 2)} / ${fmt(RB.w, 2)} = ${fmt(RB.t90, 2)} s.`, `Ters yönlü tekerler: toplam hız sıfır, R = 0 (yerinde dönüş). ω = 40 / ${RB.b} = ${fmt(RB.wSpin, 2)} rad/s; 90° yalnız ${fmt(RB.t90Spin, 2)} s sürer.`], result: `Robot ${fmt(RB.R, 0)} cm yarıçaplı bir yay çizerek sola döner; 90° için ${fmt(RB.t90, 2)} s gerekir. Bir tekeri geri çevirmek dönüşü iki kat hızlandırır ve yarıçapı sıfırlar.`, verify: [RB.R, 13, 0.001] } },
  { example: { title: 'Örnek 3: döngü ne kadar hızlı olmalı?', q: `Tekerlek çapı ${fmt(RB.cap, 1)} cm ve teker dakikada ${RB.rpm} devir yapıyor. Robot bir döngü turunda kaç cm ilerler: bekleme \`delay(2)\` iken ve \`delay(100)\` iken? Bant yaklaşık 2 cm genişliğinde.`, given: [`çap = ${fmt(RB.cap, 1)} cm`, `${RB.rpm} dev/dk`, 'bant ≈ 2 cm'], steps: [`Tekerin çevresi: π × ${fmt(RB.cap, 1)} = ${fmt(RB.cevre, 1)} cm.`, `Hız: ${RB.rpm} / 60 × ${fmt(RB.cevre, 1)} = ${fmt(RB.v120, 1)} cm/s. Hesabı kolaylaştırmak için ${RB.vHiz} cm/s alalım.`, `delay(2): ${RB.vHiz} × 0,002 = ${fmt(RB.d2, 2)} cm. Robot her milimetrede bir zemine bakar.`, `delay(100): ${RB.vHiz} × 0,1 = ${fmt(RB.d100, 0)} cm. Bu, bandın genişliğinin iki katıdır.`, 'Yorum: 100 ms’lik beklemede sensör bandın üstünden hiç “siyah” okumadan atlayabilir; robot çizgiyi geçtiğini anlamaz.'], result: `delay(2) ile tur başına ${fmt(RB.d2, 2)} cm, delay(100) ile ${fmt(RB.d100, 0)} cm yol alınır. Tur başına yol, bant genişliğinden belirgin biçimde küçük olmalıdır.`, verify: [RB.d100, 4, 0.001] } },
  { example: { title: 'Örnek 4: arıza teşhisi, çizgiden kaçan robot', q: 'Robot düz giderken sorun yok. Bant bir sensörün altına girer girmez robot çizgiye dönmek yerine hızla uzaklaşıyor ve pistten çıkıyor. Neden?', steps: ['Düz gidiş doğru: iki motor da ileri dönüyor, yön kabloları sağlam.', 'Düzeltme anında robot yanlış tarafa dönüyor. Kapalı çevrimde düzeltme ters yönde uygulanırsa hata küçülmez, **büyür**: her düzeltme robotu çizgiden biraz daha uzaklaştırır.', 'İki olası neden var: sensör pinleri yer değiştirmiş (SOL aslında sağ sensörü okuyor) ya da koddaki iki dönüş dalının `motorlar` çağrıları birbirinin yerine yazılmış.', 'Ayırt etmek için simülasyonu yavaşça izle ya da tek bir sensörü siyaha çek: hangi teker yavaşlıyor? Siyah gören sensörün tarafındaki teker yavaşlamalıdır.'], result: 'Düzeltmenin yönü ters. Kural: siyahı gören taraftaki teker yavaşlar (ya da geri döner), karşı taraftaki hızlanır.' } },
  { h: 'Sık yapılan hatalar' },
  { box: 'mistake', title: 'Döngüye uzun `delay` koymak', text: 'Seri porta yazı yazdırmak ya da “robot sakinleşsin” diye eklenen 50–100 ms’lik beklemeler robotu o süre boyunca kör eder. Belirti: düz yolda sorun yok, virajda robot çizgiyi geçip gider.' },
  { box: 'mistake', title: 'Çok düşük PWM vermek', text: 'Motor, sürtünmeyi yenecek kadar itilmezse hiç dönmez (ölü bölge); robot dünyasının fizik modelinde de böyledir. Dönüşte iç tekere küçük bir pozitif değer vermek çoğu zaman “dur” demekle aynıdır. Keskin dönüş için iç tekeri geri çevirmek daha etkilidir.' },
  { h: 'Gerçek dünyayla fark' },
  { list: ['Robot dünyası motorun geri EMF’sini, sürtünmeyi, tekerlek ataletini ve lastik kaymasını hesaba katar; robot bu yüzden anında durup dönmez, virajda biraz savrulur.', 'Simülatörde iki motor özdeştir. Gerçekte aynı PWM’de iki motor aynı hızda dönmez; robot düz komutla hafifçe yana kayar. Kapalı çevrim bu farkı da kendiliğinden düzeltir.', 'Gerçek TCRT5000 modülünde eşiği ayarlayan bir trimpot vardır; sensörün yerden yüksekliği ve ortamdaki güneş ışığı okumayı etkiler. Yarıştan önce pistte ayar yapılır.', 'Pil boşaldıkça motor gerilimi ve hız düşer; aynı kod dolu pille virajı kaçırıp yarı dolu pille tamamlayabilir.'] },
  { recap: ['Diferansiyel sürüşte dönüşü iki tekerin hız farkı belirler: ω = (v_sağ − v_sol) / b.', 'L298N’de IN uçları yönü, EN ucundaki PWM hızı ayarlar; `motorlar(sol, sag)` bunu işaretli tek sayıya indirger.', 'TCRT5000: beyaz zeminde LOW, siyah bantta HIGH.', 'Kural: siyahı gören taraftaki teker yavaşlar; iki sensör aynı şeyi görüyorsa düz gidilir.', 'Kapalı çevrimde çıkış girişi değiştirir ve hata her turda yeniden ölçülür; düzeltme yönü ters olursa hata büyür.', 'Döngü turu başına alınan yol bant genişliğinden küçük kalmalıdır: kısa bekleme, makul hız.'] },
  { check: [{ q: '`motorlar(-120, 120)` çağrısı robota ne yaptırır?', a: 'Sol teker geri, sağ teker ileri döner: robot olduğu yerde sola döner (R = 0).' }, { q: `Sol teker 20 cm/s, sağ teker 20 cm/s ise ω ve R ne olur?`, a: 'ω = 0: robot dönmez, düz gider. R formülünde payda sıfır olur; yarıçap sonsuzdur, yani yol bir doğrudur.' }, { q: 'Beyaz zemin üzerine siyah bant yerine siyah zemin üzerine beyaz bant kullanılsaydı kodda neyi değiştirirdin?', a: 'Sensör anlamları tersine döner: bant artık LOW verir. Okumaları tersle (`!digitalRead(...)`), gerisi aynı kalır.' }, { q: 'Robot düz yolda da sürekli sağa sola sallanıyor. Bu bir arıza mı?', a: 'Hayır, açma-kapama kontrolün doğal sonucudur: robot ancak bir sensör bandı görünce düzeltir. Sallantıyı azaltmak için dönüş komutlarını yumuşatabilir ya da oransal kontrole geçebilirsin.' }, { q: 'Hızı iki katına çıkardın ve robot virajı kaçırmaya başladı. Kodda hangi iki şeyi denersin?', a: 'Dönüşü sertleştirmek (iç tekeri daha hızlı geri çevirmek) ve döngüdeki beklemeyi kısaltmak. İkisi de tur başına düzeltmeyi artırır.' }] },
];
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
    theory: TH_PARK,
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
    theory: TH_EV,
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
    theory: TH_HAVA,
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
    theory: TH_ALARM,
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
    theory: TH_ROBOT,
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
