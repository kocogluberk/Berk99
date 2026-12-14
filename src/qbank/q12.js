// Soru Bankası — Seviye 12: Mini projeler
// Park sensörü, akıllı ev ışığı, OLED hava istasyonu, hırsız alarmı (durum makinesi), çizgi izleyen robot.
// Bütün sayılar aşağıdaki sabitlerden hesaplanır; metinler şablonla bu değerleri kullanır.
import { sketch, sym, ARROW_DEF } from '../lessons/kit.js';

const fmt = (x, d = 2) => x.toFixed(d).replace('.', ',');
const pct = (x, d = 0) => `%${fmt(x * 100, d)}`;

// ---------------------------------------------------------------- 12.1 park sensörü
const PK = (() => {
  const k = 58;
  const zone = (cm) => (cm < 20 ? 'DUR' : cm < 60 ? 'YAVAS' : 'OK');
  const t35 = 35 * k;
  const t20 = 20 * k;
  const cm2900 = 2900 / k;
  const usCm = 2 / (343 * 100 / 1e6);
  const trace = [1150, 1218, 3500].map((us) => [us, Math.floor(us / k)]);
  const v7 = 50;
  const period7 = 150 + (25 * k) / 1000; // ms
  const step7 = (v7 * period7) / 1000;
  const late7 = 20 - step7;
  const v30 = 331.3 + 0.606 * 30; // m/s
  const usCm30 = 2 / ((v30 * 100) / 1e6);
  const echo30 = 60 * usCm30;
  const read30 = echo30 / k;
  return { k, zone, t35, t20, cm2900, usCm, trace, v7, period7, step7, late7, v30, usCm30, echo30, read30 };
})();

// ---------------------------------------------------------------- 12.2 akıllı ev ışığı
const EV = (() => {
  const iLamp = 12 / 30;
  const pLamp = iLamp * iLamp * 30;
  const vA = (5 * 10) / (10 + 40);
  const adcDark = (1023 * vA) / 5;
  const vDay = (5 * 10) / (10 + 2);
  const adcDay = (1023 * vDay) / 5;
  const r500 = 10000 * (1023 / 500 - 1);
  const r300 = 10000 * (1023 / 300 - 1);
  const rPath = 0.05 + 0.02 + 0.01;
  const vLamp = (12 * 30) / (30 + rPath);
  const swDark = (1023 * 40) / (40 + 10);
  const swDay = (1023 * 2) / (2 + 10);
  return { iLamp, pLamp, vA, adcDark, vDay, adcDay, r500, r300, rPath, vLamp, swDark, swDay };
})();

// ---------------------------------------------------------------- 12.3 hava istasyonu
const WX = (() => {
  const cw = 6;
  const ch = 8;
  const buf = (128 * 64) / 8;
  const buf32 = (128 * 32) / 8;
  const wNem = 'Nem: %52'.length * cw;
  const wSic = 'Sicaklik: 24 C'.length * cw;
  const p = 100840 / 100;
  const p0 = 1013.25;
  const h = 1200;
  const pH = p0 * Math.pow(1 - h / 44330, 5.255);
  const hBack = 44330 * (1 - Math.pow(pH / p0, 1 / 5.255));
  const lines12 = Math.floor((64 - ch) / 12) + 1;
  return { cw, ch, buf, buf32, wNem, wSic, p, p0, h, pH, hBack, lines12, cols: Math.floor(128 / cw), rows: 64 / ch };
})();

// ---------------------------------------------------------------- 12.4 hırsız alarmı
const AL = (() => {
  const tone = (ms) => (ms % 400 < 200 ? 2500 : 1800);
  const kombi5 = 10 ** 5;
  const hFast = kombi5 / 3600;
  const hLock = ((kombi5 / 3) * 30) / 3600;
  const loopHz = 1000 / 20;
  const catchP = 5 / 20;
  const tone2 = (ms) => (ms % 1000 < 300 ? 2500 : 1800);
  return { tone, kombi5, hFast, hLock, loopHz, catchP, tone2 };
})();

// ---------------------------------------------------------------- 12.5 çizgi izleyen robot
const RB = (() => {
  const v150 = (150 / 60) * Math.PI * 6.6;
  const d180 = 180 / 255;
  const vIdeal = 7.4 * d180;
  const vReal = (7.4 - 2) * d180;
  const w4 = (35 - 15) / 13;
  const R4 = (13 / 2) * (35 + 15) / (35 - 15);
  const t90 = Math.PI / 2 / w4;
  const step5a = 60 * 0.006;
  const step5b = 60 * 0.051;
  const w9 = (25 - -25) / 13;
  const t180 = Math.PI / w9;
  const s180 = 25 * t180;
  return { v150, d180, vIdeal, vReal, w4, R4, t90, step5a, step5b, w9, t180, s180 };
})();

// ---------------------------------------------------------------- şekiller
const zoneX = (cm) => 30 + cm * 3.2;
const FIG_ZONES = sketch(
  `${sym.wire([[zoneX(0), 60], [zoneX(100), 60]])}${[0, 20, 60, 100].map((cm) => `${sym.wire([[zoneX(cm), 54], [zoneX(cm), 66]])}${sym.text(zoneX(cm), 82, cm === 100 ? '100 cm' : String(cm))}`).join('')}${sym.dot(zoneX(20), 60)}${sym.dot(zoneX(60), 60)}${sym.text(zoneX(10), 40, 'DUR')}${sym.text(zoneX(40), 40, 'YAVAS')}${sym.text(zoneX(80), 40, 'OK')}`,
  380,
  95,
);

const FIG_ALARM = sketch(
  `${ARROW_DEF}${sym.box(70, 60, 90, 36, 'KAPALI')}${sym.box(200, 60, 90, 36, 'KURULU')}${sym.box(330, 60, 80, 36, 'ALARM')}${sym.arrow(115, 52, 155, 52, '"kur"')}${sym.arrow(245, 52, 290, 52, 'titreşim')}<path class="sk-a" d="M330 82 C 330 130, 70 130, 70 82" marker-end="url(#ar)"/>${sym.text(200, 128, 'şifre (1234)')}`,
  400,
  140,
);

const FIG_LOOP = sketch(
  `${ARROW_DEF}${sym.box(55, 45, 90, 32, '2 × sensör')}${sym.box(165, 45, 80, 32, 'Arduino')}${sym.box(265, 45, 70, 32, 'L298N')}${sym.box(345, 45, 54, 32, 'motor')}${sym.arrow(100, 45, 125, 45, '')}${sym.arrow(205, 45, 230, 45, '')}${sym.arrow(300, 45, 318, 45, '')}<path class="sk-a" d="M345 61 C 345 110, 55 110, 55 61" marker-end="url(#ar)"/>${sym.text(200, 108, 'robot hareket eder, sensörün gördüğü zemin değişir', 'sk-al')}`,
  380,
  120,
);

