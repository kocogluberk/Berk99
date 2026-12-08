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

const fmt = (v, d = 2) => v.toFixed(d).replace('.', ',');
const line = (d, cls = 'sk-s') => `<path class="${cls}" d="${d}"/>`;
const ADC_MAX = 1023;
const VREF = 5;
/** Uno ADC'si: gerilim → 0..1023 (simülatördeki yuvarlamayla aynı) */
const adcOf = (v) => Math.max(0, Math.min(ADC_MAX, Math.round((v / VREF) * ADC_MAX)));
/** Arduino map(): tam sayı, kesirli kısım atılır */
const amap = (x, a, b, c, d) => Math.trunc(((x - a) * (d - c)) / (b - a) + c);
/** 16 bit işaretli int'e sarma (gerçek Uno'daki taşma) */
const wrap16 = (n) => ((((n + 32768) % 65536) + 65536) % 65536) - 32768;

// --- 8.1 ultrasonik
const V_SES = 343; // m/s, 20 °C
const CM_US = V_SES / 1e4; // cm/µs
const US_CM = 2 / CM_US; // gidiş-dönüş, µs/cm
const DIV58 = 58;
const vSes = (t) => 331 + 0.6 * t;
const ECHO_EX = 2060;
const CM_EX1 = Math.trunc(ECHO_EX / DIV58);
const CM_EX2 = 40;
const ECHO_EX2 = CM_EX2 * DIV58;
const BIP_EX2 = amap(CM_EX2, 0, 100, 40, 600);
const T_COLD = 5;
const D_COLD = 200;
const ECHO_COLD = (2 * D_COLD) / (vSes(T_COLD) / 1e4);
const CM_COLD = Math.trunc(ECHO_COLD / DIV58);
const CM_COLD_FIX = (ECHO_COLD * (vSes(T_COLD) / 1e4)) / 2;
const RANGE_MAX = 400;
const ECHO_MAX_MS = (RANGE_MAX * DIV58) / 1000;

function echoTimingFig() {
  let s = ARROW_DEF;
  s += sym.text(52, 38, 'TRIG', 'sk-t', 'end') + sym.text(52, 80, 'ses', 'sk-t', 'end') + sym.text(52, 124, 'ECHO', 'sk-t', 'end');
  s += line('M60 40 H80 V22 H92 V40 H370');
  s += sym.text(86, 15, '10 µs', 'sk-al');
  let b = 'M60 82 H100';
  for (let i = 0; i < 8; i++) b += ' V66 h3 V82 h3';
  s += line(`${b} H370`);
  s += sym.text(124, 60, '8 darbe, 40 kHz', 'sk-al', 'start');
  s += line('M60 126 H150 V104 H290 V126 H370');
  s += sym.arrow(154, 140, 286, 140) + sym.arrow(286, 140, 154, 140);
  s += sym.text(220, 98, 'HIGH süresi = yankı süresi', 'sk-al');
  s += sym.text(220, 156, 'süre (µs) = mesafe (cm) × 58', 'sk-t');
  return sketch(s, 380, 164);
}

// --- 8.2 sıcaklık
const LM35_MV = 10; // mV/°C
const ADC_STEP_MV = (VREF / ADC_MAX) * 1000;
const ADC_STEP_C = ADC_STEP_MV / LM35_MV;
const lm35Calc = (adc) => (adc * 500) / ADC_MAX;
const ADC_T1 = 51;
const V_T1 = (ADC_T1 * VREF) / ADC_MAX;
const T_T1 = lm35Calc(ADC_T1);
const T_OVF = 40;
const ADC_OVF = adcOf((T_OVF * LM35_MV) / 1000);
const RAW_OVF = ADC_OVF * 500;
const WRAP_OVF = wrap16(RAW_OVF);
const BAD_OVF = Math.trunc(WRAP_OVF / ADC_MAX);
const SIM_OVF = Math.trunc(RAW_OVF / ADC_MAX);
const ADC_FIRST_OVF = Math.floor(32767 / 500) + 1;
const DHT_H = 45;
const DHT_T = 24;
const DHT_SUM = (DHT_H + 0 + DHT_T + 0) & 255;
const DHT_BAD = 25;

function dhtFrameFig() {
  const cells = [
    ['nem', 'tam', DHT_H],
    ['nem', 'ondalık', 0],
    ['sıcaklık', 'tam', DHT_T],
    ['sıcaklık', 'ondalık', 0],
    ['toplam', 'baytı', DHT_SUM],
  ];
  let s = '';
  cells.forEach(([name, sub, v], i) => {
    const x = 46 + i * 72;
    s += sym.box(x, 50, 68, 30, String(v));
    s += sym.text(x, 26, `${i + 1}. bayt`, 'sk-al') + sym.text(x, 82, name) + sym.text(x, 95, sub);
  });
  s += sym.text(190, 116, `${DHT_H} + 0 + ${DHT_T} + 0 = ${DHT_SUM}: toplam tutuyorsa paket sağlam`, 'sk-al');
  return sketch(s, 380, 124);
}

// --- 8.3 PIR + LDR
const R_ALT = 10000;
const ldrV = (lux) => (VREF * R_ALT) / (R_ALT + ldrR(lux));
const LUX_EX = 100;
const R_EX = ldrR(LUX_EX);
const V_EX = ldrV(LUX_EX);
const ADC_LDR_EX = adcOf(V_EX);
const ESIK_ISIK = 500;
const V_ESIK = (ESIK_ISIK * VREF) / ADC_MAX;
const R_ESIK = (R_ALT * (ADC_MAX - ESIK_ISIK)) / ESIK_ISIK;
const LUX_ESIK = 10 * Math.pow(R_ESIK / 10000, -1 / 0.8); // ldrR'nin tersi
const PIR_HOLD = 2;
const LOOP_S = 0.2;

function dividerFig() {
  let s = sym.text(120, 14, '5 V');
  s += sym.wire([[120, 20], [120, 30]]) + sym.resistor(120, 55, 'LDR', true);
  s += sym.wire([[120, 80], [120, 90]]) + sym.dot(120, 85) + sym.wire([[120, 85], [200, 85]]);
  s += sym.text(206, 89, 'A0', 'sk-al', 'start');
  s += sym.resistor(120, 115, '10 kΩ', true) + sym.ground(120, 140);
  s += sym.text(232, 50, 'aydınlık: LDR küçülür,', 'sk-t', 'start') + sym.text(232, 64, 'A0 5 V’a yaklaşır', 'sk-t', 'start');
  s += sym.text(232, 114, 'karanlık: LDR büyür,', 'sk-t', 'start') + sym.text(232, 128, 'A0 0 V’a yaklaşır', 'sk-t', 'start');
  return sketch(s, 380, 164);
}

function pirTimingFig() {
  let s = ARROW_DEF;
  s += sym.text(62, 40, 'hareket', 'sk-t', 'end') + sym.text(62, 88, 'OUT', 'sk-t', 'end');
  s += line('M70 42 H110 V22 H190 V42 H370');
  s += line('M70 90 H110 V70 H280 V90 H370');
  s += line('M190 46 V104', 'sk-a');
  s += line('M280 94 V104', 'sk-a');
  s += sym.arrow(194, 104, 276, 104) + sym.arrow(276, 104, 194, 104);
  s += sym.text(235, 120, `bekleme: ${PIR_HOLD} s`, 'sk-al');
  s += sym.text(150, 16, 'biri geçiyor', 'sk-al');
  return sketch(s, 380, 128);
}

// --- 8.4 LCD
const LCD_COLS = 16;
const ADDR_ALT = 0x3f;
const hex = (n) => n.toString(16).toUpperCase();
const LCD_ROW0 = 'Sicaklik: 24 C';
const LCD_ROW1 = 'Nem: %45 OK';
const WORD_C = 'Merhaba';
const COL_C = Math.trunc((LCD_COLS - WORD_C.length) / 2);
const COL_R = LCD_COLS - 'OK'.length;
const GHOST_OLD = 'Mesafe: 120 cm';
const GHOST_NEW = 'Mesafe: 85 cm';
const GHOST_OUT = GHOST_NEW + GHOST_OLD.slice(GHOST_NEW.length);

function lcdGridFig() {
  const x0 = 34;
  const cw = 20.5;
  let s = '';
  [LCD_ROW0, LCD_ROW1].forEach((row, r) => {
    const y = 30 + r * 26;
    s += sym.text(x0 - 8, y + 17, String(r), 'sk-al', 'end');
    for (let c = 0; c < LCD_COLS; c++) {
      s += `<rect class="sk-s" x="${x0 + c * cw}" y="${y}" width="${cw}" height="26" style="stroke-width:0.8"/>`;
      if (row[c] && row[c] !== ' ') s += sym.text(x0 + (c + 0.5) * cw, y + 17, row[c]);
    }
  });
  for (let c = 0; c < LCD_COLS; c++) s += sym.text(x0 + (c + 0.5) * cw, 22, String(c), 'sk-al');
  s += sym.text(x0 + 8 * cw, 102, 'üstte sütun numarası, solda satır numarası', 'sk-t');
  return sketch(s, 380, 110);
}

function i2cBusFig() {
  let s = sym.box(46, 46, 64, 52, 'Uno');
  s += sym.text(84, 34, 'A4', 'sk-al', 'start') + sym.text(84, 62, 'A5', 'sk-al', 'start');
  s += sym.wire([[78, 38], [366, 38]]) + sym.wire([[78, 66], [366, 66]]);
  s += sym.text(366, 32, 'SDA', 'sk-t', 'end') + sym.text(366, 80, 'SCL', 'sk-t', 'end');
  [['LCD', 0x27], ['OLED', 0x3c], ['BMP280', 0x76]].forEach(([name, a], i) => {
    const x = 150 + i * 84;
    s += sym.dot(x - 10, 38) + sym.dot(x + 10, 66);
    s += sym.wire([[x - 10, 38], [x - 10, 104]]) + sym.wire([[x + 10, 66], [x + 10, 104]]);
    s += sym.box(x, 122, 72, 36, name) + sym.text(x, 154, `0x${hex(a)}`, 'sk-al');
  });
  return sketch(s, 380, 162);
}

