// Drone masa projeleri: bir uçuş kontrolcüsünün içindeki yedi fikir, her biri kendi devresinde.
// Tümler filtre, motor mikseri, alıcı kanalı + failsafe, eve dönüş, burun yönü, irtifa kestirimi, telsiz kumanda.
// Kodun sabitleri dışa açık nesnelerden (CF, MX, RC…) gelir; föy (labs/prj-g.js) ve testler aynı sayılardan hesaplar.
import { table } from './presets-extra.js';

const GDR = 'Drone';
const DEG = 180 / Math.PI;

/** Ondalık virgüllü sayı */
const fmt = (v, d = 2) => v.toFixed(d).replace('.', ',').replace(/^-/, '−');
/** İngilizce metin için ondalık noktalı sayı */
const fe = (v, d = 2) => v.toFixed(d).replace(/^-/, '−');
/** C++ ondalık sabiti: 20 → "20.0" */
const cf = (v) => (Number.isInteger(v) ? v.toFixed(1) : String(v));
/** Potun orta ucunda analogRead değeri */
export const adcOf = (pos) => Math.round((pos / 100) * 1023);

function board(code) {
  const k = table('uno', code);
  k.b = k.c.components[0];
  return k;
}
function ledAt({ add, W, b }, pin, color, x, z, label, from = b) {
  const r = add('resistor', { resistance: 220 }, { x, z });
  const led = add('led', { color }, { x: x + 3, z });
  led.label = label;
  W(from, pin, r, 0, 'orange');
  W(r, 1, led, 0, 'orange');
  W(led, 1, from, 'GND', 'black');
  return led;
}
function potAt({ add, W, b }, pin, pos, x, z, label, from = b) {
  const p = add('potentiometer', { position: pos }, { x, z });
  p.label = label;
  W(from, '5V', p, '3', 'red');
  W(from, 'GND', p, '1', 'black');
  W(from, pin, p, 'Orta', 'orange');
  return p;
}
function servoAt({ add, W, b }, pin, x, z, label, from = b) {
  const s = add('servo', {}, { x, z });
  s.label = label;
  W(from, '5V', s, '5V', 'red');
  W(from, 'GND', s, 'GND', 'black');
  W(from, pin, s, 'SİNYAL', 'yellow');
  return s;
}
/** I2C modülü (Uno: SDA → A4, SCL → A5); 3,3 V'luk modüller 3V3 ucundan beslenir */
function i2cAt({ add, W, b }, type, x, z, props = {}, supply = '5V') {
  const m = add(type, props, { x, z });
  W(b, supply, m, 'VCC', 'red');
  W(b, 'GND', m, 'GND', 'black');
  W(b, 'A4', m, 'SDA', 'blue');
  W(b, 'A5', m, 'SCL', 'yellow');
  return m;
}

// ======================================================================================
// G1. Tümler filtre (21.5: açı modunun altındaki açı kestirimi)
/** Kod masada duran sensöre sanal sallanma ekler: ±A° , F Hz; ivmeye ±titre° gürültü, jiroskopa sabit sapma (°/s). */
export const CF = { alfa: 0.98, ms: 10, A: 20, F: 0.2, titre: 6, sapma: 1.5, T: 5 };
/** Süzgecin zaman sabiti: τ = α·dt/(1 − α) */
CF.tau = (dt = CF.ms / 1000, a = CF.alfa) => (a * dt) / (1 - a);
CF.eGyro = (t) => CF.sapma * t; // ° (yalnız jiroskop, t saniye sonra)
CF.rmsAcc = CF.titre / Math.sqrt(3); // tekdüze gürültü
/** Pencerede [t1, t2] doğrusal büyüyen jiroskop hatasının RMS'i */
CF.rmsGyro = (t1, t2) => CF.sapma * Math.sqrt((t2 ** 3 - t1 ** 3) / (3 * (t2 - t1)));
CF.eFilt = () => CF.sapma * CF.tau(); // sapmanın bıraktığı kalıcı hata
CF.nFilt = CF.rmsAcc * Math.sqrt((1 - CF.alfa) / (1 + CF.alfa)); // titreşimin süzülmüş artığı
CF.rmsFilt = Math.hypot(CF.eFilt(), CF.nFilt);

