// Robot dünyası projeleri, ikinci bölüm: görev pistleri (src/robot/tasks.js).
// Kalıp presets-robot.js ile aynı: Uno + L298N + 2 TT motor + 2S Li-ion (7,4 V) + sensörler.
import { MOTORS, SONAR, base, sonar, armBase } from './presets-robot.js';

const G = 'Robotlar';

// ---------------------------------------------------------------- ortak kod parçaları

const ENC = `
const float ADIM = 20.73 / 40;          // teker çevresi / turdaki kenar sayısı (cm)
volatile long solSay = 0, sagSay = 0;
void solKesme() { solSay++; }
void sagKesme() { sagSay++; }
long oku(volatile long &n) { noInterrupts(); long v = n; interrupts(); return v; }

void enkoderKur() {
  pinMode(2, INPUT); pinMode(3, INPUT);
  attachInterrupt(digitalPinToInterrupt(2), solKesme, CHANGE);
  attachInterrupt(digitalPinToInterrupt(3), sagKesme, CHANGE);
}
`;

const GYRO = `
#include <Wire.h>
#include <MPU6050_light.h>
MPU6050 mpu(Wire);
float hedefYon = 0;                     // tutulacak yön (°, sola dönüş +)

void jiroKur() { Wire.begin(); mpu.begin(); mpu.calcOffsets(); }

void dur(int ms) {
  motorlar(0, 0);
  unsigned long t0 = millis();
  while (millis() - t0 < ms) { mpu.update(); delay(5); }
}
`;

// jiroskopla dönüş (sola +) ve enkoderle düz gidiş: kalem, mikro fare ortak kullanır
const MOVE = `
void ileri(float cm) {
  long a0 = oku(solSay), b0 = oku(sagSay);
  while (true) {
    mpu.update();
    float yol = ((oku(solSay) - a0) + (oku(sagSay) - b0)) / 2.0 * ADIM;
    float kalan = cm - yol;
    if (kalan <= 0.6) break;            // frenleme payı
    int v = kalan < 12 ? 95 : 150;
    int duz = constrain((hedefYon - mpu.getAngleZ()) * 8, -60, 60);
    motorlar(v - duz, v + duz);
    delay(5);
  }
  dur(200);
}

void don(float derece) {                // + sola, − sağa
  hedefYon += derece;
  for (int deneme = 0; deneme < 3; deneme++) {
    unsigned long t0 = millis();
    while (millis() - t0 < 3000) {
      mpu.update();
      float e = hedefYon - mpu.getAngleZ();
      if (abs(e) < 1.0) break;
      int h = abs(e) > 30 ? 140 : 105;
      if (e > 0) motorlar(-h, h); else motorlar(h, -h);
      delay(5);
    }
    dur(200);
    if (abs(hedefYon - mpu.getAngleZ()) < 2.0) break;
  }
}
`;

const ARRAY = `
const int S[] = {A0, A1, A2, A3, A4};
const int AGIRLIK[] = {-2, -1, 0, 1, 2};
int deger[5];
int siyah = 0;                          // kaç sensör siyah görüyor?
float konum = 0;                        // çizginin yeri: −2 (sol) … +2 (sağ)

void cizgiOku() {
  long toplam = 0, agirlikli = 0;
  siyah = 0;
  for (int i = 0; i < 5; i++) {
    deger[i] = max(0, analogRead(S[i]) - 100);   // beyaz ≈ 100, siyah ≈ 900: beyazı sıfıra çek
    if (deger[i] > 400) siyah++;
    toplam += deger[i];
    agirlikli += (long)deger[i] * AGIRLIK[i];
  }
  if (toplam > 150) konum = agirlikli / (float)toplam;   // çizgi yoksa son konum kalır
}
`;

export const ROBOT2_CODE = {};

ROBOT2_CODE.kalem = `// Kalemli robot: servo kalemi indirip kaldırır, komut listesi evi çizer.
// Kalem tekerlek ekseninin tam ortasında: robot yerinde dönünce nokta kaymaz.
${MOTORS}#include <Servo.h>
Servo kalem;
${ENC}${GYRO}${MOVE}
// her satır: önce kaç derece dön (sola +), sonra kaç cm git, kalem yerde mi?
const float KOMUT[][3] = {
  {   0, 80,   1 },                     // sol duvar
  { -45, 56.6, 1 },                     // çatının sol yanı
  { -90, 56.6, 1 },                     // çatının sağ yanı
  { -45, 80,   1 },                     // sağ duvar
  { -90, 30,   1 },                     // taban (kapıya kadar)
  { -90, 40,   1 },                     // kapının sağ kenarı
  {  90, 20,   1 },                     // kapının üstü
  {  90, 40,   1 },                     // kapının sol kenarı
  { -90, 30,   1 },                     // tabanın kalanı
  { -90, 80,   0 },                     // kalem havada: kirişin başına git
  { -90, 80,   1 }                      // çatı altındaki kiriş
};
const int ADET = 11;

void kalemKoy(bool asagi) {
  kalem.write(asagi ? 20 : 90);
  dur(250);                             // servonun varmasını bekle
}

void setup() {
  motorKur(); enkoderKur();
  kalem.attach(4);
  Serial.begin(9600);
  jiroKur();
  kalemKoy(false);
  for (int i = 0; i < ADET; i++) {
    don(KOMUT[i][0]);
    kalemKoy(KOMUT[i][2] > 0);
    ileri(KOMUT[i][1]);
    kalemKoy(false);
    Serial.print("Çizgi "); Serial.print(i + 1); Serial.print("/"); Serial.println(ADET);
  }
  Serial.println("Resim bitti");
}

void loop() {}
`;

ROBOT2_CODE.masa = `// Masa kenarı: iki TCRT5000 öne ve aşağı bakar. Altında tabla varsa yansıma gelir (LOW);
// boşlukta yansıma yoktur (HIGH). Kenarı gören robot hemen durur, geri çekilir ve döner.
${MOTORS}
const int SOL = 2, SAG = 3;
const int HIZ = 120;                    // kenarı görünce 2–3 cm daha kayar; sensörler önde olduğu için pay kalır

void setup() {
  motorKur();
  pinMode(SOL, INPUT); pinMode(SAG, INPUT);
  Serial.begin(9600);
  randomSeed(7);
}

void kacin(int yon) {                   // yon: +1 sağa, −1 sola dön
  motorlar(-150, -150); delay(330);     // önce geri: kenardan uzaklaş
  motorlar(150 * yon, -150 * yon);
  delay(random(260, 560));              // yaklaşık 95–195° arası rastgele açı: her yere uğrar
}

void loop() {
  bool s = digitalRead(SOL), r = digitalRead(SAG);
  if (s || r) {
    Serial.println(s && r ? "kenar: ön" : s ? "kenar: sol" : "kenar: sağ");
    kacin(s ? 1 : -1);                  // kenar soldaysa sağa kaç
  } else {
    motorlar(HIZ, HIZ);
  }
  delay(2);
}
`;

