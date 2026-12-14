// Soru Bankası — Seviye 13: Lehim ve PCB (okul)
// Bütün sayılar aşağıdaki sabitlerden kodla hesaplanır. Lehim modeli sabitleri solder/joint.js ile aynıdır.
import { plot } from '../lessons/kit.js';
import { ALLOYS, BOARD_THERMAL, AMBIENT, FEED_RATE } from '../solder/joint.js';

const fmt = (x, d = 2) => x.toFixed(d).replace('.', ',').replace('-', '−');

// ---------------------------------------------------------------- lehim modeli
const MELT = ALLOYS.sn63.melt; // 183 °C
const MELT_SAC = ALLOYS.sac305.melt; // 217 °C
const AMB = AMBIENT; // 25 °C
const TAU_P = BOARD_THERMAL.perf.tau; // pertinaks pedi
const TAU_S = BOARD_THERMAL.strip.tau; // şeritli pertinaks
const TAU_F = BOARD_THERMAL.pcb.tau; // FR4
const TAU_LEG = 1.7; // bacak
const FINE = 1.35; // ince uç çarpanı
const FEED = FEED_RATE; // 1,1 birim/s
const V_LITTLE = 0.45;
const V_MUCH = 1.7;
const V_BRIDGE = 2.4;
const WICK = 0.9; // birim/s
const PUMP_KEEP = 0.15;
const PUMP_CLEAR = 0.2;
const LIFT_T = 320; // ped hasar eşiği (°C)
const TIP = 330;

/** Üstel ısınma: hedefe varış süresi (analitik) */
const tReach = (tau, tip, target) => tau * Math.log((tip - AMB) / (tip - target));
/** Aynı şeyin bağımsız sayısal yolu: dT/dt = (T_uç − T)/τ, küçük adımlarla */
function tEuler(tau, tip, target) {
  const dt = 1e-4;
  let T = AMB;
  let t = 0;
  while (T < target && t < 100) {
    T += ((tip - T) / tau) * dt;
    t += dt;
  }
  return t;
}
/** Verilen sürede hedefe varmak için gereken uç sıcaklığı */
const tipFor = (tau, t, target) => {
  const e = Math.exp(-t / tau);
  return (target - AMB * e) / (1 - e);
};

// 13.1
const tP330 = tReach(TAU_P, TIP, MELT);
const tSac330 = tReach(TAU_P, TIP, MELT_SAC);
const tSac370 = tReach(TAU_P, 370, MELT_SAC);
const tP200 = tReach(TAU_P, 200, MELT);
const tip1s = tipFor(TAU_P, 1.0, MELT);
const AG_G = 1000 * 0.03;
const CU_G = 1000 * 0.005;
const SN_G = 1000 - AG_G - CU_G;

// 13.2
const vol = (t) => FEED * t;
const tLittle = V_LITTLE / FEED;
const tMuch = V_MUCH / FEED;
const tFineP = tReach(TAU_P * FINE, TIP, MELT);
const tLeg = tReach(TAU_LEG, TIP, MELT);
const tStrip = tReach(TAU_S, TIP, MELT);
const tPcb = tReach(TAU_F, TIP, MELT);
// ısı köprüsü (basit model): 150 °C’den 183 °C’ye, τ ya da τ/2,2 ile
const T_START = 150;
const BRIDGE_K = 2.2;
const tNoBridge = TAU_P * Math.log((TIP - T_START) / (TIP - MELT));
const tBridge = (TAU_P / BRIDGE_K) * Math.log((TIP - T_START) / (TIP - MELT));

// 13.3 ve 13.4 LED devreleri
const VF = 1.9;
const V5 = 5;
const R470 = 470;
const iShort = V5 / R470;
const iOk = (V5 - VF) / R470;
const pShort = V5 ** 2 / R470;
const pOk = (V5 - VF) * iOk;
const V_BR0 = 2.8;
const tUnbridge = (V_BR0 - V_BRIDGE) / WICK;
const tIdeal = (V_BR0 - V_MUCH) / WICK;
const tBridgeFeed = V_BRIDGE / FEED;

const V9 = 9;
const iKit = (V9 - VF) / R470;
const pR470 = iKit ** 2 * R470;
const pLed = VF * iKit;
const pBat = V9 * iKit;
const i1k = (V9 - VF) / 1000;
const p1k = i1k ** 2 * 1000;
const BAT_MAH = 500;
const hours = BAT_MAH / (iKit * 1000);
const T_JOINT = tPcb + 0.9 + 0.6;
const JOINTS = 6;
const I_WANT = 0.01;
const R_CALC = (V9 - VF) / I_WANT;
const R_E12 = 680;
const iE12 = (V9 - VF) / R_E12;
const pE12 = iE12 ** 2 * R_E12;

// 13.5
const pumpCount = (v) => {
  let n = 0;
  while (v >= PUMP_CLEAR && n < 9) {
    v *= PUMP_KEEP;
    n++;
  }
  return n;
};
const pumpLog = (v) => (v < PUMP_CLEAR ? 0 : Math.ceil(Math.log(PUMP_CLEAR / v) / Math.log(PUMP_KEEP) - 1e-12));
const PUMP_ONE = PUMP_CLEAR / PUMP_KEEP;
const R_WRONG = 4700;
const iWrong = (V5 - VF) / R_WRONG;
const R_MAX5 = (V5 - VF) / 0.005;
const tS330 = tReach(TAU_S, TIP, MELT);
const tS450 = tReach(TAU_S, 450, MELT);
const LIFT330 = 18.3; // derste verilen (modelden) süreler
const LIFT450 = 3.9;
const tLift330 = tReach(TAU_S, TIP, LIFT_T);
const tLift450 = tReach(TAU_S, 450, LIFT_T);
const iRepair = (V5 - VF) / R470;

// 13.6
const RHO = 1.72e-8;
const T_CU = 35e-6;
const trackR = (wmm, lmm) => (RHO * (lmm / 1000)) / ((wmm / 1000) * T_CU);
const sheet = RHO / T_CU; // Ω/kare
const ipc = (wmm, dT = 10) => 0.048 * dT ** 0.44 * ((wmm / 0.0254) * (T_CU / 25.4e-6)) ** 0.725;
const R_SIG = trackR(0.4, 50);
const dV_SIG = 0.02 * R_SIG;
const R_PWR = trackR(0.8, 50);
const dV_PWR = 1.5 * R_PWR;
const P_PWR = 1.5 ** 2 * R_PWR;
const R_THIN = trackR(0.25, 50);
const P_THIN = 1.5 ** 2 * R_THIN;
const GAP = 2.54 - 1.6;
const NEED = 0.4 + 2 * 0.3;
const W_FIT = GAP - 2 * 0.3;
const W_MIN = ((RHO * 0.05 * 1.5) / (T_CU * 0.05)) * 1000; // mm, ΔV ≤ 50 mV

// ---------------------------------------------------------------- şekiller
const heatFig = plot({
  series: [250, 330, 400].map((tip, k) => ({ fn: (t) => tip - (tip - AMB) * Math.exp(-t / TAU_P), label: `${tip} °C uç`, color: ['#38bdf8', '#f59e0b', '#ef4444'][k] })),
  x0: 0,
  x1: 6,
  y0: 0,
  y1: 420,
  xlabel: 'süre (sn)',
  ylabel: 'ped sıcaklığı (°C)',
  hlines: [{ y: MELT, label: '183 °C' }, { y: MELT_SAC, label: '217 °C' }],
});

const trackFig = plot({
  series: [{ fn: (w) => trackR(w, 50) * 1000, label: '50 mm yol, 35 µm bakır' }],
  x0: 0.2,
  x1: 2,
  y0: 0,
  y1: 130,
  xlabel: 'yol genişliği (mm)',
  ylabel: 'direnç (mΩ)',
  marks: [{ x: 0.4, y: R_SIG * 1000, label: '0,4 mm' }, { x: 0.8, y: R_PWR * 1000, label: '0,8 mm' }],
});

