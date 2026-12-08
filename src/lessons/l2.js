// Seviye 2 — Devre yasaları
import { lab, first, comps, I, V, rep, meter, plot, sketch, sym, ARROW_DEF, loopSketch } from './kit.js';

const res = (x) => comps(x, 'resistor');

// ------------------------------------------------------------------ konu anlatımı: sayılar burada hesaplanır
const fmt = (v, d = 2) => v.toFixed(d).replace('.', ',');
const par = (...rs) => 1 / rs.reduce((s, r) => s + 1 / r, 0);
const VF_RED = 1.9; // simülatördeki kırmızı LED'in 20 mA'deki ileri gerilimi (parts/semi.js)
const WIRE_R = 0.001; // simülatörde her kablo 1 mΩ

// 2.1: renk kodu, uygulama varyantı, LED direnci
const BANDS = [['Siyah', 0], ['Kahverengi', 1], ['Kırmızı', 2], ['Turuncu', 3], ['Sarı', 4], ['Yeşil', 5], ['Mavi', 6], ['Mor', 7], ['Gri', 8], ['Beyaz', 9]];
const TOL_OF = { Kahverengi: '±%1', Kırmızı: '±%2' };
const MULT = (n) => ['× 1', '× 10', '× 100', '× 1 k', '× 10 k', '× 100 k', '× 1 M'][n] || '·';
const BAND_ROWS = [...BANDS.map(([c, n]) => [c, String(n), MULT(n), TOL_OF[c] || '·']), ['Altın', '·', '× 0,1', '±%5'], ['Gümüş', '·', '× 0,01', '±%10']];
const CC_R = (4 * 10 + 7) * 10 ** 2; // sarı-mor-kırmızı-altın
const CC_LO = CC_R * 0.95;
const CC_HI = CC_R * 1.05;
const O_V = 4.5;
const O_R = 220;
const O_I = (O_V / O_R) * 1000; // mA
const O_I2 = 15; // mA
const O_R2 = O_V / (O_I2 / 1000);
const O_EXTRA = 0.01 + 0.01 + 3 * WIRE_R; // kaynak iç direnci + ampermetre + 3 seri kablo
const LED_VS = 5;
const LED_I = 0.02;
const LED_R = (LED_VS - VF_RED) / LED_I;
const LED_STD = 150;
const LED_I_STD = ((LED_VS - VF_RED) / LED_STD) * 1000; // mA

// 2.2
const S1 = { V: 5, R1: 330, R2: 470 };
S1.R = S1.R1 + S1.R2;
S1.I = S1.V / S1.R;
S1.V1 = S1.I * S1.R1;
S1.V2 = S1.I * S1.R2;
const S2_V = 9;
const S2_R = (S2_V - 2 * VF_RED) / LED_I;
const S2_STD = 270;
const S2_I = ((S2_V - 2 * VF_RED) / S2_STD) * 1000;
const S3 = { V: 12, R1: 400, R2: 200, R3: 300 };
S3.R = S3.R1 + S3.R2 + S3.R3;
S3.I = S3.V / S3.R;
const S3_V = [S3.R1, S3.R2, S3.R3].map((r) => S3.I * r);

// 2.3
const P1 = { V: 5, R1: 1000, R2: 4000 };
P1.I1 = (P1.V / P1.R1) * 1000;
P1.I2 = (P1.V / P1.R2) * 1000;
P1.I = P1.I1 + P1.I2;
P1.R = par(P1.R1, P1.R2);
const P2 = { I: 30, R1: 200, R2: 300 };
P2.I1 = (P2.I * P2.R2) / (P2.R1 + P2.R2);
P2.I2 = P2.I - P2.I1;
const P3_R = par(24, 36);
const P3_I = 6 / 24 + 6 / 36;
const P_TAB = [1, 2, 3, 4, 5].map((n) => [String(n), `${fmt(100 / n, 1).replace(/,0$/, '')} Ω`, `${fmt((6 / (100 / n)) * 1000, 0)} mA`]);

// 2.4
const B1 = { V: 5, R1: 1000, R2: 2000 };
B1.out = (B1.V * B1.R2) / (B1.R1 + B1.R2);
const B2 = { R1: 20000, R2: 10000 };
const B2_OUT = (v) => (v * B2.R2) / (B2.R1 + B2.R2);
const B2_I = (12 / (B2.R1 + B2.R2)) * 1000; // mA
const B3_RL = 47000;
const B3_LO = par(4700, B3_RL);
const B3_OUT = (9 * B3_LO) / (10000 + B3_LO);
const POT_R = 10000;
const POT_RL = 1000;
const potOut = (p, RL) => {
  const lo = (p / 100) * POT_R;
  const hi = POT_R - lo;
  const l = RL ? (lo > 0 ? par(lo, RL) : 0) : lo;
  return l + hi > 0 ? (9 * l) / (hi + l) : 0;
};
const E12 = [10, 12, 15, 18, 22, 27, 33, 39, 47, 56, 68, 82];

// 2.5
const K1 = { V: 9, R1: 1000, R23: par(2000, 2000) };
K1.R = K1.R1 + K1.R23;
K1.I = (K1.V / K1.R) * 1000;
K1.Vp = (K1.I / 1000) * K1.R23;
const K2 = { V: 10, A: par(150, 300), B: par(400, 400) };
K2.R = K2.A + K2.B;
K2.I = K2.V / K2.R;
K2.VA = K2.I * K2.A;
K2.VB = K2.I * K2.B;
const K2_ROWS = [['RA1', 150, K2.VA], ['RA2', 300, K2.VA], ['RB1', 400, K2.VB], ['RB2', 400, K2.VB]].map(([n, r, v]) => [`${n} = ${r} Ω`, `${fmt(v)} V`, `${fmt((v / r) * 1000, 1)} mA`, `${fmt(((v * v) / r) * 1000, 0)} mW`]);
const K3 = { V: 12, R1: 100, R23: par(300, 300) };
K3.R = K3.R1 + K3.R23;
K3.I = K3.V / K3.R;
K3.V1 = K3.I * K3.R1;
K3.Vp = K3.V - K3.V1;

// 2.6
const G1_I = LED_I_STD / 1000;
const G1_PR = (LED_VS - VF_RED) * G1_I * 1000; // mW
const G1_PL = VF_RED * G1_I * 1000; // mW
const G2_V = 12;
const G2_R = (G2_V - 3 * VF_RED) / LED_I;
const G2_STD = 330;
const G2_I = (G2_V - 3 * VF_RED) / G2_STD;
const G2_P = G2_I * G2_I * G2_STD;
const G3_V = 7;
const G3_P = (G3_V * G3_V) / 100;
const G3_K = G3_P / 0.25;
const TAU = 2; // s, simülatörün ısıl zaman sabiti (sim/thermal.js)
const T_BURN4 = -TAU * Math.log(1 - 3 / 4); // 4 kat yükte "ısı" 3'ü geçtiği an
const RATINGS = [0.125, 0.25, 0.5, 1, 2];
const RATING_ROWS = RATINGS.map((r) => [`${fmt(r, 3).replace(/,?0+$/, '')} W`, `${fmt((r / 2) * 1000, 1).replace(/,0$/, '')} mW`, `${fmt(25 / (r / 2), 0)} Ω`]);

