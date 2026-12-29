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
unsigned long onceki, pencere;

void setup() {
  Serial.begin(115200);
  Wire.begin();
  if (mpu.begin() != 0) { Serial.println("MPU6050 yok!"); while (1); }
  mpu.calcOffsets();                        // sensör düz ve hareketsizken sıfırla
  gosterge.attach(9);
  onceki = micros();
  pencere = millis();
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
  if (millis() - pencere >= ${CF.T * 1000}) {          // ${CF.T} s'de (bir sallanma turunda) bir hata özeti
    Serial.print("RMS hata: ivme="); Serial.print(sqrt(topI / say), 2);
    Serial.print(" jiro="); Serial.print(sqrt(topJ / say), 2);
    Serial.print(" tumler="); Serial.println(sqrt(topA / say), 2);
    topI = topJ = topA = 0;
    say = 0;
    pencere = millis();
  }
  delay(${CF.ms});
}
`;

function complementary() {
  const k = board(CF_CODE);
  i2cAt(k, 'mpu6050', -4, 10);
  servoAt(k, '9', 8, 13, 'Süzülmüş açı');
  return k.c;
}

// ======================================================================================
// G2. Motor mikseri (21.4). Motor numaraları dersteki gibi: M1 ön sağ, M2 arka sağ, M3 arka sol, M4 ön sol.
export const MX = {
  tam: 255,
  bosta: 13, // ≈ %5 rölanti
  etki: 64, // çubuğun en çok ekleyeceği PWM (≈ %25)
  pots: { gaz: 50, yatis: 75, yunus: 50, sapma: 50 },
  // satır: motor; sütun: yatış (+ sağa), yunuslama (+ ileri), sapma (+ sağa)
  M: [
    [-1, -1, 1],
    [-1, 1, -1],
    [1, 1, 1],
    [1, -1, -1],
  ],
};
const stick = (pos) => {
  const x = (adcOf(pos) - 512) / 512;
  return Math.abs(x) < 0.02 ? 0 : x;
};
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
  return { gaz: g, taban, k, d, m: d.map((x) => Math.round(taban + x * k)) };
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

float cubuk(int pin) {                          // -1 ... +1
  float x = (analogRead(pin) - 512) / 512.0;
  return abs(x) < 0.02 ? 0 : x;                 // ölü bölge: ortadaki küçük kaçıklık sıfır sayılır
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
    m[i] = gaz < 5 ? 0 : round(taban + fark[i] * olcek);              // gaz kapalıyken motorlar durur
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
  // Uçuş kartı ilk parçadır: kod rehberi ve deneyler ilk kartın kodunu kullanır
  const k = board(RC_CODE);
  const { c, add, W, b: fc } = k;
  fc.label = 'Uçuş kartı';
  fc.pos = { x: 26, z: 0 };
  const tx = add('uno', { code: RC_TX }, { x: 0, z: 0 });
  tx.label = 'Alıcı taklidi';
  const pot = potAt(k, 'A0', RC.pot, -4, 10, 'Gaz çubuğu', tx);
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
unsigned long sonEkran = 0, sonKonum = 0;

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
  pinMode(BUTON, INPUT_PULLUP);
  ok.attach(9);
}

void loop() {
  while (gpsSeri.available() > 0) gps.encode(gpsSeri.read());
  if (gps.location.isUpdated()) sonKonum = millis();
  if (!gps.location.isValid() || millis() - sonKonum > 3000) {   // konum yok ya da eskidi: ok gösterme
    if (millis() - sonEkran >= 500) {
      sonEkran = millis();
      lcd.setCursor(0, 0); lcd.print("KONUM YOK       ");
      lcd.setCursor(0, 1); lcd.print("uydu bekleniyor ");
      ok.write(90);
      Serial.println("konum yok");
    }
    return;
  }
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
  i2cAt(k, 'lcd', 4, 13.5).label = 'Ekran';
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

// ======================================================================================
// G6. İrtifa kestirimi: iki durumlu gözlemci (21.5: irtifa tut modunun altındaki kestirim)
/** Potla verilen hedefe giden sanal drone; barometreye ±gurultu m, ivmeye sabit sapma eklenir. L1, L2: gözlemci kazançları. */
export const ALT = { hMax: 20, L1: 1.4, L2: 1.0, sapma: 0.15, gurultu: 0.6, ms: 20, T: 10, pot: 50, kp: 1.0, kd: 1.8, aMax: 2 };
ALT.hedef = (pos) => (adcOf(pos) * ALT.hMax) / 1023;
ALT.wn = Math.sqrt(ALT.L2);
ALT.zeta = ALT.L1 / (2 * ALT.wn);
ALT.kayma = (t) => 0.5 * ALT.sapma * t * t; // m (yalnız ivme integrali)
ALT.eh = ALT.sapma / ALT.L2; // m (sapmanın kestirimde bıraktığı hata)
ALT.ev = (ALT.L1 * ALT.sapma) / ALT.L2; // m/s
ALT.rmsBaro = ALT.gurultu / Math.sqrt(3);
/** Beyaz gürültünün gözlemci çıkışındaki payı: σ²·dt·(L1² + L2)/(2·L1) */
ALT.nh = ALT.rmsBaro * Math.sqrt((ALT.ms / 1000) * ((ALT.L1 ** 2 + ALT.L2) / (2 * ALT.L1)));
/** Basıncın kendi yavaş dalgası (simülatörde 2 Pa, 2 rad/s; 1 m ≈ 12 Pa): ivmeölçer bunu görmez, kestirim geç izler */
ALT.dalga = { m: 2 / 12, w: 2 };
ALT.dalga.rms = (ALT.dalga.m / Math.SQRT2) * (ALT.dalga.w ** 2 / Math.hypot(ALT.L2 - ALT.dalga.w ** 2, ALT.L1 * ALT.dalga.w));
ALT.rms = Math.hypot(ALT.eh, ALT.nh, ALT.dalga.rms);

export const ALT_CODE = `// İrtifa kestirimi: barometre gürültülü ama kaymaz, ivme pürüzsüzdür ama integrali kayar.
// Gözlemci iki sayı tutar: irtifa h ve dikey hız v. İvmeyle ilerler, barometre farkıyla düzelir:
//   h += (v + L1 * e) * dt        v += (a + L2 * e) * dt        e = barometre - h
// SANAL = true iken drone'un tırmanışını kod üretir (hedef irtifa potta), sensörlere gürültü ve sapma ekler.
// Gerçek kartta SANAL = false yap, devreyi elinle kaldırıp indir.
// BMP280 (3,3 V) ve MPU6050 (5 V) aynı hatta: SDA -> A4, SCL -> A5. Servo -> 9: 0-${ALT.hMax} m göstergesi.
#include <Wire.h>
#include <Adafruit_BMP280.h>
#include <MPU6050_light.h>
#include <Servo.h>

