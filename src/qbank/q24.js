// Soru Bankası — Seviye 24: Elektromanyetik alan teorisi
// Bütün sayılar aşağıdaki sabitlerden hesaplanır; verify ikinci bir yoldan (enerji yoğunluğu, relüktans, sayısal integral…) denetler.
import { sketch, sym } from '../lessons/kit.js';

const fmt = (x, d = 2) => x.toFixed(d).replace('.', ',').replace('-', '−');
const PI = Math.PI;
const EPS0 = 8.854e-12;
const MU0 = 4 * PI * 1e-7;
const QE = 1.602e-19;
const ME = 9.109e-31;
const C0 = 1 / Math.sqrt(MU0 * EPS0);
const deg = (r) => (r * 180) / PI;

// ================================================================ 24.1 Gauss ve kapasitans
const AP = 100e-4;
const DP = 0.1e-3;
const CP = (EPS0 * AP) / DP;
const VP = 10;
const EP = VP / DP;
const QP = CP * VP;
const QPg = EPS0 * EP * AP; // σ = ε0E, Q = σA
const C1 = 100e-6;
const Q1 = C1 * 10;
const W1 = 0.5 * C1 * 100;
const VF = Q1 / (C1 + C1);
const WLOSS = W1 - 0.5 * (2 * C1) * VF * VF;
const WLOSSb = 0.5 * ((C1 * C1) / (C1 + C1)) * 100;
const C2b = 300e-6;
const VFb = Q1 / (C1 + C2b);
const CPd = 3 * CP;
const WPa = 0.5 * CP * VP * VP;
const WPc = 0.5 * CPd * VP * VP; // bağlıyken
const WPi = (QP * QP) / (2 * CPd); // yalıtılmışken
const WDENS = 0.5 * EPS0 * EP * EP;
const WVOL = WDENS * AP * DP;
// koaksiyel
const CA = 0.45e-3;
const CB = 1.47e-3;
const ER = 2.25;
const CPRIME = (2 * PI * EPS0 * ER) / Math.log(CB / CA);
let invC = 0;
{
  const N = 20000;
  const dr = (CB - CA) / N;
  for (let i = 0; i < N; i++) {
    const r = CA + (i + 0.5) * dr;
    invC += dr / (2 * PI * EPS0 * ER * r);
  }
}
const CPRIMEnum = 1 / invC;
const EMAX = 100 / (CA * Math.log(CB / CA));
const EBD = 3e6;
const VBD = EBD * DP;
// dokunmatik tasarım
const ATOUCH = 1e-4;
const DGLASS = 1e-3;
const CT = (EPS0 * 7 * ATOUCH) / DGLASS;
const RT = 1e6;
const TAUT = RT * CT;
const COUNTS = TAUT * 16e6;

const capFig = sketch(
  `${sym.wire([[60, 40], [320, 40]])}${sym.wire([[60, 120], [320, 120]])}${sym.text(190, 30, '+Q  (yüzey yük yoğunluğu σ = Q/A)')}${sym.text(190, 140, '−Q')}${[90, 140, 190, 240, 290].map((x) => sym.arrow(x, 46, x, 114)).join('')}${sym.text(340, 84, 'E = σ/ε', 'sk-t', 'start')}${sym.text(30, 84, 'd', 'sk-t', 'start')}`,
  380,
  150,
);

const gauss = {
  id: 'l24-gauss',
  intro: [
    { h: 'Elektrik alan ve Gauss yasası' },
    { p: 'Bir yük çevresinde **elektrik alan** E (V/m) oluşturur. Kapalı bir yüzeyden çıkan toplam elektrik akısı, yüzeyin içindeki serbest yüke eşittir: **Gauss yasası**. Simetrik durumlarda (düzlem, silindir, küre) alanı tek satırda bulmayı sağlar. Malzeme içinde **elektrik akı yoğunluğu** D = εE kullanılır; ε = ε₀ε_r, ε₀ ≈ 8,854·10⁻¹² F/m.' },
    { formula: '∮ D · dS = Q_serbest        D = ε·E = ε₀·ε_r·E\nParalel plaka:  E = σ/ε = V/d,   C = Q/V = ε₀·ε_r·A/d', where: 'σ = Q/A: yüzey yük yoğunluğu (C/m²), A: plaka alanı (m²), d: aralık (m). Kenar etkileri (saçaklanma) d ≪ √A iken ihmal edilir.' },
    { fig: capFig, caption: 'Paralel plakalı kondansatör: alan çizgileri +Q’dan −Q’ya, aralıkta düzgün; E = σ/ε.' },
    { formula: 'Enerji:  W = ½·C·V² = ½·Q·V = Q²/(2C)        Enerji yoğunluğu:  w_e = ½·ε·E²  (J/m³)\nYük paylaşımı:  V_son = C₁V₁/(C₁ + C₂),   kaybolan enerji = ½·(C₁C₂/(C₁ + C₂))·V₁²', where: 'Enerji kondansatörün içinde, alanın bulunduğu hacimde durur. Yük paylaşımında yük korunur, enerji korunmaz.' },
    { list: [
      'Aralığı yarıya indirmek C’yi iki katına çıkarır; ε_r’li dielektrik C’yi ε_r katına çıkarır.',
      '**Kaynağa bağlıyken** (V sabit) dielektrik sokulursa Q ve W ε_r katına çıkar; **yalıtılmışken** (Q sabit) V ve W ε_r’ye bölünür.',
      'Havanın delinme alanı tipik olarak ≈ 3 MV/m’dir: 0,1 mm aralık ≈ 300 V’ta atlar.',
      'Koaksiyel hatta C′ = 2πε/ln(b/a); en büyük alan iç iletkenin yüzeyindedir.',
    ] },
    { box: 'mistake', text: 'Yük paylaşımında enerjinin korunduğunu varsaymak: 10 V’a dolu 100 µF, boş 100 µF ile paylaşınca son gerilim 7,07 V değil 5 V’tur (yük korunur). Kaybolan yarı enerji dirençte (R ne olursa olsun) ısıya, çok küçük R’de ışımaya gider.' },
  ],
  questions: [
    {
      kind: 'kavram',
      diff: 1,
      q: 'Gauss yasasını sözle ifade et. Kapalı bir yüzeyin içinde net yük yoksa yüzeyden geçen alan çizgileri hakkında ne söylenebilir? Örnekle açıkla.',
      solution: [
        'Gauss yasası: kapalı bir yüzeyden dışarı çıkan toplam elektrik akısı (∮D·dS), yüzeyin içindeki serbest yüke eşittir.',
        'İçerde net yük yoksa toplam akı sıfırdır: yüzeye giren her alan çizgisi bir yerden çıkar. Alan sıfır olmak zorunda değildir.',
        'Örnek: kondansatörün aralığına konmuş (plakalara değmeyen) küçük bir kutu; alan çizgileri üst yüzden girip alt yüzden çıkar, net akı sıfır. Kutu bir plakayı içine alırsa net akı o plakanın yüküne eşit olur.',
      ],
      answer: 'Net akı = içerdeki yük; yük yoksa giren akı = çıkan akı (alan sıfır olmayabilir).',
    },
    {
      kind: 'hesap',
      diff: 1,
      q: 'Plaka alanı 100 cm², aralığı 0,1 mm olan hava aralıklı kondansatör 10 V’a bağlanıyor. Kapasitansı, aralıktaki alanı ve plakadaki yükü bul.',
      given: ['A = 100 cm² = 10⁻² m²', 'd = 0,1 mm', 'V = 10 V, ε_r = 1'],
      solution: [
        `C = ε₀A/d = 8,854·10⁻¹² × 10⁻² / 10⁻⁴ = ${fmt(CP * 1e12, 1)} pF.`,
        `E = V/d = 10/10⁻⁴ = ${fmt(EP / 1000, 0)} kV/m.`,
        `Q = C·V = ${fmt(QP * 1e9, 2)} nC. (Gauss ile: σ = ε₀E, Q = σA aynı sonucu verir.)`,
      ],
      answer: `C ≈ ${fmt(CP * 1e12, 0)} pF, E = 100 kV/m, Q ≈ ${fmt(QP * 1e9, 2)} nC`,
      verify: [[QP, QPg, 0.001]],
    },
    {
      kind: 'hesap',
      diff: 1,
      q: '100 µF’lık kondansatör 10 V’a dolduruluyor. Depolanan yükü ve enerjiyi bul.',
      given: ['C = 100 µF, V = 10 V'],
      solution: [
        `Q = C·V = 100·10⁻⁶ × 10 = ${fmt(Q1 * 1000, 1)} mC.`,
        `W = ½CV² = ½ × 100·10⁻⁶ × 100 = ${fmt(W1 * 1000, 1)} mJ.`,
        'Kontrol: W = ½QV = ½ × 10⁻³ × 10 = 5 mJ.',
      ],
      answer: `Q = ${fmt(Q1 * 1000, 0)} mC, W = ${fmt(W1 * 1000, 0)} mJ`,
      verify: [[W1, 0.5 * Q1 * 10, 0.001]],
    },
    {
      kind: 'hesap',
      diff: 2,
      q: '10 V’a dolu 100 µF’lık C1, kaynaktan ayrılıp bir direnç üzerinden boş C2’ye bağlanıyor. (a) C2 = 100 µF ve (b) C2 = 300 µF için son gerilimi bul; (a) için dirençte ısıya dönüşen enerjiyi hesapla.',
      given: ['C1 = 100 µF, V₁ = 10 V', 'C2 boş'],
      hint: 'Yük korunur.',
      solution: [
        'Yük korunumu: C1·V₁ = (C1 + C2)·V_son.',
        `(a) V_son = 1 mC / 200 µF = ${fmt(VF, 1)} V. (b) V_son = 1 mC / 400 µF = ${fmt(VFb, 1)} V.`,
        `(a) Önce 5 mJ, sonra ½ × 200 µF × 5² = ${fmt(0.5 * 2 * C1 * VF * VF * 1000, 1)} mJ → ısı ${fmt(WLOSS * 1000, 1)} mJ.`,
        'Yorum: kayıp direncin değerinden bağımsızdır; R yalnız sürenin (τ = R·C1C2/(C1 + C2)) ölçeğini belirler.',
      ],
      answer: `(a) 5 V, ısı ${fmt(WLOSS * 1000, 1)} mJ; (b) ${fmt(VFb, 1)} V`,
      verify: [[WLOSS, WLOSSb, 0.001]],
    },
    {
      kind: 'hesap',
      diff: 2,
      q: '885 pF’lık hava aralıklı kondansatör 10 V’a doldurulduktan sonra aralığı ε_r = 3 olan dielektrikle dolduruluyor. (a) Kaynak bağlıyken, (b) kaynaktan ayrıldıktan sonra yapılırsa yük, gerilim ve enerji nasıl değişir? Sayısal hesapla.',
      given: ['C = 885,4 pF, V = 10 V', 'ε_r = 3'],
      solution: [
        `Her iki durumda C → 3C = ${fmt(CPd * 1e12, 0)} pF. İlk enerji ½CV² = ${fmt(WPa * 1e9, 1)} nJ.`,
        `(a) V = 10 V sabit: Q = 3C·V = ${fmt(3 * QP * 1e9, 1)} nC (fazla yükü kaynak verir), W = ${fmt(WPc * 1e9, 1)} nJ (3 katı).`,
        `(b) Q = ${fmt(QP * 1e9, 2)} nC sabit: V = Q/(3C) = ${fmt(10 / 3, 2)} V, W = Q²/(2·3C) = ${fmt(WPi * 1e9, 2)} nJ (1/3’ü).`,
        '(b)’deki enerji azalması, alanın dielektriği aralığa çekerken yaptığı mekanik işe karşılık gelir: alan dielektriği içeri çeker (dielektriği tutan el iş alır).',
      ],
      answer: `(a) Q ve W ×3 (W ≈ ${fmt(WPc * 1e9, 0)} nJ); (b) V = 3,33 V, W ≈ ${fmt(WPi * 1e9, 1)} nJ`,
      verify: [[WPi, WPa / 3, 0.001]],
    },
    {
      kind: 'hesap',
      diff: 2,
      q: 'Aynı 885 pF’lık kondansatör (A = 100 cm², d = 0,1 mm) 10 V’ta. Aralıktaki enerji yoğunluğunu hesapla ve hacimle çarparak toplam enerjinin ½CV²’ye eşit olduğunu göster.',
      solution: [
        `w_e = ½ε₀E² = ½ × 8,854·10⁻¹² × (10⁵)² = ${fmt(WDENS * 1000, 2)} mJ/m³.`,
        `Hacim = A·d = 10⁻² × 10⁻⁴ = 10⁻⁶ m³ → W = ${fmt(WVOL * 1e9, 2)} nJ.`,
        `½CV² = ½ × ${fmt(CP * 1e12, 1)} pF × 100 = ${fmt(WPa * 1e9, 2)} nJ: aynı.`,
        'Yorum: enerji plakalarda değil, alanın bulunduğu aralıkta depolanır.',
      ],
      answer: `w_e ≈ ${fmt(WDENS * 1000, 1)} mJ/m³; W ≈ ${fmt(WVOL * 1e9, 1)} nJ = ½CV²`,
      verify: [[WVOL, WPa, 0.001]],
    },
    {
      kind: 'hesap',
      diff: 3,
      q: 'Koaksiyel kablonun iç iletken yarıçapı 0,45 mm, dış iletkenin iç yarıçapı 1,47 mm, dielektrik polietilen (ε_r = 2,25). Metre başına kapasitansı ve 100 V uygulanınca en büyük alan şiddetini bul.',
      given: ['a = 0,45 mm, b = 1,47 mm', 'ε_r = 2,25, V = 100 V'],
      hint: 'Gauss: E(r) = λ/(2πεr); V = ∫E dr.',
      solution: [
        'Gauss (yarıçapı r, boyu 1 m silindir): E·2πr = λ/ε → E = λ/(2πεr).',
        'V = ∫ₐᵇ E dr = (λ/2πε)·ln(b/a) → C′ = λ/V = 2πε/ln(b/a).',
        `C′ = 2π × 8,854·10⁻¹² × 2,25 / ln(${fmt(CB / CA, 3)}) = ${fmt(CPRIME * 1e12, 1)} pF/m.`,
        `E_max (r = a’da) = V/(a·ln(b/a)) = 100/(0,45·10⁻³ × ${fmt(Math.log(CB / CA), 4)}) = ${fmt(EMAX / 1000, 0)} kV/m.`,
      ],
      answer: `C′ ≈ ${fmt(CPRIME * 1e12, 0)} pF/m, E_max ≈ ${fmt(EMAX / 1000, 0)} kV/m`,
      verify: [[CPRIME, CPRIMEnum, 0.001]],
    },
    {
      kind: 'hesap',
      diff: 2,
      q: 'Havanın delinme alan şiddeti tipik olarak 3 MV/m alınır. 0,1 mm aralıklı hava kondansatörüne en çok kaç volt uygulanabilir? Aynı kondansatörün en çok kaç µJ enerji depolayabileceğini hesapla.',
      given: ['E_delinme ≈ 3 MV/m (tipik)', 'd = 0,1 mm, C ≈ 885 pF'],
      solution: [
        `V_max = E_d·d = 3·10⁶ × 10⁻⁴ = ${fmt(VBD, 0)} V.`,
        `W_max = ½CV² = ½ × ${fmt(CP * 1e12, 1)} pF × ${fmt(VBD, 0)}² = ${fmt(0.5 * CP * VBD * VBD * 1e6, 1)} µJ.`,
        'Yorum: aynı sonuç ½ε₀E_d²·(A·d) ile de bulunur; depolanabilecek enerji yoğunluğunu malzemenin delinme alanı sınırlar. Bu yüzden kondansatörlerde ε_r’si ve delinme dayanımı yüksek, ince dielektrikler kullanılır.',
      ],
      answer: `≈ ${fmt(VBD, 0)} V; ≈ ${fmt(0.5 * CP * VBD * VBD * 1e6, 0)} µJ`,
      verify: [[0.5 * CP * VBD * VBD, 0.5 * EPS0 * EBD * EBD * AP * DP, 0.001]],
    },
    {
      kind: 'turetme',
      diff: 2,
      q: 'Gauss yasasından başlayarak paralel plakalı kondansatörün kapasitansının C = εA/d olduğunu türet. Hangi varsayımları kullandığını açıkça yaz.',
      solution: [
        'Varsayım: plakalar sonsuz geniş kabul edilir (d ≪ √A, saçaklanma ihmal); alan plakalara dik ve aralıkta düzgündür; plaka dışında alan sıfırdır.',
        'Gauss yüzeyi: bir yüzü pozitif plakanın içinde, öbür yüzü aralıkta olan, kesiti S olan kutu. İçerdeki yük σS; akı yalnız aralıktaki yüzden: D·S = σS → D = σ, E = σ/ε.',
        'Gerilim: V = ∫E dl = E·d = σd/ε.',
        'C = Q/V = σA/(σd/ε) = εA/d.',
        'Beklenen: varsayımlar, Gauss yüzeyinin seçimi, V = E·d, sonuç.',
      ],
      answer: 'E = σ/ε, V = σd/ε → C = Q/V = εA/d',
    },
    {
      kind: 'turetme',
      diff: 3,
      q: 'Bir kondansatörü 0’dan V’ye doldurmak için gereken işin W = ½CV² olduğunu türet. Sonra paralel plaka için bunun alan enerji yoğunluğu w = ½εE²’nin hacim üzerindeki integraline eşit olduğunu **göster**.',
      solution: [
        'q yükündeki kondansatörün gerilimi v = q/C. dq kadar yükü getirmek için iş dW = v·dq = (q/C)dq.',
        'W = ∫₀^Q (q/C)dq = Q²/(2C) = ½CV².',
        'Paralel plakada C = εA/d ve V = E·d: W = ½(εA/d)(Ed)² = ½εE²·(A·d).',
        'A·d alanın bulunduğu hacimdir; demek ki W = ∫½εE² dV ve enerji yoğunluğu w = ½εE² (J/m³).',
        'Beklenen: integralin kurulması ve geometrinin yerine konması.',
      ],
      answer: 'W = ∫(q/C)dq = ½CV² = ½εE²·(A·d)',
    },
    {
      kind: 'yorum',
      diff: 2,
      q: 'Derste C1 = C2 = 100 µF ile yük paylaşımında son gerilim 5 V ölçüldü; bir öğrenci “enerji korunur, ½C₁·10² = ½(C₁ + C₂)V² → V = 7,07 V olmalıydı” diyor. Ölçümü ve öğrencinin hatasını yorumla. Paylaşım direnci R2 sıfıra yaklaşırsa kayıp enerji nereye gider?',
      solution: [
        'Kapalı sistemde yük kesinlikle korunur: 1 mC = 200 µF × V → V = 5 V. Ölçüm bunu doğrular.',
        'Öğrencinin hatası: devrede direnç (ve gerçekte tellerin direnci) varken elektrik enerjisinin korunduğunu varsaymak. Geçiş akımı i(t) direnç üzerinde ∫i²R dt kadar ısı üretir.',
        'Bu ısı R’den bağımsız çıkar (2,5 mJ): R küçüldükçe akım büyür ama süre kısalır, çarpım sabittir.',
        'R → 0 limitinde enerji, devrenin endüktansı nedeniyle salınıma, oradan da ışımaya ve kıvılcıma gider; ideal “sıfır dirençli, sıfır endüktanslı” paylaşım fiziksel olarak tanımsızdır.',
        'Örnek tam cevap bu dört noktayı içermelidir.',
      ],
      answer: 'Yük korunur (5 V); enerjinin yarısı dirençte ısıya gider, R’den bağımsız; R → 0’da salınım ve ışıma.',
    },
    {
      kind: 'tasarim',
      diff: 3,
      q: 'Bir dokunmatik düğme tasarlanacak: parmak, 1 mm kalınlığında camın (ε_r ≈ 7, tipik) altındaki 1 cm²’lik bakır pad ile bir kondansatör oluşturur. Parmağı topraklı bir plaka gibi alarak dokunma kapasitansını kestir; 1 MΩ’luk dirençle şarj süresini ölçen 16 MHz’lik bir mikrodenetleyicinin kaç sayaç adımı fark göreceğini hesapla ve tasarımı gerekçelendir.',
      given: ['A = 1 cm², d = 1 mm, ε_r ≈ 7', 'R = 1 MΩ, saat 16 MHz'],
      solution: [
        `C_dokunma ≈ ε₀ε_rA/d = 8,854·10⁻¹² × 7 × 10⁻⁴ / 10⁻³ = ${fmt(CT * 1e12, 2)} pF.`,
        `τ = R·C = 10⁶ × ${fmt(CT * 1e12, 2)} pF = ${fmt(TAUT * 1e6, 2)} µs.`,
        `Sayaç: ${fmt(TAUT * 1e6, 2)} µs × 16 MHz ≈ ${fmt(COUNTS, 0)} adım: rahatça ölçülür.`,
        'Gerekçe: pad’in toprağa olan kaçak kapasitansı (birkaç pF ile onlarca pF) taban değeri oluşturur; dokunma bunun üstüne eklenen farktır. Pad’i büyütmek ya da camı inceltmek farkı artırır, R’yi büyütmek süreyi uzatır ama gürültüye duyarlılığı artırır. Taban değer açılışta ölçülüp kaydedilir, eşik bunun %20–30 üstüne konur.',
      ],
      answer: `ΔC ≈ ${fmt(CT * 1e12, 1)} pF, τ ≈ ${fmt(TAUT * 1e6, 1)} µs ≈ ${fmt(COUNTS, 0)} sayaç adımı`,
      verify: [[COUNTS, 99.16, 0.005]],
    },
  ],
};