const TH_OHM = [
  { h: 'Neden önemli?' },
  { p: 'Bir kırmızı LED’i doğrudan 5 V’a bağlarsan saniyeler içinde yanar. Araya hangi direnci koyman gerektiğini, bir ısıtıcının ne kadar akım çekeceğini, bir şarj kablosunun neden ısındığını hep aynı formülle bulursun: Ohm yasası. Bu seviyede kuracağın her devrenin hesabı bununla başlar.' },
  { h: 'Deneysel bir yasa' },
  { p: '1827’de Georg Simon Ohm, bir iletkenden geçen akımın uçlarındaki gerilimle **doğru orantılı** olduğunu deneylerle buldu. Orantı sabiti iletkenin **direncidir**.' },
  { p: 'Üç terimi netleştirelim. **Gerilim (V)**, iki nokta arasında yükü iten “basınç farkıdır”; birimi volt. **Akım (I)**, bir kesitten saniyede geçen yük miktarıdır; 1 amper, saniyede 1 coulomb demektir. **Direnç (R)**, malzemenin akıma karşı koymasıdır; birimi ohm (Ω). Metalde serbest elektronlar gerilimin oluşturduğu alanla itilir ama atomlara çarpa çarpa ilerler. Ortalama hızları itmeyle, yani gerilimle orantılı kalır. Akımın gerilimle doğru orantılı çıkmasının nedeni budur.' },
  { box: 'tip', title: 'Su borusu benzetmesi', text: 'Gerilim su basıncına, akım borudan saniyede geçen suya, direnç borunun darlığına benzer: dar boruda aynı basınçla daha az su akar. Benzetme şurada bozulur: kesilen borudan su dışarı fışkırır, açık devrede ise akım tamamen durur. Elektronlar telin ucundan “dökülmez”.' },
  { formula: 'V = I · R    ⇔    I = V / R    ⇔    R = V / I', where: 'V: gerilim (volt) · I: akım (amper) · R: direnç (ohm)' },
  { fig: sketch(`<polygon points="190,20 110,150 270,150" class="sk-s"/><line x1="130" y1="105" x2="250" y2="105" class="sk-s"/><line x1="190" y1="105" x2="190" y2="150" class="sk-s"/>${sym.text(190, 80, 'V', 'sk-m')}${sym.text(160, 135, 'I', 'sk-m')}${sym.text(220, 135, 'R', 'sk-m')}${sym.text(190, 172, 'Bulmak istediğini kapat; kalan ikisi formülü verir', 'sk-t')}`, 380, 180), caption: 'Ohm üçgeni: V’yi kapatırsan I × R, I’yı kapatırsan V / R kalır.' },
  { h: 'Grafikle görmek' },
  { p: 'Bir direnci farklı gerilimlerle besleyip akımı ölçersek noktalar bir **doğru** üzerine düşer. Bu doğrunun eğimi 1/R’dir: büyük direnç = yatık doğru = aynı gerilimde daha az akım.' },
  { fig: plot({ series: [{ fn: (v) => (v / 100) * 1000, label: 'R = 100 Ω' }, { fn: (v) => (v / 220) * 1000, label: 'R = 220 Ω', color: '#f59e0b' }, { fn: (v) => (v / 470) * 1000, label: 'R = 470 Ω', color: '#22c55e' }], x0: 0, x1: 12, y0: 0, y1: 120, xlabel: 'Gerilim (V)', ylabel: 'Akım (mA)' }), caption: 'Üç direncin I–V doğruları. Hepsi sıfırdan geçer: gerilim yoksa akım da yoktur.' },
  { h: 'Direncin değerini okumak' },
  { p: 'Küçük dirençlerin üstüne sayı yazılmaz; değer renk bantlarıyla gösterilir. Dört bantlı dirençte ilk iki bant rakamları, üçüncü bant çarpanı (kaç sıfır ekleneceğini), dördüncü bant toleransı verir. **Tolerans**, gerçek değerin yazılı değerden en fazla yüzde kaç sapabileceğidir.' },
  { table: { head: ['Renk', 'Rakam', 'Çarpan', 'Tolerans'], rows: BAND_ROWS } },
  { box: 'example', text: '12 V uygulanan bir dirençten 40 mA geçiyor. R = ?\nR = V / I = 12 / 0,040 = **300 Ω**.' },
  { example: { title: 'Örnek 1: renk bantlarından değer', q: 'Bir direncin bantları sırasıyla sarı, mor, kırmızı, altın. Değeri kaç ohm, gerçek değeri hangi aralıkta olabilir?', steps: ['Tablodan: sarı = 4, mor = 7 → ilk iki rakam 47.', `Üçüncü bant kırmızı = × 100 → 47 × 100 = ${CC_R} Ω = ${fmt(CC_R / 1000, 1)} kΩ.`, `Altın bant ±%5: ${CC_R} × 0,95 = ${fmt(CC_LO, 0)} Ω, ${CC_R} × 1,05 = ${fmt(CC_HI, 0)} Ω.`], result: `${fmt(CC_R / 1000, 1)} kΩ; gerçek değer ${fmt(CC_LO, 0)} ile ${fmt(CC_HI, 0)} Ω arasında.`, verify: [CC_R, 4700, 0] } },
  { example: { title: 'Örnek 2: uygulamadaki dirençle ısınma turu', q: `Uygulamadaki ${O_R} Ω’luk direnci ${fmt(O_V, 1)} V ile beslersen kaç mA akar? Aynı gerilimde ${O_I2} mA için hangi direnç gerekir? Kabloların ve ampermetrenin direnci sonucu bozar mı?`, given: [`V = ${fmt(O_V, 1)} V`, `R = ${O_R} Ω`, 'Kaynak iç direnci 0,01 Ω, ampermetre 0,01 Ω, her kablo 1 mΩ'], steps: [`I = V / R = ${fmt(O_V, 1)} / ${O_R} = ${fmt(O_I / 1000, 5)} A ≈ ${fmt(O_I, 1)} mA.`, `R = V / I = ${fmt(O_V, 1)} / 0,0${O_I2} = ${fmt(O_R2, 0)} Ω.`, `Seri yoldaki ek dirençler: 0,01 + 0,01 + 3 × 0,001 = ${fmt(O_EXTRA, 3)} Ω. ${O_R} Ω yanında yüzde ${fmt((O_EXTRA / O_R) * 100, 3)}: ihmal edilir.`], result: `≈ ${fmt(O_I, 1)} mA akar; ${O_I2} mA için ${fmt(O_R2, 0)} Ω gerekir. Uygulamada 3 V ve 6 V için aynı yolu sen izleyeceksin.`, verify: [O_R2, 300, 0.001] } },
  { example: { title: 'Örnek 3: LED için seri direnç', q: `${LED_VS} V’luk bir çıkıştan kırmızı LED’i yaklaşık 20 mA ile yakmak istiyorsun. LED üzerinde ≈ ${fmt(VF_RED, 1)} V düşer. Kaç ohm’luk direnç koymalısın?`, given: [`V_kaynak = ${LED_VS} V`, `V_LED ≈ ${fmt(VF_RED, 1)} V`, 'I = 20 mA'], steps: [`Direncin üzerine kalan gerilim: ${LED_VS} − ${fmt(VF_RED, 1)} = ${fmt(LED_VS - VF_RED, 1)} V. LED’e Ohm yasası uygulanmaz ama dirence uygulanır.`, `R = ${fmt(LED_VS - VF_RED, 1)} / 0,020 = ${fmt(LED_R, 0)} Ω.`, `Bu değer satılmaz; en yakın standart değer ${LED_STD} Ω. Akım: ${fmt(LED_VS - VF_RED, 1)} / ${LED_STD} ≈ ${fmt(LED_I_STD, 1)} mA.`], result: `${LED_STD} Ω seç (daha soluk ama güvenli ışık için 220 Ω). Simülatörde ${LED_STD} Ω ile ≈ 20,6 mA ölçülür; LED gerilimi akımla biraz değiştiği için hesaba çok yakın ama aynı değil.`, verify: [LED_R, 155, 0.001] } },
  { h: 'Sık yapılan hatalar ve gerçek dünya' },
  { box: 'mistake', text: 'Birimleri karıştırma: mA ve kΩ kullanırken ya hepsini temel birime (A, Ω) çevir ya da “V = mA × kΩ” kısayolunu kullan (1 mA × 1 kΩ = 1 V).' },
  { box: 'mistake', text: '**Ampermetreyi parçaya paralel bağlamak.** Ampermetrenin iç direnci çok küçüktür (simülatörde 0,01 Ω). Bir dirence paralel bağlarsan akımın neredeyse hepsi ampermetreden geçer; kaynağın uçlarına bağlarsan kısa devre yaparsın. Ampermetre yolun içine, **seri** bağlanır.' },
  { box: 'note', text: 'Ohm yasası dirençler gibi **doğrusal (omik)** parçalar için geçerlidir. Diyot, LED, ampul flamanı gibi parçalarda direnç akımla değişir; onları ilerideki derslerde inceleyeceğiz.' },
  { box: 'warn', title: 'Simülatörde modellenmeyenler', text: 'Simülatördeki direnç ısındıkça değer değiştirmez. Ampul de sabit dirençli bir parça olarak modellenir, bu yüzden burada ampulün I–V eğrisi de düz çıkar; gerçek flamanın direnci ısınınca birkaç kat artar. Direnç toleransı yalnız tolerans ayarı açıkken uygulanır; kapalıyken her direnç tam yazılı değerindedir.' },
  { calc: { title: 'Ohm hesaplayıcı', inputs: [{ k: 'V', label: 'Gerilim', unit: 'V', v: 9 }, { k: 'R', label: 'Direnç', unit: 'Ω', v: 330 }], out: (v) => `I = ${v.V} / ${v.R} = **${((v.V / v.R) * 1000).toFixed(2)} mA**` } },
  { recap: ['V = I · R: üç büyüklükten ikisi bilinirse üçüncüsü bulunur.', 'Direnç sabitken akım gerilimle doğru orantılıdır; I–V grafiği sıfırdan geçen bir doğrudur, eğimi 1/R.', 'Renk kodu: iki rakam, çarpan, tolerans.', 'LED’e doğrudan değil, seri direncine Ohm yasası uygulanır: R = (V_kaynak − V_LED) / I.', 'Ampermetre seri, voltmetre paralel bağlanır.'] },
  { check: [
    { q: 'Bir direncin uçları arasında 0 V varsa içinden akım geçer mi?', a: 'Hayır: I = 0 / R = 0. Akım için iki uç arasında gerilim farkı gerekir.' },
    { q: 'Kahverengi, siyah, turuncu, altın bantlı direnç kaç ohm?', a: '1 ve 0 → 10, turuncu × 1 k → 10 kΩ, ±%5.' },
    { q: 'Aynı 5 V’ta 1 kΩ yerine 2 kΩ kullanırsan akım ne olur?', a: 'Yarıya iner (5 mA’den 2,5 mA’e). Gerilim sabitken akım dirençle ters orantılıdır.' },
    { q: 'Bir I–V doğrusu (10 V, 100 mA) noktasından geçiyor. Direnç kaç ohm?', a: 'R = 10 / 0,1 = 100 Ω.' },
  ] },
];

const TH_SERI = [
  { h: 'Neden önemli?' },
  { p: 'Pil yuvasındaki dört kalem pil seri bağlıdır, gerilimleri toplanır. LED’in önündeki direnç LED’e seridir ve akımı ikisi birlikte belirler. Bir sensörü okumak için kurulan bölücü de iki seri dirençtir. Seri devreyi anlamak, bu dersten sonraki hemen her devrenin anahtarıdır.' },
  { h: 'Seri bağlantı' },
  { p: 'Parçalar **tek bir yol** üzerinde art arda dizilirse seri bağlanmış olur. Akımın başka gidecek yeri yoktur; bu yüzden **her parçadan aynı akım** geçer.' },
  { p: 'Neden aynı? Yük yolda yok olmaz ve iki parça arasındaki telde birikmez. Birinci dirençten saniyede ne kadar yük çıkıyorsa ikinciye o kadar girer. Akım ilk dirençte “harcanıp” azalmaz; harcanan şey **enerjidir**, yani gerilim.' },
  { fig: loopSketch([{ kind: 'resistor', label: 'R1 100 Ω' }, { kind: 'resistor', label: 'R2 200 Ω' }, { kind: 'resistor', label: 'R3 300 Ω' }], '12 V', { meter: 'I aynı' }) },
  { h: 'Eşdeğer direnç' },
  { p: '**Eşdeğer direnç**, bir grup direncin yerine konduğunda kaynağın aynı akımı vermesini sağlayan tek dirençtir. Her direnç Vₖ = I · Rₖ ister; toplam V = I·R₁ + I·R₂ + I·R₃ = I · (R₁ + R₂ + R₃). Parantezin içi eşdeğer dirençtir.' },
  { formula: 'R_eş = R₁ + R₂ + R₃ + …', where: 'Seri dirençler toplanır; eşdeğer direnç en büyük dirençten de büyüktür.' },
  { h: 'Kirchhoff’un Gerilim Yasası (KGY)' },
  { p: 'Kapalı bir döngü boyunca gerilim artışlarının toplamı, gerilim düşümlerinin toplamına eşittir. Basitçe: **kaynağın gerilimi seri parçalar arasında paylaşılır**.' },
  { formula: 'V_kaynak = V₁ + V₂ + V₃', where: 'Her parçadaki gerilim Vₖ = I · Rₖ: büyük direnç, büyük pay alır.' },
  { box: 'tip', title: 'Dağ yürüyüşü benzetmesi', text: 'Gerilimi yükseklik gibi düşün: kaynak seni tepeye çıkarır, her direnç bir yokuş aşağıdır. Başladığın noktaya döndüğünde inişlerin toplamı çıkışa eşittir. Benzetmenin sınırı: gerçekte yük “yorulmaz”; her coulomb kaynakta kazandığı enerjiyi dirençlerde ısı olarak bırakır.' },
  { fig: plot({ series: [{ pts: [[0, S1.V], [1, S1.V], [2, S1.V - S1.V1], [3, S1.V - S1.V1], [4, 0], [5, 0]], label: 'Düğüm gerilimi' }], x0: 0, x1: 5, y0: 0, y1: 6, ticksX: [], vlines: [{ x: 1.5, label: 'R1' }, { x: 3.5, label: 'R2' }], marks: [{ x: 2.5, y: S1.V - S1.V1, label: `${fmt(S1.V - S1.V1)} V` }], xlabel: 'Döngü boyunca konum (+ uçtan − uca)', ylabel: 'Gerilim (V)' }), caption: `Örnek 1’deki devrenin “gerilim merdiveni”: ${S1.V} V, R1’de ${fmt(S1.V1)} V, R2’de ${fmt(S1.V2)} V iner ve − uçta 0’a ulaşır.` },
  { box: 'example', text: '12 V, R1 = 100 Ω, R2 = 200 Ω, R3 = 300 Ω:\nR_eş = 600 Ω → I = 12 / 600 = 20 mA\nV1 = 2 V, V2 = 4 V, V3 = 6 V → toplam 12 V ✓' },
  { example: { title: 'Örnek 1: iki seri direnç', q: `${S1.V} V’luk kaynağa ${S1.R1} Ω ve ${S1.R2} Ω seri bağlı. Akım ve her direncin gerilimi nedir?`, given: [`V = ${S1.V} V`, `R1 = ${S1.R1} Ω`, `R2 = ${S1.R2} Ω`], steps: [`R_eş = ${S1.R1} + ${S1.R2} = ${S1.R} Ω.`, `I = ${S1.V} / ${S1.R} = ${fmt(S1.I * 1000)} mA (iki dirençte de aynı).`, `V1 = ${fmt(S1.I * 1000)} mA × ${fmt(S1.R1 / 1000)} kΩ ≈ ${fmt(S1.V1)} V; V2 ≈ ${fmt(S1.V2)} V.`, `Sağlama: ${fmt(S1.V1)} + ${fmt(S1.V2)} = ${fmt(S1.V1 + S1.V2)} V ✓`], result: `I = ${fmt(S1.I * 1000)} mA; R1’de ≈ ${fmt(S1.V1)} V, R2’de ≈ ${fmt(S1.V2)} V.`, verify: [S1.I * 1000, 6.25, 0.001] } },
  { example: { title: 'Örnek 2: iki LED ve bir direnç', q: `${S2_V} V’luk pille iki kırmızı LED’i seri yakmak istiyorsun (her biri ≈ ${fmt(VF_RED, 1)} V, hedef 20 mA). Seri direnç kaç ohm olmalı?`, steps: [`KGY: ${S2_V} V = V_LED1 + V_LED2 + V_R → V_R = ${S2_V} − 2 × ${fmt(VF_RED, 1)} = ${fmt(S2_V - 2 * VF_RED, 1)} V.`, `Seri devrede LED’lerden ve dirençten aynı 20 mA geçer: R = ${fmt(S2_V - 2 * VF_RED, 1)} / 0,020 = ${fmt(S2_R, 0)} Ω.`, `En yakın standart değer ${S2_STD} Ω: I = ${fmt(S2_V - 2 * VF_RED, 1)} / ${S2_STD} ≈ ${fmt(S2_I, 1)} mA.`], result: `${S2_STD} Ω yeterli; tek direnç iki LED’in akımını birden sınırlar.`, verify: [S2_R, 260, 0.001] } },
  { example: { title: 'Örnek 3: uygulama devresinde R1 değişirse', q: `Uygulamadaki ${S3.V} V’luk seri devrede R2 = ${S3.R2} Ω ve R3 = ${S3.R3} Ω aynı kalsın, R1’i ${S3.R1} Ω yapalım. Akım ve R3’ün gerilimi ne olur?`, steps: [`R_eş = ${S3.R1} + ${S3.R2} + ${S3.R3} = ${S3.R} Ω.`, `I = ${S3.V} / ${S3.R} ≈ ${fmt(S3.I * 1000)} mA.`, `V3 = ${fmt(S3.I * 1000)} mA × ${fmt(S3.R3 / 1000, 1)} kΩ = ${fmt(S3_V[2])} V. Sağlama: ${S3_V.map((v) => fmt(v)).join(' + ')} = ${fmt(S3_V.reduce((a, b) => a + b, 0))} V ✓`], result: `Akım ≈ ${fmt(S3.I * 1000)} mA, V3 = ${fmt(S3_V[2])} V. Yalnız R1’i büyüttük ama R3’ün gerilimi de düştü: seri devrede her parça diğerlerini etkiler.`, verify: [S3_V[2], 4, 0.001] } },
  { h: 'Sık yapılan hatalar ve gerçek dünya' },
  { box: 'mistake', text: '**“Akım ilk dirençte azalır” sanmak.** Ampermetreyi döngünün neresine koyarsan koy aynı değeri okursun. Dirençler boyunca azalan şey akım değil, düğümlerin gerilimidir.' },
  { box: 'mistake', text: '**Gerilimi yanlış iki nokta arasında ölçmek.** Bir direncin gerilimi için problar o direncin **iki ucuna** değmeli. Bir prob kaynağın − ucundaysa birden fazla direncin toplamını ölçersin.' },
  { box: 'life', text: 'Eski tip yılbaşı ampulleri seri bağlıydı: biri yanınca hepsi sönerdi, çünkü tek yol kopuyordu. Seri bağlantının dezavantajı budur.' },
  { box: 'note', text: 'Bu derste pilin iç direnci 0’dır, yani ideal bir kaynaktır. Simülatörde pil modeli seçilince iç direnç de gelir (ör. 9 V pil için 1,5 Ω); o zaman pil de döngüde küçük bir seri direnç gibi davranır ve uçlarındaki gerilim yük altında biraz düşer. Kabloların 1 mΩ’luk direnci burada hesabı fark edilmeyecek kadar az etkiler.' },
  { recap: ['Seri devrede tek yol vardır; akım her parçada aynıdır.', 'R_eş = R₁ + R₂ + …; eşdeğer, en büyük dirençten büyüktür.', 'KGY: döngüdeki gerilim düşümlerinin toplamı kaynak gerilimine eşittir.', 'Gerilim dirençle orantılı paylaşılır: Vₖ = I · Rₖ.', 'Bir parçanın değeri değişince tüm parçaların akımı ve gerilimi değişir.'] },
  { check: [
    { q: 'Seri bağlı üç dirençte ampermetre 1. dirençten sonra 8 mA gösteriyor. 3. dirençten sonra ne gösterir?', a: 'Yine 8 mA. Seri devrede akımın gidecek başka yolu yoktur, her noktada aynıdır.' },
    { q: '6 V’luk seri devrede R1’de 2 V ölçtün, devrede iki direnç var. R2’de kaç volt vardır?', a: 'KGY: 6 − 2 = 4 V.' },
    { q: 'Seri iki dirençten büyüğü gerilimin büyük payını mı küçük payını mı alır? Neden?', a: 'Büyük payını. Akım ortak olduğundan V = I · R dirençle doğru orantılıdır.' },
    { q: 'Seri devrede bir direnç kopar (açık devre olur) ise diğer dirençlerin gerilimi ne olur?', a: 'Sıfıra iner: akım durur, V = I · R = 0. Kaynağın bütün gerilimi kopuk noktanın iki yanında görünür.' },
  ] },
];