Adafruit_BMP280 bmp;
MPU6050 mpu(Wire);
Servo gosterge;
const bool SANAL = true;
const int TIRMANIS = 5, ALCALIS = 6;
const float L1 = ${cf(ALT.L1)}, L2 = ${cf(ALT.L2)};           // gözlemci kazançları (1/s, 1/s2)
const float GURULTU = ${ALT.gurultu};                 // m: pervane rüzgârının barometreye etkisi
const float SAPMA = ${ALT.sapma};                  // m/s2: ivmeölçerin sıfır hatası
float p0 = 1013.25;                        // kalkıştaki basınç (hPa)
float gh = 0, gv = 0;                      // sanal drone'un gerçek irtifası ve hızı
float h = 0, v = 0;                        // gözlemcinin kestirimi
float hIvme = 0, vIvme = 0;                // yalnız ivmeyle hesap (karşılaştırma için)
float topB = 0, topK = 0;
int say = 0;
unsigned long onceki, pencere;

void setup() {
  Serial.begin(115200);
  Wire.begin();
  if (!bmp.begin(0x76)) { Serial.println("BMP280 yok!"); while (1); }
  if (mpu.begin() != 0) { Serial.println("MPU6050 yok!"); while (1); }
  mpu.calcOffsets();
  float top = 0;
  for (int i = 0; i < 20; i++) { top += bmp.readPressure() / 100.0; delay(20); }
  p0 = top / 20;                           // bulunduğun yer 0 m
  pinMode(TIRMANIS, OUTPUT); pinMode(ALCALIS, OUTPUT);
  gosterge.attach(9);
  onceki = micros();
  pencere = millis();
}