// ================================================================ 24.2 Ampère ve endüktans
const SOL = { N: 1000, A: 4e-4, l: 0.1, mur: 400 };
const LSOL = (MU0 * SOL.mur * SOL.N ** 2 * SOL.A) / SOL.l;
const RELSOL = SOL.l / (MU0 * SOL.mur * SOL.A);
const LSOLr = SOL.N ** 2 / RELSOL;
const HQ = (400 * 0.5) / 0.2;
const BQ = MU0 * HQ;
const RT2 = 160;
const TAU2 = 2 / RT2;
const I2 = 5 / RT2;
const W2 = 0.5 * 2 * I2 * I2;
const B2 = (MU0 * SOL.mur * SOL.N * I2) / SOL.l;
const W2dens = (B2 * B2) / (2 * MU0 * SOL.mur);
const W2vol = W2dens * SOL.A * SOL.l;
const W2solenoid = 0.5 * LSOL * I2 * I2;
const LHALF = LSOL / 4;
const TAUHALF = (LHALF / RT2) * 1000;
// hava aralıklı çekirdek
const MURc = 2000;
const LC = 0.2;
const AC = 1e-4;
const G = 1e-3;
const NC = 200;
const RC = LC / (MURc * MU0 * AC);
const RG = G / (MU0 * AC);
const LG = NC ** 2 / (RC + RG);
const LGb = (MU0 * NC ** 2 * AC) / (G + LC / MURc);
const LGnogap = NC ** 2 / RC;
const T90 = TAU2 * Math.log(10);
// tasarım: 100 µH, 2 A, B ≤ 0,3 T, A = 50 mm²
const LDs = 100e-6;
const IDs = 2;
const BDs = 0.3;
const ADs = 50e-6;
const NDraw = (LDs * IDs) / (BDs * ADs);
const NDs = Math.ceil(NDraw);
const GDs = (MU0 * NDs * NDs * ADs) / LDs;
const BDchk = (MU0 * NDs * IDs) / GDs;

