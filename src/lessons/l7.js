// Seviye 7 — Arduino ile programlama (kodlama kursu)
// Her derste hazır bir devre + başlangıç kodu gelir; görevler seri çıktı ve pin durumlarıyla otomatik kontrol edilir.
import { preset, boards, serialHas, serialOf, pinOf, codeOf, noError, comps, sketch, sym, plot, ARROW_DEF } from './kit.js';

/** Hazır devreyi kur, karttaki programı değiştir */
function withCode(name, code) {
  const c = preset(name);
  const b = c.components.find((k) => k.type === 'uno');
  b.props.code = code;
  return c;
}
const uno = (x) => boards(x)[0];
const pin = (x, g) => pinOf(x, uno(x), g);
const high = (x, g) => pin(x, g)?.mode === 'out' && pin(x, g)?.value === 1;
const low = (x, g) => pin(x, g)?.mode === 'out' && pin(x, g)?.value === 0;
const has = (x, re) => re.test(codeOf(x));
/** Seri çıktıda deseni sağlayan son sayı */
export const lastNum = (x, re) => {
  const lines = serialOf(x);
  for (let i = lines.length - 1; i >= 0; i--) {
    const m = String(lines[i]).match(re);
    if (m) return parseFloat(m[1]);
  }
  return null;
};
const lastLine = (x, re) => {
  const lines = serialOf(x);
  for (let i = lines.length - 1; i >= 0; i--) if (re.test(String(lines[i]))) return String(lines[i]);
  return null;
};
const pot = (x) => comps(x, 'potentiometer')[0];

// ------------------------------------------------------------------ başlangıç kodları

const DEG_START = `// 7.1 Değişkenler
int sayac = 0;          // tam sayı (Uno'da -32768 .. 32767)

void setup() {
  Serial.begin(9600);
  // GÖREV 1: sicaklik adında float bir değişken tanımla,
  //          23.5 değerini ver ve Serial.println ile yazdır.

}

void loop() {
  sayac = sayac + 1;
  Serial.print("Sayac: ");
  Serial.println(sayac);
  delay(500);
}
`;

const DEG_SOL1 = `// 7.1 Değişkenler
int sayac = 0;

void setup() {
  Serial.begin(9600);
  float sicaklik = 23.5;
  Serial.println(sicaklik);
}

void loop() {
  sayac = sayac + 1;
  Serial.print("Sayac: ");
  Serial.println(sayac);
  delay(500);
}
`;

const DEG_SOL2 = `// 7.1 Taşma (overflow) deneyi
void setup() {
  Serial.begin(9600);
  int x = 32767;          // int'in en büyük değeri
  x = x + 1;              // bir fazlası sığmaz!
  Serial.println(x);      // -32768 yazar
  long y = 32767;
  y = y + 1;              // long daha geniştir
  Serial.println(y);      // 32768
}

void loop() {
}
`;

const KOSUL_START = `// 7.2 Koşullar — pot A0'da, LED 9. pinde
void setup() {
  Serial.begin(9600);
  pinMode(9, OUTPUT);
}

void loop() {
  int deger = analogRead(A0);   // 0..1023
  Serial.println(deger);
  // GÖREV: deger 512'den büyükse LED'i yak ve "YUKSEK" yaz,
  //        değilse LED'i söndür ve "DUSUK" yaz.

  delay(200);
}
`;

const KOSUL_SOL1 = `// 7.2 if / else
void setup() {
  Serial.begin(9600);
  pinMode(9, OUTPUT);
}

void loop() {
  int deger = analogRead(A0);
  if (deger > 512) {
    digitalWrite(9, HIGH);
    Serial.println("YUKSEK");
  } else {
    digitalWrite(9, LOW);
    Serial.println("DUSUK");
  }
  delay(200);
}
`;

const KOSUL_SOL2 = `// 7.2 else if ile üç seviye
void setup() {
  Serial.begin(9600);
  pinMode(9, OUTPUT);
}

void loop() {
  int deger = analogRead(A0);
  if (deger < 300) {
    digitalWrite(9, LOW);
    Serial.println("DUSUK");
  } else if (deger < 700) {
    analogWrite(9, 60);        // yarı parlak
    Serial.println("ORTA");
  } else {
    digitalWrite(9, HIGH);
    Serial.println("YUKSEK");
  }
  delay(200);
}
`;

const DONGU_START = `// 7.3 Döngüler — LED'ler 8..13 pinlerinde
void setup() {
  Serial.begin(9600);
  // GÖREV 1: for döngüsüyle 1'den 10'a kadar sayıları topla
  //          ve "Toplam: 55" yazdır.

}

void loop() {
}
`;

const DONGU_SOL1 = `// 7.3 for ile toplam
void setup() {
  Serial.begin(9600);
  int toplam = 0;
  for (int i = 1; i <= 10; i++) {
    toplam = toplam + i;
  }
  Serial.print("Toplam: ");
  Serial.println(toplam);
}

void loop() {
}
`;

const DONGU_SOL2 = `// 7.3 for ile kayan ışık
void setup() {
  for (int p = 8; p <= 13; p++) {
    pinMode(p, OUTPUT);
  }
}

void loop() {
  for (int p = 8; p <= 13; p++) {
    digitalWrite(p, HIGH);
    delay(120);
    digitalWrite(p, LOW);
  }
}
`;

const DONGU_SOL3 = `// 7.3 while ile 2'nin kuvvetleri
void setup() {
  Serial.begin(9600);
  long k = 1;
  while (k <= 1000) {
    k = k * 2;
  }
  Serial.print("Ilk 1000 ustu: ");
  Serial.println(k);
}

void loop() {
}
`;

const FONK_START = `// 7.4 Fonksiyonlar — kırmızı 13, sarı 12, yeşil 11
// GÖREV 1: aşağıya, aldığı sayının karesini döndüren
//          int kare(int n) fonksiyonunu yaz.


void setup() {
  Serial.begin(9600);
  // Serial.println(kare(12));   // fonksiyonu yazınca bu satırı aç
}

void loop() {
}
`;

const FONK_SOL1 = `// 7.4 Değer döndüren fonksiyon
int kare(int n) {
  return n * n;
}

void setup() {
  Serial.begin(9600);
  Serial.println(kare(12));
}

void loop() {
}
`;

const FONK_SOL2 = `// 7.4 Parametreli fonksiyon ile kod tekrarını önlemek
void yak(int pin, int sure) {
  digitalWrite(pin, HIGH);
  delay(sure);
  digitalWrite(pin, LOW);
}

float cToF(float c) {
  return c * 9.0 / 5.0 + 32.0;
}

void setup() {
  Serial.begin(9600);
  pinMode(13, OUTPUT);
  pinMode(12, OUTPUT);
  pinMode(11, OUTPUT);
  Serial.println(cToF(100));
}

void loop() {
  yak(13, 300);
  yak(12, 300);
  yak(11, 300);
}
`;

const DIZI_START = `// 7.5 Diziler — LED'ler 8..13 pinlerinde
int notlar[] = {70, 85, 90, 65, 100};

void setup() {
  Serial.begin(9600);
  // GÖREV 1: notların ortalamasını hesapla ve
  //          "Ortalama: 82" biçiminde yazdır.

}

void loop() {
}
`;

const DIZI_SOL1 = `// 7.5 Dizi üzerinde dolaşmak
int notlar[] = {70, 85, 90, 65, 100};

void setup() {
  Serial.begin(9600);
  int toplam = 0;
  int enBuyuk = notlar[0];
  for (int i = 0; i < 5; i++) {
    toplam += notlar[i];
    if (notlar[i] > enBuyuk) enBuyuk = notlar[i];
  }
  Serial.print("Ortalama: ");
  Serial.println(toplam / 5);
  Serial.print("En buyuk: ");
  Serial.println(enBuyuk);
}

void loop() {
}
`;

const DIZI_SOL2 = `// 7.5 Pin dizisi
int pinler[] = {8, 9, 10, 11, 12, 13};
const int ADET = 6;

void setup() {
  for (int i = 0; i < ADET; i++) {
    pinMode(pinler[i], OUTPUT);
    digitalWrite(pinler[i], HIGH);
  }
}

void loop() {
}
`;

const STR_START = `// 7.6 Metinler (String) ve seri komutlar — LED 13'te
void setup() {
  Serial.begin(9600);
  pinMode(13, OUTPUT);
  String ad = "Devre";
  // GÖREV 1: ad'ın sonuna "3B" ekle, sonra metni ve uzunluğunu yazdır.

}

void loop() {
}
`;

const STR_SOL1 = `// 7.6 String işlemleri
void setup() {
  Serial.begin(9600);
  pinMode(13, OUTPUT);
  String ad = "Devre";
  ad += "3B";
  Serial.println(ad);            // Devre3B
  Serial.println(ad.length());   // 7
  ad.toUpperCase();
  Serial.println(ad);            // DEVRE3B
}

void loop() {
}
`;

const STR_SOL2 = `// 7.6 Seri porttan komutla LED
void setup() {
  Serial.begin(9600);
  pinMode(13, OUTPUT);
  Serial.println("Komut bekleniyor: ac / kapat");
}

void loop() {
  if (Serial.available() > 0) {
    String komut = Serial.readStringUntil('\\n');
    komut.trim();
    if (komut == "ac") {
      digitalWrite(13, HIGH);
      Serial.println("LED acildi");
    } else if (komut == "kapat") {
      digitalWrite(13, LOW);
      Serial.println("LED kapandi");
    } else {
      Serial.println("Bilinmeyen komut: " + komut);
    }
  }
}
`;

const MILLIS_START = `// 7.7 delay'siz zamanlama — kırmızı 13, sarı 12, yeşil 11
// Bu program iki LED'i farklı hızlarda yakıp söndürmek istiyor ama
// delay() yüzünden ikisi birbirini bekliyor.
void setup() {
  pinMode(13, OUTPUT);
  pinMode(11, OUTPUT);
}

void loop() {
  digitalWrite(13, !digitalRead(13));
  delay(500);
  digitalWrite(11, !digitalRead(11));
  delay(300);
}
`;

const MILLIS_SOL1 = `// 7.7 millis() ile iki bağımsız zamanlayıcı
unsigned long oncekiK = 0;
unsigned long oncekiY = 0;
bool kirmizi = false;
bool yesil = false;

void setup() {
  pinMode(13, OUTPUT);
  pinMode(11, OUTPUT);
}

void loop() {
  unsigned long simdi = millis();
  if (simdi - oncekiK >= 500) {
    oncekiK = simdi;
    kirmizi = !kirmizi;
    digitalWrite(13, kirmizi);
  }
  if (simdi - oncekiY >= 300) {
    oncekiY = simdi;
    yesil = !yesil;
    digitalWrite(11, yesil);
  }
}
`;

const MILLIS_SOL2 = `// 7.7 loop() saniyede kaç kez dönüyor?
unsigned long sonRapor = 0;
long tur = 0;

void setup() {
  Serial.begin(9600);
}

void loop() {
  tur++;
  if (millis() - sonRapor >= 1000) {
    sonRapor = millis();
    Serial.print("Tur/s: ");
    Serial.println(tur);
    tur = 0;
  }
}
`;

const BUTON_START = `// 7.8 Buton ve kenar algılama — buton 2 ile GND arasında, LED 13'te
int sayi = 0;

void setup() {
  Serial.begin(9600);
  pinMode(2, INPUT_PULLUP);
  pinMode(13, OUTPUT);
}

void loop() {
  // Bu kod butonun BASILI olduğu her an sayıyı artırıyor (yanlış!)
  if (digitalRead(2) == LOW) {
    sayi++;
    Serial.print("Basis: ");
    Serial.println(sayi);
  }
}
`;

const BUTON_SOL1 = `// 7.8 Kenar algılama + LED aç/kapa
int sayi = 0;
int onceki = HIGH;
bool led = false;

void setup() {
  Serial.begin(9600);
  pinMode(2, INPUT_PULLUP);
  pinMode(13, OUTPUT);
}

void loop() {
  int durum = digitalRead(2);
  if (durum == LOW && onceki == HIGH) {   // HIGH → LOW: yeni basış
    sayi++;
    led = !led;
    digitalWrite(13, led);
    Serial.print("Basis: ");
    Serial.println(sayi);
  }
  onceki = durum;
}
`;

const BUTON_SOL2 = `// 7.8 millis() ile debounce (sıçrama giderme)
int sayi = 0;
int sonOkuma = HIGH;
int kararli = HIGH;
unsigned long degisimZamani = 0;
const unsigned long BEKLE = 50;   // ms

void setup() {
  Serial.begin(9600);
  pinMode(2, INPUT_PULLUP);
  pinMode(13, OUTPUT);
}

void loop() {
  int okuma = digitalRead(2);
  if (okuma != sonOkuma) degisimZamani = millis();   // değişti: saati başlat
  if (millis() - degisimZamani > BEKLE && okuma != kararli) {
    kararli = okuma;                                 // 50 ms boyunca aynı kaldı
    if (kararli == LOW) {
      sayi++;
      digitalWrite(13, sayi % 2);
      Serial.print("Basis: ");
      Serial.println(sayi);
    }
  }
  sonOkuma = okuma;
}
`;

const DURUM_START = `// 7.9 Durum makinesi — kırmızı 13, sarı 12, yeşil 11
// GÖREV: enum ve switch ile KIRMIZI → YESIL → SARI → KIRMIZI döngüsü kur.
// Her durum değişiminde durumun adını seri porta yaz.
enum Durum { KIRMIZI, YESIL, SARI };
Durum durum = KIRMIZI;

void setup() {
  Serial.begin(9600);
  pinMode(13, OUTPUT);
  pinMode(12, OUTPUT);
  pinMode(11, OUTPUT);
}

void loop() {

}
`;

const DURUM_SOL = `// 7.9 Trafik ışığı durum makinesi (delay'siz)
enum Durum { KIRMIZI, YESIL, SARI };
Durum durum = KIRMIZI;
unsigned long giris = 0;      // duruma girilen an

void isiklar(int k, int s, int y) {
  digitalWrite(13, k);
  digitalWrite(12, s);
  digitalWrite(11, y);
}

void gec(Durum yeni, const char* ad) {
  durum = yeni;
  giris = millis();
  Serial.println(ad);
}

void setup() {
  Serial.begin(9600);
  pinMode(13, OUTPUT);
  pinMode(12, OUTPUT);
  pinMode(11, OUTPUT);
  gec(KIRMIZI, "KIRMIZI");
}

void loop() {
  unsigned long gecen = millis() - giris;
  switch (durum) {
    case KIRMIZI:
      isiklar(1, 0, 0);
      if (gecen >= 1000) gec(YESIL, "YESIL");
      break;
    case YESIL:
      isiklar(0, 0, 1);
      if (gecen >= 1000) gec(SARI, "SARI");
      break;
    case SARI:
      isiklar(0, 1, 0);
      if (gecen >= 500) gec(KIRMIZI, "KIRMIZI");
      break;
  }
}
`;

const SENSOR_START = `// 7.10 Sensör okuma — pot A0'da, LED 9'da (PWM)
void setup() {
  Serial.begin(9600);
  pinMode(9, OUTPUT);
}

void loop() {
  int okuma = analogRead(A0);
  Serial.println(okuma);
  // GÖREV 1: 10 okumanın ortalamasını al ve "Ort: ..." yazdır.
  // GÖREV 2: ortalamayı map() ile 0..100'e çevir ve "Yuzde: ..." yazdır.
  delay(200);
}
`;

const SENSOR_SOL = `// 7.10 Ortalama + map + PWM
const int N = 10;

void setup() {
  Serial.begin(9600);
  pinMode(9, OUTPUT);
}

void loop() {
  long toplam = 0;
  for (int i = 0; i < N; i++) {
    toplam += analogRead(A0);
    delay(2);
  }
  int ort = toplam / N;
  int yuzde = map(ort, 0, 1023, 0, 100);
  int parlaklik = map(ort, 0, 1023, 0, 255);
  analogWrite(9, parlaklik);
  Serial.print("Ort: ");
  Serial.print(ort);
  Serial.print("  Yuzde: ");
  Serial.println(yuzde);
  delay(150);
}
`;

const TERMO_START = `// 7.12 Mini proje: termostat
// Pot (A0) bir sıcaklık sensörünü taklit ediyor: 0..1023 → 0..40 °C
// LED (9) ısıtıcıyı temsil ediyor.
void setup() {
  Serial.begin(9600);
  pinMode(9, OUTPUT);
}

void loop() {
  // GÖREV 1: sicaklik = map(analogRead(A0), 0, 1023, 0, 40);
  //          "Sicaklik: 20" biçiminde yazdır.
  // GÖREV 2: 20 °C'nin altında ısıtıcıyı AÇ, 22 °C'nin üstünde KAPAT
  //          (arada son durumunu korusun: histerezis).
  delay(200);
}
`;

const TERMO_SOL = `// 7.12 Histerezisli termostat
const int ALT = 20;   // °C: altında ısıt
const int UST = 22;   // °C: üstünde dur
bool isitici = false;

void setup() {
  Serial.begin(9600);
  pinMode(9, OUTPUT);
}

void loop() {
  int sicaklik = map(analogRead(A0), 0, 1023, 0, 40);
  if (sicaklik < ALT) isitici = true;
  else if (sicaklik > UST) isitici = false;
  // ALT..UST arasında: önceki durum korunur
  digitalWrite(9, isitici);
  Serial.print("Sicaklik: ");
  Serial.print(sicaklik);
  Serial.print(" C  Isitici: ");
  Serial.println(isitici ? "ACIK" : "KAPALI");
  delay(200);
}
`;

// ------------------------------------------------------------------ konu anlatımı: yardımcılar

const fmt = (v, d = 2) => v.toFixed(d).replace('.', ',');
/** Arduino map(): tam sayı aritmetiği, ondalık atılır */
const cmap = (x, a, b, c, d) => Math.trunc(((x - a) * (d - c)) / (b - a) + c);
/** 16 bit işaretli tam sayıya sar (Uno'da int) */
const wrap16 = (v) => ((((v + 32768) % 65536) + 65536) % 65536) - 32768;
const tx = (x, y, s, anchor = 'middle', cls = 'sk-t') => sym.text(x, y, s, cls, anchor);
/** Akış şeması karar baklavası */
const dia = (x, y, w, h, label) => `<path class="sk-s" d="M${x} ${y - h / 2} L${x + w / 2} ${y} L${x} ${y + h / 2} L${x - w / 2} ${y} Z"/>${tx(x, y + 4, label)}`;
/** Yan yana bellek hücreleri (idx verilirse altına yazılır) */
const cells = (x, y, cw, ch, vals, idx) =>
  vals.map((v, i) => `<rect class="sk-s" x="${x + i * cw}" y="${y}" width="${cw}" height="${ch}"/>${tx(x + i * cw + cw / 2, y + ch / 2 + 4, String(v))}${idx ? tx(x + i * cw + cw / 2, y + ch + 14, String(idx[i])) : ''}`).join('');
/** Sayısal dalga: start düzeyinden başlar, toggles anlarında düzey değiştirir */
const wave = (x0, yLow, w, h, total, start, toggles) => {
  const X = (t) => (x0 + (t / total) * w).toFixed(1);
  let lvl = start;
  let d = `M${x0} ${lvl ? yLow - h : yLow}`;
  for (const t of toggles) {
    lvl = lvl ? 0 : 1;
    d += ` H${X(t)} V${lvl ? yLow - h : yLow}`;
  }
  return `<path class="sk-s" d="${d} H${x0 + w}"/>`;
};
const ticks = (x0, y, w, total, ts, unit = '') => ts.map((t) => `<path class="sk-s" d="M${x0 + (t / total) * w} ${y} v4"/>${tx(x0 + (t / total) * w, y + 16, `${t}${unit}`)}`).join('');

// ------------------------------------------------------------------ 7.1 değişkenler

const INT_MAX = 2 ** 15 - 1;
const ULONG_N = 2 ** 32;
const MILLIS_GUN = ULONG_N / 86400000;
const DEG_A = 17;
const DEG_B = 5;
const DEG_MS = 40 * 1000;
const DEG_TASMA_S = INT_MAX * 0.5;

const FIG_BELLEK = sketch(
  [
    ['bool, char', 1, '256 değer'],
    ['int', 2, '65 536 değer'],
    ['long', 4, '≈ 4,29 milyar'],
    ['float', 4, '≈ 7 basamak'],
  ]
    .map(([ad, n, not], r) => tx(8, 27 + r * 34, ad, 'start') + cells(100, 12 + r * 34, 40, 24, Array(n).fill('8 bit')) + tx(100 + n * 40 + 8, 27 + r * 34, not, 'start'))
    .join(''),
  380,
  150,
);
const FIG_TASMA = sketch(
  `${ARROW_DEF}${cells(30, 50, 80, 28, [INT_MAX - 1, INT_MAX, -INT_MAX - 1, -INT_MAX])}${sym.arrow(80, 42, 140, 42)}${tx(110, 30, '+1', 'middle', 'sk-al')}${sym.arrow(160, 42, 220, 42)}${tx(190, 30, '+1: taşma', 'middle', 'sk-al')}${sym.arrow(240, 42, 300, 42)}${tx(270, 30, '+1', 'middle', 'sk-al')}${tx(190, 102, 'en büyük değerden sonra en küçüğe sarar')}`,
  380,
  115,
);

const DEG_EX1 = `void setup() {
  Serial.begin(9600);
  int a = ${DEG_A};
  int b = ${DEG_B};
  Serial.println(a / b);
  Serial.println(a % b);
  float c = a / b;
  Serial.println(c);
  float d = a / 5.0;
  Serial.println(d);
}

void loop() {
}
`;
const DEG_EX2 = `void setup() {
  Serial.begin(9600);
  int saniye = 40;
  int ms = saniye * 1000;   // 40000 bekliyoruz
  Serial.println(ms);
}

void loop() {
}
`;

