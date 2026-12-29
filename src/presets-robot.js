// Robot dünyası projeleri: Uno + L298N + 2 TT motor + 2S Li-ion (7,4 V) + sensörler.
import { Circuit } from './circuit.js';
import { COLORS } from './presets.js';


export const MOTORS = `// L298N: ENA→5, IN1→7, IN2→8, IN3→9, IN4→10, ENB→6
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

export const SONAR = `
long mesafe(int trig, int echo) {     // cm
  digitalWrite(trig, LOW);  delayMicroseconds(2);
  digitalWrite(trig, HIGH); delayMicroseconds(10);
  digitalWrite(trig, LOW);
  return pulseIn(echo, HIGH) / 58;
}
`;

export const ROBOT_CODE = {
  line: `// Çizgi izleyen robot — iki TCRT5000 çizginin iki yanında durur.
// Sensör siyah çizgiyi görünce HIGH verir: o tarafa dön.
${MOTORS}
const int SOL = 2, SAG = 3;
const int HIZ = 150;

void setup() {
  motorKur();
  pinMode(SOL, INPUT); pinMode(SAG, INPUT);
  Serial.begin(9600);
}

void loop() {
  bool s = digitalRead(SOL), r = digitalRead(SAG);
  if (s && !r)      motorlar(-70, HIZ + 20);   // çizgi solda → sola dön
  else if (!s && r) motorlar(HIZ + 20, -70);   // çizgi sağda → sağa dön
  else              motorlar(HIZ, HIZ);        // ikisi de beyaz (ya da kesişim) → düz
  delay(2);                                     // sensörü ~500 kez/s okumak yeter
}
`,
  avoid: `// Engelden kaçan robot — HC-SR04 önü ölçer; 45 cm'den yakında geri çekilip döner.
${MOTORS}${SONAR}
const int TRIG = 11, ECHO = 12;

void setup() {
  motorKur();
  pinMode(TRIG, OUTPUT); pinMode(ECHO, INPUT);
  Serial.begin(9600);
}

void loop() {
  long d = mesafe(TRIG, ECHO);
  if (d < 45) {
    Serial.print("Engel: "); Serial.print(d); Serial.println(" cm");
    motorlar(-140, -140); delay(250);           // biraz geri
    motorlar(160, -160);  delay(350 + random(250)); // sağa dön
  } else {
    motorlar(130, 130);
  }
  delay(20);
}
`,
  maze: `// Labirent çözen robot — sağ duvarı takip et (sağ el kuralı).
// Ön sensör (US1) duvarı, sağ sensör (US2) sağdaki duvarı ölçer.
${MOTORS}${SONAR}
const int T1 = 11, E1 = 12;   // ön
const int T2 = 3,  E2 = 4;    // sağ
const int HEDEF = 20;         // sağ duvara istenen uzaklık (cm)

void setup() {
  motorKur();
  pinMode(T1, OUTPUT); pinMode(E1, INPUT);
  pinMode(T2, OUTPUT); pinMode(E2, INPUT);
  Serial.begin(9600);
}

void loop() {
  long on = mesafe(T1, E1);
  long sag = mesafe(T2, E2);
  if (sag > 45) {
    motorlar(170, 70);                    // sağda boşluk → sağa sap
  } else if (on < 22) {
    motorlar(-150, 150);                  // önü kapalı → yerinde sola dön
  } else {
    int hata = sag - HEDEF;
    int d = constrain(hata * 3, -45, 45); // duvardan uzaklaştıkça sağa yaklaş
    motorlar(150 + d, 150 - d);
  }
  delay(15);
}
`,
};

export function base(codeText) {
  const c = new Circuit();
  const b = c.addComponent('uno', { code: codeText }, { x: 0, z: 0 });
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

export function sonar({ c, b, P, W }, trig, echo, pos) {
  const us = c.addComponent('hcsr04', { distance: 100 }, pos);
  W(P(b, '5V'), P(us, 'VCC'), 'red');
  W(P(b, 'GND'), P(us, 'GND'), 'black');
  W(P(b, trig), P(us, 'TRIG'), 'yellow');
  W(P(b, echo), P(us, 'ECHO'), 'green');
  return us;
}

function lineFollower() {
  const k = base(ROBOT_CODE.line);
  const { c, b, P, W } = k;
  [
    ['2', -6],
    ['3', 2],
  ].forEach(([pin, x]) => {
    const s = c.addComponent('tcrt5000', {}, { x, z: 10 });
    W(P(b, '5V'), P(s, 'VCC'), 'red');
    W(P(b, 'GND'), P(s, 'GND'), 'black');
    W(P(b, pin), P(s, 'OUT'), pin === '2' ? 'blue' : 'green');
  });
  return c;
}

function obstacleAvoider() {
  const k = base(ROBOT_CODE.avoid);
  sonar(k, '11', '12', { x: 0, z: 10 });
  return k.c;
}

function mazeSolver() {
  const k = base(ROBOT_CODE.maze);
  sonar(k, '11', '12', { x: -4, z: 10 });
  sonar(k, '3', '4', { x: 8, z: 10 });
  return k.c;
}

// ---------------------------------------------------------------- v1.20: yeni robot türleri ve ileri projeler

ROBOT_CODE.sumo = `// Mini sumo robotu — iki TCRT5000 ön köşelerde beyaz kenarı, HC-SR04 rakibi görür.
// Ring siyah: sensör siyahta HIGH, beyaz kenarda LOW verir.
${MOTORS}${SONAR}
const int KSOL = 2, KSAG = 3;      // kenar sensörleri
const int TRIG = 11, ECHO = 12;

void setup() {
  motorKur();
  pinMode(KSOL, INPUT); pinMode(KSAG, INPUT);
  pinMode(TRIG, OUTPUT); pinMode(ECHO, INPUT);
  Serial.begin(9600);
  delay(500);                       // kurallar: başlamadan önce bekle
}

void loop() {
  bool kenarSol = digitalRead(KSOL) == LOW;
  bool kenarSag = digitalRead(KSAG) == LOW;
  if (kenarSol || kenarSag) {       // 1) önce ringde kal
    motorlar(-220, -220); delay(220);
    if (kenarSol) motorlar(200, -200); else motorlar(-200, 200);
    delay(260);
    return;
  }
  long d = mesafe(TRIG, ECHO);
  if (d < 70) {                     // 2) rakip önde → tam güç it
    motorlar(255, 255);
  } else {                          // 3) yerinde dönerek ara
    motorlar(150, -150);
  }
  delay(10);
}
`;

ROBOT_CODE.balance = `// İki tekerlekli denge robotu — MPU6050 eğimi ölçer, PID motorları sürer.
// Robot öne eğilirse tekerlekler öne koşar ve gövdenin altına girer (ters sarkaç).
// MPU6050: SDA → A4, SCL → A5
#include <MPU6050_light.h>
${MOTORS}
MPU6050 mpu(Wire);

float Kp = 150;     // eğim (°) başına PWM
float Ki = 40;      // birikmiş eğim
float Kd = 6;       // eğim hızı (°/s) başına PWM
float Kv = 0.015;   // hız geri beslemesi: ileri kayıyorsa hedefi biraz geriye eğ
float hedef = 0;    // denge açısı (ağırlık merkezi tam üstte)
float toplam = 0;
float hizT = 0;     // motor komutunun ortalaması ≈ hız tahmini (enkoder yoksa)
unsigned long once;

void setup() {
  motorKur();
  Serial.begin(115200);
  Wire.begin();
  mpu.begin();
  once = micros();
}

void loop() {
  mpu.update();
  unsigned long simdi = micros();
  float dt = (simdi - once) / 1000000.0;
  once = simdi;
  hedef = -hizT * Kv;                    // yerinde durmak için hızı sıfıra çek
  float aci = mpu.getAngleX() - hedef;   // + öne eğik
  float hiz = mpu.getGyroX();            // °/s
  if (abs(aci) > 45) {                   // düştü: motorları durdur
    motorlar(0, 0);
    toplam = 0;
    return;
  }
  toplam = constrain(toplam + aci * dt, -6, 6);
  float cikis = Kp * aci + Ki * toplam + Kd * hiz;
  int pwm = constrain((int)cikis, -255, 255);
  motorlar(pwm, pwm);
  hizT = hizT * 0.98 + pwm * 0.02;
  delay(4);
}
`;

ROBOT_CODE.bt = `// Bluetooth kumandalı araba — telefondan (ya da Robot dünyasındaki kumandadan) gelen harfler:
// F ileri, B geri, L sola, R sağa, S dur, 1-9 hız. HC-05: TXD → 2, RXD → 3
#include <SoftwareSerial.h>
${MOTORS}
SoftwareSerial bt(2, 3);
int hiz = 180;

void setup() {
  motorKur();
  bt.begin(9600);
  Serial.begin(9600);
  bt.println("Hazir: F B L R S, hiz 1-9");
}