// --- 8.5 servo / step
const PERIOD_MS = 20;
const pulseNom = (a) => 1 + a / 180; // ders modeli: 1–2 ms
const pulseLib = (a) => (544 + (a / 180) * (2400 - 544)) / 1000; // Arduino Servo kütüphanesi varsayılanı
const pulseSim = (a) => 0.5 + (a / 180) * 2; // simülatördeki servo modeli
const ANG_EX = 60;
const PULSE_EX = pulseNom(ANG_EX);
const DUTY_EX = (PULSE_EX / PERIOD_MS) * 100;
const POT_EX = 200;
const ANG_POT = amap(POT_EX, 0, ADC_MAX, 0, 180);
const POT_EX2 = 100;
const ANG_POT2 = amap(POT_EX2, 0, ADC_MAX, 0, 180);
const clampA = (a) => Math.min(Math.max(a, 30), 150);
const STEPS_REV = 2048;
const STEP_ANG = 120;
const STEP_N = Math.round((STEP_ANG / 360) * STEPS_REV);
const STEP_REAL = (STEP_N * 360) / STEPS_REV;
const STEP_RPM = 10;
const STEP_SEC = (STEP_N * 60) / (STEP_RPM * STEPS_REV);
const SERVO_DPS = 600; // simülatördeki dönüş hızı, °/s

function servoPulseFig() {
  let s = ARROW_DEF;
  const P = 140;
  [[0, 14], [90, 21], [180, 28]].forEach(([a, wd], i) => {
    const y = 40 + i * 38;
    s += sym.text(84, y - 4, `${a}°: ${fmt(pulseNom(a), 1)} ms`, 'sk-t', 'end');
    s += line(`M92 ${y} H100 V${y - 18} h${wd} V${y} H${100 + P} V${y - 18} h${wd} V${y} H372`);
  });
  s += sym.arrow(104, 136, 236, 136) + sym.arrow(236, 136, 104, 136);
  s += sym.text(170, 152, `periyot: ${PERIOD_MS} ms (50 Hz)`, 'sk-al');
  return sketch(s, 380, 160);
}

// --- 8.6 röle
const ESIK_GAZ = 400;
const BIRAK_GAZ = ESIK_GAZ - 50;
const adcV = (n) => (n * VREF) / ADC_MAX;
const V_CEK = adcV(ESIK_GAZ);
const V_BIRAK = adcV(BIRAK_GAZ);
const LOAD_V = 24;
const LOAD_I = 0.5;
const LOAD_P = LOAD_V * LOAD_I;
const PIN_P = 5 * 0.02;
const I_MQ = 0.15;
const I_COIL = 0.07;
const I_UNO = 0.05;
const I_5V = I_MQ + I_COIL + I_UNO;
const USB_MAX = 0.5;
const FAN_SIM_A = 0.109; // simülatörde 12 V'ta ölçülen fan akımı
const HYS_PTS = [[0, 170], [2, 170], [4, 545], [9, 545], [11, 380], [15, 380], [17, 330], [22, 330]];
const crossX = (y) => {
  for (let i = 1; i < HYS_PTS.length; i++) {
    const [x0, y0] = HYS_PTS[i - 1];
    const [x1, y1] = HYS_PTS[i];
    if ((y0 - y) * (y1 - y) < 0) return x0 + ((y - y0) / (y1 - y0)) * (x1 - x0);
  }
  return 0;
};
const firstCross = crossX(ESIK_GAZ);
const lastCross = (() => {
  for (let i = HYS_PTS.length - 1; i > 0; i--) {
    const [x0, y0] = HYS_PTS[i - 1];
    const [x1, y1] = HYS_PTS[i];
    if ((y0 - BIRAK_GAZ) * (y1 - BIRAK_GAZ) < 0) return x0 + ((BIRAK_GAZ - y0) / (y1 - y0)) * (x1 - x0);
  }
  return 0;
})();

function relayWiringFig() {
  let s = sym.box(48, 80, 72, 96, '') + sym.text(48, 26, 'Uno');
  s += sym.box(180, 80, 104, 96, '');
  s += sym.text(180, 26, 'röle modülü');
  s += line('M180 36 V124', 'sk-a').replace('class="sk-a"', 'class="sk-a" stroke-dasharray="4 3"');
  s += sym.text(180, 142, 'yalıtım', 'sk-al');
  [['7', 'IN', 52], ['5V', 'VCC', 80], ['GND', 'GND', 108]].forEach(([a, b2, y]) => {
    s += line(`M84 ${y} H128`) + sym.text(80, y + 4, a, 'sk-t', 'end') + sym.text(134, y + 4, b2, 'sk-t', 'start');
  });
  s += sym.text(226, 56, 'NO', 'sk-t', 'end') + sym.text(226, 112, 'COM', 'sk-t', 'end');
  s += sym.box(322, 52, 56, 28, 'Fan') + sym.box(322, 108, 56, 28, '12 V');
  s += sym.wire([[232, 52], [294, 52]]) + sym.wire([[232, 108], [294, 108]]) + sym.wire([[350, 52], [366, 52], [366, 108], [350, 108]]);
  s += sym.text(262, 46, '+', 'sk-p') + sym.text(262, 102, '+', 'sk-p');
  s += sym.text(48, 150, 'kontrol: 5 V', 'sk-al') + sym.text(310, 150, 'yük: 12 V', 'sk-al');
  return sketch(s, 380, 160);
}

// ------------------------------------------------------------------ konu anlatımları

const TH_MESAFE = [
  { h: 'Neden önemli?' },
  { p: 'Geri geri park eden bir arabanın tamponunda göz yoktur; yine de duvara kaç santimetre kaldığını bilir ve yaklaştıkça daha sık öter. Tamponun içindeki sensör mesafeyi cetvelle değil, **zamanla** ölçer. Bu derste aynı yolu izleyeceksin: bir süre ölç, onu mesafeye çevir, sonuca göre karar ver.' },
  { box: 'life', text: 'Araçların park sensörleri, robotların engelden kaçması, su deposu seviye ölçümü ve akıllı çöp kutuları aynı ilkeyle çalışır.' },
  { h: 'Yarasa gibi ölçmek' },
  { p: 'HC-SR04 insan kulağının duyamayacağı **40 kHz** ses darbesi gönderir ve yankının dönmesini bekler. Ses havada yaklaşık **343 m/s** hızla gider; yankı **gidiş + dönüş** yolunu katettiği için süre ikiye bölünür.' },
  { fig: sketch(`${ARROW_DEF}${sym.box(70, 70, 70, 40, 'HC-SR04')}<rect x="300" y="20" width="14" height="110" class="sk-s"/>${sym.text(307, 146, 'engel', 'sk-t')}${sym.arrow(110, 58, 295, 58, 'gidiş (TRIG → ses)')}${sym.arrow(295, 84, 110, 84, 'yankı (ECHO)')}`, 360, 160), caption: 'Ses engele gider, yansıyıp geri döner; ECHO pini bu süre boyunca HIGH kalır.' },
  { p: 'Dağda bağırıp yankıyı beklemeye benzer: yankı ne kadar geç gelirse karşı yamaç o kadar uzaktır. Benzetme şurada bozulur: sensör sesi her yöne değil, yaklaşık 15°’lik dar bir koni içine yollar ve süreyi mikrosaniye (µs, saniyenin milyonda biri) duyarlığında ölçer.' },
  { h: '58 sayısı nereden geliyor?' },
  { p: `Ses 1 mikrosaniyede ${fmt(CM_US, 4)} cm yol alır. Engel 1 cm uzaktaysa ses 2 cm yol yapar (gidiş + dönüş): 2 / ${fmt(CM_US, 4)} ≈ ${fmt(US_CM, 1)} µs. Yani her santimetre, ECHO süresine yaklaşık ${DIV58} µs ekler. Süreyi ${DIV58}’e bölünce santimetre çıkar.` },
  { formula: 'mesafe (cm) = süre (µs) / 58', where: '343 m/s = 0,0343 cm/µs; gidiş-dönüş için ÷2 → 1 cm ≈ 58 µs.' },
  { fig: plot({ series: [{ fn: (cm) => (cm * DIV58) / 1000, label: 'ECHO süresi' }], x0: 0, x1: RANGE_MAX, y0: 0, y1: 25, xlabel: 'Mesafe (cm)', ylabel: 'Süre (ms)', marks: [{ x: 100, y: 5.8, label: `100 cm → ${fmt(5.8, 1)} ms` }, { x: RANGE_MAX, y: ECHO_MAX_MS, label: '' }] }), caption: `Süre mesafeyle doğru orantılıdır. Menzil sonunda (${RANGE_MAX} cm) bile ölçüm ≈ ${fmt(ECHO_MAX_MS, 1)} ms sürer.` },
  { h: 'Ölçüm sırası' },
  { steps: ['TRIG pinine **10 µs** HIGH darbe ver.', 'Modül 8 adet 40 kHz darbe gönderir.', 'ECHO pini yankı gelene kadar HIGH olur.', '`pulseIn(ECHO, HIGH)` bu süreyi µs olarak döndürür.'] },
  { fig: echoTimingFig(), caption: 'Zaman diyagramı (ölçekli değil): sen yalnızca TRIG darbesini üretirsin, gerisini modül yapar.' },
  { p: '`pulseIn` pinin HIGH olmasını bekler, HIGH kaldığı süreyi sayar ve LOW olunca sonucu verir. Sonucu `long` türünde sakla: süre on binlerce mikrosaniye olabilir, 16 bitlik `int` (en çok 32 767) yetmeyebilir.' },
  { h: 'Çözümlü örnekler' },
  { example: { title: 'Örnek 1: süreden mesafeye', q: `\`pulseIn\` ${ECHO_EX} µs döndürdü. Engel kaç santimetre uzakta?`, given: [`süre = ${ECHO_EX} µs`, 'cm = süre / 58'], steps: [`Böl: ${ECHO_EX} / ${DIV58} = ${fmt(ECHO_EX / DIV58, 1)}.`, `\`long\` bölmesi tam sayıdır, kesirli kısım atılır: ${CM_EX1}.`], result: `Engel ${CM_EX1} cm uzakta.`, verify: [CM_EX1, 35, 0] } },
  { example: { title: 'Örnek 2: dersteki program 40 cm’de ne yapar?', q: `Engel ${CM_EX2} cm’de. ECHO kaç µs HIGH kalır ve \`delay(map(cm, 0, 100, 40, 600))\` kaç ms bekler?`, given: [`cm = ${CM_EX2}`, 'map(x, 0, 100, 40, 600) = 40 + x · (600 − 40) / 100'], steps: [`Süre: ${CM_EX2} · ${DIV58} = ${ECHO_EX2} µs.`, `map: 40 + ${CM_EX2} · 560 / 100 = 40 + ${(CM_EX2 * 560) / 100} = ${BIP_EX2} ms.`, `Her turda bir bip var; saniyede yaklaşık 1000 / ${BIP_EX2} ≈ ${fmt(1000 / BIP_EX2, 1)} bip duyulur.`], result: `ECHO ${ECHO_EX2} µs HIGH kalır, program ${BIP_EX2} ms bekler. Mesafe küçüldükçe bekleme 40 ms’ye doğru iner, bip sıklaşır.`, verify: [BIP_EX2, 264, 0] } },
  { example: { title: 'Örnek 3: soğuk havada hata', q: `Ses hızı sıcaklıkla değişir: v ≈ 331 + 0,6 · T (m/s). ${T_COLD} °C’lik bir garajda engel gerçekte ${D_COLD} cm uzakta. Program ÷58 ile kaç cm bulur?`, given: [`T = ${T_COLD} °C`, `gerçek mesafe = ${D_COLD} cm`], steps: [`Ses hızı: 331 + 0,6 · ${T_COLD} = ${fmt(vSes(T_COLD), 0)} m/s = ${fmt(vSes(T_COLD) / 1e4, 4)} cm/µs.`, `Yankı süresi: 2 · ${D_COLD} / ${fmt(vSes(T_COLD) / 1e4, 4)} ≈ ${fmt(ECHO_COLD, 0)} µs.`, `Program: ${fmt(ECHO_COLD, 0)} / ${DIV58} → ${CM_COLD} cm.`, `Düzeltme: süre · hız / 2 = ${fmt(ECHO_COLD, 0)} · ${fmt(vSes(T_COLD) / 1e4, 4)} / 2 = ${fmt(CM_COLD_FIX, 0)} cm.`], result: `Program ${CM_COLD} cm gösterir: ${CM_COLD - D_COLD} cm (yaklaşık %${fmt(((CM_COLD - D_COLD) / D_COLD) * 100, 0)}) fazla. Hassas iş için sıcaklığı ölçüp hızı düzeltmek gerekir.`, verify: [CM_COLD, 206, 0] } },
  { h: 'Sık yapılan hatalar' },
  { box: 'mistake', text: 'ECHO çıkışı **5 V**’tur. ESP32 ya da Raspberry Pi gibi 3,3 V kartlarda doğrudan bağlamak pini bozabilir; araya gerilim bölücü (ör. 1 kΩ + 2 kΩ) koy.' },
  { box: 'mistake', text: 'Art arda çok hızlı ölçmek: önceki darbenin geç gelen yankısı yeni ölçüme karışır. Gerçek modülde iki ölçüm arasında en az 60 ms bırak. İkinci tuzak: `pulseIn` 0 döndürdüyse (yankı yok) bunu “0 cm” sanmak; dersteki `cm > 0` koşulu bu yüzden var.' },
  { h: 'Simülatörde ve gerçekte' },
  { list: ['Simülatör ECHO süresini doğrudan “Mesafe” kaydırıcısından hesaplar (cm × 58,2 µs). ECHO pininde osiloskopla görülecek bir darbe üretilmez; TRIG darbesinin süresi de denetlenmez, yalnızca TRIG’in bir kart pinine bağlı olmasına bakılır.', 'Sensör bağlı değilse ya da beslenmiyorsa `pulseIn` 1 saniye bekleyip 0 döndürür.', 'Sıcaklığın ses hızına etkisi, ölçüm gürültüsü, 15°’lik koni ve sesi yutan yumuşak yüzeyler (perde, kazak) **modellenmez**. Gerçekte eğik ya da yumuşak engeller hiç görülmeyebilir.', 'Gerçek modül 2 cm’den yakını ölçemez: yankı, gönderme bitmeden döner.'] },
  { recap: ['HC-SR04 mesafeyi sesin gidiş-dönüş süresinden bulur.', '**cm = µs / 58**: 1 cm, ECHO süresine yaklaşık 58 µs ekler.', 'Sıra: TRIG’e 10 µs darbe, sonra `pulseIn(ECHO, HIGH)`.', 'Süreyi `long` sakla; 0 sonucu “yankı yok” demektir.', 'Menzil 2–400 cm; ses hızı sıcaklıkla değiştiği için hassas ölçümde düzeltme gerekir.', 'ECHO 5 V’tur; 3,3 V kartlarda bölücü kullan.'] },
  { check: [{ q: 'ECHO 5800 µs HIGH kaldı. Engel kaç metre uzakta?', a: '5800 / 58 = 100 cm = 1 m.' }, { q: 'Sensörü suya daldırsan (ses suda ≈ 1480 m/s) ÷58 hâlâ doğru olur mu?', a: 'Hayır. Ses yaklaşık 4,3 kat hızlı gider, yankı o kadar erken döner; program mesafeyi gerçeğin dörtte biri kadar gösterir. Bölen ses hızından türetilir.' }, { q: 'Formülde ÷2 unutulursa (cm = µs / 29) ne olur?', a: 'Her mesafe iki katı görünür, çünkü ölçülen süre gidiş ve dönüşün toplamıdır.' }, { q: '`long sure` yerine `int sure` yazılırsa gerçek Uno’da hangi mesafeden sonra sorun çıkar?', a: 'int en çok 32 767 tutar: 32 767 / 58 ≈ 565 cm. Menzil 400 cm olduğu için bu sensörde sınıra dayanmaz, ama alışkanlık olarak süreleri long tutmak güvenlidir.' }, { q: 'Karşında kalın bir perde var ve sensör hep çok uzak ya da 0 okuyor. Neden?', a: 'Yumuşak yüzey sesi yutar, geri dönen yankı algılanamayacak kadar zayıflar. Sensör arıza yapmıyor; sert bir yüzeyle dene.' }] },
];