const TH_DEG = [
  { h: 'Neden önemli?' },
  { p: 'Bir termometre ölçtüğü sıcaklığı, bir sayaç kaç kez basıldığını, bir robot hangi yöne döndüğünü **hatırlamak** zorundadır. Programın hatırladığı her şey bir değişkende durur. Değişkenin türünü yanlış seçersen program derlenir, çalışır ama yanlış sayı üretir: en sinsi hata türü budur.' },
  { box: 'history', text: '1996’da Ariane 5 roketi kalkıştan yaklaşık 40 saniye sonra kendini imha etti. Sebep: 64 bitlik bir hız değeri, 16 bitlik işaretli bir tam sayıya sığdırılmaya çalışıldı ve **taştı**. Bu derste aynı hatayı küçük ölçekte kendin üreteceksin.' },
  { h: 'Değişken nedir?' },
  { p: 'Değişken, bellekte **adı** ve **türü** olan bir kutudur. `int sayac = 0;` → “sayac adında, tam sayı tutan bir kutu aç, içine 0 koy”. Sonra `sayac = sayac + 1;` ile içindeki değeri değiştirebilirsin.' },
  { code: 'int   sayac   =   0;\n// |     |         |\n// |     |         +-- başlangıç değeri\n// |     +------------ ad (sen seçersin)\n// +------------------ tür: kutunun boyu ve içine ne sığacağı' },
  { p: 'Buradaki `=` matematikteki eşitlik değildir, **atama**dır: önce sağ taraf hesaplanır, sonuç soldaki kutuya yazılır. `sayac = sayac + 1` matematikte saçmadır, programda “kutudaki sayıyı al, 1 ekle, geri koy” demektir. Kutu benzetmesi bir yerde bozulur: gerçek kutuya istediğin kadar büyük eşya sığmaz ama sığmadığını görürsün; değişken ise sığmayan sayıyı sessizce **bozarak** saklar.' },
  { h: 'Veri türleri ve bellek' },
  { table: { head: ['Tür', 'Ne tutar?', 'Uno’da aralık'], rows: [['`int`', 'tam sayı', '−32 768 … 32 767 (2 bayt)'], ['`long`', 'büyük tam sayı', '±2,1 milyar (4 bayt)'], ['`unsigned long`', 'pozitif büyük sayı', '0 … 4,29 milyar: `millis()` bunu döndürür'], ['`float`', 'ondalıklı sayı', '≈ 6–7 anlamlı basamak'], ['`bool`', 'doğru/yanlış', '`true` / `false`'], ['`char`', 'tek karakter', "'A' (aslında 65 sayısı)"], ['`String`', 'metin', '"Merhaba"']] } },
  { fig: FIG_BELLEK, caption: 'Her tür bellekte belli sayıda bayt kaplar. Bayt sayısı arttıkça tutulabilen farklı değer sayısı da artar.' },
  { p: 'Neden bu kadar çok tür var? Çünkü Uno’nun değişkenler için yalnızca 2048 bayt belleği (SRAM) vardır ve her tür farklı yer kaplar. Bir **bit** 0 ya da 1’dir; 8 bit bir **bayt** eder. `int` 2 bayt, yani 16 bittir: 16 bit ile 2¹⁶ = 65 536 farklı değer yazılabilir. Bunların yarısı negatif sayılara ayrıldığı için aralık −32 768 ile 32 767 arasındadır.' },
  { formula: 'en büyük int = 2¹⁵ − 1 = ' + INT_MAX, where: '16 bitin biri işaret için kullanılır; kalan 15 bit büyüklüğü tutar.' },
  { h: 'İki tuzak: taşma ve tam sayı bölmesi' },
  { list: ['**Taşma:** `int` en fazla 32 767 tutar. Bir fazlası en küçük değere “sarar”: 32 767 + 1 = −32 768. Büyük sayılar için `long` kullan.', '**Tam sayı bölmesi:** `7 / 2` sonucu **3**’tür (ondalık atılır). `7.0 / 2` ise 3,5 verir.'] },
  { fig: FIG_TASMA, caption: 'Arabanın kilometre sayacı 99 999’dan sonra 00 000’a döner; `int` ise sıfıra değil en küçük negatif sayıya döner.' },
  { code: 'int a = 7 / 2;        // 3\nfloat b = 7.0 / 2;    // 3.5\nint c = 7 % 2;        // 1  (kalan)' },
  { p: 'Bölmenin türünü **sonucun yazılacağı kutu değil, bölünen sayılar** belirler. İki taraf da tam sayıysa bölme tam sayı bölmesidir; taraflardan biri ondalıklıysa (`7.0`) sonuç da ondalıklı olur. `%` işleci bölmeden kalanı verir ve “çift mi?”, “her 10 turda bir” gibi sorularda çok işe yarar.' },
  { h: 'Global, yerel ve const' },
  { p: 'Fonksiyonların dışında tanımlanan değişken **global**dir: program boyunca yaşar ve `loop()` turları arasında değerini korur. Bir fonksiyonun içinde tanımlanan değişken **yerel**dir: o fonksiyon her çalıştığında yeniden oluşur. Değeri hiç değişmeyecek sayılar için başına `const` yaz (`const int LED = 13;`): yanlışlıkla değiştirmeye kalkarsan program seni uyarır.' },
  { box: 'tip', text: 'Değişken adlarında Türkçe karakter kullanma (ş, ğ, ı…). `sicaklik`, `ledPin`, `butonDurumu` gibi anlamlı adlar seç.' },
  { h: 'Çözümlü örnekler' },
  { code: DEG_EX1 },
  { example: { title: 'Örnek 1: Bu program ne yazdırır?', q: 'Yukarıdaki program seri porta dört satır yazar. Satırları sırayla bul.', given: ['a = ' + DEG_A, 'b = ' + DEG_B], steps: ['`a / b`: iki taraf da `int`, bölme tam sayı bölmesi. ' + DEG_A + ' / ' + DEG_B + ' = ' + fmt(DEG_A / DEG_B, 1) + ' olurdu, ondalık atılır: **' + Math.trunc(DEG_A / DEG_B) + '**.', '`a % b`: kalan. ' + DEG_A + ' = ' + DEG_B + ' × ' + Math.trunc(DEG_A / DEG_B) + ' + ' + (DEG_A % DEG_B) + ' olduğundan **' + (DEG_A % DEG_B) + '**.', '`float c = a / b;`: sağ taraf yine iki tam sayı, önce ' + Math.trunc(DEG_A / DEG_B) + ' bulunur, sonra float kutusuna konur. Float iki ondalıkla yazılır: **' + Math.trunc(DEG_A / DEG_B).toFixed(2) + '**.', '`a / 5.0`: bölen ondalıklı, bölme artık ondalıklı yapılır: **' + (DEG_A / 5).toFixed(2) + '**.'], result: 'Çıktı: ' + Math.trunc(DEG_A / DEG_B) + ', ' + (DEG_A % DEG_B) + ', ' + Math.trunc(DEG_A / DEG_B).toFixed(2) + ', ' + (DEG_A / 5).toFixed(2) + '. Kutunun float olması tek başına yetmez; bölmenin kendisi ondalıklı olmalı.', verify: [Math.trunc(DEG_A / DEG_B) * DEG_B + (DEG_A % DEG_B), DEG_A, 0] } },
  { code: DEG_EX2 },
  { example: { title: 'Örnek 2: Hatayı bul', q: 'Bu program 40 saniyeyi milisaniyeye çevirmek istiyor ama seri porta 40000 yerine tuhaf bir sayı yazıyor. Ne yazar, neden, nasıl düzelir?', steps: ['40 × 1000 = ' + DEG_MS + '. `int` en fazla ' + INT_MAX + ' tutar; sonuç sığmaz.', 'Sığmayan sayı 65 536’lık bir çember üzerinde sarar: ' + DEG_MS + ' − 65 536 = **' + wrap16(DEG_MS) + '**. Ekranda bu görünür.', 'Düzeltme: hem kutuyu hem hesabı genişlet: `long ms = saniye * 1000L;`. Sondaki `L`, 1000’in `long` olduğunu söyler; çarpma artık 32 bitle yapılır ve ' + DEG_MS + ' çıkar.'], result: 'Hatalı kod ' + wrap16(DEG_MS) + ' yazar; `long` ve `1000L` ile ' + DEG_MS + ' yazar.', verify: [wrap16(DEG_MS), DEG_MS - 65536, 0] } },
  { example: { title: 'Örnek 3: Sayaç ne zaman taşar?', q: 'Uygulamadaki program `int sayac` değişkenini her 0,5 saniyede 1 artırıyor. Kart hiç kapatılmazsa sayaç kaç saat sonra taşar?', given: ['en büyük int = ' + INT_MAX, 'artış aralığı = 0,5 s'], steps: ['Taşma, sayaç ' + INT_MAX + ' iken bir kez daha artınca olur.', 'Geçen süre ≈ ' + INT_MAX + ' × 0,5 s = ' + fmt(DEG_TASMA_S, 1) + ' s.', 'Saate çevir: ' + fmt(DEG_TASMA_S, 1) + ' / 3600 ≈ ' + fmt(DEG_TASMA_S / 3600, 2) + ' saat.'], result: 'Yaklaşık ' + fmt(DEG_TASMA_S / 3600, 1) + ' saat sonra sayaç −32 768’e döner. Günlerce çalışacak bir sayaç için `long` seçmelisin.', verify: [DEG_TASMA_S / 3600, 4.55, 0.01] } },
  { h: 'Sık yapılan hatalar' },
  { box: 'mistake', text: '`float oran = 1 / 3;` yazıp 0,33 beklemek. Sağ taraf iki tam sayıdır, sonuç 0 olur ve `0.00` yazılır. Doğrusu `1.0 / 3`.' },
  { box: 'mistake', text: 'Değişkeni tanımlamadan kullanmak ya da adını bir yerde `sicaklik`, başka yerde `Sicaklik` yazmak. Büyük ve küçük harf farklıdır; simülatör “tanımlı değil” hatası verir.' },
  { h: 'Gerçek kartla farklar' },
  { list: ['Gerçek Uno’da değer verilmeden tanımlanan **yerel** değişkenin içinde rastgele bir sayı olabilir. Bu simülatör böyle değişkenleri 0 ile başlatır; sen yine de her değişkene ilk değerini kendin ver.', 'Gerçek Uno’da iki sabitin çarpımı da (`40 * 1000`) `int` olarak hesaplanır ve taşar. Bu simülatör sabitlerin çarpımını taşırmadan hesaplar. Büyük sabitlerin sonuna `L` koymayı alışkanlık edin.', 'Tür boyları karta göre değişir: ESP32 gibi 32 bitlik kartlarda `int` 4 bayttır ve 32 767’de taşmaz. Bu dersteki sayılar Uno içindir.'] },
  { recap: ['Değişken = ad + tür + değer; `=` eşitlik değil atamadır.', 'Uno’da `int` 16 bittir: −32 768 … 32 767. Sığmayan sayı sarar (taşma).', 'Büyük sayılar için `long`, süreler için `unsigned long` kullan.', 'İki tam sayının bölümü tam sayıdır; ondalık istiyorsan taraflardan birini ondalıklı yaz.', '`%` kalanı verir.', 'Global değişken `loop()` turları arasında değerini korur; sabitler için `const` kullan.'] },
  { check: [{ q: '`int x = 9 / 4;` ve `int y = 9 % 4;` sonrası x ve y kaçtır?', a: 'x = 2, y = 1. 9 = 4 × 2 + 1: bölüm 2, kalan 1.' }, { q: '`int n = 32767; n = n + 2;` sonrası n kaçtır?', a: '' + wrap16(INT_MAX + 2) + '. İlk artış −32 768’e sarar, ikincisi ' + wrap16(INT_MAX + 2) + ' yapar.' }, { q: 'Bir odanın sıcaklığını 23,5 gibi ondalıklı tutmak için hangi tür gerekir, neden `int` olmaz?', a: '`float`. `int` kutusuna 23.5 koyarsan ondalık atılır ve 23 kalır.' }, { q: '`char c = \'A\'; c = c + 1;` sonrası `Serial.println(c)` ne yazar?', a: 'B. Karakterler aslında sayıdır: \'A\' 65’tir, 66 ise \'B\' harfidir.' }, { q: '`sayac` değişkeni `loop()` içinde `int sayac = 0;` diye tanımlansaydı ekranda ne görürdün?', a: 'Hep 1. Yerel değişken her turda yeniden 0 olarak oluşur, 1 artar ve tur bitince yok olur.' }] },
];

// ------------------------------------------------------------------ 7.2 koşullar

const KOSUL_ORTA = 511; // pot tam ortadayken analogRead
const KOSUL_ALT = 200;
const KOSUL_UST = 800;
const kosulDal = (d) => (d < KOSUL_ALT ? 'SOGUK' : d < KOSUL_UST ? 'ILIK' : 'SICAK');

const FIG_IF = sketch(
  `${ARROW_DEF}${sym.box(120, 18, 190, 24, 'deger = analogRead(A0)')}${sym.arrow(120, 30, 120, 48)}${dia(120, 70, 160, 42, 'deger < 300 ?')}${sym.arrow(200, 70, 268, 70, 'evet')}${sym.box(315, 70, 90, 24, 'DUSUK')}${sym.arrow(120, 91, 120, 114)}${tx(130, 104, 'hayır', 'start', 'sk-al')}${dia(120, 136, 160, 42, 'deger < 700 ?')}${sym.arrow(200, 136, 268, 136, 'evet')}${sym.box(315, 136, 90, 24, 'ORTA')}${sym.arrow(120, 157, 120, 180)}${tx(130, 170, 'hayır', 'start', 'sk-al')}${sym.box(120, 193, 90, 24, 'YUKSEK')}`,
  380,
  212,
);

const KOSUL_EX1 = `void setup() {
  Serial.begin(9600);
}

void loop() {
  int deger = analogRead(A0);
  if (deger < ${KOSUL_ALT}) {
    Serial.println("SOGUK");
  } else if (deger < ${KOSUL_UST}) {
    Serial.println("ILIK");
  } else {
    Serial.println("SICAK");
  }
  delay(200);
}
`;
const KOSUL_EX2 = `void setup() {
  Serial.begin(9600);
  int x = 50;
  if (10 < x < 20) {
    Serial.println("ARADA");
  } else {
    Serial.println("DISARDA");
  }
  int y = 3;
  if (y = 0) {
    Serial.println("SIFIR");
  } else {
    Serial.println("SIFIR DEGIL");
  }
  Serial.println(y);
}

void loop() {
}
`;
const KOSUL_EX3 = `void setup() {
  Serial.begin(9600);
  pinMode(9, OUTPUT);
}

void loop() {
  int deger = analogRead(A0);
  if (deger >= 400 && deger <= 600) {
    digitalWrite(9, HIGH);
    Serial.println("PENCERE ICI");
  } else {
    digitalWrite(9, LOW);
    Serial.println("PENCERE DISI");
  }
  delay(200);
}
`;

const TH_KOSUL = [
  { h: 'Neden önemli?' },
  { p: 'Sokak lambası hava kararınca yanar, kombi oda soğuyunca çalışır, asansör kapısı arada biri varsa kapanmaz. Hepsinin içinde aynı cümle vardır: “**eğer** şu doğruysa bunu yap, **değilse** şunu yap”. Koşul olmadan program her seferinde aynı şeyi yapan bir müzik kutusudur; koşulla birlikte çevresine tepki veren bir makineye dönüşür.' },
  { h: 'Karar yapısı' },
  { code: 'if (kosul) {\n  // kosul doğruysa\n} else if (baskaKosul) {\n  // ilki yanlış, bu doğruysa\n} else {\n  // hiçbiri doğru değilse\n}' },
  { p: 'Parantezin içindeki koşul bir sorudur ve cevabı ya **doğru** ya **yanlış**tır. Arduino’nun dili bunu sayıyla tutar: yanlış 0’dır, sıfır olmayan her sayı doğru sayılır. `Serial.println(3 > 2);` yazarsan ekranda 1 görürsün. `else` ve `else if` dalları isteğe bağlıdır; yalnızca `if` de yazabilirsin.' },
  { p: 'Koşullar sırayla denenir; ilk doğru olan dal çalışır ve diğerleri atlanır. Bu yüzden `else if` sıralaması önemlidir.' },
  { fig: FIG_IF, caption: 'Üç dallı kararın akış şeması. Her okuma yukarıdan girer ve yalnızca bir kutuya ulaşır; “evet” çıkan ilk sorudan sonra aşağıdaki sorular sorulmaz.' },
  { p: 'Şemadaki ikinci soruya dikkat et: `deger < 700` sorusuna yalnızca ilk soruya “hayır” diyenler gelir. Yani oraya gelen değer zaten 300 ya da daha büyüktür; `deger >= 300 && deger < 700` yazmana gerek kalmaz. Zincirin gücü buradadır: her soru bir öncekinin elediklerini devralır.' },
  { h: 'Karşılaştırma ve mantık işleçleri' },
  { table: { head: ['İşleç', 'Anlamı'], rows: [['`==`', 'eşit mi? (tek `=` atamadır!)'], ['`!=`', 'eşit değil mi?'], ['`<  >  <=  >=`', 'küçük / büyük'], ['`&&`', 've (ikisi de doğru)'], ['`||`', 'veya (en az biri doğru)'], ['`!`', 'değil (tersi)']] } },
  { box: 'mistake', text: '`if (x = 5)` yazmak en sık hatadır: bu bir **atama**dır, x’i 5 yapar ve her zaman doğru sayılır. Karşılaştırma için `==` kullan.' },
  { p: 'İki koşulu birleştirmek için `&&` (ve) ile `||` (veya) kullanılır. Günlük dildeki “veya” çoğu zaman “ya biri ya öteki” demektir; programdaki `||` ise ikisi birden doğruyken de doğrudur.' },
  { table: { head: ['A', 'B', '`A && B`', '`A || B`', '`!A`'], rows: [['yanlış', 'yanlış', 'yanlış', 'yanlış', 'doğru'], ['yanlış', 'doğru', 'yanlış', 'doğru', 'doğru'], ['doğru', 'yanlış', 'yanlış', 'doğru', 'yanlış'], ['doğru', 'doğru', 'doğru', 'doğru', 'yanlış']] } },
  { h: 'Süslü parantez ve eşik' },
  { p: 'Süslü parantezler `{ }` bir dalın nerede başlayıp bittiğini belirler. Parantezsiz `if` yalnızca **hemen ardındaki tek satırı** kapsar; girinti derleyici için hiçbir şey ifade etmez. Bu yüzden tek satır bile olsa parantez koymak iyi bir alışkanlıktır.' },
  { p: 'Karşılaştırdığın sayıya **eşik** denir. Eşiğin tam üstündeki değer için `<` ile `<=` farklı sonuç verir. Uygulamadaki potansiyometre tam ortadayken `analogRead` ' + KOSUL_ORTA + ' okur; `deger > 512` koşulu bu yüzden ortada **yanlış**tır.' },
  { h: 'Çözümlü örnekler' },
  { code: KOSUL_EX1 },
  { example: { title: 'Örnek 1: Hangi dal çalışır?', q: 'Yukarıdaki program için okuma sırasıyla 150, ' + KOSUL_ORTA + ', ' + KOSUL_UST + ' ve 1023 olursa her seferinde ne yazılır?', steps: ['150: ilk soru `150 < ' + KOSUL_ALT + '` doğru. **' + kosulDal(150) + '** yazılır, gerisine bakılmaz.', KOSUL_ORTA + ': `' + KOSUL_ORTA + ' < ' + KOSUL_ALT + '` yanlış, sıradaki soru `' + KOSUL_ORTA + ' < ' + KOSUL_UST + '` doğru: **' + kosulDal(KOSUL_ORTA) + '**.', KOSUL_UST + ': ilk soru yanlış. İkinci soru `' + KOSUL_UST + ' < ' + KOSUL_UST + '` de yanlıştır, çünkü bir sayı kendisinden küçük değildir. Geriye `else` kalır: **' + kosulDal(KOSUL_UST) + '**.', '1023: iki soru da yanlış: **' + kosulDal(1023) + '**.'], result: 'Sırasıyla ' + [150, KOSUL_ORTA, KOSUL_UST, 1023].map(kosulDal).join(', ') + '. Eşiğin tam kendisi (' + KOSUL_UST + ') üst dala düşer; alt dala düşmesini isteseydin `<=` yazardın.' } },
  { code: KOSUL_EX2 },
  { example: { title: 'Örnek 2: İki hatayı bul', q: 'Bu programı yazan kişi x 10 ile 20 arasında değilse DISARDA, y sıfır değilse SIFIR DEGIL yazmasını ve y’nin 3 kalmasını bekliyor. Program gerçekte ne yazar?', steps: ['`10 < x < 20` soldan sağa hesaplanır. Önce `10 < 50` sorulur: doğru, yani 1.', 'Sonra `1 < 20` sorulur: bu da doğru. x kaç olursa olsun sonuç hep doğrudur ve **ARADA** yazılır.', '`if (y = 0)` bir karşılaştırma değil atamadır: y’ye 0 yazılır, ifadenin değeri 0, yani yanlıştır. `else` dalı çalışır: **SIFIR DEGIL**.', 'Son satır y’yi yazdırır: atama yüzünden artık **0**.'], result: 'Çıktı: ARADA, SIFIR DEGIL, 0. İkinci satır doğru göründüğü için hata gizlenir; y’nin bozulduğu ancak son satırda anlaşılır. Doğrusu: `if (x > 10 && x < 20)` ve `if (y == 0)`.' } },
  { code: KOSUL_EX3 },
  { example: { title: 'Örnek 3: Pencere koşulu yaz', q: 'LED yalnızca okuma 400 ile 600 arasındayken (ikisi de dahil) yansın. Yukarıdaki çözümde pot tam ortadayken ve %80’deyken ne olur?', given: ['pot ortada: okuma ' + KOSUL_ORTA, 'pot %80: okuma ≈ 818'], steps: ['“Arasında” iki koşulun **birlikte** sağlanması demektir: alt sınırdan büyük ya da eşit **ve** üst sınırdan küçük ya da eşit. Bu `&&` ile yazılır.', 'Ortada: `' + KOSUL_ORTA + ' >= 400` doğru, `' + KOSUL_ORTA + ' <= 600` doğru. İkisi de doğru olduğundan LED yanar.', '%80’de: `818 >= 400` doğru ama `818 <= 600` yanlış. `&&` için biri yanlışsa sonuç yanlıştır: LED söner.'], result: 'Ortada PENCERE ICI, %80’de PENCERE DISI. Aynı işi `||` ile tersinden de yazabilirdin: `deger < 400 || deger > 600` ise söndür.', verify: [KOSUL_ORTA >= 400 && KOSUL_ORTA <= 600 ? 1 : 0, 1, 0] } },
  { h: 'Sık yapılan hatalar' },
  { box: 'mistake', text: '`if (deger > 512);` diye satır sonuna noktalı virgül koymak. Noktalı virgül “boş komut” sayılır; koşul yalnızca onu kapsar ve alttaki blok koşula bakılmadan her zaman çalışır.' },
  { box: 'mistake', text: 'Geniş koşulu öne yazmak: önce `deger > 300`, sonra `deger > 700` sorulursa 700’den büyük her değer ilk dala takılır, ikinci dal hiç çalışmaz. Dar olanı öne al ya da zinciri küçükten büyüğe kur.' },
  { h: 'Gerçek dünyayla fark' },
  { p: 'Gerçek bir potansiyometreden gelen okuma el değmese bile birkaç basamak oynar. Değer tam eşiğin üstündeyse (ör. 511, 513, 512…) LED titrer ve seri porta YUKSEK ile DUSUK karışık gelir. Bu simülatörde okuma gürültüsü modellenmez: değer sabit kalır, titreme görmezsin. Gerçek devrede çözüm iki eşik kullanmaktır; bunu 7.11’de **histerezis** adıyla öğreneceksin.' },
  { recap: ['`if` bir soru sorar; cevap doğruysa blok çalışır, değilse atlanır.', '`else if` zincirinde ilk doğru dal çalışır, gerisine bakılmaz: sıra önemlidir.', '`==` karşılaştırır, `=` atar.', '`&&` ikisinin de, `||` en az birinin doğru olmasını ister; `!` tersine çevirir.', 'Aralık kontrolü `x > 10 && x < 20` biçiminde yazılır; `10 < x < 20` çalışmaz.', 'Eşiğin tam kendisi için `<` ile `<=` farklı davranır.'] },
  { check: [{ q: '`if (a > 5 || a < 0)` koşulu a = 3 için doğru mu?', a: 'Hayır. 3 > 5 yanlış, 3 < 0 yanlış; `||` için en az biri doğru olmalı.' }, { q: 'Not 50 ve üstüyse GECTI, değilse KALDI yazdıran koşulu nasıl yazarsın?', a: '`if (notu >= 50) { ... } else { ... }`. `>` yazarsan tam 50 alan kalır.' }, { q: '`if (!hazir)` ne zaman çalışır?', a: '`hazir` yanlışken (false ya da 0). `!` değeri tersine çevirir.' }, { q: 'Üç dallı zincirde `else` dalını silersen ve hiçbir koşul doğru değilse ne olur?', a: 'Hiçbir dal çalışmaz, program zincirden sonraki satırdan devam eder. LED en son hangi durumdaysa öyle kalır.' }, { q: 'Bir kapı alarmı “kapı açık VE saat gece” iken çalsın. Hangi işleç gerekir?', a: '`&&`. İki koşulun birlikte doğru olması isteniyor: `if (kapiAcik && gece)`.' }] },
];

// ------------------------------------------------------------------ 7.3 döngüler

const DONGU_N = 4;
const DONGU_KARE = Array.from({ length: DONGU_N }, (_, i) => (i + 1) ** 2);
const DONGU_KARE_TOP = DONGU_KARE.reduce((a, b) => a + b, 0);
const DONGU_GERI = [];
for (let i = 10; i > 0; i -= 3) DONGU_GERI.push(i);
const DONGU_YARI = [];
for (let n = 1000; n >= 10; ) {
  n = Math.trunc(n / 2);
  DONGU_YARI.push(n);
}
const DONGU_GEC = 120;
const DONGU_LED = 6;

const FIG_FOR = sketch(
  `${ARROW_DEF}${sym.box(55, 62, 86, 24, 'int i = 0')}${sym.arrow(98, 62, 128, 62)}${dia(180, 62, 104, 44, 'i < 5 ?')}${sym.arrow(180, 84, 180, 112)}${tx(186, 103, 'evet', 'start', 'sk-al')}${sym.box(180, 125, 110, 24, 'gövde { ... }')}${sym.arrow(235, 125, 285, 125)}${sym.box(315, 125, 58, 24, 'i++')}<path class="sk-a" d="M315 113 V62 H234" marker-end="url(#ar)"/>${sym.arrow(180, 40, 180, 16)}${tx(188, 20, 'hayır: döngü biter', 'start', 'sk-al')}`,
  380,
  145,
);
const FIG_KAYAN = sketch(
  Array.from({ length: DONGU_LED }, (_, i) => tx(40, 24 + i * 20, `pin ${8 + i}`, 'end') + wave(52, 26 + i * 20, 300, 11, DONGU_LED * DONGU_GEC, 0, i === DONGU_LED - 1 ? [i * DONGU_GEC] : [i * DONGU_GEC, (i + 1) * DONGU_GEC])).join('') +
    ticks(52, 134, 300, DONGU_LED * DONGU_GEC, [0, 120, 240, 360, 480, 600, 720]) +
    tx(378, 150, 'ms', 'end'),
  380,
  158,
);

const DONGU_EX1 = `void setup() {
  Serial.begin(9600);
  int toplam = 0;
  for (int i = 1; i <= ${DONGU_N}; i++) {
    toplam = toplam + i * i;
  }
  Serial.println(toplam);
  for (int k = 10; k > 0; k -= 3) {
    Serial.println(k);
  }
}

void loop() {
}
`;
const DONGU_EX3 = `void setup() {
  Serial.begin(9600);
  int n = 1000;
  int adim = 0;
  while (n >= 10) {
    n = n / 2;
    adim++;
  }
  Serial.println(adim);
  Serial.println(n);
}

void loop() {
}
`;

