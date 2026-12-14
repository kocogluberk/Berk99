// src/qbank/q7.js — Seviye 7: Arduino ile programlama (soru bankası)
// Bütün sayılar aşağıdaki küçük "Arduino benzetimi" fonksiyonlarıyla hesaplanır; metin ile cevap çelişmez.
import { plot } from '../lessons/kit.js';

const fmt = (x, d = 2) => x.toFixed(d).replace('.', ',');
/** Binlik ayraçlı tam sayı (32 767) */
const th = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
/** Seri porta float yazımı (Arduino: nokta, 2 ondalık) */
const fl = (x) => x.toFixed(2);
const escH = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
/** Soru metni içinde çok satırlı kod */
const C = (src) => `<pre class="ls-code">${escH(src.trim())}</pre>`;

// ---------------------------------------------------------------- Arduino (Uno) aritmetiği
const INT_MAX = 2 ** 15 - 1;
const U16 = 2 ** 16;
const U32 = 2 ** 32;
const wrap16 = (v) => ((((v + 32768) % U16) + U16) % U16) - 32768;
const wrapU16 = (v) => ((v % U16) + U16) % U16;
const wrapU32 = (v) => ((v % U32) + U32) % U32;
const idiv = (a, b) => Math.trunc(a / b);
/** Arduino map(): (x − a1)·(b2 − a2) / (b1 − a1) tam sayı bölmesi (sıfıra doğru keser), sonra + a2 */
const amap = (x, a, b, c, d) => Math.trunc(((x - a) * (d - c)) / (b - a)) + c;
const constrain = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
const volt = (r) => (r * 5) / 1023;
const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);

// ================================================================= 7.1 Değişkenler
const D_A = 23;
const D_B = 4;
const D_X0 = 30000;
const D_ADD = 5000;
const D_SN = 60;
const D_ADIM = 0.25; // s
const D_INT_S = (INT_MAX + 1) * D_ADIM;
const D_LONG_S = 2 ** 31 * D_ADIM;
const D_YIL = 365.25 * 86400;
const D_BAYT = { float: 4, long: 4, 'unsigned long': 4, bool: 1, char: 1 };
const D_BAYT_TOP = Object.values(D_BAYT).reduce((a, b) => a + b, 0);
const D_CH = 'A'.charCodeAt(0) + 2;

const DEGISKEN = {
  id: 'l7-degisken',
  intro: [
    { h: 'Değişken: ad + tür + değer' },
    { p: 'Değişken, bellekte **adı** ve **türü** olan bir kutudur. `int sayac = 0;` satırı “tam sayı tutan, adı sayac olan bir kutu aç, içine 0 koy” demektir. Buradaki `=` matematikteki eşitlik değil **atama**dır: önce sağ taraf hesaplanır, sonuç soldaki kutuya yazılır. Bu yüzden `sayac = sayac + 1;` “kutudaki değeri al, 1 ekle, geri koy” anlamına gelir.' },
    { table: { head: ['Tür', 'Uno’da boyut', 'Aralık / not'], rows: [['`bool`', '1 bayt', '`true` / `false` (1 / 0)'], ['`char`', '1 bayt', "tek karakter; 'A' aslında 65 sayısıdır"], ['`int`', '2 bayt', '−32 768 … 32 767'], ['`unsigned int`', '2 bayt', '0 … 65 535'], ['`long`', '4 bayt', '−2 147 483 648 … 2 147 483 647'], ['`unsigned long`', '4 bayt', '0 … 4 294 967 295 (`millis()` bu türdedir)'], ['`float`', '4 bayt', 'ondalıklı; ≈ 6–7 anlamlı basamak']] } },
    { formula: 'farklı değer sayısı = 2ⁿ;  işaretli en büyük = 2ⁿ⁻¹ − 1;  işaretsiz en büyük = 2ⁿ − 1', where: 'n: bit sayısı (1 bayt = 8 bit). `int` için n = 16: 2¹⁵ − 1 = 32 767. `unsigned int` için 2¹⁶ − 1 = 65 535.' },
    { h: 'İki tuzak: taşma ve tam sayı bölmesi' },
    { list: ['**Taşma (overflow):** sığmayan sonuç 2ⁿ’lik bir çember üzerinde sarar. `int` için 32 767 + 1 = −32 768; `unsigned int` için 0 − 1 = 65 535. Program hata vermez, sessizce yanlış sayı üretir.', '**Tam sayı bölmesi:** iki tam sayının bölümünde ondalık **atılır**: `17 / 5` = 3. Kalan `%` ile bulunur: `17 % 5` = 2. Bölme türünü sonucun yazılacağı kutu değil, **bölünen sayılar** belirler: `float c = 7 / 2;` yine 3 (3.00) verir; `7 / 2.0` ise 3.5.', 'Büyük çarpımlarda sabitin sonuna `L` koy (`saniye * 1000L`): çarpma 32 bitle yapılır.'] },
    { h: 'Global, yerel ve const' },
    { p: 'Fonksiyonların **dışında** tanımlanan değişken globaldir: program boyunca yaşar, `loop()` turları arasında değerini korur. Fonksiyonun **içinde** tanımlanan yereldir: fonksiyon her çalıştığında yeniden oluşur, bitince yok olur. Hiç değişmeyecek sayılar `const` ile sabitlenir: `const int LED = 13;`.' },
    { box: 'mistake', text: '`float oran = 1 / 3;` yazıp 0,33 beklemek: sağ taraf iki tam sayıdır, sonuç 0 olur ve `0.00` yazılır. Doğrusu `1.0 / 3`. İkinci klasik hata: `int` ile milisaniye tutmak; 32 767 ms ≈ 33 s sonra taşar.' },
    { box: 'note', text: 'Bu dersteki boyutlar Arduino Uno (8 bit AVR) içindir. ESP32 gibi 32 bitlik kartlarda `int` 4 bayttır.' },
  ],
  questions: [
    {
      kind: 'kavram',
      diff: 1,
      q: 'Bir değişken tanımının üç parçası nedir? `sayac = sayac + 1;` satırı matematikte saçmayken programda neden anlamlıdır?',
      hint: '`=` işaretinin programdaki görevini düşün.',
      solution: ['Tanımın parçaları: **tür** (kutunun boyu ve ne tuttuğu, ör. `int`), **ad** (programcının seçtiği isim, ör. `sayac`) ve isteğe bağlı **ilk değer** (ör. `= 0`).', 'Programda `=` eşitlik değil **atama**dır: önce sağ taraf hesaplanır (`sayac + 1`), sonra sonuç soldaki kutuya yazılır.', 'Yani satır “kutudaki değeri oku, 1 ekle, sonucu aynı kutuya geri koy” demektir; her çalıştığında sayaç bir artar.', 'Değerlendirmede beklenen noktalar: tür/ad/değer üçlüsü; `=` atama, `==` karşılaştırma; sağ tarafın önce hesaplandığı.'],
      answer: 'Tür + ad + (ilk) değer. `=` atamadır: sağ taraf hesaplanır, sonuç sola yazılır; satır sayacı 1 artırır.',
    },
    {
      kind: 'hesap',
      diff: 1,
      q: `\`int a = ${D_A} / ${D_B};\` ve \`int b = ${D_A} % ${D_B};\` satırlarından sonra a ve b kaçtır?`,
      given: [`bölünen = ${D_A}`, `bölen = ${D_B}`, 'iki taraf da tam sayı'],
      hint: 'Tam sayı bölmesinde ondalık atılır; `%` kalanı verir.',
      solution: [`${D_A} / ${D_B} = ${fmt(D_A / D_B, 2)} olurdu; iki taraf da tam sayı olduğundan ondalık atılır: a = **${idiv(D_A, D_B)}**.`, `Kalan: ${D_A} = ${D_B} × ${idiv(D_A, D_B)} + ${D_A % D_B} → b = **${D_A % D_B}**.`, `Sağlama: ${D_B} × ${idiv(D_A, D_B)} + ${D_A % D_B} = ${D_B * idiv(D_A, D_B) + (D_A % D_B)} ✔.`],
      answer: `a = ${idiv(D_A, D_B)}, b = ${D_A % D_B}`,
      verify: [[D_B * idiv(D_A, D_B) + (D_A % D_B), D_A, 0], [idiv(D_A, D_B), Math.floor(D_A / D_B), 0]],
    },
    {
      kind: 'hesap',
      diff: 1,
      q: '2 baytlık `unsigned int` ve 4 baytlık `long` türlerinin tutabileceği **en büyük** değerleri bit sayısından hesapla.',
      given: ['unsigned int: 16 bit, işaretsiz', 'long: 32 bit, işaretli'],
      hint: 'İşaretsizde bütün bitler büyüklük içindir; işaretlide bir bit işarete gider.',
      solution: [`unsigned int: 16 bitin hepsi büyüklük için → en büyük 2¹⁶ − 1 = **${th(U16 - 1)}**.`, `long: 32 bitin biri işaret için → en büyük 2³¹ − 1 = **${th(2 ** 31 - 1)}** (≈ 2,1 milyar).`, `Karşılaştırma: aynı 16 bitle işaretli \`int\` yalnızca ${th(INT_MAX)}’e kadar çıkar; yarı aralık negatif sayılara ayrılmıştır.`],
      answer: `unsigned int: ${th(U16 - 1)}; long: ${th(2 ** 31 - 1)}`,
      verify: [[U16 - 1, 65535, 0], [2 ** 31 - 1, 2147483647, 0]],
    },
    {
      kind: 'kod',
      diff: 2,
      q: `Aşağıdaki program seri porta dört satır yazar. Her satırı sırayla bul ve nedenini açıkla.${C(`void setup() {
  Serial.begin(9600);
  int a = 7;
  int b = 2;
  float c = a / b;
  float d = a / 2.0;
  Serial.println(a / b);
  Serial.println(a % b);
  Serial.println(c);
  Serial.println(d);
}
void loop() {}`)}`,
      hint: 'Bölmenin türünü, sonucun konduğu kutu değil bölünen sayılar belirler.',
      solution: [`\`a / b\`: iki \`int\` → tam sayı bölmesi, 3,5’in ondalığı atılır: **${idiv(7, 2)}**.`, `\`a % b\`: 7 = 2 × 3 + 1 → **${7 % 2}**.`, `\`float c = a / b;\`: sağ taraf önce tam sayı olarak 3 bulunur, sonra float kutusuna konur. Float iki ondalıkla yazılır: **${fl(idiv(7, 2))}**.`, `\`a / 2.0\`: bölen ondalıklı olduğundan bölme ondalıklı yapılır: **${fl(7 / 2)}**.`],
      answer: `${idiv(7, 2)}, ${7 % 2}, ${fl(idiv(7, 2))}, ${fl(7 / 2)}`,
      verify: [[idiv(7, 2), 3, 0], [7 / 2, 3.5, 0]],
    },
    {
      kind: 'hesap',
      diff: 2,
      q: `\`int x = ${D_X0}; x = x + ${D_ADD};\` satırlarından sonra Uno’da x kaç olur?`,
      given: [`x = ${th(D_X0)}`, `eklenen = ${th(D_ADD)}`, 'int: 16 bit işaretli'],
      hint: 'Gerçek toplam aralığa sığıyor mu? Sığmıyorsa 65 536 çıkar.',
      solution: [`Gerçek toplam: ${th(D_X0)} + ${th(D_ADD)} = ${th(D_X0 + D_ADD)}.`, `\`int\` en çok ${th(INT_MAX)} tutar; sonuç sığmaz ve 65 536’lık çember üzerinde sarar.`, `${th(D_X0 + D_ADD)} − 65 536 = **${wrap16(D_X0 + D_ADD)}**.`, 'Düzeltme: değişkeni `long` yapmak.'],
      answer: `x = ${wrap16(D_X0 + D_ADD)} (taşma)`,
      verify: [[wrap16(D_X0 + D_ADD), D_X0 + D_ADD - 65536, 0]],
    },
    {
      kind: 'kod',
      diff: 2,
      q: `Program 1 dakikayı milisaniyeye çevirip yazdırmak istiyor ama Uno’da beklenmeyen bir sayı çıkıyor. Ne yazar, neden, nasıl düzeltirsin?${C(`void setup() {
  Serial.begin(9600);
  int saniye = ${D_SN};
  int ms = saniye * 1000;
  Serial.println(ms);
}
void loop() {}`)}`,
      hint: 'Beklenen sonucu int sınırıyla karşılaştır.',
      solution: [`Beklenen: ${D_SN} × 1000 = ${th(D_SN * 1000)}. \`int\` sınırı ${th(INT_MAX)}; sığmaz.`, `Sarma: ${th(D_SN * 1000)} − 65 536 = **${wrap16(D_SN * 1000)}**. Seri portta bu görünür.`, 'Yalnızca kutuyu `long ms` yapmak yetmez: `saniye * 1000` iki `int`in çarpımıdır ve kutuya gelmeden taşar.', 'Düzeltme: `long ms = saniye * 1000L;` (ya da süre için `unsigned long`). `1000L` çarpmayı 32 bitle yaptırır.'],
      answer: `${wrap16(D_SN * 1000)} yazar; düzeltme \`long ms = saniye * 1000L;\` → ${D_SN * 1000}.`,
      verify: [[wrap16(D_SN * 1000), -5536, 0]],
    },
    {
      kind: 'hesap',
      diff: 2,
      q: `\`int sayac\` her ${fmt(D_ADIM, 2)} saniyede 1 artıyor ve 0’dan başlıyor. Kaç saat sonra taşar? Aynı sayaç \`long\` olsaydı kaç yıl sürerdi?`,
      given: [`artış aralığı = ${fmt(D_ADIM, 2)} s`, `int: en büyük ${th(INT_MAX)}`, `long: en büyük 2³¹ − 1`],
      hint: 'Taşma, en büyük değerden bir fazlasına ulaşıldığı artışta olur.',
      solution: [`int: 0’dan ${th(INT_MAX)}’e çıkmak ${th(INT_MAX)} artış ister; bir sonraki (${th(INT_MAX + 1)}. artış) taşırır.`, `Süre: ${th(INT_MAX + 1)} × ${fmt(D_ADIM, 2)} s = ${th(D_INT_S)} s = ${fmt(D_INT_S / 3600, 2)} saat.`, `long: 2³¹ × ${fmt(D_ADIM, 2)} s = ${th(D_LONG_S)} s.`, `Yıla çevir: ${th(D_LONG_S)} / (365,25 × 86 400) ≈ **${fmt(D_LONG_S / D_YIL, 1)} yıl**.`],
      answer: `int ≈ ${fmt(D_INT_S / 3600, 2)} saatte taşar; long ≈ ${fmt(D_LONG_S / D_YIL, 1)} yıl dayanır.`,
      verify: [[D_INT_S / 3600, 32768 / 4 / 3600, 0.001], [D_LONG_S / D_YIL, 17.01, 0.01]],
    },
    {
      kind: 'kavram',
      diff: 2,
      q: 'Global ve yerel değişkenin farkını açıkla. Derste sayaç `loop()` içinde `int sayac = 0;` diye tanımlansaydı seri monitörde ne görürdün? `const` ne işe yarar?',
      solution: ['**Global** değişken bütün fonksiyonların dışında tanımlanır; kart açık kaldıkça yaşar, her fonksiyon onu görür ve `loop()` turları arasında değerini korur.', '**Yerel** değişken bir fonksiyonun içinde tanımlanır; fonksiyon her çağrıldığında yeniden oluşur ve bitince yok olur.', '`loop()` içinde `int sayac = 0;` yazılırsa her tur yeni bir sayaç 0 olarak doğar, 1 artar ve tur bitince silinir: ekranda hep **1** görülür.', '`const` değeri sabitler (`const int LED = 13;`); yanlışlıkla değiştirmeye kalkarsan derleyici hata verir. Kod da okunur olur: 13 yerine `LED` yazılır.'],
      answer: 'Global kalıcıdır, yerel her çağrıda yeniden doğar; yerel sayaçla hep 1 görülür. `const` değiştirilemeyen, adlandırılmış sabittir.',
    },
    {
      kind: 'kod',
      diff: 3,
      q: `Bu program üç satır yazar. Her birini bul.${C(`void setup() {
  Serial.begin(9600);
  char c = 'A';
  c = c + 2;
  Serial.println(c);
  int k = c;
  Serial.println(k);
  bool b = 5;
  Serial.println(b);
}
void loop() {}`)}`,
      hint: 'Karakterler aslında sayıdır; bool sıfır olmayan her sayıyı doğru kabul eder.',
      solution: [`\`'A'\` bellekte 65 sayısıdır. 65 + 2 = ${D_CH}; \`char\` olarak yazdırılınca karakter görünür: **${String.fromCharCode(D_CH)}**.`, `\`int k = c;\` aynı sayıyı tam sayı kutusuna kopyalar; \`int\` sayı olarak yazılır: **${D_CH}**.`, '`bool b = 5;`: sıfır olmayan her değer `true` olur ve `true` 1 olarak saklanır. Ekrana **1** yazılır.', 'Ders: tür, aynı bitlerin **nasıl yorumlanıp yazdırılacağını** da belirler.'],
      answer: `${String.fromCharCode(D_CH)}, ${D_CH}, 1`,
      verify: [[D_CH, 67, 0]],
    },
    {
      kind: 'tasarim',
      diff: 3,
      q: 'Bir hava istasyonu programı için şu bilgilerin her birine uygun türü seç ve gerekçelendir: (a) oda sıcaklığı (ör. 23,5 °C), (b) gün boyunca sayılan rüzgâr pervanesi turu (100 000’i geçebilir), (c) son ölçümün `millis()` zamanı, (d) alarm açık mı?, (e) menüde seçilen harf. Seçtiğin türler toplam kaç bayt tutar?',
      hint: 'Ondalık mı, büyüklük ne kadar, negatif olabilir mi?',
      solution: ['(a) `float`: ondalık değer gerekiyor; `int` 23,5’i 23’e keser. (4 bayt)', '(b) `long` ya da `unsigned long`: 100 000 değeri `int` (32 767) ve `unsigned int` (65 535) sınırını aşar. (4 bayt)', '(c) `unsigned long`: `millis()` bu türü döndürür; başka tür taşar ya da yanlış çıkarır. (4 bayt)', '(d) `bool`: yalnızca doğru/yanlış. (1 bayt)  (e) `char`: tek karakter. (1 bayt)', `Toplam: ${Object.values(D_BAYT).join(' + ')} = **${D_BAYT_TOP} bayt**. Uno’nun 2048 baytlık SRAM’i için önemsiz, ama büyük dizilerde tür seçimi belleği doğrudan belirler.`, 'Değerlendirme: her seçimde “ondalık mı / aralık / işaret” gerekçesi; (b)’de taşma riskinin fark edilmesi.'],
      answer: `float, (unsigned) long, unsigned long, bool, char — toplam ${D_BAYT_TOP} bayt.`,
      verify: [[D_BAYT_TOP, 14, 0]],
    },
    {
      kind: 'hesap',
      diff: 3,
      q: '`unsigned int u = 0; u = u - 1;` ve `unsigned int v = 65535; v = v + 1;` sonrası u ve v kaçtır? Bunun `int` taşmasından farkı nedir?',
      given: ['unsigned int: 16 bit, 0 … 65 535'],
      solution: [`u: 0 − 1 = −1 aralıkta yok; 65 536 eklenerek sarar: u = **${wrapU16(-1)}**.`, `v: 65 535 + 1 = 65 536; 65 536 çıkarılarak sarar: v = **${wrapU16(65536)}**.`, 'İşaretsiz türde çember 0 ile 65 535 arasındadır; işaretli `int`te ise −32 768 ile 32 767 arasında. İkisinde de taşma sessizdir.', 'Bu sarma ileride `millis()` farklarında işimize yarayacak: işaretsiz çıkarma, sayaç sıfıra dönse bile doğru farkı verir.'],
      answer: `u = ${wrapU16(-1)}, v = ${wrapU16(65536)}`,
      verify: [[wrapU16(-1), U16 - 1, 0], [wrapU16(65536), 0, 0]],
    },
  ],
};

// ================================================================= 7.2 Koşullar
const K_ESIK = 512;
const K_VOLT = 3;
const K_ESIK_V = Math.ceil((K_VOLT * 1023) / 5);
const K_PEN = [400, 600];
const kDal = (d) => (d < 300 ? 'DUSUK' : d < 700 ? 'ORTA' : 'YUKSEK');
const K_DEG = [299, 300, 699, 700, 1023];
const K_A = 3;
const K_B = 8;
const K_X = 5;

