// Proje partisi p6e: Robotlar (robot dünyasında açılır), Drone (itki standı / atölye) ve Telefon sensörleri.
// Robot projeleri presets-robot.js kalıbını izler: Uno + L298N + 2 TT motor + 2S Li-ion (7,4 V) + sensörler.
import { Circuit } from './circuit.js';
import { COLORS } from './presets.js';
import { table } from './presets-extra.js';

// ---------------------------------------------------------------- ortak robot gövdesi

const MOTORS = `// L298N: ENA→5, IN1→7, IN2→8, IN3→9, IN4→10, ENB→6
const int ENA = 5, IN1 = 7, IN2 = 8, IN3 = 9, IN4 = 10, ENB = 6;

void motorlar(int sol, int sag) {      // -255 .. 255 (+ ileri)
  digitalWrite(IN1, sol > 0); digitalWrite(IN2, sol < 0); analogWrite(ENA, abs(sol));
  digitalWrite(IN3, sag > 0); digitalWrite(IN4, sag < 0); analogWrite(ENB, abs(sag));
}

void motorKur() {
  int p[] = {ENA, IN1, IN2, IN3, IN4, ENB};
  for (int i = 0; i < 6; i++) pinMode(p[i], OUTPUT);
}
`;

function robotBase(code) {
  const c = new Circuit();
  const b = c.addComponent('uno', { code }, { x: 0, z: 0 });
  const P = (comp, name) => ({ id: comp.id, t: c.terminalsOf(comp).findIndex((p) => p.name === name) });
  const W = (a, bb, col) => c.addWire(a, bb, COLORS[col] ?? col);
  const d = c.addComponent('l298n', {}, { x: 4, z: -11 });
  const bat = c.addComponent('battery', { voltage: 7.4, model: 'custom' }, { x: 14, z: -4 });
  bat.label = 'Pil (2S Li-ion)';
  const mL = c.addComponent('ttmotor', { ratedPower: 3 }, { x: -4, z: -17 });
  const mR = c.addComponent('ttmotor', { ratedPower: 3 }, { x: 12, z: -17 });
  W(P(bat, '+'), P(d, '12V'), 'red');
  W(P(bat, '−'), P(d, 'GND'), 'black');
  W(P(b, 'GND'), P(d, 'GND'), 'black');
  for (const [pin, name, col] of [
    ['5', 'ENA', 'white'],
    ['7', 'IN1', 'yellow'],
    ['8', 'IN2', 'orange'],
    ['9', 'IN3', 'green'],
    ['10', 'IN4', 'blue'],
    ['6', 'ENB', 'purple'],
  ])
    W(P(b, pin), P(d, name), col);
  W(P(d, 'OUT1'), { id: mL.id, t: 0 }, 'red');
  W(P(d, 'OUT2'), { id: mL.id, t: 1 }, 'black');
  W(P(d, 'OUT3'), { id: mR.id, t: 0 }, 'red');
  W(P(d, 'OUT4'), { id: mR.id, t: 1 }, 'black');
  return { c, b, P, W };
}

/** TCRT5000 çizgi sensörleri: [[pin, x, etiket], ...] */
function lineSensors({ c, b, P, W }, list, z = 10) {
  const cols = ['blue', 'yellow', 'green'];
  list.forEach(([pin, x, label], i) => {
    const s = c.addComponent('tcrt5000', {}, { x, z });
    if (label) s.label = label;
    W(P(b, '5V'), P(s, 'VCC'), 'red');
    W(P(b, 'GND'), P(s, 'GND'), 'black');
    W(P(b, pin), P(s, 'OUT'), cols[i % cols.length]);
  });
}

function mpu({ c, b, P, W }, pos) {
  const m = c.addComponent('mpu6050', {}, pos);
  W(P(b, '5V'), P(m, 'VCC'), 'red');
  W(P(b, 'GND'), P(m, 'GND'), 'black');
  W(P(b, 'A4'), P(m, 'SDA'), 'blue');
  W(P(b, 'A5'), P(m, 'SCL'), 'yellow');
  return m;
}

export const CODE = {};

// ---------------------------------------------------------------- Robotlar

CODE.eight = `// Sekiz pisti: üç TCRT5000 (sol, orta, sağ). Orta sensör çizginin üstünde durur.
// Üçü birden siyah görürse kesişimdeyiz: dönme, düz geç. Sensör siyahta HIGH verir.
${MOTORS}
const int SOL = 2, ORTA = 4, SAG = 3;
const int HIZ = 140;
int kesisim = 0;
bool kesisimde = false;
int sonYon = 0;                       // -1 sol, +1 sağ: çizgi kaybolursa o yana ara

void setup() {
  motorKur();
  pinMode(SOL, INPUT); pinMode(ORTA, INPUT); pinMode(SAG, INPUT);
  Serial.begin(9600);
}

void loop() {
  bool s = digitalRead(SOL), o = digitalRead(ORTA), r = digitalRead(SAG);
  if (s && o && r) {                  // kesişim: üçü de siyah → düz geç
    if (!kesisimde) {
      kesisim++;
      Serial.print("Kesisim: "); Serial.println(kesisim);
    }
    kesisimde = true;
    motorlar(HIZ, HIZ);
  } else {
    kesisimde = false;
    if (s && !r)       { motorlar(o ? HIZ / 3 : -60, HIZ + 30); sonYon = -1; }  // çizgi solda
    else if (r && !s)  { motorlar(HIZ + 30, o ? HIZ / 3 : -60); sonYon = 1; }   // çizgi sağda
    else if (o)        motorlar(HIZ, HIZ);                                       // yalnız orta: tam üstünde
    else               motorlar(sonYon < 0 ? -80 : 150, sonYon < 0 ? 150 : -80); // kayıp: son yana dön
  }
  delay(2);
}
`;

function eightBot() {
  const k = robotBase(CODE.eight);
  lineSensors(k, [
    ['2', -7, 'IR1 (sol)'],
    ['4', -2, 'IR2 (orta)'],
    ['3', 3, 'IR3 (sağ)'],
  ]);
  return k.c;
}