const ampere = {
  id: 'l24-ampere',
  intro: [
    { h: 'Ampère yasası ve manyetik alan' },
    { p: 'Akım manyetik alan üretir. Kapalı bir yol boyunca **manyetik alan şiddeti** H’nin çizgi integrali, yolun çevrelediği toplam akıma eşittir: **Ampère yasası**. Malzemede **akı yoğunluğu** B = μH’dir; μ = μ₀μ_r, μ₀ = 4π·10⁻⁷ H/m. Demir ve ferrit gibi malzemelerde μ_r yüzlerden binlere çıkar; bu yüzden çekirdek alanı “toplar”.' },
    { formula: '∮ H · dl = I_çevrelenen        B = μ·H = μ₀·μ_r·H\nUzun solenoid:  H = N·I / l,   B = μ₀·μ_r·N·I / l', where: 'H: A/m, B: tesla (T = Wb/m²), N: sarım sayısı, l: solenoid boyu (m). Solenoid dışındaki alan (uzun solenoidde) ihmal edilir.' },
    { formula: 'Akı Φ = B·A,   akı bağı λ = N·Φ,   L = λ/I = μ₀·μ_r·N²·A / l = N² / ℛ\nRelüktans  ℛ = l/(μA);   hava aralıklı çekirdek  L = N² / (ℛ_çekirdek + ℛ_aralık)\nEnerji  W = ½·L·I²,   yoğunluk  w_m = B²/(2μ)', where: 'L: henri (H). Endüktans N²’yle orantılıdır. Küçük bir hava aralığı bile toplam relüktansa baskın olabilir.' },
    { list: [
      'Devrede L, RL zaman sabitinden ölçülür: τ = L/R_toplam; akım son değerinin %63’üne τ’da, %90’ına τ·ln10’da ulaşır.',
      'Anahtar kapandığı an (t = 0⁺) bobin **açık devre** gibidir: akım sıfırdan başlar, tüm gerilim bobinin üzerindedir; kararlı halde yalnız sargı direncidir.',
      '**Doyma:** B ferromanyetik çekirdekte ≈ 0,3 T (ferrit) ile ≈ 1,5 T (silisyumlu sac) civarında doyar; μ_r düşer, L çöker. Hava aralığı doymayı geciktirir ve L’yi kararlı yapar.',
    ] },
    { box: 'mistake', text: 'B ile H’yi karıştırmak: H yalnız akıma ve geometriye bağlıdır (A/m), B ise malzemeye de bağlıdır (T). Bir başka hata: L ∝ N olduğunu sanmak; L ∝ N²’dir — sarım sayısı yarıya inince L dörtte birine düşer.' },
  ],
  questions: [
    {
      kind: 'kavram',
      diff: 1,
      q: 'Ampère yasasını ifade et ve uzun bir solenoidin içindeki alanı bulmak için hangi kapalı yolun seçildiğini açıkla. H ile B arasındaki fark nedir?',
      solution: [
        'Ampère: ∮H·dl = I_çevrelenen; kapalı yol boyunca H’nin integrali yolun içinden geçen toplam akıma eşittir.',
        'Solenoid için dikdörtgen yol: bir kenarı içerde eksene paralel (boyu l), karşı kenarı dışarıda (alan ≈ 0), yan kenarlar alana dik (katkı 0). Çevrelenen akım N·I → H·l = N·I.',
        'H akım ve geometriyle belirlenir (A/m); B = μH malzemenin tepkisini de içerir (T). Aynı H, demir çekirdekte hava çekirdeğe göre yüzlerce kat B verir.',
      ],
      answer: '∮H·dl = I; dikdörtgen yol → H = NI/l; B = μH malzemeye bağlı.',
    },
    {
      kind: 'hesap',
      diff: 1,
      q: 'Dersteki solenoid: N = 1000 sarım, kesit 4 cm², boy 10 cm, çekirdek μ_r = 400. Endüktansı bul.',
      given: ['N = 1000, A = 4 cm², l = 10 cm, μ_r = 400'],
      solution: [
        'L = μ₀μ_r·N²·A/l.',
        `L = 4π·10⁻⁷ × 400 × 10⁶ × 4·10⁻⁴ / 0,1 = ${fmt(LSOL, 3)} H.`,
        `Relüktansla kontrol: ℛ = l/(μA) = ${fmt(RELSOL / 1000, 1)} kA/Wb → L = N²/ℛ = ${fmt(LSOLr, 3)} H.`,
      ],
      answer: `L ≈ ${fmt(LSOL, 2)} H`,
      verify: [[LSOL, LSOLr, 0.001]],
    },
    {
      kind: 'hesap',
      diff: 1,
      q: 'Boyu 20 cm, 400 sarımlı hava çekirdekli bir solenoidden 0,5 A geçiyor. İçerdeki H ve B değerlerini bul.',
      given: ['l = 0,2 m, N = 400, I = 0,5 A, μ_r = 1'],
      solution: [
        `H = N·I/l = 400 × 0,5 / 0,2 = ${fmt(HQ, 0)} A/m.`,
        `B = μ₀H = 4π·10⁻⁷ × 1000 = ${fmt(BQ * 1000, 3)} mT.`,
        'Yorum: aynı H, μ_r = 400’lük çekirdekte ≈ 0,5 T verirdi.',
      ],
      answer: `H = ${fmt(HQ, 0)} A/m, B ≈ ${fmt(BQ * 1000, 2)} mT`,
      verify: [[BQ, 1.2566e-3, 0.001]],
    },
    {
      kind: 'hesap',
      diff: 2,
      q: 'Derste L = 2 H (sargı 10 Ω), R = 100 Ω, jeneratör iç direnci 50 Ω, 0–5 V kare dalga. Zaman sabitini, kararlı akımı ve bobinde depolanan enerjiyi bul. Akım son değerinin %90’ına kaç ms’de ulaşır?',
      given: ['L = 2 H, R_T = 160 Ω, V = 5 V'],
      solution: [
        `τ = L/R_T = 2/160 = ${fmt(TAU2 * 1000, 1)} ms.`,
        `I = 5/160 = ${fmt(I2 * 1000, 2)} mA (kararlı halde bobin yalnız 10 Ω’luk tel).`,
        `W = ½LI² = ½ × 2 × ${fmt(I2, 5)}² = ${fmt(W2 * 1000, 3)} mJ.`,
        `%90: t = τ·ln 10 = ${fmt(T90 * 1000, 1)} ms.`,
      ],
      answer: `τ = 12,5 ms, I = ${fmt(I2 * 1000, 2)} mA, W ≈ ${fmt(W2 * 1000, 3)} mJ, t₉₀ ≈ ${fmt(T90 * 1000, 1)} ms`,
      verify: [
        [TAU2, 0.0125, 0.001],
        [W2, 9.765625e-4, 0.001],
      ],
    },
    {
      kind: 'hesap',
      diff: 2,
      q: 'Önceki sorudaki akım (31,25 mA) birinci sorudaki solenoidden (N = 1000, A = 4 cm², l = 10 cm, μ_r = 400) geçseydi içerdeki B ne olurdu? Manyetik enerji yoğunluğunu hacimle çarparak ½LI² ile aynı enerjiyi bulduğunu göster.',
      solution: [
        `B = μ₀μ_r·N·I/l = 4π·10⁻⁷ × 400 × 1000 × 0,03125 / 0,1 = ${fmt(B2 * 1000, 1)} mT (doymanın çok altında).`,
        `w_m = B²/(2μ) = ${fmt(B2, 4)}² / (2 × ${fmt(MU0 * 400, 6)}) = ${fmt(W2dens, 2)} J/m³.`,
        `Hacim A·l = 4·10⁻⁵ m³ → W = ${fmt(W2vol * 1000, 3)} mJ.`,
        `½LI² = ½ × ${fmt(LSOL, 3)} × 0,03125² = ${fmt(W2solenoid * 1000, 3)} mJ: aynı.`,
      ],
      answer: `B ≈ ${fmt(B2 * 1000, 0)} mT; W ≈ ${fmt(W2vol * 1000, 3)} mJ (iki yoldan aynı)`,
      verify: [[W2vol, W2solenoid, 0.001]],
    },
    {
      kind: 'hesap',
      diff: 2,
      q: 'Solenoidin sarım sayısı yarıya (N = 500) indiriliyor, boy, kesit ve çekirdek aynı. Yeni endüktansı ve dersteki RL devresinde (R_T = 160 Ω) yeni zaman sabitini bul.',
      solution: [
        'L ∝ N²: N yarıya inince L dörtte birine iner.',
        `L = ${fmt(LSOL, 3)} / 4 = ${fmt(LHALF, 3)} H.`,
        `τ = L/R_T = ${fmt(LHALF, 3)}/160 = ${fmt(TAUHALF, 3)} ms (L ≈ 2 H’nin dörtte biri: ≈ 3,1 ms).`,
        'Yorum: gerçekte sarım azalınca tel de kısalır, sargı direnci düşer; burada sabit kabul edildi.',
      ],
      answer: `L ≈ ${fmt(LHALF, 3)} H; τ ≈ ${fmt(TAUHALF, 2)} ms`,
      verify: [[LHALF, (MU0 * 400 * 500 ** 2 * SOL.A) / SOL.l, 0.001]],
    },
    {
      kind: 'hesap',
      diff: 3,
      q: 'Kapalı bir çekirdeğin (μ_r = 2000) manyetik yol boyu 20 cm, kesiti 1 cm²; üzerinde 200 sarım var. Çekirdekte 1 mm’lik hava aralığı açılıyor. Aralıklı ve aralıksız endüktansları karşılaştır.',
      given: ['μ_r = 2000, l_ç = 0,2 m, A = 1 cm²', 'g = 1 mm, N = 200'],
      hint: 'ℛ = l/(μA); seri relüktanslar toplanır.',
      solution: [
        `ℛ_ç = 0,2/(2000 × μ₀ × 10⁻⁴) = ${fmt(RC / 1e6, 3)} MA/Wb.`,
        `ℛ_g = 10⁻³/(μ₀ × 10⁻⁴) = ${fmt(RG / 1e6, 3)} MA/Wb (çekirdeğin ${fmt(RG / RC, 0)} katı!).`,
        `Aralıksız: L = N²/ℛ_ç = ${fmt(LGnogap * 1000, 1)} mH. Aralıklı: L = 40 000/(${fmt((RC + RG) / 1e6, 3)}·10⁶) = ${fmt(LG * 1000, 2)} mH.`,
        'Yorum: 1 mm’lik aralık L’yi 11 kat düşürdü ama L artık μ_r’nin sıcaklık ve akımla değişiminden neredeyse bağımsız; doyma akımı da aynı oranda yükseldi.',
      ],
      answer: `Aralıksız ≈ ${fmt(LGnogap * 1000, 0)} mH, aralıklı ≈ ${fmt(LG * 1000, 2)} mH`,
      verify: [[LG, LGb, 0.001]],
    },
    {
      kind: 'hesap',
      diff: 3,
      q: 'Bilinmeyen bir bobin 100 Ω’luk dirençle seri bağlanıp 0–5 V kare dalgayla sürülüyor (jeneratör iç direnci 50 Ω, sargı direnci 10 Ω). Direnç gerilimi son değerinin %63’üne 12,5 ms’de, %90’ına ne zaman ulaşmalı? Endüktansı bul.',
      given: ['t₆₃ = 12,5 ms', 'R_T = 160 Ω'],
      solution: [
        '%63’e ulaşma süresi zaman sabitidir: τ = 12,5 ms.',
        `L = τ·R_T = 0,0125 × 160 = ${fmt(0.0125 * 160, 2)} H.`,
        `%90 için: t = τ·ln 10 = ${fmt(T90 * 1000, 1)} ms. İki ölçüm tutarlıysa model doğrudur (tek bir üstel).`,
        'Yorum: τ’yu %90 süresinden de bulabilirsin (t₉₀/2,303); birden çok noktadan ölçmek okuma hatasını azaltır.',
      ],
      answer: `L = 2 H; t₉₀ ≈ ${fmt(T90 * 1000, 1)} ms`,
      verify: [[0.0125 * 160, 2, 0.001]],
    },
    {
      kind: 'turetme',
      diff: 2,
      q: 'Ampère yasasını kullanarak uzun bir solenoidin içindeki alanın H = N·I/l olduğunu türet; buradan akı bağı ve endüktans için L = μN²A/l ifadesini çıkar.',
      solution: [
        'Dikdörtgen yol: içerdeki kenar uzunluğu l (eksene paralel), dış kenar uzakta (H ≈ 0), yan kenarlar H’ye dik.',
        '∮H·dl = H·l (yalnız iç kenar katkı verir). Çevrelenen akım N·I → H = NI/l.',
        'B = μH = μNI/l; tek sarımdan geçen akı Φ = B·A = μNIA/l.',
        'Akı bağı λ = NΦ = μN²IA/l; L = λ/I = μN²A/l.',
        'Beklenen: yolun seçimi ve hangi kenarların neden sıfır verdiği, λ = NΦ adımı.',
      ],
      answer: 'H = NI/l → Φ = μNIA/l → L = NΦ/I = μN²A/l',
    },
    {
      kind: 'turetme',
      diff: 3,
      q: 'Bir bobinde akımı 0’dan I’ya çıkarmak için kaynağın yaptığı işin W = ½LI² olduğunu türet; uzun solenoid için bunun w = B²/(2μ) yoğunluğunun hacim integraline eşit olduğunu **göster**.',
      solution: [
        'Bobin uçlarındaki gerilim v = L·di/dt; kaynağın verdiği güç p = v·i = L·i·di/dt.',
        'W = ∫p dt = ∫₀ᴵ L·i di = ½LI² (sargı direncindeki ısı hariç).',
        'Solenoid: L = μN²A/l, B = μNI/l → I = Bl/(μN).',
        'W = ½(μN²A/l)(Bl/(μN))² = (B²/(2μ))·(A·l).',
        'A·l alanın bulunduğu hacim → w_m = B²/(2μ) (J/m³).',
      ],
      answer: 'W = ∫Li di = ½LI² = (B²/2μ)·A·l',
    },
    {
      kind: 'yorum',
      diff: 2,
      q: 'Demir çekirdekli bir bobinle RL deneyi yapılıyor. Akım 30 mA’ken τ = 12,5 ms ölçülüyor; aynı devrede kaynak gerilimi artırılıp akım 1 A yapılınca akım yükselişinin önce aynı, sonra belirgin biçimde hızlandığı ve akımın beklenenden hızlı oturduğu görülüyor. Bu gözlemi yorumla.',
      solution: [
        'Doğrusal bobinde τ = L/R akımdan bağımsızdır; değişmesi L’nin akıma bağlı olduğunu gösterir.',
        'Akım büyüdükçe B artar; çekirdek doymaya yaklaşınca μ_r hızla düşer → L(i) = dλ/di küçülür.',
        'Küçük akımlarda yükseliş eski τ ile başlar; doyma bölgesine girildiğinde L düştüğü için di/dt = v_L/L büyür, akım hızla son değerine tırmanır.',
        'Sonuç: çekirdek 1 A’de doyuyor. Çare: hava aralığı açmak, kesiti büyütmek ya da sarım sayısını azaltmak (B ∝ NI). Sürücü devrelerde doyma akım tepelerine ve anahtar hasarına yol açar.',
      ],
      answer: 'Çekirdek doyuyor: μ_r ve L düşüyor, akım hızlanıyor.',
    },
    {
      kind: 'tasarim',
      diff: 3,
      q: '2 A tepe akım taşıyacak 100 µH’lik bir bobin tasarlanacak. Ferrit çekirdeğin kesiti 50 mm², doymamak için B ≤ 0,3 T isteniyor. Sarım sayısını ve (çekirdek relüktansını ihmal ederek) gereken hava aralığını bul. Seçimini gerekçelendir.',
      given: ['L = 100 µH, I_tepe = 2 A', 'A = 50 mm², B_max = 0,3 T'],
      hint: 'L·I = N·Φ = N·B·A.',
      solution: [
        `L·I = N·B·A → N ≥ L·I/(B_max·A) = 100·10⁻⁶ × 2 / (0,3 × 50·10⁻⁶) = ${fmt(NDraw, 2)} → N = ${NDs} sarım.`,
        `Aralık: L = μ₀N²A/g → g = μ₀N²A/L = 4π·10⁻⁷ × ${NDs * NDs} × 50·10⁻⁶ / 10⁻⁴ = ${fmt(GDs * 1000, 3)} mm.`,
        `Kontrol: B = μ₀NI/g = ${fmt(BDchk, 3)} T ≤ 0,3 T.`,
        'Gerekçe: aralıksız ferrit (μ_r ≈ 2000) aynı N ile çok büyük L verir ama çok düşük akımda doyar; aralık enerjiyi havada depolar ve L’yi toleranslara karşı kararlı yapar. Tel kesiti 2 A için (≈ 4–5 A/mm²) ≈ 0,5 mm² seçilir; aralıktaki saçaklanma gerçek L’yi birkaç % artırır, ölçüp ayarlamak gerekir.',
      ],
      answer: `N = ${NDs} sarım, g ≈ ${fmt(GDs * 1000, 2)} mm`,
      verify: [[BDchk, (LDs * IDs) / (NDs * ADs), 0.001]],
    },
    {
      kind: 'kavram',
      diff: 1,
      q: 'Bir RL devresinde anahtar kapandığı anda (t = 0⁺) bobin nasıl davranır ve neden? Uzun süre sonra (kararlı hal) davranışı nedir?',
      solution: [
        'Bobin akımı ani değişemez (v = L·di/dt sonsuz gerilim gerektirirdi; enerji ½Li² sıçrayamaz).',
        't = 0⁺’da akım sıfırdan başlar: bobin açık devre gibidir, kaynak geriliminin tamamı bobin üzerindedir.',
        'Kararlı halde di/dt = 0 → v_L = 0: bobin yalnızca sargı direnci kadar bir teldir (kısa devreye yakın).',
      ],
      answer: 't = 0⁺: açık devre (akım 0); kararlı hal: yalnız sargı direnci.',
    },
  ],
};