const TH_PARALEL = [
  { h: 'Neden önemli?' },
  { p: 'Evdeki buzdolabı, lamba ve televizyon aynı hatta bağlıdır ama biri kapanınca diğerleri çalışmaya devam eder. Bir arabada farlar, radyo ve klima aynı aküden beslenir. Hepsi paralel bağlantıdır. Kol ekledikçe toplam akımın büyümesi de sigortaların ve uzatma kablolarının neden bir sınırı olduğunu açıklar.' },
  { h: 'Paralel bağlantı' },
  { p: 'Parçaların uçları **aynı iki noktaya** bağlanırsa paralel bağlanmış olurlar. Her kol doğrudan kaynağa bağlıdır, bu yüzden **her kolun gerilimi aynıdır**. Evdeki prizler ve lambalar paraleldir: biri kapansa diğerleri çalışmaya devam eder.' },
  { p: 'Neden aynı? Kabloların direnci yok denecek kadar küçüktür, bu yüzden kablo boyunca gerilim düşmez. Kabloyla birbirine bağlı bütün uçlar elektriksel olarak tek bir nokta sayılır; buna **düğüm** denir. Paralel kollar aynı iki düğüm arasındadır, o hâlde aynı gerilimi görürler.' },
  { fig: sketch(`${ARROW_DEF}${sym.battery(40, 90, '6 V')}${sym.wire([[40, 65], [40, 30], [300, 30]])}${sym.wire([[40, 115], [40, 150], [300, 150]])}${[130, 210, 290].map((x, i) => `${sym.wire([[x, 30], [x, 65]])}${sym.lamp(x, 90, `L${i + 1}`)}${sym.wire([[x, 102], [x, 150]])}${sym.dot(x, 30)}${sym.dot(x, 150)}`).join('')}${sym.arrow(60, 22, 110, 22, 'I toplam')}`, 330, 170), caption: 'Üç ampul aynı iki düğüm arasında: hepsi 6 V görür.' },
  { h: 'Kirchhoff’un Akım Yasası (KAY)' },
  { p: 'Bir **düğüme** (birleşme noktasına) giren akımların toplamı, çıkan akımların toplamına eşittir. Yük yolda kaybolmaz ya da birikmez.' },
  { box: 'tip', title: 'Kavşak benzetmesi', text: 'Bir kavşağa dakikada 30 araba giriyorsa, çıkan yollardan toplam 30 araba çıkar. Benzetme şurada bozulur: arabalar kavşakta park edip birikebilir, yük ise düğümde birikemez. Bu yüzden KAY her an tam olarak geçerlidir.' },
  { formula: 'I_toplam = I₁ + I₂ + I₃', where: 'Her kolun akımı Iₖ = V / Rₖ: küçük dirençli kol daha çok akım çeker.' },
  { h: 'Eşdeğer direnç' },
  { p: 'Türetmesi kısa: I = V/R₁ + V/R₂ = V · (1/R₁ + 1/R₂). Eşdeğer direnç R_eş = V / I olduğundan 1/R_eş = 1/R₁ + 1/R₂ çıkar. 1/R’ye **iletkenlik** denir (birimi siemens, S): paralelde iletkenlikler toplanır, tıpkı seride dirençlerin toplanması gibi.' },
  { formula: '1 / R_eş = 1 / R₁ + 1 / R₂ + …    (iki direnç için R_eş = R₁·R₂ / (R₁ + R₂))', where: 'Paralel eşdeğer direnç, en küçük dirençten bile küçüktür: her yeni kol akıma yeni bir yol açar.' },
  { table: { head: ['Paralel 100 Ω sayısı', 'R_eş', '6 V’ta toplam akım'], rows: P_TAB } },
  { box: 'example', text: '6 V’a paralel 12 Ω, 24 Ω, 36 Ω:\nI₁ = 0,5 A, I₂ = 0,25 A, I₃ = 0,167 A → I = 0,917 A\nR_eş = 6 / 0,917 ≈ 6,55 Ω (en küçük kol 12 Ω’dan küçük ✓)' },
  { example: { title: 'Örnek 1: iki kol, iki akım', q: `${P1.V} V’a ${P1.R1 / 1000} kΩ ve ${P1.R2 / 1000} kΩ paralel bağlı. Kol akımları, toplam akım ve eşdeğer direnç nedir?`, steps: [`Her kol ${P1.V} V görür. I1 = ${P1.V} V / ${P1.R1 / 1000} kΩ = ${fmt(P1.I1)} mA, I2 = ${P1.V} / ${P1.R2 / 1000} = ${fmt(P1.I2)} mA.`, `KAY: I = ${fmt(P1.I1)} + ${fmt(P1.I2)} = ${fmt(P1.I)} mA.`, `R_eş = ${P1.R1}·${P1.R2} / ${P1.R1 + P1.R2} = ${fmt(P1.R, 0)} Ω. Sağlama: ${P1.V} / ${fmt(P1.R, 0)} = ${fmt(P1.I)} mA ✓`], result: `I = ${fmt(P1.I)} mA, R_eş = ${fmt(P1.R, 0)} Ω (küçük kol ${P1.R1} Ω’dan da küçük).`, verify: [P1.R, 800, 0.001] } },
  { example: { title: 'Örnek 2: akım bölücü', q: `Bir düğüme ${P2.I} mA giriyor ve ${P2.R1} Ω ile ${P2.R2} Ω’luk iki paralel kola ayrılıyor. Hangi koldan ne kadar akım geçer?`, steps: [`İki kolun gerilimi aynı: V = I · R_eş = ${P2.I} mA × ${fmt(par(P2.R1, P2.R2), 0)} Ω = ${fmt((P2.I / 1000) * par(P2.R1, P2.R2), 1)} V.`, `I(${P2.R1} Ω) = ${fmt((P2.I / 1000) * par(P2.R1, P2.R2), 1)} / ${P2.R1} = ${fmt(P2.I1, 0)} mA, I(${P2.R2} Ω) = ${fmt(P2.I2, 0)} mA.`, `Kısayol: I₁ = I · R₂ / (R₁ + R₂). Dikkat: kesrin üstünde **öteki** kolun direnci var.`], result: `${P2.R1} Ω’dan ${fmt(P2.I1, 0)} mA, ${P2.R2} Ω’dan ${fmt(P2.I2, 0)} mA geçer; küçük direnç büyük payı alır.`, verify: [P2.I1, 18, 0.001] } },
  { example: { title: 'Örnek 3: uygulamada başka bir ampulü sökersek', q: 'Uygulamadaki 6 V’luk devreden bu sefer **12 Ω’luk** ampulü sökelim; 24 Ω ve 36 Ω kalsın. Ana akım ve kalan grubun eşdeğeri ne olur?', steps: ['Kalan ampuller yine 6 V görür: I(24 Ω) = 0,25 A, I(36 Ω) ≈ 0,167 A.', `KAY: I = 0,25 + 0,167 ≈ ${fmt(P3_I, 3)} A.`, `R_eş = 24·36 / 60 = ${fmt(P3_R, 1)} Ω. Sağlama: 6 / ${fmt(P3_R, 1)} ≈ ${fmt(P3_I, 3)} A ✓`], result: `Ana akım ≈ ${fmt(P3_I, 3)} A, eşdeğer ${fmt(P3_R, 1)} Ω. En çok akım çeken kolu söktüğün için toplam akım en çok burada düşer.`, verify: [P3_R, 14.4, 0.001] } },
  { h: 'Sık yapılan hatalar ve gerçek dünya' },
  { box: 'mistake', text: '**Kol ekleyince eşdeğer direncin arttığını sanmak.** Tersine azalır: yeni kol akıma ek bir yol açar. **1/R_eş’i bulup tersini almayı unutmak** da çok yaygındır; 1/R_eş = 0,125 ise R_eş 8 Ω’dur, 0,125 Ω değil.' },
  { box: 'mistake', text: '**Kol akımını ölçmek için ampermetreyi kola paralel bağlamak.** Ampermetre ölçmek istediğin kolun **içine**, seri girer. Paralel bağlanırsa o kolu kısa devre eder.' },
  { box: 'warn', text: 'Bir prize çok fazla cihaz takmak (paralel kol eklemek) toplam akımı artırır. Uzatma kablosunun ve sigortanın taşıyabileceği akım sınırlıdır: çoklu prizlerin ısınmasının nedeni budur.' },
  { box: 'note', title: 'Simülatör ve gerçek ampul', text: 'Simülatörde ampul sabit dirençlidir ve anma gücünün iki katından fazla güç harcarsa yanar. Gerçek ampulün soğuk flamanı çok daha düşük dirençlidir; açıldığı ilk anda normalin birkaç katı akım çeker. Bu ilk an akımı burada modellenmez. Ana hattaki ampermetre (0,01 Ω) 0,92 A’de yalnız ≈ 9 mV düşürür, yani ölçümü bozmaz.' },
  { recap: ['Paralel kollar aynı iki düğüm arasındadır; hepsi aynı gerilimi görür.', 'KAY: düğüme giren akımlar çıkanlara eşittir (yük korunumu).', '1/R_eş = 1/R₁ + 1/R₂ + …; iki direnç için çarpım bölü toplam.', 'Eşdeğer, en küçük koldan da küçüktür; kol eklemek toplam akımı artırır.', 'Kollar bağımsızdır: birini sökmek diğerlerinin akımını değiştirmez.'] },
  { check: [
    { q: '9 V’a paralel 3 kΩ ve 6 kΩ bağlı. Eşdeğer direnç kaç?', a: '3·6 / 9 = 2 kΩ. Sağlama: 3 mA + 1,5 mA = 4,5 mA = 9 V / 2 kΩ.' },
    { q: 'Üç eşit 300 Ω paralel bağlanırsa eşdeğer?', a: '300 / 3 = 100 Ω. n eşit direnç paralelde R/n eder.' },
    { q: 'Paralel iki koldan birine çok büyük (1 MΩ) direnç eklersen eşdeğer ne olur?', a: 'Neredeyse değişmez: o kol çok az akım çeker, eşdeğer küçük kolun değerine çok yakın kalır.' },
    { q: 'Paralel devrede bir ampul yanarsa (açık devre) diğerlerinin parlaklığı değişir mi? (ideal kaynak)', a: 'Hayır. Diğer kolların gerilimi aynı kalır; yalnız ana hattaki toplam akım azalır.' },
  ] },
];