const TH_DONGU = [
  { h: 'Neden önemli?' },
  { p: 'Altı LED’i sırayla yakmak için altı kez aynı üç satırı yazabilirsin. Peki LED sayısı 60 olursa? Bilgisayarın en iyi yaptığı iş, aynı şeyi hiç sıkılmadan ve hiç şaşırmadan tekrarlamaktır. Döngü, “şu işi şu kadar kez yap” ya da “şu olana kadar yapmaya devam et” demenin yoludur. Tekrarı sen yazmazsın, yalnızca kuralını söylersin.' },
  { h: 'for döngüsü' },
  { code: 'for (int i = 0; i < 5; i++) {\n  // 5 kez çalışır: i = 0, 1, 2, 3, 4\n}' },
  { list: ['**Başlangıç** `int i = 0`: bir kez çalışır.', '**Koşul** `i < 5`: her turdan önce denetlenir; yanlışsa döngü biter.', '**Artış** `i++`: her turun sonunda çalışır.'] },
  { fig: FIG_FOR, caption: '`for` döngüsünün akışı: başlangıç bir kez, sonra soru, gövde ve artış bir çember gibi döner. Koşul ilk seferde yanlışsa gövde hiç çalışmaz.' },
  { p: 'Parantezdeki üç parça noktalı virgülle ayrılır ve her birinin işi farklıdır. `i` değişkenine **döngü değişkeni** ya da sayaç denir: kaçıncı turda olduğunu tutar. `i++`, `i = i + 1` yazmanın kısa yoludur; `i += 2` ikişer, `i--` geriye doğru sayar. Döngü bittiğinde `i` yok olur, çünkü parantezin içinde tanımlanmıştır.' },
  { p: 'Neden 1’den değil 0’dan başlıyoruz? `i = 0; i < 5` kalıbında tur sayısı doğrudan koşuldaki sayıdır (5) ve 7.5’te göreceğin dizilerin numaralaması da 0’dan başlar. 1’den başlamak yasak değildir: `i = 1; i <= 5` de 5 tur döner.' },
  { h: 'while döngüsü' },
  { code: 'while (sicaklik < 30) {\n  // koşul doğru olduğu sürece\n}' },
  { p: 'Kaç kez döneceği önceden bilinmiyorsa `while` daha uygundur. `loop()` fonksiyonunun kendisi de sonsuz bir döngüdür.' },
  { box: 'mistake', text: 'Koşulu hiç yanlış olmayan bir `while` **sonsuz döngü**dür: program orada takılır, `loop()`’un geri kalanı hiç çalışmaz.' },
  { p: '`while` yalnızca koşulu bilir; başlangıcı ve artışı **sen** yazarsın. Koşulu yanlış yapacak satırı (çoğu zaman bir artışı) gövdeye koymayı unutursan sonsuz döngü kaçınılmazdır. İki yardımcı sözcük daha vardır: `break` döngüden hemen çıkar, `continue` o turun kalanını atlayıp bir sonraki tura geçer.' },
  { table: { head: ['Durum', 'Uygun döngü', 'Örnek'], rows: [['Tur sayısı belli', '`for`', '6 pini çıkış yap'], ['Bir olay olana kadar', '`while`', 'değer 1000’i geçene kadar ikiye katla'], ['Kart açık olduğu sürece', '`loop()`', 'sensörü oku, kararı ver']] } },
  { h: 'Döngü ve zaman' },
  { fig: FIG_KAYAN, caption: 'Kayan ışığın zaman çizelgesi (gecikme ' + DONGU_GEC + ' ms). Her pin sırayla ' + DONGU_GEC + ' ms yüksek kalır; bir tam tur ' + DONGU_LED + ' × ' + DONGU_GEC + ' = ' + DONGU_LED * DONGU_GEC + ' ms sürer.' },
  { p: 'Gövdede `delay` varsa döngünün toplam süresi tur sayısı ile gecikmenin çarpımıdır. Bu süre boyunca kart başka hiçbir işe bakamaz. Şimdilik sorun değil; birden çok işi aynı anda yürütmeyi 7.7’de öğreneceksin.' },
  { h: 'Çözümlü örnekler' },
  { code: DONGU_EX1 },
  { example: { title: 'Örnek 1: Döngüyü elle izle', q: 'Yukarıdaki program ne yazdırır? Her turda değişkenlerin değerini bir tabloya yazarak bul.', steps: ['İlk döngü: i = 1 ile başlar, `i <= ' + DONGU_N + '` doğru olduğu sürece döner. Turlarda eklenen değerler i × i: ' + DONGU_KARE.join(', ') + '.', 'toplam adım adım: ' + DONGU_KARE.map((_, k) => DONGU_KARE.slice(0, k + 1).reduce((a, b) => a + b, 0)).join(' → ') + '. i = ' + (DONGU_N + 1) + ' olunca koşul yanlış, döngü biter: **' + DONGU_KARE_TOP + '** yazılır.', 'İkinci döngü: k = 10’dan başlar, her turda 3 azalır, `k > 0` iken döner: ' + DONGU_GERI.join(', ') + '.', 'Son turdan sonra k = ' + (DONGU_GERI[DONGU_GERI.length - 1] - 3) + ' olur, koşul yanlıştır; bu değer **yazılmaz**.'], result: 'Çıktı: ' + DONGU_KARE_TOP + ', ardından ' + DONGU_GERI.join(', ') + '. İkinci döngü ' + DONGU_GERI.length + ' tur döner.', verify: [DONGU_KARE_TOP, 30, 0] } },
  { example: { title: 'Örnek 2: Hatayı bul', q: 'Şu parça 0’dan 4’e kadar sayıları yazmak istiyor ama ekrana durmadan 0 yazıyor: `int i = 0; while (i < 5) { Serial.println(i); }`. Neden, nasıl düzelir?', steps: ['Koşul `i < 5`. i 0 ile başlar: koşul doğru, gövde çalışır ve 0 yazılır.', 'Gövdede i’yi değiştiren hiçbir satır yok. Koşul yeniden sorulduğunda i hâlâ 0’dır: yine doğru.', 'Bu sonsuza kadar sürer: sonsuz döngü. Düzeltme: gövdenin sonuna `i++;` ekle. Böylece i = 5 olduğunda koşul yanlış olur ve döngü biter.'], result: 'Eksik olan artıştır. `for` kullansaydın artışı parantezde yazmak zorunda kalır, unutamazdın: sayarak dönen işlerde `for` daha güvenlidir.' } },
  { code: DONGU_EX3 },
  { example: { title: 'Örnek 3: while kaç tur döner?', q: 'Yukarıdaki program 1000’i, 10’un altına düşene kadar ikiye bölüyor. `adim` ve `n` için ne yazılır?', given: ['n = 1000', 'tam sayı bölmesi: ondalık atılır'], steps: ['Her turda n yarıya iner. Tam sayı bölmesine dikkat: 125 / 2 = 62, 31 / 2 = 15, 15 / 2 = 7.', 'Değerler sırayla: ' + DONGU_YARI.join(', ') + '.', 'Son değer ' + DONGU_YARI[DONGU_YARI.length - 1] + ' için `n >= 10` yanlıştır, döngü biter. Gövde toplam ' + DONGU_YARI.length + ' kez çalıştı.'], result: '`adim` = ' + DONGU_YARI.length + ', `n` = ' + DONGU_YARI[DONGU_YARI.length - 1] + '. Tur sayısını önceden kestirmek zor olduğu için burada `while` doğru seçimdir.', verify: [DONGU_YARI.length, 7, 0] } },
  { h: 'Sık yapılan hatalar' },
  { box: 'mistake', text: 'Bir fazla ya da bir eksik dönmek: `for (int i = 0; i <= 6; i++)` 6 değil **7** tur döner (0 dahil). Tur sayısından emin değilsen ilk ve son değeri elle yaz.' },
  { box: 'mistake', text: '`for (int i = 0; i < 5; i++);` diye parantezden sonra noktalı virgül koymak. Döngü boş komutu 5 kez çalıştırır, alttaki blok yalnızca bir kez çalışır.' },
  { h: 'Gerçek kartla farklar' },
  { p: 'Sonsuz döngüye giren gerçek bir Uno bozulmaz ama o döngüden başka hiçbir şey yapmaz; çoğu zaman karta yeniden kod yüklemek gerekir. Simülatörde de aynı şey olur: kart o satırlarda döner durur. Kodu düzeltip yeniden çalıştırman yeterlidir.' },
  { recap: ['`for (başlangıç; koşul; artış)`: tur sayısı belli olan işler için.', '`while (koşul)`: bir şey olana kadar süren işler için; artışı sen yazarsın.', 'Koşul her turdan **önce** sorulur; ilk seferde yanlışsa gövde hiç çalışmaz.', 'Koşulu yanlış yapacak bir satır yoksa döngü sonsuzdur.', 'Döngü değişkeni pin numarası ya da dizi indeksi olarak kullanılabilir.', 'Gövdedeki `delay` × tur sayısı = döngünün süresi.'] },
  { check: [{ q: '`for (int i = 3; i <= 9; i += 3)` döngüsünde i hangi değerleri alır?', a: '3, 6, 9: üç tur. i = 12 olunca koşul yanlıştır.' }, { q: '`for (int i = 5; i < 5; i++)` gövdesi kaç kez çalışır?', a: 'Hiç. Koşul daha ilk soruda yanlıştır.' }, { q: 'Kayan ışıkta gecikmeyi 80 ms yaparsan bir tam tur kaç ms sürer?', a: DONGU_LED + ' × 80 = ' + DONGU_LED * 80 + ' ms. Tur sayısı ile gecikme çarpılır.' }, { q: '10’dan 1’e geri sayan bir `for` nasıl yazılır?', a: '`for (int i = 10; i >= 1; i--)`. Başlangıç büyük, koşul “hâlâ 1 ya da üstünde mi”, artış yerine azaltma.' }, { q: '`break` ile `continue` arasındaki fark nedir?', a: '`break` döngüyü tümüyle bitirir; `continue` yalnızca o turun kalanını atlar, döngü sürer.' }] },
];

// ------------------------------------------------------------------ 7.4 fonksiyonlar

const FONK_C = 37;
const cToF = (c) => (c * 9) / 5 + 32;
const FONK_KEZ = 3;
const FONK_SURE = 200;

const FIG_CAGRI = sketch(
  `${ARROW_DEF}${sym.box(80, 62, 130, 76)}${tx(80, 40, 'setup()')}${tx(80, 66, 'int s = kare(12);')}${sym.box(300, 62, 130, 76)}${tx(300, 40, 'int kare(int n)')}${tx(300, 66, 'return n * n;')}${sym.arrow(147, 48, 233, 48, 'n = 12')}${sym.arrow(233, 82, 147, 82, '144')}${tx(190, 122, 'çağıran bekler, sonuç gelince kaldığı yerden sürer')}`,
  380,
  132,
);

const FONK_EX1 = `int topla(int a, int b) {
  return a + b;
}

int kare(int n) {
  return n * n;
}

int enBuyuk(int a, int b) {
  if (a > b) return a;
  return b;
}

void setup() {
  Serial.begin(9600);
  Serial.println(kare(topla(2, 3)));
  Serial.println(enBuyuk(4, 9));
}

void loop() {
}
`;
const FONK_EX2 = `int sayac = 0;

void artir() {
  int sayac = 0;
  sayac++;
}

float cToF(float c) {
  return 9 / 5 * c + 32;
}

void setup() {
  Serial.begin(9600);
  artir();
  artir();
  Serial.println(sayac);
  Serial.println(cToF(${FONK_C}));
}

void loop() {
}
`;
const FONK_EX3 = `void yanSon(int pin, int kez) {
  for (int i = 0; i < kez; i++) {
    digitalWrite(pin, HIGH);
    delay(${FONK_SURE});
    digitalWrite(pin, LOW);
    delay(${FONK_SURE});
  }
}

void setup() {
  Serial.begin(9600);
  pinMode(13, OUTPUT);
  yanSon(13, ${FONK_KEZ});
  Serial.println(millis());
}

void loop() {
}
`;

const TH_FONK = [
  { h: 'Neden önemli?' },
  { p: 'Bir yemek kitabında “hamuru yoğur” yazar; nasıl yoğrulacağı başka bir sayfada bir kez anlatılmıştır. Her tarifte baştan anlatılsaydı kitap on kat kalın olur, yoğurma yöntemi değişince her sayfayı düzeltmen gerekirdi. Fonksiyon da budur: bir işe ad verirsin, bir kez yazarsın, istediğin yerden adıyla çağırırsın. Aslında ilk dersten beri fonksiyon kullanıyorsun: `digitalWrite`, `delay`, `setup` ve `loop` birer fonksiyondur.' },
  { h: 'Fonksiyon anatomisi' },
  { code: 'int kare(int n) {     // dönüş türü, ad, parametreler\n  return n * n;        // sonucu geri ver\n}\n\nint s = kare(7);      // çağır: s = 49' },
  { list: ['**Dönüş türü:** fonksiyonun geri verdiği değerin türü; bir şey döndürmüyorsa `void`.', '**Parametreler:** fonksiyona dışarıdan verilen değerler; içeride değişken gibi kullanılır.', '**return:** sonucu döndürür ve fonksiyondan çıkar.'] },
  { p: 'Fonksiyonu **tanımlamak** ile **çağırmak** ayrı şeylerdir. Tanım, tarifi yazmaktır; tek başına hiçbir şey çalıştırmaz. Çağrı (`kare(7)`) tarifi uygular. Çağrıda verdiğin değere **argüman** denir; argüman sırayla parametrelere kopyalanır.' },
  { fig: FIG_CAGRI, caption: 'Çağrı anında 12, n parametresine kopyalanır; fonksiyon çalışır, `return` ile 144 geri gelir ve `kare(12)` yazan yerin değeri olur.' },
  { p: 'Değer döndüren bir fonksiyon çağrısı, bir sayı yazabildiğin her yere yazılabilir: bir atamanın sağına, bir `if` koşuluna, hatta başka bir fonksiyonun argümanına. `void` fonksiyon ise bir iş yapar ama geriye değer vermez; tek başına bir satır olarak çağrılır: `yak(13, 300);`.' },
  { h: 'Neden fonksiyon?' },
  { p: 'Aynı 3 satırı 10 yerde yazmak yerine bir kez yazıp 10 kez çağırırsın. Hata düzeltmek tek yerde olur, kod okunur hale gelir: `yak(13, 300)` ne yaptığını adıyla anlatır.' },
  { h: 'Kapsam: değişken nerede yaşar?' },
  { box: 'note', text: 'Fonksiyon içinde tanımlanan değişken **yereldir**: fonksiyon bitince yok olur. Dışarıda tanımlanan **global** değişkene her yerden erişilir.' },
  { table: { head: ['Soru', 'Yerel', 'Global'], rows: [['Nerede tanımlanır?', 'fonksiyonun içinde', 'tüm fonksiyonların dışında'], ['Kim görür?', 'yalnızca o fonksiyon', 'bütün fonksiyonlar'], ['Ne kadar yaşar?', 'fonksiyon bitene kadar', 'kart açık olduğu sürece']] } },
  { p: 'Parametreler de yereldir ve argümanın **kopyasını** tutar. Bu yüzden iki fonksiyonda aynı adı (`n`, `i`, `pin`) rahatça kullanabilirsin: birbirlerini görmezler. Tarif benzetmesi burada bozulur: gerçek mutfakta herkes aynı tezgâhı kullanır, fonksiyonların ise her birinin kendi küçük tezgâhı vardır ve iş bitince silinir.' },
  { h: 'Çözümlü örnekler' },
  { code: FONK_EX1 },
  { example: { title: 'Örnek 1: İç içe çağrıyı izle', q: 'Yukarıdaki program hangi iki sayıyı yazdırır? Çağrıları içten dışa doğru çöz.', steps: ['`kare(topla(2, 3))`: önce içteki çağrı hesaplanır. `topla` içinde a = 2, b = 3 olur ve 5 döner.', 'Şimdi satır `kare(5)` gibidir: n = 5, 5 × 5 = **25** döner ve yazdırılır.', '`enBuyuk(4, 9)`: a = 4, b = 9. `4 > 9` yanlış olduğundan ilk `return` atlanır, ikinci `return b;` çalışır: **9**.', 'Dikkat: `return` çalıştığı anda fonksiyon biter. a büyük olsaydı ikinci `return` satırına hiç gelinmezdi.'], result: 'Çıktı: 25 ve 9.', verify: [(2 + 3) ** 2, 25, 0] } },
  { code: FONK_EX2 },
  { example: { title: 'Örnek 2: İki hatayı bul', q: 'Programı yazan kişi `artir()` iki kez çağrılınca 2, `cToF(' + FONK_C + ')` için ' + cToF(FONK_C).toFixed(2) + ' görmeyi bekliyor. Gerçekte ne yazılır?', steps: ['`artir` içindeki `int sayac = 0;` **yeni ve yerel** bir değişken oluşturur. Adı aynı olsa da globaldeki `sayac` ile ilgisi yoktur; ona **gölgeleme** denir.', 'Yerel `sayac` 1 olur ve fonksiyon bitince yok olur. Global `sayac` hiç değişmedi: **0** yazılır. Düzeltme: `artir` içindeki `int` sözcüğünü (ve `= 0` atamasını) kaldır.', '`9 / 5 * c`: işlem soldan sağa yapılır. Önce `9 / 5` hesaplanır; ikisi de tam sayı olduğundan sonuç 1’dir.', 'Sonra 1 × ' + FONK_C + ' + 32 = ' + (FONK_C + 32) + ' bulunur: **' + (FONK_C + 32).toFixed(2) + '** yazılır. Düzeltme: `c * 9.0 / 5.0 + 32.0`.'], result: 'Çıktı: 0 ve ' + (FONK_C + 32).toFixed(2) + '. Düzeltilmiş hali 2 ve ' + cToF(FONK_C).toFixed(2) + ' yazar.', verify: [cToF(FONK_C), 98.6, 0.001] } },
  { code: FONK_EX3 },
  { example: { title: 'Örnek 3: Fonksiyon yaz ve süresini hesapla', q: 'Verilen pini istenen sayıda yakıp söndüren `yanSon(pin, kez)` fonksiyonu yukarıdaki gibi yazıldı. `yanSon(13, ' + FONK_KEZ + ')` ne kadar sürer, son satır yaklaşık kaç yazar?', given: ['yanık süre = ' + FONK_SURE + ' ms', 'sönük süre = ' + FONK_SURE + ' ms'], steps: ['Bir yanıp sönme = ' + FONK_SURE + ' + ' + FONK_SURE + ' = ' + 2 * FONK_SURE + ' ms.', 'Döngü `kez` kadar döner: ' + FONK_KEZ + ' × ' + 2 * FONK_SURE + ' = ' + FONK_KEZ * 2 * FONK_SURE + ' ms.', 'Fonksiyon bitmeden `setup()` bir sonraki satıra geçemez. `millis()` bu yüzden yaklaşık ' + FONK_KEZ * 2 * FONK_SURE + ' yazar.'], result: 'Yaklaşık ' + FONK_KEZ * 2 * FONK_SURE + ' ms. `yanSon(12, 5)` yazarak aynı kodu başka pin ve başka sayı için yeniden kullanabilirsin: fonksiyonun kazancı budur.', verify: [FONK_KEZ * 2 * FONK_SURE, 1200, 0] } },
  { h: 'Sık yapılan hatalar' },
  { box: 'mistake', text: 'Dönüş türü `int` olan fonksiyonda `return` yazmayı unutmak. Bu simülatör böyle bir fonksiyondan 0 döndürür; gerçek kartta sonuç belirsizdir. Değer döndürmeyecekse türü `void` yap.' },
  { box: 'mistake', text: 'Bir fonksiyonu başka bir fonksiyonun (ör. `setup`) süslü parantezleri içinde tanımlamak. Fonksiyonlar yan yana, hepsinin dışında tanımlanır; içeride yalnızca çağrılır.' },
  { h: 'Gerçek kartla farklar' },
  { p: 'Arduino’da bir fonksiyonu, kullanıldığı yerin altında tanımlasan da çalışır; bu simülatörde de öyledir. Her çağrı gerçek kartta birkaç mikrosaniye ve bir miktar bellek harcar; simülatör bu bellek kullanımını modellemez. Bu derslerdeki boyutta programlarda bunun önemi yoktur.' },
  { recap: ['Fonksiyon = dönüş türü + ad + parametreler + gövde.', 'Tanımlamak tarifi yazmaktır; çalışması için çağrılması gerekir.', '`return` değeri geri verir ve fonksiyonu hemen bitirir; değer yoksa tür `void` olur.', 'Argümanlar parametrelere kopyalanır; içeride değiştirmek dışarıyı etkilemez.', 'Yerel değişken fonksiyonla birlikte doğar ve ölür; global değişken hep yaşar.', 'Aynı adla yerel değişken tanımlamak globali gölgeler.'] },
  { check: [{ q: '`int ikiKat(int x) { return 2 * x; }` için `ikiKat(ikiKat(3))` kaçtır?', a: '12. İçteki çağrı 6 döndürür, dıştaki 6’yı ikiye katlar.' }, { q: '`void selamla() { Serial.println("Merhaba"); }` tanımlandı ama ekrana hiçbir şey çıkmıyor. En olası neden nedir?', a: 'Fonksiyon hiç çağrılmamıştır. Tanım yalnızca tarifi yazar; `setup()` ya da `loop()` içinde `selamla();` satırı gerekir.' }, { q: 'Bir fonksiyonun içinde tanımlanan `int gecici` değişkenini `loop()` içinden yazdırabilir misin?', a: 'Hayır. Yerel değişken yalnızca tanımlandığı fonksiyonda görünür; simülatör “tanımlı değil” hatası verir.' }, { q: '`float yarisi(int n) { return n / 2; }` fonksiyonu `yarisi(5)` için ne döndürür?', a: '2.00. `n / 2` iki tam sayının bölümüdür; ondalık atıldıktan sonra float’a çevrilir. `n / 2.0` yazılmalı.' }, { q: 'Üç farklı pinde aynı yanıp sönmeyi yapacaksın. Fonksiyonun hangi bilgiyi parametre olarak alması gerekir?', a: 'Pin numarasını (istersen süreyi de). Değişen şey parametre olur, değişmeyen şey gövdede kalır.' }] },
];

// ------------------------------------------------------------------ 7.5 diziler

const DIZI_D = [12, 7, 19, 3, 15];
const DIZI_NOT = [70, 85, 90, 65, 100];
const DIZI_TOP = DIZI_D.reduce((a, b) => a + b, 0);
const DIZI_IZ = DIZI_D.slice(1).reduce((acc, v) => [...acc, Math.min(acc[acc.length - 1], v)], [DIZI_D[0]]);
const DIZI_80 = DIZI_NOT.filter((n) => n >= 80).length;

const FIG_DIZI = sketch(
  `${tx(30, 20, 'int notlar[] = {70, 85, 90, 65, 100};', 'start')}${cells(30, 34, 54, 30, DIZI_NOT, DIZI_NOT.map((_, i) => `[${i}]`))}<rect class="sk-a" stroke-dasharray="4 3" x="300" y="34" width="54" height="30"/>${tx(327, 53, '?', 'middle', 'sk-al')}${tx(327, 78, '[5]', 'middle', 'sk-al')}${tx(30, 104, 'eleman sayısı 5, son indeks 4; [5] dizinin dışıdır', 'start')}`,
  380,
  116,
);

const DIZI_EX1 = `int d[] = {${DIZI_D.join(', ')}};

void setup() {
  Serial.begin(9600);
  int enKucuk = d[0];
  int toplam = d[0];
  for (int i = 1; i < 5; i++) {
    if (d[i] < enKucuk) enKucuk = d[i];
    toplam += d[i];
  }
  Serial.println(enKucuk);
  Serial.println(toplam / 5);
}

void loop() {
}
`;
const DIZI_EX2 = `int notlar[] = {${DIZI_NOT.join(', ')}};

void setup() {
  Serial.begin(9600);
  int toplam = 0;
  for (int i = 0; i <= 5; i++) {
    toplam += notlar[i];
  }
  Serial.println(toplam);
}

void loop() {
}
`;
const DIZI_EX3 = `int notlar[] = {${DIZI_NOT.join(', ')}};
int pinler[] = {8, 9, 10, 11, 12, 13};
const int ADET = 6;

void setup() {
  Serial.begin(9600);
  int basarili = 0;
  for (int i = 0; i < 5; i++) {
    if (notlar[i] >= 80) basarili++;
  }
  Serial.println(basarili);
  for (int i = 0; i < ADET; i++) {
    pinMode(pinler[i], OUTPUT);
  }
}

void loop() {
  for (int i = ADET - 1; i >= 0; i--) {
    digitalWrite(pinler[i], HIGH);
    delay(100);
    digitalWrite(pinler[i], LOW);
  }
}
`;