// ================================================================ 24.3 Faraday
const EQ = (200 * 4e-3) / 10e-3;
const IDC3 = 9 / 100.5;
const PHI3 = 12 / (4.44 * 50 * 500);
const PHI3x = (12 * Math.SQRT2) / (2 * PI * 50 * 500);
const ACORE = PHI3 / 1.0;
const M3 = 0.9 * Math.sqrt(4 * 1);
const V2M = M3 * 10;
const PHI25 = 12 / (4.44 * 25 * 500);
// çubuk
const BR = 0.5;
const LR = 0.2;
const VR = 3;
const ER3 = BR * LR * VR;
const IR = ER3 / 1;
const FR = BR * IR * LR;
// döner sargı
const NG = 100;
const AG = 0.01;
const BG = 0.2;
const WG = (3000 * 2 * PI) / 60;
const EMG = NG * BG * AG * WG;
const ERMSg = EMG / Math.SQRT2;
const ERMSg444 = 4.44 * 50 * NG * BG * AG;
// trafo tasarımı
const N1D = 230 / (4.44 * 50 * 1.2 * 6e-4);
const N1Dr = Math.ceil(N1D);
const N2D0 = (12 / 230) * N1Dr;
const N2D = Math.ceil(N2D0 * 1.05);

const faraday = {
  id: 'l24-faraday',
  intro: [
    { h: 'Faraday ve Lenz yasaları' },
    { p: 'Bir iletken halkayı kesen manyetik akı **değişirse** halkada gerilim endüklenir: **Faraday yasası**. Endüklenen gerilimin yönü, ürettiği akımın akı değişimine **karşı koyacağı** biçimdedir: **Lenz yasası** (enerjinin korunumunun sonucu). Sabit akı, ne kadar büyük olursa olsun, gerilim endüklemez.' },
    { formula: 'e = −N · dΦ/dt        ∮ E · dl = −d/dt ∫ B · dS\nHareketli iletken:  e = B·l·v        Döner sargı:  e = N·B·A·ω·sin(ωt)', where: 'N: sarım sayısı, Φ: bir sarımdan geçen akı (Wb). Akı, B’nin değişmesiyle de, devrenin alan içinde hareket etmesiyle de değişebilir.' },
    { formula: 'Karşılıklı endüktans:  v₂ = M·di₁/dt,   M = k·√(L₁L₂),   0 ≤ k ≤ 1\nTrafo:  V₂/V₁ = N₂/N₁ = n,    V_rms = 4,44·f·N·Φ_max', where: 'k: kuplaj katsayısı (ortak akı oranı). 4,44 = 2π/√2. Bu bağıntı trafonun çekirdek kesitini ve sarım sayısını belirler: Φ_max = B_max·A.' },
    { list: [
      'DC’de dΦ/dt = 0: sekonder 0 V, primeri yalnız sargı direnci ve dış devre sınırlar. Yalnızca açma/kapama anlarında bir darbe görülür.',
      'AC’de akı saniyede 2f kez yön değiştirir; sekonderde V₂ = n·V₁ (sargı düşümleri ihmal).',
      'Güç korunur: yükseltici trafoda (n > 1) sekonder akımı primerinkinin 1/n’i kadardır.',
      'Frekans düşerse (aynı gerilimde) Φ_max artar: 50 Hz trafosu 25 Hz’de doyar.',
    ] },
    { table: { head: ['Durum', 'dΦ/dt', 'Sekonder'], rows: [['Primerde sabit DC akım', '0', '0 V'], ['DC’nin bağlandığı an', 'büyük, kısa', 'tek darbe'], ['50 Hz AC', 'sinüs', 'n·V₁ (RMS)'], ['Aynı V, 25 Hz', 'akı 2 katı', 'çekirdek doyar']] } },
    { box: 'mistake', text: 'Trafoya DC verip sekonderde n·V_DC beklemek: Faraday yasası **değişimi** ister. Ayrıca 4,44 formülünde V’nin RMS, Φ’nin tepe değeri olduğunu karıştırmak da sık yapılır.' },
  ],
  questions: [
    {
      kind: 'kavram',
      diff: 1,
      q: 'Faraday ve Lenz yasalarını açıkla. Lenz yasasının yönü neden enerjinin korunumuyla uyumludur? Bir mıknatısı halkaya yaklaştırma örneğiyle anlat.',
      solution: [
        'Faraday: halkada endüklenen gerilim, halkayı kesen akının değişim hızıyla orantılıdır: e = −N·dΦ/dt.',
        'Lenz: endüklenen akım, akı değişimine karşı koyacak manyetik alan üretir (eksi işaret).',
        'Mıknatısın N kutbu halkaya yaklaştırılırken akı artar; endüklenen akım halkada mıknatısa bakan yüzü N yapar ve mıknatısı **iter**. Yaklaştırmak için iş yapmak gerekir; bu iş halkada ısıya dönüşen elektrik enerjisinin kaynağıdır.',
        'Yön ters olsaydı halka mıknatısı çekerdi, mıknatıs kendiliğinden hızlanır ve hem kinetik hem elektrik enerjisi bedavaya üretilirdi: korunum bozulurdu.',
      ],
      answer: 'e = −N·dΦ/dt; endüklenen akım değişime karşı koyar, aksi halde enerji yoktan var olurdu.',
    },
    {
      kind: 'hesap',
      diff: 1,
      q: '200 sarımlı bobini kesen akı 10 ms içinde 5 mWb’den 1 mWb’ye düzgün olarak iniyor. Endüklenen gerilimin büyüklüğünü bul.',
      given: ['N = 200, ΔΦ = 4 mWb, Δt = 10 ms'],
      solution: [
        '|e| = N·|ΔΦ|/Δt.',
        `|e| = 200 × 4·10⁻³ / 10⁻² = ${fmt(EQ, 0)} V.`,
        'Yön: akı azaldığı için endüklenen akım akıyı korumaya çalışan (aynı yönde alan üreten) yöndedir.',
      ],
      answer: `${fmt(EQ, 0)} V`,
      verify: [[EQ, 80, 0.001]],
    },
    {
      kind: 'hesap',
      diff: 1,
      q: 'Dersteki trafonun primeri (sargı direnci 0,5 Ω) 100 Ω seri dirençle 9 V pile bağlı. Kararlı haldeki primer akımı ve sekonder gerilimi nedir?',
      given: ['V = 9 V, R_s = 100 Ω, R_p = 0,5 Ω'],
      solution: [
        `Kararlı DC’de bobin yalnız teldir: I = 9/(100 + 0,5) = ${fmt(IDC3 * 1000, 1)} mA.`,
        'Akım sabit → akı sabit → dΦ/dt = 0 → sekonder gerilimi 0 V.',
        'Yalnız pilin bağlandığı anda akım yükselirken kısa bir darbe görülür.',
      ],
      answer: `I ≈ ${fmt(IDC3 * 1000, 1)} mA, V₂ = 0 V`,
      verify: [[IDC3, 0.089552, 0.001]],
    },
    {
      kind: 'hesap',
      diff: 1,
      q: 'Sarım oranı n = N₂/N₁ = 0,5 olan trafonun primerine 12 V (RMS), 50 Hz uygulanıyor. Sekonder gerilimi ne olur? Aynı trafo ters bağlanırsa (12 V küçük sargıya) sekonderde kaç volt elde edilir?',
      solution: [
        'İdeal trafoda V₂ = n·V₁.',
        'V₂ = 0,5 × 12 = 6 V (RMS).',
        'Ters bağlantıda n = 2: V₂ = 24 V (RMS). Güç korunduğu için sekonder akımı primerin yarısıdır.',
      ],
      answer: '6 V; ters bağlantıda 24 V',
      verify: [[0.5 * 12, 6, 0.001]],
    },
    {
      kind: 'hesap',
      diff: 2,
      q: 'Primeri N₁ = 500 sarım olan trafoya 12 V (RMS), 50 Hz uygulanıyor. Çekirdekteki tepe akıyı bul. B_max = 1 T için gereken çekirdek kesitini hesapla.',
      given: ['V = 12 V RMS, f = 50 Hz, N = 500', 'B_max = 1 T'],
      solution: [
        `Φ_max = V/(4,44·f·N) = 12/(4,44 × 50 × 500) = ${fmt(PHI3 * 1e6, 1)} µWb.`,
        `Kesit: A = Φ_max/B_max = ${fmt(ACORE * 1e4, 2)} cm².`,
        'Yorum: tam katsayı 2π/√2 = 4,443; sonuç değişmez.',
      ],
      answer: `Φ_max ≈ ${fmt(PHI3 * 1e6, 0)} µWb, A ≈ ${fmt(ACORE * 1e4, 1)} cm²`,
      verify: [[PHI3, PHI3x, 0.002]],
    },
    {
      kind: 'hesap',
      diff: 2,
      q: 'L₁ = 4 H ve L₂ = 1 H’lik iki bobinin kuplaj katsayısı k = 0,9. Karşılıklı endüktansı bul. Birinci bobinin akımı 10 A/s hızla artarken ikinci bobinin açık devre gerilimi nedir?',
      given: ['L₁ = 4 H, L₂ = 1 H, k = 0,9', 'di₁/dt = 10 A/s'],
      solution: [
        `M = k·√(L₁L₂) = 0,9 × √4 = ${fmt(M3, 2)} H.`,
        `v₂ = M·di₁/dt = ${fmt(M3, 2)} × 10 = ${fmt(V2M, 0)} V.`,
        'Yorum: k = 1 (tam kuplaj) olsaydı M = 2 H ve v₂ = 20 V olurdu; bu ideal trafonun sınırıdır.',
      ],
      answer: `M = ${fmt(M3, 1)} H, v₂ = ${fmt(V2M, 0)} V`,
      verify: [[V2M, 18, 0.001]],
    },
    {
      kind: 'hesap',
      diff: 2,
      q: 'Yukarıdaki trafo (N₁ = 500, 12 V RMS) aynı gerilimle 25 Hz’de çalıştırılırsa tepe akı ne olur? Kesit 1,08 cm² ve çekirdek ≈ 1,5 T’da doyuyorsa trafo bu frekansta çalışabilir mi?',
      solution: [
        `Φ_max = 12/(4,44 × 25 × 500) = ${fmt(PHI25 * 1e6, 0)} µWb: iki katına çıktı.`,
        `B_max = Φ/A = ${fmt(PHI25 / ACORE, 2)} T > 1,5 T → çekirdek doyar.`,
        'Doymada L_m çöker, mıknatıslanma akımı sivri tepeler yapar, sargılar ısınır. Çalışmaz; gerilim de yarıya indirilmeli (V/f sabit tutulmalı).',
      ],
      answer: `Φ_max ≈ ${fmt(PHI25 * 1e6, 0)} µWb, B ≈ 2 T: doyar, çalışmaz`,
      verify: [[PHI25, 2 * PHI3, 0.001]],
    },
    {
      kind: 'hesap',
      diff: 3,
      q: 'B = 0,5 T’lık düzgün alanda, 20 cm aralıklı iki ray üzerinde iletken bir çubuk 3 m/s hızla kayıyor; rayların ucu 1 Ω’luk dirençle kapatılmış. Endüklenen gerilimi, akımı, çubuğu yavaşlatan kuvveti bul ve mekanik gücün elektrik gücüne eşit olduğunu göster.',
      given: ['B = 0,5 T, l = 0,2 m, v = 3 m/s, R = 1 Ω'],
      solution: [
        `e = B·l·v = 0,5 × 0,2 × 3 = ${fmt(ER3, 2)} V.`,
        `I = e/R = ${fmt(IR, 2)} A.`,
        `Lenz: akım hareketi frenleyen kuvvet üretir: F = B·I·l = ${fmt(FR, 3)} N.`,
        `Mekanik güç F·v = ${fmt(FR * VR, 3)} W; elektrik gücü e·I = ${fmt(ER3 * IR, 3)} W: eşit.`,
      ],
      answer: `e = ${fmt(ER3, 1)} V, I = ${fmt(IR, 1)} A, F = ${fmt(FR, 2)} N, P = ${fmt(FR * VR, 2)} W`,
      verify: [[FR * VR, ER3 * IR, 0.001]],
    },
    {
      kind: 'hesap',
      diff: 3,
      q: '100 sarımlı, alanı 0,01 m² olan bir sargı 0,2 T’lık düzgün alanda 3000 dev/dk ile dönüyor. Endüklenen gerilimin tepe ve RMS değerlerini bul; sonucu trafo denklemi V = 4,44·f·N·Φ_max ile karşılaştır.',
      given: ['N = 100, A = 0,01 m², B = 0,2 T', 'n = 3000 dev/dk'],
      solution: [
        `ω = 3000 × 2π/60 = ${fmt(WG, 2)} rad/s (f = 50 Hz).`,
        'Akı Φ = BA·cos(ωt) → e = N·B·A·ω·sin(ωt).',
        `E_max = 100 × 0,2 × 0,01 × ${fmt(WG, 2)} = ${fmt(EMG, 2)} V; E_rms = ${fmt(ERMSg, 2)} V.`,
        `4,44·f·N·Φ_max = 4,44 × 50 × 100 × 0,002 = ${fmt(ERMSg444, 1)} V: aynı denklem (alternatörün ve trafonun ortak temeli).`,
      ],
      answer: `E_max ≈ ${fmt(EMG, 1)} V, E_rms ≈ ${fmt(ERMSg, 1)} V`,
      verify: [[ERMSg, ERMSg444, 0.002]],
    },
    {
      kind: 'turetme',
      diff: 2,
      q: 'Φ(t) = Φ_max·sin(ωt) için Faraday yasasından trafo gerilim denklemi V_rms = 4,44·f·N·Φ_max’ı türet.',
      solution: [
        'e = N·dΦ/dt = N·Φ_max·ω·cos(ωt) (büyüklük olarak).',
        'Tepe değer E_max = N·ω·Φ_max = 2π·f·N·Φ_max.',
        'Sinüste RMS = tepe/√2: E_rms = (2π/√2)·f·N·Φ_max.',
        `2π/√2 = ${fmt((2 * PI) / Math.SQRT2, 4)} ≈ 4,44 → V_rms ≈ 4,44·f·N·Φ_max.`,
        'Beklenen: türev, tepe değer, RMS dönüşümü; V’nin RMS, Φ’nin tepe değer olduğunun belirtilmesi.',
      ],
      answer: 'E_rms = (2π/√2)·f·N·Φ_max ≈ 4,44·f·N·Φ_max',
    },
    {
      kind: 'turetme',
      diff: 3,
      q: 'İki kuplajlı bobinin toplam manyetik enerjisi W = ½L₁i₁² + M·i₁i₂ + ½L₂i₂²’dir. Enerjinin hiçbir akım için negatif olamayacağından yola çıkarak M ≤ √(L₁L₂) olduğunu **göster**.',
      hint: 'i₂ = x·i₁ yazıp ikinci derece ifadenin diskriminantına bak.',
      solution: [
        'i₂ = x·i₁ koy: W = ½i₁²(L₁ + 2Mx + L₂x²).',
        'W ≥ 0 her x için → L₂x² + 2Mx + L₁ ≥ 0 her x için.',
        'İkinci derece polinom (L₂ > 0) her yerde negatif olmamalı → diskriminant ≤ 0: 4M² − 4L₁L₂ ≤ 0.',
        'M² ≤ L₁L₂ → |M| ≤ √(L₁L₂); k = M/√(L₁L₂) tanımıyla 0 ≤ k ≤ 1.',
        'Beklenen: yerine koyma, pozitiflik koşulunun diskriminanta çevrilmesi.',
      ],
      answer: 'L₂x² + 2Mx + L₁ ≥ 0 ∀x → M² ≤ L₁L₂',
    },
    {
      kind: 'yorum',
      diff: 2,
      q: 'Derste trafonun primerine 9 V pil bağlanınca osiloskopta sekonderde yaklaşık 4,3 V tepeli, ≈ 20 ms zaman sabitiyle sönen tek bir darbe görülüyor, sonra çizgi sıfıra oturuyor. Pil sökülünce ters işaretli bir darbe oluşuyor. Bu gözlemleri açıkla.',
      solution: [
        'Pil bağlanınca primer akımı sıfırdan son değerine (≈ 90 mA) üstel olarak yükselir; akı da onunla birlikte artar: dΦ/dt ≠ 0 → sekonderde gerilim.',
        'Başlangıçta dΦ/dt en büyüktür (tüm gerilim mıknatıslanma endüktansı üzerinde): sekonder ≈ n × 9 V ≈ 4,5 V’a yakın tepe; ölçülen 4,3 V, sargı dirençleri ve yük nedeniyle biraz düşüktür.',
        'Akım oturunca dΦ/dt = 0 olur, sekonder sıfıra iner. Darbenin süresi primer devresinin L/R zaman sabitiyle belirlenir.',
        'Pil sökülünce akı azalır, dΦ/dt işaret değiştirir → ters darbe (Lenz). Akım aniden kesilirse bu darbe çok büyük olabilir: bobinlerde serbest geçiş diyotu bunun için konur.',
      ],
      answer: 'Darbe yalnız akı değişirken; açılışta +, kapanışta −; kararlı DC’de 0.',
    },
    {
      kind: 'tasarim',
      diff: 3,
      q: '230 V / 50 Hz şebekeden 12 V (RMS) veren küçük bir trafo tasarlanacak. Çekirdek kesiti 6 cm², silisyumlu sacta B_max = 1,2 T seçiliyor. Primer ve sekonder sarım sayılarını hesapla; yükteki sargı düşümleri için sekondere %5 pay ekle. Seçimlerini gerekçelendir.',
      given: ['V₁ = 230 V, f = 50 Hz, V₂ = 12 V', 'A = 6 cm², B_max = 1,2 T'],
      solution: [
        `N₁ = V₁/(4,44·f·B_max·A) = 230/(4,44 × 50 × 1,2 × 6·10⁻⁴) = ${fmt(N1D, 1)} → ${N1Dr} sarım.`,
        `Sarım başına gerilim = 230/${N1Dr} = ${fmt((230 / N1Dr) * 1000, 0)} mV.`,
        `N₂ = (12/230) × ${N1Dr} = ${fmt(N2D0, 1)}; %5 payla ≈ ${N2D} sarım.`,
        'Gerekçe: B_max’ı doyma bölgesinin (≈ 1,5–1,7 T) altında tutmak boşta akımı ve demir kaybını küçük tutar; şebeke +%10 yükselince bile doymaz. Daha büyük kesit sarım sayısını ve bakır kaybını azaltır ama trafo ağırlaşır. Sargı kesitleri akım yoğunluğuna (≈ 2,5–3,5 A/mm²) göre seçilir.',
      ],
      answer: `N₁ ≈ ${N1Dr}, N₂ ≈ ${N2D} sarım`,
      verify: [[230 / (4.44 * 50 * N1Dr * 6e-4), 1.2, 0.002]],
    },
  ],
};