ROBOT2_CODE.trafik = `// Trafik ışığı: çizgiyi iki TCRT5000 ile izle, ışıklı panelin rengini TCS34725 ile oku.
// Kırmızı ya da sarıda panelin başında dur, yeşil yanınca devam et.
${MOTORS}#include <Wire.h>
#include <Adafruit_TCS34725.h>
Adafruit_TCS34725 renk;

const int SOL = 2, SAG = 3;
const int HIZ = 140;
enum Durum { SUR, BEKLE };
Durum durum = SUR;
unsigned long sonRenk = 0;
char panel = '-';                       // '-' panel yok, K kırmızı, S sarı, Y yeşil

char renkOku() {
  long r = renk.readRed(), g = renk.readGreen(), b = renk.readBlue();
  long t = r + g + b;
  if (t == 0) return '-';
  int R = r * 100 / t, Gr = g * 100 / t;   // parlaklıktan bağımsız yüzdeler
  if (R > 55) return 'K';
  if (Gr > 50) return 'Y';
  if (R > 42 && Gr > 33) return 'S';
  return '-';                           // beyaz zemin: üç renk de %33
}

void setup() {
  motorKur();
  pinMode(SOL, INPUT); pinMode(SAG, INPUT);
  Serial.begin(9600);
  renk.begin();
}

void cizgiIzle() {
  bool s = digitalRead(SOL), r = digitalRead(SAG);
  if (s && !r)      motorlar(-60, HIZ + 20);
  else if (!s && r) motorlar(HIZ + 20, -60);
  else              motorlar(HIZ, HIZ);
}

void loop() {
  if (millis() - sonRenk >= 40) {       // saniyede 25 renk okuması
    sonRenk = millis();
    char yeni = renkOku();
    // panele girdiğimiz anda karar ver: yeşilse geç, değilse bekle
    if (durum == SUR && panel == '-' && (yeni == 'K' || yeni == 'S')) { durum = BEKLE; Serial.println("DUR"); }
    if (durum == BEKLE && yeni == 'Y') { durum = SUR; Serial.println("GEC"); }
    panel = yeni;
  }
  if (durum == BEKLE) motorlar(0, 0);
  else cizgiIzle();
  delay(2);
}
`;

ROBOT2_CODE.yangin = `// İtfaiye robotu: iki alev sensörüyle mumu bul, yaklaş, fanla söndür.
// Alev sensörünün AO çıkışı alev yaklaştıkça DÜŞER; kolay okunsun diye 1023'ten çıkarırız.
${MOTORS}${SONAR}
const int ALEV_SOL = A0, ALEV_SAG = A1;
const int TRIG = 11, ECHO = 12, FAN = 4;
const int SEZ = 80;                     // bu değerin üstü: ortada bir alev var
const int YAKIN = 27;                   // cm: üfleme uzaklığı
const int ENGEL = 50;                   // cm: bundan yakın duvardan ve sönmüş mumdan kaç

enum Durum { ARA, YAKLAS, SONDUR };
Durum durum = ARA;
int sayac = 0;
unsigned long sonBakis = 0;

int alev(int pin) { return 1023 - analogRead(pin); }
int guclu() { return max(alev(ALEV_SOL), alev(ALEV_SAG)); }

void setup() {
  motorKur();
  pinMode(TRIG, OUTPUT); pinMode(ECHO, INPUT);
  pinMode(FAN, OUTPUT);
  Serial.begin(9600);
  randomSeed(3);
}

void cevreyeBak() {                     // yerinde bir tur dön; alevi görünce hemen bırak
  unsigned long t0 = millis();
  motorlar(140, -140);
  while (millis() - t0 < 1200 && guclu() <= SEZ) delay(15);
  motorlar(0, 0);
  sonBakis = millis();
}

void acigaDon() {                       // rastgele bir yöne, önü açılana kadar dön
  int yon = random(2) ? 1 : -1;
  motorlar(-130, -130); delay(150);
  motorlar(140 * yon, -140 * yon); delay(random(150, 450));
  unsigned long t0 = millis();
  while (millis() - t0 < 1200 && mesafe(TRIG, ECHO) < ENGEL + 20) delay(15);
}

void engeliDolas() {                    // iki yana bak, açık olan yandan ilerle
  motorlar(-130, -130); delay(200);
  motorlar(-130, 130); delay(220); motorlar(0, 0); delay(80);
  long sol = mesafe(TRIG, ECHO);
  motorlar(130, -130); delay(400); motorlar(0, 0); delay(80);
  long sag = mesafe(TRIG, ECHO);
  if (sol > sag) { motorlar(-130, 130); delay(400); }
  motorlar(130, 130); delay(500);
}

void loop() {
  int s = alev(ALEV_SOL), r = alev(ALEV_SAG);
  int guc = max(s, r);
  long d = mesafe(TRIG, ECHO);

  switch (durum) {
    case ARA:                           // alev yok: engelden kaçarak dolaş, arada bir çevrene bak
      if (guc > SEZ) { durum = YAKLAS; Serial.println("ALEV GORULDU"); break; }
      if (millis() - sonBakis > 2500) { cevreyeBak(); break; }
      if (d < ENGEL) acigaDon();
      else motorlar(140, 140);
      break;

    case YAKLAS: {                      // iki sensörün farkı yönü verir
      if (guc < SEZ - 25) { durum = ARA; break; }
      if (d < YAKIN && guc > 380) { motorlar(0, 0); durum = SONDUR; Serial.println("SONDUR"); break; }
      if (d < 20) { motorlar(-130, -130); delay(200); break; }    // fazla yaklaştım
      int fark = constrain((r - s) * 60L / (guc + 1), -60, 60);   // orana bak: uzakta da yakında da çalışır
      if (abs(fark) > 35) motorlar(3 * fark, -3 * fark);          // alev yanda: önce yerinde ona dön
      else if (d < ENGEL && guc < 300) engeliDolas();             // alev uzak, önüm dolu: köşe ya da sönmüş mum
      else motorlar(115 + fark, 115 - fark);
      break;
    }

    case SONDUR:
      digitalWrite(FAN, HIGH);
      motorlar(0, 0);
      if (s > r + 25) motorlar(-95, 95);          // alevi ortala
      else if (r > s + 25) motorlar(95, -95);
      if (guc < 200) {                  // alev söndü
        delay(300);
        digitalWrite(FAN, LOW);
        sayac++;
        Serial.print("Sönen mum: "); Serial.println(sayac);
        motorlar(-140, -140); delay(450);         // sönmüş mumdan uzaklaş
        motorlar(140, -140); delay(450);          // ve sırtını dön
        cevreyeBak();
        durum = ARA;
      }
      break;
  }
  delay(15);
}
`;