CODE.dashed = `// Kesikli çizgi: 5'li dizi (S1..S5 → A0..A4) çizginin konumunu verir, PD ile izler.
// Bantta 6 cm'lik boşluklar var: dizi hiçbir şey görmezse robot SON DÜZELTMEYLE devam eder
// (hafıza). Boşluk 400 ms'den uzun sürerse çizgi gerçekten kaybolmuştur: son görülen yana dön.
${MOTORS}
const int S[5] = {A0, A1, A2, A3, A4};
const int TABAN = 140;
const float KP = 0.06, KD = 0.8;
long konum = 0, onceki = 0;
int duz = 0;                           // son düzeltme
unsigned long kayipBas = 0;
bool kayip = false;
int bosluk = 0;

bool oku() {                           // çizgi görülürse true, konum −2000..+2000
  long pay = 0, payda = 0;
  for (int i = 0; i < 5; i++) {
    int v = analogRead(S[i]) - 100;    // beyaz ~100, siyah ~900
    if (v < 0) v = 0;
    pay += (long)v * (i - 2) * 1000;
    payda += v;
  }
  if (payda < 150) return false;
  konum = pay / payda;
  return true;
}

void setup() {
  motorKur();
  Serial.begin(9600);
}

void loop() {
  if (oku()) {
    if (kayip) {
      kayip = false;
      bosluk++;
      Serial.print("Bosluk gecildi: "); Serial.println(bosluk);
    }
    duz = KP * konum + KD * (konum - onceki);
    onceki = konum;
    motorlar(constrain(TABAN + duz, -100, 255), constrain(TABAN - duz, -100, 255));
  } else {
    if (!kayip) { kayip = true; kayipBas = millis(); }
    if (millis() - kayipBas < 400) {
      motorlar(constrain(TABAN + duz / 2, 0, 255), constrain(TABAN - duz / 2, 0, 255)); // hafıza: aynı yönde sür
    } else {
      motorlar(onceki > 0 ? 130 : -90, onceki > 0 ? -90 : 130);  // gerçekten kayıp: ara
    }
  }
  delay(5);
}
`;

function dashedBot() {
  const k = robotBase(CODE.dashed);
  const { c, b, P, W } = k;
  const a = c.addComponent('linearray5', { s1: 0, s2: 0, s3: 0, s4: 0, s5: 0 }, { x: -2, z: 11 });
  W(P(b, '5V'), P(a, 'VCC'), 'red');
  W(P(b, 'GND'), P(a, 'GND'), 'black');
  ['A0', 'A1', 'A2', 'A3', 'A4'].forEach((pin, i) => W(P(b, pin), P(a, `S${i + 1}`), ['blue', 'green', 'yellow', 'orange', 'purple'][i]));
  return c;
}

CODE.ramp = `// Rampa parkuru: iki TCRT5000 ile çizgi izle, MPU6050 ile eğimi ölç.
// Yokuşta (burun yukarı) motor zorlanır: eğim başına PWM ekle. İnişte PWM'i azalt.
// MPU6050: SDA → A4, SCL → A5. getAngleY(): burun yukarıyken + (derece).
#include <MPU6050_light.h>
${MOTORS}
MPU6050 mpu(Wire);
const int SOL = 2, SAG = 3;
const int HIZ = 130;
const float K_EGIM = 9.0;              // derece başına PWM
bool yokusta = false;

void setup() {
  motorKur();
  pinMode(SOL, INPUT); pinMode(SAG, INPUT);
  Serial.begin(9600);
  Wire.begin();
  mpu.begin();
}

void loop() {
  mpu.update();
  float egim = mpu.getAngleY();
  int hiz = constrain(HIZ + K_EGIM * egim, 80, 230);
  if (egim > 3 && !yokusta)  { yokusta = true;  Serial.print("Yokus: "); Serial.print(egim, 1); Serial.println(" derece"); }
  if (egim < 1 && yokusta)   { yokusta = false; Serial.println("Duz zemin"); }
  bool s = digitalRead(SOL), r = digitalRead(SAG);
  if (s && !r)      motorlar(-70, hiz + 20);
  else if (!s && r) motorlar(hiz + 20, -70);
  else              motorlar(hiz, hiz);
  delay(2);
}
`;

function rampBot() {
  const k = robotBase(CODE.ramp);
  lineSensors(k, [
    ['2', -6],
    ['3', 2],
  ]);
  mpu(k, { x: -12, z: 4 });
  return k.c;
}

CODE.colors = `// Renkli kavşak: iki TCRT5000 ile çizgiyi izle; TCS34725 çizginin sağındaki işareti okur.
// Kırmızı → 2 s dur, yeşil → 1,5 s hızlan, mavi → korna (buzzer pin 4). SDA → A4, SCL → A5.
#include <Wire.h>
#include <Adafruit_TCS34725.h>
${MOTORS}
Adafruit_TCS34725 renk;
const int SOL = 2, SAG = 3, KORNA = 4;
const int HIZ = 130;
int hiz = HIZ;
unsigned long hizliBitis = 0, sonIsaret = 0;

// 0 = işaret yok, 1 = kırmızı, 2 = yeşil, 3 = mavi
int renkOku() {
  long r = renk.readRed(), g = renk.readGreen(), b = renk.readBlue();
  long mx = max(r, max(g, b)), mn = min(r, min(g, b));
  if (mx * 2 < mn * 3) return 0;      // beyaz/gri/siyah: kanallar birbirine yakın
  if (mx == r) return 1;
  if (mx == g) return 2;
  return 3;
}

void setup() {
  motorKur();
  pinMode(SOL, INPUT); pinMode(SAG, INPUT);
  pinMode(KORNA, OUTPUT);
  Serial.begin(9600);
  if (!renk.begin()) Serial.println("Renk sensoru yok!");
}

void loop() {
  int c = renkOku();
  if (c && millis() - sonIsaret > 1500) {     // aynı işareti bir kez say
    sonIsaret = millis();
    if (c == 1) {
      Serial.println("kirmizi: dur");
      motorlar(0, 0);
      delay(2000);
      sonIsaret = millis();                    // beklerken geçen süre sayılmasın: işaretten çık
    } else if (c == 2) {
      Serial.println("yesil: hizlan");
      hizliBitis = millis() + 1500;
    } else {
      Serial.println("mavi: korna");
      tone(KORNA, 880, 300);
    }
  }
  hiz = millis() < hizliBitis ? HIZ + 60 : HIZ;
  bool s = digitalRead(SOL), r = digitalRead(SAG);
  if (s && !r)      motorlar(-70, hiz + 20);
  else if (!s && r) motorlar(hiz + 20, -70);
  else              motorlar(hiz, hiz);
  delay(2);
}
`;

function colorBot() {
  const k = robotBase(CODE.colors);
  const { c, b, P, W } = k;
  lineSensors(k, [
    ['2', -6],
    ['3', 2],
  ]);
  const m = c.addComponent('tcs34725', {}, { x: 8, z: 11 });
  W(P(b, '5V'), P(m, 'VIN'), 'red');
  W(P(b, 'GND'), P(m, 'GND'), 'black');
  W(P(b, 'A4'), P(m, 'SDA'), 'blue');
  W(P(b, 'A5'), P(m, 'SCL'), 'yellow');
  const bz = c.addComponent('buzzer', {}, { x: -12, z: 6 });
  W(P(b, '4'), { id: bz.id, t: 0 }, 'orange');
  W({ id: bz.id, t: 1 }, P(b, 'GND'), 'black');
  return c;
}

