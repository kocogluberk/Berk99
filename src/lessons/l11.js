// Seviye 11 — Devre tasarımı
// Gereksinimden prototipe: tasarım süreci, parça seçimi ve datasheet, güç bütçesi, güvenilir tasarım, üretime hazırlık.
import { lab, first, comps, rep, I, lit, lastLine, hasCode, noError, sketch, sym, ARROW_DEF } from './kit.js';

const BTN_CODE = `// Buton pin 2 ile GND arasında. Dış direnç YOK.
void setup() {
  Serial.begin(9600);
  pinMode(2, INPUT);          // GÖREV: dahili pull-up'ı aç (INPUT_PULLUP)
  pinMode(13, OUTPUT);
}

void loop() {
  int b = digitalRead(2);
  // pull-up ile basılıyken LOW okunur
  if (b == LOW) {
    Serial.println("BASILDI");
    digitalWrite(13, HIGH);
  } else {
    Serial.println("BOS");
    digitalWrite(13, LOW);
  }
  delay(100);
}
`;
const BTN_SOL = BTN_CODE.replace("pinMode(2, INPUT);          // GÖREV: dahili pull-up'ı aç (INPUT_PULLUP)", 'pinMode(2, INPUT_PULLUP);');
const amp = (x) => I(x, first(x, 'ammeter'));