ROBOT2_CODE.mikrofare = `// Mikro fare: 6 × 6 labirenti taşma (flood fill) algoritmasıyla çözer.
// 1. tur: git, duvarları gör, haritayı güncelle. 2. tur: öğrendiği haritayla en kısa yoldan git.
${MOTORS}${SONAR}${ENC}${GYRO}
const int N = 6;
const float HUCRE = 40;                 // cm
const int T_ON = 11, E_ON = 12, T_SAG = A0, E_SAG = A1, T_SOL = A2, E_SOL = A3;

// yönler: 0 kuzey, 1 doğu, 2 güney, 3 batı
const int DX[] = {0, 1, 0, -1};
const int DY[] = {1, 0, -1, 0};
byte duvar[N][N];                       // her yön için bir bit
byte uzak[N][N];                        // hedefe kaç hücre kaldı
int kx = 0, ky = 0, yon = 0;

bool hedefMi(int x, int y) { return (x == 2 || x == 3) && (y == 2 || y == 3); }

void duvarKoy(int x, int y, int d) {
  duvar[x][y] |= 1 << d;
  int a = x + DX[d], b = y + DY[d];
  if (a >= 0 && b >= 0 && a < N && b < N) duvar[a][b] |= 1 << ((d + 2) % 4);   // komşunun da duvarı
}

// Taşma: hedeften başla, su gibi yayıl. Duvarı bilinmeyen kenar açık sayılır (iyimser).
void tasma() {
  int kuyruk[N * N];
  int bas = 0, son = 0;
  for (int x = 0; x < N; x++) for (int y = 0; y < N; y++) {
    uzak[x][y] = 255;
    if (hedefMi(x, y)) { uzak[x][y] = 0; kuyruk[son++] = x * N + y; }
  }
  while (bas < son) {
    int k = kuyruk[bas++];
    int x = k / N, y = k % N;
    for (int d = 0; d < 4; d++) {
      if (duvar[x][y] & (1 << d)) continue;
      int a = x + DX[d], b = y + DY[d];
      if (a < 0 || b < 0 || a >= N || b >= N) continue;
      if (uzak[a][b] != 255) continue;
      uzak[a][b] = uzak[x][y] + 1;
      kuyruk[son++] = a * N + b;
    }
  }
}

void duvarlariGor() {
  if (mesafe(T_ON, E_ON) < 22)  duvarKoy(kx, ky, yon);
  if (mesafe(T_SAG, E_SAG) < 24) duvarKoy(kx, ky, (yon + 1) % 4);
  if (mesafe(T_SOL, E_SOL) < 24) duvarKoy(kx, ky, (yon + 3) % 4);
}

void don(float derece) {                // + sola, − sağa
  hedefYon += derece;
  for (int deneme = 0; deneme < 2; deneme++) {
    unsigned long t0 = millis();
    while (millis() - t0 < 2500) {
      mpu.update();
      float e = hedefYon - mpu.getAngleZ();
      if (abs(e) < 1.5) break;
      int h = abs(e) > 35 ? 150 : 105;
      if (e > 0) motorlar(-h, h); else motorlar(h, -h);
      delay(4);
    }
    dur(120);
    if (abs(hedefYon - mpu.getAngleZ()) < 3) break;
  }
}

// n hücre ileri; yan duvar varsa ortalan, önde duvar varsa ona göre dur
void hucreGit(int n, int hiz) {
  long a0 = oku(solSay), b0 = oku(sagSay);
  float hedef = n * HUCRE;
  int say = 0;
  float kay = 0;
  while (true) {
    mpu.update();
    float yol = ((oku(solSay) - a0) + (oku(sagSay) - b0)) / 2.0 * ADIM;
    float kalan = hedef - yol;
    if (++say % 6 == 0) {               // yan duvarlara bak: ortadan sapma
      long r = mesafe(T_SAG, E_SAG), l = mesafe(T_SOL, E_SOL);
      kay = 0;
      if (r < 22 && l < 22) kay = (l - r) / 2.0;
      else if (r < 22) kay = 13 - r;
      else if (l < 22) kay = l - 13;
      long f = mesafe(T_ON, E_ON);
      if (kalan < 20 && f < 30) kalan = f - 12;   // öndeki duvar enkoderden güvenilir
      if (kalan <= 0.8) break;
    }
    if (kalan <= 0.8) break;
    int v = kalan < 14 ? 105 : hiz;
    // sapma sağdaysa (kay > 0 → soldaki boşluk büyük) biraz sola yönel
    float e = hedefYon + constrain(kay * 3, -12, 12) - mpu.getAngleZ();
    int duz = constrain(e * 6, -55, 55);
    motorlar(v - duz, v + duz);
    delay(4);
  }
  dur(90);
}

int enIyiYon() {                        // en küçük uzaklıktaki açık komşu; eşitlikte düz git
  int en = 255, sec = yon;
  int sira[] = {0, 1, 3, 2};
  for (int i = 0; i < 4; i++) {
    int d = (yon + sira[i]) % 4;
    if (duvar[kx][ky] & (1 << d)) continue;
    int a = kx + DX[d], b = ky + DY[d];
    if (a < 0 || b < 0 || a >= N || b >= N) continue;
    if (uzak[a][b] < en) { en = uzak[a][b]; sec = d; }
  }
  return sec;
}

void yoneDon(int d) {
  int f = (d - yon + 4) % 4;
  if (f == 1) don(-90);
  else if (f == 3) don(90);
  else if (f == 2) don(180);
  yon = d;
}

void tur(bool ogren, int hiz) {
  kx = 0; ky = 0; yon = 0;
  int adim = 0;
  while (!hedefMi(kx, ky)) {
    if (ogren) duvarlariGor();
    tasma();
    int d = enIyiYon();
    yoneDon(d);
    int n = 1;
    if (!ogren) {                       // hızlı tur: aynı yöndeki hücreleri tek seferde geç
      int x = kx + DX[d], y = ky + DY[d];
      while (!hedefMi(x, y) && !(duvar[x][y] & (1 << d)) && uzak[x + DX[d]][y + DY[d]] == uzak[x][y] - 1) { x += DX[d]; y += DY[d]; n++; }
    }
    hucreGit(n, hiz);
    kx += DX[d] * n; ky += DY[d] * n;
    adim += n;
    Serial.print(kx); Serial.print(","); Serial.print(ky); Serial.print(" uzaklik "); Serial.println(uzak[kx][ky]);
  }
  Serial.print(ogren ? "Kesif: " : "Hizli tur: "); Serial.print(adim); Serial.println(" hucre");
}

void setup() {
  motorKur(); enkoderKur();
  pinMode(T_ON, OUTPUT); pinMode(E_ON, INPUT);
  pinMode(T_SAG, OUTPUT); pinMode(E_SAG, INPUT);
  pinMode(T_SOL, OUTPUT); pinMode(E_SOL, INPUT);
  Serial.begin(9600);
  jiroKur();
  for (int i = 0; i < N; i++) {         // dış duvarlar baştan belli
    duvarKoy(i, 0, 2); duvarKoy(i, N - 1, 0); duvarKoy(0, i, 3); duvarKoy(N - 1, i, 1);
  }
  duvarKoy(0, 0, 1);                    // başlangıç hücresi yalnız kuzeye açık
  tur(true, 150);
  dur(2500);                            // hedefte bekle: robot başlangıca taşınır
  hedefYon = mpu.getAngleZ();
  tur(false, 200);
  dur(500);
}

void loop() { motorlar(0, 0); }
`;