void loop() {
  unsigned long simdi = micros();
  float dt = (simdi - onceki) / 1000000.0;
  onceki = simdi;

  float baro = 44330.0 * (1 - pow(bmp.readPressure() / 100.0 / p0, 0.1903));
  mpu.update();
  float a = (mpu.getAccZ() - 1.0) * 9.81;  // yerçekimi çıkarılmış dikey ivme (m/s2)
  float gercek = baro;
  if (SANAL) {
    float hedef = analogRead(A0) * ${cf(ALT.hMax)} / 1023;
    float ga = constrain(${cf(ALT.kp)} * (hedef - gh) - ${cf(ALT.kd)} * gv, -${ALT.aMax}, ${ALT.aMax});
    gv += ga * dt; gh += gv * dt;
    gercek = baro + gh;
    baro = gercek + random(-100, 101) / 100.0 * GURULTU;
    a += ga + SAPMA;
  }

  vIvme += a * dt; hIvme += vIvme * dt;    // yalnız ivme: iki kez toplanan sapma büyür
  float e = baro - h;                      // barometre kestirimden ne kadar farklı?
  h += (v + L1 * e) * dt;
  v += (a + L2 * e) * dt;

  gosterge.write(constrain(h * 180 / ${cf(ALT.hMax)}, 0, 180));
  digitalWrite(TIRMANIS, v > 0.4);
  digitalWrite(ALCALIS, v < -0.4);

  topB += sq(baro - gercek); topK += sq(h - gercek);
  say++;
  if (say % 5 == 0) {
    Serial.print("gercek:"); Serial.print(gercek, 2);
    Serial.print(" baro:"); Serial.print(baro, 2);
    Serial.print(" ivme:"); Serial.print(hIvme, 2);
    Serial.print(" kestirim:"); Serial.print(h, 2);
    Serial.print(" hiz:"); Serial.println(v, 2);
  }
  if (millis() - pencere >= ${ALT.T * 1000}) {        // ${ALT.T} s'de bir hata özeti
    Serial.print("Hata (m): baro="); Serial.print(sqrt(topB / say), 2);
    Serial.print(" ivme="); Serial.print(abs(hIvme - gercek), 2);
    Serial.print(" kestirim="); Serial.println(sqrt(topK / say), 2);
    topB = topK = 0;
    say = 0;
    pencere = millis();
    hIvme = gercek; vIvme = gv;            // çizim ölçeği bozulmasın diye doğru değerden yeniden başlat
  }
  delay(${ALT.ms});
}
`;

function altitude() {
  const k = board(ALT_CODE);
  i2cAt(k, 'bmp280', -9, 10, {}, '3V3').label = 'Barometre';
  i2cAt(k, 'mpu6050', 0, 10).label = 'İvmeölçer';
  potAt(k, 'A0', ALT.pot, 8, 10, 'Hedef irtifa');
  servoAt(k, '9', 9, -9, 'İrtifa göstergesi');
  ledAt(k, '5', 'green', -9, -9, 'Tırmanıyor');
  ledAt(k, '6', 'red', -1, -9, 'Alçalıyor');
  return k.c;
}

// ======================================================================================
// G7. nRF24 kumanda ve telemetri (21.5: silahlanma, failsafe)
export const RF = { ms: 40, kayip: 500, telMs: 500, r1: 10000, pil: 3.7, dusuk: 3.5, pots: { gaz: 0, yon: 50 } };
/** Telemetriye yazılan pil gerilimi (V): 10 bit ADC, iki basamağa kesilir */
RF.olculen = (v) => Math.trunc((Math.round((v / 5) * 1023) * 500) / 1023) / 100;
RF.servo = (pos) => Math.trunc((adcOf(pos) * 180) / 1023);
RF.gaz = (pos) => Math.trunc((adcOf(pos) * 100) / 1023);

export const RF_TX = `// KUMANDA: iki pot ve ARM anahtarını ${RF.ms} ms'de bir drone'a yollar, arada drone'un pil gerilimini dinler.
// nRF24L01: CE -> 9, CSN -> 10, SCK -> 13, MOSI -> 11, MISO -> 12, VCC -> 3,3 V
// Gaz potu -> A0, yön potu -> A1, ARM anahtarı -> 2 (GND'ye çeker)
// Bağlantı LED'i -> 5: sürekli yanar = bağlı, yanıp söner = pil düşük, sönük = bağlantı yok
#include <SPI.h>
#include <nRF24L01.h>
#include <RF24.h>