const TH_DIZI = [
  { h: 'Neden önemli?' },
  { p: 'Beş sınav notunu `not1`, `not2`, `not3`, `not4`, `not5` diye beş ayrı değişkende tutabilirsin. Ortalamayı almak için beşini tek tek yazarsın. Not sayısı 30 olunca bu yöntem çöker. Dizi, aynı türden değerleri **tek bir adın** altında, numaralı gözlerde tutar: bir apartmanın posta kutuları gibi. Numarayı bir döngü değişkenine bağladığın anda 5 eleman ile 500 eleman arasında kod farkı kalmaz.' },
  { h: 'Dizi ve indeks' },
  { code: 'int notlar[] = {70, 85, 90, 65, 100};\nnotlar[0]   // 70: ilk eleman\nnotlar[4]   // 100: son eleman (5 eleman: 0..4)' },
  { p: 'Dizi, aynı türden değerleri sırayla tutar. İndeks **0’dan** başlar; 5 elemanlı dizinin son indeksi 4’tür.' },
  { fig: FIG_DIZI, caption: 'Elemanlar bellekte yan yana durur. Köşeli parantezdeki sayı (indeks) kaçıncı göz olduğunu söyler.' },
  { p: 'Neden 0’dan başlıyor? İndeks aslında “baştan kaç göz ilerideyim?” sorusunun cevabıdır. İlk eleman başın tam kendisidir: 0 göz ileride. Posta kutusu benzetmesi iki yerde bozulur: dizinin bütün gözleri **aynı türdendir** (int dizisine metin koyamazsın) ve göz sayısı baştan bellidir, sonradan büyütülemez.' },
  { p: '`notlar[2]` tek başına bir değişken gibi davranır: okuyabilir (`x = notlar[2];`) ya da yazabilirsin (`notlar[2] = 95;`). Köşeli parantezin içine sabit sayı yerine bir değişken ya da hesap da yazılabilir: `notlar[i]`, `notlar[i + 1]`.' },
  { table: { head: ['Tanım', 'Sonuç'], rows: [['`int a[] = {4, 8, 15};`', '3 elemanlı; boyutu derleyici sayar'], ['`int a[5];`', '5 elemanlı; değerleri sonradan verirsin'], ['`int a[5] = {1, 2};`', 'ilk ikisi 1 ve 2, kalanlar 0'], ['`char ad[] = "Uno";`', 'karakter dizisi: metin de bir dizidir']] } },
  { h: 'Dizi ve döngü' },
  { p: 'Diziler döngülerle birlikte güçlenir: `for (int i = 0; i < 5; i++) toplam += notlar[i];`' },
  { p: 'Kalıp hep aynıdır: `i` 0’dan başlar, koşul `i < elemanSayısı` olur (küçük eşit **değil**), gövdede `dizi[i]` kullanılır. Eleman sayısını elle yazmak yerine `const int ADET = 6;` gibi bir sabitte tut; diziye eleman eklediğinde tek bir sayıyı değiştirmen yeter. İstersen sayıyı programa hesaplatabilirsin: `sizeof(notlar) / sizeof(notlar[0])` dizinin toplam bayt sayısını bir elemanın bayt sayısına böler ve 5 verir.' },
  { box: 'warn', text: 'Dizinin dışına (ör. `notlar[5]`) erişmek gerçek Arduino’da başka değişkenlerin belleğini bozar ve garip hatalara yol açar. Bu simülatör bunu yakalayıp hata verir.' },
  { h: 'Çözümlü örnekler' },
  { code: DIZI_EX1 },
  { example: { title: 'Örnek 1: En küçüğü bul', q: 'Yukarıdaki program hangi iki sayıyı yazdırır? `enKucuk` değişkenini her turda izle.', given: ['d = {' + DIZI_D.join(', ') + '}'], steps: ['Aday olarak ilk eleman seçilir: enKucuk = ' + DIZI_D[0] + '. Döngü i = 1’den başlar, çünkü 0. eleman zaten adaydır.', 'Her turda `d[i] < enKucuk` sorulur, doğruysa aday değişir. i = 1…4 için enKucuk sırayla: ' + DIZI_IZ.slice(1).join(', ') + '.', 'i = 2’de 19 < 7 yanlıştır, aday değişmez; i = 4’te 15 < 3 de yanlıştır. Sonuç **' + Math.min(...DIZI_D) + '**.', 'Toplam: ' + DIZI_D.join(' + ') + ' = ' + DIZI_TOP + '. `toplam / 5` tam sayı bölmesidir: ' + fmt(DIZI_TOP / 5, 1) + ' değil **' + Math.trunc(DIZI_TOP / 5) + '**.'], result: 'Çıktı: ' + Math.min(...DIZI_D) + ' ve ' + Math.trunc(DIZI_TOP / 5) + '. Uygulamada aynı kalıbı en büyük not için kuracaksın: yalnızca karşılaştırmanın yönü değişir.', verify: [Math.trunc(DIZI_TOP / 5), 11, 0] } },
  { code: DIZI_EX2 },
  { example: { title: 'Örnek 2: Hatayı bul', q: 'Bu program notları toplamak istiyor ama simülatörde seri porta toplam yerine bir hata düşüyor. Hata nerede?', steps: ['Dizide 5 eleman var: geçerli indeksler 0, 1, 2, 3, 4.', 'Döngü koşulu `i <= 5`. i sırayla 0, 1, 2, 3, 4 ve **5** olur: 6 tur.', 'Son turda `notlar[5]` okunur. Böyle bir göz yok; simülatör “Dizi sınırı aşıldı: indeks 5, dizi boyutu 5.” diyerek durur.', 'Düzeltme: koşulu `i < 5` yap. Artık son tur i = 4’tür.'], result: 'Hata `<=` işaretinde. Gerçek kartta hata mesajı çıkmaz: dizinin yanındaki bellekte ne varsa o okunur ve toplam anlamsız bir sayı olur. Bu yüzden simülatördeki uyarıyı ciddiye al.' } },
  { code: DIZI_EX3 },
  { example: { title: 'Örnek 3: Say ve ters yönde dolaş', q: 'Yukarıdaki program önce 80 ve üstü not sayısını yazdırıyor, sonra LED’leri bir dizi üzerinden yakıyor. Hangi sayı yazılır ve ışık hangi yöne yürür?', given: ['notlar = {' + DIZI_NOT.join(', ') + '}'], steps: ['Sayma kalıbı: sayaç 0 ile başlar, koşulu sağlayan her elemanda 1 artar. `>= 80` sağlayanlar: ' + DIZI_NOT.filter((n) => n >= 80).join(', ') + '.', 'Sayaç **' + DIZI_80 + '** olur ve yazdırılır.', '`loop` içindeki döngü `i = ADET - 1` yani 5’ten başlar, `i >= 0` iken geriye sayar: 5, 4, 3, 2, 1, 0.', '`pinler[5]` 13, `pinler[0]` 8’dir: ışık 13’ten 8’e doğru yürür. Son indeks ADET değil **ADET − 1**’dir.'], result: DIZI_80 + ' yazılır; ışık ters yönde (13 → 8) yürür. Diziyi `{13, 8, 12, 9, 11, 10}` yaparsan aynı kodla dıştan içe bir desen elde edersin: sıra artık kodda değil veridedir.', verify: [DIZI_80, 3, 0] } },
  { h: 'Sık yapılan hatalar' },
  { box: 'mistake', text: '5 elemanlı dizinin son elemanına `notlar[5]` diye ulaşmaya çalışmak. Son indeks her zaman eleman sayısının bir eksiğidir.' },
  { box: 'mistake', text: 'Toplam ya da sayaç değişkenini 0 ile başlatmadan `toplam += ...` yazmak ve en büyük ararken adayı 0 seçmek. Bütün değerler negatifse 0 hiçbir elemandan gelmediği halde “en büyük” çıkar; adayı her zaman dizinin ilk elemanından seç.' },
  { h: 'Gerçek kartla farklar' },
  { p: 'Bellek darlığı gerçek kartta diziyle birlikte hissedilir: Uno’da 500 elemanlı bir `int` dizisi 1000 bayt, yani belleğin yarısıdır. Simülatör bellek dolmasını modellemez; gerçek kartta çok büyük diziler programın sebepsiz yere yeniden başlamasına yol açabilir.' },
  { recap: ['Dizi, aynı türden değerleri tek ad altında numaralı gözlerde tutar.', 'İndeks 0’dan başlar; n elemanlı dizinin son indeksi n − 1’dir.', 'Dolaşma kalıbı: `for (int i = 0; i < n; i++)` ve gövdede `dizi[i]`.', 'Toplam, sayma, en büyük/en küçük aynı kalıbın üç çeşididir.', 'Pin numaralarını dizide tutarsan sıra ve sayı veriye taşınır, kod değişmez.', 'Dizi dışına erişme: simülatör hata verir, gerçek kart sessizce bozulur.'] },
  { check: [{ q: '`int a[] = {5, 10, 15, 20};` için `a[1] + a[3]` kaçtır?', a: '30. a[1] = 10, a[3] = 20.' }, { q: '8 elemanlı bir diziyi dolaşan `for` döngüsünün koşulu ne olmalı?', a: '`i < 8`. i 0’dan 7’ye kadar gider; `i <= 8` bir tur fazla döner ve dizi dışına çıkar.' }, { q: '`int a[4] = {9};` tanımından sonra `a[2]` kaçtır?', a: '0. Listede verilmeyen elemanlar 0 olur.' }, { q: 'Notların ortalamasını 82,0 gibi ondalıklı görmek istesen `toplam / 5` yerine ne yazardın?', a: '`toplam / 5.0`. Bölenlerden biri ondalıklı olunca bölme ondalıklı yapılır.' }, { q: 'Pinler 3, 5, 6, 9 gibi ardışık değilse bir döngüyle nasıl yönetirsin?', a: 'Numaraları `int pinler[] = {3, 5, 6, 9};` dizisine koyar, döngüde `pinler[i]` kullanırsın. Döngü indeksi sayar, pin numarası diziden gelir.' }] },
];

// ------------------------------------------------------------------ 7.6 metinler

const STR_S = 'Arduino';
const STR_AD = 'Devre3B';
const STR_KOMUT = 'led 128';
const STR_BAUD = 9600;

const FIG_STR = sketch(
  `${tx(30, 20, 'String ad = "Devre3B";', 'start')}${cells(30, 32, 44, 28, STR_AD.split(''), STR_AD.split('').map((_, i) => i))}${tx(30, 98, `length() = ${STR_AD.length}     indexOf("3") = ${STR_AD.indexOf('3')}     son indeks = ${STR_AD.length - 1}`, 'start')}`,
  380,
  110,
);
const FIG_SERI = sketch(
  `${ARROW_DEF}${sym.box(55, 70, 96, 40, 'Seri monitör')}${sym.arrow(104, 70, 142, 70)}${tx(123, 52, '"ac\\n"', 'middle', 'sk-al')}${sym.box(195, 70, 104, 40, 'alma tamponu')}${tx(195, 40, 'available() = 3')}${sym.arrow(248, 70, 296, 70)}${tx(272, 106, 'readStringUntil', 'middle', 'sk-al')}${sym.box(335, 70, 74, 40, 'komut')}${tx(195, 128, 'baytlar okunana kadar tamponda bekler')}`,
  380,
  138,
);

const STR_EX1 = `void setup() {
  Serial.begin(9600);
  String s = "${STR_S}";
  Serial.println(s.length());
  Serial.println(s.indexOf("d"));
  Serial.println(s.substring(0, 3));
  Serial.println(s.indexOf("x"));
  String m = "Pin: " + String(13);
  Serial.println(m);
}

void loop() {
}
`;
const STR_EX2 = `void setup() {
  Serial.begin(9600);
  pinMode(13, OUTPUT);
}

void loop() {
  if (Serial.available() > 0) {
    String komut = Serial.readStringUntil('\\n');
    if (komut == "ac") {
      digitalWrite(13, HIGH);
      Serial.println("LED acildi");
    } else {
      Serial.println("Bilinmeyen: " + komut);
    }
  }
}
`;
const STR_EX3 = `void setup() {
  Serial.begin(9600);
  pinMode(13, OUTPUT);
}

void loop() {
  if (Serial.available() > 0) {
    String komut = Serial.readStringUntil('\\n');
    komut.trim();
    if (komut.startsWith("led ")) {
      int deger = komut.substring(4).toInt();
      Serial.print("Parlaklik: ");
      Serial.println(deger);
      digitalWrite(13, deger > 0);
    }
  }
}
`;

const TH_STR = [
  { h: 'Neden önemli?' },
  { p: 'Şimdiye kadar kart konuştu, sen dinledin: `Serial.println` ile ekrana yazı geldi. Bu derste yön iki taraflı olur: sen yazarsın, kart anlar ve davranışını değiştirir. Telefondan Bluetooth ile açılan bir lamba ya da bilgisayardan ayarlanan bir robot da aynı şeyi yapar: karşıdan gelen **metni** okur, parçalar, anlamına göre karar verir. Bunun için önce metinle çalışmayı bilmek gerekir.' },
  { h: 'String: karakter dizisi' },
  { p: 'Metin, yan yana dizilmiş karakterlerdir. `String` türü bu karakterleri tutar ve üzerlerinde iş yapan hazır fonksiyonlarla gelir. Bu fonksiyonlar değişkenin adından sonra nokta ile çağrılır: `ad.length()`. Karakterler de dizilerdeki gibi **0’dan** numaralanır.' },
  { fig: FIG_STR, caption: 'Metnin her karakteri bir gözdedir. Rakamlar da (3) burada birer karakterdir, sayı değil.' },
  { code: 'String ad = "Devre";\nad += "3B";            // "Devre3B"\nad.length();           // 7\nad.toUpperCase();      // "DEVRE3B"\nad.indexOf("3");       // 5' },
  { table: { head: ['İşlem', 'Ne yapar?', '"' + STR_S + '" için'], rows: [['`s.length()`', 'karakter sayısı', String(STR_S.length)], ['`s.indexOf("d")`', 'ilk geçtiği indeks; yoksa −1', String(STR_S.indexOf('d'))], ['`s.substring(0, 3)`', '0’dan 3’e kadar (3 hariç) parça', '"' + STR_S.substring(0, 3) + '"'], ['`s.startsWith("Ar")`', 'bununla mı başlıyor?', 'doğru'], ['`s.toUpperCase()`', 'metni **yerinde** büyük harfe çevirir', '"' + STR_S.toUpperCase() + '"'], ['`s.trim()`', 'baştaki ve sondaki boşlukları siler', 'değişmez'], ['`s.toInt()`', 'metni sayıya çevirir', '0 (rakamla başlamıyor)']] } },
  { p: 'İki ayrıntı çok hata çıkarır. Birincisi tırnak: çift tırnak **metin** (`"A"`), tek tırnak **tek karakter** (`\'A\'`) demektir. İkincisi sayı ile metnin farkı: `"128"` üç karakterdir, onunla toplama yapamazsın; önce `toInt()` ile sayıya çevirirsin. Tersine, bir sayıyı metne eklemek için `String(13)` yazarsın.' },
  { h: 'Seri porttan okumak' },
  { code: 'if (Serial.available() > 0) {\n  String komut = Serial.readStringUntil(\'\\n\');\n  komut.trim();          // baştaki/sondaki boşluk ve \\r gider\n  if (komut == "ac") { ... }\n}' },
  { p: '`Serial.available()` alınmış ama henüz okunmamış bayt sayısını verir. Komutları satır sonuna (`\\n`) kadar okumak en kolay yöntemdir.' },
  { fig: FIG_SERI, caption: 'Gönderdiğin karakterler önce kartın alma tamponunda birikir. `available()` kaç bayt beklediğini söyler; okuma fonksiyonu baytları tampondan alıp sana metin olarak verir.' },
  { p: 'Neden önce `available()` soruluyor? Çünkü `loop()` saniyede binlerce kez döner ve çoğu turda gelen bir şey yoktur. Soruyu sormadan okumaya kalkarsan program boş yere bekler. `\\n` görünmeyen bir karakterdir: Gönder’e bastığında satırın bittiğini belirtir. Kart, komutun nerede bittiğini ancak bu işaretten anlar.' },
  { p: 'Hız konusu: `Serial.begin(' + STR_BAUD + ')` saniyede ' + STR_BAUD + ' bit demektir. Her karakter başlangıç ve bitiş işaretleriyle birlikte 10 bit tutar; yani saniyede en çok ' + STR_BAUD / 10 + ' karakter taşınır. "' + STR_KOMUT + '" komutu satır sonuyla birlikte ' + (STR_KOMUT.length + 1) + ' karakterdir ve yaklaşık ' + fmt(((STR_KOMUT.length + 1) * 10 * 1000) / STR_BAUD, 1) + ' ms’de ulaşır.' },
  { box: 'tip', text: 'Seri monitörün altındaki kutuya yazıp **Gönder**’e bas. Satır sonu ayarı “\\n” olmalı.' },
  { h: 'Çözümlü örnekler' },
  { code: STR_EX1 },
  { example: { title: 'Örnek 1: Bu program ne yazdırır?', q: 'Yukarıdaki program beş satır yazar. Her satırı bul.', steps: ['`length()`: A-r-d-u-i-n-o, **' + STR_S.length + '** karakter.', '`indexOf("d")`: saymaya 0’dan başla: A 0, r 1, d **' + STR_S.indexOf('d') + '**.', '`substring(0, 3)`: 0, 1 ve 2. karakterler alınır, 3. dahil değildir: **' + STR_S.substring(0, 3) + '**.', '`indexOf("x")`: metinde x yok. Bulunamayınca **' + STR_S.indexOf('x') + '** döner.', '`"Pin: " + String(13)`: sayı önce metne çevrilir, sonra uç uca eklenir: **Pin: 13**.'], result: 'Çıktı: ' + STR_S.length + ', ' + STR_S.indexOf('d') + ', ' + STR_S.substring(0, 3) + ', ' + STR_S.indexOf('x') + ', Pin: 13. `indexOf` sonucunun −1 olup olmadığına bakarak bir metnin içinde bir sözcük geçip geçmediğini anlayabilirsin.', verify: [STR_S.indexOf('d'), 2, 0] } },
  { code: STR_EX2 },
  { example: { title: 'Örnek 2: Hatayı bul', q: 'Kullanıcı seri monitöre büyük harfle AC yazıp gönderiyor. LED yanmıyor ve ekrana “Bilinmeyen: AC” geliyor. Neden, nasıl düzelir?', steps: ['`==` iki metni karakter karakter karşılaştırır. Büyük A ile küçük a farklı karakterlerdir: `"AC" == "ac"` yanlıştır.', '`else` dalı çalışır ve gelen metni olduğu gibi geri yazar. Bu iyi bir hata ayıklama alışkanlığıdır: kartın **ne duyduğunu** görürsün.', 'Düzeltme: karşılaştırmadan önce metni tek biçime getir: `komut.trim();` ve `komut.toLowerCase();`. Artık AC, Ac ve ac aynı komuttur.', '`trim()` da gereklidir: bazı programlar satır sonunda `\\r` karakteri de yollar. Görünmez ama metnin parçasıdır ve karşılaştırmayı bozar.'], result: 'Gelen metni önce temizle (`trim`), sonra tek biçime getir (`toLowerCase`), en son karşılaştır.' } },
  { code: STR_EX3 },
  { example: { title: 'Örnek 3: Sayı içeren komut', q: 'Yukarıdaki program “' + STR_KOMUT + '” gibi bir komuttan sayıyı ayırıyor. Bu komut için adım adım ne olur? Ardından “led 0” gönderilirse?', steps: ['`startsWith("led ")`: metin l-e-d-boşluk ile başlıyor, doğru.', 'Önek 4 karakterdir (indeks 0…3). `substring(4)` 4. indeksten sona kadar olan parçayı verir: "' + STR_KOMUT.substring(4) + '".', '`toInt()` bu üç karakteri ' + parseInt(STR_KOMUT.substring(4), 10) + ' sayısına çevirir. Ekrana **Parlaklik: ' + parseInt(STR_KOMUT.substring(4), 10) + '** yazılır.', '`deger > 0` doğru olduğundan pin 13 yüksek olur. “led 0” için deger 0’dır, koşul yanlıştır ve LED söner.'], result: 'Tek bir komut biçimiyle hem ad hem değer taşınır. Aynı kalıpla “hiz 200” ya da “aci 90” gibi komutlar tanımlayabilirsin.', verify: [parseInt(STR_KOMUT.substring(4), 10), 128, 0] } },
  { h: 'Sık yapılan hatalar' },
  { box: 'mistake', text: 'Metni sayıyla doğrudan toplamak: `"Deger: " + 42`. Gerçek Arduino’da bu, metnin 42 karakter ilerisini göstermeye çalışır ve ekrana anlamsız şeyler çıkar. Her zaman `String(42)` ile çevir ya da iki ayrı `Serial.print` kullan. Bu simülatör ikisini birleştirip doğru görünen bir sonuç yazar; gerçek kartta aynı satıra güvenme.' },
  { box: 'mistake', text: '`Serial.begin(9600);` satırını unutmak ya da karşı tarafla farklı hız seçmek. Port açılmazsa hiçbir şey gelmez; hızlar farklıysa karakterler bozuk görünür.' },
  { h: 'Gerçek kartla farklar' },
  { list: ['Gerçek Uno’nun alma tamponu 64 bayttır. Program uzun süre okumazsa (ör. uzun bir `delay` içindeyken) fazlası kaybolur. Simülatörde tampon sınırı modellenmez.', 'Gerçek kartta satır sonu hiç gelmezse `readStringUntil` bir saniye bekleyip vazgeçer ve program o süre takılır; simülatörde bu bekleme modellenmez. Satır sonu ayarının doğru olması bu yüzden önemlidir.', 'Uno’nun 2048 baytlık belleğinde çok sayıda uzun `String` birleştirmek belleği parçalar ve uzun vadede kilitlenmeye yol açabilir. Simülatör bunu modellemez.'] },
  { recap: ['`String` metin tutar; karakterler 0’dan numaralanır.', '`+=` ekler, `length()` sayar, `indexOf()` arar, `substring()` parça alır.', 'Sayı ile metin farklıdır: `toInt()` metni sayıya, `String(n)` sayıyı metne çevirir.', 'Okuma kalıbı: `available()` > 0 ise `readStringUntil(\'\\n\')`, sonra `trim()`.', 'Karşılaştırmadan önce metni temizle ve tek biçime getir.', 'Bilinmeyen komutu geri yazdırmak hatayı bulmanın en kısa yoludur.'] },
  { check: [{ q: '`String s = "Merhaba";` için `s.substring(3)` ne verir?', a: '"haba". 3. indeksten (h) sona kadar olan parça.' }, { q: '`String a = "12"; String b = "3";` iken `a + b` nedir?', a: '"123". İkisi de metin olduğu için uç uca eklenir; 15 için `a.toInt() + b.toInt()` gerekir.' }, { q: 'Komut “kapat ” (sonunda boşlukla) gelirse `komut == "kapat"` doğru olur mu?', a: 'Hayır, boşluk da bir karakterdir. `trim()` çağrısından sonra doğru olur.' }, { q: '`"sicaklik".indexOf("cak")` kaçtır?', a: '2. Aranan parça s(0) i(1) c(2) konumunda başlıyor.' }, { q: 'Kart “ac” komutunu aldığını sana nasıl bildirir ve bu neden yararlıdır?', a: '`Serial.println("LED acildi")` gibi bir yanıtla. Komutun gerçekten ulaştığını ve doğru dalın çalıştığını görürsün.' }] },
];

// ------------------------------------------------------------------ 7.7 millis

const MIL_K = 500;
const MIL_Y = 300;
const MIL_SON = 1500;
const katlar = (a, son) => Array.from({ length: Math.floor(son / a) }, (_, i) => (i + 1) * a);
const MIL_D1 = 200;
const MIL_D2 = 700;
const MIL_ONCEKI = 4294967000;
const MIL_SIMDI = 204;
const MIL_FARK = (((MIL_SIMDI - MIL_ONCEKI) % ULONG_N) + ULONG_N) % ULONG_N;

const FIG_ZAMAN = sketch(
  [
    ['delay: 13', 1, [800, 1600]],
    ['delay: 11', 0, [500, 1300, 2100]],
    ['millis: 13', 0, katlar(MIL_K, 2300)],
    ['millis: 11', 0, katlar(MIL_Y, 2300)],
  ]
    .map(([ad, start, tg], r) => tx(8, 26 + r * 28 + (r > 1 ? 8 : 0), ad, 'start') + wave(92, 30 + r * 28 + (r > 1 ? 8 : 0), 270, 14, 2400, start, tg))
    .join('') +
    ticks(92, 138, 270, 2400, [0, 500, 1000, 1500, 2000]) +
    tx(372, 154, 'ms', 'end'),
  380,
  164,
);

const MILLIS_EX1 = `void setup() {
  pinMode(13, OUTPUT);
  pinMode(11, OUTPUT);
}

void loop() {
  digitalWrite(13, !digitalRead(13));
  delay(${MIL_D1});
  digitalWrite(11, !digitalRead(11));
  delay(${MIL_D2});
}
`;
const MILLIS_EX3 = `void setup() {
  Serial.begin(9600);
  unsigned long onceki = ${MIL_ONCEKI};
  unsigned long simdi = ${MIL_SIMDI};
  unsigned long fark = simdi - onceki;
  Serial.println(fark);
}

void loop() {
}
`;