export const CF_CODE = `// Tümler filtre: ivmeölçer titrer ama kaymaz, jiroskop pürüzsüzdür ama kayar. İkisini tartarak topla:
//   aci = ALFA * (aci + jiroHiz * dt) + (1 - ALFA) * ivmeAci
// MPU6050 masada hareketsiz durur: SANAL = true iken sallanmayı, titreşimi ve jiroskop sapmasını kod ekler.
// Gerçek kartta SANAL = false yap ve sensörü elinle salla. MPU6050: SDA -> A4, SCL -> A5. Servo -> 9.
#include <MPU6050_light.h>
#include <Servo.h>

MPU6050 mpu(Wire);
Servo gosterge;
const bool SANAL = true;
const float ALFA = ${CF.alfa};
const float GENLIK = ${cf(CF.A)}, FREKANS = ${CF.F};   // sallanma: +-${CF.A} derece, ${1 / CF.F} s'de bir tur
const float TITRESIM = ${cf(CF.titre)};                // ivmeölçerde +-${CF.titre} derece pervane titreşimi
const float SAPMA = ${CF.sapma};                   // derece/s: jiroskobun sıfır kayması
float jiroAci = 0, aci = 0;
float topI = 0, topJ = 0, topA = 0;         // hata karelerinin toplamı
int say = 0;
unsigned long onceki;

void setup() {
  Serial.begin(115200);
  Wire.begin();
  if (mpu.begin() != 0) { Serial.println("MPU6050 yok!"); while (1); }
  mpu.calcOffsets();                        // sensör düz ve hareketsizken sıfırla
  gosterge.attach(9);
  onceki = micros();
}

void loop() {
  mpu.update();
  unsigned long simdi = micros();
  float dt = (simdi - onceki) / 1000000.0;  // gerçek geçen süre (s)
  onceki = simdi;

  float ivmeAci = atan2(mpu.getAccY(), mpu.getAccZ()) * 180 / PI;
  float jiroHiz = mpu.getGyroX();           // derece/s
  float gercek = ivmeAci;
  if (SANAL) {
    float w = 2 * PI * FREKANS, t = simdi / 1000000.0;
    gercek = ivmeAci + GENLIK * sin(w * t);
    ivmeAci = gercek + random(-100, 101) / 100.0 * TITRESIM;
    jiroHiz += GENLIK * w * cos(w * t) + SAPMA;
  }

  jiroAci += jiroHiz * dt;                                         // yalnız jiroskop
  aci = ALFA * (aci + jiroHiz * dt) + (1 - ALFA) * ivmeAci;        // tümler filtre
  gosterge.write(constrain(90 + aci, 0, 180));

  topI += sq(ivmeAci - gercek); topJ += sq(jiroAci - gercek); topA += sq(aci - gercek);
  say++;
  if (say % 5 == 0) {
    Serial.print("gercek:"); Serial.print(gercek, 1);
    Serial.print(" ivme:"); Serial.print(ivmeAci, 1);
    Serial.print(" jiro:"); Serial.print(jiroAci, 1);
    Serial.print(" tumler:"); Serial.println(aci, 1);
  }
  if (say == ${(CF.T * 1000) / CF.ms}) {                          // yaklaşık ${CF.T} s'de bir hata özeti
    Serial.print("RMS hata: ivme="); Serial.print(sqrt(topI / say), 2);
    Serial.print(" jiro="); Serial.print(sqrt(topJ / say), 2);
    Serial.print(" tumler="); Serial.println(sqrt(topA / say), 2);
    topI = topJ = topA = 0;
    say = 0;
  }
  delay(${CF.ms});
}
`;

function complementary() {
  const k = board(CF_CODE);
  i2cAt(k, 'mpu6050', -4, 10);
  servoAt(k, '9', 8, 10, 'Süzülmüş açı');
  return k.c;
}

