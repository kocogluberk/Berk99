// Soru Bankası — Seviye 10: Güç elektroniği
// Pil ve şarj, doğrusal regülatör ile buck, MOSFET ile yük sürme, H-köprü, koruma.
// Bütün sayılar aşağıdaki sabitlerden hesaplanır; metinler şablonla bu değerleri kullanır.
import { plot, sketch, sym } from '../lessons/kit.js';

const fmt = (x, d = 2) => x.toFixed(d).replace('.', ',');
const pct = (x, d = 0) => `%${fmt(x * 100, d)}`;

// ---------------------------------------------------------------- 10.1 pil ve şarj
const PIL = (() => {
  const h2 = (3000 * 0.8) / 250;
  const whLi = 3.7 * 2.6;
  const whAA = 3 * 1.5 * 2.0;
  const iChg = 1200 / 2400; // TP4056: I ≈ 1200 V / Rprog
  const tIdeal = 2.5 / iChg;
  const tReal = tIdeal * 1.25;
  const cRate = iChg / 2.5;
  const pChip1 = (5 - 3.5) * 1;
  const pChip05 = (5 - 3.5) * 0.5;
  const effChg = 3.5 / 5;
  const rProg = 1200 / 0.25;
  const i47 = 1200 / 4700;
  const use = 15 * 24;
  const harvest = 150 * 3;
  const harvestW = 150 * 1.5;
  const autonomy = (2000 * 0.8) / use;
  const need = (120 * 24) / 0.8;
  const life2 = (6000 * 0.8) / 120;
  const chg2 = 6000 / 1000 / 1;
  return { h2, whLi, whAA, iChg, tIdeal, tReal, cRate, pChip1, pChip05, effChg, rProg, i47, use, harvest, harvestW, autonomy, need, life2, chg2 };
})();

// ---------------------------------------------------------------- 10.2 regülatör
const REG = (() => {
  const p2 = (12 - 5) * 0.4;
  const eff2 = 5 / 12;
  const pout3 = 5 * 0.4;
  const pin3 = pout3 / 0.85;
  const iin3 = pin3 / 12;
  const p4 = (9 - 5) * 0.5;
  const tj4 = 25 + p4 * 65;
  const pmax5 = (125 - 30) / 65;
  const imax5 = pmax5 / (12 - 5);
  const iLdo = 300 + 5;
  const hLdo = (2200 * 0.8) / iLdo;
  const iBuck = ((3.3 * 0.3) / (0.88 * 7.4)) * 1000 + 5;
  const hBuck = (2200 * 0.8) / iBuck;
  const pin24 = 1.25 / 0.85;
  const iin24 = pin24 / 24;
  const pLin24 = (24 - 5) * 0.25;
  const etaSleep = (5 * 0.1) / (9 * (0.1 + 5));
  const d12 = 5 / 12;
  const d24 = 5 / 24;
  const iin24b = (5 * 1) / (0.85 * 24);
  return { p2, eff2, pout3, pin3, iin3, p4, tj4, pmax5, imax5, iLdo, hLdo, iBuck, hBuck, pin24, iin24, pLin24, etaSleep, d12, d24, iin24b };
})();

// ---------------------------------------------------------------- 10.3 MOSFET
const MOS = (() => {
  const p2 = 2 * 2 * 0.025;
  const vds2 = 2 * 0.025;
  const vg3 = (3.3 * 10000) / (10000 + 220);
  const ipd3 = (3.3 / 10220) * 1000;
  const ipk3 = (3.3 / 220) * 1000;
  const p5 = 6 * 6 * 0.025;
  const tj5 = 25 + p5 * 62;
  const pmax6 = (125 - 40) / 62;
  const imax6 = Math.sqrt(pmax6 / 0.025);
  const r7 = 1.8 / 2;
  const p7 = 1.8 * 2;
  const pBjt = 0.2 * 5;
  const ibBjt = 5 / 10;
  const vdsM = 5 * 0.025;
  const pM = 5 * 5 * 0.025;
  const pStrip = 1.5 * 1.5 * 0.025;
  return { p2, vds2, vg3, ipd3, ipk3, p5, tj5, pmax6, imax6, r7, p7, pBjt, ibBjt, vdsM, pM, pStrip };
})();

// ---------------------------------------------------------------- 10.4 H-köprü
const HK = (() => {
  const d128 = 128 / 255;
  const v128 = 12 * d128;
  const n9 = Math.round((9 / 12) * 255);
  const v9 = (n9 / 255) * 12;
  const v200 = (12 - 2) * (200 / 255);
  const pL298 = 2 * 1 * 2;
  const pTB = 0.5 * 1 * 2;
  const rTot = 15 + 2 * 1.6;
  const iSim = 12 / rTot;
  const vmSim = iSim * 15;
  const pSim = iSim * iSim * 3.2;
  const effSim = vmSim / 12;
  const T = 1000 / 980;
  const ton = T * (200 / 255);
  return { d128, v128, n9, v9, v200, pL298, pTB, rTot, iSim, vmSim, pSim, effSim, T, ton };
})();

// ---------------------------------------------------------------- 10.5 koruma
const KOR = (() => {
  const iN = 0.9;
  const lo = iN * 1.5;
  const hi = iN * 2;
  const STD = [0.5, 1, 1.25, 1.6, 2, 2.5];
  const fuse = STD.find((f) => f >= lo && f <= hi);
  const ratio = 20 / fuse;
  const pD3 = 0.7 * 0.3;
  const pSi = 0.7 * 1.5;
  const pSch = 0.35 * 1.5;
  const vP = 1.5 * 0.04;
  const pP = 1.5 * 1.5 * 0.04;
  const rSc = 0.5 + 0.05 + 0.01 + 4 * 0.001;
  const iSc = (9 - 1) / rSc;
  const pBat = iSc * iSc * 0.5;
  const iSh = 0.23 / 0.1;
  const pSh = 0.23 * iSh;
  const pF05 = 0.5 * 0.5 * 0.05;
  const pF5 = 5 * 5 * 0.05;
  return { iN, lo, hi, fuse, ratio, pD3, pSi, pSch, vP, pP, rSc, iSc, pBat, iSh, pSh, pF05, pF5 };
})();

// ---------------------------------------------------------------- şekiller
const FIG_CCCV = plot({
  series: [
    { fn: (t) => (t < 60 ? 1 : Math.exp(-(t - 60) / 25)), label: 'akım (A, ayar 1 A)' },
    { fn: (t) => (t < 60 ? 3.2 + t / 60 : 4.2) / 4.2, label: 'pil gerilimi (÷ 4,2 V)', dash: true },
  ],
  x0: 0,
  x1: 150,
  y0: 0,
  y1: 1.1,
  xlabel: 'Süre (dk)',
  ylabel: 'oran',
  vlines: [{ x: 60, label: 'CC → CV' }],
});

const FIG_EFF = plot({
  series: [{ fn: (v) => (5 / v) * 100, label: 'doğrusal: 5 / V_giriş' }, { fn: () => 85, label: 'buck (~%85)', dash: true }],
  x0: 7,
  x1: 24,
  y0: 0,
  y1: 100,
  xlabel: 'Giriş gerilimi (V), çıkış 5 V',
  ylabel: 'Verim (%)',
});

const FIG_HB = sketch(
  `${sym.wire([[80, 20], [300, 20]])}${sym.wire([[80, 140], [300, 140]])}${sym.text(190, 14, '+V')}${sym.box(80, 50, 40, 26, 'S1')}${sym.box(300, 50, 40, 26, 'S2')}${sym.box(80, 110, 40, 26, 'S3')}${sym.box(300, 110, 40, 26, 'S4')}${sym.wire([[80, 63], [80, 97]])}${sym.wire([[300, 63], [300, 97]])}${sym.box(190, 80, 60, 30, 'M')}${sym.wire([[80, 80], [160, 80]])}${sym.wire([[220, 80], [300, 80]])}${sym.ground(190, 140)}`,
  380,
  165,
);

const FIG_LOWSIDE = sketch(
  `${sym.text(200, 14, '+12 V')}${sym.wire([[200, 18], [200, 38]])}${sym.box(200, 55, 60, 32, 'YÜK')}${sym.wire([[200, 71], [200, 95]])}${sym.box(200, 112, 50, 32, 'D–S')}${sym.ground(200, 128)}${sym.wire([[70, 112], [175, 112]])}${sym.resistor(110, 112, '220 Ω')}${sym.text(48, 116, 'pin')}${sym.text(300, 116, 'gate–GND: 10 kΩ')}`,
  380,
  150,
);