// ================================================================ 24.4 Lorentz ve Hall
const FBIL = 0.5 * 2 * 0.1;
const VPULL = 0.045 * 70;
const VDROP = 0.02 * 70;
const I2V = 2 / 70;
const IH = 0.01;
const BH = 0.1;
const NH = 1e22;
const TH = 1e-4;
const WH = 1e-3;
const VH = (IH * BH) / (NH * QE * TH);
const VD = IH / (NH * QE * WH * TH);
const VHb = VD * BH * WH;
const VE = 1e6;
const BE = 0.01;
const RCYC = (ME * VE) / (QE * BE);
const FCYC = (QE * BE) / (2 * PI * ME);
const FCYCb = VE / (2 * PI * RCYC);
const IEM = 12 / 40;
const PEM = 12 * IEM;
const NEM = 500;
const GEM = 1e-3;
const AEM = 2e-4;
const BEM = (MU0 * NEM * IEM) / GEM;
const FEM = (BEM * BEM * AEM) / (2 * MU0);
const FEMb = 0.5 * IEM * IEM * ((MU0 * NEM * NEM * AEM) / (GEM * GEM));
const VLOW = (12 * 20) / (10000 + 20);
const NCU = 8.5e28;
const RATIO_CU = NCU / NH;
// röle sürücü tasarımı
const ICOIL = (5 - 0.2) / 70;
const IBD = (ICOIL / 100) * 5;
const RBD = (5 - 0.7) / IBD;
const RBsel = 1200;
const IBsel = (5 - 0.7) / RBsel;