// ======================================================================================
// G2. Motor mikseri (21.4). Motor numaraları dersteki gibi: M1 ön sağ, M2 arka sağ, M3 arka sol, M4 ön sol.
export const MX = {
  tam: 255,
  bosta: 13, // ≈ %5 rölanti
  etki: 64, // çubuğun en çok ekleyeceği PWM (≈ %25)
  pots: { gaz: 50, yatis: 70, yunus: 50, sapma: 50 },
  // satır: motor; sütun: yatış (+ sağa), yunuslama (+ ileri), sapma (+ sağa)
  M: [
    [-1, -1, 1],
    [-1, 1, -1],
    [1, 1, 1],
    [1, -1, -1],
  ],
};
const stick = (pos) => (adcOf(pos) - 512) / 512;
/** Koddaki hesabın aynısı: konumlardan (%) motor PWM'leri, taban, ölçek */
MX.mix = ({ gaz, yatis, yunus, sapma } = MX.pots) => {
  const g = Math.trunc((adcOf(gaz) * 255) / 1023);
  const u = [stick(yatis), stick(yunus), stick(sapma)].map((v) => v * MX.etki);
  const d = MX.M.map((r) => r.reduce((s, x, i) => s + x * u[i], 0));
  const hi = Math.max(...d);
  const lo = Math.min(...d);
  const k = hi - lo > MX.tam - MX.bosta ? (MX.tam - MX.bosta) / (hi - lo) : 1;
  let taban = g;
  if (taban + hi * k > MX.tam) taban = MX.tam - hi * k;
  if (taban + lo * k < MX.bosta) taban = MX.bosta - lo * k;
  return { gaz: g, taban, k, d, m: d.map((x) => Math.trunc(taban + x * k)) };
};

export const MX_CODE = `// Motor mikseri (X düzeni): gaz + yatış + yunuslama + sapma -> dört motorun PWM'i.
// Üstten bakış, ön yukarıda:   M4 (ön sol)    M1 (ön sağ)
//                              M3 (arka sol)  M2 (arka sağ)
// M1 ve M3 saat yönünün tersine, M2 ve M4 saat yönünde döner.
const int GAZ = A0, YATIS = A1, YUNUS = A2, SAPMA = A3;
const int MOTOR[4] = {9, 6, 5, 10};            // M1, M2, M3, M4 (hepsi PWM ucu)
const int DOYMA_LED = LED_BUILTIN;            // kartın üstündeki L LED'i (13)
const int TAM = ${MX.tam}, BOSTA = ${MX.bosta};               // PWM sınırları; BOSTA: havada durmayan en küçük devir
const float ETKI = ${MX.etki};                       // çubuk sonuna itilince motora eklenen PWM
//                       yatış yunuslama sapma    (+: sağa yat, ileri eğil, sağa dön)
const int MIKS[4][3] = { {${MX.M.map((r) => r.join(', ')).join('}, {')}} };
unsigned long sonYazi = 0;

float cubuk(int pin) {                          // -1 ... +1, ortada 0
  return (analogRead(pin) - 512) / 512.0;
}

void setup() {
  Serial.begin(115200);
  for (int i = 0; i < 4; i++) pinMode(MOTOR[i], OUTPUT);
  pinMode(DOYMA_LED, OUTPUT);
}

void loop() {
  int gaz = map(analogRead(GAZ), 0, 1023, 0, TAM);
  float istek[3] = { cubuk(YATIS) * ETKI, cubuk(YUNUS) * ETKI, cubuk(SAPMA) * ETKI };

  float fark[4], enCok = -1000, enAz = 1000;
  for (int i = 0; i < 4; i++) {
    fark[i] = 0;
    for (int e = 0; e < 3; e++) fark[i] += MIKS[i][e] * istek[e];
    enCok = max(enCok, fark[i]);
    enAz = min(enAz, fark[i]);
  }

  // Doyma: motor 255'in üstüne çıkamaz, BOSTA'nın altına inemez. Farkı koru, toplu gazdan vazgeç.
  float olcek = 1, taban = gaz;
  if (enCok - enAz > TAM - BOSTA) olcek = (TAM - BOSTA) / (enCok - enAz);
  if (taban + enCok * olcek > TAM) taban = TAM - enCok * olcek;       // toplu gazı düşür
  if (taban + enAz * olcek < BOSTA) taban = BOSTA - enAz * olcek;     // toplu gazı kaldır (airmode)
  bool doydu = olcek < 1 || abs(taban - gaz) > 0.5;

  int m[4];
  for (int i = 0; i < 4; i++) {
    m[i] = gaz < 5 ? 0 : taban + fark[i] * olcek;                     // gaz kapalıyken motorlar durur
    analogWrite(MOTOR[i], m[i]);
  }
  digitalWrite(DOYMA_LED, doydu && gaz >= 5);

  if (millis() - sonYazi >= 200) {
    sonYazi = millis();
    for (int i = 0; i < 4; i++) { Serial.print("M"); Serial.print(i + 1); Serial.print(":"); Serial.print(m[i]); Serial.print(" "); }
    Serial.print("gaz:"); Serial.print(gaz);
    Serial.print(" taban:"); Serial.println(taban, 0);
  }
  delay(20);
}
`;

