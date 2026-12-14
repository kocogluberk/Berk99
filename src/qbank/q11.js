// Soru Bankası — Seviye 11: Devre tasarımı
// Tasarım süreci, parça seçimi ve datasheet, güç bütçesi, güvenilir tasarım, prototipten ürüne.
// Bütün sayılar aşağıdaki sabitlerden hesaplanır; metinler şablonla bu değerleri kullanır.
import { plot, sketch, sym, ARROW_DEF } from '../lessons/kit.js';

const fmt = (x, d = 2) => x.toFixed(d).replace('.', ',');
const pct = (x, d = 0) => `%${fmt(x * 100, d)}`;

const E12 = [10, 12, 15, 18, 22, 27, 33, 39, 47, 56, 68, 82];
const E12_ALL = [1, 10, 100, 1000, 10000, 100000].flatMap((m) => E12.map((v) => (v * m) / 10));
const e12Near = (r) => E12_ALL.reduce((a, b) => (Math.abs(b - r) < Math.abs(a - r) ? b : a));
const e12Up = (r) => E12_ALL.find((v) => v >= r);
const e12Down = (r) => [...E12_ALL].reverse().find((v) => v <= r);
const ohm = (r) => (r >= 1000 ? `${fmt(r / 1000, r % 1000 ? 1 : 0)} kΩ` : `${fmt(r, 0)} Ω`);

// ---------------------------------------------------------------- 11.1 süreç
const S = (() => {
  const r2 = (9 - 1.9) / 0.01;
  const r2s = e12Near(r2);
  const i2 = (9 - 1.9) / r2s;
  const h3 = 500 / (i2 * 1000);
  const rLo = (9 - 1.9) / 0.012;
  const rHi = (9 - 1.9) / 0.008;
  const inBand = E12_ALL.filter((r) => r >= rLo && r <= rHi);
  const r6 = (5 - 2.1) / 0.014;
  const r6s = e12Near(r6);
  const i6 = (5 - 2.1) / r6s;
  const p6 = i6 * i6 * r6s;
  const iMaxLife = 300 / 60;
  const capNeed = 6 * 60;
  const ratio = Math.pow(10, 1 / 12);
  return { r2, r2s, i2, h3, rLo, rHi, inBand, r6, r6s, i6, p6, iMaxLife, capNeed, ratio };
})();

// ---------------------------------------------------------------- 11.2 datasheet
const D = (() => {
  const p2 = 81 / 220;
  const p3 = 25 / 100;
  const r4 = (12 - 1.9) / 0.02;
  const r4s = e12Up(r4);
  const i4 = (12 - 1.9) / r4s;
  const p4 = i4 * i4 * r4s;
  const ib6 = (0.25 / 100) * 5;
  const rb6 = (5 - 0.7) / ib6;
  const rb6s = e12Down(rb6);
  const ib6s = (5 - 0.7) / rb6s;
  const rb7 = (3.3 - 0.7) / ib6;
  const rb7s = e12Down(rb7);
  const ib7s = (3.3 - 0.7) / rb7s;
  const pq7 = 0.2 * 0.25;
  const iTyp9 = ((9 - 1.9) / 680) * 1000;
  const iVf9 = ((9 - 2.4) / 680) * 1000;
  const iMin9 = ((9 - 2.4) / 714) * 1000;
  const ibMin10 = 0.5 / 25;
  const pMos10 = 0.5 * 0.5 * 0.025;
  return { p2, p3, r4, r4s, i4, p4, ib6, rb6, rb6s, ib6s, rb7, rb7s, ib7s, pq7, iTyp9, iVf9, iMin9, ibMin10, pMos10 };
})();

// ---------------------------------------------------------------- 11.3 güç bütçesi
const B = (() => {
  const sum = 50 + 10 + 20;
  const margin = sum * 1.25;
  const life3 = (500 * 0.8) / 85;
  const pLoad = (9 - 5) * 0.08;
  const pIq = 9 * 0.005;
  const eff = (5 * 80) / (9 * 85);
  const iAvg5 = (45 * 3 + 0.05 * 57) / 60;
  const h5 = (2000 * 0.8) / iAvg5;
  const iBuck6 = (5 * 80) / (0.85 * 9);
  const h6 = (500 * 0.8) / iBuck6;
  const iBuck9 = (5 * 60) / (0.85 * 9);
  const h9 = (500 * 0.8) / iBuck9;
  const iA = (40 * 2 + 0.1 * 58) / 60;
  const iB = (40 * 1 + 0.1 * 59) / 60;
  const iAvg11 = (300 * 0.1 + 40 * 9.9) / 10;
  const peak11 = 300 * 1.25;
  return { sum, margin, life3, pLoad, pIq, eff, iAvg5, h5, iBuck6, h6, iBuck9, h9, iA, iB, iAvg11, peak11 };
})();

// ---------------------------------------------------------------- 11.4 güvenilir tasarım
const G = (() => {
  const i10k = (5 / 10000) * 1000;
  const i35k = (5 / 35000) * 1000;
  const lo3 = 4700 * 0.95;
  const hi3 = 4700 * 1.05;
  const iMax4 = ((9.6 - 1.8) / (680 * 0.95)) * 1000;
  const iMin4 = ((7 - 2.0) / (680 * 1.05)) * 1000;
  const r1Min6 = 10000 * (14.4 / 5 - 1);
  const r1s6 = e12Up(r1Min6);
  const div = (v, r1, r2) => (v * r2) / (r1 + r2);
  const worst6 = div(14.4, r1s6 * 0.95, 10500);
  const nom6 = div(14.4, r1s6, 10000);
  const q7 = 0.1 * 5e-9;
  const dvC7 = q7 / 100e-9;
  const dvL7 = (50e-9 * 0.1) / 5e-9;
  const rNomMin10 = (9.6 - 1.9) / 0.012 / 0.95;
  const rNomMax10 = (7 - 1.9) / 0.008 / 1.05;
  const rRegMin = (5.25 - 1.9) / 0.012 / 0.95;
  const rRegMax = (4.75 - 1.9) / 0.008 / 1.05;
  const iRegMax = ((5.25 - 1.9) / (330 * 0.95)) * 1000;
  const iRegMin = ((4.75 - 1.9) / (330 * 1.05)) * 1000;
  const hi11 = div(5, 9900, 10100);
  const lo11 = div(5, 10100, 9900);
  return { i10k, i35k, lo3, hi3, iMax4, iMin4, r1Min6, r1s6, worst6, nom6, q7, dvC7, dvL7, rNomMin10, rNomMax10, rRegMin, rRegMax, iRegMax, iRegMin, hi11, lo11 };
})();

// ---------------------------------------------------------------- 11.5 üretim
const U = (() => {
  const bom = [['9 V pil klipsi', 1, 5], ['Direnç 680 Ω, %5, ¼ W', 2, 0.3], ['Yeşil LED, 5 mm', 2, 1.2], ['Sürgülü anahtar', 1, 6], ['Delikli kart 5 × 7 cm', 1, 12]];
  const unit = bom.reduce((s, r) => s + r[1] * r[2], 0);
  const lot = 200 * unit * 0.65;
  const cost = (n) => 15 + 450 / n;
  const n20 = 450 / (20 - 15);
  const rho = 1.72e-8;
  const r7 = (rho * 0.05) / (0.5e-3 * 35e-6);
  const w8 = (rho * 0.08) / (0.025 * 35e-6);
  const w8b = (rho * 0.08) / (0.025 * 70e-6);
  const c30 = 26 + 600 / 30;
  return { bom, unit, lot, cost, n20, r7, w8, w8b, c30 };
})();

// ---------------------------------------------------------------- şekiller
const FIG_LOOP = sketch(
  `${ARROW_DEF}${['Gereksinim', 'Blok şema', 'Şema + hesap', 'Prototip', 'Test'].map((t, i) => sym.box(45 + i * 74, 50, 66, 34, t)).join('')}${[0, 1, 2, 3].map((i) => sym.arrow(78 + i * 74, 50, 86 + i * 74, 50, '')).join('')}<path class="sk-a" d="M341 70 C 341 115, 45 115, 45 70" marker-end="url(#ar)"/>${sym.text(193, 128, 'test başarısızsa geri dön ve düzelt')}`,
  390,
  140,
);

const FIG_LIFE = plot({
  series: [{ fn: (i) => 400 / i, label: 'ömür = 500 × 0,8 / I' }],
  x0: 20,
  x1: 120,
  y0: 0,
  y1: 20,
  xlabel: 'Ortalama akım (mA)',
  ylabel: 'Pil ömrü (saat)',
  marks: [{ x: 50, y: 8, label: '50 mA → 8 saat' }],
});

const FIG_PULLUP = sketch(
  `${sym.text(60, 20, '5 V')}${sym.wire([[60, 25], [60, 35]])}${sym.resistor(60, 60, '10–50 kΩ', true)}${sym.wire([[60, 85], [60, 100], [170, 100]])}${sym.dot(60, 100)}${sym.text(185, 104, 'giriş pini', 'sk-t', 'start')}${sym.wire([[60, 100], [60, 110]])}${sym.switch(60, 125, '')}${sym.ground(60, 140)}`,
  300,
  160,
);