CODE.irBrake = `// Bluetooth araba + Sharp IR çarpışma freni. Telefondan: F ileri, B geri, L sol, R sağ, S dur.
// Sharp GP2Y0A21 (VO → A0) önü ölçer: ileri giderken 25 cm'den yakın engel varsa araba
// kendi kendine durur ve uyarır; geri ve dönüş komutları serbesttir. HC-05: TXD → 2, RXD → 3
#include <SoftwareSerial.h>
${MOTORS}
SoftwareSerial bt(2, 3);
const int IR = A0;
const int FREN = 25;                   // cm
int hiz = 170;
char komut = 'S';

float mesafe() {                       // GP2Y0A21: d ≈ 27,7 / V^1,2  (10–80 cm)
  float v = analogRead(IR) * 5.0 / 1023;
  if (v < 0.3) return 150;
  return 27.728 * pow(v, -1.2045);
}

void setup() {
  motorKur();
  bt.begin(9600);
  Serial.begin(9600);
  bt.println("Hazir: F B L R S");
}

void loop() {
  if (bt.available()) {
    komut = bt.read();
    Serial.print("Komut: "); Serial.println(komut);
  }
  float d = mesafe();
  if (komut == 'F' && d < FREN) {
    komut = 'S';
    Serial.print("Fren! Engel "); Serial.print(d, 0); Serial.println(" cm");
    bt.println("Engel var, durdum");
  }
  if (komut == 'F')      motorlar(hiz, hiz);
  else if (komut == 'B') motorlar(-hiz, -hiz);
  else if (komut == 'L') motorlar(-hiz * 2 / 3, hiz * 2 / 3);
  else if (komut == 'R') motorlar(hiz * 2 / 3, -hiz * 2 / 3);
  else                   motorlar(0, 0);
  delay(10);
}
`;

function irBrakeBot() {
  const k = robotBase(CODE.irBrake);
  const { c, b, P, W } = k;
  const h = c.addComponent('hc05', {}, { x: -10, z: 9 });
  W(P(b, '5V'), P(h, 'VCC'), 'red');
  W(P(b, 'GND'), P(h, 'GND'), 'black');
  W(P(b, '2'), P(h, 'TXD'), 'green');
  W(P(b, '3'), P(h, 'RXD'), 'yellow');
  const ir = c.addComponent('sharpir', { distance: 80 }, { x: 4, z: 12 });
  W(P(b, '5V'), P(ir, 'VCC'), 'red');
  W(P(b, 'GND'), P(ir, 'GND'), 'black');
  W(P(b, 'A0'), P(ir, 'VO'), 'orange');
  return c;
}

const GR = 'Robotlar';
const ROBOTS = [
  { group: GR, name: 'Sekiz pisti: üç sensörle kesişimden düz geç', build: eightBot, robot: { track: 'eight' } },
  { group: GR, name: 'Kesikli çizgi: boşlukta hafızayla devam', build: dashedBot, robot: { track: 'dashed' } },
  { group: GR, name: 'Rampada çizgi izleme: MPU6050 ile yokuş gazı', build: rampBot, robot: { track: 'ramp' } },
  { group: GR, name: 'Renkli işaretler: dur, hızlan, korna çal', build: colorBot, robot: { track: 'colors' } },
  { group: GR, name: 'Bluetooth araba + Sharp IR çarpışma freni', build: irBrakeBot, robot: { track: 'free' } },
];

// ---------------------------------------------------------------- Drone

CODE.lipo = `// LiPo 4S gerilim izleme: 30 kΩ / 10 kΩ bölücü pil gerilimini 1/4'e indirir (16,8 V → 4,2 V → A0).
// Hücre başına gerilim 3,5 V'un altına inince kırmızı LED + buzzer alarmı (uçuşu bitir, in).
// 3,3 V/hücre altı LiPo'ya kalıcı zarar verir. Bölücü toplamı 40 kΩ: pilden yalnız ~0,4 mA çeker.
const int OLCUM = A0, ALARM_LED = 12, YESIL = 11, BUZZER = 8;
const float BOLUCU = 4.0;            // (30k + 10k) / 10k
const float ESIK = 3.5;              // V / hücre

void setup() {
  Serial.begin(9600);
  pinMode(ALARM_LED, OUTPUT);
  pinMode(YESIL, OUTPUT);
  pinMode(BUZZER, OUTPUT);
}

void loop() {
  long top = 0;
  for (int i = 0; i < 8; i++) top += analogRead(OLCUM);   // 8 örnek ortalaması
  float v = top / 8.0 * 5.0 / 1023 * BOLUCU;
  float hucre = v / 4;
  Serial.print("Pil: "); Serial.print(v, 2);
  Serial.print(" V  hucre: "); Serial.print(hucre, 2); Serial.print(" V");
  if (hucre < ESIK) {
    Serial.println("  DUSUK! Hemen in.");
    digitalWrite(ALARM_LED, HIGH);
    digitalWrite(YESIL, LOW);
    tone(BUZZER, 2200, 150);
  } else {
    Serial.println("  tamam");
    digitalWrite(ALARM_LED, LOW);
    digitalWrite(YESIL, HIGH);
  }
  delay(500);
}
`;

function lipoMonitor() {
  const { c, add, W } = table('uno', CODE.lipo);
  const b = c.components[0];
  const bat = add('lipo4s', { voltage: 16.0 }, { x: -16, z: 4 }, 1);
  const r1 = add('resistor', { resistance: 30000 }, { x: -10, z: 10 });
  const r2 = add('resistor', { resistance: 10000 }, { x: -4, z: 10 });
  W(bat, '+', r1, 0, 'red');
  W(r1, 1, r2, 0, 'orange');
  W(r2, 1, bat, '−', 'black');
  W(r1, 1, b, 'A0', 'orange');
  W(bat, '−', b, 'GND', 'black');
  const pins = [
    ['12', 'red', -6],
    ['11', 'green', 0],
  ];
  for (const [pin, color, x] of pins) {
    const r = add('resistor', { resistance: 220 }, { x, z: -10 });
    const led = add('led', { color }, { x: x + 3, z: -10 });
    W(b, pin, r, 0, 'orange');
    W(r, 1, led, 0, 'orange');
    W(led, 1, b, 'GND', 'black');
  }
  const bz = add('buzzer', {}, { x: 8, z: 10 });
  W(b, '8', bz, '+', 'yellow');
  W(bz, '−', b, 'GND', 'black');
  return c;
}