RF24 radio(9, 10);
const byte DRONE[6] = "DRN01", KUMANDA[6] = "KMD01";   // iki yönün adresi ayrı
const int ARM = 2, BAGLANTI = 5;
const float PIL_SINIR = ${RF.dusuk};           // V: 1S LiPo için iniş zamanı
// Paket tek bir 32 bitlik sayıdır:  | sıra (8 bit) | yön (8 bit) | arm (1 bit) | gaz % (7 bit) |
unsigned long paket = 0;
unsigned long tel = 0;                 // dönen: | bağlantı % (8) | silahlı (1) | pil V x 100 (15) |
byte sira = 0;                         // her pakette 1 artar, 255'ten sonra 0
float pil = 0;
unsigned long sonTel = 0;

void setup() {
  Serial.begin(115200);
  pinMode(ARM, INPUT_PULLUP);
  pinMode(BAGLANTI, OUTPUT);
  radio.begin();
  radio.setPALevel(RF24_PA_MIN);       // masada düşük güç yeter, 3,3 V hattı zorlanmaz
  radio.openWritingPipe(DRONE);
  radio.openReadingPipe(1, KUMANDA);
  radio.startListening();
}

void loop() {
  unsigned long gaz = map(analogRead(A0), 0, 1023, 0, 100);
  unsigned long yon = map(analogRead(A1), 0, 1023, 0, 180);
  unsigned long arm = digitalRead(ARM) == LOW;
  paket = ((unsigned long)sira << 16) | (yon << 8) | (arm << 7) | gaz;
  sira++;
  radio.stopListening();               // yayın için dinlemeyi bırak
  radio.write(&paket, sizeof(paket));
  radio.startListening();              // hemen yeniden dinle

  if (radio.available()) {
    radio.read(&tel, sizeof(tel));
    sonTel = millis();
    pil = (tel & 0x7FFF) / 100.0;
    Serial.print("pil:"); Serial.print(pil, 2);
    Serial.print(" silahli:"); Serial.print((tel >> 15) & 1);
    Serial.print(" baglanti:"); Serial.println(tel >> 16);
  }
  bool bagli = sonTel > 0 && millis() - sonTel < 1500;
  bool sonuk = pil < PIL_SINIR && (millis() / 250) % 2;    // düşük pilde saniyede 2 kez yanıp sön
  digitalWrite(BAGLANTI, bagli && !sonuk);
  delay(${RF.ms});
}
`;

export const RF_RX = `// DRONE: kumanda paketini uygular; paketler kesilirse gazı keser. Yarım saniyede bir pil gerilimini yollar.
// nRF24L01: CE -> 9, CSN -> 10, SCK -> 13, MOSI -> 11, MISO -> 12, VCC -> 3,3 V
// Servo -> 3, motor LED'i -> 5 (PWM), failsafe LED'i -> 4, 1S LiPo'nun + ucu 10k üzerinden -> A0
#include <SPI.h>
#include <nRF24L01.h>
#include <RF24.h>
#include <Servo.h>

RF24 radio(9, 10);
Servo dumen;
const byte DRONE[6] = "DRN01", KUMANDA[6] = "KMD01";
const int MOTOR = 5, SERVO = 3, ALARM = 4;
const unsigned long KAYIP = ${RF.kayip};       // ms
unsigned long paket = 0, tel = 0;
int gaz = 0, yon = 90;
bool silahli = false, oncekiArm = true;   // açılışta anahtar arm konumundaysa önce çıkarılması gerekir
bool kayip = true;
byte beklenen = 0;
int gelen = 0, atlanan = 0;               // bağlantı kalitesi için
unsigned long sonPaket = 0, sonTel = 0;

void setup() {
  Serial.begin(115200);
  pinMode(MOTOR, OUTPUT); pinMode(ALARM, OUTPUT);
  dumen.attach(SERVO);
  radio.begin();
  radio.setPALevel(RF24_PA_MIN);
  radio.openWritingPipe(KUMANDA);
  radio.openReadingPipe(1, DRONE);
  radio.startListening();
}

