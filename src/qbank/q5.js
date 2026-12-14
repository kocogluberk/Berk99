// Soru Bankası — Seviye 5: Alternatif akım ve ölçüm
// Tüm sayılar aşağıdaki sabitlerden hesaplanır; metin ile cevap çelişmesin diye elle sayı yazılmaz.
import { plot } from '../lessons/kit.js';

const fmt = (x, d = 2) => x.toFixed(d).replace('.', ',');
const fmtS = (x, d = 2) => fmt(x, d).replace(/^-/, '−');
const SQ2 = Math.SQRT2;
const SQ3 = Math.sqrt(3);
const PI2 = 2 * Math.PI;
const dB = (r) => 20 * Math.log10(r);

// ---------------------------------------------------------------- 5.1 AC
const A_RMS = 12;
const A_F = 50;
const A_VP = A_RMS * SQ2;
const A_T_MS = 1000 / A_F;
const MAINS = 230;
const MAINS_VP = MAINS * SQ2;
const F60_T_MS = 1000 / 60;
const OSC_VPP = 50;
const OSC_RMS = OSC_VPP / 2 / SQ2;
const A_R = 100;
const A_I = A_RMS / (2 * A_R); // iki 100 Ω seri
const A_P = A_I ** 2 * A_R;
const A_IP = A_I * SQ2;
const T_INST_MS = 2.5;
const V_INST = A_VP * Math.sin(PI2 * A_F * T_INST_MS / 1000);
const SQ_VP = 10;
const SQ_R = 50;
const P_SQUARE = SQ_VP ** 2 / SQ_R;
const P_SINE = (SQ_VP / SQ2) ** 2 / SQ_R;
const TRI_VP = 9;
const TRI_RMS = TRI_VP / SQ3;
const H_P = 1000;
const H_R = MAINS ** 2 / H_P;
const H_I = MAINS / H_R;
const H_IP = H_I * SQ2;

// ---------------------------------------------------------------- 5.2 osiloskop
const O_DIV = 4;
const O_TDIV = 0.5; // ms
const O_T = O_DIV * O_TDIV;
const O_F = 1000 / O_T;
const O_VDIV = 2;
const O_DY = 3.4;
const O_VPP = O_VDIV * O_DY;
const O_VP = O_VPP / 2;
const O_RMS = O_VP / SQ2;
const O2_F = 1000;
const O2_N = (10 * O_TDIV) / (1000 / O2_F);
const O3_F = 200;
const O3_T = 1000 / O3_F;
const O3_TDIV = 1; // ms
const O3_N = (10 * O3_TDIV) / O3_T;
const O3_N2 = (10 * 2) / O3_T;
const O4_AMP = 2;
const O4_OFF = 2;
const O5_AMP = 1;
const O5_OFF = 1.5;
const G_AMP = 2;
const G_RS = 50;
const G_RL = 1000;
const G_VPP = (2 * G_AMP * G_RL) / (G_RS + G_RL);
const W_HALF = 1; // ms (tepe → çukur)
const W_T = 2 * W_HALF;
const W_F = 1000 / W_T;

// ---------------------------------------------------------------- 5.3 doğrultma
const VD = 0.7;
const T_NP = 1150;
const T_VP = 230;
const T_VS = 12;
const T_RATIO = T_VS / T_VP;
const T_NS = T_NP * T_RATIO;
const R_VPK = T_VS * SQ2;
const R_VDC = R_VPK - 2 * VD;
const R_I = 0.028;
const R_C1 = 470e-6;
const R_C2 = 47e-6;
const R_F = 50;
const ripple = (i, c, f = R_F) => i / (2 * f * c);
const R_DV1 = ripple(R_I, R_C1);
const R_DV2 = ripple(R_I, R_C2);
const rect = (t) => Math.max(0, Math.abs(R_VPK * Math.sin((PI2 * 50 * t) / 1000)) - 2 * VD);
const FILT_PTS = (() => {
  const pts = [];
  let v = 0;
  const dt = 0.05; // ms
  for (let i = 0; i <= 800; i++) {
    const t = i * dt;
    v = Math.max(rect(t), v - (0.1 * dt * 1e-3) / 470e-6);
    if (i % 4 === 0) pts.push([t, v]);
  }
  return pts;
})();
const R_DV_HALF = R_I / (R_F * R_C1);
const S_I = 0.5;
const S_DV = 1;
const S_C = S_I / (2 * R_F * S_DV);
const S_C_STD = 6800e-6;
const S_DV_STD = ripple(S_I, S_C_STD);
const MAINS_TOL = 1.1;
const R_VMAX = R_VPK * MAINS_TOL - 2 * VD;
const P_VS = 9;
const P_VPK = P_VS * SQ2 - 2 * VD;
const P_I = 0.3;
const P_C = 2200e-6;
const P_DV = ripple(P_I, P_C);
const P_VMIN = P_VPK - P_DV;
const P_VAVG = P_VPK - P_DV / 2;
const P_DROP = 2;
const P_PREG = (P_VAVG - 5) * P_I;

// ---------------------------------------------------------------- 5.4 RC filtre
const F_R = 1000;
const F_C = 0.1e-6;
const xc = (f, c) => 1 / (PI2 * f * c);
const F_FC = 1 / (PI2 * F_R * F_C);
const lp = (f, fc) => 1 / Math.sqrt(1 + (f / fc) ** 2);
const hp = (f, fc) => f / fc / Math.sqrt(1 + (f / fc) ** 2);
const X1K = xc(1000, F_C);
const X50 = xc(50, F_C);
const G1K = lp(1000, F_FC);
const VOUT1K = 2 * G1K;
const G16K = lp(16000, F_FC);
const DB_RATIOS = [0.707, 0.1, 0.01];
const DB6 = 10 ** (-6 / 20);
const PW_F = 490;
const PW_FC_T = PW_F / 10;
const PW_R = 10000;
const PW_CC = 1 / (PI2 * PW_R * PW_FC_T);
const PW_CSTD = 0.33e-6;
const PW_FC = 1 / (PI2 * PW_R * PW_CSTD);
const PW_G = lp(PW_F, PW_FC);
const HP_F1 = 500;
const HP_F2 = 5000;
const HP_G1 = hp(HP_F1, F_FC);
const HP_G2 = hp(HP_F2, F_FC);
const viaX = (f, hi) => {
  const x = xc(f, F_C);
  return (hi ? F_R : x) / Math.sqrt(F_R ** 2 + x ** 2);
};