const KOSUL = {
  id: 'l7-kosul',
  intro: [
    { h: 'Karar yapısı' },
    { p: '`if (koşul) { … } else if (başka) { … } else { … }` yapısında koşullar **yukarıdan aşağı** sırayla sorulur; ilk doğru olan dal çalışır, kalanlar atlanır. `else if` ve `else` isteğe bağlıdır. Bu yüzden zincirdeki her soru, öncekilerin elediği değerleri devralır: `deger < 300` yanlış çıktıktan sonra sorulan `deger < 700`, yalnızca 300…699 aralığını yakalar.' },
    { p: 'Arduino’nun dili doğru/yanlışı sayıyla tutar: **0 yanlış**, sıfır olmayan her sayı **doğru**dur. Karşılaştırmanın sonucu 1 ya da 0’dır; `Serial.println(3 > 2);` 1 yazar.' },
    { table: { head: ['İşleç', 'Anlamı', 'Örnek (x = 15)'], rows: [['`==`', 'eşit mi?', '`x == 15` → 1'], ['`!=`', 'eşit değil mi?', '`x != 15` → 0'], ['`<  >  <=  >=`', 'küçük / büyük', '`x >= 15` → 1'], ['`&&`', 've: ikisi de doğru', '`x > 10 && x < 20` → 1'], ['`||`', 'veya: en az biri doğru', '`x < 0 || x > 12` → 1'], ['`!`', 'değil: tersine çevirir', '`!(x > 10)` → 0']] } },
    { formula: 'V ≈ okuma × 5 / 1023   ⇔   okuma ≈ V × 1023 / 5', where: 'analogRead 0…5 V’u 0…1023’e çevirir. Bir eşiği volt olarak düşünmek için bu dönüşüm kullanılır: `deger > 512` ≈ 2,5 V’un üstü demektir.' },
    { h: 'Eşik ve aralık' },
    { p: 'Karşılaştırılan sayıya **eşik** denir; eşiğin tam kendisinde `<` ile `<=` farklı sonuç verir. Bir aralık iki koşulun **birlikte** sağlanmasıdır: `x >= 400 && x <= 600`. Matematikteki gibi `400 <= x <= 600` yazmak çalışmaz: önce `400 <= x` hesaplanır (0 ya da 1), sonra bu 0/1 değeri 600 ile karşılaştırılır ve sonuç hep doğru çıkar.' },
    { box: 'mistake', text: '`if (x = 5)` bir **atama**dır: x’i 5 yapar ve her zaman doğru sayılır. Karşılaştırma `==` ile yazılır. İkinci sinsi hata `if (deger > 512);`: satır sonundaki noktalı virgül boş komuttur; alttaki blok koşula bakılmadan her zaman çalışır.' },
    { box: 'tip', text: 'Bir eşiği test ederken üç değer dene: eşiğin bir altı, kendisi ve bir üstü (ör. 511, 512, 513). Hataların çoğu tam sınırda çıkar.' },
  ],
  questions: [
    {
      kind: 'kavram',
      diff: 1,
      q: '`==` ile `=` arasındaki fark nedir? `int y = 4; if (y = 0) { … } else { … }` yazıldığında hangi dal çalışır ve y kaç olur?',
      solution: ['`==` iki değeri **karşılaştırır**, sonuç 1 (doğru) ya da 0 (yanlış) olur; değişkeni değiştirmez.', '`=` **atamadır**: sağdaki değeri soldaki değişkene yazar. İfadenin değeri, atanan değerdir.', '`if (y = 0)`: y’ye 0 yazılır, ifadenin değeri 0 = yanlış → **else** dalı çalışır.', 'Sonuçta y artık **0**’dır; programcı hem yanlış dalı görür hem değişkeni bozmuş olur. Doğrusu `if (y == 0)`.'],
      answer: 'else dalı çalışır ve y = 0 olur; karşılaştırma için `==` gerekir.',
    },
    {
      kind: 'hesap',
      diff: 1,
      q: `\`if (deger > ${K_ESIK})\` koşulu, A0 pinindeki gerilim yaklaşık kaç voltun üstünde doğru olur?`,
      given: ['analogRead: 0…5 V → 0…1023', `eşik = ${K_ESIK}`],
      solution: ['Dönüşüm: V ≈ okuma × 5 / 1023.', `Koşulu sağlayan en küçük okuma ${K_ESIK + 1}; eşiğin kendisi ${K_ESIK} → ${K_ESIK} × 5 / 1023 = ${fmt(volt(K_ESIK), 3)} V.`, `Yani gerilim yaklaşık **${fmt(volt(K_ESIK), 2)} V**’un (beslemenin yarısının) üstüne çıkınca koşul doğru olur.`],
      answer: `≈ ${fmt(volt(K_ESIK), 2)} V`,
      verify: [[volt(K_ESIK), 2.5, 0.01]],
    },
    {
      kind: 'kod',
      diff: 1,
      q: `Aşağıdaki zincir okuma sırasıyla ${K_DEG.join(', ')} olduğunda her seferinde ne yazar?${C(`if (deger < 300) {
  Serial.println("DUSUK");
} else if (deger < 700) {
  Serial.println("ORTA");
} else {
  Serial.println("YUKSEK");
}`)}`,
      hint: 'Eşiğin tam kendisi `<` koşulunu sağlamaz.',
      solution: [`299: \`299 < 300\` doğru → **${kDal(299)}**.`, `300: ilk soru yanlış (300 kendisinden küçük değil), \`300 < 700\` doğru → **${kDal(300)}**.`, `699 → **${kDal(699)}**; 700: iki soru da yanlış → else: **${kDal(700)}**.`, `1023 → **${kDal(1023)}**. Eşiğin kendisi (300, 700) her zaman üst dala düşer.`],
      answer: K_DEG.map(kDal).join(', '),
    },
    {
      kind: 'hesap',
      diff: 2,
      q: `Bir LED, A0’daki gerilim **${K_VOLT} V ya da üstü** olunca yanmalı. Koşul \`if (deger >= ?)\` biçiminde yazılırsa eşik sayısı kaç olmalıdır?`,
      given: [`istenen eşik = ${K_VOLT} V`, 'okuma ≈ V × 1023 / 5'],
      solution: [`${K_VOLT} × 1023 / 5 = ${fmt((K_VOLT * 1023) / 5, 1)}. Okuma tam sayı olduğu için ${fmt((K_VOLT * 1023) / 5, 1)} okunamaz.`, `${K_ESIK_V - 1} → ${fmt(volt(K_ESIK_V - 1), 3)} V (${K_VOLT} V’un altında); ${K_ESIK_V} → ${fmt(volt(K_ESIK_V), 3)} V (üstünde).`, `Demek ki koşul \`deger >= ${K_ESIK_V}\` (ya da eşdeğeri \`deger > ${K_ESIK_V - 1}\`) olmalı.`],
      answer: `\`deger >= ${K_ESIK_V}\``,
      verify: [[volt(K_ESIK_V), K_VOLT, 0.01], [K_ESIK_V, 614, 0]],
    },
    {
      kind: 'kod',
      diff: 2,
      q: `a = ${K_A}, b = ${K_B} iken bu dört satır ne yazar?${C(`Serial.println(a > 2 && b < 5);
Serial.println(a > 2 || b < 5);
Serial.println(!(a == 3));
Serial.println(a != b);`)}`,
      solution: [`\`a > 2\` doğru (1), \`b < 5\` yanlış (0). \`&&\` ikisini de ister → **${+(K_A > 2 && K_B < 5)}**.`, `\`||\` en az birini ister → **${+(K_A > 2 || K_B < 5)}**.`, `\`a == 3\` doğru, \`!\` tersine çevirir → **${+!(K_A === 3)}**.`, `${K_A} ile ${K_B} farklı → \`!=\` doğru → **${+(K_A !== K_B)}**.`],
      answer: [+(K_A > 2 && K_B < 5), +(K_A > 2 || K_B < 5), +!(K_A === 3), +(K_A !== K_B)].join(', '),
    },
    {
      kind: 'kod',
      diff: 2,
      q: `Bu parça LED’i yalnız okuma 512’nin üstündeyken yakmak istiyor ama LED hep yanıyor. Hatayı bul ve düzelt.${C(`int deger = analogRead(A0);
digitalWrite(9, LOW);
if (deger > 512);
{
  digitalWrite(9, HIGH);
}`)}`,
      hint: 'İlk satır sonuna bak.',
      solution: ['`if (deger > 512);` satırının sonundaki `;` boş bir komuttur. Koşul yalnızca bu boş komutu kapsar.', 'Alttaki `{ … }` bloğu artık `if`e bağlı değildir; her turda koşulsuz çalışır ve LED’i yakar.', 'Düzeltme: noktalı virgülü sil → `if (deger > 512) { digitalWrite(9, HIGH); }`.', 'İstenirse daha açık hali: `if (deger > 512) digitalWrite(9, HIGH); else digitalWrite(9, LOW);`.'],
      answer: '`if (...)` sonundaki `;` blokları koşuldan koparıyor; silinmeli.',
    },
    {
      kind: 'kavram',
      diff: 2,
      q: 'Bir öğrenci üç seviye için önce `if (deger > 300)`, sonra `else if (deger > 700)` yazıyor. Neden 700’ün üstündeki değerler hiç ikinci dala ulaşmaz? Zinciri nasıl sıralamalı?',
      solution: ['Zincirde **ilk doğru koşul** kazanır; sonraki koşullara hiç bakılmaz.', '700’den büyük her sayı aynı zamanda 300’den de büyüktür; bu yüzden ilk koşul doğru olur ve ikinci dal ölü kod olur.', 'Kural: geniş koşulu sona bırak, dar olanı öne al. Ya büyükten küçüğe (`> 700`, sonra `> 300`) ya da küçükten büyüğe (`< 300`, sonra `< 700`) sırala.', 'Doğru sıralanmış zincirde ikinci koşulun alt sınırı ayrıca yazılmaz; önceki sorular onu zaten eler.'],
      answer: 'İlk doğru dal kazandığı için geniş koşul dar olanı yutar; dar koşulu öne almak gerekir.',
    },
    {
      kind: 'kod',
      diff: 2,
      q: `x = ${K_X} iken \`if (10 < x < 20) Serial.println("ARADA"); else Serial.println("DISARDA");\` ne yazar? Neden? Doğru yazımı ver.`,
      solution: [`İfade soldan sağa hesaplanır: önce \`10 < ${K_X}\` → ${+(10 < K_X)}.`, `Sonra \`${+(10 < K_X)} < 20\` → ${+(+(10 < K_X) < 20)} (doğru).`, '0 da 1 de 20’den küçük olduğundan x ne olursa olsun sonuç doğrudur: **ARADA** yazılır.', 'Doğrusu: `if (x > 10 && x < 20)`.'],
      answer: 'ARADA (yanlış olarak); doğru koşul `x > 10 && x < 20`.',
    },
    {
      kind: 'hesap',
      diff: 2,
      q: `\`if (deger >= ${K_PEN[0]} && deger <= ${K_PEN[1]})\` penceresi hangi gerilim aralığına karşılık gelir ve kaç farklı okuma değeri bu pencerenin içindedir?`,
      given: [`alt = ${K_PEN[0]}`, `üst = ${K_PEN[1]}`, 'V ≈ okuma × 5 / 1023'],
      solution: [`Alt sınır: ${K_PEN[0]} × 5 / 1023 = ${fmt(volt(K_PEN[0]), 3)} V.`, `Üst sınır: ${K_PEN[1]} × 5 / 1023 = ${fmt(volt(K_PEN[1]), 3)} V.`, `İki sınır da dahil olduğundan değer sayısı ${K_PEN[1]} − ${K_PEN[0]} + 1 = **${K_PEN[1] - K_PEN[0] + 1}**.`],
      answer: `≈ ${fmt(volt(K_PEN[0]), 2)} V … ${fmt(volt(K_PEN[1]), 2)} V; ${K_PEN[1] - K_PEN[0] + 1} değer`,
      verify: [[volt(K_PEN[0]), 1.955, 0.01], [volt(K_PEN[1]), 2.933, 0.01], [range(K_PEN[0], K_PEN[1]).length, 201, 0]],
    },
    {
      kind: 'tasarim',
      diff: 3,
      q: 'Pot A0’da, LED 9. pinde (PWM). Okumayı dört kademeye ayıran bir program tasarla: 0…255 sönük, 256…511 hafif (PWM 85), 512…767 orta (PWM 170), 768…1023 tam parlak. Her kademede adını seri porta yaz. Sınırları nasıl test edersin?',
      hint: 'Küçükten büyüğe `else if` zinciri; her soru yalnızca üst sınırı sorar.',
      solution: [`Zincir: \`if (d < 256) { analogWrite(9, 0); Serial.println("SONUK"); } else if (d < 512) { analogWrite(9, 85); … "HAFIF" } else if (d < 768) { analogWrite(9, 170); … "ORTA" } else { analogWrite(9, 255); … "TAM" }\`.`, 'Alt sınırlar yazılmaz: `d < 512` sorusuna yalnızca 256 ve üstü gelir.', 'Okuma `int d = analogRead(A0);` ile `loop()` başında bir kez alınır; her dalda aynı değer kullanılır (her koşulda yeniden okumak, ölçüm değişirse tutarsızlık yaratır).', 'Test: her sınırın bir altı, kendisi ve bir üstü: 255/256/257, 511/512/513, 767/768/769; ayrıca uçlar 0 ve 1023.', 'Değerlendirme: doğru sıralı zincir, dahil/hariç sınırların tutarlı seçimi, tek okuma, sınır testi planı.'],
      answer: '`< 256`, `< 512`, `< 768`, `else` zinciri; PWM 0/85/170/255; sınırlar ±1 ile test edilir.',
    },
    {
      kind: 'yorum',
      diff: 3,
      q: 'Gerçek bir devrede pot neredeyse tam ortadayken `deger > 512` koşullu programda seri monitöre YUKSEK ve DUSUK karışık geliyor, LED titriyor. Okumalar 509 ile 515 arasında oynuyor. Bu ölçümü yorumla ve bir çözüm öner.',
      solution: ['Gerçek okumalar gürültülüdür: el değmese de birkaç basamak oynar. Değer eşiğin (512) hem altına hem üstüne düştüğünde her turda farklı dal çalışır.', `Burada okumaların ${[509, 510, 511, 512].length}’ü (509–512) DUSUK, ${[513, 514, 515].length}’ü (513–515) YUKSEK verir; sonuç neredeyse yazı-tura gibidir.`, 'Çözüm 1: **iki eşik** (histerezis): örneğin 525’in üstünde YUKSEK’e geç, 500’ün altında DUSUK’a dön; arada son durumu koru. 7.11’de ayrıntılı işlenir.', 'Çözüm 2: birkaç okumanın ortalamasını almak (7.10) titremeyi azaltır ama tam eşikte tek başına bitirmez.', 'Değerlendirme: gürültü + tek eşik ilişkisinin kurulması, histerezis fikri.'],
      answer: 'Gürültü tek eşiğin iki yanına taşıyor; iki eşikli (histerezisli) karar ve/veya ortalama gerekir.',
    },
  ],
};

// ================================================================= 7.3 Döngüler
const forCount = (start, cond, step) => {
  let n = 0;
  for (let i = start; cond(i); i += step) n++;
  return n;
};
const L_SUM2 = (() => {
  let t = 0;
  for (let i = 1; i <= 5; i++) t += i * 2;
  return t;
})();
const L_LED = 8;
const L_GEC = 75;
const L_POW = (() => {
  let k = 3;
  let n = 0;
  while (k < 500) {
    k *= 3;
    n++;
  }
  return { k, n };
})();
const L_BC = (() => {
  const out = [];
  for (let i = 1; i <= 10; i++) {
    if (i % 3 === 0) continue;
    if (i > 7) break;
    out.push(i);
  }
  return out;
})();
const L_THIRD = (() => {
  let n = 5000;
  let adim = 0;
  const vals = [];
  while (n > 1) {
    n = idiv(n, 3);
    adim++;
    vals.push(n);
  }
  return { n, adim, vals };
})();
const L_PP = 6 + 4; // 8→13 (6 adım) + 12→9 (4 adım)
const L_PP_GEC = 100;
const L_NEST = (() => {
  let s = 0;
  for (let i = 0; i < 5; i++) for (let j = 0; j < i; j++) s++;
  return s;
})();

const DONGU = {
  id: 'l7-dongu',
  intro: [
    { h: 'for: sayarak tekrar' },
    { code: 'for (int i = 0; i < 5; i++) {\n  // gövde: i = 0, 1, 2, 3, 4 → 5 tur\n}' },
    { steps: ['**Başlangıç** (`int i = 0`) yalnızca bir kez çalışır.', '**Koşul** (`i < 5`) her turdan **önce** sorulur; yanlışsa döngü biter (ilk seferde yanlışsa gövde hiç çalışmaz).', '**Gövde** çalışır.', '**Artış** (`i++`) her turun sonunda çalışır, sonra 2. adıma dönülür.'] },
    { formula: 'tur sayısı = ⌊(son − ilk) / adım⌋ + 1', where: '`for (i = ilk; i <= son; i += adım)` biçimi için (son ≥ ilk). `i < son` biçiminde son değer dahil değildir: `i = 0; i < n` tam n tur döner.' },
    { h: 'while: koşul sağlandıkça' },
    { p: '`while (koşul) { … }` kaç tur döneceği önceden bilinmeyen işler içindir (ör. “1000’i geçene kadar ikiye katla”). Başlangıcı döngüden önce, koşulu yanlış yapacak değişikliği gövdede **sen** yazarsın; unutursan sonsuz döngü olur. `break` döngüden hemen çıkar; `continue` turun kalanını atlayıp sıradaki tura geçer (for’da artış yine çalışır).' },
    { table: { head: ['Durum', 'Uygun yapı'], rows: [['Tur sayısı belli (6 pini çıkış yap)', '`for`'], ['Bir olay olana kadar (değer 1000’i geçene kadar)', '`while`'], ['Kart açık olduğu sürece', '`loop()` (kendisi sonsuz döngüdür)']] } },
    { h: 'Döngü ve zaman' },
    { formula: 'döngü süresi ≈ tur sayısı × gövdedeki gecikme', where: 'Kayan ışıkta 6 LED × 120 ms = 720 ms. Bu süre boyunca kart başka bir işe bakamaz (7.7’de çözülecek).' },
    { box: 'mistake', text: 'Bir fazla/eksik tur: `for (int i = 0; i <= 6; i++)` 7 tur döner. Başlıktan sonra noktalı virgül: `for (…);` boş komutu tekrarlar, alttaki blok yalnızca bir kez çalışır. Sayacı gövdede de değiştirmek tur sayısını kestirilemez yapar.' },
  ],
  questions: [
    {
      kind: 'kavram',
      diff: 1,
      q: '`for (başlangıç; koşul; artış)` başlığındaki üç parçanın her biri ne zaman ve kaç kez çalışır? Koşul ilk seferde yanlışsa ne olur?',
      solution: ['Başlangıç: döngüye girerken **bir kez**.', 'Koşul: her turdan **önce**; tur sayısı + 1 kez sorulur (son soru “hayır” der ve döngü biter).', 'Artış: her turun **sonunda**, gövdeden sonra.', 'Koşul ilk soruda yanlışsa gövde **hiç** çalışmaz (ör. `for (int i = 5; i < 5; i++)`).'],
      answer: 'Başlangıç 1 kez; koşul her turdan önce; artış her tur sonunda. İlk koşul yanlışsa gövde hiç çalışmaz.',
    },
    {
      kind: 'hesap',
      diff: 1,
      q: '`for (int i = 0; i <= 6; i++)` ve `for (int i = 5; i < 50; i += 5)` döngüleri kaçar tur döner?',
      given: ['tur = ⌊(son − ilk) / adım⌋ + 1'],
      solution: [`Birinci: i = 0, 1, …, 6 → (6 − 0) / 1 + 1 = **${forCount(0, (i) => i <= 6, 1)}** tur.`, `İkinci: \`i < 50\` olduğu için son değer 45’tir: 5, 10, …, 45 → (45 − 5) / 5 + 1 = **${forCount(5, (i) => i < 50, 5)}** tur.`, 'i = 50 olunca koşul yanlıştır, o tur çalışmaz.'],
      answer: `${forCount(0, (i) => i <= 6, 1)} ve ${forCount(5, (i) => i < 50, 5)} tur`,
      verify: [[forCount(0, (i) => i <= 6, 1), 7, 0], [forCount(5, (i) => i < 50, 5), Math.floor((45 - 5) / 5) + 1, 0]],
    },
    {
      kind: 'kod',
      diff: 1,
      q: `Bu parça ne yazdırır?${C(`int toplam = 0;
for (int i = 1; i <= 5; i++) {
  toplam += i * 2;
}
Serial.println(toplam);`)}`,
      solution: ['i = 1…5 için eklenenler: 2, 4, 6, 8, 10.', `Toplam adım adım: 2 → 6 → 12 → 20 → ${L_SUM2}.`, `Ekrana **${L_SUM2}** yazılır. (Sağlama: 2 × (1+2+3+4+5) = 2 × 15.)`],
      answer: String(L_SUM2),
      verify: [[L_SUM2, 2 * 15, 0]],
    },
    {
      kind: 'hesap',
      diff: 2,
      q: `Kayan ışık ${L_LED} LED ile kuruluyor, her LED ${L_GEC} ms yanıyor (gövdede \`delay(${L_GEC})\`). Bir tam tur kaç ms sürer, ışık dakikada kaç tur atar?`,
      given: [`LED sayısı = ${L_LED}`, `gecikme = ${L_GEC} ms`],
      solution: [`Tur süresi = ${L_LED} × ${L_GEC} = ${L_LED * L_GEC} ms.`, `Dakikada: 60 000 / ${L_LED * L_GEC} = **${60000 / (L_LED * L_GEC)}** tur.`, 'Bu süre boyunca `delay` kartı meşgul eder; buton gibi girişlere bakılamaz.'],
      answer: `${L_LED * L_GEC} ms; dakikada ${60000 / (L_LED * L_GEC)} tur`,
      verify: [[60000 / (L_LED * L_GEC), 100, 0]],
    },
    {
      kind: 'kod',
      diff: 2,
      q: `Bu \`while\` döngüsü kaç tur döner ve sonunda k kaçtır?${C(`long k = 3;
int n = 0;
while (k < 500) {
  k = k * 3;
  n++;
}
Serial.println(n);
Serial.println(k);`)}`,
      solution: ['k değerleri: 3 → 9 → 27 → 81 → 243 → 729.', `Her çarpma bir tur: ${L_POW.n} tur. 729 için \`k < 500\` yanlış, döngü biter.`, `Çıktı: **${L_POW.n}** ve **${L_POW.k}** (= 3⁶).`],
      answer: `n = ${L_POW.n}, k = ${L_POW.k}`,
      verify: [[L_POW.k, 3 ** 6, 0], [L_POW.n, 5, 0]],
    },
    {
      kind: 'kod',
      diff: 2,
      q: `Öğrenci “Merhaba”yı 5 kez yazdırmak istiyor ama yalnızca 1 kez görüyor. Neden?${C(`for (int i = 0; i < 5; i++);
{
  Serial.println("Merhaba");
}`)}`,
      solution: ['Başlığın sonundaki `;` döngünün gövdesi olarak **boş komutu** belirler.', 'Döngü boş komutu 5 kez çalıştırır (hiçbir şey yapmaz) ve biter.', 'Altındaki `{ … }` bloğu döngüye ait değildir; bir kez çalışır.', 'Düzeltme: `;` işaretini sil.'],
      answer: 'Başlıktaki `;` gövdeyi boşaltıyor; blok döngü dışında kalıyor.',
    },
    {
      kind: 'kod',
      diff: 2,
      q: `\`break\` ve \`continue\` içeren bu döngü ne yazdırır?${C(`for (int i = 1; i <= 10; i++) {
  if (i % 3 == 0) continue;
  if (i > 7) break;
  Serial.print(i);
  Serial.print(" ");
}`)}`,
      hint: '`continue` turun kalanını atlar ama artış yine çalışır.',
      solution: ['i % 3 == 0 olan 3, 6, 9 turlarında `continue` yazdırmayı atlar.', 'i = 8’de önce `8 % 3 == 0` yanlış, sonra `8 > 7` doğru → `break` döngüyü tümden bitirir; 9 ve 10’a hiç gelinmez.', `Yazdırılanlar: **${L_BC.join(' ')}**.`],
      answer: L_BC.join(' '),
      verify: [[L_BC.length, 5, 0]],
    },
    {
      kind: 'kavram',
      diff: 2,
      q: 'Hangi durumda `for`, hangi durumda `while` seçilmeli? Birer örnekle açıkla ve sayarak dönen işlerde neden `for`un daha güvenli olduğunu söyle.',
      solution: ['Tur sayısı önceden belliyse `for`: “8…13 pinlerini çıkış yap”, “10 okumanın ortalamasını al”.', 'Bir olay olana kadar sürüyorsa `while`: “değer 1000’i geçene kadar ikiye katla”, “sensör hazır olana kadar bekle”.', '`for` başlangıç, koşul ve artışı tek satırda toplar; artışı unutmak zorlaşır. `while`da artışı gövdeye yazmayı unutmak sonsuz döngü demektir.', 'Değerlendirme: iki ölçüt (belli/belirsiz tur), uygun örnekler, sonsuz döngü riski.'],
      answer: 'Belli tur → for; olaya bağlı → while. for, artışı başlıkta zorunlu kıldığı için sayma işlerinde daha güvenli.',
    },
    {
      kind: 'kod',
      diff: 3,
      q: `Bu program 5000’i 1’e inene kadar 3’e bölüyor. \`adim\` ve \`n\` için ne yazılır?${C(`int n = 5000;
int adim = 0;
while (n > 1) {
  n = n / 3;
  adim++;
}
Serial.println(adim);
Serial.println(n);`)}`,
      hint: 'Tam sayı bölmesi: her adımda ondalığı at.',
      solution: [`Değerler: 5000 → ${L_THIRD.vals.join(' → ')}.`, `2 için \`n > 1\` hâlâ doğrudur, bir tur daha döner: 2 / 3 = 0.`, `0 için koşul yanlış; gövde **${L_THIRD.adim}** kez çalıştı.`, `Çıktı: ${L_THIRD.adim} ve ${L_THIRD.n}. Döngü 1’de değil 0’da bitti: tam sayı bölmesi 1’i atlayabilir.`],
      answer: `adim = ${L_THIRD.adim}, n = ${L_THIRD.n}`,
      verify: [[L_THIRD.adim, 8, 0]],
    },
    {
      kind: 'tasarim',
      diff: 3,
      q: '8…13 pinlerindeki 6 LED ile “git-gel” (ping-pong) ışığı tasarla: ışık 8’den 13’e gider, sonra 12’den 9’a döner ve tekrarlar (uçlarda çift yanma olmasın). Her adım 100 ms. Kodu yaz; bir tam git-gel kaç ms sürer?',
      solution: ['`setup()`: `for (int p = 8; p <= 13; p++) pinMode(p, OUTPUT);`', 'Gidiş: `for (int p = 8; p <= 13; p++) { digitalWrite(p, HIGH); delay(100); digitalWrite(p, LOW); }` → 6 adım.', 'Dönüş: `for (int p = 12; p >= 9; p--) { … }` → 12, 11, 10, 9: 4 adım. 13 ve 8 dönüşte tekrar yakılmaz; böylece uçlar bir kez yanar.', `Bir tam tur: (6 + 4) × ${L_PP_GEC} ms = **${L_PP * L_PP_GEC} ms**.`, 'Değerlendirme: iki döngü, doğru sınırlar (13 ve 8’in tekrarlanmaması), süre hesabı.'],
      answer: `İki for (8→13, 12→9); ${L_PP} adım × ${L_PP_GEC} ms = ${L_PP * L_PP_GEC} ms`,
      verify: [[L_PP * L_PP_GEC, 1000, 0]],
    },
    {
      kind: 'yorum',
      diff: 3,
      q: 'Bir öğrenci `loop()` içine `while (analogRead(A0) < 500) { }` yazarak potun yarıya gelmesini bekliyor. Bu sırada butona basınca LED’in tepki vermediğini, seri porta hiçbir şey gelmediğini görüyor. Gözlemi yorumla.',
      solution: ['Gövdesi boş `while`, koşul doğru oldukça aynı satırda döner durur; `loop()`’un geri kalanı çalışmaz.', 'Pot 500’ün altında kaldıkça program orada **kilitlenir**: buton okunmaz, seri porta yazılmaz. Gözlenen tam olarak budur.', 'Bu bir hata değil, bekleme biçiminin sonucudur; tıpkı uzun bir `delay` gibi bloklar.', 'Daha iyi yol: `loop()` her turda `if (analogRead(A0) >= 500) { … }` diye sorsun; beklemeyi `loop()`’un kendisi yapsın, böylece diğer işler de çalışır (7.7 ve 7.9’daki yaklaşım).'],
      answer: 'Boş while kartı bloklar; diğer işler durur. Koşulu her turda `if` ile sormak gerekir.',
    },
    {
      kind: 'hesap',
      diff: 3,
      q: `İç içe döngüde \`say++\` kaç kez çalışır?${C(`int say = 0;
for (int i = 0; i < 5; i++) {
  for (int j = 0; j < i; j++) {
    say++;
  }
}`)}`,
      given: ['dış döngü: i = 0…4', 'iç döngü: i tur'],
      solution: ['İç döngü her dış turda i kez döner: i = 0, 1, 2, 3, 4 için 0, 1, 2, 3, 4 kez.', `Toplam: 0 + 1 + 2 + 3 + 4 = **${L_NEST}**.`, `Genel formül: n(n − 1)/2 = 5 × 4 / 2 = ${(5 * 4) / 2}.`],
      answer: String(L_NEST),
      verify: [[L_NEST, (5 * 4) / 2, 0]],
    },
  ],
};