ROBOT2_CODE.depo = `// Depo hattı: çizgiyi 5'li diziyle izle (PD), enine şeritleri say, sipariş listesindeki istasyonda dur.
${MOTORS}${ARRAY}
const int LED = 13, BUZZER = 4;
const int SIPARIS[] = {3, 1, 4};        // gidilecek istasyonlar, sırayla
const int SIPARIS_SAYISI = 3;
const int ISTASYON = 5;                 // hattaki istasyon sayısı

const int HIZ = 140;
const float KP = 55, KD = 260;
float onceki = 0;
int sayac = 0;                          // son geçilen istasyon
int sira = 0;                           // listedeki yerimiz
unsigned long sonSerit = 0;

void setup() {
  motorKur();
  pinMode(LED, OUTPUT); pinMode(BUZZER, OUTPUT);
  Serial.begin(9600);
}

void teslim() {
  motorlar(0, 0);
  digitalWrite(LED, HIGH);
  tone(BUZZER, 1200, 200);
  Serial.print("Teslim: istasyon "); Serial.println(sayac);
  delay(2000);
  digitalWrite(LED, LOW);
  sira++;
}

void loop() {
  cizgiOku();
  // enine şerit: beş sensörün hepsi siyah. 700 ms içinde aynı şeridi ikinci kez sayma
  if (siyah == 5 && (sonSerit == 0 || millis() - sonSerit > 700)) {
    sonSerit = millis();
    sayac = sayac % ISTASYON + 1;       // 1, 2, 3, 4, 5, 1, …
    Serial.print("Istasyon "); Serial.println(sayac);
    if (sira < SIPARIS_SAYISI && sayac == SIPARIS[sira]) { teslim(); sonSerit = millis(); }
  }
  if (sira >= SIPARIS_SAYISI) { motorlar(0, 0); return; }

  if (siyah >= 4) { motorlar(HIZ, HIZ); delay(3); return; }   // şeridin üstünde düz geç
  float d = konum - onceki;
  onceki = konum;
  int duz = constrain(KP * konum + KD * d, -160, 160);
  motorlar(HIZ + duz, HIZ - duz);
  delay(10);                            // D için ölçümler eşit aralıklı olsun
}
`;

ROBOT2_CODE.kutular = `// Ringi boşalt: yerinde dönerek en yakın kutuyu ara, üstüne sür, çizgiyi görünce geri çekil.
${MOTORS}${SONAR}
const int SOL = 2, SAG = 3, TRIG = 11, ECHO = 12;
const int MENZIL = 62;                  // cm: ortadan bakınca ringin içindeki kutular bundan yakındır
int bos = 0;                            // üst üste kaç ölçümde kutu yok

bool cizgide() { return digitalRead(SOL) || digitalRead(SAG); }

void setup() {
  motorKur();
  pinMode(SOL, INPUT); pinMode(SAG, INPUT);
  pinMode(TRIG, OUTPUT); pinMode(ECHO, INPUT);
  Serial.begin(9600);
}

void loop() {
  long d = mesafe(TRIG, ECHO);
  if (d < MENZIL) {                     // bir kenarını gördük: kutunun ortasını bul
    bos = 0;
    unsigned long t0 = millis();
    long en = d;
    while (d < MENZIL && millis() - t0 < 1500) {
      en = min(en, d);
      delay(12);
      d = mesafe(TRIG, ECHO);
    }
    unsigned long sure = millis() - t0; // koni kutuyu bu kadar süre gördü
    delay(120);                         // kenarı biraz geç, sonra ters yöne dön
    motorlar(-95, 95);
    t0 = millis();
    while (mesafe(TRIG, ECHO) >= MENZIL && millis() - t0 < 1200) delay(12);
    delay(sure / 2);                    // koninin yarısı: kutu tam karşımızda
    motorlar(0, 0); delay(120);
    Serial.print("Kutu "); Serial.print(en); Serial.println(" cm");
    t0 = millis();
    while (!cizgide()) { motorlar(170, 170); delay(2); }
    delay(150);                         // kutu çizgiyi tam geçsin
    sure = millis() - t0;
    motorlar(-170, -170); delay(sure);  // gittiğin kadar geri: yeniden ortadasın
    motorlar(0, 0); delay(150);
  } else if (++bos > 220) {             // tam tur döndük, kimse yok: yer değiştir
    bos = 0;
    motorlar(150, 150);
    unsigned long t0 = millis();
    while (millis() - t0 < 500 && !cizgide()) delay(2);
    motorlar(-150, -150); delay(200);
  } else {
    motorlar(95, -95);                  // ara: yavaşça sağa dön
  }
  delay(12);
}
`;

ROBOT2_CODE.izgara = `// Izgara: çizgileri yol, kavşakları koordinat olarak kullan. Kavşak sayarak (x, y) noktasına git.
${MOTORS}${ARRAY}
const int HEDEF[][2] = { {3, 1}, {1, 3}, {4, 2}, {0, 0} };
const int HEDEF_SAYISI = 4;
const int HIZ = 130;
int x = -1, y = 0;                      // başlangıç (0,0) kavşağının bir adım solunda
int yon = 1;                            // 0 kuzey (+y), 1 doğu (+x), 2 güney, 3 batı

bool kavsak() { return siyah >= 3; }     // kendi çizgimiz en çok iki sensörü karartır; üçü birden siyahsa enine çizgi var

void izle() {
  int duz = constrain(32 * konum, -110, 110);
  motorlar(HIZ + duz, HIZ - duz);
}

// sonraki kavşağa kadar git ve tekerlek ekseni kavşağın üstüne gelsin
void birKavsak() {
  cizgiOku();
  while (kavsak()) { motorlar(HIZ, HIZ); delay(3); cizgiOku(); }   // bulunduğumuz kavşaktan çık
  while (!kavsak()) { izle(); delay(3); cizgiOku(); }
  motorlar(HIZ, HIZ); delay(210);       // dizi 9 cm önde: eksen kavşağa gelsin
  motorlar(0, 0); delay(120);
  if (yon == 0) y++; else if (yon == 1) x++; else if (yon == 2) y--; else x--;
  Serial.print("("); Serial.print(x); Serial.print(","); Serial.print(y); Serial.println(")");
}

void saga() {                           // çizgiden ayrıl, sonra yeni çizgi ortaya gelene dek dön
  motorlar(125, -125); delay(260);
  do { delay(2); cizgiOku(); } while (deger[2] < 400);
  motorlar(0, 0); delay(120);
  yon = (yon + 1) % 4;
}
void sola() {
  motorlar(-125, 125); delay(260);
  do { delay(2); cizgiOku(); } while (deger[2] < 400);
  motorlar(0, 0); delay(120);
  yon = (yon + 3) % 4;
}

void yoneDon(int h) {
  int f = (h - yon + 4) % 4;
  if (f == 3) { sola(); return; }
  while (yon != h) saga();
}

void git(int hx, int hy) {              // önce x, sonra y (Manhattan yolu)
  if (x != hx) yoneDon(hx > x ? 1 : 3);
  while (x != hx) birKavsak();
  if (y != hy) yoneDon(hy > y ? 0 : 2);
  while (y != hy) birKavsak();
}

void setup() {
  motorKur();
  Serial.begin(9600);
  birKavsak();                          // (0,0)
  for (int i = 0; i < HEDEF_SAYISI; i++) {
    git(HEDEF[i][0], HEDEF[i][1]);
    Serial.print("HEDEF "); Serial.print(HEDEF[i][0]); Serial.print(","); Serial.println(HEDEF[i][1]);
    motorlar(0, 0); delay(600);
  }
}

void loop() {}
`;