const TH_BOLUCU = [
  { h: 'Neden önemli?' },
  { p: 'Arduino’nun analog girişi en fazla 5 V ölçer, ESP32’ninki 3,3 V. 12 V’luk bir akünün gerilimini okumak ya da 5 V’luk bir sinyali 3,3 V’luk girişe uydurmak istiyorsan iki direnç yeter. Ses düğmesi, joystick ve ışık sensörü (LDR) devreleri de aynı fikre dayanır.' },
  { h: 'İki seri direnç = bölücü' },
  { p: 'Seri bağlı iki direncin ortasından alınan gerilim, kaynağın bir **kesridir**. Seri devredeki gerilim paylaşımını (KGY) bilerek kolayca türetilir:' },
  { steps: ['Çıkışa hiçbir şey bağlı değilse iki direnç seridir: I = V_giriş / (R₁ + R₂).', 'Çıkış, R₂’nin uçlarındaki gerilimdir: V_çıkış = I · R₂.', 'Birinciyi ikinciye koy: V_çıkış = V_giriş · R₂ / (R₁ + R₂).'] },
  { formula: 'V_çıkış = V_giriş · R₂ / (R₁ + R₂)', where: 'R₁: üstteki (kaynağa yakın) direnç · R₂: alttaki (toprağa giden) direnç · V_çıkış: R₂ üzerindeki gerilim' },
  { fig: sketch(`${sym.battery(50, 90, 'Vg')}${sym.wire([[50, 65], [50, 20], [160, 20], [160, 30]])}${sym.resistor(160, 55, 'R1', true)}${sym.wire([[160, 80], [160, 100]])}${sym.resistor(160, 125, 'R2', true)}${sym.wire([[160, 150], [160, 160], [50, 160], [50, 115]])}${sym.dot(160, 90)}${sym.wire([[160, 90], [260, 90]])}${sym.dot(260, 90)}${sym.text(280, 94, 'Vç', 'sk-t')}${sym.ground(160, 160)}`, 320, 185), caption: 'Gerilim bölücü: çıkış iki direncin birleştiği noktadan, toprağa göre alınır.' },
  { p: 'Formülün özü bir **orandır**: çıkış, R₂’nin toplam dirence oranı kadardır. Dirençlerin ikisini de 10 katına çıkarsan çıkış değişmez, yalnız bölücüden geçen akım 10 kat azalır.' },
  { box: 'example', text: '9 V, R₁ = 10 kΩ, R₂ = 4,7 kΩ → Vç = 9 × 4,7 / 14,7 ≈ **2,88 V**.' },
  { h: 'Potansiyometre' },
  { p: 'Potansiyometre, üzerinde kayan bir orta ucu (silecek) olan dirençtir. Üç bacağı vardır: iki uç toplam direnci, orta uç bölücünün çıkışını verir. Döndürdükçe R₁ ve R₂ oranı değişir ve çıkış 0 ile V_giriş arasında ayarlanır. Ses düğmeleri, joystickler ve Arduino’daki analog girişler bunu kullanır.' },
  { p: 'Simülatörde konum %p iken 1. uç ile orta uç arasındaki direnç toplamın %p’si, orta uç ile 3. uç arasındaki ise kalanıdır. Hangi dış ucu +’ya bağladığına göre çıkış, konum arttıkça artar ya da azalır.' },
  { h: 'Yükleme etkisi' },
  { p: 'Bölücünün çıkışına bir yük (R_L) bağlarsan, R_L alttaki dirençle **paralel** olur ve çıkış gerilimi düşer. Kural: yük direnci R₂’den **en az 10 kat büyük** olmalıdır. Bu yüzden bölücüler büyük akım isteyen yükleri (motor, lamba) beslemek için değil, **ölçüm ve sinyal** için kullanılır.' },
  { fig: plot({ series: [{ fn: (p) => potOut(p, 0), label: 'Yüksüz' }, { fn: (p) => potOut(p, POT_RL), label: `${POT_RL / 1000} kΩ yük bağlı`, color: '#f59e0b' }], x0: 0, x1: 100, y0: 0, y1: 9, xlabel: 'Alt kolun payı (%)', ylabel: 'Çıkış (V)' }), caption: `9 V’ta ${POT_R / 1000} kΩ potansiyometre. Yüksüzken çıkış konumla doğrusal artar; ${POT_RL / 1000} kΩ’luk yük alt kolu küçülterek eğriyi aşağı büker.` },
  { table: { head: ['Standart değerler (E12 dizisi)'], rows: [[E12.map((v) => fmt(v / 10, 1)).join(' · ')], ['Her biri 10’un kuvvetleriyle çarpılır: 4,7 → 47 Ω, 470 Ω, 4,7 kΩ, 47 kΩ…']] } },
  { example: { title: 'Örnek 1: 5 V’tan 3,3 V’a yakın', q: `${B1.V} V’luk bir sinyali R₁ = ${B1.R1 / 1000} kΩ (üstte) ve R₂ = ${B1.R2 / 1000} kΩ (altta) ile bölüyorsun. Çıkış kaç volt, bölücüden ne kadar akım geçer?`, steps: [`Oran: R₂ / (R₁ + R₂) = ${B1.R2} / ${B1.R1 + B1.R2} = ${fmt(B1.R2 / (B1.R1 + B1.R2), 3)}.`, `V_çıkış = ${B1.V} × ${fmt(B1.R2 / (B1.R1 + B1.R2), 3)} ≈ ${fmt(B1.out)} V.`, `Akım: ${B1.V} V / ${(B1.R1 + B1.R2) / 1000} kΩ ≈ ${fmt((B1.V / (B1.R1 + B1.R2)) * 1000)} mA.`], result: `≈ ${fmt(B1.out)} V: 3,3 V’luk bir giriş için uygun.`, verify: [B1.out, 3.333, 0.001] } },
  { example: { title: 'Örnek 2: aküyü Arduino ile ölçmek', q: `12 V’luk aküyü 5 V’a kadar ölçebilen bir girişle izlemek istiyorsun. R₁ = ${B2.R1 / 1000} kΩ, R₂ = ${B2.R2 / 1000} kΩ yeterli mi? Akü şarjda 14,4 V’a çıkınca ne olur?`, steps: [`12 V’ta: 12 × ${B2.R2 / 1000} / ${(B2.R1 + B2.R2) / 1000} = ${fmt(B2_OUT(12))} V.`, `14,4 V’ta: 14,4 / 3 = ${fmt(B2_OUT(14.4))} V; hâlâ 5 V’un altında.`, `Bölücünün akümüzden sürekli çektiği akım: 12 V / ${(B2.R1 + B2.R2) / 1000} kΩ = ${fmt(B2_I, 1)} mA. Aküyü boşaltmayacak kadar küçük.`], result: `Uygun: çıkış ${fmt(B2_OUT(12))} ile ${fmt(B2_OUT(14.4))} V arasında kalır. Programda okuduğun değeri 3 ile çarparak akü gerilimini bulursun.`, verify: [B2_OUT(14.4), 4.8, 0.001] } },
  { example: { title: 'Örnek 3: uygulama bölücüsüne 47 kΩ yük', q: `Uygulamadaki 9 V, 10 kΩ / 4,7 kΩ bölücüsünün çıkışına ${B3_RL / 1000} kΩ’luk bir yük bağlarsan çıkış kaç volt olur?`, steps: [`Yük, alt dirençle paraleldir: 4,7 kΩ ∥ ${B3_RL / 1000} kΩ = ${fmt(B3_LO / 1000)} kΩ.`, `Yeni bölücü: 9 × ${fmt(B3_LO / 1000)} / (10 + ${fmt(B3_LO / 1000)}) ≈ ${fmt(B3_OUT)} V.`, 'Yüksüz değeri formülle kendin bul ve karşılaştır. Voltmetrenin 10 MΩ’u ise 4,7 kΩ’a göre o kadar büyüktür ki farkı ancak on binde birler düzeyinde görürsün.'], result: `≈ ${fmt(B3_OUT)} V. Yük R₂’nin 10 katı olduğu hâlde çıkış biraz düştü; 10 kat kuralı “hiç düşmez” değil, “az düşer” demektir.`, verify: [B3_OUT, 2.694, 0.001] } },
  { h: 'Sık yapılan hatalar ve gerçek dünya' },
  { box: 'mistake', text: '**Kesrin üstüne yanlış direnci koymak.** Kesrin üstünde her zaman çıkışın alındığı, yani toprağa giden direnç (R₂) vardır. Emin değilsen uç durumu dene: R₂ çok büyükse çıkış girişe yaklaşmalı.' },
  { box: 'mistake', text: '**Potansiyometrenin dış ucunu çıkış sanmak.** İki dış uç arasında her zaman sabit toplam direnç vardır; ayarlanan gerilim **orta uçtan** alınır.' },
  { box: 'note', text: 'Simülatörde dirençler tolerans ayarı kapalıyken tam yazılı değerdedir; gerçekte ±%5’lik iki direnç bölücü oranını birkaç yüzde kaydırabilir. Hassas ölçümde ±%1 metal film direnç kullanılır.' },
  { calc: { title: 'Bölücü hesaplayıcı', inputs: [{ k: 'V', label: 'Vgiriş', unit: 'V', v: 9 }, { k: 'a', label: 'R1', unit: 'Ω', v: 10000 }, { k: 'b', label: 'R2', unit: 'Ω', v: 4700 }], out: (v) => `Vçıkış = **${((v.V * v.b) / (v.a + v.b)).toFixed(3)} V**` } },
  { recap: ['Vç = Vg · R₂ / (R₁ + R₂): çıkış, alt direncin toplama oranıdır.', 'Formül çıkışta yük yokken geçerlidir; yük alt dirençle paralel olur ve çıkışı düşürür.', 'Yük direnci R₂’nin en az 10 katı olmalı.', 'Potansiyometre ayarlı bir bölücüdür; çıkış orta uçtan alınır.', 'Bölücü ölçüm ve sinyal içindir; güç beslemek için değil.'] },
  { check: [
    { q: 'Bir bölücüde R₁ = R₂ = 10 kΩ iken ikisini de 100 kΩ yaparsan çıkış ne olur?', a: 'Değişmez (oran aynı). Yalnız bölücüden geçen akım 10 kat azalır ve yüklere karşı daha hassas olur.' },
    { q: 'Potansiyometre tam bir uca çevrildiğinde orta uçtaki gerilim ne olabilir?', a: 'Ya 0 V ya da giriş geriliminin tamamı: orta uç o dış uca değmiş olur.' },
    { q: '9 V’tan 3 V almak için R₂ = 1 kΩ ise R₁ kaç olmalı?', a: '3 / 9 = 1 / 3 → R₁ + R₂ = 3 kΩ → R₁ = 2 kΩ.' },
    { q: 'Bölücü çıkışını ölçerken voltmetrenin iç direnci neden önemlidir?', a: 'Voltmetre de bir yüktür ve R₂’ye paralel bağlanır. İç direnci büyük (10 MΩ) olduğu için çıkışı fark edilmeyecek kadar az değiştirir.' },
  ] },
];