// ================================================================= 7.4 Fonksiyonlar
const cToF = (c) => (c * 9) / 5 + 32;
const fToC = (f) => ((f - 32) * 5) / 9;
const F_C = 25;
const F_F = 98.6;
const F_KEZ = 4;
const F_YAN = 150;
const F_SON = 350;
const ikiKat = (x) => 2 * x;
const isaret = (x) => (x > 0 ? 1 : x < 0 ? -1 : 0);
const F_T = (() => {
  let t = 1;
  const f = () => {
    t *= 3;
  };
  f();
  f();
  return t;
})();
const F_BAD_C = 20;
const F_VOKUMA = 818;

const FONKSIYON = {
  id: 'l7-fonksiyon',
  intro: [
    { h: 'Fonksiyon anatomisi' },
    { code: 'int kare(int n) {      // dönüş türü, ad, parametre listesi\n  return n * n;         // sonucu geri ver ve çık\n}\n\nint s = kare(7);       // çağrı: s = 49' },
    { list: ['**Dönüş türü:** geri verilen değerin türü; değer döndürmüyorsa `void`.', '**Parametre:** fonksiyonun içinde değişken gibi kullanılan giriş; çağrıdaki **argüman** buna kopyalanır.', '**return:** sonucu döndürür ve fonksiyonu **hemen** bitirir; altındaki satırlar çalışmaz.'] },
    { p: 'Fonksiyonu **tanımlamak** tarifi yazmaktır, tek başına hiçbir şey çalıştırmaz; **çağırmak** (`kare(7)`) tarifi uygular. Değer döndüren çağrı bir sayının yazılabildiği her yere yazılabilir: atamanın sağına, koşula, başka bir çağrının argümanına (`kare(topla(2, 3))`, içten dışa çözülür). Fonksiyonlar yan yana, `setup()` ve `loop()` gibi diğer fonksiyonların **dışında** tanımlanır.' },
    { h: 'Değerle aktarım ve kapsam' },
    { p: 'Arduino’da argümanlar **kopyalanır**: fonksiyon içinde parametreyi değiştirmek çağıran taraftaki değişkeni etkilemez. Fonksiyon içinde tanımlanan değişken **yereldir**, fonksiyon bitince yok olur. Global bir değişkenle aynı adı taşıyan yerel değişken onu **gölgeler**: fonksiyon içinde artık yerel olan görülür.' },
    { formula: '°F = °C × 9 / 5 + 32      °C = (°F − 32) × 5 / 9', where: 'Dersin örnek fonksiyonu. Kodda `c * 9.0 / 5.0 + 32.0` yazılmalı; `9 / 5` tam sayı bölmesiyle 1 olur.' },
    { formula: 'süre = tekrar × (yanık süre + sönük süre)', where: 'İçinde `delay` olan bir fonksiyon bitene kadar çağıran taraf bekler; `yanSon(13, 3)` (200 + 200 ms) 1200 ms sürer.' },
    { box: 'mistake', text: 'Dönüş türü `int` olan fonksiyonda `return` unutmak (gerçek kartta sonuç belirsiz), fonksiyonu `setup()` içinde tanımlamaya çalışmak ve fonksiyonu tanımlayıp hiç çağırmamak en sık hatalardır.' },
  ],
  questions: [
    {
      kind: 'kavram',
      diff: 1,
      q: 'Fonksiyonu **tanımlamak** ile **çağırmak** arasındaki fark nedir? Argüman ile parametre arasındaki farkı `kare(12)` örneğiyle açıkla.',
      solution: ['Tanım (`int kare(int n) { return n * n; }`) fonksiyonun ne yapacağını yazar; tek başına hiçbir şey çalıştırmaz.', 'Çağrı (`kare(12)`) tanımı çalıştırır; çağıran satır sonuç gelene kadar bekler.', 'Çağrıdaki **12** argümandır; tanımdaki **n** parametredir. Çağrı anında 12, n’ye kopyalanır.', `Fonksiyon ${12 * 12} döndürür ve \`kare(12)\` yazan yerin değeri olur.`],
      answer: 'Tanım tarif, çağrı uygulama; argüman (12) parametreye (n) kopyalanır, sonuç 144.',
    },
    {
      kind: 'hesap',
      diff: 1,
      q: `\`cToF(${F_C})\` kaç döndürür? Ters dönüşümü yapan \`fToC\` ile ${fmt(F_F, 1)} °F kaç °C’dir?`,
      given: ['°F = °C × 9/5 + 32', '°C = (°F − 32) × 5/9'],
      solution: [`cToF: ${F_C} × 9 / 5 + 32 = ${F_C * 9 / 5} + 32 = **${fmt(cToF(F_C), 0)} °F**.`, `fToC: (${fmt(F_F, 1)} − 32) × 5 / 9 = ${fmt(F_F - 32, 1)} × 5 / 9 = **${fmt(fToC(F_F), 1)} °C**.`, `Sağlama: cToF(${fmt(fToC(F_F), 0)}) = ${fmt(cToF(37), 1)} ✔. Kodda \`(f - 32) * 5.0 / 9.0\` yazılmalı.`],
      answer: `${fmt(cToF(F_C), 0)} °F; ${fmt(fToC(F_F), 1)} °C`,
      verify: [[cToF(F_C), 77, 0], [fToC(F_F), 37, 0.001], [cToF(fToC(F_F)), F_F, 0.0001]],
    },
    {
      kind: 'kod',
      diff: 1,
      q: '`int ikiKat(int x) { return 2 * x; }` ve `int topla(int a, int b) { return a + b; }` tanımlı. `Serial.println(ikiKat(ikiKat(ikiKat(5))));` ve `Serial.println(topla(ikiKat(3), 4));` ne yazar?',
      solution: [`İçten dışa: ikiKat(5) = ${ikiKat(5)}, ikiKat(${ikiKat(5)}) = ${ikiKat(ikiKat(5))}, ikiKat(${ikiKat(ikiKat(5))}) = **${ikiKat(ikiKat(ikiKat(5)))}**.`, `İkinci satır: önce ikiKat(3) = ${ikiKat(3)}, sonra topla(${ikiKat(3)}, 4) = **${ikiKat(3) + 4}**.`],
      answer: `${ikiKat(ikiKat(ikiKat(5)))} ve ${ikiKat(3) + 4}`,
      verify: [[ikiKat(ikiKat(ikiKat(5))), 5 * 8, 0]],
    },
    {
      kind: 'kod',
      diff: 2,
      q: `Bu program iki sayı yazar. Hangileri? Neden ilk fonksiyon a’yı değiştiremiyor?${C(`void artir(int n) {
  n = n + 10;
}
int artir2(int n) {
  return n + 10;
}
void setup() {
  Serial.begin(9600);
  int a = 5;
  artir(a);
  Serial.println(a);
  a = artir2(a);
  Serial.println(a);
}
void loop() {}`)}`,
      solution: ['`artir(a)`: a’nın değeri (5) n’ye **kopyalanır**. Fonksiyon kopyayı 15 yapar ve biter; kopya yok olur. a hâlâ **5**.', '`artir2(a)` sonucu **döndürür**; `a = …` ataması sayesinde a = **15** olur.', 'Ders: fonksiyondan dışarıya bilgi taşımanın temiz yolu `return` ve atamadır.'],
      answer: '5 ve 15',
    },
    {
      kind: 'hesap',
      diff: 2,
      q: `\`void yanSon(int pin, int kez, int yanik, int sonuk)\` LED’i \`kez\` kadar yakıp söndürüyor (her turda \`delay(yanik)\` ve \`delay(sonuk)\`). \`yanSon(13, ${F_KEZ}, ${F_YAN}, ${F_SON})\` ne kadar sürer ve LED’in yanma frekansı kaç Hz’dir?`,
      given: [`kez = ${F_KEZ}`, `yanık = ${F_YAN} ms`, `sönük = ${F_SON} ms`],
      solution: [`Bir tur: ${F_YAN} + ${F_SON} = ${F_YAN + F_SON} ms.`, `Toplam: ${F_KEZ} × ${F_YAN + F_SON} = **${F_KEZ * (F_YAN + F_SON)} ms**. Bu süre boyunca çağıran taraf (\`setup\` ya da \`loop\`) bekler.`, `Frekans: 1 / ${fmt((F_YAN + F_SON) / 1000, 1)} s = **${fmt(1000 / (F_YAN + F_SON), 0)} Hz**; doluluk oranı ${F_YAN}/${F_YAN + F_SON} = %${(F_YAN / (F_YAN + F_SON)) * 100}.`],
      answer: `${F_KEZ * (F_YAN + F_SON)} ms; ${fmt(1000 / (F_YAN + F_SON), 0)} Hz`,
      verify: [[F_KEZ * (F_YAN + F_SON), 2000, 0], [1000 / (F_YAN + F_SON), 2, 0]],
    },
    {
      kind: 'kod',
      diff: 2,
      q: '`float yuzde(int a, int b) { return a / b * 100; }` fonksiyonu `yuzde(3, 4)` için %75 yerine ne döndürür? Neden? Düzelt.',
      hint: 'İşlem soldan sağa; ilk adım iki tam sayının bölmesi.',
      solution: [`\`a / b\`: 3 / 4 iki tam sayı → **${idiv(3, 4)}**.`, `\`${idiv(3, 4)} * 100\` = ${idiv(3, 4) * 100}; float’a çevrilip döner: Serial.println ile **${fl(idiv(3, 4) * 100)}**.`, `Düzeltme: \`return a * 100.0 / b;\` → 300.0 / 4 = **${fl((3 * 100) / 4)}**. Önce çarpmak ve ondalıklı sabit kullanmak hassasiyeti korur.`],
      answer: `${fl(0)} döner; \`a * 100.0 / b\` ile ${fl(75)}`,
      verify: [[(3 * 100) / 4, 75, 0]],
    },
    {
      kind: 'kod',
      diff: 2,
      q: `Erken \`return\` kullanan bu fonksiyon için \`Serial.println(isaret(-7));\` ve \`Serial.println(isaret(-7) + isaret(0) + isaret(12));\` ne yazar?${C(`int isaret(int x) {
  if (x > 0) return 1;
  if (x < 0) return -1;
  return 0;
}`)}`,
      solution: [`isaret(−7): ilk koşul yanlış, ikinci doğru → **${isaret(-7)}** döner; son satıra gelinmez.`, `isaret(0): iki koşul da yanlış → ${isaret(0)}. isaret(12): ilk koşul doğru → ${isaret(12)}.`, `Toplam: ${isaret(-7)} + ${isaret(0)} + ${isaret(12)} = **${isaret(-7) + isaret(0) + isaret(12)}**.`],
      answer: `${isaret(-7)} ve ${isaret(-7) + isaret(0) + isaret(12)}`,
    },
    {
      kind: 'kavram',
      diff: 2,
      q: 'Trafik ışığı programında aynı 3 satırlık “yak–bekle–söndür” kalıbı 6 yerde tekrar ediyor. Bunu bir fonksiyona taşımanın en az üç yararını açıkla.',
      solution: ['**Tekrar azalır:** kalıp bir kez yazılır, 6 kez `yak(pin, sure)` diye çağrılır.', '**Hata tek yerde düzelir:** bekleme biçimi değişirse (ör. millis’e geçiş) yalnızca fonksiyon değişir.', '**Okunurluk:** `yak(13, 300)` ne yaptığını adıyla anlatır; `loop()` kısa bir senaryo gibi okunur.', '**Yeniden kullanım:** aynı fonksiyon başka pin ve sürelerle, başka projelerde kullanılabilir.', 'Değerlendirme: değişenlerin (pin, süre) parametre, değişmeyenlerin gövde olduğunun belirtilmesi.'],
      answer: 'Daha az tekrar, tek yerden düzeltme, okunurluk ve yeniden kullanım.',
    },
    {
      kind: 'kod',
      diff: 3,
      q: `Bu program ne yazar? Her çağrıda hangi t’nin değiştiğini izle.${C(`int t = 1;
void f() {
  t = t * 3;
}
void g() {
  int t = 100;
  t++;
}
void setup() {
  Serial.begin(9600);
  f();
  g();
  f();
  Serial.println(t);
}
void loop() {}`)}`,
      solution: ['`f()` global t’yi değiştirir: 1 → 3.', '`g()` içindeki `int t = 100;` **yeni, yerel** bir t’dir ve globali gölgeler; 101 olur ve fonksiyonla birlikte yok olur. Global t 3’te kalır.', `İkinci \`f()\`: 3 → ${F_T}.`, `Ekrana **${F_T}** yazılır.`],
      answer: String(F_T),
      verify: [[F_T, 9, 0]],
    },
    {
      kind: 'tasarim',
      diff: 3,
      q: 'Verilen analog pinin gerilimini volt olarak döndüren `float okumaVolt(int pin)` fonksiyonunu tasarla. Okuma 818 iken ne döndürür? Fonksiyonu kullanarak 4 V üstünde uyarı veren bir `loop()` yaz.',
      solution: ['Tasarım: `float okumaVolt(int pin) { return analogRead(pin) * 5.0 / 1023.0; }`. Dönüş türü ondalık gerektiği için `float`; pin parametre olduğu için her analog girişte kullanılabilir.', '`5.0` yazmak zorunludur: `analogRead(pin) * 5 / 1023` tam sayı bölmesi yapar ve 0…5 arası yalnızca tam voltlar verir.', `818 için: 818 × 5 / 1023 = ${fmt(volt(F_VOKUMA), 3)} V → \`Serial.println\` **${fl(volt(F_VOKUMA))}** yazar.`, '`loop()`: `float v = okumaVolt(A0); if (v > 4.0) Serial.println("UYARI"); delay(200);`', 'Değerlendirme: doğru dönüş türü, ondalıklı sabit, parametreli tasarım ve kullanım örneği.'],
      answer: `\`return analogRead(pin) * 5.0 / 1023.0;\` — 818 → ${fl(volt(F_VOKUMA))}`,
      verify: [[volt(F_VOKUMA), 4.0, 0.01]],
    },
    {
      kind: 'yorum',
      diff: 3,
      q: `Bir öğrencinin \`float cToF(float c) { return 9 / 5 * c + 32; }\` fonksiyonu için seri monitörde \`cToF(${F_BAD_C})\` → ${fl(1 * F_BAD_C + 32)} görünüyor; doğrusu ${fl(cToF(F_BAD_C))} olmalı. Bu ölçümü yorumla: hata nereden geliyor, sonuç hangi sıcaklıklarda doğru çıkar?`,
      solution: ['İşlem soldan sağa yapılır: önce `9 / 5` hesaplanır; iki tam sayı olduğundan sonuç **1**’dir.', `Formül fiilen °F = c + 32 olur: ${F_BAD_C} + 32 = ${F_BAD_C + 32}, ekranda ${fl(F_BAD_C + 32)}.`, 'Doğru formülle (1,8c + 32) eşit olması için c + 32 = 1,8c + 32 → c = 0. Yalnızca **0 °C**’de doğru çıkar; sıcaklık büyüdükçe hata 0,8c kadar büyür.', 'Düzeltme: `c * 9.0 / 5.0 + 32.0`.'],
      answer: '`9 / 5` = 1 olduğu için fonksiyon c + 32 hesaplıyor; yalnız 0 °C’de doğru.',
      verify: [[cToF(F_BAD_C), 68, 0]],
    },
  ],
};

// ================================================================= 7.5 Diziler
const A_D = [3, 9, 4, 12, 7, 5];
const A_N = 200;
const A_S = [14, 22, 9, 31, 18, 6];
const A_S_TOP = A_S.reduce((a, b) => a + b, 0);
const A_M = [42, 17, 63, 63, 8];
const maxIdx = (arr, ge) => arr.reduce((bi, v, i) => ((ge ? v >= arr[bi] : v > arr[bi]) ? i : bi), 0);
const A_NOT = [45, 78, 50, 92, 33, 67, 50, 88];
const A_GEC = A_NOT.filter((n) => n >= 50).length;
const A_REV = (() => {
  const a = [1, 2, 3, 4, 5, 6];
  for (let i = 0; i < 3; i++) {
    const t = a[i];
    a[i] = a[5 - i];
    a[5 - i] = t;
  }
  return a;
})();
const A_D4 = (() => {
  const d = [2, 0, 0, 0];
  d[3] = d[0] + 5;
  return d;
})();