function mixer() {
  const k = board(MX_CODE);
  // LED'ler drone'un üstten görünüşü gibi dizilir: ön sıra uzakta, arka sıra karta yakın
  ledAt(k, '10', 'white', -8, -14, 'M4 ön sol');
  ledAt(k, '9', 'white', 4, -14, 'M1 ön sağ');
  ledAt(k, '5', 'white', -8, -9, 'M3 arka sol');
  ledAt(k, '6', 'white', 4, -9, 'M2 arka sağ');
  potAt(k, 'A0', MX.pots.gaz, -10, 10, 'Gaz');
  potAt(k, 'A1', MX.pots.yatis, -4, 10, 'Yatış');
  potAt(k, 'A2', MX.pots.yunus, 2, 10, 'Yunuslama');
  potAt(k, 'A3', MX.pots.sapma, 8, 10, 'Sapma');
  return k.c;
}

// ======================================================================================
// G3. RC alıcı kanalı: darbe ölçümü ve failsafe (21.5)
/** Verici kart gerçek bir alıcının kanal ucunu taklit eder; kablo bir anahtardan geçer (sinyal kesme). */
export const RC = { min: 1000, max: 2000, kare: 20310, n: 16, kayip: 500, dipGaz: 1050, pot: 0 };
RC.us = (pos) => 1000 + (adcOf(pos) * 1000) / 1023;
RC.gaz = (us) => (us < RC.dipGaz ? 0 : Math.min(100, (us - 1000) / 10)); // %

export const RC_TX = `// ALICI TAKLİDİ: gerçek bir RC alıcının tek kanalı gibi darbe üretir.
// Çubuk (pot) 1000-2000 us'lik darbe genişliğine çevrilir; darbe yaklaşık 20 ms'de bir yinelenir.
const int KANAL = 3, CUBUK = A0;
const unsigned long KARE = ${RC.kare};       // us: iki darbenin başlangıcı arası
unsigned long basla = 0;

void setup() {
  pinMode(KANAL, OUTPUT);
}

void loop() {
  int us = 1000 + analogRead(CUBUK) * 1000L / 1023;
  while (micros() - basla < KARE) { }  // sıradaki kareyi bekle
  basla = micros();
  digitalWrite(KANAL, HIGH);
  delayMicroseconds(us);
  digitalWrite(KANAL, LOW);
}
`;