const TH_KARMA = [
  { h: 'Neden önemli?' },
  { p: 'Gerçek devreler nadiren saf seri ya da saf paraleldir. Bir LED göstergesinin önünde ortak bir direnç, arkasında paralel kollar; bir sensör bölücüsünün çıkışında bir giriş direnci… Karma devreyi çözebilen, karşılaştığı devrelerin çoğunu kâğıt kalemle çözebilir.' },
  { h: 'Seri mi, paralel mi?' },
  { p: 'Şekildeki yerleşime değil, **bağlantıya** bak. İki parça arasındaki birleşme noktasına üçüncü bir kol bağlı değilse o iki parça **seridir** (aynı akımı taşırlar). İki parçanın her iki ucu da aynı iki düğüme bağlıysa **paraleldir** (aynı gerilimi görürler). Düğümleri farklı renklerle boyamak bu ayrımı kolaylaştırır.' },
  { p: 'Hesabın arkasında iki korunum yasası var. **KAY** yükün korunumudur: düğümde yük birikmez. **KGY** enerjinin korunumudur: döngüyü dolaşan bir yük, başladığı noktaya aynı enerjiyle döner.' },
  { h: 'Strateji' },
  { steps: ['Paralel grupları bul ve eşdeğerleriyle değiştir.', 'Kalan seri dirençleri topla → toplam eşdeğer.', 'Toplam akımı bul: I = V / R_eş.', 'Geri giderek her parçanın gerilimini (V = I·R) ve paralel kol akımlarını (KAY) hesapla.', 'Sağlama yap: her döngüde gerilimlerin toplamı kaynağa eşit mi (KGY)?'] },
  { fig: sketch(`${ARROW_DEF}${sym.battery(40, 95, '12 V')}${sym.wire([[40, 70], [40, 30], [70, 30]])}${sym.resistor(110, 30, 'R1 100 Ω')}${sym.wire([[135, 30], [200, 30]])}${sym.dot(200, 30)}${sym.wire([[200, 30], [200, 50]])}${sym.wire([[200, 30], [290, 30], [290, 50]])}${sym.resistor(200, 85, 'R2 300', true)}${sym.resistor(290, 85, 'R3 600', true)}${sym.wire([[200, 110], [200, 150]])}${sym.wire([[290, 110], [290, 150], [40, 150], [40, 120]])}${sym.dot(200, 150)}`, 340, 170), caption: 'R1, (R2 ∥ R3) grubuna seri.' },
  { fig: sketch(`${ARROW_DEF}${sym.box(70, 40, 124, 34, 'R1 + (R2 ∥ R3)')}${sym.arrow(134, 40, 168, 40)}${sym.box(225, 40, 100, 34, 'R1 + R23')}${sym.arrow(277, 40, 312, 40)}${sym.box(345, 40, 56, 34, 'R_eş')}${sym.text(190, 90, '1) paralel grubu tek dirence indir   2) serileri topla', 'sk-t')}${sym.text(190, 112, '3) I = V / R_eş   4) geri dön, her parçayı çöz', 'sk-t')}`, 380, 125), caption: 'Sadeleştirme zinciri: önce içten dışa toplanır, sonra dıştan içe geri dönülür.' },
  { box: 'example', text: 'R2 ∥ R3 = 300·600 / 900 = 200 Ω\nR_eş = 100 + 200 = 300 Ω → I = 12 / 300 = **40 mA**\nV1 = 40 mA × 100 Ω = 4 V → paralel grup: 12 − 4 = **8 V**\nI2 = 8 / 300 = 26,7 mA, I3 = 8 / 600 = 13,3 mA → toplam 40 mA ✓' },
  { example: { title: 'Örnek 1: bir seri, iki paralel', q: `${K1.V} V’a önce ${K1.R1 / 1000} kΩ, ardından iki paralel 2 kΩ bağlı. Toplam akım, paralel grubun gerilimi ve her paralel koldaki akım nedir?`, steps: [`2 kΩ ∥ 2 kΩ = ${fmt(K1.R23 / 1000, 0)} kΩ (eşit dirençler: yarısı).`, `R_eş = ${K1.R1 / 1000} + ${fmt(K1.R23 / 1000, 0)} = ${fmt(K1.R / 1000, 0)} kΩ → I = ${K1.V} / ${fmt(K1.R / 1000, 0)} kΩ = ${fmt(K1.I, 1)} mA.`, `Paralel grup: ${fmt(K1.I, 1)} mA × ${fmt(K1.R23 / 1000, 0)} kΩ = ${fmt(K1.Vp, 1)} V; her kol ${fmt(K1.Vp, 1)} / 2 kΩ = ${fmt(K1.I / 2)} mA.`], result: `I = ${fmt(K1.I, 1)} mA, grup ${fmt(K1.Vp, 1)} V, kollar ${fmt(K1.I / 2)} mA. Sağlama: ${fmt(K1.V - K1.Vp, 1)} + ${fmt(K1.Vp, 1)} = ${K1.V} V ✓`, verify: [K1.I, 4.5, 0.001] } },
  { example: { title: 'Örnek 2: iki paralel grup seri', q: `${K2.V} V’a A grubu (150 Ω ∥ 300 Ω) ve B grubu (400 Ω ∥ 400 Ω) seri bağlı. Her direncin gerilimi ve akımı nedir?`, steps: [`A: 150·300 / 450 = ${fmt(K2.A, 0)} Ω. B: 400 / 2 = ${fmt(K2.B, 0)} Ω. R_eş = ${fmt(K2.R, 0)} Ω.`, `I = ${K2.V} / ${fmt(K2.R, 0)} ≈ ${fmt(K2.I * 1000, 1)} mA (iki gruptan da geçer).`, `V_A = ${fmt(K2.I * 1000, 1)} mA × ${fmt(K2.A, 0)} Ω ≈ ${fmt(K2.VA)} V, V_B ≈ ${fmt(K2.VB)} V.`, 'Kol akımları için her direnci kendi grubunun gerilimine böl; sonuçlar aşağıdaki tabloda.'], result: `Grupların gerilimi ${fmt(K2.VA)} V ve ${fmt(K2.VB)} V; toplamları ${K2.V} V ✓. A grubundaki iki akımın toplamı, B grubundakilerin toplamına eşit ✓ (KAY).`, verify: [K2.VB, 6.667, 0.001] } },
  { table: { head: ['Parça', 'Gerilim', 'Akım', 'Güç'], rows: K2_ROWS } },
  { example: { title: 'Örnek 3: uygulama devresinde R3 = 300 Ω olsaydı', q: `Uygulamadaki ${K3.V} V, R1 = ${K3.R1} Ω devresinde R3’ün yerinde de 300 Ω olsaydı toplam akım, R1’in gerilimi ve paralel grubun gerilimi ne olurdu?`, steps: [`300 ∥ 300 = ${fmt(K3.R23, 0)} Ω; R_eş = ${K3.R1} + ${fmt(K3.R23, 0)} = ${fmt(K3.R, 0)} Ω.`, `I = ${K3.V} / ${fmt(K3.R, 0)} = ${fmt(K3.I * 1000, 0)} mA.`, `V1 = ${fmt(K3.I * 1000, 0)} mA × ${K3.R1} Ω = ${fmt(K3.V1, 1)} V; grup: ${K3.V} − ${fmt(K3.V1, 1)} = ${fmt(K3.Vp, 1)} V. Her kol ${fmt((K3.Vp / 300) * 1000, 0)} mA.`], result: `I = ${fmt(K3.I * 1000, 0)} mA, V1 = ${fmt(K3.V1, 1)} V, grup ${fmt(K3.Vp, 1)} V. Uygulamadaki 600 Ω için aynı yolu izle.`, verify: [K3.I * 1000, 48, 0.001] } },
  { h: 'Sık yapılan hatalar ve gerçek dünya' },
  { box: 'mistake', text: '**Kaynak gerilimini doğrudan paralel gruba vermek.** Grubun önünde seri bir direnç varsa o direnç gerilimin bir kısmını alır; paralel grup kaynaktan daha az görür.' },
  { box: 'mistake', text: '**Yan yana çizilen iki direnci paralel sanmak.** Çizimde nerede durduklarına değil, uçlarının hangi düğümlere bağlı olduğuna bak. **Sağlamayı atlamak** da hatayı gizler: KGY ve KAY birkaç saniyede kontrol edilir.' },
  { box: 'tip', text: 'Gerçek devreleri çözen programlar (SPICE ve bu simülasyon) aynı yasaları **düğüm gerilimi yöntemiyle** matris hâline getirip çözer. Elle çözdüğün her devre, bilgisayarın yaptığının küçük bir örneğidir.' },
  { box: 'note', text: `Simülatörde her kablo 1 mΩ’dur. Kabloyla bağlanmış iki nokta, 40 mA akımda aralarında ${fmt(0.04 * WIRE_R * 1e6, 0)} µV fark gösterir; hesapta “aynı düğüm” saymak için bu fazlasıyla küçüktür.` },
  { recap: ['Seri: aradaki noktaya başka kol yok, akım aynı. Paralel: iki uç da aynı düğümlerde, gerilim aynı.', 'İçten dışa sadeleştir, toplam akımı bul, dıştan içe geri dön.', 'Paralel grubun gerilimi = kaynak − serideki düşümler (KGY).', 'Kol akımlarının toplamı grubun akımına eşittir (KAY).', 'Her çözümü KGY ve KAY ile sağla.'] },
  { check: [
    { q: '12 V’a 200 Ω seri, ardından 200 Ω ∥ 200 Ω bağlı. Toplam akım?', a: 'Paralel grup 100 Ω, R_eş = 300 Ω → I = 40 mA.' },
    { q: 'Karma bir devrede seri direnci büyütürsen paralel grubun gerilimi nasıl değişir?', a: 'Azalır: toplam akım düşer ve seri direnç gerilimin daha büyük payını alır.' },
    { q: 'Bir düğüme 50 mA giriyor, iki kol var ve biri 20 mA taşıyor. Diğeri?', a: 'KAY: 50 − 20 = 30 mA.' },
    { q: 'Çözümün sonunda gerilimlerin toplamı kaynağı tutmuyor. Nereye bakarsın?', a: 'Önce eşdeğer hesabına (paralel formülde tersini almayı unutmak sık hatadır), sonra paralel grubun doğru gerilimle çözüldüğüne.' },
  ] },
];

