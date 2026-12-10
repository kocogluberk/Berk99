// Seviye 10 konu anlatımı: ders açılınca yüklenir (başlangıç paketini küçük tutar).
// Ders iskeleti (adımlar, sınav, kurulum) l10.js içindedir.
import { sketch, sym, plot, ARROW_DEF } from './kit.js';

// ---------------------------------------------------------------- konu anlatımı: sayılar ve şekiller
const fmt = (v, d = 2) => v.toFixed(d).replace('.', ',');

const pct = (v, d = 0) => `%${fmt(v * 100, d)}`;

// 10.1: pil süresi, şarj, güneş bütçesi
const P = (() => {
  // Örnek 1: 18650 ile çalışma süresi
  const cap1 = 3000;
  const i1 = 220;
  const h1 = (cap1 * 0.8) / i1;
  const wh1 = (3.7 * cap1) / 1000;
  // Örnek 2: uygulama düzeneği (5 V, iç direnç 0,08 Ω), boşa yakın pil 3,2 V, 2500 mAh
  const cap2 = 2500;
  const tIdeal = cap2 / 1000 / 1;
  const tReal = tIdeal * 1.25;
  const vb1 = 3.2 + 1 * 0.08;
  const pChip1 = (5 - vb1) * 1;
  const vbH = 3.2 + 0.5 * 0.08;
  const pChipH = (5 - vbH) * 0.5;
  const effChg = vb1 / 5;
  // Örnek 3: güneş paneli bütçesi (simülatörde 1 W, 6 V panel: Isc = 1 / 6 × 1,25 A)
  const isc = (1 / 6) * 1.25;
  const iPanel = 0.2;
  const sunH = 4;
  const iLoad = 20;
  const use = iLoad * 24;
  const harvest = iPanel * 1000 * sunH;
  const harvestWinter = iPanel * 1000 * 2;
  const autonomy = (2000 * 0.8) / use;
  // kendini sına: 10 kΩ Rprog
  const slow = 2000 / 130;
  return { cap1, i1, h1, wh1, cap2, tIdeal, tReal, vb1, pChip1, vbH, pChipH, effChg, isc, iPanel, sunH, iLoad, use, harvest, harvestWinter, autonomy, slow };
})();

// Tipik Li-ion boşalma eğrisi (yaklaşık, d: kullanılan oran) ve simülatörün "gerçekçi boşalma" modeli (3,7 V etiket)
const liionOcv = (d) => 4.2 - 0.15 * (1 - Math.exp(-d * 12)) - 0.45 * d - 0.6 * Math.exp(-(1 - d) * 18);

const simOcv = (d) => {
  const soc = 1 - d;
  return 3.7 * (soc > 0.08 ? 0.86 + 0.14 * soc : (0.86 + 0.14 * 0.08) * (soc / 0.08));
};

const tpI = (vb, iset) => iset * Math.tanh(Math.max(0, 4.2 - vb) / 0.15);

// 10.2: doğrusal ve buck
const G = (() => {
  // Örnek 1: 9 V → 5 V, 0,3 A, R_θJA = 65 °C/W
  const p1 = (9 - 5) * 0.3;
  const eff1 = 5 / 9;
  const dT1 = p1 * 65;
  const tj1 = 25 + dT1;
  // Örnek 2: 12 V → 5 V, 1 A
  const plin2 = (12 - 5) * 1;
  const pout2 = 5 * 1;
  const pin2 = pout2 / 0.85;
  const iin2 = pin2 / 12;
  const ploss2 = pin2 - pout2;
  const duty2 = 5 / 12;
  // Örnek 3: 7,4 V 2000 mAh paket → 3,3 V, 200 mA; I_q = 5 mA
  const iLdo = 200 + 5;
  const hLdo = 1600 / iLdo;
  const iBuck = ((3.3 * 0.2) / (0.85 * 7.4)) * 1000 + 5;
  const hBuck = 1600 / iBuck;
  return { p1, eff1, dT1, tj1, plin2, pout2, pin2, iin2, ploss2, duty2, iLdo, hLdo, iBuck, hBuck };
})();

// 10.3: MOSFET
const M = (() => {
  const vg = (5 * 10000) / (10000 + 220);
  const ipk = (5 / 220) * 1000;
  const ipd = (5 / 10220) * 1000;
  const rSim = 1 / (10 * (vg - 2)); // simülatörün kare yasası modeli (IRLZ44N: eşik 2 V, k = 10)
  const p3 = 3 * 3 * 0.025;
  const dT3 = p3 * 62;
  const p10 = 10 * 10 * 0.025;
  const dT10 = p10 * 62;
  return { vg, ipk, ipd, rSim, p3, dT3, p10, dT10 };
})();

// 10.4: PWM ve sürücü kaybı
const H = (() => {
  const d1 = 180 / 255;
  const v1 = 12 * d1;
  const half = Math.round(255 * 0.5);
  // Örnek 2: simülatörde L298N anahtarı 1,6 Ω, motor 20 Ω
  const rL = 20 + 2 * 1.6;
  const iL = 12 / rL;
  const vmL = iL * 20;
  const pL = iL * iL * 3.2;
  const effL = vmL / 12;
  const iM = 12 / 20.5;
  const pM = iM * iM * 0.5;
  const effM = 20 / 20.5;
  const dPlot = 100 / 255;
  return { d1, v1, half, rL, iL, vmL, pL, effL, iM, pM, effM, dPlot };
})();

const pwmPts = (() => {
  const pts = [];
  for (let k = 0; k < 3; k++) pts.push([k, 0], [k, 12], [k + H.dPlot, 12], [k + H.dPlot, 0], [k + 1, 0]);
  return pts;
})();

// 10.5: koruma
const K = (() => {
  const iN = 1.2;
  const lo = iN * 1.5;
  const hi = iN * 2;
  const fuse = [1, 1.5, 2, 2.5, 3, 4].find((f) => f >= lo && f <= hi);
  const ratio = 20 / fuse;
  // Örnek 2: 6 V paket, 2 A
  const pD = 0.7 * 2;
  const pS = 0.35 * 2;
  const vP = 0.05 * 2;
  const pP = 2 * 2 * 0.05;
  // Örnek 3: uygulamadaki kısa devre (pil 0,3 Ω, sigorta 0,05 Ω, ampermetre 0,01 Ω, anahtar 1 mΩ, 5 kablo × 1 mΩ)
  const rSc = 0.3 + 0.05 + 0.01 + 0.001 + 5 * 0.001;
  const iSc = (9 - 1) / rSc;
  const pBat = iSc * iSc * 0.3;
  return { iN, lo, hi, fuse, ratio, pD, pS, vP, pP, rSc, iSc, pBat };
})();

const vSketch = (s, x, y) => `<g transform="rotate(90 ${x} ${y})">${s}</g>`;

const coil = (x, y, n = 4) => `<path class="sk-s" d="M${x} ${y}${' a6 6 0 0 1 12 0'.repeat(n)}"/>`;