void loop() {
  if (bt.available()) {
    char k = bt.read();
    Serial.print("Komut: "); Serial.println(k);
    if (k >= '1' && k <= '9') hiz = map(k - '0', 1, 9, 90, 255);
    else if (k == 'F') motorlar(hiz, hiz);
    else if (k == 'B') motorlar(-hiz, -hiz);
    else if (k == 'L') motorlar(-hiz * 2 / 3, hiz * 2 / 3);
    else if (k == 'R') motorlar(hiz * 2 / 3, -hiz * 2 / 3);
    else if (k == 'S') motorlar(0, 0);
  }
}
`;

const ARM_HEAD = `#include <Servo.h>
// Robot kol: taban → 3, omuz → 5, dirsek → 6, kıskaç → 9 (servolar ayrı 6 V pilden beslenir)
Servo taban, omuz, dirsek, kiskac;
`;

ROBOT_CODE.armJoy = `// Joystick ile robot kol — sol kol: taban/omuz, sağ kol: dirsek, sağ kola basınca kıskaç aç/kapa.
// Robot dünyasının "Kumanda" bölümünden joystickleri oynat.
${ARM_HEAD}
float aT = 90, aO = 90, aD = 90;
bool kapali = false;
bool onceki = HIGH;

float sur(float a, int deger, float lo, float hi) {   // merkezden sapma kadar hızla
  int s = deger - 512;
  if (abs(s) > 60) a += s / 512.0 * 2.0;                // en fazla 2° / döngü
  return constrain(a, lo, hi);
}

void setup() {
  taban.attach(3); omuz.attach(5); dirsek.attach(6); kiskac.attach(9);
  pinMode(4, INPUT_PULLUP);
  kiskac.write(90);
}

void loop() {
  aT = sur(aT, analogRead(A0), 0, 180);
  aO = sur(aO, analogRead(A1), 15, 170);
  aD = sur(aD, analogRead(A2), 10, 170);
  bool b = digitalRead(4);
  if (b == LOW && onceki == HIGH) kapali = !kapali;   // basış kenarı
  onceki = b;
  taban.write(aT); omuz.write(aO); dirsek.write(aD);
  kiskac.write(kapali ? 25 : 90);
  delay(20);
}
`;

ROBOT_CODE.armAuto = `// Ters kinematikle otomatik al-bırak: küplerin konumları (cm) biliniyor,
// kol ucu her hedefe yumuşak geçişle gider. Eksenler: x ileri, y yukarı, z sağa.
${ARM_HEAD}
const float H0 = 7.5, L1 = 10.5, L2 = 10, L3 = 5.5;   // kol ölçüleri (cm)
float aT = 90, aO = 90, aD = 90;                       // şu anki açılar
float hT, hO, hD;                                      // ters kinematik sonucu

bool tersKinematik(float x, float y, float z) {
  float yaw = atan2(z, x);
  float r = sqrt(x * x + z * z);
  float ty = y + L3 - H0;                               // bileğin omuza göre yüksekliği
  float c = (r * r + ty * ty - L1 * L1 - L2 * L2) / (2 * L1 * L2);
  if (c < -1 || c > 1) return false;                    // erişilemez
  float q = acos(c);                                    // dirsek bükümü
  float a1 = atan2(ty, r) + atan2(L2 * sin(q), L1 + L2 * cos(q));
  hT = 90 + degrees(yaw);
  hO = degrees(a1);
  hD = degrees(a1 - q) + 90;
  return true;
}

void git(float x, float y, float z) {
  if (!tersKinematik(x, y, z)) { Serial.println("Erisilemez!"); return; }
  for (int i = 1; i <= 25; i++) {                      // 25 adımda yumuşak geçiş
    float k = i / 25.0;
    taban.write(aT + (hT - aT) * k);
    omuz.write(aO + (hO - aO) * k);
    dirsek.write(aD + (hD - aD) * k);
    delay(20);
  }
  aT = hT; aO = hO; aD = hD;
}

void kiskacAc()    { kiskac.write(90); delay(250); }
void kiskacKapat() { kiskac.write(25); delay(250); }

void tasi(float x1, float z1, float x2, float z2) {
  kiskacAc();
  git(x1, 8, z1);        // küpün üstüne
  git(x1, 2.1, z1);      // in
  kiskacKapat();
  git(x1, 10, z1);       // kaldır
  git(x2, 10, z2);       // kutunun üstüne
  git(x2, 7, z2);
  kiskacAc();            // bırak
  git(x2, 12, z2);
}

void setup() {
  Serial.begin(9600);
  taban.attach(3); omuz.attach(5); dirsek.attach(6); kiskac.attach(9);
  taban.write(90); omuz.write(90); dirsek.write(90);
  delay(300);
  tasi(16, 5, 3, 16);     // kırmızı küp → kırmızı kutu
  tasi(15, -6, 3, -16);   // yeşil küp → yeşil kutu
  git(12, 12, 0);
  Serial.println("Gorev tamam");
}

void loop() {}
`;

ROBOT_CODE.armSort = `// Renk ayıklama kolu: besleme noktasına (17, 0) gelen küpün rengini TCS34725 ile oku,
// ters kinematikle al ve kendi rengindeki kutuya bırak. Renk sensörü: SDA → A4, SCL → A5.
// Kutular: kırmızı (3, 16), yeşil (3, −16), mavi (13, −12) — x ileri, z sağa (cm).
#include <Wire.h>
#include <Adafruit_TCS34725.h>
${ARM_HEAD}Adafruit_TCS34725 renk;
const float H0 = 7.5, L1 = 10.5, L2 = 10, L3 = 5.5;
const float FX = 17, FZ = 0;                           // besleme noktası
float aT = 90, aO = 90, aD = 90;
float hT, hO, hD;
int sayac = 0;

bool tersKinematik(float x, float y, float z) {
  float yaw = atan2(z, x);
  float r = sqrt(x * x + z * z);
  float ty = y + L3 - H0;
  float c = (r * r + ty * ty - L1 * L1 - L2 * L2) / (2 * L1 * L2);
  if (c < -1 || c > 1) return false;
  float q = acos(c);
  float a1 = atan2(ty, r) + atan2(L2 * sin(q), L1 + L2 * cos(q));
  hT = 90 + degrees(yaw);
  hO = degrees(a1);
  hD = degrees(a1 - q) + 90;
  return true;
}

void git(float x, float y, float z) {
  if (!tersKinematik(x, y, z)) { Serial.println("Erisilemez!"); return; }
  for (int i = 1; i <= 20; i++) {
    float k = i / 20.0;
    taban.write(aT + (hT - aT) * k);
    omuz.write(aO + (hO - aO) * k);
    dirsek.write(aD + (hD - aD) * k);
    delay(20);
  }
  aT = hT; aO = hO; aD = hD;
}

void kiskacAc()    { kiskac.write(90); delay(250); }
void kiskacKapat() { kiskac.write(25); delay(250); }

// 0 = küp yok, 1 = kırmızı, 2 = yeşil, 3 = mavi
int renkOku() {
  long r = renk.readRed(), g = renk.readGreen(), b = renk.readBlue();
  long mx = max(r, max(g, b)), mn = min(r, min(g, b));
  if (mx * 2 < mn * 3) return 0;                       // gri masa: kanallar birbirine yakın
  if (mx == r) return 1;
  if (mx == g) return 2;
  return 3;
}

void setup() {
  Serial.begin(9600);
  taban.attach(3); omuz.attach(5); dirsek.attach(6); kiskac.attach(9);
  if (!renk.begin()) Serial.println("Renk sensoru yok!");
  git(12, 12, 0);                                      // bekleme konumu
}

void loop() {
  int c = renkOku();
  if (c == 0) { delay(100); return; }
  float x = 3, z = 16;                                 // kırmızı kutu
  if (c == 2) { x = 3; z = -16; }
  if (c == 3) { x = 13; z = -12; }
  sayac++;
  Serial.print(sayac);
  Serial.print(". kup: ");
  Serial.println(c == 1 ? "kirmizi" : c == 2 ? "yesil" : "mavi");
  kiskacAc();
  git(FX, 8, FZ);
  git(FX, 2.1, FZ);
  kiskacKapat();
  git(FX, 10, FZ);
  git(x, 10, z);
  git(x, 7, z);
  kiskacAc();
  git(x, 12, z);
  git(12, 12, 0);
}
`;

ROBOT_CODE.pidLine = `// PID çizgi izleyen — 5'li analog sensör dizisi (S1..S5 → A0..A4).
// Çizginin konumu ağırlıklı ortalamayla bulunur (−2000 .. +2000), PID ile yumuşak düzeltme.
${MOTORS}
const int S[5] = {A0, A1, A2, A3, A4};
const int TABAN = 150;
float Kp = 0.07, Ki = 0.0, Kd = 0.9;
float onceki = 0, toplam = 0;
long sonKonum = 0;

long konum() {
  long pay = 0, payda = 0;
  for (int i = 0; i < 5; i++) {
    int v = analogRead(S[i]) - 100;            // beyaz ~100, siyah ~900
    if (v < 0) v = 0;
    pay += (long)v * (i - 2) * 1000;
    payda += v;
  }
  if (payda < 150) return sonKonum > 0 ? 2500 : -2500;   // çizgi kayıp: son görülen yana dön
  sonKonum = pay / payda;
  return sonKonum;
}

void setup() {
  motorKur();
  Serial.begin(9600);
}

void loop() {
  float hata = konum();
  toplam = constrain(toplam + hata, -20000, 20000);
  float d = hata - onceki;
  onceki = hata;
  int duz = Kp * hata + Ki * toplam + Kd * d;
  motorlar(constrain(TABAN + duz, -120, 255), constrain(TABAN - duz, -120, 255));
  delay(5);
}
`;

ROBOT_CODE.lineMaze = `// Çizgi labirenti çözen robot — SOL EL KURALI (5'li dizi S1..S5 → A0..A4)
// Kavşakta öncelik: sol > düz > sağ; çıkmaz yolda geri dön. Ağaç biçimli her labirent çözülür.
${MOTORS}
const int S[5] = {A0, A1, A2, A3, A4};
const int ESIK = 500;                 // beyaz ~100, siyah ~900
const int HIZ = 110;
bool sb[5];
int kavsak = 0;

