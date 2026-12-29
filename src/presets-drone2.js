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
const int DOYMA_LED = 7;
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
  ledAt(k, '7', 'red', 11, 4, 'Doyma');
  potAt(k, 'A0', MX.pots.gaz, -10, 10, 'Gaz');
  potAt(k, 'A1', MX.pots.yatis, -4, 10, 'Yatış');
  potAt(k, 'A2', MX.pots.yunus, 2, 10, 'Yunuslama');
  potAt(k, 'A3', MX.pots.sapma, 8, 10, 'Sapma');
  return k.c;
}

//PARCA-3

export const PROJECTS = [
  { group: GDR, name: 'Tümler filtre: jiroskop ile ivmeölçeri birleştir (MPU6050)', build: complementary },
  { group: GDR, name: 'Motor mikseri: gaz, yatış, yunuslama ve sapmadan dört motora', build: mixer },
];