CODE.sweep = `// Otomatik itki taraması: gaz %0 → %60 (10'ar adım, her adım 1,5 s). Her adımda
// itki (HX711, gram), pil akımı (ACS712-30A, 66 mV/A) ve gerilimden verim (g/W) hesaplanır.
// Pervaneyi sağlam bağla, standın önünde durma!
#include <Servo.h>
#include <HX711.h>

Servo esc;
HX711 tarti;
const int ESC_PIN = 9, DT = 3, SCK = 2, AKIM = A1;
const float KATSAYI = 420.0;          // ham değer / gram
const float VPIL = 15.2;              // yük altındaki pil gerilimi (yaklaşık)
float sifir = 512;                    // 0 A'deki ACS712 çıkışı (ADC)

float akimOku() {
  long top = 0;
  for (int i = 0; i < 10; i++) top += analogRead(AKIM);
  return (top / 10.0 - sifir) * 5.0 / 1023 / 0.066;   // A
}

void setup() {
  Serial.begin(115200);
  esc.attach(ESC_PIN);
  esc.writeMicroseconds(1000);        // silahlanma
  tarti.begin(DT, SCK);
  tarti.set_scale(KATSAYI);
  delay(1500);
  tarti.tare(10);
  long top = 0;
  for (int i = 0; i < 20; i++) top += analogRead(AKIM);
  sifir = top / 20.0;                 // motor dururken akım sensörünün sıfırı
  Serial.println("gaz_% itki_g akim_A guc_W verim_g/W");
}

int gaz = 0;

void loop() {
  if (gaz > 60) { esc.writeMicroseconds(1000); return; }
  esc.writeMicroseconds(1000 + gaz * 10);
  delay(1500);                        // motor hızlansın, okuma otursun
  float itki = tarti.get_units(4);
  float a = akimOku();
  float w = a * VPIL;
  Serial.print("gaz:"); Serial.print(gaz);
  Serial.print(" itki_g:"); Serial.print(itki, 0);
  Serial.print(" akim_A:"); Serial.print(a, 1);
  Serial.print(" guc_W:"); Serial.print(w, 0);
  Serial.print(" verim:"); Serial.println(w > 1 ? itki / w : 0, 1);
  gaz += 10;
  if (gaz > 60) Serial.println("Tarama bitti");
}
`;

function thrustSweep() {
  const { c, add, W } = table('uno', CODE.sweep);
  const b = c.components[0];
  const bat = add('lipo4s', { voltage: 16.0 }, { x: 16, z: 14 });
  const cs = add('acs712', { range: 30 }, { x: 4, z: 14 });
  const esc = add('esc', {}, { x: 16, z: -2 });
  const mot = add('bldc', { motor: 'm2207a', prop: 'p5' }, { x: 32, z: -4 });
  W(bat, '+', cs, 'IP+', 'red');
  W(cs, 'IP−', esc, 'B+', 'red');
  W(bat, '−', esc, 'B−', 'black');
  W(b, '9', esc, 'SİN', 'white');
  W(b, 'GND', esc, 'GND', 'black');
  for (const ph of ['A', 'B', 'C']) W(esc, ph, mot, ph, 'black');
  W(b, '5V', cs, 'VCC', 'red');
  W(b, 'GND', cs, 'GND', 'black');
  W(b, 'A1', cs, 'OUT', 'purple');
  const hx = add('hx711', {}, { x: -12, z: -10 });
  W(b, '5V', hx, 'VCC', 'red');
  W(b, 'GND', hx, 'GND', 'black');
  W(b, '3', hx, 'DT', 'green');
  W(b, '2', hx, 'SCK', 'yellow');
  return c;
}

CODE.arm = `// Silahlandırma (arm) anahtarı ve gaz güvenliği — uçuş kartlarının temel kuralı:
// 1) Anahtar açılırken gaz %5'in altında değilse motor ÇALIŞMAZ (pervane birden dönmesin).
// 2) Anahtar kapanınca gaz hemen 1000 µs'ye iner (disarm). LED 13: silahlı.
#include <Servo.h>

Servo esc;
const int ESC_PIN = 9, ANAHTAR = 4, POT = A0, LED = 13;
bool silahli = false, oncekiAnahtar = false;

void setup() {
  Serial.begin(9600);
  pinMode(ANAHTAR, INPUT_PULLUP);    // anahtar açıkken pin GND'ye bağlanır (LOW)
  pinMode(LED, OUTPUT);
  esc.attach(ESC_PIN);
  esc.writeMicroseconds(1000);
}

void loop() {
  int gaz = map(analogRead(POT), 0, 1023, 0, 100);
  bool anahtar = digitalRead(ANAHTAR) == LOW;
  if (anahtar && !oncekiAnahtar) {   // anahtar yeni açıldı
    if (gaz < 5) { silahli = true; Serial.println("SILAHLI - dikkat, pervane donebilir"); }
    else Serial.println("Reddedildi: once gazi indir, anahtari kapatip ac");
  }
  if (!anahtar && silahli) { silahli = false; Serial.println("Disarm: motor durdu"); }
  oncekiAnahtar = anahtar;
  esc.writeMicroseconds(silahli ? 1000 + gaz * 10 : 1000);
  digitalWrite(LED, silahli);
  delay(20);
}
`;

function armSwitch() {
  const { c, add, W } = table('uno', CODE.arm);
  const b = c.components[0];
  const bat = add('lipo4s', { voltage: 16.0 }, { x: 16, z: 14 });
  const esc = add('esc', {}, { x: 16, z: -2 });
  const mot = add('bldc', { motor: 'm2207a', prop: 'p5' }, { x: 32, z: -4 });
  W(bat, '+', esc, 'B+', 'red');
  W(bat, '−', esc, 'B−', 'black');
  W(b, '9', esc, 'SİN', 'white');
  W(b, 'GND', esc, 'GND', 'black');
  for (const ph of ['A', 'B', 'C']) W(esc, ph, mot, ph, 'black');
  const sw = add('toggle', { toB: false }, { x: -10, z: 10 });
  sw.label = 'ARM';
  W(sw, 'COM', b, 'GND', 'black');
  W(sw, 'B', b, '4', 'blue');
  const pot = add('potentiometer', { position: 0 }, { x: -4, z: 12 });
  pot.label = 'Gaz';
  W(b, '5V', pot, '3', 'red');
  W(b, 'GND', pot, '1', 'black');
  W(b, 'A0', pot, 'Orta', 'orange');
  const r = add('resistor', { resistance: 220 }, { x: -8, z: -10 });
  const led = add('led', { color: 'red' }, { x: -5, z: -10 });
  W(b, '13', r, 0, 'orange');
  W(r, 1, led, 0, 'orange');
  W(led, 1, b, 'GND', 'black');
  return c;
}

CODE.gimbal = `// İki eksenli kamera gimbali: MPU6050 gövdenin yatış (X) ve yunuslama (Y) açısını ölçer,
// iki servo kamerayı ters yönde aynı açı kadar çevirerek ufku sabit tutar.
// Servo hızlı sarsıntıyı titremesin diye hedefe yumuşak (alçak geçiren süzgeçle) gider.
// MPU6050: SDA → A4, SCL → A5. Servolar: yatış → 9, yunuslama → 10.
#include <MPU6050_light.h>
#include <Servo.h>

MPU6050 mpu(Wire);
Servo yatis, yunus;
float sY = 90, sP = 90;               // süzülmüş servo açıları
const float ALFA = 0.3;               // 0..1: büyük → hızlı tepki

void setup() {
  Serial.begin(9600);
  Wire.begin();
  mpu.begin();
  yatis.attach(9);
  yunus.attach(10);
}

void loop() {
  mpu.update();
  float hY = constrain(90 - mpu.getAngleX(), 0, 180);   // gövde sağa yatınca kamera sola
  float hP = constrain(90 - mpu.getAngleY(), 0, 180);
  sY += ALFA * (hY - sY);
  sP += ALFA * (hP - sP);
  yatis.write(sY);
  yunus.write(sP);
  Serial.print("govde X:"); Serial.print(mpu.getAngleX(), 0);
  Serial.print(" Y:"); Serial.print(mpu.getAngleY(), 0);
  Serial.print("  servo "); Serial.print(sY, 0); Serial.print(" / "); Serial.println(sP, 0);
  delay(20);
}
`;