void oku() {
  for (int i = 0; i < 5; i++) sb[i] = analogRead(S[i]) > ESIK;
}

void izle() {                           // P denetimiyle çizgi takibi
  long pay = 0, payda = 0;
  for (int i = 0; i < 5; i++) {
    int v = analogRead(S[i]) - 100;
    if (v < 0) v = 0;
    pay += (long)v * (i - 2);
    payda += v;
  }
  if (payda < 150) { motorlar(HIZ, HIZ); return; }
  int d = (pay * 45) / payda;
  motorlar(HIZ + d, HIZ - d);
}

void don(int yon) {                      // −1 sol, +1 sağ: yerinde dön, ortadaki sensör çizgiyi bulana dek
  motorlar(yon * 140, -yon * 140);
  delay(220);                            // önce bulunduğun çizgiden çık
  oku();
  while (!sb[2]) { delay(2); oku(); }
  motorlar(0, 0);
  delay(40);
}

void setup() {
  motorKur();
  Serial.begin(9600);
  delay(300);                            // sensörler otursun
}

void loop() {
  oku();
  bool bos = !sb[0] && !sb[1] && !sb[2] && !sb[3] && !sb[4];
  if ((sb[0] || sb[4]) && sb[2]) {
    // kavşak (ortası çizgide, kenar sensörü yan yolu görüyor): dizi tekerleklerin 9 cm önünde — tekerlekler kavşağa gelene dek ilerle, yolları not et
    bool sol = sb[0], sag = sb[4];
    motorlar(HIZ, HIZ);
    unsigned long t0 = millis();
    while (millis() - t0 < 260) {
      oku();
      if (sb[0]) sol = true;
      if (sb[4]) sag = true;
      delay(2);
    }
    oku();
    bool duz = sb[1] || sb[2] || sb[3];
    kavsak++;
    Serial.print("Kavşak ");
    Serial.print(kavsak);
    Serial.print(sol ? " sol" : "");
    Serial.print(duz ? " düz" : "");
    Serial.println(sag ? " sağ" : "");
    if (sol) don(-1);
    else if (!duz && sag) don(1);
  } else if (bos) {
    Serial.println("Çıkmaz yol: geri dön");
    don(1);
  } else {
    izle();
  }
  delay(3);
}
`;

ROBOT_CODE.lineMaze2 = `// Çizgi labirenti — İKİ TUR: öğren, sadeleştir, kısa yoldan git (5'li dizi S1..S5 → A0..A4)
// 1. tur: sol el kuralıyla gez, her kararı yol[] dizisine yaz (L sol, S düz, R sağ, B geri).
//   Her "B" sonrası son üç kararı tek karara indir: açılar toplanır (L=270, S=0, R=90, B=180).
// Bitiş: siyah disk (5 sensör de siyah) → dur; robot başa taşınınca 2. tur başlar.
// 2. tur: her kavşakta sıradaki sadeleşmiş kararı uygula — çıkmazlara hiç girmez.
${MOTORS}
const int S[5] = {A0, A1, A2, A3, A4};
const int ESIK = 500;
const int HIZ = 110;
bool sb[5];
char yol[40];
int n = 0;          // kayıtlı karar sayısı
int tur = 1;
int adim = 0;       // 2. turda sıradaki karar

void oku() {
  for (int i = 0; i < 5; i++) sb[i] = analogRead(S[i]) > ESIK;
}

void izle() {
  long pay = 0, payda = 0;
  for (int i = 0; i < 5; i++) {
    int v = analogRead(S[i]) - 100;
    if (v < 0) v = 0;
    pay += (long)v * (i - 2);
    payda += v;
  }
  if (payda < 150) { motorlar(HIZ, HIZ); return; }
  int d = (pay * 45) / payda;
  motorlar(HIZ + d, HIZ - d);
}

void don(int yon) {
  motorlar(yon * 140, -yon * 140);
  delay(220);
  oku();
  while (!sb[2]) { delay(2); oku(); }
  motorlar(0, 0);
  delay(40);
}

int aci(char c) {
  if (c == 'L') return 270;
  if (c == 'R') return 90;
  if (c == 'B') return 180;
  return 0;
}

void kaydet(char c) {
  yol[n++] = c;
  // ...xBy → tek karar (çıkmaza giden dal yoldan silinir)
  if (n >= 3 && yol[n - 2] == 'B') {
    int t = (aci(yol[n - 3]) + 180 + aci(yol[n - 1])) % 360;
    n -= 3;
    yol[n++] = t == 0 ? 'S' : t == 90 ? 'R' : t == 180 ? 'B' : 'L';
  }
}

void yazYol() {
  Serial.print("Kısa yol (");
  Serial.print(n);
  Serial.print("): ");
  for (int i = 0; i < n; i++) Serial.print(yol[i]);
  Serial.println();
}

void bitis() {
  motorlar(0, 0);
  if (tur == 2) {
    Serial.println("2. tur bitti!");
    while (true) delay(1000);
  }
  yazYol();
  Serial.println("Bitiş! Başa taşınmayı bekliyorum...");
  oku();
  while (sb[0] && sb[4]) { delay(20); oku(); }   // disk altından çıkınca (başa taşındı)
  delay(500);
  tur = 2;
  adim = 0;
}

void setup() {
  motorKur();
  Serial.begin(9600);
  delay(300);
}

void loop() {
  oku();
  bool bos = !sb[0] && !sb[1] && !sb[2] && !sb[3] && !sb[4];
  if ((sb[0] || sb[4]) && sb[2]) {
    bool sol = sb[0], sag = sb[4];
    motorlar(HIZ, HIZ);
    unsigned long t0 = millis();
    while (millis() - t0 < 260) {
      oku();
      if (sb[0]) sol = true;
      if (sb[4]) sag = true;
      delay(2);
    }
    oku();
    if (sb[0] && sb[1] && sb[2] && sb[3] && sb[4]) { bitis(); return; }
    bool duz = sb[1] || sb[2] || sb[3];
    char k;
    if (tur == 1) {
      k = sol ? 'L' : duz ? 'S' : 'R';
      kaydet(k);
    } else {
      k = adim < n ? yol[adim++] : 'S';
    }
    Serial.print(tur);
    Serial.print(". tur kavşak: ");
    Serial.println(k);
    if (k == 'L') don(-1);
    else if (k == 'R') don(1);
  } else if (bos) {
    if (tur == 1 && n > 0) kaydet('B');  // ilk kavşaktan önceki "çıkmaz" = sensörler henüz oturmadı
    don(1);
  } else {
    izle();
  }
  delay(3);
}
`;

ROBOT_CODE.encoder = `// Enkoderle tam ölçü: 1 m düz git, yerinde 90° dön, dur.
// Enkoderler: sol D0 → 2, sağ D0 → 3 (kesme). Disk 20 delik; tekerlek Ø66 mm.
${MOTORS}
const float CEVRE = 20.73;            // cm (π × 6,6)
const int DELIK = 20;
const float ACIKLIK = 13.0;           // tekerlekler arası (cm)
volatile long solSay = 0, sagSay = 0;

void solKesme() { solSay++; }
void sagKesme() { sagSay++; }

long darbe(float cm) { return cm / CEVRE * DELIK + 0.5; }

void sifirla() { noInterrupts(); solSay = 0; sagSay = 0; interrupts(); }

void ileri(float cm) {
  sifirla();
  long hedef = darbe(cm);
  while (solSay < hedef || sagSay < hedef) {
    int fark = (solSay - sagSay) * 25;   // sol öndeyse solu yavaşlat
    int sol = solSay < hedef ? constrain(170 - fark, 0, 255) : 0;
    int sag = sagSay < hedef ? constrain(170 + fark, 0, 255) : 0;
    if (hedef - solSay < 6) sol = sol * 2 / 3;   // sona yaklaşınca yavaşla
    if (hedef - sagSay < 6) sag = sag * 2 / 3;
    motorlar(sol, sag);
  }
  motorlar(-80, -80); delay(30);         // kısa fren
  motorlar(0, 0);
}

void sagaDon(float derece) {
  sifirla();
  long hedef = darbe(3.14159 * ACIKLIK * derece / 360.0) - 1;   // 1 darbe erken: dönme ataleti kalanı tamamlar
  while (solSay < hedef || sagSay < hedef) {
    int h = (hedef - solSay < 4) ? 110 : 150;   // son darbelerde yavaşla
    motorlar(solSay < hedef ? h : 0, sagSay < hedef ? -h : 0);
  }
  motorlar(-90, 90); delay(25);           // ters kısa fren: dönme ataleti
  motorlar(0, 0);
}

void setup() {
  motorKur();
  Serial.begin(9600);
  pinMode(2, INPUT); pinMode(3, INPUT);
  attachInterrupt(digitalPinToInterrupt(2), solKesme, RISING);
  attachInterrupt(digitalPinToInterrupt(3), sagKesme, RISING);
  delay(300);
  ileri(100);
  Serial.print("Sol: "); Serial.print(solSay); Serial.print(" sag: "); Serial.println(sagSay);
  delay(400);
  sagaDon(90);
  Serial.println("Tamam: 1 m + 90 derece");
}