export default {
  level: 5,
  lessons: [
    // ================================================================ 5.1
    {
      id: 'l5-ac',
      intro: [
        { h: 'Yönü değişen akım' },
        { p: 'Pilin verdiği **doğru akım (DC)** hep aynı yönde akar ve gerilimi sabittir. Prizdeki **alternatif akım (AC)** ise yönünü saniyede onlarca kez değiştirir; gerilimi zamanla **sinüs** biçiminde artıp azalır. Türkiye’de ve Avrupa’da şebeke frekansı **50 Hz**’dir, yani gerilim saniyede 50 tam salınım yapar.' },
        { formula: 'v(t) = Vp · sin(2π · f · t)        T = 1 / f', where: '**v(t)**: t anındaki gerilim (V); **Vp**: tepe değer (V); **f**: frekans (Hz, saniyedeki periyot sayısı); **T**: periyot (s), bir tam salınımın süresi.' },
        { fig: plot({ series: [{ fn: (t) => A_VP * Math.sin((PI2 * A_F * t) / 1000), label: `${A_RMS} V RMS, ${A_F} Hz` }], x0: 0, x1: 40, y0: -20, y1: 20, xlabel: 'Zaman (ms)', ylabel: 'Gerilim (V)', hlines: [{ y: A_VP, label: `Vp ≈ ${fmt(A_VP)} V` }, { y: A_RMS, label: `RMS = ${A_RMS} V` }] }), caption: `${A_RMS} V RMS, ${A_F} Hz sinüs: tepe ≈ ${fmt(A_VP)} V, periyot ${fmt(A_T_MS, 0)} ms.` },
        { h: 'Tepe, tepe-tepe ve etkin (RMS) değer' },
        { p: 'Bir sinüsü üç sayıyla anlatırız: **tepe (Vp)** sıfırdan en yüksek noktaya kadar olan değer, **tepe-tepe (Vpp)** en alttan en üste olan değer, **etkin (RMS)** değer ise aynı dirençte **aynı ısıyı** üreten DC gerilimdir. Sinüsün ortalaması bir periyotta sıfırdır; bu yüzden güç hesabında ortalama değil RMS kullanılır.' },
        { formula: 'V_RMS = Vp / √2 ≈ 0,707 · Vp        Vpp = 2 · Vp        P = V_RMS² / R = I_RMS² · R', where: '√2 ≈ 1,414. Bu ilişki **yalnızca sinüs** içindir. Aksi söylenmedikçe AC gerilim ve akım değerleri RMS’dir: “230 V şebeke” tepe değeri ≈ 325 V olan bir sinüstür.' },
        { table: { head: ['Dalga biçimi', 'V_RMS', 'Örnek (Vp = 10 V)'], rows: [['Sinüs', 'Vp / √2', `${fmt(10 / SQ2)} V`], ['Kare (±Vp)', 'Vp', '10,00 V'], ['Üçgen', 'Vp / √3', `${fmt(10 / SQ3)} V`]] } },
        { p: '**Ölçüm aletleri:** multimetre AC (V∿) kademesinde RMS değeri gösterir; osiloskop ise dalganın kendisini çizer, ekrandan tepe ya da tepe-tepe değer okunur. Frekans RMS değerini değiştirmez; yalnızca periyodu değiştirir.' },
        { box: 'mistake', text: '**√2 kuralını her dalgaya uygulamak.** Vp / √2 yalnızca sinüs için doğrudur. **Tepe ile tepe-tepeyi karıştırmak** da sık görülür: osiloskopta 34 V yükseklik, 17 V tepe demektir. **Multimetreyi DC kademesinde** bırakmak da yanlış okumaya yol açar: sinüsün ortalaması sıfıra yakındır.' },
        { box: 'warn', text: 'Şebeke gerilimi öldürücüdür. Deneyler trafo ile düşürülmüş, yalıtılmış düşük gerilimlerle yapılır.' },
      ],
      questions: [
        {
          kind: 'kavram',
          diff: 1,
          q: 'AC ile DC arasındaki farkı açıkla. Evde hangisini nerede kullanırız? Birer örnek ver.',
          solution: [
            '**DC (doğru akım):** yönü ve büyüklüğü (genellikle) sabittir. Pil, akü, USB çıkışı ve adaptör çıkışları DC’dir; telefon, kumanda, elektronik devreler DC ile çalışır.',
            '**AC (alternatif akım):** yönü periyodik olarak değişir, gerilim sinüs biçimindedir. Prizdeki şebeke AC’dir (Türkiye’de 230 V, 50 Hz); ısıtıcı, çamaşır makinesi motoru, akkor lamba doğrudan AC ile çalışır.',
            'Beklenen ana noktalar: yön değişimi, sinüs biçimi, frekans kavramı, birer doğru örnek.',
          ],
          answer: 'DC tek yönlü ve sabit, AC yönü değişen sinüs; pil/adaptör çıkışı DC, priz AC (230 V, 50 Hz).',
        },
        {
          kind: 'hesap',
          diff: 1,
          q: 'Türkiye’de şebeke frekansı 50 Hz, ABD’de 60 Hz’dir. Her birinin periyodu kaç milisaniyedir?',
          given: ['f₁ = 50 Hz', 'f₂ = 60 Hz'],
          hint: 'T = 1 / f; saniyeyi milisaniyeye çevirmeyi unutma.',
          solution: [
            'Periyot frekansın tersidir: **T = 1 / f**.',
            `50 Hz: T = 1 / 50 = 0,02 s = ${fmt(A_T_MS, 0)} ms.`,
            `60 Hz: T = 1 / 60 ≈ 0,0167 s = ${fmt(F60_T_MS)} ms.`,
            'Frekans arttıkça periyot kısalır.',
          ],
          answer: `50 Hz → ${fmt(A_T_MS, 0)} ms; 60 Hz → ≈ ${fmt(F60_T_MS)} ms`,
          verify: [[A_T_MS, 20, 0.001], [F60_T_MS, 16.667, 0.001]],
        },
        {
          kind: 'hesap',
          diff: 1,
          q: 'Şebeke gerilimi 230 V (RMS) olarak verilir. Bu sinüsün tepe ve tepe-tepe değerleri kaç volttur?',
          given: ['V_RMS = 230 V', 'Dalga biçimi: sinüs'],
          solution: [
            'Sinüs için **Vp = V_RMS · √2**.',
            `Vp = 230 × 1,414 ≈ ${fmt(MAINS_VP, 1)} V.`,
            `Vpp = 2 · Vp ≈ ${fmt(2 * MAINS_VP, 1)} V.`,
            'Yani prizdeki gerilim her periyotta yaklaşık +325 V ile −325 V arasında salınır; yalıtım ve kondansatör seçiminde bu tepe değer esas alınır.',
          ],
          answer: `Vp ≈ ${fmt(MAINS_VP, 1)} V, Vpp ≈ ${fmt(2 * MAINS_VP, 1)} V`,
          verify: [[MAINS_VP, 325.27, 0.001]],
        },
        {
          kind: 'hesap',
          diff: 2,
          q: `Osiloskop ekranında bir sinüsün en alt noktasından en üst noktasına kadar yüksekliği ${OSC_VPP} V okunuyor. Aynı noktaya bağlanan multimetre (V∿) kaç volt gösterir?`,
          given: [`Vpp = ${OSC_VPP} V`, 'Sinüs'],
          hint: 'Önce tepe değeri bul.',
          solution: [
            `Tepe değer tepe-tepenin yarısıdır: Vp = ${OSC_VPP} / 2 = ${OSC_VPP / 2} V.`,
            `Multimetre RMS gösterir: V_RMS = Vp / √2 = ${OSC_VPP / 2} / 1,414 ≈ ${fmt(OSC_RMS)} V.`,
            'Kısa yol: V_RMS = Vpp / (2√2) ≈ Vpp × 0,354.',
          ],
          answer: `≈ ${fmt(OSC_RMS)} V`,
          verify: [[OSC_RMS, 25 * 0.70711, 0.001]],
        },
        {
          kind: 'hesap',
          diff: 2,
          q: `${A_RMS} V RMS, ${A_F} Hz bir AC kaynak, seri bağlı iki adet ${A_R} Ω direnci besliyor. Devre akımının RMS ve tepe değeri nedir? Her dirençte harcanan ortalama güç kaç watttır?`,
          given: [`V = ${A_RMS} V RMS`, `R₁ = R₂ = ${A_R} Ω (seri)`],
          solution: [
            `Toplam direnç: ${A_R} + ${A_R} = ${2 * A_R} Ω.`,
            `I_RMS = ${A_RMS} / ${2 * A_R} = ${fmt(A_I, 3)} A = ${fmt(A_I * 1000, 0)} mA.`,
            `Tepe akım: I_p = I_RMS · √2 ≈ ${fmt(A_IP * 1000, 1)} mA.`,
            `Her direncin ortalama gücü: P = I_RMS² · R = ${fmt(A_I, 3)}² × ${A_R} = ${fmt(A_P)} W.`,
            `Denetim: her dirençte ${A_RMS / 2} V RMS düşer; P = 6² / 100 = 0,36 W. RMS kullanıldığı için hesap DC gibi yapıldı.`,
          ],
          answer: `I_RMS = ${fmt(A_I * 1000, 0)} mA, I_p ≈ ${fmt(A_IP * 1000, 1)} mA, her dirençte ${fmt(A_P)} W`,
          verify: [[A_P, (A_RMS / 2) ** 2 / A_R, 0.001], [A_IP, 0.08485, 0.001]],
        },
        {
          kind: 'hesap',
          diff: 2,
          q: `${A_RMS} V RMS, ${A_F} Hz sinüs gerilim t = 0’da sıfırdan yukarı doğru geçiyor. t = ${fmt(T_INST_MS, 1)} ms anında anlık gerilim kaç volttur?`,
          given: [`V_RMS = ${A_RMS} V`, `f = ${A_F} Hz`, `t = ${fmt(T_INST_MS, 1)} ms`],
          hint: 'Açıyı periyodun kaçta kaçı olduğundan bul.',
          solution: [
            `Tepe değer: Vp = ${A_RMS} · √2 ≈ ${fmt(A_VP)} V.`,
            `Açı: 2π · f · t = 2π × ${A_F} × 0,0025 = π/4 (45°). (Periyot ${fmt(A_T_MS, 0)} ms; ${fmt(T_INST_MS, 1)} ms periyodun 1/8’i.)`,
            `v = Vp · sin(45°) = ${fmt(A_VP)} × 0,707 ≈ ${fmt(V_INST)} V.`,
            'İlginç sonuç: 45°’deki anlık değer tam olarak RMS değerine eşit çıkar, çünkü sin 45° = 1/√2.',
          ],
          answer: `v ≈ ${fmt(V_INST)} V`,
          verify: [[V_INST, A_RMS, 0.001]],
        },
        {
          kind: 'hesap',
          diff: 2,
          q: `Tepe değeri ${TRI_VP} V olan simetrik bir üçgen dalganın RMS değeri kaç volttur? Aynı tepe değerli sinüsünkiyle karşılaştır.`,
          given: [`Vp = ${TRI_VP} V`, 'Üçgen dalga'],
          solution: [
            `Üçgen dalga için V_RMS = Vp / √3 = ${TRI_VP} / 1,732 ≈ ${fmt(TRI_RMS)} V.`,
            `Aynı tepe değerli sinüs: ${TRI_VP} / √2 ≈ ${fmt(TRI_VP / SQ2)} V.`,
            'Üçgen dalga zamanının daha büyük bölümünü küçük değerlerde geçirir; bu yüzden etkin değeri sinüsten küçüktür.',
          ],
          answer: `≈ ${fmt(TRI_RMS)} V (sinüs: ≈ ${fmt(TRI_VP / SQ2)} V)`,
          verify: [[TRI_RMS, 5.196, 0.001]],
        },
        {
          kind: 'yorum',
          diff: 2,
          q: `Aynı AC kaynağa bağlı multimetre ${A_RMS} V, osiloskop ise yaklaşık ${fmt(2 * A_VP, 1)} V tepe-tepe gösteriyor. Bir arkadaşın “iki aletten biri bozuk” diyor. Ölçümleri yorumla.`,
          solution: [
            'İki alet farklı büyüklükler gösteriyor: multimetre (V∿) **RMS** değeri, osiloskop ise dalganın **tepe-tepe** yüksekliğini.',
            `Sinüs için Vpp = 2 · √2 · V_RMS = 2 × 1,414 × ${A_RMS} ≈ ${fmt(2 * A_VP, 1)} V.`,
            'Değerler birbiriyle tutarlıdır; ikisi de doğru ölçüyor.',
            'Örnek tam cevap: “Hiçbiri bozuk değil. 12 V RMS’nin tepe değeri 16,97 V, tepe-tepe değeri 33,9 V’tur; multimetre RMS, osiloskop dalganın kendisini gösterir.”',
          ],
          answer: 'Aletler sağlam: 12 V RMS ↔ ≈ 33,9 V tepe-tepe.',
          verify: [[2 * A_VP, 33.94, 0.001]],
        },
        {
          kind: 'kavram',
          diff: 2,
          q: 'Bir sinüs gerilimin bir periyottaki ortalaması sıfırdır. Öyleyse güç hesabında neden ortalama değil de RMS değeri kullanırız? RMS adının anlamını açıkla.',
          solution: [
            'Ortalama sıfırdır çünkü pozitif ve negatif yarım dalgalar birbirini götürür. Ama direnç akımın yönünden bağımsız olarak **her iki yarım dalgada da ısınır**: P = v² / R her zaman pozitiftir.',
            'RMS (Root Mean Square = karelerin ortalamasının karekökü): gerilimin karesi alınır (işaret kaybolur), bir periyot boyunca ortalaması bulunur, sonra karekökü alınır.',
            'Bu yüzden RMS değeri, aynı dirençte **aynı ortalama gücü** üreten DC gerilime eşittir. 12 V RMS AC ile 12 V DC aynı ısıtıcıyı aynı ölçüde ısıtır.',
            'Beklenen ana noktalar: ortalamanın sıfır olma nedeni, gücün gerilimin karesine bağlı olması, “eşdeğer DC” tanımı.',
          ],
          answer: 'Güç v²’ye bağlıdır; RMS aynı ısıyı üreten eşdeğer DC değerdir, ortalama ise işaret yüzünden sıfırdır.',
        },
        {
          kind: 'yorum',
          diff: 3,
          q: `${A_RMS} V RMS kaynağın frekansı ${A_F} Hz’ten 60 Hz’e çıkarılıyor; genlik aynı kalıyor. Yük yalnızca dirençlerden oluşuyor. Multimetrenin gösterdiği değer, dirençlerdeki güç ve osiloskopta görülen dalga nasıl değişir? Gerekçelendir.`,
          solution: [
            'RMS değeri yalnızca dalganın **genliğine ve biçimine** bağlıdır; frekans değişince Vp aynı kaldığı için V_RMS = Vp / √2 de aynı kalır. Multimetre yine 12 V gösterir.',
            'Direnç frekansa bağlı değildir; akım ve güç RMS ile hesaplandığından güç de değişmez (her dirençte 0,36 W).',
            `Değişen tek şey periyottur: ${fmt(A_T_MS, 0)} ms → ${fmt(F60_T_MS, 1)} ms. Osiloskopta aynı zaman/bölme ayarında dalgalar sıklaşır (ekrana daha çok periyot sığar), yükseklik aynı kalır.`,
            'Not: Kondansatör veya bobin içeren devrelerde frekans akımı etkiler (Ders 5.4); saf dirençli devrede etkilemez.',
          ],
          answer: 'RMS ve güç aynı kalır; yalnızca periyot ≈ 16,7 ms’ye kısalır, ekranda dalgalar sıklaşır.',
        },
        {
          kind: 'hesap',
          diff: 3,
          q: `Tepe değeri ${SQ_VP} V olan bir kare dalga (+${SQ_VP} V ile −${SQ_VP} V arasında) ve tepe değeri yine ${SQ_VP} V olan bir sinüs, ayrı ayrı ${SQ_R} Ω’luk dirence uygulanıyor. Her birinde harcanan ortalama güç nedir? Hangisi daha çok ısıtır ve neden?`,
          given: [`Vp = ${SQ_VP} V (ikisi için de)`, `R = ${SQ_R} Ω`],
          solution: [
            `Kare dalga her an ±${SQ_VP} V’tur; karesi her an ${SQ_VP ** 2}’dür, dolayısıyla V_RMS = Vp = ${SQ_VP} V.`,
            `Kare dalga gücü: P = ${SQ_VP}² / ${SQ_R} = ${fmt(P_SQUARE)} W.`,
            `Sinüs: V_RMS = ${SQ_VP} / √2 ≈ ${fmt(SQ_VP / SQ2)} V → P = ${fmt(SQ_VP / SQ2)}² / ${SQ_R} = ${fmt(P_SINE)} W.`,
            `Oran: ${fmt(P_SQUARE / P_SINE, 1)}. Kare dalga zamanın tamamında tepe değerdedir; sinüs ise çoğu zaman tepenin altındadır. Aynı tepe değerde kare dalga iki kat güç verir.`,
          ],
          answer: `Kare: ${fmt(P_SQUARE)} W, sinüs: ${fmt(P_SINE)} W; kare dalga 2 kat ısıtır.`,
          verify: [[P_SQUARE / P_SINE, 2, 0.001], [P_SINE, 1, 0.001]],
        },
        {
          kind: 'tasarim',
          diff: 3,
          q: `${H_P} W’lık bir ısıtıcı 230 V şebeke için yapılmıştır. Isıtıcı telinin direncini, RMS ve tepe akımı hesapla. Bu ısıtıcıyı korumak için 2 A, 6 A ve 10 A sigortalardan hangisini seçersin? Gerekçelendir.`,
          given: [`P = ${H_P} W`, 'V = 230 V RMS'],
          solution: [
            `Direnç: R = V² / P = 230² / ${H_P} ≈ ${fmt(H_R, 1)} Ω.`,
            `RMS akım: I = V / R = 230 / ${fmt(H_R, 1)} ≈ ${fmt(H_I)} A (ya da I = P / V).`,
            `Tepe akım: I_p = I · √2 ≈ ${fmt(H_IP)} A.`,
            `Sigortalar RMS akıma göre etiketlenir. 2 A normal çalışmada (${fmt(H_I)} A) atar; 10 A ısıtıcıyı zayıf korur. **6 A** normal akımın üzerinde, arızadaki büyük akımda ise atacak kadar düşüktür.`,
            'Tepe akımın 6 A’i aşması sorun değildir: sigortanın ısınması da RMS’ye bağlıdır. Beklenen ana noktalar: R ve I doğru, sigortanın RMS’ye göre seçildiği, pay bırakma gerekçesi.',
          ],
          answer: `R ≈ ${fmt(H_R, 1)} Ω, I ≈ ${fmt(H_I)} A RMS (tepe ≈ ${fmt(H_IP)} A); 6 A sigorta`,
          verify: [[H_I, H_P / MAINS, 0.001], [H_R, 52.9, 0.001]],
        },
      ],
    },

    // ================================================================ 5.2
    {
      id: 'l5-osiloskop',
      intro: [
        { h: 'Gerilimi zamanla görmek' },
        { p: 'Multimetre tek bir sayı verir; **osiloskop** ise gerilimin zamanla nasıl değiştiğini ekrana çizer. Ekran ızgaralara (bölmelere) ayrılmıştır: yatay eksen **zaman**, dikey eksen **gerilim**dir. Yatayda 10 bölme bulunur; dikeyde tipik olarak 8 bölme vardır.' },
        { formula: 'Periyot = (bir dalganın kapladığı bölme) × (zaman/bölme)        f = 1 / T        Gerilim = (bölme) × (V/bölme)', where: '**Zaman/bölme** (time/div): yatayda bir karenin kaç saniyeye karşılık geldiği; **V/bölme** (volt/div): dikeyde bir karenin kaç volt olduğu. Tüm ekranın gösterdiği süre = 10 × zaman/bölme.' },
        { list: ['**Periyot ölçümü:** dalganın aynı yönde aynı seviyeden geçtiği iki ardışık an arasını say (örneğin sıfırı aşağıdan yukarı kestiği iki nokta).', '**Tepe-tepe ölçümü:** en alt ve en üst nokta arasındaki bölme sayısını V/bölme ile çarp.', '**Ayar kuralı:** zaman/bölmeyi ekranda 2–3 periyot görünecek şekilde, V/bölmeyi dalga ekranın büyük kısmını kaplayacak şekilde seç.'] },
        { h: 'Sinyal jeneratörü' },
        { p: '**Sinyal (fonksiyon) jeneratörü** sinüs, kare, üçgen ve testere dişi dalgaları üretir. Ayarları: **frekans**, **genlik** (tepe değer; ekrandaki yükseklik bunun iki katıdır) ve **DC kayma** (offset). DC kayma, dalgaya sabit bir gerilim ekleyerek onu dikeyde kaydırır; frekansı ve dalga biçimini değiştirmez.' },
        { table: { head: ['Jeneratör ayarı', 'Dalganın en alt değeri', 'En üst değeri'], rows: [['Genlik 2 V, kayma 0 V', '−2 V', '+2 V'], ['Genlik 2 V, kayma 2 V', '0 V', '4 V'], ['Genlik 1 V, kayma 1,5 V', '0,5 V', '2,5 V']] } },
        { p: 'Gerçek jeneratörlerin tipik **50 Ω çıkış direnci** vardır; yük bağlanınca bu iç direnç ile yük bir gerilim bölücü oluşturur, ekrandaki genlik ayarlanandan biraz küçük çıkar.' },
        { box: 'mistake', text: '**Genliği tepe-tepe sanmak:** 3 V genlik, ekranda 6 V yükseklik demektir. **Periyodu tepeden çukura ölçmek:** bu yalnızca yarım periyottur. **GND klipsini rastgele bağlamak:** masaüstü osiloskopların toprak klipsi çoğu zaman şebeke toprağına bağlıdır; yanlış noktaya takılırsa kısa devre oluşturabilir.' },
      ],
      questions: [
        {
          kind: 'kavram',
          diff: 1,
          q: 'Osiloskobun yatay ve dikey eksenleri neyi gösterir? Osiloskop, multimetrenin veremediği hangi bilgileri verir?',
          solution: [
            'Yatay eksen **zaman**dır (zaman/bölme ayarı), dikey eksen **gerilim**dir (V/bölme ayarı).',
            'Multimetre tek bir sayı (DC değer ya da AC’de RMS) gösterir. Osiloskop ise dalganın **biçimini** (sinüs, kare…), **periyot ve frekansını**, **tepe ve tepe-tepe değerini**, DC kaymayı, gürültüyü ve kısa süreli olayları (darbeler, dalgalanma) gösterir.',
            'Beklenen ana noktalar: eksenlerin anlamı ve en az iki ek bilgi (dalga biçimi, frekans, tepe değer, kısa olaylar).',
          ],
          answer: 'Yatay = zaman, dikey = gerilim; osiloskop dalga biçimini, periyodu/frekansı ve tepe değerleri gösterir.',
        },
        {
          kind: 'hesap',
          diff: 1,
          q: `Osiloskopta bir dalganın bir periyodu ${O_DIV} bölme kaplıyor; zaman/bölme ayarı ${fmt(O_TDIV, 1)} ms. Periyot ve frekans nedir?`,
          given: [`${O_DIV} bölme`, `${fmt(O_TDIV, 1)} ms/bölme`],
          solution: [
            `T = ${O_DIV} × ${fmt(O_TDIV, 1)} ms = ${fmt(O_T, 0)} ms = 0,002 s.`,
            `f = 1 / T = 1 / 0,002 = ${fmt(O_F, 0)} Hz.`,
          ],
          answer: `T = ${fmt(O_T, 0)} ms, f = ${fmt(O_F, 0)} Hz`,
          verify: [[O_F, 1 / 0.002, 0.001]],
        },
        {
          kind: 'hesap',
          diff: 1,
          q: `Dikey ayar ${O_VDIV} V/bölme. Bir sinüsün en alt ve en üst noktası arası ${fmt(O_DY, 1)} bölme. Vpp, Vp ve RMS değeri nedir?`,
          given: [`${O_VDIV} V/bölme`, `Yükseklik ${fmt(O_DY, 1)} bölme`],
          solution: [
            `Vpp = ${fmt(O_DY, 1)} × ${O_VDIV} V = ${fmt(O_VPP, 1)} V.`,
            `Vp = Vpp / 2 = ${fmt(O_VP, 1)} V.`,
            `V_RMS = Vp / √2 ≈ ${fmt(O_RMS)} V (sinüs olduğu için).`,
          ],
          answer: `Vpp = ${fmt(O_VPP, 1)} V, Vp = ${fmt(O_VP, 1)} V, V_RMS ≈ ${fmt(O_RMS)} V`,
          verify: [[O_RMS, 2.404, 0.001]],
        },
        {
          kind: 'hesap',
          diff: 2,
          q: `Zaman/bölme ${fmt(O_TDIV, 1)} ms iken ekranda 500 Hz’lik bir sinüsün 2,5 periyodu görünüyor. Frekans ${O2_F} Hz’e çıkarılırsa, aynı ayarda ekranda kaç periyot görünür?`,
          given: [`${fmt(O_TDIV, 1)} ms/bölme, 10 bölme`, `f = ${O2_F} Hz`],
          solution: [
            `Ekranın toplam süresi: 10 × ${fmt(O_TDIV, 1)} ms = ${fmt(10 * O_TDIV, 0)} ms.`,
            `${O2_F} Hz’in periyodu: 1 / ${O2_F} = 1 ms.`,
            `Periyot sayısı: ${fmt(10 * O_TDIV, 0)} / 1 = ${fmt(O2_N, 0)}.`,
          ],
          answer: `${fmt(O2_N, 0)} periyot`,
          verify: [[O2_N, 2.5 * (O2_F / 500), 0.001]],
        },
        {
          kind: 'hesap',
          diff: 2,
          q: `${O3_F} Hz’lik bir sinyali incelemek istiyorsun. Zaman/bölmeyi ${O3_TDIV} ms ya da 2 ms yapabilirsin. Her ayarda ekranda kaç periyot görünür? Hangisi “2–3 periyot” kuralına uyar?`,
          given: [`f = ${O3_F} Hz`, 'Yatayda 10 bölme'],
          solution: [
            `Periyot: T = 1 / ${O3_F} = ${fmt(O3_T, 0)} ms.`,
            `${O3_TDIV} ms/bölme: ekran ${10 * O3_TDIV} ms → ${10 * O3_TDIV} / ${fmt(O3_T, 0)} = ${fmt(O3_N, 0)} periyot.`,
            `2 ms/bölme: ekran 20 ms → 20 / ${fmt(O3_T, 0)} = ${fmt(O3_N2, 0)} periyot.`,
            `Kurala uyan ${O3_TDIV} ms/bölme’dir (${fmt(O3_N, 0)} periyot); 2 ms’de dalgalar daha sık görünür ama ölçüm yine yapılabilir.`,
          ],
          answer: `${O3_TDIV} ms/bölme → ${fmt(O3_N, 0)} periyot (uygun); 2 ms/bölme → ${fmt(O3_N2, 0)} periyot`,
          verify: [[O3_N, 2, 0.001], [O3_N2, 4, 0.001]],
        },
        {
          kind: 'hesap',
          diff: 2,
          q: `Jeneratör önce **kare dalga, genlik ${O4_AMP} V, DC kayma ${O4_OFF} V**; sonra **sinüs, genlik ${O5_AMP} V, DC kayma ${fmt(O5_OFF, 1)} V** ayarlanıyor. Her iki durumda dalganın en düşük, en yüksek ve ortalama değeri nedir?`,
          solution: [
            'Dalga, kayma değeri etrafında ± genlik kadar salınır: en alt = kayma − genlik, en üst = kayma + genlik. Simetrik dalgada ortalama = kayma.',
            `Kare: en alt ${O4_OFF} − ${O4_AMP} = ${O4_OFF - O4_AMP} V, en üst ${O4_OFF + O4_AMP} V, ortalama ${O4_OFF} V. Bu 0–4 V dalga bir mantık devresine saat sinyali olarak verilebilir.`,
            `Sinüs: en alt ${fmt(O5_OFF - O5_AMP, 1)} V, en üst ${fmt(O5_OFF + O5_AMP, 1)} V, ortalama ${fmt(O5_OFF, 1)} V.`,
            'DC kayma frekansı ve dalga biçimini değiştirmez; yalnızca dalgayı dikeyde taşır.',
          ],
          answer: `Kare: 0 V – ${O4_OFF + O4_AMP} V (ort. ${O4_OFF} V); sinüs: ${fmt(O5_OFF - O5_AMP, 1)} V – ${fmt(O5_OFF + O5_AMP, 1)} V (ort. ${fmt(O5_OFF, 1)} V)`,
          verify: [[O5_OFF + O5_AMP, 2.5, 0.001], [O4_OFF + O4_AMP, 4, 0.001]],
        },
        {
          kind: 'hesap',
          diff: 3,
          q: `Jeneratör ${G_AMP} V genlikli sinüse ayarlı ve ${G_RS} Ω çıkış direncine sahip. Çıkışa ${G_RL / 1000} kΩ yük bağlanınca osiloskop yükün uçlarında kaç Vpp gösterir? Neden ayarlanan değerden farklıdır?`,
          given: [`Genlik (yüksüz) ${G_AMP} V`, `R_iç = ${G_RS} Ω`, `R_yük = ${G_RL} Ω`],
          hint: 'İç direnç ile yük bir gerilim bölücü oluşturur.',
          solution: [
            `Yüksüz tepe-tepe: 2 × ${G_AMP} = ${2 * G_AMP} V.`,
            `Gerilim bölücü: V_yük = V · R_yük / (R_iç + R_yük) = ${2 * G_AMP} × ${G_RL} / ${G_RS + G_RL}.`,
            `V_yük ≈ ${fmt(G_VPP)} Vpp.`,
            `Fark: ${fmt(2 * G_AMP - G_VPP)} V iç dirençte düşer. Yük direnci küçüldükçe kayıp artar; bu yüzden ölçülen genlik ayarlanandan biraz düşük çıkar.`,
          ],
          answer: `≈ ${fmt(G_VPP)} Vpp`,
          verify: [[G_VPP, 2 * G_AMP - (2 * G_AMP * G_RS) / (G_RS + G_RL), 0.001]],
        },
        {
          kind: 'yorum',
          diff: 2,
          q: 'Osiloskobu bir sinyale bağladın. (a) Ekran onlarca sık dalgayla dolu, tek bir dalga seçilemiyor. (b) Ekranda dalganın yalnızca eğri bir parçası görünüyor, tam periyot yok. Her durumda hangi ayarı nasıl değiştirirsin?',
          solution: [
            '(a) Ekrana çok periyot sığmış: zaman/bölme **çok büyük**. Zaman/bölmeyi **küçült** (ör. 10 ms → 0,5 ms) ki her periyot daha çok bölme kaplasın.',
            '(b) Bir periyot ekrandan uzun: zaman/bölme **çok küçük**. Zaman/bölmeyi **büyüt**.',
            'Hedef: ekranda 2–3 tam periyot. Dalga dikeyde çok küçük ya da ekrandan taşıyorsa V/bölme ayarı da düzeltilir.',
            'Beklenen ana noktalar: doğru düğme (zaman/bölme), doğru yön (küçült/büyüt) ve gerekçesi.',
          ],
          answer: '(a) zaman/bölmeyi küçült, (b) zaman/bölmeyi büyüt; hedef 2–3 periyot.',
        },
        {
          kind: 'kavram',
          diff: 2,
          q: 'DC kayma (offset) nedir? Osiloskopta nasıl görünür? 0–4 V arasında salınan bir kare dalga neden dijital devreler için ±2 V’luk kare dalgadan daha kullanışlıdır?',
          solution: [
            'DC kayma, dalgaya sabit bir DC gerilim eklemektir: v(t) = kayma + genlik · (dalga). Osiloskopta dalganın tamamı dikeyde yukarı (ya da aşağı) taşınır; biçim, genlik ve frekans aynı kalır.',
            '±2 V kare dalga negatif gerilime iner. 5 V ile beslenen bir mantık entegresi negatif giriş gerilimine dayanıklı değildir; ayrıca +2 V’u güvenilir biçimde “1” saymayabilir.',
            '0–4 V kare dalga ise 0 V’ta açıkça “0”, 4 V’ta açıkça “1” olur: saat sinyali olarak kullanılabilir.',
            'Beklenen ana noktalar: kaymanın tanımı, dikey öteleme, negatif gerilimin mantık girişlerine uygun olmaması.',
          ],
          answer: 'Kayma dalgayı dikeyde öteler; 0–4 V kare dalga negatif gerilim içermediği ve iki seviyesi net olduğu için mantık girişine uygundur.',
        },
        {
          kind: 'yorum',
          diff: 3,
          q: `Bir öğrenci sinüsün tepesinden bir sonraki çukuruna kadar olan süreyi ${W_HALF} ms ölçüp “periyot ${W_HALF} ms, frekans 1 kHz” diyor. Ölçümü yorumla, doğru frekansı bul ve doğru ölçüm yöntemini anlat.`,
          solution: [
            'Tepeden çukura geçen süre **yarım periyottur**, tam periyot değil.',
            `Doğru periyot: T = 2 × ${W_HALF} ms = ${W_T} ms → f = 1 / 0,002 = ${fmt(W_F, 0)} Hz. Öğrenci frekansı 2 kat büyük bulmuş.`,
            'Doğru yöntem: dalganın **aynı yönde aynı seviyeden** geçtiği iki ardışık noktayı seç (ör. tepeden bir sonraki tepeye ya da sıfırı aşağıdan yukarı kestiği iki ana). Daha hassas ölçüm için birkaç periyodu ölçüp periyot sayısına böl.',
          ],
          answer: `Yarım periyot ölçülmüş; T = ${W_T} ms, f = ${fmt(W_F, 0)} Hz.`,
          verify: [[W_F, 500, 0.001]],
        },
        {
          kind: 'tasarim',
          diff: 3,
          q: 'Frekansı 2 kHz ile 20 kHz arasında bir yerde olduğu bilinen, tepe değeri yaklaşık 5 V olan bilinmeyen bir sinyali ölçeceksin. Osiloskobun V/bölme ve zaman/bölme ayarlarını nasıl seçersin? Adım adım bir ölçüm planı yaz ve gerekçelendir.',
          solution: [
            'Dikey: Vpp ≈ 10 V. Ekranın dikeyde 8 bölmesi varsa 2 V/bölme ile dalga 5 bölme kaplar: büyük ama taşmaz. 1 V/bölme taşar (10 bölme), 5 V/bölme dalgayı çok küçültür.',
            'Yatay: periyot 0,5 ms (2 kHz) ile 50 µs (20 kHz) arasındadır. Önce **0,1 ms/bölme** ile başla: ekran 1 ms; 2 kHz’te 2, 20 kHz’te 20 periyot görünür.',
            'Dalgayı gördükten sonra zaman/bölmeyi ekranda 2–3 periyot kalacak şekilde ayarla (ör. 10 kHz için 20 µs/bölme ≈ 2 periyot).',
            'Periyodu birkaç dalga üzerinden ölç, f = 1/T ile frekansı, Vpp’den tepe ve RMS değeri hesapla. GND klipsini sinyal kaynağının toprağına bağla.',
            'Değerlendirme: dikey ayarın taşmadan büyük görüntü vermesi, yatayda kaba ayardan inceye gidilmesi ve 2–3 periyot hedefi gerekçelendirilmeli.',
          ],
          answer: '2 V/bölme; önce 0,1 ms/bölme ile kaba bakış, sonra 2–3 periyot görünecek şekilde inceltme.',
        },
      ],
    },

    // ================================================================ 5.3
    {
      id: 'l5-dogrultma',
      intro: [
        { h: 'Şebekeden DC güç kaynağına' },
        { p: 'Klasik bir adaptör dört aşamadan oluşur: **trafo** (gerilimi düşürür ve şebekeden yalıtır) → **doğrultucu** (AC’yi tek yönlüye çevirir) → **filtre kondansatörü** (dalgalanmayı azaltır) → isteğe bağlı **regülatör** (çıkışı sabitler, ör. 7805).' },
        { h: 'Trafo: sarım oranı' },
        { formula: 'V_s / V_p = N_s / N_p', where: '**V_p, V_s**: birincil (primer) ve ikincil (sekonder) RMS gerilimler; **N_p, N_s**: sarım sayıları. Trafo yalnızca **değişen** akımla çalışır; DC’de manyetik akı değişmediği için ikincilde gerilim oluşmaz.' },
        { h: 'Doğrultma ve filtre' },
        { p: '**Köprü doğrultucu** dört diyottan oluşur. Her yarım dalgada iki diyot iletir ve akımı yüke hep aynı yönde gönderir; çıkışta frekansı **2f = 100 Hz** olan tümsekler oluşur. Akım her an iki diyottan geçtiği için yaklaşık **2 × 0,7 = 1,4 V** kayıp olur.' },
        { p: '**Filtre kondansatörü** tepe değerine kadar dolar; tepeler arasında yükü besleyerek biraz boşalır. Bu iniş-çıkışa **dalgalanma (ripple)** denir. Boşalma yaklaşık yarım periyot (1 / 2f) sürer; bu sürede yük akımının taşıdığı yük kondansatör gerilimini ΔV kadar düşürür.' },
        { formula: 'V_DC ≈ V_s · √2 − 2 · 0,7 V        ΔV ≈ I_yük / (2 · f · C)', where: '**I_yük**: yük akımı (A); **f**: şebeke frekansı (Hz); **C**: filtre kondansatörü (F); **ΔV**: tepe-tepe dalgalanma (V). Yarım dalga doğrultmada boşalma tam periyot sürer: ΔV ≈ I / (f · C).' },
        { fig: plot({ series: [{ fn: rect, label: 'Doğrultulmuş (filtresiz)', color: '#94a3b8' }, { pts: FILT_PTS, label: 'Filtreli (100 mA, 470 µF)' }], x0: 0, x1: 40, y0: 0, y1: 18, xlabel: 'Zaman (ms)', ylabel: 'Gerilim (V)' }), caption: '12 V RMS trafo, köprü doğrultucu: filtresiz çıkış 100 Hz tümsekler; kondansatörle çıkış tepe değere yakın, küçük testere dişli bir DC olur (çizim 100 mA yük ve 470 µF içindir; ΔV ≈ 2 V).' },
        { table: { head: ['C (µF)', `ΔV (I = ${fmt(R_I * 1000, 0)} mA, 50 Hz)`], rows: [[470, `${fmt(R_DV1)} V`], [47, `${fmt(R_DV2)} V`], [2200, `${fmt(ripple(R_I, 2200e-6), 3)} V`]] } },
        { box: 'mistake', text: '**Filtre çıkışını trafonun RMS değeriyle karıştırmak:** 12 V trafodan filtreden sonra 12 V değil, ≈ 15,6 V DC alınır. **Elektrolitik kondansatörü ters takmak** ya da dayanma gerilimini tepe değerin altında seçmek kondansatörü patlatır; şebekenin %10 yükselebileceğini de hesaba kat.' },
        { box: 'warn', text: 'Trafonun primer tarafı şebeke gerilimindedir. Büyük filtre kondansatörleri fiş çekildikten sonra da yüklü kalabilir.' },
      ],
      questions: [
        {
          kind: 'kavram',
          diff: 1,
          q: 'Trafo DC ile çalışır mı? Bir trafonun girişine 12 V’luk akü bağlarsak ikincilde ne görürüz? Nedenini açıkla.',
          solution: [
            'Trafo **elektromanyetik indüksiyon** ile çalışır: birincil sargıdaki akım **değiştikçe** çekirdekteki manyetik akı değişir ve bu değişim ikincilde gerilim indükler.',
            'DC’de akım sabittir, akı değişmez: ikincilde (bağlantı anındaki kısa bir darbe dışında) gerilim oluşmaz.',
            'Ayrıca birincil sargının DC direnci çok küçüktür; aküden büyük akım çekilir, sargı ısınır ve zarar görebilir.',
            'Beklenen ana noktalar: değişen akı gereksinimi, DC’de sıfır çıkış, aşırı akım tehlikesi.',
          ],
          answer: 'Hayır. Değişmeyen akı gerilim indüklemez; ikincil ≈ 0 V, birincil aşırı akım çeker.',
        },
        {
          kind: 'hesap',
          diff: 1,
          q: `Bir trafo ${T_VP} V’u ${T_VS} V’a düşürüyor. Sarım oranı N_s / N_p nedir? Birincilde ${T_NP} sarım varsa ikincilde kaç sarım vardır?`,
          given: [`V_p = ${T_VP} V`, `V_s = ${T_VS} V`, `N_p = ${T_NP}`],
          solution: [
            `N_s / N_p = V_s / V_p = ${T_VS} / ${T_VP} ≈ ${fmt(T_RATIO, 4)}.`,
            `N_s = ${T_NP} × ${fmt(T_RATIO, 4)} = ${fmt(T_NS, 0)} sarım.`,
          ],
          answer: `Oran ≈ ${fmt(T_RATIO, 4)} (yaklaşık 1/19,2); N_s = ${fmt(T_NS, 0)}`,
          verify: [[T_NS, 60, 0.001]],
        },
        {
          kind: 'hesap',
          diff: 1,
          q: `İkincili ${T_VS} V RMS olan trafo, köprü doğrultucu ve büyük bir filtre kondansatörüyle kullanılıyor. Hafif yükte kondansatör yaklaşık kaç volta dolar?`,
          given: [`V_s = ${T_VS} V RMS`, 'Diyot başına ≈ 0,7 V'],
          solution: [
            `Tepe değer: ${T_VS} × √2 ≈ ${fmt(R_VPK)} V.`,
            'Köprüde akım her an iki diyottan geçer: 2 × 0,7 = 1,4 V kayıp.',
            `V_DC ≈ ${fmt(R_VPK)} − 1,4 ≈ ${fmt(R_VDC)} V.`,
          ],
          answer: `≈ ${fmt(R_VDC, 1)} V`,
          verify: [[R_VDC, 15.57, 0.001]],
        },
        {
          kind: 'hesap',
          diff: 2,
          q: `Köprü doğrultucunun çıkışındaki ${fmt(R_C1 * 1e6, 0)} µF kondansatörden yük ${fmt(R_I * 1000, 0)} mA çekiyor (50 Hz şebeke). Tepe-tepe dalgalanma yaklaşık kaç volttur?`,
          given: [`I = ${fmt(R_I * 1000, 0)} mA`, `C = ${fmt(R_C1 * 1e6, 0)} µF`, 'f = 50 Hz'],
          solution: [
            'Tam dalga doğrultmada kondansatör her 1 / (2f) = 10 ms’de bir yeniden dolar.',
            `ΔV ≈ I / (2fC) = ${R_I} / (2 × 50 × ${R_C1}).`,
            `ΔV ≈ ${fmt(R_DV1)} V.`,
          ],
          answer: `≈ ${fmt(R_DV1)} V`,
          verify: [[R_DV1, (R_I * 0.01) / R_C1, 0.001]],
        },
        {
          kind: 'hesap',
          diff: 2,
          q: `Aynı devrede (${fmt(R_I * 1000, 0)} mA, 50 Hz) kondansatör ${fmt(R_C2 * 1e6, 0)} µF’a düşürülürse dalgalanma kaç volt olur? Öncekine göre kaç kat değişti?`,
          given: [`C = ${fmt(R_C2 * 1e6, 0)} µF`],
          solution: [
            `ΔV ≈ ${R_I} / (2 × 50 × ${R_C2}) ≈ ${fmt(R_DV2, 1)} V.`,
            `Oran: ${fmt(R_DV2, 2)} / ${fmt(R_DV1, 2)} = ${fmt(R_DV2 / R_DV1, 0)}. ΔV ∝ 1/C olduğundan kapasite 10 kat azalınca dalgalanma 10 kat artar.`,
            `${fmt(R_VDC, 1)} V’luk çıkışta ${fmt(R_DV2, 1)} V dalgalanma kabul edilemez: güç kaynaklarında yüzlerce–binlerce µF kullanılır.`,
          ],
          answer: `≈ ${fmt(R_DV2, 1)} V, 10 kat`,
          verify: [[R_DV2 / R_DV1, 10, 0.001]],
        },
        {
          kind: 'turetme',
          diff: 2,
          q: 'Tam dalga doğrultucunun filtre kondansatöründeki dalgalanma için ΔV ≈ I / (2fC) bağıntısını, kondansatörün yük–gerilim ilişkisinden yola çıkarak türet. Hangi yaklaşımları yaptığını belirt.',
          solution: [
            'Kondansatörde Q = C · V, dolayısıyla gerilimdeki değişim ΔV = ΔQ / C.',
            'Tepeler arasında kondansatör yükü tek başına besler; yük akımı I yaklaşık sabit kabul edilirse kaybedilen yük ΔQ = I · Δt.',
            'Tam dalga doğrultmada tepeler 1 / (2f) aralıkla gelir. Boşalma süresi yaklaşık bu kadardır (dolma süresi kısa kabul edilir): Δt ≈ 1 / (2f).',
            'Yerine koy: ΔV = I · Δt / C ≈ I / (2fC).',
            'Yaklaşımlar: (1) dalgalanma küçük, yük akımı sabit; (2) dolma anı çok kısa, boşalma tüm yarım periyot sürer. Bu yüzden formül gerçek değeri biraz büyük tahmin eder (güvenli tarafta kalır).',
          ],
          answer: 'ΔV = ΔQ / C = I · Δt / C, Δt ≈ 1/(2f) → ΔV ≈ I / (2fC).',
        },
        {
          kind: 'kavram',
          diff: 2,
          q: 'Köprü doğrultucuda dört diyot nasıl çalışır? Pozitif ve negatif yarım dalgada akımın yolunu anlat. Çıkıştaki kayıp neden 1,4 V’tur ve çıkış tümseklerinin frekansı nedir?',
          solution: [
            'Pozitif yarım dalgada trafonun üst ucu pozitiftir: akım bir diyottan geçip yüke girer, yükün öteki ucundan karşı köşedeki diyotla trafonun alt ucuna döner. Diğer iki diyot ters kutuplanmıştır.',
            'Negatif yarım dalgada trafonun alt ucu pozitif olur: bu kez öteki diyot çifti iletir. Akım yine yükten **aynı yönde** geçer.',
            'Her an seri iki diyot ilettiği için kayıp ≈ 2 × 0,7 = 1,4 V’tur.',
            'Her yarım dalga bir tümsek verdiğinden çıkış frekansı 2f’dir: 50 Hz şebekede 100 Hz.',
            'Beklenen ana noktalar: iki diyot çiftinin sırayla iletmesi, yükte aynı yön, 1,4 V kaybın nedeni, 100 Hz.',
          ],
          answer: 'Her yarım dalgada karşılıklı iki diyot iletir; yükte akım hep aynı yönde; kayıp 2 × 0,7 V; çıkış 100 Hz.',
        },
        {
          kind: 'yorum',
          diff: 2,
          q: 'Etiketinde “12 V” yazan bir trafo + köprü + kondansatörlü adaptörün çıkışını yüksüzken ölçüyorsun: multimetre (DC) 15,5 V gösteriyor. Arkadaşın “adaptör bozuk, 12 V olmalıydı” diyor. Ölçümü yorumla. Yük bağlanınca ne beklersin?',
          solution: [
            'Trafo etiketindeki 12 V, ikincilin **RMS** değeridir. Kondansatör tepe değere dolar: 12 · √2 − 1,4 ≈ 15,6 V. Ölçüm beklenenle uyumludur, adaptör sağlamdır.',
            'Yük bağlanınca: kondansatör tepeler arasında boşalır (ortalama gerilim dalgalanmanın yaklaşık yarısı kadar düşer); trafonun sargı direnci ve diyot gerilimleri de akımla artar. Çıkış 15,5 V’un altına iner.',
            'Kararlı bir gerilim gerekiyorsa çıkışa regülatör (ör. 7805 ile 5 V) eklenir.',
          ],
          answer: 'Normal: filtre tepe değere (≈ 15,6 V) dolar; yük altında gerilim düşer ve dalgalanır.',
          verify: [[R_VDC, 15.57, 0.002]],
        },
        {
          kind: 'hesap',
          diff: 3,
          q: `Aynı ${fmt(R_C1 * 1e6, 0)} µF kondansatör ve ${fmt(R_I * 1000, 0)} mA yük, köprü yerine **tek diyotlu yarım dalga** doğrultucuyla kullanılsaydı dalgalanma kaç volt olurdu? Neden?`,
          given: [`I = ${fmt(R_I * 1000, 0)} mA`, `C = ${fmt(R_C1 * 1e6, 0)} µF`, 'f = 50 Hz'],
          solution: [
            'Yarım dalgada yalnızca pozitif yarım dalgalar geçer; kondansatör her **tam periyotta** (20 ms) bir dolar.',
            `ΔV ≈ I / (f · C) = ${R_I} / (50 × ${R_C1}) ≈ ${fmt(R_DV_HALF)} V.`,
            `Köprüdeki ${fmt(R_DV1)} V’un iki katıdır. Yarım dalganın tek kazancı kaybın tek diyotta (1,4 V yerine 0,7 V) kalmasıdır; buna karşılık dalgalanma iki katına çıkar ve trafo verimsiz kullanılır. Bu yüzden güç kaynaklarında köprü tercih edilir.`,
          ],
          answer: `≈ ${fmt(R_DV_HALF)} V (köprünün 2 katı)`,
          verify: [[R_DV_HALF, 2 * R_DV1, 0.001]],
        },
        {
          kind: 'hesap',
          diff: 3,
          q: `Bir kaynakta ${S_I * 1000} mA yük akımında dalgalanmanın en çok ${S_DV} V olması isteniyor (50 Hz, köprü). En az kaç µF kondansatör gerekir? 6800 µF seçilirse dalgalanma ne olur?`,
          given: [`I = ${S_I} A`, `ΔV ≤ ${S_DV} V`, 'f = 50 Hz'],
          solution: [
            'ΔV ≈ I / (2fC) → C ≥ I / (2f · ΔV).',
            `C ≥ ${S_I} / (2 × 50 × ${S_DV}) = ${fmt(S_C * 1e6, 0)} µF.`,
            `Standart değer 6800 µF: ΔV ≈ ${S_I} / (100 × 0,0068) ≈ ${fmt(S_DV_STD)} V.`,
          ],
          answer: `En az ${fmt(S_C * 1e6, 0)} µF; 6800 µF ile ΔV ≈ ${fmt(S_DV_STD)} V`,
          verify: [[S_C * 1e6, 5000, 0.001], [S_DV_STD, 0.7353, 0.001]],
        },
        {
          kind: 'yorum',
          diff: 3,
          q: '12 V RMS trafolu köprü doğrultucuda filtre için 16 V’luk bir elektrolitik kondansatör kullanılması öneriliyor. Bu seçimi değerlendir; şebeke geriliminin %10 yükselebileceğini hesaba kat.',
          solution: [
            `Normal şebekede yüksüz çıkış ≈ ${fmt(R_VDC)} V; 16 V’a çok yakın.`,
            `Şebeke %10 yükselirse ikincil de %10 yükselir (${fmt(T_VS * MAINS_TOL, 1)} V RMS): ${fmt(T_VS * MAINS_TOL, 1)} · √2 − 1,4 ≈ ${fmt(R_VMAX, 1)} V.`,
            'Bu değer 16 V dayanma gerilimini aşar; kondansatör ısınır, şişer ya da patlar. Ayrıca güvenlik payı yoktur.',
            'Doğru seçim: 25 V’luk kondansatör (dayanma gerilimi, en kötü tepe değerin rahatça üstünde, tipik olarak %20–50 pay).',
          ],
          answer: `Uygun değil: en kötü durumda ≈ ${fmt(R_VMAX, 1)} V > 16 V; 25 V’luk seçilmeli.`,
          verify: [[R_VMAX, 13.2 * SQ2 - 1.4, 0.001]],
        },
        {
          kind: 'tasarim',
          diff: 3,
          q: `7805 regülatörüyle ${fmt(P_I * 1000, 0)} mA verebilen 5 V’luk bir kaynak tasarlayacaksın. Elinde ${P_VS} V RMS trafo ve ${fmt(P_C * 1e6, 0)} µF kondansatör var. 7805’in düzgün çalışması için girişinin çıkıştan en az yaklaşık ${P_DROP} V yüksek kalması gerekir. Tasarım uygun mu? Regülatörde harcanan gücü tahmin et ve ne önerirsin?`,
          given: [`V_s = ${P_VS} V RMS`, `C = ${fmt(P_C * 1e6, 0)} µF`, `I = ${fmt(P_I * 1000, 0)} mA`, `7805: V_giriş ≥ 5 + ${P_DROP} V`],
          solution: [
            `Filtre tepe gerilimi: ${P_VS} · √2 − 1,4 ≈ ${fmt(P_VPK)} V.`,
            `Dalgalanma: ΔV ≈ ${P_I} / (100 × ${P_C}) ≈ ${fmt(P_DV)} V → en düşük giriş ≈ ${fmt(P_VMIN)} V.`,
            `Gereken en düşük giriş 5 + ${P_DROP} = ${5 + P_DROP} V; ${fmt(P_VMIN)} V > ${5 + P_DROP} V olduğundan regülatör dalgalanmanın dibinde bile çalışır. Tasarım uygundur.`,
            `Ortalama giriş ≈ ${fmt(P_VAVG)} V; regülatör gücü P ≈ (${fmt(P_VAVG)} − 5) × ${P_I} ≈ ${fmt(P_PREG, 1)} W. Bu güçte 7805 soğutucu ister.`,
            'Öneriler: 7805’e soğutucu tak; kondansatör ≥ 16 V (tercihen 25 V) olsun; regülatörün giriş ve çıkışına üreticinin önerdiği küçük kondansatörleri ekle. Değerlendirmede beklenen: en düşük gerilim kontrolü, güç kaybı ve soğutma gerekçesi.',
          ],
          answer: `Uygun: en düşük giriş ≈ ${fmt(P_VMIN, 1)} V > 7 V; regülatörde ≈ ${fmt(P_PREG, 1)} W → soğutucu gerekli.`,
          verify: [[P_VMIN, 9.97, 0.002], [P_PREG, 1.69, 0.01]],
        },
      ],
    },

    // ================================================================ 5.4
    {
      id: 'l5-filtre',
      intro: [
        { h: 'Kondansatörün AC direnci: reaktans' },
        { p: 'Kondansatör DC’yi (dolduktan sonra) geçirmez, ama değişen gerilimde sürekli dolup boşalarak akım geçirir. Bu “frekansa bağlı direnç” **kapasitif reaktans** X_C ile ifade edilir: frekans yükseldikçe küçülür.' },
        { formula: 'X_C = 1 / (2π · f · C)', where: '**X_C**: reaktans (Ω); **f**: frekans (Hz); **C**: kapasite (F). Örnek: 0,1 µF, 1 kHz’te ≈ 1,59 kΩ; 50 Hz’te ≈ 31,8 kΩ.' },
        { h: 'Alçak geçiren RC filtre' },
        { p: 'Giriş → seri **R** → çıkış, çıkıştan toprağa **C**. Düşük frekansta X_C büyüktür, çıkış girişe yakındır; yüksek frekansta X_C küçülür, C sinyali toprağa “kısa devre eder”, çıkış küçülür. R ile C yer değiştirirse (seri C, toprağa R) **yüksek geçiren** filtre elde edilir.' },
        { formula: 'f_c = 1 / (2π · R · C)        |Vç / Vg| = 1 / √(1 + (f / f_c)²)', where: '**f_c**: kesim frekansı; bu frekansta X_C = R olur, çıkış girişin 1/√2 ≈ 0,707’sidir (−3 dB) ve 45° geride kalır. f ≫ f_c için oran ≈ f_c / f: frekans 10 kat artınca çıkış 10 kat azalır (−20 dB/dekad).' },
        { formula: 'Kazanç (dB) = 20 · log₁₀(Vç / Vg)', where: 'Gerilim oranı için 20·log, güç oranı için 10·log kullanılır. 0,707 → −3 dB, 0,5 → −6 dB, 0,1 → −20 dB, 0,01 → −40 dB.' },
        { fig: plot({ series: [{ fn: (lf) => dB(lp(10 ** lf, F_FC)), label: 'RC alçak geçiren (1 kΩ, 0,1 µF)' }], x0: 1, x1: 5, y0: -45, y1: 5, xlabel: 'log₁₀ f (f Hz cinsinden: 1 → 10 Hz, 5 → 100 kHz)', ylabel: 'Kazanç (dB)', hlines: [{ y: -3, label: '−3 dB' }], vlines: [{ x: Math.log10(F_FC), label: 'f_c' }] }), caption: `Bode genlik grafiği: f_c ≈ ${fmt(F_FC, 0)} Hz’e kadar düz, sonrasında dekad başına −20 dB.` },
        { table: { head: ['f / f_c', '|Vç/Vg|', 'dB'], rows: [0.1, 0.5, 1, 2, 10].map((r) => [fmt(r, 1), fmt(lp(r, 1), 3), fmtS(dB(lp(r, 1)), 1)]) } },
        { box: 'mistake', text: '**Kesim frekansını “sinyalin kesildiği yer” sanmak:** f_c’de çıkış hâlâ girişin %70’i kadardır. **R ve C gerilimlerini düz toplamak:** f_c’de ikisinde de girişin 0,707’si vardır; aralarında 90° faz farkı olduğu için toplam 1’i aşmış gibi görünür ama vektörel toplam girişe eşittir. **dB’de 10 ile 20’yi karıştırmak** da yaygındır.' },
        { box: 'life', text: 'Hoparlör ayırıcıları, ses kartı gürültü filtreleri, sensör okumalarında parazit temizliği ve Arduino PWM’ini analog gerilime çevirmek: hepsi RC filtredir.' },
      ],
      questions: [
        {
          kind: 'kavram',
          diff: 1,
          q: 'Kondansatör neden düşük frekanslı sinyallere büyük, yüksek frekanslı sinyallere küçük “direnç” gösterir? Kapasitif reaktans formülüyle açıkla.',
          solution: [
            'X_C = 1 / (2πfC): frekans payda olduğundan f büyüdükçe X_C küçülür.',
            'Fiziksel anlam: yavaş değişen gerilimde kondansatör dolup akımı durdurmaya fırsat bulur (DC’de tamamen keser). Hızlı değişen gerilimde dolmaya vakit bulamadan yön değişir; sürekli dolup boşalma akımı akar, kondansatör iletken gibi davranır.',
            'Beklenen ana noktalar: formüldeki ters orantı, DC’de sonsuz reaktans, yüksek frekansta küçük reaktans.',
          ],
          answer: 'X_C = 1/(2πfC) frekansla ters orantılı: yavaş sinyalde dolup akımı keser, hızlıda sürekli akım geçirir.',
        },
        {
          kind: 'hesap',
          diff: 1,
          q: '0,1 µF’lık kondansatörün 1 kHz’teki ve 50 Hz’teki reaktansını hesapla.',
          given: ['C = 0,1 µF = 10⁻⁷ F', 'f₁ = 1 kHz, f₂ = 50 Hz'],
          solution: [
            `1 kHz: X_C = 1 / (2π × 1000 × 10⁻⁷) ≈ ${fmt(X1K, 0)} Ω ≈ ${fmt(X1K / 1000)} kΩ.`,
            `50 Hz: X_C = 1 / (2π × 50 × 10⁻⁷) ≈ ${fmt(X50 / 1000, 1)} kΩ.`,
            'Frekans 20 kat azalınca reaktans 20 kat arttı.',
          ],
          answer: `1 kHz: ≈ ${fmt(X1K / 1000)} kΩ; 50 Hz: ≈ ${fmt(X50 / 1000, 1)} kΩ`,
          verify: [[X50 / X1K, 20, 0.001], [X1K, 1591.5, 0.001]],
        },
        {
          kind: 'hesap',
          diff: 1,
          q: 'R = 1 kΩ ve C = 0,1 µF ile kurulan alçak geçiren filtrenin kesim frekansı nedir?',
          given: ['R = 1 kΩ', 'C = 0,1 µF'],
          solution: [
            'f_c = 1 / (2πRC).',
            `RC = 1000 × 10⁻⁷ = 10⁻⁴ s → f_c = 1 / (2π × 10⁻⁴) ≈ ${fmt(F_FC, 0)} Hz.`,
          ],
          answer: `≈ ${fmt(F_FC, 0)} Hz (≈ 1,59 kHz)`,
          verify: [[F_FC, 10000 / PI2, 0.001]],
        },
        {
          kind: 'hesap',
          diff: 2,
          q: `Aynı filtreye (1 kΩ, 0,1 µF) 1 kHz’te 2 Vpp sinüs uygulanıyor. Çıkış kaç Vpp olur? Kazanç kaç dB’dir?`,
          given: ['f = 1 kHz', `f_c ≈ ${fmt(F_FC, 0)} Hz`, 'Vg = 2 Vpp'],
          solution: [
            `f / f_c = 1000 / ${fmt(F_FC, 0)} ≈ ${fmt(1000 / F_FC, 3)}.`,
            `|Vç/Vg| = 1 / √(1 + ${fmt(1000 / F_FC, 3)}²) ≈ ${fmt(G1K, 3)}.`,
            `Vç ≈ 2 × ${fmt(G1K, 3)} ≈ ${fmt(VOUT1K)} Vpp.`,
            `dB = 20 · log₁₀(${fmt(G1K, 3)}) ≈ ${fmtS(dB(G1K))} dB.`,
            `Denetim (empedansla): X_C ≈ ${fmt(X1K, 0)} Ω; oran = X_C / √(R² + X_C²) aynı sonucu verir.`,
          ],
          answer: `≈ ${fmt(VOUT1K)} Vpp, ≈ ${fmtS(dB(G1K), 1)} dB`,
          verify: [[G1K, viaX(1000, false), 0.001]],
        },
        {
          kind: 'hesap',
          diff: 2,
          q: 'Aşağıdaki gerilim oranlarını dB’ye çevir: 0,707; 0,1; 0,01. Tersinden: −6 dB hangi orandır?',
          solution: [
            'Gerilim oranı için dB = 20 · log₁₀(oran).',
            ...DB_RATIOS.map((r) => `${fmt(r, r < 0.1 ? 2 : r === 0.1 ? 1 : 3)} → 20 · log₁₀(${fmt(r, r < 0.1 ? 2 : r === 0.1 ? 1 : 3)}) ≈ ${fmtS(dB(r), 1)} dB.`),
            `−6 dB → oran = 10^(−6/20) ≈ ${fmt(DB6, 3)}, yaklaşık yarı.`,
          ],
          answer: `≈ −3 dB, −20 dB, −40 dB; −6 dB ≈ ${fmt(DB6, 2)} (yarı)`,
          verify: [[dB(0.1), -20, 0.001], [DB6, 0.5012, 0.001]],
        },
        {
          kind: 'hesap',
          diff: 2,
          q: `1 kΩ – 0,1 µF alçak geçiren filtreye 16 kHz sinyal uygulanıyor. Çıkış/giriş oranı ve kazanç (dB) nedir? “f ≫ f_c için oran ≈ f_c / f” yaklaşımıyla karşılaştır.`,
          given: ['f = 16 kHz', `f_c ≈ ${fmt(F_FC, 0)} Hz`],
          solution: [
            `f / f_c ≈ ${fmt(16000 / F_FC, 2)}.`,
            `Tam formül: 1 / √(1 + ${fmt(16000 / F_FC, 2)}²) ≈ ${fmt(G16K, 4)} → ${fmtS(dB(G16K), 1)} dB.`,
            `Yaklaşım: f_c / f ≈ ${fmt(F_FC / 16000, 4)}. Fark %1’in altında; f ≫ f_c olduğunda yaklaşım çok iyidir.`,
          ],
          answer: `≈ ${fmt(G16K, 3)} (≈ ${fmtS(dB(G16K), 0)} dB)`,
          verify: [[G16K, viaX(16000, false), 0.001], [G16K, F_FC / 16000, 0.01]],
        },
        {
          kind: 'kavram',
          diff: 2,
          q: 'Kesim frekansında alçak geçiren filtrenin direnci üzerinde de, kondansatörü üzerinde de girişin 0,707’si kadar gerilim ölçülür. 0,707 + 0,707 = 1,41 > 1 olduğuna göre bu, Kirchhoff’un gerilim yasasıyla çelişir mi? Açıkla.',
          solution: [
            'Çelişmez. AC’de gerilimler yalnızca büyüklükle değil **faz**la da ifade edilir.',
            'Seri devrede akım ortaktır. Direnç gerilimi akımla aynı fazdadır; kondansatör gerilimi akımdan 90° geridedir. İki gerilimin tepe anları farklı zamanlarda olur.',
            'Kirchhoff yasası **anlık** değerler için geçerlidir: her an v_R(t) + v_C(t) = v_g(t). Genlikler ise vektörel toplanır: √(0,707² + 0,707²) = 1.',
            'Beklenen ana noktalar: faz farkı (90°), anlık değerlerde KGY’nin geçerli olduğu, genliklerin vektörel (Pisagor) toplandığı.',
          ],
          answer: 'Çelişmez: VR ve VC arasında 90° faz farkı var; genlikler vektörel toplanır √(0,707² + 0,707²) = 1.',
        },
        {
          kind: 'yorum',
          diff: 2,
          q: 'Bir filtrenin Bode grafiğinden şunlar okunuyor: 100 Hz’te 0 dB, 1,6 kHz’te −3 dB, 16 kHz’te −20 dB, 160 kHz’te −40 dB. Bu filtre ne tür bir filtredir, kesim frekansı ve eğimi nedir? Hangi RC değerleriyle elde edilmiş olabilir?',
          solution: [
            'Düşük frekansta kazanç 0 dB (sinyal geçiyor), yüksek frekansta azalıyor: **alçak geçiren** filtre.',
            '−3 dB noktası kesim frekansıdır: f_c ≈ 1,6 kHz.',
            '16 kHz → 160 kHz (1 dekad) arasında −20 dB → −40 dB: eğim **−20 dB/dekad**, tek RC’li (birinci dereceden) filtreye özgüdür.',
            `f_c = 1/(2πRC) ≈ 1,6 kHz → RC ≈ 10⁻⁴ s; örneğin R = 1 kΩ, C = 0,1 µF (f_c ≈ ${fmt(F_FC, 0)} Hz) ya da R = 10 kΩ, C = 10 nF.`,
          ],
          answer: 'Birinci dereceden alçak geçiren; f_c ≈ 1,6 kHz; −20 dB/dekad; ör. 1 kΩ + 0,1 µF.',
        },
        {
          kind: 'hesap',
          diff: 3,
          q: `R ve C yer değiştirilerek yüksek geçiren filtre kuruluyor (seri 0,1 µF, toprağa 1 kΩ). ${HP_F1} Hz ve ${HP_F2 / 1000} kHz’te çıkış/giriş oranı nedir?`,
          given: ['R = 1 kΩ, C = 0,1 µF', `f_c ≈ ${fmt(F_FC, 0)} Hz`],
          hint: 'Çıkış artık direncin üzerinden alınıyor: oran = R / √(R² + X_C²).',
          solution: [
            'Yüksek geçirende oran = R / √(R² + X_C²) = (f/f_c) / √(1 + (f/f_c)²).',
            `${HP_F1} Hz: X_C ≈ ${fmt(xc(HP_F1, F_C), 0)} Ω → oran ≈ ${fmt(HP_G1, 3)} (${fmtS(dB(HP_G1), 1)} dB).`,
            `${HP_F2 / 1000} kHz: X_C ≈ ${fmt(xc(HP_F2, F_C), 0)} Ω → oran ≈ ${fmt(HP_G2, 3)} (${fmtS(dB(HP_G2), 1)} dB).`,
            'Kesimin altındaki frekans zayıflatıldı, üstündeki neredeyse olduğu gibi geçti: alçak geçirenin tersi.',
          ],
          answer: `${HP_F1} Hz: ≈ ${fmt(HP_G1, 2)}; ${HP_F2 / 1000} kHz: ≈ ${fmt(HP_G2, 2)}`,
          verify: [[HP_G1, viaX(HP_F1, true), 0.001], [HP_G2, viaX(HP_F2, true), 0.001]],
        },
        {
          kind: 'turetme',
          diff: 3,
          q: 'RC alçak geçiren filtrede çıkış/giriş oranının |Vç/Vg| = 1 / √(1 + (f/f_c)²) olduğunu göster. Buradan f = f_c’de oranın 1/√2 (−3 dB) olduğunu ve f_c = 1/(2πRC) bağıntısını çıkar.',
          solution: [
            'Seri devrede akım ortaktır: I. Direnç gerilimi I·R (akımla aynı fazda), kondansatör gerilimi I·X_C (akımdan 90° geride).',
            'İki gerilim 90° farklı olduğundan giriş genliği vektörel toplamdır: Vg = I · √(R² + X_C²).',
            'Çıkış kondansatörden alınır: Vç = I · X_C. Oran: Vç/Vg = X_C / √(R² + X_C²) = 1 / √(1 + (R / X_C)²).',
            'R / X_C = R · 2πfC = f / f_c olarak tanımlanırsa (yani f_c = 1/(2πRC)): oran = 1 / √(1 + (f/f_c)²).',
            'f = f_c’de X_C = R olur: oran = 1/√2 ≈ 0,707; 20·log₁₀(0,707) ≈ −3 dB. Çıkış gücü de (V²’ye bağlı) yarıya iner; bu yüzden “yarım güç noktası” da denir.',
          ],
          answer: 'Vç/Vg = X_C / √(R² + X_C²) = 1/√(1 + (2πfRC)²); X_C = R anında f = f_c = 1/(2πRC) ve oran 1/√2.',
          verify: [[lp(F_FC, F_FC), 1 / SQ2, 0.001]],
        },
        {
          kind: 'tasarim',
          diff: 3,
          q: `Arduino’nun ${PW_F} Hz PWM çıkışını ortalama bir DC gerilime çevirmek için RC alçak geçiren filtre tasarla. Kesim frekansını PWM frekansının en az 10’da biri seç, R = 10 kΩ al. C’yi hesapla, standart değer seç ve ${PW_F} Hz bileşeninin ne kadar zayıfladığını bul. Kesim frekansını çok düşük seçmenin bedeli nedir?`,
          given: [`f_PWM = ${PW_F} Hz`, 'R = 10 kΩ', 'f_c ≤ f_PWM / 10'],
          solution: [
            `Hedef: f_c ≤ ${PW_F} / 10 = ${fmt(PW_FC_T, 0)} Hz.`,
            `C = 1 / (2π · R · f_c) = 1 / (2π × 10 000 × ${fmt(PW_FC_T, 0)}) ≈ ${fmt(PW_CC * 1e6, 3)} µF → standart **0,33 µF**.`,
            `Gerçek kesim: f_c = 1 / (2π × 10 000 × 0,33 × 10⁻⁶) ≈ ${fmt(PW_FC, 1)} Hz.`,
            `${PW_F} Hz’te oran ≈ ${fmt(PW_G, 3)} (≈ ${fmtS(dB(PW_G), 0)} dB): PWM dalgalanması yaklaşık 10 kat bastırılır; ortalama (DC) değer olduğu gibi geçer.`,
            'Bedel: f_c ne kadar düşükse filtre o kadar **yavaş** tepki verir (zaman sabiti τ = RC). Daha iyi bastırma için C büyütülür ama çıkış yeni değere geç oturur; ayrıca 10 kΩ çıkış direnci yüzünden çıkışa düşük dirençli yük bağlanmamalı. Değerlendirmede: hesap doğruluğu, standart değer, hız–dalgalanma ödünleşimi.',
          ],
          answer: `C ≈ 0,33 µF (f_c ≈ ${fmt(PW_FC, 0)} Hz); ${PW_F} Hz bileşeni ≈ ${fmt(PW_G, 2)} katına iner; bedel yavaş tepki.`,
          verify: [[PW_G, PW_FC / PW_F, 0.01], [PW_CC * 1e6, 0.3248, 0.002]],
        },
        {
          kind: 'yorum',
          diff: 3,
          q: 'Bir öğrenci “1,59 kHz kesim frekanslı alçak geçiren filtre, 2 kHz’lik sinyali tamamen keser, 1 kHz’lik sinyali ise hiç değiştirmeden geçirir” diyor. Bu ifadeyi sayılarla değerlendir.',
          solution: [
            `1 kHz’te oran ≈ ${fmt(G1K, 2)}: sinyal **%${fmt((1 - G1K) * 100, 0)}** kadar zayıflar, yani “hiç değiştirmeden” değil.`,
            `2 kHz’te oran ≈ ${fmt(lp(2000, F_FC), 2)}: sinyalin yarısından fazlası geçer, “tamamen kesmek” söz konusu değil.`,
            'RC filtre yumuşak bir eğriyle zayıflatır: kesim frekansı bir sınır duvarı değil, −3 dB noktasıdır. Keskin ayrım için daha yüksek dereceli filtreler (art arda katlar) gerekir.',
          ],
          answer: `Yanlış: 1 kHz’te ≈ ${fmt(G1K, 2)}, 2 kHz’te ≈ ${fmt(lp(2000, F_FC), 2)} oranında geçer; geçiş yumuşaktır.`,
          verify: [[lp(2000, F_FC), viaX(2000, false), 0.001]],
        },
      ],
    },
  ],
};