export const RC_CODE = `// UÇUŞ KARTI TARAFI: kanal darbesini kesmeyle ölç, gaza çevir; sinyal susarsa motoru durdur.
// Darbe 1000 us = çubuk dipte, 2000 us = çubuk tepede. Kanal ucu D2 (kesme 0).
// Döngüde delay() yok: bekleyen program darbenin kenarını geç görür.
const int KANAL = 2, SINYAL_LED = 4, MOTOR = 5, ALARM_LED = 6, BUZZER = 8;
const unsigned long KAYIP = ${RC.kayip};          // ms: bu kadar darbesiz kalırsa failsafe
const int N = ${RC.n};                            // ortalaması alınan darbe sayısı (gerçek kartta 1-4 yeter)
enum Durum { KILITLI, UCUS, FAILSAFE };
Durum durum = KILITLI;

volatile unsigned long yukselis = 0, genislik = 0;
volatile bool yeni = false;
int son[N];
int sira = 0, dolu = 0;
unsigned long sonDarbe = 0, sonYazi = 0;

void kenar() {                              // D2'nin her değişiminde çalışır
  if (digitalRead(KANAL) == HIGH) yukselis = micros();
  else { genislik = micros() - yukselis; yeni = true; }
}

int ortalama() {
  long top = 0;
  for (int i = 0; i < dolu; i++) top += son[i];
  return dolu ? top / dolu : 0;
}

void setup() {
  Serial.begin(115200);
  pinMode(KANAL, INPUT);
  pinMode(SINYAL_LED, OUTPUT); pinMode(MOTOR, OUTPUT); pinMode(ALARM_LED, OUTPUT);
  attachInterrupt(digitalPinToInterrupt(KANAL), kenar, CHANGE);
}

void loop() {
  if (yeni) {
    noInterrupts();                         // 4 baytlık sayı okunurken kesme araya girmesin
    unsigned long g = genislik;
    yeni = false;
    interrupts();
    if (g >= 900 && g <= 2100) {            // aralık dışı darbe parazittir, sayma
      son[sira] = g;
      sira = (sira + 1) % N;
      if (dolu < N) dolu++;
      sonDarbe = millis();
    }
  }
  bool sinyal = dolu > 0 && millis() - sonDarbe < KAYIP;
  int us = ortalama();
  int gaz = us < ${RC.dipGaz} ? 0 : constrain((us - 1000) / 10, 0, 100);   // %; dipteki küçük oynamalar sıfır sayılır

  if (!sinyal && durum == UCUS) {               // 1) sinyal kesildi: önce motoru durdur
    durum = FAILSAFE;
    dolu = 0; sira = 0;                         // eski darbeleri unut
    Serial.println("FAILSAFE: sinyal yok, gaz kesildi");
  }
  else if (sinyal && dolu == N && gaz == 0 && durum != UCUS) {   // 2) sinyal var ve çubuk dipte: kilidi aç
    durum = UCUS;
    Serial.println("Hazir: gaz acilabilir");
  }

  analogWrite(MOTOR, durum == UCUS ? gaz * 255L / 100 : 0);
  digitalWrite(SINYAL_LED, sinyal);
  digitalWrite(ALARM_LED, durum == FAILSAFE);
  if (durum == FAILSAFE) tone(BUZZER, 2000); else noTone(BUZZER);

  if (millis() - sonYazi >= 100) {
    sonYazi = millis();
    Serial.print("us:"); Serial.print(us);
    Serial.print(" gaz:"); Serial.print(gaz);
    Serial.print(" durum:"); Serial.println(durum);   // 0 kilitli, 1 uçuş, 2 failsafe
  }
}
`;

function rcFailsafe() {
  const k = board(RC_TX);
  const { c, add, W, b: tx } = k;
  tx.label = 'Alıcı taklidi';
  const fc = add('uno', { code: RC_CODE }, { x: 26, z: 0 });
  fc.label = 'Uçuş kartı';
  const pot = potAt(k, 'A0', RC.pot, -4, 10, 'Gaz çubuğu');
  pot.props.style = 'rotary';
  const sw = add('switch', { closed: true }, { x: 13, z: -9 });
  sw.label = 'Sinyal kablosu';
  const rd = add('resistor', { resistance: 10000 }, { x: 18, z: -13 });
  W(tx, '3', sw, 0, 'yellow');
  W(sw, 1, fc, '2', 'yellow');
  W(fc, '2', rd, 0, 'yellow');
  W(rd, 1, fc, 'GND', 'black');
  W(tx, 'GND', fc, 'GND', 'black');
  ledAt(k, '4', 'green', 24, 10, 'Sinyal var', fc);
  ledAt(k, '5', 'white', 31, 10, 'Motor gazı', fc);
  ledAt(k, '6', 'red', 38, 10, 'Failsafe', fc);
  const bz = add('buzzer', {}, { x: 38, z: -9 });
  W(fc, '8', bz, '+', 'orange');
  W(bz, '−', fc, 'GND', 'black');
  return c;
}