function gimbal() {
  const { c, add, W } = table('uno', CODE.gimbal);
  const b = c.components[0];
  const m = add('mpu6050', {}, { x: 6, z: 10 });
  W(b, '5V', m, 'VCC', 'red');
  W(b, 'GND', m, 'GND', 'black');
  W(b, 'A4', m, 'SDA', 'blue');
  W(b, 'A5', m, 'SCL', 'yellow');
  [
    ['9', 'Yatış servosu', 6],
    ['10', 'Yunuslama servosu', 14],
  ].forEach(([pin, label, x]) => {
    const sv = add('servo', {}, { x, z: -10 });
    sv.label = label;
    W(b, '5V', sv, '5V', 'red');
    W(b, 'GND', sv, 'GND', 'black');
    W(b, pin, sv, 'SİNYAL', 'orange');
  });
  return c;
}

CODE.vario = `// Barometrik altimetre ve variometre: BME280 basıncından kalkış noktasına göre irtifa
// ve tırmanma hızı. Tırmanırken buzzer hızlı, alçalırken (−1 m/s'den hızlı) kalın bip.
// h = 44330 × (1 − (p / p0)^0,1903); deniz seviyesine yakın 1 hPa ≈ 8,3 m.
// BME280: SDA → A4, SCL → A5, VCC → 3,3 V (SDO boşta: adres 0x76).
#include <Wire.h>
#include <Adafruit_BME280.h>

Adafruit_BME280 bme;
const int BUZZER = 8;
float p0 = 1013.25;                    // kalkıştaki basınç (hPa)
float h = 0, onceH = 0, v = 0;

void setup() {
  Serial.begin(9600);
  if (!bme.begin(0x76)) { Serial.println("BME280 yok!"); while (1); }
  float top = 0;
  for (int i = 0; i < 10; i++) { top += bme.readPressure() / 100.0; delay(20); }
  p0 = top / 10;                       // bu nokta 0 m
  Serial.print("Kalkis basinci: "); Serial.print(p0, 1); Serial.println(" hPa");
}

void loop() {
  float p = bme.readPressure() / 100.0;
  h = 0.8 * h + 0.2 * (44330.0 * (1 - pow(p / p0, 0.1903)));   // gürültüyü süz
  v = 0.7 * v + 0.3 * (h - onceH) / 0.2;                         // m/s
  onceH = h;
  Serial.print("irtifa: "); Serial.print(h, 1);
  Serial.print(" m  dikey hiz: "); Serial.print(v, 1); Serial.println(" m/s");
  if (v > 0.5) tone(BUZZER, 800 + v * 100, 60);
  else if (v < -1) tone(BUZZER, 300, 120);
  delay(200);
}
`;

function vario() {
  const { c, add, W } = table('uno', CODE.vario);
  const b = c.components[0];
  const m = add('bme280', {}, { x: 6, z: 10 });
  W(b, '3V3', m, 'VCC', 'red');
  W(b, 'GND', m, 'GND', 'black');
  W(b, 'A4', m, 'SDA', 'blue');
  W(b, 'A5', m, 'SCL', 'yellow');
  const bz = add('buzzer', {}, { x: -8, z: 10 });
  W(b, '8', bz, '+', 'orange');
  W(bz, '−', b, 'GND', 'black');
  return c;
}

const GD = 'Drone';
const DRONES = [
  { group: GD, name: 'LiPo 4S gerilim izleme ve düşük pil alarmı', build: lipoMonitor, drone: { tab: 'design' } },
  { group: GD, name: 'Otomatik itki taraması: akım, güç ve g/W', build: thrustSweep, drone: { tab: 'design' } },
  { group: GD, name: 'Arm anahtarı ve gaz güvenliği', build: armSwitch, drone: { tab: 'fly' } },
  { group: GD, name: 'İki eksenli kamera gimbali (MPU6050 + 2 servo)', build: gimbal, drone: { tab: 'fly' } },
  { group: GD, name: 'Barometrik altimetre ve variometre (BME280)', build: vario, drone: { tab: 'mission' } },
];

// ---------------------------------------------------------------- Telefon sensörleri

CODE.lightBar = `// Işık seviyesi göstergesi: 5V → LDR → A0 → 1 kΩ → GND. Işık arttıkça LDR direnci düşer,
// A0 gerilimi yükselir. Bölücüden LDR direnci, LDR eğrisinden (R = 10 kΩ × (lüks/10)^−0,8) lüks bulunur.
// Kademe eşikleri: 10, 50, 200, 500, 1000 lx — kaç LED yanarsa o kadar aydınlık.
// Telefonda: LDR'yi seç → "Telefonun sensörünü kullan: kamera (ortam ışığı)".
const int LDR = A0;
const int LED[5] = {2, 3, 4, 5, 6};
const float ESIK[5] = {10, 50, 200, 500, 1000};

void setup() {
  Serial.begin(9600);
  for (int i = 0; i < 5; i++) pinMode(LED[i], OUTPUT);
}

void loop() {
  int v = analogRead(LDR);
  if (v < 1) v = 1;
  float r = 1000.0 * (1023 - v) / v;            // LDR direnci (Ω)
  float lux = 10 * pow(10000.0 / r, 1.25);
  int kademe = 0;
  for (int i = 0; i < 5; i++) if (lux >= ESIK[i]) kademe = i + 1;
  for (int i = 0; i < 5; i++) digitalWrite(LED[i], i < kademe);
  Serial.print("LDR: "); Serial.print(r, 0); Serial.print(" ohm  isik: ~");
  Serial.print(lux, 0); Serial.print(" lx  kademe: "); Serial.println(kademe);
  delay(200);
}
`;

function lightBar() {
  const { c, add, W } = table('uno', CODE.lightBar);
  const b = c.components[0];
  const l = add('ldr', { lux: 300 }, { x: -8, z: 10 });
  const r = add('resistor', { resistance: 1000 }, { x: -2, z: 10 });
  W(b, '5V', l, 0, 'red');
  W(l, 1, r, 0, 'orange');
  W(r, 1, b, 'GND', 'black');
  W(l, 1, b, 'A0', 'orange');
  const cols = ['red', 'orange', 'yellow', 'green', 'green'];
  ['2', '3', '4', '5', '6'].forEach((pin, i) => {
    const x = -8 + i * 5;
    const rr = add('resistor', { resistance: 220 }, { x, z: -10 }, 1);
    const led = add('led', { color: cols[i] }, { x, z: -15 }, 1);
    W(b, pin, rr, 0, 'yellow');
    W(rr, 1, led, 0, 'yellow');
    W(led, 1, b, 'GND', 'black');
  });
  return c;
}

