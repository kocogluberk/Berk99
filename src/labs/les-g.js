// Laboratuvar föyleri: Seviye 21'in yeni dersleri (21.15–21.21). Biçim: index.js · denetim: tests/labs-les-g.test.js
import { MISSIONS2, heartPt } from '../drone/missions2.js';
import { D21H, gsd21, adim21, aralik21, turBoyu21, enYakin21, ikiOpt21 } from '../lessons/l21.js';

/** Sayı + birim: 5.331 → "5,33 mA" */
const f = (v, d = 2, u = '') => `${v.toFixed(d).replace('-', '−').replace('.', ',')}${u ? ` ${u}` : ''}`;

/** Haritalama planı: 28 × 20 m alan, h yükseklik, önde ve yanda bindirme */
const plan = (h, po, py) => {
  const serit = Math.floor(D21H.D / aralik21(h, py)) + 1;
  const kare = Math.floor((D21H.W + 0.1) / adim21(h, po)) + 1;
  return { serit, kare, top: serit * kare };
};

const DP = [[0, 0], ...MISSIONS2.dagitim.stops];
const turL = DP.map((_, i) => i);
const turN = enYakin21(DP);
const turO = ikiOpt21(DP, turN).t;
const V3 = 3; // föydeki uçuş hızı (m/s)

/** Kalbin çevresi (m): 2000 parçalı toplam */
const kalpL = Array.from({ length: 2000 }, (_, i) => [heartPt((i / 2000) * 2 * Math.PI), heartPt(((i + 1) / 2000) * 2 * Math.PI)]).reduce((s, [a, b]) => s + Math.hypot(a[0] - b[0], a[1] - b[1]), 0);