void loop() {}
`;

ROBOT_CODE.radar = `// Tarayan radarlı engelden kaçan — HC-SR04 bir servonun üstünde: sağ/ön/sol tarar,
// en açık yöne döner. Servo → 3, TRIG → 11, ECHO → 12
#include <Servo.h>
${MOTORS}${SONAR}
const int TRIG = 11, ECHO = 12;
Servo bas;

long bak(int aci) {                    // 0° sağ, 90° ön, 180° sol
  bas.write(aci);
  delay(260);                          // 20° → 160° dönüş ≈ 235 ms sürer; servo dursun, sonra ölç
  return mesafe(TRIG, ECHO);
}

void setup() {
  motorKur();
  pinMode(TRIG, OUTPUT); pinMode(ECHO, INPUT);
  bas.attach(3);
  bas.write(90);
  Serial.begin(9600);
}

void loop() {
  long on = mesafe(TRIG, ECHO);
  if (on > 45) { motorlar(130, 130); delay(30); return; }   // önü açık → ilerle
  motorlar(0, 0);
  long sag = bak(20), sol = bak(160);
  bas.write(90);
  Serial.print("sag "); Serial.print(sag); Serial.print(" sol "); Serial.println(sol);
  // bir yan bile darsa geri çekil ve arkana dön: açık yana dönmek köşede iki yön arasında takılmaya yol açar
  if (sag < 30 || sol < 30) { motorlar(-150, -150); delay(300); motorlar(170, -170); delay(520); }
  else if (sag >= sol) { motorlar(170, -170); delay(280); }
  else { motorlar(-170, 170); delay(280); }
}
`;

function sumoBot() {
  const k = base(ROBOT_CODE.sumo);
  const { c, b, P, W } = k;
  [
    ['2', -6],
    ['3', 2],
  ].forEach(([pin, x]) => {
    const s = c.addComponent('tcrt5000', {}, { x, z: 10 });
    W(P(b, '5V'), P(s, 'VCC'), 'red');
    W(P(b, 'GND'), P(s, 'GND'), 'black');
    W(P(b, pin), P(s, 'OUT'), pin === '2' ? 'blue' : 'green');
  });
  sonar(k, '11', '12', { x: 10, z: 10 });
  return c;
}

function balanceBot() {
  const k = base(ROBOT_CODE.balance);
  const { c, b, P, W } = k;
  const m = c.addComponent('mpu6050', {}, { x: -10, z: 9 });
  W(P(b, '5V'), P(m, 'VCC'), 'red');
  W(P(b, 'GND'), P(m, 'GND'), 'black');
  W(P(b, 'A4'), P(m, 'SDA'), 'blue');
  W(P(b, 'A5'), P(m, 'SCL'), 'yellow');
  return c;
}

function btCar() {
  const k = base(ROBOT_CODE.bt);
  const { c, b, P, W } = k;
  const h = c.addComponent('hc05', {}, { x: -10, z: 9 });
  W(P(b, '5V'), P(h, 'VCC'), 'red');
  W(P(b, 'GND'), P(h, 'GND'), 'black');
  W(P(b, '2'), P(h, 'TXD'), 'green');
  W(P(b, '3'), P(h, 'RXD'), 'yellow');
  return c;
}

export function armBase(codeText) {
  const c = new Circuit();
  const b = c.addComponent('uno', { code: codeText }, { x: 0, z: 0 });
  const P = (comp, name) => ({ id: comp.id, t: c.terminalsOf(comp).findIndex((p) => p.name === name) });
  const W = (a, bb, col) => c.addWire(a, bb, COLORS[col] ?? col);
  const bat = c.addComponent('battery', { voltage: 6, model: 'custom' }, { x: 16, z: -6 });
  bat.label = 'Servo pili (4×AA)';
  W(P(bat, '−'), P(b, 'GND'), 'black');
  ['3', '5', '6', '9'].forEach((pin, i) => {
    const s = c.addComponent('servo', {}, { x: -9 + i * 7, z: -12 });
    W(P(bat, '+'), P(s, '5V'), 'red');
    W(P(bat, '−'), P(s, 'GND'), 'black');
    W(P(b, pin), P(s, 'SİNYAL'), ['orange', 'yellow', 'green', 'blue'][i]);
  });
  return { c, b, P, W };
}

function armSort() {
  const { c, b, P, W } = armBase(ROBOT_CODE.armSort);
  const m = c.addComponent('tcs34725', {}, { x: 8, z: 11 });
  W(P(b, '5V'), P(m, 'VIN'), 'red');
  W(P(b, 'GND'), P(m, 'GND'), 'black');
  W(P(b, 'A4'), P(m, 'SDA'), 'blue');
  W(P(b, 'A5'), P(m, 'SCL'), 'yellow');
  return c;
}

function armJoystick() {
  const { c, b, P, W } = armBase(ROBOT_CODE.armJoy);
  const j1 = c.addComponent('joystick', {}, { x: -8, z: 11 });
  const j2 = c.addComponent('joystick', {}, { x: 4, z: 11 });
  for (const j of [j1, j2]) {
    W(P(b, '5V'), P(j, '5V'), 'red');
    W(P(b, 'GND'), P(j, 'GND'), 'black');
  }
  W(P(b, 'A0'), P(j1, 'VRx'), 'yellow');
  W(P(b, 'A1'), P(j1, 'VRy'), 'green');
  W(P(b, 'A2'), P(j2, 'VRy'), 'blue');
  W(P(b, '4'), P(j2, 'SW'), 'purple');
  return c;
}

function armAuto() {
  return armBase(ROBOT_CODE.armAuto).c;
}

function pidLine() {
  const k = base(ROBOT_CODE.pidLine);
  const { c, b, P, W } = k;
  const a = c.addComponent('linearray5', { s1: 0, s2: 0, s3: 0, s4: 0, s5: 0 }, { x: -2, z: 11 });
  W(P(b, '5V'), P(a, 'VCC'), 'red');
  W(P(b, 'GND'), P(a, 'GND'), 'black');
  ['A0', 'A1', 'A2', 'A3', 'A4'].forEach((pin, i) => W(P(b, pin), P(a, `S${i + 1}`), ['blue', 'green', 'yellow', 'orange', 'purple'][i]));
  return c;
}

function lineMazeBot() {
  const k = base(ROBOT_CODE.lineMaze);
  const { c, b, P, W } = k;
  const a = c.addComponent('linearray5', { s1: 0, s2: 0, s3: 0, s4: 0, s5: 0 }, { x: -2, z: 11 });
  W(P(b, '5V'), P(a, 'VCC'), 'red');
  W(P(b, 'GND'), P(a, 'GND'), 'black');
  ['A0', 'A1', 'A2', 'A3', 'A4'].forEach((pin, i) => W(P(b, pin), P(a, `S${i + 1}`), ['blue', 'green', 'yellow', 'orange', 'purple'][i]));
  return c;
}

function lineMaze2Bot() {
  const c = lineMazeBot();
  c.components.find((k) => k.type === 'uno').props.code = ROBOT_CODE.lineMaze2;
  return c;
}

function encoderBot() {
  const k = base(ROBOT_CODE.encoder);
  const { c, b, P, W } = k;
  [
    ['2', -8],
    ['3', 8],
  ].forEach(([pin, x]) => {
    const e = c.addComponent('wheelenc', {}, { x, z: 10 });
    W(P(b, '5V'), P(e, 'VCC'), 'red');
    W(P(b, 'GND'), P(e, 'GND'), 'black');
    W(P(b, pin), P(e, 'D0'), pin === '2' ? 'blue' : 'green');
  });
  return c;
}

function radarBot() {
  const k = base(ROBOT_CODE.radar);
  const { c, b, P, W } = k;
  const s = c.addComponent('servo', {}, { x: 8, z: 10 });
  W(P(b, '5V'), P(s, '5V'), 'red');
  W(P(b, 'GND'), P(s, 'GND'), 'black');
  W(P(b, '3'), P(s, 'SİNYAL'), 'orange');
  sonar(k, '11', '12', { x: -2, z: 10 });
  return c;
}

/** Robot devresi: kind = line | avoid | maze | sumo | balance | bt | armJoy | armAuto | pidLine | lineMaze | lineMaze2 | encoder | radar; code verilirse kartın kodu o olur. */
export function robotCircuit(kind, code) {
  const c = { line: lineFollower, avoid: obstacleAvoider, maze: mazeSolver, sumo: sumoBot, balance: balanceBot, bt: btCar, armJoy: armJoystick, armAuto, armSort, pidLine, lineMaze: lineMazeBot, lineMaze2: lineMaze2Bot, encoder: encoderBot, radar: radarBot }[kind]();
  if (code != null) c.components.find((k) => k.type === 'uno').props.code = code;
  return c;
}

const G = 'Robotlar';
ROBOT_CODE.lineBlock = `// Çizgide engel: çizgiyi izle; HC-SR04 öndeki kutuyu görünce etrafından dolaş ve çizgiye geri dön.
// TCRT5000'ler siyahta HIGH verir. Dolaşma: kutunun çevresinde dikdörtgen çiz, çizgiyi bulunca hizalan.
// Süreler bu robota göre ayarlandı (HIZ 140 ≈ 45 cm/s, 160 ile yerinde 90° ≈ 0,26 s).
${MOTORS}${SONAR}
const int SOL = 2, SAG = 3;
const int TRIG = 11, ECHO = 12;
const int HIZ = 140;
const int ENGEL = 18;            // cm: bundan yakınsa dolaş
const int DON90 = 260;           // ms: yerinde 90° dönüş
const int YANA = 750;            // ms: çizgiden ~30 cm yana
const int GEC = 1400;            // ms: kutunun yanından geçiş (~60 cm)
unsigned long sonOlcum = 0;