const TH_MILLIS = [
  { h: 'Neden önemli?' },
  { p: 'Mutfakta makarna suyunun kaynamasını beklerken ocağın başında kıpırdamadan durmazsın: arada salata yapar, sofrayı kurar, ara sıra saate bakarsın. `delay()` ocağın başında dikilmektir. Gerçek projelerde kart aynı anda LED yakıp söndürmek, butonu dinlemek ve seri komutları okumak zorundadır. Bunu yapmanın yolu beklemek değil, **saate bakmaktır**.' },
  { h: 'delay() programı dondurur' },
  { p: '`delay(500)` sırasında işlemci hiçbir şey yapmaz: buton okunmaz, seri komut işlenmez, diğer LED bekler. İki LED’i farklı hızlarda yakıp söndürmek bu yüzden zordur.' },
  { p: 'Uygulamadaki başlangıç kodu bunu gösterir: tek bir `loop()` turu 500 + 300 ms sürer ve her LED turda yalnızca bir kez değişir. İki gecikme birbirine eklenir; hiçbir LED kendi istediği hızda çalışamaz.' },
  { h: 'Çözüm: “Saate bak, vakti geldiyse yap”' },
  { code: 'unsigned long onceki = 0;\n\nvoid loop() {\n  if (millis() - onceki >= 500) {   // 500 ms geçti mi?\n    onceki = millis();\n    // işi yap (LED’i çevir)\n  }\n  // burası hiç beklemeden çalışmaya devam eder\n}' },
  { p: '`millis()` kart açıldığından beri geçen milisaniyeyi verir. Her iş kendi “son çalıştığı an”ını tutar; loop saniyede binlerce kez döner ve sırası gelen iş çalışır.' },
  { steps: ['**Saate bak:** `millis()` şu anı verir.', '**Farkı al:** şu an − işin son yapıldığı an = geçen süre.', '**Karşılaştır:** geçen süre aralığa ulaştıysa işi yap ve son yapılma anını **şimdi** olarak güncelle. Ulaşmadıysa hiçbir şey yapmadan geç.'] },
  { table: { head: ['`millis()`', '`onceki`', 'fark', '`>= 500` ?', 'Ne olur?'], rows: [['0', '0', '0', 'hayır', 'geç'], ['499', '0', '499', 'hayır', 'geç'], ['500', '0', '500', 'evet', 'LED değişir, onceki = 500'], ['501', '500', '1', 'hayır', 'geç'], ['1000', '500', '500', 'evet', 'LED değişir, onceki = 1000']] } },
  { p: 'Tablodaki “geç” satırları boşa harcanmış zaman değildir: o turlarda program başka işlerin saatine bakar. `delay` ile fark şudur: beklerken kapıyı kilitlemek yerine her turda kısaca “vakit geldi mi?” diye sorarsın.' },
  { fig: FIG_ZAMAN, caption: 'Üstte `delay` ile yazılmış başlangıç kodu: iki LED de 800 ms’de bir değişir. Altta `millis()` çözümü: kırmızı ' + MIL_K + ' ms’de, yeşil ' + MIL_Y + ' ms’de bir, birbirinden bağımsız.' },
  { h: 'Neden unsigned long?' },
  { p: '`millis()` çok hızlı büyür: bir dakikada 60 000 olur ve `int` sınırını (' + INT_MAX + ') yarım dakikada aşar. Bu yüzden zaman tutan değişkenler her zaman `unsigned long` olmalıdır. O da sonsuz değildir: 2³² ms, yani yaklaşık ' + fmt(MILLIS_GUN, 1) + ' gün sonra sıfıra döner.' },
  { box: 'tip', text: '`millis() - onceki >= aralik` biçimi, millis 49 günde bir sıfıra döndüğünde (taşma) bile doğru çalışır.' },
  { p: 'Bunun sırrı işaretsiz çıkarmadadır: küçük sayıdan büyük sayı çıkınca sonuç negatif olmaz, 2³² eklenerek sarar ve geçen gerçek süreyi verir (Örnek 3). Aynı koşulu `millis() >= onceki + aralik` diye yazarsan toplama taşma anında bozulur; çıkarmalı biçimi ezberle.' },
  { h: 'Çözümlü örnekler' },
  { code: MILLIS_EX1 },
  { example: { title: 'Örnek 1: delay ile gerçek hız', q: 'Yukarıdaki programı yazan kişi 13. pindeki LED’in ' + MIL_D1 + ' ms’de, 11. pindekinin ' + MIL_D2 + ' ms’de bir değişmesini istiyor. Gerçekte her LED kaç ms’de bir değişir?', given: ['delay 1 = ' + MIL_D1 + ' ms', 'delay 2 = ' + MIL_D2 + ' ms'], steps: ['Bir `loop()` turu iki gecikmenin toplamı kadar sürer: ' + MIL_D1 + ' + ' + MIL_D2 + ' = ' + (MIL_D1 + MIL_D2) + ' ms.', 'Her LED turda yalnızca bir kez değişir. Demek ki ikisi de ' + (MIL_D1 + MIL_D2) + ' ms’de bir değişir.', 'Tek fark başlangıç anıdır: 13. pin turun başında, 11. pin ' + MIL_D1 + ' ms sonra değişir.', 'Bir tam yanıp sönme iki değişimdir: ' + 2 * (MIL_D1 + MIL_D2) + ' ms.'], result: 'İkisi de ' + (MIL_D1 + MIL_D2) + ' ms’de bir değişir; istenen ' + MIL_D1 + ' ve ' + MIL_D2 + ' ms hızlarının hiçbiri elde edilmez.', verify: [MIL_D1 + MIL_D2, 900, 0] } },
  { example: { title: 'Örnek 2: İki zamanlayıcıyı izle', q: '`millis()` çözümünde kırmızı ' + MIL_K + ' ms’de, yeşil ' + MIL_Y + ' ms’de bir değişiyor. İlk ' + MIL_SON + ' ms içinde her biri hangi anlarda değişir ve ilk kez ne zaman aynı anda değişirler?', steps: ['Kırmızı, ' + MIL_K + '’ün katlarında değişir: ' + katlar(MIL_K, MIL_SON).join(', ') + ' ms. ' + katlar(MIL_K, MIL_SON).length + ' değişim.', 'Yeşil, ' + MIL_Y + '’ün katlarında değişir: ' + katlar(MIL_Y, MIL_SON).join(', ') + ' ms. ' + katlar(MIL_Y, MIL_SON).length + ' değişim.', 'İki listede ortak olan ilk an ' + katlar(MIL_K, MIL_SON).find((t) => t % MIL_Y === 0) + ' ms’dir: ' + MIL_K + ' ile ' + MIL_Y + '’ün en küçük ortak katı.', 'O turda iki `if` de doğru olur ve iki LED aynı turda değişir; birinin diğerini beklemesi gerekmez.'], result: 'Kırmızı ' + katlar(MIL_K, MIL_SON).length + ', yeşil ' + katlar(MIL_Y, MIL_SON).length + ' kez değişir; ilk çakışma ' + katlar(MIL_K, MIL_SON).find((t) => t % MIL_Y === 0) + ' ms’dedir.', verify: [katlar(MIL_K, MIL_SON).find((t) => t % MIL_Y === 0), 1500, 0] } },
  { code: MILLIS_EX3 },
  { example: { title: 'Örnek 3: Taşma anında çıkarma', q: 'Kart 49 gündür açık. Son iş `millis()` = ' + MIL_ONCEKI + ' iken yapıldı; sayaç sıfıra döndü ve şimdi ' + MIL_SIMDI + ' gösteriyor. Yukarıdaki program farkı kaç yazar?', given: ['en büyük değer = ' + (ULONG_N - 1), 'onceki = ' + MIL_ONCEKI, 'simdi = ' + MIL_SIMDI], steps: ['Önce gerçekte ne kadar süre geçtiğini bul. Sayacın sıfıra dönmesine ' + (ULONG_N - MIL_ONCEKI) + ' ms kalmıştı.', 'Sıfırdan sonra ' + MIL_SIMDI + ' ms daha geçti: toplam ' + (ULONG_N - MIL_ONCEKI) + ' + ' + MIL_SIMDI + ' = ' + (ULONG_N - MIL_ONCEKI + MIL_SIMDI) + ' ms.', 'Şimdi çıkarmaya bak: ' + MIL_SIMDI + ' − ' + MIL_ONCEKI + ' normalde negatiftir. İşaretsiz türde sonuca 2³² eklenir: **' + MIL_FARK + '**.', 'İki yol aynı sayıyı verdi: çıkarma, taşmaya rağmen geçen gerçek süreyi buluyor.'], result: 'Program ' + MIL_FARK + ' yazar. Bu yüzden `simdi - onceki >= aralik` kalıbı taşmadan etkilenmez.', verify: [MIL_FARK, ULONG_N - MIL_ONCEKI + MIL_SIMDI, 0] } },
  { h: 'Sık yapılan hatalar' },
  { box: 'mistake', text: 'İşi yaptıktan sonra `onceki` değişkenini güncellemeyi unutmak. İlk 500 ms dolduktan sonra koşul hep doğru kalır ve LED her turda değişir: göze yarı parlak, sürekli yanıyormuş gibi görünür.' },
  { box: 'mistake', text: '`onceki` değişkenini `int` tanımlamak ya da `loop()` içinde yerel tanımlamak. `int` yaklaşık 32 saniye sonra taşar; yerel değişken ise her turda sıfırlanır ve son yapılma anını unutur.' },
  { box: 'mistake', text: '`millis()` kalıbının yanına bir de `delay(1000)` bırakmak. Tek bir `delay` bile bütün zamanlayıcıları o süre boyunca durdurur.' },
  { h: 'Gerçek kartla farklar' },
  { list: ['49 günlük taşma simülatörde beklenerek denenemez; Örnek 3’teki gibi sayıları elle vererek deneyebilirsin. Farkı mutlaka `unsigned long` bir değişkene ata: bu simülatör, değişkene atanmamış bir ara sonucu sarmadan (negatif) gösterir.', 'Görev 2’de ölçeceğin tur sayısı simülatörün kendi zaman modeline göredir. Gerçek Uno’da sayı `loop()` içindeki kodun uzunluğuna bağlıdır ve farklı çıkar; önemli olan saniyede binlerce tur atılmasıdır.', '`millis()` gerçek kartta kristalin doğruluğu kadar doğrudur: günde birkaç saniye kayabilir. Saat yapacaksan gerçek zaman saati (RTC) modülü gerekir.'] },
  { recap: ['`delay` süresince kart başka hiçbir işe bakamaz.', '`millis()` açılıştan beri geçen milisaniyedir; türü `unsigned long`’dur.', 'Kalıp: `if (millis() - onceki >= aralik) { onceki = millis(); iş; }`', 'Her işin kendi `onceki` değişkeni ve kendi aralığı olur.', 'Çıkarmalı biçim 49 günlük taşmada da doğru çalışır.', '`loop()` ne kadar kısa sürerse zamanlama o kadar hassas olur.'] },
  { check: [{ q: 'Bir LED’i saniyede bir kez yakıp söndürmek (1 s yanık, 1 s sönük) için aralık kaç ms olmalı?', a: '1000 ms. Her aralıkta bir **değişim** olur; yanıp sönmenin tamamı 2000 ms sürer.' }, { q: 'Üç LED’i 200, 500 ve 700 ms aralıklarla çevirmek için kaç tane `onceki` değişkeni gerekir?', a: 'Üç. Her iş kendi son çalışma anını ayrı tutar.' }, { q: '`millis()` 1 saat sonra yaklaşık kaç döndürür?', a: '3 600 000. 60 dakika × 60 saniye × 1000 ms.' }, { q: 'Kalıpta `>=` yerine `==` yazarsan ne gibi bir sorun çıkabilir?', a: '`loop()` tam o milisaniyede dönmezse (ör. fark 500 yerine 501 olursa) koşul hiç doğru olmaz ve iş kaçar. `>=` gecikmeyi tolere eder.' }, { q: 'Zamanlayıcılı bir programa 2 saniyelik `delay` içeren bir fonksiyon eklersen LED’lere ne olur?', a: 'O 2 saniye boyunca hiçbiri değişmez. Bloklayan tek bir satır bütün zamanlayıcıları durdurur.' }] },
];

// ------------------------------------------------------------------ 7.8 buton

const BUT_DIZI = ['H', 'H', 'L', 'L', 'L', 'H', 'L', 'L', 'H'];
const BUT_KENAR = BUT_DIZI.map((v, i) => (i > 0 && v === 'L' && BUT_DIZI[i - 1] === 'H' ? 1 : 0));
const BUT_SAYI = BUT_KENAR.reduce((a, b) => a + b, 0);
const BUT_TUR = 5000;
const BUT_SURE = 0.3;
const BUT_SIC = [100, 103, 107, 112, 118];
const BUT_BEKLE = 50;

const FIG_PULLUP = sketch(
  `${tx(70, 16, '+5 V')}${sym.wire([[70, 20], [70, 30]])}${sym.resistor(70, 55, 'iç direnç', true)}${sym.wire([[70, 80], [70, 100]])}${sym.dot(70, 100)}${sym.wire([[44, 100], [70, 100]])}${tx(40, 104, 'pin 2', 'end')}${sym.wire([[70, 100], [130, 100]])}${sym.switch(155, 100, 'buton')}${sym.wire([[180, 100], [205, 100], [205, 112]])}${sym.ground(205, 112)}${tx(240, 52, 'bırakılmış: HIGH (1)', 'start')}${tx(240, 72, 'basılı:     LOW  (0)', 'start')}`,
  380,
  140,
);
const FIG_KENAR = sketch(
  `${ARROW_DEF}${tx(8, 30, 'pin 2', 'start')}${wave(60, 40, 300, 22, 1600, 1, [300, 700, 1100, 1400])}${sym.arrow(116, 62, 116, 44)}${tx(116, 76, 'basış 1', 'middle', 'sk-al')}${sym.arrow(266, 62, 266, 44)}${tx(266, 76, 'basış 2', 'middle', 'sk-al')}${tx(8, 118, 'yakından', 'start')}${wave(60, 128, 300, 22, 80, 1, [10, 12, 15, 17, 21])}<path class="sk-a" d="M139 136 H326"/>${tx(232, 150, '50 ms sabit kaldı: kabul', 'middle', 'sk-al')}`,
  380,
  158,
);

const BUTON_EX3 = `int onceki = HIGH;
int sayi = 0;

void setup() {
  Serial.begin(9600);
  pinMode(2, INPUT_PULLUP);
}

void loop() {
  int durum = digitalRead(2);
  if (durum == HIGH && onceki == LOW) {
    sayi++;
    Serial.print("Birakildi: ");
    Serial.println(sayi);
  }
  onceki = durum;
}
`;

const TH_BUTON = [
  { h: 'Neden önemli?' },
  { p: 'Televizyon kumandasında kanal tuşuna bir kez basarsın, kanal bir kez değişir. Parmağın tuşta yarım saniye kalsa da kanal yüz kez atlamaz. Klavyede, asansör düğmesinde, kapı zilinde hep aynı beklenti vardır: **bir basış, bir olay**. Bunu sağlamak düşündüğünden zordur, çünkü kart butonun “basıldığını” değil, yalnızca o anda “basılı olup olmadığını” görebilir.' },
  { h: 'Pull-up: boşta kalan pin' },
  { fig: FIG_PULLUP, caption: '`INPUT_PULLUP` pini kartın içindeki bir dirençle 5 V’a bağlar. Buton basılınca pin doğrudan GND’ye iner.' },
  { p: 'Hiçbir yere bağlı olmayan bir giriş pini kararsızdır: çevredeki elektriksel gürültüye göre rastgele 0 ya da 1 okunur. `pinMode(2, INPUT_PULLUP)` kartın içindeki bir direnci (onlarca kΩ) devreye alır ve pini 5 V’a çeker. Buton bırakılmışken pin HIGH’dır; basılınca GND’ye kısa yoldan bağlanır ve LOW olur. Mantık ters görünür: **basılı = LOW**. Buna alışman gerekir.' },
  { h: 'Durum mu, olay mı?' },
  { p: 'Butona bir kez basıp yarım saniye tutsan bile `loop()` o sürede binlerce kez döner ve `digitalRead(2) == LOW` binlerce kez doğru olur. Biz **basıldığı anı** (HIGH → LOW geçişi, yani düşen kenarı) yakalamak isteriz.' },
  { code: 'int durum = digitalRead(2);\nif (durum == LOW && onceki == HIGH) {\n  // yeni basış!\n}\nonceki = durum;' },
  { p: '**Durum**, pinin şu anki düzeyidir; uzun sürer. **Olay**, durumun değiştiği andır; tek bir turda olur ve biter. Olayı görmek için iki bilgi gerekir: şimdiki okuma ve bir önceki turdaki okuma. Kart geçmişi kendiliğinden hatırlamaz; bu yüzden her turun sonunda şimdiki okumayı `onceki` değişkenine yazarız. Koşul “şimdi LOW **ve** az önce HIGH idi” der: bu yalnızca geçişin olduğu tek turda doğrudur.' },
  { fig: FIG_KENAR, caption: 'Üstte: pin sinyali ve iki düşen kenar. Altta: gerçek bir butonda tek bir basışın ilk milisaniyeleri; kontak birkaç kez sıçradıktan sonra yerine oturur.' },
  { h: 'Sıçrama (bounce)' },
  { p: 'Gerçek kontaklar basılırken birkaç ms boyunca açılıp kapanır. Çözüm: değişimden sonra durum **50 ms** boyunca sabit kalırsa kabul et.' },
  { p: 'Kart o kadar hızlıdır ki bu sıçramaların her birini ayrı bir basış sayar: bir kez basarsın, sayı 3 ya da 4 artar. Sıçrama gidermenin (debounce) mantığı sabırdır: okuma her değiştiğinde bir kronometre sıfırlanır (`degisimZamani = millis()`); okuma 50 ms boyunca hiç değişmezse artık yerine oturmuştur ve **kararlı durum** olarak kabul edilir. Kenarı ham okumada değil, bu kararlı durumda ararsın. 50 ms insan için fark edilmez, sıçramalar için ise fazlasıyla uzundur.' },
  { table: { head: ['Değişken', 'Görevi'], rows: [['`sonOkuma`', 'bir önceki turdaki ham okuma: değişim oldu mu?'], ['`degisimZamani`', 'ham okumanın en son değiştiği an'], ['`kararli`', '50 ms boyunca sabit kalmış, güvenilen durum'], ['`BEKLE`', 'kabul için gereken sabit kalma süresi (50 ms)']] } },
  { h: 'Çözümlü örnekler' },
  { example: { title: 'Örnek 1: Kenarları say', q: 'Art arda dokuz turda pin şu değerleri okuyor: ' + BUT_DIZI.join(' ') + ' (H = HIGH, L = LOW). `onceki` başlangıçta HIGH. Kenar algılayan kod sayıyı kaç artırır?', steps: ['Her turda “şimdi L ve önceki H mi?” diye sor. 1. ve 2. tur: şimdi H, olay yok.', '3. tur: şimdi L, önceki H. **Basış 1.** 4. ve 5. turda şimdi L ama önceki de L: buton hâlâ basılı, olay yok.', '6. tur: şimdi H (bırakıldı), olay yok. 7. tur: şimdi L, önceki H. **Basış 2.**', '8. tur L-L, 9. tur H: olay yok.'], result: 'Sayı ' + BUT_SAYI + ' artar. Beş turda L okunduğu halde yalnızca H’den L’ye geçilen ' + BUT_SAYI + ' tur sayılır.', verify: [BUT_SAYI, 2, 0] } },
  { example: { title: 'Örnek 2: Hatalı kod kaç sayar?', q: 'Başlangıç kodu butonun basılı olduğu her turda sayıyı artırıyor. `loop()` saniyede ' + BUT_TUR + ' kez dönüyorsa ve butona ' + fmt(BUT_SURE, 1) + ' s basılı tutarsan sayı kaç artar?', given: ['tur hızı = ' + BUT_TUR + ' tur/s (varsayım)', 'basılı süre = ' + fmt(BUT_SURE, 1) + ' s'], steps: ['Kod durumu sayıyor: basılı geçen her tur bir artış.', 'Basılı geçen tur sayısı = ' + BUT_TUR + ' × ' + fmt(BUT_SURE, 1) + ' = ' + BUT_TUR * BUT_SURE + '.', 'Tek bir basış ' + BUT_TUR * BUT_SURE + ' olarak sayılır; üstelik parmağını ne kadar tuttuğuna göre her seferinde farklı çıkar.'], result: 'Yaklaşık ' + BUT_TUR * BUT_SURE + '. Gerçek tur hızı koda göre değişir ama sonuç her durumda 1’den çok uzaktır.', verify: [BUT_TUR * BUT_SURE, 1500, 0] } },
  { example: { title: 'Örnek 3: Debounce zaman çizelgesi', q: 'Gerçek bir butonda ham okuma ' + BUT_SIC.join(', ') + ' ms anlarında değişiyor (sıçrama), sonra LOW’da sabit kalıyor. ' + BUT_BEKLE + ' ms bekleyen debounce kodu basışı hangi anda kabul eder, kaç basış sayar?', given: ['son değişim = ' + BUT_SIC[BUT_SIC.length - 1] + ' ms', 'BEKLE = ' + BUT_BEKLE + ' ms'], steps: ['Her değişimde `degisimZamani` yenilenir: ' + BUT_SIC.join(', ') + '. Aralarındaki süreler en çok ' + Math.max(...BUT_SIC.slice(1).map((t, i) => t - BUT_SIC[i])) + ' ms’dir, ' + BUT_BEKLE + ' ms’ye hiç ulaşmaz: hiçbiri kabul edilmez.', 'Son değişim ' + BUT_SIC[BUT_SIC.length - 1] + ' ms’de. Koşul `millis() - degisimZamani > ' + BUT_BEKLE + '` olduğundan kabul anı ' + BUT_SIC[BUT_SIC.length - 1] + ' + ' + BUT_BEKLE + ' = ' + (BUT_SIC[BUT_SIC.length - 1] + BUT_BEKLE) + ' ms’den hemen sonradır.', 'O anda okuma LOW, `kararli` ise hâlâ HIGH: kararlı durum LOW olur ve **bir** basış sayılır.'], result: 'Basış yaklaşık ' + (BUT_SIC[BUT_SIC.length - 1] + BUT_BEKLE + 1) + '. ms’de kabul edilir ve 1 sayılır. Debounce olmasaydı aynı basış ' + Math.ceil(BUT_SIC.length / 2) + ' kez sayılırdı (her HIGH → LOW geçişi için bir).', verify: [BUT_SIC[BUT_SIC.length - 1] + BUT_BEKLE, 168, 0] } },
  { code: BUTON_EX3 },
  { p: 'Yukarıdaki küçük program kenarın öbür yönünü gösterir: koşuldaki HIGH ve LOW yer değiştirince **bırakma anı** (yükselen kenar) yakalanır. Bazı arayüzler işi bilerek bırakma anında yapar; böylece kullanıcı parmağını tuşta kaydırıp vazgeçebilir.' },
  { h: 'Sık yapılan hatalar' },
  { box: 'mistake', text: '`onceki = durum;` satırını `if` bloğunun içine yazmak. O zaman `onceki` yalnızca basış anında güncellenir, LOW’da takılı kalır ve ikinci basış hiç algılanmaz. Güncelleme her turda, koşulsuz yapılmalı.' },
  { box: 'mistake', text: 'Sıçramayı `delay(50)` ile gidermek. Çalışır ama kartı her basışta 50 ms kör eder; 7.7’de öğrendiğin gibi `millis()` ile yapmak diğer işleri durdurmaz.' },
  { box: 'mistake', text: '`pinMode(2, INPUT)` yazıp dışarıdan direnç bağlamamak. Pin boşta kalır, buton bırakılmışken rastgele değerler okunur ve hayalet basışlar görülür.' },
  { h: 'Gerçek kartla farklar' },
  { p: 'Bu simülatördeki buton idealdir: kontak sıçraması modellenmez, her basış tek bir temiz geçiş üretir. Bu yüzden Görev 1’deki kenar algılama burada tek başına kusursuz çalışır. Gerçek bir butonla aynı kodu denediğinde ara sıra çift sayım görürsün; Görev 2’deki debounce gerçek devre için şarttır.' },
  { recap: ['`INPUT_PULLUP` ile buton bırakılmışken HIGH, basılıyken LOW okunur.', 'Durum uzun sürer, olay tek bir turda olur.', 'Olay = şimdiki okuma ile önceki okumanın farklı olması.', 'Düşen kenar (HIGH → LOW) basış, yükselen kenar (LOW → HIGH) bırakmadır.', '`onceki` her turun sonunda koşulsuz güncellenir.', 'Debounce: okuma 50 ms sabit kalmadan değişimi kabul etme.'] },
  { check: [{ q: 'Buton pin 2 ile 5 V arasına bağlansaydı ve pin dışarıdan bir dirençle GND’ye çekilseydi (pull-down), basılıyken ne okunurdu?', a: 'HIGH. Bu bağlantıda mantık düzdür: basış anı yükselen kenardır.' }, { q: 'Kenar algılayan kodda butona basıp 10 saniye tutarsan sayı kaç artar?', a: '1. Geçiş yalnızca bir kez olur; ne kadar tuttuğunun önemi yoktur.' }, { q: 'LED’i her basışta açıp kapatmak için hangi satır yeterlidir?', a: '`led = !led;` ve ardından `digitalWrite(13, led);`. `!` her olayda değeri tersine çevirir.' }, { q: 'Debounce süresini 50 ms yerine 2000 ms yaparsan ne olur?', a: 'Basış ancak 2 saniye sabit tutulunca kabul edilir; hızlı basışlar hiç sayılmaz. Süre sıçramadan uzun, insan tepkisinden kısa olmalı.' }, { q: 'Bir sayacı hem basışta hem bırakışta artırmak istesen koşul ne olurdu?', a: '`durum != onceki`. Yönüne bakmadan her değişim bir olaydır.' }] },
];