// ---------------------------------------------------------------- içerik
export default {
  level: 13,
  lessons: [
    // ============================================================ 13.1
    {
      id: 'l13-guvenlik',
      intro: [
        { h: 'Lehim nedir?' },
        { p: '**Lehim**, parça bacağını karttaki bakır **ped**e, ikisinden de çok daha düşük sıcaklıkta eriyen bir alaşımla bağlamaktır. Eriyen lehim temiz ve sıcak metali **ıslatır**: yüzeye yayılır, ince bir tabakada bakırla karışır ve donunca hem mekanik hem elektriksel bir **metal bağı** bırakır. Lehim bir yapıştırıcı değildir; bakırın kendisi de erimez (bakır 1085 °C’de erir).' },
        { h: 'Ekipman ve alaşımlar' },
        { list: ['**Havya istasyonu**: sıcaklığı ayarlı uç, genelde 300–370 °C.', '**Lehim teli**: içinde **flux** (reçine) bulunan alaşım tel.', '**Pompa ve fitil**: sökmek için; **ıslak sünger / pirinç yumak**: ucu temizlemek için.', '**Yan keski, pense, büyüteç, duman emici, gözlük**.'] },
        { table: { head: ['Alaşım', 'Bileşim', 'Erime', 'Önerilen uç'], rows: [['Sn63Pb37 (kurşunlu)', '%63 kalay, %37 kurşun; ötektik', `${MELT} °C`, '300–330 °C'], ['SAC305 (kurşunsuz)', '%96,5 Sn, %3 Ag, %0,5 Cu', `${MELT_SAC} °C (217–220 °C aralığı)`, '340–370 °C']] } },
        { p: '**Ötektik** alaşım hamurumsu bir ara hâl göstermeden tek bir sıcaklıkta erir ve donar. Uç, erime noktasının yaklaşık 120–150 °C üstüne ayarlanır; çünkü ısı uçtan pede akarak geçer ve ped ucun sıcaklığına üstel olarak, giderek yavaşlayarak yaklaşır.' },
        { formula: 'T_ped(t) = T_uç − (T_uç − T_oda) · e^(−t/τ)\nt_erime = τ · ln[(T_uç − T_oda) / (T_uç − T_erime)]', where: `τ: pedin ısınma zaman sabiti (modelde pertinaks ${fmt(TAU_P, 1)} sn), T_oda = ${AMB} °C. 330 °C uç ve Sn63Pb37 ile pertinaks pedi ≈ ${fmt(tP330, 2)} sn’de erime çizgisine varır.` },
        { fig: heatFig, caption: 'Pertinaks pedinin üç uç sıcaklığında ısınması (basit üstel model). Kesikli çizgiler erime noktaları.' },
        { h: 'Flux ve güvenlik' },
        { p: 'Bakır havada ince bir **oksit** tabakasıyla kaplanır ve lehim okside tutunmaz. Flux ısınınca oksidi çözer; ısıtırken yükselen beyaz duman yanan flux’tır ve **solunmamalıdır**. Flux sıcakta tükenir: bu yüzden lehim uçta eritilip ekleme “taşınmaz”, tel doğrudan ısınmış ekleme verilir.' },
        { box: 'warn', text: 'Havyayı yalnız sapından tut, kullanmadığında **standına** koy. Gözlük tak, odayı havalandır, kurşunlu lehimden sonra ellerini sabunla yıka, çalışırken yiyip içme. Yanığı hemen en az 10, tercihen 20 dakika soğuk (buzlu değil) akan suyun altında tut. Havyanın kablosunu uçtan uzak geçir.' },
        { box: 'mistake', text: 'Ucu “daha hızlı olsun” diye 450 °C’ye çekmek: flux anında yanar, ped kalkar, uç kararır. Tersi de yanlıştır: 200 °C gibi çok düşük uçla ped erime çizgisine çok geç varır; uzun temas parçayı daha çok ısıtır ve sabırsızlık soğuk eklem getirir.' },
      ],
      questions: [
        {
          kind: 'kavram', diff: 1,
          q: 'Lehim yaparken bakır ped erir mi? “Islatma” ne demektir ve lehim neden bir yapıştırıcı sayılmaz?',
          hint: 'Bakırın erime noktasını ve lehimin bakırla yaptığı bağı düşün.',
          solution: ['Bakır yaklaşık 1085 °C’de erir; havya ucu 300–370 °C’dedir. Erimeyen bakırdır, eriyen yalnız lehim alaşımıdır.', '**Islatma**: eriyik lehimin sıcak ve temiz metal yüzeye yayılıp ona tutunmasıdır. Temiz camda yayılan su damlası gibidir; oksitli ya da soğuk yüzeyde lehim top olur.', 'Yapıştırıcı iki yüzey arasında ayrı bir tabaka olarak kalır. Lehim ise ince bir arayüz tabakasında bakırla karışır; donunca **metal bağı** kalır. Bu yüzden eklem hem mekanik hem elektriksel bağlantıdır.', 'Değerlendirmede beklenenler: bakır erimez; ıslatma = yayılıp tutunma; metal bağı (alaşımlaşma); soğuk ya da oksitli yüzey ıslanmaz.'],
          answer: 'Bakır erimez; lehim sıcak ve temiz bakırı ıslatır, donunca yapıştırıcı tabakası değil metal bağı kalır.',
        },
        {
          kind: 'hesap', diff: 1,
          q: 'SAC305 lehimin adı bileşiminden gelir (%3 gümüş, %0,5 bakır, kalanı kalay). 1 kg SAC305 telde kaç gram kalay, gümüş ve bakır vardır?',
          given: ['Ag = %3', 'Cu = %0,5', 'Sn = kalan'],
          solution: [`Gümüş: 1000 g × 0,03 = ${fmt(AG_G, 0)} g.`, `Bakır: 1000 g × 0,005 = ${fmt(CU_G, 0)} g.`, `Kalay: 1000 − ${fmt(AG_G, 0)} − ${fmt(CU_G, 0)} = ${fmt(SN_G, 0)} g (%96,5).`, 'Adındaki “SAC” = Sn-Ag-Cu, “305” = %3 Ag ve %0,5 Cu. Kurşun içermez.'],
          answer: `Sn ${fmt(SN_G, 0)} g, Ag ${fmt(AG_G, 0)} g, Cu ${fmt(CU_G, 0)} g`,
          verify: [[SN_G, 965, 0.001], [AG_G + CU_G + SN_G, 1000, 0.001]],
        },
        {
          kind: 'kavram', diff: 1,
          q: 'Flux ne işe yarar? Isıtırken çıkan beyaz duman nedir ve teli önce uca eritip sonra ekleme taşımak neden yanlıştır?',
          solution: ['Bakır havayla temas edince ince bir oksit tabakası oluşur; lehim okside tutunmaz.', 'Lehim telinin içindeki flux (reçine) ısınınca oksidi çözer ve lehimin yüzeye yayılmasını sağlar.', 'Beyaz duman yanan flux’tır; tahriş edicidir, solunmamalıdır (yüzü eklemin üstünde tutma, havalandır ya da duman emici kullan).', 'Flux sıcakta tükenir. Tel uçta eritilip ekleme taşınırsa flux yolda yanar; lehim pede vardığında oksidi çözecek flux kalmaz ve eklem kötü ıslanır. Doğrusu teli doğrudan ısınmış ped ile bacağa vermektir.'],
          answer: 'Flux oksidi çözer; duman yanan flux’tır ve solunmaz; lehimi uçla taşırsan flux yolda tükenir.',
        },
        {
          kind: 'hesap', diff: 1,
          q: 'Uç 330 °C’ye ayarlı. Sn63Pb37 ve SAC305 için uç sıcaklığı ile erime noktası arasındaki fark kaçar °C’dir? Hangi alaşımda ped erime çizgisine daha geç varır?',
          given: ['T_uç = 330 °C', `Sn63Pb37: ${MELT} °C`, `SAC305: ${MELT_SAC} °C`],
          solution: [`Sn63Pb37: 330 − ${MELT} = ${TIP - MELT} °C.`, `SAC305: 330 − ${MELT_SAC} = ${TIP - MELT_SAC} °C.`, 'Ped ucun sıcaklığına giderek yavaşlayarak yaklaştığı için fark küçüldükçe erime çizgisine varış uzar.'],
          answer: `${TIP - MELT} °C ve ${TIP - MELT_SAC} °C; SAC305’te ped daha geç erir.`,
          verify: [[TIP - MELT, 147, 0.001], [TIP - MELT_SAC, 113, 0.001]],
        },
        {
          kind: 'hesap', diff: 2,
          q: `Pertinaks pedinin ısınma zaman sabiti τ = ${fmt(TAU_P, 1)} sn, oda 25 °C, uç 330 °C. Sn63Pb37 için ped kaç saniyede 183 °C’ye ulaşır?`,
          given: [`τ = ${fmt(TAU_P, 1)} sn`, 'T_oda = 25 °C', 'T_uç = 330 °C', 'T_erime = 183 °C'],
          hint: 'T(t) = T_uç − (T_uç − T_oda)·e^(−t/τ) denklemini t için çöz.',
          solution: ['T(t) = 183 koy: 330 − 305·e^(−t/τ) = 183 ⇒ e^(−t/τ) = 147/305.', `t = τ · ln(305/147) = ${fmt(TAU_P, 1)} × ${fmt(Math.log(305 / 147), 4)}.`, `t ≈ ${fmt(tP330, 2)} sn.`, 'Pratikte buna küçük bir pay eklenir: “1–2 sn ısıt, sonra tel ver” kuralı buradan gelir.'],
          answer: `≈ ${fmt(tP330, 2)} sn`,
          verify: [[tP330, tEuler(TAU_P, TIP, MELT), 0.01]],
        },
        {
          kind: 'hesap', diff: 2,
          q: 'Aynı pertinaks pedinde (τ = 2,2 sn) SAC305 kullanıyorsun. Uç 330 °C’de ve 370 °C’de iken ped 217 °C’ye kaç saniyede varır? Kurşunlu lehime (330 °C) göre kıyasla.',
          given: ['τ = 2,2 sn', 'T_oda = 25 °C', 'T_erime = 217 °C'],
          solution: [`330 °C: t = 2,2 · ln(305/113) ≈ ${fmt(tSac330, 2)} sn.`, `370 °C: t = 2,2 · ln(345/153) ≈ ${fmt(tSac370, 2)} sn.`, `Kurşunlu, 330 °C: ≈ ${fmt(tP330, 2)} sn.`, 'Yorum: SAC305 aynı uçta belirgin biçimde yavaştır; ucu 370 °C’ye almak süreyi kurşunluya yaklaştırır. Bu yüzden SAC305 için 340–370 °C önerilir.'],
          answer: `330 °C: ≈ ${fmt(tSac330, 2)} sn; 370 °C: ≈ ${fmt(tSac370, 2)} sn (kurşunlu 330 °C: ${fmt(tP330, 2)} sn)`,
          verify: [[tSac330, tEuler(TAU_P, TIP, MELT_SAC), 0.01], [tSac370, tEuler(TAU_P, 370, MELT_SAC), 0.01]],
        },
        {
          kind: 'yorum', diff: 2,
          q: 'Bir arkadaşın “kartı yakmamak için” ucu 200 °C’ye ayarlıyor ve Sn63Pb37 kullanıyor. Pertinaks pedinin (τ = 2,2 sn) 183 °C’ye varma süresini hesapla ve bu yaklaşımı yorumla.',
          given: ['T_uç = 200 °C', 'τ = 2,2 sn', 'T_oda = 25 °C'],
          solution: [`t = 2,2 · ln(175/17) ≈ ${fmt(tP200, 2)} sn; 330 °C’deki ${fmt(tP330, 2)} sn’nin yaklaşık ${fmt(tP200 / tP330, 1)} katı.`, 'Uç ile erime noktası arasındaki fark yalnız 17 °C olduğu için ped erime çizgisine çok yavaş yaklaşır.', 'Bu uzun temas boyunca ısı bacaktan parçaya da akar; yani parça daha az değil, **daha uzun** ısınır.', 'Sabırsızlanıp tel erken verilirse lehim soğuk pede değip donar: soğuk eklem.', 'Örnek tam cevap: “Düşük sıcaklık + uzun süre, doğru sıcaklık + kısa süreden daha zararlıdır. Ucu 300–330 °C’ye al, 1–2 sn ısıt, kısa ve kararlı çalış.”'],
          answer: `≈ ${fmt(tP200, 1)} sn; iyi fikir değil: uzun temas ve soğuk eklem riski.`,
          verify: [[tP200, tEuler(TAU_P, 200, MELT), 0.01]],
        },
        {
          kind: 'yorum', diff: 2,
          q: 'Bir öğrenci işini hızlandırmak için ucu 450 °C’ye ayarlıyor ve “eklemler daha çabuk oluyor” diyor. Bu gözlemi değerlendir: ne kazanıyor, neyi kaybediyor?',
          solution: [`Kazanç küçüktür: pertinaks pedinin 183 °C’ye varışı 330 °C’de ≈ ${fmt(tP330, 2)} sn iken 450 °C’de ≈ ${fmt(tReach(TAU_P, 450, MELT), 2)} sn olur.`, 'Kayıplar büyüktür: flux neredeyse anında yanar ve eklem oksitlenip matlaşabilir; ped hasar eşiğini birkaç saniyede aşar ve karttan kalkabilir; LED gibi ısıya duyarlı parçalar çabuk bozulur; uç çabuk kararır (oksitlenir).', 'Hata payı kaybolur: 330 °C’de birkaç saniyelik gecikme zarar vermezken 450 °C’de aynı gecikme pedi kaldırabilir.', 'Örnek tam cevap: “Sıcaklık süreyi biraz kısaltır ama hasara kalan payı çok daraltır. Doğru yol 300–330 °C, temiz uç ve iyi temas yüzeyidir.”'],
          answer: 'Az zaman kazanır; flux, ped, parça ve uç ömründen çok kaybeder.',
        },
        {
          kind: 'kavram', diff: 2,
          q: 'Sn63Pb37’nin “ötektik” olması lehimci için neden avantajdır? SAC305 bu açıdan nasıl farklıdır?',
          solution: ['Ötektik alaşım tek bir sıcaklıkta (183 °C) bir anda erir ve bir anda donar; arada hamurumsu bir hâl yoktur.', 'Avantaj: eklem havya çekildiği anda hızla ve temiz donar; donarken hareket ederse bozulma riski kısa süreyle sınırlı kalır, eklem parlak çıkar.', 'SAC305 tam ötektik değildir: yaklaşık 217–220 °C gibi dar bir aralıkta erir; ayrıca daha yüksek sıcaklık ister.', 'Kurşunsuz eklemler çoğu zaman biraz daha mat görünür; bu tek başına kötü eklem işareti değildir, biçime (içbükey, pedi kaplıyor mu) bakılır.'],
          answer: 'Ötektik alaşım tek sıcaklıkta erir/donar; SAC305 dar bir aralıkta ve daha yüksek sıcaklıkta erir.',
        },
        {
          kind: 'hesap', diff: 3,
          q: 'Pertinaks pedinin (τ = 2,2 sn) Sn63Pb37 için tam **1,0 sn**’de 183 °C’ye varmasını istiyorsun. Uç en az kaç °C olmalıdır? Bu sonucu güvenlik açısından yorumla.',
          given: ['t = 1,0 sn', 'τ = 2,2 sn', 'T_oda = 25 °C', 'T_erime = 183 °C'],
          hint: '183 = T_uç − (T_uç − 25)·e^(−t/τ) denklemini T_uç için çöz.',
          solution: [`e^(−1/2,2) ≈ ${fmt(Math.exp(-1 / TAU_P), 4)}.`, '183 = T_uç·(1 − e) + 25·e ⇒ T_uç = (183 − 25·e) / (1 − e).', `T_uç ≈ ${fmt(tip1s, 0)} °C.`, `Bu, ped hasar eşiğinin (modelde 320 °C) çok üstündedir. Süreyi 1,6 sn’den 1,0 sn’ye indirmek için uç ile erime noktası arasındaki farkın ${fmt(TIP - MELT, 0)} °C’den ≈ ${fmt(tip1s - MELT, 0)} °C’ye, yaklaşık iki katına çıkması gerekir: kazanç sıcaklıkla giderek azalır.`, 'Sonuç: süreyi kısaltmanın doğru yolu sıcaklık değil, iyi temas (temiz, kalaylı uç, biraz erimiş lehimle ısı köprüsü) ve kalın uçtur.'],
          answer: `≈ ${fmt(tip1s, 0)} °C; pratikte kabul edilemez, 300–330 °C’de 1–2 sn ısıtmak doğrudur.`,
          verify: [[tReach(TAU_P, tip1s, MELT), 1.0, 0.001]],
        },
        {
          kind: 'tasarim', diff: 3,
          q: 'Okul atölyesinde 6 öğrencilik bir lehim masası düzenleyeceksin. Güvenlik ve iş kalitesi için masa düzenini, ekipman listesini ve uyulacak 6–8 kuralı tasarla; her kararı gerekçelendir.',
          solution: ['**Ekipman**: her kişiye stantlı, sıcaklık ayarlı havya istasyonu; ıslak sünger ya da pirinç yumak; flux özlü tel (mümkünse kurşunsuz); pompa ve fitil; yan keski; koruyucu gözlük; masa başına duman emici ya da açık pencere + fan.', '**Düzen**: havya standı çalışanın baskın elinin tarafında ve masa kenarından içeride; havya kablosu masanın arkasından geçer (uç kabloya değmesin); kart tutucu (üçüncü el) ile eller uçtan uzak kalır.', '**Sıcaklık**: kurşunlu tel için 300–330 °C, SAC305 için 340–370 °C; 400 °C üstü yasak. Gerekçe: erime süresi zaten 1–2 sn; daha sıcak uç yalnız ped ve parça hasarını hızlandırır.', '**Kurallar**: (1) havya yalnız sapından tutulur, iş bitince standa konur; (2) gözlük takılır (sıçrayan lehim, kesilen bacak); (3) yüz eklemin üstünde tutulmaz, duman solunmaz; (4) kurşunlu lehimde yiyip içilmez, sonra eller sabunla yıkanır; (5) yanıkta en az 10–20 dk soğuk akan su; (6) uç her eklemden önce silinir; (7) iş bitince istasyon kapatılır, uç kalaylanıp bırakılır; (8) bacak keserken bacak ucu tutulur ya da masaya doğru kesilir.', 'Değerlendirmede beklenenler: stant ve kablo düzeni, havalandırma, göz koruması, kurşun hijyeni, yanık ilk yardımı, makul sıcaklık sınırı ve her birinin nedeni.'],
          answer: 'Stantlı ayarlı istasyonlar, havalandırma, gözlük, kablo düzeni, 300–370 °C sınırı ve hijyen/ilk yardım kuralları; her biri gerekçeli.',
        },
      ],
    },

    // ============================================================ 13.2
    {
      id: 'l13-eklem',
      intro: [
        { h: 'Önce ısı, sonra lehim' },
        { p: 'İyi eklem şans işi değildir: aynı dört hareket aynı sırayla yapılırsa her seferinde aynı sonuç alınır. Havya ucu **pede ve bacağa birlikte** dayanır; ikisi de erime sıcaklığını geçince tel **eklem ile uç arasına** verilir. Lehim yalnız erime sıcaklığının üstündeki metali ıslatır: ped sıcak ama bacak soğuksa (ya da tersi) bir tarafta boşluk kalır.' },
        { steps: ['Havyayı ped + bacağa daya (1–2 sn).', 'Teli eklem ile uç arasına ver (≈ 1 sn).', 'Önce teli çek.', 'Havyayı yarım saniye kadar daha tut, sonra çek; eklemi donarken oynatma.'] },
        { h: 'Ped ve bacak farklı hızda ısınır' },
        { p: `İnce bacak çabuk ısınır, karta yapışık ped ise ısıyı karta kaçırır. 330 °C uçla modelde bacak 183 °C’yi ≈ ${fmt(tLeg, 1)} sn’de, pertinaks pedi ≈ ${fmt(tP330, 1)} sn’de geçer. Eklemin sıcaklığı ikisinden **soğuk olanınki** sayılır. Erimiş lehim uç ile eklem arasındaki boşluğu doldurup bir **ısı köprüsü** kurar ve ısı aktarımını hızlandırır (modelde ≈ 2,2 kat).` },
        { table: { head: ['Kart / uç', 'τ (sn)', 'Pedin 183 °C’ye varışı (330 °C uç)'], rows: [['Delikli pertinaks, keski uç', fmt(TAU_P, 1), `${fmt(tP330, 1)} sn`], ['Şeritli pertinaks, keski uç', fmt(TAU_S, 1), `${fmt(tStrip, 1)} sn`], ['FR4 baskı devre, keski uç', fmt(TAU_F, 1), `${fmt(tPcb, 1)} sn`], ['Delikli pertinaks, konik (ince) uç', fmt(TAU_P * FINE, 2), `${fmt(tFineP, 1)} sn`]] } },
        { h: 'Ne kadar tel?' },
        { formula: 'Hacim = tel hızı × tel süresi', where: `Modelde tel hızı ≈ ${fmt(FEED, 1)} birim/sn, ideal eklem ≈ 1 birim. Az lehim < ${fmt(V_LITTLE, 2)} birim, fazla lehim > ${fmt(V_MUCH, 1)} birim; > ${fmt(V_BRIDGE, 1)} birim ve komşu pedde lehim varsa köprü.` },
        { table: { head: ['Tel süresi', 'Hacim', 'Sonuç'], rows: [[`< ${fmt(tLittle, 2)} sn`, `< ${fmt(V_LITTLE, 2)}`, 'Az lehim: bağlı ama zayıf'], [`${fmt(tLittle, 2)}–${fmt(tMuch, 2)} sn`, `${fmt(V_LITTLE, 2)}–${fmt(V_MUCH, 1)}`, 'İyi eklem'], [`> ${fmt(tMuch, 2)} sn`, `> ${fmt(V_MUCH, 1)}`, 'Fazla lehim: top'], [`> ${fmt(tBridgeFeed, 2)} sn`, `> ${fmt(V_BRIDGE, 1)}`, 'Lehimli komşuya taşarsa köprü']] } },
        { h: 'İyi eklemin görünüşü' },
        { p: '**Parlak**, pürüzsüz, **içbükey** (volkan / koni biçimli); pedi tamamen kaplar, bacağı sarar. Top gibi şişkin eklem **fazla**, pedi örtmeyen ince halka **az** lehimdir. Mat, gri topak ise ıslanmamış (soğuk) eklemi düşündürür.' },
        { box: 'mistake', text: 'Teli havyanın **ucuna** vermek: tel hemen erir, iş bitti sanılır; oysa lehim ucun üstünde top olur, pede akmaz ve flux boşa yanar. Teli ısınmış pede ve bacağa değdir: onlar eritiyorsa sıcaklık yeterlidir. Havyayı **bastırmak** da ısı aktarımını artırmaz; artıran temas yüzeyi ve araya giren biraz erimiş lehimdir.' },
      ],
      questions: [
        {
          kind: 'kavram', diff: 1,
          q: 'Doğru lehim sırasını dört adımda yaz ve her adımın **neden** o sırada yapıldığını açıkla.',
          solution: ['1) **Isıt**: uç ped ve bacağa birlikte 1–2 sn dayanır. Neden: lehim yalnız erime sıcaklığını geçmiş metali ıslatır.', '2) **Tel ver**: tel eklem ile uç arasına ≈ 1 sn verilir. Neden: ilk eriyen lehim ısı köprüsü kurar, flux tam eklemde açığa çıkar.', '3) **Önce teli çek**: havya hâlâ ısıtırken. Neden: tel ekleme yapışıp donmasın, fazla lehim verilmesin.', '4) **Kısa bekle, havyayı çek**: yarım saniye kadar sonra. Neden: lehimin yayılıp tutunması için kısa bir süre erimiş kalması gerekir; çok beklersen flux tükenir.', 'Son olarak eklem donarken oynatılmaz; oynarsa mat, çatlak bir eklem olur.'],
          answer: 'Isıt → tel ver → teli çek → kısa bekle ve havyayı çek; her adım ıslatma ve flux’ın doğru yerde çalışması içindir.',
        },
        {
          kind: 'hesap', diff: 1,
          q: 'Pedi doğru ısıttıktan sonra 0,9 sn boyunca tel verdin. Tel hızı 1,1 birim/sn ise eklemde kaç birim lehim olur, sonuç hangi sınıfa girer?',
          given: ['Tel hızı = 1,1 birim/sn', 't = 0,9 sn', 'İdeal aralık 0,45–1,7 birim'],
          solution: [`Hacim = 1,1 × 0,9 = ${fmt(vol(0.9), 2)} birim.`, `${fmt(vol(0.9), 2)}, 0,45 ile 1,7 arasında: ideal aralığın ortası.`, 'Isıtma doğru yapıldığı için sonuç iyi eklemdir.'],
          answer: `≈ ${fmt(vol(0.9), 2)} birim: iyi eklem`,
          verify: [[vol(0.9), 0.99, 0.001]],
        },
        {
          kind: 'hesap', diff: 1,
          q: 'Pedi doğru ısıttın ama yalnız 0,3 sn tel verip çektin. Eklemde kaç birim lehim olur ve eklem nasıl değerlendirilir?',
          given: ['Tel hızı = 1,1 birim/sn', 't = 0,3 sn', 'Az lehim sınırı 0,45 birim'],
          solution: [`Hacim = 1,1 × 0,3 = ${fmt(vol(0.3), 2)} birim.`, `${fmt(vol(0.3), 2)} < 0,45: **az lehim**. Ped ve bacak ısındığı için ıslatma vardır, bağlantı kurulur ama ped tam kaplanmaz, eklem zayıftır.`, 'Düzeltme: eklemi yeniden ısıt, biraz daha tel ver.'],
          answer: `≈ ${fmt(vol(0.3), 2)} birim: az lehim (bağlı ama zayıf)`,
          verify: [[vol(0.3), 0.33, 0.001]],
        },
        {
          kind: 'hesap', diff: 2,
          q: 'İdeal hacim aralığı 0,45–1,7 birim, tel hızı 1,1 birim/sn. İyi bir eklem için tel en az ve en çok kaç saniye verilmelidir?',
          given: ['Alt sınır 0,45 birim', 'Üst sınır 1,7 birim', 'Tel hızı 1,1 birim/sn'],
          solution: ['Süre = hacim / hız.', `En az: 0,45 / 1,1 ≈ ${fmt(tLittle, 2)} sn.`, `En çok: 1,7 / 1,1 ≈ ${fmt(tMuch, 2)} sn.`, 'Pencere geniştir; “yaklaşık 1 sn tel” kuralı bu aralığın ortasındadır. Gerçekte süreye değil göze bakılır: ped kaplanıp koni oluşunca tel çekilir.'],
          answer: `≈ ${fmt(tLittle, 2)} sn ile ≈ ${fmt(tMuch, 2)} sn arası`,
          verify: [[tLittle * FEED, V_LITTLE, 0.001], [tMuch, 1.545, 0.01]],
        },
        {
          kind: 'hesap', diff: 2,
          q: `İnce (konik) uç, keski uca göre daha az ısı taşır; modelde pedin zaman sabiti ${fmt(FINE, 2)} katına çıkar. Pertinakste (τ = 2,2 sn) 330 °C’de ince uçla ped kaç saniyede 183 °C’ye varır? Keski uca göre ne kadar uzun?`,
          given: ['τ_keski = 2,2 sn', `Çarpan = ${fmt(FINE, 2)}`, 'T_uç = 330 °C', 'T_oda = 25 °C'],
          solution: [`τ_ince = 2,2 × ${fmt(FINE, 2)} = ${fmt(TAU_P * FINE, 2)} sn.`, `t = ${fmt(TAU_P * FINE, 2)} · ln(305/147) ≈ ${fmt(tFineP, 2)} sn.`, `Keski uçla ${fmt(tP330, 2)} sn: fark ≈ ${fmt(tFineP - tP330, 2)} sn (%${fmt((FINE - 1) * 100, 0)} uzun; süre τ ile orantılıdır).`, 'İnce uç sık aralıklı pedlerde komşuya değmemek için seçilir; bedeli bu ek bekleme süresidir.'],
          answer: `≈ ${fmt(tFineP, 2)} sn (≈ ${fmt(tFineP - tP330, 2)} sn daha uzun)`,
          verify: [[tFineP, tEuler(TAU_P * FINE, TIP, MELT), 0.01]],
        },
        {
          kind: 'hesap', diff: 2,
          q: `Bacağın ısınma zaman sabiti ${fmt(TAU_LEG, 1)} sn, pertinaks pedininki 2,2 sn. 330 °C uçla bacak ve ped 183 °C’ye kaçar saniyede varır? Teli ne zaman vermelisin?`,
          given: [`τ_bacak = ${fmt(TAU_LEG, 1)} sn`, 'τ_ped = 2,2 sn', 'T_uç = 330 °C', 'T_oda = 25 °C'],
          solution: ['Her ikisi için t = τ · ln(305/147).', `Bacak: ${fmt(TAU_LEG, 1)} × ${fmt(Math.log(305 / 147), 4)} ≈ ${fmt(tLeg, 2)} sn.`, `Ped: ≈ ${fmt(tP330, 2)} sn.`, `Eklem, ikisinden soğuk olanı kadar sıcaktır: ped ≈ ${fmt(tP330 - tLeg, 2)} sn geride kalır. Tel en erken ≈ ${fmt(tP330, 1)} sn’de, pratikte küçük bir payla ≈ 2 sn’de verilir.`],
          answer: `Bacak ≈ ${fmt(tLeg, 2)} sn, ped ≈ ${fmt(tP330, 2)} sn; tel pedi bekleyip ≈ 2 sn’de verilir.`,
          verify: [[tLeg, tEuler(TAU_LEG, TIP, MELT), 0.01], [tP330 - tLeg, 0.364, 0.02]],
        },
        {
          kind: 'kavram', diff: 2,
          q: 'Havya ucu yalnız bacağa değiyor, pede değmiyor. Tel verildiğinde ne olur? Uç neden ikisine birden değmelidir?',
          solution: ['Bacak hızla ısınır, ped ise yalnız bacaktan sızan az ısıyla ısınır ve erime sıcaklığının altında kalır.', 'Lehim sıcak bacağı ıslatıp ona tutunur, soğuk pede değince donar: ped ile lehim arasında metal bağı oluşmaz.', 'Görünüşte lehim bacağın çevresinde bir topak gibi durur ama ped ile bağlantı yoktur: soğuk eklem / açık devre.', 'Eklemin sıcaklığı ikisinden soğuk olanınki kadardır; bu yüzden uç pedle bacağın birleştiği köşeye, ikisine birden dayanır.'],
          answer: 'Lehim bacağa tutunur, pedi ıslatmaz; bağlantı kurulmaz. Uç ikisini birden ısıtmalıdır.',
        },
        {
          kind: 'yorum', diff: 2,
          q: 'Bir eklemi incelerken şunu görüyorsun: lehim bacağın üstünde top gibi şişkin, pedin kenarı açıkta kalmış, yüzey parlak. Bu eklem hakkında ne söylersin, ne yaparsın?',
          solution: ['Top biçimi lehimin yüzeye yayılmadan kendi üstünde toplandığını gösterir: ya **fazla lehim** verilmiş ya da ped yeterince ısınmadan lehim gelmiş, pede yayılmamıştır.', 'Pedin açıkta kalması ıslatmanın pedde eksik olduğunun işaretidir: bağlantı zayıf ya da şüphelidir.', 'Parlak yüzey lehimin oksitlenmediğini söyler ama tek başına iyi eklem kanıtı değildir; asıl ölçüt **içbükey biçim ve pedin kaplanmasıdır**.', 'Yapılacak: eklemi uçla pede de değecek biçimde yeniden ısıt; lehim pede yayılırsa biçim düzelir. Fazlalık varsa fitille al.'],
          answer: 'Fazla ve pedi ıslatmamış (şüpheli) eklem; pedi de ısıtarak yeniden erit, fazlayı fitille al.',
        },
        {
          kind: 'hesap', diff: 3,
          q: 'Basit modelde ped (τ = 2,2 sn) 150 °C’deyken teli uç ile eklemin arasına verdin. Erimiş lehim ısı köprüsü kurup ısı aktarımını 2,2 kat hızlandırırsa (τ’yu 2,2’ye böler), ped 150 °C’den 183 °C’ye kaç saniyede çıkar? Köprü olmasaydı ne kadar sürerdi?',
          given: ['Uç 330 °C', 'Başlangıç 150 °C', 'τ = 2,2 sn', 'Köprü: τ/2,2'],
          hint: 'Başlangıç sıcaklığı T₀ iken t = τ·ln[(T_uç − T₀)/(T_uç − T_hedef)].',
          solution: [`Köprüsüz: t = 2,2 · ln(180/147) ≈ ${fmt(tNoBridge, 3)} sn.`, `Köprülü: τ = 2,2 / 2,2 = 1,0 sn ⇒ t = 1,0 · ln(180/147) ≈ ${fmt(tBridge, 3)} sn.`, `Oran ≈ ${fmt(tNoBridge / tBridge, 1)}: süre τ ile orantılıdır.`, 'Bu yüzden tel uç ile eklemin arasına verilir: eriyen ilk lehim ısının pede akmasını hızlandırır. (Basit model; gerçek temas daha karmaşıktır ama eğilim aynıdır.)'],
          answer: `Köprülü ≈ ${fmt(tBridge, 2)} sn, köprüsüz ≈ ${fmt(tNoBridge, 2)} sn`,
          verify: [[tBridge, tEuler(TAU_P / BRIDGE_K, TIP, MELT) - tEuler(TAU_P / BRIDGE_K, TIP, T_START), 0.02], [tNoBridge / tBridge, BRIDGE_K, 0.001]],
        },
        {
          kind: 'yorum', diff: 1,
          q: 'Üç arkadaşın eklemlerini anlatıyor: A “parlak, koni gibi, pedi kaplıyor”, B “pedin ortasında ince bir halka, kenarlar bakır renginde”, C “mat, gri, pürüzlü bir topak”. Her birini sınıflandır ve gerekçelendir.',
          solution: ['A: **iyi eklem**. İçbükey koni biçimi lehimin hem pede hem bacağa yayıldığını gösterir.', 'B: **az lehim**. Ped tam kaplanmamış; bağlı ama mekanik olarak zayıf. Biraz tel ekle.', 'C: **soğuk eklem** (ya da oksitlenmiş). Mat topak ıslanmama işaretidir; bağlantı olmayabilir. Yeniden ısıt, az taze tel ver (flux için).', 'Değerlendirmede beklenen: biçim (içbükey/top/halka) ve yüzey (parlak/mat) ile ıslatma arasındaki ilişki.'],
          answer: 'A iyi, B az lehim, C soğuk eklem.',
        },
        {
          kind: 'tasarim', diff: 3,
          q: 'İlk kez lehim yapacak bir arkadaşın için pertinaks üzerinde 10 eklemlik bir alıştırma planı ve **eklem kontrol listesi** hazırla: uç ve sıcaklık seçimi, süreler, her eklemden sonra bakılacak 4–5 ölçüt ve hatalı eklemde ne yapılacağı.',
          solution: [`Hazırlık: keski uç, Sn63Pb37 için 330 °C (SAC305 kullanılıyorsa 350–370 °C); uç silinmiş ve kalaylı. Gerekçe: pertinaks pedi ≈ ${fmt(tP330, 1)} sn’de erir, hata payı rahattır.`, `Süreler: ısıt ≈ 2 sn → tel ≈ 1 sn (en az ${fmt(tLittle, 1)}, en çok ${fmt(tMuch, 1)} sn) → teli çek → ≈ 0,5 sn bekle → havyayı çek.`, 'Plan: önce birbirinden uzak 4 eklem (köprü riski yok), sonra yan yana 6 eklem (köprü riskini kontrol etmek için).', 'Kontrol listesi: (1) parlak mı; (2) içbükey koni mi; (3) ped tamamen kaplı mı; (4) bacak lehimle sarılı mı; (5) komşu pede taşma var mı.', 'Hatalarda: mat topak → yeniden ısıt + az tel; ince halka → biraz tel ekle; top/köprü → fitil; ped kalkmışsa aynı ekleme ısrar etme, soğumasını bekle.', 'Değerlendirmede beklenen: doğru sıcaklık ve gerekçe, dört adımlı sıra, nesnel ölçütler, her hata için doğru düzeltme.'],
          answer: '330 °C keski uç; 2 sn ısıt, ≈1 sn tel; parlaklık–biçim–kaplama–sarma–taşma kontrolü; hataya göre ısıt/tel/fitil.',
        },
      ],
    },

    // ============================================================ 13.3
    {
      id: 'l13-hatalar',
      intro: [
        { h: 'Şeritli pertinaks ve akım yolu' },
        { p: '**Şeritli pertinaksta** her satır bir bakır şerittir; aynı satırdaki delikler zaten bağlıdır. Ders kartında pil + → A şeridi → 470 Ω direnç (A3–E3) → E şeridi → LED (E8–G8) → G şeridi → pil −. Bu yolun üstündeki **her eklem** bir zincir halkasıdır: biri koparsa akım durur; şeritler arasında istenmeyen bir bağlantı ise akıma kestirme açar.' },
        { table: { head: ['Hata', 'Görünüş', 'Etkisi', 'Düzeltme'], rows: [['Soğuk eklem', 'Mat, gri topak', 'Açık devre (bağlantı yok)', 'Yeniden ısıt, az taze tel (flux)'], ['Köprü', 'İki pedi birleştiren damla', 'Kısa devre', 'Fitil + havya'], ['Fazla lehim', 'Top', 'Bağlı ama şüpheli', 'Fitille fazlayı al'], ['Az lehim', 'İnce halka', 'Zayıf', 'Biraz tel ekle'], ['Kalkmış ped', 'Bakır karttan ayrılmış', 'Bağlantı yok', 'Jumper kablo (13.5)']] } },
        { h: 'Soğuk eklem' },
        { p: 'Ped ya da bacak erime sıcaklığına çıkmadan tel verilirse lehim yalnız uçta erir, soğuk metale değince donar: **ıslatma yoktur**. Dışarıdan bağlı görünür ama akım geçmez. İkinci yol oksitlenmedir: flux bittikten sonra eklemi uzun süre ısıtırsan sıcak lehim havayla tepkimeye girer ve matlaşır. Gerçek soğuk eklem çoğu zaman **aralıklı** temas eder: kart ısınınca ya da bastırınca çalışır, sonra kesilir.' },
        { h: 'Köprü' },
        { p: `Fazla lehim komşu pede taşarsa iki ayrı noktayı birleştirir. Modelde köprü, eklemdeki lehim ${fmt(V_BRIDGE, 1)} birimi aşınca **ve** komşu delikte de lehim varken oluşur. Farklı şeritleri birleştiren köprü kısa devredir; aynı şeritteki iki delik zaten bağlı olduğundan aralarındaki köprü elektriksel olarak zararsızdır (ama kötü işçiliktir; şerit kesilmişse zararlıdır).` },
        { formula: 'Köprü LED’i kısa devre ederken:  I = V / R ,  I_LED = 0\nNormal çalışmada:  I = (V − V_f) / R', where: `V = ${V5} V pil, R = ${R470} Ω, V_f ≈ ${fmt(VF, 1)} V (kırmızı LED). Köprülüyken ${fmt(iShort * 1000, 2)} mA dirençten ve köprüden geçer; düzeltilince ${fmt(iOk * 1000, 2)} mA LED’den geçer.` },
        { h: 'Düzeltme yöntemi' },
        { steps: ['**Bul**: eklemlerin görünüşüne bak; mat topak ve iki pedi birleştiren damla ara.', '**Açıkla**: hata akım yolunu kesiyor mu (açık devre), kestirme mi açıyor (kısa devre)?', `**Düzelt**: soğuk ekleme ısı + az taze tel; köprüye fitil (modelde ≈ ${fmt(WICK, 1)} birim/sn emer, yalnız erimiş lehimi).`, '**Doğrula**: eklemi yeniden incele, sonra devreyi çalıştır ya da ölç.'] },
        { box: 'mistake', text: 'Soğuk eklemin üstüne lehim yığmak: sorun lehim azlığı değil **ısı** eksikliğidir; topak büyür, altındaki boşluk kalır. Köprüyü havya ucuyla “sıyırmak” da çoğu zaman lehimi başka komşuya taşır; fazlayı karttan uzaklaştıran araç fitil ya da pompadır.' },
      ],
      questions: [
        {
          kind: 'kavram', diff: 1,
          q: 'Soğuk eklem ve lehim köprüsü devreyi nasıl etkiler? Birini “açık devre”, ötekini “kısa devre” diye adlandırmanın nedenini açıkla.',
          solution: ['Soğuk eklemde lehim pedi ya da bacağı ıslatmamıştır; metal teması yoktur. Akım yolunda bir halka kopmuştur: **açık devre**, akım sıfır.', 'Köprü iki ayrı noktayı (ayrı şerit ya da pedler) neredeyse sıfır dirençle birleştirir. Akım tasarlanmamış bir kestirme yoldan geçer: **kısa devre**.', 'Örnek: LED devresinde soğuk eklem LED’i söndürür çünkü akım hiç akmaz; LED’i köprüleyen lehim de LED’i söndürür ama bu kez akım akar, yalnız LED yerine köprüden geçer.'],
          answer: 'Soğuk eklem yolu keser (açık devre); köprü kestirme yol açar (kısa devre).',
        },
        {
          kind: 'devre', diff: 1,
          q: 'Ders kartında pil 5 V, direnç 470 Ω. LED’in iki bacağı arasında bir lehim köprüsü var (≈ 0 Ω). Dirençten ve LED’den kaçar mA geçer?',
          given: ['V = 5 V', 'R = 470 Ω', 'Köprü ≈ 0 Ω', 'V_f ≈ 1,9 V'],
          solution: ['Köprü LED’e paraleldir ve direnci ≈ 0 Ω: LED’in uçlarındaki gerilim ≈ 0 V olur.', 'LED’in iletmesi için ≈ 1,9 V gerekir; 0 V’ta akım geçirmez: I_LED = 0.', `Pilin tüm gerilimi dirence düşer: I = 5 / 470 ≈ ${fmt(iShort * 1000, 2)} mA; bu akımın tamamı köprüden geçer.`],
          answer: `Dirençten ≈ ${fmt(iShort * 1000, 2)} mA, LED’den 0 mA`,
          verify: [[iShort * 1000, 10.638, 0.001]],
        },
        {
          kind: 'hesap', diff: 2,
          q: 'Köprüyü fitille temizledikten ve soğuk eklemi düzelttikten sonra LED’den kaç mA geçer? Köprülü durumda dirençte harcanan güçle normal durumdakini karşılaştır.',
          given: ['V = 5 V', 'R = 470 Ω', 'V_f ≈ 1,9 V'],
          solution: [`Normal: I = (5 − 1,9) / 470 ≈ ${fmt(iOk * 1000, 2)} mA.`, `Dirençte güç (normal): P = (V − V_f)·I = 3,1 × ${fmt(iOk * 1000, 2)} mA ≈ ${fmt(pOk * 1000, 1)} mW.`, `Köprülü: P = V²/R = 25 / 470 ≈ ${fmt(pShort * 1000, 1)} mW.`, `Köprü dirençteki gücü ≈ ${fmt(pShort / pOk, 1)} katına çıkarır; çeyrek watt’lık direnç için yine güvenli, ama LED yanmaz ve pil boşa harcanır.`],
          answer: `≈ ${fmt(iOk * 1000, 2)} mA; direnç gücü ≈ ${fmt(pOk * 1000, 1)} mW (köprülüyken ≈ ${fmt(pShort * 1000, 1)} mW)`,
          verify: [[iOk * 1000, 6.596, 0.001], [pShort, iShort ** 2 * R470, 0.001]],
        },
        {
          kind: 'devre', diff: 2,
          q: 'Köprü temizlendi ama LED anodundaki (E8) eklem hâlâ soğuk. Multimetreyi gerilim kademesine alıp E şeridi ile G şeridi arasını ölçüyorsun. Kaç volt okursun? Bu ölçüm arızayı nasıl gösterir?',
          given: ['V = 5 V', 'R = 470 Ω', 'E8 açık devre'],
          hint: 'Akım yoksa dirençte gerilim düşer mi?',
          solution: ['Soğuk eklem yolu açtığı için devreden akım geçmez: I = 0.', 'Dirençteki düşüm I·R = 0: E şeridi pilin + ucuyla aynı potansiyelde, 5 V.', 'G şeridi pilin − ucuna bağlı: 0 V. Ölçüm: E–G arası 5 V.', `Sağlam devrede aynı ölçüm LED’in gerilimini, ≈ ${fmt(VF, 1)} V gösterirdi; köprü varken 0 V gösterirdi. Yani 5 V okumak “yol açık, akım yok” demektir; açık nokta LED’in bir bacağındadır.`],
          answer: `5 V (akım yok, dirençte düşüm yok); sağlamken ≈ ${fmt(VF, 1)} V, köprülüyken 0 V olurdu.`,
          verify: [[V5 - iOk * R470, VF, 0.001]],
        },
        {
          kind: 'hesap', diff: 1,
          q: 'Tel hızı 1,1 birim/sn, köprü eşiği 2,4 birim. Doğru ısıtılmış bir eklemde, yanındaki pedde de lehim varken teli en az kaç saniye verirsen köprü oluşur?',
          given: ['Tel hızı = 1,1 birim/sn', 'Köprü eşiği = 2,4 birim'],
          solution: ['Süre = eşik / hız.', `t = 2,4 / 1,1 ≈ ${fmt(tBridgeFeed, 2)} sn.`, 'Bu, ideal süre olan ≈ 1 sn’nin iki katından fazladır: köprü çoğu zaman dikkatsizlikten, teli “tutup kalmaktan” olur. Komşu ped boşsa aynı hacim yalnız “fazla lehim” olur.'],
          answer: `≈ ${fmt(tBridgeFeed, 2)} sn’den uzun`,
          verify: [[tBridgeFeed * FEED, V_BRIDGE, 0.001]],
        },
        {
          kind: 'hesap', diff: 2,
          q: 'Köprüdeki eklemde 2,8 birim lehim var. Fitil erimiş lehimi saniyede 0,9 birim emiyor. Lehim eridikten sonra fitili kaç saniye tutarsan köprü kalkar, kaç saniyede hacim ideal üst sınıra (1,7) iner?',
          given: ['Başlangıç = 2,8 birim', 'Fitil = 0,9 birim/sn', 'Köprü eşiği 2,4', 'İdeal üst sınır 1,7'],
          solution: [`Köprünün kalkması için: (2,8 − 2,4) / 0,9 ≈ ${fmt(tUnbridge, 2)} sn.`, `İdeale inmek için: (2,8 − 1,7) / 0,9 ≈ ${fmt(tIdeal, 2)} sn.`, 'Bu süreler lehim eridikten sonra başlar; önce 1–2 sn ısınma payı vardır. Daha uzun tutarsan eklem lehimsiz kalır, yeniden lehimlemek gerekir.'],
          answer: `≈ ${fmt(tUnbridge, 2)} sn’de köprü kalkar, ≈ ${fmt(tIdeal, 2)} sn’de ideal hacme iner`,
          verify: [[V_BR0 - WICK * tUnbridge, V_BRIDGE, 0.001], [tIdeal, 1.222, 0.001]],
        },
        {
          kind: 'yorum', diff: 2,
          q: 'Şeritli pertinakste iki köprü buldun: biri A3–A4 arasında, diğeri E3–F3 arasında. Hangisi zararlıdır? Zararsız görünen köprünün zararlı olabileceği bir durum söyle.',
          solution: ['A3 ve A4 aynı satırda, yani aynı bakır şeritte: zaten bağlılar. Köprü yeni bir bağlantı kurmaz, devreyi değiştirmez (yine de kötü işçiliktir).', 'E3 ve F3 farklı şeritlerde: iki ayrı düğümü birleştirir. F şeridinde başka bir parça varsa devre değişir: kısa devredir, fitille alınmalıdır.', 'İstisna: A şeridi A3 ile A4 arasında bilerek **kesilmişse** (şerit kesici ile iki ayrı devre yapılmışsa) aynı satırdaki köprü kesiği kapatır ve zararlı olur.', 'Örnek tam cevap: “E3–F3 zararlı (farklı şeritler). A3–A4 zararsız çünkü aynı bakır; ama şerit orada kesikse kesiği iptal eder.”'],
          answer: 'E3–F3 zararlı; A3–A4 aynı şeritte olduğu için zararsız, ancak şerit arada kesilmişse zararlı.',
        },
        {
          kind: 'yorum', diff: 2,
          q: 'Bir müşteri “radyom bazen çalışıyor, kasaya vurunca ya da ısınınca düzeliyor, sonra yine kesiliyor” diyor. Bu belirtiyi lehim hataları açısından yorumla ve arızayı nasıl arayacağını anlat.',
          solution: ['Aralıklı (kesik kesik) arıza, sabit bir açık ya da kısa devreden çok **zayıf temas** düşündürür: tipik neden soğuk eklem ya da çatlamış eklemdir.', 'Soğuk eklemde lehim pedi tam ıslatmamıştır; titreşim ya da ısıl genleşme teması bir kurar bir koparır.', 'Arama: kartı iyi ışıkta büyüteçle incele; özellikle büyük ve ağır parçaların (trafo, konnektör, büyük kondansatör) ve sık ısınan parçaların eklemlerine bak; mat, halka biçimli çatlaklı eklemler ara.', 'Doğrulama: kart çalışırken yalıtkan bir çubukla parçalara hafifçe dokunup arızanın tetiklendiği bölgeyi bul.', 'Düzeltme: şüpheli eklemleri yeniden ısıt, az taze tel ver; gerekirse eski lehimi fitille alıp yeniden lehimle.'],
          answer: 'Büyük olasılıkla soğuk/çatlak eklem; gözle ve hafif dokunma testiyle bulunup yeniden ısıtılarak düzeltilir.',
        },
        {
          kind: 'kavram', diff: 2,
          q: 'Soğuk eklemi düzeltmek için üstüne biraz daha lehim eklemek neden işe yaramaz? Doğru yöntemi açıkla. Flux’ı bitmiş bir eklemi uzun süre ısıtmak neden onu yine bozar?',
          solution: ['Soğuk eklemin sorunu lehim azlığı değil, ped ya da bacağın erime sıcaklığına çıkmamış olmasıdır: ıslatma yoktur.', 'Isıtmadan lehim eklemek topağı büyütür ama altındaki boşluğu kapatmaz: eklem hâlâ açıktır.', 'Doğrusu: havyayı ped + bacağa yaklaşık 2 sn dayamak, lehim eriyip akınca çok az taze tel vermek (içindeki flux oksidi çözer), yarım saniye bekleyip çekmek.', 'Flux bittikten sonra uzun ısıtma: sıcak lehim havayla tepkimeye girer, yüzey matlaşıp pürüzlenir; ıslatma bozulur ve eklem yeniden “soğuk” görünür. Ayrıca ped aşırı ısınıp kalkabilir.'],
          answer: 'Sorun ısıdır, lehim değil: yeniden ısıt + az taze tel; uzun ısıtma flux’ı bitirip oksitlenmeye yol açar.',
        },
        {
          kind: 'hesap', diff: 3,
          q: 'Aynı kartta köprü LED’i kısa devre ederken pil (5 V) ne kadar güç veriyor, köprü temizlenince ne kadar? Normal çalışmada pilin verdiği gücün yüzde kaçı LED’e gidiyor?',
          given: ['V = 5 V', 'R = 470 Ω', 'V_f ≈ 1,9 V'],
          solution: [`Köprülü: I = ${fmt(iShort * 1000, 2)} mA ⇒ P_pil = 5 × ${fmt(iShort * 1000, 2)} mA ≈ ${fmt(V5 * iShort * 1000, 1)} mW (hepsi dirençte ısı).`, `Normal: I = ${fmt(iOk * 1000, 2)} mA ⇒ P_pil = 5 × ${fmt(iOk * 1000, 2)} ≈ ${fmt(V5 * iOk * 1000, 1)} mW.`, `LED’in gücü: 1,9 × ${fmt(iOk * 1000, 2)} ≈ ${fmt(VF * iOk * 1000, 1)} mW ⇒ oran = 1,9 / 5 = %${fmt((VF / V5) * 100, 0)}.`, 'Yorum: köprülü devre daha çok güç çeker ama hiç ışık vermez; normal devrede gücün geri kalanı dirençte ısıya döner.'],
          answer: `Köprülü ≈ ${fmt(V5 * iShort * 1000, 1)} mW, normal ≈ ${fmt(V5 * iOk * 1000, 1)} mW; LED’e giden pay ≈ %${fmt((VF / V5) * 100, 0)}`,
          verify: [[V5 * iShort * 1000, pShort * 1000, 0.001], [(VF * iOk) / (V5 * iOk), 0.38, 0.001]],
        },
        {
          kind: 'tasarim', diff: 3,
          q: 'Lehimlenmiş bir LED devresi (5 V, 470 Ω, kırmızı LED) çalışmıyor. Yalnız bir multimetreyle soğuk eklemi, köprüyü ve ters takılmış LED’i birbirinden ayıracak bir **arıza bulma prosedürü** tasarla. Her durumda hangi ölçümde ne okumayı beklediğini yaz.',
          solution: ['Ölçüm 1 — besleme: pil uçları ≈ 5 V mu? Değilse sorun pildedir.', `Ölçüm 2 — LED uçları arası gerilim (devre çalışırken): sağlamsa ≈ ${fmt(VF, 1)} V; köprü LED’i kısa devre ediyorsa ≈ 0 V; LED’in yolunda açık devre (soğuk eklem) varsa ya da LED ters takılıysa ≈ 5 V (akım yok).`, `Ölçüm 3 — direnç uçları: sağlamsa ≈ 3,1 V; köprülüyken ≈ 5 V; açık devre ya da ters LED’de ≈ 0 V.`, 'Ölçüm 2’de 5 V okunduysa açık devre ile ters LED’i ayırmak için: (a) gücü kes, LED’in iki bacağının kendi pediyle sürekliliğini ölç (ohm/buzzer kademesi, bacak ucu – ped); süreklilik yoksa soğuk eklem. (b) Süreklilik varsa diyot kademesinde LED yönünü kontrol et ya da baskıdaki + işaretine bak.', 'Köprü şüphesinde: gücü kesip komşu şeritler arasında süreklilik ölç; ≈ 0 Ω köprüyü doğrular.', 'Her düzeltmeden sonra Ölçüm 2’yi tekrarla.', 'Değerlendirmede beklenen: gerilim ölçümüyle sınıflandırma (≈1,9 / 0 / 5 V), güç kapalıyken süreklilik ölçümü, LED yönü kontrolü ve sırayla daraltma mantığı.'],
          answer: `LED uçları: ≈ ${fmt(VF, 1)} V sağlam, 0 V köprü, 5 V açık devre ya da ters LED; ayrımı güç kapalıyken süreklilik ve diyot testiyle yap.`,
        },
      ],
    },

    // ============================================================ 13.4
    {
      id: 'l13-kit',
      intro: [
        { h: 'PCB’nin yapısı' },
        { p: '**Baskı devre kartında (PCB)** bağlantılar önceden çizilmiş bakır izlerle yapılmıştır: sana yalnız parçayı doğru yere, doğru yönde takıp lehimlemek kalır. Yeşil **lehim maskesi** izleri örter; lehim maskeye tutunmaz, yalnız açık pedlere tutunur. **Beyaz baskı (silkscreen)** parçanın adını, yerini ve yönünü gösterir.' },
        { table: { head: ['Katman', 'Malzeme', 'Görevi'], rows: [['Taban', 'FR4: cam elyaf + epoksi', 'Taşıyıcı, yalıtkan'], ['Bakır', '≈ 35 µm folyo', 'İz ve pedler: akımı taşır'], ['Lehim maskesi', 'Isıya dayanıklı lak', 'İzleri korur, lehimin yayılmasını önler'], ['Beyaz baskı', 'Boya', 'Parça adı, yeri, yönü']] } },
        { h: 'Beyaz baskıyı okumak ve yönlü parçalar' },
        { table: { head: ['Harf', 'Parça', 'Yönlü mü?'], rows: [['R', 'Direnç', 'Hayır'], ['C', 'Kondansatör', 'Elektrolitikse evet: gövdedeki şerit − bacak'], ['D', 'Diyot, LED', 'Evet: uzun bacak anot (+), düz kenar katot'], ['Q', 'Transistör', 'Evet: düz yüz baskıdaki şekle uyar'], ['U', 'Entegre', 'Evet: çentik/nokta 1 numaralı bacak'], ['S', 'Düğme, anahtar', 'Çoğunlukla hayır']] } },
        { p: 'Yerleşim sırası **alçaktan yükseğe**: yatık dirençler ve diyotlar → entegre (soketi) → transistör, düğme → LED → elektrolitik kondansatör → kablolar. Kart ters çevrilince alçak parçalar masaya dayanıp yerinde kalır. Kablo ucu da bir bacak gibi lehimlenir: lehimsiz kablo ucu bağlı sayılmaz.' },
        { h: 'LED kitinin hesabı' },
        { formula: 'I = (V − V_f) / R      P_R = I² · R      P_LED = V_f · I', where: `V = ${V9} V pil, R = ${R470} Ω, V_f ≈ ${fmt(VF, 1)} V. I ≈ ${fmt(iKit * 1000, 1)} mA; dirençte ≈ ${fmt(pR470 * 1000, 0)} mW (çeyrek watt’lık direnç için yeterli), LED’de ≈ ${fmt(pLed * 1000, 0)} mW.` },
        { p: `FR4 pedi 330 °C uçla ≈ ${fmt(tPcb, 1)} sn’de erime çizgisine varır; bir eklemin tamamı (ısıt, ≈ 0,9 sn tel, ≈ 0,6 sn bekle) ≈ ${fmt(T_JOINT, 1)} sn sürer. LED ve elektrolitik kondansatör ısıya en duyarlı parçalardır: aynı bacağı defalarca uzun ısıtmak onları bozabilir.` },
        { box: 'mistake', text: 'Yönü lehimden **sonra** kontrol etmek: ters takılmış bir LED’i ya da entegreyi sökmek, takmaktan çok daha zordur ve pedi yıpratır. Yönü havyayı almadan önce beyaz baskıyla karşılaştır. Bütün parçaları birden takıp sonra lehimlemek de yanlıştır: kart çevrilince yarısı düşer.' },
      ],
      questions: [
        {
          kind: 'kavram', diff: 1,
          q: 'Bir PCB’deki dört katmanı (taban, bakır, lehim maskesi, beyaz baskı) sırala ve her birinin görevini açıkla. Lehim maskesi olmasaydı lehim yaparken ne zorlaşırdı?',
          solution: ['Taban (FR4, cam elyaf + epoksi): kartı taşır ve yalıtır.', 'Bakır (≈ 35 µm): iz ve pedler; akımı taşır.', 'Lehim maskesi (genelde yeşil lak): izleri örter, oksitlenmeden korur; lehim maskeye tutunmaz, yalnız açık pedlere tutunur.', 'Beyaz baskı: parça adı (R1, D1), yeri ve yönü; montaj kılavuzudur.', 'Maske olmasaydı lehim açıktaki izlere yayılır, komşu izler arasında köprü kurmak çok kolaylaşırdı.'],
          answer: 'Taban taşır, bakır iletir, maske korur ve lehimi pede sınırlar, baskı yer ve yönü gösterir; maskesiz kartta köprü kolaylaşır.',
        },
        {
          kind: 'kavram', diff: 1,
          q: 'Beyaz baskıda R1, C1, D1, Q1, U1 ve S1 yazıyor. Her harf hangi parçayı gösterir? Bunlardan hangilerinin yönüne mutlaka bakmalısın ve yönü nasıl anlarsın?',
          solution: ['R: direnç (yönsüz). S: düğme/anahtar (çoğunlukla yönsüz).', 'C: kondansatör; **elektrolitikse yönlü**: gövdedeki şerit − bacağı gösterir, baskıdaki + işaretinin karşısına gelir.', 'D: diyot/LED; **yönlü**: LED’de uzun bacak anot (+), gövdenin düz kenarı katot.', 'Q: transistör; **yönlü**: gövdenin düz yüzü baskıdaki şekle uyar.', 'U: entegre; **yönlü**: çentik ya da nokta 1 numaralı bacağı gösterir, baskıdaki çentikle hizalanır.'],
          answer: 'R direnç, C kondansatör, D diyot/LED, Q transistör, U entegre, S anahtar; C (elektrolitik), D, Q, U yönlüdür.',
        },
        {
          kind: 'devre', diff: 1,
          q: 'LED kitinde 9 V pil, R1 = 470 Ω ve kırmızı LED (V_f ≈ 1,9 V) seri bağlı. LED akımı kaç mA?',
          given: ['V = 9 V', 'R = 470 Ω', 'V_f ≈ 1,9 V'],
          solution: ['Dirence kalan gerilim: 9 − 1,9 = 7,1 V.', `I = 7,1 / 470 ≈ ${fmt(iKit * 1000, 2)} mA.`, 'Tipik 5 mm LED’in sürekli akım sınırı ≈ 20 mA’dir; bu değer güvenli bir parlaklık verir.'],
          answer: `≈ ${fmt(iKit * 1000, 1)} mA`,
          verify: [[iKit * 1000, 15.106, 0.001]],
        },
        {
          kind: 'hesap', diff: 2,
          q: 'Aynı kitte R1 yerine 1 kΩ takılsaydı LED akımı ve dirençte harcanan güç ne olurdu? Bu güç çeyrek watt’lık (250 mW) direnç için uygun mu?',
          given: ['V = 9 V', 'R = 1000 Ω', 'V_f ≈ 1,9 V'],
          solution: ['Dirence kalan: 9 − 1,9 = 7,1 V.', `I = 7,1 / 1000 = ${fmt(i1k * 1000, 1)} mA.`, `P = I²·R = (${fmt(i1k, 4)})² × 1000 ≈ ${fmt(p1k * 1000, 1)} mW.`, `250 mW’ın yaklaşık %${fmt((p1k / 0.25) * 100, 0)}’i: çok rahat. LED daha sönük yanar.`],
          answer: `≈ ${fmt(i1k * 1000, 1)} mA, ≈ ${fmt(p1k * 1000, 1)} mW; uygun`,
          verify: [[p1k, (V9 - VF) ** 2 / 1000, 0.001]],
        },
        {
          kind: 'hesap', diff: 2,
          q: '470 Ω’lu LED kitinde (9 V) direncin gücü, LED’in gücü ve pilin verdiği toplam güç nedir? Güç dengesini (veren = harcayan) göster.',
          given: ['V = 9 V', 'R = 470 Ω', 'V_f ≈ 1,9 V'],
          solution: [`I ≈ ${fmt(iKit * 1000, 2)} mA.`, `P_R = I²·R ≈ ${fmt(pR470 * 1000, 1)} mW.`, `P_LED = V_f·I ≈ ${fmt(pLed * 1000, 1)} mW.`, `P_pil = V·I ≈ ${fmt(pBat * 1000, 1)} mW = ${fmt(pR470 * 1000, 1)} + ${fmt(pLed * 1000, 1)}. Pilin verdiği gücün %${fmt((pR470 / pBat) * 100, 0)}’i dirençte ısıya döner.`],
          answer: `P_R ≈ ${fmt(pR470 * 1000, 0)} mW, P_LED ≈ ${fmt(pLed * 1000, 0)} mW, P_pil ≈ ${fmt(pBat * 1000, 0)} mW`,
          verify: [[pR470 + pLed, pBat, 0.001]],
        },
        {
          kind: 'hesap', diff: 3,
          q: 'Tipik bir 9 V alkalin pilin kapasitesi yaklaşık 500 mAh’tır. LED kiti (≈ 15,1 mA) bu pille sürekli açık kalırsa yaklaşık kaç saat yanar? Hesabın neden yalnız kaba bir tahmin olduğunu açıkla.',
          given: ['Kapasite ≈ 500 mAh (tipik)', `I ≈ ${fmt(iKit * 1000, 1)} mA`],
          solution: [`t ≈ kapasite / akım = 500 / ${fmt(iKit * 1000, 2)} ≈ ${fmt(hours, 0)} saat.`, 'Kaba tahmin çünkü: pil boşaldıkça gerilimi 9 V’tan düşer, (V − V_f)/R ile akım da azalır; kapasite akıma ve sıcaklığa bağlıdır; “500 mAh” üreticiye göre değişen tipik bir değerdir.', 'Gerilim düştükçe akım azaldığı için gerçek süre biraz daha uzun olabilir ama LED giderek sönükleşir.'],
          answer: `≈ ${fmt(hours, 0)} saat (kaba tahmin)`,
          verify: [[hours * iKit * 1000, BAT_MAH, 0.001]],
        },
        {
          kind: 'hesap', diff: 2,
          q: `LED kitinde R1 ve D1’in dört bacağı ile iki kablo ucu lehimlenecek. FR4 pedi 330 °C’de ≈ ${fmt(tPcb, 2)} sn’de erir, sonra ≈ 0,9 sn tel verilir ve ≈ 0,6 sn beklenir. Havyanın eklemlere değdiği toplam süre ne kadardır?`,
          given: ['Eklem sayısı = 6', `Isıtma ≈ ${fmt(tPcb, 2)} sn`, 'Tel ≈ 0,9 sn', 'Bekleme ≈ 0,6 sn'],
          solution: [`Bir eklem: ${fmt(tPcb, 2)} + 0,9 + 0,6 ≈ ${fmt(T_JOINT, 2)} sn.`, `6 eklem: 6 × ${fmt(T_JOINT, 2)} ≈ ${fmt(JOINTS * T_JOINT, 1)} sn.`, 'İşin asıl süresi havyada değil hazırlıkta geçer: parçayı tanımak, yönünü doğrulamak, eklemi incelemek.'],
          answer: `≈ ${fmt(JOINTS * T_JOINT, 1)} sn`,
          verify: [[JOINTS * T_JOINT, 19.51, 0.01]],
        },
        {
          kind: 'kavram', diff: 2,
          q: '555 flaşör kitinden üç direnç, bir 555 entegresi, bir LED, bir 10 µF elektrolitik kondansatör ve pil kabloları çıktı. Hangi sırayla takıp lehimlersin, neden? Hangilerinin yönüne bakarsın?',
          solution: ['Sıra alçaktan yükseğe: dirençler → 555 (ya da soketi) → LED → elektrolitik kondansatör → pil kabloları.', 'Neden: lehim alt yüze yapılır; kart ters çevrilince alçak parçalar masaya dayanıp yerinde kalır. Önce yüksek parça takılırsa kart onun üstünde durur, alçak parçalar düşer ya da eğri kalır.', 'Yön: 555’in çentiği baskıdaki çentikle aynı yönde; LED’in uzun bacağı + işaretli deliğe; kondansatörün şeritli (−) bacağı + işaretinin karşısına; kırmızı kablo +, siyah −.', 'Dirençlerin yönü yoktur, yalnız değerleri (renk kodu) R1, R2, R3 ile eşleştirilir.'],
          answer: 'Dirençler → 555 → LED → kondansatör → kablolar; yönüne bakılacaklar 555, LED, elektrolitik kondansatör (ve kablo kutbu).',
        },
        {
          kind: 'yorum', diff: 2,
          q: 'Kiti bitirdin ama LED yanmıyor. Ölçünce LED’in uçlarında yaklaşık 9 V var ve devreden akım geçmiyor; eklemlerin hepsi parlak ve içbükey. En olası neden nedir? Bu durum LED için zararlı olabilir mi?',
          solution: ['Eklemler iyi göründüğüne ve LED uçlarında pilin neredeyse tüm gerilimi bulunduğuna göre akım LED’de duruyor: en olası neden LED’in **ters** takılmasıdır (ters polarma).', 'Diyot ters yönde akım geçirmez; dirençte akım olmadığı için düşüm yoktur, 9 V’un tamamı LED’in uçlarında görünür.', 'Zarar: LED veri sayfalarında ters gerilim sınırı tipik olarak yalnız ≈ 5 V’tur. 9 V ters gerilim bu sınırı aşar; LED ters yönde delinebilir (dirençle sınırlı bir ters akım akabilir) ve zarar görebilir.', 'Çözüm: gücü kes, LED’i pompa/fitille sök, + işaretine göre çevirip yeniden lehimle; LED yine yanmazsa değiştir.'],
          answer: 'LED büyük olasılıkla ters takılmış; 9 V ters gerilim tipik 5 V sınırını aştığı için LED zarar görmüş olabilir.',
        },
        {
          kind: 'yorum', diff: 3,
          q: 'Bir öğrenci aynı LED bacağını “daha güzel olsun” diye üç kez yeniden lehimledi ve LED bozuldu. Bunu açıkla. Modelde 330 °C uçla LED bacağına kesintisiz yaklaşık 6,3 sn dayanılırsa LED bozuluyor; tek bir eklem ne kadar sürüyordu?',
          given: [`Bir eklem ≈ ${fmt(T_JOINT, 1)} sn`, 'LED sınırı ≈ 6,3 sn (330 °C, FR4)'],
          solution: [`Tek eklem ≈ ${fmt(T_JOINT, 1)} sn sürer: sınırın yaklaşık yarısı; doğru teknikte sorun yoktur.`, `Üç kez lehimlemek toplam ≈ 3 × ${fmt(T_JOINT, 1)} ≈ ${fmt(3 * T_JOINT, 1)} sn ısı demektir. Isı her seferinde bacak üzerinden LED’in yarı iletken yongasına taşınır.`, 'Bacak sıcakken biriken ısı hasarı soğuyunca geri alınmaz: denemeler birbirine eklenir ve sınır aşılır.', 'Örnek tam cevap: “Her ısıtma LED’e ısı taşır; toplam süre parçanın dayanma sınırını aştı. İyi görünen eklemi yeniden ısıtma; düzeltmen gerekirse arada soğumasını bekle ve kısa tut.”'],
          answer: `Tek eklem ≈ ${fmt(T_JOINT, 1)} sn; üç deneme ≈ ${fmt(3 * T_JOINT, 1)} sn ile sınır aşıldı.`,
        },
        {
          kind: 'tasarim', diff: 3,
          q: 'LED kitini 9 V pille LED akımı yaklaşık 10 mA olacak biçimde yeniden tasarla: direnci hesapla, E12 serisinden (… 470, 560, 680, 820, 1000 …) bir değer seç, seçimin gerçek akımını ve dirençteki gücü bul, seçimini gerekçelendir.',
          given: ['V = 9 V', 'V_f ≈ 1,9 V', 'Hedef ≈ 10 mA', 'E12: 560, 680, 820 Ω'],
          solution: [`Gereken direnç: R = (9 − 1,9) / 0,010 = ${fmt(R_CALC, 0)} Ω (standart değil).`, `E12’de komşular 680 Ω ve 820 Ω. 680 Ω → I = 7,1 / 680 ≈ ${fmt(iE12 * 1000, 2)} mA; 820 Ω → ≈ ${fmt((7.1 / 820) * 1000, 2)} mA.`, `680 Ω seçilir: hedefe en yakın ve LED’in 20 mA sınırının çok altında. Güç: P = I²·R ≈ ${fmt(pE12 * 1000, 0)} mW, çeyrek watt’lık direnç yeterli.`, 'Pil boşaldıkça gerilim düşer, akım biraz azalır; hedef “≈ 10 mA” olduğu için bu kabul edilebilir. Daha sönük ama daha uzun ömürlü istenirse 820 Ω da gerekçeli bir seçimdir.'],
          answer: `680 Ω: I ≈ ${fmt(iE12 * 1000, 1)} mA, P ≈ ${fmt(pE12 * 1000, 0)} mW`,
          verify: [[iE12 * 1000, 10.441, 0.001], [pE12, (V9 - VF) * iE12, 0.001]],
        },
      ],
    },

    // ============================================================ 13.5
    {
      id: 'l13-sokme',
      intro: [
        { h: 'Önce lehimi al' },
        { p: 'Lehimli bir parça çekilerek çıkarılmaz: önce **lehim alınır**. **Pompa** yaylı bir pistonla vakum yapar; eklem eritilir, uç dayanır, düğmeye basılır. **Fitil** ince bakır tellerden örülmüş bir şerittir; ekleme konup üstüne havyayla bastırılınca erimiş lehimi kılcallıkla emer. İkisi de yalnız **erimiş** lehimde çalışır.' },
        { table: { head: ['Özellik', 'Pompa', 'Fitil'], rows: [['Çalışma', 'Vakum', 'Kılcal emme'], ['Modelde', `Bir basışta lehimin %${fmt((1 - PUMP_KEEP) * 100, 0)}’ini çeker`, `≈ ${fmt(WICK, 1)} birim/sn`], ['En iyi olduğu iş', 'Delikteki bol lehim', 'Köprü, ince kalıntı, yüzey temizliği'], ['Dikkat', 'Lehim erimeden basma', 'Uzun tutarsan ped aşırı ısınır']] } },
        { p: `Modelde pompadan sonra eklemde ${fmt(PUMP_CLEAR, 1)} birimden az lehim kalırsa bacak serbesttir; tek basışta boşalabilecek en dolu eklem ${fmt(PUMP_CLEAR, 1)} / ${fmt(PUMP_KEEP, 2)} ≈ ${fmt(PUMP_ONE, 2)} birimdir.` },
        { h: 'Kalkmış ped ve ısı dozu' },
        { p: `Ped uzun süre aşırı ısıtılırsa yapıştırıcısı bozulur ve bakır karttan **kalkar**. Modelde ped ${LIFT_T} °C’nin üstünde kaldıkça bir ısı dozu biriktirir; doz soğuyunca **sıfırlanmaz** ve sınırı aşınca ped kalkar. Şeritli pertinakste (τ = ${fmt(TAU_S, 1)} sn) 330 °C uçla ped ${LIFT_T} °C’yi ancak ≈ ${fmt(tLift330, 1)} sn sonra geçer; 450 °C uçla ≈ ${fmt(tLift450, 1)} sn’de geçer. 300 °C uçta ped eşiğe hiç ulaşamaz.` },
        { table: { head: ['Uç', 'Lehimin erimesi (şerit)', 'Ped eşiği geçişi'], rows: [[`330 °C`, `${fmt(tS330, 1)} sn`, `${fmt(tLift330, 1)} sn`], ['450 °C', `${fmt(tS450, 1)} sn`, `${fmt(tLift450, 1)} sn`]] } },
        { p: 'Kalkmış ped geri yapıştırılmaz. “Bu bacak **nereye** bağlı olmalıydı?” diye sorulur: o şerit ya da izin sağlam herhangi bir noktasına kısa bir **jumper kablo** çekilip iki ucu lehimlenir.' },
        { steps: ['Devrenin gücünü kes.', 'Parçanın bütün eklemlerinden lehimi al (pompa ya da fitil).', 'Bacakların serbest olduğunu doğrula; zorlamadan çıkar.', 'Delik ve pedleri kontrol et, kalıntıyı fitille temizle.', 'Yeni parçayı doğru değer ve yönde tak, lehimle, eklemleri incele.'] },
        { box: 'mistake', text: 'Lehim erimeden bacağı penseyle çekmek: ped bacakla birlikte gelir. Pompayı soğuk ekleme basmak: katı lehim çekilmez. İnatçı eklemde sıcaklığı artırmadan önce ucu temizle ve biraz **taze lehim** ver: ısı köprüsü kurar, flux getirir.' },
      ],
      questions: [
        {
          kind: 'kavram', diff: 1,
          q: 'Pompa ve fitil nasıl çalışır? İkisinin de neden yalnız erimiş lehimde işe yaradığını ve hangi işe hangisinin daha uygun olduğunu açıkla.',
          solution: ['Pompa: yaylı piston kurulur; eklem eritilir, uç dayanır, düğmeye basılınca piston geri fırlar ve oluşan vakum sıvı lehimi hazneye çeker.', 'Fitil: ince bakır tellerden örgü; erimiş lehim kılcallıkla tellerin arasına çekilir.', 'Katı lehim akmaz: ne vakumla emilir ne kılcallıkla çekilir. Bu yüzden her iki araçta da önce eklem erime sıcaklığına çıkarılır.', 'Pompa delikteki bol lehimi boşaltmak için; fitil köprü, ince kalıntı ve yüzey temizliği için daha uygundur.'],
          answer: 'Pompa vakumla, fitil kılcallıkla erimiş lehimi alır; pompa bol lehime, fitil köprü ve ince temizliğe uygundur.',
        },
        {
          kind: 'hesap', diff: 1,
          q: 'Pompa her basışta lehimin %85’ini çekiyor (%15’i kalıyor). İdeal bir eklemde 1 birim lehim var. Tek basıştan sonra kaç birim kalır? 0,2 birimin altı temiz sayılıyorsa bacak serbest mi?',
          given: ['Başlangıç = 1 birim', 'Kalan oran = 0,15', 'Temiz sınırı = 0,2 birim'],
          solution: [`Kalan = 1 × 0,15 = ${fmt(1 * PUMP_KEEP, 2)} birim.`, `${fmt(PUMP_KEEP, 2)} < 0,2: temiz; bacak serbest.`],
          answer: `${fmt(PUMP_KEEP, 2)} birim; bacak serbest (tek basış yeter)`,
          verify: [[1 * PUMP_KEEP, 0.15, 0.001], [pumpCount(1), pumpLog(1), 0.001]],
        },
        {
          kind: 'hesap', diff: 2,
          q: 'Fazla lehimli bir eklemde 2 birim, köprülü bir eklemde 2,8 birim lehim var. Her biri için pompaya kaç kez basman gerekir? (Her basışta %15 kalır, 0,2 birimin altı temiz.)',
          given: ['Kalan oran = 0,15', 'Temiz sınırı = 0,2'],
          hint: 'n basıştan sonra kalan = v₀ · 0,15ⁿ.',
          solution: [`2 birim: 1. basış → ${fmt(2 * PUMP_KEEP, 2)} (> 0,2), 2. basış → ${fmt(2 * PUMP_KEEP ** 2, 3)}: **2 basış**.`, `2,8 birim: 1. → ${fmt(2.8 * PUMP_KEEP, 2)}, 2. → ${fmt(2.8 * PUMP_KEEP ** 2, 3)}: **2 basış**.`, 'Genel: n ≥ ln(0,2 / v₀) / ln(0,15). Her basıştan önce lehim yeniden erimiş olmalıdır.'],
          answer: `İkisi için de ${pumpCount(2)} basış`,
          verify: [[pumpCount(2), pumpLog(2), 0.001], [pumpCount(2.8), pumpLog(2.8), 0.001]],
        },
        {
          kind: 'hesap', diff: 2,
          q: 'Tek bir pompa basışıyla temizlenebilecek (bacağı serbest bırakacak) en dolu eklemde kaç birim lehim olabilir?',
          given: ['Kalan oran = 0,15', 'Temiz sınırı = 0,2 birim'],
          solution: ['Tek basıştan sonra kalan: v₀ · 0,15 < 0,2.', `v₀ < 0,2 / 0,15 ≈ ${fmt(PUMP_ONE, 2)} birim.`, 'İdeal eklem (≈ 1 birim) tek basışta boşalır; fazla lehimli eklemler (> 1,7) en az iki basış ister.'],
          answer: `≈ ${fmt(PUMP_ONE, 2)} birim`,
          verify: [[PUMP_ONE * PUMP_KEEP, PUMP_CLEAR, 0.001]],
        },
        {
          kind: 'devre', diff: 2,
          q: 'Tamir kartında 5 V pil ve kırmızı LED (V_f ≈ 1,9 V) ile yanlışlıkla 4,7 kΩ direnç lehimlenmiş. LED akımı kaç mA? LED’den en az 5 mA geçmesi için direnç en çok kaç ohm olmalıdır?',
          given: ['V = 5 V', 'V_f ≈ 1,9 V', 'R = 4700 Ω', 'İstenen ≥ 5 mA'],
          solution: ['Dirence kalan: 5 − 1,9 = 3,1 V.', `Şimdiki akım: 3,1 / 4700 ≈ ${fmt(iWrong * 1000, 2)} mA: LED zor seçilir.`, `5 mA için: R = 3,1 / 0,005 = ${fmt(R_MAX5, 0)} Ω; bunun altında bir standart değer seçilir (560 Ω ya da 470 Ω).`, `470 Ω ile: ${fmt(iRepair * 1000, 2)} mA.`],
          answer: `≈ ${fmt(iWrong * 1000, 2)} mA; direnç ≤ ${fmt(R_MAX5, 0)} Ω olmalı (ör. 470 Ω → ${fmt(iRepair * 1000, 1)} mA)`,
          verify: [[iWrong * 1000, 0.6596, 0.001], [R_MAX5, 620, 0.001]],
        },
        {
          kind: 'hesap', diff: 3,
          q: `Şeritli pertinakste (τ = ${fmt(TAU_S, 1)} sn) inatçı bir eklemi sökmek için ucu 330 °C’den 450 °C’ye çıkarmayı düşünüyorsun. Lehimin (183 °C) erime süresi ne kadar kısalır? Ders tablosuna göre pedin kalkma süresi 330 °C’de ≈ ${fmt(LIFT330, 1)} sn, 450 °C’de ≈ ${fmt(LIFT450, 1)} sn. Hata payın kaç kat küçülür?`,
          given: [`τ = ${fmt(TAU_S, 1)} sn`, 'T_oda = 25 °C', `Kalkma: ${fmt(LIFT330, 1)} sn → ${fmt(LIFT450, 1)} sn`],
          solution: [`330 °C: t = 2,6 · ln(305/147) ≈ ${fmt(tS330, 2)} sn.`, `450 °C: t = 2,6 · ln(425/267) ≈ ${fmt(tS450, 2)} sn. Kazanç ≈ ${fmt(tS330 - tS450, 2)} sn.`, `Hata payı: ${fmt(LIFT330, 1)} / ${fmt(LIFT450, 1)} ≈ ${fmt(LIFT330 / LIFT450, 1)} kat küçülür.`, 'Sökme lehimlemeden uzun sürer (ısıt, pompala, yeniden ısıt, fitille); 450 °C’de toplam süre pedin dayanma süresini kolayca aşar. Değmez: 330–350 °C’de kal, ısı aktarımını artır (temiz uç, taze lehim).'],
          answer: `Erime ≈ ${fmt(tS330, 2)} → ${fmt(tS450, 2)} sn (≈ ${fmt(tS330 - tS450, 1)} sn kazanç); hata payı ≈ ${fmt(LIFT330 / LIFT450, 1)} kat küçülür.`,
          verify: [[tS330, tEuler(TAU_S, TIP, MELT), 0.01], [tS450, tEuler(TAU_S, 450, MELT), 0.01]],
        },
        {
          kind: 'hesap', diff: 3,
          q: `Ped ${LIFT_T} °C’nin üstünde kaldıkça ısı dozu biriktiriyor. Şeritli pertinakste (τ = ${fmt(TAU_S, 1)} sn) havyayı lehimli ekleme kesintisiz dayarsan ped ${LIFT_T} °C’yi 330 °C uçla ve 450 °C uçla kaçıncı saniyede geçer? 300 °C uçla ne olur?`,
          given: [`τ = ${fmt(TAU_S, 1)} sn`, 'T_oda = 25 °C', `Eşik = ${LIFT_T} °C`],
          solution: [`330 °C: t = 2,6 · ln(305/10) ≈ ${fmt(tLift330, 2)} sn. Ped eşiği ancak az bir farkla aşar; doz yavaş birikir.`, `450 °C: t = 2,6 · ln(425/130) ≈ ${fmt(tLift450, 2)} sn; ped eşiğin çok üstüne çıkar, doz hızlı birikir.`, '300 °C: ped uçtan sıcak olamaz; 320 °C’ye hiç ulaşmaz, doz birikmez, ped kalkmaz.', 'Sonuç: sıcaklık arttıkça hasara kalan süre çok hızlı kısalır.'],
          answer: `330 °C: ≈ ${fmt(tLift330, 1)} sn; 450 °C: ≈ ${fmt(tLift450, 1)} sn; 300 °C: hiç geçmez.`,
          verify: [[tLift330, tEuler(TAU_S, TIP, LIFT_T), 0.01], [tLift450, tEuler(TAU_S, 450, LIFT_T), 0.01]],
        },
        {
          kind: 'kavram', diff: 2,
          q: 'LED’in katot pedi (G8) kalktı; bacak artık G şeridinden kopuk. Bu arızayı neden ped yapıştırarak değil jumper kabloyla onarırsın? Kablonun öbür ucunu nereye lehimleyeceğine nasıl karar verirsin?',
          solution: ['Kalkmış pedin bakırı ve yapıştırıcısı ısıdan bozulmuştur; geri yapıştırılsa da güvenilir elektriksel ve mekanik bağlantı vermez.', 'Asıl soru “bu bacak nereye bağlı olmalıydı?”dır: cevap G şerididir.', 'G şeridi üzerindeki sağlam herhangi bir nokta (ör. G5) aynı düğümdür; kablo bacaktan oraya çekilir.', 'Kablo olabildiğince kısa tutulur, iki ucu da lehimlenir; sonra devre çalıştırılıp doğrulanır.'],
          answer: 'Kalkan ped güvenilmez; bacak, bağlı olması gereken bakırın (G şeridi) sağlam bir noktasına kısa bir kabloyla bağlanır.',
        },
        {
          kind: 'yorum', diff: 2,
          q: 'Bir arkadaşın aynı pedi 5’er saniyelik dört denemede (arada soğumasını bekleyerek) 450 °C uçla ısıttı ve ped kalktı. “Her seferinde soğumasını bekledim, neden kalktı?” diye soruyor. Ders modeline göre yorumla.',
          solution: ['Modelde ped hasarı bir **ısı dozu**dur: ped eşiğin (320 °C) üstünde kaldığı her an doz birikir.', 'Doz soğuyunca **sıfırlanmaz**: dört kısa ısıtma, toplamda bir uzun ısıtmayla aynı yere varır.', `450 °C uçla ped eşiği ≈ ${fmt(tLift450, 1)} sn’de aşar; her 5 sn’lik denemede ≈ ${fmt(5 - tLift450, 1)} sn eşiğin üstünde kalır ve doz yüksek sıcaklıkta hızlı birikir.`, 'Örnek tam cevap: “Beklemek parçayı soğutur ama hasarı geri almaz. Sıcaklığı 330–350 °C’ye düşür, her denemeyi kısa tut ve sıcaklık yerine ısı aktarımını (temiz uç, taze lehim) artır.”'],
          answer: 'Isı dozu birikir ve soğuyunca sıfırlanmaz; dört deneme toplamda sınırı aştı.',
        },
        {
          kind: 'yorum', diff: 3,
          q: 'Tamir kartında önce jumper kabloyu çekip lehimledin; LED çok sönük yanıyor (4,7 kΩ hâlâ takılı). Sonra direnci 470 Ω ile değiştirdin. İki durumdaki LED akımlarını karşılaştırarak gözlemi yorumla. Simülatördeki “LED ışık veriyor” eşiği 0,3 mA ise ilk durum bu eşiği geçer mi?',
          given: ['V = 5 V', 'V_f ≈ 1,9 V', 'R: 4700 Ω → 470 Ω'],
          solution: [`4,7 kΩ: I ≈ ${fmt(iWrong * 1000, 2)} mA > 0,3 mA: ışık verir ama çok sönük. Jumper bağlantıyı kurmuş, yani onarım doğru.`, `470 Ω: I ≈ ${fmt(iRepair * 1000, 2)} mA, yaklaşık ${fmt(iRepair / iWrong, 0)} kat (direnç oranı kadar) fazla: LED parlak yanar.`, 'Yorum: sönük ışık bağlantı sorunu değil, değer sorunudur. Akım (V − V_f)/R ile R’ye ters orantılıdır; arızayı ayırmak için önce yolu (jumper), sonra değeri (direnç) düzeltmek doğru sıradır.'],
          answer: `${fmt(iWrong * 1000, 2)} mA (eşiği geçer, sönük) → ${fmt(iRepair * 1000, 2)} mA (parlak); fark direnç oranı kadar.`,
          verify: [[iRepair / iWrong, R_WRONG / R470, 0.001]],
        },
        {
          kind: 'tasarim', diff: 3,
          q: 'Tamir kartında iki iş var: kalkmış G8 pedi ve yanlış 4,7 kΩ direnç. Pedleri koruyarak işi bitirmek için sıcaklık, araç ve iş sırası içeren bir **tamir planı** hazırla; her adımda neyi kontrol edeceğini ve sonunda hangi ölçümle başarıyı doğrulayacağını yaz.',
          solution: ['Hazırlık: güç kesik; uç 330 °C, temiz ve kalaylı; pompa ve fitil hazır; kısa bir kablo, yan keski.', '1) Jumper: LED katot bacağından G şeridinin sağlam bir deliğine (ör. G5) kısa kablo; iki ucu da lehimle. Kontrol: bacak ile G şeridi arasında süreklilik.', '2) Direnci sökme: A3 ve E3 eklemlerini sırayla erit, pompala; kalanı fitille al. Her eklemi en fazla 4–5 sn ısıt, gerekirse soğumasını bekle. Kontrol: bacaklar zorlamadan serbest mi?', '3) Delikleri temizle, 470 Ω (sarı-mor-kahverengi) direnci tak, iki eklemi lehimle; eklemleri görsel olarak incele.', `4) Doğrulama: gücü ver; direnç uçlarında ≈ 3,1 V, LED uçlarında ≈ ${fmt(VF, 1)} V oku; akım ≈ ${fmt(iRepair * 1000, 1)} mA olmalı.`, 'Değerlendirmede beklenen: doğru sıcaklık ve ısıtma süresi sınırı, önce lehimi alma, jumper’ın doğru bakıra bağlanması, her adımda kontrol ve son ölçümle doğrulama.'],
          answer: `330 °C; jumper → pompa/fitille sökme → 470 Ω tak ve lehimle → ölçüm (≈ ${fmt(iRepair * 1000, 1)} mA).`,
        },
      ],
    },

    // ============================================================ 13.6
    {
      id: 'l13-pcb',
      intro: [
        { h: 'Devreden karta' },
        { p: 'Şema “**ne neye bağlı?**” sorusunu yanıtlar; kart ise “bu bağlantılar fiziksel olarak **nereden geçecek?**” sorusunu. Aynı noktaya bağlı bacakların kümesine **ağ (net)** denir; yönlendirmenin işi her ağın bacaklarını bakırla birleştirip farklı ağları birbirinden uzak tutmaktır. Henüz çizilmemiş bağlantılar ince **ratsnest** çizgileriyle gösterilir.' },
        { list: ['**Katman**: iki katmanlı kartta üst ve alt bakır; yol katman değiştirirken **via** (kaplamalı küçük delik) kullanır. Tek katmanda iki yol kesişemez.', '**Yol genişliği**: sinyal yolları 0,4 mm, besleme yolları 0,8 mm (daha çok akım).', '**Açıklık (clearance)**: farklı ağlar arasında en az 0,3 mm boşluk.', '**DRC**: kısa devre, açıklık ihlali, kenara yakınlık ve bağlanmamış ağları bulur.'] },
        { h: 'Bakır yol da bir dirençtir' },
        { formula: 'R = ρ · L / (w · t)        ΔV = I · R        P = I² · R', where: `ρ = 1,72 × 10⁻⁸ Ω·m (bakır), L uzunluk, w genişlik, t kalınlık (standart 35 µm). Kare başına direnç ρ/t ≈ ${fmt(sheet * 1000, 3)} mΩ; 0,4 mm × 50 mm yol ${fmt(50 / 0.4, 0)} kare ⇒ ≈ ${fmt(R_SIG * 1000, 1)} mΩ.` },
        { fig: trackFig, caption: '50 mm’lik yolun direnci genişlikle ters orantılıdır.' },
        { table: { head: ['Genişlik', '50 mm direnç', 'Güvenli akım (≈ 10 °C ısınma, IPC-2221)'], rows: [0.25, 0.4, 0.8, 1.5].map((w) => [`${fmt(w, 2)} mm`, `${fmt(trackR(w, 50) * 1000, 0)} mΩ`, `≈ ${fmt(ipc(w), 1)} A`]) } },
        { p: 'Akım sütunu kaba bir kılavuzdur (dış katman, 35 µm). Açıklık kuralının iki nedeni vardır: çok dar aralıklar üretimde temiz oyulamaz ve lehimlerken kolayca köprü olur.' },
        { h: 'DRC ve Gerber' },
        { p: 'Temiz bir tasarım **Gerber** dosyalarına (her katman için bir dosya: üst/alt bakır, üst/alt maske, ipek baskı, kart dış hattı) ve **Excellon** delik dosyasına dönüştürülür; bu ZIP paketi kart üreticisine yüklenir. Gerber yalnız bir **çizim**dir: parça değerlerini, devrenin işlevini ya da kodu içermez.' },
        { steps: ['Şema: devreyi kur ve simülasyonda doğrula.', 'Yerleşim: birbirine bağlı parçaları yakın koy.', 'Yönlendirme: ratsnest’i bakır yollara çevir.', 'DRC: her hatayı gider.', 'Gerber: paketi indir, üreticiye yükle.', 'Montaj: kart gelince lehimle.'] },
        { box: 'mistake', text: 'DRC’yi atlayıp üretime göndermek: üretici dosyada ne varsa onu basar; “neredeyse değmeyen” iki yol kartta kısa devre olarak gelir. Parçaları rastgele dizmek de yönlendirmeyi tıkar: tıkanınca yolu değil **parçayı** oynat.' },
      ],
      questions: [
        {
          kind: 'kavram', diff: 1,
          q: 'Şema ile kart tasarımı arasındaki farkı açıkla. “Ağ (net)” ve “ratsnest” ne demektir? Ratsnest çizgisi kalmış bir tasarımı üretime göndermek neden yanlıştır?',
          solution: ['Şema mantıksal bağlantıyı (ne neye bağlı) gösterir; kart tasarımı bu bağlantıların fiziksel yolunu (bakır nereden geçecek) belirler.', 'Ağ: aynı elektriksel noktaya bağlı bacakların kümesi (ör. “+9 V ağı”).', 'Ratsnest: aynı ağdaki ama henüz bakırla birleştirilmemiş bacakları gösteren ince çizgiler.', 'Ratsnest kaldıysa o bağlantı kartta yoktur; DRC bunu “bağlanmamış ağ” diye bildirir. Kart üretilirse devre çalışmaz.'],
          answer: 'Şema “ne neye bağlı”, kart “nereden geçer”; ratsnest çizilmemiş bağlantıdır, kalırsa kartta bağlantı olmaz.',
        },
        {
          kind: 'hesap', diff: 1,
          q: '555’in çıkışından LED’e giden yol 0,4 mm genişliğinde, 50 mm uzunluğunda, 35 µm kalınlığında. Yoldan 20 mA geçiyor. Yolun direnci ve üzerindeki gerilim düşümü nedir?',
          given: ['w = 0,4 mm', 'L = 50 mm', 't = 35 µm', 'ρ = 1,72 × 10⁻⁸ Ω·m', 'I = 20 mA'],
          solution: ['Kesit: w · t = 0,4 mm × 0,035 mm = 0,014 mm² = 1,4 × 10⁻⁸ m².', `R = ρ · L / (w · t) = 1,72 × 10⁻⁸ × 0,05 / 1,4 × 10⁻⁸ ≈ ${fmt(R_SIG * 1000, 1)} mΩ.`, `ΔV = 0,02 × ${fmt(R_SIG, 4)} ≈ ${fmt(dV_SIG * 1000, 2)} mV.`, '9 V’luk devrede önemsiz: sinyal yolu için 0,4 mm yeter.'],
          answer: `≈ ${fmt(R_SIG * 1000, 1)} mΩ; ΔV ≈ ${fmt(dV_SIG * 1000, 2)} mV`,
          verify: [[R_SIG, sheet * (50 / 0.4), 0.001], [dV_SIG * 1000, 1.229, 0.01]],
        },
        {
          kind: 'hesap', diff: 2,
          q: '1,5 A çeken bir motorun besleme yolu 0,8 mm genişliğinde, 50 mm uzunluğunda (35 µm). Yolun direnci, gerilim düşümü ve yolda ısıya dönen güç nedir?',
          given: ['w = 0,8 mm', 'L = 50 mm', 't = 35 µm', 'I = 1,5 A'],
          solution: [`R = ρ·L/(w·t) ≈ ${fmt(R_PWR * 1000, 1)} mΩ (0,4 mm’nin yarısı).`, `ΔV = 1,5 × ${fmt(R_PWR, 4)} ≈ ${fmt(dV_PWR * 1000, 0)} mV.`, `P = I²·R = 2,25 × ${fmt(R_PWR, 4)} ≈ ${fmt(P_PWR * 1000, 0)} mW.`, 'Düşüm ve ısı kabul edilebilir; yer varsa daha kalın çizmek zarar vermez.'],
          answer: `R ≈ ${fmt(R_PWR * 1000, 1)} mΩ, ΔV ≈ ${fmt(dV_PWR * 1000, 0)} mV, P ≈ ${fmt(P_PWR * 1000, 0)} mW`,
          verify: [[R_PWR, R_SIG / 2, 0.001], [P_PWR, dV_PWR * 1.5, 0.001]],
        },
        {
          kind: 'hesap', diff: 2,
          q: 'IPC-2221 yaklaşımına göre (dış katman, 35 µm, 10 °C ısınma) 0,4 mm’lik yol ≈ 1,2 A, 0,8 mm’lik yol ≈ 2,0 A taşır. 1,5 A çeken motor için hangisi seçilmelidir? Genişlik iki katına çıkınca taşınabilir akım neden iki katına çıkmıyor?',
          given: ['I = 1,5 A', 'Akım ∝ (kesit)^0,725'],
          solution: [`0,4 mm: ≈ ${fmt(ipc(0.4), 2)} A < 1,5 A: yetersiz, yol fazla ısınır.`, `0,8 mm: ≈ ${fmt(ipc(0.8), 2)} A > 1,5 A: pay kalır. Seçim 0,8 mm.`, `Oran: ${fmt(ipc(0.8) / ipc(0.4), 2)} = 2^0,725. İzin verilen akım, yolda üretilen ısının (I²R) atılan ısıyla dengelenmesinden gelir: genişlik iki katına çıkınca direnç yarıya iner, ama yolun ısı atması genişlikle tam orantılı artmaz (dar yol ısıyı yanlara, karta da yayar). Bu yüzden akım 2 kat değil yaklaşık 1,65 kat artar; 0,725 deneysel bir üstür.`],
          answer: `0,8 mm (≈ ${fmt(ipc(0.8), 1)} A); oran 2^0,725 ≈ ${fmt(2 ** 0.725, 2)}`,
          verify: [[ipc(0.4), 1.2, 0.05], [ipc(0.8) / ipc(0.4), 2 ** 0.725, 0.001]],
        },
        {
          kind: 'hesap', diff: 2,
          q: 'Entegre bacakları 2,54 mm aralıklı, pedleri 1,6 mm çaplı. 0,4 mm’lik bir yol 0,3 mm açıklık kuralıyla iki komşu pedin arasından geçebilir mi? Geçebilecek en geniş yol kaç mm olurdu?',
          given: ['Aralık = 2,54 mm', 'Ped = 1,6 mm', 'Yol = 0,4 mm', 'Açıklık = 0,3 mm'],
          solution: [`Pedler arası boşluk: 2,54 − 1,6 = ${fmt(GAP, 2)} mm.`, `Yolun ihtiyacı: 0,3 + 0,4 + 0,3 = ${fmt(NEED, 2)} mm > ${fmt(GAP, 2)} mm: **sığmaz**, DRC açıklık hatası verir.`, `En geniş yol: ${fmt(GAP, 2)} − 2 × 0,3 = ${fmt(W_FIT, 2)} mm.`, 'Çözüm: yolu entegrenin çevresinden dolaştır, via ile alt katmana in ya da yolu bu noktada ≈ 0,3 mm’ye daralt.'],
          answer: `Geçemez (${fmt(NEED, 2)} mm gerekir, ${fmt(GAP, 2)} mm var); en çok ≈ ${fmt(W_FIT, 2)} mm`,
          verify: [[NEED, 1.0, 0.001], [W_FIT, 0.34, 0.001]],
        },
        {
          kind: 'kavram', diff: 2,
          q: 'Via nedir? İki katmanlı bir kart tek katmanlıya göre yönlendirmede hangi sorunu çözer? Tek katmanlı kartta iki yol kesişmek zorunda kalırsa ne yaparsın?',
          solution: ['Via: iki bakır katmanı birbirine bağlayan, içi metal kaplı küçük delik.', 'Tek katmanda iki yol kesişirse kısa devre olur; iki katmanlı kartta biri üstten, öbürü alttan geçer (üst geçitli kavşak gibi).', 'Tek katmanlı kartta: yol dolaştırılır, parçalar yeniden yerleştirilir ya da üstten bir tel köprü (jumper) kullanılır.'],
          answer: 'Via katman değiştiren kaplamalı deliktir; iki katman yolların kesişmeden üst üste geçmesini sağlar. Tek katmanda dolaştır ya da tel köprü kullan.',
        },
        {
          kind: 'kavram', diff: 2,
          q: 'Gerber paketinde hangi dosyalar bulunur? Kart üreticisi bu paketten devrenin ne yaptığını anlayabilir mi? Paketi göndermeden önce neden DRC’nin temiz olması gerekir?',
          solution: ['Paket: üst bakır, alt bakır, üst maske, alt maske, ipek baskı, kart dış hattı (Gerber) ve delik dosyası (Excellon): toplam 7 dosya.', 'Gerber bir çizim biçimidir: “şuraya bakır koy, şurada maskeyi aç, şurayı del”. Parça değerleri, devrenin işlevi ya da kod içinde yoktur.', 'Üretici dosyada ne varsa onu basar; kısa devre, açıklık ihlali ya da bağlanmamış ağ sipariş edilen kartların hepsinde aynen çıkar. DRC bu hataları üretimden önce yakalar.'],
          answer: '7 dosya (bakır, maske, baskı, dış hat, delik); yalnız çizimdir, işlev içermez; DRC hatası bütün kartlara aynen geçer.',
        },
        {
          kind: 'yorum', diff: 2,
          q: 'DRC raporunda şu iki satır var: “Açıklık: U1 bacak 3 – yol (GND) 0,22 mm” ve “Bağlanmamış ağ: R2–C1”. Her birini yorumla ve nasıl düzelteceğini anlat.',
          solution: ['Açıklık: U1’in 3. bacağının pedi ile GND yolu arasında 0,3 mm yerine 0,22 mm boşluk var. Üretimde bu aralık temiz oyulmayabilir, lehimde köprü kurulabilir. Düzeltme: yolu biraz uzaklaştır, gerekirse daralt ya da öbür katmana al.', 'Bağlanmamış ağ: R2 ile C1 aynı ağda ama aralarında bakır yok (ratsnest duruyor). Düzeltme: yeniden yönlendir; yönlendirici yol bulamıyorsa parçaları yaklaştır ya da döndür.', 'Her düzeltmeden sonra DRC yeniden çalıştırılır; liste boşalmadan Gerber alınmaz.'],
          answer: 'Birincisi açıklık ihlali (yolu uzaklaştır/katman değiştir), ikincisi eksik bağlantı (yönlendir, gerekirse parçayı oynat); DRC temizlenene kadar tekrar.',
        },
        {
          kind: 'hesap', diff: 3,
          q: 'Bir öğrenci 1,5 A’lik motor yolunu 0,25 mm ve 50 mm çizdi. Yolun direncini, gerilim düşümünü ve ısıya dönen gücü hesapla; IPC yaklaşımına göre bu yol ne kadar akım taşıyabilir? Sonucu yorumla.',
          given: ['w = 0,25 mm', 'L = 50 mm', 't = 35 µm', 'I = 1,5 A'],
          solution: [`R ≈ ${fmt(R_THIN * 1000, 1)} mΩ.`, `ΔV = 1,5 × ${fmt(R_THIN, 4)} ≈ ${fmt(1.5 * R_THIN * 1000, 0)} mV.`, `P = 2,25 × ${fmt(R_THIN, 4)} ≈ ${fmt(P_THIN * 1000, 0)} mW: küçük bir yolda bu ısı belirgindir.`, `IPC (10 °C ısınma): ≈ ${fmt(ipc(0.25), 2)} A; 1,5 A bunun çok üstünde, yol aşırı ısınır, uzun vadede kopabilir.`, 'Yorum: besleme yolu en az 0,8 mm çizilmelidir; motor yolu gibi darbeli yüklerde pay bırakmak gerekir.'],
          answer: `R ≈ ${fmt(R_THIN * 1000, 0)} mΩ, ΔV ≈ ${fmt(1.5 * R_THIN * 1000, 0)} mV, P ≈ ${fmt(P_THIN * 1000, 0)} mW; kapasite ≈ ${fmt(ipc(0.25), 1)} A: yetersiz`,
          verify: [[R_THIN, sheet * (50 / 0.25), 0.001], [ipc(0.25), 0.88, 0.02]],
        },
        {
          kind: 'hesap', diff: 3,
          q: '50 mm’lik bir besleme yolunda 1,5 A akarken gerilim düşümünün 50 mV’u geçmemesini istiyorsun (35 µm bakır). Yol en az kaç mm genişliğinde olmalı? Standart 0,8 mm yeterli mi?',
          given: ['L = 50 mm', 'I = 1,5 A', 'ΔV ≤ 50 mV', 't = 35 µm', 'ρ = 1,72 × 10⁻⁸ Ω·m'],
          hint: 'ΔV = I·ρ·L/(w·t) ifadesini w için çöz.',
          solution: ['R_max = ΔV / I = 0,05 / 1,5 ≈ 33,3 mΩ.', 'w = ρ·L / (t·R_max) = ρ·L·I / (t·ΔV).', `w = 1,72 × 10⁻⁸ × 0,05 × 1,5 / (35 × 10⁻⁶ × 0,05) ≈ ${fmt(W_MIN, 3)} mm.`, `0,8 mm > ${fmt(W_MIN, 2)} mm: yeterli (düşüm ≈ ${fmt(dV_PWR * 1000, 0)} mV).`],
          answer: `w ≥ ≈ ${fmt(W_MIN, 2)} mm; 0,8 mm yeterli`,
          verify: [[1.5 * trackR(W_MIN, 50), 0.05, 0.001]],
        },
        {
          kind: 'tasarim', diff: 3,
          q: '9 V ile çalışan 555 flaşör devresi (555, iki direnç, bir 10 µF kondansatör, LED + direnç, pil konnektörü) için 50 × 40 mm’lik iki katmanlı bir kart tasarlayacaksın. Yerleşim, yol genişlikleri, açıklık, toprak yönlendirmesi ve üretime hazırlık için kararlarını gerekçeleriyle yaz.',
          solution: ['Yerleşim: 555 merkeze; zamanlama direnç ve kondansatörü 2, 6, 7 bacaklarına yakın; LED ve direnci 3. bacağa yakın; pil konnektörü kart kenarında. Gerekçe: kısa yollar, az via, kolay yönlendirme.', `Yollar: besleme (+9 V, GND) 0,8 mm; sinyal yolları 0,4 mm. Akım küçük (≈ 20 mA): 0,4 mm’lik 50 mm’lik yolda düşüm ≈ ${fmt(dV_SIG * 1000, 1)} mV, önemsiz. Besleme kalın, çünkü tüm akım oradan geçer ve sonra genişletmek zordur.`, 'Açıklık: en az 0,3 mm; entegre bacakları arasından yol geçirme (0,94 mm boşluğa 0,4 mm yol + 2 × 0,3 mm sığmaz); gerekiyorsa alt katmana via ile in.', 'Toprak: mümkünse alt katmanda geniş GND alanı ya da kalın ortak dönüş yolu; 555’in 1. bacağı ile pil − arasında kısa yol.', 'Yönlü parçalar için baskıya + işareti, LED düz kenarı ve 555 çentiği; parça adları (R1, C1, U1…) okunur boyutta.', 'Üretim: DRC temiz olana dek düzelt; kart dış hattını çiz; Gerber (6 dosya) + Excellon ZIP’i oluştur; montajda alçaktan yükseğe lehimle.', 'Değerlendirmede beklenen: yakın yerleşim gerekçesi, sinyal/besleme genişlik ayrımı ve hesabı, açıklık kuralı ve entegre arası sınırı, DRC + Gerber adımları, baskıda yön işaretleri.'],
          answer: 'Yakın yerleşim, 0,8 mm besleme / 0,4 mm sinyal, ≥ 0,3 mm açıklık, kalın toprak, yön işaretli baskı, temiz DRC ve Gerber + Excellon paketi.',
        },
      ],
    },
  ],
};