ROBOT2_CODE.ada = `// Duvar izleme (PD): sağdaki sonar duvarı 20 cm'de tutar. Duvar biterse köşeyi kavisle döner.
${MOTORS}${SONAR}
const int T_ON = 11, E_ON = 12, T_SAG = 3, E_SAG = 4;
const float HEDEF = 20;                 // cm
const float KP = 5, KD = 600;           // KD küçükse robot duvar boyunca dalgalanır (90 ile 14–28 cm arası)
const int HIZ = 140;
float onceki = 0;

void setup() {
  motorKur();
  pinMode(T_ON, OUTPUT); pinMode(E_ON, INPUT);
  pinMode(T_SAG, OUTPUT); pinMode(E_SAG, INPUT);
  Serial.begin(9600);
}

void loop() {
  long on = mesafe(T_ON, E_ON);
  long sag = mesafe(T_SAG, E_SAG);
  if (on < 26) {                        // iç köşe: önü kapalı → sola dön
    motorlar(-120, 120);
    onceki = 0;
  } else if (sag > 45) {                // dış köşe: duvar bitti → sağa geniş kavis
    motorlar(165, 72);
    onceki = 0;
  } else {
    float hata = sag - HEDEF;           // + ise duvardan uzağız → sağa yaklaş
    float turev = hata - onceki;
    onceki = hata;
    int duz = constrain(KP * hata + KD * turev / 10, -55, 55);
    motorlar(HIZ + duz, HIZ - duz);
    Serial.println(sag);
  }
  delay(15);
}
`;

ROBOT2_CODE.rota = `// Saf takip (pure pursuit): robot konumunu enkoder + jiroskopla hesaplar ve
// rotada kendinden 22 cm ilerideki noktaya doğru bir yay çizer. Yerde çizgi sensörü yoktur.
${MOTORS}${ENC}${GYRO}
// rota noktaları (cm). x sağa, y yukarı; başlangıç (0, 0)
const float RX[] = {0, 23, 43, 60, 69, 80, 93, 108, 127, 151, 170, 176, 178, 190, 205, 225, 238, 246, 251, 247, 240};
const float RY[] = {0, -1, 2, 17, 39, 60, 81, 100, 112, 110, 100, 77, 53, 35, 17, 12, 29, 47, 69, 93, 120};
const int NOKTA = 21;
const float ILERI = 22;                 // ileri bakış uzaklığı
const float ACIKLIK = 13;

float x = 0, y = 0, th = 0;
long a0 = 0, b0 = 0;
int i = 1;                              // izlenen rota parçası

void konumGuncelle(float ilkYon) {
  mpu.update();
  long a = oku(solSay), b = oku(sagSay);
  float ds = ((a - a0) + (b - b0)) / 2.0 * ADIM;
  a0 = a; b0 = b;
  th = ilkYon + radians(mpu.getAngleZ());
  x += ds * cos(th);
  y += ds * sin(th);
}

void setup() {
  motorKur(); enkoderKur();
  Serial.begin(9600);
  jiroKur();
}

void loop() {
  konumGuncelle(0);                     // robot başlangıçta x ekseni boyunca bakar
  float sonX = RX[NOKTA - 1], sonY = RY[NOKTA - 1];
  if (sqrt(sq(sonX - x) + sq(sonY - y)) < 4) { motorlar(0, 0); return; }

  // rotada, uzaklığı ILERI'yi aşan ilk noktayı bul; iki nokta arasını doğrusal böl
  while (i < NOKTA - 1 && sqrt(sq(RX[i] - x) + sq(RY[i] - y)) < ILERI) i++;
  float gx = RX[i], gy = RY[i];
  for (int k = 1; k < 10; k++) {
    float u = k / 10.0;
    float px = RX[i - 1] + (RX[i] - RX[i - 1]) * u, py = RY[i - 1] + (RY[i] - RY[i - 1]) * u;
    if (sqrt(sq(px - x) + sq(py - y)) >= ILERI) { gx = px; gy = py; break; }
  }

  // hedefi robotun kendi eksenine çevir: yana kaçıklık yayın eğriliğini verir
  float dx = gx - x, dy = gy - y;
  float yana = -sin(th) * dx + cos(th) * dy;      // + solda
  float L2 = dx * dx + dy * dy;
  float egrilik = 2 * yana / L2;                  // 1/R
  int v = 130;
  int fark = constrain(v * egrilik * ACIKLIK / 2, -90, 90);
  motorlar(v - fark, v + fark);

  static unsigned long son = 0;
  if (millis() - son > 500) { son = millis(); Serial.print(x, 0); Serial.print(","); Serial.println(y, 0); }
  delay(20);
}
`;

ROBOT2_CODE.cetvel = `// Yamuk (trapez) hız profili: yavaşça hızlan, sabit git, yavaşça dur.
// PWM'i kısmak frene basmak değildir: robot hemen durmaz, sürtünmeyle yavaşlar. Plan bu yolu önceden ayırır.
${MOTORS}${ENC}
const float YOL = 200;                  // cm
const float VMAX = 42;                  // cm/s
const float IVME = 45;                  // cm/s² (200 yap: motor plana yetişemez, robot hedefi 3–4 cm aşar)
const float KS = 56, KV = 1.6;          // PWM ≈ KS + KV·hız: 42 cm/s için 123, bu motorun istediği değer
const float KP = 9;                     // konum hatası kazancı

float planYol = 0, planHiz = 0;
unsigned long t0;

void setup() {
  motorKur(); enkoderKur();
  Serial.begin(9600);
  t0 = micros();
}

void loop() {
  unsigned long t = micros();
  float dt = (t - t0) / 1000000.0;
  t0 = t;

  // 1) plan: kalan yol, şimdiki hızdan durmak için gereken yola inince yavaşla
  float kalan = YOL - planYol;
  if (kalan <= planHiz * planHiz / (2 * IVME)) planHiz -= IVME * dt;
  else if (planHiz < VMAX) planHiz += IVME * dt;
  planHiz = constrain(planHiz, 0, VMAX);
  planYol += planHiz * dt;

  // 2) izle: ileri besleme + konum hatası
  float solYol = oku(solSay) * ADIM, sagYol = oku(sagSay) * ADIM;
  bool bitti = planHiz <= 1 && kalan < 1;
  if (bitti && YOL - (solYol + sagYol) / 2 < 0.6) { motorlar(0, 0); return; }
  float ff = KS + KV * planHiz;
  int sol = constrain(ff + KP * (planYol - solYol), 0, 255);
  int sag = constrain(ff + KP * (planYol - sagYol), 0, 255);
  motorlar(sol, sag);

  static unsigned long son = 0;
  if (millis() - son > 200) { son = millis(); Serial.print(planYol, 1); Serial.print(","); Serial.println((solYol + sagYol) / 2, 1); }
  delay(5);
}
`;