const TH_SICAKLIK = [
  { h: 'Neden önemli?' },
  { p: 'Kombi suyu kaç derecede keseceğini, sera pencereyi ne zaman açacağını, buzdolabı motoru ne zaman çalıştıracağını bir sıcaklık sensöründen öğrenir. Sensör seçimi sonucu doğrudan etkiler: biri gerilim verir, öbürü hazır sayı yollar. Bu derste ikisini yan yana okuyup farkı kendi gözünle göreceksin.' },
  { h: 'İki tür sensör' },
  { table: { head: ['Özellik', 'LM35 (analog)', 'DHT11 (dijital)'], rows: [['Çıkış', '10 mV/°C gerilim', 'Tek telle veri paketi (40 bit)'], ['Ölçtüğü', 'Sıcaklık', 'Sıcaklık + bağıl nem'], ['Doğruluk', '±0,5 °C', '±2 °C, ±%5 nem'], ['Okuma hızı', 'İstediğin kadar sık', 'En fazla saniyede 1'], ['Pin', 'Analog giriş (A0)', 'Herhangi bir dijital pin']] } },
  { p: 'Analog sensörde ölçümü **ADC** yapar; kablo uzadıkça gürültü artar. Dijital sensör ölçümü kendi içinde yapar ve sonucu **sayı olarak** gönderir; uzun kabloda daha güvenilirdir ama okuma protokolünü bir **kütüphane** yürütür.' },
  { h: 'LM35: gerilimden dereceye' },
  { p: `LM35 her 1 °C için **${LM35_MV} mV** verir: 25 °C’ta 0,25 V. Uno’nun ADC’si (analog-dijital çevirici) 0–5 V arasını 0–${ADC_MAX} arası bir sayıya çevirir. Bir ADC basamağı 5 V / ${ADC_MAX} ≈ ${fmt(ADC_STEP_MV, 2)} mV, yani ≈ ${fmt(ADC_STEP_C, 2)} °C eder. Program daha ince bir sıcaklık farkını göremez.` },
  { formula: 'T (°C) = okunan · 500 / 1023', where: 'Gerilim = okunan · 5 / 1023 (V); her volt 100 °C olduğu için 100 ile çarpılır.' },
  { fig: plot({ series: [{ fn: (t) => t, label: 'gerçek sıcaklık' }, { fn: (t) => lm35Calc(adcOf((t * LM35_MV) / 1000)), label: 'programın hesabı', n: 400 }], x0: 24, x1: 28, y0: 23, y1: 30, xlabel: 'LM35 sıcaklığı (°C)', ylabel: 'Sonuç (°C)' }), caption: `ADC yüzünden hesap basamak basamak ilerler: her basamak ≈ ${fmt(ADC_STEP_C, 2)} °C.` },
  { h: 'DHT11: hazır sayı' },
  { p: 'DHT11’in içinde küçük bir işlemci vardır. Kart DATA hattını kısa süre LOW’a çekerek “ölçüm ver” der; sensör 40 bitlik (5 bayt) bir paketle cevap verir. Son bayt ilk dördünün toplamıdır: yolda bozulan paket böyle anlaşılır. Bu zamanlamayı elle yazmak zordur, işi `DHT` kütüphanesi yapar.' },
  { fig: dhtFrameFig(), caption: `%${DHT_H} nem ve ${DHT_T} °C için DHT11 paketi. DHT11 tam sayı gönderir, ondalık baytları 0’dır.` },
  { code: '#include <DHT.h>\nDHT dht(2, DHT11);   // pin 2, model DHT11\n\nvoid setup() { dht.begin(); }\nfloat t = dht.readTemperature();\nfloat h = dht.readHumidity();' },
  { h: 'Bağıl nem nedir?' },
  { p: 'Havanın o sıcaklıkta taşıyabileceği en fazla su buharının yüzde kaçını taşıdığıdır. %40–60 iç mekân için rahat kabul edilir; %70 üstünde küf riski artar.' },
  { box: 'tip', text: 'Daha iyi doğruluk gerekirse **DHT22** (±0,5 °C) ya da I2C’li **BMP280/BME280** kullanılır. Sensör seçimi: ölçüm aralığı + doğruluk + hız + fiyat.' },
  { h: 'Çözümlü örnekler' },
  { example: { title: 'Örnek 1: ADC sayısından sıcaklığa', q: `LM35 A0’a bağlı ve \`analogRead(A0)\` ${ADC_T1} döndürdü. Vout kaç volt, sıcaklık kaç derece?`, given: [`okunan = ${ADC_T1}`, 'referans = 5 V, en büyük sayı 1023', '10 mV/°C'], steps: [`Gerilim: ${ADC_T1} · 5 / ${ADC_MAX} ≈ ${fmt(V_T1, 3)} V = ${fmt(V_T1 * 1000, 0)} mV.`, `Sıcaklık: ${fmt(V_T1 * 1000, 0)} mV / ${LM35_MV} mV ≈ ${fmt(T_T1, 1)} °C.`, `Tek adımda: ${ADC_T1} · 500 / ${ADC_MAX} ≈ ${fmt(T_T1, 2)}.`], result: `Vout ≈ ${fmt(V_T1, 2)} V, sıcaklık ≈ ${fmt(T_T1, 1)} °C.`, verify: [T_T1, 24.93, 0.001] } },
  { example: { title: 'Örnek 2: 500.0 neden noktalı?', q: `Dersteki satır \`okunan * 500.0 / 1023\`. Biri bunu \`int t2 = okunan * 500 / 1023;\` diye değiştirdi. ${T_OVF} °C’ta gerçek Uno ne gösterir, simülatör ne gösterir?`, given: [`${T_OVF} °C → Vout = ${fmt((T_OVF * LM35_MV) / 1000, 2)} V`, 'Uno’da int 16 bittir: −32 768 … 32 767'], steps: [`Okunan: ${fmt((T_OVF * LM35_MV) / 1000, 2)} / 5 · ${ADC_MAX} ≈ ${ADC_OVF}.`, `Ara çarpım: ${ADC_OVF} · 500 = ${RAW_OVF}. Bu, 32 767 sınırını aşar.`, `Gerçek Uno’da int taşar: ${RAW_OVF} − 65 536 = −${Math.abs(WRAP_OVF)}; −${Math.abs(WRAP_OVF)} / ${ADC_MAX} → −${Math.abs(BAD_OVF)}.`, `Simülatörün C yorumlayıcısı ara sonuçta taşmayı uygulamaz: ${RAW_OVF} / ${ADC_MAX} → ${SIM_OVF}.`, `Taşma okunan ≥ ${ADC_FIRST_OVF} olunca başlar (${ADC_FIRST_OVF} · 500 = ${ADC_FIRST_OVF * 500}), yani ≈ ${fmt(lm35Calc(ADC_FIRST_OVF), 0)} °C üstünde.`], result: `Simülatörde ${SIM_OVF} °C görürsün, gerçek kartta −${Math.abs(BAD_OVF)} °C. Program serin havada doğru çalışır, sıcak bir günde bozulur. Çare: \`500.0\` (float) ya da \`500L\` (long) yazmak.`, verify: [BAD_OVF, -23, 0] } },
  { example: { title: 'Örnek 3: paket sağlam mı?', q: `Kart DHT11’den şu 5 baytı aldı: ${DHT_H}, 0, ${DHT_BAD}, 0, ${DHT_SUM}. Kütüphane bu ölçümü kabul eder mi?`, given: ['5. bayt = ilk dört baytın toplamı (son 8 biti)'], steps: [`Topla: ${DHT_H} + 0 + ${DHT_BAD} + 0 = ${DHT_H + DHT_BAD}.`, `Gelen toplam baytı ${DHT_SUM}. ${DHT_H + DHT_BAD} ≠ ${DHT_SUM}.`, 'Bir bit yolda bozulmuş: hangi bayt olduğu bilinemez, paket atılır.'], result: 'Kütüphane ölçümü reddeder ve sayı yerine `nan` (sayı değil) döndürür. Analog sensörde böyle bir denetim yoktur: gürültü doğrudan yanlış sıcaklık olarak görünür.', verify: [DHT_H + DHT_BAD, 70, 0] } },
  { h: 'Sık yapılan hatalar' },
  { box: 'warn', text: 'DHT11 ölçümünü ancak saniyede bir yeniler (DHT22: 2 saniyede bir). Daha sık okursan kütüphane eski değeri tekrar verir ya da okuma başarısız olup `nan` döner; `delay(1000)` ya da millis ile en az 1 s bekle.' },
  { box: 'mistake', text: 'LM35’in bacaklarını ters takmak: +Vs ile GND yer değişirse gerçek sensör hızla ısınır ve bozulabilir. Düz yüz sana bakarken sıra +Vs, Vout, GND’dir. İkinci hata: LM35’i dijital pine, DHT11’i analog okumayla kullanmaya çalışmak; her sensör kendi türünde okunur.' },
  { h: 'Simülatörde ve gerçekte' },
  { list: ['Simülatör DHT protokolünü bit bit üretmez: kütüphane, pine bağlı ve beslenen sensörün kaydırıcı değerini doğrudan okur. Paket, toplam baytı ve 1 saniye kuralı **modellenmez**; çok sık okusan da doğru değer gelir.', 'DHT11 bağlı değilse okuma `nan` döner. Gerçek Arduino’da bunu `isnan(t)` ile sınarsın; bu simülatörün yorumlayıcısında `isnan` tanımlı değildir.', 'LM35 simülatörde tam 10 mV/°C verir; ±0,5 °C sensör hatası ve ADC gürültüsü yoktur, yalnızca ADC basamağı vardır. Beslemesi 4 V’un altındaysa çıkış vermez; 0 °C altı için 0 V verir (gerçekte de eksi sıcaklık ek devre ister).', 'Gerçek DHT11 0–50 °C ve %20–90 nem aralığında çalışır.'] },
  { recap: ['Analog sensör gerilim verir; sayıya ADC çevirir, dereceye sen çevirirsin.', `LM35: 10 mV/°C, T = okunan · 500 / 1023; bir ADC basamağı ≈ ${fmt(ADC_STEP_C, 1)} °C.`, 'Dijital sensör sonucu paketle yollar; toplam baytı bozuk veriyi yakalar, protokolü kütüphane yürütür.', 'DHT11: sıcaklık + nem, tam sayı çözünürlük, en fazla saniyede bir okuma.', 'Gerçek Uno’da `int` çarpımları 32 767’yi aşarsa taşar; simülatör bunu göstermez. Float ya da long kullan.', 'Seçim ölçütleri: aralık, doğruluk, hız, kablo boyu, fiyat.'] },
  { check: [{ q: 'LM35 50 °C’ta kaç volt verir ve `analogRead` yaklaşık kaç okur?', a: '50 · 10 mV = 0,50 V. 0,50 / 5 · 1023 ≈ 102.' }, { q: 'Program LM35’ten neden 24,2 °C gibi bir değeri hiç göstermez de 23,95 ve 24,44 arasında atlar?', a: 'ADC yalnız tam sayı üretir. Komşu iki sayı arasındaki fark 4,89 mV, yani yaklaşık 0,49 °C’tır; aradaki sıcaklıklar bu iki basamaktan birine yuvarlanır.' }, { q: 'DHT11 paketinde toplam baytı ne işe yarar?', a: 'İlk dört baytın toplamıdır. Kart aynı toplamı kendisi hesaplar; tutmuyorsa veri yolda bozulmuştur ve ölçüm atılır.' }, { q: 'Hızla değişen bir sıcaklığı saniyede 20 kez izlemek istiyorsun. Hangi sensör, neden?', a: 'LM35. Analog çıkış her an hazırdır, istediğin sıklıkta okuyabilirsin. DHT11 saniyede en fazla bir yeni ölçüm verir.' }, { q: '`okunan * 500 / 1023` simülatörde doğru çalışıyor. Bu, gerçek kartta da çalışacağını gösterir mi?', a: 'Hayır. Simülatörün yorumlayıcısı ara çarpımda 16 bit taşmasını uygulamaz. Gerçek Uno’da okunan 66 ve üstünde çarpım taşar; sabiti 500.0 ya da 500L yazmalısın.' }] },
];