CODE.tiltArrows = `// Eğim joystick'i: telefonu yatırınca joystick kolu da yatar (VRx → A0, VRy → A1).
// Orta nokta ~512; ölü bölge (±150) içinde LED yanmaz. Yön LED'leri: yukarı 2, sağ 3, aşağı 4, sol 5.
// SW (kola basma, INPUT_PULLUP) → 6: dört LED birden yanar.
const int YUKARI = 2, SAG = 3, ASAGI = 4, SOL = 5, BUTON = 6;
const int OLU = 150;

void setup() {
  Serial.begin(9600);
  for (int p = 2; p <= 5; p++) pinMode(p, OUTPUT);
  pinMode(BUTON, INPUT_PULLUP);
}

void loop() {
  int x = analogRead(A0) - 512, y = analogRead(A1) - 512;
  bool bas = digitalRead(BUTON) == LOW;
  digitalWrite(SAG, x > OLU || bas);
  digitalWrite(SOL, x < -OLU || bas);
  digitalWrite(YUKARI, y < -OLU || bas);   // kol öne (yukarı) itilince VRy küçülür
  digitalWrite(ASAGI, y > OLU || bas);
  Serial.print("x: "); Serial.print(x); Serial.print("  y: "); Serial.println(y);
  delay(50);
}
`;

function tiltArrows() {
  const { c, add, W } = table('uno', CODE.tiltArrows);
  const b = c.components[0];
  const j = add('joystick', {}, { x: -6, z: 10 });
  W(b, '5V', j, '5V', 'red');
  W(b, 'GND', j, 'GND', 'black');
  W(b, 'A0', j, 'VRx', 'blue');
  W(b, 'A1', j, 'VRy', 'green');
  W(b, '6', j, 'SW', 'purple');
  [
    ['2', 'yellow', 0, -16, 'Yukarı'],
    ['3', 'green', 6, -12, 'Sağ'],
    ['4', 'yellow', 0, -8, 'Aşağı'],
    ['5', 'green', -6, -12, 'Sol'],
  ].forEach(([pin, color, x, z, label]) => {
    const r = add('resistor', { resistance: 220 }, { x: x - 3, z });
    const led = add('led', { color }, { x: x + 1, z });
    led.label = label;
    W(b, pin, r, 0, 'orange');
    W(r, 1, led, 0, 'orange');
    W(led, 1, b, 'GND', 'black');
  });
  return c;
}

CODE.touch = `// Dokunmatik lamba anahtarı (TTP223: SIG → 2, LED → 9 PWM).
// Kısa dokunuş: aç / kapat. Uzun dokunuş (> 0,6 s): parlaklık bir kademe değişir (%25 → %50 → %100).
// Telefonda: TTP223'ü seç → "Telefonun sensörünü kullan: ekrana dokunma".
const int SENSOR = 2, LAMBA = 9;
const int KADEME[3] = {64, 128, 255};
bool acik = false, onceki = false, uzunYapildi = false;
int k = 2;
unsigned long basla = 0;

void setup() {
  Serial.begin(9600);
  pinMode(SENSOR, INPUT);
  pinMode(LAMBA, OUTPUT);
}

void loop() {
  bool d = digitalRead(SENSOR);
  if (d && !onceki) { basla = millis(); uzunYapildi = false; }
  if (d && !uzunYapildi && millis() - basla > 600) {     // uzun dokunuş
    uzunYapildi = true;
    acik = true;
    k = (k + 1) % 3;
    Serial.print("Parlaklik: %"); Serial.println(KADEME[k] * 100 / 255);
  }
  if (!d && onceki && !uzunYapildi) {                    // kısa dokunuş bitti
    acik = !acik;
    Serial.println(acik ? "Lamba acik" : "Lamba kapali");
  }
  onceki = d;
  analogWrite(LAMBA, acik ? KADEME[k] : 0);
  delay(10);
}
`;

function touchLamp() {
  const { c, add, W } = table('uno', CODE.touch);
  const b = c.components[0];
  const t = add('touch', {}, { x: -6, z: 10 });
  W(b, '5V', t, 'VCC', 'red');
  W(b, 'GND', t, 'GND', 'black');
  W(b, '2', t, 'SIG', 'yellow');
  const r = add('resistor', { resistance: 220 }, { x: 4, z: -10 });
  const led = add('led', { color: 'white' }, { x: 8, z: -10 });
  W(b, '9', r, 0, 'orange');
  W(r, 1, led, 0, 'orange');
  W(led, 1, b, 'GND', 'black');
  return c;
}

CODE.vu = `// Ses ölçer (VU): KY-038 AO → A0. Sessizde AO ~2,5 V (ADC ~512), ses arttıkça yükselir.
// 8 LED'lik NeoPixel çubukta seviye: yeşil → sarı → kırmızı; tepe noktası yavaşça düşer.
// Telefonda: ses sensörünü seç → "Telefonun sensörünü kullan: mikrofon".
#include <Adafruit_NeoPixel.h>
Adafruit_NeoPixel serit(8, 6, NEO_GRB + NEO_KHZ800);
float tepe = 0;

void setup() {
  Serial.begin(9600);
  serit.begin();
  serit.setBrightness(60);
}

void loop() {
  int v = analogRead(A0);
  float db = 30 + (v / 1023.0 - 0.5) / 0.45 * 80;     // modülün çıkış eğrisiyle yaklaşık dB
  int n = constrain(map(v, 620, 960, 0, 8), 0, 8);   // ~50 dB altı: hiç LED yanmaz
  if (n > tepe) tepe = n; else tepe -= 0.1;           // tepe göstergesi yavaş iner
  for (int i = 0; i < 8; i++) {
    uint32_t renk = 0;
    if (i < n) renk = i < 5 ? serit.Color(0, 150, 0) : i < 7 ? serit.Color(150, 120, 0) : serit.Color(200, 0, 0);
    else if (i == (int)tepe && tepe > 0.5) renk = serit.Color(60, 60, 200);
    serit.setPixelColor(i, renk);
  }
  serit.show();
  Serial.print("Ses: ~"); Serial.print(db, 0); Serial.print(" dB  LED: "); Serial.println(n);
  delay(50);
}
`;

function vuMeter() {
  const { c, add, W } = table('uno', CODE.vu);
  const b = c.components[0];
  const m = add('soundsensor', { db: 45, threshold: 50 }, { x: -6, z: 10 });
  W(b, '5V', m, 'VCC', 'red');
  W(b, 'GND', m, 'GND', 'black');
  W(b, 'A0', m, 'AO', 'orange');
  const s = add('neopixel', { count: 8 }, { x: 6, z: -12 });
  W(b, '5V', s, '5V', 'red');
  W(b, 'GND', s, 'GND', 'black');
  W(b, '6', s, 'DIN', 'green');
  return c;
}