export const L11 = [
  // ------------------------------------------------------------------ 11.1
  {
    id: 'l11-surec',
    level: 11,
    title: '11.1 Tasarım süreci: gereksinimden prototipe',
    tagline: 'Önce ne istediğini yaz',
    duration: '20 dk',
    parts: ['Pil', 'Direnç', 'LED', 'Ampermetre'],
    goals: ['Ölçülebilir gereksinim yazmak', 'Tasarım adımlarını sırayla uygulamak', 'Prototipi gereksinime karşı test etmek'],
    theory: [
      { h: 'Mühendislik tasarımı bir döngüdür' },
      { fig: sketch(`${ARROW_DEF}${['Gereksinim', 'Blok şema', 'Şema + hesap', 'Prototip', 'Test'].map((t, i) => sym.box(45 + i * 74, 50, 66, 34, t)).join('')}${[0, 1, 2, 3].map((i) => sym.arrow(78 + i * 74, 50, 86 + i * 74, 50, '')).join('')}<path class="sk-a" d="M341 70 C 341 115, 45 115, 45 70" marker-end="url(#ar)"/>${sym.text(193, 128, 'test başarısızsa geri dön ve düzelt', 'sk-t')}`, 390, 140), caption: 'Test, gereksinimi karşılamıyorsa bir önceki adıma dönülür. Her tur tasarımı iyileştirir.' },
      { h: '1. Gereksinim: ölçülebilir olmalı' },
      { p: '“LED parlak yansın” bir gereksinim değildir; test edilemez. İyi gereksinim **sayı ve tolerans** içerir: “9 V pille çalışan gösterge LED’i **8–12 mA** ile yanmalı, devre en az **40 saat** çalışmalı.”' },
      { list: ['**İşlev:** ne yapacak?', '**Elektriksel:** gerilim, akım, güç sınırları.', '**Çevre:** sıcaklık, nem, titreşim.', '**Kısıtlar:** boyut, maliyet, pil ömrü, güvenlik.'] },
      { h: '2–3. Blok şema, sonra hesap' },
      { p: 'Önce kutularla düşün (güç → işlemci → sensör → çıkış), sonra her kutunun parçalarını seç ve hesabını yap (Ohm, güç, akım bütçesi). Hesabı **yazılı** tut: sonradan neden o değeri seçtiğini hatırlarsın.' },
      { box: 'tip', text: 'Simülatör “prototip” adımını ucuzlatır: bir şeyi yakmadan önce burada dene. Ama gerçek parçaların toleransları ve kablo dirençleri yüzünden fiziksel prototip yine gerekir.' },
    ],
    setup() {
      const L = lab();
      const b = L.add('battery', { voltage: 9 }, -8, 0, 1);
      const am = L.add('ammeter', {}, -3, -5);
      const r = L.add('resistor', { resistance: 330 }, 3, -5);
      const l = L.add('led', { color: 'red' }, 8, 0, 1);
      L.wire(L.T(b, '+'), L.T(am, '+'), 'red');
      L.wire(L.T(am, '−'), L.T(r, 0), 'red');
      L.wire(L.T(r, 1), L.T(l, 'Anot'), 'orange');
      L.wire(L.T(l, 'Katot'), L.T(b, '−'), 'black');
      L.note('Gereksinim: LED 8–12 mA, 9 V pil, ≥ 40 saat (pil 500 mAh)', -2, 7);
      return L.c;
    },
    setupText: 'İlk prototip: 9 V → ampermetre → **330 Ω** → kırmızı LED. Gereksinim notta yazıyor: **8–12 mA**, 500 mAh pille **en az 40 saat**.',
    steps: [
      { kind: 'measure', text: 'Prototipin akımını ölç (mA).', unit: 'mA', answer: (x) => amp(x) * 1000, tol: 0.05, abs: 0.3, why: '(9 − 1,9) / 330 ≈ 21,5 mA.' },
      { kind: 'predict', text: 'Prototip gereksinimi karşılıyor mu?', options: ['Evet', 'Hayır: akım 12 mA’den fazla', 'Hayır: LED yanmıyor'], answer: 1, why: '21,5 mA > 12 mA. Ayrıca pil ömrü 500 / 21,5 ≈ 23 saat < 40 saat.' },
      { kind: 'calc', text: '10 mA hedefi için direnç kaç Ω olmalı? (V_f = 1,9 V)', unit: 'Ω', answer: 710, tol: 0.05, why: '(9 − 1,9) / 0,010 = 710 Ω → standart değer 680 Ω.' },
      { text: 'Tasarımı düzelt: direnci değiştir, akım **8–12 mA** olsun.', hint: 'Direnci seç → Standart değer 680 Ω.', check: (x) => { const i = amp(x); return i >= 0.008 && i <= 0.012 && lit(x, first(x, 'led')); }, why: 'Test → düzelt → tekrar test: tasarım döngüsünün bir turu.' },
      { kind: 'calc', text: 'Yeni akım ~10,4 mA. 500 mAh pil kaç saat dayanır? (kayıpsız)', unit: 'saat', answer: 500 / 10.4, tol: 0.05, why: '500 / 10,4 ≈ 48 saat ≥ 40 saat: ikinci gereksinim de sağlandı.' },
    ],
    quiz: [
      { q: 'Hangisi iyi (test edilebilir) bir gereksinimdir?', options: ['Cihaz hızlı olsun', 'Motor 12 V’ta en az 3000 dev/dk dönsün', 'LED güzel yansın', 'Pil uzun gitsin'], answer: 1, explain: 'Sayı + birim → ölçülebilir.' },
      { q: 'Test başarısız olursa ne yapılır?', options: ['Proje bırakılır', 'Önceki adıma dönülür, tasarım düzeltilir', 'Gereksinim silinir', 'Daha büyük pil alınır, bakılmaz'], answer: 1, explain: 'Tasarım yinelemeli bir döngüdür.' },
    ],
    summary: ['Gereksinim → blok şema → şema/hesap → prototip → test → (düzelt).', 'Gereksinimler sayı ve tolerans içermeli.', 'Hesapları yazılı tut, testi gereksinime göre yap.'],
  },

  // ------------------------------------------------------------------ 11.2
  {
    id: 'l11-datasheet',
    level: 11,
    title: '11.2 Parça seçimi ve datasheet okuma',
    tagline: 'Sınırları bil, pay bırak',
    duration: '20 dk',
    parts: ['Pil (9 V)', 'Direnç', 'LED'],
    goals: ['Mutlak en büyük değerler ile tipik değerleri ayırt etmek', 'Direncin güç değerini seçmek', '%50 güç payı (derating) kuralını uygulamak'],
    theory: [
      { h: 'Datasheet’in üç önemli bölümü' },
      { table: { head: ['Bölüm', 'Ne anlatır?', 'Örnek (kırmızı LED)'], rows: [['Mutlak en büyük değerler', 'Aşılırsa parça bozulabilir — çalışma noktası DEĞİL', 'I_F max 30 mA, V_R max 5 V'], ['Elektriksel karakteristik', 'Tipik / en az / en çok değerler', 'V_F tipik 1,9 V (en çok 2,4 V)'], ['Grafikler', 'Sıcaklık, akım, ışık ilişkileri', 'Işık ∝ akım']] } },
      { p: 'Tasarım **tipik** değerlerle yapılır, **en kötü durum** (min/max) ile kontrol edilir ve mutlak sınırların **çok altında** kalınır.' },
      { h: 'Güç payı (derating)' },
      { p: 'Bir direnç anma gücünde sürekli çalışırsa çok ısınır (100 °C’ı aşabilir) ve ömrü kısalır. Kural: harcanan güç, anma gücünün **en fazla %50’si** olsun.' },
      { formula: 'P = V² / R     anma gücü ≥ 2 × P', where: '9 V, 220 Ω → P = 0,37 W → en az 0,75 W → 1 W direnç seç.' },
      { box: 'tip', text: 'Uygulamada her parçanın **ⓘ bilgi kartı** var: pin açıklamaları, sınırlar ve sık hatalar. Kütüphanede parçanın yanındaki ⓘ’ye tıkla.' },
      { box: 'mistake', text: '“Mutlak en büyük 30 mA” yazıyor diye LED’i 30 mA’de çalıştırmak hatadır: sıcaklık ve toleranslarla sınır aşılır. Tipik çalışma akımı (10–20 mA) seçilir.' },
    ],
    setup() {
      const L = lab();
      const b = L.add('battery', { voltage: 9 }, -8, 0, 1);
      const r = L.add('resistor', { resistance: 220, ratedPower: 0.25 }, 0, 0, 1);
      L.wire(L.T(b, '+'), L.T(r, 0), 'red');
      L.wire(L.T(r, 1), L.T(b, '−'), 'black');
      L.note('Isıtıcı direnç: 9 V, 220 Ω', -2, 6);
      return L.c;
    },
    setupText: 'Bir ısıtıcı olarak 9 V’a doğrudan bağlı **220 Ω, 0,25 W** direnç. Hesapla: doğru güç değeri mi?',
    steps: [
      { kind: 'calc', text: 'Direnç kaç **W** harcıyor?', unit: 'W', answer: 81 / 220, tol: 0.03, why: '9² / 220 ≈ 0,37 W: 0,25 W’lık direncin sınırını aşıyor!' },
      { kind: 'predict', text: '0,25 W’lık direnç bu durumda ne olur?', options: ['Sorun yok', 'Aşırı ısınır, rengi kararır, sonunda açılır (yanar)', 'Daha soğuk çalışır'], answer: 1, why: 'Anma gücünün ~1,5 katı: kısa sürede yanar.' },
      { kind: 'calc', text: '%50 güç payı kuralına göre en az kaç W’lık direnç gerekir?', unit: 'W', answer: 2 * (81 / 220), tol: 0.05, why: '2 × 0,37 ≈ 0,74 W → piyasada 1 W seçilir.' },
      { text: 'Direncin **anma gücünü** kurala uyacak şekilde değiştir (≥ 0,75 W).', hint: 'Direnci seç → Anma gücü → 1 W.', check: (x) => { const r = first(x, 'resistor'); const p = Math.abs(rep(x, r)?.P ?? 0); return !r.props.burned && r.props.ratedPower >= 0.74 && p <= r.props.ratedPower / 2 + 1e-6; }, why: '0,37 W / 1 W = %37: güvenli bölgede.' },
      { kind: 'predict', text: 'Kırmızı LED için datasheet “I_F mutlak en büyük 30 mA, tipik 20 mA” diyor. Tasarımda hangi akımı seçersin?', options: ['30 mA', '10–20 mA', '50 mA'], answer: 1, why: 'Tipik değer ya da altı: uzun ömür, toleranslara pay.' },
    ],
    quiz: [
      { q: '“Absolute maximum ratings” ne anlama gelir?', options: ['Önerilen çalışma noktası', 'Aşılırsa parça bozulabilecek sınırlar', 'Ortalama değerler', 'Fiyat'], answer: 1, explain: 'Bu değerlerde çalışılmaz; yalnızca aşılmaması gereken sınırlardır.' },
      { q: '12 V, 100 Ω dirençte P? Hangi anma gücü seçilmeli?', options: ['1,44 W → 2 W ya da 3 W', '0,12 W → 0,25 W', '12 W → 12 W', '1,2 W → 1 W'], answer: 0, explain: '144 / 100 = 1,44 W; %50 payla ≥ 2,9 W → 3 W.' },
    ],
    summary: ['Mutlak sınırlar çalışma noktası değildir.', 'Tipik değerle tasarla, en kötü durumla kontrol et.', 'Güç payı: P ≤ anma gücünün %50’si.', 'Uygulamadaki ⓘ bilgi kartları datasheet özetidir.'],
  },

  // ------------------------------------------------------------------ 11.3
  {
    id: 'l11-butce',
    level: 11,
    title: '11.3 Güç bütçesi',
    tagline: 'Kim ne kadar yiyor?',
    duration: '25 dk',
    parts: ['Pil (9 V)', '7805', 'Ampermetre', 'Yükler (direnç)', 'Anahtar'],
    goals: ['Bir sistemin toplam akımını parçalardan hesaplamak', 'Pil ömrünü ve regülatör ısısını tahmin etmek', 'Tüketimi azaltacak tasarım kararı vermek'],
    theory: [
      { h: 'Güç bütçesi tablosu' },
      { table: { head: ['Blok', 'Akım', 'Not'], rows: [['Arduino (Uno)', '~50 mA', 'Uyku modunda çok daha az'], ['Sensör modülü', '~10 mA', 'Veri sayfasından'], ['LED ekran/göstergeler', '~20 mA', 'En kolay tasarruf'], ['**Toplam**', '**~80 mA**', '+ %20 pay → 96 mA']] } },
      { p: 'Her bloğun akımı datasheet’ten (ya da ölçerek) toplanır, üzerine **%20–30 pay** eklenir. Bu sayı pil, regülatör ve sigorta seçimini belirler.' },
      { formula: 'pil ömrü ≈ kapasite (mAh) × 0,8 / toplam (mA)     P_reg = (V_pil − 5) × I', where: '9 V pil (500 mAh), 80 mA → ~5 saat; 7805 ısısı (9 − 5) × 0,08 = 0,32 W.' },
      { h: 'Tasarruf yolları' },
      { list: ['Kullanılmayan blokları **kapat** (göstergeyi yalnız butona basınca yak).', 'Mikrodenetleyiciyi **uyku moduna** al, periyodik uyan.', 'Doğrusal regülatör yerine **buck** kullan.', 'Daha düşük gerilimli parçalar (3,3 V) seç.'] },
      { box: 'life', text: 'Akıllı saatler ve kablosuz sensörler yıllarca aynı pille çalışabilmek için zamanın %99’unu uykuda geçirir; ortalama akımları mikroamperler düzeyindedir.' },
    ],
    setup() {
      const L = lab();
      const b = L.add('battery', { voltage: 9, internalR: 0.5 }, -12, 0, 1);
      const am = L.add('ammeter', {}, -7, -5);
      const reg = L.add('lm7805', {}, -2, -5);
      const mcu = L.add('resistor', { resistance: 100, ratedPower: 1 }, 4, -2, 1);
      mcu.label = 'MCU';
      const sen = L.add('resistor', { resistance: 500 }, 7, -2, 1);
      sen.label = 'SENSOR';
      const sw = L.add('switch', { closed: true }, 10, -6);
      const disp = L.add('resistor', { resistance: 250, ratedPower: 0.5 }, 13, -2, 1);
      disp.label = 'EKRAN';
      L.wire(L.T(b, '+'), L.T(am, '+'), 'red');
      L.wire(L.T(am, '−'), L.T(reg, 'GİRİŞ'), 'red');
      L.wire(L.T(reg, 'GND'), L.T(b, '−'), 'black');
      for (const r of [mcu, sen]) {
        L.wire(L.T(reg, 'ÇIKIŞ'), L.T(r, 0), 'orange');
        L.wire(L.T(r, 1), L.T(b, '−'), 'black');
      }
      L.wire(L.T(reg, 'ÇIKIŞ'), L.T(sw, 0), 'orange');
      L.wire(L.T(sw, 1), L.T(disp, 0), 'orange');
      L.wire(L.T(disp, 1), L.T(b, '−'), 'black');
      L.note('Dirençler blokları temsil ediyor: MCU 50 mA, sensör 10 mA, ekran 20 mA', 0, 7);
      return L.c;
    },
    setupText: '9 V pil (500 mAh) → ampermetre → 7805 → üç blok: **MCU** (100 Ω ≈ 50 mA), **SENSOR** (500 Ω ≈ 10 mA), **EKRAN** (250 Ω ≈ 20 mA, anahtarlı).',
    steps: [
      { kind: 'calc', text: 'Bloklardan hesapla: toplam akım kaç **mA**?', unit: 'mA', answer: 50 + 10 + 20, tol: 0.05, why: '5/100 + 5/500 + 5/250 = 50 + 10 + 20 = 80 mA.' },
      { kind: 'measure', text: 'Ampermetreyle ölç: pil kaç mA veriyor?', unit: 'mA', answer: (x) => amp(x) * 1000, tol: 0.05, abs: 1, why: 'Hesapla uyumlu; 7805’in kendi tüketimi (~5 mA) farkı açıklar.' },
      { kind: 'calc', text: '500 mAh pil, %80 kullanılabilir kapasiteyle kaç saat dayanır? (85 mA)', unit: 'saat', answer: (500 * 0.8) / 85, tol: 0.05, why: '400 / 85 ≈ 4,7 saat. Gereksinim 8 saat ise tasarım değişmeli.' },
      { text: 'Ekranı yalnız gerektiğinde açacağız: **EKRAN anahtarını aç** (kapat). Toplam akım 70 mA’in altına insin.', check: (x) => !first(x, 'switch').props.closed && amp(x) < 0.07, why: 'Ekran kapalı: ~65 mA. Ömür ~6,2 saate çıktı. Uyku modu ve buck ile çok daha fazlası mümkün.' },
      { kind: 'calc', text: '65 mA’de 7805 kaç **W** ısı üretir? (9 V giriş)', unit: 'W', answer: 4 * 0.065, tol: 0.05, why: '(9 − 5) × 0,065 = 0,26 W: pilden alınan enerjinin %44’ü ısı.' },
    ],
    quiz: [
      { q: 'Toplam 120 mA, %25 pay. Sigorta/regülatör hangi akıma göre seçilir?', options: ['120 mA', '150 mA', '96 mA', '1 A'], answer: 1, explain: '120 × 1,25 = 150 mA.' },
      { q: 'Pil ömrünü uzatmanın EN etkili yolu çoğu zaman?', options: ['Daha kalın kablo', 'Kullanılmayan blokları kapatmak / uyku modu', 'Daha büyük LED', 'Daha yüksek gerilim'], answer: 1, explain: 'Ortalama akım düşer.' },
    ],
    summary: ['Güç bütçesi: blok akımlarını topla + %20–30 pay.', 'Pil ömrü ≈ mAh × 0,8 / mA.', 'Tasarruf: kapat, uyut, buck kullan.'],
  },

  // ------------------------------------------------------------------ 11.4
  {
    id: 'l11-guvenilir',
    level: 11,
    title: '11.4 Güvenilir tasarım: pull-up, dekuplaj, tolerans',
    tagline: 'Her koşulda çalışan devre',
    duration: '25 dk',
    parts: ['Arduino Uno', 'Buton', 'LED'],
    goals: ['Yüzen girişin tehlikesini ve pull-up çözümünü görmek', 'Dekuplaj kondansatörünün görevini öğrenmek', 'Tolerans ile en kötü durum hesabı yapmak'],
    theory: [
      { h: 'Yüzen (floating) giriş' },
      { p: 'Hiçbir yere bağlı olmayan bir dijital giriş anteni gibi davranır: elinin yaklaşması bile HIGH/LOW okumasını değiştirebilir. Çözüm: girişi bir dirençle **varsayılan** bir seviyeye çekmek. Arduino’da `INPUT_PULLUP` dahili ~30 kΩ pull-up’ı açar; buton basılınca pin GND’ye bağlanır ve **LOW** okunur.' },
      { fig: sketch(`${sym.text(60, 20, '5 V', 'sk-t')}${sym.wire([[60, 25], [60, 35]])}${sym.resistor(60, 60, '≈30 kΩ', true)}${sym.wire([[60, 85], [60, 100], [170, 100]])}${sym.dot(60, 100)}${sym.text(185, 104, 'pin 2', 'sk-t', 'start')}${sym.wire([[60, 100], [60, 110]])}${sym.switch(60, 125, '')}${sym.ground(60, 140)}`, 300, 160), caption: 'Buton açıkken pull-up pini HIGH tutar; basılınca pin GND’ye çekilir → LOW.' },
      { h: 'Dekuplaj kondansatörü' },
      { p: 'Her entegrenin VCC–GND pinlerinin dibine **100 nF** seramik kondansatör konur. Entegre anahtarlarken anlık akım çeker; uzun besleme hattının direnci ve endüktansı yüzünden gerilim çöker. Yakındaki kondansatör bu anlık akımı yerel olarak sağlar.' },
      { h: 'Tolerans ve en kötü durum' },
      { formula: 'I_max = (V_max − V_F,min) / R_min', where: '%5 direnç: 680 Ω → 646…714 Ω. 9 V pil 9,6 V (yeni) … 7 V (bitmek üzere).' },
      { box: 'tip', text: 'Bir tasarım yalnızca tipik değerlerde değil, **tüm parçalar en kötü uçtayken** de gereksinimi karşılamalı. Uygulamadaki direnç **tolerans** ayarıyla bunu deneyebilirsin.' },
    ],
    setup() {
      const L = lab();
      const uno = L.add('uno', { code: BTN_CODE }, -5, 0);
      const btn = L.add('button', {}, 6, -5);
      L.wire(L.T(btn, 0), L.T(uno, '2'), 'yellow');
      L.wire(L.T(btn, 1), L.T(uno, 'GND'), 'black');
      const r = L.add('resistor', { resistance: 220 }, 6, 4);
      const led = L.add('led', { color: 'red' }, 10, 6, 1);
      L.wire(L.T(uno, '13'), L.T(r, 0), 'orange');
      L.wire(L.T(r, 1), L.T(led, 'Anot'), 'orange');
      L.wire(L.T(led, 'Katot'), L.T(uno, 'GND'), 'black');
      return L.c;
    },
    setupText: 'Buton pin 2 ile GND arasında, **dış direnç yok**. Kod `pinMode(2, INPUT)` kullanıyor: buton açıkken pin **yüzüyor**.',
    steps: [
      { kind: 'predict', text: 'Buton açıkken (basılı değil) pin 2 ne okur?', options: ['Her zaman HIGH', 'Her zaman LOW', 'Belirsiz: gürültüye göre değişebilir'], answer: 2, why: 'Yüzen giriş tanımsızdır; gerçek devrede rastgele değişir.' },
      { text: '**Kod görevi:** dahili pull-up’ı aç (`INPUT_PULLUP`). Buton bırakıkken seri portta `BOS` görünsün.', code: true, solution: BTN_SOL, check: (x) => hasCode(x, /INPUT_PULLUP/) && /BOS/.test(lastLine(x, /BOS|BASILDI/) || '') && !first(x, 'button').props.pressed && noError(x), why: 'Pull-up girişi tanımlı bir HIGH seviyesinde tutuyor.' },
      { text: 'Butona **basılı tut**: `BASILDI` yazsın ve LED yansın.', check: (x) => first(x, 'button').props.pressed && /BASILDI/.test(lastLine(x, /BOS|BASILDI/) || '') && lit(x, first(x, 'led')), why: 'Buton pini GND’ye çekti: LOW → basıldı. Dış dirence gerek kalmadı.' },
      { kind: 'calc', text: 'En kötü durum: 9,6 V pil, %5 toleranslı 680 Ω’un en küçüğü (646 Ω), V_F = 1,8 V. LED akımı kaç mA?', unit: 'mA', answer: ((9.6 - 1.8) / 646) * 1000, tol: 0.03, why: '7,8 / 646 ≈ 12,1 mA: tipik 10,4 mA’den %16 fazla. Gereksinim 12 mA ise sınırda!' },
      { kind: 'predict', text: 'Bir entegrenin dekuplaj kondansatörü nereye konmalı?', options: ['Pilin yanına', 'Entegrenin VCC–GND pinlerinin hemen dibine', 'Herhangi bir yere', 'Çıkış pinine'], answer: 1, why: 'Akım döngüsü kısa olmalı; uzakta etkisi azalır.' },
    ],
    quiz: [
      { q: '`INPUT_PULLUP` kullanırken buton basılıyken pin ne okur?', options: ['HIGH', 'LOW', 'Belirsiz'], answer: 1, explain: 'Buton pini GND’ye çeker.' },
      { q: 'Dekuplaj için tipik kondansatör değeri?', options: ['100 nF seramik', '1000 µF elektrolitik', '1 pF', '1 F'], answer: 0, explain: 'Her entegreye 100 nF; girişe ek olarak 10–100 µF.' },
      { q: 'En kötü durum hesabında LED akımı için hangi direnç değeri kullanılır?', options: ['Nominal', 'Toleransın en küçük ucu (en çok akım)', 'Rastgele', 'En büyük'], answer: 1, explain: 'En çok akım → en küçük direnç.' },
    ],
    summary: ['Yüzen giriş yok: pull-up / pull-down kullan.', 'Her entegrenin dibine 100 nF dekuplaj.', 'Toleranslarla en kötü durumu hesapla.'],
  },

  // ------------------------------------------------------------------ 11.5
  {
    id: 'l11-uretim',
    level: 11,
    title: '11.5 Prototipten ürüne: malzeme listesi, şema ve PCB',
    tagline: 'Tasarımı paylaşmak ve üretmek',
    duration: '20 dk',
    parts: ['Hazır proje', 'Malzeme listesi', 'Dışa aktarma'],
    goals: ['Malzeme listesinden maliyet çıkarmak', 'Şemayı SVG/PDF/SPICE olarak paylaşmak', 'Temel PCB kurallarını bilmek'],
    theory: [
      { h: 'Malzeme listesi (BOM)' },
      { p: 'Üretim için her parçanın **adı, değeri, adedi ve fiyatı** listelenir. Uygulamanın sağ panelindeki **Malzeme listesi** bunu otomatik çıkarır; fiyatlar düzenlenebilir. Seri üretimde fiyat adetle düşer; ayrıca kart, montaj ve kutu maliyeti eklenir.' },
      { h: 'Şemayı paylaşmak' },
      { list: ['**SVG:** her boyutta keskin şema resmi (raporlar, web).', '**PDF:** şema + malzeme listesi, yazdırmaya hazır.', '**SPICE (.cir):** devre listesi; LTspice gibi profesyonel simülatörlerde açılır.'] },
      { p: 'Bunlar ⚙ Ayarlar → **Dışa aktar** menüsünde. Projeye anlamlı bir **ad** ver (proje menüsü → Yeniden adlandır): dosyalar bu adla kaydedilir.' },
      { h: 'Breadboard’dan PCB’ye' },
      { table: { head: ['Kural', 'Neden?'], rows: [['Güç izleri kalın (1 A için ≥ 0,5 mm)', 'İz direnci ve ısınma'], ['Dekuplaj kondansatörleri pinlerin dibinde', 'Kısa akım döngüsü'], ['Geniş GND alanı (ground plane)', 'Düşük gürültü, kolay dönüş yolu'], ['Bağlantılara etiket (+, −, pin adları)', 'Montaj ve servis hatalarını önler'], ['Delik ve parça arası boşluk kurallarına uy', 'Üretilebilirlik']] } },
      { box: 'life', text: 'Bir PCB’yi tasarlayıp (KiCad ücretsizdir) birkaç dolara internetten ürettirmek mümkün; birkaç gün içinde kapına gelir.' },
    ],
    setup() {
      const L = lab();
      const b = L.add('battery', { voltage: 9 }, -6, 0, 1);
      const r = L.add('resistor', { resistance: 680 }, 0, -4);
      const l = L.add('led', { color: 'green' }, 5, 0, 1);
      L.wire(L.T(b, '+'), L.T(r, 0), 'red');
      L.wire(L.T(r, 1), L.T(l, 'Anot'), 'orange');
      L.wire(L.T(l, 'Katot'), L.T(b, '−'), 'black');
      return L.c;
    },
    setupText: 'Önceki derslerde tasarladığımız gösterge devresi (9 V, 680 Ω, yeşil LED). Şimdi onu “ürün” gibi belgeleyeceğiz.',
    steps: [
      { kind: 'observe', text: 'Sağ paneldeki **Malzeme listesi**ne bak: parçalar, adetler ve tahmini fiyatlar.', why: 'BOM, üretim ve sipariş için ilk belgedir.' },
      { text: 'Projeye bir ad ver: üstteki proje menüsü → **Yeniden adlandır** (ör. “Gösterge v1”).', check: (x) => (x.circuit.name || '').trim().length >= 3, why: 'Kaydedilen dosya ve dışa aktarmalar bu adı taşır; sürüm numarası (v1) değişiklikleri takip etmeyi kolaylaştırır.' },
      { kind: 'calc', text: '1 adet devre 7,5 TL. 100 adette parça fiyatı %40 düşüyor. 100 adet için toplam parça maliyeti kaç TL?', unit: 'TL', answer: 100 * 7.5 * 0.6, tol: 0.02, why: '100 × 7,5 × 0,6 = 450 TL.' },
      { kind: 'predict', text: 'Şemayı LTspice’ta açmak istiyorsun. Hangi biçimde dışa aktarırsın?', options: ['SVG', 'PDF', 'SPICE (.cir)', 'PNG'], answer: 2, why: 'SPICE devre listesi simülatörlerin ortak dilidir.' },
      { kind: 'predict', text: 'PCB’de 1,5 A taşıyan besleme izi için hangisi doğru?', options: ['Sinyal iziyle aynı ince (0,2 mm)', 'Kalın iz (~0,8–1 mm) ya da geniş bakır alan', 'Hiç iz gerekmez'], answer: 1, why: 'İnce iz ısınır ve gerilim düşürür.' },
    ],
    quiz: [
      { q: 'BOM ne demektir?', options: ['Bill of Materials (malzeme listesi)', 'Board Of Microcontroller', 'Bir tür sigorta', 'Baskı devre'], answer: 0, explain: 'Malzeme listesi.' },
      { q: 'Ground plane’in faydası?', options: ['Daha pahalı', 'Düşük gürültü ve kısa dönüş yolu', 'Daha çok iz', 'Daha hafif'], answer: 1, explain: 'Geniş GND alanı empedansı düşürür.' },
    ],
    summary: ['BOM: parça, değer, adet, fiyat → maliyet.', 'SVG/PDF paylaşım için, SPICE simülasyon için.', 'PCB: kalın güç izi, GND alanı, dekuplaj, etiket.'],
    further: 'Bu dersteki devreyi ücretsiz KiCad’de çizip bir PCB yerleşimi dene; uygulamadan aldığın PDF’i rehber olarak kullan.',
  },
];

void comps;