ROBOT2_CODE.kosu = `// Düz gitme: iki motor aynı PWM'de aynı hızda dönmez. Enkoder farkını PI ile sıfırda tut.
${MOTORS}${ENC}
const bool ESITLE = true;               // false yap: düzeltme yok, robot duvara sapar
const int HIZ = 160;
const float KP = 9, KI = 1.2;
float toplam = 0;

void setup() {
  motorKur(); enkoderKur();
  Serial.begin(9600);
}

void loop() {
  long s = oku(solSay), r = oku(sagSay);
  if ((s + r) / 2.0 * ADIM >= 302) { motorlar(0, 0); return; }   // 3 m
  float hata = s - r;                   // + ise sol teker önde → robot sağa sapıyor
  toplam = constrain(toplam + hata * 0.01, -40, 40);
  int duz = ESITLE ? constrain(KP * hata + KI * toplam * 10, -90, 90) : 0;
  motorlar(HIZ - duz, HIZ + duz);

  static unsigned long son = 0;
  if (millis() - son > 250) { son = millis(); Serial.print(s - r); Serial.print(","); Serial.println(duz); }
  delay(10);
}
`;

ROBOT2_CODE.ayar = `// Kendi kendine PID ayarı (twiddle): robot her turda ortalama hatayı ölçer, bir kazancı biraz
// değiştirir; hata azaldıysa değişikliği tutar, azalmadıysa eski değere döner.
${MOTORS}${ARRAY}
const int HIZ = 130;
float K[] = {18, 0};                    // KP, KD: bilerek kötü başlangıç
float dK[] = {20, 200};                 // ilk adımlar
float onceki = 0;
float enIyi = 1000000;
int hangi = 1;                          // şu an denenen kazanç (0 KP, 1 KD)
float eski = 0;                         // o kazancın denemeden önceki değeri
int asama = -1;                         // −1 ilk tur (yalnız ölç), 0 artır, 1 azalt

unsigned long basla;                    // turun başladığı an
float kare = 0;
long adet = 0;

void setup() {
  motorKur();
  Serial.begin(9600);
  basla = millis();
}

void siradaki() {                       // öbür kazanca geç: değerini sakla, bir adım artır
  hangi = 1 - hangi; asama = 0;
  eski = K[hangi];
  K[hangi] = eski + dK[hangi];
}

void degerlendir(float hata) {
  Serial.print("KP="); Serial.print(K[0], 1); Serial.print(" KD="); Serial.print(K[1], 0);
  Serial.print(" hata="); Serial.println(hata, 3);
  bool iyi = hata < enIyi;
  if (iyi) enIyi = hata;
  if (asama < 0) siradaki();            // ilk tur: karşılaştırılacak hata belli oldu
  else if (iyi) {                       // işe yaradı: tut, adımı büyüt
    dK[hangi] *= 1.3;
    siradaki();
  } else if (asama == 0 && eski > 0) {  // artırmak yaramadı: azaltmayı dene
    K[hangi] = max(eski - dK[hangi], 0.0);
    asama = 1;
  } else {                              // ikisi de yaramadı: eski değere dön, adımı küçült
    K[hangi] = eski;
    dK[hangi] *= 0.5;
    siradaki();
  }
}

void loop() {
  cizgiOku();
  kare += konum * konum;
  adet++;
  float d = konum - onceki;
  onceki = konum;
  int duz = constrain(K[0] * konum + K[1] * d, -170, 170);
  motorlar(HIZ + duz, HIZ - duz);
  // başlangıç şeridi: bir tur bitti. Her deneme aynı virajları görür, hatalar karşılaştırılabilir
  unsigned long sure = millis() - basla;
  if ((siyah >= 4 && sure > 3000) || sure > 25000) {
    degerlendir(kare / adet);
    kare = 0; adet = 0;
    basla = millis();
  }
  delay(10);                            // D için ölçümler eşit aralıklı olsun
}
`;

ROBOT2_CODE.teslimat = `// Final görevi: çizgi + istasyon + trafik ışığı + yaya. Her şey tek bir durum makinesinde.
${MOTORS}${SONAR}#include <Wire.h>
#include <Adafruit_TCS34725.h>
Adafruit_TCS34725 renk;

const int SOL = 2, ORTA = 3, SAG = 4;
const int TRIG = 11, ECHO = 12, LED = 13, BUZZER = A0;
const int HIZ = 135;

enum Durum { SUR, ISTASYON, ISIK, YAYA };
Durum durum = SUR;
const char *AD[] = {"SUR", "ISTASYON", "ISIK", "YAYA"};
unsigned long giris = 0;                // duruma giriş anı
unsigned long sonSerit = 0, sonRenk = 0, sonSonar = 0;
long onUzak = 100;
char panel = '-';
int teslim = 0;

void gec(Durum d) {
  durum = d;
  giris = millis();
  Serial.print("→ "); Serial.println(AD[d]);
}

char renkOku() {
  long r = renk.readRed(), g = renk.readGreen(), b = renk.readBlue();
  long t = r + g + b;
  if (t == 0) return '-';
  int R = r * 100 / t, Gr = g * 100 / t;
  if (R > 55) return 'K';
  if (Gr > 50) return 'Y';
  if (R > 42 && Gr > 33) return 'S';
  return '-';
}

void setup() {
  motorKur();
  pinMode(SOL, INPUT); pinMode(ORTA, INPUT); pinMode(SAG, INPUT);
  pinMode(TRIG, OUTPUT); pinMode(ECHO, INPUT);
  pinMode(LED, OUTPUT); pinMode(BUZZER, OUTPUT);
  Serial.begin(9600);
  renk.begin();
}

void cizgiIzle(bool s, bool r) {
  if (s && !r)      motorlar(-60, HIZ + 20);
  else if (!s && r) motorlar(HIZ + 20, -60);
  else              motorlar(HIZ, HIZ);
}

void loop() {
  unsigned long t = millis();
  // --- algıla (her sensör kendi hızında) ---
  bool s = digitalRead(SOL), o = digitalRead(ORTA), r = digitalRead(SAG);
  if (t - sonSonar >= 60) { sonSonar = t; onUzak = mesafe(TRIG, ECHO); }
  char eski = panel;
  if (t - sonRenk >= 40) { sonRenk = t; panel = renkOku(); }

  // --- karar ver ---
  switch (durum) {
    case SUR:
      if (onUzak < 25) { gec(YAYA); break; }
      if (eski == '-' && (panel == 'K' || panel == 'S')) { gec(ISIK); break; }
      if (s && o && r && (sonSerit == 0 || t - sonSerit > 900)) { sonSerit = t; gec(ISTASYON); break; }
      cizgiIzle(s, r);
      break;
    case ISTASYON:                      // yükle ya da teslim et
      motorlar(0, 0);
      digitalWrite(LED, HIGH);
      if (t - giris > 2000) {
        digitalWrite(LED, LOW);
        tone(BUZZER, 1500, 150);
        teslim++;
        Serial.print("Durak "); Serial.println(teslim);
        sonSerit = t;
        gec(SUR);
      }
      break;
    case ISIK:
      motorlar(0, 0);
      if (panel == 'Y') gec(SUR);
      break;
    case YAYA:
      motorlar(0, 0);
      if (onUzak > 35 && t - giris > 500) gec(SUR);
      break;
  }
  delay(2);
}
`;

