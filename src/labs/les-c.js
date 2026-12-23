// Föy partisi les-c (biçim: index.js) — seviye 14–21: devre analizi, geçici hal, AC, elektronik, op-amp,
// sayısal/güç/kontrol, robot ve drone. Kuram sütunu burada formülden hesaplanır; simülasyon sütunu ölçülmüştür
// (tests/labs-les-c.test.js yeniden ölçer). Föyler, dersin adımlarında sorulan çalışma noktasını değil başka
// değerleri kullanır: adımların cevabı burada yazmaz.
import { N, M, S, TH, nodal, solve2, par } from '../lessons/l14.js';
import { rlc, GEN_R } from '../lessons/l15.js';
import { cabs, cadd, cdiv, cmul, cpar, cx, deg, trafoP, W, XL3, XL4, ZCw, ZLw } from '../lessons/l16.js';
import { BC547, NVT, Q2N2222, R_CLIP, VG5, VT, diodeOp, vdOf } from '../lessons/l17.js';
import { VSAT_H, VSAT_L, relaxPeriod } from '../lessons/l18.js';
import { BK, PL, bkRipple, boostLoss } from '../lessons/l19.js';
import { I_CRUISE, KE_OUT, KT_OUT, PWM_START, R_LOOP, TRACK, TT, VBAT, adcOf, ldrOhm, pwmFor, speedAt } from '../lessons/l20.js';
import { MOTORS, PRESETS, PROPS } from '../drone/catalog.js';
import { motorPoint, propCoeffs, weights } from '../drone/design.js';
import { BAL } from '../robot/balance.js';
import { BODY } from '../robot/physics.js';

/** Sayı + birim: 5.331 → "5,33 mA" */
const f = (v, d = 2, u = '') => `${v.toFixed(d).replace('-', '−').replace('.', ',')}${u ? ` ${u}` : ''}`;
const pct = (v, d = 1) => `%${f(v, d)}`;
/** Artan g(t) için g(t) = y çözümü (ikiye bölme) */
const solve = (g, y, lo, hi) => {
  for (let i = 0; i < 80; i++) {
    const m = (lo + hi) / 2;
    if (g(m) < y) lo = m;
    else hi = m;
  }
  return (lo + hi) / 2;
};
/** Seri RLC'nin birim basamak cevabı (R toplam) */
const rlcStep = (R, L, C) => {
  const { alpha: a, w0, wd } = rlc(R, L, C);
  if (wd) return (t) => 1 - Math.exp(-a * t) * (Math.cos(wd * t) + (a / wd) * Math.sin(wd * t));
  const q = Math.sqrt(a * a - w0 * w0);
  const s1 = -a + q;
  const s2 = -a - q;
  return (t) => 1 - (s2 * Math.exp(s1 * t) - s1 * Math.exp(s2 * t)) / (s2 - s1);
};

// ---------------------------------------------------------------- seviye 14
const n3 = nodal({ ...N, V2: 3 });
const n10 = nodal({ ...N, R3: 10000 });
const mesh = (R3, V2 = M.V2) => solve2(M.R1 + R3, -R3, -R3, M.R2 + R3, M.V1, -V2);
const m47 = mesh(4700);
const m1 = mesh(1000);
const sp1 = (S.V1 / (S.R1 + par(S.R2, 2200))) * (S.R2 / (S.R2 + 2200));
const sp2 = (S.V2 / (S.R2 + par(S.R1, 2200))) * (S.R1 / (S.R1 + 2200));
const vth10 = (TH.V * TH.R2) / (10000 + TH.R2);
const rth10 = TH.R3 + par(10000, TH.R2);
const pL = (R) => (100 * R) / (1000 + R) ** 2;

const L14 = {
  'l14-dugum': {
    lab: {
      aim: 'İki kaynaklı, iki bilinmeyen düğümlü devrede V_A ve V_B’yi önce düğüm denklemleriyle hesaplamak, sonra voltmetreyle doğrulamak; kaynak ya da direnç değişince denklemin hangi teriminin değiştiğini görmek.',
      theory: [
        'Toprak referans alınınca iki bilinmeyen kalır: V_A (R1–R2–R3 ortak ucu) ve V_B (R3–R4–R5 ortak ucu). V1 ve V2’nin üst uçları bilinir; onlar için denklem yazılmaz.',
        'A düğümünde KAY: (V_A − V1)/R1 + V_A/R2 + (V_A − V_B)/R3 = 0. B düğümünde: (V_B − V_A)/R3 + V_B/R4 + (V_B − V2)/R5 = 0.',
        'Terimler toplanınca G·v = i biçimi çıkar: köşegende düğüme bağlı bütün iletkenliklerin toplamı, köşegen dışında −1/R3, sağ tarafta V1/R1 ve V2/R5.',
        'V1 ya da V2 değişirse yalnız sağ taraf değişir, matris aynı kalır. R3 değişirse matrisin dört elemanı da değişir.',
        'R3 iki düğüm arasındaki tek bağdır. R3 çok büyürse devre iki ayrı gerilim bölücüye (R1–R2 ve R5–R4) ayrılır.',
      ],
      procedure: [
        'Kâğıtta iki düğüm denklemini V2 = 3 V için (öteki değerler devredeki gibi) yaz ve Cramer kuralıyla çöz; V_A, V_B ve R3 akımını not et.',
        'Sağdaki DC kaynağa tıkla, Özellikler’de gerilimini 9 V yerine 3 V yap ve Simüle Et’e geç.',
        'V_A ve V_B voltmetrelerini oku. R3’e tıkla, Özellikler’de gösterilen akımı kaydet ve (V_A − V_B)/R3 ile karşılaştır.',
        'R1, R2 ve R3’ün akımlarını tek tek oku; A düğümüne giren akımın çıkanların toplamına eşit olduğunu göster.',
        'Sağ kaynağı yeniden 9 V, R3’ü 10 kΩ yap. İki voltmetreyi bir daha oku ve hesabınla karşılaştır.',
        'R3’ü 100 kΩ yap; V_A ile V_B’nin 12 V · R2/(R1 + R2) ve 9 V · R4/(R4 + R5) değerlerine yaklaştığını gözle.',
      ],
      expected: [
        ['Ölçüm', 'Kuram', 'Simülasyon'],
        ['V_A (V2 = 3 V)', f(n3[0], 2, 'V'), '6,67 V'],
        ['V_B (V2 = 3 V)', f(n3[1], 2, 'V'), '4,37 V'],
        ['R3 akımı, A’dan B’ye (V2 = 3 V)', f(n3[0] - n3[1], 2, 'mA'), '2,30 mA'],
        ['V_A (R3 = 10 kΩ)', f(n10[0], 2, 'V'), '8,20 V'],
        ['V_B (R3 = 10 kΩ)', f(n10[1], 2, 'V'), '7,48 V'],
      ],
      errors: [
        `Yanlış direnç değiştirilir (R3 yerine R1 = 10 kΩ) → V_A düşer, ${f(nodal({ ...N, R1: 10000 })[0], 1, 'V')} dolayına iner → parçanın etiketine bak, R1’i 1 kΩ’a geri al.`,
        'Voltmetrenin − ucu toprağa değil B düğümüne bağlanır → ekranda V_A yerine V_A − V_B okunur, değer 1–2 V’a düşer → siyah ucu ortak toprak hattına taşı.',
        'R3 terimi yalnız bir denkleme yazılır → el hesabı ölçümü tutmaz, matris simetrik çıkmaz → −1/R3’ü iki satıra da yaz.',
        'Dirençler Ω, akım mA cinsinden yazılıp karıştırılır → sonuç 1000 kat büyük ya da küçük çıkar → kΩ ile mA’yı ya da Ω ile A’yı birlikte kullan.',
      ],
      questions: [
        'V2 = 3 V iken sağdaki kaynak devreye güç mü verir, güç mü çeker?',
        'V2 = 3 V iken kaynakların toplam gücü dirençlerin harcadığı güce eşit mi? Sayıyla göster.',
        'R3 sonsuz olsaydı V_A ve V_B kaç volt olurdu?',
        'V1’in + ucu da bir düğümdür. Neden onun için denklem yazılmıyor?',
        'Voltmetrenin iç direnci 10 MΩ olsa V_A ölçümü ne kadar bozulur?',
      ],
      answers: [
        `Güç çeker: V_B = ${f(n3[1], 2, 'V')} > 3 V olduğundan R5’ten sağa ${f(n3[1] - 3, 2, 'mA')} akar ve bu akım kaynağın + ucuna girer (${f(3 * (n3[1] - 3), 1, 'mW')}).`,
        `V1 ${f(12 * (12 - n3[0]), 1, 'mW')} verir, V2 ${f(3 * (n3[1] - 3), 1, 'mW')} yutar; net ${f(12 * (12 - n3[0]) - 3 * (n3[1] - 3), 1, 'mW')}. Beş direncin V²/R toplamı da ${f((12 - n3[0]) ** 2 + n3[0] ** 2 / 2.2 + (n3[0] - n3[1]) ** 2 + n3[1] ** 2 / 4.7 + (n3[1] - 3) ** 2, 1, 'mW')}: enerji korunur.`,
        `Devre iki bölücüye ayrılır: V_A = 12·2,2/3,2 = ${f((12 * 2.2) / 3.2, 2, 'V')}, V_B = 9·4,7/5,7 = ${f((9 * 4.7) / 5.7, 2, 'V')}.`,
        'Gerilimi kaynak tarafından belirlenmiştir (12 V), bilinmeyen değildir. O düğüme KAY yazılırsa yalnız kaynağın akımı bulunur.',
        'Çok az: A düğümünden görülen Thevenin direnci 0,5 kΩ dolayındadır; 10 MΩ’a oranı on binde bir bile değildir.',
      ],
      extend: [
        'R3 yerine 10 kΩ’luk bir potansiyometre (iki ucu kullanılarak) bağla ve V_A − V_B farkını konuma göre çiz.',
        'A ile B arasına üçüncü bir DC kaynak koyup süper düğüm denklemini yaz; ölçümle doğrula.',
        'V2’yi sinyal jeneratörüyle değiştir ve V_A’nın ne kadarının değiştiğini osiloskopla ölç.',
      ],
    },
    uses: [
      'SPICE tabanlı devre benzetim yazılımları her adımda bu düğüm denklemlerini kurup çözer.',
      'Elektrik dağıtım şebekelerinde yük akışı hesabı, bara gerilimlerini aynı admitans matrisiyle bulur.',
      'Baskı devre tasarımında besleme hattındaki gerilim düşümü, bakır yollar direnç ağı sayılarak düğüm yöntemiyle hesaplanır.',
    ],
    extend: [
      'Üç bilinmeyen düğümlü bir devre kur (araya bir düğüm ve iki direnç ekle), 3×3 sistemi çöz ve ölç.',
      'G matrisinin tersindeki köşegen elemanın o düğümden görülen Thevenin direnci olduğunu göster.',
      'Toleransı %5 olan dirençlerle V_A’nın en kötü durumda kaç volt oynayacağını hesapla.',
    ],
  },

  'l14-cevre': {
    lab: {
      aim: 'İki gözlü devrede göz akımlarını KGY denklemlerinden bulmak, üç ampermetreyle doğrulamak ve R3 değişince bir gözün akımının nasıl sıfıra düşebildiğini açıklamak.',
      theory: [
        'Göz akımları saat yönünde alınır. Göz 1: (R1 + R3)·I₁ − R3·I₂ = V1. Göz 2: −R3·I₁ + (R2 + R3)·I₂ = −V2.',
        'Köşegende gözün toplam direnci, köşegen dışında ortak direncin eksi işaretlisi durur. İki gözün birbirini etkilemesi yalnız R3 üzerindendir.',
        'Sol koldan I₁, sağ koldan I₂, ortak koldan I₁ − I₂ geçer. Üç ampermetre bu üç akımı ayrı ayrı gösterir.',
        'R3 üzerindeki gerilim tam V2’ye eşit olursa R2’nin iki ucu aynı gerilimdedir ve sağ göz akım taşımaz: denge durumu.',
        'Gösterge işareti bağlantıya göredir: A2’nin + ucu V2 tarafındadır, bu yüzden soldan sağa akan I₂’yi eksi işaretle (ya da büyüklük olarak) verir.',
      ],
      procedure: [
        'R3 = 4,7 kΩ için göz denklemlerini yaz, I₁ ve I₂’yi Cramer kuralıyla bul; I₁ − I₂ farkını hesapla.',
        'R3’e tıkla, direncini 4,7 kΩ yap ve simülasyonu çalıştır. A1, A2 ve A3’ü oku.',
        'A1 = A2 + A3 eşitliğini büyüklüklerle denetle (ortak düğümde KAY).',
        'R3’ü 1 kΩ yap. A2’nin sıfıra düştüğünü gör; R3 üzerindeki gerilimi R3’ün Özellikler panelinden oku.',
        'R3’ü 680 Ω’a indir; sağ koldaki akımın yön değiştirdiğini, yani V2’nin artık devreye güç verdiğini yaz.',
        'Her durumda R3 gerilimini V2 = 5 V ile karşılaştır ve sağ kol akımının yönünü bu karşılaştırmayla açıkla.',
      ],
      expected: [
        ['Ölçüm', 'Kuram', 'Simülasyon'],
        ['A1, sol kol (R3 = 4,7 kΩ)', f(m47[0] * 1000, 2, 'mA'), '3,82 mA'],
        ['A2, sağ kol (R3 = 4,7 kΩ)', f(-m47[1] * 1000, 2, 'mA'), '−2,51 mA'],
        ['A3, orta kol (R3 = 4,7 kΩ)', f((m47[0] - m47[1]) * 1000, 2, 'mA'), '1,31 mA'],
        ['A1, sol kol (R3 = 1 kΩ)', f(m1[0] * 1000, 2, 'mA'), '5,00 mA'],
        ['A2, sağ kol akımı var mı (R3 = 1 kΩ)', 'yok (I₂ = 0)', 'yok (0,03 µA’in altında)'],
      ],
      errors: [
        'Göz 2 denkleminde V2 artı işaretle yazılır → I₂ yanlış çıkar, A2 ile tutmaz → saat yönünde dolaşırken V2’ye + ucundan girildiğine dikkat et: gerilim düşümü, sağ tarafta −V2.',
        'Ampermetre kola seri değil, R3’e paralel bağlanır → R3 kısa devre olur, A1 yaklaşık 10 mA’e çıkar → ampermetreyi kolun içine, akımın geçtiği yola koy.',
        'A2’nin eksi göstermesi arıza sanılır → uçları değiştirilince işaret düzelir ama büyüklük aynıdır → önce akım yönünü ve + ucunun yerini not et.',
        'Ortak kolun akımı I₁ + I₂ alınır → R3 gerilimi olduğundan büyük bulunur → iki göz akımı ortak koldan zıt yönde geçer, farkını al.',
      ],
      questions: [
        'R3 = 1 kΩ iken sağ kolda neden akım yok? V1, R1 ve R3 ile açıkla.',
        'R3 = 4,7 kΩ iken V2 kaynağı güç verir mi, çeker mi? Kaç mW?',
        'Bu devrede düğüm yöntemi kaç denklem ister? Hangisi daha kısa?',
        'R2 iki katına çıkarsa R3 = 1 kΩ’daki denge bozulur mu?',
      ],
      answers: [
        'Sağ kol açık olsaydı R3 gerilimi 10·1/(1 + 1) = 5 V olurdu. Bu V2’ye eşit; R2’nin uçları arasında gerilim kalmaz, akım da geçmez.',
        `Güç çeker: ${f(m47[1] * 1000, 2, 'mA')} V2’nin + ucuna girer, P = 5 V × ${f(m47[1] * 1000, 2, 'mA')} ≈ ${f(5000 * m47[1], 1, 'mW')}. Gerçekte bu bir pil olsaydı şarj olurdu.`,
        'Bir: yalnız R1–R2–R3 ortak ucu bilinmeyen. Göz yöntemi iki denklem ister; bu devrede düğüm yöntemi daha kısadır.',
        'Bozulmaz. Dengede R2’den akım geçmediği için değeri sonucu etkilemez; yalnız denge dışındaki akımın büyüklüğünü değiştirir.',
      ],
      extend: [
        'R3 yerine potansiyometre bağlayıp A2’yi sıfırlayan konumu bul; bilinmeyen bir V2’yi böyle, ondan akım çekmeden ölç (denge yöntemi).',
        'Üçüncü bir göz ekle (R2’den sonra bir direnç ve kaynak) ve 3×3 sistemi çözüp ölç.',
      ],
    },
    uses: [
      'Paralel bağlı iki akünün ya da akü ile alternatörün ortak yükü nasıl paylaştığı göz denklemleriyle hesaplanır.',
      'Potansiyometreli ve köprülü ölçü aletleri, bir koldan akım geçmeyen denge noktasını arar.',
      'Elektrik tesislerinde halka (ring) beslemeli hatlarda kol akımları çevre yöntemiyle bulunur.',
    ],
    extend: [
      'Göz 2’ye bir akım kaynağı koyarsan (süper göz) denklem sayısı nasıl değişir? Yaz ve çöz.',
      'R3’ü 100 Ω’dan 10 kΩ’a dek değiştirip I₂’yi R3’e göre çiz; işaret değiştirdiği noktayı formülle bul.',
      'Aynı devreyi düğüm yöntemiyle çözüp iki sonucun eşitliğini göster.',
    ],
  },

  'l14-superpozisyon': {
    lab: {
      aim: 'R3 = 2,2 kΩ iken her kaynağın R3 akımına katkısını ayrı ayrı ölçmek, akımların toplanabildiğini ama güçlerin toplanamadığını sayıyla göstermek.',
      theory: [
        'Devre doğrusal olduğundan I₃ = I₃′ + I₃″: her terim, öteki kaynak 0 V (kısa devre) iken ölçülen akımdır.',
        'Yalnız V1: I₃′ = V1/(R1 + R2‖R3) · R2/(R2 + R3). R2, kısa devre edilen V2 üzerinden toprağa bağlanır ve R3’e paralel kalır.',
        'Yalnız V2: I₃″ = V2/(R2 + R1‖R3) · R1/(R1 + R3).',
        'Güç P = R3·I² olduğundan (I₃′ + I₃″)² = I₃′² + I₃″² + 2·I₃′·I₃″. Güçler ayrı ayrı toplanırsa sonuç 2·R3·I₃′·I₃″ kadar eksik kalır.',
      ],
      procedure: [
        'R3’ü 2,2 kΩ yap. V1 = 12 V, V2 = 6 V iken ampermetreyi ve R3’ün Özellikler’deki gücünü kaydet.',
        'V2’yi 0 V yap; ampermetreden I₃′ değerini, R3’ün gücünden P₃′ değerini oku.',
        'V1’i 0 V, V2’yi 6 V yap; I₃″ ve P₃″ değerlerini kaydet.',
        'I₃′ + I₃″ toplamını ilk ölçümle, P₃′ + P₃″ toplamını ilk güçle karşılaştır; ikincisinin neden küçük çıktığını yaz.',
        'V2’yi iki katına (12 V) çıkar, V1 = 0 V kalsın: I₃″ iki katına çıkıyor mu? Doğrusallığı böyle denetle.',
        'V2’nin kablolarını ters bağla, iki kaynağı da aç. I₃ bu kez I₃′ − I₃″ olmalı; ölçüp doğrula.',
      ],
      expected: [
        ['Ölçüm', 'Kuram', 'Simülasyon'],
        ['I₃, iki kaynak açık', f((sp1 + sp2) * 1000, 2, 'mA'), '3,49 mA'],
        ['I₃′, yalnız V1', f(sp1 * 1000, 2, 'mA'), '2,79 mA'],
        ['I₃″, yalnız V2', f(sp2 * 1000, 3, 'mA'), '0,698 mA'],
        ['R3 gücü, iki kaynak açık', f(2200 * (sp1 + sp2) ** 2 * 1000, 1, 'mW'), '26,8 mW'],
        ['P₃′ + P₃″ (yanlış toplam)', f(2200 * (sp1 ** 2 + sp2 ** 2) * 1000, 1, 'mW'), '18,2 mW'],
      ],
      errors: [
        'Kaynağı kapatmak için parçası silinir → kol açık devre olur, I₃′ olması gerekenden büyük çıkar → kaynağı silme, gerilimini 0 V yap (kısa devre).',
        'İki ölçüm arasında R3 değiştirilir → toplam tutmaz → katkılar aynı dirençlerle ölçülmelidir; R3’ü bütün deneyde 2,2 kΩ bırak.',
        'Ters bağlı kaynağın katkısı eksi alınmaz → toplam ölçümden büyük çıkar → R3’ten geçiş yönünü her katkıda işaretle.',
      ],
      questions: [
        'R3 gücü neden 18,2 mW değil de 26,8 mW? Aradaki farkı formülle hesapla.',
        'V2 silinseydi (açık devre) yalnız V1 ile I₃′ kaç mA ölçülürdü?',
        'R3 yerine bir LED konsaydı süperpozisyon kullanılabilir miydi?',
        'V1 ve V2 ikisi birden 1,5 katına çıkarsa I₃ ve P₃ kaç katına çıkar?',
      ],
      answers: [
        `Güç akımın karesiyle değişir; çapraz terim 2·R3·I₃′·I₃″ = ${f(2 * 2200 * sp1 * sp2 * 1000, 1, 'mW')} toplamda görünmez.`,
        `R2 kolu akım taşımaz: I = 12/(1 + 2,2) kΩ = ${f(12 / 3.2, 2, 'mA')}. Bu, doğru katkıdan büyüktür; bu yüzden kaynak silinmez, 0 V yapılır.`,
        'Hayır. LED’in akımı gerilimiyle üstel değişir; katkılar toplanınca gerçek akım çıkmaz.',
        'I₃ 1,5 katına, P₃ 1,5² = 2,25 katına çıkar.',
      ],
      extend: [
        'V2 yerine sinyal jeneratörü (sinüs, 1 V tepe) koy; osiloskopta DC katkının üstüne binen AC katkıyı ayrı ayrı ölç.',
        'Üçüncü bir kaynak ekleyip üç katkının toplamını denetle.',
      ],
    },
    uses: [
      'Transistörlü yükselteçlerde DC çalışma noktası ile AC sinyalin ayrı ayrı hesaplanması süperpozisyondur.',
      'Ses karıştırıcıları (mikser) her mikrofonun katkısını direnç ağında toplar.',
      'Köprü ve sensör devrelerinde kaynak geriliminin ve sensörün çıkışa etkisi ayrı ayrı incelenir.',
    ],
    extend: [
      'İki kaynağın farklı frekansta sinüs olduğu durumda ortalama güçlerin neden toplanabildiğini araştır (çapraz terimin ortalaması sıfırdır).',
      'Bağımlı kaynaklı bir devrede süperpozisyon yaparken bağımlı kaynağın neden sıfırlanmadığını bir örnekle göster.',
      'R3’ün gücünü en büyük yapan R3 değerini Thevenin eşdeğeriyle bul ve iki kaynak açıkken dene.',
    ],
  },

  'l14-thevenin': {
    lab: {
      aim: 'R1 = 10 kΩ yapılan ağın a–b uçlarındaki Thevenin eşdeğerini açık devre ve kısa devre ölçümüyle bulmak; R3’ün V_oc’yi değil yalnız R_th’yi değiştirdiğini göstermek.',
      theory: [
        'a–b açıkken R3’ten akım geçmez: V_oc = V·R2/(R1 + R2). R3 bu formülde yoktur.',
        'Kaynak 0 V sayılınca a–b’den içeri bakan direnç R_th = R3 + R1‖R2 olur.',
        'Kısa devre akımı I_sc = V_oc/R_th. İki ölçümün oranı R_th’yi, ağın içini bilmeden verir.',
        'Eşdeğer yalnız a–b uçlarındaki davranışı temsil eder. Ağın içindeki güç kaybı eşdeğerinkinden farklı olabilir: a–b açıkken bile R1 ve R2 akım çeker, Thevenin kaynağı ise hiç güç harcamaz.',
      ],
      procedure: [
        'R1’i 10 kΩ yap, anahtar açık kalsın. Voltmetreden V_oc’yi oku.',
        'Anahtara tıklayıp kapat; ampermetreden I_sc’yi oku.',
        'R_th = V_oc/I_sc oranını hesapla ve R3 + R1‖R2 ile karşılaştır.',
        'R3’ü 10 kΩ yap; iki ölçümü yinele. V_oc aynı kalırken I_sc’nin düştüğünü kaydet.',
        'Anahtarı aç, a–b uçlarına 10 kΩ’luk bir direnç ekle. Yük gerilimini ölç ve V_oc·R_L/(R_th + R_L) ile karşılaştır.',
        'Boş bir köşeye tek kaynak + tek dirençten oluşan eşdeğeri kur, aynı 10 kΩ yükü bağla; iki yük geriliminin eşit olduğunu göster.',
      ],
      expected: [
        ['Ölçüm', 'Kuram', 'Simülasyon'],
        ['V_oc (R1 = 10 kΩ)', f(vth10, 2, 'V'), '6,00 V'],
        ['I_sc (R1 = 10 kΩ)', f((vth10 / rth10) * 1000, 3, 'mA'), '0,833 mA'],
        ['R_th = V_oc / I_sc', f(rth10 / 1000, 2, 'kΩ'), '7,19 kΩ'],
        ['V_oc (R1 = R3 = 10 kΩ)', f(vth10, 2, 'V'), '5,99 V'],
        ['I_sc (R1 = R3 = 10 kΩ)', f((vth10 / 15000) * 1000, 3, 'mA'), '0,400 mA'],
      ],
      errors: [
        'V_oc anahtar kapalıyken okunur → voltmetre 0 V gösterir → önce anahtarı aç, açık devre gerilimini sonra oku.',
        'R_th hesaplanırken R3 unutulur → 5 kΩ bulunur, ölçüm 7,2 kΩ verir → akım kısa devrede R3’ten de geçer, toplamına ekle.',
        'Kısa devre akımını ölçmek için ampermetre R2’ye paralel bağlanır → R3 devreden çıkar, akım 12 V/10 kΩ’a (1,2 mA) çıkar → ampermetre a–b uçları arasında olmalı.',
        'Multimetre direnç kademesinde, kaynak açıkken a–b’ye bağlanır → anlamsız bir direnç okunur → direnç ölçmeden önce kaynağı 0 V yap.',
      ],
      questions: [
        'Bir pilin iç direncini kısa devre yapmadan nasıl ölçersin?',
        'V_oc ölçümü 6,00 V yerine 5,996 V çıkıyor. Neden?',
        'R1 = 10 kΩ iken a–b’ye 7,2 kΩ yük bağlanırsa yük gerilimi ve gücü ne olur?',
        'a–b açıkken 12 V kaynağı kaç mW verir? Thevenin eşdeğeri aynı durumda ne kadar güç harcar?',
      ],
      answers: [
        'Önce boşta gerilimi (V_oc), sonra bilinen bir R_L yükü altındaki gerilimi (V_L) ölç: R_th = R_L·(V_oc − V_L)/V_L.',
        'Voltmetrenin sonlu iç direnci (yaklaşık 10 MΩ) a–b’ye bağlı küçük bir yüktür; 7,2 kΩ/10 MΩ ≈ %0,07 düşüm yapar.',
        `R_L = R_th olduğundan gerilim yarıya iner: ${f(vth10 / 2, 2, 'V')}; güç ${f((vth10 / 2) ** 2 / 7.2, 2, 'mW')}, bu ağdan alınabilecek en büyük güçtür.`,
        `12²/(10 + 10) kΩ = ${f(144 / 20, 1, 'mW')} R1 ve R2’de harcanır. Eşdeğerde açık devrede akım yoktur, güç 0’dır: eşdeğerlik yalnız uçlar içindir.`,
      ],
      extend: [
        'Ağı bir pil (gerçekçi model) ile değiştir; iki farklı yükle iç direncini bul.',
        'a–b’ye 1 kΩ, 4,7 kΩ, 22 kΩ yükler takıp V_L–I_L doğrusunu çiz; eğiminden R_th’yi oku.',
      ],
    },
    uses: [
      'Pil ve akülerin sağlık testinde boşta ve yük altındaki gerilimden iç direnç hesaplanır.',
      'Sensör çıkışının hangi girişe bağlanabileceği, kaynağın çıkış direnciyle giriş direncini karşılaştırarak belirlenir.',
      'Dağıtım panolarında kısa devre akımı, şebekenin o noktadaki Thevenin eşdeğerinden bulunur.',
    ],
    extend: [
      'Aynı ağın Norton eşdeğerini yaz ve kaynak dönüşümüyle Thevenin’e çevir.',
      'Bağımlı kaynak içeren bir ağda R_th’yi deneme kaynağıyla (test source) bulma yöntemini uygula.',
      'R3 yerine bir potansiyometre koyarak çıkış direnci ayarlanabilen bir kaynak yap ve verimini incele.',
    ],
  },

  'l14-maxguc': {
    lab: {
      aim: '10 V’luk, iç direnci 1 kΩ olan kaynağa 470 Ω ve 2,2 kΩ yük bağlayıp aynı gücün iki ayrı verimle alınabildiğini ölçmek; uydurma koşulunun iki yanını karşılaştırmak.',
      theory: [
        'Yük gücü P_L = V_th²·R_L/(R_th + R_L)². R_L = 0’da gerilim, R_L = ∞’da akım sıfır olduğundan iki uçta da güç sıfırdır; arada bir tepe vardır.',
        'Eğri R_th’ye göre logaritmik ölçekte simetriktir: R_L ile R_th²/R_L aynı gücü alır. 470 Ω’un eşi 1000²/470 ≈ 2,1 kΩ’dur.',
        'Verim η = R_L/(R_th + R_L) ise simetrik değildir; R_L büyüdükçe sürekli artar.',
        'Türev dP_L/dR_L = 0 yalnız R_L değiştirilebildiğinde uydurma koşulunu verir. Değişen R_th olsaydı en çok güç R_th = 0’da alınırdı.',
      ],
      procedure: [
        'R_L’yi 470 Ω yap; voltmetre ve ampermetreyi okuyup P_L = V·I’yı hesapla.',
        'Kaynağa tıklayıp verdiği gücü oku; η = P_L/P_kaynak oranını bul ve R_L/(R_th + R_L) ile karşılaştır.',
        'R_L’yi 2,2 kΩ yap ve aynı iki değeri yeniden hesapla. Güç neredeyse aynı, verim iki katından fazla.',
        'R_L için 100 Ω, 680 Ω, 1,5 kΩ, 4,7 kΩ değerlerini de dene; P_L ve η’yı bir tabloya yaz.',
        'R_L eksenini logaritmik alarak P_L ve η eğrilerini aynı kâğıda çiz.',
        'R_th’yi 500 Ω yap ve R_L = 470 Ω’daki gücün kaç katına çıktığını ölç.',
      ],
      expected: [
        ['Ölçüm', 'Kuram', 'Simülasyon'],
        ['P_L (R_L = 470 Ω)', f(pL(470) * 1000, 1, 'mW'), '21,7 mW'],
        ['Verim (R_L = 470 Ω)', pct(100 * (470 / 1470)), '%32,0'],
        ['P_L (R_L = 2,2 kΩ)', f(pL(2200) * 1000, 1, 'mW'), '21,5 mW'],
        ['Verim (R_L = 2,2 kΩ)', pct(100 * (2.2 / 3.2)), '%68,7'],
      ],
      errors: [
        'Güç V²/R_L ile hesaplanırken V olarak kaynağın 10 V’u alınır → 470 Ω’da 200 mW’ı aşan bir değer çıkar → V, yük üzerindeki gerilimdir; voltmetreyi R_L’nin uçlarına bağla.',
        'R_L çok küçük (ör. 10 Ω) seçilir → R_th üzerinde yaklaşık 100 mW ısı çıkar, yükte neredeyse güç kalmaz → parçanın güç sınırını (1 W) ve kaybın nerede olduğunu düşün.',
        'Verim, en büyük yük gücüne bölünerek hesaplanır → %100’e yakın, yanıltıcı bir sayı bulunur → verim, yük gücünün aynı andaki kaynak gücüne oranıdır.',
      ],
      questions: [
        '470 Ω ile 2,2 kΩ neredeyse aynı gücü alıyor. Pil ile çalışan bir aygıtta hangisini seçersin?',
        'Kaynağın R_L = 470 Ω’da verdiği toplam güç kaç mW? Isı nerede çıkar?',
        'Şehir şebekesi neden güç uydurmasıyla çalıştırılmaz?',
        'R_L = 680 Ω’un aldığı gücü alan öteki direnç kaç Ω’dur?',
        'V_th iki katına çıkarsa R_L = 470 Ω’daki güç kaç katına çıkar?',
      ],
      answers: [
        '2,2 kΩ’u: aynı güç için kaynaktan daha az akım çeker (3,1 mA’e karşı 6,8 mA) ve verim iki kattan yüksektir.',
        `10 V × ${f(10000 / 1470, 2, 'mA')} = ${f(100 / 1.47, 1, 'mW')}; bunun ${f(100 / 1.47 - pL(470) * 1000, 1, 'mW')} kadarı R_th’de ısıya döner.`,
        'Uydurmada üretilen gücün yarısı üreteçte ve hatlarda ısı olurdu. Şebekede hedef yüksek verimdir: yük direnci hat direncinden çok büyük tutulur.',
        `R_th²/R_L = 1000²/680 ≈ ${f(1e6 / 680, 0, 'Ω')}.`,
        'Dört katına: güç gerilimin karesiyle artar.',
      ],
      extend: [
        'R_L yerine 10 kΩ potansiyometre bağlayıp güç eğrisini sürekli tara.',
        'Sinyal jeneratörünün 50 Ω çıkışına 10 Ω, 50 Ω ve 220 Ω yük bağlayıp en çok gücü hangisinin aldığını osiloskopla bul.',
        'Güneş paneli parçasının en çok güç verdiği yük direncini aynı yöntemle ara.',
      ],
    },
    uses: [
      'Anten ile verici, hoparlör ile lambalı yükselteç arasında empedans uydurma.',
      'Güneş panellerinde MPPT denetleyicileri, panelin en çok güç verdiği çalışma noktasını sürekli arar.',
      'Titreşim ve ısı farkından enerji toplayan küçük üreteçlerde yük, üretecin iç direncine göre seçilir.',
    ],
    extend: [
      'Güç tepesinin %90’ının alındığı R_L aralığını hesapla ve ölçümle doğrula.',
      'AC’de uydurma koşulunun neden Z_L = Z_th* (eşlenik) olduğunu, reaktansların birbirini götürmesiyle açıkla.',
      'Transformatörle uydurma: 8 Ω hoparlörü 1 kΩ’luk kaynağa uydurmak için gereken sarım oranını bul.',
    ],
  },
};

// ---------------------------------------------------------------- seviye 15
const tauRC = (2200 + GEN_R) * 4.7e-6;
const rl = (R) => {
  const Rt = R + GEN_R + 1;
  const tau = 10 / Rt;
  return { tau, I: 10 / Rt, pp: ((10 * R) / Rt) * Math.tanh(0.1 / (2 * tau)) };
};
const c10 = rlc(151, 10, 10e-6);
const z470 = rlc(521, 10, 22e-6);
const s470 = rlcStep(521, 10, 22e-6);
const s2k2 = rlcStep(2251, 10, 22e-6);
const lp1k = rlc(1001, 1, 10e-6);
const lp1kStep = rlcStep(1001, 1, 10e-6);
const lp330 = rlc(331, 1, 10e-6);

const L15 = {
  'l15-rc': {
    lab: {
      aim: 'R = 2,2 kΩ yapılan RC devresinde yarı değere varış, %63’e varış ve %10–%90 yükselme sürelerini osiloskoptan okumak; giriş hızlanınca kondansatörün neden tam dolamadığını sayıyla göstermek.',
      theory: [
        'Kare dalganın yükselen kenarından sonra v_C(t) = V·(1 − e^(−t/τ)), τ = (R + 50 Ω)·C. 50 Ω, sinyal jeneratörünün çıkış direncidir.',
        'Belirli bir y düzeyine varış süresi t = −τ·ln(1 − y/V) ile bulunur: yarı değer için 0,693·τ, %63,2 için τ.',
        '%10’dan %90’a yükselme süresi t_r = τ·ln 9 ≈ 2,2·τ. Bu süre osiloskopta uç noktaları aramadan ölçülebildiği için tercih edilir.',
        'Yarım periyot 5τ’dan kısaysa kondansatör tam dolmaz. Kararlı durumda tepe-tepe değer V·tanh(T/(4τ)) olur; dalga, ortalaması 2,5 V olan üçgene yaklaşır.',
      ],
      design: [
        ['Büyüklük', 'Değer', 'Nasıl seçildi'],
        ['τ (R = 2,2 kΩ)', f(tauRC * 1000, 1, 'ms'), '2250 Ω × 4,7 µF'],
        ['Yarım periyot (4 Hz)', '125 ms', `${f(0.125 / tauRC, 0)}τ: tam dolup boşalmaya fazlasıyla yeter`],
        ['Yarım periyot (20 Hz)', '25 ms', `${f(0.025 / tauRC, 1)}τ: tam dolmaya yetmez`],
      ],
      procedure: [
        'R’yi 2,2 kΩ yap. Osiloskopta zaman/bölme değerini 10 ms seç ve simülasyonu çalıştır.',
        'CH1’in yükseldiği anı sıfır say. CH2’nin 2,5 V’a ve 3,16 V’a ulaştığı süreleri ızgaradan oku.',
        'CH2’nin 0,5 V ve 4,5 V’u geçtiği anları okuyup farkını al: yükselme süresi t_r. t_r/2,2 ile τ’yu bir kez daha bul.',
        'Sinyal jeneratörünün frekansını 20 Hz yap. Osiloskop panelindeki CH2 Vpp değerini kaydet.',
        '40 Hz ve 80 Hz’de Vpp’yi yeniden oku; frekans iki katına çıkınca Vpp’nin de yaklaşık yarıya indiği bölgeyi bul.',
        'Duraklat düğmesiyle ekranı dondurup dalganın üst ve alt sınırını oku; ikisinin 2,5 V’a göre simetrik olduğunu göster.',
      ],
      expected: [
        ['Ölçüm', 'Kuram', 'Simülasyon'],
        ['Yarı değere varış, 2,5 V (R = 2,2 kΩ)', f(tauRC * Math.LN2 * 1000, 2, 'ms'), '7,35 ms'],
        ['%63’e varış süresi, 3,16 V (R = 2,2 kΩ)', f(tauRC * 1000, 1, 'ms'), '10,6 ms'],
        ['%10–%90 yükselme süresi (R = 2,2 kΩ)', f(tauRC * Math.log(9) * 1000, 1, 'ms'), '23,4 ms'],
        ['CH2 tepe-tepe (R = 2,2 kΩ, 20 Hz)', f(5 * Math.tanh(0.025 / (2 * tauRC)), 2, 'V'), '4,11 V'],
      ],
      errors: [
        'Jeneratörün 50 Ω çıkış direnci hesaba katılmaz → τ yüzde birkaç kısa bulunur, ölçüm hep biraz uzun çıkar → R’ye 50 Ω ekle.',
        'Süre CH1’in düşen kenarından ölçülür → CH2 azalırken 3,16 V aranır, τ yerine 0,46τ dolayında bir süre bulunur → yükselen kenarı seç ya da boşalmada %37 düzeyini (1,84 V) ara.',
        'CH2 direncin jeneratör tarafına bağlanır → iki kanal aynı kare dalgayı gösterir → CH2 kondansatörün + ucuna, GND ortak toprağa gitmeli.',
        'Frekans değiştirildikten hemen sonra okunur → Vpp ilk periyotlarda kayar → dalga ekranda yerine oturana kadar birkaç τ bekle.',
      ],
      questions: [
        'Yükselen kenardan 30 ms sonra v_C kaç volttur (R = 2,2 kΩ)?',
        '20 Hz’de dalganın üst ve alt sınırı kaç volttur?',
        'Kondansatör akımı en çok kaç mA olur, ne zaman?',
        'Yükselme süresini yarıya indirmek için iki yol öner.',
        'Aynı devre 20 Hz sinüs için alçak geçiren süzgeç gibi davranır. Kesim frekansı τ’dan nasıl bulunur?',
      ],
      answers: [
        `v_C = 5·(1 − e^(−30/${f(tauRC * 1000, 1)})) = ${f(5 * (1 - Math.exp(-0.03 / tauRC)), 2, 'V')}.`,
        `Vpp = ${f(5 * Math.tanh(0.025 / (2 * tauRC)), 2, 'V')} ve ortalama 2,5 V olduğundan ${f(2.5 + 2.5 * Math.tanh(0.025 / (2 * tauRC)), 2, 'V')} ile ${f(2.5 - 2.5 * Math.tanh(0.025 / (2 * tauRC)), 2, 'V')} arasında.`,
        `Kenar anında, bütün gerilim dirençteyken: 5 V/2250 Ω = ${f(5000 / 2250, 2, 'mA')}. Sonra aynı τ ile söner.`,
        'R’yi (kaynak direnciyle birlikte) ya da C’yi yarıya indir; ikisi de τ’yu yarıya indirir. R küçülünce akım tepesi büyür, C küçülünce büyümez.',
        `f_c = 1/(2πτ) = ${f(1 / (2 * Math.PI * tauRC), 1, 'Hz')}. t_r ile çarpımı hep 0,35’tir: t_r·f_c ≈ 0,35.`,
      ],
      extend: [
        'Kondansatöre paralel 2,2 kΩ’luk bir direnç ekle; τ’nun R‖R_yük ile kısaldığını ve son değerin yarıya indiğini ölç.',
        'Direncin yerini kondansatörle değiştir (yüksek geçiren devre) ve CH2’de iğne biçimli darbeleri incele.',
        'Devreyi bir NE555’in zamanlama devresi gibi kullan: 1/3 ve 2/3 besleme düzeyleri arasındaki süreyi ölçüp 0,693·τ ile karşılaştır.',
      ],
    },
    uses: [
      'Mikrodenetleyicilerin reset pinindeki RC devresi, besleme oturana dek kartı reset’te tutar.',
      'Buton sıçramasını bastıran RC süzgeç, eşiğe varış süresine göre boyutlandırılır.',
      'Sayısal hatlarda kablo ve giriş kapasitesi yükselme süresini, o da en yüksek veri hızını belirler (ör. I²C’nin çekme dirençleri).',
    ],
    extend: [
      'Kararlı durumdaki Vpp = V·tanh(T/(4τ)) formülünü, bir yarım periyodun başlangıç ve bitiş değerlerini eşitleyerek türet.',
      'İki RC katını arka arkaya bağla; cevabın neden tek bir üstel olmadığını ve ikinci katın birinciyi yüklediğini göster.',
      'Aynı ölçümü t_r·f_c ≈ 0,35 bağıntısını kullanarak Bode taramasıyla karşılaştır.',
    ],
  },

  'l15-rl': {
    lab: {
      aim: '10 H’lik bobinle, R = 2,2 kΩ ve R = 220 Ω için akımın yükselişini ölçmek; direnç büyüyünce akımın küçüldüğünü ama son değere daha çabuk vardığını göstermek.',
      theory: [
        'i(t) = I∞·(1 − e^(−t/τ)), τ = L/R_top. R_top; R, jeneratörün 50 Ω’u ve sargının 1 Ω’unun toplamıdır.',
        'CH2, R üzerindeki gerilimi gösterir: v_R = R·i. Biçimi akımın biçimiyle aynıdır; akımı bulmak için R’ye bölünür.',
        'R_top büyürse I∞ ve τ aynı oranda küçülür. Bu yüzden t = 0’daki eğim di/dt = V/L iki durumda da aynıdır.',
        'Yarım periyot (100 ms) 5τ’dan kısaysa akım son değere ulaşamaz; kararlı durumda tepe-tepe akım I∞·tanh(T/(4τ)) olur.',
      ],
      procedure: [
        'R’yi 2,2 kΩ yap, zaman/bölmeyi 5 ms seç. CH2’nin Vpp değerini oku.',
        'Vpp’nin %63’üne varış süresini CH1’in yükselen kenarından başlayarak ölç: τ.',
        'R’yi 220 Ω yap, zaman/bölmeyi yeniden 20 ms seç; üç dört periyot bekleyip Vpp’yi oku ve 220 Ω’a bölerek akım salınımını bul.',
        'İki durumda da kenardan sonraki ilk 1 ms’deki eğimi çiz; amper/saniye cinsinden karşılaştır (V/L = 1 A/s beklenir).',
        '220 Ω’da frekansı 2 Hz’e düşür; Vpp’nin 10·220/271 değerine yaklaştığını göster.',
        'CH2’yi bobinin öbür ucuna, L’nin üstüne taşımadan önce hangi biçimi göreceğini tahmin et; sonra dene.',
      ],
      expected: [
        ['Ölçüm', 'Kuram', 'Simülasyon'],
        ['CH2’nin %63’e varış süresi (R = 2,2 kΩ)', f(rl(2200).tau * 1000, 2, 'ms'), '4,48 ms'],
        ['CH2 tepe-tepe (R = 2,2 kΩ)', f(rl(2200).pp, 2, 'V'), '9,77 V'],
        ['CH2 tepe-tepe (R = 220 Ω)', f(rl(220).pp, 2, 'V'), '7,10 V'],
        ['Akım tepe-tepe (R = 220 Ω)', f((rl(220).pp / 220) * 1000, 1, 'mA'), '32,3 mA'],
      ],
      errors: [
        'τ = L·R alınır → R büyüyünce sürenin uzaması beklenir, ekranda kısalır → RL’de τ = L/R; enerji depolayan eleman bobindir.',
        'Akım, Vpp bobin gerilimine bakılarak hesaplanır → sıfıra inen bir eğriden akım bulunur → CH2’nin direncin üst ucunda olduğunu denetle.',
        '220 Ω’da ilk periyotta okunur → akım henüz kararlı değildir, Vpp büyük görünür → birkaç τ (en az 0,2 s) bekle.',
        'Bobin endüktansı mH yerine H sanılıp 10 yazılır → τ bin kat kısalır, CH2 kare dalgaya döner → Özellikler’de 10 H için 10000 mH yaz.',
      ],
      questions: [
        '220 Ω’da son değer 36,9 mA olabilecekken neden yalnız 32 mA’lik salınım görülüyor?',
        'Akımın başlangıç eğimi iki dirençte neden aynı?',
        'R = 2,2 kΩ’da, akım son değerindeyken bobinde ne kadar enerji vardır?',
        'Bobinin sargı direnci 1 Ω yerine 200 Ω olsaydı 2,2 kΩ’daki τ ne olurdu?',
        'Jeneratör yerine bir anahtar konup kapalıyken açılsaydı ne görülürdü?',
      ],
      answers: [
        `τ = ${f(rl(220).tau * 1000, 1, 'ms')} iken yarım periyot yalnız ${f(0.1 / rl(220).tau, 1)}τ’dur. Akım tepeye varmadan kaynak sıfıra iner; I∞·tanh(${f(0.1 / rl(220).tau / 2, 2)}) kalır.`,
        't = 0’da akım sıfır olduğundan dirençte gerilim düşmez; bütün 10 V bobindedir ve di/dt = V/L = 1 A/s olur.',
        `½·L·I² = 0,5·10·(${f(rl(2200).I * 1000, 2, 'mA')})² ≈ ${f(5 * rl(2200).I ** 2 * 1e6, 0, 'µJ')}.`,
        `10 H/(2200 + 50 + 200) Ω = ${f(10000 / 2450, 2, 'ms')}: sargı direnci devreye seri olduğundan τ kısalır.`,
        'Akım aniden kesilmek istenir; bobin akımı sürdürmek için yüksek gerilim üretir, gerçekte anahtarda ark olur. Serbest geçiş diyotu bu yüzden gerekir.',
      ],
      extend: [
        'Bobine ters paralel 1N4007 ve seriye bir anahtar ekleyip kesilme anını osiloskopla incele.',
        'Demir çekirdekli gerçek bir röle bobini parçasıyla akımın yükselişini ölç ve L’sini τ’dan kestir.',
      ],
    },
    uses: [
      'Röle, kontaktör ve selenoid sürücülerinde akımın oturma süresi çekme gecikmesini belirler.',
      'Yakıt enjektörleri ve adım motoru sürücüleri akımı çabuk yükseltmek için yüksek gerilimle başlar, sonra akımı sınırlar.',
      'Anahtarlamalı güç kaynaklarında bobin akımının eğimi V/L ile hesaplanır.',
    ],
    extend: [
      'Aynı akımı 5 kat yüksek kaynak gerilimi ve 5 kat büyük dirençle elde et; oturma süresinin beşte bire indiğini göster (adım motorlarında kullanılan L/R yöntemi).',
      'Serbest geçiş diyotuna seri bir Zener ya da direnç eklenince akımın neden daha çabuk söndüğünü araştır.',
      'RC ve RL devrelerinin denklemlerini yan yana yazıp hangi büyüklüklerin karşılıklı olduğunu (v–i, C–L, R–1/R) göster.',
    ],
  },

  'l15-rlc': {
    lab: {
      aim: 'C = 10 µF yapılan seri RLC devresinde ilk iki tepenin yüksekliğini ve periyodunu ölçerek ω₀ ile ζ’yı deneysel olarak bulmak.',
      theory: [
        'Seri RLC’nin denklemi v″ + 2α·v′ + ω₀²·v = ω₀²·V’dir; α = R_top/(2L), ω₀ = 1/√(LC), ζ = α/ω₀.',
        'ζ < 1 ise cevap 5 V çevresinde ω_d = ω₀·√(1 − ζ²) ile salınır. İlk tepe t_p = π/ω_d anında, 5·(1 + M_p) yüksekliğindedir.',
        'Her yarım periyotta aşma M_p katına iner: ikinci tepe 5·(1 + M_p³) olur. Ardışık iki tepenin aşma oranından ζ hesaplanabilir (logaritmik azalım).',
        'α yalnız R ve L’ye bağlıdır; C değişince zarfın sönme hızı aynı kalır, salınımın frekansı değişir.',
        'Kare dalganın yarım periyodu, salınım sönecek kadar uzun olmalı: 4/α ≈ 0,5 s. Bu yüzden jeneratör 0,5 Hz’e alınır.',
      ],
      design: [
        ['Büyüklük', 'Değer', 'Nasıl seçildi'],
        ['ω₀ (C = 10 µF)', f(c10.w0, 0, 'rad/s'), '1/√(10 H · 10 µF)'],
        ['ζ', f(c10.zeta, 4), 'R_top = 100 + 50 + 1 Ω'],
        ['M_p', pct(c10.Mp * 100), 'e^(−πζ/√(1 − ζ²))'],
        ['Kare dalga', '0,5 Hz', 'yarım periyot 1 s, zarf %0,1’in altına iner'],
      ],
      procedure: [
        'C’yi 10 µF, jeneratör frekansını 0,5 Hz, zaman/bölmeyi 20 ms yap ve simülasyonu çalıştır.',
        'CH1 yükseldikten hemen sonra Duraklat’a bas; CH2’nin ilk tepe gerilimini ve kenardan tepeye geçen süreyi oku.',
        'İkinci tepenin gerilimini ve iki tepe arasındaki süreyi (sönümlü periyot) kaydet.',
        'Aşmaları (tepe − 5 V) hesapla. δ = ln(1. aşma/2. aşma) ve ζ = δ/√(4π² + δ²) ile sönüm oranını bul.',
        'Periyottan ω_d’yi, oradan ω₀ = ω_d/√(1 − ζ²) değerini çıkar; 1/√(LC) ile karşılaştır.',
        'R’yi 220 Ω yapıp ölçümü yinele: periyot neredeyse aynı kalırken aşmaların azaldığını göster.',
      ],
      expected: [
        ['Ölçüm', 'Kuram', 'Simülasyon'],
        ['İlk tepe gerilimi (C = 10 µF)', f(5 * (1 + c10.Mp), 2, 'V'), '8,93 V'],
        ['İlk tepeye varış süresi (C = 10 µF)', f((Math.PI / c10.wd) * 1000, 1, 'ms'), '31,5 ms'],
        ['İkinci tepe gerilimi (C = 10 µF)', f(5 * (1 + c10.Mp ** 3), 2, 'V'), '7,43 V'],
        ['Salınım periyodu (C = 10 µF)', f((2 * Math.PI) / c10.wd * 1000, 1, 'ms'), '63,0 ms'],
      ],
      errors: [
        'Jeneratör 1 Hz’den hızlı bırakılır → bir önceki kenarın salınımı sönmeden yenisi başlar, tepeler periyottan periyoda değişir → frekansı 0,5 Hz’e indir.',
        'Tepe değeri aşma sanılır → M_p = 8,93/5 bulunur, %100’ü aşar → aşma, tepe ile son değer arasındaki farktır.',
        'Elektrolitik kondansatör kullanılır → düşen kenardan sonra gerilim eksiye geçer, parça ters gerilim uyarısı verir → film kondansatör kullan.',
        'R_top yerine yalnız 100 Ω alınır → ζ üçte bir küçük çıkar, ölçülen tepe hesaptan alçak kalır → 50 Ω ve sargı direncini ekle.',
      ],
      questions: [
        'Ölçülen iki tepeden ζ kaç çıkar? Hesapla karşılaştır.',
        'Üçüncü tepenin gerilimi kaç volt olmalı?',
        'Kondansatör gerilimi kaynağın 5 V’unu nasıl aşabiliyor?',
        'R değişmeden C büyütülürse ζ artar ama zarf aynı hızda söner. Çelişki var mı?',
        'İlk tepede devre akımı kaç amperdir?',
      ],
      answers: [
        `δ = ln(3,93/2,43) = ${f(Math.log(3.93 / 2.43), 3)}; ζ = δ/√(4π² + δ²) = ${f(Math.log(3.93 / 2.43) / Math.hypot(2 * Math.PI, Math.log(3.93 / 2.43)), 3)}. Hesap ${f(c10.zeta, 3)} verir; fark, tepe noktasının 0,5 ms’lik örnekler arasına düşmesindendir.`,
        `5·(1 + M_p⁵) = ${f(5 * (1 + c10.Mp ** 5), 2, 'V')}.`,
        'Gerilim 5 V’a vardığında bobin akımı en büyük değerine yakındır ve hemen kesilemez; bobindeki enerji kondansatörü doldurmayı sürdürür.',
        'Yok. Zarf e^(−αt) ile söner ve α = R/(2L) C’ye bağlı değildir; ζ = α/ω₀ ise ω₀ küçüldüğü için büyür: aynı sürede daha az salınım sığar.',
        'Sıfır: tepe noktasında dv_C/dt = 0’dır ve i = C·dv_C/dt.',
      ],
      extend: [
        'R’yi 50 Ω adımlarla artırıp ζ–M_p eğrisini ölçümle çiz.',
        'CH2’yi bobinin uçlarına taşı; bobin geriliminin kenar anında 5 V’a sıçradığını göster.',
        'Kare dalga yerine sinüs verip ω₀ çevresinde genliğin nasıl büyüdüğünü Bode taramasıyla izle.',
      ],
    },
    uses: [
      'Araç süspansiyonu ve bina salınımı aynı ikinci derece denklemle incelenir: kütle L’ye, yay 1/C’ye, amortisör R’ye karşılık gelir.',
      'Anahtarlamalı güç devrelerinde kenarlardaki çınlama (ringing), kaçak endüktans ve kapasitenin yaptığı RLC’dir.',
      'Metal dedektörü ve RFID okuyucuları bobin–kondansatör salınımının sönme hızını ölçer.',
    ],
    extend: [
      'Paralel RLC devresinin denklemini türet; ζ = (1/(2R))·√(L/C) olduğunu ve R’nin etkisinin ters döndüğünü göster.',
      'Enerji hesabı yap: ilk çeyrek periyotta dirençte ısıya giden enerjinin payını bul.',
      'Ölçülen tepe dizisine doğru uydurarak (ln aşma – tepe numarası) ζ’yı üç noktadan kestir.',
    ],
  },

  'l15-sonum': {
    lab: {
      aim: 'R’yi 470 Ω ve 2,2 kΩ yaparak az ve aşırı sönümlü cevabı aynı eksende karşılaştırmak: aşma yüksekliği ile varış süresi arasındaki ödünleşimi ölçmek.',
      theory: [
        'R_top = R + 51 Ω. ζ = (R_top/2)·√(C/L) doğrudan dirençle orantılıdır; ω₀ dirençten etkilenmez.',
        'ζ < 1: cevap hızlıdır, 5 V’u M_p kadar aşar. Kare dalgada aşma hem üstte hem altta olur; tepe-tepe 5·(1 + 2·M_p).',
        'ζ > 1: iki gerçek kök vardır, s₁,₂ = −α ± √(α² − ω₀²). Aşma yoktur; süreyi sıfıra yakın olan yavaş kök belirler.',
        'ζ çok büyükse yavaş kök yaklaşık −1/(R_top·C) olur: devre bobinsiz bir RC gibi davranır.',
        'Osiloskop penceresi (10 bölme) kare dalganın tam periyodunu kapsamalı. 1 Hz’de zaman/bölme 100 ms seçilmezse alt aşma ekrana girmez ve Vpp eksik okunur.',
      ],
      procedure: [
        'Zaman/bölmeyi 100 ms yap. R’yi 470 Ω’a ayarla; CH2’nin Vpp ve Vmaks değerlerini osiloskop panelinden oku.',
        'CH1 yükseldikten sonra CH2’nin 2,5 V’u geçtiği süreyi ölç.',
        'R’yi 2,2 kΩ yap; Vpp’nin 5 V’a indiğini doğrula ve CH2’nin 3,16 V’a varış süresini ölç.',
        'R = 680 Ω ve 3,3 kΩ için de Vmaks ile varış süresini kaydet; dört değeri aynı grafikte topla.',
        'Her değer için ζ’yı hesapla ve Vmaks = 5 V olmaya başladığı bölgeyi işaretle.',
        'R = 2,2 kΩ’da bobini kısa bir kabloyla köprüle. Cevap neredeyse aynı kalıyorsa devre artık RC gibi davranıyor demektir; farkı yaz.',
      ],
      expected: [
        ['Ölçüm', 'Kuram', 'Simülasyon'],
        ['CH2 Vmaks (R = 470 Ω)', f(5 * (1 + z470.Mp), 2, 'V'), '6,34 V'],
        ['CH2 tepe-tepe (R = 470 Ω)', f(5 * (1 + 2 * z470.Mp), 2, 'V'), '7,68 V'],
        ['2,5 V’a varış süresi (R = 470 Ω)', f(solve(s470, 0.5, 0, 0.03) * 1000, 1, 'ms'), '18,2 ms'],
        ['CH2 tepe-tepe (R = 2,2 kΩ)', f(5, 2, 'V'), '4,99 V'],
        ['3,16 V’a varış süresi (R = 2,2 kΩ)', f(solve(s2k2, 0.632, 0, 0.5) * 1000, 1, 'ms'), '49,9 ms'],
      ],
      errors: [
        'Zaman/bölme 50 ms’de bırakılır → Vpp 7,68 V yerine 7,4 V dolayında ve oynak okunur → 1 Hz için 100 ms/bölme seç.',
        'R’yi büyütmek cevabı hızlandırır sanılır → R = 3,3 kΩ’da CH2, 2,2 kΩ’dakinden de geç oturur → ζ > 1’den sonra direnç yalnız yavaşlatır.',
        'ζ hesabında 51 Ω unutulur → 470 Ω’da ζ yüzde on küçük çıkar → jeneratör ve sargı direncini ekle.',
      ],
      questions: [
        'R = 470 Ω için ζ kaçtır ve ilk tepe kaçıncı ms’de oluşur?',
        'R = 2,2 kΩ’da iki kökün zaman sabitleri kaç ms’dir? Hangisi baskın?',
        'Asansör kabini gibi aşmanın istenmediği bir sistemde neden yine de ζ = 3 seçilmez?',
        '%5 bandına oturma süresi R = 470 Ω’da mı, 2,2 kΩ’da mı kısadır?',
      ],
      answers: [
        `ζ = (521/2)·√(22 µF/10 H) = ${f(z470.zeta, 3)}; t_p = π/ω_d = ${f((Math.PI / z470.wd) * 1000, 1, 'ms')}.`,
        (() => {
          const { alpha: a, w0 } = rlc(2251, 10, 22e-6);
          const q = Math.sqrt(a * a - w0 * w0);
          return `α = ${f(a, 1)}, √(α² − ω₀²) = ${f(q, 1)}: kökler −${f(a - q, 1)} ve −${f(a + q, 0)} 1/s, zaman sabitleri ${f(1000 / (a - q), 1, 'ms')} ve ${f(1000 / (a + q), 1, 'ms')}. Yavaş olan baskındır.`;
        })(),
        'Aşmayı önlemek için ζ = 1 yeter. ζ büyüdükçe cevap boş yere yavaşlar; kapı ya da kabin hedefe geç varır.',
        (() => {
          const last = (g) => {
            for (let t = 0.5; t > 0; t -= 1e-4) if (Math.abs(g(t) - 1) > 0.05) return t;
            return 0;
          };
          return `470 Ω’da: aşmaya karşın ${f(last(s470) * 1000, 0, 'ms')} sonra banda girer, 2,2 kΩ’da bu ${f(last(s2k2) * 1000, 0, 'ms')} sürer.`;
        })(),
      ],
      extend: [
        'R yerine 2,2 kΩ’a kadar ayarlanabilen bir potansiyometre koy; aşmanın kaybolduğu konumu gözle bul ve hesapla karşılaştır.',
        'C’yi 47 µF yapıp aynı dirençlerde ζ’nın √C ile arttığını göster.',
      ],
    },
    uses: [
      'Kapı kapatıcı ve amortisörlerde sönüm, kapı çarpmadan ama en kısa sürede kapansın diye ayarlanır.',
      'Analog göstergeli ölçü aletlerinin ibresi, salınmadan yerine otursun diye kritik sönüme yakın yapılır.',
      'Güç anahtarlarına eklenen RC söndürücüler (snubber), kaçak endüktans çınlamasını bastıracak dirençle seçilir.',
    ],
    extend: [
      'ζ = 0,7 için gereken R’yi bul; %5 bandına oturma süresini ζ = 1 ile karşılaştır.',
      'ζ’yı 0,1’den 5’e değiştirip oturma süresini hesaplayan bir tablo yap; en küçük değerin nerede olduğunu bul.',
      'Aşırı sönümlü cevabın iki üstelini ayrı ayrı çiz; hızlı olanın yalnız başlangıcı etkilediğini göster.',
    ],
  },

  'l15-laplace': {
    lab: {
      aim: 'R = 1 kΩ ve R = 330 Ω için kutupları hesaplayıp anahtar kapanınca v_C’nin biçimini önceden söylemek; osiloskopla süre ve tepe değerini ölçerek doğrulamak.',
      safety: ['C elektrolitiktir: + ucu bobin tarafında, − ucu kaynağın − ucunda kalmalı. Ters bağlanırsa gerçek devrede ısınır, gaz çıkarır ve patlayabilir.'],
      theory: [
        'Sıfır başlangıçla V_C(s) = (10/s)·ω₀²/(s² + 2α·s + ω₀²). Paydanın kökleri devrenin kutuplarıdır.',
        'ω₀ = 1/√(LC) = 316 rad/s dirençten bağımsızdır. Kutuplar R büyüdükçe gerçek eksene yaklaşır, birleşir, sonra biri sıfıra doğru, öteki −∞’a doğru gider.',
        'Kutuplar gerçekse cevap iki üstelin toplamıdır ve aşma yapmaz. Kutuplar −α ± jω_d ise cevap ω_d ile salınır, ilk tepe π/ω_d anındadır.',
        'Son değer teoremi R’den bağımsız olarak aynı değeri verir; R yalnız oraya nasıl varıldığını belirler.',
      ],
      design: [
        ['Büyüklük', 'Değer', 'Nasıl seçildi'],
        ['Kutuplar (R = 1 kΩ)', `−${f(lp1k.alpha - Math.sqrt(lp1k.alpha ** 2 - lp1k.w0 ** 2), 0)} ve −${f(lp1k.alpha + Math.sqrt(lp1k.alpha ** 2 - lp1k.w0 ** 2), 0)} 1/s`, `ζ = ${f(lp1k.zeta, 2)}`],
        ['Kutuplar (R = 330 Ω)', `−${f(lp330.alpha, 0)} ± j${f(lp330.wd, 0)} 1/s`, `ζ = ${f(lp330.zeta, 2)}`],
        ['Aşma (R = 330 Ω)', pct(lp330.Mp * 100), 'e^(−πζ/√(1 − ζ²))'],
      ],
      procedure: [
        'Bir osiloskop ekle: CH1’i anahtarın çıkış ucuna, CH2’yi kondansatörün + ucuna, GND’yi kaynağın − ucuna bağla. Zaman/bölmeyi 10 ms yap.',
        'R’yi 1 kΩ yap. Simülasyonu sıfırla düğmesiyle kondansatörü boşalt, sonra anahtarı kapat.',
        'Eğri oturunca Duraklat’a bas. CH1’in kenarından CH2’nin 6,32 V’a varışına geçen süreyi ve 20 ms sonraki v_C’yi oku.',
        'Anahtarı aç, R’yi 330 Ω yap, simülasyonu yeniden sıfırla ve anahtarı kapat. İlk tepenin değerini ve anını ölç.',
        'İki dirençte de kutupları s-düzlemine çiz; ölçtüğün biçimi kutupların yeriyle eşleştir.',
        'Voltmetrenin son değerini iki dirençte karşılaştır.',
      ],
      expected: [
        ['Ölçüm', 'Kuram', 'Simülasyon'],
        ['6,32 V’a varış süresi (R = 1 kΩ)', f(solve(lp1kStep, 0.632, 0, 0.1) * 1000, 1, 'ms'), '10,1 ms'],
        ['v_C, kapanmadan 20 ms sonra (R = 1 kΩ)', f(10 * lp1kStep(0.02), 2, 'V'), '8,8 V'],
        ['En büyük v_C (R = 330 Ω)', f(10 * (1 + lp330.Mp), 1, 'V'), '11,5 V'],
        ['Tepeye varış süresi (R = 330 Ω)', f((Math.PI / lp330.wd) * 1000, 1, 'ms'), '11,5 ms'],
      ],
      errors: [
        'Anahtar açılıp kapatılır ama kondansatör boşaltılmaz → eğri son değerinden başlar, hiçbir geçiş görülmez → simülasyonu sıfırla ya da C’ye paralel bir direnç bağlayıp boşalt.',
        'Elektrolitik kondansatör ters bağlanır → ters gerilim uyarısı çıkar, parça hasar görür → + ucunu bobine çevir.',
        'Bobin 1 mH sanılır → tepe birkaç yüz mikrosaniyede aranır, ekranda bulunmaz → Özellikler’de 1000 mH = 1 H yazdığını denetle.',
        'Zaman/bölme 0,5 s bırakılır → geçiş dikey bir çizgi gibi görünür → 5–10 ms/bölme seç.',
      ],
      questions: [
        'R = 1 kΩ’da 6,32 V’a varış süresi neden yalnız yavaş kutbun zaman sabitinden (1/|s₁|) uzundur?',
        'R = 330 Ω’da kaynak 10 V iken kondansatör 11,5 V görüyor. 25 V’luk kondansatör yeter mi? 10 V’luk yeter miydi?',
        'R sıfıra giderse kutuplar nereye gider, cevap ne olur?',
        'Kapanma anındaki akım değişim hızı di/dt nedir? Başlangıç değer teoremiyle göster.',
        'Kutupların ikisi de aynı noktada olsaydı bu devrenin adı ne olurdu? R kaç Ω olurdu?',
      ],
      answers: [
        `1/|s₁| = ${f(1000 / (lp1k.alpha - Math.sqrt(lp1k.alpha ** 2 - lp1k.w0 ** 2)), 1, 'ms')}; hızlı kutup (${f(1000 / (lp1k.alpha + Math.sqrt(lp1k.alpha ** 2 - lp1k.w0 ** 2)), 1, 'ms')}) başlangıçta bobin akımının yükselmesini bekletir ve toplam gecikmeye eklenir.`,
        'Evet, 25 V’un yarısından az. 10 V’luk olan yetmezdi: aşma sırasında dayanma gerilimi geçilir, bu yüzden kondansatör son değere değil tepeye göre seçilir.',
        'Sanal eksene, ±j316 rad/s’ye gider. Sönüm kalmaz; v_C, 0 ile 20 V arasında sürekli salınır.',
        'I(s) = (10/s)/(R + sL + 1/(sC)); lim s→∞ s·(s·I) = 10/L = 10 A/s. Kapanma anında bütün gerilim bobindedir.',
        `Kritik sönümlü. R_top = 2·√(L/C) = ${f(2 * Math.sqrt(1 / 10e-6), 0, 'Ω')}; sargının 1 Ω’u çıkınca R ≈ ${f(2 * Math.sqrt(1 / 10e-6) - 1, 0, 'Ω')}.`,
      ],
      extend: [
        'Anahtarı bir N-MOSFET ve sinyal jeneratörüyle değiştirip geçişi sürekli yinelenen biçimde izle.',
        'Kondansatöre paralel 1 kΩ yük bağla; transfer fonksiyonunun payda ve son değerinin nasıl değiştiğini hesapla ve ölç.',
      ],
    },
    uses: [
      'Güç kaynağı çıkış süzgeçlerinde açılış aşmasını kestirmek için kutuplar hesaplanır.',
      'Kontrol mühendisliğinde motor, sıcaklık ve seviye sistemleri aynı biçimde kutuplarıyla tanımlanır.',
      'Sürücü kartlarının girişindeki LC süzgeçte, fişe takma anındaki aşmanın (hot-plug) yarı iletkenlere zarar verip vermeyeceği böyle denetlenir.',
    ],
    extend: [
      'V_C(s)’yi kısmi kesirlere ayırıp R = 1 kΩ için v_C(t) formülünü yaz; t = 5 ms değerini ölçümle karşılaştır.',
      'Başlangıçta C’de 4 V varken V_C(s) ifadesini yeniden kur ve simülasyonla doğrula.',
      'Aynı devreyi durum değişkenleriyle (i_L, v_C) yazıp sistem matrisinin özdeğerlerinin kutuplar olduğunu göster.',
    ],
  },
};

// ---------------------------------------------------------------- seviye 16
const Vp5 = 5 / Math.SQRT2;
const faz = (fr) => {
  const X = 1 / (2 * Math.PI * fr * 1e-6);
  return { X, V: (1000 * Vp5) / Math.hypot(1000 + GEN_R, X), th: deg(Math.atan(X / 1000)) };
};
const rez = (fr) => {
  const w = 2 * Math.PI * fr;
  const XC = 1 / (w * 0.47e-6);
  const i = Vp5 / Math.hypot(151, w * 0.1 - XC);
  return { VR: 100 * i, VC: i * XC, i };
};
const f047 = 1 / (2 * Math.PI * Math.sqrt(0.1 * 0.47e-6));
const q047 = Math.sqrt(0.1 / 0.47e-6) / 151;
const i22 = 12 / Math.hypot(22.7, XL3);
const zld = cx(33.5, XL4); // 16.4 yükü: R = 33 Ω + sargı 0,5 Ω, L = 100 mH
const bld = XL4 / (33.5 ** 2 + XL4 ** 2);
const isrc = (C) => cabs(cdiv(cx(12), cadd(cx(1.2), C ? cpar(zld, ZCw(W, C)) : zld)));
const vload = (C) => cabs(cdiv(cmul(cx(12), C ? cpar(zld, ZCw(W, C)) : zld), cadd(cx(1.2), C ? cpar(zld, ZCw(W, C)) : zld)));
const trafoIp = (n, RL) => cabs(cdiv(cx(12), cadd(cx(40.7), cpar(ZLw(W, 2), cx((RL + 0.2) / (n * n))))));

const L16 = {
  'l16-fazor': {
    lab: {
      aim: 'Seri RC devresinin faz farkını ve direnç gerilimini 50 Hz ile 500 Hz’de ölçerek empedansın frekansla nasıl değiştiğini görmek; osiloskopun hangi iki nokta arasını ölçtüğünü sayıya yansıtmak.',
      theory: [
        'Seri RC’de Z = R − jX_C, X_C = 1/(2πfC). Akım her elemandan aynı geçtiği için referans akım alınır: V_R akımla aynı fazda, V_C 90° geridedir.',
        'Akımın büyüklüğünü bütün devre belirler: I = (5/√2)/√((R + 50 Ω)² + X_C²). Multimetre bunun R üzerindeki RMS gerilimini verir.',
        'CH1 jeneratörün çıkış ucuna bağlıdır; 50 Ω’luk iç direnç CH1’in gerisinde kalır. Bu yüzden ekrandaki faz farkı arctan(X_C/R) olur, R + 50 Ω ile hesaplanan açıdan 1° kadar büyüktür.',
        'Frekans 10 katına çıkınca X_C 10 kat küçülür: düşük frekansta kondansatör, yüksek frekansta direnç baskındır.',
        'Faz farkı ekrandan Δt·360°/T ile okunur; CH2’nin tepesi CH1’inkinden önce gelir.',
      ],
      procedure: [
        'Jeneratörü 50 Hz yap, zaman/bölmeyi 5 ms seç. Multimetreden V_R’yi (RMS) oku.',
        'CH1 ve CH2’nin sıfırdan yukarı geçtiği anlar arasındaki süreyi ölç, 20 ms’ye bölüp 360° ile çarp.',
        'Frekansı 500 Hz, zaman/bölmeyi 1 ms yap; aynı iki ölçümü yinele (T = 2 ms).',
        'İki frekansta X_C’yi hesapla; V_R ve X_C ile |Z| üçgenini ölçekli çiz.',
        'Kondansatörün gerilimini ikinci bir multimetreyle (V∿) ölç. V_R + V_C’nin kaynak gerilimini aştığını, √(V_R² + V_C²)’nin ise aşmadığını göster.',
        'Osiloskop panelindeki Frekans taraması (Bode) düğmesine bas; V_R’nin frekansla yükselişini iki ölçümünle karşılaştır.',
      ],
      expected: [
        ['Ölçüm', 'Kuram', 'Simülasyon'],
        ['V_R (RMS), 50 Hz', f(faz(50).V, 2, 'V'), '1,06 V'],
        ['Faz farkı, 50 Hz', f(faz(50).th, 1, '°'), '72,4 °'],
        ['V_R (RMS), 500 Hz', f(faz(500).V, 2, 'V'), '3,22 V'],
        ['Faz farkı, 500 Hz', f(faz(500).th, 1, '°'), '17,5 °'],
      ],
      errors: [
        'Multimetre DC kademesinde bırakılır → sıfıra yakın bir değer okunur → V∿ (AC gerilim, RMS) kademesini seç.',
        'Osiloskoptaki tepe değer multimetreyle doğrudan karşılaştırılır → tepe 1,41 kat büyük görünür → tepeyi √2’ye böl.',
        'Δt, CH1’in tepesiyle CH2’nin sıfırı arasından ölçülür → açı 90° kadar kayar → iki kanalda da aynı noktayı (yükselen sıfır geçişi) kullan.',
        'Kapasite µF yerine nF sanılarak hesaplanır → X_C bin kat büyük bulunur, akım neredeyse yok sanılır → C = 1 µF = 10⁻⁶ F.',
      ],
      questions: [
        '50 Hz’de V_C (RMS) kaç volttur? V_R ile cebirsel toplamı neden kaynağı aşar?',
        '500 Hz’de devrenin çektiği akım kaç mA (RMS)?',
        'Aynı R ve C ile akımın 90°’ye en yakın öne geçtiği durum hangi frekanstadır?',
        'Kondansatör yerine bobin konsaydı CH2 ekranda nasıl kayardı?',
      ],
      answers: [
        `V_C = I·X_C = ${f((faz(50).V / 1000) * faz(50).X, 2, 'V')}. İki gerilim aynı anda tepe yapmaz (aralarında 90° vardır); fazör olarak toplanınca ${f(Vp5, 2, 'V')} çıkar.`,
        `I = ${f(faz(500).V, 2, 'V')}/1 kΩ = ${f(faz(500).V, 2, 'mA')}.`,
        'Frekans sıfıra yaklaşırken: X_C sonsuza gider, direnç önemsizleşir. Ama akım da sıfıra gittiği için ölçmek güçleşir.',
        'CH2, CH1’in gerisine kayardı: endüktif devrede akım gerilimi izler ve açı arctan(X_L/R) olur.',
      ],
      extend: [
        'R’yi 220 Ω yapıp 50 Ω iç direncin faz ölçümüne etkisini belirgin hale getir; CH1’e göre ve kaynağa göre açıyı ayrı hesapla.',
        'Osiloskobu XY biçiminde düşün: iki kanalın anlık değerlerinden Lissajous elipsini elle çiz ve faz farkını elipsten hesapla.',
        'Kondansatörü 100 mH bobinle değiştirip aynı tabloyu akım geride olacak biçimde doldur.',
      ],
    },
    uses: [
      'Tek fazlı motorlarda yardımcı sargıya seri kondansatör, akımı kaydırıp döner alan oluşturur.',
      'Kondansatörlü sensörlerde (nem, seviye, dokunma) kapasite, belirli frekanstaki empedans ölçülerek bulunur.',
      'LCR metreler bilinmeyen elemanın L ya da C değerini genlik ve faz farkından hesaplar.',
    ],
    extend: [
      'Z’nin karmaşık düzlemde frekansla izlediği doğruyu çiz; akımın (1/Z) izinin bir yarım çember olduğunu göster.',
      '50 Ω’luk iç direnci bilmeden, iki frekanstaki V_R ölçümünden hesaplayan bir yöntem yaz.',
      'Kare dalga girişte 1., 3. ve 5. harmoniğin faz ve genliğini ayrı ayrı hesaplayıp çıkışı tahmin et.',
    ],
  },

  'l16-rezonans': {
    lab: {
      aim: 'C = 0,47 µF yapılan seri RLC’nin rezonans eğrisini beş noktada ölçmek; −3 dB frekanslarından bant genişliğini ve Q’yu bulmak.',
      theory: [
        'Rezonansta X_L = X_C olur ve birbirini götürür; akımı yalnız R_top = 100 + 50 + 1 = 151 Ω sınırlar.',
        'V_C = I·X_C, rezonansta kaynağın Q katına çıkar. Bobin ve kondansatör gerilimleri eşit ve zıt fazlıdır; kaynak yalnız dirençteki düşümü karşılar.',
        '−3 dB noktalarında akım tepenin 1/√2’sidir. Bant genişliği Δf = R_top/(2πL) kondansatöre bağlı değildir; Q = f₀/Δf.',
        'Rezonansın altında X_C baskındır (kapasitif, akım önde), üstünde X_L baskındır (endüktif, akım geride).',
        'Simülatör devreyi küçük zaman adımlarıyla çözer; bu, yüksek frekansta rezonansı yaklaşık %1 aşağı kaydırır. Tablodaki alt ve üst −3 dB değerlerinin birbirinden biraz ayrılması bundandır.',
      ],
      design: [
        ['Büyüklük', 'Değer', 'Nasıl seçildi'],
        ['f₀ (C = 0,47 µF)', f(f047, 0, 'Hz'), '1/(2π·√(LC))'],
        ['Q', f(q047, 2), '√(L/C)/R_top'],
        ['Δf', f(151 / (2 * Math.PI * 0.1), 0, 'Hz'), 'R_top/(2πL)'],
      ],
      procedure: [
        'C’yi 0,47 µF yap, jeneratörü 734 Hz’e ayarla. V_R ve V_C multimetrelerini oku.',
        'Frekansı 5 Hz’lik adımlarla oynatıp V_R’nin en büyük olduğu noktayı bul; hesapladığın f₀ ile karşılaştır.',
        'Tepe değerini √2’ye böl. Frekansı düşürerek V_R’nin bu değere indiği alt noktayı, yükselterek üst noktayı bul.',
        'Δf = f_üst − f_alt ve Q = f₀/Δf hesapla; √(L/C)/R_top ile karşılaştır.',
        '400 Hz’de V_R’yi oku. Rezonansın altında olduğunu, C’yi biraz büyütünce V_R’nin arttığını görerek doğrula.',
        'Ölçtüğün beş noktayı grafik kâğıdına geçir, eğriyi çiz.',
      ],
      expected: [
        ['Ölçüm', 'Kuram', 'Simülasyon'],
        ['V_R (RMS), 734 Hz (rezonans)', f(rez(734).VR, 2, 'V'), '2,33 V'],
        ['V_C (RMS), 734 Hz (rezonans)', f(rez(734).VC, 1, 'V'), '10,6 V'],
        ['V_R (RMS), 624 Hz (alt −3 dB)', f(rez(624).VR, 2, 'V'), '1,70 V'],
        ['V_R (RMS), 864 Hz (üst −3 dB)', f(rez(864).VR, 2, 'V'), '1,61 V'],
        ['V_R (RMS), 400 Hz', f(rez(400).VR, 3, 'V'), '0,584 V'],
      ],
      errors: [
        'Q hesaplanırken yalnız 100 Ω alınır → Q üçte bir oranında büyük çıkar, ölçülen V_C beklenenden alçak kalır → jeneratörün 50 Ω’unu ve sargıyı ekle.',
        'Frekans değiştirilir değiştirilmez okunur → multimetre hâlâ eski genliği ortalar → değer oturana kadar bekle.',
        'Tepe iri adımlarla (100 Hz) aranır → f₀ kaçırılır, tepe alçak bulunur → tepeye yaklaşınca 5 Hz’lik adıma geç.',
        'Kondansatörün dayanma gerilimi kaynağa göre (5 V) seçilir → gerçek devrede rezonansta aşırı gerilim görür → V_C tepe değerine göre seç.',
      ],
      questions: [
        'V_C neden kaynak geriliminin (3,54 V RMS) üstüne çıkar? Fazladan enerji nereden gelir?',
        'C’yi 1 µF’tan 0,47 µF’a düşürmek Q’yu artırdı. Bant genişliği de değişti mi?',
        'Bobindeki gerilim rezonansta kaç volttur?',
        'Radyoda istasyon ararken hangi elemanı değiştirirsin ve seçicilik neyi ifade eder?',
        '400 Hz’de devre kapasitif mi, endüktif mi? Reaktans farkı kaç Ω?',
      ],
      answers: [
        'Fazladan enerji yoktur: her periyotta aynı enerji L ile C arasında gidip gelir. Kaynak, açılışta birkaç periyot boyunca bu enerjiyi yavaş yavaş doldurmuştur; sonra yalnız dirençteki kaybı karşılar.',
        `Hayır, Δf = R_top/(2πL) = ${f(151 / (2 * Math.PI * 0.1), 0, 'Hz')} iki durumda da aynıdır; Q, f₀ yükseldiği için arttı.`,
        `X_L = X_C olduğundan ${f(rez(734).VC, 1, 'V')} (sargı direnci ihmal edilirse); yalnız fazı terstir.`,
        'Değişken kondansatörü (ya da varikap diyotu) değiştirip f₀’ı istasyona getirirsin. Seçicilik, komşu istasyonu ne kadar bastırdığındır ve Q ile artar.',
        `Kapasitif: X_C − X_L = ${f(1 / (2 * Math.PI * 400 * 0.47e-6), 0)} − ${f(2 * Math.PI * 400 * 0.1, 0)} = ${f(1 / (2 * Math.PI * 400 * 0.47e-6) - 2 * Math.PI * 400 * 0.1, 0, 'Ω')}.`,
      ],
      extend: [
        'R’yi 47 Ω ve 220 Ω yapıp üç rezonans eğrisini aynı eksende karşılaştır.',
        'L ile C’yi paralel bağlayıp jeneratöre 10 kΩ üzerinden bağla; rezonansta gerilimin bu kez en büyük olduğunu göster.',
      ],
    },
    uses: [
      'Radyo alıcılarında istasyon seçme ve ara frekans süzgeçleri.',
      'Kablosuz şarj ve RFID’de verici ile alıcı bobinleri aynı rezonans frekansına ayarlanır.',
      'Enerji tesislerinde kompanzasyon kondansatörleri ile hat endüktansının harmonik frekanslarında rezonansa girmemesi için seri reaktör eklenir.',
    ],
    extend: [
      'f_alt·f_üst = f₀² eşitliğini cebirle kanıtla ve ölçtüğün iki −3 dB frekansıyla sına.',
      '2. dereceden bant geçiren süzgecin transfer fonksiyonunu ω₀ ve Q cinsinden yaz.',
      'Birbirine zayıf bağlı iki rezonans devresinde tepenin neden ikiye ayrıldığını araştır.',
    ],
  },

  'l16-guc': {
    lab: {
      aim: 'R = 22 Ω olan endüktif yükte akımı, faz açısını ve ortalama gücü ayrı ayrı ölçüp güç üçgenini kurmak; P’yi iki bağımsız yoldan bulmak.',
      safety: ['Föy 12 V AC ile yapılır. Aynı ölçüm 230 V şebekede yalıtımsız osiloskopla yapılmaz: prob toprağı faza değerse kısa devre ve çarpılma tehlikesi vardır; yetkili kişi, yalıtımlı prob ya da güç analizörü kullanır.'],
      theory: [
        'Devrede R = 22 Ω, sargı 0,5 Ω, kaynak iç direnci 0,2 Ω ve X_L = 2π·50·0,05 ≈ 15,7 Ω seridir.',
        'Aktif güç yalnız dirençlerde harcanır: P = I²·R. Bobinin ideal kısmı her periyotta enerji alıp geri verir; ortalaması sıfırdır.',
        'Anlık güç p(t) = v(t)·i(t), 100 Hz ile salınır. Ortalaması V·I·cos φ’dir; p(t)’nin eksiye indiği aralıklarda yük kaynağa enerji geri verir.',
        'φ, osiloskopta CH2’nin CH1’e göre gecikmesidir: 20 ms’lik periyotta 1 ms gecikme 18° eder.',
        'Güç üçgeni: S² = P² + Q², Q = I²·X_L. Üç büyüklük aynı akımın karesiyle orantılıdır, akım değişse de açı aynı kalır.',
      ],
      procedure: [
        'R’yi 22 Ω yap. Multimetreden V_R’yi oku ve 22’ye bölerek akımı bul.',
        'Osiloskopta CH1 ile CH2’nin yükselen sıfır geçişleri arasındaki gecikmeyi ölç; dereceye çevir.',
        'P’yi iki yoldan hesapla: I²·(22 + 0,5) ve V·I·cos φ. İkisinin uyuştuğunu göster.',
        'CH1 ve CH2’yi 1 ms aralıkla on noktada oku; v·(CH2/22) çarpımlarının ortalamasını al. Bu üçüncü yol da aynı P’yi verir.',
        'S = 12·I ve Q = √(S² − P²) değerlerini bul, güç üçgenini ölçekli çiz.',
        'L’yi 20 mH yap; P artarken Q’nun ve φ’nin azaldığını ölç.',
      ],
      expected: [
        ['Ölçüm', 'Kuram', 'Simülasyon'],
        ['V_R (RMS), R = 22 Ω', f(22 * i22, 2, 'V'), '9,54 V'],
        ['Akım (V_R / 22 Ω)', f(i22 * 1000, 0, 'mA'), '434 mA'],
        ['CH2’nin gecikmesi', f(deg(Math.atan(XL3 / 22.5)), 1, '°'), '35,1 °'],
        ['Ortalama güç, v·i (R = 22 Ω)', f(i22 * i22 * 22.5, 2, 'W'), '4,23 W'],
      ],
      errors: [
        'Akım V_R/10 ile hesaplanır (dersteki R değeri kalmış) → akım iki kattan büyük çıkar → böldüğün direnç devredeki R olmalı: 22 Ω.',
        'P = V·I alınır → gerçek güçten %20’den fazla büyük bulunur → bu S’dir; cos φ ile çarp.',
        'R’nin güç sınırı 0,25 W seçilir → gerçek devrede direnç kızar → 22 Ω’da 4 W’ın üstünde ısı çıkar, taş (telli) direnç kullan.',
        'Faz farkı CH1’in tepesinden CH2’nin önceki tepesine ölçülür → akım önde sanılır → endüktif yükte CH2 sonra tepe yapar.',
      ],
      questions: [
        'Bu yükün S ve Q değerleri nedir? S² = P² + Q² sağlanıyor mu?',
        'L iki katına çıkarsa P artar mı, azalır mı?',
        'Elektrik sayacı evde hangi gücü sayar? Q neden faturada görünmez?',
        'p(t) bir periyotta kaç kez eksiye iner? Bu ne demektir?',
      ],
      answers: [
        `S = 12·${f(i22, 3)} = ${f(12 * i22, 2, 'VA')}; Q = I²·X_L = ${f(i22 * i22 * XL3, 2)} VAr; kaynağın 0,2 Ω’u ile birlikte P_top = ${f(i22 * i22 * 22.7, 2, 'W')}. ${f(i22 * i22 * 22.7, 2)}² + ${f(i22 * i22 * XL3, 2)}² = ${f(12 * i22, 2)}².`,
        `Azalır: X_L = 31,4 Ω olur, akım ${f(12000 / Math.hypot(22.7, 2 * XL3), 0, 'mA')}’e, P de ${f((12 / Math.hypot(22.7, 2 * XL3)) ** 2 * 22.5, 2, 'W')}’a düşer.`,
        'Konut sayacı aktif enerjiyi (kWh) sayar. Q ortalamada enerji taşımaz ama hat akımını büyütür; bu yüzden büyük tüketicilerde ayrıca ölçülür ve sınır aşılırsa ücretlendirilir.',
        'İki kez: her yarım periyotta, v ile i’nin zıt işaretli olduğu φ genişliğindeki aralıkta. O sırada bobin depoladığı enerjiyi kaynağa geri verir.',
      ],
      extend: [
        'R yerine lamba parçası koyup saf dirençli yükte p(t)’nin hiç eksiye inmediğini göster.',
        'Bobine seri bir kondansatör ekleyerek φ’yi sıfırla (rezonans) ve akımın nasıl değiştiğini ölç.',
      ],
    },
    uses: [
      'Elektrik sayaçları ve enerji analizörleri P, Q, S ve cos φ’yi gerilim ve akım örneklerini çarparak hesaplar.',
      'Jeneratör ve trafo güçleri kVA ile verilir, çünkü sargıyı ısıtan akımdır, cos φ değil.',
      'Motor etiketindeki cos φ değeri, kablo kesiti ve sigorta hesabında kullanılır.',
    ],
    extend: [
      'Karmaşık güç S = V·I* ile P ve Q’yu tek işlemde hesapla; işaretlerin neden eşlenik gerektirdiğini açıkla.',
      'Harmonikli (ör. diyotlu) bir yükte P/S ile cos φ₁’in neden ayrıldığını araştır (güç faktörü ile kayma faktörü).',
      'Üç aletli yöntemle (voltmetre, ampermetre, wattmetre) bilinmeyen bir bobinin R ve L’sini bulacak deney tasarla.',
    ],
  },

  'l16-pf': {
    lab: {
      aim: 'R = 33 Ω’a çıkarılan endüktif yükte kondansatörü 22 µF, 47 µF ve 100 µF yaparak eksik, tam ve aşırı kompanzasyonu kaynak akımından tanımak; yükün geriliminin ve gücünün değişmediğini göstermek.',
      safety: [
        'Föy 12 V ile yapılır. Şebekede kompanzasyon panosu işi yetkili elektrikçinindir.',
        'Şebekeye bağlı kondansatör, enerji kesildikten sonra da yüklü kalabilir: dokunmadan önce boşaltma direnciyle boşaltılır ve ölçülerek denetlenir.',
      ],
      theory: [
        'Yükün akımı iki bileşenlidir: gerilimle aynı fazda G·V (aktif) ve 90° geride B·V (reaktif). B = X_L/(R² + X_L²).',
        'Paralel kondansatör 90° önde ωC·V akımı çeker. Kaynaktan geçen reaktif akım (B − ωC)·V’ye iner; aktif bileşen aynı kalır.',
        'ωC = B ise kaynak yalnız aktif akımı verir ve akım en küçük olur. Bundan küçük C eksik, büyük C aşırı kompanzasyondur.',
        'Kondansatör yüke paralel bağlı olduğundan yükün gerilimi, akımı ve gücü değişmez; değişen yalnız kaynak tarafıdır.',
        'Kaynak akımı 1 Ω’luk şöntten ölçülür: multimetrede 1 mV, 1 mA demektir.',
      ],
      design: [
        ['Büyüklük', 'Değer', 'Nasıl seçildi'],
        ['Yük empedansı', `33,5 + j${f(XL4, 1)} Ω`, 'R = 33 Ω, sargı 0,5 Ω, L = 100 mH'],
        ['cos φ (düzeltme öncesi)', f(33.5 / Math.hypot(33.5, XL4), 3), 'R/|Z|'],
        ['Tam kompanzasyon', f((bld / W) * 1e6, 1, 'µF'), 'C = B/ω; en yakın standart değer 47 µF'],
      ],
      procedure: [
        'R’yi 33 Ω yap, Kompanzasyon anahtarı açık kalsın. Şönt multimetresinden kaynak akımını oku.',
        'R’nin uçlarına ikinci bir multimetre (V∿) ekle ve V_R’yi kaydet: bu, yükün akımını temsil eder.',
        'C_pf’yi 22 µF yap, anahtarı kapat; kaynak akımını ve V_R’yi yeniden oku.',
        'C_pf’yi 47 µF, sonra 100 µF yap; her seferinde iki değeri kaydet.',
        'Dört noktayı (0, 22, 47, 100 µF) C’ye göre çiz; eğrinin V biçimini ve en alt noktasını işaretle.',
        'V_R’nin dört durumda da aynı kaldığını göster ve bundan yük gücü hakkında sonuç çıkar.',
      ],
      expected: [
        ['Ölçüm', 'Kuram', 'Simülasyon'],
        ['Kaynak akımı, kondansatörsüz (R = 33 Ω)', f(isrc(0) * 1000, 0, 'mA'), '255 mA'],
        ['Kaynak akımı (R = 33 Ω, C_pf = 22 µF)', f(isrc(22e-6) * 1000, 0, 'mA'), '208 mA'],
        ['Kaynak akımı (R = 33 Ω, C_pf = 47 µF)', f(isrc(47e-6) * 1000, 0, 'mA'), '186 mA'],
        ['Kaynak akımı (R = 33 Ω, C_pf = 100 µF)', f(isrc(100e-6) * 1000, 0, 'mA'), '271 mA'],
        ['V_R (RMS), kondansatörsüz (R = 33 Ω)', f((vload(0) / cabs(zld)) * 33, 2, 'V'), '8,43 V'],
        ['V_R (RMS) (R = 33 Ω, C_pf = 47 µF)', f((vload(47e-6) / cabs(zld)) * 33, 2, 'V'), '8,43 V'],
      ],
      errors: [
        'Kondansatör yüke seri bağlanır → yükün gerilimi ve akımı değişir, rezonansa yaklaşınca akım yükselir → C, yük ile kaynak arasına paralel bağlanmalı.',
        'Elektrolitik kondansatör kullanılır → AC’de her yarım periyotta ters gerilim görür, gerçekte ısınıp patlar → film (AC’ye uygun) kondansatör kullan.',
        'Büyük kondansatörün hep daha iyi olduğu sanılır → 100 µF’ta kaynak akımı kondansatörsüz durumdan bile büyük çıkar → C’yi B/ω’ya göre seç.',
        'Kaynak akımı yerine V_R izlenir → hiçbir şey değişmedi sanılır → etkiyi şöntte, yani kaynak tarafında ara.',
      ],
      questions: [
        '100 µF neden kondansatörsüz durumdan daha kötüdür?',
        'Hattın direnci 1,2 Ω kabul edilirse 47 µF hat kaybını yüzde kaç azaltır?',
        'Yükün gücü kompanzasyondan önce ve sonra kaç watt?',
        'Pratikte neden cos φ = 1 yerine 0,95–0,99 hedeflenir?',
        'Yük tek değil de devreye girip çıkan on motor olsaydı kondansatörü nasıl bağlardın?',
      ],
      answers: [
        `ωC·V = ${f(W * 100e-6 * 12 * 1000, 0, 'mA')} çeker, yükün istediği ise ${f(bld * 12 * 1000, 0, 'mA')}. Artan ${f((W * 100e-6 - bld) * 12000, 0, 'mA')} bu kez önde olan reaktif akım olarak kaynaktan geçer.`,
        `Kayıp akımın karesiyle değişir: (${f(isrc(47e-6) * 1000, 0)}/${f(isrc(0) * 1000, 0)})² = ${f((isrc(47e-6) / isrc(0)) ** 2, 2)}; yaklaşık ${pct(100 * (1 - (isrc(47e-6) / isrc(0)) ** 2), 0)} azalır.`,
        `İki durumda da (V_R/33)²·33,5 ≈ ${f((vload(0) / cabs(zld)) ** 2 * 33.5, 2, 'W')}: V_R değişmediği için güç de değişmez.`,
        'Yük azalınca sabit C aşırı kompanzasyona düşer; ayrıca tam 1’e varmak için gereken son kVAr’ların akıma katkısı çok küçüktür.',
        'Kademeli: birkaç kondansatör grubu, reaktif güç kontrol rölesiyle gerektiği kadar devreye alınır.',
      ],
      extend: [
        'C’yi 10 µF adımlarla değiştirip kaynak akımının en küçük olduğu noktayı bul, B/ω ile karşılaştır.',
        'Anahtarlı üç kondansatörle (10, 22, 47 µF) kademeli bir kompanzasyon kur; R’yi değiştirip hangi birleşimin uygun olduğunu seç.',
      ],
    },
    uses: [
      'Fabrika ve atölyelerdeki reaktif güç kompanzasyon panoları.',
      'Manyetik balastlı floresan armatürlerin içindeki paralel kondansatör.',
      'Rüzgâr ve güneş santrallerinde şebeke işletmecisinin istediği reaktif gücü ayarlayan eviriciler.',
    ],
    extend: [
      'cos φ = 0,95 hedefi için gereken C’yi hesapla; tam kompanzasyondakinin kaçta kaçı olduğunu bul.',
      'Kondansatör akımının şebekedeki 5. harmonikle nasıl büyüdüğünü hesapla ve seri reaktörün nedenini açıkla.',
      'Kompanzasyondan önce ve sonra kaynak tarafındaki S, P, Q üçgenlerini üst üste çiz.',
    ],
  },

  'l16-trafo': {
    lab: {
      aim: 'Yükü 90 Ω yapıp trafonun oranını 1’den 1,5’e çıkararak 40 Ω’luk kaynağa uydurmak; yük gücünü, primer akımını ve gerçek trafonun kayıplarını ölçmek.',
      safety: ['Föy 12 V AC kaynakla yapılır. Trafo iki yönlü çalışır: 230 V/12 V bir trafonun 12 V tarafına gerilim verilirse öteki ucunda ölümcül gerilim oluşur; şebeke trafosuyla bu deney yapılmaz.'],
      theory: [
        'n = N₂/N₁ olmak üzere V₂ = n·V₁, I₂ = I₁/n. Primerden bakınca yük R_yük/n² olarak görünür.',
        '90 Ω, n = 1,5 ile 90/2,25 = 40 Ω görünür: kaynağın direncine eşit. n = 1 iken 90 Ω doğrudan görünür ve kaynağa göre büyüktür.',
        'Kaynaktan alınabilecek en büyük güç V²/(4·R_kaynak) = 144/160 = 0,90 W’tır. Uydurma bunu yaklaşık olarak yüke taşır.',
        'Simülatördeki trafo ideal değildir: primer 0,5 Ω, sekonder 0,2 Ω sargı direnci ve 2 H mıknatıslanma endüktansı vardır. Kaynağın kendi 0,2 Ω’u da eklenir; kuram sütunu bunlarla hesaplanmıştır.',
      ],
      procedure: [
        'R_yük’ü 90 Ω yap, trafo oranı 1 kalsın. Multimetreden V_yük’ü oku, P = V²/90 hesapla.',
        'R_kaynak’ın uçlarına ikinci bir multimetre (V∿) bağla; okumayı 40’a bölerek primer akımını bul.',
        'Trafonun oranını 1,5 yap; V_yük’ü, P’yi ve primer akımını yeniden ölç.',
        'Oranı 1,2 ve 2 yaparak da gücü ölç; güç–oran eğrisini çiz. Tepenin 1,5 yakınında ve yassı olduğunu gör.',
        'n = 1,5’te primer gerilimini ölç; primer gerilimi/primer akımı oranının yaklaşık 40 Ω ettiğini göster.',
        'P_yük’ü 0,90 W’lık kuramsal sınırla karşılaştır; aradaki farkı sargı dirençlerine dağıt.',
      ],
      expected: [
        ['Ölçüm', 'Kuram', 'Simülasyon'],
        ['V_yük (90 Ω, oran 1)', f(Math.sqrt(trafoP(1, 90) * 90), 2, 'V'), '8,23 V'],
        ['P_yük (90 Ω, oran 1)', f(trafoP(1, 90), 3, 'W'), '0,753 W'],
        ['V_yük (90 Ω, oran 1,5)', f(Math.sqrt(trafoP(1.5, 90) * 90), 2, 'V'), '8,91 V'],
        ['P_yük (90 Ω, oran 1,5)', f(trafoP(1.5, 90), 3, 'W'), '0,881 W'],
        ['Primer akımı (90 Ω, oran 1,5)', f(trafoIp(1.5, 90) * 1000, 0, 'mA'), '149 mA'],
      ],
      errors: [
        'Oran ters girilir (1/1,5 = 0,67) → yük primerden 202 Ω görünür, güç artacağına düşer → oran N₂/N₁’dir; yük direnci kaynaktan büyükse n > 1 olmalı.',
        'Kaynak DC yapılır → sekonderde gerilim yok, primerden 12/40,7 ≈ 0,3 A akar → trafo yalnız değişen akıyla çalışır, AC kaynak kullan.',
        'Yansıtma n ile yapılır (n² yerine) → uydurma için 2,25 oranı bulunur ve güç tepesi kaçırılır → gerilim n katına çıkarken akım n kat azalır, oranları n²’dir.',
      ],
      questions: [
        'n = 1’den 1,5’e geçince yük gücü yüzde kaç arttı?',
        'n = 1,5’te kaynağın verdiği toplam güç kaç watt? Verim ne?',
        'Mıknatıslanma endüktansı 2 H yerine 20 mH olsaydı ne olurdu?',
        'Sekonder akımı n = 1,5’te primer akımının kaçta kaçıdır? Neden kayıp gibi değildir?',
      ],
      answers: [
        `${f(trafoP(1.5, 90), 3)}/${f(trafoP(1, 90), 3)} = ${f(trafoP(1.5, 90) / trafoP(1, 90), 2)}: yaklaşık ${pct(100 * (trafoP(1.5, 90) / trafoP(1, 90) - 1), 0)}.`,
        `12 V·${f(trafoIp(1.5, 90), 3)} A ≈ ${f(12 * trafoIp(1.5, 90), 2, 'W')} (mıknatıslanma akımı küçük); verim yaklaşık ${pct((100 * trafoP(1.5, 90)) / (12 * trafoIp(1.5, 90)), 0)}. Uydurmada gücün yarısı kaynağın iç direncinde kalır.`,
        `50 Hz’de X_m = 2π·50·0,02 = ${f(W * 0.02, 1, 'Ω')}: primer akımının çoğu yükten değil bu koldan geçer, yük gerilimi çökerdi. Bu yüzden çekirdek ve sarım sayısı büyük tutulur.`,
        'Yaklaşık 1/1,5 = %67’si. Kayıp değildir; akım azalırken gerilim aynı oranda artar, güç (kayıplar dışında) korunur.',
      ],
      extend: [
        'Kaynak frekansını 60 Hz yapıp mıknatıslanma akımının azaldığını göster.',
        'Sekondere doğrultucu ve kondansatör ekleyip yükü DC ile besle; primer akımının biçiminin nasıl bozulduğunu incele.',
        'Üç AC kaynakla (120° faz farkı) yıldız bağlı dengeli yük kurup nötr akımının sıfır olduğunu ölç.',
      ],
    },
    uses: [
      'Ses sistemlerinde lambalı yükselteç çıkış trafosu, binlerce ohm’luk lambayı 8 Ω hoparlöre uydurur.',
      'Akım trafoları, panolardaki yüzlerce amperi ölçü aletine uygun 5 A’e indirir.',
      'Dağıtım trafoları orta gerilimi 400 V hat gerilimine düşürür; yük arttıkça gerilimin düşmesi bu eşdeğer devreyle hesaplanır.',
    ],
    extend: [
      'Güç–oran eğrisini formülden çizip %90 güç aralığını bul; standart bir sarım oranı seçmek ne kadar hata getirir?',
      'Mıknatıslanma ve kaçak endüktansı da olan tam eşdeğer devreyi çiz; açık devre ve kısa devre deneyleriyle nasıl bulunduğunu yaz.',
      '400 V hat gerilimli, 30 + j40 Ω’luk yıldız yükte hat akımını ve toplam P’yi hesapla.',
    ],
  },
};

// ---------------------------------------------------------------- seviye 17
const d12 = diodeOp(12, 10000);
const d13 = diodeOp(13, 10000);
const d100 = diodeOp(5, 100);
/** Kırpıcı: V_p tepe girişte diyot kolunun akımı ve kırpma düzeyi (R = 1 kΩ + 50 Ω) */
const clip = (Vp, Vb) => {
  let i = (Vp - Vb - 0.7) / R_CLIP;
  for (let k = 0; k < 60; k++) i = (Vp - Vb - vdOf(i)) / R_CLIP;
  return { i, v: Vb + vdOf(i) };
};
const cUp = clip(8, 2);
const cDn = clip(8, 0);
/** 12 V, 22k/4,7k bölücü, R_C = 2,2 kΩ, seçilen R_E ile BJT çalışma noktası */
const bjtOp = (m, RE) => {
  const vth = (12 * 4.7) / 26.7;
  const rth = (22e3 * 4.7e3) / 26.7e3;
  let Ic = 1e-3;
  for (let k = 0; k < 80; k++) Ic = (m.bf * (vth - VT * Math.log(Ic / m.Is))) / (rth + (m.bf + 1) * RE);
  const Ve = (Ic * (m.bf + 1) * RE) / m.bf;
  return { Ic, Ve, Vc: 12 - 2200 * Ic, gm: Ic / VT };
};
const q1k = bjtOp(BC547, 1000);
const q1k2 = bjtOp(Q2N2222, 1000);
const av1k = q1k.gm * 2200;
const avNo = (2200 * (BC547.bf / (BC547.bf + 1))) / (1000 + 1 / q1k.gm);
const rin1k = par(22000, 4700, BC547.bf / q1k.gm);
const id1k = solve((i) => (VG5 - 2.1 - 1000 * i > 0 ? i - 0.15 * (VG5 - 2.1 - 1000 * i) ** 2 : 1), 0, 0, 0.0027);
const vov1k = Math.sqrt(id1k / 0.15);

const L17 = {
  'l17-diyot': {
    lab: {
      aim: '1N4148’in çalışma noktasını iki uç durumda (12 V–10 kΩ ve 5 V–100 Ω) ölçüp yük doğrusu çözümüyle karşılaştırmak; dinamik direnci küçük bir gerilim değişiminden doğrudan ölçmek.',
      theory: [
        'Diyot akımı I_D = I_S·(e^(V_D/(n·V_T)) − 1) ile verilir. 1N4148 modelinde n·V_T ≈ 0,049 V’tur; akım üstel arttığı için gerilim akıma göre çok az değişir.',
        'Yük doğrusu I_D = (V_s − V_D)/R. Üstel eğriyle kesiştiği nokta çalışma noktasıdır; V_D için bir başlangıç değeri seçilip birkaç yinelemeyle bulunur.',
        'Sabit düşüm (0,7 V) modelinin hatası, V_s büyükken önemsizdir: V_D’deki 0,1 V’luk yanlış, akımı ancak 0,1/V_s oranında değiştirir.',
        'Küçük değişimlerde diyot r_d = n·V_T/I_D direnci gibi davranır. Ölçerken iki yakın çalışma noktası alınır: r_d = ΔV_D/ΔI_D.',
      ],
      procedure: [
        'R’yi 10 kΩ, kaynağı 12 V yap. Ampermetre ve voltmetreyi oku; akım küçük olduğundan V_D’yi üç ondalıkla kaydet.',
        'Kaynağı 13 V’a çıkar, iki değeri yeniden oku. ΔV_D/ΔI_D oranını hesapla.',
        'R’yi 100 Ω, kaynağı 5 V yap; I_D ve V_D’yi oku. Direncin gücünü Özellikler’den denetle (0,25 W sınırının altında mı?).',
        'Üç noktayı yatay eksen V_D, düşey eksen log I_D olan bir grafiğe koy; noktaların doğru üzerinde olduğunu gör.',
        'Doğrunun eğiminden n·V_T’yi, oradan V_T = 25,85 mV alarak n’yi hesapla.',
        'Diyodun modelini 1N4007 yapıp 12 V–10 kΩ noktasını yinele; hangi parametrenin değiştiğini tartış.',
      ],
      expected: [
        ['Ölçüm', 'Kuram', 'Simülasyon'],
        ['I_D (12 V, 10 kΩ)', f(d12.Id * 1000, 2, 'mA'), '1,14 mA'],
        ['V_D (12 V, 10 kΩ)', f(d12.Vd, 3, 'V'), '0,613 V'],
        ['r_d = ΔV/ΔI (12 V → 13 V, 10 kΩ)', f((d13.Vd - d12.Vd) / (d13.Id - d12.Id), 1, 'Ω'), '41,4 Ω'],
        ['I_D (5 V, 100 Ω)', f(d100.Id * 1000, 1, 'mA'), '42,1 mA'],
        ['V_D (5 V, 100 Ω)', f(d100.Vd, 3, 'V'), '0,791 V'],
      ],
      errors: [
        'Diyot ters takılır → akım sıfıra yakın, voltmetre kaynağın tamamını (12 V) gösterir → çizgili uç (katot) kaynağın − tarafında olmalı.',
        'R değiştirilirken 1 Ω yazılır → akım amperlere çıkar, diyot hasar uyarısı verir → önce kaynağı kıs, sonra direnci değiştir.',
        'r_d, V_D/I_D ile hesaplanır → 41 Ω yerine 540 Ω bulunur → bu statik dirençtir; dinamik direnç eğrinin eğimidir, iki noktanın farkı alınır.',
      ],
      questions: [
        '12 V–10 kΩ’da sabit düşüm modeli (0,7 V) akımı kaç mA verir, hatası yüzde kaçtır?',
        'I_D 1,14 mA’den 42,1 mA’e çıkınca V_D’nin yaklaşık 0,18 V arttığını formülle göster.',
        'Kaynakta 100 mV tepe-tepe dalgalanma olsa 10 kΩ’lu devrede diyot uçlarında kaç mV görünür?',
        'Diyot ısınınca aynı akımda V_D azalır. Sıcaklık ölçer olarak kullanılabilir mi?',
      ],
      answers: [
        `(12 − 0,7)/10 kΩ = 1,13 mA; hata ${pct((100 * (d12.Id - 1.13e-3)) / d12.Id)}. Gerçek V_D 0,613 V olduğu hâlde kaynak büyük olduğu için fark önemsizdir.`,
        `ΔV = n·V_T·ln(${f(d100.Id * 1000, 1)}/${f(d12.Id * 1000, 2)}) = 0,0491·${f(Math.log(d100.Id / d12.Id), 2)} = ${f(NVT * Math.log(d100.Id / d12.Id), 3, 'V')}.`,
        `r_d/(R + r_d)·100 mV = ${f((NVT / d12.Id / (10000 + NVT / d12.Id)) * 100, 2, 'mV')}: diyot dalgalanmayı 230 kat dolayında bastırır, basit bir gerilim sabitleyici gibi davranır.`,
        'Evet. Sabit akımda V_D her derecede yaklaşık 2 mV düşer; işlemcilerin içindeki sıcaklık algılayıcıları bu yöntemi kullanır.',
      ],
      extend: [
        'İki diyodu seri bağlayıp toplam düşümü ve r_d’yi ölç.',
        'Aynı ölçümü kırmızı LED ve Schottky diyotla yapıp üç eğriyi yarı logaritmik kâğıtta karşılaştır.',
        'Kaynak yerine sinyal jeneratörü (üçgen dalga) ve osiloskop kullanıp I–V eğrisini tek ekranda çıkar.',
      ],
    },
    uses: [
      'Doğrultucu kayıplarının ve soğutucu gereksiniminin hesabı (akım × V_D).',
      'Güneş paneli hücrelerinin eşdeğer devresi aynı üstel diyot denklemiyle kurulur.',
      'Ses ve radyo devrelerinde diyodun dinamik direnci, akımla ayarlanan zayıflatıcı olarak kullanılır.',
    ],
    extend: [
      'Yük doğrusunu ve üstel eğriyi aynı grafikte çizip kesişimi 0,01 mA duyarlıkla bul.',
      'Yarıya bölme (bisection) yöntemiyle çalışma noktası bulan kısa bir program yaz; yineleme sayısını Newton yöntemiyle karşılaştır.',
      'Seri direnci de (r_s) içeren modelde yüksek akımda eğrinin nasıl doğrusallaştığını göster.',
    ],
  },

  'l17-kirpici': {
    lab: {
      aim: 'Girişi 8 V tepeye, V_bias’ı 2 V’a ayarlayıp kırpıcının üst ve alt sınırını ölçmek; sınırların diyot akımıyla neden biraz kaydığını hesaplamak.',
      theory: [
        'Çıkış V_bias + V_D1’i aşmak isteyince D1 iletir ve fazlasını R üstlenir; çıkış −V_D2’nin altına inmek isteyince D2 iletir. Arada iki diyot da kesimdedir, çıkış girişi izler.',
        'Diyot iletirken akım i = (v_giriş − v_çıkış)/R’dir. Tepede en büyük olduğundan V_D de orada en büyüktür: kırpılan uç tam düz değil, hafif kamburdur.',
        'Kuramsal düzey, 0,7 V yerine V_D = n·V_T·ln(i/I_S + 1) ile yinelenerek bulunur. Dirence jeneratörün 50 Ω’u eklenir: 1050 Ω.',
        'V_bias yalnız üst sınırı kaydırır. Üst ve alt sınır farklı olduğundan çıkışın ortalaması sıfır değildir; kırpıcı DC bileşen üretir.',
      ],
      design: [
        ['Büyüklük', 'Değer', 'Nasıl seçildi'],
        ['Üst kırpma düzeyi', f(cUp.v, 2, 'V'), 'V_bias (2 V) + V_D(5,1 mA)'],
        ['Alt kırpma düzeyi', f(-cDn.v, 2, 'V'), '−V_D(7,0 mA)'],
        ['R', '1 kΩ', 'tepe akımını 1N4148’in sürekli sınırının (tipik 200 mA) çok altında tutar'],
      ],
      procedure: [
        'Sinyal jeneratörünün genliğini 8 V (tepe), V_bias’ı 2 V yap ve simülasyonu çalıştır.',
        'Osiloskop panelinden CH2’nin Vpp ve Vmaks değerlerini oku; en küçük değeri ikisinin farkından bul.',
        'CH1’in tepesindeki CH1 − CH2 farkını ölçüp 1 kΩ’a böl: D1’in tepe akımı.',
        'Bu akımı V_D formülüne koyarak üst sınırı hesapla ve ölçümle karşılaştır.',
        'Genliği 1 V’a indir. Üstte kırpma olmadığını, altta ise hâlâ −0,6 V dolayında kesildiğini gör; nedenini yaz.',
        'Genliği yeniden 8 V, R’yi 10 kΩ yap; kırpma düzeylerinin neden biraz düştüğünü diyot akımıyla açıkla.',
      ],
      expected: [
        ['Ölçüm', 'Kuram', 'Simülasyon'],
        ['CH2 Vmaks (8 V tepe, V_bias = 2 V)', f(cUp.v, 2, 'V'), '2,69 V'],
        ['CH2 en küçük değer', f(-cDn.v, 3, 'V'), '−0,702 V'],
        ['CH2 tepe-tepe', f(cUp.v + cDn.v, 2, 'V'), '3,39 V'],
        ['D1 tepe akımı', f(cUp.i * 1000, 2, 'mA'), '5,06 mA'],
      ],
      errors: [
        'V_bias kaynağı ters bağlanır → D1’in katodu −2 V’a iner, iki diyot birden iletir ve yüksek akım çeker → V_bias’ın + ucu D1’in katoduna gider.',
        'D2 de D1 ile aynı yönde takılır → çıkışın eksi yarısı hiç kesilmez, −8 V’a yaklaşır → D2’nin katodu çıkışa, anodu toprağa bakmalı.',
        'R kısa devre edilir ya da unutulur → çıkış yine kırpılır ama akımı yalnız 50 Ω sınırlar, jeneratör ve diyot ısınır → seri direnci yerine koy.',
        'Çıkışın ortalaması sıfır sayılıp Vpp ikiye bölünür → sınırlar ±1,7 V sanılır → ekranın sıfır çizgisini esas al, üst ve alt sınırı ayrı oku.',
      ],
      questions: [
        'Üst sınır neden tam 2,7 V değil 2,69 V?',
        'V_bias = 2 V iken bir periyodun yüzde kaçında D1 iletir?',
        'Kırpıcı, kare dalgaya yakın bir çıkış verir. Bu, sinyale hangi yeni frekansları ekler?',
        'Bu devreyle 0–5 V dışına çıkmayan bir analog giriş koruması yapmak istersen neyi değiştirirsin?',
      ],
      answers: [
        `5,06 mA’de 1N4148’in düşümü ${f(vdOf(cUp.i), 3, 'V')}’tur; 0,7 V ancak ${f(cDn.i * 1000, 1, 'mA')} dolayında görülür (alt sınırdaki akım).`,
        `Diyot, giriş yaklaşık 2,6 V’u aşınca iletmeye başlar: sin θ = 2,6/8, θ = ${f((Math.asin(2.6 / 8) * 180) / Math.PI, 0)}°. İletim açısı 180 − 2·${f((Math.asin(2.6 / 8) * 180) / Math.PI, 0)} derece, yani periyodun ${pct(((180 - (2 * Math.asin(2.6 / 8) * 180) / Math.PI) / 360) * 100, 0)} kadarı.`,
        'Asimetrik kırpma hem tek hem çift harmonikleri (100, 150, 200 Hz …) ve bir DC bileşeni ekler; simetrik olsaydı yalnız tek harmonikler eklenirdi.',
        'D1’in katodunu +5 V’a, D2’nin anodunu toprağa bağlarım. Sınırlar yaklaşık 5,7 V ve −0,7 V olur; Schottky diyotla 5,3 V ve −0,3 V’a daraltılır.',
      ],
      extend: [
        'D1 ve D2’yi iki Zener diyotla (sırt sırta) değiştirip dış kaynak kullanmadan ±5 V dolayında sınırlayıcı yap.',
        'Seri kondansatör ekleyip devreyi kenetleyiciye çevir ve çıkışın tepe-tepe değerini girişle karşılaştır.',
      ],
    },
    uses: [
      'Mikrodenetleyici girişlerindeki koruma diyotları, gerilimi besleme hatlarına kırpar.',
      'Elektro gitar bozulma (overdrive) pedalları sesi iki yönlü diyot kırpıcıyla sertleştirir.',
      'Yıldırım ve anahtarlama darbelerine karşı TVS diyotları aynı ilkeyle, yüksek güçte çalışır.',
    ],
    extend: [
      'Aktarım eğrisini (v_çıkış–v_giriş) çiz; üç bölgenin eğimlerini r_d’yi hesaba katarak yaz.',
      'Op-amp’lı hassas kırpıcıda diyot düşümünün etkisinin neden açık çevrim kazancına bölündüğünü araştır.',
      'V_bias 2 V’ta kalırken giriş 20 V tepeye çıkarılırsa R’nin gücü ne olmalı? Hesapla.',
    ],
  },

  'l17-bjt-kutup': {
    lab: {
      aim: 'R_E’yi 1 kΩ yaparak kutuplamanın Q noktasını yeniden hesaplamak ve ölçmek; transistör BC547’den 2N2222’ye değişince akımın neredeyse hiç oynamadığını göstermek.',
      theory: [
        'R1 ve R2, bazdan bakınca V_th gerilimli ve R_th = R1‖R2 ≈ 3,87 kΩ dirençli tek bir kaynak gibi görünür.',
        'Baz çevresinde KGY: V_th = I_B·R_th + V_BE + (β + 1)·I_B·R_E. Emetör direnci baza (β + 1) kat büyümüş görünür.',
        '(β + 1)·R_E ≫ R_th ise I_C ≈ (V_th − V_BE)/R_E olur; β denklemden düşer. R_E = 1 kΩ’da bu oran BC547 için 65, 2N2222 için 39’dur.',
        'V_BE = V_T·ln(I_C/I_S) olduğundan transistör türü yalnız 10–20 mV’luk fark getirir.',
        'V_CE = 12 V − I_C·R_C − V_E. Akım azaldıkça V_CE büyür: çalışma noktası kesime doğru kayar.',
      ],
      procedure: [
        'V_th ve R_th’yi bul; R_E = 1 kΩ için I_C’yi iki yinelemeyle hesapla (ilk V_BE tahmini 0,66 V).',
        'R_E’yi 1 kΩ yap; I_C ampermetresini ve V_CE voltmetresini oku.',
        'R_E’ye tıklayıp gerilimini (V_E) oku. R2’nin gerilimi V_B’dir; V_B − V_E farkından V_BE’yi bul ve tahmininle karşılaştır.',
        'Transistörün modelini 2N2222 yap. I_C’nin değişimini yüzde olarak yaz.',
        'R_C’yi 4,7 kΩ yap; I_C neredeyse sabitken V_CE’nin düştüğünü gör. Doyuma ne kadar kaldığını belirt.',
        'Yük doğrusunu (12 V, 12 V/(R_C + R_E)) çizip iki Q noktasını üzerine işaretle.',
      ],
      expected: [
        ['Ölçüm', 'Kuram', 'Simülasyon'],
        ['I_C (BC547, R_E = 1 kΩ)', f(q1k.Ic * 1000, 2, 'mA'), '1,42 mA'],
        ['V_CE (BC547, R_E = 1 kΩ)', f(q1k.Vc - q1k.Ve, 2, 'V'), '7,45 V'],
        ['I_C (2N2222, R_E = 1 kΩ)', f(q1k2.Ic * 1000, 2, 'mA'), '1,42 mA'],
        ['V_E (2N2222, R_E = 1 kΩ)', f(q1k2.Ve, 2, 'V'), '1,43 V'],
      ],
      errors: [
        'R1 ile R2 yer değiştirir → baz 9 V dolayına çıkmak ister, transistör doyar ve V_CE 0,2 V’un altına iner → büyük direnç (22 kΩ) beslemeye, küçük direnç toprağa gider.',
        'Kollektör ile emetör ters bağlanır → I_C çok küçük kalır (ters çalışmada β birkaç birimdir) → parçanın pin adlarına bak.',
        'V_BE hesaba katılmaz → I_C ölçülenden yaklaşık yarı yarıya büyük bulunur → R_E’nin gerilimi V_th değil, V_th − V_BE’dir.',
        'Voltmetre kollektör ile toprak arasına bağlanır → 7,45 V yerine 8,9 V okunur → V_CE için − uç emetörde olmalı.',
      ],
      questions: [
        'Bölücüden geçen akım baz akımının kaç katıdır? Bu oran neden büyük tutulur?',
        'β 250’den 150’ye düştüğü hâlde I_C neden neredeyse hiç azalmadı?',
        'V_BE sıcaklıkla derecede 2 mV düşer. 50 °C ısınmada I_C yaklaşık ne kadar artar?',
        'Bu Q noktasında kollektör en çok kaç volt tepe simetrik salınım yapabilir?',
        'Transistörün harcadığı güç kaç mW’tır?',
      ],
      answers: [
        `Bölücü 12/26,7 kΩ = 0,45 mA, I_B = ${f((q1k.Ic / 250) * 1e6, 1, 'µA')}: yaklaşık ${f(0.45e-3 / (q1k.Ic / 250), 0)} kat. Oran büyük olunca baz akımındaki değişim baz gerilimini kaydıramaz.`,
        'Asıl neden R_E’nin geri beslemesidir: akım azalmak isteyince V_E düşer, V_BE açılır. Ayrıca 2N2222’nin I_S’si iki kat büyük olduğundan V_BE’si 18 mV küçüktür; bu, artan baz akımının R_th’deki düşümünü rastlantıyla karşılar.',
        `ΔV_E ≈ 0,1 V, ΔI_C ≈ 0,1 V/1 kΩ = 0,1 mA: yaklaşık ${pct((100 * 0.1) / (q1k.Ic * 1000), 0)}. R_E olmasaydı aynı ısınma akımı kat kat büyütürdü.`,
        `Yukarı: I_C·R_C = ${f(q1k.Ic * 2200, 1, 'V')}; aşağı: V_CE − 0,2 ≈ ${f(q1k.Vc - q1k.Ve - 0.2, 1, 'V')}. Küçüğü belirler: ${f(q1k.Ic * 2200, 1, 'V')} tepe.`,
        `P ≈ V_CE·I_C = ${f((q1k.Vc - q1k.Ve) * q1k.Ic * 1000, 1, 'mW')}: BC547’nin 500 mW’lık sınırının çok altında.`,
      ],
      extend: [
        'R_E’yi 220 Ω, 680 Ω, 1 kΩ, 2,2 kΩ yapıp model değişiminin I_C’ye etkisini yüzde olarak tabloya yaz.',
        'R2’ye seri bir diyot ekle; V_BE’nin sıcaklıkla değişmesini nasıl telafi ettiğini açıkla.',
        'R_C yerine LED + direnç koyarak devreyi sabit akım kaynağına çevir ve besleme 9–15 V arasında değişirken akımı ölç.',
      ],
    },
    uses: [
      'Ses ön yükselteçlerinin ve sensör yükselteçlerinin çalışma noktası bu devreyle kurulur.',
      'Sabit akımlı LED sürücülerde emetör direnci akımı belirler.',
      'Elektronik onarımında V_E ölçüp R_E’ye bölmek, kollektör akımını devreyi bozmadan bulmanın hızlı yoludur.',
    ],
    extend: [
      'Kararlılık katsayısı S = ΔI_C/ΔI_CBO ifadesini bu devre için türetip R_E = 0 ile karşılaştır.',
      'Direnç toleransları %5 iken I_C’nin en kötü durum aralığını hesapla.',
      'Aynı Q noktasını kollektör geri beslemeli kutuplamayla kur ve iki yöntemi karşılaştır.',
    ],
  },

  'l17-ce': {
    lab: {
      aim: 'R_E = 1 kΩ’da çalışan ortak emetörlü katın kazancını baypaslı ve baypassız ölçmek; g_m’yi ölçülen I_C’den hesaplayıp kazancı önceden kestirmek.',
      theory: [
        'R_E büyüyünce I_C azalır; g_m = I_C/V_T de aynı oranda azalır. Kazancı yalnız R_C değil çalışma noktası da belirler.',
        'Baypas kapalıyken emetör, 500 Hz’de yalnız 0,3 Ω reaktans üzerinden topraktadır: |A_v| = g_m·R_C.',
        'Baypas açıkken R_E, girişe seri bir geri besleme olur: |A_v| = α·R_C/(R_E + 1/g_m), α = β/(β + 1).',
        'Kollektörün DC gerilimi 12 V − I_C·R_C’dir. CH2’deki dalga bu DC düzeyin üstüne binmiş görünür; kazanç için Vpp kullanılır.',
        'Giriş 4 mV tepedir; V_T’nin (26 mV) altında kaldığı için üstel eğri doğrusala yakındır. Katın giriş direnci jeneratörün 50 Ω’unu hafifçe yükler: CH1’de 8 mV yerine yaklaşık 7,8 mV tepe-tepe görülür.',
      ],
      design: [
        ['Büyüklük', 'Değer', 'Nasıl seçildi'],
        ['I_C (R_E = 1 kΩ)', f(q1k.Ic * 1000, 2, 'mA'), 'kutuplama denkleminden'],
        ['g_m', f(q1k.gm * 1000, 0, 'mS'), 'I_C/25,85 mV'],
        ['1/g_m', f(1 / q1k.gm, 1, 'Ω'), 'R_E’nin yanında küçük; baypassız kazancı oran belirler'],
      ],
      procedure: [
        'R_E’yi 1 kΩ yap; Baypas anahtarı kapalıyken bir saniye kadar bekle (1000 µF dolsun).',
        'Osiloskop panelinden CH1 ve CH2’nin Vpp değerlerini oku ve oranını al.',
        'CH2’nin en büyük ve en küçük değerlerinin ortasını bul: kollektörün DC gerilimi. Buradan I_C’yi ve g_m’yi hesapla.',
        'Hesaplanan g_m·R_C’yi ölçülen kazançla karşılaştır.',
        'Baypas anahtarını aç; dalga oturunca kazancı yeniden ölç ve R_C/(R_E + 1/g_m) ile karşılaştır.',
        'Baypas açıkken jeneratörü 200 mV tepeye çıkar: çıkış hâlâ düzgün sinüstür. Anahtarı kapatınca dalganın nasıl bozulduğunu gör.',
      ],
      expected: [
        ['Ölçüm', 'Kuram', 'Simülasyon'],
        ['Kazanç, baypaslı (R_E = 1 kΩ)', f(av1k, 0), '120'],
        ['CH2 tepe-tepe, baypaslı', f((av1k * 0.008 * rin1k) / (rin1k + 50), 2, 'V'), '0,94 V'],
        ['Kazanç, baypassız (R_E = 1 kΩ)', f(avNo, 2), '2,15'],
        ['Kollektör DC gerilimi (R_E = 1 kΩ)', f(q1k.Vc, 2, 'V'), '8,85 V'],
      ],
      errors: [
        'Kazanç, simülasyon başlar başlamaz ölçülür → çıkış yukarı aşağı kayar, kazanç yanlış bulunur → 1000 µF ve 10 µF dolana dek yaklaşık 1 s bekle.',
        'C_E ters bağlanır → gerçekte ısınıp şişer → + uç emetör tarafında, − uç toprakta olmalı.',
        'Giriş kuplaj kondansatörü kaldırılıp jeneratör doğrudan baza bağlanır → jeneratörün 0 V DC çıkışı bazı aşağı çeker, transistör kesilir ve CH2 12 V’ta düz çizgi olur → C_giriş’i yerine koy.',
        'Genlik 4 mV yerine 4 V yazılır → çıkış iki uçta kırpılır → küçük sinyal koşulu için birkaç mV kullan.',
      ],
      questions: [
        'Baypassız kazanç neden R_C/R_E = 2,2 değil 2,15?',
        'Baypaslı kazanç sıcaklıktan etkilenir, baypassız kazanç neredeyse etkilenmez. Neden?',
        'Katın giriş direnci baypaslı ve baypassız durumda kaç kΩ’dur?',
        'Çıkışa 2,2 kΩ’luk bir yük (kuplaj kondansatörüyle) bağlanırsa baypaslı kazanç ne olur?',
        'Hoparlörü doğrudan kollektöre bağlamak neden iyi sonuç vermez?',
      ],
      answers: [
        `Paydada 1/g_m = ${f(1 / q1k.gm, 1, 'Ω')}, payda α = 250/251 vardır: 2200·0,996/1018,2 = ${f(avNo, 2)}.`,
        'g_m = I_C/V_T, hem V_T hem I_C üzerinden sıcaklığa bağlıdır. Baypassız kazancı iki direncin oranı belirler; dirençler sıcaklıkla çok az değişir.',
        `r_π = β/g_m = ${f(250 / q1k.gm / 1000, 2, 'kΩ')}. Baypaslı: 3,87 kΩ‖r_π = ${f(rin1k / 1000, 2, 'kΩ')}. Baypassız: 3,87 kΩ‖(r_π + 251 kΩ) ≈ ${f(par(22000, 4700, 250 / q1k.gm + 251000) / 1000, 1, 'kΩ')}.`,
        `R_C‖R_yük = 1,1 kΩ olduğundan yarıya iner: ${f(av1k / 2, 0)} dolayı.`,
        '8 Ω, R_C’ye paralel gelir ve kazancı 1’in altına düşürür; ayrıca DC akım bobinden geçer. Araya akım kuvvetlendiren bir kat (emetör izleyici) konur.',
      ],
      extend: [
        'R_E’yi 100 Ω (baypassız) + 910 Ω (baypaslı) olarak ikiye böl; ara bir kazanç ve daha az bozulma elde et.',
        'Frekansı 20 Hz’e indirip C_E ve C_giriş’in kazancı nasıl düşürdüğünü Bode taramasıyla göster.',
        'Çıkışa emetör izleyici ekle ve 220 Ω yük altında kazancı iki durumda karşılaştır.',
      ],
    },
    uses: [
      'Mikrofon ve elektro gitar ön yükselteçlerinin ilk katı.',
      'Radyo frekans katlarında R_C yerine rezonans devresi konarak yalnız bir frekans yükseltilir.',
      'Op-amp ve ses entegrelerinin içindeki kazanç katları, R_C yerine akım kaynağı kullanan ortak emetörlü katlardır.',
    ],
    extend: [
      'Hibrit-π modelle giriş ve çıkış direncini de içeren küçük sinyal eşdeğerini çiz ve kaynak direnci 1 kΩ iken toplam kazancı bul.',
      'Üstel eğriyi üçüncü dereceye kadar açıp 4 mV ve 20 mV girişte ikinci harmonik bozulmayı kestir.',
      'Yüksek frekans sınırını belirleyen Miller kapasitesini C_bc = 3 pF (tipik) alarak hesapla.',
    ],
  },

  'l17-mosfet': {
    lab: {
      aim: 'R_S = 1 kΩ yapılan 2N7000 katında I_D’yi ikinci derece denklemden bulmak, kaynak ucu geriliminden doğrulamak ve kazancın azalan g_m ile nasıl küçüldüğünü ölçmek.',
      theory: [
        'Kapıdan akım geçmez; V_G’yi yalnız R1–R2 bölücüsü belirler ve R_S değişince V_G değişmez.',
        'Doymada I_D = (k/2)·(V_GS − V_th)², V_GS = V_G − I_D·R_S. Yerine konunca I_D için ikinci derece denklem çıkar; V_GS < V_th veren kök atılır.',
        'V_ov = V_GS − V_th; g_m = k·V_ov = 2·I_D/V_ov. Akım yarıya inince g_m yarıya değil 1/√2’ye iner.',
        'Baypaslı katta |A_v| = g_m·R_D. Akaçtaki sinyal girişe göre ters fazdadır.',
        'Doyma koşulu V_DS ≥ V_ov’dur; burada V_DS birkaç volt, V_ov ise 0,15 V’un altında olduğundan rahat sağlanır.',
      ],
      design: [
        ['Büyüklük', 'Değer', 'Nasıl seçildi'],
        ['V_ov (R_S = 1 kΩ)', f(vov1k, 3, 'V'), '√(2·I_D/k), k = 0,3 A/V²'],
        ['g_m', f(0.3 * vov1k * 1000, 0, 'mS'), 'k·V_ov'],
        ['V_DS', f(12 - 2 * 1000 * id1k, 2, 'V'), '12 V − I_D·(R_D + R_S)'],
      ],
      procedure: [
        'R_S = 1 kΩ için ikinci derece denklemi çöz; geçerli kökü seç, öteki kökün neden atıldığını yaz.',
        'Devrede R_S’yi 1 kΩ yap, jeneratör genliği 0 V kalsın. Kondansatörler dolsun diye bir saniye kadar bekle, sonra ampermetreyi oku.',
        'R_S’ye tıklayıp gerilimini oku (V_S); V_S/1 kΩ ile ampermetreyi karşılaştır.',
        'Jeneratör genliğini 10 mV yap; CH2 ve CH1’in Vpp oranını hesapla.',
        'V_G − V_S − 2,1 V işleminden V_ov’u, oradan g_m’yi bul; g_m·R_D ile ölçülen kazancı karşılaştır.',
        'R_S’ye paralel 1000 µF kondansatörü sök; kazancın R_D/(R_S + 1/g_m) değerine, yani 1’in altına düştüğünü göster.',
      ],
      expected: [
        ['Ölçüm', 'Kuram', 'Simülasyon'],
        ['I_D (R_S = 1 kΩ)', f(id1k * 1000, 2, 'mA'), '2,64 mA'],
        ['Kaynak ucu gerilimi V_S (R_S = 1 kΩ)', f(id1k * 1000, 2, 'V'), '2,63 V'],
        ['Kazanç, baypaslı (R_S = 1 kΩ)', f(0.3 * vov1k * 1000, 1), '39,9'],
      ],
      errors: [
        'Denklemin yanlış kökü seçilir → I_D büyük, V_GS < 2,1 V çıkar; bu gerilimde transistör zaten kesimdedir → V_GS’yi denetleyip geçerli kökü al.',
        'Kapı gerilimi 10 MΩ iç dirençli bir voltmetreyle ölçülür → 405 kΩ’luk bölücü yüklenir, V_G %4 düşük okunur ve I_D de azalır → V_S’yi ölç, V_G’yi hesapla.',
        'Akaç ile kaynak ucu ters bağlanır → gövde diyodu iletir, akım kapıdan bağımsız akar → pin adlarını denetle.',
        'Genlik 10 mV yerine 1 V yapılır → çıkış iki uçta kırpılır, kazanç küçük görünür → v_gs, 2·V_ov’un çok altında kalmalı.',
      ],
      questions: [
        'Ölçülen I_D neden hesaptan biraz büyüktür?',
        'Aynı akımda (2,6 mA) bir BJT’nin g_m’si kaç mS olurdu? Kazanç açısından hangisi üstündür?',
        'V_th üretimde 2,1 V yerine 1,6 V çıkarsa I_D ne olur?',
        'R_S kısa devre edilseydi transistör doyma bölgesinde kalabilir miydi?',
        'Neden R1 ve R2 megaohm düzeyinde seçilebiliyor?',
      ],
      answers: [
        'Kanal boyu modülasyonu: V_DS arttıkça akım yüzde birkaç artar (λ = 0,01 1/V). Denklemde bu terim yoktur; R_S’nin geri beslemesi farkı ayrıca küçültür.',
        `I_C/V_T = 2,6 mA/25,85 mV ≈ ${f(2.6 / 0.02585, 0, 'mS')}: MOSFET’in ${f(0.3 * vov1k * 1000, 0, 'mS')} değerinin 2,5 katı. BJT aynı akımda daha çok kazanç verir, MOSFET ise giriş akımı istemez.`,
        `V_G − V_th 0,5 V artar; bu artışın neredeyse tamamı R_S’de görünür ve I_D yaklaşık 0,5 mA artıp ${f(solve((i) => (VG5 - 1.6 - 1000 * i > 0 ? i - 0.15 * (VG5 - 1.6 - 1000 * i) ** 2 : 1), 0, 0, 0.0032) * 1000, 1, 'mA')} olur.`,
        'Hayır. Kare yasası bir amperin üstünde akım ister, oysa R_D en çok 12 V/1 kΩ = 12 mA geçirir. V_DS sıfıra yaklaşır, transistör kapalı anahtar gibi davranır ve yükseltmez.',
        'Kapı akımı sıfıra yakındır, bölücü yüklenmez. Büyük dirençler hem kaynağı az yükler hem giriş direncini yüksek tutar.',
      ],
      extend: [
        'R_S’yi 220 Ω’dan 2,2 kΩ’a değiştirip g_m–√I_D grafiğini çiz; doğru çıktığını göster.',
        'Akaç direncini 2,2 kΩ’a çıkarıp kazancın ve V_DS’nin nasıl değiştiğini ölç; doyma koşulunun bozulduğu R_D’yi hesapla.',
        'Aynı kapı geriliminde V_th ve k değerlerini Özellikler’den değiştirip üretim dağılımının akıma etkisini tabloya yaz.',
      ],
    },
    uses: [
      'Elektret mikrofon kapsüllerinin içindeki FET, çok yüksek dirençli kapsülü kabloya uydurur.',
      'Sayısal–analog tümleşik devrelerde kazanç katları neredeyse hep MOSFET’lidir.',
      'pH ve gaz sensörü yükselteçlerinde akım çekmeyen MOSFET ya da CMOS giriş kullanılır.',
    ],
    extend: [
      'g_m/I_D oranını V_ov’un fonksiyonu olarak yazıp düşük güçlü tasarımda neden önemli olduğunu açıkla.',
      'Kanal boyu modülasyonunu denkleme katıp I_D’yi yeniden çöz; ölçümle farkın kapandığını göster.',
      'Alt kesim frekansını belirleyen kondansatörü (C_giriş mi, C_S mi) hesapla; köşeyi 20 Hz’e getirecek değerleri seç.',
    ],
  },
};

// ---------------------------------------------------------------- seviye 18
const sk = (C1, C2) => ({ f0: 1 / (2 * Math.PI * 1e4 * Math.sqrt(C1 * C2)), Q: Math.sqrt(C1 * C2) / (2 * C2) });
const skF = sk(100e-9, 10e-9);
const skG = (fr) => {
  const u = fr / skF.f0;
  return 1 / Math.hypot(1 - u * u, u / skF.Q);
};
const beta = 4.7 / 14.7;
const oscT = relaxPeriod(1e4, 1e-6, beta);
const oscHigh = 0.01 * Math.log((VSAT_H - beta * VSAT_L) / (VSAT_H * (1 - beta)));

const L18 = {
  'l18-opamp': {
    lab: {
      aim: 'R_f = 22 kΩ ile kazancı −2,2 yapılan eviricide iki altın kuralı (girişe akım yok, V− ≈ V+) akım ve gerilim ölçerek sınamak; çıkış doyunca ikinci kuralın nasıl bozulduğunu göstermek.',
      theory: [
        'Negatif geri besleme varken op-amp çıkışını V− ile V+ eşitlenene dek değiştirir. V+ toprağa bağlı olduğundan V− de sıfıra yakın kalır (sanal toprak).',
        'Girişe akım girmediği için R_g’den gelen akımın tamamı R_f’den geçer: I = v_g/R_g, v_ç = −I·R_f = −v_g·R_f/R_g.',
        'Çıkış besleme sınırlarını aşamaz. LM358 modeli ±9 V beslemede en çok +7,5 V ve en az −8,98 V verir; sınıra varınca geri besleme dengeyi kuramaz.',
        'Doymuş durumda op-amp denklemden çıkar; V−, R_g ve R_f’den oluşan bölücüyle bulunur: V− = (v_g·R_f + v_ç·R_g)/(R_g + R_f).',
      ],
      design: [
        ['Büyüklük', 'Değer', 'Nasıl seçildi'],
        ['Kazanç', '−2,2', '−R_f/R_g = −22 kΩ/10 kΩ'],
        ['Doğrusal kalan en büyük v_g', f(-VSAT_L / 2.2, 2, 'V'), '8,98 V/2,2'],
        ['R_g akımı (v_g = 1,5 V)', '150 µA', '1,5 V/10 kΩ'],
      ],
      procedure: [
        'Simülasyonu çalıştır; R_f’yi 22 kΩ, v_g kaynağını 1,5 V yap.',
        'v_çıkış voltmetresini işaretiyle oku.',
        'R_g’ye, sonra R_f’ye tıkla; Özellikler’deki akımları karşılaştır. Eşit çıkmaları birinci kuralın kanıtıdır.',
        'V− voltmetresini oku ve v_g’nin yanında ne kadar küçük olduğunu yaz.',
        'v_g’yi 5 V yap. Kazançtan beklenen çıkışı hesapla, sonra gerçek çıkışı oku.',
        'Aynı anda V− voltmetresine bak; sıfırdan ayrıldığını gör ve bölücü formülüyle doğrula.',
        'v_g’yi 0,5 V’luk adımlarla azaltıp V−’nin yeniden sıfıra döndüğü gerilimi bul.',
      ],
      expected: [
        ['Ölçüm', 'Kuram', 'Simülasyon'],
        ['v_çıkış (R_f = 22 kΩ, v_g = 1,5 V)', f(-1.5 * 2.2, 2, 'V'), '−3,30 V'],
        ['R_g akımı', f(150, 0, 'µA'), '150 µA'],
        ['R_f akımı', f(150, 0, 'µA'), '150 µA'],
        ['v_çıkış, doymuş (v_g = 5 V)', f(VSAT_L, 2, 'V'), '−8,97 V'],
        ['V−, doymuş (v_g = 5 V)', f((5 * 22 + VSAT_L * 10) / 32, 3, 'V'), '0,634 V'],
      ],
      errors: [
        'IN1+ ile IN1− yer değiştirir → geri besleme pozitif olur, çıkış ±sınırda takılı kalır → R_g ve R_f IN1− ucunda birleşmeli, IN1+ toprağa gitmeli.',
        'GND ucu −9 V yerine toprağa bağlanır → eksi çıkış istenince çıkış 0 V’ta kalır → tek beslemede evirici çalışmaz; −9 V hattını bağla.',
        'R_f çıkarılır → geri besleme yoktur, en küçük girişte bile çıkış doyar → direnci ve uçlarını denetle.',
        'Çıkış doyduğu hâlde kazanç formülü kullanılır → −11 V beklenir, −8,97 V okunur → önce V−’ye bak; sıfırdan farklıysa devre doğrusal değildir.',
      ],
      questions: [
        'v_g = 5 V iken op-amp doymasaydı çıkış kaç V olurdu? Eksik kalan gerilim nereye gitti?',
        'Eviricinin giriş direnci kaç kΩ’dur? 10 kΩ iç dirençli bir sensör bağlanırsa kazanç ne olur?',
        'v_g = 1,5 V’ta V− neden tam sıfır değil, 0,3 mV dolayındadır?',
        'Çıkışa 1 kΩ yük bağlanırsa v_çıkış değişir mi?',
        'Evirici yapıyla kazancın mutlak değeri 1’den küçük yapılabilir mi?',
      ],
      answers: [
        '−11 V olurdu. Aradaki 2 V, V−’nin sıfırdan 0,634 V’a çıkmasıyla karşılanır: R_g’nin ucundaki gerilim azalır, akım 500 µA yerine 437 µA olur.',
        'V− toprak gibi durduğundan giriş direnci R_g’dir: 10 kΩ. Sensörün 10 kΩ’u R_g’ye eklenir, kazanç −22/20 = −1,1’e iner. Araya gerilim izleyici konmalıdır.',
        'Açık çevrim kazancı sonlu olduğu için çıkışı oluşturacak küçük bir fark gerekir: |v_ç|/A. Kazanç sonsuza giderse V− sıfıra gider.',
        'Hayır, hemen hemen değişmez. Geri besleme çıkış direncini A·β kadar küçültür; 3,3 mA’lik yük akımı op-amp’ın sınırının içindedir.',
        'Evet: R_f, R_g’den küçük seçilir. Evirmeyen yapıda kazanç 1’in altına inemez.',
      ],
      extend: [
        'IN1+’yı topraktan ayırıp 1 V’luk kaynağa bağla; çıkışın v_ç = 1·(1 + R_f/R_g) − v_g·R_f/R_g olduğunu göster.',
        'Girişe sinyal jeneratörü bağlayıp 5 V tepe sinüste alt ve üst kırpma düzeylerinin neden farklı olduğunu osiloskopta gör.',
        'LM358’in boş yarısını gerilim izleyici yapıp v_g ile R_g arasına koy.',
      ],
    },
    uses: [
      'Ses karıştırıcılarında kanal kazancını ayarlayan katlar.',
      'Işık ölçerlerde fotodiyot akımını gerilime çeviren transempedans yükselteci, R_g’siz bir eviricidir.',
      'Endüstriyel ölçümde küçük sensör gerilimlerini ADC aralığına taşıyan uyarlama kartları.',
    ],
    extend: [
      'Sonlu A için kapalı çevrim kazancını −(R_f/R_g)/(1 + (1 + R_f/R_g)/A) olarak türetip A = 100 için hatayı bul.',
      'Giriş ofset gerilimi 2 mV olan bir op-amp’ta çıkışta kaç mV hata oluşur? Gürültü kazancı kavramını araştır.',
      'Dirençlerin %1 toleransla en kötü durumda kazancı ne kadar değiştirdiğini hesapla.',
    ],
  },

  'l18-toplayici': {
    lab: {
      aim: 'v₁, v₂ ve v_b’yi değiştirerek toplayıcının ağırlıklarını ve fark yükseltecinin yalnız farka baktığını doğrulamak; bir direnci %10 bozup ortak modun çıkışa nasıl sızdığını ölçmek.',
      theory: [
        'Sanal toprakta toplanan akımlar R_f’den geçer: v_ç = −(R_f/R₁·v₁ + R_f/R₂·v₂). R₂, R₁’in iki katı olduğundan v₂’nin ağırlığı yarıdır.',
        'Girişler birbirini etkilemez; çünkü her direncin öteki ucu 0 V’ta durur. v₂ değişince v₁’den çekilen akım değişmez.',
        'Fark yükseltecinde V+ = v_b·R_g2/(R_b + R_g2) olur ve V− bunu izler. Dört direnç eşitse v_ç = v_b − v_a.',
        'Ortak mod (v_a = v_b) çıkışta ancak dirençler tam eşleşmişse sıfırlanır. Geri besleme direnci R′ olursa v_ç = v_b·½·(1 + R′/R) − v_a·R′/R.',
        'Fark yükseltecinin v_a kaynağı toplayıcının v₁’idir; v₁’i değiştirince iki çıkış birden değişir.',
      ],
      procedure: [
        'v₁ = 2 V, v₂ = 3 V, v_b = 4 V yap; iki çıkış voltmetresini işaretiyle oku.',
        'R₂’ye tıklayıp akımını, sonra R₁’in akımını oku; toplamlarının R_f akımına eşit olduğunu denetle.',
        'v₁ = 5 V, v_b = 7 V yap (ikisine de 3 V eklendi). Fark çıkışının aynı kaldığını gör.',
        'v_b’yi 5 V yap: v_a = v_b. Fark çıkışı sıfıra yakın olmalı.',
        'Fark yükseltecinde OUT2 ile IN2− arasındaki direnci 10 kΩ’dan 11 kΩ’a çıkar; çıkışı yeniden oku.',
        'Direnci 10 kΩ’a döndür. v₁ ile v₂’yi 0 V ya da 4 V yaparak 2 bitlik DAC tablosunu (00, 01, 10, 11) çıkar.',
      ],
      expected: [
        ['Ölçüm', 'Kuram', 'Simülasyon'],
        ['Toplayıcı çıkışı (v₁ = 2 V, v₂ = 3 V)', f(-(2 + 3 / 2), 2, 'V'), '−3,50 V'],
        ['Fark çıkışı (v_a = 2 V, v_b = 4 V)', f(4 - 2, 2, 'V'), '2,00 V'],
        ['Fark çıkışı (v_a = 5 V, v_b = 7 V)', f(7 - 5, 2, 'V'), '2,00 V'],
        ['Fark çıkışı, 11 kΩ uyumsuz (v_a = v_b = 5 V)', f(5 * 0.5 * 2.1 - 5 * 1.1, 2, 'V'), '−0,25 V'],
      ],
      errors: [
        'R₁ ile R₂ karıştırılır → toplayıcı −4,0 V verir → 10 kΩ v₁’e, 20 kΩ v₂’ye ait olmalı.',
        'Fark yükseltecinin toprağa giden direnci unutulur → V+ = v_b olur, çıkış 2 V yerine 6 V çıkar → IN2+ ile toprak arasındaki 10 kΩ’u yerine koy.',
        'v₁ yalnız toplayıcıyı etkiler sanılır → fark çıkışındaki değişim açıklanamaz → v₁ aynı anda fark yükseltecinin v_a girişidir.',
        'Girişler büyütülünce çıkış beklenenden küçük kalır → toplam −8,98 V sınırına dayanmıştır → R_f’yi küçült ya da girişleri azalt.',
      ],
      questions: [
        'Ortak mod 5 V, sızıntı −0,25 V ise bu devrenin CMRR’si kaç dB’dir? (Fark kazancı ≈ 1,08)',
        'v₁ = 3,3 V, v₂ = 0 V, v_b = 4 V iken v₁ kaynağından toplam kaç mA çekilir? İki yükselteci de say.',
        '3 bitlik DAC için üçüncü dirence kaç kΩ gerekir? Yüksek bit sayısında bu yöntem neden zorlaşır?',
        'Çıkışın artı işaretli olması istenirse en az parçayla ne yapılır?',
      ],
      answers: [
        `Ortak mod kazancı 0,25/5 = 0,05. CMRR = 20·log₁₀(1,08/0,05) = ${f(20 * Math.log10(1.08 / 0.05), 0, 'dB')}: tek bir %10’luk uyumsuzluk bile reddi çok bozar.`,
        `Toplayıcı 3,3/10 kΩ = 0,33 mA çeker. Fark yükseltecinde V− = v_b/2 = 2 V olduğundan 1,3/10 kΩ = 0,13 mA eklenir: toplam ${f(0.46, 2, 'mA')}.`,
        '40 kΩ (R, 2R, 4R). Bit arttıkça direnç oranı 2ⁿ’e çıkar; en büyük bitin toleransı en küçük bitten büyük hata üretir. R–2R merdiveni yalnız iki değer kullanır.',
        'LM358’in boş yarısı kalmadığından ikinci bir op-amp ile kazancı −1 olan bir evirici eklenir ya da girişler evirmeyen toplayıcıya taşınır.',
      ],
      extend: [
        'v₁ yerine 1 kHz sinüs, v₂ yerine DC koyup sinyale düzey kaydırma ekle; osiloskopla göster.',
        'Fark yükseltecini bir Wheatstone köprüsünün iki orta ucuna bağla; köprü dengesizliğini çıkışta ölç.',
        'İki gerilim izleyici ekleyip girişleri yüklemeyen üç op-amp’lı ölçme yükselteci kur.',
      ],
    },
    uses: [
      'Ses miksajında kanalların tek hatta toplanması.',
      'Akım ölçmede şönt direncin iki ucundaki küçük farkın, yüksek ortak gerilim içinden ayrılması.',
      'EKG cihazlarında vücuttaki 50 Hz ortak gürültünün bastırılması.',
    ],
    extend: [
      'Dört direnci %1 toleranslı fark yükseltecinin en kötü durum CMRR’sini türet.',
      'R–2R merdivenli 4 bitlik DAC’ı aynı toplayıcının girişine bağlayıp 16 düzeyi hesapla.',
      'Fark yükseltecinin iki girişinin giriş dirençlerinin neden farklı olduğunu göster.',
    ],
  },

  'l18-integrator': {
    lab: {
      aim: 'R = 22 kΩ ve 250 Hz’de integratörün çıkış genliğini kare ve sinüs giriş için ölçmek; frekans yarıya inince genliğin iki katına çıktığını ve küçük bir R_p’nin integratörü bozduğunu göstermek.',
      theory: [
        'Sanal topraktan geçen v_g/R akımı C’yi doldurur: dv_ç/dt = −v_g/(R·C). Sabit girişte çıkış doğru parçası çizer.',
        'Kare girişte her yarı periyotta eğim yön değiştirir, çıkış üçgen olur: V_pp = V_g·(T/2)/(R·C).',
        'Sinüs girişte kazanç |H| = 1/(2π·f·R·C) olur ve çıkış 90° ileri kayar.',
        'R_p, C’ye paralel olduğu için integratörü alçak geçiren filtreye çevirir; zaman sabiti R_p·C, periyottan çok büyük kalmalıdır.',
        'Simülatör her periyodu 40 adıma böler. Üçgenin sivri tepeleri bu yüzden bir iki adım yuvarlanır ve kare giriş ölçümleri kuramdan %5 kadar küçük çıkar; sinüste fark %1’dir.',
      ],
      procedure: [
        'R’yi 22 kΩ, jeneratörü 250 Hz yap; osiloskopta zaman/bölmeyi 2 ms’ye getir.',
        'CH2’nin Vpp değerini oku. Üçgenin eğimini iki noktadan hesaplayıp V_g/(R·C) ile karşılaştır.',
        'Jeneratörün dalgasını Sinüs yap; Vpp’yi yeniden oku ve CH1’in tepe-tepesine oranla.',
        'Dalgayı Kare’ye döndürüp frekansı 125 Hz’e indir; genliğin iki katına çıktığını gör.',
        'Frekansı 250 Hz’e, R_p’yi 10 kΩ’a getir. Üçgenin kenarlarının bükülüp üstel biçim aldığını gözle ve Vpp’yi oku.',
        'R_p’yi 1 MΩ’a döndürüp aynı ölçümü 1 kHz’de yinele; genliğin frekansla ters orantısını grafiğe dök.',
      ],
      expected: [
        ['Ölçüm', 'Kuram', 'Simülasyon'],
        ['CH2 tepe-tepe, 250 Hz kare (R = 22 kΩ)', f(0.002 / 0.0022, 2, 'V'), '0,86 V'],
        ['CH2 tepe-tepe, 250 Hz sinüs (R = 22 kΩ)', f(2 / (2 * Math.PI * 250 * 0.0022), 2, 'V'), '0,57 V'],
        ['CH2 tepe-tepe, 125 Hz kare (R = 22 kΩ)', f(0.004 / 0.0022, 2, 'V'), '1,72 V'],
        ['CH2 tepe-tepe, 250 Hz kare (R_p = 10 kΩ)', f((20 / 22) * Math.tanh(1), 2, 'V'), '0,68 V'],
      ],
      errors: [
        'R_p unutulur → çıkış yavaşça kayıp −8,98 V ya da +7,5 V’ta yapışır → C’ye paralel 1 MΩ’u bağla.',
        'C birimi yanlış girilir (0,1 yerine 100 µF) → çıkış dümdüz görünür → değeri µF cinsinden 0,1 yaz.',
        'Frekans çok düşürülür (10 Hz) → üçgen besleme sınırlarında kesilip yamuğa döner → V_g·T/(2RC) değerini sınırlardan küçük tut.',
        'R ile C yer değiştirir → kare girişte çıkışta sivri iğneler görülür → bu türev alıcıdır; C geri besleme yolunda olmalı.',
      ],
      questions: [
        'R = 22 kΩ, C = 0,1 µF için üçgenin eğimi kaç V/ms’dir?',
        'Aynı tepe genlikte kare girişin çıkışı neden sinüsünkinden büyüktür?',
        'Kazancın 1 olduğu frekans (sinüs giriş) kaç Hz’dir?',
        'R_p = 10 kΩ iken DC kazanç kaçtır? 50 mV ofset çıkışı ne kadar kaydırır?',
        'Kare dalganın görev oranı %60 yapılırsa çıkışa ne olur?',
      ],
      answers: [
        `1 V/(22 kΩ·0,1 µF) = 1/2,2 = ${f(1 / 2.2, 3)} V/ms.`,
        `Kare dalga yarı periyot boyunca hep tepe değerindedir; sinüsün yarı periyot ortalaması tepenin 2/π’sidir. Oran 0,579/0,909 = 0,637 = 2/π.`,
        `f = 1/(2π·R·C) = ${f(1 / (2 * Math.PI * 0.0022), 1, 'Hz')}. Üstündeki frekanslar zayıflar, altındakiler büyür.`,
        '−R_p/R = −10/22 = −0,45. 50 mV yalnız 23 mV kayma yapar; R_p = 1 MΩ’da kazanç −45, kayma 2,3 V olurdu.',
        'Girişin ortalaması artık sıfır değildir (0,2 V). R_p üzerinden DC kazançla çarpılır ve çıkış −45·0,2 = −9 V’a kayıp doyar.',
      ],
      extend: [
        'R ile C’nin yerini değiştirip türev alıcı kur; üçgen girişten kare çıkış elde et.',
        'Üçgen çıkışı LM358’in ikinci yarısına (karşılaştırıcı) verip kare–üçgen üretecini tek entegreyle tamamla.',
        'Bode taramasıyla 100 Hz’in üstünde −20 dB/dekad eğimini doğrula; daha alçakta çıkışın neden doyduğunu açıkla.',
      ],
    },
    uses: [
      'Üçgen dalga ve PWM taşıyıcısı üreten fonksiyon üreteçleri.',
      'Analog PID denetleyicilerin I terimi.',
      'Enerji sayaçlarında ve yük (kulomb) ölçerlerde akımın zamanla toplanması.',
    ],
    extend: [
      'R_p’li integratörün transfer fonksiyonunu −(R_p/R)/(1 + s·R_p·C) olarak yaz ve köşe frekansının on katında hatayı hesapla.',
      'Kare giriş ve kayıplı integratör için V_pp = 2·V_g·(R_p/R)·tanh(T/(4·R_p·C)) ifadesini türet.',
      'Ofsetin sürüklediği çıkışı sıfırlayan bir boşaltma anahtarı (MOSFET) ekle ve zamanlamasını tasarla.',
    ],
  },

  'l18-sallenkey': {
    lab: {
      aim: 'C₁’i 100 nF yaparak Sallen–Key filtresini tepecikli (Q > 0,707) hâle getirmek; tepeciği, köşe frekansını ve üst banttaki söndürmeyi ölçüp transfer fonksiyonuyla karşılaştırmak.',
      theory: [
        'Birim kazançlı yapıda ω₀ = 1/(R·√(C₁·C₂)) ve Q = ½·√(C₁/C₂)’dir (R₁ = R₂ = R). C₁, çıkıştan ara düğüme pozitif geri besleme taşır.',
        'Q yalnız kondansatör oranına bağlıdır: C₁/C₂ büyüdükçe köşe çevresinde kazanç 1’i aşar ve tepecik oluşur.',
        '|H| = 1/√((1 − u²)² + (u/Q)²), u = f/f₀. f = f₀’da kazanç tam Q’ya eşittir.',
        'u ≫ 1 iken |H| ≈ 1/u²: frekans iki katına çıkınca kazanç dörtte bire iner (−12 dB/oktav). Bu eğim Q’dan bağımsızdır.',
      ],
      design: [
        ['Büyüklük', 'Değer', 'Nasıl seçildi'],
        ['f₀ (C₁ = 100 nF, C₂ = 10 nF)', f(skF.f0, 0, 'Hz'), '1/(2π·10 kΩ·√(C₁·C₂))'],
        ['Q', f(skF.Q, 2), '½·√(100/10)'],
        ['Tepe kazancı', f(skF.Q / Math.sqrt(1 - 1 / (4 * skF.Q ** 2)), 2), 'Q/√(1 − 1/(4Q²))'],
      ],
      procedure: [
        'C₁’i 100 nF (0,1 µF) yap; C₂ ve dirençler aynı kalsın. Yeni f₀ ve Q’yu hesapla.',
        'Jeneratörü 250 Hz’e ayarla, osiloskopta CH1 ve CH2’nin Vpp değerlerinden kazancı bul.',
        '503 Hz’e geç; kazancın 1’den büyük olduğunu gör ve Q ile karşılaştır.',
        '1006 Hz ve 2 kHz ölçümlerini yap; iki kazancın oranını al.',
        'Osiloskopta “Frekans taraması (Bode)” düğmesine basıp tepeciği ve −40 dB/dekad eğimini tek eğride gör.',
        'Jeneratörü kare dalgaya alıp 50 Hz yap; tepecikli filtrenin çıkışındaki aşımı ve çınlamayı gözle.',
      ],
      expected: [
        ['Ölçüm', 'Kuram', 'Simülasyon'],
        ['Kazanç, 250 Hz (C₁ = 100 nF)', f(skG(250), 2), '1,23'],
        ['Kazanç, 503 Hz (C₁ = 100 nF)', f(skG(503), 2), '1,56'],
        ['Kazanç, 1006 Hz (C₁ = 100 nF)', f(skG(1006), 3), '0,302'],
        ['Kazanç, 2 kHz (C₁ = 100 nF)', f(skG(2000), 4), '0,0655'],
      ],
      errors: [
        'C₁ toprağa bağlanır → pozitif geri besleme kalmaz, devre iki kademeli pasif RC gibi davranır ve tepecik oluşmaz → C₁’in ucu op-amp çıkışına gitmeli.',
        'C₁ ile C₂ yer değiştirir → Q 0,16’ya iner, kazanç f₀’dan çok önce düşmeye başlar → büyük değer geri beslemede (C₁) olmalı.',
        'Osiloskopta zaman/bölme geniş bırakılır → yüksek frekansta örnekler seyrekleşir, Vpp dalgalı okunur → frekansa göre 1 ms/bölme ya da altına in.',
        'Kazanç CH2 genliğinin kendisi sanılır → CH1 tam 2 V tepe-tepe olmayabilir → her frekansta oranı hesapla.',
      ],
      questions: [
        '1006 Hz’den 2 kHz’e geçince kazanç kaç kat azaldı? Kuramsal sınırla karşılaştır.',
        'Kazancın yeniden 1’e indiği frekans kaç Hz’dir?',
        'Tepecik istenmeyen bir özellikse neden bazen özellikle kullanılır?',
        'C₁/C₂ oranı kaç olmalı ki Q = 1 olsun?',
        'Dirençleri ikiye katlayınca f₀ ve Q nasıl değişir?',
      ],
      answers: [
        '0,302/0,0655 = 4,6 kat. u ≫ 1 sınırında 4’tür; 1006 Hz tepeciğe daha yakın olduğu için oradan düşüş biraz daha diktir.',
        `(1 − u²)² + u²/Q² = 1’den u² = 2 − 1/Q² = 1,6 çıkar; f = 1,265·f₀ = ${f(Math.sqrt(1.6) * skF.f0, 0, 'Hz')}.`,
        'Yüksek dereceli filtrelerde katların biri tepecikli seçilir; ötekilerin erken düşüşünü kapatır ve toplam eğri köşeye dek düz kalır.',
        'Q = ½·√(C₁/C₂) = 1 → C₁/C₂ = 4.',
        'f₀ yarıya iner, Q değişmez: Q yalnız kondansatör ve direnç oranlarına bağlıdır.',
      ],
      extend: [
        'İki Sallen–Key katını art arda bağlayıp (Q = 0,54 ve 1,31) dördüncü derece Butterworth filtre kur ve Bode eğrisini çıkar.',
        'R ve C’lerin yerini değiştirerek yüksek geçiren sürümünü kur.',
        'PWM çıkışını bu filtreden geçirip dalgalanmayı tek RC’li filtreyle karşılaştır.',
      ],
    },
    uses: [
      'ADC önünde örtüşme (aliasing) önleyici filtre.',
      'Hoparlör geçiş (crossover) devrelerinde bas ve tiz seslerin ayrılması.',
      'EKG ve deprem ölçerlerde ölçüm bandının dışındaki gürültünün süzülmesi.',
    ],
    extend: [
      'Ara düğüm denklemlerini yazıp transfer fonksiyonunu baştan türet.',
      'Kazancı 1 yerine K olan Sallen–Key yapısında Q = 1/(3 − K) ifadesini (eşit R, eşit C) göster ve K = 3’te ne olacağını açıkla.',
      '%5 toleranslı kondansatörlerle f₀ ve Q’nun en kötü durum aralığını hesapla.',
    ],
  },

  'l18-osilator': {
    lab: {
      aim: 'R₂ = 4,7 kΩ ile histerezis bandını daraltıp salınım frekansını, iki eşiği ve çıkışın yüksek kalma oranını ölçmek; besleme sınırlarının simetrik olmamasının dalgayı nasıl etkilediğini göstermek.',
      theory: [
        'R₁–R₂ bölücüsü çıkışın β = R₂/(R₁ + R₂) kadarını IN1+’ya verir. Çıkış yüksekken eşik β·V_H, alçakken β·V_L’dir.',
        'C, R üzerinden çıkışa doğru dolar; V− eşiğe varınca çıkış döner ve eşik karşı tarafa atlar. Kondansatör iki eşik arasında gidip gelir.',
        'Yüksek süre RC·ln((V_H − β·V_L)/(V_H·(1 − β))), alçak süre RC·ln((V_L − β·V_H)/(V_L·(1 − β))) ile bulunur.',
        'LM358 +7,5 V’a çıkıp −8,98 V’a inebildiği için iki süre eşit değildir: yüksekken hedef gerilim eşiğe daha yakındır, dolma uzun sürer.',
      ],
      design: [
        ['Büyüklük', 'Değer', 'Nasıl seçildi'],
        ['β', f(beta, 3), '4,7/(10 + 4,7)'],
        ['Yüksek süre', f(oscHigh * 1000, 2, 'ms'), 'V_H = 7,5 V’a doğru dolma'],
        ['Alçak süre', f((oscT - oscHigh) * 1000, 2, 'ms'), 'V_L = −8,98 V’a doğru boşalma'],
      ],
      procedure: [
        'R₂’yi 4,7 kΩ yap; β’yı, iki eşiği ve periyodu hesapla.',
        'Simülasyonu çalıştır; osiloskoptan CH1’in frekansını oku.',
        'CH2’nin Vpp ve Vmaks değerlerini oku; alt eşiği ikisinin farkından bul.',
        'CH1’in yüksek ve alçak kalma sürelerini ekranda bölme sayarak ölç, yüzdeye çevir.',
        'CH1 yükseldiğinde CH2’nin tam o anda alt eşikte, düştüğünde üst eşikte olduğunu denetle.',
        'C’yi 0,1 µF yap; frekansın on katına çıktığını, CH2’nin tepe-tepe değerinin değişmediğini gör.',
      ],
      expected: [
        ['Ölçüm', 'Kuram', 'Simülasyon'],
        ['Frekans (R₂ = 4,7 kΩ)', f(1 / oscT, 1, 'Hz'), '74,5 Hz'],
        ['CH2 tepe-tepe (R₂ = 4,7 kΩ)', f(beta * (VSAT_H - VSAT_L), 2, 'V'), '5,25 V'],
        ['Üst eşik, CH2 Vmaks', f(beta * VSAT_H, 2, 'V'), '2,39 V'],
        ['Alt eşik, CH2 en küçük', f(beta * VSAT_L, 2, 'V'), '−2,86 V'],
        ['CH1’in yüksek kalma oranı', pct((100 * oscHigh) / oscT, 0), '%53'],
      ],
      errors: [
        'R₁–R₂ düğümü IN1−’ye, RC düğümü IN1+’ya bağlanır → salınım olmaz, çıkış bir besleme sınırında sabit kalır → pozitif geri besleme IN1+’ya, zamanlama IN1−’ye gider.',
        'C’nin toprak ucu açık kalır → IN1− çıkışı gecikmesiz izler, çıkış 0 V dolayında kalır ve salınım başlamaz → kondansatörün iki ucunu da denetle.',
        'Zaman/bölme çok küçük seçilir → ekranda tek kenar vardır, frekans okunamaz → en az iki tam periyot görünecek biçimde 5–10 ms’ye al.',
        'V_sat olarak ±9 V kullanılır → eşikler ±2,88 V, süreler eşit bulunur → LM358’in gerçek çıkış sınırlarını kullan.',
      ],
      questions: [
        'Yüksek kalma oranı neden tam %50 değildir?',
        'R değişince frekans değişir ama eşikler değişmez. R₂ değişince neden ikisi birden değişir?',
        'Çıkış akımı en çok kaç mA’dir? Hangi anda en büyüktür?',
        'Besleme ±12 V’a çıkarılırsa frekans çok değişir mi?',
        'Aynı devre tek +9 V besleme ile çalıştırılsa ne eklenmelidir?',
      ],
      answers: [
        'V_H (7,5 V) ile V_L (−8,98 V) mutlak değerce farklıdır. Yüksekken üst eşiğe, daha yakın bir hedefe doğru dolunduğundan yol daha yavaş alınır.',
        'R yalnız RC zaman sabitini belirler. R₂ ise β’yı, dolayısıyla hem eşikleri hem de kondansatörün gidip geleceği yolu değiştirir.',
        `Çıkış −8,98 V’a düştüğü ilk anda, C hâlâ üst eşikteyken R’den (8,98 + 2,40)/10 kΩ = ${f((beta * VSAT_H - VSAT_L) / 10, 2, 'mA')} geçer. R₁–R₂ kolu ${f(-VSAT_L / 14.7, 2, 'mA')} ekler; toplam ${f((beta * VSAT_H - VSAT_L) / 10 - VSAT_L / 14.7, 2, 'mA')}.`,
        'Hayır. Logaritmanın içindeki oranlar beslemeyle birlikte ölçeklenir; yalnız V_H/V_L simetrisi biraz düzelir. Bu, relaksasyon osilatörünün güçlü yanıdır.',
        'IN1+’ya iki eşit dirençle 4,5 V’luk sanal orta nokta verilir; eşikler onun çevresinde oluşur.',
      ],
      extend: [
        'R’ye paralel, diyotla ayrılmış ikinci bir direnç koyarak görev oranı ayarlı bir darbe üreteci yap.',
        'CH2’deki üstel dalgayı doğrusal üçgene çevirmek için R yerine integratör kullan.',
        'Çıkışa dirençle bir LED bağlayıp C = 47 µF ile gözle görülür yanıp sönme elde et ve periyodu kronometreyle ölç.',
      ],
    },
    uses: [
      'Termostatlarda röle gevezeliğini önleyen histerezis.',
      'Uzun kablodan gelen bozulmuş sayısal sinyali temizleyen Schmitt girişli kapılar.',
      'Dokunmatik algılayıcılarda parmağın eklediği sığayı frekans kaymasından ölçen osilatörler.',
    ],
    extend: [
      'β’nın hangi değerinde simetrik beslemede T = 2·RC olur? ln((1 + β)/(1 − β)) = 1 denklemini çöz.',
      'Wien köprülü sinüs osilatörünü tasarla; genliği sabitlemek için lamba ya da diyotlu kazanç denetimini açıkla.',
      'Op-amp’ın yükselme hızı 0,3 V/µs ise bu devrenin düzgün kare verebileceği en yüksek frekansı kestir.',
    ],
  },
};

// ---------------------------------------------------------------- seviye 19
const VT19 = 0.02585;
/** 1N5819 modeli: 0,1 A’de 0,35 V, n = 1,4 */
const vSch = (i) => 0.35 + 1.4 * VT19 * Math.log(Math.max(i, 1e-6) / 0.1);
/** 74HC çıkışı (40 Ω) + 330 Ω + LED (20 mA’de vf, n = 2) */
const iHC = (vf) => solve((i) => i - (5 - (vf + 2 * VT19 * Math.log(i / 0.02))) / 370, 0, 1e-6, 0.02);
const iGreen = iHC(2.2);
const iYellow = iHC(2.05);
/** Kayıplı buck: V_ç = D·V_g − (1 − D)·V_F − I·(r_L + D·r_ds), R = 10 Ω */
const buckV = (D) => solve((v) => v - (D * BK.Vg - (1 - D) * vSch(v / BK.R) - (v / BK.R) * (BK.rL + D * BK.rds)), 0, 0, BK.Vg);
const bkDv = (D, fr) => bkRipple(D) * (BK.f / fr) / (8 * fr * BK.C);
const bo4 = boostLoss(0.4);
const bo6 = boostLoss(0.6);
/** Örneklemeli P/PI döngüsü: tesis y ← a·y + b·u, u 0–255’e kırpılır */
const piRun = (Kp, Ki, ref) => {
  let y = 0;
  let I = 0;
  let max = 0;
  for (let k = 0; k < 400; k++) {
    const m = Math.floor(y);
    const e = ref - m;
    I += e * PL.dt;
    y = PL.a * y + PL.b * Math.trunc(Math.min(255, Math.max(0, Kp * e + Ki * I)));
    max = Math.max(max, m);
  }
  return { y, max };
};
const pOnly = (Kp, ref) => (ref * Kp * PL.K) / (1 + Kp * PL.K);

const L19 = {
  'l19-karnaugh': {
    lab: {
      aim: 'Sadeleştirilmiş çoğunluk devresini A = B = 1 girişinden sınamak; lojik 1’in gerçekte kaç volt olduğunu, LED akımını ve çekme direncinin görevini ölçerek göstermek.',
      theory: [
        'Karnaugh haritasında yan yana iki 1, tek değişkeni farklı iki mintermdir: A·B·C + A·B·C̅ = A·B. Değişen harf ifadeden düşer.',
        'Harita sınırlarının dışına taşan komşuluklar da geçerlidir; bir 1 birden çok grupta kullanılabilir. Çoğunluk fonksiyonunda ABC hücresi üç gruba birden girer.',
        '74HC çıkışı ideal kaynak değildir: simülatörde yaklaşık 40 Ω’luk bir dirençle modellenir. LED akımı arttıkça lojik 1’in gerilimi 5 V’tan aşağı kayar.',
        'Kol 0 konumundayken 10 kΩ girişi toprağa çeker; 1 konumunda aynı dirençten 5 V/10 kΩ akar. Çekme direnci olmasa CMOS girişi boşta kalır ve rastgele okunur.',
      ],
      design: [
        ['Büyüklük', 'Değer', 'Nasıl seçildi'],
        ['Kapılar', '3 VE + 2 VEYA', 'F = AB + BC + AC; VEYA’lar iki girişli olduğundan art arda'],
        ['LED direnci', '330 Ω', '74HC çıkış sınırının (tipik 25 mA) çok altında akım verir'],
        ['Çekme direnci', '10 kΩ', 'giriş 1 iken yalnız 0,5 mA harcar'],
      ],
      procedure: [
        'Araç kutusundan voltmetre ekle; + ucunu U2’nin 2Y çıkışına, − ucunu toprağa bağla.',
        'DIP anahtarda A ve B’yi 1, C’yi 0 yap. LED’in yandığını gör, voltmetreyi ve LED’in akımını oku.',
        'Voltmetreyi sırayla U1’in 1Y, 2Y, 3Y çıkışlarına taşı; hangi çarpımın 1 olduğunu yaz.',
        'C’yi de 1 yap. Üç çarpım birden 1 olduğu hâlde LED akımının değişmediğini doğrula.',
        'A hattındaki 10 kΩ’a tıklayıp akımını oku.',
        'Sekiz giriş bileşimini sırayla deneyip doğruluk tablosunu doldur; tablodan haritayı çiz ve gruplarını işaretle.',
      ],
      expected: [
        ['Ölçüm', 'Kuram', 'Simülasyon'],
        ['F çıkışı, 2Y (A = B = 1, C = 0)', f(5 - 40 * iGreen, 2, 'V'), '4,69 V'],
        ['LED akımı (A = B = 1, C = 0)', f(iGreen * 1000, 2, 'mA'), '7,70 mA'],
        ['LED akımı (A = B = C = 1)', f(iGreen * 1000, 2, 'mA'), '7,70 mA'],
        ['A hattının 10 kΩ akımı (A = 1)', f(5 / 10, 2, 'mA'), '0,50 mA'],
        ['LED (yalnız A = 1)', 'sönük', 'sönük'],
      ],
      errors: [
        'Çekme dirençlerinden biri bağlanmaz → anahtar kapatılsa da LED bazen yanık kalır → her girişle toprak arasında 10 kΩ olmalı.',
        'U2’nin 1Y çıkışı 2A’ya bağlanmaz → LED yalnız A = C = 1 iken yanar, AB ve BC etkisiz kalır → birinci VEYA’nın sonucunu ikinciye taşı.',
        'Entegrenin VCC ya da GND ucu unutulur → hiçbir giriş bileşiminde LED yanmaz → her entegrenin beslemesini ayrı ayrı ölç.',
        'Haritanın sütunları 00, 01, 10, 11 sırasıyla yazılır → komşu görünen 1’ler iki değişkende farklıdır, ifade yanlış çıkar → Gray sırasını (00, 01, 11, 10) kullan.',
      ],
      questions: [
        'F = 1 iken 2Y neden 5 V değil de 4,7 V’tur? Bu gerilim ikinci bir 74HC girişine verilse yine 1 sayılır mı?',
        'F ifadesini yalnız iki girişli VE-DEĞİL (NAND) kapılarıyla yaz. Kaç kapı gerekir?',
        'F = AB + C·(A + B) ifadesi aynı işlevi görür mü? Kaç kapı ister?',
        'Giriş C’den LED’e giden en uzun yolda kaç kapı vardır? Bu neyi belirler?',
        '74HC08 ile 74HC32 yanlışlıkla yer değiştirse devre çalışır mı? Cebirle göster.',
      ],
      answers: [
        '7,7 mA, kapının yaklaşık 40 Ω’luk çıkış direncinde 0,3 V düşürür. 74HC girişi 5 V’ta 3,5 V’un üstünü 1 saydığından sorun olmaz.',
        'De Morgan ile F = ((AB)̅·(BC)̅·(AC)̅)̅. Üç NAND çarpımları, bir NAND ile bir evirici (NAND) ilk ikisini, bir NAND da sonucu birleştirir: 6 kapı.',
        'Evet: C(A + B) = AC + BC. 2 VE + 2 VEYA, toplam 4 kapı ister; ortak çarpan bir kapı kazandırır.',
        'BC çarpımı için VE, VEYA, VEYA: 3 kapı. Yayılma gecikmesini, yani girişin değişmesinden sonra çıkışın ne zaman geçerli olacağını belirler.',
        'Çalışır: bu kez (A + B)·(B + C)·(A + C) üretilir, açılınca yine AB + BC + AC çıkar. Çoğunluk fonksiyonu kendi eşidir (özdüal); öteki fonksiyonlarda bu şans olmaz.',
      ],
      extend: [
        'Devreyi F = AB + C·(A + B) biçimiyle yeniden kur; boşta kalan kapı sayısını karşılaştır.',
        'Dördüncü kolu D girişi yapıp “en az üçü 1” fonksiyonunun haritasını çıkar ve kur.',
        'Aynı tabloyu Arduino’da tek satır lojik ifadeyle yaz ve devreyle karşılaştır.',
      ],
    },
    uses: [
      'Üç sensörden ikisinin onayını arayan güvenlik sistemleri (uçuş bilgisayarı, asansör, basınç kesici).',
      'Tam toplayıcının elde çıkışı tam olarak bu fonksiyondur.',
      'PLC merdiven programlarında kontak sayısını azaltmak.',
    ],
    extend: [
      '7 parçalı göstergenin a segmenti için 4 değişkenli haritayı (10–15 durumları önemsiz) çöz.',
      'Sadeleştirilmiş ifadenin statik tehlike (hazard) içerip içermediğini denetle ve gerekirse fazladan grup ekle.',
      'Quine–McCluskey yöntemini elle uygulayıp aynı sonuca ulaş.',
    ],
  },

  'l19-sayici': {
    lab: {
      aim: 'Saati 8 Hz’e çıkarıp iki flip-flop’un frekans bölmesini kat kat ölçmek; saat dalgasının görev oranı ne olursa olsun bölünmüş çıkışın simetrik kaldığını göstermek.',
      theory: [
        'D flip-flop, yalnız saatin yükselen kenarında D’deki değeri Q’ya aktarır; kenarlar arasında D ne yaparsa yapsın Q değişmez.',
        'Q̅ → D bağlanınca her yükselen kenarda Q tersine döner. İki kenarda bir tam periyot tamamlanır: f_Q = f_saat/2.',
        'İkinci kat birinci katın Q̅ çıkışıyla saatlenir; Q̅’nin yükselişi Q₁’in düşüşüdür. Böylece iki bit yukarı sayar.',
        'Q yalnız kenarlarda döndüğü için yüksek ve alçak süreleri tam bir saat periyodudur; saatin görev oranı %20 de olsa çıkışınki %50’dir.',
        'Ripple sayıcıda katlar sırayla döner. Gecikmeler birikir ve geçiş anında kısa süreli yanlış durumlar oluşur.',
      ],
      procedure: [
        'Saat jeneratörünü 8 Hz yap; osiloskopta zaman/bölmeyi 0,2 s’ye getir.',
        'Pencere (2 s) dolunca CH2’den Q₂’nin frekansını oku.',
        'CH2 kablosunu 74HC74’ün 1Q çıkışına taşı; Q₁’in frekansını oku ve kabloyu geri al.',
        'Saat jeneratörünün görev oranını %20 yap. CH1’in darbeleri incelirken Q₂’nin simetrik kaldığını gör.',
        'Saati 0,2 Hz’e indir; LED’lerin 00–01–10–11 sırasını kâğıda durum diyagramı olarak çiz.',
        'Q₁ yanıkken sarı LED’in akımını oku; 74HC çıkış sınırıyla karşılaştır.',
      ],
      expected: [
        ['Ölçüm', 'Kuram', 'Simülasyon'],
        ['Q₁ frekansı (saat 8 Hz)', f(8 / 2, 2, 'Hz'), '4,00 Hz'],
        ['Q₂ frekansı (saat 8 Hz)', f(8 / 4, 2, 'Hz'), '2,00 Hz'],
        ['Q₂’nin yüksek kalma oranı (saat görev oranı %20)', '%50', '%50'],
        ['Q₁ LED akımı (Q₁ = 1)', f(iYellow * 1000, 2, 'mA'), '8,10 mA'],
      ],
      errors: [
        'CLR̅ ya da PRE̅ uçları boş bırakılır → gerçekte çıkış rastgele sıfırlanır ya da sayma hiç başlamaz → etkin-düşük uçların dördünü de +5 V’a bağla.',
        '1D, Q̅ yerine Q’ya bağlanır → çıkış ilk değerinde donar → geri dönüş Q̅’den alınmalı.',
        'Saat mekanik bir butondan verilir → tek basışta birkaç sayım atlar → buton titreşimini RC + Schmitt ile temizle.',
        'Frekans, pencere dolmadan okunur → 0 Hz ya da yanlış değer görülür → en az iki yükselen kenarın ekranda olmasını bekle.',
      ],
      questions: [
        '8 Hz saatle sayıcı 00’dan 11’e gidip yeniden 00’a kaç ms’de döner?',
        '32768 Hz’lik saat kristalinden 1 Hz elde etmek için kaç kat gerekir?',
        'Her katın gecikmesi 20 ns ise 16 katlı ripple sayıcıda son bit saatten kaç ns sonra oturur?',
        'Bu devreyi 00-01-10-00 (mod 3) saydırmak için ne eklersin?',
      ],
      answers: [
        '4 saat periyodu: 4/8 Hz = 500 ms.',
        '32768 = 2¹⁵ olduğundan 15 kat. Kol saatlerindeki kristalin frekansı bu yüzden seçilmiştir.',
        '16·20 = 320 ns. Saat periyodu bundan kısaysa bitler hiç birlikte geçerli olmaz; hızlı tasarımda senkron sayıcı kullanılır.',
        'Durum 11 oluşunca iki CLR̅ ucunu 0’a çeken bir VE-DEĞİL kapısı eklerim: sayı 11’e varır varmaz 00’a döner.',
      ],
      extend: [
        'İkinci bir 74HC74 ekleyip 4 bitlik (16’ya bölen) sayıcı kur ve son bitin frekansını ölç.',
        'Yükselen kenar yerine düşen kenarla sayan sürüm için saati bir eviriciden geçir; iki dalgayı karşılaştır.',
        'Sayıcının iki çıkışını 74HC08 ile çözüp dört LED’den yalnız birini yakan sıralayıcı yap.',
      ],
    },
    uses: [
      'Kuvars kol saatlerinde 32768 Hz’in saniyeye bölünmesi.',
      'Mikrodenetleyicilerin zamanlayıcı ön bölücüleri (8, 64, 256, 1024).',
      'Trafik ışığı ve çamaşır makinesi gibi sıralı çalışan sistemlerin durum makineleri.',
    ],
    extend: [
      'Mod 5 senkron sayıcıyı üç D flip-flop ile tasarla; sonraki durum denklemlerini haritayla sadeleştir.',
      'Ripple sayıcıda 01 → 10 geçişinde görülen ara durumu zaman diyagramıyla göster.',
      'Kurulum ve tutma sürelerini kullanarak en yüksek saat frekansını veren eşitsizliği yaz.',
    ],
  },

  'l19-buck': {
    lab: {
      aim: 'Buck dönüştürücüyü %50 ve %75 görev oranında çalıştırıp çıkışı kayıplı modelle karşılaştırmak; anahtarlama frekansı iki katına çıkınca gerilim dalgalanmasının dörtte bire indiğini ölçmek.',
      theory: [
        'Kararlı durumda bobinin ortalama gerilimi sıfırdır (volt-saniye dengesi). Kayıplar yazılınca V_ç = D·V_g − (1 − D)·V_F − I·(r_L + D·r_DS) olur.',
        'Diyot yalnız (1 − D) süresince iletir; D büyüdükçe diyot kaybı azalır ve çıkış ideale yaklaşır.',
        'Bobin akımının dalgalanması ΔI = V_g·D·(1 − D)/(L·f). D = %50’de en büyüktür.',
        'Kondansatör bu üçgen akımı süzer: ΔV = ΔI/(8·f·C). ΔI de 1/f ile azaldığından gerilim dalgalanması f’nin karesiyle düşer.',
        'Simülatördeki kondansatör ideal sayılır. Gerçek elektrolitiğin iç direnci (ESR) dalgalanmayı birkaç kat büyütebilir.',
      ],
      design: [
        ['Büyüklük', 'Değer', 'Nasıl seçildi'],
        ['ΔI (D = %50, 500 Hz)', f(bkRipple(0.5) * 1000, 0, 'mA'), '12·0,5·0,5/(47 mH·500 Hz)'],
        ['LC köşe frekansı', f(1 / (2 * Math.PI * Math.sqrt(BK.L * BK.C)), 0, 'Hz'), '1/(2π√(L·C)); 500 Hz’in çok altında'],
        ['Yük direnci gücü', '10 W', '%75’te yaklaşık 7,6 W harcanır'],
      ],
      procedure: [
        'PWM sürücünün görev oranını %50 yap; yarım saniye bekleyip V_çıkış’ı oku.',
        'Osiloskopta CH2’nin V/bölmesini küçült ve Vpp değerini oku: çıkıştaki dalgalanma.',
        'Görev oranını %75 yap; çıkışı ve R_yük’ün gücünü oku.',
        'İki ölçümde ideal D·V_g’den sapmayı volt olarak yaz; hangisinde sapmanın daha küçük olduğunu açıkla.',
        'Görev oranını %50’ye döndürüp frekansı 1 kHz yap. V_ç’nin aynı kaldığını, dalgalanmanın dörtte bire indiğini gör.',
        'L’ye tıklayıp akımının iki sınır arasında gidip geldiğini izle; farkı ΔI ile karşılaştır.',
        'R_yük’ü 1 kΩ yap ve çıkışın D·V_g’nin üstüne çıktığını gör: süreksiz iletim. Sonra 10 Ω’a döndür.',
      ],
      expected: [
        ['Ölçüm', 'Kuram', 'Simülasyon'],
        ['V_ç (D = %50)', f(buckV(0.5), 2, 'V'), '5,67 V'],
        ['V_ç (D = %75)', f(buckV(0.75), 2, 'V'), '8,70 V'],
        ['Yük gücü (D = %75)', f(buckV(0.75) ** 2 / 10, 2, 'W'), '7,58 W'],
        ['CH2 dalgalanması, Vpp (D = %50, 500 Hz)', f(bkDv(0.5, 500) * 1000, 0, 'mV'), '69 mV'],
        ['CH2 dalgalanması, Vpp (D = %50, 1 kHz)', f(bkDv(0.5, 1000) * 1000, 1, 'mV'), '17,3 mV'],
      ],
      errors: [
        'PWM sürücünün GND ucu devre toprağına bağlanır → source yükseldikçe V_GS azalır; MOSFET yarı açık kalır, 12 V’a ulaşamaz ve ısınır → üst taraf anahtarda sürücü source ucuna göre çalışmalı.',
        'Schottky diyot ters takılır → MOSFET açılınca kaynak kısa devre olur → katot anahtarlama düğümüne, anot toprağa.',
        'Diyot unutulur → MOSFET kapanınca bobin akımı yol bulamaz, düğümde yüksek gerilim iğnesi oluşur → serbest geçiş diyotunu yerine koy.',
        'Yük direnci 0,25 W’lık seçilir → gerçekte yanar → 7,6 W için en az 10 W taş direnç kullan.',
      ],
      questions: [
        'D = %75’te verim yaklaşık yüzde kaçtır? Diyot ve bobin kayıplarını ayrı hesapla.',
        '%75 görev oranında çıkışın ideal 9 V’tan farkı neden %50’dekinden küçüktür?',
        'Dalgalanmayı 69 mV’tan 10 mV’un altına indirmek için frekansı en az kaç kHz yaparsın?',
        'Giriş akımının ortalaması D = %75’te kaç A’dir?',
        'Aynı 8,7 V’u lineer regülatörle elde etsen verim ne olurdu? Buck’ın üstünlüğü hangi durumda büyür?',
      ],
      answers: [
        `I = 0,87 A. Diyot: 0,25·${f(vSch(0.87), 2)}·0,87 = ${f(0.25 * vSch(0.87) * 0.87, 3, 'W')}; bobin: 0,87²·0,2 = ${f(0.87 ** 2 * 0.2, 3, 'W')}. Verim ≈ 7,58/(7,58 + 0,24) = ${pct((100 * 7.58) / (7.58 + 0.25 * vSch(0.87) * 0.87 + 0.87 ** 2 * 0.2), 0)}.`,
        'Diyot periyodun yalnız dörtte birinde iletir; düşüm %50’dekinin yarısı kadar etki eder. Bobin direncindeki düşüm ise akımla biraz artar.',
        `ΔV, 1/f² ile azalır: f ≥ 500·√(69/10) = ${f((500 * Math.sqrt(6.9)) / 1000, 2, 'kHz')}.`,
        'I_g ≈ D·I_yük = 0,75·0,87 = 0,65 A.',
        '8,7/12 = %73. Üstünlük, giriş ile çıkış arasındaki fark büyüdükçe artar: 3,3 V çıkışta lineer verim %28’e düşerken buck %90 dolayında kalır.',
      ],
      extend: [
        'Schottky yerine 1N4007 koyup çıkışın ve verimin ne kadar düştüğünü ölç.',
        'Frekansı 5 kHz’e çıkar; bobini aynı ΔI için ne kadar küçültebileceğini hesapla ve dene.',
        'Arduino’nun PWM çıkışını ve geri beslemeyi kullanarak çıkışı yük değişse de sabit tut.',
      ],
    },
    uses: [
      'Telefon ve dizüstü anakartlarında bataryadan 1–5 V hatların üretilmesi.',
      'Araçlarda 12/24 V’tan 5 V USB şarj çıkışı.',
      'Dronelarda LiPo’dan 5 V’luk denetleyici beslemesi (BEC).',
    ],
    extend: [
      'Senkron buck’ta diyodun yerine konan MOSFET’in kazandıracağı gücü bu devre için hesapla.',
      'Süreksiz iletim sınırındaki yük direncini R = 2·L·f/(1 − D) ile bul ve D = %50 için doğrula.',
      'ESR = 0,1 Ω olan kondansatörde dalgalanmanın iki bileşenini (kapasitif, dirençli) karşılaştır.',
    ],
  },

  'l19-boost': {
    lab: {
      aim: 'Boost dönüştürücüyü %40 ve %60 görev oranında çalıştırıp çıkış gerilimini, giriş akımını ve çıkış dalgalanmasını ölçmek; kazanç arttıkça kayıpların neden daha çok hissedildiğini göstermek.',
      safety: ['Boost çıkışı yüksüz bırakılırsa her periyotta gelen enerji kondansatörde birikir ve gerilim 63 V sınırını aşabilir. Gerçek devrede yükü bağlamadan çalıştırma; enerjiyi kestikten sonra kondansatörü dirençle boşalt.'],
      theory: [
        'MOSFET açıkken bobinde V_g, kapalıyken V_g − V_ç gerilimi vardır. Ortalaması sıfır olduğundan V_ç = V_g/(1 − D).',
        'Bobin girişle seridir: giriş akımı bobin akımının kendisidir ve I_g = I_ç/(1 − D) olur. Akım kesilmez, yalnız dalgalanır.',
        'Kayıplı denklem: (1 − D)·V_ç = V_g − I_L·(r_L + D·r_DS) − (1 − D)·V_F. I_L, D arttıkça hızla büyüdüğü için r_L’nin etkisi 1/(1 − D)² ile artar.',
        'MOSFET açıkken yükü yalnız kondansatör besler; dalgalanma ΔV = I_ç·D/(f·C) olur. Buck’a göre çok daha büyüktür.',
      ],
      design: [
        ['Büyüklük', 'Değer', 'Nasıl seçildi'],
        ['İdeal V_ç (D = %40)', f(12 / 0.6, 1, 'V'), '12/(1 − 0,4)'],
        ['İdeal V_ç (D = %60)', f(12 / 0.4, 1, 'V'), '12/(1 − 0,6)'],
        ['MOSFET gerilim dayanımı', '55 V', 'kapalıyken üzerinde V_ç + V_F görülür; IRLZ44N yeterli'],
      ],
      procedure: [
        'PWM sürücüyü %40 yap; çıkış oturana dek bir saniye kadar bekle, V_çıkış’ı oku.',
        'L’ye tıklayıp akımını izle; en küçük ve en büyük değerin ortasını al: ortalama giriş akımı.',
        'CH2’nin Vpp değerini oku; ΔV = I_ç·D/(f·C) ile karşılaştır.',
        'Görev oranını %60 yap, iki ölçümü yinele.',
        'P_g = 12 V·I_g ile P_ç = V_ç²/68 Ω’u hesaplayıp iki durumda verimi bul.',
        'CH1’de MOSFET kapalıyken görülen tepe değerin çıkıştan bir diyot düşümü kadar yüksek olduğunu doğrula.',
      ],
      expected: [
        ['Ölçüm', 'Kuram', 'Simülasyon'],
        ['V_ç (D = %40)', f(bo4, 2, 'V'), '19,4 V'],
        ['Ortalama giriş akımı (D = %40)', f((bo4 / 68 / 0.6) * 1000, 0, 'mA'), '475 mA'],
        ['CH2 dalgalanması, Vpp (D = %40)', f(((bo4 / 68) * 0.4 * 1000) / (500 * 470e-6), 0, 'mV'), '467 mV'],
        ['V_ç (D = %60)', f(bo6, 1, 'V'), '28,9 V'],
        ['Ortalama giriş akımı (D = %60)', f(bo6 / 68 / 0.4, 2, 'A'), '1,06 A'],
      ],
      errors: [
        'Diyot ters takılır → kondansatör hiç dolmaz, çıkış 0 V’ta kalır → anot MOSFET’in drain ucuna, katot çıkışa bakmalı.',
        'PWM sürücü sürekli açık bırakılır (D = %100’e yakın) → bobin akımı sınırsız artar, MOSFET ve kaynak zorlanır → görev oranını %80’in altında tut.',
        '16 V’luk kondansatör kullanılır → 20 V’ta şişer ya da patlar → çıkış geriliminin en az 1,5 katı sınır seç (burada 63 V).',
        'Giriş akımı, çıkış akımına eşit sanılır → beklenen 285 mA, okunan 475 mA → güç korunur, gerilim yükselirken giriş akımı büyür.',
      ],
      questions: [
        'D = %40 ve %60’ta verimi hesapla. Hangisi düşük, neden?',
        'MOSFET kapalıyken bobinin uçlarındaki gerilim D = %60’ta kaç V’tur?',
        'Boost’un çıkış dalgalanması neden buck’ınkinden yaklaşık yedi kat büyüktür?',
        'PWM durursa (D = 0) çıkış kaç V olur?',
        'Yük 68 Ω’dan 680 Ω’a çıkarılırsa D = %40’ta çıkış neden 20 V’un üstüne çıkabilir?',
      ],
      answers: [
        `%40: ${f(19.38 ** 2 / 68, 2)}/(12·0,475) = ${pct((100 * 19.38 ** 2) / 68 / (12 * 0.4754), 1)}. %60: ${f(28.93 ** 2 / 68, 1)}/(12·1,064) = ${pct((100 * 28.93 ** 2) / 68 / (12 * 1.0638), 1)}. Akım iki katından fazla arttığı için r_L’deki I² kaybı büyür; diyodun payı ise çıkış gerilimi yükseldikçe küçülür.`,
        'V_g − V_ç − V_F ≈ 12 − 28,9 − 0,4 = −17,3 V. Eksi işaret, bobin akımının azaldığını gösterir.',
        'Buck’ta kondansatöre üçgen akımın yalnız dalgalı bölümü girer. Boost’ta ise MOSFET açıkken yükün bütün akımını D·T süresince kondansatör verir.',
        'Yaklaşık 11,6 V: bobin ve diyot üzerinden giriş doğrudan çıkışa geçer. Boost bu yüzden çıkışı girişten kesemez.',
        'Bobin akımı her periyotta sıfıra iner (süreksiz iletim). Aktarılan enerji aynı kalırken yük az çektiği için gerilim yükselir.',
      ],
      extend: [
        'D’yi %10 adımlarla %80’e dek artırıp V_ç–D eğrisini ideal eğriyle aynı grafiğe çiz.',
        'Yükü 680 Ω yapıp süreksiz iletimi osiloskopta (CH1’deki çınlama ve düz bölüm) göster.',
        'Kaynağı 3,7 V’a indirip 5 V çıkış için gereken görev oranını dene; diyot düşümünün etkisini yorumla.',
      ],
    },
    uses: [
      'Taşınabilir şarj aletlerinde 3,7 V pilden 5 V üretmek.',
      'Güneş panellerinde panel gerilimini yükselten en yüksek güç noktası izleyicileri (MPPT).',
      'LED ekran arka ışığı ve fotoğraf flaşı besleme devreleri.',
    ],
    extend: [
      'V_ç’yi en büyük yapan D değerini r_L = 0,2 Ω ve R = 68 Ω için türet.',
      'Aynı girişten hem düşük hem yüksek çıkış alabilen SEPIC yapısını incele ve buck-boost ile karşılaştır.',
      'Boost’un sağ yarı düzlem sıfırının geri beslemeyi neden zorlaştırdığını araştır.',
    ],
  },

  'l19-pid': {
    lab: {
      aim: 'Kp, Ki ve hedefi değiştirerek P denetimin kalıcı hatasını, PI denetimin hatayı sıfırladığını ve aşırı Ki’nin aşmasını ölçmek; sonuçları örneklemeli modelle karşılaştırmak.',
      theory: [
        'Tesis: PWM ortalaması 10 kΩ ile 10 kΩ’a bölünür, 47 µF süzer. ADC/PWM kazancı K ≈ 2,0, zaman sabiti (10k‖10k)·47 µF = 235 ms’dir.',
        'Yalnız P’de çıkışın sıfırdan farklı olabilmesi için hata gerekir: y = r·Kp·K/(1 + Kp·K).',
        'I terimi hatayı biriktirir. Birikim durduğunda, yani hata sıfırken denge kurulur; u’yu artık integral taşır.',
        'Çıkış 0–255’te doyunca integral boşuna birikir (windup). Fazlasını boşaltmak için y’nin hedefi aşması gerekir.',
        'Kuram sütunundaki tepe değer, kodun 20 ms’lik döngüsü adım adım yürütülerek bulunur; sürekli zaman formülü kırpmayı göremez.',
      ],
      design: [
        ['Büyüklük', 'Değer', 'Nasıl seçildi'],
        ['K', f(PL.K, 2), '(5 V/255)·½·(1023/5 V)'],
        ['τ', f(PL.tau * 1000, 0, 'ms'), '5 kΩ·47 µF'],
        ['Döngü süresi', '20 ms', 'τ’nun onda birinden kısa'],
      ],
      procedure: [
        'Kodda Kp = 4.0, Ki = 0.0 yap; başlatıp seri monitörde y’nin oturduğu değeri oku.',
        'A0 gerilimini C’ye tıklayarak oku ve y·5/1023 ile karşılaştır.',
        'Kp = 1.0, hedef = 300 yap; yeni kalıcı hatayı hesapla ve ölç.',
        'Kp = 2.0, Ki = 2.0, hedef = 300 ile çalıştır; y’nin hedefe vardığını ve orada kaldığını doğrula.',
        'Ki = 10.0 yap, simülasyonu sıfırlayıp yeniden başlat; y’nin çıktığı en büyük değeri seri monitörden bul.',
        'Döngüye integral = constrain(integral, 0, 30); satırını ekle; aşmanın nasıl değiştiğini gör.',
        'Çalışırken R_yük’ü 4,7 kΩ yap; PI’nin bozucuyu kendiliğinden giderdiğini izle.',
      ],
      expected: [
        ['Ölçüm', 'Kuram', 'Simülasyon'],
        ['y (Kp = 4, Ki = 0, hedef 400)', f(pOnly(4, 400), 0), '356'],
        ['A0 gerilimi (Kp = 4, Ki = 0, hedef 400)', f((pOnly(4, 400) * 5) / 1023, 2, 'V'), '1,74 V'],
        ['y (Kp = 1, Ki = 0, hedef 300)', f(pOnly(1, 300), 0), '200'],
        ['y (Kp = 2, Ki = 2, hedef 300)', f(Math.floor(piRun(2, 2, 300).y), 0), '300'],
        ['y’nin tepe değeri (Kp = 2, Ki = 10, hedef 300)', f(piRun(2, 10, 300).max, 0), '347'],
      ],
      errors: [
        'Hata y − hedef biçiminde yazılır → çıkış sıfırda ya da 255’te kilitlenir → e = hedef − y olmalı; geri besleme negatif kurulur.',
        'Ondalık sayı virgülle yazılır (Ki = 2,0) → derleme hatası → kodda nokta kullanılır: 2.0.',
        'delay(20) değiştirilip 0.02 çarpanı aynı bırakılır → Ki’nin etkisi beklenenden farklı çıkar → integralde kullanılan dt, gerçek döngü süresiyle aynı olmalı.',
        'Elektrolitik kondansatör ters bağlanır → gerçekte ısınır, simülasyonda uyarı çıkar → + uç A0 tarafında olmalı.',
      ],
      questions: [
        'Kp = 4’te kalıcı hata yüzde kaçtır? Hatayı %2’ye indirmek için Kp en az kaç olmalı?',
        'Neden Kp’yi istediğimiz kadar büyütemiyoruz?',
        'Ki = 10’daki 47 birimlik aşma yüzde kaçtır? Azaltmanın iki yolunu yaz.',
        'PI ile hedef 300’de dururken PWM değeri kaçtır?',
        'Hedef 600 yapılırsa ne olur?',
      ],
      answers: [
        `1/(1 + 4·K) = ${pct(100 / (1 + 4 * PL.K), 0)}. 1/(1 + Kp·K) = 0,02 için Kp = 49/${f(PL.K, 1)} ≈ ${f(49 / PL.K, 0)} gerekir; bu değer örneklemeli döngünün kararlılık sınırını aşar.`,
        'Örneklemeli döngüde gecikme vardır. Bu tesiste Kp yaklaşık 12’yi aşınca çıkış her adımda ileri geri sıçrar; ayrıca PWM 255’te doyar.',
        '47/300 ≈ %16. Ki azaltılır ya da integral sınırlanır (anti-windup); D terimi eklemek üçüncü yoldur.',
        `u = 300/K = ${f(300 / PL.K, 0)}: integral terimi tam bu değere ulaşınca hata sıfırlanır.`,
        `PWM 255’te doyar; en büyük y = 255·K ≈ ${f(255 * PL.K, 0)}. Hedefe hiç varılamaz ve integral durmadan büyür.`,
      ],
      extend: [
        'Koda D terimi ekle; aynı Ki = 10’da aşmayı yarıya indiren Kd’yi bul.',
        'Hedefi potansiyometreden (A1) oku ve basamak yanıtını osiloskopta izle.',
        'Kesirli y için analogRead’i 8 kez okuyup ortalamasını al; seri monitördeki titremeyi karşılaştır.',
      ],
    },
    uses: [
      'Fırın, 3B yazıcı ucu ve havya sıcaklık denetimi.',
      'Araçlarda hız sabitleyici, drone ve robotlarda motor hızı denetimi.',
      'Sanayide basınç, debi ve seviye çevrimlerinin büyük çoğunluğu PI denetleyiciyle çalışır.',
    ],
    extend: [
      'Kapalı çevrim aktarım fonksiyonunu yazıp Kp = 2, Ki = 10 için sönüm oranını bul; aşmayı kırpma olmadan hesapla.',
      'Ziegler–Nichols yöntemiyle kritik kazancı deneyerek bul ve PI katsayılarını öner.',
      'Tesise 100 ms ölü zaman eklenirse kararlı kalabilecek en büyük Kp’yi benzetimle ara.',
    ],
  },
};

// ---------------------------------------------------------------- seviye 20 (1–8)
const G20 = 9.81;
/** Motor kapatılınca serbest yuvarlanma: iç sürtünme + yuvarlanma direnci, tekerlek ve rotor ataleti dâhil (cm/s²) */
const J_WHEEL = TT.Jrot * TT.gear ** 2 + BODY.Jwheel;
const COAST = (100 * ((2 * TT.gear * TT.tauF) / BODY.wheelR + BODY.Crr * BODY.mass * G20)) / (BODY.mass + (2 * J_WHEEL) / BODY.wheelR ** 2);
const coastCm = (v) => v ** 2 / (2 * COAST);
/** Yerinde tam dönüş süresi (s): tekerlek hızı, HUD'da okunan motor akımından */
const spinT = (pwm, I) => (2 * Math.PI) / ((2 * speedAt(pwm, I)) / TRACK);
/** Robot kol ters kinematiği (L₁ = 10,5; L₂ = 10; omuz 7,5; bilek–uç 5,5 cm) */
const ikArm = (x, y, z) => {
  const r = Math.hypot(x, z);
  const h = y + 5.5 - 7.5;
  const q = Math.acos((r * r + h * h - 10.5 ** 2 - 10 ** 2) / (2 * 10.5 * 10));
  const a1 = Math.atan2(h, r) + Math.atan2(10 * Math.sin(q), 10.5 + 10 * Math.cos(q));
  return { base: 90 + deg(Math.atan2(z, x)), sh: deg(a1), el: deg(a1 - q) + 90, q: deg(q), r, h };
};
const kA = ikArm(14, 10, 8);
/** Kazançlar sıfırken devrilme: tekerlekler gövdeye kilitli, gövde + tekerlek birlikte yuvarlanır (3° → 48°) */
const balLam = (() => {
  const a11 = BAL.M + 2 * BAL.m + (2 * (BAL.Jw + TT.Jrot * TT.gear ** 2)) / BAL.r ** 2;
  const J = BAL.Jb + BAL.M * BAL.l ** 2 + 2 * BAL.M * BAL.l * BAL.r + a11 * BAL.r ** 2;
  return Math.sqrt((BAL.M * G20 * BAL.l) / J);
})();
const fallT = Math.acosh(48 / 3) / balLam;

const L20A = {
  'l20-motor': {
    lab: {
      aim: 'Robotun düz zemindeki kararlı hızını iki PWM değerinde ölçüp motor denklemiyle karşılaştırmak; motorun dönmeye başladığı en küçük PWM’i bulmak.',
      theory: [
        'Motorun uçlarındaki gerilim, sargı direncindeki düşüm ile geri EMF’nin toplamıdır: V = I·R + K_e·ω. Hız arttıkça geri EMF büyür, akım ve tork azalır.',
        'Kararlı hızda tork, sürtünmeyi tam karşılar. Bu robotta motor başına yaklaşık 0,2 A gerekir ve bu akım hıza hemen hiç bağlı değildir.',
        'PWM düşükken motor yalnız açık sürelerde akım alır, kapalı sürelerde serbest döner. Bu yüzden hız PWM ile doğru orantılı değildir: v = (V_pil − I·R·255/PWM)·r/K_e. Buradaki R, sargı ile L298N’nin iki anahtarının toplamıdır (10,7 Ω).',
        'Kalkış torku, dönerken gereken sürtünme torkundan büyüktür. Belirli bir PWM’in altında motor vınlar ama tekerlek dönmez.',
      ],
      design: [
        ['Büyüklük', 'Değer', 'Nasıl seçildi'],
        ['K_e (tekerlek milinde)', f(KE_OUT, 3, 'V·s/rad'), 'motor sabiti × 48'],
        ['Kalkış eşiği', f(PWM_START, 0) + ' PWM', 'durgun sürtünme torku/kilitli tork × 255'],
        ['Kilitli rotor akımı', f(VBAT / R_LOOP, 2, 'A'), '7,4 V/10,7 Ω'],
      ],
      procedure: [
        'Robot dünyasını aç, Serbest alan pistini seç. Kodda HIZ = 120 yap ve başlat.',
        'Bir saniye sonra HUD’daki hız sabitlenir; hızı ve sol/sağ motor akımını oku.',
        'Baştan düğmesine bas, HIZ = 180 ile yinele. İki hızın oranını 180/120 ile karşılaştır.',
        'HIZ = 80 yap; robotun kımıldamadığını gör. PWM’i beşer beşer artırıp ilk kıpırdadığı değeri bul.',
        'Telemetri panelini aç; kalkışta akımın önce yükselip hız arttıkça düştüğünü izle.',
        'Üç PWM için hesaplanmış ve ölçülmüş hızı bir grafiğe koy; eğrinin neden doğru olmadığını yaz.',
      ],
      expected: [
        ['Ölçüm', 'Kuram', 'Simülasyon'],
        ['Kararlı hız (HIZ = 120)', f(speedAt(120), 1, 'cm/s'), '39,5 cm/s'],
        ['Kararlı hız (HIZ = 180)', f(speedAt(180), 1, 'cm/s'), '59,7 cm/s'],
        ['Motor başına akım, sabit hızda (HIZ = 180)', f(I_CRUISE * 1000, 0, 'mA'), '197 mA'],
        ['Hız (HIZ = 80)', 'dönmez (eşik altında)', 'dönmez'],
      ],
      errors: [
        'Hız, robot duvara değerken okunur → hız sıfır, akım düz gidiştekinin çok üstünde görünür → Baştan düğmesine basıp duvara varmadan oku.',
        'IN3 ile IN4 yer değiştirir → robot ileri gitmek yerine yerinde döner → bir motorun yön pinlerini değiştir ya da kablolarını çevir.',
        'ENA pini PWM’siz bir uca bağlanır → tekerlek ya tam hızda döner ya hiç dönmez → ENA ve ENB’yi 3, 5, 6, 9, 10, 11’den birine bağla.',
        'L298N ile Arduino’nun GND’si birleştirilmez → motorlar rastgele çalışır ya da hiç çalışmaz → iki toprağı ortak yap.',
      ],
      questions: [
        'PWM 1,5 katına çıkınca hız 1,51 katına çıktı. 100’den 150’ye çıkarılsa oran yine böyle mi olurdu?',
        'HIZ = 180’de motorun ısıya giden gücü ile tekerleğe giden gücünü karşılaştır (sargı 7,5 Ω).',
        'Aynı robot 6 V pille çalışsa HIZ = 180’de hız kaç cm/s olurdu?',
        'Kalkışta akım neden 0,69 A’e kadar çıkabilir? Yumuşak kalkış bunu nasıl azaltır?',
        'Hız HIZ = 255’te değil de 120’de neden pil gerilimine çok daha duyarlıdır?',
      ],
      answers: [
        `Hayır: ${f(speedAt(100), 1)} cm/s’den ${f(speedAt(150), 1)} cm/s’ye, yani ${f(speedAt(150) / speedAt(100), 2)} katına çıkardı. Eşiğe yaklaştıkça hız PWM’e göre çok daha hızlı değişir.`,
        `Sargıda I²·R = ${f(I_CRUISE ** 2 * 7.5, 2, 'W')}. Geri EMF gücü K_e·ω·I = ${f(KE_OUT * (speedAt(180) / 3.3) * I_CRUISE, 2, 'W')}; bunun bir bölümü de dişli kutusunda kaybolur.`,
        `(6 − 0,197·10,7·255/180)/${f(KE_OUT, 3)}·3,3 = ${f(((6 - (I_CRUISE * R_LOOP * 255) / 180) / KE_OUT) * 3.3, 0)} cm/s.`,
        'Tekerlek dururken geri EMF yoktur, akımı yalnız 10,7 Ω sınırlar: 7,4/10,7 = 0,69 A. PWM yavaş artınca hız ve geri EMF de birlikte büyür, akım tepe yapmaz.',
        'Hız, pil gerilimi ile I·R·255/PWM düşümünün farkından doğar. PWM 120’de düşüm 4,5 V’tur; geriye 2,9 V kaldığından pildeki 0,5 V’luk azalma hızı %17 düşürür.',
      ],
      extend: [
        'Rampa parkurunda aynı HIZ değeriyle çıkış ve düzlük hızını karşılaştır; ek akımdan eğim kuvvetini hesapla.',
        'Kodu her saniye PWM’i 20 artıracak biçimde yaz; tek koşuda hız–PWM eğrisini çıkar.',
        'Sağ motora 5 PWM fazla ver; 2 m sonunda robotun ne kadar saptığını ölç.',
      ],
    },
    uses: [
      'Elektrikli araç ve bisikletlerde menzil ve eğim hesabı.',
      'Konveyör, asansör ve otomatik kapı motorlarının seçimi.',
      'Oyuncak ve yarış robotlarında dişli oranı ile tekerlek çapının seçilmesi.',
    ],
    extend: [
      'Dişli oranı 1:120 olan TT motor için hız–PWM eğrisini aynı modelle hesapla.',
      'Robot kütlesi iki katına çıkarsa kalkış ivmesi ve kararlı hız nasıl değişir? Kuvvet denklemini yaz.',
      'Pil iç direncini (0,1 Ω) ve L298N kaybını katıp toplam verimi bul.',
    ],
  },

  'l20-enkoder': {
    lab: {
      aim: 'Robotu 50 cm düz götürüp yerinde 120° döndürerek enkoder sayımının gerçek yol ve açıyla ne kadar uyuştuğunu ölçmek; durma payının etkisini yorumlamak.',
      theory: [
        '20 delikli diskte bir darbe, tekerlek çevresinin 1/20’sidir. Sayım tam sayı olduğundan yol en iyi durumda ±1 darbe duyarlıkla bilinir.',
        'Yerinde dönüşte iki tekerlek, çapı tekerlek açıklığı (13 cm) olan çember üzerinde zıt yönde yürür: yay = π·13·açı/360.',
        'Hedef darbeye varınca motorlar kesilse de robot ataletiyle biraz daha gider. Kod bunu kısa bir ters darbeyle (fren) azaltır.',
        'Kesme fonksiyonu kısa olmalı ve sayaç volatile tanımlanmalıdır; ana döngü başka iş yaparken bile darbe kaçmaz.',
      ],
      design: [
        ['Büyüklük', 'Değer', 'Nasıl seçildi'],
        ['Darbe başına yol', f(20.73 / 20, 2, 'cm'), 'π·6,6 cm/20'],
        ['50 cm için hedef', '48 darbe', '50/1,04, en yakın tam sayı'],
        ['120° için yay', f((Math.PI * 13 * 120) / 360, 1, 'cm'), 'π·13·120/360'],
      ],
      procedure: [
        'Kodun setup bölümünde ileri(100) yerine ileri(50), sagaDon(90) yerine sagaDon(120) yaz.',
        'Robot dünyasında Serbest alan pistini seçip başlat. Seri monitörde Sol ve sağ sayılarını oku.',
        'Robot dönmeye başlamadan HUD’daki yolu not et; hedef 50 cm ile farkını bul.',
        'Dönüş bitince üstten görünümde robotun yeni yönünü başlangıç yönüyle karşılaştır.',
        'ileri fonksiyonundaki kısa fren satırını sil; aynı deneyi yinele ve fazladan gidilen yolu ölç.',
        'Kesmeleri RISING yerine CHANGE yap ve DELIK’i 40 al; hedefe yaklaşma duyarlığının nasıl değiştiğini gör.',
      ],
      expected: [
        ['Ölçüm', 'Kuram', 'Simülasyon'],
        ['Sol darbe sayısı (50 cm)', '48', '49'],
        ['Gerçek yol (50 cm)', f((48 * 20.73) / 20, 1, 'cm'), '51,3 cm'],
        ['Gerçek dönüş açısı (120°)', '120°', '117°'],
      ],
      errors: [
        'Sayaç volatile yazılmaz → döngü hedefi hiç görmez, robot durmadan gider → volatile long kullan.',
        'Sol ve sağ enkoder kabloları yer değiştirir → düzeltme ters çalışır, robot giderek daha çok sapar → D0 uçlarını 2 ve 3 numaralı pinlerle eşle.',
        'Kesme fonksiyonuna Serial.print konur → darbeler kaçar, robot hedefi aşar → kesmede yalnız sayacı artır.',
        'Sayaç, kesmeler kapatılmadan sıfırlanır → arada gelen darbe sayıyı bozar → noInterrupts() ve interrupts() arasına al.',
      ],
      questions: [
        'Tekerlek çapı gerçekte 6,5 cm ise 50 cm’lik yolda kaç cm eksik gidilir?',
        '±1 darbelik hata 120°’lik dönüşte kaç derece hataya karşılık gelir?',
        'Tekerlekler dönüşte kayarsa enkoder bunu görebilir mi?',
        'Hız 60 cm/s iken saniyede kaç kesme gelir? Arduino bunu rahatça yetiştirir mi?',
      ],
      answers: [
        '6,5/6,6 = 0,985 oranında: yaklaşık 0,8 cm eksik. Hata yolla orantılı büyür; bu yüzden çevre, uzun bir yolda ölçülerek kalibre edilir.',
        `1,04 cm yay 1,04·360/(π·13) = ${f((1.0365 * 360) / (Math.PI * 13), 1)}° demektir. Tek darbe bile 9 derecelik belirsizlik yaratır; CHANGE ile yarıya iner.`,
        'Hayır. Enkoder tekerleğin dönüşünü sayar; gövdenin gerçekte döndüğü açıyı jiroskop gibi başka bir algılayıcı ölçer.',
        `60/1,04 ≈ ${f(60 / 1.0365, 0)} darbe/s, iki tekerlek için 116. Her kesme birkaç mikrosaniye sürdüğünden yük önemsizdir.`,
      ],
      extend: [
        'Robotu 30 cm kenarlı eşkenar üçgen çizdir (dış açı 120°) ve başlangıca uzaklığını ölç.',
        'Darbeler arasındaki süreyi micros() ile ölçüp anlık hızı seri çizicide göster.',
        'Düzeltme kazancını (25) 5 ve 100 yap; robotun izini üstten görünümde karşılaştır.',
      ],
    },
    uses: [
      '3B yazıcı ve CNC eksenlerinde konum geri beslemesi.',
      'Robot süpürgelerde gidilen yolun ve dönüşün izlenmesi.',
      'Endüstriyel konveyörlerde ürün boyunun ölçülmesi.',
    ],
    extend: [
      'İki kanallı (dördün) enkoderin yönü nasıl belirlediğini zaman diyagramıyla açıkla.',
      'Darbe sayısının nicemleme hatasını, yol arttıkça bağıl olarak nasıl küçüldüğünü göster.',
      'Tekerlek açıklığı 13 cm yerine 12,5 cm ise dört 90° dönüş sonunda biriken açı hatasını hesapla.',
    ],
  },

  'l20-pid': {
    lab: {
      aim: 'S-viraj pistini iki farklı ayarla (Kp = 0,1, Kd = 1,5, TABAN = 180 ve Kp = 0,15, Kd = 0, TABAN = 150) bitirip süreyi ideal süreyle karşılaştırmak; D teriminin yokluğunun bedelini ölçmek.',
      theory: [
        'Beş sensörün ağırlıklı ortalaması çizginin konumunu −2000 ile +2000 arasında verir; hata büyüdükçe tekerlek farkı büyür.',
        'P terimi robotu çizgiye döndürür, ama çizgiye vardığında robot hâlâ açılıdır ve karşıya geçer. D terimi hatanın değişimine bakıp dönüşü erkenden toplar.',
        'Robot çizgi üstünde salınırken bir tekerlek hep yavaşlar. Ortalama hız düşer, aynı yol daha uzun sürer; bu yüzden salınım yalnız görüntü sorunu değildir.',
        'İdeal süre, çizgi uzunluğu/düz yoldaki hızdır. Kalkış ve virajlar süreyi biraz uzatır. Kd = 0 koşusunda ölçülen süre idealden yaklaşık dörtte bir uzundur: fark salınımdan gelir.',
      ],
      design: [
        ['Büyüklük', 'Değer', 'Nasıl seçildi'],
        ['Pistteki yol', '3,41 m', 'HUD’daki yol (bitişte)'],
        ['Düz hız, TABAN = 180', f(speedAt(180), 0, 'cm/s'), '20.1’deki motor denklemi'],
        ['Düz hız, TABAN = 150', f(speedAt(150), 0, 'cm/s'), 'aynı denklem'],
      ],
      procedure: [
        'Uygulamadaki görevi kendi kazançlarınla bitir; süreni not et.',
        'Kp = 0.1, Kd = 1.5, TABAN = 180 yap. S-viraj pistinde baştan başlat ve hedefe varış süresini oku.',
        'HUD’daki yolu, süreye bölerek ortalama hızı bul.',
        'Kp = 0.15, Kd = 0, TABAN = 150 ile yinele. Telemetri panelindeki sensör salınımını iki koşuda karşılaştır.',
        'İzi göster seçeneğini açıp iki izi üstten görünümde incele; salınımın en çok nerede büyüdüğünü işaretle.',
        'Kd’yi 0,5’lik adımlarla artır. Titremenin başladığı değeri bul ve nedenini yaz.',
      ],
      expected: [
        ['Ölçüm', 'Kuram', 'Simülasyon'],
        ['Hedefe varış süresi (Kp = 0,1, Kd = 1,5, TABAN = 180)', f(341 / speedAt(180), 1, 's'), '5,96 s'],
        ['Gidilen yol (Kp = 0,1, Kd = 1,5)', '3,41 m', '3,41 m'],
        ['Hedefe varış süresi (Kp = 0,15, Kd = 0, TABAN = 150)', f(341 / speedAt(150), 1, 's'), '8,31 s'],
      ],
      errors: [
        'Sensör dizisi ters takılır (S1 sağda) → robot çizgiden uzağa döner → A0–A4 sırasını soldan sağa denetle ya da işareti değiştir.',
        'Döngüye uzun delay ya da çok Serial.print eklenir → D terimi seyrek örneklenir, robot savrulur → döngüyü 5 ms dolayında tut.',
        'Çizgi kaybolunca hata sıfır alınır → robot düz gidip pistten çıkar → son görülen yönü sakla ve o yana dön.',
        'Ki gereksiz büyütülür → virajdan sonra robot uzun süre bir yana çeker → çizgi izlemede PD ile başla, Ki’yi en son ve küçük ekle.',
      ],
      questions: [
        'v = [0, 200, 600, 0, 0] okumalarında konum kaçtır? Robot hangi yana dönmeli?',
        'Hata bir döngüde (5 ms) 200’den 260’a çıktıysa Kp = 0,1, Kd = 1,5 ile düzeltme kaç PWM’dir?',
        'Kd = 0 koşusunda TABAN daha küçük olduğu hâlde süre neden idealden bu kadar uzun?',
        'Döngü süresi 5 ms’den 10 ms’ye çıkarsa aynı davranış için Kd nasıl değişmeli?',
      ],
      answers: [
        '(200·(−1000) + 600·0)/800 = −250. Çizgi biraz solda; robot sola dönmeli, yani sol motor yavaşlamalı.',
        '0,1·260 + 1,5·60 = 26 + 90 = 116 PWM. Hızlı değişimde D terimi P’den baskındır.',
        'Sensör dizisi çizginin iki yanına savrulur, her düzeltmede bir tekerlek yavaşlar. Tekerleklerin ortalama hızı düştüğü için gövde ilerlemesi de azalır.',
        'Kodda türev Δe’dir, süreye bölünmez. Süre iki katına çıkınca Δe de iki katına çıkar; Kd yarıya indirilmelidir.',
      ],
      extend: [
        'TABAN’ı hataya bağla: düzde 220, virajda 140. Süreyi sabit tabanla karşılaştır.',
        'Kesikli çizgi pistinde aynı kazançlarla dene; çizgi boşluklarında robotun nasıl davrandığını yaz.',
        'Seri porttan Kp ve Kd alacak bir komut ekleyip kazançları koşarken değiştir.',
      ],
    },
    uses: [
      'Fabrikalarda yer bandını izleyen otonom taşıma araçları (AGV).',
      'Şerit takip destek sistemlerinin direksiyon düzeltmesi.',
      'Kumaş ve kâğıt makinelerinde kenar hizalama.',
    ],
    extend: [
      'Robotun yanal konum–açı modelini kurup Kp ve Kd’den sönüm oranını veren ifadeyi türet.',
      'Aynı pistte ideal en kısa süreyi, viraj yarıçapı ve lastik sürtünmesinden hesapla.',
      'Kazanç ayarını otomatik yapan (koordinat inişi) bir deneme düzeni tasarla.',
    ],
  },

  'l20-kol': {
    lab: {
      aim: 'Kolun ucunu (14, 10, 8) cm noktasına götürecek üç servo açısını elle hesaplamak, sonra aynı komutla kolu sürüp ekrandaki açı ve uç konumuyla karşılaştırmak.',
      theory: [
        'Taban servosu yatay yönü belirler: açı = 90° + atan2(z, x). Geriye, düşey bir düzlemde iki parçalı kol problemi kalır.',
        'Bileğin yüksekliği uçtan 5,5 cm yukarıdadır (kıskaç dik iner). Omuza göre yükseklik: h = y + 5,5 − 7,5.',
        'Kosinüs teoremi dirsek bükümünü verir: cos q = (r² + h² − L₁² − L₂²)/(2·L₁·L₂). Sonuç −1 ile 1 dışında ise nokta erişilemezdir.',
        'Omuz açısı = atan2(h, r) + atan2(L₂·sin q, L₁ + L₂·cos q). Dirsek servosu ön kolu yataya göre konumlar: açı = omuz − q + 90°.',
      ],
      design: [
        ['Büyüklük', 'Değer', 'Nasıl seçildi'],
        ['r', f(kA.r, 2, 'cm'), '√(14² + 8²)'],
        ['h', f(kA.h, 1, 'cm'), '10 + 5,5 − 7,5'],
        ['q (dirsek bükümü)', f(kA.q, 1) + '°', 'kosinüs teoremi'],
      ],
      procedure: [
        'Hedef x = 14, y = 10, z = 8 cm için r, h, q ve üç servo açısını hesapla; kâğıda yaz.',
        'Kodda tasi(…) ve son git(…) satırlarını silip yerine git(14, 10, 8); yaz.',
        'Robot dünyasında Robot kol masası sahnesini aç, başlat ve hareketin bitmesini bekle.',
        'HUD’daki eklem açılarını ve uç konumunu (x, y, z) oku.',
        'Aynı noktayı git(14, 10, −8); ile dene; yalnız hangi açının değiştiğini gör.',
        'git(20, 8, 0); dene. Seri monitördeki Erisilemez! iletisini hesapla doğrula.',
        'y’yi 2 cm azaltıp omuz ve dirseğin hangi yönde değiştiğini önce kestir, sonra dene.',
      ],
      expected: [
        ['Ölçüm', 'Kuram', 'Simülasyon'],
        ['Taban servosu (hedef 14, 10, 8)', f(kA.base, 1) + '°', '119,7°'],
        ['Omuz servosu', f(kA.sh, 1) + '°', '54,2°'],
        ['Dirsek servosu', f(kA.el, 1) + '°', '87,0°'],
        ['Uç yüksekliği y', '10 cm', '10,0 cm'],
        ['Uç uzaklığı r', f(kA.r, 1, 'cm'), '16,1 cm'],
      ],
      errors: [
        'Radyan ile derece karıştırılır → servo 0–2° arasında kalır ya da sınıra dayanır → atan2 sonucunu 180/π ile çarp.',
        'atan2’nin girdileri ters yazılır → kol hedefin aynadaki görüntüsüne gider → atan2(z, x) sırasını koru.',
        'Servolar Arduino’nun 5 V’undan beslenir → kol titrer, kart yeniden başlar → servolara ayrı 5–6 V besleme ver, toprakları birleştir.',
        'Açı bir anda yazılır → kol sıçrar, küpü düşürür → hareketi küçük adımlara böl.',
      ],
      questions: [
        'Bu nokta için dirsek aşağı çözümünün omuz açısı kaç derecedir?',
        'Masa yüksekliğinde (y = 0) kolun erişebileceği en büyük r kaç cm’dir?',
        'Omuz servosundaki 1°’lik hata uçta yaklaşık kaç cm hata yapar?',
        'Kolun hareketi 25 adımda 20 ms aralıkla yapılıyor. Taban 60° dönerken açısal hız kaç °/s’dir?',
      ],
      answers: [
        `atan2(h, r) − atan2(L₂·sin q, L₁ + L₂·cos q) = ${f(deg(Math.atan2(kA.h, kA.r)), 1)}° − ${f(kA.sh - deg(Math.atan2(kA.h, kA.r)), 1)}° = ${f(2 * deg(Math.atan2(kA.h, kA.r)) - kA.sh, 1)}°. Eksi çıktığı için servo bu çözüme gidemez.`,
        `h = −2 cm; r = √(20,5² − 2²) = ${f(Math.sqrt(20.5 ** 2 - 4), 1, 'cm')}. Bu sınırda kol tam uzanmıştır ve hareket yeteneği azalır.`,
        `Uç, omuzdan √(r² + h²) = ${f(Math.hypot(kA.r, kA.h), 1, 'cm')} uzaktadır; 1° = 0,0175 rad yaklaşık ${f(Math.hypot(kA.r, kA.h) * 0.01745, 2, 'cm')} kaydırır.`,
        '60/(25·0,02) = 120 °/s. SG90 yaklaşık 600 °/s dönebildiğinden komutu rahatça izler.',
      ],
      extend: [
        'Ucu 10 cm’lik yatay bir doğru boyunca götüren kodu yaz; açıları 1 cm aralıkla hesapla.',
        'Küpleri üst üste dizmek için bırakma yüksekliğini her seferinde 3 cm artır.',
        'Ulaşılabilen bütün noktaları tarayıp çalışma alanını (r, h) düzleminde çiz.',
      ],
    },
    uses: [
      'Kaynak, boyama ve paketleme robotlarının yörünge hesabı.',
      'Ameliyat robotlarında kesicinin istenen noktada tutulması.',
      'Oyun ve animasyon karakterlerinde elin nesneye uzanması.',
    ],
    extend: [
      'İleri kinematiğin türevlerinden Jacobian matrisini yaz; tam uzanmış kolda neden tekil olduğunu göster.',
      'Hareketi üçgen yerine sinüs biçimli hız profiliyle planla ve en büyük ivmeleri karşılaştır.',
      'Üç eklemli (bilek dönüşlü) düzlemsel kol için kaç çözüm bulunduğunu tartış.',
    ],
  },

  'l20-denge': {
    lab: {
      aim: 'Denge robotunun denetimsiz devrilme süresini ölçüp ters sarkaç modeliyle hesaplamak; iki farklı kazanç çiftinde kalan salınımın büyüklüğünü karşılaştırmak.',
      theory: [
        'Ağırlık merkezi tekerlek ekseninin 7,5 cm üstündedir. Küçük bir eğimde yerçekimi torku M·g·l·sin θ eğimi büyütür: θ üstel artar.',
        'Kazançlar sıfırken motorlar enerjisizdir ama dişli sürtünmesi tekerlekleri gövdeye kilitler. Gövde ile tekerlekler tek parça gibi yuvarlanır: θ(t) = θ₀·cosh(λt).',
        `λ² = M·g·l/J, J dönme noktasına (tekerleğin yere değdiği yer) göre toplam atalettir. Bu robotta λ ≈ ${f(balLam, 1)} 1/s: eğim her ${f(1000 * (Math.log(2) / balLam), 0)} ms’de iki katına çıkar.`,
        'Denetleyici tekerlekleri eğilen yana sürer. P terimi yerçekimini yenmeli, D terimi salınımı söndürmelidir; motorun geri EMF’si de bir miktar sönüm sağlar.',
        'Kazanç büyüdükçe kalan salınım küçülür, ama PWM’in sınırı (255) ve döngü gecikmesi üst sınırı belirler.',
      ],
      procedure: [
        'Kodda Kp, Ki ve Kd’yi 0 yap. Robot dünyasında Denge alanını seçip başlat; HUD’daki ayakta kalma süresini oku.',
        'Uygulama adımındaki görevi kendi kazançlarınla bitir; robotun en büyük eğimini not et.',
        'Karşılaştırma için Kp = 80, Ki = 40, Kd = 4 yap. İlk 4 s’yi geçiş say; sonraki 6 s’de eğimin en büyük değerini oku.',
        'Kp = 200, Ki = 40, Kd = 8 ile yinele. Hangi durumda salınım küçük, hangisinde motorlar daha çok çalışıyor?',
        'Telemetri panelinde motor gerilimini iki koşuda karşılaştır; harcanan enerjiyi (J) yaz.',
        'Kp’yi 10’a indir; robotun yine devrildiğini gör ve nedenini P torku ile yerçekimi torkunu karşılaştırarak açıkla.',
      ],
      expected: [
        ['Ölçüm', 'Kuram', 'Simülasyon'],
        ['Devrilme süresi (Kp = Ki = Kd = 0)', f(fallT, 2, 's'), '0,48 s'],
        ['En büyük eğim, 4–10 s arası (Kp = 80, Kd = 4)', 'birkaç derece', '1,55°'],
        ['En büyük eğim, 4–10 s arası (Kp = 200, Kd = 8)', 'öncekinden küçük', '0,82°'],
      ],
      errors: [
        'MPU6050 ters takılır → açı işareti değişir, robot devrildiği yönün tersine koşar ve hemen düşer → açıyı seri monitörde denetle, gerekirse işaretini çevir.',
        'delay(50) gibi uzun bekleme eklenir → düzeltme geç kalır, salınım büyür → döngüyü 5 ms dolayında tut.',
        'Yalnız ivmeölçer açısı kullanılır → motor çalışınca açı sıçrar, robot titrer → jiroskopla tamamlayıcı süzgeç kur.',
        'integral sınırlanmaz → robot bir yana koşup hızlanır → toplamı küçük bir aralıkta tut.',
      ],
      questions: [
        'Başlangıç eğimi 3° yerine 1° olsaydı robot kaç saniyede devrilirdi?',
        'Ağırlık merkezi yukarı taşınırsa robot daha mı zor dengelenir?',
        'Döngü 5 ms sürüyor. Bir döngü boyunca denetimsiz kalan eğim yüzde kaç büyür?',
        'Önceki açı 4,0°, jiroskop −20 °/s, dt = 0,005 s, ivmeölçer 3,0° ise tamamlayıcı süzgeç (0,98/0,02) kaç derece verir?',
      ],
      answers: [
        `t = arcosh(48/1)/λ = ${f(Math.acosh(48) / balLam, 2, 's')}. Başlangıç eğimi üçte bire inse de süre yalnız ${f((Math.acosh(48) - Math.acosh(16)) / balLam, 2, 's')} uzar.`,
        'Hayır, daha kolaydır: atalet l ile kareli arttığından λ küçülür ve robot daha yavaş devrilir. Uzun bir sopayı avuçta dengelemek de bu yüzden kolaydır; ancak motor torku yetmelidir.',
        `e^(λ·0,005) − 1 = ${pct(100 * (Math.exp(balLam * 0.005) - 1), 1)}. Döngü 50 ms olsaydı bu oran ${pct(100 * (Math.exp(balLam * 0.05) - 1), 0)} olurdu.`,
        '0,98·(4,0 − 0,1) + 0,02·3,0 = 3,822 + 0,06 = 3,88°.',
      ],
      extend: [
        'Hedef açıyı 1° yapıp robotu yavaşça ileri yürüt; hızının zamanla nasıl arttığını ölç.',
        'Kv’yi 0 yap; robotun yerinde duramayıp sürüklendiğini izle.',
        'Çalışırken Kp’yi seri porttan değiştirip salınımın başladığı üst sınırı bul.',
      ],
    },
    uses: [
      'Kendi kendini dengeleyen kişisel taşıyıcılar ve tek tekerlekli kaykaylar.',
      'Fırlatma sırasında roketlerin itki yönünü değiştirerek dik tutulması.',
      'İki ayaklı robotlarda bilek ve kalça denetimi.',
    ],
    extend: [
      'Ters sarkacı durum uzayında yaz; açık çevrim özdeğerlerinden birinin neden pozitif olduğunu göster.',
      'LQR yöntemiyle kazanç seçimini araştırıp elle bulunan değerlerle karşılaştır.',
      'Motor gecikmesini (20 ms) modele ekleyip kararlı kalınabilecek en küçük sarkaç boyunu bul.',
    ],
  },

  'l20-sumo': {
    lab: {
      aim: 'Arama dönüşünün süresini iki PWM değerinde ölçmek, saldırı hızının raunt süresine etkisini görmek ve itişmede motorun mu lastiğin mi sınır koyduğunu hesaplamak.',
      theory: [
        'Yerinde dönüşte iki tekerlek zıt yönde aynı hızla döner; açısal hız ω = 2·v/B, B = 13 cm tekerlek açıklığıdır.',
        'Dönerken lastikler ve sarhoş teker yana ovalanır. Motor akımı düz gidiştekinden (197 mA) büyüktür; hesapta HUD’da okunan akım kullanılır.',
        'İtme kuvvetinin iki sınırı vardır: motorun kilitli torku/tekerlek yarıçapı ve lastiğin μ·N sürtünmesi. Küçük olan geçerlidir.',
        'Sonar yalnız dar bir koni görür. Dönüş çok hızlıysa rakip iki ölçüm arasında koniden çıkabilir; bu yüzden arama hızı sonsuza kadar artırılamaz.',
      ],
      design: [
        ['Büyüklük', 'Değer', 'Nasıl seçildi'],
        ['Motorların verebileceği itiş', f((2 * (KT_OUT * (VBAT / R_LOOP) - TT.gear * TT.tauF)) / BODY.wheelR, 1, 'N'), '2·(kilitli tork − sürtünme)/r'],
        ['Robotun çekiş sınırı', f(BODY.mu * BODY.driveShare * BODY.mass * G20, 1, 'N'), '0,9·0,8·0,38 kg·9,81'],
      ],
      procedure: [
        'Kodda d < 70 koşulunu geçici olarak d < 0 yap: robot yalnız arama dönüşü yapar. Sumo ringini aç, başlat.',
        'Üstten görünümde üç tam turu kronometreyle ölç, üçe böl. HUD’daki motor akımını not et.',
        'Arama hızını (200, −200) yapıp ölçümü yinele.',
        'Koşulu d < 70’e döndür. Saldırı hızı 255 iken ilk raundun ne kadar sürdüğünü oku.',
        'Saldırıyı 180 PWM’e düşür; süreyi karşılaştır.',
        'Rakip seviyesini zor yapıp aynı iki ayarla kaç raunt kazandığını tabloya yaz.',
      ],
      expected: [
        ['Ölçüm', 'Kuram', 'Simülasyon'],
        ['Bir tam dönüş (±150 PWM)', f(spinT(150, 0.2368), 2, 's'), '0,99 s'],
        ['Bir tam dönüş (±200 PWM)', f(spinT(200, 0.2509), 2, 's'), '0,77 s'],
        ['İlk rauntu kazanma (saldırı 255 PWM)', 'birkaç saniye', '2,2 s'],
        ['İlk rauntu kazanma (saldırı 180 PWM)', '255 PWM’den uzun', '2,7 s'],
      ],
      errors: [
        'Kenar sensörünün mantığı ters yazılır → robot siyah ringde durmadan geri kaçar → siyahta HIGH, beyaz kenarda LOW okunduğunu denetle.',
        'Geri kaçış süresi çok kısa tutulur → robot dönerken arkadan ringden düşer → geri süreyi en az gövde boyu kadar yol aldıracak biçimde seç.',
        'pulseIn yankı gelmeyince uzun süre bekler → kenar geç fark edilir → pulseIn’e zaman aşımı ver.',
        'Pil zayıfken yarışılır → itiş gücü düşer, robot geri itilir → maçtan önce pil gerilimini yük altında ölç.',
      ],
      questions: [
        'Robotun kütlesi 0,38 kg’dan 0,5 kg’a çıkarılırsa çekiş sınırı kaç N olur? Motorlar bunu karşılar mı?',
        'Rakibe doğru 60 cm/s ile giden 0,38 kg’lık robot, duran 0,4 kg’lık rakibe yapışırsa ortak hız kaç cm/s olur?',
        '±200 PWM’de sonar 30 ms’de bir ölçüyorsa iki ölçüm arasında robot kaç derece döner?',
        'Kenarda durma payı: 60 cm/s ile giden robot kenarı gördükten sonra motorlar kapatılsa kaç cm kayar?',
      ],
      answers: [
        `0,9·0,8·0,5·9,81 = ${f(0.9 * 0.8 * 0.5 * 9.81, 1, 'N')}. Motorların 4,9 N’u bunun üstündedir; ağırlık eklemek doğrudan itiş kazandırır.`,
        'Momentum korunur: 0,38·60/(0,38 + 0,4) = 29 cm/s. İlk çarpışmadan sonra itişi motorlar sürdürür.',
        `360/0,77 = 468 °/s; 30 ms’de ${f(468 * 0.03, 0)}°. Sonar konisi ±15° olduğundan rakip yine de kaçmaz, ama pay azalmıştır.`,
        `v²/(2a), a ≈ ${f(COAST / 100, 1)} m/s² (sürtünme ve yuvarlanma): ${f(coastCm(60), 1, 'cm')}. Beyaz bant 5 cm olduğundan motor kapatmak yetmez, geri sürmek gerekir.`,
      ],
      extend: [
        'Arama yönünü rakibin son görüldüğü yana çevir; zor rakibe karşı 10 maçlık kazanma oranını karşılaştır.',
        'Başlangıçta 0,3 s yana kaçıp sonra saldıran bir açılış yaz.',
        'İtişme uzun sürünce (1 s) geri çekilip açılı saldıran yeni bir durum ekle.',
      ],
    },
    uses: [
      'Mini sumo ve robot yarışmaları.',
      'Forklift ve çekici araçlarda çekiş hesabı.',
      'Depo robotlarında itme sırasında tekerlek kaymasının algılanması.',
    ],
    extend: [
      'Raunt sonucunu kütle, sürtünme ve ilk hızdan kestiren bir momentum–itki modeli kur.',
      'Durum makinesini geçiş tablosu olarak yaz; ulaşılamayan durum olup olmadığını denetle.',
      'Mıknatıs ya da vakumla normal kuvveti artırmanın robotik yarışmalarda neden sınırlandığını araştır.',
    ],
  },

  'l20-labirent': {
    lab: {
      aim: 'Sol el kuralıyla yazdığın kodu HIZ = 100’e göre yeniden ayarlayıp labirenti bitirmek; hızı, kavşak ve çıkmaz sayısını, bitiş süresini ölçmek.',
      theory: [
        'Sensör dizisi tekerleklerin 9 cm önündedir. Kavşak görülünce tekerlekler oraya gelene dek beklenen süre t = 9/v’dir; hız değişince bu süre de değişmelidir.',
        'Hız PWM’le orantılı olmadığı için süreyi oranla değil, ölçülmüş hızla hesaplamak gerekir.',
        'Sol el kuralı ağaç biçimli labirentte her çıkmaza en çok bir kez girer ve bitişi kesin bulur. Bedeli, gereksiz dallarda harcanan yoldur.',
        'Bitiş süresi yalnız yol/hız değildir: her dönüşte robot durur, döner ve yeniden hızlanır. Bu yüzden ölçülen süre alt sınırın üstündedir.',
      ],
      design: [
        ['Büyüklük', 'Değer', 'Nasıl seçildi'],
        ['HIZ = 100’de hız', f(speedAt(100), 1, 'cm/s'), 'motor denklemi (20.1)'],
        ['Kavşakta ilerleme süresi', f(9000 / speedAt(100), 0, 'ms'), '9 cm/hız'],
        ['Siyah–beyaz eşiği', '500', 'beyaz ≈ 100 ile siyah ≈ 900’ün ortası'],
      ],
      procedure: [
        'Uygulama adımındaki kodunu aç; HIZ’ı 100 yap.',
        'Kavşakta ilerleme süresini yeni hıza göre hesapla (yaklaşık 330 ms) ve koda yaz.',
        'Çizgi labirenti pistinde başlat. İlk düz parçada HUD’daki hızı oku.',
        'Seri monitörde yazılan kavşakları ve çıkmazları say.',
        'Bitişe varınca süreyi ve toplam yolu yaz; ortalama hızı bul.',
        'HIZ’ı 130 yapıp ilerleme süresini de uyarla. Robotun bitişi bulup bulmadığını izle; bulamazsa hangi kavşakta karıştığını yaz ve nedenini tartış.',
      ],
      expected: [
        ['Ölçüm', 'Kuram', 'Simülasyon'],
        ['Düz yolda hız (HIZ = 100)', f(speedAt(100), 1, 'cm/s'), '27,4 cm/s'],
        ['Geçilen kavşak sayısı', '10', '10'],
        ['Girilen çıkmaz sayısı', '3', '3'],
        ['Bitişe varış süresi (HIZ = 100)', '≥ ' + f(800 / speedAt(100), 0, 's') + ' (yalnız yol)', '37,3 s'],
      ],
      errors: [
        'İlerleme süresi hıza göre değiştirilmez → robot dönünce dizi çizginin yanına düşer ve yolu kaybeder → 9 cm/hız ile yeniden hesapla.',
        'Kavşak yalnız kenar sensörüyle tanınır → düz çizgide salınım kavşak sanılır → orta sensörün de siyah olmasını koş.',
        'Dönüş bitişi süreyle belirlenir → pil zayıfladıkça robot eksik döner → orta sensör yeni çizgiyi görene dek dön.',
        'Dönüşün başında sensör hemen okunur → eski çizgi yeni sanılır, robot hiç dönmez → önce çizgiden çıkacak kadar (200 ms) bekle.',
      ],
      questions: [
        'Ortalama hız, düz yoldaki 27,4 cm/s’den neden küçüktür? Yol 8,0 m olduğuna göre hesapla.',
        'Dönüşlere harcanan toplam süre yaklaşık kaç saniyedir?',
        'Kaydedilen dizi L, B, S ise kısa yolda ne yazılır? Açılarla göster.',
        'Kavşakta durmadan dönmek (virajı akıcı almak) süreyi kısaltır mı? Neyi zorlaştırır?',
      ],
      answers: [
        '800/37,3 = 21,4 cm/s. Robot her dönüşte durup yeniden hızlanır; çıkmazlarda 180° döner.',
        `37,3 − 800/27,4 = ${f(37.3 - 800 / 27.4, 0, 's')}. On kavşak ve üç çıkmaz için olay başına yaklaşık 0,6 s demektir.`,
        'Sol +90° (sola), geri 180°, düz 0°: toplam 270° sola, yani 90° sağa. Üçlünün yerine R yazılır.',
        'Kısaltır, ama robot dönerken kavşaktaki yolları okuyamayabilir. Yarışlarda ilk tur yavaş ve öğrenerek, ikinci tur ezberden ve akıcı koşulur.',
      ],
      extend: [
        'Kararları diziye kaydedip kısa yol kurallarıyla sadeleştir; iki turlu labirent pistinde ikinci tur süresini ölç.',
        'Kuralı sağ el kuralına çevirip aynı pistte kaç çıkmaza girdiğini karşılaştır.',
        'Kavşak türlerini farklı LED ya da buzzer sesiyle bildir.',
      ],
    },
    uses: [
      'Depo robotlarının ızgara üzerindeki kavşaklarda yön seçmesi.',
      'Boru ve kanal denetim robotlarının dallanan yolları taraması.',
      'Bilgisayar bilimindeki derinlik öncelikli arama yönteminin somut örneği.',
    ],
    extend: [
      'Labirenti düğüm ve kenarlardan oluşan bir çizge olarak yazıp en kısa yolu Dijkstra yöntemiyle bul.',
      'Sol el kuralının en kötü durumda gideceği yolun, toplam çizgi uzunluğunun iki katını aşmayacağını göster.',
      'Döngülü labirentte Trémaux işaretleme kuralını koda dök.',
    ],
  },

  'l20-engel': {
    lab: {
      aim: 'Engeli 30 cm’de gören robotun gerçekte kaç cm’de durduğunu iki hızda ölçmek; durma payını ölçüm aralığı ve serbest yuvarlanma yoluyla hesaplamak.',
      theory: [
        'Sonar 40 ms’de bir okunur. Engel eşiği iki ölçümün arasında geçilirse robot en çok v·0,04 s kadar fazladan yol alır.',
        'Motor kesilince robot serbest yuvarlanır. Yavaşlatan kuvvet dişli sürtünmesi ve yuvarlanma direncidir; yavaşlama ivmesi burada yaklaşık 3,3 m/s²’dir.',
        'Kalan mesafe ≈ eşik − v·0,04 − v²/(2a). Hız iki katına çıkınca son terim dört katına çıkar.',
        'İki sensörlü çizgi izleme zikzak yapar: düzeltme sırasında tekerleklerden biri geri döner. Bu yüzden HIZ = 200’de ortalama hız, düz gidiş hızından yaklaşık dörtte bir düşüktür. Durma hesabında bu ortalama hız kullanılır.',
      ],
      design: [
        ['Büyüklük', 'Değer', 'Nasıl seçildi'],
        ['Serbest yavaşlama ivmesi', f(COAST / 100, 1) + ' m/s²', '(sürtünme + yuvarlanma)/etkin kütle'],
        ['Yuvarlanma yolu, 48 cm/s', f(coastCm(48), 1, 'cm'), 'v²/(2a)'],
        ['Eşik', '30 cm', 'yol ve sonar gecikmesinin çok üstünde'],
      ],
      procedure: [
        'Görev kodunun bir kopyasında ENGEL = 30 yap; dolaşma yerine motorları durdurup yarım saniye sonra sonarı yeniden ölçen ve yazdıran birkaç satır koy.',
        'HIZ = 140 ile Çizgide engel pistini başlat. Seri monitörden durduktan sonraki uzaklığı oku.',
        'HUD’daki yolu süreye bölüp çizgi izlerken ortalama hızı bul.',
        'HIZ = 200 ile yinele; kalan mesafenin ne kadar azaldığını yaz.',
        'Sonar aralığını 40 ms’den 200 ms’ye çıkar. Kalan mesafenin koşudan koşuya nasıl oynadığını gözle.',
        'Asıl göreve dön: dolaşma kodunu geri koyup robotun çarpmadan bir tur attığını doğrula.',
      ],
      expected: [
        ['Ölçüm', 'Kuram', 'Simülasyon'],
        ['Durduktan sonra ön sonar (HIZ = 140, ENGEL = 30)', f(30 - 35.5 * 0.04 - coastCm(35.5), 1, 'cm'), '27 cm'],
        ['Durduktan sonra ön sonar (HIZ = 200, ENGEL = 30)', f(30 - 47.8 * 0.04 - coastCm(47.8), 1, 'cm'), '24 cm'],
        ['Çizgi izlerken ortalama hız (HIZ = 200)', f(speedAt(200), 1, 'cm/s') + ' (düz gitse)', '47,8 cm/s'],
      ],
      errors: [
        'Sonarın TRIG ve ECHO kabloları ters bağlanır → mesafe hep 0 okunur → 11 TRIG, 12 ECHO olmalı.',
        'd > 0 koşulu unutulur → yankı gelmeyince (0) robot boş yolda dolaşmaya kalkar → 0’ı “engel yok” say.',
        'Dolaşma sırasında çizgi sensörleri hemen okunur → robot ayrıldığı çizgiyi bulup kutuya döner → önce çizgiden yeterince uzaklaş.',
        'Sonar her döngüde ölçülür → çizgi izleme yavaşlar, robot virajda çizgiyi kaçırır → ölçümü millis() ile seyrelt.',
      ],
      questions: [
        'HIZ = 200’de çarpmadan durmak için en küçük ENGEL değeri yaklaşık kaç cm’dir?',
        'Sonar ölçüm aralığı 200 ms olsaydı en kötü durumda kaç cm eklenirdi?',
        'Motorları kapatmak yerine ters yönde kısa süre sürmek neyi değiştirir?',
        'Kutunun yanından geçerken robotun merkezi çizgiden en az kaç cm uzaklaşmalı? (Kutu 14 cm, robot yarıçapı 9 cm)',
      ],
      answers: [
        `Durma payı 47,8·0,04 + ${f(coastCm(47.8), 1)} = ${f(47.8 * 0.04 + coastCm(47.8), 1, 'cm')}. Sonar okuması ve zikzak payıyla 8–10 cm güvenli olur.`,
        '47,8·0,2 = 9,6 cm. Durma yolu birden üç katına çıkar; bu yüzden ölçüm sıklığı da fren kadar önemlidir.',
        'Yavaşlama ivmesi lastik sürtünme sınırına (yaklaşık 7 m/s²) kadar artar, yol yarıya iner. Süre fazla tutulursa robot geri gitmeye başlar.',
        '14/2 + 9 = 16 cm; ölçüm ve yön hatası için birkaç cm pay eklenir.',
      ],
      extend: [
        'Engel yaklaştıkça hızı kademeli düşüren (d ile orantılı) bir yaklaşma yaz ve durma payını karşılaştır.',
        'Engelin hareket edip gittiği durumda 2 s bekleyip yola devam eden bir durum ekle.',
        'Dolaşmayı soldan yapan ikinci bir yol tanımla; duvara yakın olan yana göre seçim yaptır.',
      ],
    },
    uses: [
      'Araçlarda otomatik acil fren ve güvenli takip mesafesi hesabı.',
      'Hastane ve otel taşıma robotlarının insanların çevresinden dolaşması.',
      'Depo araçlarında lazer tarayıcıyla durma bölgesi tanımlanması.',
    ],
    extend: [
      'Durma payını hız, ölçüm aralığı ve ivmenin fonksiyonu olarak yazıp hangi terimin hangi hızda baskın olduğunu bul.',
      'Yanlış yankıları elemek için üç ölçümün ortancasını alan bir süzgeç yaz ve gecikmesini hesapla.',
      'Dolaşma yolunu Bézier eğrisiyle planla; dönüş yarıçapının tekerlek hızlarına etkisini göster.',
    ],
  },
};

// ---------------------------------------------------------------- seviye 20 (9–16)
/** P denetimli konvoyda kalıcı aralık: PWM = KP·(d − 30) → d = 30 + PWM(v)/KP */
const gapP = (v, kp) => 30 + pwmFor(v) / kp;
/** Koninin kenar ışını (15°) boşluğu sınırlayan aracın yan yüzünü ESIK uzaklığında bırakır */
const gapSeen = (L, esik) => L - 2 * esik * Math.sin((15 * Math.PI) / 180);
/** LDR gözünün aydınlığı: ortam + k·g/d², g = ((1 + cos φ)/2)²; göz 8 cm önde, 4 cm yanda, 30° dışa bakar */
const eyeLux = (s) => {
  const [th, sx, sz] = [-0.4, -110, 70];
  const x = sx + 8 * Math.cos(th) - 4 * s * Math.sin(th);
  const z = sz + 8 * Math.sin(th) + 4 * s * Math.cos(th);
  const [dx, dz] = [90 - x, 60 - z];
  const d = Math.hypot(dx, dz, 12);
  const a = th + s * 0.52;
  const cos = (Math.cos(a) * dx + Math.sin(a) * dz) / d;
  return 20 + (400 * ((1 + cos) / 2) ** 2) / (d / 100) ** 2;
};
const luxL = eyeLux(-1);
const luxR = eyeLux(1);
/** Süpürge odasının temizlenebilir alanı (m²): 3 × 2,4 m − kanepe − dolap − saksı − 4 masa ayağı */
const ROOM = 3 * 2.4 - 1.3 * 0.44 - 0.46 * 0.8 - 0.24 ** 2 - 4 * 0.05 ** 2;
/** 1:6 eğimde (yatay 60, yükselme 10 cm) motor başına ek akım */
const dIslope = (BODY.mass * G20 * Math.sin(Math.atan(10 / 60)) * BODY.wheelR) / 2 / KT_OUT;
/** Yalnız P (KP = 6, ILERI = 95) ile yokuştaki denge hızı */
const vClimbP = solve((v) => pwmFor(v, I_CRUISE + dIslope) - 95 - 6 * (30 - v), 0, 1, 40);

const L20B = {
  'l20-koridor': {
    lab: {
      aim: 'Koridorda ortalama ve en büyük sapmayı KP = 2,5, KD = 75 ile ölçmek; D’siz ve büyük P’li ayarla (KP = 5, KD = 0) duvara çarpmaya kadar geçen süreyi bulmak.',
      theory: [
        'Hata iki yan sonarın farkıdır. Robot ortadan y kadar saparsa sağ ölçüm y kadar azalır, sol y kadar artar; hata sapmanın iki katıdır.',
        'P düzeltmesi dönüş hızını belirler, konumu değil. Robot ortaya vardığında hâlâ açılıdır: yalnız P’yle sistem salınır, motor ve sonar gecikmesi salınımı büyütür.',
        'D terimi sapmanın değişim hızını görür ve robot ortaya yaklaşırken ters yönde düzeltme verir. Türev milisaniye başına hesaplandığı için KD sayısı KP’den çok büyüktür.',
        'Robotun yarıçapı 9 cm, koridorun yarı genişliği 25 cm’dir: merkez ortadan 16 cm saparsa gövde duvara değer.',
        'Ön sonar 30 cm’den yakını görünce kod hızı 130 PWM’e düşürür. Bitiş süresi bu yüzden yol/düz hız oranından uzundur.',
      ],
      design: [
        ['Büyüklük', 'Değer', 'Nasıl seçildi'],
        ['Düz hız (200 PWM)', f(speedAt(200), 0, 'cm/s'), 'motor denklemi (20.1)'],
        ['Virajda hız (130 PWM)', f(speedAt(130), 0, 'cm/s'), 'aynı denklem'],
        ['İzin verilen en büyük sapma', '16 cm', '25 − 9'],
      ],
      procedure: [
        'Kodda KP = 5.0, KD = 0.0 iken Virajlı koridor pistini başlat; HUD’da çarpma sayısı 1 olduğu andaki süreyi yaz.',
        'KP = 2.5, KD = 75.0 yap, baştan başlat ve robotun koridor sonunda durmasını bekle.',
        'HUD’dan ortalama ve en büyük sapmayı, süreyi ve yolu oku.',
        'Telemetri panelinde iki koşunun sağ ve sol motor gerilimlerini karşılaştır; hangisinde fark sürekli işaret değiştiriyor?',
        'KD = 150 ve KD = 300 ile yinele; üç koşunun ortalama sapmasını tabloya koy.',
        'constrain sınırını ±80 yerine ±30 yapıp virajda ne olduğunu gözle.',
      ],
      expected: [
        ['Ölçüm', 'Kuram', 'Simülasyon'],
        ['Koridoru bitirme süresi (KP = 2,5, KD = 75)', '≥ ' + f(598 / speedAt(200), 1, 's') + ' (virajsız)', '10,5 s'],
        ['Ortalama sapma (KP = 2,5, KD = 75)', '0 cm (ideal)', '5,8 cm'],
        ['En büyük sapma (KP = 2,5, KD = 75)', '16 cm’den küçük', '11,6 cm'],
        ['İlk çarpmaya kadar süre (KP = 5, KD = 0)', 'salınım büyür, çarpar', '4,9 s'],
      ],
      errors: [
        'Sağ ve sol sonarın ECHO kabloları yer değiştirir → robot ortaya değil duvara döner → pin sırasını seri monitörde elinle tek tek kapatarak denetle.',
        'Hata mutlak değerle alınır → robot hep aynı yana döner → hatanın işaretini koru.',
        'Türev hesaplanırken geçen süre 0 olabilir → düzeltme bir anda sınıra dayanır → süreyi en az 1 ms kabul et.',
        'Sonarlar aynı anda tetiklenir → biri ötekinin yankısını duyar, ölçüm sıçrar → sırayla ölç.',
      ],
      questions: [
        'Sağ sonar 22 cm, sol 16 cm okuyor. Robot ortadan kaç cm sapmış ve hangi yanda?',
        'Aynı anda hata 60 ms’de 0’dan 6 cm’ye çıktıysa KP = 2,5, KD = 75 ile düzeltme kaç PWM’dir?',
        'Neden ortalama sapma sıfır olmuyor?',
        'Koridor 50 cm’den 40 cm’ye daralırsa kod değişmeden çalışır mı?',
      ],
      answers: [
        'Fark 6 cm, sapma yarısı: 3 cm. Sağ taraf daha uzak olduğuna göre robot solda duruyor.',
        '2,5·6 + 75·(6/60) = 15 + 7,5 = 22,5 PWM.',
        'Virajda robot dönmeye başlamak için önce hata görmek zorundadır; koridor kıvrıldıkça hata yeniden doğar. Kalan sapmayı ön görü (viraj bilgisi) azaltır.',
        'Ortayı yine bulur, çünkü hata farktan hesaplanır. Ama izin verilen sapma 20 − 9 = 11 cm’ye iner; ölçülen 11,6 cm’lik en büyük sapma çarpmaya yeter.',
      ],
      extend: [
        'Virajda hızı ön uzaklığa göre kademeli düşür; süre ile sapmayı birlikte iyileştirmeyi dene.',
        'Tek yan sonarla, duvardan seçtiğin sabit bir uzaklıkta giden bir duvar izleme yaz ve sapmayı karşılaştır.',
        'Ölçümleri üçlü ortanca süzgeçten geçir; D teriminin titremesi azalıyor mu?',
      ],
    },
    uses: [
      'Hastane ve otel koridorlarında çalışan taşıma robotları.',
      'Maden ve tünel araçlarında duvara eşit uzaklıkta gitme.',
      'Boru içi denetim robotlarının eksende tutulması.',
    ],
    extend: [
      'Robotun yanal hareketini ikinci mertebe sistem olarak yazıp doğal frekansın hız ve KP ile değişimini bul.',
      'Duvarda kapı açıklığı varken sonarın birden büyümesini algılayan ve o an tek duvarı izleyen bir kural yaz.',
      'Üç sonarın ölçümünü kullanarak koridor genişliğini de kestiren bir hesap ekle.',
    ],
  },

  'l20-konvoy': {
    lab: {
      aim: 'Yalnız P ile (KP = 8) kalan aralık hatasını ölçüp hesapla karşılaştırmak; I ve D eklendiğinde (KP = 4, KI = 2, KD = 1,5) hatanın karesel ortalamasını ve en yakın aralığı bulmak.',
      theory: [
        'Kod 40 ms’de bir aralığı ölçer; hedeften farkı KP, KI ve KD ile PWM’e çevirir.',
        'Sabit hızda gitmek sıfırdan büyük bir PWM gerektirir. Yalnız P’de bu PWM ancak hata varken çıkar: aralık = 30 + PWM(v)/KP.',
        'KP büyüdükçe kalıcı hata küçülür ama salınım artar. I terimi gereken PWM’i kendi biriktirir ve kalıcı hatayı sıfıra indirir.',
        'D terimi aralığın değişim hızıyla orantılıdır: lider fren yapınca robot, aralık hedefin altına inmeden yavaşlar.',
        'Lider burada 25, 40, 12, 0, 35 ve 20 cm/s hızlarla 24 s’lik bir çevrim izler. Karesel ortalama hata bütün bu geçişleri kapsar.',
      ],
      design: [
        ['Büyüklük', 'Değer', 'Nasıl seçildi'],
        ['25 cm/s için PWM', f(pwmFor(25), 0), 'motor denkleminin tersi'],
        ['Kalıcı hata, KP = 8', f(pwmFor(25) / 8, 1, 'cm'), 'PWM/KP'],
      ],
      procedure: [
        'Kodda KP = 8.0, KI = 0.0, KD = 0.0 yap; Konvoy pistini seç ve başlat.',
        'Lider 25 cm/s ile giderken (2,5–4,5 s arası) HUD’daki aralığı birkaç kez oku, ortalamasını al.',
        'Lider hızlanınca aralığın nasıl değiştiğini yaz; formülle karşılaştır.',
        'KP = 4.0, KI = 2.0, KD = 1.5 yap. 20 s sonunda HUD’dan aralık hatasını ve en yakın aralığı oku.',
        'KD’yi 0 yap; lider durduğunda en yakın aralığın ne kadar azaldığını ölç.',
        'constrain(integral…) satırındaki üst sınırı 60’tan 300’e çıkar. Liderin durup kalktığı anlarda ne değişiyor?',
      ],
      expected: [
        ['Ölçüm', 'Kuram', 'Simülasyon'],
        ['Aralık, lider 25 cm/s iken (KP = 8, KI = KD = 0)', f(gapP(25, 8), 1, 'cm'), '42,0 cm'],
        ['Aralık hatası, karesel ortalama (KP = 4, KI = 2, KD = 1,5)', '10 cm’den küçük (hedef)', '4,9 cm'],
        ['En yakın aralık (KP = 4, KI = 2, KD = 1,5)', '0’dan büyük (çarpma yok)', '23,3 cm'],
      ],
      errors: [
        'Hata ters işaretle alınır (30 − d) → robot liderden uzaklaştıkça durur, yaklaşınca hızlanıp çarpar → hata = ölçülen − hedef olmalı.',
        'Sonar her döngüde ölçülür → çizgi izleme gecikir, robot virajda çizgiyi kaçırır → ölçümü 40 ms’de bir yap.',
        'Yankı gelmeyince 0 dönmesi “çok yakın” sanılır → lider sonar konisinden çıkınca robot durur ve bir daha kalkmaz → 0 okumasını geçersiz say, son geçerli değeri kullan.',
        'integral sınırlanmaz → lider uzun durduktan sonra robot hedefi aşıp yaklaşır → integrali sınırla ve çok yakında sıfırla.',
      ],
      questions: [
        'Lider 40 cm/s’ye çıkınca KP = 8 ile kalıcı aralık kaç cm olur?',
        'KP = 8, KI = KD = 0 iken lider durursa robot hangi aralıkta durur?',
        'Aralık bir ölçümde (40 ms) 34 cm’den 32,8 cm’ye indi. KD = 1,5 kaç PWM’lik düzeltme verir?',
        'Gerçek araçlarda takip mesafesi neden sabit değil, hızla orantılı seçilir?',
      ],
      answers: [
        `PWM ≈ ${f(pwmFor(40), 0)}: 30 + ${f(pwmFor(40), 0)}/8 = ${f(gapP(40, 8), 0, 'cm')}.`,
        'Hedefte değil. Komut 8·e, kalkış eşiği olan 85 PWM’in altına inince motor robotu götüremez: e ≈ 85/8 ≈ 11 cm, aralık yaklaşık 40 cm. Yalnız P’de duruşta da kalıcı hata vardır.',
        'de/dt = −1,2/0,04 = −30 cm/s; KD·de/dt = −45 PWM. P terimi aynı anda yalnız +11 PWM verir (KP = 4).',
        'Tepki süresinde alınan yol hızla orantılıdır. Hıza bağlı mesafe konvoyda frenlerin arkaya doğru büyüyerek yayılmasını da önler.',
      ],
      extend: [
        'Hedefi 15 + 0,5·hız biçiminde tanımla; en yakın aralığın değişimini karşılaştır.',
        'Sonar okumasını üçlü ortancadan geçirip D terimindeki sıçramaları azalt.',
        'Fren algılanınca (de/dt −40 cm/s’den küçük) LED’i yakan bir uyarı ekle.',
      ],
    },
    uses: [
      'Otomobillerde uyarlanabilir hız sabitleyici.',
      'Kamyon konvoylarında yakıt tasarrufu için yakın takip.',
      'Depo araçlarının koridorda birbirini izlemesi.',
    ],
    extend: [
      'Üç araçlı bir konvoyda aralık hatasının öndekinden arkadakine büyüyüp büyümediğini (dizi kararlılığı) hesapla.',
      'Liderin hızını sonardan kestirip ileri besleme olarak ekle; kalıcı hatanın KI = 0’da bile kaybolduğunu göster.',
      'Frenleme ivmesi ve tepki süresinden güvenli takip mesafesi formülünü türet.',
    ],
  },

  'l20-odometri': {
    lab: {
      aim: 'Aynı 80 cm’lik düz yolu CHANGE ve RISING kesmesiyle gidip kodun tahminini gerçek yolla karşılaştırmak; ölçek hatasının odometride nasıl gizlendiğini görmek.',
      theory: [
        'Odometri yalnız tekerleklerin dönüşünü bilir. Kod her kesmeyi ADIM kadar yol sayar; ADIM yanlışsa kod bunu fark edemez.',
        'ADIM turda 40 kenara göre yazılmıştır. Kesme RISING ise turda 20 kenar gelir; robot hesapladığının iki katı yol alır ama tahmini yine hedefi gösterir.',
        'Konum küçük adımlarla güncellenir: x += d·cos θ, y += d·sin θ. Yön hatası her adımda biraz yana kayma ekler ve hata yolla büyür.',
        'Bir tekerleğin çapı ya da açıklık değeri hatalıysa hata her turda aynı yönde birikir. Kayma ise rastgele hata ekler.',
      ],
      procedure: [
        'setup içindeki git(120, 60), git(40, 90) ve git(0, 0) satırlarını geçici olarak kaldır; yalnız git(80, 0) kalsın.',
        'Kesmeler CHANGE iken Odometri pistini başlat. Robot durunca HUD’daki yolu ve seri monitördeki Tahmin satırını yaz.',
        'İki attachInterrupt satırında CHANGE yerine RISING yaz ve yinele.',
        'İki koşuda gerçek yol ile tahminin oranını hesapla.',
        'Silinen satırları geri koy, CHANGE ile bütün rotayı koş; başlangıca uzaklığı HUD’dan oku.',
        'ACIKLIK değerini 13 yerine 12 yapıp rotayı yinele. Hata artık hangi noktalarda ortaya çıkıyor?',
      ],
      expected: [
        ['Ölçüm', 'Kuram', 'Simülasyon'],
        ['Gerçek yol, CHANGE (hedef 80 cm)', '80 cm', '82,5 cm'],
        ['Kodun tahmini x, CHANGE', '80 cm', '82,4 cm'],
        ['Gerçek yol, RISING (hedef 80 cm)', '160 cm', '160,4 cm'],
        ['Kodun tahmini x, RISING', '80 cm', '80,3 cm'],
      ],
      errors: [
        'ADIM ile kesme kipi uyuşmaz → tahmin doğru görünür, robot yanlış yerdedir → bilinen bir uzunluğu metreyle ölçüp doğrula.',
        'Geri giderken yön işareti güncellenmez → robot gerilediği hâlde x artar → sayaçları motor komutunun işaretiyle çarp.',
        'Motor durunca sayım hemen kesilir → her noktada 1–2 cm hata birikir → tekerlekler tam durana dek saymaya devam et.',
        'atan2’nin girdileri (dy, dx) yer değiştirir → robot 90° yanlış yöne döner → sırayı dy, dx olarak yaz.',
      ],
      questions: [
        'CHANGE koşusunda robot 80 yerine 82,5 cm gitti ama tahmin de 82,4 cm. Bu bir ölçüm hatası mıdır?',
        'Sol tekerlek 6,6 cm, sağ 6,5 cm çaplı. 2 m düz gidişte kod farkında olmadan robot kaç derece döner?',
        'Robot 26 cm yay çizerken (merkez yolu) yönü 90° değişti. Dönüş yarıçapı kaç cm’dir?',
        'Odometri hatası neden sıfırlanamaz? Hangi yardımcı bilgi hatayı düzeltebilir?',
      ],
      answers: [
        'Hayır, durma payıdır. Kod hedefe 1 cm kala motorları keser, robot yavaşlarken biraz daha gider; bu yol da sayıldığından tahmin doğrudur.',
        `Tur sayısı aynı, yol farkı 200·(0,1/6,55) = 3,05 cm. Δθ = 3,05/13 = 0,235 rad = ${f(((200 * (0.1 / 6.55)) / 13) * 57.3, 0)}°. Küçük bir çap farkı büyük yön hatası yapar.`,
        `r = s/Δθ = 26/(π/2) = ${f(26 / (Math.PI / 2), 1, 'cm')}.`,
        'Her adımın hatası öncekine eklenir, geri dönüp düzelten bir ölçüm yoktur. Duvar uzaklığı, yerdeki işaret, jiroskop ya da GPS gibi dış bir gönderge gerekir.',
      ],
      extend: [
        'Aynı kareyi bir kez sağa, bir kez sola dönerek çiz; hatanın yönünden açıklık ve çap hatasını ayır.',
        'Tahmin edilen konumu her 100 ms’de seri çizicide göster, üstten görünümdeki izle karşılaştır.',
        'Jiroskop ekleyip yönü ondan, yolu enkoderden al; başlangıca uzaklığı karşılaştır.',
      ],
    },
    uses: [
      'Robot süpürge ve çim biçme robotlarının konum kestirimi.',
      'GPS’in çekmediği tünellerde araç navigasyonu.',
      'Mars yüzey araçlarının sürüş takibi.',
    ],
    extend: [
      'UMBmark yöntemini araştır ve tekerlek çapı ile açıklık hatasını ayıran iki denklemi yaz.',
      'Konum belirsizliğinin yolla büyümesini hata elipsi olarak çiz.',
      'Enkoder ve jiroskop verisini birleştiren basit bir Kalman süzgeci kur.',
    ],
  },

  'l20-park': {
    lab: {
      aim: 'Sağ yan sonarla iki park boşluğunu 25 cm ve 35 cm eşikle ölçmek; ölçülen uzunluğun gerçek uzunluktan neden kısa çıktığını koni geometrisiyle hesaplamak.',
      theory: [
        'Sonar bir çizgi değil ±15°’lik bir koni görür ve konideki en yakın yüzeyi bildirir. Boşluğun başında ve sonunda koninin kenarı hâlâ yandaki araca çarpar.',
        'Kod, mesafe ESIK’i aşınca boşluk başladı der. Koni kenarındaki ışın aracın yan yüzünü ESIK uzaklığında yakaladığı sürece okuma eşiğin altındadır; bu an yatayda ESIK·sin 15° kadar gecikme demektir.',
        'İki uçta aynı kayıp olur: ölçülen = gerçek − 2·ESIK·sin 15°. Kayıp boşluğun boyuna bağlı değildir.',
        'Robot boşluğun başını ve sonunu enkoder konumundan okur. Sonar okuma aralığı ve 0,52 cm’lik enkoder adımı ölçüme yaklaşık ±1 cm belirsizlik katar.',
        'Eşik, araç yanı uzaklığı (19 cm) ile kaldırım uzaklığı (39 cm) arasında seçilmelidir.',
      ],
      design: [
        ['Büyüklük', 'Değer', 'Nasıl seçildi'],
        ['Kayıp, ESIK = 25', f(30 - gapSeen(30, 25), 1, 'cm'), '2·25·sin 15°'],
        ['Kayıp, ESIK = 35', f(30 - gapSeen(30, 35), 1, 'cm'), '2·35·sin 15°'],
        ['GEREKEN', '20 cm', 'iki eşikte de dar boşluğun üstünde, geniş boşluğun altında'],
      ],
      procedure: [
        'Kodda ESIK = 25, GEREKEN = 20 yap. Paralel park pistini seç, başlat.',
        'Seri monitörde yazılan iki Bosluk değerini kaydet.',
        'ESIK = 35 yapıp yinele; iki boşluğun da kısaldığını gör.',
        'Gerçek uzunluklardan (30 ve 50 cm) ölçülenleri çıkar; farkı 2·ESIK·sin 15° ile karşılaştır.',
        'Robot park ettikten sonra HUD’daki park açısını oku.',
        'ESIK = 18 ve ESIK = 45 dene. Robotun neden boşluk bulamadığını sonar okumalarıyla açıkla.',
      ],
      expected: [
        ['Ölçüm', 'Kuram', 'Simülasyon'],
        ['Dar boşluk (30 cm), ESIK = 25', f(gapSeen(30, 25), 1, 'cm'), '16,6 cm'],
        ['Geniş boşluk (50 cm), ESIK = 25', f(gapSeen(50, 25), 1, 'cm'), '37,3 cm'],
        ['Dar boşluk (30 cm), ESIK = 35', f(gapSeen(30, 35), 1, 'cm'), '11,4 cm'],
        ['Geniş boşluk (50 cm), ESIK = 35', f(gapSeen(50, 35), 1, 'cm'), '32,1 cm'],
      ],
      errors: [
        'GEREKEN gerçek araç boyuna göre seçilir → robot uygun boşluğu da dar sanıp geçer → eşiği sonarın gördüğü kısalmış uzunluğa göre ver.',
        'İlk araçtan önceki açık alan boşluk sayılır → robot duvarın önüne park eder → önce bir araç görülmesini koşul yap.',
        'Boşluk uzunluğu süreyle ölçülür → pil zayıfladıkça boşluklar uzun görünür → enkoder konumunu kullan.',
        'Yan sonar öne ya da arkaya eğik takılır → boşluğun ortası kayar, robot bir araca değer → sensörü gövdeye tam dik monte et.',
      ],
      questions: [
        'Boşluğun ölçülen boyu kısa çıktığı hâlde robot neden tam ortaya park edebiliyor?',
        'ESIK = 25 ile 40 cm’lik bir boşluk kaç cm ölçülür?',
        'Dar boşlukta kuram ile ölçüm arasındaki yaklaşık 0,5 cm fark nereden gelir?',
        'Robotun çapı 18 cm. Yerinde dönerek park eden bu robot için 30 cm’lik boşluk neden güvenli sayılmaz?',
      ],
      answers: [
        'Kayıp iki uçta eşittir; başlangıç ne kadar geç, bitiş o kadar erken bulunur. Orta nokta değişmez.',
        `40 − ${f(40 - gapSeen(40, 25), 1)} = ${f(gapSeen(40, 25), 1, 'cm')}.`,
        'Sonar okumaları arasında robot yaklaşık 0,5 cm ilerler ve enkoder de 0,52 cm’lik adımlarla sayar. Geçiş anı bir iki adım kayabilir.',
        'Her yanda yalnız 6 cm kalır. Dönüş merkezi, odometri ve durma hatalarının toplamı bu payı tüketebilir.',
      ],
      extend: [
        'İki boşluktan daha uygun olanı seçmek için bütün sırayı tarayıp sonra geri dönen bir sürüm yaz.',
        'Ön sonarla kaldırıma yaklaşma hızını uzaklığa göre azalt; durma uzaklığının yayılımını ölç.',
        'Boşluğun sonunu bulunca robotu geri geri yay çizerek park ettiren (araba benzeri) bir yol dene.',
      ],
    },
    uses: [
      'Otomobillerde otomatik park yardımı.',
      'Depo raflarında boş göz arayan taşıyıcılar.',
      'Üretim bandında parçalar arası boşluğun ölçülmesi.',
    ],
    extend: [
      'Koni açısı 7° olan bir lazer uzaklık ölçerle kaybın ne olacağını hesapla ve doğruluğu karşılaştır.',
      'Ackermann direksiyonlu bir aracın sığabileceği en kısa boşluğu dönüş yarıçapından türet.',
      'Koni modelini tersine çevirip ölçülen uzunluktan gerçek uzunluğu veren düzeltmeyi koda ekle.',
    ],
  },

  'l20-jiro': {
    lab: {
      aim: 'Kaygan zeminde 45° ve 180°’lik dönüşleri önce enkoderle, sonra jiroskopla yaptırıp gövdenin gerçekte kaç derece döndüğünü ölçmek.',
      theory: [
        'Enkoder tekerleğin döndüğünü ölçer. Zemin kayganken gövde ile tekerlek aynı hareketi yapmaz: motorlar kesildiğinde tekerlekler durur, gövde ataletiyle kaymaya devam eder.',
        'Enkoderle dönüş bu yüzden istenenden fazla çıkar; ölçülen fark %5’in çok üstündedir ve beklenen bir sonuçtur. Fazlalık, gövdenin dönüş hızına bağlıdır: 45°’de robot tam hızlanamaz, 180°’de hızlanmıştır.',
        'Jiroskop gövdenin açısal hızını ölçer, açı bunun zamana göre toplamıdır. Kayma olsa da olmasa da gövdenin gerçek açısını görür.',
        'Jiroskoplu kod motorları kestikten sonra açıyı yeniden okur ve hata 2°’den büyükse ters yönde düzeltir, ama en çok üç deneme yapar. Her denemenin sonunda gövde biraz kaydığından birkaç derece hata kalabilir.',
      ],
      procedure: [
        'Kodda JIRO = false yap. setup’taki for döngüsünü yoruma al, yerine sagaDon(45); ve açıyı yazdıran bir satır koy.',
        'Kaygan zeminde kare pistini başlat. Robot durunca seri monitördeki açıyı yaz.',
        'Dönüşü 180° yap, baştan başlat ve açıyı oku.',
        'JIRO = true yapıp iki ölçümü de yinele.',
        'Hata/istenen açı oranını dört durum için hesapla.',
        'for döngüsünü geri koyup kareyi iki yöntemle çizdir; başlangıca uzaklığı HUD’dan karşılaştır.',
      ],
      expected: [
        ['Ölçüm', 'Kuram', 'Simülasyon'],
        ['Gerçek dönüş, enkoderle (istenen 45°)', '45° (kaymasız)', '50,3°'],
        ['Gerçek dönüş, enkoderle (istenen 180°)', '180° (kaymasız)', '197,6°'],
        ['Gerçek dönüş, jiroskopla (istenen 45°)', '45°', '45,9°'],
        ['Gerçek dönüş, jiroskopla (istenen 180°)', '180°', '182,5°'],
      ],
      errors: [
        'calcOffsets sırasında robot elde tutulur → açı dururken bile kayar → ofset ölçümünde robotu kıpırdatma.',
        'mpu.update() seyrek çağrılır → açı eksik toplanır, robot fazla döner → bekleme döngülerinin içinde de çağır.',
        'İşaret karıştırılır (sola dönüş artı) → robot hedeften uzaklaşıp dönmeye devam eder → sagaDon hedefi azaltmalıdır.',
        'SDA ile SCL ters bağlanır → açı hep 0 okunur, dönüş 4 s sonra zaman aşımıyla biter → SDA A4’e, SCL A5’e.',
      ],
      questions: [
        'Enkoderle 180° dönüşte bağıl hata yüzde kaç? Bir karede dört dönüş yerine üç dönüş varsa toplam yön hatası yaklaşık kaç derece olur? (Dönüş başına 10° al)',
        'Jiroskop ofseti 0,2 °/s kaymışsa 13 s süren karede kaç derece hata birikir?',
        'Jiroskoplu dönüşte 1° içinde motorlar kesildiği hâlde neden 182,5° ölçüldü?',
        'Zemin kaygan değilse enkoderli dönüş neden belirgin biçimde iyileşir?',
      ],
      answers: [
        `17,6/180 = ${pct((17.6 / 180) * 100, 0)}. Üç dönüşte 30° birikir: son kenar başlangıca değil, yana doğru gider.`,
        '0,2·13 = 2,6°. Kısa görevde küçük kalır; dakikalarca süren görevde düzeltme gerekir.',
        'Motorlar kesilince gövde kaygan zeminde dönmeyi sürdürür: ilk denemede hedefi 20° kadar aşar, kod geri döndürür. Üçüncü denemeden sonra düzeltme yapılmadığı için birkaç derece kalır. dur(250); satırından sonra açıyı yazdırırsan bunu adım adım görürsün.',
        'Lastik gövdeyi hemen durdurur; tekerlekle gövde birlikte hareket eder. Fazlalık yalnız kısa durma yolundan gelir.',
      ],
      extend: [
        'Dönüş sonunda hızı açı hatasıyla orantılı düşür; düzeltme sayısını azalt.',
        'Kodu Odometri pistinde (normal zemin) koşturup enkoderli dönüşün hatasını karşılaştır.',
        'Robot 60 s dururken açıyı kaydet; kayma hızını (°/dk) hesapla.',
      ],
    },
    uses: [
      'Dron ve uçaklarda yönelim ölçümü.',
      'Otomobillerde elektronik denge programının savrulmayı algılaması.',
      'Telefonlarda ekran döndürme ve görüntü sabitleme.',
    ],
    extend: [
      'Enkoder açısı ile jiroskop açısının farkından kayma algılayan bir uyarı yaz.',
      'Manyetometre ekleyip jiroskop kaymasını tamamlayıcı süzgeçle düzelt.',
      'Sürtünme katsayısı 0,3 iken gövdenin durma açısını tork ve ataletten hesapla.',
    ],
  },

  'l20-isik': {
    lab: {
      aim: 'Başlangıç noktasında iki LDR gözünün gördüğü ışığı lamba modelinden hesaplayıp ADC okumasına çevirmek; robotun BAZ = 170 ile üç lambayı kaç saniyede topladığını ölçmek.',
      theory: [
        'Lambadan gelen aydınlık uzaklığın karesiyle azalır; göz lambaya ne kadar dik bakıyorsa o kadar çok ışık alır. Ortamda ayrıca 20 lx sabit ışık vardır.',
        'LDR direnci ışıkla azalır: burada R = 10 kΩ·(E/10)^(−0,8). 1 kΩ ile kurulan bölücüde ışık arttıkça analog girişin gerilimi yükselir.',
        'Direnç–ışık ilişkisi doğrusal değildir: 1,4 kat fazla ışık, okumayı 1,2 kat artırır. Robotun ihtiyacı olan ise yalnız iki gözün farkının işaretidir.',
        'Kod farkı K ile çarpıp bir tekerleğe ekler, ötekinden çıkarır. Fark sıfırlandığında robot lambaya tam karşıdan bakar.',
        'Süre alt sınırı yol/düz hızdır; dönüşler ve lamba ararken yerinde dönme süreyi uzatır.',
      ],
      design: [
        ['Büyüklük', 'Değer', 'Nasıl seçildi'],
        ['Sol LDR direnci', f(ldrOhm(luxL) / 1000, 2, 'kΩ'), 'ışık–direnç eğrisi'],
        ['Sağ LDR direnci', f(ldrOhm(luxR) / 1000, 2, 'kΩ'), 'ışık–direnç eğrisi'],
        ['Karanlık eşiği', '330', '20 lx’te iki gözün toplamının biraz üstü'],
      ],
      procedure: [
        'Çalışan görev kodunda iki motorlar(…) çağrısını geçici olarak motorlar(0, 0); yap: robot kıpırdamadan ışığı okur.',
        'Işığa git pistini başlat; HUD’dan iki gözün lx değerini, seri monitörden iki ADC değerini yaz.',
        'Her göz için LDR direncini ve bölücü gerilimini hesapla; ADC değerine çevirip karşılaştır.',
        'Motor satırlarını geri koy, BAZ = 170 yap ve üç lambaya ulaşma süresini ölç.',
        'BAZ = 100 ile yinele; süre ve yolu karşılaştır.',
        'K = 0.1 ve K = 1.5 dene. Üstten görünümde izin nasıl değiştiğini çiz.',
      ],
      expected: [
        ['Ölçüm', 'Kuram', 'Simülasyon'],
        ['Sol gözün ışığı (başlangıçta)', f(luxL, 0, 'lx'), '89 lx'],
        ['Sağ gözün ışığı (başlangıçta)', f(luxR, 0, 'lx'), '127 lx'],
        ['Sol göz, analogRead(A0)', f(adcOf(luxL), 0), '373'],
        ['Sağ göz, analogRead(A1)', f(adcOf(luxR), 0), '443'],
        ['Üç lambaya ulaşma süresi (BAZ = 170)', '≥ ' + f(498 / speedAt(170), 1, 's'), '9,1 s'],
      ],
      errors: [
        'LDR toprağa, direnç 5 V’a bağlanır → ışık artınca okuma düşer, robot lambadan kaçar → LDR’yi 5 V tarafına al ya da farkın işaretini değiştir.',
        'İki LDR aynı değerde değildir → robot hep bir yana çeker → eşit ışıkta okuyup farkı sabit olarak çıkar.',
        'Oda ışığı çok güçlüdür → iki okuma da tavana yaklaşır, fark kaybolur → bölücü direncini küçült (ör. 330 Ω).',
        'KARANLIK eşiği ortam ışığından düşük seçilir → lamba arkadayken robot aramaz, düz gidip duvara çarpar → lambasız ortamda toplamı ölçüp biraz üstünü seç.',
      ],
      questions: [
        'K = 0,6 iken başlangıçtaki fark kaç PWM’lik düzeltme verir? Robot hangi yana döner?',
        'Bölücü direnci 1 kΩ yerine 10 kΩ olsaydı sol göz kaç okurdu? Fark büyür müydü?',
        'Robot lambaya 40 cm’den 20 cm’ye yaklaşırken fark neden daha hızlı büyür?',
        'Bağlantı düz olsaydı (sağ göz sağ tekeri hızlandırsa) robot nasıl davranırdı?',
      ],
      answers: [
        `0,6·(443 − 373) = 42 PWM. Sağ göz daha parlak: sol teker ${130 + 42}, sağ teker ${130 - 42} PWM alır, robot sağa döner.`,
        `Sol ${f(adcOf(luxL, 10000), 0)}, sağ ${f(adcOf(luxR, 10000), 0)} okurdu; fark 70’ten ${f(adcOf(luxR, 10000) - adcOf(luxL, 10000), 0)}’e inerdi. Bölücü direnci, beklenen LDR direncine yakın seçilmelidir.`,
        'Uzaklık yarıya inince lambadan gelen ışık yaklaşık dört kat artar; gözler arasındaki açı farkı da aynı kayma için büyür.',
        'Işıktan kaçardı: parlak taraftaki teker hızlanınca robot karanlığa döner. Braitenberg buna “korkak” araç adını vermişti.',
      ],
      extend: [
        'Lambaya çok yaklaşınca (iki okumanın toplamı 1800’ü geçince) duran bir kural ekle.',
        'Fark yerine oran kullan: (sag − sol)/(sag + sol). Uzak ve yakın lambada davranışı karşılaştır.',
        'Lambadan kaçıp en karanlık köşeyi bulan bir “hamam böceği” kipi yaz.',
      ],
    },
    uses: [
      'Güneş panellerinin güneşi izlemesi.',
      'Karanlıkta yanan bahçe ve sokak aydınlatmaları.',
      'Şarj istasyonunun kızılötesi ışığını bulan ev robotları.',
    ],
    extend: [
      'Dört LDR ile iki eksenli bir güneş izleyicinin denetim kuralını tasarla.',
      'LDR yerine fotodiyot ve transempedans yükselteç kullanıldığında tepki süresinin nasıl değişeceğini araştır.',
      'İki lambanın aynı anda yandığı durumda robotun hangi noktaya yöneleceğini ışık toplamından hesapla.',
    ],
  },

  'l20-supurge': {
    lab: {
      aim: 'Spiralin ilk 6 s’deki ve hep aynı açıyla dönen (RASTGELE = 0) robotun 20 s’deki kapsamasını ölçmek; üst üste geçmenin payını rastgele dolaşma modeliyle hesaplamak.',
      theory: [
        'Robotun süpürdüğü şerit 18 cm genişliğindedir. Hiç üst üste binme olmazsa kapsama = 0,18 m·yol/alan olur; bu bir üst sınırdır.',
        `Mobilyalar çıkarılınca süpürülecek alan yaklaşık ${f(ROOM, 1)} m²’dir (3 m × 2,4 m oda).`,
        'Rastgele dolaşan robotta kapsama = 1 − e^(−0,18·yol/alan) olur: temizlenen alan arttıkça yeni yer bulma olasılığı düşer.',
        'Spiral, açık alanda düzenlidir; ama ilk turlarda yarıçap küçük olduğundan şeritler üst üste biner. 6 s’lik ölçüm bu yüzden üst sınırın yaklaşık beşte bir altında kalır.',
        'Gerçek yol da düz hız × süreden kısadır: her çarpmada robot geri çekilir, döner ve yeniden hızlanır.',
      ],
      design: [
        ['Büyüklük', 'Değer', 'Nasıl seçildi'],
        ['Süpürülecek alan', f(ROOM, 2) + ' m²', '7,2 m² − mobilyalar'],
        ['Düz hız (230 PWM)', f(speedAt(230), 0, 'cm/s'), 'motor denklemi (20.1)'],
      ],
      procedure: [
        'Kodda DONUS = 250, RASTGELE = 0 yap. Robot süpürge: oda pistini başlat.',
        'Altıncı saniyede (spiral biterken) HUD’dan süpürülen yüzdeyi ve yolu yaz.',
        'Yirminci saniyede yeniden oku.',
        'Yoldan üst sınırı ve rastgele dolaşma kestirimini hesapla; ölçülenle karşılaştır.',
        'RASTGELE = 150 ile yinele; 20 s ve 60 s’deki sonuçları karşılaştır. Kısa sürede hangisi, uzun sürede hangisi önde?',
        'Üstten görünümde hiç süpürülmeyen bölgeleri işaretle ve nedenini yaz.',
      ],
      expected: [
        ['Ölçüm', 'Kuram', 'Simülasyon'],
        ['Kapsama, spiral sonunda (6 s)', '≤ ' + pct((0.18 * 2.89 * 100) / ROOM, 1), '%6,8'],
        ['Kapsama, 20 s (RASTGELE = 0)', pct(100 * (1 - Math.exp((-0.18 * 9.49) / ROOM)), 1), '%22,9'],
        ['Gidilen yol, 20 s', '≤ ' + f((speedAt(230) * 20) / 100, 1, 'm'), '9,49 m'],
      ],
      errors: [
        'Tampon pinleri INPUT yapılır → pin boşta kalır, robot çarpmadan döner → INPUT_PULLUP kullan, basılıyken LOW oku.',
        'Geri çekilmeden dönülür → köşe duvara takılır, robot yerinde titrer → önce 0,2 s kadar geri git.',
        'Dönüş açısı 180°’ye yakın seçilir → robot aynı çizgide gidip gelir, kapsama artmaz → açıyı değiştir, rastgelelik ekle.',
        'randomSeed sabit bir sayıyla çağrılır → her açılışta aynı yol izlenir → boş bir analog pini okuyarak tohumla.',
      ],
      questions: [
        '%90 kapsama için rastgele dolaşan robot kaç metre yol gitmelidir?',
        'Yan fırça eklenip süpürme genişliği 25 cm olursa aynı 9,49 m yolda kapsama kestirimi kaç olur?',
        'Düzenli şeritler hâlinde (bindirmesiz) süpüren bir robot aynı odayı kaç metrede bitirirdi?',
        'Masanın altından geçebilmek kapsamayı hangi iki yoldan artırır?',
      ],
      answers: [
        `yol = −ln(0,1)·alan/0,18 = ${f((Math.log(10) * ROOM) / 0.18, 0, 'm')}. Bu modelde %80’den %90’a çıkmak, ilk %50’yi süpürmek kadar yol ister.`,
        pct(100 * (1 - Math.exp((-0.25 * 9.49) / ROOM)), 0) + '. Genişlik doğrudan üs içinde yer alır.',
        `${f(ROOM, 1)}/0,18 = ${f(ROOM / 0.18, 0, 'm')}. Haritalı robotlar bu yüzden çok daha kısa sürede bitirir.`,
        'Hem masa altındaki alan temizlenir hem de robot masanın çevresinde dolanıp aynı yerleri yinelemez.',
      ],
      extend: [
        'Önüne HC-SR04 ekleyip duvara 20 cm kala yavaşla; çarpma sesini ve kapsamayı karşılaştır.',
        'Duvar dibini izleyen bir kenar süpürme kipi yaz.',
        'Kapsamayı 10 s aralıkla kaydedip üstel modele uyan alanı grafikten bul.',
      ],
    },
    uses: [
      'Ev tipi robot süpürgeler ve silme robotları.',
      'Havuz temizleme ve çim biçme robotları.',
      'Tarımda ilaçlama ve ekim alanının kapsama planlaması.',
    ],
    extend: [
      'Şerit şerit (boustrophedon) kapsama algoritmasını odometriyle yaz ve toplam yolu rastgele yöntemle karşılaştır.',
      'Aynı odayı iki robotun paylaşması süreyi yarıya indirir mi? Üstel modelle göster.',
      'Pil kapasitesinden bir şarjda süpürülebilecek alanı kestir.',
    ],
  },

  'l20-hiz': {
    lab: {
      aim: 'Açık çevrimde ILERI = 140 ile düzlük, yokuş ve iniş hızlarını ölçüp eğim kuvvetinden hesaplamak; yalnız P’nin (KP = 6, KI = 0) yokuşta bıraktığı kalıcı hatayı bulmak.',
      theory: [
        'Rampa 60 cm’de 10 cm yükselir (yaklaşık 9,5°). Ağırlığın yokuş aşağı bileşeni m·g·sin α = 0,61 N’dur; bunu iki motor paylaşır.',
        `Ek kuvvet motor başına ${f(dIslope * 1000, 0)} mA ek akım ister. Akım artınca sargı düşümü büyür, geri EMF ve hız düşer. İnişte işaret değişir: motor daha az akım çeker, robot hızlanır.`,
        'Açık çevrimde PWM sabit olduğundan hız eğimle değişir. Kapalı çevrimde kod hızı enkoderle ölçer ve PWM’i değiştirir.',
        'Yalnız P’de ek PWM = KP·hata olduğundan yokuşta bir hata kalmak zorundadır. Denge hızı, P’nin verdiği PWM ile yokuşun istediği PWM’in kesiştiği yerdir.',
        '100 ms’de sayılan 5–6 kenar hızı kaba ölçer. PWM bu yüzden sürekli oynar ve ölçülen ortalama, denge hesabının yaklaşık %5 altında kalır.',
      ],
      design: [
        ['Büyüklük', 'Değer', 'Nasıl seçildi'],
        ['Eğim kuvveti', f(BODY.mass * G20 * Math.sin(Math.atan(1 / 6)), 2, 'N'), '0,38·9,81·sin 9,5°'],
        ['Yokuşta motor akımı', f((I_CRUISE + dIslope) * 1000, 0, 'mA'), 'düz akım + ek akım'],
        ['İnişte motor akımı', f((I_CRUISE - dIslope) * 1000, 0, 'mA'), 'düz akım − ek akım'],
      ],
      procedure: [
        'Kodda KP = 0, KI = 0, ILERI = 140 yap. Tepede sabit hız pistini başlat.',
        'HUD’daki hızı düzlükte, yokuşun ortasında ve inişte oku; eğim göstergesinden nerede olduğunu denetle.',
        'Sol ve sağ motor akımını aynı üç yerde not et; ek akımı hesapla karşılaştır.',
        'KP = 6, KI = 0, ILERI = 95 yap. Yokuşta hızın ortalamasını bul.',
        'Hedef 30 cm/s ile farkını yaz: bu, P’nin kalıcı hatasıdır.',
        'KI’yi küçük adımlarla artır; yokuş ortasında hatanın kapanıp kapanmadığını, inişte hedefin ne kadar aşıldığını izle.',
      ],
      expected: [
        ['Ölçüm', 'Kuram', 'Simülasyon'],
        ['Düzlükte hız (KP = KI = 0, ILERI = 140)', f(speedAt(140), 1, 'cm/s'), '48,2 cm/s'],
        ['Yokuşta hız (KP = KI = 0, ILERI = 140)', f(speedAt(140, I_CRUISE + dIslope), 1, 'cm/s'), '30,6 cm/s'],
        ['İnişte hız (KP = KI = 0, ILERI = 140)', f(speedAt(140, I_CRUISE - dIslope), 1, 'cm/s'), '65,0 cm/s'],
        ['Yokuşta ortalama hız (KP = 6, KI = 0, ILERI = 95)', f(vClimbP, 1, 'cm/s'), '23,3 cm/s'],
      ],
      errors: [
        'dt milisaniye olarak bırakılır → hız 1000 kat küçük çıkar, PWM hep 255 olur → 1000.0’a böl.',
        'Tek enkoder okunup iki tekere aynı PWM verilir → motorlar eş değilse robot rampada bir yana sapar → her teker kendi PI döngüsünü kullansın.',
        'integral sınırlanmaz → yokuştan sonra robot uzun süre hızlı gider → toplamı constrain ile sınırla.',
        'Denetim 10 ms’de bir çalıştırılır → aralığa 0 ya da 1 kenar düşer, hız 0 ile 52 cm/s arasında zıplar → ölçüm aralığını en az 5 kenar içerecek kadar uzun tut.',
      ],
      questions: [
        '100 ms’lik aralıkta tek kenarlık hata hızı kaç cm/s değiştirir?',
        'Bu robotun ILERI = 140 ile duracağı en dik eğim yaklaşık kaç derecedir?',
        'KP 6 yerine 12 olsa yokuştaki kalıcı hata ne olur?',
        'I terimi kullanılırken neden yine de ILERI taban değeri verilir?',
      ],
      answers: [
        '0,518 cm/0,1 s = 5,2 cm/s. Hedef 30 cm/s için bu %17’lik basamaklar demektir; süzgeç bu yüzden vardır.',
        (() => {
          const Imax = (VBAT * 140) / 255 / R_LOOP;
          const F = (2 * KT_OUT * (Imax - I_CRUISE)) / BODY.wheelR;
          return `Hız sıfırken akım 7,4·(140/255)/10,7 = ${f(Imax, 2, 'A')} olur. Fazlası ${f(Imax - I_CRUISE, 2, 'A')}, itişi 2·0,158·${f(Imax - I_CRUISE, 2)}/0,033 = ${f(F, 2, 'N')}; sin α = ${f(F / (BODY.mass * G20), 2)}, α ≈ ${f(deg(Math.asin(F / (BODY.mass * G20))), 0)}°.`;
        })(),
        `Denge hızı ${f(solve((v) => pwmFor(v, I_CRUISE + dIslope) - 95 - 12 * (30 - v), 0, 1, 40), 1)} cm/s’ye çıkar: hata azalır ama sıfırlanmaz. Kaba hız ölçümü yüzünden titreme de artar.`,
        'I’nin birikmesi zaman alır. İleri besleme düzlükte gereken PWM’i baştan verir; PI yalnız eğimin yarattığı farkı kapatır.',
      ],
      extend: [
        'Kenarlar arası süreyi micros() ile ölçerek hızı hesapla; aynı kazançlarla PWM titremesini karşılaştır.',
        'Eğimi motor akımından kestirip ileri besleme olarak ekle.',
        'HEDEF’i 20, 30 ve 45 cm/s yapıp hız sapmasının karesel ortalamasını tabloya koy.',
      ],
    },
    uses: [
      'Otomobil ve bisikletlerde hız sabitleyici.',
      'Asansörlerde yük değişse de aynı hızın korunması.',
      'Yürüyen merdiven ve konveyör motorlarının denetimi.',
    ],
    extend: [
      'Motor–robot sisteminin zaman sabitini bulup PI kazançlarını kutup yerleştirmeyle hesapla.',
      'İnişte motorun üreteç gibi çalışabileceği eğimi hesapla; enerjiyi geri kazanmak için sürücüde ne gerekir?',
      'Ölçüm aralığı, enkoder çözünürlüğü ve hız hatası arasındaki ilişkiyi formülle göster.',
    ],
  },
};

// ---------------------------------------------------------------- seviye 21 (1–7)
const M22 = MOTORS.m2207a;
const D5 = PROPS.p5.d * 0.0254;
const CT5 = propCoeffs(PROPS.p5).ct;
/** Statik itki (g) = Ct·ρ·n²·D⁴ */
const thrustG = (rpm) => ((CT5 * 1.225 * (rpm / 60) ** 2 * D5 ** 4) / G20) * 1000;
/** ESC'nin 20 µs'lik ölü bölgesi düşülmüş gaz */
const duty = (pct) => (pct * 10 - 20) / 980;
const kv20 = motorPoint(M22, PROPS.p5, duty(20) * 15.98 * 0.985);
const kv50 = motorPoint(M22, PROPS.p5, duty(50) * 15.78 * 0.985);
/** F450 + 300 g yük: ağırlık ve momentum kuramıyla askı akımı (P ∝ W^1,5; yüksüzde 5,6 A okunur) */
const W450 = weights({ ...PRESETS.f450, payload: 0 }).total;
const W450p = weights({ ...PRESETS.f450, payload: 300 }).total;
const I450p = 5.6 * (W450p / W450) ** 1.5;
/** Yaw 90°: dönüş hızı 2 rad/s ile sınırlı, son bölümde e' = −3e (10–90 % süresi) */
const yawRise = (0.9 * (Math.PI / 2) - 2 / 3) / 2 + Math.log(2 / 3 / (0.1 * (Math.PI / 2))) / 3;
/** Rüzgâra bırakılan drone'un hızı: gövde (karesel) + pervane (doğrusal) sürüklemesi */
const drift = (w, t, cda = 0.09, m = W450 / 1000) => {
  const k = (1.225 * cda) / (2 * m);
  const c = 0.012 * G20;
  const e = Math.exp(-c * t);
  return w - (c * w * e) / (c + k * w * (1 - e));
};
/** git(): hızlanma 2,4 m/s², yaklaşma hızı √(2·1,5·kalan) ve 1,62·kalan ile sınırlı; varış 0,35 m ve 0,6 m/s */
const flyT = (D, v) => {
  const h = 0.002;
  let [x, u, t] = [0, 0, 0];
  while (!(D - x < 0.35 && u < 0.6)) {
    const want = Math.min(v, Math.sqrt(3 * Math.abs(D - x)), 1.62 * Math.abs(D - x));
    u += Math.max(-2.4 * h, Math.min(2.4 * h, want - u));
    x += u * h;
    t += h;
  }
  return t;
};
/** GPS hatası: 0,2 s'de bir 0,12 m gürültü, 0,98 bellek → eksen başına standart sapma */
const gpsSd = 0.12 / Math.sqrt(1 - 0.98 ** 2);
/** Durma yolu: 1 m/s'de ölçülen 0,56 m'den gecikme, sonra v·t_r + v²/(2·2,4) */
const trBrake = 0.56 - 1 / 4.8;
const brake = (v) => v * trBrake + v ** 2 / 4.8;

const L21A = {
  'l21-itki': {
    lab: {
      aim: '2207 motor ve 5 inç pervanenin itkisini %30 ve %60 gazda ölçmek; itkinin devrin karesiyle, pil akımının yaklaşık küpüyle büyüdüğünü sınamak.',
      safety: ['Bu deney gerçekte yalnız kapalı kafeste ve gözlükle yapılır; pervane takılı motor elle tutulmaz. LiPo pili en son tak, ilk sök; kısa devre yangın çıkarır.'],
      theory: [
        'Pervane havayı aşağı iter: T = Ct·ρ·n²·D⁴. n saniyedeki devir, D metre cinsinden çaptır. Bu üç kanatlı 5,1 inç pervane için Ct yaklaşık 0,2’dir.',
        'Pervaneyi döndürmek için gereken güç n³ ile artar. Pil gerilimi az değiştiğinden pil akımı da yaklaşık n³ ile büyür.',
        'Küp yasası pil akımını biraz fazla kestirir (burada %6 kadar): düşük gazda akımın bir bölümü pervaneye değil motorun boşta kaybına gider ve bu pay devirle aynı hızda büyümez.',
        'Yük hücresinin mikrovolt düzeyindeki sinyalini HX711 yükseltip 24 bitlik sayıya çevirir. Kod açılışta dara alır ve sayıyı 420’ye bölerek grama çevirir.',
      ],
      design: [
        ['Büyüklük', 'Değer', 'Nasıl seçildi'],
        ['Pervane çapı', f(D5 * 1000, 1, 'mm'), '5,1 inç'],
        ['Ct', f(CT5, 3), 'adım/çap oranı ve kanat sayısından'],
        ['Darbe genişliği, %30 gaz', '1300 µs', '1000 + 30·10'],
      ],
      procedure: [
        'Simülasyonu pot en düşükteyken başlat; ESC kartında silahlandı yazısını bekle.',
        'Gaz potunu %30’a getir. Motor kartından devri ve itkiyi, seri monitörden itki_g değerini oku.',
        'LiPo kartından pil akımını ve gerilimini yaz.',
        'Gazı %60 yapıp üç okumayı yinele.',
        'Devir oranının karesini itki oranıyla, küpünü akım oranıyla karşılaştır.',
        'İtkiyi pil gücüne bölerek iki gazdaki verimi (g/W) hesapla; hangisi daha yüksek?',
        'Gazı sıfırla, motor durunca yük hücresinin yeniden 0 gösterdiğini denetle.',
      ],
      expected: [
        ['Ölçüm', 'Kuram', 'Simülasyon'],
        ['Devir, gaz %30', f(motorPoint(M22, PROPS.p5, duty(30) * 15.94 * 0.985).rpm, 0, 'dev/dk'), '10042 dev/dk'],
        ['İtki, gaz %30', f(thrustG(10042), 0, 'g'), '195 g'],
        ['Devir, gaz %60', f(motorPoint(M22, PROPS.p5, duty(60) * 15.6 * 0.985).rpm, 0, 'dev/dk'), '19244 dev/dk'],
        ['İtki, gaz %60', f(195 * (19244 / 10042) ** 2, 0, 'g'), '715 g'],
        ['Pil akımı, gaz %60', f(2.13 * (19244 / 10042) ** 3, 1, 'A'), '14,1 A'],
      ],
      errors: [
        'Pot açılışta yukarıdadır → ESC silahlanmaz, motor dönmez → gazı en düşüğe al, devreyi yeniden başlat.',
        'Dara motor dönerken alınır → itki eksi ya da eksik okunur → sıfırlamayı motor dururken yap.',
        'Katsayı bilinen ağırlıkla ayarlanmaz → bütün itkiler aynı oranda yanlış çıkar → 200 g’lık ağırlıkla KATSAYI’yı bul.',
        'Pervane ters yüzüne takılır → itki belirgin düşer, gürültü artar → üstünde yazı olan yüzü yukarı bakmalı.',
      ],
      questions: [
        'Standda 390 g ölçülmesi için devir yaklaşık kaç olmalı?',
        '%30 ve %60 gazdaki verimi (g/W) hesapla. Pil gücü sırasıyla 34 W ve 221 W’tır.',
        'Deniz seviyesinden 2000 m yükseğe çıkılırsa (ρ ≈ 1,0 kg/m³) aynı devirde itki yüzde kaç azalır?',
        '550 g’lık bir drone’u dört motor %30 gazla havada tutabilir mi?',
      ],
      answers: [
        `İtki iki kat, devir √2 kat: 10042·1,414 = ${f(10042 * Math.SQRT2, 0)} dev/dk.`,
        `195/34 = ${f(195 / 34, 1)} ve 715/221 = ${f(715 / 221, 1)} g/W. Yavaş dönen pervane, aynı itki için daha az güç ister.`,
        `İtki yoğunlukla orantılıdır: 1 − 1,0/1,225 = ${pct(100 * (1 - 1 / 1.225), 0)}. Askıda kalmak için devrin artması gerekir.`,
        '4·195 = 780 g, 550 g’dan büyüktür: tutar, hatta yükselir. Askı gazı %30’un altındadır.',
      ],
      extend: [
        'Gazı %10’luk adımlarla artırıp itkiyi devrin karesine karşı çiz; eğimden Ct’yi hesapla.',
        'Pilin şarj durumunu 14,0 V yap; aynı gazda itkinin ne kadar düştüğünü ölç.',
        'Motor kartından başka bir pervane seç; aynı akımda hangi pervanenin daha çok itki verdiğini bul.',
      ],
    },
    uses: [
      'Drone ve model uçak motorlarının seçilmesi.',
      'Uçak motorlarının yer testinde itki ölçümü.',
      'Rüzgâr türbini kanatlarının güç eğrisinin çıkarılması.',
    ],
    extend: [
      'Momentum kuramıyla ideal askı gücünü (T^1,5/√(2ρA)) hesapla ve ölçülen güçle karşılaştırıp pervane verimini bul.',
      'Uç hızını Mach sayısı olarak hesapla; hangi devirde 0,6’yı aşar?',
      'Yük hücresi, HX711 ve kütüphane katsayısının belirsizliğini birleştirip itki ölçümünün hatasını kestir.',
    ],
  },

  'l21-kv': {
    lab: {
      aim: 'ESC kalibre edildikten sonra %20 ve %50 gazda devri, pil akımını ve pil gerilimini ölçmek; KV, sargı direnci ve pil iç direnciyle bu değerleri hesaplamak.',
      safety: ['Kalibrasyonu gerçekte pervane sökülüyken yap: ESC açılışta tam gaz görür. LiPo’yu gözetimsiz şarj etme, şişmiş pili kullanma.'],
      theory: [
        'KV, volt başına yüksüz devirdir. Pervane yük bindirince sargıda I·R kadar gerilim düşer: n = KV·(d·V_pil − I_m·R_m). d, ESC’nin uyguladığı doluluktur.',
        'ESC 1000–2000 µs aralığını öğrenir; ilk 20 µs ölü bölgedir. %50 gaz (1500 µs) motorda %49 doluluk demektir.',
        'ESC bir alçaltıcı dönüştürücü gibi çalışır: pilden çekilen akım, motor akımının doluluk katıdır (I_pil = d·I_m).',
        'Pilin iç direnci yaklaşık 26 mΩ’dur; gerilim akımla düşer (sarkma): V = 16,0 − I·0,026.',
      ],
      design: [
        ['Büyüklük', 'Değer', 'Nasıl seçildi'],
        ['Doluluk, %50 gaz', pct(100 * duty(50), 0), '(1500 − 1020)/980'],
        ['Motor akımı, %50 gaz', f(kv50.I, 1, 'A'), 'motor torku = pervane torku'],
        ['Sargı düşümü', f(kv50.I * M22.rm, 2, 'V'), 'I_m·52 mΩ'],
      ],
      procedure: [
        'Simülasyonu başlat, seri monitörde Hazir satırını bekle (yaklaşık 4,5 s).',
        'Butona iki kez bas: Gaz: %20. Motor kartından devri oku.',
        'Üç kez daha basıp gazı %50 yap. Devri, LiPo kartından akım ve gerilimi yaz.',
        'Motor kartındaki akımı pil akımıyla karşılaştır; oranın doluluğu verdiğini gör.',
        'Formülle %50 gazdaki devri hesapla.',
        'Pilin şarj durumunu 14,8 V yapıp %50 gazı yinele; devir ne kadar düştü?',
      ],
      expected: [
        ['Ölçüm', 'Kuram', 'Simülasyon'],
        ['Devir, gaz %20', f(kv20.rpm, 0, 'dev/dk'), '6581 dev/dk'],
        ['Devir, gaz %50', f(kv50.rpm, 0, 'dev/dk'), '16377 dev/dk'],
        ['Pil akımı, gaz %50', f(kv50.I * duty(50), 2, 'A'), '8,65 A'],
        ['Pil gerilimi, gaz %50', f(16 - kv50.I * duty(50) * 0.026, 2, 'V'), '15,78 V'],
      ],
      errors: [
        'ESC’nin GND’si Arduino’ya bağlanmaz → darbe tanınmaz, motor bipleyip durur → sinyal toprağını birleştir.',
        'Kalibrasyonda pil Arduino’dan önce takılır → ESC 2000 µs’yi göremez, eski aralığı kullanır → önce Arduino’yu çalıştır, sonra pili tak.',
        'Motor ters döner → itki aşağı değil yukarı üflenir → üç faz telinden herhangi ikisini değiştir.',
        'Yüksek KV’li motora büyük pervane takılır → akım ESC sınırını aşar, ESC ısınıp kapanır → çapı küçült ya da düşük KV seç.',
      ],
      questions: [
        '%50 gazda motor yüksüz devrinin yüzde kaçında dönüyor?',
        '2200 mAh 35C pilin verebileceği sürekli akım kaç amperdir?',
        '%50 gaz sürekli tutulursa 1300 mAh pilin %80’i kaç dakikada biter? (tek motor)',
        'Tork sabiti Kt = 9,55/KV’dir. Bu motor 17,6 A’de kaç N·m üretir?',
        'Pil akımı motor akımından küçükse enerji nereden geliyor?',
      ],
      answers: [
        `Yüksüz devir 2450·0,49·15,8 ≈ ${f(2450 * duty(50) * 15.78, 0)} dev/dk; oran ${pct((100 * 16377) / (2450 * duty(50) * 15.78), 0)}. Fark sargı ve ESC düşümüdür.`,
        '2,2·35 = 77 A.',
        `0,8·1,3/8,65·60 = ${f(((0.8 * 1.3) / 8.65) * 60, 1)} dk.`,
        `9,55/2450·17,6 = ${f((9.55 / 2450) * 17.6, 3)} N·m (boşta akım payı düşülmeden).`,
        'Güç korunur: pil tarafında gerilim yüksek, akım düşük; motor tarafında ortalama gerilim düşük, akım yüksektir. Aradaki akım, sargı endüktansı üzerinden serbest dolaşır.',
      ],
      extend: [
        'Motoru 1750KV yapıp aynı gazda devir, itki ve akımı karşılaştır.',
        'Kodu her basışta %5 artacak biçimde değiştir; devir–akım eğrisini çıkar.',
        'Pil gerilimini ölçüp hücre başına 3,5 V altında gazı kesen bir koruma ekle.',
      ],
    },
    uses: [
      'Drone, elektrikli kaykay ve model araçlarda motor–pil eşleştirme.',
      'Elektrikli bisiklet motorlarının hız ve tork seçimi.',
      'Fırçasız soğutma fanlarının sürülmesi.',
    ],
    extend: [
      'Altı hücreli pille aynı uç hızını vermek için gereken KV’yi hesapla ve akımın neden azaldığını göster.',
      'Sensörsüz ESC’nin boştaki faz geriliminden rotor konumunu nasıl bulduğunu çiz.',
      'DShot gibi sayısal protokollerin PWM’e göre üstünlüğünü veri hızı ve hata denetimiyle açıkla.',
    ],
  },

  'l21-tasarim': {
    lab: {
      aim: 'F450 kameralı tasarıma 300 g yük ekleyip kalkış ağırlığı, itki/ağırlık oranı, askı akımı ve uçuş süresindeki değişimi hesaplamak; kartlardaki değerlerle karşılaştırmak.',
      theory: [
        'Atölye, parça ağırlıklarının toplamına kablo, vida ve bant için %5 ekler. 300 g yük bu yüzden kalkış ağırlığını 315 g artırır.',
        'Tam gaz itkisi yüke bağlı değildir; motor, pervane ve pil belirler. Yük artınca yalnız itki/ağırlık oranı düşer.',
        'Askıda ideal güç ağırlığın 1,5 kuvvetiyle artar: P = W^1,5/√(2·ρ·A). Pil gerilimi neredeyse sabit olduğundan askı akımı da böyle büyür.',
        'Bu yasa akımı yaklaşık %6 fazla verir: motorun boşta kaybı ve uçuş kartının akımı ağırlıkla büyümez, motor yüksek yükte biraz daha verimli çalışır.',
        'Uçuş süresi = 0,8·kapasite/akım. Atölye rüzgâr, manevra ve soğuk için bunu 0,9 ile çarpar.',
      ],
      procedure: [
        'Drone atölyesini aç, Tasarla sekmesinde F450 kameralı (3S) hazır tasarımını seç.',
        'Kalkış ağırlığı, Tam gaz itki, Askı gazı (altında akım) ve Uçuş süresi kartlarını yaz.',
        'Faydalı yük sürgüsünü 300 g yap; aynı kartları yeniden oku.',
        'Yeni itki/ağırlık oranını Tam gaz itki kartından kendin hesapla.',
        'Yüksüz askı akımını (yeni ağırlık/eski ağırlık)^1,5 ile çarpıp karttakiyle karşılaştır.',
        'Yükü atölye uyarı verene dek artır; uyarının hangi oranda çıktığını not et.',
        'Pili öne 30 mm kaydırıp motor başına askı yükünün nasıl değiştiğine bak.',
      ],
      expected: [
        ['Ölçüm', 'Kuram', 'Simülasyon'],
        ['Kalkış ağırlığı (F450 + 300 g yük)', f(W450p, 0, 'g'), '1185 g'],
        ['İtki/ağırlık (F450 + 300 g yük)', f(3485 / W450p, 1), '2,9'],
        ['Askı akımı (F450 + 300 g yük)', f(I450p, 1, 'A'), '8,4 A'],
        ['Uçuş süresi, askıda (F450 + 300 g yük)', f(((0.8 * 2.2) / 8.44) * 60 * 0.9, 1, 'dk'), '11,3 dk'],
      ],
      errors: [
        'Yük pil kapasitesiyle dengelenmeye çalışılır → pil ağırlaştıkça süre artışı yavaşlar, sonra tersine döner → her değişiklikte askı akımına bak.',
        'Pervane gövdeye sığmayacak kadar büyük seçilir → kırmızı uyarı çıkar, gerçekte kanatlar çarpışır → en büyük pervane ölçüsünü aşma.',
        'Tam gaz akımı pilin C sınırını aşar → pil şişer, gerilim çöker → kapasiteyi ya da C değerini artır.',
        'Yük bir yana asılır → iki motor sürekli fazla çalışır ve ısınır → ağırlık merkezini gövdenin ortasına getir.',
      ],
      questions: [
        'Yüksüz F450’nin askıda uçuş süresi 17,0 dk. 300 g yük süreyi yüzde kaç kısalttı?',
        'Bu tasarımda itki/ağırlık oranının 2’ye düşmesi için yük kaç gram olmalıdır?',
        'Aynı ağırlıkta pervane çapı iki katına çıkarılsa ideal askı gücü ne olur?',
        'Askı gazı %46 iken drone 1 g’lik (9,81 m/s²) bir tırmanma ivmesi verebilir mi?',
      ],
      answers: [
        `1 − 11,3/17,0 = ${pct(100 * (1 - 11.3 / 17), 0)}. Ağırlık %36 artarken süre üçte bir azaldı.`,
        `3485/2 = 1742 g kalkış ağırlığı; yük (1742 − ${f(W450, 0)})/1,05 = ${f((3485 / 2 - W450) / 1.05, 0, 'g')}. Bunun üstünde atölye kırmızı uyarı verir.`,
        'Disk alanı 4 katına çıkar, güç 1/√4 = yarıya iner. Büyük ve yavaş pervane bu yüzden verimlidir.',
        'Evet: bunun için itki/ağırlık 2 gerekir, tasarımda 2,9 var. Geriye rüzgâr ve yatay hareket için pay da kalır.',
      ],
      extend: [
        'Aynı yük için heksa kargo tasarımını dene; süreyi ve itki/ağırlık oranını karşılaştır.',
        'Yalnız pili değiştirerek uçuş süresini kapasiteye karşı çiz; eğrinin tepe noktasını bul.',
        'En az 1 kg yükle 15 dk havada kalan bir tasarım yap ve parça seçimini gerekçelendir.',
      ],
    },
    uses: [
      'Kargo ve ilaçlama dronlarında yük–süre planlaması.',
      'Helikopter ve elektrikli hava taksilerinin güç hesabı.',
      'Mars helikopteri gibi ince atmosfer tasarımları.',
    ],
    extend: [
      'Pil enerji yoğunluğundan (Wh/kg) uçuş süresinin kuramsal üst sınırını türet.',
      'Uçuş süresini en büyük yapan pil kütlesinin, diğer kütlelerin yaklaşık iki katı olduğunu ideal güç yasasıyla göster.',
      'Aynı görev için 3S ve 4S tasarımı bakır kaybı yönünden karşılaştır.',
    ],
  },

  'l21-pid': {
    lab: {
      aim: 'Dengeli profilde yatış ve yaw basamaklarının yükselme süresini ölçüp açı döngüsünden hesaplamak; FF’yi kapatmanın ve sönümü yarıya indirmenin oran darbesindeki aşıma etkisini görmek.',
      theory: [
        'Dış döngü açı hatasını dönüş hızı isteğine çevirir: ω = K·e. İç döngü hızlıysa açı birinci derece sistem gibi yaklaşır ve 10–90 yükselme süresi 2,2/K olur. Bu tasarımda yatış için K = 9 1/s’dir.',
        'Ölçülen süre 2,2/K’den yaklaşık %10 kısadır: motorların gecikmesi sistemi ikinci dereceye çevirir, böyle bir sistem hedefe biraz daha dik yaklaşır.',
        'Yaw dönüşünde hız 2 rad/s ile sınırlıdır (pervane tork farkı zayıftır). 90°’lik dönüşün büyük bölümü sabit hızla, son bölümü üstel yaklaşmayla geçer.',
        'İleri besleme (FF) çubuk hareketini doğrudan motora iletir. Kapatılınca tepki yavaşlar ama aşım da azalır.',
        'D terimi dönüş hızının değişimine karşı koyar. P büyüyüp D küçülürse aşım ve salınım artar.',
      ],
      design: [
        ['Büyüklük', 'Değer', 'Nasıl seçildi'],
        ['Profil', 'P 45, I 80, D 30, FF 120', 'Dengeli, roll ekseni'],
        ['Yatış açı kazancı K', '9 1/s', 'uçuş kartının üst sınırı'],
        ['Yaw açı kazancı', '3 1/s', 'uçuş kartının üst sınırı'],
      ],
      procedure: [
        'PID ayarı sekmesinde Dengeli profili seç, Profile dön düğmesine bas; gürültü kutusu açık kalsın.',
        '30° yatış adımı manevrasını çalıştır; yükselme süresini oku.',
        'Yaw 90° dönüş ve İrtifa basamağı +2 m manevralarını çalıştırıp yükselme ve aşımı yaz.',
        'Roll FF’yi 0 yap, Oran darbesi (akro) manevrasını çalıştır; aşımı oku.',
        'FF’yi 120’ye döndür, P = 60 ve D = 15 yap; darbeyi yinele. Aşımı ve salınım sayısını yaz.',
        'Önceki denemeyi kesikli göster kutusu açıkken iki eğriyi üst üste incele; D teriminin tepeden önce nasıl işaret değiştirdiğini bul.',
      ],
      expected: [
        ['Ölçüm', 'Kuram', 'Simülasyon'],
        ['Yükselme süresi, 30° yatış adımı', f(2.2 / 9, 2, 's'), '0,22 s'],
        ['Yükselme süresi, yaw 90° dönüş', f(yawRise, 2, 's'), '0,88 s'],
        ['Aşım, irtifa basamağı +2 m', '%20’den küçük (iyi ayar)', '%13,0'],
        ['Aşım, oran darbesi (roll FF = 0)', 'FF’li aşımdan küçük', '%8,9'],
        ['Aşım, oran darbesi (roll P = 60, D = 15)', 'belirgin büyür', '%35,1'],
      ],
      errors: [
        'P ve D aynı anda değiştirilir → iyileşmenin hangisinden geldiği anlaşılmaz → her denemede tek kazancı değiştir.',
        'D gereğinden çok artırılır → motor çıkışlarında ince titreşim görülür, gerçekte motorlar ısınır → aşım kabul edilebilir olunca D’yi artırmayı bırak.',
        'Ayar yalnız gürültüsüz modelde yapılır → gerçek uçuşta titreşim çıkar → gürültü kutusunu açık tut.',
        'I çok küçük tutulur → rüzgârda drone istenen açıda kalamaz → kalıcı hata %4’ü aşıyorsa I’yı artır.',
      ],
      questions: [
        'Açı döngüsünün kazancı 9 yerine 4,5 1/s olsaydı yatış yükselme süresi yaklaşık kaç saniye olurdu?',
        'Yaw dönüşü 180° istenseydi süre iki katına çıkar mıydı?',
        'Oran darbesi neden yalnız 0,25 s sürer?',
        '11 Hz’lik bir salınım gördün. Döngü 500 Hz çalışıyorsa bir salınımda kaç denetim adımı vardır?',
      ],
      answers: [
        `2,2/4,5 = ${f(2.2 / 4.5, 2, 's')}: iki kat yavaş. Yumuşak video uçuşları için uygun, akrobasi için yavaştır.`,
        `Yaklaşık evet: sabit hızla geçen bölüm uzar, üstel son bölüm aynı kalır. 10–90 süresi ${f((0.9 * Math.PI - 2 / 3) / 2 + Math.log(2 / 3 / (0.1 * Math.PI)) / 3, 2, 's')} olurdu.`,
        '250 °/s ile 0,25 s’de drone 62,5° yatar. Daha uzun sürerse ters döner ve irtifa kaybeder; kısa darbe iç döngüyü güvenle dener.',
        '500/11 ≈ 45 adım. Salınım denetim adımının seyrekliğinden değil, motor gecikmesi ile yetersiz sönümden kaynaklanır.',
      ],
      extend: [
        'P’yi 30–70 arasında 10’ar artırarak aşım ve yükselme süresini aynı grafikte çiz.',
        'F450 tasarımıyla aynı manevrayı yap; büyük pervanenin yavaşlığı hangi metrikte görünüyor?',
        'Kara kutu CSV’sini indir ve D teriminin tepe zamanını hesap tablosunda bul.',
      ],
    },
    uses: [
      'Uçuş kartı ve otopilotların fabrika ayarı.',
      'Kamera gimbali ve robot eklemlerinin basamak testi.',
      'Roket ve füze yönelim denetimi.',
    ],
    extend: [
      'Motoru birinci derece gecikmeyle modelleyip iç döngünün faz payını P ve D’ye göre hesapla.',
      'Ziegler–Nichols kritik kazanç yönteminin drone’da neden doğrudan uygulanamadığını tartış.',
      'Jiroskop titreşimini kesen çentik süzgecin gecikmesinin D kazancını nasıl sınırladığını göster.',
    ],
  },

  'l21-mod': {
    lab: {
      aim: 'F450 ile askıdayken rüzgâr açıldığında İrtifa kipinde sürüklenme hızını ölçmek, sürükleme kuvvetinden hesaplamak ve Konum tut kipiyle karşılaştırmak.',
      theory: [
        'İrtifa kipi yüksekliği korur ama yatay konumu ölçmez. Çubuklar ortadayken drone düz durur; onu yatayda iten tek kuvvet havanın sürüklemesidir.',
        'Sürükleme havaya göre hızın karesiyle (gövde) ve kendisiyle (dönen pervaneler) artar. Drone hızlandıkça havaya göre hızı ve itme kuvveti azalır; hız rüzgâr hızına giderek yavaşlayan biçimde yaklaşır.',
        'Konum tut kipi GPS’ten kaymayı görür ve drone’u rüzgâra karşı eğer: itkinin yatay bileşeni sürüklemeyi dengeler.',
        'Askı gazı, Tasarla sekmesindeki değerden biraz küçüktür: orada pil %85 dolu kabul edilir, uçuşa dolu pille başlanır.',
      ],
      design: [
        ['Büyüklük', 'Değer', 'Nasıl seçildi'],
        ['Kütle', f(W450 / 1000, 2, 'kg'), 'F450 kameralı (3S), yüksüz'],
        ['Sürükleme alanı', '0,09 m²', 'F450 gövdesi'],
        ['İlk ivme, 6 m/s rüzgâr', f((1.225 * 0.09 * 36) / (2 * (W450 / 1000)) + 0.012 * G20 * 6, 1) + ' m/s²', 'sürükleme/kütle'],
      ],
      procedure: [
        'Tasarla sekmesinde F450 kameralı (3S) seç, Uç sekmesine geç. Rüzgâr hızını ve hamleyi 0 yap.',
        'Kalkış düğmesine bas; 3 m’de sabitlenince İrtifa kipine geç ve HUD’daki gazı oku.',
        'Rüzgârı 4 m/s yap, süreyi başlat. Beşinci saniyede yatay hızı oku.',
        'Baştan düğmesiyle dönüp rüzgâr 6 m/s ile yinele.',
        'Aynı deneyi Konum kipinde yap; hızın kısa bir itilmeden sonra sıfıra döndüğünü gör.',
        'Yapay ufukta drone’un rüzgâra hangi yönde eğildiğine bak.',
        'Hamleyi %60 yap ve Konum kipinde ne kadar savrulduğunu gözle.',
      ],
      expected: [
        ['Ölçüm', 'Kuram', 'Simülasyon'],
        ['Askı gazı (F450)', '%38,7 (Tasarla sekmesi)', '%37,1'],
        ['Sürüklenme hızı, 5 s sonra (İrtifa, 4 m/s)', f(drift(4, 5), 2, 'm/s'), '2,90 m/s'],
        ['Sürüklenme hızı, 5 s sonra (İrtifa, 6 m/s)', f(drift(6, 5), 2, 'm/s'), '4,65 m/s'],
        ['Yatay hız, 5 s sonra (Konum, 6 m/s)', 'yaklaşık 0', 'yaklaşık 0,2 m/s'],
      ],
      errors: [
        'GPS’siz tasarımda Konum kipi aranır → düğme kapalıdır → Tasarla sekmesinde GPS + pusulayı ekle.',
        'İrtifa kipi konumu da tutar sanılır → drone rüzgârla uzaklaşır, kontrolden çıkar → açık alanda Konum kipiyle başla.',
        'Kalkışta gaz çubuğu yukarıda bırakılır → kip değişince drone hızla tırmanır → çubuğu ortala, sonra kip değiştir.',
        'Burun sana dönükken komut verilir → drone ters yöne gider → acemi uçuşta burnu hep senden uzağa çevir.',
      ],
      questions: [
        '6 m/s rüzgârda drone’un hızı neden hiçbir zaman 6 m/s’yi geçmez?',
        'Konum kipinde 6 m/s rüzgâra dayanmak için drone yaklaşık kaç derece eğilmelidir?',
        'Barometre kapı açılınca 0,1 hPa değişirse irtifa kipi yüksekliği yaklaşık kaç m kaydırır? (1 hPa ≈ 8,4 m)',
        'Akro kipinde rüzgâr ölçümü neden anlamlı olmaz?',
      ],
      answers: [
        'Drone rüzgârla aynı hıza ulaşınca havaya göre durur, sürükleme sıfırlanır. İten kuvvet kalmadığından hız artmaz.',
        `Sürükleme/ağırlık = ${f(((1.225 * 0.09 * 36) / (2 * (W450 / 1000)) + 0.012 * G20 * 6) / G20, 2)} = tan θ; θ ≈ ${f(deg(Math.atan(((1.225 * 0.09 * 36) / (2 * (W450 / 1000)) + 0.012 * G20 * 6) / G20)), 0)}°.`,
        '0,1·8,4 = 0,84 m. İç mekânda irtifa için bu yüzden lidar ya da optik akış yeğlenir.',
        'Akro yalnız dönüş hızını denetler; en küçük eğim hatası kalıcı olur ve drone rüzgâr olmasa da kayar.',
      ],
      extend: [
        '5" Freestyle ile aynı deneyi yap; küçük gövdenin sürüklenmesi neden farklı?',
        'Uçuş kaydı CSV’sini indirip hız–zaman eğrisini hesap tablosunda kuramla üst üste çiz.',
        'Uçarken bir motoru kes; F450 ile heksa kargo tasarımının davranışını karşılaştır.',
      ],
    },
    uses: [
      'Hava fotoğrafçılığında rüzgârda sabit durma.',
      'Tekne ve gemilerde dinamik konumlandırma.',
      'Meteoroloji balonlarının rüzgâr ölçümünde kullanılması.',
    ],
    extend: [
      'Kararlı eğim açısından rüzgâr hızını kestiren bir formül yaz; drone’u anemometre olarak kullan.',
      'GPS ve ivmeölçeri birleştiren süzgecin GPS kesilince kaç saniye güvenilir kalacağını kestir.',
      'Optik akış algılayıcısının ölçümünün neden yüksekliğe bağlı olduğunu geometriyle göster.',
    ],
  },

  'l21-gorev': {
    lab: {
      aim: 'Aynı 30 m’lik düz uçuşun 3 ve 6 m/s seyir hızında kaç saniye sürdüğünü ölçmek; hızlanma ve frenlemenin payını hesaplamak ve hassas inişte GPS hatasının sınırını görmek.',
      theory: [
        'Uçuş süresi yol/hız değildir: drone 2,4 m/s²’yi aşmadan hızlanır ve hedefe √(2·1,5·kalan yol) hız sınırıyla yavaşlayarak yaklaşır.',
        'Seyir hızı iki katına çıkınca hızlanma ve frenleme yolları dört katına çıkar. 30 m’lik uçuşta 6 m/s’lik seyir bölümü çok kısa kalır, kazanç beklenenden küçük olur.',
        'Ölçülen süre bu hız profilinden de 1–2 s uzundur: burun hedefe dönerken kalkış gecikir, drone hedefi 0,5–1 m aşıp geri döner ve git() ancak hız 0,6 m/s’nin altına inince biter.',
        'GPS tahmini yavaşça gezinir; modeldeki hata eksen başına yaklaşık 0,6 m’dir. Uzun bekleme sallanmayı söndürür ama bu gezinmeyi yok etmez.',
      ],
      design: [
        ['Büyüklük', 'Değer', 'Nasıl seçildi'],
        ['Hızlanma yolu, 6 m/s', f(36 / 4.8, 1, 'm'), 'v²/(2·2,4)'],
        ['Frenleme yolu, 6 m/s', f(36 / 3, 1, 'm'), 'v²/(2·1,5)'],
        ['GPS hatası (yatay, tipik)', f(gpsSd * Math.SQRT2, 2, 'm'), 'eksen hatası·√2'],
      ],
      procedure: [
        'Tasarla sekmesinde 5" Freestyle (4S) seç. Görev sekmesinde Halka parkurunu aç.',
        'setup içini şu sırayla değiştir: kalkis(9), hizAyarla(3), bekle(3000), git(0, 30, 9), in(). git’ten önce ve sonra millis() okuyup farkı seri ekrana yaz.',
        'Çalıştır ve süreyi oku. Görev halkalardan geçmediği için başarısız sayılır; bu deneyde önemi yoktur.',
        'Seyir hızını 6 yapıp yinele.',
        'İki süreyi 30/v ile karşılaştır; fazladan geçen süreyi yaz.',
        'Hassas iniş görevini aç, bekle(1500) yerine bekle(4000) yaz; merkeze uzaklığı oku.',
        'Beklemeyi 0 ve 8000 ms yaparak yinele. Sonuç hep aynı yönde mi değişiyor?',
      ],
      expected: [
        ['Ölçüm', 'Kuram', 'Simülasyon'],
        ['30 m uçuş süresi (3 m/s)', f(flyT(30, 3), 1, 's') + ' (ideal profil)', '12,4 s'],
        ['30 m uçuş süresi (6 m/s)', f(flyT(30, 6), 1, 's') + ' (ideal profil)', '9,7 s'],
        ['Hassas inişte merkeze uzaklık (4 s bekleme)', f(gpsSd * Math.SQRT2, 2, 'm') + ' (tipik GPS hatası)', '0,96 m'],
      ],
      errors: [
        'X ile Y karıştırılır → drone doğu yerine kuzeye gider → X doğu, Y kuzey; önce kâğıda çiz.',
        'Kalkıştan önce git() çağrılır → kod hatası: drone havada değil → ilk komut kalkis() olmalı.',
        'Yükseklik binadan alçak seçilir → drone duvara çarpar → önce yüksel, yatay git, sonra alçal.',
        'Paket hareket hâlinde bırakılır → alanın dışına düşer → hedefte durup bekle, sonra yukBirak().',
      ],
      questions: [
        'Hızı 6’dan 10 m/s’ye çıkarmak bu 30 m’lik uçuşu neden kısaltmaz?',
        'Gidiş 6 m/s ile 9,7 s sürdüyse gerçek ortalama hız kaç m/s’dir?',
        'Beklemeyi uzatmak inişi neden kesin biçimde iyileştirmiyor?',
        'İniş hatasını 10 cm’nin altına indirmek için hangi algılayıcı eklenmelidir?',
      ],
      answers: [
        `Hızlanma ve frenleme yolları toplamı 30 m olduğunda tepe hızı bulunur: v²/4,8 + v²/3 = 30, v ≈ ${f(Math.sqrt(30 / (1 / 4.8 + 1 / 3)), 1)} m/s. Drone 10 m/s’ye hiç ulaşamaz.`,
        `30/9,7 = ${f(30 / 9.7, 1)} m/s: seyir hızının yarısı kadar.`,
        'Sallanma 1–2 s’de söner; sonrasında konumu belirleyen GPS hatasıdır ve zamanla gezinir. Kimi zaman merkeze yaklaştırır, kimi zaman uzaklaştırır.',
        'Hedefe göre ölçen bir algılayıcı: aşağı bakan kamera ve yerdeki işaret ya da santimetre duyarlıklı RTK GPS.',
      ],
      extend: [
        'Yolu 10, 20 ve 40 m yaparak süre–yol grafiğini çıkar; doğrunun eğiminden seyir hızını bul.',
        'Halka parkurunu en kısa sürede bitiren hızı ara; hangi halkada savrulma başlıyor?',
        'Teslimat görevinde bırakma yüksekliğini 1, 2 ve 4 m yapıp alana uzaklığı karşılaştır.',
      ],
    },
    uses: [
      'Tarım ve haritalama dronlarının rota süresi planlaması.',
      'Kargo dronlarında teslimat noktasına hassas iniş.',
      'CNC ve 3B yazıcılarda ivme sınırlı hareket planlama.',
    ],
    extend: [
      'Üçgen ve yamuk hız profillerinin geçiş uzaklığını veren formülü türet.',
      'GPS, RTK ve görsel işaretin doğruluğunu ve maliyetini karşılaştıran bir seçim tablosu hazırla.',
      'Pil enerjisinin rüzgâra karşı ve rüzgârla uçuşta nasıl değiştiğini hesapla; geri dönüş payını belirle.',
    ],
  },

  'l21-engel': {
    lab: {
      aim: 'Drone’un durma yolunu 1 m/s’de ölçüp tepki gecikmesini çıkarmak; bu gecikmeyle 3 ve 4 m/s’deki durma yolunu kestirip ölçümle sınamak.',
      theory: [
        'Durma yolu iki parçadır: tepki sırasında sabit hızla alınan v·t_r ve frenlerken alınan v²/(2a).',
        'Uçuş kartı hız isteğini saniyede 2,4 m/s’den hızlı değiştirmez; fren ivmesi bu yüzden a = 2,4 m/s² alınır.',
        'Drone frenlemek için önce geriye eğilmek zorundadır. Eğilme ve hız döngüsünün gecikmesi t_r’yi oluşturur; düşük hızda ölçülürse frenleme payı küçük olduğundan t_r kolayca ayrılır.',
        'ToF algılayıcı en çok 4 m görür. Durma yolu artı gövde payı bu uzaklığı geçiyorsa drone engeli gördüğünde artık duramaz.',
      ],
      design: [
        ['Büyüklük', 'Değer', 'Nasıl seçildi'],
        ['Fren ivmesi a', '2,4 m/s²', 'uçuş kartının hız rampası'],
        ['Tepki gecikmesi t_r', f(trBrake, 2, 's'), '0,56 m − 1²/(2·2,4)'],
      ],
      procedure: [
        'Görev sekmesinde Fotoğraf keşfi haritasını aç; örnek kodun kopyasını sakla.',
        'setup içine sırayla yaz: kalkis(9), hizAyarla(1), yonel(0, 60, 9), bekle(6000).',
        'Sonra konumY() değerini y0’a al, yonel(konumX(), y0, 9) ile dur komutu ver ve 4 s boyunca en büyük konumY() − y0 farkını bulup yazdır.',
        '1 m/s ölçümünden t_r’yi hesapla.',
        '3 m/s ve 4 m/s için durma yolunu önce kestir, sonra ölç.',
        'Orman geçidi kodundaki 3 m’lik eşiğin hangi hıza kadar güvenli olduğunu formülle bul.',
        'Örnek keşif kodunu geri koyup dört fotoğrafı çek.',
      ],
      expected: [
        ['Ölçüm', 'Kuram', 'Simülasyon'],
        ['Durma yolu (1 m/s)', 't_r bundan bulunur', '0,56 m'],
        ['Durma yolu (3 m/s)', f(brake(3), 2, 'm'), '2,96 m'],
        ['Durma yolu (4 m/s)', f(brake(4), 2, 'm'), '4,74 m'],
      ],
      errors: [
        'Algılayıcının ışını tek çizgi sanılır → drone gövdesinden dar boşluğa girer, pervane dala çarpar → sağa ve sola birkaç açı daha ölç.',
        'Döngüde uzun git() adımları kullanılır → iki ölçüm arasında engel kaçar → adımı durma yolundan kısa tut.',
        'Yana kayarken burun da döner → algılayıcı artık ileri bakmaz → burnu kuzeyde sabit tut.',
        'onMesafe() −1 döndürdüğünde “önüm kapalı” sanılır → drone hiç ilerlemez → −1 algılayıcı yok demektir; tasarıma ToF ekle.',
      ],
      questions: [
        'Eşik 3 m ve güvenlik payı 0,5 m ise drone en çok kaç m/s ile uçabilir?',
        '6 m/s’de durma yolu kaç metre olur? ToF bunun için yeterli midir?',
        'ToF algılayıcısı 4 m’deki ağacı kaç nanosaniyede görür?',
        'Islak ve rüzgârlı havada arkadan esen 3 m/s rüzgâr durma yolunu nasıl etkiler?',
      ],
      answers: [
        `v·${f(trBrake, 2)} + v²/4,8 = 2,5 denkleminden v = ${f((-trBrake + Math.sqrt(trBrake ** 2 + (4 * 2.5) / 4.8)) * 2.4, 1)} m/s.`,
        `${f(6 * trBrake, 1)} + ${f(36 / 4.8, 1)} = ${f(brake(6), 1, 'm')}. 4 m gören ToF yetmez; daha uzağı gören lidar ya da kamera gerekir.`,
        `t = 2·4/(3·10⁸) = ${f(8 / 0.3, 0)} ns.`,
        'Uçuş kartı GPS hızını denetlediğinden fren ivmesi aynı kalmaya çalışır; ama daha çok eğilmesi gerekir. Eğim sınırına dayanırsa durma yolu uzar.',
      ],
      extend: [
        'Engel uzaklığına göre hızı ayarlayan (yakında yavaş, uzakta hızlı) bir ilerleme kuralı yaz.',
        'Orman kodunda mesafeYon(±20) ölçümlerini ekleyip dar boşluklara girmeyi önle.',
        'Keşif noktalarının sırasını değiştirip toplam yolu ve süreyi en aza indir.',
      ],
    },
    uses: [
      'Orman envanteri ve afet sonrası bina içi keşif uçuşları.',
      'Otonom araçlarda güvenli takip mesafesi.',
      'Forklift ve depo robotlarında çarpışma önleme.',
    ],
    extend: [
      'Algılayıcı menzili, ölçüm sıklığı ve ivmeden güvenli hız formülünü türet ve grafiğini çiz.',
      'Dört hedefli keşif için bütün sıralamaları deneyip en kısa rotayı bulan bir program yaz.',
      'Engelleri ızgarada biriktiren bir doluluk haritası tasarla; drone aynı yere ikinci gelişte ne kazanır?',
    ],
  },
};

// ---------------------------------------------------------------- seviye 21 (8–14)
/** Duran sarkacın askı noktası a ivmesiyle v hızına çıkarılırsa en büyük açı (küçük açı, sürtünmesiz) */
const swing = (v, L = 3, a = 2.4) => deg(((2 * a) / G20) * Math.sin(Math.min(Math.PI / 2, (Math.sqrt(G20 / L) * (v / a)) / 2)));
/** Paket kalkışta drone'un 0,5 m yanında: ip gerilince ilk açı */
const swing0 = deg(Math.asin(0.5 / 3));
const lenOf = (pts) => pts.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0);
const PIPE = [[0, 6], [0, 14], [6, 20], [6, 28], [-4, 34], [-14, 30], [-18, 20]];
const pipeL = lenOf(PIPE);
const nfz2 = lenOf([[0, 0], [2, 14], [26, 16], [26, 24]]);
/** Paraşütlü paketin düşüş süresi (yatay hızın rüzgâra yetişme payı 0,3 s düşülmüş) */
const dropT = (h) => h / 4 - 0.3;

const L21B = {
  'l21-platform': {
    lab: {
      aim: 'Oval yolda giden aracın hızını konum farkından ölçmek; öngörü süresini 0, 0,6, 0,8 ve 1,2 s yaparak inişin ne zaman başarılı olduğunu göstermek.',
      theory: [
        'Araç yarı eksenleri 14 m (doğu–batı) ve 9 m (kuzey–güney) olan bir ovalde sabit açısal hızla döner: ω = 0,1 rad/s. Hızı sabit değildir: yan uçlarda 9·ω, kuzey ve güney uçlarda 14·ω olur.',
        'Bir hız istersen iki konum okumasının farkını süreye bölersin: v = Δx/Δt. Aralık çok kısa olursa gürültü, çok uzun olursa dönüş hızı yanıltır.',
        'Drone hedefi gecikmeyle izler. Hedefin v·t_ö kadar ilerisi verilirse gecikme kapanır; t_ö az ise geride, çok ise önde kalır.',
        'Kod, işarete 0,25 m’den yakınken motoru kapatır; başarılı inişte hata bu sınırın altında çıkar.',
      ],
      design: [
        ['Büyüklük', 'Değer', 'Nasıl seçildi'],
        ['Hedef ileri kaydırma', f(1.4 * 0.6, 2, 'm'), 'en yüksek araç hızı · 0,6 s'],
        ['Denetim adımı', '0,1 s', 'bekle(100)'],
        ['Güverte yüksekliği', '0,68 m', 'görev tanımı'],
      ],
      procedure: [
        'Görev sekmesinde Hareketli araca iniş görevini aç, 5" Freestyle (4S) tasarımıyla çalış.',
        'setup içine kalkis(4) yaz; millis() 15450’yi geçince hedefX() ve hedefY()’yi 0,5 s arayla iki kez oku, hızı √(vx² + vy²) ile hesaplayıp yazdır.',
        'Aynı ölçümü millis() 31150’yi geçince yinele; in() ile bitir.',
        'Örnek kod düğmesiyle asıl kodu geri getir. Öngörüyü (iki yerdeki 0.6) 0.8 yap ve işarete uzaklığı oku.',
        'Öngörüyü 0.0 yap, çalıştır: drone aracın arkasında kalır. Sonucu yaz.',
        'Öngörüyü 1.2 yap; Kovalama ya da kuşbakışı kamerayla drone’un aracın önüne geçişini izle.',
      ],
      expected: [
        ['Ölçüm', 'Kuram', 'Simülasyon'],
        ['Aracın hızı, ovalin yan ucunda (t = 15,7 s)', f(9 * 0.1, 2, 'm/s'), '0,90 m/s'],
        ['Aracın hızı, ovalin kuzey ucunda (t = 31,4 s)', f(14 * 0.1, 2, 'm/s'), '1,40 m/s'],
        ['İşarete uzaklık (öngörü 0,8 s)', '0,25 m’den küçük', '0,19 m'],
        ['Öngörü 0 s', 'drone geride kalır', 'süre doldu, inilemedi'],
      ],
      errors: [
        'Güvertede hâlâ gaz verilir → drone zıplar ya da devrilir → işaret ortadayken motorKapat() ile bırak.',
        'Hız her döngüde tek farktan hesaplanıp süzülmez → gürültülü GPS’te hedef titrer, drone sallanır → birkaç okumanın ortalamasını kullan.',
        'İşaret görünmeden alçalınır → drone araca değil yola iner → isaretGor() 1 dönene dek yüksekliği koru.',
        'Lidarlı tasarımda güverte yüksekliği ayrıca eklenir → drone 0,7 m yukarıda bekler → lidarın alttaki yüzeyi ölçtüğünü hesaba kat.',
      ],
      questions: [
        'Araç ovali kaç saniyede bir kez dolanır?',
        '1,4 m/s ile giden aracı 0,25 m sınırı içinde tutmak için öngörü süresinde en çok kaç saniye yanılabilirsin?',
        'Güverteye en çok 1 m/s ile değmesi istenen drone motorları güvertenin kaç santimetre üstünde kapatmalıdır?',
        'İniş için ovalin hangi ucu daha elverişlidir?',
      ],
      answers: [
        `T = 2π/ω = 6,283/0,1 = ${f((2 * Math.PI) / 0.1, 1, 's')}.`,
        `0,25/1,4 = ${f(0.25 / 1.4, 2, 's')}. Bu yüzden 0,6 ile 0,8 s çalışır, 0 ile 1,2 s çalışmaz.`,
        `h = v²/(2g) = 1/19,62 = ${f(100 / (2 * G20), 1, 'cm')}. Bu kadar alçakta beklemek güçtür; iniş takımı daha sert teması karşılayacak biçimde yapılır.`,
        'Yan uçlar: araç orada 0,9 m/s ile gider, gecikmenin yol karşılığı en küçüktür. Buna karşılık yön hızlı değiştiğinden öngörü kısa tutulmalıdır.',
      ],
      extend: [
        'Hız kestirimini son üç farkın ortalaması yap; işarete uzaklığın değişip değişmediğini ölç.',
        'Alçalma adımını hataya bağla: hata 0,1 m’den küçükse 0,08 m, değilse 0,03 m in.',
        'Aynı kodu lidarlı bir tasarımla çalıştır; taban değişkeninin aldığı değeri yazdır.',
      ],
    },
    uses: [
      'Gemi güvertesine helikopter ve drone inişi.',
      'Hareketli bir kamyonetten kalkıp geri inen kargo dronları.',
      'Uzay araçlarının kenetlenmesinde göreli konum denetimi.',
    ],
    extend: [
      'Aracın ivmesini de kestirip x + v·t + a·t²/2 öngörüsünü yaz; hangi noktalarda yararı en büyük olur?',
      'Kamera görüntüsündeki işaretin piksel kaymasından göreli konumu veren bağıntıyı yükseklik ve odak uzaklığıyla türet.',
      'Kalman süzgecinin sabit hız modeliyle bu işi nasıl yaptığını araştırıp öngörü adımını göster.',
    ],
  },

  'l21-aski': {
    lab: {
      aim: 'Seyir hızını 1, 2 ve 4 m/s yaparak askılı paketin en büyük salınımını ölçmek; salınımın hızlanma süresiyle nasıl büyüdüğünü sarkaç kuramıyla açıklamak.',
      safety: ['Askılı yük taşıyan bir drone’un altında durma; ip koparsa ya da yük salınırsa düşeceği yer önceden bilinmez.'],
      theory: [
        'Askı noktası ivmelenince paket geride kalır. İvme sürerken denge açısı a/g’dir (radyan); duran paket ataletle bunun iki katına kadar savrulur.',
        'Hızlanma kısa sürerse paket bu üst sınıra ulaşamaz: θ = (2a/g)·sin(ω·τ/2). τ = v/a hızlanma süresi, ω = √(g/L) sarkacın açısal frekansıdır.',
        'Uçuş kartı hızı 2,4 m/s²’den çabuk artırmaz. 1–2 m/s’ye çıkış kısa, 4 m/s’ye çıkış ise üst sınıra varacak kadar uzundur.',
        'Paket kalkışta drone’un 0,5 m yanındadır. İp gerilince hiç yatay uçmadan da küçük bir salınım başlar; en düşük hızda en büyük değer budur.',
        'Ölçüm kuramdan birkaç derece ayrılır: hızlanma yumuşak başladığından 2 m/s’de biraz az, paketin hava sürüklemesi eklendiğinden 4 m/s’de biraz çok çıkar.',
      ],
      design: [
        ['Büyüklük', 'Değer', 'Nasıl seçildi'],
        ['İp boyu', '3 m', 'görev tanımı'],
        ['Hızlanma süresi, 2 m/s', f(2 / 2.4, 2, 's'), 'v/a'],
        ['Hızlanma süresi, 4 m/s', f(4 / 2.4, 2, 's'), 'v/a'],
      ],
      procedure: [
        'Görev sekmesinde Askılı yük görevini aç. hizAyarla(2) ile çalıştırıp sonuç yazısındaki en büyük salınımı ve süreyi yaz.',
        'Yalnız seyir hızını hizAyarla(1) yap, yinele.',
        'hizAyarla(4) ile yinele.',
        'Döngülere salinim() yazdıran bir satır ekle; en büyük açının hangi anda oluştuğunu bul (kalkış, hızlanma ya da frenleme).',
        'Üç hızın toplam süresini karşılaştır: hızlı uçmanın kazancını hedefte bekleme ne kadar geri alıyor?',
        'İlk sakinlesmeyiBekle() satırını sil; salınım büyüyor mu?',
      ],
      expected: [
        ['Ölçüm', 'Kuram', 'Simülasyon'],
        ['En büyük salınım (1 m/s)', f(swing0, 1, '°') + ' (kalkışta)', '10,3°'],
        ['En büyük salınım (2 m/s)', f(swing(2), 1, '°'), '18°'],
        ['En büyük salınım (4 m/s)', f(swing(4), 1, '°'), '29°'],
      ],
      errors: [
        'Paket salınırken indirilir → yana sürüklenerek değer, devrilir → açı 5°’nin altında kalana dek bekle.',
        'İp boyu yükseklikten uzun seçilir → paket kalkışta yerde sürüklenir → ipin iki katı kadar yükselmeden yatay uçma.',
        'yukBirak() paket havadayken çağrılır → paket düşüp hasar görür → yukYerde() 1 olmadan bırakma.',
        'Salınımı karşı yöne hızlanarak söndürmeye çalışılır → yanlış anda yapılırsa salınım büyür → önce açının işaretini ve zamanını ölç.',
      ],
      questions: [
        'İp 3 m yerine 1,5 m olsaydı 2 m/s’ye çıkışta salınım kaç derece olurdu?',
        'Paketin kütlesi 0,14 kg. 29° salınımın en alt noktasında ipteki gerilme kaç newton olur?',
        'Uçuş kartının ivme sınırı yarıya (1,2 m/s²) indirilseydi salınımın üst sınırı ne olurdu?',
        '1 m/s’de hızı daha da düşürmek en büyük salınımı neden azaltmaz?',
      ],
      answers: [
        `ω = √(9,81/1,5) = ${f(Math.sqrt(G20 / 1.5), 2)} rad/s; θ = ${f(swing(2, 1.5), 0)}°. Kısa ip daha çabuk salındığından üst sınıra yaklaşır.`,
        `T = m·g·(3 − 2·cos θ) = 0,14·9,81·(3 − 1,749) = ${f(0.14 * G20 * (3 - 2 * Math.cos((29 * Math.PI) / 180)), 2, 'N')}. Durgun yükte 1,37 N’dur; ip ve kanca buna göre seçilir.`,
        `2a/g = 2,4/9,81 = 0,245 rad = ${f(deg(2.4 / G20), 0)}°: yarıya iner. Yumuşak hızlanma, hızı düşürmekten daha etkilidir.`,
        'En büyük açı hızlanmada değil, paket yerden yanlamasına koparken oluşur. Çok yavaş uçuşta drone’un küçük konum düzeltmeleri sarkacı yeniden sallayabilir.',
      ],
      extend: [
        'Hızı tek adımda değil, birer saniye arayla 1, 2, 3, 4 m/s yaparak artır; salınımı karşılaştır.',
        'İlk hızlanmanın yarısını yap, yarım salınım bekle, kalanını yap; iki savrulmanın birbirini götürdüğünü dene.',
        'Salınım açısını 0,1 s’de bir yazdırıp seri çıktıdan iki tepe arasındaki süreyi ölç.',
      ],
    },
    uses: [
      'Helikopterle yangın söndürme kovası ve kurtarma sepeti taşıma.',
      'Liman ve şantiye vinçlerinde salınım önleyen sürüş.',
      'Dronla dağlık bölgeye ilaç ve malzeme indirme.',
    ],
    extend: [
      'Giriş biçimlendirmeyi (input shaping) iki darbeli hızlanma için türet; darbe aralığının neden yarım periyot olduğunu göster.',
      'Drone ile yükün birlikte hareket denklemlerini yaz; yük kütlesi büyüdükçe salınım frekansı nasıl değişir?',
      'İpteki gerilme ölçülerek yükün yere değdiğini anlayan bir algılama kuralı tasarla.',
    ],
  },

  'l21-yasak': {
    lab: {
      aim: 'Güvenlik payını 2 m yaparak planlanan rotayı ve uçulan yolu ölçmek; ara noktaların toplam uzunluğunu elle hesaplayıp gerçek yolun neden daha uzun olduğunu açıklamak.',
      theory: [
        'Yasak bölgeler her yandan PAY kadar büyütülür ve içine düşen hücreler kapatılır. BFS kalan hücrelerde en az adımlı yolu bulur.',
        'Yol hiç geri dönmüyorsa hücre sayısını yalnız başlangıç ile hedef belirler: doğuya ve kuzeye gereken adımların toplamına başlangıç hücresi eklenir. Payı biraz artırmak bu yüzden hücre sayısını değiştirmez.',
        'Görüş hattı denetimi, arası açık olan iki hücreyi düz çizgiyle birleştirir. Basamaklı yol üç doğru parçasına iner.',
        'Uçulan yol planlanandan yaklaşık dörtte bir uzundur: kalkışta ve inişte drone GPS gezinmesiyle toplam 6 m kadar kayar, köşelerde yaklaşık 1 m taşıp geri döner.',
      ],
      design: [
        ['Büyüklük', 'Değer', 'Nasıl seçildi'],
        ['Güvenlik payı', '2 m', 'GPS hatası (~0,9 m) + köşe taşması (~1 m)'],
        ['Izgara adımı', '2 m', 'örnek kod'],
        ['Planlanan yol', f(nfz2, 1, 'm'), 'üç doğru parçasının toplamı'],
      ],
      procedure: [
        'Görev sekmesinde Yasak bölgeler görevini aç, PAY sabitini 2.0 yap ve çalıştır.',
        'Seri çıktıdan ızgara yolunu ve ara noktaları, sonuç yazısından uçulan yolu yaz.',
        'Haritayı kâğıda çiz; üç bölgeyi 2 m büyütüp ara noktaları işaretle.',
        '(0, 0) noktasından başlayarak ara noktalar arasındaki uzaklıkları topla.',
        'Kuşbakışı izde köşe taşmalarını bul ve planla gerçek yol arasındaki farkı bunlarla açıkla.',
        'PAY’ı 3.5 yap; yolun nereden dolandığını ve uzunluğunu yaz.',
      ],
      expected: [
        ['Ölçüm', 'Kuram', 'Simülasyon'],
        ['Izgara yolu (PAY = 2)', f(26 / 2 + 24 / 2 + 1, 0, 'hücre'), '26 hücre'],
        ['Ara nokta sayısı (PAY = 2)', 'bölgelerin köşe sayısı kadar az', '3'],
        ['Ara noktaların toplam uzunluğu (PAY = 2)', f(nfz2, 1, 'm'), '46,2 m'],
        ['Uçulan yol (PAY = 2)', f(nfz2, 1, 'm') + ' (sapmasız)', '57,7 m'],
      ],
      errors: [
        'Pay verilmez → plan sınıra değer, GPS sapmasında bölgeye girilir → payı GPS hatası ile köşe taşmasının toplamından büyük seç.',
        'Hücre numarasında satır ve sütun karışır → yol haritada aynalanmış görünür → numara = satır·N + sütun kuralını koru.',
        'onceki[] başta −1 ile doldurulmaz → 0 numaralı hücre ziyaret edilmiş sayılır, yol bozulur → aramadan önce diziyi doldur.',
        'Görüş hattı seyrek noktalarla denetlenir → bölgenin ince köşesi atlanır → örnekleme adımını paydan küçük tut.',
      ],
      questions: [
        '(2, 14) ile (26, 16) arasındaki doğru, hastanenin (X 5…12, Y −6…12) kuzey kenarına en çok ne kadar yaklaşır?',
        'PAY = 3,5 iken trafo (Y 4…10) ile okul (Y 19…32) arasındaki geçit kaç metreye iner ve yol neden dolanır?',
        'Hücreler 1 m olsaydı aynı yol kaç hücre sürerdi? Bunun bedeli nedir?',
        'Uçulan yol 57,7 m, süre 41,8 s. Ortalama hız neden 4 m/s’lik seyir hızının çok altındadır?',
      ],
      answers: [
        `X = 5’te doğru Y = 14 + 2·3/24 = ${f(14 + 6 / 24, 2)} m’dedir; hastane kenarı 12 m. Aralık ${f(2 + 6 / 24, 2)} m, 2 m’lik paydan büyüktür.`,
        'Geçit 9 − 2·3,5 = 2 m’ye iner. İçinde yalnız Y = 14 satırı kalır, onu da hastanenin payı kapatır. BFS bölgelerin dışından dolanır ve yol yaklaşık 97 m’ye çıkar.',
        '26 + 24 + 1 = 51 hücre. Harita dört kat hücreye bölünür; bellek ve arama süresi dört katına yakın artar.',
        `57,7/41,8 = ${f(57.7 / 41.8, 1, 'm/s')}. Sürenin yarısı kalkış ve inişte geçer, her köşede de drone durup yön değiştirir.`,
      ],
      extend: [
        'Ara noktalarda durmamak için git() yerine yonel() kullan; hedefe 2 m kala sonraki noktaya geç ve süreyi ölç.',
        'Dördüncü bir engeli yasakMi() koşuluna elle ekle ve yolun nasıl değiştiğini incele.',
        'Aramanın ziyaret ettiği hücreleri say; hedefe yakın hücreleri öne alan A* ile karşılaştır.',
      ],
    },
    uses: [
      'Drone uygulamalarında havaalanı ve askeri bölge kısıtlaması.',
      'Depo robotlarında ve robot süpürgelerde rota planlama.',
      'Oyunlarda karakterlerin haritada yol bulması.',
    ],
    extend: [
      'Dijkstra ile hücrelere rüzgâr ya da risk maliyeti ver; en kısa yol ile en güvenli yolun nasıl ayrıldığını göster.',
      'A* aramasında kestirim fonksiyonunun gerçek uzaklığı neden aşmaması gerektiğini bir örnekle kanıtla.',
      'Köşeleri daire yaylarıyla yuvarlatıp 2,4 m/s² ivme sınırında dönülebilecek en küçük yarıçapı hıza göre hesapla.',
    ],
  },

  'l21-hat': {
    lab: {
      aim: 'Kameranın 12 m yükseklikten gördüğü alanın yarıçapını hattan yana kayarak ölçmek; izleme hızının süreye ve ortalama sapmaya etkisini iki uçuşla karşılaştırmak.',
      theory: [
        'Kameranın görüş açısı sabittir; yerde gördüğü dairenin yarıçapı yükseklikle orantılı büyür. Bu kamerada oran 0,45’tir.',
        'Denetim yasası saf takiptir: hedef = konum + KP·sapma + ILERI·hat yönü. Sapma terimi hatta çeker, ileri terimi hat boyunca taşır.',
        'Virajda drone’un hız vektörünü döndürmesi için v²/r kadar ivme gerekir. Uçuş kartı ivmeyi 2,4 m/s² ile sınırlar; hız artınca bu sınır aşılır ve drone virajın dışına açılır.',
        'Görev sapmayı karesel ortalamayla verir. Büyük sapmalar kareleriyle ağırlık kazandığından tek bir kötü viraj sonucu belirler.',
        'İzleme süresi hat uzunluğunun hıza bölümünden biraz uzundur: drone durarak başlar ve köşelerde yavaşlar.',
      ],
      design: [
        ['Büyüklük', 'Değer', 'Nasıl seçildi'],
        ['Hat uzunluğu', f(pipeL, 1, 'm'), 'altı doğru parçasının toplamı'],
        ['Kamera yarıçapı, 12 m', f(0.45 * 12, 1, 'm'), '0,45·h'],
        ['Viraj ivmesi (3 m/s, r = 3 m)', '3,0 m/s²', 'v²/r'],
      ],
      procedure: [
        'Görev sekmesinde Boru hattı denetimi görevini aç. setup içine kalkis(12) ve git(0, 10, 12) yaz; hattın düz bölümündesin.',
        'Bir döngüyle batıya 0,1 m’lik adımlarla kay (her adımda yonel ve bekle(250)); hatGor() 1 iken hatX() değerini sakla, 0 olunca son değeri yazdır.',
        'Örnek kodu geri getir. İzleme döngüsünden önce ve sonra millis() okuyup farkı yazdıran satırlar ekle.',
        'Hızı 1.5 yapıp çalıştır; izleme süresini ve sonuçtaki sapmayı yaz.',
        'Hızı 3, ILERI’yi 5.0 yapıp yinele.',
        'Kuşbakışı izde drone’un hangi köşelerde açıldığını işaretle.',
      ],
      expected: [
        ['Ölçüm', 'Kuram', 'Simülasyon'],
        ['Hattın kaybolduğu yana uzaklık (12 m)', f(0.45 * 12, 2, 'm'), '5,34 m'],
        ['İzleme süresi (1,5 m/s, ILERI = 3)', f(pipeL / 1.5, 1, 's'), '39,9 s'],
        ['Ortalama sapma (1,5 m/s, ILERI = 3)', 'küçük: ivme sınırı aşılmaz', '0,38 m'],
        ['Ortalama sapma (3 m/s, ILERI = 5)', 'büyük: viraj ivmesi sınırı aşar', '1,27 m'],
      ],
      errors: [
        'hatYon() derece olduğu hâlde doğrudan cos() içine yazılır → drone hattan rastgele yönlere kaçar → açıyı π/180 ile çarpıp radyana çevir.',
        'KP eksi yazılır → drone hattan uzaklaşır, hat kaybolur → sapma vektörü hatta doğru bakar, işaretini değiştirme.',
        'Çok alçaktan uçulur → ilk virajda hat görüş alanından çıkar, ağaca çarpılır → ağaçların üstünde ve kamera payı bırakan bir yükseklik seç.',
        'ILERI kısaltılıp hız artırılır → drone hattın çevresinde yılan gibi sallanır → ileri bakışı hızla birlikte büyüt.',
      ],
      questions: [
        'KP = 1,5, ILERI = 3 m iken drone hattın 0,5 m yanındaysa hedefe giden yön hattan kaç derece sapar?',
        '3 m yarıçaplı bir virajı 2,4 m/s² ivmeyle dönebilen en yüksek hız kaçtır?',
        '1,5 m/s’lik ölçümde gerçek ortalama izleme hızı kaç m/s’dir?',
        'Boru hattında 0,3 m’lik bir çatlağı görmek için alçaktan mı yüksekten mi uçmalısın? Hangi bedelle?',
      ],
      answers: [
        `tan α = 0,75/3; α = ${f(deg(Math.atan(0.25)), 0)}°. ILERI büyüdükçe açı küçülür, hatta dönüş yumuşar.`,
        `v = √(2,4·3) = ${f(Math.sqrt(7.2), 1, 'm/s')}. 3 m/s bu sınırın üstünde olduğundan drone virajda açılır.`,
        `${f(pipeL, 1)}/39,9 = ${f(pipeL / 39.9, 2, 'm/s')}: seyir hızına çok yakın, köşe kayıpları küçük.`,
        'Alçaktan: aynı piksele daha küçük alan düşer. Bedeli dar görüş alanı ve ağaca çarpma tehlikesidir; hız da düşürülmelidir.',
      ],
      extend: [
        'Hızı hatYon() değişimine bağla: yön hızlı dönüyorsa 1,5 m/s, düzse 3 m/s uç. Süre ve sapmayı ölç.',
        'KP’yi 0,5 ve 3 yaparak sapmayı karşılaştır; aşırı büyük KP’nin belirtisini izde ara.',
        'Hat kaybolunca aramayı bırakmak yerine 2 m yükselip son görülen yöne dönen bir kurtarma adımı yaz.',
      ],
    },
    uses: [
      'Petrol, doğal gaz ve su boru hatlarının havadan denetimi.',
      'Çizgi izleyen fabrika araçları ve şerit takip sistemleri.',
      'Tarlada ekim sırasını izleyen ilaçlama dronları.',
    ],
    extend: [
      'Saf takip yönteminde dönüş eğriliğinin 2·sapma/L² olduğunu geometriyle türet.',
      'Viraj kesmeyi gidermek için hattın birkaç metre ilerisindeki yönü de kullanan bir ileri besleme terimi tasarla.',
      'Isıl kamerayla kaçak arayan bir uçuşta yükseklik, hız ve piksel boyutunu birlikte seç.',
    ],
  },

  'l21-kule': {
    lab: {
      aim: 'R = 6 m ile kulenin dört yanındaki çekim noktalarını kutupsal koordinattan hesaplamak; drone’un çektiği konumlarla karşılaştırıp GPS hatasının yerini görmek.',
      theory: [
        'Merkezi (TX, TY) olan çemberde a açısındaki nokta: x = TX + R·cos a, y = TY + R·sin a. a doğudan başlayıp saat yönünün tersine artar.',
        'Kamera burundadır. Drone her yöne kayabildiği için konum ve burun yönü ayrı komutlarla verilir: git() konumu, bak() yönü ayarlar.',
        'Fotoğraf yalnız kuleye 5–9 m uzaktan ve kule kameranın önündeyken geçerli sayılır. Yarıçapı seçerken GPS hatası için iki yanda pay bırakmak gerekir.',
        'Seri çıktıdaki konumlar gerçek konumdur; hesaplanan noktadan birkaç desimetre ayrılır. Fark GPS gezinmesi ile git() komutunun varış payından gelir.',
      ],
      design: [
        ['Büyüklük', 'Değer', 'Nasıl seçildi'],
        ['Kule', '(10, 15)', 'görev haritası'],
        ['Yarıçap R', '6 m', '5–9 m aralığında, alt sınıra 1 m pay'],
        ['Yan sayısı', '4', 'açı adımı 90°'],
      ],
      procedure: [
        'R = 6 için dört noktayı elle hesapla ve haritaya işaretle.',
        'Görev sekmesinde Kule denetimi görevini aç, R sabitini 6 yap ve çalıştır.',
        'Seri çıktıdaki sekiz fotoğraf satırından konum ve yükseklikleri yaz.',
        'Hesapladığın noktalarla farkı bul; hangi eksende daha büyük?',
        'Sonuç yazısındaki geçerli fotoğraf sayısını ve süreyi not et.',
        'R’yi 4.5 yap ve yeniden çalıştır; kaç fotoğraf geçerli sayılıyor?',
      ],
      expected: [
        ['Ölçüm', 'Kuram', 'Simülasyon'],
        ['1. fotoğrafın x koordinatı (doğu)', f(10 + 6 * Math.cos(0), 1, 'm'), '15,8 m'],
        ['2. fotoğrafın y koordinatı (kuzey)', f(15 + 6 * Math.sin(Math.PI / 2), 1, 'm'), '21,0 m'],
        ['5. fotoğrafın yüksekliği', '14,0 m (ikinci seviye)', '14,0 m'],
        ['Geçerli fotoğraf sayısı', f(4 * 2, 0), '8'],
      ],
      errors: [
        'cos ve sin yer değiştirir → ilk nokta doğu yerine kuzeyde çıkar → x’e cos, y’ye sin yaz.',
        'Açı derece olarak verilir → noktalar çembere rastgele dağılır → açıyı PI/2 gibi radyan yaz.',
        'R kuleye çok yakın seçilir (örneğin 4,5 m) → drone uçar ama hiçbir fotoğraf geçerli sayılmaz → yarıçapı 5–9 m aralığında tut.',
        'bak() çağrısından sonra beklenmez → fotoğraf dönüş sürerken bulanık çıkar → en az 0,5 s bekle.',
      ],
      questions: [
        'R = 6 m iken komşu iki yan nokta arasındaki düz uçuş kaç metredir ve kuleye en çok ne kadar yaklaşılır?',
        'Drone (10, 21) noktasındayken kuleye bakmak için burun açısı kaç derece olmalıdır?',
        'R = 8,5 m seçilirse hangi risk doğar?',
        '1 m’lik bir anten 6 m uzaktan kaç derecelik açı kaplar?',
      ],
      answers: [
        `Kiriş 6·√2 = ${f(6 * Math.SQRT2, 1, 'm')}; ortası merkeze 6·cos 45° = ${f(6 * Math.SQRT1_2, 1, 'm')} uzaktır. Kule gövdesi ve anten kolları bu payın içinde kalmalıdır.`,
        'Kule tam güneydedir: atan2(15 − 21, 0) = −90° (270°).',
        'Üst sınıra 0,5 m kalır. GPS hatası kimi fotoğrafı 9 m’nin dışına atıp geçersiz yapabilir.',
        `2·atan(0,5/6) = ${f(2 * deg(Math.atan(0.5 / 6)), 1)}°. Kameranın görüş açısı bilinirse bundan piksel boyutu bulunur.`,
      ],
      extend: [
        'Yan sayısını 6 yap; en yakın geçiş uzaklığını R·cos 30° ile hesapla ve izde denetle.',
        'Dönüş yönünü ikinci seviyede ters çevir; toplam yol ve süre değişiyor mu?',
        'Fotoğraf çekerken burun açısını da yazdır ve atan2 ile hesapladığın değerle karşılaştır.',
      ],
    },
    uses: [
      'Baz istasyonu, rüzgâr türbini ve baca denetimi.',
      'Tarihi yapıların çok açılı fotoğraftan 3B modellenmesi.',
      'Sinemada bir nesnenin çevresinde dönen çekimler.',
    ],
    extend: [
      'Fotogrametri için komşu fotoğraflar arasında %70 örtüşme isteniyorsa gerekli açı adımını hesapla.',
      'Kuleye sürekli bakarak sabit hızla dönen bir uçuşta gerekli yaw hızını v/R’den bul ve kod yaz.',
      'Verici kulesinin pusulayı bozması durumunda yönelimin nasıl korunacağını tartış.',
    ],
  },

  'l21-cati': {
    lab: {
      aim: 'Uçuş sırasında irtifa ile lidar farkını yazdırarak binaların yüksekliklerini çıkarmak ve 2,5 m yerden yükseklikte yolun yüzde kaçının izin verilen bantta geçtiğini ölçmek.',
      theory: [
        'İrtifa kalkış noktasına göredir; lidar ise alttaki yüzeye uzaklığı verir. İkisinin farkı yüzeyin kalkış noktasına göre yüksekliğidir.',
        'Bina kenarında lidar okuması bir anda değişir. Bu yüzden yükseklik profili eğik değil, basamaklı çıkar.',
        'Lidar öndeki duvarı göremez. Ön ToF duvarı görünce drone ilerlemeyi keser, duvar açılana dek yükselir.',
        'Yüksek çatıdan alçağa geçerken drone bir süre bandın üstünde kalır. Bantta geçen yol bu yüzden %100 olmaz; görev en az %75 ister.',
      ],
      design: [
        ['Büyüklük', 'Değer', 'Nasıl seçildi'],
        ['AGL', '2,5 m', '1,5–4,5 m bandının içinde'],
        ['Duvar eşiği', '1,5 m', 'örnek kod; durma yolundan büyük'],
        ['Durma yolu, 1,5 m/s', f(brake(1.5), 2, 'm'), `v·${f(trBrake, 2)} + v²/4,8`],
      ],
      procedure: [
        'Görev sekmesinde Çatı takibi görevini aç; tasarımda alt lidar ve ön ToF bulunmalı.',
        'AGL’yi 2.5 yap. yuzey değişkeni hesaplandıktan sonra konumY() ve yuzey değerlerini yazdıran satırları ekle.',
        'Çalıştır; seri çıktıyı metin olarak sakla.',
        'Y = 8–12, 24–28 ve 32–36 m aralıklarındaki yüzey okumalarının ortalamasını al.',
        'İkinci binanın yüksekliğini aynı yolla sen bul ve adımdaki hesabınla karşılaştır.',
        'Sonuç yazısındaki bant yüzdesini oku. Bandın dışında kalınan yerleri yan görünüşten belirle.',
      ],
      expected: [
        ['Ölçüm', 'Kuram', 'Simülasyon'],
        ['1. binanın yüksekliği (irtifa − lidar)', '2 m (harita)', '1,99 m'],
        ['3. binanın yüksekliği (irtifa − lidar)', '3 m (harita)', '3,00 m'],
        ['4. binanın yüksekliği (irtifa − lidar)', '8 m (harita)', '8,00 m'],
        ['Bantta geçen yol (AGL = 2,5)', 'en az %75 (görev koşulu)', '%88'],
      ],
      errors: [
        'İrtifa doğrudan yerden yükseklik sanılır → yüksek binada çatıya çarpılır → hedef yüksekliği yüzey + AGL olarak kur.',
        'Burun kuzeye çevrilmez → ön algılayıcı duvarı görmez → uçuştan önce don(-90) ile çevir.',
        'İlerleme adımı ve hız birlikte artırılır → drone duvara varmadan duramaz → durma yolunu ön algılayıcı eşiğinden küçük tut.',
        'mesafe() −1 iken hesaba katılır → yüzey 1 m yüksek çıkar, drone gereksiz tırmanır → lidar yoksa görevi başlatma.',
      ],
      questions: [
        'Lidar 2,5 m, irtifa 10,5 m okuyorsa drone hangi binanın üstündedir?',
        'Barometre uçuş boyunca 0,5 m kayarsa AGL ne kadar bozulur?',
        'Hız 3 m/s’ye çıkarılırsa 1,5 m’lik duvar eşiği yeterli olur mu?',
        '4. binadan yere geçerken drone neden bandın dışında kalır ve bu nasıl kısaltılır?',
      ],
      answers: [
        'Yüzey 10,5 − 2,5 = 8 m: dördüncü bina.',
        'Neredeyse hiç: yüzey de aynı hatayla hesaplanır, hedef yükseklik ile irtifa farkı AGL − lidar olur ve kayma sadeleşir.',
        `Hayır: durma yolu ${f(brake(3), 1, 'm')} olur. Eşik en az 3,5 m yapılmalı; ToF 4 m’ye dek gördüğü için bu mümkündür.`,
        '8 m’lik çatının kenarını geçince lidar bir anda 10,5 m okur; 2,5 m’ye inene dek AGL bandın üstündedir. Bu sırada ilerlemeyip inmek bandın dışında alınan yolu kısaltır.',
      ],
      extend: [
        'Seri çıktıyı hesap tablosuna aktarıp yüzey profilini çiz; bina kenarlarının Y konumlarını bul.',
        'Son 5 lidar okumasının ortancasını kullan; kenarda tek hatalı okumanın etkisini karşılaştır.',
        'Duvar eşiğini hıza göre kendisi hesaplayan bir satır yaz: eşik = v·0,35 + v²/4,8 + 0,5.',
      ],
    },
    uses: [
      'Çatı, güneş paneli ve yalıtım denetimi.',
      'Arazi izleyen tarım dronları ve alçak uçuş radarları.',
      'Lidarlı haritalamada yüzey modeli çıkarma.',
    ],
    extend: [
      'İrtifa, lidar ve GPS yüksekliğini birleştirip hangisinin ne zaman yanıldığını anlayan bir tutarlılık denetimi tasarla.',
      'Lidarın eğik ölçüm yapmasını (drone yatınca) cos θ ile düzelt; 15° yatmada hatayı hesapla.',
      'Bilinen bina haritasıyla önceden en az tırmanışlı profili çıkaran bir planlayıcı yaz.',
    ],
  },

  'l21-ikmal': {
    lab: {
      aim: '18 m yükseklikten paraşütle bırakılan paketin rüzgârla ne kadar sürüklendiğini hesaplamak; düzeltmesiz ve düzeltmeli bırakmanın isabetini karşılaştırmak.',
      theory: [
        'Paraşüt açılınca paket sabit hızla iner: düşüş süresi yükseklik/4 m/s. Yatayda ise havayla birlikte gider.',
        'Paket rüzgâr hızına bir anda ulaşmaz. Kod bu gecikmeyi düşüş süresinden 0,3 s çıkararak hesaba katar.',
        'Bırakma noktası her eksende ayrı bulunur: b = hedef − rüzgâr·süre. Rüzgâr doğuya esiyorsa bırakma noktası batıda kalır.',
        'Anemometre hamleleri de görür. 4 s’lik ortalama bunları azaltır ama yok etmez: burada güneye esen bileşen 2,4 yerine 2,8 m/s ölçülür. Düzeltmeli bırakmadaki hatanın önemli bölümü buradan gelir.',
      ],
      design: [
        ['Büyüklük', 'Değer', 'Nasıl seçildi'],
        ['Düşüş süresi, 18 m', f(dropT(18), 1, 's'), '18/4 − 0,3'],
        ['Ortalama rüzgâr', '3,2 m/s doğuya, 2,4 m/s güneye', 'görev tanımı'],
        ['Toplam sürüklenme', f(Math.hypot(3.2, 2.4) * dropT(18), 1, 'm'), '√(3,2² + 2,4²)·süre'],
      ],
      procedure: [
        'Görev sekmesinde Rüzgârda hava ikmali görevini aç ve H sabitini 18 yap.',
        'Çalıştır; seri çıktıdan ölçülen rüzgârı ve bırakma noktasını, sonuçtan pakete ait uzaklığı yaz.',
        'Bırakma noktasını kendi hesabınla karşılaştır.',
        'bx = TX ve by = TY yaparak düzeltmeyi kapat, yeniden çalıştır ve uzaklığı oku.',
        'İki uzaklığı bölerek düzeltmenin kazancını bul.',
        'Ortalama sayısını 40’tan 5’e indirip düzeltmeli uçuşu yinele; ölçülen rüzgâr ne kadar değişti?',
      ],
      expected: [
        ['Ölçüm', 'Kuram', 'Simülasyon'],
        ['Rüzgârın doğu bileşeni (4 s ortalama)', '3,20 m/s', '3,24 m/s'],
        ['Bırakma noktasının x koordinatı (H = 18 m)', f(-3.2 * dropT(18), 1, 'm'), '-13,6 m'],
        ['Hedefe uzaklık, düzeltmesiz (H = 18 m)', f(Math.hypot(3.2, 2.4) * dropT(18), 1, 'm'), '16,4 m'],
        ['Hedefe uzaklık, düzeltmeli (H = 18 m)', '3 m’den küçük (görev koşulu)', '1,1 m'],
      ],
      errors: [
        'Düzeltmenin işareti ters alınır → paket hedefin iki katı uzağına düşer → bırakma noktasını rüzgârın geldiği yöne kaydır.',
        'Rüzgâr tek okumayla alınır → her denemede başka yere düşer → en az birkaç saniyelik ortalama al.',
        'Paket drone hareket ederken bırakılır → ilk hız ek kayma yapar → noktada durup 1,5 s bekle.',
        'Rüzgâr yerde ölçülüp yukarıda kullanılır → yüksekte rüzgâr daha güçlü olduğundan paket hedefi aşar → ölçümü bırakma yüksekliğinde yap.',
      ],
      questions: [
        'Rüzgârın büyüklüğü ve yönü nedir?',
        'Rüzgâr 0,4 m/s yanlış ölçülürse 18 m’den bırakmada iniş hatası kaç metre olur?',
        'Aynı ölçüm hatasıyla bırakma yüksekliği 24 m olsaydı hata ne kadar büyürdü?',
        'Neden daha hızlı inen, küçük bir paraşüt seçilmez?',
      ],
      answers: [
        `√(3,2² + 2,4²) = ${f(Math.hypot(3.2, 2.4), 1, 'm/s')}, doğudan ${f(deg(Math.atan2(2.4, 3.2)), 0)}° güneye doğru eser.`,
        `0,4·4,2 = ${f(0.4 * dropT(18), 1, 'm')}. Güney bileşenindeki fark bu büyüklüktedir.`,
        `Süre ${f(dropT(24), 1, 's')} olur; hata 0,4·${f(dropT(24), 1)} = ${f(0.4 * dropT(24), 1, 'm')}. Hata düşüş süresiyle doğru orantılıdır.`,
        'Sürüklenme azalır ama yere çarpma hızı artar ve ilaç kutusu hasar görür. Seçim, isabet ile yumuşak iniş arasındaki uzlaşmadır.',
      ],
      extend: [
        'Bırakma noktasına varınca rüzgârı yeniden ölçüp ikinci bir düzeltme yap; isabeti karşılaştır.',
        'Yüksekliği 13, 18 ve 22 m yaparak hedefe uzaklığı yükseklikle çiz.',
        'Anlık rüzgârı 0,1 s’de bir yazdırıp standart sapmasını hesapla; ortalama süresinin etkisini kestir.',
      ],
    },
    uses: [
      'Afet bölgelerine ilaç ve gıda bırakma.',
      'Orman yangınlarında uçaktan su atma noktasının hesabı.',
      'Paraşütçü bırakma noktasının belirlenmesi.',
    ],
    extend: [
      'Rüzgârın yükseklikle arttığı bir profil (güç yasası) için sürüklenmeyi integralle hesapla.',
      'Birinci derece yetişme modelini çözüp koddaki 0,3 s’lik düzeltmenin kaynağını ve geçerli olduğu yükseklikleri bul.',
      'Ölçüm hatası ve hamle dağılımıyla 1000 bırakma benzet; %90’ının düştüğü dairenin yarıçapını bul.',
    ],
  },
};

export default { ...L14, ...L15, ...L16, ...L17, ...L18, ...L19, ...L20A, ...L20B, ...L21A, ...L21B };