const DIZI = {
  id: 'l7-dizi',
  intro: [
    { h: 'Dizi ve indeks' },
    { p: 'Dizi, **aynı türden** değerleri tek bir ad altında numaralı gözlerde tutar: `int notlar[] = {70, 85, 90, 65, 100};`. Gözlerin numarasına **indeks** denir ve **0’dan** başlar; n elemanlı dizinin son indeksi **n − 1**’dir. `notlar[2]` tek başına bir değişken gibi okunur ve yazılır; köşeli parantezin içine değişken de yazılabilir: `notlar[i]`.' },
    { table: { head: ['Tanım', 'Sonuç'], rows: [['`int a[] = {4, 8, 15};`', '3 eleman; boyutu derleyici sayar'], ['`int a[5];`', '5 eleman; değerleri sonra verilir'], ['`int a[5] = {1, 2};`', 'ilk ikisi 1 ve 2, kalanlar 0'], ['`char ad[] = "Uno";`', 'metin de bir karakter dizisidir']] } },
    { h: 'Dizi + döngü kalıpları' },
    { code: 'for (int i = 0; i < ADET; i++) {\n  toplam += a[i];                 // toplam\n  if (a[i] >= 50) say++;          // sayma\n  if (a[i] > enBuyuk) enBuyuk = a[i]; // en büyük (aday = a[0])\n}' },
    { formula: 'bellek = eleman sayısı × eleman boyu;   eleman sayısı = sizeof(a) / sizeof(a[0])', where: 'Uno’da `int` 2, `long` ve `float` 4 bayttır. Toplam SRAM 2048 bayttır: 500 elemanlı bir int dizisi belleğin yarısını kaplar.' },
    { p: 'Pin numaralarını bir dizide tutmak (`int pinler[] = {3, 5, 6, 9};`) ardışık olmayan pinleri de tek döngüyle yönetmeyi sağlar: sıra ve sayı veriye taşınır, kod değişmez. Eleman sayısını `const int ADET = 6;` gibi bir sabitte tutmak, diziyi büyütünce tek sayı değiştirmeyi yeterli kılar.' },
    { box: 'warn', text: 'Dizi dışına erişmek (`notlar[5]`, 5 elemanlı dizide) gerçek Arduino’da yanındaki belleği okur ya da bozar; derleyici uyarmaz. Döngü koşulu her zaman `i < n` olmalı, `i <= n` değil.' },
    { box: 'mistake', text: 'En büyüğü ararken adayı 0 seçmek: bütün değerler negatifse yanlış sonuç verir. Adayı her zaman dizinin ilk elemanından seç ve döngüyü 1’den başlat.' },
  ],
  questions: [
    {
      kind: 'kavram',
      diff: 1,
      q: '5 elemanlı `int notlar[5]` dizisinin ilk ve son indeksi nedir? `notlar[5]` neden hatalıdır?',
      solution: ['İndeks 0’dan başlar: ilk eleman `notlar[0]`.', 'Son indeks eleman sayısının bir eksiğidir: `notlar[4]`.', '`notlar[5]` dizinin dışındaki belleği gösterir. Gerçek kartta orada başka bir değişken olabilir; okumak anlamsız sayı verir, yazmak başka değişkeni bozar.', 'İndeks “baştan kaç göz ileride” sorusunun cevabıdır; ilk eleman 0 göz ileridedir.'],
      answer: 'İlk 0, son 4; `notlar[5]` sınır dışıdır.',
    },
    {
      kind: 'hesap',
      diff: 1,
      q: `\`int a[] = {${A_D.join(', ')}};\` için \`a[2] + a[5]\` kaçtır? Dizinin son indeksi kaçtır?`,
      given: [`a = {${A_D.join(', ')}}`],
      solution: [`a[0] = ${A_D[0]}, a[1] = ${A_D[1]}, a[2] = **${A_D[2]}**, … a[5] = **${A_D[5]}**.`, `Toplam: ${A_D[2]} + ${A_D[5]} = **${A_D[2] + A_D[5]}**.`, `${A_D.length} eleman var; son indeks ${A_D.length - 1}.`],
      answer: `${A_D[2] + A_D[5]}; son indeks ${A_D.length - 1}`,
      verify: [[A_D[2] + A_D[5], 9, 0], [A_D.length - 1, 5, 0]],
    },
    {
      kind: 'kod',
      diff: 1,
      q: `Bu parça dört sayı yazar. Hangileri?${C(`int d[4] = {2};
d[3] = d[0] + 5;
for (int i = 0; i < 4; i++) {
  Serial.println(d[i]);
}`)}`,
      solution: ['`{2}` yalnızca ilk elemanı verir; listede olmayanlar 0 olur: {2, 0, 0, 0}.', `\`d[3] = d[0] + 5\` = 2 + 5 = 7.`, `Çıktı: **${A_D4.join(', ')}**.`],
      answer: A_D4.join(', '),
    },
    {
      kind: 'hesap',
      diff: 2,
      q: `Uno’da ${A_N} elemanlı bir \`int\` dizisi kaç bayt tutar, SRAM’in yüzde kaçıdır? Aynı dizi \`float\` olsaydı? \`sizeof(veri) / sizeof(veri[0])\` kaç verir?`,
      given: ['int = 2 bayt, float = 4 bayt', 'SRAM = 2048 bayt'],
      solution: [`int: ${A_N} × 2 = **${A_N * 2} bayt** → ${A_N * 2} / 2048 = %${fmt((A_N * 2 * 100) / 2048, 1)}.`, `float: ${A_N} × 4 = **${A_N * 4} bayt** → %${fmt((A_N * 4 * 100) / 2048, 1)}.`, `sizeof(veri) = ${A_N * 2} bayt, sizeof(veri[0]) = 2 bayt → ${A_N * 2} / 2 = **${A_N}** eleman.`],
      answer: `${A_N * 2} bayt (%${fmt((A_N * 2 * 100) / 2048, 1)}); float: ${A_N * 4} bayt; sizeof oranı ${A_N}`,
      verify: [[(A_N * 2 * 100) / 2048, 19.53, 0.01], [(A_N * 2) / 2, A_N, 0]],
    },
    {
      kind: 'kod',
      diff: 2,
      q: `\`int s[] = {${A_S.join(', ')}};\` için toplamı bulan döngüden sonra \`Serial.println(toplam / 6);\` ve \`Serial.println(toplam / 6.0);\` ne yazar?`,
      solution: [`Toplam: ${A_S.join(' + ')} = **${A_S_TOP}**.`, `\`toplam / 6\`: tam sayı bölmesi → ${fmt(A_S_TOP / 6, 2)} değil **${idiv(A_S_TOP, 6)}**.`, `\`toplam / 6.0\`: ondalıklı bölme → **${fl(A_S_TOP / 6)}** (2 ondalık yazılır).`],
      answer: `${idiv(A_S_TOP, 6)} ve ${fl(A_S_TOP / 6)}`,
      verify: [[A_S_TOP, 100, 0]],
    },
    {
      kind: 'kod',
      diff: 2,
      q: `\`int m[] = {${A_M.join(', ')}};\` dizisinde en büyük elemanın **indeksini** bulan kod, karşılaştırmada \`>\` kullanırsa hangi indeksi, \`>=\` kullanırsa hangi indeksi bulur?${C(`int ib = 0;
for (int i = 1; i < 5; i++) {
  if (m[i] > m[ib]) ib = i;   // ya da >=
}`)}`,
      solution: [`Aday indeks 0 (${A_M[0]}). i = 1: ${A_M[1]} > ${A_M[0]} yanlış. i = 2: ${A_M[2]} > ${A_M[0]} doğru → ib = 2.`, `i = 3: ${A_M[3]} > ${A_M[2]} **yanlış** (eşit) → \`>\` ile ib = **${maxIdx(A_M, false)}** kalır: ilk en büyüğü bulur.`, `\`>=\` ile i = 3’te eşitlik de kabul edilir → ib = **${maxIdx(A_M, true)}**: son en büyüğü bulur.`, 'İki sonuç da “doğru” olabilir; hangisinin istendiğini belirtmek gerekir.'],
      answer: `\`>\` → ${maxIdx(A_M, false)}, \`>=\` → ${maxIdx(A_M, true)}`,
    },
    {
      kind: 'kod',
      diff: 2,
      q: `Bu döngü 5 elemanlı \`notlar\` dizisini toplamak istiyor. İki hatayı bul.${C(`int toplam = 0;
for (int i = 1; i <= 5; i++) {
  toplam += notlar[i];
}`)}`,
      solution: ['Hata 1: döngü 1’den başlıyor; `notlar[0]` (ilk not) hiç toplanmıyor.', 'Hata 2: `i <= 5` son turda `notlar[5]`’i okuyor; dizinin dışı. Gerçek kartta oradaki rastgele bellek değeri toplama karışır.', 'Düzeltme: `for (int i = 0; i < 5; i++)`.', 'İkisi birlikte “bir kaydırma” hatasıdır: döngü doğru sayıda (5) döner ama yanlış 5 gözü okur.'],
      answer: '0. eleman atlanıyor ve sınır dışı [5] okunuyor; doğrusu `i = 0; i < 5`.',
    },
    {
      kind: 'kavram',
      diff: 2,
      q: 'LED’ler 3, 5, 6, 9 ve 10. pinlere bağlı. Bunları dört ayrı `pinMode` satırı yerine bir dizi ve döngüyle yönetmenin yararı nedir? Kodu yaz.',
      solution: ['`int pinler[] = {3, 5, 6, 9, 10}; const int ADET = 5;`', '`for (int i = 0; i < ADET; i++) pinMode(pinler[i], OUTPUT);`', 'Yarar: döngü indeksi sayar, pin numarası veriden gelir; pinler ardışık olmasa bile tek döngü yeter.', 'Bir LED eklemek ya da sırayı değiştirmek yalnızca diziyi düzenlemek demektir; kodun mantığı değişmez.'],
      answer: 'Pinleri diziye koyup `pinler[i]` ile döngüde yönetmek; sıra/sayı veriye taşınır.',
    },
    {
      kind: 'kod',
      diff: 3,
      q: `Bu kod diziyi ne hale getirir? Döngü \`i < 3\` yerine \`i < 6\` olsaydı sonuç ne olurdu?${C(`int a[] = {1, 2, 3, 4, 5, 6};
for (int i = 0; i < 3; i++) {
  int t = a[i];
  a[i] = a[5 - i];
  a[5 - i] = t;
}`)}`,
      solution: ['Her tur baştan i. eleman ile sondan i. elemanı (`5 − i`) yer değiştirir: (0,5), (1,4), (2,3).', `Sonuç: **{${A_REV.join(', ')}}** (dizi ters çevrildi).`, '`i < 6` olsaydı i = 3, 4, 5 turları aynı çiftleri (3,2), (4,1), (5,0) **yeniden** değiştirirdi: ters çevrilmiş dizi tekrar düzelir → {1, 2, 3, 4, 5, 6}.', 'Ders: n elemanı ters çevirmek için n / 2 değişim yeter.'],
      answer: `{${A_REV.join(', ')}}; i < 6 ile dizi değişmeden kalır.`,
    },
    {
      kind: 'tasarim',
      diff: 3,
      q: 'Bir sensörün **son 8 okumasının** ortalamasını her yeni okumada güncelleyen bir program tasarla (kayan ortalama). Dizi, indeks ve `%` işlecini kullan; her turda 8 okumayı baştan almak yerine yalnız bir yeni okuma al.',
      hint: 'En eski okumanın yerine yenisini yaz; indeks sona gelince başa dönsün.',
      solution: ['Global değişkenler: `const int N = 8; int son[N]; int yer = 0; long toplam = 0;` (dizi başta 0’larla dolu).', 'Her turda: `int yeni = analogRead(A0);` → `toplam = toplam - son[yer] + yeni;` → `son[yer] = yeni;` → `yer = (yer + 1) % N;`', 'Ortalama: `int ort = toplam / N;`. `%` sayesinde `yer` 0…7 arasında döner (halka tampon).', 'Toplam her turda tek çıkarma ve toplama ile güncellenir; 8 okumayı yeniden toplamak gerekmez. `long` taşmaya karşı güvenlidir (8 × 1023 int’e de sığar ama alışkanlık).', 'Not: ilk 8 turda dizide başlangıç 0’ları olduğu için ortalama düşük çıkar; istenirse ilk turda dizi ilk okumayla doldurulur.', 'Değerlendirme: halka indeks (`% N`), toplamın artımlı güncellenmesi, dizi sınırının korunması, başlangıç durumu.'],
      answer: 'Halka tampon: `toplam += yeni − son[yer]; son[yer] = yeni; yer = (yer + 1) % 8; ort = toplam / 8;`',
    },
    {
      kind: 'hesap',
      diff: 3,
      q: `Notlar \`{${A_NOT.join(', ')}}\`. \`if (notlar[i] >= 50) say++;\` döngüsü sonunda say kaçtır, geçenlerin oranı yüzde kaçtır? Koşul \`> 50\` olsaydı?`,
      given: [`notlar = {${A_NOT.join(', ')}}`, `eleman sayısı = ${A_NOT.length}`],
      solution: [`\`>= 50\` sağlayanlar: ${A_NOT.filter((n) => n >= 50).join(', ')} → say = **${A_GEC}**.`, `Oran: ${A_GEC} / ${A_NOT.length} = %${(A_GEC / A_NOT.length) * 100}.`, `\`> 50\` olsaydı iki tane 50 dışarıda kalırdı: say = ${A_NOT.filter((n) => n > 50).length}, %${fmt((A_NOT.filter((n) => n > 50).length / A_NOT.length) * 100, 1)}.`],
      answer: `say = ${A_GEC}, %${(A_GEC / A_NOT.length) * 100}; \`> 50\` ile ${A_NOT.filter((n) => n > 50).length}`,
      verify: [[A_GEC, 6, 0], [(A_GEC / A_NOT.length) * 100, 75, 0]],
    },
  ],
};

// ================================================================= 7.6 Metinler ve seri port
const S_S = 'Robotik';
const S_BAUD = 9600;
const S_CPS = S_BAUD / 10;
const S_KOMUT = 'kapat';
const S_SATIR = 40;
const S_HIZLI = 115200;
const S_LINE = 'Sicaklik: 23.50';
const S_GELEN = 100;
const S_TAMPON = 64;
const msFor = (chars, baud) => (chars * 10 * 1000) / baud;

const STRING = {
  id: 'l7-string',
  intro: [
    { h: 'String: karakterlerden oluşan metin' },
    { p: '`String` türü metin tutar; karakterler dizilerdeki gibi **0’dan** numaralanır. Hazır fonksiyonlar nokta ile çağrılır. Çift tırnak metindir (`"A"`), tek tırnak tek karakterdir (`\'A\'`). `"128"` üç karakterlik bir metindir, sayı değildir: `toInt()` ile sayıya, `String(13)` ile sayıdan metne çevrilir.' },
    { table: { head: ['İşlem', 'Ne yapar?', '"Arduino" için'], rows: [['`s.length()`', 'karakter sayısı', '7'], ['`s.indexOf("d")`', 'ilk geçtiği indeks, yoksa −1', '2'], ['`s.substring(0, 3)`', '0’dan 3’e (3 hariç) parça', '"Ard"'], ['`s.startsWith("Ar")`', 'bununla mı başlıyor?', 'doğru'], ['`s += "!"`', 'sona ekler', '"Arduino!"'], ['`s.toUpperCase()` / `toLowerCase()`', 'metni **yerinde** büyük/küçük harfe çevirir', '"ARDUINO"'], ['`s.trim()`', 'baştaki/sondaki boşluk, \\r, \\n karakterlerini siler', 'değişmez'], ['`s.toInt()`', 'baştaki rakamları sayıya çevirir; rakam yoksa 0', '0']] } },
    { h: 'Seri porttan komut okumak' },
    { code: 'if (Serial.available() > 0) {\n  String komut = Serial.readStringUntil(\'\\n\');\n  komut.trim();\n  komut.toLowerCase();\n  if (komut == "ac") { digitalWrite(13, HIGH); Serial.println("LED acildi"); }\n  else Serial.println("Bilinmeyen: " + komut);\n}' },
    { p: '`Serial.available()` alınmış ama okunmamış bayt sayısını verir; 0 ise okunacak bir şey yoktur. Gönderilen baytlar kartın **alma tamponunda** (Uno’da 64 bayt) bekler. `\\n` satır sonu karakteridir; komutun nerede bittiğini kart ondan anlar. Bilinmeyen komutu geri yazdırmak, kartın **ne duyduğunu** gösterir.' },
    { formula: 'karakter/s = baud / 10;   süre (ms) = karakter sayısı × 10 × 1000 / baud', where: 'Her karakter 8 veri biti + 1 başlangıç + 1 bitiş biti = 10 bit taşır. 9600 baud → 960 karakter/s. `Serial.println` metnin sonuna 2 karakter (\\r\\n) ekler.' },
    { box: 'mistake', text: 'Metinleri büyük/küçük harf ve görünmez karakterlere dikkat etmeden `==` ile karşılaştırmak: "AC", "ac" ve "ac\\r" birbirinden farklıdır. Önce `trim()`, sonra `toLowerCase()`, en son karşılaştır. Bir de `"Deger: " + 42` gibi tırnaklı sabiti sayıyla toplamak gerçek kartta metin birleştirmez; `String(42)` kullan.' },
  ],
  questions: [
    {
      kind: 'kavram',
      diff: 1,
      q: '`"A"` ile `\'A\'`, ve `"128"` ile `128` arasındaki farkları açıkla. `"128"` ile toplama yapmak için ne gerekir?',
      solution: ['`\'A\'` tek bir karakterdir (`char`, bellekte 65 sayısı). `"A"` bir metindir (bir karakterlik dizi/`String`).', '`128` bir sayıdır; aritmetik yapılabilir. `"128"` ise \'1\', \'2\', \'8\' karakterlerinden oluşan 3 karakterlik metindir.', 'Metinle aritmetik yapılmaz: `String s = "128"; int n = s.toInt();` ile önce sayıya çevrilir, sonra `n + 2` = 130.', 'Tersi: `String(13)` sayıyı metne çevirir; metin birleştirme için kullanılır.'],
      answer: "Tek tırnak karakter, çift tırnak metin; \"128\" metindir, `toInt()` ile sayıya çevrilir.",
    },
    {
      kind: 'kod',
      diff: 1,
      q: `\`String s = "${S_S}";\` için şu dört satır ne yazar: \`s.length()\`, \`s.indexOf("o")\`, \`s.substring(2, 5)\`, \`s.indexOf("z")\`?`,
      solution: [`length: R-o-b-o-t-i-k → **${S_S.length}**.`, `indexOf("o"): R 0, o **${S_S.indexOf('o')}** (ilk geçtiği yer; ikinci o 3’tedir).`, `substring(2, 5): 2, 3, 4. karakterler (5 hariç) → **${S_S.substring(2, 5)}**.`, `indexOf("z"): yok → **${S_S.indexOf('z')}**.`],
      answer: `${S_S.length}, ${S_S.indexOf('o')}, ${S_S.substring(2, 5)}, ${S_S.indexOf('z')}`,
      verify: [[S_S.length, 7, 0], [S_S.indexOf('o'), 1, 0]],
    },
    {
      kind: 'hesap',
      diff: 1,
      q: `\`Serial.begin(${S_BAUD})\` ile saniyede en çok kaç karakter taşınır? “${S_KOMUT}” komutu satır sonuyla (\\n) birlikte kaç ms’de ulaşır?`,
      given: [`baud = ${S_BAUD} bit/s`, 'karakter başına 10 bit', `komut = "${S_KOMUT}" + \\n`],
      solution: [`Karakter hızı: ${S_BAUD} / 10 = **${S_CPS} karakter/s**.`, `Komut: ${S_KOMUT.length} harf + 1 satır sonu = ${S_KOMUT.length + 1} karakter = ${(S_KOMUT.length + 1) * 10} bit.`, `Süre: ${(S_KOMUT.length + 1) * 10} / ${S_BAUD} s = **${fmt(msFor(S_KOMUT.length + 1, S_BAUD), 2)} ms**.`],
      answer: `${S_CPS} karakter/s; ≈ ${fmt(msFor(S_KOMUT.length + 1, S_BAUD), 2)} ms`,
      verify: [[msFor(S_KOMUT.length + 1, S_BAUD), (S_KOMUT.length + 1) / S_CPS * 1000, 0.0001], [S_CPS, 960, 0]],
    },
    {
      kind: 'hesap',
      diff: 2,
      q: `Program her 100 ms’de \`Serial.println\` ile ${S_SATIR} karakterlik bir satır gönderiyor. ${S_BAUD} baud’da bir satırın iletimi kaç ms sürer, zamanın yüzde kaçında hat meşguldür? ${th(S_HIZLI)} baud’a çıkınca ne olur?`,
      given: [`metin = ${S_SATIR} karakter (+ \\r\\n)`, 'periyot = 100 ms'],
      solution: [`println sona \\r\\n ekler: ${S_SATIR} + 2 = ${S_SATIR + 2} karakter.`, `${S_BAUD} baud: ${S_SATIR + 2} × 10 / ${S_BAUD} s = **${fmt(msFor(S_SATIR + 2, S_BAUD), 2)} ms** → 100 ms’nin %${fmt(msFor(S_SATIR + 2, S_BAUD), 1)}’i.`, `${th(S_HIZLI)} baud: ${fmt(msFor(S_SATIR + 2, S_HIZLI), 2)} ms → %${fmt(msFor(S_SATIR + 2, S_HIZLI), 1)}.`, `Yorum: 9600’de saniyede en çok ${fmt(S_CPS / (S_SATIR + 2), 1)} satır gönderilebilir; daha sık yazdırmak gönderme tamponunu doldurur ve \`Serial.print\` beklemeye başlar.`],
      answer: `${fmt(msFor(S_SATIR + 2, S_BAUD), 2)} ms (%${fmt(msFor(S_SATIR + 2, S_BAUD), 1)}); ${th(S_HIZLI)} baud’da ${fmt(msFor(S_SATIR + 2, S_HIZLI), 2)} ms`,
      verify: [[msFor(S_SATIR + 2, S_BAUD), 43.75, 0.001], [msFor(S_SATIR + 2, S_HIZLI), 3.646, 0.01]],
    },
    {
      kind: 'kod',
      diff: 2,
      q: '`String a = "12"; String b = "30";` iken `Serial.println(a + b);`, `Serial.println(a.toInt() + b.toInt());` ve `Serial.println(String(7) + 3);` ne yazar?',
      solution: ['`a + b`: iki metin uç uca eklenir → **1230**.', `\`a.toInt() + b.toInt()\`: 12 + 30 → **${12 + 30}** (sayı toplamı).`, '`String(7) + 3`: sol taraf `String` olduğundan 3 metin olarak eklenir → **73**.', 'Ders: `+` işlecinin anlamı soldaki/sağdaki türlere bağlıdır.'],
      answer: '1230, 42, 73',
    },
    {
      kind: 'kod',
      diff: 2,
      q: 'Seri monitörden “Kapat ” (büyük K ve sonda bir boşluk) gönderiliyor. Program `if (komut == "kapat")` ile karşılaştırıyor ve “Bilinmeyen: Kapat ” yazıyor. İki sorunu açıkla ve düzelt.',
      solution: ['`==` metinleri karakter karakter karşılaştırır. Büyük “K” ile küçük “k” farklı karakterlerdir.', 'Sondaki boşluk da bir karakterdir: “Kapat ” 6, “kapat” 5 karakterdir; eşit olamazlar.', 'Düzeltme: okuduktan sonra `komut.trim();` (boşluk/\\r gider) ve `komut.toLowerCase();` (tek biçim), en son `==`.', 'Bilinmeyen komutu geri yazdırmak hatayı görmeyi sağladı; bu satır programda kalmalı.'],
      answer: 'Büyük harf ve sondaki boşluk; `trim()` + `toLowerCase()` sonra karşılaştır.',
    },
    {
      kind: 'kod',
      diff: 2,
      q: `Program \`if (komut.startsWith("hiz ")) { int h = komut.substring(4).toInt(); Serial.println(h); }\` kullanıyor. “hiz 150”, “hiz abc” ve “hiz 75x” komutları için ne yazılır?`,
      hint: '`toInt()` baştaki rakamları okur, ilk rakam olmayan karakterde durur.',
      solution: ['Önek “hiz ” 4 karakterdir (indeks 0…3); `substring(4)` geri kalanı verir.', '“hiz 150” → "150" → **150**.', '“hiz abc” → "abc" rakamla başlamıyor → **0**. (Program 0’ı geçerli bir hız sanabilir; gerekirse ayrıca denetlenmeli.)', '“hiz 75x” → "75x" → baştaki rakamlar okunur → **75**.'],
      answer: '150, 0, 75',
    },
    {
      kind: 'kavram',
      diff: 2,
      q: 'Komut okurken neden önce `Serial.available() > 0` sorulur? Satır sonu karakteri (`\\n`) bu kalıpta hangi işi görür?',
      solution: ['`loop()` saniyede binlerce kez döner ve çoğu turda gelen veri yoktur. `available()` okunmayı bekleyen bayt sayısını verir; 0 ise okuma atlanır ve program diğer işlerine devam eder.', 'Sormadan okumaya kalkarsan okuma fonksiyonu veri gelmesini bekler (zaman aşımı, varsayılan 1 s) ve program o süre takılır.', '`\\n`, gönderilen satırın bittiğini gösterir; `readStringUntil(\'\\n\')` bu karaktere kadar olan kısmı bir komut olarak alır. Böylece “ac” ile “acil” gibi komutlar karışmaz.'],
      answer: 'available() veri yokken boşuna beklemeyi önler; \\n komutun sınırını belirler.',
    },
    {
      kind: 'tasarim',
      diff: 3,
      q: 'Seri porttan LED parlaklığını ayarlayan bir komut dili tasarla: “pwm 128” 9. pindeki LED’i o değere ayarlasın (0…255 dışına çıkmasın), “durum” son ayarlanan değeri yazsın, diğer her şeye “Bilinmeyen: …” yanıtı verilsin. Kodu ve kararlarını açıkla.',
      solution: ['Global: `int parlaklik = 0;` (son değer turlar arasında saklanmalı).', 'Okuma: `if (Serial.available() > 0) { String k = Serial.readStringUntil(\'\\n\'); k.trim(); k.toLowerCase(); … }`', 'Dal 1: `if (k.startsWith("pwm ")) { int v = constrain(k.substring(4).toInt(), 0, 255); parlaklik = v; analogWrite(9, v); Serial.println("PWM: " + String(v)); }`', 'Dal 2: `else if (k == "durum") Serial.println("PWM: " + String(parlaklik));` Dal 3: `else Serial.println("Bilinmeyen: " + k);`', 'Kararlar: önek + sayı biçimi tek komutla ad ve değer taşır; `constrain` aralık dışını kırpar; her komuta yanıt vermek kullanıcıya geri bildirim sağlar.', 'Değerlendirme: available/readStringUntil/trim kalıbı, önek ayrıştırma, sınırlama, global durum, geri bildirim.'],
      answer: '“pwm N” → startsWith + substring(4).toInt() + constrain + analogWrite; “durum” → global değeri yaz; diğerleri → Bilinmeyen.',
    },
    {
      kind: 'yorum',
      diff: 3,
      q: `Program \`loop()\` içinde \`delay(2000)\` kullanıyor. Kullanıcı bu 2 saniye içinde ${S_GELEN} karakterlik uzun bir komut gönderiyor; program uyanınca komutun sonu eksik çıkıyor. Ölçümü yorumla: kaç karakter kayboldu, neden, ne yapmalı?`,
      given: ['Uno alma tamponu = 64 bayt', `${S_BAUD} baud`],
      solution: [`${S_GELEN} karakter ${S_BAUD} baud’da ${fmt(msFor(S_GELEN, S_BAUD), 1)} ms’de gelir; yani hepsi \`delay\` bitmeden ulaşır.`, `Program bu sürede okumadığı için baytlar tamponda birikir; tampon ${S_TAMPON} bayttır, fazlası atılır: ${S_GELEN} − ${S_TAMPON} = **${S_GELEN - S_TAMPON}** karakter kaybolur. (Ayrıntı: Uno’nun halka tamponu 64 gözün 63’ünü kullanabildiği için pratikte ${S_GELEN - S_TAMPON + 1} karakter kaybolur.)`, 'Çözüm: uzun `delay` yerine `millis()` ile bloklamayan zamanlama (7.7); böylece `loop()` sık döner ve tampon düzenli boşaltılır. Ayrıca komutları kısa tutmak.'],
      answer: `≈ ${S_GELEN - S_TAMPON} karakter kaybolur (Uno’da pratikte ${S_GELEN - S_TAMPON + 1}); 64 baytlık tampon taşar. delay yerine millis kullanılmalı.`,
      verify: [[S_GELEN - S_TAMPON, 36, 0]],
    },
    {
      kind: 'hesap',
      diff: 3,
      q: `\`Serial.println("${S_LINE}");\` satırının ${S_BAUD} baud’da hattan geçmesi kaç ms sürer? \`loop()\` bu satırı her turda (beklemesiz) yazdırırsa saniyede en çok kaç satır çıkabilir?`,
      given: [`metin = "${S_LINE}"`, 'println: + \\r\\n'],
      solution: [`Karakter sayısı: ${S_LINE.length} + 2 = ${S_LINE.length + 2}.`, `Süre: ${S_LINE.length + 2} × 10 / ${S_BAUD} s = **${fmt(msFor(S_LINE.length + 2, S_BAUD), 2)} ms**.`, `En çok: 1000 / ${fmt(msFor(S_LINE.length + 2, S_BAUD), 2)} ≈ **${fmt(1000 / msFor(S_LINE.length + 2, S_BAUD), 1)} satır/s**. Daha hızlı yazdırmaya çalışmak gönderme tamponunu doldurur ve \`println\` beklemeye başlar; \`loop()\` bu hıza yavaşlar.`],
      answer: `≈ ${fmt(msFor(S_LINE.length + 2, S_BAUD), 2)} ms; ≈ ${fmt(1000 / msFor(S_LINE.length + 2, S_BAUD), 1)} satır/s`,
      verify: [[msFor(S_LINE.length + 2, S_BAUD), 17.71, 0.01], [1000 / msFor(S_LINE.length + 2, S_BAUD), S_CPS / 17, 0.0001]],
    },
  ],
};

