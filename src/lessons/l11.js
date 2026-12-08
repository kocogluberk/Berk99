// Seviye 11 — Devre tasarımı
// Gereksinimden prototipe: tasarım süreci, parça seçimi ve datasheet, güç bütçesi, güvenilir tasarım, üretime hazırlık.
import { lab, first, comps, rep, I, lit, lastLine, hasCode, noError, sketch, sym, plot, ARROW_DEF } from './kit.js';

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

// ---------------------------------------------------------------- konu anlatımı: sayılar ve şekiller
const fmt = (v, d = 2) => v.toFixed(d).replace('.', ',');
const E12 = [10, 12, 15, 18, 22, 27, 33, 39, 47, 56, 68, 82];
const E12_ALL = [1, 10, 100, 1000, 10000].flatMap((m) => E12.map((v) => (v * m) / 10));
const e12Near = (r) => E12_ALL.reduce((a, b) => (Math.abs(b - r) < Math.abs(a - r) ? b : a));
const e12Up = (r) => E12_ALL.find((v) => v >= r);
const e12Down = (r) => [...E12_ALL].reverse().find((v) => v <= r);
const ohm = (r) => (r >= 1000 ? `${fmt(r / 1000, r % 1000 ? 1 : 0)} kΩ` : `${fmt(r, 0)} Ω`);
const RATED = [0.125, 0.25, 0.5, 1, 2, 5, 10];
const ratedFor = (p) => RATED.find((w) => w >= 2 * p);
const watt = (w) => `${String(w).replace('.', ',')} W`;
const npn = (x, y) => `<circle class="sk-s" cx="${x}" cy="${y}" r="17"/><path class="sk-s" d="M${x - 36} ${y} H${x - 6} M${x - 6} ${y - 11} V${y + 11} M${x - 6} ${y - 5} L${x + 8} ${y - 14} V${y - 30} M${x - 6} ${y + 5} L${x + 8} ${y + 14} V${y + 30}"/><path class="sk-a" d="M${x - 6} ${y + 5} L${x + 5} ${y + 12}" marker-end="url(#ar)"/>`;

// 11.1: LED direnci ve pil ömrü
const A = (() => {
  const band = [0.008, 0.012];
  const vDrop = 9 - 1.9;
  const rLo = vDrop / band[1];
  const rHi = vDrop / band[0];
  // Örnek 1: 5 V, yeşil LED, 15 mA
  const r1 = (5 - 2.2) / 0.015;
  const r1s = e12Near(r1);
  const i1 = (5 - 2.2) / r1s;
  const p1 = i1 * i1 * r1s;
  // Örnek 2: 9 V, mavi LED, 5–8 mA, 500 mAh, en az 60 saat
  const iLife = 500 / 60;
  const r2 = (9 - 3.0) / 0.0065;
  const r2s = e12Near(r2);
  const i2 = (9 - 3.0) / r2s;
  const h2 = 500 / (i2 * 1000);
  return { rLo, rHi, r1, r1s, i1, p1, iLife, r2, r2s, i2, h2 };
})();

// 11.2: güç payı ve transistörlü anahtar
const B = (() => {
  const pHeat = 81 / 220;
  const rMinQuarter = 81 / 0.125;
  const p1 = 25 / 47;
  const w1 = ratedFor(p1);
  const r2 = (12 - 1.9) / 0.02;
  const r2s = e12Up(r2);
  const i2 = (12 - 1.9) / r2s;
  const p2 = i2 * i2 * r2s;
  const w2 = ratedFor(p2);
  const ic = 0.15;
  const beta = 100;
  const ibMin = ic / beta;
  const ib = 5 * ibMin;
  const rb = (5 - 0.7) / ib;
  const rbs = e12Down(rb);
  const ibs = (5 - 0.7) / rbs;
  const pq = 0.2 * ic;
  return { pHeat, rMinQuarter, p1, w1, r2, r2s, i2, p2, w2, ic, beta, ibMin, ib, rb, rbs, ibs, pq };
})();

// 11.3: güç bütçesi
const C = (() => {
  const blocks = [['Mikrodenetleyici', 25], ['Sıcaklık sensörü', 4], ['2 LED (2 × 8 mA)', 16], ['Buzzer', 30]];
  const sum = blocks.reduce((s, b) => s + b[1], 0);
  const withMargin = sum * 1.25;
  const iq = 5;
  const iBat = sum + iq;
  const hours = (1200 * 0.8) / iBat;
  const pReg = (12 - 5) * (sum / 1000);
  const pIq = 12 * (iq / 1000);
  const eff = (5 * sum) / (12 * iBat);
  const iAvg = (40 * 2 + 0.1 * 58) / 60;
  const hSleep = (2000 * 0.8) / iAvg;
  const hOn = (2000 * 0.8) / 40;
  const iBuck = (5 * 80) / (0.85 * 9);
  return { blocks, sum, withMargin, iq, iBat, hours, pReg, pIq, eff, iAvg, hSleep, hOn, iBuck };
})();

// 11.4: tolerans ve en kötü durum
const D = (() => {
  const r1Min = 10000 * (9.6 / 5 - 1);
  const div = (v, r1, r2) => (v * r2) / (r1 + r2);
  const try10Nom = div(9.6, 10000, 10000);
  const try10Worst = div(9.6, 9500, 10500);
  const r1 = 12000;
  const nom = div(9.6, r1, 10000);
  const worst = div(9.6, r1 * 0.95, 10500);
  const iDiv = (9 / (r1 + 10000)) * 1000;
  const iTyp = ((5 - 1.9) / 220) * 1000;
  const iMax = ((5.25 - 1.8) / 209) * 1000;
  const iMin = ((4.75 - 2.2) / 231) * 1000;
  const q = 0.05 * 10e-9;
  const dvCap = q / 100e-9;
  const dvWire = (100e-9 * 0.05) / 10e-9;
  const vLow = 1.9 + 0.008 * 680;
  const iPull = (5 / 35000) * 1000;
  return { r1Min, try10Nom, try10Worst, r1, nom, worst, iDiv, iTyp, iMax, iMin, q, dvCap, dvWire, vLow, iPull };
})();

// 11.5: maliyet ve iz direnci
const E = (() => {
  const bom = [['Pil klipsi', 1, 4], ['Direnç', 3, 0.25], ['LED', 3, 1.5], ['Buton', 1, 2], ['Delikli kart', 1, 10]];
  const unit = bom.reduce((s, r) => s + r[1] * r[2], 0);
  const batch = 50 * unit * 0.7;
  const rho = 1.72e-8;
  const trace = (wMm) => (rho * 0.1) / (wMm * 1e-3 * 35e-6);
  const rThin = trace(0.3);
  const rWide = trace(1);
  const fixed = 600;
  const vari = 18;
  const cost = (n) => vari + fixed / n;
  const nFor30 = fixed / (30 - vari);
  return { bom, unit, batch, rThin, rWide, fixed, vari, cost, nFor30 };
})();