const TH_GUC = [
  { h: 'Neden önemli?' },
  { p: 'Telefon şarj olurken adaptör ılınır, ucuz bir uzatma kablosu çok yüklenince ısınır, yanlış seçilmiş bir direnç birkaç saniyede kararır. Hepsinin nedeni aynıdır: elektrik enerjisinin bir kısmı ısıya dönüşür. Ne kadar ısı çıkacağını hesaplamak, parçayı doğru seçmenin ve devreyi güvenli yapmanın yoludur.' },
  { h: 'Güç: enerjinin harcanma hızı' },
  { p: 'Bir parçadan geçen her coulomb yük, uçlar arasındaki gerilim kadar enerji bırakır. Saniyede bırakılan enerji **güçtür**; birimi **watt (W)**.' },
  { steps: ['Gerilimin tanımı: 1 V = 1 J / C (coulomb başına bırakılan enerji).', 'Akımın tanımı: 1 A = 1 C / s (saniyede geçen yük).', 'Çarp: V · I = (J / C) · (C / s) = J / s = watt.', 'V = I·R koyarsan P = I²·R; I = V / R koyarsan P = V² / R.'] },
  { formula: 'P = V · I = I² · R = V² / R', where: 'Üç biçim de Ohm yasasından türer; elindeki bilgiye uygun olanı seç.' },
  { box: 'tip', title: 'Şelale benzetmesi', text: 'Gerilim şelalenin yüksekliği, akım saniyede düşen su miktarıdır; güç ikisinin çarpımıdır. Benzetmenin sınırı: şelalede enerji suyla birlikte aşağı akar, devrede ise enerji yükle değil, telin çevresindeki elektrik ve manyetik alanlarla taşınır.' },
  { p: 'Dirençlerde bu güç tamamen **ısıya** dönüşür (Joule ısınması). Isıtıcılar, ütüler, saç kurutma makineleri bunu bilerek kullanır; elektronik devrelerde ise ısı istenmeyen bir kayıptır.' },
  { h: 'Anma gücü ve güvenlik payı' },
  { p: 'Her parçanın güvenle dayanabildiği bir güç sınırı vardır; buna **anma gücü** denir. Tasarımda parçalar genellikle anma güçlerinin **yarısında** çalıştırılır. Aşılırsa parça ısınır, değeri kayar, duman çıkarır ve yanar.' },
  { fig: plot({ series: [{ fn: (v) => (v * v) / 100, label: 'P (W), R = 100 Ω' }], x0: 0, x1: 12, y0: 0, y1: 1.5, xlabel: 'Gerilim (V)', ylabel: 'Güç (W)', hlines: [{ y: 0.25, label: '¼ W sınırı' }, { y: 1, label: '1 W' }] }), caption: 'Güç gerilimin karesiyle artar: gerilimi iki katına çıkarmak gücü dört katına çıkarır.' },
  { table: { head: ['Anma gücü', 'Yarım güç sınırı', '5 V’ta en küçük güvenli R'], rows: RATING_ROWS } },
  { example: { title: 'Örnek 1: LED devresinde kim ne kadar ısınır?', q: `${LED_VS} V, ${LED_STD} Ω ve kırmızı LED (≈ ${fmt(VF_RED, 1)} V) seri bağlı. Akım ≈ ${fmt(LED_I_STD, 1)} mA. Direnç ve LED kaçar mW harcar? ¼ W direnç yeter mi?`, steps: [`Direncin gerilimi ${fmt(LED_VS - VF_RED, 1)} V: P_R = ${fmt(LED_VS - VF_RED, 1)} V × ${fmt(LED_I_STD, 1)} mA ≈ ${fmt(G1_PR, 0)} mW.`, `LED: P = ${fmt(VF_RED, 1)} V × ${fmt(LED_I_STD, 1)} mA ≈ ${fmt(G1_PL, 0)} mW.`, `¼ W = 250 mW; yarım güç sınırı 125 mW. ${fmt(G1_PR, 0)} mW bunun çok altında.`], result: `Direnç ≈ ${fmt(G1_PR, 0)} mW, LED ≈ ${fmt(G1_PL, 0)} mW harcar; ¼ W direnç rahatça yeter.`, verify: [G1_PR, 64, 0.01] } },
  { example: { title: 'Örnek 2: 12 V’ta üç LED', q: `${G2_V} V’tan üç kırmızı LED’i seri, 20 mA civarında yakacaksın. Seri direnç kaç ohm, kaç watt’lık olmalı?`, steps: [`Dirence kalan: ${G2_V} − 3 × ${fmt(VF_RED, 1)} = ${fmt(G2_V - 3 * VF_RED, 1)} V → R = ${fmt(G2_V - 3 * VF_RED, 1)} / 0,020 = ${fmt(G2_R, 0)} Ω. Standart: ${G2_STD} Ω.`, `I = ${fmt(G2_V - 3 * VF_RED, 1)} / ${G2_STD} ≈ ${fmt(G2_I * 1000, 1)} mA.`, `P = I² · R = (${fmt(G2_I, 4)})² × ${G2_STD} ≈ ${fmt(G2_P, 3)} W.`], result: `${G2_STD} Ω; ${fmt(G2_P, 3)} W, ¼ W direncin yarım güç sınırının (0,125 W) hemen altında. Sınıra bu kadar yakınsa ½ W seçmek daha rahat bir tasarımdır.`, verify: [G2_P, 0.12, 0.01] } },
  { example: { title: 'Örnek 3: uygulamadaki direnç 7 V’ta', q: `Uygulamadaki 100 Ω, ¼ W direnci ${G3_V} V ile beslersen kaç watt harcar, anma gücünün kaç katıdır? Hangi anma gücü seçilmeli?`, steps: [`P = V² / R = ${G3_V * G3_V} / 100 = ${fmt(G3_P)} W.`, `${fmt(G3_P)} / 0,25 ≈ ${fmt(G3_K, 2)} kat: anma gücünün neredeyse iki katı.`, `Yarım güç kuralı: anma gücü ≥ 2 × ${fmt(G3_P)} = ${fmt(2 * G3_P)} W → 1 W direnç.`], result: `≈ ${fmt(G3_P)} W, yaklaşık ${fmt(G3_K, 2)} kat. Simülatörde bu direnç aşırı ısınma uyarısı verir ama yanmaz; gerçekte bu yük ömrünü ciddi kısaltır. 1 W seç.`, verify: [G3_P, 0.49, 0.001] } },
  { h: 'Simülatörde ısınma nasıl çalışır?' },
  { p: `Simülatör her direncin bir “ısı” değerini tutar. Bu değer, harcanan gücün anma gücüne oranına yaklaşık ${TAU} s’lik bir zaman sabitiyle yaklaşır. Oran 1’i geçince uyarı, daha yüksekte duman görünür; ısı 3’ü geçerse direnç yanar ve açık devre olur. Yani direnç ancak anma gücünün 3 katından fazlası sürerse yanar.` },
  { fig: plot({ series: [{ fn: (t) => 4 * (1 - Math.exp(-t / TAU)), label: '4 kat yük' }, { fn: (t) => 2 * (1 - Math.exp(-t / TAU)), label: '2 kat yük', color: '#f59e0b' }, { fn: () => 1, label: 'anma gücünde', color: '#22c55e' }], x0: 0, x1: 8, y0: 0, y1: 4.5, xlabel: 'Süre (s)', ylabel: 'Isı (P / P_anma)', hlines: [{ y: 3, label: 'yanma eşiği' }], vlines: [{ x: T_BURN4, label: `${fmt(T_BURN4, 1)} s` }] }), caption: `Simülatörün ısıl modeli. 4 kat yükte (uygulamadaki 10 V) eşik ≈ ${fmt(T_BURN4, 1)} s’de aşılır; 2 kat yük ısınır ama eşiğe hiç ulaşmaz.` },
  { h: 'Enerji ve fatura' },
  { formula: 'E = P · t', where: 'E: enerji · P: güç · t: süre. Faturada birim kilovat-saattir: 1 kWh = 1000 W × 1 saat.' },
  { box: 'example', text: '2000 W’lık bir ısıtıcı 3 saat çalışırsa: E = 2 kW × 3 h = 6 kWh. Birim fiyat 3 TL ise maliyet 18 TL.' },
  { h: 'Sık yapılan hatalar ve gerçek dünya' },
  { box: 'mistake', text: '**P = V · I’da kaynak gerilimini kullanmak.** Bir parçanın gücü için o parçanın **uçlarındaki** gerilim kullanılır. LED devresinde direncin gücü 5 V ile değil, direncin üzerindeki 3,1 V ile hesaplanır.' },
  { box: 'mistake', text: '**Watt ile watt-saati karıştırmak.** Watt bir hızdır (saniyede joule), watt-saat ise biriken enerji miktarıdır. “Lamba 100 kWh” değil “100 W”; “ayda 30 kWh harcadı” doğrudur.' },
  { box: 'warn', title: 'Simülatörde modellenmeyenler', text: 'Gerçek direncin değeri ısındıkça biraz kayar; simülatörde değer sabit kalır. Gerçekte ısının ne kadar çabuk atıldığı ortam sıcaklığına, kutuya, kartın bakır alanına bağlıdır; simülatörde her direnç aynı zaman sabitiyle ısınır. Ampul ise ayrı bir kuralla, gücü anma gücünün 2 katını aştığı anda yanar.' },
  { calc: { title: 'Güç hesaplayıcı', inputs: [{ k: 'V', label: 'Gerilim', unit: 'V', v: 12 }, { k: 'R', label: 'Direnç', unit: 'Ω', v: 470 }], out: (v) => { const P = (v.V * v.V) / v.R; return `I = ${((v.V / v.R) * 1000).toFixed(1)} mA, P = **${P.toFixed(3)} W** → ${P < 0.125 ? '¼ W direnç rahat yeter' : P < 0.25 ? '¼ W sınırda, ½ W seç' : P < 0.5 ? '½ W direnç kullan' : '1 W veya daha büyük direnç gerekir'}`; } } },
  { recap: ['P = V · I = I² · R = V² / R; birimi watt.', 'Dirençte harcanan güç ısıya dönüşür.', 'Yarım güç kuralı: parçayı anma gücünün en fazla yarısında çalıştır.', 'Gerilim iki katına çıkınca bir direncin gücü dört katına çıkar.', 'Enerji E = P · t; faturadaki birim kWh’dir.'] },
  { check: [
    { q: '220 Ω’luk dirençten 30 mA geçiyor. Kaç watt harcar, ¼ W yeter mi?', a: 'P = 0,03² × 220 ≈ 0,2 W. ¼ W’ın altında ama yarım güç sınırını (0,125 W) aşıyor; ½ W seçilmeli.' },
    { q: 'Bir direncin akımı yarıya inerse gücü ne olur?', a: 'Dörtte birine iner: P = I² · R.' },
    { q: '5 W’lık bir lamba günde 4 saat yanarsa 30 günde kaç kWh harcar?', a: '5 × 4 × 30 = 600 Wh = 0,6 kWh.' },
    { q: 'Simülatörde ¼ W’lık bir direnç 0,5 W harcarsa ne olur?', a: 'Isı değeri 2’ye yaklaşır: aşırı ısınma uyarısı verir ama yanma eşiği olan 3’e ulaşmadığı için yanmaz. Gerçekte bu yük direncin ömrünü kısaltır.' },
  ] },
];