const lorentz = {
  id: 'l24-lorentz',
  intro: [
    { h: 'Lorentz kuvveti' },
    { p: 'Elektrik alan yüklere hızlarından bağımsız bir kuvvet uygular; manyetik alan ise yalnız **hareket eden** yüke ve hem hıza hem alana **dik** bir kuvvet uygular. İkisinin toplamı **Lorentz kuvvetidir**. Manyetik kuvvet her an hıza dik olduğu için iş yapmaz: hızın yönünü değiştirir, büyüklüğünü değil (çember hareketi).' },
    { formula: 'F = q·(E + v × B)        Akım taşıyan iletken:  F = I·L × B  →  |F| = B·I·L·sin θ\nÇember hareketi:  r = m·v/(q·B),   f_c = q·B/(2π·m)', where: 'θ: iletken ile alan arasındaki açı. f_c: siklotron frekansı, hızdan bağımsızdır.' },
    { h: 'Hall etkisi' },
    { p: 'Akım taşıyan bir levhaya dik bir B uygulanırsa yük taşıyıcıları bir kenara itilir; kenarlarda biriken yük, manyetik kuvveti dengeleyen enine bir elektrik alan kurar. Levhanın iki kenarı arasında ölçülen bu gerilim **Hall gerilimidir** ve B ile orantılıdır: alanı elektriksel olarak ölçmenin yolu.' },
    { formula: 'V_H = I·B / (n·q·t)        (denge: q·E_H = q·v_d·B,   I = n·q·v_d·w·t)', where: 'n: taşıyıcı yoğunluğu (m⁻³), t: levha kalınlığı (B yönünde), w: genişlik. Yarı iletkende n küçük olduğundan V_H metallerdekinden milyonlarca kat büyüktür.' },
    { formula: 'Elektromıknatıs:  B ≈ μ₀·N·I / g,   F ≈ B²·A / (2μ₀)  ∝ I²', where: 'g: hava aralığı, A: kutup yüzeyi. Kuvvet akımın karesiyle büyür; aralık kapandıkça (g küçülür) aynı akımla kuvvet artar.' },
    { list: [
      'Röle: bobin akımı **çekme** eşiğini aşınca armatür kapanır; kapandıktan sonra aralık küçüldüğü için daha küçük **bırakma** akımında bile tutar (histerezis). Derste çekme 45 mA, bırakma 20 mA (70 Ω bobin → 3,15 V ve 1,4 V).',
      'Hall anahtarı (dijital): içte Hall elemanı + yükselteç + histerezisli karşılaştırıcı + açık kollektörlü çıkış; pull-up direnci gerekir.',
    ] },
    { box: 'mistake', text: 'F = BIL formülünü iletken alana paralelken de kullanmak: sin θ = 0 → kuvvet yok. Ayrıca röle bobinini doğrudan mikrodenetleyici pininden sürmek ya da serbest geçiş diyotunu unutmak: bobin akımı kesilince oluşan ters gerilim transistörü bozar.' },
  ],
  questions: [
    {
      kind: 'kavram',
      diff: 1,
      q: 'Manyetik kuvvet hareketli bir yük üzerinde neden iş yapmaz? Bu durum, düzgün bir manyetik alana dik giren elektronun hareketini nasıl belirler?',
      solution: [
        'F = q·v × B her an v’ye diktir; güç P = F·v = 0 → kinetik enerji (hızın büyüklüğü) değişmez.',
        'Kuvvet yalnız yönü değiştirir; büyüklüğü sabit (qvB) ve hıza dik olduğu için merkezcil kuvvet gibi davranır: hareket düzgün çemberseldir.',
        'Yarıçap r = mv/(qB); dönme frekansı qB/(2πm) hızdan bağımsızdır (siklotron ilkesi).',
      ],
      answer: 'F ⟂ v → P = 0; hız büyüklüğü sabit, yol çember (r = mv/qB).',
    },
    {
      kind: 'hesap',
      diff: 1,
      q: 'B = 0,5 T’lık alana dik duran 10 cm’lik iletkenden 2 A geçiyor. İletkene etkiyen kuvveti bul. İletken alanla 30° açı yapsaydı kuvvet ne olurdu?',
      given: ['B = 0,5 T, I = 2 A, L = 0,1 m'],
      solution: [
        `Dik: F = B·I·L = 0,5 × 2 × 0,1 = ${fmt(FBIL, 2)} N.`,
        `30°: F = B·I·L·sin 30° = ${fmt(FBIL * 0.5, 3)} N.`,
        'Kuvvetin yönü sağ el kuralıyla (I × B) bulunur; hem akıma hem alana diktir.',
      ],
      answer: `${fmt(FBIL, 1)} N; 30°’de ${fmt(FBIL * 0.5, 2)} N`,
      verify: [[FBIL * Math.sin(PI / 6), 0.05, 0.001]],
    },
    {
      kind: 'hesap',
      diff: 1,
      q: 'Dersteki rölenin bobini 70 Ω, çekme akımı 45 mA, bırakma akımı 20 mA. Çekme ve bırakma gerilimlerini bul. Bobine 2 V uygulanınca akım kaçtır, röle (başlangıçta açıkken) çeker mi?',
      given: ['R_bobin = 70 Ω', 'I_çekme = 45 mA, I_bırakma = 20 mA'],
      solution: [
        `V_çekme = 0,045 × 70 = ${fmt(VPULL, 2)} V; V_bırakma = 0,02 × 70 = ${fmt(VDROP, 2)} V.`,
        `2 V’ta I = 2/70 = ${fmt(I2V * 1000, 1)} mA < 45 mA → başlangıçta açık röle **çekmez**.`,
        'Ama röle daha önce çekilmişse 28,6 mA > 20 mA olduğu için **çekili kalır** (histerezis).',
      ],
      answer: `Çekme ${fmt(VPULL, 2)} V, bırakma ${fmt(VDROP, 1)} V; 2 V’ta ${fmt(I2V * 1000, 1)} mA: çekmez (ama çekiliyse tutar)`,
      verify: [[VPULL, 3.15, 0.001]],
    },
    {
      kind: 'hesap',
      diff: 2,
      q: 'Kalınlığı 0,1 mm, genişliği 1 mm, taşıyıcı yoğunluğu 10²² m⁻³ olan yarı iletken Hall levhasından 10 mA geçiyor; B = 0,1 T. Taşıyıcıların sürüklenme hızını ve Hall gerilimini bul.',
      given: ['t = 0,1 mm, w = 1 mm', 'n = 10²² m⁻³, I = 10 mA, B = 0,1 T'],
      solution: [
        `Sürüklenme hızı v_d = I/(n·q·w·t) = 0,01/(10²² × 1,602·10⁻¹⁹ × 10⁻³ × 10⁻⁴) = ${fmt(VD, 1)} m/s.`,
        `Enine alan E_H = v_d·B = ${fmt(VD * BH, 2)} V/m; V_H = E_H·w = ${fmt(VHb * 1000, 2)} mV.`,
        `Formülle: V_H = IB/(nqt) = ${fmt(VH * 1000, 2)} mV (w sadeleşir).`,
      ],
      answer: `v_d ≈ ${fmt(VD, 0)} m/s, V_H ≈ ${fmt(VH * 1000, 2)} mV`,
      verify: [[VH, VHb, 0.001]],
    },
    {
      kind: 'hesap',
      diff: 2,
      q: '10⁶ m/s hızla giden bir elektron, hızına dik 10 mT’lık düzgün alana giriyor. Yörünge yarıçapını ve dönme frekansını bul.',
      given: ['m = 9,109·10⁻³¹ kg, q = 1,602·10⁻¹⁹ C', 'v = 10⁶ m/s, B = 0,01 T'],
      solution: [
        `r = m·v/(q·B) = 9,109·10⁻³¹ × 10⁶ / (1,602·10⁻¹⁹ × 0,01) = ${fmt(RCYC * 1000, 3)} mm.`,
        `f_c = q·B/(2π·m) = ${fmt(FCYC / 1e6, 1)} MHz.`,
        `Kontrol: f = v/(2πr) = ${fmt(FCYCb / 1e6, 1)} MHz.`,
      ],
      answer: `r ≈ ${fmt(RCYC * 1000, 2)} mm, f_c ≈ ${fmt(FCYC / 1e6, 0)} MHz`,
      verify: [[FCYC, FCYCb, 0.001]],
    },
    {
      kind: 'hesap',
      diff: 2,
      q: 'Dersteki elektromıknatıs 40 Ω ve 12 V ile besleniyor. Akımını ve gücünü bul. Akım (doyma olmadan) iki katına çıkarılırsa çekme kuvveti ve harcanan güç kaç katına çıkar?',
      solution: [
        `I = 12/40 = ${fmt(IEM, 1)} A; P = V·I = ${fmt(PEM, 1)} W.`,
        'F ∝ B² ∝ I² → akım 2 katına çıkınca kuvvet 4 katına çıkar.',
        'P = I²R → güç de 4 katına çıkar (bunun için gerilim de 2 katına, 24 V’a çıkmalı). Isınma, sürekli çalışmada sınırı belirler.',
      ],
      answer: `I = ${fmt(IEM, 1)} A, P = ${fmt(PEM, 1)} W; kuvvet ×4, güç ×4`,
      verify: [[PEM, IEM * IEM * 40, 0.001]],
    },
    {
      kind: 'hesap',
      diff: 3,
      q: '500 sarımlı bir elektromıknatıstan 0,3 A geçiyor; armatürle arasında 1 mm hava aralığı, kutup yüzeyi 2 cm². Çekirdek relüktansını ihmal ederek aralıktaki B’yi ve çekme kuvvetini bul. Aralık 0,5 mm’ye inerse kuvvet ne olur?',
      given: ['N = 500, I = 0,3 A', 'g = 1 mm, A = 2 cm²'],
      solution: [
        `B = μ₀NI/g = 4π·10⁻⁷ × 500 × 0,3 / 10⁻³ = ${fmt(BEM * 1000, 1)} mT.`,
        `F = B²A/(2μ₀) = ${fmt(BEM, 4)}² × 2·10⁻⁴ / (2 × 4π·10⁻⁷) = ${fmt(FEM, 2)} N.`,
        `g yarıya inince B iki katına, F dört katına çıkar: ${fmt(FEM * 4, 1)} N. Rölenin çekildikten sonra daha az akımla tutmasının nedeni budur.`,
      ],
      answer: `B ≈ ${fmt(BEM * 1000, 0)} mT, F ≈ ${fmt(FEM, 2)} N; g = 0,5 mm’de ≈ ${fmt(FEM * 4, 1)} N`,
      verify: [[FEM, FEMb, 0.001]],
    },
    {
      kind: 'hesap',
      diff: 3,
      q: 'Dersteki Hall anahtarının çıkışı açık kollektörlü; 10 kΩ pull-up ile 12 V’a çekiliyor. Mıknatıs yakınken çıkış transistörü ≈ 20 Ω gibi davranıyor. Çıkış gerilimini ve transistör akımını bul. Bu çıkış bir 5 V mikrodenetleyiciye doğrudan bağlanabilir mi?',
      given: ['V = 12 V, R_pull-up = 10 kΩ, R_on ≈ 20 Ω'],
      solution: [
        `V_LOW = 12 × 20/(10 000 + 20) = ${fmt(VLOW * 1000, 1)} mV.`,
        `I = 12/10 020 = ${fmt((12 / 10020) * 1000, 2)} mA.`,
        'Mıknatıs uzakken çıkış 12 V’a çekilir: 5 V’luk girişe doğrudan bağlanamaz. Çözüm: pull-up’ı 12 V yerine 5 V’a bağlamak (açık kollektörün avantajı budur) ya da gerilim bölücü/seviye çevirici kullanmak.',
      ],
      answer: `V_LOW ≈ ${fmt(VLOW * 1000, 0)} mV, I ≈ 1,2 mA; pull-up 5 V’a bağlanmalı`,
      verify: [[VLOW, 0.02395, 0.002]],
    },
    {
      kind: 'turetme',
      diff: 2,
      q: 'Kuvvet dengesinden başlayarak Hall geriliminin V_H = I·B/(n·q·t) olduğunu türet. V_H’nin işaretinden ne öğrenilir?',
      solution: [
        'Taşıyıcılar v_d hızıyla akar: I = n·q·v_d·(w·t).',
        'Manyetik kuvvet q·v_d·B taşıyıcıları bir kenara iter; kenarlarda biriken yük E_H alanı kurar. Dengede q·E_H = q·v_d·B → E_H = v_d·B.',
        'V_H = E_H·w = v_d·B·w = (I/(nqwt))·B·w = I·B/(n·q·t).',
        'V_H’nin işareti taşıyıcının yükünün işaretini verir: aynı I ve B için elektronlar (n tipi) ve delikler (p tipi) zıt işaretli gerilim üretir. Hall ölçümü taşıyıcı tipini ve yoğunluğunu bulmanın standart yoludur.',
      ],
      answer: 'qE_H = qv_dB ve I = nqv_dwt → V_H = IB/(nqt); işaret taşıyıcı tipini gösterir.',
    },
    {
      kind: 'turetme',
      diff: 3,
      q: 'Sanal iş yöntemiyle bir elektromıknatısın armatürü çekme kuvvetini türet: önce F = ½I²·dL/dx ifadesini, sonra (çekirdek relüktansı ihmal edilince) F = B²A/(2μ₀) sonucunu göster.',
      solution: [
        'Armatür dx kadar hareket etsin, akım sabit tutulsun. Kaynağın verdiği enerji dW_k = I·dλ = I²dL; manyetik enerjideki artış dW_m = ½I²dL.',
        'Enerji dengesi: dW_k = dW_m + F·dx → F·dx = ½I²dL → F = ½I²·dL/dx (L’yi artıran yönde).',
        'Tek aralıklı mıknatıs: L(g) = μ₀N²A/g → |dL/dg| = μ₀N²A/g².',
        'F = ½I²μ₀N²A/g². B = μ₀NI/g yerine konunca: F = B²A/(2μ₀).',
        'Beklenen: enerji dengesi, sabit akım koşulu, L(g) ve sadeleştirme.',
      ],
      answer: 'F = ½I²dL/dx = ½I²μ₀N²A/g² = B²A/(2μ₀)',
    },
    {
      kind: 'yorum',
      diff: 2,
      q: 'Derste röle 2 V’ta çekmedi; gerilim 3,2 V’a çıkınca çekti; sonra 2 V’a indirildiğinde çekili kaldı ve ancak 1,4 V’un altında bıraktı. Bu histerezisi fizik olarak yorumla. Bu davranış bir devrede neden yararlıdır?',
      solution: [
        'Çekme kuvveti F ∝ (NI/g)²: aralık g büyükken (açık armatür) yayı yenmek için büyük akım (45 mA) gerekir.',
        'Armatür kapanınca g çok küçülür; aynı akım çok daha büyük kuvvet üretir. Yayı tutmak için 20 mA yeter.',
        'Bu yüzden çekme ve bırakma eşikleri farklıdır: iki eşikli (histerezisli) bir anahtar.',
        'Yararı: besleme gerilimindeki küçük dalgalanmalar ya da gürültü rölenin titreşerek açıp kapamasına (kontak çınlaması, ark) yol açmaz; Schmitt tetikleyicinin mekanik karşılığıdır. Ayrıca çekildikten sonra bobin gerilimi düşürülerek enerji tasarrufu yapılabilir.',
      ],
      answer: 'Kapalı armatürde aralık küçük → aynı akımla daha büyük kuvvet; histerezis titreşimi önler.',
    },
    {
      kind: 'tasarim',
      diff: 3,
      q: '5 V’luk bir mikrodenetleyici pini (en çok ≈ 20 mA) ile 5 V, 70 Ω bobinli bir röleyi süren NPN transistörlü devre tasarla. Transistör β_min = 100, V_CE(doyma) ≈ 0,2 V, V_BE ≈ 0,7 V. Taban direncini 5 kat aşırı sürme payıyla seç, serbest geçiş diyotunu gerekçelendir.',
      given: ['V = 5 V, R_bobin = 70 Ω', 'β_min = 100, V_CE(sat) ≈ 0,2 V, V_BE ≈ 0,7 V'],
      solution: [
        `Bobin akımı I_C = (5 − 0,2)/70 = ${fmt(ICOIL * 1000, 1)} mA (pinin sınırını aşar; transistör şart).`,
        `Doyma için I_B ≥ I_C/β = ${fmt((ICOIL / 100) * 1000, 2)} mA; 5 kat pay → ${fmt(IBD * 1000, 2)} mA.`,
        `R_B = (5 − 0,7)/${fmt(IBD * 1000, 2)} mA = ${fmt(RBD, 0)} Ω → standart 1,2 kΩ (I_B = ${fmt(IBsel * 1000, 2)} mA, pin için güvenli).`,
        'Bobine ters paralel bir diyot (ör. 1N4148/1N4007): transistör kesilince bobin akımı (≈ 69 mA) diyot üzerinden söner; diyot olmasa L·di/dt kollektörde onlarca–yüzlerce voltluk tepe üretip transistörü bozar.',
        'Gerekçe: aşırı sürme, β’nın sıcaklık ve parça farklarına karşı doymayı garanti eder; doyumdaki transistörde kayıp 0,2 V × 69 mA ≈ 14 mW’tır.',
      ],
      answer: `I_C ≈ ${fmt(ICOIL * 1000, 0)} mA; R_B = 1,2 kΩ; bobine ters paralel serbest geçiş diyotu`,
      verify: [[RBD, 1254, 0.005]],
    },
    {
      kind: 'kavram',
      diff: 2,
      q: 'Hall sensörleri neden metalden değil yarı iletkenden yapılır? Bakırın taşıyıcı yoğunluğu ≈ 8,5·10²⁸ m⁻³; dersteki levha 10²² m⁻³. Aynı geometri, akım ve alanda Hall gerilimleri oranını hesaplayarak açıkla.',
      solution: [
        'V_H = IB/(nqt): taşıyıcı yoğunluğu n ile ters orantılı.',
        `Oran = n_Cu/n_yarıiletken = 8,5·10²⁸/10²² = ${fmt(RATIO_CU / 1e6, 1)}·10⁶: bakırda V_H milyonlarca kat küçüktür (dersteki 6,24 mV yerine nanovoltlar).`,
        'Metalde bu kadar küçük bir gerilim termal gürültü ve ısıl EMK’lar içinde kaybolur. Yarı iletkende az sayıda taşıyıcı aynı akımı taşımak için çok hızlı gider; Lorentz kuvveti (∝ v) büyük olur.',
        'Ayrıca yarı iletken üzerine yükselteç ve karşılaştırıcı aynı yongada üretilebilir.',
      ],
      answer: `n küçük → V_H büyük; bakırda ≈ ${fmt(RATIO_CU / 1e6, 1)} milyon kat küçük olurdu.`,
    },
  ],
};