export default {
  'l21-harita': {
    lab: {
      aim: '8 m yükseklikte iki farklı ön bindirmeyle uçup kare sayısını, kareler arası yolu ve süreyi hesapla karşılaştırmak; en az üç karede görülen alanın nasıl değiştiğini ölçmek.',
      safety: ['Gerçek uçuşta fotoğraf çekilen alanda insan bulunmamalı ve uçuş için izin alınmış olmalıdır. Bu föy yalnız simülasyonda yapılır.'],
      theory: [
        `Kamera yerde gidiş yönünde 0,8·h, yana 1,2·h yer görür: 8 m’den ${f(D21H.kg * 8, 1)} × ${f(D21H.ky * 8, 1)} m.`,
        'Kareler arası yol kare boyunun yeni görülen bölümüdür: adım = 0,8·h·(1 − p).',
        'Şerit sayısı ve şerit başına kare tam sayıya kırpılır, sonra birer eklenir: baştaki şerit ve baştaki kare.',
        `Bir piksel yerde h·s/(f·N) kadar yer kaplar; 8 m’den ${f(gsd21(8), 2, 'mm')}.`,
        'Üç görüş ölçütü, bir noktanın bütün şeritlerde toplam en az üç karede bulunmasıdır.',
      ],
      design: [
        ['Büyüklük', 'Değer', 'Nasıl seçildi'],
        ['Yükseklik', '8 m', 'ağaç 5 m, kazı evi 3 m: üstünden güvenle geçilir'],
        ['Şeritler arası (yanda 0,50)', f(aralik21(8, 0.5), 2, 'm'), '1,2·8·0,50; kod alanı 5 eşit şeride böldüğü için gerçekte 4 m'],
        ['Hız', '4 m/s', 'örnek koddaki değer; 6 m/s üstünde kare sayılmaz'],
      ],
      procedure: [
        'Görev sekmesinde Arazi haritalama görevini aç, örnek koda dön.',
        'H = 8, YANDA = 0.50 ve ONDE = 0.60 yap. Kuram sütunundaki kare sayısını ve adımı önce kendin hesapla.',
        'Kare aralığını ölçmek için fotografCek(); satırının altına Serial.println(millis()); ekle.',
        'Çalıştır. İlk şeritte 2. ve 11. fotoğrafın x değerlerini ve zamanlarını yaz; farkları 9’a böl.',
        'Sonuç satırından kare sayısını ve üç karede görülen alanı oku.',
        'ONDE = 0.75 yap, yeniden çalıştır ve aynı iki değeri oku.',
        'Alandaki artışı kare sayısındaki artışla karşılaştır.',
      ],
      expected: [
        ['Ölçüm', 'Kuram', 'Simülasyon'],
        ['Toplam kare (önde 0,60)', `${plan(8, 0.6, 0.5).top} kare`, '55 kare'],
        ['Kareler arası yol (önde 0,60)', f(adim21(8, 0.6), 2, 'm'), '2,56 m'],
        ['Kareler arası süre (önde 0,60)', f(adim21(8, 0.6) / 4, 2, 's'), '0,62 s'],
        ['Üç karede görülen alan (önde 0,60)', 'en az %70 (görev koşulu)', '%93'],
        ['Toplam kare (önde 0,75)', `${plan(8, 0.75, 0.5).top} kare`, '90 kare'],
        ['Üç karede görülen alan (önde 0,75)', 'en az %70 (görev koşulu)', '%100'],
      ],
      errors: [
        'Birinci fotoğraftan başlayarak ölçülür → drone daha hızlanıyordur, süre uzun çıkar → ikinci fotoğraftan başla.',
        'Adım yana ait 1,2 ile hesaplanır → kare sayısı az çıkar → gidiş yönünde kare boyu 0,8·h’dir.',
        'Şerit sayısına 1 eklenmez → toplam kare beşte bir eksik çıkar → kod kırptığı sayıya baştaki şeridi ekler.',
        'Yükseklik 11 m yapılır → karelerin bir bölümü sayılmaz → irtifa oynamasına en az yarım metre pay bırak.',
      ],
      questions: [
        'Ön bindirme 0,60’tan 0,75’e çıkınca kare sayısı kaç katına çıktı? Hesapla karşılaştır.',
        'Neden süre artmadı, hatta biraz kısaldı?',
        '8 m’den çekilen karede 5 mm’lik bir çakıl kaç piksel eder?',
        'Kamera 0,5 s’de bir kare kaydedebilseydi 0,75 bindirmeyle en çok hangi hızda uçulurdu?',
        'Üç karede görülen alan %93’te kaldıysa eksik bölüm alanın neresindedir?',
      ],
      answers: [
        '90 / 55 ≈ 1,64. Adım 2,56 m’den 1,60 m’ye iner; oran 1,60. Fark tam sayıya kırpmadan gelir.',
        'Şerit sayısı aynı kaldı ve fotoğraf çekmek drone’u durdurmaz. Fark dönüşlerdedir: 0,60’ta son kare şeridin ucuna 2,4 m kala çekilir, drone henüz hızlıyken yan şeride yönelir, aşar ve yerine geç oturur. Ölçümde dönüş başına ≈ 8 s, 0,75’te ≈ 5 s geçti.',
        `${f(5 / gsd21(8), 1)} piksel: görülür ama biçimi seçilmez.`,
        `v = adım / süre = ${f(adim21(8, 0.75), 2)} / 0,5 = ${f(adim21(8, 0.75) / 0.5, 1, 'm/s')}.`,
        'Alanın kenarlarında: ilk ve son şeridin dışında komşu şerit, şeridin uçlarında da komşu kare yoktur.',
      ],
      extend: ['Şeritleri kısa kenar boyunca uç. Kare sayısı ve süre nasıl değişir?', 'Birinci taramadan sonra ona dik ikinci bir tarama ekle ve en az üç karede görülen alanı karşılaştır.', 'Toplam kare sayısını en az tutup üç karede görülen alanı %95’in üstünde bırakan yükseklik ve bindirme çiftini ara.'],
    },
    uses: ['Arkeolojik kazıların gün gün belgelenmesi', 'Şantiyede hafriyat hacminin ölçülmesi', 'Tarlada bitki boyu ve sıra boşluklarının haritalanması', 'Heyelan ve sel sonrası arazi değişiminin karşılaştırılması'],
    extend: ['Eğik kamera ile bina cephelerinin modeli', 'Yer kontrol noktaları ve RTK GPS ile koordinat doğruluğu', 'Rüzgârlı havada yan bindirme payının ölçülmesi'],
  },
  'l21-enkisa': {
    lab: {
      aim: 'Üç gezme sırasının tur boyunu hesapla karşılaştırmak; 3 m/s hızla uçup kısa turun kaç saniye kazandırdığını ölçmek ve sürenin hangi bölümünün duraklarda geçtiğini bulmak.',
      safety: ['Gerçek teslimatta bırakma noktasının altı boş olmalıdır. Bu föy yalnız simülasyonda yapılır.'],
      theory: [
        'Tur boyu, evden başlayıp bütün duraklara uğrayan ve eve dönen yolun toplamıdır.',
        'En yakın komşu her adımda en yakın gidilmemiş durağı seçer. 2-opt turun bir parçasını ters çevirir, kısaldıysa saklar.',
        'Süre iki parçadır: T = L/v + n·t. Aynı duraklar iki farklı sırayla gezilirse n·t aynı kalır; süre farkı yalnız yol farkından gelir.',
        `3 m/s ile iki sıranın beklenen süre farkı (${f(turBoyu21(DP, turL), 1)} − ${f(turBoyu21(DP, turO), 1)}) / 3 kadardır.`,
        'Pilden çekilen akım uçuş boyunca az değişir; harcanan yük süreyle orantılıdır.',
      ],
      design: [
        ['Büyüklük', 'Değer', 'Nasıl seçildi'],
        ['Uçuş hızı', '3 m/s', 'yolun etkisi büyüsün diye örnekteki 5 m/s’den yavaş'],
        ['Uçuş yüksekliği', '7 m', 'en yüksek ev 5 m'],
        ['Bırakma yüksekliği', '3 m', 'teslim sınırı 3,5 m'],
      ],
      procedure: [
        'Görev sekmesinde Çok duraklı dağıtım görevini aç, örnek koda dön.',
        'Durakların yerini haritadan bir kâğıda çiz ve kendi turunu öner; uzunluğunu cetvelle değil hesapla bul.',
        'hizAyarla(5) yerine hizAyarla(3) yaz ve çalıştır. Seri ekrandaki üç tur boyunu yaz.',
        'Görev bitince süreyi ve uçulan yolu oku.',
        'int d = tur[k]; satırını int d = k; yap, yeniden çalıştır ve aynı iki değeri oku.',
        'İki süre arasındaki farkı, yol farkının 3’e bölümüyle karşılaştır.',
        'Kısa turun süresinden yolun payını (yol/3) çıkar, 7’ye böl: durak başına süre.',
      ],
      expected: [
        ['Ölçüm', 'Kuram', 'Simülasyon'],
        ['Listedeki sıra, tur boyu', f(turBoyu21(DP, turL), 1, 'm'), '200,7 m'],
        ['En yakın komşu, tur boyu', f(turBoyu21(DP, turN), 1, 'm'), '111,7 m'],
        ['2-opt sonrası, tur boyu', f(turBoyu21(DP, turO), 1, 'm'), '108,8 m'],
        ['Uçulan yol (2-opt, 3 m/s)', f(turBoyu21(DP, turO), 1, 'm'), '122 m'],
        ['Süre farkı (liste − 2-opt, 3 m/s)', f((turBoyu21(DP, turL) - turBoyu21(DP, turO)) / V3, 1, 's'), '29,2 s'],
        ['Durak başına süre (2-opt, 3 m/s)', 'yol çıkarılınca kalan süre / 7', '12,3 s'],
      ],
      errors: [
        'Tur boyuna eve dönüş katılmaz → hesap 10–20 m kısa çıkar → son duraktan eve olan yolu ekle.',
        'Uçulan yol tur boyuyla aynı beklenir → duraklardaki aşım ve gezinme unutulur → %10–15 fazlasını olağan say.',
        'Hız 5 m/s bırakılır → süre farkı küçülür → iki uçuşta da aynı hızı yaz.',
        'Bırakma yüksekliği 3,3 m yapılır → irtifa oynadığı için teslim reddedilir → sınırın en az 0,3 m altında kal.',
      ],
      questions: [
        '2-opt bu duraklarda turu kaç metre kısalttı? 3 m/s ile bu kaç saniye eder?',
        'Uçulan yol hesaplanandan neden uzundur?',
        'Kısa turda sürenin yüzde kaçı duraklarda geçiyor?',
        'Hız 3’ten 5 m/s’ye çıkınca görev 127 s’den 119 s’ye indi. Yolun payı neden beklenenden az kısaldı?',
        'Sekizinci bir durak eklenseydi denenecek sıra sayısı kaç olurdu?',
      ],
      answers: [
        `${f(turBoyu21(DP, turN) - turBoyu21(DP, turO), 1, 'm')}; 3 m/s ile yaklaşık 1 s. Uçuşta GPS oynaması bu farkı örter.`,
        'Drone durağa gelince biraz aşar ve geri döner, alçalıp yükselirken de yerinde küçük bir gezinme yapar.',
        '7 · 12,3 / 127 ≈ %68.',
        'Duraklar arası 10–25 m’dir. Drone 5 m/s’ye çıkıp inmek için yolun büyük bölümünü hızlanma ve frenle geçirir; ortalama hız 5 m/s’nin altında kalır.',
        '8! = 40 320; yedi duraktaki 5040’ın sekiz katı.',
      ],
      extend: ['En yakın komşuyu yedi durağın her birinden başlatan sürümü yaz; kaçı 2-opt’suz en kısa turu buluyor?', 'Rüzgârlı bir gün için gidiş ve dönüş süresi farklı olan bir uzaklık işlevi yaz. En kısa süreli tur değişiyor mu?', 'Durakları üçerli ve dörderli iki sefere böl; toplam yol tek seferden ne kadar uzun?'],
    },
    uses: ['Kargo ve kurye araçlarının günlük rotası', 'Baskı devre matkabının ve lazer kesicinin baş yolu', 'Depoda sipariş toplayan robotlar', 'Rüzgâr santralinde türbinleri sırayla denetleyen drone’lar'],
    extend: ['Taşıma sınırı olan çok araçlı rota problemi', 'Teslim saati sınırları ve gecikme cezası', 'Benzetimli tavlama ile yerel en iyiden çıkma'],
  },
  'l21-egri': {
    lab: {
      aim: 'Kalbin çevre uzunluğunu kodla toplamak; ışığın yanma süresini iki sabit hızda ölçüp L/v ile karşılaştırmak ve hız artınca sapmanın nasıl değiştiğini görmek.',
      safety: ['Gece uçuşu gerçek hayatta ek izin ve ek önlem ister. Bu föy yalnız simülasyonda yapılır.'],
      theory: [
        'Eğri x(u) ve h(u) ile verilir. u her turda, nokta eğri üstünde aynı yolu alacak kadar artırılır.',
        'Küçük adımların yol toplamı eğrinin uzunluğunu verir: L = Σ√(Δx² + Δh²).',
        'Sabit hızda süre T = L/v’dir; eğrinin biçimine ve parametresine bağlı değildir.',
        'Düşey hız v·sin θ’dır. Uçuş kartı en çok 1,2 m/s ile alçalır, 1,5 m/s ile yükselir; bunun altında sapma az değişir.',
      ],
      design: [
        ['Büyüklük', 'Değer', 'Nasıl seçildi'],
        ['Birinci hız', '0,8 m/s', 'düşey sınırın çok altında'],
        ['İkinci hız', '1,4 m/s', 'alçalma sınırını biraz aşar'],
        ['Döngü süresi', '50 ms', 'formüldeki 0,05 ile aynı olmalı'],
      ],
      procedure: [
        'Görev sekmesinde Gece ışık gösterisi görevini aç, örnek koda dön.',
        'isik(255, 40, 90); satırının altına unsigned long t0 = millis(); ve float toplam = 0; ekle.',
        'Döngüde yonel satırının üstüne, yeni nokta ile x, h arasındaki uzaklığı toplam değişkenine ekleyen satırı yaz.',
        'isik(0, 0, 0); satırının altında geçen süreyi ve toplamı Serial ile yazdır.',
        'HIZ = 0.8 ile çalıştır; süreyi, toplamı ve sonuç satırındaki sapmayı yaz.',
        'HIZ = 1.4 ile yinele.',
        'Her iki hız için L/v değerini hesapla ve ölçümle karşılaştır.',
      ],
      expected: [
        ['Ölçüm', 'Kuram', 'Simülasyon'],
        ['Eğrinin uzunluğu (toplam)', f(kalpL, 1, 'm'), '32,7 m'],
        ['Işığın yanma süresi (HIZ = 0,8)', f(kalpL / 0.8, 1, 's'), '41,0 s'],
        ['Işığın yanma süresi (HIZ = 1,4)', f(kalpL / 1.4, 1, 's'), '23,4 s'],
        ['Ortalama sapma (HIZ = 0,8)', '0,6 m’den küçük (görev koşulu)', '0,13 m'],
        ['Ortalama sapma (HIZ = 1,4)', '0,6 m’den küçük (görev koşulu)', '0,17 m'],
      ],
      errors: [
        'Toplam, yonel’den sonra eski x ve h ile hesaplanmaz → toplam sıfır çıkar → uzaklığı yeni u ile eski nokta arasında al.',
        'bekle(50) değiştirilip formüldeki 0,05 bırakılır → süre L/v’den sapar → ikisini birlikte değiştir.',
        'Süre kalkıştan başlatılır → 30 saniye kadar fazla çıkar → t0’ı ışık yandığı anda al.',
        'Döngüye çok Serial yazılır → turlar uzar, drone yavaşlar → yalnız döngü bitince yazdır.',
      ],
      questions: [
        'Ölçülen süre L/v’den neden birkaç onda bir saniye uzundur?',
        'HIZ = 1,4 iken dik bölümde düşey hız kaç m/s olur? Hangi sınır aşılır?',
        'Kalp yarı boyuta küçültülse (OLCEK = 0,16) 0,8 m/s ile ışık kaç saniye yanardı?',
        'İki hızda fotoğraftaki çizginin parlaklığı nasıl değişir?',
        'Bir turda u’nun artışı eğrinin neresinde en küçüktür?',
      ],
      answers: [
        'Uçlarda ds, 0,6’nın altına iner ve kod orada istenenden yavaş gider. Ayrıca son tur tam 2π’de bitmez.',
        'Neredeyse 1,4 m/s. Alçalma sınırı 1,2 m/s aşılır; yükselme sınırı 1,5 m/s aşılmaz.',
        `Uzunluk yarıya iner: ${f(kalpL / 2, 1)} / 0,8 ≈ ${f(kalpL / 1.6, 1, 's')}. Uçlardaki alt sınır (0,6) daha geniş bir bölümü etkilediği için biraz daha uzun sürer.`,
        'Birim yola düşen ışık hızla ters orantılıdır: 1,4 m/s’de çizgi 0,8’dekinin 0,57 katı parlaktır.',
        'Türevin en büyük olduğu yerde, yanların alt yarısında. Orada u başına yol 7,8 m’dir.',
      ],
      extend: ['Kalbi başka bir eğriyle değiştir (sekiz, yaprak) ve uzunluğunu aynı yolla ölç.', 'Düşey hızı 20 turda bir yazdır; en büyük alçalma hızını iki HIZ değeri için karşılaştır.', 'OLCEK değerini 0,16 yapıp süreyi ölç; tahminini alt sınır etkisiyle düzelt.'],
    },
    uses: ['Çok drone’lu gece gösterileri', 'Lazer kesici ve CNC’de sabit kesme hızı', 'Robot kolun kaynak ya da boya yolu', 'Film çekiminde kameranın yumuşak yörüngesi'],
    extend: ['Bezier ve spline eğrileriyle yörünge', 'Eğrilikten yatay ivme sınırı: v ≤ √(a·R)', 'Birden çok drone için zaman ekseninde çakışma denetimi'],
  },
};