CODE.home = `// GPS ile eve uzaklık ve yön: ilk geçerli konum "ev" olur; sonra her saniye eve kalan
// mesafe (haversine formülü, Dünya yarıçapı 6371 km) ve eve dönüş yönü (kerteriz) yazılır.
// NEO-6M: TX → 4 (SoftwareSerial RX), RX → 3. Telefonda: "Telefonun sensörünü kullan: konum".
#include <SoftwareSerial.h>
#include <TinyGPSPlus.h>
SoftwareSerial gpsSeri(4, 3);
TinyGPSPlus gps;
double evEnlem = 0, evBoylam = 0;
bool evVar = false;
const char* yonler[8] = {"K", "KD", "D", "GD", "G", "GB", "B", "KB"};

double rad(double d) { return d * PI / 180.0; }

double mesafe(double e1, double b1, double e2, double b2) {   // metre
  double de = rad(e2 - e1), db = rad(b2 - b1);
  double a = sin(de / 2) * sin(de / 2) + cos(rad(e1)) * cos(rad(e2)) * sin(db / 2) * sin(db / 2);
  return 6371000.0 * 2 * atan2(sqrt(a), sqrt(1 - a));
}

double kerteriz(double e1, double b1, double e2, double b2) { // derece, kuzeyden saat yönünde
  double y = sin(rad(b2 - b1)) * cos(rad(e2));
  double x = cos(rad(e1)) * sin(rad(e2)) - sin(rad(e1)) * cos(rad(e2)) * cos(rad(b2 - b1));
  double k = atan2(y, x) * 180.0 / PI;
  return k < 0 ? k + 360 : k;
}

void setup() {
  Serial.begin(9600);
  gpsSeri.begin(9600);
  Serial.println("Uydu araniyor...");
}

void loop() {
  while (gpsSeri.available() > 0) {
    if (gps.encode(gpsSeri.read()) && gps.location.isValid()) {
      double e = gps.location.lat(), b = gps.location.lng();
      if (!evVar) {
        evEnlem = e; evBoylam = b; evVar = true;
        Serial.println("Ev kaydedildi");
      }
      double d = mesafe(e, b, evEnlem, evBoylam);
      Serial.print("Eve: "); Serial.print(d, 0); Serial.print(" m");
      if (d > 5) {
        int k = kerteriz(e, b, evEnlem, evBoylam);
        Serial.print("  yon: "); Serial.print(k); Serial.print(" ");
        Serial.print(yonler[((k + 22) % 360) / 45]);
      }
      Serial.println();
    }
  }
}
`;

function gpsHome() {
  const { c, add, W } = table('uno', CODE.home);
  const b = c.components[0];
  const g = add('neo6m', {}, { x: 6, z: -10 });
  W(b, '5V', g, 'VCC', 'red');
  W(b, 'GND', g, 'GND', 'black');
  W(b, '4', g, 'TX', 'green');
  W(b, '3', g, 'RX', 'yellow');
  return c;
}

const GT = 'Telefon sensörleri';
const PHONE = [
  { group: GT, name: 'Işık seviyesi göstergesi (LDR + 5 LED)', build: lightBar },
  { group: GT, name: 'Eğim joystick’i: 4 yön LED’i', build: tiltArrows },
  { group: GT, name: 'Dokunmatik lamba: kısa dokun aç, uzun bas karart', build: touchLamp },
  { group: GT, name: 'Ses ölçer: mikrofonla NeoPixel VU çubuğu', build: vuMeter },
  { group: GT, name: 'GPS ile eve uzaklık ve yön (haversine)', build: gpsHome },
];