// ================================================================= 7.7 millis
const M_SAAT = 2.25;
const M_D1 = 250;
const M_D2 = 450;
const M_ARALIK = 400;
const M_ORNEK = [0, 390, 401, 650, 805, 1210];
const M_TIMER = (() => {
  let onceki = 0;
  return M_ORNEK.map((t) => {
    const fark = t - onceki;
    const ok = fark >= M_ARALIK;
    const r = { t, onceki, fark, ok };
    if (ok) onceki = t;
    return r;
  });
})();
const M_T1 = 400;
const M_T2 = 600;
const M_SON = 3000;
const katlar = (a, son) => Array.from({ length: Math.floor(son / a) }, (_, i) => (i + 1) * a);
const gcd = (a, b) => (b ? gcd(b, a % b) : a);
const M_LCM = (M_T1 * M_T2) / gcd(M_T1, M_T2);
const M_ONCEKI = 4294966000;
const M_SIMDI = 1500;
const M_FARK = wrapU32(M_SIMDI - M_ONCEKI);
const M_AR = 3000;
const M_TOPLAM = wrapU32(M_ONCEKI + M_AR);
const M_ERKEN = 4294966500;
const M_TUR = 85000;

const MILLIS = {
  id: 'l7-millis',
  intro: [
    { h: 'delay() programı dondurur' },
    { p: '`delay(500)` süresince işlemci başka hiçbir şey yapmaz: buton okunmaz, seri komut işlenmez, diğer LED bekler. İki LED’i `delay(500)` ve `delay(300)` ile çevirmeye çalışan bir `loop()` turu 500 + 300 = 800 ms sürer ve **her LED 800 ms’de bir** değişir; istenen hızların hiçbiri elde edilmez.' },
    { h: '“Saate bak, vakti geldiyse yap” kalıbı' },
    { code: 'unsigned long onceki = 0;\nconst unsigned long ARALIK = 500;\n\nvoid loop() {\n  if (millis() - onceki >= ARALIK) {\n    onceki = millis();      // son yapılma anını güncelle\n    // işi yap\n  }\n  // burası beklemeden çalışmaya devam eder\n}' },
    { steps: ['**Saate bak:** `millis()` kart açıldığından beri geçen milisaniyeyi verir.', '**Farkı al:** şimdi − son yapılma anı = geçen süre.', '**Karşılaştır:** geçen süre ≥ aralık ise işi yap ve `onceki`’yi güncelle; değilse hiçbir şey yapmadan geç.'] },
    { p: 'Her işin kendi `onceki` değişkeni ve aralığı olur; `loop()` saniyede binlerce kez döner ve sırası gelen iş çalışır. İki zamanlayıcı ilk kez aralıklarının **en küçük ortak katında** aynı turda tetiklenir.' },
    { formula: 'taşma süresi = 2³² ms ≈ 49,7 gün   (micros: 2³² µs ≈ 71,6 dk)', where: '`millis()` `unsigned long` döndürür. Zaman değişkenleri de `unsigned long` olmalı: `int` 32 767 ms ≈ 33 s’de taşar. İşaretsiz çıkarma (`simdi - onceki`) sayaç sıfıra döndüğünde bile geçen gerçek süreyi verir; `millis() >= onceki + aralik` biçimi ise taşmada bozulur.' },
    { box: 'mistake', text: '`onceki`’yi güncellemeyi unutmak (ilk aralıktan sonra iş her turda yapılır), `onceki`’yi `int` ya da `loop()` içinde yerel tanımlamak, `>=` yerine `==` yazmak (tam o milisaniye kaçarsa iş hiç yapılmaz) ve kalıbın yanında bir `delay` bırakmak en sık hatalardır.' },
  ],
  questions: [
    {
      kind: 'kavram',
      diff: 1,
      q: '`delay(1000)` içeren bir programda butona basıldığında tepki neden gecikir? `millis()` kalıbı bu sorunu nasıl çözer?',
      solution: ['`delay` boyunca işlemci yalnızca bekler; `loop()` dönmediği için butonu okuyan satır çalışmaz. Basış, gecikme bitene kadar (en kötü 1 s) fark edilmez; kısa bir basış tümden kaçabilir.', '`millis()` kalıbında program beklemez: her turda “vakti geldi mi?” diye sorar, gelmediyse hemen diğer işlere geçer.', '`loop()` saniyede binlerce kez döndüğü için buton da her turda okunur; tepki süresi milisaniyenin altına iner.'],
      answer: 'delay kartı bloklar; millis kalıbı bekleme yerine her turda saati kontrol ederek diğer işleri sürdürür.',
    },
    {
      kind: 'hesap',
      diff: 1,
      q: `Kart açıldıktan ${fmt(M_SAAT, 2)} saat (2 saat 15 dk) sonra \`millis()\` kaç döndürür? Bu değer \`int\` bir değişkene sığar mı?`,
      given: ['1 saat = 3600 s', '1 s = 1000 ms'],
      solution: [`${fmt(M_SAAT, 2)} × 3600 × 1000 = **${th(M_SAAT * 3600000)} ms**.`, `\`int\` en çok ${th(INT_MAX)} tutar; sığmaz. \`unsigned long\` (en çok ${th(U32 - 1)}) gerekir.`],
      answer: `${th(M_SAAT * 3600000)}; int’e sığmaz`,
      verify: [[M_SAAT * 3600000, (2 * 60 + 15) * 60000, 0]],
    },
    {
      kind: 'hesap',
      diff: 1,
      q: `\`loop()\` içinde: 13’ü çevir, \`delay(${M_D1})\`, 11’i çevir, \`delay(${M_D2})\`. Her LED kaç ms’de bir değişir? Bir LED’in tam yanıp sönme periyodu ve frekansı nedir?`,
      given: [`delay 1 = ${M_D1} ms`, `delay 2 = ${M_D2} ms`],
      solution: [`Bir tur: ${M_D1} + ${M_D2} = ${M_D1 + M_D2} ms; her LED turda bir kez değişir → **${M_D1 + M_D2} ms’de bir**.`, `Tam periyot iki değişimdir: 2 × ${M_D1 + M_D2} = **${2 * (M_D1 + M_D2)} ms**.`, `Frekans: 1 / ${fmt((2 * (M_D1 + M_D2)) / 1000, 1)} s ≈ **${fmt(1000 / (2 * (M_D1 + M_D2)), 3)} Hz**. 11. pin, 13’e göre ${M_D1} ms kaydırılmış olarak aynı hızda değişir.`],
      answer: `${M_D1 + M_D2} ms’de bir; periyot ${2 * (M_D1 + M_D2)} ms, ≈ ${fmt(1000 / (2 * (M_D1 + M_D2)), 3)} Hz`,
      verify: [[1000 / (2 * (M_D1 + M_D2)), 0.7143, 0.001]],
    },
    {
      kind: 'hesap',
      diff: 2,
      q: '`millis()` (2³² ms) kaç günde bir, `micros()` (2³² µs) kaç dakikada bir sıfıra döner?',
      given: ['2³² = 4 294 967 296'],
      solution: [`millis: ${th(U32)} ms / (86 400 000 ms/gün) = **${fmt(U32 / 86400000, 2)} gün**.`, `micros: ${th(U32)} µs = ${fmt(U32 / 1e6, 1)} s → / 60 = **${fmt(U32 / 6e7, 1)} dk**.`, 'Çıkarmalı kalıp her ikisinde de taşmadan etkilenmez.'],
      answer: `≈ ${fmt(U32 / 86400000, 1)} gün; ≈ ${fmt(U32 / 6e7, 1)} dk`,
      verify: [[U32 / 86400000, 49.71, 0.001], [U32 / 6e7, 71.58, 0.001]],
    },
    {
      kind: 'kod',
      diff: 2,
      q: `\`onceki = 0\`, aralık ${M_ARALIK} ms olan kalıp, \`millis()\` şu anlarda okununca hangilerinde işi yapar? Okuma anları: ${M_ORNEK.join(', ')} ms.`,
      hint: 'Her tetiklemede `onceki` o anki millis olur.',
      solution: [...M_TIMER.map((r) => `t = ${r.t}: fark = ${r.t} − ${r.onceki} = ${r.fark} → ${r.ok ? `**evet**, iş yapılır, onceki = ${r.t}` : 'hayır'}.`), `Toplam ${M_TIMER.filter((r) => r.ok).length} tetikleme. Dikkat: \`onceki = millis()\` gerçek anı alır; aralar ${M_ARALIK}’ün biraz üstünde kalır (kayma). Kaymasız istenirse \`onceki += ARALIK\` yazılır.`],
      answer: `${M_TIMER.filter((r) => r.ok).map((r) => r.t).join(', ')} ms’de (${M_TIMER.filter((r) => r.ok).length} kez)`,
      verify: [[M_TIMER.filter((r) => r.ok).length, 3, 0]],
    },
    {
      kind: 'kod',
      diff: 2,
      q: `Bu kod LED’i saniyede bir çevirmek istiyor ama 1 saniyeden sonra LED yarı parlak, sürekli yanıyor gibi görünüyor. Hatayı bul.${C(`unsigned long onceki = 0;
bool led = false;
void loop() {
  if (millis() - onceki >= 1000) {
    led = !led;
    digitalWrite(13, led);
  }
}`)}`,
      solution: ['`onceki` hiç güncellenmiyor; 0’da kalıyor.', '1000 ms’den sonra `millis() - 0 >= 1000` **her turda** doğrudur; LED her turda (saniyede binlerce kez) çevrilir.', 'Göz bu hızlı aç/kapamayı ortalama olarak, yaklaşık yarı parlak bir ışık olarak görür.', 'Düzeltme: `if` içine `onceki = millis();` eklemek.'],
      answer: '`onceki = millis();` eksik; koşul hep doğru kalıyor.',
    },
    {
      kind: 'hesap',
      diff: 2,
      q: `İki bağımsız zamanlayıcı: LED A ${M_T1} ms’de, LED B ${M_T2} ms’de bir değişiyor. İlk ${M_SON} ms içinde her biri kaç kez değişir? İlk kez ne zaman aynı turda değişirler?`,
      given: [`A = ${M_T1} ms`, `B = ${M_T2} ms`, `süre = ${M_SON} ms`],
      solution: [`A: ${katlar(M_T1, M_SON).join(', ')} → **${katlar(M_T1, M_SON).length}** değişim.`, `B: ${katlar(M_T2, M_SON).join(', ')} → **${katlar(M_T2, M_SON).length}** değişim.`, `Ortak ilk an: ${M_T1} ile ${M_T2}’ün en küçük ortak katı = **${M_LCM} ms**.`, 'delay ile yazılsaydı iki LED birbirini bekler, ikisi de aynı (toplam) periyotla değişirdi.'],
      answer: `A ${katlar(M_T1, M_SON).length}, B ${katlar(M_T2, M_SON).length} kez; ilk çakışma ${M_LCM} ms`,
      verify: [[M_LCM, katlar(M_T1, M_SON).find((t) => t % M_T2 === 0), 0], [katlar(M_T1, M_SON).length, Math.floor(M_SON / M_T1), 0]],
    },
    {
      kind: 'kod',
      diff: 3,
      q: `Kart 49 gündür açık. \`onceki = ${M_ONCEKI}\` iken sayaç sıfıra döndü ve şimdi \`millis() = ${M_SIMDI}\`. (a) \`unsigned long fark = simdi - onceki;\` kaç verir? (b) Aynı \`onceki\` ile, sayaç **henüz dönmeden** \`millis() = ${M_ERKEN}\` iken \`if (millis() >= onceki + ${M_AR})\` koşulu neden yanlışlıkla doğru çıkar?`,
      given: ['unsigned long: 0 … 2³² − 1', `2³² = ${th(U32)}`],
      solution: [`(a) Gerçekte geçen: dönüşe kalan ${th(U32 - M_ONCEKI)} ms + ${M_SIMDI} ms = ${th(U32 - M_ONCEKI + M_SIMDI)} ms.`, `İşaretsiz çıkarma: ${M_SIMDI} − ${M_ONCEKI} negatif olurdu; 2³² eklenerek sarar → **${M_FARK}**. İki yol aynı: çıkarma doğru süreyi verir.`, `(b) \`onceki + ${M_AR}\` = ${th(M_ONCEKI + M_AR)} sığmaz, sarar → ${M_TOPLAM}.`, `Koşul \`${M_ERKEN} >= ${M_TOPLAM}\` doğru olur; oysa yalnızca ${M_ERKEN - M_ONCEKI} ms geçmiştir. İş erken (ve sonraki her turda) yapılır. Çıkarmalı biçim bu yüzden tercih edilir.`],
      answer: `(a) ${M_FARK} ms; (b) toplam ${M_TOPLAM}’e sarar, koşul ${M_ERKEN - M_ONCEKI} ms sonra doğru olur.`,
      verify: [[M_FARK, U32 - M_ONCEKI + M_SIMDI, 0], [M_TOPLAM, M_ONCEKI + M_AR - U32, 0]],
    },
    {
      kind: 'yorum',
      diff: 2,
      q: 'Bir öğrenci kalıbı `if (millis() - onceki == 500)` diye yazmış; LED bazen hiç değişmiyor, bazen düzenli çalışıyor. Bu gözlemi yorumla.',
      solution: ['`==` yalnızca farkın **tam** 500 olduğu turda doğrudur.', '`loop()` turu bazen 1 ms’den uzun sürer (seri yazdırma, analogRead vb.). Fark 499’dan 501’e atlarsa 500 hiç okunmaz ve koşul bir daha asla doğru olmaz (fark büyümeye devam eder).', '`loop()` çok kısa olduğunda her milisaniye yakalanır ve program çalışıyor görünür; bu yüzden hata “bazen” ortaya çıkar.', 'Çözüm: `>=` gecikmeyi tolere eder; geç kalınsa bile iş bir sonraki turda yapılır.'],
      answer: '`==` tam milisaniyeyi kaçırınca bir daha tutmaz; `>=` gerekli.',
    },
    {
      kind: 'tasarim',
      diff: 3,
      q: 'Tek programda üç iş: (1) LED 13 saniyede bir yanıp sönsün (500 ms yanık / 500 ms sönük), (2) her 2 saniyede bir A0 okuması seri porta yazılsın, (3) pin 2’deki buton basılıyken LED 12 hemen yansın. `delay` kullanmadan tasarla.',
      solution: ['Global: `unsigned long oncekiLed = 0, oncekiRapor = 0; bool led = false;`', 'İş 1: `if (millis() - oncekiLed >= 500) { oncekiLed = millis(); led = !led; digitalWrite(13, led); }` (her değişim 500 ms → periyot 1 s).', 'İş 2: `if (millis() - oncekiRapor >= 2000) { oncekiRapor = millis(); Serial.println(analogRead(A0)); }`', 'İş 3: `digitalWrite(12, digitalRead(2) == LOW);` (INPUT_PULLUP: basılı = LOW) — zamanlayıcısı yok, her turda çalışır.', '`setup()`: pinMode’lar, `pinMode(2, INPUT_PULLUP)`, `Serial.begin(9600)`.', 'Değerlendirme: her işe ayrı `onceki`, `unsigned long`, çıkarmalı koşul, bloklamayan buton okuması.'],
      answer: 'İki ayrı millis zamanlayıcısı (500 ms, 2000 ms) + her turda buton okuması; hiç delay yok.',
    },
    {
      kind: 'yorum',
      diff: 3,
      q: `“Tur/s” ölçümü ${th(M_TUR)} gösteriyor. Bir tur ortalama kaç µs sürüyor? Öğrenci \`loop()\`’a \`delay(5)\` ekleyince sayı yaklaşık 200’e düşüyor; bunu yorumla ve butona tepki süresine etkisini söyle.`,
      solution: [`Bir tur: 1 / ${th(M_TUR)} s = ${fmt(1e6 / M_TUR, 2)} µs.`, `\`delay(5)\` ile her tur en az 5 ms sürer: 1000 / 5 = ${1000 / 5} tur/s civarı (kodun kendi süresi yüzünden biraz altı). Ölçüm bununla uyumlu.`, `Butona tepki: delay’siz en kötü ≈ ${fmt(1e6 / M_TUR, 0)} µs; delay(5) ile en kötü ≈ 5 ms. İnsan için ikisi de fark edilmez ama 5 ms’den kısa sinyaller (ör. hızlı sensör darbeleri) artık kaçabilir.`, 'Sonuç: tur süresi, programın her işe ne sıklıkla bakabildiğini belirler.'],
      answer: `≈ ${fmt(1e6 / M_TUR, 1)} µs/tur; delay(5) ile ≈ 200 tur/s ve en kötü 5 ms tepki.`,
      verify: [[1e6 / M_TUR, 11.76, 0.01]],
    },
  ],
};

// ================================================================= 7.8 Buton
const B_R = 35000; // Ω, iç pull-up (tipik 20–50 kΩ)
const B_RD = 10000;
const B_SEQ = ['H', 'L', 'L', 'H', 'H', 'L', 'H', 'L', 'L', 'L', 'H'];
const fallEdges = (seq, prev = 'H') => seq.reduce((n, v, i) => n + (v === 'L' && (i ? seq[i - 1] : prev) === 'H' ? 1 : 0), 0);
const riseEdges = (seq, prev = 'H') => seq.reduce((n, v, i) => n + (v === 'H' && (i ? seq[i - 1] : prev) === 'L' ? 1 : 0), 0);
const B_TUR = 20000;
const B_SURE = 0.15;
const B_SIC = [200, 202, 205, 209, 214];
const B_BEKLE = 30;
const B_SIC_DUSEN = Math.ceil(B_SIC.length / 2); // HIGH'dan başlayınca her ikinci değişim düşen kenar
const B_SIC_DUSEN2 = (() => {
  let lvl = 'H';
  let n = 0;
  for (let i = 0; i < B_SIC.length; i++) {
    const yeni = lvl === 'H' ? 'L' : 'H';
    if (yeni === 'L') n++;
    lvl = yeni;
  }
  return n;
})();
const B_DB = 50;
const B_SICRAMA = 8;