// ================================================================ 24.5 Maxwell
const F5 = 1000;
const C5 = 100e-9;
const XC5 = 1 / (2 * PI * F5 * C5);
const ID5 = 2 * PI * F5 * C5 * 5;
const I5R = 5 / Math.hypot(150, XC5);
const PH5 = deg(Math.atan(XC5 / 100));
const PH5cx = deg(Math.atan2(1, (2 * PI * F5 * C5) * 100)); // arg(1/(R + 1/jωC)) farklı yoldan
const F62 = (6.2e-3 / ID5) * F5;
const LAM24 = C0 / 2.4e9;
const LAM100 = C0 / 100e6;
const Z0 = Math.sqrt(250e-9 / 100e-12);
const V0 = 1 / Math.sqrt(250e-9 * 100e-12);
const ETA0 = Math.sqrt(MU0 / EPS0);
const FLUMP = C0 / (10 * 0.1);
const SP = 1 / (4 * PI * 100);
const ERMS = Math.sqrt(SP * ETA0);
const ERMSb = Math.sqrt(30 * 1) / 10;
const PH10k = deg(Math.atan(1 / (2 * PI * 10000 * C5) / 100));
// anten tasarımı
const LAM433 = C0 / 433e6;
const QW = (LAM433 / 4) * 0.95;
const LPCB = C0 / (433e6 * Math.sqrt(3.3));