// ---------------------------------------------------------------- devreler

const enc = ({ c, b, P, W }) =>
  [['2', -8], ['3', 8]].forEach(([pin, x]) => {
    const e = c.addComponent('wheelenc', {}, { x, z: 16 });
    W(P(b, '5V'), P(e, 'VCC'), 'red');
    W(P(b, 'GND'), P(e, 'GND'), 'black');
    W(P(b, pin), P(e, 'D0'), pin === '2' ? 'blue' : 'green');
  });
const imu = ({ c, b, P, W }) => {
  const m = c.addComponent('mpu6050', {}, { x: -10, z: 4 });
  W(P(b, '5V'), P(m, 'VCC'), 'red');
  W(P(b, 'GND'), P(m, 'GND'), 'black');
  W(P(b, 'A4'), P(m, 'SDA'), 'blue');
  W(P(b, 'A5'), P(m, 'SCL'), 'yellow');
};
const color = ({ c, b, P, W }) => {
  const m = c.addComponent('tcs34725', {}, { x: 9, z: 11 });
  W(P(b, '5V'), P(m, 'VIN'), 'red');
  W(P(b, 'GND'), P(m, 'GND'), 'black');
  W(P(b, 'A4'), P(m, 'SDA'), 'blue');
  W(P(b, 'A5'), P(m, 'SCL'), 'yellow');
};
const tcrt = ({ c, b, P, W }, pins, z = 10) =>
  pins.forEach((pin, i) => {
    const s = c.addComponent('tcrt5000', {}, { x: -8 + i * 6, z });
    W(P(b, '5V'), P(s, 'VCC'), 'red');
    W(P(b, 'GND'), P(s, 'GND'), 'black');
    W(P(b, pin), P(s, 'OUT'), ['blue', 'yellow', 'green'][i]);
  });
const array5 = ({ c, b, P, W }) => {
  const a = c.addComponent('linearray5', { s1: 0, s2: 0, s3: 0, s4: 0, s5: 0 }, { x: -2, z: 11 });
  W(P(b, '5V'), P(a, 'VCC'), 'red');
  W(P(b, 'GND'), P(a, 'GND'), 'black');
  ['A0', 'A1', 'A2', 'A3', 'A4'].forEach((pin, i) => W(P(b, pin), P(a, `S${i + 1}`), ['blue', 'green', 'yellow', 'orange', 'purple'][i]));
};
const buzzer = ({ c, b, P, W }, pin, pos = { x: -14, z: 6 }) => {
  const z = c.addComponent('buzzer', {}, pos);
  W(P(b, pin), { id: z.id, t: 0 }, 'orange');
  W(P(b, 'GND'), { id: z.id, t: 1 }, 'black');
};
const make = (code, ...parts) => () => {
  const k = base(ROBOT2_CODE[code]);
  for (const f of parts) f(k);
  return k.c;
};

/** Kalem servosu: ayrı 5 V hattından değil, Uno'nun 5 V'undan beslenir (tek küçük servo). */
const penServo = ({ c, b, P, W }) => {
  const s = c.addComponent('servo', {}, { x: 14, z: 6 });
  W(P(b, '5V'), P(s, '5V'), 'red');
  W(P(b, 'GND'), P(s, 'GND'), 'black');
  W(P(b, '4'), P(s, 'SİNYAL'), 'orange');
};

/** Alev sensörleri + röle modülüyle sürülen 5–12 V fan (motor pilinden). */
const fireKit = (k) => {
  const { c, b, P, W } = k;
  ['A0', 'A1'].forEach((pin, i) => {
    const f = c.addComponent('flame', {}, { x: -9 + i * 9, z: 11 });
    W(P(b, '5V'), P(f, 'VCC'), 'red');
    W(P(b, 'GND'), P(f, 'GND'), 'black');
    W(P(b, pin), P(f, 'AO'), i ? 'green' : 'blue');
  });
  const r = c.addComponent('relaymod', { trigger: 'high' }, { x: 15, z: 5 });
  const f = c.addComponent('fan', {}, { x: 22, z: 5 });
  const bat = c.components.find((x) => x.type === 'battery');
  W(P(b, '5V'), P(r, 'VCC'), 'red');
  W(P(b, 'GND'), P(r, 'GND'), 'black');
  W(P(b, '4'), P(r, 'IN'), 'orange');
  W(P(bat, '+'), P(r, 'COM'), 'red');
  W(P(r, 'NO'), P(f, '+'), 'red');
  W(P(bat, '−'), P(f, '−'), 'black');
};

const weakRight = ({ c }) => {
  // sağ motorun sargı direnci %60 yüksek: aynı gerilimde daha yavaş döner
  const m = c.components.filter((x) => x.type === 'ttmotor')[1];
  m.props.resistance = Math.round((m.props.resistance || 8) * 1.6 * 10) / 10;
};