// ------------------------------------------------------------------ 7.9 durum makinesi

const DUR_SURE = { KIRMIZI: 1000, YESIL: 1000, SARI: 500 };
const DUR_SIRA = ['KIRMIZI', 'YESIL', 'SARI'];
const DUR_PER = DUR_SIRA.reduce((a, d) => a + DUR_SURE[d], 0);
const DUR_T = 6200;
const durumAt = (t) => {
  let k = t % DUR_PER;
  for (const d of DUR_SIRA) {
    if (k < DUR_SURE[d]) return d;
    k -= DUR_SURE[d];
  }
  return DUR_SIRA[0];
};
const DUR_HAZIR = 300;

const FIG_DURUM = sketch(
  `${ARROW_DEF}${[70, 190, 310].map((x, i) => `<circle class="sk-s" cx="${x}" cy="55" r="32"/>${tx(x, 59, DUR_SIRA[i])}`).join('')}${sym.arrow(104, 55, 156, 55)}${tx(130, 16, `${DUR_SURE.KIRMIZI} ms`, 'middle', 'sk-al')}${sym.arrow(224, 55, 276, 55)}${tx(250, 16, `${DUR_SURE.YESIL} ms`, 'middle', 'sk-al')}<path class="sk-a" d="M310 89 V122 H70 V91" marker-end="url(#ar)"/>${tx(190, 116, `${DUR_SURE.SARI} ms`, 'middle', 'sk-al')}${tx(190, 142, 'daire = durum, ok = geçiş, okun üstü = geçiş koşulu')}`,
  380,
  152,
);

const DURUM_EX2 = `void setup() {
  Serial.begin(9600);
  int x = 1;
  switch (x) {
    case 0:
      Serial.println("sifir");
      break;
    case 1:
      Serial.println("bir");
    case 2:
      Serial.println("iki");
      break;
    case 3:
      Serial.println("uc");
      break;
    default:
      Serial.println("diger");
  }
}

void loop() {
}
`;

const TH_DURUM = [
  { h: 'Neden önemli?' },
  { p: 'Çamaşır makinesi su alır, yıkar, durular, sıkar ve durur. Her an bu aşamalardan **yalnızca birindedir** ve bir sonrakine ancak belli bir şey olunca geçer: su dolunca, süre bitince, kapak kapanınca. Otomatlar, asansörler, oyun karakterleri ve trafik ışıkları aynı biçimde çalışır. Program büyüdükçe “şu anda ne yapıyordum?” sorusu zorlaşır; durum makinesi bu soruya tek bir değişkenle cevap verir.' },
  { h: 'Durum makinesi' },
  { p: 'Bir trafik ışığı her an belli bir **durum**dadır (KIRMIZI, YEŞİL, SARI) ve belli koşullarda bir sonrakine **geçer**. Programı “şu durumdayım, ne yapmalıyım, ne zaman geçmeliyim?” sorularıyla yazmak karmaşık projeleri bile düzenli tutar.' },
  { fig: FIG_DURUM, caption: 'Trafik ışığının durum diyagramı. Kod yazmadan önce bu resmi kâğıda çizmek işin yarısıdır.' },
  { table: { head: ['Durum', 'Işıklar (13, 12, 11)', 'Çıkış koşulu', 'Sonraki durum'], rows: DUR_SIRA.map((d, i) => [d, ['1, 0, 0', '0, 0, 1', '0, 1, 0'][i], DUR_SURE[d] + ' ms geçti', DUR_SIRA[(i + 1) % 3]]) } },
  { p: 'Diyagram ile tablo aynı bilgiyi taşır: her satır bir daire, her “sonraki durum” bir oktur. Tabloyu doldurabiliyorsan programı yazabilirsin, çünkü kod bu tablonun satır satır çevirisidir. Bir tasarımda hiçbir oku olmayan bir durum ya da hiçbir okun ulaşmadığı bir durum varsa bunu tabloda hemen görürsün.' },
  { h: 'enum: durumlara ad vermek' },
  { p: '`enum` sayılara ad verir (KIRMIZI = 0, YESIL = 1, SARI = 2). Kod okunur, yanlış sayı yazma riski ortadan kalkar.' },
  { p: 'Durumu `int durum = 0;` diye de tutabilirdin ama üç ay sonra “2 neydi?” diye sorarsın. `enum Durum { ... };` yeni bir tür tanımlar; `Durum durum = KIRMIZI;` o türden bir değişkendir. Değişken global olmalıdır: `loop()` her turda baştan çalışır ve makinenin hangi durumda kaldığını turlar arasında hatırlaması gerekir.' },
  { h: 'switch-case: duruma göre dallanmak' },
  { code: 'enum Durum { KIRMIZI, YESIL, SARI };\nDurum durum = KIRMIZI;\n\nswitch (durum) {\n  case KIRMIZI:\n    // ışıkları ayarla, süre dolduysa durum = YESIL;\n    break;\n  case YESIL: ...\n}' },
  { box: 'mistake', text: '`case` sonunda `break;` unutulursa program bir sonraki case’e “düşer” ve onu da çalıştırır.' },
  { p: '`switch`, tek bir değeri birçok sabitle karşılaştıran uzun bir `if / else if` zincirinin derli toplu halidir. Parantezdeki değer hangi `case` ile eşleşirse program oraya atlar ve `break` görene kadar aşağı doğru çalışır. Hiçbiri eşleşmezse, varsa `default` dalı çalışır.' },
  { h: 'Geçişler ve zaman' },
  { p: 'Her `loop()` turunda yalnızca **içinde bulunulan durumun** kodu çalışır: ışıklar ayarlanır, çıkış koşuluna bakılır, koşul sağlanmadıysa hiçbir şey olmadan tur biter. Süreli geçişler için 7.7’deki kalıp kullanılır: duruma **girildiği an** bir değişkende saklanır (`giris = millis();`) ve her turda `millis() - giris` ile o durumda ne kadar kalındığı hesaplanır. Geçiş anında iki iş yapılır: `durum` yeni değeri alır ve `giris` yenilenir. Bunları bir fonksiyonda toplamak (ör. `gec(YESIL)`) unutma riskini ortadan kaldırır.' },
  { p: 'Aynı işi `delay(1000)` ile sıralamak daha kısa görünür ama kart kırmızıda beklerken hiçbir şey göremez. Durum makinesinde ise her tur birkaç mikrosaniye sürer; araya “yaya butonuna basıldı mı?” gibi yeni bir koşul eklemek tek bir `if` satırıdır.' },
  { h: 'Çözümlü örnekler' },
  { example: { title: 'Örnek 1: Şu an hangi durumdayız?', q: 'Tablodaki sürelerle çalışan ışık t = 0’da KIRMIZI’ya giriyor. t = ' + DUR_T + ' ms’de hangi durumdadır ve o duruma ne zaman girmiştir?', given: DUR_SIRA.map((d) => d + ' = ' + DUR_SURE[d] + ' ms'), steps: ['Bir tam çevrim: ' + DUR_SIRA.map((d) => DUR_SURE[d]).join(' + ') + ' = ' + DUR_PER + ' ms. Her ' + DUR_PER + ' ms’de her şey başa döner.', DUR_T + ' ms içinde ' + Math.floor(DUR_T / DUR_PER) + ' tam çevrim vardır (' + Math.floor(DUR_T / DUR_PER) * DUR_PER + ' ms). Kalan: ' + DUR_T + ' − ' + Math.floor(DUR_T / DUR_PER) * DUR_PER + ' = ' + (DUR_T % DUR_PER) + ' ms.', 'Çevrimin içinde: 0…' + DUR_SURE.KIRMIZI + ' KIRMIZI, ' + DUR_SURE.KIRMIZI + '…' + (DUR_SURE.KIRMIZI + DUR_SURE.YESIL) + ' YESIL, ' + (DUR_SURE.KIRMIZI + DUR_SURE.YESIL) + '…' + DUR_PER + ' SARI. ' + (DUR_T % DUR_PER) + ' ms ikinci aralığa düşer.', 'Duruma giriş anı: ' + Math.floor(DUR_T / DUR_PER) * DUR_PER + ' + ' + DUR_SURE.KIRMIZI + ' = ' + (Math.floor(DUR_T / DUR_PER) * DUR_PER + DUR_SURE.KIRMIZI) + ' ms. Programdaki `gecen` değeri o anda ' + ((DUR_T % DUR_PER) - DUR_SURE.KIRMIZI) + ' ms’dir.'], result: durumAt(DUR_T) + ' durumundadır; ' + (Math.floor(DUR_T / DUR_PER) * DUR_PER + DUR_SURE.KIRMIZI) + ' ms’de girmiştir.', verify: [DUR_T % DUR_PER, 1200, 0] } },
  { code: DURUM_EX2 },
  { example: { title: 'Örnek 2: break nerede eksik?', q: 'Yukarıdaki program x = 1 için ne yazdırır? x = 3 ve x = 7 olsaydı ne yazardı?', steps: ['x = 1: program `case 1` satırına atlar ve **bir** yazar.', '`case 1` sonunda `break` yok. Program durmaz, `case 2` gövdesine düşer ve **iki** yazar. Oradaki `break` ile `switch` biter.', 'x = 3: `case 3` çalışır, **uc** yazılır, `break` ile çıkılır.', 'x = 7: hiçbir `case` eşleşmez, `default` çalışır: **diger**.'], result: 'x = 1 için iki satır çıkar: bir, iki. Bir durum makinesinde bu hata, bir durumun ışıklarının hemen ardından sonraki durumun ışıklarının da ayarlanması demektir: yanlış LED yanar.' } },
  { example: { title: 'Örnek 3: Yeni bir durum ekle', q: 'Bazı ülkelerde yeşilden hemen önce kırmızı ile sarı ' + DUR_HAZIR + ' ms birlikte yanar (HAZIR). Bu durumu eklemek için nelerin değişmesi gerekir ve yeni çevrim kaç ms olur?', steps: ['enum’a yeni ad eklenir: `enum Durum { KIRMIZI, HAZIR, YESIL, SARI };`', 'Tabloya bir satır eklenir: HAZIR, ışıklar 1, 1, 0, çıkış koşulu ' + DUR_HAZIR + ' ms, sonraki durum YESIL.', 'Bir ok yön değiştirir: KIRMIZI artık YESIL’e değil HAZIR’a geçer. Koda yeni bir `case HAZIR:` yazılır; diğer durumların koduna dokunulmaz.', 'Yeni çevrim: ' + DUR_PER + ' + ' + DUR_HAZIR + ' = ' + (DUR_PER + DUR_HAZIR) + ' ms.'], result: 'Bir enum adı, bir `case` ve değişen tek bir geçiş hedefi. Çevrim ' + (DUR_PER + DUR_HAZIR) + ' ms olur. Durum makinesinin gücü budur: ekleme yaparken eskiyi bozmazsın.', verify: [DUR_PER + DUR_HAZIR, 2800, 0] } },
  { h: 'Sık yapılan hatalar' },
  { box: 'mistake', text: 'Durum değişkenini `loop()` içinde tanımlamak. Her turda yeniden KIRMIZI olarak oluşur ve makine ilk durumdan hiç çıkamaz.' },
  { box: 'mistake', text: 'Geçiş yaparken giriş anını yenilememek. Yeni duruma girilir girilmez geçen süre zaten dolmuş görünür ve makine durumların üzerinden durmadan atlar.' },
  { h: 'Gerçek kartla farklar' },
  { p: 'Simülatörde ışıklar tam yazdığın sürelerde değişir. Gerçek bir kavşakta kırmızı ile yeşil arasında herkesin kırmızı gördüğü bir güvenlik aralığı, arıza halinde yanıp sönen sarı ve yaya butonu gibi ek durumlar bulunur. Bunların hepsi aynı tabloya eklenen yeni satırlardır; bu derste modellenmezler.' },
  { recap: ['Durum makinesi = durumlar + geçiş koşulları; her an yalnızca bir durum etkindir.', 'Önce diyagramı ya da tabloyu çiz, sonra kodu yaz.', '`enum` durumlara okunur adlar verir; durum değişkeni global olmalıdır.', '`switch` içinde yalnızca etkin durumun `case` bloğu çalışır; her blok `break` ile biter.', 'Süreli geçiş: duruma giriş anını sakla, `millis() - giris` ile karşılaştır.', 'Yeni davranış eklemek yeni bir durum ve yeni bir ok eklemektir.'] },
  { check: [{ q: 'Dört durumlu bir makinede `loop()` bir turda kaç `case` bloğu çalıştırır?', a: 'Bir. Yalnızca etkin durumun bloğu çalışır (hiçbir `break` unutulmadıysa).' }, { q: 'Tablodaki sürelerle bir dakikada kaç tam çevrim tamamlanır?', a: Math.floor(60000 / DUR_PER) + '. 60 000 / ' + DUR_PER + ' = ' + 60000 / DUR_PER + '.' }, { q: 'Durum değişkeni için neden `bool` yerine `enum` kullanıyoruz?', a: '`bool` yalnızca iki değer tutar; trafik ışığının üç durumu var. `enum` istediğin kadar duruma okunur ad verir.' }, { q: 'Yaya butonuna basılınca YESIL’den hemen SARI’ya geçmek için YESIL bloğuna ne eklersin?', a: 'İkinci bir geçiş koşulu: `if (digitalRead(2) == LOW) gec(SARI, "SARI");`. Aynı durumdan birden çok ok çıkabilir.' }, { q: 'Bir asansör için üç durum adı öner ve aralarındaki bir geçiş koşulunu söyle.', a: 'Örneğin BEKLIYOR, HAREKETTE, KAPI_ACIK. BEKLIYOR → HAREKETTE geçişi “bir kat düğmesine basıldı” koşuluyla olur.' }] },
];

// ------------------------------------------------------------------ 7.10 sensör

const SEN_OKU = [508, 514, 511, 509, 515, 512, 510, 513, 507, 511];
const SEN_TOP = SEN_OKU.reduce((a, b) => a + b, 0);
const SEN_X = 716;
const SEN_N = 40;
const SEN_ADIM = 5000 / 1023;
const SEN_NMAX = Math.floor(INT_MAX / 1023);
const senGurultu = (i) => 511 + Math.round(3 * Math.sin(i * 2.1) + 2 * Math.sin(i * 5.3 + 1));
const SEN_HAM = Array.from({ length: 60 }, (_, i) => [i, senGurultu(i)]);
const SEN_ORT = SEN_HAM.filter(([i]) => i >= 9).map(([i]) => [i, SEN_HAM.slice(i - 9, i + 1).reduce((a, p) => a + p[1], 0) / 10]);

const FIG_GURULTU = plot({ series: [{ pts: SEN_HAM, label: 'ham okuma' }, { pts: SEN_ORT, label: 'son 10 okumanın ortalaması' }], x0: 0, x1: 59, y0: 500, y1: 522, xlabel: 'Okuma sırası', ylabel: 'analogRead', ticksY: [500, 505, 510, 515, 520] });
const mapX = (v, max) => 62 + (v / max) * 280;
const FIG_MAP = sketch(
  `${ARROW_DEF}${tx(8, 44, 'giriş', 'start')}<path class="sk-s" d="M62 40 H342"/>${[0, 511, 1023].map((v) => `<path class="sk-s" d="M${mapX(v, 1023)} 36 v8"/>${tx(mapX(v, 1023), 26, String(v))}`).join('')}${sym.dot(mapX(SEN_X, 1023), 40)}${tx(mapX(SEN_X, 1023), 26, String(SEN_X), 'middle', 'sk-al')}${sym.arrow(mapX(SEN_X, 1023), 46, mapX(SEN_X, 1023), 104)}${tx(8, 114, 'çıkış', 'start')}<path class="sk-s" d="M62 110 H342"/>${[0, 50, 100].map((v) => `<path class="sk-s" d="M${mapX(v, 100)} 106 v8"/>${tx(mapX(v, 100), 130, String(v))}`).join('')}${sym.dot(mapX(SEN_X, 1023), 110)}${tx(mapX(SEN_X, 1023), 130, String(cmap(SEN_X, 0, 1023, 0, 100)), 'middle', 'sk-al')}`,
  380,
  140,
);

const SENSOR_EX2 = `void setup() {
  Serial.begin(9600);
  Serial.println(map(${SEN_X}, 0, 1023, 0, 100));
  Serial.println(map(${SEN_X}, 0, 1023, 0, 255));
  Serial.println(map(${SEN_X}, 0, 1023, 255, 0));
  Serial.println(map(1500, 0, 1023, 0, 255));
  Serial.println(map(constrain(1500, 0, 1023), 0, 1023, 0, 255));
}

void loop() {
}
`;
const SENSOR_EX3 = `void setup() {
  Serial.begin(9600);
  int toplam = 0;
  for (int i = 0; i < ${SEN_N}; i++) {
    toplam += 1023;
  }
  Serial.println(toplam);
  Serial.println(toplam / ${SEN_N});
}

void loop() {
}
`;

const TH_SENSOR = [
  { h: 'Neden önemli?' },
  { p: 'Banyo tartısına çıktığında rakam bir süre oynar, sonra durur. Telefonun ekran parlaklığı ışık değişince yumuşakça ayarlanır, titremez. İkisinin de arkasında aynı üç adım vardır: ham ölçümü **yumuşat**, anlamlı bir birime **dönüştür**, sonucu bir çıkışa **uygula**. Ham sensör verisi neredeyse hiçbir zaman doğrudan kullanılmaz; bu ders o üç adımın en basit halini kurar.' },
  { h: 'Analog okuma: gerilimden sayıya' },
  { p: '`analogRead(A0)` pindeki 0…5 V arası gerilimi 0…1023 arası bir tam sayıya çevirir. Bu işi kartın içindeki analog-sayısal dönüştürücü (ADC) yapar. 0 ile 1023 arasında 1023 adım vardır; her adım yaklaşık ' + fmt(SEN_ADIM, 2) + ' mV’a karşılık gelir ve bundan küçük değişimleri kart göremez.' },
  { formula: 'V = okuma × 5 / 1023', where: 'okuma: analogRead sonucu (0…1023), V: pindeki gerilim (volt). Örnek: 511 → ' + fmt((511 * 5) / 1023, 2) + ' V.' },
  { h: 'Gürültü ve ortalama' },
  { p: 'Gerçek sensörler gürültülüdür: aynı ortamda art arda okumalar birkaç basamak oynar. **N okumanın ortalaması** gürültüyü yaklaşık √N kat azaltır.' },
  { fig: FIG_GURULTU, caption: 'Gerçek bir devreden beklenen görüntü (temsilî): ham okuma birkaç basamak oynar, son 10 okumanın ortalaması çok daha durgundur.' },
  { p: 'Neden işe yarar? Gürültü rastgeledir: bazı okumalar gerçek değerin biraz üstünde, bazıları biraz altındadır. Toplarken artılar ve eksiler büyük ölçüde birbirini götürür, gerçek değer ise her okumada aynı yönde birikir. √N kuralı kazancın giderek küçüldüğünü söyler: 10 okuma gürültüyü yaklaşık ' + fmt(Math.sqrt(10), 1) + ' kat, 100 okuma ancak 10 kat azaltır. Bedeli zamandır: okuma sayısı arttıkça sonuç gecikir ve hızlı değişimler de yumuşayıp kaybolur.' },
  { code: 'long toplam = 0;\nfor (int i = 0; i < 10; i++) toplam += analogRead(A0);\nint ort = toplam / 10;\nint yuzde = map(ort, 0, 1023, 0, 100);' },
  { box: 'tip', text: 'Toplamı `long` tut: 64 tane 1023’ün toplamı bile int sınırını (32 767) aşar.' },
  { h: 'map(): bir aralığı başka aralığa taşımak' },
  { p: '`map(x, a1, b1, a2, b2)` x’i [a1, b1] aralığından [a2, b2] aralığına doğrusal olarak taşır. Sonuç tam sayıdır.' },
  { formula: 'sonuç = (x − a1) × (b2 − a2) / (b1 − a1) + a2', where: 'Önce x’in giriş aralığının neresinde olduğu bulunur, sonra çıkış aralığında aynı orana karşılık gelen nokta hesaplanır. Bölme tam sayı bölmesidir.' },
  { fig: FIG_MAP, caption: '`map(' + SEN_X + ', 0, 1023, 0, 100)`: giriş çizgisinde ' + SEN_X + ' nerede duruyorsa çıkış çizgisinde de aynı orandaki nokta bulunur.' },
  { table: { head: ['Okuma', 'Yüzde: `map(x, 0, 1023, 0, 100)`', 'PWM: `map(x, 0, 1023, 0, 255)`'], rows: [0, 256, 511, 767, 1023].map((x) => [String(x), String(cmap(x, 0, 1023, 0, 100)), String(cmap(x, 0, 1023, 0, 255))]) } },
  { p: 'Tablonun son sütunu `analogWrite` içindir. `analogWrite(9, d)` pini çok hızlı açıp kapatır (PWM) ve d / 255 oranında açık tutar: 255 tam parlak, 127 yaklaşık yarı parlaktır. Giriş 0…1023, çıkış 0…255 olduğu için arada bir dönüşüm şarttır; `analogWrite(9, okuma)` yazmak yanlış sonuç verir.' },
  { h: 'Çözümlü örnekler' },
  { example: { title: 'Örnek 1: On okumanın ortalaması', q: 'Art arda on okuma şöyle: ' + SEN_OKU.join(', ') + '. Programın hesapladığı `ort` kaçtır ve tek tek okumalara göre ne kadar daha güvenilirdir?', steps: ['Topla: ' + SEN_TOP + '. Bu sayı `int` sınırının (' + INT_MAX + ') altında olsa da alışkanlık olarak `long` kullanılır.', 'Böl: ' + SEN_TOP + ' / 10 = **' + Math.trunc(SEN_TOP / 10) + '** (tam sayı bölmesi).', 'Tek tek okumalar ' + Math.min(...SEN_OKU) + ' ile ' + Math.max(...SEN_OKU) + ' arasında, yani ' + (Math.max(...SEN_OKU) - Math.min(...SEN_OKU)) + ' basamak oynuyor.', '√10 ≈ ' + fmt(Math.sqrt(10), 2) + ' kuralına göre ortalamanın oynaması bunun kabaca üçte biri kadardır.'], result: 'ort = ' + Math.trunc(SEN_TOP / 10) + '. Tek bir okuma ' + Math.min(...SEN_OKU) + ' de çıkabilirdi, ' + Math.max(...SEN_OKU) + ' de; ortalama gerçek değere çok daha yakındır.', verify: [SEN_TOP / 10, 511, 0] } },
  { code: SENSOR_EX2 },
  { example: { title: 'Örnek 2: map sonuçlarını elle bul', q: 'Yukarıdaki program beş satır yazar. Formülü kullanarak her birini hesapla.', given: ['x = ' + SEN_X], steps: ['Yüzde: ' + SEN_X + ' × 100 / 1023 = ' + fmt((SEN_X * 100) / 1023, 2) + '. Ondalık **atılır**, yuvarlanmaz: **' + cmap(SEN_X, 0, 1023, 0, 100) + '**.', 'PWM: ' + SEN_X + ' × 255 / 1023 = ' + fmt((SEN_X * 255) / 1023, 2) + ' → **' + cmap(SEN_X, 0, 1023, 0, 255) + '**.', 'Ters aralık (255 → 0): ' + SEN_X + ' × (0 − 255) / 1023 + 255 = ' + fmt((SEN_X * -255) / 1023 + 255, 2) + ' → **' + cmap(SEN_X, 0, 1023, 255, 0) + '**. Okuma büyüdükçe sonuç küçülür.', 'Aralık dışı giriş: 1500 × 255 / 1023 → **' + cmap(1500, 0, 1023, 0, 255) + '**. `map` sınırlamaz, aralığın dışına taşar.', '`constrain(1500, 0, 1023)` girişi önce 1023’e kırpar; sonuç **' + cmap(1023, 0, 1023, 0, 255) + '** olur.'], result: 'Çıktı: ' + [cmap(SEN_X, 0, 1023, 0, 100), cmap(SEN_X, 0, 1023, 0, 255), cmap(SEN_X, 0, 1023, 255, 0), cmap(1500, 0, 1023, 0, 255), 255].join(', ') + '. ' + fmt((SEN_X * 100) / 1023, 2) + ' gibi bir değer ' + cmap(SEN_X, 0, 1023, 0, 100) + ' olur: `map` her zaman aşağı keser.', verify: [cmap(SEN_X, 0, 1023, 0, 100), 69, 0] } },
  { code: SENSOR_EX3 },
  { example: { title: 'Örnek 3: Hatayı bul', q: 'Bu program en büyük okumayı (1023) ' + SEN_N + ' kez toplayıp ortalamasını alıyor; 1023 yazması gerekirken negatif sayılar yazıyor. Neden?', given: ['N = ' + SEN_N, 'toplam türü: int'], steps: ['Gerçek toplam: ' + SEN_N + ' × 1023 = ' + SEN_N * 1023 + '. `int` en çok ' + INT_MAX + ' tutar.', 'Taşma olur: ' + SEN_N * 1023 + ' − 65 536 = **' + wrap16(SEN_N * 1023) + '**. İlk satırda bu yazılır.', 'Ortalama: ' + wrap16(SEN_N * 1023) + ' / ' + SEN_N + ' = **' + Math.trunc(wrap16(SEN_N * 1023) / SEN_N) + '**.', '`int` toplam en çok kaç okumayı kaldırır? ' + INT_MAX + ' / 1023 = ' + fmt(INT_MAX / 1023, 1) + ', yani ' + SEN_NMAX + ' okuma. Düzeltme: `long toplam = 0;`.'], result: 'Çıktı: ' + wrap16(SEN_N * 1023) + ' ve ' + Math.trunc(wrap16(SEN_N * 1023) / SEN_N) + '. Hata yalnızca okumalar büyükken ortaya çıkar; pot düşükken program doğru çalışıyor görünür. Bu yüzden en kötü durumu (hepsi 1023) elle hesaplamak iyi bir sınamadır.', verify: [wrap16(SEN_N * 1023), -24616, 0] } },
  { h: 'Sık yapılan hatalar' },
  { box: 'mistake', text: '`map` sonucunun ondalıklı olmasını beklemek. `map(1, 0, 1023, 0, 5)` 0 verir, 0,005 değil. Ondalıklı sonuç gerekiyorsa hesabı `float` ile kendin yap: `okuma * 5.0 / 1023`.' },
  { box: 'mistake', text: 'Ortalama döngüsüne uzun bir `delay` koymak. 10 okuma × 50 ms yarım saniye eder ve o sürede kart başka hiçbir şeye bakamaz. Okumalar arasında birkaç milisaniye yeterlidir.' },
  { h: 'Gerçek kartla farklar' },
  { p: 'Bu simülatörde `analogRead` gürültüsü modellenmez: pot sabitken her okuma aynı sayıdır ve ortalama tek okumayla aynı çıkar. Ortalamanın yararını burada göremezsin ama gerçek bir sensörde fark hemen görünür. Gerçek Uno’da tek bir `analogRead` yaklaşık 0,1 ms sürer; simülatördeki süre bununla birebir aynı olmayabilir.' },
  { recap: ['`analogRead` 0…5 V’u 0…1023’e çevirir; bir basamak yaklaşık ' + fmt(SEN_ADIM, 1) + ' mV’tur.', 'N okumanın ortalaması gürültüyü yaklaşık √N kat azaltır, bedeli gecikmedir.', 'Toplamı `long` tut: `int` en çok ' + SEN_NMAX + ' tam ölçekli okumayı kaldırır.', '`map` aralık dönüştürür; sonucu tam sayıdır ve aşağı kesilir.', '`map` aralık dışını sınırlamaz; gerekirse `constrain` kullan.', '`analogWrite` 0…255 ister: okuma önce dönüştürülmelidir.'] },
  { check: [{ q: '`analogRead` 205 okuyorsa pindeki gerilim yaklaşık kaç volttur?', a: 'Yaklaşık ' + fmt((205 * 5) / 1023, 1) + ' V. 205 × 5 / 1023.' }, { q: 'Gürültüyü 4 kat azaltmak için kaç okumanın ortalamasını almalısın?', a: '16. √16 = 4.' }, { q: '`map(50, 0, 100, 0, 180)` kaçtır ve nerede işe yarar?', a: '90. Yüzdeyi servo açısına (0…180°) çevirmek gibi işlerde.' }, { q: 'Pot arttıkça LED’in **kısılmasını** istiyorsan `map` çağrısını nasıl yazarsın?', a: 'Çıkış aralığını ters çevirirsin: `map(ort, 0, 1023, 255, 0)`.' }, { q: '`analogWrite(9, 64)` LED’i yaklaşık yüzde kaç oranında açık tutar?', a: 'Yaklaşık %' + Math.round((64 / 255) * 100) + '. 64 / 255.' }] },
];