export default {
  level: 11,
  lessons: [
    // ============================================================ 11.1
    {
      id: 'l11-surec',
      intro: [
        { h: 'Tasarım bir döngüdür' },
        { p: 'Devre tasarımı parça takmadan önce **karar vermektir**. Mühendislik tasarımı şu adımlarla yürür: **gereksinim** (ne isteniyor?), **blok şema** (iş hangi parçalara bölünür?), **şema ve hesap** (hangi değerler?), **prototip** (ilk çalışan örnek) ve **test** (ölçülen sayılar gereksinimdeki sayılarla karşılaştırılır). Test başarısızsa hatalı adıma dönülür; her turda tek bir şey değiştirilir.' },
        { fig: FIG_LOOP, caption: 'Test gereksinimi karşılamıyorsa bir önceki adıma dönülür.' },
        { h: 'Ölçülebilir gereksinim' },
        { p: '“LED parlak yansın” test edilemez. İyi gereksinim **sayı, birim ve tolerans** içerir: “9 V pille LED akımı **8–12 mA**, devre 500 mAh pille **en az 40 saat** çalışmalı.” Tolerans kabul edilen aralıktır; hiçbir gerçek parça tam hesaplanan değerde değildir. Gereksinimler işlev, elektriksel sınırlar, çevre koşulları ve kısıtlar (boyut, maliyet, pil ömrü, güvenlik) diye gruplanır.' },
        { formula: 'R = (V_kaynak − V_F) / I      t ≈ kapasite (mAh) / I (mA)', where: 'V_F: LED ileri gerilimi (kırmızı ≈ 1,9 V, yeşil ≈ 2,2 V, mavi ≈ 3,0 V). Süre formülü kayıpsız kaba hesaptır.' },
        { h: 'Standart değerler' },
        { p: 'Dirençler **E12** serisinde üretilir: 10, 12, 15, 18, 22, 27, 33, 39, 47, 56, 68, 82 ve 10’un katları. Ardışık değerlerin oranı yaklaşık 1,21’dir (10’un 12. dereceden kökü). Kural: hesaplanan değere en yakın standart değeri seç, **akımı o değerle yeniden hesapla** ve gereksinim aralığında mı diye kontrol et.' },
        { table: { head: ['Belirsiz istek', 'Ölçülebilir gereksinim', 'Nasıl test edilir?'], rows: [['LED parlak yansın', 'LED akımı 8–12 mA', 'Ampermetre'], ['Pil uzun gitsin', '500 mAh ile ≥ 40 saat', 'Akımı ölç, ömrü hesapla'], ['Direnç ısınmasın', 'P ≤ anma gücünün %50’si', 'P = I² · R'], ['Ucuz olsun', 'Parça maliyeti < 10 TL', 'Malzeme listesi']] } },
        { box: 'mistake', text: 'Elindeki parçayı takıp “yandı, tamam” demek; standart değere yuvarladıktan sonra akımı yeniden hesaplamamak; test başarısız olunca gereksinimi sonuca uydurmak.' },
      ],
      questions: [
        {
          kind: 'kavram',
          diff: 1,
          q: 'Şu üç isteği ölçülebilir, test edilebilir gereksinimlere çevir: “fan sessiz olsun”, “gece lambası uzun dayansın”, “motor yeterince hızlı dönsün”.',
          hint: 'Her birine sayı, birim, koşul ve gerekiyorsa tolerans ekle.',
          solution: [
            '“Fan sessiz olsun” → “Fan 1 m uzaklıkta en çok 30 dB(A) ses çıkarmalı (12 V’ta)”: ses ölçerle test edilir.',
            '“Gece lambası uzun dayansın” → “3 adet AA pille (2000 mAh) en az 100 saat yanmalı; LED akımı 5–8 mA”: akım ölçülüp ömür hesaplanır.',
            '“Motor yeterince hızlı dönsün” → “Motor 6 V’ta, yük altında en az 200 dev/dk dönmeli”: takometreyle ölçülür.',
            'Değerlendirme: her gereksinimde sayı + birim + koşul var mı, nasıl test edileceği belli mi?',
          ],
          answer: 'Her istek sayı, birim, koşul ve tolerans içeren bir cümleye çevrilir (ör. “6 V’ta en az 200 dev/dk”).',
        },
        {
          kind: 'hesap',
          diff: 1,
          q: '9 V pil ve kırmızı LED (V_F = 1,9 V) ile 10 mA hedefleniyor. Direnci hesapla, en yakın E12 değerini seç ve gerçek akımı bul. 8–12 mA gereksinimi sağlanıyor mu?',
          given: ['V = 9 V', 'V_F = 1,9 V', 'hedef I = 10 mA', 'gereksinim 8–12 mA'],
          solution: [
            `R = (9 − 1,9) / 0,010 = ${fmt(S.r2, 0)} Ω.`,
            `En yakın E12 değeri: ${ohm(S.r2s)}.`,
            `Gerçek akım: 7,1 / ${S.r2s} = ${fmt(S.i2 * 1000, 2)} mA.`,
            `${fmt(S.i2 * 1000, 2)} mA, 8–12 mA aralığında: gereksinim sağlanır.`,
          ],
          answer: `${ohm(S.r2s)}; I ≈ ${fmt(S.i2 * 1000, 1)} mA, aralıkta`,
          verify: [[S.i2 * 1000, 10.44, 0.01]],
        },
        {
          kind: 'hesap',
          diff: 1,
          q: `Önceki sorudaki devre (${fmt(S.i2 * 1000, 2)} mA) 500 mAh’lik bir pille kaç saat çalışır (kayıpsız)? “En az 40 saat” gereksinimi sağlanıyor mu?`,
          given: ['kapasite = 500 mAh', `I = ${fmt(S.i2 * 1000, 2)} mA`],
          solution: [
            `t = 500 / ${fmt(S.i2 * 1000, 2)} = ${fmt(S.h3, 1)} saat.`,
            `${fmt(S.h3, 1)} ≥ 40: gereksinim sağlanır (yaklaşık %${fmt((S.h3 / 40 - 1) * 100, 0)} pay).`,
            'Not: gerçek pilin gerilimi boşaldıkça düşer, akım ve ömür bu kaba hesaptan sapar.',
          ],
          answer: `≈ ${fmt(S.h3, 0)} saat; gereksinim sağlanır`,
          verify: [[S.h3, 47.89, 0.01]],
        },
        {
          kind: 'hesap',
          diff: 2,
          q: '9 V pil ve kırmızı LED (1,9 V) için 8–12 mA gereksinimini sağlayan direnç aralığı nedir? Bu aralıkta hangi E12 değerleri var, her birinde akım ne olur?',
          given: ['V = 9 V', 'V_F = 1,9 V', 'I: 8–12 mA'],
          hint: 'Büyük akım küçük dirençle olur: alt direnç sınırı 12 mA’den gelir.',
          solution: [
            `En küçük direnç (12 mA): 7,1 / 0,012 = ${fmt(S.rLo, 1)} Ω.`,
            `En büyük direnç (8 mA): 7,1 / 0,008 = ${fmt(S.rHi, 1)} Ω.`,
            `Aralıktaki E12 değerleri: ${S.inBand.map(ohm).join(' ve ')}.`,
            ...S.inBand.map((r) => `${ohm(r)}: I = 7,1 / ${r} = ${fmt((7.1 / r) * 1000, 2)} mA.`),
            'Aralığın ortasına yakın olan 680 Ω, iki yöne de pay bıraktığı için tercih edilir.',
          ],
          answer: `${fmt(S.rLo, 0)}–${fmt(S.rHi, 0)} Ω; E12: ${S.inBand.map(ohm).join(', ')}`,
          verify: [[S.rLo, 591.7, 0.001], [S.rHi, 887.5, 0.001]],
        },
        {
          kind: 'kavram',
          diff: 2,
          q: 'Tasarım döngüsünün adımlarını sırala. Testte bir sorun bulduğunda neden her turda yalnız **tek** bir şeyi değiştirmelisin?',
          solution: [
            'Adımlar: gereksinim → blok şema → şema ve hesap → prototip → test → (gerekirse ilgili adıma dön).',
            'Test sonucu gereksinimle karşılaştırılır. Uymuyorsa hatanın kaynağı aranır: yanlış hesap mı, yanlış parça mı, eksik gereksinim mi?',
            'İki şeyi birden değiştirirsen (ör. hem direnci hem pili) sonucun hangisinden geldiğini bilemezsin; biri düzeltirken öbürü bozmuş olabilir.',
            'Hesapları yazılı tutmak, hangi değeri neden seçtiğini sonradan izlemeyi sağlar.',
          ],
          answer: 'Gereksinim → blok şema → şema/hesap → prototip → test → geri dön. Tek değişiklik, etkinin nedenini ayırt etmeyi sağlar.',
        },
        {
          kind: 'hesap',
          diff: 2,
          q: '5 V’tan beslenen sarı bir LED (V_F = 2,1 V) 12–16 mA arasında yanmalı. 14 mA hedefle direnci seç (E12, en yakın), gerçek akımı ve direncin gücünü bul.',
          given: ['V = 5 V', 'V_F = 2,1 V', 'hedef 14 mA, aralık 12–16 mA'],
          solution: [
            `R = (5 − 2,1) / 0,014 = ${fmt(S.r6, 1)} Ω.`,
            `En yakın E12: ${ohm(S.r6s)}.`,
            `Gerçek akım: 2,9 / ${S.r6s} = ${fmt(S.i6 * 1000, 2)} mA, aralıkta.`,
            `Güç: I² · R = ${fmt(S.p6 * 1000, 1)} mW; ¼ W’lık direnç fazlasıyla yeterli.`,
          ],
          answer: `${ohm(S.r6s)}; ≈ ${fmt(S.i6 * 1000, 1)} mA; ≈ ${fmt(S.p6 * 1000, 0)} mW`,
          verify: [[S.i6 * 1000, 13.18, 0.01], [S.p6, S.i6 * 2.9, 0.001]],
        },
        {
          kind: 'yorum',
          diff: 2,
          q: 'İlk prototipte 9 V, 330 Ω ve kırmızı LED kullanıldı; ampermetre 21,5 mA okudu. Gereksinim “8–12 mA, 500 mAh pille ≥ 40 saat”. Test sonucunu yorumla: hangi maddeler geçti, hangileri kaldı, ne yapılmalı?',
          solution: [
            'Akım maddesi: 21,5 mA > 12 mA → **kaldı**.',
            `Ömür maddesi: 500 / 21,5 = ${fmt(500 / 21.5, 1)} saat < 40 saat → **kaldı**.`,
            'İki madde de aynı nedene bağlı: direnç çok küçük. Hata “şema ve hesap” adımında (hesapsız parça seçimi).',
            `Düzeltme: R = 7,1 / 0,010 = 710 Ω → 680 Ω; yeni akım ≈ ${fmt(S.i2 * 1000, 1)} mA, ömür ≈ ${fmt(S.h3, 0)} saat. Ardından test tekrarlanır.`,
          ],
          answer: 'İki madde de kaldı (akım fazla, ömür kısa). Direnç 680 Ω yapılıp test tekrarlanmalı.',
        },
        {
          kind: 'hesap',
          diff: 3,
          q: 'Mavi bir uyarı LED’i (V_F = 3,0 V) 9 V pille çalışacak. Gereksinimler: görünürlük için akım **en az 6 mA**, 300 mAh’lik pille **en az 60 saat**. Bu iki gereksinim aynı anda sağlanabilir mi? Sağlanamıyorsa hangi pil kapasitesi gerekir?',
          given: ['V = 9 V, V_F = 3,0 V', 'I ≥ 6 mA', 'kapasite 300 mAh', 'süre ≥ 60 saat'],
          hint: 'Süre gereksinimini bir akım üst sınırına çevir.',
          solution: [
            `Süre gereksinimi: I ≤ 300 / 60 = ${fmt(S.iMaxLife, 1)} mA.`,
            `Görünürlük gereksinimi: I ≥ 6 mA. ${fmt(S.iMaxLife, 1)} < 6: iki koşulu aynı anda sağlayan akım **yok**; gereksinimler çelişiyor.`,
            `Çözüm 1 (pil büyüt): 6 mA × 60 saat = ${S.capNeed} mAh gerekir; standart 9 V pil (~500 mAh) yeter: 500 / 6 ≈ ${fmt(500 / 6, 0)} saat.`,
            'Çözüm 2: gereksinimi gevşetmek (daha verimli LED, yanıp sönme ile ortalama akımı düşürmek).',
            'Direnç (6 mA için): (9 − 3) / 0,006 = 1000 Ω → 1 kΩ (E12) tam 6 mA verir.',
          ],
          answer: `Sağlanamaz (I ≤ ${fmt(S.iMaxLife, 0)} mA ama ≥ 6 mA isteniyor). En az ${S.capNeed} mAh pil gerekir.`,
          verify: [[S.capNeed, 360, 0.001], [S.iMaxLife, 5, 0.001]],
        },
        {
          kind: 'tasarim',
          diff: 3,
          q: 'Bisiklet arka lambası tasarlıyorsun: 2 kırmızı LED, 2 adet AA pil (3 V, 2000 mAh), bir buton (aç/kapat). Gereksinim listesini yaz, blok şemayı tarif et ve LED dirençlerini hesapla. LED başına 10 mA hedefle (V_F = 1,9 V).',
          hint: 'Her LED kendi direnciyle paralel kol olsun.',
          solution: [
            'Gereksinimler (örnek): LED başına akım 8–12 mA; 2000 mAh ile ≥ 80 saat; −10…+40 °C’ta çalışma; yağmura dayanıklı kutu; maliyet < 50 TL.',
            'Blok şema: Pil (3 V) → anahtar/buton → iki paralel kol (direnç + LED). Denetleyici yok; en basit çözüm.',
            `Direnç: (3 − 1,9) / 0,010 = 110 Ω → E12’de 100 Ω ya da 120 Ω. 120 Ω ile I = 1,1 / 120 = ${fmt((1.1 / 120) * 1000, 2)} mA; 100 Ω ile ${fmt((1.1 / 100) * 1000, 1)} mA. İkisi de aralıkta; daha uzun ömür için 120 Ω.`,
            `Toplam akım ≈ 2 × ${fmt((1.1 / 120) * 1000, 2)} = ${fmt((2.2 / 120) * 1000, 1)} mA → ömür ≈ 2000 × 0,8 / ${fmt((2.2 / 120) * 1000, 1)} ≈ ${fmt((1600 / ((2.2 / 120) * 1000)), 0)} saat ≥ 80.`,
            'Risk: 3 V’ta V_F’ye pay az; pil boşaldıkça (2,4 V) akım hızla düşer. Test planı: yeni ve yarı boş pille akım ölçümü.',
          ],
          answer: 'Gereksinim listesi + pil → buton → 2 × (120 Ω + LED); LED başına ≈ 9,2 mA, ömür ≈ 87 saat.',
        },
        {
          kind: 'kavram',
          diff: 1,
          q: 'Gereksinimde “LED akımı 10 mA olmalı” yerine neden “8–12 mA” gibi bir tolerans yazılır?',
          solution: [
            'Hiçbir gerçek parça tam etiket değerinde değildir: direnç %5 sapabilir, LED’in V_F’si parçadan parçaya değişir, pil gerilimi zamanla düşer.',
            'Tam “10 mA” yazılırsa hiçbir prototip testi geçemez; 10,44 mA bile “başarısız” sayılır.',
            'Tolerans, işlevin hâlâ sağlandığı kabul edilebilir aralığı tanımlar ve testi anlamlı kılar.',
          ],
          answer: 'Parça değerleri ve koşullar sapar; tolerans kabul edilebilir aralığı tanımlar, test ancak böyle geçilebilir.',
        },
        {
          kind: 'hesap',
          diff: 2,
          q: 'E12 serisinde 12 eşit **oranlı** adımla 10’dan 100’e çıkılır. Ardışık iki değerin ideal oranı kaçtır? Bu oranı 68 Ω’a uygulayınca bir sonraki ideal değer ne çıkar, seride hangi değere yuvarlanmış?',
          given: ['10 → 100 arası 12 adım'],
          solution: [
            `Oran: 10^(1/12) = ${fmt(S.ratio, 4)}.`,
            `68 × ${fmt(S.ratio, 4)} = ${fmt(68 * S.ratio, 1)} Ω → seride 82 Ω.`,
            'Seri değerleri ideal geometrik dizinin iki anlamlı basamağa yuvarlanmış hâlidir (bazıları tarihsel nedenlerle biraz farklıdır).',
          ],
          answer: `Oran ≈ ${fmt(S.ratio, 3)}; 68 × oran ≈ ${fmt(68 * S.ratio, 0)} → 82 Ω`,
          verify: [[Math.pow(S.ratio, 12), 10, 0.001]],
        },
      ],
    },

    // ============================================================ 11.2
    {
      id: 'l11-datasheet',
      intro: [
        { h: 'Parça işi yapar mı, dayanır mı?' },
        { p: 'Parça seçimi iki soruya cevaptır: değer doğru mu (işi yapar mı) ve gerilim, akım, güç sınırları içinde mi (dayanır mı)? İkinci sorunun cevabı **datasheet**’tedir. Datasheet’in üç önemli bölümü: **mutlak en büyük değerler** (aşılırsa parça bozulabilir; çalışma noktası değildir), **elektriksel karakteristik** (tipik / en az / en çok) ve **grafikler** (sıcaklık, akım ilişkileri).' },
        { p: 'Kural: **tipik** değerlerle tasarla, **en kötü durum** (min/max) ile kontrol et, mutlak sınırların **çok altında** kal. Kırmızı LED için “I_F mutlak en büyük 30 mA” yazıyorsa çalışma akımı 10–20 mA seçilir.' },
        { h: 'Güç payı (derating)' },
        { formula: 'P = V² / R = I² · R      anma gücü ≥ 2 × P', where: 'Direncin anma gücü (¼, ½, 1, 2 W …) sürekli ısıya çevirebileceği en büyük güçtür. Harcanan güç bunun en fazla %50’si olsun. Datasheet’lerde anma gücü çoğunlukla 70 °C ortama kadar geçerlidir; daha sıcakta azalır.' },
        { h: 'Transistör seçimi ve baz direnci' },
        { table: { head: ['Transistör', 'I_C en çok', 'V_CEO', 'P en çok'], rows: [['BC547', '100 mA', '45 V', '0,5 W'], ['2N3904', '200 mA', '40 V', '0,625 W'], ['2N2222(A)', '800 mA', '40 V', '0,625 W'], ['BD139', '1,5 A', '80 V', '1,25 W (soğutucusuz)']] } },
        { formula: 'I_B = k · I_C / β_min      R_B = (V_pin − 0,7 V) / I_B', where: 'k: doyum için fazlalık katsayısı (genelde 2–5). β (h_FE) akımla değişir; datasheet’teki en küçük değer kullanılır.' },
        { p: 'Yuvarlamanın yönünü koruduğun sınır belirler: “akım şunu geçmesin” → direnci **yukarı**; “baz akımı en az şu olsun” → baz direncini **aşağı** yuvarla. Yük, transistörün I_C, V_CEO ve P sınırlarının üçünün de küçük bir bölümü olmalıdır.' },
        { box: 'mistake', text: 'Direnci yalnız ohm değeriyle seçmek: her direncin iki sayısı vardır, değer (Ω) ve anma gücü (W). Gücü kontrol edilmeyen direnç, değeri doğru olsa da yanabilir.' },
      ],
      questions: [
        {
          kind: 'kavram',
          diff: 1,
          q: 'Datasheet’teki “mutlak en büyük değerler” ile “tipik değerler” arasındaki fark nedir? Bir LED için “I_F mutlak en büyük 30 mA, tipik 20 mA” yazıyorsa hangi akımla tasarlarsın?',
          solution: [
            '**Mutlak en büyük değerler** aşılırsa parçanın bozulabileceği sınırlardır; üretici bu değerlerde çalışmayı garanti etmez. Çalışma noktası değildir.',
            '**Tipik değerler** çoğu parçanın normal çalışma koşulunda gösterdiği değerlerdir; en az / en çok sütunları garanti edilen uçlardır.',
            'Tasarım akımı 10–20 mA seçilir: sıcaklık, toleranslar ve pil gerilimindeki artış sınırı aşmasın diye pay bırakılır.',
          ],
          answer: 'Mutlak sınır aşılmaması gereken uçtur, tipik normal çalışma değeridir. 10–20 mA ile tasarlanır.',
        },
        {
          kind: 'hesap',
          diff: 1,
          q: '9 V’a doğrudan bağlı 220 Ω’luk bir ısıtıcı direnç kaç W harcar? %50 kuralına göre en az kaç W’lık direnç gerekir, hangi standart değeri seçersin?',
          given: ['V = 9 V', 'R = 220 Ω', 'standart: ¼, ½, 1, 2 W'],
          solution: [
            `P = 9² / 220 = ${fmt(D.p2, 3)} W.`,
            `Kontrol: I = 9 / 220 = ${fmt((9 / 220) * 1000, 1)} mA, I² · R = ${fmt((9 / 220) ** 2 * 220, 3)} W.`,
            `Anma gücü ≥ 2 × ${fmt(D.p2, 3)} = ${fmt(2 * D.p2, 3)} W → **1 W**.`,
            '¼ W’lık direnç anma gücünün ~1,5 katında çalışır ve kısa sürede yanar.',
          ],
          answer: `${fmt(D.p2, 2)} W; ≥ ${fmt(2 * D.p2, 2)} W → 1 W`,
          verify: [[D.p2, (9 / 220) ** 2 * 220, 0.001]],
        },
        {
          kind: 'hesap',
          diff: 1,
          q: '5 V’luk hatta 100 Ω’luk bir direnç doğrudan bağlı. Harcanan güç kaç W, %50 kuralına göre hangi anma gücü seçilmeli?',
          given: ['V = 5 V', 'R = 100 Ω'],
          solution: [
            `P = 25 / 100 = ${fmt(D.p3, 2)} W.`,
            `Gereken anma gücü ≥ 2 × ${fmt(D.p3, 2)} = ${fmt(2 * D.p3, 1)} W → ½ W (sınırda; sıcak bir kutuda 1 W daha güvenli).`,
            '¼ W’lık direnç tam anma gücünde çalışırdı: payı yok.',
          ],
          answer: `${fmt(D.p3, 2)} W → en az ½ W`,
          verify: [[D.p3, 0.05 * 0.05 * 100, 0.001]],
        },
        {
          kind: 'hesap',
          diff: 2,
          q: '12 V’tan kırmızı bir LED sürülecek (V_F = 1,9 V); akım 20 mA’i **geçmemeli**. Direncin değerini (E12) ve anma gücünü seç.',
          given: ['V = 12 V', 'V_F = 1,9 V', 'I ≤ 20 mA'],
          hint: 'Akım sınırını korumak için direnci hangi yöne yuvarlarsın?',
          solution: [
            `İdeal: R = 10,1 / 0,020 = ${fmt(D.r4, 0)} Ω.`,
            `“Geçmesin” dendiği için yukarı yuvarla: ${ohm(D.r4s)}.`,
            `Gerçek akım: 10,1 / ${D.r4s} = ${fmt(D.i4 * 1000, 2)} mA.`,
            `Güç: I² · R = ${fmt(D.p4, 3)} W → anma ≥ ${fmt(2 * D.p4, 3)} W → ½ W. (¼ W’lık direnç anma gücünün %${fmt((D.p4 / 0.25) * 100, 0)}’inde çalışırdı.)`,
          ],
          answer: `${ohm(D.r4s)}, ½ W; I ≈ ${fmt(D.i4 * 1000, 1)} mA`,
          verify: [[D.p4, 0.1822, 0.01], [D.i4 * 1000, 18.04, 0.01]],
        },
        {
          kind: 'kavram',
          diff: 2,
          q: 'Standart değere yuvarlarken yönü ne belirler? LED direnci ve transistör baz direnci örnekleriyle açıkla.',
          solution: [
            'Yönü, **korumak istediğin sınır** belirler.',
            'LED direnci: “akım en çok 20 mA olsun” → direnç büyüdükçe akım azalır; sınırı korumak için direnç **yukarı** yuvarlanır.',
            'Baz direnci: “baz akımı en az şu kadar olsun ki transistör doyuma girsin” → direnç küçüldükçe baz akımı artar; **aşağı** yuvarlanır.',
            'Rastgele yuvarlama, sınırın yanlış tarafına düşmeye yol açabilir.',
          ],
          answer: 'Korunan sınır: akım üst sınırı → direnci yukarı; akım alt sınırı (baz) → direnci aşağı yuvarla.',
        },
        {
          kind: 'hesap',
          diff: 2,
          q: '5 V’luk denetleyici pini, 12 V’ta 250 mA çeken bir yükü NPN transistörle anahtarlayacak. Tablodan transistörü seç; β_min = 100 ve 5 kat doyum fazlalığıyla baz direncini (E12) hesapla.',
          given: ['I_C = 250 mA', 'β_min = 100', 'fazlalık × 5', 'V_pin = 5 V, V_BE ≈ 0,7 V'],
          solution: [
            'Transistör: BC547 (100 mA) ve 2N3904 (200 mA) yetmez. 2N2222 (800 mA): yük sınırın ~%31’i, V_CEO 40 V > 12 V. **2N2222** seçilir.',
            `I_B = 5 × 0,25 / 100 = ${fmt(D.ib6 * 1000, 1)} mA (pin sınırı 20 mA’in altında).`,
            `R_B = (5 − 0,7) / ${fmt(D.ib6, 4)} = ${fmt(D.rb6, 0)} Ω → aşağı yuvarla: ${ohm(D.rb6s)}.`,
            `Gerçek baz akımı: 4,3 / ${D.rb6s} = ${fmt(D.ib6s * 1000, 2)} mA.`,
          ],
          answer: `2N2222, R_B = ${ohm(D.rb6s)} (I_B ≈ ${fmt(D.ib6s * 1000, 1)} mA)`,
          verify: [[D.rb6, 344, 0.001], [D.ib6s * 1000, 13.03, 0.01]],
        },
        {
          kind: 'hesap',
          diff: 2,
          q: 'Aynı 250 mA’lik yükü bu kez 3,3 V’luk bir ESP32 pini sürecek (aynı 12,5 mA baz akımı hedefi). Baz direncini (E12, aşağı yuvarla) ve gerçek baz akımını bul. Doyumdaki transistör (V_CE ≈ 0,2 V) kaç mW harcar?',
          given: ['V_pin = 3,3 V', 'I_B hedef = 12,5 mA', 'V_CE(sat) ≈ 0,2 V', 'I_C = 250 mA'],
          solution: [
            `R_B = (3,3 − 0,7) / 0,0125 = ${fmt(D.rb7, 0)} Ω → ${ohm(D.rb7s)}.`,
            `Gerçek baz akımı: 2,6 / ${D.rb7s} = ${fmt(D.ib7s * 1000, 2)} mA; 20 mA’lik pin sınırının altında.`,
            `Transistör ısısı: 0,2 × 0,25 = ${fmt(D.pq7 * 1000, 0)} mW; 625 mW sınırının çok altında.`,
            'Düşük pin geriliminde V_BE’nin payı büyür; direnç küçülür.',
          ],
          answer: `${ohm(D.rb7s)}; I_B ≈ ${fmt(D.ib7s * 1000, 1)} mA; ≈ ${fmt(D.pq7 * 1000, 0)} mW`,
          verify: [[D.ib7s * 1000, 14.44, 0.01]],
        },
        {
          kind: 'yorum',
          diff: 2,
          q: 'Bir kutunun içindeki ¼ W’lık direncin rengi kararmış, kokusu var. Hesapla 0,37 W harcadığı çıkıyor. Kutunun içi yazın 60 °C’a çıkıyor. Bu gözlemleri yorumla ve ne yapılması gerektiğini söyle.',
          solution: [
            '0,37 W, ¼ W’lık anma gücünün yaklaşık 1,5 katı: direnç sınırının üstünde çalışıyor; renk kararması ve koku aşırı ısınmanın belirtisi. Sonunda açık devre olur.',
            'Üstelik anma gücü genelde 70 °C ortama kadar geçerlidir ve sıcak kutuda gövde sıcaklığı daha da yükselir; güvenli bölge daralır.',
            '%50 kuralı: anma ≥ 0,74 W → 1 W. Sıcak kutu için 2 W ya da havalandırma daha güvenli.',
            'Ayrıca neden 0,37 W harcandığı sorgulanmalı: bu güç gerçekten gerekli mi, değer yanlış mı seçilmiş?',
          ],
          answer: 'Direnç anma gücünün ~1,5 katında, sıcak ortamda: yanmak üzere. En az 1 W (sıcak kutuda 2 W) ile değiştirilmeli.',
        },
        {
          kind: 'hesap',
          diff: 3,
          q: '9 V, 680 Ω (%5) ve kırmızı LED kullanılıyor. Datasheet: V_F tipik 1,9 V, en çok 2,4 V. Tipik akımı ve en kötü durumdaki **en küçük** akımı (V_F en çok, direnç en büyük) bul. Gereksinim “en az 8 mA” ise tasarım geçer mi?',
          given: ['V = 9 V', 'R = 680 Ω ± %5', 'V_F: tipik 1,9 V, en çok 2,4 V'],
          hint: 'En küçük akım: payı küçülten (yüksek V_F), paydayı büyüten (büyük R) uçlar.',
          solution: [
            `Tipik: (9 − 1,9) / 680 = ${fmt(D.iTyp9, 2)} mA.`,
            `Yalnız V_F en çok: (9 − 2,4) / 680 = ${fmt(D.iVf9, 2)} mA.`,
            `Direnç de en büyük (714 Ω): (9 − 2,4) / 714 = ${fmt(D.iMin9, 2)} mA.`,
            `${fmt(D.iMin9, 2)} mA ≥ 8 mA: en kötü durumda da geçer (pil 9 V varsayımıyla; pil düştükçe ayrıca kontrol gerekir).`,
          ],
          answer: `Tipik ${fmt(D.iTyp9, 1)} mA, en kötü ${fmt(D.iMin9, 2)} mA; ≥ 8 mA, geçer.`,
          verify: [[D.iMin9, 9.244, 0.01]],
        },
        {
          kind: 'tasarim',
          diff: 3,
          q: 'Arduino Uno pini 12 V, 0,5 A’lik bir selenoidi açıp kapatacak. Datasheet değerlerine bakarak anahtar elemanını seç (BJT mi MOSFET mi?), diğer parçaları belirle ve gerekçelendir. BD139’un h_FE değeri 0,5 A’de en az ~25 alınabilir.',
          hint: 'BJT için gereken baz akımını pinin verebileceğiyle karşılaştır.',
          solution: [
            '2N2222 (800 mA): yük sınırın %62,5’i, pay az. BD139 (1,5 A): yük %33, akım açısından iyi.',
            `BD139 ile: β_min ≈ 25 → I_B en az 0,5 / 25 = ${fmt(D.ibMin10 * 1000, 0)} mA; doyum için 2–5 katı (40–100 mA) gerekir. Uno pini (~20 mA) bunu **veremez**.`,
            `Çözüm: lojik seviyeli **MOSFET** (IRLZ44N): 5 V gate’te 0,025 Ω, ısı 0,5² × 0,025 = ${fmt(D.pMos10 * 1000, 2)} mW, DC gate akımı yok.`,
            'Diğer parçalar: 220 Ω gate direnci, 10 kΩ gate–GND pull-down, selenoide ters paralel **flyback diyotu** (1N4007: 1 A, 1000 V; katot + 12 V’a), ortak GND. 12 V kaynak selenoidin 0,5 A’ine pay bırakmalı.',
            'Değerlendirme: datasheet’ten I_C ve β_min okunup baz akımı hesaplanmış mı, pin sınırıyla karşılaştırılmış mı, flyback ve pull-down unutulmamış mı?',
          ],
          answer: 'BJT için ≥ 20 mA (doyumda 40–100 mA) baz akımı gerekir, pin veremez → IRLZ44N + 220 Ω + 10 kΩ + flyback diyot.',
        },
        {
          kind: 'yorum',
          diff: 3,
          q: 'Datasheet’teki sınırlar neden “birbirine bağlıdır”? Bir transistörün I_C sınırı 800 mA, P sınırı 0,625 W; 500 mA taşırken V_CE = 2 V oluyorsa (doyuma girmemişse) ne olur?',
          hint: 'Her sınırı ayrı ayrı değil, birlikte kontrol et.',
          solution: [
            'Her sınır tek başına sağlanıyor görünebilir ama gerçek çalışma noktası hepsini birden sağlamalıdır; ayrıca güç sınırı ortam sıcaklığı arttıkça azalır.',
            '500 mA < 800 mA: akım sınırı tamam. Ama P = V_CE · I_C = 2 × 0,5 = 1 W > 0,625 W: **güç sınırı aşılır**, transistör aşırı ısınır.',
            'Doyumda V_CE ≈ 0,2 V olsaydı P = 0,1 W olurdu. Demek ki baz akımı yetersiz: transistör anahtar değil, ayarlı direnç gibi çalışıyor.',
            'Sonuç: akım sınırına uymak yetmez; V × I ile güç ve sıcaklık da kontrol edilmeli, baz akımı doyum için yeterli verilmelidir.',
          ],
          answer: 'Akım sınırı içinde olsa da P = 1 W > 0,625 W: transistör ısınır. Sınırlar birlikte ve sıcaklıkla birlikte kontrol edilmeli.',
        },
      ],
    },

    // ============================================================ 11.3
    {
      id: 'l11-butce',
      intro: [
        { h: 'Kim ne kadar yiyor?' },
        { p: '**Güç bütçesi**, bir sistemdeki her bloğun çektiği akımı listeleyip toplamaktır. Bloklar aynı besleme hattına **paralel** bağlı olduğu için akımlar toplanır (Kirchhoff’un akım yasası). Toplama **%20–30 pay** eklenir: datasheet değerleri tipiktir, parçalar farklıdır ve projeye sonradan yük eklenir. Bu sayı pil, regülatör ve sigorta seçimini belirler. Pilden çekilen akıma regülatörün kendi tüketimi (I_q) de eklenir.' },
        { table: { head: ['Blok', 'Akım', 'Not'], rows: [['Mikrodenetleyici (Uno)', '~50 mA', 'Uykuda çok daha az'], ['Sensör modülü', '~10 mA', 'Datasheet’ten'], ['Ekran/göstergeler', '~20 mA', 'En kolay tasarruf'], ['**Toplam**', '**80 mA**', '+ %25 pay → 100 mA']] } },
        { formula: 'pil ömrü ≈ kapasite (mAh) × 0,8 / I_ort (mA)      P_reg = (V_giriş − V_çıkış) × I', where: '0,8: pil tamamen kullanılamaz. Doğrusal regülatörün verimi ≈ V_çıkış / V_giriş (9 V’ta %56, 12 V’ta %42).' },
        { fig: FIG_LIFE, caption: 'Ömür akımla ters orantılıdır: akımı yarıya indirmek ömrü iki katına çıkarır.' },
        { h: 'Ortalama akım ve tasarruf' },
        { formula: 'I_ort = (I₁ · t₁ + I₂ · t₂) / (t₁ + t₂)', where: 'I₁, t₁: uyanık akımı ve süresi; I₂, t₂: uyku akımı ve süresi. Kısa ama yüksek akımlı dilim ortalamayı belirler.' },
        { list: ['Kullanılmayan blokları **kapat** (göstergeyi yalnız gerektiğinde yak).', 'Mikrodenetleyiciyi **uyut**, periyodik uyandır.', 'Doğrusal regülatör yerine **buck** kullan: I_pil ≈ V_çıkış · I / (η · V_pil).', 'Daha düşük gerilimli parçalar (3,3 V) seç.'] },
        { box: 'mistake', text: 'Regülatörün kendi tüketimini unutmak ve regülatör ısısını çıkış gerilimiyle hesaplamak: ısı **giriş–çıkış farkından** doğar. Kablosuz modüllerin kısa süreli yüzlerce mA’lik tepe akımları da bütçede ayrıca yazılır.' },
      ],
      questions: [
        {
          kind: 'kavram',
          diff: 1,
          q: 'Güç bütçesinde blok akımları neden doğrudan toplanır ve toplama neden %20–30 pay eklenir?',
          solution: [
            'Bloklar aynı besleme hattına paralel bağlıdır: hepsi aynı gerilimi görür, kaynaktan çekilen akım dal akımlarının toplamıdır (Kirchhoff’un akım yasası).',
            'Pay şunlar için eklenir: datasheet değerleri tipiktir ve gerçek parçalar farklıdır; sıcaklık ve yük durumu akımı değiştirir; projeye sonradan parça eklenir.',
            'Payla bulunan değer regülatör, sigorta ve pil seçimine esas olur.',
          ],
          answer: 'Paralel dalların akımları toplanır (KAY); pay, tolerans, belirsizlik ve sonradan eklenecek yükler içindir.',
        },
        {
          kind: 'hesap',
          diff: 1,
          q: 'Bir sistemde MCU 50 mA, sensör 10 mA, ekran 20 mA çekiyor. Toplam akım nedir? %25 payla regülatör en az kaç mA verebilmeli?',
          given: ['MCU 50 mA', 'sensör 10 mA', 'ekran 20 mA', 'pay %25'],
          solution: [
            `Toplam: 50 + 10 + 20 = ${B.sum} mA.`,
            `Pay: ${B.sum} × 1,25 = ${fmt(B.margin, 0)} mA.`,
          ],
          answer: `${B.sum} mA; regülatör ≥ ${fmt(B.margin, 0)} mA`,
          verify: [[B.margin, 100, 0.001]],
        },
        {
          kind: 'hesap',
          diff: 1,
          q: 'Aynı sistem 7805’in kendi tüketimiyle (5 mA) birlikte 9 V, 500 mAh’lik pilden 85 mA çekiyor. %80 kullanılabilir kapasiteyle pil kaç saat dayanır? Gereksinim 8 saat ise sonuç ne?',
          given: ['kapasite 500 mAh', 'I = 85 mA', 'oran 0,8'],
          solution: [
            `Ömür: 500 × 0,8 / 85 = ${fmt(B.life3, 2)} saat.`,
            `${fmt(B.life3, 1)} < 8 saat: gereksinim sağlanmaz, tasarım değişmeli.`,
          ],
          answer: `≈ ${fmt(B.life3, 1)} saat; 8 saati sağlamaz`,
          verify: [[B.life3, 4.706, 0.001]],
        },
        {
          kind: 'hesap',
          diff: 2,
          q: '9 V girişli 7805, 5 V hattına 80 mA veriyor; kendi tüketimi 5 mA. Regülatörde toplam kaç W ısı oluşur? Pilden çekilen enerjinin yüzde kaçı yüke ulaşır?',
          given: ['V_giriş = 9 V', 'I_yük = 80 mA', 'I_q = 5 mA'],
          solution: [
            `Yük akımından doğan ısı: (9 − 5) × 0,08 = ${fmt(B.pLoad, 2)} W.`,
            `I_q’dan doğan: 9 × 0,005 = ${fmt(B.pIq, 3)} W. Toplam ≈ ${fmt(B.pLoad + B.pIq, 3)} W.`,
            `Verim: (5 × 80) / (9 × 85) = ${pct(B.eff, 1)}.`,
            `Kontrol: pilden çekilen güç 9 × 0,085 = ${fmt(9 * 0.085, 3)} W = yük ${fmt(0.4, 1)} W + ısı ${fmt(B.pLoad + B.pIq, 3)} W.`,
          ],
          answer: `≈ ${fmt(B.pLoad + B.pIq, 3)} W; verim ≈ ${pct(B.eff)}`,
          verify: [[B.pLoad + B.pIq, 9 * 0.085 - 0.4, 0.001]],
        },
        {
          kind: 'hesap',
          diff: 2,
          q: 'Bir sensör dakikada bir uyanıp 3 saniye 45 mA çekiyor, kalan 57 saniye 0,05 mA ile uyuyor. Ortalama akımı ve 2000 mAh’lik pilin (%80) ömrünü gün olarak bul.',
          given: ['uyanık: 45 mA, 3 s', 'uyku: 0,05 mA, 57 s', 'kapasite 2000 mAh'],
          solution: [
            `I_ort = (45 × 3 + 0,05 × 57) / 60 = ${fmt(B.iAvg5, 4)} mA.`,
            `Ömür: 1600 / ${fmt(B.iAvg5, 4)} = ${fmt(B.h5, 0)} saat = ${fmt(B.h5 / 24, 1)} gün.`,
            `Hiç uyumasaydı: 1600 / 45 = ${fmt(1600 / 45, 1)} saat. Uyku ömrü ~${fmt(B.h5 / (1600 / 45), 0)} kat uzatıyor.`,
          ],
          answer: `I_ort ≈ ${fmt(B.iAvg5, 2)} mA; ≈ ${fmt(B.h5 / 24, 0)} gün`,
          verify: [[B.iAvg5, 2.2975, 0.001], [B.h5 / 24, 29.02, 0.01]],
        },
        {
          kind: 'hesap',
          diff: 2,
          q: '5 V’ta 80 mA’lik yük 9 V pilden 7805 yerine %85 verimli bir buck ile beslenirse pilden kaç mA çekilir? 500 mAh pille (%80) ömür ne olur?',
          given: ['V_pil = 9 V', 'yük 5 V, 80 mA', 'η = 0,85'],
          solution: [
            `I_pil = (5 × 80) / (0,85 × 9) = ${fmt(B.iBuck6, 1)} mA.`,
            `Ömür: 400 / ${fmt(B.iBuck6, 1)} = ${fmt(B.h6, 2)} saat (7805 ile ${fmt(B.life3, 2)} saat).`,
          ],
          answer: `≈ ${fmt(B.iBuck6, 1)} mA; ≈ ${fmt(B.h6, 1)} saat`,
          verify: [[B.iBuck6, 52.29, 0.01]],
        },
        {
          kind: 'kavram',
          diff: 2,
          q: 'Pil ömrünü uzatmanın yollarını etkilerine göre sırala ve gerekçelendir: daha kalın kablo, kullanılmayan blokları kapatmak, uyku modu, buck dönüştürücü, 3,3 V parçalar.',
          solution: [
            '1. **Uyku modu / kapatma**: ortalama akımı kat kat düşürür (ör. 45 mA → ~2 mA); en etkili ve çoğu zaman yalnız yazılımla yapılır.',
            '2. **Buck**: doğrusal regülatörün ısıya çevirdiği farkı kurtarır; 9 V → 5 V’ta pil akımını ~%40 azaltır.',
            '3. **3,3 V parçalar**: aynı akımda daha az güç; regülatör farkı da değişir.',
            '4. **Kalın kablo**: kısa kablolarda kayıp zaten mΩ düzeyindedir; pil ömrüne etkisi ihmal edilebilir.',
            'Kural: önce harcamayı (kapat, uyut), sonra dönüşüm kaybını (buck) azalt.',
          ],
          answer: 'Uyku/kapatma > buck > düşük gerilimli parçalar ≫ kalın kablo.',
        },
        {
          kind: 'yorum',
          diff: 2,
          q: 'Blok hesabın 80 mA verdi. Ampermetre ilk denemede 85 mA, ikinci bir kartta 120 mA gösterdi. Her iki ölçümü yorumla.',
          solution: [
            '85 mA: hesapla uyumlu; aradaki ~5 mA regülatörün kendi tüketimidir (I_q). Bütçede bu da yazılmalıydı.',
            '120 mA: hesabın %50 üstü. Ya bir blok beklenenden fazla çekiyor (ekran parlaklığı, LED’ler sürekli açık, sensör ısıtıcısı), ya yanlış değerli bir parça var, ya da kısmi bir kısa devre/ters takılmış parça.',
            'Teşhis: blokları tek tek ayırıp her birinin akımını ölç; farkı yaratan bloğu bul.',
          ],
          answer: '85 mA normal (I_q dahil). 120 mA bir bloğun fazla çektiğini ya da kısmi arızayı gösterir; bloklar tek tek ölçülmeli.',
        },
        {
          kind: 'tasarim',
          diff: 3,
          q: 'MCU 50 mA, sensör 10 mA, ekran 20 mA çeken sistem 9 V, 500 mAh pille **en az 8 saat** çalışmalı (7805 ile şu an ≈ 4,7 saat). Gereksinimi sağlayan iki değişiklik öner ve yeni ömrü hesapla.',
          hint: 'Önce gereken ortalama pil akımını bul.',
          solution: [
            `Gereken ortalama pil akımı: 400 / 8 = ${fmt(400 / 8, 0)} mA.`,
            '7805’te pil akımı ≈ yük akımı + I_q. Yük 80 mA iken bu 85 mA: hedefin çok üstünde.',
            `Değişiklik 1: ekranı yalnız butona basınca aç → yük ≈ 60 mA.`,
            `Değişiklik 2: 7805 yerine %85 verimli buck → I_pil = 5 × 60 / (0,85 × 9) = ${fmt(B.iBuck9, 1)} mA.`,
            `Yeni ömür: 400 / ${fmt(B.iBuck9, 1)} = ${fmt(B.h9, 1)} saat ≥ 8 saat (buck’ın kendi küçük tüketimi bu payın içinde kalır).`,
            'Ek seçenek: MCU’yu uyutmak ömrü çok daha uzatır. Değerlendirme: hedef akım hesabı, en az iki somut değişiklik, sayısal doğrulama.',
          ],
          answer: `Ekranı kapat + buck: I_pil ≈ ${fmt(B.iBuck9, 0)} mA, ömür ≈ ${fmt(B.h9, 1)} saat.`,
          verify: [[B.h9, 10.2, 0.01]],
        },
        {
          kind: 'turetme',
          diff: 3,
          q: 'İki durumlu (uyanık/uyku) bir cihazın ortalama akım formülünü türet. Uyku akımı ihmal edilebilecek kadar küçükse ömrün uyanık süreyle yaklaşık ters orantılı olduğunu göster. uyanık 40 mA × 2 s, uyku 0,1 mA × 58 s örneğinde uyanık süreyi 1 s’ye indirince ömür kaç kat artar?',
          hint: 'Bir periyotta harcanan toplam yükü periyoda böl.',
          solution: [
            'Bir periyotta (T = t₁ + t₂) çekilen yük: Q = I₁ t₁ + I₂ t₂. Ortalama akım, aynı yükü aynı sürede taşıyan sabit akımdır: I_ort = Q / T = (I₁ t₁ + I₂ t₂) / (t₁ + t₂).',
            'I₂ t₂ ≪ I₁ t₁ ise I_ort ≈ I₁ t₁ / T. Ömür = kapasite / I_ort ≈ kapasite · T / (I₁ t₁): T sabitken ömür t₁ ile ters orantılıdır.',
            `Örnek: t₁ = 2 s → I_ort = (80 + 5,8) / 60 = ${fmt(B.iA, 3)} mA. t₁ = 1 s → (40 + 5,9) / 60 = ${fmt(B.iB, 3)} mA.`,
            `Ömür oranı: ${fmt(B.iA, 3)} / ${fmt(B.iB, 3)} = ${fmt(B.iA / B.iB, 2)}: ideal 2’ye yakın; farkı uyku akımı yaratır.`,
          ],
          answer: `I_ort = (I₁t₁ + I₂t₂)/(t₁ + t₂) ≈ I₁t₁/T; ömür ≈ ${fmt(B.iA / B.iB, 2)} kat artar.`,
          verify: [[B.iA / B.iB, 1.869, 0.01]],
        },
        {
          kind: 'hesap',
          diff: 3,
          q: 'Kablosuz bir modül 10 saniyede bir 100 ms boyunca 300 mA, kalan sürede 40 mA çekiyor. Ortalama akım nedir? Regülatör hangi akıma göre (%25 payla) seçilmeli ve neden?',
          given: ['tepe: 300 mA, 100 ms', 'temel: 40 mA, 9,9 s', 'periyot 10 s'],
          solution: [
            `I_ort = (300 × 0,1 + 40 × 9,9) / 10 = ${fmt(B.iAvg11, 1)} mA. Pil ömrü bu değerle hesaplanır.`,
            `Regülatör ise **tepe** akımı karşılamalı: 300 × 1,25 = ${fmt(B.peak11, 0)} mA. Ortalama değerle seçilirse yayın anında gerilim çöker, modül ya da MCU yeniden başlar.`,
            'Kısa tepeler için regülatör çıkışına büyük bir kondansatör (ör. 100–470 µF) de eklenir.',
          ],
          answer: `I_ort ≈ ${fmt(B.iAvg11, 1)} mA (ömür için); regülatör ≥ ${fmt(B.peak11, 0)} mA (tepe için)`,
          verify: [[B.iAvg11, 42.6, 0.001], [B.peak11, 375, 0.001]],
        },
      ],
    },

    // ============================================================ 11.4
    {
      id: 'l11-guvenilir',
      intro: [
        { h: 'Yüzen giriş ve pull-up' },
        { p: 'Hiçbir yere bağlı olmayan dijital giriş **yüzer**: iç direnci çok yüksek olduğu için çevreden kapılan çok küçük bir akım bile gerilimini değiştirir; okuma rastgele HIGH/LOW olur. Çözüm, girişi bir dirençle varsayılan seviyeye çekmektir. **Pull-up** pini 5 V’a çeker, buton GND’ye bağlar: basılı değilken HIGH, basılıyken **LOW** (mantık ters). **Pull-down** bunun tersidir. Arduino’da `INPUT_PULLUP` dahili pull-up’ı açar (gerçek Uno’da 20–50 kΩ).' },
        { fig: FIG_PULLUP, caption: 'Pull-up: buton açıkken pin HIGH, basılınca GND’ye çekilir → LOW.' },
        { h: 'Dekuplaj kondansatörü' },
        { p: 'Entegre anahtarlarken çok kısa süreli akım darbeleri çeker. Besleme telinin endüktansı hızlı akım değişimine karşı koyar (V = L · dI/dt) ve gerilim çöker. Entegrenin VCC–GND pinlerinin **dibine** konan **100 nF** seramik kondansatör bu anlık akımı yerel olarak verir (ΔV = Q / C). Kartın besleme girişine ek olarak 10–100 µF konur.' },
        { h: 'Tolerans ve en kötü durum' },
        { p: '**Tolerans**, parçanın gerçek değerinin etiketten ne kadar sapabileceğidir: %5’lik 680 Ω, 646–714 Ω arasındadır. Kaynak da sabit değildir: 9 V pil yeniyken ~9,6 V, biterken ~7 V. **En kötü durum analizi**, bütün sapmaların aynı anda en kötü yöne gittiğini varsayar: sonucu büyüten her şeyi büyük, küçülten her şeyi küçük al.' },
        { formula: 'I_max = (V_max − V_F,min) / R_min      I_min = (V_min − V_F,max) / R_max', where: 'Bölücüde en büyük çıkış: üst direnç en küçük, alt direnç en büyük.' },
        { box: 'mistake', text: '`INPUT_PULLUP` ile mantığın ters döndüğünü unutmak; en kötü durumda bütün uçları “en büyük” almak; dekuplaj kondansatörünü pilin yanına koymak.' },
      ],
      questions: [
        {
          kind: 'kavram',
          diff: 1,
          q: 'Bir buton pin ile GND arasına bağlı, kodda `pinMode(2, INPUT)` var. Buton bırakıkken pin neden belirsiz okur? `INPUT_PULLUP` bunu nasıl çözer ve okumaların anlamı nasıl değişir?',
          solution: [
            'Buton açıkken pin hiçbir yere bağlı değildir (yüzer). Girişin iç direnci çok yüksektir; elin, kabloların kaptığı gürültü gerilimi kolayca değiştirir: okuma rastgele HIGH/LOW olur.',
            '`INPUT_PULLUP` pini içerideki 20–50 kΩ’luk bir dirençle 5 V’a bağlar. Buton açıkken pin tanımlı olarak HIGH okur.',
            'Buton basılınca pin doğrudan GND’ye bağlanır; buton dirençten çok daha güçlü olduğu için pin LOW olur.',
            'Mantık terstir: `digitalRead(2) == LOW` → basıldı.',
          ],
          answer: 'Pin yüzdüğü için gürültüyü okur. Pull-up onu HIGH’ta tutar; basılıyken LOW okunur (ters mantık).',
        },
        {
          kind: 'hesap',
          diff: 1,
          q: 'Buton basılıyken pull-up direncinden akan akımı 5 V için hesapla: (a) dış 10 kΩ, (b) dahili ~35 kΩ. Pull-up olarak 100 Ω kullanmak neden kötüdür?',
          given: ['V = 5 V', 'R = 10 kΩ, 35 kΩ, 100 Ω'],
          solution: [
            `(a) 5 / 10 kΩ = ${fmt(G.i10k, 2)} mA.`,
            `(b) 5 / 35 kΩ = ${fmt(G.i35k, 3)} mA.`,
            `100 Ω: 5 / 100 = ${fmt(50, 0)} mA ve 0,25 W! Pull-up’ın işi yalnız seviyeyi belirlemektir; kΩ’lar yeterlidir, küçük değer boşuna güç harcar.`,
          ],
          answer: `(a) ${fmt(G.i10k, 1)} mA, (b) ≈ ${fmt(G.i35k, 2)} mA; 100 Ω’da 50 mA harcanır.`,
          verify: [[G.i10k, 0.5, 0.001], [G.i35k, 0.1429, 0.001]],
        },
        {
          kind: 'hesap',
          diff: 1,
          q: '%5 toleranslı 4,7 kΩ’luk bir direnç hangi değerler arasında olabilir?',
          given: ['R = 4,7 kΩ', 'tolerans ±%5'],
          solution: [
            `En küçük: 4700 × 0,95 = ${fmt(G.lo3, 0)} Ω.`,
            `En büyük: 4700 × 1,05 = ${fmt(G.hi3, 0)} Ω.`,
          ],
          answer: `${fmt(G.lo3, 0)}–${fmt(G.hi3, 0)} Ω`,
          verify: [[G.hi3 - G.lo3, 470, 0.001]],
        },
        {
          kind: 'hesap',
          diff: 2,
          q: '9 V pil (yeniyken 9,6 V, biterken 7 V), %5’lik 680 Ω ve kırmızı LED (V_F = 1,8–2,0 V) kullanılıyor. En büyük ve en küçük LED akımını bul. 8–12 mA gereksinimi her koşulda sağlanır mı?',
          given: ['V = 7…9,6 V', 'R = 646…714 Ω', 'V_F = 1,8…2,0 V'],
          solution: [
            `En büyük: (9,6 − 1,8) / 646 = ${fmt(G.iMax4, 2)} mA (12 mA sınırını az farkla aşıyor).`,
            `En küçük: (7 − 2,0) / 714 = ${fmt(G.iMin4, 2)} mA (8 mA’in altında).`,
            'Sonuç: nominal hesapla geçen tasarım, en kötü durumda iki uçta da sınırı aşıyor. Kaynak gerilimindeki geniş değişim başlıca nedendir.',
          ],
          answer: `${fmt(G.iMin4, 1)}–${fmt(G.iMax4, 1)} mA; her koşulda sağlanmaz.`,
          verify: [[G.iMax4, 12.07, 0.01], [G.iMin4, 7.003, 0.01]],
        },
        {
          kind: 'kod',
          diff: 2,
          q: 'Aşağıdaki kodla LED, buton **bırakıldığında** yanıyor, basılınca sönüyor. Hatayı bul ve düzelt.',
          given: ['pinMode(2, INPUT_PULLUP);', 'pinMode(13, OUTPUT);', 'if (digitalRead(2) == HIGH) digitalWrite(13, HIGH);', 'else digitalWrite(13, LOW);'],
          hint: 'Pull-up ile basılı buton ne okur?',
          solution: [
            'Pull-up ile buton açıkken pin HIGH, basılıyken LOW okunur.',
            'Kod “HIGH ise LED’i yak” diyor: yani buton **bırakıkken** yakıyor. Mantık ters kurulmuş.',
            'Düzeltme: `if (digitalRead(2) == LOW) digitalWrite(13, HIGH); else digitalWrite(13, LOW);`',
            'Alternatif: `digitalWrite(13, !digitalRead(2));` tek satırda aynı işi yapar.',
          ],
          answer: 'Koşul `== LOW` olmalı (pull-up ile basılı buton LOW okur).',
        },
        {
          kind: 'hesap',
          diff: 2,
          q: '12 V’luk bir akünün gerilimi (şarjda en çok 14,4 V) Arduino’nun analog girişiyle ölçülecek; giriş 5 V’u aşmamalı. Alt direnç R2 = 10 kΩ, dirençler %5. Nominal hesaba göre en küçük R1’i bul, bir üst E12 değerini seç ve en kötü durumu kontrol et.',
          given: ['V_max = 14,4 V', 'V_çıkış ≤ 5 V', 'R2 = 10 kΩ', 'tolerans %5'],
          hint: 'En büyük çıkış: R1 en küçük, R2 en büyük.',
          solution: [
            `Nominal sınır: R1 ≥ R2 · (14,4 / 5 − 1) = ${fmt(G.r1Min6 / 1000, 2)} kΩ.`,
            `Bir üst E12 değeri: ${ohm(G.r1s6)}. Nominal çıkış: 14,4 × 10 / (${fmt(G.r1s6 / 1000, 0)} + 10) = ${fmt(G.nom6, 2)} V.`,
            `En kötü durum: R1 = ${fmt((G.r1s6 * 0.95) / 1000, 1)} kΩ, R2 = 10,5 kΩ → 14,4 × 10,5 / (${fmt((G.r1s6 * 0.95) / 1000, 1)} + 10,5) = ${fmt(G.worst6, 3)} V < 5 V. Güvenli.`,
            `Bölücünün çektiği akım: 12 / ${fmt((G.r1s6 + 10000) / 1000, 0)} kΩ ≈ ${fmt((12 / (G.r1s6 + 10000)) * 1000, 3)} mA.`,
          ],
          answer: `R1 = ${ohm(G.r1s6)}; en kötü çıkış ≈ ${fmt(G.worst6, 2)} V`,
          verify: [[G.worst6, 4.815, 0.01], [G.r1Min6, 18800, 0.001]],
        },
        {
          kind: 'hesap',
          diff: 2,
          q: 'Bir entegre anahtarlarken 5 ns boyunca fazladan 100 mA çekiyor. Bu akımı (a) pin dibindeki 100 nF kondansatör, (b) ~50 nH endüktanslı besleme teli sağlarsa gerilim ne kadar düşer?',
          given: ['ΔI = 100 mA', 'Δt = 5 ns', 'C = 100 nF', 'L ≈ 50 nH'],
          solution: [
            `Yük: Q = I · t = 0,1 × 5 ns = ${fmt(G.q7 * 1e9, 1)} nC.`,
            `(a) ΔV = Q / C = ${fmt(G.q7 * 1e9, 1)} nC / 100 nF = ${fmt(G.dvC7 * 1000, 0)} mV.`,
            `(b) ΔV = L · ΔI / Δt = 50 nH × 0,1 A / 5 ns = ${fmt(G.dvL7, 1)} V.`,
            `Tel, kondansatörün ${fmt(G.dvL7 / G.dvC7, 0)} katı çökme yaratır: 1 V’luk çökme entegreyi sıfırlayabilir.`,
          ],
          answer: `(a) ≈ ${fmt(G.dvC7 * 1000, 0)} mV, (b) ≈ ${fmt(G.dvL7, 0)} V`,
          verify: [[G.dvC7, 0.005, 0.001], [G.dvL7, 1, 0.001]],
        },
        {
          kind: 'kavram',
          diff: 2,
          q: 'Dekuplaj kondansatörü neden entegrenin besleme pinlerinin **dibine** konur? Neden 100 nF seramik, girişe ek olarak neden 10–100 µF?',
          solution: [
            'Akım darbesi nanosaniyeler sürer. Kondansatör ile entegre arasındaki tel uzadıkça endüktansı büyür; V = L · dI/dt yüzünden telin kendisi gerilim çökmesi yaratır. Kondansatör pinin dibindeyse akım döngüsü kısa, endüktans küçüktür.',
            '100 nF seramik kondansatörün iç endüktansı ve direnci küçüktür; yüksek frekanslı hızlı darbeleri iyi karşılar.',
            'Girişteki 10–100 µF (elektrolitik/tantal) daha yavaş ama büyük yük değişimlerini (motor kalkışı, modül yayını) karşılayan bir yerel depodur.',
            'Benzetme: dairenin hemen üstündeki su deposu; uzaktaki şebeke borusu anlık talebe yetişemez.',
          ],
          answer: 'Kısa akım döngüsü (düşük endüktans) için pinin dibine; 100 nF hızlı darbeler için, µF’lar yavaş ve büyük değişimler için.',
        },
        {
          kind: 'yorum',
          diff: 3,
          q: 'Masanda kusursuz çalışan bir kapı zili devresi, arkadaşının evinde 3 m’lik kabloyla butona bağlanınca bazen kendi kendine çalıyor. Kodda `pinMode(2, INPUT)` var, butonun bir ucu pine öbürü 5 V’a bağlı, başka direnç yok. Arızayı açıkla ve düzelt.',
          hint: 'Buton bırakıkken pin nereye bağlı?',
          solution: [
            'Buton açıkken pin hiçbir yere bağlı değil: yüzüyor. Masada kısa kabloyla şans eseri LOW okunuyor olabilir.',
            '3 m’lik kablo bir anten gibi davranır: şebeke kablolarından, floresanlardan gürültü kapar; pin rastgele HIGH olur ve zil çalar.',
            'Düzeltme (mevcut bağlantıyla): pin–GND arasına 10 kΩ **pull-down**; basılı değilken LOW, basılınca HIGH.',
            'Daha iyi: butonu pin–GND arasına alıp `INPUT_PULLUP` ya da uzun kablo için daha güçlü dış pull-up (ör. 4,7 kΩ) kullanmak; gerekirse 100 nF ile gürültüyü süzmek.',
          ],
          answer: 'Yüzen giriş + uzun kablo gürültü kapıyor. Pull-down (10 kΩ) ya da buton GND’ye + pull-up eklenmeli.',
        },
        {
          kind: 'tasarim',
          diff: 3,
          q: 'Bir gösterge LED’i (V_F = 1,9 V) pil 7–9,6 V arasında değişirken, %5’lik direnç toleransıyla her koşulda 8–12 mA arasında kalmalı. Doğrudan pilden tek dirençle bunun mümkün olmadığını göster; LED’i ±%5’lik 5 V regülatörden besleyerek E12 bir direnç seç ve en kötü durumu doğrula.',
          hint: 'I_max ≤ 12 mA koşulu R_nom için bir alt sınır, I_min ≥ 8 mA koşulu bir üst sınır verir.',
          solution: [
            `Pilden: I_max için R_nom · 0,95 ≥ (9,6 − 1,9) / 0,012 → R_nom ≥ ${fmt(G.rNomMin10, 1)} Ω. I_min için R_nom · 1,05 ≤ (7 − 1,9) / 0,008 → R_nom ≤ ${fmt(G.rNomMax10, 1)} Ω.`,
            `${fmt(G.rNomMin10, 0)} > ${fmt(G.rNomMax10, 0)}: iki koşulu birden sağlayan direnç **yok**. Kaynak değişimi aralıktan geniş.`,
            `5 V ± %5 (4,75–5,25 V) ile: R_nom ≥ (5,25 − 1,9) / 0,012 / 0,95 = ${fmt(G.rRegMin, 1)} Ω ve R_nom ≤ (4,75 − 1,9) / 0,008 / 1,05 = ${fmt(G.rRegMax, 1)} Ω.`,
            `E12’de bu aralıkta 330 Ω var. Doğrulama: I_max = (5,25 − 1,9) / 313,5 = ${fmt(G.iRegMax, 2)} mA, I_min = (4,75 − 1,9) / 346,5 = ${fmt(G.iRegMin, 2)} mA. İkisi de 8–12 mA içinde.`,
            'Regülatör olarak düşük düşümlü (LDO) bir 5 V regülatör seçilir; 7 V’luk pilde bile çalışır. V_F’nin de toleransı varsa aynı yöntemle eklenir.',
          ],
          answer: `Pilden doğrudan imkânsız (R ≥ ${fmt(G.rNomMin10, 0)} Ω ama ≤ ${fmt(G.rNomMax10, 0)} Ω). 5 V LDO + 330 Ω: ${fmt(G.iRegMin, 1)}–${fmt(G.iRegMax, 1)} mA.`,
          verify: [[G.iRegMax, 10.69, 0.01], [G.iRegMin, 8.225, 0.01]],
        },
        {
          kind: 'hesap',
          diff: 2,
          q: 'İki adet %1 toleranslı 10 kΩ dirençle 5 V’u ikiye bölen bir gerilim bölücü yapıldı. Çıkış en çok ve en az kaç volt olabilir?',
          given: ['V = 5 V', 'R1 = R2 = 10 kΩ ± %1'],
          hint: 'En büyük çıkış: R1 küçük, R2 büyük.',
          solution: [
            `En büyük: 5 × 10,1 / (9,9 + 10,1) = ${fmt(G.hi11, 3)} V.`,
            `En küçük: 5 × 9,9 / (10,1 + 9,9) = ${fmt(G.lo11, 3)} V.`,
            'Her direncin %1’lik sapması çıkışı yaklaşık %0,5 kaydırır; en kötü durumda (biri −%1, öbürü +%1) iki etki aynı yöne toplanır ve çıkış ±%1 (±25 mV) sapar. İki direnç aynı yöne saparsa oran değişmez, çıkış 2,5 V kalır.',
          ],
          answer: `${fmt(G.lo11, 3)}–${fmt(G.hi11, 3)} V`,
          verify: [[G.hi11, 2.525, 0.001], [G.lo11, 2.475, 0.001]],
        },
      ],
    },

    // ============================================================ 11.5
    {
      id: 'l11-uretim',
      intro: [
        { h: 'Tek seferlik deneyden tekrar üretilebilir ürüne' },
        { p: 'Breadboard’da kablolar gevşer, bir ay sonra hangi direncin nereye gittiği unutulur. Devreyi başkasının (ve üç ay sonraki senin) yeniden yapabileceği hâle getiren şey **belgelerdir**: malzeme listesi, şema ve kart çizimi. Şema, sonraki bütün adımların ortak kaynağıdır; PCB çizimi de malzeme listesi de ondan türetilir.' },
        { h: 'Malzeme listesi (BOM)' },
        { p: '**BOM** (Bill of Materials) her parçanın adını, **tam özelliğini**, adedini ve birim fiyatını listeler. İyi bir satır tek başına sipariş verilebilecek kadar açıktır: “direnç” değil, “680 Ω, %5, ¼ W direnç”. Kart, konnektör, pil yuvası, kutu, vida da maliyettir. Maliyetin iki türü vardır: **değişken** (her adet için parçalar) ve **sabit** (kurulum, kalıp, kargo; bir kez ödenir).' },
        { formula: 'birim maliyet = değişken maliyet + sabit maliyet / adet' },
        { h: 'Paylaşım biçimleri' },
        { list: ['**SVG**: her boyutta keskin şema resmi (rapor, web).', '**PDF**: şema + malzeme listesi, yazdırmaya hazır.', '**SPICE (.cir)**: devre listesi; her satır bir parça, bağlı olduğu düğümler ve değeri. Düğüm 0 her zaman GND’dir. LTspice gibi simülatörler açar.'] },
        { code: '* Gosterge v1\nV1 1 0 9          ; pil: + dugum 1, - dugum 0, 9 V\nR1 1 2 680        ; direnc dugum 1-2 arasi\nD1 2 0 LED_GREEN  ; LED: anot 2, katot 0' },
        { h: 'PCB kuralları' },
        { formula: 'R_iz = ρ · L / (w · t)', where: 'ρ = 1,72 × 10⁻⁸ Ω·m (bakır), L: uzunluk, w: genişlik, t: bakır kalınlığı (standart 35 µm). Güç izleri kalın çizilir.' },
        { table: { head: ['Kural', 'Neden?'], rows: [['Güç izleri kalın', 'İz direnci, gerilim düşümü ve ısınma'], ['Dekuplaj pinlerin dibinde', 'Kısa akım döngüsü'], ['Geniş GND alanı', 'Düşük gürültü, kısa dönüş yolu'], ['Etiketler (+, −, pin adları)', 'Montaj ve servis hatalarını önler'], ['Üretici boşluk/delik kuralları', 'Üretilebilirlik']] } },
        { box: 'mistake', text: 'BOM’a yalnız elektronik parçaları yazmak ve dosyalara “son”, “son2” adlarını vermek. Sürüm numarası (v1, v2) ve tarih kullan.' },
      ],
      questions: [
        {
          kind: 'kavram',
          diff: 1,
          q: 'BOM nedir? “1 adet kondansatör” satırı neden yetersizdir; iyi bir BOM satırında hangi bilgiler bulunur?',
          solution: [
            'BOM (Bill of Materials, malzeme listesi), bir ürünü üretmek için gereken bütün parçaların listesidir: sipariş ve maliyetin kaynağıdır.',
            '“1 adet kondansatör” ile sipariş verilemez: değeri, gerilim sınırı, tipi, kılıfı belli değil.',
            'İyi satır: referans (C1), değer ve özellik (100 nF, 50 V, X7R seramik), kılıf (0805 ya da 5 mm adımlı), adet, birim fiyat, tedarikçi/parça numarası.',
          ],
          answer: 'Malzeme listesi; her satır tek başına sipariş verilebilecek kadar tam olmalı (değer, gerilim/güç, tip, kılıf, adet, fiyat).',
        },
        {
          kind: 'hesap',
          diff: 1,
          q: 'Bir gösterge kartının BOM’u şöyle. Bir kartın parça maliyeti kaç TL?',
          given: U.bom.map(([n, q, p]) => `${q} × ${n}: ${fmt(p)} TL`),
          solution: [
            `Satır tutarları: ${U.bom.map(([, q, p]) => fmt(q * p)).join(' + ')} TL.`,
            `Toplam: ${fmt(U.unit)} TL.`,
            `En pahalı satır delikli kart (toplamın ${pct(12 / U.unit)}’i): maliyet düşürülecekse önce ona bakılır.`,
          ],
          answer: `${fmt(U.unit)} TL`,
          verify: [[U.unit, 26, 0.001]],
        },
        {
          kind: 'hesap',
          diff: 1,
          q: `Bir kartın parça maliyeti ${fmt(U.unit)} TL. 200 adetlik alımda satıcı %35 indirim yapıyor. 200 kartın parça maliyeti ve kart başına maliyet ne olur?`,
          given: [`birim ${fmt(U.unit)} TL`, '200 adet', 'indirim %35'],
          solution: [
            `İndirimsiz: 200 × ${fmt(U.unit)} = ${fmt(200 * U.unit)} TL.`,
            `İndirimle: ${fmt(200 * U.unit)} × 0,65 = ${fmt(U.lot)} TL.`,
            `Kart başına: ${fmt(U.lot / 200)} TL.`,
          ],
          answer: `${fmt(U.lot)} TL; kart başına ${fmt(U.lot / 200)} TL`,
          verify: [[U.lot, 3380, 0.001]],
        },
        {
          kind: 'hesap',
          diff: 2,
          q: 'Bir kartın parçaları 15 TL; PCB üreticisi adetten bağımsız 450 TL kurulum ve kargo ücreti alıyor. 10 ve 50 adette birim maliyet nedir? Birim maliyetin 20 TL’ye inmesi için en az kaç adet gerekir?',
          given: ['değişken 15 TL/adet', 'sabit 450 TL'],
          solution: [
            `10 adet: 15 + 450 / 10 = ${fmt(U.cost(10), 0)} TL.`,
            `50 adet: 15 + 450 / 50 = ${fmt(U.cost(50), 0)} TL.`,
            `20 TL hedefi: 450 / n ≤ 5 → n ≥ ${fmt(U.n20, 0)}.`,
            'Birim maliyet adet arttıkça 15 TL’ye yaklaşır ama altına inmez.',
          ],
          answer: `10 adet ${fmt(U.cost(10), 0)} TL, 50 adet ${fmt(U.cost(50), 0)} TL; ≥ ${fmt(U.n20, 0)} adet`,
          verify: [[U.cost(U.n20), 20, 0.001], [U.cost(50), 24, 0.001]],
        },
        {
          kind: 'kavram',
          diff: 2,
          q: 'Şemanı (a) bir rapora koymak, (b) öğretmenine çıktı olarak vermek, (c) LTspice’ta simüle etmek istiyorsun. Hangi biçimleri seçersin, neden?',
          solution: [
            '(a) **SVG**: vektör çizimdir; büyütülünce bozulmaz, web sayfası ve rapora gömülür.',
            '(b) **PDF**: şema ve malzeme listesini sayfa düzeniyle, her bilgisayarda aynı görünecek biçimde taşır; yazdırmaya hazırdır.',
            '(c) **SPICE (.cir)**: resim değil, devrenin metin hâlinde listesidir (parça, düğümler, değer); simülatörler bunu okur.',
            'Özet: SVG/PDF insanlar için, SPICE programlar için.',
          ],
          answer: '(a) SVG, (b) PDF, (c) SPICE (.cir).',
        },
        {
          kind: 'kod',
          diff: 2,
          q: 'Aşağıdaki SPICE satırlarını oku: devreyi sözle tarif et. Sonra 5 V kaynak, 220 Ω ve kırmızı LED’den oluşan devre için benzer üç satır yaz.',
          given: ['V1 1 0 9', 'R1 1 2 1k', 'R2 2 0 2k', 'D1 2 3 LED_RED', 'R3 3 0 470'],
          hint: 'Aynı düğüm numarası = aynı bağlantı noktası; 0 = GND.',
          solution: [
            'V1: 9 V kaynak, + ucu düğüm 1’de, − ucu GND’de.',
            'R1 (1 kΩ) düğüm 1–2 arası, R2 (2 kΩ) düğüm 2–GND arası: bir gerilim bölücü. Düğüm 2 boşta 9 × 2 / 3 = 6 V olurdu.',
            'D1 (kırmızı LED) anodu düğüm 2’de, katodu düğüm 3’te; R3 (470 Ω) düğüm 3–GND arası: bölücünün orta noktasından beslenen LED + seri direnç.',
            'İstenen devre: `V1 1 0 5`, `R1 1 2 220`, `D1 2 0 LED_RED` (ve LED için bir `.model` satırı).',
          ],
          answer: 'Bölücüden (1k/2k) beslenen LED + 470 Ω. Yeni devre: V1 1 0 5 / R1 1 2 220 / D1 2 0 LED_RED.',
        },
        {
          kind: 'hesap',
          diff: 2,
          q: '50 mm uzunluğunda, 0,5 mm genişliğinde, 35 µm bakır kalınlığında bir iz 2 A taşıyor. İzin direncini, üzerindeki gerilim düşüşünü ve ısıyı bul.',
          given: ['L = 50 mm', 'w = 0,5 mm', 't = 35 µm', 'I = 2 A', 'ρ = 1,72 × 10⁻⁸ Ω·m'],
          solution: [
            `R = ρ · L / (w · t) = 1,72 × 10⁻⁸ × 0,05 / (0,0005 × 0,000035) = ${fmt(U.r7, 4)} Ω.`,
            `Düşüş: 2 × ${fmt(U.r7, 4)} = ${fmt(2 * U.r7 * 1000, 0)} mV.`,
            `Isı: 2² × ${fmt(U.r7, 4)} = ${fmt(4 * U.r7, 3)} W.`,
            'Yorum: 5 V’luk hatta ~0,1 V düşüm (%2) ve 0,2 W ısı; kalınlaştırılırsa iyi olur.',
          ],
          answer: `≈ ${fmt(U.r7 * 1000, 1)} mΩ; ≈ ${fmt(2 * U.r7 * 1000, 0)} mV; ≈ ${fmt(4 * U.r7, 2)} W`,
          verify: [[U.r7, 0.04914, 0.01]],
        },
        {
          kind: 'hesap',
          diff: 3,
          q: '80 mm’lik bir güç izi 2 A taşıyacak ve üzerinde en çok 50 mV düşmeli. 35 µm bakırda iz en az kaç mm genişlikte olmalı? 70 µm (2 oz) bakırda?',
          given: ['L = 80 mm', 'I = 2 A', 'ΔV ≤ 50 mV', 't = 35 µm ve 70 µm'],
          hint: 'Önce izin verilen direnci bul, sonra formülü w için çöz.',
          solution: [
            'İzin verilen direnç: R ≤ 0,05 / 2 = 0,025 Ω.',
            `w ≥ ρ · L / (R · t) = 1,72 × 10⁻⁸ × 0,08 / (0,025 × 35 × 10⁻⁶) = ${fmt(U.w8 * 1000, 2)} mm.`,
            `70 µm bakırda kalınlık iki katı olduğundan genişlik yarıya iner: ${fmt(U.w8b * 1000, 2)} mm.`,
            'Pratikte bir üst yuvarlak değer seçilir (ör. 1,6 mm ya da 0,8 mm); ısınma için ayrıca akım taşıma tabloları kontrol edilir.',
          ],
          answer: `35 µm: ≥ ${fmt(U.w8 * 1000, 2)} mm; 70 µm: ≥ ${fmt(U.w8b * 1000, 2)} mm`,
          verify: [[(1.72e-8 * 0.08) / (U.w8 * 35e-6) * 2, 0.05, 0.001]],
        },
        {
          kind: 'yorum',
          diff: 2,
          q: 'Bir arkadaşının PCB çiziminde şunları görüyorsun: 1,5 A’lik motor beslemesi 0,2 mm’lik izle çizilmiş; entegrenin 100 nF’ı kartın öbür ucunda, giriş konnektörünün yanında; konnektörlerde hiç etiket yok; GND tek ince bir izle dolaştırılmış. Her sorunu ve sonucunu yorumla.',
          solution: [
            'İnce güç izi: direnci büyük; gerilim düşer, iz ısınır, aşırı durumda karttan kalkar. Çözüm: ~1 mm ya da daha geniş iz / bakır alan.',
            'Uzaktaki dekuplaj: kondansatör ile entegre arasındaki uzun iz endüktans ekler; anlık akımda besleme çöker. Çözüm: 100 nF’ı VCC–GND pinlerinin dibine.',
            'Etiketsiz konnektörler: montajda + ile − karışır, ters bağlantı riski doğar. Çözüm: +, −, pin adları ipek baskıda.',
            'İnce GND izi: dönüş akımı uzun ve dirençli yoldan döner, gürültü artar. Çözüm: geniş GND alanı (ground plane).',
          ],
          answer: 'Kalın güç izi, dibinde dekuplaj, etiketler ve GND alanı eksik; her biri gerilim düşümü, gürültü ya da montaj hatası doğurur.',
        },
        {
          kind: 'tasarim',
          diff: 3,
          q: `Breadboard’da çalışan gösterge devresinden (parça maliyeti ${fmt(U.unit)} TL) okul kulübü için 30 adet yapılacak; PCB kurulum + kargo 600 TL. Prototipten ürüne geçiş planını yaz: hangi belgeler hazırlanır, hangi PCB kuralları uygulanır ve kart başına maliyet ne olur?`,
          hint: 'Belgeler, sürüm adı, BOM, maliyet formülü, PCB kuralları.',
          solution: [
            'Belgeler: proje adı ve sürüm (“Gösterge v1, tarih”); şema (PDF + SVG), SPICE listesi (simülasyon kontrolü), tam özellikli BOM (değer, tolerans, güç, kılıf, adet, fiyat, tedarikçi).',
            'PCB kuralları: güç izleri kalın, varsa entegre dekuplajı pin dibinde, geniş GND alanı, konnektör ve LED yönleri ipek baskıda etiketli, üreticinin boşluk/delik kurallarına uygun.',
            `Maliyet: ${fmt(U.unit)} + 600 / 30 = ${fmt(U.c30)} TL/kart (kart başına sabit pay 20 TL). Toplam ≈ ${fmt(U.c30 * 30, 0)} TL.`,
            'Doğrulama: önce 1–2 kart montajı ve test; sorun yoksa seri montaj. Değişiklik olursa sürüm v2 yapılır.',
          ],
          answer: `Sürüm adı + şema/BOM/SPICE belgeleri + PCB kuralları; kart başına ≈ ${fmt(U.c30, 0)} TL.`,
          verify: [[U.c30, 46, 0.001]],
        },
        {
          kind: 'kavram',
          diff: 1,
          q: 'Breadboard prototipi neden kalıcı bir ürün olarak kullanılmaz ve dosyalara neden “son”, “son2” yerine sürüm numarası verilir?',
          solution: [
            'Breadboard’da bağlantılar yay sıkıştırmasıyla tutulur; titreşimde ve zamanla gevşer, kablolar yerinden çıkar. Her kopya elle kurulduğu için birbirinin aynısı olmaz. PCB’de bağlantılar lehimli ve her kart aynıdır.',
            '“son”, “son2” adları hangi dosyanın hangi karta ait olduğunu söylemez. Sürüm numarası (v1, v2) ve tarih, üretilen kartın hangi şemadan çıktığını izlemeyi ve değişiklikleri takip etmeyi sağlar.',
          ],
          answer: 'Breadboard bağlantıları güvenilmez ve tekrarlanamaz; sürüm numarası, kart ile belge arasındaki izlenebilirliği sağlar.',
        },
      ],
    },
  ],
};