export const ROBOT2_PROJECTS = [
  { group: G, name: 'Düz gitme: iki motoru enkoderle eşitle', build: make('kosu', enc, weakRight), robot: { track: 'kosu' } },
  { group: G, name: 'Yamuk hız profili: 200 cm’de tam dur', build: make('cetvel', enc), robot: { track: 'cetvel' } },
  { group: G, name: 'Kalemli robot: komut listesiyle ev çiz', build: make('kalem', enc, imu, penServo), robot: { track: 'kalem' } },
  { group: G, name: 'Masa kenarı robotu: düşmeden temizle', build: make('masa', (k) => tcrt(k, ['2', '3'])), robot: { track: 'masa' } },
  { group: G, name: 'Trafik ışığına uyan robot', build: make('trafik', (k) => tcrt(k, ['2', '3']), color), robot: { track: 'trafik' } },
  { group: G, name: 'Duvar izleyen robot: PD ile 20 cm', build: make('ada', (k) => sonar(k, '11', '12', { x: -6, z: 13 }), (k) => sonar(k, '3', '4', { x: 6, z: 13 })), robot: { track: 'ada' } },
  { group: G, name: 'Depo robotu: istasyon say ve sipariş taşı', build: make('depo', array5, (k) => buzzer(k, '4')), robot: { track: 'depo' } },
  { group: G, name: 'Izgarada koordinata giden robot', build: make('izgara', array5), robot: { track: 'izgara' } },
  { group: G, name: 'Ringi boşaltan robot: kutuları it', build: make('kutular', (k) => tcrt(k, ['2', '3']), (k) => sonar(k, '11', '12', { x: 6, z: 14 })), robot: { track: 'kutular' } },
  { group: G, name: 'İtfaiye robotu: mumu bul ve söndür', build: make('yangin', (k) => sonar(k, '11', '12', { x: 9, z: 14 }), fireKit), robot: { track: 'yangin' } },
  { group: G, name: 'Saf takip: çizgisiz rotayı izle', build: make('rota', enc, imu), robot: { track: 'rota' } },
  { group: G, name: 'Kendi kendine PID ayarı (twiddle)', build: make('ayar', array5), robot: { track: 'ayar' } },
  { group: G, name: 'Mikro fare: taşma algoritmasıyla labirent', build: make('mikrofare', enc, imu, (k) => sonar(k, '11', '12', { x: -6, z: 20 }), (k) => sonar(k, 'A0', 'A1', { x: 2, z: 20 }), (k) => sonar(k, 'A2', 'A3', { x: 10, z: 20 })), robot: { track: 'mikrofare' } },
  { group: G, name: 'Final: teslimat robotu (durum makinesi)', build: make('teslimat', (k) => tcrt(k, ['2', '3', '4']), color, (k) => sonar(k, '11', '12', { x: 4, z: 15 }), (k) => buzzer(k, 'A0')), robot: { track: 'teslimat' } },
];

// zorluk 1–3, kısa açıklama, ilgili ders
const M = (lvl, desc, lesson) => ({ lvl, desc, lesson });
export const ROBOT2_META = {
  'Düz gitme: iki motoru enkoderle eşitle': M(2, 'Sağ motorun sargı direnci %60 yüksek olduğu için araba sağa çeker. İki FC-03 enkoderin sayım farkı PWM düzeltmesine çevrilir ve robot 36 cm’lik koridorda duvara değmeden 3 m gider.', 'l20-odometri'),
  'Yamuk hız profili: 200 cm’de tam dur': M(3, 'Hız önce artar, sabit kalır, sonra kalan yola göre v = √(2·a·x) ile azalır. PWM kısılınca robot hemen durmaz, sürtünmeyle yavaşlar; yamuk profil bu yolu önceden ayırır ve 200 cm’de 2,5 cm’den az hatayla durur.', 'l20-profil'),
  'Kalemli robot: komut listesiyle ev çiz': M(2, 'İleri, dön ve kalem komutlarından oluşan bir liste evi çizer. Enkoder yolu, MPU6050 açıyı ölçer; servo kalemi iki tekerleğin tam ortasında indirip kaldırır.', 'l20-odometri'),
  'Masa kenarı robotu: düşmeden temizle': M(1, 'Ön köşelerdeki iki TCRT5000 aşağı bakar. Altında masa kalmayınca yansıma kesilir: robot geri çekilir, boşluğun tersine döner ve masayı düşmeden süpürür.', 'l20-engel'),
  'Trafik ışığına uyan robot': M(2, 'Çizgiyi iki TCRT5000 ile izler, zemindeki ışıklı panelin rengini TCS34725 ile okur. Ham değer yerine kırmızı ve yeşilin toplam içindeki payına bakar; kırmızıda bekler, yeşilde sürer.', 'l12-robot'),
  'Duvar izleyen robot: PD ile 20 cm': M(2, 'Sağdaki ultrasonik sensörle duvara 20 cm uzaklığı PD ile korur. Duvar bitince dış köşeyi kavisle döner, önü kapanınca içe döner; L biçimli adanın çevresini dolaşır.', 'l20-duvar'),
  'Depo robotu: istasyon say ve sipariş taşı': M(2, "5'li dizi hem çizgiyi hem de enine şeritleri görür. Robot şeritleri sayarak hangi istasyonda olduğunu bilir ve sipariş listesine göre 3, 1 ve 4 numaralı istasyonlarda durup korna çalar.", 'l20-labirent'),
  'Izgarada koordinata giden robot': M(3, 'Çizgiler yol, kavşaklar koordinattır. Robot kavşak sayarak (x, y) konumunu ve yönünü tutar; üç hedefi sırayla gezip (0,0) noktasına döner.', 'l20-izgara'),
  'Ringi boşaltan robot: kutuları it': M(2, 'Robot yerinde döner; ultrasonik koninin kutuyu gördüğü sürenin yarısı kadar geri dönerek kutuyu ortalar, çizgiye kadar iter ve merkeze geri gelir. Altı kutuyu da ringden çıkarır.', 'l20-engel'),
  'İtfaiye robotu: mumu bul ve söndür': M(3, 'İki alev sensörünün farkı yönü, büyüğü yakınlığı söyler. Robot odayı gezer, alevi görünce ona döner, yaklaşıp durur ve röleyle açılan 12 V fanla mumu söndürür.', 'l20-isik'),
  'Saf takip: çizgisiz rotayı izle': M(3, 'Yerde sensörün göreceği bir çizgi yoktur. Robot konumunu enkoder ve jiroskopla hesaplar, rotada 22 cm ilerideki noktayı seçip oraya giden yayı sürer (pure pursuit).', 'l20-rota'),
  'Kendi kendine PID ayarı (twiddle)': M(3, 'Robot her turda KP’yi ya da KD’yi biraz değiştirir; çizgi hatası küçüldüyse yeni değeri tutar, büyüdüyse eskisine döner. İkinci turda hata ilk turun üçte birinin altına iner.', 'l20-twiddle'),
  'Mikro fare: taşma algoritmasıyla labirent': M(3, 'Üç sonarla duvarları haritaya yazar, hedeften başlayan uzaklıkları (flood fill) her hücrede yeniden hesaplar ve hep küçülen yöne gider. Başa taşınınca öğrendiği en kısa yolu hızlı koşar.', 'l20-fare'),
  'Final: teslimat robotu (durum makinesi)': M(3, 'Çizgi izleme, istasyon sayma, trafik ışığı ve yaya için durma tek programda birleşir. Sür, ışık, engel ve istasyon durumları arasında geçiş yapan bir durum makinesi iki sefer yapar.', 'l20-durum'),
};