const T1 = [
  { h: 'Neden önemli?' },
  { box: 'life', text: 'Bir bisiklet arka lambası yaptığını düşün. Masada güzel yanıyor, ama bir hafta sonra pil bitiyor ve LED ilk günkü kadar parlak değil. Devre “çalışıyordu”, peki istenen neydi? Kaç saat yanacaktı, ne kadar parlak olacaktı? Bunlar baştan yazılmadıysa devrenin başarılı mı başarısız mı olduğunu kimse söyleyemez.' },
  { p: 'Devre tasarımı, parça takmaktan önce **karar vermektir**. Bu derste bir fikri adım adım ölçülebilir bir hedefe, hedefi hesaba, hesabı da test edilen bir prototipe çevirmeyi öğreneceksin.' },
  { h: 'Mühendislik tasarımı bir döngüdür' },
  { fig: sketch(`${ARROW_DEF}${['Gereksinim', 'Blok şema', 'Şema + hesap', 'Prototip', 'Test'].map((t, i) => sym.box(45 + i * 74, 50, 66, 34, t)).join('')}${[0, 1, 2, 3].map((i) => sym.arrow(78 + i * 74, 50, 86 + i * 74, 50, '')).join('')}<path class="sk-a" d="M341 70 C 341 115, 45 115, 45 70" marker-end="url(#ar)"/>${sym.text(193, 128, 'test başarısızsa geri dön ve düzelt', 'sk-t')}`, 390, 140), caption: 'Test, gereksinimi karşılamıyorsa bir önceki adıma dönülür. Her tur tasarımı iyileştirir.' },
  { p: 'Döngünün her adımı bir sonrakine girdi verir. **Gereksinim** neyin istendiğini, **blok şema** işin hangi parçalara bölüneceğini, **şema ve hesap** hangi değerlerin kullanılacağını söyler. **Prototip** ilk çalışan örnektir. **Test** ise prototipten ölçtüğün sayıları gereksinimdeki sayılarla karşılaştırmaktır.' },
  { p: 'Benzetme: yemek tarifi. Önce kaç kişilik ve ne kadar tuzlu olacağına karar verirsin, pişirirsin, tadarsın, gerekirse tuz eklersin. Benzetmenin bozulduğu yer: yemekte kararı damak verir, elektronikte ise kararı ölçü aletinin gösterdiği sayı verir. “Bana iyi göründü” bir test sonucu değildir.' },
  { h: '1. Gereksinim: ölçülebilir olmalı' },
  { p: '“LED parlak yansın” bir gereksinim değildir; test edilemez. İyi gereksinim **sayı ve tolerans** içerir: “9 V pille çalışan gösterge LED’i **8–12 mA** ile yanmalı, devre en az **40 saat** çalışmalı.” **Tolerans** kabul edilen aralıktır: “10 mA” yerine “8–12 mA” yazarsın, çünkü hiçbir gerçek parça tam hesapladığın değerde değildir.' },
  { list: ['**İşlev:** ne yapacak?', '**Elektriksel:** gerilim, akım, güç sınırları.', '**Çevre:** sıcaklık, nem, titreşim.', '**Kısıtlar:** boyut, maliyet, pil ömrü, güvenlik.'] },
  { table: { head: ['Belirsiz istek', 'Ölçülebilir gereksinim', 'Nasıl test edilir?'], rows: [['LED parlak yansın', 'LED akımı 8–12 mA', 'Ampermetreyle ölç'], ['Pil uzun gitsin', '500 mAh pille en az 40 saat', 'Akımı ölç, ömrü hesapla'], ['Direnç ısınmasın', 'Direnç gücü anma gücünün yarısından az', 'P = I² · R hesabı'], ['Ucuz olsun', 'Parça maliyeti 10 TL’nin altında', 'Malzeme listesi']] } },
  { h: '2–3. Blok şema, sonra hesap' },
  { p: 'Önce kutularla düşün (güç → işlemci → sensör → çıkış), sonra her kutunun parçalarını seç ve hesabını yap (Ohm, güç, akım bütçesi). Hesabı **yazılı** tut: sonradan neden o değeri seçtiğini hatırlarsın.' },
  { fig: sketch(`${ARROW_DEF}${sym.box(48, 45, 78, 34, 'Güç (pil)')}${sym.box(143, 45, 78, 34, 'Regülatör')}${sym.box(238, 45, 78, 34, 'Denetleyici')}${sym.box(333, 45, 78, 34, 'Çıkış (LED)')}${sym.box(238, 120, 110, 30, 'Giriş (buton)')}${sym.arrow(87, 45, 103, 45)}${sym.arrow(182, 45, 198, 45)}${sym.arrow(277, 45, 293, 45)}${sym.arrow(238, 105, 238, 63)}`, 380, 145), caption: 'Blok şema: her kutu bir iş yapar, oklar enerjinin ya da bilginin yönünü gösterir. Kutuların içi (hangi direnç, hangi LED) bir sonraki adımda dolar.' },
  { p: 'Bu dersin devresinde tek kutunun içini dolduracaksın: LED ve onun akımını sınırlayan direnç. LED iletimdeyken üzerinde neredeyse sabit bir gerilim düşer; buna **ileri gerilim** (V_F) denir. Kaynak geriliminin kalanı dirence düşer ve akımı Ohm yasası belirler.' },
  { formula: 'R = (V_kaynak − V_F) / I', where: 'V_F: kırmızı LED ≈ 1,9 V, yeşil ≈ 2,2 V, mavi ≈ 3,0 V. I: gereksinimden gelen hedef akım (amper).' },
  { p: 'Hesap çoğu zaman piyasada olmayan bir değer verir. Dirençler **standart seriler** hâlinde üretilir. En yaygını E12 serisidir: 10, 12, 15, 18, 22, 27, 33, 39, 47, 56, 68, 82 ve bunların 10’un katlarıyla çarpılmışları (680 Ω, 6,8 kΩ gibi). Kural: en yakın standart değeri seç, sonra akımı **o değerle yeniden hesapla** ve gereksinim aralığında mı diye bak.' },
  { fig: plot({ series: [{ fn: (r) => (7.1 / r) * 1000, label: 'I = (9 − 1,9) / R' }], x0: 200, x1: 1000, y0: 0, y1: 36, xlabel: 'R (Ω)', ylabel: 'LED akımı (mA)', hlines: [{ y: 12, label: 'üst sınır 12 mA' }, { y: 8, label: 'alt sınır 8 mA' }], vlines: [{ x: A.rLo, label: `${fmt(A.rLo, 0)} Ω` }, { x: A.rHi, label: `${fmt(A.rHi, 0)} Ω` }] }), caption: `9 V pil ve kırmızı LED için akımın dirence göre değişimi. Eğri, 8–12 mA bandının içinde yalnız ${fmt(A.rLo, 0)}–${fmt(A.rHi, 0)} Ω arasında kalır: tasarım alanın burasıdır.` },
  { h: 'Çözümlü örnekler' },
  { example: { title: 'Örnek 1: 5 V’ta yeşil LED', q: '5 V kaynakla çalışan yeşil bir LED’in 12–18 mA arasında yanması isteniyor. Hedef 15 mA için direnci seç ve seçtiğin standart değerle gereksinimi kontrol et.', given: ['V = 5 V', 'V_F = 2,2 V', 'hedef I = 15 mA', 'aralık 12–18 mA'], steps: [`Dirence düşen gerilim: 5 − 2,2 = ${fmt(5 - 2.2, 1)} V.`, `İdeal direnç: R = ${fmt(5 - 2.2, 1)} / 0,015 = ${fmt(A.r1, 0)} Ω.`, `E12 serisinde en yakın değer ${ohm(A.r1s)}.`, `Yeniden hesap: I = ${fmt(5 - 2.2, 1)} / ${A.r1s} = ${fmt(A.i1 * 1000, 1)} mA. Bu 12–18 mA aralığının içinde.`, `Direncin gücü: P = I² · R = ${fmt(A.p1 * 1000, 0)} mW. Standart 0,25 W’lık direncin çok altında.`], result: `${ohm(A.r1s)} seçilir; akım ${fmt(A.i1 * 1000, 1)} mA olur ve gereksinim sağlanır.`, verify: [A.i1 * 1000, 15.56, 0.01] } },
  { example: { title: 'Örnek 2: iki gereksinim birden', q: '9 V, 500 mAh pille çalışan mavi bir uyarı LED’i 5–8 mA ile yanmalı ve pil en az 60 saat dayanmalı. İki gereksinimi de sağlayan standart direnci bul.', given: ['V = 9 V', 'V_F = 3,0 V', 'kapasite 500 mAh', 'I: 5–8 mA', 'süre ≥ 60 saat'], steps: [`Önce süre gereksinimini akıma çevir: I ≤ 500 / 60 = ${fmt(A.iLife, 1)} mA. Bu sınır 8 mA’in üstünde, yani bağlayıcı olan yine 8 mA üst sınırıdır.`, 'Aralığın ortasını hedefle: 6,5 mA. Ortayı seçmek iki yöne de pay bırakır.', `İdeal direnç: R = (9 − 3,0) / 0,0065 = ${fmt(A.r2, 0)} Ω. En yakın E12 değeri ${ohm(A.r2s)}.`, `Yeniden hesap: I = 6 / ${A.r2s} = ${fmt(A.i2 * 1000, 1)} mA. Aralığın içinde.`, `Pil ömrü (kayıpsız): 500 / ${fmt(A.i2 * 1000, 1)} = ${fmt(A.h2, 0)} saat ≥ 60 saat.`], result: `${ohm(A.r2s)} ile akım ${fmt(A.i2 * 1000, 1)} mA, ömür yaklaşık ${fmt(A.h2, 0)} saat: iki gereksinim de geçer.`, verify: [A.h2, 83.33, 0.01] } },
  { h: '4–5. Prototip ve test' },
  { p: 'Testte tek bir soru sorarsın: ölçtüğüm sayı gereksinimdeki aralığın içinde mi? İçindeyse o madde geçer. Değilse hatanın hangi adımda olduğunu ararsın (yanlış hesap mı, yanlış parça mı, eksik gereksinim mi) ve o adıma dönersin. Her turda **tek bir şeyi** değiştir; ikisini birden değiştirirsen hangisinin işe yaradığını bilemezsin.' },
  { box: 'tip', text: 'Simülatör “prototip” adımını ucuzlatır: bir şeyi yakmadan önce burada dene. Ama gerçek parçaların toleransları ve kablo dirençleri yüzünden fiziksel prototip yine gerekir.' },
  { h: 'Sık yapılan hatalar ve gerçek dünya' },
  { box: 'mistake', text: 'Gereksinimi yazmadan parça seçmek. Elindeki 330 Ω’u takıp “yandı, tamam” demek tasarım değildir: akım istenenin iki katı olabilir ve bunu ancak ölçüp bir hedefle karşılaştırınca görürsün.' },
  { box: 'mistake', text: 'Standart değere yuvarladıktan sonra akımı yeniden hesaplamamak. Yuvarlama akımı değiştirir; dar bir aralıkta bu fark gereksinimi bozabilir.' },
  { box: 'note', title: 'Gerçek dünyayla fark', text: 'Bu dersin devresindeki pil sabit 9 V verir. Gerçek bir 9 V pilin gerilimi boşaldıkça düşer (yeniyken yaklaşık 9,6 V, bitmek üzereyken 7 V civarı), bu yüzden akım ve ömür buradaki kayıpsız hesaptan sapar. Bu etkiyi 11.4’te en kötü durum hesabıyla ele alacaksın.' },
  { recap: ['Tasarım bir döngüdür: gereksinim → blok şema → şema ve hesap → prototip → test, gerekirse geri dön.', 'İyi gereksinim sayı, birim ve tolerans içerir; test edilemeyen istek gereksinim değildir.', 'LED direnci: R = (V_kaynak − V_F) / I. Sonucu en yakın standart (E12) değere yuvarla.', 'Yuvarladıktan sonra akımı yeniden hesapla ve aralıkla karşılaştır.', 'Pil ömrü (kayıpsız) ≈ kapasite (mAh) / akım (mA).', 'Her turda tek şeyi değiştir, hesaplarını yazılı tut.'] },
  { check: [{ q: '“Motor yeterince hızlı dönsün” cümlesini gereksinime çevir.', a: 'Örneğin “Motor 6 V’ta en az 200 dev/dk dönmeli”. Sayı, birim ve koşul içerdiği için ölçülerek test edilebilir.' }, { q: 'Hesap 505 Ω verdi. Neden bu değeri doğrudan kullanamazsın ve ne yaparsın?', a: 'Dirençler standart değerlerde üretilir. En yakın E12 değerini (470 Ω ya da 560 Ω) seçer, akımı o değerle yeniden hesaplayıp aralığı kontrol edersin.' }, { q: 'Direnci büyütürsen LED akımı ve pil ömrü nasıl değişir?', a: 'Akım azalır (I = V / R), LED biraz daha sönük yanar, pil ömrü uzar çünkü ömür kapasitenin akıma bölümüdür.' }, { q: 'Test sonucu aralığın dışında çıktı. İlk işin ne olmalı?', a: 'Hangi adımın hatalı olduğunu bulmak: hesabı ve parça değerini kontrol edip ilgili adıma dönmek. Gereksinimi sonuca uydurmak çözüm değildir.' }, { q: 'Blok şemayı neden şemadan önce çizersin?', a: 'Büyük işi küçük, ayrı ayrı çözülebilir parçalara böler. Hangi blokların gerektiği belli olmadan parça değeri hesaplamak erken olur.' }] },
];