void dolas() {
  Serial.println("Engel! Dolaşıyorum");
  motorlar(0, 0);       delay(150);
  motorlar(160, -160);  delay(DON90);   // yerinde sağa 90°: çizgiden yana çık
  motorlar(HIZ, HIZ);   delay(YANA);    // kutunun yanına kadar
  motorlar(-160, 160);  delay(DON90);   // sola 90°: yeniden yol yönünde
  motorlar(HIZ, HIZ);   delay(GEC);     // kutunun yanından geç
  motorlar(-160, 160);  delay(DON90);   // sola 90°: çizgiye doğru
  motorlar(HIZ, HIZ);
  while (!digitalRead(SOL) && !digitalRead(SAG)) delay(2);   // çizgiyi bul
  Serial.println("Çizgi bulundu");
  motorlar(HIZ, HIZ);   delay(250);     // gövde çizginin üstüne gelsin
  motorlar(150, -150);  delay(150);     // sağa dönmeye başla (sensör çizgiden çıksın)
  while (!digitalRead(SOL) && !digitalRead(SAG)) delay(2);   // sensör çizgiyi yeniden görünce
  motorlar(0, 0);                       // çizgi yönündeyiz: izlemeye devam
}

void setup() {
  motorKur();
  pinMode(SOL, INPUT); pinMode(SAG, INPUT);
  pinMode(TRIG, OUTPUT); pinMode(ECHO, INPUT);
  Serial.begin(9600);
}

void loop() {
  if (millis() - sonOlcum > 40) {       // sonar ~25 kez/s
    sonOlcum = millis();
    long d = mesafe(TRIG, ECHO);
    if (d > 0 && d < ENGEL) { dolas(); return; }
  }
  bool s = digitalRead(SOL), r = digitalRead(SAG);
  if (s && !r)      motorlar(-70, HIZ + 20);
  else if (!s && r) motorlar(HIZ + 20, -70);
  else              motorlar(HIZ, HIZ);
  delay(2);
}
`;

function lineBlockBot() {
  const k = base(ROBOT_CODE.lineBlock);
  const { c, b, P, W } = k;
  [
    ['2', -6],
    ['3', 2],
  ].forEach(([pin, x]) => {
    const s = c.addComponent('tcrt5000', {}, { x, z: 10 });
    W(P(b, '5V'), P(s, 'VCC'), 'red');
    W(P(b, 'GND'), P(s, 'GND'), 'black');
    W(P(b, pin), P(s, 'OUT'), pin === '2' ? 'blue' : 'green');
  });
  sonar(k, '11', '12', { x: -2, z: 14 });
  return c;
}

ROBOT_CODE.armStack = `// Kule yapma: üç küpü (6, 12) noktasına üst üste koy — altta kırmızı, ortada yeşil, üstte mavi.
// Her kat 3 cm: k. küpü bırakma yüksekliği kat yüksekliği + kıskaç payı kadar artar.
${ARM_HEAD}
const float H0 = 7.5, L1 = 10.5, L2 = 10, L3 = 5.5;
const float KUP = 3;                                   // küp kenarı (cm)
const float TX = 6, TZ = 12;                           // kule noktası
float kx[] = {16, 15, 11};                             // kırmızı, yeşil, mavi
float kz[] = {5, -6, -13};
float aT = 90, aO = 90, aD = 90;
float hT, hO, hD;

bool tersKinematik(float x, float y, float z) {
  float yaw = atan2(z, x);
  float r = sqrt(x * x + z * z);
  float ty = y + L3 - H0;
  float c = (r * r + ty * ty - L1 * L1 - L2 * L2) / (2 * L1 * L2);
  if (c < -1 || c > 1) return false;
  float q = acos(c);
  float a1 = atan2(ty, r) + atan2(L2 * sin(q), L1 + L2 * cos(q));
  hT = 90 + degrees(yaw);
  hO = degrees(a1);
  hD = degrees(a1 - q) + 90;
  return true;
}

void git(float x, float y, float z, int adim) {
  if (!tersKinematik(x, y, z)) { Serial.println("Erisilemez!"); return; }
  for (int i = 1; i <= adim; i++) {
    float k = i / (float)adim;
    taban.write(aT + (hT - aT) * k);
    omuz.write(aO + (hO - aO) * k);
    dirsek.write(aD + (hD - aD) * k);
    delay(20);
  }
  aT = hT; aO = hO; aD = hD;
}

void kiskacAc()    { kiskac.write(90); delay(250); }
void kiskacKapat() { kiskac.write(25); delay(250); }

void setup() {
  Serial.begin(9600);
  taban.attach(3); omuz.attach(5); dirsek.attach(6); kiskac.attach(9);
  git(12, 12, 0, 20);
  for (int k = 0; k < 3; k++) {
    float y = 2.1 + k * KUP;                           // bu katta kıskacın tutma yüksekliği
    kiskacAc();
    git(kx[k], 8, kz[k], 20);
    git(kx[k], 2.1, kz[k], 10);                        // yavaşça in, al
    kiskacKapat();
    git(kx[k], y + 4, kz[k], 10);                      // kulenin üstünden geçecek kadar yüksel
    git(TX, y + 4, TZ, 20);
    git(TX, y + 0.4, TZ, 15);                          // alttaki küpün üstüne yavaşça otur
    kiskacAc();
    git(TX, y + 4, TZ, 10);
    Serial.print(k + 1);
    Serial.println(". kat yerinde");
  }
  git(12, 12, 0, 20);
  Serial.println("Kule tamam!");
}

void loop() {}
`;

function armStack() {
  return armBase(ROBOT_CODE.armStack).c;
}

ROBOT_CODE.corridor = `// Koridorun ortasından git — iki yan HC-SR04 ile PD denetimi.
// hata = sağ − sol: 0 ise tam ortadasın. Negatifse sağ duvara yakınsın → sola dön.
// D terimi hatanın değişim hızına bakar: duvara hızla yaklaşırken erkenden düzeltir, salınımı söndürür.
${MOTORS}${SONAR}
const int T_ON = 11, E_ON = 12;     // ön
const int T_SAG = 3, E_SAG = 4;     // sağ
const int T_SOL = 2, E_SOL = 13;    // sol
const float KP = 2.5, KD = 150.0;   // türev hata/ms cinsinden: KD bu yüzden büyük
const int HIZ = 200;
float oncekiHata = 0;
unsigned long onceki = 0;

void setup() {
  motorKur();
  pinMode(T_ON, OUTPUT); pinMode(E_ON, INPUT);
  pinMode(T_SAG, OUTPUT); pinMode(E_SAG, INPUT);
  pinMode(T_SOL, OUTPUT); pinMode(E_SOL, INPUT);
  Serial.begin(9600);
  onceki = millis();
}

void loop() {
  long sag = mesafe(T_SAG, E_SAG);
  long sol = mesafe(T_SOL, E_SOL);
  long on = mesafe(T_ON, E_ON);
  sag = min(sag, 60L); sol = min(sol, 60L); // açıklık varsa (koridor sonu) ölçümü sınırla
  unsigned long simdi = millis();
  float dt = max(1UL, simdi - onceki);
  onceki = simdi;
  float hata = sag - sol;
  float turev = (hata - oncekiHata) / dt;
  oncekiHata = hata;
  if (on < 12 && abs(hata) < 10) {             // önde duvar, iki yan dengeli: koridorun sonu
    motorlar(0, 0);
    return;
  }
  int duz = constrain(KP * hata + KD * turev, -80, 80);
  int hiz = on < 30 ? 130 : HIZ;              // önde duvar (viraj) → yavaşla
  motorlar(min(hiz + duz, 255), min(hiz - duz, 255));   // PWM en çok 255: 280 yazılırsa taşar, 24 olur
  delay(10);
}
`;

function corridorBot() {
  const k = base(ROBOT_CODE.corridor);
  sonar(k, '11', '12', { x: 2, z: 12 });
  sonar(k, '3', '4', { x: 10, z: 6 });
  sonar(k, '2', '13', { x: -6, z: 6 });
  return k.c;
}

ROBOT_CODE.odometry = `// Odometri: yalnız tekerlek enkoderleriyle konumunu (x, y, θ) hesapla ve noktalara git.
// Enkoderler: sol D0 → 2, sağ D0 → 3. Disk 20 delik; CHANGE ile iki kenar sayılır → turda 40.
// Koordinatlar başlangıç çerçevesinde: x ileri, y sağ (cm); θ sağa dönünce artar (rad).
${MOTORS}
const float CEVRE = 20.73;               // cm (π × 6,6)
const float ADIM = CEVRE / 40;           // bir kenarda alınan yol (cm)
const float ACIKLIK = 13.0;              // tekerlekler arası (cm)
volatile long solSay = 0, sagSay = 0;
long solEski = 0, sagEski = 0;
int solYon = 1, sagYon = 1;              // enkoder yön bilmez: son motor komutunun işareti
float x = 0, y = 0, th = 0;

void solKesme() { solSay++; }
void sagKesme() { sagSay++; }

void sur(int sol, int sag) {
  if (sol != 0) solYon = sol > 0 ? 1 : -1;
  if (sag != 0) sagYon = sag > 0 ? 1 : -1;
  motorlar(sol, sag);
}