export const THEORY = {
  'l10-pil': [
      { h: 'Neden önemli?' },
      { box: 'life', text: 'Telefonun “%20 kaldı” dediğinde pilde kalan yükü tahmin ediyor. Taşınabilir bir projede sen de soracaksın: pil devremi kaç saat çalıştırır, kaç saatte dolar, dolarken güvende miyim?' },
      { h: 'Kapasite: mAh' },
      { p: 'Pilin kapasitesi **mAh** (miliamper-saat) ile verilir: 2000 mAh’lik pil 100 mA’i yaklaşık 20 saat, 1 A’i 2 saat verebilir. Gerçekte yüksek akımda kapasite düşer ve pil hiçbir zaman tam 0’a kadar kullanılmaz; hesapta **%80** pay bırakılır.' },
      { p: 'Akım saniyede geçen yüktür; süreyle çarpınca toplam yük çıkar (1 mAh = 3,6 coulomb). Pil bir **su deposu** gibidir: kapasite hacim, akım musluğun debisi. Benzetme iki yerde bozulur: depo boşaldıkça basınç (gerilim) düşer ve musluğu çok açarsan alabildiğin toplam su azalır.' },
      { formula: 't (saat) = kapasite (mAh) / akım (mA) × 0,8', where: 'Enerji: Wh = V × Ah. 3,7 V 2000 mAh = 7,4 Wh.' },
      { fig: plot({ series: [{ fn: liionOcv, label: 'tipik Li-ion (yaklaşık)' }, { fn: simOcv, label: 'simülatör, 3,7 V etiket', dash: true }], x0: 0, x1: 1, y0: 2.8, y1: 4.3, xlabel: 'Kullanılan kapasite (0 = dolu, 1 = boş)', ylabel: 'Pil gerilimi (V)', hlines: [{ y: 3.7, label: 'nominal 3,7 V' }] }), caption: 'Li-ion hücre doluyken 4,2 V’tur, uzun süre 3,6–3,9 V arasında yavaşça iner, sonunda çöker. 3,7 V bu eğrinin ortalamasıdır (nominal gerilim). Kesik çizgi simülatörün “gerçekçi boşalma” modelidir: basit bir doğru ve sonda çöküş.' },
      { h: 'Li-ion nasıl şarj edilir? (CC/CV)' },
      { p: 'Boş pile doğrudan 4,2 V bağlarsan, aradaki fark küçük iç dirençten çok büyük akım geçirir. Bu yüzden şarj iki evrelidir. **Sabit akım (CC)** evresinde şarj devresi akımı ayarlanan değerde tutar, pilin gerilimi yavaşça yükselir. 4,2 V’a ulaşınca **sabit gerilim (CV)** evresi başlar: gerilim sabit tutulur, pil doldukça akım kendiliğinden azalır.' },
      { fig: plot({ series: [{ fn: (t) => (t < 60 ? 1 : Math.exp(-(t - 60) / 25)), label: 'akım (A)' }, { fn: (t) => (t < 60 ? 3.2 + t / 60 : 4.2) / 4.2, label: 'gerilim (÷4,2 V)', dash: true }], x0: 0, x1: 150, y0: 0, y1: 1.1, xlabel: 'Süre (dk)', ylabel: 'oran' }), caption: 'Önce sabit akım (CC) ile gerilim 4,2 V’a çıkar, sonra sabit gerilim (CV) evresinde akım azalır; ~%10’a düşünce şarj biter.' },
      { list: ['TP4056 bu işi tek çipte yapar: 5 V USB girişi, 4,2 V bitiş gerilimi (datasheet sürümüne göre ±%1–1,5).', 'Şarj akımı **Rprog** direnciyle seçilir: 1,2 kΩ → 1 A, 10 kΩ → 130 mA.', 'Korumalı modüller (DW01 koruma çipli) pili yaklaşık 2,4–2,5 V altına inmekten, aşırı akımdan ve kısa devreden de korur.'] },
      { table: { head: ['Rprog', 'Şarj akımı', '2000 mAh pil için'], rows: [['1,2 kΩ', '1 A', '0,5C'], ['2,4 kΩ', '0,5 A', '0,25C'], ['10 kΩ', '130 mA', '0,065C']] } },
      { p: '**C oranı**: 1C, pili 1 saatte dolduracak akımdır. TP4056 **doğrusal** bir şarj çipidir: 5 V ile pil gerilimi arasındaki fark × şarj akımı, çipte ısıya dönüşür.' },
      { fig: plot({ series: [{ fn: (v) => tpI(v, 1), label: 'ayar 1 A' }, { fn: (v) => tpI(v, 0.5), label: 'ayar 0,5 A' }], x0: 3, x1: 4.3, y0: 0, y1: 1.1, xlabel: 'Pil uçlarındaki gerilim (V)', ylabel: 'Şarj akımı (A)', vlines: [{ x: 4.2, label: '' }] }), caption: 'Simülatördeki TP4056: akım yalnız pil uçlarındaki gerilime bağlıdır; ~3,9 V’a kadar ayara yakın, sonra azalır, 4,2 V’ta sıfırdır. Gerçek çipte CC’den CV’ye geçiş daha keskindir.' },
      { example: { title: 'Örnek 1: 18650 ile çalışma süresi', q: `${P.cap1} mAh, 3,7 V’luk bir 18650 pil ortalama ${P.i1} mA çeken bir ESP32 projesini besliyor. %80 kullanılabilir kapasiteyle kaç saat çalışır, pilde kaç Wh enerji var?`, given: [`kapasite ${P.cap1} mAh`, `I = ${P.i1} mA`, 'V = 3,7 V'], steps: [`Kullanılabilir kapasite: ${P.cap1} × 0,8 = ${P.cap1 * 0.8} mAh.`, `Süre: ${P.cap1 * 0.8} / ${P.i1} = ${fmt(P.h1, 1)} saat.`, `Enerji: 3,7 V × ${fmt(P.cap1 / 1000, 0)} Ah = ${fmt(P.wh1, 1)} Wh.`], result: `Yaklaşık ${fmt(P.h1, 1)} saat; pilde ${fmt(P.wh1, 1)} Wh enerji var.`, verify: [P.h1, 10.909, 0.001] } },
      { example: { title: 'Örnek 2: şarj süresi ve TP4056’nın ısısı', q: `Uygulamadakine benzer bir düzenek: 5 V USB, 1 A’e ayarlı TP4056 ve iç direnci 0,08 Ω olan bir pil. Bu kez pil ${fmt(P.cap2 / 1000, 1)} Ah ve boşa yakın, 3,2 V. Boştan kabaca kaç saatte dolar? Şarjın başında çipte kaç W ısı oluşur?`, steps: [`Kayıpsız süre: ${fmt(P.cap2 / 1000, 1)} Ah / 1 A = ${fmt(P.tIdeal, 1)} saat.`, `CV evresi süreyi uzatır; kaba kural %25 eklemek: ≈ ${fmt(P.tReal, 1)} saat.`, `Pil uçlarında, iç dirençteki düşümle: 3,2 + 1 × 0,08 = ${fmt(P.vb1)} V.`, `Çipteki ısı: (5 − ${fmt(P.vb1)}) × 1 = ${fmt(P.pChip1)} W; verim yalnız ${fmt(P.vb1)} / 5 ≈ ${pct(P.effChg)}.`, `Aynı pil 0,5 A ile: (5 − ${fmt(P.vbH)}) × 0,5 = ${fmt(P.pChipH)} W. Isı yarıdan fazla azalır.`], result: `Yaklaşık ${fmt(P.tReal, 1)} saatte dolar; boş pilde çip başta ${fmt(P.pChip1)} W ısıtır. Simülatör 1,5 W üstünde uyarı verir.`, verify: [P.pChip1, 1.72, 0.001] } },
      { example: { title: 'Örnek 3: güneş paneliyle enerji bütçesi', q: `Bahçedeki bir sensör 3,7 V, 2000 mAh’lik Li-ion pilden ortalama ${P.iLoad} mA çekiyor. 1 W, 6 V’luk bir panel tam güneşte (1000 W/m²) diyot üzerinden pile yaklaşık ${fmt(P.iPanel, 1)} A veriyor. Günde ${P.sunH} saatlik eşdeğer tam güneşle bütçe tutar mı? Hiç güneş olmazsa pil kaç gün dayanır?`, steps: ['**Eşdeğer tam güneş saati**, günün bütün ışığını 1000 W/m²’lik saatlere çevirir; panel akımı ışıkla orantılı olduğu için doğrudan çarpılır.', `Günlük tüketim: ${P.iLoad} mA × 24 saat = ${P.use} mAh.`, `Günlük üretim: ${P.iPanel * 1000} mA × ${P.sunH} saat = ${P.harvest} mAh. Fark +${P.harvest - P.use} mAh: güneşli günlerde pil dolar.`, `Kışın günde 2 saatlik eşdeğer güneşte üretim ${P.harvestWinter} mAh’e iner ve tüketimin altında kalır: bütçe eksiye döner.`, `Güneşsiz dayanma: 2000 × 0,8 / ${P.use} = ${fmt(P.autonomy, 1)} gün.`], result: `Yazın bütçe artıda, kışın eksiye döner; pil güneşsiz ${fmt(P.autonomy, 1)} gün dayanır. Dikkat: yalnız diyot şarjı 4,2 V’ta durdurmaz; gerçek projede şarj denetleyicisi kullan.`, verify: [P.autonomy, 3.333, 0.001] } },
      { box: 'warn', text: 'Li-ion pili 4,2 V’un üstüne şarj etmek, kısa devre etmek ya da delmek yangına yol açabilir. Daima koruma devreli pil ya da modül kullan; şişmiş pili hemen kullanmayı bırak.' },
      { box: 'tip', text: 'Kural: şarj akımı en fazla **1C** (2000 mAh pil için 2 A). Daha düşük akım (0,5C) pil ömrünü uzatır.' },
      { h: 'Sık yapılan hatalar ve gerçek dünya' },
      { box: 'mistake', text: '3,7 V’u “dolu pil gerilimi” sanmak: dolu Li-ion 4,2 V’tur, 3,7 V boşalma boyunca ortalamadır. Seri bağlantıda gerilim, paralelde mAh toplanır.' },
      { box: 'mistake', text: 'TP4056 modülünde pil ile yükün yerini karıştırmak: pil B+/B−’ye, yük OUT+/OUT−’ye gelir; koruma devresi aradadır.' },
      { box: 'note', title: 'Simülatörde', text: 'Uygulamadaki pilde “gerçekçi boşalma” kapalıdır: pil iç dirençli sabit bir kaynaktır, şarj olurken gerilimi yükselmez; dolmuş pili gerilimini 4,2 V yaparak taklit edersin. Ayar açılınca simülatör çekilen yükü sayar, gerilimi kesik çizgi gibi düşürür, iç direnci artırır. Yüksek akımda kapasite kaybı, sıcaklık, yaşlanma ve TP4056’nın 2,9 V altındaki ön şarj evresi modellenmez. Her kablo 1 mΩ’dur.' },
      { recap: ['Süre (saat) ≈ kapasite (mAh) × 0,8 / akım (mA); farklı gerilimleri Wh = V × Ah ile karşılaştır.', 'Li-ion şarjı: önce sabit akım (CC), 4,2 V’ta sabit gerilim (CV); akım ayarın onda birine inince biter.', 'TP4056’da akımı Rprog seçer; 0,5C–1C arası pile uygundur.', 'TP4056 doğrusal çalışır: (V_giriş − V_pil) × I kadar ısı üretir.', 'Güneş bütçesi: günlük üretim (akım × eşdeğer güneş saati) tüketimi geçmeli; güneşsiz günlere pay bırak.', 'Li-ion pil 4,2 V’u aşmamalı ve kısa devre edilmemeli; korumalı pil ya da modül kullan.'] },
      { check: [{ q: '1,5 V 2500 mAh bir AA pil mi, 3,7 V 1000 mAh bir Li-ion mu daha çok enerji depolar?', a: `AA: 1,5 × 2,5 = ${fmt(1.5 * 2.5)} Wh; Li-ion: 3,7 × 1 = ${fmt(3.7)} Wh. Neredeyse eşit: mAh tek başına enerjiyi söylemez.` }, { q: 'CV evresinde akım neden kendiliğinden azalır?', a: 'Uçlar 4,2 V’ta tutulur. Pilin iç gerilimi yükseldikçe aradaki fark küçülür; iç dirençten geçen akım bu farkla orantılıdır.' }, { q: '10 kΩ Rprog ile 2000 mAh pil boştan kabaca kaç saatte dolar?', a: `130 mA ile kayıpsız 2000 / 130 ≈ ${fmt(P.slow, 1)} saat; CV payıyla ${fmt(P.slow * 1.25, 0)} saat civarı. Güvenli ama çok yavaş.` }, { q: 'TP4056’yı 5 V yerine 9 V ile beslersen ne olur?', a: 'Çipin giriş sınırı aşılır: datasheet çalışma aralığını 4–8 V, mutlak en büyük değeri 8 V verir; modüller 5 V USB için tasarlanmıştır. Üstelik doğrusal çalıştığı için ısı (9 − V_pil) × I olur, kat kat artar. Çip bozulabilir.' }, { q: 'Güneşli sensörün pili iki bulutlu günde bitti. Bütçede neleri değiştirebilirsin?', a: 'Tüketimi azaltmak (uyku modu), pili büyütmek ya da daha güçlü panel seçmek.' }] },
    ],
  'l10-regulator': [
      { h: 'Neden önemli?' },
      { p: 'Arduino 5 V ister, adaptör 12 V verir; robotun pili 7,4 V, sensör 3,3 V ister. Gerilimi düşürmenin iki yolu var ve seçimin, pilin kaç saat dayanacağını ve parmağını yakan bir parça olup olmayacağını belirler.' },
      { h: 'Doğrusal regülatör (7805, AMS1117)' },
      { p: 'Doğrusal regülatör, giriş ile çıkış arasına **ayarlı bir direnç** gibi davranan bir transistör koyar. Çıkış akımı neyse giriş akımı da odur; aradaki gerilim farkı **ısıya** dönüşür.' },
      { p: 'Formül nereden geliyor? Regülatör yükle seri bağlıdır, aynı akımı taşırlar (artı regülatörün birkaç mA’lik kendi tüketimi, **I_q**). Girişten V_giriş × I güç gelir, yüke V_çıkış × I gider; fark regülatörde kalır. Verim bu iki gücün oranıdır: akım sadeleşir, gerilimlerin oranı kalır.' },
      { formula: 'P_ısı = (V_giriş − V_çıkış) × I     η = V_çıkış / V_giriş', where: '12 V → 5 V, 0,25 A: ısı = 7 × 0,25 = 1,75 W, verim ≈ %42.' },
      { p: 'Benzetme: doğrusal regülatör kısılmış bir vanadır. Vanadan geçen su miktarı aynı kalır, basınç farkı sürtünmeyle ısıya gider. Vana tamamen açıkken bile biraz basınç ister: giriş, çıkıştan en az **düşme gerilimi** (dropout) kadar yüksek olmalı. 7805 için ~2 V, AMS1117 gibi düşük düşümlü (LDO) modellerde ~1,1 V.' },
      { h: 'Anahtarlamalı düşürücü (buck, LM2596)' },
      { p: 'Buck dönüştürücü bir transistörü saniyede yüz binden fazla kez açıp kapar (LM2596: 150 kHz); bobin ve kondansatör bu darbeleri düzgün DC’ye çevirir. Enerji ısıya değil çıkışa aktarılır: verim tipik olarak **%75–95** arasıdır (LM2596 12 V → 5 V, 3 A’de datasheet’e göre ~%80; modern senkron buck çipleri %90’ı aşar). Giriş gücü ≈ çıkış gücü / verim olduğundan **giriş akımı çıkıştan azdır**.' },
      { fig: sketch(`${sym.battery(50, 85, '')}${sym.text(30, 89, 'V_g', 'sk-t')}${sym.wire([[50, 60], [50, 35], [70, 35]])}${sym.switch(95, 35, 'S')}${sym.wire([[120, 35], [175, 35]])}${sym.dot(150, 35)}${sym.wire([[150, 35], [150, 60]])}<g transform="rotate(180 150 85)">${sym.diode(150, 85, '', true)}</g>${sym.text(164, 89, 'D', 'sk-t', 'start')}${sym.wire([[150, 110], [150, 135]])}${coil(175, 35)}${sym.text(199, 22, 'L', 'sk-t')}${sym.wire([[223, 35], [330, 35], [330, 60]])}${sym.dot(260, 35)}${sym.wire([[260, 35], [260, 60]])}${sym.cap(260, 85, 'C', true)}${sym.wire([[260, 110], [260, 135]])}${sym.resistor(330, 85, 'yük', true)}${sym.wire([[330, 110], [330, 135], [50, 135], [50, 110]])}${sym.dot(150, 135)}${sym.dot(260, 135)}${sym.text(295, 27, 'V_çıkış', 'sk-t')}`, 380, 150), caption: 'Buck dönüştürücü: S kapalıyken bobin girişten enerji alır; S açılınca bobin akımını sürdürür ve akım diyot (D) üzerinden döner. Kondansatör dalgalanmayı süzer. S’nin kapalı kaldığı oran (doluluk, D) idealde V_çıkış / V_giriş’tir.' },
      { formula: 'I_giriş = (V_çıkış × I_çıkış) / (η × V_giriş)', where: 'P_giriş = P_çıkış / η’dan gelir; η = 0,85 → %85. Giriş gerilimi arttıkça giriş akımı azalır.' },
      { p: 'Benzetme: buck bisikletin vitesi gibidir; kuvvet (gerilim) azalır, devir (akım) artar, iş neredeyse aynı kalır. Bozulduğu yer: vites sürekli kavrar, buck ise sürekli açıp kapanır ve çıkışta küçük bir dalgalanma (ripple) bırakır.' },
      { fig: sketch(`${ARROW_DEF}${sym.box(60, 60, 70, 36, '12 V')}${sym.box(190, 60, 90, 36, 'anahtar+L+C')}${sym.box(320, 60, 70, 36, '5 V yük')}${sym.arrow(97, 60, 143, 60, '')}${sym.arrow(237, 60, 283, 60, '')}${sym.text(190, 110, 'P_giriş ≈ P_çıkış / η', 'sk-t')}`, 380, 125) },
      { fig: plot({ series: [{ fn: (v) => (5 / v) * 100, label: 'doğrusal (7805)' }, { fn: () => 85, label: 'buck (%85)', dash: true }], x0: 7, x1: 24, y0: 0, y1: 120, ticksY: [0, 20, 40, 60, 80, 100], xlabel: 'Giriş gerilimi (V), çıkış 5 V', ylabel: 'Verim (%)', marks: [{ x: 9, y: G.eff1 * 100, label: `9 V: ${pct(G.eff1)}` }] }), caption: 'Doğrusal regülatörün verimi girişle ters orantılı düşer; buck’ın verimi geniş bir aralıkta yüksek kalır. Giriş çıkışa yakınken fark küçüktür.' },
      { table: { head: ['Özellik', 'Doğrusal (7805)', 'Buck (LM2596)'], rows: [['Verim (12→5 V)', '~%42', '~%85'], ['Isı', 'Yüksek (soğutucu gerekir)', 'Düşük'], ['Gürültü', 'Çok temiz', 'Anahtarlama dalgalanması'], ['Maliyet / parça', 'Tek parça, ucuz', 'Bobin, diyot, kondansatör']] } },
      { h: 'Isı ve sıcaklık' },
      { p: 'Isıya dönüşen güç çipin sıcaklığını yükseltir. Datasheet’teki **ısıl direnç** R_θJA, her watt için çipin ortamdan kaç derece ısındığını söyler. Soğutucusuz TO-220 kılıflı 7805 için yaklaşık 65 °C/W’tır; çipin içi 125 °C’ı geçmemelidir.' },
      { formula: 'T_çip = T_ortam + P_ısı × R_θJA' },
      { example: { title: 'Örnek 1: 7805 ne kadar ısınır?', q: '9 V’luk adaptörden 7805 ile 5 V’ta 0,3 A çeken bir devre besleniyor. Isı gücünü, verimi ve soğutucusuz çip sıcaklığını bul (ortam 25 °C, R_θJA = 65 °C/W).', steps: [`Isı: (9 − 5) × 0,3 = ${fmt(G.p1, 1)} W.`, `Verim: 5 / 9 ≈ ${pct(G.eff1)}.`, `Sıcaklık artışı: ${fmt(G.p1, 1)} × 65 = ${fmt(G.dT1, 0)} °C. Çip: 25 + ${fmt(G.dT1, 0)} = ${fmt(G.tj1, 0)} °C.`], result: `Çip yaklaşık ${fmt(G.tj1, 0)} °C: sınırın altında ama dokunulmayacak kadar sıcak. Küçük bir soğutucu ömrü uzatır.`, verify: [G.tj1, 103, 0.001] } },
      { example: { title: 'Örnek 2: aynı yük, iki çözüm', q: 'Uygulamadaki gibi 12 V kaynak var, ama yük bu kez 5 V’ta 1 A çekiyor. 7805 ve %85 verimli buck için giriş akımını ve kaybı karşılaştır.', steps: [`7805: giriş akımı ≈ 1 A, ısı (12 − 5) × 1 = ${fmt(G.plin2, 0)} W. Soğutucusuz 7805 bunu taşıyamaz.`, `Buck: P_çıkış = 5 × 1 = ${fmt(G.pout2, 0)} W, P_giriş = ${fmt(G.pout2, 0)} / 0,85 = ${fmt(G.pin2)} W.`, `Giriş akımı: ${fmt(G.pin2)} / 12 = ${fmt(G.iin2)} A. Kayıp: ${fmt(G.pin2)} − ${fmt(G.pout2, 0)} = ${fmt(G.ploss2)} W.`, `İdeal doluluk oranı: D ≈ 5 / 12 = ${pct(G.duty2)}.`], result: `Buck kaynaktan ${fmt(G.iin2)} A çeker ve ${fmt(G.ploss2)} W ısıtır; 7805 ise 1 A çeker ve ${fmt(G.plin2, 0)} W ısıtır.`, verify: [G.iin2, 0.4902, 0.001] } },
      { example: { title: 'Örnek 3: karar pil ömründe', q: 'İki hücreli Li-ion paket (7,4 V, 2000 mAh) 3,3 V’ta 200 mA çeken bir devreyi besleyecek. İki regülatörün de kendi tüketimi 5 mA. LDO ve %85 verimli buck ile pil ömrünü (%80 kullanılabilir) karşılaştır.', steps: [`LDO: pil akımı 200 + 5 = ${G.iLdo} mA → 1600 / ${G.iLdo} = ${fmt(G.hLdo, 1)} saat.`, `Buck: (3,3 × 0,2) / (0,85 × 7,4) = ${fmt(G.iBuck - 5, 0)} mA, I_q ile ${fmt(G.iBuck, 0)} mA.`, `Ömür: 1600 / ${fmt(G.iBuck, 0)} = ${fmt(G.hBuck, 1)} saat.`], result: `Buck pil ömrünü ${fmt(G.hLdo, 1)} saatten ${fmt(G.hBuck, 1)} saate, yaklaşık ${fmt(G.hBuck / G.hLdo, 1)} katına çıkarır.`, verify: [G.hBuck, 14.55, 0.002] } },
      { box: 'tip', text: 'Küçük akımlarda ya da giriş–çıkış farkı azken (ör. 5 V → 3,3 V, 50 mA) doğrusal regülatör idealdir. Pil ile çalışan ya da büyük fark/akım olan tasarımlarda buck seç.' },
      { h: 'Sık yapılan hatalar ve gerçek dünya' },
      { box: 'mistake', text: '7805’i 6 V ile besleyip 5 V beklemek: düşme gerilimi yüzünden çıkış ~4 V’a iner. Simülatörde de 6 V girişte 7805 yaklaşık 4 V, LM2596 yaklaşık 4,5 V verir (o da en az 1,5 V fark ister).' },
      { box: 'mistake', text: 'Buck modülünü ayarını ölçmeden Arduino’ya bağlamak. Trimpotun konumu belli değildir; önce yüksüz ayarla, multimetreyle doğrula, sonra bağla.' },
      { box: 'note', title: 'Simülatörde', text: '7805 modelinde düşme gerilimi 2 V, kendi tüketimi ~5 mA’dir; 1,5 W’ın üstünde uyarı verir. Isıl modeli 2 W anma gücüne göre çalışır: sürekli ~3 W’ın üstünde duman, ~6 W’ın üstünde yanma. Sıcaklık (°C) ve soğutucu modellenmez. LM2596’nın verimi yükten bağımsız %85 alınır (gerçekte hafif yükte düşer); anahtarlama dalgalanması modellenmez, çıkış düz DC’dir. Her kablo 1 mΩ’dur.' },
      { recap: ['Doğrusal regülatör: I_giriş ≈ I_çıkış; ısı (V_giriş − V_çıkış) × I, verim ≈ V_çıkış / V_giriş.', 'Doğrusal regülatör giriş–çıkış arasında en az düşme gerilimi ister (7805: ~2 V).', 'Buck: P_giriş = P_çıkış / η; yüksek girişte giriş akımı çıkıştan küçüktür.', 'Çip sıcaklığı = ortam + P × R_θJA; sınırı aşıyorsa soğutucu ya da buck.', 'Küçük akım, küçük fark, temiz besleme → doğrusal; pil, büyük fark ya da akım → buck.'] },
      { check: [{ q: '7805’e 7 V verilirse verim yaklaşık kaçtır, neden daha aşağı inemezsin?', a: `5 / 7 ≈ ${pct(5 / 7)}. Düşme gerilimi ~2 V olduğu için 7 V’un altında çıkış 5 V’u tutamaz.` }, { q: 'Buck’ın çıkış akımı 2 A, giriş akımı 0,5 A. Bu enerjinin korunumunu bozar mı?', a: 'Hayır, akım değil güç korunur: ör. 24 V × 0,5 A = 12 W girer, 5 V × 2 A = 10 W çıkar; fark ısıdır.' }, { q: 'Regülatörün kendi tüketimi (I_q) ne zaman önemli olur?', a: 'Yük akımı çok küçükken: 0,1 mA ile uyuyan bir devrede 5 mA’lik I_q pilin asıl tüketicisi olur. Pilli cihazlarda düşük I_q’lu regülatör seçilir.' }, { q: 'Ses ya da hassas ölçüm devresi için neden çoğu zaman doğrusal regülatör seçilir?', a: 'Çıkışında anahtarlama dalgalanması yoktur. Buck’ın yüz kHz düzeyindeki dalgalanması ses ve ölçüm devrelerine gürültü olarak sızabilir.' }, { q: 'R_θJA = 50 °C/W olan regülatör 40 °C ortamda 125 °C’ı geçmeden en çok kaç W harcayabilir?', a: `(125 − 40) / 50 = ${fmt(85 / 50, 1)} W.` }] },
    ],
  'l10-mosfet': [
      { h: 'Neden MOSFET?' },
      { p: 'Arduino pini en fazla ~20 mA verir ve 5 V’tur. 12 V’luk bir fan, LED şerit ya da selenoid için **düşük taraf (low-side) anahtar** kullanılır: yük + beslemeye, MOSFET yükün altına (GND tarafına) konur. Gate’e 5 V gelince MOSFET iletir.' },
      { box: 'life', text: 'Bilgisayar fanları, LED şerit denetleyicileri, 3B yazıcının ısıtıcı tablası: hepsinde denetleyici pini bir MOSFET’in gate’ini sürer, büyük akımı MOSFET taşır.' },
      { h: 'MOSFET nasıl çalışır?' },
      { p: 'MOSFET’in üç ucu vardır: **gate** (kapı), **drain** (akaç) ve **source** (kaynak). Gate, kanaldan ince bir yalıtkanla ayrılmıştır; gate’e gerilim verince oluşan elektrik alanı drain–source arasını iletken yapar. Gate’ten DC akım akmaz: MOSFET **gerilimle** kontrol edilir, BJT transistör ise baz akımıyla.' },
      { p: 'Gate–source gerilimi **eşik gerilimi** V_GS(th)’nin altındayken MOSFET kapalıdır. Eşik, açılmanın başladığı noktadır, tam iletim değil: tam iletim için gate eşiğin epey üstünde olmalı. Tam iletimde drain–source arası küçük bir direnç gibidir: **R_DS(on)**.' },
      { p: 'Benzetme: gate bir vananın kolu; çevirmek için kuvvet (gerilim) gerekir ama tutarken enerji harcamazsın. Bozulduğu yer: gate aslında küçük bir kondansatördür; her açma–kapamada dolup boşalır, bu da kısa bir akım darbesi demektir.' },
      { fig: sketch(`${sym.wire([[200, 15], [200, 35]])}${sym.text(200, 12, '+12 V', 'sk-t')}${sym.box(200, 55, 60, 32, 'FAN')}${sym.wire([[200, 71], [200, 95]])}${sym.box(200, 112, 50, 32, 'D-S')}${sym.ground(200, 128)}${sym.wire([[90, 112], [175, 112]])}${sym.resistor(120, 112, '220 Ω')}${sym.text(60, 116, 'pin 9', 'sk-t')}${sym.text(290, 55, 'diyot ters paralel', 'sk-t')}`, 380, 150), caption: 'Düşük taraf anahtar: yük üstte, MOSFET altta; gate’e seri direnç, gate–GND arası 10 kΩ.' },
      { h: 'Doğru parçaları seçmek' },
      { list: ['**Lojik seviyeli** MOSFET seç (IRLZ44N, “L” harfi): 5 V gate geriliminde tam iletir (3,3 V’ta yalnız kısmen). IRFZ44N gibi standart modeller 10 V ister ve 5 V’ta ısınır.', '**Gate direnci** (100–220 Ω): açma anındaki akım darbesini sınırlar.', '**Pull-down** (10 kΩ gate–GND): Arduino açılırken pin boştayken yük kendiliğinden çalışmasın.', '**Flyback diyotu:** motor/fan/röle bobinlerinde kapama darbesini söndürür.'] },
      { table: { head: ['Özellik', 'IRLZ44N', 'IRFZ44N', '2N7000'], rows: [['Tür', 'Lojik seviyeli güç', 'Standart güç', 'Küçük sinyal'], ['V_GS(th)', '1–2 V', '2–4 V', '0,8–3 V'], ['R_DS(on)', '0,025 Ω (5 V’ta)', '0,0175 Ω (10 V’ta)', 'en çok 5 Ω'], ['Sürekli akım', '47 A', '49 A', '0,2 A'], ['5 V pinle', 'Uygun', 'Tam açılmaz', 'Küçük yükler']] } },
      { formula: 'P_MOSFET = I² × R_DS(on)', where: 'IRLZ44N: R_DS(on) ≈ 0,025 Ω. 0,11 A → 0,3 mW; 5 A → 0,6 W.' },
      { fig: plot({ series: [{ fn: (i) => i * i * 0.025, label: 'P = I² × 0,025 Ω' }], x0: 0, x1: 10, y0: 0, y1: 2.6, xlabel: 'Drain akımı (A)', ylabel: 'MOSFET ısısı (W)', marks: [{ x: 3, y: M.p3, label: `3 A: ${fmt(M.p3, 3)} W` }] }), caption: `Isı akımın karesiyle büyür: 3 A’den 10 A’e çıkınca akım ${fmt(10 / 3, 1)} kat, ısı ${fmt(M.p10 / M.p3, 0)} kat artar.` },
      { example: { title: 'Örnek 1: uygulama devresinde gate gerilimi', q: 'Uygulamada pin 9, 220 Ω üzerinden gate’e bağlı; gate ile source (GND) arasında 10 kΩ var. Pin HIGH (5 V) iken gate gerilimi kaç V olur? Açma anında pinden en çok kaç mA çekilir?', steps: [`Gate DC akım çekmez; 220 Ω ile 10 kΩ bir gerilim bölücüdür: V_G = 5 × 10 / 10,22 = ${fmt(M.vg)} V.`, `Bu, IRLZ44N’in eşiğinin (1–2 V) çok üstünde: MOSFET tam iletir.`, `Açma anında boş gate kondansatörü kısa devre gibidir: I = 5 / 220 = ${fmt(M.ipk, 1)} mA. Darbe nanosaniyeler sürer; direnç olmasa yalnız pinin iç direnci sınırlardı.`, `Sürekli durumda pull-down’dan akan: 5 / 10,22 kΩ = ${fmt(M.ipd)} mA.`], result: `Gate ${fmt(M.vg)} V’ta; pin açma anında en çok ${fmt(M.ipk, 1)} mA, sonra yalnız ${fmt(M.ipd)} mA verir.`, verify: [M.vg, 4.892, 0.001] } },
      { example: { title: 'Örnek 2: LED şerit için ısı hesabı', q: '12 V’ta 3 A çeken bir LED şerit IRLZ44N ile sürülecek (R_DS(on) = 0,025 Ω; soğutucusuz R_θJA = 62 °C/W). MOSFET’in ısısını ve sıcaklık artışını bul. Şerit 10 A çekseydi?', steps: [`P = 3² × 0,025 = ${fmt(M.p3, 3)} W; artış ${fmt(M.p3, 3)} × 62 ≈ ${fmt(M.dT3, 0)} °C. Soğutucusuz rahat çalışır.`, `10 A: P = 10² × 0,025 = ${fmt(M.p10, 1)} W; artış ${fmt(M.dT10, 0)} °C.`, `25 °C ortamda çip ${fmt(25 + M.dT10, 0)} °C olur ve 175 °C sınırını aşar.`], result: `3 A’de soğutucu gerekmez; 10 A’de soğutucu şart.`, verify: [M.p3, 0.225, 0.001] } },
      { h: 'Sık yapılan hatalar ve gerçek dünya' },
      { box: 'mistake', text: 'N-kanal MOSFET’i yükün **üstüne** (yüksek taraf) koymak düzgün çalışmaz: gate’in source’tan yüksek olması gerekir, ama source yükle birlikte yükselir ve gate geriliminin eşik kadar altında kalır. Yük tam gerilimi alamaz, MOSFET ısınır. Yüksek taraf için P-MOSFET ya da sürücü entegresi kullanılır.' },
      { box: 'mistake', text: 'GND’leri birleştirmemek: gate gerilimi source’a göre ölçülür. Arduino GND’si 12 V kaynağın eksisine bağlı değilse V_GS tanımsızdır; MOSFET açılmaz ya da rastgele davranır.' },
      { box: 'tip', text: '`analogWrite` (PWM) ile gate sürülürse fan hızı ya da LED parlaklığı ayarlanır. Motorlarda PWM frekansı duyulabilir vızıltı yaparsa frekansı yükseltmek gerekir.' },
      { box: 'note', title: 'Simülatörde', text: `MOSFET basit bir eşik + kare yasası modeliyle çözülür (IRLZ44N: eşik 2 V). ${fmt(M.vg, 1)} V gate geriliminde direnci datasheet’teki 0,025 Ω değil, yaklaşık ${fmt(M.rSim, 3)} Ω çıkar; hesap adımlarında datasheet değerini kullan. Gövde diyotu modellenir; gate kapasitesi ve anahtarlama kayıpları modellenmez. Fan endüktans içermez, kapama darbesi oluşmaz: diyot gerçek devre içindir. Her kablo 1 mΩ’dur.` },
      { recap: ['Düşük taraf anahtar: yük + beslemede, MOSFET yük ile GND arasında.', 'MOSFET gerilimle sürülür; V_GS(th) açılmanın başlangıcıdır, tam iletim değil.', '5 V pinle lojik seviyeli MOSFET (IRLZ44N) kullan.', 'Gate direnci açma darbesini sınırlar, pull-down boştaki gate’i kapalı tutar.', 'Isı = I² × R_DS(on): akım iki katına çıkınca ısı dört katına çıkar.', 'Bobinli yüklerde ters paralel diyot şart; GND’ler ortak olmalı.'] },
      { check: [{ q: 'Gate DC akım çekmiyorsa neden seri direnç koyarız?', a: 'Gate bir kondansatördür; açma anında boşken kısa devre gibi davranır. Direnç bu darbeyi ve kablolardaki salınımı sınırlar.' }, { q: 'IRLZ44N’i 3,3 V’luk ESP32 pininden süreceksin. Neye dikkat edersin?', a: 'R_DS(on) 4 V ve 5 V için verilir; 3,3 V’ta direnç daha büyüktür. Küçük akımda iş görür; büyük akımda 3,3 V için tanımlı bir MOSFET ya da gate sürücüsü seç.' }, { q: 'Fana paralel diyot ters takılırsa ne olur?', a: 'MOSFET açılınca diyot ileri yönde kaynağa bağlanır: fanın yerine diyottan çok büyük akım geçer, diyot ya da MOSFET yanar. Katot + beslemeye bakmalı.' }, { q: 'BJT yerine MOSFET seçmenin 5 A’deki avantajı?', a: `BJT doyumda ~0,2 V düşürür (1 W) ve onlarca mA baz akımı ister. MOSFET’te 5 × 0,025 = ${fmt(5 * 0.025, 3)} V düşer (${fmt(25 * 0.025, 3)} W) ve DC gate akımı yoktur.` }] },
    ],
  'l10-hkopru': [
      { h: 'Neden H?' },
      { box: 'life', text: 'Robot süpürgeler, RC arabalar, elektrikli kapı ve perde motorları H-köprüyle iki yönde sürülür.' },
      { p: 'Motorun yönünü değiştirmek için uçlarındaki gerilimin **yönünü** çevirmek gerekir. Dört anahtar H harfi şeklinde dizilir: çapraz iki anahtar kapalıyken akım bir yönde, öbür çapraz çift kapalıyken ters yönde akar.' },
      { fig: sketch(`${sym.wire([[80, 20], [300, 20]])}${sym.wire([[80, 140], [300, 140]])}${sym.text(190, 14, '+V', 'sk-t')}${sym.box(80, 50, 40, 26, 'S1')}${sym.box(300, 50, 40, 26, 'S2')}${sym.box(80, 110, 40, 26, 'S3')}${sym.box(300, 110, 40, 26, 'S4')}${sym.wire([[80, 63], [80, 97]])}${sym.wire([[300, 63], [300, 97]])}${sym.box(190, 80, 60, 30, 'M')}${sym.wire([[80, 80], [160, 80]])}${sym.wire([[220, 80], [300, 80]])}${sym.ground(190, 140)}`, 380, 165), caption: 'S1 + S4 kapalı → ileri; S2 + S3 kapalı → geri. Aynı taraftaki iki anahtar (S1 + S3) asla birlikte kapanmamalı: kısa devre!' },
      { p: 'Dört anahtarın anlamlı dört durumu var. Çapraz çift akımı motordan bir yönde geçirir. İki alt (ya da iki üst) anahtar birlikte kapanırsa motorun iki ucu aynı noktaya bağlanır: dönen motor jeneratör gibi çalışır, ürettiği akım kendi sargısında dolaşır ve motor çabuk durur (**fren**). Hiçbir anahtar kapalı değilse motor **serbest** kalır, sürtünmeyle yavaşça durur. Aynı taraftaki üst ve alt anahtar birlikte kapanırsa besleme doğrudan toprağa bağlanır: buna **shoot-through** denir.' },
      { table: { head: ['ENA', 'IN1', 'IN2', 'Motor A'], rows: [['1', '1', '0', 'İleri'], ['1', '0', '1', 'Geri'], ['1', '0', '0', 'Fren (iki uç GND’de)'], ['1', '1', '1', 'Fren (iki uç +V’de)'], ['0', 'fark etmez', 'fark etmez', 'Serbest durma']] } },
      { h: 'Hız: PWM ve ortalama gerilim' },
      { p: '**ENA/ENB** pinlerine `analogWrite` ile PWM verilirse ortalama gerilim, dolayısıyla hız ayarlanır: 200/255 ≈ %78.' },
      { p: 'PWM (darbe genişlik modülasyonu) gerilimi hızla açıp kapar. Açık kalınan sürenin periyoda oranına **doluluk oranı** (D) denir. Motorun sargısı ve ataleti bu hızlı darbeleri süzer; motor ortalama gerilimi “hisseder”. Arduino Uno’da 5 ve 6 numaralı pinlerin PWM frekansı yaklaşık 980 Hz, diğerlerininki yaklaşık 490 Hz’dir.' },
      { formula: 'D = analogWrite değeri / 255     V_ort = D × V_motor' },
      { box: 'tip', text: 'Hazır L298N modüllerinde ENA ve ENB pinlerinin üstünde birer **jumper** takılı gelir: EN’i sürekli HIGH yapar ve motor hep tam hızda döner. Hızı PWM ile ayarlamak için jumper’ı çıkar, EN pinini Arduino’nun PWM çıkışına (Uno’da ~ işaretli 3, 5, 6, 9, 10, 11) bağla.' },
      { fig: plot({ series: [{ pts: pwmPts, label: 'pin çıkışı' }], x0: 0, x1: 3, y0: 0, y1: 14, xlabel: 'Süre (periyot)', ylabel: 'Gerilim (V)', hlines: [{ y: 12 * H.dPlot, label: `ortalama ${fmt(12 * H.dPlot, 1)} V` }] }), caption: `analogWrite(…, 100) ile 12 V’luk PWM: her periyodun ${pct(H.dPlot)}’u açık. Motor bu dalgayı ortalama ${fmt(12 * H.dPlot, 1)} V gibi görür.` },
      { h: 'Sürücü kaybı' },
      { box: 'warn', text: 'L298N eski bipolar transistörler kullanır: içinde **~2 V** kaybolur ve ısınır. 12 V kaynakla motora ~10 V ulaşır. Pille çalışan robotlarda TB6612FNG gibi MOSFET’li sürücüler daha verimlidir.' },
      { p: 'Kayıp nereden geliyor? Akım her zaman iki anahtardan geçer: biri üstte, biri altta. L298N’deki Darlington transistörler doyumda bile birer volt kadar düşürür; bu düşüm × akım kadar güç ısıya gider. MOSFET’li sürücülerde anahtar küçük bir direnç gibidir; düşüm akımla orantılıdır ama çok küçüktür.' },
      { table: { head: ['Özellik', 'L298N', 'TB6612FNG'], rows: [['Anahtar', 'Bipolar (Darlington)', 'MOSFET'], ['Motor gerilimi', '5–35 V (modül)', '2,5–13,5 V'], ['Akım / kanal', '2 A', '1,2 A (tepe 3,2 A)'], ['Düşüm (1 A’de)', '~2 V', '~0,5 V'], ['Soğutma', 'Büyük soğutucu', 'Genelde gerekmez']] } },
      { example: { title: 'Örnek 1: doluluk oranından ortalama gerilime', q: '`analogWrite(ENA, 180)` yazılıyor, motor beslemesi 12 V. Sürücü kaybını yok sayarak doluluk oranını ve ortalama gerilimi bul. Motorun 6 V görmesi için hangi değeri yazmalısın?', steps: [`D = 180 / 255 = ${pct(H.d1, 1)}.`, `V_ort = 12 × ${fmt(H.d1, 3)} = ${fmt(H.v1)} V.`, `6 V için D = 6 / 12 = 0,5 → 255 × 0,5 = 127,5; tam sayıya yuvarla: ${H.half}.`], result: `${pct(H.d1, 1)} doluluk, ortalama ${fmt(H.v1)} V; 6 V için analogWrite(ENA, ${H.half}).`, verify: [H.v1, 8.47, 0.001] } },
      { example: { title: 'Örnek 2: uygulama devresinde sürücü kaybı', q: 'Uygulamadaki motorların sargı direnci 20 Ω, besleme 12 V. Simülatörde L298N’in her anahtarı 1,6 Ω gibi davranır. Tam hızda (EN = 255) motor akımını, gerilimini ve sürücüdeki kaybı bul. İki anahtarı toplam 0,5 Ω olan MOSFET’li bir sürücüyle karşılaştır.', steps: [`Akım motordan ve iki anahtardan geçer: R = 20 + 2 × 1,6 = ${fmt(H.rL, 1)} Ω.`, `I = 12 / ${fmt(H.rL, 1)} = ${fmt(H.iL, 3)} A; motor gerilimi ${fmt(H.iL, 3)} × 20 = ${fmt(H.vmL)} V.`, `Sürücü kaybı: ${fmt(H.iL, 3)}² × 3,2 = ${fmt(H.pL)} W; verim ${pct(H.effL)}.`, `MOSFET’li: I = 12 / 20,5 = ${fmt(H.iM, 3)} A, kayıp ${fmt(H.pM)} W, verim ${pct(H.effM, 1)}.`], result: `L298N kanal başına ${fmt(H.pL)} W ısıtır ve motora ${fmt(H.vmL)} V bırakır; MOSFET’li sürücüde kayıp ${fmt(H.pM)} W.`, verify: [H.iL, 0.5172, 0.001] } },
      { h: 'Sık yapılan hatalar ve gerçek dünya' },
      { box: 'mistake', text: 'Motoru Arduino’nun 5V pininden beslemek. Motorun kalkış akımı kartın regülatörünü ve USB’yi zorlar, kart yeniden başlar. Motor beslemesi ayrı kaynaktan gelir; yalnız GND’ler birleştirilir.' },
      { box: 'mistake', text: 'Çok düşük PWM değeriyle motoru döndürmeye çalışmak: ortalama gerilim sürtünmeyi yenmeye yetmez, motor vızıldar ama dönmez. Kodda bir alt sınır (ör. 60–80) kullanılır.' },
      { box: 'note', title: 'Simülatörde', text: 'L298N’in her anahtarı 1,6 Ω’luk direnç gibi modellenir; düşüm akımla orantılıdır (gerçekte daha çok sabit bir gerilim gibidir). PWM normal çözümde ortalama olarak hesaplanır: motor gerilimi doluluk oranıyla orantılı çıkar. Tezgâhtaki motor geri EMF üretmez, sabit dirençli bir yük gibidir (robot dünyasında geri EMF eklenir). Her kablo 1 mΩ’dur.' },
      { recap: ['H-köprü: 4 anahtar; çapraz çiftler yönü belirler.', 'EN = 1 iken IN1 = IN2 fren; EN = 0 serbest durma.', 'Aynı taraftaki iki anahtar birlikte kapanmaz (shoot-through).', 'Hız: D = analogWrite / 255, V_ort = D × V.', 'L298N ~2 V kaybeder ve ısınır; MOSFET’li sürücüler daha verimlidir.'] },
      { check: [{ q: 'ENA’ya 0 verirsen motor ne yapar, EN = 1 iken IN1 = IN2 = 0 yaparsan ne yapar?', a: 'EN = 0: köprü kapanır, motor serbest kalır ve yavaşça durur. IN1 = IN2 = 0: iki uç GND’ye bağlanır, motor frenlenir ve çabuk durur.' }, { q: '`analogWrite(ENA, 64)` ile 12 V’ta motora ortalama kaç V düşer (kayıp yok)?', a: `64 / 255 ≈ ${fmt(64 / 255)} → 12 × ${fmt(64 / 255)} ≈ ${fmt((12 * 64) / 255, 1)} V.` }, { q: '7,4 V pille L298N kullanan robot neden yavaş kalır?', a: `Sürücü ~2 V düşürür, motora en çok ~${fmt(7.4 - 2, 1)} V ulaşır: pil geriliminin yaklaşık ${pct(2 / 7.4)} kadarı ısıya gider.` }, { q: '1 A geçerken sürücüde 2 V düşüyor. Sürücüde ne kadar güç ısıya gider?', a: '2 × 1 = 2 W. L298N’deki büyük soğutucu bu yüzden var.' }] },
    ],
  'l10-koruma': [
      { h: 'Neden önemli?' },
      { box: 'life', text: 'Ters takılan bir pil uzaktan kumandayı bir saniyede bozabilir; kısa devre olan bir araç kablosu yangın çıkarabilir. Koruma parçaları normal çalışmaya bir şey katmaz, ama kaza anında devreyi (ve seni) kurtarır.' },
      { h: 'Neler ters gidebilir?' },
      { list: ['**Kısa devre:** bir kablo ya da hatalı bağlantı kaynağı doğrudan toprağa bağlar; çok büyük akım kabloları ısıtır, pili yakar.', '**Ters bağlantı:** pil ya da adaptör ters takılır; entegreler, elektrolitik kondansatörler zarar görür.', '**Aşırı gerilim / darbe:** bobinli yükler, ESD, şebeke dalgalanması.'] },
      { fig: sketch(`${sym.battery(40, 90, '9 V')}${sym.wire([[40, 65], [40, 30], [63, 30]])}${sym.box(85, 30, 44, 16, '')}${sym.text(85, 16, 'F 0,5 A', 'sk-t')}${sym.wire([[107, 30], [130, 30]])}${sym.diode(155, 30, 'D')}${sym.wire([[180, 30], [203, 30]])}${sym.meter(215, 30, 'A')}${sym.wire([[227, 30], [330, 30], [330, 65]])}${sym.dot(260, 30)}${sym.wire([[260, 30], [260, 45]])}${sym.resistor(260, 70, '470 Ω', true)}${sym.led(260, 120, '', true)}${sym.wire([[260, 145], [260, 165]])}${vSketch(sym.switch(330, 90, ''), 330, 90)}${sym.wire([[330, 115], [330, 165], [40, 165], [40, 115]])}${sym.dot(260, 165)}`, 380, 180), caption: 'Uygulamadaki koruma zinciri: pil → sigorta (F) → ters polarite diyotu (D) → ampermetre → yük. Sağdaki anahtar kapanınca yükü kısa devre eder; akımı sınırlayan yalnız pilin iç direnci ve yoldaki küçük dirençler kalır.' },
      { h: 'Sigorta' },
      { p: 'Sigorta, belirli bir akımın üstünde **eriyen** ince bir teldir. Değeri normal çalışma akımının **1,5–2 katı** seçilir: normal akımda dayanır, kısa devrede hemen atar. Kendiliğinden düzelen **PTC (polyfuse)** sigortalar küçük cihazlarda yaygındır.' },
      { p: 'Sigorta neden atar? Teldeki güç I² × R’dir: akım iki katına çıkınca ısı dört katına çıkar ve tel erime sıcaklığına ulaşır. Isınma zaman alır: sigorta anma akımının biraz üstünde dakikalarca dayanır, on katında milisaniyeler içinde atar. **Hızlı** (F) sigortalar hassas elektroniği, **gecikmeli** (T) sigortalar ise açılışta kısa süre büyük akım (ani akım) çeken motor ve trafoları korur.' },
      { example: { title: 'Örnek 1: sigorta seçimi', q: `Bir LED şerit denetleyicisi normalde ${fmt(K.iN, 1)} A çekiyor. Standart sigortalar 1; 1,5; 2; 2,5; 3; 4 A. 1,5–2 kat kuralına göre hangisini seçersin? Kısa devrede 20 A akarsa sigorta anma akımının kaç katını görür?`, steps: [`Aralık: ${fmt(K.iN, 1)} × 1,5 = ${fmt(K.lo, 1)} A ile ${fmt(K.iN, 1)} × 2 = ${fmt(K.hi, 1)} A.`, `Aralıktaki standart değer: ${fmt(K.fuse, 0)} A. Normal akım anma değerinin ${pct(K.iN / K.fuse)}’ı: sigorta yorulmaz.`, `Kısa devre: 20 / ${fmt(K.fuse, 0)} = ${fmt(K.ratio, 0)} kat. Bu bölgede hızlı sigorta milisaniyeler içinde atar.`], result: `${fmt(K.fuse, 0)} A’lik sigorta; kısa devrede anma akımının ${fmt(K.ratio, 0)} katını görür ve hemen atar.`, verify: [K.ratio, 10, 0.001] } },
      { h: 'Ters polarite koruması' },
      { p: 'En basit yöntem girişe **seri diyot** koymaktır: ters bağlantıda akım geçmez. Bedeli diyotun **~0,7 V** düşümü ve bu düşümün ısısıdır. Düşüm sorun olursa Schottky diyot (~0,3–0,4 V, akıma göre) ya da P-MOSFET ile neredeyse kayıpsız koruma yapılır.' },
      { formula: 'P_diyot = V_D × I', where: '1N4007, 0,7 V × 0,5 A = 0,35 W.' },
      { p: 'P-MOSFET yöntemi nasıl çalışır? MOSFET girişe, gövde diyotu doğru yönde iletecek şekilde konur. Doğru bağlantıda önce gövde diyotu iletir, gate source’a göre negatif kalır ve MOSFET tam açılır: akım küçük R_DS(on)’dan geçer. Ters bağlantıda gate–source gerilimi kapatma yönündedir ve gövde diyotu da ters kutuplanır: akım akmaz.' },
      { table: { head: ['Yöntem', 'Düşüm (2 A)', 'Kayıp (2 A)', 'Not'], rows: [['Seri silisyum diyot', '~0,7 V', `${fmt(K.pD, 1)} W`, 'En basit, en kayıplı'], ['Seri Schottky diyot', '~0,35 V', `${fmt(K.pS, 1)} W`, 'Ters kaçak akımı daha büyük'], ['P-MOSFET (0,05 Ω)', `${fmt(K.vP, 1)} V`, `${fmt(K.pP, 1)} W`, 'Neredeyse kayıpsız'], ['Paralel diyot + sigorta', 'yok', 'yok', 'Ters bağlantıda sigortayı attırır']] } },
      { example: { title: 'Örnek 2: korumanın bedeli', q: '6 V’luk (4 × AA) pil paketi 2 A çeken bir robotu besliyor. Seri silisyum diyot (0,7 V), Schottky (0,35 V) ve R_DS(on) = 0,05 Ω’luk P-MOSFET için kaybı ve yüke kalan gerilimi karşılaştır.', steps: [`Silisyum: ${fmt(0.7, 1)} × 2 = ${fmt(K.pD, 1)} W; yüke ${fmt(6 - 0.7, 1)} V kalır, gerilimin ${pct(0.7 / 6, 1)} kadarı gider.`, `Schottky: 0,35 × 2 = ${fmt(K.pS, 1)} W; yüke ${fmt(6 - 0.35, 2)} V.`, `P-MOSFET: düşüm 2 × 0,05 = ${fmt(K.vP, 1)} V, kayıp 2² × 0,05 = ${fmt(K.pP, 1)} W; yüke ${fmt(6 - K.vP, 1)} V.`], result: `P-MOSFET kaybı diyotunkinin ${fmt(K.pD / K.pP, 0)}’de biri: pille çalışan robotta fark çalışma süresine yansır.`, verify: [K.pP, 0.2, 0.001] } },
      { h: 'Akım ölçerek teşhis' },
      { box: 'tip', text: 'Akım ölçmek arıza teşhisinin en hızlı yoludur: devre normalden çok fazla akım çekiyorsa bir yerde kısa devre, hiç çekmiyorsa kopukluk vardır. ACS712 gibi Hall etkili sensörler akımı devreyi kesmeden ölçer.' },
      { p: 'Akımı ölçmenin en basit yolu küçük bir **şönt** dirençtir: üzerindeki gerilim V = I × R_şönt. 0,1 Ω’luk şöntte 1 A, 0,1 V düşüm yapar; mikrodenetleyici bunu bir yükselteçle okur. Şönt küçük seçilir ki ölçüm devreyi etkilemesin. Ampermetre de içinde böyle küçük bir direnç taşır.' },
      { example: { title: 'Örnek 3: uygulamadaki kısa devre akımı', q: 'Uygulamada 9 V pilin iç direnci 0,3 Ω, sigorta 0,05 Ω, ampermetre 0,01 Ω, kapalı anahtar 1 mΩ; kısa devre yolunda 5 kablo var (her biri 1 mΩ). Büyük akımda diyot yaklaşık 1 V düşürür. Sigorta hiç atmasaydı akım ne olurdu, pilin iç direncinde kaç W ısı çıkardı?', steps: [`Yoldaki toplam direnç: 0,3 + 0,05 + 0,01 + 0,001 + 5 × 0,001 = ${fmt(K.rSc, 3)} Ω.`, `Akım: (9 − 1) / ${fmt(K.rSc, 3)} = ${fmt(K.iSc, 1)} A; 0,5 A’in ${fmt(K.iSc / 0.5, 0)} katı.`, `Pilin içinde: ${fmt(K.iSc, 1)}² × 0,3 = ${fmt(K.pBat, 0)} W. Pil hızla ısınır, şişer ya da akar.`], result: `Yaklaşık ${fmt(K.iSc, 1)} A ve pilde ${fmt(K.pBat, 0)} W ısı. Simülatörde sigortanın atma akımını çok büyük yapıp denersen ampermetre bu değere yakın okur.`, verify: [K.iSc, 21.9, 0.002] } },
      { h: 'Sık yapılan hatalar ve gerçek dünya' },
      { box: 'mistake', text: 'Atan sigortayı daha büyüğüyle ya da bir tel parçasıyla değiştirmek. Sigorta bir arızayı haber verir; önce nedeni bul. Büyük sigorta kabloyu korumaz, kablo sigortadan önce yanar.' },
      { box: 'mistake', text: 'Sigortayı kaynaktan uzağa koymak. Sigortadan önceki kablo korunmaz; sigorta + hattında, kaynağın hemen çıkışında olmalıdır.' },
      { box: 'note', title: 'Simülatörde', text: 'Sigorta 0,05 Ω’luk bir direnç gibidir ve akım atma değerini aştığı ilk anda atar: gerçek sigortanın gecikmesi, hızlı/gecikmeli ayrımı ve I²t davranışı modellenmez. Uygulamadaki diyot 13 mA’de yaklaşık 0,62 V düşürür (dersteki 0,7 V yuvarlak bir değerdir). Gerçek bir 9 V pilin iç direnci genelde 0,3 Ω’dan çok daha büyüktür, kısa devre akımı da daha küçük olur. Her kablo 1 mΩ’dur.' },
      { recap: ['Sigorta: normal akımın 1,5–2 katı; arızayı gidermeden değiştirme, büyütme.', 'Hızlı sigorta hassas elektroniğe, gecikmeli sigorta ani akım çeken motor ve trafolara.', 'Seri diyot ters bağlantıya karşı korur; bedeli V_D × I. Schottky ve P-MOSFET daha az kayıplıdır.', 'Kısa devre akımını pilin iç direnci ve yoldaki küçük dirençler sınırlar: amperlerce.', 'Akım ölçümü (ampermetre, şönt, Hall sensörü) arıza teşhisinin anahtarıdır.'] },
      { check: [{ q: 'Motor açılışta yarım saniye normal akımın 5 katını çekiyor. Hızlı mı gecikmeli mi sigorta seçersin?', a: 'Gecikmeli (T). Hızlı sigorta bu kısa ani akımda gereksiz yere atar; gecikmeli sigorta kısa darbeye dayanır ama sürekli kısa devrede yine atar.' }, { q: '0,05 Ω’luk şöntte 0,15 V ölçtün. Akım kaç A, şönt kaç W harcar?', a: `I = 0,15 / 0,05 = ${fmt(0.15 / 0.05, 0)} A; P = 0,15 × ${fmt(0.15 / 0.05, 0)} = ${fmt(0.45, 2)} W.` }, { q: 'PTC sigortanın eriyen sigortadan farkı nedir?', a: 'Aşırı akımda ısınır, direnci çok büyür ve akımı keser; soğuyunca eski haline döner. Değiştirmek gerekmez ama küçük bir kaçak akım bırakır ve daha yavaş tepki verir.' }, { q: 'Tek hücreli Li-ion (3,7 V) cihazda seri diyot yerine neden P-MOSFET tercih edilir?', a: `Düşük gerilimde 0,7 V büyük bir orandır: 3,7 V’un ${pct(0.7 / 3.7)}’u. P-MOSFET’in birkaç on mV’luk düşümü bu kaybı neredeyse sıfıra indirir.` }] },
    ],
};