// ------------------------------------------------------------------ 7.11 termostat

const TER_ALT = 20;
const TER_UST = 22;
const terSicak = (okuma) => cmap(okuma, 0, 1023, 0, 40);
const histerezis = (seri, baslangic = false) => {
  let d = baslangic;
  return seri.map((s) => {
    if (s < TER_ALT) d = true;
    else if (s > TER_UST) d = false;
    return d;
  });
};
const tekEsik = (seri) => seri.map((s) => s < TER_ALT);
const degisim = (durumlar, ilk = false) => durumlar.reduce((n, d, i) => n + (d !== (i ? durumlar[i - 1] : ilk) ? 1 : 0), 0);
const TER_SERI1 = [18, 21, 23, 21, 19, 21];
const TER_SERI2 = [19, 21, 19, 21, 19, 21];
const terAd = (d) => (d ? 'ACIK' : 'KAPALI');
const TER_20 = Array.from({ length: 1024 }, (_, i) => i).filter((r) => terSicak(r) === TER_ALT);
const TER_UST_ILK = Array.from({ length: 1024 }, (_, i) => i).find((r) => terSicak(r) > TER_UST);
const TER_POT = [30, 50, 55, 60].map((p) => [p, Math.round((p / 100) * 1023 - 1e-9)]);

const TER_EGRI = [[0, 18.5], [7, 22], [15, 20], [19, 22], [27, 20], [30, 21.5]];
const FIG_HIST = plot({ series: [{ pts: TER_EGRI, label: 'oda sıcaklığı' }], x0: 0, x1: 30, y0: 18, y1: 24, xlabel: 'Süre (dk)', ylabel: '°C', hlines: [{ y: TER_UST }, { y: TER_ALT }], marks: [{ x: 7, y: 22, label: 'kapandı' }, { x: 15, y: 20, label: 'açıldı' }, { x: 19, y: 22, label: 'kapandı' }, { x: 27, y: 20 }], ticksY: [18, 20, 22, 24] });
const FIG_ZINCIR = sketch(
  `${ARROW_DEF}${[['oku', 'analogRead'], ['dönüştür', 'map → °C'], ['karar ver', 'iki eşik'], ['uygula', 'çıkış pini']].map(([a, b], i) => `${sym.box(52 + i * 92, 44, 80, 44)}${tx(52 + i * 92, 40, a)}${tx(52 + i * 92, 56, b)}${i < 3 ? sym.arrow(92 + i * 92, 44, 104 + i * 92, 44) : ''}`).join('')}<path class="sk-a" d="M328 66 V92 H52 V68" marker-end="url(#ar)"/>${tx(190, 86, 'her 200 ms’de yeniden', 'middle', 'sk-al')}`,
  380,
  104,
);

const TERMO_EX2 = `bool klima = false;

void setup() {
  Serial.begin(9600);
  pinMode(9, OUTPUT);
}

void loop() {
  bool klima = false;
  int sicaklik = map(analogRead(A0), 0, 1023, 0, 40);
  if (sicaklik > 26) klima = true;
  else if (sicaklik < 24) klima = false;
  digitalWrite(9, klima);
  Serial.println(klima ? "KLIMA ACIK" : "KLIMA KAPALI");
  delay(200);
}
`;

const TH_PROJE = [
  { h: 'Neden önemli?' },
  { p: 'Ütüden, kombiden ya da buzdolabından ara sıra gelen “tık” sesi bir termostatın karar verdiği andır. Bu küçük proje, kursun başından beri öğrendiğin her şeyi tek bir programda birleştirir: değişken, koşul, `map`, seri çıktı. Üstüne yeni bir fikir ekler: iyi bir kontrol programı yalnızca şu anki ölçüme değil, **az önce ne yaptığına** da bakar.' },
  { h: 'Termostat nasıl çalışır?' },
  { p: 'Sıcaklık 20 °C’nin altına inince ısıtıcı açılır. Ama “20’nin üstünde kapat” dersek sıcaklık 19,9 ↔ 20,1 arasında gidip geldikçe ısıtıcı saniyede onlarca kez açılıp kapanır (röle aşınır!).' },
  { fig: FIG_ZINCIR, caption: 'Her kontrol programının iskeleti: oku, dönüştür, karar ver, uygula ve baştan başla.' },
  { p: 'Zincirin ilk iki halkasını 7.10’dan biliyorsun: `analogRead` ham sayıyı verir, `map` onu anlamlı bir birime çevirir. Bu projede potansiyometre bir sıcaklık sensörünün yerini tutar: 0…1023 arası okuma 0…40 °C’ye taşınır. LED de ısıtıcının yerini tutar. Karar halkası bu dersin asıl konusudur.' },
  { table: { head: ['Pot konumu', 'Okuma (yaklaşık)', '`map(okuma, 0, 1023, 0, 40)`'], rows: TER_POT.map(([p, r]) => ['%' + p, String(r), terSicak(r) + ' °C']) } },
  { h: 'Histerezis' },
  { p: 'Çözüm iki eşik kullanmaktır: **20 °C altında AÇ, 22 °C üstünde KAPAT**; arada önceki durumu koru. Bu “ölü bant” buzdolaplarından kombilere her termostatta vardır.' },
  { code: 'if (sicaklik < 20) isitici = true;\nelse if (sicaklik > 22) isitici = false;\n// 20..22 arasında hiçbir şey yapma' },
  { p: 'Bu üç satırın inceliği **üçüncü** olasılıkta gizlidir: sıcaklık 20 ile 22 arasındaysa iki koşul da yanlıştır ve `isitici` değişkenine dokunulmaz. Değişken son kararını hatırlar. Bu yüzden `isitici` global olmalıdır: tıpkı 7.9’daki durum değişkeni gibi, turlar arasında yaşamalıdır. Aslında bu iki durumlu (ACIK, KAPALI) küçük bir durum makinesidir.' },
  { fig: FIG_HIST, caption: 'Histerezisli termostat (kesikli çizgiler iki eşiktir): ısıtıcı 20 °C’de açılır, sıcaklık 22 °C’ye çıkınca kapanır; oda soğuyup yeniden 20 °C’ye inene kadar kapalı kalır (temsilî eğri).' },
  { p: 'Aynı 21 °C için iki farklı cevap olabildiğine dikkat et: oda ısınırken 21 °C’de ısıtıcı açıktır, soğurken 21 °C’de kapalıdır. Cevap ölçüme değil **geçmişe** bağlıdır; histerezis sözcüğü de bunu anlatır. Bant ne kadar geniş olursa ısıtıcı o kadar seyrek açılıp kapanır ama sıcaklık o kadar çok dalgalanır: 20 ile 22 arası çoğu oda için fark edilmeyen bir dalgalanmadır.' },
  { h: 'Çözümlü örnekler' },
  { example: { title: 'Örnek 1: Kararları izle', q: 'Isıtıcı başta kapalı. Sıcaklık sırayla ' + TER_SERI1.join(', ') + ' °C ölçülüyor. Her ölçümden sonra ısıtıcının durumu nedir?', given: ['alt eşik = ' + TER_ALT + ' °C', 'üst eşik = ' + TER_UST + ' °C'], steps: TER_SERI1.map((s, i) => { const d = histerezis(TER_SERI1); return s + ' °C: ' + (s < TER_ALT ? '`' + s + ' < ' + TER_ALT + '` doğru, ısıtıcı açılır' : s > TER_UST ? 'ilk koşul yanlış, `' + s + ' > ' + TER_UST + '` doğru, ısıtıcı kapanır' : 'iki koşul da yanlış (ölü bant), durum korunur') + ': **' + terAd(d[i]) + '**.'; }), result: 'Sırasıyla ' + histerezis(TER_SERI1).map(terAd).join(', ') + '. 21 °C üç kez ölçüldü ve cevap her seferinde bir önceki duruma göre belirlendi.', verify: [degisim(histerezis(TER_SERI1)), 3, 0] } },
  { example: { title: 'Örnek 2: Tek eşik ile iki eşiği karşılaştır', q: 'Sıcaklık eşiğin çevresinde oynuyor: ' + TER_SERI2.join(', ') + ' °C. Isıtıcı başta kapalı. “' + TER_ALT + '’nin altında aç, değilse kapat” diyen tek eşikli kod ile histerezisli kod kaçar kez durum değiştirir?', steps: ['Tek eşik: her ölçümde karar yeniden verilir. 19 → açık, 21 → kapalı, 19 → açık… Durumlar: ' + tekEsik(TER_SERI2).map(terAd).join(', ') + '.', 'Başlangıçtaki kapalı durumdan itibaren ' + degisim(tekEsik(TER_SERI2)) + ' değişim: her ölçümde bir “tık”.', 'Histerezis: 19’da açılır. 21 ölü banttadır, açık kalır. Sonraki 19’lar zaten açıkken gelir. Durumlar: ' + histerezis(TER_SERI2).map(terAd).join(', ') + '.', 'Toplam ' + degisim(histerezis(TER_SERI2)) + ' değişim.'], result: 'Tek eşik ' + degisim(tekEsik(TER_SERI2)) + ', histerezis ' + degisim(histerezis(TER_SERI2)) + ' kez anahtarlar. Ölçümler 200 ms arayla alınıyorsa tek eşikli kod röleyi saniyede beş kez çalıştırır.', verify: [degisim(tekEsik(TER_SERI2)) - degisim(histerezis(TER_SERI2)), 5, 0] } },
  { example: { title: 'Örnek 3: Hangi okuma kaç derece?', q: 'Program `map(okuma, 0, 1023, 0, 40)` kullanıyor. Hangi okumalar ' + TER_ALT + ' °C verir, ısıtıcının kapanması için okuma en az kaç olmalıdır ve pot tam ortadayken (okuma 511) sıcaklık kaç çıkar?', steps: ['Bir derece 1023 / 40 = ' + fmt(1023 / 40, 1) + ' okuma basamağına karşılık gelir.', '`map` aşağı kestiği için ' + TER_ALT + ' °C, ' + TER_20[0] + ' ile ' + TER_20[TER_20.length - 1] + ' arasındaki okumalarda çıkar.', 'Pot ortada: 511 × 40 / 1023 = ' + fmt((511 * 40) / 1023, 2) + ' → **' + terSicak(511) + ' °C**. 20’nin hemen altında kalır.', 'Kapanma koşulu `sicaklik > ' + TER_UST + '`, yani en az ' + (TER_UST + 1) + ' °C. Bunun için okuma en az ' + TER_UST_ILK + ' olmalıdır (pot yaklaşık %' + Math.ceil((TER_UST_ILK / 1023) * 100) + ').'], result: TER_ALT + ' °C için okuma ' + TER_20[0] + '…' + TER_20[TER_20.length - 1] + '; kapanma için en az ' + TER_UST_ILK + '. Pot ortadayken ' + terSicak(511) + ' °C okunur: kesme yüzünden beklenen 20’nin bir altı.', verify: [terSicak(TER_UST_ILK - 1), TER_UST, 0] } },
  { code: TERMO_EX2 },
  { example: { title: 'Örnek 4: Hatayı bul', q: 'Yukarıdaki program bir klimayı yönetiyor: 26 °C üstünde açmalı, 24 °C altında kapatmalı, arada durumunu korumalı. Ama sıcaklık 27’den 25’e indiğinde klima hemen kapanıyor. Neden?', steps: ['Mantık ısıtıcının tersidir ve eşikler doğru yazılmış: sıcakken aç, soğuyunca kapat.', 'Hata `loop()` içindeki `bool klima = false;` satırında. Bu satır her turda **yeni ve yerel** bir değişken oluşturur ve onu kapalı olarak başlatır; baştaki global değişkeni gölgeler.', '25 °C ölü banttadır: iki koşul da yanlıştır, değişkene dokunulmaz. Ama değişken o turun başında zaten `false` yapılmıştı: klima kapanır.', 'Düzeltme: `loop()` içindeki o satırı sil. Global `klima` son kararı turlar arasında taşır.'], result: 'Hafızası her turda silinen bir termostat tek eşikli gibi davranır (burada eşik 26 °C). Histerezisin çalışması için durum değişkeni mutlaka global olmalıdır.' } },
  { h: 'Sık yapılan hatalar' },
  { box: 'mistake', text: 'İkinci koşulu düz `else` yapmak: `if (sicaklik < 20) isitici = true; else isitici = false;`. Ölü bant ortadan kalkar; bu, tek eşikli koddur.' },
  { box: 'mistake', text: 'Eşikleri ters yazmak (20’nin **üstünde** aç gibi). Isıtıcı oda ısındıkça çalışır ve hiç durmaz. Yazdıktan sonra iki uç değeri (çok soğuk, çok sıcak) elle dene.' },
  { h: 'Gerçek dünyayla fark' },
  { list: ['Burada “sıcaklığı” potu çevirerek sen belirliyorsun; ısıtıcının odayı ısıtması modellenmez. Gerçekte ısıtıcı açılınca sıcaklık yavaşça yükselir ve kapandıktan sonra da bir süre artmaya devam eder.', 'Bir Arduino pini gerçek bir ısıtıcıyı doğrudan süremez: pinin verebildiği akım bir LED’e ancak yeter. Araya röle ya da transistör girer (8. seviyede göreceksin).', 'Gerçek sıcaklık sensörleri gürültülüdür; histerezis bu gürültünün röleyi titretmesini de önler. İstersen 7.10’daki ortalamayı ekleyerek ölçümü ayrıca yumuşatabilirsin.'] },
  { recap: ['Kontrol programının iskeleti: oku, dönüştür, karar ver, uygula, tekrarla.', 'Tek eşik, ölçüm eşik çevresinde oynadıkça çıkışı titretir.', 'Histerezis iki eşik kullanır: altında aç, üstünde kapat, arada dokunma.', 'Ölü bantta karar önceki duruma bağlıdır; durum değişkeni global olmalıdır.', 'Bant genişledikçe anahtarlama seyrekleşir, dalgalanma büyür.', '`map` aşağı keser: pot ortadayken sıcaklık ' + terSicak(511) + ' °C okunur.'] },
  { check: [{ q: 'Isıtıcı açık ve sıcaklık 22 °C. Kapanır mı?', a: 'Hayır. Koşul `sicaklik > 22`; 22 büyük değildir. 23 °C’de kapanır.' }, { q: 'Eşikleri 20 ve 22 yerine 18 ve 24 yaparsan ne kazanır, ne kaybedersin?', a: 'Isıtıcı daha seyrek açılıp kapanır (röle daha az yıpranır) ama oda sıcaklığı 6 °C’lik bir aralıkta dalgalanır.' }, { q: 'Alt ve üst eşiği aynı sayı (21 ve 21) yaparsan ne olur?', a: 'Ölü bant yalnızca tam 21 °C’ye iner; pratikte tek eşikli koda döner ve titreme geri gelir.' }, { q: 'Aynı kalıbı karanlıkta yanan bir sokak lambasına nasıl uyarlarsın?', a: 'Işık okuması düşük eşiğin altına inince lambayı aç, yüksek eşiğin üstüne çıkınca kapat. İki eşik, bulut geçerken lambanın yanıp sönmesini önler.' }, { q: 'Seri porta her 200 ms’de yazmak yerine yalnızca ısıtıcı durum değiştirdiğinde yazmak için hangi dersin fikrini kullanırsın?', a: '7.8’deki kenar algılamayı: önceki durumu sakla, `isitici != onceki` ise yazdır.' }] },
];

// ------------------------------------------------------------------ dersler

