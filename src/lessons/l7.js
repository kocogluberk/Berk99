// Seviye 7 — Arduino ile programlama (kodlama kursu)
// Her derste hazır bir devre + başlangıç kodu gelir; görevler seri çıktı ve pin durumlarıyla otomatik kontrol edilir.
import { preset, boards, serialHas, serialOf, pinOf, codeOf, noError, comps } from './kit.js';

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
    theory: [
      { h: 'Değişken nedir?' },
      { p: 'Değişken, bellekte **adı** ve **türü** olan bir kutudur. `int sayac = 0;` → “sayac adında, tam sayı tutan bir kutu aç, içine 0 koy”. Sonra `sayac = sayac + 1;` ile içindeki değeri değiştirebilirsin.' },
      { table: { head: ['Tür', 'Ne tutar?', 'Uno’da aralık'], rows: [['`int`', 'tam sayı', '−32 768 … 32 767 (2 bayt)'], ['`long`', 'büyük tam sayı', '±2,1 milyar (4 bayt)'], ['`unsigned long`', 'pozitif büyük sayı', '0 … 4,29 milyar — `millis()` bunu döndürür'], ['`float`', 'ondalıklı sayı', '≈ 6–7 anlamlı basamak'], ['`bool`', 'doğru/yanlış', '`true` / `false`'], ['`char`', 'tek karakter', `'A' (aslında 65 sayısı)`], ['`String`', 'metin', '"Merhaba"']] } },
      { h: 'Dikkat edilmesi gereken iki tuzak' },
      { list: ['**Taşma:** `int` en fazla 32 767 tutar. Bir fazlası en küçük değere “sarar”: 32 767 + 1 = −32 768. Büyük sayılar için `long` kullan.', '**Tam sayı bölmesi:** `7 / 2` sonucu **3**’tür (ondalık atılır). `7.0 / 2` ise 3,5 verir.'] },
      { code: 'int a = 7 / 2;        // 3\nfloat b = 7.0 / 2;    // 3.5\nint c = 7 % 2;        // 1  (kalan)' },
      { box: 'tip', text: 'Değişken adlarında Türkçe karakter kullanma (ş, ğ, ı…). `sicaklik`, `ledPin`, `butonDurumu` gibi anlamlı adlar seç.' },
    ],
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
    theory: [
      { h: 'Karar yapısı' },
      { code: 'if (kosul) {\n  // kosul doğruysa\n} else if (baskaKosul) {\n  // ilki yanlış, bu doğruysa\n} else {\n  // hiçbiri doğru değilse\n}' },
      { table: { head: ['İşleç', 'Anlamı'], rows: [['`==`', 'eşit mi? (tek `=` atamadır!)'], ['`!=`', 'eşit değil mi?'], ['`<  >  <=  >=`', 'küçük / büyük'], ['`&&`', 've (ikisi de doğru)'], ['`||`', 'veya (en az biri doğru)'], ['`!`', 'değil (tersi)']] } },
      { box: 'mistake', text: '`if (x = 5)` yazmak en sık hatadır: bu bir **atama**dır, x’i 5 yapar ve her zaman doğru sayılır. Karşılaştırma için `==` kullan.' },
      { p: 'Koşullar sırayla denenir; ilk doğru olan dal çalışır ve diğerleri atlanır. Bu yüzden `else if` sıralaması önemlidir.' },
    ],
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
    theory: [
      { h: 'for döngüsü' },
      { code: 'for (int i = 0; i < 5; i++) {\n  // 5 kez çalışır: i = 0, 1, 2, 3, 4\n}' },
      { list: ['**Başlangıç** `int i = 0` — bir kez çalışır.', '**Koşul** `i < 5` — her turdan önce denetlenir; yanlışsa döngü biter.', '**Artış** `i++` — her turun sonunda çalışır.'] },
      { h: 'while döngüsü' },
      { code: 'while (sicaklik < 30) {\n  // koşul doğru olduğu sürece\n}' },
      { p: 'Kaç kez döneceği önceden bilinmiyorsa `while` daha uygundur. `loop()` fonksiyonunun kendisi de sonsuz bir döngüdür.' },
      { box: 'mistake', text: 'Koşulu hiç yanlış olmayan bir `while` **sonsuz döngü**dür: program orada takılır, `loop()`’un geri kalanı hiç çalışmaz.' },
    ],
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
    theory: [
      { h: 'Fonksiyon anatomisi' },
      { code: 'int kare(int n) {     // dönüş türü, ad, parametreler\n  return n * n;        // sonucu geri ver\n}\n\nint s = kare(7);      // çağır: s = 49' },
      { list: ['**Dönüş türü:** fonksiyonun geri verdiği değerin türü; bir şey döndürmüyorsa `void`.', '**Parametreler:** fonksiyona dışarıdan verilen değerler; içeride değişken gibi kullanılır.', '**return:** sonucu döndürür ve fonksiyondan çıkar.'] },
      { h: 'Neden fonksiyon?' },
      { p: 'Aynı 3 satırı 10 yerde yazmak yerine bir kez yazıp 10 kez çağırırsın. Hata düzeltmek tek yerde olur, kod okunur hale gelir: `yak(13, 300)` ne yaptığını adıyla anlatır.' },
      { box: 'note', text: 'Fonksiyon içinde tanımlanan değişken **yereldir**: fonksiyon bitince yok olur. Dışarıda tanımlanan **global** değişkene her yerden erişilir.' },
    ],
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
    theory: [
      { code: 'int notlar[] = {70, 85, 90, 65, 100};\nnotlar[0]   // 70 — ilk eleman\nnotlar[4]   // 100 — son eleman (5 eleman: 0..4)' },
      { p: 'Dizi, aynı türden değerleri sırayla tutar. İndeks **0’dan** başlar; 5 elemanlı dizinin son indeksi 4’tür.' },
      { box: 'warn', text: 'Dizinin dışına (ör. `notlar[5]`) erişmek gerçek Arduino’da başka değişkenlerin belleğini bozar ve garip hatalara yol açar. Bu simülatör bunu yakalayıp hata verir.' },
      { p: 'Diziler döngülerle birlikte güçlenir: `for (int i = 0; i < 5; i++) toplam += notlar[i];`' },
    ],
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
    theory: [
      { code: 'String ad = "Devre";\nad += "3B";            // "Devre3B"\nad.length();           // 7\nad.toUpperCase();      // "DEVRE3B"\nad.indexOf("3");       // 5' },
      { h: 'Seri porttan okumak' },
      { code: 'if (Serial.available() > 0) {\n  String komut = Serial.readStringUntil(\'\\n\');\n  komut.trim();          // baştaki/sondaki boşluk ve \\r gider\n  if (komut == "ac") { ... }\n}' },
      { p: '`Serial.available()` alınmış ama henüz okunmamış bayt sayısını verir. Komutları satır sonuna (`\\n`) kadar okumak en kolay yöntemdir.' },
      { box: 'tip', text: 'Seri monitörün altındaki kutuya yazıp **Gönder**’e bas. Satır sonu ayarı “\\n” olmalı.' },
    ],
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
    theory: [
      { h: 'delay() programı dondurur' },
      { p: '`delay(500)` sırasında işlemci hiçbir şey yapmaz: buton okunmaz, seri komut işlenmez, diğer LED bekler. İki LED’i farklı hızlarda yakıp söndürmek bu yüzden zordur.' },
      { h: 'Çözüm: “Saate bak, vakti geldiyse yap”' },
      { code: 'unsigned long onceki = 0;\n\nvoid loop() {\n  if (millis() - onceki >= 500) {   // 500 ms geçti mi?\n    onceki = millis();\n    // işi yap (LED’i çevir)\n  }\n  // burası hiç beklemeden çalışmaya devam eder\n}' },
      { p: '`millis()` kart açıldığından beri geçen milisaniyeyi verir. Her iş kendi “son çalıştığı an”ını tutar; loop saniyede binlerce kez döner ve sırası gelen iş çalışır.' },
      { box: 'tip', text: '`millis() - onceki >= aralik` biçimi, millis 49 günde bir sıfıra döndüğünde (taşma) bile doğru çalışır.' },
    ],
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
    theory: [
      { h: 'Durum mu, olay mı?' },
      { p: 'Butona bir kez basıp yarım saniye tutsan bile `loop()` o sürede binlerce kez döner ve `digitalRead(2) == LOW` binlerce kez doğru olur. Biz **basıldığı anı** (HIGH → LOW geçişi, yani düşen kenarı) yakalamak isteriz.' },
      { code: 'int durum = digitalRead(2);\nif (durum == LOW && onceki == HIGH) {\n  // yeni basış!\n}\nonceki = durum;' },
      { h: 'Sıçrama (bounce)' },
      { p: 'Gerçek kontaklar basılırken birkaç ms boyunca açılıp kapanır. Çözüm: değişimden sonra durum **50 ms** boyunca sabit kalırsa kabul et.' },
    ],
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
    theory: [
      { h: 'Durum makinesi' },
      { p: 'Bir trafik ışığı her an belli bir **durum**dadır (KIRMIZI, YEŞİL, SARI) ve belli koşullarda bir sonrakine **geçer**. Programı “şu durumdayım, ne yapmalıyım, ne zaman geçmeliyim?” sorularıyla yazmak karmaşık projeleri bile düzenli tutar.' },
      { code: 'enum Durum { KIRMIZI, YESIL, SARI };\nDurum durum = KIRMIZI;\n\nswitch (durum) {\n  case KIRMIZI:\n    // ışıkları ayarla, süre dolduysa durum = YESIL;\n    break;\n  case YESIL: ...\n}' },
      { box: 'mistake', text: '`case` sonunda `break;` unutulursa program bir sonraki case’e “düşer” ve onu da çalıştırır.' },
      { p: '`enum` sayılara ad verir (KIRMIZI = 0, YESIL = 1, SARI = 2). Kod okunur, yanlış sayı yazma riski ortadan kalkar.' },
    ],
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
    theory: [
      { p: 'Gerçek sensörler gürültülüdür: aynı ortamda art arda okumalar birkaç basamak oynar. **N okumanın ortalaması** gürültüyü yaklaşık √N kat azaltır.' },
      { code: 'long toplam = 0;\nfor (int i = 0; i < 10; i++) toplam += analogRead(A0);\nint ort = toplam / 10;\nint yuzde = map(ort, 0, 1023, 0, 100);' },
      { box: 'tip', text: 'Toplamı `long` tut: 64 tane 1023’ün toplamı bile int sınırını (32 767) aşar.' },
      { p: '`map(x, a1, b1, a2, b2)` x’i [a1, b1] aralığından [a2, b2] aralığına doğrusal olarak taşır. Sonuç tam sayıdır.' },
    ],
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
    theory: [
      { h: 'Termostat nasıl çalışır?' },
      { p: 'Sıcaklık 20 °C’nin altına inince ısıtıcı açılır. Ama “20’nin üstünde kapat” dersek sıcaklık 19,9 ↔ 20,1 arasında gidip geldikçe ısıtıcı saniyede onlarca kez açılıp kapanır (röle aşınır!).' },
      { h: 'Histerezis' },
      { p: 'Çözüm iki eşik kullanmaktır: **20 °C altında AÇ, 22 °C üstünde KAPAT**; arada önceki durumu koru. Bu “ölü bant” buzdolaplarından kombilere her termostatta vardır.' },
      { code: 'if (sicaklik < 20) isitici = true;\nelse if (sicaklik > 22) isitici = false;\n// 20..22 arasında hiçbir şey yapma' },
    ],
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