export default {
  level: 10,
  lessons: [
    // ============================================================ 10.1
    {
      id: 'l10-pil',
      intro: [
        { h: 'Kapasite, enerji ve çalışma süresi' },
        { p: 'Bir pilin **kapasitesi** mAh (miliamper-saat) ile verilir: 2000 mAh’lik bir pil kabaca 200 mA’i 10 saat, 1 A’i 2 saat verebilir. Pil hiçbir zaman sıfıra kadar kullanılmaz ve yüksek akımda kapasitesi düşer; bu yüzden hesapta kapasitenin **%80**’i kullanılabilir kabul edilir. Farklı gerilimdeki pilleri karşılaştırırken mAh yetmez; **enerji** (Wh) karşılaştırılır.' },
        { formula: 't (saat) ≈ kapasite (mAh) × 0,8 / I (mA)      E (Wh) = V × kapasite (Ah)', where: 't: çalışma süresi, I: ortalama akım, V: nominal gerilim. 3,7 V, 2000 mAh = 7,4 Wh.' },
        { p: 'Li-ion hücre doluyken **4,2 V**’tur, boşalma boyunca uzun süre 3,6–3,9 V arasında kalır; **3,7 V** bu eğrinin ortalaması, yani **nominal** gerilimdir. Seri bağlamada gerilimler, paralel bağlamada (aynı gerilimli hücrelerde) mAh toplanır.' },
        { h: 'Li-ion şarjı: CC → CV' },
        { p: 'Boş pile doğrudan 4,2 V bağlanırsa aradaki fark küçük iç dirençten çok büyük akım geçirir. Bu yüzden şarj iki evrelidir: **sabit akım (CC)** evresinde akım ayarlanan değerde tutulur ve gerilim yavaşça yükselir; 4,2 V’a ulaşınca **sabit gerilim (CV)** evresi başlar, gerilim sabit kalır ve akım kendiliğinden azalır. Akım ayarın yaklaşık onda birine inince şarj biter.' },
        { fig: FIG_CCCV, caption: 'Önce sabit akım, sonra sabit gerilim. CV evresi yüzünden gerçek şarj süresi kaba hesaptan (kapasite / akım) yaklaşık %25 uzundur.' },
        { list: ['**TP4056**: 5 V USB girişli, 4,2 V bitiş gerilimli tek hücre şarj çipi. Şarj akımını **Rprog** seçer (datasheet formülü I ≈ 1200 V / Rprog: 1,2 kΩ → 1 A, 2,4 kΩ → 0,5 A; tabloda 10 kΩ → 130 mA).', '**C oranı**: 1C, pili 1 saatte dolduracak akımdır. 0,5C–1C şarj pile uygundur; daha düşük akım ömrü uzatır.', 'TP4056 **doğrusal** çalışır: çipteki ısı (V_giriş − V_pil) × I’dır. Boş pil ve yüksek akım en sıcak durumdur.', 'Korumalı modüller (DW01 + MOSFET) pili aşırı boşalmaya (yaklaşık 2,4–2,5 V), aşırı akıma ve kısa devreye karşı korur.'] },
        { table: { head: ['Rprog', 'Şarj akımı', '2000 mAh için C oranı'], rows: [['1,2 kΩ', '1 A', '0,5C'], ['2,4 kΩ', '0,5 A', '0,25C'], ['10 kΩ', '~130 mA', '~0,065C']] } },
        { box: 'mistake', text: '3,7 V’u “dolu pil gerilimi” sanmak (dolu hücre 4,2 V’tur) ve yalnız mAh’ye bakarak farklı gerilimli pilleri karşılaştırmak. Enerji için V × Ah hesapla.' },
        { box: 'warn', text: 'Li-ion hücreyi 4,2 V’un üstüne şarj etmek, kısa devre etmek ya da delmek yangına yol açabilir. Korumasız hücre kullanma; şişmiş pili hemen devreden çıkar.' },
      ],
      questions: [
        {
          kind: 'kavram',
          diff: 1,
          q: 'Bir Li-ion hücrenin etiketinde “3,7 V, 2000 mAh” yazıyor. Bu iki sayı tam olarak neyi anlatır? Hücre doluyken voltmetre kaç volt gösterir?',
          hint: 'Nominal gerilim ile dolu gerilimini ayır; mAh bir akım × süre çarpımıdır.',
          solution: [
            '**2000 mAh** kapasitedir: akım × süre. Pil kabaca 200 mA’i 10 saat ya da 1 A’i 2 saat verebilir (gerçekte %80’i kullanılabilir kabul edilir).',
            '**3,7 V** nominal gerilimdir: boşalma eğrisinin ortalaması. Hücre doluyken 4,2 V, boşalırken uzun süre 3,6–3,9 V arasında, sona doğru hızla düşer.',
            'İkisinin çarpımı enerjiyi verir: 3,7 × 2 = 7,4 Wh.',
            'Değerlendirmede beklenen noktalar: mAh = yük (akım × süre); 3,7 V ortalama, 4,2 V dolu; enerji V × Ah.',
          ],
          answer: 'mAh kapasite (akım × süre), 3,7 V nominal (ortalama) gerilim; dolu hücre yaklaşık 4,2 V gösterir. Enerji 7,4 Wh.',
        },
        {
          kind: 'hesap',
          diff: 1,
          q: '3000 mAh’lik bir 18650 hücre ortalama 250 mA çeken bir devreyi besliyor. Kapasitenin %80’i kullanılabilir kabul edilirse devre kaç saat çalışır?',
          given: ['kapasite = 3000 mAh', 'I = 250 mA', 'kullanılabilir oran = 0,8'],
          hint: 't = kapasite × 0,8 / I',
          solution: [
            `Kullanılabilir kapasite: 3000 × 0,8 = ${fmt(3000 * 0.8, 0)} mAh.`,
            `Süre: ${fmt(3000 * 0.8, 0)} / 250 = ${fmt(PIL.h2, 1)} saat.`,
            'Birim kontrolü: mAh / mA = saat.',
          ],
          answer: `Yaklaşık ${fmt(PIL.h2, 1)} saat`,
          verify: [[PIL.h2, 9.6, 0.001]],
        },
        {
          kind: 'hesap',
          diff: 1,
          q: 'Hangisi daha çok enerji depolar: 3,7 V, 2600 mAh’lik tek bir Li-ion hücre mi, yoksa seri bağlı üç adet 1,5 V, 2000 mAh’lik AA pil mi?',
          given: ['Li-ion: 3,7 V, 2600 mAh', 'AA: 3 × 1,5 V seri, her biri 2000 mAh'],
          hint: 'Seri bağlamada gerilimler toplanır, mAh aynı kalır. Enerji = V × Ah.',
          solution: [
            `Li-ion: E = 3,7 × 2,6 = ${fmt(PIL.whLi, 2)} Wh.`,
            'AA paket: seri bağlantıda gerilim 3 × 1,5 = 4,5 V, kapasite 2000 mAh kalır.',
            `AA paket enerjisi: 4,5 × 2,0 = ${fmt(PIL.whAA, 2)} Wh.`,
            `Fark küçük: Li-ion ${fmt(PIL.whLi - PIL.whAA, 2)} Wh fazla. Üstelik Li-ion çok daha hafif ve şarj edilebilir.`,
          ],
          answer: `Li-ion ${fmt(PIL.whLi, 2)} Wh, AA paket ${fmt(PIL.whAA, 1)} Wh: Li-ion biraz daha fazla.`,
          verify: [[PIL.whLi, 9.62, 0.001], [PIL.whAA, 9, 0.001]],
        },
        {
          kind: 'hesap',
          diff: 2,
          q: 'TP4056 modülünde Rprog = 2,4 kΩ. 2500 mAh’lik boş bir hücre kabaca kaç saatte dolar? CV evresi için %25 ek süre al. Şarj kaç C’de yapılıyor?',
          given: ['Rprog = 2,4 kΩ', 'I ≈ 1200 V / Rprog', 'kapasite = 2500 mAh', 'CV payı %25'],
          hint: 'Önce şarj akımını bul, sonra kapasite / akım.',
          solution: [
            `Şarj akımı: I = 1200 / 2400 = ${fmt(PIL.iChg, 1)} A.`,
            `Kayıpsız süre: 2,5 Ah / ${fmt(PIL.iChg, 1)} A = ${fmt(PIL.tIdeal, 1)} saat.`,
            `CV payı: ${fmt(PIL.tIdeal, 1)} × 1,25 = ${fmt(PIL.tReal, 2)} saat.`,
            `C oranı: ${fmt(PIL.iChg, 1)} / 2,5 = ${fmt(PIL.cRate, 1)}C: yavaş ve pile nazik bir şarj.`,
          ],
          answer: `Yaklaşık ${fmt(PIL.tReal, 2)} saat; ${fmt(PIL.cRate, 1)}C`,
          verify: [[PIL.tReal, 6.25, 0.001], [PIL.cRate, 0.2, 0.001]],
        },
        {
          kind: 'kavram',
          diff: 2,
          q: 'Li-ion hücre neden doğrudan 4,2 V’luk bir kaynağa bağlanarak şarj edilmez? CC ve CV evrelerini, CV evresinde akımın neden kendiliğinden azaldığını açıkla.',
          hint: 'Hücreyi “iç gerilim + küçük iç direnç” diye düşün.',
          solution: [
            'Hücre, iç gerilimi (boşken ~3,2 V) ile seri küçük bir iç dirençten (onlarca mΩ) oluşur. 4,2 V doğrudan bağlanırsa akım (4,2 − 3,2) / 0,08 ≈ 12 A gibi çok büyük bir değer olur: hücre ısınır, zarar görür.',
            '**CC evresi**: şarj devresi akımı ayarlanan değerde (ör. 1 A) tutar; hücrenin gerilimi yavaşça yükselir.',
            '**CV evresi**: uç gerilimi 4,2 V’a ulaşınca sabit tutulur. Hücrenin iç gerilimi yükseldikçe 4,2 V ile arasındaki fark küçülür; iç dirençten geçen akım bu farkla orantılı olduğu için kendiliğinden azalır.',
            'Akım ayarın yaklaşık onda birine indiğinde şarj biter. 4,2 V hiçbir zaman aşılmaz.',
            'Beklenen ana noktalar: iç direnç → aşırı akım; CC akımı sınırlar; CV gerilimi sınırlar; akımın azalma nedeni fark geriliminin küçülmesi.',
          ],
          answer: 'Doğrudan bağlantıda iç direnç yüzünden akım sınırsız büyür. CC akımı, CV gerilimi sınırlar; CV’de iç gerilim yükseldikçe fark ve dolayısıyla akım azalır.',
        },
        {
          kind: 'hesap',
          diff: 2,
          q: 'TP4056 5 V’tan besleniyor, pilin uçları 3,5 V ve şarj akımı 1 A. Çipte kaç W ısı oluşur, şarj devresinin verimi yüzde kaçtır? Akım 0,5 A’e indirilirse ısı ne olur?',
          given: ['V_giriş = 5 V', 'V_pil = 3,5 V', 'I = 1 A, sonra 0,5 A'],
          hint: 'Doğrusal çipte ısı = (V_giriş − V_pil) × I.',
          solution: [
            `1 A’de ısı: (5 − 3,5) × 1 = ${fmt(PIL.pChip1, 2)} W.`,
            `Verim: pile giden güç / girişten çekilen güç = (3,5 × 1) / (5 × 1) = ${pct(PIL.effChg)}.`,
            `0,5 A’de: (5 − 3,5) × 0,5 = ${fmt(PIL.pChip05, 2)} W. Isı akımla orantılı olarak yarıya iner.`,
            'Yorum: küçük bir SOP-8 kılıf için 1,5 W çok sıcaktır; çip kendini korumak için akımı kısabilir (ısıl sınırlama). Boş pille yüksek akım en sıcak durumdur.',
          ],
          answer: `1 A’de ${fmt(PIL.pChip1, 2)} W (verim ${pct(PIL.effChg)}); 0,5 A’de ${fmt(PIL.pChip05, 2)} W`,
          verify: [[PIL.pChip1, 1.5, 0.001], [PIL.pChip05, 0.75, 0.001]],
        },
        {
          kind: 'yorum',
          diff: 2,
          q: 'Şarj sırasında ampermetrede önce uzun süre 1,0 A okudun; pil gerilimi 4,2 V’a geldikten sonra akım dakikalar içinde 0,4 A, 0,2 A, en sonda 0,1 A’e indi ve modülün LED’i mavi oldu. Bu ölçümleri yorumla.',
          hint: 'Hangi evrede akım sabit, hangisinde gerilim sabit?',
          solution: [
            '1,0 A’lik sabit okuma **CC evresidir**: TP4056 akımı Rprog ayarında tutuyor, pil gerilimi yükseliyor.',
            'Gerilim 4,2 V’a ulaşınca **CV evresi** başladı: gerilim sabit, akım hücre doldukça azalıyor (0,4 → 0,2 → 0,1 A).',
            'Akım ayarın onda birine (1 A / 10 = 0,1 A) inince çip şarjı bitirdi; mavi LED “şarj tamam” göstergesidir.',
            'Sonuç: şarj normal. CV evresi, “kapasite / akım” ile bulunan süreye yaklaşık %20–30 ekler.',
          ],
          answer: 'CC evresi (1 A sabit) → 4,2 V’ta CV evresi (akım azalıyor) → akım 0,1 A’e inince şarj bitti. Normal bir Li-ion şarjı.',
        },
        {
          kind: 'hesap',
          diff: 2,
          q: 'TP4056 ile şarj akımını yaklaşık 0,25 A yapmak istiyorsun. Gereken Rprog kaç kΩ? E12 serisindeki en yakın değeri seçip gerçek akımı yeniden hesapla.',
          given: ['I ≈ 1200 V / Rprog', 'hedef I = 0,25 A', 'E12: 3,9 kΩ; 4,7 kΩ; 5,6 kΩ …'],
          hint: 'Formülü Rprog için çöz.',
          solution: [
            `Rprog = 1200 / 0,25 = ${fmt(PIL.rProg, 0)} Ω = ${fmt(PIL.rProg / 1000, 1)} kΩ.`,
            'E12’de en yakın değer 4,7 kΩ (5,6 kΩ daha uzak).',
            `Gerçek akım: 1200 / 4700 = ${fmt(PIL.i47, 3)} A ≈ ${fmt(PIL.i47 * 1000, 0)} mA.`,
            `Hedeften sapma ${pct(PIL.i47 / 0.25 - 1, 1)}: kabul edilebilir. Akımın 0,25 A’i hiç aşmaması istenseydi 5,6 kΩ (≈ ${fmt((1200 / 5600) * 1000, 0)} mA) seçilirdi.`,
          ],
          answer: `${fmt(PIL.rProg / 1000, 1)} kΩ gerekir; 4,7 kΩ ile ≈ ${fmt(PIL.i47 * 1000, 0)} mA`,
          verify: [[PIL.i47 * 1000, 255.3, 0.01], [PIL.rProg, 4800, 0.001]],
        },
        {
          kind: 'hesap',
          diff: 3,
          q: 'Bahçedeki bir sensör 3,7 V, 2000 mAh’lik pilden ortalama 15 mA çekiyor. Güneş paneli tam güneşte pile 150 mA veriyor. Yazın günde 3, kışın 1,5 saat eşdeğer tam güneş var. Yaz ve kış bütçesini çıkar; hiç güneş olmazsa pil kaç gün dayanır?',
          given: ['I_yük = 15 mA (sürekli)', 'I_panel = 150 mA', 'yaz: 3 saat, kış: 1,5 saat', 'kapasite 2000 mAh, %80 kullanılabilir'],
          hint: 'Günlük tüketim = akım × 24 saat; günlük üretim = panel akımı × güneş saati.',
          solution: [
            `Günlük tüketim: 15 × 24 = ${PIL.use} mAh.`,
            `Yaz üretimi: 150 × 3 = ${PIL.harvest} mAh → fark +${PIL.harvest - PIL.use} mAh: pil dolar.`,
            `Kış üretimi: 150 × 1,5 = ${fmt(PIL.harvestW, 0)} mAh → fark ${fmt(PIL.harvestW - PIL.use, 0)} mAh: bütçe eksiye döner, pil her gün biraz boşalır.`,
            `Güneşsiz dayanma: 2000 × 0,8 / ${PIL.use} = ${fmt(PIL.autonomy, 2)} gün.`,
            'Kış için çözüm: tüketimi düşürmek (uyku modu), daha büyük panel ya da pil. Panel diyotla bağlanıyorsa şarjı 4,2 V’ta kesen bir denetleyici de şarttır.',
          ],
          answer: `Yaz +${PIL.harvest - PIL.use} mAh/gün, kış ${fmt(PIL.harvestW - PIL.use, 0)} mAh/gün; güneşsiz ≈ ${fmt(PIL.autonomy, 1)} gün`,
          verify: [[PIL.autonomy, 4.444, 0.001], [PIL.harvest - PIL.use, 90, 0.001]],
        },
        {
          kind: 'tasarim',
          diff: 3,
          q: 'Ortalama 120 mA çeken bir ESP32 kaydedici en az 24 saat pille çalışmalı ve USB’den TP4056 ile şarj edilmeli. Elinde 3,7 V, 3000 mAh’lik 18650 hücreler var. Kaç hücre, nasıl bağlanmalı, şarj akımı ne seçilmeli ve hangi koruma gerekir? Tasarla ve gerekçelendir.',
          given: ['I_ort = 120 mA', 'süre ≥ 24 saat', 'hücre: 3,7 V, 3000 mAh', '%80 kullanılabilir'],
          hint: 'Önce gereken kapasiteyi bul; tek hücreli şarj çipi olduğu için hücreleri nasıl bağlarsın?',
          solution: [
            `Gereken kapasite: 120 mA × 24 saat / 0,8 = ${fmt(PIL.need, 0)} mAh. Tek hücre (3000 mAh) yetmez.`,
            'TP4056 **tek hücre** (4,2 V) şarj eder; bu yüzden iki hücre **paralel** bağlanır: gerilim 3,7 V kalır, kapasite 6000 mAh olur. Paralel bağlanacak hücreler aynı model ve aynı gerilimde olmalı.',
            `Ömür: 6000 × 0,8 / 120 = ${fmt(PIL.life2, 0)} saat ≥ 24 saat; %${fmt((PIL.life2 / 24 - 1) * 100, 0)} pay var.`,
            `Şarj akımı: 1 A (Rprog 1,2 kΩ) → hücre başına 0,5 A, yani yaklaşık ${fmt(0.5 / 3, 2)}C: nazik. Süre ≈ ${fmt(PIL.chg2, 0)} saat, CV payıyla ≈ ${fmt(PIL.chg2 * 1.25, 1)} saat.`,
            'Koruma: DW01 + çift MOSFET’li (korumalı) modül; aşırı boşalma (~2,5 V), aşırı akım ve kısa devre kesilir. Yük modülün OUT uçlarına bağlanır. ESP32 3,3 V istediği için düşük düşümlü bir regülatör (LDO) ya da buck eklenir.',
            'Değerlendirme: kapasite hesabı, tek hücreli şarj → paralel bağlama, ömür kontrolü, makul C oranı, koruma ve 3,3 V besleme.',
          ],
          answer: `İki hücre paralel (6000 mAh) → ≈ ${fmt(PIL.life2, 0)} saat; TP4056 1 A, korumalı modül, 3,3 V için regülatör.`,
          verify: [[PIL.need, 3600, 0.001], [PIL.life2, 40, 0.001]],
        },
        {
          kind: 'yorum',
          diff: 3,
          q: 'Arkadaşın TP4056 modülünü 9 V’luk bir adaptörle beslemek ve yükü doğrudan pilin uçlarına (B+/B−) bağlamak istiyor. İki fikri de değerlendir; neler ters gidebilir?',
          hint: 'Çipin giriş sınırını ve doğrusal çalışmayı düşün; korumanın nerede olduğunu hatırla.',
          solution: [
            '**9 V giriş**: TP4056’nın datasheet’teki çalışma aralığı 4–8 V, mutlak en büyük değeri 8 V’tur; 9 V sınırı aşar, çip bozulabilir.',
            'Ayrıca çip doğrusal çalışır: ısı (V_giriş − V_pil) × I. 3,5 V’taki pil ve 1 A ile 5 V girişte 1,5 W olan ısı 9 V’ta (9 − 3,5) × 1 = 5,5 W olur; küçük kılıf bunu taşıyamaz.',
            '**Yük B+/B−’de**: korumalı modüllerde koruma devresi (DW01) pil ile OUT uçları arasındadır. Yük doğrudan pile bağlanırsa aşırı boşalma ve kısa devre koruması devre dışı kalır; pil 2,5 V altına inebilir.',
            'Doğrusu: 5 V USB girişi ve yükü OUT+/OUT− uçlarına bağlamak.',
          ],
          answer: '9 V çipin 8 V sınırını aşar ve ısıyı kat kat artırır; yük B+/B−’ye bağlanırsa koruma devresi atlanır. 5 V giriş ve OUT uçları kullanılmalı.',
        },
      ],
    },

    // ============================================================ 10.2
    {
      id: 'l10-regulator',
      intro: [
        { h: 'Gerilimi düşürmenin iki yolu' },
        { p: '**Doğrusal regülatör** (7805, AMS1117) giriş ile çıkış arasına ayarlı bir direnç gibi davranan bir transistör koyar. Yükle seri olduğu için **giriş akımı ≈ çıkış akımı**dır (artı regülatörün kendi tüketimi I_q); aradaki gerilim farkı × akım kadar güç **ısıya** dönüşür. Verim, akım sadeleşince gerilimlerin oranına iner.' },
        { formula: 'P_ısı = (V_giriş − V_çıkış) × I      η ≈ V_çıkış / V_giriş', where: '12 V → 5 V, 0,25 A: 1,75 W ısı, η ≈ %42. Giriş en az düşme gerilimi (dropout) kadar yüksek olmalı: 7805 için ~2 V, LDO (AMS1117) için ~1,1 V.' },
        { p: '**Buck (anahtarlamalı düşürücü)**, bir transistörü saniyede yüz binlerce kez açıp kapar (LM2596: 150 kHz); bobin ve kondansatör darbeleri düzgün DC’ye çevirir. Enerji ısıya değil çıkışa aktarılır; verim tipik %75–95’tir. Giriş gücü ≈ çıkış gücü / verim olduğundan, yüksek giriş geriliminde **giriş akımı çıkış akımından küçüktür**. İdeal doluluk oranı D ≈ V_çıkış / V_giriş’tir.' },
        { formula: 'P_giriş = P_çıkış / η      I_giriş = V_çıkış · I_çıkış / (η · V_giriş)' },
        { fig: FIG_EFF, caption: 'Doğrusal regülatörün verimi giriş geriliminin artmasıyla düşer; buck geniş bir aralıkta yüksek kalır.' },
        { h: 'Isı ve sıcaklık' },
        { formula: 'T_çip = T_ortam + P_ısı × R_θJA', where: 'R_θJA: ısıl direnç (°C/W). Soğutucusuz TO-220 7805 için ~65 °C/W; çipin içi 125 °C’ı aşmamalı.' },
        { table: { head: ['Özellik', 'Doğrusal (7805/LDO)', 'Buck (LM2596)'], rows: [['Verim (12 → 5 V)', '~%42', '~%80–90'], ['Isı', 'Yüksek', 'Düşük'], ['Çıkış gürültüsü', 'Çok temiz', 'Anahtarlama dalgalanması'], ['Parça sayısı', 'Tek parça + 2 kondansatör', 'Bobin, diyot, kondansatör'], ['Uygun olduğu yer', 'Küçük akım, küçük fark, hassas analog', 'Pil, büyük fark ya da büyük akım']] } },
        { box: 'mistake', text: 'Isıyı çıkış gerilimiyle hesaplamak: ısı **farktan** doğar. 7805’e 6 V verip 5 V beklemek de hatadır; düşme gerilimi yüzünden çıkış ~4 V’a iner.' },
        { box: 'tip', text: 'Pilli cihazlarda regülatörün kendi tüketimine (I_q) de bak: uyuyan bir devrede birkaç mA’lik I_q pilin asıl tüketicisi olabilir.' },
      ],
      questions: [
        {
          kind: 'kavram',
          diff: 1,
          q: 'Doğrusal regülatörde giriş akımı neden çıkış akımına (neredeyse) eşittir ve aradaki gerilim farkı nereye gider? Su vanası benzetmesiyle açıkla.',
          solution: [
            'Doğrusal regülatör yükle **seri** bağlıdır: giriş ile çıkış arasında ayarlı bir direnç gibi davranan bir transistör vardır. Seri elemanlardan aynı akım geçer; fark yalnız regülatörün kendi birkaç mA’lik tüketimidir (I_q).',
            'Girişten V_giriş × I güç gelir, yüke V_çıkış × I gider; aradaki (V_giriş − V_çıkış) × I regülatörün üzerinde **ısıya** dönüşür.',
            'Benzetme: kısılmış bir vana. Vanadan geçen su miktarı (akım) aynı kalır, basınç farkı (gerilim farkı) sürtünmeyle ısıya gider. Vana tamamen açıkken bile biraz basınç farkı ister: düşme gerilimi.',
          ],
          answer: 'Seri eleman olduğu için akım aynıdır (artı I_q); gerilim farkı × akım ısıya dönüşür.',
        },
        {
          kind: 'hesap',
          diff: 1,
          q: '7805, 12 V girişten 5 V’ta 0,4 A çeken bir yükü besliyor. Regülatörde kaç W ısı oluşur ve verim yüzde kaçtır?',
          given: ['V_giriş = 12 V', 'V_çıkış = 5 V', 'I = 0,4 A'],
          hint: 'P_ısı = (V_giriş − V_çıkış) × I',
          solution: [
            `Isı: (12 − 5) × 0,4 = ${fmt(REG.p2, 1)} W.`,
            `Kontrol (güç farkı): girişten 12 × 0,4 = ${fmt(12 * 0.4, 1)} W, yüke 5 × 0,4 = ${fmt(5 * 0.4, 1)} W; fark ${fmt(12 * 0.4 - 5 * 0.4, 1)} W.`,
            `Verim: 5 / 12 = ${pct(REG.eff2, 1)}.`,
            'Yorum: soğutucusuz 7805 için 2,8 W çok fazla; soğutucu ya da buck gerekir.',
          ],
          answer: `${fmt(REG.p2, 1)} W ısı, verim ≈ ${pct(REG.eff2)}`,
          verify: [[REG.p2, 12 * 0.4 - 5 * 0.4, 0.001], [REG.eff2 * 100, 41.67, 0.001]],
        },
        {
          kind: 'hesap',
          diff: 1,
          q: 'Aynı yük (5 V, 0,4 A) bu kez %85 verimli bir buck ile 12 V’tan besleniyor. Buck’ın giriş akımı ve kaybı ne olur?',
          given: ['V_giriş = 12 V', 'V_çıkış = 5 V, I_çıkış = 0,4 A', 'η = 0,85'],
          hint: 'Önce çıkış gücü, sonra giriş gücü = çıkış / η.',
          solution: [
            `Çıkış gücü: 5 × 0,4 = ${fmt(REG.pout3, 1)} W.`,
            `Giriş gücü: ${fmt(REG.pout3, 1)} / 0,85 = ${fmt(REG.pin3, 3)} W.`,
            `Giriş akımı: ${fmt(REG.pin3, 3)} / 12 = ${fmt(REG.iin3, 3)} A, çıkış akımının yarısından az.`,
            `Kayıp: ${fmt(REG.pin3, 3)} − ${fmt(REG.pout3, 1)} = ${fmt(REG.pin3 - REG.pout3, 3)} W (7805’te ${fmt(REG.p2, 1)} W idi).`,
          ],
          answer: `I_giriş ≈ ${fmt(REG.iin3, 3)} A, kayıp ≈ ${fmt(REG.pin3 - REG.pout3, 2)} W`,
          verify: [[REG.iin3, 0.1961, 0.01]],
        },
        {
          kind: 'hesap',
          diff: 2,
          q: '9 V adaptörden 7805 ile 5 V’ta 0,5 A çekiliyor. Soğutucusuz 7805’in R_θJA değeri 65 °C/W, ortam 25 °C. Çip sıcaklığı kaç °C olur? Bu tasarım güvenli mi?',
          given: ['V_giriş = 9 V, V_çıkış = 5 V', 'I = 0,5 A', 'R_θJA = 65 °C/W', 'T_ortam = 25 °C', 'sınır 125 °C'],
          hint: 'T_çip = T_ortam + P × R_θJA',
          solution: [
            `Isı: (9 − 5) × 0,5 = ${fmt(REG.p4, 0)} W.`,
            `Sıcaklık artışı: ${fmt(REG.p4, 0)} × 65 = ${fmt(REG.p4 * 65, 0)} °C.`,
            `Çip: 25 + ${fmt(REG.p4 * 65, 0)} = ${fmt(REG.tj4, 0)} °C > 125 °C.`,
            'Güvenli değil: 7805 ısıl korumaya girip çıkışı keser. Soğutucu (R_θ’yı düşürmek), daha düşük giriş gerilimi ya da buck gerekir.',
          ],
          answer: `≈ ${fmt(REG.tj4, 0)} °C; sınırı aşar, soğutucu ya da buck gerekir.`,
          verify: [[REG.tj4, 155, 0.001]],
        },
        {
          kind: 'hesap',
          diff: 2,
          q: 'Soğutucusuz 7805 (R_θJA = 65 °C/W) 30 °C ortamda çalışacak, çip 125 °C’ı geçmemeli. En çok kaç W harcayabilir? 12 V’tan 5 V üretirken bu, en çok kaç mA yük akımına izin verir?',
          given: ['R_θJA = 65 °C/W', 'T_ortam = 30 °C', 'T_çip ≤ 125 °C', '12 V → 5 V'],
          hint: 'P_max = (T_max − T_ortam) / R_θJA; sonra I = P / (V_giriş − V_çıkış).',
          solution: [
            `P_max = (125 − 30) / 65 = ${fmt(REG.pmax5, 2)} W.`,
            `I_max = ${fmt(REG.pmax5, 2)} / (12 − 5) = ${fmt(REG.imax5, 3)} A ≈ ${fmt(REG.imax5 * 1000, 0)} mA.`,
            'Pratikte sınırın tam üstünde çalışılmaz; ~150 mA’in üstü için soğutucu ya da buck düşünülür.',
          ],
          answer: `≈ ${fmt(REG.pmax5, 2)} W, yani en çok ≈ ${fmt(REG.imax5 * 1000, 0)} mA`,
          verify: [[REG.imax5 * 7 * 65 + 30, 125, 0.001]],
        },
        {
          kind: 'kavram',
          diff: 2,
          q: 'Düşme gerilimi (dropout) nedir? 7805’e 6 V verildiğinde çıkış neden 5 V olmaz? 5 V’tan 3,3 V üretmek için 7805 benzeri bir regülatör mü, AMS1117 gibi bir LDO mu seçersin?',
          hint: 'Regülatörün “tam açık vana” durumunu düşün.',
          solution: [
            'Düşme gerilimi, regülatörün çıkışı ayarda tutabilmesi için giriş ile çıkış arasında gereken **en küçük farktır**. 7805’te ~2 V’tur.',
            '6 V girişte fark yalnız 1 V; transistör tam açık olsa da 2 V’luk farkı sağlayamaz. Çıkış yaklaşık 6 − 2 = 4 V’a iner ve regülasyon bozulur.',
            '5 V → 3,3 V’ta fark 1,7 V’tur: 7805 tipi (2 V dropout) yetmez. AMS1117 gibi **LDO**’nun (düşük düşümlü, ~1,1 V) dropout’u bu farkın altında kalır; LDO seçilir.',
            'Beklenen noktalar: dropout tanımı, 6 − 2 ≈ 4 V, 1,7 V > 1,1 V olduğu için LDO.',
          ],
          answer: 'Dropout, gereken en küçük giriş–çıkış farkıdır (7805: ~2 V). 6 V’ta çıkış ~4 V’a düşer. 5 → 3,3 V için LDO (AMS1117) seçilir.',
        },
        {
          kind: 'hesap',
          diff: 2,
          q: 'İki hücreli Li-ion paket (7,4 V, 2200 mAh, %80 kullanılabilir) 3,3 V’ta 300 mA çeken bir devreyi besleyecek. Regülatörlerin kendi tüketimi 5 mA. LDO ile ve %88 verimli buck ile pil ömrünü karşılaştır.',
          given: ['V_pil = 7,4 V', 'kapasite 2200 mAh × 0,8', 'yük: 3,3 V, 300 mA', 'I_q = 5 mA', 'η_buck = 0,88'],
          hint: 'LDO’da pil akımı = yük akımı + I_q; buck’ta güç dengesinden.',
          solution: [
            `Kullanılabilir kapasite: 2200 × 0,8 = ${fmt(2200 * 0.8, 0)} mAh.`,
            `LDO: pil akımı 300 + 5 = ${REG.iLdo} mA → ${fmt(2200 * 0.8, 0)} / ${REG.iLdo} = ${fmt(REG.hLdo, 2)} saat.`,
            `Buck: (3,3 × 0,3) / (0,88 × 7,4) = ${fmt(REG.iBuck - 5, 1)} mA; I_q ile ${fmt(REG.iBuck, 1)} mA.`,
            `Buck ömrü: ${fmt(2200 * 0.8, 0)} / ${fmt(REG.iBuck, 1)} = ${fmt(REG.hBuck, 2)} saat.`,
            `Buck ömrü yaklaşık ${fmt(REG.hBuck / REG.hLdo, 2)} katına çıkarır; çünkü LDO 7,4 − 3,3 = 4,1 V’u ısıya çeviriyor.`,
          ],
          answer: `LDO ≈ ${fmt(REG.hLdo, 1)} saat, buck ≈ ${fmt(REG.hBuck, 1)} saat`,
          verify: [[REG.hBuck, 11.21, 0.01], [REG.hLdo, 5.77, 0.01]],
        },
        {
          kind: 'yorum',
          diff: 2,
          q: 'Aynı 12 V kaynaktan iki kol var: 7805 (A1) ve %85 verimli buck (A2); ikisi de 5 V’ta 0,25 A’lik yükü besliyor. Kaynağı 24 V’a çıkardığında A2 yaklaşık 0,061 A’e düştü, A1 ise 0,25 A civarında kaldı. Bu ölçümleri yorumla; 7805’e ne oldu?',
          hint: 'Hangisinde akım, hangisinde güç korunur?',
          solution: [
            `Buck’ta **güç** korunur: P_çıkış = 5 × 0,25 = 1,25 W, P_giriş = 1,25 / 0,85 = ${fmt(REG.pin24, 2)} W. 24 V’ta giriş akımı ${fmt(REG.pin24, 2)} / 24 = ${fmt(REG.iin24, 3)} A: ölçümle uyumlu. Gerilim iki katına çıkınca akım yarıya indi.`,
            '7805’te **akım** korunur: yük 0,25 A çektikçe giriş de 0,25 A’dir; girişin büyüklüğü akımı değiştirmez.',
            `Ama 7805’in ısısı (24 − 5) × 0,25 = ${fmt(REG.pLin24, 2)} W’a çıktı (12 V’ta 1,75 W idi). Verim 5 / 24 ≈ ${pct(5 / 24)}. Soğutucusuz 7805 bu ısıda aşırı ısınır, ısıl korumaya girer.`,
            'Sonuç: yüksek giriş gerilimi buck için bir sorun değil, doğrusal regülatör için ciddi bir ısı problemidir.',
          ],
          answer: `Buck’ta güç korunur → akım ${fmt(REG.iin24, 3)} A’e iner; 7805’te akım aynı, ısı ${fmt(REG.pLin24, 2)} W’a çıkar.`,
        },
        {
          kind: 'tasarim',
          diff: 3,
          q: 'Üç ayrı ihtiyaç için regülatör seç ve gerekçelendir: (a) 5 V’tan 3,3 V, 30 mA’lik bir sensör; (b) 12 V akü ile 5 V’ta 2 A çeken bir Raspberry Pi; (c) 9 V’tan 5 V, 20 mA çeken hassas bir ses ön yükselteci.',
          hint: 'Her biri için ısıyı hesapla, sonra gürültü ve parça sayısını tart.',
          solution: [
            `(a) Fark 1,7 V, ısı 1,7 × 0,03 = ${fmt(1.7 * 0.03 * 1000, 0)} mW. Doğrusal **LDO** (AMS1117 3,3) yeterli: tek parça, temiz çıkış. Dropout ~1,1 V < 1,7 V.`,
            `(b) Doğrusalda ısı (12 − 5) × 2 = ${fmt(14, 0)} W: büyük soğutucu ister, aküyü de boşa tüketir. **Buck** seçilir: %85 verimle kayıp ≈ ${fmt(10 / 0.85 - 10, 2)} W, aküden çekilen akım ≈ ${fmt(10 / 0.85 / 12, 2)} A.`,
            `(c) Isı (9 − 5) × 0,02 = ${fmt(0.08, 2)} W, önemsiz. Ses devresine buck’ın yüz kHz’lik dalgalanması sızabilir; **doğrusal** regülatör (7805 ya da LDO) seçilir.`,
            'Genel kural: küçük akım/küçük fark/temiz besleme → doğrusal; büyük fark × akım ya da pil ömrü önemliyse → buck. Gerekirse buck + arkasına LDO (önce verimli düşür, sonra temizle).',
          ],
          answer: '(a) LDO, (b) buck, (c) doğrusal regülatör (temiz çıkış).',
        },
        {
          kind: 'turetme',
          diff: 3,
          q: 'Doğrusal regülatörde verimin yaklaşık V_çıkış / V_giriş olduğunu göster. Sonra kendi tüketimi I_q’yu da hesaba katan ifadeyi türet ve 9 V → 5 V, yük 0,1 mA, I_q = 5 mA için verimi hesapla.',
          hint: 'Giriş akımı = yük akımı + I_q.',
          solution: [
            'Yüke giden güç: P_çıkış = V_çıkış · I. Girişten çekilen güç: P_giriş = V_giriş · (I + I_q).',
            'Verim: η = P_çıkış / P_giriş = V_çıkış · I / (V_giriş · (I + I_q)).',
            'I ≫ I_q ise (I + I_q) ≈ I, akım sadeleşir: η ≈ V_çıkış / V_giriş. Gösterilmesi istenen budur.',
            `Uyuyan devre: η = 5 × 0,1 / (9 × 5,1) = ${pct(REG.etaSleep, 2)}.`,
            'Yorum: yük çok küçükken pili asıl tüketen regülatörün kendisidir. Pilli cihazlarda µA düzeyinde I_q’lu regülatör seçilir.',
          ],
          answer: `η = V_ç · I / (V_g · (I + I_q)) → I ≫ I_q iken V_ç / V_g. Örnekte η ≈ ${pct(REG.etaSleep, 1)}.`,
          verify: [[REG.etaSleep * 100, 1.089, 0.01]],
        },
        {
          kind: 'hesap',
          diff: 3,
          q: 'İdeal bir buck’ta doluluk oranı D ≈ V_çıkış / V_giriş’tir. 5 V çıkış için 12 V ve 24 V girişte D kaç olur? 24 V girişte, %85 verimle 5 V / 1 A’lik yük için giriş akımı ne olur?',
          given: ['V_çıkış = 5 V', 'V_giriş = 12 V ve 24 V', 'yük 1 A', 'η = 0,85'],
          solution: [
            `12 V: D = 5 / 12 = ${pct(REG.d12, 1)}.`,
            `24 V: D = 5 / 24 = ${pct(REG.d24, 1)}: anahtar her periyodun yalnız beşte birinde kapalı.`,
            `24 V giriş akımı: (5 × 1) / (0,85 × 24) = ${fmt(REG.iin24b, 3)} A.`,
            'Yorum: giriş gerilimi iki katına çıkınca doluluk oranı ve giriş akımı yarıya iner; güç (≈ 5,9 W) aynı kalır.',
          ],
          answer: `D₁₂ ≈ ${pct(REG.d12, 1)}, D₂₄ ≈ ${pct(REG.d24, 1)}; I_giriş ≈ ${fmt(REG.iin24b, 3)} A`,
          verify: [[REG.iin24b, 0.2451, 0.01], [REG.d24 * 2, REG.d12, 0.001]],
        },
      ],
    },

    // ============================================================ 10.3
    {
      id: 'l10-mosfet',
      intro: [
        { h: 'Düşük taraf anahtar' },
        { p: 'Arduino pini yaklaşık 20 mA ve 5 V verebilir. 12 V’luk fan, LED şerit ya da selenoid gibi yükler **düşük taraf (low-side) anahtar** ile sürülür: yük + beslemeye, N-kanal MOSFET yükün altına (GND tarafına) konur. Gate’e 5 V gelince MOSFET iletir ve yükün akım yolu GND’ye tamamlanır. **GND’ler ortak** olmalıdır; gate gerilimi source’a göre ölçülür.' },
        { fig: FIG_LOWSIDE, caption: 'Yük üstte, MOSFET altta; gate’e seri 100–220 Ω, gate–GND arasına 10 kΩ pull-down.' },
        { h: 'MOSFET nasıl çalışır?' },
        { p: 'Üç ucu vardır: **gate**, **drain**, **source**. Gate ince bir yalıtkanla kanaldan ayrılmıştır: DC akım çekmez, MOSFET **gerilimle** sürülür (BJT ise baz akımıyla). V_GS, **eşik gerilimi** V_GS(th)’nin altındayken MOSFET kapalıdır; eşik açılmanın başlangıcıdır, tam iletim değil. Tam iletimde drain–source arası küçük bir direnç gibidir: **R_DS(on)**.' },
        { formula: 'P_MOSFET = I² × R_DS(on)      T_çip = T_ortam + P × R_θJA', where: 'IRLZ44N: R_DS(on) ≈ 0,025 Ω (V_GS = 5 V), soğutucusuz R_θJA ≈ 62 °C/W. Akım iki katına çıkınca ısı dört katına çıkar.' },
        { list: ['**Lojik seviyeli** MOSFET (IRLZ44N, “L”): 5 V gate’te tam iletir. IRFZ44N gibi standart modeller ~10 V ister, 5 V’ta ısınır.', '**Gate direnci** (100–220 Ω): gate bir kondansatördür; açma anındaki akım darbesini ve salınımı sınırlar.', '**Pull-down** (10 kΩ): program yüklenirken pin boştayken gate’i kapalı tutar.', '**Flyback diyotu**: motor, fan, röle gibi bobinli yüklere ters paralel; kapamada oluşan gerilim darbesini söndürür. Katot + beslemeye bakar.'] },
        { table: { head: ['Özellik', 'IRLZ44N', 'IRFZ44N', '2N7000'], rows: [['V_GS(th)', '1–2 V', '2–4 V', '0,8–3 V'], ['R_DS(on)', '0,025 Ω (5 V’ta)', '0,0175 Ω (10 V’ta)', 'en çok 5 Ω'], ['Sürekli akım', '47 A', '49 A', '0,2 A'], ['5 V pinle', 'Uygun', 'Tam açılmaz', 'Küçük yükler']] } },
        { box: 'mistake', text: 'N-kanal MOSFET’i yükün **üstüne** koymak: source yükle birlikte yükselir, gate’in eşik kadar altında kalır; yük tam gerilimi alamaz, MOSFET ısınır. Yüksek taraf için P-MOSFET ya da sürücü entegresi kullanılır.' },
      ],
      questions: [
        {
          kind: 'kavram',
          diff: 1,
          q: 'Düşük taraf anahtarda MOSFET nereye konur? Gate’ten DC akım akmadığı hâlde neden seri bir gate direnci kullanılır?',
          solution: [
            'Yük + beslemeye, MOSFET yük ile GND arasına konur (drain yüke, source GND’ye). Böylece source GND’de sabit kalır ve 5 V’luk gate gerilimi doğrudan V_GS olur.',
            'Gate, kanaldan yalıtılmış küçük bir **kondansatördür**: DC akım çekmez ama her açma–kapamada dolup boşalır. Boş kondansatör açma anında kısa devre gibi davranır.',
            'Seri 100–220 Ω bu anlık darbeyi (5 V / 220 Ω ≈ 23 mA) sınırlar, kablolardaki salınımı söndürür ve pini korur.',
          ],
          answer: 'MOSFET yük ile GND arasına (source GND’de). Gate direnci, gate kapasitesinin açma anındaki akım darbesini ve salınımı sınırlar.',
        },
        {
          kind: 'hesap',
          diff: 1,
          q: 'IRLZ44N (R_DS(on) = 0,025 Ω) 2 A’lik bir LED şeridi anahtarlıyor. MOSFET’te kaç W ısı oluşur ve drain–source arasında kaç volt düşer?',
          given: ['I = 2 A', 'R_DS(on) = 0,025 Ω'],
          hint: 'P = I² × R; V = I × R',
          solution: [
            `P = 2² × 0,025 = ${fmt(MOS.p2, 2)} W.`,
            `V_DS = 2 × 0,025 = ${fmt(MOS.vds2, 2)} V.`,
            `Kontrol: P = V_DS × I = ${fmt(MOS.vds2, 2)} × 2 = ${fmt(MOS.vds2 * 2, 2)} W.`,
            'Yorum: 0,1 W soğutucusuz rahatça taşınır; MOSFET neredeyse kısa devre gibi.',
          ],
          answer: `${fmt(MOS.p2, 2)} W; V_DS = ${fmt(MOS.vds2, 2)} V`,
          verify: [[MOS.p2, MOS.vds2 * 2, 0.001]],
        },
        {
          kind: 'hesap',
          diff: 1,
          q: 'Devre bu kez 3,3 V’luk bir ESP32 pininden sürülüyor: pin → 220 Ω → gate, gate–GND arası 10 kΩ. Pin HIGH iken gate gerilimi kaç V? Sürekli durumda pinden kaç mA akar, açma anında en çok kaç mA?',
          given: ['V_pin = 3,3 V', 'R_G = 220 Ω', 'R_PD = 10 kΩ'],
          hint: 'Gate DC akım çekmez: iki direnç bir gerilim bölücüdür.',
          solution: [
            `V_G = 3,3 × 10 / (10 + 0,22) = ${fmt(MOS.vg3, 3)} V.`,
            `Sürekli akım (yalnız pull-down’dan): 3,3 / 10,22 kΩ = ${fmt(MOS.ipd3, 3)} mA.`,
            `Açma anı (gate boş, kısa devre gibi): 3,3 / 220 = ${fmt(MOS.ipk3, 1)} mA; nanosaniyeler sürer.`,
            'Yorum: 3,2 V IRLZ44N’in eşiğini aşar ama R_DS(on) yalnız 4 V ve 5 V için garanti edilir; büyük akımda MOSFET tam açılmayabilir.',
          ],
          answer: `V_G ≈ ${fmt(MOS.vg3, 2)} V; sürekli ≈ ${fmt(MOS.ipd3, 2)} mA, tepe ≈ ${fmt(MOS.ipk3, 0)} mA`,
          verify: [[MOS.vg3, 3.229, 0.001], [MOS.ipd3, 0.3229, 0.001]],
        },
        {
          kind: 'kavram',
          diff: 2,
          q: '“Eşik gerilimi 2 V, Arduino 5 V veriyor; o hâlde IRFZ44N de olur” diyen arkadaşına ne cevap verirsin? Lojik seviyeli MOSFET’i standarttan ayıran nedir?',
          hint: 'Eşik, iletimin başladığı yerdir; R_DS(on) hangi V_GS için verilmiş?',
          solution: [
            'V_GS(th) iletimin **başladığı** gerilimdir (çoğunlukla 250 µA gibi küçük bir akım için tanımlanır); tam iletim değildir.',
            'IRFZ44N’in eşiği 2–4 V, R_DS(on) değeri ise V_GS = 10 V için verilir. 5 V’ta kanal tam açılmaz; direnç büyür, büyük akımda MOSFET ısınır.',
            'Lojik seviyeli IRLZ44N’in R_DS(on) değeri V_GS = 4 V ve 5 V için garanti edilir (5 V’ta 0,025 Ω). Seçimde bakılacak satır budur.',
            'Beklenen noktalar: eşik ≠ tam iletim; datasheet’te R_DS(on) hangi V_GS’te; 5 V sürüş için lojik seviyeli parça.',
          ],
          answer: 'Eşik iletimin başlangıcıdır. IRFZ44N’in R_DS(on)’u 10 V için verilir, 5 V’ta tam açılmaz; 5 V için R_DS(on)’u 5 V’ta tanımlı lojik seviyeli (IRLZ44N) seçilir.',
        },
        {
          kind: 'hesap',
          diff: 2,
          q: 'IRLZ44N 6 A çeken bir ısıtıcıyı sürüyor (R_DS(on) = 0,025 Ω, soğutucusuz R_θJA = 62 °C/W, ortam 25 °C). MOSFET’in ısısını ve çip sıcaklığını bul.',
          given: ['I = 6 A', 'R_DS(on) = 0,025 Ω', 'R_θJA = 62 °C/W', 'T_ortam = 25 °C'],
          solution: [
            `P = 6² × 0,025 = ${fmt(MOS.p5, 2)} W.`,
            `Artış: ${fmt(MOS.p5, 2)} × 62 = ${fmt(MOS.p5 * 62, 1)} °C.`,
            `Çip: 25 + ${fmt(MOS.p5 * 62, 1)} = ${fmt(MOS.tj5, 1)} °C. 175 °C sınırının altında ama dokunulmayacak kadar sıcak; küçük bir soğutucu ömrü uzatır.`,
          ],
          answer: `${fmt(MOS.p5, 2)} W, çip ≈ ${fmt(MOS.tj5, 0)} °C`,
          verify: [[MOS.tj5, 80.8, 0.001]],
        },
        {
          kind: 'hesap',
          diff: 2,
          q: 'Kutu içinde ortam 40 °C ve tasarım kuralı çip sıcaklığını 125 °C ile sınırlıyor. Soğutucusuz IRLZ44N (R_θJA = 62 °C/W, R_DS(on) = 0,025 Ω) en çok kaç A taşıyabilir?',
          given: ['T_ortam = 40 °C', 'T_çip ≤ 125 °C', 'R_θJA = 62 °C/W', 'R_DS(on) = 0,025 Ω'],
          hint: 'Önce izin verilen gücü bul, sonra P = I²R’yi I için çöz.',
          solution: [
            `P_max = (125 − 40) / 62 = ${fmt(MOS.pmax6, 3)} W.`,
            `I_max = √(P / R) = √(${fmt(MOS.pmax6, 3)} / 0,025) = ${fmt(MOS.imax6, 2)} A.`,
            'Not: R_DS(on) sıcaklıkla artar (sıcakta ~1,5 kat); gerçek sınır bu kaba hesaptan biraz düşüktür. 47 A’lik etiket değeri ise soğutucu ve 25 °C kılıf içindir.',
          ],
          answer: `≈ ${fmt(MOS.imax6, 1)} A`,
          verify: [[MOS.imax6 * MOS.imax6 * 0.025, 85 / 62, 0.001]],
        },
        {
          kind: 'yorum',
          diff: 2,
          q: 'Bir öğrenci IRFZ44N’i 3,3 V’luk pinle sürüyor. 2 A’lik yükte V_DS’i 1,8 V ölçtü ve MOSFET çok ısındı. Ölçümü yorumla, ne önerirsin?',
          hint: 'Ölçülen V_DS’ten MOSFET’in o anki direncini ve ısısını hesapla.',
          solution: [
            `MOSFET’in o anki direnci: 1,8 / 2 = ${fmt(MOS.r7, 2)} Ω (datasheet’teki 0,0175 Ω’un yaklaşık ${fmt(MOS.r7 / 0.0175, 0)} katı).`,
            `Isı: 1,8 × 2 = ${fmt(MOS.p7, 1)} W. Soğutucusuz 62 °C/W ile artış ≈ ${fmt(MOS.p7 * 62, 0)} °C: MOSFET yanma yolunda.`,
            'Neden: standart MOSFET 3,3 V gate geriliminde tam iletime geçmez (eşiği 2–4 V); doğrusal bölgede, ayarlı bir direnç gibi çalışıyor.',
            'Öneri: R_DS(on)’u 2,5–4,5 V için tanımlı bir MOSFET (3,3 V lojik seviyeli) ya da 10–12 V’luk gate sürücüsü kullanmak. GND’lerin ortak olduğunu da kontrol et.',
          ],
          answer: `MOSFET tam açılmamış: ≈ ${fmt(MOS.r7, 1)} Ω, ${fmt(MOS.p7, 1)} W. 3,3 V için tanımlı MOSFET ya da gate sürücüsü gerekir.`,
        },
        {
          kind: 'kavram',
          diff: 2,
          q: 'Fan gibi bobinli bir yükte ters paralel (flyback) diyot neden gerekir? Diyot ters takılırsa ne olur?',
          hint: 'Bobindeki akım bir anda sıfırlanabilir mi?',
          solution: [
            'Bobin akımının değişimine karşı koyar (V = L · dI/dt). MOSFET kapanınca akım bir anda kesilmeye çalışılır; bobin akımı sürdürmek için drain’de besleme geriliminin çok üstünde bir darbe üretir. Bu darbe MOSFET’i delebilir.',
            'Ters paralel diyot (katot + beslemeye) kapama anında bobin akımına kapalı bir yol sağlar; akım diyot ve bobin içinde dolaşarak söner, darbe besleme + ~0,7 V ile sınırlanır.',
            'Ters takılırsa: MOSFET açılınca diyot ileri yönde + besleme ile GND arasına (MOSFET üzerinden) bağlanır; fanın yerine diyottan çok büyük akım geçer, diyot ya da MOSFET yanar.',
          ],
          answer: 'Kapama anındaki endüktif gerilim darbesine yol verir. Ters takılırsa kaynağı MOSFET üzerinden kısa devre eder.',
        },
        {
          kind: 'hesap',
          diff: 3,
          q: '5 A’lik bir yükü anahtarlamak için BJT (V_CE(sat) ≈ 0,2 V, doyum için zorlanmış β ≈ 10) ile IRLZ44N’i (0,025 Ω) karşılaştır: anahtardaki ısı ve denetleyici pininden istenen akım ne olur?',
          given: ['I = 5 A', 'BJT: V_CE(sat) = 0,2 V, β_zorlanmış = 10', 'MOSFET: R_DS(on) = 0,025 Ω'],
          solution: [
            `BJT ısısı: 0,2 × 5 = ${fmt(MOS.pBjt, 1)} W.`,
            `BJT baz akımı: 5 / 10 = ${fmt(MOS.ibBjt * 1000, 0)} mA. Arduino pini (~20 mA) bunu veremez; ayrı bir sürücü katı gerekir.`,
            `MOSFET: V_DS = 5 × 0,025 = ${fmt(MOS.vdsM, 3)} V, ısı 5² × 0,025 = ${fmt(MOS.pM, 3)} W.`,
            'MOSFET’in gate’i DC akım çekmez; pin yalnız açma–kapamada kısa darbeler verir.',
          ],
          answer: `BJT: ${fmt(MOS.pBjt, 1)} W ve ${fmt(MOS.ibBjt * 1000, 0)} mA baz akımı; MOSFET: ${fmt(MOS.pM, 3)} W ve DC gate akımı yok.`,
          verify: [[MOS.pM, 0.625, 0.001], [MOS.pBjt, 1, 0.001]],
        },
        {
          kind: 'tasarim',
          diff: 3,
          q: 'Arduino Uno ile 12 V, 1,5 A’lik bir LED şeridin parlaklığını PWM ile ayarlayacaksın. Parçaları (MOSFET, dirençler, gerekiyorsa diyot) seç, bağlantıyı tarif et ve MOSFET ısısını hesapla.',
          hint: 'Lojik seviye, gate direnci, pull-down, ortak GND; LED şerit bobinli bir yük mü?',
          solution: [
            'MOSFET: **IRLZ44N** (lojik seviyeli, 5 V’ta 0,025 Ω, 47 A): yük sınırın çok altında.',
            'Bağlantı: 12 V + → şerit + ; şerit − → drain; source → GND. PWM pini (Uno’da ~ işaretli, ör. 9) → 220 Ω → gate; gate–source arası 10 kΩ pull-down. 12 V kaynağın eksisi Arduino GND’sine bağlanır.',
            `Isı: 1,5² × 0,025 = ${fmt(MOS.pStrip * 1000, 1)} mW: soğutucu gerekmez.`,
            'Diyot: LED şerit dirençli bir yüktür, endüktif darbe üretmez; flyback diyotu zorunlu değildir (motor/fan olsaydı şart).',
            'Kod: `analogWrite(9, deger)` ile 0–255 arası parlaklık. Değerlendirme: parça seçimi gerekçeli, düşük taraf bağlantı, gate direnci + pull-down, ortak GND, ısı hesabı.',
          ],
          answer: `IRLZ44N, 220 Ω gate, 10 kΩ pull-down, düşük taraf, ortak GND; ısı ≈ ${fmt(MOS.pStrip * 1000, 0)} mW.`,
        },
        {
          kind: 'yorum',
          diff: 3,
          q: 'Biri N-kanal IRLZ44N’i 12 V’luk fanın **üstüne** (drain + 12 V’a, source fana, fanın öbür ucu GND’ye) bağlamış ve gate’i 5 V’luk pinle sürüyor. Fan neden çok yavaş döner? MOSFET’in durumu ne olur?',
          hint: 'V_GS = V_gate − V_source. Source yükle birlikte yükselir.',
          solution: [
            'MOSFET’in iletmesi için V_GS’nin eşiğin epey üstünde olması gerekir. Gate 5 V’a sabit; source ise fanın üst ucudur ve fan akım çektikçe yükselir.',
            'Source yaklaşık “gate − eşik” değerine kadar çıkabilir: kabaca 5 − 2 ≈ 3 V. Fan 12 V yerine yalnız birkaç volt görür, yavaş döner ya da hiç dönmez.',
            'Kalan gerilim (12 − ~3 ≈ 9 V) MOSFET üzerinde düşer: MOSFET doğrusal bölgede çalışır ve fan akımı × ~9 V kadar ısınır.',
            'Çözüm: düşük taraf bağlantıya dönmek ya da yüksek tarafta P-MOSFET / sürücü entegresi kullanmak.',
          ],
          answer: 'Source yükle yükselir, V_GS küçülür: fan ~3 V civarı görür, kalan gerilim MOSFET’te ısıya dönüşür. Düşük taraf ya da P-MOSFET kullanılmalı.',
        },
      ],
    },

    // ============================================================ 10.4
    {
      id: 'l10-hkopru',
      intro: [
        { h: 'Dört anahtar, iki yön' },
        { p: 'Motorun dönüş yönünü değiştirmek için uçlarındaki gerilimin **yönünü** çevirmek gerekir. **H-köprüde** dört anahtar H harfi gibi dizilir: S1 + S4 kapalıyken akım motordan bir yönde, S2 + S3 kapalıyken ters yönde akar. İki alt (ya da iki üst) anahtar birlikte kapanırsa motorun iki ucu aynı potansiyele bağlanır ve motor **frenlenir**; hiçbiri kapalı değilse motor **serbest** kalır. Aynı taraftaki üst ve alt anahtar birlikte kapanırsa besleme toprağa kısa devre olur: **shoot-through**.' },
        { fig: FIG_HB, caption: 'S1 + S4 → ileri, S2 + S3 → geri. S1 + S3 (ya da S2 + S4) asla birlikte kapanmamalı.' },
        { table: { head: ['ENA', 'IN1', 'IN2', 'Motor A'], rows: [['1', '1', '0', 'İleri'], ['1', '0', '1', 'Geri'], ['1', '0', '0', 'Fren (iki uç GND’de)'], ['1', '1', '1', 'Fren (iki uç +V’de)'], ['0', '–', '–', 'Serbest durma']] } },
        { h: 'Hız: PWM ve ortalama gerilim' },
        { p: 'L298N’in **EN** pinine `analogWrite` ile PWM verilir. Açık kalınan sürenin periyoda oranı **doluluk oranı** (D)’dır; motorun sargısı ve ataleti darbeleri süzer, motor ortalama gerilimi hisseder. Uno’da 5 ve 6 numaralı pinlerin PWM frekansı ~980 Hz, diğer PWM pinlerininki ~490 Hz’dir.' },
        { formula: 'D = analogWrite değeri / 255      V_ort = D × (V_besleme − V_kayıp)', where: 'L298N bipolar transistörlerde ~2 V kaybeder (iki anahtar seri); MOSFET’li TB6612FNG’de 1 A’de ~0,5 V.' },
        { p: 'Kayıp ısıya gider: 1 A’de 2 V düşen bir L298N kanalı 2 W ısıtır. Pille çalışan robotlarda MOSFET’li sürücüler hem daha çok gerilim bırakır hem daha az ısınır. Motor beslemesi ayrı kaynaktan gelir; yalnız GND’ler birleştirilir.' },
        { box: 'mistake', text: 'EN jumper’ı takılı bırakıp PWM ile hız ayarlamaya çalışmak (EN sürekli HIGH kalır) ya da çok düşük PWM değeriyle motoru döndürmeye çalışmak (sürtünme yenilemez, motor vızıldar).' },
      ],
      questions: [
        {
          kind: 'kavram',
          diff: 1,
          q: 'H-köprüde motoru ileri ve geri döndürmek için hangi anahtar çiftleri kapatılır? Hangi kombinasyon asla yapılmamalıdır, neden?',
          solution: [
            'İleri: S1 (sol üst) + S4 (sağ alt). Akım +V → S1 → motor → S4 → GND.',
            'Geri: S2 (sağ üst) + S3 (sol alt). Akım motordan ters yönde geçer.',
            'Yasak: aynı taraftaki üst ve alt anahtar birlikte (S1 + S3 ya da S2 + S4). Besleme bu iki anahtar üzerinden doğrudan GND’ye bağlanır (shoot-through); çok büyük akım anahtarları yakar.',
          ],
          answer: 'İleri S1 + S4, geri S2 + S3. Aynı kolun üst ve alt anahtarı (S1 + S3, S2 + S4) asla birlikte kapanmaz: kısa devre.',
        },
        {
          kind: 'hesap',
          diff: 1,
          q: '`analogWrite(ENA, 128)` yazıldı, motor beslemesi 12 V. Sürücü kaybını yok sayarak doluluk oranını ve motorun gördüğü ortalama gerilimi bul.',
          given: ['değer = 128', 'V = 12 V'],
          solution: [
            `D = 128 / 255 = ${fmt(HK.d128, 4)} ≈ ${pct(HK.d128, 1)}.`,
            `V_ort = 12 × ${fmt(HK.d128, 4)} = ${fmt(HK.v128, 2)} V.`,
          ],
          answer: `D ≈ ${pct(HK.d128, 1)}, V_ort ≈ ${fmt(HK.v128, 2)} V`,
          verify: [[HK.v128, 6.02, 0.01]],
        },
        {
          kind: 'hesap',
          diff: 1,
          q: '12 V beslemeli bir motorun ortalama 9 V görmesi isteniyor (sürücü kaybı yok sayılacak). `analogWrite` ile hangi tam sayı değeri yazmalısın?',
          given: ['V = 12 V', 'hedef V_ort = 9 V'],
          hint: 'D = 9 / 12; değer = D × 255, en yakın tam sayıya yuvarla.',
          solution: [
            'D = 9 / 12 = 0,75.',
            `Değer = 0,75 × 255 = ${fmt(0.75 * 255, 2)} → ${HK.n9}.`,
            `Kontrol: ${HK.n9} / 255 × 12 = ${fmt(HK.v9, 3)} V.`,
          ],
          answer: `analogWrite(ENA, ${HK.n9}) → ≈ ${fmt(HK.v9, 2)} V`,
          verify: [[HK.v9, 9, 0.01]],
        },
        {
          kind: 'hesap',
          diff: 2,
          q: 'L298N 12 V’tan besleniyor ve iç kaybı ~2 V. `analogWrite(ENA, 200)` iken motora düşen ortalama gerilim kaç V olur?',
          given: ['V = 12 V', 'kayıp ≈ 2 V', 'değer = 200'],
          solution: [
            `D = 200 / 255 = ${pct(200 / 255, 1)}.`,
            'Anahtar açıkken motora 12 − 2 = 10 V ulaşır.',
            `V_ort = 10 × ${fmt(200 / 255, 3)} = ${fmt(HK.v200, 2)} V.`,
          ],
          answer: `≈ ${fmt(HK.v200, 2)} V`,
          verify: [[HK.v200, 7.843, 0.001]],
        },
        {
          kind: 'kavram',
          diff: 2,
          q: 'L298N’de (a) EN = 1, IN1 = IN2 = 0 ile (b) EN = 0 arasındaki fark nedir? Dönen bir motor her iki durumda nasıl durur, neden?',
          hint: 'Dönen motor bir jeneratördür.',
          solution: [
            '(a) **Fren**: motorun iki ucu da GND’ye bağlanır. Dönen motor jeneratör gibi gerilim üretir; uçlar kısa devre olduğu için büyük akım kendi sargısında dolaşır ve dönmeye karşı koyan bir tork oluşturur: motor çabuk durur.',
            '(b) **Serbest durma**: köprünün bütün anahtarları açık, motor uçları boşta. Üretilen gerilim akım geçiremez, frenleyen tork yoktur; motor yalnız sürtünmeyle yavaşça durur.',
            'IN1 = IN2 = 1 de frendir (iki uç +V’de).',
            'Beklenen noktalar: fren = uçlar aynı potansiyelde, jeneratör akımı tork üretir; serbest = açık devre, yalnız sürtünme.',
          ],
          answer: '(a) Fren: uçlar kısa devre, jeneratör akımı motoru hızla durdurur. (b) Serbest: uçlar boşta, motor sürtünmeyle yavaşça durur.',
        },
        {
          kind: 'hesap',
          diff: 2,
          q: 'İki motor 1 A’er çekiyor. L298N kanal başına ~2 V, TB6612FNG ~0,5 V kaybediyor. İki sürücüde toplam kaç W ısı oluşur?',
          given: ['2 kanal, her biri 1 A', 'L298N düşümü ≈ 2 V', 'TB6612FNG düşümü ≈ 0,5 V'],
          solution: [
            `L298N: 2 V × 1 A × 2 kanal = ${fmt(HK.pL298, 0)} W.`,
            `TB6612FNG: 0,5 V × 1 A × 2 kanal = ${fmt(HK.pTB, 0)} W.`,
            `Fark ${fmt(HK.pL298 - HK.pTB, 0)} W: pil enerjisinden boşa gidiyor; L298N’deki büyük soğutucu bu yüzden var.`,
          ],
          answer: `L298N ${fmt(HK.pL298, 0)} W, TB6612FNG ${fmt(HK.pTB, 0)} W`,
          verify: [[HK.pL298 / HK.pTB, 4, 0.001]],
        },
        {
          kind: 'hesap',
          diff: 2,
          q: 'Basit bir modelde L298N’in her anahtarı 1,6 Ω’luk direnç gibi, motor 15 Ω’luk direnç gibi davranıyor. 12 V, EN = 255 iken motor akımını, motor gerilimini, sürücü kaybını ve verimi bul.',
          given: ['V = 12 V', 'R_motor = 15 Ω', 'her anahtar 1,6 Ω (akım iki anahtardan geçer)'],
          hint: 'Akım bir üst ve bir alt anahtardan, yani iki 1,6 Ω’dan geçer.',
          solution: [
            `Toplam direnç: 15 + 2 × 1,6 = ${fmt(HK.rTot, 1)} Ω.`,
            `I = 12 / ${fmt(HK.rTot, 1)} = ${fmt(HK.iSim, 3)} A.`,
            `Motor gerilimi: ${fmt(HK.iSim, 3)} × 15 = ${fmt(HK.vmSim, 2)} V.`,
            `Sürücü kaybı: ${fmt(HK.iSim, 3)}² × 3,2 = ${fmt(HK.pSim, 2)} W; verim ${pct(HK.effSim, 1)}.`,
          ],
          answer: `I ≈ ${fmt(HK.iSim, 2)} A, V_motor ≈ ${fmt(HK.vmSim, 2)} V, kayıp ≈ ${fmt(HK.pSim, 2)} W, η ≈ ${pct(HK.effSim)}`,
          verify: [[HK.vmSim, (12 * 15) / 18.2, 0.001], [HK.pSim, 1.391, 0.01]],
        },
        {
          kind: 'kod',
          diff: 2,
          q: 'Kodda `motorlar(sol, sag)` fonksiyonu var: işaret yönü, büyüklük hızı verir (IN1 = sol > 0, IN2 = sol < 0, ENA = abs(sol)). Robotu (a) ileri, (b) yerinde sağa döndürmek ve (c) hızla frenlemek için ne yazarsın? `motorlar(0, 0)` frenler mi?',
          given: ['digitalWrite(IN1, sol > 0); digitalWrite(IN2, sol < 0); analogWrite(ENA, abs(sol));', '(sağ motor için IN3, IN4, ENB aynı biçimde)'],
          hint: '`motorlar(0, 0)` çağrısında EN ne olur?',
          solution: [
            '(a) İleri: `motorlar(200, 200);` iki motor aynı yönde ve hızda.',
            '(b) Yerinde sağa: `motorlar(200, -200);` sol teker ileri, sağ teker geri; robot merkezi etrafında sağa döner.',
            '(c) `motorlar(0, 0)` IN1 = IN2 = 0 yapar ama `analogWrite(ENA, 0)` EN’i de 0 yapar: bu **serbest durmadır**, fren değildir.',
            'Fren için EN HIGH kalmalı: `digitalWrite(IN1, LOW); digitalWrite(IN2, LOW); analogWrite(ENA, 255);` (sağ motor için de aynısı).',
          ],
          answer: '(a) motorlar(200, 200); (b) motorlar(200, -200); (c) motorlar(0, 0) serbest bırakır; fren için IN1 = IN2 = LOW iken ENA = 255 yazılmalı.',
        },
        {
          kind: 'yorum',
          diff: 3,
          q: '7,4 V’luk Li-ion paketle beslenen bir robot L298N ile tam hızda (EN = 255) bile yavaş gidiyor; sürücü çok ısınıyor. Motorların uçlarında 5,4 V civarı ölçüyorsun. Ölçümü yorumla ve bir çözüm öner.',
          solution: [
            'L298N’in bipolar anahtarları ~2 V düşürür: 7,4 − 2 = 5,4 V. Ölçüm bununla tam uyumlu.',
            `Pil geriliminin ${pct(2 / 7.4)} kadarı sürücüde ısıya gidiyor; motorlar 6 V’luk ise yeterince hızlı dönemez, ısınma da kaybın göstergesi.`,
            'Çözüm: MOSFET’li bir sürücü (ör. TB6612FNG, 2,5–13,5 V, 1,2 A sürekli): 1 A’de ~0,5 V düşüm, motora ~6,9 V. Alternatif: daha yüksek gerilimli pil (kayıp oranı küçülür) ama motor gerilim sınırı kontrol edilmeli.',
          ],
          answer: 'L298N’in ~2 V kaybı motora yalnız ~5,4 V bırakıyor; MOSFET’li sürücü (TB6612FNG) kullanılmalı.',
        },
        {
          kind: 'tasarim',
          diff: 3,
          q: 'İki adet 6 V, en çok 0,8 A çeken TT motorlu bir robot tasarlıyorsun; besleme 2 hücreli Li-ion (7,4 V). Motor sürücüsünü seç, Uno’ya bağlantıyı (hangi pinler, neden) ve güç/GND düzenini tarif et.',
          hint: 'Akım sınırı, gerilim aralığı, kayıp; PWM pinleri; ayrı motor beslemesi.',
          solution: [
            'Sürücü: **TB6612FNG** (2,5–13,5 V, kanal başına 1,2 A sürekli, 3,2 A tepe). 0,8 A sınırın altında; düşüm ~0,4–0,5 V olduğundan motor ~7 V görür, 6 V’luk motor için hız PWM ile sınırlanır. L298N de çalışır ama ~2 V kaybeder ve ısınır.',
            'PWM (hız) uçları Uno’nun ~ işaretli pinlerine: PWMA → 5, PWMB → 6 (980 Hz). Yön uçları herhangi dijital pinlere: AIN1/AIN2 → 7/8, BIN1/BIN2 → 9/10. STBY → 5V (ya da bir pin).',
            'Güç: pil + → sürücünün motor besleme ucu (VM); sürücünün lojik beslemesi (VCC) → Uno 5V. Motor akımı Arduino’nun 5V pininden alınmaz.',
            'GND: pil −, sürücü GND ve Arduino GND tek noktada birleşir.',
            'Kod: `motorlar(sol, sag)` gibi işaretli bir fonksiyon; 6 V’luk motorlar için en yüksek değer ≈ 255 × 6 / 7 ≈ 218 ile sınırlanabilir.',
          ],
          answer: 'TB6612FNG; PWM pinleri 5/6, yön pinleri 7–10; motor beslemesi doğrudan pilden, lojik 5 V Arduino’dan, ortak GND.',
        },
        {
          kind: 'hesap',
          diff: 3,
          q: 'Uno’nun 5 numaralı pininin PWM frekansı yaklaşık 980 Hz. Bir periyot kaç ms sürer? `analogWrite(5, 200)` iken her periyotta çıkış kaç ms HIGH kalır?',
          given: ['f ≈ 980 Hz', 'değer = 200'],
          solution: [
            `Periyot: T = 1 / 980 s = ${fmt(HK.T, 3)} ms.`,
            `HIGH süresi: T × 200 / 255 = ${fmt(HK.T, 3)} × ${fmt(200 / 255, 3)} = ${fmt(HK.ton, 3)} ms.`,
            `LOW süresi: ${fmt(HK.T - HK.ton, 3)} ms. Motorun mekanik zaman sabiti bundan çok büyük olduğu için motor ortalamayı hisseder.`,
          ],
          answer: `T ≈ ${fmt(HK.T, 2)} ms; HIGH ≈ ${fmt(HK.ton, 2)} ms`,
          verify: [[HK.ton, 0.8, 0.01]],
        },
      ],
    },

    // ============================================================ 10.5
    {
      id: 'l10-koruma',
      intro: [
        { h: 'Neler ters gidebilir?' },
        { list: ['**Kısa devre**: kaynak doğrudan toprağa bağlanır; akımı yalnız iç direnç ve kablolar sınırlar, amperlerce akım kabloları ve pili ısıtır.', '**Ters bağlantı**: pil ya da adaptör ters takılır; entegreler ve elektrolitik kondansatörler bozulur.', '**Aşırı gerilim / darbe**: bobinli yükler, statik elektrik.'] },
        { h: 'Sigorta' },
        { p: 'Sigorta belirli bir akımın üstünde **eriyen** ince bir teldir. Teldeki ısı I² × R olduğu için akım iki katına çıkınca ısı dört katına çıkar. Değer, normal çalışma akımının **1,5–2 katı** seçilir. Sigorta kaynağın hemen çıkışına, + hattına konur; ondan önceki kablo korunmaz. **Hızlı (F)** sigortalar hassas elektroniği, **gecikmeli (T)** sigortalar açılışta ani akım çeken motor ve trafoları korur. **PTC** (polyfuse) ısınınca direnci büyür, soğuyunca kendiliğinden düzelir.' },
        { h: 'Ters polarite koruması' },
        { formula: 'P_diyot = V_D × I      P_MOSFET = I² × R_DS(on)', where: 'Seri silisyum diyot ~0,7 V, Schottky ~0,3–0,4 V düşürür; P-MOSFET’in düşümü yalnız I × R_DS(on).' },
        { table: { head: ['Yöntem', 'Düşüm', 'Not'], rows: [['Seri silisyum diyot', '~0,7 V', 'En basit, en kayıplı'], ['Seri Schottky', '~0,35 V', 'Ters kaçak akımı daha büyük'], ['P-MOSFET', 'I × R_DS(on)', 'Neredeyse kayıpsız'], ['Paralel diyot + sigorta', 'yok', 'Ters bağlantıda sigortayı attırır']] } },
        { h: 'Akım ölçerek teşhis' },
        { p: 'Akım, arıza teşhisinin en hızlı göstergesidir: normalden çok fazla akım → kısa devre ya da aşırı yük; hiç akım yok → kopukluk. Akım küçük bir **şönt** dirençteki gerilimle ölçülür (V = I × R_şönt); şönt küçük seçilir ki devreyi etkilemesin. Hall etkili sensörler (ACS712) devreyi kesmeden ölçer.' },
        { box: 'mistake', text: 'Atan sigortayı daha büyüğüyle ya da bir tel parçasıyla değiştirmek. Sigorta bir arızayı haber verir: önce nedeni bul. Büyük sigorta kabloyu korumaz; kablo sigortadan önce yanar.' },
      ],
      questions: [
        {
          kind: 'kavram',
          diff: 1,
          q: 'Sigorta nasıl çalışır ve devrede neden kaynağın hemen çıkışına, + hattına konur?',
          solution: [
            'Sigorta ince bir teldir; içinden geçen akım I² × R kadar ısı üretir. Akım anma değerini belirgin biçimde aşınca tel erime sıcaklığına ulaşır ve devreyi açar.',
            'Sigorta yalnız **kendisinden sonraki** kabloları ve parçaları korur. Kaynağın hemen çıkışına konursa neredeyse bütün hat korunur; uzağa konursa aradaki kablo kısa devre olduğunda koruma olmaz.',
            '+ hattına konur, çünkü kısa devreler çoğunlukla + hattının gövdeye/GND’ye değmesiyle olur; sigorta bu akımın yolunun başındadır.',
          ],
          answer: 'Aşırı akımda I²R ısısıyla eriyip devreyi açar; kaynağın hemen çıkışında, + hattında olmalı ki bütün hattı korusun.',
        },
        {
          kind: 'hesap',
          diff: 1,
          q: `Bir cihaz normalde ${fmt(KOR.iN, 1)} A çekiyor. Elindeki standart sigortalar 0,5; 1; 1,25; 1,6; 2; 2,5 A. 1,5–2 kat kuralına göre hangisini seçersin? Kısa devrede 20 A akarsa sigorta anma akımının kaç katını görür?`,
          given: [`I_normal = ${fmt(KOR.iN, 1)} A`, 'kural: 1,5–2 kat', 'I_kısa = 20 A'],
          solution: [
            `Aralık: ${fmt(KOR.iN, 1)} × 1,5 = ${fmt(KOR.lo, 2)} A ile ${fmt(KOR.iN, 1)} × 2 = ${fmt(KOR.hi, 1)} A.`,
            `Aralıktaki standart değer: ${fmt(KOR.fuse, 1)} A.`,
            `Kısa devre: 20 / ${fmt(KOR.fuse, 1)} = ${fmt(KOR.ratio, 1)} kat. Bu bölgede sigorta çok hızlı atar.`,
          ],
          answer: `${fmt(KOR.fuse, 1)} A; kısa devrede ≈ ${fmt(KOR.ratio, 1)} kat`,
          verify: [[KOR.ratio, 12.5, 0.001]],
        },
        {
          kind: 'hesap',
          diff: 1,
          q: '9 V’luk bir kaynakla 0,3 A çeken devrenin girişine ters polarite için seri silisyum diyot (0,7 V) konuyor. Diyotta kaç W harcanır ve yüke kaç volt kalır?',
          given: ['V = 9 V', 'I = 0,3 A', 'V_D = 0,7 V'],
          solution: [
            `P = 0,7 × 0,3 = ${fmt(KOR.pD3, 2)} W.`,
            `Yüke kalan: 9 − 0,7 = ${fmt(9 - 0.7, 1)} V.`,
            `Kayıp oranı: 0,7 / 9 ≈ ${pct(0.7 / 9, 1)}.`,
          ],
          answer: `${fmt(KOR.pD3, 2)} W; yüke ${fmt(8.3, 1)} V`,
          verify: [[KOR.pD3, 0.21, 0.001]],
        },
        {
          kind: 'hesap',
          diff: 2,
          q: 'Tek hücreli Li-ion (3,7 V) bir cihaz 1,5 A çekiyor. Ters polarite koruması için silisyum diyot (0,7 V), Schottky (0,35 V) ve R_DS(on) = 0,04 Ω’luk P-MOSFET’i kayıp ve gerilim düşümü açısından karşılaştır.',
          given: ['V = 3,7 V', 'I = 1,5 A', 'Si: 0,7 V', 'Schottky: 0,35 V', 'P-MOSFET: 0,04 Ω'],
          solution: [
            `Silisyum: P = 0,7 × 1,5 = ${fmt(KOR.pSi, 2)} W; gerilimin ${pct(0.7 / 3.7, 1)}’u kaybolur.`,
            `Schottky: P = 0,35 × 1,5 = ${fmt(KOR.pSch, 3)} W; ${pct(0.35 / 3.7, 1)}.`,
            `P-MOSFET: düşüm 1,5 × 0,04 = ${fmt(KOR.vP, 2)} V, kayıp 1,5² × 0,04 = ${fmt(KOR.pP, 2)} W; ${pct(KOR.vP / 3.7, 1)}.`,
            'Düşük gerilimli pilli cihazlarda P-MOSFET açık ara en iyisidir.',
          ],
          answer: `Si ${fmt(KOR.pSi, 2)} W, Schottky ${fmt(KOR.pSch, 2)} W, P-MOSFET ${fmt(KOR.pP, 2)} W (düşüm ${fmt(KOR.vP, 2)} V)`,
          verify: [[KOR.pP, KOR.vP * 1.5, 0.001], [KOR.pSi, 1.05, 0.001]],
        },
        {
          kind: 'hesap',
          diff: 2,
          q: 'Kısa devre yolunda: 9 V pilin iç direnci 0,5 Ω, sigorta 0,05 Ω, ampermetre 0,01 Ω ve dört kablo (her biri 1 mΩ). Büyük akımda koruma diyotu ~1 V düşürüyor. Sigorta atmasaydı akım ne olurdu, 0,5 A’lik sigortanın kaç katı? Pilin içinde kaç W ısı oluşurdu?',
          given: ['R_iç = 0,5 Ω', 'R_sigorta = 0,05 Ω', 'R_ampermetre = 0,01 Ω', '4 × 1 mΩ kablo', 'V_D ≈ 1 V'],
          solution: [
            `Toplam direnç: 0,5 + 0,05 + 0,01 + 4 × 0,001 = ${fmt(KOR.rSc, 3)} Ω.`,
            `Akım: (9 − 1) / ${fmt(KOR.rSc, 3)} = ${fmt(KOR.iSc, 2)} A; 0,5 A’in ${fmt(KOR.iSc / 0.5, 0)} katı.`,
            `Pilin içinde: ${fmt(KOR.iSc, 2)}² × 0,5 = ${fmt(KOR.pBat, 0)} W. Pil hızla ısınır, şişer ya da akar.`,
          ],
          answer: `≈ ${fmt(KOR.iSc, 1)} A (≈ ${fmt(KOR.iSc / 0.5, 0)} kat), pilde ≈ ${fmt(KOR.pBat, 0)} W`,
          verify: [[KOR.iSc, 14.18, 0.01]],
        },
        {
          kind: 'hesap',
          diff: 2,
          q: '0,1 Ω’luk bir şönt direncin uçlarında 0,23 V ölçtün. Devreden kaç A geçiyor, şönt kaç W harcıyor? Şöntün anma gücü ne olmalı?',
          given: ['R_şönt = 0,1 Ω', 'V = 0,23 V'],
          solution: [
            `I = 0,23 / 0,1 = ${fmt(KOR.iSh, 1)} A.`,
            `P = V × I = 0,23 × ${fmt(KOR.iSh, 1)} = ${fmt(KOR.pSh, 3)} W (ya da V² / R = ${fmt((0.23 * 0.23) / 0.1, 3)} W).`,
            `%50 güç payı kuralıyla anma gücü ≥ ${fmt(2 * KOR.pSh, 2)} W → 2 W’lık şönt.`,
          ],
          answer: `${fmt(KOR.iSh, 1)} A; ${fmt(KOR.pSh, 2)} W; ≥ ${fmt(2 * KOR.pSh, 2)} W → 2 W şönt`,
          verify: [[KOR.pSh, (0.23 * 0.23) / 0.1, 0.001]],
        },
        {
          kind: 'kavram',
          diff: 2,
          q: 'Hızlı (F), gecikmeli (T) ve PTC sigortaların farkını açıkla. Açılışta yarım saniye normal akımın 5 katını çeken bir motor için hangisini seçersin?',
          solution: [
            '**Hızlı (F)**: anma değerinin birkaç katında çok kısa sürede atar; ani akımı olmayan hassas elektronik için.',
            '**Gecikmeli (T)**: kısa süreli aşırı akıma (ani kalkış akımı) dayanır, ama sürekli aşırı akımda ve kısa devrede yine atar. Motor ve trafolar için.',
            '**PTC (polyfuse)**: aşırı akımda ısınır, direnci çok büyür ve akımı neredeyse keser; soğuyunca kendiliğinden düzelir. Değiştirilmez ama küçük bir kaçak akım bırakır ve daha yavaştır.',
            'Motor için **gecikmeli** sigorta: hızlı sigorta her açılışta gereksiz yere atardı.',
          ],
          answer: 'F hızlı, T kısa darbelere dayanıklı, PTC kendiliğinden düzelen. Motor için gecikmeli (T).',
        },
        {
          kind: 'yorum',
          diff: 2,
          q: 'Normalde 13 mA çeken bir LED devresinde iki ayrı arıza ölçümü var: (a) ampermetre 0 mA gösteriyor, LED sönük; (b) ampermetre 420 mA gösteriyor, bir direnç ısınıyor. Her ölçümü yorumla ve nereye bakacağını söyle.',
          solution: [
            '(a) Akım hiç yok: devre bir yerde **açık**. Atmış sigorta, kopuk kablo, ters takılmış koruma diyotu ya da LED ters/yanmış olabilir. Kaynaktan başlayarak her noktada gerilimi ölç; gerilimin kaybolduğu yer kopukluktur.',
            '(b) Akım normalin ~32 katı: bir yerde **kısa devre** ya da yük atlanmış. LED ve seri direnç kısa devre edilmiş, ya da yanlış (çok küçük) direnç takılmış olabilir. Isınan direncin hangi parçayla paralel kaldığına bak.',
            'Genel kural: fazla akım → kısa devre/aşırı yük, sıfır akım → kopukluk.',
          ],
          answer: '(a) Açık devre (kopukluk, atmış sigorta, ters diyot); (b) kısa devre ya da yanlış küçük direnç.',
        },
        {
          kind: 'yorum',
          diff: 3,
          q: 'Bir öğrenci sürekli atan 1 A’lik sigortayı önce 5 A’lik bir sigortayla, o da atınca bir tel parçasıyla değiştirmiş. Devre şimdi “çalışıyor” ama kablolar ısınıyor. Bu yaklaşımı değerlendir.',
          hint: 'Sigorta neyi korur, neyi haber verir?',
          solution: [
            'Sigortanın atması bir **belirti**dir: devrede kısa devre ya da aşırı yük var. Sigortayı büyütmek bu arızayı ortadan kaldırmaz, yalnız haberciyi susturur.',
            'Sigorta değeri, korunan kablonun ve parçaların taşıyabileceği akıma göre seçilir. 5 A’lik sigorta ya da tel, ince kabloyu korumaz: kablo sigortadan önce ısınır, yalıtımı erir, yangın riski doğar.',
            'Isınan kablolar aşırı akımın hâlâ aktığını gösteriyor.',
            'Doğru yol: devreyi kapat, akımı ölç, kısa devrenin yerini bul ve gider, sonra **aynı değerde** (1 A) sigorta tak.',
          ],
          answer: 'Yanlış: sigorta arızayı haber verir; büyütmek kabloyu korumasız bırakır. Önce arıza bulunmalı, aynı değerde sigorta takılmalı.',
        },
        {
          kind: 'tasarim',
          diff: 3,
          q: '12 V akü ile çalışan, normalde 2 A çeken ve motorları açılışta kısa süreli yüksek akım çeken bir robot için koruma zinciri tasarla: sigorta (tür ve değer), ters polarite koruması ve akım ölçümü. Her parçanın kaybını hesapla.',
          hint: 'Sigorta 1,5–2 kat; P-MOSFET R_DS(on) = 0,02 Ω; şönt 0,05 Ω alabilirsin.',
          solution: [
            'Sigorta: 2 × 1,5 = 3 A ile 2 × 2 = 4 A arası → **3 A gecikmeli (T)**, akünün + çıkışının hemen yanında. Motorların kalkış akımı yüzünden hızlı sigorta seçilmez.',
            `Ters polarite: **P-MOSFET** (R_DS(on) = 0,02 Ω): düşüm 2 × 0,02 = ${fmt(0.04, 2)} V, kayıp 2² × 0,02 = ${fmt(0.08, 2)} W. Seri silisyum diyot olsaydı 0,7 × 2 = ${fmt(1.4, 1)} W kaybedilirdi.`,
            `Akım ölçümü: 0,05 Ω şönt → 2 A’de ${fmt(0.1, 2)} V, kayıp 2² × 0,05 = ${fmt(0.2, 1)} W; %50 kuralıyla ≥ 0,4 W → ½ W ya da 1 W’lık şönt. Gerilim bir yükselteçle ya da Hall sensörüyle (ACS712) okunur.`,
            `Toplam koruma kaybı ≈ ${fmt(0.08 + 0.2, 2)} W; 24 W’lık sistemin %${fmt(((0.08 + 0.2) / 24) * 100, 1)}’i.`,
            'Değerlendirme: sigortanın yeri, türü ve değeri; düşük kayıplı ters koruma; şönt değeri ve anma gücü; kayıp hesabı.',
          ],
          answer: '3 A gecikmeli sigorta (akü çıkışında), P-MOSFET ters koruma (~0,08 W), 0,05 Ω şönt (~0,2 W, 1 W’lık).',
        },
        {
          kind: 'hesap',
          diff: 3,
          q: '0,5 A’lik bir sigortanın teli 0,05 Ω gibi davranıyor. Anma akımında ve 10 katında (5 A) telde kaç W ısı oluşur? Isı kaç katına çıkar ve bu sigortanın atma davranışını nasıl açıklar?',
          given: ['R = 0,05 Ω', 'I = 0,5 A ve 5 A'],
          solution: [
            `0,5 A: P = 0,5² × 0,05 = ${fmt(KOR.pF05 * 1000, 1)} mW.`,
            `5 A: P = 5² × 0,05 = ${fmt(KOR.pF5, 2)} W.`,
            `Oran: ${fmt(KOR.pF5 / KOR.pF05, 0)} kat (akım 10 kat → ısı 10² kat).`,
            'Anma akımının biraz üstünde ısı yavaş birikir, tel dakikalarca dayanabilir; 10 katında ısı 100 kat olduğundan tel milisaniyeler içinde erir.',
          ],
          answer: `${fmt(KOR.pF05 * 1000, 1)} mW ve ${fmt(KOR.pF5, 2)} W; ısı ${fmt(KOR.pF5 / KOR.pF05, 0)} katına çıkar.`,
          verify: [[KOR.pF5 / KOR.pF05, 100, 0.001]],
        },
      ],
    },
  ],
};