const BUTON = {
  id: 'l7-buton',
  intro: [
    { h: 'Pull-up: boşta kalan pin' },
    { p: 'Hiçbir yere bağlı olmayan giriş pini kararsızdır (yüzer): gürültüye göre rastgele 0 ya da 1 okunur. `pinMode(2, INPUT_PULLUP)` kartın içindeki bir direnci (tipik 20–50 kΩ) devreye alıp pini 5 V’a çeker. Buton pin ile GND arasındadır: bırakılmışken **HIGH**, basılıyken pin GND’ye bağlanır ve **LOW** okunur (ters mantık).' },
    { formula: 'I = V / R   (basılıyken pull-up direncinden geçen akım)', where: 'V = 5 V, R = pull-up direnci. 35 kΩ için ≈ 0,14 mA: çok küçük, butona ve pine zarar vermez. Dış pull-down (direnç GND’ye, buton 5 V’a) kullanılırsa mantık düzdür: basılı = HIGH.' },
    { h: 'Durum mu, olay mı?' },
    { p: '**Durum** pinin şu anki düzeyidir ve uzun sürer; **olay** durumun değiştiği andır, tek bir turda olur. Butona yarım saniye basılı tutunca `loop()` binlerce kez döner ve `digitalRead(2) == LOW` binlerce kez doğrudur. Bir basışı bir kez saymak için **kenar** yakalanır: şimdiki okuma LOW **ve** önceki okuma HIGH (düşen kenar = basış). Ters yön (LOW → HIGH) yükselen kenardır = bırakma.' },
    { code: 'int durum = digitalRead(2);\nif (durum == LOW && onceki == HIGH) {\n  sayi++;              // yeni basış\n}\nonceki = durum;        // her turun sonunda, koşulsuz' },
    { h: 'Sıçrama (bounce) ve debounce' },
    { p: 'Gerçek kontaklar basılırken birkaç milisaniye açılıp kapanır; hızlı kart bu sıçramaların her birini ayrı basış sayar. Debounce: ham okuma her değiştiğinde bir kronometre sıfırlanır (`degisimZamani = millis()`); okuma **BEKLE** (ör. 50 ms) boyunca değişmezse **kararlı** durum olarak kabul edilir ve kenar bu kararlı durumda aranır. Kabul anı ≈ son sıçrama + BEKLE’dir.' },
    { table: { head: ['Değişken', 'Görevi'], rows: [['`sonOkuma`', 'önceki turdaki ham okuma'], ['`degisimZamani`', 'ham okumanın son değiştiği an'], ['`kararli`', 'BEKLE süresince sabit kalmış, güvenilen durum'], ['`BEKLE`', 'kabul için gereken sabit kalma süresi']] } },
    { box: 'mistake', text: '`onceki = durum;` satırını `if` içine yazmak (onceki LOW’da takılır, ikinci basış görülmez); sıçramayı `delay(50)` ile gidermek (kart her basışta kör olur); `INPUT` yazıp dış direnç bağlamamak (hayalet basışlar).' },
  ],
  questions: [
    {
      kind: 'kavram',
      diff: 1,
      q: 'Buton programında **durum** ile **olay** arasındaki fark nedir? Başlangıç kodu neden tek basışta sayıyı yüzlerce artırıyor?',
      solution: ['Durum: butonun şu an basılı olup olmadığı (LOW/HIGH); basılı tutulduğu sürece aynı kalır.', 'Olay: durumun değiştiği an (basıldığı ya da bırakıldığı an); yalnızca bir turda olur.', 'Başlangıç kodu `if (digitalRead(2) == LOW) sayi++;` ile **durumu** sayıyor; basılı kalınan her `loop()` turunda bir artış olur. Tur süresi mikrosaniyeler mertebesinde olduğundan kısa bir basış bile yüzlerce tur sürer.', 'Doğrusu: önceki okumayı saklayıp yalnızca HIGH → LOW geçişinde saymak.'],
      answer: 'Durum sürer, olay anlıktır; kod durumu saydığı için her basılı turda artış oluyor.',
    },
    {
      kind: 'hesap',
      diff: 1,
      q: `INPUT_PULLUP direnci ${B_R / 1000} kΩ kabul edilirse buton basılıyken dirençten geçen akım ve harcanan güç ne olur?`,
      given: ['V = 5 V', `R = ${B_R / 1000} kΩ (tipik iç pull-up 20–50 kΩ)`],
      solution: [`Basılıyken pin 0 V, direncin uçları arasında 5 V vardır.`, `I = V / R = 5 / ${th(B_R)} = ${fmt((5 / B_R) * 1000, 3)} mA.`, `P = V × I = 5 × ${fmt((5 / B_R) * 1000, 3)} mA = **${fmt((25 / B_R) * 1000, 3)} mW**.`, 'Değerler çok küçük; buton uzun süre basılı kalsa bile sorun yoktur.'],
      answer: `≈ ${fmt((5 / B_R) * 1000, 2)} mA, ≈ ${fmt((25 / B_R) * 1000, 2)} mW`,
      verify: [[(5 / B_R) * 1000, 0.1429, 0.001], [(25 / B_R) * 1000, 0.7143, 0.001]],
    },
    {
      kind: 'kod',
      diff: 1,
      q: `Art arda turlarda pin şu değerleri okuyor (H = HIGH, L = LOW): ${B_SEQ.join(' ')}. \`onceki\` başlangıçta HIGH. Düşen kenarı sayan kod kaç basış sayar? Yükselen kenarı sayan kod kaç bırakma sayar?`,
      solution: ['Her turda “şimdi L ve önceki H mi?” diye sor.', `Düşen kenarlar (H → L) ${B_SEQ.map((v, i) => (v === 'L' && (i ? B_SEQ[i - 1] : 'H') === 'H' ? i + 1 : null)).filter(Boolean).join('., ')}. turlarda → **${fallEdges(B_SEQ)}** basış.`, `Yükselen kenarlar (L → H) ${B_SEQ.map((v, i) => (v === 'H' && (i ? B_SEQ[i - 1] : 'H') === 'L' ? i + 1 : null)).filter(Boolean).join('., ')}. turlarda → **${riseEdges(B_SEQ)}** bırakma.`, `L ${B_SEQ.filter((v) => v === 'L').length} turda okunduğu halde basış sayısı ${fallEdges(B_SEQ)}’tür: olay sayılıyor, durum değil.`],
      answer: `${fallEdges(B_SEQ)} basış, ${riseEdges(B_SEQ)} bırakma`,
      verify: [[fallEdges(B_SEQ), 3, 0], [riseEdges(B_SEQ), 3, 0]],
    },
    {
      kind: 'hesap',
      diff: 2,
      q: `Durumu sayan hatalı kodda \`loop()\` saniyede ${th(B_TUR)} tur dönüyor. Butona ${fmt(B_SURE, 2)} s basılı tutulursa sayı kaç artar? Kenar algılayan kod kaç artırır?`,
      given: [`tur hızı = ${th(B_TUR)} tur/s`, `basılı süre = ${fmt(B_SURE, 2)} s`],
      solution: [`Basılı geçen tur: ${th(B_TUR)} × ${fmt(B_SURE, 2)} = **${th(B_TUR * B_SURE)}**; her biri bir artış.`, 'Kenar algılayan kod: tek bir HIGH → LOW geçişi var → **1**.', 'Hatalı kodun sonucu basılı tutma süresine göre her seferinde değişir; güvenilmezdir.'],
      answer: `≈ ${th(B_TUR * B_SURE)}; kenar algılamada 1`,
      verify: [[B_TUR * B_SURE, 3000, 0]],
    },
    {
      kind: 'kavram',
      diff: 2,
      q: '`pinMode(2, INPUT)` yazıp hiç direnç bağlamadan butonu pin 2 ile GND arasına bağlarsan ne gözlersin? `INPUT_PULLUP` bunu nasıl çözer ve neden “basılı = LOW” olur?',
      solution: ['Buton bırakılmışken pin hiçbir yere bağlı değildir (yüzer); gürültü ve elin yakınlığı bile okumayı değiştirir. Rastgele HIGH/LOW ve **hayalet basışlar** görülür.', '`INPUT_PULLUP` pini iç dirençle 5 V’a çeker: bırakılmışken net bir HIGH okunur.', 'Basınca pin doğrudan GND’ye bağlanır; direnç yalnızca küçük bir akım geçirir, pin 0 V olur → LOW.', 'Bu yüzden mantık terstir: basış = düşen kenar (HIGH → LOW).'],
      answer: 'Yüzen giriş rastgele okur; pull-up bırakılınca HIGH’ı garanti eder, basınca pin GND’ye iner (LOW).',
    },
    {
      kind: 'hesap',
      diff: 2,
      q: `Buton 5 V ile pin 2 arasına, ${B_RD / 1000} kΩ’luk dış direnç pin 2 ile GND arasına (pull-down) bağlanıyor (\`pinMode(2, INPUT)\`). Bırakılmışken ve basılıyken ne okunur? Basılıyken dirençten geçen akım ve güç kaçtır?`,
      given: ['V = 5 V', `R = ${B_RD / 1000} kΩ`],
      solution: ['Bırakılmışken pin direnç üzerinden GND’dedir → **LOW**. Basılıyken pin 5 V’a bağlanır → **HIGH** (düz mantık).', `I = 5 / ${th(B_RD)} = **${fmt((5 / B_RD) * 1000, 2)} mA**.`, `P = 5 × ${fmt((5 / B_RD) * 1000, 2)} mA = **${fmt((25 / B_RD) * 1000, 2)} mW**.`, 'Bu bağlantıda basış yükselen kenardır: koşul `durum == HIGH && onceki == LOW` olur.'],
      answer: `bırakık LOW, basılı HIGH; ${fmt((5 / B_RD) * 1000, 2)} mA, ${fmt((25 / B_RD) * 1000, 2)} mW`,
      verify: [[(5 / B_RD) * 1000, 0.5, 0], [(25 / B_RD) * 1000, 2.5, 0]],
    },
    {
      kind: 'kod',
      diff: 2,
      q: `Bu kod ilk basışı sayıyor ama sonrakileri hiç saymıyor. Neden?${C(`int durum = digitalRead(2);
if (durum == LOW && onceki == HIGH) {
  sayi++;
  onceki = durum;
}`)}`,
      solution: ['`onceki` yalnızca basış anında güncelleniyor ve LOW oluyor.', 'Buton bırakılınca durum HIGH olur ama `if` doğru olmadığı için `onceki` LOW’da kalır.', 'Sonraki basışta `onceki == HIGH` hiç sağlanmaz; koşul bir daha doğru olmaz.', 'Düzeltme: `onceki = durum;` satırını `if` bloğunun **dışına**, turun sonuna taşı; her turda koşulsuz çalışsın.'],
      answer: '`onceki = durum;` if içinde; LOW’da takılıyor. Satır if dışına alınmalı.',
    },
    {
      kind: 'kod',
      diff: 2,
      q: `Bir basışta ham okuma ${B_SIC.join(', ')} ms anlarında değişiyor (HIGH’dan başlıyor), sonra LOW’da sabit kalıyor. BEKLE = ${B_BEKLE} ms olan debounce kodu basışı yaklaşık ne zaman kabul eder? Debounce olmasaydı kenar algılayan kod kaç basış sayardı?`,
      given: [`değişim anları: ${B_SIC.join(', ')} ms`, `BEKLE = ${B_BEKLE} ms`],
      solution: [`Değişimler arası en uzun süre ${Math.max(...B_SIC.slice(1).map((t, i) => t - B_SIC[i]))} ms; hiçbiri ${B_BEKLE} ms’ye ulaşmaz, ara değerler kabul edilmez.`, `Son değişim ${B_SIC[B_SIC.length - 1]} ms; koşul \`millis() - degisimZamani > ${B_BEKLE}\` → kabul ≈ ${B_SIC[B_SIC.length - 1]} + ${B_BEKLE} = **${B_SIC[B_SIC.length - 1] + B_BEKLE} ms**’den hemen sonra; 1 basış sayılır.`, `Debounce’suz: HIGH’dan başlayan ${B_SIC.length} değişimin 1., 3. ve 5.’si H → L’dir: ${B_SIC.filter((_, i) => i % 2 === 0).join(', ')} ms → **${B_SIC_DUSEN}** basış.`],
      answer: `≈ ${B_SIC[B_SIC.length - 1] + B_BEKLE} ms’de 1 basış; debounce’suz ${B_SIC_DUSEN}`,
      verify: [[B_SIC_DUSEN, B_SIC_DUSEN2, 0], [B_SIC[B_SIC.length - 1] + B_BEKLE, 244, 0]],
    },
    {
      kind: 'yorum',
      diff: 3,
      q: `Debounce süresi üç farklı değerle deneniyor: 2 ms’de ara sıra çift sayım oluyor, ${B_DB} ms’de sorun yok, 1000 ms’de hızlı basışlar hiç sayılmıyor. Bu ölçümleri yorumla. ${B_DB} ms ile saniyede en çok kaç basış güvenle sayılabilir?`,
      solution: ['2 ms: sıçramalar bazen 2 ms’den uzun aralıklarla gelir; ara bir düzey “kararlı” sanılır ve fazladan kenar oluşur → çift sayım.', `${B_DB} ms: tipik sıçrama süresinden (birkaç ms) uzun, insan tepkisinden kısa; yalnızca gerçek basışlar geçer.`, '1000 ms: basış ve bırakma ayrı ayrı 1 s sabit kalmalı; hızlı basışta düzey bu kadar uzun sabit kalmaz, basış kaybolur.', `Bir basış = basılı kararlılık (≥ ${B_DB} ms) + bırakık kararlılık (≥ ${B_DB} ms) → en kısa çevrim ${2 * B_DB} ms → en çok **${1000 / (2 * B_DB)} basış/s**.`, 'Kural: BEKLE, sıçrama süresinden uzun; istenen en hızlı basış çevriminin yarısından kısa seçilir.'],
      answer: `Kısa süre sıçramayı geçirir, uzun süre hızlı basışı yutar; ${B_DB} ms ile ≈ ${1000 / (2 * B_DB)} basış/s.`,
      verify: [[1000 / (2 * B_DB), 10, 0]],
    },
    {
      kind: 'tasarim',
      diff: 3,
      q: 'Tek butonla iki işlev tasarla: **kısa basış** (1 s’den kısa) LED 13’ü aç/kapasın, **uzun basış** (≥ 1 s) sayacı sıfırlayıp seri porta “SIFIRLANDI” yazsın. Kenarları ve `millis()`’i nasıl kullanırsın?',
      solution: ['Global: `int onceki = HIGH; unsigned long basmaAni = 0; bool led = false; int sayi = 0;` (debounce eklenmiş kararlı okuma üzerinde çalışmak en iyisidir).', 'Düşen kenarda (basış): `basmaAni = millis();` — yalnızca zamanı kaydet, henüz karar verme.', 'Yükselen kenarda (bırakma): `unsigned long sure = millis() - basmaAni;` → `if (sure >= 1000) { sayi = 0; Serial.println("SIFIRLANDI"); } else { led = !led; digitalWrite(13, led); sayi++; }`', 'Karar bırakma anında verilir; çünkü basış anında basışın ne kadar süreceği bilinmez.', 'İyileştirme: uzun basışı bırakmayı beklemeden bildirmek için basılıyken `millis() - basmaAni >= 1000` olduğunda bir kez tetikleyen bayrak kullanılabilir.', 'Değerlendirme: iki kenarın ayrı kullanımı, süre ölçümü, kararın bırakmada verilmesi, debounce farkındalığı.'],
      answer: 'Basışta zamanı kaydet, bırakmada süreyi ölç: ≥ 1000 ms sıfırla, kısaysa LED’i çevir.',
    },
    {
      kind: 'hesap',
      diff: 3,
      q: `Kullanıcı t = 0’da basıyor; kontak sıçraması en fazla ${B_SICRAMA} ms sürüyor. BEKLE = ${B_DB} ms iken basış en geç ne zaman kabul edilir? Tasarım, basışın 30 ms içinde kabul edilmesini istiyorsa BEKLE hangi aralıkta seçilmelidir?`,
      given: [`sıçrama ≤ ${B_SICRAMA} ms`, `BEKLE = ${B_DB} ms`, 'istenen tepki ≤ 30 ms'],
      solution: [`Son sıçrama en geç ${B_SICRAMA} ms’de biter; kabul ≈ ${B_SICRAMA} + ${B_DB} = **${B_SICRAMA + B_DB} ms**.`, `Tepki = sıçrama + BEKLE ≤ 30 ms → BEKLE ≤ 30 − ${B_SICRAMA} = ${30 - B_SICRAMA} ms.`, `Sıçramanın kararlı sanılmaması için BEKLE, sıçramalar arası boşluktan uzun olmalı; güvenli tarafta sıçrama süresinden (${B_SICRAMA} ms) uzun seçilir.`, `Aralık: yaklaşık **${B_SICRAMA} ms < BEKLE ≤ ${30 - B_SICRAMA} ms** (ör. 15 ms).`],
      answer: `${B_SICRAMA + B_DB} ms; BEKLE ≈ ${B_SICRAMA}…${30 - B_SICRAMA} ms`,
      verify: [[B_SICRAMA + B_DB, 58, 0], [30 - B_SICRAMA, 22, 0]],
    },
  ],
};

// ================================================================= 7.9 Durum makinesi
const Z_SURE = { KIRMIZI: 4000, YESIL: 3000, SARI: 1000 };
const Z_SIRA = ['KIRMIZI', 'YESIL', 'SARI'];
const Z_PER = Z_SIRA.reduce((a, d) => a + Z_SURE[d], 0);
const Z_T = 21500;
const durumAt = (t) => {
  let k = t % Z_PER;
  let bas = t - k;
  for (const d of Z_SIRA) {
    if (k < Z_SURE[d]) return { d, giris: bas, gecen: k };
    k -= Z_SURE[d];
    bas += Z_SURE[d];
  }
  return null;
};
const Z_AT = durumAt(Z_T);
const KAPI = [['ACILIYOR', 2000], ['ACIK', 5000], ['KAPANIYOR', 2000]];
const KAPI_T = 7500;
const kapiAt = (t) => {
  let bas = 0;
  for (const [d, s] of KAPI) {
    if (t < bas + s) return { d, giris: bas };
    bas += s;
  }
  return { d: 'KAPALI', giris: bas };
};
const KAPI_AT = kapiAt(KAPI_T);
const Z_DERS = 1000 + 1000 + 500; // dersteki trafik ışığı
const Z_SATIR = (3600000 / Z_DERS) * 3;