const TH_HAREKET = [
  { h: 'Neden önemli?' },
  { p: 'Apartman merdiveninde lamba sen girince yanar, çıkınca söner; gündüz ise hiç yanmaz. Tek sensör bunu başaramaz: yalnız harekete bakan lamba gündüz de yanar, yalnız ışığa bakan lamba bütün gece açık kalır. Akıllı davranış, iki bilgiyi **birleştirmekten** doğar.' },
  { box: 'life', text: 'Merdiven ve koridor lambaları, bahçe aydınlatması ve hırsız alarmları bu iki sensörü birlikte kullanır: gündüz boşuna yanmaz, gece yalnız biri geçince yanar.' },
  { h: 'PIR nasıl çalışır?' },
  { p: 'PIR (pasif kızılötesi) sensör, canlıların yaydığı ısının (kızılötesi ışık) **değişimini** algılar. Önündeki Fresnel merceği görüş alanını parçalara böler; biri bir bölgeden diğerine geçince çıkış **HIGH** olur ve ayarlanan süre (hold) boyunca öyle kalır.' },
  { p: '“Pasif” sözü önemlidir: HC-SR04 gibi bir şey göndermez, yalnızca dinler. Bu yüzden kıpırdamadan duran birini göremez; gördüğü şey sıcak bir cismin yer değiştirmesidir.' },
  { list: ['Çıkış dijitaldir: hareket varsa HIGH (3,3 V), yoksa LOW.', 'Kart üstündeki iki trimpot: **hassasiyet** (menzil, 3–7 m) ve **bekleme süresi**.', 'Açıldıktan sonra ~30–60 s ortama alışır; bu sürede yanlış tetikleyebilir.'] },
  { fig: pirTimingFig(), caption: 'Hareket bitse de OUT bekleme süresi kadar HIGH kalır; süre içinde yeni hareket olursa sayaç baştan başlar.' },
  { h: 'LDR ile karanlığı ölçmek' },
  { p: 'LDR’nin direnci ışık arttıkça düşer. LDR üstte, 10 kΩ altta olacak şekilde bir **gerilim bölücü** kurunca aydınlıkta A0 gerilimi yükselir, karanlıkta düşer.' },
  { fig: dividerFig(), caption: 'Arduino direnci doğrudan ölçemez; bölücü, direnç değişimini gerilim değişimine çevirir.' },
  { formula: 'V_A0 = 5 V · R_alt / (R_alt + R_LDR)', where: 'R_alt = 10 kΩ. `analogRead` = V_A0 / 5 · 1023.' },
  { fig: plot({ series: [{ fn: (lux) => adcOf(ldrV(lux)) }], x0: 0, x1: 1000, y0: 0, y1: 1023, xlabel: 'Işık (lüks)', ylabel: 'A0 okuması', hlines: [{ y: ESIK_ISIK, label: 'karanlık eşiği' }] }), caption: `LDR + 10 kΩ bölücü (simülatördeki LDR modeliyle): eğri en çok loş ışıkta değişir, okuma ${ESIK_ISIK}’ü yaklaşık ${fmt(LUX_ESIK, 0)} lükste geçer.` },
  { h: 'İki koşulu birleştirmek' },
  { formula: 'lamba = hareket VE karanlık', where: 'C’de: `if (hareket == HIGH && isik < 500)`' },
  { table: { head: ['Hareket', 'Karanlık (isik < 500)', '&& sonucu', 'Lamba'], rows: [['yok', 'hayır', 'yanlış', 'sönük'], ['yok', 'evet', 'yanlış', 'sönük'], ['var', 'hayır', 'yanlış', 'sönük'], ['var', 'evet', 'doğru', 'yanar']] } },
  { h: 'Çözümlü örnekler' },
  { example: { title: 'Örnek 1: bölücüyle ışık okuma', q: `${LUX_EX} lükste simülatördeki LDR’nin direnci ≈ ${fmt(R_EX, 0)} Ω. A0 kaç volt olur, \`analogRead\` kaç okur?`, given: [`R_LDR ≈ ${fmt(R_EX, 0)} Ω (üstte)`, 'R_alt = 10 kΩ', 'besleme 5 V'], steps: [`Bölücü: V = 5 · 10000 / (10000 + ${fmt(R_EX, 0)}) ≈ ${fmt(V_EX, 2)} V.`, `ADC: ${fmt(V_EX, 2)} / 5 · ${ADC_MAX} ≈ ${ADC_LDR_EX}.`, `${ADC_LDR_EX} > ${ESIK_ISIK}: program burayı “aydınlık” sayar.`], result: `A0 ≈ ${fmt(V_EX, 2)} V, okuma ≈ ${ADC_LDR_EX}. Loş bir oda bile eşiğin epey üstündedir.`, verify: [ADC_LDR_EX, 883, 0.005] } },
  { example: { title: 'Örnek 2: eşik hangi dirence denk?', q: `Program \`isik < ${ESIK_ISIK}\` olunca “karanlık” diyor. Bu sınırda A0 kaç volttur ve LDR’nin direnci ne kadardır?`, given: [`eşik = ${ESIK_ISIK}`, 'R_alt = 10 kΩ'], steps: [`Gerilim: ${ESIK_ISIK} / ${ADC_MAX} · 5 ≈ ${fmt(V_ESIK, 2)} V.`, `Bölücüyü R_LDR için çöz: R_LDR = R_alt · (${ADC_MAX} − okuma) / okuma.`, `R_LDR = 10000 · ${ADC_MAX - ESIK_ISIK} / ${ESIK_ISIK} ≈ ${fmt(R_ESIK, 0)} Ω.`], result: `Eşikte A0 ≈ ${fmt(V_ESIK, 2)} V ve R_LDR ≈ ${fmt(R_ESIK / 1000, 1)} kΩ: LDR’nin direnci alt dirence eşitlenince okuma ölçeğin ortasına gelir. Alt direnci büyütürsen lamba daha karanlıkta devreye girer.`, verify: [R_ESIK, 10460, 0.001] } },
  { example: { title: 'Örnek 3: lamba ne zaman söner?', q: `Gece, PIR’ın bekleme süresi ${PIR_HOLD} s ve program her turda \`delay(200)\` bekliyor. Hareket bittikten sonra lamba en erken ve en geç ne zaman söner?`, given: [`bekleme = ${PIR_HOLD} s`, `döngü ≈ ${fmt(LOOP_S * 1000, 0)} ms`], steps: [`OUT, hareket bittikten ${PIR_HOLD} s sonra LOW olur.`, `Program pini ancak ${fmt(LOOP_S * 1000, 0)} ms’de bir okur; LOW’u en kötü durumda bir tur sonra fark eder.`, `En erken ${PIR_HOLD} s, en geç ${PIR_HOLD} + ${fmt(LOOP_S, 1)} = ${fmt(PIR_HOLD + LOOP_S, 1)} s.`], result: `Lamba hareket bittikten ${PIR_HOLD} ile ${fmt(PIR_HOLD + LOOP_S, 1)} s sonra söner. Gecikmenin büyük kısmı sensörden, küçük kısmı programdaki \`delay\`den gelir.`, verify: [PIR_HOLD + LOOP_S, 2.2, 0.001] } },
  { h: 'Sık yapılan hatalar' },
  { box: 'mistake', text: 'Bölücüyü ters kurmak: LDR altta, 10 kΩ üstte olursa mantık tersine döner, okuma karanlıkta **büyür** ve `isik < 500` gündüz doğru olur. Önce seri porttan değerlere bak, eşiği ondan sonra seç.' },
  { box: 'mistake', text: '`&&` yerine tek `&` ya da `==` yerine tek `=` yazmak. `if (hareket = HIGH)` karşılaştırmaz, atama yapar ve koşul hep doğru çıkar. İki koşulu ayrı `if` satırlarına yazıp ikincisinde lambayı söndürmek de sık görülür: son yazılan kazanır.' },
  { h: 'Simülatörde ve gerçekte' },
  { list: ['Simülatörde hareketi “Hareket” anahtarı üretir; anahtar açık kaldıkça OUT HIGH’dır, kapatınca bekleme süresi kadar daha HIGH kalır.', 'PIR’ın açılıştaki 30–60 s alışma süresi, menzili, görüş açısı ve yanlış tetiklemeler (güneş, kalorifer, evcil hayvan) **modellenmez**.', 'LDR modeli: R = 10 kΩ · (lüks / 10)^−0,8, en az 100 Ω, en çok 1 MΩ. Gerçek LDR’ler parçadan parçaya çok farklıdır ve ışık değişimine onlarca milisaniye gecikmeyle uyar; simülatörde değişim anlıktır.', 'Bu yüzden gerçek devrede eşik (500) hesapla değil, yerinde ölçerek ayarlanır.'] },
  { recap: ['PIR ısı kaynağının **hareketini** algılar; çıkışı dijitaldir ve bekleme süresi kadar HIGH kalır.', 'LDR’nin direnci ışıkla azalır; gerilim bölücü bunu `analogRead` ile okunabilen gerilime çevirir.', 'LDR üstteyken aydınlık büyük sayı, karanlık küçük sayı demektir.', 'Eşik, LDR direncinin alt dirence yaklaştığı ışık seviyesinde ölçeğin ortasına düşer.', '`&&` yalnız iki koşul da doğruysa doğrudur; `||` biri yeterse doğrudur.', 'Sensörlü kararlarda eşikleri seri porttan ölçerek seç.'] },
  { check: [{ q: 'Alt direnci 10 kΩ yerine 100 kΩ yaparsan aynı ışıkta okuma artar mı, azalır mı?', a: 'Artar. Alt direncin payı büyür, A0 gerilimi 5 V’a yaklaşır. Böylece okuma ancak çok daha karanlıkta 500’ün altına iner.' }, { q: 'PIR, odada kıpırdamadan oturan birini neden algılamaz?', a: 'PIR sıcaklığı değil, kızılötesi ışımadaki değişimi algılar. Isı kaynağı bölgeler arasında yer değiştirmezse çıkış üretmez.' }, { q: 'Lambanın “karanlık VEYA hareket” ile yanmasını istesen hangi işleci kullanırdın ve gece ne olurdu?', a: '`||` kullanırdın. Gece karanlık koşulu tek başına yettiği için lamba hareket olmasa da sürekli yanardı.' }, { q: 'Okuma 1023 ise LDR’nin direnci için ne söylersin?', a: 'A0 neredeyse 5 V’tur; LDR’nin direnci 10 kΩ’a göre çok küçüktür, yani ortam çok aydınlıktır (ya da LDR kısa devredir).' }, { q: 'Bekleme süresi 0,5 s olan bir PIR ile merdiven lambası yaparsan ne gözlersin?', a: 'Kişi kısa bir an durunca lamba söner, yeniden kıpırdayınca yanar: yanıp sönme olur. Uzun bekleme ya da programda ek süre (millis) bunu önler.' }] },
];