export const PROJECTS = [...ROBOTS, ...DRONES, ...PHONE];
const M = (lvl, desc, lesson) => ({ lvl, desc, lesson });
export const META = {
  'Sekiz pisti: üç sensörle kesişimden düz geç': M(2, 'Sol, orta ve sağ TCRT5000 ile çizgi izler; üçü birden siyah görünce kesişimde olduğunu anlar ve dönmeden düz geçer. Sekiz pistinde bir turda iki kesişimi sayar.', 'l12-robot'),
  'Kesikli çizgi: boşlukta hafızayla devam': M(3, "5'li çizgi dizisi ve PD ile izler; bant 22 cm çizgi + 6 cm boşluktur. Dizi hiçbir şey görmezse 400 ms boyunca son düzeltmeyle devam eder, daha uzun sürerse son görülen yana dönüp arar.", 'l20-pid'),
  'Rampada çizgi izleme: MPU6050 ile yokuş gazı': M(2, 'İki TCRT5000 ile çizgi izlerken MPU6050 burun eğimini ölçer: derece başına 9 PWM ekleyerek 5 cm yüksekliğindeki rampayı yavaşlamadan tırmanır, inişte gazı azaltır.', 'l20-hiz'),
  'Renkli işaretler: dur, hızlan, korna çal': M(2, 'Çizgiyi iki TCRT5000 ile izler; TCS34725 çizginin yanındaki işaretin rengini okur: kırmızıda 2 s durur, yeşilde 1,5 s hızlanır, mavide buzzerla korna çalar.', 'l12-robot'),
  'Bluetooth araba + Sharp IR çarpışma freni': M(2, 'HC-05 üzerinden F/B/L/R/S komutlarıyla sürülür; öndeki Sharp GP2Y0A21 mesafeyi analog gerilimden hesaplar ve ileri giderken engel 25 cm’den yakınsa arabayı kendiliğinden durdurur.', 'l20-engel'),
  'LiPo 4S gerilim izleme ve düşük pil alarmı': M(1, '30 kΩ / 10 kΩ bölücü 4S pilin gerilimini dörtte birine indirir (16,8 V → 4,2 V) ve pilden yalnız ~0,4 mA çeker. Hücre başına 3,5 V’un altında kırmızı LED ve buzzer alarm verir.', 'l21-tasarim'),
  'Otomatik itki taraması: akım, güç ve g/W': M(3, 'Gazı %0’dan %60’a 10’ar adımla artırır (her adım 1,5 s). HX711 itkiyi, ACS712-30A (66 mV/A) pil akımını ölçer; her adımda güç ve verim (g/W) yazılır: gaz arttıkça itki artar, verim düşer.', 'l21-itki'),
  'Arm anahtarı ve gaz güvenliği': M(2, 'Kollu anahtar motoru silahlandırır, ama yalnız gaz %5’in altındaysa: gaz yüksekken açılırsa reddeder. Anahtar kapanınca gaz hemen 1000 µs’ye iner; LED silahlı durumu gösterir.', 'l21-mod'),
  'İki eksenli kamera gimbali (MPU6050 + 2 servo)': M(2, 'MPU6050 gövdenin yatış ve yunuslama açısını ölçer; iki servo kamerayı ters yönde aynı açı kadar çevirerek ufku sabit tutar. Hedef açı alçak geçiren süzgeçle yumuşatılır.', 'l8-servo'),
  'Barometrik altimetre ve variometre (BME280)': M(2, 'BME280 basıncından kalkış noktasına göre irtifayı (deniz seviyesine yakın 1 hPa ≈ 8,3 m) ve dikey hızı hesaplar; tırmanırken buzzer tizleşerek, hızlı alçalırken kalın sesle öter.', 'l21-cati'),
  'Işık seviyesi göstergesi (LDR + 5 LED)': M(1, 'LDR ile 1 kΩ bölücüden LDR direncini, LDR eğrisinden lüksü hesaplar; 10, 50, 200, 500 ve 1000 lx eşiklerine göre 0–5 LED yakar. Telefonun kamerasıyla ortam ışığını ölç.', 'l6-adc'),
  'Eğim joystick’i: 4 yön LED’i': M(1, 'Joystick’in iki analog ekseni (telefonu yatırarak) okunur; ±150’lik ölü bölgenin dışında eğilen yöndeki LED yanar, kola basınca dördü birden yanar.', 'l6-adc'),
  'Dokunmatik lamba: kısa dokun aç, uzun bas karart': M(2, 'TTP223 dokunma sensörüyle lamba: kısa dokunuş açar/kapatır, 0,6 s’den uzun basış parlaklığı %25 → %50 → %100 kademelerinde değiştirir. Telefonun ekranına dokunarak dene.', 'l7-millis'),
  'Ses ölçer: mikrofonla NeoPixel VU çubuğu': M(2, 'KY-038’in analog çıkışından ses düzeyini yaklaşık dB olarak hesaplar; 8 LED’lik NeoPixel çubukta yeşil–sarı–kırmızı seviye ve yavaş inen tepe noktası gösterir. ~50 dB altında hiç LED yanmaz.', 'l6-adc'),
  'GPS ile eve uzaklık ve yön (haversine)': M(3, 'NEO-6M’in ilk geçerli konumu “ev” olur; sonra haversine formülüyle (R = 6371 km) eve kalan mesafeyi ve eve dönüş yönünü yazar. Enlemde 0,009° ≈ 1 km’dir.', 'l9-uart'),
};
/** Proje adları ve açıklamalarının İngilizcesi (i18n-extra.js'e bağlı) */
const EN_PAIRS = [
  ['Sekiz pisti: üç sensörle kesişimden düz geç', 'Figure-eight track: go straight through the crossing with three sensors', 'Follows the line with left, centre and right TCRT5000 sensors; when all three see black it knows it is at the crossing and goes straight without turning. Counts two crossings per lap on the figure-eight track.'],
  ['Kesikli çizgi: boşlukta hafızayla devam', 'Dashed line: carry on through gaps from memory', 'Follows the line with a 5-sensor array and PD control; the tape is 22 cm of line + 6 cm gap. When the array sees nothing it keeps its last correction for 400 ms; if the gap lasts longer it turns towards the side it last saw the line.'],
  ['Rampada çizgi izleme: MPU6050 ile yokuş gazı', 'Line following on a ramp: uphill throttle with the MPU6050', 'While following the line with two TCRT5000 sensors, the MPU6050 measures the nose pitch: adding 9 PWM per degree it climbs the 5 cm high ramp without slowing down and eases off the throttle on the way down.'],
  ['Renkli işaretler: dur, hızlan, korna çal', 'Coloured markers: stop, speed up, honk', 'Follows the line with two TCRT5000 sensors; a TCS34725 reads the colour of the marker beside the line: stops for 2 s on red, speeds up for 1.5 s on green and honks with the buzzer on blue.'],
  ['Bluetooth araba + Sharp IR çarpışma freni', 'Bluetooth car + Sharp IR collision brake', 'Driven with F/B/L/R/S commands over an HC-05; the front Sharp GP2Y0A21 works out the distance from its analog voltage and stops the car by itself if an obstacle is closer than 25 cm while driving forward.'],
  ['LiPo 4S gerilim izleme ve düşük pil alarmı', 'LiPo 4S voltage monitor and low-battery alarm', 'A 30 kΩ / 10 kΩ divider brings the 4S pack voltage down to a quarter (16.8 V → 4.2 V) and draws only ~0.4 mA from the pack. Below 3.5 V per cell a red LED and a buzzer raise the alarm.'],
  ['Otomatik itki taraması: akım, güç ve g/W', 'Automatic thrust sweep: current, power and g/W', 'Raises the throttle from 0% to 60% in 10% steps (1.5 s per step). The HX711 measures thrust and an ACS712-30A (66 mV/A) the battery current; each step prints power and efficiency (g/W): thrust rises with throttle while efficiency falls.'],
  ['Arm anahtarı ve gaz güvenliği', 'Arm switch and throttle safety', 'A toggle switch arms the motor, but only if the throttle is below 5%: switching on with the throttle up is refused. Turning the switch off drops the signal to 1000 µs at once; an LED shows the armed state.'],
  ['İki eksenli kamera gimbali (MPU6050 + 2 servo)', 'Two-axis camera gimbal (MPU6050 + 2 servos)', 'The MPU6050 measures the roll and pitch of the frame; two servos turn the camera the same angle the opposite way to keep the horizon level. The target angle is smoothed with a low-pass filter.'],
  ['Barometrik altimetre ve variometre (BME280)', 'Barometric altimeter and variometer (BME280)', 'Works out the height above the take-off point from BME280 pressure (near sea level 1 hPa ≈ 8.3 m) and the vertical speed; the buzzer beeps higher while climbing and low while descending fast.'],
  ['Işık seviyesi göstergesi (LDR + 5 LED)', 'Light level meter (LDR + 5 LEDs)', 'Works out the LDR resistance from a 1 kΩ divider and the lux from the LDR curve; lights 0–5 LEDs at thresholds of 10, 50, 200, 500 and 1000 lx. Measure the room light with the phone camera.'],
  ['Eğim joystick’i: 4 yön LED’i', 'Tilt joystick: 4 direction LEDs', 'The joystick’s two analog axes are read (by tilting the phone); outside a ±150 dead zone the LED in the tilt direction lights, and pressing the stick lights all four.'],
  ['Dokunmatik lamba: kısa dokun aç, uzun bas karart', 'Touch lamp: tap for on/off, hold to dim', 'A lamp with a TTP223 touch sensor: a short tap switches it on/off, a press longer than 0.6 s steps the brightness 25% → 50% → 100%. Try it by touching the phone screen.'],
  ['Ses ölçer: mikrofonla NeoPixel VU çubuğu', 'Sound meter: NeoPixel VU bar from the microphone', 'Estimates the sound level in dB from the KY-038 analog output; an 8-LED NeoPixel bar shows a green–yellow–red level and a slowly falling peak. Below ~50 dB no LED lights.'],
  ['GPS ile eve uzaklık ve yön (haversine)', 'Distance and direction home with GPS (haversine)', 'The first valid NEO-6M fix becomes “home”; then the haversine formula (R = 6371 km) gives the distance left to home and the bearing back. 0.009° of latitude ≈ 1 km.'],
];
export const EN = {};
for (const [tr, en, desc] of EN_PAIRS) {
  EN[tr] = en;
  EN[META[tr].desc] = desc;
}