// ======================================================================================
// G4. Eve dönüş oku: GPS ile uzaklık ve kerteriz, pusulayla bağıl yön (21.6)
/** Ev noktası (kodda), GPS modülünün başlangıç konumu, pusulanın okuduğu manyetik yön */
export const RTH = { ev: [39.928, 32.86], gps: [39.9208, 32.8541], pusula: 80, sapma: 6, varis: 5, R: 6371000 };
/** Haversine uzaklığı (m) ve ilk kerteriz (°, kuzeyden saat yönünde): kodun kullandığı formüller */
RTH.uzak = ([e1, b1], [e2, b2] = RTH.ev) => {
  const [de, db] = [(e2 - e1) / DEG, (b2 - b1) / DEG];
  const a = Math.sin(de / 2) ** 2 + Math.cos(e1 / DEG) * Math.cos(e2 / DEG) * Math.sin(db / 2) ** 2;
  return RTH.R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};
RTH.kerteriz = ([e1, b1], [e2, b2] = RTH.ev) => {
  const db = (b2 - b1) / DEG;
  const y = Math.sin(db) * Math.cos(e2 / DEG);
  const x = Math.cos(e1 / DEG) * Math.sin(e2 / DEG) - Math.sin(e1 / DEG) * Math.cos(e2 / DEG) * Math.cos(db);
  return (Math.atan2(y, x) * DEG + 360) % 360;
};
/** Açıyı −180 … +180 aralığına sarar */
export const sar180 = (a) => a - 360 * Math.ceil((a - 180) / 360);
RTH.bagil = (konum, pusula) => sar180(RTH.kerteriz(konum) - (pusula + RTH.sapma));

