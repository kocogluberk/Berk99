// Laboratuvar föyleri: Seviye 21'in yeni dersleri (21.15–21.21). Biçim: index.js · denetim: tests/labs-les-g.test.js
import { CF, MX } from '../presets-drone2.js';
import { MISSIONS2, heartPt } from '../drone/missions2.js';
import { D21H, gsd21, adim21, aralik21, turBoyu21, enYakin21, ikiOpt21, durus21, DUS21, vSon21, vDus21 } from '../lessons/l21.js';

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

const miksA = MX.mix({ gaz: 60, yatis: 50, yunus: 70, sapma: 50 });
const miksB = MX.mix({ gaz: 90, yatis: 80, yunus: 80, sapma: 50 });
const miksC = MX.mix({ gaz: 8, yatis: 50, yunus: 100, sapma: 50 });

const derece = (v, d = 2) => `${f(v, d)}°`;
/** Tümler filtre, sapma 3 °/s: sürekli hâlde RMS hata; fuzOrt: jiroskopsuz ortalama */
const fuzN = (a) => CF.rmsAcc * Math.sqrt((1 - a) / (1 + a));
const fuzH = (a) => Math.hypot(3 * CF.tau(0.01, a), fuzN(a));
const fuzOrt = (a) => {
  const wt = 2 * Math.PI * CF.F * CF.tau(0.01, a);
  return Math.hypot((CF.A * wt) / Math.hypot(1, wt) / Math.SQRT2, fuzN(a));
};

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
  'l21-gpssiz': {
    lab: {
      aim: 'GPS’siz uçuşta sıfır hız komutunun neden yerinde kalmak olmadığını ölçmek ve yan duvar düzeltmesinin üç kazanç değerinde ortadan ne kadar uzakta dengelendiğini bulmak.',
      safety: ['Kapalı yerde gerçek denemede pervane koruyucu ve gözlük tak, kumandada devralmaya hazır bekle.'],
      theory: [
        'hizVer(0, 0, 0, 0) ölçülen hızı sıfırlar. Ölçümde b kadar hata varsa drone gerçekte b hızıyla kayar.',
        'Yan duvarlardan ortadan uzaklık bulunur: e = (sağ − sol) / 2. Artı değer, ortanın solunda olduğunu söyler.',
        'Komut K·e ile düzeltme yapılırsa drone, K·e = b olunca durur: kalan uzaklık b/K.',
        'Denge 3/K saniyede kurulur. K = 0,3 için bu 10 saniyedir.',
      ],
      design: [
        ['Büyüklük', 'Değer', 'Nasıl seçildi'],
        ['Kayma ölçüm süresi', '4 s', 'kayma yarım metreyi geçer, duvardan uzak kalınır'],
        ['K_YAN', '0,3; 0,6; 1,2', 'her adımda iki kat'],
        ['Düzeltme süresi', '10 s', 'en küçük K için 3/K'],
        ['Komut sınırı', '±0,8 m/s', 'ortadan uzaklık büyükken savrulmayı önler'],
      ],
      procedure: [
        'Görev sekmesinde GPS’siz kanyon geçişi görevini aç.',
        'float orta() işlevini yaz: iki yan ölçümü float değişkenlere al, farkın yarısını döndür.',
        'setup içinde 2,5 m’ye kalk, 1 m/s ile iki duvar da görünene dek ilerle ve 2,5 s daha git.',
        'orta() sıfıra inene kadar sağa 0,5 m/s ile kay, sonra hizVer(0, 0, 0, 0) ver ve 2 s bekle.',
        'orta() değerini oku, 4 s bekle, yeniden oku. Farkı 4’e bölüp yaz: kayma hızı.',
        '10 s boyunca 50 ms’de bir hizVer(0, constrain(K_YAN * orta(), -0.8, 0.8), 0, 0) ver; sonunda orta() değerini yaz ve in.',
        'Deneyi K_YAN = 0.3, 0.6 ve 1.2 ile yap. Kayma hızını K’ye bölüp ölçümle karşılaştır.',
      ],
      expected: [
        ['Ölçüm', 'Kuram', 'Simülasyon'],
        ['Kayma hızı (komut 0)', '0 m/s (hatasız ölçüm olsaydı)', '0,13 m/s'],
        ['Ortadan kalan uzaklık (K = 0,3)', f(0.13 / 0.3, 2, 'm'), '0,34 m'],
        ['Ortadan kalan uzaklık (K = 0,6)', f(0.13 / 0.6, 2, 'm'), '0,14 m'],
        ['Ortadan kalan uzaklık (K = 1,2)', f(0.13 / 1.2, 2, 'm'), '0,06 m'],
      ],
      errors: [
        'mesafeYon farkı doğrudan 2’ye bölünür → derleyici tam sayı bölmesi yapabilir ve sonuç 0 ya da 1 çıkar → ölçümleri önce float değişkenlere al.',
        'Kuram kayma hızını sabit sayar → gerçekte hız hatası 10 saniyede azalır → ölçülen kalan uzaklık hesaptan küçük çıkar.',
        'Kayma ölçümü duvarın 4 m’lik menzili dışında yapılır → uzaklık 4’te takılır, kayma sıfır görünür → ortadan başla.',
        'Durduktan hemen sonra ölçülür → eski hızın kalanı da ölçülür → 2 s bekle.',
      ],
      questions: [
        'Sıfır hız komutunda drone neden kayıyor? Uçuş kartı bunu neden fark etmiyor?',
        'Ölçülen kalan uzaklıkların K ile çarpımını hesapla. Sonuç neyi verir ve kayma hızıyla karşılaştırınca ne söyler?',
        'K’yi 10 yapsan kalan uzaklık 1 cm’ye iner mi?',
        '2 m/s ile giderken önünde duvar gördün. Tepki 0,45 s, yavaşlama 2,4 m/s² ise kaç metrede durursun?',
        'Aynı deneyi GPS’li açık alanda yapsan kaymayı nasıl önlerdin?',
      ],
      answers: [
        'Hız, optik akış ve ivmeölçerden kestirilir ve küçük bir hatası vardır. Kart kendi kestirimini sıfırlar; kestirimin yanlış olduğunu gösterecek başka bilgisi yoktur.',
        '0,34·0,3 = 0,10; 0,14·0,6 = 0,08; 0,06·1,2 = 0,07 m/s. Bu, son andaki hız hatasıdır; başta ölçülen 0,13’ten küçüktür, yani hata zamanla azalmıştır.',
        'Hayır. Zaman sabiti 0,1 s olur, tepki gecikmesi 0,45 s’dir; drone ortanın iki yanında salınır.',
        `${f(2 * 0.45, 2)} + ${f(4 / 4.8, 2)} = ${f(durus21(2), 2, 'm')}.`,
        'git() ile bulunduğun noktayı hedef verirdin. Konum ölçümü kaymayı görür ve düzeltir; hata birikmez.',
      ],
      extend: ['Düzeltme sırasında orta() değerini 0,5 s’de bir yazdır ve zaman sabitini grafikten bul.', 'K_YAN = 4 ile dene ve salınımın genliğini ölç.', 'Yalnız sağ duvarı kullanan bir düzeltme yaz: sağ duvara 2 m’de kal.'],
    },
    uses: ['Bina içi arama ve kurtarma', 'Maden ve tünel denetimi', 'Depo koridorlarında sayım yapan drone', 'Robot süpürge: duvar boyunca ilerleme'],
    extend: ['Optik akış ile hız kestirimi', 'Hız hatasını silen integral terimi (PI)', 'LIDAR ile SLAM: haritayı çıkarırken yerini bulmak'],
  },
  'l21-kural': {
    lab: {
      aim: 'Motorları durdurulan drone’un farklı yüksekliklerden çarpma hızını ölçmek, hava direncini içeren hesapla karşılaştırmak ve çarpma enerjisini bulmak.',
      safety: ['Bu deney yalnız simülatörde yapılır. Gerçek bir drone’u bilerek düşürme.', 'Gerçek uçuştan önce SHGM’nin güncel talimatını ve İHATTYS haritasını kontrol et.'],
      theory: [
        'Hava olmasaydı v = √(2gh) olurdu; bu değer üst sınırdır.',
        'Hava direnci ½·ρ·C_d·A·v² ağırlığa eşit olunca hız sabitlenir: v_son = √(2mg / (ρ·C_d·A)).',
        'h metre düşüşten sonra v = v_son·√(1 − e^(−2gh / v_son²)).',
        'Çarpma enerjisi E = ½·m·v²’dir ve ezilen yapraktan kırılan kola kadar bütün hasarı bu enerji yapar.',
      ],
      design: [
        ['Büyüklük', 'Değer', 'Not'],
        ['5" Freestyle: kütle, C_d·A', '0,56 kg; 0,032 m²', `son hız ${f(vSon21(DUS21.fs5), 1, 'm/s')}`],
        ['F450: kütle, C_d·A', '0,87 kg; 0,09 m²', `son hız ${f(vSon21(DUS21.f450), 1, 'm/s')}`],
        ['Yükseklikler', '5 m, 15 m, 25 m', 'hızın çoğunun kazanıldığı aralık'],
        ['Asılı bekleme', '1,5 s', 'düşüş sıfır hızla başlasın'],
      ],
      procedure: [
        'Görev sekmesinde Yasak bölgeler görevini aç, tasarım olarak 5" Freestyle (4S) seç.',
        'Kodu sil; setup içine hizAyarla(5); kalkis(5); bekle(1500); motorKapat(); bekle(9000); yaz, loop boş kalsın.',
        'Çalıştır; sonuç satırındaki çarpma hızını yaz.',
        'kalkis değerini 15 ve 25 yapıp yinele.',
        'Tasarımı F450 yap ve 15 m için ölç.',
        'Her yükseklik için √(2gh) değerini ve hava dirençli hesabı bul, ölçümle karşılaştır.',
        'Her satır için çarpma enerjisini hesapla.',
      ],
      expected: [
        ['Ölçüm', 'Kuram', 'Simülasyon'],
        ['Çarpma hızı (5", 5 m)', f(vDus21(DUS21.fs5, 5), 1, 'm/s'), '9,0 m/s'],
        ['Çarpma hızı (5", 15 m)', f(vDus21(DUS21.fs5, 15), 1, 'm/s'), '13,5 m/s'],
        ['Çarpma hızı (5", 25 m)', f(vDus21(DUS21.fs5, 25), 1, 'm/s'), '15,2 m/s'],
        ['Çarpma hızı (F450, 15 m)', f(vDus21(DUS21.f450, 15), 1, 'm/s'), '11,4 m/s'],
      ],
      errors: [
        'bekle(1500) yazılmaz → drone hâlâ yükselirken motor kapanır → düşüş yüksekliği farklı olur → asılı kalmasını bekle.',
        'Karşılaştırma √(2gh) ile yapılır → 25 m’de hesap 22 m/s, ölçüm 15 m/s çıkar → hava direncini hesaba kat.',
        'Motor kapandıktan sonra git yazılır → kod havada olmayan drone için hata verir → yerine uzun bir bekle koy.',
      ],
      questions: [
        '5" drone 5 m’den 25 m’ye çıkınca yükseklik 5 katına çıktı. Çarpma hızı kaç katına çıktı, neden 5 değil?',
        'Üç yükseklik için 5" drone’un çarpma enerjisini hesapla.',
        'F450 daha ağır olduğu hâlde 15 m’den neden daha yavaş çarptı?',
        'Hangi yükseklikten sonra 5" drone’un hızı neredeyse hiç artmaz? Son hızın %95’ine hangi yükseklikte ulaşılır?',
        'Bu sonuçlar “seyircinin üstünden uçma” kuralını nasıl destekler?',
      ],
      answers: [
        `${f(15.2 / 9.0, 1)} katına. Hava olmasa bile √5 = 2,2 kat olurdu; hava direnci farkı daha da küçültür.`,
        `${f(0.5 * 0.56 * 9.0 ** 2, 0, 'J')}, ${f(0.5 * 0.56 * 13.5 ** 2, 0, 'J')} ve ${f(0.5 * 0.56 * 15.2 ** 2, 0, 'J')}.`,
        'Son hız m / (C_d·A) oranına bağlıdır. F450’nin kütlesi 1,55 kat, sürükleme alanı 2,8 kat büyüktür; oran küçüktür.',
        `0,95² = 1 − e^(−2gh/v_son²) → h = −ln(1 − 0,9025) · v_son² / (2g) = ${f((-Math.log(1 - 0.9025) * vSon21(DUS21.fs5) ** 2) / (2 * 9.81), 0, 'm')}. Bunun üstünde hız çok az artar.`,
        'Alçaktan düşen drone bile yaralar: 5 m’de 23 J. Alçalmak riski yok etmez, insanlardan uzak durmak yok eder.',
      ],
      extend: ['Yük altıgeni ile 15 m’den düşür; enerjiyi 5" ile karşılaştır.', 'Düşerken irtifa() değerini 0,2 s’de bir yazdır, hız–zaman grafiğini çiz.', 'Aynı enerjiyi 20 J’ün altına indirecek paraşütün sürükleme alanını hesapla.'],
    },
    uses: ['Uçuş öncesi risk değerlendirmesi', 'Kargo drone’larında paraşüt boyutlandırma', 'Sanal çit (geofence) mesafesi seçimi', 'İnşaatta düşen cisim için güvenlik alanı'],
    extend: ['Paraşüt ve otomatik motor durdurma sistemleri', 'Risk = olasılık × sonuç yaklaşımı', 'Uçuş kaydı (log) ile kaza incelemesi'],
  },
  'l21-mikser': {
    lab: {
      aim: 'Karıştırma tablosunun dört motora dağıttığı PWM’i üç çalışma noktasında ölçmek ve motor sınıra dayanınca gazı kaydıran kodu, tek tek kırpan kodla karşılaştırmak.',
      safety: ['Bu devrede motor yerine LED var. Gerçek motorlarla denerken önce pervaneleri sök.'],
      theory: [
        'motor = gaz ± yatış ± yunuslama ± sapma; işaretler MIKS tablosundadır ve her sütunun toplamı sıfırdır.',
        'Potun konumu önce 0–1023 arası okumaya, sonra −1…+1 aralığına, sonra ±64 PWM’lik isteğe çevrilir.',
        'Bir motor 255’i aşacaksa toplu gaz 255 − enCok değerine indirilir; 13’ün altına inecekse 13 − enAz değerine çıkarılır.',
        'Tek tek kırpan kodda sınıra dayanan motorun payı kaybolur, eksenin isteği küçülür.',
      ],
      design: [
        ['Büyüklük', 'Değer', 'Nasıl seçildi'],
        ['A noktası', 'Gaz %60, Yunuslama %70', 'hiçbir motor sınırda değil'],
        ['B noktası', 'Gaz %90, Yatış %80, Yunuslama %80', 'arka sol motor 255’i aşar'],
        ['C noktası', 'Gaz %8, Yunuslama %100', 'ön motorlar dibe iner'],
      ],
      procedure: [
        'Motor mikseri projesini aç ve başlat. Yatış ve Sapma potlarını %50 yap.',
        'A noktası: Gaz %60, Yunuslama %70. M1–M4 değerlerini yaz; hangi iki LED daha parlak?',
        'B noktası: Gaz %90, Yatış %80, Yunuslama %80. M1, M3 ve taban değerlerini yaz.',
        'Kodda toplu gazı kaydıran iki if satırını sil, motor satırında round(...) sonucunu constrain ile BOSTA ve TAM arasına al. B noktasını yeniden ölç.',
        'Silinen satırları geri koy. C noktası: Gaz %8, Yatış %50, Yunuslama %100. M2 ve taban değerlerini yaz.',
        'Her nokta için kuram değerini potlardan hesapla ve ölçümle karşılaştır.',
      ],
      expected: [
        ['Ölçüm', 'Kuram', 'Simülasyon'],
        ['M2 PWM (A noktası)', String(miksA.m[1]), '178'],
        ['M4 PWM (A noktası)', String(miksA.m[3]), '128'],
        ['Toplu gaz, taban (B noktası)', f(miksB.taban, 0), '179'],
        ['M3 ile M1 farkı (B noktası)', String(miksB.m[2] - miksB.m[0]), '153'],
        ['M3 ile M1 farkı (B noktası, kırpan kod)', String(255 - Math.round(miksB.gaz + miksB.d[0])), '102'],
        ['Toplu gaz, taban (C noktası)', f(miksC.taban, 0), '77'],
      ],
      errors: [
        'Pot tam %50’ye getirilmez → ölü bölgenin dışında kalan küçük istek motorları birkaç PWM ayırır → potu ortalayıp seri ekranda eşitliği gör.',
        'PWM uçları 0 ile 1023 arası sanılır → hesap dört kat büyük çıkar → analogWrite 0–255 alır.',
        'Kırpan kodda taban satırı unutulur → derleme hatası çıkar → float taban = gaz; satırını bırak.',
        'İki pot aynı anda değiştirilir → hangi isteğin hangi motoru etkilediği anlaşılmaz → her seferinde tek pot oynat.',
      ],
      questions: [
        'A noktasında M1 ile M4, M2 ile M3 neden eşit?',
        'B noktasında kırpan kod isteğin yüzde kaçını kaybetti?',
        'C noktasında gaz 20 iken taban neden 77 oldu?',
        'B noktasında drone’un toplam gazı yüzde kaç azaldı? Bu neden kabul edilir?',
        'Altı motorlu bir gövdede kodun hangi satırları değişir?',
      ],
      answers: [
        'Yalnız yunuslama isteği var. Öndeki iki motorun (M1, M4) işareti −, arkadaki iki motorun (M2, M3) işareti +’dır; yatış ve sapma sıfırdır.',
        `Fark ${miksB.m[2] - miksB.m[0]} yerine 102 kaldı: %${f(100 * (1 - 102 / (miksB.m[2] - miksB.m[0])), 0)} kayıp.`,
        'Ön motorlar 20 − 64 = −44 isterdi. En az 13 alabilmeleri için taban 13 + 64 = 77’ye çıkarıldı.',
        `${miksB.gaz}’dan ${f(miksB.taban, 0)}’a: %${f(100 * (1 - miksB.taban / miksB.gaz), 0)}. Drone alçalır ama istenen açıya gider; açı kaybedilseydi itki yana döner ve drone düşerdi.`,
        'MIKS tablosu ve MOTOR dizisi altı satıra çıkar, döngülerin sınırı 6 olur. Karıştırma ve kaydırma hesabı aynı kalır.',
      ],
      extend: ['Sapma isteğini ±32 PWM ile sınırla ve üç istek birden verilince yatışın ne kadar korunduğunu ölç.', 'M1’i hep 0 yap; yatış isteğinde hangi istenmeyen eksen devreye giriyor, hesapla.', 'Motor PWM’ini karekökle düzelt (itki devrin karesiyle artar) ve toplam itkinin sabit kaldığını kâğıtta göster.'],
    },
    uses: ['Betaflight, ArduPilot gibi uçuş kartı yazılımlarının mikseri', 'Mecanum tekerlekli robotta ileri, yan ve dönüş isteğinin dört tekerleğe dağıtılması', 'Diferansiyel robotta hız ve dönüşün iki motora bölünmesi', 'Hava yastıklı araç ve denizaltı robotlarında itici dağıtımı'],
    extend: ['Hexa ve okto gövdeler için mikser tablosu', 'İtki–PWM eğrisini doğrusallaştırma', 'Motor kaybında yeniden karıştırma'],
  },
  'l21-fuzyon': {
    lab: {
      aim: 'Jiroskop sapmasını iki katına çıkarıp jiroskobun, ivmeölçerin, ortalamanın ve tümler filtrenin hatasını ölçmek; iki ayrı ALFA ile hesabı karşılaştırmak.',
      theory: [
        'Jiroskop hatası zamanla doğrusal büyür: e = b·t. 25–30 s penceresinin RMS değeri b·√((t₂³ − t₁³) / (3·(t₂ − t₁))) olur.',
        '±6° arasında eşit olasılıkla dağılan titreşimin RMS değeri 6/√3’tür.',
        'Tümler filtrede kalıcı hata b·τ, titreşimin kalan bölümü σ·√((1 − α)/(1 + α)) olur; ikisi kareleri toplanarak birleşir.',
        'Jiroskop kullanılmazsa filtre yalnız ortalama alır ve sallanmayı A·ωτ/√(1 + (ωτ)²) genlikli bir hatayla geriden izler.',
      ],
      design: [
        ['Büyüklük', 'Değer', 'Not'],
        ['Jiroskop sapması', '3 °/s', 'derstekinin iki katı'],
        ['Sallanma ve titreşim', '±20°, 5 s; ±6°', 'projedeki gibi'],
        ['ALFA', '0,95 ve 0,99', 'τ = 0,19 s ve 0,99 s'],
      ],
      procedure: [
        'Tümler filtre projesini aç. SAPMA değerini 3, ALFA değerini 0.95 yap ve başlat.',
        'Seri ekranda altıncı RMS hata satırını (25–30 s) bekle; ivme, jiro ve tumler değerlerini yaz.',
        'ALFA değerini 0.99 yap, aynı satırı yeniden oku.',
        'ALFA değerini 0.95’e al ve filtre satırından jiroHiz * dt terimini çıkar: aci = ALFA * aci + (1 - ALFA) * ivmeAci. Hatayı yaz.',
        'Terimi geri koy. ALFA = 0.98 ile sapma kestirimini ekle (KI = 0.5) ve RMS satırının sonuna sapma değişkenini yazdır. 30. saniyedeki değeri oku.',
        'Her satırın kuram değerini hesapla ve karşılaştır.',
      ],
      expected: [
        ['Ölçüm', 'Kuram', 'Simülasyon'],
        ['Yalnız ivmeölçer hatası (RMS)', derece(CF.rmsAcc, 2), '3,62°'],
        ['Yalnız jiroskop hatası (RMS, 25–30 s)', derece(2 * CF.rmsGyro(25, 30), 1), '82,5°'],
        ['Tümler filtre hatası, ALFA = 0,95', derece(fuzH(0.95), 2), '0,77°'],
        ['Tümler filtre hatası, ALFA = 0,99', derece(fuzH(0.99), 2), '3,00°'],
        ['Jiroskopsuz ortalama hatası, ALFA = 0,95', derece(fuzOrt(0.95), 2), '3,33°'],
        ['Öğrenilen jiroskop düzeltmesi', '−3 °/s', '−3,12 °/s'],
      ],
      errors: [
        'SAPMA yerine TITRESIM değiştirilir → ivmeölçer hatası da büyür → yalnız bir sabiti değiştir ve ivme sütununun 3,5° dolayında kaldığını denetle.',
        'İlk RMS satırı okunur → jiroskop hatası küçük görünür → altıncı satırı bekle.',
        'ALFA virgülle yazılır (0,95) → kod derlenmez → ondalık ayırıcı noktadır.',
        'Kestirimde sapma jiroHiz’den çıkarılır → düzeltme ters yönde büyür ve açı kaçar → toplama yaz ya da farkın işaretini çevir.',
      ],
      questions: [
        'ALFA 0,95’ten 0,99’a çıkınca hata neden yaklaşık dört katına çıktı?',
        'Jiroskop sapması iki katına çıktı. ALFA = 0,95’te hata neden iki katına çıkmadı?',
        'ALFA = 0,95 ile jiroskopsuz ortalama, ham ivmeölçerden yalnız biraz iyi. Neden?',
        'Öğrenilen düzeltme neden eksi ve neden tam −3’te durmuyor?',
      ],
      answers: [
        `Kalıcı hata sapma · τ’dur. τ 0,19 s’den 0,99 s’ye çıktı: ${derece(3 * CF.tau(0.01, 0.95), 2)} yerine ${derece(3 * CF.tau(0.01, 0.99), 2)}. Bu payın büyümesi, titreşimin azalmasını kat kat geçti.`,
        `Hatanın bir bölümü titreşimdir (${derece(CF.rmsAcc * Math.sqrt(0.05 / 1.95), 2)}) ve sapmaya bağlı değildir. Derste 1,5 °/s ile 0,60° ölçülmüştü, burada 0,77°.`,
        'Titreşim büyük ölçüde silindi, ama yerine gecikme hatası geldi: 0,2 Hz’lik sallanmada 4,7° genlik, 3,3° RMS.',
        'Jiroskop fazla gösterdiği için düzeltme eksidir. İvmeölçerin titreşimi integrale de girer; değer −3’ün çevresinde biraz oynar.',
      ],
      extend: ['KI değerini 0.2 yap; düzeltmenin −2,5’i geçmesi için gereken süreyi ölç.', 'FREKANS değerini 0.5 yap ve ortalamanın hatasını hesapla, sonra dene.', 'random() yerine sabit frekanslı bir sinüs titreşimi yaz (örneğin 30 Hz) ve filtrenin bunu nasıl geçirdiğine bak.'],
    },
    uses: ['Drone ve uçuş kartlarında yatış ve yunuslama açısı', 'İki tekerlekli denge robotu ve elektrikli kaykay', 'Telefonun ekran döndürmesi ve kamera sabitlemesi', 'Sanal gerçeklik gözlüğünde baş hareketi'],
    extend: ['Pusulayla yaw düzeltmesi', 'Barometre ile ivmeölçeri aynı yöntemle birleştirip dikey hız bulma', 'Tek boyutlu Kalman filtresi yazma'],
  },
};