const T2 = [
  { h: 'Neden önemli?' },
  { box: 'life', text: 'Ucuz bir şarj aletinin birkaç ay sonra bozulmasının sık nedeni yanlış devre değil, **sınırında çalıştırılan parçalardır**: kâğıt üzerinde “dayanır” görünen bir direnç ya da kondansatör, sıcak bir kutunun içinde her gün biraz daha yıpranır. Aynı devre, biraz daha büyük seçilmiş parçalarla yıllarca çalışır.' },
  { p: 'Parça seçmek iki soruya cevap vermektir: bu parça işi **yapar mı** (değer doğru mu) ve işi yaparken **dayanır mı** (gerilim, akım, güç sınırları içinde mi)? İkinci sorunun cevabı parçanın **datasheet**’inde, yani üreticinin yayımladığı veri sayfasında yazar.' },
  { h: 'Datasheet’in üç önemli bölümü' },
  { table: { head: ['Bölüm', 'Ne anlatır?', 'Örnek (kırmızı LED)'], rows: [['Mutlak en büyük değerler', 'Aşılırsa parça bozulabilir. Çalışma noktası DEĞİL.', 'I_F max 30 mA, V_R max 5 V'], ['Elektriksel karakteristik', 'Tipik / en az / en çok değerler', 'V_F tipik 1,9 V (en çok 2,4 V)'], ['Grafikler', 'Sıcaklık, akım, ışık ilişkileri', 'Işık ∝ akım']] } },
  { p: 'Tasarım **tipik** değerlerle yapılır, **en kötü durum** (min/max) ile kontrol edilir ve mutlak sınırların **çok altında** kalınır.' },
  { p: 'Neden üç ayrı sütun var? Çünkü aynı fabrikadan çıkan iki parça bile birbirinin aynısı değildir. Üretici “tipik” sütununda çoğu parçanın değerini, “en az / en çok” sütunlarında ise garanti ettiği uçları verir. Benzetme: bir köprünün girişindeki “en çok 10 ton” levhası. Levha, köprüden her gün 10 tonluk kamyon geçirebileceğin anlamına gelmez; aşılmaması gereken sınırı bildirir. Benzetmenin bozulduğu yer: köprüde sınır tek bir sayıdır, elektronikte ise sınırlar birbirine bağlıdır. Örneğin bir parçanın dayanabildiği güç, ortam ısındıkça azalır.' },
  { box: 'mistake', text: '“Mutlak en büyük 30 mA” yazıyor diye LED’i 30 mA’de çalıştırmak hatadır: sıcaklık ve toleranslarla sınır aşılır. Tipik çalışma akımı (10–20 mA) seçilir.' },
  { h: 'Güç payı (derating)' },
  { p: 'Bir direncin **anma gücü** (¼ W, ½ W gibi), sürekli ısıya çevirebileceği en büyük güçtür. Direnç anma gücünde sürekli çalışırsa çok ısınır (100 °C’ı aşabilir) ve ömrü kısalır. Kural: harcanan güç, anma gücünün **en fazla %50’si** olsun. Bu bilinçli boşluğa **güç payı** (İngilizce: derating) denir.' },
  { formula: 'P = V² / R = I² · R     anma gücü ≥ 2 × P', where: `9 V, 220 Ω → P = ${fmt(B.pHeat)} W → en az ${fmt(2 * B.pHeat)} W → piyasadaki bir üst değer olan 1 W seçilir.` },
  { p: 'İki güç formülü de aynı şeyi söyler; elinde hangi büyüklük varsa onu kullan. Direncin uçlarındaki gerilimi biliyorsan V² / R, içinden geçen akımı biliyorsan I² · R daha kısadır.' },
  { fig: plot({ series: [{ fn: (r) => 81 / r, label: 'P = 9² / R' }], x0: 100, x1: 1500, y0: 0, y1: 0.9, xlabel: 'R (Ω), uçlarında 9 V', ylabel: 'Güç (W)', hlines: [{ y: 0.25, label: '¼ W anma gücü' }, { y: 0.125, label: '%50 payı: 0,125 W' }], vlines: [{ x: B.rMinQuarter, label: `${fmt(B.rMinQuarter, 0)} Ω` }] }), caption: `9 V’a doğrudan bağlı bir direncin harcadığı güç. ¼ W’lık direnç ancak ${fmt(B.rMinQuarter, 0)} Ω ve üstünde %50 kuralına uyar; daha küçük dirençler için daha büyük anma gücü gerekir.` },
  { h: 'Parça seçim tablosu okumak' },
  { p: 'Aynı işi yapan birçok parça vardır; seçim, gereksinimdeki sayıları tablodaki sınırlarla karşılaştırarak yapılır. Aşağıda uygulamadaki dört NPN transistörün temel sınırları var. **I_C** kollektör akımı, **V_CEO** kollektör ile emiter arasında dayanabildiği gerilim, **P** harcayabildiği güçtür.' },
  { table: { head: ['Transistör', 'I_C en çok', 'V_CEO en çok', 'P en çok', 'Tipik kullanım'], rows: [['BC547', '100 mA', '45 V', '0,5 W', 'Küçük sinyal, tek LED'], ['2N3904', '200 mA', '40 V', '0,625 W', 'Genel amaçlı anahtar'], ['2N2222', '800 mA', '40 V', '0,625 W', 'Röle, küçük motor, LED şerit'], ['BD139', '1,5 A', '80 V', '1,25 W', 'Orta güçlü yükler']] } },
  { p: 'Bir transistörü **anahtar** olarak kullanırken küçük bir baz akımı (I_B) büyük bir kollektör akımını (I_C) açar. Aradaki oran **kazanç**tır (β): I_C ≈ β · I_B. Anahtarın tam kapanması, yani transistörün **doyuma** girmesi için baza gerekenden birkaç kat fazla akım verilir; bu akımı baz direnci R_B ayarlar.' },
  { fig: sketch(`${ARROW_DEF}${sym.text(30, 114, 'pin', 'sk-t')}${sym.text(30, 126, '5 V', 'sk-t')}${sym.wire([[48, 110], [70, 110]])}${sym.resistor(95, 110, 'R_B')}${sym.wire([[120, 110], [154, 110]])}${npn(190, 110)}${sym.box(198, 55, 64, 28, 'Yük')}${sym.wire([[198, 80], [198, 69]])}${sym.wire([[198, 41], [198, 22]])}${sym.text(198, 15, '+12 V', 'sk-t')}${sym.ground(198, 140)}${sym.arrow(80, 132, 112, 132, 'I_B')}${sym.arrow(250, 40, 250, 72, '')}${sym.text(270, 60, 'I_C', 'sk-al', 'start')}${sym.text(300, 104, 'I_B = (5 − 0,7) / R_B', 'sk-t')}${sym.text(300, 122, 'I_C ≤ β · I_B', 'sk-t')}`, 380, 165), caption: 'NPN transistörlü anahtar: denetleyici pini yalnız küçük baz akımını verir, yükün akımı 12 V kaynaktan transistör üzerinden akar. Baz ile emiter arasında yaklaşık 0,7 V düşer.' },
  { h: 'Çözümlü örnekler' },
  { example: { title: 'Örnek 1: direncin anma gücü', q: '5 V’luk bir hatta doğrudan bağlı 47 Ω’luk yük direnci kullanılacak. Harcadığı gücü bul ve %50 kuralına göre anma gücünü seç.', given: ['V = 5 V', 'R = 47 Ω'], steps: [`Güç: P = V² / R = 25 / 47 = ${fmt(B.p1)} W.`, `%50 kuralı: anma gücü ≥ 2 × ${fmt(B.p1)} = ${fmt(2 * B.p1)} W.`, `Standart anma güçleri ⅛, ¼, ½, 1, 2, 5 W. ${fmt(2 * B.p1)} W’ı karşılayan ilk değer ${watt(B.w1)}.`, `Kontrol: ${fmt(B.p1)} / ${B.w1} = %${fmt((B.p1 / B.w1) * 100, 0)}. Güvenli bölgede.`], result: `${watt(B.w1)}’lık direnç seçilir. 1 W’lık direnç “dayanır” görünse de anma gücünün %${fmt(B.p1 * 100, 0)}’inde çalışır ve gereksiz ısınır.`, verify: [B.p1, 0.5319, 0.01] } },
  { example: { title: 'Örnek 2: LED direnci, değeri ve gücü', q: '12 V kaynaktan kırmızı bir LED sürülecek. Datasheet: V_F tipik 1,9 V, tipik akım 20 mA, mutlak en büyük 30 mA. Akım 20 mA’i geçmesin. Direncin değerini ve anma gücünü seç.', given: ['V = 12 V', 'V_F = 1,9 V', 'I ≤ 20 mA'], steps: [`İdeal direnç: R = (12 − 1,9) / 0,020 = ${fmt(B.r2, 0)} Ω.`, `Akım 20 mA’i geçmesin dendiği için **yukarı** yuvarla: E12’de bir üst değer ${ohm(B.r2s)}. (Aşağı yuvarlasaydın akım 20 mA’in üstüne çıkardı.)`, `Gerçek akım: I = 10,1 / ${B.r2s} = ${fmt(B.i2 * 1000, 1)} mA.`, `Direncin gücü: P = I² · R = ${fmt(B.p2, 3)} W.`, `%50 kuralı: anma gücü ≥ ${fmt(2 * B.p2, 3)} W → ${watt(B.w2)}. Standart ¼ W’lık direnç burada anma gücünün %${fmt((B.p2 / 0.25) * 100, 0)}’inde çalışırdı: yanmaz ama payı yoktur.`], result: `${ohm(B.r2s)}, ${watt(B.w2)}. Akım ${fmt(B.i2 * 1000, 1)} mA: tipik değerin altında, mutlak sınırın çok altında.`, verify: [B.p2, 0.1822, 0.01] } },
  { example: { title: 'Örnek 3: transistör ve baz direnci seçimi', q: `5 V’luk bir denetleyici pini, 12 V’ta ${fmt(B.ic * 1000, 0)} mA çeken bir LED şeridi açıp kapatacak. Pin en çok 20 mA verebiliyor. Tablodan transistörü seç ve baz direncini hesapla (en az β = ${B.beta} al).`, given: [`I_C = ${fmt(B.ic * 1000, 0)} mA`, 'V_pin = 5 V', 'V_BE ≈ 0,7 V', `β en az ${B.beta}`], steps: [`Transistör: BC547’nin sınırı 100 mA, yetmez. 2N3904 (200 mA) sınırın %${fmt((B.ic / 0.2) * 100, 0)}’inde çalışırdı, pay az. 2N2222 (800 mA) ile yük sınırın yalnız %${fmt((B.ic / 0.8) * 100, 0)} kadarı: bunu seç. 12 V da 40 V sınırının çok altında.`, `Gereken en küçük baz akımı: I_C / β = ${fmt(B.ic * 1000, 0)} / ${B.beta} = ${fmt(B.ibMin * 1000, 1)} mA.`, `Doyum için 5 kat fazlasını ver: I_B = 5 × ${fmt(B.ibMin * 1000, 1)} = ${fmt(B.ib * 1000, 1)} mA. Pinin 20 mA sınırının altında.`, `Baz direnci: R_B = (5 − 0,7) / ${fmt(B.ib, 4)} = ${fmt(B.rb, 0)} Ω. Baz akımı azalmasın diye **aşağı** yuvarla: ${ohm(B.rbs)} → I_B = ${fmt(B.ibs * 1000, 2)} mA.`, `Transistörün ısısı: doyumda üzerinde yaklaşık 0,2 V kalır, P ≈ 0,2 × ${fmt(B.ic)} = ${fmt(B.pq * 1000, 0)} mW. 625 mW sınırının çok altında.`], result: `2N2222 ve R_B = ${ohm(B.rbs)}. Pin yalnız ${fmt(B.ibs * 1000, 1)} mA verir, ${fmt(B.ic * 1000, 0)} mA’lik yükü transistör taşır.`, verify: [B.rb, 573.3, 0.01] } },
  { h: 'Sık yapılan hatalar ve gerçek dünya' },
  { box: 'mistake', text: 'Direnci yalnız ohm değeriyle seçmek. Her direncin iki sayısı vardır: değer (Ω) ve anma gücü (W). İkincisini kontrol etmeden takılan direnç, değeri doğru olsa bile yanabilir.' },
  { box: 'mistake', text: 'Yuvarlama yönünü rastgele seçmek. “Akım şunu geçmesin” diyorsan direnci yukarı, “akım en az şu kadar olsun” diyorsan aşağı yuvarlarsın. Yön, hangi sınırı koruduğuna bağlıdır.' },
  { box: 'tip', text: 'Uygulamada her parçanın **ⓘ bilgi kartı** var: pin açıklamaları, sınırlar ve sık hatalar. Kütüphanede parçanın yanındaki ⓘ’ye tıkla.' },
  { box: 'note', title: 'Gerçek dünyayla fark', text: 'Simülatör, direncin gücü anma gücünü aşınca seni yazılı olarak uyarır. Gerçek dirençte uyarı yoktur: önce ısınır, rengi kararır, kokar, sonunda açık devre olur. Gerçek datasheet’lerde anma gücü belirli bir ortam sıcaklığına (çoğunlukla 70 °C’a) kadar geçerlidir, daha sıcakta azalır; bu sıcaklık etkisi burada modellenmez. %50 kuralı bu yüzden bir alt sınırdır, sıcak kutularda daha da fazla pay bırakılır.' },
  { recap: ['Mutlak en büyük değerler çalışma noktası değil, aşılmaması gereken sınırlardır.', 'Tipik değerle tasarla, en az / en çok değerlerle kontrol et.', 'Direncin gücü: P = V² / R = I² · R. Anma gücü bunun en az 2 katı olsun.', 'Standart değere yuvarlarken yönü, koruduğun sınır belirler.', 'Transistör seçerken I_C, V_CEO ve P sınırlarının üçüne de bak; yük sınırın küçük bir bölümü olsun.', 'Anahtar transistörde baza, I_C / β değerinin birkaç katı akım ver.'] },
  { check: [{ q: 'Datasheet’te “V_R max 5 V” yazan LED’i 9 V’a ters bağlarsan ne olabilir?', a: 'Ters gerilim sınırı aşılır ve LED bozulabilir. V_R, LED’in ters yönde dayanabildiği en büyük gerilimdir.' }, { q: '100 Ω’luk dirençten 50 mA geçiyor. ¼ W’lık direnç %50 kuralına uyar mı?', a: 'P = I² · R = 0,05² × 100 = 0,25 W. Direnç tam anma gücünde çalışır; kurala uymaz. En az ½ W gerekir.' }, { q: 'Aynı yük için 2N3904 yerine neden 2N2222 seçildi?', a: 'İkisi de 150 mA’i taşır, ama 2N2222’de yük sınırın çok daha küçük bir bölümüdür. Daha fazla pay, daha az ısınma ve daha uzun ömür demektir.' }, { q: 'Baz direncini hesaplanandan çok daha büyük seçersen ne olur?', a: 'Baz akımı azalır, transistör doyuma giremez. Üzerinde daha fazla gerilim kalır, yük tam gerilimini alamaz ve transistör ısınır.' }, { q: 'Tipik değerle yaptığın tasarımı neden en kötü durumla da kontrol edersin?', a: 'Elindeki parça tipik değerde olmayabilir. Tasarım, üreticinin garanti ettiği uç değerlerde de gereksinimi karşılamalıdır.' }] },
];