void loop() {
  if (radio.available()) {
    radio.read(&paket, sizeof(paket));
    sonPaket = millis();
    gaz = paket & 0x7F;                   // alt 7 bit
    bool arm = (paket >> 7) & 1;
    yon = (paket >> 8) & 0xFF;
    byte sira = paket >> 16;

    if (kayip) { kayip = false; beklenen = sira; Serial.println("Baglandi"); }
    byte bosluk = sira - beklenen;        // arada kaç paket kayboldu?
    atlanan += bosluk;
    gelen++;
    beklenen = sira + 1;

    if (!arm) silahli = false;
    else if (!oncekiArm && gaz < 5) silahli = true;   // yalnız gaz dipteyken ve anahtar yeni çevrilince
    oncekiArm = arm;
  }
  if (!kayip && millis() - sonPaket > KAYIP) {
    kayip = true;
    silahli = false;                    // yeniden bağlanınca motor kendiliğinden dönmesin
    oncekiArm = true;
    Serial.println("FAILSAFE: paket yok, motor durdu");
  }

  analogWrite(MOTOR, silahli ? gaz * 255L / 100 : 0);
  dumen.write(kayip ? 90 : yon);
  digitalWrite(ALARM, kayip);

  if (millis() - sonTel >= ${RF.telMs}) {
    sonTel = millis();
    unsigned long pil = analogRead(A0) * 500.0 / 1023;   // V x 100; 1S pil en çok 4,2 V, bölücü gerekmez
    unsigned long kalite = gelen ? 100L * gelen / (gelen + atlanan) : 0;
    tel = (kalite << 16) | ((unsigned long)silahli << 15) | pil;
    gelen = atlanan = 0;
    radio.stopListening();
    radio.write(&tel, sizeof(tel));
    radio.startListening();
  }
  delay(5);
}
`;

function rfLink() {
  const k = board(RF_TX);
  const { c, add, W, b: tx } = k;
  tx.label = 'Kumanda';
  const rx = add('uno', { code: RF_RX }, { x: 28, z: 0 });
  rx.label = 'Drone';
  const NRF = [
    ['9', 'CE', 'white'],
    ['10', 'CSN', 'yellow'],
    ['13', 'SCK', 'orange'],
    ['11', 'MOSI', 'blue'],
    ['12', 'MISO', 'green'],
    ['3V3', 'VCC', 'red'],
    ['GND', 'GND', 'black'],
  ];
  const r1 = add('nrf24', {}, { x: 0, z: -11 });
  const r2 = add('nrf24', {}, { x: 28, z: -11 });
  r1.label = 'Telsiz (kumanda)';
  r2.label = 'Telsiz (drone)';
  for (const [p, n, col] of NRF) {
    W(tx, p, r1, n, col);
    W(rx, p, r2, n, col);
  }
  potAt(k, 'A0', RF.pots.gaz, -10, 10, 'Gaz', tx);
  potAt(k, 'A1', RF.pots.yon, -4, 10, 'Yön', tx);
  const sw = add('switch', { closed: false }, { x: 2, z: 11 });
  sw.label = 'ARM';
  W(tx, '2', sw, 0, 'white');
  W(sw, 1, tx, 'GND', 'black');
  ledAt(k, '5', 'green', -10, -9, 'Bağlantı', tx);
  ledAt(k, '5', 'white', 18, 10, 'Motor gazı', rx);
  ledAt(k, '4', 'red', 18, 15, 'Failsafe', rx);
  servoAt(k, '3', 26, 13, 'Dümen', rx);
  const bat = add('lipo', { voltage: RF.pil }, { x: 41, z: 14 });
  bat.label = 'Uçuş pili (1S)';
  const ra = add('resistor', { resistance: RF.r1 }, { x: 36, z: 10 });
  W(bat, '+', ra, 0, 'red');
  W(ra, 1, rx, 'A0', 'orange');
  W(bat, '−', rx, 'GND', 'black');
  return c;
}

export const PROJECTS = [
  { group: GDR, name: 'Tümler filtre: jiroskop ile ivmeölçeri birleştir (MPU6050)', build: complementary },
  { group: GDR, name: 'Motor mikseri: gaz, yatış, yunuslama ve sapmadan dört motora', build: mixer },
  { group: GDR, name: 'RC alıcı kanalı okuma ve failsafe (1000–2000 µs)', build: rcFailsafe },
  { group: GDR, name: 'Eve dönüş oku: GPS uzaklığı ve pusulaya göre yön', build: returnHome },
  { group: GDR, name: 'Pusula ile burun yönü: sapma düzeltmesi ve en kısa dönüş', build: headingHold },
  { group: GDR, name: 'İrtifa kestirimi: barometre ve ivmeyi birleştir', build: altitude },
  { group: GDR, name: 'nRF24 kumanda ve telemetri: arm, failsafe, pil gerilimi', build: rfLink },
];

const MX_VARS = MX.mix();
const N = PROJECTS.map((p) => p.name);
/** [zorluk, ders, Türkçe açıklama, İngilizce ad, İngilizce açıklama] */
const INFO = {
  [N[0]]: [
    3,
    'l21-fuzyon',
    `İvmeölçerin açısı ±${CF.titre}° titrer, jiroskobun integrali ${fmt(CF.sapma, 1)}°/s sapmayla ${CF.T} s’de ${fmt(CF.eGyro(CF.T), 1)}° kayar. Tümler filtre (α = ${fmt(CF.alfa)}) ikisini tartarak toplar: τ ≈ ${fmt(CF.tau())} s, RMS hata ≈ ${fmt(CF.rmsFilt, 1)}°. Üç eğri seri çizicide yan yana, süzülmüş açı servoda.`,
    'Complementary filter: fuse gyro and accelerometer (MPU6050)',
    `The accelerometer angle shakes by ±${CF.titre}°, the gyro integral drifts ${fe(CF.eGyro(CF.T), 1)}° in ${CF.T} s from a ${fe(CF.sapma, 1)}°/s bias. The complementary filter (α = ${fe(CF.alfa)}) weighs and adds the two: τ ≈ ${fe(CF.tau())} s, RMS error ≈ ${fe(CF.rmsFilt, 1)}°. Three curves side by side on the serial plotter, the filtered angle on a servo.`,
  ],
  [N[1]]: [
    2,
    'l21-mikser',
    `Dört pot gaz, yatış, yunuslama ve sapma isteğini verir; X düzeni tablosu bunları dört motorun PWM’ine dağıtır (LED’ler motor gazı). Yatış potu %${MX.pots.yatis}: sol motorlar ${MX_VARS.m[2]}, sağ motorlar ${MX_VARS.m[0]}. Motor 255’i aşacaksa kod farkı korur, toplu gazı düşürür (airmode).`,
    'Motor mixer: from throttle, roll, pitch and yaw to four motors',
    `Four pots give the throttle, roll, pitch and yaw request; the X-layout table spreads them over the PWM of four motors (LEDs show motor throttle). Roll pot at ${MX.pots.yatis}%: left motors ${MX_VARS.m[2]}, right motors ${MX_VARS.m[0]}. If a motor would exceed 255 the code keeps the difference and lowers the collective throttle (airmode).`,
  ],
  [N[2]]: [
    3,
    'l21-mod',
    `İkinci Uno bir RC alıcının kanalını taklit eder: ${fmt(RC.kare / 1000, 1)} ms’de bir ${RC.min}–${RC.max} µs’lik darbe. Uçuş kartı darbeyi kesme ve micros() ile ölçer, ${RC.n} darbenin ortalamasını gaza çevirir; ${fmt(RC.kayip / 1000, 1)} s darbe gelmezse motoru durdurup alarm verir. Gaz yeniden ancak çubuk dibe çekilince açılır.`,
    'Reading an RC receiver channel with failsafe (1000–2000 µs)',
    `A second Uno imitates one channel of an RC receiver: a ${RC.min}–${RC.max} µs pulse every ${fe(RC.kare / 1000, 1)} ms. The flight board measures the pulse with an interrupt and micros() and turns the average of ${RC.n} pulses into throttle; after ${fe(RC.kayip / 1000, 1)} s without pulses it stops the motor and sounds the alarm. Throttle returns only after the stick is pulled to the bottom.`,
  ],
  [N[3]]: [
    3,
    'l21-gorev',
    `GPS eve uzaklığı ve kerterizi (haversine), pusula burnun yönünü verir; ikisinin farkı servodaki oku eve çevirir. Başlangıçta ev ${fmt(RTH.uzak(RTH.gps), 0)} m uzakta, kerteriz ${fmt(RTH.kerteriz(RTH.gps), 0)}°: burun ${RTH.pusula + RTH.sapma}°’ye bakarken ${fmt(-RTH.bagil(RTH.gps, RTH.pusula), 0)}° sola dön. Konum 3 s yenilenmezse ekran uyarır, ok ortaya döner.`,
    'Return-home arrow: GPS distance and direction relative to the nose',
    `GPS gives the distance and bearing to home (haversine), the compass gives the heading; their difference points the servo arrow at home. At the start home is ${fe(RTH.uzak(RTH.gps), 0)} m away at bearing ${fe(RTH.kerteriz(RTH.gps), 0)}°: with the nose at ${RTH.pusula + RTH.sapma}°, turn ${fe(-RTH.bagil(RTH.gps, RTH.pusula), 0)}° left. If the position is not refreshed for 3 s the screen warns and the arrow returns to the middle.`,
  ],
  [N[4]]: [
    2,
    'l21-kule',
    `Pusulaya ${HDG.sapma}° manyetik sapma eklenir, hedefle fark −180…+180° aralığına sarılır. Burun ${HDG.gercek(HDG.pusula)}°, hedef ${fmt(HDG.hedef(HDG.pot), 0)}° iken ham fark ${fmt(HDG.ham(HDG.pot, HDG.pusula), 0)}°, sarılmış hata +${fmt(HDG.hata(HDG.pot, HDG.pusula), 0)}°: mavi LED “sağa dön” der, sarı LED sola, yeşil LED yönde.`,
    'Heading with a compass: declination and the shortest turn',
    `${HDG.sapma}° of magnetic declination is added to the compass and the difference to the target is wrapped into −180…+180°. With the nose at ${HDG.gercek(HDG.pusula)}° and the target at ${fe(HDG.hedef(HDG.pot), 0)}° the raw difference is ${fe(HDG.ham(HDG.pot, HDG.pusula), 0)}°, the wrapped error +${fe(HDG.hata(HDG.pot, HDG.pusula), 0)}°: the blue LED says turn right, yellow means left, green on heading.`,
  ],
  [N[5]]: [
    3,
    'l21-mod',
    `BMP280 ±${fmt(ALT.gurultu, 1)} m gürültülüdür; ivmenin iki kez integrali ${fmt(ALT.sapma)} m/s² sapmayla ${ALT.T} s’de ${fmt(ALT.kayma(ALT.T), 1)} m kayar. İki durumlu gözlemci (irtifa, hız) ikisini birleştirir: RMS hata ≈ ${fmt(ALT.rms)} m. Hedef irtifa potta, kestirim servoda, tırmanış ve alçalış LED’lerde.`,
    'Altitude estimation: fuse barometer and acceleration',
    `The BMP280 is noisy by ±${fe(ALT.gurultu, 1)} m; double-integrating acceleration drifts ${fe(ALT.kayma(ALT.T), 1)} m in ${ALT.T} s from a ${fe(ALT.sapma)} m/s² bias. A two-state observer (altitude, speed) fuses them: RMS error ≈ ${fe(ALT.rms)} m. The target altitude is on a pot, the estimate on a servo, climb and descent on LEDs.`,
  ],
  [N[6]]: [
    3,
    'l21-mod',
    `Kumanda Uno’su gaz, yön ve arm anahtarını ${RF.ms} ms’de bir tek 32 bitlik pakette yollar. Drone Uno’su servoyu ve motoru sürer, ${fmt(RF.telMs / 1000, 1)} s’de bir 1S LiPo’nun gerilimini geri gönderir (${fmt(RF.dusuk, 1)} V altında bağlantı LED’i yanıp söner). Paket ${fmt(RF.kayip / 1000, 1)} s kesilirse motor durur ve arm düşer.`,
    'nRF24 remote and telemetry: arm, failsafe, battery voltage',
    `The remote Uno sends throttle, direction and the arm switch in a single 32-bit packet every ${RF.ms} ms. The drone Uno drives the servo and the motor and returns the voltage of a 1S LiPo every ${fe(RF.telMs / 1000, 1)} s (the link LED blinks below ${fe(RF.dusuk, 1)} V). If packets stop for ${fe(RF.kayip / 1000, 1)} s the motor stops and the drone disarms.`,
  ],
};

export const META = Object.fromEntries(Object.entries(INFO).map(([k, [lvl, lesson, desc]]) => [k, { lvl, desc, lesson }]));
/** Proje adları ve açıklamalarının İngilizcesi (i18n-extra.js'e bağlı) */
export const EN = Object.fromEntries(Object.entries(INFO).flatMap(([k, [, , desc, en, enDesc]]) => [[k, en], [desc, enDesc]]));