const TH_LCD = [
  { h: 'Neden önemli?' },
  { p: 'Seri port ekranı yalnız bilgisayar bağlıyken işe yarar. Duvardaki termostat, mutfak tartısı ya da otomat ise sonucu **kendi ekranında** gösterir. Ekran eklediğin an projen bilgisayardan bağımsız, tek başına çalışan bir cihaza dönüşür.' },
  { h: '16 sütun × 2 satır' },
  { p: 'Karakter LCD’de her satıra 16 karakter sığar. Arkasındaki küçük **I2C dönüştürücü** (PCF8574) sayesinde 16 pin yerine yalnızca **SDA** ve **SCL** kabloları gerekir. Uno’da SDA = **A4**, SCL = **A5**.' },
  { fig: sketch(`<rect x="40" y="25" width="300" height="80" rx="6" class="sk-s"/><rect x="55" y="38" width="270" height="54" rx="3" style="fill:#2f6b1f;stroke:none"/>${sym.text(190, 60, 'Sicaklik: 24 C', 'sk-t')}${sym.text(190, 82, 'Nem: %45 OK', 'sk-t')}${sym.text(60, 125, '(0,0)', 'sk-t', 'start')}${sym.text(60, 140, 'sütun, satır', 'sk-t', 'start')}`, 380, 150), caption: '`lcd.setCursor(sütun, satır)` imleci taşır; sayma 0’dan başlar.' },
  { p: 'Ekranı kareli bir defter gibi düşün: her kareye tek karakter yazılır. `print` yazdıkça imleç sağa kayar. Defterden farkı: satır sonuna gelince alt satıra geçmez, fazlası görünmez; eski yazı da sen silmedikçe yerinde kalır.' },
  { fig: lcdGridFig(), caption: `Her hücre bir karakter. "${LCD_ROW0}" ${LCD_ROW0.length} karakter tutar; satırda ${LCD_COLS - LCD_ROW0.length} boş hücre kalır.` },
  { code: '#include <LiquidCrystal_I2C.h>\nLiquidCrystal_I2C lcd(0x27, 16, 2);  // adres, sütun, satır\n\nlcd.init(); lcd.backlight();\nlcd.setCursor(0, 1);   // 2. satırın başı\nlcd.print("Merhaba");' },
  { table: { head: ['Komut', 'Ne yapar?'], rows: [['`lcd.init()`', 'Ekranı başlatır (setup içinde, bir kez)'], ['`lcd.backlight()`', 'Arka ışığı yakar'], ['`lcd.clear()`', 'Tüm ekranı siler, imleci (0,0)’a alır'], ['`lcd.setCursor(s, r)`', 'İmleci s. sütun, r. satıra taşır'], ['`lcd.print(x)`', 'Yazı ya da sayı yazar; imleç yazılan kadar ilerler']] } },
  { h: 'I2C adresi' },
  { p: `Aynı iki kabloya birden çok cihaz bağlanabilir; her birinin **adresi** farklıdır. Bu LCD’nin adresi **0x27** (bazı modüllerde 0x3F). Adres yanlışsa ekran hiçbir şey göstermez. Baştaki \`0x\`, sayının onaltılık (16 tabanlı) yazıldığını söyler: basamaklar 0–9 ve A–F’dir (A = 10, F = 15).` },
  { fig: i2cBusFig(), caption: 'Tüm cihazlar aynı SDA ve SCL tellerine asılır; kart, konuşmak istediği cihazı adresiyle çağırır.' },
  { h: 'Çözümlü örnekler' },
  { example: { title: 'Örnek 1: 0x3F kaç eder?', q: 'Bazı LCD modüllerinin adresi 0x3F’tir. Bu sayının onluk karşılığı nedir?', given: ['onaltılıkta F = 15', 'soldaki basamak 16’lar basamağıdır'], steps: ['Soldaki basamak 3: 3 · 16 = 48.', 'Sağdaki basamak F = 15.', `Topla: 48 + 15 = ${ADDR_ALT}.`], result: `0x3F = ${ADDR_ALT}. I2C adresleri 7 bittir, yani 0–127 arasındadır; ${ADDR_ALT} bu aralığın içinde.`, verify: [ADDR_ALT, 63, 0] } },
  { example: { title: 'Örnek 2: yazıyı ortala ve sağa yasla', q: `Üst satırın ortasına "${WORD_C}", alt satırın en sağına "OK" yazmak istiyorsun. \`setCursor\` için hangi sütunları kullanırsın?`, given: [`satır genişliği = ${LCD_COLS}`, `"${WORD_C}" = ${WORD_C.length} karakter`, '"OK" = 2 karakter'], steps: [`Ortalama: boş hücre = ${LCD_COLS} − ${WORD_C.length} = ${LCD_COLS - WORD_C.length}; yarısı ${fmt((LCD_COLS - WORD_C.length) / 2, 1)}, tam sayıya indir: ${COL_C}.`, `\`lcd.setCursor(${COL_C}, 0); lcd.print("${WORD_C}");\``, `Sağa yaslama: ${LCD_COLS} − 2 = ${COL_R}. Yazı ${COL_R}. ve ${COL_R + 1}. sütunlara oturur.`, `\`lcd.setCursor(${COL_R}, 1); lcd.print("OK");\``], result: `"${WORD_C}" için sütun ${COL_C}, "OK" için sütun ${COL_R}. Son sütunun numarası 16 değil 15’tir.`, verify: [COL_R, 14, 0] } },
  { example: { title: 'Örnek 3: hayalet karakter', q: `Program \`clear\` kullanmadan aynı yere önce "${GHOST_OLD}", sonra "${GHOST_NEW}" yazıyor. Ekranda ne görünür, nasıl düzeltilir?`, given: [`eski yazı ${GHOST_OLD.length} karakter`, `yeni yazı ${GHOST_NEW.length} karakter`], steps: ['`print` yalnızca yazdığı hücreleri değiştirir, gerisine dokunmaz.', `Yeni yazı ilk ${GHOST_NEW.length} hücreyi kaplar; eski yazının son ${GHOST_OLD.length - GHOST_NEW.length} hücresi kalır.`, `Ekran: "${GHOST_OUT}".`, `Çare: yazının sonuna boşluk ekle: \`lcd.print(" cm  ");\` ya da satırı önce 16 boşlukla doldur.`], result: `Ekranda "${GHOST_OUT}" görünür: sondaki fazladan harf eski yazıdan kalmıştır. Kısalabilen sayılardan sonra her zaman birkaç boşluk yaz.`, verify: [GHOST_OUT.length, GHOST_OLD.length, 0] } },
  { h: 'Sık yapılan hatalar' },
  { box: 'mistake', text: 'Her döngüde `lcd.clear()` ekranı titretebilir. Daha iyisi: yalnızca değişen kısmın üstüne boşluklarla yazmak. Yine de basitlik için bu derste clear kullanıyoruz.' },
  { box: 'mistake', text: '`setCursor(satır, sütun)` diye ters yazmak: önce **sütun** gelir. İkinci tuzak: `lcd.print(t)` ile float yazdırmak; sayı 24.00 biçiminde iki ondalıkla çıkar ve dar satırda yer yer. Dersteki `(int)t` dönüşümü bu yüzden var.' },
  { box: 'tip', text: 'Ekranda hiçbir şey yoksa: kontrast trimpotunu çevir, adresi kontrol et (I2C tarayıcı programı), SDA/SCL’nin yerini değiştir.' },
  { h: 'Simülatörde ve gerçekte' },
  { list: ['Simülatör I2C hattını bit bit üretmez; LCD’nin SDA/SCL uçlarının kartın I2C pinlerine bağlı olmasına, beslemeye (en az 3 V) ve koddaki adresin parçanın adresiyle aynı olmasına bakar.', 'Adres tutmazsa ekran boş kalır ve simülatör seri porta “LCD bulunamadı” uyarısı yazar. Gerçek kart hiçbir uyarı vermez.', 'Kontrast trimpotu ve I2C çekme dirençleri **modellenmez**. Gerçek modülde kontrast ayarsızsa ekran çalıştığı hâlde boş ya da tamamen dolu kareler görünür.', '16. sütundan sonrası simülatörde de gerçekte de ekranda görünmez.', 'Gerçek ekranın karakter belleğinde ş, ğ, ı gibi harfler yoktur; bu yüzden kodda `Sicaklik` yazıyoruz.'] },
  { recap: ['I2C LCD dört kabloyla bağlanır: VCC, GND, SDA (A4), SCL (A5).', '`setCursor(sütun, satır)` 0’dan sayar: sütun 0–15, satır 0–1.', '`print` yalnız yazdığı hücreleri değiştirir; eski karakterleri `clear` ya da boşlukla silersin.', 'Her I2C cihazının adresi vardır; LCD’de 0x27 ya da 0x3F. Adres yanlışsa ekran boş kalır.', 'Onaltılık sayı: 0x27 = 2 · 16 + 7.', 'Sayıları `(int)` ile kısaltmak satırda yer kazandırır.'] },
  { check: [{ q: 'Alt satırın 11. hücresine yazmak için hangi komutu kullanırsın?', a: '`lcd.setCursor(10, 1)`. Sayma 0’dan başladığı için 11. hücrenin sütun numarası 10, alt satırın numarası 1’dir.' }, { q: '`lcd.print("Arcyra ile olcum yapiyorum");` yazarsan ilk satırda ne görünür?', a: 'Yalnız ilk 16 karakter: "Arcyra ile olcum". Gerisi ekrana sığmaz ve alt satıra kendiliğinden geçmez.' }, { q: '0x20 adresi onluk kaçtır?', a: '2 · 16 + 0 = 32.' }, { q: 'Aynı hatta adresi 0x27 olan iki LCD kullanmak istiyorsun. Sorun ne?', a: 'İkisi de aynı adrese cevap verir; kart hangisiyle konuştuğunu ayıramaz. Birinin adresi (modül üstündeki lehim köprüleriyle) değiştirilmelidir.' }, { q: 'Sıcaklık 9 °C’tan 10 °C’a çıkınca `clear` kullanmayan bir programda sorun olur mu? Ya 10’dan 9’a inince?', a: 'Çıkarken olmaz: yeni yazı daha uzundur, eskisini örter. İnerken olur: yazı bir hücre kısalır ve sonda eski karakter kalır.' }] },
];