const T3 = [
  { h: 'Neden önemli?' },
  { box: 'life', text: 'Akıllı saatler ve kablosuz sensörler yıllarca aynı pille çalışabilmek için zamanın %99’unu uykuda geçirir; ortalama akımları mikroamperler düzeyindedir.' },
  { p: 'Aynı pille bir cihaz beş saat, bir başkası bir yıl çalışır. Fark pilde değil, tasarımcının **akımı sayıp saymadığındadır**. Güç bütçesi, ev bütçesinin elektronikteki karşılığıdır: gelir pilin kapasitesi, giderler blokların çektiği akımlardır. Hesabı baştan yapmazsan pilin ne zaman biteceğini, regülatörün ne kadar ısınacağını ancak iş işten geçince öğrenirsin.' },
  { h: 'Güç bütçesi tablosu' },
  { table: { head: ['Blok', 'Akım', 'Not'], rows: [['Arduino (Uno)', '~50 mA', 'Uyku modunda çok daha az'], ['Sensör modülü', '~10 mA', 'Veri sayfasından'], ['LED ekran/göstergeler', '~20 mA', 'En kolay tasarruf'], ['**Toplam**', '**~80 mA**', '+ %20 pay → 96 mA']] } },
  { p: 'Her bloğun akımı datasheet’ten (ya da ölçerek) toplanır, üzerine **%20–30 pay** eklenir. Bu sayı pil, regülatör ve sigorta seçimini belirler.' },
  { p: 'Akımlar neden doğrudan toplanır? Bloklar aynı 5 V hattına **paralel** bağlıdır; paralel kollarda gerilim ortak, akımlar ise toplanır (Kirchhoff’un akım yasası). Pay neden eklenir? Datasheet’teki akım tipik değerdir, parçalar arasında fark olur, üstelik projeye sonradan bir LED daha eklemek istersin.' },
  { fig: sketch(`${ARROW_DEF}${sym.box(42, 80, 64, 34, 'Pil 9 V')}${sym.box(140, 80, 64, 34, '7805')}${sym.box(318, 32, 96, 28, 'MCU')}${sym.box(318, 80, 96, 28, 'Sensör')}${sym.box(318, 128, 96, 28, 'Ekran')}${sym.arrow(74, 80, 108, 80, 'I_pil')}${sym.wire([[172, 80], [215, 80]])}${sym.wire([[215, 32], [215, 128]])}${sym.dot(215, 80)}${sym.arrow(215, 32, 270, 32, 'I₁')}${sym.arrow(215, 80, 270, 80, 'I₂')}${sym.arrow(215, 128, 270, 128, 'I₃')}${sym.text(196, 100, '5 V', 'sk-t')}${sym.text(190, 162, 'I_pil = I₁ + I₂ + I₃ + regülatörün kendi akımı', 'sk-t')}`, 380, 172), caption: 'Güç ağacı: pil tek bir regülatörü, regülatör paralel bağlı blokları besler. Pilden çekilen akım, blok akımlarının toplamından biraz fazladır.' },
  { h: 'Pil ömrü ve regülatör ısısı' },
  { formula: 'pil ömrü ≈ kapasite (mAh) × 0,8 / toplam (mA)     P_reg = (V_pil − 5) × I', where: '9 V pil (500 mAh), 80 mA → ~5 saat; 7805 ısısı (9 − 5) × 0,08 = 0,32 W.' },
  { p: '**Kapasite** (mAh), pilin verebildiği akım ile sürenin çarpımıdır: 500 mAh’lik pil kabaca 500 mA’i 1 saat ya da 50 mA’i 10 saat verir. 0,8 çarpanı bir güvenlik payıdır: pil tamamen boşalmadan önce gerilimi devrenin çalışamayacağı kadar düşer, yani kapasitenin hepsi kullanılamaz.' },
  { p: '7805 **doğrusal** bir regülatördür: giriş ile çıkış arasındaki fazla gerilimi üzerinde tutar ve ısıya çevirir. İçinden geçen akım yükün akımıyla aynıdır, bu yüzden ısı (V_giriş − 5) × I olur. Verimi yaklaşık 5 / V_giriş kadardır: 9 V’ta %56, 12 V’ta %42. Su benzetmesiyle: yarı kapalı bir musluk gibi basıncı düşürür, ama musluktan farklı olarak düşürdüğü enerjinin tamamı ısı olarak parçanın üzerinde kalır.' },
  { fig: plot({ series: [{ fn: (i) => 400 / i, label: 'ömür = 500 × 0,8 / I' }], x0: 20, x1: 120, y0: 0, y1: 20, xlabel: 'Ortalama akım (mA)', ylabel: 'Pil ömrü (saat)', marks: [{ x: 40, y: 10, label: '40 mA → 10 saat' }, { x: 100, y: 4, label: '100 mA → 4 saat' }] }), caption: '500 mAh’lik pilin ömrü akımla ters orantılıdır. Eğri solda dikleşir: akımı 100 mA’den 80 mA’e indirmek 1 saat, 40 mA’den 20 mA’e indirmek 10 saat kazandırır.' },
  { h: 'Tasarruf yolları' },
  { list: ['Kullanılmayan blokları **kapat** (göstergeyi yalnız butona basınca yak).', 'Mikrodenetleyiciyi **uyku moduna** al, periyodik uyan.', 'Doğrusal regülatör yerine **buck** kullan.', 'Daha düşük gerilimli parçalar (3,3 V) seç.'] },
  { p: `**Buck dönüştürücü**, gerilimi ısıya çevirerek değil, hızlı anahtarlayarak düşürür; bu yüzden verimi %85–95 olabilir. Aynı 5 V, 80 mA’lik yük için 9 V pilden 7805 yaklaşık 85 mA çekerken, %85 verimli bir buck yalnız ${fmt(C.iBuck, 0)} mA çeker (5 × 80 / (0,85 × 9)). Bedeli: daha çok parça ve biraz elektriksel gürültü.` },
  { p: 'Cihaz her an aynı akımı çekmiyorsa bütçeye **ortalama akım** yazılır. Ortalama, her durumun akımının o durumda geçen süreyle ağırlıklandırılmasıdır:' },
  { formula: 'I_ort = (I₁ · t₁ + I₂ · t₂) / (t₁ + t₂)', where: 'I₁, t₁: uyanık akımı ve süresi. I₂, t₂: uyku akımı ve süresi.' },
  { h: 'Çözümlü örnekler' },
  { example: { title: 'Örnek 1: bütçeyi topla, payı ekle', q: 'Bir alarm devresinde şu bloklar 5 V hattına bağlı: mikrodenetleyici 25 mA, sıcaklık sensörü 4 mA, iki LED (her biri 8 mA) ve 30 mA’lik buzzer. Toplam akımı bul, %25 payla regülatörün en az kaç mA verebilmesi gerektiğini hesapla.', given: C.blocks.map(([n, i]) => `${n}: ${i} mA`), steps: [`İki LED: 2 × 8 = 16 mA.`, `Toplam: ${C.blocks.map((b) => b[1]).join(' + ')} = ${C.sum} mA.`, `Pay: ${C.sum} × 1,25 = ${fmt(C.withMargin, 1)} mA.`, 'En büyük gider buzzer; ama yalnız alarm anında çalışır. Bütçe en kötü ana göre, yani hepsi açıkken yapılır.'], result: `Hepsi açıkken ${C.sum} mA; regülatör ve sigorta en az ${fmt(C.withMargin, 0)} mA’e göre seçilir (pratikte 100 mA sınıfı).`, verify: [C.withMargin, 93.75, 0.001] } },
  { example: { title: 'Örnek 2: pil ömrü, ısı ve verim', q: `Örnek 1’deki devre 12 V, 1200 mAh’lik bir aküden 7805 ile besleniyor ve buzzer sürekli çalıyor. 7805’in kendi tüketimi ${C.iq} mA. Akü kaç saat dayanır, 7805 kaç watt ısı üretir, verim yüzde kaçtır?`, given: ['V_giriş = 12 V', 'kapasite 1200 mAh', `yük ${C.sum} mA`, `regülatörün kendi akımı ${C.iq} mA`], steps: [`Aküden çekilen akım: ${C.sum} + ${C.iq} = ${C.iBat} mA.`, `Kullanılabilir kapasite: 1200 × 0,8 = 960 mAh. Ömür: 960 / ${C.iBat} = ${fmt(C.hours, 0)} saat.`, `Yük akımından doğan ısı: (12 − 5) × ${fmt(C.sum / 1000, 3)} = ${fmt(C.pReg, 3)} W. Regülatörün kendi akımı ${fmt(C.pIq, 2)} W daha ekler.`, `Verim: yüke giden güç / aküden çekilen güç = (5 × ${C.sum}) / (12 × ${C.iBat}) = %${fmt(C.eff * 100, 0)}.`], result: `Yaklaşık ${fmt(C.hours, 0)} saat. 7805 üzerinde ${fmt(C.pReg + C.pIq, 2)} W ısı oluşur: akü enerjisinin %${fmt((1 - C.eff) * 100, 0)}’i yüke ulaşmaz.`, verify: [C.hours, 12, 0.001] } },
  { example: { title: 'Örnek 3: uyku moduyla ortalama akım', q: 'Kablosuz bir sensör dakikada bir uyanıp 2 saniye boyunca 40 mA çekiyor, kalan 58 saniyede 0,1 mA ile uyuyor. 2000 mAh’lik pille (%80 kullanılabilir) kaç gün çalışır? Hiç uyumasaydı ne kadar çalışırdı?', given: ['uyanık: 40 mA, 2 s', 'uyku: 0,1 mA, 58 s', 'kapasite 2000 mAh'], steps: [`Ortalama akım: (40 × 2 + 0,1 × 58) / 60 = ${fmt(C.iAvg)} mA.`, `Ömür: 2000 × 0,8 / ${fmt(C.iAvg)} = ${fmt(C.hSleep, 0)} saat = ${fmt(C.hSleep / 24, 1)} gün.`, `Hiç uyumasaydı: 1600 / 40 = ${fmt(C.hOn, 0)} saat.`, `Kazanç: ${fmt(C.hSleep / C.hOn, 0)} kat. Ortalamayı uyanık geçen 2 saniye belirliyor; uyanık süreyi yarıya indirmek ömrü neredeyse ikiye katlar.`], result: `Yaklaşık ${fmt(C.hSleep / 24, 0)} gün. Aynı pil ve aynı parçalarla, yalnız yazılım kararıyla ${fmt(C.hOn, 0)} saatten ${fmt(C.hSleep, 0)} saate.`, verify: [C.iAvg, 1.43, 0.01] } },
  { h: 'Sık yapılan hatalar ve gerçek dünya' },
  { box: 'mistake', text: 'Yalnız yük akımını sayıp regülatörün kendi tüketimini unutmak. 7805 hiçbir yük yokken bile birkaç mA çeker; uykudaki bir devrede pili asıl bitiren bu akım olabilir.' },
  { box: 'mistake', text: 'Regülatör ısısını 5 V ile hesaplamak. Isı çıkış geriliminden değil, **giriş ile çıkış arasındaki farktan** doğar: 12 V girişte aynı akım, 9 V girişe göre 1,75 kat fazla ısı demektir.' },
  { box: 'note', title: 'Gerçek dünyayla fark', text: 'Bu derste bloklar sabit dirençlerle temsil ediliyor; gerçek bir mikrodenetleyicinin akımı ise yaptığı işe göre anbean değişir. Kablosuz modüller yayın anında kısa süreli yüzlerce mA çekebilir, bu yüzden gerçek bütçeye hem ortalama hem tepe akımı yazılır. Pil kapasitesi de sabit değildir: yüksek akımda ve soğukta etiketteki değerin altına düşer. 0,8 çarpanı bu belirsizlikler için kaba bir paydır.' },
  { recap: ['Güç bütçesi: her bloğun akımını yaz, topla, %20–30 pay ekle.', 'Paralel bağlı blokların akımları toplanır; pilden çekilen akıma regülatörün kendi tüketimi de eklenir.', 'Pil ömrü ≈ kapasite (mAh) × 0,8 / ortalama akım (mA).', 'Doğrusal regülatörün ısısı (V_giriş − V_çıkış) × I, verimi yaklaşık V_çıkış / V_giriş.', 'Değişken tüketimde süreyle ağırlıklı ortalama akım kullanılır.', 'En etkili tasarruf: kullanılmayanı kapat, uyut; sonra buck ve düşük gerilim.'] },
  { check: [{ q: 'Bütçede 60 mA çıktı. %30 payla regülatör en az kaç mA verebilmeli?', a: '60 × 1,3 = 78 mA. Pay, parça farklarını ve sonradan eklenecek yükleri karşılar.' }, { q: '1000 mAh pil, 0,8 çarpanı ve 40 mA ortalama akımla ömür ne olur?', a: '1000 × 0,8 / 40 = 20 saat.' }, { q: 'Aynı yük için giriş 9 V yerine 7 V olsaydı 7805’in ısısı nasıl değişirdi?', a: 'Fark 4 V’tan 2 V’a iner, ısı yarıya düşer. 7805 için giriş en az 7 V olmalı, yani 7 V en verimli ama en sınırdaki noktadır.' }, { q: 'Bir cihaz zamanın %10’unda 50 mA, %90’ında 1 mA çekiyor. Ortalama akım?', a: '0,1 × 50 + 0,9 × 1 = 5,9 mA. Ortalamayı kısa ama yüksek akımlı dilim belirler.' }, { q: 'Buck dönüştürücü pil akımını neden azaltır?', a: 'Fazla gerilimi ısıya çevirmez, gücü yüksek verimle aktarır. Giriş gücü çıkış gücüne yakın olduğu için, yüksek giriş geriliminde giriş akımı çıkış akımından küçük olur.' }] },
];