const DURUM = {
  id: 'l7-durum',
  intro: [
    { h: 'Durum makinesi' },
    { p: 'Durum makinesi, sistemin her an **yalnızca bir** durumda olduğu ve belli koşullarda bir sonrakine **geçtiği** bir tasarımdır: trafik ışığı (KIRMIZI → YEŞİL → SARI), çamaşır makinesi, asansör. Kod yazmadan önce bir **durum diyagramı** (daire = durum, ok = geçiş, okun üstü = koşul) ya da tablo çizilir; kod bu tablonun satır satır çevirisidir.' },
    { table: { head: ['Durum', 'Işıklar (13, 12, 11)', 'Çıkış koşulu', 'Sonraki'], rows: [['KIRMIZI', '1, 0, 0', '1000 ms geçti', 'YESIL'], ['YESIL', '0, 0, 1', '1000 ms geçti', 'SARI'], ['SARI', '0, 1, 0', '500 ms geçti', 'KIRMIZI']] } },
    { h: 'enum ve switch' },
    { p: '`enum Durum { KIRMIZI, YESIL, SARI };` sayılara ad verir: değerler 0’dan başlar (0, 1, 2); bir ada değer verilirse sonrakiler oradan devam eder (`enum { A, B = 5, C }` → C = 6). Durum değişkeni (`Durum durum = KIRMIZI;`) **global** olmalıdır: `loop()` her turda baştan çalışır, makinenin hangi durumda kaldığını hatırlaması gerekir.' },
    { code: 'switch (durum) {\n  case KIRMIZI:\n    isiklar(1, 0, 0);\n    if (millis() - giris >= 1000) gec(YESIL);\n    break;\n  case YESIL: ... break;\n  default: break;\n}' },
    { p: '`switch`, değeri eşleşen `case` satırına atlar ve **`break` görene kadar** aşağı doğru çalışır; `break` unutulursa sonraki case’in kodu da çalışır (düşme, fall-through). Hiçbir case eşleşmezse varsa `default` çalışır. Süreli geçiş için duruma giriş anı saklanır (`giris = millis();`) ve `millis() - giris` ile karşılaştırılır; geçişte hem `durum` hem `giris` güncellenir (bir `gec()` fonksiyonu ikisini birlikte yapar).' },
    { formula: 'çevrim süresi T = Σ durum süreleri;   t anındaki konum = t mod T', where: 'Dersteki ışık için T = 1000 + 1000 + 500 = 2500 ms. Bir durumun payı = süresi / T.' },
    { box: 'mistake', text: 'Durum değişkenini `loop()` içinde tanımlamak (makine ilk durumdan çıkamaz), geçişte `giris`’i yenilememek (makine durumların üzerinden durmadan atlar), `break` unutmak (yanlış ışıklar).' },
  ],
  questions: [
    {
      kind: 'kavram',
      diff: 1,
      q: 'Durum makinesi nedir? Günlük hayattan bir örnek ver; durumlarını ve en az iki geçiş koşulunu yaz.',
      solution: ['Durum makinesi: sınırlı sayıda durumdan oluşan, her an yalnızca birinde bulunan ve koşullar sağlanınca durum değiştiren sistem modeli.', 'Örnek — çamaşır makinesi: BEKLE, SU_AL, YIKA, DURULA, SIK.', 'Geçişler: BEKLE → SU_AL “başlat tuşuna basıldı”; SU_AL → YIKA “su seviyesi doldu”; YIKA → DURULA “yıkama süresi bitti”.', 'Değerlendirme: durumların ayrık olması, geçişlerin koşula bağlanması, aynı anda tek durum.'],
      answer: 'Durumlar + geçiş koşulları; ör. çamaşır makinesi (BEKLE → SU_AL: tuş, SU_AL → YIKA: su doldu).',
    },
    {
      kind: 'hesap',
      diff: 1,
      q: '`enum Mod { BEKLE, ISIT, SOGUT, HATA };` için HATA kaçtır? `enum Kod { A, B = 5, C, D };` için C ve D kaçtır?',
      solution: ['Değerler 0’dan başlar ve birer artar: BEKLE 0, ISIT 1, SOGUT 2, **HATA 3**.', 'İkinci enum: A = 0, B açıkça 5 verildi; sonrakiler oradan devam eder: **C = 6**, **D = 7**.'],
      answer: 'HATA = 3; C = 6, D = 7',
      verify: [[['BEKLE', 'ISIT', 'SOGUT', 'HATA'].indexOf('HATA'), 3, 0], [5 + 2, 7, 0]],
    },
    {
      kind: 'hesap',
      diff: 2,
      q: `Bir ışık KIRMIZI ${Z_SURE.KIRMIZI} ms, YESIL ${Z_SURE.YESIL} ms, SARI ${Z_SURE.SARI} ms sürüyor ve t = 0’da KIRMIZI’ya giriyor. t = ${th(Z_T)} ms’de hangi durumdadır, o duruma ne zaman girmiştir, \`gecen\` kaç ms’dir?`,
      given: Z_SIRA.map((d) => `${d} = ${Z_SURE[d]} ms`),
      solution: [`Çevrim: ${Z_SIRA.map((d) => Z_SURE[d]).join(' + ')} = ${Z_PER} ms.`, `${th(Z_T)} / ${Z_PER} → ${Math.floor(Z_T / Z_PER)} tam çevrim (${th(Math.floor(Z_T / Z_PER) * Z_PER)} ms), kalan ${Z_T % Z_PER} ms.`, `Çevrim içinde: 0…${Z_SURE.KIRMIZI} KIRMIZI, ${Z_SURE.KIRMIZI}…${Z_SURE.KIRMIZI + Z_SURE.YESIL} YESIL, ${Z_SURE.KIRMIZI + Z_SURE.YESIL}…${Z_PER} SARI. ${Z_T % Z_PER} → **${Z_AT.d}**.`, `Giriş anı: ${th(Z_AT.giris)} ms; gecen = ${th(Z_T)} − ${th(Z_AT.giris)} = **${Z_T - Z_AT.giris} ms**.`],
      answer: `${Z_AT.d}; giriş ${th(Z_AT.giris)} ms; gecen ${Z_T - Z_AT.giris} ms`,
      verify: [[Z_T - Z_AT.giris, 1500, 0], [Z_T % Z_PER, 5500, 0]],
    },
    {
      kind: 'kod',
      diff: 2,
      q: `x = 2 iken bu \`switch\` ne yazdırır? x = 9 olsaydı?${C(`switch (x) {
  case 1:
    Serial.println("bir");
    break;
  case 2:
    Serial.println("iki");
  case 3:
    Serial.println("uc");
    break;
  default:
    Serial.println("diger");
}`)}`,
      solution: ['x = 2: `case 2` satırına atlanır, **iki** yazılır.', '`case 2` sonunda `break` yok: program `case 3` gövdesine düşer ve **uc** yazar; oradaki `break` ile çıkılır.', 'x = 9: hiçbir case eşleşmez → `default`: **diger**.', 'Bir durum makinesinde bu hata, bir durumun hemen ardından sonraki durumun ışıklarının da ayarlanması demektir.'],
      answer: 'x = 2: iki, uc; x = 9: diger',
    },
    {
      kind: 'kod',
      diff: 2,
      q: `Bu durum makinesinde ışık ilk 1 saniyeden sonra durumlar arasında çok hızlı dönmeye başlıyor. Hatayı bul.${C(`void gec(Durum yeni) {
  durum = yeni;
}
// loop içinde:
unsigned long gecen = millis() - giris;
switch (durum) {
  case KIRMIZI:
    isiklar(1, 0, 0);
    if (gecen >= 1000) gec(YESIL);
    break;
  // ... YESIL ve SARI benzer
}`)}`,
      solution: ['`gec()` yalnızca durumu değiştiriyor; `giris` hiç güncellenmiyor (0’da kalıyor).', '1000 ms sonra `gecen` her durumda zaten ≥ 1000’dir; yeni duruma girilir girilmez çıkış koşulu doğru olur.', 'Makine her turda bir durum ilerler: ışıklar göz için anlamsız hızda değişir.', 'Düzeltme: `void gec(Durum yeni) { durum = yeni; giris = millis(); }`.'],
      answer: 'Geçişte `giris = millis();` eksik.',
    },
    {
      kind: 'hesap',
      diff: 2,
      q: `${Z_PER} ms’lik çevrimde (KIRMIZI ${Z_SURE.KIRMIZI}, YESIL ${Z_SURE.YESIL}, SARI ${Z_SURE.SARI} ms) bir dakikada kaç tam çevrim tamamlanır? Kırmızı zamanın yüzde kaçında yanar?`,
      given: [`T = ${Z_PER} ms`],
      solution: [`60 000 / ${Z_PER} = ${fmt(60000 / Z_PER, 1)} → **${Math.floor(60000 / Z_PER)}** tam çevrim.`, `Kırmızı payı: ${Z_SURE.KIRMIZI} / ${Z_PER} = **%${(Z_SURE.KIRMIZI / Z_PER) * 100}**.`, `Bir dakikada kırmızı toplam ≈ 60 × ${fmt(Z_SURE.KIRMIZI / Z_PER, 1)} = ${60 * (Z_SURE.KIRMIZI / Z_PER)} s yanar.`],
      answer: `${Math.floor(60000 / Z_PER)} tam çevrim; %${(Z_SURE.KIRMIZI / Z_PER) * 100}`,
      verify: [[60000 / Z_PER, 7.5, 0], [(Z_SURE.KIRMIZI / Z_PER) * 100, 50, 0]],
    },
    {
      kind: 'kavram',
      diff: 2,
      q: 'Durumu `int durum = 0;` ile tutmak yerine neden `enum` kullanılır? Durum değişkeni neden global olmalıdır?',
      solution: ['`enum` sayılara anlamlı adlar verir: `case YESIL:` okunur, `case 1:` okunmaz; üç ay sonra “1 neydi?” sorusu çıkmaz.', 'Yanlış sayı yazma riski azalır; derleyici tanımsız bir adı yakalar.', '`bool` yalnızca iki durum tutabilir; enum istenen sayıda duruma uzar.', 'Global olmalıdır: `loop()` her turda baştan çalışır. Yerel tanımlanırsa her tur ilk değerle (KIRMIZI) yeniden doğar ve makine ilk durumdan hiç çıkamaz.'],
      answer: 'enum okunurluk ve güvenlik sağlar; global değişken turlar arasında durumu hatırlar.',
    },
    {
      kind: 'tasarim',
      diff: 3,
      q: 'Trafik ışığına yaya butonu (pin 2, INPUT_PULLUP) ekle: YESIL’deyken butona basılırsa en az 1 s yeşil kaldıktan sonra SARI’ya geçilsin; ardından yayalar için 3 s süren YAYA durumu gelsin (araç kırmızı, pin 10’daki yaya LED’i yanık), sonra KIRMIZI’ya dönülsün. Durum tablosunu ve değişen kod parçalarını yaz.',
      solution: ['Durumlar: `enum Durum { KIRMIZI, YESIL, SARI, YAYA };` ve global `bool istek = false;`.', 'Tablo: KIRMIZI (1,0,0) → 1000 ms → YESIL; YESIL (0,0,1) → [süre doldu] ya da [istek && gecen ≥ 1000] → SARI; SARI (0,1,0) → 500 ms → istek varsa YAYA, yoksa KIRMIZI; YAYA (1,0,0 + pin 10 yanık) → 3000 ms → KIRMIZI (istek = false, pin 10 sönük).', 'Buton her turda, switch’ten önce okunur: `if (digitalRead(2) == LOW) istek = true;` (kenar/debounce ile daha temiz olur).', 'YESIL case’i: `if (gecen >= 1000 && (istek || gecen >= YESIL_SURE)) gec(SARI);`. SARI case’i: `if (gecen >= 500) gec(istek ? YAYA : KIRMIZI);`. Yeni `case YAYA:` eklenir; diğer case’lerin ışık kodu değişmez.', 'Değerlendirme: tablo/diyagram, bloklamayan buton okuması, istek bayrağı, yeni durumun tek case ile eklenmesi, `giris` yenilemesi.'],
      answer: 'Yeni YAYA durumu + istek bayrağı; YESIL’den çıkış koşuluna “istek && gecen ≥ 1000”, SARI’dan çıkışta istek varsa YAYA.',
    },
    {
      kind: 'kod',
      diff: 3,
      q: `Bir otomatik kapı: KAPALI —(butona basıldı)→ ${KAPI.map(([d, s]) => `${d} (${s / 1000} s)`).join(' → ')} → KAPALI. Butona t = 0’da basılıyor ve başka basış olmuyor. t = ${fmt(KAPI_T / 1000, 1)} s’de kapı hangi durumdadır, o duruma ne zaman girmiştir?`,
      solution: [`ACILIYOR: 0 … ${KAPI[0][1] / 1000} s.`, `ACIK: ${KAPI[0][1] / 1000} … ${(KAPI[0][1] + KAPI[1][1]) / 1000} s.`, `KAPANIYOR: ${(KAPI[0][1] + KAPI[1][1]) / 1000} … ${(KAPI[0][1] + KAPI[1][1] + KAPI[2][1]) / 1000} s, sonra KAPALI.`, `${fmt(KAPI_T / 1000, 1)} s üçüncü aralıkta → **${KAPI_AT.d}**, giriş ${KAPI_AT.giris / 1000} s; durumda geçen süre ${fmt((KAPI_T - KAPI_AT.giris) / 1000, 1)} s.`],
      answer: `${KAPI_AT.d} (${KAPI_AT.giris / 1000} s’de girdi)`,
      verify: [[KAPI_AT.giris, 7000, 0]],
    },
    {
      kind: 'yorum',
      diff: 3,
      q: 'Aynı trafik ışığı iki şekilde yazılmış: (A) `delay(1000)`, `delay(1000)`, `delay(500)` sırasıyla; (B) `switch` + `millis()` durum makinesi. Yaya butonu ekleyince A’da butonun çoğu zaman “tepkisiz” olduğu gözleniyor. Bu gözlemi yorumla ve iki yaklaşımı genişletilebilirlik açısından karşılaştır.',
      solution: ['A’da her `delay` boyunca kart buton satırına ulaşamaz; buton yalnızca gecikmelerin arasındaki çok kısa anlarda okunur. Kısa bir basış büyük olasılıkla bir `delay`’e denk gelir ve kaçar: “tepkisiz” gözlemi buradan gelir.', 'B’de her `loop()` turu mikrosaniyeler sürer; buton her turda okunur, basış hiç kaçmaz.', 'Genişletme: A’da yeni bir davranış eklemek akışı baştan yazmayı gerektirir; B’de bir enum adı, bir `case` ve bir geçiş oku eklenir, diğer durumlara dokunulmaz.', 'B’nin bedeli: biraz daha uzun kod ve `giris`/`gec()` disiplini. Değerlendirme: bloklama ile tepki ilişkisi, genişletilebilirlik, bedel.'],
      answer: 'delay’li sürüm butonu yalnız gecikmeler arasında görür; durum makinesi her turda okur ve yeni durum eklemek kolaydır.',
    },
    {
      kind: 'hesap',
      diff: 1,
      q: `Dersteki ışık (KIRMIZI 1000, YESIL 1000, SARI 500 ms) her geçişte durum adını seri porta yazıyor. Kart 1 saat çalışırsa kaç satır yazılır?`,
      given: [`T = ${Z_DERS} ms`, 'çevrim başına 3 geçiş'],
      solution: [`1 saat = 3 600 000 ms → 3 600 000 / ${Z_DERS} = ${3600000 / Z_DERS} çevrim.`, `Her çevrimde 3 geçiş → ${3600000 / Z_DERS} × 3 = **${th(Z_SATIR)}** satır (başlangıçtaki ilk “KIRMIZI” satırı hariç).`],
      answer: `${th(Z_SATIR)} satır`,
      verify: [[Z_SATIR, 3600 / 2.5 * 3, 0]],
    },
  ],
};

// ================================================================= 7.10 Sensör
const N_OKU = 409;
const N_MAP = 600;
const N_PWM = 191;
const N_F = 490; // Hz, Uno pin 9
const N_GUR = 8;
const N_HEDEF = 2;
const N_NN = (N_GUR / N_HEDEF) ** 2;
const N_SURE = 0.1 + 2; // ms / okuma (analogRead ≈ 0,1 ms + delay(2))
const N_TOPN = 64;
const N_TOPV = 600;
const N_WRAP = wrap16(N_TOPN * N_TOPV);
const N_ADIM = 5000 / 1023; // mV
const N_SIC = 25;
const N_SIC_MV = N_SIC * 10;
const N_SIC_OKU = Math.floor((N_SIC_MV / 5000) * 1023);
const S_PWM_PTS = (() => {
  const T = 1000 / N_F;
  const h = (N_PWM / 255) * T;
  const pts = [];
  for (let k = 0; k < 3; k++) {
    const t0 = k * T;
    pts.push([t0, 0], [t0, 5], [t0 + h, 5], [t0 + h, 0]);
  }
  pts.push([3 * T, 0]);
  return pts;
})();
const FIG_PWM = plot({ series: [{ pts: S_PWM_PTS, label: `analogWrite(9, ${N_PWM})` }, { pts: [[0, (5 * N_PWM) / 255], [(3 * 1000) / N_F, (5 * N_PWM) / 255]], label: 'ortalama gerilim', dash: true }], x0: 0, x1: (3 * 1000) / N_F, y0: 0, y1: 6, xlabel: 'Süre (ms)', ylabel: 'V', ticksY: [0, 1, 2, 3, 4, 5] });

const SENSOR = {
  id: 'l7-sensor',
  intro: [
    { h: 'Analog okuma: gerilimden sayıya' },
    { p: '`analogRead(A0)` pindeki 0…5 V’u 10 bitlik ADC ile 0…1023 arası bir tam sayıya çevirir. Bir basamak yaklaşık 5000 / 1023 ≈ 4,89 mV’tur; bundan küçük değişimleri kart göremez. (Bazı kaynaklar 5 / 1024 kullanır; fark binde birdir.)' },
    { formula: 'V = okuma × 5 / 1023', where: 'okuma: 0…1023, V: volt. Örnek: 511 → 2,50 V. Ondalık sonuç için `okuma * 5.0 / 1023` yazılır.' },
    { h: 'Gürültü ve ortalama' },
    { p: 'Gerçek sensörler gürültülüdür; aynı ortamda art arda okumalar birkaç basamak oynar. Rastgele gürültüde **N okumanın ortalaması** sapmayı yaklaşık **√N** kat küçültür: 4 okuma 2 kat, 16 okuma 4 kat, 100 okuma 10 kat. Bedeli zamandır: sonuç gecikir, hızlı değişimler yumuşar. Toplam `long` tutulur: `int` en çok 32 767 / 1023 ≈ 32 tam ölçekli okumayı kaldırır.' },
    { h: 'map() ve constrain()' },
    { formula: 'map(x, a1, b1, a2, b2) = (x − a1) × (b2 − a2) / (b1 − a1) + a2', where: 'Tam sayı aritmetiğiyle hesaplanır: bölme sonucu sıfıra doğru kesilir, sonra a2 eklenir. `map(716, 0, 1023, 0, 100)` = 69 (69,99 değil). `map` aralık dışını sınırlamaz; `constrain(x, alt, üst)` x’i aralığa kırpar.' },
    { h: 'PWM çıkışı' },
    { p: '`analogWrite(9, d)` pini çok hızlı açıp kapatır (Uno’da 9. pinde ≈ 490 Hz) ve periyodun d / 255 kadarında açık tutar. LED’in görünen parlaklığı ve ortalama gerilim bu oranla orantılıdır: ortalama V = 5 × d / 255. Okuma 0…1023, PWM 0…255 olduğu için arada `map(ort, 0, 1023, 0, 255)` gerekir.' },
    { fig: FIG_PWM, caption: `analogWrite(9, ${N_PWM}): her ≈ ${fmt(1000 / N_F, 2)} ms’lik periyodun %${fmt((N_PWM / 255) * 100, 1)}’inde pin 5 V’tadır; ortalama ≈ ${fmt((5 * N_PWM) / 255, 2)} V.` },
    { box: 'mistake', text: '`map` sonucunun ondalıklı olmasını beklemek; `analogWrite(9, okuma)` diye 0…1023 değerini doğrudan yazmak; ortalama döngüsüne uzun `delay` koymak (10 × 50 ms = yarım saniye kör kalmak); toplamı `int` tutmak.' },
  ],
  questions: [
    {
      kind: 'kavram',
      diff: 1,
      q: 'Sensör okumalarının ortalamasını almak neden işe yarar? Okuma sayısını çok artırmanın bedeli nedir?',
      solution: ['Gürültü rastgeledir: bazı okumalar gerçek değerin üstünde, bazıları altındadır. Toplarken artı ve eksi sapmalar büyük ölçüde birbirini götürür; gerçek değer her okumada aynı yönde birikir.', 'Kazanç √N ile büyür: 4 okuma sapmayı yarıya, 100 okuma onda bire indirir; kazanç giderek azalır.', 'Bedel: her okuma zaman alır, sonuç gecikir; hızlı gerçek değişimler de yumuşayıp kaybolabilir.'],
      answer: 'Rastgele sapmalar birbirini götürür (≈ √N kat azalır); bedeli gecikme ve yavaş tepkidir.',
    },
    {
      kind: 'hesap',
      diff: 1,
      q: `\`analogRead(A0)\` ${N_OKU} okuyor. Pindeki gerilim yaklaşık kaç volttur? Bir basamak kaç mV’a karşılık gelir?`,
      given: [`okuma = ${N_OKU}`, 'V = okuma × 5 / 1023'],
      solution: [`V = ${N_OKU} × 5 / 1023 = ${fmt(volt(N_OKU), 3)} V ≈ **${fmt(volt(N_OKU), 2)} V**.`, `Basamak: 5000 mV / 1023 ≈ **${fmt(N_ADIM, 2)} mV**.`, `Sağlama: ${N_OKU} × ${fmt(N_ADIM, 3)} mV ≈ ${fmt(N_OKU * N_ADIM, 0)} mV.`],
      answer: `≈ ${fmt(volt(N_OKU), 2)} V; ≈ ${fmt(N_ADIM, 2)} mV/basamak`,
      verify: [[volt(N_OKU), 2.0, 0.01], [(N_OKU * N_ADIM) / 1000, 1.999, 0.001]],
    },
    {
      kind: 'hesap',
      diff: 1,
      q: `\`map(${N_MAP}, 0, 1023, 0, 100)\` ve \`map(${N_MAP}, 0, 1023, 0, 255)\` kaç verir?`,
      given: [`x = ${N_MAP}`, 'tam sayı bölmesi'],
      solution: [`Yüzde: ${N_MAP} × 100 / 1023 = ${fmt((N_MAP * 100) / 1023, 2)} → ondalık atılır: **${amap(N_MAP, 0, 1023, 0, 100)}**.`, `PWM: ${N_MAP} × 255 / 1023 = ${fmt((N_MAP * 255) / 1023, 2)} → **${amap(N_MAP, 0, 1023, 0, 255)}**.`, '`map` yuvarlamaz, keser: 58,65 → 58.'],
      answer: `${amap(N_MAP, 0, 1023, 0, 100)} ve ${amap(N_MAP, 0, 1023, 0, 255)}`,
      verify: [[amap(N_MAP, 0, 1023, 0, 100), Math.floor((N_MAP * 100) / 1023), 0], [amap(N_MAP, 0, 1023, 0, 255), Math.floor((N_MAP * 255) / 1023), 0]],
    },
    {
      kind: 'hesap',
      diff: 2,
      q: `\`analogWrite(9, ${N_PWM})\` için doluluk oranı ve ortalama gerilim nedir? 9. pindeki PWM frekansı ≈ ${N_F} Hz ise pin her periyotta kaç ms yüksek kalır?`,
      given: [`d = ${N_PWM}`, `f ≈ ${N_F} Hz`, 'V = 5 V'],
      solution: [`Doluluk: ${N_PWM} / 255 = %${fmt((N_PWM / 255) * 100, 1)}.`, `Ortalama gerilim: 5 × ${N_PWM} / 255 = **${fmt((5 * N_PWM) / 255, 2)} V**.`, `Periyot: T = 1 / ${N_F} s = ${fmt(1000 / N_F, 3)} ms.`, `Yüksek kalma: ${fmt(1000 / N_F, 3)} × ${fmt(N_PWM / 255, 3)} = **${fmt((1000 / N_F) * (N_PWM / 255), 3)} ms**.`],
      answer: `%${fmt((N_PWM / 255) * 100, 1)}, ≈ ${fmt((5 * N_PWM) / 255, 2)} V, ≈ ${fmt((1000 / N_F) * (N_PWM / 255), 2)} ms`,
      verify: [[(5 * N_PWM) / 255, 3.745, 0.01], [(1000 / N_F) * (N_PWM / 255), 1.5286, 0.001]],
    },
    {
      kind: 'hesap',
      diff: 2,
      q: `Bir sensörün okumaları ±${N_GUR} basamak oynuyor; sapmayı ±${N_HEDEF} basamağa indirmek istiyorsun. Kaç okumanın ortalaması gerekir? Her okuma ≈ 0,1 ms sürüyor ve araya \`delay(2)\` konuyorsa bir ortalama kaç ms sürer?`,
      given: [`gürültü ±${N_GUR}`, `hedef ±${N_HEDEF}`, 'azalma ≈ √N'],
      solution: [`Gereken azalma: ${N_GUR} / ${N_HEDEF} = ${N_GUR / N_HEDEF} kat.`, `√N = ${N_GUR / N_HEDEF} → N = ${N_GUR / N_HEDEF}² = **${N_NN}**.`, `Süre: ${N_NN} × (0,1 + 2) ms = **${fmt(N_NN * N_SURE, 1)} ms**.`, 'Bu süre boyunca (döngü içinde) kart başka işe bakamaz; daha hızlı tepki gerekiyorsa `delay` kısaltılır ya da kayan ortalama kullanılır.'],
      answer: `N = ${N_NN}; ≈ ${fmt(N_NN * N_SURE, 1)} ms`,
      verify: [[N_NN, 16, 0], [N_NN * N_SURE, 33.6, 0.001]],
    },
    {
      kind: 'kod',
      diff: 2,
      q: `Bu dört satır ne yazdırır?${C(`Serial.println(map(300, 0, 1023, 255, 0));
Serial.println(map(1200, 0, 1023, 0, 100));
Serial.println(map(constrain(1200, 0, 1023), 0, 1023, 0, 100));
Serial.println(map(50, 0, 100, 0, 180));`)}`,
      hint: 'Ters aralıkta ara sonuç negatiftir; tam sayı bölmesi sıfıra doğru keser.',
      solution: [`Ters aralık: 300 × (0 − 255) / 1023 = ${fmt((300 * -255) / 1023, 2)} → sıfıra doğru kesilir: ${Math.trunc((300 * -255) / 1023)}; + 255 = **${amap(300, 0, 1023, 255, 0)}**.`, `Aralık dışı: 1200 × 100 / 1023 = ${fmt(120000 / 1023, 2)} → **${amap(1200, 0, 1023, 0, 100)}**; map sınırlamaz, 100’ü aşar.`, `constrain 1200’ü 1023’e kırpar → **${amap(constrain(1200, 0, 1023), 0, 1023, 0, 100)}**.`, `50 × 180 / 100 = **${amap(50, 0, 100, 0, 180)}** (yüzdeyi servo açısına çevirmek).`],
      answer: [amap(300, 0, 1023, 255, 0), amap(1200, 0, 1023, 0, 100), amap(1023, 0, 1023, 0, 100), amap(50, 0, 100, 0, 180)].join(', '),
      verify: [[amap(300, 0, 1023, 255, 0), 255 - 74, 0], [amap(1200, 0, 1023, 0, 100), 117, 0]],
    },
    {
      kind: 'kod',
      diff: 2,
      q: `Program ${N_TOPN} okumanın ortalamasını \`int toplam\` ile alıyor. Pot sabitken her okuma ${N_TOPV}. Ekrana ne yazılır? Neden? Düzelt.${C(`int toplam = 0;
for (int i = 0; i < ${N_TOPN}; i++) {
  toplam += analogRead(A0);
}
Serial.println(toplam / ${N_TOPN});`)}`,
      solution: [`Gerçek toplam: ${N_TOPN} × ${N_TOPV} = ${th(N_TOPN * N_TOPV)}; \`int\` sınırı ${th(INT_MAX)}.`, `Taşma: ${th(N_TOPN * N_TOPV)} − 65 536 = ${N_WRAP}.`, `Ortalama: ${N_WRAP} / ${N_TOPN} = **${idiv(N_WRAP, N_TOPN)}** yazılır (negatif bir “okuma”).`, `Düzeltme: \`long toplam = 0;\` → ${th(N_TOPN * N_TOPV)} / ${N_TOPN} = ${N_TOPV}. Hata yalnızca okumalar büyükken görünür; en kötü durumu (hepsi 1023) elle hesaplamak iyi bir sınamadır.`],
      answer: `${idiv(N_WRAP, N_TOPN)} yazar (taşma); \`long toplam\` ile ${N_TOPV}.`,
      verify: [[N_WRAP, N_TOPN * N_TOPV - 65536, 0], [idiv(N_WRAP, N_TOPN), -424, 0]],
    },
    {
      kind: 'kavram',
      diff: 2,
      q: 'Bir öğrenci LED parlaklığını `analogWrite(9, analogRead(A0));` ile ayarlıyor. Neden yanlış? Doğrusunu yaz ve gerekçelendir.',
      solution: ['`analogRead` 0…1023 döndürür; `analogWrite` ise 0…255 aralığında bir doluluk değeri bekler.', 'Aralık dışındaki değerler beklenen parlaklığı vermez: pot çevrildikçe parlaklık okumayla orantılı değişmez, potun büyük kısmında anlamsız davranış görülür.', 'Doğrusu: `int okuma = analogRead(A0); analogWrite(9, map(okuma, 0, 1023, 0, 255));` (ya da `okuma / 4`).', 'Böylece potun tüm yolu PWM’in tüm aralığına doğrusal olarak eşlenir.'],
      answer: 'Aralıklar farklı (0…1023 ↔ 0…255); `map(okuma, 0, 1023, 0, 255)` gerekir.',
    },
    {
      kind: 'tasarim',
      diff: 3,
      q: 'Işığa duyarlı bir sensörle (A0, aydınlıkta okuma büyür) bir gece lambası tasarla: ortam karardıkça LED (pin 9) parlasın. Sensörün pratikte yalnız 200…800 arası okuduğu ölçülmüş. Gürültüyü de azalt. Kodu ve kararlarını yaz.',
      solution: ['Okuma: 10 okumanın ortalaması, `long toplam` ile; okumalar arası 2 ms.', 'Kalibrasyon: `int k = constrain(ort, 200, 800);` — ölçülen aralığın dışı kırpılır.', 'Ters eşleme: `int pwm = map(k, 200, 800, 255, 0);` — karanlık (200) → 255, aydınlık (800) → 0.', '`analogWrite(9, pwm);` ve hata ayıklama için `Serial.print(ort); Serial.print(" "); Serial.println(pwm);`', 'Gerekçe: 200…800’ü 0…1023 yerine kullanmak tüm PWM aralığını kullandırır; constrain, aralık dışı okumada map’in 0…255 dışına taşmasını engeller; ortalama titremeyi azaltır.', 'Değerlendirme: ortalama + long, constrain + ters map, PWM, kalibrasyon gerekçesi.'],
      answer: 'ort (10 okuma) → constrain(200, 800) → map(…, 200, 800, 255, 0) → analogWrite(9, …).',
    },
    {
      kind: 'yorum',
      diff: 3,
      q: 'Gerçek bir sensörde ham okumalar 24 basamaklık bir bantta (ör. 498…522) oynuyor; 10 okumanın ortalaması alınınca bant 8 basamağa iniyor. Bu ölçüm √N kuralıyla uyumlu mu? Bandı 2 basamağın altına indirmek için ne önerirsin?',
      solution: [`Beklenen azalma √10 ≈ ${fmt(Math.sqrt(10), 2)} kat; ölçülen 24 / 8 = ${24 / 8} kat. Değerler uyumlu: gürültü büyük ölçüde rastgeledir.`, `2 basamağın altı için toplam azalma 24 / 2 = 12 kattan fazla olmalı → √N > 12 → N > ${12 ** 2} okuma.`, `Her okuma ≈ 2,1 ms (0,1 ms + delay(2)) ise ${12 ** 2} okuma ≈ ${fmt(144 * 2.1, 0)} ms sürer: yavaş değişen bir sıcaklık için kabul edilebilir, hızlı bir kontrol için değil.`, 'Alternatif: kayan ortalama (her turda bir yeni okuma) ya da gürültünün kaynağını azaltmak (kısa kablo, sensör çıkışına kondansatör). Ölü bantlı karar (histerezis) de küçük gürültünün çıkışı titretmesini önler.'],
      answer: `Uyumlu (≈ 3 kat ≈ √10); 12 kat için N > 144 okuma gerekir, ya da kayan ortalama/donanımsal süzme.`,
      verify: [[24 / 8, Math.sqrt(10), 0.06]],
    },
    {
      kind: 'hesap',
      diff: 3,
      q: `Çıkışı 10 mV/°C olan bir sıcaklık sensörü A0’a bağlı. ADC’nin bir basamağı kaç °C’ye karşılık gelir? ${N_SIC} °C’de \`analogRead\` kaç okur ve bu okumadan geri hesaplanan sıcaklık kaçtır?`,
      given: ['sensör: 10 mV/°C', `basamak ≈ 5000 / 1023 mV`, `T = ${N_SIC} °C`],
      solution: [`Basamak: ${fmt(N_ADIM, 3)} mV / 10 mV/°C = **${fmt(N_ADIM / 10, 3)} °C** (yaklaşık yarım derece).`, `${N_SIC} °C → ${N_SIC_MV} mV. Okuma = ${N_SIC_MV} / ${fmt(N_ADIM, 3)} = ${fmt(N_SIC_MV / N_ADIM, 2)} → ADC tam sayı verir: **${N_SIC_OKU}**.`, `Geri hesap: ${N_SIC_OKU} × ${fmt(N_ADIM, 3)} mV = ${fmt(N_SIC_OKU * N_ADIM, 1)} mV → **${fmt((N_SIC_OKU * N_ADIM) / 10, 2)} °C**.`, 'Yorum: çözünürlük ≈ 0,5 °C; kodda `okuma * 500.0 / 1023` ile °C’ye çevrilir. Daha ince ölçüm için ortalama ya da daha düşük ADC referans gerilimi gerekir.'],
      answer: `≈ ${fmt(N_ADIM / 10, 2)} °C/basamak; okuma ${N_SIC_OKU}; ≈ ${fmt((N_SIC_OKU * N_ADIM) / 10, 2)} °C`,
      verify: [[N_ADIM / 10, 0.4888, 0.001], [N_SIC_OKU, 51, 0], [(N_SIC_OKU * N_ADIM) / 10, 24.93, 0.01]],
    },
  ],
};

