// Soru bankası — Seviye 18: işlemsel yükselteç devreleri ve osilatörler (üniversite)
// Bütün sayılar aşağıdaki sabit ve fonksiyonlardan hesaplanır; metinler şablonla doldurulur.
import { plot } from '../lessons/kit.js';

/** Ondalık virgül ve tipografik eksi */
const fmt = (x, d = 2) => {
  const s = x.toFixed(d).replace('.', ',');
  return /^-0(,0*)?$/.test(s) ? s.slice(1) : s.replace('-', '−');
};
const db = (g) => 20 * Math.log10(g);
const par = (a, b) => (a * b) / (a + b);

// LM358, ±9 V besleme (ders modeliyle aynı yaklaşık çıkış sınırları)
const VH = 7.5;
const VL = -8.98;

// ---------------------------------------------------------------- 18.1
const O = {};
O.inv = -(47 / 10) * 0.5; // −2,35 V
O.non = (1 + 100 / 10) * 0.3; // 3,3 V
O.satIdeal = -(100 / 10) * 2; // −20 V
O.vminus = (2 * 100e3 + VL * 10e3) / (110e3); // doymada V− (süperpozisyon)
O.A = 1e4;
O.acl = O.A / (1 + O.A / 11);
O.aclErr = ((11 - O.acl) / 11) * 100;
O.vd = 2.35 / 1e5; // A = 10⁵ iken V+ − V− büyüklüğü
O.srcGain = -47 / (1 + 10);
O.direct = 1 * 10e3 / (100e3 + 10e3);
O.a1 = 1e5 / (1 + 1e5 / 100);
O.a2 = 5e4 / (1 + 5e4 / 100);
O.dA = ((O.a1 - O.a2) / O.a1) * 100;
O.tGain = -(390e3 + 10e3) / 20e3;

// ---------------------------------------------------------------- 18.2
const S = {};
S.out1 = -10e3 * (1 / 10e3 + 0.5 / 20e3);
S.out2 = -20e3 * (2 / 10e3 + -1 / 20e3 + 0.5 / 5e3);
S.diff = (47 / 10) * (1.5 - 1.2);
S.dac = -(1 + 1 / 2 + 0 / 4); // kod 110, 1 V seviyeleri
S.avg = -10e3 * (1 / 30e3 + 2 / 30e3 + 3 / 30e3);
S.sumSat = -10e3 * (5 / 10e3 + 6 / 10e3);
// %1 uyumsuz fark yükselteci: R1 = R2 = R3 = 10k, R4 = 10,1k
const dif = (va, vb, R1 = 10e3, R2 = 10e3, R3 = 10e3, R4 = 10.1e3) => vb * (R4 / (R3 + R4)) * (1 + R2 / R1) - va * (R2 / R1);
S.acm = dif(1, 1);
S.ad = dif(-0.5, 0.5);
S.cmrr = db(S.ad / S.acm);

// ---------------------------------------------------------------- 18.3
const I = { R: 10e3, C: 0.1e-6, Vg: 1, f: 100, Rp: 1e6 };
I.RC = I.R * I.C;
I.pp = (I.Vg * (1 / I.f / 2)) / I.RC;
I.pp2 = (I.Vg * (1 / I.f / 2)) / (I.R * 0.2e-6);
I.slope = -2 / 10e-3;
I.tsat = VL / I.slope;
I.fp = 1 / (2 * Math.PI * I.Rp * I.C);
I.dcGain = -I.Rp / I.R;
I.fu = 1 / (2 * Math.PI * I.RC);
I.g1k = 1 / (2 * Math.PI * 1000 * I.RC);
I.offRamp = 1e-3 / I.RC; // V/s
I.tOff = Math.abs(VL) / I.offRamp;
I.offRp = I.dcGain * 1e-3;
I.diffAmp = 2 * Math.PI * 1000 * 10e3 * 10e-9;
I.dRC = 1e-3; // türev alıcı RC = 1 ms
I.nGain = 2 * Math.PI * 100e3 * I.dRC;
I.sGain = 2 * Math.PI * 50 * I.dRC;
// tasarım: 1 kHz, ±2 V kare → 4 V tt üçgen
I.tRC = (2 * 0.5e-3) / 4;
I.tR = I.tRC / 10e-9;
I.tPP = (2 * 0.5e-3) / (24e3 * 10e-9);
I.tFp = 1 / (2 * Math.PI * 1e6 * 10e-9);

// ---------------------------------------------------------------- 18.4
const K = { R: 10e3, C1: 20e-9, C2: 10e-9 };
const w0 = (R1, R2, C1, C2) => 1 / Math.sqrt(R1 * R2 * C1 * C2);
const qSK = (R1, R2, C1, C2) => Math.sqrt(R1 * R2 * C1 * C2) / (C2 * (R1 + R2));
const magLP = (u, q) => 1 / Math.hypot(1 - u * u, u / q);
const phLP = (u, q) => (-Math.atan2(u / q, 1 - u * u) * 180) / Math.PI;
K.fc = w0(K.R, K.R, K.C1, K.C2) / (2 * Math.PI);
K.Q = qSK(K.R, K.R, K.C1, K.C2);
K.g45 = db(magLP(4500 / K.fc, K.Q));
K.feq = w0(K.R, K.R, 10e-9, 10e-9) / (2 * Math.PI);
K.Qeq = qSK(K.R, K.R, 10e-9, 10e-9);
K.g10 = db(magLP(10, Math.SQRT1_2));
K.g10rc = db(1 / Math.hypot(1, 10));
K.ratioQ2 = (2 * 2) ** 2; // √(C1/C2)/2 = 2
K.ph2 = phLP(2, Math.SQRT1_2);
K.Rdes = 1 / (2 * Math.PI * 1000 * Math.sqrt(20e-9 * 10e-9));
K.fdes = w0(11e3, 11e3, 20e-9, 10e-9) / (2 * Math.PI);
K.Qswap = qSK(K.R, K.R, 10e-9, 20e-9);
K.fswap = w0(K.R, K.R, 10e-9, 20e-9) / (2 * Math.PI);

// ---------------------------------------------------------------- 18.5
const X = { R: 10e3, C: 1e-6, b: 0.5 };
X.TH = X.b * VH;
X.TL = X.b * VL;
X.tHigh = X.R * X.C * Math.log((VH - X.TL) / (VH - X.TH));
X.tLow = X.R * X.C * Math.log((VL - X.TH) / (VL - X.TL));
X.T = X.tHigh + X.tLow;
// bağımsız denetim: kondansatör gerilimini sayısal olarak tümleyerek periyodu bul
X.Tsim = (() => {
  const dt = 1e-6;
  const tau = X.R * X.C;
  let vc = 0;
  let out = VH;
  let t = 0;
  const ups = [];
  while (t < 0.2 && ups.length < 4) {
    vc += ((out - vc) / tau) * dt;
    t += dt;
    if (out === VH && vc >= X.b * VH) out = VL;
    else if (out === VL && vc <= X.b * VL) {
      out = VH;
      ups.push(t);
    }
  }
  return (ups[3] - ups[1]) / 2;
})();
X.Tsym = 2 * X.R * X.C * Math.log((1 + X.b) / (1 - X.b));
X.R20 = X.R * (1 / X.T) / 20;
X.duty = (X.tHigh / X.T) * 100;
X.T3 = 2 * X.R * X.C * Math.log((1 + 1 / 3) / (1 - 1 / 3));
X.wienF = 1 / (2 * Math.PI * 10e3 * 16e-9);
X.sH = 2 * (10e3 / (120e3 + 10e3)) * 7.5;

const bwFig = plot({
  series: [
    { pts: Array.from({ length: 121 }, (_, i) => { const lu = -1 + i / 60; return [lu, db(magLP(10 ** lu, Math.SQRT1_2))]; }), label: 'Q = 0,707 (Butterworth)' },
    { pts: Array.from({ length: 121 }, (_, i) => { const lu = -1 + i / 60; return [lu, db(magLP(10 ** lu, 0.5))]; }), label: 'Q = 0,5', dash: true },
    { pts: Array.from({ length: 121 }, (_, i) => { const lu = -1 + i / 60; return [lu, db(magLP(10 ** lu, 2))]; }), label: 'Q = 2' },
  ],
  x0: -1, x1: 1, y0: -42, y1: 8, xlabel: 'log₁₀ (f / f₀)', ylabel: 'dB', hlines: [{ y: -3, label: '−3 dB' }],
});