export const RTH_CODE = `// Eve dönüş oku: GPS "ev nerede" sorusunu, pusula "burnum nerede" sorusunu yanıtlar.
//   bağıl yön = eve kerteriz - burun yönü     (+ sağda, - solda, 0 tam önde)
// NEO-6M: TX -> 4 (modülün RX ucu boş). QMC5883L ve LCD: SDA -> A4, SCL -> A5. Servo -> 9. Buton -> 2.
// Butona basınca bulunduğun nokta yeni ev olur (uçuş kartları bunu motorlar açılırken yapar).
#include <SoftwareSerial.h>
#include <TinyGPSPlus.h>
#include <Wire.h>
#include <QMC5883LCompass.h>
#include <LiquidCrystal_I2C.h>
#include <Servo.h>

SoftwareSerial gpsSeri(4, 3);
TinyGPSPlus gps;
QMC5883LCompass pusula;
LiquidCrystal_I2C lcd(0x27, 16, 2);
Servo ok;
const int BUTON = 2;
const float SAPMA = ${cf(RTH.sapma)};                 // manyetik sapma: Ankara'da yaklaşık ${RTH.sapma} derece doğu
const float VARIS = ${cf(RTH.varis)};                 // m: bu yarıçapın içi "ev" sayılır
double evEnlem = ${RTH.ev[0].toFixed(4)}, evBoylam = ${RTH.ev[1].toFixed(4)};
const char* yonler[8] = {"K", "KD", "D", "GD", "G", "GB", "B", "KB"};
unsigned long sonEkran = 0;

double uzaklik(double e1, double b1, double e2, double b2) {     // m, haversine
  double de = radians(e2 - e1), db = radians(b2 - b1);
  double a = sq(sin(de / 2)) + cos(radians(e1)) * cos(radians(e2)) * sq(sin(db / 2));
  return ${RTH.R}.0 * 2 * atan2(sqrt(a), sqrt(1 - a));
}

double kerteriz(double e1, double b1, double e2, double b2) {    // derece, kuzeyden saat yönünde
  double db = radians(b2 - b1);
  double y = sin(db) * cos(radians(e2));
  double x = cos(radians(e1)) * sin(radians(e2)) - sin(radians(e1)) * cos(radians(e2)) * cos(db);
  double k = degrees(atan2(y, x));
  return k < 0 ? k + 360 : k;
}

float sar180(float a) {                                          // -180 ... +180
  while (a > 180) a -= 360;
  while (a <= -180) a += 360;
  return a;
}

void setup() {
  Serial.begin(115200);
  gpsSeri.begin(9600);
  Wire.begin();
  pusula.init();
  lcd.init(); lcd.backlight();
  lcd.print("Uydu bekleniyor");
  pinMode(BUTON, INPUT_PULLUP);
  ok.attach(9);
}

void loop() {
  while (gpsSeri.available() > 0) gps.encode(gpsSeri.read());
  if (!gps.location.isValid()) return;                           // konum yoksa yön de yok
  double enlem = gps.location.lat(), boylam = gps.location.lng();

  if (digitalRead(BUTON) == LOW && gps.satellites.value() >= 6) {  // az uydu: konum güvenilmez
    evEnlem = enlem; evBoylam = boylam;
  }

  if (millis() - sonEkran < 200) return;
  sonEkran = millis();
  pusula.read();
  float burun = pusula.getAzimuth() + SAPMA;                     // gerçek kuzeye göre
  double d = uzaklik(enlem, boylam, evEnlem, evBoylam);
  float k = kerteriz(enlem, boylam, evEnlem, evBoylam);
  float bagil = sar180(k - burun);
  ok.write(90 - constrain(bagil, -90, 90));                      // arkadaki ev için ok sonuna dayanır

  lcd.setCursor(0, 0);
  lcd.print("Ev "); lcd.print(d, 0); lcd.print(" m "); lcd.print(yonler[(int)((k + 22.5) / 45) % 8]); lcd.print("      ");
  lcd.setCursor(0, 1);
  if (d < VARIS) lcd.print("EVDESIN         ");
  else if (abs(bagil) < 10) lcd.print("DUZ GIT         ");
  else {
    lcd.print(bagil > 0 ? "SAGA DON " : "SOLA DON ");
    lcd.print(abs(bagil), 0); lcd.print("     ");
  }
  Serial.print("uzaklik:"); Serial.print(d, 1);
  Serial.print(" kerteriz:"); Serial.print(k, 1);
  Serial.print(" bagil:"); Serial.println(bagil, 1);
}
`;

function returnHome() {
  const k = board(RTH_CODE);
  const { c, add, W, b } = k;
  const g = add('neo6m', { lat: RTH.gps[0], lon: RTH.gps[1] }, { x: -8, z: -10 });
  g.label = 'GPS';
  W(b, '5V', g, 'VCC', 'red');
  W(b, 'GND', g, 'GND', 'black');
  W(b, '4', g, 'TX', 'green');
  i2cAt(k, 'qmc5883', -6, 10, { heading: RTH.pusula }, '3V3').label = 'Pusula';
  i2cAt(k, 'lcd', 4, 11).label = 'Ekran';
  servoAt(k, '9', 4, -10, 'Ev oku');
  const bt = add('button', {}, { x: 12, z: -7 });
  bt.label = 'Evi kaydet';
  W(b, '2', bt, 0, 'white');
  W(bt, 1, b, 'GND', 'black');
  return c;
}