// ================================================================= 7.11 Mini proje: termostat
const T_ALT = 20;
const T_UST = 22;
const tSic = (r) => amap(r, 0, 1023, 0, 40);
const hyst = (seri, lo = T_ALT, hi = T_UST, bas = false) => {
  let d = bas;
  return seri.map((s) => {
    if (s < lo) d = true;
    else if (s > hi) d = false;
    return d;
  });
};
const tekEsik = (seri, lo = T_ALT) => seri.map((s) => s < lo);
const degisim = (ds, ilk = false) => ds.reduce((n, d, i) => n + (d !== (i ? ds[i - 1] : ilk) ? 1 : 0), 0);
const tAd = (d) => (d ? 'ACIK' : 'KAPALI');
const T_SERI1 = [23, 21, 19, 20, 22, 23, 21];
const T_SERI2 = [19, 21, 19, 22, 19, 23, 21, 19];
const T_ACIK_MAX = range(0, 1023).filter((r) => tSic(r) < T_ALT).pop();
const T_KAPA_MIN = range(0, 1023).find((r) => tSic(r) > T_UST);
const T_HZ = 5; // anahtarlama / s
const T_ROLE = 100000;
const T_LED_VF = 2;
const T_LED_R = 220;
const T_ISIT = 0.25; // °C/dk
const T_SOG = 0.5; // °C/dk
const tCevrim = (bant) => bant / T_ISIT + bant / T_SOG;
const FIG_HIST = plot({
  series: [{ pts: [[0, 20], [8, 22], [12, 20], [20, 22], [24, 20], [30, 21.5]], label: 'oda sıcaklığı (model)' }],
  x0: 0,
  x1: 30,
  y0: 18,
  y1: 24,
  xlabel: 'Süre (dk)',
  ylabel: '°C',
  hlines: [{ y: T_UST, label: 'kapat' }, { y: T_ALT, label: 'aç' }],
  marks: [{ x: 8, y: 22 }, { x: 12, y: 20 }, { x: 20, y: 22 }, { x: 24, y: 20 }],
  ticksY: [18, 20, 22, 24],
});

const PROJE = {
  id: 'l7-proje',
  intro: [
    { h: 'Oku → dönüştür → karar ver → uygula' },
    { p: 'Her kontrol programı aynı iskeletle çalışır ve bunu döngü halinde tekrarlar. Bu projede pot (A0) bir sıcaklık sensörünün, LED (pin 9) ısıtıcının yerini tutar: `int sicaklik = map(analogRead(A0), 0, 1023, 0, 40);`. `map` aşağı kestiği için pot tam ortadayken (511) 19 °C, 512’de 20 °C okunur; 1 °C ≈ 1023 / 40 ≈ 25,6 basamaktır.' },
    { h: 'Neden histerezis?' },
    { p: 'Tek eşikli karar (“20’nin altında aç, değilse kapat”) ölçüm eşik çevresinde oynadıkça çıkışı sürekli aç/kapa yapar: röle aşınır, cihaz yorulur. Çözüm **iki eşik**tir: **ALT’ın altında aç, ÜST’ün üstünde kapat, arada dokunma**. Aradaki bölgeye **ölü bant** denir; orada karar önceki duruma bağlıdır. Bu yüzden durum değişkeni (`bool isitici`) **global** olmalıdır; aslında iki durumlu küçük bir durum makinesidir.' },
    { code: 'const int ALT = 20, UST = 22;\nbool isitici = false;          // global: son kararı hatırlar\n\nvoid loop() {\n  int s = map(analogRead(A0), 0, 1023, 0, 40);\n  if (s < ALT) isitici = true;\n  else if (s > UST) isitici = false;   // ALT..UST arası: değişme\n  digitalWrite(9, isitici);\n  delay(200);\n}' },
    { fig: FIG_HIST, caption: 'Basit modelde ısıtıcı 20 °C’de açılır, oda 22 °C’ye ısınınca kapanır, soğuyup 20 °C’ye inene kadar kapalı kalır. Bant genişledikçe çevrim uzar (daha az anahtarlama) ama dalgalanma büyür.' },
    { formula: 'çevrim süresi ≈ bant / ısınma hızı + bant / soğuma hızı', where: 'Doğrusal (basitleştirilmiş) modelde. Bant 2 °C, ısınma 0,25 °C/dk, soğuma 0,5 °C/dk → 8 + 4 = 12 dk. Bant iki katına çıkınca çevrim de iki katına çıkar.' },
    { box: 'warn', text: 'Arduino pini gerçek bir ısıtıcıyı doğrudan süremez: pin en fazla birkaç on mA verebilir (önerilen ≈ 20 mA). Isıtıcı gibi yükler röle ya da transistör üzerinden sürülür.' },
    { box: 'mistake', text: 'İkinci koşulu düz `else` yapmak (ölü bant kaybolur, tek eşikli kod olur), durum değişkenini `loop()` içinde tanımlamak (hafıza her turda silinir), eşikleri ters yazmak.' },
  ],
  questions: [
    {
      kind: 'kavram',
      diff: 1,
      q: 'Termostatta histerezisin (iki eşikli kararın) amacı nedir? “Ölü bant” ne demektir?',
      solution: ['Tek eşikte ölçüm eşiğin çevresinde oynadıkça çıkış sürekli açılıp kapanır (titreşim); röle ve ısıtıcı yıpranır.', 'Histerezis iki eşik kullanır: alt eşiğin altında aç, üst eşiğin üstünde kapat.', 'Ölü bant iki eşik arasındaki bölgedir; burada hiçbir karar verilmez, çıkış önceki durumunu korur.', 'Sonuç: anahtarlama seyrekleşir, sıcaklık bant genişliği kadar dalgalanır.'],
      answer: 'Eşik çevresindeki sürekli aç/kapayı önlemek; ölü bant, durumun korunduğu iki eşik arası bölgedir.',
    },
    {
      kind: 'hesap',
      diff: 1,
      q: '`sicaklik = map(okuma, 0, 1023, 0, 40)` için okuma 300 ve 700 iken sıcaklık kaç °C çıkar?',
      given: ['tam sayı bölmesi'],
      solution: [`300 × 40 / 1023 = ${fmt((300 * 40) / 1023, 2)} → **${tSic(300)} °C**.`, `700 × 40 / 1023 = ${fmt((700 * 40) / 1023, 2)} → **${tSic(700)} °C**.`, 'Ondalık kısım yuvarlanmaz, atılır.'],
      answer: `${tSic(300)} °C ve ${tSic(700)} °C`,
      verify: [[tSic(300), Math.floor(12000 / 1023), 0], [tSic(700), 27, 0]],
    },
    {
      kind: 'kod',
      diff: 2,
      q: `ALT = ${T_ALT}, UST = ${T_UST}, ısıtıcı başta kapalı. Sıcaklık sırayla ${T_SERI1.join(', ')} °C ölçülüyor. Her ölçümden sonra ısıtıcı ne durumdadır? Kaç kez durum değiştirir?`,
      solution: [...T_SERI1.map((s, i) => `${s} °C: ${s < T_ALT ? `\`${s} < ${T_ALT}\` → aç` : s > T_UST ? `\`${s} > ${T_UST}\` → kapat` : 'ölü bant (20…22 dahil) → koru'}: **${tAd(hyst(T_SERI1)[i])}**.`), `Toplam ${degisim(hyst(T_SERI1))} değişim. 20 ve 22’nin kendisi de ölü banttadır: koşullar \`<\` ve \`>\`.`],
      answer: `${hyst(T_SERI1).map(tAd).join(', ')} (${degisim(hyst(T_SERI1))} değişim)`,
      verify: [[degisim(hyst(T_SERI1)), 2, 0]],
    },
    {
      kind: 'hesap',
      diff: 2,
      q: `Yalnızca \`map(okuma, 0, 1023, 0, 40)\` ve eşikler (\`< ${T_ALT}\` aç, \`> ${T_UST}\` kapat) kullanıldığına göre: ısıtıcıyı açtıran en büyük okuma kaçtır, kapattıran en küçük okuma kaçtır? Bunlar yaklaşık kaç volttur?`,
      given: ['sıcaklık = ⌊okuma × 40 / 1023⌋', 'V = okuma × 5 / 1023'],
      solution: [`Açma: sıcaklık ≤ ${T_ALT - 1} → okuma × 40 < ${T_ALT} × 1023 = ${T_ALT * 1023} → okuma < ${fmt((T_ALT * 1023) / 40, 1)} → en büyük **${T_ACIK_MAX}** (${fmt(volt(T_ACIK_MAX), 2)} V).`, `Kapama: sıcaklık ≥ ${T_UST + 1} → okuma × 40 ≥ ${(T_UST + 1) * 1023} → okuma ≥ ${fmt(((T_UST + 1) * 1023) / 40, 1)} → en küçük **${T_KAPA_MIN}** (${fmt(volt(T_KAPA_MIN), 2)} V).`, `Ölü bant okuma olarak ${T_ACIK_MAX + 1}…${T_KAPA_MIN - 1} aralığıdır (${T_KAPA_MIN - T_ACIK_MAX - 1} değer).`],
      answer: `açma ≤ ${T_ACIK_MAX} (≈ ${fmt(volt(T_ACIK_MAX), 2)} V), kapama ≥ ${T_KAPA_MIN} (≈ ${fmt(volt(T_KAPA_MIN), 2)} V)`,
      verify: [[T_ACIK_MAX, Math.ceil((T_ALT * 1023) / 40) - 1, 0], [T_KAPA_MIN, Math.ceil(((T_UST + 1) * 1023) / 40), 0]],
    },
    {
      kind: 'kod',
      diff: 2,
      q: `Sıcaklık ${T_SERI2.join(', ')} °C diye ölçülüyor, ısıtıcı başta kapalı. Tek eşikli kod (\`if (s < ${T_ALT}) aç; else kapat;\`) ile histerezisli kod (${T_ALT}/${T_UST}) kaçar kez durum değiştirir?`,
      solution: [`Tek eşik: ${tekEsik(T_SERI2).map(tAd).join(', ')} → **${degisim(tekEsik(T_SERI2))}** değişim.`, `Histerezis: ${hyst(T_SERI2).map(tAd).join(', ')} → **${degisim(hyst(T_SERI2))}** değişim.`, 'Fark ölü bantta (21, 22) görülür: tek eşikli kod orada her seferinde kapatır, histerezisli kod önceki durumu korur.'],
      answer: `tek eşik ${degisim(tekEsik(T_SERI2))}, histerezis ${degisim(hyst(T_SERI2))}`,
      verify: [[degisim(tekEsik(T_SERI2)), 7, 0], [degisim(hyst(T_SERI2)), 3, 0]],
    },
    {
      kind: 'kod',
      diff: 2,
      q: `Bu termostat neden histerezis yapmıyor? Isıtıcı açıkken sıcaklık 21 °C olunca ne olur?${C(`if (sicaklik < 20) isitici = true;
else isitici = false;`)}`,
      solution: ['İkinci koşul `else` olduğu için 20 ve üstü her değer ısıtıcıyı kapatır; ölü bant yoktur.', '21 °C: `21 < 20` yanlış → `else` → **kapanır**. Histerezisli kod açık bırakırdı.', 'Bu, tek eşikli koddur; ölçüm 19–20 arasında oynadıkça ısıtıcı titrer.', 'Düzeltme: `else if (sicaklik > 22) isitici = false;` — 20…22 arasında hiçbir atama yapılmaz.'],
      answer: '`else` ölü bandı yok ediyor; 21 °C’de kapanır. `else if (sicaklik > 22)` olmalı.',
    },
    {
      kind: 'kavram',
      diff: 2,
      q: '`bool isitici` değişkeni neden global olmalıdır? `loop()` içinde `bool isitici = false;` diye tanımlansaydı termostat nasıl davranırdı?',
      solution: ['Ölü bantta hiçbir atama yapılmaz; çıkış değişkenin **önceki** değerine göre belirlenir. Bu değer turlar arasında saklanmalıdır.', 'Global değişken kart açık kaldıkça yaşar ve son kararı hatırlar.', '`loop()` içinde tanımlanırsa her tur `false` ile yeniden doğar. Ölü bantta değişkene dokunulmadığı için ısıtıcı kapalı olur.', 'Sonuç: kod fiilen tek eşikli (20 altında açık, değilse kapalı) davranır; histerezis kaybolur.'],
      answer: 'Ölü bantta karar hafızaya dayanır; yerel değişken her turda false olur ve kod tek eşikliye döner.',
    },
    {
      kind: 'hesap',
      diff: 2,
      q: `Tek eşikli bir termostat, eşik çevresinde oynayan ölçüm yüzünden röleyi saniyede ${T_HZ} kez anahtarlıyor (200 ms’de bir ölçüm). Bir saatte kaç anahtarlama olur? Ömrü ${th(T_ROLE)} anahtarlama olan bir röle (örnek değer) bu hızla kaç saat dayanır?`,
      given: [`anahtarlama = ${T_HZ} /s`, `röle ömrü = ${th(T_ROLE)} işlem`],
      solution: [`Saatte: ${T_HZ} × 3600 = **${th(T_HZ * 3600)}** anahtarlama.`, `Ömür: ${th(T_ROLE)} / ${th(T_HZ * 3600)} ≈ **${fmt(T_ROLE / (T_HZ * 3600), 2)} saat**.`, 'Histerezisle anahtarlama saatte birkaç kereye iner; aynı röle yıllarca dayanır.'],
      answer: `${th(T_HZ * 3600)}/saat; ≈ ${fmt(T_ROLE / (T_HZ * 3600), 1)} saat`,
      verify: [[T_ROLE / (T_HZ * 3600), 5.5556, 0.001], [T_HZ * 3600, 18000, 0]],
    },
    {
      kind: 'hesap',
      diff: 3,
      q: `“Isıtıcı” LED’i pin 9’dan ${T_LED_R} Ω dirençle sürülüyor (pin HIGH = 5 V, LED ileri gerilimi ≈ ${T_LED_VF} V). LED akımı kaç mA’dir? Gerçek ısıtıcı 1 A çekseydi pin neden yetmezdi?`,
      given: ['V = 5 V', `V_LED ≈ ${T_LED_VF} V`, `R = ${T_LED_R} Ω`],
      solution: [`Direnç üzerindeki gerilim: 5 − ${T_LED_VF} = ${5 - T_LED_VF} V.`, `I = ${5 - T_LED_VF} / ${T_LED_R} = **${fmt(((5 - T_LED_VF) / T_LED_R) * 1000, 1)} mA**; pin için güvenli (önerilen ≈ 20 mA, mutlak sınır 40 mA).`, `1 A, önerilen pin akımının ≈ ${fmt(1000 / 20, 0)} katıdır; pin bozulur. Arada röle ya da transistör (ve ayrı güç kaynağı) gerekir: pin yalnızca anahtarı sürer.`],
      answer: `≈ ${fmt(((5 - T_LED_VF) / T_LED_R) * 1000, 1)} mA; 1 A için röle/transistör gerekir.`,
      verify: [[((5 - T_LED_VF) / T_LED_R) * 1000, 13.64, 0.01]],
    },
    {
      kind: 'tasarim',
      diff: 3,
      q: 'Termostatı bir **klima** kontrolüne çevir: 26 °C’nin üstünde aç, 24 °C’nin altında kapat. Ölçümü `delay` yerine `millis()` ile her 500 ms’de bir yap ve seri porta yalnızca klima **durum değiştirdiğinde** zaman damgasıyla yaz. Kodu tasarla ve kararlarını açıkla.',
      solution: ['Global: `const int AC = 26, KAPA = 24; bool klima = false; bool onceki = false; unsigned long son = 0;`', '`loop()`: `if (millis() - son >= 500) { son = millis(); int s = map(analogRead(A0), 0, 1023, 0, 40); … }`', 'Karar (ısıtıcının tersi): `if (s > AC) klima = true; else if (s < KAPA) klima = false;` → `digitalWrite(9, klima);`', 'Kenar algılama (7.8): `if (klima != onceki) { Serial.print(millis()); Serial.print(" ms: "); Serial.println(klima ? "KLIMA ACIK" : "KLIMA KAPALI"); onceki = klima; }`', 'Kararlar: millis kalıbı programı bloklamaz; yalnız değişimde yazmak seri çıktıyı okunur kılar ve anahtarlama sayısını saymayı kolaylaştırır; durum değişkenleri global.', 'Değerlendirme: doğru yönlü eşikler, else if ile ölü bant, millis kalıbı, değişim algılama, global durum.'],
      answer: '`s > 26` aç, `else if (s < 24)` kapat; 500 ms millis zamanlayıcısı; `klima != onceki` iken zaman damgalı yazdır.',
    },
    {
      kind: 'yorum',
      diff: 3,
      q: `Basit bir modelde oda ısıtıcı açıkken ${fmt(T_ISIT, 2)} °C/dk ısınıyor, kapalıyken ${fmt(T_SOG, 1)} °C/dk soğuyor. Bant 2 °C (20–22) iken bir aç-kapa çevrimi kaç dakika sürer? Bant 4 °C (19–23) yapılınca ne değişir? Sonucu konfor ve röle ömrü açısından yorumla.`,
      given: [`ısınma = ${fmt(T_ISIT, 2)} °C/dk`, `soğuma = ${fmt(T_SOG, 1)} °C/dk`],
      solution: [`2 °C bant: ısınma 2 / ${fmt(T_ISIT, 2)} = ${2 / T_ISIT} dk, soğuma 2 / ${fmt(T_SOG, 1)} = ${2 / T_SOG} dk → çevrim **${tCevrim(2)} dk**; saatte ${fmt(60 / tCevrim(2), 0)} çevrim (${fmt((2 * 60) / tCevrim(2), 0)} anahtarlama).`, `4 °C bant: ${4 / T_ISIT} + ${4 / T_SOG} = **${tCevrim(4)} dk**; saatte ${fmt((2 * 60) / tCevrim(4), 0)} anahtarlama.`, 'Bant iki katına çıkınca anahtarlama yarıya iner (röle daha uzun yaşar) ama oda sıcaklığı 4 °C’lik aralıkta dalgalanır (konfor azalır).', 'Gerçekte ısıtıcı kapandıktan sonra da sıcaklık bir süre yükselir (aşma); bant seçiminde bu da hesaba katılır. Model doğrusaldır, gerçek eğriler yavaşlayarak yaklaşır.'],
      answer: `${tCevrim(2)} dk → ${tCevrim(4)} dk; daha az anahtarlama, daha çok dalgalanma.`,
      verify: [[tCevrim(2), 12, 0], [tCevrim(4), 2 * tCevrim(2), 0]],
    },
  ],
};

export default {
  level: 7,
  lessons: [DEGISKEN, KOSUL, DONGU, FONKSIYON, DIZI, STRING, MILLIS, BUTON, DURUM, SENSOR, PROJE],
};