// Son ölçümden bu yana tekerleklerin aldığı yoldan konumu güncelle
void guncelle() {
  noInterrupts();
  long a = solSay, b = sagSay;
  interrupts();
  float dL = (a - solEski) * ADIM * solYon;
  float dR = (b - sagEski) * ADIM * sagYon;
  solEski = a; sagEski = b;
  float d = (dL + dR) / 2;
  float orta = th + (dL - dR) / ACIKLIK / 2;   // yay ortasındaki yön
  x += d * cos(orta);
  y += d * sin(orta);
  th += (dL - dR) / ACIKLIK;
}

float aciFark(float a) {                  // −π … π aralığına getir
  while (a > PI) a -= 2 * PI;
  while (a < -PI) a += 2 * PI;
  return a;
}

void dur() {
  motorlar(0, 0);
  unsigned long t0 = millis();
  while (millis() - t0 < 150) guncelle();  // tekerlekler dururken gelen kenarları da say
}

void yoneDon(float hedef) {
  for (int k = 0; k < 400; k++) {         // kısa bir ön dönüş: kalanını git() yolda yayla tamamlar
    guncelle();
    float e = aciFark(hedef - th);
    if (abs(e) < 0.05) break;
    int h = abs(e) > 0.4 ? 140 : 105;
    if (e > 0) sur(h, -h); else sur(-h, h);
  }
  dur();
}

void git(float hx, float hy) {
  yoneDon(atan2(hy - y, hx - x));
  float a0 = atan2(hy - y, hx - x);
  while (true) {
    guncelle();
    float dx = hx - x, dy = hy - y;
    float kalan = dx * cos(a0) + dy * sin(a0);   // yol boyunca kalan mesafe
    if (kalan < 1) break;
    float e = aciFark(atan2(dy, dx) - th);
    int duz = constrain(e * 200, -60, 60);
    int v = kalan < 12 ? 120 : 190;
    sur(v + duz, v - duz);
  }
  dur();
  Serial.print("Tahmin: x="); Serial.print(x, 1);
  Serial.print(" y="); Serial.print(y, 1);
  Serial.print(" θ="); Serial.println(th * 180 / PI, 0);
}

void setup() {
  motorKur();
  Serial.begin(9600);
  pinMode(2, INPUT); pinMode(3, INPUT);
  attachInterrupt(digitalPinToInterrupt(2), solKesme, CHANGE);
  attachInterrupt(digitalPinToInterrupt(3), sagKesme, CHANGE);
  delay(300);
  git(80, 0);     // A
  git(120, 60);   // B
  git(40, 90);    // C
  git(0, 0);      // ev
  Serial.println("Eve dönüldü");
}

void loop() {}
`;

function odometryBot() {
  const k = base(ROBOT_CODE.odometry);
  const { c, b, P, W } = k;
  [
    ['2', -8],
    ['3', 8],
  ].forEach(([pin, x]) => {
    const e = c.addComponent('wheelenc', {}, { x, z: 10 });
    W(P(b, '5V'), P(e, 'VCC'), 'red');
    W(P(b, 'GND'), P(e, 'GND'), 'black');
    W(P(b, pin), P(e, 'D0'), pin === '2' ? 'blue' : 'green');
  });
  return c;
}

ROBOT_CODE.parking = `// Paralel park: sağ yan sonarla boşluk ara, enkoderle uzunluğunu ölç, yerinde dönerek park et.
// Sağ sonar araç yanını ~19 cm, boşlukta kaldırımı ~39 cm görür. Boşluk ≥ GEREKEN ise park et.
// Enkoderler: sol D0 → 2, sağ D0 → 3 (CHANGE: turda 40 kenar). x ileri, y sağ (cm); θ sağa artar.
${MOTORS}${SONAR}
const int T_ON = 11, E_ON = 12;          // ön sonar
const int T_SAG = 4, E_SAG = 13;         // sağ yan sonar
const float ADIM = 20.73 / 40;           // bir kenarda alınan yol (cm)
const float ACIKLIK = 14.0;               // ölçülen 13 cm; yerinde dönüşte tekerlek kayar → kalibre edilmiş etkin değer
// Sonarın ±15° konisi araç köşelerini erken görür: ölçülen boşluk gerçeğinden ~16 cm kısa çıkar.
// Robot yerinde dönebilsin diye gerçek boşluk ≥ ~40 cm olmalı → ölçülen ≥ 25 cm.
const float GEREKEN = 25;
const int ESIK = 30;                     // sonar > ESIK → boşluk
volatile long solSay = 0, sagSay = 0;
long solEski = 0, sagEski = 0;
int solYon = 1, sagYon = 1;
float x = 0, y = 0, th = 0;

void solKesme() { solSay++; }
void sagKesme() { sagSay++; }

void sur(int sol, int sag) {
  if (sol != 0) solYon = sol > 0 ? 1 : -1;
  if (sag != 0) sagYon = sag > 0 ? 1 : -1;
  motorlar(sol, sag);
}

void guncelle() {
  noInterrupts();
  long a = solSay, b = sagSay;
  interrupts();
  float dL = (a - solEski) * ADIM * solYon;
  float dR = (b - sagEski) * ADIM * sagYon;
  solEski = a; sagEski = b;
  float d = (dL + dR) / 2;
  float orta = th + (dL - dR) / ACIKLIK / 2;
  x += d * cos(orta);
  y += d * sin(orta);
  th += (dL - dR) / ACIKLIK;
}

float aciFark(float a) {
  while (a > PI) a -= 2 * PI;
  while (a < -PI) a += 2 * PI;
  return a;
}

void dur() {
  motorlar(0, 0);
  unsigned long t0 = millis();
  while (millis() - t0 < 150) guncelle();
}

// Yerinde dön. Atalet yüzünden robot durduktan sonra biraz daha döner:
// hedefe yaklaşırken yavaşla, durunca kalan hatayı kısa bir düzeltmeyle kapat (en çok 3 deneme).
void yoneDon(float hedef) {
  for (int deneme = 0; deneme < 3; deneme++) {
    unsigned long t0 = millis();
    while (millis() - t0 < 4000) {
      guncelle();
      float e = aciFark(hedef - th);
      if (abs(e) < 0.03) break;
      int h = abs(e) > 0.5 ? 140 : 110;
      if (e > 0) sur(h, -h); else sur(-h, h);
      delay(2);
    }
    dur();
    if (abs(aciFark(hedef - th)) < 0.05) break;
  }
}

// θ = 0 yönünde ileri/geri giderek x = hx noktasına gel (yön düzeltmeli)
void xeGit(float hx) {
  while (true) {
    guncelle();
    float kalan = hx - x;
    if (abs(kalan) < 0.8) break;
    int v = abs(kalan) < 10 ? 110 : 170;
    if (kalan < 0) v = -v;
    int duz = constrain(aciFark(0 - th) * 200, -50, 50);
    sur(v + duz, v - duz);                 // dönüş yalnız tekerlek farkına bağlı: geride de aynı işaret
  }
  dur();
}

void setup() {
  motorKur();
  pinMode(T_ON, OUTPUT); pinMode(E_ON, INPUT);
  pinMode(T_SAG, OUTPUT); pinMode(E_SAG, INPUT);
  pinMode(2, INPUT); pinMode(3, INPUT);
  attachInterrupt(digitalPinToInterrupt(2), solKesme, CHANGE);
  attachInterrupt(digitalPinToInterrupt(3), sagKesme, CHANGE);
  Serial.begin(9600);

  // 1) Kaldırım boyunca ilerle, boşlukları ölç
  bool bosta = false, arabaGordu = false;   // ilk araçtan önceki açık alan boşluk sayılmaz
  float bas = 0, bitis = 0;
  while (true) {
    guncelle();
    long sag = mesafe(T_SAG, E_SAG);
    if (sag <= ESIK) arabaGordu = true;
    if (!bosta && arabaGordu && sag > ESIK) { bosta = true; bas = x; }
    if (bosta && sag <= ESIK) {
      bosta = false;
      bitis = x;
      float L = bitis - bas;
      Serial.print("Bosluk: "); Serial.print(L, 1); Serial.println(" cm");
      if (L >= GEREKEN) break;               // uygun boşluk bulundu
      Serial.println("Dar, devam");
    }
    int duz = constrain(aciFark(0 - th) * 200, -50, 50);
    sur(150 + duz, 150 - duz);
    delay(5);
  }
  dur();
  // 2) Boşluğun ortasına geri gel
  xeGit((bas + bitis) / 2);
  // 3) Kaldırıma dön, ön sonarla yaklaş
  yoneDon(PI / 2);
  while (mesafe(T_ON, E_ON) > 4) { guncelle(); sur(110, 110); delay(5); }
  dur();
  // 4) Kaldırıma paralel ol
  yoneDon(0);
  Serial.print("Park edildi: x="); Serial.print(x, 1); Serial.print(" y="); Serial.println(y, 1);
}

void loop() {}
`;

function parkingBot() {
  const k = base(ROBOT_CODE.parking);
  const { c, b, P, W } = k;
  sonar(k, '11', '12', { x: 2, z: 12 });
  sonar(k, '4', '13', { x: 10, z: 6 });
  [
    ['2', -8],
    ['3', 8],
  ].forEach(([pin, x]) => {
    const e = c.addComponent('wheelenc', {}, { x, z: 16 });
    W(P(b, '5V'), P(e, 'VCC'), 'red');
    W(P(b, 'GND'), P(e, 'GND'), 'black');
    W(P(b, pin), P(e, 'D0'), pin === '2' ? 'blue' : 'green');
  });
  return c;
}

ROBOT_CODE.gyro = `// Jiroskopla kare: kaygan zeminde 100 cm’lik kare çiz.
// Düz gidişte yol enkoderden, yön MPU6050 jiroskobundan (getAngleZ: sola dönüş +, °).
// Kaygan zeminde yerinde dönerken tekerlekler kayar: enkoderin ölçtüğü açı gövdenin gerçek açısı değildir.
${MOTORS}
#include <Wire.h>
#include <MPU6050_light.h>
MPU6050 mpu(Wire);