export const L2 = [
  // ------------------------------------------------------------------ 2.1
  {
    id: 'l2-ohm',
    level: 2,
    title: '2.1 Ohm yasası: V = I · R',
    tagline: 'Elektroniğin en önemli formülü',
    duration: '20 dk',
    parts: ['Ayarlı güç kaynağı', 'Direnç', 'Multimetre'],
    goals: ['Gerilim, akım ve direnç arasındaki **doğrusal** ilişkiyi deneyle bulmak', 'V = I·R formülünü üç biçimde kullanmak', 'Akım–gerilim grafiğinin eğiminin direnç olduğunu görmek'],
    theory: TH_OHM,
    setup() {
      const L = lab();
      const ps = L.add('dcsupply', { voltage: 3, internalR: 0.01 }, -7, 0, 1);
      const r = L.add('resistor', { resistance: 220, ratedPower: 1 }, 2, -4);
      const am = L.add('ammeter', {}, 5, 2, 1);
      const vm = L.add('voltmeter', {}, 2, -9);
      L.wire(L.T(ps, '+'), L.T(r, 0), 'red');
      L.wire(L.T(r, 1), L.T(am, '+'), 'yellow');
      L.wire(L.T(am, '−'), L.T(ps, '−'), 'black');
      L.wire(L.T(vm, '+'), L.T(r, 0), 'red');
      L.wire(L.T(vm, '−'), L.T(r, 1), 'black');
      return L.c;
    },
    setupText: 'Ayarlı güç kaynağı (3 V) → **220 Ω** direnç → ampermetre. Voltmetre direncin uçlarında.',
    steps: [
      { kind: 'measure', text: 'Ampermetredeki akımı oku (**mA**).', unit: 'mA', answer: (x) => I(x, first(x, 'ammeter')) * 1000, why: 'I = 3 / 220 ≈ 13,6 mA.' },
      { text: 'Güç kaynağının gerilimini **6 V** yap.', hint: 'Güç kaynağını seç, kaydırıcıyı 6 V’a getir.', check: (x) => Math.abs((first(x, 'dcsupply')?.props.voltage ?? 0) - 6) < 0.05, why: 'Gerilimi iki katına çıkardın.' },
      { kind: 'measure', text: 'Yeni akım değeri kaç **mA**?', unit: 'mA', answer: (x) => I(x, first(x, 'ammeter')) * 1000, why: 'Akım da iki katına çıktı (~27,3 mA): akım gerilimle **doğru orantılıdır**.' },
      { kind: 'calc', text: 'Gerilim 6 V kalsın. Akımın **10 mA** olması için direnç kaç Ω olmalı?', unit: 'Ω', answer: 600, tol: 0.01, why: 'R = V / I = 6 / 0,010 = 600 Ω.' },
      { text: 'Direnci seç ve değerini hesapladığın **600 Ω** yap. Ampermetre ~10 mA göstermeli.', check: (x) => Math.abs(I(x, first(x, 'ammeter')) - 0.01) < 0.0005, why: 'Hesap ile simülasyon örtüştü: Ohm yasası direnç seçmenin temel aracıdır.' },
      { kind: 'measure', text: 'Voltmetre direncin uçlarında kaç V gösteriyor?', unit: 'V', answer: (x) => V(x, first(x, 'voltmeter')), why: 'Kaynağın tüm gerilimi (~6 V) direnç üzerinde düşüyor; ampermetrenin direnci yok denecek kadar küçük.' },
    ],
    quiz: [
      { q: '9 V’luk pile 450 Ω direnç bağlanırsa akım?', options: ['2 mA', '20 mA', '50 mA', '4,05 A'], answer: 1, explain: 'I = 9 / 450 = 0,02 A = 20 mA.' },
      { q: '2 kΩ’luk dirençten 3 mA geçiyor. Uçlarındaki gerilim?', options: ['0,6 V', '6 V', '1,5 V', '666 V'], answer: 1, explain: 'V = I·R = 0,003 × 2000 = 6 V (veya 3 mA × 2 kΩ = 6 V).' },
      { q: 'Direnç sabitken gerilim üç katına çıkarsa akım?', options: ['Üçte birine iner', 'Değişmez', 'Üç katına çıkar', 'Dokuz katına çıkar'], answer: 2, explain: 'I = V/R: R sabitken akım gerilimle doğru orantılıdır.' },
      { q: 'Akım–gerilim grafiğinde daha dik doğru hangi direnci gösterir?', options: ['Daha büyük direnç', 'Daha küçük direnç', 'Aynı direnç', 'Sonsuz direnç'], answer: 1, explain: 'Eğim I/V = 1/R; dik doğru = küçük direnç = aynı gerilimde çok akım.' },
    ],
    summary: ['**V = I · R** — üç büyüklükten ikisini biliyorsan üçüncüsünü bulursun.', 'R sabitken akım gerilimle doğru orantılıdır; V sabitken akım dirençle ters orantılıdır.', 'I–V grafiği omik parçalar için bir doğrudur; eğimi 1/R.', 'Hesapta birimleri tutarlı kullan: V = mA × kΩ kısayolu pratiktir.'],
    further: 'Direncin yerine bir ampul koy ve gerilimi 1 V adımlarla artırarak akımları not et. Simülatörde ampul sabit dirençli modellendiği için tam bir doğru elde edersin. Gerçek bir ampulde neden eğri çıkar? (Flamanın direnci ısındıkça artar; soğukken ölçülen direnç, yanarkenkinin onda biri kadar olabilir.)',
  },

  // ------------------------------------------------------------------ 2.2
  {
    id: 'l2-seri',
    level: 2,
    title: '2.2 Seri devre ve Kirchhoff gerilim yasası',
    tagline: 'Aynı akım, paylaşılan gerilim',
    duration: '20 dk',
    parts: ['Pil', '3 direnç', 'Multimetre'],
    goals: ['Seri devrede akımın her yerde **aynı** olduğunu görmek', 'Eşdeğer direnci hesaplamak: R = R₁ + R₂ + R₃', 'Gerilimlerin toplamının kaynağa eşit olduğunu (**KGY**) doğrulamak'],
    theory: TH_SERI,
    setup() {
      const L = lab();
      const b = L.add('battery', { voltage: 12, internalR: 0 }, -9, 0, 1);
      const r1 = L.add('resistor', { resistance: 100 }, -4, -4);
      const r2 = L.add('resistor', { resistance: 200 }, 2, -4);
      const r3 = L.add('resistor', { resistance: 300 }, 7, 0, 1);
      L.wire(L.T(b, '+'), L.T(r1, 0), 'red');
      L.wire(L.T(r1, 1), L.T(r2, 0), 'yellow');
      L.wire(L.T(r2, 1), L.T(r3, 0), 'yellow');
      L.wire(L.T(r3, 1), L.T(b, '−'), 'black');
      L.add('multimeter', { mode: 'vdc' }, -1, 7);
      return L.c;
    },
    setupText: '12 V pil ile seri bağlı **R1 = 100 Ω, R2 = 200 Ω, R3 = 300 Ω**. Multimetre masada.',
    steps: [
      { kind: 'calc', text: 'Devrenin **eşdeğer direnci** kaç Ω?', unit: 'Ω', answer: 600, tol: 0.001, why: '100 + 200 + 300 = 600 Ω.' },
      { kind: 'calc', text: 'Devreden geçen akım kaç **mA**?', unit: 'mA', answer: 20, tol: 0.01, why: 'I = 12 V / 600 Ω = 20 mA. Bu akım üç dirençten de geçer.' },
      { text: 'Multimetreyi **V ⎓** kademesinde **R2’nin uçlarına** bağla.', check: (x) => { const v = meter(x, 'vdc'); return v != null && Math.abs(Math.abs(v) - 4) < 0.15; }, why: 'R2 üzerinde 20 mA × 200 Ω = 4 V düşüyor.' },
      { kind: 'measure', text: 'Probları **R3**’e taşı. R3’ün gerilimi kaç V?', unit: 'V', answer: (x) => V(x, res(x)[2]), why: 'V3 = 20 mA × 300 Ω = 6 V. En büyük direnç gerilimin en büyük payını aldı.' },
      { kind: 'predict', text: 'R1 (2 V) + R2 (4 V) + R3 (6 V) toplamı neye eşittir?', options: ['Pilin gerilimine (12 V)', 'Hiçbir şeye, rastgele', 'Akıma'], answer: 0, why: 'Kirchhoff’un gerilim yasası: döngüdeki düşümlerin toplamı kaynağa eşittir.' },
      { text: 'R2’yi **kısa devre** etmeden, değerini **0,6 kΩ**’a (600 Ω) çıkar. Akım ne oldu?', check: (x) => Math.abs((res(x)[1]?.props.resistance ?? 0) - 600) < 1 && Math.abs(I(x, res(x)[0]) - 0.012) < 0.0005, why: 'R_eş 1000 Ω oldu, akım 12 mA’e düştü. Seri devrede bir parçanın değişmesi **hepsinin** akımını etkiler.' },
    ],
    quiz: [
      { q: 'Seri bağlı 1 kΩ ve 2 kΩ’un eşdeğeri?', options: ['0,67 kΩ', '1,5 kΩ', '3 kΩ', '2 kΩ'], answer: 2, explain: 'Seride toplanır: 3 kΩ.' },
      { q: 'Seri devrede hangi büyüklük tüm parçalarda aynıdır?', options: ['Gerilim', 'Akım', 'Güç', 'Direnç'], answer: 1, explain: 'Tek yol olduğu için akım aynıdır; gerilim dirençle orantılı paylaşılır.' },
      { q: '9 V kaynağa seri iki eşit direnç bağlı. Her birinin gerilimi?', options: ['9 V', '4,5 V', '18 V', '3 V'], answer: 1, explain: 'Eşit dirençler gerilimi eşit paylaşır: 9 / 2 = 4,5 V.' },
    ],
    summary: ['Seri devrede **akım her yerde aynıdır**.', '**R_eş = R₁ + R₂ + …**', '**KGY:** kaynak gerilimi = parçaların gerilimlerinin toplamı.', 'Büyük direnç gerilimin büyük payını alır; bir parça koparsa tüm devre durur.'],
  },

  // ------------------------------------------------------------------ 2.3
  {
    id: 'l2-paralel',
    level: 2,
    title: '2.3 Paralel devre ve Kirchhoff akım yasası',
    tagline: 'Aynı gerilim, paylaşılan akım',
    duration: '20 dk',
    parts: ['Pil', 'Ampuller', 'Ampermetreler'],
    goals: ['Paralel kollarda gerilimin **aynı** olduğunu görmek', 'Kol akımlarının toplamının ana akıma eşit olduğunu (**KAY**) doğrulamak', 'Paralel eşdeğer direnci hesaplamak'],
    theory: TH_PARALEL,
    setup() {
      const L = lab();
      const b = L.add('battery', { voltage: 6, internalR: 0 }, -10, 0, 1);
      const am = L.add('ammeter', {}, -6, -5);
      const j1 = L.add('junction', {}, -2, -5);
      const j2 = L.add('junction', {}, -2, 5);
      const lamps = [12, 24, 36].map((R, i) => L.add('lamp', { resistance: R, ratedPower: 5 }, 2 + i * 4, 0, 1));
      L.wire(L.T(b, '+'), L.T(am, '+'), 'red');
      L.wire(L.T(am, '−'), L.T(j1, 0), 'red');
      L.wire(L.T(b, '−'), L.T(j2, 0), 'black');
      let pa = L.T(j1, 0);
      let pb = L.T(j2, 0);
      lamps.forEach((lp) => {
        L.wire(pa, L.T(lp, 0), 'red');
        L.wire(pb, L.T(lp, 1), 'black');
        pa = L.T(lp, 0);
        pb = L.T(lp, 1);
      });
      return L.c;
    },
    setupText: '6 V pil, ana hatta bir **ampermetre** ve paralel bağlı **12 Ω, 24 Ω, 36 Ω** ampuller.',
    steps: [
      { kind: 'measure', text: 'Ana hattaki ampermetre kaç **A** gösteriyor?', unit: 'A', answer: (x) => I(x, first(x, 'ammeter')), why: 'Toplam akım ≈ 0,917 A: üç kolun akımlarının toplamı.' },
      { kind: 'calc', text: '**12 Ω**’luk ampulden geçen akımı hesapla (A).', unit: 'A', answer: 0.5, tol: 0.01, why: 'Her kolda 6 V var: I = 6 / 12 = 0,5 A.' },
      { kind: 'observe', text: 'Ampulleri tek tek seçip sağ paneldeki **Gerilim** değerlerine bak. Hepsi kaç volt?', why: 'Hepsi 6 V: paralel kollarda gerilim aynıdır. Akımlar ise farklıdır (0,5 A, 0,25 A, 0,167 A).' },
      { kind: 'predict', text: '36 Ω’luk ampulü **silersek** ana hattaki akım ne olur?', options: ['Artar', 'Azalır', 'Aynı kalır'], answer: 1, why: 'Bir kol eksilince o kolun akımı (0,167 A) toplamdan düşer; diğer ampuller etkilenmez.' },
      { text: 'Deneyelim: 36 Ω’luk ampulü (en sağdaki) **sil**. Diğer iki ampul yanmaya devam etmeli.', check: (x) => comps(x, 'lamp').length === 2 && Math.abs(I(x, first(x, 'ammeter')) - 0.75) < 0.03, why: 'Ana akım 0,75 A’e indi; kalan ampullerin parlaklığı değişmedi. Seri devrenin aksine paralelde kollar birbirinden bağımsızdır.' },
      { kind: 'calc', text: 'Kalan **12 Ω ∥ 24 Ω**’un eşdeğer direnci kaç Ω?', unit: 'Ω', answer: 8, tol: 0.01, why: '12·24 / (12+24) = 288 / 36 = 8 Ω. Kontrol: 6 V / 8 Ω = 0,75 A ✓' },
    ],
    quiz: [
      { q: 'İki eşit 100 Ω direnç paralel bağlanırsa eşdeğer?', options: ['200 Ω', '100 Ω', '50 Ω', '25 Ω'], answer: 2, explain: 'Eşit dirençlerde R/n: 100 / 2 = 50 Ω.' },
      { q: 'Bir düğüme 3 A ve 2 A giriyor, bir kol 4 A çıkarıyor. Diğer çıkış kolu?', options: ['1 A', '5 A', '9 A', '0 A'], answer: 0, explain: 'KAY: girenler = çıkanlar → 5 = 4 + I → I = 1 A.' },
      { q: 'Evdeki lambalar neden paralel bağlıdır?', options: ['Daha ucuz olduğu için', 'Her biri tam şebeke gerilimini alsın ve bağımsız çalışsın diye', 'Akım azalsın diye', 'Seri bağlanamaz'], answer: 1, explain: 'Paralelde her yük kaynağın tam gerilimini görür ve biri kapanınca diğerleri etkilenmez.' },
    ],
    summary: ['Paralel kollarda **gerilim aynıdır**.', '**KAY:** düğüme giren akımlar = çıkan akımlar; I = I₁ + I₂ + …', '**1/R_eş = 1/R₁ + 1/R₂ + …**; eşdeğer en küçük koldan da küçüktür.', 'Kol eklemek toplam akımı artırır; kollar birbirinden bağımsızdır.'],
  },

  // ------------------------------------------------------------------ 2.4
  {
    id: 'l2-bolucu',
    level: 2,
    title: '2.4 Gerilim bölücü ve potansiyometre',
    tagline: 'Bir gerilimden daha küçüğünü elde etmek',
    duration: '20 dk',
    parts: ['Pil', 'Dirençler', 'Potansiyometre', 'Multimetre'],
    goals: ['Gerilim bölücü formülünü türetmek ve kullanmak', 'Potansiyometrenin ayarlı bir bölücü olduğunu anlamak', 'Yükün bölücüyü nasıl bozduğunu (yükleme etkisi) görmek'],
    theory: TH_BOLUCU,
    setup() {
      const L = lab();
      const b = L.add('battery', { voltage: 9, internalR: 0 }, -9, 0, 1);
      const r1 = L.add('resistor', { resistance: 10000 }, -3, -4);
      const r2 = L.add('resistor', { resistance: 4700 }, 2, 0, 1);
      const vm = L.add('voltmeter', {}, 7, 0, 1);
      L.wire(L.T(b, '+'), L.T(r1, 0), 'red');
      L.wire(L.T(r1, 1), L.T(r2, 0), 'yellow');
      L.wire(L.T(r2, 1), L.T(b, '−'), 'black');
      L.wire(L.T(vm, '+'), L.T(r2, 0), 'yellow');
      L.wire(L.T(vm, '−'), L.T(r2, 1), 'black');
      L.add('potentiometer', { resistance: 10000, position: 50 }, -2, 7);
      return L.c;
    },
    setupText: '9 V → **R1 = 10 kΩ** → **R2 = 4,7 kΩ** → GND bölücüsü; voltmetre R2 üzerinde. Ayrıca masada bağlanmamış bir 10 kΩ potansiyometre var.',
    steps: [
      { kind: 'calc', text: 'Formülle çıkış gerilimini hesapla.', unit: 'V', answer: (9 * 4.7) / 14.7, tol: 0.01, why: '9 × 4700 / 14 700 ≈ 2,88 V.' },
      { kind: 'measure', text: 'Voltmetrenin gösterdiği değeri yaz.', unit: 'V', answer: (x) => V(x, first(x, 'voltmeter')), why: 'Ölçüm hesapla örtüşüyor. Voltmetrenin 10 MΩ iç direnci 4,7 kΩ’dan çok büyük olduğu için bölücüyü bozmuyor.' },
      { kind: 'predict', text: 'Çıkışa (R2’ye paralel) **4,7 kΩ’luk bir yük** bağlarsak çıkış gerilimi?', options: ['Aynı kalır', 'Belirgin şekilde düşer', 'Artar'], answer: 1, why: '4,7 kΩ ∥ 4,7 kΩ = 2,35 kΩ olur; bölücünün alt kolu küçülür ve çıkış ~1,71 V’a düşer. Yükleme etkisi!' },
      { text: 'Şimdi **potansiyometreyi** bölücü olarak kullan: iki dış ucunu pilin + ve − ucuna, **orta ucunu** voltmetrenin + ucuna bağla (voltmetrenin − ucu pilin − ucunda kalsın). R1–R2 bölücüsünü silebilirsin.', hint: 'Potansiyometrenin terminalleri: 1, Orta, 3.', check: (x) => {
          const p = first(x, 'potentiometer');
          if (!p || I(x, p) < 1e-5) return false;
          const v = V(x, first(x, 'voltmeter'));
          const f = p.props.position / 100;
          return v > 0.3 && (Math.abs(v - 9 * f) < 0.3 || Math.abs(v - 9 * (1 - f)) < 0.3);
        }, why: 'Potansiyometrenin orta ucu ayarlı bir bölücü çıkışı veriyor.' },
      { text: 'Potansiyometreyi çevirip voltmetrede **yaklaşık 3,3 V** elde et.', hint: 'Potansiyometreyi seçip “Konum” kaydırıcısını oynat.', check: (x) => Math.abs(V(x, first(x, 'voltmeter')) - 3.3) < 0.15, why: '3,3 V, mikrodenetleyicilerin (ESP32, Pico) çalışma gerilimidir. Bir bölücü 5 V’luk bir sinyali 3,3 V’luk bir girişe uygun hâle getirmek için sık kullanılır.' },
    ],
    quiz: [
      { q: '12 V, R1 = R2 = 1 kΩ bölücüsünün çıkışı?', options: ['12 V', '6 V', '3 V', '0 V'], answer: 1, explain: 'Eşit dirençler: çıkış girişin yarısı.' },
      { q: '5 V’tan 1 V elde etmek için R1/R2 oranı ne olmalı?', options: ['1/4', '4', '5', '1'], answer: 1, explain: 'Vç/Vg = R2/(R1+R2) = 1/5 → R1 = 4·R2.' },
      { q: 'Gerilim bölücüyle neden motor beslenmez?', options: ['Motor gerilim istemez', 'Yük akımı bölücüyü bozar, çıkış düşer ve dirençlerde enerji boşa harcanır', 'Bölücü AC üretir', 'Motor çok küçüktür'], answer: 1, explain: 'Yük, alt kola paralel olur ve çıkışı düşürür; ayrıca dirençler ısıya enerji harcar. Bunun için regülatör kullanılır.' },
    ],
    summary: ['**Vç = Vg · R₂ / (R₁ + R₂)**', 'Potansiyometre ayarlı bir gerilim bölücüdür (orta uç = çıkış).', 'Yük direnci R₂’den en az 10 kat büyük olmalı; yoksa çıkış düşer.', 'Bölücüler ölçüm/sinyal içindir; güç beslemek için regülatör kullanılır.'],
  },

  // ------------------------------------------------------------------ 2.5
  {
    id: 'l2-kirchhoff',
    level: 2,
    title: '2.5 Karma devre çözümü (Kirchhoff yasaları)',
    tagline: 'Seri ve paralel birlikte',
    duration: '25 dk',
    parts: ['Pil', 'Dirençler', 'Ampermetre'],
    goals: ['Karma devreyi adım adım sadeleştirmek', 'KAY ve KGY’yi birlikte uygulamak', 'Hesaplanan değerleri simülasyonla doğrulamak'],
    theory: TH_KARMA,
    setup() {
      const L = lab();
      const b = L.add('battery', { voltage: 12, internalR: 0 }, -10, 0, 1);
      const r1 = L.add('resistor', { resistance: 100 }, -5, -4);
      const j1 = L.add('junction', {}, 0, -4);
      const j2 = L.add('junction', {}, 0, 4);
      const r2 = L.add('resistor', { resistance: 300 }, 2, 0, 1);
      const r3 = L.add('resistor', { resistance: 600 }, 7, 0, 1);
      L.wire(L.T(b, '+'), L.T(r1, 0), 'red');
      L.wire(L.T(r1, 1), L.T(j1, 0), 'yellow');
      L.wire(L.T(j1, 0), L.T(r2, 0), 'yellow');
      L.wire(L.T(j1, 0), L.T(r3, 0), 'yellow');
      L.wire(L.T(r2, 1), L.T(j2, 0), 'black');
      L.wire(L.T(r3, 1), L.T(j2, 0), 'black');
      L.wire(L.T(j2, 0), L.T(b, '−'), 'black');
      L.add('multimeter', { mode: 'vdc' }, -3, 8);
      return L.c;
    },
    setupText: '12 V → **R1 = 100 Ω** → (**R2 = 300 Ω ∥ R3 = 600 Ω**) karma devresi ve bir multimetre.',
    steps: [
      { kind: 'calc', text: 'R2 ∥ R3 eşdeğeri kaç Ω?', unit: 'Ω', answer: 200, tol: 0.01, why: '300 × 600 / 900 = 200 Ω.' },
      { kind: 'calc', text: 'Toplam akım kaç **mA**?', unit: 'mA', answer: 40, tol: 0.01, why: 'R_eş = 300 Ω → 12 / 300 = 40 mA.' },
      { kind: 'calc', text: 'Paralel grubun (R2 ve R3) gerilimi kaç V?', unit: 'V', answer: 8, tol: 0.01, why: 'R1’de 4 V düşer (KGY): 12 − 4 = 8 V.' },
      { text: 'Hesabını doğrula: multimetreyi **R3’ün uçlarına** bağla.', check: (x) => { const v = meter(x, 'vdc'); return v != null && Math.abs(Math.abs(v) - 8) < 0.2; }, why: 'Ölçüm 8 V: R2 ve R3 paralel oldukları için ikisi de 8 V görür.' },
      { kind: 'calc', text: 'R3’ten geçen akım kaç **mA**?', unit: 'mA', answer: 8 / 0.6, tol: 0.02, why: '8 V / 600 Ω ≈ 13,3 mA. R2’den 26,7 mA geçer; toplam 40 mA ✓ (KAY).' },
      { kind: 'predict', text: 'R3’ü **sökersek** R1’in gerilimi?', options: ['Artar', 'Azalır', 'Değişmez'], answer: 1, why: 'Paralel grup 300 Ω’a çıkar, R_eş 400 Ω olur ve akım 30 mA’e düşer: V1 = 3 V (azalır), R2’nin gerilimi 9 V’a çıkar.' },
    ],
    quiz: [
      { q: 'Karma devre çözerken ilk adım genellikle nedir?', options: ['Toplam akımı tahmin etmek', 'Paralel ve seri grupları eşdeğerleriyle sadeleştirmek', 'Rastgele ölçüm yapmak', 'Pili değiştirmek'], answer: 1, explain: 'Önce sadeleştirip toplam eşdeğeri bulursun, sonra geri dönerek ayrıntıları hesaplarsın.' },
      { q: 'KGY neyin korunumuna dayanır?', options: ['Yükün', 'Enerjinin', 'Kütlenin', 'Momentumun'], answer: 1, explain: 'Döngüde bir yükün kazandığı ve kaybettiği enerji eşittir: enerji korunumu. KAY ise yük korunumudur.' },
    ],
    summary: ['Sadeleştir → toplam akımı bul → geri giderek her parçayı çöz → sağlama yap.', '**KAY** yük korunumu, **KGY** enerji korunumudur.', 'Simülasyon da aynı yasaları düğüm gerilimi yöntemiyle çözer.'],
  },

  // ------------------------------------------------------------------ 2.6
  {
    id: 'l2-guc',
    level: 2,
    title: '2.6 Güç, enerji ve ısınma',
    tagline: 'Neden parçalar ısınır ve yanar?',
    duration: '20 dk',
    parts: ['Güç kaynağı', 'Direnç', 'Ampul'],
    goals: ['Elektriksel gücü hesaplamak: P = V·I = I²·R = V²/R', 'Anma gücünün aşılmasının sonuçlarını görmek', 'Enerjiyi (Wh, kWh) hesaplamak'],
    theory: TH_GUC,
    setup() {
      const L = lab();
      const ps = L.add('dcsupply', { voltage: 5, internalR: 0.01 }, -7, 0, 1);
      const r = L.add('resistor', { resistance: 100, ratedPower: 0.25 }, 2, -4);
      L.wire(L.T(ps, '+'), L.T(r, 0), 'red');
      L.wire(L.T(r, 1), L.T(ps, '−'), 'black');
      return L.c;
    },
    setupText: 'Ayarlı güç kaynağına (5 V) bağlı **100 Ω, ¼ W** bir direnç.',
    steps: [
      { kind: 'calc', text: '5 V’ta direncin harcadığı güç kaç **W**?', unit: 'W', answer: 0.25, tol: 0.01, why: 'P = V² / R = 25 / 100 = 0,25 W: tam anma gücü sınırında!' },
      { kind: 'observe', text: 'Direnci seç ve sağ paneldeki **Güç** değerine bak. Sonra 10 saniye kadar bekle: direnç ısınıyor mu?', why: 'Sınırda çalışan direnç ısınır ama yanmaz. Gerçek tasarımda yarım güç kuralıyla ½ W direnç seçilirdi.' },
      { kind: 'predict', text: 'Gerilimi **10 V** yaparsak güç ne olur?', options: ['0,5 W (iki katı)', '1 W (dört katı)', '0,25 W (aynı)'], answer: 1, why: 'P = V²/R: gerilim iki katı → güç dört katı = 1 W. ¼ W direnç için çok fazla.' },
      { text: 'Güç kaynağını **10 V** yap ve direncin ısınıp **duman çıkardığını**, sonra yandığını izle.', hint: 'Bekle — ısınma birkaç saniye sürer.', check: (x) => !!first(x, 'resistor')?.props.burned, why: 'Direnç anma gücünün 4 katında çalıştı; ısı atılamadı ve direnç yanarak açık devre oldu.' },
      { text: 'Doğru parçayı seç: direnci yenisiyle değiştir ve **anma gücünü 2 W** yap. 10 V’ta artık güvenle çalışmalı.', check: (x) => { const r = first(x, 'resistor'); return r && !r.props.burned && r.props.ratedPower >= 2 && I(x, r) > 0.09; }, why: '1 W harcayan direnç için 2 W anma gücü = %50 güvenlik payı. Doğru güç seçimi uzun ömürlü devrelerin sırrıdır.' },
    ],
    quiz: [
      { q: '12 V’ta 2 A çeken bir cihazın gücü?', options: ['6 W', '14 W', '24 W', '0,17 W'], answer: 2, explain: 'P = V·I = 12 × 2 = 24 W.' },
      { q: '1 kΩ dirençten 20 mA geçiyor. Güç?', options: ['0,02 W', '0,4 W', '20 W', '0,2 W'], answer: 1, explain: 'P = I²·R = 0,02² × 1000 = 0,4 W — ¼ W direnç yetmez!' },
      { q: '100 W’lık bir lamba 10 saat yanarsa kaç kWh harcar?', options: ['0,1 kWh', '1 kWh', '10 kWh', '1000 kWh'], answer: 1, explain: '100 W × 10 h = 1000 Wh = 1 kWh.' },
    ],
    summary: ['**P = V·I = I²·R = V²/R** (watt).', 'Dirençlerde güç ısıya dönüşür; anma gücü aşılırsa parça yanar.', 'Güvenlik için parçayı anma gücünün yarısında çalıştır.', 'Enerji **E = P·t**; faturadaki birim kWh’dir.'],
  },
];

void rep;
void plot;