const TH_SERVO = [
  { h: 'Neden önemli?' },
  { p: 'Bir DC motora gerilim verirsen döner, kesersen durur; nerede durduğunu bilmez. Robot kolun bardağı tutması ya da 3B yazıcının kafayı milimetresi milimetresine götürmesi içinse **konum** gerekir. Servo ve step motor bu işi iki farklı yoldan çözer.' },
  { box: 'life', text: 'Servo: robot kol eklemleri, RC araç direksiyonu, kapı kilidi. Step motor: 3B yazıcı, CNC, kamera kaydırıcı: tekrar tekrar aynı konuma dönmesi gereken her yer.' },
  { h: 'Servo: darbe genişliği = açı' },
  { p: 'Servo, içinde motor + dişli + potansiyometre + sürücü barındırır. Her **20 ms**’de bir darbe bekler; darbenin süresi istenen açıyı söyler. Servo kendi potansiyometresiyle konumunu ölçer ve o açıda **durur** (kapalı döngü kontrol).' },
  { p: 'Kapalı döngü, klimanın termostatına benzer: hedefi söylersin, cihaz kendi ölçümüne bakıp farkı kapatır. Bu yüzden kolu elle itsen bile geri döner. Benzetme şurada bozulur: servo hedefe saniyenin onda biri içinde varır ve yalnızca sınırlı bir açı aralığında (çoğunlukla 0–180°) çalışır.' },
  { fig: plot({ series: [{ fn: (a) => 1 + a / 180, label: 'darbe (ms)' }], x0: 0, x1: 180, y0: 0.8, y1: 2.2, xlabel: 'Açı (°)', ylabel: 'Darbe (ms)', marks: [{ x: 90, y: 1.5, label: '90° → 1,5 ms' }] }), caption: 'SG90: 1 ms → 0°, 1,5 ms → 90°, 2 ms → 180° (20 ms periyot, 50 Hz).' },
  { formula: 'darbe (ms) = 1 + açı / 180', where: 'Ders modeli: 0° için 1 ms, 180° için 2 ms. Darbe her 20 ms’de bir yinelenir.' },
  { fig: servoPulseFig(), caption: 'Periyot hep aynıdır, yalnızca darbenin genişliği değişir (ölçekli değil).' },
  { code: '#include <Servo.h>\nServo s;\ns.attach(9);   // PWM pin\ns.write(90);   // açı (0–180)' },
  { box: 'note', title: '1–2 ms her yerde aynı değil', text: `1–2 ms kitaplardaki standart aralıktır. Arduino’nun Servo kütüphanesi varsayılan olarak ${fmt(pulseLib(0), 3)}–${fmt(pulseLib(180), 1)} ms üretir, bu simülatördeki servo modeli ${fmt(pulseSim(0), 1)}–${fmt(pulseSim(180), 1)} ms’yi 0–180° sayar. Üçünde de 90° ≈ 1,5 ms’dir (kütüphanede ${fmt(pulseLib(90), 2)} ms). \`servo.write(açı)\` kullandığın sürece bu ayrıntıyı kütüphane halleder.` },
  { h: 'map ve constrain' },
  { p: '`map(x, 0, 1023, 0, 180)` potansiyometre okumasını (0–1023) açıya (0–180) orantılı çevirir; sonuç tam sayıdır, kesir atılır. `constrain(x, alt, üst)` ise değeri bir aralığa hapseder: alttan küçükse alt sınırı, üstten büyükse üst sınırı, arada ise kendisini döndürür.' },
  { h: 'Step motor: adım adım' },
  { p: 'Step motor bobinleri sırayla enerjilendirildikçe sabit açılarla döner; konum sayılarak bilinir, sensör gerekmez. 28BYJ-48’de **2048 adım = 1 tur** (dişli kutusuyla). ULN2003 kartı Arduino pinlerinin süremeyeceği bobin akımını taşır.' },
  { formula: 'adım = açı / 360 × 2048', where: '90° → 512 adım. `motor.step(512)` çeyrek tur döndürür.' },
  { table: { head: ['Özellik', 'Servo (SG90)', 'Step (28BYJ-48)'], rows: [['Konumu nasıl bilir?', 'İçindeki potansiyometreyle ölçer', 'Adımları sayar (ölçmez)'], ['Dönüş aralığı', '0–180°', 'Sınırsız'], ['Komut', 'Açı: `servo.write(90)`', 'Adım sayısı: `motor.step(512)`'], ['Zorlanınca', 'Karşı koyar, geri döner', 'Adım kaçırır, haberi olmaz'], ['Bağlantı', '1 sinyal pini', '4 pin + ULN2003']] } },
  { h: 'Çözümlü örnekler' },
  { example: { title: 'Örnek 1: 60° için darbe', q: `Ders modeline göre servo ${ANG_EX}°’ye gitsin diye kaç ms’lik darbe gerekir? Bu darbe periyodun yüzde kaçıdır?`, given: [`açı = ${ANG_EX}°`, `periyot = ${PERIOD_MS} ms`], steps: [`Darbe: 1 + ${ANG_EX} / 180 = ${fmt(PULSE_EX, 2)} ms.`, `Oran: ${fmt(PULSE_EX, 2)} / ${PERIOD_MS} = %${fmt(DUTY_EX, 1)}.`, `Karşılaştır: 0° için %${fmt((pulseNom(0) / PERIOD_MS) * 100, 0)}, 180° için %${fmt((pulseNom(180) / PERIOD_MS) * 100, 0)}.`], result: `${fmt(PULSE_EX, 2)} ms, periyodun %${fmt(DUTY_EX, 1)}’si. Tüm açı aralığı %5 ile %10 arasına sığar; bu yüzden servo, LED kısar gibi \`analogWrite\` ile değil kütüphaneyle sürülür.`, verify: [PULSE_EX, 1.3333, 0.001] } },
  { example: { title: 'Örnek 2: okumadan açıya', q: `Dersteki programa \`aci = constrain(aci, 30, 150);\` eklendi. Potansiyometre ${POT_EX} ve ${POT_EX2} okuduğunda servo hangi açılara gider?`, given: ['aci = map(deger, 0, 1023, 0, 180)', 'sınır: 30–150'], steps: [`${POT_EX} için: ${POT_EX} · 180 / ${ADC_MAX} = ${fmt((POT_EX * 180) / ADC_MAX, 2)} → ${ANG_POT}. 30–150 arasında, değişmez.`, `${POT_EX2} için: ${POT_EX2} · 180 / ${ADC_MAX} = ${fmt((POT_EX2 * 180) / ADC_MAX, 2)} → ${ANG_POT2}.`, `${ANG_POT2} < 30 olduğu için \`constrain\` alt sınırı döndürür: ${clampA(ANG_POT2)}.`], result: `${POT_EX} → ${clampA(ANG_POT)}°, ${POT_EX2} → ${clampA(ANG_POT2)}°. Potansiyometrenin ilk bölümünde servo artık kıpırdamaz.`, verify: [clampA(ANG_POT) + clampA(ANG_POT2), 65, 0] } },
  { example: { title: 'Örnek 3: step motorla 120°', q: `28BYJ-48 ile bir kapağı ${STEP_ANG}° çevireceksin. Kaç adım gerekir, gerçekte kaç derece döner ve \`setSpeed(${STEP_RPM})\` ile ne kadar sürer?`, given: [`${STEPS_REV} adım = 360°`, `hız = ${STEP_RPM} devir/dakika`], steps: [`Adım: ${STEP_ANG} / 360 · ${STEPS_REV} = ${fmt((STEP_ANG / 360) * STEPS_REV, 2)}. Yarım adım atılamaz, yuvarla: ${STEP_N}.`, `Gerçek açı: ${STEP_N} · 360 / ${STEPS_REV} ≈ ${fmt(STEP_REAL, 2)}°.`, `${STEP_RPM} devir/dakika: bir tur ${60 / STEP_RPM} s sürer. ${STEP_ANG}° turun üçte biri: ≈ ${fmt(STEP_SEC, 1)} s.`], result: `\`motor.step(${STEP_N})\` kapağı ≈ ${fmt(STEP_REAL, 2)}° çevirir ve yaklaşık ${fmt(STEP_SEC, 1)} s sürer. Bir adım ${fmt(360 / STEPS_REV, 3)}°’dir; bundan ince konumlama yapılamaz.`, verify: [STEP_N, 683, 0] } },
  { h: 'Sık yapılan hatalar' },
  { box: 'warn', text: 'Servo hareket ederken 500 mA’e kadar akım çekebilir. Birden fazla servoyu Arduino’nun 5V pininden besleme; ayrı bir 5 V kaynak kullan ve GND’leri birleştir.' },
  { box: 'mistake', text: 'Servoyu mekanik dayanağına zorlamak: kol 0° ya da 180°’de bir engele dayanırsa motor durmadan iter, ısınır ve dişliler sıyırabilir. `constrain` ile güvenli aralıkta kal. Step motorda benzer hata hızı fazla yükseltmektir: motor adım kaçırır ama program saymaya devam eder, konum bilgisi sessizce bozulur.' },
  { h: 'Simülatörde ve gerçekte' },
  { list: [`Simülatördeki servo hedefe ${SERVO_DPS}°/s hızla döner (30°’den 150°’ye ≈ ${fmt(120 / SERVO_DPS, 1)} s), dönerken 160 mA, dururken 8 mA çeker. Beslemesi 4 V’un altındaysa dönmez.`, 'Yük, tork ve mekanik dayanak **modellenmez**: kolu elle zorlayamazsın, servo dayanağa çarpıp ısınmaz. Gerçek SG90 zorlanınca 500 mA’i aşabilir.', 'Step motorda adım kaçırma modellenmez; simülatörde her adım atılır. Gerçek 28BYJ-48 hız 10–15 devir/dakikayı aşınca adım kaçırmaya başlar.', '`motor.step(n)` bitene kadar program bekler: simülatörde de gerçekte de o sırada başka satır çalışmaz.'] },
  { recap: ['Servo kapalı döngüdür: konumunu ölçer, hedef açıya gider ve orada tutar.', 'Açıyı darbe genişliği söyler: 20 ms’de bir, yaklaşık 1–2 ms; 90° ≈ 1,5 ms.', '`map` aralığı orantılı çevirir, `constrain` değeri sınırlar arasında tutar.', 'Step motor açık döngüdür: konum adım sayılarak bilinir; 28BYJ-48’de 2048 adım/tur.', 'adım = açı / 360 × 2048; sonuç tam sayıya yuvarlanır.', 'Motorları ayrı kaynaktan besle, GND’leri birleştir.'] },
  { check: [{ q: 'Ders modeline göre 2 ms’lik darbe servoyu hangi açıya götürür? 1,25 ms?', a: '2 ms → 180°. 1,25 ms → (1,25 − 1) · 180 = 45°.' }, { q: '`constrain(aci, 30, 150)` içinde aci = 17 ise sonuç kaçtır? aci = 95 ise?', a: '17 alt sınırın altında olduğu için 30 döner. 95 aralığın içinde olduğu için aynen 95 döner.' }, { q: '28BYJ-48 ile tam bir tur ve bir çeyrek tur için kaç adım gerekir?', a: '2048 + 512 = 2560 adım (450 / 360 · 2048).' }, { q: 'Bir step motor program çalışırken elle çevrildi. Program konumu hâlâ doğru bilir mi?', a: 'Hayır. Step motor konumu ölçmez, yalnız attığı adımları sayar. Dışarıdan çevrilirse ya da adım kaçırırsa sayı ile gerçek konum ayrışır; bu yüzden yazıcılar açılışta sınır anahtarına gidip sıfırlanır.' }, { q: 'Sürekli dönen bir tekerlek için servo mu, step motor mu seçersin?', a: 'Standart servo yalnız 0–180° döner, uygun değildir. Step motor sınırsız döner; yalnızca dönmek yeterliyse basit bir DC motor da olur.' }] },
];