const bool JIRO = true;                 // false: yönü yalnız enkoderle ölç (kaymaya açık)
const float ADIM = 20.73 / 40;          // CHANGE: turda 40 kenar
const float ACIKLIK = 13.0;
volatile long solSay = 0, sagSay = 0;
float hedefYon = 0;                     // MPU açısı cinsinden (°)

void solKesme() { solSay++; }
void sagKesme() { sagSay++; }

long oku(volatile long &n) { noInterrupts(); long v = n; interrupts(); return v; }

void dur(int ms) {
  motorlar(0, 0);
  unsigned long t0 = millis();
  while (millis() - t0 < ms) { mpu.update(); delay(5); }
}

// cm kadar düz git; yön hatasını jiroskopla düzelt
void ileri(float cm) {
  long a0 = oku(solSay), b0 = oku(sagSay);
  while (true) {
    mpu.update();
    float yol = ((oku(solSay) - a0) + (oku(sagSay) - b0)) / 2.0 * ADIM;
    if (yol >= cm) break;
    long dA = oku(solSay) - a0, dB = oku(sagSay) - b0;
    // + ise sola dönmek gerek. Enkoderle: sol tekerlek fazla gittiyse robot sağa sapmıştır
    float e = JIRO ? hedefYon - mpu.getAngleZ() : (dA - dB) * ADIM / ACIKLIK * 57.3;
    int duz = constrain(e * 8, -60, 60);
    int v = cm - yol < 15 ? 120 : 170;
    motorlar(v - duz, v + duz);
    delay(5);
  }
  dur(300);
}

// sağa derece kadar yerinde dön
void sagaDon(float derece) {
  hedefYon -= derece;
  if (JIRO) {
    for (int deneme = 0; deneme < 3; deneme++) {
      unsigned long t0 = millis();
      while (millis() - t0 < 4000) {
        mpu.update();
        float e = hedefYon - mpu.getAngleZ();
        if (abs(e) < 1.0) break;
        int h = abs(e) > 25 ? 150 : 115;
        if (e < 0) motorlar(h, -h); else motorlar(-h, h);
        delay(5);
      }
      dur(250);
      if (abs(hedefYon - mpu.getAngleZ()) < 2.0) break;
    }
  } else {
    // enkoder: her tekerlek (derece/360)·π·ACIKLIK kadar yol almalı
    float yay = derece / 360.0 * PI * ACIKLIK;
    long a0 = oku(solSay);
    while ((oku(solSay) - a0) * ADIM < yay) { mpu.update(); motorlar(150, -150); delay(5); }
    dur(250);
  }
}

void setup() {
  motorKur();
  pinMode(2, INPUT); pinMode(3, INPUT);
  attachInterrupt(digitalPinToInterrupt(2), solKesme, CHANGE);
  attachInterrupt(digitalPinToInterrupt(3), sagKesme, CHANGE);
  Serial.begin(9600);
  Wire.begin();
  mpu.begin();
  mpu.calcOffsets();                    // dururken jiroskop sıfırını ölç
  for (int k = 0; k < 4; k++) {
    ileri(100);
    if (k < 3) sagaDon(90);
    Serial.print("Köşe "); Serial.print(k + 1);
    Serial.print(": yön "); Serial.println(mpu.getAngleZ(), 1);
  }
}

void loop() {}
`;

function gyroBot() {
  const k = base(ROBOT_CODE.gyro);
  const { c, b, P, W } = k;
  const m = c.addComponent('mpu6050', {}, { x: -10, z: 4 });
  W(P(b, '5V'), P(m, 'VCC'), 'red');
  W(P(b, 'GND'), P(m, 'GND'), 'black');
  W(P(b, 'A4'), P(m, 'SDA'), 'blue');
  W(P(b, 'A5'), P(m, 'SCL'), 'yellow');
  [
    ['2', -8],
    ['3', 8],
  ].forEach(([pin, x]) => {
    const e = c.addComponent('wheelenc', {}, { x, z: 16 });
    W(P(b, '5V'), P(e, 'VCC'), 'red');
    W(P(b, 'GND'), P(e, 'GND'), 'black');
    W(P(b, pin), P(e, 'D0'), pin === '2' ? 'blue' : 'green');
  });
  return c;
}

ROBOT_CODE.light = `// Işığa giden robot (Braitenberg aracı): iki LDR öne, ±30° dışa bakar.
// LDR 5V'tan analog girişe, 1 kΩ toprağa: ışık arttıkça gerilim yükselir.
// Çapraz bağlantı: SAĞ göz daha parlaksa SOL teker hızlanır → robot ışığa döner.
${MOTORS}
const int SOL_GOZ = A0, SAG_GOZ = A1;
const int BAZ = 130;          // düz gidiş PWM
const float K = 0.6;          // dönüş kazancı (PWM / ADC farkı)
const int KARANLIK = 330;     // iki gözün toplamı bunun altındaysa ışık arkada: ara

void setup() {
  motorKur();
  Serial.begin(9600);
}

void loop() {
  int sol = analogRead(SOL_GOZ);
  int sag = analogRead(SAG_GOZ);
  if (sol + sag < KARANLIK) {
    motorlar(120, -120);                       // ışık görünmüyor: yerinde dön, ara
  } else {
    int d = constrain((sag - sol) * K, BAZ - 255, 255 - BAZ);   // hiçbir teker 255'i aşmasın
    motorlar(BAZ + d, BAZ - d);                // çapraz: sağ parlak → sol hızlı → sağa dön
  }
  Serial.print(sol); Serial.print(","); Serial.println(sag);
  delay(20);
}
`;

function lightBot() {
  const k = base(ROBOT_CODE.light);
  const { c, b, P, W } = k;
  [
    ['A0', -6, 'LDR1 (sol göz)'],
    ['A1', 6, 'LDR2 (sağ göz)'],
  ].forEach(([pin, x, label], i) => {
    const l = c.addComponent('ldr', { lux: 20 }, { x, z: 14 });
    l.label = label;
    const r = c.addComponent('resistor', { resistance: 1000 }, { x, z: 9 });
    W(P(b, '5V'), { id: l.id, t: 0 }, 'red');
    W({ id: l.id, t: 1 }, { id: r.id, t: 0 }, i ? 'green' : 'blue');
    W({ id: r.id, t: 1 }, P(b, 'GND'), 'black');
    W({ id: l.id, t: 1 }, P(b, pin), i ? 'green' : 'blue');
  });
  return c;
}

ROBOT_CODE.vacuum = `// Robot süpürge: tampon anahtarlarıyla çarp-dön + başta ve arada spiral.
// İki mikro anahtar önde (COM → GND, NO → pin; INPUT_PULLUP: basılıyken LOW).
// Hep aynı açıyla dönen robot aynı çizgileri tekrar süpürür; rastgele açı odayı karıştırır.
${MOTORS}
const int TAMPON_SOL = 2, TAMPON_SAG = 3;
const int HIZ = 230;
const int DONUS = 250;        // en kısa dönüş (ms)
const int RASTGELE = 150;     // dönüşe eklenen rastgele süre (ms); 0: hep aynı açı
int carpma = 0;
unsigned long sonCarpma = 0;

bool basili(int pin) { return digitalRead(pin) == LOW; }

// içten dışa spiral: dış teker hızlı, iç teker zamanla hızlanır (yarıçap büyür)
void spiral(unsigned long ms) {
  unsigned long t0 = millis();
  while (millis() - t0 < ms) {
    if (basili(TAMPON_SOL) || basili(TAMPON_SAG)) return;
    int ic = map(millis() - t0, 0, ms, 40, HIZ - 20);
    motorlar(HIZ, ic);
    delay(5);
  }
}

void setup() {
  motorKur();
  pinMode(TAMPON_SOL, INPUT_PULLUP);
  pinMode(TAMPON_SAG, INPUT_PULLUP);
  randomSeed(analogRead(A0));
  Serial.begin(9600);
  spiral(6000);
}