export default {
  level: 18,
  lessons: [
    // ======================================================== 18.1
    {
      id: 'l18-opamp',
      intro: [
        { h: 'İdeal op-amp ve iki altın kural' },
        { p: 'İşlemsel yükselteç (op-amp) iki girişi arasındaki farkı çok büyük bir **açık çevrim kazancıyla** (A ≈ 10⁵, ideal modelde ∞) yükselten bir fark yükseltecidir: v_ç = A·(V+ − V−). Bu kadar büyük kazanç tek başına işe yaramaz; mikrovoltluk fark bile çıkışı beslemeye dayar. Op-amp’i kullanışlı yapan **negatif geri beslemedir**: çıkışın bir kısmı − girişe geri verilir ve devre kendi kendini dengeler.' },
        { list: [
          '**Kural 1:** İdeal op-amp’in girişlerine akım girmez (giriş direnci sonsuz).',
          '**Kural 2:** Negatif geri besleme varken ve çıkış doymamışken V+ = V− olur (**sanal kısa devre**). + giriş topraktaysa − giriş **sanal topraktır**.',
          'Kural 2 bir **sonuçtur**, koşulsuz bir yasa değildir: pozitif geri beslemede ya da çıkış besleme sınırına dayandığında geçersizdir.',
        ] },
        { h: 'Evirici ve evirmeyen yükselteç' },
        { formula: 'Evirici: v_ç = −(R_f / R_g)·v_g      Evirmeyen: v_ç = (1 + R_f / R_g)·v_g', where: 'R_g: girişten − girişe direnç, R_f: çıkıştan − girişe geri besleme direnci. Evirici yükseltecin giriş direnci R_g’dir; evirmeyen yükselteçte giriş doğrudan + uca girdiği için giriş direnci çok büyüktür. R_f = 0, R_g = ∞ ise evirmeyen yükselteç **gerilim izleyiciye** (kazanç 1, tampon) dönüşür.' },
        { p: 'Türetme fikri her ikisinde de aynıdır: − düğümünde KCL yazılır, girişlere akım girmediği için R_g’den gelen akım tümüyle R_f’den geçer. Evirici için (v_g − 0)/R_g = (0 − v_ç)/R_f; evirmeyen için V− = v_g ve v_g/R_g = (v_ç − v_g)/R_f.' },
        { h: 'Sonlu kazanç ve doyma' },
        { formula: 'A_cl = A / (1 + A·β) ≈ 1/β      (A·β ≫ 1)', where: 'β: çıkışın − girişe geri dönen kesri (evirmeyen için β = R_g/(R_g + R_f)), A·β: **döngü kazancı**. A ne kadar büyükse kapalı çevrim kazancı direnç oranına o kadar sıkı bağlanır; A’daki büyük değişimler A_cl’de (1 + Aβ) kat küçülerek görünür.' },
        { table: { head: ['Özellik', 'İdeal', 'Tipik LM358'], rows: [['Açık çevrim kazancı', '∞', '~10⁵ (100 dB)'], ['Giriş akımı', '0', 'onlarca nA'], ['Çıkış salınımı (±9 V)', '±9 V', 'yaklaşık +7,5 V … −8,98 V'], ['Kazanç-bant genişliği', '∞', '~0,7–1 MHz']] } },
        { box: 'mistake', text: 'Çıkışın besleme sınırlarını aşabileceğini sanmak. Kazanç −10 iken 2 V giriş −20 V istemez; çıkış negatif sınırda (≈ −9 V) **doyar** ve o andan sonra V+ = V− kuralı geçersizdir. Hesabı bitirince çıkışın sınırlar içinde kalıp kalmadığını daima denetle.' },
      ],
      questions: [
        {
          kind: 'kavram', diff: 1,
          q: 'İdeal op-amp için negatif geri beslemede kullanılan iki “altın kuralı” yaz. İkinci kural hangi koşullarda geçersizdir? Açıkla.',
          solution: [
            'Kural 1: Girişlere akım girmez (giriş direnci sonsuz). Bu, op-amp’in iç yapısından gelir ve her zaman (yaklaşık olarak) geçerlidir.',
            'Kural 2: V+ = V− (sanal kısa devre). Bu bir **sonuçtur**: kazanç çok büyük olduğundan, çıkış V+ − V− farkını neredeyse sıfıra indirecek değeri alır.',
            'Geçersiz olduğu durumlar: (a) geri besleme yoksa (karşılaştırıcı) ya da pozitifse (Schmitt), (b) gereken çıkış besleme sınırlarını aşıyorsa (doyma), (c) sinyal op-amp’in hız sınırlarını aşıyorsa.',
            'Değerlendirme: iki kuralın doğru ifadesi + “negatif geri besleme ve doymamış çıkış” koşulu + en az bir geçersizlik örneği.',
          ],
          answer: 'Girişlere akım girmez; V+ = V−. İkincisi yalnız negatif geri besleme varken ve çıkış doymamışken geçerlidir.',
        },
        {
          kind: 'hesap', diff: 1,
          q: 'Evirici yükselteçte R_g = 10 kΩ, R_f = 47 kΩ ve v_g = 0,5 V DC. Çıkış gerilimini işaretiyle bul.',
          given: ['R_g = 10 kΩ', 'R_f = 47 kΩ', 'v_g = 0,5 V', 'Besleme ±9 V'],
          hint: 'Kazanç −R_f/R_g; sonra çıkışın sınırlar içinde olduğunu denetle.',
          solution: [
            'Kazanç: A_v = −R_f/R_g = −47/10 = −4,7.',
            `v_ç = −4,7 × 0,5 = ${fmt(O.inv)} V.`,
            `Denetim: ${fmt(O.inv)} V, −8,98 V sınırının içinde; doyma yok, sanal kısa devre geçerli.`,
          ],
          answer: `v_ç = ${fmt(O.inv)} V`,
          verify: [[O.inv, -2.35, 0.001]],
        },
        {
          kind: 'hesap', diff: 1,
          q: 'Evirmeyen yükselteçte R_g = 10 kΩ, R_f = 100 kΩ, giriş 0,3 V. Kazancı ve çıkışı bul.',
          given: ['R_g = 10 kΩ', 'R_f = 100 kΩ', 'v_g = 0,3 V'],
          solution: [
            'Evirmeyen kazanç: A_v = 1 + R_f/R_g = 1 + 100/10 = 11.',
            `v_ç = 11 × 0,3 = ${fmt(O.non)} V (giriş ile aynı fazda).`,
            'Not: evirmeyen yükseltecin kazancı hiçbir zaman 1’in altına inemez.',
          ],
          answer: `A_v = 11, v_ç = ${fmt(O.non)} V`,
          verify: [[O.non, 0.3 + 0.3 * 10, 0.001]],
        },
        {
          kind: 'hesap', diff: 2,
          q: 'Evirici yükselteçte R_g = 10 kΩ, R_f = 100 kΩ, besleme ±9 V (çıkış alt sınırı ≈ −8,98 V). Girişe 2 V uygulanıyor. Çıkış ne olur ve bu durumda − girişin gerilimi kaç volttur?',
          given: ['R_g = 10 kΩ, R_f = 100 kΩ', 'v_g = 2 V', 'V_sat− ≈ −8,98 V'],
          hint: 'İdeal sonucu sınırla karşılaştır. Doymada V− = V+ değildir; V−’yi R_g–R_f bölücüsünden süperpozisyonla bul.',
          solution: [
            `İdeal: v_ç = −10 × 2 = ${fmt(O.satIdeal, 0)} V. Bu, −8,98 V sınırının dışında: çıkış **doyar**, v_ç ≈ −8,98 V.`,
            'Doymada geri besleme döngüsü kırılmıştır; V− artık sıfır değildir. R_g ve R_f, v_g ile v_ç arasında bir bölücüdür (girişe akım girmez).',
            `V− = (v_g·R_f + v_ç·R_g)/(R_g + R_f) = (2·100k + (−8,98)·10k)/110k ≈ ${fmt(O.vminus, 3)} V.`,
            'Yorum: − giriş + girişten (0 V) yaklaşık 1 V yüksektir; sanal toprak bozulmuştur. Doymayı tanımanın en kolay yolu budur.',
          ],
          answer: `v_ç ≈ −8,98 V (doyma), V− ≈ ${fmt(O.vminus, 2)} V`,
          verify: [[O.vminus, 1.0018, 0.002]],
        },
        {
          kind: 'hesap', diff: 2,
          q: 'Kazancı 1 + R_f/R_g = 11 olacak biçimde kurulmuş evirmeyen yükselteçte op-amp’in açık çevrim kazancı A = 10⁴ ise gerçek kapalı çevrim kazancı ve ideal değerden bağıl hata ne olur?',
          given: ['1/β = 11', 'A = 10⁴'],
          solution: [
            'β = 1/11. A_cl = A/(1 + Aβ).',
            `Aβ = 10⁴/11 ≈ ${fmt(1e4 / 11, 1)}.`,
            `A_cl = 10⁴/(1 + ${fmt(1e4 / 11, 1)}) ≈ ${fmt(O.acl, 3)}.`,
            `Bağıl hata ≈ 1/(1 + Aβ) ≈ %${fmt(O.aclErr, 3)}: döngü kazancı büyük olduğundan direnç oranı kazancı belirler.`,
          ],
          answer: `A_cl ≈ ${fmt(O.acl, 3)} (hata ≈ %${fmt(O.aclErr, 2)})`,
          verify: [[O.acl, 11 * (1 - 11 / (1e4 + 11)), 0.0001]],
        },
        {
          kind: 'hesap', diff: 2,
          q: 'Evirici yükselteçte çıkış −2,35 V. Op-amp’in açık çevrim kazancı A = 10⁵ ise V+ ile V− arasındaki fark kaç mikrovolttur? Bu sonuç “sanal kısa devre” varsayımı için ne anlatır?',
          given: ['v_ç = −2,35 V', 'A = 10⁵', 'V+ = 0'],
          solution: [
            'v_ç = A·(V+ − V−) → V+ − V− = v_ç/A.',
            `|V+ − V−| = 2,35/10⁵ = ${fmt(O.vd * 1e6, 1)} µV.`,
            'V+ = 0 olduğundan V− ≈ +23,5 µV: devredeki volt mertebesindeki gerilimler yanında ihmal edilebilir. Sanal kısa devre, “fark sıfır” değil “fark ihmal edilebilecek kadar küçük” demektir.',
          ],
          answer: `≈ ${fmt(O.vd * 1e6, 1)} µV`,
          verify: [[O.vd * 1e6, 23.5, 0.001]],
        },
        {
          kind: 'hesap', diff: 2,
          q: 'Evirici yükselteç (R_g = 10 kΩ, R_f = 47 kΩ) iç direnci R_s = 1 kΩ olan bir kaynakla sürülüyor. Gerçek kazanç ne olur? Evirici yükseltecin giriş direnci kaç ohm’dur?',
          given: ['R_s = 1 kΩ', 'R_g = 10 kΩ', 'R_f = 47 kΩ'],
          solution: [
            '− giriş sanal toprak olduğundan kaynak, R_s + R_g toplam direncini görür: evirici yükseltecin giriş direnci R_g = 10 kΩ’dur.',
            'Kaynağın iç direnci R_g ile seri girer: A_v = −R_f/(R_s + R_g).',
            `A_v = −47/(1 + 10) ≈ ${fmt(O.srcGain, 3)} (ideal −4,7’ye göre %${fmt((1 - O.srcGain / -4.7) * 100, 1)} düşük).`,
            'Ders: kaynak direnci yüksekse evirici yerine evirmeyen yükselteç (ya da önce tampon) kullanılır.',
          ],
          answer: `R_giriş = 10 kΩ; A_v ≈ ${fmt(O.srcGain, 2)}`,
          verify: [[O.srcGain, -4.2727, 0.001]],
        },
        {
          kind: 'devre', diff: 2,
          q: 'İç direnci 100 kΩ olan 1 V’luk bir algılayıcı doğrudan 10 kΩ’luk bir yüke bağlanıyor. Yükteki gerilim ne olur? Araya bir gerilim izleyici (tampon) konursa ne olur?',
          given: ['V_s = 1 V, R_s = 100 kΩ', 'R_yük = 10 kΩ'],
          solution: [
            `Doğrudan: V_yük = 1 · 10k/(100k + 10k) ≈ ${fmt(O.direct, 3)} V; sinyalin yaklaşık %91’i kaynağın iç direncinde kaybolur.`,
            'Tampon ile: op-amp’in + girişi akım çekmez, R_s’de gerilim düşmez; + giriş 1 V görür.',
            'Gerilim izleyicinin çıkışı V− = V+ = 1 V’u, düşük çıkış direnciyle yüke sürer: V_yük ≈ 1 V.',
            'Yorum: tamponun kazancı 1’dir ama empedans dönüştürür (yüksek giriş, düşük çıkış direnci).',
          ],
          answer: `Doğrudan ≈ ${fmt(O.direct, 3)} V; tamponla ≈ 1 V`,
          verify: [[O.direct, 1 / 11, 0.001]],
        },
        {
          kind: 'turetme', diff: 2,
          q: 'Evirmeyen yükseltecin kapalı çevrim kazancını önce ideal kurallarla, sonra op-amp’i v_ç = A·(V+ − V−) ile modelleyerek türet. A → ∞ limitinde iki sonucun aynı olduğunu göster.',
          solution: [
            'İdeal: V− = V+ = v_g. − düğümünde KCL (girişe akım yok): v_g/R_g = (v_ç − v_g)/R_f → v_ç = v_g(1 + R_f/R_g).',
            'Sonlu A: V− = β·v_ç, β = R_g/(R_g + R_f) (bölücü; girişe akım girmez).',
            'v_ç = A(v_g − βv_ç) → v_ç(1 + Aβ) = A·v_g → A_cl = A/(1 + Aβ).',
            'A → ∞: A_cl = 1/(β + 1/A) → 1/β = (R_g + R_f)/R_g = 1 + R_f/R_g. İki sonuç örtüşür.',
            'Ek yorum: dA_cl/A_cl = (1/(1 + Aβ))·dA/A — kazançtaki değişim döngü kazancı kadar bastırılır.',
          ],
          answer: 'A_cl = A/(1 + Aβ) → 1/β = 1 + R_f/R_g',
        },
        {
          kind: 'hesap', diff: 3,
          q: 'Kazancı 1/β = 100 olan bir yükselteçte op-amp’in açık çevrim kazancı sıcaklıkla 10⁵’ten 5·10⁴’e (yarıya) düşüyor. Kapalı çevrim kazancı yüzde kaç değişir?',
          given: ['1/β = 100', 'A₁ = 10⁵, A₂ = 5·10⁴'],
          solution: [
            `A_cl1 = 10⁵/(1 + 1000) ≈ ${fmt(O.a1, 3)}.`,
            `A_cl2 = 5·10⁴/(1 + 500) ≈ ${fmt(O.a2, 3)}.`,
            `Bağıl değişim ≈ %${fmt(O.dA, 3)}.`,
            'Duyarlılık formülüyle denetim: (ΔA/A)/(1 + Aβ) ≈ %50/1000 ≈ %0,05 mertebesi (büyük değişimde tam formül biraz farklı verir). A’daki %50 değişim kazanca binde bir mertebesinde yansıdı.',
          ],
          answer: `≈ %${fmt(O.dA, 2)} azalır`,
          verify: [[O.dA, 0.0999, 0.01]],
        },
        {
          kind: 'tasarim', diff: 3,
          q: 'Kazancı −20 olan, giriş direnci en az 20 kΩ olan ve yalnızca E24 serisinden dirençler kullanan bir evirici yükselteç tasarla. ±9 V beslemede doğrusal çalışabilecek en büyük giriş tepe değerini de belirt. Seçimlerini gerekçelendir.',
          given: ['A_v = −20', 'R_giriş ≥ 20 kΩ', 'E24: 10, 11, 12, 13, 15, 16, 18, 20, 22, 24, 27, 30, 33, 36, 39, 43, 47 …', 'Çıkış sınırları ≈ +7,5 V / −8,98 V'],
          solution: [
            'Giriş direnci R_g’dir: R_g = 20 kΩ (E24’te var) seçilir; koşul tam sağlanır.',
            'R_f = 20 × 20 kΩ = 400 kΩ gerekir. E24’te yoktur: 390 kΩ + 10 kΩ seri bağlanır (ikisi de E24).',
            `Kazanç = −(390k + 10k)/20k = ${fmt(O.tGain, 0)} (tam).`,
            'Doğrusal bölge: çıkış +7,5 V ile −8,98 V arasında kalmalı. Evirici olduğu için pozitif girişte çıkış negatif: |v_g| ≤ 8,98/20 ≈ 0,449 V; negatif girişte çıkış pozitif: |v_g| ≤ 7,5/20 = 0,375 V. Simetrik sinüs için tepe ≤ 0,375 V.',
            'Alternatif kabul edilebilir cevaplar: R_g = 22 kΩ, R_f = 430 kΩ (−19,5; %2,3 hata) vb. Değerlendirmede beklenen: R_g’nin giriş direnci olduğunu bilmek, oran hesabı, E24 seçimi, doyma sınırı denetimi.',
          ],
          answer: 'R_g = 20 kΩ, R_f = 390 kΩ + 10 kΩ; giriş tepe ≤ 0,375 V',
          verify: [[O.tGain, -20, 0.0001]],
        },
        {
          kind: 'yorum', diff: 3,
          q: 'Laboratuvarda kazancı 11 olarak tasarlanmış evirmeyen yükseltece (±9 V, LM358) 1 V DC uygulayan bir öğrenci, çıkışta 11 V yerine 7,5 V ölçüyor ve “dirençler yanlış” diyor. Bu ölçümü yorumla; hangi ek ölçümle iddiasını sınayabilir?',
          solution: [
            'Beklenen 11 V, ±9 V beslemeyle üretilemez: çıkış pozitif sınırda (LM358 için yaklaşık V_CC − 1,5 V ≈ 7,5 V) doymuştur. 7,5 V’un bu sınıra tam denk gelmesi doymanın imzasıdır.',
            'Doymada geri besleme döngüsü çalışmaz: V− ≠ V+ olur. − girişte V− = 7,5·10/110 ≈ 0,68 V ölçülürse (1 V yerine) doyma doğrulanır.',
            'Sınama: girişi 0,5 V’a indirmek. Çıkış 5,5 V çıkarsa dirençler doğrudur.',
            'Örnek tam cevap: “Çıkış, beslemeden 1,5 V aşağıdaki doyma sınırına dayanmış; dirençler değil giriş fazla büyük. Girişi 0,6 V’un altına indirip ölçümü tekrar et; ya da beslemeyi yükselt.”',
          ],
          answer: 'Dirençler değil, doyma: çıkış ≈ V_CC − 1,5 V’ta sınırlandı; daha küçük girişle kazanç 11 doğrulanır.',
        },
      ],
    },

    // ======================================================== 18.2
    {
      id: 'l18-toplayici',
      intro: [
        { h: 'Evirici toplayıcı' },
        { p: 'Evirici yükseltecin − girişi sanal toprak olduğundan, bu düğüme birden çok giriş direnci bağlanabilir. Her girişin akımı yalnız kendi gerilimine ve direncine bağlıdır (vᵢ/Rᵢ); akımlar düğümde toplanır ve tümü R_f’den geçer. Girişler **birbirini etkilemez**: sanal toprak onları yalıtır.' },
        { formula: 'v_ç = −R_f · (v₁/R₁ + v₂/R₂ + … + vₙ/Rₙ)', where: 'Her giriş kendi ağırlığı R_f/Rᵢ ile toplanır. Bütün Rᵢ = R ise v_ç = −(R_f/R)·Σvᵢ; R_f = R/n ise eksi işaretli **ortalama** alınır. İkili ağırlıklı dirençlerle (R, 2R, 4R …) toplayıcı basit bir **DAC** olur.' },
        { table: { head: ['Kod (b₂b₁b₀)', 'v_ç (1 V seviye, R_f = R)'], rows: Array.from({ length: 8 }, (_, n) => [n.toString(2).padStart(3, '0'), `${fmt(-((n >> 2) & 1) - ((n >> 1) & 1) / 2 - (n & 1) / 4)} V`]) } },
        { h: 'Fark yükselteci' },
        { formula: 'v_ç = (R₂/R₁)·(v_b − v_a)      koşul: R₄/R₃ = R₂/R₁', where: 'v_a, R₁ üzerinden − girişe; v_b, R₃–R₄ bölücüsü üzerinden + girişe girer; R₂ geri besleme direncidir. Süperpozisyonla: v_ç = v_b·[R₄/(R₃ + R₄)]·(1 + R₂/R₁) − v_a·(R₂/R₁).' },
        { p: 'İki girişe ortak eklenen gerilim (ortak mod, v_cm) ideal olarak çıkışa geçmez. Bunu sayısallaştıran ölçüt **ortak mod bastırma oranı**dır: CMRR = A_d/A_cm, dB olarak 20·log(A_d/A_cm). Dirençlerdeki küçük uyumsuzluk A_cm’yi sıfırdan farklı yapar ve CMRR’yi hızla düşürür.' },
        { box: 'mistake', text: 'Fark yükseltecinin giriş dirençlerini sonsuz sanmak. v_a girişi R₁’i, v_b girişi R₃ + R₄’ü görür; kaynak dirençleri bunlarla seri girer ve hem kazancı hem direnç eşleşmesini (dolayısıyla CMRR’yi) bozar. Yüksek empedanslı algılayıcılar için girişleri tamponlanmış **enstrümantasyon yükselteci** kullanılır.' },
        { box: 'tip', text: 'Toplayıcı çıkışı da besleme sınırlarıyla sınırlıdır: girişlerin ağırlıklı toplamı büyükse çıkış doyar. Ağırlıklı toplamı hesaplayınca sınırı da denetle.' },
      ],
      questions: [
        {
          kind: 'kavram', diff: 1,
          q: 'Evirici toplayıcıda bir girişin gerilimini değiştirmek, diğer girişlerin dirençlerinden geçen akımları neden etkilemez? Açıkla.',
          solution: [
            'Girişlerin dirençleri, − girişte birleşir. Negatif geri besleme bu düğümü sanal toprakta (0 V) tutar.',
            'Her direncin akımı iᵢ = (vᵢ − 0)/Rᵢ: yalnız kendi gerilimine bağlıdır; düğüm gerilimi değişmediği için diğer girişler bu akımı göremez.',
            'Akımların toplamı R_f’den geçer, çıkış toplamla orantılı olur. Pasif bir direnç toplayıcıda (op-amp’siz) ise düğüm gerilimi girişlere göre değişir ve girişler birbirini yükler.',
          ],
          answer: 'Toplama düğümü sanal topraktır; her giriş akımı vᵢ/Rᵢ’dir ve diğerlerinden bağımsızdır.',
        },
        {
          kind: 'hesap', diff: 1,
          q: 'Evirici toplayıcıda v₁ = 1 V (R₁ = 10 kΩ), v₂ = 0,5 V (R₂ = 20 kΩ), R_f = 10 kΩ. Çıkış kaç volttur?',
          given: ['v₁ = 1 V, R₁ = 10 kΩ', 'v₂ = 0,5 V, R₂ = 20 kΩ', 'R_f = 10 kΩ'],
          solution: [
            'i₁ = 1/10k = 0,1 mA, i₂ = 0,5/20k = 0,025 mA.',
            'Toplam 0,125 mA, R_f’den geçer: v_ç = −10k × 0,125 mA.',
            `v_ç = ${fmt(S.out1)} V.`,
          ],
          answer: `v_ç = ${fmt(S.out1)} V`,
          verify: [[S.out1, -(1 + 0.25), 0.001]],
        },
        {
          kind: 'hesap', diff: 1,
          q: 'R_f = 20 kΩ olan toplayıcının üç girişi: 2 V / 10 kΩ, −1 V / 20 kΩ ve 0,5 V / 5 kΩ. Çıkış gerilimi?',
          given: ['R_f = 20 kΩ', 'v₁ = 2 V, 10 kΩ', 'v₂ = −1 V, 20 kΩ', 'v₃ = 0,5 V, 5 kΩ'],
          solution: [
            'Ağırlıklar R_f/Rᵢ: 2, 1 ve 4.',
            'v_ç = −(2·2 + 1·(−1) + 4·0,5) = −(4 − 1 + 2).',
            `v_ç = ${fmt(S.out2)} V (sınırların içinde).`,
          ],
          answer: `v_ç = ${fmt(S.out2)} V`,
          verify: [[S.out2, -5, 0.001]],
        },
        {
          kind: 'hesap', diff: 2,
          q: 'Fark yükseltecinde R₁ = R₃ = 10 kΩ, R₂ = R₄ = 47 kΩ. v_a = 1,2 V, v_b = 1,5 V. Çıkış nedir?',
          given: ['R₂/R₁ = R₄/R₃ = 4,7', 'v_a = 1,2 V, v_b = 1,5 V'],
          solution: [
            'Eşleşme koşulu sağlandığından v_ç = (R₂/R₁)(v_b − v_a).',
            'v_b − v_a = 0,3 V.',
            `v_ç = 4,7 × 0,3 = ${fmt(S.diff, 2)} V.`,
          ],
          answer: `v_ç = ${fmt(S.diff, 2)} V`,
          verify: [[S.diff, 1.41, 0.001]],
        },
        {
          kind: 'hesap', diff: 2,
          q: 'Üç bitlik ikili ağırlıklı DAC: R_f = 10 kΩ, b₂ → 10 kΩ, b₁ → 20 kΩ, b₀ → 40 kΩ; bir bit 1 iken o girişe 1 V, 0 iken 0 V uygulanıyor. Kod 110 için çıkış ve bir LSB’nin karşılığı nedir?',
          given: ['R_f = 10 kΩ', 'Dirençler 10k / 20k / 40k', 'Seviye 1 V'],
          solution: [
            'Ağırlıklar R_f/Rᵢ: 1, 1/2, 1/4.',
            `Kod 110: v_ç = −(1·1 + ½·1 + ¼·0) = ${fmt(S.dac)} V.`,
            'LSB (b₀) ağırlığı 1/4: bir adım 0,25 V. Tam ölçek (111) −1,75 V.',
          ],
          answer: `${fmt(S.dac)} V; LSB = 0,25 V`,
          verify: [[S.dac, -10e3 * (1 / 10e3 + 1 / 20e3), 0.001]],
        },
        {
          kind: 'hesap', diff: 2,
          q: 'Her girişi 30 kΩ, R_f = 10 kΩ olan üç girişli toplayıcının girişleri 1 V, 2 V ve 3 V. Çıkışı bul; çıkışı +ortalama yapmak için ne eklenmelidir?',
          given: ['R₁ = R₂ = R₃ = 30 kΩ', 'R_f = 10 kΩ', 'v = 1, 2, 3 V'],
          solution: [
            'Ağırlık R_f/R = 1/3: v_ç = −(v₁ + v₂ + v₃)/3.',
            `v_ç = −6/3 = ${fmt(S.avg)} V.`,
            'İşareti düzeltmek için kazancı −1 olan ikinci bir evirici (eşit dirençler) eklenir: +2 V = ortalama.',
          ],
          answer: `${fmt(S.avg)} V; ardına −1 kazançlı evirici`,
          verify: [[S.avg, -(1 + 2 + 3) / 3, 0.001]],
        },
        {
          kind: 'hesap', diff: 3,
          q: 'Fark yükseltecinde R₁ = R₂ = R₃ = 10 kΩ, ancak R₄ toleransla 10,1 kΩ (%1 yüksek). İki girişe aynı 1 V uygulanınca çıkışı, ortak mod kazancını ve CMRR’yi (dB) bul.',
          given: ['R₁ = R₂ = R₃ = 10 kΩ', 'R₄ = 10,1 kΩ', 'v_a = v_b = 1 V'],
          hint: 'Genel formül: v_ç = v_b·R₄/(R₃ + R₄)·(1 + R₂/R₁) − v_a·R₂/R₁. Fark kazancı için v_b = +0,5 V, v_a = −0,5 V al.',
          solution: [
            `Ortak mod (1 V): v_ç = 1·(10,1/20,1)·2 − 1 ≈ ${fmt(S.acm * 1000, 2)} mV → A_cm ≈ ${fmt(S.acm, 5)}.`,
            `Fark kazancı (v_b − v_a = 1 V): A_d ≈ ${fmt(S.ad, 4)}.`,
            `CMRR = 20·log(A_d/A_cm) ≈ ${fmt(S.cmrr, 1)} dB.`,
            'Yorum: yalnızca %1’lik bir uyumsuzluk CMRR’yi ~46 dB’e düşürür. Hassas uygulamalarda %0,1 veya lazerle ayarlanmış direnç ağları kullanılır.',
          ],
          answer: `A_cm ≈ ${fmt(S.acm, 4)}, CMRR ≈ ${fmt(S.cmrr, 1)} dB`,
          verify: [[S.acm, 0.1 / 20.1, 0.001], [S.cmrr, 46.09, 0.001]],
        },
        {
          kind: 'hesap', diff: 2,
          q: 'Her iki girişi 10 kΩ, R_f = 10 kΩ olan toplayıcıya (±9 V, alt sınır ≈ −8,98 V) 5 V ve 6 V uygulanıyor. İdeal hesap ne verir, çıkış gerçekte ne olur?',
          given: ['R₁ = R₂ = R_f = 10 kΩ', 'v₁ = 5 V, v₂ = 6 V'],
          solution: [
            `İdeal: v_ç = −(5 + 6) = ${fmt(S.sumSat, 0)} V.`,
            'Bu değer −8,98 V’luk sınırın altında: çıkış doyar, v_ç ≈ −8,98 V.',
            'Doymada toplama düğümü artık sanal toprak değildir; çıkış toplamla orantılı değildir.',
          ],
          answer: 'İdeal −11 V; gerçekte ≈ −8,98 V’ta doyar',
          verify: [[S.sumSat, -11, 0.001]],
        },
        {
          kind: 'turetme', diff: 2,
          q: 'Dört dirençli fark yükseltecinin çıkışını süperpozisyonla türet ve çıkışın yalnızca v_b − v_a farkına bağlı olması için gereken direnç koşulunu göster.',
          solution: [
            'Yalnız v_a (v_b = 0): + giriş toprakta, devre eviricidir: v_ç1 = −(R₂/R₁)·v_a.',
            'Yalnız v_b (v_a = 0): + girişte V+ = v_b·R₄/(R₃ + R₄); devre bu gerilim için evirmeyendir: v_ç2 = V+·(1 + R₂/R₁).',
            'Toplam: v_ç = v_b·[R₄/(R₃ + R₄)]·[(R₁ + R₂)/R₁] − v_a·R₂/R₁.',
            'v_ç = K(v_b − v_a) olması için v_b katsayısı R₂/R₁’e eşit olmalı: R₄(R₁ + R₂)/[R₁(R₃ + R₄)] = R₂/R₁ → R₄R₁ + R₄R₂ = R₂R₃ + R₂R₄ → **R₄/R₃ = R₂/R₁**.',
            'Bu koşulda v_ç = (R₂/R₁)(v_b − v_a); ortak mod sadeleşir.',
          ],
          answer: 'v_ç = (R₂/R₁)(v_b − v_a), koşul R₄/R₃ = R₂/R₁',
        },
        {
          kind: 'tasarim', diff: 3,
          q: 'Çıkışı **v_ç = +(2v₁ + 0,5v₂)** olan bir devre tasarla. Tek op-amp’li evirici toplayıcı neden yetmez? Direnç değerlerini ver ve gerekçelendir.',
          solution: [
            'Evirici toplayıcı eksi işaret üretir; işareti düzeltmek için ikinci bir evirici (kazanç −1) gerekir. (Alternatif: evirmeyen toplayıcı; ama orada ağırlıklar birbirine bağlıdır, ayarı zordur.)',
            '1. kat: R_f = 20 kΩ seçilirse R₁ = R_f/2 = 10 kΩ, R₂ = R_f/0,5 = 40 kΩ (iki 20 kΩ seri, ya da 39 kΩ + 1 kΩ). Çıkış: −(2v₁ + 0,5v₂).',
            '2. kat: eşit 10 kΩ’lık R_g ve R_f ile evirici: v_ç = +(2v₁ + 0,5v₂).',
            'Doyma denetimi: ±9 V beslemede |2v₁ + 0,5v₂| yaklaşık 7,5 V’un altında kalmalı.',
            'Değerlendirme: işaret sorununu fark etmek, ağırlık = R_f/Rᵢ, uygun değerler, iki kat ve sınır denetimi.',
          ],
          answer: 'Toplayıcı (R_f = 20k, R₁ = 10k, R₂ = 40k) + birim evirici (10k/10k)',
          verify: [[20e3 / 10e3, 2, 0.001], [20e3 / 40e3, 0.5, 0.001]],
        },
        {
          kind: 'yorum', diff: 3,
          q: 'İç direnci yaklaşık 5 kΩ olan bir köprü algılayıcısının iki çıkışı, dirençleri 10 kΩ olan dört dirençli fark yükseltecine doğrudan bağlanıyor. Ölçümde kazanç beklenenden düşük ve ortak mod gerilimi çıkışta görülüyor. Bunu yorumla ve çözüm öner.',
          solution: [
            'Kaynak direnci R₁ ile (v_a tarafı) ve R₃ ile (v_b tarafı) seri girer. Etkin R₁ = 15 kΩ olur → kazanç R₂/R₁ = 10/15 ≈ 0,67’ye düşer.',
            'İki taraf farklı direnç görür (v_a: R₁ + R_s, v_b: R₃ + R₄ bölücüsünde R₃ + R_s); R₄/R₃ = R₂/R₁ koşulu bozulur → ortak mod çıkışa sızar (CMRR düşer).',
            'Çözüm: her girişe bir tampon (gerilim izleyici) koymak ya da üç op-amp’lı enstrümantasyon yükselteci kullanmak; alternatif olarak fark yükseltecinin dirençlerini kaynak direncinden yüzlerce kat büyük seçmek (gürültü artar).',
            'Örnek tam cevap: “Kaynağın 5 kΩ’u dirençlerle seri girdi, oranlar bozuldu; girişleri tamponla, ya da INA kullan.”',
          ],
          answer: 'Kaynak direnci giriş dirençlerine eklenip kazancı ve eşleşmeyi bozuyor; girişleri tamponla (enstrümantasyon yükselteci).',
        },
        {
          kind: 'kavram', diff: 2,
          q: 'İkili ağırlıklı dirençli (R, 2R, 4R …) toplayıcı DAC bit sayısı arttıkça neden pratik olmaktan çıkar? Karşılaştırma yaparak açıkla.',
          solution: [
            'n bitte en büyük direnç en küçüğün 2ⁿ⁻¹ katıdır: 12 bitte 2048 kat (ör. 10 kΩ ile 20,48 MΩ). Bu geniş aralıkta eşit bağıl hassasiyette direnç üretmek zordur.',
            'MSB direncinin hatası LSB ağırlığından büyük olmamalı: 12 bitte MSB direnci yaklaşık %0,02’den iyi olmalıdır.',
            'Büyük dirençler gürültü ve kaçak akımlara duyarlıdır; anahtar dirençleri de ağırlıkları bozar.',
            'Karşılaştırma: **R–2R merdiveni** yalnızca iki direnç değeri kullanır; eşleştirmesi kolaydır, bu yüzden pratik DAC’larda tercih edilir.',
          ],
          answer: 'Direnç aralığı 2ⁿ⁻¹ kat büyür, gereken hassasiyet sağlanamaz; R–2R merdiveni yalnız iki değerle aynı işi yapar.',
        },
      ],
    },

    // ======================================================== 18.3
    {
      id: 'l18-integrator',
      intro: [
        { h: 'Op-amp integratörü' },
        { p: 'Evirici yükseltecin geri besleme direnci yerine kondansatör konursa devre **integratör** olur. − giriş sanal toprak olduğundan R’den geçen akım i = v_g/R’dir; bu akım kondansatörü doldurur ve çıkış, kondansatör geriliminin eksisidir.' },
        { formula: 'v_ç(t) = −(1/RC)·∫ v_g dt      H(s) = −1/(sRC)      |H(jω)| = 1/(ωRC)', where: 'RC: zaman sabiti (s). Kazanç frekansla ters orantılıdır: dekad başına −20 dB; |H| = 1 olduğu frekans f_u = 1/(2πRC). Sabit giriş çıkışta **rampa** üretir (eğim −v_g/RC).' },
        { p: 'Kare dalga girişte her yarım periyotta sabit gerilim vardır; çıkış doğrusal iner ya da çıkar: **üçgen dalga**. Tepe-tepe değer:' },
        { formula: 'Δv_ç = V_g·(T/2)/(RC)', where: 'V_g: kare dalganın tepe değeri (±V_g), T: periyot. Örnek: ±1 V, 100 Hz, RC = 1 ms → Δv = 1·5 ms/1 ms = 5 V.' },
        { h: 'Pratik integratör: paralel R_p' },
        { p: 'İdeal integratörün DC kazancı sonsuzdur: girişteki 1 mV’luk ofset bile zamanla tümlenir ve çıkış doyar. Kondansatöre paralel büyük bir R_p konursa DC kazancı −R_p/R ile sınırlanır; devre f_p = 1/(2πR_pC) frekansının üstünde integratör gibi, altında evirici yükselteç gibi davranır. Çalışma frekansı f_p’nin en az 10 katı olmalıdır.' },
        { h: 'Türev alıcı' },
        { formula: 'v_ç = −RC·dv_g/dt      H(s) = −sRC', where: 'Kondansatör girişe, direnç geri beslemeye konur. Kazanç frekansla artar: yüksek frekanslı **gürültüyü büyütür** ve devre çınlamaya yatkındır. Pratikte C’ye seri küçük bir direnç eklenerek yüksek frekans kazancı sınırlanır.' },
        { box: 'mistake', text: 'Çıkışın işaretini unutmak: evirici integratörde girişin pozitif yarısında çıkış **aşağı** iner. Ayrıca kare dalganın tepe değeri ile tepe-tepe değerini karıştırma; formülde V_g tepe değerdir.' },
      ],
      questions: [
        {
          kind: 'kavram', diff: 1,
          q: 'Op-amp integratöründe girişin pozitif yarı periyodunda çıkış neden aşağı iner? Kondansatör akımı üzerinden açıkla.',
          solution: [
            '− giriş sanal toprakta. Pozitif girişte R’den − düğüme doğru i = v_g/R akımı akar.',
            'Girişe akım girmediği için bu akım kondansatörden geçer ve onu − düğüm tarafı pozitif olacak şekilde doldurur.',
            'Kondansatörün − düğüm tarafı 0 V’ta sabit olduğundan diğer ucu (çıkış) giderek negatife iner: v_ç = −q/C.',
          ],
          answer: 'Akım kondansatörü sanal toprak tarafı pozitif olacak biçimde doldurur; çıkış ucu negatife gider (evirici integratör).',
        },
        {
          kind: 'hesap', diff: 1,
          q: 'İntegratörde R = 10 kΩ ve C = 0,1 µF. Zaman sabiti RC kaç milisaniyedir; birim kazanç frekansı f_u kaç hertzdir?',
          given: ['R = 10 kΩ', 'C = 0,1 µF'],
          solution: [
            `RC = 10⁴ × 10⁻⁷ = ${fmt(I.RC * 1000, 0)} ms.`,
            `f_u = 1/(2πRC) = 1/(2π · 10⁻³) ≈ ${fmt(I.fu, 1)} Hz.`,
          ],
          answer: `RC = 1 ms, f_u ≈ ${fmt(I.fu, 1)} Hz`,
          verify: [[I.RC, 0.001, 0.001], [I.fu, 159.15, 0.001]],
        },
        {
          kind: 'hesap', diff: 1,
          q: '±1 V, 100 Hz kare dalga, RC = 1 ms olan integratöre uygulanıyor. Çıkıştaki üçgen dalganın tepe-tepe değeri kaç volttur?',
          given: ['V_g = 1 V (tepe)', 'f = 100 Hz', 'RC = 1 ms'],
          solution: [
            'Yarım periyot: T/2 = 1/(2·100) = 5 ms.',
            'Bu sürede eğim V_g/RC = 1 V/1 ms = 1000 V/s.',
            `Δv = 1000 V/s × 5 ms = ${fmt(I.pp, 1)} V.`,
          ],
          answer: `Δv_ç = ${fmt(I.pp, 1)} V tepe-tepe`,
          verify: [[I.pp, 5, 0.001]],
        },
        {
          kind: 'hesap', diff: 2,
          q: 'Aynı düzende (±1 V, 100 Hz, R = 10 kΩ) yalnızca kondansatör 0,2 µF yapılırsa üçgenin tepe-tepe değeri ne olur? Neden?',
          given: ['C = 0,2 µF', 'R = 10 kΩ'],
          solution: [
            'RC = 10 kΩ × 0,2 µF = 2 ms.',
            `Δv = 1 · 5 ms / 2 ms = ${fmt(I.pp2, 1)} V.`,
            'Aynı akım (aynı yük) iki kat kapasitansta yarı gerilim üretir: Δv ∝ 1/C.',
          ],
          answer: `${fmt(I.pp2, 1)} V tepe-tepe`,
          verify: [[I.pp2, I.pp / 2, 0.001]],
        },
        {
          kind: 'hesap', diff: 2,
          q: 'RC = 10 ms olan ideal integratörün girişine t = 0’da 2 V sabit gerilim uygulanıyor (başlangıçta v_ç = 0). Çıkışın eğimi nedir ve çıkış ne kadar sürede −8,98 V sınırına ulaşır?',
          given: ['v_g = 2 V', 'RC = 10 ms', 'V_sat− ≈ −8,98 V'],
          solution: [
            `Eğim = −v_g/RC = −2/0,01 = ${fmt(I.slope, 0)} V/s.`,
            `Doymaya süre: t = 8,98 V / 200 V/s ≈ ${fmt(I.tsat * 1000, 1)} ms.`,
            'Bu andan sonra çıkış sınırda kalır; integratör “dolmuştur”.',
          ],
          answer: `−200 V/s; ≈ ${fmt(I.tsat * 1000, 1)} ms`,
          verify: [[I.slope, -200, 0.001], [I.tsat, 0.0449, 0.001]],
        },
        {
          kind: 'hesap', diff: 2,
          q: 'Pratik integratörde R = 10 kΩ, C = 0,1 µF ve kondansatöre paralel R_p = 1 MΩ. DC kazancını (dB ile) ve integratör davranışının başladığı köşe frekansını bul. 100 Hz’lik bir sinyal için R_p’nin etkisi neden küçüktür?',
          given: ['R = 10 kΩ', 'C = 0,1 µF', 'R_p = 1 MΩ'],
          solution: [
            `DC kazancı: −R_p/R = ${fmt(I.dcGain, 0)} → ${fmt(db(-I.dcGain), 0)} dB.`,
            `Köşe: f_p = 1/(2πR_pC) = 1/(2π · 10⁶ · 10⁻⁷) ≈ ${fmt(I.fp, 2)} Hz.`,
            '100 Hz, f_p’nin yaklaşık 60 katıdır: burada C’nin reaktansı (≈ 15,9 kΩ) R_p’den çok küçüktür, geri besleme empedansını C belirler. Devre neredeyse ideal integratördür.',
          ],
          answer: `DC kazancı −100 (40 dB), f_p ≈ ${fmt(I.fp, 2)} Hz`,
          verify: [[I.fp, 1.5915, 0.001]],
        },
        {
          kind: 'hesap', diff: 3,
          q: 'Girişinde 1 mV’luk DC ofset bulunan integratör (R = 10 kΩ, C = 0,1 µF). (a) R_p yokken çıkış ne kadar sürede −8,98 V’ta doyar? (b) R_p = 1 MΩ varken ofsetin çıkıştaki kalıcı etkisi nedir?',
          given: ['V_ofset = 1 mV', 'RC = 1 ms', 'R_p = 1 MΩ'],
          solution: [
            `(a) Eğim = 1 mV/1 ms = ${fmt(I.offRamp, 0)} V/s. Doymaya süre ≈ 8,98/1 ≈ ${fmt(I.tOff, 2)} s.`,
            `(b) R_p ile DC kazancı −100: kalıcı çıkış = −100 × 1 mV = ${fmt(I.offRp * 1000, 0)} mV.`,
            'Yorum: R_p, ofseti sonsuza kadar tümlemek yerine sınırlı bir DC kaymaya dönüştürür. Bedeli: f_p’nin altındaki frekanslarda devre artık integratör değildir.',
          ],
          answer: `(a) ≈ ${fmt(I.tOff, 1)} s; (b) ≈ ${fmt(I.offRp * 1000, 0)} mV sabit kayma`,
          verify: [[I.tOff, 8.98, 0.001], [I.offRp, -0.1, 0.001]],
        },
        {
          kind: 'hesap', diff: 2,
          q: 'Türev alıcıda giriş kondansatörü C = 10 nF, geri besleme direnci R = 10 kΩ. Girişe 1 V tepe, 1 kHz sinüs uygulanıyor. Çıkışın tepe değerini ve girişe göre fazını bul.',
          given: ['C = 10 nF', 'R = 10 kΩ', 'v_g = 1·sin(2π·1000·t) V'],
          solution: [
            'v_ç = −RC·dv_g/dt = −RC·ω·cos(ωt).',
            `Tepe: ωRC = 2π·1000·10⁴·10⁻⁸ ≈ ${fmt(I.diffAmp, 3)} V.`,
            '−cos(ωt) = sin(ωt − 90°): çıkış girişten 90° geride (türevin +90°’si ve eviricinin 180°’si toplamı: +270° ≡ −90°).',
          ],
          answer: `≈ ${fmt(I.diffAmp, 3)} V tepe, girişten 90° geride (−cos)`,
          verify: [[I.diffAmp, 0.6283, 0.001]],
        },
        {
          kind: 'hesap', diff: 2,
          q: 'RC = 1 ms olan integratöre 1 V tepe, 1 kHz sinüs uygulanıyor. Çıkışın tepe değerini, kazancı dB olarak ve girişe göre fazını bul.',
          given: ['RC = 1 ms', 'v_g = 1·sin(2π·1000·t) V'],
          solution: [
            'v_ç = −(1/RC)∫sin(ωt)dt = (1/(ωRC))·cos(ωt).',
            `Tepe: 1/(ωRC) = 1/(2π·1000·10⁻³) ≈ ${fmt(I.g1k, 3)} V → ${fmt(db(I.g1k), 1)} dB.`,
            'cos(ωt) = sin(ωt + 90°): çıkış girişten 90° **önde** (integralin −90°’si ve eviricinin 180°’si: +90°).',
            `Denetim: f_u ≈ 159 Hz’in bir dekadın biraz altı kadar üstündeyiz; −20 dB/dekad eğimle ≈ −16 dB beklenir.`,
          ],
          answer: `≈ ${fmt(I.g1k, 3)} V tepe (${fmt(db(I.g1k), 1)} dB), 90° önde`,
          verify: [[I.g1k, I.fu / 1000, 0.001]],
        },
        {
          kind: 'turetme', diff: 2,
          q: 'Op-amp integratörünün zaman bölgesi bağıntısını ve transfer fonksiyonunu türet. Sonra kondansatöre paralel R_p eklendiğinde H(s)’nin nasıl değiştiğini göster.',
          solution: [
            '− düğümünde KCL (V− = 0, girişe akım yok): v_g/R + C·d(v_ç − 0)/dt = 0.',
            'dv_ç/dt = −v_g/(RC) → v_ç(t) = −(1/RC)∫v_g dt + v_ç(0).',
            'Laplace’ta: V_ç(s) = −Z_f/Z_g·V_g = −(1/sC)/R·V_g → H(s) = −1/(sRC).',
            'R_p eklenince Z_f = R_p ‖ (1/sC) = R_p/(1 + sR_pC) → H(s) = −(R_p/R)/(1 + sR_pC).',
            'Bu, DC kazancı −R_p/R ve kutbu ω_p = 1/(R_pC) olan birinci derece alçak geçiren cevaptır; ω ≫ ω_p için −1/(sRC)’ye yaklaşır.',
          ],
          answer: 'H(s) = −1/(sRC); R_p ile H(s) = −(R_p/R)/(1 + sR_pC)',
        },
        {
          kind: 'tasarim', diff: 3,
          q: '1 kHz, ±2 V kare dalgadan yaklaşık 4 V tepe-tepe üçgen dalga üreten pratik bir integratör tasarla. C = 10 nF kullan; R’yi E24’ten seç ve R_p’yi belirle. Seçimlerini gerekçelendir.',
          given: ['f = 1 kHz, V_g = 2 V', 'Δv ≈ 4 V', 'C = 10 nF', 'E24 değerleri'],
          solution: [
            `Δv = V_g·(T/2)/(RC) → RC = V_g·(T/2)/Δv = 2·0,5 ms/4 = ${fmt(I.tRC * 1e6, 0)} µs.`,
            `R = RC/C = ${fmt(I.tR / 1000, 0)} kΩ. E24’te en yakın 24 kΩ: Δv = 2·0,5 ms/(24k·10 nF) ≈ ${fmt(I.tPP, 2)} V (hedeften ≈ %${fmt((I.tPP / 4 - 1) * 100, 0)} sapma).`,
            `R_p: köşe frekansı 1 kHz’in çok altında olmalı. R_p = 1 MΩ → f_p = 1/(2π·1 MΩ·10 nF) ≈ ${fmt(I.tFp, 1)} Hz (≈ 60 kat aşağıda). DC kazancı 1 M/24 k ≈ 42 ile ofset kayması sınırlanır.`,
            'Doyma denetimi: üçgen ±2 V civarında, ±9 V beslemede rahat. Op-amp hızı: 1 kHz için LM358 yeterli.',
            'Değerlendirme: formülü RC için çözmek, E24 seçimi ve oluşan hata, R_p’nin f_p ≪ f koşulu ve DC kazanç gerekçesi.',
          ],
          answer: `R = 24 kΩ (Δv ≈ ${fmt(I.tPP, 2)} V), C = 10 nF, R_p ≈ 1 MΩ`,
          verify: [[I.tR, 25e3, 0.001]],
        },
        {
          kind: 'yorum', diff: 3,
          q: 'RC = 1 ms olan türev alıcının girişinde 50 Hz’lik yararlı sinyal ve 100 kHz’de 10 mV’luk gürültü var. Her iki frekanstaki kazancı hesaplayarak çıkıştaki durumu yorumla ve bir çözüm öner.',
          given: ['RC = 1 ms', 'Gürültü: 100 kHz, 10 mV'],
          solution: [
            `50 Hz’de kazanç ωRC ≈ ${fmt(I.sGain, 3)}; 100 kHz’de ≈ ${fmt(I.nGain, 0)}.`,
            `10 mV gürültü çıkışta ≈ ${fmt(I.nGain * 0.01, 1)} V olur (pratikte op-amp doyar ya da bant genişliği sınırlar); yararlı sinyal ise zayıflar. Çıkışta gürültü baskındır.`,
            'Çözüm: C’ye seri bir R₁ eklemek. Kazanç yüksek frekansta R/R₁ ile sınırlanır; köşe 1/(2πR₁C) yararlı sinyalin üstüne konur. Gerekirse R’ye paralel küçük C ile ek süzme.',
            'Değerlendirme: |H| = ωRC’nin frekansla arttığını sayılarla göstermek ve sınırlayıcı direnç çözümünü önermek.',
          ],
          answer: 'Gürültü ~600 kat büyür ve sinyali boğar; C’ye seri direnç ile yüksek frekans kazancını sınırla.',
          verify: [[I.nGain, 628.3, 0.001]],
        },
      ],
    },

    // ======================================================== 18.4
    {
      id: 'l18-sallenkey',
      intro: [
        { h: 'Neden aktif filtre?' },
        { p: 'Bir RC alçak geçiren filtre köşeden sonra dekad başına yalnızca 20 dB söndürür. Daha dik filtre için ikinci derece gerekir; pasif LC filtre düşük frekansta büyük, ağır ve kayıplı bobinler ister. **Aktif filtre** bobin yerine op-amp ve geri besleme kullanır; ayrıca düşük çıkış direnci sayesinde katlar birbirini yüklemeden art arda bağlanabilir.' },
        { h: 'Birim kazançlı Sallen–Key alçak geçiren' },
        { p: 'Girişten R₁ ve R₂ seri olarak gerilim izleyicinin + girişine gider; C₂ + girişten toprağa, C₁ ise R₁–R₂ birleşim noktasından **çıkışa** (pozitif geri besleme) bağlanır.' },
        { formula: 'H(s) = 1 / (s²R₁R₂C₁C₂ + s·C₂(R₁ + R₂) + 1)', where: 'ω₀ = 1/√(R₁R₂C₁C₂), f₀ = ω₀/(2π); Q = √(R₁R₂C₁C₂)/[C₂(R₁ + R₂)]. R₁ = R₂ = R için Q = ½·√(C₁/C₂): Q, kondansatör oranıyla ayarlanır.' },
        { formula: '|H(f)| = 1/√((1 − u²)² + (u/Q)²),  u = f/f₀      Butterworth (Q = 1/√2): |H| = 1/√(1 + u⁴)', where: 'Köşede (u = 1) |H| = Q; Butterworth’ta 0,707 (−3 dB). Köşenin çok üstünde eğim −40 dB/dekad. Faz köşede −90°, yüksek frekansta −180°’ye gider.' },
        { fig: bwFig, caption: 'İkinci derece alçak geçirenin cevabı: Q büyüdükçe köşede tepecik, küçüldükçe yumuşak köşe.' },
        { table: { head: ['Q', 'Tip', 'Özellik'], rows: [['0,5', 'Kritik sönümlü', 'Aşmasız adım cevabı, yumuşak köşe'], ['0,707', 'Butterworth', 'En düz geçirme bandı'], ['> 0,707', 'Chebyshev', 'Daha dik geçiş, bantta dalgalanma']] } },
        { box: 'mistake', text: 'C₁ ile C₂’nin yerini karıştırmak. Geri beslemeye (çıkışa) giden C₁ büyük olmalıdır: C₁ = 20 nF, C₂ = 10 nF ile Q = 0,707; yer değiştirince Q = 0,354 olur ve köşe çok yumuşar.' },
      ],
      questions: [
        {
          kind: 'kavram', diff: 1,
          q: 'Düşük frekanslı (ör. 1 kHz) ikinci derece bir alçak geçiren filtrede aktif (op-amp’li) çözümün pasif LC filtreye üstünlüklerini açıkla.',
          solution: [
            'Bobin gerekmez: 1 kHz’de yüzlerce mH’lik bobinler büyük, ağır, pahalı ve dirençlidir (kayıplı, düşük Q).',
            'Op-amp çıkışı düşük dirençlidir: filtre yükten etkilenmez, katlar art arda bağlanabilir.',
            'İstenirse kazanç da sağlanabilir; Q ve köşe frekansı direnç/kondansatörle kolayca ayarlanır.',
            'Bedeli: besleme gerekir, op-amp’in bant genişliği yüksek frekansı sınırlar, gürültü ve sınırlı salınım vardır.',
          ],
          answer: 'Bobinsiz, küçük, ayarlanabilir; düşük çıkış direnci ve isteğe bağlı kazanç. Bedeli besleme ve op-amp sınırları.',
        },
        {
          kind: 'hesap', diff: 1,
          q: 'Birim kazançlı Sallen–Key filtrede R₁ = R₂ = 10 kΩ, C₁ = 20 nF, C₂ = 10 nF. Köşe frekansı f₀ kaç hertzdir?',
          given: ['R₁ = R₂ = 10 kΩ', 'C₁ = 20 nF, C₂ = 10 nF'],
          solution: [
            'f₀ = 1/(2π√(R₁R₂C₁C₂)).',
            `√(R₁R₂C₁C₂) = 10⁴·√(2·10⁻¹⁶) ≈ ${fmt(Math.sqrt(1e8 * 2e-16) * 1e6, 2)} µs.`,
            `f₀ ≈ ${fmt(K.fc, 0)} Hz.`,
          ],
          answer: `f₀ ≈ ${fmt(K.fc, 0)} Hz`,
          verify: [[K.fc, 1125.4, 0.001]],
        },
        {
          kind: 'hesap', diff: 1,
          q: 'Aynı filtrenin (R₁ = R₂, C₁ = 20 nF, C₂ = 10 nF) kalite faktörü Q kaçtır? Bu hangi filtre tipine karşılık gelir?',
          given: ['R₁ = R₂', 'C₁/C₂ = 2'],
          solution: [
            'Eşit dirençte Q = ½·√(C₁/C₂).',
            `Q = ½·√2 ≈ ${fmt(K.Q, 3)}.`,
            'Q = 1/√2: **Butterworth** (en düz geçirme bandı).',
          ],
          answer: `Q ≈ ${fmt(K.Q, 3)} (Butterworth)`,
          verify: [[K.Q, Math.SQRT1_2, 0.001]],
        },
        {
          kind: 'hesap', diff: 2,
          q: 'f₀ ≈ 1125 Hz olan Butterworth filtrede 4,5 kHz’deki kazanç kaç dB’dir? Aynı köşeli birinci derece RC filtre bu frekansta ne kadar söndürürdü?',
          given: ['f₀ ≈ 1125 Hz', 'f = 4,5 kHz', 'Q = 0,707'],
          solution: [
            `u = 4500/${fmt(K.fc, 0)} ≈ ${fmt(4500 / K.fc, 2)}.`,
            `Butterworth: −10·log(1 + u⁴) ≈ ${fmt(K.g45, 1)} dB.`,
            `Birinci derece: −10·log(1 + u²) ≈ ${fmt(-10 * Math.log10(1 + (4500 / K.fc) ** 2), 1)} dB.`,
            'İkinci derece, aynı frekansta yaklaşık iki kat (dB olarak) fazla söndürür.',
          ],
          answer: `≈ ${fmt(K.g45, 1)} dB (RC: ≈ ${fmt(-10 * Math.log10(1 + (4500 / K.fc) ** 2), 1)} dB)`,
          verify: [[K.g45, -10 * Math.log10(1 + (4500 / K.fc) ** 4), 0.001]],
        },
        {
          kind: 'hesap', diff: 2,
          q: 'Sallen–Key filtrede C₁ = C₂ = 10 nF yapılırsa (R₁ = R₂ = 10 kΩ) yeni f₀ ve Q ne olur? Köşe frekansındaki kazanç kaç dB’dir?',
          given: ['R₁ = R₂ = 10 kΩ', 'C₁ = C₂ = 10 nF'],
          solution: [
            `f₀ = 1/(2π·10k·10 nF) ≈ ${fmt(K.feq, 0)} Hz.`,
            `Q = ½·√1 = ${fmt(K.Qeq, 2)} (kritik sönümlü).`,
            `Köşede |H| = Q = 0,5 → ${fmt(db(K.Qeq), 2)} dB: “−3 dB frekansı” artık f₀ değildir, köşe yumuşamıştır.`,
          ],
          answer: `f₀ ≈ ${fmt(K.feq, 0)} Hz, Q = 0,5, köşede ≈ −6 dB`,
          verify: [[K.feq, 1591.5, 0.001], [K.Qeq, 0.5, 0.001]],
        },
        {
          kind: 'hesap', diff: 2,
          q: 'Köşe frekansının 10 katında ikinci derece Butterworth filtre ile birinci derece RC filtrenin kazançlarını dB olarak karşılaştır.',
          given: ['u = f/f₀ = 10'],
          solution: [
            `Butterworth: −10·log(1 + 10⁴) ≈ ${fmt(K.g10, 2)} dB.`,
            `Birinci derece: −10·log(1 + 10²) ≈ ${fmt(K.g10rc, 2)} dB.`,
            'Kural: derece başına dekadda −20 dB. İkinci derece filtre bir dekad ötede ≈ 40 dB söndürür.',
          ],
          answer: `≈ ${fmt(K.g10, 1)} dB ve ≈ ${fmt(K.g10rc, 1)} dB`,
          verify: [[K.g10, -40, 0.001], [K.g10rc, -20.04, 0.001]],
        },
        {
          kind: 'hesap', diff: 2,
          q: 'Eşit dirençli birim kazançlı Sallen–Key filtrede köşede +6 dB’lik tepecik (Q = 2) isteniyor. C₁/C₂ oranı ne olmalıdır? Bu filtre bir ses sisteminde neden sorun çıkarabilir?',
          given: ['R₁ = R₂', 'Q = 2'],
          solution: [
            'Q = ½·√(C₁/C₂) = 2 → √(C₁/C₂) = 4.',
            `C₁/C₂ = ${fmt(K.ratioQ2, 0)}.`,
            `Köşede |H| = Q = 2 → ${fmt(db(2), 2)} dB tepecik.`,
            'Sorun: köşe yakınındaki frekanslar 2 kat yükseltilir; adım cevabında aşma ve çınlama olur; Q’nun eleman toleranslarına duyarlılığı artar.',
          ],
          answer: 'C₁/C₂ = 16; tepecik ve çınlama riski',
          verify: [[K.ratioQ2, 16, 0.001]],
        },
        {
          kind: 'hesap', diff: 3,
          q: 'Butterworth (Q = 0,707) ikinci derece alçak geçiren filtrenin fazını f = f₀ ve f = 2f₀ için hesapla.',
          given: ['Q = 1/√2', 'φ(u) = −atan2(u/Q, 1 − u²)'],
          solution: [
            'f = f₀ (u = 1): payda gerçel kısmı 1 − 1 = 0 → φ = −90°.',
            `u = 2: gerçel kısım 1 − 4 = −3, sanal kısım 2/0,707 ≈ 2,83. Açı ikinci çeyrekte: φ = −(180° − arctan(2,83/3)) ≈ ${fmt(K.ph2, 1)}°.`,
            'Yüksek frekansta faz −180°’ye yaklaşır (iki kutup).',
          ],
          answer: `f₀’da −90°, 2f₀’da ≈ ${fmt(K.ph2, 1)}°`,
          verify: [[K.ph2, -(180 - (Math.atan(2 * Math.SQRT2 / 3) * 180) / Math.PI), 0.001], [phLP(1, Math.SQRT1_2), -90, 0.001]],
        },
        {
          kind: 'turetme', diff: 3,
          q: 'Birim kazançlı Sallen–Key alçak geçiren filtrenin transfer fonksiyonunu düğüm denklemleriyle türet; ω₀ ve Q ifadelerini çıkar.',
          solution: [
            'Düğümler: X (R₁–R₂ birleşimi), + giriş = çıkış = V_ç (izleyici). Girişe akım girmez.',
            '+ giriş düğümü: (V_x − V_ç)/R₂ = sC₂V_ç → V_x = V_ç(1 + sR₂C₂).',
            'X düğümü: (V_g − V_x)/R₁ = (V_x − V_ç)/R₂ + sC₁(V_x − V_ç).',
            'Yerine koy: V_x − V_ç = sR₂C₂V_ç. Sağ taraf = sC₂V_ç + s²R₂C₁C₂V_ç. Sol taraf: V_g = V_x + R₁(sC₂V_ç + s²R₂C₁C₂V_ç).',
            'V_g = V_ç[1 + sR₂C₂ + sR₁C₂ + s²R₁R₂C₁C₂] → H(s) = 1/(s²R₁R₂C₁C₂ + sC₂(R₁ + R₂) + 1).',
            'Standart biçim 1/(s²/ω₀² + s/(Qω₀) + 1) ile karşılaştır: ω₀ = 1/√(R₁R₂C₁C₂), Q = √(R₁R₂C₁C₂)/[C₂(R₁ + R₂)].',
          ],
          answer: 'H(s) = 1/(s²R₁R₂C₁C₂ + sC₂(R₁ + R₂) + 1); ω₀ = 1/√(R₁R₂C₁C₂), Q = √(R₁R₂C₁C₂)/(C₂(R₁ + R₂))',
        },
        {
          kind: 'tasarim', diff: 3,
          q: 'f₀ = 1 kHz olan birim kazançlı Butterworth Sallen–Key alçak geçiren filtre tasarla. C₁ = 20 nF, C₂ = 10 nF kullan; eşit dirençleri E24’ten seç ve oluşan köşe frekansını hesapla. Gerekçelendir.',
          given: ['f₀ = 1 kHz', 'Q = 0,707', 'C₁ = 20 nF, C₂ = 10 nF', 'E24 değerleri'],
          solution: [
            'C₁/C₂ = 2 ve R₁ = R₂ ile Q = 0,707 kendiliğinden sağlanır (Q dirençten bağımsız).',
            `R = 1/(2πf₀√(C₁C₂)) = 1/(2π·1000·14,14 nF) ≈ ${fmt(K.Rdes / 1000, 2)} kΩ.`,
            `E24: 11 kΩ → f₀ = ${fmt(K.fdes, 0)} Hz (hedeften %${fmt((K.fdes / 1000 - 1) * 100, 1)} sapma). (12 kΩ ile ≈ 938 Hz, daha uzak.)`,
            'Op-amp: kazanç-bant genişliği f₀’ın en az ~100 katı olmalı; LM358 (≈ 1 MHz) yeterli. Kondansatörler film ya da C0G/NP0 seramik seçilmeli; toleransları Q ve f₀’ı doğrudan etkiler.',
            'Değerlendirme: Q’yu kondansatör oranının belirlediğini görmek, R hesabı, E24 seçimi ve sapma, eleman tipi.',
          ],
          answer: `R₁ = R₂ = 11 kΩ → f₀ ≈ ${fmt(K.fdes, 0)} Hz, Q = 0,707`,
          verify: [[K.Rdes, 11254, 0.001]],
        },
        {
          kind: 'kavram', diff: 2,
          q: 'Butterworth, Chebyshev ve kritik sönümlü (Bessel’e yakın) ikinci derece filtreleri geçirme bandı düzlüğü, geçiş dikliği ve adım cevabı açısından karşılaştır. Bir ses cihazının girişinde ve bir veri toplama sisteminde hangisini seçersin?',
          solution: [
            'Butterworth (Q = 0,707): geçirme bandında dalgalanma yok, en düz; adım cevabında küçük (%4) aşma.',
            'Chebyshev (Q > 0,707): köşeden sonra daha dik geçiş; bedeli geçirme bandında dalgalanma ve büyük aşma/çınlama.',
            'Kritik sönümlü / Bessel (Q ≤ 0,58): yumuşak köşe; aşmasız adım cevabı, faz doğrusala yakın (dalga biçimini korur).',
            'Ses girişi: genlik düzlüğü önemli → Butterworth. Darbe/dalga biçimi ölçen veri toplama: Bessel. Dar geçiş bandı ve yakın parazit varsa Chebyshev.',
          ],
          answer: 'Butterworth: düz bant; Chebyshev: dik ama dalgalı; Bessel: aşmasız/doğrusal faz. Ses → Butterworth, darbe ölçümü → Bessel.',
        },
        {
          kind: 'yorum', diff: 3,
          q: 'Q = 0,707 için tasarlanan Sallen–Key filtrede (R₁ = R₂ = 10 kΩ) köşe frekansı civarında kazanç 0,707 yerine yaklaşık 0,35 ölçülüyor ve cevap çok yumuşak bir köşe gösteriyor. Olası nedeni hesapla destekleyerek yorumla.',
          solution: [
            'Köşede |H| ≈ Q olduğundan ölçülen 0,35, Q ≈ 0,35 demektir.',
            `C₁ ve C₂ yer değiştirilmişse (C₁ = 10 nF geri beslemede, C₂ = 20 nF toprağa): Q = ½·√(10/20) ≈ ${fmt(K.Qswap, 3)} — ölçümle örtüşür.`,
            `Bu durumda f₀ = ${fmt(K.fswap, 0)} Hz değişmez (C₁C₂ çarpımı aynı), ama Q yarıya düşer.`,
            'Düzeltme: büyük kondansatörü çıkışa (geri beslemeye), küçüğü + girişten toprağa bağla. Alternatif nedenler: yanlış kondansatör değeri, op-amp izleyici bağlantısında hata.',
          ],
          answer: `Büyük olasılıkla C₁ ile C₂ yer değiştirmiş: Q ≈ ${fmt(K.Qswap, 2)}.`,
          verify: [[K.Qswap, 0.3536, 0.001]],
        },
      ],
    },

    // ======================================================== 18.5
    {
      id: 'l18-osilator',
      intro: [
        { h: 'Karşılaştırıcı ve Schmitt tetikleyici' },
        { p: 'Geri beslemesiz op-amp bir **karşılaştırıcıdır**: V+ > V− ise çıkış üst sınıra, değilse alt sınıra gider. Gürültülü bir giriş eşik yakınında dolaşırken çıkış defalarca zıplar. Çözüm **pozitif geri beslemedir**: çıkışın bir kesri β = R₂/(R₁ + R₂) + girişe verilir; eşik çıkışın durumuna bağlı olur ve **histerezis** oluşur.' },
        { formula: 'V_TH = β·V_sat+      V_TL = β·V_sat−      Histerezis = V_TH − V_TL', where: 'R₁: çıkıştan + girişe, R₂: + girişten toprağa. ±9 V beslemeli LM358’de yaklaşık V_sat+ ≈ 7,5 V, V_sat− ≈ −8,98 V; β = ½ ile eşikler ≈ 3,75 V ve ≈ −4,49 V.' },
        { h: 'Relaksasyon osilatörü' },
        { p: 'Schmitt tetikleyicinin çıkışı bir R üzerinden C’yi doldurur, C’nin gerilimi − girişe verilir. Kondansatör bir eşiğe ulaşınca çıkış döner ve kondansatör diğer eşiğe doğru dolmaya başlar: **kare dalga** çıkış, kondansatörde üstel “üçgenimsi” dalga.' },
        { formula: 'T = RC·[ ln((V_H − V_TL)/(V_H − V_TH)) + ln((V_L − V_TH)/(V_L − V_TL)) ]      simetrik: T = 2RC·ln((1 + β)/(1 − β))', where: 'Her yarı periyot, kondansatörün çıkış gerilimine doğru üstel dolarken bir eşikten diğerine gitmesi için geçen süredir. Simetrik ±V_sat ve β = ½ için T = 2RC·ln 3 ≈ 2,2RC.' },
        { h: 'Sinüs osilatörleri: Barkhausen ölçütü' },
        { p: 'Sinüs osilatörü bir yükselteç (A) ve frekans seçici bir geri besleme ağından (β) oluşur. Salınım için bir frekansta döngü kazancı **Aβ = 1** olmalıdır: genlik 1, faz 0° (360°). Wien köprüsünde seri RC + paralel RC ağı ω₀ = 1/(RC)’de girişin 1/3’ünü sıfır fazla iletir; bu yüzden evirmeyen yükseltecin kazancı tam 3 olmalı (1 + R_f/R_g = 3). Başlangıç için kazanç biraz büyük tutulur ve genlik bir doğrusal olmayan elemanla (lamba, diyot, JFET) sabitlenir.' },
        { box: 'mistake', text: 'Schmitt tetikleyicide eşikleri besleme gerilimiyle hesaplamak. Eşikleri belirleyen besleme değil, çıkışın **gerçekten ulaştığı** doyma gerilimleridir; asimetrik sınırlar asimetrik eşik ve %50’den farklı görev oranı üretir.' },
      ],
      questions: [
        {
          kind: 'kavram', diff: 1,
          q: 'Gürültülü bir algılayıcı sinyalinin eşik algılamasında basit karşılaştırıcı yerine Schmitt tetikleyici neden kullanılır? Histerezisin işlevini açıkla.',
          solution: [
            'Karşılaştırıcının tek eşiği vardır: sinyal eşik yakınında gürültüyle aşağı-yukarı dolaşırken çıkış her geçişte döner, çok sayıda yanlış kenar oluşur.',
            'Schmitt tetikleyicide pozitif geri besleme iki eşik yaratır. Çıkış döndüğü anda eşik ters yöne kayar; sinyalin geri dönmesi için histerezis kadar değişmesi gerekir.',
            'Gürültü genliği histerezisten küçükse çıkış yalnız bir kez döner. Değerlendirme: tek eşik/çoklu geçiş, iki eşik, gürültü < histerezis koşulu.',
          ],
          answer: 'Histerezis, çıkış döndükten sonra eşiği uzaklaştırır; gürültü bandından küçük dalgalanmalar yeni geçiş üretmez.',
        },
        {
          kind: 'hesap', diff: 1,
          q: 'Schmitt tetikleyicide R₁ = R₂ = 10 kΩ, çıkış sınırları +7,5 V ve −8,98 V. Üst ve alt eşikleri ve histerezis genişliğini bul.',
          given: ['R₁ = R₂ = 10 kΩ', 'V_sat+ = 7,5 V, V_sat− = −8,98 V'],
          solution: [
            'β = R₂/(R₁ + R₂) = 0,5.',
            `V_TH = 0,5 × 7,5 = ${fmt(X.TH)} V; V_TL = 0,5 × (−8,98) = ${fmt(X.TL)} V.`,
            `Histerezis = ${fmt(X.TH)} − (${fmt(X.TL)}) = ${fmt(X.TH - X.TL)} V.`,
          ],
          answer: `V_TH = ${fmt(X.TH)} V, V_TL = ${fmt(X.TL)} V, histerezis ${fmt(X.TH - X.TL)} V`,
          verify: [[X.TH, 3.75, 0.001], [X.TH - X.TL, 8.24, 0.001]],
        },
        {
          kind: 'hesap', diff: 2,
          q: 'Relaksasyon osilatöründe R = 10 kΩ, C = 1 µF, β = 0,5, çıkış sınırları +7,5 V / −8,98 V. Yüksek ve alçak yarı periyotları, toplam periyodu ve frekansı hesapla.',
          given: ['RC = 10 ms', 'V_TH = 3,75 V, V_TL = −4,49 V', 'V_H = 7,5 V, V_L = −8,98 V'],
          solution: [
            `Yüksek yarı (C, V_TL’den V_TH’ye, hedef V_H): t_H = RC·ln((7,5 + 4,49)/(7,5 − 3,75)) ≈ ${fmt(X.tHigh * 1000, 2)} ms.`,
            `Alçak yarı (C, V_TH’den V_TL’ye, hedef V_L): t_L = RC·ln((−8,98 − 3,75)/(−8,98 + 4,49)) ≈ ${fmt(X.tLow * 1000, 2)} ms.`,
            `T = ${fmt(X.T * 1000, 2)} ms → f ≈ ${fmt(1 / X.T, 1)} Hz.`,
            'Denetim: kondansatör gerilimi adım adım sayısal tümlenerek de aynı periyot bulunur.',
          ],
          answer: `T ≈ ${fmt(X.T * 1000, 2)} ms, f ≈ ${fmt(1 / X.T, 1)} Hz`,
          verify: [[X.T, X.Tsim, 0.005]],
        },
        {
          kind: 'hesap', diff: 2,
          q: 'Aynı osilatör (RC = 10 ms, β = 0,5) için simetrik doyma yaklaşımıyla (T = 2RC·ln((1 + β)/(1 − β))) frekansı hesapla ve asimetrik modelle bulunan değerle karşılaştır.',
          given: ['RC = 10 ms', 'β = 0,5'],
          solution: [
            `T = 2 · 10 ms · ln 3 ≈ ${fmt(X.Tsym * 1000, 2)} ms → f ≈ ${fmt(1 / X.Tsym, 1)} Hz.`,
            `Asimetrik model: f ≈ ${fmt(1 / X.T, 1)} Hz; fark ≈ %${fmt(Math.abs(X.Tsym / X.T - 1) * 100, 1)}.`,
            'Yaklaşım kaba tasarım için yeterlidir; asimetrik sınırlar asıl farkı görev oranında gösterir.',
          ],
          answer: `≈ ${fmt(1 / X.Tsym, 1)} Hz (simetrik yaklaşım)`,
          verify: [[X.Tsym, 0.02 * Math.log(3), 0.001], [1 / X.Tsym, 45.51, 0.001]],
        },
        {
          kind: 'hesap', diff: 2,
          q: 'Osilatörün frekansını (C = 1 µF, β = 0,5 sabit) yaklaşık 20 Hz yapmak için R kaç kΩ olmalıdır? En yakın E12 değeri nedir?',
          given: [`Şu anki f ≈ ${fmt(1 / X.T, 1)} Hz (R = 10 kΩ)`, 'Hedef 20 Hz'],
          solution: [
            'Periyot RC ile orantılıdır: f ∝ 1/R.',
            `R = 10 kΩ × ${fmt(1 / X.T, 1)}/20 ≈ ${fmt(X.R20 / 1000, 1)} kΩ.`,
            `E12’de en yakın değer 22 kΩ: f ≈ ${fmt((1 / X.T) * 10 / 22, 1)} Hz (hedeften ≈ %${fmt(((1 / X.T) * 10 / 22 / 20 - 1) * 100, 0)} sapma).`,
          ],
          answer: `R ≈ ${fmt(X.R20 / 1000, 1)} kΩ → 22 kΩ`,
          verify: [[X.R20, 10e3 / (20 * X.T), 0.001]],
        },
        {
          kind: 'hesap', diff: 2,
          q: 'R = 10 kΩ, C = 1 µF, β = 0,5 ve sınırlar +7,5 V / −8,98 V olan osilatörün çıkışının görev oranı (yüksek kalma oranı) yüzde kaçtır? Neden %50 değildir?',
          given: [`t_H ≈ ${fmt(X.tHigh * 1000, 2)} ms`, `t_L ≈ ${fmt(X.tLow * 1000, 2)} ms`],
          solution: [
            `Görev oranı = t_H/T = ${fmt(X.tHigh * 1000, 2)}/${fmt(X.T * 1000, 2)} ≈ %${fmt(X.duty, 1)}.`,
            'Neden: sınırlar asimetrik. Negatif sınır daha büyük olduğundan alt eşik de daha uzakta; ayrıca dolum hedefleri farklı olduğundan iki yarı farklı sürer.',
          ],
          answer: `≈ %${fmt(X.duty, 1)}`,
          verify: [[X.duty, (100 * X.tHigh) / (X.tHigh + X.tLow), 0.001]],
        },
        {
          kind: 'hesap', diff: 1,
          q: 'Relaksasyon osilatöründe (β = 0,5, sınırlar +7,5 V / −8,98 V, R = 10 kΩ) C, 1 µF’tan 2 µF’a çıkarılıyor. Kondansatör geriliminin tepe-tepe değeri ve çıkış frekansı nasıl değişir?',
          given: ['C: 1 µF → 2 µF', `f(1 µF) ≈ ${fmt(1 / X.T, 1)} Hz`],
          solution: [
            `Kondansatör iki eşik arasında gidip gelir: tepe-tepe = V_TH − V_TL = ${fmt(X.TH - X.TL)} V. Eşikleri yalnız β ve doyma gerilimleri belirler; C’den bağımsızdır.`,
            'Periyot RC ile orantılıdır: C iki katına çıkınca T iki katına çıkar.',
            `f ≈ ${fmt(1 / X.T, 1)}/2 ≈ ${fmt(1 / (2 * X.T), 1)} Hz.`,
          ],
          answer: `Tepe-tepe değişmez (${fmt(X.TH - X.TL)} V); f ≈ ${fmt(1 / (2 * X.T), 1)} Hz`,
          verify: [[1 / (2 * X.T), 1 / (X.R * 2e-6 * (Math.log((VH - X.TL) / (VH - X.TH)) + Math.log((VL - X.TH) / (VL - X.TL)))), 0.001]],
        },
        {
          kind: 'hesap', diff: 3,
          q: 'Relaksasyon osilatöründe R₁ = 20 kΩ (çıkıştan + girişe), R₂ = 10 kΩ, R = 10 kΩ, C = 1 µF. Çıkış simetrik ±V_sat kabul edilirse frekans ne olur? β = 0,5 durumuna göre neden yükseldi?',
          given: ['R₁ = 20 kΩ, R₂ = 10 kΩ', 'RC = 10 ms', 'Simetrik doyma'],
          solution: [
            'β = 10/(20 + 10) = 1/3.',
            `T = 2RC·ln((1 + 1/3)/(1 − 1/3)) = 2·10 ms·ln 2 ≈ ${fmt(X.T3 * 1000, 2)} ms → f ≈ ${fmt(1 / X.T3, 1)} Hz.`,
            'β küçülünce eşikler sıfıra yaklaşır; kondansatörün iki eşik arasında gideceği yol kısalır ve bu yol eğrinin daha dik başlangıç bölgesindedir: periyot kısalır.',
          ],
          answer: `f ≈ ${fmt(1 / X.T3, 1)} Hz`,
          verify: [[1 / X.T3, 1 / (0.02 * Math.LN2), 0.001]],
        },
        {
          kind: 'hesap', diff: 2,
          q: 'Wien köprüsü osilatöründe R = 10 kΩ, C = 16 nF (her iki RC kolu aynı). Salınım frekansı nedir ve evirmeyen yükseltecin R_f/R_g oranı ne olmalıdır?',
          given: ['R = 10 kΩ', 'C = 16 nF'],
          solution: [
            `f₀ = 1/(2πRC) = 1/(2π·10⁴·16·10⁻⁹) ≈ ${fmt(X.wienF, 0)} Hz.`,
            'Wien ağı ω₀’da girişin 1/3’ünü 0° fazla iletir: β = 1/3.',
            'Barkhausen: Aβ = 1 → A = 3 = 1 + R_f/R_g → R_f/R_g = 2 (başlangıç için biraz büyük, genlik denetimiyle).',
          ],
          answer: `f₀ ≈ ${fmt(X.wienF, 0)} Hz, R_f/R_g = 2`,
          verify: [[X.wienF, 994.7, 0.001]],
        },
        {
          kind: 'turetme', diff: 3,
          q: 'Simetrik ±V_sat sınırlı relaksasyon osilatörünün periyodunun T = 2RC·ln((1 + β)/(1 − β)) olduğunu türet.',
          solution: [
            'Çıkış +V_sat iken kondansatör R üzerinden +V_sat’a doğru dolar: v_C(t) = V_sat + (v₀ − V_sat)·e^(−t/RC).',
            'Başlangıç alt eşik v₀ = −βV_sat; bitiş üst eşik βV_sat. βV_sat = V_sat − (1 + β)V_sat·e^(−t₁/RC).',
            'e^(−t₁/RC) = (1 − β)/(1 + β) → t₁ = RC·ln((1 + β)/(1 − β)).',
            'Simetri nedeniyle alçak yarı da aynı süreyi alır: T = 2t₁ = 2RC·ln((1 + β)/(1 − β)).',
            'β = ½ için T = 2RC·ln 3 ≈ 2,197RC.',
          ],
          answer: 'T = 2RC·ln((1 + β)/(1 − β))',
          verify: [[2 * Math.log(1.5 / 0.5), 2.1972, 0.001]],
        },
        {
          kind: 'tasarim', diff: 3,
          q: 'Tepe-tepe 0,5 V gürültü taşıyan, 0 V civarında dolaşan bir sinyal için Schmitt tetikleyici tasarla: histerezis gürültünün en az iki katı olsun. Çıkış ±7,5 V (simetrik kabul), R₂ = 10 kΩ. R₁’i E12’den seç ve eşikleri ver.',
          given: ['Gürültü 0,5 V tt', 'Histerezis ≥ 1 V', 'V_sat = ±7,5 V', 'R₂ = 10 kΩ'],
          solution: [
            'Histerezis = 2βV_sat ≥ 1 V → β ≥ 1/15 ≈ 0,0667.',
            'β = R₂/(R₁ + R₂) → R₁ ≤ R₂(1/β − 1) = 10k·14 = 140 kΩ.',
            `E12’den 120 kΩ: β = 10/130 ≈ 0,0769, histerezis ≈ ${fmt(X.sH, 2)} V; eşikler ≈ ±${fmt(X.sH / 2, 2)} V.`,
            'Çok büyük histerezis sinyalin küçük değişimlerini kaçırır; 1–1,5 V bu uygulama için dengeli. Gerekirse eşik merkezini kaydırmak için R₂ toprak yerine bir referansa bağlanır.',
            'Değerlendirme: koşulu β’ya çevirmek, R₁ sınırı, E12 seçimi ve sonuç histerezisi.',
          ],
          answer: `R₁ = 120 kΩ → histerezis ≈ ${fmt(X.sH, 2)} V (±${fmt(X.sH / 2, 2)} V)`,
          verify: [[X.sH, 1.1538, 0.001]],
        },
        {
          kind: 'yorum', diff: 3,
          q: 'Wien köprüsü osilatörü kuran bir öğrenci iki durum gözlüyor: (a) R_f/R_g = 1,9 iken çıkışta hiçbir şey yok; (b) R_f/R_g = 2,5 iken çıkış besleme sınırlarında kırpılmış, bozuk bir “sinüs”. Barkhausen ölçütüyle yorumla ve iyi bir sinüs için ne yapılmalı?',
          solution: [
            '(a) Kazanç 2,9: Aβ = 2,9/3 < 1. Her turda genlik azalır; gürültüden başlayan salınım söner.',
            '(b) Kazanç 3,5: Aβ ≈ 1,17 > 1. Genlik her turda büyür, ta ki op-amp doyup kazancı fiilen düşürene kadar: genlik kırpılmayla sınırlanır, sinüs bozulur.',
            'Çözüm: başlangıçta Aβ biraz büyük (ör. 3,1), genlik büyüdükçe kazancı 3’e indiren otomatik denetim: R_g yerine küçük akkor lamba (ısınınca direnci artar), R_f’ye paralel ters-paralel diyot + direnç ya da JFET’li AGC.',
            'Örnek tam cevap: “Aβ < 1 söner, > 1 büyüyüp doyar; doğrusal olmayan genlik denetimiyle Aβ = 1’e kendiliğinden oturtulur.”',
          ],
          answer: '(a) Aβ < 1, salınım söner; (b) Aβ > 1, doyar. Genlik denetimli kazançla Aβ = 1’e oturt.',
        },
      ],
    },
  ],
};