const T4 = [
  { h: 'Neden önemli?' },
  { box: 'life', text: 'Masanda kusursuz çalışan devre, arkadaşının evinde “kendi kendine” butona basılmış gibi davranıyor. Ya da pil yeniyken sorun yok, bir hafta sonra LED sönükleşiyor. Bunlar arıza değil, **tasarımda düşünülmemiş koşullardır**. Güvenilir tasarım, devrenin yalnız en iyi günde değil, her koşulda ne yapacağını önceden bilmektir.' },
  { p: 'Bu derste üç klasik güvenilirlik konusunu göreceksin: tanımsız kalan girişler, besleme hattındaki anlık çökmeler ve parça toleransları. Üçünün ortak noktası şudur: tipik değerlerle yapılan hesapta görünmezler.' },
  { h: 'Yüzen (floating) giriş' },
  { p: 'Hiçbir yere bağlı olmayan bir dijital giriş anteni gibi davranır: elinin yaklaşması bile HIGH/LOW okumasını değiştirebilir. Çözüm: girişi bir dirençle **varsayılan** bir seviyeye çekmek. Arduino’da `INPUT_PULLUP` dahili pull-up direncini açar (gerçek Uno’da 20–50 kΩ arası, simülatörde 35 kΩ); buton basılınca pin GND’ye bağlanır ve **LOW** okunur.' },
  { fig: sketch(`${sym.text(60, 20, '5 V', 'sk-t')}${sym.wire([[60, 25], [60, 35]])}${sym.resistor(60, 60, '20–50 kΩ', true)}${sym.wire([[60, 85], [60, 100], [170, 100]])}${sym.dot(60, 100)}${sym.text(185, 104, 'pin 2', 'sk-t', 'start')}${sym.wire([[60, 100], [60, 110]])}${sym.switch(60, 125, '')}${sym.ground(60, 140)}`, 300, 160), caption: 'Buton açıkken pull-up pini HIGH tutar; basılınca pin GND’ye çekilir → LOW.' },
  { p: 'Neden yüzer? Dijital girişin iç direnci çok yüksektir; neredeyse hiç akım çekmez. Bu iyi bir özelliktir (bağlandığı devreyi yüklemez), ama bedeli vardır: çevreden kapılan çok küçük bir akım bile pinin gerilimini değiştirmeye yeter. Pull-up direnci, pini zayıf bir yayla yukarı çeken el gibidir: kimse dokunmazsa pin yukarıda durur, buton ise yaydan çok daha güçlü olduğu için pini kolayca aşağı indirir. **Pull-down** aynı işin tersidir: direnç pini GND’ye çeker, buton 5 V’a bağlar.' },
  { p: `Direncin değeri bir dengedir. Küçük direnç pini gürültüye karşı daha sıkı tutar ama butona her basışta daha çok akım harcar; büyük direnç az akım harcar ama pini zayıf tutar. Dahili 35 kΩ ile basılıyken akım 5 V / 35 kΩ = ${fmt(D.iPull)} mA, sık kullanılan dış 10 kΩ ile 0,5 mA olur.` },
  { code: `pinMode(2, INPUT_PULLUP);   // pin, dahili dirençle 5 V'a çekilir
int b = digitalRead(2);     // buton açık: HIGH, basılı: LOW
if (b == LOW) {             // dikkat: mantık ters!
  digitalWrite(13, HIGH);
}` },
  { h: 'Dekuplaj kondansatörü' },
  { p: 'Her entegrenin VCC–GND pinlerinin dibine **100 nF** seramik kondansatör konur. Entegre anahtarlarken anlık akım çeker; uzun besleme hattının direnci ve endüktansı yüzünden gerilim çöker. Yakındaki kondansatör bu anlık akımı yerel olarak sağlar.' },
  { p: 'Benzetme: apartmanın çatısındaki su deposu. Şebeke borusu uzun ve dardır; herkes aynı anda musluğu açarsa basınç düşer. Dairenin hemen üstündeki depo ilk litreleri anında verir, şebeke de depoyu yavaşça doldurur. Benzetmenin bozulduğu yer: suda gecikme saniyelerle, elektronikte nanosaniyelerle ölçülür; bu yüzden “yakın” burada milimetre demektir.' },
  { h: 'Tolerans ve en kötü durum' },
  { p: '**Tolerans**, bir parçanın gerçek değerinin etiketindeki değerden ne kadar sapabileceğidir. %5 toleranslı 680 Ω’luk direnç 646 Ω ile 714 Ω arasında herhangi bir değerde olabilir. Kaynak da sabit değildir: 9 V pil yeniyken 9,6 V, bitmek üzereyken 7 V verir. **En kötü durum analizi**, bütün bu sapmaların aynı anda en kötü yöne gittiğini varsayıp sonucu yeniden hesaplamaktır.' },
  { formula: 'I_max = (V_max − V_F,min) / R_min     I_min = (V_min − V_F,max) / R_max', where: '%5 direnç: 680 Ω → 646…714 Ω. 9 V pil 9,6 V (yeni) … 7 V (bitmek üzere).' },
  { p: 'Hangi ucu seçeceğini formüle bakarak bulursun: sonucu büyüten her şeyi büyük, küçülten her şeyi küçük al. En büyük akım için pay en büyük (yüksek kaynak, düşük V_F), payda en küçük (düşük direnç) olmalıdır.' },
  { fig: plot({ series: [{ fn: (v) => ((v - 1.9) / 646) * 1000, label: 'R en küçük: 646 Ω' }, { fn: (v) => ((v - 1.9) / 680) * 1000, label: 'R nominal: 680 Ω' }, { fn: (v) => ((v - 1.9) / 714) * 1000, label: 'R en büyük: 714 Ω' }], x0: 7, x1: 9.6, y0: 6, y1: 16, xlabel: 'Pil gerilimi (V)', ylabel: 'LED akımı (mA)', hlines: [{ y: 12, label: '' }, { y: 8, label: '' }], vlines: [{ x: D.vLow, label: `${fmt(D.vLow)} V` }] }), caption: `680 Ω (%5) ve kırmızı LED (V_F = 1,9 V) için akımın pil gerilimine göre değişimi. Yatay çizgiler 8 ve 12 mA sınırlarıdır. Üst sınır yeni pilde kıl payı tutuyor, alt sınır ise pil ${fmt(D.vLow)} V’un altına inince nominal dirençle bile aşılıyor.` },
  { box: 'tip', text: 'Bir tasarım yalnızca tipik değerlerde değil, **tüm parçalar en kötü uçtayken** de gereksinimi karşılamalı. Simülatörde bunu denemek için direnci seçip değerini elle uç değere (örneğin 646 Ω) ve pil gerilimini 9,6 V’a getir, akımı yeniden ölç.' },
  { h: 'Çözümlü örnekler' },
  { example: { title: 'Örnek 1: uygulama devresindeki LED’in akım aralığı', q: 'Uygulamadaki LED, 5 V’luk pin 13’e 220 Ω (%5) dirençle bağlı. Besleme 5 V ± %5, kırmızı LED’in V_F değeri 1,8–2,2 V arasında (tipik 1,9 V). Tipik, en büyük ve en küçük akımı bul. Pinin 20 mA sınırı aşılır mı?', given: ['V = 4,75…5,25 V', 'R = 209…231 Ω', 'V_F = 1,8…2,2 V'], steps: [`Tipik: (5 − 1,9) / 220 = ${fmt(D.iTyp, 1)} mA.`, `En büyük akım: en yüksek gerilim, en düşük V_F, en küçük direnç → (5,25 − 1,8) / 209 = ${fmt(D.iMax, 1)} mA.`, `En küçük akım: tam tersi uçlar → (4,75 − 2,2) / 231 = ${fmt(D.iMin, 1)} mA.`, `Aralık tipik değerin %${fmt((D.iMax / D.iTyp - 1) * 100, 0)} üstüne ve %${fmt((1 - D.iMin / D.iTyp) * 100, 0)} altına uzanıyor: tek tek küçük görünen sapmalar üst üste biniyor.`], result: `Akım ${fmt(D.iMin, 1)}–${fmt(D.iMax, 1)} mA arasında kalır. En kötü durumda bile 20 mA’in altında: tasarım güvenli.`, verify: [D.iMax, 16.51, 0.01] } },
  { example: { title: 'Örnek 2: pil gerilimini ölçen bölücü', q: '9 V’luk pilin gerilimi Arduino’nun analog girişiyle ölçülecek. Giriş 5 V’u aşmamalı. Alt direnç R2 = 10 kΩ. Dirençler %5 toleranslı, pil en çok 9,6 V. Üst direnç R1’i seç.', given: ['V_max = 9,6 V', 'V_çıkış ≤ 5 V', 'R2 = 10 kΩ', 'tolerans %5'], steps: [`Bölücü: V_çıkış = V · R2 / (R1 + R2). 5 V sınırı için R1 ≥ R2 · (9,6 / 5 − 1) = ${ohm(D.r1Min)}.`, `İlk deneme, bir üst E12 değeri 10 kΩ: nominal çıkış ${fmt(D.try10Nom)} V. Uygun görünüyor.`, `En kötü durum: çıkışı büyüten uçlar R1 küçük (9,5 kΩ) ve R2 büyük (10,5 kΩ). Çıkış = 9,6 × 10,5 / (9,5 + 10,5) = ${fmt(D.try10Worst)} V. Sınır aşıldı!`, `İkinci deneme, ${ohm(D.r1)}: nominal ${fmt(D.nom)} V, en kötü durum 9,6 × 10,5 / (11,4 + 10,5) = ${fmt(D.worst)} V. Sınırın altında.`, `Bölücünün pilden çektiği akım: 9 V / (12 kΩ + 10 kΩ) = ${fmt(D.iDiv)} mA. Güç bütçesine bu da yazılır.`], result: `R1 = ${ohm(D.r1)}. Nominal hesapla geçen 10 kΩ, en kötü durumda girişi ${fmt(D.try10Worst)} V’a çıkarırdı.`, verify: [D.worst, 4.603, 0.01] } },
  { example: { title: 'Örnek 3: 100 nF ne işe yarar?', q: 'Bir entegre anahtarlarken 10 ns boyunca fazladan 50 mA çekiyor. Bu akımı (a) pinin dibindeki 100 nF kondansatör, (b) yaklaşık 100 nH endüktansı olan 10 cm’lik besleme teli sağlarsa gerilim ne kadar düşer?', given: ['ΔI = 50 mA', 'Δt = 10 ns', 'C = 100 nF', 'L ≈ 100 nH'], steps: [`Çekilen yük: Q = I · t = 0,05 × 10 ns = ${fmt(D.q * 1e9, 1)} nC.`, `(a) Kondansatörde gerilim düşüşü: ΔV = Q / C = ${fmt(D.q * 1e9, 1)} nC / 100 nF = ${fmt(D.dvCap * 1000, 0)} mV.`, `(b) Telde: akım hızla değişince endüktans karşı koyar, ΔV = L · ΔI / Δt = 100 nH × 0,05 A / 10 ns = ${fmt(D.dvWire, 1)} V.`, `Karşılaştır: ${fmt(D.dvWire, 1)} V, ${fmt(D.dvCap * 1000, 0)} mV’un ${fmt(D.dvWire / D.dvCap, 0)} katı.`], result: `Kondansatör varken besleme yalnız ${fmt(D.dvCap * 1000, 0)} mV oynar; yokken ${fmt(D.dvWire, 1)} V’luk çökme entegreyi sıfırlayabilir ya da yanlış okuma yaptırabilir.`, verify: [D.dvCap, 0.005, 0.001] } },
  { h: 'Sık yapılan hatalar ve gerçek dünya' },
  { box: 'mistake', text: '`INPUT_PULLUP` kullanıp mantığın ters döndüğünü unutmak. Pull-up ile basılı buton **LOW** okunur; kodda `if (b == HIGH)` yazarsan LED buton bırakılınca yanar.' },
  { box: 'mistake', text: 'En kötü durumda bütün uçları “en büyük” almak. Doğru uç, parçanın sonucu hangi yöne ittiğine bağlıdır: en büyük akım için direncin en küçüğü, bölücüde en büyük çıkış için üst direncin en küçüğü ile alt direncin en büyüğü alınır.' },
  { box: 'note', title: 'Gerçek dünyayla fark', text: 'Gerçek kartta yüzen pin rastgele HIGH ve LOW okur. Simülatör bu rastgele gürültüyü üretmez; yüzen pinden hep aynı değeri okuyabilirsin, bu seni yanıltmasın. Aynı şekilde simülatörde teller neredeyse idealdir (her kablo 1 mΩ dirençlidir, endüktansı yoktur): besleme hattının endüktansı ve anahtarlama anındaki gerilim çökmesi modellenmez, yani dekuplaj kondansatörünü unutmanın sonucunu burada göremezsin. Gerçek kartta ise her entegreye bir tane koymak pazarlık konusu değildir.' },
  { recap: ['Dijital giriş asla boşta bırakılmaz: pull-up ya da pull-down ile varsayılan seviye verilir.', 'Pull-up ile mantık terstir: buton açık HIGH, basılı LOW.', 'Her entegrenin besleme pinlerinin dibine 100 nF seramik dekuplaj kondansatörü konur.', 'Tolerans: parçanın değeri etiketin çevresinde bir aralıktadır; kaynak gerilimi de değişir.', 'En kötü durum: sonucu büyüten her şeyi büyük, küçülten her şeyi küçük alıp yeniden hesapla.', 'Nominal hesapla geçen tasarım en kötü durumda sınırı aşabilir; kararı en kötü durum verir.'] },
  { check: [{ q: 'Pull-down dirençli bir butonda, buton basılı değilken pin ne okur?', a: 'LOW. Direnç pini GND’ye çeker; butona basılınca pin 5 V’a bağlanır ve HIGH okunur.' }, { q: 'Pull-up olarak 100 Ω kullanmak neden kötü bir fikirdir?', a: 'Butona basılınca 5 / 100 = 50 mA akar: boşuna güç harcanır ve direnç ısınır. Pull-up’ın işi yalnız seviyeyi belirlemektir, kΩ’lar yeterlidir.' }, { q: '%10 toleranslı 1 kΩ direnç hangi aralıkta olabilir?', a: '900 Ω ile 1100 Ω arasında (1000 ± %10).' }, { q: 'LED’in en KÜÇÜK akımını hesaplarken hangi uçları kullanırsın?', a: 'En düşük kaynak gerilimi, en yüksek V_F ve en büyük direnç. Hepsi akımı azaltan yöndedir.' }, { q: 'Dekuplaj kondansatörü neden pilin yanına değil entegrenin dibine konur?', a: 'Aradaki tel ne kadar uzunsa endüktansı o kadar büyüktür ve hızlı akım değişiminde gerilim düşer. Kondansatör entegreye yakınsa anlık akımı bu telden geçmeden verir.' }] },
];