void loop() {
  bool sol = basili(TAMPON_SOL), sag = basili(TAMPON_SAG);
  if (sol || sag) {
    carpma++;
    motorlar(-150, -150); delay(220);                    // geri çekil
    int yon = sol && !sag ? 1 : (sag && !sol ? -1 : (random(2) ? 1 : -1));
    int sure = DONUS + random(RASTGELE + 1);
    if (millis() - sonCarpma < 1200) sure += 350;        // art arda çarpma: köşedeyiz, daha çok dön
    sonCarpma = millis();
    motorlar(170 * yon, -170 * yon);                     // sol çarptıysa sağa dön
    delay(sure);
    if (carpma % 12 == 0) spiral(5000);                  // arada açık alanı spiral süpür
    Serial.print("Çarpma: "); Serial.println(carpma);
  } else {
    motorlar(HIZ, HIZ);
  }
  delay(5);
}
`;

function vacuumBot() {
  const k = base(ROBOT_CODE.vacuum);
  const { c, b, P, W } = k;
  [
    ['2', -7, 'S1 (sol tampon)'],
    ['3', 7, 'S2 (sağ tampon)'],
  ].forEach(([pin, x, label]) => {
    const s = c.addComponent('microswitch', {}, { x, z: 16 });
    s.label = label;
    W(P(s, 'COM'), P(b, 'GND'), 'black');
    W(P(s, 'NO'), P(b, pin), pin === '2' ? 'blue' : 'green');
  });
  return c;
}

ROBOT_CODE.hillspeed = `// Tepede sabit hız: her tekerleğin hızını enkoderle ölç, PI ile 30 cm/s'te tut.
// Yokuşta motor zorlanır ve yavaşlar: hata büyür, I terimi PWM'i yükseltir.
// İnişte yerçekimi iter: hız artar, PI PWM'i düşürür (gerekirse fren).
${MOTORS}
const float ADIM = 20.73 / 40;     // CHANGE: turda 40 kenar → kenar başına cm
const float HEDEF = 30;            // cm/s
const float KP = 6.0, KI = 15.0;   // PWM / (cm/s), PWM / cm
const int ILERI = 95;              // düz zeminde ~24 cm/s veren taban PWM (ileri besleme)
const float YOL = 300;             // cm: sonra dur
volatile long solSay = 0, sagSay = 0;
float iSol = 0, iSag = 0;
float vSol = 0, vSag = 0;          // süzülmüş hızlar (cm/s)
long oncekiSol = 0, oncekiSag = 0;
float yol = 0;
unsigned long sonT = 0;

void solKesme() { solSay++; }
void sagKesme() { sagSay++; }

int pi(float v, float &integral) {
  float e = HEDEF - v;
  integral = constrain(integral + e * 0.1, -12, 12);    // sarma (windup) sınırı
  return constrain(ILERI + KP * e + KI * integral, -255, 255);
}

void setup() {
  motorKur();
  pinMode(2, INPUT); pinMode(3, INPUT);
  attachInterrupt(digitalPinToInterrupt(2), solKesme, CHANGE);
  attachInterrupt(digitalPinToInterrupt(3), sagKesme, CHANGE);
  Serial.begin(9600);
  sonT = millis();
}

void loop() {
  if (millis() - sonT < 100) return;           // 10 Hz denetim: 100 ms'de ~6 kenar
  float dt = (millis() - sonT) / 1000.0;
  sonT = millis();
  noInterrupts(); long a = solSay, b = sagSay; interrupts();
  // kenar sayımı kaba (kenar başına ~5 cm/s): yeni ölçümü eskisiyle harmanla (alçak geçiren süzgeç)
  vSol = 0.5 * vSol + 0.5 * (a - oncekiSol) * ADIM / dt;
  vSag = 0.5 * vSag + 0.5 * (b - oncekiSag) * ADIM / dt;
  oncekiSol = a; oncekiSag = b;
  yol += (vSol + vSag) / 2 * dt;
  if (yol >= YOL) { motorlar(0, 0); return; }
  motorlar(pi(vSol, iSol), pi(vSag, iSag));
  Serial.print(vSol); Serial.print(","); Serial.println(vSag);
}
`;

function hillSpeedBot() {
  const k = base(ROBOT_CODE.hillspeed);
  const { c, b, P, W } = k;
  [
    ['2', -8],
    ['3', 8],
  ].forEach(([pin, x]) => {
    const e = c.addComponent('wheelenc', {}, { x, z: 16 });
    W(P(b, '5V'), P(e, 'VCC'), 'red');
    W(P(b, 'GND'), P(e, 'GND'), 'black');
    W(P(b, pin), P(e, 'D0'), pin === '2' ? 'blue' : 'green');
  });
  return c;
}

ROBOT_CODE.convoy = `// Konvoy: çizgiyi izle, öndeki robotu 30 cm arayla takip et (adaptif hız, PID).
// Hata = ölçülen aralık − 30. Uzaklaşınca hızlan, yaklaşınca yavaşla; I terimi lider sabit
// hızla giderken gereken PWM'i (kalıcı hatayı) kendisi bulur, D yaklaşma hızına tepki verir.
${MOTORS}${SONAR}
const int SOL = 2, SAG = 3;
const int TRIG = 11, ECHO = 12;
const float HEDEF = 30;                 // cm
const float KP = 5.0, KI = 3.0, KD = 2.0;
float integral = 0, oncekiHata = 0;
int hiz = 0;
unsigned long sonOlcum = 0;

void setup() {
  motorKur();
  pinMode(SOL, INPUT); pinMode(SAG, INPUT);
  pinMode(TRIG, OUTPUT); pinMode(ECHO, INPUT);
  Serial.begin(9600);
}

void loop() {
  unsigned long simdi = millis();
  if (simdi - sonOlcum >= 40) {          // 25 Hz hız denetimi
    float dt = (simdi - sonOlcum) / 1000.0;
    sonOlcum = simdi;
    long d = mesafe(TRIG, ECHO);
    float hata = min(d, 80L) - HEDEF;
    integral = constrain(integral + hata * dt, -30, 60);   // sarmayı (windup) sınırla
    float turev = (hata - oncekiHata) / dt;
    oncekiHata = hata;
    hiz = constrain(KP * hata + KI * integral + KD * turev, 0, 230);
    if (d < 12) { hiz = 0; integral = min(integral, 0.0); } // çok yakın: hemen dur
  }
  bool s = digitalRead(SOL), r = digitalRead(SAG);
  if (hiz < 25)     motorlar(0, 0);
  else if (s && !r) motorlar(-hiz / 2, hiz + 20);
  else if (!s && r) motorlar(hiz + 20, -hiz / 2);
  else              motorlar(hiz, hiz);
  delay(2);
}
`;

function convoyBot() {
  const k = base(ROBOT_CODE.convoy);
  const { c, b, P, W } = k;
  [
    ['2', -6],
    ['3', 2],
  ].forEach(([pin, x]) => {
    const s = c.addComponent('tcrt5000', {}, { x, z: 10 });
    W(P(b, '5V'), P(s, 'VCC'), 'red');
    W(P(b, 'GND'), P(s, 'GND'), 'black');
    W(P(b, pin), P(s, 'OUT'), pin === '2' ? 'blue' : 'green');
  });
  sonar(k, '11', '12', { x: -2, z: 14 });
  return c;
}

export const ROBOT_PROJECTS = [
  { group: G, name: 'Çizgi izleyen robot', build: lineFollower, robot: { track: 'oval' } },
  { group: G, name: 'Engelden kaçan robot', build: obstacleAvoider, robot: { track: 'obstacles' } },
  { group: G, name: 'Labirent çözen robot', build: mazeSolver, robot: { track: 'maze' } },
  { group: G, name: 'Mini sumo robotu', build: sumoBot, robot: { track: 'sumo' } },
  { group: G, name: 'Denge robotu (ters sarkaç)', build: balanceBot, robot: { track: 'balance' } },
  { group: G, name: 'Bluetooth kumandalı araba', build: btCar, robot: { track: 'free' } },
  { group: G, name: 'Joystick ile robot kol', build: armJoystick, robot: { track: 'arm' } },
  { group: G, name: 'Robot kol: ters kinematikle al-bırak', build: armAuto, robot: { track: 'arm' } },
  { group: G, name: 'Robot kol: renk sensörüyle ayıklama', build: armSort, robot: { track: 'armsort' } },
  { group: G, name: 'Robot kol: üç küplük kule', build: armStack, robot: { track: 'armstack' } },
  { group: G, name: 'PID çizgi izleyen (5\'li dizi)', build: pidLine, robot: { track: 'scurve' } },
  { group: G, name: 'Enkoderle 1 m + 90° dönüş', build: encoderBot, robot: { track: 'free' } },
  { group: G, name: 'Tarayan radarlı engelden kaçan', build: radarBot, robot: { track: 'obstacles' } },
  { group: G, name: 'Çizgi labirenti çözen robot (sol el kuralı)', build: lineMazeBot, robot: { track: 'linemaze' } },
  { group: G, name: 'Çizgi labirenti: öğren ve kısa yoldan git (2 tur)', build: lineMaze2Bot, robot: { track: 'linemaze2' } },
  { group: G, name: 'Çizgide engel: dolaş ve çizgiye dön', build: lineBlockBot, robot: { track: 'lineblock' } },
  { group: G, name: 'Koridor ortası: iki yan sonarla PD', build: corridorBot, robot: { track: 'corridor' } },
  { group: G, name: 'Konvoy: lideri 30 cm arayla takip (PID)', build: convoyBot, robot: { track: 'convoy' } },
  { group: G, name: 'Odometri: enkoderle üç nokta ve eve dönüş', build: odometryBot, robot: { track: 'odometry' } },
  { group: G, name: 'Paralel park: yan sonarla boşluk ölçme', build: parkingBot, robot: { track: 'parking' } },
  { group: G, name: 'Jiroskopla kare: kaygan zeminde yön tutma', build: gyroBot, robot: { track: 'gyrosquare' } },
  { group: G, name: 'Işığa giden robot: iki LDR ile Braitenberg aracı', build: lightBot, robot: { track: 'light' } },
  { group: G, name: 'Robot süpürge: tamponla çarp-dön ve spiral', build: vacuumBot, robot: { track: 'vacuum' } },
  { group: G, name: 'Tepede sabit hız: enkoder + PI hız denetimi', build: hillSpeedBot, robot: { track: 'hillspeed' } },
];