export default {
  level: 12,
  lessons: [
    // ============================================================ 12.1
    {
      id: 'l12-park',
      intro: [
        { h: 'Proje yöntemi' },
        { p: 'Bu projede parçalar tanıdık (HC-SR04, buzzer, LED); yeni olan **yöntemdir**: işe koddan değil sayılarla yazılmış **gereksinimden** başlamak, sonra **blok şema** ve **bağlantı tablosu**, ardından kod ve her bölgenin ayrı ayrı **testi**. Gereksinim: engel 20 cm’den yakınsa “DUR” (sürekli ses, LED yanık); 20–60 cm “YAVAŞ” (kısa bipler); 60 cm ve üstü “OK” (sessiz). Tam 20 cm YAVAŞ, tam 60 cm OK bölgesindedir.' },
        { fig: FIG_ZONES, caption: 'Mesafe ekseni üç bölgeye ayrılır; dolu nokta: sınır değer sağdaki bölgeye aittir.' },
        { h: 'Ölçüm: 58 sayısı' },
        { p: 'Ses havada (20 °C) ~343 m/s, yani ~0,0343 cm/µs yol alır. Ses engele **gidip döner**: 1 cm uzaklık 2 cm yol, yani ≈ 58 µs demektir. `pulseIn(ECHO, HIGH)` darbenin süresini µs olarak verir; tam sayı bölmesinde **kesir atılır** (19,8 → 19).' },
        { formula: 'cm = t (µs) / 58', where: 'Ses hızı sıcaklıkla değişir (her °C için ~0,6 m/s); 58 oda sıcaklığı içindir.' },
        { h: 'Bölgeleri kodlamak' },
        { code: 'if (cm < 20) {          // DUR: tone(BUZZER, 2000); LED HIGH\n} else if (cm < 60) {   // YAVAS: kısa bip; LED LOW\n} else {                // OK: noTone; LED LOW\n}' },
        { list: ['`else if` zinciri **ilk doğru** koşulda durur; `<` zincirinde en küçük sınır en üste yazılır.', 'Çıkışlar **hafızalıdır**: süresiz `tone()` `noTone()` gelene kadar çalar, LED LOW yazılana kadar yanar. Her dalda yazı, ses ve LED’in üçüne de karar verilir.', 'Sınır değerleri (19, 20, 59, 60 cm) ayrıca test edilir: `<` / `<=` hataları burada görünür.', 'Döngüdeki bekleme tepki süresini belirler: araç iki ölçüm arasında yol alır.'] },
        { box: 'mistake', text: 'Koşulları geniş olandan başlatmak (`if (cm < 60)` önce yazılırsa DUR koluna hiç ulaşılmaz) ve LED’i/buzzer’ı yalnız bir dalda yönetmek.' },
      ],
      questions: [
        {
          kind: 'kavram',
          diff: 1,
          q: '“Engel yakınsa uyar” cümlesi neden iyi bir gereksinim değildir? Park sensörü için bunu ölçülebilir hâle getir ve sınır değerlerin hangi bölgeye ait olduğunu belirt.',
          solution: [
            '“Yakın” herkese göre değişir; sayı ve birim olmadığı için test edilemez.',
            'Ölçülebilir hâli: “< 20 cm: DUR (sürekli ses, LED yanık); 20 ≤ cm < 60: YAVAŞ (kısa bip); ≥ 60 cm: OK (sessiz).”',
            'Sınırlar baştan belli: tam 20 cm YAVAŞ, tam 60 cm OK. Bu sayede test cetvelle yapılabilir ve kod koşulları (`<`) doğrudan yazılır.',
          ],
          answer: 'Sayı ve birim yok. “< 20 DUR, 20–60 YAVAŞ, ≥ 60 OK”; 20 → YAVAŞ, 60 → OK.',
        },
        {
          kind: 'hesap',
          diff: 1,
          q: 'Engel 35 cm uzaktayken ECHO darbesi kaç µs sürer? DUR sınırı olan 20 cm’de kaç µs?',
          given: ['t = cm × 58 µs'],
          solution: [
            `35 cm: 35 × 58 = ${PK.t35} µs.`,
            `20 cm: 20 × 58 = ${PK.t20} µs.`,
          ],
          answer: `${PK.t35} µs ve ${PK.t20} µs`,
          verify: [[PK.t35, 2030, 0.001], [PK.t20, 1160, 0.001]],
        },
        {
          kind: 'hesap',
          diff: 1,
          q: 'ECHO darbesi 2900 µs sürdü. Engel kaç cm uzakta ve hangi bölgede?',
          given: ['cm = t / 58'],
          solution: [
            `2900 / 58 = ${fmt(PK.cm2900, 0)} cm.`,
            `20 ≤ ${fmt(PK.cm2900, 0)} < 60: **${PK.zone(PK.cm2900)}** bölgesi.`,
          ],
          answer: `${fmt(PK.cm2900, 0)} cm; ${PK.zone(PK.cm2900)}`,
          verify: [[PK.cm2900, 50, 0.001]],
        },
        {
          kind: 'hesap',
          diff: 2,
          q: '58 sayısının nereden geldiğini hesapla: ses hızı 343 m/s iken engel 1 cm uzaktaysa yankı kaç µs sonra döner? Neden 29 değil de 58?',
          given: ['v = 343 m/s'],
          solution: [
            '343 m/s = 34 300 cm/s = 0,0343 cm/µs.',
            `Engel 1 cm uzakta: ses 2 cm yol alır (gidiş + dönüş). Süre: 2 / 0,0343 = ${fmt(PK.usCm, 1)} µs ≈ 58.`,
            'Tek yön için 1 / 0,0343 ≈ 29 µs olurdu; yankı gidip döndüğü için iki katı alınır.',
          ],
          answer: `≈ ${fmt(PK.usCm, 1)} µs/cm; gidiş-dönüş olduğu için 2 × 29 ≈ 58`,
          verify: [[PK.usCm, 58.31, 0.001]],
        },
        {
          kind: 'kod',
          diff: 2,
          q: 'Bir öğrenci bölgeleri şöyle yazmış: `if (cm < 60) { YAVAS } else if (cm < 20) { DUR } else { OK }`. 10 cm’de ne olur? Hatayı açıkla ve düzelt.',
          hint: 'Zincir ilk doğru koşulda durur.',
          solution: [
            '10 cm’de ilk koşul `10 < 60` doğrudur: YAVAŞ kolu çalışır, zincir burada biter.',
            '`cm < 20` koşuluna hiçbir zaman ulaşılamaz: 20’den küçük her sayı zaten 60’tan küçüktür. DUR kolu ölü koddur.',
            'Düzeltme: en dar sınır en üste: `if (cm < 20) { DUR } else if (cm < 60) { YAVAS } else { OK }`.',
          ],
          answer: '10 cm’de YAVAŞ çalışır, DUR’a hiç ulaşılmaz. Sıra `cm < 20`, sonra `cm < 60` olmalı.',
        },
        {
          kind: 'kod',
          diff: 2,
          q: 'Kodda `long cm = pulseIn(ECHO, HIGH) / 58;` (tam sayı bölmesi) var. Ölçülen süreler sırasıyla 1150, 1218 ve 3500 µs ise `cm` kaç olur ve hangi kol çalışır?',
          given: ['cm = pulseIn / 58 (tam sayı)', 'kollar: cm < 20, cm < 60, else'],
          solution: [
            ...PK.trace.map(([us, cm]) => `${us} / 58 = ${fmt(us / PK.k, 2)} → kesir atılır, cm = ${cm} → **${PK.zone(cm)}**.`),
            'Dikkat: 1150 µs gerçekte 19,8 cm’dir ama 19 olarak işlenir; tam sayı bölmesi her zaman aşağı keser.',
          ],
          answer: PK.trace.map(([, cm]) => `${cm} cm → ${PK.zone(cm)}`).join(', '),
        },
        {
          kind: 'hesap',
          diff: 2,
          q: 'Araç duvara 50 cm/s hızla yaklaşıyor. Döngü her ölçümden sonra `delay(150)` bekliyor; 25 cm civarında ölçüm ~1,45 ms sürüyor. İki ölçüm arasında araç kaç cm ilerler? DUR uyarısı en kötü durumda kaç cm kala verilir?',
          given: ['v = 50 cm/s', 'bekleme 150 ms', 'ölçüm ≈ 25 × 58 µs'],
          solution: [
            `Bir tur: 150 + ${fmt((25 * 58) / 1000, 2)} = ${fmt(PK.period7, 2)} ms.`,
            `Tur başına yol: 50 × ${fmt(PK.period7 / 1000, 5)} = ${fmt(PK.step7, 2)} cm.`,
            `En kötü durum: bir ölçüm 20 cm’nin hemen üstünde (YAVAŞ); sonraki ölçüme kadar araç ${fmt(PK.step7, 2)} cm daha gelir. Uyarı ${fmt(PK.late7, 1)} cm kala verilir.`,
            'Çözüm: beklemeyi kısaltmak ya da hızlı yaklaşan araçlar için DUR sınırını büyütmek.',
          ],
          answer: `≈ ${fmt(PK.step7, 1)} cm; DUR en geç ≈ ${fmt(PK.late7, 1)} cm’de`,
          verify: [[PK.step7, 7.573, 0.001]],
        },
        {
          kind: 'hesap',
          diff: 3,
          q: 'Hava 30 °C iken ses hızı yaklaşık 331,3 + 0,606 × 30 m/s’dir. Engel gerçekte tam 60 cm uzaktayken ECHO kaç µs sürer, kod (58’e bölerek) kaç cm hesaplar ve hangi bölgeyi gösterir?',
          given: ['v ≈ 331,3 + 0,606 · T (m/s)', 'T = 30 °C', 'gerçek mesafe 60 cm'],
          solution: [
            `Ses hızı: 331,3 + 0,606 × 30 = ${fmt(PK.v30, 2)} m/s = ${fmt(PK.v30 / 1e4, 5)} cm/µs.`,
            `1 cm için gidiş-dönüş: 2 / ${fmt(PK.v30 / 1e4, 5)} = ${fmt(PK.usCm30, 2)} µs.`,
            `60 cm: ${fmt(PK.echo30, 0)} µs. Kod: ${fmt(PK.echo30, 0)} / 58 = ${fmt(PK.read30, 2)} → tam sayı ${Math.floor(PK.read30)}.`,
            `${Math.floor(PK.read30)} < 60: ekranda **${PK.zone(Math.floor(PK.read30))}** görünür; oysa gerçek mesafe OK bölgesinde. Sıcaklık sınır değerlerde bölgeyi değiştirebilir.`,
          ],
          answer: `≈ ${fmt(PK.echo30, 0)} µs; kod ${Math.floor(PK.read30)} cm → ${PK.zone(Math.floor(PK.read30))} (gerçekte OK)`,
          verify: [[PK.read30, 59.2, 0.01]],
        },
        {
          kind: 'yorum',
          diff: 2,
          q: 'Test sırasında engeli 80 cm’ye çektin. Seri port “Durum: OK” yazıyor, ama buzzer ötmeye ve LED yanmaya devam ediyor. Bu gözlemi yorumla; kodda nereye bakarsın?',
          solution: [
            'Seri port OK diyorsa karar doğru veriliyor: else kolu çalışıyor.',
            'Çıkışlar hafızalıdır: DUR kolunda başlatılan süresiz `tone()` ve `digitalWrite(LED, HIGH)`, biri kapatana kadar sürer.',
            'Demek ki else kolunda `noTone(BUZZER);` ve `digitalWrite(LED, LOW);` eksik.',
            'Kural: her dalda üç çıkışa da (yazı, ses, LED) karar ver.',
          ],
          answer: 'Else kolunda noTone ve LED LOW eksik; çıkışlar önceki değerini koruyor.',
        },
        {
          kind: 'tasarim',
          diff: 3,
          q: 'Engel tam 20 cm civarında dururken durum DUR ile YAVAŞ arasında gidip geliyor ve buzzer cızırdıyor. Histerezisli bir çözüm tasarla: hangi eşikleri seçersin, hangi değişkene ihtiyaç var, kodun mantığı nasıl olur?',
          hint: 'Girmek ve çıkmak için iki farklı sınır.',
          solution: [
            'Neden: ölçüm milimetrelerle oynar; tek eşiğin tam üstündeki değer her turda bir altına bir üstüne geçer.',
            'Histerezis: DUR’a **20 cm’nin altında** girilir, ancak **23 cm’ye** çıkınca bırakılır. Aradaki 3 cm’lik bant ölçüm gürültüsünden geniş seçilir.',
            'Değişken: `bool durModu = false;` (şu an DUR’da mıyız?).',
            'Mantık: `if (!durModu && cm < 20) durModu = true; else if (durModu && cm >= 23) durModu = false;` Ardından `if (durModu) { DUR } else if (cm < 60) { YAVAS } else { OK }`.',
            'Aynı yöntem 60 cm sınırına da uygulanabilir (ör. 60’ta gir, 63’te çık). Değerlendirme: iki eşik, durum değişkeni, eşik farkının gerekçesi.',
          ],
          answer: 'DUR’a < 20 cm’de gir, ≥ 23 cm’de çık; durumu bir bool değişkende tut.',
        },
        {
          kind: 'yorum',
          diff: 3,
          q: 'Gerçek bir park sensörü kumaş bir perdeye doğru tutulunca sürekli “DUR” gösteriyor, oysa perde 1 m uzakta. Neden olabilir, kodu nasıl düzeltirsin?',
          hint: '`pulseIn` yankı gelmezse ne döndürür?',
          solution: [
            'Kumaş gibi yumuşak ya da eğik yüzeyler sesi yutar veya başka yöne yansıtır; sensöre yankı dönmez.',
            'Yankı gelmezse `pulseIn` zaman aşımına uğrar ve **0** döndürür. Kod 0 / 58 = 0 cm hesaplar; 0 < 20 olduğu için DUR çalışır.',
            'Düzeltme: `if (cm == 0) { /* geçersiz ölçüm: önceki durumu koru ya da “ÖLÇÜM YOK” yaz */ }` gibi ayrı bir dal; gerekirse `pulseIn(ECHO, HIGH, 30000)` ile zaman aşımını açıkça vermek.',
          ],
          answer: 'Yankı gelmiyor, pulseIn 0 döndürüyor ve 0 cm DUR sayılıyor. cm == 0 ayrı ele alınmalı.',
        },
      ],
    },

    // ============================================================ 12.2
    {
      id: 'l12-ev',
      intro: [
        { h: 'İki sensör, bir karar' },
        { p: 'Koridor lambası **karanlıkta biri geçince** yanmalı; gündüz ya da kimse yokken yanmamalı. Girişlerin bütün birleşimlerini yazan **doğruluk tablosunda** yalnız bir satır AÇIK’tır: lamba = karanlık **VE** hareket (`&&`). `||` yazılsaydı üç satır AÇIK olurdu. Her yeni giriş satır sayısını ikiye katlar (2 giriş → 4, 3 giriş → 8).' },
        { table: { head: ['Işık', 'Hareket', 'Lamba'], rows: [['Karanlık', 'Var', '**AÇIK**'], ['Karanlık', 'Yok', 'Kapalı'], ['Aydınlık', 'Var', 'Kapalı'], ['Aydınlık', 'Yok', 'Kapalı']] } },
        { h: 'Işığı ölçmek: LDR bölücü' },
        { p: 'LDR, ışık arttıkça direnci düşen bir dirençtir. Arduino gerilim ölçtüğü için LDR (üstte, 5 V tarafında) sabit 10 kΩ ile (altta) seri bağlanır ve ortadaki gerilim A0’dan okunur. Işık artınca R_LDR küçülür, A0 **yükselir**: küçük sayı karanlık demektir, koşul `isik < KARANLIK` olur. Eşik, LDR direncinin sabit dirence yaklaştığı yerdedir; bölücü en duyarlı orada çalışır.' },
        { formula: 'V(A0) = 5 V · R / (R + R_LDR)      sayı ≈ 1023 · V(A0) / 5' },
        { h: 'Gücü anahtarlamak: röle' },
        { p: 'Röle, bobini enerjilenince kontağını çeken elektrikli bir anahtardır; bobin (5 V kontrol) tarafı ile kontak (12 V güç) tarafı **elektriksel olarak ayrıdır**. **COM** ortak uç; **NO** bobin enerjisizken açık, **NC** kapalıdır. Lamba COM–NO üzerinden bağlanır: kart kapanırsa lamba söner (güvenli varsayılan). Modül **aktif-LOW**’dur: yakmak için LOW, söndürmek için HIGH yazılır; `setup()` içinde pin hemen HIGH yapılır.' },
        { p: 'PIR sensörü hareketi algılayınca çıkışını bir **tutma süresi** boyunca (bu derste 2 s) HIGH tutar; lamba son hareketten sonra bu kadar daha yanar.' },
        { box: 'mistake', text: 'Eşiğin yönünü ters yazmak (`isik > KARANLIK`), `else` dalını unutup röleyi hiç bırakmamak, aktif-LOW mantığını unutup lambayı tam tersi koşullarda yakmak.' },
        { box: 'warn', text: 'Şebeke (230 V) lambası için röle tarafı yalıtımlı kutuda olmalı, sigorta konmalı ve tesisatı bir elektrikçi yapmalı. Bu projede güvenli 12 V kullanılır.' },
      ],
      questions: [
        {
          kind: 'kavram',
          diff: 1,
          q: 'Koridor lambası için doğruluk tablosunu kur. Koşulu `&&` yerine `||` ile yazsaydın lamba hangi durumlarda yanardı, bunun gerçek hayattaki sonucu ne olurdu?',
          solution: [
            'Tablo: (karanlık, var) → AÇIK; (karanlık, yok), (aydınlık, var), (aydınlık, yok) → kapalı. Tek AÇIK satır: lamba = karanlık && hareket.',
            '`||` ile üç satır AÇIK olur: karanlıkta kimse yokken de (bütün gece) ve gündüz her geçende de lamba yanar.',
            'Sonuç: enerji israfı ve amaçsız çalışan bir sistem. Yalnız (aydınlık, yok) satırında söner.',
          ],
          answer: 'Lamba = karanlık && hareket. `||` ile gece boyunca ve gündüz her geçişte yanardı.',
        },
        {
          kind: 'hesap',
          diff: 1,
          q: '12 V’luk kaynağa bağlı lambanın direnci 30 Ω. Lamba kaç A çeker, kaç W harcar? Bu akım bir Arduino pininin güvenle verebildiği 20 mA’in kaç katıdır?',
          given: ['V = 12 V', 'R = 30 Ω', 'pin sınırı ≈ 20 mA'],
          solution: [
            `I = 12 / 30 = ${fmt(EV.iLamp, 1)} A.`,
            `P = I² · R = ${fmt(EV.iLamp, 1)}² × 30 = ${fmt(EV.pLamp, 1)} W (ya da 12² / 30).`,
            `Oran: ${fmt(EV.iLamp * 1000, 0)} / 20 = ${fmt(EV.iLamp / 0.02, 0)} kat; üstelik pin 12 V değil en çok 5 V verir. Bu yüzden röle gerekir.`,
          ],
          answer: `${fmt(EV.iLamp, 1)} A, ${fmt(EV.pLamp, 1)} W; pin sınırının ${fmt(EV.iLamp / 0.02, 0)} katı`,
          verify: [[EV.pLamp, 144 / 30, 0.001]],
        },
        {
          kind: 'hesap',
          diff: 2,
          q: 'LDR üstte, 10 kΩ altta. Karanlık koridorda LDR 40 kΩ, gündüz 2 kΩ. Her durumda A0 gerilimini ve `analogRead` değerini bul. KARANLIK = 500 eşiğiyle doğru karar verilir mi?',
          given: ['R = 10 kΩ (alt)', 'R_LDR: 40 kΩ (karanlık), 2 kΩ (gündüz)', 'sayı ≈ 1023 · V / 5'],
          solution: [
            `Karanlık: V = 5 × 10 / (10 + 40) = ${fmt(EV.vA, 2)} V → ${fmt(EV.adcDark, 1)} ≈ ${Math.round(EV.adcDark)}.`,
            `Gündüz: V = 5 × 10 / (10 + 2) = ${fmt(EV.vDay, 3)} V → ${fmt(EV.adcDay, 1)} ≈ ${Math.round(EV.adcDay)}.`,
            `${Math.round(EV.adcDark)} < 500 → karanlık (doğru); ${Math.round(EV.adcDay)} > 500 → aydınlık (doğru). İki değer eşiğin iki yanında, aralarında geniş pay var.`,
          ],
          answer: `Karanlık ≈ ${fmt(EV.vA, 1)} V / ${Math.round(EV.adcDark)}, gündüz ≈ ${fmt(EV.vDay, 2)} V / ${Math.round(EV.adcDay)}; karar doğru`,
          verify: [[EV.adcDark, 204.6, 0.001], [EV.adcDay, 852.5, 0.001]],
        },
        {
          kind: 'hesap',
          diff: 2,
          q: 'Okuma tam 500 olduğunda LDR’nin direnci kaç kΩ’dur? Eşiği 300’e düşürürsen lambanın yanması için LDR’nin direnci en az kaç kΩ olmalı (yani ortam ne kadar kararmalı)?',
          given: ['sayı = 1023 · R / (R + R_LDR)', 'R = 10 kΩ'],
          hint: 'Formülü R_LDR için çöz: R_LDR = R · (1023 / sayı − 1).',
          solution: [
            `Eşik 500: R_LDR = 10 × (1023 / 500 − 1) = ${fmt(EV.r500 / 1000, 2)} kΩ: sabit dirence neredeyse eşit.`,
            `Eşik 300: R_LDR = 10 × (1023 / 300 − 1) = ${fmt(EV.r300 / 1000, 2)} kΩ.`,
            'LDR’nin direnci karanlıkta arttığı için eşik 300’de lamba ancak daha karanlıkta (LDR > 24 kΩ) yanar.',
          ],
          answer: `500 → ${fmt(EV.r500 / 1000, 2)} kΩ; 300 → ${fmt(EV.r300 / 1000, 1)} kΩ (daha karanlık gerekir)`,
          verify: [[(1023 * 10000) / (10000 + EV.r500), 500, 0.001], [(1023 * 10000) / (10000 + EV.r300), 300, 0.001]],
        },
        {
          kind: 'hesap',
          diff: 2,
          q: 'Lamba (30 Ω) 12 V kaynaktan röle kontağı üzerinden besleniyor. Kontak 50 mΩ, kaynağın iç direnci 20 mΩ, kablolar toplam 10 mΩ. Lambanın uçlarında kaç V kalır, yolda kaç mV kaybolur?',
          given: ['R_lamba = 30 Ω', 'yol: 50 + 20 + 10 mΩ', 'V = 12 V'],
          solution: [
            `Yol direnci: ${fmt(EV.rPath * 1000, 0)} mΩ = ${fmt(EV.rPath, 2)} Ω.`,
            `Akım: 12 / (30 + ${fmt(EV.rPath, 2)}) = ${fmt(12 / (30 + EV.rPath), 4)} A.`,
            `Lamba gerilimi: ${fmt(12 / (30 + EV.rPath), 4)} × 30 = ${fmt(EV.vLamp, 3)} V; kayıp ${fmt((12 - EV.vLamp) * 1000, 1)} mV.`,
            'Yorum: kontak ve kablo dirençleri küçük yüklerde ihmal edilebilir; amperlerce akımda önem kazanır.',
          ],
          answer: `≈ ${fmt(EV.vLamp, 3)} V; ≈ ${fmt((12 - EV.vLamp) * 1000, 0)} mV kayıp`,
          verify: [[EV.vLamp, 11.968, 0.0005]],
        },
        {
          kind: 'kavram',
          diff: 2,
          q: 'Röle modülü aktif-LOW. Bu ne demektir? `setup()` içinde neden hemen `digitalWrite(ROLE, HIGH)` yazılır? Lamba neden NC’ye değil NO’ya bağlanır?',
          solution: [
            'Aktif-LOW: giriş pini LOW olunca röle çeker (bobin enerjilenir). Yakmak için LOW, söndürmek için HIGH yazılır; mantık terstir.',
            'Pin çıkış yapıldığında varsayılan LOW’dur; HIGH yazılmazsa kart açılır açılmaz röle çeker ve lamba yanar. `setup()` başında HIGH yazmak lambayı kapalı başlatır (gerçek kartta önce HIGH yazıp sonra pinMode OUTPUT yapmak anlık tetiklemeyi de önler).',
            'NO bobin enerjisizken açıktır: Arduino kapanırsa, USB çıkarsa ya da kod takılırsa bobin bırakır ve lamba söner. Bu, güvenli varsayılan durumdur. NC’ye bağlansaydı mantık tersine döner, kart kapalıyken lamba yanardı.',
          ],
          answer: 'LOW → röle çeker. setup’ta HIGH lambayı kapalı başlatır. NO, enerji kesilince lambayı söndüren güvenli taraftır.',
        },
        {
          kind: 'kod',
          diff: 2,
          q: 'Başlangıç kodu `isik = analogRead(A0)` ve `hareket = digitalRead(PIR) == HIGH` değerlerini okuyor; röle pin 7’de ve aktif-LOW, `KARANLIK = 500`. Karar ve sürme bölümünü yaz; her satırı açıkla.',
          given: ['int isik = analogRead(A0);', 'bool hareket = digitalRead(PIR) == HIGH;', 'const int ROLE = 7, KARANLIK = 500;'],
          solution: [
            '`if (isik < KARANLIK && hareket) {` → tek AÇIK satır: karanlık VE hareket.',
            '`  digitalWrite(ROLE, LOW);` → aktif-LOW: röle çeker, lamba yanar. `Serial.println("Lamba: ACIK");` isteğe bağlı.',
            '`} else {` → kalan üç satırın hepsi.',
            '`  digitalWrite(ROLE, HIGH);` → röle bırakır, lamba söner. Bu dal yazılmazsa pin son değerini korur ve lamba hiç sönmez.',
            '`}`',
          ],
          answer: 'if (isik < KARANLIK && hareket) digitalWrite(ROLE, LOW); else digitalWrite(ROLE, HIGH);',
        },
        {
          kind: 'yorum',
          diff: 2,
          q: 'Karanlıkta hareket olunca röle modülünün LED’i yanıyor ve “tık” sesi geliyor, ama lamba yanmıyor. Multimetreyle COM ucunda 12 V, NO ucunda 0 V, NC ucunda 12 V ölçtün. Yorumla.',
          solution: [
            'Kontrol tarafı görevini yapıyor: kod doğru karar veriyor, pin LOW, bobin çekiyor (LED ve tık sesi).',
            'Ölçüm: COM’da 12 V var; röle çekmişken COM–NO kapalı olmalı ve NO’da da 12 V görülmeliydi. NO 0 V, NC 12 V.',
            'Bu, multimetrenin bağlı olduğu anda kontağın NC tarafında olduğunu gösterir: ya ölçüm röle bırakıkken yapıldı, ya da etiketler/kablolar karışık (lamba NC’ye bağlı ya da NO/NC yer değiştirmiş).',
            'Yapılacak: röle çekiliyken yeniden ölç; NO’da hâlâ 0 V varsa kontak arızalıdır. Lambanın NO’ya bağlı olduğunu ve lambanın öbür ucunun kaynağın − ucuna gittiğini kontrol et.',
          ],
          answer: 'Kontrol tarafı sağlam; sorun güç tarafında: lamba muhtemelen NC’ye bağlı ya da kontak arızalı. Röle çekiliyken NO’da 12 V görülmeli.',
        },
        {
          kind: 'hesap',
          diff: 3,
          q: 'LDR ile 10 kΩ’un yerini değiştirdin (10 kΩ üstte, LDR altta). Karanlıkta LDR 40 kΩ, gündüz 2 kΩ. Yeni okumalar ne olur? Koşulu nasıl değiştirmelisin?',
          given: ['sayı = 1023 · R_LDR / (R_LDR + 10 kΩ)'],
          solution: [
            `Karanlık: 1023 × 40 / 50 = ${fmt(EV.swDark, 1)}.`,
            `Gündüz: 1023 × 2 / 12 = ${fmt(EV.swDay, 1)}.`,
            'Yön tersine döndü: artık büyük sayı karanlık demek. Koşul `isik > KARANLIK` olmalı (500 eşiği yine iki değerin arasında kalıyor).',
            `Kontrol: iki bağlantının okumaları toplamı 1023’tür (${fmt(EV.adcDark, 1)} + ${fmt(EV.swDark, 1)} = ${fmt(EV.adcDark + EV.swDark, 0)}).`,
          ],
          answer: `Karanlık ≈ ${Math.round(EV.swDark)}, gündüz ≈ ${Math.round(EV.swDay)}; koşul isik > KARANLIK olmalı`,
          verify: [[EV.swDark, 1023 - EV.adcDark, 0.001], [EV.swDay, 170.5, 0.001]],
        },
        {
          kind: 'tasarim',
          diff: 3,
          q: 'Lamba, son hareketten sonra **30 saniye** daha yansın ve her yeni harekette süre yenilensin. `delay` kullanmadan çözümü tasarla: hangi değişkenler gerekir, koşul nasıl yazılır?',
          hint: '`millis()` ile son hareketin zamanını sakla.',
          solution: [
            'Değişken: `unsigned long sonHareket = 0;` ve `const unsigned long SURE = 30000;` (ms).',
            'Her turda: `if (hareket) sonHareket = millis();` → her yeni hareket zamanı yeniler.',
            'Karar: `bool acik = (isik < KARANLIK) && (millis() - sonHareket < SURE);` (ilk açılışta yanlış tetiklememesi için ayrıca bir “hiç hareket olmadı” bayrağı tutulabilir).',
            'Sürme: `digitalWrite(ROLE, acik ? LOW : HIGH);` (aktif-LOW).',
            '`millis() - sonHareket` biçimi, millis() taştığında da (yaklaşık 49 günde bir) doğru çalışır. `delay(30000)` kullanılsaydı bu sürede sensörler okunamazdı.',
            'Ek: lamba yanınca ortam aydınlanıp LDR eşiği geçebilir; yanarken karanlık şartını aramamak ya da LDR’yi lambayı görmeyecek yere koymak gerekir.',
          ],
          answer: 'sonHareket = millis() (hareket varken); lamba = karanlık && (millis() − sonHareket < 30000); delay yok.',
        },
        {
          kind: 'yorum',
          diff: 3,
          q: 'Gerçek bir kurulumda LDR lambanın ışığını görebilecek yere konmuş. Karanlıkta biri geçince lamba saniyede birkaç kez yanıp sönmeye başlıyor. Nedenini açıkla ve iki çözüm öner.',
          hint: 'Çıkış girişi etkiliyor mu?',
          solution: [
            'Lamba yanınca LDR aydınlanır, okuma eşiğin üstüne çıkar: kod “aydınlık” der ve lambayı söndürür. Lamba sönünce ortam yeniden kararır, kod tekrar yakar. Çıkış girişi beslediği için sistem salınır.',
            'Çözüm 1 (donanım): LDR’yi lambanın ışığını görmeyeceği yere/yöne koymak.',
            'Çözüm 2 (yazılım): lamba yanarken ışık koşulunu değerlendirmemek (yalnız yanma kararında karanlık sorulur) ya da açma ve kapama için farklı eşikler (histerezis) ve en kısa yanma süresi kullanmak.',
          ],
          answer: 'Lamba LDR’yi aydınlatıp kendini söndürüyor (geri besleme salınımı). LDR’yi gizle ya da yanarken ışık koşulunu yok say/histerezis kullan.',
        },
      ],
    },

    // ============================================================ 12.3
    {
      id: 'l12-hava',
      intro: [
        { h: 'Ölç, karar ver, göster' },
        { p: 'Hava istasyonu gömülü cihazların ortak iskeletini taşır: sensörlerden **ölçer**, basit bir kuralla **karar verir**, sonucu ekranda **gösterir**. Sistem: **DHT11** (pin 2) sıcaklık ve nem; **BMP280** (I2C, 0x76) basınç; **OLED SSD1306** (I2C, 0x3C) 128 × 64 piksel ekran.' },
        { h: 'Bir hat, iki cihaz: I2C' },
        { p: 'I2C iki telli bir veri yoludur: **SDA** veri, **SCL** saat. Hattaki cihazlar paralel bağlıdır; Arduino her konuşmaya bir **adresle** başlar ve yalnız o adresin sahibi cevap verir. Aynı adresli iki cihaz aynı hatta kullanılamaz (ikisi birden cevap verir, veri bozulur). Uno’da SDA = A4, SCL = A5. DHT11 I2C konuşmaz; kendi tek telli protokolüyle ayrı bir pinden okunur.' },
        { list: ['`bmp.readPressure()` **pascal** döndürür; 1 hPa = 100 Pa, bu yüzden `/ 100.0`.', '`(int)t` kesri **atar**, yuvarlamaz: 24,9 → 24.', 'Deniz seviyesinde ortalama basınç 1013,25 hPa; yükseldikçe düşer (ilk 100 m’de ~12 hPa). Sabit “1000 hPa altı yağmur” eşiği yalnız deniz seviyesine yakın yerlerde anlamlıdır; asıl ipucu basıncın değişim hızıdır.'] },
        { h: 'OLED’e yazmak' },
        { code: 'ekran.clearDisplay();      // tamponu temizle\nekran.setCursor(0, 40);    // x = 0, y = 40 (sol üstten, y aşağı artar)\nekran.print("Basinc: ");\nekran.print((int)p);\nekran.println(" hPa");\nekran.display();           // tamponu ekrana gönder' },
        { p: 'Kütüphane önce RAM’deki bir **tampona** çizer; `display()` çağrılınca hepsi ekrana gider. Tampon 128 × 64 / 8 = 1024 bayttır: Uno’nun 2 KB RAM’inin yarısı. `setTextSize(1)` ile her karakter 6 × 8 piksel kaplar; bir satıra 21 karakter sığar. `print` imleci yazının sonunda bırakır, `println` alt satırın başına geçer.' },
        { formula: 'p(h) ≈ p₀ · (1 − h / 44330)^5,255', where: 'p₀ = 1013,25 hPa (deniz seviyesi), h: rakım (m). Standart atmosfer yaklaşımı.' },
        { box: 'mistake', text: '`clearDisplay()` ya da `display()` çağrısını unutmak (yazılar üst üste biner ya da ekran hiç değişmez); yanlış I2C adresi (0x3C/0x3D, 0x76/0x77); basıncı Pa olarak karşılaştırmak.' },
      ],
      questions: [
        {
          kind: 'kavram',
          diff: 1,
          q: 'OLED ve BMP280 aynı iki tele (SDA, SCL) bağlı. Arduino hangisiyle konuştuğunu nasıl ayırt eder? Aynı hatta iki BMP280 kullanmak istersen neye dikkat edersin? DHT11 neden bu hatta değil?',
          solution: [
            'I2C’de her cihazın bir **adresi** vardır (OLED 0x3C, BMP280 0x76). Arduino konuşmaya adresle başlar; yalnız o adresin sahibi cevap verir, diğerleri susar.',
            'İki BMP280 aynı adreste (0x76) kalırsa aynı anda cevap verirler ve veri bozulur. Birinin adresi modül üzerindeki ayarla (SDO ucu) 0x77 yapılır.',
            'DHT11 I2C konuşmaz; kendine özgü tek telli bir protokolü vardır. Bu yüzden ayrı bir dijital pine (2) bağlanır ve ayrı kütüphaneyle okunur.',
          ],
          answer: 'Adresle (0x3C, 0x76). İkinci BMP280’in adresi 0x77 yapılmalı. DHT11 I2C değil, kendi tek telli protokolünü kullanır.',
        },
        {
          kind: 'hesap',
          diff: 1,
          q: 'I2C adresleri 0x3C, 0x76 ve 0x77 onluk tabanda kaçtır?',
          given: ['0x: 16’lık taban'],
          solution: [
            `0x3C = 3 × 16 + 12 = ${3 * 16 + 12}.`,
            `0x76 = 7 × 16 + 6 = ${7 * 16 + 6}.`,
            `0x77 = 7 × 16 + 7 = ${7 * 16 + 7}.`,
          ],
          answer: `${0x3c}, ${0x76}, ${0x77}`,
          verify: [[3 * 16 + 12, 0x3c, 0], [7 * 16 + 6, 0x76, 0]],
        },
        {
          kind: 'hesap',
          diff: 1,
          q: 'SSD1306 kütüphanesi her pikseli 1 bitle tamponda tutar. 128 × 64 ekranın tamponu kaç bayttır, Uno’nun 2048 baytlık RAM’inin yüzde kaçıdır? 128 × 32’lik ekranda tampon kaç bayt olur?',
          given: ['1 piksel = 1 bit', '1 bayt = 8 bit', 'Uno RAM = 2048 bayt'],
          solution: [
            `128 × 64 = ${128 * 64} piksel → ${128 * 64} / 8 = ${WX.buf} bayt.`,
            `Oran: ${WX.buf} / 2048 = ${pct(WX.buf / 2048)}.`,
            `128 × 32: ${WX.buf32} bayt.`,
            'Yorum: kalan RAM değişkenler, String’ler ve yığın için yetmezse `begin()` başarısız olur ve ekran açılmaz.',
          ],
          answer: `${WX.buf} bayt (${pct(WX.buf / 2048)}); 128 × 32 için ${WX.buf32} bayt`,
          verify: [[WX.buf, 1024, 0], [WX.buf32, 512, 0]],
        },
        {
          kind: 'hesap',
          diff: 2,
          q: '`setTextSize(1)` ile her karakter 6 piksel genişliğinde. "Nem: %52" ve "Sicaklik: 24 C" satırları kaç piksel tutar? İkinci satır `setTextSize(2)` ile 128 piksele sığar mı?',
          given: ['karakter genişliği 6 px (boyut 1)', 'ekran 128 px'],
          hint: 'Boşluklar ve işaretler de karakterdir.',
          solution: [
            `"Nem: %52" 8 karakter: 8 × 6 = ${WX.wNem} px.`,
            `"Sicaklik: 24 C" 14 karakter: 14 × 6 = ${WX.wSic} px; sığar.`,
            `Boyut 2’de karakter 12 px: 14 × 12 = ${WX.wSic * 2} px > 128: sığmaz, taşan kısım kesilir ya da alt satıra kayar.`,
          ],
          answer: `${WX.wNem} px ve ${WX.wSic} px; boyut 2’de ${WX.wSic * 2} px, sığmaz`,
          verify: [[WX.wSic, 84, 0], [WX.wNem, 48, 0]],
        },
        {
          kind: 'hesap',
          diff: 2,
          q: '`bmp.readPressure()` 100840 döndürdü. `p = readPressure() / 100.0` kaç olur, ekranda `(int)p` ne yazar, `p < 1000` koşulu doğru mu? Bölmeyi unutsaydın ne olurdu?',
          given: ['p = readPressure() / 100.0', 'ekrana (int)p'],
          solution: [
            `p = 100840 / 100,0 = ${fmt(WX.p, 1)} hPa.`,
            `Ekran: (int)${fmt(WX.p, 1)} = ${Math.trunc(WX.p)} (kesir atılır).`,
            `${fmt(WX.p, 1)} < 1000 yanlış: uyarı satırı görünmez.`,
            'Bölme unutulsaydı p = 100840 olurdu: koşul hiçbir zaman doğru çıkmaz, ekranda da anlamsız bir sayı yazardı.',
          ],
          answer: `p = ${fmt(WX.p, 1)} hPa; ekranda ${Math.trunc(WX.p)}; koşul yanlış`,
          verify: [[WX.p, 1008.4, 0.0001]],
        },
        {
          kind: 'hesap',
          diff: 3,
          q: `İstasyon ${WX.h} m rakımlı bir şehre kuruluyor. Güzel bir günde yaklaşık kaç hPa okunur? “1000 hPa’nın altı yağmur” kuralı orada ne yapar? Sonucunu ters formülle (h = 44330 · (1 − (p/p₀)^(1/5,255))) doğrula.`,
          given: [`p₀ = ${fmt(WX.p0, 2)} hPa`, 'p = p₀ · (1 − h / 44330)^5,255', `h = ${WX.h} m`],
          solution: [
            `1 − ${WX.h} / 44330 = ${fmt(1 - WX.h / 44330, 5)}.`,
            `Üs: ${fmt(1 - WX.h / 44330, 5)}^5,255 = ${fmt(Math.pow(1 - WX.h / 44330, 5.255), 4)}.`,
            `p = ${fmt(WX.p0, 2)} × ${fmt(Math.pow(1 - WX.h / 44330, 5.255), 4)} ≈ ${fmt(WX.pH, 1)} hPa.`,
            `Ters formül: h = 44330 × (1 − (${fmt(WX.pH, 1)} / ${fmt(WX.p0, 2)})^(1/5,255)) = ${fmt(WX.hBack, 0)} m. Tutarlı.`,
            `${fmt(WX.pH, 0)} < 1000: “YAGMUR?” hava ne olursa olsun sürekli yanar. Eşik yerel normal basınca göre seçilmeli ya da karar basıncın değişimine bağlanmalı.`,
          ],
          answer: `≈ ${fmt(WX.pH, 0)} hPa; sabit 1000 hPa eşiği uyarıyı sürekli yakar.`,
          verify: [[WX.hBack, WX.h, 0.0001], [WX.pH, 877.2, 0.002]],
        },
        {
          kind: 'kod',
          diff: 2,
          q: 'Ekranda sıcaklık (y = 16) ve nem (y = 28) satırları var. 40. satıra `Basinc: 1013 hPa` biçiminde basıncı, basınç 1000 hPa’nın altındaysa 52. satıra `YAGMUR?` yazan kodu yaz. Bu satırlar `display()` çağrısından önce mi sonra mı gelmeli?',
          given: ['float p = bmp.readPressure() / 100.0;', 'ekran.display(); döngünün sonunda'],
          solution: [
            '`ekran.setCursor(0, 40);` → imleç 4. satırın başına.',
            '`ekran.print("Basinc: "); ekran.print((int)p); ekran.println(" hPa");` → etiket, sayı ve birim arka arkaya; print imleci yazının sonunda bırakır.',
            '`if (p < 1000) { ekran.setCursor(0, 52); ekran.println("YAGMUR?"); }` → karar ve uyarı.',
            'Hepsi `display()`’den **önce** yazılır: çizimler tampona yapılır, `display()` tamponu ekrana gönderir. Sonra yazılanlar bir sonraki tura kadar görünmez (ve `clearDisplay` ile silinir).',
          ],
          answer: 'setCursor(0,40) + print("Basinc: ") + print((int)p) + println(" hPa"); if (p < 1000) { setCursor(0,52); println("YAGMUR?"); } — display()’den önce.',
        },
        {
          kind: 'yorum',
          diff: 2,
          q: 'Ekranda değişen rakamlar okunmaz bir lekeye dönüşüyor; bir kez çıkan “YAGMUR?” yazısı basınç yükselse de silinmiyor. Yorumla ve düzelt.',
          solution: [
            'İki belirti de aynı nedene işaret eder: tampon her turda temizlenmiyor.',
            'Yeni rakamlar eskilerinin üstüne çiziliyor (piksel yakılır ama söndürülmez) → leke.',
            '“YAGMUR?” bir kez tampona yazıldıktan sonra, koşul yanlış olsa bile silen bir şey yok.',
            'Düzeltme: döngünün çizim kısmının başında `ekran.clearDisplay();` çağır; sonra bütün satırları yeniden yaz ve en sonda `display()`.',
          ],
          answer: '`clearDisplay()` eksik: tampon temizlenmediği için eski çizimler kalıyor.',
        },
        {
          kind: 'yorum',
          diff: 2,
          q: 'Seri portta sıcaklık, nem ve basınç düzgün görünüyor ama OLED tamamen boş. Olası nedenleri olasılık sırasıyla yaz ve her birini nasıl kontrol edeceğini söyle.',
          solution: [
            'Sensörler okunduğuna göre Arduino ve BMP280 (aynı I2C hattı) çalışıyor; sorun ekrana özgü.',
            '1. **Adres**: bazı SSD1306 modülleri 0x3D’dedir. `begin(…, 0x3D)` dene ya da bir I2C tarayıcı çalıştır.',
            '2. **`display()` eksik**: tampona çizilip ekrana gönderilmiyor. Kodu kontrol et.',
            '3. **Bellek**: 1024 baytlık tampon ayrılamazsa `begin()` false döner; dönüş değerini seri porta yazdır.',
            '4. **Besleme/bağlantı**: OLED’in VCC/GND’si; SDA/SCL BMP280 ile paylaşıldığı için muhtemelen doğru, ama modülün kendi lehimlerine bak.',
          ],
          answer: 'Adres (0x3D?), display() eksikliği, bellek yetersizliği (begin false), besleme — sırasıyla kontrol edilir.',
        },
        {
          kind: 'tasarim',
          diff: 3,
          q: 'Sabit 1000 hPa eşiği yerine basınç **değişimine** dayalı bir uyarı tasarla: 3 saatte 3 hPa’dan fazla düşüş “HAVA BOZUYOR”, 6 hPa’dan fazla düşüş “FIRTINA?”. Ölçüm aralığı, saklama yapısı, bellek ihtiyacı ve titremeyi önleme dâhil.',
          hint: 'Son 3 saatin değerlerini dairesel bir dizide tut.',
          solution: [
            'Ölçüm: her 10 dakikada bir basıncı kaydet (`millis()` ile, delay olmadan). 3 saat = 18 ölçüm; şimdiki değerle 18 önceki değer karşılaştırılır.',
            'Saklama: `float gecmis[18];` ve dönen bir indeks (dairesel tampon). Bellek: 18 × 4 = 72 bayt; Uno’da OLED tamponundan sonra rahatça sığar. Hassasiyet gerekmezse `int` (hPa × 10) ile 36 bayt.',
            'Karar: `dusus = gecmis[eski] - p;` `dusus > 6` → “FIRTINA?”, `dusus > 3` → “HAVA BOZUYOR”, aksi hâlde uyarı yok. İlk 3 saat dolmadan karar verilmez (“veri toplanıyor”).',
            'Titreme: uyarıyı 3 hPa’da aç, 2 hPa’nın altına inmeden kapatma (histerezis); bir bool değişkende uyarı durumunu tut.',
            'Avantaj: rakımdan bağımsızdır; her şehirde aynı kod çalışır. Değerlendirme: örnekleme aralığı, dizi boyutu ve bellek hesabı, eşikler, histerezis.',
          ],
          answer: '10 dakikada bir örnek, 18 elemanlı dairesel dizi (72 bayt), 3 saatlik düşüşle karar, histerezisli uyarı.',
        },
        {
          kind: 'hesap',
          diff: 3,
          q: '`setTextSize(1)` ile karakter 6 × 8 piksel. Satırlar bitişik yazılırsa ekranda kaç satır ve satır başına kaç karakter olur? Okunabilirlik için satırlar 12 piksel aralıkla (y = 0, 12, 24, …) yazılırsa en çok kaç satır sığar?',
          given: ['ekran 128 × 64 px', 'karakter 6 × 8 px', 'satır aralığı 12 px'],
          solution: [
            `Bitişik: 64 / 8 = ${WX.rows} satır; 128 / 6 = ${fmt(128 / 6, 2)} → ${WX.cols} karakter (2 piksel boş kalır).`,
            `12 px aralıkta son satırın üst kenarı y ≤ 64 − 8 = 56 olmalı: y = 0, 12, 24, 36, 48 → ${WX.lines12} satır (y = 60’taki satır 68’e taşar).`,
            'Derste satırlar 0, 16, 28, 40, 52’de: başlıktan sonra 4 piksel fazladan boşluk bırakılmış, yine 5 satır.',
          ],
          answer: `Bitişik ${WX.rows} satır × ${WX.cols} karakter; 12 px aralıkla ${WX.lines12} satır`,
          verify: [[WX.lines12, 5, 0], [WX.cols, 21, 0]],
        },
      ],
    },

    // ============================================================ 12.4
    {
      id: 'l12-alarm',
      intro: [
        { h: 'Durum makinesi' },
        { p: 'Aynı olaya (sarsıntı) verilen tepki cihazın o anki **durumuna** bağlıdır: kurulu alarm çalar, kapalı alarm sessiz kalır, çalan alarm hırsız uzaklaşsa da susmaz. Böyle cihazlar **durum makinesi** ile programlanır. Üç kavram: **durum** (KAPALI, KURULU, ALARM; aynı anda yalnız biri), **olay** (titreşim, `kur`, şifre) ve **geçiş** (belli durumda belli olay gelince başka duruma atlamak).' },
        { fig: FIG_ALARM, caption: 'KURULU → (titreşim) → ALARM → (şifre) → KAPALI → (“kur”) → KURULU.' },
        { table: { head: ['Durum', 'titreşim', '`kur`', '`1234`'], rows: [['KAPALI', 'yok sayılır', '→ KURULU', 'KAPALI kalır'], ['KURULU', '→ ALARM', 'KURULU kalır', '→ KAPALI'], ['ALARM', 'ALARM kalır', 'dikkat: düşünülmeli', '→ KAPALI, siren susar']] } },
        { p: '**Geçiş tablosu** her durumda her olaya ne olacağını eksiksiz gösterir; boş hücre düşünülmemiş bir davranıştır.' },
        { h: 'Kodda' },
        { code: 'enum Durum { KAPALI, KURULU, ALARM };   // 0, 1, 2\nDurum durum = KURULU;\nswitch (durum) {\n  case KURULU: if (digitalRead(2) == HIGH) durum = ALARM; break;\n  case ALARM:  tone(8, millis() % 400 < 200 ? 2500 : 1800); break;\n  case KAPALI: break;\n}' },
        { list: ['`enum` sayılara ad verir; `switch` o anki duruma ait tek dala atlar; her dal `break` ile biter.', 'Seri komut: `Serial.available()`, `readStringUntil(\'\\n\')`, `trim()`, sonra `==` ile karşılaştırma.', 'Bekletmeyen siren: `millis() % 400 < 200 ? 2500 : 1800`. `delay` olmadığı için döngü 20 ms’de bir döner, komutlara açık kalır.', 'Çıkışlar hafızalıdır: bir durumdan çıkarken açtıklarını kapat (`noTone`, LED LOW).'] },
        { box: 'mistake', text: '`break` unutmak (alt dala akar), `if (durum = ALARM)` yazmak (karşılaştırmaz, atar), şifre dışındaki girişlere cevap vermemek.' },
      ],
      questions: [
        {
          kind: 'kavram',
          diff: 1,
          q: 'Durum, olay ve geçiş kavramlarını hırsız alarmı üzerinden açıkla. Alarmı `if` yığını yerine durum makinesiyle yazmanın üstünlüğü nedir?',
          solution: [
            '**Durum**: sistemin o anki modu (KAPALI, KURULU, ALARM); aynı anda yalnız biri.',
            '**Olay**: dışarıdan gelen tetik (titreşim, `kur` komutu, şifre).',
            '**Geçiş**: belli bir durumda belli bir olay gelince başka duruma atlamak (KURULU + titreşim → ALARM).',
            'Üstünlük: her durumda yalnız o durumla ilgili olaylar işlenir; davranış öngörülebilir olur. Geçiş tablosuyla her durum–olay çifti tek tek düşünülür, unutulan durum kalmaz. If yığınında koşullar birbirine karışır ve “alarm çalarken titreşim durursa?” gibi sorular gözden kaçar.',
          ],
          answer: 'Durum = mod, olay = tetik, geçiş = durum + olay → yeni durum. Davranış öngörülebilir ve eksiksiz test edilebilir olur.',
        },
        {
          kind: 'hesap',
          diff: 1,
          q: 'ALARM durumunda frekans `millis() % 400 < 200 ? 2500 : 1800` ile seçiliyor. `millis()` = 3150 ve 4090 iken buzzer hangi frekansta çalar?',
          given: ['f = millis() % 400 < 200 ? 2500 : 1800'],
          solution: [
            `3150 % 400: 3150 = ${Math.floor(3150 / 400)} × 400 + ${3150 % 400} → ${3150 % 400} ≥ 200 → ${AL.tone(3150)} Hz.`,
            `4090 % 400: 4090 = ${Math.floor(4090 / 400)} × 400 + ${4090 % 400} → ${4090 % 400} < 200 → ${AL.tone(4090)} Hz.`,
          ],
          answer: `3150 ms’de ${AL.tone(3150)} Hz, 4090 ms’de ${AL.tone(4090)} Hz`,
          verify: [[AL.tone(3150) + AL.tone(4090), 4300, 0]],
        },
        {
          kind: 'kod',
          diff: 1,
          q: '`enum Durum { KAPALI, KURULU, ALARM, SAYIM };` satırında SAYIM hangi sayıya karşılık gelir? `case KURULU:` dalının sonundaki `break` unutulursa ne olur?',
          solution: [
            'enum sayımı 0’dan başlar: KAPALI 0, KURULU 1, ALARM 2, SAYIM 3.',
            '`break` yoksa KURULU dalı bittiğinde çalışma bir alttaki `case ALARM:` dalına **akar** (fall-through): alarm kurulu olduğu her turda siren çalar ve LED yanar, durum yazısı ise KURULU kalır.',
            'Belirti: titreşim yokken, durum değişmeden ses gelmesi.',
          ],
          answer: 'SAYIM = 3. break unutulursa KURULU’dan ALARM dalına akılır; kurulu alarm sürekli öter.',
        },
        {
          kind: 'hesap',
          diff: 2,
          q: 'Şifre 5 haneli (her hane 0–9). Saniyede bir deneme yapan biri en kötü durumda kaç saatte bulur? Her 3 yanlış denemeden sonra 30 s kilitlenme eklenirse (deneme süreleri hariç) süre ne olur?',
          given: ['5 hane', '1 deneme/s', '3 yanlışta 30 s kilit'],
          solution: [
            `Olasılık sayısı: 10⁵ = ${AL.kombi5}.`,
            `Kilitsiz: ${AL.kombi5} s = ${fmt(AL.hFast, 1)} saat.`,
            `Kilitli: ${AL.kombi5} / 3 × 30 ≈ ${fmt((AL.kombi5 / 3) * 30, 0)} s = ${fmt(AL.hLock, 1)} saat (≈ ${fmt(AL.hLock / 24, 1)} gün).`,
            `Kilit ~${fmt(AL.hLock / AL.hFast, 0)} kat, fazladan bir hane 10 kat kazandırır.`,
          ],
          answer: `Kilitsiz ≈ ${fmt(AL.hFast, 1)} saat, kilitli ≈ ${fmt(AL.hLock, 0)} saat`,
          verify: [[AL.hLock, 277.8, 0.001], [AL.hFast, 27.78, 0.001]],
        },
        {
          kind: 'yorum',
          diff: 2,
          q: 'Sistem KURULU başlıyor ve “HATALI SIFRE” eklenmiş kod çalışıyor. Sırayla: titreşim, `0000`, titreşimin durması, `1234`, titreşim, `kur` geliyor. Her olaydan sonraki durumu ve çıkışları (siren, LED, seri port) yaz.',
          solution: [
            'KURULU + titreşim → **ALARM**: siren ve LED açılır, “Durum: ALARM”.',
            'ALARM + `0000` → **ALARM**: “HATALI SIFRE” yazılır, siren sürer.',
            'ALARM + titreşimin durması → **ALARM**: bu durumda sensöre bakılmaz, siren sürer.',
            'ALARM + `1234` → **KAPALI**: `noTone`, LED LOW, “Durum: KAPALI”.',
            'KAPALI + titreşim → **KAPALI**: dal boş, hiçbir şey olmaz.',
            'KAPALI + `kur` → **KURULU**: “Durum: KURULU”.',
          ],
          answer: 'ALARM, ALARM (HATALI SIFRE), ALARM, KAPALI, KAPALI, KURULU.',
        },
        {
          kind: 'hesap',
          diff: 2,
          q: 'Döngüde `delay(20)` var. Döngü saniyede kaç kez döner? Gerçek SW-420 sarsılınca ~5 ms’lik kısa darbeler veriyorsa, rastgele bir anda gelen tek bir darbeyi `digitalRead` ile yakalama olasılığı yaklaşık kaçtır? Siren `delay(200)` ile iki kez yazılsaydı komut gecikmesi en kötü kaç ms olurdu?',
          given: ['tur ≈ 20 ms', 'darbe ≈ 5 ms', 'delay’li siren: 2 × 200 ms'],
          solution: [
            `Tur sayısı: 1000 / 20 = ${fmt(AL.loopHz, 0)} tur/s.`,
            `Pin her ~20 ms’de bir kez okunur; 5 ms’lik darbe bir okuma anına denk gelirse yakalanır: olasılık ≈ 5 / 20 = ${pct(AL.catchP)}. Gerçek alarmda sensör kesme (attachInterrupt) pinine bağlanır.`,
            'delay’li sirende bir tur 2 × 200 + 20 = 420 ms sürer: gönderilen şifre en kötü ~420 ms sonra işlenir.',
          ],
          answer: `${fmt(AL.loopHz, 0)} tur/s; yakalama ≈ ${pct(AL.catchP)}; delay’li sirende ≈ 420 ms gecikme`,
          verify: [[AL.catchP, 0.25, 0.001], [AL.loopHz, 50, 0.001]],
        },
        {
          kind: 'kod',
          diff: 2,
          q: 'Komut bölümünü iki yönden düzelt: (1) şifre ve `kur` dışındaki her girişe “HATALI SIFRE” yazılsın; (2) `kur` komutu yalnız KAPALI durumda kabul edilsin (çalan alarm şifresiz susturulamasın). Kodu yaz.',
          given: ['String k = Serial.readStringUntil(\'\\n\'); k.trim();', 'const String SIFRE = "1234";'],
          solution: [
            '`if (k == "kur" && durum == KAPALI) { durum = KURULU; Serial.println("Durum: KURULU"); }`',
            '`else if (k == SIFRE) { durum = KAPALI; noTone(8); digitalWrite(13, LOW); Serial.println("Durum: KAPALI"); }`',
            '`else { Serial.println("HATALI SIFRE"); }`',
            'Not: KAPALI dışında gelen `kur` artık else dalına düşer ve “HATALI SIFRE” yazar; istenirse ayrı bir “Once sifre girin” mesajı için `else if (k == "kur")` dalı eklenebilir.',
          ],
          answer: 'if (k == "kur" && durum == KAPALI) {…} else if (k == SIFRE) {…} else Serial.println("HATALI SIFRE");',
        },
        {
          kind: 'kavram',
          diff: 2,
          q: 'Siren neden `tone(8, 2500); delay(200); tone(8, 1800); delay(200);` yerine `millis() % 400 < 200 ? 2500 : 1800` ifadesiyle yazılır? `millis() % 400` ne üretir?',
          solution: [
            '`millis()` kart açıldığından beri geçen milisaniyedir; `% 400` bunu 0–399 arasında sürekli dönen bir sayaca çevirir. İlk yarıda 2500 Hz, ikinci yarıda 1800 Hz seçilir.',
            'Bu yöntemde hiç bekleme yoktur: döngü 20 ms’de bir döner, her turda hem sirenin tonunu günceller hem seri porta ve sensöre bakar.',
            'delay’li sürümde döngü her turda 400 ms’den fazla “uyur”: şifre geç işlenir, kısa olaylar kaçırılır. Çoklu görev gereken her projede zamanlama millis() ile yapılır.',
          ],
          answer: 'millis() % 400, 0–399 arası dönen sayaçtır; bekleme olmadığı için döngü komutlara ve sensöre açık kalır.',
        },
        {
          kind: 'yorum',
          diff: 3,
          q: 'Alarm çalarken seri porttan `kur` gönderildi. Seri port “Durum: KURULU” yazdı ama buzzer ötmeye, LED yanmaya devam ediyor. Bu tutarsızlığı açıkla; geçiş tablosundaki hangi hücre düşünülmemiş?',
          solution: [
            'Kod `kur` komutunu her durumda kabul edip `durum = KURULU` yapıyor: ALARM → KURULU, şekilde olmayan bir geçiş.',
            'Çıkışlar hafızalıdır: ALARM dalında başlatılan `tone()` ve `digitalWrite(13, HIGH)` yalnız şifre dalında kapatılıyor; `kur` dalında kapatan satır yok.',
            'Sonuç: değişken KURULU diyor, çıkışlar ALARM’da kalmış; durum ile çıkışlar birbirinden kopmuş. Ayrıca çalan alarm şifresiz “susturulmuş” gibi görünüyor: güvenlik açığı.',
            'Düşünülmeyen hücre: **ALARM + `kur`**. Çözüm: `kur`u yalnız KAPALI’da kabul etmek ve genel kural olarak çıkışları geçiş anında ayarlamak.',
          ],
          answer: 'ALARM + kur hücresi düşünülmemiş: durum KURULU’ya geçiyor ama siren/LED kapatılmıyor. kur yalnız KAPALI’da kabul edilmeli.',
        },
        {
          kind: 'tasarim',
          diff: 3,
          q: 'Alarma iki özellik ekle: (1) `kur` komutundan sonra 10 s **çıkış süresi** (SAYIM durumu; bu sürede titreşim yok sayılır), (2) 3 yanlış şifreden sonra 30 s kilit. Yeni geçiş tablosunu, gereken değişkenleri ve kodun ana hatlarını tasarla.',
          hint: 'Yeni bir durum, yeni bir olay (süre doldu) ve iki zaman değişkeni.',
          solution: [
            'Durumlar: KAPALI, SAYIM, KURULU, ALARM. Yeni olay: “süre doldu”.',
            'Geçişler: KAPALI + kur → SAYIM (`sayimBasla = millis()`); SAYIM + süre doldu (millis() − sayimBasla ≥ 10000) → KURULU; SAYIM + titreşim → SAYIM (yok sayılır); SAYIM + şifre → KAPALI; KURULU + titreşim → ALARM; ALARM + şifre → KAPALI (siren kapatılır); ALARM + kur → yok sayılır.',
            'Kilit: `int yanlis = 0; bool kilitli = false; unsigned long kilitBasla = 0;` Yanlış şifrede `yanlis++`; `yanlis >= 3` ise `kilitli = true; kilitBasla = millis(); yanlis = 0;`. `kilitli && millis() - kilitBasla < 30000` iken gelen girişler “KILITLI” cevabıyla reddedilir; süre dolunca `kilitli = false`. (Fark biçimi millis taşmasında da doğru çalışır; `millis() + 30000` ile karşılaştırmak taşmada bozulur.) Doğru şifre `yanlis`’ı sıfırlar.',
            'Kod: `switch` içine `case SAYIM:` eklenir; bütün zamanlamalar millis() ile, delay kullanılmadan.',
            'Test planı: her hücre en az bir kez denenir (ör. sayım sırasında titreşim, 3 yanlış + 4. deneme, kilit bitince doğru şifre).',
          ],
          answer: 'SAYIM durumu + millis() zamanlayıcıları; yanlış sayacı ve kilit bitiş zamanı; eksiksiz geçiş tablosu ve her hücrenin testi.',
        },
        {
          kind: 'hesap',
          diff: 3,
          q: 'Siren periyodu 1 s olsun; her periyotta 2500 Hz yalnız 300 ms, 1800 Hz 700 ms çalsın. İfadeyi yaz. `millis()` = 12345 iken hangi ton çalar? Zamanın yüzde kaçında 2500 Hz duyulur?',
          given: ['periyot 1000 ms', '2500 Hz: 300 ms', '1800 Hz: 700 ms'],
          solution: [
            'İfade: `millis() % 1000 < 300 ? 2500 : 1800`.',
            `12345 % 1000 = ${12345 % 1000} ≥ 300 → ${AL.tone2(12345)} Hz.`,
            `2500 Hz oranı: 300 / 1000 = ${pct(0.3)}.`,
          ],
          answer: `millis() % 1000 < 300 ? 2500 : 1800; 12345 ms’de ${AL.tone2(12345)} Hz; zamanın %30’unda 2500 Hz`,
          verify: [[12345 % 1000, 345, 0], [AL.tone2(12345), 1800, 0]],
        },
      ],
    },

    // ============================================================ 12.5
    {
      id: 'l12-robot',
      intro: [
        { h: 'Kapalı çevrim' },
        { p: 'Çizgi izleyen robotta çıkış girişi etkiler: motorlar robotu hareket ettirir, robot hareket edince sensörlerin gördüğü zemin değişir. Robot her döngüde **algılar**, hatayı düzeltecek yönde **sürer** ve hemen yeniden ölçer: bu **kapalı çevrim** kontroldür. “2 s düz git, 0,5 s dön” gibi yalnız süreye güvenen kod **açık çevrimdir**; pil zayıflasa ya da zemin kaysa hata birikir.' },
        { fig: FIG_LOOP, caption: 'Algıla → karar ver → sür; alttaki ok geri beslemedir.' },
        { h: 'Diferansiyel sürüş' },
        { p: 'Robotun direksiyonu yoktur; iki tekerin **hız farkı** onu döndürür. Eşit hız → düz; sol yavaş → sola; biri ileri biri geri → yerinde döner. Robot yavaş tekerin tarafına döner.' },
        { formula: 'ω = (v_sağ − v_sol) / b      R = (b / 2) · (v_sağ + v_sol) / (v_sağ − v_sol)      v = (dev/dk / 60) · π · çap', where: 'ω: dönme hızı (rad/s), R: robot merkezinin çizdiği yayın yarıçapı, b: teker açıklığı.' },
        { h: 'Sensör ve sürücü' },
        { list: ['**TCRT5000**: beyaz zemin yansıtır → OUT **LOW**; siyah bant ışığı yutar → OUT **HIGH**. İki sensör bandın iki yanında; normalde ikisi de beyaz görür.', 'Kural: **siyahı gören taraftaki teker yavaşlar** (ya da geri döner). İkisi de aynıysa düz gidilir.', 'L298N: IN uçları yön, EN’deki PWM hız (`motorlar(sol, sag)`, −255…255). L298N ~2 V kaybeder.', 'Döngü turu başına alınan yol bant genişliğinden belirgin biçimde küçük olmalı: kısa bekleme (`delay(2)`), makul hız.'] },
        { table: { head: ['Sol', 'Sağ', 'Anlamı', 'Hareket'], rows: [['beyaz', 'beyaz', 'çizgi ortada', 'düz'], ['siyah', 'beyaz', 'çizgi sola kaydı', 'sola dön'], ['beyaz', 'siyah', 'çizgi sağa kaydı', 'sağa dön'], ['siyah', 'siyah', 'kesişim', 'düz geç']] } },
        { box: 'mistake', text: 'Döngüye uzun `delay` koymak (robot o süre kördür), iç tekere çok düşük PWM vermek (ölü bölge: motor dönmez) ve düzeltme yönünü ters yazmak (hata büyür, robot çizgiden kaçar).' },
      ],
      questions: [
        {
          kind: 'kavram',
          diff: 1,
          q: 'Diferansiyel sürüşlü bir robot direksiyonsuz nasıl döner? Açık çevrim ile kapalı çevrim kontrolü çizgi izleyen robot örneğiyle karşılaştır.',
          solution: [
            'İki tekerin hız farkı gövdeyi döndürür: bir saniyede bir teker daha uzun yol alırsa gövde kısa yol alan tekerin etrafında kıvrılır. Sol yavaş → sola; tekerler ters yönde → yerinde dönüş.',
            'Açık çevrim: “2 s düz, 0,5 s sola” gibi zemine bakmayan komutlar. Pil, sürtünme, motor farkı değişince robot başka yere varır ve bunu fark etmez.',
            'Kapalı çevrim: her turda sensörler okunur, sapma ölçülür ve düzeltilir. Küçük hatalar birikmez; motorlar arasındaki fark bile kendiliğinden düzeltilir. Bedeli: açma-kapama kontrolde zikzak.',
          ],
          answer: 'Teker hız farkıyla döner. Açık çevrim ölçmeden sürer, hata birikir; kapalı çevrim her turda ölçüp düzeltir.',
        },
        {
          kind: 'hesap',
          diff: 1,
          q: 'TT motorun çıkışı 150 dev/dk, tekerlek çapı 6,6 cm. Robotun ideal hızı kaç cm/s?',
          given: ['n = 150 dev/dk', 'çap = 6,6 cm'],
          solution: [
            `Çevre: π × 6,6 = ${fmt(Math.PI * 6.6, 2)} cm.`,
            `Devir/s: 150 / 60 = ${fmt(2.5, 1)}.`,
            `v = ${fmt(2.5, 1)} × ${fmt(Math.PI * 6.6, 2)} = ${fmt(RB.v150, 1)} cm/s. Gerçekte yük ve PWM yüzünden daha yavaş.`,
          ],
          answer: `≈ ${fmt(RB.v150, 1)} cm/s`,
          verify: [[RB.v150, 51.84, 0.001]],
        },
        {
          kind: 'hesap',
          diff: 1,
          q: '`analogWrite(ENA, 180)` yazıldı, pil 7,4 V. Doluluk oranı yüzde kaç? Motorun gördüğü ortalama gerilim ideal olarak ve L298N’in ~2 V kaybıyla kaç V olur?',
          given: ['değer = 180', 'V_pil = 7,4 V', 'L298N kaybı ≈ 2 V'],
          solution: [
            `D = 180 / 255 = ${pct(RB.d180, 1)}.`,
            `İdeal: 7,4 × ${fmt(RB.d180, 4)} = ${fmt(RB.vIdeal, 2)} V.`,
            `Kayıpla: (7,4 − 2) × ${fmt(RB.d180, 4)} = ${fmt(RB.vReal, 2)} V.`,
          ],
          answer: `D ≈ ${pct(RB.d180, 1)}; ideal ≈ ${fmt(RB.vIdeal, 2)} V, kayıpla ≈ ${fmt(RB.vReal, 2)} V`,
          verify: [[RB.vIdeal, 5.224, 0.001], [RB.vReal, 3.812, 0.001]],
        },
        {
          kind: 'hesap',
          diff: 2,
          q: 'Sol teker 15 cm/s, sağ teker 35 cm/s ileri dönüyor; teker açıklığı 13 cm. Robot hangi yöne döner? Dönme hızını, dönüş yarıçapını ve 90° dönme süresini bul.',
          given: ['v_sol = 15 cm/s', 'v_sağ = 35 cm/s', 'b = 13 cm'],
          solution: [
            'Sağ teker hızlı → robot **sola** döner.',
            `ω = (35 − 15) / 13 = ${fmt(RB.w4, 3)} rad/s (≈ ${fmt((RB.w4 * 180) / Math.PI, 0)}°/s).`,
            `R = (13 / 2) × (35 + 15) / (35 − 15) = ${fmt(RB.R4, 2)} cm. Kontrol: merkez hızı 25 cm/s, R = v / ω = 25 / ${fmt(RB.w4, 3)} = ${fmt(25 / RB.w4, 2)} cm.`,
            `90° = π/2 rad → t = ${fmt(Math.PI / 2, 3)} / ${fmt(RB.w4, 3)} = ${fmt(RB.t90, 2)} s.`,
          ],
          answer: `Sola; ω ≈ ${fmt(RB.w4, 2)} rad/s, R ≈ ${fmt(RB.R4, 2)} cm, 90° ≈ ${fmt(RB.t90, 2)} s`,
          verify: [[RB.R4, 25 / RB.w4, 0.001], [RB.t90, 1.021, 0.001]],
        },
        {
          kind: 'hesap',
          diff: 2,
          q: 'Robot 60 cm/s gidiyor; döngüdeki kod ~1 ms sürüyor. Bekleme `delay(5)` iken ve `delay(50)` iken robot bir turda kaç cm ilerler? Bant 2 cm genişliğindeyse hangisi tehlikelidir?',
          given: ['v = 60 cm/s', 'kod ≈ 1 ms', 'bant ≈ 2 cm'],
          solution: [
            `delay(5): tur 6 ms → 60 × 0,006 = ${fmt(RB.step5a, 2)} cm.`,
            `delay(50): tur 51 ms → 60 × 0,051 = ${fmt(RB.step5b, 2)} cm.`,
            `${fmt(RB.step5b, 2)} cm > 2 cm: sensör bandın üstünden hiç “siyah” okumadan atlayabilir; robot çizgiyi kaçırır. delay(5) güvenli (tur başına ~${fmt(RB.step5a * 10, 1)} mm).`,
          ],
          answer: `delay(5): ${fmt(RB.step5a, 2)} cm; delay(50): ${fmt(RB.step5b, 2)} cm (bant genişliğinden büyük, tehlikeli)`,
          verify: [[RB.step5b, 3.06, 0.001], [RB.step5a, 0.36, 0.001]],
        },
        {
          kind: 'kod',
          diff: 2,
          q: 'Sol sensör pin 2’de, sağ sensör pin 3’te (siyahta HIGH). `motorlar(sol, sag)` fonksiyonu ve `HIZ` sabiti hazır. Çizgi izleme `loop()`’unu yaz: dört durumun hepsini karşıla, keskin dönüş için iç tekeri geri çevir.',
          given: ['void motorlar(int sol, int sag); // -255..255', 'const int HIZ = 150;'],
          solution: [
            '`bool sol = digitalRead(2) == HIGH; bool sag = digitalRead(3) == HIGH;` → siyah = true.',
            '`if (sol && !sag) motorlar(-60, HIZ);` → çizgi sola kaydı: sol teker geri, sağ ileri → sola dön.',
            '`else if (sag && !sol) motorlar(HIZ, -60);` → çizgi sağa kaydı: sağa dön.',
            '`else motorlar(HIZ, HIZ);` → ikisi beyaz (çizgi ortada) ya da ikisi siyah (kesişim): düz git.',
            '`delay(2);` → çok kısa bekleme; uzun bekleme robotu kör eder.',
            'Not: iki tablo satırının hareketi aynı (düz) olduğu için üç dal yeter.',
          ],
          answer: 'sol siyah → motorlar(−60, HIZ); sağ siyah → motorlar(HIZ, −60); aksi hâlde motorlar(HIZ, HIZ); delay(2).',
        },
        {
          kind: 'kavram',
          diff: 2,
          q: 'TCRT5000 beyaz zeminde neden LOW, siyah bantta neden HIGH verir? Pist siyah zemin üzerine beyaz bant olsaydı kodda neyi değiştirirdin?',
          solution: [
            'Modülün kızılötesi LED’i zemine ışık yollar, fototransistör yansımayı ölçer. Beyaz yüzey ışığı yansıtır, fototransistör iletir; modülün karşılaştırıcı çıkışı LOW olur. Siyah yüzey ışığı yutar, yansıma olmaz → çıkış HIGH.',
            'Ters pistte bant artık beyaz, yani bant üstündeki sensör LOW verir. Okumaları terslemek yeter: `bool sol = !digitalRead(2);` (bant = true). Karar mantığının geri kalanı aynı kalır.',
            'Ayrıca modüldeki trimpotla eşik ve sensörün yerden yüksekliği pistte ayarlanır.',
          ],
          answer: 'Beyaz yansıtır → LOW, siyah yutar → HIGH. Ters pistte okumalar terslenir (!digitalRead).',
        },
        {
          kind: 'yorum',
          diff: 2,
          q: 'Robot düz yolda sorunsuz gidiyor. Bant bir sensörün altına girer girmez robot çizgiye dönmek yerine hızla ters tarafa kaçıp pistten çıkıyor. Yorumla; arızayı nasıl ayırt edersin?',
          solution: [
            'Düz gidiş doğru: iki motor ileri, yön kabloları sağlam.',
            'Kapalı çevrimde düzeltme ters yönde uygulanırsa hata küçülmez, **büyür**: her düzeltme robotu çizgiden biraz daha uzaklaştırır.',
            'Olası nedenler: sensör pinleri yer değiştirmiş (kodda SOL denen aslında sağ sensör) ya da iki dönüş dalının `motorlar` çağrıları birbirinin yerine yazılmış.',
            'Ayırt etme: robotu kaldırıp yalnız sol sensörü siyaha tut; hangi teker yavaşlıyor/geri dönüyor? Kural: siyahı gören taraftaki teker yavaşlamalı. Seri porta sensör değerlerini yazdırmak pin karışıklığını gösterir.',
          ],
          answer: 'Düzeltme ters: sensör pinleri ya da dönüş dalları yer değiştirmiş. Tek sensörü siyaha tutup hangi tekerin yavaşladığına bak.',
        },
        {
          kind: 'hesap',
          diff: 3,
          q: 'Robot yerinde dönüş yapıyor: sol teker −25 cm/s, sağ teker +25 cm/s; teker açıklığı 13 cm. Dönme hızı ne olur, 180° dönmek ne kadar sürer? Bu sürede her teker kaç cm yol alır; sonucu geometriyle (yarım çember) doğrula.',
          given: ['v_sol = −25 cm/s', 'v_sağ = +25 cm/s', 'b = 13 cm'],
          solution: [
            `ω = (25 − (−25)) / 13 = ${fmt(RB.w9, 3)} rad/s; R = 0 (yerinde).`,
            `180° = π rad → t = ${fmt(Math.PI, 4)} / ${fmt(RB.w9, 3)} = ${fmt(RB.t180, 3)} s.`,
            `Teker yolu: 25 × ${fmt(RB.t180, 3)} = ${fmt(RB.s180, 2)} cm.`,
            `Geometri: her teker merkez etrafında b/2 = 6,5 cm yarıçaplı yarım çember çizer: π × 6,5 = ${fmt(Math.PI * 6.5, 2)} cm. Tutarlı.`,
          ],
          answer: `ω ≈ ${fmt(RB.w9, 2)} rad/s; 180° ≈ ${fmt(RB.t180, 2)} s; teker yolu ≈ ${fmt(RB.s180, 1)} cm`,
          verify: [[RB.s180, Math.PI * 6.5, 0.001]],
        },
        {
          kind: 'tasarim',
          diff: 3,
          q: 'İki sensörlü açma-kapama robot zikzak yapıyor. Üçüncü (orta) bir sensör ekleyerek **oransal (P) kontrol** tasarla: hata nasıl tanımlanır, motor komutları nasıl hesaplanır, kazanç nasıl seçilir?',
          hint: 'Hatayı −1, 0, +1 gibi sayılara çevir; düzeltme hatayla orantılı olsun.',
          solution: [
            'Hata: siyah = 1 olmak üzere `hata = sol − sag` (sol siyahsa +1, sağ siyahsa −1, ortadaysa 0). Daha ince çözünürlük için ağırlıklı ortalama kullanılabilir (sol: −1, orta: 0, sağ: +1 konumlarıyla).',
            'Komutlar: `duzeltme = K * hata;` `motorlar(TABAN - duzeltme, TABAN + duzeltme);` Hata +1 (çizgi solda) → sol yavaşlar, sağ hızlanır → sola döner. İşaret kuralı “siyahı gören taraf yavaşlar” ile aynı.',
            'Değer seçimi: TABAN ≈ 150 (ölü bölgenin üstünde), K küçükten başlanır (ör. 40) ve robot virajları alamıyorsa artırılır; salınım (zikzak) artıyorsa azaltılır. Komutlar −255…255 aralığına sınırlanır (`constrain`).',
            'Kazanım: küçük sapmaya küçük, büyük sapmaya büyük düzeltme; robot daha az zikzak yapar ve daha hızlı gidebilir. Sonraki adım: değişim hızına bakan D terimi (PD).',
          ],
          answer: 'hata = sol − sağ; motorlar(TABAN − K·hata, TABAN + K·hata); K küçükten başlayıp deneyle ayarlanır.',
        },
        {
          kind: 'yorum',
          diff: 3,
          q: 'Robotun hızını iki katına çıkardın (HIZ 120 → 240); düz yolda daha hızlı ama virajlarda çizgiyi kaçırıyor. Bunun nedenlerini açıkla ve hangi değişiklikleri hangi sırayla deneyeceğini söyle.',
          solution: [
            'Neden 1: tur başına alınan yol iki katına çıktı; robot sapmayı daha geç fark eder, sensör bandı kaçırabilir.',
            'Neden 2: aynı dönüş komutu yüksek hızda yetersiz kalır; virajın yarıçapı robotun dönebildiğinden küçük olur. Atalet ve teker kayması da artar.',
            'Deneme sırası: (1) döngüdeki beklemeyi kısalt/kaldır (seri port yazılarını azalt); (2) dönüşü sertleştir (iç tekeri daha hızlı geri çevir); (3) düzde hızlı, sensör çizgiyi görünce yavaşla; (4) oransal kontrole geç.',
            'Her denemede tek şey değiştirilir ve pistte tur süresiyle ölçülür.',
          ],
          answer: 'Tur başına yol arttı ve dönüş yetersiz kaldı. Beklemeyi kısalt, dönüşü sertleştir, virajda yavaşla, P kontrole geç; tek tek dene.',
        },
      ],
    },
  ],
};