const T5 = [
  { h: 'Neden önemli?' },
  { box: 'life', text: 'Breadboard’daki devren çalışıyor. Şimdi sınıf arkadaşların da aynısından istiyor, ya da devreyi bir kutuya koyup her gün kullanacaksın. Breadboard’da kablolar yerinden çıkar, bir ay sonra hangi direncin nereye gittiğini sen bile hatırlamazsın. Tek seferlik bir deneyi **tekrar üretilebilir** bir ürüne çeviren şey belgelerdir: malzeme listesi, şema ve kart çizimi.' },
  { p: 'Bu derste hesap az, alışkanlık çok: tasarımı başkasının (ve üç ay sonraki senin) anlayıp yeniden yapabileceği hâle getirmeyi öğreneceksin.' },
  { fig: sketch(`${ARROW_DEF}${['Breadboard', 'Şema', 'PCB çizimi', 'Üretim', 'Montaj'].map((t, i) => sym.box(40 + i * 78, 40, 68, 34, t)).join('')}${[0, 1, 2, 3].map((i) => sym.arrow(75 + i * 78, 40, 83 + i * 78, 40, '')).join('')}${['deneme', 'belge', 'yerleşim', 'fabrika', 'lehim, test'].map((t, i) => sym.text(40 + i * 78, 78, t, 'sk-t')).join('')}`, 392, 92), caption: 'Prototipten ürüne giden yol. Şema, sonraki bütün adımların ortak kaynağıdır: PCB çizimi de malzeme listesi de ondan türetilir.' },
  { h: 'Malzeme listesi (BOM)' },
  { p: 'Üretim için her parçanın **adı, değeri, adedi ve fiyatı** listelenir. Uygulamanın sağ panelindeki **Malzeme listesi** bunu otomatik çıkarır; fiyatlar düzenlenebilir. Seri üretimde fiyat adetle düşer; ayrıca kart, montaj ve kutu maliyeti eklenir.' },
  { p: 'BOM, İngilizce “Bill of Materials” sözünün kısaltmasıdır. İyi bir BOM satırı tek başına sipariş verilebilecek kadar açıktır: “direnç” değil, “680 Ω, %5, ¼ W direnç”. Önceki derslerde seçtiğin her özellik (değer, tolerans, anma gücü) burada bir sütun olur.' },
  { table: { head: ['Parça', 'Değer / özellik', 'Adet', 'Birim fiyat', 'Tutar'], rows: [...E.bom.map(([n, q, pr], i) => [n, ['9 V pil için', '680 Ω, %5, ¼ W', 'yeşil, 5 mm', 'bas-bırak', '5 × 7 cm'][i], String(q), `${fmt(pr)} TL`, `${fmt(q * pr)} TL`]), ['**Toplam**', 'tek kart için', String(E.bom.reduce((n, r) => n + r[1], 0)), '–', `**${fmt(E.unit)} TL**`]] } },
  { p: 'Tablodaki fiyatlar örnek amaçlı uydurulmuş sayılardır; gerçek fiyatlar satıcıya ve zamana göre değişir. Önemli olan yöntemdir: adet × birim fiyat, sonra topla.' },
  { p: 'Maliyetin iki türü vardır. **Değişken maliyet** her üretilen adet için yeniden ödenir (parçalar). **Sabit maliyet** adetten bağımsız bir kez ödenir (kart üretiminin kurulum ücreti, kargo, kalıp). Adet arttıkça sabit maliyet daha çok ürüne bölünür:' },
  { formula: 'birim maliyet = değişken maliyet + sabit maliyet / adet', where: 'Adet büyüdükçe ikinci terim sıfıra yaklaşır, birim maliyet değişken maliyete iner ama altına düşmez.' },
  { fig: plot({ series: [{ fn: (n) => E.cost(n), label: `${E.vari} + ${E.fixed} / adet` }], x0: 5, x1: 200, y0: 0, y1: 140, xlabel: 'Üretim adedi', ylabel: 'Birim maliyet (TL)', hlines: [{ y: E.vari, label: `değişken maliyet: ${E.vari} TL` }], marks: [{ x: 10, y: E.cost(10), label: `10 adet: ${fmt(E.cost(10), 0)} TL` }, { x: 100, y: E.cost(100), label: `100 adet: ${fmt(E.cost(100), 0)} TL` }] }), caption: `Adet başına ${E.vari} TL parça ve ${E.fixed} TL sabit masraf için birim maliyet. İlk adetlerde sabit masraf baskındır; eğri hızla düşer, sonra ${E.vari} TL’ye yaklaşarak düzleşir.` },
  { h: 'Şemayı paylaşmak' },
  { list: ['**SVG:** her boyutta keskin şema resmi (raporlar, web).', '**PDF:** şema + malzeme listesi, yazdırmaya hazır.', '**SPICE (.cir):** devre listesi; LTspice gibi profesyonel simülatörlerde açılır.'] },
  { p: 'Bunlar ⚙ Ayarlar → **Dışa aktar** menüsünde. Projeye anlamlı bir **ad** ver (proje menüsü → Yeniden adlandır): dosyalar bu adla kaydedilir.' },
  { p: 'SVG ve PDF insanlar içindir, SPICE dosyası ise programlar için. İçinde resim yoktur; her satır bir parçayı, bağlı olduğu **düğümleri** (tellerin birleştiği noktaları) ve değerini yazar. Bu dersin devresi kabaca şöyle görünür (sadeleştirilmiş):' },
  { code: `* Gosterge v1
V1 1 0 9            ; pil: + ucu dugum 1, - ucu dugum 0 (GND), 9 V
R1 1 2 680          ; direnc: dugum 1 ile 2 arasinda, 680 ohm
D1 2 0 LED_GREEN    ; LED: anot dugum 2, katot dugum 0
.model LED_GREEN D(...)
.end` },
  { p: 'Üç satır, üç parça. Düğüm 0 her zaman GND’dir. Aynı düğüm numarasını paylaşan uçlar birbirine bağlıdır: R1 ile D1, düğüm 2’de buluşur. Uygulamanın ürettiği gerçek dosyada düğüm adları ve model satırı daha ayrıntılıdır, ama mantık aynıdır.' },
  { h: 'Breadboard’dan PCB’ye' },
  { p: '**PCB** (baskılı devre kartı), tellerin yerini bakır **izlerin** aldığı karttır. Parçalar lehimlenir, bağlantılar yerinden çıkmaz ve her kart bir öncekinin aynısı olur. İz de bir iletkendir ve direnci vardır: uzun ve ince iz daha dirençli, kısa ve kalın iz daha az dirençlidir. Su borusu benzetmesi burada işe yarar: dar boru akışı zorlar. Benzetmenin bozulduğu yer: dar boruda su yalnız yavaşlar, dar izde ise kaybolan enerji ısıya dönüşür ve iz karttan kalkabilir.' },
  { formula: 'R_iz = ρ · L / (w · t)', where: 'ρ: bakırın özdirenci (1,72 × 10⁻⁸ Ω·m), L: iz uzunluğu, w: iz genişliği, t: bakır kalınlığı (standart kartta 35 µm).' },
  { table: { head: ['Kural', 'Neden?'], rows: [['Güç izleri kalın (1 A için ≥ 0,5 mm)', 'İz direnci ve ısınma'], ['Dekuplaj kondansatörleri pinlerin dibinde', 'Kısa akım döngüsü'], ['Geniş GND alanı (ground plane)', 'Düşük gürültü, kolay dönüş yolu'], ['Bağlantılara etiket (+, −, pin adları)', 'Montaj ve servis hatalarını önler'], ['Delik ve parça arası boşluk kurallarına uy', 'Üretilebilirlik']] } },
  { box: 'life', text: 'Bir PCB’yi tasarlayıp (KiCad ücretsizdir) birkaç dolara internetten ürettirmek mümkün; birkaç gün içinde kapına gelir.' },
  { h: 'Çözümlü örnekler' },
  { example: { title: 'Örnek 1: malzeme listesinden maliyet', q: 'Yukarıdaki tablodaki üç LED’li gösterge kartından 50 adet yapılacak. 50 adetlik alımda satıcı parça fiyatlarında %30 indirim yapıyor. Bir kartın ve 50 kartın parça maliyetini bul.', given: E.bom.map(([n, q, pr]) => `${q} × ${n}: ${fmt(pr)} TL`), steps: [`Satır tutarları: ${E.bom.map(([, q, pr]) => fmt(q * pr)).join(' + ')} TL.`, `Bir kart: ${fmt(E.unit)} TL.`, `50 kart, indirimsiz: 50 × ${fmt(E.unit)} = ${fmt(50 * E.unit)} TL.`, `%30 indirimle: ${fmt(50 * E.unit)} × 0,7 = ${fmt(E.batch)} TL, yani kart başına ${fmt(E.batch / 50)} TL.`, `En pahalı satır delikli kart (toplamın %${fmt((10 / E.unit) * 100, 0)} kadarı). Maliyeti düşürmek istersen önce en büyük satıra bakarsın.`], result: `Tek kart ${fmt(E.unit)} TL, 50 kart ${fmt(E.batch)} TL.`, verify: [E.batch, 743.75, 0.001] } },
  { example: { title: 'Örnek 2: sabit masraf adede bölününce', q: `Bir kartın parçaları ${E.vari} TL. PCB üreticisi adetten bağımsız ${E.fixed} TL kurulum ve kargo ücreti alıyor. 10 ve 100 adet için birim maliyeti bul. Birim maliyetin 30 TL’nin altına inmesi için en az kaç adet gerekir?`, given: [`değişken: ${E.vari} TL/adet`, `sabit: ${E.fixed} TL`], steps: [`10 adet: ${E.vari} + ${E.fixed} / 10 = ${fmt(E.cost(10), 0)} TL.`, `100 adet: ${E.vari} + ${E.fixed} / 100 = ${fmt(E.cost(100), 0)} TL.`, `30 TL hedefi: ${E.fixed} / adet ≤ 30 − ${E.vari} = ${30 - E.vari} TL → adet ≥ ${E.fixed} / ${30 - E.vari} = ${fmt(E.nFor30, 0)}.`], result: `10 adette ${fmt(E.cost(10), 0)} TL, 100 adette ${fmt(E.cost(100), 0)} TL. ${fmt(E.nFor30, 0)} adet ve üstünde birim maliyet 30 TL’yi geçmez.`, verify: [E.nFor30, 50, 0.001] } },
  { example: { title: 'Örnek 3: ince iz ne kadar gerilim düşürür?', q: 'Bir kartta 100 mm uzunluğunda besleme izi 1,5 A taşıyacak. Bakır kalınlığı 35 µm. İz 0,3 mm genişliğinde olursa direnci, üzerindeki gerilim düşüşü ve ısı ne olur? 1 mm olursa?', given: ['L = 100 mm', 't = 35 µm', 'I = 1,5 A', 'ρ = 1,72 × 10⁻⁸ Ω·m'], steps: [`0,3 mm iz: R = ρ · L / (w · t) = 1,72 × 10⁻⁸ × 0,1 / (0,0003 × 0,000035) = ${fmt(E.rThin, 3)} Ω.`, `Gerilim düşüşü: V = I · R = 1,5 × ${fmt(E.rThin, 3)} = ${fmt(1.5 * E.rThin)} V. 5 V’luk hatta bu, gerilimin %${fmt(((1.5 * E.rThin) / 5) * 100, 0)} kadarıdır.`, `Isı: P = I² · R = ${fmt(1.5 * 1.5 * E.rThin)} W, incecik bir bakır şeridin üzerinde.`, `1 mm iz: kesit ${fmt(1 / 0.3, 1)} kat büyür, direnç aynı oranda küçülür: ${fmt(E.rWide, 3)} Ω → düşüş ${fmt(1.5 * E.rWide)} V, ısı ${fmt(1.5 * 1.5 * E.rWide)} W.`], result: `0,3 mm izde ${fmt(1.5 * E.rThin)} V kayıp ve ${fmt(1.5 * 1.5 * E.rThin)} W ısı; 1 mm izde yalnız ${fmt(1.5 * E.rWide)} V ve ${fmt(1.5 * 1.5 * E.rWide)} W. Güç izleri bu yüzden kalın çizilir.`, verify: [E.rThin, 0.1638, 0.01] } },
  { h: 'Sık yapılan hatalar ve gerçek dünya' },
  { box: 'mistake', text: 'BOM’a yalnız elektronik parçaları yazmak. Kart, konnektör, pil yuvası, kutu, vida ve kargo da maliyettir; çoğu zaman elektronik parçalardan daha pahalıdırlar.' },
  { box: 'mistake', text: 'Dosyalara “son”, “son2”, “en son” adlarını vermek. Sürüm numarası (v1, v2) ve tarih kullan; hangi kartın hangi şemadan üretildiğini ancak böyle bilirsin.' },
  { box: 'note', title: 'Gerçek dünyayla fark', text: 'Simülatörde her kablo, uzunluğu ve kalınlığı ne olursa olsun 1 mΩ sayılır: tel boyu ve kesiti sonucu etkilemez, yani iz direncinden doğan gerilim düşüşü ve ısınma burada görünmez. Gerçek kartta bu hesabı sen yaparsın. Ayrıca simülatörde çalışan her şema üretilebilir bir kart demek değildir: gerçek PCB’de izler arası en küçük boşluk, delik çapı ve parça kılıfı gibi üretici kuralları vardır ve çizim bunlara uymak zorundadır.' },
  { recap: ['BOM her parçanın adını, tam değerini, adedini ve fiyatını içerir; sipariş ve maliyetin kaynağıdır.', 'Birim maliyet = değişken maliyet + sabit maliyet / adet: adet arttıkça düşer.', 'SVG ve PDF insanlar için, SPICE devre listesi simülatörler içindir.', 'SPICE’ta her satır bir parça, numaralar düğümlerdir; düğüm 0 GND’dir.', 'İz direnci uzunlukla artar, genişlik ve bakır kalınlığıyla azalır: güç izleri kalın çizilir.', 'Projeye ad ve sürüm numarası ver; belgelenmemiş devre yeniden üretilemez.'] },
  { check: [{ q: 'BOM satırı olarak “1 adet kondansatör” neden yetersizdir?', a: 'Değeri, gerilim sınırı ve tipi belli değil; bununla sipariş verilemez. “100 nF, 50 V, seramik” gibi tam özellik gerekir.' }, { q: 'Değişken maliyet 12 TL, sabit maliyet 300 TL. 30 adette birim maliyet nedir?', a: '12 + 300 / 30 = 22 TL.' }, { q: 'SPICE listesinde “R3 4 0 1k” satırı ne anlatır?', a: 'R3 adlı 1 kΩ’luk direnç düğüm 4 ile düğüm 0 (GND) arasına bağlıdır.' }, { q: 'Bir izin genişliğini iki katına çıkarırsan direnci nasıl değişir?', a: 'Yarıya iner. Direnç kesit alanıyla ters orantılıdır ve genişlik iki katına çıkınca kesit de iki katına çıkar.' }, { q: 'Breadboard prototipi neden kalıcı ürün olarak kullanılmaz?', a: 'Bağlantılar sıkıştırmayla tutulur; titreşimde ve zamanla gevşer, kablolar yerinden çıkar. PCB’de bağlantılar lehimlidir ve her kart aynıdır.' }] },
];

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
    theory: T1,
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
    theory: T2,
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
    theory: T3,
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
    theory: T4,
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
    theory: T5,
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