const TH_ROLE = [
  { h: 'Neden önemli?' },
  { p: 'Arduino’nun bir pini en çok 5 V ve birkaç on miliamper verebilir: bir LED’e yeter, bir fana, su pompasına ya da lambaya yetmez. Yine de kombiyi, sulama vanasını ya da havalandırmayı böyle küçük kartlar yönetir. Aradaki köprü röledir: küçük bir akım, büyük bir yükün anahtarını çevirir.' },
  { box: 'life', text: 'Kombiler, sulama sistemleri, akıllı prizler ve gaz alarmlarındaki havalandırma fanları röleyle anahtarlanır.' },
  { h: 'Röle: elektrikle çalışan anahtar' },
  { p: 'Rölenin içinde bir **bobin** ve bir **mekanik kontak** vardır. Bobinden akım geçince oluşan mıknatıs kontağı çeker: **COM** ucu **NC**’den (normalde kapalı) ayrılıp **NO**’ya (normalde açık) bağlanır. Kontak tarafı bobinden elektriksel olarak **yalıtılmıştır**: 5 V’luk Arduino, 12 V fanı ya da 230 V lambayı anahtarlayabilir.' },
  { fig: sketch(`${sym.box(80, 70, 90, 60, 'Bobin')}${sym.text(80, 120, 'IN ← Arduino pin', 'sk-t')}<path class="sk-s" d="M150 70 H180"/><path class="sk-a" d="M140 70 H175" stroke-dasharray="4 3"/>${sym.text(264, 44, 'NO', 'sk-t')}${sym.text(264, 104, 'NC', 'sk-t')}${sym.text(185, 90, 'COM', 'sk-t')}<path class="sk-s" d="M190 70 L245 45"/>${sym.dot(245, 45)}${sym.dot(245, 100)}`, 340, 140), caption: 'Bobin enerjilenince COM, NO’ya bağlanır; yük NO–COM arasına konur.' },
  { p: 'Duvardaki lamba düğmesine parmağınla değil, uzaktan bir mıknatısla bastığını düşün. Düğmenin içinden geçen akımla seni iten akım birbirine hiç karışmaz. Benzetme şurada bozulur: röle yalnızca tam açık ya da tam kapalı olabilir, hız ya da parlaklık ayarlayamaz ve mekanik olduğu için yavaştır (çekmesi birkaç milisaniye sürer).' },
  { fig: relayWiringFig(), caption: 'İki ayrı devre: solda 5 V’luk kontrol, sağda 12 V’luk yük. Aralarındaki tek bağ kontağın mekanik hareketidir.' },
  { h: 'Modülün içinde neler var?' },
  { list: ['**Transistör:** pinin süremeyeceği ~70 mA bobin akımını sağlar.', '**Serbest geçiş diyotu:** bobin kapanırken oluşan ters gerilim darbesini söndürür.', '**Optokuplör** (bazılarında): Arduino ile röle devresini ışıkla yalıtır.', '**LED:** röle çektiğinde yanar.'] },
  { h: 'Aktif-LOW tetikleme' },
  { p: 'Bu modül **aktif-LOW**’dur: `digitalWrite(IN, LOW)` röleyi **çeker**, HIGH bırakır. Bu yüzden `setup()` içinde önce HIGH yazılır ki açılışta yük kendiliğinden çalışmasın.' },
  { table: { head: ['Pin 7', 'Röle', 'NO–COM', 'Fan'], rows: [['HIGH', 'bırakık', 'açık (akım yok)', 'durur'], ['LOW', 'çekili', 'kapalı (akım geçer)', 'döner']] } },
  { h: 'Histerezis: çekme ve bırakma eşiği ayrı' },
  { p: `Dersteki program fanı okuma **${ESIK_GAZ}**’ü geçince açar, ama ancak **${BIRAK_GAZ}**’nin altına inince kapatır. Tek eşik olsaydı, okuma ${ESIK_GAZ} civarında bir aşağı bir yukarı oynarken röle saniyede birkaç kez tıkırdar, kontakları çabuk yıpranırdı. Aradaki 50 sayılık boşluğa **histerezis** denir.` },
  { fig: plot({ series: [{ pts: HYS_PTS, label: 'Gaz okuması' }], x0: 0, x1: 22, y0: 0, y1: 700, xlabel: 'Zaman (s)', ylabel: 'analogRead', hlines: [{ y: ESIK_GAZ }, { y: BIRAK_GAZ }], marks: [{ x: firstCross, y: ESIK_GAZ, label: `${ESIK_GAZ}: fan açılır` }, { x: lastCross, y: BIRAK_GAZ, label: `${BIRAK_GAZ}: kapanır` }] }), caption: `Temsilî bir senaryo: okuma ${ESIK_GAZ} ile ${BIRAK_GAZ} arasında (380) beklerken fan çalışmayı sürdürür; ancak ${BIRAK_GAZ}’nin altında durur.` },
  { h: 'Çözümlü örnekler' },
  { example: { title: 'Örnek 1: pin mi, röle mi?', q: `${LOAD_V} V’luk bir su pompası ${fmt(LOAD_I, 1)} A çekiyor. Röle kontağı kaç watt anahtarlar? Arduino pini bunu doğrudan sürebilir miydi?`, given: [`V = ${LOAD_V} V`, `I = ${fmt(LOAD_I, 1)} A`, 'pin: 5 V, önerilen en çok 20 mA'], steps: [`Yük gücü: P = V · I = ${LOAD_V} · ${fmt(LOAD_I, 1)} = ${fmt(LOAD_P, 0)} W.`, `Pinin verebileceği: 5 · 0,02 = ${fmt(PIN_P, 1)} W.`, `Oran: ${fmt(LOAD_P, 0)} / ${fmt(PIN_P, 1)} = ${fmt(LOAD_P / PIN_P, 0)} kat. Üstelik pin 24 V veremez.`], result: `Kontak ${fmt(LOAD_P, 0)} W anahtarlar; bu, pinin gücünün ${fmt(LOAD_P / PIN_P, 0)} katıdır. Tipik modül kontağı 10 A’e dayanır, ${fmt(LOAD_I, 1)} A onun için hafif bir yüktür.`, verify: [LOAD_P, 12, 0] } },
  { example: { title: 'Örnek 2: eşikler kaç volt?', q: `Programda \`ESIK = ${ESIK_GAZ}\` ve bırakma sınırı \`ESIK - 50\`. MQ-2’nin AO ucu hangi gerilimde fanı açtırır, hangisinde kapattırır?`, given: [`çekme = ${ESIK_GAZ}`, `bırakma = ${BIRAK_GAZ}`, 'V = sayı · 5 / 1023'], steps: [`Çekme: ${ESIK_GAZ} · 5 / ${ADC_MAX} ≈ ${fmt(V_CEK, 2)} V.`, `Bırakma: ${BIRAK_GAZ} · 5 / ${ADC_MAX} ≈ ${fmt(V_BIRAK, 2)} V.`, `Histerezis bandı: ${fmt(V_CEK, 2)} − ${fmt(V_BIRAK, 2)} ≈ ${fmt(V_CEK - V_BIRAK, 2)} V.`], result: `Fan AO ≈ ${fmt(V_CEK, 2)} V’u geçince açılır, ≈ ${fmt(V_BIRAK, 2)} V’un altına inince kapanır. Aradaki ${fmt((V_CEK - V_BIRAK) * 1000, 0)} mV’luk bantta röle durumunu korur.`, verify: [V_CEK, 1.955, 0.001] } },
  { example: { title: 'Örnek 3: 5 V hattı yeter mi?', q: `Kart USB’den besleniyor (en çok ${fmt(USB_MAX * 1000, 0)} mA). MQ-2’nin ısıtıcısı ${fmt(I_MQ * 1000, 0)} mA, röle bobini çekiliyken ${fmt(I_COIL * 1000, 0)} mA, Uno’nun kendisi yaklaşık ${fmt(I_UNO * 1000, 0)} mA çekiyor. Toplam ne eder? Fan da 5 V hattına bağlansa ne olurdu?`, given: [`MQ-2: ${fmt(I_MQ * 1000, 0)} mA`, `bobin: ${fmt(I_COIL * 1000, 0)} mA`, `Uno: ≈ ${fmt(I_UNO * 1000, 0)} mA`], steps: [`Topla: ${fmt(I_MQ * 1000, 0)} + ${fmt(I_COIL * 1000, 0)} + ${fmt(I_UNO * 1000, 0)} = ${fmt(I_5V * 1000, 0)} mA.`, `Sınırla karşılaştır: ${fmt(I_5V * 1000, 0)} mA < ${fmt(USB_MAX * 1000, 0)} mA, yeter.`, 'Fan 12 V ister; 5 V hattı ona yetmez. Ayrıca motor akımı kartın hattını zorlar ve ölçümlere gürültü bindirir.'], result: `5 V hattı ${fmt(I_5V * 1000, 0)} mA ile sınırın altında kalır. Fan ayrı 12 V kaynaktan beslenir: akımı Arduino’dan hiç geçmez, yalnızca röle kontağından geçer.`, verify: [I_5V * 1000, 270, 0.001] } },
  { h: 'Sık yapılan hatalar' },
  { box: 'warn', text: '230 V şebeke ile çalışmak hayati tehlikedir. Öğrenirken yalnızca 12–24 V DC yüklerle çalış; şebeke işleri için yalıtımlı kutu, sigorta ve bir uzman gerekir.' },
  { box: 'mistake', text: 'Yükü NC–COM arasına bağlamak: fan, röle **bırakıkken** döner, gaz gelince durur. İkinci hata: yük kaynağını unutup fanı yalnızca NO ile COM arasına takmak. Kontak bir anahtardır, enerji vermez; devrede 12 V kaynak da olmalıdır.' },
  { h: 'Simülatörde ve gerçekte' },
  { list: ['Simülatörde röle, giriş seviyesi değiştiği anda konum değiştirir. Gerçek rölenin birkaç milisaniyelik gecikmesi, kontak sıçraması, tık sesi ve kontak aşınması **modellenmez**.', 'Bobinin ters gerilim darbesi de modellenmez; diyotun önemini simülatörde göremezsin, gerçekte diyotsuz bobin transistörü bozar.', `Kapalı kontak 50 mΩ, her kablo 1 mΩ dirençtir; fanda 12 V’un neredeyse tamamını ölçersin. Simülatördeki fan 12 V’ta ≈ ${fmt(FAN_SIM_A, 2)} A çeker; etiketindeki 0,15 A anma değeridir.`, 'MQ-2’nin ısınma süresi modellenmez: okuma, kaydırıcıyı çektiğin an değişir. Gerçek sensör kararlı ölçüm için dakikalarca ısınmalıdır ve analog değeri doğrudan ppm değildir.', '`digitalWrite(7, HIGH)` satırını silip denersen simülatörde fan açılışta döner ve program HIGH yazana kadar durmaz.'] },
  { recap: ['Röle iki bölümdür: bobin (kontrol) ve kontak (yük); aralarında elektriksel bağ yoktur.', 'Yük ve kendi kaynağı NO–COM üzerinden seri bağlanır; röle çekince devre tamamlanır.', 'Modüldeki transistör bobin akımını sağlar, diyot ters gerilim darbesini söndürür.', 'Aktif-LOW modülde LOW çeker; `setup` içinde önce HIGH yaz.', 'Histerezis (ayrı çekme ve bırakma eşiği) rölenin tıkırdamasını önler.', 'Röle yalnız açar ve kapatır; hız ayarı için transistör ya da MOSFET ile PWM gerekir.'] },
  { check: [{ q: 'Elektrik kesilince kapanması gereken bir güvenlik vanasını NO’ya mı, NC’ye mi bağlarsın?', a: 'Vana enerjiyle açılıyorsa NO’ya: röle bırakınca (kart kapanınca ya da arızada) akım kesilir, vana kapanır. Arızada hangi durumun güvenli olduğu seçimi belirler.' }, { q: 'Aktif-LOW modülde IN teli koparsa röle ne yapar?', a: 'Giriş LOW’a çekilemediği için röle bırakık kalır, yük çalışmaz.' }, { q: 'Okuma 380 iken fan dönüyor mu? Neye bağlı?', a: 'Geçmişe bağlı. Okuma 400’ü aşıp buraya indiyse fan hâlâ döner (350’nin altına inmedi). Aşağıdan çıkıp 380’e geldiyse fan durur (400’ü geçmedi).' }, { q: 'Fanın hızını röleyle yarıya indirebilir misin?', a: 'Hayır. Röle iki konumludur ve saniyede yüzlerce kez anahtarlamaya dayanmaz. Hız için PWM ile sürülen bir MOSFET kullanılır.' }, { q: 'Röle modülünde bobin 70 mA çekiyor. Arduino pini bunu neden doğrudan veremez ve modül bunu nasıl çözer?', a: 'Pin için önerilen sınır 20 mA’dir (mutlak en çok 40 mA). Modüldeki transistör pinden yalnız birkaç miliamper alır, bobin akımını 5 V hattından geçirir.' }] },
];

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
    theory: TH_MESAFE,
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
    theory: TH_SICAKLIK,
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
    theory: TH_HAREKET,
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
    theory: TH_LCD,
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
    theory: TH_SERVO,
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
    theory: TH_ROLE,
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