export const L7 = [
  {
    id: 'l7-degisken',
    level: 7,
    title: '7.1 Değişkenler ve veri türleri',
    tagline: 'Bilgiyi bellekte tutmak',
    duration: '20 dk',
    parts: ['Arduino Uno', 'LED'],
    goals: ['Değişken tanımlamak ve değer atamak', '`int`, `long`, `float`, `bool`, `char` türlerini tanımak', 'Taşma (overflow) ve tam sayı bölmesini anlamak'],
    theory: TH_DEG,
    setup: () => withCode('Blink', DEG_START),
    setupText: 'Arduino Uno + LED (13). Başlangıç kodu bir sayacı her yarım saniyede artırıp seri porta yazar. **Kartı seç** → alttaki seri monitörü izle.',
    steps: [
      { kind: 'observe', text: 'Kartı seç ve seri monitörde **Sayac:** değerinin her 0,5 s’de bir arttığını izle.', why: '`loop()` her turda `sayac`’ı 1 artırıyor; değişken değerini turlar arasında koruyor çünkü global (fonksiyon dışında) tanımlı.' },
      { text: '**Görev 1:** `setup()` içinde `float sicaklik = 23.5;` tanımla ve `Serial.println(sicaklik);` ile yazdır.', code: true, check: (x) => has(x, /float\s+sicaklik/) && serialHas(x, '23.50') && noError(x), solution: DEG_SOL1, why: '`Serial.println` float’ları varsayılan olarak 2 ondalıkla yazar: 23.50.' },
      { kind: 'predict', text: '`int x = 32767; x = x + 1;` sonra `x` kaç olur?', options: ['32768', '−32768', '0', 'Hata verir'], answer: 1, why: '`int` 16 bitlik ve işaretli: en büyük değerden sonra en küçüğe sarar (taşma).' },
      { text: '**Görev 2:** Tahminini dene: `int x = 32767; x = x + 1;` yazdır. Ardından aynısını `long` ile yap.', code: true, check: (x) => serialHas(x, '-32768') && serialHas(x, '32768') && noError(x), solution: DEG_SOL2, why: 'int taşar (−32768), long taşmaz (32768). Doğru türü seçmek hatasız programın ilk adımıdır.' },
      { kind: 'calc', text: '`int a = 17 / 5;` sonrası a kaçtır?', unit: '', answer: 3, tol: 0.001, why: 'Tam sayı bölmesinde ondalık kısım atılır: 17 / 5 = 3 (kalan 2: `17 % 5`).' },
    ],
    quiz: [
      { q: 'Uno’da `int` türünün en büyük değeri?', options: ['255', '1023', '32 767', '4,29 milyar'], answer: 2, explain: '16 bit işaretli: 2¹⁵ − 1 = 32 767.' },
      { q: '`float f = 5 / 2;` sonrası f?', options: ['2.5', '2.0', '3.0', 'Hata'], answer: 1, explain: 'Sağ taraf önce tam sayı olarak hesaplanır (2), sonra float’a çevrilir: 2.00. Doğrusu `5.0 / 2`.' },
      { q: '`millis()` hangi türü döndürür?', options: ['int', 'float', 'unsigned long', 'bool'], answer: 2, explain: '49 gün sayabilmek için 32 bit işaretsiz.' },
    ],
    summary: ['Değişken = ad + tür + değer.', 'int taşabilir; büyük sayılar için long / unsigned long.', 'Tam sayı bölmesi ondalığı atar; `%` kalanı verir.', 'Global değişkenler loop turları arasında değerini korur.'],
  },

  {
    id: 'l7-kosul',
    level: 7,
    title: '7.2 Koşullar: if / else',
    tagline: 'Programa karar verdirmek',
    duration: '20 dk',
    parts: ['Arduino Uno', 'Potansiyometre', 'LED'],
    goals: ['`if`, `else`, `else if` ile karar yapıları kurmak', 'Karşılaştırma (`==`, `<`, `>=`…) ve mantık (`&&`, `||`, `!`) işleçlerini kullanmak'],
    theory: TH_KOSUL,
    setup: () => withCode('Potansiyometre', KOSUL_START),
    setupText: 'Potansiyometre A0’da (orta konumda), LED 9. pinde. Program okunan değeri yazdırıyor.',
    steps: [
      { text: '**Görev 1:** `deger > 512` ise LED’i yak ve `YUKSEK` yaz; değilse söndür ve `DUSUK` yaz.', code: true, check: (x) => has(x, /if\s*\(/) && has(x, /else/) && (serialHas(x, 'YUKSEK') || serialHas(x, 'DUSUK')) && noError(x), solution: KOSUL_SOL1, why: 'Program artık okumaya göre iki farklı yol seçiyor.' },
      { text: 'Potansiyometreyi seçip sürgüyü **%80** civarına getir: seri porta `YUKSEK` gelsin ve LED yansın.', check: (x) => /YUKSEK/.test(lastLine(x, /YUKSEK|DUSUK|ORTA/) || '') && (high(x, 9) || (pin(x, 9)?.duty ?? 0) > 0.9) && noError(x), why: 'Gerilim arttı → analogRead büyüdü → koşul doğru oldu.' },
      { kind: 'predict', text: '`if (deger > 300)` önce, `else if (deger > 700)` sonra yazılırsa deger = 900 iken hangi dal çalışır?', options: ['> 300 dalı', '> 700 dalı', 'İkisi de'], answer: 0, why: 'İlk doğru koşul kazanır; 900 > 300 olduğu için ikinci dala hiç bakılmaz. Geniş koşulu sona koy.' },
      { text: '**Görev 2:** `else if` ile üç seviye yap: < 300 `DUSUK`, < 700 `ORTA`, diğer `YUKSEK`. Sonra potu **ortaya (%50)** getir.', code: true, check: (x) => has(x, /else\s+if/) && /ORTA/.test(lastLine(x, /YUKSEK|DUSUK|ORTA/) || '') && noError(x), solution: KOSUL_SOL2, why: 'Üç dallı karar: aralıklar sırayla daralıyor.' },
    ],
    quiz: [
      { q: '`if (a = 3)` ne yapar?', options: ['a’yı 3 ile karşılaştırır', 'a’ya 3 atar ve her zaman doğru sayılır', 'Derleme hatası', 'Hiçbir şey'], answer: 1, explain: 'Tek `=` atamadır; sonuç 3 (sıfır değil) → doğru.' },
      { q: '`x > 10 && x < 20` ne zaman doğrudur?', options: ['x 10’dan büyükse', 'x 10 ile 20 arasında ise', 'x 20’den küçükse', 'Hiçbir zaman'], answer: 1, explain: '`&&` iki koşulun da sağlanmasını ister.' },
    ],
    summary: ['if / else if / else ile programın akışı dallanır.', '`==` karşılaştırma, `=` atamadır.', 'İlk doğru koşul çalışır; sıralama önemlidir.', '&&, ||, ! ile koşullar birleştirilir.'],
  },

  {
    id: 'l7-dongu',
    level: 7,
    title: '7.3 Döngüler: for ve while',
    tagline: 'Tekrarı bilgisayara bırak',
    duration: '25 dk',
    parts: ['Arduino Uno', '6 LED'],
    goals: ['`for` ile belirli sayıda tekrar yapmak', '`while` ile koşul sağlandıkça tekrar yapmak', 'Döngüyle birden çok pini yönetmek'],
    theory: TH_DONGU,
    setup: () => withCode('Kayan ışık', DONGU_START),
    setupText: 'Arduino Uno + 8…13 pinlerinde 6 LED. Başlangıç kodu boş bir görev bırakıyor.',
    steps: [
      { text: '**Görev 1:** `for` ile 1’den 10’a kadar topla ve `Toplam: 55` yazdır.', code: true, check: (x) => has(x, /for\s*\(/) && serialHas(x, 'Toplam: 55') && noError(x), solution: DONGU_SOL1, why: 'Döngü değişkeni i her turda 1 artarak toplama ekleniyor: 1+2+…+10 = 55.' },
      { text: '**Görev 2:** `for` ile 8…13 pinlerini çıkış yap ve `loop()` içinde sırayla yakıp söndürerek **kayan ışık** yap.', code: true, check: (x) => has(x, /for\s*\(/) && [8, 9, 10, 11, 12, 13].every((g) => pin(x, g)?.mode === 'out') && noError(x), solution: DONGU_SOL2, why: 'Altı ayrı satır yerine tek döngü: pin numarası döngü değişkeni oldu.' },
      { kind: 'observe', text: 'Işığın soldan sağa yürüdüğünü izle. `delay(120)`’yi değiştirip hızın nasıl değiştiğine bak.', why: 'Bir tam tur = 6 × gecikme.' },
      { text: '**Görev 3:** `while` ile 1’den başlayıp ikiye katlayarak 1000’i geçen **ilk** 2’nin kuvvetini bul ve yazdır.', code: true, check: (x) => has(x, /while\s*\(/) && serialHas(x, '1024') && noError(x), solution: DONGU_SOL3, why: '1, 2, 4 … 512, 1024: 1000’i geçen ilk değer 2¹⁰ = 1024. Kaç tur döneceğini bilmediğimiz için while uygun.' },
    ],
    quiz: [
      { q: '`for (int i = 2; i < 10; i += 2)` kaç kez döner?', options: ['4', '5', '8', '10'], answer: 0, explain: 'i = 2, 4, 6, 8 → 4 tur.' },
      { q: 'Hangisi sonsuz döngüdür?', options: ['for (i=0; i<3; i++)', 'while (x < 5) { x++; }', 'while (true) { }', 'for (i=5; i>0; i--)'], answer: 2, explain: 'Koşul hep doğru; içeriden break olmadıkça bitmez.' },
    ],
    summary: ['for: başlangıç; koşul; artış.', 'while: koşul doğru oldukça.', 'Döngü değişkeni pin numarası, dizi indeksi vb. olabilir.', 'Sonsuz döngülere dikkat.'],
  },

  {
    id: 'l7-fonksiyon',
    level: 7,
    title: '7.4 Fonksiyonlar',
    tagline: 'Kodu parçalara ayır, tekrar kullan',
    duration: '25 dk',
    parts: ['Arduino Uno', '3 LED (trafik ışığı)'],
    goals: ['Parametre alan ve değer döndüren fonksiyon yazmak', '`void` fonksiyonla tekrar eden işleri toplamak', 'Kapsam (yerel/global değişken) kavramını öğrenmek'],
    theory: TH_FONK,
    setup: () => withCode('Trafik ışığı', FONK_START),
    setupText: 'Trafik ışığı devresi: kırmızı 13, sarı 12, yeşil 11.',
    steps: [
      { text: '**Görev 1:** `int kare(int n)` fonksiyonunu yaz ve `kare(12)` sonucunu yazdır.', code: true, check: (x) => has(x, /int\s+kare\s*\(/) && serialHas(x, '144') && noError(x), solution: FONK_SOL1, why: 'kare(12) çağrısında n = 12 olur, 144 döner.' },
      { text: '**Görev 2:** `void yak(int pin, int sure)` fonksiyonu yaz; `loop()` içinde üç ışığı sırayla 300 ms yakmak için kullan. Ayrıca `float cToF(float c)` yaz ve `cToF(100)` sonucunu yazdır.', code: true, check: (x) => has(x, /void\s+yak\s*\(/) && has(x, /float\s+cToF\s*\(/) && serialHas(x, '212.00') && [11, 12, 13].every((g) => pin(x, g)?.mode === 'out') && noError(x), solution: FONK_SOL2, why: '°F = °C × 9/5 + 32 → 100 °C = 212 °F. `yak` sayesinde loop üç kısa satır oldu.' },
      { kind: 'predict', text: '`int kare(int n)` içinde `n = 0;` yazsak, çağıran taraftaki değişken değişir mi?', options: ['Evet', 'Hayır, n bir kopyadır'], answer: 1, why: 'Arduino’da parametreler değer olarak (kopya) geçer.' },
    ],
    quiz: [
      { q: 'Değer döndürmeyen fonksiyonun türü?', options: ['int', 'void', 'null', 'return'], answer: 1, explain: '`void` = boş, değer yok.' },
      { q: '`return` satırından sonra aynı fonksiyondaki kod?', options: ['Çalışır', 'Çalışmaz', 'Bir kez çalışır'], answer: 1, explain: 'return fonksiyondan hemen çıkar.' },
    ],
    summary: ['Fonksiyon: tür ad(parametreler) { … return … }', 'void değer döndürmez.', 'Tekrarlanan işleri fonksiyona taşı.', 'Yerel değişkenler fonksiyon bitince yok olur.'],
  },

  {
    id: 'l7-dizi',
    level: 7,
    title: '7.5 Diziler',
    tagline: 'Çok sayıda değeri tek isimde tutmak',
    duration: '20 dk',
    parts: ['Arduino Uno', '6 LED'],
    goals: ['Dizi tanımlayıp elemanlarına indeksle erişmek', 'Dizi üzerinde döngüyle toplam, ortalama, en büyük bulmak', 'Pin numaralarını dizide tutmak'],
    theory: TH_DIZI,
    setup: () => withCode('Kayan ışık', DIZI_START),
    setupText: 'Arduino Uno + 8…13 pinlerinde 6 LED.',
    steps: [
      { text: '**Görev 1:** Notların ortalamasını hesaplayıp `Ortalama: 82` yazdır. Ayrıca en büyük notu bulup `En buyuk: 100` yazdır.', code: true, check: (x) => serialHas(x, 'Ortalama: 82') && serialHas(x, 'En buyuk: 100') && noError(x), solution: DIZI_SOL1, why: 'Toplam 410 / 5 = 82. En büyük için ilk elemanı aday seçip diğerleriyle karşılaştırırız.' },
      { text: '**Görev 2:** `int pinler[] = {8, 9, 10, 11, 12, 13};` dizisiyle tüm LED’leri çıkış yap ve **hepsini yak**.', code: true, check: (x) => has(x, /pinler\s*\[/) && [8, 9, 10, 11, 12, 13].every((g) => high(x, g)) && noError(x), solution: DIZI_SOL2, why: 'Pinler ardışık olmasa bile (ör. 3, 5, 6, 9) dizi sayesinde döngüyle yönetilebilir.' },
      { kind: 'calc', text: '`int a[] = {4, 8, 15, 16, 23, 42};` için `a[3]` kaçtır?', unit: '', answer: 16, tol: 0.001, why: 'İndeks 0’dan başlar: a[0]=4, a[1]=8, a[2]=15, a[3]=16.' },
    ],
    quiz: [
      { q: '10 elemanlı dizinin son indeksi?', options: ['10', '9', '11', '1'], answer: 1, explain: '0..9.' },
      { q: '`int d[3] = {1, 2, 3};` sonra `d[1] = 7;` → d?', options: ['{7,2,3}', '{1,7,3}', '{1,2,7}', 'Hata'], answer: 1, explain: 'İkinci eleman indeks 1’dir.' },
    ],
    summary: ['dizi[i] — i 0’dan başlar.', 'Döngü + dizi = toplam, ortalama, arama.', 'Pinleri dizide tutmak kodu esnek yapar.', 'Dizi sınırını aşma.'],
  },

  {
    id: 'l7-string',
    level: 7,
    title: '7.6 Metinler ve seri port komutları',
    tagline: 'Bilgisayarla konuşmak',
    duration: '25 dk',
    parts: ['Arduino Uno', 'LED'],
    goals: ['`String` ile metin birleştirme ve işleme', 'Seri porttan gelen komutu okuyup yorumlamak'],
    theory: TH_STR,
    setup: () => withCode('Blink', STR_START),
    setupText: 'Arduino Uno + LED (13).',
    steps: [
      { text: '**Görev 1:** `ad`’ın sonuna `"3B"` ekle; metni, uzunluğunu ve büyük harfli halini yazdır (`Devre3B`, `7`, `DEVRE3B`).', code: true, check: (x) => serialHas(x, 'Devre3B') && serialHas(x, 'DEVRE3B') && serialOf(x).some((l) => String(l).trim() === '7') && noError(x), solution: STR_SOL1, why: '+= metni sona ekler; length() karakter sayısını verir; toUpperCase() metni yerinde değiştirir.' },
      { text: '**Görev 2:** Seri porttan `ac` gelince LED’i yakan, `kapat` gelince söndüren programı yaz. Sonra seri monitöre **ac** yazıp gönder.', code: true, check: (x) => has(x, /Serial\.available/) && high(x, 13) && noError(x), solution: STR_SOL2, why: 'Bilgisayar artık Arduino’ya komut veriyor: bu, Bluetooth ve Wi-Fi projelerinin temelidir.' },
      { text: 'Şimdi **kapat** gönder; LED sönsün.', check: (x) => low(x, 13) && serialHas(x, 'kapandi') && noError(x), why: 'Aynı program iki komutu ayırt ediyor.' },
    ],
    quiz: [
      { q: '`String s = "ab"; s += "c";` sonra s.length()?', options: ['2', '3', '4', '1'], answer: 1, explain: '"abc" → 3.' },
      { q: '`Serial.available()` 0 döndürüyorsa?', options: ['Port kapalı', 'Okunacak veri yok', 'Hata var', 'Baud yanlış'], answer: 1, explain: 'Henüz yeni veri gelmemiş.' },
    ],
    summary: ['String: +=, length, toUpperCase, indexOf, trim.', 'Serial.available + readStringUntil ile komut oku.', 'Komutları == ile karşılaştır.'],
  },

  {
    id: 'l7-millis',
    level: 7,
    title: '7.7 delay olmadan zamanlama: millis()',
    tagline: 'Aynı anda birden çok iş',
    duration: '25 dk',
    parts: ['Arduino Uno', '3 LED'],
    goals: ['`delay()`’in programı neden kilitlediğini anlamak', '`millis()` ile bloklamayan zamanlayıcı kurmak', 'Birden çok işi “aynı anda” yürütmek'],
    theory: TH_MILLIS,
    setup: () => withCode('Trafik ışığı', MILLIS_START),
    setupText: 'Trafik ışığı devresi. Başlangıç kodu iki LED’i delay ile yakıp söndürüyor: bak bakalım hızları gerçekten 500 ve 300 ms mi?',
    steps: [
      { kind: 'observe', text: 'Kırmızı ve yeşil LED’leri izle: ikisi de 800 ms’de bir değişiyor, çünkü her biri diğerinin delay’ini bekliyor.', why: 'Toplam tur süresi 500 + 300 = 800 ms.' },
      { text: '**Görev 1:** `delay` kullanmadan, `millis()` ile kırmızıyı (13) her 500 ms’de, yeşili (11) her 300 ms’de bağımsız olarak çevir.', code: true, check: (x) => has(x, /millis\s*\(/) && !has(x, /delay\s*\(/) && pin(x, 13)?.mode === 'out' && pin(x, 11)?.mode === 'out' && noError(x), solution: MILLIS_SOL1, why: 'Her LED kendi zamanlayıcısına sahip; birbirini beklemiyor.' },
      { text: '**Görev 2:** loop’un saniyede kaç kez döndüğünü ölç: her turda bir sayacı artır, her saniye `Tur/s: N` yazdırıp sıfırla.', code: true, check: (x) => (lastNum(x, /Tur\/s:\s*(\d+)/) ?? 0) > 500 && noError(x), solution: MILLIS_SOL2, why: 'delay olmayan loop saniyede binlerce tur atar: yanıt verme süresi milisaniyenin altına iner.' },
    ],
    quiz: [
      { q: '`delay(1000)` sırasında buton basılırsa?', options: ['Hemen fark edilir', 'delay bitene kadar fark edilmez', 'Program durur', 'Kart sıfırlanır'], answer: 1, explain: 'delay bloklar; kesme kullanılmıyorsa giriş okunmaz.' },
      { q: '`millis()` neyi döndürür?', options: ['Saat (ss:dd)', 'Açılıştan beri geçen ms', 'İşlemci hızı', 'Kalan süre'], answer: 1, explain: 'Kart açılınca 0’dan başlar.' },
    ],
    summary: ['delay işlemciyi kilitler.', 'millis() − önceki ≥ aralık kalıbı bloklamaz.', 'Her işin kendi “önceki” değişkeni olur.', 'Bu kalıp çoklu görevin temelidir.'],
  },

  {
    id: 'l7-buton',
    level: 7,
    title: '7.8 Buton: kenar algılama ve debounce',
    tagline: 'Bir basış = bir olay',
    duration: '25 dk',
    parts: ['Arduino Uno', 'Buton', 'LED'],
    goals: ['Durum ile olay (kenar) arasındaki farkı anlamak', 'Önceki durumu saklayarak basış saymak', 'millis() ile sıçrama gidermek'],
    theory: TH_BUTON,
    setup: () => withCode('Butonla LED', BUTON_START),
    setupText: 'Buton pin 2 ile GND arasında (INPUT_PULLUP), LED 13’te. Başlangıç kodundaki hatayı bul!',
    steps: [
      { kind: 'observe', text: 'Butona bir kez basılı tut (sahnede butona tıkla ve tut). Seri porttaki sayının yüzlerce arttığını gör.', why: 'Kod durumu sayıyor, olayı değil.' },
      { text: '**Görev 1:** Önceki durumu saklayarak her **basışta** sayıyı 1 artır ve LED’i aç/kapa. Sonra butona **iki kez** bas: `Basis: 2` görünsün.', code: true, check: (x) => has(x, /onceki|prev|son/i) && serialHas(x, 'Basis: 2') && !serialHas(x, 'Basis: 5') && noError(x), solution: BUTON_SOL1, why: 'Yalnızca HIGH → LOW geçişinde sayılıyor.' },
      { text: '**Görev 2:** `millis()` ile 50 ms debounce ekle (çözümde örnek var) ve butona bir kez bas.', code: true, check: (x) => has(x, /millis\s*\(/) && has(x, /\b50\b/) && serialHas(x, 'Basis: 1') && noError(x), solution: BUTON_SOL2, why: 'Değişimden sonra 50 ms bekleyip kararlı durumu kabul ediyoruz.' },
    ],
    quiz: [
      { q: 'INPUT_PULLUP ile buton basılıyken digitalRead?', options: ['HIGH', 'LOW', 'Belirsiz'], answer: 1, explain: 'Buton pini GND’ye bağlar.' },
      { q: 'Kenar algılamak için ne saklanır?', options: ['Önceki okuma', 'Pin numarası', 'Baud hızı', 'Hiçbir şey'], answer: 0, explain: 'Önceki ile şimdiki farklıysa bir geçiş olmuştur.' },
    ],
    summary: ['Durum ≠ olay; olay = durum değişimi.', 'onceki değişkeniyle düşen kenarı yakala.', 'Debounce: değişimden sonra kısa süre sabit kalmasını bekle.'],
  },

  {
    id: 'l7-durum',
    level: 7,
    title: '7.9 Durum makinesi: switch ve enum',
    tagline: 'Karmaşık davranışı düzenli kurmak',
    duration: '30 dk',
    parts: ['Arduino Uno', '3 LED (trafik ışığı)'],
    goals: ['`enum` ile anlamlı durum adları tanımlamak', '`switch-case` ile duruma göre davranmak', 'millis() ile bloklamayan durum geçişleri kurmak'],
    theory: TH_DURUM,
    setup: () => withCode('Trafik ışığı', DURUM_START),
    setupText: 'Trafik ışığı devresi; başlangıç kodunda enum hazır, loop boş.',
    steps: [
      { text: '**Görev:** `switch` ile KIRMIZI (1 s) → YESIL (1 s) → SARI (0,5 s) → KIRMIZI döngüsünü kur. Her geçişte durumun adını yazdır. `delay` kullanmamaya çalış.', code: true, check: (x) => has(x, /switch\s*\(/) && has(x, /case\s+\w+/) && ['KIRMIZI', 'YESIL', 'SARI'].every((s) => serialHas(x, s)) && noError(x), solution: DURUM_SOL, why: 'Her durum kendi ışıklarını ve çıkış koşulunu biliyor. Yeni bir durum (ör. yaya geçişi) eklemek artık tek bir case.' },
      { kind: 'observe', text: 'Seri porttaki durum sırasını ve LED’leri izle: gerçek bir trafik ışığı gibi döngü dönüyor.', why: 'Durum makinesi + millis = bloklamayan, genişletilebilir kontrol.' },
      { kind: 'predict', text: 'YESIL case’inin sonundaki `break;` silinirse ne olur?', options: ['Hiçbir şey değişmez', 'YESIL’den sonra SARI case’inin kodu da çalışır', 'Program durur'], answer: 1, why: 'switch “düşme” (fall-through) davranışı.' },
    ],
    quiz: [
      { q: '`enum Renk { A, B, C };` ise C kaçtır?', options: ['0', '1', '2', '3'], answer: 2, explain: '0’dan başlar.' },
      { q: 'switch’te hiçbir case eşleşmezse hangisi çalışır?', options: ['İlk case', 'default', 'Son case', 'Hiçbiri, hata'], answer: 1, explain: 'default varsa o; yoksa hiçbir şey.' },
    ],
    summary: ['Durum makinesi = durumlar + geçiş kuralları.', 'enum ile anlamlı adlar.', 'switch-case + break.', 'millis ile bloklamayan geçişler.'],
  },

  {
    id: 'l7-sensor',
    level: 7,
    title: '7.10 Sensör verisi: ortalama, map ve PWM',
    tagline: 'Gürültülü veriden anlamlı sonuç',
    duration: '20 dk',
    parts: ['Arduino Uno', 'Potansiyometre', 'LED'],
    goals: ['Birden çok okumanın ortalamasını alarak gürültüyü azaltmak', '`map()` ile aralık dönüştürmek', 'Okumayı PWM çıkışına bağlamak'],
    theory: TH_SENSOR,
    setup: () => withCode('Potansiyometre', SENSOR_START),
    setupText: 'Pot A0’da, LED 9’da.',
    steps: [
      { text: '**Görev:** 10 okumanın ortalamasını al; `map` ile yüzdeye çevir; `Ort: … Yuzde: …` yazdır ve LED parlaklığını (`analogWrite(9, …)`) okumaya bağla.', code: true, check: (x) => has(x, /map\s*\(/) && has(x, /analogWrite\s*\(\s*9/) && lastNum(x, /Yuzde:\s*(\d+)/) != null && noError(x), solution: SENSOR_SOL, why: 'Ortalama → yüzde → PWM: sensör verisini işleme zinciri.' },
      { text: 'Potu **%25** civarına getir: `Yuzde` ≈ 25 olsun ve LED kısılsın.', check: (x) => {
        const y = lastNum(x, /Yuzde:\s*(\d+)/);
        const d = pin(x, 9)?.duty;
        return y != null && y >= 20 && y <= 30 && d != null && d > 0.15 && d < 0.35;
      }, why: 'Yüzde ve PWM doluluğu potla orantılı değişiyor.' },
      { kind: 'calc', text: '`map(300, 0, 1023, 0, 255)` kaç verir? (tam sayı)', unit: '', answer: 74, tol: 0.001, abs: 0.5, why: '300 × 255 / 1023 = 74,78 → tam sayı bölmesi 74.' },
    ],
    quiz: [
      { q: 'Ortalama almanın amacı?', options: ['Daha hızlı okumak', 'Gürültüyü azaltmak', 'Çözünürlüğü düşürmek', 'Pini korumak'], answer: 1, explain: 'Rastgele sapmalar birbirini götürür.' },
      { q: '`map(512, 0, 1023, 0, 100)`?', options: ['50', '51', '5', '100'], answer: 0, explain: '512 × 100 / 1023 = 50,05 → 50.' },
    ],
    summary: ['N okuma ortalaması gürültüyü azaltır.', 'Toplam için long.', 'map() aralık dönüştürür, tam sayı verir.', 'analogWrite ile sonucu çıkışa yansıt.'],
  },

  {
    id: 'l7-proje',
    level: 7,
    title: '7.11 Mini proje: histerezisli termostat',
    tagline: 'Öğrendiklerini birleştir',
    duration: '30 dk',
    parts: ['Arduino Uno', 'Potansiyometre (sıcaklık yerine)', 'LED (ısıtıcı yerine)'],
    goals: ['Okuma → karar → çıkış zincirini baştan sona kurmak', 'Histerezis ile titreşen anahtarlamayı önlemek'],
    theory: TH_PROJE,
    setup: () => withCode('Potansiyometre', TERMO_START),
    setupText: 'Pot (A0) sıcaklık sensörünü taklit ediyor (0…40 °C), LED (9) ısıtıcı.',
    steps: [
      { text: '**Görev 1:** Okumayı `map` ile 0…40 °C’ye çevir ve `Sicaklik: …` yazdır. (Pot ortadayken ≈ 20.)', code: true, check: (x) => {
        const t = lastNum(x, /Sicaklik:\s*(\d+)/);
        return has(x, /map\s*\(/) && t != null && t >= 18 && t <= 22 && noError(x);
      }, solution: TERMO_SOL, why: '511 × 40 / 1023 ≈ 20.' },
      { text: '**Görev 2:** Histerezisi ekle (20 altında AÇ, 22 üstünde KAPAT). Potu **%20**’ye çek: sıcaklık ≈ 8 °C, ısıtıcı (LED) yansın.', code: true, check: (x) => {
        const t = lastNum(x, /Sicaklik:\s*(\d+)/);
        return t != null && t < 20 && high(x, 9) && noError(x);
      }, solution: TERMO_SOL, why: 'Soğuk → ısıtıcı açık.' },
      { text: 'Potu **%52**’ye getir (≈ 20–21 °C, ölü bant içinde): ısıtıcı **açık kalmalı**.', check: (x) => {
        const t = lastNum(x, /Sicaklik:\s*(\d+)/);
        return t != null && t >= 20 && t <= 22 && high(x, 9) && noError(x);
      }, why: 'Ölü bantta önceki durum korunur — histerezis bu.' },
      { text: 'Potu **%80**’e getir (≈ 31 °C): ısıtıcı sönsün.', check: (x) => {
        const t = lastNum(x, /Sicaklik:\s*(\d+)/);
        return t != null && t > 22 && low(x, 9) && noError(x);
      }, why: 'Üst eşik aşıldı → kapandı. Şimdi potu 21’e indirirsen kapalı kalır.' },
    ],
    quiz: [
      { q: 'Histerezisin amacı?', options: ['Daha hızlı ısıtmak', 'Eşik çevresinde sürekli aç/kapa yapmayı önlemek', 'Enerjiyi artırmak', 'Sensörü kalibre etmek'], answer: 1, explain: 'Ölü bant titreşimi önler.' },
      { q: 'Isıtıcı kapalı, sıcaklık 21 °C (20–22 arası). Ne olur?', options: ['Açılır', 'Kapalı kalır', 'Yanıp söner'], answer: 1, explain: 'Ölü bantta durum değişmez.' },
    ],
    summary: ['Oku → dönüştür → karar ver → çıkış.', 'İki eşikli karar = histerezis.', 'Gerçek projelerin çoğu bu kalıbı kullanır.'],
    further: 'Isıtıcı durum değiştirdiğinde seri porta zaman damgasıyla (millis) yazdır; potu yavaşça oynatarak kaç kez anahtarlandığını histerezisli ve histerezissiz kodla karşılaştır.',
  },
];

void pot;