// ======================================================================================
// G5. Burun yönü: manyetik sapma ve en kısa dönüş (21.12)
export const HDG = { sapma: 6, tol: 4, pusula: 350, pot: 6 };
HDG.hedef = (pos) => (adcOf(pos) * 359) / 1023;
HDG.gercek = (m) => (((m + HDG.sapma) % 360) + 360) % 360;
HDG.ham = (pos, m) => HDG.hedef(pos) - HDG.gercek(m);
HDG.hata = (pos, m) => sar180(HDG.ham(pos, m));

export const HDG_CODE = `// Burun yönü tutma: pusula manyetik kuzeyi ölçer, harita gerçek kuzeyi kullanır.
//   gerçek yön = pusula + manyetik sapma (doğu +)       hata = hedef - gerçek yön, -180 ... +180 aralığına sarılı
// QMC5883L: SDA -> A4, SCL -> A5, VCC -> 3,3 V. Hedef yön potu -> A0.
// LED: 5 sola dön, 6 yönde, 7 sağa dön.
#include <Wire.h>
#include <QMC5883LCompass.h>

QMC5883LCompass pusula;
const int SOLA = 5, YONDE = 6, SAGA = 7;
const float SAPMA = ${cf(HDG.sapma)};        // derece; Ankara'da yaklaşık ${HDG.sapma} doğu. Bulunduğun yer için tablodan bak
const float TOLERANS = ${cf(HDG.tol)};     // derece: bu kadar yakınsa düzeltme yapma

float sar360(float a) {             // 0 ... 360
  while (a < 0) a += 360;
  while (a >= 360) a -= 360;
  return a;
}

float sar180(float a) {             // -180 ... +180
  while (a > 180) a -= 360;
  while (a <= -180) a += 360;
  return a;
}

void setup() {
  Serial.begin(115200);
  Wire.begin();
  pusula.init();
  pinMode(SOLA, OUTPUT); pinMode(YONDE, OUTPUT); pinMode(SAGA, OUTPUT);
}

void loop() {
  pusula.read();
  float manyetik = pusula.getAzimuth();
  float gercek = sar360(manyetik + SAPMA);
  float hedef = analogRead(A0) * 359.0 / 1023;

  float ham = hedef - gercek;       // 350'den 20'ye: -330 (uzun yol)
  float hata = sar180(ham);         // 350'den 20'ye: +30  (kısa yol)

  digitalWrite(SOLA, hata < -TOLERANS);
  digitalWrite(SAGA, hata > TOLERANS);
  digitalWrite(YONDE, abs(hata) <= TOLERANS);

  Serial.print("pusula:"); Serial.print(manyetik, 0);
  Serial.print(" gercek:"); Serial.print(gercek, 0);
  Serial.print(" hedef:"); Serial.print(hedef, 0);
  Serial.print(" ham:"); Serial.print(ham, 0);
  Serial.print(" hata:"); Serial.println(hata, 1);
  delay(200);
}
`;

function headingHold() {
  const k = board(HDG_CODE);
  i2cAt(k, 'qmc5883', 4, 10, { heading: HDG.pusula }, '3V3').label = 'Pusula';
  const p = potAt(k, 'A0', HDG.pot, -6, 10, 'Hedef yön');
  p.props.style = 'rotary';
  ledAt(k, '5', 'yellow', -9, -9, 'Sola dön');
  ledAt(k, '6', 'green', -2, -9, 'Yönde');
  ledAt(k, '7', 'blue', 5, -9, 'Sağa dön');
  return k.c;
}

//PARCA-6

export const PROJECTS = [
  { group: GDR, name: 'Tümler filtre: jiroskop ile ivmeölçeri birleştir (MPU6050)', build: complementary },
  { group: GDR, name: 'Motor mikseri: gaz, yatış, yunuslama ve sapmadan dört motora', build: mixer },
  { group: GDR, name: 'RC alıcı kanalı okuma ve failsafe (1000–2000 µs)', build: rcFailsafe },
  { group: GDR, name: 'Eve dönüş oku: GPS uzaklığı ve pusulaya göre yön', build: returnHome },
  { group: GDR, name: 'Pusula ile burun yönü: sapma düzeltmesi ve en kısa dönüş', build: headingHold },
];