const maxwell = {
  id: 'l24-maxwell',
  intro: [
    { h: 'Dört denklem' },
    { p: 'Elektromanyetizmanın tamamı dört denklemde toplanır: iki **Gauss yasası** (elektrik akının kaynağı yüktür; manyetik akının kaynağı yoktur), **Faraday yasası** (değişen B, dolanımlı E üretir) ve **Ampère–Maxwell yasası** (akım ve değişen D, dolanımlı H üretir). Maxwell’in eklediği ∂D/∂t terimi **yer değiştirme akımıdır**: kondansatörün plakaları arasında yük akmadığı halde akımın sürekliliğini sağlar.' },
    { formula: '∮D·dS = Q     ∮B·dS = 0     ∮E·dl = −d/dt∫B·dS     ∮H·dl = I + d/dt∫D·dS\n∇·D = ρ      ∇·B = 0      ∇×E = −∂B/∂t      ∇×H = J + ∂D/∂t', where: 'Üst satır integral, alt satır diferansiyel biçim. D = εE, B = μH.' },
    { formula: 'Yer değiştirme akımı:  I_d = A·dD/dt = C·dv/dt;   sinüste  I_d = ω·C·V_m,  gerilimden 90° önde', where: 'Derste C = 100 nF, 1 kHz, 5 V tepe → ≈ 3,14 mA tepe. DC’de (dD/dt = 0) akım yoktur.' },
    { h: 'Elektromanyetik dalga' },
    { p: 'Değişen E değişen H’yi, o da yeniden E’yi üretir: alanlar kaynaktan kopup **dalga** olarak yayılır. Boşlukta hız c = 1/√(μ₀ε₀) ≈ 3·10⁸ m/s’dir; E, H ve yayılma yönü birbirine diktir (enine dalga). E/H oranı boşluğun dalga empedansı η₀ ≈ 377 Ω’dur. Güç akısı Poynting vektörüyle (S = E × H) verilir.' },
    { formula: 'c = 1/√(μ₀ε₀),   λ = c/f,   η₀ = √(μ₀/ε₀) ≈ 377 Ω,   ortamda v = c/√(ε_rμ_r)\nİletim hattı:  Z₀ = √(L′/C′),   v = 1/√(L′C′)        Uzak alan:  S = P·G/(4πr²),  E_rms = √(S·η₀)', where: 'L′, C′: metre başına endüktans ve kapasitans. Hat Z₀ ile sonlandırılmazsa dalga yansır.' },
    { list: [
      '**Toplu parametre koşulu:** devre boyutu ≪ λ (pratikte < λ/10) ise devre teorisi (KGY, KAY) geçerlidir. 1 kHz’de λ = 300 km; 2,4 GHz’de 12,5 cm.',
      'Kartta (FR-4, ε_eff ≈ 3,3 tipik) dalga boyu havadakinin ≈ 0,55 katıdır.',
    ] },
    { box: 'mistake', text: 'Kondansatörün “akımı geçirmediğini” sanmak: AC’de dışarıdaki iletim akımı, plakalar arasındaki yer değiştirme akımıyla sürer; yalnızca DC kararlı halde akım sıfırdır. Bir de: yüksek frekansta kart yollarını kısa devre teli saymak — yol uzunluğu λ/10’u aşınca iletim hattı gibi davranır.' },
  ],
  questions: [
    {
      kind: 'kavram',
      diff: 1,
      q: 'Dört Maxwell denklemini integral biçimde yaz ve her birinin fiziksel anlamını birer cümleyle açıkla.',
      solution: [
        '∮D·dS = Q: kapalı yüzeyden çıkan elektrik akısı içerdeki yüke eşittir (yük, elektrik alanın kaynağıdır).',
        '∮B·dS = 0: manyetik tek kutup yoktur; manyetik alan çizgileri kapalıdır.',
        '∮E·dl = −d/dt∫B·dS: değişen manyetik akı dolanımlı elektrik alan (endüklenen gerilim) üretir.',
        '∮H·dl = I + d/dt∫D·dS: akım ve değişen elektrik akısı dolanımlı manyetik alan üretir.',
        'Son iki denklem birbirini besleyerek elektromanyetik dalgayı mümkün kılar.',
      ],
      answer: 'Gauss (E), Gauss (B), Faraday, Ampère–Maxwell; son ikisi dalgayı doğurur.',
    },
    {
      kind: 'hesap',
      diff: 1,
      q: 'Derste 1 kHz, 5 V tepe sinüs 100 nF’lık kondansatöre ve 100 Ω’luk şönte uygulanıyor (jeneratör iç direnci 50 Ω). Dirençleri ihmal ederek yer değiştirme akımının tepe değerini bul; sonra dirençleri hesaba katarak düzelt.',
      given: ['f = 1 kHz, C = 100 nF, V_m = 5 V', 'R_T = 150 Ω'],
      solution: [
        `X_C = 1/(ωC) = ${fmt(XC5, 1)} Ω.`,
        `İhmalle: I_d = ωC·V_m = 2π × 1000 × 10⁻⁷ × 5 = ${fmt(ID5 * 1000, 3)} mA.`,
        `Dirençlerle: I = 5/√(150² + ${fmt(XC5, 0)}²) = ${fmt(I5R * 1000, 3)} mA (%${fmt((1 - I5R / ID5) * 100, 1)} az).`,
      ],
      answer: `≈ ${fmt(ID5 * 1000, 2)} mA (dirençlerle ${fmt(I5R * 1000, 2)} mA)`,
      verify: [
        [ID5 * 1000, 3.1416, 0.001],
        [I5R, ID5 / Math.sqrt(1 + (150 * 2 * PI * F5 * C5) ** 2), 0.001],
      ],
    },
    {
      kind: 'hesap',
      diff: 1,
      q: 'Wi-Fi (2,4 GHz) ve FM radyo (100 MHz) dalgalarının boşluktaki dalga boylarını bul. 2,4 GHz için çeyrek dalga anten boyu nedir?',
      solution: [
        `c = 1/√(μ₀ε₀) = ${fmt(C0 / 1e8, 4)}·10⁸ m/s.`,
        `λ(2,4 GHz) = c/f = ${fmt(LAM24 * 100, 2)} cm; çeyrek dalga ≈ ${fmt((LAM24 / 4) * 100, 2)} cm.`,
        `λ(100 MHz) = ${fmt(LAM100, 2)} m.`,
      ],
      answer: `≈ ${fmt(LAM24 * 100, 1)} cm (λ/4 ≈ ${fmt((LAM24 / 4) * 100, 1)} cm) ve ≈ 3 m`,
      verify: [[LAM24, 3e8 / 2.4e9, 0.005]],
    },
    {
      kind: 'hesap',
      diff: 2,
      q: 'Derste CH1 jeneratör ucunun gerilimini, CH2 ise 100 Ω şönt üzerinden akımı gösteriyor. 1 kHz’de akım gerilimden kaç derece önde olmalı? Neden tam 90° değil?',
      given: ['C = 100 nF, R_şönt = 100 Ω, f = 1 kHz'],
      solution: [
        'CH1 jeneratörün iç direncinden sonraki noktadır; o noktadan sonra yük seri C + 100 Ω.',
        `Faz: φ = arctan(X_C/R) = arctan(${fmt(XC5, 1)}/100) = ${fmt(PH5, 2)}°.`,
        'İdeal kondansatörde 90° olurdu; seri direnç bir miktar dirençli akım bileşeni ekler.',
      ],
      answer: `≈ ${fmt(PH5, 1)}° önde`,
      verify: [[PH5, PH5cx, 0.001]],
    },
    {
      kind: 'hesap',
      diff: 2,
      q: 'Derste yer değiştirme akımının tepe değeri yalnız jeneratör frekansı değiştirilerek 6,2 mA yapılmak isteniyor. Dirençleri ihmal ederek frekansı bul.',
      solution: [
        'I_d = ωC·V_m ∝ f.',
        `f = 1 kHz × 6,2/${fmt(ID5 * 1000, 3)} = ${fmt(F62, 0)} Hz.`,
        'Yorum: dD/dt frekansla orantılıdır; kondansatör yüksek frekansta “daha iyi iletir” (X_C = 1/ωC küçülür). Dirençler hesaba katılınca gereken frekans ≈ %2 artar (≈ 2,01 kHz).',
      ],
      answer: `≈ ${fmt(F62 / 1000, 2)} kHz`,
      verify: [[(2 * PI * F62 * C5 * 5) * 1000, 6.2, 0.001]],
    },
    {
      kind: 'hesap',
      diff: 2,
      q: 'Bir koaksiyel kablonun metre başına endüktansı 250 nH, kapasitansı 100 pF. Karakteristik empedansı, dalga hızını ve hız katsayısını (v/c) bul. Dielektriğin etkin ε_r’si nedir?',
      given: ['L′ = 250 nH/m, C′ = 100 pF/m'],
      solution: [
        `Z₀ = √(L′/C′) = √(2500) = ${fmt(Z0, 0)} Ω.`,
        `v = 1/√(L′C′) = ${fmt(V0 / 1e8, 2)}·10⁸ m/s → v/c = ${fmt(V0 / C0, 3)}.`,
        `ε_r = (c/v)² = ${fmt((C0 / V0) ** 2, 2)} (polietilen ≈ 2,25).`,
      ],
      answer: `Z₀ = 50 Ω, v = 2·10⁸ m/s (≈ 0,67c), ε_r ≈ ${fmt((C0 / V0) ** 2, 2)}`,
      verify: [[V0, 2e8, 0.001]],
    },
    {
      kind: 'hesap',
      diff: 2,
      q: 'μ₀ = 4π·10⁻⁷ H/m ve ε₀ = 8,854·10⁻¹² F/m değerlerinden ışık hızını ve boşluğun dalga empedansını hesapla.',
      solution: [
        `c = 1/√(μ₀ε₀) = ${fmt(C0 / 1e8, 4)}·10⁸ m/s.`,
        `η₀ = √(μ₀/ε₀) = ${fmt(ETA0, 1)} Ω.`,
        'Kontrol: η₀ = μ₀·c (iki sabit birbirine bağlı).',
      ],
      answer: `c ≈ ${fmt(C0 / 1e8, 3)}·10⁸ m/s, η₀ ≈ ${fmt(ETA0, 0)} Ω`,
      verify: [[ETA0, MU0 * C0, 0.001]],
    },
    {
      kind: 'hesap',
      diff: 3,
      q: 'Toplu parametreli devre teorisinin geçerli sayılması için devrenin en büyük boyutu λ/10’dan küçük olmalı. 10 cm’lik bir devre (havada) en çok hangi frekansa kadar devre teorisiyle çözülebilir? Dersteki 1 kHz deney için oran nedir?',
      solution: [
        `λ ≥ 10 × 0,1 m = 1 m → f ≤ c/1 m = ${fmt(FLUMP / 1e6, 0)} MHz.`,
        `1 kHz’de λ = ${fmt(C0 / 1000 / 1000, 0)} km; 10 cm/λ ≈ ${fmt(0.1 / (C0 / 1000), 9)} (≈ 3·10⁻⁷).`,
        'Yorum: bu yüzden derste dalga etkileri hiç görülmez; ama kart üzerinde (ε_eff > 1) sınır daha da düşer.',
      ],
      answer: `≈ ${fmt(FLUMP / 1e6, 0)} MHz; 1 kHz’de devre λ’nın yaklaşık 3·10⁻⁷’si`,
      verify: [[FLUMP, 3e8, 0.005]],
    },
    {
      kind: 'hesap',
      diff: 3,
      q: '1 W’lık izotropik (her yöne eşit ışıyan) bir verici 10 m uzaklıkta ne kadar güç yoğunluğu ve elektrik alan şiddeti (RMS) üretir?',
      given: ['P = 1 W, G = 1, r = 10 m', 'η₀ ≈ 377 Ω'],
      solution: [
        `S = P/(4πr²) = 1/(4π × 100) = ${fmt(SP * 1000, 3)} mW/m².`,
        `E_rms = √(S·η₀) = √(${fmt(SP, 6)} × ${fmt(ETA0, 1)}) = ${fmt(ERMS, 3)} V/m.`,
        'Pratik formül: E = √(30·P·G)/r = √30/10 aynı sonucu verir.',
      ],
      answer: `S ≈ ${fmt(SP * 1000, 2)} mW/m², E_rms ≈ ${fmt(ERMS, 2)} V/m`,
      verify: [[ERMS, ERMSb, 0.002]],
    },
    {
      kind: 'turetme',
      diff: 2,
      q: 'Paralel plakalı bir kondansatörde plakalar arasındaki yer değiştirme akımının (A·dD/dt), kondansatöre giden iletim akımına (C·dv/dt) eşit olduğunu **göster**.',
      solution: [
        'Aralıkta E = v/d ve D = εE = εv/d.',
        'Yer değiştirme akımı I_d = ∫(∂D/∂t)·dS = A·dD/dt = (εA/d)·dv/dt.',
        'εA/d = C olduğundan I_d = C·dv/dt.',
        'Telden gelen iletim akımı i = dQ/dt = C·dv/dt: ikisi eşit. Ampère–Maxwell yasası, yüzey ister teli ister aralığı kessin aynı sonucu verir; terim olmasaydı sonuç yüzey seçimine bağlı olurdu (çelişki).',
      ],
      answer: 'I_d = A·dD/dt = (εA/d)·dv/dt = C·dv/dt = i',
    },
    {
      kind: 'turetme',
      diff: 3,
      q: 'Kaynaksız boşlukta (ρ = 0, J = 0) Maxwell denklemlerinden E için dalga denklemini türet ve yayılma hızının c = 1/√(μ₀ε₀) olduğunu **göster**.',
      hint: '∇×(∇×E) = ∇(∇·E) − ∇²E.',
      solution: [
        'Faraday’ın rotasyonelini al: ∇×(∇×E) = −∂(∇×B)/∂t.',
        'Ampère–Maxwell (J = 0): ∇×B = μ₀ε₀·∂E/∂t → ∇×(∇×E) = −μ₀ε₀·∂²E/∂t².',
        'Vektör özdeşliği ve ∇·E = 0 (ρ = 0): ∇×(∇×E) = −∇²E.',
        '∇²E = μ₀ε₀·∂²E/∂t²: dalga denklemi ∇²E = (1/v²)∂²E/∂t² biçiminde, v = 1/√(μ₀ε₀).',
        `Sayısal: v = ${fmt(C0 / 1e8, 4)}·10⁸ m/s — ölçülen ışık hızı. Beklenen: ∂D/∂t teriminin dalgayı mümkün kıldığının söylenmesi.`,
      ],
      answer: '∇²E = μ₀ε₀ ∂²E/∂t² → v = 1/√(μ₀ε₀) ≈ 3·10⁸ m/s',
    },
    {
      kind: 'yorum',
      diff: 2,
      q: 'Derste 1 kHz’de akımın gerilimden ≈ 86° önde olduğu ölçüldü. Frekans 10 kHz’e çıkarılınca faz farkı ne olur? Bu değişimi yorumla; “kondansatör akımı her zaman 90° öndedir” cümlesi ne zaman doğrudur?',
      solution: [
        `10 kHz’de X_C = ${fmt(1 / (2 * PI * 10000 * C5), 1)} Ω; φ = arctan(X_C/100) = ${fmt(PH10k, 1)}°.`,
        'Frekans arttıkça X_C küçülür ve seri 100 Ω’luk direnç akımı daha çok belirler; faz 90°’den uzaklaşır.',
        '90° yalnız **kondansatörün kendi gerilimi** ile akımı arasında her frekansta geçerlidir (i = C·dv_C/dt). Ölçülen gerilim seri dirençli bir kolunsa faz arctan(X_C/R) olur.',
        'Örnek tam cevap: “Faz, R ile X_C’nin oranına bağlıdır; ölçüm noktası değişirse cümle de değişir.”',
      ],
      answer: `10 kHz’de ≈ ${fmt(PH10k, 0)}°; 90° yalnız kondansatörün kendi geriliminde geçerli.`,
    },
    {
      kind: 'tasarim',
      diff: 3,
      q: '433 MHz’lik bir uzaktan kumanda vericisi için çeyrek dalga tel anten boyunu (uç etkisi için ≈ 0,95 kısaltma katsayısıyla) hesapla. Verici yongadan antene giden kart yolunun ne zaman iletim hattı olarak (50 Ω) tasarlanması gerektiğini FR-4 (ε_eff ≈ 3,3, tipik) için belirle ve gerekçelendir.',
      given: ['f = 433 MHz', 'Kısaltma ≈ 0,95, ε_eff ≈ 3,3'],
      solution: [
        `λ₀ = c/f = ${fmt(LAM433 * 100, 1)} cm; λ/4 = ${fmt((LAM433 / 4) * 100, 2)} cm → tel boyu ≈ ${fmt(QW * 100, 1)} cm.`,
        `Kartta λ = c/(f·√3,3) = ${fmt(LPCB * 100, 1)} cm; λ/10 ≈ ${fmt(LPCB * 10, 1)} cm.`,
        `Yol ≈ ${fmt(LPCB * 10, 1)} cm’den uzunsa 50 Ω mikroşerit (FR-4 1,6 mm’de ≈ 3 mm genişlik, tipik) olarak tasarlanmalı ve antene empedans uyumlu bağlanmalı; kısa yollarda fark edilmez.`,
        'Gerekçe: uyumsuz hatta yansıyan güç antene gitmez, vericiyi zorlar. Çeyrek dalga anten bir toprak düzlemine karşı çalışır; kart toprağı yeterince geniş tutulmalı. Son ayar, bir anten analizöründe boy kısaltılarak yapılır.',
      ],
      answer: `Anten ≈ ${fmt(QW * 100, 1)} cm; kart yolu ≳ ${fmt(LPCB * 10, 1)} cm ise 50 Ω hat`,
      verify: [[QW, ((3e8 / 433e6) / 4) * 0.95, 0.005]],
    },
  ],
};

export default {
  level: 24,
  lessons: [gauss, ampere, faraday, lorentz, maxwell],
};
